// Synthetic local users. Real HTTP handlers, isolated clock and temporary database.
import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync,copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {prepareRollback,schemaVersion} from './schema-upgrade.mjs'
import {checkSnapshot,snapshot} from './snapshot.mjs'
const day=86400000
const dir=mkdtempSync(join(tmpdir(),'luming-community-'))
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
async function main(){
  await start()
  const admin=await login('admin')
  const create=async(name,role='student',minor=false)=>{
    const data=await api(null,'register',{login:name,password,accept:true,role:role==='parent'?'parent':'student',minor})
    if(['student','parent'].includes(role))return data
    await api(admin,'access',{target:data.user.id,active:true,role})
    return login(name)
  }
  const ops=await create('safety_ops','ops'),second=await create('second_ops','ops')
  const finance=await create('safety_cash','finance'),guardian=await create('guardian_bay','parent')
  const a=await create('target_bay'),b=await create('peer_bay'),c=await create('another_bay')
  const hour=3600000
  const page=(user,status='open',before)=>api(user,'reviewQueue',{status,before})
  const queue=(user,status='open',before)=>api(user,'appealQueue',{status,before})
  const issue=(target,p={},expect=200,user=ops)=>api(user,'moderate',{target,decision:'confirmed',note:'内部核对依据甲',...p},expect)
  const notice=(user,id)=>api(user,'safetyNotice',{id})
  const appeal=(user,id,params={},expect=200)=>api(user,'appeal',{id,reason:'mistake',...params},expect)
  const read=(user,id,decided)=>api(user,'readSafety',{id,decided})
  const lift=(user,id,params={},expect=200)=>api(user,'resolveAppeal',{id,decision:'lift',answer:'not_proven',note:'内部复查结论乙',...params},expect)
  const report=async(user,subject,reason,gid)=>{
    await api(user,'report',gid?{gid,reason}:{target:subject.user.id,reason})
    return (await api(user,'myReports')).items.find(x=>gid?x.gid===gid:x.reason===reason).id
  }
  const friendCode=async user=>({code:(await api(user,'code',{kind:'friend'})).code})
  const play=(user,p={})=>api(user,'duel',{rounds:true,...p})
  const practice=(user,peer,p={})=>api(user,'friendDuel',{rounds:true,peer:peer.user.id,...p})
  const win=async(winner,opponent)=>{
    assert((await play(winner)).waiting)
    const game=await play(opponent)
    assert.equal(game.reason,'ranked')
    const db=new DatabaseSync(live,{readOnly:true})
    let answers
    try{
      answers=db.prepare('SELECT e.answer FROM arena_round_editions r JOIN arena_editions e ON e.id=r.edition WHERE gid=? ORDER BY n').all(game.id)
    }finally{db.close()}
    assert.equal(answers.length,5)
    let turn
    for(const user of [winner,opponent]){
      turn=await play(user)
      for(let round=1;round<=5;round++){
        const answer=turn.options.find(x=>(answers[round-1].answer===x)===(user===winner))
        assert(answer)
        turn=await play(user,{gid:game.id,round,answer})
      }
    }
    assert.equal(turn.done,true)
    return game.id
  }
  const rules=await api(admin,'arenaPolicy')
  await api(admin,'arenaSave',{...rules,fromHour:0,toHour:24,minorLimit:5,enabled:true})
  await api(admin,'configureSales',{enabled:true,revision:0})
  const order=await api(a,'order',{sku:'personal',key:'learning-safety'})
  await api(a,'pay',{oid:order.id})
  const initial=await api(a,'me')
  assert(initial.rights.personal)
  const policy={enabled:true,maxHours:48,revision:0}
  assert.deepEqual((await page(ops)).policy,{enabled:true,maxHours:168,revision:0})
  for(const user of [a,ops,finance,guardian])await api(user,'socialPolicy',policy,403)
  for(const user of [a,finance,guardian]){
    await api(user,'reviewQueue',{status:'open'},403)
    await api(user,'appealQueue',{status:'open'},403)
    await api(user,'reviewAppeal',{id:1},403)
    await lift(user,1,{},403)
  }
  for(const maxHours of [0,1.5,721,'3'])await api(admin,'socialPolicy',{...policy,maxHours},400)
  const revised=await api(admin,'socialPolicy',policy)
  assert.equal(revised.revision,1)
  await api(admin,'socialPolicy',policy,409)
  await api(b,'report',{target:a.user.id,reason:'联系 https://example.test'},400)
  const caseId=await report(b,a,'多次干扰配对')
  assert.equal(await report(b,a,'多次干扰配对'),caseId)
  const limit={measure:'limit',category:'disturbance',hours:24,revision:1}
  const remind={measure:'notice',category:'conduct',revision:1}
  await issue(caseId,{...limit,revision:0},409)
  await issue(caseId,{...limit,decision:'insufficient'},400)
  await issue(caseId,{...limit,hours:49},400)
  await issue(caseId,{...limit,hours:1.01},400)
  await issue(caseId,{...limit,category:'misc'},400)
  await issue(caseId,{...remind,hours:2},400)
  await issue(caseId,{...remind,note:'my.name@example.test'},400)
  await issue(caseId,limit,403,finance)
  assert.equal((await page(ops)).items.length,1)
  assert.deepEqual((await api(a,'mySafety')).items,[])
  const held=await api(admin,'socialPolicy',{...revised,enabled:false})
  await issue(caseId,{...limit,revision:held.revision},409)
  await issue(caseId)
  assert.equal((await api(a,'me')).safety.unseen,0)
  const ownCase=await report(ops,a,'回避本人的举报')
  assert(!(await page(ops)).items.some(x=>x.id===ownCase))
  await issue(ownCase,{},403)
  await issue(ownCase,{decision:'dismissed'},200,second)
  const enabled=await api(admin,'socialPolicy',{...held,enabled:true})
  limit.revision=remind.revision=enabled.revision
  console.log('PASS human-only measures, case rollback, contact filtering, policy revisions and reviewer conflict checks')
  const gid=await win(a,b)
  assert((await api(a,'rank')).some(x=>x.mine&&x.wins===1))
  const reported=await report(b,a,'本次对局有异常情况',gid)
  assert.equal(await report(b,a,'重复举报',gid),reported)
  assert.equal((await page(ops)).items[0].gid,gid)
  assert.equal((await api(b,'myReports')).items[0].target,null)
  await api(b,'requestFriend',await friendCode(a))
  const ticket=(await api(a,'relations')).friendRequests[0].id
  await api(a,'resolveFriend',{target:ticket,action:'accept'})
  await api(c,'requestFriend',await friendCode(a))
  const invitation=await friendCode(a)
  assert((await practice(a,b,{ack:gid})).waiting)
  const started=await practice(b,a,{ack:gid})
  assert.equal(started.reason,'friend')
  const attempts=await Promise.all([issue(reported,limit,null),issue(reported,limit,null)])
  assert.deepEqual(attempts.map(r=>r.status).sort(),[200,409])
  const id=attempts.find(r=>r.status===200).body.action
  assert(id>0)
  assert((await practice(b,a)).cancelled)
  assert((await play(a,{ack:started.id})).denied)
  assert.equal((await api(a,'arenaMine')).allowed,false)
  assert.equal((await api(b,'arenaReview',{missed:false})).items.length,1)
  assert.deepEqual(await api(a,'rank'),[])
  assert.deepEqual(await api(c,'rank'),[])
  const relations=await api(a,'relations')
  assert.equal(relations.friends.length,1)
  assert.equal(relations.friendRequests.length,0)
  assert.equal((await api(c,'relations')).friendRequests.length,0)
  assert.equal(relations.safety.until,at+day)
  await api(a,'code',{kind:'friend'},403)
  await api(a,'requestFriend',await friendCode(c),403)
  const limited=await api(a,'me')
  assert.deepEqual(limited.rights,initial.rights)
  assert.deepEqual(limited.state,initial.state)
  await api(a,'practice')
  assert.equal((await api(a,'billing')).rights.personal,true)
  console.log('PASS five-round real fixture, interrupted duel closed, invitations cleared, ranks hidden, learning and paid rights retained')
  const redacted=(d)=>{
    for(const k of ['uid','cid','target','reviewer','reporter','note','original','basis','gid','opponentScore','report'])
      assert(!Object.hasOwn(d,k)&&!Object.hasOwn(d.appeal||{},k),k)
    for(const s of ['内部核对依据甲','内部复查结论乙','本次对局有异常情况','peer_bay','safety_ops'])
      assert(!JSON.stringify(d).includes(s),s)
  }
  const open=await notice(a,id)
  assert(open.item.active&&open.item.unread&&open.unseen===1)
  redacted(open.item)
  for(const user of [b,c,ops,admin]){
    await api(user,'safetyNotice',{id},404)
    await api(user,'readSafety',{id},404)
    await appeal(user,id,{},404)
  }
  for(const detail of ['收件 test@example.test','www.example.test','特别\u202e说明','内容'.repeat(121)])
    await appeal(a,id,{detail},400)
  await appeal(a,id,{reason:'made_up'},400)
  const detail='两次网络中断，屏幕卡顿'
  const replies=await Promise.all([appeal(a,id,{detail}),appeal(a,id,{detail})])
  assert.deepEqual(replies[0],replies[1])
  assert.equal(replies[0].unseen,0)
  await appeal(a,id,{reason:'device'},409)
  const pending=await queue(second)
  assert.equal(pending.items.length,1)
  assert(!('detail' in pending.items[0]||'uid' in pending.items[0]))
  const appealId=pending.items[0].id
  assert.deepEqual((await queue(ops)).items,[])
  assert.equal((await queue(ops)).excluded,1)
  assert.equal((await api(admin,'panel')).pendingAppeals.available,1)
  await api(ops,'reviewAppeal',{id:appealId},403)
  await lift(ops,appealId,{},403)
  await lift(second,appealId,{answer:'applies'},400)
  const evidence=(await api(second,'reviewAppeal',{id:appealId})).item
  assert.equal(evidence.detail,detail)
  assert.equal(evidence.gid,gid)
  assert.equal(evidence.original,ops.user.id)
  assert(evidence.subjectScore>evidence.opponentScore)
  const extraId=(await issue(await report(c,a,'另一条情况'),{...limit,hours:2})).action
  assert((await notice(a,extraId)).item.active)
  await read(a,extraId)
  await setTime(at+2000)
  const race=await Promise.all([lift(second,appealId,{},null),lift(admin,appealId,{},null)])
  assert.deepEqual(race.map(x=>x.status).sort(),[200,409])
  const decider=race.find(x=>x.status===200).body.item.reviewer
  assert.equal((await queue(second)).available,0)
  assert.equal((await queue(second,'closed')).items.length,1)
  assert.equal((await queue(ops,'closed')).items.length,0)
  const staleRead=await read(a,id,null)
  assert.equal(staleRead.unseen,1)
  assert.equal(staleRead.item.active,false)
  assert.equal(staleRead.item.appeal.decision,'lift')
  assert.equal(staleRead.until,open.item.created+2*hour)
  redacted(staleRead.item)
  assert.equal((await read(a,id,staleRead.item.appeal.decided)).unseen,0)
  const summary=(await api(b,'myReports')).items.find(x=>x.id===reported)
  assert.equal(summary.decision,'reversed')
  for(const field of ['category','answer','detail','hours','until','note','reviewer','uid'])assert(!(field in summary))
  assert.equal((await api(a,'arenaMine')).allowed,false)
  const secondRequest=await appeal(a,extraId,{reason:'device'})
  const nextId=(await queue(second)).items[0].id
  await lift(second,nextId,{decision:'uphold',answer:'verified'})
  assert((await notice(a,extraId)).item.active)
  assert.equal(secondRequest.item.appeal.decision,null)
  await setTime(staleRead.until-1)
  assert.equal((await api(a,'arenaMine')).allowed,false)
  await setTime(staleRead.until)
  assert.equal((await api(a,'arenaMine')).allowed,true)
  assert((await api(a,'rank')).some(x=>x.mine&&x.wins===1))
  assert.equal((await notice(a,extraId)).item.active,false)
  assert.deepEqual((await api(a,'relations')).friendRequests,[])
  assert.notEqual((await api(c,'requestFriend',invitation,null)).status,200)
  const exportFile=await api(a,'exportPortfolio',{password})
  assert.equal(exportFile.socialNotices.length,2)
  exportFile.socialNotices.forEach(redacted)
  assert.equal(exportFile.socialNotices[1].appeal.detail,detail)
  assert.deepEqual((await api(b,'exportPortfolio',{password})).socialNotices,[])
  console.log('PASS independent appeals, double submit and review race, overlap, exact expiry, stale unread state and private exports')
  const kids=[await create('kid_bay','student',true),await create('kid_bay_two','student',true)]
  for(const kid of kids){
    const {code}=await api(kid,'code',{kind:'family'})
    await api(guardian,'bind',{code})
    const request=(await api(kid,'relations')).requests[0].id
    await api(kid,'resolveLink',{target:request,approve:true})
    const target=kid.user.id
    const {revision}=await api(guardian,'arenaGuard',{target})
    await api(guardian,'arenaSet',{target,revision,daily:3})
  }
  const [kid,otherKid]=kids
  const minorGame=await win(kid,otherKid)
  await api(otherKid,'report',{target:kid.user.id,reason:'直接选择账号'},403)
  await api(b,'report',{target:kid.user.id,reason:'直接选择账号'},403)
  assert.deepEqual(await api(guardian,'sessionCheck',{safety:true}),{active:true})
  assert.deepEqual(await api(kid,'sessionCheck'),{active:true})
  assert.deepEqual((await api(kid,'sessionCheck',{safety:true})).safety,(await api(kid,'me')).safety)
  const minorRecord=await report(otherKid,kid,'对局中干扰',minorGame)
  const childNotice=(await issue(minorRecord,remind)).action
  assert((await api(kid,'arenaMine')).allowed)
  await appeal(kid,childNotice,{detail:'未成年不应提交'},400)
  await api(guardian,'safetyNotice',{id:childNotice},404)
  await appeal(guardian,childNotice,{},404)
  const chosen=await appeal(kid,childNotice,{reason:'context'})
  assert.equal(chosen.item.appeal.detail,'')
  assert.equal(chosen.item.active,false)
  assert.equal((await api(second,'reviewAppeal',{id:(await queue(second)).items[0].id})).item.detail,'')
  assert(!JSON.stringify((await api(guardian,'relations')).children).includes('socialNotices'))
  const childLimit=await issue(await report(kid,otherKid,'请求复核对局记录',minorGame),limit)
  const guard=await api(guardian,'arenaGuard',{target:otherKid.user.id})
  assert(!guard.allowed&&!('socialHold' in guard)&&!guard.reason.includes('社交'))
  assert((await api(otherKid,'arenaMine')).socialHold)
  await read(otherKid,childLimit.action)
  console.log('PASS minor match-only reporting, preset appeals, family privacy and reminder without restriction')
  const noticeIds=[]
  for(let i=0;i<12;i++){
    const cid=await report(c,b,'样本记录 '+i)
    const action=(await issue(cid,remind)).action
    noticeIds.unshift(action)
    if(i!==0)await appeal(b,action,{reason:'device'})
  }
  const firstPage=await api(b,'mySafety')
  assert.equal(firstPage.items.length,10)
  const rest=await api(b,'mySafety',{before:firstPage.next})
  assert.deepEqual(firstPage.items.concat(rest.items).map(x=>x.id),noticeIds)
  assert.equal(rest.next,null)
  const allAppeals=await queue(admin)
  assert.equal(allAppeals.available,12)
  const older=await queue(admin,'open',allAppeals.next)
  assert.equal(older.items.length,2)
  assert.equal(new Set([...allAppeals.items,...older.items].map(x=>x.id)).size,12)
  assert.equal((await queue(ops)).excluded,12)
  const from=await create('leaving_peer'),to=await create('leaving_owner')
  const anonymized=await report(from,to,'注销前的现场信息')
  const deletedId=(await issue(anonymized,remind)).action
  await appeal(to,deletedId,{detail:'申诉人保留自己的说明'})
  const deletedReview=(await queue(second)).items[0].id
  await api(from,'erase',{password,confirm:'leaving_peer'})
  const kept=(await api(second,'reviewAppeal',{id:deletedReview})).item
  assert.equal(kept.report,'已移除个人说明')
  assert.equal(kept.basis,'已移除个人说明')
  assert.equal(kept.detail,'申诉人保留自己的说明')
  await lift(second,deletedReview)
  await api(to,'erase',{password,confirm:'leaving_owner'})
  const deleted=(await api(second,'reviewAppeal',{id:deletedReview})).item
  assert.equal(deleted.note,'已移除个人说明')
  assert.equal(deleted.detail,'')
  const fresh=await create('leaving_owner')
  assert.notEqual(to.user.id,fresh.user.id)
  assert.deepEqual((await api(fresh,'mySafety')).items,[])
  const restored=join(dir,'verified.db'),bad=join(dir,'changed.db')
  const checked=await snapshot('restore',live,restored)
  assert.equal(checked.verifiedTables,47)
  const db=new DatabaseSync(restored)
  try{
    assert.equal(db.prepare('PRAGMA user_version').get().user_version,schemaVersion)
    assert.throws(()=>db.prepare("UPDATE social_actions SET hours=0 WHERE id=?").run(id),/frozen/)
    assert.throws(()=>db.prepare("UPDATE social_appeals SET reviewer=? WHERE id=?").run(ops.user.id,appealId),/already decided/)
    assert.equal(db.prepare('SELECT count(*) n FROM audit WHERE op=? AND target=?').get('resolveAppeal',String(appealId)).n,1)
    assert.equal(db.prepare('SELECT count(*) n FROM audit WHERE op=? AND target=?').get('socialAction',String(id)).n,1)
    for(const target of [8,9])assert.throws(()=>prepareRollback(db,target),/旧服务不能处理社交/)
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  }finally{db.close()}
  copyFileSync(restored,bad)
  const changed=new DatabaseSync(bad)
  changed.prepare('UPDATE case_review SET reviewer=? WHERE cid=?').run(decider,reported)
  changed.close()
  assert.throws(()=>checkSnapshot(bad),/社交处理/)
  await assert.rejects(snapshot('restore',bad,join(dir,'refused.db')),/社交处理/)
  console.log('PASS social inbox pagination, erasure ownership, re-registration, independent restore and conflicting decision rejection')
  if(process.argv.includes('--browser')){
    const {communityUI}=await import('./community-ui.mjs')
    await communityUI({root,api,create,ops,second,password,report,remind,issue})
  }
  limit.revision=remind.revision
  const startAt=(await notice(b,noticeIds.at(-1))).item.created
  await setTime(at+5000)
  const earlier=(await issue(await report(c,a,'申诉时效'),{...limit,hours:1})).action
  const last=(await notice(a,earlier)).item.deadline
  await setTime(startAt+30*day)
  const again=await login('peer_bay')
  await appeal(again,noticeIds.at(-1),{},409)
  await appeal(again,noticeIds[0],{reason:'device'})
  await setTime(last-1)
  const original=await login('target_bay')
  const late=await appeal(original,earlier,{reason:'context'})
  assert(!late.item.active)
  assert.equal(late.item.deadline,last)
  await setTime(last)
  assert.equal((await appeal(original,earlier,{reason:'context'})).item.appeal.created,last-1)
  console.log('PASS thirty-day private appeal deadline, expired limit still reviewable and idempotent retry after deadline')
}
try{await main()}finally{await stop();rmSync(dir,{recursive:true,force:true})}
