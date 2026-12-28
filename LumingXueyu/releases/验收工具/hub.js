'use strict'
const el=id=>document.getElementById(id)
const letters=['A','B']
const buttons=letters.map((_,i)=>el('clip'+i))
const picks=letters.map((_,i)=>el('pick'+i))
const msg=el('message')
let index=0,player=null,active=-1,timer=null,slow=false
let heard,shown,answered
let stopStationAudio=()=>{}
function wave(levels){
  const s=document.createElementNS('http://www.w3.org/2000/svg','path')
  const values=levels.match(/.{1,2}/g)
  s.setAttribute('stroke','currentColor')
  s.setAttribute('stroke-width','3')
  s.setAttribute('stroke-linecap','round')
  s.setAttribute('d',values.map((v,i)=>{
    const h=0.5+13*parseInt(v,16)/255
    return 'M'+(4+116*i/(values.length-1))+' '+(16-h)+'v'+(h*2)
  }).join(' '))
  return s
}
function renderClips(){
  buttons.forEach((btn,i)=>{
    const playing=active===i
    btn.classList.toggle('done',heard[i])
    btn.setAttribute('aria-pressed',String(playing))
    btn.setAttribute('aria-label',(playing?'停止播放 ':'播放 ')+letters[i]+(heard[i]?'，已听完':''))
    btn.querySelector('span').textContent=playing?'停止':heard[i]?'重听':'播放'
    picks[i].disabled=answered||!(heard.every(Boolean)||shown)
  })
}
function prompt(){
  if(answered)return
  msg.textContent=shown?'对照两句话，选出符合情境的一句。':
    heard.every(Boolean)?'两句都听过了。哪一句符合情境？':
    heard.some(Boolean)?'再听完 '+letters[heard.indexOf(false)]+'，就可以选择了。':'先听完 A 和 B，再选一句。'
}
function stop(){
  stopStationAudio()
  const old=player
  player=null
  active=-1
  clearInterval(timer)
  if(old){
    old.onended=old.onerror=null
    old.pause()
    old.removeAttribute('src')
    old.load()
  }
  renderClips()
}
function play(i){
  silenceFilm()
  const before=active
  stop()
  prompt()
  if(before===i)return
  active=i
  const audio=player=new Audio(rounds[index].sounds[i].file)
  audio.playbackRate=slow ? 0.75 : 1
  renderClips()
  const failed=()=>{
    if(player!==audio)return
    stop()
    if(!answered) msg.textContent='暂时没听到声音？请点「看原文」继续，或再试一次。'
    else el('playback-note').textContent='暂时无法播放，可以对照原文查看。'
  }
  el('playback-note').textContent=''
  audio.onended=()=>{
    if(player!==audio)return
    heard[i]=true
    stop()
    prompt()
  }
  audio.onerror=failed
  let at=performance.now(),last=0
  timer=setInterval(()=>{
    if(player!==audio)return
    if(audio.currentTime>last+.02){last=audio.currentTime;at=performance.now()}
    else if(performance.now()-at>=5000) failed()
  },400)
  audio.play().catch(failed)
}
function showLines(){
  shown=true
  for (const i of [0,1]){
    const line=el('sentence'+i)
    line.lang=rounds[index].lang
    line.textContent=rounds[index].sounds[i].text
    line.hidden=false
  }
  el('reveal').hidden=true
  renderClips()
}
function pick(i){
  if(answered||picks[i].disabled)return
  stop()
  const round=rounds[index]
  answered=true
  const correct=round.sounds.findIndex(s=>s.text===round.answer)
  const assisted=shown
  showLines()
  picks[correct].classList.add('correct')
  picks[correct].textContent='✓ '+letters[correct]
  if(i!==correct){
    picks[i].classList.add('wrong')
    picks[i].textContent='你选了 '+letters[i]
  }
  const result=document.createElement('strong')
  result.textContent=(correct===i?(assisted?'看懂了！':'听对了！'):'再听听区别。')+'正确答案是 '+letters[correct]+'。'
  msg.replaceChildren(result,document.createTextNode(round.why))
  el('next').hidden=false
  el('next').textContent=index===rounds.length-1?'再试一次':'下一题  →'
  el('next').focus({preventScroll:true})
}
function showQuestion(){
  heard=[false,false]
  shown=answered=false
  stop()
  const round=rounds[index]
  el('topic').textContent=(index+1)+' / '+rounds.length+' · '+round.language+' · '+round.title
  el('quiz-heading').textContent=['哪一句说的是现在？','哪一句说的是习惯？','该坐在哪个位置？'][index]
  el('prompt').textContent=round.prompt
  el('playback-note').textContent=''
  el('next').hidden=true
  el('reveal').hidden=false
  buttons.forEach((button,i)=>{
    button.querySelector('svg').replaceChildren(wave(round.sounds[i].levels))
    const line=el('sentence'+i)
    line.hidden=true
    line.textContent=''
    picks[i].textContent='选 '+letters[i]
    picks[i].className='pick'
  })
  prompt()
}
buttons.forEach((button,i)=>{
  button.onclick=()=>play(i)
  picks[i].onclick=()=>pick(i)
})
el('reveal').onclick=()=>{showLines();prompt();picks[0].focus({preventScroll:true})}
el('rate').onclick=()=>{
  slow=!slow
  el('rate').setAttribute('aria-pressed',String(slow))
  if(player) player.playbackRate=slow ? 0.75 : 1
}
el('next').onclick=()=>{
  index=(index+1)%rounds.length
  showQuestion()
  el('quiz-heading').focus({preventScroll:true})
  el('listen').scrollIntoView({block:'nearest'})
}
function stopAll(){stop();silenceFilm()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAll()})
window.addEventListener('pagehide',stopAll)
document.addEventListener('keydown',e=>{if(e.key==='Escape')stopAll()})
document.addEventListener('click',e=>{if(e.target.closest('a'))stopAll()})
showQuestion()
function select(n,moveFocus){
  const selected=guide[n]
  const tabs=[...el('tabs').children]
  tabs.forEach((tab,i)=>{
    tab.setAttribute('aria-selected',String(i===n))
    tab.tabIndex=i===n?0:-1
  })
  el('panel').setAttribute('aria-labelledby',tabs[n].id)
  el('tip').textContent=selected.body
  el('title').textContent=selected.title
  el('route').textContent=selected.route
  el('shot').src=el('zoom').href=selected.file
  el('shot').alt=selected.alt
  el('shot').parentElement.scrollTop=0
  if(moveFocus)tabs[n].focus({preventScroll:true})
}
guide.forEach((g,i)=>{
  const tab=document.createElement('button')
  tab.setAttribute('role','tab')
  tab.setAttribute('aria-controls','panel')
  tab.id='scene'+i
  tab.textContent=g.label
  tab.onclick=()=>select(i,false)
  tab.onkeydown=e=>{
    const keys={ArrowRight:(i+1)%guide.length,ArrowLeft:(i+guide.length-1)%guide.length,Home:0,End:guide.length-1}
    if(Object.hasOwn(keys,e.key)){e.preventDefault();select(keys[e.key],true)}
  }
  el('tabs').append(tab)
})
select(0,false)

function silenceFilm(){
  for(const id of ['sample-movie','film-voice'])el(id).pause()
}
function initSample({steps,notes,options,answer,why}){
  const movie=el('sample-movie'),voice=el('film-voice'),panel=el('short-lesson')
  const choices=el('film-options'),reply=el('film-feedback'),repeat=el('film-replay')
  const jumps=[...el('film-jump').children],rate=el('film-slow')
  let step=-1,settled=false,pausedForTurn=false
  function controls(ask=false){
    movie.controls=!ask
    el('sample-start').hidden=true
    el('sample-continue').hidden=!ask
  }
  function setRate(){
    const slow=rate.getAttribute('aria-pressed')==='true'
    movie.playbackRate=voice.playbackRate=slow ? .8 : 1
    rate.textContent=slow?'恢复原速':'慢放 0.8×'
  }
  function error(e){
    if(e?.name!=='AbortError')el('film-error').textContent='暂时无法播放。可以选上方章节，读原文并练习。'
  }
  function show(n){
    if(step===n)return
    step=n
    pausedForTurn=settled=false
    jumps.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===n)))
    el('sample-line').textContent=notes[n][0]
    el('sample-hint').textContent=notes[n][1]
    choices.hidden=n!==2
    repeat.hidden=n!==3
    reply.textContent=''
    for(const btn of choices.children){btn.disabled=false;btn.classList.remove('yes')}
  }
  function sync(){
    const t=movie.currentTime
    show(steps.reduce((k,x,i)=>t>=x?i:k,0))
    if(step===2&&!settled&&!pausedForTurn&&t>=steps[3]-2.5&&!movie.seeking){
      pausedForTurn=true
      movie.pause()
      controls(true)
    }
  }
  for(const word of options){
    const b=document.createElement('button')
    b.type='button'
    b.lang='en'
    b.textContent=word
    b.onclick=()=>{
      if(step!==2||settled)return
      movie.pause()
      controls(true)
      b.disabled=true
      if(word!==answer){
        reply.textContent=word==='Us'?'在 They help us. 里，是别人帮我们。这里是谁在学习？':'Our 后面通常还要接名词，比如 our class。再想想谁在学习。'
        return
      }
      settled=true
      for(const c of choices.children)c.disabled=true
      b.classList.add('yes')
      reply.textContent='答对了！'+why
      el('sample-line').textContent=notes[3][0]
      el('sample-hint').textContent=''
      repeat.hidden=false
      repeat.focus({preventScroll:true})
    }
    choices.append(b)
  }
  jumps.forEach((btn,i)=>btn.onclick=()=>{
    stop()
    silenceFilm()
    el('film-error').textContent=''
    step=-1
    controls()
    show(i)
    try{
      movie.currentTime=steps[i]+.04
      setRate()
      movie.play().catch(error)
    }catch(e){error(e)}
  })
  movie.ontimeupdate=movie.onseeked=sync
  el('sample-start').onclick=()=>jumps[0].click()
  el('sample-continue').onclick=()=>{
    controls()
    movie.play().catch(error)
  }
  movie.onplay=()=>{stop();voice.pause();controls();if(!panel.open)movie.pause()}
  movie.onerror=()=>error()
  voice.onplay=()=>{stop();movie.pause();if(!panel.open)voice.pause()}
  voice.onpause=voice.onended=()=>{if(voice.paused)repeat.textContent='听完整句'}
  repeat.onclick=async()=>{
    if(!voice.paused){voice.pause();return}
    stop()
    movie.pause()
    el('film-error').textContent=''
    voice.currentTime=0
    setRate()
    try{await voice.play();if(!voice.paused)repeat.textContent='暂停示范'}catch(e){error(e)}
  }
  rate.onclick=()=>{
    rate.setAttribute('aria-pressed',String(rate.getAttribute('aria-pressed')!=='true'))
    setRate()
  }
  panel.ontoggle=()=>{if(!panel.open)silenceFilm()}
  show(0)
}
initSample(filmSample)
for(const key of ['billing','safety','teaching','quiet','start']){
  const section=el(key+'-check')
  const showGuide=()=>{
    section.open=true
    section.querySelector('summary').focus({preventScroll:true})
    section.scrollIntoView({block:'start'})
  }
  el('try-'+key).addEventListener('click',event=>{event.preventDefault();showGuide()})
  if(location.hash==='#'+section.id)showGuide()
}

function setupCoverage(list){
  const select=el('area'), toggle=el('evidence-toggle')
  for(const [i,item] of list.entries())select.add(new Option(item.title,String(i)))
  const reveal=open=>{
    el('evidence').hidden=!open
    toggle.setAttribute('aria-expanded',String(open))
    toggle.textContent=open?'收起对应记录':'查看对应记录'
  }
  function project(){
    const index=select.selectedIndex
    const item=list[index]
    el('area-title').textContent=(index+1)+' / '+list.length+'　'+item.title
    el('area-try').textContent=item.tryIt
    el('area-proof').textContent=item.passed
    el('area-todo').textContent=item.pending
    el('area-next').textContent=index===list.length-1?'回到首项':'下一项 →'
    el('evidence-items').replaceChildren(...item.records.map(([n,text])=>{
      const li=document.createElement('li')
      li.textContent='#'+n+'　'+text
      return li
    }))
  }
  select.onchange=project
  el('area-next').onclick=()=>{
    select.selectedIndex=(select.selectedIndex+1)%list.length
    project()
  }
  toggle.onclick=()=>reveal(el('evidence').hidden)
  project()
}
setupCoverage(coverageData)
