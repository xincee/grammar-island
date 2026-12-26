// Local-only regression. All accounts, drafts and conflicting devices are synthetic.
import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {prepareRollback,schemaVersion,upgrade} from './schema-upgrade.mjs'
import {checkSnapshot,snapshot} from './snapshot.mjs'
import R from './assets/start-map.js'
import book from './assets/start-cards.js'
import units from './assets/unit-data.js'
import exercises from './assets/question-write.js'
import drills from './assets/drill-data.js'
import spanish from './assets/spanish-data.js'
const date=new Date().toISOString().slice(0,10)
const receipt=(j,picks='010010010010')=>({v:1,key:'111-222-333-'+j,day:date,form:j%2,at:Date.parse(date)+j,picks})
const withRun=(i,run=receipt(i),p='primary')=>({[p]:[run]})
const checks=[null,2,'',[],{unknown:[receipt(1)]},{primary:[]},{primary:2},{primary:[null]},
  {primary:[1,2,3,4].map(x=>receipt(x))},{primary:[receipt(1),receipt(1)]},
  ...[{at:0},{at:'42'},{at:7311111111111},{picks:[]},{picks:'---'},{picks:'000000000'},{picks:'0000000x'},
    {picks:'111111111111'},{picks:'0123456789012'},{key:'user@example.com'},{form:false},{v:2},
    {day:'2023-02-29'},{day:'2025-05-22Z'},{email:'private'},{text:'student text'},{form:2}].map(x=>withRun(1,{...receipt(1),...x}))]
function mechanics(){
  const norm=s=>s.split('\n')[0].toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'')
  const reserved=new Set(),forms=new Set(),prompts=new Set()
  function add(s,answer){
    if(typeof s!=='string')return
    reserved.add(norm(s))
    if(typeof answer==='string')reserved.add(norm(s.replace(/_+/g,answer)))
  }
  function scan(v){
    if(typeof v==='string')add(v.split('|')[0],v.split('|')[1])
    else if(v&&typeof v==='object'){
      if(Array.isArray(v))add(v[0],v[1])
      if(v.q&&v.accept)for(const part of v.accept)add(v.q,part)
      for(const x of Object.values(v))scan(x)
    }
  }
  for(const src of [units,drills,exercises,spanish])scan(src)
  assert.deepEqual(Object.keys(book),R.paths)
  let branches=0,traces=0
  for(const path of R.paths){
    const order=units.filter(x=>x.path===path).flatMap(x=>x.lessons)
    const gs=book[path].groups
    assert.equal(gs.length,4)
    assert.deepEqual(gs.map(g=>g.cards.map(x=>x.topic)),R.topics[path])
    const topics=R.topics[path].flat()
    assert.equal(new Set(topics).size,12)
    assert.ok(topics.every(n=>order.includes(n)))
    for(const g of gs)for(const c of g.cards){
      assert.equal(c.forms.length,2)
      for(const f of c.forms){
        const q=norm(f.prompt),full=norm(f.prompt.replace('___',f.choices[0]))
        assert.ok(f.cue&&c.goal&&f.why.length>=16&&q.length>2&&f.choices.every(x=>x.trim()===x&&x.length))
        assert.equal(f.prompt.split('___').length,2)
        assert.equal(new Set(f.choices.map(x=>x.toLowerCase())).size,3)
        assert.ok(!forms.has(full)&&!prompts.has(q)&&!reserved.has(q)&&!reserved.has(full),path+' overlapping prompt '+f.prompt)
        forms.add(full);prompts.add(q)
      }
    }
    // This independent six-case truth table covers every secure/non-secure
    // branch, including both possible results on the tie-breaking question.
    const cases=[['00',[0,2]],['11',[0,1]],['010',[0,2,1]],['011',[0,2,1]],['100',[0,1,2]],['101',[0,1,2]]]
    const walk=(p,expected,g)=>{
      if(g<4){
        for(const [digits,keys] of cases)walk(p+digits,[...expected,...keys.map(i=>R.topics[path][g][i])],g+1)
        return
      }
      const row=receipt(1,p),r=R.report(path,row)
      assert.ok(R.valid({[path]:[row]}))
      assert.equal(r.stations.length,4)
      assert.equal(r.solo,p.split('0').length-1)
      assert.equal(r.list.length,r.solo+r.miss+r.maybe+r.skip)
      assert.deepEqual(r.list.map(x=>x.topic),expected)
      assert.equal(R.replay(path,p+'1'),null)
      for(let i=0;i<p.length;i++){
        const view=R.replay(path,p.slice(0,i))
        assert.equal(view.done,false);assert.equal(view.next.topic,expected[i]);traces++
      }
      for(const n of ['2','3','4','5','-']){
        const rr=R.report(path,{...row,picks:p.replaceAll('1',n)})
        assert.deepEqual(rr.list.map(x=>x.topic),expected)
        assert.equal(rr.solo,r.solo)
        assert.equal(rr.tentative,'345'.includes(n)?r.miss:0)
        assert.equal(rr.maybe,n==='3'?r.miss:0)
        assert.equal(rr.skip,n==='-'?r.miss:0)
      }
      const done=new Set(order.slice(0,2)),held=[order[1]],limit=branches%10+1
      const tip=R.suggest(path,row,{order,done,held,limit})
      assert.deepEqual(tip.plan.slice(0,1),held)
      assert.equal(new Set(tip.plan).size,limit)
      assert.ok(tip.add.every(id=>order.includes(id)&&!done.has(id)))
      const first=order.find(id=>!done.has(id)&&r.list.some(x=>x.topic===id&&x.pick!=='0'))
      if(first!=null)assert.equal(tip.first,first)
      assert.equal(tip.plan.length,limit);branches++
    }
    walk('',[],0)
    const opts={order,done:new Set(order),held:order.slice(0,2),limit:1}
    assert.deepEqual(R.suggest(path,receipt(1),opts).plan,opts.held)
    assert.equal(R.suggest(path,receipt(1),opts).first,null)
    assert.equal(R.suggest(path,receipt(1),{...opts,order:[]}),null)
    assert.equal(R.suggest(path,receipt(1),{...opts,limit:11}),null)
  }
  assert.equal(prompts.size,120)
  assert.equal(branches,6480)
  console.log('PASS 120 original paired examples, official five-route membership, writing, mixed drills, Spanish and unit exercises checked')
  console.log('PASS',branches,'complete course paths and',traces,'prefixes, 8 to 12 items, uncertainties and skips, protected completed lessons and limits 1 to 10')
  for(const bad of checks)assert.ok(!R.valid(bad),JSON.stringify(bad))
  for(const x of ['','3','33','-','2222222'])assert.ok(R.card('adult',receipt(1,x),false))
  assert.equal(R.replay('x','00000000'),null)
  assert.equal(R.encode(5),null)
  for(const ch of '012345-')assert.equal(R.encode(R.chosen(ch),R.unsure(ch)),ch)
  assert.deepEqual(R.compareRuns('adult',receipt(2,'00000000'),receipt(1,'33333333')),{n:4,was:0,now:4})
  assert.equal(R.compareRuns('adult',receipt(2,'--------'),receipt(1)),null)
  const records=Array.from({length:12},(_,i)=>withRun(i+1))
  const even=records.filter((_,i)=>i%2===0),odd=records.filter((_,i)=>i%2===1)
  const merged=R.combine(...records),dup=withRun(1,{...receipt(1),at:receipt(12).at+1})
  assert.deepEqual(merged.primary.map(x=>x.key),[10,11,12].map(i=>receipt(i).key))
  assert.deepEqual(R.combine(merged,merged),merged)
  assert.deepEqual(R.combine(...records.slice().reverse()),merged)
  assert.deepEqual(R.combine(R.combine(...even,dup),R.combine(...odd)),R.combine(...records,dup))
  assert.deepEqual(R.combine(R.combine(...even),R.combine(...odd)),merged)
  assert.deepEqual(R.combine(withRun(4),withRun(4,receipt(4,'--------'))),R.combine(withRun(4,receipt(4,'--------')),withRun(4)))
  console.log('PASS receipt shape, malformed and overlong branches, exact-overlap comparison, duplicate keys and convergent per-route retention')
}
mechanics()
const dir=mkdtempSync(join(tmpdir(),'luming-start-')),live=join(dir,'island.db')
const password=randomBytes(24).toString('hex')
let worker,root
async function start(){
  worker=fork(resolve('server.mjs'),[],{env:{DATA:dir,HOST:'127.0.0.1',PORT:'0',ADMIN_PASSWORD:password,TEST_PAY:'1'}})
  const [address]=await Promise.race([once(worker,'message'),once(worker,'exit').then(()=>{throw Error('preview stopped')})])
  root='http://127.0.0.1:'+address.port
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
  assert.equal(res.status,status,op+' '+(body.error||res.status))
  return body
}
const login=name=>api(null,'login',{login:name,password})
const create=(name,role='student')=>api(null,'register',{login:name,role,password,minor:role==='student',accept:true})
async function link(kid,who,gid){
  const kind=gid?'class':'family'
  const {code}=await api(kid,'code',{kind})
  await api(who,'bind',{code,gid})
  const req=(await api(kid,'relations')).requests.find(x=>x.kind===kind)
  await api(kid,'resolveLink',{target:req.id,approve:true})
}
async function testService(){
  await start()
  const admin=await login('admin'),kid=await create('tide_first'),b=await login('tide_first')
  const second=await create('tide_second'),parent=await create('tide_family','parent'),trainee=await api(null,'register',{login:'tide_mentor',role:'student',password,minor:false,accept:true})
  await api(admin,'access',{target:trainee.user.id,active:true,role:'teacher'})
  const teacher=await login(trainee.user.login)
  const owner=await api(null,'register',{login:'tide_staff',role:'student',password,minor:false,accept:true})
  await api(admin,'access',{target:owner.user.id,active:true,role:'school'})
  const school=await login(owner.user.login)
  const {space}=await api(kid,'me')
  const body={name:'海岛小队',coins:41,food:0,items:[],done:{},marks:{},days:{},errors:{},custom:[],plan:[0],count:3,age:1,mode:'顺序推荐',wins:0,
    placement:{day:date,scores:[0,0,1,0]}}
  const send=(who,key,version,data,status)=>api(who,'sync',{space,key,version,body:data},status)
  const first=await send(kid,'seed',0,body)
  await send(second,'other',0,{...body,starts:withRun(1)},401)
  for(const [i,starts] of checks.entries())await send(kid,'bad'+i,first.version,{...body,starts},400)
  assert.deepEqual((await api(kid,'me')).state,first)
  const a=await send(kid,'first',first.version,{...first.body,starts:withRun(1)})
  const stale=await send(b,'second',first.version,{...first.body,starts:withRun(2)})
  assert.equal(stale.conflict,true)
  assert.deepEqual(stale.body.starts,withRun(1))
  let current=await send(b,'second',stale.version,{...stale.body,starts:withRun(2)})
  assert.deepEqual(current.body.starts,R.combine(withRun(1),withRun(2)))
  assert.deepEqual(await send(kid,'first',first.version,{...first.body,starts:withRun(1)}),current)
  assert.equal(current.version,a.version+1)
  for(const [i,path] of R.paths.entries())for(let j=0;j<4;j++){
    const id=100+i*10+j
    current=await send(kid,'record'+id,current.version,{...current.body,starts:withRun(id,receipt(id),path)})
  }
  const {starts,...prior}=current.body
  assert.deepEqual(prior,first.body)
  assert.deepEqual(Object.keys(starts),R.paths)
  for(const [i,path] of R.paths.entries())assert.deepEqual(starts[path].map(x=>x.key),[1,2,3].map(j=>receipt(100+i*10+j).key))
  const legacy=await send(b,'older',current.version,{...prior,coins:53})
  assert.deepEqual(legacy.body.starts,starts)
  assert.deepEqual(legacy.body.placement,body.placement)
  assert.equal((await api(second,'me')).state.body?.starts,undefined)
  assert.deepEqual((await api(kid,'exportPortfolio',{password})).profile.body.starts,starts)
  await api(second,'exportPortfolio',{password,target:kid.user.id},403)
  console.log('PASS same-account sessions, version conflict, retry, old-client omission, 15 retained receipts, preserved placement and personal export')
  await link(kid,parent)
  const gid=(await api(school,'createClass',{label:'贝壳班',target:teacher.user.id})).id
  await link(kid,teacher,gid)
  for(const result of [await api(parent,'relations'),await api(teacher,'classProgress',{gid}),await api(admin,'panel')]){
    const text=JSON.stringify(result)
    assert.ok(!text.includes('"starts":')&&!text.includes(receipt(103).key)&&!text.includes('010010010010'))
  }
  console.log('PASS parent, teacher and admin summaries exclude personal placement attempts, malformed receipts and mismatched account spaces rejected')
  if(process.argv.includes('--browser')){
    const {run}=await import('./start-ui.mjs')
    await run({root,password,create,api})
  }
  await stop()
  const restored=join(dir,'verified.db')
  assert.equal(checkSnapshot(live).version,schemaVersion)
  const report=await snapshot('restore',live,restored)
  assert.equal(report.verifiedTables,47)
  assert.equal(report.version,schemaVersion)
  const copy=new DatabaseSync(restored)
  try{
    const saved=()=>JSON.parse(copy.prepare('SELECT body FROM state WHERE uid=?').get(kid.user.id).body)
    assert.deepEqual(saved().starts,starts)
    for(const target of [8,9])assert.throws(()=>prepareRollback(copy,target),/旧服务不能处理起点小测/)
    copy.prepare('UPDATE state SET body=? WHERE uid=?').run(JSON.stringify({...saved(),starts:withRun(9,receipt(9,'0'))}),kid.user.id)
    assert.throws(()=>checkSnapshot(restored),/起点小测/)
    assert.throws(()=>upgrade(copy),/起点小测/)
  }finally{copy.close()}
  await assert.rejects(snapshot('restore',restored,join(dir,'refused.db')),/起点小测/)
  await start()
  assert.deepEqual((await api(kid,'me')).state.body.starts,starts)
  await api(kid,'erase',{password,confirm:kid.user.login})
  await api(b,'me',{},401)
  const newer=await create(kid.user.login),fresh=await api(newer,'me')
  assert.ok(fresh.space!==space&&!fresh.state.body?.starts)
  await send(newer,'after-erase',0,legacy.body,401)
  console.log('PASS 47-table recovery, malformed placement refused at startup and restore, safe downgrade guard and erased student isolation')
}
try{await testService()}finally{await stop();rmSync(dir,{recursive:true,force:true})}
