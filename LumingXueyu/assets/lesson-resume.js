// One local bookmark per learner, route and age. The normal ledger remains
// authoritative. Opening or parking a bookmark never calls track() or save().
const LessonResume=(()=>{
  const slot=()=>storageKey()+'|lesson-'+studyPath()+'-'+(u.age??0)
  const eligible=id=>Number.isInteger(id)&&id>=0&&id<1000&&!staffAccount()&&
    sessionCurrent()&&all.some(x=>x.id===id)&&!!get(id)
  const here=id=>insideBack===lessonBack&&lesson.id===id&&lesson.valid?.()&&eligible(id)
  const localProfile=()=>account?record().draft:read(storageKey())
  // Identity of the content and ledger, not a second copy of the lesson.
  function stamp(profile,id){
    const at=profile?.review?.[id],events=Object.entries(profile?.history||{})
      .filter(([,x])=>x.topic===id&&x.day===today()&&x.source!=='practicePK')
      .map(([key])=>key).sort()
    return LessonBank.key([profile?.done?.[id],at?.days?.[today()],Object.entries(at?.seen||{}).sort(),events])
  }
  const content=(id,x)=>LessonBank.key([get(id).v[0],example(id),x?.v.slice(4,8)])
  const listOK=(list,n)=>Array.isArray(list)&&list.length<=n&&new Set(list).size===list.length&&
    list.every(i=>Number.isInteger(i)&&i>=0&&i<n)
  const choicesOK=a=>Array.isArray(a)&&a.length===3&&[5,6,7].every(i=>a.includes(i))
  const ref=raw=>LessonBank.key([slot(),raw])
  function readPoint(id){
    try{
      const key=slot(),raw=ls.getItem(key)
      if(!raw||raw.length>1024)return null
      const r=JSON.parse(raw)
      if(r?.v!==1||r.day!==today()||r.age!==(u.age??0)||r.path!==studyPath()){
        if(r?.v===1&&r.day!==today()&&ls.getItem(key)===raw)ls.removeItem(key)
        return null
      }
      if(id!==undefined&&id!==r.id||!eligible(r.id)||r.stamp!==stamp(u,r.id))return null
      if(!['first','second','recall','build'].includes(r.stage)||typeof r.parked!=='boolean')return null
      const first=r.stage==='first',choice=first||r.stage==='second'
      if(!first&&(!u.done[r.id]||!canBuild(r.id)))return null
      if(r.stage==='second'&&!hasPractice(r.id))return null
      const x=choice?questionPool(r.id).find(q=>keyOf(q)===r.q):null
      if(choice&&(!x||!choicesOK(r.order)))return null
      if(r.content!==content(r.id,x))return null
      if(r.stage==='build'){
        const n=example(r.id).split(' ').length
        if(!listOK(r.order,n)||r.order.length!==n||!listOK(r.picked,n))return null
      }
      return {id:r.id,stage:r.stage,order:r.order,picked:r.picked,parked:r.parked,item:x,ref:ref(raw),raw}
    }catch{return null}
  }
  function old(){
    if(!sessionCurrent())return notice('学习账号已变化，请重新打开。')
    go(0)
    notice('今天的学习进度已变化，请从首页接着学。')
  }
  function begin(id){
    if(!here(id))return
    let raw
    try{raw=ls.getItem(slot())}catch{}
    return {id,slot:slot(),day:today(),raw,stamp:stamp(u,id),ticket:sessionKey}
  }
  // Compare before each interaction, including after a foreground sync and
  // after opening the same account in another tab.
  function valid(j){
    if(!j)return true
    if(!here(j.id)||j.day!==today()||j.slot!==slot()||j.ticket!==sessionKey||j.stamp!==stamp(u,j.id))return false
    try{
      if(j.raw!==undefined&&j.raw!==ls.getItem(j.slot))return false
      const saved=localProfile()
      if(saved&&stamp(saved,j.id)!==j.stamp)return false
    }catch{/* A full or disabled store must not lock the exercise. */}
    return true
  }
  function allow(j){
    if(valid(j))return true
    old()
    return false
  }
  function put(j,stage,x,order,picked){
    if(!j||!here(j.id)||j.day!==today()||j.slot!==slot()||j.ticket!==sessionKey)return
    const id=j.id
    j.stamp=stamp(u,id)
    try{
      if(j.raw!==undefined&&ls.getItem(j.slot)!==j.raw)return
      const raw=stage?JSON.stringify({v:1,id,age:u.age??0,path:studyPath(),day:j.day,stage,
        stamp:j.stamp,content:content(id,x),parked:false,q:x?keyOf(x):undefined,order,picked}):null
      if(raw)ls.setItem(j.slot,raw)
      else ls.removeItem(j.slot)
      j.raw=raw
      j.unavailable=false
    }catch{
      if(!j.unavailable)notice('本机暂时存不下这一步，可以继续练习。')
      j.unavailable=true
    }
    refresh()
  }
  function choice(j,stage,item,order){
    if(!j)return
    if(!item)return put(j)
    put(j,stage,item,order||shuffled([5,6,7]))
  }
  // A revealed answer is never offered as a fresh, independent attempt.
  function hinted(j,stage,x){
    if(!j)return
    const other=questionOrder(j.id).find(q=>keyOf(q)!==keyOf(x))
    choice(j,stage,other)
  }
  function afterFirst(j,x,ok,more){
    if(!j)return
    if(!ok)return choice(j,'first',question(j.id))
    if(!more)return put(j)
    if(!hasPractice(j.id))return put(j,'recall')
    choice(j,'second',questionOrder(j.id).find(q=>q.v[4]!==x.v[4]))
  }
  function afterSecond(j,ok,x){
    if(ok)put(j,'recall')
    else choice(j,'second',x)
  }
  function tile(t){
    if(t?.journey)put(t.journey,'build',null,t.order,t.picked)
  }
  function finish(j){put(j)}
  function description(r){
    if(r.stage==='first')return '上次停在选词，回到还没答的那句。'
    if(r.stage==='second')return '第一题已完成，接着换个句子练。'
    if(r.stage==='build'&&r.picked.length)return '上次拼到 '+r.picked.length+' / '+r.order.length+' 个词，接着排。'
    return TileDeck.clip(r.id)?'接着听一听，再拼出这句话。':'接着拼出刚才的例句。'
  }
  const action=(r,op='open')=>"LessonResume."+op+"("+r.id+",'"+r.ref+"')"
  function task(r){
    const label=r.stage==='first'?'继续选词':r.stage==='second'?'继续换句练习':'继续拼句'
    return ['今天 · 本机续学',get(r.id).v[0],description(r),label,action(r),'还记得这句吗？',action(r,'park')]
  }
  function open(id,key){
    const r=readPoint(id)
    if(!r||key!==r.ref)return old()
    // Reading from another tab may not yet have delivered its storage event.
    if(!unchanged(id,r))return old()
    if(!here(id))learn(id)
    const j=begin(id)
    if(!j||j.raw!==r.raw||!allow(j))return
    if(r.stage==='first')return quiz(id,false,r)
    consolidation={id,next:onwardStep(id),journey:j,item:r.item}
    if(r.stage==='second')return consolidationQuestion(r.order)
    const title='巩固 · '+(TileDeck.clip(id)?'听音':'凭记忆')+'拼句'
    if(r.stage==='recall')return buildStep(title,id,finishConsolidation,undefined,j)
    buildSentence(title,id,finishConsolidation,true,undefined,j,r)
  }
  function unchanged(id,r){
    try{
      return ls.getItem(slot())===r.raw&&stamp(localProfile(),id)===stamp(u,id)
    }catch{return false}
  }
  function park(id,key){
    const r=readPoint(id)
    if(!r||key!==r.ref||!unchanged(id,r))return old()
    try{
      write(slot(),{...JSON.parse(r.raw),parked:true})
      go(0)
      notice('已按原计划显示。今天打开这课还能继续。')
    }catch{notice('本机暂时无法保存，请稍后再试。')}
  }
  function strip(id){
    if(!eligible(id))return ''
    const r=readPoint(id)
    const media=hasVideo(id)?btn(icon('play')+'看讲解','LessonResume.video('+id+')','link'):''
    return '<div class="lesson-shortcuts" data-resume-lesson="'+id+'">'+
      (r?'<div class="lesson-bookmark"><b>今天 · 本机续学</b><span>'+esc(description(r))+'</span>'+
        btn('接着上次练习'+icon('next'),action(r),'primary')+'</div>':'')+
      '<div class="lesson-tools">'+(hasVoice(id)?btn(icon('play')+'听例句','LessonResume.listen('+id+')','link'):'')+media+
      btn((r?'重新选词':'试一题')+icon('next'),'quiz('+id+')','link')+'</div></div>'
  }
  function refresh(){
    const host=main.querySelector('[data-resume-lesson]')
    if(!host||insideBack!==lessonBack||Number(host.dataset.resumeLesson)!==lesson.id||!eligible(lesson.id))return
    host.outerHTML=strip(lesson.id)
  }
  function video(id){
    const movie=main.querySelector('.lesson-movie')
    if(!here(id)||!movie)return
    movie.open=true
    movie.querySelector('summary')?.focus({preventScroll:true})
    movie.scrollIntoView({block:'start'})
  }
  function listen(id){
    const button=main.querySelector('.read-along button.play')
    if(!here(id)||!button)return
    button.focus({preventScroll:true})
    button.scrollIntoView({block:'center'})
    button.click()
  }
  return {begin,choice,afterFirst,afterSecond,hinted,tile,finish,allow,readPoint,task,open,park,strip,video,listen}
})()
