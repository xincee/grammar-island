// Keep the reply in the form only. State contains no learner text.
const letterStatus = (k) => IslandMail.overview(u.letters?.[k], u.age || 0, today())
const openedLetters = () => signals.map((_, i) => i).filter((i) => u.radio?.[i] === 2)
const readyLetters = () => openedLetters().filter((i) => letterStatus(i).ready)
const stampTotal = () => openedLetters().reduce((n, k) => n + letterStatus(k).stamps.length, 0)
const letterDates = (d) => Number(d.slice(5, 7)) + ' 月 ' + Number(d.slice(8)) + ' 日'
function startLetters(k) {
  u.letters ??= {}
  u.letters[k] ??= { start: today(), log: {} }
}
function letterBadge(k) {
  const s = letterStatus(k)
  return s.complete
    ? '三枚邮戳已集齐'
    : s.ready
      ? s.entry
        ? '继续写回信'
        : '来了一封新信'
      : letterDates(s.due) + ' 收信'
}
function mailboxHome() {
  const ready = readyLetters()
  return ready.length
    ? btn(
        '<img src="post.svg" alt=""><span>有 ' +
          ready.length +
          ' 封来信等你回复<small>今天换个情境，自己写一句</small></span>' +
          icon('next'),
        'postOffice()',
        'post-inbox',
      )
    : ''
}
function letterSummary(counts) {
  return (
    '<div class="reply-week"><b>海岛回信 · 近 7 天</b><div><span>独立写出 <b>' +
    counts.solo +
    '</b> 封</span><span>提示后完成 <b>' +
    counts.guided +
    '</b> 封</span></div></div>'
  )
}
function mailboxPanel() {
  const counts = IslandMail.weekly(u.letters, date(-6), today())
  return (
    '<section class="letter-stats">' +
    letterSummary(counts) +
    btn('查看集邮册 · ' + stampTotal() + ' / 12 枚邮戳', 'postOffice()', 'soft') +
    '</section>'
  )
}
function postage(k) {
  return (
    '<span class="letter-seal mark-' +
    k +
    '"><img alt="" src="t' +
    k +
    '.svg"><b>' +
    islands[k] +
    '</b></span>'
  )
}
function postOffice() {
  const ready = readyLetters()
  const rows = signals.map((s, k) => {
    const unlocked = u.radio?.[k] === 2
    const meter = letterStatus(k)
    const action = unlocked
      ? meter.ready
        ? 'writeLetter(' + k + ')'
        : 'viewLetter(' + k + ')'
      : 'signalStart(' + k + ')'
    return btn(
      postage(k) +
        '<span class="post-subject"><strong>' +
        s.title +
        '</strong><small>' +
        (unlocked ? letterBadge(k) : '去电台收集明信片') +
        '</small><span class="dots" aria-label="已收集 ' +
        meter.stamps.length +
        ' 枚邮戳">' +
        [0, 1, 2].map((i) => '<i class="' + (meter.stamps[i] ? 'inked' : '') + '">✦</i>').join('') +
        '</span></span>' +
        icon('next'),
      action,
      'post-row' + (unlocked && meter.ready ? ' unread' : ''),
    )
  })
  box(
    '海岛邮局',
    '<div class="post-banner"><img src="post.svg" alt=""><div><strong>' +
      stampTotal() +
      ' / 12 枚邮戳</strong><small>' +
      (ready.length
        ? '今天有 ' + ready.length + ' 封信等你回复'
        : stampTotal() === 12
          ? '四座岛的邮戳全部集齐啦！'
          : openedLetters().length
            ? '下次收信时间见下方'
            : '收集明信片，隔天收到新任务') +
      '</small></div></div>' +
      ready
        .concat([0, 1, 2, 3].filter((i) => !ready.includes(i)))
        .map((i) => rows[i])
        .join('') +
      '<details class="term"><summary>怎样收集邮戳？</summary>' +
      info(
        '第一次独立写对就能盖章。再过 3 天、7 天，分别用新句子试一次。用提示完成也会收到回应，第二天可以再试。每天每座岛记一次。',
      ) +
      '</details>' +
      btn('回到电台', 'signalMenu()', 'link'),
  )
}
function viewLetter(k) {
  const s = letterStatus(k)
  if (s.ready) return writeLetter(k)
  const stamps = s.stamps
    .map(
      (t) =>
        '<li><small>' +
        letterDates(t.day) +
        ' · 独立写出</small><br>' +
        esc(ReplyPractice.sets[k][t.id].model) +
        '.</li>',
    )
    .join('')
  box(
    islands[k] + ' · 集邮册',
    '<div class="post-banner">' +
      postage(k) +
      '<div><strong>' +
      letterBadge(k) +
      '</strong><small>' +
      s.stamps.length +
      ' / 3 枚邮戳</small></div></div>' +
      (s.entry?.result === 'guided' ? info('今天已在提示下完成。明天再试一次。') : '') +
      (stamps
        ? '<h3>回顾示范句</h3><ul class="post-archive">' + stamps + '</ul>'
        : info('收信后试着用一句英语解决新问题。')) +
      btn('复习这张明信片', 'signalPost(' + k + ')', 'soft') +
      btn('回到邮局', 'postOffice()'),
  )
}
function writeLetter(k) {
  if (u.radio?.[k] !== 2) return signalStart(k)
  const s = letterStatus(k)
  if (!s.ready) return viewLetter(k)
  const { id } = s,
    task = ReplyPractice.sets[k][id],
    day = today()
  box(
    '给俊毅回信',
    '<div class="postcard"><div class="post-heading"><span><small>' +
      islands[k] +
      ' · ' +
      letterDates(day) +
      '</small><strong>' +
      task.title +
      '</strong></span>' +
      postage(k) +
      '</div><p>' +
      task.prompt +
      '</p><small>可用词语</small><div class="letter-words">' +
      task.words
        .split(' · ')
        .map((w) => '<span>' + w + '</span>')
        .join('') +
      '</div></div>' +
      '<form id="reply-form"><label for="letter-body">用一句英语回信</label><textarea rows="3" id="letter-body" maxlength="180" required lang="en" autocomplete="off" spellcheck="false" autocorrect="off" placeholder="在这里写下你的回复…"></textarea>' +
      '<small>离线判读，只记录完成情况，不保存原句。</small><div role="status" id="reply-note"></div>' +
      '<button class="primary" type="submit">寄出回信 ' +
      icon('plane') +
      '</button></form>' +
      '<button id="letter-help" class="soft">给我一点提示</button><div id="letter-clue" hidden></div>' +
      '<small id="stamp-rule">' +
      (s.entry
        ? '今天已用提示，写完就能收到回应。'
        : '不用提示独立完成可得邮戳。用提示后明天还能再试。') +
      '</small>' +
      btn('回到邮局', 'postOffice()', 'link'),
  )
  const note = $('#reply-note'),
    clue = $('#letter-clue'),
    help = $('#letter-help'),
    input = $('#letter-body')
  function current() {
    const now = letterStatus(k)
    if (day !== today() || !now.ready || id !== now.id) {
      postOffice()
      notice('来信进度已更新，请重新打开')
      return false
    }
    return true
  }
  function log(success) {
    u.letters ??= {}
    u.letters[k] = IslandMail.answer(u.letters[k], u.age || 0, day, id, success)
    if (success) markDay('write',day)
    save()
    goBehind()
    if (page === 3) main.innerHTML = stats()
  }
  function markHelp() {
    if (!letterStatus(k).entry) log(false)
    $('#stamp-rule').textContent = '今天已用提示，写完就能收到回应。'
  }
  help.onclick = () => {
    if (!current()) return
    markHelp()
    help.hidden = true
    clue.hidden = false
    clue.innerHTML =
      info(task.hint) +
      '<details class="term"><summary>查看示范句</summary><p>' +
      task.model +
      '.</p></details>'
    clue.scrollIntoView({ block: 'nearest' })
  }
  $('#reply-form').onsubmit = (e) => {
    e.preventDefault()
    if (!current()) return
    const result = ReplyPractice.evaluate(k, id, input.value)
    if (result.type !== 'matched') {
      if (result.type === 'retry') markHelp()
      note.innerHTML = info(result.note)
      note.scrollIntoView({ block: 'nearest' })
      return
    }
    log(true)
    tone()
    const after = letterStatus(k),
      solo = after.entry?.result === 'solo'
    box(
      '俊毅收到啦！',
      '<div class="post-received"><img src="seal.svg" alt="俊毅"><strong>' +
        task.response +
        '</strong></div>' +
        '<div class="postcard"><div class="post-heading"><span><small>老师的示范句</small><strong>' +
        task.model +
        '.</strong></span>' +
        postage(k) +
        '</div><p>' +
        task.why +
        '</p></div>' +
        '<div class="stamp-result"><b>' +
        (solo ? '独立完成 · 邮戳 +1' : '提示后完成') +
        '</b><br>' +
        letterBadge(k) +
        '</div>' +
        (readyLetters().length
          ? btn('回复下一封信', 'writeLetter(' + readyLetters()[0] + ')', 'primary')
          : '') +
        btn('回到邮局', 'postOffice()', 'soft') +
        btn('学习相关语法', 'learn(' + signals[k].topic + ')', 'link'),
    )
  }
}
