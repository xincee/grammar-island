const DayEditor=(()=>{
  // The checkboxes are the editable membership list. The ordered selection is
  // kept separately, so search, collapsing and moving items never discard it.
  const panels=new WeakMap()
  const profile=()=>account?record().draft:read(guestSlot)
  const pref=()=>[$('#count').value,$('#mode').value,$('#focusLevel').value].join('|')
  function open() {
    if(!sessionCurrent())return notice('学习账号已变化，请重新打开。')
    if(desk().date!==today())go(0)
    const day=DayVoyage.readDay(),map=new Map(all.map(x=>[x.id,x]))
    const list=[...new Set([...routeOrder(), ...map.keys()])].map(id=>map.get(id)).filter(Boolean)
    const ids=day.list.map(x=>x.id)
    box('调整学习计划',`<div class="de-form">
      <div class="de-grid">
        <label>每天几课<select id="count">${options([1,2,3,4,5,6,7,8,9,10],u.count)}</select></label>
        <label>优先级别<select id="focusLevel"><option value="">不限级别</option>${options(levelsHere(),desk().focusLevel)}</select></label>
      </div>
      <label>推荐方式<select id="mode">${options(['顺序推荐','随机推荐','优先复习'],u.mode)}</select></label>
      <div class="de-summary">
        <div class="dv-top"><h3>今天学什么</h3><button class="link" data-de-auto>${icon('history')}重新推荐</button></div>
        <ol class="de-order" aria-label="今天的学习顺序"></ol>
        <p class="de-count" role="status"></p>
      </div>
      <details class="de-pick">
        <summary>手动选课<span class="de-badge"></span>${icon('down')}</summary>
        <div class="de-search"><input type="search" id="de-search" aria-label="搜索课程" placeholder="搜课名或外文名" maxlength="100" autocomplete="off">
        <button type="button" class="link" data-de-clear>清空已选</button></div>
        <small role="status" class="de-match"></small>
        <div class="de-choices">${list.map(x=>`<label><input type="checkbox" value="${x.id}" ${ids.includes(x.id)?'checked':''}><span>${esc(x.v[0])}<small>${esc(x.v[1])}</small></span><small>${esc(x.level)}</small></label>`).join('')}</div>
      </details>
      <label class="de-switch"><input type="checkbox" id="mute" ${u.mute?'checked':''}>关闭鼓励音效</label>
      ${reminderControls()}
      <div class="de-actions">${btn('保存计划','setPlan()','primary')}</div>
    </div>`)
    const root=dlg.querySelector('.de-form')
    const s={root,map,ids,initial:ids.slice(),checks:[...root.querySelectorAll('.de-choices input')],
      prefs:pref(),kept:day.done.map(x=>x.id),ticket:sessionKey,owner:storageKey(),day:today(),
      route:studyPath(),manual:false,base:JSON.stringify(profile()),valid:SetPractice.capture(list.map(x=>x.id)),
      initialState:JSON.stringify(u),saving:false}
    panels.set(root,s)
    root.onchange=e=>{
      if(e.target.matches('.de-choices input')){
        s.manual=true
        readChecks(s)
        render(s)
      } else if(e.target.matches('select')&&pref()!==s.prefs){
        if(!s.manual) auto(s)
        else {s.prefs=pref();render(s)}
      }
    }
    root.onclick=e=>{
      const b=e.target.closest('button')
      if(!b||!root.isConnected)return
      if(b.hasAttribute('data-de-auto'))return auto(s)
      if(b.hasAttribute('data-de-clear')){
        s.previous=s.ids.slice();s.ids=[];s.manual=true;render(s)
        return
      }
      if(b.hasAttribute('data-de-restore')){
        s.ids=s.previous?.length?s.previous.slice():s.initial.slice();s.manual=true;render(s)
        return
      }
      if(b.dataset.deMove){
        const i=Number(b.closest('[data-de-id]').dataset.deId)
        const at=s.ids.indexOf(i),direction=b.dataset.deMove,to=at+(direction==='up'?-1:1)
        if(at<0)return
        if(direction==='remove'){
          s.previous=s.ids.slice()
          s.ids.splice(at,1)
        }else{
          if(to<0||to>=s.ids.length)return
          ;[s.ids[at],s.ids[to]]=[s.ids[to],s.ids[at]]
        }
        s.manual=true;render(s)
        const atId=direction==='remove'?s.ids[Math.min(at,s.ids.length-1)]:i
        const row=root.querySelector(`[data-de-id="${atId}"]`)
        const focus=row?.querySelector(`[data-de-move="${direction}"]:enabled`)||
          row?.querySelector('button:enabled')||root.querySelector('[data-de-restore]')
        focus?.focus({preventScroll:true})
        focus?.scrollIntoView({block:'nearest'})
      }
    }
    const search=root.querySelector('#de-search')
    search.oninput=()=>{
      const key=LessonBank.normalized(search.value)
      let n=0
      for(const input of s.checks){
        const label=input.closest('label')
        label.hidden=!LessonBank.normalized(label.textContent).includes(key)
        if(!label.hidden)n++
      }
      root.querySelector('.de-match').textContent=key?n?'找到 '+n+' 课，其他选择会保留。':'没找到，试试换个词。':''
    }
    render(s)
    SetPractice.watch([],s.valid)
  }
  function auto(s) {
    s.prefs=pref()
    s.manual=false
    s.ids=recommendedIds(Number($('#count').value),$('#mode').value,$('#focusLevel').value,s.kept)
    render(s)
  }
  function readChecks(s) {
    const ids=s.checks.filter(x=>x.checked).map(x=>Number(x.value))
    const ordered=[...new Set([...s.ids.filter(id=>ids.includes(id)),...ids])]
    if(!same(ordered,s.ids))s.manual=true
    s.ids=ordered
  }
  function render(s) {
    const {root,ids,map,manual,kept}=s
    const draw=(dir,label,x,disabled=false)=>`<button type="button" aria-label="${label}${esc(x.v[0])}" data-de-move="${dir}" ${disabled?'disabled':''}>${icon(dir==='remove'?'close':'next')}</button>`
    for(const x of s.checks)x.checked=ids.includes(+x.value)
    root.querySelector('.de-order').innerHTML=ids.map((id,index)=>{
      const x=map.get(id)
      return `<li data-de-id="${id}"><span>${index+1}</span><b>${esc(x.v[0])}${DayVoyage.learned(x)?'<small>今天已学</small>':''}</b>
      ${draw('up','上移',x,index===0)}${draw('down','下移',x,index===ids.length-1)}${draw('remove','移出',x)}</li>`
    }).join('')||'<li class="de-empty">还没选课<button class="link" data-de-restore>恢复选择</button></li>'
    root.querySelector('.de-badge').textContent='已选 '+ids.length+' 课'
    const note=manual?'手动安排只用于今天。明天按每天 '+$('#count').value+' 课推荐。':
      ids.length>Number($('#count').value)&&kept.length>Number($('#count').value)?'保留今天已学的课，明天按新数量推荐。':
        '可以调整顺序。今天已学的记录会保留。'
    root.querySelector('.de-count').textContent='今天共 '+ids.length+' 课。'+note
  }
  function savePlan() {
    const root=dlg.querySelector('.de-form'),s=panels.get(root)
    if(!s||s.saving||!dlg.open)return
    if(!sessionCurrent()||sessionKey!==s.ticket||storageKey()!==s.owner){
      closeBox()
      return notice('学习账号已变化，本次修改没有保存。')
    }
    // A second tab can write between storage events. Never overwrite a newer
    // draft with this dialog's snapshot, even for an offline guest.
    if(JSON.stringify(profile())!==s.base||JSON.stringify(u)!==s.initialState||!s.valid()||
        studyPath()!==s.route||today()!==s.day){
      closeBox()
      if(today()!==s.day&&JSON.stringify(profile())===s.base)go(0)
      return notice('学习记录已变化，请刷新后重新调整计划。')
    }
    readChecks(s)
    if(!s.manual&&s.prefs!==pref())auto(s)
    if(!s.ids.length&&(s.manual||root.querySelector('details').open))return notice('至少选一个语法点')
    if(s.ids.length>500)return notice('最多选 500 课，请移出几课再保存。')
    const reminder=requestedAlert()
    if(Number.isNaN(reminder))return notice('请选择提醒时间')
    const before=u
    s.saving=true
    try{
      u=structuredClone(before)
      u.count=Number($('#count').value)
      u.mode=$('#mode').value
      const focus=$('#focusLevel').value
      if((desk().focusLevel||'')!==focus)startUnits(focus)
      desk().focusLevel=focus
      u.mute=$('#mute').checked
      desk().plan=[...s.ids]
      desk().date=s.day
      saveDraft(u)
    }catch{
      u=before
      s.saving=false
      return notice('计划还没保存。请检查本机存储后重试。')
    }
    let message='已保存学习计划'
    try{
      if(reminder!==null&&reminder!==window.IslandReminder.getMinute())window.IslandReminder.setMinute(reminder)
    }catch{message='计划已保存，本机提醒设置失败。'}
    go(0)
    notice(message)
  }
  return {open,savePlan}
})()
