const fs=require('node:fs'),path=require('node:path'),url=require('node:url')
const assert=require('node:assert/strict'),crypto=require('node:crypto')
const {chromium}=require('./offline-tests/node_modules/playwright')
const notes=require('./assets/lens-notes.js'),primer=require('./assets/lens-start.js')
const text=require('./assets/lens.js'),records=require('./assets/lens-progress.js')
const sha=x=>crypto.createHash('sha256').update(x).digest('hex')
const clips=JSON.parse(fs.readFileSync('assets/lens-audio.js','utf8').slice('const LensAudio='.length))
assert.equal(Object.keys(notes).length,72)
assert.equal(primer.length,8)
assert.equal(Object.keys(clips).length,8)
let total=0,phrases=0
for(const [id,list]of [['start',primer],...Object.entries(notes).map(([id,x])=>[Number(id),x.rows])]){
  assert.equal(list.length,id==='start'?8:3)
  for(const [i,row]of list.entries()){
    const file=id==='start'?'lens-'+i+'.m4a':'a'+i+'_'+id+'.m4a'
    const data=fs.readFileSync('assets/'+file)
    if(id==='start'){
      assert.equal(sha(data),clips[file].digest)
      assert.equal(sha(row[0]+'|af_heart|0.84'),clips[file].key)
      assert.match(clips[file].levels,/[1-9a-f]/)
    }
    const {parts,zh}=text.parse(row)
    assert.equal(parts.map(p=>p.en).join(' '),row[0])
    assert.match(zh,/[。？！]$/)
    for(const part of parts){
      assert.ok(text.explain(part,id,i).length>10)
      assert.ok(part.gloss)
      phrases++
    }
    const prompts=text.prompts(parts,id,i)
    assert.equal(new Set(prompts.map(x=>x.i)).size,2)
    for(const q of prompts){
      assert.equal(parts[q.i].role,q.role)
      if(parts.filter(x=>x.role===q.role).length>1)assert.match(q.title,/第一处/)
    }
    total++
  }
}
assert.equal(total,224)
assert.ok(records.valid({start:255,159:7,11:7,0:3}))
for(const x of [null,[],{x:1},{'00':1},{11:8},{start:true},{start:0},{100:1.2},{12:1},{160:1},JSON.parse('{"__proto__":1}')])assert.equal(records.valid(x),false)
assert.deepEqual(records.combine({start:4,100:1},{start:8,100:2,0:2}),{start:12,100:3,0:2})
console.log('PASS 216 class examples, 8 illustrated lines, '+phrases+' tagged phrases, all prompts and local narration keys')
;(async()=>{
 const browser=await chromium.launch(require('./chrome-audio.cjs'))
 try{
  const p=await browser.newPage({offline:true,viewport:{width:320,height:700},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(5000)
  await p.goto(url.pathToFileURL(path.resolve('assets/index.html')).href)
  await p.locator('.mode-choice').first().click()
  await p.click('.lens-first')
  const read=()=>p.locator('.lens-word span').allTextContents()
  assert.deepEqual(await read(),['The fox','sees','the seal.'])
  await p.evaluate(()=>applySyncedProfile(structuredClone(u)))
  await p.click('.lens-form')
  assert.deepEqual(await read(),['She','sees','him.'])
  assert.match(await p.innerText('.lens-note'),/主格/)
  await p.click('[data-part="2"]')
  assert.match(await p.innerText('.lens-note'),/宾格 him/)
  await p.click('.lens-swap')
  assert.deepEqual(await read(),['He','sees','her.'])
  await p.click('[data-rate="0.75"]')
  await p.waitForFunction(()=>document.querySelector('.lens-view audio').currentTime>0)
  assert.equal(await p.evaluate(()=>document.querySelector('.lens-view audio').playbackRate),.75)
  assert.ok(await p.evaluate(()=>{
    window.lastClip=document.querySelector('.lens-view audio')
    dispatchEvent(new Event('pagehide'))
    return lastClip.paused
  }))
  await p.click('[data-rate="1"]')
  await p.waitForFunction(()=>!lastClip.paused&&lastClip.playbackRate===1)
  await p.click('[data-scene="4"]')
  assert.ok(await p.evaluate(()=>lastClip.paused&&!lastClip.isConnected))
  assert.deepEqual(await read(),['The little boat','is','blue.'])
  await p.click('[data-scene="6"]')
  await p.click('.lens-form')
  assert.deepEqual(await read(),['Are','they','ready?'])
  assert.match(await p.innerText('.lens-note'),/前面/)
  const orig=await p.evaluate(()=>[u.coins,u.attempts,JSON.stringify(u.done),u.right])
  await p.click('[data-try]')
  assert.equal(await p.locator('.lens-word small,.lens-word[data-kind]').count(),0)
  assert.ok(!await p.isVisible('.lens-meaning'))
  await p.click('[data-part="0"]')
  assert.match(await p.innerText('.lens-note'),/再想想/)
  const win=async()=>{
    await p.click('[data-part="1"]')
    await p.click('[data-step]')
    await p.click('[data-part="2"]')
  }
  await win()
  assert.match(await p.innerText('.lens-result'),/提示/)
  assert.ok(!await p.evaluate(()=>!!u.lens))
  assert.equal(await p.evaluate(()=>!!u.days[today()]),false)
  await p.click('[data-try]')
  await win()
  assert.deepEqual(await p.evaluate(()=>u.lens),{start:128})
  assert.equal(await p.evaluate(()=>!!u.days[today()]),true)
  assert.deepEqual(await p.evaluate(()=>[u.coins,u.attempts,JSON.stringify(u.done),u.right]),orig)
  await p.click('[data-review]')
  await p.click('.leaf-top button')
  await p.click('.now-in .go')
  assert.equal(await p.evaluate(()=>lesson.id),100)
  await p.click('.lens-entry')
  assert.deepEqual(await read(),['They','are','my cats.'])
  await p.click('[data-start]')
  await p.click('.leaf-top button')
  assert.deepEqual(await read(),['They','are','my cats.'])
  await p.click('[data-try]')
  await p.click('[data-part="0"]')
  await p.click('[data-step]')
  await p.click('[data-part="1"]')
  await p.click('[data-return]')
  assert.deepEqual(await p.evaluate(()=>[lesson.id,lesson.from]),[100,'unit'])
  await p.reload()
  await p.waitForSelector('.now-in')
  assert.deepEqual(await p.evaluate(()=>u.lens),{100:1,start:128})
  await p.evaluate(()=>go(3))
  await p.click('.lens-door')
  assert.equal(await p.locator('.lens-shelf button').count(),65)
  await p.getByRole('button',{name:'独立找对',exact:true}).click()
  assert.equal(await p.locator('.lens-shelf button').count(),1)
  await p.click('.lens-shelf button')
  await p.click('[data-rate="1"]')
  await p.waitForFunction(()=>document.querySelector('.lens-view audio').currentTime>0)
  await p.click('.leaf-top button')
  assert.equal(await p.locator('.lens-shelf button').count(),1)
  await p.click('.lens-intro-link')
  assert.deepEqual(await read(),['The fox','sees','the seal.'])
  await p.click('.leaf-top button')
  assert.ok(await p.isVisible('.lens-shelf'))
  assert.deepEqual(await p.evaluate(()=>merge({...u,lens:{100:1}},{...u,lens:{100:3,2:1}},{...u,lens:{100:5,start:8}}).lens),{100:7,2:1,start:8})
  console.log('PASS offline 320px intro, role swap, actual slow/normal playback, lifecycle, retry credit, lesson return, reload, isolated progress and merge')
  const checked=await p.evaluate(()=>{
    const issues=[],mark=(ok,why)=>{if(!ok)issues.push(why)}
    let count=0
    const check=(id,i)=>{
      renderLens(id,i,()=>go(page))
      const anchor=document.querySelector('.lens-view'),data=lensState.get(anchor)
      const {text,parts}=data.sentence
      const label=id+'/'+i
      mark(anchor.querySelectorAll('.lens-word').length===parts.length,'parts '+label)
      mark(anchor.querySelector('audio').getAttribute('src')===(id==='start'?'lens-'+i:'a'+i+'_'+id)+'.m4a','audio '+label)
      mark(document.documentElement.scrollWidth<=innerWidth+1,'page width '+label)
      mark([...anchor.querySelectorAll('button')].every(el=>el.scrollWidth<=el.clientWidth+1),'button width '+label)
      for(const [j,part]of parts.entries()){
        const b=anchor.querySelector('[data-part="'+j+'"]')
        b.click()
        mark(anchor.querySelector('.lens-note b')?.innerText===LensText.roles[part.role][1]&&b.getAttribute('aria-pressed')==='true','tag '+label+':'+j)
      }
      anchor.querySelector('[data-try]').click()
      const choices=[...anchor.querySelectorAll('.lens-word')]
      mark(choices.map(x=>x.textContent).join(' ')===text,'word order '+label)
      mark(document.documentElement.scrollWidth<=innerWidth+1,'trial width '+label)
      count++
    }
    for(let i=0;i<8;i++)check('start',i)
    for(let age=0;age<3;age++){
      u.age=age;go(0)
      mark(lensCounts().n===(age?0:1),'age credits')
      for(const [key,lesson]of Object.entries(LensNotes)){
        const id=Number(key)
        mark(lesson.rows[age][0]===example(id),'sentence '+id+'/'+age)
        const allowed=!!age||id<153
        mark(lensMatches(id)===allowed,'eligibility '+id+'/'+age)
        mark(!!lensEntry(id)===allowed,'entry '+id+'/'+age)
        if(allowed)check(id,age)
        else{
          const previous=document.querySelector('.lens-view')
          lensLesson(id)
          mark(document.querySelector('.lens-view')===previous,'restricted transition '+id)
          // These seven editorial variants can be reviewed by a teacher only.
          account={id:991,role:'teacher',service:serviceOrigin(),space:'f'.repeat(32)}
          all=visibleLessons()
          mark(lensMatches(id),'teacher preview '+id)
          check(id,age)
          account=null
          all=visibleLessons()
        }
      }
    }
    const old=scenes[0][2]
    scenes[0][2]='Entirely different.'
    mark(!lensMatches(0)&&!lensEntry(0),'stale content')
    scenes[0][2]=old
    u.lang='es';go(0)
    mark(!lensMatches(0)&&!lensEntry(0)&&!document.querySelector('.lens-first'),'Spanish')
    return {count,issues}
  })
  assert.equal(checked.count,224)
  assert.deepEqual(checked.issues,[])
  assert.deepEqual(errors,[])
  console.log('PASS all 224 sentences rendered and selectable at 320px, role labels, course and language guards, age variants, responsive quiz and no external requests')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
