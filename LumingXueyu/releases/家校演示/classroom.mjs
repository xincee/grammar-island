// All identities, grants, submissions and purchases go through the actual service API.
// No sample credentials or authorisation shortcuts are added to the learner or service.
import {fork} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const token=()=>randomBytes(20).toString('hex')
const today=(delta=0)=>new Date(Date.now()+28800000+delta*86400000).toISOString().slice(0,10)
export const roles={
  yu:['xiaoyu','student',true,'小雨',0],
  yu2:['zimu','student',true,'子木',1],
  home:['yue_house','parent'],
  teacher:['lin_teacher','teacher'],
  deputy:['chen_teacher','teacher'],
  school:['harbor_school','school'],
  adult:['lan_sun','student',false,'小岚',2],
  peer:['qiao_wind','student',false,'阿乔',2],
  author:['island_editor','editor'],
  reviewer:['island_ops','ops'],
  finance:['island_finance','finance'],
  admin:['admin','admin']
}
function stop(child){
  if(!child||child.exitCode!==null||child.signalCode!==null)return Promise.resolve()
  const done=once(child,'exit')
  child.kill('SIGTERM')
  return done
}
export async function startSchool({onExit=()=>{},signal}={}){
  signal?.throwIfAborted()
  const passwords=new Map(Object.keys(roles).map(k=>[k,token()]))
  const child=fork(fileURLToPath(new URL('temporary-service.mjs',import.meta.url)),[],{
    env:{TMPDIR:tmpdir(),HOST:'127.0.0.1',PORT:'0',ADMIN_PASSWORD:passwords.get('admin'),TEST_PAY:'1'},execArgv:[],
    stdio:['ignore','ignore','inherit','ipc']
  })
  let closing=false
  child.once('exit',()=>{if(!closing)onExit()})
  let stopped
  const cancel=()=>{void close()}
  const close=()=>{
    closing=true
    signal?.removeEventListener('abort',cancel)
    passwords.clear()
    sessions.clear()
    return stopped??=stop(child)
  }
  const sessions=new Map()
  signal?.addEventListener('abort',cancel,{once:true})
  try{
    const [ready]=await Promise.race([once(child,'message',{signal:AbortSignal.timeout(15000)}),once(child,'exit').then(()=>{throw Error('服务启动失败')})])
    signal?.throwIfAborted()
    assert.ok(Number.isInteger(ready.port)&&ready.port>0)
    const origin='http://127.0.0.1:'+ready.port
    const credentials=k=>({login:roles[k][0],password:passwords.get(k)})
    async function call(actor,op,params={}){
      if(closing || child.exitCode!==null || child.signalCode!==null)throw Error('演示已结束')
      const session=actor?sessions.get(actor):null
      if(actor&&!session)throw Error('演示角色未就绪')
      const r=await fetch(origin+'/api',{method:'POST',redirect:'error',signal:AbortSignal.timeout(9500),
        headers:{'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session.token}:{})},
        body:JSON.stringify({...params,op})})
      const x=await r.json()
      if(!r.ok)throw Object.assign(new Error('本机操作未完成 '+op+' ('+r.status+') '+(x.error||'')),{status:r.status})
      return x
    }
    const id=k=>sessions.get(k).user.id
    sessions.set('admin',await call(null,'login',credentials('admin')))
    const service=await call('admin','me')
    assert.equal(service.paymentMode,'local')
    for(const [k,[login,role,minor=false]] of Object.entries(roles)){
      if(k==='admin')continue
      const initialRole=role==='parent'?'parent':'student'
      let session=await call(null,'register',{...credentials(k),role:initialRole,minor,accept:true})
      if(role!==initialRole){
        await call('admin','access',{target:session.user.id,role,active:true})
        session=await call(null,'login',credentials(k))
      }
      assert.equal(session.user.role,role)
      assert.equal(session.user.login,login)
      sessions.set(k,session)
    }
    async function seed(k,pattern){
      const [, , ,name,age]=roles[k]
      const {space}=await call(k,'me')
      const days={},trail={}
      for(const [delta,mask] of pattern.entries())if(mask){days[today(-delta)]=true;trail[today(-delta)]=mask}
      const body={name,age,coins:age===0?85:95,adopt:true,food:4,home:[0],seals:[0],items:[],
        done:{0:today(-1)},days,trail,marks:{},errors:{},custom:[],plan:[1],count:3,
        mode:'顺序推荐',wins:0,echo:{0:1},lens:{start:3},rescue:1}
      await call(k,'sync',{key:'classroom-'+k,version:0,space,body})
    }
    await seed('yu',[4,3,0,12,0,16,0,8])
    await seed('yu2',[0,17,32,0,0,0,2])
    await seed('adult',[6,1,2])
    await seed('peer',[1,17,8])
    const gid=(await call('school','createClass',{label:'灯塔一班',target:id('teacher'),login:roles.teacher[0]})).id
    const proposal=await call('school','schoolPlan')
    const plan=await call('admin','configureSchool',{target:id('school'),capacity:12,through:today(90),enabled:true,revision:proposal.plan.revision})
    for(const k of ['yu','yu2']){
      for(const [kind,host] of [['family','home'],['class','teacher']]){
        const {code}=await call(k,'code',{kind})
        await call(host,'bind',{code,...(kind==='class'?{gid}:{})})
        const rr=await call(k,'relations')
        const pending=rr.requests.find(x=>x.kind===kind)
        assert.ok(pending)
        await call(k,'resolveLink',{target:pending.id,approve:true})
      }
    }
    await call('school','license',{gid,ids:[id('yu'),id('yu2')],grant:true,planRevision:plan.revision})
    await call('teacher','assign',{gid,label:'灯塔练习 · 平时和现在',topics:[0,1],perTopic:1,fresh:true})
    const pending=await call('yu2','work')
    assert.equal(pending.length,2)
    for(const q of pending)await call('yu2','submit',{wid:q.id,answer:q.options[0]})
    const invitation=await call('adult','code',{kind:'friend'})
    await call('peer','requestFriend',{code:invitation.code})
    const rel=await call('adult','relations')
    await call('adult','resolveFriend',{target:rel.friendRequests[0].id,action:'accept'})
    await call('admin','configureSales',{enabled:true,revision:service.sales.revision})
    // Local demonstration only. Fresh installations have no extra offers.
    await call('admin','configurePeriod',{sku:'personal',days:90,cents:4600,revision:0,enabled:true})
    await call('admin','configurePeriod',{sku:'family',days:365,cents:26800,revision:0,enabled:true})
    const policy=await call('admin','configureRefundPolicy',{required:true,revision:0})
    async function buy(k,sku){
      const o=await call(k,'order',{sku,key:'try-'+sku,refundRevision:policy.revision})
      await call(k,'pay',{oid:o.id})
      return o.id
    }
    await buy('home','family')
    const buyer=await buy('adult','personal')
    await call('adult','requestRefund',{oid:buyer,key:'first',previous:0,reason:'mistake'})
    const v=['灯塔来信','Letters from the lighthouse','主语是她，说的是每周都做的事，所以用 writes。','She writes a letter every week.',
      'She ___ a letter every week.','writes','write','writing','She 是第三人称单数。every week 表示习惯，所以用 writes。']
    const questions=[
      ['Every morning, Leo ___ the lighthouse.','visits','visit','visiting','Leo 是一个人，every morning 提示这是每天做的事，用 visits。'],
      ['My friends ___ me a postcard every summer.','send','sends','sending','主语 friends 是复数，动词用原形 send。'],
      ['Does the keeper ___ the lamp at night?','check','checks','checking','Does 已经表示第三人称单数，后面的动词用原形 check。']
    ]
    const lesson=(await call('author','lesson',{level:'A1',v,questions,minAge:0})).id
    assert.equal((await call('home','me')).rights.covered,2)
    assert.equal((await call('school','class',{gid})).students.length,2)
    assert.equal((await call('adult','relations')).friends.length,1)
    return {close,call,credentials,id,gid,lesson,origin,buyer}
  }catch(e){await close();throw e}
}

// Only pass aggregate, purpose-limited fields to the local walkthrough window.
// The real application continues to enforce access for each open role.
export async function snapshot(school){
  const {call,id,gid,buyer,lesson}=school
  const [group,house,child,work,history,orders,content,adult,original,inbox]=await Promise.all([
    call('school','class',{gid}),call('home','relations'),call('yu','me'),
    call('yu','workInbox'),call('yu','mySubmissions',{page:0}),call('adult','billing',{filter:'pending'}),
    call('reviewer','panel'),call('adult','relations'),call('adult','orderDetail',{oid:buyer}),call('adult','mySafety')
  ])
  const younger=house.children.find(c=>c.id===id('yu'))
  const authorized=group.students.filter(s=>s.licensed).length
  const record=child.state.body
  const draft=content.lessons.find(l=>l.id===lesson)
  const receipt=original.item
  // Show only the workflow milestone. No report or appeal text is sent
  // to the guide, even when it is open alongside an administrator.
  const notice=inbox.items[0],pending=content.pendingCases
  const reviewStep=pending?'待处理举报':!notice?'未发通知':notice.appeal?.decision?'已复核':notice.appeal?'待独立复核':'已发通知'
  return {
    enrolled:group.students.length,seats:authorized,
    pending:work.items.length,unread:work.unread,submitted:history.items.length,hasMore:!!history.more,
    teacher:group.instructor.id===id('teacher')?'林老师':group.instructor.id===id('deputy')?'陈老师':'已变更',
    deputy:id('deputy'),teacherId:id('teacher'),
    family:house.children.length,shared:younger?!!younger.shared:null,
    graduated:!group.students.some(s=>s.id===id('yu')),
    studyDays:Object.keys(record?.days||{}).length,pet:!!record?.adopt,
    school:child.rights.schools.includes(gid),familyPlan:!!child.rights.family,
    pendingOrders:orders.count,friends:adult.friends.length,reviewStep,
    lesson:!draft?'已移除':draft.status==='pending'?'待审核':draft.live?'已上架':draft.status==='rejected'?'已退回':'已下架',
    refund:!receipt?'未找到':receipt.status==='refunded'?'已模拟退款':
      ({pending:'待财务审核',declined:'已驳回',withdrawn:'已撤回',processing:'处理中'})[receipt.refund?.state]||'已模拟支付'
  }
}
