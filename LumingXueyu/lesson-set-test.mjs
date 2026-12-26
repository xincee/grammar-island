import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {mkdtempSync,rmSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {snapshot,checkSnapshot} from './snapshot.mjs'
import LessonBank from './assets/lesson-bank.js'
import IslandMastery from './assets/mastery.js'

const v=['谁在船上','At sea','先找到谁在做这件事。','I wave to the seal.','___ wave to the seal.','I','Me','My','我在招手，主语用 I。']
const questions=[
  ['Leo has a kite. ___ is running.','He','His','Him','做动作的是 Leo，主语用 he。'],
  ['My friends and I are here. ___ swim.','We','Us','Our','朋友们和我作主语，用 we。'],
  ['The boat is white. ___ is new.','It','Its','Them','说的是一艘船，主语用 it。']
]
const draft={v,level:'A1',minAge:1,questions}
const directory=mkdtempSync(join(tmpdir(),'luming-lessons-')),dir=join(directory,'service')
const password=randomBytes(19).toString('hex'),uid=()=>randomBytes(16).toString('hex')
let service,root
async function start(data=dir){
  service=fork('./server.mjs',[],{env:{HOST:'127.0.0.1',PORT:'0',DATA:data,ADMIN_PASSWORD:password,TEST_PAY:'1'}})
  const [address]=await Promise.race([once(service,'message'),once(service,'exit').then(()=>{throw Error('service stopped')})])
  root='http://127.0.0.1:'+address.port
}
async function stop(){
  if(service&&service.exitCode===null&&!service.signalCode) {
    const done=once(service,'exit')
    service.kill()
    await done
  }
}
async function call(actor,op,p={},status=200){
  const response=await fetch(root+'/api',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(actor?.token||'')},body:JSON.stringify({...p,op})})
  const data=await response.json()
  assert.equal(response.status,status,op+' HTTP '+response.status+' '+(data.error||''))
  return data
}
const login=name=>call(null,'login',{login:name,password})
const me=actor=>call(actor,'me')
const blank={name:'测试员',mode:'顺序推荐',count:3,wins:0,coins:100,items:[],done:{},days:{},marks:{},errors:{},plan:[0],custom:[]}
async function update(student,changes,status=200){
  const {state,space}=await me(student)
  return call(student,'sync',{key:uid(),space,version:state.version,body:{...(state.body||blank),...changes}},status)
}
const lessons=async actor=>(await me(actor)).lessons
const revision=x=>({target:x.id,revision:x.revision,actionVersion:x.actionVersion})
const key=LessonBank.key
const rows=LessonBank.rows(draft)
const own={id:6200123000000234,level:'A1',v:['私人海豹笔记',...v.slice(1)],questions}
function rules(){
  assert.equal(LessonBank.check(draft),null)
  assert.equal(LessonBank.total(own),4)
  assert.equal(key(rows[0]),key([...rows[0].slice(0,4),'更清楚的说明']))
  assert.notEqual(key(rows[0]),key([rows[0][0],'My','I','Me',rows[0][4]]))
  assert.deepEqual(LessonBank.parseLines('题干\t答案\t错项\t错项\t说明\n'+questions.map(q=>q.join('\t')).join('\r\n')),questions)
  assert.deepEqual(LessonBank.parseLines(questions.map(q=>q.join(' | ')).join('\n')),questions)
  for(const bad of ['','脱离格式', '___|a|b|c|d','It ____ good.|is|are|am|good','You ___ right.|are|ＡＲＥ|be|yes'])
    assert.throws(()=>LessonBank.parseLines(bad))
  const a={...own,v:['平板修改',...v.slice(1)]},b={...own,v:['手机修改',...v.slice(1)]}
  const out=LessonBank.combine([own],[a],[b])
  assert.equal(out.length,2)
  assert.equal(out[0].id,own.id)
  assert.notEqual(out[0].id,out[1].id)
  assert.deepEqual(out[1].questions,questions)
  assert.match(out[1].v[0],/冲突副本/)
  assert.deepEqual(LessonBank.combine([own],[a],out),out)
  assert.deepEqual(LessonBank.combine([own],[],[b]),[b])
  assert.deepEqual(LessonBank.combine([own],[a],[]),[a])
  assert.deepEqual(LessonBank.combine([own],[],[own]),[])
  const id=own.id,body={marks:{}},a1=key(rows[0]),a2=key(rows[1])
  IslandMastery.answer(body,id,'c0',true,'2026-01-01')
  assert.equal(IslandMastery.fold(body,id).stage,1)
  IslandMastery.answer(body,id,a1,true,'2026-01-02',true)
  IslandMastery.answer(body,id,a1,true,'2026-01-02',true)
  assert.equal(IslandMastery.fold(body,id).stage,1)
  assert.equal(IslandMastery.rest(body,id,'2026-01-02',true).questions,1)
  const other={marks:{}}
  IslandMastery.answer(other,id,a2,true,'2026-01-02',true)
  body.review=IslandMastery.combine({},body.review,other.review)
  assert.equal(IslandMastery.fold(body,id).stage,2)
  for(const k of [a1,a2])IslandMastery.answer(body,id,k,true,'2026-01-05',true)
  assert.equal(IslandMastery.fold(body,id).stage,2)
  IslandMastery.build(body,id,true,'2026-01-05')
  assert.equal(IslandMastery.status(body,id),2)
  assert.equal(IslandMastery.due(body,id),'2026-01-12')
  assert(IslandMastery.valid(body.review))
  assert(!IslandMastery.valid({[id]:{seen:{qnotakey:'2026-01-01'}}}))
  console.log('PASS lesson set parsing, stable question labels, conflict copies and three spaced passes without rewriting legacy progress')
}
try{
  rules()
  await start()
  const admin=await login('admin')
  async function create(loginName,role='student',minor=false) {
    const x=await call(null,'register',{login:loginName,password,role:'student',minor,accept:true})
    if(role==='student')return x
    await call(admin,'access',{target:x.user.id,role,active:true})
    return login(loginName)
  }
  const teacher=await create('set_teacher','teacher'),school=await create('set_school','school')
  const author=await create('set_author','editor'),ops=await create('set_ops','ops')
  const kid=await create('set_kid','student',true),teen=await create('set_teen'),adult=await create('set_adult')
  const gid=(await call(school,'createClass',{label:'海豹小队',target:teacher.user.id})).id
  for(const [age,member] of [kid,teen,adult].entries()){
    await update(member,{age})
    const {code}=await call(member,'code',{kind:'class'})
    await call(teacher,'bind',{gid,code})
    const request=(await call(member,'relations')).requests.find(r=>r.gid===gid)
    await call(member,'resolveLink',{target:request.id,approve:true})
  }
  await update(teen,{custom:[own]})
  const invalids=[null,{},['x'],[null],[[1,2,3,4,5]],[[...rows[0]]],Array(12).fill(rows[1]),
    [['x ___','a','b','c','<script>']],[['she ___','a',' a ','b','...']],[['___ and ___','a','b','c','...']],
    [[rows[1][0],'x','y','z',' '.repeat(500)]],[['x ___','a','b','c','x'.repeat(1001)]]]
  for(const bad of invalids) {
    await update(teen,{custom:[{...own,questions:bad}]},400)
    await call(author,'lesson',{...draft,questions:bad},400)
  }
  await update(teen,{custom:[own,own]},400)
  await update(teen,{custom:[{...own,id:0}]},400)
  await update(teen,{custom:[{...own,lang:'ar'}]},400)
  await call(author,'lesson',{...draft,minAge:3},400)
  await call(author,'lesson',{...draft,questions:[[...rows[1].slice(0,4),'teacher@example.org']]},400)
  await call(teacher,'lesson',draft,403)
  assert.deepEqual((await me(teen)).state.body.custom,[own])
  assert(!JSON.stringify(await call(teacher,'class',{gid})).includes(own.v[0]))
  const data={gid,topics:[own.id],label:'辨认主语',perTopic:2,fresh:true}
  const preview=(p,code=200)=>call(teacher,'assignmentPreview',p,code)
  const publish=(p,plan,code=200)=>call(teacher,'publishAssignment',{...p,proof:plan.proof},code)
  const work=s=>call(s,'work')
  await preview(data,409)
  console.log('PASS invalid and duplicate questions, contact moderation, profile isolation and refusal to assign personal sets')
  const topic=(await call(author,'lesson',draft)).id
  const current=async()=> (await call(ops,'panel')).lessons.find(l=>l.id===topic)
  const approve=(record,state=true)=>call(ops,'publish',{...revision(record),live:state})
  const submit=(actor,item,answer,code=200)=>call(actor,'submit',{wid:item.id,answer,sets:true},code)
  const first=await current()
  const assignment={...data,topics:[topic]}
  await preview(assignment,409)
  assert.equal((await lessons(teen)).length,0)
  await call(author,'publish',{...revision(first),live:true},403)
  await approve(first)
  assert.deepEqual((await lessons(teen))[0].questions,questions)
  assert.equal((await lessons(kid)).length,0)
  const a=await preview(assignment)
  assert.deepEqual(a.recipients.map(x=>x.count),[0,2,2])
  assert.equal(a.points[0].revision,first.revision)
  assert.equal(a.points[0].minAge,1)
  await call(teacher,'assign',assignment,409)
  const older=await current()
  await call(author,'lesson',{...revision(older),level:'A1',v},409)
  const next={...draft,questions:[questions[1],questions[0],questions[2]]}
  await call(author,'lesson',{...revision(older),...next})
  const waiting=await current()
  assert.equal(waiting.liveRevision,first.revision)
  assert.deepEqual(waiting.currentQuestions,questions)
  assert.deepEqual(waiting.questions,next.questions)
  assert.deepEqual((await lessons(teen))[0].questions,questions)
  await approve(waiting)
  await publish(assignment,a,409)
  const b=await preview(assignment)
  assert.notEqual(b.proof,a.proof)
  const sent=await publish(assignment,b)
  assert.equal(sent.deliveries,4)
  assert.equal((await publish(assignment,b)).replayed,true)
  assert.equal((await work(kid)).length,0)
  const pending=await work(teen)
  assert.equal(pending.length,2)
  assert.equal(new Set(pending.map(x=>x.q)).size,2)
  for(const item of pending)assert(!item.answer&&!item.key&&!item.why)
  const wrong=pending[0],right=pending[1],before=rows.find(r=>r[0]===wrong.q)
  await submit(kid,wrong,before[1],403)
  const answer=await submit(teen,wrong,before[2])
  assert.equal(!!answer.correct,false)
  assert.equal(answer.key,key(before))
  assert.equal(answer.multi,true)
  const redo=await call(teen,'retryWork',{wid:wrong.id})
  assert(!pending.some(x=>x.q===redo.question))
  const original={gid,wid:wrong.id}
  const inspect=(await call(teacher,'teachingDetail',original)).items[0]
  assert.equal(inspect.question,wrong.q)
  const drill={...original,key:inspect.key,choice:6,includeFixed:false,due:null}
  const proposed=await call(teacher,'followupPreview',drill)
  assert.deepEqual(proposed.recipients.map(p=>p.id),[teen.user.id])
  assert.equal(proposed.questions.length,1)
  assert.ok(![...pending.map(x=>x.q),redo.question].includes(proposed.questions[0].question))
  const publishDrill=()=>call(teacher,'publishFollowup',{...drill,proof:proposed.proof},409)
  const other={...draft,minAge:2,v:[...v.slice(0,4),'We ___ aboard.','are','is','am','We 用 are。'],
    questions:[['I ___ at sea.','am','is','are','I 用 am。']]}
  await call(author,'lesson',{...revision(await current()),...other})
  const replacement=await current()
  await approve(replacement)
  await publishDrill()
  const replaced=await call(teacher,'teachingDetail',original)
  assert.match(replaced.reason,/换版/)
  assert.equal(replaced.items[0].question,wrong.q)
  assert.equal(replaced.items[0].canProject,false)
  assert.equal((await work(teen)).length,0)
  assert.equal((await lessons(teen)).length,0)
  await submit(teen,right,rows.find(q=>q[0]===right.q)[1],403)
  const olderAdult=await work(adult)
  assert.deepEqual(olderAdult.map(x=>x.q),pending.map(x=>x.q))
  assert.equal((await preview(assignment)).students,1)
  const correct=rows.find(q=>q[0]===olderAdult[0].q)
  const result=await submit(adult,olderAdult[0],correct[1])
  assert(result.correct)
  assert.equal(result.why,correct[4])
  assert.equal((await me(adult)).state.body.review[topic].days[result.day].t,2)
  await approve(await current(),false)
  assert.equal((await work(adult)).length,0)
  await preview(assignment,409)
  assert.equal((await call(adult,'mySubmissions')).items[0].answer,correct[1])
  await publishDrill()
  await call(teacher,'teachingBoard',{...original,key:inspect.key,reveal:true},409)
  await call(author,'restoreLesson',{...revision(await current()),source:first.revision})
  const back=await current()
  assert.deepEqual(back.questions,draft.questions)
  assert.equal(back.minAge,1)
  await approve(back)
  const fixed=await call(teen,'correctWork',{wid:wrong.id,attempt:redo.attempt,answer:rows.find(q=>q[0]===redo.question)[1],sets:true})
  assert(fixed.correct)
  const again=await submit(teen,right,rows.find(q=>q[0]===right.q)[1])
  assert(again.correct)
  assert.equal((await call(teen,'mySubmissions')).items.find(x=>x.id===wrong.id).last.question,redo.question)
  await update(teen,{age:0})
  assert.equal((await lessons(teen)).length,0)
  await update(teen,{age:1})
  const single=(await call(author,'lesson',{v,level:'A1'})).id
  const singleDraft=(await call(ops,'panel')).lessons.find(l=>l.id===single)
  await approve(singleDraft)
  await preview({...data,topics:[single]},400)
  const one={...data,topics:[single],perTopic:1}
  const singlePlan=await preview(one)
  assert.equal(singlePlan.students,3)
  await publish(one,singlePlan)
  const kidItem=(await work(kid))[0]
  assert.equal(kidItem.topic,single)
  await submit(kid,kidItem,v[6])
  await call(kid,'retryWork',{wid:kidItem.id},409)
  const only={gid,wid:kidItem.id}
  const oneKey=(await call(teacher,'teachingDetail',only)).items[0].key
  const noOther={...only,key:oneKey,choice:0,includeFixed:false,due:null}
  const noPlan=await call(teacher,'followupPreview',noOther)
  assert.equal(noPlan.skipped.exhausted,1)
  assert.deepEqual(noPlan.questions,[])
  await call(teacher,'publishFollowup',{...noOther,proof:noPlan.proof},409)
  console.log('PASS teaching review respects frozen extensions, reserved correction questions, publication changes, retired courses and exhausted sets')
  console.log('PASS approved sets, version-bound publication, mixed-age recipients, immutable grades, withdrawal, restoration and correction from the assigned bank')
  if(process.argv.includes('--browser')){
    const {ui}=await import('./lesson-set-ui.mjs')
    await ui({root,password,teacher,author,ops,teen,adult,topic,gid,own,call,create})
  }
  await stop()
  await start()
  if(process.argv.includes('--browser')){
    assert.equal((await lessons(teen)).some(x=>x.id===topic),false)
    await update(teen,{age:1})
  }
  assert.deepEqual((await lessons(teen)).find(x=>x.id===topic).questions,questions)
  assert.equal((await call(teen,'mySubmissions')).items.find(x=>x.id===wrong.id).last.question,redo.question)
  const backup=join(directory,'verified.db'),restore=join(directory,'restore')
  await snapshot('backup',join(dir,'island.db'),backup)
  mkdirSync(restore)
  const report=await snapshot('restore',backup,join(restore,'island.db'))
  assert.equal(report.verifiedTables,47)
  await stop()
  await start(restore)
  const recovered=await login(teen.user.login)
  assert.deepEqual((await lessons(recovered)).find(x=>x.id===topic).questions,questions)
  assert.equal((await call(recovered,'mySubmissions')).items.find(x=>x.id===wrong.id).last.question,redo.question)
  const broken=new DatabaseSync(backup)
  broken.prepare("UPDATE lesson_versions SET questions='[[1]]' WHERE revision=?").run(first.revision)
  broken.close()
  assert.throws(()=>checkSnapshot(backup),/课程题组/)
  console.log('PASS restart, isolated restore, original corrected answers and refusal of a malformed set in a backup')
}finally{
  await stop()
  rmSync(directory,{recursive:true,force:true})
}
