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
const current=resolve(process.argv[2]||join(releases,'可分享/1.0.44/LumingXueyu-1.0.44-preview.apk'))
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
assert.equal(hash(before),'107d8a68559a42d6474f36c81640c08bfcecc9322762a06e1cced71a2c67d20a')
const browser=await chromium.launch(launch)
const dir=mkdtempSync(join(tmpdir(),'luming-upgrade-start-'))
const url=pathToFileURL(join(dir,'assets/index.html')).href
const errors=[]
async function run(){
  const context=await browser.newContext({offline:true,locale:'zh-CN',viewport:{width:320,height:640},reducedMotion:'reduce'})
  context.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push(r.url().split('?')[0])})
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
  console.log('PASS real 1.0.43 and 1.0.44 assets, previous complete 12-item score and progress unchanged, old incomplete round reported, no automatic route change')
  console.log('PASS 320px forced colors, 150 percent text, keyboard, resume after reload and preview cancellation using offline file origin')
  console.log('PASS tested learner SHA-256 '+hash(current))
}
try{await run()}finally{await browser.close();rmSync(dir,{recursive:true,force:true})}
