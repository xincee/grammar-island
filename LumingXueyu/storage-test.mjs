// Faults belong exclusively to new, disposable databases. Never run these
// triggers, lock tests or quota settings on an operator's working database.
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {fork} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from './offline-tests/node_modules/playwright/index.mjs'
import launch from './chrome-audio.cjs'
import {atomicWrite,databaseFailure} from './database-write.mjs'
const memory=new DatabaseSync(':memory:')
try{
  memory.exec('PRAGMA page_size=512; CREATE TABLE tiny(b BLOB); PRAGMA max_page_count=4')
  assert.throws(()=>atomicWrite(memory,()=>{
    memory.exec("INSERT INTO tiny VALUES ('before'); INSERT INTO tiny VALUES(zeroblob(90000))")
  }),err=>err.errcode===13&&databaseFailure(err).status===507)
  assert.equal(memory.isTransaction,false)
  assert.equal(memory.prepare('SELECT count(*) n FROM tiny').get().n,0)
  atomicWrite(memory,()=>memory.exec("INSERT INTO tiny VALUES ('next')"))
  assert.equal(memory.prepare('SELECT b FROM tiny').get().b,'next')
  assert.equal(databaseFailure(new Error('input error')),null)
  console.log('PASS in-memory SQLite page quota reached with code 13, automatic rollback, 507 and recovery without filling device storage')
}finally{memory.close()}
const dir=mkdtempSync(join(tmpdir(),'luming-atomic-'))
const password=randomBytes(18).toString('hex')
const server=fork('./server.mjs',[],{execArgv:[],env:{DATA:dir,HOST:'127.0.0.1',PORT:'0',
  ADMIN_PASSWORD:password,TEST_PAY:'1'},stdio:['ignore','ignore','pipe','ipc']})
let logs='',db,browser
server.stderr.on('data',b=>{logs+=b.toString()})
try{
  const [address]=await once(server,'message',{signal:AbortSignal.timeout(18000)})
  const root='http://127.0.0.1:'+address.port
  db=new DatabaseSync(join(dir,'island.db'),{timeout:5000})
  const one=(q,...args)=>db.prepare(q).get(...args)
  const counts=()=>['users','profile_namespace','session','login_device'].map(table=>one('SELECT count(*) n FROM '+table).n)
  const credentials={login:'temporary_learner',password,role:'student',minor:true,accept:true,client:'Android'}
  const call=async(op,fields,actor)=>{
    const response=await fetch(root+'/api',{method:'POST',signal:AbortSignal.timeout(16000),redirect:'error',
      headers:{'Content-Type':'application/json',...(actor?{Authorization:'Bearer '+actor.token}:{})},
      body:JSON.stringify({op,...fields})})
    const data=await response.json()
    return {status:response.status,data}
  }
  const before=counts()
  const block=(table,how='ABORT')=>{
    assert.ok(['login_device','session','profile_namespace','events'].includes(table))
    db.exec('CREATE TRIGGER test_write BEFORE INSERT ON '+table+' BEGIN SELECT RAISE('+how+(how==='IGNORE'?'':",'synthetic-source-string'")+'); END;')
  }
  const unblock=()=>db.exec('DROP TRIGGER test_write')
  for(const [table,mode] of [['login_device','ABORT'],['login_device','ROLLBACK'],['session','IGNORE'],['profile_namespace','IGNORE'],['login_device','IGNORE']]){
    block(table,mode)
    const result=await call('register',credentials)
    assert.equal(result.status,mode==='IGNORE'?503:500)
    assert.deepEqual(Object.keys(result.data),['error'])
    assert.ok(!result.data.error.includes('synthetic'))
    assert.deepEqual(counts(),before)
    assert.equal(one('SELECT id FROM users WHERE login=?',credentials.login),undefined)
    unblock()
  }
  console.log('PASS failed first session, device, namespace and automatic rollback leave no partial accounts or returned credentials')
  db.exec('BEGIN IMMEDIATE')
  try{
    const busy=await call('register',credentials)
    assert.equal(busy.status,503)
    assert.deepEqual(counts(),before)
  }finally{db.exec('ROLLBACK')}
  const attempts=await Promise.all([call('register',credentials),call('register',credentials)])
  assert.deepEqual(attempts.map(x=>x.status).sort(),[200,409])
  const actor=attempts.find(r=>r.status===200).data
  assert.deepEqual(counts(),before.map(n=>n+1))
  assert.equal(one('SELECT label FROM login_device').label,'Android')
  const stable=counts()
  block('login_device')
  assert.equal((await call('login',credentials)).status,500)
  assert.deepEqual(counts(),stable)
  unblock()
  assert.equal((await call('me',{},actor)).status,200)
  console.log('PASS actual SQLite lock returned 503, duplicate registration committed once, failed new login preserved existing session')
  const baseline={name:'小岛主',age:0,coins:30,food:0,home:[],items:[],done:{},days:{},marks:{},errors:{},custom:[],plan:[0],count:3,mode:'顺序推荐',wins:0}
  assert.equal((await call('sync',{key:'initial',version:0,body:baseline},actor)).status,200)
  browser=await chromium.launch(launch)
  const p=await browser.newPage({viewport:{width:360,height:786},locale:'zh-CN'})
  const errors=[],sent=[]
  p.on('pageerror',e=>errors.push(e.name))
  p.on('request',r=>{
    if(new URL(r.url()).origin!==root)errors.push('foreign')
    if(r.url()===root+'/api'&&r.method()==='POST'){
      const request=r.postDataJSON()
      if(request.op==='sync')sent.push(request.key)
    }
  })
  await p.goto(root)
  await p.evaluate(async login=>{await authenticate('login',login);await sync(true)},credentials)
  const synced=(await call('me',{},actor)).data.state
  const total=one('SELECT count(*) n FROM events WHERE uid=?',actor.user.id).n
  block('events')
  const failed=await p.evaluate(async()=>{
    u.count=6
    await save()
    let status
    try{await sync(true)}catch(e){status=e.status}
    clearTimeout(debounce)
    return {status,key:record().pending?.key,count:record().draft.count}
  })
  assert.equal(failed.status,500)
  assert.equal(failed.count,6)
  assert.ok(failed.key)
  assert.deepEqual((await call('me',{},actor)).data.state,synced)
  assert.equal(one('SELECT count(*) n FROM events WHERE uid=?',actor.user.id).n,total)
  unblock()
  await p.evaluate(()=>sync(true))
  const restored=(await call('me',{},actor)).data.state
  assert.equal(restored.version,synced.version+1)
  assert.equal(restored.body.count,6)
  assert.deepEqual(sent.slice(-2),[failed.key,failed.key])
  assert.equal(await p.evaluate(()=>!!record().pending),false)
  assert.equal(one('SELECT count(*) n FROM events WHERE uid=?',actor.user.id).n,total+1)
  assert.deepEqual(errors,[])
  assert.ok(!logs.includes(password)&&!logs.includes('synthetic-source-string')&&!logs.includes(credentials.login))
  assert.match(logs,/SQLite request failed 5\b/)
  assert.match(logs,/SQLite request failed 1811\b/)
  assert.equal(one('PRAGMA integrity_check').integrity_check,'ok')
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
  console.log('PASS write failure preserved unsynced profile, one identical retry key, exactly one later update, safe numeric diagnostics and database integrity')
}finally{
  await browser?.close()
  db?.close()
  if(server.exitCode===null&&server.signalCode===null){
    const done=once(server,'exit')
    server.kill()
    await done
  }
  rmSync(dir,{force:true,recursive:true,maxRetries:3})
}
