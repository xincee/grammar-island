// Everyday documents use the same route ownership, playback and scheduling
// as the other practice areas. Never write the learner's answer into storage.
const FieldRoom = (() => {
  const P=PracticeSession, B=FieldBook, F=FieldStudy, S=SceneStudy
  const act=(name,body,cls='',attrs='')=>`<button type="button" data-fr="${name}" class="${cls}" ${attrs}>${body}</button>`
  const control=(s,name)=>s.root.querySelector('[data-fr="'+name+'"]')
  const route=()=>studyPath()==='spanish'?'西班牙语':routeNames[studyPath()]+'英语'
  const title=i=>F.steps[i]
  const star=(s,id)=>act('star',icon('star'),'fr-star','aria-pressed="'+s.data.stars.includes(id)+'" aria-label="收藏这份材料"')
  const lines=m=>[...m.rows,m.update,m.reply]
  const norm=value=>String(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[\s.’'¿¡。？！,，?!]/g,'')
  const index=m=>norm([m.title,m.source,m.find,m.tip,m.question,m.why,m.explain,B.kinds[m.kind],
    ...lines(m).flatMap(t=>[t.text,t.zh])].join(' '))
  function state() {
    const s=P.start('field'),list=B.list(routeUnits())
    return {...s,list,data:F.read(s.raw,list),byKey:F.turns(list)}
  }
  function display(s,left,right,html,back,click) {
    showPage(pageTop(left,right)+'<div class="sr sr-sheet fr">'+P.player+html+'</div>',back)
    const root=s.root=main.querySelector('.fr')
    root.onclick=e=>{
      const b=e.target.closest('button[data-fr]')
      if (!b || b.disabled || !root.isConnected || !P.valid(s)) return
      const a=b.dataset.fr
      if (a==='star') {
        const id=s.item.id, i=s.data.stars.indexOf(id)
        if (i<0) s.data.stars.push(id)
        else s.data.stars.splice(i,1)
        if (P.saveLocal(s)) {
          b.setAttribute('aria-pressed',String(i<0))
          if (!s.warned) notice(i<0?'已收藏，可在生活阅读里找到。':'已取消收藏。')
        }
        return
      }
      if (a==='line') return P.hear(s,b,lines(s.item)[Number(b.dataset.n)],1)
      if (a==='play'||a==='slow') {
        const source=lines(s.item)
        const play=i=>{
          const n=Number(b.dataset.start||0)+i
          const row=root.querySelector('[data-line="'+n+'"]')
          const next=i+1<Number(b.dataset.length)?()=>play(i+1):null
          P.hear(s,b,source[n],a==='slow'?.76:1,next,row)
        }
        play(0)
        return
      }
      click(a,b)
    }
  }
  const thumb=FieldArt.thumb
  const guide={primary:'k06',middle:'j07',senior:'s08',adult:'a08',spanish:'e07'}
  function pick(s) {
    const next=s.list.find(m=>m.id===s.data.last)
    const preferred=s.list.find(m=>m.id===guide[studyPath()])
    return next||[preferred,...s.list].find(m=>m&&!F.finished(s.data,m.id))||preferred||s.list[0]
  }
  const where=from=>typeof from==='function'?from:()=>go(from==='hub'?7:from==='library'?1:0)
  function entry(from,id) {
    if (!P.available()) return ''
    const s=state(), item=id?s.list.find(m=>m.id===id):pick(s)
    if (!item) return ''
    const x=F.progress(s,item.id), kind=B.kinds[item.kind]
    const run=id?`FieldRoom.open('${id}','unit')`:from==='home'&&x.run?`FieldRoom.open('${item.id}','home')`:`FieldRoom.shelf('${from}')`
    return `<button class="sr-entry fr-link" onclick="${run}">${icon('paper')}<span>
      <b>${x.run?'继续阅读':'生活阅读'} · ${esc(item.title)}</b><small>${x.run?x.label+' · '+title(x.run.marks.length):
        id?kind+' · 找线索、听消息、回一句':s.list.length+' 份材料 · 看懂原文，听懂变化'}</small></span>${icon('next')}</button>`
  }
  function shelf(from,q={}) {
    if (!P.available()) return
    const s=state(), m=pick(s)
    if (!m) return
    const back=where(from), active=F.progress(s,m.id)
    const memo=Object.assign({filter:'all',query:'',y:0,id:''},q)
    const done=s.list.filter(t=>F.finished(s.data,t.id)).length
    const tags=[['all','全部'],['new','未完成'],['due','待复习'],['stars','收藏']]
    const options=tags.map(([key,label])=>act('tag',label,'','data-tag="'+key+'" aria-pressed="'+(key===memo.filter)+'"')).join('')
    const data=s.list.map(m=>({m,p:F.progress(s,m.id),search:index(m)}))
    const label=active.run?'接着学 · 第 '+(active.run.marks.length+1)+' 步':active.done?'再读一次':'开始练习'
    display(s,'生活阅读',route(),`<div class="fr-hero"><div><small>已完成 ${done} / ${s.list.length} 份</small>
        <h1>${esc(m.title)}</h1><p>先读${B.kinds[m.kind]}，再听变化。</p>
        ${act('open',label+icon('arrow'),'sr-gold','data-item="'+m.id+'"')}</div>${thumb(m.id)}</div>
      ${VoiceRoom.entry()}
      <label class="sr-search">${icon('find')}<input aria-label="搜索生活阅读" placeholder="搜主题、原文或中文意思" type="search" maxlength="80" autocomplete="off" value="${esc(memo.query)}"></label>
      <div class="fr-tabs" role="group" aria-label="筛选生活阅读">${options}</div>
      <div class="sr-heading"><h2>按单元学习</h2><span class="fr-count" role="status"></span></div>
      <div class="sr-list fr-list"></div>
      <p class="sr-note">材料为模拟示例，内容和合成语音待教师审核。记录保存在本机，不计入课程成绩。</p>`,back,(a,b)=>{
        if (a==='tag'||a==='clear') {
          memo.filter=b.dataset.tag||'all'
          if (a==='clear') memo.query=input.value=''
          for (const t of s.root.querySelectorAll('[data-tag]')) t.setAttribute('aria-pressed',String(t.dataset.tag===memo.filter))
          list()
          if (a==='clear') input.focus()
        }
        if (a==='open') {
          memo.y=window.scrollY
          memo.id=b.classList.contains('sr-row')?b.dataset.item:''
          open(b.dataset.item,()=>shelf(back,memo))
        }
      })
    const voice=s.root.querySelector('[data-voice-entry]')
    if (voice) voice.onclick=()=>{
      if (!P.valid(s)) return
      memo.y=scrollY
      VoiceRoom.shelf(()=>shelf(back,memo))
    }
    const input=s.root.querySelector('input')
    const list=()=>{
      const match=norm(memo.query)
      const items=data.filter(({p,search})=>({all:true,new:!p.done,due:p.due,stars:p.star})[memo.filter]&&(!match||search.includes(match)))
      s.root.querySelector('.fr-count').textContent=items.length+' 份'
      s.root.querySelector('.fr-list').innerHTML=items.map(({m,p})=>act('open',
        thumb(m.id)+`<span><small>第 ${unitNo(unitById[m.id])} 单元 · ${B.kinds[m.kind]}${p.star?' · 已收藏':''}</small>
        <b>${esc(m.title)}</b><small>${p.label}</small></span>${icon('next')}`,'sr-row','data-item="'+m.id+'"')).join('')||
        '<div class="sr-empty"><p>'+(match?'没有匹配的材料，试试更短的词。':memo.filter==='stars'?'点材料标题旁的星标，就能在这里找到它。':
        memo.filter==='due'?'今天没有到期的阅读练习。':'这条路线的材料已经全部练过。')+'</p>'+act('clear','查看全部材料','sr-soft')+'</div>'
    }
    input.oninput=()=>{memo.query=input.value;list()}
    list()
    if (memo.id) s.root.querySelector('.sr-row[data-item="'+memo.id+'"]')?.focus({preventScroll:true})
    if (memo.y) window.scrollTo(0,memo.y)
  }
  function open(id,from) {
    if (!P.available()) return
    const s=state()
    s.item=s.list.find(t=>t.id===id)
    if (!s.item) return
    s.back=from==='unit'?()=>unitOpen(id):where(from)
    s.run=F.begin(s.data,id)
    s.root=main
    if (P.saveLocal(s)) step(s)
  }
  function mixed(s) {
    const {item,i}=s.byKey.get(s.mix.run.keys[0])
    s.item=item
    s.run=s.mix.run
    s.at=i
    step(s)
  }
  function mark(line) {
    const i=line.text.indexOf(line.phrase)
    if (!line.phrase || i<0) return esc(line.text)
    return esc(line.text.slice(0,i))+'<mark>'+esc(line.phrase)+'</mark>'+esc(line.text.slice(i+line.phrase.length))
  }
  function tools(start,n,label) {
    const range=`data-start="${start}" data-length="${n}"`
    return act('play',icon('play')+label,'sr-listen',range)+act('slow','慢速','',range)
  }
  const audioBtn=(i,label)=>act('line',icon('play'),'fr-audio','data-n="'+i+'" aria-label="听'+label+'"')
  function paper(m,choose=false,translated=false) {
    const rows=m.rows.map((line,i)=>{
      const label='第 '+(i+1)+' 行', letter=String.fromCharCode(65+i)
      const inside=`<span class="fr-letter">${letter}</span><span><span lang="${line.lang}">${choose?esc(line.text):mark(line)}</span>
        <small class="fr-zh" ${translated?'':'hidden'}>${esc(line.zh)}</small></span>`
      return `<div class="fr-line" data-line="${i}">
        ${choose?act('pick',inside,'fr-pick','data-idx="'+i+'"'):'<div class="fr-pick">'+inside+'</div>'}
        ${audioBtn(i,label)}</div>`
    }).join('')
    return `<div class="fr-paper fr-${m.kind}"><div class="fr-head">${icon(({mail:'mail',pass:'ticket',chat:'chat',plan:'clock'})[m.kind]||'paper')}
      <b lang="${m.lang}">${esc(m.source)}</b><span>${B.kinds[m.kind]}</span></div>${rows}</div>`
  }
  const aside=m=>`<details class="fr-original"><summary>查看原材料</summary>${paper(m)}</details>`
  function header(s,i) {
    const {item:m,mix}=s
    const track=F.steps.map((label,j)=>`<span ${j===i?'aria-current="step"':j<i?'class="fr-done"':''}>
      <i>${j<i?icon('check'):j+1}</i>${label}</span>`).join('')
    const path=mix?PracticeMix.meter(s,mix.run.keys,0):'<div class="fr-track" aria-label="学习步骤">'+track+'</div>'
    return `<div class="fr-intro"><div class="sr-heading"><h1>${esc(m.title)}</h1>${star(s,m.id)}</div>${path}</div>`
  }
  function step(s) {
    const {item:m,run:r,mix}=s
    const i=mix?s.at:r.marks.length
    if (i===2) return respond(s)
    const hear=i===1
    if (hear) {
      if (!r.order) r.order=shuffled([0,1,2])
      if (s.data.silent||u.mute||!P.clip(m.update)) r.text=true
    }
    const prompt=hear?m.question:m.find
    const options=hear?r.order.map((k,j)=>act('pick','<span class="fr-letter">'+String.fromCharCode(65+j)+'</span>'+esc(m.choices[k]),
      'fr-option','data-idx="'+k+'"')).join(''):''
    const ready=!!(r.text||r.solved)
    const content=hear?`<div class="fr-update">
        <div class="fr-owner">${artOf('丹妮')}<span><b>收到新消息</b><small>${m.lang==='es'?'西班牙语':'英语'} · ${Math.ceil((P.clip(m.update)?.levels.length||0)/25)} 秒</small></span>
        ${act('mode',s.data.silent?'已用文字':'免听模式','fr-mode','aria-pressed="'+s.data.silent+'"')}</div>
        <div class="sr-line-actions">${act('listen',icon('phones')+'听消息','sr-listen')+act('slower','慢速')+act('script',ready?'收起原文':'看原文','','aria-expanded="'+ready+'"')}</div>
        <div class="fr-message" ${ready?'':'hidden'}><p lang="${m.lang}">${esc(m.update.text)}</p>
          ${act('zh','看中文','fr-translate','aria-expanded="false"')}<p class="fr-zh" hidden>${esc(m.update.zh)}</p></div>
      </div>
      <div class="fr-decide" ${ready?'':'hidden'}>${options}</div>
      <small class="fr-wait" role="status" ${ready?'hidden':''}>听完消息或打开原文，就可以选择答案。</small>`:
      paper(m,true)+`<div class="sr-line-actions fr-controls">${tools(0,3,'连听')+act('zh','看中文','','aria-expanded="false"')}</div>`
    display(s,mix?'实战复习':'生活阅读',mix?mix.count:'第 '+(i+1)+' / 3 步',
      header(s,i)+`<div class="fr-task"><b>${hear?'根据新消息选择':'点一句，找出依据'}</b><h2>${esc(prompt)}</h2></div>${content}
        <div class="fr-feedback" tabindex="-1" role="status" hidden></div>
        ${act('next',(mix?mix.next:hear?'回一句':'接收新消息')+icon('arrow'),'sr-primary','hidden')}
        ${hear?aside(m):''}`,s.back,handle)
    let enabled=ready
    function unlock() {
      if (!P.current(s)) return
      enabled=true
      s.root.querySelector('.fr-decide').hidden=false
      s.root.querySelector('.fr-wait').hidden=true
    }
    const right=hear?0:m.clue
    const feedback=s.root.querySelector('.fr-feedback')
    function feedbackFor(k,focus=true) {
      const ok=k===right
      const opts=s.root.querySelectorAll('[data-fr=pick]')
      for (const opt of opts) {
        const selected=Number(opt.dataset.idx)===k
        opt.disabled=ok
        opt.classList.toggle('fr-wrong',selected&&!ok)
        opt.classList.toggle('fr-right',selected&&ok)
        if (!hear && selected && ok) opt.querySelector('[lang]').innerHTML=mark(m.rows[k])
        if (selected) opt.querySelector('.fr-letter').textContent=ok?'✓':'×'
        else opt.querySelector('.fr-letter').textContent=String.fromCharCode(65+(hear?r.order.indexOf(Number(opt.dataset.idx)):Number(opt.dataset.idx)))
      }
      const note=ok?(hear?m.why:m.tip):hear?'再听一遍，或打开原文对照。重点看哪条信息发生了变化。':
        '这一行的意思是「'+m.rows[k].zh+'」再找找能回答问题的那一句。'
      feedback.hidden=false
      feedback.classList.toggle('fr-correct',ok)
      feedback.innerHTML=`<b>${ok?hear?'判断正确':'找到了':hear?'再想一想':'换一行试试'}</b><p>${esc(note)}</p>`
      if (ok) {
        if (hear) {
          s.root.querySelector('.fr-message').hidden=false
          control(s,'script').setAttribute('aria-expanded','true')
          control(s,'script').textContent='收起原文'
        } else s.root.querySelector('[data-line="'+right+'"] .fr-zh').hidden=false
        control(s,'next').hidden=false
      }
      if (focus) {
        feedback.focus({preventScroll:true})
        ;(ok?control(s,'next'):feedback).scrollIntoView({block:'nearest'})
      }
    }
    if (r.solved) feedbackFor(right,false)
    function handle(a,b) {
      if (a==='listen'||a==='slower') {
        if (!r.solved && a==='slower') {
          r.slow=true
          if (!P.saveLocal(s)) return
        }
        P.hear(s,b,m.update,a==='slower'?.76:1,unlock)
        return
      }
      if (a==='script'||a==='mode') {
        const text=s.root.querySelector('.fr-message'), show=text.hidden
        if (a==='mode') {
          s.data.silent=!s.data.silent
          b.textContent=s.data.silent?'已用文字':'免听模式'
          b.setAttribute('aria-pressed',String(s.data.silent))
          if (!s.data.silent) {
            P.saveLocal(s)
            if (!s.warned) notice('下一份材料会先听消息。')
            return
          }
          P.stop()
          if (!s.warned) notice('接下来的消息会直接显示文字。')
        }
        const visible=a==='mode'||show
        if (visible && !r.solved) r.text=true
        if (!P.saveLocal(s)) return
        text.hidden=!visible
        control(s,'script').textContent=visible?'收起原文':'看原文'
        control(s,'script').setAttribute('aria-expanded',String(visible))
        if (visible) unlock()
        return
      }
      if (a==='zh') {
        const show=b.getAttribute('aria-expanded')!=='true'
        if (show&&!r.solved) {
          r.helped=true
          if (!P.saveLocal(s)) return
        }
        for (const el of s.root.querySelectorAll(hear?'.fr-message .fr-zh':'.fr-line .fr-zh')) el.hidden=!show
        b.textContent=show?'收起中文':'看中文'
        b.setAttribute('aria-expanded',String(show))
        if (show&&!r.solved&&!s.warned) notice('已用中文提示，稍后可再练这一步。')
        return
      }
      if (a==='pick'&&!r.solved) {
        const k=Number(b.dataset.idx)
        if ((hear&&!enabled)||![0,1,2].includes(k)) return
        P.stop()
        F.choice(r,i,k===right)
        if (P.saveLocal(s)) feedbackFor(k)
        return
      }
      if (a==='next'&&r.solved) {
        if (mix) return mixedDone(s,r.solved)
        if (F.advance(r)&&P.saveLocal(s)) step(s)
      }
    }
  }
  function mixedDone(s,mark) {
    const {run,done}=s.mix
    if (run.helped) mark='retry'
    if (!F.rate(s.data,s.item.id,s.at,mark,s.day)) return
    run.marks.push(mark)
    if (P.saveLocal(s)) done(mark)
  }
  function respond(s) {
    const {item:m,run:r,mix}=s
    let answer
    display(s,mix?'实战复习':'生活阅读',mix?mix.count:'第 3 / 3 步',
      header(s,2)+`<div class="fr-task"><b>用${m.lang==='es'?'西班牙语':'英语'}回应</b><h2 class="sr-cue">${esc(m.reply.zh)}</h2></div>
      <details class="fr-original"><summary>回看刚才的新消息</summary>
        <div class="fr-context" data-line="3"><p lang="${m.lang}">${esc(m.update.text)}</p>${audioBtn(3,'新消息')}</div></details>
      <div class="sr-turn"><div class="sr-reply"></div></div>
      <p class="sr-note">打字只核对已收录的说法，其他表达可以对照示范。口语由你自己判断。</p>`,
      s.back,(a,b)=>answer(a,b))
    answer=practiceReply(s,m.reply,r,{
      attr:'fr',button:act,next:mix?mix.next:'看回顾',persist:true,why:m.explain,
      compare:(_,draft)=>F.compare(m,draft),
      finish:mark=>{
        if (mix) return mixedDone(s,mark)
        const result=F.finish(s.data,m.id,mark,s.day)
        if (result && P.saveLocal(s)) finish(s,result)
      }
    })
  }
  function finish(s,marks) {
    const m=s.item
    const i=s.list.findIndex(x=>x.id===m.id)
    const next=s.list.slice(i+1).concat(s.list.slice(0,i)).find(x=>!F.finished(s.data,x.id))
    const pending=marks.flatMap((a,j)=>a==='retry'?[F.key(m.id,j)]:[])
    const future=marks.map((_,j)=>S.due(s.data.cards[F.key(m.id,j)])).filter(d=>d>s.day).sort()[0]
    const count=s.list.filter(t=>F.finished(s.data,t.id)).length
    const part=marks.map((mark,j)=>`<div data-result="${mark}"><small>${title(j)}</small><b>${F.labels[mark]}</b></div>`).join('')
    const notes=lines(m).map((t,j)=>`<div class="fr-recap" data-line="${j}"><div>
      <small>${j===4?'回复示范':j===3?'新消息':j===m.clue?'原文线索':'原文'}</small>
      <p lang="${t.lang}">${mark(t)}</p><p class="sr-zh">${esc(t.zh)}</p></div>${audioBtn(j,j===4?'回复示范':j===3?'新消息':'原文第 '+(j+1)+' 行')}</div>`).join('')
    const detail=`<details class="fr-original"><summary>回顾关键用法</summary>
      <p>${esc(m.tip)}</p><p>${esc(m.why)}</p><p>${esc(m.explain)}</p></details>`
    const fresh=()=>{
      const x=state()
      x.item=m
      x.back=s.back
      const updated=marks.map((mark,i)=>mark==='retry'?x.data.cards[F.key(m.id,i)]?.mark||mark:mark)
      if (updated.every((_,i)=>x.data.cards[F.key(m.id,i)])) finish(x,updated)
      else x.back()
    }
    const active=pending.filter(k=>S.due(s.data.cards[k])<=s.day)
    const dateLabel=future===date(1)?'明天':future
    const later=future?(active.length?'其余项目':'')+dateLabel+'复习。':''
    display(s,'生活阅读','已完成 '+count+' / '+s.list.length+' 份',
      `<div class="sr-heading"><h1>${esc(m.title)}</h1>${star(s,m.id)}</div>
      <div class="fr-final"><div class="fr-outcomes">${part}</div>
        <p>${active.length?'现在可以重练 '+active.length+' 步。':'三步都完成了。'}${later}</p></div>
      ${active.length?act('retry','重练这 '+active.length+' 步'+icon('arrow'),'sr-primary'):''}
      ${act('voice',icon('voice')+'再听一条 · '+esc(VoiceBook.byID.get(m.id).title),'sr-soft')}
      ${next?act('on','下一份 · '+esc(next.title)+icon('next'),active.length?'sr-soft':'sr-primary'):''}
      <div class="sr-actions">${act('back','完成，返回','sr-link')+act('again','再练一遍','sr-link')}</div>
      ${WordDesk.takeaway(m.id,'field',act)}
        <h2>从原文到回复</h2><div class="sr-line-actions">${tools(0,5,'连听五句')}</div>${notes}${detail}`,s.back,(a)=>{
        if (a==='retry') return PracticeMix.open(fresh,active,'field')
        if (a==='take') return WordDesk.recall(m.id,'field',fresh)
        if (a==='voice') return VoiceRoom.open(m.id,fresh)
        if (a==='back') return s.back()
        if (a==='again') return open(m.id,s.back)
        if (a==='on'&&next) return open(next.id,s.back)
      })
  }
  return {state,open,shelf,mixed,entry,index,norm}
})()
