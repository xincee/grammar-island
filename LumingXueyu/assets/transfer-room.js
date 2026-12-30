// Change the learner's goal while keeping a connection to the unit dialogue.
// A worked example, different expressions and two attempts are usable offline.
const TransferRoom = (() => {
  const S = SceneStudy, P = PracticeSession
  const catalog = new Map()
  const pair = unit => {
    if (!catalog.has(unit.id)) {
      const book = SceneBook.script(unit)
      catalog.set(unit.id,[0,1].map(i=>TransferBook.make(book,i)))
    }
    return catalog.get(unit.id)
  }
  const state = () => {
    const s = P.start('transfer'), units = routeUnits()
    const byKey = new Map(units.flatMap(pair).map(t=>[t.key,t]))
    return {...s,units,byKey,data:TransferStudy.parse(s.raw,byKey)}
  }
  const button = (name,text,cls='',attrs='') =>
    `<button type="button" data-tr="${name}" class="${cls}" ${attrs}>${text}</button>`
  const pos = t => '第 '+unitNo(unitById[t.key.split('-')[0]])+' 单元'
  const tag = n => ({retry:'再练一次',self:'自评说出',typed:'独立写出'})[n]
  const prompt = t => esc(t.before)+'<strong>'+esc(t.detail)+'</strong>'+esc(t.after)
  const last = s => s.data.last || Object.keys(s.data.runs)[0]
  const footer = '<p class="sr-note">只核对已收录的表达。开口练习由你自己对照。进度仅保存在本机，不计入课程成绩。</p>'
  function tool() {
    const s = state(), due = S.queue(s.data,s.day)
    const note = last(s) ? '接着练' : due.length ? due.length+' 句待复习' : '自己组句'
    return `<button data-sr="transfer">${icon('plane')}<span><b>换个场景说</b><small>${note}</small></span></button>`
  }
  function bind(s,handler) {
    const root = s.root
    root.onclick = e => {
      const b = e.target.closest('button[data-tr]')
      if (!b || b.disabled || !root.isConnected || !P.valid(s)) return
      handler(b.dataset.tr,b)
    }
  }
  function sheet(s,html,right,back=s.exit) {
    showPage(pageTop('换个场景说',right)+'<div class="sr sr-sheet tr">'+html+'</div>',back)
    s.root = main.querySelector('.tr')
  }
  function open(id,back) {
    if (!P.available()) return
    const s = state()
    s.out = back || (()=>go(7))
    if (id && s.byKey.has(id+'-0')) {
      // Bind the first save to the new sheet instead of a detached caller.
      s.exit = back || (()=>list(s))
      return start(s,id)
    }
    list(s)
  }
  function list(s) {
    const due = S.queue(s.data,s.day), pending = last(s)
    const next = pending || (due.length ? 'review' : s.units.find(u=>pair(u).some(t=>!s.data.cards[t.key]))?.id || s.units[0].id)
    const run = s.data.runs[next]
    const t = s.byKey.get(next==='review' ? (run?.keys[run.marks.length] || due[0]) : next+'-'+(run?.marks.length||0))
    const subtitle = pending ? '接着上次练' : next==='review' ? '先复习 · '+Math.min(5,due.length)+' 句' : '练两句 · '+pos(t)
    const groups = s.units.map(unit=>{
      const [a,b] = pair(unit), run = s.data.runs[unit.id]
      const count = [a,b].filter(x=>s.data.cards[x.key]).length
      const hint = run ? '继续第 '+(run.marks.length+1)+' 句' : count===2?'已练两句':a.detail+' / '+b.detail
      return button('unit',`<span class="sr-pic" aria-hidden="true" style="background:${unitTint(unit)}">${unitPic(unit)}</span>
        <span><small>${pos(a)}</small><b>${esc(a.title)}</b><small>${esc(hint)}</small></span>${icon('next')}`,'sr-row','data-unit="'+unit.id+'"')
    }).join('')
    sheet(s,`<div class="tr-plan"><div class="tr-plan-top">${icon('plane')}<span>${subtitle}</span></div>
      <h1>${esc(t.title)}</h1><p class="sr-cue">${prompt(t)}</p>
      ${button('start',(pending?'继续练':'试着说一句')+icon('arrow'),'sr-primary')}</div>
      ${due.length && next!=='review' ? button('review',icon('history')+'复习 · '+due.length+' 句','sr-soft'):''}
      <div class="sr-heading"><h2>全部任务</h2><span>同一句型，换两种说法</span></div>
      <div class="sr-list">${groups}</div>${footer}`,'练过 '+Object.keys(s.data.cards).length+' / '+s.byKey.size+' 句',s.out)
    s.exit = ()=>list(s)
    bind(s,(action,b)=>{
      if (action === 'start') start(s,next)
      if (action === 'unit') start(s,b.dataset.unit)
      if (action === 'review') start(s,'review')
    })
  }
  function start(s,id) {
    const runs = s.data.runs
    if (id==='review') {
      const due = S.queue(s.data,s.day).slice(0,5)
      if (!runs.review && !due.length) return list(s)
      runs.review ||= {keys:due,marks:[],helped:false}
    } else {
      if (!s.byKey.has(id+'-0')) return
      runs[id] ||= {marks:[],helped:false}
    }
    s.data.last = id
    turn(s,id)
    P.saveLocal(s)
  }
  function turn(s,id) {
    const run = s.mix?.run || s.data.runs[id], keys = run.keys || [id+'-0',id+'-1']
    const index = run.marks.length, t = s.byKey.get(keys[index])
    const next = s.mix?.next || (index+1===keys.length ? '看回顾' : id==='review'?'下一句':'换个条件')
    sheet(s,`${PracticeMix.meter(s,keys,index)}
      ${P.player}<div class="tr-target"><div class="sr-title"><small>${pos(t)} · ${id==='review'?'到期复习':index?'换个条件再试':'新情境'}</small>
      <h1>${esc(t.title)}</h1></div><p class="sr-cue">${prompt(t)}</p></div>
      <div class="sr-turn"><div class="sr-reply"></div></div>${footer}`,s.mix?.count||'第 '+(index+1)+' / '+keys.length+' 句')
    const respond = practiceReply(s,t,run,{
      next, button, attr:'tr', persist:true, compare:TransferStudy.compare,
      hint:`<b>回想原对话</b><p lang="${t.lang}">${esc(t.source.text)}</p><p>${esc(t.source.zh)}</p>
        <p>这次用得上 <strong lang="${t.lang}">${esc(t.terms[0])}</strong></p>
        <div class="sr-line-actions">${button('source',icon('play')+'听原句')}${button('sourceSlow','慢速')}</div>`,
      why:t.tip,
      extra:match=>{
        const other = t.accept.find(a=>a!==t.text && a!==match?.text && !a.startsWith(t.text.split(t.terms[0])[0]))
        return other ? '<div class="tr-alt"><small>还可以这样说</small><p lang="'+t.lang+'">'+esc(other)+'</p></div>' : ''
      },
      finish:mark=>{
        S.rate(s.data,t.key,s.day,mark).mark = mark
        run.marks.push(mark)
        run.helped = false
        const done = run.marks.length===keys.length
        if (done && !s.mix) {
          delete s.data.runs[id]
          s.data.last = ''
        }
        if (!P.saveLocal(s)) return
        if (s.mix) return s.mix.done(mark)
        if (done) summary(s,keys,run.marks)
        else turn(s,id)
      }
    })
    bind(s,(action,b)=>{
      if (action==='source' || action==='sourceSlow') return P.hear(s,b,t.source,action==='source'?1:.75)
      respond(action,b)
    })
  }
  function summary(s,keys,marks) {
    const retry = marks.filter(m=>m==='retry').length
    const stats = ['typed','self','retry'].map(k=>{
      const n = marks.filter(m=>m===k).length
      return n ? tag(k)+' '+n+' 句' : ''
    }).filter(Boolean).join(' · ')
    const day = keys.map(k=>S.due(s.data.cards[k])).sort()[0]
    const note = retry ? '用过提示的句子会留在复习里。再试试，这次独立说。' : '下次复习在'+(day===date(1)?'明天':day)+'。'
    sheet(s,`<div class="sr-result">${artOf('俊毅')}<div><h1>练完 ${keys.length} 句</h1><p>${stats}</p></div></div>
      ${P.player}<p>${esc(note)}</p>${retry?button('retry',s.data.runs.review?'继续未完成的复习':'再练这 '+retry+' 句','sr-primary'):''}
      ${button('finish','完成，返回',retry?'sr-soft':'sr-primary')}
      <h2>刚才练过的情境</h2>
      ${keys.map((key,i)=>{
        const t = s.byKey.get(key)
        return `<div class="sr-line" data-line="${key}"><small>${esc(t.title)} · ${tag(marks[i])}</small>
          <p>${prompt(t)}</p><p lang="${t.lang}">${esc(t.text)}</p>
          <div class="sr-line-actions">${button('hear',icon('play')+'听示范')}${button('slow','慢速')}</div>
        </div>`
      }).join('')}${footer}`,'实战回顾')
    bind(s,(action,b)=>{
      if (action==='finish') return s.exit()
      if (action==='retry') {
        const subset = keys.filter((_,i)=>marks[i]==='retry')
        if (!s.data.runs.review) {
          s.data.runs.review = {keys:subset,marks:[],helped:false}
          return start(s,'review')
        }
        // Keep the learner's unfinished review intact.
        return start(s,'review')
      }
      const t = s.byKey.get(b.closest('[data-line]')?.dataset.line)
      if (t && (action==='hear'||action==='slow')) P.hear(s,b,t,action==='hear'?1:.75)
    })
  }
  function dueNow(back) {
    if (!P.available()) return
    const s = state()
    s.exit = back
    if (!s.data.runs.review && !S.queue(s.data,s.day).length) return back()
    start(s,'review')
  }
  return {mixed:s=>turn(s,'review'),tool,open,state,dueNow}
})()
