// Local-only end-to-end commerce test. No merchant, SDK, model, or user data.
// The isolated child receives a controllable clock via Node's test preload.
// There is no HTTP route or production environment flag for changing the clock.
import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync,copyFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {prepareRollback,schemaVersion} from './schema-upgrade.mjs'
import {checkSnapshot,snapshot} from './snapshot.mjs'
import {localProvider,sandboxProvider} from './payments.mjs'
import {startsPayment} from './billing.mjs'
const day=86400000
const dir=mkdtempSync(join(tmpdir(),'luming-plans-'))
const live=join(dir,'island.db'),password=randomBytes(24).toString('hex')
let worker,root,at=Date.UTC(2026,11,25,15,58)
async function start(){
  const preload='let clock='+at+';Date.now=()=>clock;process.on("message",v=>{if(Number.isSafeInteger(v)){clock=v;process.send({clock})}})'
  worker=fork(resolve('server.mjs'),[],{
    env:{HOST:'127.0.0.1',PORT:'0',DATA:dir,ADMIN_PASSWORD:password,TEST_PAY:'1'},
    execArgv:['--import=data:text/javascript;base64,'+Buffer.from(preload).toString('base64')]
  })
  const [s]=await Promise.race([once(worker,'message'),once(worker,'exit').then(()=>{throw Error('Local fixture startup failed')})])
  assert(Number.isInteger(s.port)&&s.port>0)
  root='http://127.0.0.1:'+s.port
}
async function setTime(t){
  at=t
  const seen=once(worker,'message')
  worker.send(t)
  assert.equal((await seen)[0].clock,t)
}
async function stop(){
  if(!worker||worker.exitCode!==null||worker.signalCode)return
  const exit=once(worker,'exit')
  worker.kill()
  await exit
}
async function api(who,op,p={},status=200){
  const res=await fetch(root+'/api',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(who?.token||'')},body:JSON.stringify({...p,op})})
  const body=await res.json()
  if(status!==null)assert.equal(res.status,status,op+' '+(body.error||res.status))
  return status===null?{status:res.status,body}:body
}
const login=name=>api(null,'login',{login:name,password})
async function adapter(){
  const local=localProvider(),o={id:'1'.repeat(48),sku:'personal',cents:1900,days:30}
  const receipt=local.issue(o,'pay')
  assert.equal(local.confirm(o,'pay',receipt),'local-'+o.id)
  assert.throws(()=>local.confirm({...o,cents:1901},'pay',receipt))
  assert.throws(()=>local.confirm(o,'refund',receipt))
  assert.throws(()=>local.confirm(o,'pay',{...receipt,body:receipt.body+' '}))
  // Exercise the existing channel interface solely with a supplied in-memory response.
  const methods=[]
  const ref='1245789901234567890'
  const sdk={exec:async(method,p,opts)=>{
    methods.push(method)
    assert.equal(opts.validateSign,true)
    assert.equal(p.bizContent.outTradeNo,o.id)
    return {code:'10000',tradeNo:ref,outTradeNo:o.id,totalAmount:'19.00',tradeStatus:'TRADE_SUCCESS'}
  }}
  const remote=sandboxProvider({},sdk)
  assert.equal(startsPayment('local','pay'),true)
  assert.equal(startsPayment('sandbox','pay'),false)
  assert.equal(startsPayment('sandbox','checkout'),true)
  assert.equal(startsPayment('local','refund'),false)
  assert.equal((await remote.transact(o,'pay')).reference,ref)
  assert.deepEqual(methods,['alipay.trade.query'])
  console.log('PASS signed local receipt binding, paused-sales operation split and in-memory query only')
}
async function main(){
  await adapter()
  await start()
  const admin=await login('admin')
  const create=async(name,role='student',minor=false)=>{
    const data=await api(null,'register',{login:name,password,accept:true,role:role==='parent'?'parent':'student',minor})
    if(['student','parent'].includes(role))return data
    await api(admin,'access',{target:data.user.id,active:true,role})
    return login(name)
  }
  const a=await create('buyer_a'),b=await login('buyer_a'),other=await create('buyer_b')
  const kid=await create('younger','student',true),parent=await create('guardian','parent')
  const finance=await create('money_clerk','finance'),ops=await create('moderator','ops')
  const list=(user,p={})=>api(user,'billing',p)
  const item=(user,oid,p={})=>api(user,'orderDetail',{oid,...p})
  const fresh=async(user,offer=0,sku='personal')=>{
    const view=await list(user)
    const x=view.offers.find(v=>v.sku===sku&&v.offer===offer)
    assert(x)
    return {sku,offer,revision:x.revision,quote:x.quote,refundRevision:view.refund.revision}
  }
  const book=(user,p={})=>api(user,'paymentBook',p)
  const buy=(user,plan,key,status=200)=>api(user,'order',{...plan,key},status)
  const pay=(user,oid,status=200)=>api(user,'pay',{oid},status)
  const cancel=(user,oid,status=200)=>api(user,'cancelOrder',{oid},status)
  const ready={sku:'personal',days:90,cents:4200,revision:0,enabled:true}
  assert.equal((await list(a)).offers.length,0)
  await api(admin,'configureSales',{enabled:true,revision:0})
  for(const user of [a,kid,ops,finance]){
    await api(user,'configurePeriod',ready,403)
    await api(user,'checkoutPolicy',{minutes:30,reminder:5,revision:0},403)
    await api(user,'salesSettings',{},403)
  }
  for(const user of [a,kid,ops])await api(user,'paymentBook',{},403)
  assert.equal((await list(kid)).offers.length,0)
  await buy(kid,{sku:'personal'},'no-purchase',403)
  await buy(a,{sku:'family'},'wrong-account',403)
  for(const change of [{days:0},{days:367},{days:1.1},{sku:'school'},{cents:0},{cents:99.5},{cents:1000001},{enabled:1}])
    await api(admin,'configurePeriod',{...ready,...change},400)
  await api(admin,'configurePeriod',{...ready,days:30},409)
  await api(admin,'configurePeriod',ready)
  await api(admin,'configurePeriod',ready,409)
  await api(admin,'configurePlan',{...ready,revision:0},409)
  await api(admin,'configurePeriod',{...ready,sku:'family',days:365,cents:26800})
  await api(admin,'checkoutPolicy',{minutes:4,reminder:7,revision:0},400)
  await api(admin,'checkoutPolicy',{minutes:30,reminder:31,revision:0},400)
  const stale=await fresh(a)
  await api(admin,'checkoutPolicy',{minutes:5,reminder:3,revision:0})
  await api(admin,'checkoutPolicy',{minutes:20,reminder:7,revision:0},409)
  await buy(a,stale,'stale-settings',409)
  assert.deepEqual((await list(a)).offers.map(x=>x.days),[30,90])
  assert.deepEqual((await list(parent)).offers.map(x=>x.days),[30,90,30,365])
  console.log('PASS multiple payment periods, family and minor boundary, admin-only conditions, stale quotes and duplicate periods rejected')
  const quote=await fresh(a,90)
  await buy(other,quote,'alien',409)
  await buy(a,{...quote,quote:''},'bad-quote',409)
  const pair=await Promise.all([
    buy(a,{...quote,days:180,cents:1,uid:other.user.id},'desktop'),
    buy(b,quote,'mobile')
  ])
  const id=pair[0].id
  assert.equal(id,pair[1].id)
  assert.deepEqual(pair.map(x=>x.reused).sort(),[false,true])
  assert.equal(pair[0].due,at+300000)
  assert.equal(pair[0].cents,4200)
  assert.equal(pair[0].days,90)
  assert.equal((await list(a)).stats.waiting,1)
  assert.equal((await list(other)).count,0)
  await api(other,'orderDetail',{oid:id},403)
  await api(ops,'orderDetail',{oid:id,staff:true},403)
  await cancel(other,id,403)
  await pay(other,id,403)
  await buy(a,{sku:'personal'},'mobile',409)
  await api(admin,'configurePeriod',{...ready,cents:4600,revision:1})
  await api(admin,'checkoutPolicy',{minutes:15,reminder:3,revision:1})
  assert.equal((await item(b,id)).item.cents,4200)
  const changed=(await list(b)).offers.find(o=>o.offer===90&&o.sku==='personal')
  assert.equal(changed.cents,4600)
  assert.equal(changed.existing,id)
  assert.deepEqual(changed.locked,{days:90,cents:4200})
  await buy(a,await fresh(a,90),'price-changed',409)
  await setTime(pair[0].due-1)
  assert.equal((await item(a,id)).item.status,'pending')
  await stop()
  at++
  await start()
  await pay(a,id,409)
  const expired=await item(b,id)
  assert.deepEqual([expired.item.status,expired.item.closed,expired.ledger.length],['expired',at,0])
  for(const key of ['mobile','desktop'])assert.equal((await buy(a,quote,key)).status,'expired')
  assert.equal((await cancel(a,id)).status,'expired')
  assert.equal((await list(a)).rights.personal,false)
  console.log('PASS concurrent purchases converged on one frozen order, replay after restart, exact deadline, late payment declined without entries')
  const next=await fresh(a,90)
  const c=await buy(a,next,'cancelled')
  assert.equal(c.cents,4600)
  assert.equal(c.due,at+15*60000)
  await api(admin,'configureSales',{enabled:false,revision:1})
  await pay(b,c.id,409)
  assert.deepEqual((await list(a)).offers,[])
  assert.equal((await cancel(a,c.id)).status,'cancelled')
  assert.equal((await cancel(b,c.id)).status,'cancelled')
  assert.equal((await item(a,c.id)).ledger.length,0)
  await api(admin,'configureSales',{enabled:true,revision:2})
  await pay(a,c.id,409)
  await buy(a,next,'stale-purchase',409)
  const base=await fresh(a)
  const paid=await buy(a,base,'pay-one')
  const statuses=await Promise.all([pay(a,paid.id),pay(b,paid.id)])
  assert(statuses.every(r=>r.status==='paid'))
  await cancel(a,paid.id,409)
  assert.equal((await item(b,paid.id)).ledger.length,1)
  assert.equal((await list(a)).purchases.personal,at+30*day)
  await buy(a,base,'stale-after-payment',409)
  const follow=await buy(a,await fresh(a,90),'longer')
  await pay(a,follow.id)
  assert.equal((await list(b)).purchases.personal,at+120*day)
  await api(b,'refund',{oid:paid.id})
  assert.equal((await list(a)).purchases.personal,at+90*day)
  assert.deepEqual((await item(b,paid.id)).ledger.map(l=>l.cents),[1900,-1900])
  const simultaneous=await buy(other,await fresh(other),'either')
  const clash=await Promise.all([cancel(other,simultaneous.id,null),pay(other,simultaneous.id,null)])
  assert.deepEqual(clash.map(x=>x.status).sort(),[200,409])
  const settled=await item(other,simultaneous.id)
  assert.equal(settled.ledger.length,settled.item.status==='paid'?1:0)
  assert.equal((await list(other)).rights.personal,settled.item.status==='paid')
  console.log('PASS closed while paused, cancellation race, simultaneous payments, stale browser, manual renewal and refund arithmetic')
  await api(admin,'configureRefundPolicy',{required:true,revision:0})
  const family=await buy(parent,await fresh(parent,365,'family'),'house')
  await pay(parent,family.id)
  const request=await api(parent,'requestRefund',{oid:family.id,reason:'repeat',key:'repeat',previous:0})
  assert.equal((await list(parent,{filter:'refunding'})).count,1)
  assert.equal((await book(finance,{sku:'family'})).stats.reviewing,1)
  await api(finance,'decideRefund',{id:request.id,action:'approve'})
  const closed=await item(finance,family.id,{staff:true})
  assert.equal(closed.item.uid,parent.user.id)
  assert.equal(closed.item.refund.state,'completed')
  assert.equal(closed.requests[0].reason,'repeat')
  assert.equal((await list(parent)).rights.personal,false)
  assert.equal((await list(parent,{filter:'refunding'})).count,0)
  assert.equal((await item(parent,family.id)).item.uid,undefined)
  for(const f of ['request','reference','client_key','token','login','reviewer','password'])
    assert(!JSON.stringify(closed).includes('"'+f+'":'),f)
  for(let i=0;i<23;i++){
    const x=await buy(a,await fresh(a),'page-'+i)
    await cancel(a,x.id)
  }
  const filtered=await list(b,{filter:'closed'})
  assert.equal(filtered.count,25)
  assert.equal(filtered.items.length,8)
  assert.equal((await list(b,{filter:'cancelled'})).count,24)
  assert.equal((await list(b,{filter:'closed',page:900})).page,3)
  const saved=new Set()
  for(let i=0;i<4;i++){
    const view=await list(b,{filter:'closed',page:i})
    for(const x of view.items){
      assert(!saved.has(x.id));saved.add(x.id)
      assert.equal(x.uid,undefined)
    }
  }
  assert.equal(saved.size,25)
  const lookup=await book(admin,{query:family.id.slice(-8),filter:'refunded'})
  assert.equal(lookup.items[0].id,family.id)
  assert((await book(finance,{page:1})).items.length>0)
  for(const malformed of [{filter:'test'},{page:-1},{page:'3'},{sku:'free'},{query:'%'},{query:'a'.repeat(65)}])
    await api(a,'billing',malformed,400)
  assert.equal((await api(finance,'reconcileOrders',{page:0})).mismatch,0)
  console.log('PASS private receipts, reviewed family refund, 25 closed orders across four pages, finance lookup, no ledger discrepancies')
  if(process.argv.includes('--browser')){
    const {billingUI}=await import('./billing-ui.mjs')
    await billingUI({root,api,admin,finance,password,login,create,at,setTime})
  }
  await stop()
  const restore=join(dir,'independent.db'),bad=join(dir,'changed.db')
  const review=await snapshot('restore',live,restore)
  assert.equal(review.verifiedTables,47)
  assert.equal(review.review.inconsistentOrders,0)
  const db=new DatabaseSync(restore)
  try{
    assert.equal(db.prepare('SELECT count(*) n FROM order_replays WHERE oid=?').get(id).n,2)
    assert.equal(db.prepare('SELECT count(*) n FROM audit WHERE op=? AND target=?').get('orderExpired',id).n,1)
    assert.equal(db.prepare('SELECT count(*) n FROM audit WHERE op=? AND target=?').get('cancelOrder',c.id).n,1)
    assert.equal(db.prepare('SELECT count(*) n FROM ledger WHERE oid=?').get(follow.id).n,1)
    assert.throws(()=>db.prepare('UPDATE order_checkout SET due=1 WHERE oid=?').run(id),/frozen/)
    assert.throws(()=>db.prepare('UPDATE order_checkout SET closed=1 WHERE oid=?').run(c.id),/already closed/)
    for(const v of [8,9]){
      assert.throws(()=>prepareRollback(db,v),/旧服务不能处理新版订单/)
      assert.equal(db.prepare('PRAGMA user_version').get().user_version,schemaVersion)
      assert.equal(db.isTransaction,false)
    }
    console.log('PASS legacy rollback refuses new order semantics before touching profiles or schema version')
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  }finally{db.close()}
  copyFileSync(restore,bad)
  const damaged=new DatabaseSync(bad)
  damaged.prepare('DELETE FROM order_checkout WHERE oid=?').run(id)
  damaged.close()
  assert.throws(()=>checkSnapshot(bad),/订单期限/)
  const rejected=join(dir,'refused.db')
  await assert.rejects(snapshot('restore',bad,rejected),/订单期限/)
  assert.equal(existsSync(rejected),false)
  console.log('PASS 47-table recovery comparison, immutable terms, durable request keys, only one closure event and corrupt metadata refused')
}
try{await main()}
finally{await stop();rmSync(dir,{recursive:true,force:true})}
