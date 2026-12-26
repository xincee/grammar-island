import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {mkdtempSync,rmSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {upgrade,schemaVersion} from './schema-upgrade.mjs'
const dir=mkdtempSync(join(tmpdir(),'luming-classwork-')),password=randomBytes(20).toString('hex')
let service,root,db
async function start(){
  service=fork('./server.mjs',[],{env:{HOST:'127.0.0.1',PORT:'0',DATA:dir,ADMIN_PASSWORD:password,TEST_PAY:'1'}})
  const [address]=await Promise.race([once(service,'message'),once(service,'exit').then(()=>{throw Error('服务未启动')})])
  root='http://127.0.0.1:'+address.port
  db=new DatabaseSync(join(dir,'island.db'),{timeout:5000})
}
async function stop(){
  db?.close()
  db=null
  if(service && service.exitCode===null && !service.signalCode){
    const finished=once(service,'exit')
    service.kill()
    await finished
  }
}
const row=(s,...args)=>db.prepare(s).get(...args)
async function call(user,op,p={},status=200){
  const response=await fetch(root+'/api',{method:'POST',headers:{'Content-Type':'application/json',...(user?.token?{Authorization:'Bearer '+user.token}:{})},body:JSON.stringify({...p,op})})
  const data=await response.json()
  assert.equal(response.status,status,op+' HTTP '+response.status+' '+(data.error||''))
  return data
}
const login=name=>call(null,'login',{login:name,password})
const unique=()=>randomBytes(16).toString('hex')
async function age(student,age){
  const {state,space}=await call(student,'me')
  const body=state.body??{name:'小船',coins:70,adopt:true,food:6,home:[0],seals:[0],items:[],done:{},days:{},marks:{},errors:{},custom:[],plan:[0],count:3,mode:'顺序推荐',wins:0}
  const response=await call(student,'sync',{key:unique(),version:state.version,space,body:{...body,age}})
  assert.equal(response.body.age,age)
}
const work=(s)=>call(s,'work')
try{
  await start()
  assert.deepEqual(await call(null,'serviceCheck'),{app:'cn.lumingxueyu',protocol:1,account:true,classwork:true})
  await call(null,'serviceCheck',{login:'fixture'},400)
  const admin=await login('admin')
  await call(admin,'serviceCheck',{},400)
  console.log('PASS anonymous service check returns only the compatibility marker and rejects login data or a session')
  async function create(name,role='student',minor=false){
    const student=await call(null,'register',{login:name,role:'student',minor,password,accept:true})
    if(role==='student')return student
    await call(admin,'access',{target:student.user.id,active:true,role})
    return login(name)
  }
  const office=await create('work_office','school'),teacher=await create('work_teacher','teacher'),next=await create('work_next','teacher')
  const young=await create('work_sprout','student',true),teen=await create('work_wave'),adult=await create('work_port'),outsider=await create('work_other')
  await age(young,0);await age(teen,1);await age(adult,2)
  const y=young.user.id,t=teen.user.id,a=adult.user.id
  const gid=(await call(office,'createClass',{label:'潮汐班',target:teacher.user.id})).id
  async function enroll(student){
    const {code}=await call(student,'code',{kind:'class'})
    await call(teacher,'bind',{gid,code})
    const request=(await call(student,'relations')).requests.find(r=>r.gid===gid)
    await call(student,'resolveLink',{target:request.id,approve:true})
  }
  const base={gid,label:'春日灯塔',topics:[0,159,500],perTopic:2,due:'2099-04-20',fresh:true}
  const preview=(args=base,status=200)=>call(teacher,'assignmentPreview',args,status)
  const publish=(args,status=200)=>call(teacher,'publishAssignment',args,status)
  await preview(base,409)
  for(const student of [young,teen,adult])await enroll(student)
  for(const actor of [admin,office,young,outsider,next]){
    await call(actor,'assignmentPreview',base,403)
    await call(actor,'publishAssignment',{...base,proof:'1'.repeat(64)},403)
  }
  for(const targets of [[],[y,y],[0],['5'],null,[y,t,...Array(500).keys()]])await preview({...base,targets},400)
  await preview({...base,targets:[outsider.user.id]},409)
  for(const override of [{topics:[0,0]},{topics:[55]},{topics:[-1]},{topics:['1']},{topics:[]},{perTopic:3},{due:'2099-02-31'},{due:'2001-01-01'}])await preview({...base,...override},400)
  await call(teacher,'assign',base,409)
  await call(teacher,'assign',{...base,targets:[y]},400)
  await publish(base,400)
  const plan=await preview()
  assert.deepEqual(plan.recipients.map(s=>s.count),[2,6,6])
  assert.deepEqual(plan.points.map(s=>s.students),[3,2,2])
  assert.deepEqual([plan.students,plan.count,plan.deliveries],[3,6,14])
  assert.deepEqual(Object.keys(plan.recipients[0]).sort(),['count','id','name'])
  assert.ok(!JSON.stringify(plan).includes('小船'))
  assert.equal(row('SELECT count(*) n FROM work').n,0)
  assert.equal(row('SELECT count(*) n FROM assignment_receipts').n,0)
  const empty={...base,targets:[y],topics:[159,500]},none=await preview(empty)
  assert.equal(none.count,0)
  await publish({...empty,proof:none.proof},409)
  await publish({...base,label:'编辑后',proof:plan.proof},409)
  await age(teen,0)
  await publish({...base,proof:plan.proof},409)
  await age(teen,1)
  await call(adult,'leave',{gid,target:a})
  await enroll(adult)
  await publish({...base,proof:plan.proof},409)
  console.log('PASS class-only preview, invalid and stale recipient checks, zero-delivery rejection, age and membership changes')
  const confirm={...base,proof:(await preview()).proof}
  const [first,second]=await Promise.all([publish(confirm),publish(confirm)])
  assert.equal(first.batch,second.batch)
  assert.equal([first,second].filter(x=>x.replayed).length,1)
  assert.equal(row("SELECT count(*) n FROM audit WHERE op='assign'").n,1)
  assert.equal(row('SELECT count(*) n FROM work_target').n,14)
  await publish({...confirm,targets:[a]},409)
  const youngList=await work(young),teenList=await work(teen)
  assert.deepEqual(youngList.map(x=>[x.topic,x.pos,x.total]),[[0,1,2],[0,2,2]])
  assert.deepEqual(teenList.map(x=>x.topic),[0,0,159,159,500,500])
  assert.ok(teenList.every(q=>q.total===6&&q.options.length===3&&!('answer' in q)&&!('why' in q)))
  await call(young,'submit',{wid:teenList[2].id,answer:teenList[2].options[0]},403)
  assert.equal((await work(outsider)).length,0)
  await stop();await start()
  assert.ok((await publish(confirm)).replayed)
  assert.equal(row('SELECT count(*) n FROM work').n,6)
  console.log('PASS simultaneous publish and restart replayed the same receipt, mixed class targeting, per-student totals and answer separation')
  const advanced=teenList[2],bank=JSON.parse(row('SELECT e.bank FROM work_versions v JOIN work_editions e ON e.id=v.edition WHERE wid=?',advanced.id).bank)
  const wrong=advanced.options.find(x=>x!==bank.c0.answer)
  const miss=await call(teen,'submit',{wid:advanced.id,answer:wrong,upto:700})
  assert.equal(miss.correct,0)
  const retry=await call(teen,'retryWork',{wid:advanced.id})
  await age(teen,0)
  assert.deepEqual((await work(teen)).map(x=>x.topic),[0,0])
  await call(teen,'retryWork',{wid:advanced.id},403)
  await call(teen,'correctWork',{wid:advanced.id,attempt:retry.attempt,answer:retry.options[0]},403)
  await call(teen,'submit',{wid:teenList[3].id,answer:teenList[3].options[0]},403)
  const old=(await call(teen,'mySubmissions')).items[0]
  assert.equal(old.question,advanced.q);assert.equal(old.canRetry,false)
  assert.equal((await call(teacher,'class',{gid})).students.find(s=>s.id===t).work.filter(w=>!w.available).length,4)
  const summary=(await call(teacher,'classProgress',{gid})).batches[0]
  assert.equal(summary.points[1].paused,1)
  const redo=await call(teacher,'redo',{gid,batch:first.batch})
  for(const kid of [young,teen])assert.deepEqual((await work(kid)).filter(w=>w.batch===redo.batch).map(x=>x.topic),[0])
  assert.equal((await work(adult)).filter(w=>w.batch===redo.batch).length,3)
  await age(teen,1)
  assert.equal((await call(teen,'mySubmissions')).items[0].canRetry,true)
  assert.equal((await work(teen)).filter(q=>q.batch===first.batch).length,5)
  console.log('PASS route change suspended pending questions, corrections, stale submit and redo while retaining grades and historical answers')
  const selected={...base,topics:[1],targets:[a,t]},single={...selected,proof:(await preview(selected)).proof}
  const targeted=await publish(single)
  assert.deepEqual([targeted.students,targeted.deliveries],[2,4])
  assert.equal((await work(young)).filter(q=>q.batch===targeted.batch).length,0)
  assert.equal((await work(adult)).filter(q=>q.batch===targeted.batch).length,2)
  await call(teacher,'withdraw',{gid,batch:targeted.batch})
  await publish(single,409)
  const transfer=async(from,to)=>{
    const {handover}=await call(office,'class',{gid})
    await call(office,'reassign',{gid,previous:from.user.id,target:to.user.id,login:to.user.login,snapshot:handover.snapshot})
  }
  const pending={...base,proof:(await preview()).proof}
  await transfer(teacher,next)
  await publish(pending,403)
  await call(next,'publishAssignment',pending,409)
  await transfer(next,teacher)
  await publish(pending,409)
  const out=await call(office,'class',{gid})
  const revisions=Object.fromEntries(out.students.map(s=>[s.id,s.revision]))
  await call(office,'graduate',{gid,ids:[t],revisions})
  assert.deepEqual(await work(teen),[])
  assert.equal((await call(teen,'mySubmissions')).items[0].question,advanced.q)
  await enroll(teen)
  assert.deepEqual(await work(teen),[])
  assert.equal((await call(teacher,'class',{gid})).students.find(s=>s.id===t).work.length,0)
  console.log('PASS selective publication, withdrawal, reassignment, graduation and re-entry retained personal history without re-exposing previous work')
  if(process.argv.includes('--browser'))await (await import('./assignment-ui.mjs')).assignmentUI({root,password,gid,teacher,young,teen,adult,work,age,call})
  await (await import('./feedback-test.mjs')).checkFeedback({gid,teacher,next,young,teen,adult,outsider,office,admin,work,call,age,enroll,transfer,row,password})
  if(process.argv.includes('--scale'))await (await import('./classwork-scale.mjs')).scaleClass({db,office,teacher,admin,call,root,password})
  assert.equal(row('PRAGMA integrity_check').integrity_check,'ok')
  assert.equal(row('PRAGMA foreign_key_check'),undefined)
  assert.equal(row('PRAGMA user_version').user_version,schemaVersion)
}finally{
  await stop()
  rmSync(dir,{force:true,recursive:true})
}
