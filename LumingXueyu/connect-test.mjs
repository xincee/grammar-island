// Offline UI cases. Reserved .invalid hosts are intercepted here. The separate
// packaged learner test exercises an actual HTTPS service bound to loopback.
import assert from 'node:assert/strict'
import {chromium} from './offline-tests/node_modules/playwright/index.mjs'
import launch from './chrome-audio.cjs'
import {join} from 'node:path'
const entry=new URL('./assets/index.html',import.meta.url).href
const one='https://harbor.invalid:8443',two='https://beach.invalid'
const valid={app:'cn.lumingxueyu',protocol:1,account:true,classwork:true}
const browser=await chromium.launch({...launch,args:[...launch.args,'--host-resolver-rules=MAP * ~NOTFOUND','--no-proxy-server']})
const reqs=[],errors=[],unexpected=[]
let mode='good',hold,start
const btn=(p,name)=>p.getByRole('button',{name,exact:true}).first()
const capture=async(p,key)=>{
  if(process.env.CONNECTION_SHOTS)await p.screenshot({path:join(process.env.CONNECTION_SHOTS,'connect-'+key+'.png')})
}
const oldProfile=async p=>p.evaluate(()=>[localStorage.server||'',localStorage.checkedOrigin||''])
function pause(){
  let arrived,release
  const ready=new Promise(resolve=>arrived=resolve)
  hold=new Promise(resolve=>release=resolve)
  start=arrived
  return {ready,release}
}
async function paused(job,fn){
  let timer
  try{
    await Promise.race([job.ready,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('No request sent')),5500))])
    await fn()
  }finally{
    clearTimeout(timer)
    job.release()
  }
}
async function page(){
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',locale:'zh-CN'})
  p.setDefaultTimeout(6000)
  p.on('pageerror',error=>errors.push(error.message.slice(0,100)))
  await p.route('**/*',async route=>{
    const r=route.request(),u=new URL(r.url())
    if(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:')return route.continue()
    if(![one,two].includes(u.origin)||u.pathname!=='/api'||u.search||r.method()!=='POST'){
      unexpected.push(u.origin+u.pathname)
      return route.abort()
    }
    const body=r.postDataJSON(),headers=r.headers()
    reqs.push({origin:u.origin,op:body.op})
    const reply=async(json,status=200)=>route.fulfill({status,contentType:'application/json',json})
    if(body.op==='serviceCheck'){
      if(Object.keys(body).join('')!=='op'||headers.authorization||headers.cookie||headers.referer)errors.push('probe data')
      const behavior=mode
      if(behavior==='slow'){
        start()
        await hold
      }
      if(behavior==='legacy')return reply({error:'请重新登录'},401)
      if(behavior==='wrong')return reply({...valid,protocol:17})
      if(behavior==='missing')return reply({...valid,classwork:false})
      if(behavior==='large')return reply({...valid,extra:'a'.repeat(2050)})
      if(behavior==='busy')return reply({},429)
      if(behavior==='outage')return reply({},503)
      if(behavior==='text')return route.fulfill({contentType:'text/html',body:'<p>not this app</p>'})
      if(behavior==='malformed')return route.fulfill({contentType:'application/json',body:'{bad'})
      if(behavior==='fail')return route.abort('connectionfailed')
      if(behavior==='redirect')return route.fulfill({status:302,headers:{location:two+'/other'}})
      return reply(valid)
    }
    if(body.op==='login'&&mode==='login-wait'){
      start()
      await hold
      return reply({token:'temporary-test-ticket',user:{id:17,login:'fixture'}})
    }
    if(body.op==='logout')return reply({})
    if(['login','register','recover'].includes(body.op))return reply({error:'账号或密码有误，请重新输入。'},400)
    unexpected.push(body.op)
    return route.abort()
  })
  await p.goto(entry)
  await btn(p,'已有账号，登录').click()
  return p
}
async function check(p,root){
  await p.locator('#sc-url').fill(root)
  await btn(p,'检查连接').click()
}
async function loginInfo(p){
  const f=p.locator('dialog form').filter({has:p.locator('[name=password]')})
  await f.locator('[name=login]').fill('fixture')
  await f.locator('[name=password]').fill('mock-local-2026')
  return f
}
async function fit(p){
  for(const width of [320,360,390,768,1260]){
    await p.setViewportSize({width,height:width===320?642:844})
    const record=await p.evaluate(()=>({
      overflow:document.documentElement.scrollWidth>innerWidth||dlg.scrollWidth>dlg.clientWidth+1,
      small:[...dlg.querySelectorAll('button,input:not([type=checkbox])')].filter(el=>el.getClientRects().length&&el.getBoundingClientRect().height<43.9).map(x=>[x.textContent,x.getBoundingClientRect().height]),
    }))
    assert.deepEqual(record,{overflow:false,small:[]},'width='+width+' '+JSON.stringify(record))
  }
  await p.setViewportSize({width:390,height:844})
}
try{
  const p=await page()
  const url=p.locator('#sc-url')
  assert.equal(await p.locator('dialog [name=password]').count(),0)
  await fit(p)
  await capture(p,'start')
  await btn(p,'先离线学习').click()
  await p.getByText('选择学习模式',{exact:true}).waitFor()
  await btn(p,'已有账号，登录').click()
  for(const bad of ['',one.replace('https','http'),one+'/api',one+'?',one+'#',one+'/#a',one+'/../',one+'?p=42',
    'https://example.invalid\\x','https://@harbor.invalid','https://user:fake@harbor.invalid','javascript:demo',
    'https://name.invalid:0','file:///tmp/','https:///a.invalid','https://x.invalid:99999','https://x .invalid','https://xn--.invalid',
    'https://foo..invalid','https://harbor.invalid:','https://127.1','https://0x7f000001','https://-harbor.invalid']){
    await check(p,bad)
    await p.locator('#sc-error').waitFor()
    assert.equal(await url.getAttribute('aria-invalid'),'true')
    assert.deepEqual(await oldProfile(p),['',''])
  }
  await p.context().setOffline(true)
  await p.waitForFunction(()=>!navigator.onLine)
  await check(p,one)
  await p.locator('#sc-error').filter({hasText:'离线'}).waitFor()
  await p.context().setOffline(false)
  await p.waitForFunction(()=>navigator.onLine)
  assert.equal(reqs.length,0)
  console.log('PASS offline entry, 23 malformed endpoints rejected before any requests, compact keyboard and five screen widths')
  for(const failure of ['legacy','wrong','missing','large','busy','outage','text','malformed','fail','redirect']){
    mode=failure
    await check(p,one)
    const warning=p.locator('#sc-error')
    await warning.waitFor()
    assert.match(await warning.innerText(),failure==='busy'?/频繁/:['outage','fail','redirect'].includes(failure)?/连不上/:/兼容/)
    assert.equal(await p.locator('dialog [name=password]').count(),0)
    assert.deepEqual(await oldProfile(p),['',''])
    assert.ok(await btn(p,'检查连接').isEnabled())
  }
  mode='slow'
  const job=pause()
  await check(p,one)
  await paused(job,async()=>{
    await url.fill(two)
    assert.equal(await p.locator('#sc-verified').isVisible(),false)
    mode='good'
    await btn(p,'检查连接').click()
    await p.locator('#sc-verified').waitFor()
    assert.equal(await p.locator('#sc-verified b').innerText(),two)
  })
  await btn(p,'重新填写').click()
  mode='slow'
  const late=pause()
  await check(p,one)
  await paused(late,async()=>{
    await p.keyboard.press('Escape')
    await p.waitForFunction(()=>!dlg.open)
    assert.equal(await p.evaluate(()=>!!localStorage.server),false)
  })
  await p.reload()
  await btn(p,'已有账号，登录').click()
  mode='good'
  await check(p,'HTTPS://HARBOR.INVALID:8443/')
  await p.locator('#sc-verified').waitFor()
  assert.deepEqual(await oldProfile(p),['',''])
  await fit(p)
  await capture(p,'confirm')
  assert.ok(reqs.every(q=>q.op==='serviceCheck'))
  await btn(p,'使用此地址').click()
  assert.deepEqual(await oldProfile(p),[one,'1|'+one])
  await fit(p)
  await capture(p,'ready')
  console.log('PASS incompatible, excessive, malformed, unavailable and redirected checks, close and edit cancellation, confirmed canonical endpoint only')
  const form=await loginInfo(p)
  await btn(form,'登录').click()
  await form.locator('[role=alert]').filter({hasText:'账号或密码有误'}).waitFor()
  assert.equal(await form.locator('[name=login]').inputValue(),'fixture')
  await btn(p,'检查或更换服务地址').click()
  assert.equal(await p.locator('dialog [name=password]').count(),0)
  mode='wrong'
  await check(p,two)
  await p.locator('#sc-error').waitFor()
  assert.deepEqual(await oldProfile(p),[one,'1|'+one])
  await btn(p,'返回原地址登录').click()
  mode='good'
  await btn(p,'检查或更换服务地址').click()
  await check(p,two)
  await p.locator('#sc-verified').waitFor()
  await p.evaluate(()=>{
    const setter=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k==='server')throw new DOMException('full','QuotaExceededError')
      return setter.call(this,k,v)
    }
  })
  await btn(p,'使用此地址').click()
  await p.locator('#sc-error').filter({hasText:'没能保存'}).waitFor()
  assert.deepEqual(await oldProfile(p),[one,'1|'+one])
  await p.reload()
  await btn(p,'已有账号，登录').click()
  mode='login-wait'
  const delay=pause()
  await btn(await loginInfo(p),'登录').click()
  await paused(delay,async()=>{await p.keyboard.press('Escape');await p.waitForFunction(()=>!dlg.open)})
  await p.waitForFunction(()=>!authenticating)
  await p.waitForFunction(()=>!localStorage.ticket&&!localStorage.identity)
  assert.ok(reqs.some(x=>x.op==='logout'&&x.origin===one))
  assert.ok(!reqs.some(x=>x.op==='me'))
  console.log('PASS inline login failure, failed replacement and storage rollback, dismissed sign-in revoked its late temporary session')
  mode='good'
  for(const kind of ['登录','注册新账号','使用恢复码重设密码']){
    await p.reload()
    await btn(p,'已有账号，登录').click()
    if(kind!=='登录')await btn(p,kind).click()
    const f=await loginInfo(p)
    if(kind==='注册新账号')await f.locator('[name=accept]').check()
    if(kind==='使用恢复码重设密码')await f.locator('[name=code]').fill('fake-temporary-1')
    const before=reqs.length
    await p.evaluate(value=>{ls.server=value;ls.checkedOrigin='1|'+value},two)
    await f.locator('button.primary').click()
    await f.locator('[role=alert]').filter({hasText:'服务地址或登录状态已变化'}).waitFor()
    assert.equal(reqs.length,before)
    await p.evaluate(value=>{ls.server=value;ls.checkedOrigin='1|'+value},one)
  }
  await p.evaluate(()=>localStorage.removeItem('checkedOrigin'))
  await p.reload()
  await btn(p,'已有账号，登录').click()
  assert.equal(await url.inputValue(),one)
  assert.equal(await p.locator('dialog [name=password]').count(),0)
  const guest=await p.evaluate(()=>localStorage.progress)
  await p.evaluate(()=>localStorage.setItem('island|fixture-preserved','pending'))
  const count=reqs.length
  p.once('dialog',d=>d.dismiss())
  await btn(p,'忘记本机服务地址').click()
  assert.equal((await oldProfile(p))[0],one)
  p.once('dialog',d=>d.accept())
  await btn(p,'忘记本机服务地址').click()
  assert.deepEqual(await oldProfile(p),['',''])
  assert.equal(await url.inputValue(),'')
  assert.ok(guest)
  assert.deepEqual(await p.evaluate(()=>[localStorage.progress,localStorage.getItem('island|fixture-preserved')]),[guest,'pending'])
  await btn(p,'隐私说明').click()
  await p.getByText(/连接检查只向/).waitFor()
  await btn(p,'返回云端中心').click()
  await url.waitFor()
  assert.equal(reqs.length,count)
  assert.deepEqual(errors,[])
  assert.deepEqual(unexpected,[])
  console.log('PASS stale login, registration and recovery forms blocked, saved legacy address rechecked, no foreign requests or page errors')
  console.log('PASS cancelling or forgetting an address preserved guest and pending records, pre-login privacy view made no requests')
}finally{await browser.close()}
