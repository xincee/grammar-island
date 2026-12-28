// Install and run only the zero-permission checker on a named local emulator.
// The learner package and its data are never stopped, reset or uninstalled.
'use strict'
const {execFileSync}=require('node:child_process')
const {readFileSync,writeFileSync,renameSync,mkdirSync}=require('node:fs')
const {createHash}=require('node:crypto')
const {join,resolve}=require('node:path')
const assert=require('node:assert/strict')
const {setTimeout:delay}=require('node:timers/promises')
const root=resolve(__dirname,'..')
const release=join(root,'releases')
const version=require('../package.json').version.replace(/-preview$/,'')
const serial=process.argv[2],port=process.env.ANDROID_ADB_SERVER_PORT||'5037'
const name='LumingXueyu-'+version+'-device-check.apk'
const check='cn.lumingxueyu.localcheck',activity='cn.lumingxueyu.preview.ProbeActivity'
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
const releaseFile=join(release,'release-'+version+'.json')
const apk=join(release,name)
const tag=version.replace('.0.','')
function adb(...args){
  return execFileSync('adb',['-P',port,'-s',serial,...args],{encoding:'utf8',timeout:30000,maxBuffer:2048*1024}).trim()
}
const atomic=(file,body)=>{
  const tmp=file+'.tmp-'+process.pid
  writeFileSync(tmp,JSON.stringify(body,null,2)+'\n',{flag:'wx',mode:0o600})
  renameSync(tmp,file)
}
async function run(){
  assert.match(serial||'',/^emulator-\d+$/,'Provide a local Android emulator serial, e.g. emulator-5554')
  assert.match(port,/^\d{1,5}$/)
  assert.ok(+port>0&&+port<=65535)
  assert.ok(!process.env.ADB_SERVER_SOCKET&&!process.env.ANDROID_ADB_SERVER_ADDRESS,'Use a local adb server')
  const manifest=JSON.parse(readFileSync(releaseFile,'utf8'))
  assert.equal(manifest.version,version+'-preview')
  assert.equal(manifest.deviceTestPackage,check)
  const sha256=hash(apk)
  assert.equal(sha256,manifest.sha256[name])
  const tools=process.env.LOCAL_ANDROID_TOOLS||join(root,'../grammar-island/commercial/tools')
  const aapt=join(process.env.BUILD_TOOLS||join(tools,'android-15'),'aapt2')
  const permissions=execFileSync(aapt,['dump','permissions',apk],{encoding:'utf8'})
  assert.ok(permissions.includes(check)&&!permissions.includes('uses-permission'),'Unexpected package or permission')
  assert.equal(adb('get-state'),'device')
  assert.equal(adb('shell','getprop','ro.kernel.qemu'),'1','Physical devices are not eligible')
  const api=Number(adb('shell','getprop','ro.build.version.sdk'))
  assert.ok(api>=26&&api<=99)
  assert.match(adb('install','-r',apk),/Success/)
  adb('shell','am','force-stop',check)
  const launched=adb('shell','am','start','-W','-n',check+'/'+activity)
  assert.match(launched,/Status: ok/)
  const pid=adb('shell','pidof',check)
  assert.match(pid,/^\d+$/)
  const until=Date.now()+55000
  while(Date.now()<until){
    const logs=adb('logcat','--pid='+pid,'-d','-v','raw','-s','LumingCheck:I')
    const line=logs.split('\n').filter(s=>/^(PASS|FAIL) /.test(s)).at(-1)
    if(line){
      const match=/^PASS Android (\d+) · WebView ([\d.]+) 窗口 (\d+) × (\d+)$/.exec(line)
      assert.ok(match,line.slice(0,180))
      assert.equal(+match[1],api)
      assert.equal(adb('shell','pidof',check),pid)
      assert.equal(hash(apk),sha256)
      const result={version,kind:'emulator',api,webView:match[2],width:+match[3],height:+match[4],
        apk:name,sha256,passed:true,stamp:new Date().toISOString(),
        scope:'Independent offline WebView probe and reload. No physical device, microphone, real payment or live account.'}
      mkdirSync(join(release,'qa'),{recursive:true})
      const report='qa/android-emulator-'+tag+'.json'
      atomic(join(release,report),result)
      const latest=JSON.parse(readFileSync(releaseFile,'utf8'))
      assert.deepEqual(latest.sha256,manifest.sha256)
      atomic(releaseFile,{...latest,deviceRuntime:'emulator',emulatorReport:report})
      console.log('PASS verified isolated checker, zero requested permissions, release digest and live emulator process')
      console.log(line)
      return
    }
    await delay(750)
  }
  throw Error('No result from the current checker process. Keep the emulator unlocked and in the foreground.')
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
