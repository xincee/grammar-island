// The draft lives only in the current text box. Persist the learner's progress, never the text.
let inkRun = null
const inkQueue = () => IslandInk.queue(u.takes, u.age || 0, today())
const inkGoal = (f) => IslandInk.prompt(f.m, f.goal)
const inkBack = () => btn('我的台词练习', 'inkMenu()', 'link')
function inkReason(f) {
  const p = f.previous
  if (f.onDay && !f.onDay.done) return '上次停在「' + IslandInk.labels[p.first] + '」'
  if (!f.ready) return '下次练习 ' + f.due.slice(5)
  if (!p) return '试着自己写一句'
  if (p.first === 'match') return '换个情境，再写一次'
  return p.first === 'hint'
    ? '上次看过提示，今天独立试试'
    : '这次再看「' + IslandInk.labels[p.first] + '」'
}
function inkHome() {
  const { next, done } = inkQueue()
  if (!next || (!Object.keys(u.takes || {}).length && !filmProgress().total)) return ''
  return (
    '<button class="ink-home" onclick="inkMenu()"><span class="ink-mark">' +
    icon('book') +
    '</span><span class="grow"><small>自己写台词 · ' +
    inkReason(next) +
    '</small><b>' +
    inkGoal(next) +
    '</b></span>' +
    icon('next') +
    '</button>'
  )
}
function inkModal(title, body) {
  box(title, '<div id="ink-stage">' + body + '</div>')
  dlg.classList.add('cinema')
}
function inkMenu() {
  const { all, next, done } = inkQueue()
  const { svg, shore } = HarborArt
  inkModal(
    '我的台词练习',
    '<div class="film-topline"><span>' +
      profiles[u.age || 0] +
      '</span><b>今天已写 ' +
      done +
      ' 幕</b></div>' +
      '<p>看一段动画，用自己的英文让小岛再演一遍。</p>' +
      (next
        ? '<div class="ink-feature"><small>' +
          inkReason(next) +
          '</small><b>' +
          inkGoal(next) +
          '</b>' +
          btn('自己写这一幕' + icon('arrow'), 'inkStart(' + next.k + ')', 'primary') +
          '</div>'
        : info('这轮的台词写完了。点任意一座岛可以自由练习。')) +
      all
        .map((f) =>
          btn(
            svg(330, 215, shore(f.k, 165, 179, 1), 'reel-island') +
              '<span class="grow"><small>' +
              islands[f.k] +
              ' · ' +
              (f.ready ? '待练习' : '自由练习') +
              '</small><b>' +
              f.m.skill +
              '</b><em>' +
              inkReason(f) +
              '</em></span>' +
              icon('next'),
            'inkStart(' + f.k + ')',
            'reel-link reel-' + f.k,
          ),
        )
        .join('') +
      (all.some((x) => x.previous) ? btn('回看写过的台词', 'inkJournal()', 'soft') : '') +
      '<details class="ink-info"><summary>练习安排和隐私</summary><p>每个主题每天最多记录一幕。首次识别就演对，后续间隔从 1 天逐步延长到 3、7、14 天。看提示或修改后完成，次日再练。自由练习不改记录。</p><p>只按本幕约定的句型判断意思，忽略大小写和部分标点。未识别的写法不记错。只保存日期、场景编号、首次反馈类别和完成状态，每个主题保留最近 14 个练习日。输入原文仅在当前练习中使用。</p></details>' +
      btn('回到句子导演', 'filmMenu()', 'link'),
  )
}
function inkJournal() {
  const age = u.age || 0
  const rows = inkQueue()
    .all.flatMap((f) =>
      Object.entries(u.takes?.[f.key] || {}).map(([day, row]) => ({ ...row, day, k: f.k })),
    )
    .sort((a, b) => b.day.localeCompare(a.day) || a.k - b.k)
  inkModal(
    '练习回放',
    info('这里展示每一幕对应的参考台词。你写的原文不会保存。') +
      rows
        .map(({ day, k, id, goal, done, first }) => {
          const m = IslandStudio.mission(id),
            x = IslandStudio.endings(m).find((t) => t.bit === goal)
          return (
            '<details class="ink-info"><summary>' +
            day.slice(5) +
            ' · ' +
            islands[k] +
            ' · ' +
            (done ? (first === 'match' ? '一次演对' : '修订或提示后完成') : '还在练') +
            '</summary><p>' +
            IslandInk.labels[first] +
            '</p>' +
            (done
              ? '<p>' +
                IslandInk.prompt(m, x) +
                '</p><b lang="en">' +
                x.line +
                '</b><p>' +
                x.note +
                '</p>'
              : '') +
            btn('再练这一类', 'inkStart(' + k + ')', 'soft') +
            '</details>'
          )
        })
        .join('') +
      inkBack(),
  )
}
function inkStart(k, practice = 0) {
  const f = inkQueue().all[k]
  if (!f.ready) {
    const m = IslandStudio.mission(f.key * 3 + ((f.m.i + 1 + practice) % 3))
    const list = IslandStudio.endings(m)
    f.m = m
    f.goal = list[(list.findIndex((x) => x.bit === f.goal.bit) + 1 + practice) % list.length]
  }
  const { m, goal } = f
  inkRun = { f, help: 0, wet: !goal.a, show: goal, practice, correct: false }
  inkModal(
    '自己写台词',
    '<div class="film-topline"><span>' +
      islands[k] +
      ' · ' +
      (f.ready ? '今日练习' : '自由练习') +
      '</span>' +
      btn('再演一次', 'inkDraw()', 'link') +
      '</div>' +
      '<div id="ink-draw"></div>' +
      (k === 3
        ? '<div class="weather-rail ink-weather"><button onclick="inkWeather(true)">模拟下雨</button><button onclick="inkWeather(false)">模拟晴天</button></div>'
        : '') +
      '<div class="film-script"><b>' +
      inkGoal(f) +
      '</b><small>' +
      IslandInk.brief[k] +
      '</small></div>' +
      '<div id="ink-form"><label for="ink-text" class="ink-caption">写一句英文</label><textarea id="ink-text" lang="en" rows="2" spellcheck="false" autocomplete="off" autocorrect="off" maxlength="180" enterkeyhint="done" placeholder="在这里写台词…" oninput="inkTyping()"></textarea>' +
      '<div class="film-actions"><button class="link" id="ink-help" onclick="inkHint()">给点线索</button><button class="primary" id="ink-check" disabled onclick="inkTry()">' +
      icon('play') +
      '按我写的演</button></div></div>' +
      '<div id="ink-feedback" role="status" tabindex="-1" hidden></div><div id="ink-help-text" hidden></div>' +
      '<small class="ink-caption">本机识别本幕句型。原文不上传、不保存。</small>' +
      inkBack(),
  )
  inkDraw()
}
function inkCurrent() {
  if (!$('#ink-form') || inkRun.correct) return false
  if (inkRun.f.day === today() && inkRun.f.m.age === (u.age || 0)) return true
  notice('日期或学习模式已更新，请重新选一幕。')
  inkMenu()
  return false
}
function inkDraw() {
  const { show, f, wet } = inkRun
  $('#ink-draw').innerHTML =
    '<div role="img" aria-label="' +
    show.headline +
    '">' +
    FilmArt.scene(f.m, show, wet, true) +
    '</div>'
  document
    .querySelectorAll('.ink-weather button')
    .forEach((b, i) => b.setAttribute('aria-pressed', String(!i === wet)))
}
function inkWeather(wet) {
  inkRun.wet = wet
  inkDraw()
}
function inkTyping() {
  if (!inkCurrent()) return
  const input = $('#ink-text')
  $('#ink-check').disabled = !input.value.trim()
  input.removeAttribute('aria-invalid')
  $('#ink-feedback').hidden = true
  $('#ink-duo')?.remove()
  if (inkRun.show !== inkRun.f.goal) {
    inkRun.show = inkRun.f.goal
    inkDraw()
  }
}
function inkRemember(code) {
  const f = inkRun.f
  if (!code || !f.ready) return
  const result = IslandInk.mark(u.takes, f, code)
  if (result === u.takes) return
  u.takes = result
  save()
  if (page === 0 || page === 6) goBehind()
  else if (page === 3) main.innerHTML = stats()
}
function inkHint() {
  if (!inkCurrent()) return
  const { f } = inkRun
  inkRemember('hint')
  const step = inkRun.help++
  const label = ['线索', '句式', '参考台词'][step]
  const text = IslandInk.hints(f.m, f.goal)[step]
  const help = $('#ink-help-text')
  help.hidden = false
  help.innerHTML =
    '<div class="film-review different"><small>' + label + '</small><b>' + esc(text) + '</b></div>'
  $('#ink-help').textContent = ['看句式', '看参考台词', '已显示参考'][step]
  $('#ink-help').disabled = step === 2
  help.scrollIntoView({ block: 'nearest' })
}
function inkCompare(user) {
  const s = inkRun
  s.show = user ? s.other : s.f.goal
  inkDraw()
  document
    .querySelectorAll('.ink-switch button')
    .forEach((b, i) => b.setAttribute('aria-pressed', String(!!i === user)))
  $('#ink-display').textContent = s.show.headline
  dlg.scrollTop = 0
}
function inkFix() {
  const input = $('#ink-text')
  inkRun.show = inkRun.f.goal
  inkDraw()
  $('#ink-duo')?.remove()
  input.focus()
  if (inkRun.highlight) {
    const { word, last } = inkRun.highlight
    const tokens = Array.from(input.value.matchAll(/[A-Za-z]+/g)).filter(
      (x) => x[0].toLowerCase() === word,
    )
    const x = tokens[last ? tokens.length - 1 : 0]
    if (x) input.setSelectionRange(x.index, x.index + x[0].length)
  }
  input.scrollIntoView({ block: 'center' })
}
function inkTry() {
  if (!inkCurrent()) return
  const s = inkRun,
    { f } = s,
    { m, goal } = f,
    input = $('#ink-text')
  const result = IslandInk.read(m, goal, input.value)
  const out = $('#ink-feedback')
  input.blur()
  inkRemember(result.code)
  out.hidden = false
  $('#ink-duo')?.remove()
  s.highlight = result.word ? { word: result.word, last: result.code === 'recipient' } : null
  s.other = null
  if (result.kind === 'match') {
    s.correct = true
    s.show = goal
    inkDraw()
    $('#ink-form').remove()
    $('#ink-help-text').remove()
    const { next, all } = inkQueue(),
      updated = all[m.k]
    const first = updated.onDay?.first
    const reference = IslandInk.clean(input.value) === IslandInk.clean(goal.line)
    const caption = f.ready
      ? first === 'match'
        ? '第一次就演对了'
        : first === 'hint'
          ? '看过线索，顺利完成'
          : '改过之后，意思对上了'
      : '自由练习完成'
    out.innerHTML =
      '<div class="film-review complete"><small>' +
      caption +
      '</small><b>' +
      goal.headline +
      '</b><p>' +
      goal.note +
      '</p></div>' +
      '<div class="film-script"><small>' +
      (reference ? '参考台词' : '同一个画面，也可以这样说') +
      '</small>' +
      filmLine(m, [goal.a, goal.b], goal) +
      '</div>' +
      '<button id="film-voice" class="soft" onclick="speakFilm(inkRun.f.goal)">听参考台词</button>' +
      '<small class="ink-caption">本主题下次练习 · ' +
      updated.due +
      (f.ready ? '' : '，自由练习不改进度') +
      '</small>' +
      (next ? btn('再写一幕 · ' + next.m.skill, 'inkStart(' + next.k + ')', 'primary') : '') +
      btn('换个画面自由写', 'inkStart(' + m.k + ',' + (f.ready ? 0 : s.practice + 1) + ')', 'soft')
    tone()
    dlg.scrollTop = 0
  } else {
    const different = result.kind === 'other'
    if (different) {
      s.other = result.take
      $('#ink-draw').insertAdjacentHTML(
        'beforebegin',
        '<div id="ink-duo"><div class="weather-rail ink-switch"><button onclick="inkCompare(false)">想要的画面</button><button onclick="inkCompare(true)">我写的画面</button></div><b id="ink-display"></b></div>',
      )
      inkCompare(true)
    }
    if (result.kind === 'repair') input.setAttribute('aria-invalid', 'true')
    out.innerHTML =
      '<div class="film-review different"><b>' +
      result.title +
      '</b><p>' +
      result.note +
      '</p></div>' +
      btn(different ? '改一句再演' : '接着写', 'inkFix()', 'soft') +
      (m.k === 0 && result.kind === 'repair'
        ? '<details class="ink-info"><summary>主语和主格有什么不同？</summary><p>小猫在跑。谁在跑？小猫。小猫在句子里担任的角色叫主语。在 She runs. 里，主语是 She。她做主语时用 she，这种写法叫主格。在 I see her. 里，被看到的是她，写 her，叫宾格。</p></details>'
        : '')
    if (different) dlg.scrollTop = 0
    else out.scrollIntoView({ block: 'nearest' })
  }
  out.focus({ preventScroll: true })
}
function inkWeekSummary(result, child) {
  const { solo, revised, guided } = result
  return (
    '<div class="ink-week"><b>自己写台词 · 近 7 天</b><div><span>一次演对 <strong>' +
    solo +
    '</strong></span><span>改后完成 <strong>' +
    revised +
    '</strong></span><span>提示后完成 <strong>' +
    guided +
    '</strong></span></div>' +
    (child
      ? '<p>和孩子交换角色，试着按对方的台词演一遍。可以先问“你希望谁拿到地图？”</p>' +
        btn('一起拍一幕', 'crewPick(' + child + ')', 'soft')
      : '') +
    '</div>'
  )
}
function inkPanel() {
  const { all } = inkQueue()
  const { counts } = filmProgress()
  const names = ['说清谁递给谁', '把物品放到指定位置', '把动作和时间对上', '根据天气决定是否升旗']
  return (
    '<section class="ink-panel"><div class="row head"><h2>我会怎么说</h2>' +
    btn('练习记录', 'inkJournal()', 'link') +
    '</div>' +
    '<p class="ink-caption">' +
    profiles[u.age || 0] +
    ' · 第二次独立写对不同画面，点亮「换幕再写」。每项参考最近 14 个练习日。</p>' +
    all
      .map((f, i) => {
        const cases = IslandInk.evidence(u.takes, f.key, today())
        return btn(
          '<b>' +
            names[i] +
            '</b><span class="ink-marks">' +
            ['选词演对', '自己写完', '换幕再写']
              .map((t, j) => {
                const yes = [counts[i] > 0, cases.written, cases.transfer][j]
                return (
                  '<span class="' +
                  (yes ? 'has' : '') +
                  '" aria-label="' +
                  t +
                  (yes ? '，已点亮' : '，待点亮') +
                  '">' +
                  (yes ? icon('check') : '') +
                  t +
                  '</span>'
                )
              })
              .join('') +
            '</span><small>' +
            inkReason(f) +
            '</small>' +
            icon('next'),
          'inkStart(' + i + ')',
          'ink-skill',
        )
      })
      .join('') +
    inkWeekSummary(IslandInk.weekly(u.takes, date(-6), today())) +
    '</section>'
  )
}
