const overdue = (x) => u.review?.[x.id]?.due <= today()
function schedule(id, ok, lastVariant = false) {
  u.review ??= {}
  const previous = u.review[id]
  if (ok && previous?.n > 0 && previous.due > today()) return
  let n = ok ? Math.min(4, (u.review[id]?.n || 0) + 1) : 0
  u.review[id] = { n, lastVariant, due: date([1, 1, 3, 7, 14][n]) }
}
function revision() {
  let due = all.filter(overdue).sort((a, b) => u.review[a.id].due.localeCompare(u.review[b.id].due))
  return due.length
    ? btn('到期复习 · ' + due.length + ' 课' + icon('arrow'), 'reviewQueue()', 'soft head')
    : ''
}
function reviewQueue() {
  const due = all.filter(overdue).sort((a, b) => u.review[a.id].due.localeCompare(u.review[b.id].due))
  if (!due.length) return go(0)
  round = {
    list: due.slice(0, 10).map((x) => question(x.id)),
    i: 0,
    right: 0,
    level: '到期复习',
    review: true,
  }
  examQuestion()
}
let round
function examMenu() {
  box(
    '分级专项练习',
    info('每轮抽取 4 道题。错题会加入复习计划，登录后成绩随账号同步。') +
      levels
        .map((l, i) =>
          btn(
            ['A1 · 基础语法', 'A2 · 校园英语', 'B1 · 综合应用', 'B2 · 进阶备考'][i],
            "startExam('" + l + "')",
            'option',
          ),
        )
        .join(''),
  )
}
function startExam(level) {
  round = {
    list: bank
      .filter((x) => x.level === level)
      .sort(() => Math.random() - 0.5)
      .slice(0, 4)
      .map((x) => question(x.id)),
    i: 0,
    right: 0,
    level,
  }
  examQuestion()
}
function examQuestion() {
  let r = round,
    v = r.list[r.i].v
  box(
    r.level + ' · 第 ' + (r.i + 1) + ' / ' + r.list.length + ' 题',
    '<h3>' +
      esc(v[4]) +
      '</h3>' +
      [5, 6, 7]
        .sort(() => Math.random() - 0.5)
        .map((i) => btn(esc(v[i]), 'examAnswer(' + i + ')', 'option'))
        .join(''),
  )
}
function examAnswer(i) {
  let r = round,
    x = r.list[r.i++],
    ok = i === 5
  if (ok) {
    r.right++
    delete u.errors[x.id]
    if (r.scores) r.scores[levels.indexOf(x.level)]++
  } else u.errors[x.id] = today()
  track(x.id, ok, r.review ? 'review' : 'exam', x, i)
  schedule(x.id, ok, x.v[4] !== get(x.id).v[4])
  let complete = r.i === r.list.length
  if (complete && r.scores) u.placement = { day: today(), scores: r.scores }
  else if (complete && !r.review) {
    u.exams ??= {}
    u.exams[r.level] = { right: r.right, day: today() }
  }
  save()
  box(
    ok ? '答对了' : '再看一下这条规则',
    info(x.v[4].replace('___', x.v[5])) +
      choiceHelp(x.v, i) +
      fullReason(x.v[8],choiceHelp(x.v,i)) +
      (complete
        ? '<h3>本轮答对 ' +
          r.right +
          ' / ' +
          r.list.length +
          '</h3>' +
          (r.scores
            ? placementSummary(u.placement) + btn('保留原计划', 'go(1)')
            : r.review
              ? btn(all.some(overdue) ? '继续复习' : '完成复习', 'reviewQueue()', 'primary')
              : btn('返回语法库', 'go(1)', 'primary'))
        : btn('下一题', 'examQuestion()', 'primary')),
  )
}
function placementIntro() {
  box(
    '学习起点小测',
    guide(0) +
      info(
        '共 12 题，每级 3 题。每级答对至少 2 题就建议继续进阶。结果仅用于安排本应用的语法练习，不能代替正式语言测评。',
      ) +
      (u.placement ? placementSummary(u.placement) : '') +
      btn('开始小测', 'startPlacement()', 'primary') +
      btn('返回语法库', 'go(1)'),
  )
}
function startPlacement() {
  const list = levels.flatMap((l) =>
    bank
      .filter((x) => x.id < 1000 && x.level === l)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3),
  )
  round = { list, i: 0, right: 0, level: '起点小测', scores: [0, 0, 0, 0] }
  examQuestion()
}
function recommendLevel(scores) {
  const first = scores.findIndex((n) => n < 2)
  return levels[first < 0 ? 3 : first]
}
function placementSummary(result) {
  return (
    '<section><small>' +
    esc(result.day) +
    ' · 最近小测</small><h3>建议从 ' +
    recommendLevel(result.scores) +
    ' 开始</h3>' +
    levels
      .map(
        (level, i) =>
          '<div class="row logline"><b>' + level + '</b><span>' + result.scores[i] + ' / 3</span></div>',
      )
      .join('') +
    info(
      '优先练习第一个答对不足 2 题的级别。全部通过时推荐 B2 巩固。应用后会重新安排今天的任务，到期复习仍优先。',
    ) +
    btn('采用推荐计划', 'applyPlacement()', 'primary') +
    '</section>'
  )
}
async function applyPlacement() {
  u.focusLevel = recommendLevel(u.placement.scores)
  plan()
  await save()
  go(0)
  notice('已优先安排 ' + u.focusLevel + ' 课程')
}

function mistakeBook(corrected = false) {
  const misses = new Map()
  for (const e of Object.values(u.history || {})) {
    if (e.correct) continue
    const list = misses.get(e.topic) || []
    list.push(e)
    misses.set(e.topic, list)
  }
  const pending = all.filter((x) => u.errors[x.id])
  const fixed = all.filter((x) => !u.errors[x.id] && misses.has(x.id))
  const cards = (corrected ? fixed : pending)
    .map((x) => {
      const records = (misses.get(x.id) || []).sort(
        (a, b) => b.day.localeCompare(a.day) || (b.at || 0) - (a.at || 0),
      )
      return { x, records, day: records[0]?.day || u.errors[x.id] }
    })
    .sort((a, b) => b.day.localeCompare(a.day) || b.records.length - a.records.length)
  box(
    '错题本',
    guide(2) +
      '<div class="row">' +
      btn('待订正 · ' + pending.length, 'mistakeBook(false)', corrected ? '' : 'primary') +
      btn('已订正 · ' + fixed.length, 'mistakeBook(true)', corrected ? 'primary' : '') +
      '</div>' +
      '<small>按语法点整理最近 600 条答题记录。答对同一知识点后移入已订正。</small>' +
      (cards
        .map(({ x, records, day }) => {
          const due = u.review?.[x.id]?.due
          return (
            '<section class="mistake"><h3>' +
            esc(x.v[0]) +
            '</h3><small>' +
            esc(day) +
            (records.length ? ' · 错过 ' + records.length + ' 次' : '') +
            (due ? '<br>复习日 ' + esc(due) : '') +
            '</small>' +
            (records.length
              ? records
                  .slice(0, 3)
                  .map((e, i) => mistakeDetail(x, e, i === 0))
                  .join('')
              : info('旧记录未保存所选答案。')) +
            (records.length > 3 ? '<small>仅展示最近三次错题</small>' : '') +
            btn(esc(x.v[0]) + ' · 重新挑战', 'quiz(' + x.id + ')', corrected ? '' : 'soft') +
            btn('回看讲解', 'learn(' + x.id + ')', 'link') +
            '</section>'
          )
        })
        .join('') || info(corrected ? '暂无已订正记录。' : '还没有待复习的错题。')) +
      btn('去语法库', 'go(1)', 'primary'),
  )
}
function mistakeDetail(x, e, latest) {
  const variant = variants[x.id] || extraVariants[x.id - 100]
  const v = e.variant && variant ? [...x.v.slice(0, 4), ...variant] : x.v
  const source =
    { lesson: '课程', review: '复习', exam: '测验', practicePK: '模拟赛' }[e.source] || '练习'
  const head =
    '<details' + (latest ? ' open' : '') + '><summary>' + esc(e.day) + ' · ' + source + '</summary>'
  if (e.edition !== 1 || ![0, 6, 7].includes(e.choice) || (e.variant && !variant))
    return head + info('这次练习未保存所选答案。') + '</details>'
  return (
    head +
    '<p>' +
    esc(v[4]) +
    '</p><div class="missed">' +
    (e.choice ? '当时选了 ' + esc(v[e.choice]) : '超时未答') +
    '</div>' +
    choiceHelp(v, e.choice) +
    '<blockquote>正确答案 · ' +
    esc(v[5]) +
    '</blockquote>' +fullReason(v[8],choiceHelp(v,e.choice))+'</details>'
  )
}
