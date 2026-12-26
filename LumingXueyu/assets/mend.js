// 做错之后：讲清错在哪，马上换一道同类的再练；隔天复习先考同类的题。
// 同类题写明了的（lesson-notes.js 的 kinLine）照写明的出；没写明的按“答案 + 解析”里相同的字词算，没有够像的就照原来的顺序出。
const KIN_ENOUGH = 0.15,
  KIN_SAME = 0.1,
  NOTE_ENOUGH = 0.1
// 正确项和错误项差在哪种变化上，如 go 和 goes、like 和 liked。
function kinTurn(answer, other) {
  const [a, b] = [answer, other].map((s) => s.toLowerCase())
  let n = 0
  while (n < a.length && a[n] === b[n]) n++
  if (n < 2 || a.length - n > 3 || b.length - n > 3) return ''
  const end = (s) => ({ es: 's', ies: 's', y: '', ied: 'ed', d: 'ed' })[s.slice(n)] ?? s.slice(n)
  return '#' + end(b) + '>' + end(a)
}
// 解析末尾补的难词意思，如“budget 是预算，review 是审核。”，只帮学生读懂题，和考点无关，比同类时去掉。
// 答案和错误项本身的意思（or 是从里面选一个）和阴阳性是在讲考点，留着。
function withoutGloss(why, others) {
  const gloss = why.match(/(?<=[。？])(?:[a-zà-ÿ’ ]+(?:在这里)?是[^“”，。a-z]+[，。])+$/i)?.[0]
  if (!gloss || /[阴阳]性/.test(gloss)) return why
  const words = gloss.split('，').map((s) => s.split(/(?:在这里)?是/)[0].trim().toLowerCase())
  return words.some((w) => others.some((o) => o.toLowerCase() === w)) ? why : why.slice(0, -gloss.length)
}
function kinMarks(answer, why, others = []) {
  if (answer) why = withoutGloss(why, [answer, ...others])
  const out = new Set(),
    a = answer.toLowerCase(),
    skip = /^(后面|前面|表示|用的|这里|不能|句子|说的|后用|后接|一个|里用|的是|要用|所以|直接|写法)$/
  for (const run of why.match(/[\u4e00-\u9fff]+/g) || [])
    for (let i = 0; i < run.length - 1; i++) if (!skip.test(run.slice(i, i + 2))) out.add(run.slice(i, i + 2))
  out.add('=' + a)
  for (const x of others) if (kinTurn(answer, x)) out.add(kinTurn(answer, x))
  // 词尾相同多半是同一种变化，如 stories 和 copies。
  for (const n of [2, 3]) if (a.length > n + 1) out.add('~' + a.slice(-n))
  for (const w of why.toLowerCase().match(/[a-zà-ÿ’]{2,}/g) || []) out.add(w)
  return out
}
// list 里每一项和 mine 有多像，0 到 1。越少见的字词分量越重。
function kinScores(mine, list) {
  const seen = {}
  for (const m of [mine, ...list]) for (const t of m) seen[t] = (seen[t] || 0) + 1
  const weight = (t) => Math.log(1 + (list.length + 1) / seen[t]) ** 2,
    size = (m) => Math.sqrt([...m].reduce((s, t) => s + weight(t), 0)) || 1
  return list.map((m) => [...mine].filter((t) => m.has(t)).reduce((s, t) => s + weight(t), 0) / (size(mine) * size(m)))
}

// 各种题号对应的原题。w 自己写，f 改错，p 短文填空，d 单元对话，s 单元里写的句子，其余是选择题。
function typedByKey(id, key) {
  if (key[0] === 'w') {
    const x = questionWrite[id]?.[+key.slice(1)]
    return x && { ...x, text: x.q }
  }
  if (key[0] === 'd' || key[0] === 's') return unitWrite(id, key)
  const same = (x) => x.id === id && x.q === key
  if (key[0] === 'f') return fixItems.find(same)
  for (const p of clozeItems) {
    const n = p.blanks.findIndex(same)
    if (n < 0) continue
    const [before, after] = [p.text.split('___')[n], p.text.split('___')[n + 1]]
    // 只留这一空所在的那句。
    const text = before.split(/(?<=[.?!])\s/).at(-1) + '___' + after.split(/(?<=[.?!])\s/)[0]
    return { ...p.blanks[n], ask: p.blanks[n].cue, text: text.trim() }
  }
}
const isTyped = (key) => /^[wfpds]\d/.test(key || '')
function marksByKey(id, key) {
  if (isTyped(key)) {
    const x = typedByKey(id, key)
    return x && kinMarks(x.accept[0], x.why, Object.keys(x.wrong || {}))
  }
  const v = key && questionByKey(id, key)?.v
  return v && kinMarks(v[5], v[8], [v[6], v[7]])
}
// 自己写错的答案和作业题号只留在本机，不进学习档案，也不发到服务端。换了设备就只剩对错。
const missesKey = () => storageKey() + '|misses'
let missesRaw, missesRead
function misses() {
  const raw = ls[missesKey()] || '{}'
  if (raw !== missesRaw) [missesRaw, missesRead] = [raw, JSON.parse(raw)]
  return missesRead
}
function keepMiss(id, key, said) {
  const kept = Object.entries(misses()).filter(([k]) => u.history[k]).slice(-199)
  keep(missesKey(), Object.fromEntries([...kept, [id, { key, ...(said === undefined ? {} : { said: String(said).trim().slice(0, 80) }) }]]))
}
const missKey = (e, id) => misses()[id]?.key || e.qid || (e.edition === 1 ? (e.variant ? 'c1' : 'c0') : '')
// 最近一次答错、之后还没有在别的日子答对过的那道题。
function openMiss(id) {
  let last, key
  for (const [k, e] of Object.entries(u.history || {}))
    if (e.topic === id && !e.correct && missKey(e, k) && (!last || (e.at || 0) >= (last.at || 0))) [last, key] = [e, missKey(e, k)]
  if (!last) return ''
  const days = u.review?.[id]?.days || {}
  return Object.keys(days).some((d) => d > last.day && days[d].r?.length) ? '' : key
}
// 从 list 里挑和 key 同类、今天还没看过答案的一道：写明的先出没做过的，再出隔得久的；没写明的挑最像的，差不多像时也挑隔得久的。
function kinOf(id, key, list) {
  const mine = marksByKey(id, key),
    seen = u.review?.[id]?.seen || {},
    fresh = list.filter((x) => keyOf(x) !== key && seen[keyOf(x)] !== today())
  if (!mine || !fresh.length) return
  const longest = (a, b) => (seen[keyOf(a)] || '').localeCompare(seen[keyOf(b)] || ''),
    told = kinListed(id, key)
  if (told) return told.flatMap((k) => fresh.filter((x) => keyOf(x) === k)).sort(longest)[0]
  const marks = fresh.map((x) => kinMarks(x.v[5], x.v[8], [x.v[6], x.v[7]])),
    // 答案相同或词尾变化相同的多算一点，解析换了说法也不会挑偏。
    scores = kinScores(mine, marks).map((s, n) => s + ([...mine].some((t) => /^[=#]/.test(t) && marks[n].has(t)) ? KIN_SAME : 0)),
    top = Math.max(...scores)
  if (top < KIN_ENOUGH) return
  return fresh.filter((_, n) => scores[n] >= top * 0.7).sort(longest)[0]
}
function kinFirst(id, list) {
  const key = id < 1000 && openMiss(id),
    best = key && kinOf(id, key, list)
  return best ? [best, ...list.filter((x) => x !== best)] : list
}

// 讲解里和这道题最贴的一条规则，加一组最贴的对错对比。
// 题目写明了给哪一条（lesson-notes.js 的 noteLine）就用那一条；没写明的，要有同一个英文词或同样的词尾才算贴，
// 拿不准就给这一课的总规则，免得张冠李戴。
const commonWords = /^=?(?:the|and|you|he|she|it|his|her|is|are|am|be|to|of|in|on|at|a|an)$/
function nearest(mine, lines) {
  const marks = lines.map((s) => kinMarks('', s)),
    linked = marks.map((m) => [...mine].some((t) => /[a-zà-ÿ]/.test(t) && !/^[~#]/.test(t) && !commonWords.test(t) && m.has(t.replace('=', '')))),
    scores = kinScores(mine, marks).map((s, n) => (linked[n] ? s : 0)),
    top = Math.max(0, ...scores)
  return top >= NOTE_ENOUGH ? scores.indexOf(top) : -1
}
function mendNote(id, key) {
  const note = lessonNotes[id],
    mine = note && marksByKey(id, key)
  if (!mine) return ''
  const line = noteFor(id, key) || note.steps[nearest(mine, note.steps)] || note.rule || get(id).v[2],
    slip = !noSlip(id, key) && note.mistakes[nearest(mine, note.mistakes.map(([, good, why]) => good + why))]
  return (
    '<section class="mend"><b>记住这一条</b><p>' +
    esc(line) +
    '</p>' +
    (slip ? '<p class="slip-bad"><span>错</span>' + esc(slip[0]) + '</p><p class="slip-good"><span>对</span>' + esc(slip[1]) + '</p>' : '') +
    '</section>'
  )
}

// 再练一道。答对不能补回今天的过关，但会从待订正里移走；明天复习先考同类的。
let mending
const freshOf = (id, key, pool) => pool.find((x) => keyOf(x) !== key && u.review?.[id]?.seen?.[keyOf(x)] !== today())
const mendPick = (id, key) => {
  const pool = questionOrder(id)
  return kinOf(id, key, pool) || freshOf(id, key, pool)
}
// next 是练完以后接着做的事：[按钮文字, 执行的代码]。
function mendButton(id, key, next) {
  if (id >= 1000) return ''
  const pool = questionOrder(id),
    kin = kinOf(id, key, pool),
    x = kin || freshOf(id, key, pool)
  if (!x) return ''
  mending = { id, x, next, kin: !!kin }
  return btn(mending.kin ? '再练一道同类的' : '换一道再练', 'mendQuestion()', 'primary')
}
// 有「再练」时它是主按钮，别的退到第二位。
const second = (html, first) => (first ? html.replaceAll('class="primary"', 'class="soft"') : html)
function mendQuestion() {
  const { id, x, kin } = mending
  asked = x
  box(
    (kin ? '同类再练 · ' : '再练一道 · ') + get(id).v[0],
    '<h2>' +
      said(x.v[4]) +
      '</h2>' +
      shuffled([5, 6, 7])
        .map((i) => btn(esc(x.v[i]), 'mendAnswer(' + i + ')', 'option'))
        .join('') +
      inlineTerms(x.v, true),
  )
}
async function mendAnswer(i) {
  const { id, x, next } = mending,
    ok = i === 5
  if (asked !== x) return
  asked = null
  u.attempts = (u.attempts || 0) + 1
  if (ok) {
    u.right = (u.right || 0) + 1
    delete u.errors[id]
    markDay()
    tone()
  } else u.errors[id] = today()
  track(id, ok, 'lesson', x, i)
  const again = ok ? '' : mendButton(id, keyOf(x), next)
  box(
    ok ? '这次对了！' : '还差一点',
    guide(ok ? 0 : 2) +
      '<blockquote>' +
      solved(x.v) +
      '</blockquote>' +
      choiceHelp(x.v, i) +
      fullReason(x.v[8], choiceHelp(x.v, i)) +
      (ok ? info('明天复习会再考这个知识点。换个句子还对，才算记住。') : mendNote(id, keyOf(x))) +
      again +
      btn(next[0], next[1], again ? 'soft' : 'primary') +
      (ok ? '' : btn('回看讲解', 'learn(' + id + ')', 'link')),
  )
  goBehind()
  await save()
}
// 一轮练习里插进来的再练，做完回到这一轮。
function roundBack() {
  if (round.i < round.list.length) return examQuestion()
  box('这一轮做完了', roundEnd(round))
}

// 自己写的答案也留下来，错题本才能说清错在哪。
function trackTyped(id, key, ok, draft) {
  const event = track(id, ok, 'lesson', null)
  if (!ok) keepMiss(event, key, draft || '')
}
function typedMistake(id, e) {
  const kept = misses()[Object.keys(u.history).find((k) => u.history[k] === e)] || {},
    x = isTyped(kept.key) && typedByKey(id, kept.key)
  if (!x) return ''
  const wrote = String(kept.said || ''),
    r = wrote ? gradeTyped({ ...x, q: x.text.includes('___') ? x.text : '' }, wrote) : null
  return (
    (x.ask && x.ask !== '填一个词' ? '<small>' + esc(x.ask) + '</small>' : '') +
    (x.text ? '<p lang="' + tongue(id) + '">' + esc(x.text) + '</p>' : '') +
    (x.zh ? '<p class="meaning">' + esc(x.zh) + '</p>' : '') +
    '<div class="missed">' +
    (wrote ? '当时写了 ' + esc(wrote) : '当时没填') +
    '</div>' +
    (r && r.why !== x.why ? '<aside class="choice-feedback"><strong>为什么不对？</strong><p>' + esc(r.why) + '</p></aside>' : '') +
    '<blockquote>正确答案 · ' +
    esc((x.show || x.accept)[0]) +
    '</blockquote>' +
    fullReason(x.why, !!r && r.why !== x.why)
  )
}
