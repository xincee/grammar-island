const fs=require('node:fs'),path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict')
const crypto=require('node:crypto')
const {chromium}=require('./offline-tests/node_modules/playwright')
const list=require('./assets/unit-data.js'),data=require('./assets/reader-data.js')
const R=require('./assets/reader-progress.js'),Q=require('./assets/reader-quiz.js')
const prefix='const ReaderClips='
const manifest=JSON.parse(fs.readFileSync('assets/reader-clips.js','utf8').slice(prefix.length))
const tasks=data.tasks(list)
assert.equal(list.length,66)
assert.equal(Object.keys(tasks).length,706)
assert.deepEqual(Object.keys(manifest).sort(),Object.keys(tasks).sort())
assert.deepEqual(fs.readdirSync('assets').filter(x=>/^read-.*\.m4a$/.test(x)).sort(),Object.keys(tasks).sort())
let total=0
for(const x of list){
  const all=x.read.text.flat()
  assert.equal(R.lengths[x.id],all.length)
  assert.ok(all.length>0&&all.length<31)
  let history={}
  for(const [i,[s,zh]]of all.entries()){
    const file=data.file(x.id,i)
    const clip=manifest[file]
    assert.equal(clip.text,s.replaceAll('*',''))
    assert.equal(tasks[file][0],clip.text)
    assert.ok(zh.length>0)
    assert.match(clip.levels,/^[0-9a-f]{10,300}$/)
    assert.ok(clip.levels.includes('f')&&clip.levels.includes('0'))
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync('assets/'+file)).digest('hex'),clip.digest)
    const question=Q.item(s)
    assert.equal(question.plain,clip.text)
    assert.ok(question.prompt.includes('___'))
    assert.equal(Q.grade(question.answer,' '+question.answer.toUpperCase()+'! '),'right')
    assert.equal(Q.grade(question.answer,'!'),'blank')
    assert.equal(R.next(history,x.id),i)
    assert.equal(R.mark(history,x.id,i,2)[x.id][2],R.row(history,x.id)[2])
    for(const type of [0,1,2])history=R.mark(history,x.id,i,type)
    assert.ok(R.valid(history))
    total+=clip.levels.length/25
  }
  assert.deepEqual(R.totals(history,x),{complete:true,n:all.length,heard:all.length,stars:all.length,solo:all.length})
  assert.equal(R.next(history,x.id),0)
}
assert.equal(Q.grade('café','cafe'),'accent')
assert.equal(Q.grade('señora','senora'),'accent')
assert.equal(Q.grade('isn’t',"isn't"),'right')
assert.equal(Q.grade('does','does not'),'word')
assert.equal(Q.grade('us','they'),'retry')
const remote={k01:[10,3,2],j01:[7,2,1]},base={k01:[2,2,2]},local={k01:[6,4,6],e04:[0,1,0]}
const mixed=R.merge(base,local,remote)
assert.deepEqual(mixed,{k01:[14,5,6],j01:[7,2,1],e04:[0,1,0]})
assert.deepEqual(R.merge(base,local,mixed),mixed)
assert.deepEqual(R.retain(remote),remote)
assert.deepEqual(R.retain(remote,{k01:[0,0,0]}),{k01:[10,0,2],j01:[7,2,1]})
for(const bad of [null,[],{xx:[0,0,0]},{a02:[0,0,1]},{k01:[2048,0,0]},{j01:[-1,0,0]},{e01:[3,1.5,0]},{s01:[1,0,0,'input']}]){
  assert.equal(R.valid(bad),false)
}
console.log('PASS 66 reading units, 706 aligned narration clips and listening questions, '+total.toFixed(1)+'s of waveform frames, bookmarks and progress conflicts')
const assetURL=url.pathToFileURL(path.resolve('assets/index.html')).href
async function exercise(){
 const browser=await chromium.launch(require('./chrome-audio.cjs'))
 try{
  const p=await browser.newPage({viewport:{width:320,height:710},offline:true,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(9500)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(assetURL)
  await p.locator('.mode-choice').first().click()
  await p.evaluate(()=>go(6))
  await p.click('.read-link')
  assert.equal(await p.locator('.read-volume').count(),8)
  await p.locator('.read-volume').first().click()
  assert.equal(await p.innerText('.read-caption'),'I am Lucy.')
  assert.equal(await p.locator('[data-read=spell] .art svg').count(),1)
  assert.equal(await p.innerText('[data-read=spell]'),'听写单词')
  const baseline=await p.evaluate(()=>[u.coins,u.attempts,JSON.stringify(u.done),u.right])
  const activeDay=()=>p.evaluate(()=>!!u.days[today()])
  assert.equal(await activeDay(),false)
  const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&(!dlg.open||dlg.scrollWidth<=dlg.clientWidth+1))
  assert.ok(await fits())
  await p.click('[data-text=hear]')
  assert.doesNotMatch(await p.innerText('.reader'),/I am Lucy|我是 Lucy/)
  await p.click('[data-text=both]')
  assert.match(await p.innerText('.read-caption'),/我是 Lucy/)
  await p.click('[data-read=star]')
  assert.equal(await p.getAttribute('[data-read=star]','aria-pressed'),'true')
  await p.selectOption('[data-read-pick=speed]','0.75')
  await p.click('[data-read=play]')
  await p.waitForFunction(()=>activeReader.clip.currentTime>0)
  assert.equal(await p.evaluate(()=>activeReader.clip.playbackRate),.75)
  await p.waitForFunction(()=>activeReader.i===1&&activeReader.clip.currentTime>0)
  await p.evaluate(()=>pauseIslandMedia())
  assert.deepEqual(await p.evaluate(()=>[activeReader.running,activeReader.clip.paused,u.reader.k01]),[false,true,[1,1,0]])
  await p.reload()
  await p.waitForSelector('.now-in')
  await p.click('.read-link')
  assert.deepEqual(await p.evaluate(()=>[activeReader.i,activeReader.prefs.speed,activeReader.prefs.mode]),[1,.75,'both'])
  await p.click('[data-read=prev]')
  await p.selectOption('[data-read-pick=speed]','1')
  await p.selectOption('[data-read-pick=kind]','line')
  await p.click('[data-read=shadow]')
  await p.click('#shadow-normal')
  await p.waitForFunction(()=>shadowTake.reference.currentTime>0)
  assert.equal(await p.evaluate(()=>shadowTake.reference.getAttribute('src')),'read-k01-0.m4a')
  await p.getByRole('button',{name:'回到听读',exact:true}).click()
  assert.ok(await p.evaluate(()=>!shadowTake&&!dlg.open&&readerCurrent(activeReader)))
  await p.click('[data-read=spell]')
  await p.fill('.read-dict input','privateUnsavedWord')
  await p.waitForFunction(()=>dlg.querySelector('audio')?.ended)
  await p.press('.read-dict input','Enter')
  assert.match(await p.innerText('.read-answer'),/再听/)
  assert.ok(!await p.evaluate(()=>JSON.stringify(localStorage).includes('privateUnsavedWord')))
  await p.fill('.read-dict input','am')
  await p.press('.read-dict input','Enter')
  assert.equal(await p.evaluate(()=>u.reader.k01[2]),0)
  assert.equal(await activeDay(),false,'playback, stars and assisted answers cannot count toward a streak')
  await p.click('[data-retry]')
  await p.waitForFunction(()=>dlg.querySelector('audio')?.ended)
  await p.fill('.read-dict input','AM')
  await p.press('.read-dict input','Enter')
  assert.match(await p.innerText('.read-answer'),/独立听写正确/)
  assert.deepEqual(await p.evaluate(()=>u.reader.k01),[1,1,1])
  assert.equal(await activeDay(),true,'one independent dictation counts for today')
  assert.deepEqual(await p.evaluate(()=>[u.coins,u.attempts,JSON.stringify(u.done),u.right]),baseline)
  await p.click('[data-leave]')
  await p.click('[data-read=play]')
  await p.waitForFunction(()=>!activeReader.running)
  assert.equal(await p.evaluate(()=>activeReader.i),0)
  await p.selectOption('[data-read-pick=kind]','loop')
  await p.click('[data-read=play]')
  await p.evaluate(()=>{window.readerTurn=activeReader.attempt})
  await p.waitForFunction(()=>activeReader.attempt>readerTurn&&activeReader.clip.currentTime>0)
  assert.equal(await p.evaluate(()=>activeReader.i),0)
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
  assert.ok(await p.evaluate(()=>!activeReader.running&&activeReader.clip.paused))
  await p.selectOption('[data-read-pick=kind]','all')
  await p.click('[data-row="10"]')
  await p.waitForSelector('[data-read=gap]')
  assert.deepEqual(await p.evaluate(()=>[u.reader.k01[0],u.exams?.['u-k01-read']||null]),[1025,null])
  await p.click('[data-read=gap]')
  assert.equal(await p.evaluate(()=>activeReader.i),1)
  await p.click('[data-read=paper]')
  assert.ok(await p.evaluate(()=>!activeReader&&!!document.querySelector('.un .paper')))
  await p.click('.read-link.in-paper')
  await p.click('.leaf-top button')
  assert.equal(await p.locator('.un .paper').count(),1)
  await p.evaluate(()=>readerShelf('stars'))
  assert.equal(await p.locator('.read-picked').count(),1)
  await p.click('.read-picked')
  assert.equal(await p.evaluate(()=>activeReader.i),0)
  await p.click('[data-read=star]')
  await p.click('.leaf-top button')
  assert.equal(await p.locator('.read-picked').count(),0)
  console.log('PASS real offline autoplay, speed, pause, single sentence, loop, background cancellation, skip guard, shadow and independent dictation, drafts excluded, reader-to-quiz return')
  await p.evaluate(()=>{u.age=2;u.lang='es';go(6)})
  await p.click('.read-link')
  assert.equal(await p.locator('.read-volume').count(),20)
  await p.locator('.read-volume').first().click()
  await p.click('[data-read=next]')
  await p.click('[data-read=shadow]')
  assert.equal(await p.getAttribute('.shadow-text','lang'),'es')
  assert.match(await p.innerText('.mi-instructor'),/西语示范/)
  await p.getByRole('button',{name:'回到听读',exact:true}).click()
  await p.click('[data-read=spell]')
  await p.waitForFunction(()=>dlg.querySelector('audio')?.ended)
  await p.fill('.read-dict input','cafe')
  await p.press('.read-dict input','Enter')
  assert.match(await p.innerText('.read-answer'),/重音/)
  await p.fill('.read-dict input','caf')
  await p.click('.read-dict [data-key="é"]')
  assert.equal(await p.inputValue('.read-dict input'),'café')
  await p.press('.read-dict input','Enter')
  assert.match(await p.innerText('.read-answer'),/写对了/)
  assert.ok(await fits())
  await p.click('[data-leave]')
  await p.evaluate(()=>{u.mute=true})
  await p.click('[data-read=spell]')
  assert.ok(await p.evaluate(()=>dlg.querySelector('audio').paused))
  await p.click('[data-hint]')
  await p.click('[data-hint]')
  assert.match(await p.innerText('.read-answer'),/café/)
  assert.equal(await p.evaluate(()=>u.reader.e01[2]),0)
  await p.click('[data-leave]')
  assert.ok(await p.evaluate(()=>!readerBook(unitById.k01)))
  assert.ok(await p.evaluate(()=>{
    const same=structuredClone(u)
    same.reader.e01[1]=2
    applySyncedProfile(same)
    return readerCurrent(activeReader)&&document.querySelector('[data-read=star]').getAttribute('aria-pressed')==='true'
  }))
  assert.ok(await p.evaluate(()=>{
    const old=activeReader.clip
    applySyncedProfile({...u,lang:'en'})
    return !activeReader&&old.paused&&!old.isConnected&&!!document.querySelector('.now-in')
  }))
  const checked=await p.evaluate(()=>{
    const issues=[]
    let sentences=0,books=0
    const fit=(el,label)=>{if(el.scrollWidth>el.clientWidth+1)issues.push([label,el.scrollWidth,el.clientWidth])}
    for(const [age,course,language,expected]of [[0,null,'en',8],[1,'middle','en',16],[1,'senior','en',9],[2,null,'en',13],[2,null,'es',20]]){
      u.age=age;u.lang=language;u.exams=course?{path:course}:{};go(0);readerShelf()
      const collection=readerList()
      if(collection.length!==expected)issues.push([age,course,collection.length])
      fit(document.documentElement,studyPath())
      for(const {x,lines}of collection){
        books++
        readerOpen(x.id)
        const root=activeReader.root
        root.querySelector('[data-text=both]').click()
        fit(document.documentElement,x.id)
        if(root.querySelectorAll('[data-row]').length!==lines.length)issues.push([x.id,'index'])
        for(const [i,{text,zh}]of lines.entries()){
          activeReader.i=i
          readerCaption(activeReader)
          const label=x.id+'-'+i
          const caption=root.querySelector('.read-caption')
          if(caption.firstElementChild.textContent!==text||caption.lastElementChild.textContent!==zh)issues.push([label,'translation'])
          fit(caption,label)
          sentences++
        }
        stopReader(true)
      }
    }
    go(0)
    return {issues,sentences,books}
  })
  assert.deepEqual(checked,{issues:[],sentences:706,books:66})
  console.log('PASS Spanish diacritics, Spanish shadow, muted hint flow, all five age/language routes, 66 articles and 706 bilingual captions at 320px')
  const results=await p.evaluate(async()=>{
    const all=Object.entries(ReaderClips),issues=[]
    let duration=0
    const players=Array.from({length:8},()=>new Audio())
    async function listen([file,clip],slot){
      const el=players[slot],url=new URL(file,document.baseURI).href
      try{
        const loaded=await new Promise(resolve=>{
          const token=setTimeout(()=>resolve(false),8000)
          const finish=ok=>{clearTimeout(token);resolve(ok)}
          el.oncanplay=()=>finish(true)
          el.onerror=()=>finish(false)
          el.preload='auto';el.src=url;el.load()
        })
        if(!loaded||el.currentSrc!==url||!Number.isFinite(el.duration)||Math.abs(el.duration-clip.levels.length/25)>.12)
          issues.push({file,loaded,sameSource:el.currentSrc===url,ready:el.readyState,network:el.networkState,code:el.error?.code,duration:el.duration,expected:clip.levels.length/25})
        else duration+=el.duration
      }finally{el.oncanplay=el.onerror=null;el.removeAttribute('src');el.load()}
    }
    for(let n=0;n<all.length;n+=players.length)await Promise.all(all.slice(n,n+players.length).map(listen))
    return {duration:Math.round(duration),issues}
  })
  assert.deepEqual(results.issues,[])
  assert.deepEqual(errors,[])
  console.log('PASS Chrome buffered all 706 local AAC files, '+results.duration+'s actual media duration, no external requests')
 }finally{await browser.close()}
}
exercise().catch(e=>{console.error(e);process.exitCode=1})
