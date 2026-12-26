// One isolated historical fixture. Keep the live application database out of the test.
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {verifyQuietRows} from '../../schema-upgrade.mjs'
import {snapshot} from '../../snapshot.mjs'
const main=fileURLToPath(new URL('../../server.mjs',import.meta.url))
const dir=mkdtempSync(join(tmpdir(),'luming-hours-volume-'))
const password=randomBytes(24).toString('hex'),data=join(dir,'island.db')
const n=500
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
import Clock from '../../assets/time-slots.js'
const fixtures=[]
function seed(){
  const db=new DatabaseSync(data)
  const key=()=>randomBytes(24).toString('hex')
  const h=x=>createHash('sha256').update(x).digest('hex')
  try{
    db.exec('PRAGMA foreign_keys=ON; BEGIN IMMEDIATE')
    const insert=db.prepare('INSERT INTO users(login,role,minor,active,created) VALUES(?,?,?,1,?)')
    const link=db.prepare("INSERT INTO links(kind,owner,child) VALUES('family',?,?)")
    const slot=db.prepare('INSERT INTO quiet_hours(parent,child,revision,rules,proof) VALUES(?,?,1,?,?)')
    const session=db.prepare('INSERT INTO session(hash,uid,expires) VALUES(?,?,?)')
    for(let i=0;i<n;i++){
      const child=insert.run('learner_'+i,'student',1,Date.now()).lastInsertRowid
      const token=key(),rules=[]
      session.run(h(token),child,Date.now()+3600000)
      for(let j=0;j<2;j++){
        const parent=insert.run('family_'+i+'_'+j,'parent',0,Date.now()).lastInsertRowid
        link.run(parent,child)
        const own=[]
        for(let a=0;a<8;a++){
          const from=(i*157+j*53+a*131)%1440
          const until=(from+38+i%23)%1440||1440
          own.push({days:[1,2,3,4,5,6,7],from,until,features:[Clock.features[(a+j)%3]]})
        }
        rules.push(...own)
        slot.run(parent,child,JSON.stringify(own),h(key()))
      }
      fixtures.push({child,token,rules})
    }
    db.exec('COMMIT')
    verifyQuietRows(db)
    assert.equal(db.prepare('SELECT count(*) n FROM quiet_hours').get().n,n*2)
    assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0)
    assert.ok(db.prepare('EXPLAIN QUERY PLAN SELECT rules FROM quiet_hours WHERE child=?').all(1).some(x=>x.detail.includes('quiet_child')))
  }finally{db.close()}
}
try{
  await start();await stop()
  seed()
  await start()
  const operator=await call(null,'login',{login:'admin',password})
  const target={scope:'platform'}
  const {version}=await call(operator,'quietSettings',target)
  const global=[{days:[1,3,5,7],from:1380,until:360,features:['arena','tutor','mic']}]
  const payload={...target,version,rules:global}
  const {proof}=await call(operator,'quietPreview',payload)
  await call(operator,'saveQuietHours',{...payload,proof})
  const times=[]
  for(let i=0;i<n;i+=10){
    await Promise.all(fixtures.slice(i,i+10).map(async who=>{
      const t=performance.now()
      const res=await call(who,'myQuietHours')
      times.push(performance.now()-t)
      assert.deepEqual(Object.keys(res).sort(),['at','spans'])
      for(const k of Clock.features)
        assert.deepEqual(res.spans[k],Clock.intervals(global.concat(who.rules),k))
    }))
  }
  await call(fixtures[0],'myQuietHours',{target:fixtures[1].child},400)
  assert.equal(times.length,n)
  times.sort((a,b)=>a-b)
  console.log('PASS 500 synthetic children, 1000 family calendars, 8000 weekly rules, 1500 merged feature schedules verified')
  console.log('Local HTTP, batches of ten, median '+Math.ceil(times[249])+' ms, p95 '+Math.ceil(times[474])+' ms. No production throughput claim.')
  await stop()
  const file=join(dir,'restored.db')
  assert.equal((await snapshot('restore',data,file)).verifiedTables,47)
  const db=new DatabaseSync(file,{readOnly:true})
  try{
    verifyQuietRows(db)
    assert.equal(db.prepare('SELECT count(*) n FROM quiet_hours').get().n,1001)
    assert.equal(db.prepare('SELECT count(*) n FROM session').get().n,0)
  }finally{db.close()}
  console.log('PASS restored 1001 calendar rows, zero prior sessions, indexed lookups and no cross-child data')
}finally{
  await stop()
  rmSync(dir,{recursive:true,force:true})
}
