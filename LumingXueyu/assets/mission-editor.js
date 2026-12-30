// The draft only belongs to this view. Switch to choices and back without
// discarding text. Submitted words never enter the saved mission state.
const MissionEditor=(()=>{
  function render(m,run,typing,button,choices) {
    const marks=m.lang==='es'?'áéíóúüñ¿¡':''
    const label=run?'怎么回应？':'如何开场？'
    return `<div class="ms-question"><b>${label}</b><div class="ms-switch">
      ${button('write',typing?'看选项':'自己写','ms-write','aria-controls="ms-input" aria-expanded="'+typing+'"')}
      ${button('translate','看中文','ms-translate','aria-expanded="false"')}</div></div>
      <div class="ms-choices" ${typing?'hidden':''}>${choices}</div>
      <div id="ms-input" class="ms-editor" ${typing?'':'hidden'}>
        <label for="ms-draft">试着用${m.lang==='es'?'西班牙语':'英语'}回复</label>
        <textarea id="ms-draft" lang="${m.lang}" maxlength="320" rows="2" autocomplete="off" autocorrect="off"
          spellcheck="false" aria-describedby="ms-guidance ms-feedback" enterkeyhint="done"></textarea>
        ${marks?'<div class="sr-keys">'+[...marks].map(k=>button('mark',k,'','aria-label="插入 '+k+'"')).join('')+'</div>':''}
        <small id="ms-guidance">${run?'可用完整句或简短回答。':'试试自己问一个问题。'}只核对已收录的说法。</small>
        <div id="ms-feedback" role="status"></div>
        <div class="ms-send">${button('cue','给点提示','sr-soft','aria-expanded="false" aria-controls="ms-tip"')}
          ${button('send','用这句回复'+icon('arrow'),'sr-primary')}</div>
        <div id="ms-tip" class="sr-hint" hidden></div>
      </div>`
  }
  function mount(s,run,draft='',translated=false) {
    const p=s.root, edit=p.querySelector('#ms-input'), input=p.querySelector('#ms-draft')
    const q=k=>p.querySelector('[data-ms="'+k+'"]')
    const feedback=p.querySelector('#ms-feedback'), tip=p.querySelector('#ms-tip')
    function usedHint() {
      if (!run || run.hints[run.step]) return true
      run.hints[run.step]=true
      return PracticeSession.saveLocal(s)
    }
    input.value=draft
    input.oninput=()=>feedback.textContent=''
    input.onfocus=()=>requestAnimationFrame(()=>{
      if (p.isConnected && !edit.hidden && edit.offsetHeight<innerHeight-12) edit.scrollIntoView({block:'nearest'})
    })
    input.onkeydown=e=>{
      if (e.key==='Enter'&&!e.isComposing&&!e.shiftKey) {
        e.preventDefault()
        q('send').click()
      }
    }
    for (const b of p.querySelectorAll('[data-ms=mark]')) b.onpointerdown=e=>e.preventDefault()
    if (translated) q('translate').click()
    return (action,b)=>{
      if (action==='write') {
        const writing=s.data.writing=!s.data.writing
        if (!PracticeSession.saveLocal(s)) return
        edit.hidden=!writing
        p.querySelector('.ms-choices').hidden=writing
        b.textContent=writing?'看选项':'自己写'
        b.setAttribute('aria-expanded',String(writing))
        if (writing) input.focus()
        else q('say').focus({preventScroll:true})
      }
      if (edit.hidden) return
      if (action==='cue') {
        if (tip.hidden && !usedHint()) return
        tip.hidden=!tip.hidden
        tip.textContent=MissionReplies.cue(s.m,run)
        b.setAttribute('aria-expanded',String(!tip.hidden))
        b.textContent=tip.hidden?'给点提示':'收起提示'
        if (!tip.hidden) tip.scrollIntoView({block:'nearest'})
      }
      if (action==='mark') {
        input.focus()
        if (input.value.length>=input.maxLength && input.selectionStart===input.selectionEnd) return
        input.setRangeText(b.textContent,input.selectionStart,input.selectionEnd,'end')
        input.dispatchEvent(new Event('input'))
      }
      if (action!=='send') return
      const reply=MissionReplies.match(s.m,run,input.value)
      if (!reply.line) {
        if (reply.helped && !usedHint()) return
        input.focus()
        feedback.textContent=reply.note
        feedback.scrollIntoView({block:'nearest'})
        return
      }
      // Keep only the last submitted reply, and only in the current
      // conversation, so that the bubble can distinguish it from the model.
      s.previous={src:reply.line.src,text:input.value.trim()}
      return run ? (run.order[run.step] ^ reply.index) : reply.index
    }
  }
  return {render,mount}
})()
