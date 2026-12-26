// The director's chair. The stage responds to the meaning of the sentence, even if it misses the goal.
let filmAudio = null,
  shoot = null
function endFilmAudio() {
  if (!filmAudio) return
  const a = filmAudio
  filmAudio = null
  a.onended = a.onerror = null
  a.pause()
  const label = $('#film-voice')
  if (label) label.textContent = label.closest('#ink-stage') ? '听参考台词' : '听这句话'
}
window.addEventListener('pagehide', endFilmAudio)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) endFilmAudio()
})
async function speakFilm(take = shoot?.take) {
  if (filmAudio) return endFilmAudio()
  if (!take?.valid || !$('#film-voice')) return
  const audio = (filmAudio = new Audio(IslandStudio.track(take)))
  $('#film-voice').textContent = '停止播放'
  audio.onended = () => {
    if (filmAudio === audio) endFilmAudio()
  }
  const error = () => {
    if (filmAudio !== audio) return
    endFilmAudio()
    notice('这一句暂时不能播放，仍可继续拍摄。')
  }
  audio.onerror = error
  try {
    await audio.play()
  } catch {
    error()
  }
}
const filmProgress = () => IslandStudio.progress(u.films, u.age || 0)
function filmMenu() {
  const { counts, total, next } = filmProgress()
  const { svg, shore } = HarborArt
  box(
    '句子导演',
    '<div class="film-topline"><span>' +
      profiles[u.age || 0] +
      '</span><b>完成 ' +
      total +
      ' / 12 幕</b></div>' +
      '<p>选词拼出一句英语，小岛就照着演。试试换一个词，让故事走向另一个结局。</p>' +
      (next !== null
        ? btn(total ? '接着拍下一幕' : '开拍第一幕', 'filmStart(' + next + ')', 'primary')
        : '') +
      '<div class="reel-menu">' +
      IslandStudio.titles
        .map((title, k) =>
          btn(
            svg(330, 215, shore(k, 165, 179, 1), 'reel-island') +
              '<span class="grow"><small>' +
              islands[k] +
              ' · ' +
              counts[k] +
              ' / 3 幕</small><b>' +
              title +
              '</b><em>' +
              IslandStudio.skills[k] +
              '</em></span>' +
              icon('next'),
            'filmRoll(' + k + ')',
            'reel-link reel-' + k,
          ),
        )
        .join('') +
      '</div>' +
      btn('自己写台词', 'inkMenu()', 'soft') +
      crewLink(true) +
      btn('查看纪念册 · ' + counts.filter((n) => n === 3).length + ' / 4', 'filmShelf()', 'soft') +
      btn('返回首页', 'go(0)', 'link'),
  )
}
function filmRoll(k) {
  const { scripts, done } = filmProgress()
  box(
    IslandStudio.titles[k],
    '<div class="film-topline"><span>' +
      islands[k] +
      ' · ' +
      names[k] +
      '老师</span><b>' +
      IslandStudio.skills[k] +
      '</b></div>' +
      scripts
        .map((m, i) =>
          m.k !== k
            ? ''
            : btn(
                '<span class="reel-number">' +
                  (done[i] ? icon('check') : '0' + (m.i + 1)) +
                  '</span><span class="grow">' +
                  m.task +
                  '<small>看过 ' +
                  IslandStudio.endings(m).filter((r) => u.films?.[m.id] & r.bit).length +
                  ' / ' +
                  IslandStudio.endings(m).length +
                  ' 种结局</small></span>' +
                  icon('next'),
                'filmStart(' + m.id + ')',
                'reel-link',
              ),
        )
        .join('') +
      btn('返回剧本', 'filmMenu()', 'link'),
  )
}
function filmShelf() {
  const { counts, total, scripts } = filmProgress()
  const { svg, shore } = HarborArt
  let seen = 0,
    all = 0
  for (const m of scripts) {
    const variants = IslandStudio.endings(m)
    all += variants.length
    seen += variants.filter((x) => u.films?.[m.id] & x.bit).length
  }
  box(
    '海岛纪念册',
    info(
      '本模式已完成 ' +
        total +
        ' 幕，看过 ' +
        seen +
        ' / ' +
        all +
        ' 种结局。每岛完成三幕，保存一张纪念画。',
    ) +
      '<div class="reel-gallery">' +
      counts
        .map((n, k) =>
          btn(
            svg(340, 230, shore(k, 170, 194, 1), 'reel-island') +
              '<span>' +
              islands[k] +
              '</span><small>' +
              (n === 3 ? '已收藏' : '还差 ' + (3 - n) + ' 幕') +
              '</small>',
            'filmRoll(' + k + ')',
            'reel-card reel-' + k + (n === 3 ? ' completed' : ''),
          ),
        )
        .join('') +
      '</div>' +
      btn('返回剧本', 'filmMenu()', 'link'),
  )
}
function filmStart(id, values = [null, null]) {
  const m = IslandStudio.mission(id)
  if (m.age !== (u.age || 0)) return filmMenu()
  shoot = { m, values: [...values], take: null, wet: true }
  box(m.title, '<div id="director"></div>')
  dlg.classList.add('cinema')
  shoot.el = $('#director')
  filmCompose()
}
function isDirecting() {
  return shoot && shoot.el === $('#director') && dlg.open
}
function filmLine(m, values, completed) {
  const suffix =
    m.k === 2 && values[0] !== null
      ? ' flag ' + ['yesterday', 'right now', 'tomorrow'][values[0]] + '.'
      : m.parts[2]
  const part = (i) =>
    values[i] === null
      ? '<span class="gap-chip" aria-label="第 ' + (i + 1) + ' 处待填">' + (i + 1) + '</span>'
      : '<mark class="word-' + i + '">' + m.choices[i][values[i]] + '</mark>'
  return (
    '<div class="spoken-line" lang="en" aria-live="polite">' +
    m.parts[0] +
    part(0) +
    m.parts[1] +
    part(1) +
    (completed ? completed.parts[4] : suffix) +
    '</div>'
  )
}
function filmHeading(m) {
  return (
    '<div class="film-topline"><span>' +
    islands[m.k] +
    ' · 第 ' +
    (m.i + 1) +
    ' 幕</span>' +
    btn('全部剧本' + icon('next'), 'filmMenu()', 'link') +
    '</div>'
  )
}
function filmCompose() {
  const { m, el, values } = shoot
  el.innerHTML =
    filmHeading(m) +
    FilmArt.scene(m, null, true) +
    '<div class="film-script"><small>' +
    m.context +
    '</small><b>' +
    m.task +
    '</b></div>' +
    '<div id="film-line">' +
    filmLine(m, values) +
    '</div>' +
    m.choices
      .map(
        (words, i) =>
          '<fieldset class="word-shelf shelf-' +
          i +
          '"><legend>' +
          (i + 1) +
          ' · ' +
          m.labels[i] +
          '</legend><div>' +
          words
            .map(
              (word, j) =>
                '<button lang="en" data-lane="' +
                i +
                '" data-value="' +
                j +
                '" aria-pressed="' +
                (values[i] === j) +
                '" onclick="setFilmWord(' +
                i +
                ',' +
                j +
                ')">' +
                word +
                '</button>',
            )
            .join('') +
          '</div></fieldset>',
      )
      .join('') +
    '<div class="film-hint" id="film-hint" role="status" hidden></div>' +
    '<div class="film-actions">' +
    btn('看提示', 'filmHelp()', 'link') +
    '<button class="primary" id="film-play" onclick="shootFilm()" ' +
    (values.includes(null) ? 'disabled' : '') +
    '>' +
    icon('play') +
    '让小岛演一遍</button></div>'
}
function setFilmWord(i, j) {
  if (!isDirecting() || shoot.take) return
  const { m, values, el } = shoot
  values[i] = j
  for (const e of el.querySelectorAll('[data-lane="' + i + '"]')) {
    e.setAttribute('aria-pressed', String(+e.dataset.value === j))
    e.removeAttribute('aria-invalid')
  }
  $('#film-line').innerHTML = filmLine(m, values)
  $('#film-play').disabled = values.includes(null)
  $('#film-hint').hidden = true
}
function filmHelp() {
  const { m } = shoot
  const show = $('#film-hint')
  show.hidden = false
  show.innerHTML =
    '<b>' +
    names[m.k] +
    '老师</b><p>' +
    m.hint +
    '</p>' +
    (m.k === 0 ? btn('先弄懂主语和主格', 'resumeIntro()', 'link') : '')
  show.scrollIntoView({ block: 'nearest' })
}
function shootFilm() {
  if (!isDirecting() || shoot.take || shoot.values.includes(null)) return
  const { m, values } = shoot
  if ((u.age || 0) !== m.age) return filmMenu()
  const take = IslandStudio.direct(m, ...values)
  if (!take.valid) {
    const e = $('#film-hint')
    e.hidden = false
    e.textContent = take.note
    const wrong = $('.shelf-' + take.bad + ' [aria-pressed="true"]')
    wrong.setAttribute('aria-invalid', 'true')
    wrong.focus({ preventScroll: true })
    e.scrollIntoView({ block: 'nearest' })
    return
  }
  shoot.take = take
  const previous = filmProgress()
  const mask = u.films?.[m.id] || 0
  const fresh = (mask & take.bit) === 0
  if (fresh) {
    u.films = IslandStudio.combine(u.films, { [m.id]: take.bit })
    save()
    if (page === 0 || page === 6) goBehind()
    else if (page === 3) main.innerHTML = stats()
  }
  const progress = filmProgress()
  const trophy = previous.counts[m.k] !== 3 && progress.counts[m.k] === 3
  const next = progress.scripts.find((x, i) => x.k === m.k && !progress.done[i])?.id ?? progress.next
  const again = 'filmStart(' + m.id + ',[' + values.join(',') + '])'
  const extra =
    m.k === 3
      ? '<div class="weather-rail" aria-label="切换模拟天气"><button aria-pressed="true" onclick="filmWeather(true)">下雨</button><button aria-pressed="false" onclick="filmWeather(false)">不下雨</button></div>'
      : ''
  shoot.el.innerHTML =
    filmHeading(m) +
    '<div id="film-result" aria-live="polite">' +
    FilmArt.scene(m, take, shoot.wet) +
    '</div>' +
    extra +
    filmLine(m, values, take) +
    '<div class="film-playback">' +
    btn(icon('play') + '再演一次', 'replayFilm()', 'soft') +
    '<button id="film-voice" class="soft" onclick="speakFilm()">听这句话</button></div>' +
    '<div class="film-review ' +
    (take.match ? 'complete' : 'different') +
    '" tabindex="-1"><small>' +
    (take.match ? (fresh ? '这一幕拍成了' : '这一幕已完成') : '小岛演出了另一个结果') +
    '</small><b>' +
    take.headline +
    '</b><p>' +
    take.note +
    '</p>' +
    (!take.match ? '<p class="film-goal">原来的任务是「' + m.task + '」</p>' : '') +
    '</div>' +
    (trophy ? '<div class="film-gift">纪念册已收录「' + islands[m.k] + '」</div>' : '') +
    (take.match
      ? next === null
        ? btn('四岛收工 · 看纪念册', 'filmShelf()', 'primary')
        : btn('拍下一幕' + icon('arrow'), 'filmStart(' + next + ')', 'primary')
      : '') +
    (take.match ? btn('撤掉词卡，自己写一句', 'inkStart(' + m.k + ')', 'soft') : '') +
    btn(take.match ? '换词试试别的结局' : '改一句，再拍一次', again, take.match ? 'soft' : 'primary') +
    btn(
      m.k === 0 ? '主语和主格是什么？' : '相关课程 · ' + esc(get(m.topic).v[0]),
      m.k === 0 ? 'resumeIntro()' : 'learn(' + m.topic + ')',
      'link',
    )
  dlg.scrollTop = 0
  $('.film-review').focus({ preventScroll: true })
  if (take.match && fresh) tone()
}
function replayFilm() {
  if (!isDirecting() || !shoot.take) return
  $('#film-result').innerHTML = FilmArt.scene(shoot.m, shoot.take, shoot.wet)
  dlg.scrollTop = 0
}
function filmWeather(wet) {
  if (!isDirecting() || shoot.m.k !== 3 || !shoot.take) return
  shoot.wet = wet
  $('.weather-rail')
    .querySelectorAll('button')
    .forEach((e, i) => e.setAttribute('aria-pressed', String(wet === !i)))
  replayFilm()
}
function filmSummary() {
  const { total, counts } = filmProgress()
  return btn(
    icon('play') +
      '句子导演 · ' +
      total +
      ' / 12 幕 · ' +
      counts.filter((n) => n === 3).length +
      ' 张纪念画',
    'filmShelf()',
    'soft film-summary',
  )
}
