const TileDeck=(()=>{
  const pauseIcon='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 6V18M15 6V18" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>'
  // Waveform samples already ship with the local lesson. No web speech,
  // microphone or additional media requests.
  function clip(id){
    if(!Number.isInteger(id)||id<0||id>=1000)return ''
    if(hasVoice(id))return `a${u.age||0}_${id}.m4a`
    if(tongue(id)!=='es')return ''
    const text=example(id),recording=echoClip('es',text)
    return recording?.text===text&&recording?.levels?recording.file:''
  }
  function player(id) {
    const name=clip(id),levels=(voiceTracks[name]||EchoClips[name]).levels
    const wave=Array.from({length:38},(_,i)=>{
      const part=levels.slice(Math.floor(i*levels.length/38),Math.ceil((i+1)*levels.length/38))
      return `<i style="height:${4+Math.max(0,...Array.from(part,x=>parseInt(x,16)))*1.55}px"></i>`
    }).join('')
    return `<div class="td-player"><div class="mentor">
      ${miArt}<div><div class="td-caption">
          <small class="listen-state" role="status"></small><b>老米老师 · ${tongue(id)==='es'?'听西语':'听例句'}</b>
        </div>
        <div class="td-seek"><div aria-hidden="true">${wave}</div>
        <input type="range" aria-label="例句播放位置" min="0" max="1000" value="0" step="1" disabled>
        </div></div><button type="button" class="td-play" aria-label="播放例句">${icon('play')}</button></div>
      <audio preload="metadata" src="${esc(name)}" aria-label="例句音频"></audio>
      <div class="listen-tools">
        <button aria-pressed="false" onclick="slowAudio(this)">慢速 0.75×</button>
        <button onclick="restartAudio()">重听</button>
        <button aria-pressed="false" onclick="repeatAudio(this)">连听三遍</button>
      </div>
      <small class="td-err" role="status"></small>
    </div>`
  }
  function meaning(id) {
    if(lensMatches(id))return LensNotes[id].rows[u.age||0][1]
    return meaningOf(id)
  }
  const required=t=>t.graded&&!!IslandMastery.rest(u,t.id,today())?.build
  function view(t) {
    const zh=meaning(t.id)
    return `<div class="td-deck">
      ${t.voiced?player(t.id):'<p class="td-read">不看原句，试着按顺序拼出来。</p>'}
      ${zh?`<p class="td-zh">${esc(zh)}</p>`:''}
      <div class="td-board">
        <div class="td-label"><b>我的句子</b><span class="td-count"></span>
          <button class="link" data-td-undo>${icon('history')}撤回</button>
        </div>
        <div id="built" class="puzzle tray" role="group" aria-label="已拼的句子，点词可移回"></div>
        <div class="td-tools">
          <button data-td-hint class="link" onclick="tileHint()">${icon('star')}提示一下</button>
          <button data-td-reset class="link" onclick="clearTiles()">全部重拼</button>
        </div>
        <div class="puzzle" id="tiles" role="group" aria-label="待选单词"></div>
      </div>
      <div class="td-help">
        <div id="tileClue" role="status" aria-live="polite"></div>
        <button class="soft" data-td-repair hidden>从这里重拼</button>
      </div>
      <button class="primary" id="tileCheck" onclick="checkTiles()">检查句子</button>
      <small class="td-rule"></small>
    </div>`
  }
  function prepare(t){
    const root=t.root=dlg.querySelector('.td-deck')
    // Reflow only when the bank is resized, e.g. after rotating a phone.
    // The bank contains every word even after it is picked.
    const bank=root.querySelector('#tiles')
    if(typeof ResizeObserver!=='undefined'){
      const size=new ResizeObserver(()=>{
        if(!root.isConnected||tiles!==t||!dlg.open)return size.disconnect()
        sizeTray(t)
      })
      size.observe(bank)
    }
    root.querySelector('[data-td-undo]').onclick=()=>{
      if(!current(t)||!t.picked.length)return
      const last=t.picked.pop()
      showTiles()
      root.querySelector(`[data-td-word="${last}"]`)?.focus({preventScroll:true})
    }
    root.querySelector('[data-td-repair]').onclick=()=>{
      if(!current(t)||t.issue==null||tilePrefix()!==t.issue)return
      t.picked.length=t.issue
      showTiles()
      root.querySelector('#tiles button:enabled')?.focus({preventScroll:true})
    }
    const sound=root.querySelector('audio')
    if(!sound)return
    const range=root.querySelector('input'),button=root.querySelector('.td-play'),bars=root.querySelectorAll('.td-seek i')
    function update(){
      const duration=sound.duration
      if(!Number.isFinite(duration)||!duration)return
      range.disabled=false
      range.value=Math.round(1000*sound.currentTime/duration)
      range.setAttribute('aria-valuetext',`${sound.currentTime.toFixed(1)} 秒，共 ${duration.toFixed(1)} 秒`)
      bars.forEach((bar,i)=>bar.classList.toggle('td-played',i<bars.length*sound.currentTime/duration))
    }
    function state(){
      const playing=!sound.paused&&!sound.ended
      button.setAttribute('aria-label',playing?'暂停例句':'播放例句')
      button.innerHTML=playing?pauseIcon:icon('play')
      if(!playing&&!sound.ended&&
          (Number(sound.dataset.repeats)>0||root.querySelector('.listen-tools button:last-child').getAttribute('aria-pressed')==='true')){
        sound.dataset.repeats='0'
        reportRepeat(sound)
      }
      update()
    }
    const failed=()=>{
      if(root.isConnected)root.querySelector('.td-err').textContent='暂时听不到示范。可以重听，或看提示继续拼。'
    }
    range.oninput=()=>{
      if(current(t)&&Number.isFinite(sound.duration))sound.currentTime=sound.duration*range.valueAsNumber/1000
    }
    sound.ontimeupdate=sound.onloadedmetadata=sound.onseeked=update
    sound.onplay=sound.onpause=sound.onended=state
    sound.onplaying=()=>{root.querySelector('.td-err').textContent='';state()}
    sound.onerror=failed
    button.onclick=async()=>{
      if(!current(t))return
      if(!sound.paused)return sound.pause()
      try{
        if(sound.ended)sound.currentTime=0
        if(!Number(sound.dataset.repeats))reportRepeat(sound)
        await sound.play()
      }catch(e){if(e.name!=='AbortError')failed()}
    }
    state()
  }
  function current(t){
    return t===tiles&&!t.complete&&t.root?.isConnected&&dlg.open&&!SetPractice.changed()&&LessonResume.allow(t.journey)
  }
  // Reserve enough rows for the sentence without putting the solution in
  // hidden DOM. Word widths come from the actual bank, including accents,
  // punctuation and the user's font settings. Keep very long builds scrollable.
  function sizeTray(t){
    const tray=t.root.querySelector('#built'),bank=t.root.querySelector('#tiles')
    if(!tray?.clientWidth||!bank?.children.length)return
    const css=getComputedStyle(tray)
    const width=tray.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)
    const overhead=tray.offsetHeight-tray.clientHeight+parseFloat(css.paddingTop)+parseFloat(css.paddingBottom)
    const colGap=parseFloat(css.columnGap),gap=parseFloat(css.rowGap)
    const sizes=[]
    for(const b of bank.children)sizes[+b.dataset.tdWord]=b.getBoundingClientRect()
    let line=0,h=0
    const rows=[]
    for(const box of sizes){
      if(line&&line+colGap+box.width>width){
        rows.push(h);line=h=0
      }
      line+=(line?colGap:0)+box.width
      h=Math.max(box.height,h)
    }
    rows.push(h)
    let total=overhead
    for(const [index,row] of rows.entries()){
      const next=total+row+(index?gap:0)
      if(index>=2&&next>window.innerHeight*.34)break
      total=next
    }
    tray.style.height=Math.ceil(total)+'px'
    const issue=tray.querySelector('.td-fix')
    if(issue)reveal(tray,issue)
    else tray.scrollTop=tray.scrollHeight
  }
  function reveal(tray,word){
    const box=word.getBoundingClientRect(),rect=tray.getBoundingClientRect()
    if(box.top<rect.top+6||box.bottom>rect.bottom-6)tray.scrollTop+=box.top-rect.top-9
  }
  function rule(t){
    if(!t.graded)return '这次只练听写，不计入过关。'
    const ledger=u.review?.[t.id]?.days?.[today()]
    if(ledger?.w)return '今天答错过，这次只做练习。明天可以重新过关。'
    if(required(t))return '这次过关需要独立拼对。用了提示或检查时顺序不对，明天还可以再试。'
    if(IslandMastery.fold(u,t.id).last===today())return '今天已经过关。这次拼句只做巩固，可以用提示。'
    if(!IslandMastery.rest(u,t.id,today()))return '今天的拼句改为练习，明天可以再试。'
    return '先拼完整，再检查词序。'
  }
  function render(t,restored=false){
    const {root,words,order,picked,id}=t,count=picked.length,lang=tongue(id)
    const total=words.length
    t.issue=null
    const bank=root.querySelector('#tiles'),tray=root.querySelector('#built')
    const active=document.activeElement,fromBank=bank.contains(active)
    const old=Number(active?.dataset?.tdWord),oldAt=order.indexOf(old)
    root.querySelector('.td-count').textContent=`${count} / ${total} 个词`
    root.querySelector('[data-td-reset]').disabled=root.querySelector('[data-td-undo]').disabled=!count
    root.querySelector('[data-td-repair]').hidden=true
    root.querySelector('.td-help').classList.remove('td-retry')
    root.querySelector('.td-rule').textContent=rule(t)
    const word=(i,n,placed)=>{
      const word=esc(words[i]),taken=!placed&&picked.includes(i)
      const label=placed?'第 '+(n+1)+' 个词，移回 '+word:taken?'已选 '+word:'选择 '+word
      return `<button type="button" lang="${lang}" data-td-word="${i}" aria-label="${label}" ${taken?'disabled':''} onclick="pickTile(${i})">${word}</button>`
    }
    tray.innerHTML=picked.map((i,n)=>word(i,n,true)).join('')
    tray.classList.toggle('td-empty',!count)
    bank.innerHTML=order.map((i,n)=>word(i,n,false)).join('')
    if(!tray.style.height)sizeTray(t)
    else tray.scrollTop=tray.scrollHeight
    const needed=total-count
    const clue=root.querySelector('#tileClue')
    if(restored&&u.review?.[id]?.days?.[today()]?.b===0)
      clue.textContent='上次用过提示或词序不对，可以接着拼。'
    else if(!needed)clue.textContent='词都放好了，检查一下顺序吧。'
    else if(count)clue.textContent=`还差 ${needed} 个词。点上面的词可以移回。`
    else clue.textContent='检查前可以随时撤回、调整顺序。'
    if(oldAt>=0){
      const next=fromBank?[...order.slice(oldAt+1),...order.slice(0,oldAt)].find(i=>!picked.includes(i)):old
      const focus=next==null?root.querySelector('#tileCheck'):bank.querySelector(`[data-td-word="${next}"]`)
      if(focus)focus.focus({preventScroll:true})
    }
  }
  function showIssue(t,n,hint){
    const {root,picked,words}=t
    const hasWrong=n<picked.length,clue=root.querySelector('#tileClue')
    if(n===words.length){clue.textContent='已经拼好了，点「检查句子」吧。';return}
    t.issue=n
    const part=DayPhrases.read(t.id)
    let until=0
    const at=part?.find(p=>(until+=p.text.split(/\s+/).length)>n)
    const intro=hasWrong?`第 ${n+1} 个词的位置再想想。`:''
    const help=hint?`第 ${n+1} 个词用 ${words[n]}`+(at?`，这一组表示“${at.gloss}”`:'')+'。':
      (at?`${at.prompt}？`:(t.voiced?'可以慢速重听。':'回想原句的顺序。'))
    clue.textContent=(hasWrong?intro:'')+help
    const retry=root.querySelector('[data-td-repair]')
    retry.hidden=!hasWrong
    if(hasWrong)retry.textContent=n?`保留前 ${n} 个词，重拼后面`:'从第一个词重拼'
    root.querySelector('.td-help').classList.add('td-retry')
    root.querySelectorAll('#built button').forEach((el,i)=>{
      if(i<n)el.classList.add('td-fit')
      if(i===n){
        el.classList.add('td-fix')
        el.setAttribute('aria-invalid','true')
        reveal(root.querySelector('#built'),el)
      }
    })
    root.querySelector('.td-rule').textContent=rule(t)
    root.querySelector('.td-help').scrollIntoView({block:'nearest'})
  }
  return {view,prepare,current,render,showIssue,clip,pauseIcon}
})()
