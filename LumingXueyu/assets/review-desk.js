// A filtered view of due work. Only existing curriculum IDs move into the
// recall queue. The search term, viewport and selected filters stay in memory.
const ReviewDesk=(()=>{
  const Mix=PracticeMix, P=PracticeSession
  const names=Object.keys(Mix.labels)
  const icons={words:'book',scene:'chat',change:'plane',listen:'phones',mission:'fork',field:'paper',pairs:'layers',voicebox:'voice'}
  const button=(a,label,cls='',attr='')=>`<button type="button" data-rd="${a}" class="${cls}" ${attr}>${label}</button>`
  const attr=(field,value)=>'data-'+field+'="'+esc(String(value))+'"'
  const term=text=>CourseFinder.normalize(text).replaceAll(' ','')
  function describe(s,item) {
    const {name,key,due,stage}=item
    const unit=unitById[key.slice(0,3)], source=s[name], data=source.byKey.get(key)
    const mark=source.data.cards[key].mark
    let title,detail
    if (name==='words') {
      title=data.title
      detail=WordCards.labels[data.part]+' · 第 '+(source.list.indexOf(data)+1)+' 张词卡'
    } else if (name==='scene') {
      title=unit.talk.title
      detail='扮演 '+data.who+' · 第 '+(data.i+1)+' 句'
    } else if (name==='change') {
      title=data.title
      detail='换成「'+data.detail+'」'
    } else if (name==='listen') {
      title=data.question
      detail=unit.talk.title+' · '+data.turns.length+' 句'
    } else if (name==='mission') {
      title=data.m.title
      detail='走法 '+(data.path+1)+' · 第 '+(data.step+2)+' 轮'
    } else if (name==='voicebox') {
      title=data.title
      detail=data.from+' → '+data.to
    } else if (name==='field') {
      title=data.item.title
      detail=FieldStudy.steps[data.i]
    } else {
      title=get(data.lesson).v[0]
      detail=unit.title
    }
    const previous=mark==='shown'?'上次看了文字':mark==='miss'?'上次没听懂':!stage?'需要再练':
      mark==='practice'?'第一次复习':Mix.outcomes[mark]||'之前练过'
    const schedule=due<s.day?Number(due.slice(5,7))+' 月 '+Number(due.slice(8))+' 日到期':'今天到期'
    const search=term([title,detail,unit.title,Mix.labels[name],CourseFinder.topic(unit.id),
      name==='words'?data.word+' '+data.meaning:''].join(' '))
    return {...item,title,detail,previous,schedule,search}
  }
  function filter(list,settings) {
    const q=term(settings.query)
    const available=list.filter(x=>(!settings.retry||x.stage===0)&&(!q||x.search.includes(q)))
    const matches=available.filter(x=>!settings.name||x.name===settings.name)
    return {available,matches}
  }
  function open(back=()=>go(7),memo={}) {
    if (!P.available()) return
    const s=PracticePath.view(), day=s.day, mix=Mix.plan(s)
    const settings={query:'',name:'',retry:false,limit:9,...memo}
    const all=Mix.pool(s,day).map(x=>describe(s,x))
    const needs=all.filter(x=>!x.stage).length
    const last=mix.round
    const exit=typeof back==='function'?back:()=>go(7)
    const note=last?mix.choice?'改选会调整当前自选组，已答记录保留。':'可以先单练，原来的进度会保留。':
      needs?'上次需要帮助的有 '+needs+' 项，可以先练这些。':'可以一次练几项，或挑下面的一项单独练。'
    const resume=last?button('resume',icon('history')+(mix.choice?'自选组 · ':'')+mix.label+icon('next'),'rd-resume'):''
    const head=`<div class="rd-title"><div><small>${studyPath()==='spanish'?'西班牙语':routeNames[studyPath()]+'英语'} · 本机</small>
      <h1>${all.length?'待复习 '+all.length+' 项':'今天的复习完成了'}</h1>
      <p>${all.length?note:'学过的内容会按日期回来。'}</p></div>${artOf('章意')}${resume}</div>`
    const toggle=`<div class="rd-kind" role="group" aria-label="按上次表现筛选">
      ${button('all','全部 '+all.length)}${button('retry','需要再练 '+needs)}</div>`
    const body=all.length?`${needs?toggle:''}<label class="sr-search">${icon('find')}
      <input type="search" autocomplete="off" maxlength="80" aria-label="在待复习内容中搜索"
      placeholder="搜主题、场景或词卡" value="${esc(settings.query)}"></label>
      <div class="rd-filters" role="group" aria-label="按练习类型筛选"></div>
      <div class="rd-plan"></div>
      <div class="sr-heading"><h2>挑一项单练</h2><span class="rd-count" role="status"></span></div>
      <div class="rd-list"></div><p class="sr-note">只列出已经到期的内容。需要再练包括看过提示、没答对和自己标记还要练的内容。</p>`:
      `<div class="sr-soft-note">${button('back','完成，返回'+icon('next'),'sr-primary')}</div>`
    showPage(pageTop('自选复习',day.slice(5).replace('-',' / '))+'<div class="sr sr-sheet rd">'+head+body+'</div>',exit)
    const root=s.root=main.querySelector('.rd')
    const el=q=>root.querySelector(q)
    const input=el('input')
    const again=()=>open(exit,settings)
    let rows=[]
    function render() {
      const {available,matches}=filter(all,settings)
      rows=matches
      if (needs) {
        el('[data-rd=all]').setAttribute('aria-pressed',String(!settings.retry))
        el('[data-rd=retry]').setAttribute('aria-pressed',String(settings.retry))
      }
      el('.rd-filters').innerHTML=['',...names].map(name=>{
        const n=name?available.filter(x=>x.name===name).length:available.length
        if (!n && name!==settings.name && name) return ''
        const label=(Mix.labels[name]||'所有类型')+' '+n
        return button('skill',label,'',attr('skill',name)+' aria-pressed="'+(settings.name===name)+'"')
      }).join('')
      const sizes=[...new Set([1,3,5].map(n=>Math.min(n,rows.length)))]
      const plan=el('.rd-plan')
      plan.hidden=!rows.length
      plan.innerHTML=rows.length?sizes.map(n=>button('start','练 '+n+' 项'+(n===sizes.at(-1)?icon('arrow'):''),
        n===sizes.at(-1)?'sr-primary':'sr-soft',attr('size',n))).join(''):''
      el('.rd-count').textContent=rows.length+' 项'
      const links=rows.slice(0,settings.limit).map((item,i)=>{
        const {name,title,detail,previous,schedule,stage}=item
        return button('one',`<i>${icon(icons[name])}</i><span><small>${Mix.labels[name]} · ${esc(detail)}</small>
          <b>${esc(title)}</b><small><em>${esc(previous)}</em> · ${schedule}</small></span>${icon('next')}`,
          'sr-row rd-one'+(!stage?' rd-help':''),attr('row',i))
      }).join('')
      const more=rows.length>settings.limit?button('more','再看 '+Math.min(9,rows.length-settings.limit)+' 项'+icon('down'),'sr-soft'):''
      el('.rd-list').innerHTML=links+more||
        `<div class="sr-empty"><p>这个条件下没有待复习内容。</p>${button('reset','查看全部','sr-soft')}</div>`
    }
    function stillCurrent() {
      for (const part of [s,...names.map(name=>s[name]),mix.s,mix.focus]) {
        part.root=root
        if (!P.valid(part)) return false
      }
      return true
    }
    root.onclick=e=>{
      const b=e.target.closest('button[data-rd]')
      if (!b||!root.isConnected) return
      const {rd,skill,size,row}=b.dataset
      if (rd==='back') return exit()
      if (!stillCurrent()) return
      if (rd==='resume'||rd==='start'||rd==='one') {
        settings.y=scrollY
        settings.focus=rd==='one'?'[data-row="'+row+'"]':rd==='start'?'[data-size="'+size+'"]':'[data-rd=resume]'
        if (rd==='resume') return Mix.open(again)
        const items=rd==='one'?[rows[Number(row)]]:Mix.balance(rows,Number(size))
        if (items.length&&items[0]) Mix.pick(again,items)
        return
      }
      settings.limit=rd==='more'?settings.limit+9:9
      if (rd==='all'||rd==='retry') {
        settings.retry=rd==='retry'
        settings.name=''
      }
      if (rd==='skill') settings.name=skill
      if (rd==='reset') {
        settings.name=''
        input.value=settings.query=''
        settings.retry=false
      }
      render()
      if (rd==='skill') el('[data-skill="'+skill+'"]')?.focus({preventScroll:true})
      if (rd==='more') el('[data-row="'+(settings.limit-9)+'"]')?.focus()
      if (rd==='reset') input.focus()
    }
    if (input) {
      if (!needs) settings.retry=false
      input.oninput=()=>{
        settings.query=input.value
        settings.name=''
        settings.limit=9
        render()
      }
      render()
      if (settings.focus) (el(settings.focus)||input).focus({preventScroll:true})
      if (settings.y) scrollTo(0,settings.y)
    }
  }
  return {open,describe,filter}
})()
