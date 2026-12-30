// Practice a message from one person and a report to someone else.
// There is no delivery service, recording or speech recognizer here.
const VoiceRoom=(()=>{
  const P=PracticeSession, B=VoiceBook, V=VoiceStudy, S=SceneStudy
  const button=(a,label,cls='',attr='')=>`<button type="button" class="${cls}" data-vb="${a}" ${attr}>${label}</button>`
  const btn=(s,a)=>s.root.querySelector('[data-vb="'+a+'"]')
  const route=()=>studyPath()==='spanish'?'西班牙语':routeNames[studyPath()]+'英语'
  const nextLabel=r=>r.send?'转告':r.fact?'核对要点':'听留言'
  const grade=c=>V.results[c.mark]
  function state() {
    const s=P.start('voicebox')
    s.list=B.list(routeUnits())
    s.byKey=new Map(s.list.map(m=>[m.id,m]))
    s.data=V.read(s.raw,s.list)
    return s
  }
  function next(s) {
    const last=s.data.last
    const suggested={primary:'k06',middle:'j07',senior:'s03',adult:'a08',spanish:'e07'}[studyPath()]
    return s.byKey.get(last||S.queue(s.data,s.day)[0])||
      (!s.data.cards[suggested]&&s.byKey.get(suggested))||
      s.list.find(m=>!s.data.cards[m.id])||s.list[0]
  }
  function entry() {
    if (!P.available()) return ''
    const s=state(),m=next(s)
    if (!m) return ''
    const r=s.data.runs[m.id]
    return `<button type="button" class="vb-entry" data-voice-entry>
      ${icon('voice')}<span><b>${r?'继续转告':'听完转告'} · ${esc(m.title)}</b>
      <small>${r?'接着练 · '+nextLabel(r):s.list.length+' 条留言 · 记要点，换个人说'}</small></span>${icon('next')}</button>`
  }
  function display(s,left,right,html,back,handle) {
    showPage(pageTop(left,right)+'<div class="sr sr-sheet vb">'+P.player+html+'</div>',back)
    const root=s.root=main.querySelector('.vb')
    root.onclick=e=>{
      const b=e.target.closest('button[data-vb]')
      if (b&&!b.disabled&&root.isConnected&&P.valid(s)) handle(b.dataset.vb,b)
    }
  }
  function shelf(back=()=>go(7),memory={}) {
    if (!P.available()) return
    const s=state(),m=next(s)
    if (!m) return
    const r=s.data.runs[m.id]
    const count=Object.keys(s.data.cards).length
    const hasDue=S.queue(s.data,s.day).length
    const label=r?'继续 · '+nextLabel(r):hasDue?'先复习这一条':count===s.list.length?'再听一次':'开始听留言'
    const memo={filter:'all',y:0,...memory}
    const hero=`<div class="vb-feature"><div><small>${esc(route())} · 练过 ${count} / ${s.list.length} 条</small>
      <h1>${esc(m.title)}</h1><p>听${esc(m.from)}的留言，<br>再转告${esc(m.to)}。</p></div>${artOf('丹妮')}
      ${button('open',label+icon('arrow'),'sr-gold','data-id="'+m.id+'"')}</div>`
    const tabs=[['all','全部'],['new','未完成'],['pending','进行中'],['due','待复习']]
    display(s,'听完转告',s.list.length+' 条留言',hero+`<div class="vb-tab" role="group" aria-label="按进度查看">
      ${tabs.map(([k,text])=>button('filter',text,'','data-filter="'+k+'"')).join('')}</div>
      <div class="sr-heading"><h2>按单元练习</h2><span class="vb-count" role="status"></span></div>
      <div class="sr-list"></div>
      <p class="sr-note">模拟留言只用于练习。打字会和课内示例核对，开口表达由自己对照。记录在本机，不会真的发送给任何人。</p>`,back,(a,b)=>{
        if (a==='open') {
          memo.y=scrollY
          memo.id=b.classList.contains('sr-row')?b.dataset.id:''
          return open(b.dataset.id,()=>shelf(back,memo))
        }
        if (a==='filter') {
          memo.filter=b.dataset.filter||'all'
          render()
        }
      })
    function render() {
      for (const b of s.root.querySelectorAll('.vb-tab button')) b.setAttribute('aria-pressed',String(b.dataset.filter===memo.filter))
      const rows=[]
      for (const t of s.list) {
        const run=s.data.runs[t.id],card=s.data.cards[t.id],unit=unitById[t.id]
        const due=card&&S.due(card)<=s.day
        if (!{all:true,new:!card,pending:run,due}[memo.filter]) continue
        const label=run?'继续 · '+nextLabel(run):due?'待复习':card?grade(card):'未练习'
        rows.push(button('open',`<span class="sr-pic" aria-hidden="true" style="background:${unitTint(unit)}">${unitPic(unit)}</span>
          <span><small>第 ${unitNo(unit)} 单元 · ${label}</small><b>${esc(t.title)}</b>
          <small>${esc(t.from)} → ${esc(t.to)}</small></span>${icon('next')}`,'sr-row','data-id="'+t.id+'"'))
      }
      s.root.querySelector('.vb-count').textContent=rows.length+' 条'
      s.root.querySelector('.sr-list').innerHTML=rows.join('')||'<div class="sr-empty"><p>'+
        ({new:'这条路线的留言都练过了。',pending:'没有听到一半的留言。',due:'今天没有到期的留言。'})[memo.filter]+'</p>'+
        button('filter','查看全部留言','sr-soft')+'</div>'
    }
    render()
    if (memo.id) s.root.querySelector('.sr-row[data-id="'+memo.id+'"]')?.focus({preventScroll:true})
    if (memo.y) scrollTo(0,memo.y)
  }
  function open(id,back=()=>go(7)) {
    if (!P.available()) return
    const s=state()
    s.m=s.byKey.get(id)
    if (!s.m) return back()
    s.back=back
    s.root=main
    s.run=V.begin(s.data,id)
    if (P.saveLocal(s)) step(s)
  }
  function mixed(s) {
    s.run=s.mix.run
    s.m=s.byKey.get(s.run.keys[0])
    step(s)
  }
  function text(t) {
    return esc(t.before)+'<mark>'+esc(t.proof)+'</mark>'+esc(t.after)
  }
  // Condense each recording's actual amplitude envelope into 42 bars.
  function bars(track) {
    const levels=track?.levels||'0'
    return Array.from({length:42},(_,i)=>{
      const part=levels.slice(Math.floor(i*levels.length/42),Math.ceil((i+1)*levels.length/42))
      const high=Math.max(0,...Array.from(part,h=>parseInt(h,16)))
      return '<i style="height:'+(4+high*1.9)+'px"></i>'
    }).join('')
  }
  function player(s) {
    const {m,run:r}=s,track=P.clip(m.prompt),show=r.text&&!r.send
    const duration=Math.max(1,Math.round((track?.levels.length||0)/25))
    return `<div class="vb-player" data-line="note">
      <div class="vb-sender"><i>${icon('voice')}</i><div><small>${r.send?'回听':'来自'} · ${esc(m.from)}</small><b>${esc(m.title)}</b></div>
        <span>${duration} 秒</span></div>
      <div class="vb-listen">${button('play',icon('play')+'听留言','vb-go')}<div class="vb-bars" aria-hidden="true">${bars(track)}</div>
        ${button('slower','慢速','vb-slow')}</div>
      <div class="vb-tools">${button('script',show?'收起原文':'看原文','','aria-expanded="'+show+'"')}
        ${button('meaning','看中文提示','','aria-expanded="false"')}</div>
      <div class="vb-script" ${show?'':'hidden'}><p lang="${m.lang}">${esc(m.prompt.text)}</p>
        <p class="vb-zh" hidden>${esc(m.prompt.zh)}</p></div></div>`
  }
  function step(s) {
    const {m,run:r,mix}=s
    if (!r.fact&&(u.mute||!P.clip(m.prompt))) r.text=true
    const ready=!!(r.text||r.fact)
    let answer
    const label=r.send?'第 2 步 · 转告':'第 1 步 · 记要点'
    const intro=mix?PracticeMix.meter(s,r.keys,0):PracticeMix.meter(s,[0,1],r.send?1:0)
    const task=r.send?`<div class="vb-note"><span>已记下</span><b lang="${m.lang}">${esc(m.word)}</b></div>
      <div class="vb-task"><small>转告${esc(m.to)}</small><h1 class="sr-cue">${esc(m.cue)}</h1></div>`:
      `<div class="vb-task"><small>${label}</small><h1>${esc(m.question)}</h1></div>`
    const work=r.send?`<div class="sr-turn"><div class="sr-reply"></div></div>
      <p class="sr-note">这是模拟转述，不会发送。打字只核对收录的说法。也可以开口说完，再对照示范。</p>`:
      `<p class="vb-wait" role="status" ${ready?'hidden':''}>先听完留言，或打开原文，再记下一个要点。</p>
      <div class="vb-work" ${ready?'':'hidden'}></div>`
    display(s,mix?'实战复习':'听完转告',mix?mix.count:r.send?label:route(),
      intro+task+player(s)+work,s.back,(a,b)=>{
        const first=!r.send&&!r.fact
        if (a==='play'||a==='slower') {
          if (first&&a==='slower') {
            r.slow=true
            if (!P.saveLocal(s)) return
          }
          P.hear(s,b,m.prompt,a==='slower'?.76:1,first?unlock:null)
          return
        }
        if (a==='script'||a==='meaning') {
          const script=s.root.querySelector('.vb-script'),zh=script.querySelector('.vb-zh')
          const show=a==='meaning'?true:script.hidden
          const translated=a==='meaning'?zh.hidden:show&&!zh.hidden
          const waiting=first||r.send&&!s.root.querySelector('.sr-model')
          if (first&&show) r.text=true
          if (translated&&waiting&&!r.helped) {
            r.helped=true
            notice('已用中文提示，稍后可以再练。')
          }
          if (!P.saveLocal(s)) return
          script.hidden=!show
          zh.hidden=!translated
          for (const [key,open,title] of [['script',show,'原文'],['meaning',translated,'中文提示']]) {
            btn(s,key).setAttribute('aria-expanded',String(open))
            btn(s,key).textContent=(open?'收起':'看')+title
          }
          if (first&&show) unlock()
          return
        }
        answer(a,b)
      })
    const root=s.root, workArea=root.querySelector('.vb-work')
    const bars=root.querySelectorAll('.vb-bars i')
    const audio=root.querySelector('audio')
    function update() {
      const progress=audio.src.endsWith('/'+m.prompt.src)&&audio.duration?audio.currentTime/audio.duration:0
      for (const [i,b] of bars.entries()) b.classList.toggle('played',i<progress*bars.length)
    }
    audio.ontimeupdate=audio.onemptied=update
    function unlock() {
      if (!workArea||!workArea.hidden||!P.current(s)) return
      root.querySelector('.vb-wait').hidden=true
      workArea.hidden=false
      workArea.scrollIntoView({block:'nearest'})
    }
    if (!r.send) {
      answer=note(s,workArea)
      return
    }
    answer=practiceReply(s,m.reply,r,{
      attr:'vb',button,next:mix?mix.next:'看回顾',why:m.why,persist:true,
      compare:(_,draft)=>V.compare(m,draft),
      extra:()=>'<p class="vb-reply-zh">'+esc(m.reply.zh)+'</p>',
      finish:mark=>{
        const result=mix?V.rate(s.data,m.id,s.day,r,mark):V.finish(s.data,m.id,s.day,mark)
        if (!result) return
        if (mix) r.marks.push(result)
        if (!P.saveLocal(s)) return
        if (mix) mix.done(result)
        else recap(s,r.fact,result)
      }
    })
  }
  function note(s,root) {
    const {m,run:r}=s
    const keys=m.lang==='es'?'áéíóúüñ':m.word.includes("'")?'’':''
    root.innerHTML=`<div class="vb-answer"><label for="vb-key">用${m.lang==='es'?'西班牙语':'英语'}记下要点${m.accept.some(t=>/[0-9]/.test(t))?'，可用数字':''}</label>
      <div class="vb-input"><input id="vb-key" type="text" lang="${m.lang}" maxlength="96" placeholder="一个要点就够了"
        autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
        ${button('checkKey','核对','sr-primary')}</div>
      ${keys?'<div class="vb-keys">'+[...keys].map(k=>button('accent',k,'','aria-label="插入 '+k+'"')).join('')+'</div>':''}
      ${button('options','看选项'+icon('down'),'vb-open','aria-expanded="false"')}
      <div class="vb-choices" role="group" aria-label="备选答案" hidden></div>
      <p class="vb-tip" role="status" hidden></p></div><div class="vb-record" hidden></div>`
    const input=root.querySelector('input'),choices=root.querySelector('.vb-choices'),tip=root.querySelector('.vb-tip')
    input.oninput=()=>tip.hidden=true
    input.onkeydown=e=>{
      if (e.key==='Enter'&&!e.isComposing) {
        e.preventDefault()
        btn(s,'checkKey').click()
      }
    }
    for (const key of root.querySelectorAll('.vb-keys button')) key.onpointerdown=e=>e.preventDefault()
    function solved(focus) {
      P.stop()
      root.querySelector('.vb-answer').hidden=true
      const result=root.querySelector('.vb-record')
      result.hidden=false
      result.innerHTML=`<div class="vb-feedback" tabindex="-1"><small>${V.facts[r.fact]}</small>
        <b lang="${m.lang}">${esc(m.word)}</b><p>${esc(m.note)}</p></div>
        ${button('forward','转告给'+esc(m.to)+icon('arrow'),'sr-primary')}`
      if (focus) {
        result.querySelector('.vb-feedback').focus({preventScroll:true})
        result.scrollIntoView({block:'nearest'})
      }
    }
    if (r.fact) solved(false)
    function verify(value) {
      const check=V.check(m,value)
      if (check.ok) {
        V.credit(r)
        if (P.saveLocal(s)) solved(true)
        return
      }
      if (!check.empty) {
        r.helped=true
        if (!P.saveLocal(s)) return
      } else input.focus()
      tip.textContent=check.note
      tip.hidden=false
      tip.scrollIntoView({block:'nearest'})
    }
    return (a,b)=>{
      if (root.hidden) return
      if (r.fact) {
        if (a==='forward') {
          r.send=true
          if (P.saveLocal(s)) step(s)
        }
        return
      }
      if (a==='checkKey') return verify(input.value)
      if (a==='options') {
        r.seen=true
        if (!P.saveLocal(s)) return
        if (!choices.childElementCount) choices.innerHTML=shuffled([0,1,2]).map((i,j)=>
          button('pick','<i>'+('ABC'[j])+'</i><span lang="'+m.lang+'">'+esc(m.choices[i])+'</span>','','data-pick="'+i+'"')).join('')
        choices.hidden=!choices.hidden
        b.setAttribute('aria-expanded',String(!choices.hidden))
        b.innerHTML=choices.hidden?'看选项'+icon('down'):'收起选项'
        if (!choices.hidden) choices.scrollIntoView({block:'nearest'})
      }
      if (a==='pick'&&!choices.hidden) {
        const i=Number(b.dataset.pick)
        if (i!==0) b.classList.add('vb-wrong')
        verify(m.choices[i])
      }
      if (a==='accent') {
        input.focus()
        if (input.value.length>=input.maxLength&&input.selectionStart===input.selectionEnd) return
        input.setRangeText(b.textContent,input.selectionStart,input.selectionEnd,'end')
        input.dispatchEvent(new Event('input'))
      }
    }
  }
  function recap(s,fact,mark) {
    const {m}=s
    const index=s.list.indexOf(m)
    const forward=s.list.slice(index+1).concat(s.list.slice(0,index)).find(t=>!s.data.cards[t.id])
    const retry=mark==='retry'
    const due=S.due(s.data.cards[m.id])
    const action=retry?button('again','再听一遍，重新转告'+icon('arrow'),'sr-primary'):
      forward?button('next','下一条 · '+esc(forward.title)+icon('next'),'sr-primary'):''
    const status=retry?'这条留言已经放回待复习。':'下次复习在'+(due===date(1)?'明天':due)+'。'
    const linked=get(m.lesson)
    const label=esc(linked.v[0])
    display(s,'听完转告','本条回顾',`<div class="sr-result">${artOf('丹妮')}<div>
      <h1>${esc(m.title)}</h1><p>要点 · ${V.facts[fact]}<br>转告 · ${V.results[mark]}</p></div></div>
      <p class="sr-note">${status}</p>${action}
      <div class="sr-actions">${button('back','完成，返回','sr-link')}
      ${retry&&forward?button('next','换一条留言','sr-link'):!retry?button('again','再听一遍','sr-link'):''}</div>
      ${WordDesk.takeaway(m.id,'voicebox',button)}
      <h2>怎么换个说法？</h2><div class="vb-lines">
      <div data-line="0"><div class="sr-heading"><b>${esc(m.from)}的留言</b>${button('original',icon('play')+'原话')}</div>
        <p lang="${m.lang}">${text(m.prompt)}</p><p>${esc(m.prompt.zh)}</p><small>${esc(m.note)}</small></div>
      <div data-line="1"><div class="sr-heading"><b>转告${esc(m.to)}</b>${button('report',icon('play')+'示范')}</div>
        <p lang="${m.lang}">${esc(m.reply.text)}</p><p>${esc(m.reply.zh)}</p><small>${esc(m.why)}</small></div></div>
      ${button('both',icon('phones')+'连听原话和转述','sr-soft')}
      ${button('lesson',icon('layers')+'练这句的语法 · '+label+icon('next'),'sr-row vb-lesson')}
      <p class="sr-note">开口表达的结果来自自评。录音为合成示范，仅用来练习。</p>`,s.back,(a,b)=>{
        if (a==='original'||a==='report') return P.hear(s,b,a==='original'?m.prompt:m.reply)
        if (a==='both') {
          const row=i=>s.root.querySelector('[data-line="'+i+'"]')
          return P.hear(s,b,m.prompt,1,()=>P.hear(s,b,m.reply,1,null,row(1)),row(0))
        }
        if (a==='back') return s.back()
        if (a==='next'&&forward) return open(forward.id,s.back)
        if (a==='again') return open(m.id,s.back)
        if (a==='lesson'||a==='take') {
          const back=()=>{
            const x=state()
            if (!x.byKey.has(m.id)||!x.data.cards[m.id]) return go(0)
            x.m=m
            x.back=s.back
            recap(x,fact,mark)
          }
          if (a==='take') return WordDesk.recall(m.id,'voicebox',back)
          learn(m.lesson,{back,label:'听完转告'})
        }
      })
  }
  return {state,entry,shelf,open,mixed}
})()
