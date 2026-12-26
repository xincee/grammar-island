// Exercise the actual assets from signed APKs at one stable file URL.
// This does not emulate Android's package manager or permission grants.
const {chromium}=require('./offline-tests/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
async function check(browser,from,to){
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'luming-update-'))
 const context=await browser.newContext({offline:true})
 try{
  const unpack=apk=>execFileSync('unzip',['-q',path.resolve(apk),'assets/*','-d',dir])
  const url=require('node:url').pathToFileURL(path.join(dir,'assets/index.html')).href
  unpack(from)
  const old=await context.newPage()
  await old.goto(url)
  await old.waitForFunction(()=>typeof u!=='undefined' && u)
  const expected=await old.evaluate(async()=>{
   Object.assign(u,{age:1,name:'测试学员',adopt:true,food:8,coins:73,items:[1],dress:1,home:[0],plan:[0],done:{0:today()},errors:{1:today()},mute:true})
   u.custom=[{id:1754400100011,level:'A1',v:['旧课 · 主语','Who?','问谁在看，用 I。','I see a seal.','___ see a little seal.','I','Me','My','主语是我，所以用 I。']}]
   if(typeof DraftDesk!=='undefined')u.edit={fixed:8,solo:8}
   if(typeof BayProgress!=='undefined')u.bay={2:{step:3,help:4,cleared:4}}
   if(typeof rescueChapters!=='undefined')u.rescue=21
   if(typeof subjectLab!=='undefined')u.subjectLab={round:2,done:3,missed:1,reviewed:0}
   await save()
   return JSON.parse(localStorage.progress)
  })
  await old.close()
  fs.renameSync(path.join(dir,'assets'),path.join(dir,'previous'))
  unpack(to)
  const current=await context.newPage()
  const failures=[]
  current.on('pageerror',e=>failures.push(e.message))
  await current.goto(url)
  await current.waitForFunction(()=>typeof u!=='undefined' && u,{},{timeout:5000})
  const actual=await current.evaluate(()=>u)
  for(const k of ['name','age','adopt','food','coins','items','dress','home','plan','done','errors','mute','rescue','subjectLab','bay','edit','custom'])
   assert.deepEqual(actual[k],expected[k],k)
  const before=await current.evaluate(()=>[u.coins,u.attempts])
  await current.evaluate(()=>{go(1);learn(u.custom[0].id)})
  await current.locator('.set-entry button').click()
  assert.equal(await current.locator('.set-study .set-item').count(),1)
  await current.locator('.set-study .set-item').first().click()
  await current.locator('[onclick="SetPractice.choose(5)"]').click()
  assert.equal(await current.evaluate(()=>u.coins),before[0]+10)
  await current.evaluate(()=>{go(1);edit(u.custom[0].id)})
  await current.locator('#editor .set-tabs [data-do="items"]').click()
  await current.locator('#editor [data-do="add"]').click()
  for(const [i,text]of ['A little seal sees ___.','me','I','my','看到的是我，此处用 me。'].entries())
   await current.locator('[data-field="'+(i+4)+'"]').fill(text)
  await current.locator('#editor [type=submit]').click()
  await current.waitForFunction(()=>u.custom[0].questions?.length===1)
  await current.reload()
  await current.waitForFunction(()=>typeof u!=='undefined' && u?.custom?.[0]?.questions?.length===1)
  const after=await current.evaluate(()=>[u.custom[0].id,u.custom[0].v,questionPool(u.custom[0].id).length,IslandMastery.fold(u,u.custom[0].id).stage,u.coins])
  assert.deepEqual(after,[expected.custom[0].id,expected.custom[0].v,2,1,before[0]+10])
  console.log('PASS previous single-question lesson upgraded to a saved set, retained first pass and first daily award')
  await current.evaluate(()=>learn(136))
  await current.click('.lesson-movie summary')
  await current.click('.movie-nav button')
  await current.waitForFunction(()=>document.querySelector('video').currentTime>0)
  const state=await current.evaluate(async()=>{
   let spoken=0,stops=0,send
   window.IslandVoice={hush:()=>stops++,speak:()=>spoken++}
   const media=document.querySelector('video')
   pauseIslandMedia()
   const stopped=media.paused
   box('试讲','<div id="response"></div>')
   call=()=>new Promise(resolve=>{send=resolve})
   const task=askTutor({task:'speech',text:'Hi'})
   window.dispatchEvent(new Event('pagehide'))
   send({text:'Hello.'})
   await task
   return {stopped,spoken,stops,feedback:document.querySelector('#response').textContent}
  })
  assert(state.stopped && state.stops>0)
  assert.equal(state.spoken,0)
  assert.equal(state.feedback,'Hello.')
  assert.deepEqual(failures,[])
  console.log('PASS offline asset upgrade',path.basename(from),'to',path.basename(to),'and background media cancellation')
 }finally{
  await context.close()
  fs.rmSync(dir,{recursive:true,force:true})
 }
}
;(async()=>{
 const [to,...old]=process.argv.slice(2)
 assert(to && old.length,'Pass the new APK followed by prior APKs')
 const browser=await chromium.launch(require('./chrome-audio.cjs'))
 try{for(const from of old)await check(browser,from,to)}finally{await browser.close()}
})()
