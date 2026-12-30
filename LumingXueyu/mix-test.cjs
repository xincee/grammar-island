// Interleaved review still works with older data from the first four notebooks. It should
// never discard their unfinished rounds or increase today's course score.
const assert = require('node:assert/strict')
const {join} = require('node:path')
const {pathToFileURL} = require('node:url')
const Mix = require('./assets/practice-mix.js')
const {layout} = require('./practice-check.cjs')
const names=['words','scene','change','listen']

function queues() {
  const day='2026-12-02'
  const sets={}
  for(const name of names) {
    const cards={}
    for(const id of ['a01','a02','a03','a04','a05']) cards[id+'-0']={stage:0,day}
    cards['a06-0']={stage:1,day}
    sets[name]={data:{cards},byKey:new Map(Object.keys(cards).map(k=>[k,{}]))}
  }
  sets.listen.data.cards['a04-0'].day='2026-10-15'
  const items=Mix.select(sets,day)
  assert.equal(items.length,5)
  assert.equal(items[0].key,'a04-0')
  assert.deepEqual(new Set(items.slice(0,4).map(x=>x.name)),new Set(names))
  assert.equal(new Set(items.map(x=>x.name+x.key)).size,5)
  assert.ok(items.every((x,i)=>x.key!=='a06-0' && (i===0 || x.key!==items[i-1].key)))
  const base={v:1,day,items,marks:['heard'],helped:true,slow:false}
  const read=patch=>Mix.parse(JSON.stringify({...base,...patch}),sets,day)
  assert.deepEqual(read({extra:'private'}),base)
  for (const v of [{items:[]},{items:[...items,items[0]]},{items:[items[0],items[0]]},
    {day:'2026-01-01'},{marks:['constructor']},{marks:Array(5).fill('retry')},{items:[{name:'__proto__',key:'x'}]},
    {items:[{name:'words',key:'x'}]},{items:[null]}]) assert.equal(read(v),undefined)
  for (const name of names.slice(1)) sets[name].data.cards={}
  assert.equal(Mix.select(sets,day).length,5)
  assert.equal(Mix.select(sets,'2026-10-01').length,0)
  console.log('PASS due dates, balanced selection, five-item limit, duplicate and stale record rejection')
}

async function browserChecks() {
  const {chromium}=require(require.resolve('playwright',{paths:[join(__dirname,'offline-tests'),__dirname]}))
  const browser=await chromium.launch(require('./chrome-audio.cjs'))
  try {
    const p=await browser.newPage({offline:true,locale:'zh-CN',viewport:{width:390,height:844},reducedMotion:'reduce'})
    const errors=[]
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
    p.on('request',r=>{if (/^https?:/.test(r.url())) errors.push(r.url())})
    const loc=q=>p.locator(q)
    const click=q=>loc(q).first().click()
    const next=key=>click('[data-'+key+'=next]')
    const current=()=>p.evaluate(()=>JSON.parse(PracticeSession.start('mix').raw))
    const entry='.today-home [onclick^="PracticeMix.open"]'
    const progress=()=>p.evaluate(()=>{
      const {words,scene,change,listen}=PracticePath.view()
      return {profile:JSON.stringify(u),words:words.data.round,scene:scene.data.runs,
        change:change.data.runs,listen:listen.data.runs}
    })
    const meter=async (i,type)=>{
      assert.match(await loc('.mx-step').innerText(),new RegExp(type))
      assert.equal(await loc('.sr-meter i.done').count(),i-1)
      assert.equal(await loc('.sr-meter i').count(),5)
    }
    p.setDefaultTimeout(6000)
    await p.goto(pathToFileURL(join(__dirname,'assets','index.html')).href,{timeout:30000})
    await loc('.mode-choice').last().click()
    const sample=await p.evaluate(()=>{
      const {scene,words,change,listen,day}=PracticePath.view()
      const first=words.list.find(x=>x.unit==='a01')
      const second=words.list.find(x=>x.unit==='a05')
      words.data.cards[first.key]={day:date(-12),stage:0}
      words.data.cards[second.key]={day:date(-5),stage:1}
      words.data.round={day,keys:words.list.slice(-4).map(c=>c.key),marks:['meaning'],mode:'mix',helped:true}
      scene.data.cards['a02-1']={day:date(-10),stage:0,mark:'retry'}
      scene.data.runs['a02-0']={day,marks:['self'],helped:true}
      change.data.cards['a03-0']={day:date(-9),stage:0,mark:'retry'}
      change.data.runs.review={keys:['a01-1','a02-0'],marks:['typed'],helped:true}
      listen.data.cards['a04-0']={day:date(-8),stage:0,mark:'miss'}
      listen.data.runs.mix={keys:['a01-1','a02-0'],marks:['miss'],order:[1,0,2],helped:true,slow:false}
      for (const x of [words,scene,change,listen]) ls.setItem(x.key,JSON.stringify(x.data))
      go(7)
      return {first:first.meaning,second:second.word,changed:change.byKey.get('a03-0').text}
    })
    const before=await progress()
    assert.ok(Object.values(before).every(Boolean))
    await layout(p,'mixed review banner')
    await click('.mx-link')
    await meter(1,'词汇')
    await p.getByRole('button',{name:sample.first,exact:true}).click()
    await next('wd')
    await meter(2,'接话')
    await click('[data-sr=hint]')
    assert.equal((await current()).helped,true)
    await p.reload()
    assert.match(await loc(entry).innerText(),/继续第 2/)
    await click(entry)
    await meter(2,'接话')
    await click('[data-sr=reveal]')
    assert.equal(await loc('[data-sr=pass]').count(),0)
    await click('[data-sr=again]')
    await meter(3,'组句')
    await loc('textarea').fill(sample.changed)
    await click('[data-tr=check]')
    await click('[data-tr=pass]')
    await meter(4,'听力')
    await click('[data-ll=caption]')
    await click('[data-choice="0"]')
    await meter(4,'听力')
    await next('ll')
    await meter(5,'词汇')
    await loc('#wd-answer').fill(sample.second)
    await click('[data-wd=check]')
    await next('wd')
    await layout(p,'mixed result')
    assert.deepEqual((await current()).marks,['meaning','retry','typed','retry','spell'])
    assert.deepEqual(await progress(),before)
    assert.equal(await p.evaluate(()=>PracticePath.view().totalDue),2)
    assert.equal(await loc('.mx-item').count(),5)
    await click('[data-mx=retry]')
    assert.equal(await loc('.sr-meter i').count(),2)
    await click('[data-sr=reveal]')
    await click('[data-sr=pass]')
    await click('[data-ll=slow]')
    await loc('.ll-option:enabled').first().waitFor({timeout:30000})
    await click('[data-choice="0"]')
    await next('ll')
    assert.deepEqual((await current()).marks,['self','slow'])
    assert.equal(await loc('[data-mx=retry]').count(),0)
    await click('[data-mx=end]')
    assert.equal(await loc(entry).count(),0)
    assert.equal(await p.evaluate(()=>PracticePath.view().totalDue),0)
    assert.deepEqual(await progress(),before)
    await p.evaluate(()=>{
      const s=SceneRoom.readState()
      s.data.cards['a02-1']={day:s.day,mark:'retry',stage:0}
      ls.setItem(s.key,JSON.stringify(s.data))
      PracticePath.journal('stats')
    })
    await click('[data-pp=mix]')
    const old=await p.evaluate(()=>{
      ls.setItem(PracticeSession.start('mix').key,'{}')
      return SceneRoom.readState().raw
    })
    await click('[data-sr=hint]')
    assert.equal(await p.evaluate(()=>SceneRoom.readState().raw),old)
    assert.equal(await loc('.mx-step').count(),0)
    assert.deepEqual(errors,[])
    console.log('PASS interleaved rounds, hint persistence, reload, retry, slow playback, protected partial runs, stale tabs and unchanged profile')
  } finally {await browser.close()}
}
queues()
if(process.argv.includes('--browser'))browserChecks().catch(e=>{console.error(e);process.exitCode=1})
