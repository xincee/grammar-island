const miArt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" class="actor laomi" role="img" aria-label="戴着海蓝耳机的海獭老米老师">
<circle cx="80" cy="80" r="79" fill="#ffe8b1"/>
<g fill="#fffaf0"><path d="M15 54l3 7 7 3-7 3-3 7-3-7-7-3 7-3zm116-32 3 6 6 3-6 2-3 7-3-7-6-2 6-3Z"/><circle cx="31" cy="30" r="3"/></g>
<g stroke="#303d50" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">
<path d="M33 140Q39 104 79 102Q117 102 128 140Q83 175 33 140Z" fill="#1b9d9e"/>
<path d="M53 144Q77 155 107 144" fill="none" stroke="#faffec" stroke-width="6"/>
<path d="M47 111Q77 125 108 111L89 130L100 140L77 134L70 130Z" fill="#fa7357"/>
<path d="M23 81C17-11 139-11 137 81L126 81C125 3 35 4 34 81Z" fill="#3a9eae"/>
<g fill="#aa613c"><circle cx="35" cy="54" r="15"/><circle cx="125" cy="54" r="15"/></g>
<path fill="#c47c4e" d="M29 82C29 51 48 33 70 32L66 23Q76 22 82 29L91 23L90 32Q131 38 131 82C138 134 22 134 29 82Z"/>
<path fill="#ffdfa7" stroke="none" d="M34 85Q34 44 64 54Q80 63 96 54Q126 45 126 85C126 130 34 130 34 85"/>
<g class="eyes" fill="#263649" stroke="none"><ellipse cx="58" cy="76" rx="6" ry="8"/><ellipse cx="102" cy="76" rx="6" ry="8"/><g fill="white"><circle cx="56" cy="73" r="2.4"/><circle cx="100" cy="73" r="2.4"/></g></g>
<path d="M51 63l7-2m44 0 7 2" stroke="#874329" fill="none"/>
<g fill="#ff9981" stroke="none"><ellipse cx="49" cy="89" rx="9" ry="5"/><ellipse cx="111" cy="89" rx="9" ry="5"/></g>
<ellipse cx="80" cy="95" rx="23" ry="16" fill="#fff6de" stroke="none"/>
<ellipse class="voice" cx="80" cy="99" rx="7" ry="6" fill="#d95852"/>
<path d="M74 84Q80 81 86 84Q80 94 74 84" fill="#27394c"/>
<path d="M80 89V94Q74 100 69 95M80 94Q86 100 91 95M57 94L41 91M58 99L42 102M103 94L119 91M102 99L118 102" fill="none" stroke-width="2.4"/>
<g fill="#246f8c"><rect x="14" y="60" width="21" height="41" rx="10"/><rect x="125" y="60" width="21" height="41" rx="10"/></g>
<path d="M21 71V87M139 71V87" stroke="#7ce5d7" stroke-width="6"/>
<g transform="rotate(23 124 123)"><rect x="117" y="115" width="14" height="34" rx="6" fill="#31556e"/><rect x="111" y="94" width="26" height="30" rx="12" fill="#7cded7"/><path d="M112 106H126M112 113H126" stroke-width="2.5"/><path d="M114 121H134" stroke="#fff3bc" stroke-width="4"/></g>
<path d="M105 142Q99 131 111 129Q113 122 123 128Q135 136 121 145Q110 152 105 142Z" fill="#c37e50"/>
</g></svg>`
function miGuide(pair=false,note,lang='en'){
 return '<div class="flex mentor mi-instructor">'+miArt+'<div><b>老米老师 · '+(lang==='es'?'西语':'英语')+'示范</b><small>'+(note||(pair?'丹妮老师出题，我来读给你听。':'先听整句，再跟着我的节奏读。'))+'</small></div></div>'
}
function listeningPlayer(topic) {
  return (
    '<audio aria-label="例句音频" controls preload="metadata" src="a' +
    (u.age || 0) +
    '_' +
    topic +
    '.m4a"></audio>' +
    '<div class="listen-tools"><button aria-pressed="false" onclick="slowAudio(this)">慢速 0.75×</button><button onclick="restartAudio()">重听</button><button aria-pressed="false" onclick="repeatAudio(this)">连听三遍</button></div>' +
    '<small class="listen-state" role="status"></small>'
  )
}
let mouthFrame = 0
const stillVoice = matchMedia('(prefers-reduced-motion: reduce)')
function clearVoice() {
  cancelAnimationFrame(mouthFrame)
  const actor = dlg.querySelector('.mentor .laomi')
  if (actor) {
    actor.classList.remove('speaking')
    actor.style.removeProperty('--opening')
  }
}
let speechGeneration=0
function stopTutorSpeech(){
  speechGeneration++
  if(window.IslandVoice?.hush) IslandVoice.hush()
  else window.speechSynthesis?.cancel()
}
function pauseIslandMedia(){
  if(typeof SceneRoom!=='undefined')SceneRoom.stop()
  if(typeof StartRelay!=='undefined')StartRelay.stop()
  FilmPlayer.suspend()
  // The native onPause bridge can run before the browser becomes hidden.
  if(shadowTake)discardTake('跟读已暂停，本次录音已清除。')
  echoStop()
  stopReader(false)
  stopCapture('语音输入已暂停，点击重新开始。')
  stopBayStory()
  stopTutorSpeech()
  endFilmAudio()
  clearVoice()
  document.querySelectorAll('audio,video').forEach(media=>{
    media.dataset.repeats='0'
    media.pause()
  })
}
window.addEventListener('pagehide',pauseIslandMedia)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseIslandMedia()})
function stopListening() {
  echoStop(true)
  leaveTutor()
  stopTutorSpeech()
  hushSpanish()
  endFilmAudio()
  releaseShadow()
  clearVoice()
  for(const audio of dlg.querySelectorAll('audio')){
    audio.dataset.repeats = '0'
    audio.pause()
  }
}
function animateVoice(audio) {
  clearVoice()
  const actor = dlg.querySelector('.mentor .laomi')
  const track = (voiceTracks[audio.getAttribute('src')] || BayAudio[audio.getAttribute('src')] || ReaderClips[audio.getAttribute('src')] || EchoClips[audio.getAttribute('src')])?.levels
  if (!actor || !track) return
  function update() {
    if (
      !dlg.open ||
      !dlg.contains(audio) ||
      stillVoice.matches ||
      audio.ended ||
      audio.paused ||
      audio.seeking ||
      audio.muted ||
      !audio.volume ||
      audio.readyState < 2
    )
      return clearVoice()
    const frame = Math.floor(audio.currentTime * 25)
    const value = parseInt(track[frame] || '0', 16)
    actor.classList.add('speaking')
    actor.style.setProperty('--opening', value / 15)
    mouthFrame = requestAnimationFrame(update)
  }
  update()
}
function slowAudio(button) {
  const audio = dlg.querySelector('audio')
  audio.playbackRate = audio.playbackRate === 0.75 ? 1 : 0.75
  button.setAttribute('aria-pressed', String(audio.playbackRate === 0.75))
}
function reportRepeat(audio) {
  const state = dlg.querySelector('.listen-state')
  const button = dlg.querySelector('.listen-tools button:last-child')
  const left = Number(audio.dataset.repeats) || 0
  if (button) {
    button.setAttribute('aria-pressed', String(left > 0))
    button.textContent = left ? '取消连听' : '连听三遍'
    state.textContent = left ? '第 ' + (4 - left) + ' 遍，共 3 遍' : ''
  }
}
async function restartAudio(left = 0) {
  const audio = dlg.querySelector('audio')
  audio.dataset.repeats = String(left)
  reportRepeat(audio)
  audio.currentTime = 0
  try {
    await audio.play()
  } catch {
    if (!dlg.contains(audio)) return
    audio.dataset.repeats = '0'
    reportRepeat(audio)
    notice('请点播放器上的播放键重试')
  }
}
function repeatAudio() {
  const audio = dlg.querySelector('audio')
  if (Number(audio.dataset.repeats) > 0) {
    audio.dataset.repeats = '0'
    reportRepeat(audio)
    audio.pause()
  } else restartAudio(3)
}
function teacherAudio(event) {
  const audio = event.target
  if (audio.tagName !== 'AUDIO' || !dlg.contains(audio)) return
  if (['playing', 'volumechange', 'seeked', 'ratechange'].includes(event.type)) {
    if (event.type === 'ratechange')
      dlg
        .querySelector('.listen-tools button')
        ?.setAttribute('aria-pressed', String(audio.playbackRate === 0.75))
    return animateVoice(audio)
  }
  clearVoice()
  if (event.type === 'ended' || event.type === 'error') {
    const n = Number(audio.dataset.repeats)
    if (event.type === 'ended' && n > 1) return restartAudio(n - 1)
    audio.dataset.repeats = '0'
    reportRepeat(audio)
    if (n === 1 && event.type === 'ended') dlg.querySelector('.listen-state').textContent = '三遍已听完'
  }
}
for (const type of [
  'playing',
  'volumechange',
  'ratechange',
  'pause',
  'ended',
  'waiting',
  'seeking',
  'seeked',
  'error',
])
  document.querySelector('dialog').addEventListener(type, teacherAudio, true)
stillVoice.addEventListener?.('change', () => {
  const audio = dlg.querySelector('audio')
  if (audio) animateVoice(audio)
})

// Keep word boundaries and apostrophes, including the one after a plural (boys’). Punctuation and capitalization do not affect the grade.
function compareDictation(sentence, draft) {
  const words = (s) =>
    s
      .normalize('NFKC')
      .replace(/[‘’]/g, "'")
      .match(/[a-zA-Z0-9]+(?:'[a-zA-Z0-9]+)*(?:(?<=[sS])'(?![a-zA-Z0-9]))?|[^\x00-\x7f\s，。！？；：“”【】、…—]+/g) || []
  const a = words(sentence),
    b = words(draft)
  const same = (i, j) => a[i].toLowerCase() === b[j].toLowerCase()
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => i + j),
  )
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + Number(!same(i - 1, j - 1)))
    }
  const edits = []
  let i = a.length,
    j = b.length
  while (i || j) {
    if (i && j && same(i - 1, j - 1)) {
      i--
      j--
      continue
    }
    if (i && j && d[i][j] === d[i - 1][j - 1] + 1)
      edits.push({ type: '替换', position: i, expected: a[--i], actual: b[--j] })
    else if (i && d[i][j] === d[i - 1][j] + 1)
      edits.push({ type: '漏写', position: i, expected: a[--i] })
    else edits.push({ type: '多写', position: j, actual: b[--j] })
  }
  return edits.reverse()
}
async function dictate(previous, premium=previous?.premium || false) {
  const marker = dlg.firstElementChild
  // 会员关闭时用本机课程出题，不需要登录和权益。
  const list = premium
    ? await call('practice')
    : bank.map((x) => ({ topic: x.id, title: x.v[0] }))
  if (dlg.firstElementChild !== marker) return
  const pool = list.filter((x) => get(x.topic) && hasVoice(x.topic) && (!previous || !previous.used.includes(x.topic)))
  if (!pool.length) return notice('暂无可用听写题')
  const level = previous?.level || u.focusLevel
  const preferred = pool.filter((x) => get(x.topic).level === level)
  const candidates = preferred.length ? preferred : pool
  const x = candidates[Math.floor(Math.random() * candidates.length)]
  const session = previous || { premium, used: [], first: 0, fixed: 0, level, total: Math.min(5, pool.length) }
  session.used.push(x.topic)
  const sentence = example(x.topic)
  box(
    '专项听写 · ' + session.used.length + ' / ' + session.total,
    miGuide(true) +
      info(get(x.topic).level + ' · ' + x.title) +
      listeningPlayer(x.topic) +
      '<label>写下听到的英文句子<textarea id="dictation" lang="en" rows="2" maxlength="400" autocomplete="off" spellcheck="false" autocorrect="off"></textarea></label>' +
      '<small>忽略大小写和句末标点，注意单词顺序和缩写。仅在本页核对。</small>' +
      '<button id="checkSentence" class="primary">检查</button><div id="wordFeedback" aria-live="polite"></div>' +
      btn('返回', premium ? 'orders()' : 'closeBox()'),
  )
  const input = $('#dictation'),
    feedback = $('#wordFeedback'),
    check = $('#checkSentence')
  let attempts = 0,
    done = false
  function reset() {
    if (done) return
    feedback.replaceChildren()
    check.hidden = false
  }
  input.oninput = reset
  check.onclick = () => {
    if (done || check.hidden) return
    if (!input.value.trim()) return notice('请先写下听到的句子')
    const edits = compareDictation(sentence, input.value)
    attempts++
    check.hidden = true
    if (edits.length) {
      feedback.innerHTML =
        '<h3>有 ' +
        edits.length +
        ' 处可以改进</h3>' +
        edits
          .map((e) =>
            info(
              e.type +
                ' · ' +
                (e.type === '多写' ? '你的答案' : '原句') +
                '第 ' +
                e.position +
                ' 词 · ' +
                (e.actual || '') +
                (e.actual && e.expected ? ' → ' : '') +
                (e.expected || ''),
            ),
          )
          .join('') +
        '<details class="term"><summary>查看完整原句</summary><blockquote>' +
        esc(sentence) +
        '</blockquote></details><button class="soft">隐藏提示，重听订正</button>'
      feedback.querySelector('button').onclick = () => {
        reset()
        input.focus()
        restartAudio()
      }
    } else {
      done = true
      input.readOnly = true
      if (attempts === 1) session.first++
      else session.fixed++
      tone()
      const end = session.used.length === session.total
      feedback.innerHTML =
        '<h3>' +
        (attempts === 1 ? '听写正确' : '订正成功') +
        '</h3>' +
        info(sentence) +
        (end
          ? info(
              '本轮 ' +
                session.total +
                ' 句 · 首次答对 ' +
                session.first +
                ' · 订正成功 ' +
                session.fixed,
            )
          : '') +
        '<button class="primary">' +
        (end ? '再练一轮' : '下一句') +
        '</button>' +
        btn('查看语法', 'learn(' + x.topic + ')', 'soft')
      const next = feedback.querySelector('button')
      next.onclick = async () => {
        next.disabled = true
        try {
          await dictate(end ? undefined : session, premium)
        } finally {
          next.disabled = false
        }
      }
    }
    feedback.scrollIntoView({ block: 'nearest' })
  }
}
