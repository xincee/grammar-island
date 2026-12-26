// Synthetic local users. Real HTTP handlers, isolated clock and temporary database.
import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {prepareRollback,schemaVersion} from './schema-upgrade.mjs'
import {checkSnapshot,snapshot} from './snapshot.mjs'
import {createServer} from 'node:http'
import Clock from './assets/time-slots.js'
const day=86400000,monday=Date.UTC(2026,11,20,16),on=(dayN,h,m=0,ms=0)=>monday+(dayN-1)*day+(h*60+m)*60000+ms
let endpoint
const dir=mkdtempSync(join(tmpdir(),'luming-quiet-'))
const live=join(dir,'island.db'),password=randomBytes(24).toString('hex')
let worker,root,at=on(1,8)
async function start(){
  const preload='let clock='+at+';Date.now=()=>clock;process.on("message",v=>{if(Number.isSafeInteger(v)){clock=v;process.send({clock})}})'
  worker=fork(resolve('server.mjs'),[],{
    env:{HOST:'127.0.0.1',PORT:'0',DATA:dir,ADMIN_PASSWORD:password,TEST_PAY:'1',MODEL_ENDPOINTS:JSON.stringify({FIXTURE:endpoint})},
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
let requests=0,gate
const stub=createServer(async(req,res)=>{
  for await(const _ of req){}
  requests++
  if(gate){gate.arrive();await gate.out}
  res.end(JSON.stringify({choices:[{message:{content:'A gull flies.'}}]}))
})
const all=[1,2,3,4,5,6,7],school=[1,2,3,4,5]
const rule=(from,until,features=Clock.features,days=all)=>({days,from,until,features})
const normalize=rules=>Clock.normalize(rules)
const interval=(rules,k='arena')=>Clock.intervals(rules,k)
function clockTest(){
  const night=rule(21*60,7*60),list=interval([night])
  assert.ok(Clock.valid([night]))
  assert.deepEqual(Clock.state(list,on(1,0)),{quiet:true,change:on(1,7)})
  assert.deepEqual(Clock.state(list,on(7,23,59,59999)),{quiet:true,change:on(8,7)})
  assert.deepEqual(Clock.state(list,on(1,6,59,59999)),{quiet:true,change:on(1,7)})
  assert.deepEqual(Clock.state(list,on(1,7)),{quiet:false,change:on(1,21)})
  assert.deepEqual(Clock.state([],on(1,9)),{quiet:false,change:null})
  assert.equal(Clock.weekday(on(7,13)),7)
  assert.equal(Clock.clock(on(4,23,35)),'23:35')
  assert.deepEqual(interval([rule(0,1440)]),[[0,10080]])
  assert.deepEqual(Clock.state([[0,10080]],on(1,0)),{quiet:true,change:null})
  const rules=[rule(1291,365),rule(360,472,['arena','tutor'],[1,3,4,5,6]),rule(784,931,['mic'],[7]),rule(1210,1291,['tutor'],[7]),rule(400,720,['arena'],[1,7]),rule(0,1440,['mic'],[4])]
  for(const k of Clock.features){
    const flags=Array(10080).fill(false)
    for(const r of rules)if(r.features.includes(k))for(const d of r.days)
      for(let n=r.from;n<r.until+(r.until<r.from?1440:0);n++)flags[((d-1)*1440+n)%10080]=true
    const spans=Clock.intervals(rules,k)
    const twice=flags.concat(flags),next=Array(20160).fill(null)
    for(let i=20158;i>=0;i--)next[i]=twice[i]!==twice[i+1]?i+1:next[i+1]
    for(let n=0;n<10080;n++){
      const mt=Clock.state(spans,monday+n*60000+13337)
      assert.deepEqual(mt,{quiet:flags[n],change:next[n]===null?null:monday+next[n]*60000})
      const d=Math.floor(n/1440)+1
      assert.equal(Clock.daily(spans,d).some(([a,b])=>a<=n%1440&&n%1440<b),flags[n])
    }
  }
  console.log('PASS 30240 feature-minute comparisons, Beijing day boundaries, Sunday rollover, adjacent intervals and all-week closure')
}
async function main(){
  clockTest()
  stub.listen(0,'127.0.0.1')
  await once(stub,'listening')
  endpoint={zone:'local',url:'http://127.0.0.1:'+stub.address().port}
  await start()
  const admin=await login('admin')
  const create=async(name,role='student',minor=false)=>{
    const data=await api(null,'register',{login:name,password,accept:true,role:role==='parent'?'parent':'student',minor})
    if(['student','parent'].includes(role))return data
    await api(admin,'access',{target:data.user.id,active:true,role})
    return login(name)
  }
  const kid=await create('quiet_pearl','student',true),other=await create('quiet_branch','student',true)
  const adult=await create('quiet_writer'),parent=await create('guardian_gull','parent'),second=await create('guardian_fish','parent')
  const staff=await create('quiet_staff','ops'),teacher=await create('quiet_school','teacher')
  const by=(child=kid)=>({scope:'family',target:child.user.id})
  const platform={scope:'platform'}
  const mine=(child=kid,more={},status=200)=>api(child,'myQuietHours',more,status)
  const lookup=(who=parent,target=by(),status=200)=>api(who,'quietSettings',target,status)
  async function propose(who,rules,target=by(),status=200){
    const {version}=await lookup(who,target)
    const payload={...target,version,rules}
    const preview=await api(who,'quietPreview',payload,status)
    return {...payload,proof:preview.proof}
  }
  const commit=(who,p,status=200)=>api(who,'saveQuietHours',p,status)
  const save=async(who,rules,target=by())=>commit(who,await propose(who,rules,target))
  const quiet=(r,k)=>Clock.state(r.spans[k],r.at).quiet
  const play=(child,ack)=>api(child,'duel',{rounds:true,ack})
  const canRecord=async(child=kid)=>api(child,'recordingPermission',{watch:true})
  const canAsk=async(child=kid)=>api(child,'aiPermissions',{watch:true})
  const ask=(child=kid,status=200)=>api(child,'ai',{key:randomBytes(10).toString('hex'),task:'talk',text:'A gull flies.'},status)
  async function link(child,who){
    const {code}=await api(child,'code',{kind:'family'})
    await api(who,'bind',{code})
    const req=(await api(child,'relations')).requests.find(r=>r.kind==='family')
    await api(child,'resolveLink',{target:req.id,approve:true})
  }
  async function authorize(child,who){
    const target=child.user.id
    const grant=async()=>(await api(who,'relations')).children.find(u=>u.id===target).consentVersion
    await api(who,'familyRecording',{target,consentVersion:await grant(),allow:true})
    await api(who,'familyAI',{target,consentVersion:await grant(),tasks:['talk','speech','essay']})
    const {revision}=await api(who,'arenaGuard',{target})
    await api(who,'arenaSet',{target,daily:5,revision})
  }
  const count=(op)=>{const db=new DatabaseSync(live,{readOnly:true});try{return db.prepare('SELECT count(*) n FROM audit WHERE op=?').get(op).n}finally{db.close()}}
  for(const user of [parent,admin,adult,teacher,staff])await mine(user,{},403)
  for(const user of [kid,adult,teacher,staff,parent])await lookup(user,platform,403)
  for(const user of [admin,kid,adult,teacher,staff,parent])await lookup(user,by(),403)
  await mine(kid,{target:other.user.id},400)
  await lookup(admin,{scope:'platform',target:kid.user.id},400)
  assert.deepEqual((await mine()).spans,{arena:[],tutor:[],mic:[]})
  await link(kid,parent);await link(kid,second);await link(other,parent)
  await lookup(second,by(other),403)
  assert.equal((await api(parent,'relations')).quietVersion,1)
  assert.equal((await api(admin,'panel')).quietVersion,1)
  assert.equal((await api(staff,'panel')).quietVersion,undefined)
  const evening=rule(21*60,420)
  const available=await lookup()
  for(const row of [null,{},[null],Array(9).fill(evening),[rule(60,60)],[rule('600',960)],[rule(800,1441)],[rule(-1,5)],[rule(1,0)],[rule(0,1440,[])],[rule(21,26,['ai'])],[rule(0,12,['tutor','tutor'])],[rule(0,12,['mic'],[1,1])],[rule(0,12,['arena'],[8])],[{...evening,extra:1}]]){
    await api(parent,'quietPreview',{...by(),version:available.version,rules:row},400)
  }
  assert.equal((await lookup()).version,available.version)
  await save(parent,[evening])
  assert.equal((await canRecord()).allowed,false)
  assert.deepEqual((await canAsk()).tasks,[])
  assert.equal((await api(kid,'arenaMine')).allowed,false)
  const stale=await propose(parent,[])
  await authorize(kid,parent);await authorize(kid,second);await authorize(other,parent)
  await commit(parent,stale,409)
  assert.ok((await canRecord()).allowed)
  assert.deepEqual((await canAsk()).tasks,['talk','essay','speech'])
  assert.ok((await api(kid,'arenaMine')).allowed)
  console.log('PASS family membership isolation, admin-only platform scope, invalid rules rejected and no schedule grants a permission')
  const a=await propose(parent,[rule(8*60+15,8*60+45,['arena','mic'],school),evening])
  const rival=await propose(second,[rule(8*60+34,9*60+7,['arena','tutor'],[1])])
  await commit(parent,{...a,rules:[evening]},409)
  await commit(parent,{...a,target:other.user.id},409)
  await commit(second,a,409)
  const before=count('familyQuietHours')
  const firstTwo=await Promise.all([commit(parent,a),commit(parent,a)])
  assert.deepEqual(firstTwo.map(x=>x.replayed).sort(),[false,true])
  assert.equal(count('familyQuietHours'),before+1)
  await commit(second,rival,409)
  const theirs=[rule(8*60+34,9*60+7,['arena','tutor'],[1])]
  await save(second,theirs)
  const user=await mine()
  assert.deepEqual(Object.keys(user).sort(),['at','spans'])
  assert.doesNotMatch(JSON.stringify(user),/guardian_|rules|parent|proof|name|revision/)
  assert.equal((await lookup()).rules.length,2)
  assert.deepEqual((await lookup(second)).rules,normalize(theirs))
  assert.deepEqual(Clock.daily(user.spans.arena,1),[[0,420],[495,547],[1260,1440]])
  assert.equal((await mine(other)).spans.arena.length,0)
  const pending=await propose(parent,[evening])
  const platformMorning=[rule(8*60+10,8*60+20,['tutor'],[1])]
  await save(admin,platformMorning,platform)
  await commit(parent,pending,409)
  const ownExport=await api(kid,'exportPortfolio',{password})
  assert.deepEqual(ownExport.restCalendar,(await mine()).spans)
  assert.equal(ownExport.familyHours,undefined)
  const parentExport=await api(parent,'exportPortfolio',{password})
  assert.deepEqual(parentExport.familyHours,[{child:kid.user.id,rules:normalize(a.rules)}])
  assert.equal(parentExport.restCalendar,undefined)
  console.log('PASS overlapping guardians, platform additions, stale previews, save retry with one audit and private exports')
  const models={rules:['talk','speech','essay'].map(task=>({provider:'FIXTURE',zone:'local',task,model:'test',cost:1})),
    limit:20,budget:20,platformLimit:100,platformBudget:100}
  await api(admin,'models',models)
  await setTime(on(1,8,9,59999))
  const pause=async(change,status)=>{
    let arrive,release
    const arrived=new Promise(ok=>{arrive=ok}),out=new Promise(ok=>{release=ok})
    gate={arrive,release,out}
    const hold=ask(kid,status)
    try{
      await Promise.race([arrived,hold.then(()=>{throw Error('Local endpoint was never reached')})])
      await change()
    }finally{gate=null;release()}
    return hold
  }
  const held=await pause(()=>setTime(on(1,8,10)),403)
  assert.match(held.error,/休息/)
  const used=requests
  assert.equal(used,1)
  assert.deepEqual((await canAsk()).tasks,[])
  await ask(kid,403);await ask(other,403)
  assert.equal(requests,used)
  await ask(adult)
  assert.equal(requests,used+1)
  assert.equal((await canRecord()).allowed,true)
  assert.equal((await canAsk()).tutor.change,on(1,8,20))
  assert.ok((await api(kid,'arenaMine')).allowed)
  // At an exact minute boundary, a match already under way must not score.
  await setTime(on(1,8,14,59000))
  assert.ok((await play(kid)).waiting)
  const match=await play(other)
  assert.ok(match.id)
  await setTime(on(1,8,15))
  assert.equal((await play(other)).cancelled,true)
  assert.equal((await play(kid,match.id)).denied,true)
  assert.equal((await canRecord()).allowed,false)
  assert.equal((await canRecord(other)).allowed,true)
  assert.equal((await api(kid,'arenaMine')).quietHours,true)
  assert.equal((await canRecord()).mic.change,on(1,8,45))
  await setTime(on(1,8,20))
  await ask(kid)
  assert.ok((await canAsk()).tasks.includes('speech'))
  assert.equal((await canAsk()).mic.quiet,true)
  assert.ok((await canAsk(other)).tasks.includes('talk'))
  assert.ok((await canRecord(adult)).allowed)
  await setTime(on(1,8,45))
  assert.ok((await canRecord()).allowed)
  assert.equal((await canAsk()).tutor.quiet,true)
  assert.equal((await api(kid,'arenaMine')).allowed,false)
  await setTime(on(1,9,7))
  assert.ok((await api(kid,'arenaMine')).allowed)
  await ask(kid)
  const changed=await pause(async()=>{
    await save(admin,[rule(700,730,['tutor'],[3])],platform)
  },409)
  assert.match(changed.error,/时段已变化/)
  const revoked=await pause(()=>save(parent,[rule(0,1440,['tutor'])]),403)
  assert.match(revoked.error,/授权|休息/)
  assert.equal((await canAsk()).tutor.change,null)
  assert.deepEqual((await canAsk()).tasks,[])
  console.log('PASS live minor match stops at the configured minute, AI paused before dispatch or delivery, adult and sibling unaffected')
  const rows=(q,...args)=>{
    const db=new DatabaseSync(live,{readOnly:true})
    try{return db.prepare(q).all(...args)}finally{db.close()}
  }
  await save(parent,[]);await save(second,[]);await save(admin,[],platform)
  assert.ok((await play(other,match.id)).waiting)
  assert.ok(rows('SELECT uid FROM queue').length)
  await save(admin,[rule(0,1440,['arena'])],platform)
  assert.equal(rows('SELECT uid FROM queue').length,0)
  assert.ok((await play(kid,match.id)).denied)
  assert.ok((await canRecord()).allowed)
  await save(admin,[],platform)
  const beforeMic=await canRecord()
  const single=[rule(540,620,['mic'],[1])]
  await save(second,single)
  assert.notEqual(beforeMic.grant,(await canRecord()).grant)
  assert.ok((await canAsk()).tasks.includes('speech'))
  assert.equal((await canRecord()).allowed,false)
  assert.ok((await canRecord(other)).allowed)
  await save(parent,[rule(540,555,['mic'])])
  await save(parent,[])
  assert.ok(quiet(await mine(),'mic'))
  await save(second,[])
  assert.ok(!quiet(await mine(),'mic'))
  assert.ok((await canRecord()).allowed)
  console.log('PASS immediate queue eviction, independent mic and keyboard grants, one guardian cannot cancel another restriction')
  await save(second,[rule(548,549,['arena'],[1])])
  assert.ok((await play(kid,match.id)).waiting)
  const interrupted=await play(other,match.id)
  assert.ok(interrupted.id&&interrupted.id!==match.id)
  await setTime(on(1,9,10))
  assert.equal((await play(other)).cancelled,true)
  assert.equal((await play(kid)).cancelled,true)
  assert.ok((await api(kid,'arenaMine')).allowed)
  await save(second,[])
  console.log('PASS reconnecting after a whole quiet period cannot finish a previous match')
  if(process.argv.includes('--browser'))
    await (await import('./quiet-ui.mjs')).quietUI({root,api,password,parent,second,admin,kid,other,adult,teacher,staff,save,rule,by,platform,setTime,on,mine,lookup})
  await setTime(on(1,12))
  await save(parent,[evening]);await save(second,single)
  await save(admin,[rule(600,740,['tutor'],school)],platform)
  const expected=rows('SELECT * FROM quiet_hours ORDER BY id')
  const restored=join(dir,'verified.db')
  assert.equal((await snapshot('restore',live,restored)).verifiedTables,47)
  const copy=new DatabaseSync(restored)
  try{
    assert.equal(copy.prepare('PRAGMA user_version').get().user_version,schemaVersion)
    assert.deepEqual(copy.prepare('SELECT * FROM quiet_hours ORDER BY id').all(),expected)
    for(const table of ['family_ai','family_recording','family_arena WHERE daily>0'])
      assert.equal(copy.prepare('SELECT count(*) n FROM '+table).get().n,0)
    for(const target of [8,9])assert.throws(()=>prepareRollback(copy,target),/旧服务不能处理休息时段/)
    copy.exec("UPDATE quiet_hours SET rules='[{}]',revision=revision+1 WHERE id=0")
    assert.throws(()=>checkSnapshot(restored),/休息时段/)
  }finally{copy.close()}
  await assert.rejects(snapshot('restore',restored,join(dir,'should-not-exist.db')),/休息时段/)
  console.log('PASS recovered 47 tables with restrictions intact and positive grants reset, invalid calendars and unsafe downgrade rejected')
  const old=await propose(parent,[evening])
  await api(kid,'unlink',{kind:'family',target:parent.user.id})
  await commit(parent,old,403)
  assert.equal(rows('SELECT * FROM quiet_hours WHERE parent=? AND child=?',parent.user.id,kid.user.id).length,0)
  assert.deepEqual((await lookup(second)).rules,normalize(single))
  await link(kid,parent)
  await commit(parent,old,409)
  assert.deepEqual((await lookup()).rules,[])
  assert.equal((await canRecord()).allowed,false)
  await api(kid,'erase',{password,confirm:kid.user.login})
  assert.equal(rows('SELECT id FROM quiet_hours WHERE child=?',kid.user.id).length,0)
  const replacement=await create(kid.user.login,'student',true)
  assert.equal((await mine(replacement)).spans.mic.length,0)
  assert.equal(quiet(await mine(replacement),'tutor'),true)
  await lookup(parent,by(replacement),403)
  assert.equal(rows('SELECT target AS note FROM audit WHERE op IN (\'familyQuietHours\',\'platformQuietHours\')').some(x=>/guardian|quiet_|proof|days|features|until/.test(x.note)),false)
  console.log('PASS unbinding, relinking, account erasure and re-registration leave no stale personal calendar or family grants')
}
try{await main()}finally{
  gate?.release()
  await stop()
  stub.closeAllConnections()
  stub.close()
  rmSync(dir,{recursive:true,force:true})
}
