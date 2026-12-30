// Same response controls in dialogue practice and changed situations. The
// learner's draft lives only in this mounted view, never in saved state.
function practiceReply(s, t, run, settings) {
  const {stop, clip, hear, saveLocal} = PracticeSession
  const {button, next, finish} = settings
  const Study = SceneStudy
  const reply = s.root.querySelector('.sr-reply')
  const control = action => reply.querySelector('[data-'+(settings.attr||'sr')+'="'+action+'"]')
  let draft = '', revealed = false, hint = false, recalled = false, match
  const parts = PracticeTiles.groups(t.text)
  let blocks=false, puzzle, handleTile
  function help() {
    run.helped = true
    return !settings.persist || saveLocal(s)
  }
  function editor(focus=false) {
    const typed = !blocks && s.data.typing
    const accents = t.lang==='es' ? 'áéíóúüñ¿¡' : '’'
    reply.innerHTML = `${recalled?'<p class="sr-note" role="status">示范已收起。凭记忆再试一次，这句仍会留在复习里。</p>':''}
      <div class="sr-mode" role="group" aria-label="回应方式">
      ${button('speak','开口说','','aria-pressed="'+(!typed&&!blocks)+'"')}
      ${parts.length>1 ? button('blocks','拼词块','','data-mode="blocks" aria-pressed="'+blocks+'"') : ''}
      ${button('type','打字写','','aria-pressed="'+typed+'"')}</div>
      ${blocks ? PracticeTiles.view(button) : typed ? `<label for="sr-answer">用${t.lang==='es'?'西班牙语':'英语'}写出整句</label>
        <textarea id="sr-answer" lang="${t.lang}" maxlength="320" rows="3" spellcheck="false" autocorrect="off" autocomplete="off" enterkeyhint="done"></textarea>
        <div class="sr-keys">${[...accents].map(k=>button('letter',k,'','aria-label="插入 '+k+'"')).join('')}</div>` :
        '<p class="sr-note">先自己说一遍，再看示范。不录音，不自动评分。</p>'}
      <p class="sr-feedback" role="status" hidden></p>
      <div class="sr-hint" hidden></div>
      ${blocks ? '' : typed ? button('check','核对表达','sr-primary') : button('reveal','说完了，看示范','sr-primary')}
      <div class="sr-actions">${blocks ? button('tileAudio',icon('play')+'听示范','sr-link') : button('hint',settings.hintLabel || (settings.hint ? '借用原句' : '给点提示'),'sr-link')}
      ${button('model',typed||blocks?'直接看示范':'还不会，听示范','sr-link')}</div>`
    if (blocks) {
      puzzle ||= PracticeTiles.make(parts,shuffled)
      handleTile = PracticeTiles.mount(reply,puzzle,button,control,()=>{
        match={ok:true,text:t.text}
        reveal()
      })
      if (focus) {
        control('blocks').focus({preventScroll:true})
        const cue = s.root.querySelector('.sr-cue'), bank = reply.querySelector('.pt-bank')
        const bottom = bank.getBoundingClientRect().bottom
        if (bottom>innerHeight) (bottom-cue.getBoundingClientRect().top<innerHeight-12 ? cue : reply)
          .scrollIntoView({block:'start'})
      }
      return
    }
    const input = reply.querySelector('textarea')
    if (input) {
      input.value = draft
      input.oninput = () => {
        draft = input.value
        match = null
        reply.querySelector('.sr-feedback').hidden = true
        reply.querySelector('.rx-fix')?.remove()
      }
      input.onkeydown = e => {
        if (e.key === 'Enter' && !e.isComposing && !e.shiftKey) {
          e.preventDefault()
          control('check').click()
        }
      }
      reply.querySelectorAll('.sr-keys button').forEach(b=>b.onpointerdown=e=>e.preventDefault())
    }
    if (hint) showHint()
    if (focus) (input || control('speak')).focus()
  }
  function showHint() {
    const area = reply.querySelector('.sr-hint')
    const first = Study.words(t.text)[0]
    area.hidden = false
    if (settings.hint) area.innerHTML = settings.hint
    else area.textContent = t.gap ? '想一想「'+t.gap.cue+'」怎么表达。' :
      '试着用 '+first+' 开头。示范里有 '+Study.words(t.text).length+' 个词。'
    control('hint').hidden = true
    area.scrollIntoView({block:'nearest'})
  }
  function reveal() {
    stop()
    revealed = true
    const own = recalled && !blocks && match?.ok && !hint ? '收起示范后写对了' : blocks && match?.ok ? '顺序拼对了，跟着说一遍' : match?.ok ? '写法和参考表达一致' : !run.helped ? '对照一下刚才说的' : '看示范，再跟读一次'
    const accepted = match?.ok && match.text !== t.text
    const explain = settings.why || t.gap?.why
    reply.innerHTML = `<div class="sr-model" tabindex="-1">
      <b>${esc(own)}</b>
      ${!blocks && draft ? '<p class="sr-your">你写的 · '+esc(draft)+'</p>' : ''}
      ${match?.note ? '<small>'+esc(match.note)+'</small>':''}
      <p lang="${t.lang}">${esc(t.text)}</p>
      ${accepted ? '<small>你用的是另一种参考表达。上面是录音里的说法。</small>':''}
      <div class="sr-line-actions">${button('normal',icon('play')+'听示范')}${button('slow','慢速')}
      ${clip(t)?button('shadow','跟读对照'):''}</div>
      ${explain?'<p class="sr-why">'+esc(explain)+'</p>':''}
      ${settings.extra?.(match) || ''}
    </div>
    ${run.helped ? '<p class="sr-note">这句会留在复习里，下次试着不用提示。</p>' +
      button('again',next+icon('next'),'sr-primary') + button('retryBlind','收起示范，自己再试','sr-soft') :
      '<div class="sr-rate">'+button('again','还要练','sr-soft')+button('pass',(match?.ok?next:'我说出来了')+icon('next'),'sr-primary')+'</div>'}`
    reply.querySelector('.sr-model').focus({preventScroll:true})
    reply.scrollIntoView({block:'nearest'})
    if (!u.mute) hear(s,control('normal'),t)
  }
  editor()
  return (action,b) => {
    if (revealed) {
      if (action === 'normal' || action === 'slow') return hear(s,b,t,action === 'slow' ? .75 : 1)
      if (action === 'shadow' && clip(t)) {
        stop()
        shadowStudio(t.src,t.text,clip(t).levels,btn('回到实战','closeBox()','link'),t.lang)
      }
      if (action === 'retryBlind' && run.helped) {
        stop()
        draft=''
        blocks=revealed=hint=false
        puzzle=handleTile=match=undefined
        recalled=true
        editor(true)
        reply.scrollIntoView({block:'nearest'})
        return
      }
      if (action === 'pass' && !run.helped) finish(match?.ok?'typed':'self')
      if (action === 'again') finish('retry')
      return
    }
    if (action === 'blocks' && parts.length>1 && !blocks) {
      stop()
      if (!help()) return
      blocks=true
      recalled=false
      match=null
      return editor(true)
    }
    if (blocks && action.startsWith('pt')) return handleTile(action,b)
    if (blocks && action==='tileAudio') return hear(s,b,t)
    if (action === 'type' || action === 'speak') {
      stop()
      blocks=false
      s.data.typing = action === 'type'
      match = null
      if (saveLocal(s)) editor(true)
    }
    if (action === 'letter') {
      const input = reply.querySelector('textarea')
      input.focus()
      if (input.value.length >= input.maxLength && input.selectionStart === input.selectionEnd) return
      input.setRangeText(b.textContent,input.selectionStart,input.selectionEnd,'end')
      input.dispatchEvent(new Event('input'))
    }
    if (action === 'hint' && help()) {hint=true;showHint()}
    if (action === 'reveal' || (action === 'model' && help())) return reveal()
    if (action === 'check') {
      reply.querySelector('.rx-fix')?.remove()
      match = (settings.compare || Study.compare)(t,draft)
      if (match.ok) return reveal()
      if (!match.empty) recalled=false
      if (!match.empty && !help()) return
      const note = reply.querySelector('.sr-feedback')
      note.hidden = false
      note.textContent = match.note
      if (!match.empty) PracticeRepair.mount(reply,t,match.text,control('check'),()=>PracticeSession.valid(s))
      ;(reply.querySelector('.rx-fix')||note).scrollIntoView({block:'nearest'})
      if (match.empty) reply.querySelector('textarea').focus()
    }
  }
}
