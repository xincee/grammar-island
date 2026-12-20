// A private exchange of preset scenes. All text comes from the shared screenplay.
let crewSession = null
const crewMode = (mode) => (mode === 'words' ? '看画面配台词' : '读台词摆画面')
const crewReverse = (mode) => (mode === 'words' ? 'scene' : 'words')
const crewTake = (m, bit) => IslandStudio.endings(m).find((x) => x.bit === bit)
const crewMistakes = { '-1': '主语位置用了宾格', '-2': '接收者位置用了主格', '-3': '两次选了同一个人' }
const crewExit = () => btn('返回合作片场', 'crewInbox()', 'link')
const crewLine = (m, x) => filmLine(m, [x.a, x.b], x)
const crewVoice = () =>
  '<button id="film-voice" class="soft" onclick="speakFilm(crewSession.sound)">听这句话</button>'
function crewLink(offer = false) {
  if (!account) return offer ? btn('和家人或同学合作 · 登录', 'cloud()', 'soft') : ''
  return ['student', 'parent', 'teacher'].includes(account.role)
    ? btn('合作片场', 'crewInbox()', 'soft')
    : ''
}
function crewScreen(title, body) {
  box(title, '<div id="crew">' + body + '</div>')
  dlg.classList.add('cinema')
}
async function crewLoad(op, data, next) {
  const head = dlg.querySelector('.head'),
    wasOpen = dlg.open
  const r = await call(op, data)
  if (head === dlg.querySelector('.head') && wasOpen === dlg.open) return next(r)
}
function crewInbox(page = 0) {
  return crewLoad('crewInbox', { page }, ({ items, more }) => {
    const student = account.role === 'student',
      parent = account.role === 'parent'
    const intro = student
      ? '看家人和老师送来的画面，或者亲手摆出他们写的台词。'
      : parent
        ? '你出一幕，孩子来演。演完后，孩子也能换个结局考考你。'
        : '让全班各自拍一遍。收齐后，看大家从哪个词开始有了不同的想法。'
    crewScreen(
      '合作片场',
      '<div class="crew-banner">' +
        HarborArt.svg(340, 230, HarborArt.shore(parent ? 0 : 3, 170, 198, 1), 'reel-island') +
        '<div><b>' +
        (student ? '来接戏吧' : parent ? '亲子接力' : '一幕，多种演法') +
        '</b><p>' +
        intro +
        '</p></div></div>' +
        (student ? '' : btn(parent ? '邀请孩子接戏' : '邀请全班接戏', 'crewPick()', 'primary')) +
        (items
          .map((j) => {
            const m = IslandStudio.mission(j.script)
            const status = j.archival
              ? '个人留存'
              : student && j.completed
                ? '已完成'
                : j.closed || j.bucket
                  ? '已收工'
                  : student
                    ? '待开拍'
                    : '进行中'
            return btn(
              '<span class="crew-chip">' +
                (j.kind === 'family' ? '亲子' : '全班') +
                '</span><span class="grow"><b>' +
                m.title +
                '</b><small>' +
                esc(j.label || '我的记录') +
                ' · ' +
                crewMode(j.mode) +
                '</small></span><span class="crew-status">' +
                status +
                '</span>',
              'crewDetail(' + j.id + ')',
              'reel-link reel-' + m.k + ' crew-item',
            )
          })
          .join('') || info('这里还没有合作。先在“家庭与学校”中完成绑定或入班。')) +
        (page > 0 ? btn('上一页', 'crewInbox(' + (page - 1) + ')', 'soft') : '') +
        (more ? btn('下一页', 'crewInbox(' + (page + 1) + ')', 'soft') : '') +
        btn('管理家庭与学校', 'relations()', 'link') +
        btn('回到句子导演', 'filmMenu()', 'link'),
    )
  })
}
function crewPick(id) {
  return crewLoad('relations', {}, (r) => {
    const parent = account.role === 'parent'
    const list = parent
      ? r.children.filter((x) => x.shared !== false)
      : r.groups.filter((x) => x.teacher === account.id)
    const choice = list.find((x) => x.id === id)
    if (choice) {
      const age = u.age || 0,
        m = IslandStudio.mission(age * 12)
      crewSession = {
        target: id,
        label: choice.name || choice.label,
        kind: parent ? 'family' : 'class',
        mode: parent ? 'words' : 'scene',
        m,
        goal: IslandStudio.outcome(m).bit,
        key: keygen(),
      }
      return crewCompose()
    }
    crewScreen(
      parent ? '选一位小导演' : '选择班级',
      (list.map((x) => btn(esc(x.name || x.label), 'crewPick(' + x.id + ')', 'soft')).join('') ||
        info(parent ? '请先绑定孩子并确认对方已开启学习分享。' : '还没有任教中的班级。')) +
        btn('管理家庭与学校', 'relations()', 'link') +
        crewExit(),
    )
  })
}
function crewSelect(field, n) {
  const s = crewSession
  if (s.sending) return
  if (field === 'mode') s.mode = n ? 'scene' : 'words'
  if (field === 'script' || field === 'age') {
    const id = field === 'age' ? n * 12 + (s.m.id % 12) : n
    s.m = IslandStudio.mission(id)
    s.goal = IslandStudio.outcome(s.m).bit
  }
  if (field === 'goal') s.goal = n
  s.key = keygen()
  crewCompose()
}
function crewCompose() {
  const s = crewSession,
    { m, mode, goal, kind } = s,
    x = crewTake(m, goal)
  const opt = (v, text, match) =>
    '<option value="' + v + '" ' + (match ? 'selected' : '') + '>' + esc(text) + '</option>'
  const field = (text, key, options) =>
    '<label>' +
    text +
    '<select onchange="crewSelect(\'' +
    key +
    '\',+this.value)">' +
    options +
    '</select></label>'
  const list = IslandStudio.progress({}, m.age).scripts
  crewScreen(
    '导演选景',
    '<div class="film-topline"><span>发给 ' +
      esc(s.label) +
      '</span><b>7 天内有效</b></div>' +
      '<div class="crew-fields">' +
      field('场景组', 'age', profiles.map((name, i) => opt(i, name, i === m.age)).join('')) +
      field(
        '剧本',
        'script',
        list
          .map((t) => opt(t.id, t.title + ' · ' + (t.thing || '第 ' + (t.i + 1) + ' 幕'), t.id === m.id))
          .join(''),
      ) +
      '</div>' +
      field(
        '想让对方演出哪一幕？',
        'goal',
        IslandStudio.endings(m)
          .map((t) => opt(t.bit, t.headline, t.bit === goal))
          .join(''),
      ) +
      FilmArt.scene(m, x, !x.a) +
      crewLine(m, x) +
      '<div class="weather-rail crew-modes">' +
      ['words', 'scene']
        .map(
          (k, i) =>
            '<button aria-pressed="' +
            (mode === k) +
            '" onclick="crewSelect(\'mode\',' +
            i +
            ')">' +
            crewMode(k) +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<p class="crew-caption">' +
      (mode === 'words' ? '对方先看到动画，再选英文词组。' : '对方先读英文台词，再摆出画面。') +
      (kind === 'family' ? '答对后可以回你一幕。' : '只发给当前班级成员，只显示汇总。') +
      '</p>' +
      btn(kind === 'family' ? '发给孩子' : '发给全班', 'crewPublish(this)', 'primary') +
      crewExit(),
  )
}
async function crewPublish(button) {
  const s = crewSession
  if (s.sending) return
  s.sending = button.disabled = true
  const { kind, target, m, mode, goal, key } = s
  try {
    await crewLoad('crewCreate', { kind, target, script: m.id, mode, goal, key }, (r) => {
      notice('这一幕已送达')
      return crewDetail(r.id)
    })
  } finally {
    s.sending = button.disabled = false
  }
}
function crewDetail(id) {
  return crewLoad('crewDetails', { id }, (job) => {
    const m = IslandStudio.mission(job.script),
      go = crewTake(m, job.goal)
    crewSession = { job, m, go, sound: go }
    if (account.role !== 'student') return crewReport()
    if (!job.completed && job.open) return crewPlay()
    crewPersonal()
  })
}
function crewDate(j) {
  return j.open
    ? '截止 ' + new Date(j.ends + 28800000).toISOString().slice(5, 16).replace('T', ' ') + ' 北京时间'
    : '已收工'
}
function crewTop(j) {
  return (
    '<div class="film-topline"><span>' +
    esc(j.label || '个人留存') +
    '</span><b>' +
    crewDate(j) +
    '</b></div>'
  )
}
function crewFeedback(m, x, win = true) {
  return (
    '<div class="film-review ' +
    (win ? 'complete' : 'different') +
    '"><small>' +
    (win ? '画面和台词对上了' : '你演出了另一幕') +
    '</small><b>' +
    x.headline +
    '</b><p>' +
    x.note +
    '</p></div>'
  )
}
function crewPersonal() {
  const { job: j, m, go } = crewSession
  const first = crewTake(m, j.first),
    family = j.kind === 'family',
    reply = crewTake(m, j.reply)
  const extra =
    j.first && j.first !== j.goal
      ? '<details class="crew-rewind"><summary>回看我第一次的选择</summary>' +
        (first
          ? FilmArt.scene(m, first, !first.a) + crewLine(m, first) + crewFeedback(m, first, false)
          : info(crewMistakes[j.first] + '。' + m.hint)) +
        '</details>'
      : ''
  crewScreen(
    j.completed ? '这一幕合拍了' : '我的片场记录',
    crewTop(j) +
      FilmArt.scene(m, go, !go.a) +
      crewLine(m, go) +
      crewVoice() +
      (j.completed ? crewFeedback(m, go) : info('演出已经结束。上面是当时约定的画面和台词。')) +
      extra +
      (j.archival
        ? info('已转入个人记录。原合作方无法再查看这次演出。')
        : family && j.completed
          ? reply
            ? info('我回的一幕 · ' + reply.line + (j.reverseDone ? ' 家长也演对了！' : ' 已送达。'))
            : j.open
              ? btn('换个结局考考家长', 'crewReplyForm()', 'primary')
              : ''
          : '') +
      crewExit(),
  )
}
function crewReplyForm() {
  const { job: j, m } = crewSession
  crewScreen(
    '换个结局回信',
    info('这次交换角色，家长来「' + crewMode(crewReverse(j.mode)) + '」。只能送出一次。') +
      IslandStudio.endings(m)
        .filter((x) => x.bit !== j.goal)
        .map((x) =>
          btn(
            '<b>' + x.headline + '</b><small lang="en">' + x.line + '</small>',
            'crewSendBack(' + x.bit + ',this)',
            'crew-back',
          ),
        )
        .join('') +
      btn('稍后再说', 'crewPersonal()', 'link'),
  )
}
function crewSendBack(goal, button) {
  const { job: j } = crewSession
  if (!confirm('把这幕发给家长 ' + j.label + '？')) return
  button.disabled = true
  return crewLoad('crewReply', { id: j.id, goal }, () => crewDetail(j.id)).finally(
    () => (button.disabled = false),
  )
}
function crewReport(bit) {
  const s = crewSession,
    { m, job: j, go } = s,
    family = j.kind === 'family'
  const list = Object.entries(j.counts).sort((a, b) => b[1] - a[1])
  const row = ([raw, n]) => {
    const code = Number(raw),
      take = crewTake(m, code)
    const label = take ? (j.mode === 'words' ? take.line : take.headline) : crewMistakes[raw]
    return (
      '<button class="crew-bar ' +
      (code === j.goal ? 'is-goal' : '') +
      '" aria-pressed="' +
      (bit === code) +
      '" onclick="crewReport(' +
      code +
      ')"><span>' +
      esc(label) +
      '</span><b>' +
      n +
      ' 人</b><i style="width:' +
      Math.round((n / j.started) * 100) +
      '%"></i></button>'
    )
  }
  const selected = bit && crewTake(m, bit),
    x = selected || go
  s.sound = x
  const whatChanged =
    selected && selected.bit !== j.goal
      ? m.k === 0
        ? '递东西的人和收到东西的人换了位置。'
        : m.labels.filter((_, i) => (i ? go.b : go.a) !== (i ? x.b : x.a)).join(' ')
      : ''
  const first = j.started
    ? '<section class="crew-distribution"><h3>第一次怎么选</h3>' + list.map(row).join('') + '</section>'
    : info(family ? '等孩子选好，再打开这里看看。' : '邀请已发出，等同学开拍。')
  const reply =
    family && j.reply
      ? j.reverseDone
        ? info('你也演对了回信！ · ' + crewTake(m, j.reply).line)
        : j.open
          ? btn('接孩子的回信', 'crewPlay(true)', 'primary')
          : ''
      : ''
  const sub =
    bit < 0
      ? crewMistakes[bit] + '。' + m.hint
      : whatChanged
        ? '和约定的一幕比一比。' + whatChanged + ' ' + x.note
        : ''
  crewScreen(
    family ? '亲子接力' : '全班第一次怎么演',
    crewTop(j) +
      reply +
      '<div class="crew-counts">' +
      [
        ['已开拍', j.started],
        ['一次合拍', j.counts[j.goal] || 0],
        ['已完成', j.completed],
      ]
        .map(
          ([label, n]) =>
            '<div><b>' + n + ' <small>/ ' + j.total + '</small></b><span>' + label + '</span></div>',
        )
        .join('') +
      '</div>' +
      first +
      '<div class="film-topline"><b>' +
      (selected && selected.bit !== go.bit ? '所选演法' : '约定的一幕') +
      '</b>' +
      (bit && bit !== go.bit ? btn('看原来的一幕', 'crewReport()', 'link') : '') +
      '</div>' +
      FilmArt.scene(m, x, !x.a) +
      crewLine(m, x) +
      (sub ? info(sub) : '') +
      crewVoice() +
      (j.open
        ? btn('刷新结果', 'crewDetail(' + j.id + ')', 'soft') + btn('提前收工', 'crewClose()', 'link')
        : '') +
      crewExit(),
  )
}
function crewClose() {
  const { job: j } = crewSession
  if (confirm('收工后不能再作答或回信。确定结束？'))
    return crewLoad('crewClose', { id: j.id }, () => crewDetail(j.id))
}
function crewControls(m, words) {
  if (words) return m.choices
  if (m.k === 0) return [['丹妮老师递给俊毅', '俊毅递给丹妮老师']]
  if (m.k === 1) return [m.items.map((x) => x[1]), ['里面', '上面', '下面']]
  const colors = m.choices[1].map((c) => ({ red: '红旗', yellow: '黄旗', blue: '蓝旗' })[c])
  return [m.k === 2 ? ['昨天', '现在', '明天'] : ['下雨', '不下雨'], colors]
}
function crewPlay(reverse = false) {
  const s = crewSession,
    { job: j, m } = s
  const goal = reverse ? crewTake(m, j.reply) : s.go
  const mode = reverse ? crewReverse(j.mode) : j.mode,
    words = mode === 'words'
  const controls = crewControls(m, words)
  Object.assign(s, { goal, words, reverse, sound: goal, wet: true, values: [null, null], last: null })
  const shelves = controls
    .map(
      (options, i) =>
        '<fieldset class="word-shelf shelf-' +
        i +
        '"><legend>' +
        (i + 1) +
        ' · ' +
        m.labels[i] +
        '</legend><div>' +
        options
          .map(
            (text, k) =>
              '<button lang="' +
              (words ? 'en' : 'zh-CN') +
              '" data-crew="' +
              i +
              '" data-idx="' +
              k +
              '" aria-pressed="false" onclick="crewSet(' +
              i +
              ',' +
              k +
              ')">' +
              text +
              '</button>',
          )
          .join('') +
        '</div></fieldset>',
    )
    .join('')
  const caption = reverse
    ? '这封回信由孩子导演。'
    : j.kind === 'class'
      ? '老师会看到全班第一次选择和完成情况的汇总。'
      : '家长能看到你的第一次选择和完成情况。'
  const weather =
    m.k === 3
      ? '<div class="weather-rail crew-weather"><button aria-pressed="true" onclick="crewWeather(true)">模拟下雨</button><button aria-pressed="false" onclick="crewWeather(false)">模拟晴天</button></div>'
      : ''
  crewScreen(
    crewMode(mode),
    '<div class="film-topline"><b>' +
      m.title +
      ' · ' +
      esc(j.label) +
      '</b>' +
      btn('重播画面', 'crewDraw()', 'link') +
      '</div>' +
      (!words ? crewLine(m, goal) : '') +
      '<div id="crew-stage"></div>' +
      weather +
      (words ? '<div id="crew-line">' + filmLine(m, s.values) + '</div>' : crewVoice()) +
      shelves +
      '<div id="crew-result" role="status" hidden></div>' +
      '<div class="film-actions">' +
      btn('看提示', 'crewHelp()', 'link') +
      '<button class="primary" id="crew-submit" onclick="crewCheck(this)" disabled>合拍看看</button></div>' +
      '<p class="crew-caption">' +
      caption +
      '</p>' +
      crewExit(),
  )
  crewDraw()
}
function crewDraw() {
  const { m, words, goal, last, wet } = crewSession
  const take = words ? goal : last
  $('#crew-stage').innerHTML =
    '<div role="img" aria-label="' +
    (take ? take.headline : '等你选择画面') +
    '">' +
    FilmArt.scene(m, take, wet, true) +
    '</div>'
}
function crewWeather(wet) {
  crewSession.wet = wet
  document
    .querySelectorAll('.crew-weather button')
    .forEach((el, i) => el.setAttribute('aria-pressed', String(!i === wet)))
  crewDraw()
}
function crewHelp() {
  const e = $('#crew-result')
  e.hidden = false
  e.innerHTML = info(crewSession.m.hint)
  e.scrollIntoView({ block: 'nearest' })
}
function crewSet(i, k) {
  const s = crewSession,
    { m, values, words } = s
  if (s.pending) return
  values[i] = k
  if (!words && m.k === 0) values[1] = 1 - k
  document
    .querySelectorAll('[data-crew="' + i + '"]')
    .forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.idx === k)))
  const empty = values.includes(null)
  $('#crew-result').hidden = true
  $('#crew-submit').disabled = empty
  if (words) $('#crew-line').innerHTML = filmLine(m, values)
  else if (!empty) {
    s.last = IslandStudio.direct(m, ...values)
    crewDraw()
  }
}
async function crewCheck(button) {
  const s = crewSession,
    { job: j, values, m, goal, words, reverse } = s
  if (s.pending || values.includes(null)) return
  button.disabled = s.pending = true
  const [a, b] = values,
    t = IslandStudio.direct(m, a, b)
  try {
    await crewLoad('crewAnswer', { id: j.id, a, b }, async (result) => {
      if (result.success) {
        tone()
        return crewDetail(j.id)
      }
      const e = $('#crew-result')
      e.hidden = false
      const compare = m.k === 0 ? '看清是谁递出的。' : m.labels[t.a !== goal.a ? 0 : 1]
      e.innerHTML = t.valid
        ? '<div class="film-topline"><b>你演出的另一幕</b><span>' +
          compare +
          '</span></div>' +
          (words ? FilmArt.scene(m, t, s.wet) : crewLine(m, t)) +
          '<div class="film-review different"><b>' +
          t.headline +
          '</b><p>' +
          t.note +
          '</p></div>'
        : info(t.note)
      e.scrollIntoView({ block: 'nearest' })
    })
  } finally {
    s.pending = button.disabled = false
  }
}
