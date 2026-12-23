// Short, local-only takes. No blob URL, storage key, transcription or model request.
async function recordingSettings(target) {
  const child = (await call('relations')).children.find((x) => x.id === target)
  if (!child?.minor) return relations()
  box(
    '本机跟读录音',
    info(
      child.name + ' · ' + (child.mayRecord ? '所有家长已同意' : '所有已绑定家长同意后才能开始录音。'),
    ) +
      '<p>孩子可在本机录下最多 12 秒的跟读，听自己的声音、比较时长和停顿。关闭练习或切到后台会清除录音。</p>' +
      info(
        '语法岛不会上传这段录音。此项许可不开放系统转写或 AI 语音陪练。关闭后不能开始新录音，家庭绑定变化会重置许可。',
      ) +
      '<label class="flex"><input id="record-consent" type="checkbox" ' +
      (child.localRecording ? 'checked' : '') +
      '>我同意孩子在本机进行跟读录音</label>' +
      btn('保存录音许可', 'updateRecording(' + target + ')', 'primary') +
      btn('返回家庭与学校', 'relations()'),
  )
}
async function updateRecording(target) {
  await call('familyRecording', { target, allow: $('#record-consent').checked })
  await relations()
  notice('已更新本机录音许可')
}
const shadowFeedback = (reference, levels) => {
  function span(track) {
    const steps = [...track].map((x) => parseInt(x, 16))
    const from = steps.findIndex((n) => n > 2)
    if (from < 0) return { duration: 0, rest: 0 }
    let to = steps.length - 1
    while (steps[to] <= 2) to--
    let longest = 0,
      n = 0,
      voice = 0
    for (let i = from; i <= to; i++) {
      if (steps[i] <= 2) n++
      else {
        voice++
        n = 0
      }
      longest = Math.max(n, longest)
    }
    return { duration: voice >= 5 ? (to - from + 1) / 25 : 0, rest: longest / 25 }
  }
  const a = span(reference),
    b = span(levels)
  if (!b.duration) return '音量太低或声音太短，靠近一点再读一次。'
  const time =
    '去掉首尾静音，示范约 ' + a.duration.toFixed(1) + ' 秒，你约 ' + b.duration.toFixed(1) + ' 秒。'
  if (b.rest >= Math.max(0.64, a.rest + 0.35))
    return time + ' 中间有一段较长的停顿，可分两小段练，再连起来。'
  if (b.duration > a.duration * 1.45) return time + ' 可以先慢速听一遍，再试着连贯地说出来。'
  if (b.duration < a.duration * 0.66) return time + ' 再听听句尾，看看有没有读完整。'
  return time + ' 时长很接近。对照听听重音和句尾。'
}
function shadowEnvelope(buffer) {
  const samples = buffer.getChannelData(0),
    chunk = Math.round(buffer.sampleRate / 25),
    rms = []
  for (let i = 0; i < samples.length && rms.length < 300; i += chunk) {
    let sum = 0,
      end = Math.min(i + chunk, samples.length)
    for (let j = i; j < end; j++) sum += samples[j] * samples[j]
    rms.push(Math.sqrt(sum / (end - i)))
  }
  const peak = Math.max(200 / 32768, [...rms].sort((a, b) => a - b)[Math.floor(0.95 * rms.length)])
  return rms
    .map((x) =>
      Math.round(15 * Math.min(1, Math.max(0, (x / peak - 0.045) * 1.06) ** 0.55)).toString(16),
    )
    .join('')
}
function waveBars(levels) {
  const bars = [],
    size = 58
  for (let i = 0; i < size; i++) {
    const start = Math.floor((i * levels.length) / size),
      end = Math.ceil(((i + 1) * levels.length) / size)
    const high = Math.max(0, ...[...levels.slice(start, end)].map((c) => parseInt(c, 16)))
    bars.push('<i style="height:' + (2 + high * 2) + 'px"></i>')
  }
  return '<div class="shadow-bars" aria-hidden="true">' + bars.join('') + '</div>'
}
let shadowTake
function resetTake(t) {
  clearTimeout(t.limit)
  clearInterval(t.timer)
  t.limit = null
  if (t.token && window.IslandShadow) IslandShadow.discard(t.token)
  t.token = null
  if (t.recorder) {
    t.recorder.ondataavailable = t.recorder.onstop = t.recorder.onerror = null
    if (t.recorder.state !== 'inactive') {
      try {
        t.recorder.stop()
      } catch {}
    }
    t.recorder = null
  }
  if (t.source) {
    t.source.onended = null
    try {
      t.source.stop()
    } catch {}
    t.source.disconnect()
    t.source = null
  }
  t.stream?.getTracks().forEach((track) => track.stop())
  t.stream = null
  t.parts = []
  if (t.buffer) for (let i = 0; i < t.buffer.numberOfChannels; i++) t.buffer.getChannelData(i).fill(0)
  t.buffer = null
  if (t.context) t.context.close().catch(() => {})
  t.context = null
  t.levels = ''
  t.reference.pause()
  t.reference.currentTime = 0
  t.chain = false
}
function releaseShadow() {
  const old = shadowTake
  if (!old) return
  shadowTake = null
  resetTake(old)
}
function shadowLesson(topic, back = false) {
  const src = 'a' + (u.age || 0) + '_' + topic + '.m4a'
  if (!voiceTracks[src]) return notice('这节课还没有跟读音频')
  box(
    '老米老师的跟读屋',
    miGuide() +
      '<div class="shadow-text" lang="en">' +
      esc(example(topic)) +
      '</div>' +
      '<div class="shadow-voice"><b>老米示范<em>' +
      (voiceTracks[src].levels.length / 25).toFixed(1) +
      ' 秒</em></b>' +
      waveBars(voiceTracks[src].levels) +
      '<audio hidden preload="metadata" src="' +
      src +
      '"></audio><div class="shadow-actions"><button class="soft" id="shadow-normal">听原速</button><button class="soft" id="shadow-slow">听慢速</button></div></div>' +
      '<div id="shadow-mine" class="shadow-voice"></div><div id="shadow-status" role="status"></div><div id="shadow-controls"></div>' +
      '<small class="shadow-privacy">录音只在本机回放，最多 12 秒。退出或切到后台就会清除。只对照时长和停顿，不评判发音对错。</small>' +
      btn(
        back ? '返回课程' : '再换一句',
        back ? 'learn(' + topic + ')' : 'anotherShadow(' + topic + ')',
        'link',
      ),
  )
  const t = (shadowTake = {
    reference: dlg.querySelector('audio'),
    original: voiceTracks[src].levels,
    levels: '',
    parts: [],
  })
  t.reference.onended = () => {
    if (t !== shadowTake || t.state !== 'reference') return
    if (t.chain) playTake()
    else showShadow(t.levels ? 'ready' : 'idle')
  }
  t.reference.onerror = () => {
    if (t === shadowTake && ['reference', 'ready', 'idle', 'blocked'].includes(t.state))
      showShadow(t.levels ? 'ready' : 'idle', '示范暂时无法播放，请换一句重试。')
  }
  $('#shadow-normal').onclick = () => playTeacher(1)
  $('#shadow-slow').onclick = () => playTeacher(0.75)
  showShadow('idle')
}
function anotherShadow(topic) {
  const ids = bank.filter((x) => x.id < 1000 && x.id !== topic)
  shadowLesson(ids[Math.floor(Math.random() * ids.length)].id)
}
function showShadow(state, message = '') {
  const t = shadowTake
  if (!t) return
  t.state = state
  const busy = ['asking', 'recording', 'finishing', 'playing', 'reference'].includes(state)
  $('#shadow-normal').disabled = $('#shadow-slow').disabled = busy
  const mine = $('#shadow-mine')
  mine.innerHTML = t.levels
    ? '<b>我的跟读<em>' + (t.levels.length / 25).toFixed(1) + ' 秒</em></b>' + waveBars(t.levels)
    : ''
  mine.hidden = !t.levels
  const actions = $('#shadow-controls')
  const status = $('#shadow-status')
  const button = (label, fn, cls = 'primary') => {
    const el = document.createElement('button')
    el.className = cls
    el.textContent = label
    el.onclick = fn
    actions.appendChild(el)
  }
  actions.replaceChildren()
  status.textContent = message
  if (state === 'asking') {
    status.textContent = '正在确认录音权限…'
    button('取消', () => discardTake(), 'soft')
  } else if (state === 'recording') {
    status.innerHTML = '<span class="record-dot"></span>正在录音 · <b id="shadow-seconds">0</b> / 12 秒'
    button('结束录音', finishTake)
  } else if (state === 'finishing') status.textContent = '正在整理这次跟读…'
  else if (state === 'reference') {
    status.textContent = t.chain ? '先听示范，接着会播放你的跟读。' : '正在播放示范…'
    button(
      '停止播放',
      () => {
        t.reference.pause()
        t.reference.currentTime = 0
        t.chain = false
        showShadow(t.levels ? 'ready' : 'idle')
      },
      'soft',
    )
  } else if (state === 'playing') {
    status.textContent = '正在播放你的跟读…'
    button(
      '停止回放',
      () => {
        if (window.IslandShadow) IslandShadow.stop(t.token)
        else if (t.source) {
          try {
            t.source.stop()
          } catch {
            discardTake()
          }
        }
      },
      'soft',
    )
  } else if (state === 'ready') {
    status.textContent = message || shadowFeedback(t.original, t.levels)
    button('对照听 · 示范和我的声音', () => playTeacher(1, true))
    button('只听我的跟读', playTake, 'soft')
    button('清除这次录音', () => discardTake('已清除，可以再读一次。'), 'link')
  } else if (!account) {
    if (!message) status.textContent = '可以先听示范跟读。登录后可录下自己的声音。'
    button('登录后录音', cloud)
  } else {
    if (!message) status.textContent = '准备好后，点按开始录音。'
    button('开始录音', beginTake)
    if (state === 'blocked') button('家庭与学校', relations, 'soft')
  }
}
function discardTake(message = '') {
  if (!shadowTake) return
  resetTake(shadowTake)
  showShadow('idle', message)
}
async function playTeacher(speed, chain = false) {
  const t = shadowTake
  if (!t || !['idle', 'ready', 'blocked'].includes(t.state)) return
  t.chain = chain
  t.reference.currentTime = 0
  t.reference.playbackRate = speed
  showShadow('reference')
  try {
    await t.reference.play()
  } catch {
    if (shadowTake === t && t.state === 'reference')
      showShadow(t.levels ? 'ready' : 'idle', '点按播放键重试。')
  }
}
function shadowEvent(token, event, levels = '') {
  const t = shadowTake
  if (!t || !token || t.token !== token) return
  if (event === 'recording' && t.state === 'asking') {
    const start = performance.now()
    showShadow('recording')
    t.timer = setInterval(() => {
      if (t === shadowTake && t.state === 'recording')
        $('#shadow-seconds').textContent = Math.min(12, Math.floor((performance.now() - start) / 1000))
    }, 250)
    clearTimeout(t.limit)
    t.limit = setTimeout(finishTake, 12000)
  } else if (
    event === 'ready' &&
    ['recording', 'finishing'].includes(t.state) &&
    /^[0-9a-f]{1,300}$/.test(levels)
  ) {
    clearTimeout(t.limit)
    clearInterval(t.timer)
    t.levels = levels
    showShadow('ready')
  } else if ((event === 'ended' || event === 'playError') && t.state === 'playing') {
    clearTimeout(t.limit)
    showShadow('ready', event === 'playError' ? '回放中断，可以再试一次。' : '')
  } else {
    const messages = {
      allowed: '麦克风已允许，再点一次开始录音。',
      denied: '麦克风未允许，可以继续听示范。',
      short: '这次太短了，试着读完一句。',
      interrupted: '离开练习时已清除录音。',
    }
    discardTake(messages[event] || '设备暂时不能录音，可以先听示范跟读。')
  }
}
window.shadowEvent = shadowEvent
async function beginTake() {
  const t = shadowTake
  if (!t || !account || !['idle', 'blocked'].includes(t.state)) return
  const identity = account
  const token = (t.token = keygen())
  showShadow('asking')
  const current = () => t === shadowTake && t.token === token
  try {
    if (account.minor !== false && account.minor !== 0) {
      const { allowed } = await call('recordingPermission')
      if (!current()) return
      if (!allowed) {
        t.token = null
        showShadow('blocked', '需要所有已绑定家长同意本机录音。你仍可以听示范跟读。')
        return
      }
    }
    if (!current()) return
    if (document.hidden || !sessionCurrent() || account !== identity) return discardTake('请重新开始。')
    t.limit = setTimeout(() => {
      if (current()) discardTake('等待超时，请重试。')
    }, 60000)
    if (window.IslandShadow) {
      IslandShadow.begin(token)
      return
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || !window.AudioContext)
      throw Error('unsupported')
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
    if (!current() || document.hidden || account !== identity || !sessionCurrent()) {
      stream.getTracks().forEach((track) => track.stop())
      if (current()) discardTake('登录状态已变化，请重试。')
      return
    }
    t.stream = stream
    t.context = new AudioContext()
    t.recorder = new MediaRecorder(stream)
    t.recorder.ondataavailable = (e) => {
      if (current() && e.data.size) t.parts.push(e.data)
    }
    t.recorder.onerror = () => shadowEvent(token, 'failed')
    t.recorder.onstop = async () => {
      if (!current()) return
      stream.getTracks().forEach((track) => track.stop())
      try {
        const data = await new Blob(t.parts, { type: t.recorder.mimeType }).arrayBuffer()
        if (!current()) return
        t.parts = []
        const decoded = await t.context.decodeAudioData(data)
        if (!current()) {
          for (let i = 0; i < decoded.numberOfChannels; i++) decoded.getChannelData(i).fill(0)
          return
        }
        if (decoded.duration < 0.5) return shadowEvent(token, 'short')
        t.buffer = decoded
        shadowEvent(token, 'ready', shadowEnvelope(decoded))
      } catch {
        shadowEvent(token, 'failed')
      }
    }
    t.recorder.start()
    shadowEvent(token, 'recording')
  } catch (e) {
    if (!current()) return
    if (identity.minor && !t.limit) discardTake('暂时无法核对家长许可，请联网再试。')
    else shadowEvent(token, e.name === 'NotAllowedError' ? 'denied' : 'failed')
  }
}
function finishTake() {
  const t = shadowTake
  if (!t || t.state !== 'recording') return
  clearTimeout(t.limit)
  clearInterval(t.timer)
  showShadow('finishing')
  t.limit = setTimeout(() => {
    if (shadowTake === t) discardTake('录音未完成，请重试。')
  }, 6000)
  if (window.IslandShadow) IslandShadow.stop(t.token)
  else if (t.recorder?.state === 'recording') {
    t.recorder.stop()
    t.stream.getTracks().forEach((track) => track.stop())
  }
}
async function playTake() {
  const t = shadowTake
  if (!t?.levels || !['ready', 'reference'].includes(t.state)) return
  t.chain = false
  showShadow('playing')
  const token = t.token
  t.limit = setTimeout(() => {
    if (t === shadowTake && token === t.token) discardTake('回放超时，录音已清除。')
  }, 16000)
  try {
    if (window.IslandShadow) return IslandShadow.play(token)
    const node = (t.source = t.context.createBufferSource())
    node.buffer = t.buffer
    node.connect(t.context.destination)
    node.onended = () => {
      node.disconnect()
      if (t.source === node) {
        t.source = null
        shadowEvent(token, 'ended')
      }
    }
    await t.context.resume()
    if (t === shadowTake && t.token === token) node.start(0, 0, Math.min(12, t.buffer.duration))
  } catch {
    shadowEvent(token, 'playError')
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && shadowTake) discardTake('已切到后台，本次录音已清除。')
})
window.addEventListener('pagehide', releaseShadow)
window.addEventListener('storage', () => {
  if (shadowTake && !sessionCurrent()) releaseShadow()
})
