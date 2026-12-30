const assert = require('node:assert/strict')
const {join} = require('node:path')
const {pathToFileURL} = require('node:url')
const {readFileSync} = require('node:fs')
const {createHash} = require('node:crypto')
const {layout,buffered} = require('./practice-check.cjs')
const units=require('./assets/unit-data.js')
const B=require('./assets/mission-book.js')
const M=require('./assets/mission-study.js')
const G=require('./assets/practice-goals.js')

function content() {
  const lib=B.tasks(units)
  const manifest=JSON.parse(readFileSync(join(__dirname,'assets','mission-clips.js'),'utf8').replace(/^const MissionClips=/,''))
  const all=new Set(),day='2026-12-29'
  for (const path of new Set(units.map(x=>x.path))) {
    const list=B.list(path)
    const data=M.read('',list)
    assert.equal(list.length,G.list(path).length)
    for (const m of list) {
      const goal=G.list(path).find(g=>g.id===m.group)
      const unit=units.find(x=>x.id===m.id)
      assert.ok(goal.items.some(x=>x.unit===m.id))
      assert.ok(unit.talk.lines.some(([who])=>who===m.who))
      assert.ok(m.goal && m.title && !all.has(m.id))
      all.add(m.id)
      const lines=B.lines(m)
      assert.equal(lines.length,21)
      assert.equal(new Set(lines.map(t=>t.src)).size,21)
      for (const t of lines) {
        assert.match(t.text,/[A-Za-z]/)
        assert.doesNotMatch(t.text,/[|\d\u3400-\u9fff]/)
        assert.match(t.zh,/[\u3400-\u9fff]/)
        assert.equal(t.lang,path==='spanish'?'es':'en')
        assert.equal(lib[t.src][0],t.text)
        const track=manifest[t.src]
        assert.equal(track.text,t.text)
        assert.match(track.levels,/^[0-9a-f]{11,300}$/)
        assert.equal(createHash('sha256').update(readFileSync(join(__dirname,'assets',t.src))).digest('hex'),track.digest)
      }
      for (let i=0;i<2;i++) {
        const branch=m.paths[i]
        assert.notEqual(branch.start.text,m.paths[1-i].start.text)
        const key=m.id+'-'+i
        for (const mistakes of [3,1,2,0,3]) {
          const r=M.begin(data,m.id,i,()=>i)
          for (let step=0;step<2;step++) {
            const q=branch.steps[step]
            assert.notEqual(q.reply.text,q.detour.text)
            assert.match(q.why,/[\u3400-\u9fff]/)
            if (mistakes & (1<<step)) {
              assert.equal(M.answer(data,m.id,1-i,day),'repair')
              assert.equal(M.transcript(m,r).at(-1).text,q.effect.text)
              assert.equal(M.answer(data,m.id,i,day),undefined)
              assert.deepEqual(M.read(JSON.stringify(data),list),data)
              r.retry=false
            }
            assert.equal(M.answer(data,m.id,i,day),step?'end':'next')
          }
          assert.equal(M.transcript(m,r,true).at(-1).text,branch.end.text)
          assert.ok(!data.runs[m.id])
        }
        assert.equal(data.complete[key].first,2)
      }
    }
    const id=list[0].id
    assert.deepEqual(M.read(JSON.stringify({v:1,complete:{[id+'-1']:{day,first:3}},runs:{[id]:{path:5}}}),list),M.read('',list))
  }
  assert.equal(all.size,20)
  assert.equal(Object.keys(lib).length,420)
  assert.deepEqual(Object.keys(lib),Object.keys(manifest))
  console.log('PASS 20 distinct missions, 40 routes, 80 repairable decisions, valid translations, recovery and 420 local recordings')
}

async function check() {
  const {chromium}=require(require.resolve('playwright',{paths:[join(__dirname,'offline-tests'),__dirname]}))
  const browser=await chromium.launch(require('./chrome-audio.cjs'))
  try {
    const p=await browser.newPage({viewport:{width:390,height:844},offline:true,locale:'zh-CN',reducedMotion:'reduce'})
    p.setDefaultTimeout(7500)
    const errors=[]
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    const loc=q=>p.locator(q)
    const click=q=>loc(q).first().click()
    const btn=k=>click('[data-ms="'+k+'"]')
    const say=i=>loc('[data-ms=say]').nth(i).click()
    const run=()=>p.evaluate(()=>MissionRoom.state().data.runs.a06)
    const profile=()=>p.evaluate(()=>JSON.stringify(u))
    const back=()=>click('.leaf-top button')
    await p.goto(pathToFileURL(join(__dirname,'assets','index.html')).href,{timeout:30000})
    await loc('.mode-choice').last().click()
    const before=await profile()
    await click('#bar [onclick="go(7)"]')
    await layout(p,'conversation hub')
    await click('[data-sr=missions]')
    await layout(p,'mission catalog')
    await click('[data-ms=open][data-id=a06]')
    await layout(p,'dinner')
    await btn('blind')
    assert.ok(await loc('.ms-voice').isHidden())
    await btn('slow')
    const track=await loc('.ms audio').evaluate(a=>[a.src,a.playbackRate])
    assert.match(track[0],/mission-a06-start.m4a/)
    assert.equal(track[1],.75)
    await btn('show')
    await btn('translate')
    await layout(p,'translated')
    await say(0)
    assert.ok(await loc('.ms-voice').isHidden())
    await btn('translate')
    assert.match(await loc('.ms-voice').innerText(),/mushrooms/)
    const order=(await run()).order
    await say(1-order[0])
    await layout(p,'repair')
    await btn('show')
    assert.match(await loc('.ms-voice').innerText(),/beef noodles/)
    await p.reload()
    await click('[onclick="MissionRoom.resume()"]')
    assert.equal((await run()).retry,true)
    assert.deepEqual((await run()).order,order)
    await btn('repair')
    await say(order[0])
    await btn('blind')
    await say(order[1])
    await layout(p,'completed')
    await click('.ms-log summary')
    assert.equal(await loc('.ms-log .ms-exchange').count(),9)
    await click('.ms-recall summary')
    await layout(p,'recap')
    assert.equal(await p.evaluate(()=>MissionRoom.state().data.complete['a06-0'].first),1)
    await btn('other')
    await say(1)
    await back()
    assert.deepEqual(await profile(),before)
    await p.evaluate(()=>PracticePath.open('home'))
    await click('[data-path=travel]')
    await click('[data-pp=mission]')
    assert.equal((await run()).path,1)
    await back()
    assert.equal(await loc('.pp-cover').count(),1)
    await click('[data-pp=mission]')
    await p.evaluate(()=>ls.setItem(PracticeSession.start('missions').key,'{}'))
    await say(0)
    assert.equal(await loc('.ms').count(),0)
    assert.equal(await p.evaluate(()=>PracticeSession.start('missions').raw),'{}')
    assert.deepEqual(await profile(),before)
    console.log('PASS goal handoff, listening mode, translation, AAC, repair after refresh, alternate route and stale tab')
    const tried=await p.evaluate(()=>{
      let count=0
      function tap(q) {
        const b=main.querySelector(q)
        if (!b) throw Error('missing '+q)
        b.click()
      }
      const say=i=>tap('[data-ms=say][data-choice="'+i+'"]')
      const check=(q,line)=>{
        if (main.querySelector(q)?.textContent!==line.text) throw Error(q+' mismatch '+line.text)
      }
      for (const [age,path] of [[0,'primary'],[1,'middle'],[1,'senior'],[2,'adult'],[2,'spanish']]) {
        closeBox()
        ls.clear()
        u=defaultLearner()
        switchAge(age,path==='senior'||path==='middle'?path:undefined,path==='spanish'?'es':'en')
        u.mute=true
        const initial=JSON.stringify(u)
        const tasks=MissionBook.list(path)
        for (const m of tasks) for (let route=0;route<2;route++) {
          MissionRoom.open(m.id)
          check('.ms-voice',m.opening)
          say(route)
          const run=MissionRoom.state().data.runs[m.id]
          const branch=m.paths[route]
          for (let n=0;n<2;n++) {
            const q=branch.steps[n]
            check('.ms-voice',q.prompt)
            const i=run.order[n]
            say(1-i)
            check('.ms-voice',q.effect)
            check('.ms-own p',q.detour)
            tap('[data-ms=repair]')
            check('.ms-voice',q.prompt)
            say(i)
          }
          check('.ms-voice',branch.end)
          if (main.querySelectorAll('.ms-log .ms-exchange').length!==11) throw Error('incomplete recap')
          if (MissionRoom.state().data.complete[m.id+'-'+route].first!==0) throw Error('incorrect first try count')
          count++
        }
        if (JSON.stringify(u)!==initial) throw Error('profile changed '+path)
      }
      return count
    })
    assert.equal(tried,40)
    await layout(p,'last Spanish transcript')
    const media=await buffered(p,'mission')
    assert.deepEqual(errors,[])
    console.log('PASS all 40 offline conversations and 80 detours in the UI, 420 AAC clips buffered, '+media.seconds+' seconds, unchanged profile')
  } finally {await browser.close()}
}
content()
if (process.argv.includes('--browser')) check().catch(e=>{console.error(e);process.exitCode=1})
