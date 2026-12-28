const $ = (s) => document.querySelector(s),
  main = $('main'),
  dlg = $('dialog'),
  esc = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;'),
  btn = (t, f, c = '') => `<button class="${c}" onclick="${f}">${t}</button>`,
  seal = '<img src="seal.svg" alt="小海豹俊毅">',
  gold = '<span class="gold">★</span>',
  // [页号, 名称, 图标]。对战、宠物、海岛地图等页面从「更多」进入。
  nav = [
    [0, '学习', 'home'],
    [1, '全部课程', 'book'],
    [3, '我的进度', 'chart'],
    [6, '更多', 'star'],
  ],
  levels = ['A1', 'A2', 'B1', 'B2']
let u,
  bank,
  all,
  page = 0,
  pin = '',
  users,
  timer,
  epoch = 0,
  audio,
  toastTimer
const date = (n = 0) => {
    return new Date(Date.now() + 28800000 + n * 86400000).toISOString().slice(0, 10)
  },
  today = () => date(),
  done = () => all.filter((x) => u.done[x.id]),
  get = (id) => all.find((x) => x.id === id) || bank.find((x) => x.id === id && (id<1000 || suits(x))) || spanish.lessons.find((x) => x.id === id),
  level = () => 1 + Math.floor(done().length / 3)
const seed = [
  [
    '一般现在时',
    'Simple Present',
    'I read every day. 换成她，就说 She reads every day. 说平时常做的事，he、she、it 或别的一个人，后面的动词要加 s。',
    'She reads every night.',
    'She ___ to school every day.',
    'goes',
    'go',
    'going',
    '谁每天去上学？她。说“我去”用 I go，说“她去”用 She goes。go 后加 es。',
  ],
  [
    '现在进行时',
    'Present Continuous',
    'He reads every day. 说平时。He is reading now. 说此刻正在做，用 am、is、are 加带 ing 的动词。',
    'They are playing outside.',
    'Look! Tom ___ now.',
    'is swimming',
    'swims',
    'swim',
    '看 Look 和 now，说的是此刻正在做的事。Tom 是一个人，用 is swimming。',
  ],
  [
    '一般过去时',
    'Simple Past',
    'I play every day. 说平时。I played yesterday. 说昨天。说过去的事，动词用过去式，多数加 ed，有的单独记。',
    'I visited my aunt yesterday.',
    'We ___ a movie last night.',
    'saw',
    'see',
    'seen',
    'last night 表示过去，see 的过去式为 saw。',
  ],
  [
    '一般将来时',
    'Simple Future',
    'I help him every day. 说平时。I will help him tomorrow. 说明天。说以后的事，用 will 加动词原形。',
    'It will rain tomorrow.',
    'I think she will ___ tomorrow.',
    'come',
    'comes',
    'came',
    '前面有 will，后面的词用原来的样子 come，不加 s，也不变成过去式。',
  ],
  [
    '现在完成时',
    'Present Perfect',
    'I lost my key. 只说丢了。I have lost my key. 丢了，到现在还没找到。过去的事和现在连着，用 have 或 has 加过去分词，如 lost。',
    'I have lost my keys.',
    'He has already ___ lunch.',
    'eaten',
    'ate',
    'eat',
    'has 后面的 eat 要变成 eaten。已经吃完了，所以现在不饿。',
  ],
  [
    '可数名词复数',
    'Plural Nouns',
    'one dog，two dogs。能一个一个数的东西，有两个或更多，词尾多数加 s，有些要单独记，如 child → children。',
    'I have two cats.',
    'I have three ___.',
    'books',
    'book',
    'a book',
    'three 是“三”，不止一本，book 后面要加 s。',
  ],
  [
    '不定冠词',
    'Indefinite Articles',
    'a book，an apple，都是“一个”。后面的词开头读元音用 an，不读元音用 a，看读音，不看字母。',
    'This is an apple.',
    'He waited for ___ hour.',
    'an',
    'a',
    'two',
    'hour 的 h 不读出来，开头听到的是元音，用 an。',
  ],
  [
    '形容词比较级',
    'Comparatives',
    'Tom is tall. Ben is taller than Tom. 两个放在一起比，短词加 er，长词前面加 more，“比”用 than。',
    'Amy is taller than Ben.',
    'My bag is ___ than yours.',
    'smaller',
    'small',
    'smallest',
    '后面有 than，是我的包和你的包在比，用 smaller，意思是“更小”。',
  ],
  [
    '过去进行时',
    'Past Continuous',
    'I was reading at eight last night. 昨晚八点那一刻，书正看到一半。说过去某一刻正在做的事，用 was 或 were 加 ing。',
    'I was cooking at six.',
    'They ___ when I arrived.',
    'were sleeping',
    'is sleeping',
    'sleep',
    '我到的那一刻，他们正睡着。they 不止一个人，用 were sleeping。',
  ],
  [
    '被动语态',
    'Passive Voice',
    'Tom broke the cup. 汤姆打破了杯子。The cup was broken. 杯子被打破了。说东西被怎么样，用 be 加过去分词，如 broken。',
    'The room is cleaned daily.',
    'The bridge ___ in 1990.',
    'was built',
    'builds',
    'is building',
    '桥自己不会造东西，是被人造的，用 be 加 built。in 1990 是过去，一座桥用 was。',
  ],
  [
    '第一条件句',
    'First Conditional',
    'If it rains, we will stay home. 下不下雨还不知道，if 是“如果”，它后面用一般现在时 rains，说结果的那一半才用 will。',
    'If it rains, I will stay home.',
    'If he ___ early tomorrow, we will leave together.',
    'arrives',
    'will arrive',
    'arrived',
    'if 后面说明天的事，也用平时的写法，不加 will。he 是一个人，arrive 加 s。',
  ],
  [
    '定语从句',
    'Relative Clauses',
    'I know a girl who sings well. 哪个女孩？唱歌好的那个。who sings well 说明是哪一个，叫定语从句。',
    'I know a girl who sings well.',
    'The man ___ lives here is a doctor.',
    'who',
    'which',
    'where',
    'The man 是人，lives 前面缺“谁”，用 who。',
  ],
]

const defaultLearner = () => ({
  id: 'local',
  name: '小岛主',
  coins: 100,
  done: {},
  days: {},
  marks: {},
  count: 3,
  mode: '顺序推荐',
  custom: [],
  items: [],
  wins: 0,
  errors: {},
})
async function api(op, { data } = {}) {
  if (op === 'save') {
    saveDraft(data)
    return
  }
  return {
    u: readDraft() || defaultLearner(),
    bank: seed.map((v, id) => ({ id, v, level: id < 4 ? 'A1' : id < 8 ? 'A2' : 'B1' })),
  }
}
window.onunhandledrejection = (e) => notice(e.reason.message)
function notice(t) {
  let el = $('#toast')
  ;(dlg.open ? dlg : document.body).append(el)
  el.textContent = t
  el.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (el.hidden = true), 2500)
}
function tone() {
  if (u.mute) return
  audio ??= new AudioContext()
  ;[523, 659, 784].forEach((f, i) => {
    let o = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime + i * 0.09
    o.frequency.value = f
    o.connect(g).connect(audio.destination)
    g.gain.setValueAtTime(0.055, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
    o.start(t)
    o.stop(t + 0.31)
  })
}
function closeBox() {
  if(TeachingRoom.curtain())return false
  if(!SetDesk.allowClose())return false
  IslandBilling.abandon()
  IslandSafety.abandon()
  TeachingRoom.abandon()
  QuietHours.abandon()
  StartView.abandon()
  SchoolConnection.stop()
  stopListening()
  if (duelEpoch === epoch) {
    clearTimeout(duelTimer)
    call('cancel').catch(() => {})
  }
  document.body.append($('#toast'))
  dlg.close()
  dlg.innerHTML = ''
  clearTimeout(timer)
  epoch++
}
dlg.oncancel = (e) => {
  e.preventDefault()
  closeBox()
}
function box(title, body) {
  IslandBilling.abandon()
  IslandSafety.abandon()
  TeachingRoom.abandon()
  QuietHours.abandon()
  StartView.abandon()
  SchoolConnection.stop()
  stopListening()
  hushPage()
  dlg.classList.remove('admin-main', 'cinema','set-dialog','billing-room','safety-room')
  document.body.append($('#toast'))
  dlg.innerHTML = `<div class="row head"><h2>${esc(title)}</h2>${btn(icon('close'), 'closeBox()')}</div><div class="stack">${body}</div>`
  const heading = dlg.querySelector('h2')
  heading.id = 'island-dialog-title'
  dlg.setAttribute('aria-labelledby', heading.id)
  dlg.querySelector('button').setAttribute('aria-label', '关闭')
  dlg.showModal()
  dlg.scrollTop = 0
}
const save = () => api('save', { data: u })
async function init(name) {
  let r = await api(name || !localStorage.islander ? 'new' : 'read', { user: name || '小岛主' })
  u = IslandMastery.adopt(r.u, today())
  bank = r.bank.concat(
    expansion,
    ((account && read(courseKey())) || []).map(LessonBank.imported),
  )
  localStorage.islander = u.id
  all = visibleLessons()
  const ids = (desk().plan || []).filter((i) => all.some(x => x.id === i))
  if (desk().date !== today() || !ids.length) {
    plan()
    await save()
  } else desk().plan = ids
  go(0)
}
// 新课的默认顺序：先人称代词、be 和一般现在时这些基础，再到被动、从句。
const learnOrder = [
  100, 145, 116, 6, 5, 152, 101, 119, 0, 146, 118, 150,
  147, 117, 102, 141, 1, 136, 151, 120, 148, 149, 103, 121,
  142, 2, 3, 138, 104, 143, 137, 7, 107, 122, 105, 106,
  123, 157, 158, 4, 139, 8, 10, 124, 127, 9, 11, 111, 140, 126,
  108, 144, 125, 109, 110, 132, 153, 131, 133, 129, 113, 130, 128,
  159, 114, 155, 154, 156, 115, 112, 134, 135,
]
// 「儿童探索」的小学路线：只推荐这 29 课，学完停在复习。其余课在全部课程里自己点开。
// 想让儿童和其他模式走同一条路线，把 childRoute 改成 () => false。
const childOrder = [
  100, 145, 116, 6, 5, 152, 101, 119, 0, 146, 118, 150, 147, 117, 102,
  141, 1, 136, 151, 120, 148, 149, 103, 121, 2, 3, 138, 104, 7,
]
const childRoute = () => !u.age && nowLang() === 'en'
// 五条路线，名字和 unit-data.js 的 path 一致。青少年分初中、高中，存在 exams.path；
// 旧用户没有这一项：选过「优先 B2」的到高中，其余到初中。学过的课不受影响。
const routeNames = { primary: '小学', middle: '初中', senior: '高中', adult: '成人', spanish: '西班牙语' }
const studyPath = () =>
  nowLang() === 'es'
    ? 'spanish'
    : u.age === 2
      ? 'adult'
      : !u.age
        ? 'primary'
        : (u.exams?.path || (u.focusLevel === 'B2' ? 'senior' : 'middle')) === 'senior'
          ? 'senior'
          : 'middle'
const routeUnits = () => unitData.filter((x) => x.path === studyPath())
// 课的先后。初中照 learnOrder；高中、成人先走自己单元里的课，不在单元里的接在后面。
const routeOrder = () => {
  const path = studyPath()
  if (path === 'primary') return childOrder
  if (path === 'spanish') return spanish.lessons.map((x) => x.id)
  if (path === 'middle') return learnOrder
  return [...new Set([...routeUnits().flatMap((x) => x.lessons), ...learnOrder])]
}
// 选了优先级别：单元也从那个级别的第一个学起。小学路线没有那个级别时不动。
function startUnits(level) {
  const path = studyPath()
  if (!level) delete u.exams?.['from-' + path]
  else if (path !== 'primary' || childOrder.some((id) => get(id)?.level === level)) unitFrom(level)
}
// 153 起是初中后段和高中的课，「儿童探索」在哪里都看不到，也抽不到。老师和家长账号照常能看。
const TEEN_FROM = 153
const suits = (x) => staffAccount() || (x.id>=1000 ? (u.age||0)>=(x.minAge||0) : !!u.age || x.id<TEEN_FROM)
// bank 只放英语课，西语课另在 spanish.lessons。这里取当前语种看得到的课。
const coursesHere = () => (nowLang() === 'es' ? spanish.lessons : bank.filter(suits))
const visibleLessons = () => [...coursesHere(), ...u.custom.filter((x) => langOf(x) === nowLang())]
const routeDone = () => childRoute() && childOrder.every((id) => u.done[id])
// 还没学过的课，照路线排；选了优先级别的，那一级排在前面。
const levelFirst = (list) =>
  levels.includes(desk().focusLevel)
    ? list.sort((a, b) => Number(b.level === desk().focusLevel) - Number(a.level === desk().focusLevel))
    : list
function freshLessons() {
  const order = routeOrder(),
    place = (x) => {
      const n = order.indexOf(x.id)
      return n < 0 ? order.length : n
    }
  return levelFirst(all.filter((x) => !u.done[x.id] && (!childRoute() || order.includes(x.id))).sort((a, b) => place(a) - place(b)))
}
// 今天的新课。到期复习另外列出，不占新课的名额。
function plan() {
  const child = childRoute(),
    to = desk()
  let fresh = freshLessons()
  if (u.mode === '随机推荐') fresh = levelFirst(shuffled(fresh))
  const weak = all.filter((x) => IslandMastery.weak(u, x.id)),
    rest = all.filter((x) => u.done[x.id] && statusOf(x.id) !== 2)
  // 到期的复习首页另外列出，所以路线学完后今天的计划可以是空的。
  const priority=u.mode==='优先复习'?Coach.personal(all):[]
  const list = routeDone() ? priority : u.mode === '优先复习' ? [...priority, ...weak, ...fresh, ...rest] : [...fresh, ...weak, ...rest]
  to.plan = [...new Set((list.length || child ? list : all).map((x) => x.id))].slice(0, u.count)
  to.date = today()
}
function go(n) {
  if(closeBox()===false)return
  hushPage(true)
  insideBack = null
  lesson = {}
  document.body.classList.remove('inside')
  page = n
  document.body.dataset.age = u.age ?? 0
  window.scrollTo(0, 0)
  all = visibleLessons()
  // 在别的设备上换成西语后同步过来，这里可能还没有今天的计划。
  if (nowLang() === 'es') {
    freshPlan()
    if ([2, 4, 5].includes(n)) n = page = 0
  }
  $('#bar').innerHTML =
    `<div class="logo">${compassLogo()}${brand.zh}</div><nav>${nav.map(([to, name, symbol]) => btn(icon(symbol) + name, 'go(' + to + ')', to === n || (to === 6 && [2, 4, 5].includes(n)) ? 'on' : '')).join('')}</nav><div class="flex">${n && nowLang() === 'en' ? btn(gold + u.coins, 'go(4)', 'coin') : ''}${btn('<img class="avatar" src="seal.svg" alt="我的账号">' + icon('down'), 'profile()')}</div>`
  main.innerHTML = [home, library, arena, stats, shop, atlas, more][n]()
  if (n === 1) filterList()
}
function week() {
  let start = (new Date(today()).getUTCDay() + 6) % 7,
    streak = streakDays()
  return `<section><div class="row"><h2>本周学习</h2>${btn('学习足迹' + icon('next'), 'trailPage()', 'link')}</div><div class="week">${[...'一二三四五六日'].map((s, k) => `<div class="day ${start === k ? 'today' : ''}">${s}<b>${u.days[date(k - start)] ? icon('check') : Number(date(k - start).slice(-2))}</b></div>`).join('')}</div><div class="metrics"><div><b>${streak} <small>天</small></b><small>连续学习</small></div><div><b>${done().length} <small>个</small></b><small>已学语法点</small></div><div><b>${u.right ? Math.round((u.right / u.attempts) * 100) : 0}%</b><small>正确率</small></div></div>${goalRow()}</section>`
}
const battle = () =>
  `<div class="battle">${icon('sword')}<h2>语法 PK 场</h2><p>成斌老师的限时挑战</p>${btn('模拟对战 ' + icon('arrow'), 'match()')}</div>`
let artId = 0
function junyi() {
  const id = 'sealPaint' + ++artId
  return characterArt[4].replaceAll('#s)', '#' + id + ')').replace('id="s"', 'id="' + id + '"')
}
function pet() {
  return `<section><div class="row head"><h2>伴学宠物</h2>${btn('去看看' + icon('next'), 'go(4)', 'link')}</div><div class="pet flex"><div style="position:relative">${junyi()}${u.dress ? '<svg style="position:absolute;left:19px;top:0;width:34px;height:25px" viewBox="0 0 40 26"><path stroke="#994829" fill="' + (u.dress === 1 ? '#ff8371' : '#ffcc39') + '" d="' + (u.dress === 1 ? 'M20 13Q0 -10 3 13T20 13Q40 -10 37 13T20 13' : 'M5 23L1 3L13 13L20 1L27 13L39 3L35 23Z') + '"/></svg>' : ''}</div><div><h3>俊毅</h3><small>${u.adopt ? '已喂食 ' + (u.food || 0) + ' 次' : '等你领养，一起学习！'}</small></div></div></section>`
}
const finished = (x) => u.done[x.id] === today()
let studyPreview = false
const staffAccount = () => !!account && account.role !== 'student'
function home() {
  return staffAccount() && !studyPreview ? workbenchHome() : islandHome()
}
function workbenchHome() {
  return (
    '<div class="stack workbench">' +
    roleHome() +
    '<section><h2>' +
    esc(roles[account.role]) +
    '账号</h2><p>从上面进入工作台。想看看学生的学习页面，可以点下面的按钮。</p>' +
    btn('进入学习页面', 'studyPreview=true;go(0)', 'soft') +
    '</section>' +
    hub() +
    '</div>'
  )
}
function row(x, i, actions) {
  return `<div class="task"><span class="icon c${i % 5}">${icon(['clock', 'play', 'history', 'plane', 'book'][i % 5])}</span><div class="grow"><h3>${esc(x.v[0])}</h3><small>${x.level} · ${esc(x.v[1])}${x.id>=1000?' · '+LessonBank.total(x)+' 题':''}</small></div>${actions}</div>`
}
const options = (a, v) =>
  a.map((s) => `<option ${s === v ? 'selected' : ''}>${esc(s)}</option>`).join('')
function reminderControls() {
  const bridge = window.IslandReminder
  if (!bridge) return ''
  const minute = bridge.getMinute()
  const value = minute < 0 ? 1140 : minute
  const hhmm = [Math.floor(value / 60), value % 60].map((n) => String(n).padStart(2, '0')).join(':')
  return (
    '<section><label class="flex"><input id="dailyAlert" type="checkbox" ' +
    (minute >= 0 ? 'checked' : '') +
    ' onchange="toggleAlert()">每天提醒我学习</label>' +
    '<label id="clockRow" ' +
    (minute < 0 ? 'hidden' : '') +
    '>本机提醒时间<input type="time" id="alertTime" value="' +
    hhmm +
    '"></label>' +
    '<small>仅本机生效。通知时间可能受省电设置影响，退出账号时关闭。</small>' +
    (minute >= 0 && !bridge.allowed() ? info('系统已关闭通知，请在系统设置中允许' + brand.zh + '通知。') : '') +
    '</section>'
  )
}
function toggleAlert() {
  $('#clockRow').hidden = !$('#dailyAlert').checked
}
function requestedAlert() {
  if (!$('#dailyAlert')) return null
  if (!$('#dailyAlert').checked) return -1
  const value = $('#alertTime').value
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return NaN
  const [hour, minute] = value.split(':').map(Number)
  return hour * 60 + minute
}
function settings() {
  box(
    '调整学习计划',
    `<label>每天学习几个语法点<select id="count">${options([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], u.count)}</select></label><label>优先级别<select id="focusLevel"><option value="">不限级别</option>${options(levelsHere(), desk().focusLevel)}</select></label><label>每日推送方式<select id="mode">${options(['顺序推荐', '随机推荐', '优先复习'], u.mode)}</select></label><label class="flex"><input type="checkbox" id="mute" ${u.mute ? 'checked' : ''}>关闭鼓励音效</label>${reminderControls()}<details><summary>手动选择今天的任务</summary>${all.map((x) => `<label class="flex"><input type="checkbox" value="${x.id}" ${desk().plan.includes(x.id) ? 'checked' : ''}>${esc(x.v[0])}</label>`).join('')}</details>${btn('保存计划', 'setPlan()', 'primary')}`,
  )
}
async function setPlan() {
  let ids = [...dlg.querySelectorAll('details input:checked')].map((x) => +x.value)
  if (dlg.querySelector('details').open && !ids.length) return notice('至少选一个语法点')
  const reminder = requestedAlert()
  if (Number.isNaN(reminder)) return notice('请选择提醒时间')
  if (reminder !== null && reminder !== window.IslandReminder.getMinute())
    window.IslandReminder.setMinute(reminder)
  u.count = +$('#count').value
  u.mode = $('#mode').value
  if (desk().focusLevel !== $('#focusLevel').value && (desk().focusLevel || $('#focusLevel').value)) startUnits($('#focusLevel').value)
  desk().focusLevel = $('#focusLevel').value
  u.mute = $('#mute').checked
  plan()
  if (dlg.querySelector('details').open) desk().plan = ids
  await save()
  go(0)
}
// 课程页是整页，写在 today.js 的 lessonPage。from 记着从哪里来：'unit' 是从单元或首页来，返回时回到单元页；
// { label, back } 是从练习里来，返回时接着练；都没有就回到打开它的那一页。同一课重新打开，来处不变。
let lesson = {}
function learn(id, from) {
  if (from === undefined && insideBack && lesson.id === id) from = lesson.from
  if(id>=1000 && !all.some(x=>x.id===id))return SetPractice.stale()
  lesson = { id, from, valid:SetPractice.capture([id]) }
  showPage(lessonPage(id), lessonBack)
  FilmPlayer.bind(id)
  offerSentence(id)
}
function lessonBack() {
  const { id, from } = lesson
  lesson = {}
  if (from === 'unit' && routeUnits().some((x) => x.lessons.includes(id))) return unitBack(id)
  go(page)
  from?.back?.()
}
let asked
const lessonQuestions = new WeakMap()
function peek(source) {
  if (!asked || (source && (!source.open || !dlg.contains(source)))) return
  const point=lessonQuestions.get(asked)
  if(!LessonResume.allow(point?.journey))return
  IslandMastery.see(u, asked.id, keyOf(asked), today())
  if(point)LessonResume.hinted(point.journey,point.stage,asked)
  save()
}
function quiz(id, pk = false, bookmark) {
  // 记住正在答的这道题：中途查过提示的题不算过关，再打开会换一道。
  if(!pk && id>=1000 && !all.some(x=>x.id===id))return SetPractice.stale()
  const journey=pk?undefined:LessonResume.begin(id)
  asked = pk ? null : bookmark?.item || question(id)
  let { v } = pk ? current.q : asked,
    choices = bookmark?.order || shuffled([5, 6, 7])
  box(
    pk ? '对战 ' + current.name : '02 用一用',
    `${pk ? '<small>限时 30 秒，答得越快分数越高</small>' : sayBox('梦颖', '先读完整句，再选。')}<h2>${said(v[4])}</h2>${choices.map((i) => btn(esc(v[i]), pk ? 'submitPK(' + i + ')' : 'answer(' + id + ',' + i + ')', 'option')).join('')}${pk ? '' : inlineTerms(v, true)}`,
  )
  if(!pk)SetPractice.watch([id])
  if(journey){
    lessonQuestions.set(asked,{journey,stage:'first'})
    LessonResume.choice(journey,'first',asked,choices)
  }
}
async function answer(id, i) {
  if(SetPractice.changed())return
  const point=lessonQuestions.get(asked),journey=point?.journey
  if(point&&(point.stage!=='first'||journey.id!==id||!LessonResume.allow(journey)))return
  if(!asked&&insideBack===lessonBack&&lesson.id===id&&id<1000)return
  if(id>=1000 && (!asked || asked.id!==id || !questionByKey(id,asked.q))){
    go(1)
    return notice('这一题已更新，请重新选择。')
  }
  let x = asked?.id === id ? asked : question(id),
    ok = i === 5,
    earn = ok && !finished(x) ? 10 : 0
  if (!ok) u.errors[id] = today()
  else delete u.errors[id]
  u.attempts = (u.attempts || 0) + 1
  if (ok) {
    u.done[id] = today()
    markDay()
    u.right = (u.right || 0) + 1
    u.coins += earn
    tone()
  }
  track(id, ok, 'lesson', x, i)
  asked = null
  if (ok) u.marks[id] ||= 1
  const onward = ok ? onwardStep(id) : ['重新练习', 'quiz(' + id + ')']
  const more = ok && canBuild(id) && id<1000
  box(
    ok ? '答对了，真棒！' : '再试一次，你可以的！',
    `${ok ? '<div class="rewardArt">' + junyi() + '</div>' : guide(2)}<strong>${earn ? '获得 ' + earn + ' 积分' : '正确答案 · ' + esc(x.v[5])}</strong>${choiceHelp(x.v, i)}<blockquote>${solved(x.v)}</blockquote>${FilmPlayer.reply(x)}${fullReason(x.v[8], choiceHelp(x.v, i))}${ok ? '' : mendNote(id, keyOf(x))}${info(passNote(id))}${id>=1000 ? SetPractice.onward(id) : ''}${inlineTerms(x.v)}${more ? '<button class="primary" id="consolidate">再练' + (hasPractice(id) ? '两步' : '一步') + '，完成今天的过关</button>' : ''}${btn(esc(onward[0]), onward[1], more ? 'link' : 'primary')}${btn('返回', 'stepBack()', 'link')}`,
  )
  SetPractice.watch([id])
  LessonResume.afterFirst(journey,x,ok,more)
  if (more)
    $('#consolidate').onclick = () => {
      if(!LessonResume.allow(journey))return
      hasPractice(id) ? startConsolidation(id, x.v[4], onward,journey) : startRecall(id, onward,journey)
    }
  goBehind()
  await save()
}
function goBehind() {
  // 整页开着时底下不是首页，别换掉。
  if (insideBack) return
  if (page === 5) main.innerHTML = atlas()
  if (page === 0) main.innerHTML = home()
  if (page === 6) main.innerHTML = more()
  if ($('.coin')) $('.coin').innerHTML = gold + u.coins
  if (page === 1) filterList()
}
function library() {
  const en = nowLang() === 'en'
  return `<div class="library"><section><div class="row head"><h1>全部课程</h1>${btn('＋ 自定义语法', 'edit()', 'soft')}</div>${en && account ? btn('刷新扩展课程','refreshCloud(this)','link') : ''}<div class="finder"><input placeholder="搜索语法、例句或题目" aria-label="搜索语法、例句或题目" id="search" oninput="filterList()"><select id="grade" aria-label="筛选级别" onchange="filterList()"><option value="">所有级别</option>${options(levelsHere())}</select><select id="order" aria-label="排序" onchange="filterList()">${options(['默认排序', '掌握程度', '自定义题库', '我的自评'])}</select></div><div id="rating" data-rank=""></div></section><div id="results"></div><section id="extra"><div class="with-art">${artOf('成斌')}<div><h2>加练</h2><small>想多练，从这里挑。</small></div></div><div class="more-tools">${btn('分级专项练习', 'examMenu()', 'soft')}${u.age && en ? btn('混着练', 'mixMenu()', 'soft') + btn('改错', 'fixStart()', 'soft') + btn('短文填空', 'clozeMenu()', 'soft') : ''}${btn('教俊毅改句子','Coach.shelf()','soft')}${btn('学习起点小测', 'placementIntro()', 'soft')}${en ? btn('零基础入门', 'resumeIntro()', 'soft') + btn('语法词典', 'glossary()', 'soft') : ''}</div></section><div id="others"></div></div>`
}
function filterList() {
  const query=LessonBank.normalized($('#search').value)
  let list = all.filter(x=>!query || LessonBank.normalized([...x.v,...(x.questions||[]).flat()].join(' ')).includes(query))
  if ($('#grade').value) list = list.filter((x) => x.level === $('#grade').value)
  if ($('#order').selectedIndex === 1) list.sort((a, b) => [2, 1, 3, 0][statusOf(a.id)] - [2, 1, 3, 0][statusOf(b.id)])
  if ($('#order').selectedIndex === 2) list = list.filter((x) => u.custom.includes(x))
  if ($('#order').selectedIndex === 3) list.sort((a,b)=>(Coach.rank(a.id)||4)-(Coach.rank(b.id)||4))
  const filter=$('#rating'),choice=filter.dataset.rank
  filter.innerHTML=Coach.filters(list,choice)
  if(choice)list=list.filter(x=>Coach.rank(x.id)===+choice)
  const rows = items=>items.map(Coach.row).join('')
  // 不搜索不筛选时按单元折叠，和首页同一个顺序。不在单元里的课放最下面，英语按级别分，西语按阶段分。
  const grouped = !choice && !$('#search').value && !$('#grade').value && !$('#order').selectedIndex,
    es = nowLang() === 'es',
    units = unitHome()?.list || [],
    placed = new Set(units.flatMap((x) => x.lessons)),
    shelf = (x) => (es ? (x.id < 1000 ? x.v[1] : '自定义') : x.level)
  $('#extra').hidden = $('#others').hidden = !grouped
  if (!grouped) {
    $('#others').innerHTML = ''
    $('#results').innerHTML = '<section>' + (rows(list) || (choice?'这里还没有匹配的自评。点「全部」后，可以在课名旁点「自评」做标记。':'暂无匹配的语法点')) + '</section>'
    return
  }
  const scope = libraryScope()
  if (openScope !== scope || !openLevels) {
    openLevels = [currentLevel()]
    openScope = scope
  }
  const fold = (key, head, items, foot = '') =>
    items.length
      ? `<details class="level-group" data-level="${esc(key)}" ${openLevels.includes(key) ? 'open' : ''}><summary>${head}<span>${items.length} 课 · 已掌握 ${items.filter((x) => statusOf(x.id) === 2).length}</span></summary>${rows(items)}${foot}</details>`
      : ''
  const rest = list.filter((x) => !placed.has(x.id)),
    others = (es ? [...spanishStages, '自定义'] : levels).map((l) => fold(l, `<b>${l}</b>`, rest.filter((x) => shelf(x) === l))).join('')
  $('#results').innerHTML = units.length
    ? `<h2>${routeNames[studyPath()]}路线</h2>` +
      units
        .map((x) =>
          fold(x.id, `<i class="unit-pic" style="background:${x.tint}">${unitFace(x)}</i><b>${x.no}. ${esc(x.title)}</b>`, x.lessons.map(get).filter(Boolean), btn('短文、对话、写几句和小测' + icon('next'), `unitOpen('${x.id}')`, 'link')),
        )
        .join('')
    : others
  $('#others').innerHTML = units.length && others ? '<h2>其他课</h2>' + others : ''
}
let openLevels, openScope
const libraryScope = () => storageKey() + '|' + studyPath()
const currentLevel = () => {
  const x = (desk().plan || []).map(get).find((x) => x && !finished(x)),
    unit = routeUnits().find((y) => y.lessons.includes(x?.id))
  if (unit) return unit.id
  if (nowLang() === 'es') return x?.id < 1000 ? x.v[1] : spanishStages[0]
  return x?.level || u.focusLevel || 'A1'
}
// 当前语种有课的级别。英语四级都有。
const levelsHere = () => (nowLang() === 'es' ? levels.filter((l) => all.some((x) => x.level === l)) : levels)
// toggle is queued. A discarded <details> can fire after a search, language
// switch or profile refresh. Only listen on the live course list.
main.addEventListener('toggle', ({target}) => {
  if (!target.matches('details.level-group[data-level]') || page !== 1 ||
      !openLevels || openScope !== libraryScope()) return
  const level = target.dataset.level
  openLevels = openLevels.filter(l => l !== level).concat(target.open ? [level] : [])
}, true)
function edit(id) {
  const old = u.custom.find(x=>x.id===id)
  if(id!==undefined&&!old)return notice('这堂课已在其他设备删除，请刷新课程。')
  SetDesk.open(old)
}
function stats() {
  return trailMini()+Coach.summary()+`<section class="state-panel"><h2>知识点掌握情况</h2>${statusStrip(statusCounts())}<small>在三个不同的日子都过关，才算已掌握。之后抽查答错，会变成要复习。</small></section>${nowLang()==='en'?'<div id="lab-summary">'+labSummary()+'</div>':''}${readerLink('stats')}${weakButton()}${account?.role === 'student' ? btn('班级进步榜', 'classBoardView()', 'soft weak-first') : ''}${learningReport(inLang(u.history), '课程答题周报',false,statusName,IslandTrail.weekly(u,today()))}${nowLang() === 'en' ? lensLink(true) + editingLink() + inkPanel() + mailboxPanel() + filmSummary() : ''}<div class="grid"><section>${nowLang() === 'en' ? btn('探险勋章 · ' + seals().length + ' / 4', 'collection()', 'soft') : ''}<h2 class="head">分级进度</h2>${levelsHere()
    .map((l) => {
      let a = all.filter((x) => x.level === l),
        n = a.filter((x) => u.done[x.id]).length
      return `<div class="row head"><b>${l} · 已学 ${n} / ${a.length}</b><small>已掌握 ${a.filter((x) => statusOf(x.id) === 2).length} 个</small></div><div class="progress"><div style="width:${(100 * n) / (a.length || 1)}%"></div></div>`
    })
    .join(
      '',
    )}<h2>我的勋章</h2>${['初次通关', '完成五个语法点', '首次 PK 获胜'].slice(0, nowLang() === 'en' ? 3 : 2).map((s, i) => `<div class="task" style="opacity:${[done().length, done().length >= 5, u.wins][i] ? 1 : 0.45}"><span class="icon c2">${icon('star')}</span>${s} · ${[done().length, done().length >= 5, u.wins][i] ? '已解锁' : '未解锁'}</div>`).join('')}</section>${week()}</div>`
}
function shop() {
 return coveShop()
}
async function buy(i) {
 if(![0,1,2,3].includes(i)||(i===3?u.adopt:!u.adopt)||(i>0&&i<3&&u.items.includes(i)))return
  let cost = [10, 30, 60, 50][i]
  if (u.coins < cost) return notice('积分不足，完成学习任务可以赚积分')
  u.coins -= cost
  if (i === 3) u.adopt = true
  else if (i) {
    u.items.push(i)
    u.dress = i
  } else u.food = (u.food || 0) + 1
  tone()
  go(4)
  if (i === 0 || i === 3)
    document.querySelector('.pet .junyi')?.classList.add(i === 0 ? 'feeding' : 'happy')
  notice(['俊毅吃饱啦！', '已戴上蝴蝶结', '已戴上皇冠', '俊毅加入了你的学习之旅！'][i])
  await save()
}
function wear(i) {
  if(!u.adopt||!u.items.includes(i))return
  u.dress = u.dress === i ? 0 : i
  go(4)
  save()
}
function arena() {
  return `${guide(3)}<section class="head row wrap">${btn('真人匹配', 'onlineGame()', 'primary')}${btn('匹配规则','seasonInfo()','link')}${btn('好友与赛季', account ? 'social()' : 'cloud()', 'soft')}</section><div class="grid">${battle()}<section><h2>Lv.${level()} · 已获胜 ${u.wins} 场</h2><p>离线模拟赛 · 每局 5 题，每题 30 秒，答对得分，越快分越高。错题将由章意老师收录。</p></section></div>`
}
let current

// 模拟赛只出不高于当前学习进度的级别，零基础的孩子不会抽到 B2 题。
function pkPool() {
  const reached = [...done(), ...(u.plan || []).map(get).filter(Boolean)].map((x) =>
    levels.indexOf(x.level),
  )
  const top = Math.max(0, levels.indexOf(u.focusLevel), ...reached)
  return bank.filter((x) => suits(x) && levels.indexOf(x.level) <= top)
}
const PK_ROUNDS = 5
function match() {
  closeBox()
  const list = shuffled(pkPool())
    .slice(0, PK_ROUNDS)
    .map((x) => question(x.id))
  current = { list, i: 0, mine: 0, other: 0, right: 0, name: '小浪花（模拟）' }
  pkQuestion()
}
function pkQuestion() {
  closeBox()
  current.q = current.list[current.i]
  current.start = Date.now()
  quiz(0, true)
  let t = 30,
    el = dlg.querySelector('small')
  function tick() {
    el.textContent =
      '第 ' + (current.i + 1) + ' / ' + current.list.length + ' 题 · 还剩 ' + t + ' 秒'
    if (t-- <= 0) submitPK(0)
    else timer = setTimeout(tick, 1000)
  }
  tick()
}
function submitPK(i) {
  clearTimeout(timer)
  let v = current.q.v,
    seconds = (Date.now() - current.start) / 1000,
    score = i === 5 && seconds <= 30 ? Math.ceil(100 - seconds * 3) : 0,
    other = 40 + Math.floor(Math.random() * 40)
  current.mine += score
  current.other += other
  current.right += i === 5 ? 1 : 0
  current.i++
  const last = current.i === current.list.length,
    { mine, other: theirs } = current
  if (last && mine > theirs) {
    u.wins++
    tone()
  }
  if (i !== 5) {
    u.errors[current.q.id] = today()
    track(current.q.id, false, 'practicePK', current.q, i)
  } else IslandMastery.see(u, current.q.id, keyOf(current.q), today())
  save()
  go(page)
  box(
    !last ? (i === 5 ? '这题答对了' : '这题再想想') : mine > theirs ? '获胜啦！' : mine === theirs ? '平局' : '再接再厉',
    `<h3>${last ? '总分 · ' : '本题 ' + score + ' 分 · 累计 '}我 ${mine} 分 · 模拟对手 ${theirs} 分</h3>${last ? '<small>' + current.list.length + ' 题答对 ' + current.right + ' 题</small>' : ''}${choiceHelp(v, i)}<blockquote>${esc(v[4].replace('___', v[5]))}</blockquote>${fullReason(v[8], choiceHelp(v, i))}${last ? btn('再来一局', 'match()', 'primary') : btn('下一题', 'pkQuestion()', 'primary')}`,
  )
}
function profile() {
  box(
    '学习档案 · ' + profileName(),
    `${langPicker()}${btn('云端中心', 'cloud()', 'soft')}${btn('我的学习档案', 'studyPortfolio()', 'soft')}<label>昵称<input id="name" maxlength="10" value="${esc(u.name)}"></label>${btn('保存昵称', 'renameUser()', 'primary')}${btn('学习设置', 'settings()')}${btn('切换学习模式', 'choose()')}`,
  )
}
function renameUser() {
  let n = $('#name').value.trim()
  if (n) {
    u.name = n
    save()
    go(page)
  }
}
const profileName = () => (u.age === 1 ? { middle: '初中', senior: '高中' }[u.exams?.path || (u.focusLevel === 'B2' ? 'senior' : 'middle')] : profiles[u.age || 0])
const profiles = ['儿童探索', '青少年进阶', '成人实用'],
  mottos = ['跟俊毅一起去岛上寻宝吧！', '今天也向目标再近一步。', '每天一点，练习实用表达。']
const scenes = [
  ['My puppy loves milk.', 'She studies after school.', 'The store opens at nine.'],
  ['The rabbit is jumping.', 'They are playing basketball.', 'We are boarding the plane.'],
  ['I found a shell yesterday.', 'Our team won yesterday.', 'I sent the report yesterday.'],
  ['We will visit the zoo.', 'I will join the club.', 'We will call you tomorrow.'],
  ['I have eaten my cake.', 'She has finished her project.', 'I have booked a room.'],
  ['I see two ducks.', 'I need three pens.', 'We need two tickets.'],
  ['It is an egg.', 'He has an idea.', 'I need an invoice.'],
  [
    'My dog is bigger than yours.',
    'This exam is easier than the last one.',
    'The train is faster than the bus.',
  ],
  ['We were drawing at noon.', 'She was reading at eight.', 'I was driving when you called.'],
  ['The cake was made by Dad.', 'The match was cancelled.', 'The price was reduced.'],
  [
    'If it rains, we will play inside.',
    'If I pass, I will celebrate.',
    'If we hurry, we will catch the train.',
  ],
  ['I see a boy who can fly.', 'She is the student who won.', 'I know a guide who speaks English.'],
]
const example = (id) => (scenes[id] || get(id).scenes)?.[u.age || 0] || get(id).v[3]
const hasVoice = (id) => !!voiceTracks['a' + (u.age || 0) + '_' + id + '.m4a']
const firstWithoutVideo = 160
const hasVideo = (id) => id < firstWithoutVideo
const names = ['梦颖', '丹妮', '章意', '成斌'],
  courses = ['语法课', '听力屋', '错题本', '挑战赛']
const guide = (i) =>
  `<div class="flex mentor">${characterArt[i]}<b>${names[i]}老师 · ${courses[i]}</b></div>`
function teachers() {
  return (
    '<div class="teachers">' +
    names
      .map((n, i) =>
        // 听力屋要录音，挑战赛是英语对战，西语下不显示。
        nowLang() === 'es' && i % 2
          ? ''
          : `<button onclick="mentor(${i})">${characterArt[i]}<b>${n}老师</b><small>${courses[i]}</small></button>`,
      )
      .join('') +
    '</div>'
  )
}
function mentor(i) {
  if (!i) return go(1)
  if (i === 1) return listen()
  if (i === 3) return go(2)
  mistakeBook()
}
// 三个选项只差一两个细节，要听清代词、词尾或介词才能选对。0 号是录音原句。
let heardOptions = []
function listen() {
  const pool = bank.filter((x) => listenTraps[x.id] && miEligible(x.id))
  if (!pool.length) return notice('当前路线没有可听的英语题。')
  const near = pkPool().filter((x) => pool.includes(x)),
    list = near.length >= 3 ? near : pool,
    key = list[Math.floor(Math.random() * list.length)].id
  heardOptions = [example(key), ...listenTraps[key][u.age || 0]]
  box(
    '听句子，选出你听到的内容',
    miGuide(true) +
      listeningPlayer(key) +
      '<small>三句话很像，留意代词、词尾和小词。</small>' +
      shuffled([0, 1, 2])
        .map((i) => btn(esc(heardOptions[i]), 'heard(' + i + ',' + key + ')', 'option'))
        .join('') + echoDoor() + readerLink(),
  )
}
function heard(i, k) {
  if (!miEligible(k)) return
  if (i !== 0) return notice('再听一遍，注意这几句不一样的地方')
  u.listened = (u.listened || 0) + 1
  save()
  tone()
  box(
    '听对啦！',
    guide(1) +
      '<blockquote>' +
      esc(example(k)) +
      '</blockquote>累计听对 ' +
      u.listened +
      ' 句' +
      btn('再听一句', 'listen()', 'primary') +
      bayLink() +
      btn('听写：把这句拼出来', 'tileDictation(' + k + ')', 'soft') +
      btn('跟老米老师读这句', 'shadowLesson(' + k + ')', 'soft') +
      btn('学习相关语法', 'learn(' + k + ')'),
  )
}
function tileDictation(k) {
  buildSentence('听写拼句', k, () =>
    box(
      '拼对啦！',
      guide(1) +
        '<blockquote>' +
        esc(example(k)) +
        '</blockquote>' +
        btn('再听一句', 'listen()', 'primary') +
        btn('学习相关语法', 'learn(' + k + ')'),
    ),
  )
}
function choose() {
  islandWelcome()
}
// path 只有青少年用：'middle' 初中，'senior' 高中。
function switchAge(i, path) {
  const route = studyPath(),
    lang = nowLang()
  u.age = i
  if (path) (u.exams ??= {}).path = path
  // 换语种只在进出「儿童探索」时发生，那边只有英语。
  if (lang !== nowLang()) openLevels = undefined
  all = visibleLessons()
  // 换了路线就重排今天的新课，今天学过的留着。
  if (route !== studyPath()) {
    clearWorkRoute()
    openLevels = undefined
    const kept = (desk().plan || []).filter((id) => all.some(x => x.id === id) && finished(get(id)))
    plan()
    desk().plan = [...new Set([...kept, ...desk().plan])].slice(0, u.count)
  }
  save()
  go(0)
  notice('已切换到' + profileName())
}
// 键盘的 Esc 和手机返回键一样：先关弹窗，再退出整页。
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !e.isComposing && !dlg.open && insideBack) insideBack()
})
window.islandBack = () => {
  if (dlg.open) {
    closeBox()
    return true
  }
  if (insideBack) {
    insideBack()
    return true
  }
  if (page) {
    go([2, 4, 5].includes(page) ? 6 : 0)
    return true
  }
  return false
}
// 每个知识点的出题顺序随学习模式变化：儿童先做原有两题，青少年和成人先做本档题目。
const tierKeys = ['k', 't', 'a']
function questionPool(id, age = u.age || 0, every = false) {
  const x = get(id),
    make = (key, q) => ({ ...x, q: key, v: [...x.v.slice(0, 4), ...q] })
  if(id>=1000)return x ? LessonBank.rows(x).map(row=>make(LessonBank.key(row),row)) : []
  const core = [make('c0', x.v.slice(4))]
  const variant = variants[id] || extraVariants[id - 100]
  if (variant) core.push(make('c1', variant))
  const extra = questionBank[id]
  if (!extra) return core
  // 136 起的课不分年龄，8 道题由浅到深都用。老点的加题是 m0 起。
  const own =
    id >= 136
      ? extra.map((s, n) => make(tierKeys[n >> 1] + (n % 2), s.split('|')))
      : [0, 1].map((n) => make(tierKeys[age] + n, extra[age * 2 + n].split('|')))
  const more = (questionMore[id] || [])
    .map((s, n) => make('m' + n, s.split('|')))
    .filter((x) => every || !hideExtra(id, x.q, age))
  return [...(age && id < 136 ? [...own, ...core] : [...core, ...own]), ...more]
}
function questionByKey(id, key) {
  if(id>=1000)return questionPool(id).find(x=>x.q===key)
  if (key[0] === 'x') return mixQuestion(id, key)
  const age = tierKeys.indexOf(key[0])
  return questionPool(id, Math.max(0, age), true).find((x) => x.q === key)
}
// 这 6 课开头的题偏难：写在前面的先出，写在后面的最后出，没写的照旧排在中间。题面、答案、题号都没变。
// 只管自己练；老师作业由服务端出题，不受影响。每个年龄只用得到自己有的题号。
const easyFirst = {
  6: ['k1 k0 m0 m1 m3', 'c0 t1 a1 m4 m5'],
  120: ['k0 c0 m9 m0 m1', 'm4 m5 m6'],
  112: ['m4 m3 w2 k0 k1', 'a0 a1 m2 m5'],
  115: ['k0 t0 k1 m0 m9', 'a0 m3 m6 m7 m11'],
  133: ['k0 k1 c0 t0 m1', 'm2 m0'],
  134: ['k0 c1 k1 t0 m10', 't1 a1 m0 m7 m11'],
}
function easeIn(id, pool) {
  if (!easyFirst[id]) return pool
  const [first, last] = easyFirst[id].map((s) => s.split(' ')),
    named = (keys) => keys.map((k) => pool.find((x) => keyOf(x) === k)).filter(Boolean)
  return [...named(first), ...pool.filter((x) => ![...first, ...last].includes(keyOf(x))), ...named(last)]
}
// 出题顺序：先出没看过答案的，再出隔得最久的。
// 每人每点有 8 道以上选择题，加上写答案题不少于 12 道，够三次过关（6 道）和三次抽查（6 道）用。
// 「儿童探索」在小学路线以外的老点仍只有 4 道浅题，第三次过关会遇到几天前做过的题。
const SPREAD = [6, 103, 115, 126, 132, 134]
function spreadPool(id) {
  const pool = questionPool(id)
  if (!SPREAD.includes(id)) return pool
  // 这几课前面的题答案太像，和后加的题一道隔一道地出。
  const late = pool.filter((x) => x.q[0] === 'm').reverse(),
    base = pool.filter((x) => x.q[0] !== 'm')
  return [...base.flatMap((x, n) => (late[n] ? [x, late[n]] : [x])), ...late.slice(base.length)]
}
function questionOrder(id) {
  const pool = easeIn(id, spreadPool(id)),
    seen = u.review?.[id]?.seen || {},
    past = Object.values(u.history || {}).filter((e) => e.topic === id && e.source !== 'practicePK')
  // 旧版应用没记过看过哪几道，按做过的次数往后轮；今天全看过时也接着轮。
  const turn = Object.keys(seen).length && !pool.every((x) => seen[keyOf(x)] === today()) ? 0 : past.length
  const order = pool
    .map((_, n) => pool[(n + turn) % pool.length])
    .sort((a, b) => (seen[keyOf(a)] || '').localeCompare(seen[keyOf(b)] || ''))
  // 上次做错的，先出一道同类的。
  return kinFirst(id, order)
}
const question = (id) => questionOrder(id)[0]

init().then(() => {
  if (u.age == null && !staffAccount()) choose()
  if (account) refreshCloud()
  if (location.hash === '#admin') {
    if (account) panel()
    else cloud()
  }
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && account) refreshWork()
  if (!document.hidden && u && desk().date !== today()) {
    plan()
    save()
    go(0)
  }
})
