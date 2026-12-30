const assert = require('node:assert/strict')
const {join} = require('node:path')
const {pathToFileURL} = require('node:url')
const {chromium} = require(require.resolve('playwright',{paths:[join(__dirname,'offline-tests'),__dirname]}))
const units = require('./assets/unit-data.js')
const Book = require('./assets/scene-book.js')
const Goals = require('./assets/practice-goals.js')
const Words = require('./assets/word-cards.js')
const Read = require('./assets/reader-data.js')
const url = pathToFileURL(join(__dirname,'assets','index.html')).href

function curriculum() {
  let count = 0
  for (const path of new Set(units.map(u=>u.path))) {
    const list = units.filter(u=>u.path===path)
    const goals = Goals.list(path)
    count+=goals.length
    const covered = new Set()
    for (const goal of goals) {
      const terms = id=>{
        const u = list.find(x=>x.id===id)
        return Words.preview(Words.collect(u,Book.script(u),Read))
      }
      assert.equal(Goals.read(JSON.stringify({v:1,id:goal.id}),path).id,goal.id)
      const scene = {runs:{},complete:{}}, words = {cards:{}}, change = {cards:{},runs:{}}
      const plain = Goals.inspect(goal,scene,words,change,terms)
      assert.equal(plain.current.next,0)
      for (const {unit,role} of goal.items) {
        assert.ok([0,1].includes(role))
        covered.add(unit)
        const selected = terms(unit)
        assert.equal(selected.length,3)
        for (const card of selected) {
          assert.equal(card.unit,unit)
          assert.equal(card.part,'talk')
          words.cards[card.key] = {stage:1}
        }
        scene.complete[unit+'-'+role] = '2026-10-01'
        for (const i of [0,1]) change.cards[unit+'-'+i] = {stage:1}
      }
      assert.equal(Goals.inspect(goal,scene,words,change,terms).done,true)
      change.cards[goal.items[0].unit+'-0'] = {stage:0}
      assert.equal(Goals.inspect(goal,scene,words,change,terms).current.next,2)
    }
    assert.deepEqual(covered,new Set(list.map(x=>x.id)))
    assert.equal(Goals.read('{"v":1,"id":"<img>"}',path).id,'')
  }
  assert.equal(count,20)
  console.log('PASS 20 goals across all 66 units, 3 context words and a learner role for each, retry and unknown-ID handling')
}

async function browserChecks() {
  const browser = await chromium.launch(require('./chrome-audio.cjs'))
  try {
    const errors = []
    const p = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',offline:true,locale:'zh-CN'})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>{if (/^https?:/.test(r.url())) errors.push(r.url())})
    p.setDefaultTimeout(10000)
    const loc = q=>p.locator(q)
    const click = q=>loc(q).first().click()
    const action = name => click('[data-sr="'+name+'"]')
    const back = () => click('.leaf-top button')
    const nav = () => click('#bar [onclick="go(7)"]')
    const profile = () => p.evaluate(()=>JSON.stringify(u))
    const pp = key => click('[data-pp="'+key+'"]')
    const wd = key => click('[data-wd="'+key+'"]')
    const step = key => click('[data-stage="'+key+'"]')
    const layout = tag=>require('./practice-check.cjs').layout(p,tag)
    await p.goto(url,{timeout:30000})
    // Choosing Spanish first must not leave a primary plan under senior English.
    await click('.welcome-language button:last-child')
    await loc('.mode-choice').nth(1).click()
    assert.equal(await p.evaluate(()=>studyPath()),'spanish')
    const es = await p.evaluate(()=>desk().plan)
    await p.evaluate(()=>switchLang('en'))
    assert.equal(await p.evaluate(()=>studyPath()),'senior')
    assert.deepEqual(await p.evaluate(()=>desk().plan),await p.evaluate(()=>routeOrder().slice(0,3)))
    await p.evaluate(()=>{u.plan=[135,134,115];return switchLang('es')})
    assert.deepEqual(await p.evaluate(()=>desk().plan),es)
    await p.evaluate(()=>switchLang('en'))
    assert.deepEqual(await p.evaluate(()=>desk().plan),[135,134,115])
    await p.evaluate(()=>switchAge(2,undefined,'en'))
    await nav()
    const before=await profile()
    await action('path')
    await layout('goals')
    await click('[data-path="travel"]')
    await layout('hotel')
    assert.match(await loc('.sr-intro').innerText(),/酒店入住/)
    await back()
    await click('#bar [onclick="go(0)"]')
    await click('.today-home .sr-entry')
    await step(0)
    await wd('hint')
    await back()
    await back()
    await nav()
    await action('words')
    await wd('mix')
    await wd('hint')
    await back()
    await back()
    await action('path')
    await step(0)
    await wd('skip')
    await wd('next')
    await back()
    const multi = await p.evaluate(()=>WordDesk.state().data)
    assert.equal(multi.round.helped,true)
    assert.equal(multi.warmups.a02.marks[0],'retry')
    await step(1)
    await action('hint')
    await back()
    await pp('choose')
    await click('[data-path="settle"]')
    await step(1)
    await back()
    await pp('choose')
    await click('[data-path="travel"]')
    await step(1)
    await action('reveal')
    assert.equal(await loc('[data-sr=pass]').count(),0)
    await back()
    assert.equal(await p.evaluate(()=>SceneRoom.readState().data.last),'a02-0')
    await step(2)
    await click('[data-tr=hint]')
    await back()
    await back()
    assert.equal(await profile(),before)
    await click('#bar [onclick="go(3)"]')
    await click('.pp-panel button')
    await layout('practice journal')
    assert.doesNotMatch(await loc('.pp').innerText(),/继续上次练习 · 第一次练/)
    await click('[data-area="2"]')
    assert.match(await loc('.sr-cue').innerText(),/双人房/)
    await back()
    await back()
    assert.equal(await loc('.pp-panel').count(),1)
    await nav()
    await action('path')
    // A learner can skip to a different scene within this goal. Both entry
    // points must keep that choice, including after closing the page.
    await click('[data-pp=stage][data-unit=a06]')
    await step(2)
    const dinner=await loc('.sr-cue').innerText()
    await back()
    await back()
    await p.reload()
    await click('.pp-resume')
    assert.equal(await loc('.sr-cue').innerText(),dinner)
    await back()
    await back()
    await nav()
    await action('launch')
    assert.equal(await loc('.sr-cue').innerText(),dinner)
    await back()
    await back()
    await action('path')
    await pp('choose')
    await pp('unpin')
    assert.match(await loc('.pp-entry').innerText(),/选一个实用目标/)
    assert.ok(await p.evaluate(()=>SceneRoom.readState().data.runs['a02-0'].helped))
    console.log('PASS language plans, parallel word rounds, route changes, reconnecting to helped turns, goal changes and journal')
    const completed = await p.evaluate(()=>{
      let goals = 0, stages = 0
      const act = q => {
        const b = main.querySelector(q)
        if (!b) throw Error(q+' missing on '+main.innerText.slice(0,120))
        b.click()
      }
      const text = (input,value) => {
        input.value=value
        input.dispatchEvent(new Event('input'))
      }
      for(const [age,path] of [[0,'primary'],[1,'middle'],[1,'senior'],[2,'adult'],[2,'spanish']]) {
        closeBox()
        ls.clear()
        u=defaultLearner()
        u.mute=true
        switchAge(age,path==='senior'||path==='middle'?path:undefined,path==='spanish'?'es':'en')
        const initial=JSON.stringify(u)
        for(const goal of PracticeGoals.list(path)) {
          go(7)
          act('[data-sr=path]')
          if (main.querySelector('[data-pp=choose]')) act('[data-pp=choose]')
          act('[data-path="'+goal.id+'"]')
          for (const {unit,role} of goal.items) {
            act('[data-pp=stage][data-unit="'+unit+'"]')
            const book=SceneBook.script(unitById[unit])
            const isDone=k=>main.querySelector('[data-stage="'+k+'"]').dataset.done==='true'
            if (!isDone(0)) {
              act('[data-stage="0"]')
              for(let i=0;i<3;i++){
                const s=WordDesk.state()
                const t=s.byKey.get(s.data.warmups[unit].keys[i])
                const input=main.querySelector('#wd-answer')
                if (input) {
                  text(input,t.word)
                  act('[data-wd=check]')
                } else {
                  const choice=[...main.querySelectorAll('.wd-option')].find(b=>b.textContent===t.meaning)
                  if(!choice) throw Error('choice '+unit)
                  choice.click()
                }
                act('[data-wd=next]')
              }
              act('[data-wd=end]')
              if (!isDone(0)) throw Error('missing warm-up '+unit)
            }
            if (!isDone(1)) {
              act('[data-stage="1"]')
              for (const t of book.turns.filter(t=>t.role===role)) {
                if(!main.querySelector('textarea'))act('[data-sr=type]')
                text(main.querySelector('textarea'),t.text)
                act('[data-sr=check]')
                act('[data-sr=pass]')
              }
              act('[data-sr=finish]')
            }
            // Role-only completion of a reused unit may auto-advance.
            act('[data-pp=stage][data-unit="'+unit+'"]')
            if (!isDone(2)) {
              act('[data-stage="2"]')
              for(const i of [0,1]) {
                text(main.querySelector('textarea'),TransferBook.make(book,i).text)
                act('[data-tr=check]')
                act('[data-tr=pass]')
              }
              act('[data-tr=finish]')
            }
            stages++
          }
          if(!main.querySelector('[data-pp=journal]'))throw Error('goal not completed '+goal.id)
          goals++
        }
        if (initial!==JSON.stringify(u)) throw Error('profile changed '+path)
      }
      return {goals,stages}
    })
    assert.equal(completed.goals,20)
    await pp('journal')
    assert.match(await loc('.pp-counts').innerText(),/40/)
    await layout('all done')
    await click('.sr-line summary')
    await pp('audio')
    assert.match(await loc('.pp audio').evaluate(a=>a.src),/transfer-e/)
    await back()
    await p.evaluate(()=>ls.setItem(PracticeSession.start('goals').key,'{}'))
    await pp('choose')
    assert.equal(await loc('.pp').count(),0)
    assert.deepEqual(errors,[])
    console.log('PASS '+completed.goals+' goals and '+completed.stages+' stations end-to-end, all language routes, stale tabs, unchanged grades, zero external requests')
  } finally {await browser.close()}
}
curriculum()
if(process.argv.includes('--browser'))browserChecks().catch(e=>{console.error(e);process.exitCode=1})
