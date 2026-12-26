import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {upgrade} from './schema-upgrade.mjs'
import {trendReport} from './insights.mjs'
const db=new DatabaseSync(':memory:')
upgrade(db)
const run=(q,...p)=>db.prepare(q).run(...p)
const day=86400000
const midnight=Date.parse('2027-01-03T00:00:00+08:00')
const clock=midnight+7*3600000
const tools={
  rows:(q,...p)=>db.prepare(q).all(...p),
  one:(q,...p)=>db.prepare(q).get(...p),
  now:()=>clock,
  check:(ok,msg,status)=>{if(!ok)throw Object.assign(Error(msg),{status})}
}
const report=(role='admin',span=7,mode='local')=>trendReport(tools,role,span,mode)
try{
  for(const role of ['student','parent','teacher','school','guest','deleted'])assert.throws(()=>report(role),{status:403})
  for(const span of [0,1,8,'7',undefined,365,10.5,null].filter(x=>x!==undefined))assert.throws(()=>report('admin',span),{status:400})
  for(const range of [7,30,90]){
    const s=report('admin',range)
    assert.equal(s.series.length,range)
    assert(Object.values(s.current).every(x=>x===0))
    assert(Object.values(s.backlog).every(x=>x===0))
    assert.equal(s.end,'2027-01-02')
    assert.equal(s.now.day,'2027-01-03')
  }
  const addUser=(role,when)=>Number(run('INSERT INTO users(login,role,created,minor) VALUES(?,?,?,0)','private-'+role+'-'+when,role,when).lastInsertRowid)
  const student=addUser('student',midnight-1)
  addUser('student',midnight-7*day)
  addUser('student',midnight-7*day-1)
  addUser('student',midnight-14*day)
  addUser('student',midnight-14*day-1)
  addUser('student',midnight)
  addUser('student',clock+1)
  addUser('deleted',midnight-3000)
  const school=addUser('school',midnight), admin=addUser('admin',midnight)
  for(const [id,when] of [[1,'2027-01-05'],[2,'2027-01-10'],[3,'2027-01-09']])
    run('INSERT INTO school_contracts VALUES(?,?,?,?,?,?,?)',school,id+5,20,when,1,admin,midnight)
  for(const [id,mode,cents,refund] of [['A','local',1200,0],['B','local',600,1],['C','sandbox',25000,0],['D','local',1200,1]]){
    run('INSERT INTO orders(id,uid,status,cents,created) VALUES(?,?,?,?,?)',id,student,refund?'refunded':'paid',cents,midnight-day)
    run('INSERT INTO channels(oid,mode) VALUES(?,?)',id,mode)
    run("INSERT INTO ledger(oid,kind,cents,at) VALUES(?,'pay',?,?)",id,cents,id==='D'?midnight-9*day:midnight-3000)
    if(refund)run("INSERT INTO ledger(oid,kind,cents,at) VALUES(?,'refund',?,?)",id,-cents,midnight-2*day)
    run("INSERT INTO refund_requests(oid,client_key,reason,created,state,updated) VALUES(?,?,?,?,?,?)",
      id,'reference','sensitive reason',midnight-1,refund?'completed':'pending',midnight)
  }
  for(const [i,kind,peer,score] of [[1,'ranked',9,60],[2,'cancelled',9,null],[3,'virtual',0,40],[4,'repeat',9,20],[5,'ranked',9,null]]){
    run('INSERT INTO games(id,a,b,q,started,sa,sb) VALUES(?,?,?,?,?,?,?)',i,student,peer,1,midnight-day,score,score)
    run('INSERT INTO arena_games VALUES(?,?,3)',i,kind)
  }
  for(const [i,closed] of [[1,null],[2,midnight-day],[3,midnight]]){
    run('INSERT INTO cases VALUES(?,?,?,?,?)',i,student,school,'sensitive reason',closed?'closed':'open')
    run('INSERT INTO case_review(cid,created,closed) VALUES(?,?,?)',i,midnight-2*day,closed)
  }
  for(const i of [1,2]){
    run('INSERT INTO submission VALUES(?,?,?)',i,student,i===1?1:0)
    run('INSERT INTO work_answers VALUES(?,?,?,?,?)',i,student,0,i===1?5:7,midnight-day)
  }
  run('INSERT INTO work_answers VALUES(2,?,1,5,?)',student,midnight-100)
  run("INSERT INTO model_daily VALUES('2027-01-02',8,16,5,2)")
  run("INSERT INTO lessons(id,title,level,body,live) VALUES(1,'Private title','A1','[]',0)")
  for(const revision of [1,2]){
    run("INSERT INTO lesson_versions(revision,lesson,status,created) VALUES(?,1,'pending',?)",revision,midnight-3*day)
    run("INSERT INTO lesson_actions(lesson,revision,actor,action,changed) VALUES(1,?,?,'lesson',?)",revision,admin,midnight-day)
  }
  const all=report(),op=report('ops'),fin=report('finance'),edit=report('editor')
  assert.equal(all.start,'2026-12-27')
  assert.equal(all.current.newStudents,2)
  assert.equal(all.prior.newStudents,2)
  assert.equal(all.now.newStudents,1)
  assert.equal(all.current.modelUnclear,1)
  assert.equal(all.backlog.expiringSchools,1)
  assert.deepEqual([op.current.firstAnswers,op.current.firstRight,op.current.corrections],[2,1,1])
  assert.deepEqual([op.current.realGames,op.current.practiceGames,op.current.cancelledGames],[2,1,1])
  assert.deepEqual([op.current.received,op.current.closed,op.backlog.openReports,op.backlog.oldReports],[3,1,1,1])
  assert.deepEqual([edit.current.drafts,edit.backlog.pendingLessons,edit.backlog.oldLessons],[2,1,1])
  assert.deepEqual(fin.current,{payments:2,refunds:2,paid:1800,refunded:1800,net:0})
  assert.equal(fin.backlog.pendingRefunds,1)
  assert.equal(fin.series.at(-2).net,-1800)
  assert.equal(fin.prior.net,1200)
  assert.equal(report('finance',7,'sandbox').current.net,25000)
  for(const data of [all,fin,op,edit]){
    const serialized=JSON.stringify(data)
    assert(!/private-|sensitive|Private title|reason|password|ticket|studentId/.test(serialized))
    if(data!==all)assert(!/expiringSchools|modelCalls|modelOk/.test(serialized))
    if(data===op||data===edit)assert(!/channel|payment|net|refunded/.test(serialized))
    if(data===fin||data===edit)assert(!/newStudents|realGames|openReports/.test(serialized))
  }
  console.log('PASS Beijing boundaries, complete-day comparisons, channel isolation, completed games, first answers, queues and four staff scopes')
}finally{db.close()}
