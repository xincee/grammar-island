// Separate the authored dialogue from live model chat. The only persisted state is BayProgress.
function bayLevel(){return ['primary','middle','senior','adult'].indexOf(studyPath())}
function bayLink(){
  const level=bayLevel()
  if(level<0)return ''
  const {completed,open,todo}=BayProgress.report(u.bay,level)
  const subtitle=open!=null?'继续 · '+BayLines.route(open).name:
    todo.length?'有 '+todo.length+' 句等你独立再说一次':completed?'已完成 '+completed+' / 8 条路线':'听一句，回一句，选出自己的故事'
  return '<button class="bay-link" onclick="bayMenu()"><span class="bay-symbol">'+bayWave()+'</span><span><b>海湾会话馆</b><small>'+esc(subtitle)+'</small></span>'+icon('next')+'</button>'
}
function bayWave(){
  return '<svg viewBox="0 0 44 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"><path d="M5 18v6m7-14v19m7-24v30m7-23v16m7-19v22m7-15v8"/></svg>'
}
function bayMenu(){
  const level=bayLevel()
  if(level<0)return go(0)
  const {completed,open,todo}=BayProgress.report(u.bay,level)
  const label=BayLines.levels[level]
  const spots=BayLines.list.slice(level*4,level*4+4).map((scene,n)=>{
    const i=level*4+n, r=BayLines.route(2*i)
    const score=scene.paths.filter((_,k)=>u.bay?.[2*i+k]?.step===3).length
    return '<button class="bay-spot" onclick="bayChoice('+i+')">'+
      '<span class="bay-vista">'+HarborArt.banner(n)+artOf(r.host)+'</span>'+
      '<span class="bay-spot-label"><small>'+r.host+'老师 · '+score+'/2</small><b>'+scene.title+'</b><span>'+scene.skill+'</span></span></button>'
  }).join('')
  showPage(pageTop('英语 · '+label+'路线',completed+' / 8 条完成')+
    '<div class="bay-intro"><h1>海湾会话馆</h1><p>选一个去处，听老师提问。每个场景有两个走向，每条路线说三句。</p></div>'+
    (open!=null?btn('继续「'+BayLines.route(open).name+'」 · 第 '+(u.bay[open].step+1)+' 句','bayStart('+open+')','primary bay-continue'):'')+
    (todo.length?btn('独立再练 · '+todo.length+' 句','bayRedo()','soft bay-revisit'):'')+
    '<div class="bay-spots">'+spots+'</div>'+
    '<p class="bay-fine">英文示范由本机语音合成，离线也能听。组句练习只核对示范句，其他说法也可能正确。跟读录音可选，录音前需要登录。</p>',
    ()=>go(page))
}
function bayRedo(){
  const next=BayProgress.report(u.bay,bayLevel()).todo[0]
  if(next)bayTurn(next.id,next.turn,'review')
  else bayMenu()
}
function bayChoice(i){
  if((i>>2)!==bayLevel()||!BayLines.list[i])return bayMenu()
  const scene=BayLines.list[i], r=BayLines.route(i*2)
  const options=scene.paths.map((item,k)=>{
    const id=2*i+k, current=u.bay?.[id]?.step||0
    const note=current===3?'听完整对话':current?'继续第 '+(current+1)+' 句':'开始对话'
    return '<button class="bay-branch" onclick="bayStart('+id+')"><b>'+item.name+'</b><small>'+note+'</small>'+icon('next')+'</button>'
  }).join('')
  showPage(pageTop('海湾会话馆',r.host+'老师')+
    '<h1>'+scene.title+'</h1>'+baySpeech(r,0,true)+
    '<h2>你想怎么回答？</h2>'+options, bayMenu)
  bayPlayer(r,0)
}
function bayStart(id){
  const n=u.bay?.[id]?.step||0
  if(n>=3)return bayStory(id)
  bayTurn(id,n,'learn')
}
function baySpeech(r,k,show=false){
  const line=r.lines[k], host=k%2?'老米':r.host
  return '<div class="bay-speech"><div class="bay-face">'+artOf(host)+'<small>'+host+'老师</small></div>'+
    '<div class="bay-bubble"><p class="bay-en" lang="en"'+(show?'':' hidden')+'>'+esc(line.en)+'</p>'+
    '<p class="bay-zh"'+(show?'':' hidden')+'>'+esc(line.zh)+'</p>'+
    '<div class="bay-controls"><button class="bay-hear">'+icon('play')+'听原速</button><button class="bay-slow">慢速</button>'+
    (show?'':'<button class="bay-captions" aria-expanded="false">字幕</button>')+
    '</div><audio hidden preload="metadata" src="'+line.src+'"></audio><small role="status" class="bay-msg"></small></div></div>'
}
function bayPlayer(r,k){
  const panel=main.querySelector('.bay-speech'), sound=panel.querySelector('audio'), actor=panel.querySelector('.art')
  const hear=panel.querySelector('.bay-hear'), slow=panel.querySelector('.bay-slow'), caption=panel.querySelector('.bay-captions')
  const msg=panel.querySelector('.bay-msg')
  let frame
  function stop(){
    cancelAnimationFrame(frame)
    actor.classList.remove('bay-talking')
    actor.style.removeProperty('--opening')
    hear.innerHTML=icon('play')+'听原速'
    slow.textContent='慢速'
  }
  function animate(){
    if(!panel.isConnected || sound.paused || document.hidden || stillVoice.matches)return stop()
    const value=BayAudio[r.lines[k].src].levels[Math.floor(sound.currentTime*25)]||'0'
    actor.style.setProperty('--opening',parseInt(value,16)/15)
    frame=requestAnimationFrame(animate)
  }
  function reveal(on){
    for(const el of panel.querySelectorAll('.bay-en,.bay-zh'))el.hidden=!on
    if(caption){
      caption.textContent=on?'收起':'字幕'
      caption.setAttribute('aria-expanded',String(on))
    }
  }
  if(caption)caption.onclick=()=>reveal(caption.getAttribute('aria-expanded')!=='true')
  function failed(){
    stop()
    reveal(true)
    msg.textContent='这段语音暂时无法播放。可以先读字幕。'
  }
  function play(rate){
    if(!sound.paused && sound.playbackRate===rate){sound.pause();return}
    msg.textContent=''
    if(sound.ended || rate!==sound.playbackRate)sound.currentTime=0
    sound.playbackRate=rate
    sound.play().catch(e=>{if(e.name!=='AbortError')failed()})
  }
  sound.onplaying=()=>{
    if(!panel.isConnected || document.hidden || dlg.open)return sound.pause()
    stop()
    if(sound.playbackRate===1)hear.textContent='暂停'
    else slow.textContent='暂停'
    if(!stillVoice.matches){actor.classList.add('bay-talking');animate()}
  }
  sound.onerror=failed
  sound.onpause=sound.onended=stop
  hear.onclick=()=>play(1)
  slow.onclick=()=>play(.75)
  return {play,reveal}
}
function bayTurn(id,n,mode){
  if((id>>3)!==bayLevel() || !Number.isInteger(n) || n<0 || n>=3)return bayMenu()
  const r=BayLines.route(id), idx=2*n+1, answer=r.lines[idx], owner=storageKey()
  const tiles=shuffled([...answer.chunks,answer.extra])
  const review=mode==='review'
  let used=[], typed=false, helped=false, submitted=false
  const exit=()=>review?bayMenu():mode==='replay'?bayStory(id):bayChoice(id>>1)
  showPage(pageTop(r.title,(review?'独立再练':mode==='replay'?'重温':'第 '+(n+1)+' / 3 句'))+
    '<div class="bay-route"><h1>'+r.name+'</h1><div aria-hidden="true">'+[0,1,2].map(i=>'<i class="'+(i<=n?'lit':'')+'"></i>').join('')+'</div></div>'+
    baySpeech(r,idx-1,bayLevel()===0)+
    '<div class="bay-compose"><div class="row"><b>轮到你了</b><button class="link bay-switch">自己打字</button></div>'+
    '<p>'+esc(answer.zh)+'</p><div class="bay-tray" aria-label="已选词块" aria-live="polite"></div>'+
    '<div class="bay-tiles">'+tiles.map(t=>btn(esc(t),'','bay-tile')).join('')+'</div>'+
    '<form class="bay-form"><input type="text" lang="en" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="英文回应" maxlength="180" hidden>'+
    '<div class="bay-note" role="status"></div><button class="primary bay-submit">确认回应</button></form>'+
    '<div class="bay-assist"><button class="link bay-undo">撤回一块</button><button class="link bay-hint">给我提示</button></div></div>'+
    '<small class="bay-fine">按示范句练习。点击已选词块可移除，也可以切换到打字。只记录进度，不保存输入。</small>',exit)
  const player=bayPlayer(r,idx-1)
  if(!u.mute)player.play(1)
  else player.reveal(true)
  const input=$('.bay-form input'), tray=$('.bay-tray'), pool=$('.bay-tiles'), note=$('.bay-note')
  const buttons=[...pool.querySelectorAll('button')], undo=$('.bay-undo'), help=$('.bay-hint'), toggle=$('.bay-switch')
  function persist(action){
    if(owner!==storageKey() || !sessionCurrent() || !input.isConnected)return false
    if(mode==='replay' || (review && action!=='clear'))return true
    const state=BayProgress.mark(u.bay,id,n,action)
    ;(u.bay??={})[id]=state
    if(!helped && (action==='clear' || (action==='pass' && !(state.help & (1<<n)))))markDay('talk')
    save()
    return true
  }
  function draw(){
    tray.replaceChildren()
    if(!used.length)tray.textContent='点选下方词块，拼出回应'
    used.forEach((tile,j)=>{
      const el=document.createElement('button')
      el.textContent=tiles[tile]
      el.setAttribute('aria-label','移除 '+tiles[tile])
      el.onclick=()=>{used.splice(j,1);draw();buttons[tile].focus()}
      tray.appendChild(el)
    })
    buttons.forEach((el,i)=>{el.disabled=used.includes(i)})
    note.textContent=''
    undo.disabled=!used.length
  }
  draw()
  buttons.forEach((el,i)=>el.onclick=()=>{if(!used.includes(i)){used.push(i);draw()}})
  undo.onclick=()=>{used.pop();draw()}
  toggle.onclick=()=>{
    typed=!typed
    pool.hidden=tray.hidden=undo.hidden=typed
    input.hidden=!typed
    toggle.textContent=typed?'换回词块':'自己打字'
    note.textContent=''
    if(typed)input.focus()
  }
  let hints=0
  help.onclick=()=>{
    if(!persist('hint'))return
    helped=true
    note.textContent=hints++?answer.en:answer.tip
    help.textContent=hints===1?'看示范句':'再看示范'
  }
  $('.bay-form').onsubmit=event=>{
    event.preventDefault()
    if(submitted)return
    const draft=typed?input.value:used.map(i=>tiles[i]).join(' ')
    if(!/[a-z]/i.test(draft)){note.textContent=typed?'先输入一句英语。':'先选择词块。';return}
    if(!typedSame(answer.en,draft)){
      helped=true
      if(!persist('hint'))return
      const repair=wordRepair({q:'',accept:[answer.en]},draft)
      note.textContent=(repair?'和示范句比一比。'+repair+' ':'')+answer.tip
      help.textContent='看示范句'
      hints=1
      note.scrollIntoView({block:'nearest'})
      return
    }
    if(!persist(review&&!helped?'clear':'pass'))return
    submitted=true
    bayFeedback(id,n,mode,helped)
  }
}
function bayFeedback(id,n,mode,helped){
  const r=BayLines.route(id), k=2*n+1, review=mode==='review'
  const next=review ? (helped?'独立再试一次':'返回会话馆') : n===2?'听故事结尾':'继续对话'
  const note=review?(helped?'这次用了提示，再独立试一次就能移出重练清单。':'这句已经能独立完成了。'):
    (mode==='learn' && u.bay?.[id]?.help&(1<<n))?'这一句已加入重练清单，完成路线后再来试试。':'回应和示范句一致。'
  showPage(pageTop(r.title,review?'独立再练':'第 '+(n+1)+' / 3 句')+
    '<h1>说给'+r.host+'老师听</h1>'+baySpeech(r,k,true)+
    '<div class="bay-tip"><b>'+note+'</b><p>'+esc(r.lines[k].tip)+'</p></div>'+
    btn('跟读这句话 · 对照听','','soft bay-shadow')+
    btn(next,'','primary bay-next')+
    btn('返回会话馆','bayMenu()','link'),bayMenu)
  const player=bayPlayer(r,k)
  if(!u.mute)player.play(1)
  $('.bay-shadow').onclick=()=>bayShadow(r.lines[k])
  $('.bay-next').onclick=()=>{
    if(review)return helped?bayTurn(id,n,'review'):bayMenu()
    if(n===2)return bayStory(id,true)
    bayTurn(id,n+1,mode)
  }
}
function bayShadow(line){
  shadowStudio(line.src,line.en,BayAudio[line.src].levels,btn('回到对话','closeBox()','link'))
}
function bayStory(id,ending=false){
  if((id>>3)!==bayLevel() || u.bay?.[id]?.step!==3)return bayMenu()
  const r=BayLines.route(id), todo=BayProgress.waiting(u.bay[id])
  const script=r.lines.map((line,k)=>
    '<div class="bay-line '+(k%2?'my-line':'')+'"><button class="bay-read" aria-label="听第 '+(k+1)+' 句">'+icon('play')+'</button>'+
      '<div><small>'+(k%2?'我':r.host+'老师')+'</small><b lang="en">'+esc(line.en)+'</b><span>'+esc(line.zh)+'</span></div></div>').join('')
  showPage(pageTop(r.title,'对话完成')+
    '<h1>'+r.name+'</h1><div class="bay-listen"><div class="bay-controls">'+
    btn(icon('play')+'听完整对话','','soft bay-all')+btn('我来接话','','soft bay-gap')+'</div>'+
    '<small role="status" id="bay-live">接话模式会留出时间让你自己说，不录音。</small>'+
    '<audio hidden preload="none"></audio></div><div class="bay-script">'+script+'</div>'+
    (todo.length?btn('独立再练 · '+todo.length+' 句',"bayTurn("+id+","+todo[0]+",'review')",'primary'):'')+
    btn('试试另一条路线 · '+BayLines.route(id^1).name,'bayStart('+(id^1)+')','soft')+
    btn('从头重温',"bayTurn("+id+",0,'replay')",'soft')+
    btn('回到会话馆','bayMenu()','link'),()=>bayChoice(id>>1))
  const player=$('.bay-listen audio'), allBtn=$('.bay-all'), gapBtn=$('.bay-gap'), live=$('#bay-live')
  const lines=Array.from(main.querySelectorAll('.bay-line'))
  let mode=null, timerId, index=0, playId=0
  function reset(text){
    playId++
    clearTimeout(timerId)
    player.onended=null
    player.onerror=null
    player.pause()
    mode=null
    lines.forEach(el=>el.classList.remove('current'))
    allBtn.innerHTML=icon('play')+'听完整对话'
    gapBtn.textContent='我来接话'
    live.textContent=text
  }
  const active=()=>player.isConnected&&!document.hidden&&!dlg.open
  function play(k,kind){
    reset('')
    if(!active())return
    if(k>=r.lines.length)return reset('整段对话已结束。')
    mode=kind
    index=k
    const ticket=playId, line=r.lines[k], gap=kind==='gap' && k%2===1
    lines[k].classList.add('current')
    if(kind==='gap')gapBtn.textContent='停止接话'
    if(kind==='all')allBtn.textContent='停止播放'
    lines[k].scrollIntoView({block:'nearest'})
    live.textContent=gap?'轮到你了，读出高亮的句子。':(k%2?'老米示范':r.host+'老师')+' · 第 '+(k+1)+' / 7 句'
    const advance=()=>{
      if(ticket!==playId || !active())return
      if(kind==='single')return reset('点任意播放键，重听那一句。')
      play(k+1,kind)
    }
    if(gap){
      timerId=setTimeout(advance,Math.max(2800,Math.round(BayAudio[line.src].levels.length*60)+600))
      return
    }
    player.src=line.src
    player.onended=advance
    player.onerror=()=>{if(ticket===playId)reset('播放中断，点句子旁的播放键重试。')}
    player.play().catch(()=>{if(ticket===playId)reset('请点播放键重试。')})
  }
  const toggle=(k,kind)=>kind===mode && (kind!=='single'||k===index)?reset('已停止播放。'):play(k,kind)
  allBtn.onclick=()=>toggle(0,'all')
  gapBtn.onclick=()=>toggle(0,'gap')
  lines.forEach((el,k)=>el.querySelector('button').onclick=()=>toggle(k,'single'))
  player.addEventListener('bay-stop',()=>reset('播放已停止。'))
  if(ending && !u.mute)play(6,'single')
}
function stopBayStory(){
  document.querySelector('.bay-listen audio')?.dispatchEvent(new Event('bay-stop'))
}
