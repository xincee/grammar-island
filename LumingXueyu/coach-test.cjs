const assert=require('node:assert/strict')
const {chromium}=require('./offline-tests/node_modules/playwright')
const {resolve,join}=require('node:path')
const {pathToFileURL}=require('node:url')
const launch=require('./chrome-audio.cjs')
const C=require('./assets/confidence.js')
const {lessonNotes}=require('./assets/lesson-notes.js')
const entries=Object.entries(lessonNotes).concat(require('./assets/spanish.js').data.map(x=>[x.id,x.note]))
assert.equal(entries.length,133)
let done={},count=0
for(const [id,lesson]of entries){
  assert.equal(new Set(lesson.mistakes.map(row=>row[2])).size,lesson.mistakes.length)
  for(const [n,[bad,good,reason]]of lesson.mistakes.entries()){
    assert.notEqual(bad,good)
    assert(reason.trim())
    const {target,offered}=C.puzzle(bad,good)
    assert.equal(target.join(' '),good)
    assert(offered.length>=2)
    done=C.teach(done,+id,n,n%2===0)
    assert(C.valid(done))
    count++
  }
}
assert.equal(count,401)
for(const x of [null,[],0,{'-1':[0,1,0,0]},{'01':[1,1,0,0]},{71:[1,2,0,0]},{2:[4,2,0,0]},
 {2:[1,0,0,0]},{2:[1,2,1,2]},{0:[1,2,999,1]},{0:[1,2,-1,0]},{500:[1,2,8,0]},{4000000000000011:[1,2,2,1]},
 {1:[1,2,0,0,'secret']},{1:[1,'2',0,0]},{1:[1,3e9,0,0]}])assert.equal(C.valid(x),false)
const base=C.rate({},0,2),a=C.teach(C.rate(base,0,3),0,1,false),b=C.teach(C.rate(base,0,1),0,0,true)
const together=C.combine(a,b)
assert.deepEqual(together[0],[1,2,3,1])
assert.deepEqual(C.combine(a,b),C.combine(b,a))
assert.deepEqual(C.combine(together,together),together)
assert.deepEqual(C.combine(together,C.rate(together,0,0))[0],[0,3,3,1])
assert.deepEqual(C.combine(C.combine(a,b),done),C.combine(a,C.combine(b,done)))
assert.deepEqual(C.queue(together,0),[2,1,0])
console.log('PASS confidence validation, concurrent edits and independent credit across '+entries.length+' lessons and '+count+' corrections')
async function main(){
 const browser=await chromium.launch(launch)
 try{
  const p=await browser.newPage({offline:true,locale:'zh-CN',reducedMotion:'reduce',viewport:{width:390,height:844}})
  const errors=[]
  p.setDefaultTimeout(5500)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected remote request')})
  const shot=async name=>{if(process.env.COACH_SHOTS)await p.screenshot({path:join(process.env.COACH_SHOTS,'coach-'+name+'.png')})}
  async function layout(selector){
    for(const width of [320,360,390,768,1280]){
      await p.setViewportSize({width,height:width<380?668:844})
      const issues=await p.evaluate(selector=>{
        const el=document.querySelector(selector),errors=[]
        if(document.documentElement.scrollWidth>innerWidth||el.scrollWidth>el.clientWidth+1||dlg.open&&dlg.scrollWidth>dlg.clientWidth+1)
          errors.push('overflow')
        for(const b of el.querySelectorAll('button')){
          if(b.getClientRects().length && b.getBoundingClientRect().height<43.9)errors.push(b.textContent+' too small')
        }
        return errors
      },selector)
      assert.deepEqual(issues,[],selector+' width '+width+' '+JSON.stringify(issues))
    }
    await p.setViewportSize({width:390,height:844})
  }
  await p.goto(pathToFileURL(resolve('assets/index.html')).href)
  await p.waitForFunction(()=>typeof u!=='undefined'&&u)
  await p.evaluate(()=>{u.age=0;u.mute=true;go(1)})
  await p.locator('#search').fill('一般现在时')
  await p.locator('[data-rate="0"]').first().click()
  await layout('.coach-panel')
  await shot('rate')
  await p.locator('[data-mark="1"]').click()
  assert.equal(await p.evaluate(()=>Coach.rank(0)),1)
  await p.locator('#search').clear()
  await p.locator('button[data-rank="1"]').click()
  await layout('.library .coach-row')
  assert.deepEqual(await p.locator('#results .coach-mark').allTextContents().then(a=>a.map(x=>x.trim())),['没看懂'])
  await shot('filter')
  await p.evaluate(()=>{u.mode='优先复习';u.count=2;plan()})
  assert.equal(await p.evaluate(()=>desk().plan[0]),0)
  await p.locator('#results .soft').first().click()
  await p.locator('.coach-entry .coach-launch').click()
  await layout('.coach-turn')
  await shot('reason')
  await p.locator('[data-go="reason-1"]').click()
  assert.match(await p.innerText('.coach-msg'),/另一个例子/)
  await p.locator('[data-go="reason-0"]').click()
  await p.locator('[data-go="hint"]').click()
  assert.match(await p.innerText('.coach-msg'),/跟提示/)
  await p.locator('[data-go="word-3"]').click()
  await p.locator('[data-go="check"]').click()
  assert.equal(await p.evaluate(()=>Object.keys(u.history||{}).length),0)
  await p.locator('[data-go="unpick-0"]').click()
  await p.locator('[data-go="word-0"]').click()
  await layout('.coach-turn')
  await shot('assemble')
  for(const n of [1,2,3])await p.locator('[data-go="word-'+n+'"]').click()
  await p.locator('[data-go="check"]').click()
  assert.match(await p.innerText('dialog h2'),/一起改对/)
  assert.deepEqual(await p.evaluate(()=>u.confidence[0]),[1,1,1,0])
  const audio=p.locator('.coach-turn audio')
  assert.equal(await audio.evaluate(async a=>{await a.play();return !a.paused}),true)
  await p.evaluate(()=>pauseIslandMedia())
  assert.equal(await audio.evaluate(a=>a.paused),true)
  await p.locator('[data-go="next-0"]').click()
  await p.locator('[data-go="reason-0"]').click()
  for(const n of [0,1,2,3])await p.locator('[data-go="word-'+n+'"]').click()
  await p.locator('[data-go="check"]').click()
  assert.deepEqual(await p.evaluate(()=>u.confidence[0]),[1,1,1,1])
  await shot('answer')
  await p.locator('.coach-turn summary').click()
  await p.locator('[data-mark="3"]').click()
  assert.deepEqual(await p.evaluate(()=>[u.confidence[0],u.done,u.coins,u.review||{},IslandTrail.includes(u.trail,today(),'spot')]),[[3,2,1,1],{},100,{},true])
  await p.evaluate(()=>go(3))
  await p.locator('.coach-summary .coach-launch').click()
  await layout('.coach-panel')
  assert.equal(await p.locator('.coach-directory button').count(),65)
  await shot('directory')
  await p.evaluate(()=>Coach.start(159))
  assert.equal(await p.locator('.coach-turn').count(),0)
  await p.evaluate(()=>{u.age=1;go(1);Coach.start(159)})
  await p.evaluate(()=>{const route=studyPath();u.age=0;all=visibleLessons();refreshReadingRoute(route)})
  assert.equal(await p.locator('.coach-turn').count(),0)
  await p.evaluate(()=>{u.age=2;go(1);Coach.shelf()})
  assert.equal(await p.locator('.coach-directory button').count(),72)
  await p.locator('#coach-query').fill('I wouldn’t be tired now.')
  assert((await p.locator('.coach-directory button').count())>0)
  await p.evaluate(()=>{go(1);u.lang='es';go(1)})
  assert.equal(await p.locator('button[data-rank="3"] span').innerText(),'0')
  await p.evaluate(()=>Coach.assess(500))
  await p.locator('[data-mark="2"]').click()
  await p.evaluate(()=>go(3))
  await p.locator('.coach-summary .coach-launch').click()
  assert.equal(await p.locator('.coach-directory button').count(),61)
  await p.locator('.coach-panel .primary').click()
  assert.match(await p.innerText('dialog'),/nino/)
  assert.equal(await p.locator('.coach-bubble p').getAttribute('lang'),'es')
  await p.reload()
  await p.waitForFunction(()=>u?.confidence?.[500])
  assert.equal(await p.evaluate(()=>Coach.rank(500)),2)
  await p.evaluate(()=>{u.lang='en';go(1);Coach.assess(0)})
  await p.locator('[data-mark="0"]').click()
  assert.deepEqual(await p.evaluate(()=>u.confidence[0]),[0,3,1,1])
  console.log('PASS fast ratings, priority review, hinted and independent repairs, playback pause, 320-1280px, route isolation, Spanish and offline restart')
  await p.setViewportSize({width:320,height:650})
  const result=await p.evaluate(async()=>{
    let n=0,repeated=0,one=0
    const verify=(ok,id,idx,step)=>{if(!ok)throw Error(id+'/'+idx+' '+step)}
    for(const [str,lesson]of Object.entries(lessonNotes)){
      const id=Number(str)
      if(id===500){u.lang='es';go(1)}
      learn(id)
      for(const [index,[bad,good,reason]]of lesson.mistakes.entries()){
        const check=(ok,msg)=>verify(ok,id,index,msg)
        Coach.start(id,index)
        check(dlg.querySelector('.coach-bubble p').textContent===bad,'prompt')
        const why=[...dlg.querySelectorAll('.coach-turn .option')].filter(b=>b.textContent===reason)
        check(why.length===1,'reason')
        why[0].click()
        const words=good.split(' ')
        if(new Set(words).size!==words.length)repeated++
        if(words.length===1)one++
        for(const word of words){
          const tile=[...dlg.querySelectorAll('.offered button')].find(b=>b.textContent===word)
          check(!!tile,'missing '+word)
          tile.click()
        }
        check(dlg.scrollWidth<=dlg.clientWidth+1,'overflow')
        dlg.querySelector('[data-go=check]').click()
        await new Promise(resolve=>setTimeout(resolve,0))
        const media=dlg.querySelector('audio')
        check(!!media && EchoClips[media.getAttribute('src')].text===good,'clip text')
        if(media.readyState<1)await new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>reject(Error('clip timeout '+id+'/'+index)),4500)
          media.addEventListener('loadedmetadata',()=>{clearTimeout(timer);resolve()},{once:true})
          media.addEventListener('error',()=>{clearTimeout(timer);reject(Error('cannot load '+id+'/'+index))},{once:true})
        })
        check(media.duration>0,'duration')
        check(!!(u.confidence[id][3]&(1<<index)),'credit')
        check(dlg.scrollWidth<=dlg.clientWidth+1,'result overflow')
        n++
      }
    }
    const json=JSON.stringify({format:'grammar-island.learning.v1',exportedAt:new Date().toISOString(),account:null,profile:{body:u}})
    const copy=GuestArchive.parse(json)
    return [n,repeated,one,Object.keys(copy.body.confidence).length,u.coins,Object.keys(u.done).length]
  })
  assert.equal(result[0],401)
  assert(result[1]>0&&result[2]>0)
  assert.deepEqual(result.slice(3),[133,100,0])
  assert.deepEqual(errors,[])
  console.log('PASS 401 bilingual playable corrections, '+result[1]+' with repeated words, one short-form fix, all matching local clips and private guest progress')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
