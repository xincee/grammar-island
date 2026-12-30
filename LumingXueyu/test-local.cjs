const {chromium}=require(require.resolve('playwright',{paths:[__dirname+'/offline-tests',__dirname]})),assert=require('node:assert/strict')
const shot = name => require('node:path').join(process.env.LUMING_TEST_SHOTS || '.',name)
;(async()=>{
const b=await chromium.launch(require('./chrome-audio.cjs'))
try{
const p=await b.newPage({viewport:{width:390,height:844}})
p.on('pageerror',e=>console.error(e.message))
await p.goto(require('url').pathToFileURL(process.cwd()+'/assets/index.html').href)
const report=await p.evaluate(()=>{
let n=0, suffix=0,bad=[]
for(const x of Object.values(questionWrite).flat()){
 for(const a of x.accept){
 for(const f of (x.accent?[a]:typedForms(x,a))){n++;if(!gradeTyped(x,f).ok)bad.push(f)}
 if(typedSuffix(a)&&!x.accept.includes(a.slice(1))){suffix++;if(gradeTyped(x,a.slice(1)).ok)bad.push(a)}
 }
}
const x={q:'I ___ ready.',accept:['’m'],wrong:{},why:'test'}
if(!gradeTyped(x,"I'm ready.").ok||!gradeTyped(x,"'m").ok||gradeTyped(x,'m').ok||!gradeTyped(x,'！！').empty)bad.push('suffix')
for(const [a,b,key] of [['She is happy','She happy','补上'],['She is happy','She is very happy','去掉'],['She is happy','He is happy','换成']]){
if(!wordRepair({...x,q:'',accept:[a]},b).includes(key))bad.push(key)
}
return {n,suffix,bad:bad.slice(0,8),}
})
console.log(report);assert.deepEqual(report.bad,[])
p.setDefaultTimeout(4000)
await p.evaluate(()=>{writing={id:0,i:0,right:0,list:[{...questionWrite[0][0],text:questionWrite[0][0].q,q:'w0'}]};writeQuestion()})
await p.fill('#typed','study')
await p.click('#typedForm button.primary')
await p.locator('.word-repair').waitFor()
console.log(await p.innerText('.word-repair'))
for(const width of [320,390]){await p.setViewportSize({width,height:844});assert(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+2))}
await p.screenshot({path:shot('feedback.png')})
const initial=await p.evaluate(()=>JSON.stringify([u,writing.i,writing.right]))
await p.click('#repair-open')
assert(!await p.locator('#repair-solution').isVisible())
const field=p.locator('.retry-card input')
for(const value of ['','studys','study']){
 await field.fill(value)
 await field.press('Enter')
 assert(await p.innerText('.retry-card [role=status]'))
}
await p.screenshot({path:shot('retry.png')})
await p.click('.see-answer')
await p.click('#repair-open')
assert.equal(await field.inputValue(),'')
await field.fill('My cousin studies Chinese and art every Saturday.')
await field.press('Enter')
await p.getByText('这次改对了！').waitFor()
assert.equal(await p.evaluate(()=>JSON.stringify([u,writing.i,writing.right])),initial)
console.log('PASS retry, feedback, reveal, full sentence, original progress unchanged')
await p.setViewportSize({width:320,height:720})
await p.evaluate(()=>{
 box('订正测试','<button id="repair-open">重写</button><div id="repair-panel" hidden></div><div id="repair-solution">示例</div>')
 setupCorrection({text:'Hasta ___',accept:['mañana'],wrong:{},accent:{must:[]},why:'检查单词'},true)
})
await p.click('#repair-open')
await field.fill('manana')
await field.press('Enter')
assert.match(await p.innerText('.retry-card [role=status]'),/ñ/)
await field.fill('ma')
await p.click('[data-key="ñ"]')
await field.pressSequentially('ana')
assert.equal(await field.inputValue(),'mañana')
assert(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+2))
await field.press('Enter')
await p.getByText('这次改对了！').waitFor()
console.log('PASS Spanish ñ key, correction and 320px viewport')
await p.evaluate(()=>basics(0))
await p.click('.lab-open')
const answers=['The little boat','It','Mia','She','Tom and Mia','they','Tom','He']
for(const [i,answer] of [...answers,...answers].entries()){
 if(i===3 || i===10){
  await p.reload()
  await p.waitForFunction(()=>typeof u!=='undefined' && u?.subjectLab)
  await p.evaluate(()=>basics(0))
  assert.match(await p.innerText('.lab-open'),i===3?/已完成 3/:/待复习 6/)
  await p.click('.lab-open')
 }
 const choices=p.locator('.lab-choice')
 assert(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+2))
 if(i<8){
  for(const choice of await choices.all()){
   if(await choice.innerText()===answer)continue
   await choice.click()
   assert((await p.innerText('#lab-note')).length>6)
   assert.equal(await p.locator('.lab-next').count(),0)
  }
 }else assert.match(await p.innerText('dialog'),/再试一次/)
 await p.getByRole('button',{name:answer,exact:true}).click({timeout:2000})
 await p.click('.lab-next',{timeout:2000})
}
assert.match(await p.innerText('dialog'),/8 处/)
assert.deepEqual(await p.evaluate(()=>read('progress').subjectLab),{round:1,done:255,missed:255,reviewed:255})
const combined=await p.evaluate(()=>{
 const a={round:1,done:3,missed:2,reviewed:0},b={...a,done:7,missed:1}
 const next={round:2,done:1,missed:0,reviewed:0}
 return [merge(u, {...u,subjectLab:a},{...u,subjectLab:b}).subjectLab,mergeSubject(next,b),mergeSubject(b,next)]
})
assert.deepEqual(combined[0],{round:1,done:7,missed:3,reviewed:0})
for(const x of combined.slice(1))assert.deepEqual(x,{round:2,done:1,missed:0,reviewed:0})
await p.click('.lab-again')
await p.locator('.lab-choice').first().click()
assert.deepEqual(await p.evaluate(()=>read('progress').subjectLab),{round:2,done:1,missed:0,reviewed:0})
console.log('PASS interrupted lesson and review, merged progress and new round')
await p.click('.lab-exit')
assert.match(await p.innerText('dialog'),/第 1 步/)
await p.evaluate(()=>pronouns(-1))
await p.click('.lab-open')
await p.click('.lab-exit')
assert.match(await p.innerText('dialog'),/一句话记住区别/)
console.log('PASS subject lab, all distractors, targeted review and return routes')
await p.setViewportSize({width:320,height:740})
await p.click('.object-open')
const objectAnswers=['Mia','her','Tom','him','Tom and me','us','Mia and Tom','them']
for(const [i,answer] of [...objectAnswers,...objectAnswers].entries()){
 if(i===5 || i===12){
  await p.reload()
  await p.waitForFunction(()=>typeof u!=='undefined' && u?.objectLab)
  if(i===5){
   await p.evaluate(()=>go(3))
   assert.match(await p.innerText('#lab-summary'),/找宾语 · 独立答对 0 \/ 3/)
   assert.match(await p.innerText('#lab-summary'),/选宾格 · 独立答对 0 \/ 2/)
   assert(await p.evaluate(()=>document.querySelector('#lab-summary').scrollWidth<=document.querySelector('#lab-summary').clientWidth+2))
   await p.locator('.lab-summary button').last().click({timeout:2000})
  }else{
   await p.evaluate(()=>go(0))
   assert.match(await p.innerText('#lab-reminder'),/重练 · 地图给谁 · 找宾语/)
   await p.locator('#lab-reminder button').click({timeout:2000})
  }
 }
 assert(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+2))
 if(i<8)for(const choice of await p.locator('.lab-choice').all()){
  if(await choice.innerText()===answer)continue
  await choice.click()
  assert((await p.innerText('#lab-note')).length>6)
  assert.equal(await p.locator('.lab-next').count(),0)
 }
 await p.getByRole('button',{name:answer,exact:true}).click({timeout:2000})
 if(i%2)assert.match(await p.innerText('#lab-note'),/是宾格/)
 await p.click('.lab-next')
}
assert.match(await p.innerText('dialog'),/with her/)
assert.deepEqual(await p.evaluate(()=>u.objectLab),{round:1,done:255,missed:255,reviewed:255})
assert.equal(await p.evaluate(()=>u.subjectLab.round),2)
await p.click('.lab-exit')
assert.match(await p.innerText('#lab-reminder'),/主语与主格/)
await p.evaluate(()=>go(3))
assert.match(await p.innerText('#lab-summary'),/选宾格 · 独立答对 0 \/ 4/)
await p.evaluate(()=>go(0))
console.log('PASS narrow screen observation stats, home remediation priority and automatic handoff')
console.log('PASS object pronouns, every hint, selective replay, reload and separate progress')
await p.evaluate(()=>box('会员与订单',benefitSummary({ownUntil:Date.UTC(2030,0,1,20),sharingUntil:Date.UTC(2030,0,1,20),covered:2})))
assert.match(await p.innerText('dialog'),/向 2 个已绑定账号共享/)
assert.match(await p.innerText('dialog'),/2030-01-02 04:00/)
assert(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+2))
await p.evaluate(()=>box('会员与订单',benefitSummary({familyUntil:Date.UTC(2030,0,1,20)})))
assert.match(await p.innerText('dialog'),/家长共享至/)
assert.doesNotMatch(await p.innerText('dialog'),/查看绑定的孩子/)
assert(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+2))
console.log('PASS parent and child benefits at 320px and Beijing date rollover')
const tracks=await p.evaluate(async()=>{
 const original=u.age
 const names=[]
 try{
  for(let age=0;age<3;age++){
   u.age=age
   for(const item of bank){
    const src='a'+age+'_'+item.id+'.m4a'
    if(!hasVoice(item.id))throw Error('missing '+src)
    if(item.id>=136){
     if(example(item.id)!==item.scenes[age])throw Error('sentence '+src)
     const card=document.createElement('div')
     card.innerHTML=lessonPage(item.id)
     if(card.querySelector('.read-along audio')?.getAttribute('src')!==src)throw Error('lesson '+src)
    }
    names.push(src)
   }
  }
 }finally{u.age=original}
 for(let i=0;i<names.length;i+=4)await Promise.all(names.slice(i,i+4).map(src=>new Promise((ok,fail)=>{
  const a=new Audio()
  a.onloadedmetadata=()=>{
   if(Math.abs(a.duration-voiceTracks[src].levels.length/25)>0.12)fail(Error('duration '+src))
   else ok()
  }
  a.onerror=()=>fail(Error('decode '+src))
  a.preload='metadata'
  a.src=src
 })))
 return names.length
})
assert.equal(tracks,216)
await p.evaluate(()=>{switchAge(0);shadowLesson(159)})
assert.equal(await p.locator('#shadow-slow').count(),0)
assert.equal(await p.evaluate(()=>miEligible(159)),false)
for(const [id,speed,age] of [[136,1,0],[159,0.75,2]]){
 await p.evaluate(([id,age])=>{switchAge(age);shadowLesson(id)},[id,age])
 await p.click(speed===1?'#shadow-normal':'#shadow-slow')
 await p.waitForFunction(rate=>shadowTake.reference.playbackRate===rate && shadowTake.reference.currentTime>0, speed)
 await p.evaluate(()=>closeBox())
}
await p.evaluate(()=>switchAge(0))
console.log('PASS 216 lesson tracks, age-restricted access and normal/slow playback on eligible routes')
const videoCount=await p.evaluate(async()=>{
 for(const item of bank){
  if(!hasVideo(item.id))throw Error('missing video '+item.id)
  const v=document.createElement('video')
  await new Promise((resolve,reject)=>{
   v.onloadedmetadata=resolve
   v.onerror=()=>reject(Error('decode '+item.id))
   v.src=item.id+'.mp4'
   v.preload='metadata'
  })
  if(!v.videoWidth || !(v.duration>(lessonChapters[item.id]?.[3]||0)))throw Error('duration '+item.id)
  v.removeAttribute('src')
  v.load()
 }
 return bank.length
})
assert.equal(videoCount,72)
await p.evaluate(()=>learn(136))
await p.click('.lesson-movie summary')
await p.getByRole('button',{name:'自己选',exact:true}).click()
await p.waitForFunction(()=>document.querySelector('.lesson-movie video').currentTime>lessonChapters[136][2])
await p.evaluate(()=>document.querySelector('.lesson-movie video').currentTime=lessonChapters[136][3]-2)
await p.locator('.movie-quiz').waitFor()
assert(await p.evaluate(()=>document.querySelector('.lesson-movie video').paused))
await p.locator('.movie-quiz').getByText('Where',{exact:true}).click()
await p.locator('.movie-quiz').getByText('How',{exact:true}).click()
assert.match(await p.innerText('.movie-quiz'),/答对了/)
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2))
await p.getByRole('button',{name:'看解析',exact:true}).click()
await p.waitForFunction(()=>document.querySelector('.lesson-movie video').currentTime>=lessonChapters[136][3])
await p.click('.lesson-movie summary')
await p.waitForFunction(()=>document.querySelector('.lesson-movie video').paused)
console.log('PASS 72 videos, seek, quiz pause, retry, solution and collapse')
const videoState=await p.evaluate(()=>{
 const profile=read('progress')
 const records=Object.values(profile.history).filter(x=>x.source==='video')
 return {n:records.length,correct:records[0].correct,q:records[0].qid,
   weak:IslandMastery.weak(profile,136),due:IslandMastery.due(profile,136)===date(1),
   label:mistakeDetail(get(136),records[0],true)}
})
assert.equal(videoState.n,1)
assert.equal(videoState.correct,false)
assert.equal(videoState.q,'c0')
assert(videoState.weak && videoState.due)
assert.match(videoState.label,/视频练习/)
assert.match(videoState.label,/Where/)
await p.evaluate(()=>{
 const panel=document.querySelector('.movie-quiz')
 movieExercise(panel,questionByKey(136,'c0'))
 panel.querySelector('button').click()
})
assert.equal(await p.evaluate(()=>Object.values(u.history).filter(x=>x.source==='video').length),1)
assert.equal(await p.evaluate(()=>{
 for(const x of bank){
  for(const age of [0,1,2]){
   const tests=questionPool(x.id,age).filter(y=>y.q!=='c0')
   if(!tests.length || tests.some(y=>!questionByKey(x.id,y.q)))return x.id
  }
 }
 return -1
}),-1)
await p.evaluate(()=>learn(0))
await p.click('.lesson-movie summary')
await p.click('.movie-extra')
await p.locator('.movie-quiz').waitFor()
assert.equal(await p.locator('.movie-quiz .option').count(),3)
console.log('PASS first video miss, next day review, original answer, replay and 72 practice pools')
await p.evaluate(()=>{u=defaultLearner();u.age=1;u.coins=200;go(4)})
assert.equal(await p.locator('.rescue-go').count(),0)
await p.evaluate(async()=>{await buy(3);await buy(1);wear(1);wear(1)})
assert.equal(await p.evaluate(()=>u.dress),1)
for(let i=0;i<3;i++){
 if(i)await p.evaluate(async n=>{for(let k=0;k<n;k++)await buy(0)},i===1?3:5)
 assert.equal(await p.locator('.rescue-go').count(),i+1)
 for(let j=0;j<2;j++){
  await p.locator('.rescue-go').nth(i).click()
  await p.locator('.rescue-route').nth(j).click()
  const answer=[1,0,1,0,0,1][2*i+j]
  await p.locator('.rescue-pick').nth(1-answer).click()
  assert.match(await p.innerText('#rescue-note'),/再想/)
  await p.locator('.rescue-pick').nth(answer).click()
  await p.waitForFunction(()=>dlg.querySelector('audio')?.duration>0)
  assert.match(await p.innerText('dialog'),/获得纪念章/)
  assert(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+2))
  await p.getByRole('button',{name:'回到家园',exact:true}).click()
 }
}
await p.reload()
await p.waitForFunction(()=>typeof u!=='undefined' && u?.rescue===63)
await p.evaluate(()=>go(4))
assert.match(await p.innerText('.rescue-shelf'),/6 \/ 6/)
assert.equal(await p.evaluate(()=>u.coins),40)
const conflicts=await p.evaluate(()=>{
 const base={...defaultLearner(),coins:50}
 const rejected=merge(base,{...base,coins:0,adopt:true,rescue:1},{...base,coins:30,home:[0]})
 const both={...base,adopt:true,food:8}
 const union=merge(both,{...both,rescue:21,coins:20,items:[1],dress:1},{...both,rescue:42,coins:20,items:[1],dress:1})
 return [!!rejected.adopt,rejected.rescue,rejected.coins,union.rescue,union.coins,union.items,union.dress]
})
assert.deepEqual(conflicts,[false,0,30,63,20,[1],1])
console.log('PASS adoption, feeding, clothing, six routes, reload, duplicate purchase and spending conflict')
const privacy=await p.evaluate(async()=>{
 const fetchBefore=window.fetch
 let sent=0
 window.fetch=async()=>{sent++;throw Error('unexpected request')}
 try{
  box('造句','<textarea id="sentence"></textarea><button id="check">检查</button><div id="response"></div>')
  $('#sentence').value='I like tea. student＠example.org'
  await sendSentence(0,$('#check'))
  const sentence=$('#response').textContent
  await askTutor({task:'speech',text:'Call +86 138-0000-0000.'})
  return {sent,sentence,voice:$('#response').textContent,normal:hasTutorContact('手机号用英语怎么说？')}
 }finally{window.fetch=fetchBefore}
})
assert.equal(privacy.sent,0)
assert.equal(privacy.normal,false)
assert.match(privacy.sentence,/尚未发送/)
assert.match(privacy.voice,/尚未发送/)
console.log('PASS client preflight for sentence and speech, no fetch')
const grants=await p.evaluate(async()=>{
 const saved=[]
 call=async(op,payload)=>op==='relations'?{children:[{id:7,minor:true,name:'小鹿',permissions:[],consentVersion:'rev'+saved.length}]}:saved.push({op,...payload})
 relations=async()=>{}
 await guardianAI(7)
 dlg.querySelector('.grantAI').checked=true
 await saveGuardianAI(7)
 await recordingSettings(7)
 dlg.querySelector('#record-consent').checked=true
 await updateRecording(7)
 return saved
})
assert.equal(grants[0].tasks.length,1)
assert.deepEqual(grants.map(x=>[x.op,x.target,x.consentVersion]),[['familyAI',7,'rev0'],['familyRecording',7,'rev1']])
assert.equal(grants[1].allow,true)
console.log('PASS guardian AI and recording forms use displayed consent version')
}finally{await b.close()}
})()
