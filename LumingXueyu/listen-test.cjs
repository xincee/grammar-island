const assert = require('node:assert/strict')
const {join} = require('node:path')
const {pathToFileURL} = require('node:url')
const {chromium} = require(require.resolve('playwright',{paths:[join(__dirname,'offline-tests'),__dirname]}))
const units = require('./assets/unit-data.js')
const Book = require('./assets/scene-book.js')
const Lab = require('./assets/listen-book.js')
const Study = require('./assets/scene-study.js')
const checks = require('./practice-check.cjs')
const url = pathToFileURL(join(__dirname,'assets','index.html')).href

function curriculum() {
  const all=units.flatMap(u=>Lab.pair(Book.script(u)))
  const index=new Map(all.map(q=>[q.key,q]))
  assert.equal(index.size,132)
  for(const q of all){
    assert.ok(q.question && q.answer && q.cue && q.why,q.key)
    assert.equal(q.choices[0],q.answer)
    assert.equal(new Set(q.choices).size,3)
    assert.ok(q.turns.length>=2 && q.turns.length<=5)
    assert.ok(q.proof?.text.includes(q.cue),q.key)
    assert.ok(q.turns.every(t=>t.src && t.text && t.zh))
  }
  const sample = {keys:['a02-0','a02-1'],order:[2,0,1],marks:['heard'],helped:true,slow:false,pick:0}
  const parse = run=>Lab.parse(JSON.stringify({v:1,runs:{a02:run},last:'a02'}),index,Study)
  assert.deepEqual(parse(sample).runs.a02,sample)
  for (const patch of [{keys:['k01-0','a02-1']},{order:[1,1,0]},{marks:[1]},{keys:[]},{marks:['heard','slow']}]) {
    assert.equal(parse({...sample,...patch}).last,'')
  }
  const day='2026-08-15'
  const data=parse(sample)
  data.cards['e10-0']={day,stage:0,mark:'miss'}
  assert.deepEqual(Lab.pick(data,[...index.keys()],day,Study),['e10-0','k01-0','k02-0'])
  assert.equal(Lab.mark(sample),'shown')
  assert.equal(Lab.mark({...sample,pick:1}),'miss')
  assert.equal(Lab.mark({...sample,helped:false,slow:true}),'slow')
  console.log('PASS 132 listening decisions, 396 choices, 419 recorded turns and exact quotes, safe restore and review priority')
}
async function browserChecks() {
  const browser=await chromium.launch(require('./chrome-audio.cjs'))
  try {
    const p=await browser.newPage({offline:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    p.setDefaultTimeout(13000)
    const q=x=>p.locator(x)
    const click=x=>q(x).first().click()
    const back=()=>click('.leaf-top button')
    const ll=key=>click('[data-ll="'+key+'"]')
    const check=key=>checks.layout(p,key)
    const data=()=>p.evaluate(()=>ListenLab.state().data)
    await p.goto(url,{timeout:30000})
    await q('.mode-choice').last().click()
    await click('#bar [onclick="go(7)"]')
    await click('[data-sr=listenLab]')
    await check('listening library')
    await click('[data-unit=a04]')
    assert.equal(await q('.ll-option:disabled').count(),3)
    await check('listen first')
    await p.evaluate(()=>pauseIslandMedia())
    assert.equal(await q('.ll .sr-playing').count(),0)
    await ll('caption')
    await check('bilingual')
    await ll('caption')
    await back()
    await ll('start')
    assert.equal((await data()).runs.a04.helped,true)
    await click('[data-choice="0"]')
    assert.equal((await data()).cards['a04-0'].mark,'shown')
    await ll('proofSlow')
    assert.equal(await q('.ll audio').evaluate(a=>a.playbackRate),.75)
    assert.equal(await q('.ll-proof mark').innerText(),'it’s open now')
    await check('proof')
    await back()
    await ll('start')
    assert.equal(await q('.ll-proof').count(),1)
    await ll('next')
    await ll('slow')
    await p.waitForFunction(()=>!!main.querySelector('.ll-option:enabled'),null,{timeout:30000})
    await click('[data-choice="0"]')
    assert.equal((await data()).cards['a04-1'].mark,'slow')
    await ll('next')
    await check('result')
    await ll('retry')
    await ll('caption')
    await click('[data-choice="2"]')
    assert.equal((await data()).cards['a04-0'].mark,'miss')
    await ll('next')
    await ll('speak')
    assert.equal(await q('.sr-cue').count(),1)
    await back()
    assert.equal(await q('.ll .sr-result').count(),1)
    await ll('end')
    await ll('start')
    await p.evaluate(()=>ls.setItem(PracticeSession.start('listen').key,'{}'))
    await ll('caption')
    assert.equal(await q('.ll').count(),0)
    assert.equal(await p.evaluate(()=>ls.getItem(PracticeSession.start('listen').key)),'{}')
    console.log('PASS captions, slow listening, interrupted playback, saved feedback, retries, role handoff, narrow screens and stale tabs')
    const totals=await p.evaluate(async()=>{
      const sources=[]
      // Speed up playback for coverage while retaining Chrome's real AAC decoder
      // and ended events. The normal-speed and slow controls were exercised above.
      const speed=e=>{
        if (e.target.closest?.('.ll') && e.target instanceof HTMLAudioElement){
          sources.push(e.target.src.split('/').at(-1))
          e.target.playbackRate=12
        }
      }
      document.addEventListener('play',speed,true)
      let items=0
      const act=key=>main.querySelector('[data-ll="'+key+'"]').click()
      const wait=async key=>{
        const end=performance.now()+12000
        while(!main.querySelector('.ll-option:enabled')){
          if(performance.now()>end)throw Error('audio stalled '+key+' '+sources.slice(-4).join(','))
          await new Promise(r=>setTimeout(r,20))
        }
      }
      for(const [age,path] of [[0,'primary'],[1,'middle'],[1,'senior'],[2,'adult'],[2,'spanish']]){
        closeBox()
        ls.clear()
        u=defaultLearner()
        u.mute=true
        switchAge(age,path==='senior'||path==='middle'?path:undefined,path==='spanish'?'es':'en')
        const before=JSON.stringify(u)
        for (const unit of routeUnits()){
          ListenLab.open(unit.id)
          for(const q of ListenBook.pair(SceneBook.script(unit))){
            if(main.querySelector('h1').textContent!==q.question)throw Error(q.key+' question')
            if(main.querySelector('.ll-option:enabled'))throw Error(q.key+' unlocked without audio')
            const index=sources.length
            act('hear')
            await wait(q.key)
            if(sources.slice(index).join(',')!==q.turns.map(t=>t.src).join(','))throw Error(q.key+' wrong recordings')
            const choice=[...main.querySelectorAll('.ll-option')].find(b=>b.lastElementChild.textContent===q.answer)
            if(!choice)throw Error(q.key+' missing option')
            choice.click()
            if(main.querySelector('.ll-proof mark')?.textContent!==q.cue)throw Error(q.key+' feedback')
            if(ListenLab.state().data.cards[q.key]?.mark!=='heard')throw Error(q.key+' listening record')
            act('next')
            items++
          }
        }
        if(before!==JSON.stringify(u))throw Error(path+' grade change')
      }
      document.removeEventListener('play',speed,true)
      return {items,sources:sources.length}
    })
    assert.deepEqual(totals,{items:132,sources:419})
    assert.deepEqual(errors,[])
    console.log('PASS 419 real AAC playbacks in order, 132 independent responses across five routes, unchanged course grades, no network')
  } finally {await browser.close()}
}
curriculum()
if(process.argv.includes('--browser'))browserChecks().catch(e=>{console.error(e);process.exitCode=1})
