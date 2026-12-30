// Local accounts only. No shared user data, live provider or system output.
const assert=require('node:assert/strict')
const {fork}=require('node:child_process')
const {join}=require('node:path')
const {tmpdir}=require('node:os')
const {mkdtempSync,rmSync}=require('node:fs')
const {randomBytes}=require('node:crypto')
const {once}=require('node:events')
const {chromium}=require(require.resolve('playwright',{paths:[join(__dirname,'offline-tests'),__dirname]}))
async function main() {
  const data=mkdtempSync(join(tmpdir(),'lm-practice-'))
  const password=randomBytes(18).toString('hex')
  const server=fork(join(__dirname,'server.mjs'),[],{cwd:__dirname,env:{
    HOST:'127.0.0.1',PORT:'0',ADMIN_PASSWORD:password,DATA:data,TEST_PAY:'1'
  }})
  let browser
  try {
    const [{port}]=await Promise.race([once(server,'message'),once(server,'exit').then(()=>{throw Error('server stopped')})])
    const base='http://127.0.0.1:'+port, errors=[], prompts=[]
    for(const file of ['scene-a02-1','transfer-a02-0','mission-a06-start','pocket-es-food5-0']){
      const r=await fetch(base+'/'+file+'.m4a',{headers:{Range:'bytes=10-63'}})
      assert.equal(r.status,206)
      assert.equal(r.headers.get('content-type'),'audio/mp4')
      assert.equal((await r.arrayBuffer()).byteLength,54)
    }
    browser=await chromium.launch(require('./chrome-audio.cjs'))
    const open=async()=>{
      const p=await browser.newPage({locale:'zh-CN',viewport:{width:390,height:844},reducedMotion:'reduce'})
      p.setDefaultTimeout(8000)
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
      p.on('dialog',d=>{
        prompts.push(d.message())
        return d.message().includes('仅退出本机并保留进度')||d.message().includes('游客')?d.dismiss():d.accept()
      })
      await p.route('**/*',route=>{
        const request=route.request()
        if(new URL(request.url()).origin!==base) {errors.push('outside request');return route.abort()}
        if(/fictionalPrivateReply|fictionalLookup|vegetarian rice bowl|mission-a06|missions-adult|scenes-adult|transfer-adult|pocket-adult|food5/.test(request.postData()||''))errors.push('unexpected upload')
        return route.continue()
      })
      await p.goto(base+'/')
      await p.waitForFunction(()=>typeof u!=='undefined'&&u)
      return p
    }
    const login=async(p,action='login',login='practicelearner')=>{
      await p.evaluate(({action,fields})=>authenticate(action,fields),
        {action,fields:{login,password,adult:true,accept:true,role:'student'}})
      await p.waitForFunction(name=>account?.login===name&&!authenticating,login)
    }
    const p=await open()
    await p.locator('.mode-choice').last().click()
    await p.evaluate(()=>MissionRoom.open('a06'))
    await p.locator('[data-ms=say]').first().click()
    const saved=await p.evaluate(()=>PracticeSession.start('missions').raw)
    assert.ok(saved)
    await p.evaluate(()=>go(0))
    await login(p,'register')
    await p.locator('.mode-choice').last().click()
    await p.evaluate(()=>sync())
    assert.equal(await p.evaluate(()=>PracticeSession.hasLocal()),false)
    const before=await p.evaluate(()=>JSON.stringify(u))
    await p.evaluate(()=>PocketRoom.open())
    await p.locator('.pk input').fill('fictionalLookup')
    await p.evaluate(()=>sync())
    assert.equal(await p.evaluate(()=>Object.values(ls).some(x=>x.includes('fictionalLookup'))),false)
    await p.locator('.pk input').fill('买单')
    await p.locator('[data-pk=star]').click()
    await p.evaluate(()=>sync())
    assert.deepEqual(await p.evaluate(()=>JSON.parse(PracticeSession.start('pocket').raw).stars),['food5'])
    await p.evaluate(()=>MissionRoom.open('a06'))
    await p.locator('[data-ms=write]').click()
    await p.locator('#ms-draft').fill('fictionalPrivateReply')
    await p.locator('[data-ms=send]').click()
    assert.match(await p.locator('#ms-feedback').innerText(),/还没收录/)
    await p.locator('#ms-draft').fill('Do you have a vegetarian rice bowl?')
    await p.locator('[data-ms=send]').click()
    assert.equal(await p.evaluate(()=>MissionRoom.state().data.runs.a06.path),1)
    assert.equal(await p.evaluate(()=>Object.values(ls).some(x=>x.includes('vegetarian rice bowl'))),false)
    await p.evaluate(()=>TransferRoom.open('a02'))
    await p.locator('textarea').fill('fictionalPrivateReply')
    await p.locator('[data-tr=check]').click()
    await p.evaluate(()=>sync())
    assert.equal(await p.locator('.tr').count(),1)
    assert.equal(await p.evaluate(()=>Object.values(localStorage).some(x=>x.includes('fictionalPrivateReply'))),false)
    assert.equal(await p.evaluate(()=>JSON.stringify(u)),before)
    const other=await open()
    await login(other)
    assert.equal(await other.evaluate(()=>PracticeSession.hasLocal()),false)
    await other.evaluate(async()=>{switchAge(2,undefined,'es');await sync()})
    await p.evaluate(()=>sync())
    assert.equal(await p.evaluate(()=>studyPath()),'spanish')
    assert.equal(await p.locator('.tr').count(),0)
    assert.equal(await p.evaluate(()=>MissionRoom.label(MissionRoom.state())),undefined)
    await p.evaluate(()=>signout())
    assert.match(prompts.at(-1),/清除.*实战/)
    assert.ok(await p.evaluate(()=>sessionCurrent()&&account))
    await Promise.all([p.waitForEvent('load'),p.evaluate(()=>lockOffline())])
    await p.waitForFunction(()=>typeof u!=='undefined'&&!account&&u?.age===2)
    assert.equal(await p.evaluate(()=>PracticeSession.start('missions').raw),saved)
    assert.equal(await p.evaluate(()=>PracticeSession.start('pocket').raw),null)
    await login(p)
    await p.evaluate(()=>switchAge(2,undefined,'en'))
    assert.equal(await p.evaluate(()=>MissionRoom.state().data.runs.a06.path),1)
    assert.ok(await p.evaluate(()=>TransferRoom.state().data.runs.a02.helped))
    assert.deepEqual(await p.evaluate(()=>JSON.parse(PracticeSession.start('pocket').raw).stars),['food5'])
    const staff=await open()
    await login(staff,'login','admin')
    assert.deepEqual(await staff.evaluate(()=>{
      MissionRoom.open('a06')
      PocketRoom.open()
      return [PracticeSession.available(),SceneRoom.hub(),PracticePath.home(),!!main.querySelector('.ms,.pk')]
    }),[false,'','',false])
    assert.deepEqual(errors,[])
    console.log('PASS local service, four media ranges, guest and account isolation, no draft or search upload, second-device language change, offline lock, clear warning and staff restrictions')
  } finally {
    if(browser)await browser.close()
    if(server.exitCode===null&&!server.signalCode){const exit=once(server,'exit');server.kill();await exit}
    rmSync(data,{recursive:true,force:true,maxRetries:5,retryDelay:100})
  }
}
main().catch(e=>{console.error(e);process.exitCode=1})
