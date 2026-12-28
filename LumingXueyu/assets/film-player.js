// Local study films. The movie, readable transcript and answer all use the same
// question and chapter index. Only the playback position lives on this device.
const FilmPlayer=(()=>{
  const states=new WeakMap()
  const titles=['讲规则','跟着读','自己选','看解析']
  const key=id=>storageKey()+'|video-position|'+id
  const stamp=id=>filmDetails[id].video.slice(0,16)
  const inCourse=id=>Object.hasOwn(filmDetails,id) && nowLang()==='en' && all.some(x=>x.id===id)
  const allowed=(v,s=states.get(v))=>s&&v.isConnected&&sessionCurrent()&&storageKey()===s.owner&&s.path===studyPath()&&inCourse(s.id)
  const format=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')
  function saved(id){
    try{
      const last=read(key(id))
      return last?.[0]===stamp(id)&&Number.isFinite(last[1])&&last[1]>=1&&last[1]<filmDetails[id].frames/12-.7 ?last[1]:0
    }catch{return 0}
  }
  function remember(v,force=false){
    const s=v&&states.get(v)
    if(!allowed(v,s)||!s.started||v.seeking)return
    const t=v.currentTime
    if(!Number.isFinite(t)||(!force&&Math.floor(t/3)===s.bucket))return
    s.bucket=Math.floor(t/3)
    const valid=!v.ended&&t>=1&&t<filmDetails[s.id].frames/12-.7
    keep(key(s.id),valid?[stamp(s.id),Math.floor(t*10)/10]:null)
  }
  function suspend(){
    for(const v of main.querySelectorAll('.lesson-movie video'))remember(v,true)
  }
  function view(id,title){
    if(!inCourse(id))return ''
    const resume=saved(id)
    return '<details class="card fold lesson-movie" data-lesson="'+id+'"><summary>看视频讲解'+icon('next')+'</summary><div>'+
      '<video playsinline preload="metadata" poster="island.svg" aria-label="'+esc(title)+'的讲解视频" src="'+id+'.mp4"></video>'+
      '<button type="button" class="film-cover" aria-label="从头播放讲解 · '+esc(title)+'">'+
        '<span class="film-host">梦颖老师</span><strong>'+esc(title)+'</strong>'+
        '<span class="film-start">▶ 播放 · '+format(filmDetails[id].frames/12)+'</span>'+artOf('梦颖')+'</button>'+
      '<span class="film-loading" role="status"></span>'+
      (resume?'<button type="button" class="film-resume soft" data-resume="'+resume+'">接着看 · '+format(resume)+'</button>':'')+
      '<div class="movie-nav film-jumps" role="group" aria-label="跳到视频章节">'+titles.map((label,i)=>
        '<button type="button" class="soft" data-step="'+i+'" aria-pressed="'+(i===0)+'">'+label+'</button>').join('')+'</div>'+
      '<button type="button" class="soft film-continue" hidden>继续播放</button>'+
      '<div class="movie-quiz" hidden></div>'+
      '<div class="film-tools"><button class="link film-speed" aria-pressed="false">慢速 0.8×</button>'+
      '<button class="link film-text" aria-expanded="true" aria-controls="film-notes">收起文字</button></div>'+
      '<div class="film-notes" id="film-notes"></div>'+
      '<button class="soft movie-extra" onclick="moviePractice(this,'+id+')">换个例子练一题</button>'+
      '<small>先听示范，再跟读。视频会在解析前停下。可以先作答，也可以直接看解析。看过答案的题今天只算练习。</small></div></details>'
  }
  function html(id,step,phase){
    const [pair,intro,hint,why]=FilmCues[id]
    const {v}=get(id)
    const [example,zh]=LensNotes[id].rows[1]
    const block=(name,line,note)=>'<b>'+name+'</b><p lang="en">'+esc(line)+'</p><p>'+esc(note)+'</p>'
    if(step===0)return block('梦颖老师 · 讲规则',pair,intro)
    if(step===1)return block(phase?'轮到你读了':'老米老师 · 听示范',example,zh)
    if(step===2)return block('帮俊毅选一选',v[4],hint)
    return block(phase?'梦颖老师 · 为什么':'老米老师 · 听答案',filmDetails[id].line,why)
  }
  const chapter=(id,time)=>lessonChapters[id].reduce((n,t,i)=>time+.001>=t?i:n,0)
  function render(v,s) {
    const root=s.root,id=s.id,t=v.currentTime||0
    const step=chapter(id,t)
    const phase=step===1?t>=filmDetails[id].repeat:step===3&&t>=filmDetails[id].why
    const token=step+'-'+phase
    if(token===s.shown)return
    s.shown=token
    root.querySelector('.film-notes').innerHTML=html(id,step,phase)
    for(const b of root.querySelectorAll('[data-step]'))b.setAttribute('aria-pressed',String(+b.dataset.step===step))
  }
  function peerPause(media) {
    for(const other of document.querySelectorAll('video,audio')){
      if(other===media || other.paused)continue
      if(media.closest('.lesson-movie,.film-reply')||other.closest('.lesson-movie,.film-reply'))other.pause()
    }
  }
  function question(v,show=true){
    const s=states.get(v)
    if(!s)return
    // Keep the native timeline off the answer choices on a small screen.
    s.root.querySelector('.film-cover').hidden=true
    v.controls=!show
    s.root.querySelector('.film-continue').hidden=!show
  }
  function bind(id){
    const root=main.querySelector('.lesson-movie'),v=root?.querySelector('video')
    if(!v||+root.dataset.lesson!==id||!inCourse(id))return
    const s={id,root,path:studyPath(),owner:storageKey(),started:false,bucket:-1}
    states.set(v,s)
    // A WebView may still show the previous chapter for a moment after seeking.
    // Keep the transport reachable and don't flash a message for fast seeks.
    const loading=root.querySelector('.film-loading')
    let pending=0
    function hideLoading(){
      clearTimeout(pending)
      pending=0
      if(loading.textContent)loading.textContent=''
    }
    function showLoading(){
      if(pending||!root.open||!allowed(v,s))return
      pending=setTimeout(()=>{
        pending=0
        if(!root.open||!allowed(v,s)||v.error||v.paused||(!v.seeking&&v.readyState>=3))return
        const step=chapter(id,v.currentTime)
        loading.textContent='正在打开「'+titles[step]+'」…'
      },420)
    }
    v.onwaiting=showLoading
    v.onplaying=v.oncanplay=hideLoading
    root.querySelector('.film-cover').onclick=()=>launch(0)
    root.querySelector('.film-continue').onclick=()=>{
      if(!root.open||!allowed(v,s))return
      question(v,false)
      const panel=root.querySelector('.movie-quiz')
      panel.hidden=true
      delete panel.dataset.extra
      panel.querySelectorAll('audio').forEach(x=>x.pause())
      v.play().catch(e=>{if(e.name!=='AbortError'&&allowed(v,s))notice('请点视频播放键继续')})
    }
    const update=()=>{
      if(!allowed(v,s)){v.pause();return}
      if(!root.open)return
      if(v.currentTime>0)s.started=true
      render(v,s)
      remember(v)
      moviePrompt(v,id)
    }
    v.ontimeupdate=update
    v.onseeked=()=>{if(v.readyState>=2)hideLoading();update()}
    v.onseeking=()=>{
      if(!allowed(v,s))return
      hideLoading()
      showLoading()
      root.querySelector('.film-resume')?.remove()
      question(v,false)
      const panel=root.querySelector('.movie-quiz')
      if(!panel.hidden){
        panel.querySelectorAll('audio').forEach(x=>x.pause())
        panel.hidden=true
        delete panel.dataset.extra
      }
      if(v.currentTime>=lessonChapters[id][3])update()
    }
    v.onpause=()=>{hideLoading();remember(v,true)}
    v.onended=()=>{hideLoading();remember(v,true);update()}
    v.onplay=()=>{
      if(!root.open||!allowed(v,s)){v.pause();return}
      s.started=true
      root.querySelector('.film-resume')?.remove()
      question(v,false)
      peerPause(v)
      update()
    }
    v.onerror=()=>{
      hideLoading()
      if(allowed(v,s))question(v,false)
      if(allowed(v,s))root.querySelector('small').textContent='视频暂时无法播放。仍可阅读讲解、听例句和练习。'
    }
    root.ontoggle=()=>{
      if(!root.open){
        hideLoading()
        remember(v,true)
        root.querySelectorAll('video,audio').forEach(x=>x.pause())
      }else if(allowed(v,s)){
        if(location.protocol==='file:')v.preload='auto'
        render(v,s)
      }
    }
    function launch(t){
      if(!root.open||!allowed(v,s))return
      hideLoading()
      root.querySelector('.film-resume')?.remove()
      const panel=root.querySelector('.movie-quiz')
      panel.querySelectorAll('audio').forEach(x=>x.pause())
      panel.hidden=true
      delete panel.dataset.extra
      panel.replaceChildren()
      question(v,false)
      v.dataset.answered=t>=lessonChapters[id][3]?'yes':''
      s.started=true
      v.currentTime=t
      render(v,s)
      showLoading()
      v.play().catch(e=>{if(e.name!=='AbortError'&&allowed(v,s))notice('请点视频播放键继续')})
    }
    for(const b of root.querySelectorAll('[data-step]'))b.onclick=()=>launch(lessonChapters[id][+b.dataset.step]+.04)
    const resume=root.querySelector('.film-resume')
    if(resume)resume.onclick=()=>launch(+resume.dataset.resume)
    const speed=root.querySelector('.film-speed')
    speed.onclick=()=>{
      if(!allowed(v,s))return
      const slow=Math.abs(v.playbackRate-.8)>.001
      v.playbackRate=slow ? .8 : 1
      speed.setAttribute('aria-pressed',String(slow))
      speed.textContent=slow?'恢复原速':'慢速 0.8×'
    }
    const toggle=root.querySelector('.film-text'),board=root.querySelector('.film-notes')
    toggle.onclick=()=>{
      board.hidden=!board.hidden
      toggle.setAttribute('aria-expanded',String(!board.hidden))
      toggle.textContent=board.hidden?'显示文字':'收起文字'
    }
    render(v,s)
  }
  function reply(item) {
    const id=item?.id
    if(!item||item.q!=='c0'||!inCourse(id)||filled(item.v)!==filmDetails[id].line)return ''
    return '<div class="film-reply" data-answer="'+id+'"><audio preload="none" src="reply-'+id+'.m4a"></audio>'+
      '<button type="button" class="soft" aria-pressed="false" onclick="FilmPlayer.speak(this,1)">听完整句</button>'+
      '<button type="button" class="link" aria-pressed="false" onclick="FilmPlayer.speak(this,0.78)">慢听</button></div>'
  }
  function reset(group) {
    for(const b of group.querySelectorAll('button')){
      b.setAttribute('aria-pressed','false')
      if(b.dataset.label)b.textContent=b.dataset.label
    }
  }
  async function speak(button,speed){
    const group=button.closest('.film-reply'),audio=group.querySelector('audio')
    if(!group.isConnected||!inCourse(+group.dataset.answer)||!sessionCurrent())return
    const stopping=button.getAttribute('aria-pressed')==='true'&&!audio.paused
    audio.pause()
    reset(group)
    if(stopping)return
    peerPause(audio)
    audio.currentTime=0
    audio.playbackRate=speed
    const owner=storageKey()
    audio.onended=audio.onpause=()=>{if(audio.paused)reset(group)}
    button.dataset.label=button.textContent
    button.textContent='暂停'
    button.setAttribute('aria-pressed','true')
    try{
      await audio.play()
      if(!group.isConnected||owner!==storageKey()||!sessionCurrent()||!inCourse(+group.dataset.answer))audio.pause()
    }catch(e){
      if(e.name!=='AbortError'&&group.isConnected){
        reset(group)
        notice('示范暂时无法播放，可以先看完整句子。')
      }
    }
  }
  document.addEventListener('play',e=>{
    if(e.target?.matches?.('audio,video')&&!e.target.paused)peerPause(e.target)
  },true)
  return {view,bind,suspend,allowed,reply,speak,question}
})()
