const {chromium}=require('./offline-tests/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),url=require('node:url')
const assert=require('node:assert/strict'),{createHash}=require('node:crypto')
const lines=require('./assets/echo-lines.js'),scenes=require('./assets/echo-scenes.js')
const english=require('./assets/lesson-notes.js').lessonNotes
const spanish=Object.fromEntries(require('./assets/spanish-data.js').map(x=>[x.id,x.note]))
const notes={...english,...spanish}
const manifest=JSON.parse(fs.readFileSync('assets/echo-clips.js','utf8').slice('const EchoClips='.length))
const tasks=lines.tasks(notes),keys=Object.keys(tasks),lookup=new Set()
assert.equal(Object.keys(english).length,72)
assert.equal(Object.keys(spanish).length,61)
assert.deepEqual(Object.keys(notes),Object.keys(scenes.scenes))
assert.equal(keys.length,1644)
assert.deepEqual(Object.keys(manifest).sort(),[...keys].sort())
assert.deepEqual(fs.readdirSync('assets').filter(s=>/^echo-.*\.m4a$/.test(s)).sort(),[...keys].sort())
for(const k of keys){
 const clip=manifest[k],bytes=fs.readFileSync('assets/'+k)
 assert.equal(clip.text,tasks[k][0],k)
 assert.ok(lines.spoken(clip.text))
 assert.match(clip.levels,/^[\da-f]{11,300}$/)
 assert.equal(bytes.toString('ascii',4,8),'ftyp')
 assert.equal(clip.digest,createHash('sha256').update(bytes).digest('hex'),k)
 lookup.add(lines.key(lines.language(k.split('-')[1]),clip.text))
}
assert.equal(lookup.size,keys.length)
let tagged=0
for(const item of lines.entries(notes)){
 assert.ok(lookup.has(lines.key(item.lang,item.text)))
 if(item.part==='mistakes'){
  const note=item.depth?notes[item.id].deep:notes[item.id]
  assert.equal(item.text,note.mistakes[item.i][1])
 }
 tagged++
}
assert.equal(tagged,1713)
for(const id of Object.keys(notes)){
 const q=scenes.find(id,notes)
 assert(q,'unresolved prompt '+id)
 assert.equal(q.lines[q.correct],scenes.scenes[id][1])
 assert.equal(q.lines[1-q.correct],scenes.scenes[id][2])
 assert.notEqual(q.lines[0].toLowerCase(),q.lines[1].toLowerCase())
 assert.ok(q.ask&&q.explain)
 for(const text of q.lines)assert.ok(lookup.has(lines.key(lines.language(id),text)))
}
assert.equal(scenes.find(535,notes).lines[0],'Le doy el libro.')
assert.equal(scenes.find(535,{535:{compare:[['Se lava.','Se lo doy.','wrong pairing']]}}),null)
assert.equal(manifest['echo-101-0c1-0.m4a'].digest,manifest['echo-101-0c1-1.m4a'].digest)
for(const x of [null,[],{0:0},{0:3},{0:'2'},{'00':1},{700:2},{104:{wrong:'secret'}}])assert.ok(!scenes.valid(x))
assert.deepEqual(scenes.combine({100:2,0:1},{100:1,0:2,500:1}),{100:2,0:2,500:1})
console.log('PASS all 133 contextual tasks anchored to both accepted phrases, 1713 references and 1644 verified AAC digests')
async function run(){
 const browser=await chromium.launch(require('./chrome-audio.cjs'))
 try{
  const p=await browser.newPage({offline:true,viewport:{width:320,height:735},reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(9000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(url.pathToFileURL(path.resolve('assets/index.html')).href)
  await p.locator('.mode-choice').first().click()
  await p.evaluate(()=>go(6))
  await p.click('.echo-door')
  const snap=async name=>{if(process.env.ECHO_QA)await p.screenshot({path:path.join(process.env.ECHO_QA,'echo-'+name+'.png')})}
  const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&(!dlg.open||dlg.scrollWidth<=dlg.clientWidth+1))
  const vote=async right=>{
   const target=await p.evaluate(right=>echoActive.order.indexOf(right?echoActive.quiz.correct:1-echoActive.quiz.correct),right)
   await p.click('[data-answer="'+target+'"]')
   await p.waitForSelector('[data-again]')
  }
  assert.equal(await p.locator('.echo-row').count(),65)
  assert.equal(await p.locator('[data-echo-id="153"]').count(),0)
  assert.equal(await p.evaluate(()=>!!echoCourse(153)),false)
  const before=await p.evaluate(()=>[u.coins,u.attempts,JSON.stringify(u.done),u.right])
  await p.click('.echo-library .go')
  assert.equal(await p.locator('.echo-excerpt:visible').count(),0)
  assert.ok(await p.locator('[data-answer="0"]').isDisabled())
  await p.click('[data-slow]')
  await p.click('[data-together]')
  await p.waitForFunction(()=>echoActive.clip?.currentTime>.06)
  assert.equal(await p.evaluate(()=>echoActive.clip.playbackRate),.75)
  assert.deepEqual(await p.evaluate(()=>{
    const clip=echoActive.clip
    pauseIslandMedia()
    return [clip.paused,echoActive.heard.size,echoActive.clip,!!u.echo]
  }),[true,0,null,false])
  await p.click('[data-hear="0"]')
  await p.waitForFunction(()=>echoActive.clip?.readyState===4)
  await p.evaluate(()=>{echoActive.clip.currentTime=echoActive.clip.duration-.04})
  await p.waitForFunction(()=>!echoActive.clip)
  assert.equal(await p.evaluate(()=>echoActive.heard.size),0)
  await p.click('[data-reveal]')
  assert.equal(await p.locator('.echo-excerpt:visible').count(),2)
  await vote(true)
  assert.deepEqual(await p.evaluate(()=>[u.echo,!!u.days[today()]]),[{100:1},false])
  assert.ok(await fits())
  const original=await p.evaluate(()=>echoActive.order)
  await p.click('[data-again]')
  assert.deepEqual(await p.evaluate(()=>echoActive.order),original.reverse())
  await p.click('[data-together]')
  await p.waitForFunction(()=>echoActive.heard.size===2)
  await vote(false)
  assert.match(await p.innerText('.echo-feedback'),/更合适/)
  assert.deepEqual(await p.evaluate(()=>[u.echo[100],!!u.days[today()]]),[1,false])
  await p.click('[data-echo-back]')
  await p.click('[data-filter=again]')
  assert.equal(await p.locator('.echo-row').count(),1)
  await p.click('.echo-row')
  await p.setViewportSize({width:390,height:844})
  await snap('question')
  await p.click('[data-together]')
  await p.waitForFunction(()=>echoActive.heard.size===2)
  await vote(true)
  await p.waitForFunction(()=>!echoActive.clip&&!!u.days[today()])
  assert.match(await p.innerText('.echo-feedback'),/独立听懂/)
  assert.equal(await p.evaluate(()=>u.echo[100]),2)
  assert.equal(await p.evaluate(()=>u.trail[today()]),4)
  assert.deepEqual(await p.evaluate(()=>[u.coins,u.attempts,JSON.stringify(u.done),u.right]),before)
  await snap('success')
  assert.equal(await p.locator('[data-next]').count(),0,'do not advance out of the filtered group')
  await p.click('[data-echo-back]')
  assert.equal(await p.locator('.echo-row').count(),0)
  await p.click('[data-filter=all]')
  await p.locator('.echo-row[data-echo-id="100"]').click()
  await p.click('[data-reveal]')
  await vote(false)
  await p.click('[data-next]')
  assert.notEqual(await p.evaluate(()=>echoActive.id),100)
  await p.click('[data-echo-back]')
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>u.echo),{100:2})
  assert.deepEqual(await p.evaluate(()=>merge(defaultLearner(),{...defaultLearner(),echo:{100:1,0:2}},{...defaultLearner(),echo:{100:2,500:1}}).echo),{0:2,100:2,500:1})
  console.log('PASS uninterrupted A/B hearing, skip guard, 0.75 speed, interruption, incorrect, assisted and independent outcomes, progression and reload')
  await p.evaluate(()=>{echoPlay(100);document.querySelector('[data-hear="0"]').click()})
  await p.waitForFunction(()=>echoActive.clip?.readyState===4)
  await p.evaluate(()=>echoActive.clip.pause())
  await p.waitForFunction(()=>!echoActive.clip)
  assert.match(await p.innerText('.echo-tip'),/播放中断/)
  assert.equal(await p.evaluate(()=>echoActive.heard.size),0)
  await p.click('[data-reveal]')
  assert.ok(await p.locator('[data-answer="0"]').isEnabled())
  await p.click('[data-echo-back]')
  console.log('PASS stalled local playback, stopped controller and accessible written fallback')
  await p.evaluate(()=>learn(100))
  await p.locator('.lesson-detail .fold').first().locator('summary').click()
  await p.locator('.lesson-pair .echo-phrase').first().click()
  await p.waitForFunction(()=>echoActive.clip?.currentTime>.05)
  assert.equal(await p.locator('.echo-excerpt:visible').count(),2)
  assert.equal(await p.innerText('.echo-excerpt >> nth=0'),'He teaches us.')
  await p.click('[data-shadow="1"]')
  assert.match(await p.innerText('.shadow-text'),/He is our teacher/)
  await p.click('#shadow-slow')
  await p.waitForFunction(()=>shadowTake.reference.currentTime>0)
  assert.equal(await p.evaluate(()=>shadowTake.reference.playbackRate),.75)
  await p.click('.echo-return')
  assert.equal(await p.evaluate(()=>echoActive.id),100)
  await p.click('[data-echo-back]')
  await p.locator('.lesson-detail .fold').nth(1).locator('summary').click()
  await p.locator('.lesson-slip .echo-phrase').first().click()
  assert.equal(await p.innerText('.echo-excerpt'),'Tom and I are friends.')
  assert.equal(await p.locator('[data-hear]').count(),1)
  await p.evaluate(()=>{window.previousAudio=echoActive.clip;closeBox()})
  assert.deepEqual(await p.evaluate(()=>[previousAudio.paused,!!echoActive]),[true,false])
  await p.evaluate(()=>{echoPlay(100);applySyncedProfile({...u,age:2,lang:'es'})})
  assert.deepEqual(await p.evaluate(()=>[!!echoActive,dlg.open,nowLang()]),[false,false,'es'])
  await p.evaluate(()=>{go(6);echoShelf()})
  assert.equal(await p.locator('.echo-row').count(),61)
  await p.locator('.echo-row[data-echo-id="500"]').click()
  await p.click('[data-together]')
  await p.waitForFunction(()=>echoActive.heard.size===2)
  await vote(true)
  assert.deepEqual(await p.evaluate(()=>u.echo),{100:2,500:2})
  await p.click('[data-echo-back]')
  await p.evaluate(()=>{learn(500);echoPhrase(500,0,'compare',0)})
  assert.deepEqual(await p.locator('.echo-excerpt').allTextContents(),['pero','perro'])
  await p.click('[data-shadow="0"]')
  await p.click('#shadow-normal')
  await p.waitForFunction(()=>shadowTake.reference.currentTime>0)
  assert.equal(await p.evaluate(()=>shadowTake.reference.getAttribute('src')),'echo-500-0c0-0.m4a')
  await p.click('.echo-return')
  await p.click('[data-echo-back]')
  console.log('PASS correct-only lesson audio, paired examples, shadowing, cancellation, stale route, Spanish listening and shadow reference')
  await p.setViewportSize({width:320,height:706})
  const checked=await p.evaluate(async()=>{
    const failures=[]
    let count=0,links=0
    function check(node,tag){
      if(node.scrollWidth>node.clientWidth+1)failures.push(tag)
    }
    for(const lang of ['en','es']){
      u.lang=lang;u.age=2;u.mute=true;go(6);echoShelf()
      const ids=echoList()
      for(const id of ids){
        learn(id)
        const door=$('.echo-door')
        if(!door)failures.push('missing '+id)
        main.querySelectorAll('.lesson-detail details').forEach(x=>x.open=true)
        check(document.documentElement,id+' full')
        for(const button of main.querySelectorAll('.echo-phrase')){
          check(button,id+' button')
          button.click()
          if(!echoActive||echoActive.id!==id||echoActive.lines.some(x=>!x.file))throw Error('bad audio control '+id)
          if(button.closest('.lesson-slip')&&echoActive.lines.length!==1)throw Error('wrong sentence in demo '+id)
          check(dlg,id+' demo')
          closeBox()
          links++
        }
        door.click()
        const r=echoActive
        if(!r||r.id!==id||r.lines.length!==2||!r.lines.every(x=>x.file))throw Error('id '+id)
        check(dlg,id+' ask')
        const show=$('[data-reveal]')
        show.click()
        check(dlg,id+' revealed')
        const i=r.order.indexOf(r.quiz.correct)
        await echoJudge(r,i)
        check(dlg,id+' result')
        if(!$('.echo-feedback')?.textContent.includes(r.quiz.lines[r.quiz.correct]))failures.push('feedback '+id)
        if(u.echo[id]!==([100,500].includes(id)?2:1))failures.push('credit '+id)
        closeBox();count++
      }
    }
    return {count,links,failures}
  })
  assert.equal(checked.count,133)
  assert.ok(checked.links>1000,checked.links)
  assert.deepEqual(checked.failures,[])
  console.log('PASS 133 lesson pages and '+checked.links+' playable lesson controls, 320px prompts and results, non-downgrading review')
  const result=await p.evaluate(async()=>{
    const all=Object.entries(EchoClips),errors=[]
    let duration=0
    // Keep the number of media elements bounded across all 1,644 sources.
    const players=Array.from({length:8},()=>new Audio())
    async function load([file,clip],slot){
      const el=players[slot],url=new URL(file,document.baseURI).href
      try{
        const loaded=await new Promise(resolve=>{
          const timer=setTimeout(()=>resolve(false),9000)
          const done=ok=>{clearTimeout(timer);resolve(ok)}
          el.oncanplay=()=>done(true)
          el.onerror=()=>done(false)
          el.preload='auto';el.src=url;el.load()
        })
        if(!loaded||el.currentSrc!==url||!(el.duration>0)||Math.abs(el.duration-clip.levels.length/25)>.12)
          errors.push({file,loaded,sameSource:el.currentSrc===url,ready:el.readyState,network:el.networkState,code:el.error?.code,duration:el.duration})
        else duration+=el.duration
      }finally{el.oncanplay=el.onerror=null;el.removeAttribute('src');el.load()}
    }
    for(let n=0;n<all.length;n+=players.length)await Promise.all(all.slice(n,n+players.length).map(load))
    return {seconds:Math.round(duration),errors}
  })
  assert.deepEqual(result.errors,[])
  assert.deepEqual(errors,[])
  console.log('PASS Chrome buffered all 1644 local AAC files, '+result.seconds+'s actual duration and no external requests')
 }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
