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
  const actor = dlg.querySelector('.mentor .tutor1')
  if (actor) {
    actor.classList.remove('speaking')
    actor.style.removeProperty('--opening')
  }
}
function stopListening() {
  endFilmAudio()
  releaseShadow()
  clearVoice()
  const audio = dlg.querySelector('audio')
  if (audio) {
    audio.dataset.repeats = '0'
    audio.pause()
  }
}
function animateVoice(audio) {
  clearVoice()
  const actor = dlg.querySelector('.mentor .tutor1')
  const track = voiceTracks[audio.getAttribute('src')]?.levels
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

// Keep word boundaries and apostrophes. Punctuation and capitalization do not affect the grade.
function compareDictation(sentence, draft) {
  const words = (s) =>
    s
      .normalize('NFKC')
      .replace(/[‘’]/g, "'")
      .match(/[a-zA-Z0-9]+(?:'[a-zA-Z0-9]+)*|[^\x00-\x7f\s，。！？；：“”【】、…—]+/g) || []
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
async function dictate(previous) {
  const marker = dlg.firstElementChild
  const list = await call('practice')
  if (dlg.firstElementChild !== marker) return
  const pool = list.filter((x) => get(x.topic) && (!previous || !previous.used.includes(x.topic)))
  if (!pool.length) return notice('暂无可用听写题')
  const level = previous?.level || u.focusLevel
  const preferred = pool.filter((x) => get(x.topic).level === level)
  const candidates = preferred.length ? preferred : pool
  const x = candidates[Math.floor(Math.random() * candidates.length)]
  const session = previous || { used: [], first: 0, fixed: 0, level, total: Math.min(5, pool.length) }
  session.used.push(x.topic)
  const sentence = example(x.topic)
  box(
    '专项听写 · ' + session.used.length + ' / ' + session.total,
    guide(1) +
      info(get(x.topic).level + ' · ' + x.title) +
      listeningPlayer(x.topic) +
      '<label>写下听到的英文句子<textarea id="dictation" lang="en" rows="2" maxlength="400" autocomplete="off" spellcheck="false" autocorrect="off"></textarea></label>' +
      '<small>忽略大小写和句末标点，注意单词顺序和缩写。仅在本页核对。</small>' +
      '<button id="checkSentence" class="primary">检查</button><div id="wordFeedback" aria-live="polite"></div>' +
      btn('返回', 'orders()'),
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
          await dictate(end ? undefined : session)
        } finally {
          next.disabled = false
        }
      }
    }
    feedback.scrollIntoView({ block: 'nearest' })
  }
}
