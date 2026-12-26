// counts：这次作答算不算进掌握。对战、起点小测只记下「看过这道题的答案」。
function track(topic, correct, source, item, choice, counts = ['lesson', 'review', 'exam'].includes(source)) {
  u.history ??= {}
  // m 表示这条已由掌握规则处理过，和旧版应用写的记录区分开。
  const event = { day: today(), topic, correct, source, at: Date.now(), m: 1 }
  if (!correct && item && [...bank, ...spanish.lessons].some((x) => x.id === topic && topic < 1000)) {
    event.choice = choice
    event.variant = item.v[4] !== get(topic).v[4]
    event.edition = 1
    if (item.q) event.qid = item.q
  }
  if (topic>=1000 && /^q[0-9a-f]{16}$/.test(item?.q) && (correct || [6,7].includes(choice))) {
    event.qid=item.q
    if(!correct)Object.assign(event,{choice,edition:1,variant:item.v[4]!==get(topic)?.v[4]})
  }
  const id = keygen()
  u.history[id] = event
  if (item && counts) {
    IslandMastery.answer(u, topic, keyOf(item), correct, today(), topic>=1000 && !!item.questions?.length)
    if (correct && !canBuild(topic)) IslandMastery.build(u, topic, true, today())
  } else if (item) IslandMastery.see(u, topic, keyOf(item), today())
  const ids = Object.keys(u.history)
  for (const key of ids.slice(0, Math.max(0, ids.length - 600))) delete u.history[key]
  if(topic>=1000 && event.qid)SetPractice.checkErrors(topic)
  return id
}
function learningReport(history, title, isFamily = false, stateName = statusName, activity = null) {
  let days = Array.from({ length: 7 }, (_, i) => date(i - 6))
  let answers = Object.values(history || {}).filter(
    (x) => x.source !== 'practicePK' && days.includes(x.day),
  )
  const total = answers.length,
    right = answers.filter((a) => a.correct).length
  const series = days.map((d) => answers.filter((x) => x.day === d)),
    max = Math.max(1, ...series.map((a) => a.length))
  const mistakes = new Map()
  for (const a of answers) if (!a.correct) mistakes.set(a.topic, (mistakes.get(a.topic) || 0) + 1)
  const weak = [...mistakes].sort((a, b) => b[1] - a[1]).slice(0, 3)
  const points = new Map()
  for (const a of answers) {
    const p = points.get(a.topic) || { right: 0, total: 0 }
    p.total++
    if (a.correct) p.right++
    points.set(a.topic, p)
  }
  const learned = points.size
    ? '<h3>本周练过的语法点 · ' +
      points.size +
      ' 个</h3><ul class="learned">' +
      [...points]
        .map(([id, p]) => {
          const state = id < 0 ? '' : stateName(id)
          return (
            '<li><b>' +
            esc(get(id)?.v[0] || '其他课程') +
            '</b><span>答 ' +
            p.total +
            ' 次，对 ' +
            p.right +
            ' 次' +
            (state ? ' · ' + state : '') +
            '</span></li>'
          )
        })
        .join('') +
      '</ul>'
    : ''
  return `<section class="weekly"><div class="row head"><h3>${esc(title)}</h3><span class="tag">近 7 天</span></div><div class="metrics"><div><b>${series.filter((a) => a.length).length}</b><small>答题天数</small></div><div><b>${total}</b><small>答题次数</small></div><div><b>${total ? Math.round((right / total) * 100) + '%' : '—'}</b><small>正确率</small></div></div><div class="series">${series.map((a, i) => `<div><small>${a.length}</small><div class="bar" style="height:${Math.max(3, Math.round((a.length / max) * 68))}px;background:${a.length ? '#7bd4bd' : '#e1eaee'}"><i style="height:${Math.round((a.filter((x) => x.correct).length / (a.length || 1)) * 100)}%"></i></div><small>${i === 6 ? '今天' : days[i].slice(5).replace('-', '/')}</small></div>`).join('')}</div><small>深绿色为答对次数。按课程与专项答题统计，听写和找词等练习另记在学习足迹里。</small>${learned}${
    weak.length
      ? '<h3>值得复习</h3>' +
        weak
          .map(([id, count]) => {
            let item = get(id)
            let name = item ? item.v[0] : '其他课程'
            return isFamily || !item
              ? info(name + ' · 错 ' + count + ' 次')
              : btn(esc(name) + ' · 错 ' + count + ' 次' + icon('next'), 'learn(' + id + ')', 'soft')
          })
          .join('')
      : info(
          total
            ? '本周还没有错题，试试更高一级的专项练习吧。'
            : activity?.active
              ? '近 7 天已有 '+activity.active+' 个学习日。这张图只统计课程和专项答题。'
              : isFamily
                ? '近 7 天还没有课程答题记录。'
                : '完成一道课后练习，就能看到答题曲线。',
        )
  }</section>`
}
function printWeakButton(r) {
  const wrong = new Map()
  for (const a of r.history)
    if (!a.correct && printable(a.topic)) wrong.set(a.topic, (wrong.get(a.topic) || 0) + 1)
  const ids = [...wrong].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => id)
  return ids.length
    ? btn('打印本周错题知识点练习卷', 'printSetup([' + ids + '],\'本周薄弱点练习\')', 'soft')
    : btn('自选知识点打印练习卷', 'printSetup([],\'语法练习\')', 'soft')
}
// 周报开头给家长的几句话：练了多少、哪里会了、卡在哪、在家怎么帮。
function familyWords(r, stateName) {
  const list = r.history,
    points = new Map()
  if (!list.length) return ''
  for (const a of list) {
    if (a.topic < 0 || !get(a.topic)) continue
    const p = points.get(a.topic) || { id: a.topic, name: get(a.topic).v[0], right: 0, wrong: 0 }
    p[a.correct ? 'right' : 'wrong']++
    points.set(a.topic, p)
  }
  const all = [...points.values()],
    names = (list) => list.slice(0, 3).map((p) => '「' + esc(p.name) + '」').join('、') + (list.length > 3 ? '等 ' + list.length + ' 个' : ''),
    solid = all.filter((p) => stateName(p.id) === IslandMastery.labels[2]),
    fine = all.filter((p) => !p.wrong && p.right > 1 && !solid.includes(p)),
    stuck = all.filter((p) => p.wrong && !solid.includes(p)).sort((a, b) => b.wrong - a.wrong || a.right - b.right)[0],
    days = new Set(list.map((a) => a.day)).size,
    note = stuck && lessonNotes[stuck.id],
    [bad, good, why] = note?.mistakes[0] || []
  return (
    '<section class="family-words"><h3>这周怎么样</h3><p>' +
    esc(r.name) +
    ' 有 ' +
    days +
    ' 天做过课程题，共答了 ' +
    list.length +
    ' 道题，对了 ' +
    list.filter((a) => a.correct).length +
    ' 道。</p>' +
    (solid.length ? '<p>学会了' + names(solid) + '，隔几天再考也答对了。</p>' : '') +
    (fine.length ? '<p>' + names(fine) + '这周都做对了，过几天会再考。</p>' : '') +
    (stuck
      ? '<p>最需要再练的是「' +
        esc(stuck.name) +
        '」，错了 ' +
        stuck.wrong +
        ' 次。</p><h3>在家可以这样帮</h3>' +
        (good
          ? '<p>请孩子讲给你听，下面两句哪句对，为什么：</p><ul class="pair" lang="' + tongue(stuck.id) + '">' +
            (stuck.id % 2 ? [bad, good] : [good, bad]).map((s) => '<li>' + esc(s) + '</li>').join('') +
            '</ul><details class="term"><summary>看答案</summary><p>对的是：<b lang="' + tongue(stuck.id) + '">' +
            esc(good) +
            '</b><br>' +
            esc(why) +
            '</p></details><small>讲得清就是懂了。讲不清也没关系，请孩子打开这一课的讲解再看一遍。你不用会' + langNames[tongue(stuck.id)] + '。</small>'
          : '<small>请孩子打开这一课的讲解，看完讲给你听。你不用会' + langNames[tongue(stuck.id)] + '。</small>')
      : '<p>这周没有做错的题，保持就好。</p>') +
    '<small>一个知识点要在三个不同的日子都过关才算「已掌握」，所以新学的显示「学习中」是正常的。</small></section>'
  )
}
async function familyReport(id) {
  const owner=sessionKey
  const r = await call('weekly', { target: id })
  if(owner!==sessionKey||!sessionCurrent()||account?.role!=='parent')return
  // 旧服务端没有 states，只能分出是否掌握。
  const stateName = (topic) =>
    IslandMastery.labels[r.states ? r.states[topic] || 0 : r.marks?.[topic] === 2 ? 2 : 1]
  box(
    '家庭周报',
    trailFamily(r.activity) +
      familyWords(r, stateName) +
      learningReport(r.history, r.name+' · 课程答题', true, stateName, r.activity) +
      (r.counts ? '<h3>' + (r.lang === 'es' ? '西班牙语' : '全部') + '知识点</h3>' + statusStrip(r.counts) : '') +
      habitLine(r.habit) +
      habitTrend(r.habit) +
      printWeakButton(r) +
      (r.writing ? inkWeekSummary(r.writing, id) : '') +
      (r.letters ? letterSummary(r.letters) : '') +
      btn('返回家庭与学校', 'relations()'),
  )
}
