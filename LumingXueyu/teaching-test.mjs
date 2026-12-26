import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {mkdtempSync,rmSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {checkSnapshot,snapshot} from './snapshot.mjs'
import {prepareRollback,schemaVersion} from './schema-upgrade.mjs'
const dir=mkdtempSync(join(tmpdir(),'luming-teaching-')),password=randomBytes(20).toString('hex')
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
  const admin=await login('admin')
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
  const transfer=async(from,to)=>{
    const {handover}=await call(office,'class',{gid})
    await call(office,'reassign',{gid,previous:from.user.id,target:to.user.id,login:to.user.login,snapshot:handover.snapshot})
  }
  const correct=await create('work_coral'),waiting=await create('work_wind'),parent=await create('work_family','parent')
  const pupils=[young,teen,adult,correct,waiting]
  for(const pupil of pupils)await enroll(pupil)
  const assign=async(topic,label='作业标题不应投屏')=>(await call(teacher,'assign',{topic,gid,label})).batch
  const bank=id=>JSON.parse(row('SELECT e.bank FROM work_versions v JOIN work_editions e ON e.id=v.edition WHERE wid=?',id).bank)
  function question(pupil,id,attempt=0){
    const key=row('SELECT q FROM work_question WHERE wid=? AND child=? AND attempt=?',id,pupil.user.id,attempt)?.q||'c'+row('SELECT variant FROM work_batch WHERE wid=?',id).variant
    return bank(id)[key]
  }
  async function answer(pupil,id,index=0){
    const q=question(pupil,id)
    const reply=await call(pupil,'submit',{wid:id,answer:q.options[index]})
    assert.equal(reply.correct,Number(!index))
    assert.equal(reply.question,q.question)
  }
  async function fix(pupil,id){
    const retry=await call(pupil,'retryWork',{wid:id})
    const chosen=question(pupil,id,retry.attempt)
    assert.equal(retry.question,chosen.question)
    const result=await call(pupil,'correctWork',{wid:id,attempt:retry.attempt,answer:chosen.answer})
    assert.ok(result.correct)
    return chosen.question
  }
  const wid=await assign(3),q=bank(wid).c0
  const base={gid,wid},selection={...base,key:'c0'},plan={...selection,choice:0,includeFixed:false,due:null}
  const detail=(status=200)=>call(teacher,'teachingDetail',base,status)
  const preview=(opts={},status=200)=>call(teacher,'followupPreview',{...plan,...opts},status)
  const publish=(r,opts={},status=200)=>call(teacher,'publishFollowup',{...plan,...opts,proof:r.proof},status)
  const board=(reveal=false,status=200)=>call(teacher,'teachingBoard',{...selection,reveal},status)
  const audit=()=>row("SELECT count(*) n FROM audit WHERE op='publishFollowup'").n
  assert.equal((await call(teacher,'class',{gid})).teachingVersion,1)
  assert.ok(!('teachingVersion' in await call(office,'class',{gid})))
  assert.deepEqual((await call(teacher,'teachingList',{gid})).items,[])
  await detail(409)
  for(const actor of [admin,office,next,outsider,young,parent])for(const op of ['teachingList','teachingDetail','teachingBoard','followupPreview','publishFollowup']){
    await call(actor,op,{...plan,proof:'1'.repeat(64)},403)
  }
  await answer(young,wid,1);await answer(teen,wid,1);await answer(adult,wid,2);await answer(correct,wid)
  const first=await detail()
  assert.deepEqual([first.total,first.answered,first.right,first.wrong,first.open,first.fixed,first.waiting,first.paused],[5,4,1,3,3,0,1,0])
  assert.deepEqual(first.items[0].options.map(o=>o.n),[1,2,1])
  assert.equal(first.items[0].canProject,false)
  for(const list of [first,await call(teacher,'teachingList',{gid})])assert.doesNotMatch(JSON.stringify(list),/work_|小船|child|login|token|studentId/)
  await board(true,409)
  await answer(waiting,wid)
  const show=await board()
  assert.deepEqual(show,{question:q.question,options:[...q.options].sort()})
  assert.deepEqual(await board(true),{...show,answer:q.answer,why:q.why})
  const conflict=await assign(3)
  await board(false,409)
  await call(teacher,'withdraw',{gid,batch:conflict})
  assert.deepEqual(await board(),show)
  console.log('PASS teacher-only review, first-choice totals, concealed projection, cross-assignment answer protection')
  for(const opts of [{key:'missing'},{key:'constructor'}])await preview(opts,409)
  for(const opts of [{targets:[y]},{label:'改名'},{answer:'a'},{students:[]},{topic:3},{choice:'6'},{choice:5},{choice:8},{includeFixed:1},{due:'2024-02-30'},{due:'2000-01-01'}])await preview(opts,400)
  const draft=await preview()
  assert.deepEqual(draft.recipients.map(r=>r.id),[y,t,a])
  assert.equal(draft.matched,3)
  assert.equal(audit(),0)
  const correction=await fix(young,wid)
  await publish(draft,{},409)
  const after=await preview()
  assert.equal(after.skipped.fixed,1)
  assert.deepEqual(after.recipients.map(r=>r.id),[t,a])
  const opt={choice:6,includeFixed:true,due:'2099-04-20'}
  const both=await preview(opt)
  assert.deepEqual(both.recipients.map(r=>r.id),[y,t])
  assert.deepEqual(both.recipients.map(r=>r.fixed),[true,false])
  const revised=both.questions.find(v=>v.index===both.recipients[0].index)
  assert.ok(![q.question,correction].includes(revised.question))
  assert.equal(both.questions.some(item=>'answer' in item||'why' in item),false)
  await publish(both,{},409)
  const [accepted,retry]=await Promise.all([publish(both,opt),publish(both,opt)])
  const follow=accepted.wid
  assert.equal(retry.wid,follow)
  assert.notEqual(retry.replayed,accepted.replayed)
  assert.equal(audit(),1)
  assert.equal(accepted.recipients,2)
  assert.equal(row('SELECT due FROM work_batch WHERE wid=?',follow).due,opt.due)
  assert.equal(question(young,follow).question,revised.question)
  assert.deepEqual(bank(follow),bank(wid))
  await publish(both,{...opt,choice:7},409)
  await publish(after,{},409)
  const skipped=await preview(opt)
  assert.equal(skipped.skipped.assigned,2)
  assert.equal(skipped.recipients.length,0)
  await publish(skipped,opt,409)
  for(const pupil of pupils)assert.equal((await work(pupil)).some(x=>x.id===follow),[young,teen].includes(pupil))
  await call(adult,'submit',{wid:follow,answer:'other'},403)
  await answer(teen,follow,1)
  await answer(young,follow)
  await fix(teen,follow)
  const results=(await detail()).items[0]
  assert.deepEqual(results.options.map(o=>o.fixed),[0,1,0])
  const link=results.followups[0]
  assert.deepEqual([link.total,link.answered,link.right,link.fixed,link.waiting],[2,2,1,1,0])
  const childReport=await call(teacher,'teachingDetail',{gid,wid:follow})
  assert.equal(childReport.source,wid)
  assert.match(childReport.reason,/原题/)
  await preview({wid:follow,key:childReport.items[0].key},409)
  console.log('PASS targeted follow-up skips corrected and unsubmitted work, uses unseen age-appropriate items, deduplicates submission and tracks the same cohort')
  const old=await preview()
  await transfer(teacher,next)
  await detail(403)
  await board(true,403)
  await publish(old,{},403)
  assert.equal((await call(next,'teachingDetail',base)).answered,5)
  await transfer(next,teacher)
  await publish(old,{},409)
  const again=await preview()
  assert.deepEqual(again.recipients.map(r=>r.id),[a])
  const last=await publish(again)
  assert.equal((await detail()).items[0].followups[0].waiting,1)
  await call(teacher,'withdraw',{gid,batch:last.wid})
  await publish(again,{},409)
  const resend=await preview()
  assert.notEqual(resend.proof,again.proof)
  const final=await publish(resend)
  const removed=await call(teacher,'withdraw',{gid,batch:wid})
  assert.deepEqual(removed,{withdrawn:1,followups:2})
  await detail(409);await publish(both,opt,409)
  await call(adult,'submit',{wid:final.wid,answer:question(adult,final.wid).answer},403)
  assert.ok(!(await work(teen)).some(r=>r.id===follow||r.id===wid))
  console.log('PASS teacher handover invalidates drafts, withdrawn groups can be reassigned, withdrawal cascades without reopening access')
  if(process.argv.includes('--browser')){
    const id=await assign(0,'灯塔课堂 · 找到句子里的主角')
    await answer(young,id,1);await answer(teen,id,1);await answer(adult,id,2)
    await answer(correct,id);await answer(waiting,id)
    await (await import('./teaching-ui.mjs')).teachingUI({root,teacher,password,gid,id,fix,young,teen,adult,call,answer,audit})
  }
  // A correction that was issued earlier can coincide with a later
  // assignment, even if all first attempts on that question are now in.
  const reserved=await assign(2,'订正练习')
  await answer(young,reserved,1)
  const issued=await call(young,'retryWork',{wid:reserved})
  const two=await call(teacher,'assign',{gid,label:'春潮作业',topics:[2],perTopic:2})
  const second=two.batch+1
  assert.equal(question(young,second).question,issued.question)
  for(const pupil of pupils)await answer(pupil,second)
  const secondBoard={gid,wid:second,key:'c1',reveal:true}
  await call(teacher,'teachingBoard',secondBoard,409)
  await call(teacher,'withdraw',{gid,batch:reserved})
  assert.equal((await call(teacher,'teachingBoard',secondBoard)).question,issued.question)
  // A stored first grade alone does not identify a chosen distractor.
  const legacy=await assign(1,'历史作业')
  db.prepare('INSERT INTO submission VALUES(?,?,0)').run(legacy,y)
  const history=await call(teacher,'teachingDetail',{gid,wid:legacy})
  assert.equal(history.items[0].missing,1)
  assert.deepEqual((await preview({wid:legacy})).recipients,[])
  for(let i=0;i<12;i++)await answer(teen,await assign(4,'连续作业 '+(i+1)))
  const latest=await call(teacher,'teachingList',{gid})
  assert.equal(latest.items.length,10)
  const older=await call(teacher,'teachingList',{gid,before:latest.next})
  assert.ok(older.items.length>0&&older.items.every(x=>x.wid<latest.next))
  const stablePage=older.items.map(x=>x.wid)
  await answer(young,await assign(4,'新交的作业'))
  assert.deepEqual((await call(teacher,'teachingList',{gid,before:latest.next})).items.map(x=>x.wid),stablePage)
  console.log('PASS assigned corrections stay private during review, missing answers are never inferred, paged results remain stable')
  const target=await assign(5,'班级授权测试')
  await answer(adult,target,2)
  await answer(teen,target,2)
  const filter={wid:target,choice:7}
  const ready=await preview(filter)
  await call(teen,'leave',{gid,target:t})
  await publish(ready,filter,409)
  await enroll(teen)
  await publish(ready,filter,409)
  assert.ok((await call(teen,'mySubmissions')).items.some(w=>w.id===target))
  const remaining=await preview(filter)
  assert.deepEqual(remaining.recipients.map(x=>x.id),[a])
  const only=await publish(remaining,filter)
  await call(adult,'erase',{password,confirm:adult.user.login})
  assert.equal(row('SELECT count(*) n FROM work_target WHERE wid=?',only.wid).n,0)
  assert.equal(row('SELECT count(*) n FROM work_inbox WHERE id=?',only.wid).n,0)
  await call(teacher,'teachingDetail',{gid,wid:target},409)
  await publish(remaining,filter,409)
  const fresh=await create(adult.user.login)
  await enroll(fresh)
  assert.deepEqual(await work(fresh),[])
  console.log('PASS withdrawal of school authorization keeps personal history, erasing the last recipient never broadcasts or reopens a drill')
  const live=join(dir,'island.db'),restored=join(dir,'verified.db')
  assert.equal((await snapshot('restore',live,restored)).verifiedTables,47)
  const copy=new DatabaseSync(restored)
  try{
    assert.equal(copy.prepare('PRAGMA user_version').get().user_version,schemaVersion)
    for(const target of [8,9])assert.throws(()=>prepareRollback(copy,target),/旧服务不能处理定向巩固/)
    copy.prepare("UPDATE work_question SET q='invalid' WHERE wid=? AND child=? AND attempt=0").run(follow,y)
    assert.throws(()=>checkSnapshot(restored),/定向巩固/)
    copy.prepare("UPDATE work_question SET q='c0' WHERE wid=? AND child=? AND attempt=0").run(follow,y)
  }finally{copy.close()}
  assert.throws(()=>checkSnapshot(restored),/定向巩固/)
  console.log('PASS immutable follow-up linkage survives recovery, blocks unsafe rollback and detects substituted work')
}finally{
  await stop()
  rmSync(dir,{recursive:true,force:true})
}
