// Test the file -> HTTPS boundary using only the signed learner payload, a fresh
// local classroom and an ephemeral TLS identity. No certificate is installed.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash,X509Certificate} from 'node:crypto'
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {createServer} from 'node:https'
import {request as forward} from 'node:http'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {once} from 'node:events'
import {chromium} from '../../offline-tests/node_modules/playwright/index.mjs'
import launch from '../../chrome-audio.cjs'
import {startSchool} from '../家校演示/classroom.mjs'

process.umask(0o077)
const folder=fileURLToPath(new URL('../',import.meta.url))
const source=process.argv.includes('--source')
const version=JSON.parse(readFileSync(resolve(folder,'../package.json'))).version.replace(/-preview$/,'')
assert.match(version,/^1\.0\.\d+$/)
const meta=source?null:JSON.parse(readFileSync(join(folder,'release-'+version+'.json')))
const file='LumingXueyu-'+version+'-preview.apk'
const apk=[join(folder,'可分享',version,file),resolve(folder,'../../可分享',file)].find(existsSync)
const digest=(data,format='hex')=>createHash('sha256').update(data).digest(format)
if(!source){
  assert.ok(apk)
  assert.equal(digest(readFileSync(apk)),meta.sha256[file])
  console.log('PASS learner APK SHA-256 '+meta.sha256[file])
}
const temp=mkdtempSync(join(tmpdir(),'luming-apk-https-'))
const networkArgs=[...launch.args,'--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']
const btn=(p,name)=>p.getByRole('button',{name,exact:true}).first()
let school,relay,strict,browser
const errors=[],exchanges=[],origins=new Set()
function tls(){
  const config=join(temp,'temporary.cnf'),certFile=join(temp,'temporary.crt'),keyFile=join(temp,'temporary.key')
  writeFileSync(config,[
    '[req]','prompt=no','distinguished_name=subject','x509_extensions=server',
    '[subject]','CN=127.0.0.1','[server]','basicConstraints=critical,CA:FALSE',
    'subjectAltName=IP:127.0.0.1','extendedKeyUsage=serverAuth'
  ].join('\n')+'\n')
  execFileSync('/usr/bin/openssl',['req','-new','-x509','-nodes','-newkey','rsa:2048','-sha256',
    '-days','1','-config',config,'-keyout',keyFile,'-out',certFile],{stdio:'ignore'})
  const cert=readFileSync(certFile),key=readFileSync(keyFile)
  rmSync(keyFile)
  const pin=digest(new X509Certificate(cert).publicKey.export({format:'der',type:'spki'}),'base64')
  return {pin,cert,key}
}
async function visit(browser,entry,who,service,tryInvalid=false){
  const context=await browser.newContext({viewport:{width:360,height:790},locale:'zh-CN',reducedMotion:'reduce'})
  // CDP request interception can synthesize OPTIONS. Observe instead so that
  // the browser and the actual packaged service handle CORS end-to-end.
  context.on('request',request=>{
    const url=new URL(request.url())
    if(['file:','blob:','data:'].includes(url.protocol))return
    origins.add(url.origin)
    if(url.origin===service&&url.pathname==='/api'&&!url.search)return
    errors.push('unexpected request')
  })
  const p=await context.newPage()
  p.setDefaultTimeout(7800)
  p.on('pageerror',e=>errors.push(e.name))
  p.on('dialog',d=>{
    if(d.type()==='confirm'&&d.message().includes('同步当前记录并退出账号'))return d.accept()
    if(who==='home'&&d.type()==='confirm'&&d.message().startsWith('取消这笔待支付订单？'))return d.accept()
    if(who==='adult'&&d.type()==='confirm'&&d.message().includes('确认提交申诉'))return d.accept()
    errors.push('unexpected dialog')
    return d.dismiss()
  })
  await p.goto(entry)
  await btn(p,'已有账号，登录').click()
  const origin=p.locator('dialog input[name=url]')
  async function setAddress(url){
    await origin.fill(url)
    await btn(p,'检查连接').click()
  }
  assert.equal(await p.evaluate(()=>location.protocol),'file:')
  if(tryInvalid){
    for(const bad of [service.replace('https:','http:'),service+'/api',service+'?q=1',service+'#here',service.replace('https://','https://demo@')]){
      await setAddress(bad)
      await p.locator('#sc-error').waitFor()
      assert.ok(await p.evaluate(()=>localStorage.getItem('server')===null))
    }
  }
  const prior=exchanges.length
  await setAddress(service)
  await p.locator('#sc-verified').waitFor()
  assert.equal(await p.locator('#sc-verified b').innerText(),service)
  assert.ok(await p.evaluate(()=>!localStorage.server&&!document.querySelector('[name=password]')))
  const probeRequests=exchanges.slice(prior).filter(r=>r.verb==='POST'&&!r.authHeader)
  assert.equal(probeRequests.length,1)
  assert.ok(!probeRequests[0].cookie&&!probeRequests[0].referrer)
  await btn(p,'使用此地址').click()
  assert.equal(await p.evaluate(()=>localStorage.getItem('server')),service)
  const {login,password}=school.credentials(who)
  const form=p.locator('dialog form').filter({has:p.locator('input[name=login]')})
  await form.locator('[name=login]').fill(login)
  await form.locator('[name=password]').fill(password)
  await btn(form,'登录').click()
  await p.waitForFunction(([name,s])=>account?.login===name&&account.service===s&&!authenticating,[login,service])
  return p
}
try{
  if(!source){
    const entries=execFileSync('/usr/bin/unzip',['-Z1',apk,'assets/*'],{encoding:'utf8'}).trim().split('\n')
    assert.equal(entries.length,meta.learnerAssets)
    assert.ok(entries.every(f=>/^assets\/[A-Za-z_0-9.-]+$/.test(f)&&!f.endsWith('/..')&&!f.endsWith('/.')))
    execFileSync('/usr/bin/unzip',['-q',apk,'assets/*','-d',temp])
  }
  const entry=pathToFileURL(source?resolve(folder,'../assets/index.html'):join(temp,'assets/index.html')).href
  const {pin,cert,key}=tls()
  school=await startSchool()
  const upstream=new URL(school.origin)
  assert.equal(upstream.hostname,'127.0.0.1')
  relay=createServer({cert,key},(req,res)=>{
    if(req.url!=='/api'||!['POST','OPTIONS'].includes(req.method)||req.headers.origin!=='null'){
      errors.push('unexpected relay request')
      res.writeHead(400);res.end()
      return
    }
    const remote=forward(new URL('/api',upstream),{method:req.method,
      headers:{...req.headers,host:upstream.host,connection:'close'}},resp=>{
      exchanges.push({verb:req.method,status:resp.statusCode,origin:resp.headers['access-control-allow-origin'],
        authHeader:!!req.headers.authorization,referrer:!!req.headers.referer,cookie:!!req.headers.cookie,
        headers:resp.headers['access-control-allow-headers'],authenticated:/^Bearer .+/.test(req.headers.authorization||'')})
      res.writeHead(resp.statusCode,resp.headers)
      resp.pipe(res)
    })
    remote.on('error',()=>{errors.push('relay');res.destroy()})
    req.pipe(remote)
  })
  relay.listen(0,'127.0.0.1')
  await once(relay,'listening')
  const service='https://127.0.0.1:'+relay.address().port
  strict=await chromium.launch({...launch,args:networkArgs})
  const probe=await strict.newPage()
  await assert.rejects(probe.goto(service+'/api',{timeout:6600}),e=>/ERR_CERT_AUTHORITY_INVALID/.test(e.message))
  assert.equal(exchanges.length,0)
  await strict.close()
  strict=null
  // Only this fresh test browser accepts the single temporary test public key.
  browser=await chromium.launch({...launch,args:[...networkArgs,'--ignore-certificate-errors-spki-list='+pin]})
  const a=await visit(browser,entry,'yu',service,true)
  await a.waitForFunction(()=>workCount()===2)
  const b=await visit(browser,entry,'yu',service)
  await b.waitForFunction(()=>workCount()===2)
  assert.ok(exchanges.some(x=>x.verb==='OPTIONS'&&x.status===204&&/Authorization/i.test(x.headers)))
  assert.ok(exchanges.some(x=>x.authenticated&&x.verb==='POST'&&x.status===200))
  console.log('PASS '+(source?'source':'signed learner payload')+' over loopback HTTPS, strict trust rejection, malformed service origins rejected, file origin preflight and two clean sign-ins')
  await btn(a,'去做作业').click()
  await a.locator('select[name=answer]').first().selectOption({index:1})
  await btn(a,'提交作业').click()
  await a.getByText(/正确答案 · /).first().waitFor()
  const {gid}=school,child=school.id('yu')
  const [work]=(await school.call('yu','mySubmissions',{page:0})).items
  const wid=work.id
  const workshop=await visit(browser,entry,'teacher',service)
  await workshop.locator('button.role-hub').click()
  await btn(workshop,'灯塔一班').click()
  await btn(workshop,'作业讲评').click()
  await workshop.locator('.tr-listitem [data-wid="'+wid+'"]').click()
  await workshop.locator('.tr-chart').waitFor()
  const distribution=await workshop.locator('.tr-chart progress').evaluateAll(xs=>xs.map(x=>x.value))
  assert.equal(distribution.reduce((sum,n)=>sum+n,0),2)
  assert.doesNotMatch(await workshop.locator('.tr').innerText(),/xiaoyu|zimu|lin_teacher/)
  await btn(workshop,'进入匿名投屏').click()
  await btn(workshop,'揭晓答案').click()
  await workshop.locator('.tr-why').waitFor()
  assert.doesNotMatch(await workshop.locator('dialog').innerText(),/xiaoyu|zimu|林老师|灯塔一班|首答|名单|已交/)
  await btn(workshop,'结束投屏').click()
  await btn(workshop,'已停止共享，返回讲评').click()
  await btn(workshop,'预览名单和新题').click()
  await workshop.locator('.tr-roster').waitFor()
  assert.match(await workshop.locator('.tr-roster').innerText(),/xiaoyu/)
  assert.equal((await school.call('teacher','teachingDetail',{gid,wid})).items[0].followups.length,0)
  await workshop.context().close()
  console.log('PASS '+(source?'source':'APK')+' teacher distribution over HTTPS, classroom board, private return and read-only follow-up preview')
  const group=await school.call('teacher','reviewClasswork',{gid,wid})
  const {id,attempt,revision}=group.students.find(s=>s.id===child)
  await school.call('teacher','sendClassFeedback',{gid,wid,targets:[{id,attempt,revision}],code:'subject'})
  await b.reload()
  await b.waitForFunction(()=>workCount()===1&&feedbackCount()===1)
  await btn(b,'看反馈').click()
  await b.locator('#cw-inbox').getByText(/句子在说谁/).waitFor()
  await btn(b,'我读过了').click()
  await b.waitForFunction(()=>feedbackCount()===0)
  assert.equal((await school.call('yu','workInbox')).unread,0)
  assert.equal((await school.call('yu2','myClassFeedback')).items.length,0)
  console.log('PASS '+(source?'source':'APK')+' classroom submission, teacher feedback, another browser read and acknowledged the note, sibling stayed separate')
  await b.keyboard.press('Escape')
  await b.context().setOffline(true)
  await b.waitForFunction(()=>!navigator.onLine)
  const priorPlan=(await school.call('yu','me')).state.body
  const old=priorPlan.count
  const count=old===4?3:4
  await btn(b,'调整计划').click()
  await b.locator('#count').selectOption(String(count))
  await b.locator('.de-pick summary').click()
  await b.locator('[data-de-clear]').click()
  for(const id of [145,100])await b.locator('.de-choices input[value="'+id+'"]').check()
  await b.locator('.de-pick summary').click()
  await btn(b,'保存计划').click()
  await b.waitForFunction(n=>u.count===n&&!dlg.open,count)
  assert.deepEqual(await b.evaluate(()=>desk().plan),[145,100])
  assert.deepEqual((await school.call('yu','me')).state.body.plan,priorPlan.plan)
  assert.equal((await school.call('yu','me')).state.body.count,old)
  // First device authors a private set without network access. An error is
  // recorded against its prompt, then corrected by the same user elsewhere.
  await btn(b,'全部课程').click()
  await b.locator('#search').fill('一般现在时')
  await b.locator('[data-rate="0"]').click()
  await b.locator('[data-mark="1"]').click()
  await btn(b,'＋ 自定义语法').click()
  await b.locator('#editor [data-do="example"]').click()
  await b.locator('#editor [data-field="0"]').fill('本机私有四题')
  await b.locator('#editor [type=submit]').click()
  await b.waitForFunction(()=>u.custom.some(x=>x.v[0]==='本机私有四题'))
  const personal=await b.evaluate(()=>u.custom.find(x=>x.v[0]==='本机私有四题').id)
  await b.locator('[onclick="learn('+personal+')"]').click()
  await b.locator('.set-entry button').click()
  assert.equal(await b.locator('.set-study .set-item').count(),4)
  await b.locator('.set-study .set-item').first().click()
  await b.locator('[onclick="SetPractice.choose(6)"]').click()
  await b.waitForFunction(id=>u.errors[id]&&dlg.textContent.includes('你选了 Me'),personal)
  await b.evaluate(()=>go(0))
  const offline=(await school.call('yu','me')).state.body
  assert(!offline.custom.some(x=>x.id===personal)&&!offline.confidence?.[0])
  await b.context().setOffline(false)
  await b.waitForFunction(n=>navigator.onLine&&record().base?.body?.count===n&&!record().pending,count)
  assert.equal((await school.call('yu','me')).state.body.count,count)
  await a.reload()
  await a.waitForFunction(n=>u.count===n&&workCount()===1&&feedbackCount()===0,count)
  assert.deepEqual((await school.call('yu','me')).state.body.plan,[145,100])
  assert.deepEqual(await a.evaluate(()=>desk().plan),[145,100])
  console.log('PASS '+(source?'source':'APK')+' manual daily order survives closing the picker, offline editing and a second signed-in device')
  await a.waitForFunction(id=>u.confidence?.[0]?.[0]===1&&!!u.errors[id]&&u.custom.some(x=>x.id===id&&x.questions?.length===3),personal)
  const classView=JSON.stringify(await school.call('teacher','class',{gid}))
  assert(!classView.includes('本机私有四题')&&!classView.includes('"confidence"'))
  await a.evaluate(()=>mistakeBook())
  await btn(a,'重做这道题').click()
  await a.locator('[onclick="SetPractice.choose(5)"]').click()
  await a.waitForFunction(id=>!u.errors[id]&&!record().base.body.errors[id]&&!record().pending,personal)
  await b.reload()
  await b.waitForFunction(id=>u?.custom?.some(x=>x.id===id)&&!u.errors[id]&&u.confidence?.[0]?.[0]===1,personal)
  await b.evaluate(()=>go(0))
  assert.equal(await b.evaluate(id=>u.done[id]===today(),personal),true)
  console.log('PASS '+(source?'source':'APK')+' private offline set and self-rating, exact correction on another session, no disclosure to teacher')
  // The answer belongs to the personal learning history. A timestamp is a
  // device preference and must not follow the learner to another browser.
  await b.context().setOffline(true)
  await b.waitForFunction(()=>!navigator.onLine)
  await b.evaluate(()=>{go(1);learn(100)})
  await b.locator('.lesson-movie summary').click()
  await b.waitForFunction(()=>document.querySelector('.lesson-movie video').readyState>=1)
  await b.locator('.film-jumps [data-step="2"]').click()
  await b.waitForFunction(()=>document.querySelector('.lesson-movie video').currentTime>lessonChapters[100][2])
  await b.evaluate(()=>document.querySelector('.lesson-movie video').currentTime=lessonChapters[100][3]-2)
  await btn(b.locator('.movie-quiz'),'Us').click()
  await btn(b.locator('.movie-quiz'),'We').click()
  await btn(b.locator('.movie-quiz'),'慢听').click()
  await b.waitForFunction(()=>document.querySelector('.movie-quiz audio')?.currentTime>.04)
  await b.evaluate(()=>{pauseIslandMedia();go(0)})
  const saved=await b.evaluate(()=>read(storageKey()+'|video-position|100'))
  assert(saved?.[0]?.length===16&&saved[1]>16)
  const dataBefore=(await school.call('yu','me')).state.body
  assert.equal(Object.values(dataBefore.history||{}).filter(x=>x.source==='video'&&x.topic===100).length,0)
  await b.context().setOffline(false)
  await b.waitForFunction(()=>navigator.onLine&&record().base?.body?.errors?.[100]&&!record().pending)
  const data=(await school.call('yu','me')).state.body
  assert.deepEqual(Object.values(data.history).filter(x=>x.source==='video'&&x.topic===100).map(x=>[x.correct,x.qid]),[[false,'c0']])
  for(const raw of [JSON.stringify(data),JSON.stringify(await school.call('teacher','class',{gid}))]){
    assert(!raw.includes('video-position')&&!raw.includes(saved[0]))
  }
  await a.reload()
  await a.waitForFunction(()=>u?.errors?.[100]&&account?.login==='xiaoyu')
  await a.evaluate(()=>{go(1);learn(100)})
  assert.equal(await a.locator('.film-resume').count(),0)
  await a.evaluate(()=>mistakeBook())
  await a.locator('dialog .film-reply[data-answer="100"] .soft').click()
  await a.waitForFunction(()=>document.querySelector('dialog .film-reply audio')?.currentTime>.03)
  await a.evaluate(()=>{closeBox();go(0)})
  await b.reload()
  await b.waitForFunction(()=>u?.errors?.[100]&&account?.login==='xiaoyu')
  await b.evaluate(()=>{go(1);learn(100)})
  assert.equal(+(await b.locator('.film-resume').getAttribute('data-resume')),saved[1])
  await b.evaluate(()=>go(0))
  console.log('PASS '+(source?'source':'APK')+' offline film mistake synced once, answer heard on second device, local resume absent from synced profile and classroom')
  // The in-progress check is kept in this WebView's own account namespace.
  const beforeStart=(await school.call('yu','me')).state.body
  await b.context().setOffline(true)
  const pathName=await b.evaluate(()=>{placementIntro();return studyPath()})
  await b.locator('#start-body [data-start=begin]').click()
  await b.locator('#start-body [data-start=pick][data-index="0"]').click()
  await b.locator('#start-body [name=st-unsure]').check()
  await b.locator('#start-body [data-start=next]').click()
  await b.evaluate(()=>{closeBox();placementIntro()})
  await b.locator('#start-body [data-start=resume]').click()
  assert.deepEqual((await school.call('yu','me')).state.body.starts,beforeStart.starts)
  for(let i=0;i<7;i++)await b.locator('#start-body [data-start=skip]').click()
  await b.locator('#start-body[data-screen=result]').waitFor()
  await b.locator('#start-body [data-start=answers]').click()
  assert.equal(await b.locator('details[data-line] mark').count(),8)
  assert.equal(await b.evaluate(()=>read(storageKey()+'|start-'+studyPath())),null)
  await b.evaluate(()=>go(0))
  await b.context().setOffline(false)
  await b.waitForFunction(()=>record().base?.body?.starts?.[studyPath()]?.at(-1)?.picks==='3-------'&&!record().pending)
  const afterStart=(await school.call('yu','me')).state.body
  for(const field of ['errors','history','review','plan','exams','days','coins','done','marks','attempts','right','count','lang','age'])
    assert.deepEqual(afterStart[field],beforeStart[field],field)
  const receipt=afterStart.starts[pathName].at(-1)
  assert.equal(receipt.picks,'3-------')
  assert.deepEqual(Object.keys(receipt).sort(),['at','day','form','key','picks','v'])
  await a.reload()
  await a.waitForFunction(key=>u?.starts?.[studyPath()]?.at(-1)?.key===key,receipt.key)
  await a.evaluate(()=>placementIntro())
  await a.locator('#start-body [data-start=history]').click()
  await a.locator('#start-body [data-start=show]').first().click()
  assert.deepEqual(await a.locator('.st-stats b').allTextContents(),['0','1','0','7'])
  await a.locator('#start-body [data-start=relay-begin]').click()
  await a.locator('.st-radio [data-rate="0.78"]').click()
  await a.waitForFunction(()=>document.querySelector('.st-radio audio')?.currentTime>.03)
  await a.locator('#start-body [data-start=relay-show]').click()
  assert.ok(await a.locator('.st-puzzle .st-example mark').innerText())
  await a.evaluate(()=>pauseIslandMedia())
  assert.equal(await a.locator('.st-radio audio').evaluate(x=>x.paused&&!x.hasAttribute('src')),true)
  await a.evaluate(()=>go(0))
  const first=await b.evaluate(()=>{
    learn(100);quiz(100)
    const point=LessonResume.readPoint()
    return [point?.id,point?.item?.q,point?.order]
  })
  assert.equal(first[0],100)
  await b.reload()
  await b.waitForFunction(()=>!!account&&!!u&&LessonResume.readPoint()?.id===100)
  await b.evaluate(()=>{const r=LessonResume.readPoint();LessonResume.open(r.id,r.ref)})
  assert.deepEqual(await b.evaluate(()=>[asked.id,asked.q,LessonResume.readPoint().order]),first)
  await b.evaluate(()=>go(0))
  assert.equal(await a.evaluate(()=>LessonResume.readPoint()),null)
  assert.deepEqual((await school.call('yu','me')).state.body,afterStart)
  console.log('PASS '+(source?'source':'APK')+' second HTTPS session replays placement speech, first resumes original question, no local bookmark or rehearsal data synced')
  await b.evaluate(()=>{startPlacement();document.querySelector('[data-start=skip]').click();go(0)})
  assert.equal(await b.evaluate(()=>read(storageKey()+'|start-'+studyPath()).picks),'-')
  console.log('PASS '+(source?'source':'APK')+' offline route check, local resume, private answer review on another HTTPS session, unchanged course ledger')
  await b.locator('#bar .avatar').click()
  await btn(b,'云端中心').click()
  await btn(b,'退出账号').click()
  await b.waitForFunction(()=>!localStorage.ticket&&!localStorage.identity&&!Object.keys(localStorage).some(k=>k.startsWith('island|')))
  await a.reload()
  await a.waitForFunction(()=>account?.login==='xiaoyu'&&workCount()===1)
  const membership=async p=>{
    await p.evaluate(()=>go(0))
    await p.locator('#bar .avatar').click()
    await btn(p,'云端中心').click()
    await btn(p,'会员与订单').click()
    await p.locator('.bill-pass').waitFor()
  }
  await membership(a)
  assert.match(await a.innerText('.bill-pass'),/家庭共享/)
  assert.equal(await a.locator('.bill-offer').count(),0)
  const parent=await visit(browser,entry,'home',service)
  const other=await visit(browser,entry,'home',service)
  const before=await school.call('finance','reconcileOrders',{page:0})
  await membership(parent)
  await parent.locator('.bill-offer').filter({hasText:'365 天'}).click()
  assert.match(await parent.innerText('.bill-total'),/268\.00/)
  await btn(parent,'确认生成订单').click()
  await parent.locator('.bill-total .state-pending').waitFor()
  const checkoutId=await parent.innerText('.bill-ref code')
  await membership(other)
  await other.locator('.bill-offer').filter({hasText:'查看原单'}).click()
  await other.locator('.bill-total .state-pending').waitFor()
  assert.equal(await other.innerText('.bill-ref code'),checkoutId)
  await btn(other,'取消订单').click()
  await other.locator('.bill-total .state-cancelled').waitFor()
  await btn(parent,'刷新订单').click()
  await parent.locator('.bill-total .state-cancelled').waitFor()
  assert.equal(await parent.locator('[data-bill=pay]').count(),0)
  const after=await school.call('finance','reconcileOrders',{page:0})
  assert.equal(after.net,before.net)
  assert.equal(after.mismatch,0)
  assert.equal((await school.call('yu','me')).rights.family,true)
  console.log('PASS '+(source?'source':'APK')+' child shares rights without checkout, 365-day family quote, two parent sessions cancel same order, ledger unchanged')
  // Use the frontend in the learner package with independently logged-in
  // contexts. No browser storage or shared client state links the two views.
  await parent.evaluate(()=>relations())
  await parent.locator('button[onclick="QuietHours.family('+school.id('yu')+')"]').click()
  const qh=async k=>parent.locator('.qh [data-quiet='+k+']').first().click()
  await qh('add')
  await parent.locator('.qh input[name=allday]').check()
  await qh('apply')
  await qh('preview')
  await parent.locator('.qh-warn').filter({hasText:'整周暂停'}).waitFor()
  await qh('save')
  await parent.locator('.qh-ok').waitFor()
  await a.evaluate(()=>relations())
  await btn(a,'我的休息时段').click()
  await a.locator('.qh-today').waitFor()
  assert.equal(await a.locator('.qh-asleep').count(),3)
  assert.equal(await a.locator('[data-quiet=edit]').count(),0)
  assert.equal((await school.call('yu2','myQuietHours')).spans.mic.length,0)
  await a.evaluate(()=>tutorForm('speech'))
  await a.locator('.qh h3').filter({hasText:'AI 学伴休息中'}).waitFor()
  await qh('remove');await qh('preview');await qh('save')
  await parent.locator('.qh-ok').waitFor()
  await a.locator('[data-quiet=hours]').click()
  await a.locator('.qh-today').waitFor()
  assert.equal(await a.locator('.qh-asleep').count(),0)
  console.log('PASS '+(source?'source':'APK')+' HTTPS family quiet hours, separate learner view, sibling isolation and withdrawal')
  // Stop an in-flight synthetic capture when its periodic grant check cannot
  // reach the local service. Do not request permission from the real device.
  const recording=async allow=>{
    const target=school.id('yu')
    const {consentVersion}=(await school.call('home','relations')).children.find(x=>x.id===target)
    await school.call('home','familyRecording',{target,consentVersion,allow})
  }
  await recording(true)
  await a.evaluate(()=>{
    window.captureEvents=[]
    window.IslandShadow={begin:k=>{captureEvents.push('start');shadowEvent(k,'recording')},discard:k=>captureEvents.push('deleted')}
    shadowLesson(0)
  })
  await btn(a,'开始录音').click()
  await a.locator('#shadow-seconds').waitFor()
  await a.context().setOffline(true)
  try{
    await a.locator('#shadow-status').filter({hasText:'无法核对语音权限'}).waitFor({timeout:11500})
    assert.deepEqual(await a.evaluate(()=>captureEvents),['start','deleted'])
    assert.ok(await a.evaluate(()=>!shadowTake.token&&!shadowTake.levels&&!shadowTake.stream&&!shadowTake.buffer))
    await btn(a,'开始录音').click()
    await a.locator('#shadow-status').filter({hasText:'暂时无法核对家长许可'}).waitFor()
    assert.equal(await a.evaluate(()=>captureEvents.filter(e=>e==='start').length),1)
  }finally{await a.context().setOffline(false)}
  await recording(false)
  await btn(a,'开始录音').click()
  await a.locator('#shadow-status').filter({hasText:'需要所有已绑定家长同意'}).waitFor()
  assert.equal(await a.evaluate(()=>captureEvents.filter(e=>e==='start').length),1)
  await a.evaluate(()=>{closeBox();delete window.IslandShadow;delete window.captureEvents})
  console.log('PASS '+(source?'source':'APK')+' offline revocation check erased a simulated take, no restart offline or after guardian withdrawal')
  // Two isolated learner WebViews simulated in Chromium use the files from
  // the signed APK. Only synthetic staff access the loopback service directly.
  const actor=school.id('adult')
  const initialRights=(await school.call('adult','me')).rights
  await school.call('peer','report',{target:actor,reason:'演示中发生多次断线，请协助检查。'})
  const inbox=await school.call('reviewer','reviewQueue',{status:'open'})
  const report=inbox.items.find(x=>x.target===actor)
  const action=await school.call('reviewer','moderate',{target:report.id,decision:'confirmed',measure:'limit',
    category:'fairness',hours:2,note:'运营端的内部示例说明',revision:inbox.policy.revision})
  const owner=await visit(browser,entry,'adult',service),otherDevice=await visit(browser,entry,'adult',service)
  for(const page of [owner,otherDevice]){
    if(await page.locator('dialog[open]').count())await page.locator('dialog>.head>button').first().click()
    await page.locator('main .safe-link').filter({hasText:'1 条未读'}).click()
    await page.locator('.safe-ticket').filter({hasText:'对局公平'}).click()
    await page.getByText('暂停社交 2 小时',{exact:true}).waitFor()
    assert(!/运营端的内部|演示中发生|qiao_wind/.test(await page.locator('.safety').innerText()))
  }
  await btn(owner,'申请复核').click()
  await owner.locator('select[name=reason]').selectOption('device')
  await owner.locator('textarea[name=detail]').fill('设备在题目切换时重新连接。')
  await btn(owner,'提交申诉').click()
  await btn(owner,'刷新复核进度').waitFor()
  const pending=(await school.call('admin','appealQueue',{status:'open'})).items.find(x=>x.aid===action.action)
  assert(pending)
  assert.equal((await school.call('reviewer','appealQueue',{status:'open'})).available,0)
  await school.call('admin','resolveAppeal',{id:pending.id,decision:'lift',answer:'reconsidered',note:'内部材料确认完毕。'})
  // Reading the old screen must not silence a decision delivered meanwhile.
  await btn(otherDevice,'标为已读').click()
  await otherDevice.getByText(/刚刚收到复核结果/).waitFor()
  assert.equal((await school.call('adult','me')).safety.unseen,1)
  await btn(otherDevice,'我已阅读结果').click()
  await otherDevice.getByText('已标为已读').waitFor()
  await btn(owner,'刷新复核进度').click()
  await owner.getByText('复核结果 · 撤销处理').waitFor()
  assert.equal(await btn(owner,'我已阅读结果').count(),0)
  const updated=await school.call('adult','me')
  assert.equal(updated.safety.unseen,0)
  assert.equal(updated.safety.until,0)
  assert.deepEqual(updated.rights,initialRights)
  assert(!JSON.stringify(await school.call('peer','myReports')).includes('设备在题目切换时重新连接'))
  assert(!/内部材料|运营端的内部|qiao_wind/.test(await owner.locator('.safety').innerText()))
  console.log('PASS '+(source?'source':'APK')+' two HTTPS learner sessions, private appeal, stale acknowledgement preserves unread, cross-device resolution and retained rights')
  assert.ok(exchanges.every(x=>x.origin==='null'))
  assert.deepEqual([...origins],[service])
  assert.deepEqual(errors,[])
  console.log('PASS '+(source?'source':'APK')+' offline plan change reconnected and synced, single-device sign-out removed its records and left second device signed in, loopback only')
}finally{
  try{
    await Promise.allSettled([browser?.close(),strict?.close()])
    if(relay?.listening){relay.closeAllConnections();await new Promise(resolve=>relay.close(resolve))}
    if(school)await school.close()
  }finally{rmSync(temp,{recursive:true,force:true,maxRetries:2})}
}
assert.ok(!existsSync(temp))
console.log('PASS temporary TLS key, classroom, browser profiles and extracted APK removed, no system trust change')
