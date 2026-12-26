// Browser runs on a loopback service. No outside hosts, system audio or device credentials.
import assert from 'node:assert/strict'
import {chromium} from './offline-tests/node_modules/playwright/index.mjs'
import launch from './chrome-audio.cjs'
import {join} from 'node:path'
import R from './assets/start-map.js'
const audit=()=>{
  const norm=s=>s.split('\n')[0].toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'')
  const codes=new Set(),seen=new Map(),solved=new Map(),duplicates=[],coverage={},all=new Set(),allForms=new Set()
  let total=0
  u.age=2
  for(const lang of ['en','es']){
    u.lang=lang
    for(const {id} of coursesHere()){
      for(const age of [0,1,2])for(const q of questionPool(id,age,true)){
        const code=id+'/'+q.q
        if(codes.has(code))continue
        codes.add(code)
        const prompt=q.v[4].split('\n')[0]
        seen.set(norm(prompt),id);solved.set(norm(prompt.replace(/_{1,}/,q.v[5])),id)
        total++
      }
    }
  }
  for(const [path,book] of Object.entries(StartCards)){
    const order=unitList(path).flatMap(x=>x.lessons)
    coverage[path]=[order.length,book.groups.flatMap(x=>x.cards).filter(x=>!order.includes(x.topic)).map(x=>x.topic)]
    for(const card of book.groups.flatMap(x=>x.cards))for(const f of card.forms){
      const key=norm(f.prompt),full=norm(f.prompt.replace('___',f.choices[0]))
      if(seen.has(key)||solved.has(full)||all.has(key)||allForms.has(full))duplicates.push([path,card.topic,f.prompt,seen.get(key),solved.get(full)])
      all.add(key);allForms.add(full)
    }
  }
  return {total,unique:seen.size,n:all.size,coverage,duplicates}
}
export async function run({root,password,create,api}){
  const b=await chromium.launch(launch),errors=[],shots=process.env.START_SHOTS
  let page
  const shot=async name=>{if(shots)await page.screenshot({path:join(shots,'start-'+name+'.png')})}
  async function open(who){
    const context=await b.newContext({viewport:{width:390,height:844},locale:'zh-CN',timezoneId:'Asia/Shanghai',reducedMotion:'reduce'})
    const p=await context.newPage()
    p.setDefaultTimeout(6000)
    p.on('pageerror',e=>errors.push(e.stack||e.message))
    await p.route('**/*',route=>{
      const origin=new URL(route.request().url()).origin
      if(['null',root].includes(origin))return route.continue()
      errors.push(origin);return route.abort()
    })
    p.on('dialog',async e=>{if(!e.message().includes('游客'))errors.push(e.message());await e.dismiss()})
    await p.goto(root)
    await p.waitForFunction(()=>typeof u!=='undefined'&&u)
    if(who){
      await p.evaluate(data=>authenticate('login',data),{login:who.user.login,password})
      await p.waitForFunction(name=>account?.login===name&&!authenticating,who.user.login)
    }
    return p
  }
  const click=key=>page.locator('#start-body [data-start="'+key+'"]').first().click()
  const state=()=>page.evaluate(()=>document.querySelector('#start-body')?.dataset.screen)
  async function expect(screen){assert.deepEqual(errors,[]);assert.equal(await state(),screen)}
  const route=path=>page.evaluate(p=>{
    u.lang=p==='spanish'?'es':'en'
    switchAge(p==='primary'?0:['middle','senior'].includes(p)?1:2,['middle','senior'].includes(p)?p:undefined)
    freshPlan()
    saveDraft(u);go(0)
    return studyPath()
  },path)
  async function layout(name,extra=false){
    for(const width of [320,360,390,768,1280]){
      await page.setViewportSize({width,height:width===320?620:844})
      const sizes=await page.evaluate(()=>{
        const el=document.querySelector('dialog.start-room')
        const small=[...el.querySelectorAll('button,summary,.st-conf label,.st-check')]
          .filter(x=>x.getClientRects().length&&x.getBoundingClientRect().height<43.9)
          .map(x=>[x.textContent?.trim().slice(0,20),x.getBoundingClientRect().height])
        const overflow=[...el.querySelectorAll('#start-body,.st-window,.st-hero,.st-option,.st-plan,.st-stats,.st-tip,.st-explain,.st-lines,.st-check,.st-conf')]
          .filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.className)
        return {fit:el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1,small,overflow}
      })
      assert.deepEqual(sizes,{fit:true,small:[],overflow:[]},name+' '+width+' '+JSON.stringify(sizes))
    }
    await page.setViewportSize({width:390,height:844})
    if(!extra)await page.locator('dialog').evaluate(el=>el.scrollTop=0)
    await shot(name)
  }
  const perform=(digits,p=page)=>p.evaluate(digits=>{
    const st=()=>document.querySelector('#start-body')
    const tap=key=>st().querySelector('[data-start="'+key+'"]').click()
    for(const digit of digits){
      if(st()?.dataset.screen!=='question')throw Error('screen '+st()?.dataset.screen+' '+dlg.innerText.slice(0,75))
      if(digit==='-'){tap('skip');continue}
      st().querySelector('[data-index="'+RouteStart.chosen(digit)+'"]').click()
      st().querySelector('[name=st-unsure]').checked=RouteStart.unsure(digit)
      tap('next')
    }
    return st()?.dataset.screen
  },digits)
  const profile=()=>page.evaluate(()=>{
    const {starts,...rest}=u
    return JSON.parse(JSON.stringify(rest))
  })
  const intro=()=>page.evaluate(()=>placementIntro())
  const leave=()=>page.keyboard.press('Escape')
  const begin=()=>page.evaluate(()=>startPlacement())
  const firstRoute=async()=>{
    assert.equal(await route('primary'),'primary')
    await page.evaluate(()=>{
      u.placement={day:today(),scores:[2,3,3,3]}
      u.plan=[100,145,116];u.date=today();u.done[116]=today();u.coins=72
      u.errors[145]=today();u.days[today()]=true
      u.exams={...u.exams,'from-primary':unitList().at(-1).id}
      write(roundKey(),{day:today(),i:4,scores:[2,0,0,0],list:[null]})
      saveDraft(u);go(0)
    })
    const prior=await profile()
    assert.equal(await page.evaluate(()=>keptRound()),null)
    await page.evaluate(()=>go(6))
    await page.getByRole('button',{name:'学习起点小测',exact:true}).first().click()
    await expect('intro')
    assert.match(await page.locator('.st-old').textContent(),/已答 4 题/)
    await layout('intro')
    await click('begin')
    await expect('question')
    assert.equal(await page.locator('[data-start=next]').isDisabled(),true)
    assert.equal(await page.locator('#start-body h3').evaluate(e=>e===document.activeElement),true)
    const pick=page.locator('[data-start=pick][data-index="0"]')
    await pick.focus();await page.keyboard.press('Space')
    await page.locator('[name=st-unsure]').check()
    await layout('question')
    await click('next')
    assert.equal(await page.evaluate(()=>read(storageKey()+'|start-primary').picks),'3')
    const order=await page.locator('[data-start=pick]').allTextContents()
    await leave()
    await page.reload();await page.waitForFunction(()=>typeof u!=='undefined'&&u)
    await page.locator('[data-start-home]').click()
    await click('resume')
    assert.deepEqual(await page.locator('[data-start=pick]').allTextContents(),order)
    await click('previous')
    assert.equal(await page.locator('[name=st-unsure]').isChecked(),true)
    assert.equal(await pick.getAttribute('aria-pressed'),'true')
    await click('next')
    assert.equal(await perform('1-1000-1'),'result')
    await expect('result')
    assert.deepEqual(await profile(),prior)
    const run=await page.evaluate(()=>u.starts.primary.at(-1))
    assert.equal(run.picks,'31-1000-1')
    assert.deepEqual(await page.locator('.st-stats b').allTextContents(),['3','1','3','2'])
    assert.equal(await page.evaluate(()=>ls.getItem(storageKey()+'|start-primary')),null)
    await layout('result')
    await click('answers')
    await expect('answers')
    assert.equal(await page.locator('details[data-line]').count(),9)
    assert.match(await page.locator('[data-line="0"]').textContent(),/主语和主格有什么区别/)
    await layout('reason')
    await page.locator('[data-line="0"] .tr-plain summary').first().click()
    const swap=page.locator('[data-line="0"] [data-swap-line]')
    const before=await swap.getAttribute('data-swap-line')
    await swap.click()
    assert.notEqual(await swap.getAttribute('data-swap-line'),before)
    await page.locator('[data-line="0"] .tr-plain summary').first().evaluate(el=>el.scrollIntoView({block:'start'}))
    await layout('roles',true)
    await click('report')
    await click('preview')
    await layout('plan')
    assert.ok(await page.locator('.st-new').getByText('保留已学').count())
    assert.equal(await page.locator('[name=st-unit]').isChecked(),false)
    await click('report');await click('keep')
    assert.deepEqual(await profile(),prior)
    await intro();await click('history');await click('show');await click('preview');await click('apply')
    assert.equal(await state(),undefined)
    const after=await profile()
    assert.deepEqual({...after,plan:prior.plan},prior)
    assert.equal(after.plan[0],116)
    assert.equal(after.plan.length,3)
    assert.equal(after.plan[1],100)
    assert.deepEqual(await page.evaluate(()=>{
      const text=JSON.stringify({format:'grammar-island.learning.v1',account:null,exportedAt:new Date().toISOString(),profile:{body:u}})
      return GuestArchive.parse(text).body.starts
    }),{primary:[run]})
    console.log('PASS first lesson, uncertain choice, same-day restart, backtracking, role swap, guest archive, preview/cancel and kept daily progress')
  }
  async function allRoutes(){
    await begin()
    assert.equal(await perform('00000000'),'result')
    await expect('result')
    assert.match(await page.locator('.st-note').first().textContent(),/与上次都有作答/)
    await click('history');await layout('history')
    await page.locator('[data-start=show]').last().click()
    assert.equal(await page.locator('[data-start=preview]').count(),0)
    await click('keep');await expect('history')
    await leave()
    assert.equal(await page.evaluate(()=>u.starts.primary.at(-1).form),1)
    for(const picks of ['--------','00000000']){
      await begin();assert.equal(await perform(picks),'result');await leave()
    }
    assert.deepEqual(await page.evaluate(()=>u.starts.primary.map(r=>r.form)),[1,0,1])
    for(const path of ['middle','senior','adult','spanish']){
      assert.equal(await route(path),path)
      const prior=await profile()
      await page.evaluate(()=>go(1))
      await page.getByRole('button',{name:'学习起点小测',exact:true}).first().click()
      await click('begin')
      assert.equal(await perform('010010010010'),'result')
      assert.deepEqual(await profile(),prior)
      await click('answers')
      const answers=await page.locator('details[data-line]').evaluateAll(els=>els.map(e=>[e.querySelector('mark').textContent,Number(e.querySelector('[data-topic]').dataset.topic)]))
      assert.deepEqual(answers.map(x=>x[1]),R.replay(path,'010010010010').list.map(x=>x.topic))
      assert.ok(answers.every(x=>x[0]))
      if(path==='spanish'){
        assert.equal(await page.locator('details[data-line] [lang=es]').count(),12)
        assert.equal(await page.locator('.tr-basics').count(),0)
      }
      await click('report')
      await click('group')
      assert.ok(await page.locator('[data-line="0"]').evaluate(e=>e.open))
      await click('report')
      await click('preview')
      await page.locator('[name=st-unit]').check()
      await click('apply')
      const res=await page.evaluate(()=>({
        path:studyPath(),anchor:unitExams()['from-'+studyPath()],expected:unitOfLesson(desk().plan.find(id=>!u.done[id]))?.id,
        official:desk().plan.every(id=>u.done[id]===today()||unitOfLesson(id)),placement:u.placement,en:u.plan,es:u.es?.plan
      }))
      assert.equal(res.path,path);assert.ok(res.official&&res.anchor)
      assert.equal(res.anchor,res.expected);assert.deepEqual(res.placement,prior.placement)
      if(path==='spanish')assert.deepEqual(res.en,prior.plan)
      await page.evaluate(()=>go(6))
      await page.getByRole('button',{name:'学习起点小测',exact:true}).first().click()
      await click('begin')
      assert.equal(await perform('100100100100'),'result')
      await click('answers')
      const second=await page.evaluate(()=>[...document.querySelectorAll('details[data-line] .st-example')].map(el=>el.textContent))
      assert.equal(new Set(second).size,12)
      await click('lesson')
      assert.ok(await page.evaluate(()=>document.body.classList.contains('inside')&&!dlg.open&&!!unitOfLesson(lesson.id)))
    }
    assert.deepEqual(errors,[])
    console.log('PASS five routes in library and tools, both forms, 12-question branches, history, lesson entry, optional unit anchors and separate language plans')
  }
  async function faults(){
    await route('primary')
    await begin();await perform('00')
    await leave()
    await route('middle')
    await intro()
    assert.equal(await page.locator('[data-start=resume]').count(),0)
    await leave();await route('primary');await intro()
    await click('reset');await click('resume')
    assert.match(await page.locator('.st-question small').textContent(),/第 3 题/)
    await leave();await intro();await click('reset');await click('begin')
    assert.match(await page.locator('.st-question small').textContent(),/第 1 题/)
    await perform('1')
    const record=await page.evaluate(()=>read(storageKey()+'|start-primary'))
    assert.equal(record.picks,'1')
    await page.evaluate(()=>{u.age=1})
    await click('skip');await expect('stale')
    assert.deepEqual(await page.evaluate(()=>read(storageKey()+'|start-primary')),record)
    await leave()
    await route('primary')
    await page.evaluate(()=>{
      write(storageKey()+'|start-primary',{...read(storageKey()+'|start-primary'),day:'2023-01-01'})
    })
    await intro();assert.equal(await page.locator('[data-start=resume]').count(),0)
    await leave()
    await page.evaluate(()=>{ls[storageKey()+'|start-primary']='not JSON'})
    await begin();await perform('00')
    await page.evaluate(()=>{
      const key=storageKey()+'|start-primary'
      write(key,{...read(key),picks:'111'})
    })
    await click('skip');await expect('stale');await leave()
    assert.equal(await page.evaluate(()=>read(storageKey()+'|start-primary').picks),'111')
    await page.evaluate(()=>ls.removeItem(storageKey()+'|start-primary'))
    const before=await page.evaluate(()=>JSON.stringify(u))
    await begin();await perform('0000000')
    await page.evaluate(()=>{
      window.restoreWrites=()=>{saveDraft=original}
      const original=saveDraft
      saveDraft=()=>{throw new DOMException('No space','QuotaExceededError')}
    })
    await perform('0');await expect('error')
    assert.equal(await page.evaluate(()=>JSON.stringify(u)),before)
    await click('peek');await expect('result')
    assert.equal(await page.locator('[data-start=preview]').count(),0)
    await click('answers');await click('report')
    await page.evaluate(()=>window.restoreWrites())
    await click('retry');await expect('result')
    const saved=await page.evaluate(()=>u.starts.primary.at(-1))
    assert.equal(saved.picks,'00000000')
    await click('preview')
    await page.evaluate(()=>{u.count=5})
    await click('apply');await expect('stale')
    assert.equal(await page.evaluate(()=>u.count),5)
    await leave()
    await page.evaluate(()=>{u.count=3;saveDraft(u)})
    await intro();await click('history');await click('show');await click('preview')
    const old=await profile()
    await page.evaluate(()=>{
      const original=saveDraft
      window.restoreWrites=()=>{saveDraft=original}
      saveDraft=()=>{throw new DOMException('No space','QuotaExceededError')}
    })
    await click('apply')
    await expect('plan');assert.match(await page.locator('#start-body [role=alert]').textContent(),/保存失败/)
    assert.deepEqual(await profile(),old)
    await page.evaluate(()=>window.restoreWrites())
    await click('apply')
    assert.equal(await state(),undefined)
    await page.evaluate(()=>{
      u.count=1;u.plan=[116];u.date=today();u.done[116]=today();saveDraft(u)
    })
    await begin();await perform('--------')
    assert.equal(await page.locator('[data-start=preview]').count(),0)
    assert.deepEqual((await profile()).plan,[116])
    await leave()
    await page.evaluate(()=>{
      for(const id of routeUnits().flatMap(x=>x.lessons))u.done[id]=today()
      saveDraft(u)
    })
    await begin();await perform('33333333')
    assert.match(await page.locator('#start-body').textContent(),/新课已经学完/)
    assert.equal(await page.locator('[data-start=lesson]').count(),0)
    await leave()
    console.log('PASS five viewport widths, keyboard, stale account/route/day/plan guards, draft collision, storage retry, all done and no capacity')
  }
  async function multiDevice(){
    const kid=await create('palm_browser'),other=await create('palm_peer')
    const first=await open(kid)
    const flush=p=>p.evaluate(async()=>{if(running)await running;await sync(true);return JSON.parse(JSON.stringify(u.starts||{}))})
    const prepare=p=>p.evaluate(()=>{switchAge(1,'middle');clearTimeout(debounce)})
    await prepare(first);await flush(first)
    const second=await open(kid)
    await second.waitForFunction(()=>studyPath()==='middle')
    for(const p of [first,second]){
      await p.evaluate(()=>{clearTimeout(debounce);startPlacement()})
      await p.context().setOffline(true)
    }
    await perform('310',first)
    assert.ok(await first.evaluate(()=>read(storageKey()+'|start-middle')?.picks==='310'))
    assert.equal(await second.evaluate(()=>read(storageKey()+'|start-middle')),null)
    assert.equal((await api(kid,'me')).state.body?.starts,undefined)
    assert.equal(await perform('00000',first),'result')
    assert.equal(await perform('00000000',second),'result')
    const local=await first.evaluate(()=>u.starts.middle[0].key),remote=await second.evaluate(()=>u.starts.middle[0].key)
    assert.notEqual(local,remote)
    await first.context().setOffline(false)
    await flush(first)
    await second.context().setOffline(false)
    const both=await flush(second)
    assert.deepEqual(new Set(both.middle.map(x=>x.key)),new Set([local,remote]))
    assert.deepEqual((await api(kid,'me')).state.body.starts,both)
    await first.evaluate(()=>{u.count=4;saveDraft(u)})
    assert.deepEqual(await flush(first),both)
    const third=await open(kid)
    assert.deepEqual(await third.evaluate(()=>u.starts),both)
    await third.evaluate(()=>placementIntro())
    assert.equal(await third.locator('[data-start=resume]').count(),0)
    await third.locator('[data-start=history]').click()
    assert.equal(await third.locator('[data-start=show]').count(),2)
    assert.equal((await api(other,'me')).state.body?.starts,undefined)
    await third.evaluate(()=>{startPlacement()})
    await perform('00',third)
    await third.evaluate(()=>{ls.ticket='expired-fixture';document.querySelector('#start-body [data-start=skip]').click()})
    assert.equal(await third.locator('#start-body').getAttribute('data-screen'),'stale')
    assert.equal(await third.evaluate(()=>read(storageKey()+'|start-middle').picks),'00')
    for(const p of [first,second,third])await p.close()
    console.log('PASS offline attempts on independent clients converge on reconnect, fresh login sees both records, partial draft stays local and changed identity stops writes')
  }
  async function twoTabs(){
    const p=await open()
    await p.evaluate(()=>{switchAge(1,'middle');startPlacement()})
    const twin=await p.context().newPage()
    twin.on('pageerror',e=>errors.push(e.message))
    await twin.goto(root)
    await twin.waitForFunction(()=>typeof u!=='undefined'&&u?.age===1)
    await twin.evaluate(()=>startPlacement())
    await perform('0',p)
    assert.equal(await perform('1',twin),'stale')
    assert.equal(await twin.evaluate(()=>read(storageKey()+'|start-middle').picks),'0')
    await twin.evaluate(()=>startPlacement())
    await perform('0000000',p)
    assert.equal(await perform('0',twin),'stale')
    assert.equal(await twin.evaluate(()=>read(storageKey()).starts.middle.length),1)
    await p.close();await twin.close()
    console.log('PASS two tabs sharing one guest namespace, obsolete draft writer suppressed on answer and on completion')
  }
  try{
    page=await open()
    const result=await page.evaluate(audit)
    assert.equal(result.n,120)
    assert.deepEqual(result.duplicates,[])
    for(const [,ids] of Object.values(result.coverage))assert.deepEqual(ids,[])
    console.log('PASS no repeated prompts or completed answers against',result.total,'choice questions across all ages, languages and routes')
    await firstRoute()
    await allRoutes()
    await faults()
    await twoTabs()
    await multiDevice()
    assert.deepEqual(errors,[])
  }finally{await b.close()}
}
