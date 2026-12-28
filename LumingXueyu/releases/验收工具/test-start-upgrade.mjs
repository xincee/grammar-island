// Real local APK assets, sharing a stable file: URL in headless Chromium. No Android assertions.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {chromium} from '../../offline-tests/node_modules/playwright/index.mjs'
import launch from '../../chrome-audio.cjs'
const releases=fileURLToPath(new URL('../',import.meta.url))
const before=resolve(process.argv[3]||join(releases,'可分享/1.0.43/LumingXueyu-1.0.43-preview.apk'))
const recent=resolve(process.argv[4]||join(releases,'可分享/1.0.44/LumingXueyu-1.0.44-preview.apk'))
const priorLesson=resolve(process.argv[5]||join(releases,'可分享/1.0.45/LumingXueyu-1.0.45-preview.apk'))
const version=JSON.parse(readFileSync(join(releases,'../package.json'))).version.replace(/-preview$/,'')
const current=resolve(process.argv[2]||join(releases,'可分享',version,'LumingXueyu-'+version+'-preview.apk'))
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
assert.equal(hash(before),'107d8a68559a42d6474f36c81640c08bfcecc9322762a06e1cced71a2c67d20a')
assert.equal(hash(recent),'bd89a666d2101fdd51ecdded8e961d31a3b781716ca4535f660ae5b5efc95dc4')
assert.equal(hash(priorLesson),'b0c3cfa802e715230fec7c86484575f20642e6716e93a41afcbe6ea5061d3935')
const browser=await chromium.launch(launch)
const dir=mkdtempSync(join(tmpdir(),'luming-upgrade-start-'))
const url=pathToFileURL(join(dir,'assets/index.html')).href
const errors=[]
async function run(){
  const isolated=async()=>{
    const c=await browser.newContext({offline:true,locale:'zh-CN',viewport:{width:320,height:640},reducedMotion:'reduce'})
    c.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push(r.url().split('?')[0])})
    return c
  }
  let context=await isolated()
  const load=async apk=>{
    rmSync(join(dir,'assets'),{recursive:true,force:true})
    execFileSync('/usr/bin/unzip',['-q',apk,'assets/*','-d',dir])
    const p=await context.newPage()
    p.on('pageerror',e=>errors.push(e.stack))
    p.setDefaultTimeout(4500)
    await p.goto(url);await p.waitForFunction(()=>typeof u!=='undefined'&&!!u)
    return p
  }
  const old=await load(before)
  const prior=await old.evaluate(()=>{
    switchAge(1,'middle');u.mute=true;saveDraft(u);go(0)
    startPlacement()
    for(let i=0;i<12;i++){
      examAnswer(i===0?6:5)
      if(i!==11)examQuestion()
    }
    closeBox();startPlacement()
    examAnswer(5);examQuestion();examAnswer(5)
    const progress=JSON.parse(JSON.stringify(u))
    if(progress.placement?.items?.length!==12||read(roundKey()).i!==2)throw Error('prior fixture')
    return progress
  })
  await old.close()
  const p=await load(current)
  assert.deepEqual(await p.evaluate(()=>JSON.parse(JSON.stringify(u))),prior)
  await p.evaluate(()=>placementIntro())
  await p.locator('.st-old summary').click()
  assert.match(await p.locator('.st-old').innerText(),/已答 2 题/)
  assert.match(await p.locator('.st-old').innerText(),/B2/)
  assert.equal(await p.locator('[data-start=resume]').count(),0)
  assert.equal(await p.locator('[onclick*=applyPlacement]').count(),0)
  await p.emulateMedia({forcedColors:'active',reducedMotion:'reduce'})
  await p.locator('[data-start=begin]').click()
  await p.locator('[data-index="0"]').focus();await p.keyboard.press('Enter')
  assert.equal(await p.locator('[data-index="0"]').getAttribute('aria-pressed'),'true')
  assert.notEqual(await p.locator('[data-index="0"]').evaluate(el=>getComputedStyle(el).outlineStyle),'none')
  await p.locator('[data-start=next]').click()
  await p.keyboard.press('Escape')
  await p.reload();await p.waitForFunction(()=>typeof u!=='undefined'&&u)
  await p.evaluate(()=>placementIntro())
  assert.match(await p.locator('[data-start=resume]').innerText(),/第 2 题/)
  await p.locator('[data-start=resume]').click()
  await p.emulateMedia({forcedColors:'none'})
  await p.addStyleTag({content:'#start-body :is(button,small,p,h3,label,summary,b){font-size:150%!important;line-height:1.52!important}'})
  const fit=()=>p.evaluate(()=>[dlg,...dlg.querySelectorAll('#start-body,.st-question,.st-option,.st-tip,.st-stats,.st-lines,.st-window')].every(el=>el.scrollWidth<=el.clientWidth+1))
  assert.ok(await fit())
  for(let i=1;i<8;i++){
    await p.locator('[data-index="0"]').click()
    await p.locator('[data-start=next]').click()
  }
  await p.locator('[data-screen=result]').waitFor()
  assert.ok(await fit())
  await p.locator('[data-start=answers]').click()
  assert.ok(await fit())
  await p.locator('[data-start=report]').first().click()
  await p.locator('[data-start=preview]').click()
  assert.ok(await fit())
  await p.keyboard.press('Escape')
  const after=await p.evaluate(()=>JSON.parse(JSON.stringify(u)))
  assert.deepEqual(after.starts.middle.map(x=>x.picks),['00000000'])
  delete after.starts
  assert.deepEqual(after,prior)
  assert.deepEqual(errors,[])
  console.log('PASS real 1.0.43 and '+version+' assets, previous complete 12-item score and progress unchanged, old incomplete round reported, no automatic route change')
  console.log('PASS 320px forced colors, 150 percent text, keyboard, resume after reload and preview cancellation using offline file origin')
  await context.close()
  context=await isolated()
  const latest=await load(recent)
  const prior44=await latest.evaluate(()=>{
    switchAge(0);u.mute=true;saveDraft(u)
    startPlacement()
    const tap=k=>document.querySelector('[data-start="'+k+'"]').click()
    for(let i=0;i<8;i++)tap('skip')
    go(0);startPlacement();tap('skip')
    return {profile:JSON.stringify(u),draft:read(storageKey()+'|start-primary')}
  })
  assert.equal(prior44.draft.picks,'-')
  await latest.close()
  const next=await load(current)
  assert.deepEqual(await next.evaluate(()=>({profile:JSON.stringify(u),draft:read(storageKey()+'|start-primary')})),prior44)
  await next.evaluate(()=>placementIntro())
  assert.match(await next.locator('[data-start=resume]').innerText(),/第 2 题/)
  await next.locator('[data-start=history]').click()
  await next.locator('[data-start=show]').first().click()
  await next.locator('[data-start=relay-begin]').click()
  await next.addStyleTag({content:'#start-body :is(b,button,small,p,h3,h4,span){font-size:22px!important;line-height:1.5!important}'})
  await next.locator('[data-start=relay-listen]').first().click()
  await next.waitForFunction(()=>document.querySelector('.st-radio audio')?.currentTime>.03)
  await next.evaluate(()=>{pauseIslandMedia();for(const button of [...document.querySelectorAll('[data-piece]')].sort((a,b)=>a.dataset.piece-b.dataset.piece))button.click()})
  assert.equal(await next.locator('.st-example').innerText(),'Junyi and I are ready. We carry the basket.')
  assert.equal(await next.evaluate(()=>[dlg,...dlg.querySelectorAll('.st-puzzle,.st-radio,.st-reveal')].every(el=>el.scrollWidth<=el.clientWidth+1)),true)
  assert.equal(await next.evaluate(()=>JSON.stringify(u)),prior44.profile)
  assert.deepEqual(errors,[])
  console.log('PASS real 1.0.44 and '+version+' assets, placement in progress and history retained, old result now supports offline replay and reconstruction')
  await context.close()
  context=await isolated()
  const ongoing=await load(priorLesson)
  await ongoing.evaluate(()=>{
    switchAge(0);u.mute=true;u.count=1;u.plan=[100];saveDraft(u);go(0);learn(100)
  })
  await ongoing.locator('.lesson-tools [onclick^="quiz"]').click()
  await ongoing.locator('dialog [onclick="answer(100,5)"]').click()
  await ongoing.locator('#consolidate').click()
  await ongoing.locator('dialog [onclick="consolidationAnswer(5)"]').click()
  await ongoing.locator('dialog .primary').click()
  const held=await ongoing.evaluate(()=>{
    pickTile(0);pickTile(1)
    const r=LessonResume.readPoint()
    return {draft:JSON.stringify(u),order:r.order,picked:r.picked,coins:u.coins,attempts:u.attempts,stage:r.stage}
  })
  assert.deepEqual(held.picked,[0,1])
  assert.equal(held.stage,'build')
  await ongoing.close()
  const upgraded=await load(current)
  assert.equal(await upgraded.evaluate(()=>JSON.stringify(u)),held.draft)
  await upgraded.locator('.today-now .go[onclick^="LessonResume.open"]').click()
  assert.deepEqual(await upgraded.locator('#built button').allTextContents(),['They','are'])
  assert.deepEqual(await upgraded.evaluate(()=>tiles.order),held.order)
  const pick=i=>upgraded.locator('#tiles [data-td-word="'+i+'"]').click()
  await pick(3);await pick(2)
  await upgraded.locator('#tileCheck').click()
  await upgraded.locator('[data-td-repair]').click()
  assert.deepEqual(await upgraded.locator('#built button').allTextContents(),['They','are'])
  await pick(2);await pick(3)
  await upgraded.locator('#tileCheck').click()
  await upgraded.locator('dialog .primary').click()
  await upgraded.locator('[data-dv-recall]').click()
  await upgraded.locator('[data-dv-flip]').click()
  await upgraded.locator('[data-dv-part="0"]').click()
  await upgraded.locator('.dv-swap').getByRole('button',{name:'them',exact:true}).click()
  assert.equal(await upgraded.locator('.dv-swap-line').innerText(),'I can see them.')
  assert.deepEqual(await upgraded.evaluate(()=>[u.coins,u.attempts,u.plan,DayVoyage.readDay().complete,LessonResume.readPoint()]),[held.coins,held.attempts,[100],true,null])
  assert.deepEqual(errors,[])
  console.log('PASS real 1.0.45 and '+version+' assets, retained two tiles, lesson order and score, repaired sequence, no duplicate reward, successful pronoun change')
  console.log('PASS tested learner SHA-256 '+hash(current))
}
try{await run()}finally{await browser.close();rmSync(dir,{recursive:true,force:true})}
