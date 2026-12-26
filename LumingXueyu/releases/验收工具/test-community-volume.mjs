// One isolated historical fixture. Keep the live application database out of the test.
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
import {verifySocialRows} from '../../schema-upgrade.mjs'
import {snapshot} from '../../snapshot.mjs'
const main=fileURLToPath(new URL('../../server.mjs',import.meta.url))
const dir=mkdtempSync(join(tmpdir(),'luming-notice-volume-'))
const password=randomBytes(24).toString('hex'),data=join(dir,'island.db')
const step=3600000,n=500,rows=20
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
function seed(users,actor,decider,reporter){
  const db=new DatabaseSync(data)
  const todo=[],closed=[]
  try{
    db.exec('PRAGMA foreign_keys=ON; BEGIN IMMEDIATE')
    const addUser=db.prepare("INSERT INTO users(login,pass,role,active,minor,created) VALUES(?,NULL,'student',0,0,?)")
    const report=db.prepare("INSERT INTO cases(uid,target,reason,status) VALUES(?,?,?,'closed')")
    const finding=db.prepare("INSERT INTO case_review VALUES(?,?,?,'confirmed','内部归档记录',?)")
    const notice=db.prepare("INSERT INTO social_actions(cid,uid,category,hours,created,until,seen) VALUES(?,?,'fairness',?,?,?,?)")
    const appeal=db.prepare("INSERT INTO social_appeals(aid,reason,detail,created,reviewer,decision,answer,note,decided,seen) VALUES(?,'device',?,?,?,?,?,?,?,?)")
    const base=Date.now()-60000
    for(let i=0;i<n;i++){
      const uid=users[i]?.user.id??Number(addUser.run('archived_'+i,base-120*step).lastInsertRowid)
      for(let j=0;j<rows;j++){
        const at=base-(rows-1-j)*step*3,done=j<17,lift=j%2===0
        const cid=Number(report.run(reporter,uid,'虚构情况 '+i+' / '+j).lastInsertRowid)
        finding.run(cid,at-3000,actor,at)
        const hours=j===19?2:j===18?1:0
        const aid=Number(notice.run(cid,uid,hours,at,at+hours*step,at+1000).lastInsertRowid)
        const pid=Number(appeal.run(aid,'设备 '+i+' / '+j,at+1000,done?decider:null,
          done?(lift?'lift':'uphold'):null,done?(lift?'mistaken':'verified'):null,
          done?'内部复核归档':null,done?at+2000:null,j<14?at+3000:null).lastInsertRowid)
        ;(done?closed:todo).push(pid)
      }
    }
    verifySocialRows(db)
    assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined)
    db.exec('COMMIT')
    return {todo:todo.reverse(),closed:closed.reverse()}
  }finally{db.close()}
}
try{
  await start()
  const admin=await call(null,'login',{login:'admin',password})
  const register=login=>call(null,'register',{login,password,accept:true,role:'student',minor:false})
  const actors=[]
  for(const login of ['audit_one','audit_two']){
    const user=await register(login)
    await call(admin,'access',{target:user.user.id,role:'ops',active:true})
    actors.push(await call(null,'login',{login,password}))
  }
  const [original,other]=actors
  const reporter=await register('review_sender'),a=await register('review_first'),b=await register('review_next')
  await stop()
  const {todo,closed}=seed([a,b],original.user.id,admin.user.id,reporter.user.id)
  assert.equal(todo.length,1500)
  assert.equal(closed.length,8500)
  await start()
  const inbox=(actor,before)=>call(actor,'mySafety',{before})
  const open=(actor,before)=>call(actor,'appealQueue',{status:'open',before})
  const own=await inbox(a)
  assert.equal(own.unseen,3)
  assert(own.until>own.at)
  assert.equal(own.items.length,10)
  assert(own.items[0].active&&!own.items[1].active)
  const ownAll=[...own.items,...(await inbox(a,own.next)).items]
  assert.equal(ownAll.length,20)
  assert.equal(new Set(ownAll.map(r=>r.id)).size,20)
  assert(ownAll.every((r,k)=>r.appeal.detail==='设备 0 / '+(19-k)))
  const peer=await inbox(b)
  assert(peer.items.every(r=>r.appeal.detail.startsWith('设备 1 / ')))
  const masked=await call(reporter,'myReports')
  assert.equal(masked.items.length,20)
  assert(masked.items.every(r=>!('detail' in r||'answer' in r||'note' in r||'reviewer' in r)))
  await call(b,'safetyNotice',{id:own.items[0].id},404)
  await call(reporter,'appealQueue',{status:'open'},403)
  const conflict=await open(original)
  assert.equal(conflict.excluded,todo.length)
  assert.equal(conflict.available,0)
  assert.deepEqual(conflict.items,[])
  assert.equal((await call(original,'appealQueue',{status:'closed'})).items.length,0)
  const done=await call(other,'appealQueue',{status:'closed'})
  assert.deepEqual(done.items.map(x=>x.id),closed.slice(0,10))
  console.log('PASS 10000 synthetic social notices and appeals across 500 accounts, 8500 reviewed, ownership and staff exclusions')
  const seen=[]
  let before,pages=0
  do{
    const page=await open(other,before)
    assert.equal(page.available,todo.length)
    assert.equal(page.excluded,0)
    assert(page.items.every(r=>!('detail' in r||'report' in r||'basis' in r||'reviewer' in r)))
    seen.push(...page.items.map(r=>r.id))
    before=page.next
    assert(++pages<=150)
  }while(before)
  assert.deepEqual(seen,todo)
  assert.equal(pages,150)
  const id=todo.find(x=>x<=20)
  await call(original,'reviewAppeal',{id},403)
  const review=await call(other,'reviewAppeal',{id})
  assert.equal(review.item.aid,own.items[0].id)
  const payload={id,decision:'lift',answer:'mistaken',note:'再次核对后撤销'}
  await call(other,'resolveAppeal',payload)
  await call(admin,'resolveAppeal',payload,409)
  assert.equal((await open(admin)).available,todo.length-1)
  const result=await inbox(a)
  assert.equal(result.unseen,4)
  assert.equal(result.until,0)
  assert.equal(result.items[0].appeal.decision,'lift')
  assert.deepEqual(await inbox(b).then(r=>r.items),peer.items)
  const checked=await snapshot('restore',data,join(dir,'independent.db'))
  assert.equal(checked.verifiedTables,47)
  console.log('PASS 1500 pending appeals across 150 pages, no missing or duplicate entries, single reversal isolated and verified in restore')
}finally{
  await stop()
  rmSync(dir,{recursive:true,force:true,maxRetries:3})
}
