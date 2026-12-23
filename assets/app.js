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
  nav = ['学习首页', '语法库', '语法 PK', '学习统计', '我的宠物'],
  marks = ['未学习', '学习中', '已掌握'],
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
  get = (id) => all.find((x) => x.id === id),
  level = () => 1 + Math.floor(done().length / 3)
const seed = [
  [
    '一般现在时',
    'Simple Present',
    '想说每天都做的事，可以用一般现在时。I read. 我读书。She reads. 她读书。说到他、她、它或一个人的名字时，表示动作的词通常要加 s 或 es。',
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
    '用 am、is 或 are 加动词的 ing 形式，表示正在发生的动作。',
    'They are playing outside.',
    'Look! Tom ___ now.',
    'is swimming',
    'swims',
    'swim',
    'Look 和 now 提示动作正在进行，Tom 搭配 is。',
  ],
  [
    '一般过去时',
    'Simple Past',
    '过去已经结束的动作要用过去式。规则动词通常加 ed，不规则动词需要单独记忆。',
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
    '用 will 加动词原形表达对未来的预测。',
    'It will rain tomorrow.',
    'I think she will ___ tomorrow.',
    'come',
    'comes',
    'came',
    'will 后用动词原形 come。',
  ],
  [
    '现在完成时',
    'Present Perfect',
    '用 have 或 has 加过去分词，描述过去发生且影响现在的事。',
    'I have lost my keys.',
    'He has already ___ lunch.',
    'eaten',
    'ate',
    'eat',
    'has 后需要过去分词，eat 的过去分词是 eaten。',
  ],
  [
    '可数名词复数',
    'Plural Nouns',
    '多个可数事物用复数，常见形式是在词尾加 s。',
    'I have two cats.',
    'I have three ___.',
    'books',
    'book',
    'a book',
    'three 后用可数名词复数。',
  ],
  [
    '不定冠词',
    'Indefinite Articles',
    '单数可数名词前，按紧接的发音选择 a 或 an。元音音素前用 an。',
    'This is an apple.',
    'He waited for ___ hour.',
    'an',
    'a',
    'two',
    'hour 的 h 不发音，以元音音素开头。',
  ],
  [
    '形容词比较级',
    'Comparatives',
    '比较两者时，短形容词通常加 er，再用 than 引出比较对象。',
    'Amy is taller than Ben.',
    'My bag is ___ than yours.',
    'smaller',
    'small',
    'smallest',
    'than 提示使用比较级 smaller。',
  ],
  [
    '过去进行时',
    'Past Continuous',
    '用 was 或 were 加动词的 ing 形式描述过去某一时刻正在发生的事。',
    'I was cooking at six.',
    'They ___ when I arrived.',
    'were sleeping',
    'is sleeping',
    'sleep',
    '主语 They 对应 were，表示当时正在睡觉。',
  ],
  [
    '被动语态',
    'Passive Voice',
    '主语承受动作时，用 be 加过去分词。根据时间和主语选择 be 的形式。',
    'The room is cleaned daily.',
    'The bridge ___ in 1990.',
    'was built',
    'builds',
    'is building',
    '桥是被建造的，过去的时间搭配 was built。',
  ],
  [
    '第一条件句',
    'First Conditional',
    '表示未来可能实现的条件时，if 从句用一般现在时，主句常用 will 加动词原形。',
    'If it rains, I will stay home.',
    'If he ___ early, we will leave together.',
    'arrives',
    'will arrive',
    'arrived',
    'if 引导的条件从句用一般现在时，he 搭配 arrives。',
  ],
  [
    '定语从句',
    'Relative Clauses',
    '修饰人的定语从句中，关系代词作主语时可用 who。',
    'I know a girl who sings well.',
    'The man ___ lives here is a doctor.',
    'who',
    'which',
    'where',
    '先行词为人，关系词作主语，用 who。',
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
  stopListening()
  dlg.classList.remove('admin-main', 'cinema')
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
  u = r.u
  bank = r.bank.concat(
    expansion,
    ((account && read(courseKey())) || []).map((x) => ({
      id: x.id,
      level: x.level,
      v: JSON.parse(x.body),
    })),
  )
  localStorage.islander = u.id
  all = [...bank, ...u.custom]
  let ids = (u.plan || []).filter((i) => get(i))
  if (u.date !== today() || !ids.length) {
    plan()
    await save()
  } else u.plan = ids
  go(0)
}
function plan() {
  let list = [...all]
  if (u.mode === '优先复习') list.sort((a, b) => Number(!!u.errors[b.id]) - Number(!!u.errors[a.id]))
  else if (u.mode === '随机推荐') list.sort(() => Math.random() - 0.5)
  else
    list.sort(
      (a, b) => (u.mode === '优先复习' ? 1 : -1) * (Number(!!u.done[b.id]) - Number(!!u.done[a.id])),
    )
  if (levels.includes(u.focusLevel))
    list.sort(
      (a, b) =>
        Number(b.level === u.focusLevel && !u.done[b.id]) -
        Number(a.level === u.focusLevel && !u.done[a.id]),
    )
  if (u.mode !== '随机推荐' || u.focusLevel)
    list.sort((a, b) => Number(!!overdue(b)) - Number(!!overdue(a)))
  u.plan = list.slice(0, u.count).map((x) => x.id)
  u.date = today()
}
function go(n) {
  closeBox()
  page = n
  document.body.dataset.age = u.age ?? 0
  window.scrollTo(0, 0)
  all = [...bank, ...u.custom]
  $('#bar').innerHTML =
    `<div class="logo">${compassLogo()}语法岛</div><nav>${nav.map((s, i) => btn(icon(['home', 'book', 'sword', 'chart', 'paw'][i]) + s, 'go(' + i + ')', i === n ? 'on' : '')).join('')}</nav><div class="flex">${btn(gold + u.coins, 'go(4)', 'coin')}${btn('<img class="avatar" src="seal.svg" alt="我的账号">' + icon('down'), 'profile()')}</div>`
  main.innerHTML = [home, library, arena, stats, shop, atlas][n]()
  if (n === 1) filterList()
}
function week() {
  let start = (new Date(today()).getUTCDay() + 6) % 7,
    streak = 0,
    i = u.days[today()] ? 0 : -1
  while (u.days[date(i--)]) streak++
  return `<section><div class="row"><h2>本周学习</h2>${btn('详情' + icon('next'), 'go(3)', 'link')}</div><div class="week">${[...'一二三四五六日'].map((s, k) => `<div class="day ${start === k ? 'today' : ''}">${s}<b>${u.days[date(k - start)] ? icon('check') : Number(date(k - start).slice(-2))}</b></div>`).join('')}</div><div class="metrics"><div><b>${streak} <small>天</small></b><small>连续学习</small></div><div><b>${done().length} <small>个</small></b><small>已学语法点</small></div><div><b>${u.right ? Math.round((u.right / u.attempts) * 100) : 0}%</b><small>正确率</small></div></div></section>`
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
function home() {
  return islandHome()
}
function row(x, i, actions) {
  return `<div class="task"><span class="icon c${i % 5}">${icon(['clock', 'play', 'history', 'plane', 'book'][i % 5])}</span><div class="grow"><h3>${esc(x.v[0])}</h3><small>${x.level} · ${esc(x.v[1])}</small></div>${actions}</div>`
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
    (minute >= 0 && !bridge.allowed() ? info('系统已关闭通知，请在系统设置中允许语法岛通知。') : '') +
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
    `<label>每天学习几个语法点<select id="count">${options([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], u.count)}</select></label><label>优先级别<select id="focusLevel"><option value="">不限级别</option>${options(levels, u.focusLevel)}</select></label><label>每日推送方式<select id="mode">${options(['顺序推荐', '随机推荐', '优先复习'], u.mode)}</select></label><label class="flex"><input type="checkbox" id="mute" ${u.mute ? 'checked' : ''}>关闭鼓励音效</label>${reminderControls()}<details><summary>手动选择今天的任务</summary>${all.map((x) => `<label class="flex"><input type="checkbox" value="${x.id}" ${u.plan.includes(x.id) ? 'checked' : ''}>${esc(x.v[0])}</label>`).join('')}</details>${btn('保存计划', 'setPlan()', 'primary')}`,
  )
}
async function setPlan() {
  let ids = [...dlg.querySelectorAll('details input:checked')].map((x) => +x.value)
  if ($('details').open && !ids.length) return notice('至少选一个语法点')
  const reminder = requestedAlert()
  if (Number.isNaN(reminder)) return notice('请选择提醒时间')
  if (reminder !== null && reminder !== window.IslandReminder.getMinute())
    window.IslandReminder.setMinute(reminder)
  u.count = +$('#count').value
  u.mode = $('#mode').value
  u.focusLevel = $('#focusLevel').value
  u.mute = $('#mute').checked
  plan()
  if ($('details').open) u.plan = ids
  await save()
  go(0)
}
function learn(id) {
  let { v } = get(id)
  box(
    v[0],
    `${guide(0)}<strong>01 学一学 · ${esc(v[1])}</strong>${[0, 100].includes(id) ? btn('先弄懂主语、主格和宾格', 'resumeIntro(' + id + ')', 'soft') : ''}<p>${esc(v[2])}</p>${btn('看不懂术语？查语法词典', 'glossary(' + id + ')', 'link')}<blockquote>${esc(example(id))}</blockquote>${id < 1000 ? '<audio controls preload="none" aria-label="例句朗读" src="a' + (u.age || 0) + '_' + id + '.m4a"></audio>' + btn('跟老米老师读这句', 'shadowLesson(' + id + ',true)', 'soft') : ''}${id < 1000 ? '<video controls playsinline preload="metadata" src="' + id + '.mp4"></video>' : ''}${btn('学会了，去练习' + icon('arrow'), 'quiz(' + id + ')', 'primary')}`,
  )
}
function quiz(id, pk = false) {
  let { v } = pk ? current.q : question(id),
    choices = [5, 6, 7].sort(() => Math.random() - 0.5)
  box(
    pk ? '对战 ' + current.name : '02 用一用',
    `<small>${pk ? '限时 30 秒，答得越快分数越高' : '选出正确答案'}</small><h2>${esc(v[4])}</h2>${choices.map((i) => btn(esc(v[i]), pk ? 'submitPK(' + i + ')' : 'answer(' + id + ',' + i + ')', 'option')).join('')}${pk ? '' : inlineTerms(v)}`,
  )
}
async function answer(id, i) {
  let x = question(id),
    ok = i === 5,
    earn = ok && !finished(x) ? 10 : 0
  if (!ok) u.errors[id] = today()
  else delete u.errors[id]
  u.attempts = (u.attempts || 0) + 1
  if (ok) {
    u.done[id] = today()
    u.days[today()] = true
    u.right = (u.right || 0) + 1
    u.coins += earn
    tone()
  }
  track(id, ok, 'lesson', x, i)
  schedule(id, ok, x.v[4] !== get(id).v[4])
  u.marks[id] = ok ? 2 : 1
  let next = page === 5 ? pending(Math.floor(id / 3))[0] : u.plan.map(get).find((y) => y && !finished(y))
  box(
    ok ? '答对了，真棒！' : '再试一次，你可以的！',
    `${ok ? '<div class="rewardArt">' + junyi() + '</div>' : guide(2)}<strong>${earn ? '获得 ' + earn + ' 积分' : '正确答案 · ' + esc(x.v[5])}</strong>${choiceHelp(x.v, i)}<blockquote>${esc(x.v[4].replace('___', x.v[5]))}</blockquote>${fullReason(x.v[8], choiceHelp(x.v, i))}${inlineTerms(x.v)}${btn(ok ? (next ? '下一关' : page === 5 ? '进入拼句关' : '完成学习') : '重新练习', ok ? (next ? 'learn(' + next.id + ')' : page === 5 ? 'chapter(' + Math.floor(id / 3) + ')' : 'go(page)') : 'quiz(' + id + ')', 'primary')}${btn('返回', 'go(page)')}`,
  )
  goBehind()
  await save()
}
function goBehind() {
  if (page === 5) main.innerHTML = atlas()
  if (page === 0) main.innerHTML = home()
  $('.coin').innerHTML = gold + u.coins
  if (page === 1) filterList()
}
function library() {
  return `<section><div class="row head"><h2>语法库</h2>${btn('＋ 自定义语法', 'edit()', 'soft')}</div><div class="flex wrap head">${btn('零基础入门', 'resumeIntro()', 'soft')}${btn('语法词典', 'glossary()', 'soft')}${btn('学习起点小测', 'placementIntro()', 'soft')}${btn('分级专项练习', 'examMenu()', 'soft')}</div><div class="flex wrap head"><input class="grow" placeholder="搜索语法、例句或题目" id="search" oninput="filterList()"><select id="grade" aria-label="筛选级别" onchange="filterList()"><option value="">所有级别</option>${options(levels)}</select><select id="order" onchange="filterList()">${options(['默认排序', '掌握程度', '自定义题库'])}</select></div><div id="results"></div></section>`
}
function filterList() {
  let list = all.filter((x) => x.v.join(' ').toLowerCase().includes($('#search').value.toLowerCase()))
  if ($('#grade').value) list = list.filter((x) => x.level === $('#grade').value)
  if ($('#order').selectedIndex === 1) list.sort((a, b) => (u.marks[a.id] || 0) - (u.marks[b.id] || 0))
  if ($('#order').selectedIndex === 2) list = list.filter((x) => u.custom.includes(x))
  $('#results').innerHTML =
    list
      .map((x, i) =>
        row(
          x,
          i,
          `<select onchange="u.marks[${x.id}]=this.selectedIndex;save();filterList()">${options(marks, marks[u.marks[x.id] || 0])}</select>` +
            (u.custom.includes(x) ? btn('编辑', 'edit(' + x.id + ')') : '') +
            btn('学习', 'learn(' + x.id + ')', 'soft'),
        ),
      )
      .join('') || '暂无匹配的语法点'
}
function edit(id, admin = false) {
  let x = (admin ? bank : u.custom).find((x) => x.id === id)
  box(
    '语法点与配套题目',
    `<form id="editor"><label>分级<select name="level">${options(levels, x?.level)}</select></label>${['中文名称', '英文名称', '知识讲解', '例句', '填空题（空位用 ___）', '正确答案', '干扰项一', '干扰项二', '答案解析'].map((l, i) => `<label>${l}<input required name="v" value="${esc(x?.v[i])}"></label>`).join('')}<button class="primary">保存</button></form>${x ? btn('删除此条', 'removeEntry(' + id + ',' + admin + ')', 'bad') : ''}`,
  )
  $('#editor').onsubmit = (e) => {
    e.preventDefault()
    let f = new FormData(e.target),
      v = f.getAll('v').map((s) => s.trim())
    if (v.includes('') || !v[4].includes('___') || new Set(v.slice(5, 8)).size !== 3)
      return notice('请填完整，保留 ___ 并确保选项不同')
    let list = admin ? bank : u.custom
    let item = { id: id ?? Date.now(), level: f.get('level'), v }
    if (x) Object.assign(x, item)
    else list.push(item)
    updateBank(admin)
  }
}
function removeEntry(id, a) {
  if (!confirm('确定删除该语法点和题目？')) return
  if (a) bank = bank.filter((x) => x.id !== id)
  else u.custom = u.custom.filter((x) => x.id !== id)
  updateBank(a)
}
async function updateBank(a) {
  all = [...bank, ...u.custom]
  u.plan = u.plan.filter((id) => get(id))
  if (!u.plan.length) plan()
  await save()
  go(1)
}
function stats() {
  return `${learningReport(u.history, '学习周报')}${inkPanel()}${mailboxPanel()}${filmSummary()}<div class="grid"><section>${btn('探险勋章 · ' + seals().length + ' / 4', 'collection()', 'soft')}<h2 class="head">分级进度</h2>${levels
    .map((l) => {
      let a = all.filter((x) => x.level === l),
        n = a.filter((x) => u.done[x.id]).length
      return `<div class="row head"><b>${l} · 已学 ${n} / ${a.length}</b><small>已掌握 ${a.filter((x) => u.marks[x.id] === 2).length} 个</small></div><div class="progress"><div style="width:${(100 * n) / (a.length || 1)}%"></div></div>`
    })
    .join(
      '',
    )}<h2>我的勋章</h2>${['初次通关', '完成五个语法点', '首次 PK 获胜'].map((s, i) => `<div class="task" style="opacity:${[done().length, done().length >= 5, u.wins][i] ? 1 : 0.45}"><span class="icon c2">${icon('star')}</span>${s} · ${[done().length, done().length >= 5, u.wins][i] ? '已解锁' : '未解锁'}</div>`).join('')}</section>${week()}</div>`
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
  return `${guide(3)}<section class="head row wrap">${btn('真人匹配', 'onlineGame()', 'primary')}${btn('匹配规则','seasonInfo()','link')}${btn('好友与赛季', account ? 'social()' : 'cloud()', 'soft')}</section><div class="grid">${battle()}<section><h2>Lv.${level()} · 已获胜 ${u.wins} 场</h2><p>离线模拟赛 · 每局 30 秒，答对得分，越快分越高。错题将由章意老师收录。</p></section></div>`
}
let current

function match() {
  closeBox()
  current = {
    q: bank[Math.floor(Math.random() * bank.length)],
    start: Date.now(),
    name: '小浪花（模拟）',
  }
  quiz(0, true)
  let t = 30,
    el = dlg.querySelector('small')
  function tick() {
    el.textContent = '还剩 ' + t + ' 秒 · 答对且比对手快即可获胜'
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
  if (score > other) {
    u.wins++
    tone()
  }
  if (i !== 5) {
    u.errors[current.q.id] = today()
    track(current.q.id, false, 'practicePK', current.q, i)
  }
  save()
  go(page)
  box(
    score > other ? '获胜啦！' : score === other ? '平局' : '再接再厉',
    `<h3>我 ${score} 分 · 模拟对手 ${other} 分</h3>${choiceHelp(v, i)}<blockquote>${esc(v[4].replace('___', v[5]))}</blockquote>${fullReason(v[8], choiceHelp(v, i))}${btn('再来一局', 'match()', 'primary')}`,
  )
}
function profile() {
  box(
    '学习档案 · ' + profiles[u.age || 0],
    `${btn('云端中心', 'cloud()', 'soft')}${btn('我的学习档案', 'studyPortfolio()', 'soft')}<label>昵称<input id="name" maxlength="10" value="${esc(u.name)}"></label>${btn('保存昵称', 'renameUser()', 'primary')}${btn('学习设置', 'settings()')}${btn('切换学习模式', 'choose()')}`,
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
const names = ['梦颖', '丹妮', '章意', '成斌'],
  courses = ['语法课', '听力屋', '错题本', '挑战赛']
const guide = (i) =>
  `<div class="flex mentor">${characterArt[i]}<b>${names[i]}老师 · ${courses[i]}</b></div>`
function teachers() {
  return (
    '<div class="teachers">' +
    names
      .map(
        (n, i) =>
          `<button onclick="mentor(${i})">${characterArt[i]}<b>${n}老师</b><small>${courses[i]}</small></button>`,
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
function listen() {
  let ids = bank
      .filter((x) => x.id < 1000)
      .map((x) => x.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3),
    key = ids[Math.floor(Math.random() * 3)]
  box(
    '听句子，选出你听到的内容',
    miGuide(true) +
      listeningPlayer(key) +
      ids.map((id) => btn(esc(example(id)), 'heard(' + id + ',' + key + ')', 'option')).join(''),
  )
}
function heard(id, k) {
  if (id !== k) return notice('注意动词，再听一次吧！')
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
      btn('跟老米老师读这句', 'shadowLesson(' + k + ')', 'soft') +
      btn('学习相关语法', 'learn(' + k + ')'),
  )
}
function choose() {
  islandWelcome()
}
function switchAge(i) {
  u.age = i
  save()
  go(0)
  notice('已切换到' + profiles[i])
}
window.islandBack = () => {
  if (dlg.open) {
    closeBox()
    return true
  }
  if (page) {
    go(0)
    return true
  }
  return false
}
function question(id) {
  let x = get(id)
  const variant = variants[id] || extraVariants[id - 100]
  return variant && (u.errors[id] || overdue(x)) && !u.review?.[id]?.lastVariant
    ? { ...x, v: [...x.v.slice(0, 4), ...variant] }
    : x
}

init().then(() => {
  if (u.age == null) choose()
  if (account) refreshCloud()
  if (location.hash === '#admin') {
    if (account) panel()
    else cloud()
  }
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && u && u.date !== today()) {
    plan()
    save()
    go(0)
  }
})
