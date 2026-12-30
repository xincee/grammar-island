// Offline dialogue lab. Session state is scoped to the account and learning route.
// DOM and audio listeners only act on the current sheet. No microphone access here.
const SceneRoom = (() => {
  const Study = SceneStudy
  const {current, valid, saveLocal, available, clip, stop, hear, player} = PracticeSession
  const cache = new Map()
  const bookOf = unit => {
    if (!cache.has(unit.id)) cache.set(unit.id, SceneBook.script(unit))
    return cache.get(unit.id)
  }
  const roleID = (book, role) => book.id + '-' + role
  const completedRoles = (s, book) => [0,1].filter(r => s.data.complete[roleID(book,r)]).length
  const unitOf = t => unitById[t.key.split('-')[0]]
  const face = (book, who) => `<span class="sr-face" aria-hidden="true">${unitPerson(unitById[book.id],who)}</span>`
  const pic = book => `<span aria-hidden="true" class="sr-pic" style="background:${unitTint(unitById[book.id])}">${unitPic(unitById[book.id])}</span>`
  const label = () => studyPath() === 'spanish' ? '西班牙语' : routeNames[studyPath()] + '英语'
  const button = (name, text, cls='', attrs='') =>
    `<button type="button" data-sr="${name}" class="${cls}" ${attrs}>${text}</button>`
  const footer = '<p class="sr-note">示范由本机语音合成。实战记录只保存在本机，不计入课程成绩。开口练习由你自己对照。</p>'
  function readState() {
    const books = routeUnits().map(bookOf), session = PracticeSession.start('scenes')
    return {...session,books,data:Study.parse(session.raw,books),
      byKey:new Map(books.flatMap(b => b.turns.map(t => [t.key,t])))}
  }
  function recommend(s) {
    const {books,data} = s
    const open = data.last || Object.keys(data.runs).sort((a,b) => data.runs[b].day.localeCompare(data.runs[a].day))[0]
    if (open) {
      const [id, role] = open.split('-')
      return {book:books.find(b => b.id===id), role:+role, reason:'接着上次练'}
    }
    const tasks = DayVoyage.readDay()
    const candidates = books.filter(b => completedRoles(s,b) === 0)
    const choice = candidates.length ? candidates : books.filter(b => completedRoles(s,b) < 2)
    const planned = choice.find(b => unitById[b.id].lessons.some(id => tasks.done.some(x => x.id === id))) ||
      choice.find(b => unitById[b.id].lessons.some(id => tasks.list.some(x => x.id === id)))
    const book = planned || choice[0] || books[Number(s.day.slice(-2)) % books.length]
    return {book, role:data.complete[book.id+'-1'] ? 0 : 1,
      reason:planned ? '配合今日课程' : choice.length ? '推荐场景' : '再说一遍'}
  }
  function entry(unit, from) {
    if (!available() || !unit || unit.path !== studyPath()) return ''
    const b = bookOf(unit)
    return `<button class="sr-entry" onclick="SceneRoom.open('${b.id}','${from}')">${icon('chat')}
      <span><b>角色实战 · ${esc(b.title)}</b><small>听对方说，换你来接话</small></span>${icon('next')}</button>`
  }
  function reminder() {
    if (!available()) return ''
    const s = readState(), due = Study.queue(s.data,s.day)
    const open = Object.keys(s.data.runs).length
    if (!due.length && !open) return ''
    const {book,role} = recommend(s)
    const title = open ? '继续对话 · ' + book.title : '实战复习 · ' + due.length + ' 句'
    const note = open ? '扮演 ' + book.roles[role] + '，从第 ' + (s.data.runs[roleID(book,role)].marks.length+1) + ' 句接着说' :
      '先练 ' + Math.min(5,due.length) + ' 句，看看还记得吗'
    return `<button class="sr-entry" onclick="SceneRoom.quick()">${icon('chat')}<span><b>${esc(title)}</b>
      <small>${esc(note)}</small></span>${icon('next')}</button>`
  }
  function quick() {
    if (!available()) return
    const s = readState(), {book,role} = recommend(s)
    s.exit = () => go(0)
    if (Object.keys(s.data.runs).length) begin(s, book, role)
    else review(s, Study.queue(s.data,s.day).slice(0,5))
  }
  let shelf
  function hub() {
    if (!available()) return ''
    const s = shelf = readState()
    s.exit = () => go(7)
    const goal = PracticePath.focus()
    const {book,role,reason} = s.featured = goal ? {...goal,book:s.books.find(b=>b.id===goal.unit),goal:true} : recommend(s)
    const due = Study.queue(s.data,s.day), count = s.books.filter(b => completedRoles(s,b)).length
    const run = s.data.runs[roleID(book,role)], steps = Study.keysFor(book,role).length
    const meta = goal ? goal.meta : run ? '接着练第 ' + (run.marks.length+1) + ' 句' : '扮演 ' + book.roles[role] + ' · ' + steps + ' 句'
    return `<div class="sr sr-hub">
      <div class="sr-heading"><div class="pk-heading"><h1>实战对话</h1><small>${esc(label())} · 练过 ${count} / ${s.books.length} 个场景</small></div>
        ${button('pocket',icon('find')+'查一句','pk-shortcut','aria-label="查一句 · 随身用语"')}</div>
      <div class="sr-hero">
        <div class="sr-land">${HarborArt.banner(unitNo(unitById[book.id]) % 4)}${face(book,book.roles[role])}</div>
        <div class="sr-hero-text"><small>${reason} · 第 ${unitNo(unitById[book.id])} 单元</small>
          <h2>${esc(book.title)}</h2><p>${esc(book.scene)}</p>
          <div class="sr-actions">${button('launch',esc(meta)+icon('arrow'),'sr-gold')}
          ${button('switch','换角色','sr-switch')}</div>
        </div>
      </div>
      ${PracticeMix.banner(PracticePath.view())}
      <div class="sr-tools">
        ${MissionRoom.tool()}
        ${button('listenLab',icon('phones')+'<span><b>听力挑战</b><small>听对话做决定</small></span>')}
        ${WordDesk.tool()}
        ${TransferRoom.tool()}
        ${button('due',icon('history') + `<span><b>${due.length ? '复习 '+due.length+' 句' : '接话复习'}</b><small>${due.length ? '先练 '+ Math.min(5,due.length) +' 句' : '查看安排'}</small></span>`)}
        ${button('saved',icon('star') + `<span><b>我的收藏</b><small>${s.data.stars.length ? s.data.stars.length+' 句 · 听和练' : '常用表达'}</small></span>`)}
      </div>
      ${FieldRoom.entry('hub')}
      ${PracticePath.entry()}
      <div class="sr-heading"><h2>全部场景</h2><span>${s.books.length} 个场景 · 每个可换角色</span></div>
      <label class="sr-search"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>
        <input type="search" aria-label="搜索场景、台词或中文意思" placeholder="搜索场景、台词或中文意思" maxlength="80"></label>
      <small id="sr-count" role="status" hidden></small><div class="sr-list"></div>${footer}</div>`
  }
  const norm = s => s.normalize('NFKC').trim().toLowerCase()
  function bindHub() {
    const s = shelf
    if (!available() || !s) return
    const root = s.root = main.querySelector('.sr-hub')
    const input = root.querySelector('input'), {book,role,goal} = s.featured
    const list = () => {
      const q = norm(input.value)
      const books = s.books.filter(b => !q || norm([b.title,b.scene,unitById[b.id].title,
        ...b.turns.flatMap(t=>[t.text,t.zh,t.who])].join(' ')).includes(q))
      root.querySelector('#sr-count').hidden = !q
      root.querySelector('#sr-count').textContent = q ? books.length+' 个结果' : ''
      root.querySelector('.sr-list').innerHTML = books.map(b => {
        const done = completedRoles(s,b), run = [0,1].some(r => s.data.runs[roleID(b,r)])
        const status = run ? '继续练' : done === 2 ? '已练两个角色' : done ? '已练一个角色' : b.turns.length+' 句'
        const hit = q && b.turns.find(t => norm(t.text+' '+t.zh).includes(q))
        return button('pick',pic(b) + `<span><small>第 ${unitNo(unitById[b.id])} 单元 · ${status}</small>
          <b>${esc(b.title)}</b>${hit?'<small>'+esc(hit.text)+'</small>':''}</span>` + icon('next'),'sr-row',`data-book="${b.id}"`)
      }).join('') || '<p>没有找到这个场景。换个词，或清空搜索看看。</p>'
    }
    input.oninput = list
    list()
    bind(s, (action,b) => {
      if (action === 'pick') {
        const selected = s.books.find(x => x.id === b.dataset.book)
        s.exit = () => {
          go(7)
          const search = main.querySelector('.sr-search input')
          if (!search) return
          search.value = input.value
          search.oninput()
          main.querySelector('[data-book="'+selected.id+'"]')?.focus()
        }
        setup(s,selected)
      }
      if (action === 'launch') return goal?PracticePath.resume('hub'):begin(s,book,role)
      if (action === 'switch') setup(s,book)
      if (action === 'due') notebook(s,'due')
      if (action === 'saved') notebook(s,'saved')
      if (action === 'words') WordDesk.open()
      if (action === 'transfer') TransferRoom.open()
      if (action === 'path') PracticePath.open()
      if (action === 'missions') MissionRoom.open()
      if (action === 'pocket') PocketRoom.open()
      if (action === 'listenLab') ListenLab.open()
    })
  }
  function open(id, from) {
    if (!available()) return
    const s = readState(), book = s.books.find(b => b.id === id)
    if (!book) return
    const lessonID = lesson.id, origin = lesson.from
    s.exit = () => {
      if (typeof from==='function') return from()
      if (from === 'unit') return unitOpen(id)
      if (from === 'lesson') return learn(lessonID,origin)
      if (from === 'day') {go(0);return DayVoyage.open()}
      go(7)
    }
    setup(s,book)
  }
  function bind(s, handle) {
    const root = s.root
    root.onclick = e => {
      const b = e.target.closest('button[data-sr]')
      if (!b || b.disabled || !root.isConnected || !valid(s)) return
      handle(b.dataset.sr,b)
    }
  }
  function sheet(s, top, html, back, right='') {
    showPage(pageTop(top,right)+'<div class="sr sr-sheet">'+html+'</div>',back)
    s.root = main.querySelector('.sr-sheet')
  }
  function setup(s,book) {
    const rows = book.roles.map((who,r)=>{
      const id = roleID(book,r), run = s.data.runs[id], size = Study.keysFor(book,r).length
      const state = run ? '继续第 '+(run.marks.length+1)+' / '+size+' 句' :
        (r?'听对方先说':'你先开口')+' · '+size+' 句'+(s.data.complete[id]?' · 练过':'')
      return button('role',face(book,who)+`<span><b>扮演 ${esc(who)}</b><small>${state}</small></span>`+icon('next'),'sr-row',`data-role="${r}"`)
    }).join('')
    sheet(s,'实战对话',`<div class="sr-intro">${pic(book)}<div><h1>${esc(book.title)}</h1><p>${esc(book.scene)}</p></div></div>
      <h2>想演谁？</h2>${rows}
      <div class="sr-line-actions">${button('read',icon('play')+'听整段对话')}${button('listenLab',icon('phones')+'听力挑战')}</div>
      ${button('transfer',icon('plane')+'换个场景说 · 练两句','sr-soft')}
      <p class="sr-note">开口说或打字都可以。遇到不会的句子，先看提示，之后再独立试一次。</p>`,s.exit,label())
    bind(s,(action,b)=>{
      if (action === 'role') begin(s,book,Number(b.dataset.role))
      if (action === 'transfer') TransferRoom.open(book.id,()=>setup(s,book))
      if (action === 'listenLab') ListenLab.open(book.id,()=>setup(s,book))
      if (action === 'read') transcript(s,book,() => setup(s,book))
    })
  }

  const star = (s,t) => {
    const saved = s.data.stars.includes(t.key)
    return button('star',icon('star')+'<span>'+(saved?'已收藏':'收藏')+'</span>','sr-star',
      `data-key="${t.key}" aria-pressed="${saved}" aria-label="${saved?'已收藏':'收藏'} ${esc(t.who)} 的第 ${t.i+1} 句"`)
  }
  function toggleStar(s,b) {
    const key = b.dataset.key, t = s.byKey.get(key)
    if (!t) return
    const stars = s.data.stars
    if (stars.includes(key)) stars.splice(stars.indexOf(key),1)
    else stars.push(key)
    if (!saveLocal(s)) return
    const line = b.closest('[data-line]') || s.root
    b.outerHTML = star(s,t)
    line.querySelector('[data-sr="star"][data-key="'+key+'"]')?.focus({preventScroll:true})
  }
  function row(s,t,meta='',conceal=false) {
    return `<div class="sr-line" data-line="${t.key}">
      <div class="sr-line-head">${face(bookOf(unitOf(t)),t.who)}<b>${esc(t.who)}</b>
        <small>${esc(meta)}</small>${star(s,t)}</div>
      ${conceal?'<p class="sr-zh">'+esc(t.zh)+'</p><details><summary>查看示范</summary><p lang="'+t.lang+'">'+esc(t.text)+'</p></details>':
        '<p lang="'+t.lang+'">'+esc(t.text)+'</p><p class="sr-zh">'+esc(t.zh)+'</p>'}
      <div class="sr-line-actions">${button('listen',icon('play')+'原速')}${button('slow','慢速')}
      ${button('one','练这句'+icon('next'))}</div>${conceal?'':WordDesk.related(unitOf(t),t.src)}</div>`
  }
  function lineClick(s,action,b,back) {
    if (action === 'star') return toggleStar(s,b)
    const t = s.byKey.get(b.closest('[data-line]')?.dataset.line)
    if (!t) return
    if (action === 'one') review(s,[t.key],back)
    if (action === 'listen' || action === 'slow') hear(s,b,t,action === 'slow' ? .75 : 1)
  }
  function transcript(s,book,back) {
    sheet(s,'整段对话',`<h1>${esc(book.title)}</h1><p>${esc(book.scene)}</p>${player}
      <div class="sr-sticky">${button('chain',icon('play')+'连续播放','sr-primary')}
      ${button('role','选角色','sr-soft')}</div>
      ${book.turns.map(t=>row(s,t)).join('')}`,back,label())
    const again = () => transcript(s,book,back)
    bind(s,(action,b) => {
      if (action === 'role') return setup(s,book)
      if (action === 'chain') {
        const play = i => {
          const t = book.turns[i]
          if (!t) return
          const line = s.root.querySelector('[data-line="'+t.key+'"]')
          const r = line.getBoundingClientRect()
          if (r.bottom > innerHeight || r.top < 72) line.scrollIntoView({block:'center'})
          if (hear(s,b,t,1,() => play(i+1),line))
            b.textContent = '停止 · '+(i+1)+' / '+book.turns.length
        }
        return play(0)
      }
      lineClick(s,action,b,again)
    })
  }
  function notebook(s,tab,visible=12) {
    const saved = tab === 'saved', due = Study.queue(s.data,s.day)
    const keys = saved ? [...s.data.stars] : Object.keys(s.data.cards).sort((a,b) =>
      Study.due(s.data.cards[a]).localeCompare(Study.due(s.data.cards[b])))
    const play = saved ? [...keys].sort((a,b)=> (s.data.cards[a]?.day || '').localeCompare(s.data.cards[b]?.day || '')) : due
    const title = saved ? '我的收藏' : '接话复习'
    const note = saved ? '喜欢的表达可以在这里慢听、跟读或遮住原文重练。' :
      due.length ? '先试着独立说出来。用过提示的句子会继续留在复习里。' :
      keys.length ? '今天要复习的都练完了。下次复习在 '+Study.due(s.data.cards[keys[0]])+'。' :
      '每次独立完成后，按 1、3、7、14、30 天的间隔再练。需要提示的句子可以马上重试。'
    sheet(s,'实战对话',`<h1>${title}</h1><p>${note}</p>${player}
      ${play.length ? button('review','开始练习 · '+Math.min(5,play.length)+' 句','sr-primary') : ''}
      ${!keys.length ? '<div class="sr-empty">'+artOf('俊毅')+'<h2>'+(saved?'还没有收藏':'还没有练习记录')+'</h2>'+
        '<p>'+(saved?'在示范句旁点星星，下次就能在这里找到它。':'先选一个角色，听一句，接一句。')+'</p></div>'+
        button('go','去选场景','sr-primary') : '<div class="sr-stack"></div>'}
      ${keys.length>12 ? button('more','显示更多','sr-soft') : ''}${footer}`,
      () => go(7), keys.length + ' 句')
    const again = () => notebook(s,tab)
    let cursor = 0
    function append() {
      const dest = s.root.querySelector('.sr-stack')
      if (!dest) return
      const chunk = keys.slice(cursor,cursor+12)
      dest.insertAdjacentHTML('beforeend',chunk.map(k=>{
        const t = s.byKey.get(k), card = s.data.cards[k]
        return row(s,t,saved ? unitOf(t).talk.title : Study.due(card) <= s.day ? '待复习' : Study.due(card).slice(5)+' 复习',!saved)
      }).join(''))
      cursor += chunk.length
      const more = s.root.querySelector('[data-sr="more"]')
      if (more) more.hidden = cursor >= keys.length
    }
    do { append() } while (cursor < Math.min(keys.length,visible))
    bind(s,(action,b)=>{
      if (action === 'go') return go(7)
      if (action === 'more') {
        const before = cursor
        append()
        s.root.querySelectorAll('.sr-line')[before]?.querySelector('button')?.focus()
        return
      }
      if (action === 'review') return review(s,play.slice(0,5),again)
      lineClick(s,action,b,again)
      if (action === 'star' && saved && current(s)) {
        const y = window.scrollY
        notebook(s,tab,cursor)
        window.scrollTo(0,y)
      }
    })
  }

  function play(id,role,back) {
    if (!available()) return
    const s = readState(), book = s.books.find(b=>b.id===id)
    if (!book || ![0,1].includes(role)) return
    s.exit = back
    begin(s,book,role)
  }
  function dueNow(back) {
    if (!available()) return
    const s = readState()
    s.exit = back
    review(s,Study.queue(s.data,s.day).slice(0,5))
  }
  function begin(s,book,role) {
    const id = roleID(book,role), keys = Study.keysFor(book,role)
    const run = s.data.runs[id] ||= {day:s.day,marks:[],helped:false}
    run.day = s.day
    s.data.last = id
    s.task = {book,id,role,keys,run,back:s.exit}
    const direct = !s.root
    if (!direct && !saveLocal(s)) return
    turn(s)
    if (direct) saveLocal(s)
  }
  function review(s,keys,back=s.exit) {
    if (!keys.length) return back()
    s.task = {keys,run:{marks:[],helped:false},back}
    turn(s)
  }
  function partner(s,t) {
    if (!t) return '<div class="sr-opener">'+icon('chat')+'你先开口，试着说出第一句。</div>'
    const show = s.data.subtitles || !clip(t)
    return `<div class="sr-partner">
      <div class="sr-line-head">${face(bookOf(unitOf(t)),t.who)}<b>${esc(t.who)}</b>
      ${button('caption',show?'收起字幕':'显示字幕','sr-caption-btn','aria-controls="sr-caption" aria-expanded="'+show+'"')}</div>
      <div class="sr-line-actions">${button('partner',icon('play')+'听对方说','sr-listen')}${button('partnerSlow','慢速')}</div>
      <div class="sr-caption" id="sr-caption" ${show?'':'hidden'}><p lang="${t.lang}">${esc(t.text)}</p>
      <p class="sr-zh">${esc(t.zh)}</p></div></div>`
  }
  function turn(s) {
    const {keys,run,back,id} = s.task, index = run.marks.length
    const t = s.byKey.get(keys[index]), book = bookOf(unitOf(t)), prior = book.turns[t.i-1]
    const total = keys.length
    sheet(s,id?'角色实战':'单句练习',`${PracticeMix.meter(s,keys,index)}
      <div class="sr-title"><h1>${esc(book.title)}</h1><p>${esc(book.scene)}</p></div>
      ${player}${partner(s,prior)}
      <div class="sr-turn">
        <div class="sr-line-head">${face(book,t.who)}<b>你 · ${esc(t.who)}</b>${star(s,t)}</div>
        <p class="sr-cue">${esc(t.zh)}</p>
        <div class="sr-reply"></div>
      </div>
      <div class="sr-overview"></div>`,back,s.mix?.count||'第 '+(index+1)+' / '+total+' 句')
    const root = s.root
    const respond = practiceReply(s,t,run,{
      next:s.mix?.next||(index+1 === total ? '看回顾' : '下一句'), finish, button, persist:!!id||!!s.mix,
      extra:() => WordDesk.related(unitOf(t),t.src)
    })
    function finish(mark) {
      Study.rate(s.data,t.key,s.day,mark).mark = mark
      run.marks.push(mark)
      run.helped = false
      if (id && run.marks.length===total) {
        delete s.data.runs[id]
        delete s.data.last
        s.data.complete[id] = s.day
      }
      if (!saveLocal(s)) return
      if (s.mix) return s.mix.done(mark)
      if (run.marks.length < total) return turn(s)
      summary(s)
    }
    bind(s,(action,b)=>{
      if (action === 'star') return toggleStar(s,b)
      if (action === 'partner' || action === 'partnerSlow') return hear(s,b,prior,action==='partner'?1:.75)
      if (action === 'caption') {
        const body = root.querySelector('.sr-caption')
        s.data.subtitles = body.hidden
        body.hidden = !body.hidden
        b.setAttribute('aria-expanded',String(!body.hidden))
        b.textContent = body.hidden?'显示字幕':'收起字幕'
        saveLocal(s)
        return
      }
      respond(action,b)
    })
    if (prior && !u.mute && clip(prior)) hear(s,root.querySelector('[data-sr="partner"]'),prior)
  }
  function summary(s) {
    const {keys,book,role,run,back} = s.task
    const retries = keys.filter((_,i)=>run.marks[i]==='retry')
    const typed = run.marks.filter(m=>m==='typed').length
    const spoken = run.marks.filter(m=>m==='self').length
    const extra = book?.turns.at(-1)
    const tail = extra && extra.role !== role ? extra : null
    const when = keys.map(k=> Study.due(s.data.cards[k])).sort()[0]
    const note = retries.length ? '这 '+retries.length+' 句再练一次，试着不用提示。' :
      '下一次复习在'+(when === date(1)?'明天':when)+'。到时可以从首页接着练。'
    sheet(s,'实战回顾',`<div class="sr-result">${artOf('俊毅')}<div>
      <h1>${book?'演完了，'+esc(book.roles[role])+'！':'练完了 '+keys.length+' 句'}</h1>
      <p>${[spoken?'自评说出 '+spoken+' 句':'',typed?'写对 '+typed+' 句':'',retries.length?'再练 '+retries.length+' 句':''].filter(Boolean).join(' · ')}</p>
      </div></div>${player}
      ${tail?'<h2>听听对方怎么回</h2>'+row(s,tail):''}
      <p>${esc(note)}</p>
      ${retries.length ? button('retry','只练这 '+retries.length+' 句','sr-primary') : ''}
      ${book?button('transfer',icon('plane')+'换个场景说 · 练两句',retries.length?'sr-soft':'sr-primary')+
        button('other','换我演 '+esc(book.roles[1-role]),'sr-soft')+
        button('read',icon('play')+'听完整对话','sr-soft'):''}
      ${button('finish','完成，返回',book||retries.length?'sr-link':'sr-primary')}
      <h2>刚才练过的句子</h2>${keys.map((k,i)=>row(s,s.byKey.get(k),{typed:'写对',self:'自评说出',retry:'再练'}[run.marks[i]])).join('')}
      ${footer}`,back)
    const task = s.task
    const again = () => {s.task=task;summary(s)}
    bind(s,(action,b)=>{
      if (action === 'retry') return review(s,retries,back)
      if (action === 'finish') return back()
      if (action === 'transfer') return TransferRoom.open(book.id,again)
      if (action === 'other') return begin(s,book,1-role)
      if (action === 'read') return transcript(s,book,again)
      lineClick(s,action,b,again)
    })
    if (tail && !u.mute) hear(s,s.root.querySelector('[data-sr="listen"]'),tail)
  }
  function mixed(s) {
    s.task={keys:s.mix.run.keys,run:s.mix.run,back:s.back}
    turn(s)
  }
  return {mixed,hub,bindHub,open,entry,reminder,quick,stop,readState,play,dueNow}
})()
