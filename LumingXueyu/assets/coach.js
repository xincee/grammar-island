// 学生当一次老师。选择错因、还原正确表达，再听已经随课打包的示范。
const Coach=(()=>{
  const labels=['未自评','没看懂','会做题','能讲清']
  const tips=['去掉我的标记','还不知道从哪儿看起','能选对，还说不出理由','可以用自己的话解释']
  const getRow=id=>Confidence.get(u.confidence,id)
  const rank=id=>getRow(id)[0]
  const available=id=>all.find(x=>x.id===id)
  const canTeach=id=>!!available(id) && nowLang()===tongue(id) && Confidence.count(id)>0
  let activity=null
  const status=id=>'<span class="coach-badge r'+rank(id)+'">'+labels[rank(id)]+'</span>'
  const control=(id,place='list')=>'<button type="button" class="coach-mark r'+rank(id)+'" data-rate="'+id+'" '+
      'aria-label="自评 '+esc(get(id).v[0])+'，'+labels[rank(id)]+'" onclick="Coach.assess('+id+',\''+place+'\')">'+
      (rank(id)?labels[rank(id)]:'自评')+icon('down')+'</button>'
  const statsFor=list=>{
    const totals=[0,0,0,0]
    let done=0,solo=0,n=0
    for(const lesson of list){
      const [rating,,seen,independent]=getRow(lesson.id)
      totals[rating]++
      done+=Confidence.num(seen)
      solo+=Confidence.num(independent)
      n+=Confidence.count(lesson.id)
    }
    return {totals,done,solo,n}
  }
  function filters(list,choice=''){
    const {totals}=statsFor(list)
    const items=[['','全部',list.length],...[1,2,3].map(n=>[String(n),labels[n],totals[n]])]
    return '<div class="coach-filter" role="group" aria-label="按我的自评筛选">'+items.map(([k,label,n])=>
      '<button type="button" data-rank="'+k+'" aria-pressed="'+(choice===k)+'" onclick="Coach.filter(this)">'+label+'<span>'+n+'</span></button>').join('')+'</div>'
  }
  function filter(el){
    const value=el.getAttribute('aria-pressed')==='true'?'':el.dataset.rank
    $('#rating').dataset.rank=value
    filterList()
    $('#rating [data-rank="'+value+'"]').focus({preventScroll:true})
  }
  function showList(value=''){
    go(1)
    $('#rating').dataset.rank=String(value)
    filterList()
  }
  function row(x,example){
    const match=example?'<span class="cf-example"><span lang="'+example.lang+'">'+esc(example.text)+'</span> '+esc(example.zh)+'</span>':''
    return '<div class="task coach-row"><div class="grow"><h3>'+esc(x.v[0])+'</h3>'+
      '<small>'+esc(x.level)+' · '+esc(x.v[1])+(x.id>=1000?' · '+LessonBank.total(x)+' 题':'')+'</small>'+match+'</div>'+
      '<div class="coach-tools">'+stateTag(statusOf(x.id))+control(x.id)+
      (u.custom.includes(x)?btn('编辑','edit('+x.id+')'):'')+btn('学习','learn('+x.id+')','soft')+'</div></div>'
  }
  const left=id=>Confidence.count(id)-Confidence.num(getRow(id)[3])
  function entry(id){
    return '<div class="coach-entry" data-coach-entry="'+id+'"><div><b>我的自评</b>'+control(id,'lesson')+'</div>'+
      (canTeach(id)?'<button class="coach-launch" onclick="Coach.start('+id+')">'+artOf('俊毅')+
        '<span><b>教俊毅改句子</b><small>独立讲清 '+Confidence.num(getRow(id)[3])+' / '+Confidence.count(id)+' 句</small></span>'+icon('next')+'</button>':'')+'</div>'
  }
  function refresh(){
    if(insideBack) {
      const el=main.querySelector('[data-coach-entry]')
      if(el && available(+el.dataset.coachEntry))el.outerHTML=entry(+el.dataset.coachEntry)
    }else if(page===1 && $('#rating'))filterList()
    else if(page===3)main.innerHTML=stats()
    else goBehind()
  }
  function choices(id){
    return '<div class="coach-choices">'+[1,2,3,...(rank(id)?[0]:[])].map(i=>
      '<button type="button" data-mark="'+i+'" aria-pressed="'+(i===rank(id))+'"><b>'+labels[i]+'</b><small>'+tips[i]+'</small></button>').join('')+'</div>'
  }
  function wire(id,after) {
    const owner=storageKey()
    const group=dlg.querySelector('.coach-choices')
    group.onclick=async e=>{
      const button=e.target.closest('[data-mark]')
      if(!button||!group.isConnected||group.inert||!sessionCurrent()||owner!==storageKey())return
      if(!available(id))return stale()
      const before=u.confidence, mark=Number(button.dataset.mark)
      group.inert=true
      try{
        u.confidence=Confidence.rate(before,id,mark)
        await save()
      }catch(e){
        u.confidence=before
        group.inert=false
        return notice('自评未保存，请检查本机空间。')
      }
      if(!group.isConnected || owner!==storageKey())return
      refresh()
      after()
      notice(mark?'已标记「'+labels[mark]+'」':'已取消自评')
    }
  }
  function assess(id,place){
    const item=available(id)
    if(!item)return stale()
    box('我的自评','<div class="coach-panel"><div class="coach-caption"><b>'+esc(item.v[0])+'</b>'+stateTag(statusOf(id))+'</div>'+
      '<small>选最接近你现在感受的一项。自评只给自己看，过关和掌握按练习记录计算。</small>'+
      choices(id)+(canTeach(id)?btn('试试教俊毅','Coach.start('+id+')','soft'):'')+'</div>')
    SetPractice.watch([id])
    wire(id,()=>{closeBox();main.querySelector('[data-rate="'+id+'"]')?.focus({preventScroll:true})})
  }
  function summary(){
    const {totals,done,solo,n}=statsFor(all)
    const marked=all.length-totals[0],next=best()
    return '<section class="coach-summary"><div class="coach-caption"><h2>我的自评</h2><small>'+marked+' / '+all.length+' 课</small></div>'+
      '<div class="coach-counts">'+[1,2,3].map(k=>'<button class="r'+k+'" onclick="Coach.showList('+k+')"'+(!totals[k]?' disabled':'')+'><b>'+totals[k]+'</b><small>'+labels[k]+'</small></button>').join('')+'</div>'+
      (marked?'<small>点数字查看对应的课程。选择「优先复习」后，安排下次计划时也会考虑没看懂的课。</small>':
        btn('到全部课程做自评','Coach.showList()','soft'))+
      (n?'<button class="coach-launch" onclick="Coach.shelf()">'+artOf('俊毅')+'<span><b>教俊毅改句子</b>'+
        '<small>讲过 '+done+' / '+n+' 句 · 独立完成 '+solo+' 句</small></span>'+icon('next')+'</button>':'')+
      (next?'<small>可以先试试「'+esc(next.v[0])+'」。</small>':'')+'</section>'
  }
  function needs(id) {
    if(rank(id)===1)return 0
    if(IslandMastery.weak(u,id))return 1
    if(rank(id)===2 || u.done[id])return 2
    return 3
  }
  function personal(list){
    return list.filter(x=>rank(x.id)===1 && !finished(x))
      .sort((a,b)=>(u.done[a.id]||'').localeCompare(u.done[b.id]||''))
  }
  function candidates(){
    return all.filter(x=>canTeach(x.id)).sort((a,b)=>Number(!left(a.id))-Number(!left(b.id))||needs(a.id)-needs(b.id))
  }
  function best(){return candidates().find(x=>left(x.id))}
  function shelf(){
    const list=candidates(),first=list[0]
    if(!first)return stale()
    const {n,solo}=statsFor(list)
    box('教俊毅改句子','<div class="coach-panel">'+
      '<div class="set-hero">'+artOf('俊毅')+'<div><b>这次你来当老师</b><p>先看我错在哪里，再带我拼一遍。独立完成 '+solo+' / '+n+' 句。</p></div></div>'+
      btn('先练 · '+esc(first.v[0]),'Coach.start('+first.id+')','primary')+
      '<input type="search" aria-label="查找讲题课" placeholder="搜索课名或例句" id="coach-query">'+
      '<div class="coach-directory"></div></div>')
    SetPractice.watch()
    const input=$('#coach-query')
    input.oninput=()=>{
      const q=LessonBank.normalized(input.value)
      $('.coach-directory').innerHTML=list.filter(x=>LessonBank.normalized(x.v.concat(lessonNotes[x.id].mistakes.flat()).join(' ')).includes(q))
        .map(({id,v})=>'<button class="coach-choice" onclick="Coach.start('+id+')"><span>'+esc(v[0])+'</span>'+
          (rank(id)?status(id):'')+'<small>'+Confidence.num(getRow(id)[3])+' / '+Confidence.count(id)+'</small></button>').join('')||info('没有找到，试试更短的关键词。')
    }
    input.oninput()
  }
  function stale(){
    activity=null
    go(1)
    notice('课程或学习路线已变化，请重新打开。')
  }
  const current=r=>r===activity && r.root?.isConnected && dlg.open && r.owner===storageKey() &&
    sessionCurrent()&&r.path===studyPath()&&canTeach(r.id)
  const run=(r,task)=>{
    if(!current(r)) {
      if(r.root?.isConnected)stale()
      return
    }
    return task()
  }
  function dialog(r,title,html){
    box(title,'<div class="coach-panel coach-turn">'+html+'</div>')
    r.root=dlg.querySelector('.coach-turn')
    const buttons=r.root.querySelectorAll('[data-go]')
    for(const b of buttons)b.onclick=()=>run(r,()=>handle(r,b.dataset.go))
  }
  const button=(value,title,cls='soft',label)=>'<button type="button"'+(label?' aria-label="'+esc(label)+'"':'')+
    ' data-go="'+value+'" class="'+cls+'">'+title+'</button>'
  function start(id,index) {
    if(!canTeach(id))return stale()
    index??=Confidence.queue(u.confidence,id)[0]
    const items=lessonNotes[id].mistakes
    if(!items[index])return stale()
    const [bad,good,why]=items[index]
    const r=activity={id,index,lang:tongue(id),owner:storageKey(),path:studyPath(),bad,good,why,
      selected:[],alone:true,busy:false,...Confidence.puzzle(bad,good)}
    r.order=shuffled(r.offered.map((v,i)=>i))
    if(r.order.map(n=>r.offered[n]).join(' ')===good)r.order.reverse()
    const alternatives=shuffled(items.map((x,i)=>i).filter(i=>i!==index))
    const options=shuffled([index,...alternatives.slice(0,2)])
    dialog(r,'教俊毅 · 找错因',
      '<div class="coach-caption"><b>'+esc(get(id).v[0])+'</b><small>第 '+(index+1)+' / '+items.length+' 句</small></div>'+
      '<div class="coach-bubble">'+artOf('俊毅')+'<div><small>我这样写，哪里不合适？</small><p lang="'+r.lang+'">'+esc(bad)+'</p></div></div>'+
      '<h3>挑一句解释给俊毅听</h3>'+
      options.map(i=>button('reason-'+i,esc(items[i][2]),'option')).join('')+
      '<p role="status" class="coach-msg" hidden></p>'+
      '<small>第一次选对、一次拼对并且没看提示，就记为独立完成。</small>')
  }
  function assemble(r){
    dialog(r,'教俊毅 · 拼一遍',
      '<div class="set-hero">'+artOf('俊毅')+'<div><b>原来是这样！</b><p>'+esc(r.why)+'</p></div></div>'+
      '<div class="coach-bad"><small>原来的写法</small><p lang="'+r.lang+'">'+esc(r.bad)+'</p></div>'+
      '<h3>按顺序选词，教我正确的写法</h3>'+
      '<div class="coach-tiles answered" aria-label="拼好的句子"></div>'+
      '<div class="coach-tiles offered" aria-label="备选词块"></div>'+
      '<p role="status" class="coach-msg">点已选的词可以撤回。</p>'+
      '<div class="coach-actions">'+button('hint','提示','link')+button('reset','重排','link')+button('check','检查','primary')+'</div>')
    tiles(r)
  }
  function tiles(r){
    const words=r.root.querySelector('.answered')
    const offered=r.root.querySelector('.offered')
    words.innerHTML=r.selected.map((k,i)=>button('unpick-'+i,esc(r.offered[k]),'','撤回 '+r.offered[k])).join('')||
      '<small>正确的写法会出现在这里</small>'
    offered.innerHTML=r.order.filter(k=>!r.selected.includes(k)).map(k=>button('word-'+k,esc(r.offered[k]),'')).join('')
    for(const b of [...words.querySelectorAll('button'),...offered.querySelectorAll('button')])
      b.onclick=()=>run(r,()=>handle(r,b.dataset.go))
  }
  function handle(r,action){
    if(r.busy)return
    const [kind,value]=action.split('-'),n=Number(value)
    const msg=r.root.querySelector('[role=status]')
    if(kind==='reason'){
      if(n===r.index)return assemble(r)
      r.alone=false
      r.root.querySelector('[data-go="'+action+'"]').disabled=true
      msg.hidden=false
      msg.textContent='这条解释是给另一个例子的。再看看俊毅写了什么。'
      msg.scrollIntoView({block:'nearest'})
      return
    }
    if(kind==='word'||kind==='unpick'||kind==='reset'){
      if(kind==='word'&&!r.selected.includes(n))r.selected.push(n)
      if(kind==='unpick')r.selected.splice(n,1)
      if(kind==='reset')r.selected=[]
      tiles(r)
      msg.textContent=r.selected.length===r.target.length?'拼好了吗？可以检查了。':'已选 '+r.selected.length+' 个词。'
      return
    }
    if(kind==='hint'||kind==='check'){
      let good=0
      while(good<r.target.length && r.target[good]===r.offered[r.selected[good]])good++
      if(good===r.target.length && r.selected.length===r.target.length){
        if(kind==='check')return finish(r)
        msg.textContent='点「检查」看看结果。'
        return
      }
      r.alone=false
      if(good===r.target.length)msg.textContent='句子末尾多了词，试着撤回。'
      else if(kind==='hint')msg.textContent='第 '+(good+1)+' 个词用 '+r.target[good]+'。本次记为跟提示完成。'
      else msg.textContent=(good?'前 '+good+' 个词都对了，':'')+'再看看第 '+(good+1)+' 个词。'
      msg.scrollIntoView({block:'nearest'})
      return
    }
    if(kind==='next')return start(r.id,n)
    if(kind==='shelf')return shelf()
    if(kind==='read')return learn(r.id)
  }
  async function finish(r){
    r.busy=true
    const before=structuredClone(u)
    try {
      u.confidence=Confidence.teach(u.confidence,r.id,r.index,r.alone)
      markDay('spot')
      await save()
    }catch(e){
      u=before
      all=visibleLessons()
      r.busy=false
      return notice('没有保存进度，请检查本机空间再试一次。')
    }
    if(!current(r))return
    r.busy=false
    refresh()
    tone()
    const clip=echoClip(r.lang,r.good)
    const [,,done,solo]=getRow(r.id)
    const next=Confidence.queue(u.confidence,r.id).find(n=>n!==r.index && !(solo&(1<<n)))
    const follow=next===undefined?button('shelf','再挑一课','primary'):button('next-'+next,'再教一句','primary')
    dialog(r,r.alone?'独立讲清了！':'一起改对了！',
      '<div class="coach-bubble solved">'+artOf('俊毅')+'<div><small>谢谢你，我会说了！</small><p lang="'+r.lang+'">'+esc(r.good)+'</p></div></div>'+
      (clip?'<audio preload="metadata" controls controlslist="nodownload" aria-label="听正确示范" src="'+esc(clip.file)+'"></audio>':'')+
      '<p class="coach-why">'+esc(r.why)+'</p>'+
      '<small>这一课讲过 '+Confidence.num(done)+' 句 · 独立完成 '+Confidence.num(solo)+' / '+Confidence.count(r.id)+' 句</small>'+
      (r.alone?'':button('next-'+r.index,'自己再试一次','soft'))+follow+
      '<details><summary>现在能讲清了吗？更新自评</summary>'+choices(r.id)+'</details>'+
      button('read','回看这堂课','link'))
    wire(r.id,()=>{closeBox()})
  }
  function routeChanged(){
    const r=activity
    if(!r?.root?.isConnected || current(r))return false
    stale()
    return true
  }
  return {rank,filters,filter,showList,row,entry,summary,assess,personal,shelf,start,routeChanged}
})()
