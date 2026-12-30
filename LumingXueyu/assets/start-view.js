// The four stops measure readiness without awarding coins or writing practice errors.
// Only complete, versioned receipts enter the personal profile. A draft stays on this device.
const StartView=(()=>{
  const R=RouteStart
  let room=null
  const byPath=()=>R.combine(u.starts)
  const rows=path=>byPath()[path]||[]
  const langOfPath=p=>p==='spanish'?'es':'en'
  const draftKey=path=>storageKey()+'|start-'+path
  const appearance=form=>form?'第二套':'第一套'
  const item=(s,x)=>s.data.groups[x.g].cards[x.branch]
  const example=(s,x)=>item(s,x).forms[s.run.form]
  const nameOf=id=>esc(get(id)?.v?.[0]||'课程已调整')
  const titleOf=key=>R.label[key]+(key==='spanish'?'':'英语')
  const button=(key,label,style='',more='')=>`<button type="button" class="${style}" data-start="${key}" ${more}>${label}</button>`
  const head=(text,small='')=>`<div class="st-title">${small?`<small>${small}</small>`:''}<h3 tabindex="-1">${text}</h3></div>`
  const actor=who=>`<span class="st-face" aria-hidden="true">${artOf(who)}</span>`
  function storedAnswer(path){
    try{
      const x=read(draftKey(path))
      if(R.card(path,x,false)&&x.day===today()&&!rows(path).some(y=>y.key===x.key))return x
      if(x!=null&&x?.v===1&&x.day!==today())ls.removeItem(draftKey(path))
    }catch{}
    return null
  }
  function shouldShow(){
    if(staffAccount())return false
    const path=studyPath(),last=rows(path).at(-1)
    return !!storedAnswer(path)||last?.day===today()||!last&&!routeUnits().some(x=>x.lessons.some(id=>u.done[id]))
  }
  function home(compact=false){
    const path=studyPath(),draft=storedAnswer(path),last=rows(path).at(-1)
    const label=compact ? (draft?'继续小测':last?'我的起点':'起点小测') :
      draft?'接着做起点小测':last?'看看我的起点':'已经学过一些？'
    const note=compact ? (draft?'第 '+(draft.picks.length+1)+' 题':last?'解析与选课':'8–12 题选课') :
      draft?`做到第 ${draft.picks.length+1} 题 · 今天可续答`:last?'看解析，自己选今天的课':'用 8–12 题找学习起点'
    return `<button class="card find" data-start-home onclick="placementIntro()"><svg viewBox="0 0 100 100" aria-hidden="true">${FilmArt.prop('map',50,50,.94)}</svg><span><b>${label}</b><small>${note}</small></span>${icon('next')}</button>`
  }
  function abandon(){
    if(!room)return
    StartRelay.stop()
    room.root.onclick=null
    room.root.onchange=null
    room=null
    dlg.classList.remove('start-room')
  }
  function open(){
    const path=studyPath()
    if(!R.paths.includes(path)||!sessionCurrent())return notice('学习档案已变化，请重新打开')
    box('学习起点小测','<div class="st" id="start-body"></div>')
    dlg.classList.add('start-room')
    const s=room={root:dlg.querySelector('#start-body'),path,data:StartCards[path],space:storageKey(),
      day:today(),ticket:sessionKey,returnPage:page,profile:ls.getItem(storageKey())}
    s.root.onclick=e=>{
      const control=e.target.closest('button[data-start]')
      if(!control||!s.root.contains(control)||control.disabled||s!==room)return
      if(!current(s))return stale(s)
      action(s,control.dataset.start,control)
    }
    return s
  }
  function current(s){
    return room===s&&s.root.isConnected&&dlg.open&&s.day===today()&&s.path===studyPath()&&
      sessionCurrent()&&s.space===storageKey()&&s.ticket===sessionKey
  }
  function paint(s,state,html){
    if(!s||room!==s)return
    StartRelay.stop()
    s.root.onchange=null
    s.root.dataset.screen=state
    s.root.innerHTML=html
    dlg.scrollTop=0
    const title=s.root.querySelector('h3')
    if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
    dlg.scrollTop=0
  }
  function stale(s){
    if(room!==s)return
    paint(s,'stale',head('先核对一下学习档案')+`<p role="alert">日期、路线、账号或本机的记录已经变化。为保护原来的记录，这一步没有写入。请刷新页面后再进入。</p>`+btn('知道了','closeBox()','st-primary'))
  }
  function canCommit(s){
    if(!current(s))return false
    if(!account)return s.profile===ls.getItem(storageKey())
    const other=record().draft
    return !(other&&lastSeen&&!same(other,lastSeen))
  }
  function commit(s,apply){
    if(!canCommit(s))return false
    const old=u,next=structuredClone(u)
    apply(next)
    u=next
    try{saveDraft(next)}
    catch(e){u=old;throw e}
    s.profile=ls.getItem(storageKey())
    return true
  }
  function sea(n,full=false){
    const stops=[[27,56],[115,35],[205,53],[294,26]]
    return `<svg class="st-sea" viewBox="0 0 320 82" aria-hidden="true">
      <circle cx="258" cy="20" r="14" fill="#ffda84"/>
      <path fill="#fff" opacity=".9" d="M7 24q2-7 11-6q4-13 17-10q8 1 10 9q9-1 12 7ZM169 19q3-5 8-4q4-11 14-8q5 1 6 7q8-2 10 5Z"/>
      <path d="M58 13q5-4 10 1q3-6 10-3m137 16q4-3 7 1q2-4 7-2" stroke="#286c7a" stroke-width="1.75" fill="none" stroke-linecap="round"/>
      <path d="M0 48Q35 30 87 44T170 43T260 39T320 37V82H0Z" fill="#86d6d0"/>
      <path d="M0 55Q28 44 78 54T161 54T256 50T320 49V82H0Z" fill="#53bcbc"/>
      <path d="M7 69h15m67-2h12m36-4h7m99-2h22m-4 8h7m30-18h15" fill="none" stroke="#d4ffef" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M27 56C78 78 69 23 115 35S160 42 205 53S244 32 294 26" fill="none" stroke="#256676" stroke-width="2" stroke-dasharray="3 5" stroke-linecap="round"/>
      ${stops.map(([x,y],i)=>`<g transform="translate(${x} ${y})">
      <ellipse cy="12" rx="20" ry="6" fill="#ffe6ae" stroke="#fff9e6" stroke-width="2"/>
      <path d="M-15 10q6-13 14-6q8-11 15 6Z" fill="#529a60"/>
      ${i<n?'<circle r="11" fill="#155d61" stroke="#fff" stroke-width="2"/><path d="m-5 0 3 4 7-8" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="2.5"/>':
        i===n&&!full?`<g class="st-boat"><path d="M-15 0h30L9 7H-9Z" fill="#db633d" stroke="#773f35" stroke-width="1.4"/><path d="M0 0v-23" stroke="#504735" stroke-width="2"/><path d="M-2-22-13-3H-2Z" fill="#fffef6"/><path d="M2-18 12-4H2Z" fill="#ffca57"/></g>`:
        `<circle r="10" fill="#fff" stroke="#377f88" stroke-width="1.5"/><text y="4" text-anchor="middle" font-size="12" font-weight="700" fill="#175367">${i+1}</text>`}
      </g>`).join('')}</svg>`
  }
  function hero(s,n,title,sub,who='俊毅'){
    return `<div class="st-hero"><div class="st-lead"><div>${head(title,titleOf(s.path)+' · '+sub)}</div>${actor(who)}</div>${sea(n)}</div>`
  }
  function legacy(path){
    if(path==='spanish')return ''
    const row=u.placement
    const valid=R.dateOK(row?.day)&&Array.isArray(row.scores)&&row.scores.length===4&&row.scores.every(x=>Number.isInteger(x)&&x>=0&&x<=3)
    let previous=''
    try{
      const r=read(roundKey())
      if(r?.day===today()&&Array.isArray(r.scores)&&Number.isInteger(r.i)&&r.i>0&&r.i<12)
        previous=`<p>上一版还有一次未完成的小测，已答 ${r.i} 题。旧题跨越不同路线，请按当前路线重新开始。</p>`
    }catch{}
    if(!valid&&!previous)return ''
    return `<details class="st-old"><summary>旧版英语小测</summary>${previous}${valid?`<b>${row.day}</b><p>${row.scores.map((x,i)=>levels[i]+'　'+x+'/3').join(' · ')}</p><small>记录保留，旧版的分级成绩与新版分路线结果分开显示。</small>`:''}</details>`
  }
  function intro(){
    const s=open()
    if(!s)return
    const list=rows(s.path),draft=storedAnswer(s.path),last=list.at(-1)
    paint(s,'intro',hero(s,draft?R.replay(s.path,draft.picks).next.g:0,s.data.title,'四站小旅行')+
      `<p class="st-brief">${s.data.notes}</p>
      <div class="st-window">
        <div class="st-tags"><b>4 站</b><b>8–12 题</b><b>不限时</b></div>
        <p>每站先试一句，下一题跟着你的回答变。猜的就选「我没把握」，没见过可以跳过。</p>
        <small>结束后再看解析。只帮你选课，不计成绩、积分和连续天数。确认后才会调整今天的课。</small>
      </div>`+
      (draft?button('resume','继续第 '+(draft.picks.length+1)+' 题','st-primary')+`<small>已答 ${draft.picks.length} 题。未完成的答案只留在本机，今天可以接着做。</small>`:
      button('begin',last?'换一套，再测一次':'和俊毅一起出发','st-primary'))+
      (last?button('history',`看我的结果 · ${list.length} 次`,'st-link'):'')+
      (draft?button('reset','从头开始','st-link'):'')+
      `<details class="st-route"><summary>这四站会遇到什么？</summary>${s.data.groups.map((x,i)=>`<div>${actor(x.teacher)}<span>第 ${i+1} 站 · ${x.name}<small>${x.teacher}老师</small></span></div>`).join('')}</details>`+
      legacy(s.path)+`<small>每条路线保留最近 3 次完整记录。${account?'随个人学习档案同步。':'当前是游客，只保存在本机。'}小测不提供语言等级认证。</small>`)
  }
  function begin(){
    const s=open()
    if(s)start(s,!!storedAnswer(s.path))
  }
  function start(s,resume=false){
    const prior=rows(s.path).at(-1),old=storedAnswer(s.path)
    s.before=old
    s.run=(resume&&old)||{v:1,key:keygen(),at:Date.now(),day:s.day,form:prior?1-prior.form:0,picks:''}
    s.unsaved=false
    s.base=prior?.key
    step(s)
  }
  const duplicate=s=>rows(s.path).some(x=>x.key===s.run.key)
  function saveStep(s,erase=false){
    try{
      const prior=storedAnswer(s.path)
      if(!same(prior,s.before)&&!(erase&&!prior))return false
      if(erase){ls.removeItem(draftKey(s.path));s.before=null}
      else{
        write(draftKey(s.path),s.run)
        s.before=structuredClone(s.run)
      }
      s.unsaved=false
    }catch{s.unsaved=true}
    return true
  }
  function orderFor(run,x){
    const bits=run.key.split('-').map(Number),seed=(bits[x.g]+bits[(x.g+1)%4]*13+x.topic*29+x.index*7+run.form*5)%6
    return [[0,1,2],[1,0,2],[2,1,0],[0,2,1],[1,2,0],[2,0,1]][seed]
  }
  function step(s,prev){
    const state=R.replay(s.path,s.run.picks)
    if(!state||duplicate(s))return stale(s)
    if(state.done)return finish(s)
    const x=state.next,g=s.data.groups[x.g],f=example(s,x)
    s.pick=prev===undefined?null:R.chosen(prev)
    const [a,b]=f.prompt.split('___')
    paint(s,'question',`<div class="st-rail" role="img" aria-label="第 ${x.g+1} 站，共四站">${[0,1,2,3].map(i=>`<i class="${x.g===i?'here':x.g>i?'past':''}"></i>`).join('')}</div>
      <div class="st-ask">${actor(g.teacher)}${head(g.name,`第 ${x.g+1} 站 / 4 · ${g.teacher}老师`)}</div>
      ${s.unsaved?'<p role="alert" class="st-alert">本机暂时存不下草稿。你可以继续，关闭后可能要重做几题。</p>':''}
      <div class="st-window st-question">
        <small>第 ${x.index+1} 题 · ${f.cue}</small>
        <p lang="${langOfPath(s.path)}" id="st-phrase">${esc(a)}<span aria-label="空格">___</span>${esc(b)}</p>
      </div>
      <div role="group" class="st-options" aria-labelledby="st-phrase">${orderFor(s.run,x).map((i,j)=>
        button('pick',`<b aria-hidden="true">${'ABC'[j]}</b><span lang="${langOfPath(s.path)}">${esc(f.choices[i])}</span>`,'st-option',`data-index="${i}" aria-pressed="${s.pick===i}"`)).join('')}</div>
      <div class="st-conf"><label><input type="checkbox" name="st-unsure" ${prev!==undefined&&R.unsure(prev)?'checked':''}>我没把握</label>${button('skip','还没学过，跳过','st-link')}</div>
      <div class="st-next">${x.index?button('previous','上一题','st-back'):''}${button('next','确认并继续','st-primary',s.pick===null?'disabled':'')}</div>
      <small>${x.index?'已答 '+x.index+' 题。':'选一项，再确认。'}${s.unsaved?'答完后可以重试保存。':'中途关闭，今天可以从本机接着做。'}</small>`)
  }
  function answer(s,skip){
    if(s.root.dataset.screen!=='question'||!skip&&s.pick===null)return
    const digit=R.encode(skip?null:s.pick,s.root.querySelector('[name=st-unsure]').checked)
    if(!digit)return
    s.run={...s.run,picks:s.run.picks+digit}
    if(!R.replay(s.path,s.run.picks).done&&!saveStep(s))return stale(s)
    step(s)
  }
  function finish(s){
    if(!R.card(s.path,s.run)||duplicate(s)||rows(s.path).at(-1)?.key!==s.base||!same(storedAnswer(s.path),s.before))return stale(s)
    const row={...s.run,at:Date.now()}
    try{
      if(!commit(s,data=>{
        data.starts=R.combine(data.starts,{[s.path]:[row]})
        if(!data.starts[s.path].some(x=>x.key===row.key))throw Error('time')
      }))return stale(s)
    }catch(e){
      return paint(s,'error',head('答案还在这里')+
        `<p role="alert">${e.message==='time'?'请先核对本机日期和时间。':'本机暂时无法保存结果，请检查可用空间。'}记录和计划都还没变，请保留此页再试。</p>`+
        button('retry','重试保存','st-primary')+button('peek','先看本次解析','st-link'))
    }
    saveStep(s,true)
    // Refresh the underlying page after the successful local write.
    const key=row.key
    go(s.returnPage)
    const next=open()
    if(next)review(next,key)
  }
  const labels={solo:'有把握，答对了',maybe:'猜对了',miss:'再试一次',skip:'还没学过'}
  function stats(r){
    return `<div class="st-stats">${[[r.solo,'有把握答对'],[r.maybe,'猜对'],[r.miss,'答错'],[r.skip,'跳过']].map(([n,t])=>`<span><b>${n}</b>${t}</span>`).join('')}</div>`
  }
  function history(s){
    const list=rows(s.path)
    paint(s,'history',head('最近的起点记录',titleOf(s.path)+' · 最多保留 3 次')+
      list.slice().reverse().map((v,i)=>{
        const r=R.report(s.path,v)
        return button('show',`<span><small>${v.day} · ${appearance(v.form)}${i===0?' · 最新':''}</small><b>有把握答对 ${r.solo} 题，共 ${r.list.length} 题</b>${r.skip?'跳过 '+r.skip+' 题':''}</span>${icon('next')}`,'st-entry',`data-run="${v.key}"`)
      }).join('')+
      `<small>两套情境交替出现，每次走过的题可能不同。只比较两次都作答的同一知识点。</small>`+
      button('intro','回到小测','st-link'))
  }
  function advice(s){
    const order=[...new Set(routeUnits().flatMap(x=>x.lessons))].filter(id=>get(id)&&suits(get(id)))
    const done=new Set(order.filter(id=>u.done[id]))
    const d=desk(),old=d.date===today()?d.plan.filter(id=>get(id)):[]
    const held=old.filter(id=>finished(get(id)))
    const result=R.suggest(s.path,s.run,{order,done,held,limit:u.count})
    if(!result)return null
    const unit=unitOfLesson(result.first),anchor=unitExams()['from-'+s.path]||null
    return {...result,old,unit,anchor,change:result.add.length>0&&!same(old,result.plan),
      signature:JSON.stringify([s.path,s.day,s.run.key,rows(s.path).at(-1),u.count,d.date,d.plan,d.focusLevel,u.mode,held,[...done],anchor,result.plan,unit?.id])}
  }
  const lessonButton=id=>button('lesson','去学这一课','st-link',`data-topic="${id}"`)
  function review(s,key,peek=false){
    const runs=rows(s.path),i=runs.findIndex(x=>x.key===key)
    if(i<0&&!peek)return stale(s)
    if(!peek)s.run=runs[i]
    s.peek=peek
    const current=!peek&&i===runs.length-1
    const r=R.report(s.path,s.run),compare=i>0?R.compareRuns(s.path,s.run,runs[i-1]):null
    const tip=advice(s),next=tip?.first,activity=r.list.find(x=>x.topic===next)
    const first=next!=null?`<div class="st-tip">
      ${actor('老米')}<div><small>老米老师建议${tip.uncertain.includes(next)?'先补这一课':'接着学'}</small>
      <h4>${nameOf(next)}</h4>
      <p>${activity?(R.yes(activity.pick)?'用正式练习巩固一下。':'先试着'+item(s,activity).goal+'。'):'按这条路线，试试还没学过的内容。'}</p></div></div>`:
      `<p class="st-note">${tip?'这条路线的新课已经学完。可以看看本次解析，按原计划复习。':'当前的课程或每日数量有变化，今天的计划保持原样。'}</p>`
    paint(s,'result',hero(s,4,r.solo===r.list.length?'四站都答得很稳':r.skip===r.list.length?'从第一句慢慢来':'找到你的学习起点',s.run.day+' · '+appearance(s.run.form))+
      (peek?'<p role="alert" class="st-alert">本次尚未保存。看完请重试，关闭会丢失最后的回答。</p>':'')+
      (!current&&!peek?'<p class="st-note">这是以前的结果。只有最新一次可以用来排课。</p>':'')+
      stats(r)+
      (i>0?`<p class="st-note">${compare?`与上次都有作答的 ${compare.n} 个知识点中，有把握答对的上次 ${compare.was} 个，这次 ${compare.now} 个。`:'和上次没有共同作答的知识点，暂时不作比较。'}</p>`:'')+
      (current?first:'')+
      (peek?button('retry','重试保存','st-primary'):
        current&&tip?.add.length?button('preview',tip.change?'预览今天的新计划':'查看今天的计划','st-primary'):
        current&&tip?.held.length?'<p class="st-note">今天已完成的课都保留了，不再加课。</p>':'')+
      button('answers',`逐题看解析 · ${r.list.length} 题`,'st-secondary')+
      StartRelay.entry(r)+
      (current&&next!=null?lessonButton(next):'')+
      (!peek?button('keep',current?'保留原计划，返回':'返回记录','st-link'):'')+
      `<div class="st-stops"><h4>四站回看</h4>${r.stations.map((group,i)=>{
        const confident=group.filter(x=>R.yes(x.pick)).length
        return button('group',`<span class="st-symbol"><svg viewBox="0 0 100 100" aria-hidden="true">${FilmArt.prop(s.data.groups[i].prop,50,50,.93)}</svg></span><span><b>${s.data.groups[i].name}</b><small>有把握答对 ${confident} / ${group.length}</small></span>${icon('next')}`,'st-stop',`data-group="${i}"`)
      }).join('')}</div>`+
      (!peek?button('history','查看最近记录','st-link')+button('intro','回到小测','st-link'):'')+
      `<small>勾选「我没把握」后答对，计入猜对。答错和跳过分开显示，不进错题本。</small>`)
  }
  function answers(s,focus,lineIndex){
    const r=R.report(s.path,s.run)
    const target=lineIndex??(focus!==undefined?r.stations[focus][0].index:r.list.find(x=>!R.yes(x.pick))?.index??0)
    paint(s,'answers',head('一句一句看明白',titleOf(s.path)+' · '+s.run.day)+button('report','返回结果','st-back')+
      `<div class="st-lines">${r.list.map(x=>{
        const f=example(s,x),answer=R.chosen(x.pick),status=R.category(x.pick),[left,right]=f.prompt.split('___')
        const why=TeachingRoom.simple(x.topic,[item(s,x).goal,f.why,get(x.topic)?.v?.[0],[100,101,119].includes(x.topic)?'主语和主格':''].join(' '))
        return `<details data-line="${x.index}" ${target===x.index?'open':''}>
          <summary><small>第 ${x.index+1} 题 · ${labels[status]}${R.unsure(x.pick)&&!R.right(x.pick)?' · 没把握':''}</small><b>${item(s,x).goal}</b></summary>
          <div class="st-explain">
            <p>${f.cue}</p>
            <p class="st-example" lang="${langOfPath(s.path)}">${esc(left)}<mark>${esc(f.choices[0])}</mark>${esc(right)}</p>
            ${StartRelay.player(s,x,true)}
            ${button('relay-begin','盖住原句，听后拼句','st-secondary',`data-line-index="${x.index}"`)}
            <small>${answer===null?'你跳过了这句':'你选了 '+esc(f.choices[answer])} · 正确答案 ${esc(f.choices[0])}</small>
            <div class="st-teacher">${actor(s.data.groups[x.g].teacher)}<span>${s.data.groups[x.g].teacher}老师</span></div>
            <p>${esc(f.why)}</p>${why}
            ${!s.peek?button('lesson','看这堂课 · '+nameOf(x.topic),'st-secondary',`data-topic="${x.topic}"`):''}
          </div></details>`
      }).join('')}</div>`+button('report','返回结果','st-secondary'))
    StartRelay.bind(s)
    if(focus!==undefined||lineIndex!==undefined||target>0){
      const active=s.root.querySelector('details[data-line][open]>summary')
      active.focus({preventScroll:true});active.scrollIntoView({block:'start'})
    }
  }
  function preview(s){
    const tip=advice(s)
    if(s.peek||rows(s.path).at(-1)?.key!==s.run.key||!tip?.add.length)return stale(s)
    s.preview=tip.signature
    const line=(id,flag='')=>`<li><span>${nameOf(id)}</span>${flag?`<small>${flag}</small>`:''}</li>`
    const unit=tip.unit
    paint(s,'plan',head('先看看今天怎么排',titleOf(s.path)+' · 每天 '+u.count+' 课')+
      `<div class="st-window st-plan"><h4>现在的安排</h4>${tip.old.length?`<ol>${tip.old.map(id=>line(id,tip.held.includes(id)?'已学完':'')).join('')}</ol>`:'<p>今天还没有安排。</p>'}</div>
      <div class="st-window st-plan st-new"><h4>${tip.change?'建议的安排':'和建议一致'}</h4><ol>${tip.plan.map(id=>line(id,tip.held.includes(id)?'保留已学':tip.uncertain.includes(id)?'优先补充':'接着学')).join('')}</ol></div>
      <small>${tip.change?'只调整今天未完成的课。':'今天的课程无需调整。'}原来的路线、每日数量、难度偏好和到期复习都保留。</small>
      ${unit&&tip.anchor!==unit.id?`<label class="st-check"><input type="checkbox" name="st-unit"><span>同时把单元学习起点设为<br><b>第 ${unitNo(unit)} 单元 · ${esc(unit.title)}</b><small>以后从这里继续，之前的单元和进度仍然保留。</small></span></label>`:''}`+
      (tip.change||unit&&tip.anchor!==unit.id?button('apply','确认采用','st-primary',tip.change?'':'disabled'):'')+
      button('report','返回结果，不更改','st-link'))
    s.root.onchange=e=>{
      if(e.target.name==='st-unit')s.root.querySelector('[data-start=apply]').disabled=!tip.change&&!e.target.checked
    }
  }
  function apply(s){
    const tip=advice(s)
    if(!tip||s.preview!==tip.signature||s.peek||rows(s.path).at(-1)?.key!==s.run.key||s.root.dataset.screen!=='plan')return stale(s)
    const unit=s.root.querySelector('[name=st-unit]')?.checked?tip.unit:null
    if(!tip.change&&!unit)return
    try{
      if(!commit(s,data=>{
        if(tip.change){
          const d=s.path==='spanish'?(data.es??={}):data
          d.plan=tip.plan;d.date=s.day
        }
        if(unit)(data.exams??={})['from-'+s.path]=unit.id
      }))return stale(s)
    }catch{
      if(!s.root.querySelector('[role=alert]'))s.root.querySelector('[data-start=apply]').insertAdjacentHTML('beforebegin','<p role="alert" class="st-alert">保存失败。原计划还在，请检查本机空间后重试。</p>')
      return
    }
    go(0);notice(unit?'已更新学习起点，原有进度保留':'今天的课已排好')
  }
  function action(s,type,control){
    if(type.startsWith('relay-'))return StartRelay.action(s,type,control,{
      paint,valid:current,back:n=>n===null?review(s,s.run.key,s.peek):answers(s,undefined,n)
    })
    switch(type){
      case 'begin':return start(s)
      case 'resume':return start(s,true)
      case 'reset':return paint(s,'confirm',head('要从第一题重新开始吗？')+
        '<p>答完新一题后，本机未完成的草稿会被替换。做完的记录仍会保留。</p>'+
        button('resume','继续原来的小测','st-primary')+button('begin','确定从头开始','st-link'))
      case 'intro':return intro()
      case 'pick':
        s.pick=Number(control.dataset.index)
        for(const e of s.root.querySelectorAll('[data-start=pick]'))e.setAttribute('aria-pressed',String(e===control))
        s.root.querySelector('[data-start=next]').disabled=false
        return
      case 'next':return answer(s,false)
      case 'skip':return answer(s,true)
      case 'previous':{
        if(!s.run.picks.length)return
        const prev=s.run.picks.at(-1)
        s.run={...s.run,picks:s.run.picks.slice(0,-1)}
        if(!saveStep(s))return stale(s)
        return step(s,prev)
      }
      case 'retry':return finish(s)
      case 'peek':return review(s,s.run.key,true)
      case 'show':return review(s,control.dataset.run)
      case 'report':return review(s,s.run.key,s.peek)
      case 'history':return history(s)
      case 'keep':return rows(s.path).at(-1)?.key===s.run.key?closeBox():history(s)
      case 'answers':return answers(s)
      case 'group':return answers(s,Number(control.dataset.group))
      case 'preview':return preview(s)
      case 'apply':return apply(s)
      case 'lesson':{
        const id=Number(control.dataset.topic)
        if(!unitOfLesson(id)||!get(id)||!suits(get(id)))return stale(s)
        return learn(id)
      }
    }
  }
  return {intro,begin,shouldShow,home,abandon}
})()
