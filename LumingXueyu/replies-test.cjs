// Test complete utterances. A partial overlap must never choose a branch.
const assert=require('node:assert/strict')
const {join}=require('node:path')
const {pathToFileURL}=require('node:url')
const B=require('./assets/mission-book.js')
const R=require('./assets/mission-replies.js')
const {layout}=require('./practice-check.cjs')
const paths=['primary','middle','senior','adult','spanish']

function forms() {
  let count=0
  for (const path of paths) for (const m of B.list(path)) {
    for (const r of [null,{path:0,step:0},{path:0,step:1},{path:1,step:0},{path:1,step:1}]) {
      const seen=new Set()
      for (const [index,{line,forms}] of R.options(m,r).entries()) {
        assert.ok(forms.length>=3)
        for (const value of forms) {
          assert.ok(value.trim())
          const actual=R.match(m,r,value)
          assert.equal(actual.index,index,m.id+' '+value)
          assert.equal(actual.line,line)
          const normalized=R.simplify(value,m.lang)
          assert.ok(normalized.length)
          seen.add(normalized)
          assert.equal(R.match(m,r,value+' not this one.').index,undefined)
          assert.equal(R.match(m,r,'zz '+value).index,undefined)
        }
      }
      count+=seen.size
      assert.match(R.cue(m,r),/[\u3400-\u9fff]/)
    }
  }
  const task=B.list('adult')[0], r={path:0,step:0}
  assert.equal(R.match(task,r,' NO BEEF, NO CHILI, JUST MUSHROOMS, PLEASE! ').index,0)
  assert.equal(R.match(task,r,'PLEASE keep the beef and add mushrooms.').index,1)
  assert.match(R.match(task,r,'I would like mushrooms and no meat').note,/no chili/)
  assert.match(R.match(task,r,'No beef, no chili, just mushroms').note,/mushrooms/)
  assert.equal(R.match(task,r,'Do not keep the beef and add mushrooms.').index,undefined)
  assert.equal(R.match(task,r,'No chili, keep the beef and add mushrooms.').index,undefined)
  assert.equal(R.match(task,r,'').index,undefined)
  assert.equal(R.match(task,r,' '.repeat(5)+'a'.repeat(400)).index,undefined)
  assert.equal(R.match(task,r,'Keep the beef and add mushrooms <img>').index,undefined)
  const fare=B.list('adult').find(x=>x.id==='a12')
  for (const input of ['-460','460.45','460 plus shipping','only 400 plus 60','4600'])
    assert.equal(R.match(fare,r,input).index,undefined,input)
  assert.equal(R.match(fare,r,'$460').index,0)
  assert.equal(R.match(B.list('primary')[2],r,'$2').index,undefined)
  assert.equal(R.match(task,r,'!!!').index,undefined)
  const ticket=B.list('spanish').find(x=>x.id==='e07')
  assert.match(R.match(ticket,null,'Hay autobus directo?').note,/重音/)
  assert.match(R.match(ticket,{path:1,step:1},'Solo ida').note,/para dos/)
  assert.equal(R.match(ticket,null,'¿HAY AUTOBÚS DIRECTO?').index,1)
  assert.equal(R.match(ticket,{path:1,step:1},'No, dos de ida por favor.').index,0)
  console.log('PASS '+count+' contextual forms, intentions, negation, amounts, unsupported text, repair hints and accents')
}

async function check() {
  const {chromium}=require(require.resolve('playwright',{paths:[join(__dirname,'offline-tests'),__dirname]}))
  const browser=await chromium.launch(require('./chrome-audio.cjs'))
  try {
    const p=await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN',offline:true,reducedMotion:'reduce'})
    const errors=[]
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
    p.on('request',r=>{if(/^https?:/.test(r.url())) errors.push(r.url())})
    p.setDefaultTimeout(6000)
    const loc=selector=>p.locator(selector)
    const act=name=>loc('[data-ms="'+name+'"]').first().click()
    const input=loc('#ms-draft')
    const respond=async value=>{await input.fill(value);await input.press('Enter')}
    const run=()=>p.evaluate(()=>MissionRoom.state().data.runs.a06)
    await p.goto(pathToFileURL(join(__dirname,'assets','index.html')).href,{timeout:30000})
    await loc('.mode-choice').last().click()
    const before=await p.evaluate(()=>{u.mute=true;MissionRoom.open('a06');return JSON.stringify(u)})
    await act('write')
    assert.ok(await input.isVisible())
    assert.ok(await loc('.ms-choices').isHidden())
    await respond('What do the noodles come with?')
    assert.equal((await run()).path,0)
    assert.match(await loc('.ms-own').innerText(),/What do the noodles come with/)
    await layout(p,'alternative opening')
    await input.fill('fictionalPrivateReply')
    await act('write')
    await act('write')
    await act('blind')
    assert.equal(await input.inputValue(),'fictionalPrivateReply')
    await act('send')
    assert.match(await loc('#ms-feedback').innerText(),/还没收录/)
    assert.equal(await p.evaluate(()=>Object.values(ls).some(x=>x.includes('fictionalPrivateReply'))),false)
    await act('translate')
    await act('blind')
    assert.ok(await loc('.ms-incoming .ms-translation').isVisible())
    await respond('No meat, just mushrooms')
    assert.match(await loc('#ms-feedback').innerText(),/no chili/)
    await act('cue')
    await layout(p,'hint with input')
    assert.deepEqual((await run()).errors,[false,false])
    await respond('Keep the beef and add mushrooms')
    assert.ok((await run()).retry)
    await act('repair')
    await respond('No beef, no chili, just mushrooms.')
    assert.equal((await run()).step,1)
    await respond('To go, please.')
    assert.equal(await loc('h1').innerText(),'任务完成')
    assert.equal(await p.evaluate(()=>MissionRoom.state().data.complete['a06-0'].first),1)
    assert.equal(await p.evaluate(()=>JSON.stringify(u)),before)
    await p.evaluate(()=>{switchAge(2,undefined,'es');MissionRoom.open('e07')})
    await act('write')
    await respond('Hay autobus directo?')
    assert.match(await loc('#ms-feedback').innerText(),/重音/)
    await input.fill('¿Hay autob')
    await p.getByRole('button',{name:'插入 ú',exact:true}).click()
    await input.pressSequentially('s directo?')
    await act('send')
    assert.equal(await p.evaluate(()=>MissionRoom.state().data.runs.e07.path),1)
    await layout(p,'Spanish writing')
    await input.fill('Texto privado')
    await p.reload()
    await loc('[onclick="MissionRoom.resume()"]').click()
    assert.ok(await input.isVisible())
    assert.equal(await input.inputValue(),'')
    await respond('El directo, por favor')
    await respond('Dos de ida')
    assert.equal(await loc('h1').innerText(),'任务完成')
    const routes=await p.evaluate(()=>{
      let n=0
      const answer=(v)=>{
        const input=main.querySelector('#ms-draft')
        if (!input||!input.offsetWidth) throw Error('missing editor for '+v)
        input.value=v
        main.querySelector('[data-ms=send]').click()
      }
      const say=(m,r,i)=>answer(MissionReplies.options(m,r)[i].forms.at(-1))
      for(const [age,path] of [[0,'primary'],[1,'middle'],[1,'senior'],[2,'adult'],[2,'spanish']]){
        closeBox()
        ls.clear()
        u=defaultLearner()
        u.mute=true
        switchAge(age,['middle','senior'].includes(path)?path:undefined,path==='spanish'?'es':'en')
        const initial=JSON.stringify(u)
        for(const m of MissionBook.list(path))for(let i=0;i<2;i++){
          MissionRoom.open(m.id)
          if(!main.querySelector('#ms-draft').offsetWidth) main.querySelector('[data-ms=write]').click()
          say(m,null,i)
          for(let step=0;step<2;step++) {
            const run=MissionRoom.state().data.runs[m.id]
            if (run.path!==i||run.step!==step) throw Error(m.id+' unexpected branch')
            say(m,run,1)
            if (!main.querySelector('.ms-repair')) throw Error(m.id+' missing feedback')
            main.querySelector('[data-ms=repair]').click()
            say(m,run,0)
          }
          if (main.querySelector('h1').textContent!=='任务完成') throw Error('did not finish '+m.id)
          n++
        }
        if (initial!==JSON.stringify(u)) throw Error('profile changed')
      }
      return n
    })
    assert.equal(routes,40)
    assert.deepEqual(errors,[])
    console.log('PASS 40 typed branches including 80 corrections, private drafts, mode switches, Spanish keys, 8 screen sizes, unchanged course records')
  } finally {await browser.close()}
}
forms()
if(process.argv.includes('--browser'))check().catch(e=>{console.error(e);process.exitCode=1})
