// Run through the visible controls on disposable, offline Chrome profiles.
const assert=require('node:assert/strict')
const {chromium}=require('./offline-tests/node_modules/playwright')
const {join}=require('node:path')
const {pathToFileURL}=require('node:url')
const launch=require('./chrome-audio.cjs')
const entry=pathToFileURL(join(__dirname,'assets/index.html')).href
const shots=process.env.RESUME_SHOTS
const errors=[]
async function run(){
  const browser=await chromium.launch(launch)
  try{
    async function create(){
      const context=await browser.newContext({offline:true,viewport:{width:390,height:844},locale:'zh-CN',timezoneId:'Asia/Shanghai',reducedMotion:'reduce'})
      const p=await context.newPage()
      p.setDefaultTimeout(4500)
      p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
      p.on('dialog',e=>{errors.push('unexpected dialog '+e.message());e.dismiss()})
      p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
      await p.goto(entry)
      await p.waitForFunction(()=>typeof u!=='undefined'&&u)
      await p.evaluate(()=>{u.mute=true;switchAge(0);closeBox();go(0)})
      return p
    }
    let p=await create()
    const shot=async name=>{if(shots)await p.screenshot({path:join(shots,'resume-'+name+'.png')})}
    const state=()=>p.evaluate(()=>{
      const point=LessonResume.readPoint()
      return {stage:point?.stage||null,topic:point?.id??null,q:point?.item?.q,order:point?.order,picked:point?.picked,
        coins:u.coins,attempts:u.attempts||0,right:u.right||0,n:Object.keys(u.history||{}).length,
        built:u.review?.[100]?.days?.[today()]?.b}
    })
    const profile=()=>p.evaluate(()=>JSON.stringify(u))
    const more=()=>p.locator('.today-now .go[onclick^="LessonResume.open"]')
    const fresh=async()=>{
      await p.reload()
      await p.waitForSelector('.today-now .go')
    }
    const layout=async(tag)=>{
      for(const [width,height] of [[320,592],[360,700],[405,788],[716,360],[1280,920],[390,844]]){
        await p.setViewportSize({width,height})
        const bad=await p.evaluate(()=>{
          const selectors=['.lesson-tools','.lesson-shortcuts','.lesson-bookmark','.lesson-park','.today-now','.lesson-tools button','.now-in .go']
          const nodes=[...document.querySelectorAll(selectors.join(','))]
          return {body:document.documentElement.scrollWidth<=innerWidth+1,wide:nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className),
            small:nodes.filter(n=>n.matches('button')&&n.getBoundingClientRect().height<43.95).map(n=>n.className)}
        })
        assert.deepEqual(bad,{body:true,wide:[],small:[]},tag+' '+width+' '+JSON.stringify(bad))
      }
    }
    await p.reload()
    await p.waitForSelector('.today-now .go')
    await p.evaluate(()=>learn(100))
    await layout('shortcuts')
    await shot('lesson')
    await p.locator('.lesson-tools button').first().click()
    await p.waitForFunction(()=>document.querySelector('.read-along audio').currentTime>.02)
    await p.locator('.lesson-tools [onclick^="LessonResume.video"]').click()
    assert.equal(await p.locator('details.lesson-movie[open]').count(),1)
    assert.equal(await p.locator('.lesson-movie video').evaluate(a=>a.paused),true)
    await p.locator('.lesson-tools [onclick^="quiz"]').click()
    const initial=await state(),firstProfile=await profile()
    assert.equal(initial.stage,'first')
    const words=()=>p.locator('dialog button.option').allTextContents()
    const original=await words()
    await fresh()
    assert.deepEqual(await state(),initial)
    await more().click()
    assert.deepEqual(await words(),original)
    assert.equal(await profile(),firstProfile)
    await p.locator('dialog [onclick="answer(100,5)"]').click()
    const second=await state()
    assert.equal(second.stage,'second')
    assert.notEqual(second.q,initial.q)
    assert.equal(second.coins,initial.coins+10)
    assert.equal(second.attempts,1)
    await p.evaluate(()=>answer(100,5))
    assert.deepEqual(await state(),second)
    await fresh()
    await more().click()
    assert.deepEqual(await state(),second)
    const nextOptions=await words()
    await fresh()
    await more().click()
    assert.deepEqual(await words(),nextOptions)
    await p.locator('dialog [onclick="consolidationAnswer(5)"]').click()
    const recall=await state()
    assert.equal(recall.stage,'recall')
    assert.equal(recall.attempts,2)
    assert.equal(recall.n,2)
    assert.equal(recall.coins,second.coins)
    await fresh()
    await more().click()
    await p.evaluate(()=>{pickTile(1);pickTile(0);pickTile(1);pickTile(1)})
    const built=await state()
    assert.equal(built.stage,'build')
    assert.deepEqual(built.picked,[0,1])
    await fresh()
    await layout('home')
    await shot('home')
    const done=await profile()
    await p.locator('.lesson-park').click()
    assert.equal(await more().count(),0)
    assert.equal(await profile(),done)
    await fresh()
    assert.equal(await more().count(),0)
    await p.evaluate(()=>learn(100))
    await layout('bookmark')
    await shot('bookmark')
    await p.locator('.lesson-bookmark button').click()
    assert.deepEqual(await state(),built)
    await fresh()
    await more().click()
    assert.equal(await profile(),done)
    assert.deepEqual(await p.locator('#built button').allTextContents(),['They','are'])
    assert.deepEqual(await p.evaluate(()=>tiles.order),built.order)
    await shot('tiles')
    await p.evaluate(()=>{for(let i=tiles.picked.length;i<tiles.words.length;i++)pickTile(i);checkTiles()})
    const end=await state()
    assert.equal(end.stage,null)
    assert.equal(end.coins,second.coins)
    assert.equal(end.n,2)
    assert.equal(end.built,1)
    await fresh()
    assert.equal(await more().count(),0)
    assert.deepEqual(await state(),end)
    console.log('PASS resume · first and second prompts, same choice order, both feedback stops, park and return, exact tiles and no duplicate coins or events across reloads')
    const manual=await p.evaluate(async()=>{
      // A collapsed video or explanation in the page underneath the modal
      // must not be mistaken for the manual plan selector.
      learn(100);settings()
      const field=dlg.querySelector('details')
      field.open=true
      const checks=[...field.querySelectorAll('input[type=checkbox]')]
      for(const c of checks)c.checked=false
      await setPlan()
      const held=dlg.open&&$('#toast').textContent.includes('至少选一个')
      checks.find(c=>c.value==='100').checked=true
      await setPlan()
      return [held,desk().plan]
    })
    assert.deepEqual(manual,[true,[100]])
    console.log('PASS manual plan · the modal controls the selection even when a lesson has other disclosure panels')
    const newLesson=async id=>p.evaluate(id=>{go(0);learn(id);quiz(id)},id)
    await newLesson(0)
    const before=await state()
    await p.evaluate(()=>peek())
    const hinted=await state()
    assert.notEqual(hinted.q,before.q)
    await fresh()
    await more().click()
    assert.equal(await p.evaluate(()=>keyOf(asked)),hinted.q)
    await p.evaluate(()=>answer(0,6))
    const wrong=await state()
    assert.equal(wrong.stage,'first')
    assert.notEqual(wrong.q,hinted.q)
    await fresh()
    await more().click()
    await p.evaluate(()=>answer(0,5))
    await p.locator('#consolidate').click()
    await p.evaluate(()=>consolidationAnswer(6))
    const retry=await state()
    assert.equal(retry.stage,'second')
    await fresh()
    await more().click()
    assert.equal(await p.evaluate(()=>keyOf(asked)),retry.q)
    await p.evaluate(()=>consolidationAnswer(5))
    await p.locator('dialog .primary').click()
    await p.evaluate(()=>{pickTile(1);clearTiles();tileHint()})
    assert.deepEqual((await state()).picked,[])
    await fresh()
    await more().click()
    assert.match(await p.locator('#tileClue').innerText(),/提示/)
    await p.evaluate(()=>{for(let i=0;i<tiles.words.length;i++)pickTile(i);checkTiles()})
    assert.deepEqual(await p.evaluate(()=>{const d=u.review[0].days[today()];return [d.w,d.b]}),[1,0])
    console.log('PASS resume · revealed questions rotate, both incorrect branches resume, reordering and a hint cannot reset the daily ledger')
    await p.close()
    p=await create()
    const route=path=>p.evaluate(path=>{
      closeBox();u.lang=path==='spanish'?'es':'en'
      switchAge(path==='primary'?0:['middle','senior'].includes(path)?1:2,['middle','senior'].includes(path)?path:undefined)
      freshPlan();saveDraft(u);go(0)
      return studyPath()
    },path)
    const routes={primary:100,middle:0,senior:109,adult:145,spanish:500}
    for(const [path,id] of Object.entries(routes)){
      assert.equal(await route(path),path)
      assert.equal(await more().count(),0)
      await newLesson(id)
      assert.equal((await state()).topic,id)
    }
    for(const [path,id] of Object.entries(routes)){
      await route(path)
      assert.equal((await state()).topic,id)
      await more().click()
      assert.equal(await p.evaluate(()=>asked.id),id)
    }
    const privateSafety=await p.evaluate(()=>{
      const points=Object.keys(ls).filter(n=>n.includes('|lesson-'))
      return [points.length,points.every(k=>{
        const row=read(k)
        return !/They|[一-龥]|private|ticket|answer|password|login/i.test(ls.getItem(k))&&
          Object.keys(row).every(x=>['v','id','day','path','age','q','stamp','stage','order','picked','parked','content'].includes(x))
      })]
    })
    assert.deepEqual(privateSafety,[5,true])
    await p.evaluate(()=>answer(500,5))
    await p.locator('#consolidate').click()
    if((await state()).stage==='second')await p.evaluate(()=>consolidationAnswer(5))
    await fresh()
    await more().click()
    if(await p.locator('dialog [onclick="recallStep()"]').count())await p.locator('dialog [onclick="recallStep()"]').click()
    await p.evaluate(()=>pickTile(0))
    const es=await state()
    assert.equal(es.stage,'build')
    await fresh()
    await more().click()
    assert.deepEqual(await state(),es)
    assert.equal(await p.locator('#built button').count(),1)
    await p.evaluate(()=>{for(let i=1;i<tiles.words.length;i++)pickTile(i);checkTiles()})
    assert.equal((await state()).stage,null)
    await route('primary')
    assert.equal((await state()).topic,100)
    const separate=await p.evaluate(()=>{
      const original=account,other={id:74,role:'student',login:'learner',service:serviceOrigin(),space:'1'.repeat(32)}
      account=other
      const hidden=LessonResume.readPoint()
      const key=storageKey()
      write(key,{draft:u})
      learn(100);quiz(100)
      const own=LessonResume.readPoint()
      account={...other,role:'teacher'}
      const asTeacher=LessonResume.readPoint()
      account={...other,space:'2'.repeat(32)}
      const reissued=LessonResume.readPoint()
      account=original
      go(0)
      return [hidden,own?.id,asTeacher,reissued,LessonResume.readPoint()?.id]
    })
    assert.deepEqual(separate,[null,100,null,null,100])
    console.log('PASS resume · route/age, Spanish recall, guest and account separation, staff exclusion, reissued identity and local-only fields')
    await p.close()
    p=await create()
    await newLesson(100)
    const guard=await p.evaluate(()=>{
      const key=Object.keys(ls).find(k=>k.includes('|lesson-')),good=ls.getItem(key),x=JSON.parse(good)
      const bad=[null,'not a record',{},[1],{...x,id:999999},{...x,id:500},{...x,v:9},{...x,age:2},{...x,day:'2000-01-01'},
        {...x,q:'__proto__'},{...x,content:'moved'},{...x,stage:'build'},{...x,order:[5,6,5]},{...x,order:[5,6,8]}]
      for(const a of bad){write(key,a);if(LessonResume.readPoint())return a}
      ls.setItem(key,'{')
      if(LessonResume.readPoint())return 'malformed'
      ls.setItem(key,good)
      return null
    })
    assert.equal(guard,null)
    const rival=await p.context().newPage()
    await rival.goto(entry)
    await rival.waitForSelector('.now-in .go')
    await rival.evaluate(()=>{learn(0);quiz(0)})
    const rivalState=await rival.evaluate(()=>LessonResume.readPoint().raw)
    await p.evaluate(()=>answer(100,5))
    assert.equal((await state()).n,0)
    assert.equal(await p.evaluate(()=>LessonResume.readPoint().raw),rivalState)
    await rival.close()
    await newLesson(100)
    await p.evaluate(()=>{u.review={100:{seen:{k0:today()}}};saveDraft(u)})
    assert.equal((await state()).stage,null)
    await p.evaluate(()=>answer(100,5))
    assert.equal((await state()).n,0)
    await newLesson(100)
    await p.evaluate(()=>{const real=Date;window.Date=class extends real{
      constructor(...a){super(...(a.length?a:[real.now()+86400000]))}
      static now(){return real.now()+86400000}
    }})
    await p.evaluate(()=>answer(100,5))
    assert.equal((await state()).n,0)
    assert.equal((await state()).stage,null)
    await p.close()
    p=await create()
    await p.evaluate(()=>{
      const set=Storage.prototype.setItem
      Storage.prototype.setItem=function(name,value){
        if(name.includes('|lesson-'))throw new DOMException('full','QuotaExceededError')
        return set.call(this,name,value)
      }
    })
    await newLesson(100)
    assert.match(await p.locator('#toast').innerText(),/暂时存不下/)
    assert.equal((await state()).stage,null)
    await p.evaluate(()=>answer(100,5))
    assert.equal((await state()).n,1)
    await p.locator('#consolidate').click()
    await p.evaluate(()=>consolidationAnswer(5))
    assert.equal((await state()).n,2)
    await fresh()
    assert.equal((await state()).stage,null)
    await p.evaluate(()=>{go(0);quiz(0)})
    assert.equal((await state()).stage,null)
    await p.evaluate(()=>{go(0);learn(100);quiz(100);ls.ticket='different-tab'})
    await p.evaluate(()=>answer(100,5))
    assert.equal((await state()).n,2)
    assert.deepEqual(errors,[])
    console.log('PASS resume · stale tab, changed progress, content, malformed storage, expiry, live account change, full disk fallback and non-lesson sessions')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
