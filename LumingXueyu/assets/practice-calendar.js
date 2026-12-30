// Read-only forecast from the practice notebooks. Count each task
// once, including overdue tasks in today. Never infer a streak or a score.
const PracticeCalendar=(()=>{
  const S=typeof SceneStudy==='undefined'?require('./scene-study.js'):SceneStudy
  const labels={words:'词汇',scene:'接话',change:'组句',listen:'听力',mission:'临场应对',field:'生活阅读',pairs:'换一句',voicebox:'听完转告'}
  function plan(sets) {
    const start=Date.parse(sets.day)
    const days=Array.from({length:7},(_,i)=>{
      const d=new Date(start+i*86400000)
      const date=d.toISOString().slice(0,10)
      return {date,caption:i===0?'今天':i===1?'明天':'周'+'日一二三四五六'[d.getUTCDay()],items:[]}
    })
    let total=0,again=0,week=0,overdue=0,next=''
    for (const name of Object.keys(labels)) {
      if (!sets[name]) continue
      for (const [key,card] of Object.entries(sets[name].data.cards)) {
        if (!S.validCard(card)) continue
        const due=S.due(card)
        // Reaching stage two requires a successful return on another
        // study day. Stage four must include the seven-day interval.
        total++
        if (card.stage>=2) again++
        if (card.stage>=4) week++
        if (due<sets.day) overdue++
        if (due>days[6].date) {
          if (!next||due<next) next=due
          continue
        }
        const row=due<=sets.day?days[0]:days.find(d=>d.date===due)
        row.items.push({name,key})
      }
    }
    const current=days.findIndex(d=>d.items.length)
    return {days,current,total,again,week,overdue,next}
  }
  const pretty=d=>Number(d.slice(5,7))+' 月 '+Number(d.slice(8))+' 日'
  function describe(s,forecast,index) {
    const {items,date}=forecast.days[index]
    if (!items.length) return '<b>'+pretty(date)+'</b><p>目前没有排到这一天的复习。</p>'
    const counts=Object.entries(labels).map(([name,title])=>{
      const n=items.filter(x=>x.name===name).length
      return n?'<span>'+title+' '+n+'</span>':''
    }).join('')
    const titles=[...new Set(items.map(({name,key})=>{
      if(name==='voicebox')return s.voicebox.byKey.get(key).title
      if(name==='pairs')return get(s.pairs.byKey.get(key).lesson).v[0]
      if(name==='field')return s.field.byKey.get(key).item.title
      if(name==='mission')return s.mission.byKey.get(key).m.title
      if(name==='change')return s.change.byKey.get(key).title
      const unit=unitById[key.slice(0,3)]
      return name==='words'?s.words.byKey.get(key).title:unit.talk.title
    }))]
    const extra=titles.length>3?'等 '+titles.length+' 个主题':''
    const past=index===0&&forecast.overdue?' · 含之前 '+forecast.overdue+' 项':''
    return `<b>${pretty(date)} · ${items.length} 项${past}</b>
      <div class="pc-types">${counts}</div>
      <p>${esc(titles.slice(0,3).join('、')+extra)}</p>`
  }
  function render(s) {
    const f=plan(s)
    if (!f.total) return ''
    s.forecast=f
    const {again,week,current,days}=f
    const progress=again ?
      '有 '+again+' 项隔天再练也通过了。'+(week?'其中 '+week+' 项隔了至少 7 天又通过一次。':'')+'统计包含开口自评。':
      '同一天多练几遍，只算一次。隔天复习通过后，会在这里看到变化。'
    const top=Math.max(1,...days.map(d=>d.items.length))
    const bars=days.map(({date,caption,items},i)=>`<button type="button" data-pp="date" data-index="${i}"
      aria-pressed="${current===i}" aria-controls="pc-summary" aria-label="${caption} ${items.length} 项，${pretty(date)}">
      <span>${caption}</span><b>${items.length}</b>
      <i aria-hidden="true" style="--bar:${items.length?Math.max(10,Math.round(items.length/top*100)):0}%"></i></button>`).join('')
    return `<section class="pc" aria-labelledby="pc-title"><div class="sr-heading">
      <h2 id="pc-title">接下来 7 天</h2><span>按当前进度预计</span></div>
      ${current<0?'<p>未来 7 天没有到期项目。下次复习在 '+f.next+'。</p>':
        '<div class="pc-week" role="group" aria-label="按日期查看复习内容">'+bars+'</div>'+
        '<div id="pc-summary" role="status">'+describe(s,f,current)+'</div>'}
      <small>${progress}</small></section>`
  }
  function select(s,b) {
    const i=Number(b.dataset.index)
    if (!s.forecast?.days[i]) return
    for (const node of s.root.querySelectorAll('[data-pp=date]')) node.setAttribute('aria-pressed',String(node===b))
    s.root.querySelector('#pc-summary').innerHTML=describe(s,s.forecast,i)
  }
  return {plan,render,select}
})()
if (typeof module!=='undefined') module.exports=PracticeCalendar
