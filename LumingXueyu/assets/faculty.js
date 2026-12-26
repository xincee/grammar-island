// Keep the exact reviewed class list in a dialog closure. A transfer request contains no pupil IDs.
let facultyPending=0
async function loadFaculty(op,p){
  const heading=$('#island-dialog-title'), n=++facultyPending
  const active=()=>n===facultyPending && (!heading||heading.isConnected)
  try{
    const result=await call(op,p)
    if(active())return result
  }catch(e){if(active())notice(e.message)}
}
async function facultyDirectory(page=0,query='',gaps=false){
  const admin=account?.role==='admin'
  const data=await loadFaculty('faculty',{page,query,gaps})
  if(!data)return
  const {teachers,classes,uncovered}=data.totals
  const body=data.list.map((row,i)=>
    '<button type="button" class="faculty-person" data-id="'+i+'"><span><b>'+esc(row.login||'原任教师')+' · #'+row.id+'</b>'+
      '<small>'+(row.ready?'在岗':row.classes?'需要接任':'已停用')+' · '+row.classes+' 个班'+(admin?' · '+row.schools+' 个管理单位':'')+
      '</small></span>'+icon('next')+'</button>').join('')
  box('教师与任课',
    '<div class="faculty"><div class="faculty-facts"><div><small>任课账号</small><b>'+teachers+'</b></div><div><small>班级</small><b>'+classes+
      '</b></div><div><small>待接任班级</small><b>'+uncovered+'</b></div></div>'+
    '<small>'+(admin?'统计有效学校和平台管理的班级，含未排课的教师账号。':'仅显示本校任课关系。要新建班级，请回到学校工作台。')+'</small>'+
    '<form id="faculty-query"><input name="query" placeholder="教师账号或编号" aria-label="教师账号或编号" maxlength="32" value="'+esc(query)+'"><button class="soft">搜索</button></form>'+
    '<button type="button" class="faculty-gap soft" aria-pressed="'+gaps+'">'+(gaps?'查看全部教师':'只看需要接任的教师')+'</button>'+
    '<div class="faculty-list">'+(body||info(gaps?'没有符合条件的待接任班级。':'未找到符合条件的任课记录。'))+'</div>'+
    facultyPager(data)+'</div>'+btn('返回工作台',admin?'panel()':'relations()','link'))
  const root=$('.faculty')
  const search=root.querySelector('form')
  search.onsubmit=e=>{e.preventDefault();facultyDirectory(0,search.elements.query.value.trim(),gaps)}
  root.querySelector('.faculty-gap').onclick=()=>facultyDirectory(0,search.elements.query.value.trim(),!gaps)
  const back=()=>facultyDirectory(data.page,query,gaps)
  root.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>facultyAssignment(data.list[+b.dataset.id].id,0,back))
  root.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>facultyDirectory(+b.dataset.page,query,gaps))
}
function facultyPager(r){
  const pages=Math.max(1,Math.ceil(r.count/r.size))
  return '<div class="faculty-pager"><button class="soft" data-page="'+(r.page-1)+'" '+(!r.page?'disabled':'')+'>上一页</button>'+
    '<small>'+ (r.page+1)+' / '+pages+'</small>'+
    '<button class="soft" data-page="'+(r.page+1)+'" '+(r.page+1>=pages?'disabled':'')+'>下一页</button></div>'
}
async function facultyAssignment(previous,page=0,back=()=>facultyDirectory()){
  const data=await loadFaculty('facultyDetail',{previous,page})
  if(!data)return
  const label=(data.login||'原任教师')+' · #'+previous
  const reload=()=>facultyAssignment(previous,data.page,back)
  const className=x=>esc(x.label)+' · #'+x.id
  const groupLabel=x=>account?.role==='admin'?esc(x.school)+' · ':''
  const roster=data.list.map((row,i)=>'<label class="faculty-class"><input type="checkbox" value="'+i+'" name="classes">'+
    '<span><b>'+className(row)+'</b><small>'+groupLabel(row)+row.students+' 人 · 作业 '+row.batches+' 批</small>'+
    (row.invitations||row.collaborations?'<small>邀请 '+row.invitations+' 条 · 合作任务 '+row.collaborations+' 项</small>':'')+
    '</span></label>').join('')
  const form=roster?
    '<div class="faculty-bar"><b>选择交接班级</b><button type="button" class="link faculty-all">全选本页</button></div>'+
    '<div class="faculty-list">'+roster+'</div>'+facultyPager(data)+
    '<p id="faculty-count" role="status"></p><form id="faculty-transfer">'+
    '<label>接任教师编号<input required inputmode="numeric" name="target" type="number" min="1" step="1"></label>'+
    '<label>接任教师账号<input required autocomplete="off" autocapitalize="none" name="login" maxlength="32"></label>'+
    '<button class="primary">核对交接清单</button></form>':info('这位教师在当前范围内没有任课班级。')
  box('任课安排','<div class="faculty"><b>'+esc(label)+'</b><small>'+(data.ready?'在岗':'已停用或已转岗')+' · 共 '+data.count+
    ' 个班。每次交接本页选中的班级，翻页后需重新选择。</small>'+form+'<button class="link faculty-return">返回教师列表</button></div>')
  const root=$('.faculty')
  root.querySelector('.faculty-return').onclick=back
  if(!roster)return
  const fields=Array.from(root.querySelectorAll('[name=classes]'))
  const picked=()=>fields.filter(x=>x.checked).map(x=>data.list[+x.value])
  const entry=root.querySelector('#faculty-transfer'),toggle=root.querySelector('.faculty-all')
  const update=()=>{
    const chosen=picked()
    $('#faculty-count').textContent='已选 '+chosen.length+' 个班 · '+chosen.reduce((n,x)=>n+x.students,0)+' 人次'
    toggle.textContent=chosen.length===fields.length?'取消全选':'全选本页'
    entry.querySelector('button').disabled=!chosen.length
  }
  fields.forEach(x=>x.onchange=update)
  toggle.onclick=()=>{
    const all=picked().length===fields.length
    fields.forEach(x=>{x.checked=!all})
    update()
  }
  update()
  root.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{
    if(!picked().length||confirm('翻页会取消本页选择，继续吗？'))facultyAssignment(previous,+b.dataset.page,back)
  })
  entry.onsubmit=e=>{
    e.preventDefault()
    const target=Number(entry.elements.target.value),login=entry.elements.login.value.trim()
    if(!login||target===previous||!Number.isSafeInteger(target)||target<=0)return notice('请填写另一位教师的账号和编号。')
    const rows=picked()
    if(!rows.length)return
    const total=field=>rows.reduce((n,row)=>n+row[field],0)
    const payload={previous,target,login,classes:rows.map(x=>({gid:x.id,snapshot:x.snapshot}))}
    box('核对交接清单','<div class="faculty"><section class="faculty-review"><small>原任</small><b>'+esc(label)+'</b><small>接任</small><b>'+esc(login)+' · #'+target+'</b></section>'+
      '<b>'+rows.length+' 个班 · '+total('students')+' 人次 · '+total('batches')+' 批作业</b>'+
      '<ol class="faculty-selected">'+rows.map(x=>'<li>'+groupLabel(x)+className(x)+'</li>').join('')+'</ol>'+
      info('任课权限会立即转给接任教师，保留学生个人记录和班级作业。未确认邀请 '+total('invitations')+' 条将失效，'+total('collaborations')+' 项合作任务将停止。')+
      '<button class="primary faculty-commit">确认交接 '+rows.length+' 个班</button><div role="status" id="faculty-result"></div>'+
      '<button class="soft faculty-cancel">返回重新选择</button></div>')
    const submit=$('.faculty-commit'), cancel=$('.faculty-cancel'), result=$('#faculty-result')
    cancel.onclick=reload
    submit.onclick=async()=>{
      if(submit.disabled||!submit.isConnected)return
      submit.disabled=cancel.disabled=true
      result.textContent='正在核对班级和接任教师…'
      try{
        const completed=await call('facultyTransfer',payload)
        if(!submit.isConnected)return
        box('交接完成','<div class="faculty">'+info('已将 '+completed.count+' 个班交给 '+login+'。先前的教师不再具有这些班的任课权限。')+
          '<button class="primary faculty-confirmed">查看接任安排</button><button class="soft faculty-home">返回教师列表</button></div>')
        $('.faculty-confirmed').onclick=()=>facultyAssignment(target,0,back)
        $('.faculty-home').onclick=back
      }catch(error){
        if(!submit.isConnected)return
        result.textContent=error.status?error.message:'连接中断，请返回教师列表核实交接结果。'
        cancel.textContent='刷新任课安排'
        cancel.onclick=back
        cancel.disabled=false
      }
    }
  }
}
