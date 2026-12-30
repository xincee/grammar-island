// Every mission has two paths and two chances to respond on each path.
// Check that repeated choices cannot stand in for later unaided recall.
const assert=require('node:assert/strict')
const {join}=require('node:path')
const {pathToFileURL}=require('node:url')
const {layout}=require('./practice-check.cjs')
const S=require('./assets/scene-study.js')
const M=require('./assets/mission-study.js')
const B=require('./assets/mission-book.js')
const Archive=require('./assets/practice-archive.js')
const Mix=require('./assets/practice-mix.js')
const Calendar=require('./assets/practice-calendar.js')
const routes=['primary','middle','senior','adult','spanish']
function schedule() {
  const day='2026-12-31',next='2027-01-01'
  let total=0
  for(const route of routes) {
    const list=B.list(route),byKey=M.turns(list),data=M.read('',list)
    for(const m of list) for(const path of [0,1]) {
      const k=m.id+'-'+path,first=k+'-0',last=k+'-1'
      const play=(day,hint)=>{
        const run=M.begin(data,m.id,path,()=>1)
        if (hint) run.hints[0]=true
        assert.equal(M.answer(data,m.id,1,day),'next')
        assert.equal(M.answer(data,m.id,1,day),'end')
      }
      play(day,true)
      assert.equal(S.due(data.cards[first]),day)
      assert.equal(S.due(data.cards[last]),next)
      assert.equal(data.cards[last].mark,'practice')
      play(day,false)
      play(next,false)
      assert.equal(S.due(data.cards[first]),day)
      assert.equal(S.due(data.cards[last]),next)
      for(const key of [first,last]){
        const turn=byKey.get(key)
        assert.equal(turn.q.reply.src,turn.src)
        assert.equal(turn.m.id,m.id)
        assert.equal(turn.previous.text,key===first?m.paths[path].start.text:m.paths[path].steps[0].reply.text)
        total++
      }
      S.rate(data,first,day,'typed').mark='typed'
      S.rate(data,first,day,'self').mark='self'
      assert.equal(S.due(data.cards[first]),next)
      for(const date of ['2027-01-04','2027-01-11','2027-01-25','2027-02-24','2027-03-26']) {
        const due=S.due(data.cards[first])
        S.rate(data,first,due,'typed').mark='typed'
        assert.equal(S.due(data.cards[first]),date)
      }
      M.begin(data,m.id,path,()=>0)
      assert.equal(M.answer(data,m.id,1,next),'repair')
      data.runs[m.id].retry=false
      M.answer(data,m.id,0,next)
      M.answer(data,m.id,0,next)
      assert.equal(data.cards[first].mark,'retry')
      assert.equal(data.cards[first].stage,0)
    }
    assert.equal(byKey.size,list.length*4)
    assert.deepEqual(M.read(JSON.stringify(data),list),data)
  }
  assert.equal(total,80)
  const legacy={v:1,records:{'missions-adult-2':{v:1,complete:{'a06-0':{day,first:1}}}}}
  assert.deepEqual(Archive.parse(legacy),legacy)
  for(const [key,change] of [['a06-1-0',{}],['a06-0-0',{mark:'practice',stage:4}],
    ['a06-0-0',{mark:'typed',stage:0}],['a06-0-0',{mark:'retry'}],['a06-0-0',{input:'private'}],
    ['e07-0-0',{}],['a06-0-0',{day:'2026-02-29'}]]) {
    const bad=structuredClone(legacy)
    bad.records['missions-adult-2'].cards={[key]:{stage:1,day,mark:'self',...change}}
    assert.throws(()=>Archive.parse(bad))
  }
  const sets={}
  for (const name of ['words','scene','change','listen','mission'])
    sets[name]={data:{cards:{'a01-0':{stage:0,day},'a02-0':{stage:0,day}}}}
  const batch=Mix.select(sets,day)
  assert.equal(batch.length,5)
  assert.equal(new Set(batch.map(x=>x.name)).size,5)
  sets.day=day
  sets.listen.data.cards['a01-0']={stage:1,day}
  sets.change.data.cards['a01-0']={stage:2,day}
  sets.scene.data.cards['a01-0']={stage:3,day}
  sets.words.data.cards['a01-0']={stage:4,day:'2026-12-23'}
  sets.mission.data.cards['a01-0']={stage:0,day:'2026-12-29'}
  const before=JSON.stringify(sets),plan=Calendar.plan(sets)
  assert.deepEqual(plan.days.map(d=>d.items.length),[6,1,0,1,0,0,1])
  assert.equal(plan.days[1].date,next)
  assert.equal(plan.next,'2027-01-07')
  assert.equal(plan.again,3)
  assert.equal(plan.week,1)
  assert.equal(plan.overdue,1)
  assert.equal(Calendar.plan({...sets,day:'2028-02-28'}).days[1].date,'2028-02-29')
  assert.equal(before,JSON.stringify(sets))
  console.log('PASS 80 mission turns, year boundary, 1/3/7/14/30-day intervals, supported retries, old guest files and five-way review')
}
async function browserChecks(){
  const {chromium}=require(require.resolve('playwright',{paths:[join(__dirname,'offline-tests'),__dirname]}))
  const browser=await chromium.launch(require('./chrome-audio.cjs'))
  try{
    const p=await browser.newPage({offline:true,viewport:{width:390,height:844},reducedMotion:'reduce',locale:'zh-CN'})
    const errors=[]
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
    p.on('request',r=>{if (/^https?:/.test(r.url())) errors.push(r.url())})
    p.setDefaultTimeout(6000)
    const loc=q=>p.locator(q),click=q=>loc(q).first().click()
    const ms=k=>click('[data-ms="'+k+'"]')
    const submit=async(sel,v)=>{await loc(sel).fill(v);await loc(sel).press('Enter')}
    const cards=()=>p.evaluate(()=>MissionRoom.state().data.cards)
    const due=()=>p.evaluate(()=>PracticePath.view().totalDue)
    const home='.today-home [onclick^="PracticeMix.open"]'
    await p.clock.setFixedTime(new Date('2026-12-31T06:00:00Z'))
    await p.goto(pathToFileURL(join(__dirname,'assets','index.html')).href,{timeout:30000})
    await loc('.mode-choice').last().click()
    const before=await p.evaluate(()=>JSON.stringify(u))
    await p.evaluate(()=>MissionRoom.open('a06'))
    await ms('say')
    await ms('write')
    await submit('#ms-draft','No meat, just mushrooms.')
    assert.match(await loc('#ms-feedback').innerText(),/no chili/)
    assert.equal(await due(),0)
    await p.reload()
    await click('[onclick="MissionRoom.resume()"]')
    await submit('#ms-draft','No beef, no chili, just mushrooms.')
    await submit('#ms-draft','To go, please.')
    assert.equal(await due(),1)
    assert.equal((await cards())['a06-0-1'].mark,'practice')
    assert.match(await loc('[data-ms=review]').innerText(),/1 句/)
    await ms('review')
    assert.ok(await loc('.ms-voice').isHidden())
    assert.equal(await loc('[data-ms=say]').count(),0)
    await ms('translate')
    assert.ok(await loc('.ms-voice').isVisible())
    assert.match(await loc('.ms-incoming').innerText(),/蘑菇/)
    await ms('slow')
    assert.deepEqual(await loc('.ms audio').evaluate(a=>[a.src.split('/').at(-1),a.playbackRate]),['mission-a06-0-1.m4a',.75])
    await layout(p,'mission review')
    await ms('type')
    await submit('#sr-answer','Keep the beef and add mushrooms.')
    assert.match(await loc('.sr-feedback').innerText(),/牛肉面加蘑菇/)
    await loc('#sr-answer').fill('privateUnsentDraft')
    assert.equal(await p.evaluate(()=>Object.values(ls).some(x=>x.includes('privateUnsentDraft'))),false)
    await p.reload()
    await click(home)
    assert.equal(await loc('#sr-answer').inputValue(),'')
    await submit('#sr-answer','No beef, no chili, just mushrooms.')
    assert.equal(await loc('[data-ms=pass]').count(),0)
    await ms('again')
    assert.equal(await due(),1)
    await click('[data-mx=retry]')
    await submit('#sr-answer','No beef, no chili, just mushrooms.')
    await ms('pass')
    assert.equal(await due(),0)
    assert.match(await loc('.mx-result').innerText(),/独立写出/)
    assert.match(await loc('.mx-result').innerText(),/明天/)
    await layout(p,'independent recall result')
    assert.equal(await p.evaluate(()=>JSON.stringify(u)),before)
    await click('[data-mx=end]')
    await p.evaluate(()=>PracticePath.journal())
    const saved=await p.evaluate(()=>JSON.stringify(Object.entries(ls)))
    assert.equal(await loc('.pc-week button').count(),7)
    assert.equal(await loc('.pc-week [aria-pressed=true] span').innerText(),'明天')
    assert.match(await loc('#pc-summary').innerText(),/临场应对 2/)
    await click('[data-pp=date]')
    assert.match(await loc('#pc-summary').innerText(),/没有排到/)
    await loc('.pc-week button').nth(1).focus()
    await p.keyboard.press('Enter')
    assert.match(await loc('#pc-summary').innerText(),/1 月 1 日/)
    assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(ls))),saved)
    await layout(p,'review calendar')
    await p.clock.setFixedTime(new Date('2027-01-01T06:00:00Z'))
    await click('[data-pp=date]')
    assert.equal(await loc('.pc-week').count(),0)
    await p.reload()
    assert.equal(await due(),2)
    await click(home)
    await ms('speak')
    await ms('reveal')
    await ms('pass')
    await ms('blocks')
    await layout(p,'second reply in tiles')
    await ms('model')
    await ms('again')
    assert.equal(await due(),1)
    assert.equal(await p.evaluate(()=>PracticeCalendar.plan(PracticePath.view()).again),1)
    assert.equal((await cards())['a06-0-0'].stage,2)
    assert.equal((await cards())['a06-0-0'].mark,'self')
    assert.equal((await cards())['a06-0-1'].stage,0)
    await click('[data-mx=retry]')
    await ms('hint')
    const previous=await p.evaluate(()=>PracticeSession.start('mix').raw)
    await p.evaluate(()=>MissionRoom.open('a07'))
    await ms('write')
    await ms('say')
    await p.reload()
    await loc('[onclick="MissionRoom.resume()"]').waitFor()
    await loc(home).waitFor()
    await click(home)
    assert.equal(await p.evaluate(()=>PracticeSession.start('mix').raw),previous)
    assert.equal(await p.evaluate(()=>MissionRoom.state().data.runs.a07.step),0)
    const original=await p.evaluate(()=>{const s=MissionRoom.state();ls.setItem(s.key,'{}');return s.raw})
    assert.ok(original)
    await ms('model')
    assert.equal(await loc('.mx-step').count(),0)
    assert.equal(await p.evaluate(()=>MissionRoom.state().raw),'{}')
    console.log('PASS focused review, late hint after refresh, tile assistance, self checks, two calendar days, no stored draft and stale tabs')

    const attempts=await p.evaluate(()=>{
      const click=q=>{const b=main.querySelector(q);if(!b)throw Error('Missing '+q);b.click()}
      let answered=0
      for(const [age,route] of [[0,'primary'],[1,'middle'],[1,'senior'],[2,'adult'],[2,'spanish']]){
        closeBox()
        ls.clear()
        u=defaultLearner()
        u.mute=true
        switchAge(age,route==='middle'||route==='senior'?route:undefined,route==='spanish'?'es':'en')
        const before=JSON.stringify(u)
        const s=MissionRoom.state()
        s.data.typing=true
        for (const m of s.list) for (const path of [0,1]){
          const r=MissionStudy.begin(s.data,m.id,path,()=>0)
          r.hints=[true,true]
          MissionStudy.answer(s.data,m.id,0,s.day)
          MissionStudy.answer(s.data,m.id,0,s.day)
        }
        ls.setItem(s.key,JSON.stringify(s.data))
        PracticePath.journal()
        if(!main.querySelector('[data-pp=missions]').textContent.includes('现在可练')) throw Error('missing due count')
        click('[data-pp=mix]')
        for(let i=0;i<s.byKey.size;i++){
          const round=JSON.parse(PracticeSession.start('mix').raw)
          const t=s.byKey.get(round.items[round.marks.length].key)
          if(main.querySelector('.ms-voice').textContent!==t.q.prompt.text)throw Error('wrong prompt '+t.key)
          if(main.querySelector('.ms-own p').textContent!==t.previous.text)throw Error('wrong context '+t.key)
          const input=main.querySelector('textarea')
          input.value=MissionReplies.options(t.m,t)[0].forms.at(-1)
          input.dispatchEvent(new Event('input'))
          click('[data-ms=check]')
          click('[data-ms=pass]')
          answered++
          if(main.querySelector('[data-mx=more]')) click('[data-mx=more]')
        }
        const out=MissionRoom.state().data
        if(Object.values(out.cards).some(x=>x.stage!==1||x.mark!=='typed')) throw Error('incorrect marks')
        if(PracticePath.view().totalDue!==0 || before!==JSON.stringify(u)) throw Error('incorrect totals')
      }
      return answered
    })
    assert.equal(attempts,80)
    assert.deepEqual(errors,[])
    console.log('PASS all 80 review turns with two languages, alternate answers, another group, unchanged course profile, zero external requests')
  }finally{await browser.close()}
}
schedule()
if (process.argv.includes('--browser')) browserChecks().catch(e=>{console.error(e);process.exitCode=1})
