// 中途退出能接上。只记在本机，跟着账号走，不进学习档案。
const roundKey = () => storageKey() + '|round'
const clozeKey = () => storageKey() + '|cloze'
const keep = (key, value) => {
  try {
    if (value) write(key, value)
    else delete ls[key]
  } catch {}
}
// 混着练当天有效；复习和写答案本来就按做过的题接着出。
function keepRound(r) {
  if (!r.mix) return
  const { list, i, right, level, mix, group } = r
  keep(
    roundKey(),
    i < list.length && i > 0 && { day: today(), i, right, level, mix, group, list: list.map((x) => [x.id, keyOf(x)]) },
  )
}
function keptRound(group) {
  let r
  try{r=read(roundKey())}catch{return null}
  if(!r?.mix||r.scores||group===undefined||r.day!==today()||r.group!==group||
    !Array.isArray(r.list)||!Number.isInteger(r.i)||r.i<0||r.i>=r.list.length||
    !r.list.every(x=>Array.isArray(x)&&Number.isInteger(x[0])&&typeof x[1]==='string'))return null
  const list = r.list.map(([id, key]) => get(id) && questionByKey(id, key))
  return list.every(Boolean) ? { ...r, list } : null
}
const keptLabel = (r) => '第 ' + (r.i + 1) + ' / ' + r.list.length + ' 题'
function resumePlacement() { return StartView.intro() }
const clozeDrafts = () => read(clozeKey()) || {}
function keepCloze(n, words) {
  const all = clozeDrafts()
  if (words?.some(Boolean)) all[n] = words
  else delete all[n]
  keep(clozeKey(), Object.keys(all).length && all)
}

// 今天开了头、只差再对一题就过关的新课。
function halfLesson() {
  return all.find((x) => {
    if (!finished(x) || !hasPractice(x.id) || overdue(x)) return false
    const left = IslandMastery.rest(u, x.id, today()),
      s = IslandMastery.fold(u, x.id)
    return left?.questions === 1 && !left.build && !s.stage && reviewSteps(x.id).length > 0
  })
}
function resumeLesson(id) {
  startConsolidation(id, null, onwardStep(id))
}
// 单元做到哪里。答案和自由写的句子只留在本机，不进学习档案；做完没有记在 u.exams 里，跟着账号走。
const unitsKey = () => storageKey() + '|units'
const unitDraft = (id) => read(unitsKey())?.[id] || {}
function keepUnit(id, part, value) {
  const all = read(unitsKey()) || {}
  all[id] = { ...all[id], [part]: value }
  if (value === undefined) delete all[id][part]
  keep(unitsKey(), all)
}
