// A worked example followed by a change of speaker, time or intention.
// This widget can be mounted inside a lesson or one of two short queues.
const PairRoom=(()=>{
  const P=PracticeSession, B=PairBook, T=PairStudy
  const button=(a,label,css='',more='')=>`<button type="button" class="${css}" data-pg="${a}" ${more}>${label}</button>`
  const at=(root,a)=>root.querySelector('[data-pg="'+a+'"]')
  const name=m=>get(m.lesson).v[0]
  function state() {
    const s=P.start('pairs')
    s.list=B.list(routeUnits())
    s.byKey=new Map(s.list.map(m=>[m.id,m]))
    s.data=T.read(s.raw,s.byKey,s.day)
    return s
  }
  function sample(t,hidden=false) {
    const middle=hidden?'<span class="pg-blank" aria-label="空缺处">____</span>':'<mark>'+esc(t.word)+'</mark>'
    return `<p class="pg-say" lang="${t.lang}">${esc(t.before)}${middle}${esc(t.after)}</p>
      <p class="pg-meaning">${esc(t.zh)}</p>`
  }
  function inline(unit,id) {
    if (!unit||!P.available()||!B.byKey.has(B.key(unit.id,id))) return ''
    return `<div class="pg pg-inline" data-pair="${B.key(unit.id,id)}"></div>`
  }
  function bindInline() {
    const root=main.querySelector('.pg-inline')
    if (!root) return
    const s=state(),m=s.byKey.get(root.dataset.pair)
    if (!m) return
    s.root=root
    s.inline=true
    const side=T.side(s.data.cards[m.id])
    mount(s,m,side,{})
  }
  function entry(from) {
    if (!P.available()) return ''
    const s=state(),r=s.data.round
    const done=Object.keys(s.data.cards).length
    return `<button type="button" class="pg-door" onclick="PairRoom.quick(${from==='home'?'()=>go(0)':'CourseFinder.remember()'})">
      <i>${icon('layers')}</i><span><b>${r?'继续第 '+(r.marks.length+1)+' 句':'课前热身 · 练三句'}</b>
      <small>${done?'已练 '+done+' / '+s.list.length+' 组 · 优先复习到期内容':'看例句，换个情境自己填'}</small></span>${icon('next')}</button>`
  }
  function quick(back) {
    if (!P.available()) return
    const s=state(),day=DayVoyage.readDay()
    const order=[day.next?.id,...day.list.map(x=>x.id)]
    s.back=typeof back==='function'?back:()=>go(1)
    const items=T.select(s.list,s.data,s.day,order)
    if (!items.length) return s.back()
    s.data.round||={day:s.day,items,marks:[],helped:false,seen:false}
    s.root=main
    if (P.saveLocal(s)) round(s)
  }
  function page(s,m,side,r) {
    const count=s.mix?s.mix.count:'第 '+(r.marks.length+1)+' / '+r.items.length+' 句'
    const meter=s.mix?PracticeMix.meter(s,[],0):PracticeMix.meter(s,r.items,r.marks.length)
    showPage(pageTop(s.mix?'实战复习':'课前热身',count)+
      `<div class="sr sr-sheet pg-wrap">${meter}<h1>${esc(name(m))}</h1><div class="pg pg-solo" data-pair="${m.id}"></div>
      <p class="sr-note">只填空缺的部分。当天看过选项或答案后再写，会记为「参考后补写」。热身不影响课程成绩。</p></div>`,s.back)
    s.root=main.querySelector('.pg-solo')
    mount(s,m,side,r)
  }
  function round(s) {
    const r=s.data.round
    const {id,side}=r.items[r.marks.length]
    page(s,s.byKey.get(id),side,r)
  }
  function mixed(s) {
    const r=s.mix.run, id=r.keys[0]
    page(s,s.byKey.get(id),T.side(s.data.cards[id]),r)
  }
  function finishRound(s,r) {
    const rows=r.items.map(({id,side},i)=>{
      const m=s.byKey.get(id),t=m.lines[side]
      return `<div class="pg-recap" data-line="${i}"><div class="sr-heading"><b>${esc(name(m))}</b>
        <small>${T.labels[r.marks[i]]}</small></div>${sample(t)}
        <div class="sr-line-actions">${button('listen',icon('play')+'重听示范')+button('lesson','学这一课'+icon('next'))}</div></div>`
    }).join('')
    const retry=r.items.filter((_,i)=>r.marks[i]==='retry')
    const picked=r.marks.filter(v=>v==='picked').length
    const assisted=r.marks.filter(v=>v==='assisted').length
    const filled=r.marks.filter(v=>v==='filled').length
    const status=[picked?'选对 '+picked+' 句':'',assisted?'参考后补写 '+assisted+' 句':'',filled?'独立补写 '+filled+' 句':'',retry.length?'再练 '+retry.length+' 句':''].filter(Boolean).join(' · ')
    showPage(pageTop('课前热身','本组回顾')+`<div class="sr sr-sheet pg-summary">${P.player}
      <div class="sr-result">${artOf('俊毅')}<div><h1>练完 ${r.marks.length} 句</h1><p>${status}</p></div></div>
      ${button('more',retry.length?'只练这 '+retry.length+' 句':'再练三句','sr-primary')}
      ${button('back','完成，返回','sr-soft')}${rows}</div>`,s.back)
    const root=s.root=main.querySelector('.pg-summary')
    root.onclick=e=>{
      const b=e.target.closest('button[data-pg]')
      if (!b||!P.valid(s)) return
      const a=b.dataset.pg
      if (a==='back') return s.back()
      if (a==='more') {
        if (!retry.length) return quick(s.back)
        s.data.round={day:s.day,items:retry,marks:[],helped:false,seen:false}
        if (P.saveLocal(s)) round(s)
        return
      }
      const t=r.items[+b.closest('[data-line]').dataset.line],m=s.byKey.get(t.id)
      if (a==='listen') return P.hear(s,b,m.lines[t.side])
      if (a==='lesson') {
        const back=()=>{const fresh=state();fresh.back=s.back;finishRound(fresh,r)}
        learn(m.lesson,{back,label:'课前热身'})
      }
    }
  }
  function mount(s,m,which,r) {
    const {root}=s, target=m.lines[which],model=m.lines[1-which]
    const unit=unitById[m.unit], order=shuffled([0,1])
    const next=s.mix?s.mix.next:s.inline?'反过来练':r.marks.length+1===r.items.length?'看回顾':'下一句'
    let mode='initial',draft='',solved=''
    // A fresh visit or a switch to typing after revealing the choices
    // should still be distinguished from independent retrieval.
    r.seen=!!(r.seen||T.shown(s.data,s.day,m.id,which))
    root.innerHTML=`${P.player}<div class="pg-label">${icon('layers')}<b>${esc(unit.title)}</b><span>换一句</span></div>
      <div class="pg-example" data-line="0"><div>${sample(model)}</div><div class="pg-controls">
      ${button('example',icon('play'),'','aria-label="播放示范句"')+button('slow','慢速')}</div></div>
      <div class="pg-prompt" data-line="1"><div class="pg-question">${sample(target,true)}</div>
        <div class="pg-answer"></div><div class="pg-tip" role="status" tabindex="-1" hidden></div></div>`
    const slot=root.querySelector('.pg-answer'),tip=root.querySelector('.pg-tip'),question=root.querySelector('.pg-question')
    function play(b,t,speed=1) {
      if (s.inline) main.querySelectorAll('audio,video').forEach(a=>{if (!root.contains(a)) a.pause()})
      return P.hear(s,b,t,speed)
    }
    function alert(text) {
      tip.textContent=text
      tip.hidden=false
      tip.scrollIntoView({block:'nearest'})
    }
    function choices(focus) {
      if (!r.seen) {
        r.seen=true
        T.reveal(s.data,s.day,m.id,which)
        if (!P.saveLocal(s)) return
      }
      mode='choices'
      slot.innerHTML=`<div class="pg-choices${m.lines.some(t=>t.word.length>11)?' pg-wide':''}" role="group" aria-label="选词补全这句">
        ${order.map((i,pos)=>button('pick','<i>'+String.fromCharCode(65+pos)+'</i><span lang="'+m.lang+'">'+esc(m.lines[i].word)+'</span>','','data-choice="'+i+'"')).join('')}</div>
        <div class="pg-tools">${button('type','改用键盘')+button('show','看示范')}</div>`
      if (focus) at(root,'pick').focus({preventScroll:true})
      slot.scrollIntoView({block:'nearest'})
    }
    function type() {
      mode='type'
      const accents=m.lang==='es'?'áéíóúüñ':'’'
      slot.innerHTML=`<div class="pg-input"><input type="text" lang="${m.lang}" placeholder="只填空缺的部分" aria-label="补全句子" maxlength="100"
        autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off" enterkeyhint="done">${button('check','核对','pg-main')}</div>
        <div class="pg-keys">${[...accents].map(k=>button('letter',k,'','aria-label="插入 '+k+'"')).join('')}</div>
        <div class="pg-tools">${button('choices','看选项')+button('show','看示范')}</div>`
      const input=slot.querySelector('input')
      input.value=draft
      input.oninput=()=>{draft=input.value;tip.hidden=true}
      input.onkeydown=e=>{
        if (e.key==='Enter'&&!e.isComposing) {
          e.preventDefault()
          at(root,'check').click()
        }
      }
      for (const b of root.querySelectorAll('.pg-keys button')) b.onpointerdown=e=>e.preventDefault()
      input.focus()
    }
    function solve(mark,note='') {
      if (solved) return
      P.stop()
      solved=r.helped?'retry':mark
      if (solved==='filled'&&r.seen) solved='assisted'
      const help=solved==='retry'
      if (s.inline) {
        T.rate(s.data,m.id,s.day,which,solved)
        if (!P.saveLocal(s)) return
      }
      tip.hidden=true
      const label=help?'对照示范，再练一次':T.labels[solved]
      question.innerHTML=sample(target)
      slot.innerHTML=`<div class="pg-result" tabindex="-1"><b>${label}</b>${note?'<p>'+esc(note)+'</p>':''}
        <p>${esc(m.why)}</p></div>
        <div class="pg-audios">${button('answer',icon('play')+'听这句')+button('both','连听两句')+button('targetSlow','慢速')}</div>
        <div class="pg-actions">${s.inline?button('redo','再试一次'):''}${button('next',next+icon('arrow'),'pg-main')}</div>`
      root.querySelector('.pg-result').focus({preventScroll:true})
      slot.scrollIntoView({block:'nearest'})
      if (!u.mute) play(at(root,'answer'),target)
    }
    function help() {
      r.helped=true
      T.reveal(s.data,s.day,m.id,which)
      if (s.inline) T.rate(s.data,m.id,s.day,which,'retry')
      return P.saveLocal(s)
    }
    function submit(value) {
      const result=T.compare(m,which,value)
      if (result.ok) return solve(mode==='type'?'filled':'picked',result.other?'这个写法也能用。下面可以听另一种说法。':'')
      if (result.empty || help()) alert(result.note)
    }
    function forward() {
      if (!solved) return
      P.stop()
      if (s.inline) return mount(s,m,1-which,{})
      T.rate(s.data,m.id,s.day,which,solved)
      r.marks.push(solved)
      if (s.mix) {
        if (P.saveLocal(s)) s.mix.done(solved)
        return
      }
      r.seen=false
      r.helped=false
      if (r.items.length===r.marks.length) delete s.data.round
      if (!P.saveLocal(s)) return
      if (s.data.round) round(s)
      else finishRound(s,r)
    }
    root.onclick=e=>{
      const b=e.target.closest('[data-pg]')
      if (!b || b.disabled || !P.valid(s)) return
      const a=b.dataset.pg
      if (a==='example'||a==='slow') return play(b,model,a==='slow'?.76:1)
      if (solved) {
        if (a==='answer'||a==='targetSlow') return play(b,target,a==='targetSlow'?.76:1)
        if (a==='both') {
          if (s.inline) main.querySelectorAll('audio,video').forEach(x=>{if (!root.contains(x)) x.pause()})
          P.hear(s,b,model,1,()=>P.hear(s,b,target,1,null,root.querySelector('.pg-prompt')),root.querySelector('.pg-example'))
        }
        if (a==='next') return forward()
        if (a==='redo'&&s.inline) {
          P.stop()
          return mount(s,m,which,{})
        }
        return
      }
      if (a==='type') return type()
      if (a==='choices') return choices(true)
      if (a==='pick'&&mode==='choices') {
        const i=Number(b.dataset.choice)
        if (i!==which) b.classList.add('pg-wrong')
        return submit(m.lines[i].word)
      }
      if (a==='check'&&mode==='type') return submit(draft)
      if (a==='letter'&&mode==='type') {
        const input=root.querySelector('input')
        input.focus()
        if (input.value.length>=input.maxLength&&input.selectionStart===input.selectionEnd) return
        input.setRangeText(b.textContent,input.selectionStart,input.selectionEnd,'end')
        input.dispatchEvent(new Event('input'))
      }
      if (a==='show'&&help()) solve('retry')
    }
    slot.innerHTML=`<div class="pg-actions">
      ${button('choices','看选项')+button('type','自己填'+icon('arrow'),'pg-main')}</div>`
  }
  return {state,inline,bindInline,entry,quick,mixed}
})()
