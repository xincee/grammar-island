// One real, locally rendered audio clip per displayed sentence. Update only the
// current sentence, keeping the user's focus and the rest of the page intact.
let activeReader=null
const readerMinutes=secs=>Math.floor(secs/60)+':'+String(Math.floor(secs%60)).padStart(2,'0')
const readerTracks=new Map()
function readerBook(x){
  if(!x||x.path!==studyPath())return null
  if(readerTracks.has(x.id))return readerTracks.get(x.id)
  const raw=x.read.text.flat()
  const lines=ReadLines.items(x).map(([text,zh],i)=>{
    const file=ReadLines.file(x.id,i),data=ReaderClips[file]
    if(data?.text!==text||!data.levels)return null
    return {file,text,zh,raw:raw[i][0],seconds:data.levels.length/25,levels:data.levels}
  })
  if(lines.some(o=>!o))return null
  const book={x,lines,lang:unitTongue(x),total:lines.reduce((n,t)=>n+t.seconds,0)}
  readerTracks.set(x.id,book)
  return book
}
function readerPrefs(){
  const key=storageKey()+'|listen-'+studyPath()
  let pref
  try{pref=read(key)}catch{}
  return {key,speed:[.75,1,1.15].includes(pref?.speed)?pref.speed:1,
    mode:['hear','original','both'].includes(pref?.mode)?pref.mode:'original',
    kind:['all','line','loop'].includes(pref?.kind)?pref.kind:'all',
    id:typeof pref?.id==='string'?pref.id:null}
}
function saveReadPrefs(r){
  if(!readerCurrent(r))return
  const {speed,mode,kind,key}=r.prefs
  keep(key,{id:r.x.id,speed,mode,kind})
}
const readerHeadphones=()=>'<svg viewBox="0 0 32 32" aria-hidden="true" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.7" fill="none"><path d="M4 20V16a12 12 0 0 1 24 0v4M7 16h3v11H7q-4 0-4-4v-3q0-4 4-4Zm18 0h-3v11h3q4 0 4-4v-3q0-4-4-4Z"/></svg>'
const readerPlayIcon=on=>'<svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor">'+
  (on?'<rect x="7" y="5" width="6" height="22" rx="2"/><rect x="19" y="5" width="6" height="22" rx="2"/>':'<path d="M8 4q0-2 2-1l19 12q2 1 0 2L10 29q-2 1-2-1Z"/>')+'</svg>'
const readerStar=on=>'<svg viewBox="0 0 32 32" aria-hidden="true" fill="'+(on?'currentColor':'none')+'" stroke="currentColor" stroke-linejoin="round" stroke-width="2.6"><path d="M7 5q0-2 2-2h14q2 0 2 2v24l-9-6-9 6Z"/></svg>'
const readerStepIcon=reverse=>'<svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><path transform="'+(reverse?'translate(32,0) scale(-1,1)':'')+'" d="M6 5 22 16 6 27ZM22 5h4v22h-4Z"/></svg>'
function readerList(){
  return unitList().map(readerBook).filter(Boolean)
}
function readerLink(place){
  if(staffAccount()&&place==='home')return ''
  const books=readerList()
  if(!books.length)return ''
  const ids=books.map(({x})=>x.id)
  const stats=books.map(({x})=>ReadProgress.totals(u.reader,x))
  const heard=stats.reduce((v,x)=>v+x.heard,0),stars=stats.reduce((v,x)=>v+x.stars,0)
  const id=readerPrefs().id
  const active=books.find(({x})=>x.id===id&&!ReadProgress.totals(u.reader,x).complete)||
    books.find(({x},i)=>stats[i].heard&&!stats[i].complete)
  if(place==='stats'&&!heard&&!stars)return ''
  if(place==='home'&&nowLang()==='en'&&!active&&!heard)return ''
  let note=stats.filter(x=>x.complete).length+' / '+ids.length+' 篇听完 · '+stars+' 句收藏'
  if(!heard&&!stars)note=unitPaths[studyPath()]+'路线 · '+ids.length+' 篇短文，听读、跟读、听写'
  if(place==='home'&&active&&heard)note='接着听《'+active.x.read.title+'》'
  const jump=place==='home'&&active&&heard?"readerOpen('"+active.x.id+"',null,()=>go(page))":'readerShelf()'
  return '<button class="read-link" onclick="'+jump+'"><span>'+readerHeadphones()+'</span><span><b>海岛听读馆</b><small>'+esc(note)+'</small></span>'+icon('next')+'</button>'
}
function readerEntry(x){
  const book=readerBook(x)
  if(!book)return ''
  const progress=ReadProgress.totals(u.reader,x)
  return '<button type="button" class="read-link in-paper" data-f="reader" onclick="readerOpen(\''+x.id+'\',null,()=>unitOpen(\''+x.id+'\',\'read\'))"><span>'+readerHeadphones()+'</span><span><b>'+
    (progress.complete?'再听这篇短文':progress.heard?'接着听短文':'先听这篇短文')+'</b><small>'+
    readerMinutes(book.total)+' · '+progress.n+' 句 · 可逐句慢听</small></span>'+icon('next')+'</button>'
}
function readerShelf(tab='all'){
  const books=readerList()
  if(!books.length)return go(page)
  const starred=tab==='stars'
  const counts=books.map(({x})=>ReadProgress.totals(u.reader,x))
  const allStars=counts.reduce((v,x)=>v+x.stars,0),finished=counts.filter(x=>x.complete).length
  const card=(book,index)=>{
    const {x,lines,total}=book,c=counts[index]
    if(starred)return lines.map((line,i)=>ReadProgress.row(u.reader,x.id)[1]&(1<<i)?
       '<button class="read-picked" data-story="'+x.id+'" data-at="'+i+'"><span><small>'+esc(x.read.title)+' · 第 '+(i+1)+' 句</small><b lang="'+book.lang+'">'+esc(line.text)+'</b></span>'+readerPlayIcon(false)+'</button>':'').join('')
    if(tab==='open'&&(c.complete||!c.heard))return ''
    return '<button class="read-volume" data-story="'+x.id+'"><span class="read-cover" style="background:'+unitTint(x)+'">'+unitPic(x)+'</span>'+
      '<span><small>第 '+(index+1)+' 单元 · '+readerMinutes(total)+'</small><b>'+esc(x.read.title)+'</b>'+
      '<small>'+(c.complete?'已听完':c.heard?'听完 '+c.heard+' / '+c.n+' 句':c.n+' 句')+(c.solo?' · 听写 '+c.solo+' 句':'')+'</small>'+
      '<span class="read-meter"><i style="width:'+100*c.heard/c.n+'%"></i></span></span>'+icon('next')+'</button>'
  }
  const items=books.map(card).join('')
  showPage(pageTop('海岛听读馆',unitPaths[studyPath()]+'路线')+
    '<div class="read-library"><div class="read-shelf-intro"><div><small>丹妮老师 · 离线听读</small><h1>把故事听懂</h1>'+
    '<p>已听完 '+finished+' / '+books.length+' 篇</p></div>'+artOf('丹妮')+'</div>'+
    '<div class="read-tabs" role="group" aria-label="按进度查看">'+
    [['all','全部'],['open','继续听'],['stars','收藏 '+allStars]].map(([value,label])=>
      '<button data-shelf="'+value+'" aria-pressed="'+(value===tab)+'">'+label+'</button>').join('')+'</div>'+
    '<div class="read-volumes">'+(items||'<p class="card">'+(starred?'喜欢哪一句，就在听的时候点一下书签。':'听到一半的短文会留在这里。')+'</p>')+
    '</div><small>示范由本机模型合成，可离线播放。听完不代替短文理解题。</small></div>',()=>go(page))
  $('.read-library').onclick=e=>{
    const el=e.target.closest('button')
    if(el?.dataset.shelf)return readerShelf(el.dataset.shelf)
    if(el?.dataset.story)return readerOpen(el.dataset.story,el.dataset.at===undefined?null:Number(el.dataset.at),()=>readerShelf(tab))
  }
}
function readerCurrent(r){
  return !!r&&r===activeReader&&r.root.isConnected&&r.owner===storageKey()&&r.session===sessionKey&&sessionCurrent()&&r.x.path===studyPath()
}
function stopReader(release=false){
  const r=activeReader
  if(!r)return
  r.attempt++
  r.running=false
  if(r.clip)r.clip.pause()
  if(release){
    activeReader=null
    if(r.clip){r.clip.removeAttribute('src');r.clip.load()}
  }else if(readerCurrent(r))readerState(r)
}
function readerOpen(id,at=null,back=()=>readerShelf()){
  const x=unitById[id],book=x&&readerBook(x)
  if(!book)return notice('当前学习路线里没有这篇听读。')
  const i=at===null?ReadProgress.next(u.reader,id):at
  if(!Number.isInteger(i)||!book.lines[i])return
  const prefs=readerPrefs()
  const control=(action,label,svg)=>'<button type="button" data-read="'+action+'" aria-label="'+label+'">'+svg+'</button>'
  const pick=(name,label,options,value)=>'<label><span>'+label+'</span><select aria-label="'+label+'" data-read-pick="'+name+'">'+
    options.map(([v,title])=>'<option value="'+v+'"'+(v===value?' selected':'')+'>'+title+'</option>').join('')+'</select></label>'
  showPage(pageTop('海岛听读馆',unitPaths[x.path]+' · 第 '+unitNo(x)+' 单元')+
    '<div class="reader"><div class="read-stage"><div class="read-title"><div><small>丹妮老师 · '+readerMinutes(book.total)+'</small><h1>'+
    esc(x.read.title)+'</h1></div><div class="read-album" style="background:'+unitTint(x)+'">'+unitPic(x)+'</div></div>'+
    '<div class="read-options">'+pick('speed','语速',[[.75,'0.75×'],[1,'1.0×'],[1.15,'1.15×']],prefs.speed)+
    pick('kind','播放方式',[['all','整篇连播'],['line','播完暂停'],['loop','单句循环']],prefs.kind)+'</div>'+
    '<div class="read-current"><div class="read-counter"><span></span>'+control('star','收藏这句',readerStar(false))+'</div>'+
    '<div class="read-caption"></div><div class="read-timeline" aria-hidden="true"></div>'+
    '<div class="read-buttons">'+control('prev','上一句',readerStepIcon(true))+control('play','播放',readerPlayIcon(false))+
    control('next','下一句',readerStepIcon(false))+'</div><div class="read-status" role="status"></div></div>'+
    '<div class="read-tabs" role="group" aria-label="字幕显示">'+
    [['hear','只听声音'],['original','原文'],['both','双语']].map(([value,label])=>'<button data-text="'+value+'" aria-pressed="'+(prefs.mode===value)+'">'+label+'</button>').join('')+'</div></div>'+
    '<div class="read-train"><button data-read="spell">'+artOf('章意')+'<span>听写单词</span></button><button data-read="shadow">'+artOf('老米')+'<span>跟读这句</span></button></div>'+
    '<div class="wd-reader"></div><div class="read-finish"></div><div class="read-index-head"><h2>分句听</h2><span></span></div><div class="read-index"></div>'+
    '<button class="go read-paper" data-read="paper">读短文，做理解题</button>'+
    '<button class="link" data-read="books">查看全部听读</button><small class="read-description">朗读由本机模型合成。完整听完一句才会记录，听写只记不看提示一次写对的句子。</small></div>',back)
  const r=activeReader={...book,root:$('.reader'),i,owner:storageKey(),session:sessionKey,prefs,attempt:0,running:false,clip:null}
  r.root.onclick=e=>{
    const b=e.target.closest('button')
    if(!b||!readerCurrent(r))return
    if(b.dataset.text){
      r.prefs.mode=b.dataset.text
      r.root.querySelectorAll('[data-text]').forEach(a=>a.setAttribute('aria-pressed',String(a===b)))
      saveReadPrefs(r);readerCaption(r);readerIndex(r);return
    }
    if(b.dataset.row!==undefined){
      readerLine(r,Number(b.dataset.row),true)
      const top=r.root.querySelector('.read-current')
      if(top.getBoundingClientRect().top<0)top.scrollIntoView({block:'start'})
      return
    }
    switch(b.dataset.read){
      case 'play':return r.running?stopReader():readerPlay(r)
      case 'prev':return readerLine(r,r.i-1,r.running)
      case 'next':return readerLine(r,r.i+1,r.running)
      case 'star':return readerRecord(r,1)
      case 'spell':return readerSpell(r)
      case 'shadow':return readerShadow(r)
      case 'again':return readerLine(r,0,true)
      case 'gap':return readerLine(r,ReadProgress.next(u.reader,id),true)
      case 'paper':return unitOpen(id,'read')
      case 'books':return readerShelf()
    }
  }
  r.root.onchange=e=>{
    if(!readerCurrent(r))return
    const {readPick:key}=e.target.dataset
    if(key==='speed'){
      r.prefs.speed=Number(e.target.value)
      if(r.clip)r.clip.playbackRate=r.prefs.speed
    }else if(key==='kind')r.prefs.kind=e.target.value
    else return
    saveReadPrefs(r)
  }
  readerLine(r,i,false)
}
function readerCaption(r){
  const {root,prefs,i,lines,lang}=r,line=lines[i]
  const counter=root.querySelector('.read-counter span')
  counter.textContent='第 '+(i+1)+' / '+lines.length+' 句'
  root.querySelector('.wd-reader').innerHTML=prefs.mode==='hear'?'':WordDesk.related(r.x,line.file)
  root.querySelector('.read-caption').innerHTML=prefs.mode==='hear'?
    '<div class="read-blind">'+readerHeadphones()+'<p>先听一听，再打开原文。</p></div>':
    '<p lang="'+lang+'">'+esc(line.raw).replace(/\*([^*]+)\*/g,'<b>$1</b>')+'</p>'+
    (prefs.mode==='both'?'<p class="read-zh">'+esc(line.zh)+'</p>':'')
}
function readerIndex(r){
  const {root,prefs,lines,lang}=r
  root.querySelector('.read-index').innerHTML=lines.map((line,i)=>
    '<button data-row="'+i+'"><span>'+String(i+1).padStart(2,'0')+'</span><span>'+
    (prefs.mode==='hear'?readerMinutes(line.seconds):'<span lang="'+lang+'">'+esc(line.text)+'</span>')+
    (prefs.mode==='both'?'<small>'+esc(line.zh)+'</small>':'')+'</span><span class="read-marks"></span></button>').join('')
  readerMarks(r)
}
function readerMarks(r){
  const {root,lines,x,i}=r,[heard,stars,solo]=ReadProgress.row(u.reader,x.id)
  const star=root.querySelector('[data-read=star]'),marked=!!(stars&(1<<i))
  star.setAttribute('aria-pressed',String(marked))
  star.setAttribute('aria-label',marked?'取消收藏这句':'收藏这句')
  star.innerHTML=readerStar(marked)
  root.querySelector('[data-read=spell] span:last-child').textContent=solo&(1<<i)?'再听写一次':'听写单词'
  root.querySelector('.read-index-head span').textContent='听完 '+ReadProgress.count(heard)+' / '+lines.length+' · 听写 '+ReadProgress.count(solo)
  root.querySelectorAll('[data-row]').forEach((el,n)=>{
    const on=1<<n
    el.setAttribute('aria-current',n===i?'true':'false')
    const status=el.querySelector('.read-marks')
    status.innerHTML=(stars&on?readerStar(true):'')+(heard&on?icon('check'):'')
    const label=[stars&on?'已收藏':'',heard&on?'已听完':'',solo&on?'听写正确':''].filter(Boolean)
    status.setAttribute('aria-label',label.join('，'))
  })
}
function readerState(r){
  const b=r.root.querySelector('[data-read=play]')
  b.innerHTML=readerPlayIcon(r.running)
  b.setAttribute('aria-label',r.running?'暂停':r.clip?.ended?'重播这句':'播放')
  b.setAttribute('aria-pressed',String(r.running))
  r.root.classList.toggle('playing',r.running)
  r.root.querySelector('[data-read=prev]').disabled=r.i===0
  r.root.querySelector('[data-read=next]').disabled=r.i===r.lines.length-1
}
function readerRecord(r,field){
  if(!readerCurrent(r))return
  const current=ReadProgress.row(u.reader,r.x.id)
  const updated=ReadProgress.mark(u.reader,r.x.id,r.i,field)
  const independent=field===2 && !!(updated[r.x.id][2]&(1<<r.i))
  if(updated[r.x.id][field]===current[field] && !(independent&&!IslandTrail.includes(u.trail,today(),'listen')))return
  if(independent)markDay('listen')
  u.reader=updated
  saveReadPrefs(r)
  readerMarks(r)
  save().catch(()=>{if(readerCurrent(r))notice('听读记录未能保存，请检查设备空间和同步状态。')})
}
function readerReachedEnd(clip){
  if(!clip.ended||!Number.isFinite(clip.duration)||clip.duration<=0)return false
  let duration=0
  for(let i=0;i<clip.played.length;i++)duration+=clip.played.end(i)-clip.played.start(i)
  return duration>=clip.duration*.88
}
function readerLine(r,i,play){
  if(!readerCurrent(r)||!Number.isInteger(i)||!r.lines[i])return
  r.attempt++
  const old=r.clip
  if(old){old.pause();old.remove()}
  r.running=false
  r.i=i
  const line=r.lines[i],clip=document.createElement('audio')
  r.clip=clip
  clip.hidden=true
  clip.preload='metadata'
  clip.defaultPlaybackRate=r.prefs.speed
  clip.src=line.file
  r.root.append(clip)
  const timeline=r.root.querySelector('.read-timeline'),status=r.root.querySelector('.read-status')
  r.root.querySelector('.read-finish').innerHTML=''
  status.textContent=''
  readerCaption(r)
  if(!r.root.querySelector('[data-row]'))readerIndex(r)
  else readerMarks(r)
  readerState(r)
  timeline.innerHTML=waveBars(line.levels)+'<i></i>'
  timeline.style.setProperty('--elapsed','0%')
  const live=()=>readerCurrent(r)&&r.clip===clip
  clip.ontimeupdate=()=>{
    if(live()&&clip.duration>0)timeline.style.setProperty('--elapsed',Math.min(100,100*clip.currentTime/clip.duration)+'%')
  }
  clip.onpause=()=>{
    if(live()&&!clip.ended&&clip.paused){r.running=false;readerState(r)}
  }
  clip.onerror=()=>{
    if(!live())return
    r.running=false;readerState(r)
    status.textContent='这一句暂时无法播放，点播放再试一次。'
  }
  clip.onended=()=>{
    if(!live()||!r.running||document.hidden||dlg.open||!clip.ended)return
    r.running=false
    if(readerReachedEnd(clip))readerRecord(r,0)
    if(!live())return
    if(r.prefs.kind==='loop')return readerPlay(r)
    if(r.prefs.kind==='all'&&i<r.lines.length-1)return readerLine(r,i+1,true)
    readerState(r)
    if(i<r.lines.length-1){status.textContent='这一句已播完，点下一句继续。';return}
    const progress=ReadProgress.totals(u.reader,r.x)
    status.textContent=progress.complete?'整篇听完了！':'播到最后一句了。'
    r.root.querySelector('.read-finish').innerHTML=
      (progress.complete?'<p>试试下面三道题，看看故事听懂了多少。</p><button class="go" data-read="paper">做短文理解题</button>':
        '<p>还有 '+(progress.n-progress.heard)+' 句没听完。</p><button class="soft" data-read="gap">接着听未完成的句子</button>')+
      '<button class="link" data-read="again">从头再听</button>'
  }
  if(play)readerPlay(r)
}
async function readerPlay(r){
  if(!readerCurrent(r)||document.hidden||dlg.open||!r.clip)return
  const clip=r.clip,ticket=++r.attempt
  const status=r.root.querySelector('.read-status')
  status.textContent=''
  r.root.querySelector('.read-finish').innerHTML=''
  if(clip.error)clip.load()
  if(clip.ended)clip.currentTime=0
  clip.playbackRate=r.prefs.speed
  r.running=true
  readerState(r)
  saveReadPrefs(r)
  try{
    await clip.play()
    if(!readerCurrent(r)||r.clip!==clip||document.hidden||dlg.open||!r.running)clip.pause()
  }catch{
    if(!readerCurrent(r)||r.attempt!==ticket||clip!==r.clip)return
    r.running=false;readerState(r)
    status.textContent='点播放继续听这一句。'
  }
}
function readerShadow(r){
  if(!readerCurrent(r))return
  const line=r.lines[r.i]
  shadowStudio(line.file,line.text,line.levels,btn('回到听读','closeBox()','link'),r.lang)
}
function readerSpell(r){
  if(!readerCurrent(r))return
  const line=r.lines[r.i],q=ReadQuiz.item(line.raw),at=r.i,spanish=r.lang==='es'
  box('听一句，补一个词',
    '<div class="read-dict"><small>章意老师 · 第 '+(at+1)+' 句</small>'+
    '<p class="read-cloze" lang="'+r.lang+'">'+esc(q.prompt).replaceAll('___','<b>_____</b>')+'</p>'+
    '<div class="read-train"><button data-repeat="1">听原速</button><button data-repeat="0.75">听慢速</button></div>'+
    '<audio hidden preload="metadata" src="'+line.file+'"></audio>'+
    (q.prompt.split('___').length>2?'<small>几处横线是同一个单词，写一次就够了。</small>':'')+
    '<form><label>听到的单词<input lang="'+r.lang+'" spellcheck="false" autocapitalize="none" autocomplete="off" autocorrect="off" maxlength="60"></label>'+
    (spanish?spanishKeys():'')+
    '<div class="read-train"><button class="primary" type="submit">核对</button><button type="button" data-hint>给个提示</button></div></form>'+
    '<div class="read-answer" role="status"></div><button type="button" data-leave class="link">回到听读</button></div>')
  const root=$('.read-dict'),clip=root.querySelector('audio'),field=root.querySelector('input')
  const form=root.querySelector('form'),out=root.querySelector('.read-answer')
  let heard=false,used=false,closed=false
  const current=()=>readerCurrent(r)&&root.isConnected&&dlg.open&&r.i===at&&!closed
  const show=txt=>{out.textContent=txt}
  const replay=async speed=>{
    if(!current()||document.hidden)return
    if(!clip.paused&&clip.playbackRate===speed)return clip.pause()
    if(speed!==clip.playbackRate||clip.ended)clip.currentTime=0
    clip.playbackRate=speed
    try{await clip.play();if(!current()||document.hidden)clip.pause()}
    catch{if(current()&&!document.hidden)show('请点一下听原速或听慢速。')}
  }
  const paint=()=>root.querySelectorAll('[data-repeat]').forEach(button=>{
    const active=+button.dataset.repeat===clip.playbackRate&&!clip.paused
    button.setAttribute('aria-pressed',String(active))
    button.textContent=(active?'暂停':'听')+(button.dataset.repeat==='1'?'原速':'慢速')
  })
  clip.onratechange=clip.onplay=clip.onpause=paint
  clip.onended=()=>{
    if(!current()||document.hidden||!readerReachedEnd(clip))return
    heard=true
    readerRecord(r,0)
    if(out.textContent==='先完整听一遍，再核对。')show('听完了，现在可以核对。')
  }
  const finish=right=>{
    closed=true
    clip.pause()
    form.hidden=true
    root.querySelector('.read-train').hidden=true
    field.value=''
    if(right&&!used)readerRecord(r,2)
    out.innerHTML='<b>'+(right?(used?'这次写对了！':'独立听写正确！'):'这里填 '+esc(q.answer))+'</b><p lang="'+r.lang+'">'+esc(line.text)+'</p><p>'+esc(line.zh)+'</p>'+
      (used||!right?'<button class="soft" data-retry>再独立试一次</button>':'')+
      (at+1<r.lines.length?'<button class="soft" data-forward>听写下一句</button>':'')
  }
  root.onclick=e=>{
    const b=e.target.closest('button')
    if(!b||!readerCurrent(r)||!root.isConnected)return
    const d=b.dataset
    if(d.repeat)return replay(+d.repeat)
    if(d.leave!==undefined)return closeBox()
    if(d.retry!==undefined)return readerSpell(r)
    if(d.forward!==undefined){closeBox();readerLine(r,at+1,false);return readerSpell(r)}
    if(d.hint!==undefined&&current()){
      if(b.dataset.hint==='answer')return finish(false)
      used=true
      show('这个词以 '+q.answer[0]+' 开头，有 '+q.answer.length+' 个字符。')
      b.dataset.hint='answer'
      b.textContent='看答案'
    }
  }
  form.onsubmit=e=>{
    e.preventDefault()
    if(!current())return
    if(!heard)return show('先完整听一遍，再核对。')
    const verdict=ReadQuiz.grade(q.answer,field.value)
    if(verdict==='blank')return show('只写横线处的单词。')
    if(verdict==='right')return finish(true)
    used=true
    show(verdict==='accent'?'字母很接近了，检查重音和 ñ。':verdict==='word'?'只用填横线处的一个词。':'再听一遍，留意单词的开头和结尾。')
    field.focus()
    field.select()
  }
  if(spanish)bindSpanishKeys(field)
  if(!u.mute)replay(r.prefs.speed===.75 ? .75 : 1)
}
