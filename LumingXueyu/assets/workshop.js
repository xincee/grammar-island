// The published letters and a learner's private draft never share an editor or a record.
function inspectDraft(text){return DraftDesk.inspect(text)}
const editRoute=()=>['primary','middle','senior','adult'].indexOf(studyPath())
function editRecord(){
  const start=editRoute()*3, ids=[start,start+1,start+2]
  return {
    ids,
    fixed:ids.filter(i=>u.edit?.fixed&(1<<i)).length,
    solo:ids.filter(i=>u.edit?.solo&(1<<i)).length
  }
}
function editPortrait(){
  return '<span class="edit-owl">'+artOf('章意')+'</span>'
}
function editingLink(){
  if(nowLang()!=='en'||editRoute()<0)return ''
  const {fixed,solo}=editRecord()
  const caption=fixed?'已校对 '+fixed+'/3 · 换句独立答对 '+solo+'/3':'改一封来信，也能检查自己的英文'
  return '<button class="edit-entry" onclick="editingMenu()">'+editPortrait()+'<span><b>章意老师的编辑室</b><small>'+caption+'</small></span>'+icon('next')+'</button>'
}
function editingMenu(){
  if(nowLang()!=='en'||editRoute()<0)return go(0)
  const {ids,fixed,solo}=editRecord()
  const rows=ids.map((id,i)=>{
    const task=DraftPosts[id]
    const mark=u.edit?.solo&(1<<id)?'换句答对':u.edit?.fixed&(1<<id)?'再试一句':'开始校对'
    return '<button class="edit-post" onclick="editLetter('+id+')"><span class="edit-number">0'+(i+1)+'</span><span><b>'+
       esc(task.title)+'</b><small>'+mark+'</small></span>'+icon('next')+'</button>'
  }).join('')
  showPage(pageTop('章意老师 · '+BayLines.levels[editRoute()]+'路线','已校对 '+fixed+'/3')+
    '<div class="edit-mast"><div><small>海岛小报</small><h1>来信编辑室</h1><p>每篇来信有三处笔误。改好后，换个句子试试。</p></div>'+editPortrait()+'</div>'+
    '<div class="edit-posts">'+rows+'</div>'+
    '<div class="edit-folio"><b>换句独立答对 · '+solo+' / 3</b><p>新句子第一次就选对，会在这里留下记录。需要提示时，下一次还可以再试。</p></div>'+
    '<div class="edit-private"><h2>有自己的英文想检查？</h2><p>本机标出可能的问题，改动可以撤销。关闭草稿后清空。</p>'+
    btn('打开英文自查','workshop()','soft')+'</div>',()=>go(page))
}
// Text nodes only. All offsets refer to the same immutable revision of the text.
function markDraft(root,text,items,chosen,select){
  root.replaceChildren()
  let from=0
  items.forEach((x,i)=>{
    const chip=document.createElement('button')
    chip.type='button'
    chip.className='edit-mark'
    chip.ariaLabel='第 '+(i+1)+' 处，'+x.before
    chip.setAttribute('aria-pressed',i===chosen?'true':'false')
    chip.textContent=x.before
    chip.onclick=()=>select(i)
    root.append(document.createTextNode(text.slice(from,x.at)),chip)
    from=x.end
  })
  root.append(document.createTextNode(text.slice(from)))
}
function editUndoBar(){
  return '<div class="edit-undo"><button type="button" class="soft edit-back" disabled>撤销</button>'+
    '<button type="button" class="soft edit-forward" disabled>重做</button></div>'
}
function bindJournal(root,log,current,update){
  const a=root.querySelector('.edit-back'), b=root.querySelector('.edit-forward')
  a.onclick=()=>update(log.back(current()))
  b.onclick=()=>update(log.forward(current()))
  return ()=>{a.disabled=!log.backReady;b.disabled=!log.forwardReady}
}
function editLetter(id){
  if(!editRecord().ids.includes(id)||nowLang()!=='en')return editingMenu()
  const m=DraftPosts[id], history=DraftDesk.journal()
  let text=m.source
  showPage(pageTop('校对来信','第 '+(id%3+1)+' 篇')+
    '<div class="edit-paper"><h1>'+esc(m.title)+'</h1><p>'+esc(m.story)+'</p>'+
    '<div class="edit-copy" lang="en" aria-label="待校对的来信"></div>'+
    '<div class="edit-meta"><small role="status"></small>'+editUndoBar()+'</div></div>'+
    '<div class="edit-clue"></div>',editingMenu)
  const root=$('.edit-paper'), copy=root.querySelector('.edit-copy'), reply=$('.edit-clue')
  const refresh=bindJournal(root,history,()=>text,value=>{text=value;paint()})
  function paint(selected=0){
    if(!root.isConnected)return
    refresh()
    const spots=inspectDraft(text), idx=Math.min(selected,spots.length-1), x=spots[idx]
    markDraft(copy,text,spots,idx,paint)
    root.querySelector('small[role=status]').textContent='已校对 '+(3-spots.length)+' / 3'
    if(!x){
      reply.innerHTML='<div class="edit-tip">'+editPortrait()+'<div><b>来信改好啦</b><p>'+esc(m.why)+'</p></div></div>'+
        btn('换一句，自己试试','','primary edit-continue')
      reply.querySelector('button').onclick=()=>editTransfer(id)
      return
    }
    reply.innerHTML='<div class="edit-tip">'+editPortrait()+'<div><b>'+esc(x.title)+'</b><p>点有下划线的词，想想 <strong lang="en">'+esc(x.before)+'</strong> 应该改成什么。</p></div></div>'+
      '<form class="edit-guess"><input lang="en" aria-label="填入改好的单词" placeholder="写一个词" maxlength="32" autocapitalize="off" autocomplete="off" spellcheck="false"><button class="primary">试一试</button></form>'+
      '<div class="edit-hint" role="status"></div><button class="soft edit-help">看看提示</button>'
    const form=reply.querySelector('form'), field=form.querySelector('input'), hint=reply.querySelector('.edit-hint'), help=reply.querySelector('.edit-help')
    const apply=()=>{
      if(!form.isConnected)return
      const changed=DraftDesk.patch(text,x)
      if(changed===null)return
      history.remember(text)
      text=changed
      paint(idx)
    }
    const reveal=()=>{
      hint.innerHTML='<b>'+esc(x.tip)+'</b><p lang="en">'+esc(x.example)+'</p>'
      help.textContent='采用 '+x.after
      help.onclick=apply
    }
    form.onsubmit=e=>{
      e.preventDefault()
      const guess=field.value.trim().replaceAll('’',"'")
      if(!guess){hint.textContent='可以先写一个词，或者看看提示。';return}
      if(guess===x.after)return apply()
      if(guess.toLowerCase()===x.after.toLowerCase()){
        hint.textContent='词选对了，再检查一下大小写。'
      }else{
        reveal()
        hint.prepend('再想一想。')
      }
      field.select()
    }
    help.onclick=reveal
  }
  paint()
}
function editTransfer(id){
  if(!editRecord().ids.includes(id)||nowLang()!=='en')return editingMenu()
  const mode=(u.edit?.fixed&(1<<id))?'again':'quiz', m=DraftPosts[id]
  const [q,answer,a,b,reason]=m[mode], owner=storageKey()
  const choices=shuffled([answer,a,b])
  showPage(pageTop('换句练习',m.title)+
    '<div class="edit-paper"><h1>换一句，怎么说？</h1><p class="edit-question" lang="en">'+esc(q)+'</p>'+
    '<div class="edit-options">'+choices.map(x=>'<button lang="en" class="soft">'+esc(x)+'</button>').join('')+'</div></div>'+
    '<div class="edit-result" role="status"></div>',editingMenu)
  const area=$('.edit-result')
  const options=Array.from(main.querySelectorAll('.edit-options button'))
  let attempted=false,waiting=false
  options.forEach((button,i)=>button.onclick=async()=>{
    if(!area.isConnected||waiting||storageKey()!==owner||!sessionCurrent())return
    if(choices[i]!==answer){
      attempted=true
      button.disabled=true
      area.innerHTML='<div class="edit-tip">'+editPortrait()+'<div><b>换个词再试试</b><p>'+esc(reason)+'</p></div></div>'
      return
    }
    waiting=true
    const previous=u.edit, previousTrail=u.trail, day=today(), addedDay=!attempted&&!u.days[day]
    const result=DraftDesk.finish(u.edit,id,!attempted)
    u.edit=result
    if(!attempted)markDay('write',day)
    const updatedTrail=u.trail
    try{await save()}catch{
      if(storageKey()===owner&&u.edit===result){
        u.edit=previous
        if(updatedTrail===u.trail){
          if(previousTrail)u.trail=previousTrail
          else delete u.trail
          if(addedDay)delete u.days[day]
        }
      }
      waiting=false
      area.textContent='未能保存，请检查设备空间后再试。'
      return
    }
    if(!area.isConnected || owner!==storageKey())return
    for(const x of options)x.disabled=true
    button.classList.add('edit-win')
    const next=editRecord().ids.find(i=>!(u.edit?.fixed&(1<<i)))
    area.innerHTML='<div class="edit-tip">'+editPortrait()+'<div><b>'+(attempted?'订正成功':'独立答对')+'</b><p lang="en">'+esc(q.replace('___',answer))+'</p><p>'+esc(reason)+'</p></div></div>'+
      (next!==undefined?btn('下一篇 · '+DraftPosts[next].title,'editLetter('+next+')','primary'):'')+
      btn('回到编辑室','editingMenu()','soft')
  })
}

// Private drafts live in the dialog only. There is deliberately no persistence or automatic send.
function workshop(){
  box('章意老师 · 英文自查',
    '<div class="edit-intro">'+editPortrait()+'<p>我能帮你找一部分搭配、动词、代词和数量问题。请自己判断是否采纳。</p></div>'+
    '<div class="edit-draft"><div class="edit-meta"><label for="draft">英文草稿</label><small class="edit-counter"></small></div>'+
    '<textarea id="draft" rows="5" maxlength="3000" autocomplete="off" spellcheck="false" placeholder="在这里写几句英文…"></textarea>'+
    '<div class="edit-meta"><button type="button" class="link edit-sample">试用例句</button>'+editUndoBar()+'</div>'+
    '<button type="button" class="primary edit-check">检查草稿</button><small>只在本机检查，关闭后草稿和修改记录一起清空。</small></div>'+
    '<div id="checks"></div>')
  const field=$('#draft'), root=$('#checks'), history=DraftDesk.journal()
  const count=()=>{$('.edit-counter').textContent=DraftDesk.tokenize(field.value).length+' 词 · '+field.value.length+'/3000'}
  const controls=bindJournal(dlg,history,()=>field.value,value=>{field.value=value;check()})
  const check=(selected=0)=>{
    count()
    controls()
    const text=field.value, list=inspectDraft(text)
    const words=DraftDesk.tokenize(text).length
    if(!words){root.innerHTML=info('请先输入英文句子。');return}
    if(!list.length){
      root.innerHTML='<div class="edit-tip" role="status">'+editPortrait()+'<div><b>本次没有发现常见问题</b><p>规则覆盖有限。再读一遍，看看谁在做什么，时间和意思是否清楚。</p></div></div>'
      return
    }
    const idx=Math.min(selected,list.length-1),item=list[idx]
    root.innerHTML='<div class="edit-meta"><b role="status">第 '+(idx+1)+' / '+list.length+' 处建议</b>'+
      '<div class="edit-undo"><button class="soft edit-prev" aria-label="上一处">上处</button><button class="soft edit-next" aria-label="下一处">下处</button></div></div>'+
      '<div class="edit-copy" lang="en" aria-label="标出建议的草稿"></div>'+
      '<div class="edit-tip"><div><b>'+esc(item.title)+'</b><p class="edit-change" lang="en"><del>'+esc(item.before)+'</del> → <strong>'+esc(item.after)+'</strong></p>'+
      '<p>'+esc(item.tip)+'</p><small>'+esc(item.example)+'</small></div></div>'+
      '<button class="primary edit-apply">采用这条建议</button>'
    const preview=root.querySelector('.edit-copy')
    markDraft(preview,text,list,idx,check)
    const focus=preview.querySelector('[aria-pressed=true]')
    preview.scrollTop=Math.max(0,focus.offsetTop-25)
    $('.edit-prev').disabled=idx===0
    $('.edit-next').disabled=idx===list.length-1
    $('.edit-prev').onclick=()=>check(idx-1)
    $('.edit-next').onclick=()=>check(idx+1)
    $('.edit-apply').onclick=()=>{
      if(field.value!==text || !field.isConnected)return check()
      const value=DraftDesk.patch(text,item)
      if(value===null)return notice('已达到字数限制，请先精简草稿。')
      history.remember(text)
      field.value=value
      check(idx)
    }
  }
  field.oninput=()=>{history.sync();count();controls();root.replaceChildren()}
  $('.edit-sample').onclick=()=>{
    if(field.value.trim())return notice('先清空草稿再试用例句。')
    field.value="She don't like rain. We have went to the island."
    history.sync()
    check()
  }
  $('.edit-check').onclick=()=>{check();root.scrollIntoView({block:'nearest'})}
  count()
}
