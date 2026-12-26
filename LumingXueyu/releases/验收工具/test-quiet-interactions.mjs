// Local, non-destructive UI checks beyond the release suite. Only synthetic
// school identities are created. Guard against unintentional external traffic.
import {chromium} from '../../offline-tests/node_modules/playwright/index.mjs'
import launch from '../../chrome-audio.cjs'
import {startSchool} from '../家校演示/classroom.mjs'
import assert from 'node:assert/strict'
const s=await startSchool()
let browser
try{
  browser=await chromium.launch(launch)
  const errors=[]
  async function page(role){
    const p=await browser.newPage({locale:'zh-CN',viewport:{width:320,height:600},forcedColors:'active',reducedMotion:'reduce',timezoneId:'Pacific/Honolulu'})
    p.setDefaultTimeout(9000)
    p.on('pageerror',e=>errors.push(e.name))
    await p.route('**/*',async route=>{
      const u=new URL(route.request().url())
      if(['http:','https:'].includes(u.protocol)&&u.origin!==s.origin){
        errors.push('external');await route.abort();return
      }
      await route.continue()
    })
    await p.goto(s.origin)
    await p.waitForFunction(()=>typeof u!=='undefined'&&u)
    await p.evaluate(params=>authenticate('login',params),s.credentials(role))
    await p.waitForFunction(()=>account&&!authenticating)
    await p.evaluate(()=>relations())
    return p
  }
  const p=await page('home')
  const btn=(k,e=p)=>e.locator('.qh button[data-quiet="'+k+'"]').first()
  const key=async k=>{
    const b=btn(k)
    await b.focus()
    await b.press('Enter')
  }
  const hours={scope:'family',target:s.id('yu')}
  const own=()=>s.call('home','quietSettings',hours)
  const entry=p.locator('button[onclick="QuietHours.family('+s.id('yu')+')"]')
  await entry.press('Enter')
  await btn('add').waitFor()
  await p.context().setOffline(true)
  await key('reload')
  await p.locator('.qh:not([aria-busy])').waitFor()
  await p.context().setOffline(false)
  await key('add')
  await p.locator('.qh-dow').waitFor()
  for(const keyboard of [p.locator('.qh-dow input').first(),p.locator('.qh-kinds input').first()]){
    await keyboard.focus()
    await keyboard.press('Space')
    assert.ok(!await keyboard.isChecked())
    await keyboard.press('Space')
    assert.ok(await keyboard.isChecked())
  }
  await key('weekend')
  await key('apply')
  await btn('preview').waitFor()
  await p.context().setOffline(true)
  await key('preview')
  await p.locator('.qh-alert:not([hidden])').waitFor()
  assert.equal((await own()).rules.length,0)
  await p.context().setOffline(false)
  await key('preview')
  await btn('save').waitFor()
  let lost=0
  await p.route('**/api',async route=>{
    const req=route.request()
    if(req.method()==='POST'&&req.postDataJSON()?.op==='saveQuietHours'&&!lost){
      const reply=await route.fetch()
      if(reply.status()!==200)errors.push('save was not committed')
      lost++
      return route.abort('failed')
    }
    return route.fallback()
  })
  await key('save')
  await p.locator('.qh-alert:not([hidden])').waitFor()
  const committed=await own()
  assert.equal(lost,1)
  assert.deepEqual(committed.rules[0].days,[6,7])
  await key('save')
  await p.locator('.qh-ok').filter({hasText:'已处理过'}).waitFor()
  assert.equal((await own()).version,committed.version)
  console.log('PASS keyboard editing, offline refresh recovery, offline preview preserves the draft and lost-response retry returns the same revision')
  for(let i=1;i<8;i++){
    await key('add')
    await p.locator('input[name=from]').fill('1'+i+':00')
    await p.locator('input[name=until]').fill('1'+i+':30')
    await key('apply')
  }
  await btn('preview').waitFor()
  assert.equal(await btn('add').count(),0)
  assert.equal(await p.locator('.qh-rules li').count(),8)
  assert.equal((await own()).rules.length,1)
  await key('preview')
  await key('save')
  await p.locator('.qh-ok').waitFor()
  assert.equal((await own()).rules.length,8)
  assert.equal((await s.call('yu2','myQuietHours')).spans.arena.length,0)
  console.log('PASS eight independent draft rows, no premature save, sibling isolation and add limit enforced')
  const pupil=await page('yu')
  await pupil.getByRole('button',{name:'我的休息时段',exact:true}).press('Enter')
  await pupil.locator('.qh-days summary').press('Enter')
  await pupil.locator('.qh-days[open]').waitFor()
  assert.equal(await pupil.locator('.qh-days section').count(),7)
  const layout=await pupil.evaluate(()=>{
    document.documentElement.style.fontSize='200%'
    const d=document.querySelector('dialog')
    return [d.scrollWidth<=d.clientWidth+1,matchMedia('(forced-colors:active)').matches,
      Array.from(d.querySelectorAll('summary,button')).every(b=>b.getBoundingClientRect().height>=43.9)]
  })
  assert.deepEqual(layout,[true,true,true])
  await pupil.context().setOffline(true)
  await btn('refresh',pupil).press('Enter')
  await pupil.locator('.qh-today').filter({hasText:'暂时无法显示'}).waitFor()
  assert.equal(await pupil.locator('.qh-days').count(),0)
  await pupil.context().setOffline(false)
  await btn('refresh',pupil).press('Enter')
  await pupil.locator('.qh-days summary').waitFor()
  await pupil.keyboard.press('Escape')
  assert.equal(await pupil.locator('dialog[open]').count(),0)
  for(const page of [p,pupil]){
    assert.ok(await page.evaluate(()=>!Object.keys(localStorage).concat(Object.keys(sessionStorage)).some(k=>/quietHours|restCalendar|quietSettings|quietPreview/.test(k))))
  }
  assert.deepEqual(errors,[])
  console.log('PASS forced colors, keyboard week disclosure, 320px scrolling, offline stale timetable removal, reconnection and no external requests')
}finally{
  await browser?.close()
  await s.close()
}
