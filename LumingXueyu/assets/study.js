// 第 4 轮学习功能：入学小测入口、每周目标、薄弱点专练、班级薄弱点作业、打印练习卷、进步榜、造句批改。
function streakDays() {
  let n = 0
  for (let i = u.days[today()] ? 0 : -1; u.days[date(i)]; i--) n++
  return n
}
function weekDone() {
  const start = (new Date(today()).getUTCDay() + 6) % 7
  return Array.from({ length: start + 1 }, (_, i) => date(-i)).filter((d) => u.days[d]).length
}
function goalRow() {
  const goal = u.goal || 0,
    did = weekDone()
  return (
    '<div class="row goal"><label>每周目标 <select onchange="setGoal(+this.value)" aria-label="每周练习天数目标">' +
    (goal ? '' : '<option value="0" selected>未设置</option>') +
    [2, 3, 4, 5, 6, 7]
      .map((n) => '<option value="' + n + '"' + (n === goal ? ' selected' : '') + '>' + n + ' 天</option>')
      .join('') +
    '</select></label><small>' +
    (goal
      ? did >= goal
        ? '本周目标已完成'
        : '本周 ' + did + ' / ' + goal + ' 天'
      : '本周已练 ' + did + ' 天') +
    '</small></div>'
  )
}
function setGoal(n) {
  if (!n) return
  u.goal = n
  save()
  go(page)
}
const habitLine = (h) =>
  h
    ? info(
        '连续学习 ' +
          h.streak +
          ' 天 · 本周学习 ' +
          h.thisWeek +
          ' 天' +
          (h.goal ? '，目标 ' + h.goal + ' 天' + (h.thisWeek >= h.goal ? '（已完成）' : '') : '，还没设目标'),
      )
    : ''

// 薄弱点 = 要复习的，加上做错过还没掌握的。进度和「已掌握」是同一本账。
function weakState() {
  const open = all
    .filter((x) => IslandMastery.weak(u, x.id))
    .map(({ id }) => ({
      id,
      stage: IslandMastery.fold(u, id).stage,
      due: dueDay(id) || today(),
      ready: overdue(get(id)),
    }))
    .sort((a, b) => a.due.localeCompare(b.due) || a.id - b.id)
  return { open, due: open.filter((x) => x.ready), mastered: all.filter((x) => statusOf(x.id) === 2).length }
}
function weakButton() {
  const { open, due } = weakState()
  return open.length
    ? btn('薄弱点专练 · ' + (due.length ? '今天 ' + due.length + ' 个' : '今天没有到期的'), 'weakPanel()', due.length ? 'primary weak-first' : 'soft weak-first')
    : ''
}
function weakPanel() {
  const { open, due, mastered } = weakState()
  box(
    '薄弱点专练',
    '<small>这里是要复习的，和做错过还没掌握的知识点。在三个不同的日子都过关就算已掌握，会从这里移出；中途答错从头开始。</small>' +
      (open
        .map(
          (x) =>
            '<div class="row logline"><b>' +
            esc(get(x.id).v[0]) +
            '</b><span>' +
            statusName(x.id) +
            ' · 过关 ' +
            x.stage +
            ' / ' +
            IslandMastery.PASSES +
            ' · ' +
            (x.ready ? '今天考' : x.due > today() ? shortDay(x.due) + '再考' : '明天再考') +
            '</span></div>',
        )
        .join('') ||
        info(mastered ? '现在没有薄弱点。' : '还没有做错的题。先去做几道练习，这里会自动整理。')) +
      (mastered ? '<small>已掌握 ' + mastered + ' 个知识点</small>' : '') +
      (due.length
        ? btn('开始今天的 ' + Math.min(3, due.length) + ' 个', 'startWeak()', 'primary')
        : open.length
          ? btn('提前练一练（答对不多算，答错重来）', 'startWeak(true)', 'soft')
          : btn('去全部课程', 'go(1)', 'primary')),
  )
}
function startWeak(early) {
  const { open, due } = weakState()
  const list = early
    ? open.slice(0, 3).flatMap(({ id }) => questionOrder(id).slice(0, 2))
    : due.slice(0, 3).flatMap(({ id }) => reviewSteps(id))
  if (!list.length) return weakPanel()
  round = { list, i: 0, right: 0, level: '薄弱点专练', weak: true }
  examQuestion()
}
function placementPoints(result) {
  if (!result.items) return ''
  const prior = new Map(result.history?.at(-1)?.items?.map(([id, ok]) => [id, ok]) || [])
  const line = ([id, ok]) => {
    const was = prior.get(id)
    return (
      '<li><b>' +
      esc(get(id)?.v[0] || '其他课程') +
      '</b><span>' +
      (ok ? '答对' : '答错') +
      (was === undefined ? '' : was === ok ? '' : ok ? ' · 比上次进步' : ' · 比上次退步') +
      '</span></li>'
    )
  }
  const total = (list) => list.filter((x) => x[1]).length
  return (
    '<h3>各语法点</h3><ul class="learned">' +
    result.items.map(line).join('') +
    '</ul>' +
    (result.history?.length
      ? '<small>历次答对题数：' +
        result.history
          .concat(result)
          .map((r) => r.day.slice(5) + ' ' + (r.items ? total(r.items) : r.scores.reduce((a, b) => a + b)) + '/12')
          .join(' → ') +
        '</small>'
      : '') +
    '<small>每个知识点只有 1 题，结果仅供安排练习。</small>'
  )
}
// 当天第一次答对时记为练习日，并在达成目标时告诉学习者。
function markDay(kind='grammar',day=today()) {
  if(!IslandTrail.includes(u.trail,day,kind))u.trail=IslandTrail.add(u.trail,day,kind)
  if (u.days[day]) return
  u.days[day] = true
  if (day!==today()) return
  const streak = streakDays(),
    message =
      u.goal && weekDone() === u.goal
        ? '本周目标完成，已练 ' + u.goal + ' 天！'
        : [3, 7, 14, 30, 100].includes(streak)
          ? '连续学习 ' + streak + ' 天！'
          : ''
  if (message) {
    const owner=storageKey(),session=sessionKey
    setTimeout(()=>{
      if(session===sessionKey&&owner===storageKey()&&sessionCurrent()&&u.days[day]&&today()===day)notice(message)
    },900)
  }
}
// 作业结果进自己的周报。第一次作答和自己练习一样算进掌握；订正只记下看过这道题的答案。
function recordHomework(result, first) {
  if (result.topic === undefined) return
  const { topic, question: text } = result,
    ok = !!result.correct,
    key =
      result.key ||
      [0, 1, 2].flatMap((age) => questionPool(topic, age)).find((x) => x.v[4] === text)?.q
  const id = track(topic, ok, 'homework')
  if (!ok && key) keepMiss(id, key)
  if (key && first) IslandMastery.answer(u, topic, key, ok, result.day || today(),result.multi===true)
  else if (key) IslandMastery.see(u, topic, key, result.day || today())
  if (ok) markDay('grammar',result.day||today())
  save()
}
const habitTrend = (h) =>
  h?.weeks
    ? '<h3>近四周学习天数</h3><div class="trend" aria-label="近四周练习天数">' +
      h.weeks
        .map(
          (w, i) =>
            '<div><b>' +
            w.days +
            ' 天</b><i style="height:' +
            (4 + w.days * 8) +
            'px" class="' +
            (h.goal && w.days >= h.goal ? 'met' : '') +
            '"></i><small>' +
            (i === 3 ? '本周' : w.since.slice(5) + ' 起') +
            '</small></div>',
        )
        .join('') +
      '</div>' +
      (h.goal ? '<small>深色表示那一周达到了现在设的目标。班级作业答对也算。</small>' : '')
    : ''

const printable = (id) => id>=1000 ? bank.some(x=>x.id===id && suits(x)) : !!questionBank[id]
// 全班现在卡在哪：每个知识点只看学生最近一次作业的第一次作答，已掌握的不算。
// 只用班级页已有的数据，旧服务端也能用。
// 英语和西语有同名的课（指示词、现在完成时），重名时看题目是哪一课的。
function workTopic(w) {
  if(Number.isInteger(w.topic)&&get(w.topic))return w.topic
  const same = [...bank, ...spanish.lessons].filter((x) => x.id < 1000 && x.v[0] === w.point)
  return (same.length > 1 && same.find((x) => answerOf(x.id, w.question) !== undefined) || same[0])?.id
}
function classStuck(students) {
  const points = new Map()
  for (const s of students) {
    const latest = new Map()
    for (const w of s.work) {
      if (w.correct === null || w.available===0) continue
      const id = workTopic(w)
      if (id === undefined) continue
      const x = latest.get(id)
      if (!x || w.batch > x.batch) latest.set(id, { batch: w.batch, list: [w] })
      else if (w.batch === x.batch) x.list.push(w)
    }
    for (const [id, { list }] of latest) {
      const p = points.get(id) || { id, name: get(id).v[0], answered: 0, who: [], picks: new Map() }
      points.set(id, p)
      p.answered++
      if (list.every((w) => w.correct) || s.states?.[id] === 2) continue
      p.who.push(s.name)
      for (const w of list) {
        if (!w.picked) continue
        const key = w.question + '|' + w.picked,
          pick = p.picks.get(key) || { question: w.question, picked: w.picked, count: 0 }
        pick.count++
        p.picks.set(key, pick)
      }
    }
  }
  return [...points.values()]
    .filter((p) => p.who.length)
    .sort((a, b) => b.who.length / b.answered - a.who.length / a.answered || b.who.length - a.who.length || a.id - b.id)
    .map(({ picks, ...p }) => ({ ...p, top: [...picks.values()].sort((a, b) => b.count - a.count)[0] }))
}
const answerOf = (id, question) => [0, 1, 2].flatMap((age) => questionPool(id, age)).find((x) => x.v[4] === question)?.v[5]
function stuckCard(p, full = false) {
  const many = p.who.length * 2 >= p.answered,
    right = p.top && answerOf(p.id, p.top.question)
  return (
    '<section class="mistake stuck"><div class="row"><h3>' +
    esc(p.name) +
    '</h3><b>' +
    p.who.length +
    ' / ' +
    p.answered +
    ' 人错</b></div>' +
    (p.top
      ? '<p lang="' + tongue(p.id) + '">' + said(p.top.question) + '</p><small>' + p.top.count + ' 人选了 ' + esc(p.top.picked) + (right ? '，应选 ' + esc(right) : '') + '</small>'
      : '') +
    (full
      ? (right ? explainChoice(p.top.question, right, p.top.picked) : '') +
        '<p><b>建议：</b>' +
        (many
          ? '错的人多，先在课上讲一遍，再布置 2 题。可以这样讲：' + esc(lessonNotes[p.id]?.rule || get(p.id).v[2])
          : '只有少数人错，不用全班讲，让这几个人再练就行。') +
        '</p><details class="term"><summary>错的同学 · ' +
        p.who.length +
        ' 人</summary><p>' +
        p.who.map(esc).join('、') +
        '</p></details>'
      : '') +
    '</section>'
  )
}
// 班级页最上面：交了多少、卡在哪、下一步。
function classFocus(students, gid) {
  const works = students.flatMap((s) => s.work)
  if (!works.length) return ''
  const batch = Math.max(...works.map((w) => w.batch)),
    given = students.filter((s) => s.work.some((w) => w.batch === batch && (w.available!==0||w.correct!==null))),
    waiting = given.filter((s) => s.work.some((w) => w.batch === batch && w.correct === null && w.available!==0)),
    stuck = classStuck(students)
  return (
    '<section class="class-focus"><h3>现在的情况</h3><p>最近一次作业「' +
    esc(works.find((w) => w.batch === batch).label) +
    '」：' +
    (!given.length?'当前路线下没有待交题。':waiting.length
      ? given.length - waiting.length + ' / ' + given.length + ' 人交齐了，还差 ' + waiting.slice(0, 5).map((s) => esc(s.name)).join('、') + (waiting.length > 5 ? ' 等 ' + waiting.length + ' 人' : '') + '。'
      : given.length + ' 人都交齐了。') +
    '</p>' +
    (stuck.length
      ? '<h3>最卡的知识点</h3>' + stuck.slice(0, 2).map((p) => stuckCard(p)).join('')
      : works.some((w) => w.correct !== null)
        ? '<p>最近的作业没有卡住的知识点，可以布置新内容。</p>'
        : '') +
    (works.some((w) => w.correct !== null) ? btn('按全班薄弱点出作业', 'classWeakView(' + gid + ')', stuck.length ? 'primary' : 'soft') : '') +
    '</section>'
  )
}
async function classWeakView(gid) {
  const r = await readRoster(gid),
    stuck = classStuck(r.students).slice(0, 5),
    ids = stuck.map((p) => p.id)
  box(
    '全班薄弱点',
    (stuck.length
      ? '<small>看每个学生最近一次作业的第一次作答。已掌握的不算。</small>' +
        stuck.map((p) => stuckCard(p, true)).join('') +
        btn('按这些知识点布置作业（每项 2 题）', 'assignWeak(' + gid + ',[' + ids + '],\'' + r.today + '\',this)', 'primary') +
        '<small>会尽量换成大家没见过的题。</small>' +
        btn('给未交或未通过的学生再练', 'classProgressView(' + gid + ')', 'soft') +
        btn('打印练习卷', 'printSetup([' + ids + '],\'全班薄弱点练习\')', 'soft')
      : info(r.students.some((s) => s.work.some((w) => w.correct !== null)) ? '最近的作业没有卡住的知识点。' : '还没有人交作业，交了以后这里会列出卡住的知识点。')) + btn('返回班级', 'roster(' + gid + ')'),
  )
}
async function classProgressView(gid) {
  const r = await call('classProgress', { gid })
  const pct = (x) => (x.total ? Math.round((x.right / x.total) * 100) + '%' : '—')
  box(
    '作业对错变化',
    '<small>“布置前”是同一知识点在更早几次作业里的首次正确率；订正后包含首次答对和订正成功。未交和未通过都会收到再练。订正不算掌握。</small>' +
      (r.batches
        .map(
          (b) =>
            '<section class="work-batch"><h3>' +
            esc(b.label) +
            '</h3>' +
            b.points
              .map(
                (p) =>
                  '<div class="logline"><b>' +
                  esc(p.point) +
                  '</b><br><small>布置前 ' +
                  pct(p.before) +
                  ' → 本次首答 ' +
                  pct(p.first) +
                  ' → 订正后 ' +
                  pct(p.after) +
                  (p.waiting ? ' · ' + p.waiting + ' 人未交或未通过' : p.paused ? '' : ' · 全部做对') +
                  (p.paused?' · 路线暂停 '+p.paused+' 人':'') +
                  '</small></div>',
              )
              .join('') +
            (b.redone
              ? '<small>已布置过再练</small>'
              : b.students
                ? btn('给未交或未通过的 ' + b.students + ' 人再练', 'redoWork(' + gid + ',' + b.batch + ',this)', 'soft')
                : '') +
            '</section>',
        )
        .join('') || info('还没有发布过作业。')) +
      btn('返回班级', 'roster(' + gid + ')'),
  )
}
async function redoWork(gid, batch, button) {
  button.disabled = true
  try {
    const r = await call('redo', { gid, batch })
    await classProgressView(gid)
    notice('已发给 ' + r.students + ' 人，每人只收到自己未交或未通过的知识点')
  } catch (e) {
    button.disabled = false
    notice(e.message)
  }
}
async function assignWeak(gid, topics, day, button) {
  button.disabled=true
  try {await classworkDesk(gid,{topics,perTopic:2,label:'薄弱点练习 '+day.slice(5)})}
  finally {button.disabled=false}
}
// 打印前选知识点、每点题数和难度。
function printSetup(ids, title) {
  const chosen = new Set(ids)
  const minAge=Math.max(0,...ids.map(id=>get(id)?.minAge||0))
  box(
    '练习卷设置',
    '<label>标题<input id="sheet-title" maxlength="40" value="' +
      esc(title).replace(/"/g, '&quot;') +
      '"></label><details' +
      (chosen.size ? '' : ' open') +
      '><summary>知识点（已选 <span id="sheet-count">' +
      chosen.size +
      '</span> 个，最多 10 个）</summary><div class="topic-list">' +
      [...bank, ...spanish.lessons]
        .filter((x) => printable(x.id) && (chosen.has(x.id) || langOf(x) === nowLang()))
        .sort((a, b) => chosen.has(b.id) - chosen.has(a.id))
        .map(
          (x) =>
            '<label class="flex"><input type="checkbox" class="sheet-topic" value="' +
            x.id +
            '"' +
            (chosen.has(x.id) ? ' checked' : '') +
            ' onchange="$(\'#sheet-count\').textContent=dlg.querySelectorAll(\'.sheet-topic:checked\').length">' +
            x.level +
            ' · ' +
            esc(x.v[0]) +
            '</label>',
        )
        .join('') +
      '</div></details><label>每个知识点题数<select id="sheet-per"><option value="1">1 题</option><option value="2">2 题</option><option value="4" selected>4 题</option></select></label>' +
      '<label>难度<select id="sheet-age">' +
      ['儿童', '青少年', '成人']
        .map((n, i) => '<option value="' + i + '"' + (i === Math.max(minAge,u.age||0) ? ' selected' : '') + '>' + n + '</option>')
        .join('') +
      '</select></label>' +
      btn('生成练习卷', 'makeSheet()', 'primary'),
  )
}
function makeSheet() {
  const ids = [...dlg.querySelectorAll('.sheet-topic:checked')].map((x) => Number(x.value))
  if (!ids.length || ids.length > 10) return notice('请勾选 1 至 10 个知识点')
  if(ids.some(id=>id>=1000 && (get(id)?.minAge||0)>+$('#sheet-age').value))
    return notice('难度低于扩展课的适用学习阶段，请调整难度或重新选课。')
  printSheet(ids, $('#sheet-title').value.trim() || '语法练习', +$('#sheet-age').value, +$('#sheet-per').value)
}

function closeSheet() {
  document.querySelector('#printsheet')?.remove()
  document.body.classList.remove('printing')
}
// 均匀打乱，避免正确项集中在同一个字母。
function shuffled(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
// 练习卷：题目页不含答案，答案页另起一页。
function printSheet(ids, title, age = u.age || 0, per = 4) {
  closeBox()
  closeSheet()
  const questions = ids.filter(printable).flatMap((id) => {
    const seen = new Set()
    return questionPool(id, age)
      .filter((x) => !seen.has(x.v[4]) && seen.add(x.v[4]))
      .slice(0, per)
      .map((x) => ({ point: x.v[0], v: x.v, order: shuffled([5, 6, 7]) }))
  })
  if (!questions.length) return notice('这些知识点没有可打印的题目')
  const sheet = document.createElement('div')
  sheet.id = 'printsheet'
  const app = !!window.IslandPortfolio
  sheet.innerHTML =
    '<div class="sheet-tools">' +
    (app
      ? '<p>安卓应用里不能直接打印，请在电脑浏览器打开网页版后打印。</p>'
      : btn('打印 / 存为 PDF', 'window.print()', 'primary')) +
    btn('改设置', 'closeSheet();printSetup([' + ids + '],' + JSON.stringify(title).replace(/"/g, '&quot;').replace(/</g, '') + ')', 'soft') +
    btn('关闭', 'closeSheet()') +
    '</div><section class="sheet"><h1>' +
    esc(title) +
    '</h1><p>姓名：____________　日期：____________　得分：______ / ' +
    questions.length +
    '</p><ol>' +
    questions
      .map(
        (q) =>
          '<li><p>' +
          said(q.v[4]) +
          '</p><p class="choices">' +
          q.order.map((i, n) => '<span>' + 'ABC'[n] + '. ' + esc(q.v[i]) + '</span>').join('') +
          '</p></li>',
      )
      .join('') +
    '</ol></section><section class="sheet answers"><h1>答案与解析 · ' +
    esc(title) +
    '</h1><ol>' +
    questions
      .map(
        (q) =>
          '<li><b>' +
          'ABC'[q.order.indexOf(5)] +
          '. ' +
          esc(q.v[5]) +
          '</b>（' +
          esc(q.point) +
          '）<br>' +
          esc(q.v[8]) +
          '</li>',
      )
      .join('') +
    '</ol></section>'
  document.body.appendChild(sheet)
  document.body.classList.add('printing')
  window.scrollTo(0, 0)
}

async function classBoardView(gid, back = 0) {
  const r = await call('classBoard', gid ? { gid, back } : { back })
  const go = (n) => 'classBoardView(' + (gid || 0) + ',' + n + ')'
  box(
    back ? '往周进步榜' : '本周进步榜',
    '<div class="row">' +
      (back < 8 ? btn('‹ 更早一周', go(back + 1), 'link') : '<span></span>') +
      (back ? btn('更近一周 ›', go(back - 1), 'link') : '<span></span>') +
      '</div><small>比较该周（' +
      esc(r.since) +
      ' 起）和前一周的作业首次正确率，两周各做过至少 2 题才参与，只列出有进步的同学。按现有作业记录计算，撤回的作业不计。</small>' +
      (r.classes
        .map(
          (c) =>
            '<h3>' +
            esc(c.label) +
            '</h3>' +
            (c.rows
              .map(
                (x) =>
                  '<div class="row logline' +
                  (x.mine ? ' mine' : '') +
                  '"><b>' +
                  x.rank +
                  '. ' +
                  esc(x.name) +
                  '</b><span>' +
                  x.before +
                  '% → ' +
                  x.now +
                  '%（+' +
                  x.gain +
                  '）</span></div>',
              )
              .join('') || info('这一周还没有可上榜的进步。')) +
            (!back && c.need && (c.need.now < 2 || c.need.before < 2)
              ? info('你上周交了 ' + c.need.before + ' 题，本周交了 ' + c.need.now + ' 题。')
              : ''),
        )
        .join('') || info('加入班级后才有进步榜。')) +
      btn('返回', gid ? 'roster(' + gid + ')' : 'closeBox()'),
  )
}

// 只有服务端配好了模型并且规则允许时才出现入口。
async function offerSentence(id) {
  if (!account || account.role !== 'student' || id >= 1000) return
  const spot = document.querySelector('#sentence-offer')
  try {
    const r = await call('aiPermissions')
    if (r.sentence && spot?.isConnected) spot.innerHTML = btn('用这个语法造句，请章意老师批改', 'sentenceForm(' + id + ')', 'soft')
  } catch {}
}
async function sentenceForm(id) {
  const owner=tutorOwner(),head=dlg.firstElementChild
  const grant=account.minor ? await call('aiPermissions') : null
  if(!owner()||head!==dlg.firstElementChild)return
  if(grant?.tutor?.quiet)return QuietHours.breakNotice(grant.tutor)
  if (grant && !grant.tasks.includes('essay'))
    return box(
      '需要家长开启',
      info('造句批改要把你写的句子发给外部模型服务，需所有绑定家长开启“作文批改”。') +
        btn('家庭与学校', 'relations()', 'soft') +
        btn('返回课程', 'learn(' + id + ')'),
    )
  box(
    '造句批改',
    guide(2) +
      '<p>用“' +
      esc(get(id).v[0]) +
      '”写一句' + (tongue(id) === 'es' ? '西班牙文' : '英文') + '。</p><textarea id="sentence" lang="' + tongue(id) + '" rows="3" maxlength="300" aria-label="你写的句子"></textarea>' +
      '<small>提交后这句话会发给管理员配置的模型服务。不要写姓名、学校、住址或联系方式。每天有次数上限。AI 的意见可能有错。</small>' +
      btn('提交批改', 'sendSentence(' + id + ',this)', 'primary') +
      '<div id="response" role="status" style="white-space:pre-wrap"></div>' +
      btn('返回课程', 'learn(' + id + ')'),
  )
}
async function sendSentence(id, button) {
  const text = $('#sentence').value.trim(),
    out = $('#response')
  const es = tongue(id) === 'es'
  if (!(es ? /\p{L}+\s+\p{L}+/u : /[A-Za-z]+\s+[A-Za-z]+/).test(text)) return (out.textContent = '请写一个完整的' + (es ? '西班牙文' : '英文') + '句子。')
  button.disabled = true
  out.textContent = '正在请章意老师看…'
  try {
    out.textContent = (await call('ai', { task: 'essay', topic: id, text, key: keygen() })).text
  } catch (e) {
    out.textContent = e.message
  }
  if (button.isConnected) button.disabled = false
}

// 老师和家长第一次进来、还没有数据时，说清下一步。
const startGuide = (title, steps, note) =>
  '<section class="start-guide"><h3>' +
  title +
  '</h3><ol>' +
  steps.map((x) => '<li>' + x + '</li>').join('') +
  '</ol>' +
  (note ? '<small>' + note + '</small>' : '') +
  '</section>'
function relationsGuide(role, r) {
  if (role === 'parent' && !r.children.length)
    return startGuide(
      '绑定孩子，三步',
      [
        '孩子登录自己的账号，打开“家庭与学校”，点“邀请家长”得到邀请码。',
        '把邀请码填到下面，点“绑定孩子”。邀请码 10 分钟内有效。',
        '请孩子在“家庭与学校”里点“刷新绑定申请”并同意。之后回到这里就能看周报。',
      ],
      '孩子同意之前，这里不会显示任何内容。',
    )
  if (role === 'teacher' && !r.groups.length)
    return startGuide(
      '还没有班级',
      [
        '班级由学校管理员创建。请把你的账号编号 ' + account.id + ' 告诉学校管理员。',
        '管理员把你设为任课教师后，重新打开本页，点班级名称进入。',
      ],
    )
  return ''
}
function classGuide(students) {
  if (!students.length)
    return startGuide('先让学生进班', [
      '学生登录自己的账号，打开“家庭与学校”，点“生成入班码”。',
      '把入班码填到下面，点“学生入班”。',
      '学生同意后出现在本页，这时就可以发布作业。学生只能看到入班后发布的作业。',
    ])
  if (students.every((s) => !s.work.length))
    return startGuide(
      '发布第一次作业',
      [
        '点“布置作业”，填写名称，选择 1 至 10 个知识点。',
        '选全班或指定学生。预览接收题数后发布，学生在首页作答。',
        '有人交卷后，可以看全班薄弱点、对错变化和进步榜。',
      ],
      '也可以先打印所选知识点的练习卷。',
    )
  return ''
}
