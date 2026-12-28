// One station using the learner's actual cards and branch logic. No persistence.
;(()=>{
  const root=document.getElementById('voy-body')
  const select=document.getElementById('voy-path')
  const title=document.getElementById('voy-title')
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
  let path,group,form,picks,choice,rehearsal,playing
  const panel=document.getElementById('start-check')
  stopStationAudio=(text='')=>{
    const prior=playing
    if(!prior)return
    playing=null
    clearTimeout(prior.timer)
    prior.audio.onerror=prior.audio.onended=null
    prior.audio.pause()
    prior.audio.removeAttribute('src')
    prior.audio.load()
    prior.button.setAttribute('aria-pressed','false')
    prior.button.textContent=prior.label
    const note=root.querySelector('.voy-audio-note')
    if(note)note.textContent=text
  }
  panel.addEventListener('toggle',()=>{if(!panel.open)stopStationAudio()})
  function hear(button){
    if(playing?.button===button)return stopStationAudio()
    stopAll()
    if(!rehearsal||!panel.open||document.hidden)return
    const audio=new Audio('../assets/'+StartVoices.file(path,0,rehearsal.x.branch,form))
    const state=playing={button,audio,label:button.textContent}
    const error=()=>{if(playing===state)stopStationAudio('暂时无法播放，可以看原句继续。')}
    audio.playbackRate=Number(button.dataset.speed)
    audio.onerror=error
    audio.onended=()=>{if(playing===state)stopStationAudio('听完了，自己说一遍吧。')}
    button.setAttribute('aria-pressed','true')
    button.textContent='停止'
    root.querySelector('.voy-audio-note').textContent=''
    state.timer=setTimeout(error,16000)
    audio.play().catch(error)
  }
  function puzzle(x){
    stopStationAudio()
    const f=group.cards[x.branch].forms[form],parts=StartPhrases(path,x,form)
    const order=parts.map((_,i)=>i)
    for(let i=order.length-1;i>0;i--){
      const k=Math.floor(Math.random()*(i+1))
      ;[order[i],order[k]]=[order[k],order[i]]
    }
    if(order.every((n,i)=>i===n))order.reverse()
    rehearsal={x,parts,f,done:0}
    const lang=path==='spanish'?'es':'en'
    root.innerHTML=`<h4 tabindex="-1">听后拼句 · 第 ${x.index+1} 题</h4>
      <p>${esc(f.cue)}</p>
      <div class="voy-audio"><button data-voy="listen" data-speed="1" aria-pressed="false">▶ 原速</button>
      <button data-voy="listen" data-speed="0.78" aria-pressed="false">▶ 慢速</button></div>
      <small class="voy-audio-note" role="status"></small>
      <div class="voy-line" lang="${lang}" aria-label="拼出的句子">…</div>
      <small id="voy-clue" role="status">请按示范顺序点词组。练习不需要麦克风。</small>
      <div class="voy-pieces" lang="${lang}">${order.map(n=>`<button data-voy="piece" data-piece="${n}">${esc(parts[n])}</button>`).join('')}</div>
      <button data-voy="show">看原句</button><button data-voy="back">返回解析</button>`
    root.querySelector('h4').focus()
  }
  function reveal(){
    const {f,parts,done}=rehearsal
    const line=root.querySelector('.voy-line')
    line.textContent=StartVoices.line(f)
    root.querySelector('#voy-clue').textContent=(done===parts.length?'拼好了！':'再跟读一次。')+f.why
    root.querySelector('.voy-pieces').remove()
    const retry=root.querySelector('[data-voy=show]')
    retry.dataset.voy='retry'
    retry.textContent='盖住，再试一次'
    line.tabIndex=-1
    line.focus()
  }
  function piece(button){
    const s=rehearsal,n=Number(button.dataset.piece),status=root.querySelector('#voy-clue')
    if(n!==s.done){status.textContent='顺序不同。再听听第 '+(s.done+1)+' 个词组。';return}
    button.disabled=true
    s.done++
    if(s.done===s.parts.length)return reveal()
    root.querySelector('.voy-line').textContent=s.parts.slice(0,s.done).join(' ')+' …'
    status.textContent='接上了 '+s.done+' / '+s.parts.length+' 个词组。'
    root.querySelector('[data-voy=piece]:enabled').focus({preventScroll:true})
  }
  for(const p of RouteStart.paths)select.add(new Option(RouteStart.label[p]+(p==='spanish'?'':'英语'),p))
  function reset(next=false){
    path=select.value
    const course=StartCards[path]
    title.textContent=course.title
    group=course.groups[0];picks='';form=next?1-form:0
    paint(next)
  }
  function paint(focus){
    stopStationAudio()
    rehearsal=null
    const test=RouteStart.replay(path,picks)
    const lang=path==='spanish'?'es':'en'
    if(test.stations.length){
      const rows=test.stations[0]
      const todo=rows.find(x=>!RouteStart.yes(x.pick))
      root.innerHTML=`<h4 tabindex="-1">${todo?'先练习'+group.cards[todo.branch].goal:'第一站的两句都很稳'}</h4>
        <small>${rows.length} 题中，有把握答对 ${rows.filter(x=>RouteStart.yes(x.pick)).length} 题</small>
        ${rows.map(x=>{
          const f=group.cards[x.branch].forms[form]
          const [a,b]=f.prompt.split('___')
          const answer=RouteStart.chosen(x.pick)
          return `<div class="voy-reason"><small>${answer===null?'跳过了':'选了 '+esc(f.choices[answer])+(RouteStart.unsure(x.pick)?' · 没把握':'')}</small>
          <b lang="${lang}">${esc(a)}<mark>${esc(f.choices[0])}</mark>${esc(b)}</b><p>${esc(f.why)}</p>
          <button data-voy="rehearse" data-line="${x.index}">盖住原句，听后拼句</button></div>`
        }).join('')}
        <button data-voy="again">换一套，再试一站</button>`
    }else{
      const x=test.next
      const f=group.cards[x.branch].forms[form]
      const ordered=[[1,0,2],[2,1,0],[0,2,1]][(select.selectedIndex+x.branch+form)%3]
      choice=null
      root.innerHTML=`<small>${esc(group.name)} · 第 ${x.index+1} 题</small><h4 tabindex="-1">${esc(f.cue)}</h4>
        <p class="voy-line" lang="${lang}">${esc(f.prompt)}</p>
        <div class="voy-answers" role="group" aria-label="选词">${ordered.map(i=>
        `<button lang="${lang}" aria-pressed="false" data-voy="pick" data-index="${i}">${esc(f.choices[i])}</button>`).join('')}</div>
        <label class="voy-guess"><input type="checkbox" id="voy-guess"> 我没把握</label>
        <div class="voy-next"><button data-voy="go" disabled>确认并继续</button><button data-voy="skip">还没学过，跳过</button></div>`
    }
    if(focus)root.querySelector('h4').focus()
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button[data-voy]')
    if(!b||b.disabled||!root.contains(b))return
    const action=b.dataset.voy
    if(action==='rehearse')return puzzle(RouteStart.replay(path,picks).list[Number(b.dataset.line)])
    if(action==='back'){
      const index=rehearsal.x.index
      paint(false)
      return root.querySelector('[data-line="'+index+'"]').focus()
    }
    if(action==='listen')return hear(b)
    if(action==='piece')return piece(b)
    if(action==='show')return reveal()
    if(action==='retry')return puzzle(rehearsal.x)
    if(action==='again')return reset(true)
    if(action==='pick'){
      choice=Number(b.dataset.index)
      for(const el of root.querySelectorAll('[data-voy=pick]'))el.setAttribute('aria-pressed',String(el===b))
      root.querySelector('[data-voy=go]').disabled=false
      return
    }
    if(action!=='skip'&&choice===null)return
    picks+=RouteStart.encode(action==='skip'?null:choice,document.getElementById('voy-guess').checked)
    paint(true)
  })
  select.addEventListener('change',()=>reset(false))
  reset(false)
})()
