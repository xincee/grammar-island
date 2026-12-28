// Notice content stays in the signed-in dialog. Only counts and expiry update
// the current session. The server checks ownership on every read and write.
const IslandSafety=(()=>{
  const categories={fairness:'对局公平',disturbance:'干扰他人',contact:'联系方式与隐私',conduct:'互动行为'}
  const grounds={mistake:'可能认错了人',device:'网络或设备出了问题',context:'当时的情况被误解了',ownership:'当时不是我在使用账号',other:'其他情况，请再核对一次'}
  const answers={not_proven:'现有记录不足以支持原来的判断。',mistaken:'核对后发现原来的判断有误。',reconsidered:'结合补充情况，决定撤销这次处理。',verified:'复核了相关记录，确认原来的判断有依据。',applies:'已考虑补充情况，原来的处理仍然适用。'}
  const decisions={lift:'撤销处理',uphold:'维持原处理'}
  const modes={none:'仅结案',notice:'发出提醒',limit:'限时暂停社交'}
  const btnFor=(action,title,style='soft',extra='')=>`<button type="button" class="${style}" data-safe="${action}" ${extra}>${title}</button>`
  const submit=title=>`<button type="submit" class="primary">${title}</button>`
  const choose=(values,first,selected)=> (first?`<option value="">${first}</option>`:'')+
    Object.entries(values).map(([key,value])=>`<option value="${esc(key)}"${key===selected?' selected':''}>${esc(value)}</option>`).join('')
  const select=(name,label,values,first,selected)=>`<label>${label}<select required name="${name}">${choose(values,first,selected)}</select></label>`
  const textBox=(name,label,hint,max=400,needed=true)=>`<label>${label}<textarea rows="3" name="${name}" maxlength="${max}"${needed?' required':''} placeholder="${esc(hint)}"></textarea></label>`
  const number=(name,label,max,value)=>`<label>${label}<input type="number" name="${name}" inputmode="numeric" step="1" min="1" max="${max}" value="${value}" required></label>`
  const local=t=>{
    if(!t)return '时间未留存'
    const date=new Date(t+8*3600000)
    return date.toISOString().slice(0,16).replace('T',' ').replaceAll('-','/')
  }
  const stamp=t=>local(t)+'（北京时间）'
  const paragraph=text=>`<p>${esc(text)}</p>`
  const hint=text=>`<p class="safe-note">${esc(text)}</p>`
  const result=text=>text?`<p class="safe-success" role="status">${esc(text)}</p>`:''
  const pill=(text,kind='')=>`<span class="safe-pill ${kind}">${esc(text)}</span>`
  const pair=(k,v)=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`
  const summary=lines=>`<dl class="safe-facts">${lines}</dl>`
  const narrative=(label,body)=>`<div class="safe-letter"><b>${esc(label)}</b><p dir="auto">${esc(body)}</p></div>`
  const hero=(kicker,title,copy,style='')=>`<section class="safe-hero ${style}"><div><small>${esc(kicker)}</small><h3>${esc(title)}</h3>${paragraph(copy)}</div><span aria-hidden="true">${artOf('俊毅')}</span></section>`
  const blanks=(title,copy)=>`<div class="safe-empty">${icon('flag')}<h3>${esc(title)}</h3>${paragraph(copy)}</div>`
  const pagers=(before,next)=>before||next?`<div class="safe-pair">${before?btnFor('first','回到最新'):''}${next?btnFor('more','查看更早的记录'):''}</div>`:''
  const tabs=(status,a,b)=>`<div class="safe-tabs" role="group" aria-label="切换记录">${btnFor('open',a,'','aria-pressed="'+(status==='open')+'"')}${btnFor('closed',b,'','aria-pressed="'+(status==='closed')+'"')}</div>`
  const tag=x=>x.appeal?.decision==='lift'?['已撤销']:x.active?['暂停中','warm']:x.hours?['已到期']:['提醒','cool']
  const staff=()=>['ops','admin'].includes(account?.role)
  const signed=()=>!!account&&sessionCurrent()
  let sequence=0
  function abandon(){sequence++}
  function owner(){
    const auth=sessionKey,key=storageKey(),head=dlg.querySelector('.head'),id=++sequence
    return ()=>id===sequence&&signed()&&auth===sessionKey&&key===storageKey()&&head===dlg.querySelector('.head')
  }
  function view(title,html,events){
    box(title,`<div class="safety">${html}<p class="safe-alert" tabindex="-1" role="alert" hidden></p></div>`)
    dlg.classList.add('safety-room')
    const root=dlg.querySelector('.safety'),key=storageKey(),ticket=sessionKey
    const active=()=>root.isConnected&&dlg.open&&key===storageKey()&&ticket===sessionKey&&signed()
    const alert=root.querySelector('.safe-alert')
    async function act(job,node){
      if(!job||!active()||root.dataset.busy)return
      root.dataset.busy=job
      root.setAttribute('aria-busy','true')
      alert.hidden=true
      try{await events(job,node,active,root)}
      catch(e){
        if(!active())return
        alert.textContent=e.status?e.message:'暂时无法确认结果。请重新打开记录，核对最新进度。'
        alert.hidden=false
        alert.focus({preventScroll:true})
        alert.scrollIntoView({block:'nearest'})
      }finally{
        delete root.dataset.busy
        root.removeAttribute('aria-busy')
      }
    }
    root.onclick=e=>{
      const node=e.target.closest('[data-safe]')
      if(node&&!node.disabled)act(node.dataset.safe,node)
    }
    root.onsubmit=e=>{
      e.preventDefault()
      act(e.target.dataset.safeForm,e.target)
    }
    return root
  }
  function entry(data,subtle=false){
    if(!signed()||account.role!=='student'||!data)return ''
    const n=data.unseen,active=!!data.until
    if(subtle&&!n&&!active)return ''
    const message=active?'线上社交暂时停用':n?'有新的处理进度':'查看提醒与申诉进度'
    return `<button class="safe-link${active?' limited':''}" onclick="IslandSafety.mine()">${icon('flag')}<span><b>社交通知</b><small>${message}</small></span>${n?pill(n+' 条未读','warm'):''}<i aria-hidden="true">›</i></button>`
  }
  function update(data){
    if(!signed()||!data||cache.safety?.at>data.at)return
    const {at,until,unseen}=data
    cache.safety={at,until,unseen}
    const slot=main.querySelector('[data-safety-slot]')
    if(slot)slot.innerHTML=entry(cache.safety,true)
    const cloudSlot=dlg.querySelector('[data-safety-home]')
    if(cloudSlot)cloudSlot.innerHTML=entry(cache.safety)
  }
  const compact=(job,id,lead,title,desc)=>`<button type="button" class="safe-ticket" data-safe="${job}" data-id="${id}"><span class="safe-cap">${lead}</span><b>${esc(title)}</b><small>${esc(desc)}</small><i aria-hidden="true">›</i></button>`
  const timeline=(x,at)=>{
    const a=x.appeal
    const items=[
      ['已发出通知',stamp(x.created),true],
      [a?'已提交申诉':at<x.deadline?'可申请复核':'申诉期已结束',a?grounds[a.reason]+' · '+local(a.created):local(x.deadline)+' 截止',!!a],
      [a?.decision?decisions[a.decision]:a?'等待独立复核':'由另一位审核人员复核',a?.decision?local(a.decided):a?'结果会送到这里。':'',!!a?.decision]
    ]
    if(!a&&at>=x.deadline)items.pop()
    return '<ol class="safe-timeline">'+items.map(([title,desc,done])=>`<li class="${done?'complete':''}"><b>${esc(title)}</b>${desc?'<small>'+esc(desc)+'</small>':''}</li>`).join('')+'</ol>'
  }
  // Open a cancellable surface before the request. Without one, a background
  // profile refresh repaints the home page and invalidates a legitimate tap.
  async function openInbox(){
    if(!signed()||account.role!=='student')return
    box('社交通知','<p role="status" aria-live="polite">正在查看最新通知…</p>')
    dlg.classList.add('safety-room')
    const current=owner()
    try{
      await mine(undefined,'',current)
    }catch(e){
      if(!current())return
      view('社交通知','<p class="safe-note" role="alert">'+
        esc(e.status?e.message:'暂时连不上服务。检查网络后再试，未读状态会保留。')+
        '</p>'+btnFor('retry','重新加载','primary'),
        job=>{if(job==='retry')return openInbox()})
    }
  }
  async function mine(before,message='',current=owner()){
    const data=await call('mySafety',{before})
    if(!current())return
    update(data)
    const header=data.until?hero('社交状态 · 北京时间','线上社交暂时停用','预计 '+local(data.until)+' 恢复。学习、离线练习和会员权益不受影响。','paused'):
      hero('我的收件箱','社交没有受到限制',data.unseen?'有 '+data.unseen+' 条未读通知，请核对最新进度。':'你可以在这里查看提醒、处理原因和复核结果。')
    const items=data.items.map(x=>{
      const status=x.appeal?(x.appeal.decision?decisions[x.appeal.decision]:'等待复核'):(data.at<x.deadline?'可申请复核':'申诉期已结束')
      return compact('show',x.id,pill(...tag(x))+(x.unread?'<span class="safe-unread">未读</span>':''),categories[x.category]+' · '+status,local(x.created)+' · 通知 #'+x.id)
    }).join('')
    view('社交通知',result(message)+header+`<div class="safe-strip"><h3>${before?'更早的通知':'我的通知'}</h3>${btnFor('reload','刷新','link')}</div>`+
      (items||blanks('没有新的通知','有关你本人的处理和申诉结果只在这里显示。'))+pagers(before,data.next)+
      hint('如有异议，可在通知发出后 30 天内申请一次复核。暂停到期后仍可在期限内申请。')+btnFor('social','返回好友与赛季','link'),
      async(job,node)=>{
        if(job==='show')return detail(Number(node.dataset.id),before)
        if(job==='more')return mine(data.next)
        if(job==='reload')return mine(before)
        if(job==='first')return mine()
        if(job==='social')return social()
      })
  }
  async function detail(id,before){
    const current=owner()
    const d=await call('safetyNotice',{id})
    if(current())showDetail(d,before)
  }
  function showDetail(d,before,message=''){
    update(d)
    const {item:x,at}=d,a=x.appeal
    const assessment=x.active?'线上匹配、新增好友和榜单暂时停用。已有好友和学习记录保留。':
      a?.decision==='lift'?'这条通知对应的处理已经撤销。':x.hours?'这次暂停已经到期。':'这是一次提醒，不影响账号功能。'
    const another=d.until&&(!x.active||x.until<d.until)?hint('还有其他暂停生效，预计 '+stamp(d.until)+' 恢复。'):''
    const facts=pair('处理类别',categories[x.category])+pair('处理方式',x.hours?'暂停社交 '+x.hours+' 小时':'提醒')+
      (x.hours?pair(x.active?'预计结束':'原定结束',local(x.until)):'')
    const decision=a?.decision?narrative('复核结果 · '+decisions[a.decision],answers[a.answer]):''
    const apply=!a&&at<x.deadline
    const back=btnFor('back','返回我的通知','link')
    view('通知详情',result(message)+`<div class="safe-strip"><h3>通知 #${idOf(x)}</h3>${pill(...tag(x))}</div>`+
      paragraph(assessment)+another+summary(facts)+decision+timeline(x,at)+
      (a?.detail?narrative('我的补充说明',a.detail):'')+
      (apply?btnFor('apply','申请复核','primary'):'')+
      (x.unread?btnFor('read',a?.decision?'我已阅读结果':'标为已读',apply?'soft':'primary'):'')+
      (a&&!a.decision?btnFor('reload','刷新复核进度'):'')+back,
      async(job,node,active)=>{
        if(job==='back')return mine(before)
        if(job==='apply')return application(x,before)
        if(job==='reload')return detail(x.id,before)
        if(job==='read'){
          const read=await call('readSafety',{id:x.id,decided:a?.decided})
          if(!active())return
          update(read)
          if(read.item.unread)return showDetail(read,before,'刚刚收到复核结果，请阅读后确认。')
          return mine(before,'已标为已读')
        }
      })
  }
  function application(x,before){
    const minor=account.minor
    const fields=select('reason','申请原因',grounds,'请选择最接近的情况')+
      (minor?hint('未成年账号只需选择原因。无需提供姓名、学校或联系方式。'):
        textBox('detail','补充说明（可选，最多 240 字）','只描述当时发生的情况，请勿填写姓名、学校、联系方式或网址。',240,false))
    view('申请复核',hero('通知 #'+x.id+' · '+categories[x.category],'请说明当时的情况','由未参与原处理的审核人员核对。不会将你的说明发给举报人。')+
      `<form data-safe-form="appeal">${fields}${hint('每条通知只能提交一次，请在 '+stamp(x.deadline)+' 前提交。复核期间原处理仍按原定时间结束。')}${submit('提交申诉')}</form>`+
      btnFor('back','返回通知详情','link'),async(job,node,active)=>{
        if(job==='back')return detail(x.id,before)
        if(job!=='appeal')return
        const fields=new FormData(node)
        if(!confirm('每条通知只能申诉一次。已核对内容，确认提交申诉？'))return
        const saved=await call('appeal',{id:x.id,reason:fields.get('reason'),...(!minor?{detail:fields.get('detail').trim()}:{})})
        if(active())showDetail(saved,before,'申诉已提交。请在这里查看进度。')
      })
  }
  const idOf=x=>esc(x.id)
  const actionText=(x,at)=> x.reviewed==='lift'?'已撤销':!x.hours?'提醒':(x.until>at?'暂停中':'已到期')+' · '+x.hours+' 小时'
  const fieldValue=(form,k)=>form.elements.namedItem(k).value.trim()
  const track=(node,name,visible)=>{
    const input=node.elements.namedItem(name)
    if(!input)return
    input.disabled=!visible
    input.closest('label').hidden=!visible
  }
  async function cases(status='open',before,message=''){
    const current=owner()
    const data=await call('reviewQueue',{status,before})
    if(!current())return
    if(!data.policy)return casesPanel(status,before,true)
    const {items,appeals,policy}=data
    const list=items.map(x=>compact('case',x.id,
      pill(status==='open'?'待处理':caseLabels[x.decision]||'已结案',status==='open'?'warm':'')+
      (x.action?pill(actionText(x,data.at),'cool'):''),
      (x.gid?'对局 #'+x.gid:'账号 #'+x.target)+' · 举报单 #'+x.id,
      (x.created?local(x.created)+' · ':'')+Array.from(x.reason||'').slice(0,40).join(''))).join('')
    view('举报处理',result(message)+tabs(status,'待处理','已结案')+
      (list||blanks(status==='open'?'没有待处理的举报':'没有已结案记录','与自己有关的举报由其他人员处理。'))+pagers(before,data.next)+
      btnFor('queue','申诉复核 · 可处理 '+appeals.available+' 条')+
      (account.role==='admin'?btnFor('rules','社交处理设置','link'):'')+btnFor('panel','返回管理后台','link'),async(job,node)=>{
        if(job==='case')return reviewCase(items.find(x=>x.id===Number(node.dataset.id)),policy,status,before,data.at)
        if(job==='first')return cases(status)
        if(job==='more')return cases(status,data.next)
        if(job==='open'||job==='closed')return cases(job)
        if(job==='queue')return queue()
        if(job==='rules')return settings(policy)
        if(job==='panel')return panel()
      })
  }
  function reviewCase(x,policy,status,before,at){
    const open=status==='open',eligible=!!x.eligible
    const evidence=summary(pair('举报单','#'+x.id+' · '+local(x.created))+pair('举报账号','#'+x.uid)+pair('被举报账号','#'+x.target)+
      (x.gid?pair('对局','#'+x.gid+' · '+local(x.started))+pair('双方得分','举报人 '+x.mine+' · 对方 '+x.other):''))+
      narrative('举报内容',x.reason)
    const imposed=x.action?pair('通知','#'+x.action+' · '+categories[x.category])+pair('处理状态',actionText(x,at)):''
    const done=summary(pair('结案结果',caseLabels[x.decision]||'历史记录')+pair('处理人',x.reviewer?'#'+x.reviewer:'未留存')+pair('结案时间',local(x.closed))+imposed)+
      (x.note?narrative('内部记录',x.note):'')
    const choices=!eligible?{none:modes.none}:policy.enabled?modes:{none:modes.none,notice:modes.notice}
    const form=`<form data-safe-form="resolve">${select('decision','核对结果',caseLabels,'请选择核对结果')}
      ${select('measure','处理方式',choices,null,'none')}
      ${select('category','向本人显示的类别',categories,'请选择类别')}
      ${number('hours','暂停时长（1 至 '+policy.maxHours+' 小时）',policy.maxHours,Math.min(24,policy.maxHours))}
      <p class="safe-note" data-help></p>
      ${textBox('note','内部依据（必填）','说明核对过的记录与判断依据，不向双方展示。')}
      ${submit('确认结案')}</form>`
    const root=view('举报详情',evidence+(open?form:done)+btnFor('back','返回举报处理','link'),async(job,node,active)=>{
      if(job==='back')return cases(status,before)
      if(job!=='resolve')return
      const val=k=>fieldValue(node,k),decision=val('decision'),measure=decision==='confirmed'?val('measure'):'none'
      const payload={target:x.id,decision,measure,note:val('note')}
      if(measure!=='none')Object.assign(payload,{category:val('category'),revision:policy.revision})
      if(measure==='limit')payload.hours=Number(val('hours'))
      const line=measure==='limit'?'暂停账号 #'+x.target+' 的线上社交 '+payload.hours+' 小时':modes[measure]
      if(!confirm('举报单 #'+x.id+' · '+caseLabels[decision]+'。'+line+'，确认结案？'))return
      const saved=await call('moderate',payload)
      if(active())return cases('closed',undefined,saved.action?'已结案，并向本人发出通知 #'+saved.action:'已结案')
    })
    if(!open)return
    const f=root.querySelector('form')
    function options(){
      const confirmed=fieldValue(f,'decision')==='confirmed',mode=f.elements.namedItem('measure')
      if(!confirmed)mode.value='none'
      track(f,'measure',confirmed&&eligible)
      track(f,'category',mode.value!=='none')
      track(f,'hours',mode.value==='limit')
      f.querySelector('[data-help]').textContent=!eligible?'当前账号不适用社交通知，只可结案。':
        !confirmed?'只有核实违规后，才能选择是否发出通知。':
        mode.value==='limit'?'结束未完对局并清空待处理好友邀请。暂停匹配、榜单和新增好友，学习与会员权益保留。':
        mode.value==='notice'?'只向本人发出提醒，不暂停账号功能。':policy.enabled?'仅结案不会暂停功能，也不发出通知。':'管理员已关闭新增暂停，仍可发出提醒。'
    }
    f.addEventListener('change',options)
    options()
  }
  function settings(rules,message=''){
    if(account?.role!=='admin')return
    view('社交处理设置',result(message)+hero('管理员 · 版本 '+rules.revision,'人工核实后处理','举报不会自动暂停账号。调整设置只影响新处理，已发出的通知和在途申诉不变。')+
      `<form data-safe-form="policy">${select('enabled','允许新增限时暂停',{yes:'允许',no:'关闭，只能提醒或结案'},null,rules.enabled?'yes':'no')}
      ${number('maxHours','单次暂停上限（1 至 720 小时）',720,rules.maxHours)}
      ${hint('每条通知可在 30 天内申诉一次。原处理人和当事人都不能参与复核。')}
      ${submit('保存处理设置')}</form>`+btnFor('back','返回举报处理','link'),async(job,node,active)=>{
        if(job==='back')return cases()
        if(job!=='policy')return
        const enabled=fieldValue(node,'enabled')==='yes',maxHours=Number(fieldValue(node,'maxHours'))
        if(!confirm('确认保存设置？'+(enabled?'今后单次暂停最多 '+maxHours+' 小时。':'将关闭新增限时暂停。')))return
        const latest=await call('socialPolicy',{enabled,maxHours,revision:rules.revision})
        if(active())settings(latest,'处理设置已保存')
      })
  }
  async function queue(status='open',before,message=''){
    if(!staff())return
    const current=owner()
    const data=await call('appealQueue',{status,before})
    if(!current())return
    const list=data.items.map(x=>compact('show',x.id,
      pill(x.decision?decisions[x.decision]:'待复核',x.decision?'':'warm')+pill(x.hours?'暂停 '+x.hours+' 小时':'提醒','cool'),
      categories[x.category]+' · '+grounds[x.reason],local(x.created)+' · 申诉 #'+x.id)).join('')
    view('申诉复核',result(message)+tabs(status,'待复核 · '+data.available,'已复核')+
      (data.excluded&&status==='open'?hint('另有 '+data.excluded+' 条与你有关的申请，已交由其他人员处理。'):'')+
      (list||blanks(status==='open'?'没有可复核的申请':'没有已复核记录','原处理人、举报人和当事人都不能复核。'))+
      pagers(before,data.next)+btnFor('cases','举报处理')+btnFor('panel','返回管理后台','link'),
      async(job,node)=>{
        if(job==='show')return review(Number(node.dataset.id),status,before)
        if(job==='more')return queue(status,data.next)
        if(job==='first')return queue(status)
        if(job==='open'||job==='closed')return queue(job)
        if(job==='cases')return cases()
        if(job==='panel')return panel()
      })
  }
  async function review(id,status,before){
    const current=owner()
    const {item:x,at}=await call('reviewAppeal',{id})
    if(!current())return
    const verdict=x.decision
    const facts=summary(pair('处理类别',categories[x.category]+' · '+actionText({...x,reviewed:verdict},at))+
      pair('通知','#'+x.aid+' · '+local(x.issued))+(x.hours?pair('原定结束',local(x.until)):'')+
      pair('当事人','账号 #'+x.uid)+pair('原处理人','账号 #'+x.original)+
      (x.gid?pair('对局','#'+x.gid+' · '+local(x.started))+pair('双方得分','当事人 '+x.subjectScore+' · 对手 '+x.opponentScore):''))
    const evidence=`<div class="safe-strip"><h3>申诉 #${idOf(x)}</h3>${pill(verdict?decisions[verdict]:'待复核',verdict?'':'warm')}</div>`+
      narrative('申诉原因 · '+local(x.created),grounds[x.reason]+(x.detail?'\n'+x.detail:''))+
      facts+narrative('举报单 #'+x.cid,x.report)+narrative('原处理依据 · 仅内部',x.basis)
    const closed=verdict?narrative('复核回复',answers[x.answer])+narrative('复核人 #'+x.reviewer+' · '+local(x.decided)+' · 仅内部',x.note):''
    const form=`<form data-safe-form="decision">
      ${select('decision','复核结论',decisions,'请独立判断')}
      ${select('answer','给当事人的回复',{},'请选择回复')}
      <p class="safe-note" data-help></p>
      ${textBox('note','复核记录（仅内部）','说明核对过的材料和复核依据，请勿填写联系方式。')}
      ${submit('确认复核结果')}</form>`
    const root=view('独立复核',evidence+(verdict?closed:form)+btnFor('back','返回申诉复核','link'),
      async(job,node,active)=>{
        if(job==='back')return queue(status,before)
        if(job!=='decision')return
        const decision=fieldValue(node,'decision'),answer=fieldValue(node,'answer'),note=fieldValue(node,'note')
        if(!confirm('确认复核结果为「'+decisions[decision]+'」？回复发出后不能修改。'))return
        await call('resolveAppeal',{id,decision,answer,note})
        if(active())return queue('closed',undefined,'复核结果已发给当事人')
      })
    if(verdict)return
    const f=root.querySelector('form')
    const change=()=>{
      const d=fieldValue(f,'decision')
      const allowed=d==='lift'?['not_proven','mistaken','reconsidered']:['verified','applies']
      // Wrap the full replies so a compact phone screen never hides the outcome.
      f.elements.namedItem('answer').innerHTML=choose(Object.fromEntries(allowed.map(k=>[k,answers[k]])),'请选择回复')
      track(f,'answer',!!d)
      f.querySelector('[data-help]').textContent=!d?'请先核对举报内容和申诉原因。':
        d==='lift'?'立即撤销这一笔处理。其他有效暂停仍然保留。':'维持原处理，期限不延长。'
    }
    f.elements.namedItem('decision').onchange=change
    f.elements.namedItem('answer').onchange=()=>{
      const k=fieldValue(f,'answer')
      if(k)f.querySelector('[data-help]').textContent=answers[k]
    }
    change()
  }
  return {entry,mine:openInbox,update,cases,queue,abandon}
})()
