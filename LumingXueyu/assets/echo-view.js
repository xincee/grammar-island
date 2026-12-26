// A single player is shared by the lesson comparisons and the two-choice
// listening desk. Each session is bound to a learner, a route and a dialog.
const echoAudioIndex=new Map(Object.entries(EchoClips).map(([file,x])=>[
  EchoLines.key(EchoLines.language(file.split('-')[1]),x.text),{...x,file}
]))
const echoClip=(lang,text)=>echoAudioIndex.get(EchoLines.key(lang,text))
const echoEligible=id=>Number.isInteger(id)&&Object.hasOwn(EchoScenes.scenes,id)&&
  nowLang()===EchoLines.language(id)&&all.some(x=>x.id===id)
function echoCourse(id){
  if(!echoEligible(id))return null
  const q=EchoScenes.find(id,lessonNotes)
  return q&&q.lines.every(t=>echoClip(tongue(id),t))?q:null
}
function echoList(){
  const ids=unitList().flatMap(x=>x.lessons).concat(all.map(x=>x.id))
  return [...new Set(ids)].filter(id=>!!echoCourse(id))
}
function echoCounts(){
  const ids=echoList(),retry=ids.filter(id=>u.echo?.[id]===1),done=ids.filter(id=>u.echo?.[id]===2)
  return {ids,retry,done}
}
function echoDoor(id){
  const single=id!=null
  if(single&&!echoCourse(id))return ''
  const group=single?null:echoCounts()
  if(!single&&!group.ids.length)return ''
  const note=single?(u.echo?.[id]===2?'已独立听懂 · 换个顺序再听':u.echo?.[id]===1?'上次看过讲解 · 试着只听声音':'听两个说法，选出适合情境的那一个'):
    (group.done.length?'独立听懂 '+group.done.length+' / '+group.ids.length+' 课'+(group.retry.length?' · 待练 '+group.retry.length+' 课':''):group.ids.length+' 道情境题 · 不看字幕，听出区别')
  return '<button class="echo-door" onclick="'+(single?'echoPlay('+id+')':'echoShelf()')+'">'+artOf('丹妮')+
    '<span><b>听声选句</b><small>'+esc(note)+'</small></span>'+icon('next')+'</button>'
}
function echoShelf(tab='all',refresh=false){
  const {ids,retry,done}=echoCounts()
  const choices=[['all','全部',ids],['todo','未练',ids.filter(id=>!u.echo?.[id])],['again','再听',retry],['pass','已听懂',done]]
  const list=choices.find(([k])=>k===tab)?.[2]||ids
  const recommended=tab==='all'?(retry[0]??ids.find(id=>!u.echo?.[id])):null
  const content='<div class="echo-library"><div class="echo-intro"><div><small>丹妮老师的听力屋</small>'+
    '<h1>独立听懂 '+done.length+' / '+ids.length+' 课</h1><p>看情境，听两句，再做选择。</p></div>'+artOf('丹妮')+'</div>'+
    (recommended==null?'':'<button class="go" data-echo-id="'+recommended+'">'+(retry.length?'再听一次':'开始听辨')+' · '+esc(get(recommended).v[0])+'</button>')+
    '<div class="echo-tabs" role="group" aria-label="筛选听辨练习">'+choices.map(([k,t,l])=>
      '<button data-filter="'+k+'" aria-pressed="'+(k===tab)+'">'+t+'<small>'+l.length+'</small></button>').join('')+'</div>'+
    (list.length?list.map(id=>'<button class="echo-row" data-echo-id="'+id+'"><span>'+esc(get(id).level)+'</span>'+
      '<span><b>'+esc(get(id).v[0])+'</b><small>'+['还没练过','看过讲解 · 再听一次','独立听懂'][u.echo?.[id]||0]+'</small></span>'+icon('next')+'</button>').join(''):
      '<p class="echo-empty">'+(tab==='again'?'还没有需要再听的句子。':'这个分组暂无练习。')+'</p>')+
    '<small>每课一个情境。两句都听完、没看原文且第一次就选对，才会记为独立听懂。练习不计入课程答题分数。</small></div>'
  if(refresh&&main.querySelector('.echo-library'))main.querySelector('.echo-library').outerHTML=content
  else showPage(pageTop('听声选句',nowLang()==='es'?'西班牙语':'英语')+content,()=>go(page))
  const root=$('.echo-library'),owner=storageKey(),session=sessionKey,route=studyPath()
  root.onclick=e=>{
    const b=e.target.closest('button')
    if(!b||!root.isConnected||owner!==storageKey()||session!==sessionKey||!sessionCurrent()||route!==studyPath())return
    if(b.dataset.filter)return echoShelf(b.dataset.filter)
    if(b.dataset.echoId)return echoPlay(Number(b.dataset.echoId),tab)
  }
}
function echoExampleButton(id,text){
  const n=lessonNotes[id]?.examples?.findIndex(([t])=>t===text)
  if(n>=0)return echoPhraseButton(id,0,'examples',n)
  return tongue(id)==='es'?sayButton(text):''
}
function echoPhraseButton(id,depth,part,index){
  if(!Number.isInteger(id)||!Object.hasOwn(EchoScenes.scenes,id)||!['compare','mistakes','examples'].includes(part))return ''
  const note=depth?lessonNotes[id]?.deep:lessonNotes[id]
  const row=note?.[part]?.[index]
  if(!row)return ''
  const label=part==='compare'&&row.slice(0,2).every(EchoLines.spoken)?'对照听':part==='mistakes'?'听正确句':'听例句'
  return '<button type="button" class="link echo-phrase" onclick="echoPhrase('+id+','+Number(depth)+',\''+part+'\','+index+')">'+
    icon('play')+label+'</button>'
}
let echoActive=null
function echoCurrent(r){
  return !!r&&echoActive===r&&r.root.isConnected&&dlg.open&&r.owner===storageKey()&&r.session===sessionKey&&
    sessionCurrent()&&r.route===studyPath()&&echoEligible(r.id)
}
function echoStop(release=false){
  const r=echoActive
  if(!r)return
  ++r.turn
  const media=r.clip
  if(media){
    clearInterval(r.watch)
    media.onended=media.onplay=media.onerror=media.onpause=null
    media.pause()
    media.removeAttribute('src')
    media.load()
    media.remove()
  }
  r.clip=null
  r.sequence=false
  r.index=-1
  if(release)echoActive=null
  else if(echoCurrent(r))echoPaint(r)
}
function echoPaint(r){
  const {root,index}=r
  root.querySelectorAll('[data-hear]').forEach(b=>{
    const i=Number(b.dataset.hear),playing=i===index
    b.setAttribute('aria-pressed',String(playing))
    b.querySelector('.echo-action').textContent=playing?'停止':r.heard.has(i)?'再听':'播放'
    b.classList.toggle('heard',r.heard.has(i))
  })
  const ready=!r.locked&&(r.assist||r.heard.size===2)
  root.querySelectorAll('[data-answer]').forEach(b=>b.disabled=!ready)
  const chain=root.querySelector('[data-together]')
  if(chain){
    chain.setAttribute('aria-pressed',String(r.sequence))
    chain.textContent=r.sequence?'停止连播':'两句连播'
  }
  if(!r.locked&&r.quiz){
    root.querySelector('.echo-tip').textContent=r.assist?'看着原文也可以选。':ready?'听完了，哪一句符合情境？':
      r.heard.size?'另一句也听一听。':'先完整听完两句，再作选择。'
  }
}
async function echoHear(r,i,chain=false,continuation=false){
  if(!echoCurrent(r)||document.hidden||!r.lines[i]?.file)return
  if(!continuation&&r.clip&&(chain?r.sequence:!r.sequence&&r.index===i))return echoStop()
  echoStop()
  const clip=new Audio(r.lines[i].file),turn=r.turn
  const valid=()=>echoCurrent(r)&&r.clip===clip&&r.turn===turn&&!document.hidden
  r.clip=clip;r.index=i;r.sequence=chain
  clip.hidden=true
  clip.playbackRate=r.slow ? .75 : 1
  r.root.append(clip)
  const warn=()=>{if(valid()){
    echoStop()
    r.root.querySelector('.echo-tip').textContent='播放中断，请检查耳机或音频输出后再试。'+(r.quiz&&!r.assist&&!r.locked?'也可以先看原文。':'')
  }}
  clip.onended=()=>{
    if(!valid())return
    if(readerReachedEnd(clip))r.heard.add(i)
    if(chain&&i+1<r.lines.length)return echoHear(r,i+1,true,true)
    echoStop()
  }
  clip.onerror=warn
  // A disconnected audio output can leave play() resolved with no advancing
  // media clock. Stop the chain and keep the written exercise accessible.
  let last=0,stalled=0
  r.watch=setInterval(()=>{
    if(!valid()){if(r.clip===clip)echoStop();return}
    if(clip.currentTime>last+.01)stalled=0
    else if(++stalled>=5)return warn()
    last=clip.currentTime
  },1000)
  echoPaint(r)
  try{await clip.play();if(!valid())clip.pause()}catch{warn()}
}
function echoLineButtons(lines,quiz){
  return lines.map((line,i)=>'<div class="echo-strip"><button type="button" data-hear="'+i+'" aria-pressed="false">'+
    '<b>'+(lines.length>1?'AB'[i]:'听')+'</b>'+icon('play')+
    '<span class="echo-action">播放</span><span class="echo-bars" aria-hidden="true">'+echoBars(line.levels)+'</span></button>'+
    '<p lang="'+line.lang+'" class="echo-excerpt"'+(quiz?' hidden':'')+'>'+esc(line.text)+'</p></div>').join('')
}
function echoBars(levels){
  let bars=''
  for(let i=0;i<22;i++){
    const a=Math.floor(i*levels.length/22),b=Math.max(a+1,Math.floor((i+1)*levels.length/22))
    const h=Math.max(0,...[...levels.slice(a,b)].map(x=>parseInt(x,16)))
    bars+='<i style="height:'+(3+Math.round(h*1.45))+'px"></i>'
  }
  return bars
}
function echoPlay(id,tab=null,previous=null){
  const q=echoCourse(id)
  if(!q)return notice('当前路线中没有这组听辨题。')
  const order=previous?[previous[1],previous[0]]:shuffled([0,1])
  const lang=tongue(id)
  const lines=order.map(n=>({...echoClip(lang,q.lines[n]),lang}))
  echoDialog({id,lines,quiz:q,order,tab})
}
function echoPhrase(id,depth,part,index){
  if(!echoEligible(id)||![0,1].includes(depth)||depth&&!u.age||
      !['compare','mistakes','examples'].includes(part)||!Number.isInteger(index))return
  const note=depth?lessonNotes[id].deep:lessonNotes[id]
  const row=note?.[part]?.[index]
  if(!row)return
  const lang=tongue(id)
  const text=part==='compare'?row.slice(0,2):[row[part==='examples'?0:1]]
  const lines=text.filter(EchoLines.spoken).map(t=>({...echoClip(lang,t),lang}))
  if(!lines.length||lines.some(l=>!l.file))return notice('这句示范需要更新教材后再听。')
  const detail=part==='examples'?row[1]:row[2]
  echoDialog({id,lines,detail,back:()=>echoPhrase(id,depth,part,index)})
}
function echoDialog(data){
  const {id,lines,quiz:q}=data, pair=lines.length===2
  const prompt=q?q.ask:pair?'听一听，两句哪里不同？':'听一句，再跟着读。'
  const title=q?'听声选句':pair?'对照听':'听句子'
  box(title,
    '<div class="echo-player"><div class="echo-question">'+artOf(q?'丹妮':'老米')+
    '<div><small>'+esc(get(id).v[0])+'</small><b>'+esc(prompt)+'</b></div></div>'+
    echoLineButtons(lines,!!q)+
    '<div class="echo-tools">'+(pair?'<button data-together aria-pressed="false">两句连播</button>':'')+
    '<button data-slow aria-pressed="false">慢速 0.75×</button>'+
    (q?'<button data-reveal>看原文</button>':'')+'</div>'+
    '<small class="echo-tip" role="status"></small>'+
    (q?'<div class="echo-vote"><button data-answer="0" disabled>选 A</button><button data-answer="1" disabled>选 B</button></div>':
      '<div class="echo-explain">'+esc(data.detail)+'</div>'+
      '<div class="echo-practice">'+lines.map((_,i)=>'<button class="soft" data-shadow="'+i+'">跟读'+(pair?' '+'AB'[i]:'这句')+'</button>').join('')+'</div>')+
    '<div class="echo-feedback" role="status"></div>'+
    '<button class="link" data-echo-back>'+(main.querySelector('.trail-board')?'回到学习足迹':data.tab?'返回听辨练习':'返回课程')+'</button></div>')
  const root=$('.echo-player')
  const r=echoActive={...data,owner:storageKey(),session:sessionKey,route:studyPath(),root,turn:0,heard:new Set(),index:-1,locked:false}
  root.onclick=e=>{
    const b=e.target.closest('button')
    if(!b||!echoCurrent(r))return
    const d=b.dataset
    if(d.hear!==undefined)return echoHear(r,+d.hear)
    if(d.together!==undefined)return echoHear(r,0,true)
    if(d.slow!==undefined){
      r.slow=!r.slow
      if(r.clip)r.clip.playbackRate=r.slow ? .75 : 1
      b.setAttribute('aria-pressed',String(r.slow))
      return
    }
    if(d.reveal!==undefined&&!r.locked){
      r.assist=true
      root.querySelectorAll('.echo-excerpt').forEach(el=>el.hidden=false)
      b.hidden=true
      echoPaint(r)
      root.querySelector('[data-answer]').focus({preventScroll:true})
      root.querySelector('.echo-tip').textContent='已打开文字，可以边看边选。这次记为跟练。'
      return
    }
    if(d.answer!==undefined)return echoJudge(r,+d.answer)
    if(d.echoBack!==undefined)return closeBox()
    if(d.again!==undefined&&r.locked)return echoPlay(id,r.tab,r.order)
    if(d.next!==undefined&&r.locked)return echoPlay(+d.next,r.tab)
    if(d.shadow!==undefined&&!q){
      const line=lines[+d.shadow]
      shadowStudio(line.file,line.text,line.levels,'<button class="link echo-return">回到示范</button>',line.lang)
      $('.echo-return').onclick=()=>{
        if(!r.back||r.session!==sessionKey||r.owner!==storageKey()||!sessionCurrent()||r.route!==studyPath())return closeBox()
        r.back()
      }
    }
  }
  echoPaint(r)
  if(!q)echoHear(r,0,pair)
}
async function echoJudge(r,i){
  if(!echoCurrent(r)||!r.quiz||r.locked||(!r.assist&&r.heard.size!==2)||![0,1].includes(i))return
  const {id,quiz:q,root,order}=r
  const correct=order[i]===q.correct,solo=correct&&!r.assist
  r.locked=true
  echoStop()
  const note=root.querySelector('.echo-feedback')
  root.querySelector('.echo-vote').hidden=true
  root.querySelector('[data-reveal]').hidden=true
  root.querySelector('.echo-tip').textContent=''
  const chosen='AB'[order.indexOf(q.correct)]
  const phrases=markApart(q.lines)
  root.querySelectorAll('.echo-excerpt').forEach((p,index)=>{
    p.hidden=false
    p.innerHTML=phrases[order[index]]
    p.closest('.echo-strip').classList.toggle('right',order[index]===q.correct)
  })
  const header=solo?'独立听懂了！':correct?'选对了，再试试不看原文。':'这次更合适的是 '+chosen+'。'
  const explanation=q.explain.replace(/第([一二])(?:句|个)/g,(_,k)=>'AB'[order.indexOf(k==='一'?0:1)]+' 句')
  note.innerHTML='<b>'+header+'</b><p lang="'+tongue(id)+'">'+chosen+' · '+esc(q.lines[q.correct])+'</p><p>'+esc(explanation)+'</p>'
  if(!staffAccount()){
    const old=u.echo,oldTrail=u.trail,day=today(),hadDay=u.days[day]
    const next=EchoScenes.combine(old,{[id]:solo?2:1})
    u.echo=next
    if(solo)markDay('listen',day)
    const newTrail=u.trail
    try{await save()}catch{
      if(r.owner===storageKey()&&u.echo===next){
        if(old)u.echo=old
        else delete u.echo
        if(u.trail===newTrail){
          if(oldTrail)u.trail=oldTrail
          else delete u.trail
          if(!hadDay)delete u.days[day]
        }
      }
      if(echoCurrent(r))note.innerHTML+='<p>未能保存进度，请检查设备空间后再试。</p>'
    }
    if(!echoCurrent(r))return
    if(main.querySelector('.trail-board'))trailPage(main.querySelector('.trail-board').dataset.choice,true)
    else if(r.tab&&$('.echo-library'))echoShelf(r.tab,true)
    else if($('.echo-door')&&lesson?.id===id)main.querySelector('.echo-door').outerHTML=echoDoor(id)
  }
  if(!echoCurrent(r))return
  const actions=document.createElement('div')
  actions.className='echo-result'
  const next=r.tab&&echoList().find(k=>k!==id&&(r.tab==='again'?u.echo?.[k]===1:r.tab==='todo'?!u.echo?.[k]:r.tab==='pass'?u.echo?.[k]===2:u.echo?.[k]!==2))
  actions.innerHTML=(next!==null&&next!==undefined&&next!==false?'<button class="primary" data-next="'+next+'">下一道情境题</button>':'')+
    '<button class="soft" data-again>换个顺序再听</button>'
  note.append(actions)
  note.tabIndex=-1
  note.focus({preventScroll:true})
  note.scrollIntoView({block:'nearest'})
}
