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
import {verifyStartRows} from '../../schema-upgrade.mjs'
import {snapshot} from '../../snapshot.mjs'
const main=fileURLToPath(new URL('../../server.mjs',import.meta.url))
const dir=mkdtempSync(join(tmpdir(),'luming-start-volume-'))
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
const routes=['primary','middle','senior','adult','spanish']
const picks=['010010010010','--------','00000000','33113311','51244354']
const common={name:'离线样例',age:1,mode:'顺序推荐',coins:3,count:3,wins:0,items:[],plan:[100],custom:[],done:{},days:{},marks:{},errors:{}}
const zero=Date.UTC(2026,10,11,0,0,0)
function trial(id,path,seq){
  const at=zero+id*12000+path*300+seq
  return {v:1,key:[id,path,seq,14].join('-'),form:seq%2,day:'2026-11-11',at,picks:picks[(id+path+seq)%5]}
}
const attempts=(i,which)=>Object.fromEntries(routes.map((name,j)=>[name,which.map(k=>trial(i,j,k))]))
const actors=[]
function seed(){
  const db=new DatabaseSync(data)
  try{
    db.exec('PRAGMA foreign_keys=ON; BEGIN IMMEDIATE')
    const add=db.prepare("INSERT INTO users(login,role,minor,active,created) VALUES(?,'student',1,1,?)")
    const profile=db.prepare('INSERT INTO state VALUES(?,1,?)'),session=db.prepare('INSERT INTO session(hash,uid,expires) VALUES(?,?,?)')
    for(let i=0;i<n;i++){
      const id=add.run('check_'+i,Date.now()).lastInsertRowid,token=randomBytes(24).toString('hex')
      profile.run(id,JSON.stringify({...common,starts:attempts(i,[0,1,2])}))
      session.run(createHash('sha256').update(token).digest('hex'),id,Date.now()+3600000)
      actors.push({id,token,i})
    }
    db.exec('COMMIT')
    verifyStartRows(db)
  }finally{db.close()}
}
async function verify(actor){
  const {i}=actor
  const save=(key,version,starts)=>call(actor,'sync',{key,version,body:{...common,starts}})
  const [a,b]=await Promise.all([save('west',1,attempts(i,[1,3,4])),save('east',1,attempts(i,[1,2,5]))])
  const retry=a.conflict?'west':'east'
  assert.notEqual(!!a.conflict,!!b.conflict)
  assert.equal(a.version,2);assert.equal(b.version,2)
  assert.deepEqual(a.body.starts,b.body.starts)
  const r=await save(retry,2,attempts(i,a.conflict?[1,3,4]:[1,2,5]))
  assert.equal(r.version,3)
  const want=attempts(i,[3,4,5])
  assert.deepEqual(r.body.starts,want)
  assert.deepEqual(await save(retry,2,attempts(i,[0,1,2])),r)
  const old=await call(actor,'sync',{version:r.version,key:'older',body:{...common,count:4}})
  assert.equal(old.version,4)
  assert.deepEqual(old.body.starts,want)
  assert.deepEqual(old.body.done,{})
}
try{
  await start();await stop();seed();await start()
  for(let i=0;i<n;i+=10)await Promise.all(actors.slice(i,i+10).map(verify))
  console.log('PASS 500 synthetic accounts, 500 concurrent revision conflicts, 500 old-client saves, 7500 retained route checks and 500 duplicate deliveries')
  await stop()
  const restored=join(dir,'recovered.db')
  assert.equal((await snapshot('restore',data,restored)).verifiedTables,47)
  const db=new DatabaseSync(restored,{readOnly:true})
  try{
    verifyStartRows(db)
    assert.equal(db.prepare('SELECT count(*) n FROM session').get().n,0)
    for(const {id,i} of actors){
      const body=JSON.parse(db.prepare('SELECT body FROM state WHERE uid=?').get(id).body)
      assert.deepEqual(body.starts,attempts(i,[3,4,5]))
      assert.equal(body.count,4)
    }
    console.log('PASS 7500 restored receipts checked against per-account expected records, zero previous sessions and no data from another learner')
  }finally{db.close()}
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
