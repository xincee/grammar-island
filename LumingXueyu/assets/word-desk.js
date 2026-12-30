// A context belongs to a particular unit and language. No writing samples or
// microphone data leave this view or enter the profile/teacher grade book.
const WordDesk = (() => {
  const W = WordCards, S = SceneStudy, P = PracticeSession
  const cache = new Map()
  function cards(unit) {
    if (!cache.has(unit.id)) cache.set(unit.id, W.collect(unit,SceneBook.script(unit),ReadLines))
    return cache.get(unit.id)
  }
  function state() {
    const s = P.start('words'), list = routeUnits().flatMap(cards)
    const data = W.parse(s.raw,list,s.day,S)
    return {...s,data,list,byKey:new Map(list.map(c=>[c.key,c])),tab:'all',query:'',unit:'',limit:16}
  }
  const button = (action,text,cls='',attrs='') =>
    `<button type="button" class="${cls}" data-wd="${action}" ${attrs}>${text}</button>`
  const playRow = `<div class="sr-line-actions">${button('hear',icon('play')+'听原句')}${button('slow','慢速')}</div>`
  const route = () => studyPath()==='spanish'?'西班牙语':routeNames[studyPath()]+'英语'
  const source = c => c.title
  const lineLabel = c => '第 '+unitNo(unitById[c.unit])+' 单元 · '+W.labels[c.part]
  const foot = '<p class="sr-note">同一个词在不同场景中可能意思不同。词汇记录按语境保存在本机，不计入课程成绩。</p>'
  function tool() {
    const s = state(), due = S.queue(s.data,s.day)
    const note = s.data.round ? '继续练习' : due.length ? due.length+' 个待复习' : s.list.length+' 张卡'
    return `<button data-sr="words">${icon('book')}<span><b>词汇本</b><small>${note}</small></span></button>`
  }
  function home() {
    if (!P.available()) return ''
    const key = P.start('words')
    if (!key.raw) return ''
    const s = state(), round = s.data.round, due = S.queue(s.data,s.day)
    if (!round && !due.length) return ''
    const title = round?'接着练词汇 · 第 '+(round.marks.length+1)+' / '+round.keys.length+' 张':'词汇复习 · '+due.length+' 张'
    return `<button class="sr-entry" onclick="WordDesk.open('home')">${icon('book')}
      <span><b>${title}</b><small>听原句，选词义或写出缺少的词</small></span>${icon('next')}</button>`
  }
  function unitLink(unit,part) {
    if (!P.available() || unit.path!==studyPath()) return ''
    return `<button class="link wd-open" onclick="WordDesk.open('${part}','${unit.id}')">${icon('book')}打开本单元词汇本${icon('next')}</button>`
  }
  function related(unit,src) {
    if (!P.available() || unit.path!==studyPath()) return ''
    const rows = cards(unit).filter(c=>c.src===src)
    if (!rows.length) return ''
    const {data} = state()
    return `<details class="wd-quick"><summary>本句词汇 · ${rows.length}</summary>${rows.map(c=>
      `<div><span><b lang="${c.lang}">${esc(c.word)}</b>${esc(c.meaning)}</span>
       ${star(data,c,true)}</div>`).join('')}</details>`
  }
  function takeaway(id,part,make) {
    const {list,data}=state()
    const c=list.find(x=>x.unit===id&&x.part===part)
    if (!c) return ''
    const card=data.cards[c.key]
    const tip=!card?'学会这个说法':S.due(card)<=today()?'这张词卡可以再练了':'已练过 · 下次复习 '+S.due(card).slice(5)
    return `<section class="wd-quick wd-take" aria-label="原句词卡">
      <small>词汇本 · ${tip}</small>
      <div><span><b lang="${c.lang}">${esc(c.word)}</b>${esc(c.meaning)}</span>
        ${star(data,c,true)}</div>
      ${make('take',icon('phones')+'遮住短语，听原句填空','sr-soft')}
    </section>`
  }
  // A single recall from a completed lesson should leave any other
  // vocabulary session intact. Persist the result only, never the draft.
  function recall(id,part,back) {
    if (!P.available()) return
    const s=state(),c=s.list.find(x=>x.unit===id&&x.part===part)
    if (!c) return
    P.stop()
    s.back=()=>{
      back()
      const b=main.querySelector('.wd-take .sr-soft')
      b?.scrollIntoView({block:'center'})
      b?.focus({preventScroll:true})
    }
    s.single={day:s.day,keys:[c.key],mode:'spell',marks:[],helped:false}
    draw(s)
  }
  function star(data,c,quick=false) {
    const on = data.stars.includes(c.key)
    const handler = quick ? 'onclick="WordDesk.bookmark(this)"' : 'data-wd="star"'
    return `<button type="button" class="sr-star wd-star" ${handler} data-term="${esc(c.key)}"
      aria-label="${on?'已收藏':'收藏'}词汇 ${esc(c.word)}" aria-pressed="${on}">${icon('star')}${on?'已收藏':'收藏'}</button>`
  }
  function bookmark(b,s=state()) {
    const quick = !s.root
    if (quick) s.root = b.closest('.wd-quick')
    if (!P.valid(s)) return
    const c = s.byKey.get(b.dataset.term)
    if (!c) return
    const stars = s.data.stars
    if (stars.includes(c.key)) stars.splice(stars.indexOf(c.key),1)
    else stars.push(c.key)
    if (!P.saveLocal(s)) return
    const wrapper = b.parentElement
    b.outerHTML = star(s.data,c,quick)
    wrapper.querySelector('.wd-star')?.focus({preventScroll:true})
  }
  function sheet(s,head,content,back,count=route()) {
    showPage(pageTop(head,count)+'<div class="sr sr-sheet wd">'+content+'</div>',back)
    s.root = main.querySelector('.wd')
  }
  function bind(s,fn) {
    const root = s.root
    root.onclick = e => {
      const b = e.target.closest('button[data-wd]')
      if (!b || !root.isConnected || b.disabled || !P.valid(s)) return
      if (b.dataset.wd==='star') return bookmark(b,s)
      fn(b.dataset.wd,b)
    }
  }
  function open(from='hub',unitID) {
    if (!P.available()) return
    const s = state()
    if (unitID && !routeUnits().some(x=>x.id===unitID)) return
    s.unit = unitID || ''
    s.exit = () => {
      if (unitID) return unitOpen(unitID,from)
      go(from==='home'?0:7)
    }
    if (from==='home' && s.data.round) {
      s.back = s.exit
      return draw(s)
    }
    if (from==='home') s.tab='due'
    shelf(s)
  }
  function shelf(s,focus) {
    const due = S.queue(s.data,s.day), active = s.data.round
    const names = {all:'全部',due:'待复习 '+due.length,stars:'收藏 '+s.data.stars.length}
    const anchor = routeUnits().find(x=>desk().plan?.some(id=>x.lessons.includes(id)))?.id
    sheet(s,'实战练习',`<div class="sr-heading"><h1>词汇本</h1><span>练过 ${Object.keys(s.data.cards).length} / ${s.list.length} 张</span></div>
      <div class="wd-plan">
        <div class="wd-plan-head"><div><small>${s.unit?'第 '+unitNo(unitById[s.unit])+' 单元':'今日练习'}</small>
          <h2>${active?'上次练到第 '+(active.marks.length+1)+' / '+active.keys.length+' 张':'把词放回句子里'}</h2></div>${artOf('章意')}</div>
        ${active ? button('resume','接着练'+icon('arrow'),'sr-gold')+
          button('leave','结束这组，保留已答记录','wd-leave') :
          `<p>${due.length?'先复习到期的词，再学新词。':'听一听原句，再试试选词义和拼写。'}</p>
          <div class="wd-modes">${button('mix','练 5 张','sr-gold')}${button('meaning','选词义')}${button('spell','听写')}</div>`}
      </div>
      <div class="wd-filters" role="group" aria-label="筛选词汇">${Object.entries(names).map(([k,name])=>
        button('tab',name,'',`aria-pressed="${s.tab===k}" data-tab="${k}"`)).join('')}</div>
      <label class="wd-unit">单元<select aria-label="按单元筛选"><option value="">全部单元</option>
      ${routeUnits().map(x=>`<option value="${x.id}" ${x.id===s.unit?'selected':''}>${unitNo(x)} · ${esc(x.title)}</option>`).join('')}</select></label>
      <label class="sr-search">${icon('book')}<input type="search" maxlength="80" aria-label="搜索词汇" placeholder="搜单词、短语或中文" value="${esc(s.query)}"></label>
      <div class="sr-heading"><h2>${s.tab==='all'?'语境卡':s.tab==='due'?'待复习':'我的收藏'}</h2><span role="status" id="wd-count"></span></div>
      <div class="wd-list"></div>${button('more','再看 16 张','sr-soft')}${foot}`,s.exit)
    const root = s.root
    const visible = () => {
      const query = W.searchable(s.query)
      const list = s.tab==='all' ? s.list : (s.tab==='due' ? due : [...s.data.stars].reverse()).map(k=>s.byKey.get(k))
      return list.filter(c=>(!s.unit||s.unit===c.unit) && (!query || W.searchable(c.word+' '+c.meaning+' '+source(c)+' '+W.labels[c.part]).includes(query)))
    }
    function redraw() {
      const list = visible()
      root.querySelector('#wd-count').textContent = list.length+' 张'
      if (!active) {
        root.querySelectorAll('.wd-modes button').forEach(b=>b.disabled=!list.length)
        root.querySelector('[data-wd=mix]').textContent='练 '+Math.min(5,list.length)+' 张'
        root.querySelector('.wd-plan p').textContent = !list.length ? '换个筛选条件，再来练习。' :
          s.tab==='all' && !s.unit && !s.query ? (due.length?'先复习到期的词，再学新词。':'听一听原句，再试试选词义和拼写。') : '从当前筛选的 '+list.length+' 张卡中选题。'
      }
      root.querySelector('.wd-list').innerHTML = list.slice(0,s.limit).map(c=>{
        const record = s.data.cards[c.key]
        const tag = !record?'':S.due(record)<=s.day?'待复习':S.due(record)===date(1)?'明天复习':S.due(record).slice(5)+' 复习'
        const title = s.tab==='due' ? c.meaning : c.word
        return button('card',`<span><b lang="${s.tab==='due'?'zh-CN':c.lang}">${esc(title)}</b><small>${esc(source(c))}${tag?' · '+tag:''}</small></span>`+
          (s.data.stars.includes(c.key)?icon('star'):'')+icon('next'),'wd-item',`data-term="${esc(c.key)}"`)
      }).join('') || '<p class="wd-none">'+(s.query||s.unit?'没找到符合条件的词。试试其他单元或关键词。':
        s.tab==='stars'?'遇到想记住的词，可以在词卡、对话或短文里点收藏。':'暂时没有到期的词。可以去「全部」学几个新词。')+'</p>'
      root.querySelector('[data-wd=more]').hidden = s.limit>=list.length
    }
    redraw()
    root.querySelector('input').oninput = e=>{s.query=e.target.value;s.limit=16;redraw()}
    root.querySelector('select').onchange = e=>{s.unit=e.target.value;s.limit=16;redraw()}
    if (focus) [...root.querySelectorAll('.wd-item')].find(b=>b.dataset.term===focus)?.focus()
    bind(s,(action,b)=>{
      if (action==='tab') {
        s.tab=b.dataset.tab
        s.limit=16
        shelf(s)
        s.root.querySelector('[aria-pressed=true]').focus({preventScroll:true})
      }
      if (action==='more') {
        const prev = s.limit
        s.limit+=16;redraw()
        root.querySelectorAll('.wd-item')[prev]?.focus()
      }
      if (action==='card') detail(s,s.byKey.get(b.dataset.term))
      if (action==='resume') {s.back=()=>shelf(s);draw(s)}
      if (action==='leave') {
        s.data.round = null
        if (P.saveLocal(s)) shelf(s)
      }
      if (['mix','meaning','spell'].includes(action) && !active)
        start(s,W.pick(visible(),s.data,s.day,anchor,S),action)
    })
  }
  function highlight(c,hide=false) {
    let piece='',start=0
    for (const [a,b] of c.matches) {
      piece+=esc(c.text.slice(start,a))+(hide?'<span class="wd-gap" aria-label="待填写">____</span>':'<mark>'+esc(c.text.slice(a,b))+'</mark>')
      start=b
    }
    return piece+esc(c.text.slice(start))
  }
  const exampleLine = (c,hide=false)=>`<p class="wd-example" lang="${c.lang}">${highlight(c,hide)}</p>`
  function detail(s,c) {
    const back = () => shelf(s,c.key)
    const d = s.data.cards[c.key], tag = !d?'还没练过':S.due(d)<=s.day?'可以再练一次':'下次复习 · '+S.due(d)
    sheet(s,'词汇本',`<div class="sr-heading"><h1 lang="${c.lang}">${esc(c.word)}</h1>${star(s.data,c)}</div>
      <p class="wd-sense">${esc(c.meaning)}</p>${P.player}
      <div class="sr-line"><small>${esc(lineLabel(c))} · ${esc(source(c))}</small>
        ${exampleLine(c)}<p>${esc(c.zh)}</p>${playRow}</div>
      <p class="sr-note">${tag}</p>
      ${!s.data.round?button('spell','遮住这个词，试着听写','sr-primary'):''}
      ${button('shadow','跟读原句','sr-soft')}${button('return','回到词汇本','sr-link')}`,back)
    bind(s,(action,b)=>{
      if (action==='return') return back()
      if (action==='spell' && !s.data.round) return start(s,[c],'spell')
      if (action==='shadow' && P.clip(c)) return shadowStudio(c.src,c.text,P.clip(c).levels,btn('回到词卡','closeBox()','link'),c.lang)
      listen(s,c,action,b)
    })
  }
  function listen(s,c,action,b) {
    if (action==='slow' || action==='hear') P.hear(s,b,c,action==='slow' ? .75 : 1)
  }

  function warmup(id,back) {
    if (!P.available() || !routeUnits().some(x=>x.id===id)) return
    const s = state()
    s.warm = id
    s.back = back
    if (s.data.warmups[id]) return draw(s)
    const terms = W.preview(cards(unitById[id]))
    const todo = terms.filter(t=>!s.data.cards[t.key]?.stage)
    start(s,todo.length?todo:terms,'mix')
  }
  function due(back) {
    if (!P.available()) return
    const s = state()
    s.exit = s.back = back
    if (s.data.round) return draw(s)
    if (S.queue(s.data,s.day).length) s.tab = 'due'
    shelf(s)
  }
  function start(s,list,mode) {
    if (!list.length) return
    const round = {day:s.day,keys:list.map(c=>c.key),mode,marks:[],helped:false}
    if (s.warm) {
      s.data.warmups[s.warm] = round
      draw(s)
      P.saveLocal(s)
    } else {
      s.back = () => shelf(s)
      s.data.round = round
      if (P.saveLocal(s)) draw(s)
    }
  }
  function draw(s) {
    const r = s.single || s.mix?.run || (s.warm?s.data.warmups[s.warm]:s.data.round), i = r.marks.length, total = r.keys.length, c = s.byKey.get(r.keys[i])
    const spell = r.mode==='spell' || (r.mode==='mix' && (i%2===1 || s.data.cards[c.key]?.stage>0))
    const choices = spell ? [] : shuffled(W.options(c,s.list))
    const marks = c.lang==='es' ? 'áéíóúüñ' : '’'
    const typed = `<label for="wd-answer">写出空缺的词或短语</label>
      <input id="wd-answer" maxlength="100" lang="${c.lang}" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="done">
      <div class="sr-keys">${[...marks].map(k=>button('letter',k,'','aria-label="插入 '+k+'"')).join('')}</div>
      <div class="wd-error" role="status" hidden></div>
      ${button('check','核对拼写','sr-primary')}`
    sheet(s,'词汇本',`${PracticeMix.meter(s,r.keys,i)}
      <h1>${spell?'听原句，补全空缺':'标出的表达是什么意思？'}</h1>${P.player}
      <div class="sr-line wd-question"><small>${esc(lineLabel(c))} · ${esc(source(c))}</small>
        ${exampleLine(c,spell)}${playRow}
      </div>
      <div class="wd-response">${spell ? typed : choices.map((meaning,n)=>button('meaning',esc(meaning),'wd-option','data-index="'+n+'"')).join('')}
        <div class="sr-actions">${button('hint','给点提示','sr-link')}${button('skip','还不会，看解析','sr-link')}</div>
        <div class="sr-hint" role="status" hidden></div>
      </div>`,s.back,s.mix?.count||'第 '+(i+1)+' / '+total+' 张')
    const root = s.root, input=root.querySelector('#wd-answer'), response=root.querySelector('.wd-response')
    let feedback = false
    const helped = () => {r.helped = true; return P.saveLocal(s)}
    const reveal = (ok,text='') => {
      if (feedback) return
      feedback = true
      const mark = !ok || r.helped ? 'retry' : spell?'spell':'meaning'
      r.marks.push(mark)
      r.helped = false
      const next = S.rate(s.data,c.key,s.day,mark)
      if (!s.single && !s.mix && r.marks.length === total) {
        if (s.warm) delete s.data.warmups[s.warm]
        else s.data.round = null
      }
      if (!P.saveLocal(s)) return
      const title = !ok ? '再看一次原句' : mark==='retry'?'改对了，稍后独立试一次':'答对了'
      const when = mark==='retry'?'已加入待复习。':(S.due(next)===date(1)?'明天':S.due(next))+'再复习。'
      root.querySelector('.wd-example').outerHTML=exampleLine(c)
      response.innerHTML=`<div class="sr-line wd-result" tabindex="-1">
        <div class="sr-heading"><h2>${title}</h2>${star(s.data,c)}</div>
        ${!ok && text?'<p class="sr-your">你的答案 · '+esc(text)+'</p>':''}
        <b lang="${c.lang}">${esc(c.word)}</b><p class="wd-sense">${esc(c.meaning)}</p>
        <p>${esc(c.zh)}</p><small>${when}</small></div>
        ${button('next',s.single?'回到本课回顾':s.mix?.next||(r.marks.length===total?'看看这组':'下一张'+icon('next')),'sr-primary')}`
      response.firstElementChild.focus({preventScroll:true})
      response.scrollIntoView({block:'nearest'})
    }
    if (input) {
      input.onkeydown = e => {
        if (e.key==='Enter' && !e.isComposing) {
          e.preventDefault()
          root.querySelector('[data-wd=check]')?.click()
        }
      }
      input.oninput=()=>{root.querySelector('.wd-error').hidden=true}
      root.querySelectorAll('.sr-keys button').forEach(b=>b.onpointerdown=e=>e.preventDefault())
    }
    bind(s,(action,b)=>{
      if (action==='hear' || action==='slow') return listen(s,c,action,b)
      if (feedback) {
        if (action==='next' && s.single) return s.back()
        if (action==='next' && s.mix) return s.mix.done(r.marks[0])
        if (action==='next') r.marks.length===total ? summary(s,r) : draw(s)
        return
      }
      if (action==='skip') return reveal(false,input?.value)
      if (action==='meaning') {
        const choice = choices[Number(b.dataset.index)]
        return reveal(choice===c.meaning,choice)
      }
      if (action==='check') {
        const result = W.spell(c,input.value)
        if (result.ok) return reveal(true)
        if (!result.empty && !helped()) return
        const el = root.querySelector('.wd-error')
        el.hidden = false
        el.textContent = result.note
        input.focus()
        el.scrollIntoView({block:'nearest'})
      }
      if (action==='letter') {
        input.focus()
        if (input.value.length < input.maxLength || input.selectionStart !== input.selectionEnd)
          input.setRangeText(b.textContent,input.selectionStart,input.selectionEnd,'end')
      }
      if (action==='hint' && helped()) {
        const el = root.querySelector('.sr-hint')
        el.hidden=false
        el.textContent = spell ? '意思是「'+c.meaning+'」，开头是 '+c.word[0]+'。' : c.zh
        b.hidden=true
        el.scrollIntoView({block:'nearest'})
      }
    })
    if (!u.mute) P.hear(s,root.querySelector('[data-wd=hear]'),c)
  }
  function summary(s,r) {
    const retry = r.keys.filter((k,i)=>r.marks[i]==='retry').map(k=>s.byKey.get(k))
    const mastery = r.keys.length-retry.length
    const next = r.keys.map(k=>S.due(s.data.cards[k])).sort()[0]
    sheet(s,'词汇回顾',`<div class="sr-result">${artOf('章意')}<div><h1>独立答对 ${mastery} / ${r.keys.length} 张</h1>
      <p>${retry.length?'有 '+retry.length+' 张可以再练一遍。':'下次复习在'+(next===date(1)?'明天':next)+'。'}</p></div></div>
      ${retry.length ? button('retry','只练还不熟的 '+retry.length+' 张','sr-primary') : ''}
      ${button('end','完成，返回',retry.length?'sr-soft':'sr-primary')}
      ${r.keys.map((k,i)=>{
        const c = s.byKey.get(k)
        return `<div class="sr-line"><div class="sr-heading"><small>${esc({meaning:'选对词义',spell:'拼写正确',retry:'待复习'}[r.marks[i]])}</small>
          ${star(s.data,c)}</div>${exampleLine(c)}<p>${esc(c.meaning)}</p></div>`
      }).join('')}`,s.back)
    bind(s,action=>{
      if (action==='retry') start(s,retry,r.mode)
      if (action==='end') s.back()
    })
  }
  return {mixed:draw,tool,open,home,unitLink,related,bookmark,state,warmup,due,takeaway,recall}
})()
