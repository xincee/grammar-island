import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {execFileSync,fork} from 'node:child_process'
import {once} from 'node:events'
import {createHash,randomBytes} from 'node:crypto'
import {mkdtempSync,readFileSync,readdirSync,rmSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {checkSnapshot,snapshot} from './snapshot.mjs'
import {schemaVersion} from './schema-upgrade.mjs'
// Run only our previously verified reference service. Never use a user's live database.
const old=resolve(process.argv[2]||'releases/LumingXueyu-1.0.35-local-private.zip')
const sources={
  '1eb29168cb59436e4a8b8e889d0fa7681f084278297de192bcd8aa458cf686ec':[10,'1.0.35'],
  '2083a15a988e261adf5a9ed2869847573a32331007da43bea79dc5023547ab89':[11,'1.0.37'],
  'd74f37391d7c967dc296260d1789c4308ec34b30c33b1c0b6d664fc370774d4c':[12,'1.0.39'],
  '88128cb86905423b533f5382df131fa31c777abc27042a5c11d3353b1add6a52':[13,'1.0.40'],
  '2a1890229cc0de7ada598fd123d0d69ac48ccfcd28394dd40dd03993941e7c89':[14,'1.0.41'],
  'a843666478f6fd3e024822ae07764b82e9f95e25429427d8e0fa72582debc285':[15,'1.0.42'],
  'c1ca055044c4b29559001412ac7c586693e55e27a817fd39a93c6b197a67296a':[16,'1.0.43'],
  'b3194eb8af27e7fc71fcdff9b137bb43023af2f20c509bbb4314104a1beedba3':[17,'1.0.44'],
  'd6978e25848c94aba653d002075a40b63a74e23c125f5a388892fe4cda291d79':[17,'1.0.45']
}
const source=sources[createHash('sha256').update(readFileSync(old)).digest('hex')]
assert(source,'reference archive mismatch')
const [from,label]=source
const tmp=mkdtempSync(join(tmpdir(),'luming-service-test-'))
const previous=join(tmp,'v35'),data=join(tmp,'staged'),live=join(data,'island.db'),restored=join(tmp,'restored')
const password=randomBytes(20).toString('hex')
let running,url
async function start(root,dir=data){
  running=fork(join(root,'server.mjs'),[],{cwd:root,env:{DATA:dir,ADMIN_PASSWORD:password,HOST:'127.0.0.1',PORT:'0',TEST_PAY:'1'}})
  const [address]=await Promise.race([once(running,'message'),once(running,'exit').then(()=>{throw Error('preview stopped')})])
  url='http://127.0.0.1:'+address.port+'/api'
}
async function stop(){
  if(!running||running.exitCode!==null||running.signalCode)return
  const exit=once(running,'exit');running.kill();await exit
}
async function call(who,op,p={},expected=200){
  const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(who?.token||'')},body:JSON.stringify({...p,op})})
  const value=await res.json()
  assert.equal(res.status,expected,op+' '+(value.error||''))
  return value
}
const login=name=>call(null,'login',{login:name,password})
function raw(file){
  const db=new DatabaseSync(file,{readOnly:true})
  try{
    const records=['users','state','work','work_batch','work_editions','work_versions','work_question','work_answers','submission','school_terms','class_entry','orders','ledger','links','profile_namespace']
    if(from>=14)records.push('social_actions','social_appeals')
    if(from>=15)records.push('work_followups','work_target')
    if(from>=16)records.push('quiet_hours')
    const h=createHash('sha256')
    for(const table of records)for(const row of db.prepare('SELECT '+(table==='work_versions'?'wid,edition':'*')+' FROM '+table+' ORDER BY rowid').iterate())h.update(JSON.stringify(row)+'\n')
    return h.digest('hex')
  }finally{db.close()}
}
try{
  mkdirSync(previous,{mode:0o700})
  execFileSync('unzip',['-qq',old,'*.mjs','seed.json','schema.sql','assets/*.js','package.json','-d',previous])
  await start(previous)
  const admin=await login('admin')
  let oldUnpaid,oldReceipts
  if(from>=12){
    await call(admin,'configureSales',{enabled:true,revision:0})
    for(const key of ['paid-old','refunded-old','waiting-old']){
      const item=await call(admin,'order',{key,sku:'personal'})
      if(key==='waiting-old'){oldUnpaid=item;continue}
      await call(admin,'pay',{oid:item.id})
      if(key==='refunded-old')await call(admin,'refund',{oid:item.id})
    }
    oldReceipts=await call(admin,'orders')
  }
  async function add(name,role='student'){
    const member=await call(null,'register',{login:name,role:'student',password,minor:role==='student',accept:true})
    if(role==='student')return member
    await call(admin,'access',{target:member.user.id,role,active:true})
    return login(name)
  }
  const school=await add('old_school','school'),teacher=await add('old_teacher','teacher'),kid=await add('old_child')
  const ops=await add('old_ops','ops')
  let named,reviewId,oldSafety
  if(from>=13){
    named=await call(null,'register',{login:'old_adult',role:'student',password,minor:false,accept:true})
    await call(admin,'report',{target:named.user.id,reason:'旧版待处理记录'})
    reviewId=(await call(ops,'reviewQueue',{status:'open'})).items[0].id
    const decision=await call(ops,'moderate',{target:reviewId,decision:'confirmed',note:'旧版结案依据',
      ...(from>=14?{measure:'limit',category:'disturbance',hours:24,revision:0}:{})})
    if(from>=14){
      await call(named,'appeal',{id:decision.action,reason:'mistake',detail:'模拟报告，申请重新核对'})
      oldSafety=(await call(named,'mySafety')).items
      assert.equal(oldSafety.length,1)
      assert.ok(oldSafety[0].appeal)
    }
  }
  const single=['海边的风','Sea breeze','风是主语。','The wind blows.','The wind ___ every day.','blows','blow','blowing','主语是单数。']
  const existing=await call(admin,'lesson',{level:'A1',v:single})
  const original=(await call(ops,'panel')).lessons.find(x=>x.id===existing.id)
  await call(ops,'publish',{target:existing.id,revision:original.revision,actionVersion:original.actionVersion,live:true})
  const gid=(await call(school,'createClass',{label:'原班级',target:teacher.user.id})).id
  const {space}=await call(kid,'me')
  const body={name:'旧档案',coins:70,adopt:true,food:6,home:[0],seals:[0],items:[],done:{},days:{},marks:{},errors:{},custom:[{id:1632000000000,level:'A1',v:single}],plan:[0],count:3,age:from>=11?1:0,mode:'顺序推荐',wins:0}
  if(from>=17)body.starts={primary:[{day:new Date().toISOString().slice(0,10),at:Date.now(),key:'4-3-2-1',picks:'1300--11',v:1,form:1}]}
  await call(kid,'sync',{space,key:'old-test',version:0,body})
  const {code}=await call(kid,'code',{kind:'class'})
  await call(teacher,'bind',{code,gid})
  await call(kid,'resolveLink',{target:(await call(kid,'relations')).requests[0].id,approve:true})
  await call(teacher,'assign',{gid,label:'旧作业',topics:[0,159,500,1]})
  const before=await call(kid,'work')
  assert.deepEqual(before.map(q=>q.topic),[0,159,500,1])
  const firstGrades=[]
  for(const q of before.slice(0,2))firstGrades.push(await call(kid,'submit',{wid:q.id,answer:from>=15&&q.topic===0?'go':q.options[0]}))
  if(from>=11){
    const state=(await call(kid,'me')).state
    await call(kid,'sync',{space,key:'switch-age',version:state.version,body:{...state.body,age:0}})
  }
  let previousDrill
  if(from>=15){
    const wid=before[0].id,detail=await call(teacher,'teachingDetail',{gid,wid})
    assert.equal(detail.open,1)
    const plan={gid,wid,key:detail.items[0].key,choice:0,includeFixed:false,due:null}
    const {proof}=await call(teacher,'followupPreview',plan)
    const sent=await call(teacher,'publishFollowup',{...plan,proof})
    previousDrill=(await call(kid,'work')).find(q=>q.id===sent.wid)
    assert.ok(previousDrill&&previousDrill.topic===0)
  }
  let windows={arena:[],mic:[],tutor:[]}
  if(from>=16){
    const parent=await add('old_guardian','parent')
    const {code}=await call(kid,'code',{kind:'family'})
    await call(parent,'bind',{code})
    const req=(await call(kid,'relations')).requests.find(x=>x.kind==='family')
    await call(kid,'resolveLink',{target:req.id,approve:true})
    for(const [actor,scope,features,from,until] of [[admin,'platform',['mic'],740,790],[parent,'family',['mic','tutor'],1320,420]]){
      const target=scope==='platform'?{scope}:{scope,target:kid.user.id}
      const {version}=await call(actor,'quietSettings',target)
      const opts={...target,version,rules:[{features,from,until,days:[1,2,3,4,5]}]}
      const {proof}=await call(actor,'quietPreview',opts)
      await call(actor,'saveQuietHours',{...opts,proof})
    }
    windows=(await call(kid,'myQuietHours')).spans
    assert.ok(windows.mic.length>windows.tutor.length&&windows.tutor.length>0)
  }
  const past=(await call(kid,'mySubmissions')).items
  const summary=await call(kid,'me')
  await stop()
  assert.equal(checkSnapshot(live).version,from)
  const fingerprint=raw(live)
  const backups=join(data,'backups')
  if(from===schemaVersion){
    // No automatic migration is expected. Verify an ordinary offline backup
    // of the last release and make sure neither server start rewrites it.
    mkdirSync(backups,{recursive:true,mode:0o700})
    await snapshot('backup',live,join(backups,'before-update.db'))
    assert.deepEqual(summary.state.body.starts,body.starts)
  }
  await start(process.cwd())
  const files=readdirSync(backups)
  assert.equal(files.length,1)
  const saved=join(backups,files[0])
  assert.equal(checkSnapshot(saved).version,from)
  assert.equal(checkSnapshot(live).version,schemaVersion)
  assert.equal(raw(saved),fingerprint)
  assert.equal(raw(live),fingerprint)
  const after=await call(kid,'me')
  if(oldReceipts){
    const history=await call(admin,'orders')
    if(from<13){
      assert.deepEqual(history.map(({due,closed,offer,...o})=>o),oldReceipts)
      assert(history.every(o=>o.due===null&&o.closed===null&&o.offer===0))
    }else assert.deepEqual(history,oldReceipts)
    const replay=await call(admin,'order',{key:'waiting-old',sku:'personal'})
    assert.equal(replay.id,oldUnpaid.id)
    if(from<13)assert(replay.legacy&&replay.due===null)
    else assert(!replay.legacy&&oldUnpaid.due>0&&replay.due===oldUnpaid.due)
    assert.equal((await call(admin,'cancelOrder',{oid:oldUnpaid.id})).status,'cancelled')
    await call(admin,'pay',{oid:oldUnpaid.id},409)
    assert.equal((await call(admin,'reconcileOrders',{page:0})).mismatch,0)
    if(from>=13){
      const oldCase=(await call(ops,'reviewQueue',{status:'closed'})).items.find(x=>x.id===reviewId)
      assert.equal(oldCase.decision,'confirmed')
      assert.equal((await call(named,'arenaMine')).allowed,from<14)
      if(from>=14){
        assert.ok(oldCase.action)
        assert.deepEqual((await call(named,'mySafety')).items,oldSafety)
        assert.equal((await call(ops,'appealQueue',{status:'open'})).excluded,1)
        const analysis=await call(teacher,'teachingDetail',{gid,wid:before[0].id})
        assert.equal(analysis.answered,1)
        assert.equal(analysis.items[0].question,firstGrades[0].question)
        assert.equal(analysis.right,firstGrades[0].correct)
        assert.equal(analysis.items[0].followups.length,from>=15?1:0)
        console.log('PASS v14 suspended play, pending appeal, original assignment question and grade preserved on upgrade')
      }else{
        assert.equal(oldCase.action,null)
        assert.equal((await call(named,'mySafety')).items.length,0)
        console.log('PASS v13 frozen checkout and prior report were preserved without retroactive restriction')
      }
    }else console.log('PASS pre-13 payment history preserved, no retroactive expiry, old request replay, close and ledger')
  }
  assert.equal(after.space,space)
  assert.deepEqual(after.lessons[0].questions,[])
  assert.deepEqual(JSON.parse(after.lessons[0].body),single)
  const draft=(await call(ops,'panel')).lessons[0]
  assert.deepEqual(draft.questions,[])
  assert.deepEqual(draft.currentQuestions,[])
  const additional=[['The birds ___ above the sea.','fly','flies','flying','复数用动词原形。']]
  await call(admin,'lesson',{target:existing.id,revision:draft.revision,actionVersion:draft.actionVersion,level:'A1',v:single,questions:additional})
  const pending=(await call(ops,'panel')).lessons[0]
  assert.equal(pending.liveRevision,original.revision)
  assert.deepEqual((await call(kid,'me')).lessons[0].questions,[])
  await call(ops,'publish',{target:existing.id,revision:pending.revision,actionVersion:pending.actionVersion,live:true})
  assert.deepEqual(after.state,summary.state)
  const active=await call(kid,'work')
  assert.deepEqual(active.filter(q=>q.topic!==0).map(q=>[q.topic,q.pos,q.total]),[[1,2,2]])
  assert.deepEqual((await call(kid,'myQuietHours')).spans,windows)
  if(previousDrill){
    assert.deepEqual(active.find(q=>q.id===previousDrill.id),previousDrill)
    console.log('PASS v15 targeted practice, frozen question and family defaults retained on upgrade')
  }
  await call(kid,'submit',{wid:before[2].id,answer:before[2].options[0]},403)
  const history=(await call(kid,'mySubmissions')).items
  assert.deepEqual(history.map(x=>x.question),past.map(x=>x.question))
  assert.equal(history.find(x=>x.topic===159).paused,true)
  assert.equal(history.find(x=>x.topic===159).canRetry,false)
  const review=await call(teacher,'reviewClasswork',{gid,wid:before[0].id})
  const {id,revision,attempt}=review.students[0]
  await call(teacher,'sendClassFeedback',{gid,wid:before[0].id,code:'steady',targets:[{id,revision,attempt}]})
  await stop()
  await start(process.cwd())
  assert.equal((await call(kid,'myClassFeedback')).unread,1)
  assert.deepEqual((await call(kid,'me')).lessons[0].questions,additional)
  assert.deepEqual(readdirSync(backups).filter(x=>!x.endsWith('-shm')&&!x.endsWith('-wal')),files)
  await stop()
  console.log('PASS '+label+' service database v'+from+(from===schemaVersion?' opened without migration, verified backup and retained placement results':' upgraded with verified pre-upgrade backup')+', unchanged original records, route guard, retained submissions and feedback after restart')
  const report=await snapshot('restore',saved,join(restored,'island.db'))
  assert.equal(report.fromVersion,from)
  assert.equal(report.version,schemaVersion)
  assert.equal(report.verifiedTables,47)
  await start(process.cwd(),restored)
  await call(kid,'me',{},401)
  const recovered=await login(kid.user.login)
  if(oldReceipts){
    const recoveredAdmin=await login('admin')
    const history=await call(recoveredAdmin,'orders')
    assert.deepEqual(from<13?history.map(({due,closed,offer,...o})=>o):history,oldReceipts)
    if(from>=13){
      const nurse=await login('old_ops'),member=await login('old_adult')
      assert.equal((await call(nurse,'reviewQueue',{status:'closed'})).items.find(x=>x.id===reviewId).decision,'confirmed')
      assert.deepEqual((await call(member,'mySafety')).items,oldSafety||[])
      assert.equal((await call(member,'arenaMine')).allowed,from<14)
    }
    assert.equal((await call(recoveredAdmin,'me')).sales.enabled,false)
  }
  assert.deepEqual((await call(recovered,'me')).state,summary.state)
  assert.deepEqual((await call(recovered,'me')).lessons[0].questions,[])
  const homework=await call(recovered,'work')
  assert.deepEqual(homework.map(q=>q.topic).sort(),previousDrill?[0,1]:[1])
  assert.deepEqual((await call(recovered,'myQuietHours')).spans,windows)
  if(from>=16)console.log('PASS v'+from+' saved family and platform calendars survive upgrade and isolated restoration')
  if(previousDrill)assert.deepEqual(homework.find(q=>q.id===previousDrill.id),previousDrill)
  assert.equal((await call(recovered,'mySubmissions')).items.length,2)
  assert.equal((await call(recovered,'myClassFeedback')).unread,0)
  assert.equal(raw(saved),fingerprint)
  console.log('PASS independent v'+from+' restore invalidated prior sessions and retained learning state, assignment scope and historical outcomes')
}finally{await stop();rmSync(tmp,{recursive:true,force:true})}
