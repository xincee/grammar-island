// Comprehension is scored against the message in the actual spoken exchange.
// A reading-only route remains available without claiming unaided listening.
const ListenLab = (() => {
  const B = ListenBook, P = PracticeSession, S = SceneStudy, cache = new Map()
  function pair(unit) {
    if (!cache.has(unit.id)) cache.set(unit.id,B.pair(SceneBook.script(unit)))
    return cache.get(unit.id)
  }
  function state() {
    const s = P.start('listen'), units = routeUnits()
    const byKey = new Map(units.flatMap(pair).map(x=>[x.key,x]))
    return {...s,units,byKey,data:B.parse(s.raw,byKey,S)}
  }
  const button = (name,label,cls='',attrs='')=>`<button type="button" class="${cls}" data-ll="${name}" ${attrs}>${label}</button>`
  const title = q=>unitById[q.unit].talk.title
  const verdict = m=>({heard:'原速听懂',slow:'慢速听懂',shown:'看文字答对',miss:'再听一次'})[m]
  const pending = s=>s.data.last||Object.keys(s.data.runs)[0]
  const foot = '<p class="sr-note">可重听、慢放或看双语文字。看文字后答对的题会留在复习里。只在本机记录，不计入课程成绩。</p>'
  function show(s,html,right,back) {
    showPage(pageTop('听力挑战',right)+'<div class="sr sr-sheet ll">'+html+'</div>',back)
    s.root = main.querySelector('.ll')
  }
  function bind(s,fn) {
    const root = s.root
    root.onclick = e=>{
      const b = e.target.closest('button[data-ll]')
      if (!b || b.disabled || !root.isConnected || !P.valid(s)) return
      fn(b.dataset.ll,b)
    }
  }
  function open(unit,back) {
    if (!P.available()) return
    const s=state()
    s.exit = back||(()=>go(7))
    if (unit && s.byKey.has(unit+'-0')) return begin(s,unit,s.exit)
    list(s)
  }
  function list(s) {
    const due=S.queue(s.data,s.day), hold=pending(s)
    const seen=Object.values(s.data.cards), independent=seen.filter(c=>B.independent(c.mark)).length
    const head=hold?'接着上次听':due.length?'先听待复习的片段':'听对话，做决定'
    const note=hold?'第 '+(s.data.runs[hold].marks.length+1)+' / '+s.data.runs[hold].keys.length+' 段':
      due.length?'待复习 '+due.length+' 段':'先读问题，再听一小段对话。答完，重听最关键的那一句。'
    const cards=s.units.map(u=>{
      const run=s.data.runs[u.id]
      const learned=pair(u).filter(t=>B.independent(s.data.cards[t.key]?.mark)).length
      const label=run?'接着听第 '+(run.marks.length+1)+' 段':learned?'听懂 '+learned+' / 2 段':'两段对话'
      return button('unit',`<span class="sr-pic" aria-hidden="true" style="background:${unitTint(u)}">${unitPic(u)}</span>
        <span><small>第 ${unitNo(u)} 单元 · ${label}</small><b>${esc(u.talk.title)}</b></span>${icon('next')}`,'sr-row','data-unit="'+u.id+'"')
    }).join('')
    show(s,`<div class="ll-plan"><div><small>${studyPath()==='spanish'?'西班牙语':routeNames[studyPath()]+'英语'} · 练过 ${seen.length} 段</small>
      <h1>${head}</h1><p>${note}</p></div>${artOf('丹妮')}
      ${button('start',(hold?'继续挑战':'听三段')+icon('arrow'),'sr-primary')}</div>
      ${VoiceRoom.entry()}
      <h2>选一组来听</h2><div class="sr-list">${cards}</div>${foot}`,'听懂 '+independent+' / '+s.byKey.size+' 段',s.exit)
    const voice=s.root.querySelector('[data-voice-entry]')
    if (voice) voice.onclick=()=>{
      if (P.valid(s)) VoiceRoom.shelf(()=>open(undefined,s.exit))
    }
    bind(s,(action,b)=>{
      if (action==='unit') return begin(s,b.dataset.unit,()=>list(s))
      if (action==='start') return begin(s,hold||'mix',()=>list(s))
    })
  }
  function begin(s,id,back,subset) {
    if (!s.data.runs[id]) {
      const keys = subset || (id==='mix'?B.pick(s.data,[...s.byKey.keys()],s.day,S):[id+'-0',id+'-1'])
      if (!keys.length || !keys.every(k=>s.byKey.has(k))) return back()
      s.data.runs[id] = {keys,marks:[],order:shuffled([0,1,2]),helped:false,slow:false}
    }
    s.data.last=id
    s.back=back
    turn(s,id)
    P.saveLocal(s)
  }
  function script(q,reveal) {
    return q.turns.map(t=>{
      let line=esc(t.text)
      if (reveal && t===q.proof) {
        const at=t.text.indexOf(q.cue)
        line=esc(t.text.slice(0,at))+'<mark>'+esc(q.cue)+'</mark>'+esc(t.text.slice(at+q.cue.length))
      }
      return `<div data-line="${t.key}"><div class="sr-heading"><small>${esc(t.who)}</small>
        ${button('line',icon('play')+'重听','','data-index="'+t.i+'" aria-label="重听 '+esc(t.who)+' 的这一句"')}</div>
        <p lang="${q.proof.lang}">${line}</p><p class="sr-zh">${esc(t.zh)}</p></div>`
    }).join('')
  }
  function turn(s,id) {
    const run=s.mix?.run||s.data.runs[id], index=run.marks.length, total=run.keys.length, q=s.byKey.get(run.keys[index])
    const answered=run.pick!==undefined
    let heard=false
    const missing=q.turns.some(t=>!P.clip(t))
    if (missing && !answered) run.helped=true
    const status=answered?'对照一下录音里的线索':missing?'音频暂不可用，可以读文字作答。':
      run.helped?'这道题已用文字辅助。':'完整听一遍，或看文字后选择答案。'
    const choices=run.order.map((pick,i)=>{
      const chosen=run.pick===pick
      const result=answered?(pick===0?'right':chosen?'wrong':''):''
      const info=result==='right'?'正确答案':result==='wrong'?'你选的':''
      return button('answer',`<span aria-hidden="true">${'ABC'[i]}</span><span>${esc(q.choices[pick])}${info?'<small>'+info+'</small>':''}</span>`,
        'll-option '+result,'data-choice="'+pick+'"'+(answered||!run.helped?' disabled':''))
    }).join('')
    const proof=q.proof
    const mark=answered?B.mark(run):''
    const feedback=answered ? `<div class="ll-proof" tabindex="-1">
      <b>${verdict(mark)} · 关键句</b>
      <p lang="${proof.lang}">${esc(proof.text).replace(esc(q.cue),'<mark>'+esc(q.cue)+'</mark>')}</p>
      <p class="sr-zh">${esc(proof.zh)}</p>
      <div class="sr-line-actions">${button('proof',icon('play')+'听关键句')}${button('proofSlow','慢速')}</div>
      <p class="sr-why">${esc(q.why)}</p>
      ${button('next',(s.mix?.next||(index+1===total?'看回顾':'下一段'))+icon('next'),'sr-primary')}</div>` : ''
    show(s,`${PracticeMix.meter(s,run.keys,index)}
      ${P.player}<div class="sr-title"><small>${esc(title(q))} · ${q.turns.length} 句</small><h1>${esc(q.question)}</h1></div>
      <div class="ll-deck"><div class="ll-track" aria-hidden="true">${q.turns.map(t=>`<span class="ll-speaker">
        ${unitPerson(unitById[q.unit],t.who)}<small>${esc(t.who)}</small></span>`).join('')}</div>
      <div class="sr-line-actions">${button('hear',icon('play')+'听对话','sr-listen')}${button('slow','慢速')}</div>
      <small class="ll-status" role="status">${status}</small></div>
      <div class="ll-options" role="group" aria-label="选择你听到的意思">${choices}</div>
      ${feedback}
      ${button('caption',run.helped&&!answered?'收起文字':answered?'展开整段对话':'需要帮助，看文字','sr-link',
        'aria-controls="ll-text" aria-expanded="'+(run.helped&&!answered)+'"')}
      <div id="ll-text" class="ll-lines" ${run.helped&&!answered?'':'hidden'}>${script(q,answered)}</div>`,
      s.mix?.count||'第 '+(index+1)+' / '+total+' 段',s.back)
    const root=s.root, statusEl=root.querySelector('.ll-status')
    const enable = ()=>root.querySelectorAll('.ll-option').forEach(b=>b.disabled=false)
    function play(b,rate,i=0) {
      const t=q.turns[i]
      if (!t) {
        if (answered || !P.valid(s)) return
        heard=true
        enable()
        statusEl.textContent=run.helped?'可以选择了。文字已作为提示。':'听完了，选一项。还不确定可以重听。'
        return
      }
      const active=root.querySelectorAll('.ll-speaker')[i]
      if (P.hear(s,b,t,rate,()=>play(b,rate,i+1),active)) b.textContent='停止 · '+(i+1)+' / '+q.turns.length
    }
    bind(s,(action,b)=>{
      if (action==='caption') {
        const area=root.querySelector('.ll-lines')
        const open=area.hidden
        if (open && !answered) {
          run.helped=true
          if (!P.saveLocal(s)) return
          enable()
          statusEl.textContent='这道题已用文字辅助，之后可以再听。'
        }
        area.hidden=!open
        b.textContent=open?'收起文字':answered?'展开整段对话':'再看文字'
        b.setAttribute('aria-expanded',String(open))
        if (open) area.firstElementChild.scrollIntoView({block:'nearest'})
      }
      if (action==='line') {
        const t=q.turns.find(x=>x.i===Number(b.dataset.index))
        return P.hear(s,b,t)
      }
      if (action==='hear'||action==='slow') {
        if (!answered && action==='slow') {
          run.slow=true
          if (!P.saveLocal(s)) return
        }
        return play(b,action==='hear'?1:.75)
      }
      if (!answered && action==='answer' && (heard||run.helped)) {
        run.pick=Number(b.dataset.choice)
        const result=B.mark(run)
        S.rate(s.data,q.key,s.day,B.independent(result)?'typed':'retry').mark=result
        if (!P.saveLocal(s)) return
        return turn(s,id)
      }
      if (!answered) return
      if (action==='proof'||action==='proofSlow') return P.hear(s,b,proof,action==='proof'?1:.75)
      if (action==='next') {
        if (s.mix) return s.mix.done(B.independent(mark)?mark:'retry')
        run.marks.push(mark)
        delete run.pick
        run.helped=run.slow=false
        run.order=shuffled([0,1,2])
        const done=run.marks.length===total
        if (done) {
          delete s.data.runs[id]
          s.data.last=''
        }
        if (!P.saveLocal(s)) return
        if (done) return summary(s,run)
        turn(s,id)
      }
    })
    if (answered) {
      root.querySelector('.ll-proof').focus({preventScroll:true})
      root.querySelector('.ll-proof').scrollIntoView({block:'nearest'})
    } else if (!u.mute&&!missing) play(root.querySelector('[data-ll=hear]'),1)
  }
  function summary(s,run) {
    const retry=run.keys.filter((_,i)=>!B.independent(run.marks[i]))
    const counts=['heard','slow','shown','miss'].map(m=>{
      const n=run.marks.filter(x=>x===m).length
      return n?verdict(m)+' '+n+' 段':''
    }).filter(Boolean).join(' · ')
    const lines=run.keys.map((key,i)=>{
      const q=s.byKey.get(key)
      return `<div class="sr-line" data-line="${key}"><small>${esc(title(q))} · ${verdict(run.marks[i])}</small>
        <b>${esc(q.question)}</b><p>${esc(q.answer)}</p><div class="sr-line-actions">
        ${button('proof',icon('play')+'听关键句')}${button('speak','去接话'+icon('next'))}</div></div>`
    }).join('')
    show(s,`${P.player}<div class="sr-result">${artOf('丹妮')}<div>
      <h1>听懂 ${run.keys.length-retry.length} / ${run.keys.length} 段</h1><p>${counts}</p></div></div>
      ${retry.length?button('retry',s.data.runs.retry?'继续上次复习':'再听这 '+retry.length+' 段','sr-primary'):''}
      ${button('end','完成，返回',retry.length?'sr-soft':'sr-primary')}
      <h2>回想刚才的对话</h2>${lines}${foot}`,'听力回顾',s.back)
    bind(s,(action,b)=>{
      if (action==='retry') return begin(s,'retry',s.back,retry)
      if (action==='end') return s.back()
      const q=s.byKey.get(b.closest('[data-line]')?.dataset.line)
      if (q && action==='proof') return P.hear(s,b,q.proof)
      if (q && action==='speak') return SceneRoom.play(q.unit,1-q.proof.role,()=>summary(s,run))
    })
  }
  return {mixed:s=>turn(s,'mix'),open,state,pending}
})()
