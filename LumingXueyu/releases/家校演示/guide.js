'use strict'
const $=id=>document.getElementById(id)
const roles={
  yu:['小雨','xiaoyu'],yu2:['子木','zimu'],home:['家长','yue_house'],
  teacher:['林老师','lin_teacher'],deputy:['陈老师','chen_teacher'],school:['学校','harbor_school'],
  adult:['小岚','lan_sun'],peer:['阿乔','qiao_wind'],author:['教研','island_editor'],
  reviewer:['运营','island_ops'],finance:['财务','island_finance'],admin:['管理员','admin']
}
const guides=[
  ['作业与反馈','学生 · 教师','交卷后，老师怎么帮我再练一次？',0,
    s=>s.graduated?'小雨已经离开灯塔一班，已交作业和反馈仍在个人账号中。':s.unread?'小雨有 '+s.unread+' 条未读反馈。回到她的窗口，点开老师的建议。':s.pending?'子木已经交卷。小雨还有 '+s.pending+' 道题，提交后可回班级查看结果。':'小雨已无待交作业。回看解析，或用任课教师账号布置新作业。',
    s=>[['小雨待交',s.pending+' 题'],['小雨已交',s.submitted+(s.hasMore?'+':'')+' 题'],['任课教师',s.teacher]],
    s=>[
      s.pending?['yu','1. 用学生身份做作业','在学习首页点「去做作业」，选好答案再提交。首次答错后可以换题订正。']:['yu','1. 查看个人档案','点头像进入「我的学习档案 → 查看我的作业记录」。离班后仍能看到已交的题。'],
      [s.teacher==='陈老师'?'deputy':'teacher','2. 用老师身份反馈','在灯塔一班点「作业反馈」，选「一般现在时」里小雨的作答，选择建议并发送。若名单未更新，返回后再进。'],
      ['yu','3. 读老师的建议','点头像进入「云端中心 → 家庭与学校 → 老师反馈」，可以回看作答并复习本课。'],
      ...(s.graduated?[]:[
        [s.teacher==='陈老师'?'deputy':'teacher','4. 按选项讲评','在「灯塔一班 → 作业讲评」找小雨刚做的题。收齐后进入匿名投屏，再揭晓答案。结束时请先停止共享，再回到教师页面。'],
        [s.teacher==='陈老师'?'deputy':'teacher','5. 给错选的同学换道题','在原题下方选择练习范围，预览名单和新题。有合适的人选再确认。已订正的同学默认跳过，没有新题时可换另一份作业。'],
        ['yu','6. 做新题，回看变化','回到小雨或子木的窗口，刷新班级作业，完成收到的巩固题。老师刷新原题讲评，就能对照这组学生的新题表现。']
      ])
    ]],
  ['家长与授权','家庭 · 两个孩子','让孩子自己决定分享范围',1,
    '每个孩子都可以单独决定是否向家长分享学习概况。',
    s=>[['已绑定孩子',s.family+' 人'],['小雨的周报',s.shared===null?'已解绑':s.shared?'已分享':'已隐藏'],['家庭权益',s.familyPlan?'生效中':'无']],
    s=>[
      ['home','1. 查看家庭中心','在小雨名下点「设置休息时段」，添加晚间安排，预览后保存。这不会改变子木的设置。'],
      s.shared===null?['yu','2. 重新绑定','小雨已解除家长绑定。可在「家庭与学校」中重新生成家庭邀请码。']:
        ['yu',s.shared?'2. 只隐藏小雨的周报':'2. 重新分享小雨的周报','点头像，在「我的学习档案 → 谁能看我的记录」里'+(s.shared?'停止':'恢复')+'分享学习概况。'],
      ['home','3. 核对变化','关闭并重新进入家庭中心。'+(s.shared?'家长可查看小雨的周报。':'当前无法查看小雨的周报。')+'周报和休息时段分开管理。可在小雨的「家庭与学校 → 我的休息时段」查看合并结果。']
    ]],
  ['交接与毕业','学校 · 个人档案','换老师或离校，记录跟谁走？',3,
    s=>s.graduated?'小雨已离校。核对学校权限和她的个人档案，确认学过的内容还在。':'建议先交一题。学校只在获得授权的范围内访问学习记录，个人档案留在学生账号中。',
    s=>[['在班人数',s.enrolled+' 人'],['已授权',s.seats+' 人'],['小雨',s.graduated?'已离班':s.school?'在班已授权':'在班未授权']],
    s=>[
      ['school','1. 更换任课教师','在「更换任课教师」里填写接任老师的资料。陈老师的账号是 chen_teacher，编号 '+s.deputy+'。林老师的账号是 lin_teacher，编号 '+s.teacherId+'。'],
      [s.teacher==='林老师'?'teacher':'deputy','2. 看交接结果','任课老师是'+s.teacher+'。新任老师能看到班级和已交作业，原教师失去访问权。已打开的页面请退出后重新进入。'],
      s.graduated?['school','3. 核对当前学生名单','重新打开灯塔一班。列表不再显示 xiaoyu，学校名额也会释放。']:['school','3. 给小雨办理离校','勾选 xiaoyu，点「办理毕业或转出」。本轮不会自动重新入班。'],
      ['yu','4. 再看个人账号','小雨已学 '+s.studyDays+' 天，'+(s.pet?'仍有俊毅':'尚未领养俊毅')+'。学校权益'+(s.school?'生效中':'已解除')+'，家庭权益'+(s.familyPlan?'生效中':'未开通')+'。可回看个人作业记录。']
    ]],
  ['好友一起练','成人 · 双人练习','让两个朋友在同一场练习相遇',1,
    '这两个成年账号已经互相同意成为好友。完成一局后，还可以用虚构情况走一遍举报、提醒和申诉。',
    s=>[['小岚的好友',s.friends+' 人'],['每局题目','5 题'],['社交处理',s.reviewStep]],
    ()=>[
      ['adult','1. 打开小岚的学习窗口','点头像进入「云端中心 → 好友与赛季」，找到好友 qiao_wind。先不要开始。'],
      ['peer','2. 打开阿乔的学习窗口','同样进入「好友与赛季」，找到 lan_sun。把两个窗口并排放置。'],
      ['adult','3. 双方互选「一起练」','在一分钟内互相选择。分别用两个窗口作答。练习结束后可以回看解析，好友练习不计入排位。'],
      ['peer','4. 用本局提交演示举报','在阿乔的结算页面填写虚构情况，点「举报本局对手」。回到这里刷新，核对处理进度。'],
      ['reviewer','5. 运营发出提醒','先关闭课程审核页，点工作台按钮进入「举报处理」。核对本局，选「核实存在违规 → 发出提醒」，选类别、填依据并确认。'],
      ['adult','6. 小岚申请复核','点头像进入「云端中心 → 社交通知」，打开这条提醒，选原因并提交。运营不能复核自己的决定。'],
      ['admin','7. 管理员独立复核','在管理工作台进入「申诉复核」，核对记录，选择结论和给学员的回复，填写内部依据后确认。'],
      ['adult','8. 本人查看结果','在通知详情刷新进度，读完后确认。阿乔可从「好友与赛季 → 我的举报」查看结论，看不到小岚的申诉内容。']
    ]],
  ['课程审核','教研 · 运营','一节新课怎样到达学生手里？',2,
    '教研老师拟写了《灯塔来信》。上架只影响本轮本机演示。',
    s=>[['灯塔来信',s.lesson],['课程等级','A1'],['配套练习','英语 · 4 题']],
    s=>[
      ['author','1. 检查稿件','展开《灯塔来信》的讲解、例句和四道题。撰稿人不能自行审核上架。'],
      ['reviewer','2. 在运营端审校',s.lesson==='已上架'?'课程已发布。可以查看最近操作，或在运营端下架课程。':'查看最新稿件，选择上架，或填明理由后退回。手动操作才会改变课程状态。'],
      ['adult','3. 用学员账号确认','进入英语「全部课程」，刷新扩展课程。上架后搜索「灯塔来信」，点「学习 → 逐题练习」做四题，再单独订正错题。']
    ]],
  ['订单与退款','财务 · 管理','从申请退款到核对账目',3,
    '小岚有一笔模拟订单，已经申请退款。家庭会员是另一笔独立订单。全程没有真实支付。',
    s=>[['小岚的订单',s.refund],['家庭共享',s.familyPlan?'生效中':'未开通'],['小岚待支付',s.pendingOrders+' 笔']],
    s=>[
      ['finance','1. 查看模拟退款申请',s.refund==='待财务审核'?'打开待审核申请，查看订单后选择通过或不通过。本机模拟退款成功后会同步调整权益。':'点击「全部」查看已处理的申请。小岚的订单当前状态为“'+s.refund+'”。'],
      ['adult','2. 试下单和取消',s.pendingOrders?'在「会员与订单」查看待支付订单，点「取消订单」。再回这里刷新，核对笔数。':'点头像进入「云端中心 → 会员与订单」。选 90 天，核对价格后生成订单。先不点模拟支付，回这里刷新。'],
      ['admin','3. 对照账目和周期','在「订单明细」按尾号查找，取消的订单不会增加收入。「会员套餐 → 周期与订单设置」可调整售价和时限。']
    ]]
]
let route=0,state=null,windows=[],pending=false,busy=false,readNumber=0
function notice(text,bad=false){
  $('notice').textContent=text
  $('notice').dataset.error=bad?'yes':'no'
}
function make(tag,text=''){
  const node=document.createElement(tag)
  node.textContent=text
  return node
}
function actorButton(key,full=false){
  const [label,login]=roles[key]
  const b=make('button',(windows.includes(key)?'回到':'打开')+label)
  if(full)b.append(make('span',login))
  b.dataset.role=key
  b.onclick=async()=>{
    if(busy)return
    busy=true
    b.disabled=true
    notice('正在打开'+label+'的独立窗口…')
    try{
      const result=await window.openRole(key)
      if(result==='ok'){
        if(!windows.includes(key))windows.push(key)
        updateButtons()
        notice('已打开'+label+'的窗口。操作完成后回到这里即可。')
      }else if(result==='quota')notice('短时间内登录次数较多，请稍后再试。已经打开的窗口可继续使用。',true)
      else notice('这个角色暂时无法打开。请核对演示账号是否停用、被改了权限，或重新启动本轮演示。',true)
    }catch{notice('暂时无法打开角色。请保留演示启动终端并重试。',true)}
    finally{b.disabled=false;busy=false}
  }
  return b
}
function updateButtons(){
  for(const b of document.querySelectorAll('[data-role]')){
    const key=b.dataset.role
    b.firstChild.nodeValue=(windows.includes(key)?'回到':'打开')+roles[key][0]
  }
}
function render(){
  const [,tag,title,cast,goal,metrics,steps]=guides[route]
  for(const [i,b] of Array.from($('routes').children).entries())b.setAttribute('aria-current',String(route===i))
  $('tag').textContent=tag
  $('title').textContent=title
  $('goal').textContent=typeof goal==='function'?(state?goal(state):''):goal
  for(const [i,icon] of Array.from(document.querySelector('.cast').children).entries())icon.toggleAttribute('hidden',i!==cast)
  if(!state)return
  $('metrics').replaceChildren(...metrics(state).map(([label,value])=>{
    const box=make('div')
    box.append(make('dt',label),make('dd',value))
    return box
  }))
  const keep=document.activeElement?.closest('#steps li')
  const focus=[...$('steps').children].indexOf(keep)
  $('steps').replaceChildren(...steps(state).map(([key,heading,body])=>{
    const row=make('li'),text=make('div')
    text.append(make('h3',heading),make('p',body))
    row.append(text,actorButton(key))
    return row
  }))
  if(focus>=0&&document.hasFocus())$('steps').children[focus]?.querySelector('button').focus({preventScroll:true})
  updateButtons()
}
async function refresh(){
  if(pending)return
  pending=true
  $('refresh').disabled=true
  const n=++readNumber
  try{
    const result=await window.readClassroom()
    if(!result||readNumber!==n) throw Error()
    state=result.view
    windows=result.windows
    render()
    document.body.dataset.ready='yes'
    if(!busy)notice('进度更新于 '+new Date().toLocaleTimeString('zh-CN',{hour12:false})+' · 可切换角色')
  }catch{
    if(!state)document.body.dataset.ready='failed'
    notice('暂时读不到当前进度，请勿依赖上次显示的数据。请检查演示服务或重新启动。',true)
  }finally{pending=false;$('refresh').disabled=false}
}
guides.forEach(([name],index)=>{
  const button=make('button')
  button.append(make('b',String(index+1).padStart(2,'0')),document.createTextNode(name))
  button.onclick=()=>{route=index;render();void refresh()}
  $('routes').append(button)
})
for(const key of Object.keys(roles))$('all-roles').append(actorButton(key,true))
$('refresh').onclick=refresh
$('leave').onclick=()=>$('exit').showModal()
$('stay').onclick=()=>$('exit').close()
$('finish').onclick=async()=>{
  $('finish').disabled=true
  try{await window.endClassroom()}catch{$('finish').disabled=false}
}
window.addEventListener('focus',()=>{if(!busy)void refresh()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)void refresh()})
render()
void refresh()
