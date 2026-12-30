const assert = require('node:assert/strict')
const {join} = require('node:path')
const {pathToFileURL} = require('node:url')
const {chromium} = require(require.resolve('playwright',{paths:[join(__dirname,'offline-tests'),__dirname]}))
const units = require('./assets/unit-data.js')
const Book = require('./assets/scene-book.js')
const Tasks = require('./assets/transfer-book.js')
const Blocks = require('./assets/practice-tiles.js')
const checks = require('./practice-check.cjs')
const url = pathToFileURL(join(__dirname,'assets','index.html')).href

function curriculum() {
  const prompts=units.map(Book.script).flatMap(b=>[...b.turns,Tasks.make(b,0),Tasks.make(b,1)])
  let repeats=0,used=0
  for(const t of prompts){
    const words=Blocks.groups(t.text)
    assert.equal(words.join(' '),t.text)
    if(words.length<2)continue
    used++
    const task=Blocks.make(words,a=>a)
    assert.ok(words.length<=10)
    assert.notDeepEqual(task.order.map(k=>words[k]),words)
    task.picked=words.map((_,i)=>i)
    const first=words.findIndex((part,i)=>words.indexOf(part)!==i)
    if(first>=0) {
      repeats++
      const other=words.indexOf(words[first])
      task.picked[other]=first
      task.picked[first]=other
    }
    assert.equal(Blocks.prefix(task),words.length)
  }
  assert.equal(used,853)
  assert.ok(repeats>0)
  console.log('PASS 853 word or phrase decks with exact punctuation, '+repeats+' interchangeable repeats and 2 single-word exclusions')
}
async function browserChecks() {
  const browser=await chromium.launch(require('./chrome-audio.cjs'))
  try {
    const p=await browser.newPage({offline:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    p.setDefaultTimeout(6000)
    const q=x=>p.locator(x), click=x=>q(x).first().click()
    const act=key=>click('[data-sr="'+key+'"]')
    const add=i=>click('.pt-bank [data-chip="'+i+'"]')
    await p.goto(url,{timeout:30000})
    await click('.mode-choice')
    await click('#bar [onclick="go(7)"]')
    await act('launch')
    await act('blocks')
    await add(0)
    await add(2)
    await act('ptCheck')
    assert.equal(await q('.pt-wrong').count(),1)
    await checks.layout(p,'repair')
    await act('ptFix')
    assert.equal(await q('.pt-picked button').count(),1)
    await act('ptHint')
    assert.equal(await q('.pt-clue').getAttribute('data-chip'),'1')
    await add(1)
    await act('ptUndo')
    await click('.pt-picked button')
    assert.equal(await q('.pt-picked button').count(),0)
    await add(2)
    await act('ptReset')
    await act('tileAudio')
    assert.match(await q('.sr audio').evaluate(a=>a.src),/scene-k01-1/)
    await act('type')
    await q('textarea').fill('Yes, it is. Thank you! I am Sam.')
    await act('check')
    assert.equal(await q('[data-sr=pass]').count(),0)
    await p.reload()
    await click('#bar [onclick="go(7)"]')
    await act('launch')
    await act('speak')
    await act('reveal')
    assert.equal(await q('[data-sr=pass]').count(),0)
    await p.evaluate(()=>{switchAge(1,'senior','en');SceneRoom.play('s01',1,()=>go(7))})
    await act('blocks')
    await checks.layout(p,'long English')
    await p.evaluate(()=>{switchAge(2,undefined,'es');TransferRoom.open('e17')})
    await click('[data-tr=blocks]')
    await checks.layout(p,'Spanish punctuation')
    const all=await p.evaluate(()=>{
      let played=0
      function act(prefix,name) {
        const b=main.querySelector('[data-'+prefix+'="'+name+'"]')
        if(!b||b.disabled)throw Error('button '+name)
        b.click()
      }
      function solve(t,prefix) {
        const words=PracticeTiles.groups(t.text)
        if (words.length===1) {
          if(main.querySelector('[data-mode=blocks]'))throw Error('single word puzzle')
          act(prefix,'model')
        } else {
          act(prefix,'blocks')
          for(let i=0;i<words.length;i++) main.querySelector('.pt-bank [data-chip="'+i+'"]').click()
          act(prefix,'ptCheck')
          if(!main.querySelector('.sr-model')?.textContent.includes('顺序拼对了'))throw Error(t.key)
          if(main.querySelector('[data-'+prefix+'=pass]'))throw Error('false independent credit')
          played++
        }
        act(prefix,'again')
      }
      for(const [age,path] of [[0,'primary'],[1,'middle'],[1,'senior'],[2,'adult'],[2,'spanish']]){
        closeBox()
        ls.clear()
        u=defaultLearner()
        u.mute=true
        switchAge(age,path==='senior'||path==='middle'?path:undefined,path==='spanish'?'es':'en')
        const before=JSON.stringify(u)
        for (const unit of routeUnits()){
          const book=SceneBook.script(unit)
          for(const role of [0,1]){
            SceneRoom.play(unit.id,role,()=>go(7))
            for(const t of book.turns.filter(t=>t.role===role))solve(t,'sr')
          }
          TransferRoom.open(unit.id)
          for (const i of [0,1])solve(TransferBook.make(book,i),'tr')
        }
        const records=[SceneRoom.readState(),TransferRoom.state()].flatMap(s=>Object.values(s.data.cards))
        if(records.some(c=>c.stage||c.mark!=='retry')||JSON.stringify(u)!==before)throw Error('grade changed '+path)
      }
      return played
    })
    assert.equal(all,853)
    assert.deepEqual(errors,[])
    console.log('PASS 853 decks in the offline UI, repair, undo, replay, saved help flag, no independent or course credit')
  } finally {await browser.close()}
}
curriculum()
if(process.argv.includes('--browser'))browserChecks().catch(e=>{console.error(e);process.exitCode=1})
