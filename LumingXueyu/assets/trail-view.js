// Personal calendar and family summary share definitions. Only the learner can
// drill into a date. A parent sees the aggregate returned from weekly.
const trailText={
  grammar:['语法','做一道语法题','梦颖','请孩子读一句学过的例句，再说说为什么要这样选词。'],
  spot:['找词','看图找主语','丹妮','让孩子指一指谁在做动作。换一个人之后，代词要怎么变？'],
  listen:['听力','听一句，写一个词','老米','关掉字幕听一句，互相说说听到了哪个词，再一起核对。'],
  talk:['对话','接一句话','丹妮','每人扮演一个角色。演完交换角色，再演一遍。'],
  read:['阅读','读短文，做理解题','俊毅','请孩子讲讲短文里发生了什么，再找一句原文当证据。'],
  write:['写作','写几句话','章意','请孩子选一句自己愿意分享的话，试着换个时间或人物再写一次。'],
}
function trailNames(mask){
  return IslandTrail.skills.filter(k=>mask&IslandTrail.bit(k)).map(k=>trailText[k][0])
}
function trailMini(){
  const list=IslandTrail.rows(u,today()),total=IslandTrail.summary(list)
  return '<button class="trail-entry" onclick="trailPage()" aria-label="学习足迹，近七天学习 '+total.active+' 天，查看近二十八天">'+
    '<span><b>学习足迹</b><small>近 7 天学了 '+total.active+' 天</small></span>'+
    '<span class="trail-spark" aria-hidden="true">'+list.map(d=>'<i class="'+(d.active?'done':'')+'">'+(d.active?'✓':'')+'</i>').join('')+'</span>'+icon('next')+'</button>'
}
function trailFamily(data){
  if(!data||!Array.isArray(data.skills)||data.skills.length!==IslandTrail.skills.length||
      ![data.active,...data.skills].every(n=>Number.isInteger(n)&&n>=0&&n<=7))return ''
  const items=IslandTrail.skills.map((k,i)=>[k,data.skills[i]]).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1])
  const advice=items.length?trailText[items[0][0]][3]:''
  return '<section class="trail-family"><small>近 7 天 · 全部路线</small><h3>学习足迹 · '+data.active+' 天</h3>'+
    (items.length?'<div class="trail-tags">'+items.map(([k,n])=>'<span>'+trailText[k][0]+' '+n+' 天</span>').join('')+'</div>'+
      '<small>同一天可练多项，学习天数只记一次。</small><p><b>一起试一试</b>'+advice+'</p>':
      '<p>'+(data.active?'这些学习日没有留下练习分类。':'和孩子选一段喜欢的短文，从听写一个词开始吧。')+'</p>')+'</section>'
}
function trailActions(){
  const en=nowLang()==='en', units=unitList(), current=unitById[unitNext()?.unit]||units[0]
  const resume=unitById[readerPrefs().id]
  const books=readerList(),available=books.find(({x})=>x===resume)||books.find(({x})=>x===current)||books[0]
  const star=books.find(({x})=>{
    const [,saved,solo]=ReadProgress.row(u.reader,x.id)
    return !!(saved&~solo)
  })
  const active=star||available, [,saved,solo]=ReadProgress.row(u.reader,active.x.id)
  const index=Math.max(0,active.lines.findIndex((_,n)=>star?(saved&~solo)&(1<<n):!(solo&(1<<n))))
  const action=(kind,title,run,reason)=>({kind,title,run,reason})
  const due=dueList().length
  const pending=units.find(x=>x===current&&!unitDid(x,'read'))||units.find(x=>!unitDid(x,'read'))||current
  const actions={
    grammar:due?action('grammar','复习到期的语法点',reviewQueue,'今天有 '+due+' 个语法点可以复习。'):
      action('grammar','看一节语法课',()=>learn(current.lessons.find(id=>!u.done[id])??current.lessons[0],'unit'),'第 '+unitNo(current)+' 单元 · '+current.title),
    listen:action('listen',star?'听写收藏的这句':'听一句，写一个词',()=>{
      readerOpen(active.x.id,index,()=>trailPage())
      if(readerCurrent(activeReader)&&activeReader.x.id===active.x.id)readerSpell(activeReader)
    },(star?'收藏里有没独立写对的句子。':'')+'《'+active.x.read.title+'》第 '+(index+1)+' 句'),
    talk:action('talk',en?'去海湾会话馆':'补全一段对话',en?bayMenu:()=>unitOpen(current.id,'talk'),
      en?'先听对方说什么，再想一句合适的回应。':'第 '+unitNo(current)+' 单元 · '+current.title),
    read:action('read','读短文，做理解题',()=>unitOpen(pending.id,'read'),'读《'+pending.read.title+'》，从原文里找答案。'),
    write:action('write',en?'帮章意老师改一封信':'试写几句西班牙语',en?editingMenu:()=>unitOpen(current.id,'write'),
      en?'找出三处需要修改的地方，再换一句练习。':'第 '+unitNo(current)+' 单元 · '+current.title),
  }
  if(en){
    const first=lensCounts().start<8
    actions.spot=action('spot',first?'看图找主语':'在例句里找词',first?()=>lensPrimer(-1,()=>trailPage()):()=>lensDesk(),
      first?'先找谁在做动作，再试试把名字换成代词。':'找出主语和动作，看看两者怎么搭配。')
  }
  const rows=IslandTrail.rows(u,today()), totals=IslandTrail.summary(rows)
  const have=k=>totals.skills[IslandTrail.skills.indexOf(k)]
  const fresh=k=>!(rows.at(-1).mask&IslandTrail.bit(k))
  const order=en?['spot','listen','talk','read','write','grammar']:['listen','talk','read','write','grammar']
  const retry=echoCounts().retry[0]
  if(!star&&retry!=null){
    actions.listen=action('listen','再听一次，选一句',()=>echoPlay(retry,'again'),'上次跟着讲解练过「'+get(retry).v[0]+'」，再听听两句的区别。')
  }
  const first=due&&fresh('grammar')?'grammar':(star||retry!=null)&&fresh('listen')?'listen':
    order.sort((a,b)=>Number(fresh(b))-Number(fresh(a))||have(a)-have(b))[0]
  return {actions,first,totals}
}
function trailCalendar(list,selected){
  const weekdays=[...'日一二三四五六']
  return '<div class="trail-days" role="group" aria-label="近二十八天，选择日期查看记录">'+
    list.slice(0,7).map(r=>'<small aria-hidden="true">'+weekdays[new Date(r.day).getUTCDay()]+'</small>').join('')+
    list.map((r,n)=>{
      const label=shortDay(r.day)+(r.active?'，已学习':'，没有完成记录')
      const current=r.day===selected, today=n===list.length-1
      return '<button class="'+(r.active?'active':'')+'" data-day="'+r.day+'" aria-pressed="'+current+'"'+
        (today?' aria-current="date"':'')+' aria-label="'+label+'" tabindex="'+(current?'0':'-1')+'">'+
        (today?'今':r.day.endsWith('-01')?+r.day.slice(5,7)+'月':+r.day.slice(8))+'<i aria-hidden="true"></i></button>'
    }).join('')+'</div>'
}
function trailDetail(r){
  const names=trailNames(r.mask)
  return '<b>'+shortDay(r.day)+'</b>'+(names.length?'<div class="trail-tags">'+names.map(n=>'<span>'+n+'</span>').join('')+'</div>':
    r.active?'<span>已学习 · 当天未记录分类</span>':'<span>这一天还没有完成记录。</span>')
}
function trailPage(selected=today(),refresh=false){
  const owner=storageKey(),session=sessionKey,route=studyPath(),end=today()
  const valid=()=>owner===storageKey()&&session===sessionKey&&sessionCurrent()&&studyPath()===route
  const rows=IslandTrail.rows(u,end,28), total=IslandTrail.summary(rows)
  const current=rows.find(row=>row.day===selected)||rows.at(-1)
  const {actions,first,totals}=trailActions(),pick=actions[first]
  const mainPart='<div class="trail-board" data-choice="'+current.day+'"><div class="trail-banner">'+
    '<div><small>近 28 天 · 全部路线</small><h1>'+(total.active?'学习了 '+total.active+' 天':'今天从这里开始')+'</h1>'+
    '<p>当前连续 '+streakDays()+' 天</p></div>'+artOf('俊毅')+'</div>'+
    '<section class="trail-paper"><div class="trail-dates"><b>'+rows[0].day.slice(5).replace('-','/')+' – '+end.slice(5).replace('-','/')+'</b>'+
    '<small><i></i>已学习</small></div>'+trailCalendar(rows,current.day)+
    '<div class="trail-detail" role="status">'+trailDetail(current)+'</div></section>'+
    '<section class="trail-pick"><div class="trail-teacher">'+artOf(trailText[first][2])+'<div><small>'+
    (rows.at(-1).active?'今天已完成 · 还想练一会儿？':'今天可以从这里开始')+'</small><b>'+esc(pick.reason)+'</b></div></div>'+
    '<button class="go" data-activity="'+first+'">'+esc(pick.title)+icon('next')+'</button></section>'+
    '<section class="trail-week"><div class="trail-dates"><h2>近 7 天</h2><small>学了 '+totals.active+' 天</small></div>'+
    '<p>同一天可练多项。点选一行，按当前路线继续练习。</p>'+IslandTrail.skills.map((kind,i)=>{
      if(!actions[kind]&&!totals.skills[i])return ''
      const tag=actions[kind]?'button':'div',n=totals.skills[i]
      return '<'+tag+' class="trail-meter" '+(actions[kind]?'data-activity="'+kind+'"':'')+'><b>'+trailText[kind][0]+'</b>'+
        '<span aria-hidden="true"><i style="width:'+Math.round(n*100/7)+'%"></i></span><strong>'+n+' 天</strong>'+
        (actions[kind]?icon('next'):'<small>英语</small>')+'</'+tag+'>'
    }).join('')+'</section>'+
    '<details class="trail-rule"><summary>足迹是怎样记录的？</summary><p>按北京时间，答对课程练习、完成单元任务，或独立完成听写、听辨、找词、会话和改稿等练习，当天就会亮起。只播放示范、收藏或看答案不计入。</p>'+
    '<p>日历包括所有语言和年龄路线。近 28 个学习日只记录日期和练习类别。之前累积的学习天数会保留。课程答题次数、正确率和掌握程度另算。</p>'+
    '<p>开启学习概况分享后，家长周报会显示近七天各项各练了几天，不会展示这份日历。</p></details></div>'
  const before=main.querySelector('.trail-board')
  if(refresh&&before){
    const focused=before.querySelector(':focus'), pos=window.scrollY
    const focus=focused?.dataset.day?'[aria-pressed=true]':focused?.dataset.activity?'[data-activity="'+focused.dataset.activity+'"]':null
    before.outerHTML=mainPart
    if(focus)main.querySelector(focus)?.focus({preventScroll:true})
    window.scrollTo(0,pos)
  }else showPage(pageTop('学习足迹',unitPaths[route]+'路线')+mainPart,()=>go(page))
  const root=main.querySelector('.trail-board')
  const buttons=Array.from(root.querySelectorAll('[data-day]'))
  function choose(button){
    if(!valid()||!root.isConnected)return
    if(today()!==end)return trailPage(button.dataset.day,true)
    for(const b of buttons){
      b.setAttribute('aria-pressed',String(b===button))
      b.tabIndex=b===button?0:-1
    }
    root.dataset.choice=button.dataset.day
    root.querySelector('.trail-detail').innerHTML=trailDetail(rows[buttons.indexOf(button)])
  }
  root.onclick=e=>{
    const button=e.target.closest('button')
    if(!button||!valid()||!root.isConnected)return
    if(button.dataset.day)return choose(button)
    if(button.dataset.activity){
      if(today()!==end)return trailPage(end,true)
      actions[button.dataset.activity]?.run()
    }
  }
  root.onkeydown=e=>{
    const i=buttons.indexOf(e.target)
    if(i<0)return
    const n=({ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-7,ArrowDown:i+7,Home:0,End:buttons.length-1})[e.key]
    if(n===undefined)return
    e.preventDefault()
    if(buttons[n]){choose(buttons[n]);buttons[n].focus()}
  }
}
