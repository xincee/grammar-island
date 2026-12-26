// All times in this view are calculated from the service clock. A schedule can
// restrict a feature, never grant it. No drafts or family data in web storage.
const QuietHours=(()=>{
  const C=QuietClock,all=[1,2,3,4,5,6,7]
  let serial=0,timer,restore
  function abandon(){
    serial++
    clearTimeout(timer)
    if(restore)document.removeEventListener('visibilitychange',restore)
    restore=null
    dlg.classList.remove('quiet-room')
  }
  function owner(){
    const id=++serial,ticket=sessionKey,key=storageKey(),head=dlg.firstElementChild
    return ()=>id===serial&&ticket===sessionKey&&sessionCurrent()&&key===storageKey()&&dlg.firstElementChild===head
  }
  const act=(key,label,kind='',attr='')=>`<button data-quiet="${key}" class="qh-act ${kind}" type="button" ${attr}>${esc(label)}</button>`
  const pair=(a,b)=>`<div class="qh-pair">${a}${b}</div>`
  const error=e=>e.status?e.message:'暂时连不上学习服务，请检查网络再试。'
  const noticeLine=message=>`<p class="qh-note">${esc(message)}</p>`
  function screen(title,html,handler){
    box(title,`<div class="qh">${html}<p tabindex="-1" role="alert" hidden class="qh-alert"></p></div>`)
    dlg.classList.add('quiet-room')
    const root=dlg.querySelector('.qh'),alert=root.querySelector('.qh-alert'),owns=owner()
    const active=()=>root.isConnected&&dlg.open&&owns()
    const warn=message=>{
      alert.hidden=false
      alert.textContent=message
      alert.focus({preventScroll:true})
      alert.scrollIntoView({block:'nearest'})
    }
    root.onclick=async e=>{
      const b=e.target.closest('[data-quiet]')
      if(!b||b.disabled||root.dataset.busy||!active())return
      root.dataset.busy=b.dataset.quiet
      root.setAttribute('aria-busy','true')
      alert.hidden=true
      try{await handler(b.dataset.quiet,b,active,root)}
      catch(err){
        if(!active())return
        warn(error(err))
        if([409,403].includes(err.status)){
          const reload=document.createElement('button')
          reload.type='button'
          reload.className='qh-act'
          reload.dataset.quiet='reload'
          reload.textContent='放弃草稿，重新加载'
          alert.append(reload)
        }
      }finally{delete root.dataset.busy;root.removeAttribute('aria-busy')}
    }
    const titleNode=dlg.querySelector('h2')
    titleNode.tabIndex=-1
    titleNode.focus({preventScroll:true})
    return {root,active,warn}
  }
  // Junyi watches over the night harbour.
  const scene=()=>`<div aria-hidden="true" class="qh-isle"><svg viewBox="0 0 140 126" focusable="false">
    <path d="M105 5a21 21 0 1 0 22 28A22 22 0 0 1 105 5" fill="#ffdb89"/>
    <path d="m56 7 2 6 6 2-6 2-2 6-2-6-6-2 6-2Zm69 40 1 4 5 2-5 1-1 5-2-5-4-1 4-2Z" fill="#fff2bc"/>
    <circle cx="29" cy="28" r="1.7" fill="white"/><circle cx="74" cy="36" r="2.2" fill="white"/>
    <path d="M21 45 113 28 31 55Z" fill="#ffe597" opacity=".19"/>
    <path d="m15 101 6-50h12l7 50" fill="#fff5d9"/><path d="m18 73 18-8 1 10-20 9Z" fill="#f48368"/>
    <rect x="19" y="42" width="16" height="11" rx="2" fill="#ffe496"/><path d="m15 42 12-10 12 10Z" fill="#f78d77"/>
    <path d="M2 106Q20 81 42 92T99 93Q127 84 138 108Z" fill="#408b97"/>
    <path d="M4 104q15-7 32 0t33 0 33 0 33 0M27 115h22m32 4h42" fill="none" stroke="#96e3d5" stroke-width="4" stroke-linecap="round"/>
  </svg><span>${artOf('俊毅')}</span></div>`
  const hero=(tag,title,copy)=>`<div class="qh-hero"><div><small>${esc(tag)}</small><h3>${esc(title)}</h3><p>${esc(copy)}</p></div>${scene()}</div>`
  const clock=x=>C.labels[C.weekday(x.at)-1]+' '+C.clock(x.at)+' · 北京时间'
  const scope=x=>x.scope==='platform'?{scope:'platform'}:{scope:'family',target:x.target}
  const daysText=d=>d.length===7?'每天':d.join()==='1,2,3,4,5'?'周一至周五':d.join()==='6,7'?'周末':d.map(i=>C.labels[i-1]).join('、')
  function range(from,until){
    if(!from&&until===1440)return '全天'
    return C.hm(from)+' – '+(until<from?'次日 ':'')+C.hm(until)
  }
  const line=r=>`<div class="qh-line"><b>${range(r.from,r.until)}</b><span>${daysText(r.days)}</span><small>${r.features.map(k=>C.names[k]).join(' · ')}</small></div>`
  const status=x=>`<div class="qh-status">${C.features.map(k=>{
    const s=x.spans[k],now=C.state(s,x.at)
    return `<section data-feature="${k}" class="${now.quiet?'qh-asleep':''}"><div><strong>${C.names[k]}</strong><span>${now.quiet?'休息中':'非休息时段'}</span></div><small>${C.describe(s,x.at)}</small></section>`
  }).join('')}</div>`
  function schedule(x){
    return `<details class="qh-days"><summary>查看完整一周</summary><p>仅显示休息时段，跨夜的时段按自然日拆开。时间均为北京时间。</p>${all.map(day=>{
      const list=C.features.map(k=>[k,C.daily(x.spans[k],day)]).filter(([,segments])=>segments.length)
      return `<section><h4>${C.labels[day-1]}</h4>`+(list.length?list.map(([k,intervals])=>`<div><b>${C.names[k]}</b><span>${intervals.map(v=>range(...v)).join('、')}</span></div>`).join(''):'<small>未设休息时段</small>')+'</section>'
    }).join('')}</details>`
  }
  const note='休息时仍可看课、听示范、做作业。休息结束后，仍需符合家长授权、开放时间和次数等条件。'
  const effect='麦克风包括本机跟读录音和语音输入。只暂停麦克风时，已获许可的 AI 学伴仍可打字使用。'
  function back(x){return x.scope==='platform'?panel():relations()}
  const identity=x=>x.scope==='platform'?'全部未成年学生':x.login
  const reload=(x,active)=>open(scope(x),active)
  async function open(target,active=owner()){
    try{
      const x=await call('quietSettings',target)
      if(active())draft(x,x.rules)
    }catch(e){if(active())notice(error(e))}
  }
  const family=target=>open({scope:'family',target})
  const platform=()=>open({scope:'platform'})
  function draft(x,rules,flash=''){
    const global=x.scope==='platform',changed=JSON.stringify(rules)!==JSON.stringify(x.rules)
    const html=hero(global?'平台管理 · 北京时间':'家庭设置 · 北京时间',identity(x),
      global?'这里的时段适用于所有未成年学生。家庭可另外增加休息时间。':'只修改你设置的时段。平台和其他家长的时段也会生效。')+
      (flash?`<p class="qh-ok" role="status">${esc(flash)}</p>`:'')+
      `<div class="qh-title"><h3>${global?'平台时段':'我设置的时段'}</h3><span>${rules.length} / ${C.limit}</span></div>`+
      (rules.length?`<ol class="qh-rules">${rules.map((r,i)=>`<li>${line(r)}<div>${act('edit','编辑','',`data-n="${i}" aria-label="编辑第 ${i+1} 个时段"`)}${act('remove','移除','qh-del',`data-n="${i}" aria-label="移除第 ${i+1} 个时段"`)}</div></li>`).join('')}</ol>`:
        '<p class="qh-empty">还没有时段。可添加晚间、午休或上课时间。</p>')+
      (rules.length<C.limit?act('add','＋ 添加时段','qh-dash'):'')+
      (changed?'<p class="qh-warn">草稿未保存。关闭或离开将放弃修改。</p>'+act('preview',global?'预览平台时段':'预览合并结果','qh-main'):
        `<div><h3>${global?'平台安排':'孩子的合并安排'}</h3><small>${clock(x)} 更新</small></div>`+status(x)+schedule(x))+
      noticeLine(effect+' '+note)+
      pair(act('reload',changed?'放弃修改':'刷新时段'),act('back',global?'返回工作台':'返回家庭与学校'))
    screen(global?'未成年人休息时段':'设置休息时段',html,async(k,b,active)=>{
      const i=Number(b.dataset.n)
      if(k==='reload')return reload(x,active)
      if(k==='back')return back(x)
      if(k==='add'||k==='edit')return edit(x,rules,k==='add'?rules.length:i)
      if(k==='remove')return draft(x,rules.filter((_,j)=>j!==i),'已从草稿移除，保存后才生效。')
      if(k==='preview'){
        const result=await call('quietPreview',{...scope(x),rules,version:x.version})
        if(active())preview(x,result)
      }
    })
  }
  const check=(name,v,l,on)=>`<label><input type="checkbox" name="${name}" value="${v}" ${on?'checked':''}><span>${esc(l)}</span></label>`
  function edit(x,rules,n){
    const r=rules[n]||{days:all,from:1260,until:420,features:C.features}
    const fields=`<div><small>${esc(identity(x))} · 北京时间</small><h3>从哪几天开始休息？</h3></div>
      <fieldset class="qh-choices" aria-label="每周重复"><div class="qh-fast">${act('daily','每天')}${act('school','周一至周五')}${act('weekend','周末')}</div>
      <div class="qh-dow">${all.map(d=>check('days',d,C.labels[d-1],r.days.includes(d))).join('')}</div></fieldset>
      <div class="qh-dial">${check('allday','yes','全天休息',!r.from&&r.until===1440)}
        <div class="qh-pair"><label>开始时间<input type="time" step="60" required name="from" value="${C.hm(r.from)}"></label>
        <label>结束时间<input type="time" step="60" required name="until" value="${C.hm(r.until%1440)}"></label></div>
        <p class="qh-hint" aria-live="polite"></p>
      </div>
      <fieldset class="qh-choices"><legend>暂停哪些功能？</legend><div class="qh-kinds">${C.features.map(k=>check('features',k,C.names[k],r.features.includes(k))).join('')}</div></fieldset>`+
      noticeLine(effect)+pair(act('cancel','取消'),act('apply','加入草稿','qh-main'))
    const {root,warn}=screen(rules[n]?'编辑时段':'添加时段',fields,(k,b,active,root)=>{
      if(k==='cancel')return draft(x,rules)
      if(k==='apply'){
        const next=read()
        if(!next.days.length)return warn('请至少选择一个开始休息的星期。')
        if(!next.features.length)return warn('请至少选择一个要暂停的功能。')
        if(!C.valid([next])||(!field('allday').checked&&next.from===0&&next.until===1440))return warn('请填好开始和结束时间。若要暂停一整天，请选“全天休息”。')
        const list=rules.slice()
        list[n]=next
        return draft(x,C.normalize(list))
      }
      const group={daily:all,school:all.slice(0,5),weekend:[6,7]}[k]
      if(group)for(const el of root.querySelectorAll('[name=days]'))el.checked=group.includes(Number(el.value))
      update()
    })
    const field=name=>root.querySelector('[name="'+name+'"]')
    const selected=name=>Array.from(root.querySelectorAll('[name="'+name+'"]:checked'),node=>node.value)
    const minutes=name=>field(name).valueAsNumber/60000
    function read(){
      const full=field('allday').checked
      const until=minutes('until')
      return {days:selected('days').map(Number),features:selected('features'),from:full?0:minutes('from'),until:full||until===0?1440:until}
    }
    function update(){
      const full=field('allday').checked,r=read()
      field('from').disabled=field('until').disabled=full
      root.querySelector('.qh-hint').textContent=(!r.days.length?'请选择开始休息的日子。':
        !full&&r.from===0&&r.until===1440?'开始和结束都是零点。请勾选“全天休息”或调整时间。':
        !C.valid([{...r,features:C.features}])?'请选择不同的开始和结束时间。':
        daysText(r.days)+' '+range(r.from,r.until)+(r.until<r.from?'，包括次日凌晨。':'。'))
    }
    root.oninput=update
    update()
  }
  function preview(x,result){
    const global=x.scope==='platform',rules=result.rules
    const full=C.features.filter(k=>{const s=C.state(result.spans[k],result.at);return s.quiet&&!s.change})
    const body=hero('待确认 · '+clock(result),identity(x),global?'确认后覆盖平台时段。每个家庭另设的时段仍然生效。':'这里已合并平台和所有绑定家长的休息时段。')+
      (full.length?`<p class="qh-warn">${full.map(k=>C.names[k]).join('、')}将整周暂停，直到时段调整。</p>`:'')+
      status(result)+schedule(result)+
      `<h3>将保存的${global?'平台':'个人'}设置</h3>`+
      (rules.length?`<ol class="qh-rules">${rules.map(r=>`<li>${line(r)}</li>`).join('')}</ol>`:
        noticeLine(global?'清空平台时段，保留家庭安排。':'清空你给这个孩子设置的时段。'))+
      noticeLine('保存后立即生效。进入休息时段时，相关在线对战将取消，正在进行的语音输入或跟读录音会停止。'+note)+
      pair(act('edit','返回修改'),act('save',global?'确认应用到全平台':'确认保存','qh-main'))
    screen(global?'预览平台时段':'预览合并结果',body,async(k,b,active)=>{
      if(k==='reload')return reload(x,active)
      if(k==='edit')return draft(x,rules)
      if(k==='save'){
        const updated=await call('saveQuietHours',{...scope(x),version:result.version,rules,proof:result.proof})
        if(active())draft(updated,updated.rules,updated.replayed?'已处理过这次保存。这里显示最新安排。':'休息时段已保存。')
      }
    })
  }
  const today=x=>hero(clock(x),'俊毅的休息提醒',C.features.some(k=>C.state(x.spans[k],x.at).quiet)?
    '有些功能正在休息。我们还可以一起听例句。':'现在没有功能在休息。每项功能仍遵守原来的使用条件。')+status(x)
  async function mine(own=owner()){
    let x
    try{x=await call('myQuietHours')}catch(e){if(own())notice(error(e));return}
    if(!own())return
    const {root,active}=screen('我的休息时段',
      `<div class="qh-today">${today(x)}</div><div class="qh-table">${schedule(x)}</div>`+
      noticeLine('这里显示合并后的安排。'+note)+pair(act('refresh','刷新时段'),act('back','返回家庭与学校')),(k)=>{
        if(k==='refresh')return refresh(true)
        if(k==='back')return relations()
      })
    let request=0
    async function refresh(manual){
      clearTimeout(timer)
      if(!active()||document.hidden)return
      const n=++request
      try{
        x=await call('myQuietHours')
        if(!active()||request!==n)return
        const el=root.querySelector('.qh-table')
        const expanded=el.firstElementChild?.open,focused=el.contains(document.activeElement)
        root.querySelector('.qh-today').innerHTML=today(x)
        el.innerHTML=schedule(x)
        el.firstElementChild.open=expanded
        if(focused)el.querySelector('summary').focus({preventScroll:true})
        if(manual)notice('已刷新休息时段')
      }catch(e){
        if(!active()||request!==n)return
        root.querySelector('.qh-today').innerHTML=noticeLine(error(e)+' 暂时无法显示当前安排。')
        root.querySelector('.qh-table').replaceChildren()
      }
      if(active()&&request===n)arm()
    }
    function arm(){
      clearTimeout(timer)
      if(!document.hidden)timer=setTimeout(refresh,Math.max(1200,60100-x.at%60000))
    }
    restore=()=>{if(document.hidden)clearTimeout(timer);else refresh()}
    document.addEventListener('visibilitychange',restore)
    arm()
  }
  function breakNotice(window){
    screen('休息一下',hero('俊毅的提醒','AI 学伴休息中',window.change?C.when(window.at,window.change)+' 结束休息。你还可以听例句、上课和做作业。':'本周每天都休息。我们还可以听例句、上课和做作业。')+
      pair(act('hours','我的休息时段'),act('study','离线课程','qh-main')),(k,b,active)=>k==='hours'?mine(active):go(1))
  }

  // Strictly monotonic countdown, so changing a phone's wall clock cannot
  // extend the recording window. Only poll during a take or retained clip.
  function watch(kind,initial,sent,current,stop){
    const speech=kind==='speech'
    let cutoff,probe,timeout,closed=false,deadline=Infinity
    const cancel=()=>{
      closed=true
      clearTimeout(cutoff)
      clearTimeout(probe)
      clearTimeout(timeout)
    }
    const finish=message=>{
      if(!closed&&current()){
        cancel()
        stop(message)
      }else cancel()
    }
    const offline='无法核对语音权限，本次已停止。请联网后重试。'
    function update(data,at){
      const parts=speech?[data.mic,data.tutor]:[data.mic]
      const quiet=parts.find(s=>s?.quiet)
      if(quiet)return finish(quiet.message)
      if(initial.grant!==data.grant||(speech?!data.tasks?.includes('speech'):!data.allowed))
        return finish('家庭授权或休息时段有变化，本次已停止。请重新开始。')
      for(const part of parts)if(part?.change!=null)deadline=Math.min(deadline,at+part.change-part.at)
      if(Number.isFinite(deadline)){
        const ms=deadline-performance.now()
        const limit=()=>finish('已进入休息时段，本次语音已清除。你仍可以听示范。')
        if(ms<=0)return limit()
        clearTimeout(cutoff)
        cutoff=setTimeout(limit,ms)
      }
      if(initial.grant)probe=setTimeout(recheck,4000)
    }
    async function recheck(){
      if(closed||!current())return cancel()
      const at=performance.now()
      timeout=setTimeout(()=>finish(offline),4000)
      try{
        const data=await call(speech?'aiPermissions':'recordingPermission',{watch:true})
        clearTimeout(timeout)
        if(!closed&&current())update(data,at)
      }catch{finish(offline)}
    }
    if(current())update(initial,sent)
    return cancel
  }
  return {mine,family,platform,abandon,breakNotice,watch}
})()
