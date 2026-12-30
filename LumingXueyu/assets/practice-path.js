// Reuse the practice notebooks to answer "what can I work on next?".
// Only a goal ID and position are saved here. Nothing is added to the
// learner's course plan or the teacher's grade book.
const PracticePath = (() => {
  const P = PracticeSession, G = PracticeGoals, S = SceneStudy
  const route = () => studyPath()==='spanish'?'西班牙语':routeNames[studyPath()]+'英语'
  const button = (action,html,cls='',attrs='') =>
    `<button type="button" data-pp="${action}" class="${cls}" ${attrs}>${html}</button>`
  const flag = () => '<span class="pp-flag">'+icon('flag')+'</span>'
  const art = id => `<span class="sr-pic" style="background:${unitTint(unitById[id])}" aria-hidden="true">${unitPic(unitById[id])}</span>`
  const sceneName = x => unitById[x.unit].talk.title
  const target = () => {
    const s = P.start('goals')
    return {...s,data:G.read(s.raw,studyPath())}
  }
  function view() {
    const s = target()
    s.scene = SceneRoom.readState()
    s.words = WordDesk.state()
    s.change = TransferRoom.state()
    s.listen = ListenLab.state()
    s.mission = MissionRoom.state()
    s.field = FieldRoom.state()
    s.pairs = PairRoom.state()
    s.voicebox = VoiceRoom.state()
    const terms = new Map()
    for (const unit of routeUnits()) terms.set(unit.id,WordCards.preview(s.words.list.filter(c=>c.unit===unit.id)))
    s.paths = G.list(studyPath()).map(g=>G.inspect(g,s.scene.data,s.words.data,s.change.data,id=>terms.get(id)))
    s.active = s.paths.find(x=>x.id===s.data.id)
    const recent = s.active?.items.find(x=>x.unit===s.data.unit)
    if (recent && !recent.done) {
      s.active.current = recent
      const open = [s.words.data.warmups[recent.unit],s.scene.data.runs[recent.roleID],s.change.data.runs[recent.unit]]
      if (open[s.data.step] && !recent.passed[s.data.step]) recent.next = s.data.step
    }
    const sources = [s.scene,s.words,s.change,s.listen,s.mission,s.field,s.pairs,s.voicebox]
    s.counts = sources.map(item=>Object.keys(item.data.cards).length)
    s.due = sources.map(item=>S.queue(item.data,s.day).length)
    s.totalDue = s.due.reduce((a,b)=>a+b,0)
    return s
  }
  function render(s,head,html,back,handle) {
    showPage(pageTop(head,route())+'<div class="sr sr-sheet pp">'+html+'</div>',back)
    const root = s.root = main.querySelector('.pp')
    root.onclick = e => {
      const b = e.target.closest('[data-pp]')
      if (!b || b.disabled || !root.isConnected || !P.valid(s)) return
      // Progress can change in another tab while the goal itself is unchanged.
      // Reload before acting on a stale recommendation.
      for (const item of [s.scene,s.words,s.change,s.listen,s.mission,s.field,s.pairs,s.voicebox]) {
        item.root = root
        if (!P.valid(item)) return
      }
      handle(b.dataset.pp,b)
    }
  }
  const mini = path => path.count+' / '+path.items.length+' 个场景'
  function prompt(path) {
    const x = path.current
    if (!x) return '这组已完成 · 换个目标或回顾练过的场景'
    return ['听词热身','角色接话','换个场景说'][x.next]+' · '+sceneName(x)
  }
  function entry() {
    if (!P.available()) return ''
    const active = target().data.id && view().active
    const title = active ? active.title+' · '+mini(active) : '选一个实用目标'
    const options = G.list(studyPath())
    const note = active ? prompt(active) : options.slice(0,2).map(x=>x.title).join('、')+'等 '+options.length+' 个目标'
    return button('path',flag()+'<span><b>'+esc(title)+'</b><small>'+esc(note)+'</small></span>'+icon('next'),
      'pp-entry','data-sr="path"')
  }
  const fromPage = from => ()=>go(from==='home'?0:from==='stats'?3:7)
  function open(from='hub') {
    if (!P.available()) return
    const s = view()
    const back = typeof from==='function'?from:fromPage(from)
    if (!s.active) return choose(s,back)
    overview(s,s.active,back)
  }
  function choose(s,back) {
    const rows = s.paths.map(g=>{
      const here = g.id===s.data.id
      return button('pick',art(g.items[0].unit)+`<span>
        <small>${here?'当前目标 · ':''}${g.count?mini(g):g.items.length+' 个场景'}</small>
        <b>${esc(g.title)}</b><span>${esc(g.desc)}</span></span>${icon(here?'check':'next')}`,
        'sr-row pp-pick','data-path="'+g.id+'" aria-pressed="'+here+'"')
    }).join('')
    render(s,'实用目标',`<div class="pp-intro"><div><h1>想用${studyPath()==='spanish'?'西语':'英语'}做什么？</h1>
      <p>选一个目标，练词、接话，再换个条件自己说。可以随时换，学过的都会保留。</p></div>${artOf('俊毅')}</div>
      <div class="pp-choices">${rows}</div>
      ${s.active ? button('unpin','先收起目标，保留进度','sr-link') : ''}
      <p class="sr-note">选择只保存在本机，不影响今日课程。</p>`,
      s.active?()=>open(back):back,(action,b)=>{
        if (action==='unpin') {
          s.data = {v:1,id:''}
          if (P.saveLocal(s)) back()
        }
        if (action==='pick') {
          const goal = s.paths.find(g=>g.id===b.dataset.path)
          if (!goal) return
          if (s.data.id!==goal.id) s.data = {v:1,id:goal.id}
          if (!P.saveLocal(s)) return
          s.active = goal
          overview(s,goal,back)
        }
      })
  }
  function overview(s,goal,back,focus) {
    const item = goal.items.find(x=>x.unit===focus) || goal.current || goal.items[0]
    const unit = unitById[item.unit]
    const book = s.scene.books.find(x=>x.id===item.unit)
    const run = s.scene.data.runs[item.roleID], warm = s.words.data.warmups[item.unit], follow = s.change.data.runs[item.unit]
    const activity = [
      ['听词热身',warm ? '接着练第 '+(warm.marks.length+1)+' 张' : '独立答对 '+item.practiced+' / '+item.warm.length+' 张'],
      ['扮演 '+book.roles[item.role],run?'接着说第 '+(run.marks.length+1)+' 句':(item.played?'练过了 · ':'')+'听和说 '+S.keysFor(book,item.role).length+' 句'],
      ['换个场景说',follow?'接着练第 '+(follow.marks.length+1)+' 句':'独立写出或自评说出 '+item.applied+' / 2 句']
    ]
    const tasks = activity.map(([title,note],i)=>{
      const here = i===item.next
      return button('step',`<span class="pp-marker">${item.passed[i]?icon('check'):i+1}</span>
        <span><b>${esc(title)}</b><small>${esc(note)}</small></span>${icon('next')}`,'sr-row pp-step',
        'data-stage="'+i+'"'+(here?' aria-current="step"':'')+(item.passed[i]?' data-done="true"':''))
    }).join('')
    const stages = goal.items.map((x,i)=>button('stage',
      `<span class="pp-marker">${x.done?icon('check'):i+1}</span><span><b>${esc(sceneName(x))}</b>
        <small>${x.done?'已完成':x.started?'已完成 '+x.passed.filter(Boolean).length+' / 3 步':'还没练'}</small></span>${icon('next')}`,
      'sr-row pp-stage','data-unit="'+x.unit+'" aria-pressed="'+(x.unit===item.unit)+'"')).join('')
    const up = item.done && goal.current ? button('forward','接着练 · '+esc(sceneName(goal.current))+icon('next'),'sr-primary') : ''
    render(s,'实用目标',`<div class="pp-cover"><div class="sr-heading"><small>${mini(goal)}</small>${button('choose','换目标','pp-switch')}</div>
      <h1>${esc(goal.title)}</h1>
      <div class="sr-meter" aria-hidden="true">${goal.items.map(x=>'<i class="'+(x.done?'done':item===x?'now':'')+'"></i>').join('')}</div>
      ${goal.done?'<p>这一组练完了。复习时再试试不看原句，直接说出来。</p>':''}</div>
      <div class="sr-intro">${art(item.unit)}<div><small>场景 ${goal.items.indexOf(item)+1} · 第 ${unitNo(unit)} 单元</small>
        <h2>${esc(book.title)}</h2><p>${esc(book.scene)}</p></div></div>
      <div class="pp-steps">${tasks}</div>${up}
      ${button('listen',icon('phones')+'听懂了吗？挑战两段对话','sr-soft')}
      ${MissionRoom.entry(goal)}
      ${goal.done?button('journal','查看实战足迹'+icon('next'),'sr-primary'):''}
      <h2>目标里的场景</h2><div class="pp-steps">${stages}</div>
      <p class="sr-note">每个场景要独立答对热身词卡、演完指定角色，并独立写出或自评说出两句新表达。用过提示的词和新句子需要重练。练习不影响课程分数。</p>`,
      back,(action,b)=>{
        const again = () => open(back)
        if (action==='choose') return choose(s,back)
        if (action==='listen') return ListenLab.open(item.unit,()=>{
          const fresh = view()
          if (fresh.active?.id===goal.id) overview(fresh,fresh.active,back,item.unit)
          else again()
        })
        if (action==='journal') return journal(again)
        if (action==='mission') return MissionRoom.open(goal.mission,()=>{
          const fresh=view()
          if (fresh.active?.id===goal.id) overview(fresh,fresh.active,back,item.unit)
          else again()
        })
        if (action==='forward') return overview(s,goal,back)
        if (action==='stage') return overview(s,goal,back,b.dataset.unit)
        if (action!=='step') return
        const stage=Number(b.dataset.stage)
        s.data = {v:1,id:goal.id,unit:item.unit,step:stage}
        if (P.saveLocal(s)) launch(goal,item,stage,back)
      })
  }
  function launch(goal,item,n,back) {
    const resume = () => {
      if (!P.available()) return
      const s = view()
      if (s.active?.id!==goal.id) return open(back)
      const stay = s.active.items.find(x=>x.unit===item.unit)
      overview(s,s.active,back,stay?.done?undefined:item.unit)
    }
    if (n===0) WordDesk.warmup(item.unit,resume)
    if (n===1) SceneRoom.play(item.unit,item.role,resume)
    if (n===2) TransferRoom.open(item.unit,resume)
  }
  function resume(from) {
    if (!P.available()) return
    const goal = view().active
    if (!goal?.current) return open(from)
    launch(goal,goal.current,goal.current.next,fromPage(from))
  }
  function focus() {
    if (!target().data.id) return
    const goal = view().active
    if (!goal?.current) return
    const x=goal.current
    return {unit:x.unit,role:x.role,reason:goal.title,meta:
      ['听词热身 · '+(x.warm.length-x.practiced)+' 张','扮演 '+SceneBook.script(unitById[x.unit]).roles[x.role],'换个场景说'][x.next]}
  }
  function first() {
    return `<div class="pp-first">
      <button class="card find pp-first-goal" onclick="PracticePath.open('home')">${flag()}
        <span><b>选实用目标</b><small>${esc(G.list(studyPath())[0].title)}等</small></span>${icon('next')}</button>
      ${StartView.home(true)}</div>`
  }
  function home() {
    if (!P.available()) return ''
    const mission = P.start('missions').raw && MissionRoom.reminder(!!target().data.id)
    // Don't construct the entire word index for a brand new learner.
    if (!target().data.id && !['scenes','words','transfer','listen','missions','field','pairs','voicebox'].some(k=>P.start(k).raw)) return mission || ''
    const s = view()
    const message=s.voicebox.byKey.get(s.voicebox.data.last)
    if (message&&!s.active&&!s.totalDue&&!mission) return '<button class="sr-entry" onclick="VoiceRoom.open(\''+message.id+'\',()=>go(0))">'+icon('voice')+
      '<span><b>继续转告 · '+esc(message.title)+'</b><small>接着上次的语音留言练</small></span>'+icon('next')+'</button>'
    const warmup=s.pairs.data.round
    if (warmup && !s.active && !s.totalDue && !mission) return PairRoom.entry('home')
    const pending = [Object.keys(s.scene.data.runs).length,!!s.words.data.round,Object.keys(s.change.data.runs).length,!!ListenLab.pending(s.listen)]
    const stages = pending.map((item,i)=>!!(item||s.due[i]))
    const mix = PracticeMix.plan(s)
    if (!s.active && !s.totalDue && mission) return mission
    if (!s.active && !mission && !s.due[4] && !s.due[5] && !s.due[6] && !s.due[7] && !mix.round && stages.filter(Boolean).length<=1) {
      if (stages[0]) return SceneRoom.reminder()
      if (stages[1]) return WordDesk.home()
      if (!stages[2] && !stages[3]) return mission || ''
    }
    const count = s.totalDue
    if (s.active && !s.active.done) {
      const title=s.active.title+' · '+s.active.count+'/'+s.active.items.length
      const text=s.active.current.started?'接着练':'开始练'
      return `<div class="pp-home">
        <div><button class="sr-entry" onclick="PracticePath.open('home')">${icon('flag')}
        <span><b>${esc(title)}</b><small>${esc(prompt(s.active))}</small></span></button>
        <button class="pp-resume" onclick="PracticePath.resume('home')">${text}${icon('arrow')}</button></div>
        ${mission||''}
        ${count?`<button class="pp-home-due" onclick="PracticeMix.open('home')">实战待复习 ${count} 项 · ${mix.label}${icon('next')}</button>`:''}</div>`
    }
    if (!count && !pending.some(Boolean)) return mission ? MissionRoom.reminder() : ''
    if (count && mission) return `<div class="pp-home">
      <div>${MissionRoom.reminder()}</div>
      <button class="pp-home-due" onclick="PracticeMix.open('home')">实战待复习 ${count} 项 · ${mix.label}${icon('next')}</button></div>`
    if (count) return `<button class="sr-entry" onclick="PracticeMix.open('home')">${icon('history')}
      <span><b>实战复习 · ${count} 项</b><small>${mix.round?mix.label:'先练 '+mix.items.length+' 项，随时可以停下来'}</small></span>${icon('next')}</button>`
    const title = '继续实战'
    const note = pending.some(Boolean)?'有未完成的练习，从上次停下的地方继续':'看看词汇、对话、组句和听力的安排'
    return `<button class="sr-entry" onclick="PracticePath.journal('home')">${icon('history')}
      <span><b>${title}</b><small>${note}</small></span>${icon('next')}</button>`
  }
  function expressions(s) {
    return [...Object.values(s.change.data.cards),...Object.values(s.voicebox.data.cards),...Object.entries(s.field.data.cards)
      .filter(([key])=>key.endsWith('-2')).map(([,card])=>card)]
  }
  function metrics(s) {
    const n = Object.keys(s.scene.data.complete).length
    const independent = expressions(s).filter(c=>c.stage).length
    return `<div class="pp-counts"><div><b>${s.counts[1]}</b>练过词卡</div>
      <div><b>${n}</b>演过角色</div><div><b>${independent}</b>独立表达</div></div>`
  }
  function panel() {
    if (!P.available()) return ''
    const s = view()
    return `<section class="pp-panel"><div class="sr-heading"><h2>实战足迹</h2><span>${esc(route())} · 本机</span></div>
      ${metrics(s)}
      <button class="soft" onclick="PracticePath.journal('stats')">${s.totalDue?'待复习 '+s.totalDue+' 项':'查看明细和实用目标'}${icon('next')}</button></section>`
  }
  function journal(from='stats') {
    if (!P.available()) return
    const s = view(), back = typeof from==='function'?from:fromPage(from)
    const spoken = expressions(s).filter(c=>c.stage&&c.mark==='self').length
    const typed = expressions(s).filter(c=>c.stage&&c.mark==='typed').length
    const notes = [s.scene,s.words,s.change,s.listen,s.mission,s.field,s.pairs,s.voicebox].map(({data},i)=>{
      const due = s.due[i]
      const next = Object.values(data.cards).map(S.due).sort()[0]
      return due?'现在可练 '+due+' 项':next?'下次复习 '+next:'第一次练'
    })
    const understood = Object.values(s.listen.data.cards).filter(c=>ListenBook.independent(c.mark)).length
    const labels = ['角色对话','词汇本','换个场景说','听力挑战 · 听懂 '+understood+' 段']
    const icons = ['chat','book','plane','phones']
    const runs = [s.scene.data.last || Object.keys(s.scene.data.runs)[0],s.words.data.round,
      s.change.data.last || Object.keys(s.change.data.runs)[0],ListenLab.pending(s.listen)]
    const rows = labels.map((label,i)=>button('activity',
      `<span class="pp-flag">${icon(icons[i])}</span><span><b>${label}</b>
      <small>${runs[i]?'继续上次练习'+(s.due[i]?' · '+notes[i]:''):notes[i]}</small></span>${icon('next')}`,'sr-row','data-area="'+i+'"')).join('')
    const active = s.active
    const mix = PracticeMix.plan(s)
    const missions=s.mission
    const progress=MissionRoom.label(missions)?'继续上次任务':'已试 '+MissionRoom.total(missions)+' / '+missions.list.length*2+' 种走法'
    const taskLabel=progress+(s.counts[4]?' · '+notes[4]:'')
    const changes = Object.entries(s.change.data.cards).sort((a,b)=>b[1].day.localeCompare(a[1].day))
    const examples = changes.slice(0,4).map(([key,c])=>{
      const t = s.change.byKey.get(key)
      return `<div class="sr-line" data-line="${key}"><small>${esc(t.title)} · ${c.day.slice(5)} · ${{typed:'独立写出',self:'自评说出',retry:'需要再练'}[c.mark]}</small>
        <p>${esc(t.before+t.detail+t.after)}</p><details><summary>回想后看示范</summary><p lang="${t.lang}">${esc(t.text)}</p>
        <div class="sr-line-actions">${button('audio',icon('play')+'听示范')}${button('again','练这组')}</div></details></div>`
    }).join('')
    render(s,'实战足迹',`${P.player}<h1>练习概况</h1>${metrics(s)}
      <p class="sr-note">独立表达包括打字核对通过 ${typed} 句、自己对照说出 ${spoken} 句。每个情境只按最近一次记录统计，同一句反复练不累加。</p>
      ${button('path',flag()+'<span><b>'+esc(active?active.title:'选一个实用目标')+'</b><small>'+
        esc(active?mini(active):'从生活场景开始练')+'</small></span>'+icon('next'),'sr-row')}
      <div class="sr-heading"><h2>练习与复习</h2><span>${s.totalDue?'待复习 '+s.totalDue+' 项':'没有到期任务'}</span></div>
      ${s.totalDue?'<div class="rd-cta">'+button('mix',icon('history')+mix.label+icon('next'),'sr-primary')+button('choose',icon('tune')+'自选复习','sr-soft')+'</div>':''}
      <div class="pp-steps">${rows}
        ${button('missions',icon('fork')+'<span><b>临场应对</b><small>'+taskLabel+'</small></span>'+icon('next'),'sr-row ms-link')}
        ${button('field',icon('paper')+'<span><b>生活阅读 · 已完成 '+s.counts[5]/3+' / '+s.field.list.length+' 份</b><small>'+notes[5]+'</small></span>'+icon('next'),'sr-row ms-link')}
        ${button('pairs',icon('layers')+'<span><b>换一句 · 已练 '+s.counts[6]+' / '+s.pairs.list.length+' 组</b><small>'+(s.pairs.data.round?'继续上次热身':notes[6])+'</small></span>'+icon('next'),'sr-row ms-link')}
      ${button('voicebox',icon('voice')+'<span><b>听完转告 · 已练 '+s.counts[7]+' / '+s.voicebox.list.length+' 条</b><small>'+(s.voicebox.data.last?'继续上次留言':notes[7])+'</small></span>'+icon('next'),'sr-row ms-link')}</div>
      ${PracticeCalendar.render(s)}
      ${examples?'<h2>最近练过的表达</h2>'+examples:''}
      <p class="sr-note">实战记录保存在本机，和老师的课程成绩分开。口语由自己对照，不评发音分数。</p>`,back,(action,b)=>{
        const again = ()=>journal(back)
        if (action==='date') return PracticeCalendar.select(s,b)
        if (action==='mix') return PracticeMix.open(again)
        if (action==='choose') return ReviewDesk.open(again)
        if (action==='field') return FieldRoom.shelf(again)
        if (action==='pairs') return PairRoom.quick(again)
        if (action==='voicebox') return VoiceRoom.shelf(again)
        if (action==='missions') return MissionRoom.open(MissionRoom.label(missions),again)
        if (action==='path') return open(again)
        const task = s.change.byKey.get(b.closest('[data-line]')?.dataset.line)
        if (action==='audio' && task) return P.hear(s,b,task)
        if (action==='again' && task) return TransferRoom.open(task.key.split('-')[0],again)
        if (action!=='activity') return
        const area = Number(b.dataset.area)
        if (area===0) {
          if (runs[0]) {
            const [id,role] = runs[0].split('-')
            return SceneRoom.play(id,Number(role),again)
          }
          if (s.due[0]) return SceneRoom.dueNow(again)
          return go(7)
        }
        if (area===1) return WordDesk.due(again)
        if (area===3) return ListenLab.open(undefined,again)
        if (runs[2] && runs[2]!=='review') return TransferRoom.open(runs[2],again)
        if (runs[2] || s.due[2]) return TransferRoom.dueNow(again)
        return TransferRoom.open(undefined,again)
      })
  }
  return {open,entry,home,panel,journal,first,resume,focus,view}
})()
