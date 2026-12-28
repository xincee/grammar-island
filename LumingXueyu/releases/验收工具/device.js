'use strict'
const sections=[
  ['安装和升级',[
    ['launch','首次打开','使用测试设备安装学员版。关闭网络，确认能选年龄、打开首页，系统没有提前索要录音权限。'],
    ['upgrade','同签名版本更新','用已有预览版的测试档案完成一课。按系统提示更新后，确认学习路线、进度和俊毅仍在。只有旧桌面版时请把此项标为受阻。'],
    ['guest','迁入游客记录','用虚构游客档案。先取消一次选档，再核对 JSON 摘要并另存。切回原档案，看两份学习记录是否分开。'],
    ['reopen','关闭后继续','断网学习和收藏一句，正常关闭并重新打开。确认计划、进度和收藏仍在。']
  ]],
  ['课堂和媒体',[
    ['relay','听后拼句','答完起点小测，断网点「听后拼句」。切换原速和慢速，切到后台确认停播。再打开解析，盖住原句拼出一句。核对成绩和积分未改。'],
    ['checkpoint','本机续学','打开今日航线，搜索并手排一课，收起列表后保存。从第一题练到拼句，放好两枚词块后退出。当天重开点「继续拼句」，核对顺序、积分和提示。故意把后两个词拼反，保留开头再试。另测换账号及跨日不串进度。'],
    ['beginner','从零看懂一句话','在儿童探索的句子放大镜交换角色，分辨主语和主格。学完人称代词，在今日学习卡慢听、翻面、点 They，先选错再选 them。确认分数不变，切换年龄后核对计划。换到西语路线试听并点词组。'],
    ['output','听清英语和西语','在跟读屋听慢速和原速示范。用耳机和扬声器分别试听。初中以上切换西语，检查没有回退到英语。'],
    ['microphone','麦克风权限和回放','用允许录音的虚构账号或游客。先拒绝，再允许录音并回放。退到后台再切回，确认录音已清除。'],
    ['media','听读与视频','播放离线短文，试暂停与单句循环。展开「人称代词」视频，选 0.8 倍慢放，跳到「自己选」，核对自动暂停、选错再答、整句示范和切后台停止。退出再进，试「接着看」。']
  ]],
  ['自评和题组',[
    ['rating','切换自评和路线','在全部课程给两课做不同的自评。按标记筛选，取消其中一个并重启。确认另一课的自评仍在，正式掌握状态没有改变。'],
    ['teach','教俊毅改句子','断网先用提示拼一句，再独立重试。检查独立记录只增加一次、随课示范能播放，按系统返回后停止。'],
    ['sets','自建题组与订正','在英语自定义语法课中填入四题示例，移动一题并试做。保存后练完整组，答错一题。关闭重开后只重练这一题，核对原选项、解析与积分。'],
    ['revision','在做的课更新或下架','用两个测试账号。学员打开扩展题，运营下架。切回联网的学员端并刷新课程，确认不能再练这课，原记录保留。没有测试服务请选择受阻。']
  ]],
  ['个人、家庭与学校',[
    ['connection','检查学习服务','使用获准的测试服务。先输入错误地址并取消，再核对正确地址后登录。没有测试服务请选择受阻。'],
    ['sync','两台设备同步','在第一台断网修改计划，联网后在第二台核对。只退出其中一台，另一台应仍可读取个人进度。'],
    ['feedback','分龄作业与老师反馈','教师先预览混龄班，再发给指定学生。学生交卷，教师选建议，学生从未读反馈回到例句。确认同学无法读取。'],
    ['social','社交通知和独立复核','只用 1.0.41 及以上测试服务和虚构账号。让运营发一条提醒，学生申请复核，核对未成年账号只有预设原因。另一位管理员撤销后，切回手机确认未读提示，再读结果。检查举报人看不到说明。无配套服务时选受阻。'],
    ['start','分路线起点小测','打开「更多 → 学习起点小测」，答一题并勾选没把握，返回后重开。再切到另一路线，确认没有上一条路线的草稿。回原路线接着答，试一次跳过，核对解析。取消排课，确认旧计划、积分、错题与进度不变。断网、重启和跨日再测。没有相应条件请标为受阻。'],
    ['quiet','休息时段与麦克风','用配套 1.0.46 服务和虚构账号，家长给一个已授权的孩子设置 2 分钟后开始的麦克风休息时段。在开始前几秒录音，确认系统麦克风指示熄灭且声音清除。再试语音输入、打字、切后台、断网与重新进入。核对其他孩子不受影响。没有可用的测试服务或录音条件时选受阻。'],
    ['teaching','讲评投屏与定向练习','使用 1.0.46 配套测试服务。让虚构学生交错一道题，在任课教师窗口查看分布，收齐后再用系统投屏。检查题面无姓名和得分，揭晓答案后切后台，退出时先停止共享。预览换题，发布一次，换到手机交新题，核对首答人数。无服务或投屏条件时选受阻。'],
    ['family','撤回授权和毕业','用虚构家庭撤回一个孩子的分享，检查另一个孩子。用测试班办理毕业，核对学校权限解除，个人记录、俊毅与家庭权益保留。']
  ]],
  ['会员与订单',[
    ['purchase','家长查看与取消订单','仅用显示「本地签名模拟」的测试服务。两个窗口登录同一虚构家长账号，第一个生成订单，第二个打开原单并取消。回到首个窗口刷新，确认原单已取消，无扣费和新增权益。无服务时选受阻。'],
    ['minor','未成年人购买限制','虚构未成年账号查看家长已授权的会员听写。核对没有套餐购买按钮，退出后看不到家长的订单或账号信息。无测试账号时选受阻。']
  ]],
  ['系统和易用性',[
    ['reminders','提醒权限与重启','先拒绝通知，再允许，设置本机学习提醒并重启测试设备。观察提醒是否按设置送达，关闭后验证不再提醒。'],
    ['layout','大字、旋转和键盘','调大系统字号，切换横竖屏，打开键盘，检查作业、登录和设置的文字、按钮均可触达。结束后恢复测试设备设置。'],
    ['back','返回和中断','依次从录音、视频、老师反馈和弹窗按系统返回。检查停止播放、关闭顺序及重新进入后的进度。'],
    ['privacy','退出和切换账号','退出测试账号，忘记地址，再打开游客档案。确认没有前一位学生的作业或未读提醒，重新连接后仍能读取自己的记录。']
  ]]
]
const $=id=>document.getElementById(id)
const statuses={todo:'未测',pass:'通过',fail:'未通过',hold:'受阻'}
const kinds=['','phone','tablet','fold','virtual']
const fields=['kind','api','web'],controls=new Map()
let filtered=false,verified=false,changed=false,busy=false,revision=0
const summary=()=>{
  const counts={todo:0,pass:0,fail:0,hold:0}
  for(const el of controls.values())counts[el.value]++
  return counts
}
const validApi=s=>typeof s==='string'&&(!s||(/^\d{2}$/.test(s)&&Number(s)>=26))
const validWeb=s=>typeof s==='string'&&(!s||/^[1-9]\d{0,3}(\.\d{1,6}){1,3}$/.test(s))
function environment(){
  return {kind:$('kind').value,api:$('api').value.trim(),web:$('web').value.trim()}
}
function status(){
  const {fail,pass,hold}=summary(),info=environment()
  if(fail)return '有未通过的项目'
  if(hold)return '有项目受阻'
  if(pass<controls.size)return pass?'正在人工检查':'等待人工检查'
  if(!verified)return '待核对学员安装包'
  if(!info.kind||!info.api||!info.web||!validApi(info.api)||!validWeb(info.web))return '待核对测试环境'
  return info.kind==='virtual'?'模拟器记录完成':'真机手工记录完成'
}
function message(text,bad=false){
  $('notice').textContent=text
  $('notice').className=bad?'bad':''
}
function refresh(){
  const c=summary(),n=controls.size,info=environment()
  $('overall').textContent=status()
  document.querySelector('progress').max=n
  document.querySelector('progress').value=c.pass
  $('summary').replaceChildren(...['共 '+n+' 项','通过 '+c.pass,'未通过 '+c.fail,'受阻 '+c.hold,'未测 '+c.todo].map(text=>{
    const item=document.createElement('span')
    item.textContent=text
    return item
  }))
  const badWeb=!validWeb(info.web),badApi=!validApi(info.api)
  $('web').setAttribute('aria-invalid',String(badWeb))
  $('api').setAttribute('aria-invalid',String(badApi))
  $('action').textContent=badApi?'请输入 26 或以上的两位 API 级别。':badWeb?'请按数字和点填写 WebView 版本。':info.kind==='virtual'?'模拟器记录单独保留，仍需实机测试。':c.fail||c.hold?'点「待处理」可逐条复查。':'每份记录仅对应一台测试设备。'
  $('all').setAttribute('aria-pressed',String(!filtered))
  $('pending').setAttribute('aria-pressed',String(filtered))
  for(const el of controls.values()){
    el.dataset.state=el.value
    el.closest('.check').hidden=filtered&&el.value==='pass'
  }
  for(const group of document.querySelectorAll('.group'))group.hidden=!group.querySelector('.check:not([hidden])')
  $('empty').hidden=!filtered||c.pass!==n
  $('export').disabled=busy
}
function edit(){changed=true;message('');refresh()}
for(const [title,cases] of sections){
  const group=document.createElement('section')
  group.className='group card'
  const head=document.createElement('h2')
  head.textContent=title
  group.append(head)
  for(const [id,name,detail] of cases){
    const row=document.createElement('div')
    row.className='check'
    row.innerHTML='<div><h3><span></span></h3><p></p></div><select></select>'
    const h=row.querySelector('h3'),el=row.querySelector('select')
    h.querySelector('span').textContent=String(controls.size+1).padStart(2,'0')
    h.append(name)
    row.querySelector('p').textContent=detail
    el.setAttribute('aria-label',name+'的结果')
    el.id='result-'+id
    for(const [key,text] of Object.entries(statuses))el.add(new Option(text,key))
    el.onchange=()=>{
      edit()
      if(row.hidden){
        const visible=[...controls.values()].filter(x=>!x.closest('.check').hidden)
        const next=visible.find(x=>el.compareDocumentPosition(x)&Node.DOCUMENT_POSITION_FOLLOWING)
        ;(next||visible[0]||$('all')).focus()
      }
    }
    controls.set(id,el)
    group.append(row)
  }
  $('checks').append(group)
}
for(const name of fields)$(name).oninput=edit
$('all').onclick=()=>{filtered=false;refresh()}
$('pending').onclick=()=>{filtered=true;refresh()}
function resetDigest(){
  revision++
  verified=false
  busy=false
  $('apk').value=''
  $('digest').textContent='尚未选择安装包'
  $('digest').className=''
}
$('apk').onchange=async()=>{
  const file=$('apk').files[0]
  if(!file)return
  resetDigest()
  const check=revision
  busy=true
  $('digest').textContent='正在本机核对…'
  edit()
  try{
    if(file.size===release.bytes){
      const bytes=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
      const actual=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
      if(check!==revision)return
      verified=actual===release.hash
    }
    $('digest').textContent=verified?'文件与本版学员 APK 一致。':'文件与本版不一致，请检查是否选对。'
  }catch{
    if(check===revision)$('digest').textContent='无法读取文件，请换用新版 Chrome 并重试。'
  }finally{
    if(check===revision){
      busy=false
      $('digest').className=verified?'':'bad'
      refresh()
    }
  }
}
function record(){
  return {type:'luming.manual-check.1',release:release.name,expected:release.hash,code:release.code,match:verified,
    device:environment(),checks:Object.fromEntries([...controls].map(([k,el])=>[k,el.value])),
    summary:status(),saved:new Date().toISOString()}
}
$('export').onclick=()=>{
  if(busy)return
  const data=record()
  if(!validApi(data.device.api)||!validWeb(data.device.web))return message('请核对 API 级别和 WebView 版本，暂时不知道的可以留空。',true)
  const a=document.createElement('a')
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}))
  a.href=url
  a.download='鹿鸣学语-'+release.name+'-'+(data.device.kind||'device')+'-'+data.saved.replace(/\D/g,'').slice(0,14)+'.json'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),10000)
  changed=false
  message('已生成本机记录，请确认浏览器已保存 JSON。')
}
const validObject=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
function valid(data){
  if(!validObject(data)||data.type!=='luming.manual-check.1'||data.release!==release.name||
    data.expected!==release.hash||data.code!==release.code||!validObject(data.device)||!validObject(data.checks))return false
  const d=data.device
  return kinds.includes(d.kind)&&validApi(d.api)&&validWeb(d.web)&&Object.keys(data.checks).length===controls.size&&
    [...controls.keys()].every(k=>Object.hasOwn(data.checks,k)&&typeof data.checks[k]==='string'&&Object.hasOwn(statuses,data.checks[k]))
}
function replace(data){
  resetDigest()
  for(const key of fields)$(key).value=data?.device[key]||''
  for(const [id,el] of controls)el.value=data?.checks[id]||'todo'
  filtered=false
  changed=false
  refresh()
}
$('load').onchange=async()=>{
  const file=$('load').files[0]
  $('load').value=''
  if(!file)return
  try{
    if(file.size>16384)throw Error()
    const data=JSON.parse(await file.text())
    if(!valid(data))throw Error()
    if(changed&&!confirm('要替换本页尚未导出的记录吗？'))return
    replace(data)
    message('已读入本版的手工记录。请重新选择学员 APK 核对。')
  }catch{message('请选本版本导出的完整 JSON。本页记录没有更改。',true)}
}
$('clear').onclick=()=>{
  if(!confirm('清空当前页的检查结果和设备信息？已导出的文件会保留。'))return
  replace(null)
  message('本页已清空。')
}
window.addEventListener('beforeunload',e=>{
  if(changed){e.preventDefault();e.returnValue=true}
})
refresh()
