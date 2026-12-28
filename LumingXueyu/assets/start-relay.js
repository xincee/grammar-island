// Listen and rebuild a finished placement sentence. Never write graded or profile state.
const StartRelay=(()=>{
  let playing=null
  const act=(key,html,style='',other='')=>
    `<button type="button" data-start="relay-${key}" class="${style}" ${other}>${html}</button>`
  const language=s=>s.path==='spanish'?'es':'en'
  const item=(s,x)=>s.data.groups[x.g].cards[x.branch]
  const example=(s,x)=>item(s,x).forms[s.run.form]
  const file=(s,x)=>StartVoices.file(s.path,x.g,x.branch,s.run.form)
  const report=s=>RouteStart.report(s.path,s.run)
  const kinds={miss:'上次答错',maybe:'上次没把握',skip:'上次跳过',solo:'再说一遍'}
  function reviewList(r){
    const weak=r.list.filter(x=>!RouteStart.yes(x.pick))
    return weak.length?weak:r.list
  }
  function entry(r){
    const count=reviewList(r).length
    const description=r.solo===r.list.length?'每句都来试试':`先练答错、猜对或跳过的 ${count} 句`
    return act('begin',`<span class="st-radio-sign">${icon('play')}</span><span><b>听后拼句</b><small>${description}</small></span>${icon('next')}`,'st-radio-entry')
  }
  function player(s,x,compact=false){
    const data=StartClips[file(s,x)]
    if(!data||data.text!==StartVoices.line(example(s,x)))return '<small>这句暂时没有示范，可以看文字练习。</small>'
    const peaks=Array.from({length:40},(_,i)=>{
      const start=Math.floor(i*data.levels.length/40)
      const sample=data.levels.slice(start,Math.max(start+1,Math.floor((i+1)*data.levels.length/40)))
      const height=Math.max(...Array.from(sample,n=>parseInt(n,16)))
      return `<i style="height:${Math.round(3+height*1.4)}px"></i>`
    }).join('')
    return `<div class="st-radio${compact?' compact':''}" data-clip-index="${x.index}">
      <div class="st-dial">
        <span aria-hidden="true">${artOf('老米')}</span>
        <div><b>老米老师 · 听整句</b><div class="st-sound" aria-hidden="true">${peaks}</div></div>
      </div>
      <div class="st-players">
        ${act('listen',icon('play')+'<span>原速</span>','', 'data-rate="1" aria-pressed="false"')}
        ${act('listen',icon('play')+'<span>慢速</span>','', 'data-rate="0.78" aria-pressed="false"')}
      </div>
      <small class="st-radio-note" role="status"></small>
      <audio preload="none"></audio>
    </div>`
  }
  function stop(note=''){
    const p=playing
    if(!p)return
    playing=null
    const {el,button,audio,face}=p
    cancelAnimationFrame(p.frame)
    clearTimeout(p.timeout)
    audio.onplaying=audio.onpause=audio.onended=audio.onerror=audio.ontimeupdate=audio.onwaiting=null
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    face?.classList.remove('speaking')
    face?.style.removeProperty('--opening')
    button.setAttribute('aria-pressed','false')
    button.querySelector('span').textContent=button.dataset.rate==='1'?'原速':'慢速'
    for(const bar of el.querySelectorAll('.st-sound .on'))bar.classList.remove('on')
    el.querySelector('.st-radio-note').textContent=note
  }
  function listen(s,button,valid){
    if(playing?.button===button)return stop('示范已停止')
    stop()
    const el=button.closest('[data-clip-index]'),detail=el.closest('details[data-line]')
    const x=report(s)?.list[Number(el.dataset.clipIndex)]
    if(!x||!valid(s)||document.hidden||detail&&!detail.open)return
    const name=file(s,x),clip=StartClips[name]
    if(clip?.text!==StartVoices.line(example(s,x)))return
    // A queued pause from the last speed must not cancel the new playback.
    const previous=el.querySelector('audio'),audio=previous.cloneNode(false),face=el.querySelector('.laomi')
    previous.replaceWith(audio)
    const p=playing={el,button,audio,face}
    const live=()=>playing===p&&valid(s)&&el.isConnected&&!document.hidden&&(!detail||detail.open)
    const bars=el.querySelectorAll('.st-sound i')
    function refresh(){
      if(playing!==p)return
      if(!live())return stop()
      const ratio=audio.duration>0?audio.currentTime/audio.duration:0
      bars.forEach((node,i)=>node.classList.toggle('on',i/bars.length<ratio))
    }
    function lips(){
      if(!live()||!face||stillVoice.matches||audio.paused)return
      const n=parseInt(clip.levels[Math.floor(audio.currentTime*25)]||'0',16)
      face.classList.add('speaking')
      face.style.setProperty('--opening',n/15)
      p.frame=requestAnimationFrame(lips)
    }
    const failed=()=>{if(playing===p)stop('示范暂时播不出来。可以重试，或看原句跟读。')}
    audio.onwaiting=()=>{
      if(playing!==p)return
      clearTimeout(p.timeout)
      p.timeout=setTimeout(failed,6000)
    }
    audio.onplaying=()=>{
      if(playing!==p)return
      if(!live())return stop()
      clearTimeout(p.timeout)
      cancelAnimationFrame(p.frame)
      el.querySelector('.st-radio-note').textContent=''
      lips()
    }
    audio.onpause=()=>{if(playing===p)stop(audio.ended?'听完了，自己说一遍吧。':'示范已暂停')}
    audio.onended=()=>{if(playing===p)stop('听完了，自己说一遍吧。')}
    audio.onerror=failed
    audio.ontimeupdate=refresh
    audio.src=name
    audio.playbackRate=Number(button.dataset.rate)
    button.setAttribute('aria-pressed','true')
    button.querySelector('span').textContent='停止'
    p.timeout=setTimeout(failed,6000)
    try{audio.play().catch(failed)}catch{failed()}
  }
  function bind(s){
    for(const detail of s.root.querySelectorAll('details[data-line]')){
      detail.addEventListener('toggle',()=>{
        if(!detail.open&&playing&&detail.contains(playing.el))stop()
      })
    }
  }
  function begin(s,r,only){
    const index=Number(only)
    const list=only===undefined?reviewList(r):[r.list[index]]
    if(!list.length||!list[0])return
    s.relay={list,at:0,help:new Set(),single:only!==undefined,returnIndex:index}
    return true
  }
  function heading(t){
    const label=kinds[RouteStart.category(t.list[t.at].pick)]
    const title=t.finished?'读给俊毅听，再听示范对照':'听一听，帮俊毅拼好这句'
    return `<div class="st-radio-head"><div><small>${t.finished?'跟读':'听后拼句'} · ${t.at+1} / ${t.list.length} · ${label}</small>
      <h3>${title}</h3></div><span aria-hidden="true">${artOf('俊毅')}</span></div>
      <div class="st-sailing" aria-hidden="true">${t.list.map((_,i)=>`<i class="${i<t.at||t.finished&&i===t.at?'past':i===t.at?'now':''}"></i>`).join('')}</div>`
  }
  function footer(buttons){
    return `<div class="st-reveal">${buttons}</div>
      <small class="st-radio-foot">不用麦克风。这轮只练表达，不改小测成绩和积分。</small>`
  }
  function draw(s,paint){
    const t=s.relay,x=t.list[t.at],f=example(s,x)
    const chunks=StartPhrases(s.path,x,s.run.form)
    t.parts=chunks
    t.done=0
    t.finished=false
    const order=shuffled(chunks.map((_,i)=>i))
    if(order.every((k,i)=>k===i))order.push(order.shift())
    paint(s,'relay',`${heading(t)}
      ${player(s,x)}
      <div class="st-puzzle">
        <p>${esc(f.cue)}</p>
        <div class="st-assembly" aria-label="拼出的句子" lang="${language(s)}"></div>
        <small class="st-clue" role="status">按示范的顺序选词组，也能直接看原句。</small>
        <div class="st-pieces" role="group" aria-label="可选词组" lang="${language(s)}">
        ${order.map(i=>act('piece',esc(chunks[i]),'',`data-piece="${i}"`)).join('')}</div>
      </div>
      ${footer(act('show','看原句','st-secondary')+act('back','返回'+(t.single?'解析':'结果'),'st-link'))}`)
    build(s)
  }
  function build(s){
    const t=s.relay
    const tray=s.root.querySelector('.st-assembly')
    tray.innerHTML=t.parts.map((part,i)=>i<t.done?`<span>${esc(part)}</span>`:`<i aria-hidden="true">${i+1}</i>`).join(' ')
    for(const button of s.root.querySelectorAll('[data-piece]'))button.disabled=Number(button.dataset.piece)<t.done
  }
  function reveal(s,paint){
    const t=s.relay,x=t.list[t.at],f=example(s,x)
    const [before,after]=f.prompt.split('___')
    const last=t.at===t.list.length-1
    t.finished=true
    const panel=`<div class="st-puzzle">
      <h4>${t.done===t.parts.length?'拼好了！':'示范原句'}</h4>
      <p class="st-example" lang="${language(s)}">${esc(before)}<mark>${esc(f.choices[0])}</mark>${esc(after)}</p>
      <p>${esc(f.cue)}</p>
      <div class="st-radio-why">${esc(f.why)}</div>
    </div>`
    const buttons=act('next',last?t.single?'回到这道题':'看看本轮小结':'说完了，下一句','st-primary')+
      act('again','盖住原句，再拼一次','st-secondary')+
      (t.single&&last?'':act('back','返回'+(t.single?'解析':'结果'),'st-link'))
    // Start a new reading turn, with the answer before the player even on narrow screens.
    paint(s,'relay',heading(t)+panel+player(s,x,true)+footer(buttons))
  }
  function piece(s,control,paint){
    const t=s.relay
    if(!t||t.finished||control.disabled)return
    const line=s.root.querySelector('.st-clue')
    if(Number(control.dataset.piece)!==t.done){
      t.help.add(t.at)
      line.textContent=`示范的顺序不同。再听听第 ${t.done+1} 个词组。`
      line.classList.add('try')
      return
    }
    t.done++
    if(t.done===t.parts.length)return reveal(s,paint)
    const keyboard=control===document.activeElement
    build(s)
    line.classList.remove('try')
    line.textContent=`接上了 ${t.done} / ${t.parts.length} 个词组。接下来呢？`
    if(keyboard)s.root.querySelector('[data-piece]:not(:disabled)')?.focus({preventScroll:true})
  }
  function finish(s,paint){
    const t=s.relay,n=t.list.length
    const again=t.list.filter((_,i)=>t.help.has(i))
    paint(s,'relay-end',`<div class="st-radio-head"><div><small>听后拼句 · 本轮小结</small>
      <h3>跟俊毅一起练了 ${n} 句</h3></div><span aria-hidden="true">${artOf('俊毅')}</span></div>
      <div class="st-window"><p>${again.length?`其中 ${again.length} 句看过原句或调整过顺序。盖住原句再试试吧。`:'每一句都按示范拼好了。试着换成自己的故事说给朋友听。'}</p>
      <small>只统计这轮练习，不计分，不留录音。</small></div>
      ${again.length?act('retry',`只练刚才需要帮助的 ${again.length} 句`,'st-primary'):''}
      ${act('back','返回小测结果','st-secondary')}`)
    t.retry=again
  }
  function action(s,type,control,helpers){
    const {paint,valid,back}=helpers
    if(type==='relay-listen')return listen(s,control,valid)
    if(type==='relay-begin'){
      if(begin(s,report(s),control.dataset.lineIndex))draw(s,paint)
      return
    }
    const t=s.relay
    if(!t)return
    if(type==='relay-back'||type==='relay-next'&&t.single)return back(t.single?t.returnIndex:null)
    if(type==='relay-retry'&&t.retry?.length){
      s.relay={list:t.retry,at:0,help:new Set(),single:false}
      return draw(s,paint)
    }
    if(s.root.dataset.screen!=='relay')return
    if(type==='relay-piece')return piece(s,control,paint)
    if(type==='relay-again')return draw(s,paint)
    if(type==='relay-show'){
      t.help.add(t.at)
      return reveal(s,paint)
    }
    if(type==='relay-next'&&t.finished){
      if(++t.at===t.list.length)return finish(s,paint)
      return draw(s,paint)
    }
  }
  return {entry,player,bind,stop,action}
})()
