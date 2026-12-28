// 掌握规则在 mastery.js，这里安排今天该考哪些、把答题结果记进去。
const keyOf = (x) => x.q || 'c0'
const statusOf = (id) => IslandMastery.status(u, id)
const statusName = (id) => IslandMastery.labels[statusOf(id)]
const canBuild = (id) => hasPractice(id) || canRecall(id)
// 今天要考某个知识点还差的步骤：没看过答案的题，必要时加一句拼句。今天考不成就是空的。
function reviewSteps(id) {
  const left = IslandMastery.rest(u, id, today(), id>=1000 && !!get(id)?.questions?.length)
  if (!left) return []
  const fresh = questionOrder(id).filter((x) => u.review?.[id]?.seen?.[keyOf(x)] !== today())
  if (fresh.length < left.questions) return []
  return [...fresh.slice(0, left.questions), ...(left.build && canBuild(id) ? [{ id, build: true }] : [])]
}
const dueDay = (id) => IslandMastery.due(u, id)
const overdue = (x) => {
  const day = dueDay(x.id)
  return !!day && day <= today() && reviewSteps(x.id).length > 0
}
const dueList = () => all.filter(overdue).sort((a, b) => dueDay(a.id).localeCompare(dueDay(b.id)))
const REVIEW_ROUND = 5
function reviewQueue() {
  const due = dueList()
  if (!due.length) return go(0)
  round = {
    list: due.slice(0, REVIEW_ROUND).flatMap((x) => reviewSteps(x.id)),
    i: 0,
    right: 0,
    level: '今天要复习',
    review: true,
  }
  examQuestion()
}
const shortDay = (day) => Number(day.slice(5, 7)) + ' 月 ' + Number(day.slice(8)) + ' 日'
// Describe the actual next action. A learner may be practicing after a miss,
// a hint, or an earlier pass, none of which guarantees another pass today.
function practiceLabel(id) {
  return hasPractice(id)?'换个句子练，再拼一句':'拼一句，巩固一下'
}
// 做完以后用一句话说清离「已掌握」还差什么。
function passNote(id) {
  const s = IslandMastery.fold(u, id),
    left = IslandMastery.rest(u, id, today(), id>=1000 && !!get(id)?.questions?.length),
    next = dueDay(id),
    when = next && next > today() ? shortDay(next) : ''
  if (!left)
    return u.review[id].days[today()].w
      ? '今天答错过，先把这句练熟。明天可以重新过关。'
      : '拼句用过提示或顺序不对，今天先练熟，明天再过关。'
  if (s.stage === IslandMastery.PASSES)
    return (
      (s.last === today() && !s.checks ? '三个不同的日子都过关了，已掌握。' : '已掌握。') +
      (when ? when + '会抽查一次。' : '')
    )
  if (s.last === today())
    return '今天过关了，这是第 ' + s.stage + ' 次，一共要 ' + IslandMastery.PASSES + ' 次。' + when + '再来。'
  if (s.stage && when) return '今天是加练，答对不多算一次。' + when + '再来考。'
  if (!reviewSteps(id).length) return '今天剩下的新题不够过关了，明天再来试试。'
  return (
    '今天还差' +
    [left.questions ? ' ' + left.questions + ' 道题' : '', left.build ? '拼一句话' : ''].filter(Boolean).join('和') +
    '，才算过关。'
  )
}
let round
function examMenu() {
  box(
    '分级专项练习',
    drillMenu() +
      info('每轮抽取 4 道题。做错的知识点会重新安排复习，登录后成绩随账号同步。') +
      levelsHere()
        .map((l, i) =>
          btn(
            nowLang() === 'es' ? l : ['A1 · 基础语法', 'A2 · 校园英语', 'B1 · 综合应用', 'B2 · 进阶备考'][i],
            "startExam('" + l + "')",
            'option',
          ),
        )
        .join(''),
  )
}
function startExam(level) {
  round = {
    list: shuffled(coursesHere().filter((x) => x.level === level))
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
    item = r.list[r.i]
  r.valid??=SetPractice.capture(r.list.map(x=>x.id))
  if(!r.valid())return SetPractice.stale()
  if (item.build) return roundBuild(r, item)
  keepRound(r)
  const v = item.v
  box(
    r.level + ' · 第 ' + (r.i + 1) + ' / ' + r.list.length + ' 题',
    '<h3>' +
      said(v[4]) +
      '</h3>' +
      shuffled([5, 6, 7])
        .map((i) => btn(esc(v[i]), 'examAnswer(' + i + ')', 'option'))
        .join(''),
  )
  SetPractice.watch([],r.valid)
}
function roundBuild(r, item) {
  buildStep(r.level + ' · 第 ' + (r.i + 1) + ' / ' + r.list.length + ' 题 · 拼一句', item.id, () => {
    r.i++
    if (u.review[item.id].days[today()].b === 1) r.right++
    markDay()
    save()
    box(
      '拼对了',
      '<blockquote>' + exampleLine(item.id) + '</blockquote>' + info(passNote(item.id)) + roundEnd(r),
    )
    SetPractice.watch([],r.valid)
  },r.valid)
}
function roundEnd(r) {
  if (r.i < r.list.length) return btn('下一题', 'examQuestion()', 'primary')
  return (
    '<h3>本轮答对 ' +
    r.right +
    ' / ' +
    r.list.length +
    '</h3>' +
    (r.missed?.length && !r.mix ? info('没过的：' + [...new Set(r.missed)].map((id) => get(id).v[0]).join('、') + '。明天会再考。') : '') +
    (r.mix
        ? btn('再练一组', 'mixMenu()', 'primary') + btn('返回', 'go(page)')
        : r.weak
          ? btn('查看错题本', 'mistakeBook()', 'primary')
          : r.review
            ? (dueList().length ? info('还有 ' + dueList().length + ' 个到期的。可以接着做，也可以明天再做。') : '') +
              btn(dueList().length ? '继续复习' : '完成复习', 'reviewQueue()', 'primary') +
              (dueList().length ? btn('先到这里', 'go(0)') : '')
            : btn('返回全部课程', 'go(1)', 'primary'))
  )
}
function examAnswer(i) {
  if(!round?.valid?.())return SetPractice.stale()
  let r = round,
    x = r.list[r.i++],
    ok = i === 5
  if (ok) {
    r.right++
    delete u.errors[x.id]
    markDay()
  } else u.errors[x.id] = today()
  track(x.id, ok, r.review || r.weak ? 'review' : 'exam', x, i, true)
  // 答错了，这个知识点今天就到这里，剩下的步骤明天再考。
  if (!ok && (r.review || r.weak)) r.list = r.list.filter((y, n) => n < r.i || y.id !== x.id)
  let complete = r.i === r.list.length
  if (!ok) (r.missed ??= []).push(x.id)
  if (complete && !r.review && !r.weak && !r.mix) {
    u.exams ??= {}
    u.exams[(nowLang() === 'es' ? 'es-' : '') + r.level] = { right: r.right, day: today() }
  }
  save()
  keepRound(r)
  const again = ok ? '' : mendButton(x.id, keyOf(x), [complete ? '看这一轮的结果' : '下一题', 'roundBack()'])
  box(
    ok ? '答对了' : '再看一下这条规则',
    (x.lab && !ok ? '<p class="mix-miss"><small>这两个没分清</small><b>' + esc(x.lab[0]) + '</b><b>' + esc(x.lab[i - 5]) + '</b></p>' : '') +
      (tongue(x.id) === 'es' ? '<div class="hint">' + solved(x.v) + '</div>' : info(filled(x.v))) +
      choiceHelp(x.v, i) +
      fullReason(x.v[8],choiceHelp(x.v,i)) +
      (ok ? '' : mendNote(x.id, keyOf(x))) +
      (x.lab && !ok ? btn('回看讲解：' + esc(get(x.id).v[0]), 'drillLearn(' + x.id + ',\'' + (r.i < r.list.length ? '下一题' : '看这一组的结果') + '\',drillBack)', 'soft') : '') +
      (!r.list.slice(r.i).some((y) => y.id === x.id) ? info(passNote(x.id)) : '') +
      again +
      second(roundEnd(r), again),
  )
  SetPractice.watch([],r.valid)
}
function placementIntro() { return StartView.intro() }
function startPlacement() { return StartView.begin() }

function mistakeBook(corrected = false) {
  const misses = new Map()
  for (const e of Object.values(u.history || {})) {
    // 班级作业在作业记录里订正，不进错题本。
    if (e.correct || e.source === 'homework') continue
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
      '<small>按语法点整理最近 600 条答题记录。多题扩展课和自建课要逐题订正。订正不等于掌握。</small>' +
      weakButton() +
      (cards
        .map(({ x, records, day }, n) => {
          const due = dueDay(x.id)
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
                  .map((e, i) => mistakeDetail(x, e, i === 0 && n < 3))
                  .join('')
              : info('旧记录未保存所选答案。')) +
            (records.length > 3 ? '<small>仅展示最近三次错题</small>' : '') +
            btn(esc(x.v[0]) + ' · 重新挑战', 'quiz(' + x.id + ')', corrected ? '' : 'soft') +
            btn('回看讲解', 'learn(' + x.id + ')', 'link') +
            '</section>'
          )
        })
        .join('') || info(corrected ? '暂无已订正记录。' : '还没有待复习的错题。')) +
      btn('去全部课程', 'go(1)', 'primary'),
  )
  SetPractice.watch(cards.map(({x})=>x.id))
}
function mistakeDetail(x, e, latest) {
  const variant = variants[x.id] || extraVariants[x.id - 100]
  const stored = e.qid && questionByKey(x.id, e.qid)
  const v = stored ? stored.v : e.variant && variant ? [...x.v.slice(0, 4), ...variant] : x.v
  const source =
    { video: '视频练习', lesson: '课程', review: '复习', exam: '测验', practicePK: '模拟赛' }[e.source] || '练习'
  const head =
    '<details' + (latest ? ' open' : '') + '><summary>' + esc(e.day) + ' · ' + source + '</summary>'
  const typed = typedMistake(x.id, e)
  if (typed) return head + typed + '</details>'
  if (x.id>=1000 && e.qid && !stored) return head+info('这道题已更新或移除，保留当天的练习记录。')+'</details>'
  if (e.edition !== 1 || ![0, 6, 7].includes(e.choice) || (e.qid ? !stored : e.variant && !variant))
    return head + info('这次练习未保存所选答案。') + '</details>'
  return (
    head +
    '<p>' +
    said(v[4]) +
    '</p><div class="missed">' +
    (e.choice ? '当时选了 ' + esc(v[e.choice]) : '超时未答') +
    '</div>' +
    choiceHelp(v, e.choice) +
    '<blockquote>正确答案 · ' +
    esc(v[5]) +
    '</blockquote>' +FilmPlayer.reply(stored)+fullReason(v[8],choiceHelp(v,e.choice))+
    (x.id>=1000 && stored ? btn('重做这道题', "SetPractice.start("+x.id+",'"+stored.q+"')",'soft') : '') + '</details>'
  )
}
