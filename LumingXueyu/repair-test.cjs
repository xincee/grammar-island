// Repair is an editable comparison to a nearby reference. It must never
// pass a response automatically or persist learner-supplied text.
const assert=require('node:assert/strict')
const {join}=require('node:path')
const {pathToFileURL}=require('node:url')
const R=require('./assets/practice-repair.js')
const Voice=require('./assets/voice-book.js')
const Field=require('./assets/field-book.js')
const {layout}=require('./practice-check.cjs')
function cases() {
  const scenarios=[
    ['We arrive at the station.','We will arrive at the station.'],
    ['I need a a ticket.','I need a ticket.'],
    ['Turn left here.','Turn left.'],
    ['You can help?','Can you help?'],
    ['Necesito dos lapices.','Necesito dos lápices.'],
    ['¿Vas al cine?','¿Tú vas al cine?'],
    ['The train leaves at 10:45.','The train leaves at 10:15.'],
    ['The train leaves at −10:15.','The train leaves at 10:15.'],
    ['We ordered 6% boxes.','We ordered 6 boxes.'],
    ["It’s Lily’s bag.","It’s Anna’s bag."],
    ['Please call me.','Please call me tomorrow.']
  ]
  for (const [draft,model] of scenarios) {
    const data=R.diff(draft,model)
    assert.equal(data.edits.length,1,draft)
    assert.equal(R.apply(data,0).toLowerCase(),model.toLowerCase(),draft)
    assert.equal(R.apply(data,999),draft)
  }
  assert.ok(!R.plan('Totally different words here',{text:'Can I have some tea?'}))
  assert.ok(!R.plan('  ',{text:'Can you help?'}))
  const F=require('./assets/field-study.js')
  const change=Field.byID.get('a08')
  for (const item of Field.byID.values()) for (const t of item.reply.accept) assert.ok(F.compare(item,t).ok,t)
  for (const value of ['09:50','9.50','nine fifty']) for (const n of ['8','Eight'])
    assert.ok(F.compare(change,'The train leaves at '+value+' from Platform '+n+'.').ok)
  for (const value of ['09:30','9.51','10:15','-9:50'])
    assert.ok(!F.compare(change,'The train leaves at '+value+' from Platform 8.').ok)
  const train=Voice.byID.get('a08')
  const draft='The train will leave at 10:45 from Platform 7.'
  const t=R.plan(draft,train.reply)
  assert.deepEqual(t.edits.map(e=>[e.old,e.fresh]),[['10:45','10:15'],['7','4']])
  assert.equal(R.apply(t,1),'The train will leave at 10:45 from Platform 4.')
  let count=0
  for (const m of [...Voice.items,...Field.byID.values()]) for (const form of m.reply.accept) {
    const raw=form.replace(/[\p{L}\p{N}]+(?:[’'][\p{L}]+)*/u,'ZZ')
    const diff=R.diff(raw,form)
    assert.ok(diff?.edits.length===1,raw+' -> '+form)
    assert.equal(R.apply(diff,0),form)
    count++
  }
  console.log('PASS editable word spans, insertions, deletions, reordered words, accents, time and',count,'authored replies')
}
async function exercise() {
  const {chromium}=require(require.resolve('playwright',{paths:[join(__dirname,'offline-tests'),__dirname]}))
  const browser=await chromium.launch(require('./chrome-audio.cjs'))
  try {
    const p=await browser.newPage({offline:true,locale:'zh-CN',viewport:{width:390,height:844},reducedMotion:'reduce'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    p.setDefaultTimeout(5000)
    const loc=q=>p.locator(q),click=q=>loc(q).first().click()
    const v=a=>click('[data-vb="'+a+'"]')
    const input=loc('.sr-reply textarea')
    const fix='[data-rx=fix]'
    const show=async draft=>{
      await input.fill(draft)
      await v('check')
      await click('.rx-fix summary')
    }
    await p.goto(pathToFileURL(join(__dirname,'assets','index.html')).href,{timeout:30000})
    await loc('.mode-choice').last().click()
    await p.evaluate(()=>VoiceRoom.open('a08'))
    await v('script')
    await loc('#vb-key').fill('10:15')
    await v('checkKey')
    await v('forward')
    await v('type')
    const raw='The train will leave at 10:45 from Platform 7.'
    await show(raw)
    assert.match(await loc('.sr-feedback').innerText(),/你写的是「10:45」，参考写法是「10:15」/)
    assert.equal(await loc('.rx-fix ins').count(),2)
    assert.equal(await loc('.rx-fix del').count(),2)
    await layout(p,'two edits')
    await loc(fix).nth(1).click()
    assert.equal(await input.inputValue(),'The train will leave at 10:45 from Platform 4.')
    assert.equal(await loc(fix).count(),1)
    await click('[data-rx=undo]')
    assert.equal(await input.inputValue(),raw)
    await click('[data-rx=edit]')
    assert.equal(await input.evaluate(x=>x.value.slice(x.selectionStart,x.selectionEnd)),'10:45')
    await p.keyboard.type('10:15')
    assert.equal(await loc('.rx-fix').count(),0)
    await v('check')
    await click('.rx-fix summary')
    await click(fix)
    assert.equal(await input.inputValue(),'The train will leave at 10:15 from Platform 4.')
    assert.ok(await loc('.rx-fix').isVisible())
    assert.equal(await loc('.sr-model').count(),0)
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.vb),'check')
    assert.ok(!await p.evaluate(raw=>JSON.stringify(localStorage).includes(raw),raw))
    await v('check')
    assert.equal(await loc('[data-vb=pass]').count(),0)
    await v('retryBlind')
    assert.equal(await input.inputValue(),'')
    assert.equal(await loc('.sr-model').count(),0)
    assert.equal(await loc('.rx-fix').count(),0)
    assert.ok(!await p.evaluate(()=>VoiceRoom.state().data.cards.a08))
    await input.fill('The train will leave at 10:15 from Platform 4.')
    await v('check')
    assert.match(await loc('.sr-model').innerText(),/收起示范后写对/)
    assert.equal(await loc('[data-vb=pass]').count(),0)
    await layout(p,'guided recall')
    await v('again')
    assert.equal(await p.evaluate(()=>VoiceRoom.state().data.cards.a08.mark),'retry')
    await p.evaluate(()=>{switchAge(1,'middle','es');VoiceRoom.open('e01')})
    await v('script')
    await loc('#vb-key').fill('Inés')
    await v('checkKey')
    await v('forward')
    await v('type')
    await show('Se llama Ines.')
    await click(fix)
    assert.equal(await input.inputValue(),'Se llama Inés.')
    await layout(p,'accent repair')
    await show('Se llama <img>.')
    assert.equal(await loc('.rx-fix img').count(),0)
    await p.evaluate(()=>{const k=PracticeSession.start('voicebox').key;ls.setItem(k,ls.getItem(k)+' ')})
    await click(fix)
    await loc('.today-home').waitFor()
    assert.deepEqual(errors,[])
    console.log('PASS individual changes, original draft after undo, guided credit, focus, escaped text and stale view protection')
  } finally {await browser.close()}
}
cases()
if(process.argv.includes('--browser')) exercise().catch(e=>{console.error(e);process.exitCode=1})
