async function readRoster(gid){return ClassView.restore(await call('class',{gid,format:ClassView.format}))}
// The recipient list and the unsent draft only live with this dialog.
// The service recomputes every recipient on publication.
async function classworkDesk(gid, initial = {}) {
  const anchor=dlg.querySelector('h2')
  const data=await call('class',{gid,directory:true})
  if(!anchor?.isConnected||account?.role!=='teacher')return
  const members=data.students.filter(s=>s.active!==false)
  if(!members.length)return notice('请先让学生入班')
  const published=(data.lessons||[]).map(LessonBank.imported)
  if(data.lessons) {
    bank=bank.filter(c=>c.id<1000).concat(published)
    all=visibleLessons()
    keep(courseKey(),data.lessons)
  }
  const courses=[...bank,...spanish.lessons]
  const tongues=published.length?['en','es','sets']:['en','es']
  const groupKey=c=>c.id>=1000?'sets':langOf(c)
  const byId=new Map(courses.map(c=>[c.id,c]))
  const topics=new Set((initial.topics||[]).filter(id=>byId.has(id)))
  const selected=new Set()
  let draft={label:initial.label||'',due:'',perTopic:initial.perTopic||1,mode:'all',
    lang:topics.size?groupKey(byId.get([...topics][0])):nowLang(),query:'',search:''}
  const safe=s=>esc(s).replaceAll('"','&quot;')
  const search=s=>String(s).normalize('NFKC').toLowerCase().trim()
  const step=(i,t,extra='')=>'<h3 class="cw-step"><span>'+i+'</span>'+t+extra+'</h3>'
  const intro=(t,d)=>'<div class="cw-intro">'+characterArt[0]+'<div><b>'+esc(t)+'</b><small>'+esc(d)+'</small></div></div>'
  const action=(id,name,style='soft')=>'<button type="button" class="'+style+'" data-action="'+id+'">'+name+'</button>'
  const msg='<p role="alert" class="cw-error" hidden></p>'
  function fail(el,message){
    const node=el.querySelector('.cw-error')
    if(!node)return
    node.textContent=message
    node.hidden=false
    node.scrollIntoView({block:'nearest'})
  }
  function write(){
    box('布置作业','<form class="cw-form" id="cw-draft">'+
      intro(data.className||'班级作业','先选内容，再核对每人能收到几道题。')+
      '<section>'+step(1,'作业内容')+
      '<label>作业名称<input name="label" required maxlength="80" placeholder="例如 周五的海岛日记" value="'+safe(draft.label)+'"></label>'+
      '<div class="cw-pair"><label>每个知识点<select name="perTopic"><option value="1">1 题</option><option value="2">2 题</option></select></label>'+
      '<label>截止日（选填）<input type="date" name="due" value="'+safe(draft.due)+'" min="'+safe(data.today)+'"></label></div>'+
      '<small>按北京时间，过期后可以补交。每个知识点优先换新题。</small></section>'+
      '<section>'+step(2,'知识点','<small id="cw-number" role="status"></small>')+
      '<div class="cw-toggle" role="group" aria-label="知识点语种">'+action('en','英语')+action('es','西班牙语')+(published.length?action('sets','扩展课'):'')+'</div>'+
      '<input type="search" id="cw-find" placeholder="按课名、关键词或编号查找" aria-label="查找知识点" value="'+safe(draft.query)+'">'+
      '<div id="cw-topics" class="cw-list" role="group" aria-label="选择知识点"></div>'+
      '<div id="cw-chosen" class="cw-chosen" aria-label="已选知识点"></div>'+
      '<small>最多选 10 个。切换语种会保留已选内容。</small></section>'+
      '<section>'+step(3,'接收学生')+
      '<div class="cw-toggle" role="group" aria-label="接收范围">'+action('all','全班 · '+members.length+' 人')+action('select','指定学生')+'</div>'+
      '<div id="cw-specific"><input type="search" id="cw-search" aria-label="查找接收学生" placeholder="按账号或编号查找" value="'+safe(draft.search)+'">'+
      '<div class="cw-pair">'+action('add','选中搜索结果','link')+action('clear','清空已选','link')+'</div>'+
      '<div id="cw-members" class="cw-list" role="group" aria-label="选择接收学生"></div>'+
      '<small id="cw-count" role="status"></small></div>'+
      '<small>只发当前学习路线能打开的课程。儿童探索不接收进阶英语和西班牙语。</small></section>'+
      msg+'<button type="submit" class="primary">预览作业</button>'+action('print','打印所选知识点练习卷')+action('back','返回班级','link')+'</form>')
    const f=dlg.querySelector('#cw-draft'),at=s=>f.querySelector(s)
    f.elements.perTopic.value=draft.perTopic
    function updateChips(){
      at('#cw-number').textContent='已选 '+topics.size+' / 10'
      at('#cw-chosen').innerHTML=[...topics].map(id=>{
        const title=byId.get(id).v[0]
        return '<button type="button" data-remove="'+id+'" aria-label="移除'+safe(title)+'">'+esc(title)+' <span aria-hidden="true">×</span></button>'
      }).join('')
      for(const c of f.querySelectorAll('[name=topic]')){
        c.checked=topics.has(Number(c.value))
        c.disabled=!c.checked&&topics.size>=10
      }
    }
    const toggle=(items,current)=>items.forEach(k=>at('[data-action="'+k+'"]').setAttribute('aria-pressed',String(current===k)))
    function topicList(){
      toggle(tongues,draft.lang)
      const q=search(draft.query)
      at('#cw-topics').innerHTML=courses.filter(c=>groupKey(c)===draft.lang&&
        search([c.id,c.level,c.v[0],c.v[1],c.v[3],...(c.id>=1000?LessonBank.rows(c).map(r=>r[0]):[])].join(' ')).includes(q)).map(c=>
        '<label><input type="checkbox" name="topic" value="'+c.id+'"><span>'+esc(c.v[0])+(c.id>=1000?'<small>'+['全年龄段','青少年和成人','仅成人'][c.minAge]+' · 第 '+c.revision+' 版</small>':'')+'</span><small>'+esc(c.level||c.v[1])+(c.id>=1000?' · '+LessonBank.total(c)+' 题':'')+'</small></label>').join('')||
        '<small>没找到知识点，试试更短的词。</small>'
      updateChips()
    }
    function selectedMembers(){
      const q=search(draft.search)
      return members.filter(m=>search(m.name+' #'+m.id).includes(q))
    }
    function memberCount(){
      at('#cw-count').textContent='已选 '+selected.size+' 人 · 搜索结果 '+selectedMembers().length+' 人'
      for(const c of f.querySelectorAll('[name=child]'))c.checked=selected.has(Number(c.value))
    }
    function memberList(){
      toggle(['all','select'],draft.mode)
      at('#cw-specific').hidden=draft.mode!=='select'
      at('#cw-members').innerHTML=selectedMembers().map(m=>'<label><input type="checkbox" name="child" value="'+m.id+'"><span>'+esc(m.name)+'</span><small>#'+m.id+'</small></label>').join('')||
        '<small>没有符合的学生。换个账号或编号试试。</small>'
      memberCount()
    }
    topicList()
    memberList()
    f.addEventListener('input',e=>{
      const t=e.target
      at('.cw-error').hidden=true
      if(t.id==='cw-find'){draft.query=t.value;topicList()}
      if(t.id==='cw-search'){draft.search=t.value;memberList()}
      if(t.name==='topic'){
        if(t.checked&&topics.size<10)topics.add(Number(t.value))
        else topics.delete(Number(t.value))
        updateChips()
      }
      if(t.name==='child'){
        if(t.checked&&selected.size<500)selected.add(Number(t.value))
        else if(t.checked)notice('每次最多指定 500 人')
        else selected.delete(Number(t.value))
        memberCount()
      }
    })
    f.addEventListener('click',e=>{
      const b=e.target.closest('button')
      if(!b||f.dataset.busy)return
      const k=b.dataset.action
      if(b.dataset.remove){
        const next=b.nextElementSibling?.dataset.remove||b.previousElementSibling?.dataset.remove
        topics.delete(Number(b.dataset.remove))
        updateChips()
        ;(next?at('[data-remove="'+next+'"]'):at('#cw-find')).focus()
      }
      if(tongues.includes(k)){draft.lang=k;draft.query=at('#cw-find').value='';topicList()}
      if(k==='all'||k==='select'){draft.mode=k;memberList()}
      if(k==='add'){
        for(const m of selectedMembers()){
          if(selected.size===500){notice('每次最多指定 500 人');break}
          selected.add(m.id)
        }
        memberCount()
      }
      if(k==='clear'){selected.clear();memberCount()}
      if(k==='print')printSetup([...topics],f.elements.label.value.trim()||'语法练习')
      if(k==='back')roster(gid)
    })
    f.addEventListener('submit',async e=>{
      e.preventDefault()
      if(f.dataset.busy)return
      draft.label=f.elements.label.value.trim()
      draft.due=f.elements.due.value
      draft.perTopic=Number(f.elements.perTopic.value)
      if(!draft.label)return fail(f,'请填写作业名称')
      if(!topics.size)return fail(f,'请至少选择一个知识点')
      if(draft.mode==='select'&&!selected.size)return fail(f,'请指定接收学生，或选全班')
      const payload={gid,label:draft.label,due:draft.due,perTopic:draft.perTopic,topics:[...topics],fresh:true,
        ...(draft.mode==='select'?{targets:[...selected]}:{})}
      f.dataset.busy='1'
      f.inert=true
      try{
        const plan=await call('assignmentPreview',payload)
        if(f.isConnected)review(payload,plan)
      }catch(error){if(f.isConnected)fail(f,error.status===404?'请先更新班级服务，再预览和发布作业。':error.message)}
      finally{f.inert=false;delete f.dataset.busy}
    })
  }
  function review(payload,plan){
    const full=payload.topics.length*payload.perTopic
    const exceptions=plan.recipients.filter(r=>r.count<full)
    const learner=r=>'<li class="'+(r.count<full?'cw-limited':'')+'"><span>'+esc(r.name)+' <small>#'+r.id+'</small></span><strong>'+
      (!r.count?'不发送':r.count<full?'只发 '+r.count+' 题':r.count+' 题')+'</strong></li>'
    const receipt=plan.recipients.slice().sort((a,b)=>a.count-b.count)
    box('核对作业','<div class="cw-form" id="cw-preview">'+
      intro(payload.label,plan.className+' · '+(payload.due?'截止 '+payload.due+'（北京时间）':'无截止日'))+
      '<div class="cw-totals"><span><b>'+plan.students+'</b>接收人数</span><span><b>'+plan.count+'</b>不同题目</span><span><b>'+plan.deliveries+'</b>合计发题</span></div>'+
      (!plan.students?'<p class="cw-note">这次没有可接收的学生。请改选适合的课程或调整名单。</p>':
        exceptions.length?'<p class="cw-note">有 '+exceptions.length+' 人只能收到部分题目或不接收。已按学习路线筛选，未收到的题不计入未交。</p>':'')+
      '<section><h3>按知识点核对</h3><ul>'+plan.points.map(p=>'<li><span>'+esc(p.title)+' <small>'+esc(p.revision?'扩展课 · 第 '+p.revision+' 版 · '+['全年龄段','青少年和成人','仅成人'][p.minAge]:langNames[tongue(p.topic)])+'</small></span><strong>'+
        (p.students?p.students+' 人 × '+payload.perTopic+' 题':'不发送')+'</strong></li>').join('')+'</ul></section>'+
      '<section><h3>按学生核对 · '+receipt.length+' 人</h3><ul class="cw-review-list" tabindex="0" aria-label="各学生的接收题数">'+receipt.map(learner).join('')+'</ul></section>'+
      msg+(plan.students?action('send','发布给 '+plan.students+' 人','primary'):'')+
      action('edit','返回修改')+action('reset','刷新班级名单','link')+'</div>')
    const panel=dlg.querySelector('#cw-preview')
    panel.addEventListener('click',async e=>{
      const k=e.target.closest('button')?.dataset.action
      if(k==='edit')return write()
      if(k==='reset')return roster(gid)
      if(k!=='send'||panel.dataset.busy)return
      panel.dataset.busy='1'
      const send=panel.querySelector('[data-action=send]')
      panel.querySelectorAll('button').forEach(b=>b.disabled=true)
      send.textContent='正在发布…'
      let published
      try{
        published=await call('publishAssignment',{...payload,proof:plan.proof})
        if(!panel.isConnected)return
        box('作业已发布','<div class="cw-form" id="cw-receipt">'+
          intro(payload.label,plan.className+' · 第 '+published.batch+' 批')+
          info(published.students+' 人收到作业，共发出 '+published.deliveries+' 道题。'+(published.replayed?'已找到上次发布记录，没有重复发送。':''))+
          btn('查看班级作业','roster('+gid+')','primary')+btn('返回家庭与学校','relations()','soft')+'</div>')
      }catch(error){
        if(!panel.isConnected)return
        const stale=[400,403,409].includes(error.status)
        panel.querySelectorAll('button').forEach(b=>b.disabled=false)
        send.textContent=stale?'请先重新核对':'重试发布'
        send.disabled=stale
        fail(panel,stale?error.message:'暂时无法确认结果。点「重试发布」核实，不会重复发给学生。')
      }finally{delete panel.dataset.busy}
    })
  }
  write()
}
