// A small, finite conversation: each of the two opening questions leads to
// different information. An incorrect response leaves room for a repair.
const MissionRoom = (() => {
  const P=PracticeSession, B=MissionBook, M=MissionStudy
  const button=(key,text,cls='',attrs='')=>`<button type="button" data-ms="${key}" class="${cls}" ${attrs}>${text}</button>`
  const face=m=>'<span class="sr-face" aria-hidden="true">'+unitPerson(unitById[m.id],m.who)+'</span>'
  const pic=m=>`<span class="sr-pic" aria-hidden="true" style="background:${unitTint(unitById[m.id])}">${unitPic(unitById[m.id])}</span>`
  const text=(row,tag='span')=>'<' +tag+' lang="'+row.lang+'">'+esc(row.text)+'</'+tag+'>'
  const label=s=>s.data.last||Object.keys(s.data.runs)[0]
  const total=s=>Object.keys(s.data.complete).length
  const note='<p class="sr-note">两种开场都可以。对话和走向预先写好，示范为合成语音。可点选或自己写。输入和声音不会保存，不计课程分数。</p>'
  function state() {
    const s=P.start('missions'),list=B.list(studyPath())
    return {...s,list,data:M.read(s.raw,list),byKey:M.turns(list)}
  }
  function status(s,m) {
    const run=s.data.runs[m.id]
    const count=[0,1].filter(i=>s.data.complete[m.id+'-'+i]).length
    return run?(run.retry?'接着改口':'继续第 '+(run.step+2)+' 轮'):
      count===2?'两种走法都试过了':count?'已试 1 种走法':'3 轮对话'
  }
  function tool() {
    const s=state()
    const info=label(s)?'接着上次练':total(s)?'已试 '+total(s)+' 种走法':'试试不同回答'
    return '<button data-sr="missions">'+icon('fork')+'<span><b>临场应对</b><small>'+info+'</small></span></button>'
  }
  function entry(goal) {
    const s=state(),m=B.forGoal(goal)
    return button('goal',icon('fork')+'<span><small>临场应对 · '+status(s,m)+'</small><b>'+esc(m.title)+'</b></span>'+icon('next'),
      'sr-row ms-link','data-pp="mission"')
  }
  function reminder(compact=false) {
    const s=state(),m=s.list.find(x=>x.id===label(s))
    if (!m) return ''
    if (compact) return '<button class="pp-home-due" onclick="MissionRoom.resume()">'+icon('fork')+'接着聊 · '+esc(m.title)+icon('next')+'</button>'
    return `<button class="sr-entry" onclick="MissionRoom.resume()">${icon('fork')}<span>
      <b>临场应对 · ${esc(m.title)}</b><small>${status(s,m)} · ${esc(m.who)} 在等你回复</small></span>${icon('next')}</button>`
  }
  function resume() {
    if (P.available()) open(label(state()),()=>go(0))
  }
  function sheet(s,html,count,handle,back=s.exit) {
    showPage(pageTop('临场应对',count)+'<div class="sr sr-sheet ms">'+P.player+html+'</div>',back)
    const root=s.root=main.querySelector('.ms')
    root.onclick=e=>{
      const b=e.target.closest('button[data-ms]')
      if (!b||b.disabled||!P.valid(s)) return
      const action=b.dataset.ms
      const line=s.media?.get(b.dataset.src)
      if (line && (action==='play'||action==='slow')) return P.hear(s,b,line,action==='slow'?.75:1)
      handle(action,b)
    }
  }
  function open(id,back) {
    if (!P.available()) return
    const s=state()
    s.exit=back||(()=>go(7))
    s.m=s.list.find(m=>m.id===id)
    if (!s.m) return library(s)
    s.back=s.exit
    turn(s)
  }
  function library(s) {
    s.previous=null
    const recent=label(s)
    const rows=s.list.slice().sort((a,b)=>Number(b.id===recent)-Number(a.id===recent)).map(m=>
      button('open',pic(m)+`<span><small>${esc(m.topic)} · ${status(s,m)}</small>
        <b>${esc(m.title)}</b><span>${esc(m.goal)}</span></span>${icon('next')}`,'sr-row ms-row','data-id="'+m.id+'"')).join('')
    sheet(s,`<div class="ms-intro"><div><small>${icon('fork')} 每个任务都有两种走法</small>
      <h1>换句话，看看会怎样</h1>
      <p>听对方怎么回，再决定下一句。没谈妥也可以改口。</p></div>${artOf('俊毅')}</div>
      ${rows}${note}`,'已试 '+total(s)+' / '+s.list.length*2+' 种走法',(action,b)=>{
      const m=s.list.find(x=>x.id===b.dataset.id)
      if (!m) return
      s.m=m
      s.back=()=>open(undefined,s.exit)
      turn(s)
    })
  }
  const audio=(row,slow=false,compact=false)=>button(slow?'slow':'play',slow?'慢速':icon('play')+(compact?'':'听原句'),
    'ms-play','data-src="'+row.src+'"'+(compact?' aria-label="重听'+(row.own?'示范回复':'对方的话')+' '+esc(row.text)+'"':''))
  function incoming(s,row,hide) {
    return `<div class="ms-incoming">${face(s.m)}<div class="ms-bubble">
      <b>${esc(s.m.who)}</b>
      <p class="ms-voice" lang="${row.lang}" ${hide?'hidden':''}>${esc(row.text)}</p>
      ${hide?'<small class="ms-ear">先听一句，再决定怎么回。</small>':''}
      <p class="ms-translation" hidden>${esc(row.zh)}</p>
      <div class="ms-controls">${audio(row)}${audio(row,true)}
      ${hide?button('show','看原文','ms-play'):''}</div></div></div>`
  }
  function mine(row,previous) {
    const typed=previous?.src===row.src
    const original=typed?previous.text:row.text
    const alternate=typed && original!==row.text
    return `<div class="ms-own">${audio(row,false,true)}<div><small>${typed?'你写的':'你的回复 · 示范'}</small>
      <p lang="${row.lang}">${esc(original)}</p>
      ${alternate?'<small class="ms-sample">录音示范 · '+text(row)+'</small>':''}
      <p class="ms-translation" hidden>${esc(row.zh)}</p></div></div>`
  }
  function log(s,lines,caption) {
    if (!lines.length) return ''
    return `<details class="ms-log"><summary>${caption} · ${lines.length} 句</summary>
      ${lines.map(row=>`<div class="ms-exchange">
        <div><small>${row.own?'你 · 示范':esc(s.m.who)}</small>${text(row,'p')}<p class="sr-zh">${esc(row.zh)}</p></div>
        ${audio(row,false,true)}</div>`).join('')}</details>`
  }
  function autoplay(s) {
    if (!u.mute) s.root.querySelector('.ms-incoming [data-ms=play]')?.click()
  }
  function showText(s,action,b) {
    s.root.querySelector('.ms-voice').hidden=false
    s.root.querySelector('.ms-ear')?.remove()
    s.root.querySelector('[data-ms=show]')?.remove()
    if (action==='show') return
    const show=b.getAttribute('aria-expanded')!=='true'
    b.setAttribute('aria-expanded',String(show))
    b.textContent=show?'收起中文':'看中文'
    for (const line of s.root.querySelectorAll('.ms-translation')) line.hidden=!show
    return
  }
  function turn(s,draft='',translated=false) {
    const m=s.m,run=s.data.runs[m.id]
    s.media=new Map(B.lines(m).map(row=>[row.src,row]))
    const path=run&&m.paths[run.path],q=run&&path.steps[run.step]
    const repair=!!run?.retry,round=run?run.step+2:1
    const history=M.transcript(m,run)
    const previous=run?(repair?q.detour:run.step?path.steps[0].reply:path.start):null
    const row=repair?q.effect:run?q.prompt:m.opening
    const earlier=history.slice(0,run&&!repair&&run.errors[run.step]?-4:-2)
    const blind=s.data.blind && !!P.clip(row)
    let options=m.paths.map(p=>p.start)
    if (run) options=run.order[run.step]?[q.detour,q.reply]:[q.reply,q.detour]
    const choices=options.map((opt,i)=>{
      const done=!run&&s.data.complete[m.id+'-'+i]
      return button('say',`<span class="ms-letter" aria-hidden="true">${'AB'[i]}</span><span>${text(opt)}
        <small class="ms-translation" hidden>${esc(opt.zh)}</small>
        ${done?'<small>已走过这条线</small>':''}</span>${icon('next')}`,'ms-option','data-choice="'+i+'"')
    }).join('')
    const mode=button('blind',icon('phones')+(s.data.blind?'先听模式':'先听再看'),'ms-mode',
      'aria-pressed="'+s.data.blind+'"')
    const prompt=repair?`<div class="ms-repair">
        <div class="ms-question"><b>对方听成了什么？</b>${button('translate','看中文','ms-translate','aria-expanded="false"')}</div>
        <p>${esc(q.why)}</p></div>
      ${button('repair','回到刚才，换一句'+icon('arrow'),'sr-primary')}`:
      MissionEditor.render(m,run,s.data.writing,button,choices)
    let editor
    sheet(s,`<section class="ms-task"><div><h1>${esc(m.title)}</h1>${mode}</div><p>${esc(m.goal)}</p></section>
      ${previous?mine(previous,s.previous):''}${incoming(s,row,blind)}
      ${prompt}${log(s,earlier,'回顾前文')}${!run?note:''}`,'第 '+round+' / 3 轮',(action,b)=>{
      if (action==='blind') {
        s.data.blind=!s.data.blind
        const input=s.root.querySelector('#ms-draft')
        const show=s.root.querySelector('[data-ms=translate]').getAttribute('aria-expanded')==='true'
        if (P.saveLocal(s)) turn(s,input?.value,show)
        return
      }
      if (action==='show'||action==='translate') return showText(s,action,b)
      if (action==='repair' && repair) {
        run.retry=false
        if (P.saveLocal(s)) turn(s)
        return
      }
      if (repair) return
      const choice=action==='say'?Number(b.dataset.choice):editor?.(action,b)
      if (choice!==0 && choice!==1) return
      if (action==='say') s.previous=null
      if (!run) {
        M.begin(s.data,m.id,choice,()=>shuffled([0,1])[0])
        if (P.saveLocal(s)) turn(s)
        return
      }
      const result=M.answer(s.data,m.id,choice,s.day)
      if (!result||!P.saveLocal(s)) return
      if (result==='end') finish(s,run)
      else turn(s)
    },s.back)
    if (!repair) editor=MissionEditor.mount(s,run,draft,translated)
    autoplay(s)
  }
  // A delayed check asks for one reply without the original multiple choice.
  // The conversation can be resumed independently of this short review.
  function mixed(s) {
    const {run,done,next,count}=s.mix
    const t=s.byKey.get(run.keys[0]), {m,q,previous}=t
    s.m=m
    s.media=new Map(B.lines(m).map(row=>[row.src,row]))
    const waiting=s.data.cards[t.key].mark==='retry'
    const hide=!!P.clip(q.prompt)&&!u.mute
    let respond
    sheet(s,`${PracticeMix.meter(s,run.keys,0)}
      <section class="ms-task ms-check"><div><h1>${esc(m.title)}</h1>
      ${button('translate','看中文','ms-translate','aria-expanded="false"')}</div>
      <p class="sr-cue">${esc(m.goal)}</p></section>
      ${mine(previous)}${incoming(s,q.prompt,hide)}
      <div class="sr-turn"><small class="ms-remind">${waiting?'上次需要帮助，这次试着自己接话。':'不看选项，你会怎么接话？'}</small>
      <div class="sr-reply"></div></div>
      <p class="sr-note">可以先听，也可以直接看原文。拼词块或借助提示后，这句还会再出现。</p>`,count,(action,b)=>{
      if (action==='translate'||action==='show') return showText(s,action,b)
      respond(action,b)
    })
    respond=practiceReply(s,t,run,{
      button,next,attr:'ms',persist:true,why:q.why,
      hintLabel:'给点提示',hint:esc(MissionReplies.cue(m,t)),
      compare:(_,value)=>{
        const r=MissionReplies.match(m,t,value)
        if (r.index===0) return {ok:true,text:MissionReplies.simplify(value,t.lang)===MissionReplies.simplify(t.text,t.lang)?t.text:value.trim()}
        if (r.index===1) return {note:'对方会这样回答「'+q.effect.zh+'」'+q.why}
        const note=r.note.replace('看提示或改用选项','看提示或直接对照示范')
        return {note,empty:!value.trim()}
      },
      extra:()=>'<small class="ms-meaning">'+esc(q.reply.zh)+'</small>',
      finish:mark=>{
        SceneStudy.rate(s.data,t.key,s.day,mark).mark=mark
        run.marks.push(mark)
        if (P.saveLocal(s)) done(mark)
      }
    })
    autoplay(s)
  }
  function reviewInfo(s,key) {
    const keys=[key+'-0',key+'-1']
    const due=keys.filter(k=>SceneStudy.due(s.data.cards[k])<=s.day)
    if (due.length) {
      const unfinished=PracticeMix.plan(PracticePath.view()).round
      return {keys:due,html:`<div class="ms-repeat"><p>${due.length} 句需要再练，试着不用选项接话。</p>
        ${button('review',icon('history')+(unfinished?'继续上次复习':'现在练这 '+due.length+' 句'),'sr-soft')}</div>`}
    }
    const day=keys.map(k=>SceneStudy.due(s.data.cards[k])).sort()[0]
    return {html:'<p class="sr-note">下次复习在'+(day===date(1)?'明天':day)+'，到时试试不看选项接话。</p>'}
  }
  function finish(s,run) {
    const m=s.m,path=m.paths[run.path],errors=run.errors.filter(Boolean).length
    const result=['两句都接上了','改口一次，顺利办妥','两处误会都解决了'][errors]
    const review=reviewInfo(s,m.id+'-'+run.path)
    const other=1-run.path
    const next=s.data.complete[m.id+'-'+other]?'再试一次':'换一种开场'
    const pairs=path.steps.map((q,i)=>`<div class="ms-recall">
      <small>第 ${i+2} 轮 · ${run.errors[i]?'改口后完成':'顺利接话'}</small>
      <div class="ms-exchange">${text(q.prompt,'p')}${audio(q.prompt,false,true)}</div>
      <details><summary>自己说一遍，再看回复</summary>
      <div class="ms-exchange">${text(q.reply,'p')}${audio(q.reply,false,true)}</div>
      <p class="sr-zh">${esc(q.reply.zh)}</p><p class="sr-why">${esc(q.why)}</p></details></div>`).join('')
    sheet(s,`<div class="sr-result">${artOf('俊毅')}<div><h1>任务完成</h1>
      <p>${esc(m.title)} · ${result}</p></div></div>
      ${s.previous?.src===path.steps[1].reply.src?mine(path.steps[1].reply,s.previous):''}
      ${incoming(s,path.end,false)}<p class="ms-end">${esc(path.end.zh)}</p>
      <div class="sr-actions">${button('done','完成，返回','sr-primary')}${button('other',next+icon('fork'),'sr-soft')}</div>
      ${review.html}<h2>回想刚才的两句</h2>${pairs}
      ${log(s,M.transcript(m,run,true),'回听这次对话')}
      <p class="sr-note">回听用的是示范句。只记录任务完成情况，不评价口语或发音。</p>`,
      '本次回顾',action=>{
        if (action==='done') return s.back()
        if (action==='review') return PracticeMix.open(s.back,review.keys)
        if (action==='other') {s.previous=null;turn(s)}
      },s.back)
    autoplay(s)
  }
  return {tool,state,total,label,entry,reminder,resume,open,mixed}
})()
