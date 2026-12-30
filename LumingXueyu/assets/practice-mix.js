// Each mixed item is assessed by its own notebook. A short-lived host stores
// only curriculum references, assistance flags and results, never a response.
const PracticeMix = (() => {
  const S = typeof SceneStudy==='undefined'?require('./scene-study.js'):SceneStudy
  const labels={words:'词汇',scene:'接话',change:'组句',listen:'听力',mission:'临场应对',field:'生活阅读',pairs:'换一句',voicebox:'听完转告'}
  const names=Object.keys(labels)
  const outcomes={picked:'选对词块',assisted:'参考后补写',filled:'独立补写',found:'找到线索',read:'读懂文字',meaning:'选对词义',spell:'拼写正确',self:'自评说出',typed:'独立写出',slow:'慢速听懂',
    heard:'原速听懂',retry:'需要再练',covered:'已在别处练过'}
  function pool(sets,day) {
    const from=name=>S.queue(sets[name].data,day).map(key=>{
      const card=sets[name].data.cards[key]
      return {name,key,due:S.due(card),stage:card.stage}
    })
    return names.filter(name=>sets[name]).flatMap(from).sort((a,b)=>a.due.localeCompare(b.due)||a.stage-b.stage)
  }
  function balance(available,limit=5) {
    const ranked=available.slice(),queue=[]
    limit=Math.min(5,Math.max(1,Math.trunc(limit)||1))
    // Give every due skill a turn before repeating any one. Prefer a
    // different unit on the next item when there is a choice.
    while (ranked.length && queue.length<limit) {
      const used = new Set(), last=()=>queue.at(-1)?.key.slice(0,3)
      for (;;) {
        let at=ranked.findIndex(x=>!used.has(x.name)&&x.key.slice(0,3)!==last())
        if (at<0) at=ranked.findIndex(x=>!used.has(x.name))
        if (at<0 || queue.length===limit) break
        const [{name,key}]=ranked.splice(at,1)
        used.add(name)
        queue.push({name,key})
      }
    }
    return queue
  }
  const select=(sets,day)=>balance(pool(sets,day))
  function parse(raw,sets,day) {
    if (!raw || raw.length>4000) return
    let x
    try {x=JSON.parse(raw)} catch {return}
    if (x?.v!==1 || x.day!==day || !Array.isArray(x.items) || !x.items.length || x.items.length>5 ||
      !x.items.every(a=>names.includes(a?.name) && sets[a.name]?.byKey.has(a.key) && sets[a.name].data.cards[a.key]) ||
      new Set(x.items.map(a=>a.name+'|'+a.key)).size!==x.items.length ||
      !Array.isArray(x.marks) || x.marks.length>=x.items.length ||
      !x.marks.every(m=>typeof m==='string' && Object.hasOwn(outcomes,m))) return
    const active=x.items[x.marks.length].name
    const voice=active==='voicebox'?(typeof VoiceStudy==='undefined'?require('./voice-study.js'):VoiceStudy).clean(x):null
    return {v:1,day,items:x.items.map(({name,key})=>({name,key})),marks:x.marks,helped:x.helped===true,slow:x.slow===true,
      ...((x.text===true&&active==='field')?{text:true}:{}),
      ...((x.seen===true&&active==='pairs')?{seen:true}:{}),
      ...(x.retake===true?{retake:true}:{}),...(voice||{})}
  }
  // A focused set can interrupt a regular review. Keep the original
  // position and help flags intact. Skip tasks already passed elsewhere.
  function pending(s,sets) {
    const r=parse(s.raw,sets,s.day)
    if (r && r.items.slice(r.marks.length).some(({name,key})=>
      S.due(sets[name].data.cards[key])<=s.day)) return r
  }
  function plan(sets) {
    const home=PracticeSession.start('mix'), focus=PracticeSession.start('mix-choice')
    const regular=pending(home,sets), choice=pending(focus,sets)
    const s=choice?focus:home, round=choice||regular
    const items = round?.items||select(sets,s.day)
    const n = round?.marks.length||0
    return {s,round,regular,focus,choice,items,n,label:round?'继续第 '+(n+1)+' / '+items.length+' 项':'复习 '+items.length+' 项'}
  }
  function banner(sets) {
    const {items,n,round,label}=plan(sets)
    if (!items.length) return ''
    const types=[...new Set(items.slice(n).map(x=>labels[x.name]))].join('、')
    return `<button class="mx-link" onclick="PracticeMix.open('hub')">${icon('history')}
      <span><b>${round?'继续实战复习':'到期复习'} · ${types}</b><small>${n?'前面 '+n+' 项已完成':'优先练到期的内容，每组最多 5 项'}</small></span>
      <span>${label}${icon('next')}</span></button>
      <button class="rd-shortcut" onclick="ReviewDesk.open()">${icon('tune')}自选复习 · 按题型或场景挑选${icon('next')}</button>`
  }
  function open(from,requested,name='mission') {
    if (!PracticeSession.available()) return
    const all=PracticePath.view(), planned=plan(all)
    let {s,round,items}=planned
    const same=(a,b)=>a.name===b.name&&a.key===b.key
    if (requested) {
      const wanted=name===null?requested:requested.map(key=>({name,key}))
      items=[]
      for (const t of wanted) {
        if (!names.includes(t?.name)||!all[t.name].byKey.has(t.key)||items.some(x=>same(x,t))) continue
        const c=all[t.name].data.cards[t.key]
        if (c && S.due(c)<=s.day) items.push({name:t.name,key:t.key})
        if (items.length===5) break
      }
      const rest=round?.items.slice(round.marks.length)
      if (rest && (rest.length!==items.length || rest.some((x,i)=>!same(x,items[i])))) {
        s=planned.focus
        round=undefined
      }
    }
    s.root=main
    s.back=typeof from==='function'?from:()=>go(from==='home'?0:7)
    if (!items.length) return s.back()
    s.data=round||{v:1,day:s.day,items,marks:[],helped:false,slow:false}
    if (PracticeSession.saveLocal(s)) step(s)
  }
  function step(host) {
    const P=PracticeSession, {items,marks}=host.data, index=marks.length
    if (index===items.length) return finish(host)
    const {name,key}=items[index]
    const snapshot=PracticePath.view(),source=snapshot[name]
    const card=source.data.cards[key]
    function done(mark) {
      if (!P.valid(host)) return
      marks.push(mark)
      host.data.helped=host.data.slow=false
      delete host.data.text
      delete host.data.seen
      delete host.data.fact
      delete host.data.send
      if (!P.saveLocal(host)) return
      step(host)
    }
    if (!card || S.due(card)>host.day) return done('covered')
    if (host.name==='mix-choice'&&!host.data.retake) {
      const base=parse(P.start('mix').raw,snapshot,host.day)
      const paused=base?.items[base.marks.length]
      if (paused?.name===name&&paused.key===key)
        for (const prop of ['helped','slow','text','seen','fact','send']) if (base[prop]&&!host.data[prop]) host.data[prop]=base[prop]
    }
    const run={keys:[key],marks:[],helped:host.data.helped,slow:host.data.slow,text:host.data.text,seen:host.data.seen,fact:host.data.fact,send:host.data.send,mode:'mix',order:shuffled([0,1,2])}
    const mix={host,run,back:host.back,done,
      count:'第 '+(index+1)+' / '+items.length+' 项',next:index+1===items.length?'看回顾':'下一项',
      carry() {
        const slow=host.data.slow||!!run.slow
        const helped=host.data.helped||run.helped||run.marks[0]==='retry'||(run.pick!==undefined&&run.pick!==0)
        const text=!!(host.data.text||run.text)
        const seen=!!(host.data.seen||run.seen)
        const note=name==='voicebox'&&(run.fact!==host.data.fact||run.send!==host.data.send)
        if (note) Object.assign(host.data,{fact:run.fact,send:run.send})
        if (!note && slow===host.data.slow && helped===host.data.helped && text===!!host.data.text && seen===!!host.data.seen) return true
        if (seen) host.data.seen=true
        if (text) host.data.text=true
        host.data.slow=slow
        host.data.helped=helped
        return P.saveLocal(host)
      }}
    source.mix=mix
    source.back=source.exit=host.back
    const lib={words:WordDesk,scene:SceneRoom,change:TransferRoom,listen:ListenLab,mission:MissionRoom,field:FieldRoom,pairs:PairRoom,voicebox:VoiceRoom}[name]
    lib.mixed(source)
    host.root=source.root
  }
  function meter(s,keys,index) {
    let note=''
    if (s.mix) {
      const {items,marks}=s.mix.host.data
      keys=items
      index=marks.length
      note='<small class="mx-step">实战复习 · '+labels[items[index].name]+'</small>'
    }
    const lines=keys.map((_,i)=>'<i class="'+(i<index?'done':i===index?'now':'')+'"></i>').join('')
    return '<div class="sr-meter" aria-hidden="true">'+lines+'</div>'+note
  }
  function finish(host) {
    const {items,marks}=host.data
    const left=marks.filter(x=>x==='retry').length
    const self=marks.filter(x=>x==='self').length
    const covered=marks.filter(x=>x==='covered').length
    const all=PracticePath.view()
    const coming=items.map(({name,key})=>all[name].data.cards[key]).filter(Boolean).map(S.due)
      .filter(day=>day>host.day).sort()[0]
    const note=left?'用过提示或还不熟的内容仍会留在复习里。':
      coming?'这组下次复习在'+(coming===date(1)?'明天':coming)+'。':''
    const rows=items.map(({name,key},i)=>{
      const id=key.slice(0,3)
      const title=name==='voicebox'?all.voicebox.byKey.get(key).title:
        name==='pairs'?get(all.pairs.byKey.get(key).lesson).v[0]:
        name==='field'?all.field.byKey.get(key).item.title+' · '+FieldStudy.steps[all.field.byKey.get(key).i]:
        name==='mission'?all.mission.byKey.get(key).m.title+' · 第 '+(Number(key.slice(-1))+2)+' 轮':
        name==='change'?TransferBook.make(SceneBook.script(unitById[id]),+key.slice(-1)).title:
        name==='words'?all.words.byKey.get(key).title:unitById[id].talk.title
      return `<div class="mx-item" data-mark="${marks[i]}"><span>${labels[name]} · ${esc(title)}</span><b>${outcomes[marks[i]]}</b></div>`
    }).join('')
    const summary=['核对通过 '+(items.length-left-self-covered)+' 项',self?'自评说出 '+self+' 项':'',
      covered?'已在别处练过 '+covered+' 项':'',left?'再练 '+left+' 项':''].filter(Boolean).join(' · ')
    showPage(pageTop('实战复习','本组回顾')+`<div class="sr sr-sheet mx-result"><div class="sr-result">
      ${artOf('章意')}<div><h1>完成 ${items.length} 项复习</h1><p>${summary}</p></div></div>
      <div class="sr-line">${rows}</div>
      ${note?'<p class="sr-note">'+note+'</p>':''}
      <button class="sr-primary" data-mx="end">完成，返回</button>
      ${left?'<button class="sr-soft" data-mx="retry">只练这 '+left+' 项</button>':
        all.totalDue?'<button class="sr-soft" data-mx="more">还有 '+all.totalDue+' 项到期 · 再练一组</button>':''}</div>`,host.back)
    host.root=main.querySelector('.mx-result')
    host.root.querySelector('[data-mx=end]').onclick=host.back
    if (!left && all.totalDue) host.root.querySelector('[data-mx=more]').onclick=()=>{
      if (PracticeSession.valid(host)) open(host.back)
    }
    if (left) host.root.querySelector('[data-mx=retry]').onclick=()=>{
      if (!PracticeSession.valid(host)) return
      host.data.items=items.filter((_,i)=>marks[i]==='retry')
      host.data.marks=[]
      host.data.retake=true
      if (PracticeSession.saveLocal(host)) step(host)
    }
  }
  const pick=(from,items)=>open(from,items,null)
  return {select,pool,balance,labels,outcomes,parse,plan,banner,open,pick,meter}
})()
if (typeof module!=='undefined') module.exports=PracticeMix

