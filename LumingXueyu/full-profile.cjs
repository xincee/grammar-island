// 造一份“学满”的学习档案，量它有多大。记账全走 assets/mastery.js，题号从现有题库里数，不估。
// 用法：node full-profile.cjs        version-mix-test.mjs 也用它造大档案。
// 有 assets/unit-data.js 就用里面真实的题号；还没有时，照 1.0 方案的单元和题号段补出来。
const fs = require('node:fs'),
  path = require('node:path')
const M = require('./assets/mastery.js'),
  ink = require('./assets/ink.js'),
  studio = require('./assets/screenplay.js'),
  { questionMore } = require('./assets/question-more.js'),
  { questionWrite } = require('./assets/question-write.js'),
  drill = require('./assets/drill-data.js'),
  spanish = require('./assets/spanish-data.js')

// 方案第五节的单元。路线: [小测 x 起, 对话 d 起, 写 s 起, 各单元的课]
const PLAN = {
  k: [20, 0, 0, '100 145 116 6|5 152 101 119|0 146 118 150|147 117 102 141|1 136 151|120 148 149|103 121 2|3 138 104 7'],
  j: [40, 20, 20, '100 145 116 6|5 152 101 119|0 146 118 150|147 117 102 141|1 136 151|120 148 149|103 121 142|2 3 138|104 143 137|7 107 122|105 106 123|157 158 4 139|8 10 124 127|9 11 111|140 126 108 144|125 109 110'],
  s: [60, 40, 40, '4 139 8|10 9 11|111 140 126|108 144 125 109|110 132 153 131|133 129 113|130 128 159 114|155 154 156|115 112 134 135'],
  a: [80, 60, 60, '100 145 116 6|5 152 101 119|0 146 118 150|147 117 102 141|1 136 151|120 148 149|103 121 142|2 3 138|104 143 7 107|105 106 157 4|139 8 10 9|11 111 140|108 144 109'],
  e: [20, 0, 0, '500 501 502|503 504 505|506 507 508|509 510 511|512 513 514|515 516 517 518|519 520 521|522 523 524|525 526 527|528 529 530|531 532 533|534 535 536|537 538 539|540 541 542|543 544 545|546 547 548|549 550 551|552 553 554|555 556 557|558 559 560'],
}
function units() {
  const file = path.join(__dirname, 'assets/unit-data.js')
  if (fs.existsSync(file)) {
    const data = require(file),
      list = Array.isArray(data) ? data : data.unitData
    return list.map((u) => ({ id: u.id, keys: [...u.talk.blanks, ...u.write.guided, ...u.quiz].map((x) => [x.id, x.q]) }))
  }
  return Object.entries(PLAN).flatMap(([pre, [x0, d0, s0, text]]) => {
    const used = {}
    return text.split('|').map((row, n) => {
      const ids = row.split(' ').map(Number),
        keys = []
      // 4 处对话、3 句写、小测 6 选 2 写，轮着分给各课。
      ;[['d', d0, 4], ['s', s0, 3], ['x', x0, 6], ['s', s0, 2]].forEach(([kind, from, count]) => {
        for (let i = 0; i < count; i++) {
          const id = ids[i % ids.length]
          keys.push([id, kind + (from + (used[kind + id] = (used[kind + id] ?? -1) + 1))])
        }
      })
      return { id: pre + String(n + 1).padStart(2, '0'), keys }
    })
  })
}
// 每课所有的题号。
function lessonKeys({ next = true } = {}) {
  const keys = {}
  const base = ['c0', 'c1', 'k0', 'k1', 't0', 't1', 'a0', 'a1'],
    run = (kind, n) => Array.from({ length: n }, (_, i) => kind + i)
  const put = (id, list) => (keys[id] = [...new Set([...(keys[id] || []), ...list])])
  for (const [id, list] of Object.entries(questionWrite)) put(id, [...base, ...run('m', questionMore[id]?.length || 0), ...run('w', list.length)])
  for (const x of spanish) put(x.id, [...base, ...run('m', x.choice.length - 8), ...run('w', x.write.length)])
  for (const x of [...drill.fixItems, ...drill.clozeItems.flatMap((p) => p.blanks), ...drill.mixGroups.flatMap((g) => g.list)]) if (x.q) put(x.id, [x.q])
  if (next) {
    // 西语新课每课 11 道选择、6 道写答案；装进来以后按真的数。
    for (let id = 543; id <= 560; id++) if (!keys[id]) put(id, [...base, ...run('m', 3), ...run('w', 6)])
    for (const u of units()) for (const [id, key] of u.keys) put(id, [key])
  }
  return keys
}
const add = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10)
const wide = (n) => 4000000000 + n // 记录编号是四个随机数，取最长的写法

// next：有没有 1.0 的内容。wrong：最近 600 条里答错的占几成。only：只学这几条路线（k j s a e）。years：天天学几年。custom：自建课几课。
function fullProfile({ next = true, only, years = 3, custom = 20, wrong = 1, today = new Date(Date.now() + 28800000).toISOString().slice(0, 10) } = {}) {
  const start = add(today, -365 * years),
    keys = lessonKeys({ next })
  let ids = Object.keys(keys).map(Number)
  if (only) {
    const mine = new Set([...only].flatMap((p) => PLAN[p][3].split(/[ |]/).map(Number)))
    ids = ids.filter((id) => mine.has(id))
    const segment = { x: 20, d: 20, s: 20 },
      from = { k: [20, 0, 0], j: [40, 20, 20], s: [60, 40, 40], a: [80, 60, 60], e: [20, 0, 0] }
    // 只留这几条路线自己的小测、对话、写句。
    for (const id of ids)
      keys[id] = keys[id].filter((k) => {
        const n = +k.slice(1),
          at = 'xds'.indexOf(k[0])
        if (at < 0 || (at === 0 && n < 20)) return true
        return [...only].some((p) => (p === 'e') === id >= 500 && n >= from[p][at] && n < from[p][at] + segment[k[0]])
      })
  }
  const u = {
    id: 'local', name: '一位学了很久的同学名字比较长', coins: 99999, done: {}, days: {}, marks: {}, count: 5, mode: '顺序推荐', custom: [], items: [1, 2], wins: 999,
    errors: {}, plan: ids.slice(0, 5), date: today, age: 1, mute: false, attempts: 99999, right: 99999, food: 999, adopt: true, dress: 2, listened: 999,
    seals: [0, 1, 2, 3], home: [0, 1, 2, 3], review: {}, exams: {}, history: {}, focusLevel: 'B1', goal: 7, lang: 'es',
    es: { plan: [500, 501, 502, 503, 504], date: today, focusLevel: 'A2' }, radio: { 0: 2, 1: 2, 2: 2, 3: 2 }, letters: {}, films: {}, takes: {},
    cove: { light: 2, places: [0, 1, 2, 3, 4, 5], stamps: 63 },
    intro: Object.fromEntries([0, 1, 2, 3, 4, 5].map((n) => [n, { passed: true, miss: '4000000000-4000000000-4000000000-4000000000' }])),
  }
  const score = { day: today, scores: [3, 3, 3, 3], items: ids.slice(0, 12).map((id) => [id, 'c0']) }
  u.placement = { ...score, history: [score, score, score, score] }
  if(next)u.starts=Object.fromEntries(['primary','middle','senior','adult','spanish'].map((path,i)=>[path,[0,1,2].map(j=>({
    v:1,day:today,form:j%2,key:'4111111111-4111111111-4111111111-'+(4000000000+i*10+j),
    at:Date.parse(today)+j,picks:'010010010010'
  }))]))
  for (let n = 0; n <= 365 * years; n++) u.days[add(start, n)] = true
  // 每课：头一天答错一题，之后每天 6 题直到全做过；再按间隔三次过关、三次抽查，以后隔两个月碰一次。
  ids.forEach((id, n) => {
    let day = add(start, Math.floor(n / 3))
    const all = keys[id],
      pass = (from, size, clean = true) => {
        for (let i = 0; i < size; i++) M.answer(u, id, all[(from + i) % all.length], true, day)
        if (clean) M.build(u, id, true, day)
      }
    M.answer(u, id, all[0], false, day)
    for (let i = 0; i < all.length; i += 6) {
      day = add(day, 1)
      pass(i, Math.min(6, all.length - i), false)
    }
    // 又错一次，从头来。
    day = add(day, 5)
    M.answer(u, id, all[0], false, day)
    let turn = 1
    for (const gap of [1, 1, 3, 7, 14, 30, 60, 60, 60, 60]) {
      day = add(day, gap)
      if (day > today) break
      pass(turn, 6)
      turn += 6
    }
    u.done[id] = day
    u.errors[id] = today
  })
  // 答错的选择题带着题号，写得最长；答对的短。
  for (let n = 0; n < 600; n++) {
    const id = ids[n % ids.length],
      own = keys[id].filter((k) => /^(?:[ckta][01]|m1?\d|x\d{1,2})$/.test(k))
    const right = n % 100 >= wrong * 100
    u.history[[1, 2, 3].reduce((s, i) => s + '-' + wide(n * 7 + i), String(wide(n)))] = {
      day: today, topic: id, correct: right, source: 'lesson', at: Date.parse(today) + n * 1000, m: 1,
      ...(right ? {} : { choice: 6, variant: true, edition: 1, qid: own.at(-1 - (n % 3)) }),
    }
  }
  for (const pre of ['', 'es-']) for (const level of ['A1', 'A2', 'B1', 'B2']) u.exams[pre + level] = { right: 4, day: today }
  if (next) {
    // 单元完成情况放在 exams 里。页面还没定稿，这里按写得最啰唆的算。
    u.exams.path = 'spanish'
    for (const x of units())
      if (!only || only.includes(x.id[0]))
        u.exams['u-' + x.id] = { read: today, talk: today, write: today, quiz: today, right: 8, tries: 9, wrong: x.keys.slice(-8).map(([id, k]) => id + '-' + k), back: [...new Set(x.keys.map(([id]) => id))] }
  }
  for (let i = 0; i < 36; i++) u.films[i] = studio.endings(studio.mission(i)).reduce((s, x) => s | x.bit, 0)
  for (let i = 0; i < 36; i++) {
    const log = (u.takes[Math.floor(i / 3)] ??= {}),
      goal = studio.outcome(studio.mission(i)).bit
    for (let n = 0; n < 14; n++) if (n % 3 === i % 3) log[add(today, -n)] = { id: i, goal, first: 'match', done: true }
  }
  for (let k = 0; k < 4; k++) u.letters[k] = { start: add(today, -40), log: Object.fromEntries(Array.from({ length: 32 }, (_, n) => [add(today, -n), { id: n % 9, result: 'guided' }])) }
  for (let n = 0; n < custom; n++)
    u.custom.push({ id: Date.parse(today) + n, level: 'B1', v: ['自己加的一课', '自建', '老师在课上讲过的一条规则，写给自己看的，大约一两句话这么长。', 'She has lived in this town since she was a child.', 'She ___ in this town since 2010.', 'has lived', 'lives', 'lived', '说从过去到现在一直这样，用 have / has 加过去分词。'] })
  return u
}
const size = (u) => JSON.stringify(u).length
module.exports = { fullProfile, lessonKeys, units, size }

if (require.main === module) {
  const wrap = (u) => JSON.stringify({ key: '4000000000-4000000000-4000000000-4000000000', version: 99999, body: u, space: 'f'.repeat(32), op: 'sync' }).length
  const show = (name, o) => {
    const u = fullProfile(o),
      part = (k) => JSON.stringify(u[k] || '').length
    if (!M.valid(u.review) || !ink.valid(u.takes) || !studio.valid(u.films)) throw Error(name + '：造出来的档案不合规则')
    console.log([name, '档案 ' + size(u), '请求 ' + wrap(u), '其中：掌握账 ' + part('review'), '答题记录 ' + part('history'), '学习日期 ' + part('days'), '单元 ' + part('exams'), '自建课 ' + part('custom'), '共 ' + Object.keys(u.review).length + ' 课'].join('，'))
  }
  // 前两行按平常的学生：最近 600 条里两成答错。后面几行按最坏的算：600 条全错。
  show('0.48 初中加西语学满，一年', { next: false, only: 'je', years: 1, custom: 0, wrong: 0.2 })
  show('1.0 初中加西语学满，一年', { only: 'je', years: 1, custom: 0, wrong: 0.2 })
  show('0.48 英语加西语全学满，三年', { next: false })
  show('1.0 初中加西语学满，一年', { only: 'je', years: 1, custom: 0 })
  show('1.0 五条路线全学满，三年', {})
  show('1.0 五条路线全学满，十年，自建课 50 课', { years: 10, custom: 50 })
  const keys = lessonKeys(),
    most = Object.entries(keys).sort((a, b) => b[1].length - a[1].length)
  console.log('题最多的课：' + most.slice(0, 5).map(([id, k]) => id + ' 课 ' + k.length + ' 道').join('，') + '；全部课 ' + most.length + ' 课，' + most.reduce((n, [, k]) => n + k.length, 0) + ' 道；超过 40 道的 ' + most.filter(([, k]) => k.length > 40).length + ' 课')
}
