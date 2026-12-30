const DayVoyage=(()=>{
  // One read of the existing daily plan and mastery ledger. No second progress
  // counter. Answering the lesson and passing the spaced review are distinct.
  function learned(x) {
    return finished(x) || IslandMastery.fold(u,x.id).last===today()
  }
  function readDay(){
    const d=desk(), byId=new Map(all.map(x=>[x.id,x]))
    const list=[...new Set(d.date===today()?d.plan:[])].map(id=>byId.get(id)).filter(Boolean)
    const done=list.filter(learned)
    return {list,done,next:list.find(x=>!learned(x)),complete:!!list.length&&list.length===done.length}
  }
  const counter=day=>day.done.length+' / '+day.list.length+' 课'
  function progress(day) {
    if(!day.list.length)return ''
    const n=day.list.length, k=day.done.length
    return `<span aria-hidden="true" class="dv-track${k===n?' arrived':''}">${
      n<=10?day.list.map((_,i)=>`<i${i<k?' class="dv-lit"':''}></i>`).join(''):
      `<i class="dv-long"><em style="width:${100*k/n}%"></em></i>`}</span>`
  }
  function strip(day) {
    if(staffAccount())return ''
    const label=day.list.length?'已学 '+counter(day):'查看安排'
    return `<button class="dv-strip" aria-label="今日航线，${label}，查看计划" onclick="DayVoyage.open()">
      <span>${flag()}今日航线</span>${progress(day)}<span>${label}${icon('next')}</span></button>`
  }
  function flag(){
    return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V3m0 1q4-3 8 0t8 0v10q-4 3-8 0t-8 0" /><path d="M8 8.5q1-1 3 .2l4 2" /></svg>'
  }
  // Original sunset for the end of today's route. All marks are scoped to
  // this illustration so two copies can share a screen without SVG ID clashes.
  function dusk(){
    const id='dusk'+(++artId)
    return `<svg class="banner-view dv-dusk" viewBox="0 0 420 192" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="${id}sky" x2="0" y2="1">
        <stop stop-color="#90c9e1"/><stop offset=".55" stop-color="#ffe0ad"/><stop offset="1" stop-color="#ffae83"/>
      </linearGradient>
      <linearGradient id="${id}sea" x2="0" y2="1">
        <stop stop-color="#68cfce"/><stop offset="1" stop-color="#238e9a"/>
      </linearGradient>
    </defs>
    <rect width="420" height="192" fill="url(#${id}sky)"/>
    <circle fill="#ffdb94" cx="172" cy="103" r="46" opacity=".58"/>
    <circle fill="#fff4bd" cx="172" cy="103" r="36"/>
    <path fill="#fff7e9" opacity=".9" d="M118 55q5-8 15-6 10-20 23 0 7-3 13 6zM247 30q8-12 16-8 13-21 28-3 18-4 26 11zM22 26q8-8 13-7 9-16 23-3 14-3 20 10z"/>
    <path d="M0 102Q32 70 83 98L109 110Q130 101 144 115H0M206 115q52-37 94-24t120-16v43" fill="#589797"/>
    <path d="M0 99q46-18 107 15H0m221 1q54-20 112-11l87-18v30" fill="#39767f"/>
    <path fill="url(#${id}sea)" d="M0 114H420v78H0z"/>
    <g class="dv-light" stroke="#ffe8a5" stroke-width="4" stroke-linecap="round">
      <path d="M126 115h92m-83 7h47m9 0h10m-55 8h45m-53 10h17m15 0h21m-38 10h35m-26 11h12m-22 8h17"/>
    </g>
    <g transform="translate(70 55)" stroke="#335f70" stroke-width="2" stroke-linejoin="round">
      <path d="M-3 15L-12 69H20L12 15Z" fill="#fff6de"/>
      <path d="M-6 31h21l2 10h-25" fill="#f28366" stroke="none"/>
      <path d="M2 66V54q3-7 7 0v12" fill="#42677a"/>
      <path fill="#ffd36b" d="M-4 2H13V15H-4Z"/>
      <path fill="#e46650" d="M-9 2L4-9 18 2ZM-9 15H18V19H-9Z"/>
      <path d="M4-9v-6m-2 19v8m5-8v8m-4 10v4"/>
    </g>
    <path fill="#f8d394" d="M0 111q50-6 97 6t13 14H0Z"/>
    <path fill="#246966" d="M0 90q13-9 18 7 21-6 21 11 11-6 19 8 34-7 42 7L0 120"/>
    <path d="M0 133h108m-86 19h32m-14 18h12m46-20h20m82 8h29m-154 24h14m203-32h48m42 31h37" stroke="#a0ede0" stroke-width="3" stroke-linecap="round"/>
    <path d="M181 49q6-3 10 2 3-6 9-5m8-9q5-3 9 1 2-5 7-5" stroke="#446774" stroke-width="2.3" stroke-linecap="round" fill="none"/>
    <path d="M0 181q45-23 111 11H0" fill="#ffdfaa"/>
    </svg>`
  }
  function arrived(day) {
    const passed=day.done.filter(x=>IslandMastery.fold(u,x.id).last===today()).length
    const hasCards=day.done.some(x=>x.id<1000&&example(x.id))
    return [routeNames[studyPath()]+'路线'+(passed?' · 今天过关 '+passed+' 课':''),'今天的计划学完了',hasCards?'打开学习卡，回想今天的例句。':'在学习卡里看看每一课的进度。','查看今日学习卡','DayVoyage.open()','辛苦啦，靠岸休息吧！']
  }
  // Only redirect the end of a scheduled lesson. The map and chosen unit
  // activities have their own destinations.
  function follow(id) {
    if(staffAccount())return
    const day=readDay()
    if(day.complete&&day.list.some(x=>x.id===id))return ['查看今日学习卡','DayVoyage.home()']
  }
  function home(){
    go(0)
    if(!dlg.open&&page===0)open()
  }
  function step(x,point) {
    const id=x.id, s=IslandMastery.fold(u,id), learnedToday=learned(x)
    const due=dueDay(id)
    const review=due&&due>today()?(due===date(1)?'明天复习':shortDay(due)+'复习'):''
    const status=s.last===today()?(s.stage===IslandMastery.PASSES?'已掌握':'今天过关'):
      learnedToday?'今天已学':u.done[id]?'待复习':'待学习'
    const resume=point?.id===id
    const line=[status,resume?stageName(point):learnedToday?review:''].filter(Boolean).join(' · ')
    return `<li class="${learnedToday?'dv-done':''}">
      <button class="dv-stop" data-day-id="${id}">
        <span class="dv-index">${learnedToday?icon('check'):''}</span>
        <span><b>${esc(x.v[0])}</b><small>${esc(line)}</small></span>
        ${icon('next')}</button></li>`
  }
  function stageName(p){
    return p.stage==='first'?'继续选词':p.stage==='second'?'继续换句练习':'继续拼句'
  }
  function rest(){
    const point=LessonResume.readPoint()
    if(point&&!point.parked&&readDay().done.some(x=>x.id===point.id)){
      LessonResume.park(point.id,point.ref)
      return
    }
    closeBox()
  }
  function open(){
    if(staffAccount()||!sessionCurrent())return
    if(desk().date!==today()){go(0);return}
    const day=readDay(),point=LessonResume.readPoint(),due=dueList()
    const extra=day.complete?unitNext():null
    const sentenceCount=day.done.filter(x=>x.id<1000&&example(x.id)).length
    box(day.complete?'今日学习卡':'今日航线',
      `<div class="dv-sheet">
       <div class="dv-illustration">${day.complete?dusk():HarborArt.banner(0)}
         <div class="dv-cast">${artOf('俊毅')}</div>
         <div class="dv-paper"><small><span>${shortDay(today())}</span> · <span>${routeNames[studyPath()]}</span></small>
         <b>${day.complete?'今天已靠岸':day.next?'今天的计划':'今天没有排课'}</b>
         <span>${day.list.length?'已学 '+counter(day):'按自己的节奏复习'}</span>${progress(day)}</div>
       </div>
       ${sentenceCount?`<button class="dv-recall" data-dv-recall>${artOf('老米')}<span><b>回想今天的 ${sentenceCount} 句</b><small>先自己说，再翻面核对</small></span>${icon('next')}</button>`:''}
       ${day.done.length?SceneRoom.entry(routeUnits().find(unit=>day.done.some(x=>unit.lessons.includes(x.id))),'day'):''}
       <div class="dv-top"><h3>我的计划</h3><button class="link" onclick="settings()">${icon('tune')}调整计划</button></div>
       ${day.list.length?`<ol class="dv-stops">${day.list.map(x=>step(x,point)).join('')}</ol>
       <p class="dv-footnote">课后答对一题就记为已学。内置课要在不同的日子过关三次，最后一次还要独立拼对，才算掌握。</p>`:
       '<p>可以挑一课，或者等下次复习。</p>'}
       ${due.length?btn('复习到期的 '+due.length+' 个知识点','reviewQueue()','soft'):''}
       ${day.complete?btn('今天就到这里','DayVoyage.rest()','primary'):''}
       ${extra?btn('想多学一点？'+esc(extra.label),extra.run,'link dv-extra'):!day.list.length?btn('去全部课程','go(1)','soft'):''}
       </div>`)
    const root=dlg.querySelector('.dv-sheet'),valid=guard(day)
    root.addEventListener('click',e=>{
      if(!root.isConnected||!valid()){e.stopImmediatePropagation();e.preventDefault()}
    },true)
    root.onclick=e=>{
      const b=e.target.closest('[data-day-id],[data-dv-recall]')
      if(!b)return
      if(b.hasAttribute('data-dv-recall'))return recall(day.done.filter(x=>x.id<1000&&example(x.id)),valid)
      const id=Number(b.dataset.dayId)
      if(point?.id===id)LessonResume.open(id,point.ref)
      else learn(id,{label:'今日航线',back:open})
    }
    SetPractice.watch(day.list.map(x=>x.id))
  }
  function guard(day) {
    const origin=storageKey(),key=sessionKey,route=studyPath(),age=u.age,stamp=today()
    const check=SetPractice.capture(day.list.map(x=>x.id))
    const shape=()=>JSON.stringify([desk().date,desk().plan,day.list.map(x=>[x.id,u.done[x.id],u.review?.[x.id]?.days?.[stamp]])])
    const before=shape()
    return ()=>{
      if(origin===storageKey()&&sessionKey===key&&route===studyPath()&&u.age===age&&today()===stamp&&check()&&shape()===before)return true
      if(sessionCurrent()){go(0);notice('今天的学习记录有变化，请重新打开。')}
      else {closeBox();notice('学习账号已变化，请重新打开。')}
      return false
    }
  }
  function explain(root,part,valid){
    root.querySelector('.dv-gloss').innerHTML='<b>'+esc(part.gloss)+' · '+esc(part.label)+'</b><p>'+esc(part.note)+'</p>'
    const host=root.querySelector('.dv-swap'),q=part.change
    host.replaceChildren()
    if(!q)return
    host.innerHTML='<b>换一句试试</b><span>'+esc(q.zh)+'</span>'+
      '<div class="dv-swap-line" lang="en">'+esc(q.en)+'</div>'+
      (q.same?'<span>主格和宾格的拼法会变吗？</span>':'')+
      '<div class="dv-swap-choices" role="group" aria-label="换一句试试">'+
      shuffled(q.options.slice()).map(x=>'<button type="button" lang="'+(q.same?'zh-CN':'en')+'">'+esc(x)+'</button>').join('')+
      '</div><p role="status"></p>'
    const buttons=host.querySelectorAll('button'),feedback=host.querySelector('p')
    for(const b of buttons)b.onclick=event=>{
      event.stopPropagation()
      if(!b.isConnected||!valid()||b.getAttribute('aria-disabled')==='true')return
      const ok=b.textContent===q.answer
      if(ok){
        host.querySelector('.dv-swap-line').textContent=q.en.replace('___',q.form)
        buttons.forEach(button=>button.setAttribute('aria-disabled','true'))
        b.classList.add('dv-right')
      }
      feedback.textContent=ok?'选对了！'+q.why:q.hint+' 再选一次吧。'
      feedback.scrollIntoView({block:'nearest'})
    }
  }
  function recall(list,valid,at=0){
    if(!list.length||!valid())return
    const x=list[at],id=x.id,line=example(id),lang=tongue(id)
    const parts=DayPhrases.read(id)
    const zh=lensMatches(id)?LensNotes[id].rows[u.age||0][1]:meaningOf(id)
    const voice=TileDeck.clip(id)
    box('回想今天的例句',`<div class="dv-review">
      <div class="dv-review-top"><button class="link" data-dv-back>${icon('next')}学习卡</button><span>${at+1} / ${list.length}</span></div>
      <div class="dv-post">
        <div class="dv-mark">${artOf('俊毅')}</div><small>${esc(x.v[0])}</small>
        <h3>${esc(zh||'还记得这堂课的例句吗？')}</h3>
        <p class="dv-try">${zh?'试着用'+langNames[lang]+'说一遍。':'先试着说一遍，再核对。'}</p>
        <button data-dv-flip aria-expanded="false" aria-controls="dv-answer">${icon('history')}翻面看例句</button>
        <div hidden id="dv-answer" aria-live="polite">
          ${parts?`<div class="dv-parts">${parts.map((part,i)=>`<button lang="${lang}" data-dv-part="${i}" aria-pressed="false">${esc(part.text)}</button>`).join('')}</div>
          <div class="dv-gloss" role="status">点一个词组，看看它在句子里做什么。</div><div class="dv-swap"></div>`:
          `<p lang="${lang}">${esc(line)}</p>`}
        </div>
      </div>
      ${voice?`<div class="dv-controls">
        <audio preload="none" src="${esc(voice)}"></audio>
        <button class="soft" data-dv-rate="1">${icon('play')}听原句</button>
        <button class="soft" data-dv-rate="0.78">${icon('play')}慢速听</button>
        </div><small class="dv-audio-note" role="status"></small>`:''}
      <div class="dv-next">${at?'<button class="soft" data-dv-prev>上一句</button>':''}<button class="primary" data-dv-next>${at===list.length-1?'回到学习卡':'下一句'}</button></div>
      <small>不录音，不计分。说法可以不同，翻面看课本例句。</small></div>`)
    const root=dlg.querySelector('.dv-review'),audio=root.querySelector('audio'),note=root.querySelector('.dv-audio-note')
    const buttons=[...root.querySelectorAll('[data-dv-rate]')]
    let turn=0
    if(audio){
      const reflect=()=>{
        const live=!audio.paused&&!audio.ended
        for(const b of buttons){
          const selected=live&&audio.playbackRate===Number(b.dataset.dvRate)
          const label=b.dataset.dvRate==='1'?'听原句':'慢速听'
          b.setAttribute('aria-pressed',String(selected))
          b.setAttribute('aria-label',selected?'暂停'+(b.dataset.dvRate==='1'?'原句':'慢放'):label)
          b.innerHTML=selected?TileDeck.pauseIcon+'暂停':icon('play')+label
        }
        note.textContent=''
      }
      audio.onpause=audio.onplay=audio.onplaying=audio.onended=audio.onratechange=reflect
      for(const b of buttons)b.setAttribute('aria-pressed','false')
    }
    root.onclick=async e=>{
      const b=e.target.closest('button')
      if(!b||!root.isConnected||!valid())return
      const d=b.dataset
      if('dvBack'in d||'dvNext'in d&&at===list.length-1)return open()
      if('dvNext'in d||'dvPrev'in d)return recall(list,valid,at+('dvNext'in d?1:-1))
      if('dvFlip'in d){
        const answer=root.querySelector('#dv-answer')
        answer.hidden=!answer.hidden
        b.setAttribute('aria-expanded',String(!answer.hidden))
        b.innerHTML=icon('history')+(answer.hidden?'翻面看例句':'盖住再想想')
        root.querySelector('.dv-try').hidden=!answer.hidden
        if(!answer.hidden)answer.scrollIntoView({block:'nearest'})
        return
      }
      if('dvPart'in d){
        const i=Number(d.dvPart),part=parts[i]
        root.querySelectorAll('[data-dv-part]').forEach(node=>node.setAttribute('aria-pressed',String(node===b)))
        explain(root,part,valid)
        root.querySelector('#dv-answer').scrollIntoView({block:'nearest'})
      }
      if('dvRate'in d){
        const rate=+d.dvRate,n=++turn
        if(!audio.paused&&rate===audio.playbackRate)return audio.pause()
        audio.playbackRate=rate
        audio.currentTime=0
        try{await audio.play()}catch{
          if(n===turn&&root.isConnected&&!document.hidden)note.textContent='没能播放。可以翻面看例句，或再点一次。'
        }
      }
    }
    SetPractice.watch(list.map(x=>x.id))
  }
  return {learned,readDay,strip,dusk,arrived,follow,home,open,rest}
})()
