// Volume fixture. Never read, modify or import the developer's local database.
// Seed independent historical rows with SQL. All reads, expiry, reconciliation
// and cancellation run through the released HTTP service on loopback.
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
import {verifyCheckoutRows} from './schema-upgrade.mjs'
const main=fileURLToPath(new URL('./server.mjs',import.meta.url))
const dir=mkdtempSync(join(tmpdir(),'luming-order-volume-'))
const password=randomBytes(24).toString('hex'),data=join(dir,'island.db')
const step=3600000,n=500,rows=20
const oid=(owner,j)=>(owner*rows+j+1).toString(16).padStart(48,'0')
let worker,origin
async function start(){
  worker=fork(main,[],{execArgv:[],env:{DATA:dir,HOST:'127.0.0.1',PORT:'0',TEST_PAY:'1',ADMIN_PASSWORD:password}})
  const [{port}]=await Promise.race([once(worker,'message'),once(worker,'exit').then(()=>{throw Error('Volume service failed')})])
  assert.ok(port>0)
  origin='http://127.0.0.1:'+port
}
async function stop(){
  if(!worker||worker.exitCode!==null||worker.signalCode)return
  const closed=once(worker,'exit')
  worker.kill()
  await closed
}
async function call(actor,op,body={},code=200){
  const response=await fetch(origin+'/api',{method:'POST',signal:AbortSignal.timeout(20000),
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+(actor?.token||'')},
    body:JSON.stringify({op,...body})})
  assert.equal(response.status,code,op)
  return response.json()
}
function seed(users){
  const db=new DatabaseSync(data)
  try{
    db.exec('PRAGMA foreign_keys=ON;BEGIN IMMEDIATE')
    const user=db.prepare("INSERT INTO users(login,pass,role,active,minor,created) VALUES(?,NULL,'student',0,0,?)")
    const order=db.prepare("INSERT INTO orders VALUES(?,?,'personal',1900,?,?,?,?)")
    const terms=db.prepare('INSERT INTO order_terms VALUES(?,30,0)')
    const refund=db.prepare('INSERT INTO refund_terms VALUES(?,0,0)')
    const channel=db.prepare("INSERT INTO channels(oid,mode,reference) VALUES(?,'local',?)")
    const checkout=db.prepare('INSERT INTO order_checkout(oid,offer,policy,due,closed) VALUES(?,0,0,?,?)')
    const replay=db.prepare('INSERT INTO order_replays VALUES(?,?,?)')
    const ledger=db.prepare('INSERT INTO ledger(oid,kind,cents,at) VALUES(?,?,?,?)')
    const at=Date.now()-5000
    for(let i=0;i<n;i++){
      const uid=users[i]?.user.id??Number(user.run('inactive_'+i,at-24*step).lastInsertRowid)
      for(let j=0;j<rows;j++){
        const id=oid(i,j),request='purchase-'+j,created=at-(19-j)*step
        const status=j<15?'cancelled':j===15?'refunded':j===16?'paid':'pending'
        const received=['paid','refunded'].includes(status)
        order.run(id,uid,status,created,status==='paid'?created+1000+720*step:0,request)
        terms.run(id)
        refund.run(id)
        channel.run(id,received?'local-'+id:null)
        checkout.run(id,created+1800000,status==='cancelled'?created+1000:null)
        replay.run(uid,request,id)
        if(received)ledger.run(id,'pay',1900,created+1000)
        if(status==='refunded')ledger.run(id,'refund',-1900,created+2000)
      }
    }
    verifyCheckoutRows(db)
    assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined)
    db.exec('COMMIT')
  }finally{db.close()}
}
try{
  await start()
  const admin=await call(null,'login',{login:'admin',password})
  const users=[]
  for(const login of ['volume_a','volume_b'])users.push(await call(null,'register',{login,password,role:'student',minor:false,accept:true}))
  await stop()
  seed(users)
  await start()
  const [a,b]=users
  const t=performance.now()
  const [view,viewer]=await Promise.all([call(admin,'paymentBook'),call(a,'billing')])
  assert.equal(view.count,n*rows)
  assert.equal(view.items.length,20)
  assert.deepEqual(view.stats,{total:10000,waiting:500,paid:500,reviewing:0,returned:500,closed:8500})
  assert.equal(viewer.count,20)
  assert.equal(viewer.stats.waiting,1)
  assert.equal(viewer.rights.personal,true)
  const seen=new Set()
  // The first 500 orders have identical timestamps, straddling 25 pages.
  for(let page=0;page<25;page++){
    const result=await call(admin,'paymentBook',{page,filter:'pending'})
    assert.equal(result.count,500)
    for(const item of result.items){
      assert(!seen.has(item.id))
      seen.add(item.id)
    }
  }
  assert.equal(seen.size,500)
  assert.ok(Array.from({length:n},(_,i)=>oid(i,19)).every(x=>seen.has(x)))
  const last=await call(admin,'paymentBook',{page:900000})
  assert.equal(last.page,499)
  assert.equal(last.items.at(-1).id,oid(0,0))
  const suffix=oid(1,19).slice(-8)
  assert.equal((await call(a,'billing',{query:suffix})).count,0)
  assert.equal((await call(b,'billing',{query:suffix})).count,1)
  await call(a,'cancelOrder',{oid:oid(1,19)},403)
  const paid=await call(admin,'reconcileOrders',{page:0})
  assert.deepEqual([paid.mismatch,paid.count,paid.net],[0,10000,950000])
  console.log('PASS 10000 synthetic orders across 500 owners, 1000 due, 500 pending across 25 pages without gaps, tail page 499, isolated suffix lookup')
  const due=await call(a,'orderDetail',{oid:oid(0,17)})
  assert.equal(due.item.status,'expired')
  assert.equal(due.item.closed,due.item.due)
  for(const result of await Promise.all([call(a,'cancelOrder',{oid:oid(0,19)}),call(a,'cancelOrder',{oid:oid(0,19)})]))
    assert.equal(result.status,'cancelled')
  assert.equal((await call(admin,'paymentBook',{filter:'pending'})).count,499)
  await stop()
  await start()
  const after=await call(admin,'reconcileOrders',{page:0})
  assert.deepEqual([after.mismatch,after.count,after.net],[0,10000,950000])
  assert.equal((await call(admin,'paymentBook',{filter:'expired'})).count,1000)
  await stop()
  const db=new DatabaseSync(data,{readOnly:true})
  try{
    verifyCheckoutRows(db)
    assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE op='orderExpired'").get().n,1000)
    assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE op='cancelOrder'").get().n,1)
    assert.equal(db.prepare("SELECT count(*) n FROM ledger").get().n,1500)
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
  }finally{db.close()}
  console.log('PASS single closure per overdue order, two cancellations for one receipt, no duplicate audit event after restart and all 1500 ledger rows reconciled')
  console.log('Local sample, not concurrent users, checks after fixture creation incl. restart (ms)',Math.round(performance.now()-t))
}finally{
  await stop()
  rmSync(dir,{recursive:true,force:true})
}
