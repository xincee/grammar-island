// Class feedback uses only approved prompts. Each button stays bound to the
// exact attempt the teacher reviewed. Closing a dialog drops unsent selections.
function missingFeedback(w){
  return w.available!==0 && w.correct!==null && w.hasFeedback===false
}
function feedbackEntry(gid,students){
  const results=students.flatMap(s=>s.work).filter(w=>w.correct!==null&&w.hasFeedback!==undefined)
  if(!results.length)return ''
  const count=results.filter(missingFeedback).length
  return btn(count?'作业反馈 · '+count+' 份待反馈':'作业反馈','feedbackBatches('+gid+')','soft')
}
async function feedbackBatches(gid){
  const heading=dlg.querySelector('h2')
  const {students,className}=await readRoster(gid)
  if(!heading?.isConnected)return
  const items=new Map()
  for(const s of students)for(const w of s.work){
    if(w.correct===null)continue
    if(!items.has(w.id))items.set(w.id,{...w,answered:0,waiting:0,notes:0})
    const group=items.get(w.id)
    group.answered++
    if(missingFeedback(w))group.waiting++
    if(w.hasFeedback)group.notes++
  }
  const groups=[...items.values()].sort((a,b)=>Number(!!b.waiting)-Number(!!a.waiting)||b.id-a.id)
  box('作业反馈','<div class="cw-form" id="cw-batches">'+
    '<div class="cw-intro">'+characterArt[0]+'<div><b>'+esc(className)+'</b><small>先看作答，再选一句建议。订正后可以再次反馈。</small></div></div>'+
    '<label>查找已交的题目<input type="search" placeholder="作业名或知识点" aria-label="查找已交的题目"></label>'+
    '<div class="cw-toggle" role="group" aria-label="反馈进度"><button data-show="waiting">待反馈</button><button data-show="all">全部已交</button></div>'+
    '<div class="cw-groups"></div>'+btn('返回班级','roster('+gid+')','soft')+'</div>')
  const root=dlg.querySelector('#cw-batches')
  let filter=groups.some(g=>g.waiting)?'waiting':'all',limit=15
  function update(){
    root.querySelectorAll('[data-show]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.show===filter)))
    const query=root.querySelector('input').value.trim().toLowerCase()
    const list=groups.filter(w=>(filter==='all'||w.waiting)&&(w.label+' '+w.point).toLowerCase().includes(query))
    root.querySelector('.cw-groups').innerHTML=(list.slice(0,limit).map(w=>
      '<button class="cw-group" data-wid="'+w.id+'"><small>'+esc(w.label)+' · 题号 '+w.id+'</small><b>'+esc(w.point)+'</b>'+
      '<span>'+w.answered+' 人已交 · '+w.notes+' 人已反馈</span><strong>'+(w.waiting?'待反馈 '+w.waiting+' 人':'查看作答')+icon('next')+'</strong></button>'
    ).join('')||info('没有符合条件的作答。'))+(list.length>limit?'<button class="soft" data-more>加载更多</button>':'')
  }
  root.addEventListener('input',()=>{limit=15;update()})
  root.addEventListener('click',event=>{
    const b=event.target.closest('button')
    if(!b)return
    if(b.dataset.show){filter=b.dataset.show;limit=15;update()}
    else if(b.hasAttribute('data-more')){limit+=15;update()}
    else if(b.dataset.wid)feedbackWriter(gid,Number(b.dataset.wid))
  })
  update()
}
async function feedbackWriter(gid,wid){
  const heading=dlg.querySelector('h2')
  const data=await call('reviewClasswork',{gid,wid})
  if(!heading?.isConnected)return
  const {label,title,students,prompts}=data
  const writable=s=>s.available&&!s.message
  const hasChoice=students.some(writable)
  const attempt=s=>s.attempt?'第 '+s.attempt+' 次订正':'首次作答'
  const answer=s=>'<div class="cw-response"><div><b>'+esc(s.name)+'</b> <small>'+attempt(s)+' · '+(s.correct?'答对':'再练练')+'</small></div>'+
    '<p>'+said(s.question)+'</p><small>选择 '+esc(s.selected||'未记录')+' · 答案 '+esc(s.answer)+'</small>'+
    (s.message?'<p class="cw-sent">已反馈 · '+esc(s.message)+'</p>':s.available?'':'<small>当前学习路线已暂停</small>')+'</div>'
  const checkbox=s=>writable(s)?'<label><input type="checkbox" value="'+s.id+'" aria-label="选择 '+esc(s.name)+'">'+answer(s)+'</label>':answer(s)
  box('给这道题反馈','<div class="cw-form" id="cw-writer">'+
    '<div class="cw-intro">'+characterArt[0]+'<div><b>'+esc(title)+'</b><small>'+esc(label)+' · 题号 '+wid+'</small></div></div>'+
    '<section><h3>最近一次作答</h3>'+
    (students.length>4?'<input type="search" id="cw-lookup" placeholder="按账号或编号查找" aria-label="查找作答学生">'+
      '<select id="cw-subset" aria-label="按作答状态筛选"><option value="all">全部作答</option><option value="needed">待反馈</option><option value="miss">本次答错</option><option value="hit">本次答对</option><option value="retry">已订正</option><option value="chosen">已选择</option></select>':'')+
    (hasChoice?'<div class="cw-pair"><button data-set="all" class="soft">选择待反馈</button><button data-set="clear" class="link">清空选择</button></div>':'')+
    '<small class="cw-page" role="status"></small><div class="cw-candidates" role="group" aria-label="选择要反馈的作答"></div>'+
    '<div class="cw-pair cw-pages"><button class="soft" data-page="-1">上一组</button><button class="soft" data-page="1">下一组</button></div></section>'+
    (hasChoice?'<section><label>给学生的反馈<select id="cw-prompt">'+prompts.map((r,i)=>'<option value="'+i+'">'+esc(r.name)+'</option>').join('')+'</select></label>'+
      '<p class="cw-sent" id="cw-note" aria-live="polite"></p><small>仅发送上面的文字。每次作答可反馈一次，发出后无法修改。</small>'+
      '<p class="cw-names" role="status"></p></section><p class="cw-error" role="alert" hidden></p>'+
      '<button id="cw-deliver" class="primary" disabled>请先选择学生</button>':'')+
      btn('刷新作答','feedbackWriter('+gid+','+wid+')','soft')+btn('返回作业反馈','feedbackBatches('+gid+')','link')+'</div>')
  const root=dlg.querySelector('#cw-writer'),get=s=>root.querySelector(s),submit=get('#cw-deliver')
  const picked=new Set(),all=students.slice().sort((a,b)=>Number(writable(b))-Number(writable(a)))
  const selected=()=>students.filter(s=>picked.has(s.id)&&writable(s))
  const prompt=()=>prompts[Number(get('#cw-prompt').value)]
  let start=0,list=all
  const limit=20
  function draw(){
    const q=(get('#cw-lookup')?.value||'').trim().toLowerCase()
    const mode=get('#cw-subset')?.value||'all'
    list=all.filter(s=>(s.name+' #'+s.id).toLowerCase().includes(q)&&(
      mode==='all'||mode==='needed'&&writable(s)||mode==='miss'&&!s.correct||mode==='hit'&&s.correct||
      mode==='retry'&&s.attempt>0&&s.correct||mode==='chosen'&&picked.has(s.id)))
    if(start>=list.length)start=0
    get('.cw-page').textContent=list.length?'显示 '+(start+1)+'–'+Math.min(start+limit,list.length)+' / '+list.length+' 人':'没有符合条件的作答'
    get('.cw-candidates').innerHTML=list.slice(start,start+limit).map(checkbox).join('')
    get('.cw-candidates').scrollTop=0
    get('.cw-pages').hidden=list.length<=limit
    get('[data-page="-1"]').disabled=start===0
    get('[data-page="1"]').disabled=start+limit>=list.length
    if(hasChoice){
      const count=list.filter(writable).length
      get('[data-set=all]').textContent='选中待反馈 '+count+' 人'
      get('[data-set=all]').disabled=!count
      update()
    }
  }
  function update(){
    const members=selected()
    for(const input of root.querySelectorAll('[type=checkbox]'))input.checked=picked.has(Number(input.value))
    get('#cw-note').textContent=prompt().text
    get('.cw-names').textContent=members.length?'将发给 '+members.map(s=>s.name).join('、'):'还没有选择学生'
    submit.disabled=!members.length||members.length>500
    submit.textContent=members.length>500?'请分批选择，每次最多 500 人':members.length?'发送给 '+members.length+' 人':'请先选择学生'
  }
  get('#cw-lookup')?.addEventListener('input',()=>{start=0;draw()})
  get('#cw-subset')?.addEventListener('change',()=>{start=0;draw()})
  root.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{
    start+=Number(b.dataset.page)*limit
    draw()
    get('.cw-page').scrollIntoView({block:'center'})
  })
  draw()
  if(!hasChoice)return
  root.addEventListener('change',event=>{
    const c=event.target
    if(c.type==='checkbox'){
      if(!c.checked)picked.delete(Number(c.value))
      else if(picked.size===500)notice('请分批发送，每次最多 500 人')
      else picked.add(Number(c.value))
      if(get('#cw-subset')?.value==='chosen')return draw()
    }
    update()
  })
  root.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{
    if(b.dataset.set==='clear')picked.clear()
    else for(const s of list.filter(writable)){
      if(picked.size===500){notice('请分批发送，每次最多 500 人');break}
      picked.add(s.id)
    }
    draw()
  })
  submit.onclick=async()=>{
    if(submit.disabled||root.dataset.busy)return
    const targets=selected().map(({id,revision,attempt})=>({id,revision,attempt}))
    const payload={gid,wid,targets,code:prompt().code}
    root.dataset.busy='1'
    root.inert=true
    try{
      const result=await call('sendClassFeedback',payload)
      if(!root.isConnected)return
      box('反馈已送达','<div class="cw-form" id="cw-delivered">'+
        '<div class="cw-intro">'+characterArt[0]+'<div><b>'+esc(title)+'</b><small>'+
        (result.sent?result.sent+' 份新反馈':'')+(result.existing?' '+result.existing+' 份已发送，没有重复发送':'')+
        '</small></div></div><p class="cw-sent">'+esc(prompt().text)+'</p>'+
        btn('继续看作答','feedbackBatches('+gid+')','primary')+btn('返回班级','roster('+gid+')','soft')+'</div>')
    }catch(error){
      if(!root.isConnected)return
      const failure=get('.cw-error')
      failure.textContent=error.status?error.message:'未能确认结果，请刷新作答。已送达的反馈不会重复发送。'
      failure.hidden=false
      failure.scrollIntoView({block:'nearest'})
      if(error.status===409)submit.disabled=true
    }finally{root.inert=false;delete root.dataset.busy}
  }
  update()
}
function learnerFeedbackLink(unread){
  return Number.isInteger(unread)?btn('老师反馈'+(unread?' · '+unread+' 条未读':''),'myFeedback()',unread?'primary':'soft'):''
}
function feedbackCount(){
  return account?.role==='student'&&pendingWork.owner===account.id?(pendingWork.unread||0):0
}
function updateFeedbackCount(unread){
  if(!Number.isInteger(unread)||account?.role!=='student')return
  workRead++
  pendingWork={owner:account.id,count:workCount(),unread}
  if(!page&&u)goBehind()
}
function canReviewTopic(topic){
  return !!get(topic)&&suits(get(topic))&&(!spanish.isSpanish(topic)||langAllowed())
}
async function reviewHomeworkTopic(topic,back){
  if(!canReviewTopic(topic))return notice('当前学习路线没有这节课。')
  const lang=tongue(topic)
  if(lang!==nowLang()){
    if(!confirm('切换到'+langNames[lang]+'，复习这道题对应的课程？'))return
    const ticket=sessionKey
    await switchLang(lang)
    if(ticket!==sessionKey||!sessionCurrent()||nowLang()!==lang)return
  }
  learn(topic,{label:'返回作业',back})
}
function historyLessonButton(x,page){
  if(!canReviewTopic(x.topic))return '<small>当前学习路线不开放这节课。原作答和解析已保留。</small>'
  return btn('复习相关语法','reviewHomeworkTopic('+x.topic+',()=>submissionHistory('+page+'))','soft')
}
function noteBlock(n){
  return '<div class="cw-sent"><small>老师反馈 · '+(n.attempt?'第 '+n.attempt+' 次订正':'首次作答')+'</small><p>'+esc(n.message)+'</p></div>'
}
function feedbackExercise(n){
  if(!canReviewTopic(n.topic)||nowLang()!=='en'||tongue(n.topic)!=='en')return ''
  if(n.code==='rhythm'&&miEligible(n.topic))
    return '<button class="soft" data-shadow="'+n.topic+'">跟老米读本课例句</button>'
  if(['subject','time','compare'].includes(n.code)&&lensMatches(n.topic))
    return '<button class="soft" data-lens="'+n.topic+'">用放大镜拆解本课例句</button>'
  return ''
}
async function myFeedback(only=false,before){
  const heading=dlg.querySelector('h2'),started=sessionKey
  const res=await call('myClassFeedback',{unread:only,before})
  if(started!==sessionKey||heading!==dlg.querySelector('h2'))return
  updateFeedbackCount(res.unread)
  const card=n=>'<section data-letter="'+n.id+'"><small>'+esc(n.label)+' · '+esc(refundDate(n.issued))+'</small>'+
    '<h3>'+esc(n.title)+(n.opened?'':'<span class="cw-new">未读</span>')+'</h3>'+
    noteBlock(n)+'<details><summary>查看当时的作答</summary><p>'+said(n.question)+'</p>'+
    (n.selected?info('我的选择 · '+n.selected):'')+info('答案 '+n.answer+' · '+n.why)+'</details>'+
    feedbackExercise(n)+(canReviewTopic(n.topic)?'<button data-review="'+n.topic+'" class="soft">复习这节课</button>':'<small>当前路线不开放这节课，可查看原作答。</small>')+
    (!n.opened?'<button class="primary" data-ack="'+n.id+'">我读过了</button>':'')+'</section>'
  box('老师反馈','<div class="cw-form cw-learner" id="cw-inbox">'+
    '<div class="cw-intro">'+characterArt[4]+'<div><b>还有 '+res.unread+' 条未读</b><small>这是任课老师为你的作答选的建议。离开班级后也能回看。</small></div></div>'+
    '<div class="cw-toggle" role="group" aria-label="筛选反馈"><button data-only="no" aria-pressed="'+!only+'">全部</button><button data-only="yes" aria-pressed="'+only+'">只看未读</button></div>'+
    (res.items.map(card).join('')||info(only?'已读完本页的反馈。':'这里暂时没有反馈。'))+
    (res.more?'<button class="soft" data-before="'+res.items.at(-1).id+'">下一页</button>':'')+
    (before?'<button class="soft" data-first>回到第一页</button>':'')+
    btn('查看作业记录','submissionHistory()','soft')+btn('返回家庭与学校','relations()','link')+'</div>')
  const root=dlg.querySelector('#cw-inbox'),owner=storageKey(),path=studyPath()
  const valid=()=>sessionCurrent()&&started===sessionKey&&owner===storageKey()&&path===studyPath()
  root.addEventListener('click',async event=>{
    const b=event.target.closest('button')
    if(!b||b.disabled)return
    if(!valid())return closeBox()
    const d=b.dataset
    if(d.only)return myFeedback(d.only==='yes')
    if(d.before)return myFeedback(only,Number(d.before))
    if('first' in d)return myFeedback(only)
    if(d.review)return reviewHomeworkTopic(Number(d.review),()=>myFeedback(only,before))
    if(d.lens&&lensMatches(Number(d.lens)))return lensLesson(Number(d.lens),()=>{
      go(page)
      if(valid())myFeedback(only,before)
    })
    if(d.shadow&&miEligible(Number(d.shadow))){
      const topic=Number(d.shadow),src='a'+(u.age||0)+'_'+topic+'.m4a'
      shadowStudio(src,example(topic),voiceTracks[src].levels,
        '<button class="link" id="cw-back">返回老师反馈</button>','en',topic)
      dlg.querySelector('#cw-back').onclick=()=>{
        closeBox()
        if(valid())myFeedback(only,before)
      }
      return
    }
    if(!d.ack)return
    b.disabled=true
    try{
      const result=await call('openClassFeedback',{id:Number(d.ack)})
      if(!b.isConnected)return
      updateFeedbackCount(result.unread)
      root.querySelector('.cw-intro b').textContent='还有 '+result.unread+' 条未读'
      if(only)return myFeedback(true)
      b.closest('section').querySelector('.cw-new')?.remove()
      b.textContent='已读'
      b.className='soft'
    }catch(error){b.disabled=false;notice(error.message)}
  })
}
