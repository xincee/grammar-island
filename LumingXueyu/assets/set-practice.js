// A set is a regular lesson. Single-question practice, whole sets and retries
// all keep the most recent answer per prompt and use the same daily ledger.
const SetPractice=(()=>{
  let turn=null, watched=null
  // Keep an open lesson tied to the learner, route and material they saw.
  // A sync acknowledgement or edits to OTHER courses must not reset a quiz.
  function capture(ids=[]) {
    const path=studyPath(),owner=storageKey()
    const saved=[...new Set(ids)].filter(id=>id>=1000).map(id=>[id,visible(id)])
    return ()=>path===studyPath() && owner===storageKey() && sessionCurrent() &&
      saved.every(([id,x])=>!!x && LessonBank.same(x,visible(id)))
  }
  function watch(ids=[],valid=capture(ids)) {
    watched={root:dlg.firstElementChild,valid}
  }
  function changed() {
    const open=watched?.root?.isConnected && dlg.open
    if(!open)watched=null
    const leaf=insideBack && lesson.valid && main.querySelector('[data-coach-entry]')
    if((!open||watched.valid()) && (!leaf||lesson.valid()))return false
    watched=null
    stale()
    return true
  }
  const visible=id=>id>=1000 && all.find(x=>x.id===id)
  const latest=id=>{
    const byKey=new Map()
    for(const event of Object.values(u.history||{})){
      if(event.topic!==id || !event.qid || event.source==='homework')continue
      const last=byKey.get(event.qid)
      if(!last || (last.at||0)<=(event.at||0))byKey.set(event.qid,event)
    }
    return byKey
  }
  function results(id) {
    const past=latest(id),pool=questionPool(id)
    const missed=pool.filter(x=>past.get(x.q)?.correct===false)
    const good=pool.filter(x=>past.get(x.q)?.correct).length
    return {past,pool,missed,good}
  }
  function entry(id) {
    const {pool,good,missed}=results(id)
    return '<div class="set-entry">'+btn('逐题练习 · '+pool.length+' 题','SetPractice.menu('+id+')','soft')+
      '<small>最近答对 '+good+' 题'+(missed.length?' · 待订正 '+missed.length+' 题':'')+'</small></div>'
  }
  function onward(id){
    const left=IslandMastery.rest(u,id,today(),!!get(id)?.questions?.length)
    if(left?.questions && reviewSteps(id).length)return btn('换一句，继续过关','quiz('+id+')','primary')
    if(left?.build && canRecall(id))return btn('最后一步 · 拼出例句','SetPractice.build('+id+')','primary')
    return btn('逐题练习与订正','SetPractice.menu('+id+')','soft')
  }
  function build(id) {
    if(!visible(id))return stale()
    startRecall(id,['返回题组','SetPractice.menu('+id+')'])
  }
  function menu(id) {
    const lesson=visible(id)
    if(!lesson)return stale()
    turn=null
    const {pool,good,missed,past}=results(id)
    box('逐题练习',
      '<div class="set-study"><div class="set-hero">'+artOf('俊毅')+'<div><b>'+esc(lesson.v[0])+'</b>'+
      '<p>最近答对 '+good+' / '+pool.length+' 题 · 待订正 '+missed.length+' 题</p></div></div>'+
      '<div class="set-meter"><i style="width:'+100*good/pool.length+'%"></i></div>'+
      '<small>按最近 600 次答题统计。整组练习会先出没做过的题，每题只出现一次。'+
      (pool.length>1?'当天首次作答答对两道不同的题，期间没有答错，才有机会过关。':'')+'</small>'+
      btn('练完整组 · '+pool.length+' 题','SetPractice.start('+id+')','primary')+
      (missed.length?btn('只练错题 · '+missed.length+' 题',"SetPractice.start("+id+",'missed')",'soft'):'')+
      pool.map((x,i)=>{
        const last=past.get(x.q),state=last?last.correct?'答对':'待订正':'未练'
        return '<button class="set-item" data-result="'+state+'" onclick="SetPractice.start('+id+',\''+x.q+'\')"><span>'+(i+1)+'</span><span>'+esc(x.v[4])+'</span><small>'+state+'</small></button>'
      }).join('')+btn('查看讲解','learn('+id+')','link')+'</div>')
    watch([id])
  }
  function stale() {
    turn=null
    go(1)
    notice('课程或学习路线已变化，请重新选择题目。')
  }
  function start(id,mode) {
    if(!visible(id))return stale()
    const list=mode==='missed'?results(id).missed:mode?questionPool(id).filter(x=>x.q===mode):questionOrder(id)
    if(!list.length)return menu(id)
    turn={id,owner:storageKey(),list,initial:get(id),index:0,right:0,locked:false}
    show()
  }
  const current=t=> t && t===turn && t.owner===storageKey() && sessionCurrent() && visible(t.id) && LessonBank.same(t.initial,get(t.id))
  function show() {
    const t=turn
    if(!current(t))return stale()
    if(t.index===t.list.length)return finish(t)
    t.locked=false
    const item=t.list[t.index]
    box('逐题练习 · '+(t.index+1)+' / '+t.list.length,
      '<div class="set-study"><div class="set-meter"><i style="width:'+100*t.index/t.list.length+'%"></i></div>'+
      '<h3>'+said(item.v[4])+'</h3>'+
      shuffled([5,6,7]).map(i=>btn(esc(item.v[i]),'SetPractice.choose('+i+')','option')).join('')+
      btn('返回题组','SetPractice.menu('+t.id+')','link')+'</div>')
    watch([t.id])
  }
  async function choose(choice) {
    const t=turn
    if(!current(t))return stale()
    if(t.locked || ![5,6,7].includes(choice))return
    t.locked=true
    const {id}=t,item=t.list[t.index],v=item.v,ok=choice===5
    const before=structuredClone(u)
    const earn=ok&&!finished(item)?10:0
    u.attempts=(u.attempts||0)+1
    if(ok){
      u.right=(u.right||0)+1
      u.done[id]=today()
      u.coins+=earn
      markDay()
    }
    track(id,ok,'lesson',item,choice)
    try{await save()}catch(error){
      u=before
      all=visibleLessons()
      t.locked=false
      return notice('进度没有保存，请检查本机存储后重试。')
    }
    if(!current(t))return stale()
    if(ok){t.right++;tone()}
    t.index++
    box(ok?'答对了':'再读一遍',
      '<div class="set-study"><div class="set-hero">'+artOf(ok?'俊毅':'梦颖')+'<div><b>正确答案 · '+esc(v[5])+'</b>'+
      (earn?'<p>今日首次答对这堂课 · +'+earn+' 积分</p>':ok?'':'<p>你选了 '+esc(v[choice])+'</p>')+'</div></div>'+
      '<blockquote>'+said(v[4].replace('___',()=>v[5]))+'</blockquote>'+
      '<p>'+esc(v[8])+'</p>'+info(passNote(id))+
      btn(t.index===t.list.length?'看本轮结果':'下一题','SetPractice.show()','primary')+
      btn('返回题组','SetPractice.menu('+id+')','link')+'</div>')
    watch([id])
    goBehind()
  }
  function finish(t) {
    const {id}=t,{missed}=results(id)
    turn=null
    box('本轮答对 '+t.right+' / '+t.list.length+' 题',
      '<div class="set-study">'+sayBox('俊毅',missed.length?'还有 '+missed.length+' 题值得再看一遍，试着说出选择的理由。':'这组练完了。试着用刚学的规则说一句自己的话吧！')+
      info(passNote(id))+
      (missed.length?btn('再练错题 · '+missed.length+' 题',"SetPractice.start("+id+",'missed')",'primary'):'')+
      onward(id)+btn('返回全部课程','go(1)','link')+'</div>')
    watch([id])
  }
  function checkErrors(id) {
    const {missed,past}=results(id)
    if(missed.length)u.errors[id]=missed.map(x=>past.get(x.q).day).sort().at(-1)
    else delete u.errors[id]
  }
  return {menu,entry,onward,build,start,show,choose,checkErrors,watch,capture,changed,stale}
})()
