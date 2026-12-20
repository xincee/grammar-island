function track(topic, correct, source, item, choice) {
  u.history ??= {}
  const event = { day: today(), topic, correct, source, at: Date.now() }
  if (!correct && item && bank.some((x) => x.id === topic && topic < 1000)) {
    event.choice = choice
    event.variant = item.v[4] !== get(topic).v[4]
    event.edition = 1
  }
  u.history[keygen()] = event
  const ids = Object.keys(u.history)
  for (const key of ids.slice(0, Math.max(0, ids.length - 600))) delete u.history[key]
}
function learningReport(history, title, isFamily = false) {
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
  return `<section class="weekly"><div class="row head"><h3>${esc(title)}</h3><span class="tag">近 7 天</span></div><div class="metrics"><div><b>${series.filter((a) => a.length).length}</b><small>练习天数</small></div><div><b>${total}</b><small>答题次数</small></div><div><b>${total ? Math.round((right / total) * 100) + '%' : '—'}</b><small>正确率</small></div></div><div class="series">${series.map((a, i) => `<div><small>${a.length}</small><div class="bar" style="height:${Math.max(3, Math.round((a.length / max) * 68))}px;background:${a.length ? '#7bd4bd' : '#e1eaee'}"><i style="height:${Math.round((a.filter((x) => x.correct).length / (a.length || 1)) * 100)}%"></i></div><small>${i === 6 ? '今天' : days[i].slice(5).replace('-', '/')}</small></div>`).join('')}</div><small>深绿色为答对次数。统计最近 600 条课程和专项答题。</small>${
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
          total ? '本周还没有错题，试试更高一级的专项练习吧。' : '完成一道课后练习，就能看到学习曲线。',
        )
  }</section>`
}
async function familyReport(id) {
  const r = await call('weekly', { target: id })
  box(
    '家庭周报',
    learningReport(r.history, r.name, true) +
      (r.writing ? inkWeekSummary(r.writing, id) : '') +
      (r.letters ? letterSummary(r.letters) : '') +
      btn('返回家庭与学校', 'relations()'),
  )
}
