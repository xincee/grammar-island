const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const {chromium}=require('./offline-tests/node_modules/playwright')
const url=pathToFileURL(path.join(__dirname,'assets/index.html')).href
const shot=async(p,name)=>{
  if(!process.env.MI_SCREENSHOTS)return
  const root=path.resolve(process.env.MI_SCREENSHOTS)
  if(!fs.statSync(root).isDirectory())throw Error('Missing screenshot folder')
  await p.screenshot({path:path.join(root,'mi-'+name+'.png')})
}
;(async()=>{
 const browser=await chromium.launch(require('./chrome-audio.cjs'))
 const errors=[],network=[]
 try{
  const p=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:320,height:675}})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
  p.setDefaultTimeout(7500)
  await p.goto(url)
  await p.locator('.mode-choice').first().click()
  const button=name=>p.getByRole('button',{name,exact:true}).first()
  const fit=()=>p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1)
  const current=()=>p.locator('dialog audio').getAttribute('src')
  const clipState=s=>p.waitForFunction(s=>shadowTake?.turn===s,s)
  const store=()=>p.evaluate(()=>JSON.stringify({coins:u.coins,days:u.days,done:u.done,trail:u.trail,tries:u.attempts,right:u.right,listen:u.listened,errors:u.errors,custom:u.custom}))
  const original=await store()
  await p.evaluate(()=>{
    window.micCalls=0
    window.IslandShadow={begin(){micCalls++},play(){micCalls++},discard(){micCalls++}}
    if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{micCalls++;throw Error('Must not call microphone')}
  })
  await p.locator('[onclick="miPractice()"]').first().click()
  assert.equal(await current(),await p.evaluate(()=>'a0_'+miChoices()[0]+'.m4a'))
  assert.equal(await fit(),true)
  await button('挑一句练').click()
  assert.equal(await p.locator('[data-mi-id]').count(),65)
  assert.equal(await p.locator('[data-mi-id="159"]').count(),0)
  await button('今日计划').click()
  assert.equal(await p.locator('[data-mi-id]').count(),await p.evaluate(()=>u.plan.filter(miEligible).length))
  await button('错题相关').click()
  assert.equal(await p.locator('[data-mi-id]').count(),0)
  assert.match(await p.innerText('#mi-count'),/还没有/)
  await button('全部').click()
  const search=p.locator('#mi-query')
  for(const q of ['PUPPY','小狗','一般现在时','ｐｕｐｐｙ']){
    await search.fill(q)
    assert.equal(await p.locator('[data-mi-id="0"]').count(),1)
  }
  await search.fill('<img src=x onerror=alert(1)>')
  assert.equal(await p.locator('[data-mi-id]').count(),0)
  await button('清空').click()
  assert.equal(await p.evaluate(()=>document.activeElement.id),'mi-query')
  await search.fill('My   Puppy')
  await search.press('Enter')
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.miId),'0')
  await p.keyboard.press('Enter')
  assert.equal(await current(),'a0_0.m4a')
  await p.locator('.mi-split summary').click()
  assert.equal(await p.innerText('.mi-split p'),'我的小狗爱喝牛奶。')
  assert.equal((await p.locator('.mi-chunks b').allTextContents()).join(' '),'My puppy loves milk.')
  assert.equal(await fit(),true)
  assert.equal(await store(),original)
  console.log('PASS child-only English choices, daily plan, empty mistakes, bilingual search, keyboard selection and phrase groups')
  for(const width of [320,390,560,768,1240]){
    await p.setViewportSize({width,height:width===320?600:844})
    assert.equal(await fit(),true)
    await button('挑一句练').click()
    assert.equal(await fit(),true)
    if(width===390)await shot(p,'choose')
    await button('回到刚才那句').click()
    assert.equal(await current(),'a0_0.m4a')
    assert.equal(await fit(),true)
    if(width===390)await shot(p,'turn')
  }
  await p.setViewportSize({width:390,height:844})
  await p.locator('.mi-split summary').click()
  await p.click('#mi-turn')
  await p.waitForFunction(()=>shadowTake.reference.playbackRate===.75&&shadowTake.reference.currentTime>0)
  await clipState('speak')
  assert.equal(await p.evaluate(()=>shadowTake.reference.paused),true)
  await shot(p,'speaking')
  await clipState('repeat')
  await p.waitForFunction(()=>shadowTake.reference.playbackRate===1&&shadowTake.reference.currentTime>0)
  await p.waitForFunction(()=>shadowTake.state==='idle')
  assert.match(await p.innerText('#shadow-status'),/一轮结束/)
  assert.equal(await store(),original)
  assert.equal(await p.evaluate(()=>micCalls),0)
  console.log('PASS five responsive widths and real slow audio, silent turn, timed normal replay with no microphone or learning credit')
  await p.click('#mi-turn')
  await clipState('speak')
  await button('读完了，听原速').click()
  await clipState('repeat')
  await button('结束轮读').click()
  assert.equal(await p.evaluate(()=>shadowTake.reference.paused&&!shadowTake.wait&&!shadowTake.watch),true)
  await p.click('#mi-turn')
  await p.waitForFunction(()=>shadowTake.reference.currentTime>.025)
  await p.evaluate(()=>{window.oldRef=shadowTake.reference;window.late=oldRef.onended})
  await button('再换一句').click()
  await p.evaluate(()=>late())
  assert.equal(await p.evaluate(()=>oldRef.paused&&!oldRef.isConnected&&!shadowTake.wait&&shadowTake.state==='idle'),true)
  await p.evaluate(()=>shadowLesson(0))
  await p.click('#mi-turn')
  await clipState('speak')
  await p.evaluate(()=>pauseIslandMedia())
  assert.equal(await p.evaluate(()=>!shadowTake.turn&&!shadowTake.wait&&!shadowTake.watch&&shadowTake.reference.paused),true)
  await p.evaluate(()=>{
    const a=shadowTake.reference
    a.play=()=>Promise.resolve()
    a.currentTime=0
  })
  await p.click('#mi-turn')
  await p.getByText(/示范播放中断/).waitFor()
  await p.evaluate(()=>{shadowTake.reference.play=()=>Promise.reject(new Error('blocked'))})
  await p.click('#shadow-normal')
  await p.getByText(/示范播放中断/).waitFor()
  assert.equal(await p.evaluate(()=>shadowTake.state==='idle'&&!shadowTake.wait&&!shadowTake.watch&&micCalls===0),true)
  assert.equal(await store(),original)
  console.log('PASS early replay, stop, obsolete callbacks, changing sentence, Android pause during practice, stalled and rejected play()')
  await p.setViewportSize({width:320,height:670})
  for(const [age,exam,size] of [[0,null,65],[1,'middle',72],[1,'senior',72],[2,null,72]]){
   const result=await p.evaluate(([age,exam])=>{
    closeBox()
    switchAge(age,exam)
    u.plan=[159,0,1]
    u.errors={158:today(),2:date(-1)}
    const oldRandom=Math.random
    Math.random=()=>.999999
    try{
      const ids=miChoices()
      const visible=all.filter(x=>hasVoice(x.id)&&suits(x))
      const titles=visible.map(x=>x.v[0])
      if(!visible.every(x=>ids.includes(x.id)))throw Error('Skipped eligible lesson')
      miPractice()
      for(const id of ids){
        const src='a'+age+'_'+id+'.m4a'
        const text=dlg.querySelector('.shadow-text').textContent
        const words=Array.from(dlg.querySelectorAll('.mi-chunks b'),b=>b.textContent).join(' ')
        if(shadowTake.reference.getAttribute('src')!==src||text!==example(id)||words!==text||
           dlg.scrollWidth>dlg.clientWidth+1)throw Error('Wrong reference, phrase labels or sizing '+id)
        dlg.querySelector('.mi-near button:last-child').click()
      }
      if(shadowTake.reference.getAttribute('src')!=='a'+age+'_'+ids[0]+'.m4a')throw Error('No wraparound')
      miShelf(ids[0])
      dlg.querySelector('[data-mi-tab="error"]').click()
      const missed=[...dlg.querySelectorAll('[data-mi-id]')].map(b=>+b.dataset.miId)
      closeBox()
      if(!age){
        shadowLesson(159)
        if(dlg.open)throw Error('Direct route opened hidden lesson')
      }
      listen()
      const audio=dlg.querySelector('audio')?.getAttribute('src')
      if(!audio||!ids.includes(+audio.split('_')[1].split('.')[0]))throw Error('Listening route mismatch')
      return {count:ids.length,unique:new Set(ids).size,first:ids[0],missed,titles:titles.length}
    }finally{Math.random=oldRandom}
   },[age,exam])
   assert.deepEqual(result,{count:size,unique:size,first:age?159:0,missed:age?[158,2]:[2],titles:size})
  }
  console.log('PASS 281 route sentence checks and next-button cycles, old hidden plan/error IDs, listening fallback and direct child guard')
  assert.equal(await p.evaluate(()=>{
    const before=studyPath()
    shadowLesson(159,true)
    document.querySelector('.mi-near button').click()
    document.querySelector('#mi-back').click()
    const retained=dlg.innerText.includes('返回课程')
    refreshReadingRoute(before)
    const unchanged=!!shadowTake && dlg.open
    const ref=shadowTake.reference
    u.age=0
    const reset=refreshReadingRoute(before)
    switchAge(2)
    return retained&&unchanged&&reset&&ref.paused&&!ref.isConnected&&!shadowTake
  }),true)
  await p.evaluate(()=>{closeBox();u.plan=[159,0,1];tutorMenu()})
  await button('老米 · 本机跟读').click()
  assert.equal(await current(),'a2_159.m4a')
  await p.evaluate(()=>{miShelf(159);u.age=0;dlg.querySelector('[data-mi-id="159"]').click()})
  assert.equal(await p.locator('.mi-desk').count(),1)
  await p.evaluate(()=>{closeBox();u.age=2;u.lang='es';all=visibleLessons();miPractice()})
  assert.equal(await p.evaluate(()=>miChoices().length),0)
  assert.equal(await p.locator('dialog[open]').count(),0)
  await p.evaluate(()=>{
    const line=EchoClips['echo-519-0c0-1.m4a']
    shadowStudio('echo-519-0c0-1.m4a',line.text,line.levels,'','es')
  })
  await p.click('#mi-turn')
  await clipState('speak')
  assert.equal(await p.getAttribute('.shadow-text','lang'),'es')
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
  assert.equal(await p.evaluate(()=>!shadowTake.wait&&shadowTake.reference.paused&&micCalls===0),true)
  await p.evaluate(()=>closeBox())
  console.log('PASS Laomi desk, stale route cancellation, Spanish read-along without English fallback or background replay')
  await p.evaluate(()=>{
    u.lang='en'
    all=visibleLessons()
    account={id:91,login:'testlocal',minor:0,service:serviceOrigin(),role:'student'}
    shadowLesson(0)
    window.native=[]
    window.IslandShadow={begin(key){native.push('begin');shadowEvent(key,'recording')},
      stop(key){native.push('finish');shadowEvent(key,'ready','08bdcb88'.repeat(5))},
      play(key){native.push('play');shadowEvent(key,'ended')},discard(){native.push('discard')}}
  })
  await button('开始录音').click()
  await button('结束录音').click()
  await button('对照听 · 示范和我的声音').click()
  await p.waitForFunction(()=>native.includes('play')&&shadowTake.state==='ready')
  await p.click('#mi-turn')
  await p.waitForFunction(()=>shadowTake.reference.currentTime>.03)
  await button('结束轮读').click()
  assert.equal(await p.evaluate(()=>shadowTake.state==='ready'&&!!shadowTake.levels),true)
  await p.evaluate(()=>pauseIslandMedia())
  assert.deepEqual(await p.evaluate(()=>native),['begin','finish','play','discard'])
  assert.equal(await p.evaluate(()=>!shadowTake.levels&&!shadowTake.wait&&!shadowTake.watch),true)
  assert.deepEqual(network,[])
  assert.deepEqual(errors,[])
  console.log('PASS recording bridge simulation, chained demo comparison, preserved local take on manual stop, clear on native background, no network')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
