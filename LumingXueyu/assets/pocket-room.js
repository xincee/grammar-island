// Quick phrases for real encounters. Language here is a display preference,
// independent of the lesson route. Searches never enter local storage.
const PocketRoom=(()=>{
  const P=PracticeSession, B=PocketBook
  const btn=(action,text,cls='',attrs='')=>`<button type="button" data-pk="${action}" class="${cls}" ${attrs}>${text}</button>`
  const name=lang=>lang==='en'?'英语':'西班牙语'
  const language=s=>`<div class="pk-lang" role="group" aria-label="这页的语言">
    ${['en','es'].map(l=>btn('lang',name(l),'','data-code="'+l+'" aria-pressed="'+(l===s.lang)+'"')).join('')}</div>`
  function star(s,card) {
    const on=s.data.stars.includes(card.id)
    return btn('star',icon('star'),'sr-star pk-star','aria-pressed="'+on+'" aria-label="'+(on?'已收藏':'收藏')+' '+esc(card.title)+'"')
  }
  function controls(i,show=true) {
    const attr='data-number="'+i+'"'
    return `<div class="sr-line-actions">${btn('play',icon('play')+'原速','sr-listen',attr)}
      ${btn('slow','慢速','',attr)}
      ${show?btn('large',icon('enlarge')+'出示','pk-show',attr):''}</div>`
  }
  const choose=(s,c,i)=>B.lines(c,s.lang)[i]
  function sheet(s,title,right,html,back,handle) {
    showPage(pageTop(title,right)+'<div class="sr sr-sheet pk">'+P.player+html+'</div>',back)
    const root=s.root=main.querySelector('.pk')
    root.onclick=e=>{
      const b=e.target.closest('[data-pk]')
      if (!b || b.disabled || !root.isConnected || !P.valid(s)) return
      const card=B.byId.get(b.closest('[data-phrase]')?.dataset.phrase)
      const i=Number(b.dataset.number), action=b.dataset.pk
      if (card && (action==='play'||action==='slow')) {
        const t=choose(s,card,i)
        if (t) return P.hear(s,b,t,action==='play'?1:.75)
        return
      }
      if (action==='lang') {
        if (s.lang===b.dataset.code) return
        P.stop()
        s.lang=b.dataset.code
      }
      if (action==='star' && card) {
        const a=s.data.stars
        if (a.includes(card.id)) a.splice(a.indexOf(card.id),1)
        else a.unshift(card.id)
        if (!P.saveLocal(s)) return
        notice(a.includes(card.id)?'已加入随身用语收藏':'已移出随身用语收藏')
        if (!s.saved || !root.querySelector('.pk-list')) {
          const box=b.parentElement
          b.outerHTML=star(s,card)
          box.querySelector('[data-pk=star]').focus({preventScroll:true})
          const n=root.querySelector('.pk-total')
          if (n) n.textContent=a.length
          return
        }
      }
      handle(action,b,card,i)
    }
  }
  function open(id,back) {
    if (!P.available()) return
    const s=P.start('pocket')
    Object.assign(s,{lang:studyPath()==='spanish'?'es':'en',topic:'',query:'',saved:false,limit:6,data:B.read(s.raw)})
    if (B.byId.has(id) && typeof back==='function') {
      s.direct=back
      return detail(s,B.byId.get(id))
    }
    list(s)
  }
  function row(s,{card,hit}) {
    const t=choose(s,card,hit)
    return `<article class="sr-line pk-item" data-phrase="${card.id}">
      <div class="sr-heading">${btn('detail',esc(card.title)+icon('next'),'pk-link','data-number="'+hit+'" aria-label="看完整对话 '+esc(card.title)+'"')}${star(s,card)}</div>
      ${hit===1?'<small>对方可能会说</small>':''}
      <p lang="${t.lang}">${esc(t.text)}</p><p class="sr-zh">${esc(t.zh)}</p>
      ${controls(hit,hit!==1)}</article>`
  }
  function list(s,focus) {
    const quick=u.age===0?['说慢点','铅笔','洗手间']:u.age===1?['听不懂','作业','买票']:['说慢点','洗手间','买单','运费']
    const select=B.topics.map(x=>`<option value="${x.id}" ${s.topic===x.id?'selected':''}>${esc(x.name)}</option>`).join('')
    sheet(s,'随身用语','离线可用',`<div class="pk-hero">
      <div><h1>这句话怎么说？</h1>${artOf('丹妮')}</div>
      <label class="sr-search">${icon('find')}<input type="search" enterkeyhint="search" autocomplete="off" maxlength="80" spellcheck="false"
        aria-label="查找随身用语" placeholder="搜中文、英语或西语"></label>
      <div class="pk-fast">${quick.map(x=>btn('tag',x)).join('')}</div></div>
      <div class="sr-heading">${language(s)}${btn('saved',icon('star')+'收藏 <span class="pk-total">'+s.data.stars.length+'</span>',
        'pk-saved','aria-pressed="'+s.saved+'"')}</div>
      <div class="sr-heading"><select aria-label="筛选用语场景"><option value="">全部场景</option>${select}</select>
      <small role="status" class="pk-count"></small></div>
      <div class="pk-list"></div>${btn('more','显示更多','sr-soft')}
      <p class="sr-note">本页切换语言不会改变学习路线。收藏保存在这条路线的本机档案里。示范语音由本机合成。</p>`,()=>go(7),(action,b,c,i)=>{
      if (action==='tag') {
        s.query=input.value=b.textContent
        s.saved=false
        s.topic=selectBox.value=''
        return draw()
      }
      if (action==='more') {
        const n=s.limit
        s.limit+=6
        const newRows=found.slice(n,s.limit).map(x=>row(s,x)).join('')
        container.insertAdjacentHTML('beforeend',newRows)
        b.hidden=found.length<=s.limit
        container.children[n]?.querySelector('[data-pk=detail]').focus()
        return
      }
      if (action==='lang') return draw(true)
      if (action==='star') {
        draw(true)
        root.querySelector('[data-pk=saved]').focus({preventScroll:true})
        return
      }
      if (action==='saved'||action==='reset') {
        s.saved=action==='saved' && !s.saved
        s.query=input.value=''
        s.topic=selectBox.value=''
        draw()
        if (action==='reset') input.focus()
        return
      }
      if (!c) return
      if (action==='detail') return detail(s,c,i!==2)
      if (action==='large') return large(s,c,i,()=>list(s,c.id))
    })
    const root=s.root, input=root.querySelector('input'),selectBox=root.querySelector('select')
    const container=root.querySelector('.pk-list')
    let found=[]
    function draw(keep=false) {
      P.stop()
      if (!keep) s.limit=6
      found=B.find(s.query,s.topic,s.saved?s.data.stars:undefined)
      const count=found.length
      root.querySelector('.pk-count').textContent=(s.saved?'已收藏 · ':'')+count+' 组对话'
      root.querySelector('.pk-total').textContent=s.data.stars.length
      root.querySelector('[data-pk=saved]').setAttribute('aria-pressed',String(s.saved))
      for(const b of root.querySelectorAll('[data-pk=lang]')) b.setAttribute('aria-pressed',String(b.dataset.code===s.lang))
      root.querySelector('[data-pk=more]').hidden=count<=s.limit
      const empty=s.saved&&!s.data.stars.length?'还没有收藏。点句子旁的星星，出门前先存好几句。':'没找到这句话。试试简短的关键词，或换个场景。'
      container.innerHTML=found.slice(0,s.limit).map(x=>row(s,x)).join('')||
        `<div class="sr-line"><p>${empty}</p>${btn('reset','查看全部用语','sr-soft')}</div>`
    }
    input.value=s.query
    input.oninput=()=>{s.query=input.value;draw()}
    selectBox.onchange=()=>{s.topic=selectBox.value;draw()}
    input.onkeydown=e=>{
      if (e.key==='Enter' && !e.isComposing && found.length) {
        e.preventDefault()
        container.querySelector('[data-pk=detail]').focus()
      }
    }
    draw(true)
    if (focus) {
      const b=container.querySelector('[data-phrase="'+focus+'"] [data-pk=detail]')
      b?.focus({preventScroll:true})
      b?.closest('article').scrollIntoView({block:'center'})
    }
  }
  function detail(s,c,hidden=true,focus) {
    const rows=B.lines(c,s.lang)
    const captions=['你可以说','对方可能会说','试着接一句']
    const items=rows.map((t,i)=>{
      const cover=hidden&&i===2
      return `<div data-turn="${i}" class="sr-line pk-turn">
        <small>${captions[i]}</small>
        ${cover?'':'<p lang="'+t.lang+'">'+esc(t.text)+'</p>'}
        <p class="sr-zh">${esc(t.zh)}</p>
        ${cover?btn('answer','先自己说，再看示范','sr-soft'):controls(i,i!==1)}</div>`
    }).join('')
    sheet(s,'随身用语',c.topic.name,`<div class="pk-dialogue" data-phrase="${c.id}">
      <div class="sr-heading"><h1>${esc(c.title)}</h1>${star(s,c)}</div>
      <div class="sr-heading">${language(s)}${btn('chain',icon('play')+(hidden?'连听前两句':'连听三句'),'pk-chain')}</div>
      ${items}${hidden?'':btn('hide','遮住最后一句，再练一次','sr-soft')}
      <p class="sr-note">这是对话示例。实际交流中，对方可能换一种说法。</p></div>`,
      s.direct||(()=>list(s,c.id)),(action,b,card,i)=>{
        if (action==='lang') return detail(s,c,hidden,'lang')
        if (action==='answer' || action==='hide') return detail(s,c,!hidden,'reply')
        if (action==='large') return large(s,c,i,()=>detail(s,c,hidden,i))
        if (action==='chain') {
          const play=n=>{
            if (n>=(hidden?2:3)) return
            const line=s.root.querySelector('[data-turn="'+n+'"]')
            if (P.hear(s,b,rows[n],1,()=>play(n+1),line)) b.textContent='停止 · 第 '+(n+1)+' 句'
          }
          play(0)
        }
      })
    if (focus==='lang') s.root.querySelector('[data-code="'+s.lang+'"]').focus({preventScroll:true})
    if (focus==='reply'||Number.isInteger(focus)) {
      const t=s.root.querySelector('[data-turn="'+(focus==='reply'?2:focus)+'"]')
      t.querySelector(focus==='reply'?'button':'[data-pk=large]').focus({preventScroll:true})
      t.scrollIntoView({block:'nearest'})
    }
  }
  function large(s,c,i,back) {
    if (i!==0 && i!==2) return
    const t=choose(s,c,i)
    sheet(s,'出示给对方',name(s.lang),`<section class="pk-large" data-phrase="${c.id}">
      <h1 lang="${t.lang}">${esc(t.text)}</h1>
      <p>${esc(t.zh)}</p>
      ${controls(i,false)}</section>
      ${btn('back','回到刚才的用语','sr-soft')}`,back,action=>{
        if (action==='back') back()
      })
  }
  return {open}
})()
