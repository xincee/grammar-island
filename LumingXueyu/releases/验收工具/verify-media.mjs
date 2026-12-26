// Inspect the actual APK without playing audio, installing packages, or using a network.
// Requires local Node 24, ffmpeg, and unzip. Writes no lessons or recordings outside
// an isolated temporary directory and summarises each family of local teaching clips.
import {fileURLToPath} from 'node:url'
import {execFile,execFileSync} from 'node:child_process'
import {promisify} from 'node:util'
import {join,basename} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir=fileURLToPath(new URL('../',import.meta.url))
const version=JSON.parse(fs.readFileSync(join(dir,'../package.json'))).version.replace(/-preview$/,'')
assert.match(version,/^\d+\.\d+\.\d+$/)
const filename='LumingXueyu-'+version+'-preview.apk'
const shared=join(dir,'可分享',version,filename)
const apk=fs.existsSync(shared)?shared:join(dir,'../../可分享',filename)
const manifest=JSON.parse(fs.readFileSync(join(dir,'release-'+version+'.json')))
const sha=createHash('sha256').update(fs.readFileSync(apk)).digest('hex')
assert.equal(sha,manifest.sha256[basename(apk)])
const run=promisify(execFile)
const entries=execFileSync('unzip',['-Z1',apk,'assets/*.m4a','assets/*.mp4'],{encoding:'utf8'}).trim().split('\n')
assert(entries.length&&entries.every(n=>/^assets\/[a-zA-Z0-9_.-]+\.(m4a|mp4)$/.test(n)))
assert.equal(entries.length,new Set(entries).size)
const details=[],pending=entries.slice(),issues=[]
const folder=fs.mkdtempSync(join(tmpdir(),'luming-media-'))
process.umask(0o077)
const decode=async(file,args)=>{
  const {stdout,stderr}=await run('ffmpeg',['-hide_banner','-nostdin','-v','error','-xerror',
    '-threads','1','-filter_threads','1','-protocol_whitelist','file','-i',file,...args,'pipe:1'],
    {maxBuffer:8*1024*1024,encoding:'buffer',timeout:25000})
  assert.equal(stderr.length,0)
  return stdout
}
async function scan(name){
  const file=join(folder,name)
  assert(fs.lstatSync(file).isFile())
  const video=name.endsWith('.mp4')
  let gapCount=0,expected
  if(video){
    const {stdout}=await run('ffprobe',['-v','error','-protocol_whitelist','file','-select_streams','a:0','-show_entries','packet=dts,duration:stream=duration,sample_rate','-of','json',file],{encoding:'utf8',maxBuffer:1024*1024})
    const {packets,streams:[stream]}=JSON.parse(stdout)
    assert(packets.length>2 && Number(stream.sample_rate)>0)
    expected=Number(stream.duration)
    for(let i=0;i<packets.length-1;i++){
      const delta=packets[i+1].dts-packets[i].dts
      assert(delta>0,'源文件的音频时间戳没有递增')
      if(delta!==1024)gapCount++
    }
  }
  // A concatenated AAC file can have intentional presentation gaps. Rebuild the
  // playback timeline before changing to 16 kHz so the gaps remain silent.
  const pcm=await decode(file,['-map','0:a:0','-vn','-ac','1','-af','aresample=16000:async=1:min_hard_comp=0.00001:first_pts=0','-f','s16le'])
  const seconds=pcm.length/32000
  assert(seconds>0.1 && pcm.length%2===0,'短音轨或无效样本数')
  let peak=0,squares=0,active=0
  for(let i=0;i<pcm.length;i+=2){
    const v=Math.abs(pcm.readInt16LE(i))
    peak=Math.max(peak,v);squares+=v*v
    if(v>200)active++
  }
  assert(peak>=300&&active>=120,'音轨过静')
  let frames=0
  if(video){
    assert(Math.abs(seconds-expected)<0.06,'音轨时间轴偏差超出 60 毫秒')
    const raw=await decode(file,['-map','0:v:0','-an','-vf','scale=32:18:flags=area,format=gray','-fps_mode','passthrough','-threads','1','-f','rawvideo'])
    const size=32*18
    frames=raw.length/size
    const images=new Set()
    for(let n=0;n<raw.length;n+=size)images.add(raw.subarray(n,n+size).toString('hex'))
    assert(Number.isInteger(frames)&&frames>1&&images.size>1,'影片帧数或画面异常')
  }
  return {name,frames,gapCount,group:video?'video':basename(name).match(/^[a-zA-Z]+/)[0],seconds,peak,rms:Math.sqrt(squares/(pcm.length/2))}
}
async function worker(){
  while(pending.length){
    const name=pending.shift()
    try{details.push(await scan(name))}catch(e){issues.push([name,e.code==='ERR_ASSERTION'?e.message.slice(0,110):e.code||e.message.split('\n')[0].replaceAll(folder,'<temporary>').slice(0,150)])}
    if((details.length+issues.length)%500===0)console.log('已检查',details.length+issues.length,'/',entries.length)
  }
}
try{
  console.log('鹿鸣学语',version,'· 本机媒体解码记录\n学员 APK SHA-256',sha)
  console.log('逐个解码音轨为单声道 16 kHz PCM，检查时长和非静音样本。影片逐帧解码并检查画面是否变化。')
  execFileSync('unzip',['-qq',apk,'assets/*.m4a','assets/*.mp4','-d',folder])
  await Promise.all(Array.from({length:4},worker))
  const labels={echo:'听辨及对照句',read:'听读馆',a:'分龄例句',bay:'海湾会话',take:'口语练习',lens:'句子放大镜',rescue:'海岛剧情',video:'课程视频',reply:'答后整句'}
  for(const [key,items] of Object.entries(Object.groupBy(details,x=>x.group)).sort(([a],[b])=>a.localeCompare(b))){
    console.log(labels[key]||key,items.length,'份，音轨总时长',items.reduce((n,r)=>n+r.seconds,0).toFixed(1),'秒'+(key==='video'?'，共 '+items.reduce((n,r)=>n+r.frames,0)+' 帧':''))
  }
  const seams=details.filter(x=>x.gapCount>0)
  console.log('AAC 分段间隔不恒定的影片',seams.length,'支。按原始时间轴核对解码时长。')
  if(process.argv.includes('--continuous'))assert.equal(seams.length,0,'需使用连续音轨')
  if(issues.length)console.log('异常记录',issues.slice(0,25))
  assert.equal(issues.length,0)
  assert.equal(details.length,entries.length)
  console.log('PASS 全部',details.filter(x=>!x.frames).length,'个音频与',details.filter(x=>x.frames).length,'个视频均可完整解码。')
  console.log('此结果不评价语音自然度、发音准确性或手机硬件表现。未使用麦克风、外部网络或模型。')
}finally{fs.rmSync(folder,{recursive:true,force:true})}
