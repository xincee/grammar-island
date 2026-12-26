// A teacher's private workspace. Only the current dialog owns an outstanding
// request. Screen sharing has its own surface with a separate minimal response.
const TeachingRoom=(()=>{
  let serial=0,cover=null
  function abandon(){
    serial++
    cover=null
    dlg.classList.remove('teaching-room','teaching-board')
  }
  function curtain(){
    if(!cover)return false
    cover()
    return true
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)curtain()})
  function owner(){
    const auth=sessionKey,key=storageKey(),head=dlg.querySelector('.head'),id=++serial
    return ()=>id===serial&&account?.role==='teacher'&&sessionCurrent()&&auth===sessionKey&&key===storageKey()&&head===dlg.querySelector('.head')
  }
  const action=(tag,label,kind='',attrs='')=>`<button type="button" class="tr-btn ${kind}" data-teach="${tag}" ${attrs}>${esc(label)}</button>`
  const pair=(a,b)=>`<div class="tr-pair">${a}${b}</div>`
  const intro=(tag,title,body)=>`<section class="tr-intro"><div><small>${esc(tag)}</small><h3>${esc(title)}</h3><p>${esc(body)}</p></div><div aria-hidden="true">${artOf('章意')}</div></section>`
  const localError=e=>e.status?e.message:'连接中断，请核对最新进度后再试。'
  const tab=(k,v)=>`<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`
  const metric=x=>`<dl class="tr-metrics">${tab('首答正确',x.right)}${tab('已订正',x.fixed)}${tab('尚未订正',x.open)}${tab('未交',x.waiting+x.paused)}</dl>`
  const count=x=>`已交 ${x.answered} / ${x.total}`+(x.paused?' · 其中未交且路线暂停 '+x.paused+' 人':'')
  const progress=x=>x.answered?``+Math.round(x.right*100/x.answered)+'%':'—'
  const escapeTag=(x)=>x.source?'巩固练习':'原作业'
  function screen(title,body,handler,project=false){
    box(title,`<div class="tr">${body}<p class="tr-error" hidden tabindex="-1" role="alert"></p></div>`)
    dlg.classList.add('teaching-room')
    if(project)dlg.classList.add('teaching-board')
    const root=dlg.querySelector('.tr'),issue=root.querySelector('.tr-error'),owns=owner()
    const current=()=>root.isConnected&&dlg.open&&owns()
    const run=async(name,node)=>{
      if(!name||root.dataset.busy||!current())return
      root.dataset.busy=name
      root.setAttribute('aria-busy','true')
      issue.hidden=true
      try{await handler(name,node,current,root)}
      catch(e){
        if(!current())return
        issue.textContent=localError(e)
        issue.hidden=false
        issue.focus({preventScroll:true})
        issue.scrollIntoView({block:'nearest'})
      }finally{
        delete root.dataset.busy
        root.removeAttribute('aria-busy')
      }
    }
    root.onclick=e=>{
      const button=e.target.closest('[data-teach]')
      if(button&&!button.disabled)run(button.dataset.teach,button)
    }
    root.onsubmit=e=>{
      e.preventDefault()
      run(e.target.dataset.teachForm,e.target)
    }
    const target=project?root.querySelector('h3'):dlg.querySelector('h2')
    target.tabIndex=-1
    target.focus({preventScroll:true})
    return {root,current,run}
  }
  async function open(gid){
    const current=owner()
    try{await list(gid,[],current)}catch(e){if(current())notice(localError(e))}
  }
  async function list(gid,pages,current){
    const before=pages[pages.length-1]
    const v=await call('teachingList',{gid,before})
    if(!current())return
    const cards=v.items.map(x=>`<article class="tr-listitem">
      <div class="tr-line"><small>${escapeTag(x)} · #${x.wid}</small><span class="tr-flag${x.open?' warn':''}">${x.open?'待订正 '+x.open+' 人':x.waiting||x.paused?'还有未交':'本组已通过'}</span></div>
      <h3>${esc(x.title)}</h3><p>${esc(x.label)}${x.due?' · '+esc(x.due)+' 截止':''}</p>
      <div class="tr-line"><strong>${count(x)}</strong><span>首答正确率 ${progress(x)}</span></div>
      ${action('detail','查看讲评','tr-solid','data-wid="'+x.wid+'" aria-label="查看讲评，作业 '+x.wid+'"')}
    </article>`).join('')
    screen('作业讲评',intro(v.className,'从学生的选择开始','按实际题目看首答分布。正确率只统计已交的学生。')+
      (cards||`<div class="tr-block"><h3>还没有收到作答</h3><p>第一位学生交卷后，就能在这里讲评。</p></div>`)+
      (pages.length||v.next?pair(pages.length?action('prev','上一页'):'',v.next?action('more','下一页'):''):'')+
      pair(action('reload','刷新列表'),action('roster','返回班级')),async(cmd,node,ok)=>{
        if(cmd==='roster')return roster(gid)
        if(cmd==='detail')return review(gid,+node.dataset.wid,pages,ok)
        return list(gid,cmd==='more'?[...pages,v.next]:cmd==='prev'?pages.slice(0,-1):pages,ok)
      })
  }
  async function review(gid,wid,pages,current,chosen){
    const v=await call('teachingDetail',{gid,wid})
    if(!current())return
    const item=v.items.find(x=>x.key===chosen)||v.items[0]
    drawReview({gid,wid,pages,v,item})
  }
  // The same self-contained example works in private homework and on a
  // projector. It never reads a student profile or accepts learner text.
  function swapLine(i){
    const doer=rolePairs[0][i],other=rolePairs[0][1-i]
    const actor=(person,word,part)=>`<div>${person[3]}<b lang="en">${word}</b><span>${person[0]}</span><small>${part}</small></div>`
    return `<div class="tr-sentence" aria-label="${doer[1]} helps ${other[2]}.">
      ${actor(doer,doer[1],'主语 · 主格')}<strong lang="en">helps</strong>${actor(other,other[2],'宾语 · 宾格')}
      </div><p><b>谁在帮忙？</b>${doer[0]}。这里说的是${i?'他':'她'}，所以用主格 <b lang="en">${doer[1]}</b>。</p>
      <p><b>帮了谁？</b>${other[0]}。${i?'她':'他'}是得到帮助的人，所以用宾格 <b lang="en">${other[2]}</b>。</p>`
  }
  function simple(topic,context=''){
    if(!Number.isSafeInteger(topic)||topic<0||topic>=500)return ''
    const relevant=Object.keys(plainTerms).filter(k=>context.includes(k))
      .sort((a,b)=>context.indexOf(a)-context.indexOf(b)||b.length-a.length)
      .filter((k,i,a)=>!a.slice(0,i).some(x=>x.includes(k)))
    const help=topic===0||/主语|主格|宾格|宾语|人称代词|第三人称单数/i.test(context)
    const example=help?`<details class="tr-plain"><summary>主语和主格有什么区别？</summary>
       <p><b>主语</b>是句子里的角色，说明这句话在说谁或什么。<b>主格</b>是人称代词作主语时的写法。</p>
       <div class="tr-swap" aria-live="polite" aria-atomic="true">${swapLine(0)}</div>
       <button class="tr-swap-btn" type="button" data-swap-line="0">换一下，谁帮谁？</button></details>`:''
    const picks=relevant.filter(k=>!['主语','主格','宾格','宾语'].includes(k)).slice(0,3)
    if(!picks.length&&!example)return ''
    const definitions=picks.map(k=>{
      const [meaning,en,zh]=plainTerms[k]
      return `<details class="tr-plain"><summary>什么是${esc(k)}？</summary><p>${esc(meaning)}</p>
        <p lang="en"><b>${esc(en)}</b></p><p>${esc(zh)}</p></details>`
    }).join('')
    return `<div class="tr-basics">${example}${definitions}</div>`
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest?.('button[data-swap-line]')
    if(!button||!button.closest('.tr-basics'))return
    const next=1-Number(button.dataset.swapLine)
    button.dataset.swapLine=String(next)
    button.previousElementSibling.innerHTML=swapLine(next)
    button.scrollIntoView({block:'nearest'})
  })
  function drawReview(ctx){
    const {gid,wid,pages,v,item:x}=ctx
    let body=`<div class="tr-meta"><small>${escapeTag(v)} · #${wid} · ${count(v)}</small><h3>${esc(v.title)}</h3><p>${esc(v.label)}</p></div>`
    if(v.reason)body+=`<p class="tr-hint">${esc(v.reason)}</p>`
    if(v.source)body+=action('original','回看原题与巩固结果')
    if(!x)body+=metric(v)
    if(x){
      if(v.items.length>1)body+=`<div class="tr-picker" role="group" aria-label="按实际题目切换">${v.items.map((p,i)=>action('switch','题组 '+(i+1)+' · 已交 '+p.answered,'','data-idx="'+i+'" aria-pressed="'+(p===x)+'"')).join('')}</div>`
      body+=`<section class="tr-block">
        <div class="tr-line"><strong>本题首答</strong><small>${count(x)}</small></div>
        <h3 class="tr-question" dir="auto">${esc(x.question)}</h3>
        ${metric(x)}
        <div class="tr-chart" aria-label="首答选项分布">${x.options.map(o=>`<div class="tr-option ${o.slot===5?'good':''}">
          <div><span dir="auto">${esc(o.text)}</span><strong>${o.n} 人</strong></div>
          <progress value="${o.n}" max="${x.answered}" aria-label="${esc(o.text)}，${x.answered} 人中 ${o.n} 人选择"></progress>
          <small>${o.slot===5?'正确答案':o.n?'已订正 '+o.fixed+' 人':'无人选择'}</small>
        </div>`).join('')}</div>
        ${x.missing?`<p class="tr-hint">${x.missing} 份旧记录没有保存选项，不纳入定向练习。</p>`:''}
        <details class="tr-notes"><summary>讲解要点与选项解析</summary>
          <p>${esc(x.why)}</p>${x.options.filter(o=>o.slot!==5&&o.n).map(o=>explainChoice(x.question,x.answer,o.text)).join('')}
        </details>
        ${simple(v.topic,[v.title,x.why].join(' '))}
        ${x.canProject?action('project','进入匿名投屏','tr-solid'):`<p class="tr-hint">${x.total>x.answered?'本题收齐后才能投屏。':'课程已调整，暂停投屏。'}</p>`}
        </section>`
      if(x.followups.length)body+=`<section class="tr-results"><h3>同一组学生的巩固结果</h3>
        <p>这些学生原题首答有误。未交新题的学生不计入正确率，订正单独列出。</p>
        ${x.followups.map(r=>`<article class="tr-block">
        <small>巩固 #${r.wid} · ${r.choice?'原选「'+esc(x.options.find(o=>o.slot===r.choice).text)+'」':'全部错选项'}</small>
        <h4>新题首答正确 ${r.right} / ${r.answered} 人${r.answered?' · '+progress(r):''}</h4>
        <p>${count(r)} · 后续订正 ${r.fixed} 人</p>
        ${r.answered?action('child','查看这次巩固','',`data-wid="${r.wid}"`):''}</article>`).join('')}</section>`
      const options=x.options.filter(o=>o.slot>5&&o.n)
      if(!v.reason&&options.length){
        body+=`<form class="tr-block tr-target" data-teach-form="preview">
          <h3>换道题，再试一次</h3>
          <p>按这道题的首次作答选人，排除未交和首答正确的学生。每人发一道没布置过的新题。</p>
          <label>练习范围<select name="choice">
            <option value="0">全部错选项 · ${options.reduce((s,o)=>s+o.n,0)} 人</option>
            ${options.map(o=>`<option value="${o.slot}">选了「${esc(o.text)}」的 ${o.n} 人</option>`).join('')}
          </select></label>
          <label class="tr-check"><input name="fixed" type="checkbox">包含已订正的学生</label>
          <label>截止日（可选，北京时间）<input type="date" name="due" min="${esc(v.today)}"></label>
          <button type="submit" class="tr-btn tr-solid">预览名单和新题</button>
        </form>`
      }
    }
    body+=action('feedback','给学生写反馈')+pair(action('reload','刷新讲评'),action('back','回到作业列表'))
    const {root}=screen('按题讲评',body,async(cmd,node,ok)=>{
      if(cmd==='back')return list(gid,pages,ok)
      if(cmd==='reload')return review(gid,wid,pages,ok,x?.key)
      if(cmd==='original')return review(gid,v.source,pages,ok)
      if(cmd==='child')return review(gid,+node.dataset.wid,pages,ok)
      if(cmd==='switch')return drawReview({...ctx,item:v.items[+node.dataset.idx],draft:null})
      if(cmd==='feedback')return feedbackWriter(gid,wid)
      if(cmd==='project')return project(ctx)
      if(cmd==='preview'){
        const form=new FormData(node)
        const draft={gid,wid,key:x.key,choice:Number(form.get('choice')),includeFixed:form.has('fixed'),due:form.get('due')||null}
        return preview({...ctx,draft},ok)
      }
    })
    const form=root.querySelector('form')
    if(ctx.draft&&form){
      form.elements.choice.value=String(ctx.draft.choice)
      form.elements.fixed.checked=ctx.draft.includeFixed
      form.elements.due.value=ctx.draft.due||''
      form.scrollIntoView({block:'nearest'})
    }
  }
  async function preview(ctx,current){
    const r=await call('followupPreview',ctx.draft)
    if(!current())return
    const {draft,item}=ctx,skipped=r.skipped,people=r.recipients.length
    const choice=draft.choice?'原选「'+item.options.find(o=>o.slot===draft.choice).text+'」':'全部错选项'
    const reasons=[['fixed','已订正'],['paused','路线暂停'],['assigned','已收到巩固'],['exhausted','没有可用新题']]
      .filter(([k])=>skipped[k]).map(([k,v])=>v+' '+skipped[k]+' 人').join('、')
    const roster=r.recipients.map(p=>`<li><span>${esc(p.name)}${p.fixed?' · 已订正':''}</span><b>题 ${p.index}</b></li>`).join('')
    const questions=r.questions.map(q=>`<article class="tr-block"><small>题 ${q.index} · 发给 ${q.count} 人</small>
      <h4 class="tr-question" dir="auto">${esc(q.question)}</h4>
      <ol class="tr-answers">${q.options.map(s=>`<li dir="auto">${esc(s)}</li>`).join('')}</ol></article>`).join('')
    const body=`<div class="tr-meta"><small>仅任课教师可见 · 尚未发送</small>
       <h3>${esc(r.label)}</h3><p>${esc(choice)} · ${draft.includeFixed?'包含':'排除'}已订正 · ${r.due?esc(r.due)+' 截止':'不设截止日'}</p></div>
       <section class="tr-block"><div class="tr-line"><h3>将发给 ${people} 人</h3><small>符合范围 ${r.matched} 人</small></div>
       ${reasons?`<p class="tr-hint">已跳过：${esc(reasons)}</p>`:''}
       ${people?`<ul class="tr-roster" tabindex="0" aria-label="本次接收名单">${roster}</ul>`:'<p>没有符合条件的学生或可用新题。可以调整范围，或回到班级另行布置。</p>'}
       </section>${questions}
       ${people?action('publish','确认发布巩固','tr-solid'):''}${pair(action('refresh','重新预览'),action('edit','调整范围'))}
       ${action('detail','刷新原题讲评')}`
    screen('发送前核对',body,async(cmd,node,ok,root)=>{
      if(cmd==='refresh')return preview(ctx,ok)
      if(cmd==='edit')return drawReview(ctx)
      if(cmd==='detail')return review(ctx.gid,ctx.wid,ctx.pages,ok,item.key)
      if(cmd!=='publish')return
      node.disabled=true
      try{
        const result=await call('publishFollowup',{...draft,proof:r.proof})
        if(ok())sent(ctx,result)
      }catch(e){
        if(e.status!==403&&e.status!==409)node.disabled=false
        if(!e.status)e=Object.assign(Error('暂时无法确认是否已发出。可以用这份预览重试，不会重复发送。'),{status:503})
        throw e
      }
    })
  }
  function sent(ctx,result){
    screen('定向巩固',intro('巩固练习 #'+result.wid,result.replayed?'这份练习已发出':'已发给 '+result.recipients+' 人',
      '回到原题讲评，可以查看这组学生的新题首答与订正情况。')+
      action('detail','查看巩固结果','tr-solid')+action('roster','返回班级'),async(cmd,node,ok)=>{
        if(cmd==='detail')return review(ctx.gid,ctx.wid,ctx.pages,ok,ctx.item.key)
        return roster(ctx.gid)
      })
  }
  // No class label, login, task label, score or navigation is mounted on this
  // surface. Never jump straight from a shared screen to a private view.
  function paused(ctx,msg='已隐藏题目'){
    const body=`<section class="tr-canvas"><small>课堂讲评</small><h3>${esc(msg)}</h3>
       <p>请先停止屏幕共享，再返回教师页面。</p><div class="tr-tools">
       ${action('resume','重新展示','tr-solid')}${action('leave','已停止共享，返回讲评')}${action('exit','已停止共享，关闭')}</div></section>`
    screen('讲评已暂停',body,(cmd,node,ok)=>{
      if(cmd==='exit'){cover=null;return closeBox()}
      return cmd==='resume'?project(ctx):review(ctx.gid,ctx.wid,ctx.pages,ok,ctx.item.key)
    },true)
    cover=()=>{}
  }
  async function project(ctx,reveal=false){
    const cancel=()=>paused(ctx)
    const fallback=`<section class="tr-canvas"><small>课堂讲评</small><h3>正在核对题目…</h3>${action('stop','结束投屏')}</section>`
    const {current}=screen('课堂讲评',fallback,cancel,true)
    cover=cancel
    let r
    try{
      r=await call('teachingBoard',{gid:ctx.gid,wid:ctx.wid,key:ctx.item.key,reveal})
    }catch(e){
      if(current())paused(ctx,e.status===409?'题目尚未收齐或已调整，暂不能展示':'暂时无法展示，请稍后再试')
      return
    }
    if(!current())return
    if(document.hidden)return cancel()
    const body=`<section class="tr-canvas"><small>${reveal?'一起看答案':'先独立想一想'}</small>
      <h3 dir="auto">${esc(r.question)}</h3>
      <ol class="tr-board-options">${r.options.map((text,i)=>`<li class="${reveal&&text===r.answer?'good':''}"><b>${'ABC'[i]}</b><span dir="auto">${esc(text)}</span>${reveal&&text===r.answer?'<strong>正确</strong>':''}</li>`).join('')}</ol>
      ${reveal?`<p class="tr-why">${esc(r.why)}</p>${simple(ctx.v.topic,[ctx.v.title,r.why].join(" "))}`:''}
      <div class="tr-tools">${action('flip',reveal?'重新思考':'揭晓答案','tr-solid')}${action('stop','结束投屏')}</div>
      </section>`
    const {root,run}=screen('课堂讲评',body,cmd=>cmd==='flip'?project(ctx,!reveal):cancel(),true)
    cover=cancel
    root.onkeydown=e=>{
      if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
      if(e.key===(reveal?'ArrowLeft':'ArrowRight')){
        e.preventDefault();run('flip')
      }
    }
  }
  return {open,abandon,curtain,simple}
})()
