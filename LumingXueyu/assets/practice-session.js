// Shared ownership, compare-before-write and playback for the offline notebooks.
const PracticeSession = (() => {
  const slot = name => storageKey() + '|' + name + '-' + studyPath() + '-' + (u.age ?? 0)
  const available = () => !staffAccount() && sessionCurrent()
  function hasLocal() {
    try {
      const prefix=storageKey()+'|'
      return Object.keys(ls).some(k=>k.startsWith(prefix)&&
        /^(scenes|goals|words|transfer|listen|mix|missions|pocket|field|pairs|voicebox)-/.test(k.slice(prefix.length)))
    } catch { return false }
  }
  const clip = line => {
    const track = line.src.startsWith('voicebox-') ? VoiceBoxClips[line.src] :
      line.src.startsWith('pair-') ? PairClips[line.src] :
      line.src.startsWith('field-') ? FieldClips[line.src] :
      line.src.startsWith('pocket-') ? PocketClips[line.src] :
      line.src.startsWith('mission-') ? MissionClips[line.src] :
      line.src.startsWith('read-') ? ReaderClips[line.src] :
      line.src.startsWith('transfer-') ? TransferClips[line.src] : SceneClips[line.src]
    return track?.text === line.text ? track : null
  }
  function start(name) {
    const key = slot(name)
    let raw
    try { raw = ls.getItem(key) } catch {}
    return {name, key, raw, ticket:sessionKey, day:today()}
  }
  function current(s) {
    return s.root?.isConnected && available() && slot(s.name) === s.key && s.ticket === sessionKey && s.day === today()
  }
  function valid(s) {
    if (!s.root?.isConnected) return false
    if (s.mix) {
      s.mix.host.root = s.root
      if (!valid(s.mix.host)) return false
    }
    if (current(s)) {
      try { if (s.raw === undefined || s.raw === ls.getItem(s.key)) return true } catch { return true }
    }
    stop()
    if (sessionCurrent()) go(0)
    notice('学习档案或实战记录已变化，请重新打开。')
    return false
  }
  function saveLocal(s) {
    if (!valid(s)) return false
    if (s.mix && !s.mix.carry()) return false
    try {
      const raw = JSON.stringify(s.data)
      ls.setItem(s.key,raw)
      s.raw = raw
    } catch {
      if (!s.warned) notice('本机空间不足，本次可以继续练习，记录可能无法保留。')
      s.warned = true
    }
    return true
  }
  // Only one source may play. Clear ended callbacks before navigating, switching
  // speeds or opening the existing (permission-gated) shadow studio.
  let playing
  function stop() {
    if (!playing) return
    const {audio,b,label} = playing
    playing.line?.classList.remove('sr-playing')
    playing = null
    audio.onended = audio.onerror = audio.onpause = null
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    b.removeAttribute('aria-pressed')
    if (label) b.setAttribute('aria-label',label)
    b.innerHTML = b.dataset.idle
    b.closest('[data-line]')?.classList.remove('sr-playing')
  }
  function hear(s,b,t,rate=1,next,line) {
    const toggle = playing?.b === b
    stop()
    if (toggle || !current(s) || document.hidden || dlg.open) return
    const failed = () => {
      if (!current(s)) return
      const subtitle = s.root.querySelector('.sr-caption')
      if (subtitle && b.closest('.sr-partner')) {
        subtitle.hidden = false
        s.root.querySelector('[data-sr="caption"]').setAttribute('aria-expanded','true')
        s.root.querySelector('[data-sr="caption"]').textContent = '收起字幕'
      }
      notice('没能播放，请看文字或再点一次。')
    }
    if (!clip(t)) return failed()
    const audio = s.root.querySelector('audio')
    const label = b.getAttribute('aria-label')
    if (label) b.setAttribute('aria-label','停止播放')
    b.dataset.idle = b.innerHTML
    b.setAttribute('aria-pressed','true')
    b.textContent = '停止'
    const token = playing = {audio,b,line,label}
    line?.classList.add('sr-playing')
    b.closest('[data-line]')?.classList.add('sr-playing')
    audio.src = t.src
    audio.playbackRate = rate
    audio.onended = () => {
      if (playing !== token) return
      stop()
      if (next && current(s) && !document.hidden && !dlg.open) next()
    }
    audio.onpause = () => { if (playing === token && !audio.ended) stop() }
    audio.onerror = () => { if (playing === token) { stop(); failed() } }
    audio.play().catch(() => { if (playing === token) { stop(); failed() } })
    return true
  }
  const player = '<audio hidden preload="none"></audio>'
  return {start, current, valid, saveLocal, available, hasLocal, clip, stop, hear, player}
})()
