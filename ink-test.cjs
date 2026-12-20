const assert = require('node:assert/strict')
const ink = require('./assets/ink.js'),
  studio = require('./assets/screenplay.js')
let count = 0,
  matched = 0,
  other = 0
const unique = new Set()
for (let id = 0; id < 36; id++) {
  const m = studio.mission(id),
    ends = studio.endings(m)
  for (const x of ends) {
    assert.equal(ink.read(m, x, x.line).kind, 'match')
    assert(ink.prompt(m, x))
    assert.equal(ink.hints(m, x).at(-1), x.line)
  }
  for (const [text, x] of ink.lines(m)) {
    count++
    unique.add(text)
    for (const goal of ends) {
      const r = ink.read(m, goal, text)
      assert.equal(r.take?.bit, x.bit, text)
      assert.equal(r.kind, x.bit === goal.bit ? 'match' : 'other')
      if (r.kind === 'match') matched++
      else other++
    }
    assert.equal(ink.read(m, x, text + ' and go home').kind, 'unknown')
  }
}
assert.equal(matched, count)
console.log(
  'PASS ' +
    count +
    ' scene/line pairs covering ' +
    unique.size +
    ' different wordings, ' +
    other +
    ' alternate outcomes and all 162 core readings',
)
const run = (id, goal, input) => {
  const m = studio.mission(id),
    x = studio.endings(m).find((t) => t.bit === goal)
  return ink.read(m, x, input)
}
for (const [id, goal, text, code] of [
  [0, 1, 'She gives the map to him.', 'match'],
  [0, 1, 'She passes him a map!', 'match'],
  [0, 1, 'He hands the map to her.', 'actor'],
  [0, 1, 'Her gives him the map', 'subject'],
  [0, 1, 'She gives he the map', 'recipient'],
  [0, 1, 'He gives a map to she', 'recipient'],
  [0, 1, 'She give him a map', 'verb'],
  [0, 1, 'She gives him map', 'article'],
  [0, 1, 'She gives her the map.', 'actor'],
  [0, 1, 'Ｓｈｅ　ｇｉｖｅｓ　ｈｉｍ　ｔｈｅ　ｍａｐ。', 'match'],
  [3, 2, 'Please place the shell on top of the box.', 'match'],
  [3, 2, 'The shell is under the box.', 'place'],
  [3, 2, 'Put the ball on the box', 'item'],
  [3, 2, 'Put shell on the box.', 'article'],
  [6, 2, 'Yesterday, he raised the blue flag.', 'match'],
  [6, 2, 'He will raise the blue flag tomorrow.', 'time'],
  [6, 2, 'He raised the red flag yesterday.', 'color'],
  [6, 2, 'He will raise the blue flag yesterday.', 'time'],
  [6, 2, 'He is raise the red flag.', 'verb'],
  [6, 4, 'He’s raising the red flag right now.', 'match'],
  [6, 16, "Tomorrow he'll raise a red flag.", 'match'],
  [9, 4, 'IF IT DOESN’T RAIN, WE’LL RAISE THE RED FLAG.', 'match'],
  [9, 4, 'We will raise the red flag unless it rains.', 'match'],
  [9, 4, 'If it rains, we will raise a red flag.', 'rule'],
  [9, 4, 'If it will rain, we will raise a red flag.', 'rule'],
  [9, 4, 'Unless it rains, we will raise blue flag.', 'article'],
])
  assert.equal(run(id, goal, text).code, code, text)
for (const [id, goal, values] of [
  [
    0,
    1,
    [
      'She does not give the map to him',
      'What if she gives him the map?',
      'She gives him a map and he gives her an apple.',
      '中文',
      '<svg onload=x>',
      'He gives her a map?',
      'I hate this',
      ''.padStart(1000, 'a'),
      {},
      0,
      null,
    ],
  ],
  [
    9,
    4,
    [
      "Unless it doesn't rain, we will raise a red flag.",
      'If it rains, we will not raise a red flag.',
      "We won't raise the red flag.",
      "If it rains, we'll raise a red flag and a blue flag.",
    ],
  ],
])
  for (const text of values) assert.equal(run(id, goal, text).kind, 'unknown', text)
console.log(
  'PASS word order, synonyms, contractions, negation, article/verb/case guidance and no grading of unfamiliar sentences',
)
let a = {},
  date = '2026-12-30'
const shift = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10)
for (const age of [0, 1, 2])
  for (let k = 0; k < 4; k++) {
    const start = ink.focus(a, age, k, date)
    assert(start.ready && !start.goal.match)
    const failed = ink.mark(a, start, 'hint')
    const passed = ink.mark(a, start, 'match')
    let both = ink.combine(passed, failed)
    assert.deepEqual(both, ink.combine(failed, passed))
    assert.equal(both[start.key][date].first, 'hint')
    assert.equal(both[start.key][date].done, true)
    assert.deepEqual(ink.mark(both, start, 'match'), both)
    let today = date
    let seen = new Set()
    for (let i = 0; i < 30; i++) {
      const task = ink.focus(a, age, k, today)
      assert(task.ready)
      seen.add(task.goal.bit)
      a = ink.mark(a, task, 'match')
      const review = ink.focus(a, age, k, today)
      assert.equal(review.due, shift(today, [1, 3, 7, 14][Math.min(i, 3)]))
      assert(!review.ready)
      assert(ink.valid(a))
      today = review.due
    }
    assert.equal(seen.size, studio.endings(start.m).length)
  }
assert.equal(Object.keys(a).length, 12)
assert(Object.values(a).every((log) => Object.keys(log).length === 14))
assert(ink.valid(ink.combine(a, a)))
for (const row of [
  { id: 0, goal: 1, first: 'match', done: false },
  { id: 0, goal: 3, first: 'match', done: true },
  { id: 1, goal: 1, first: 'time', done: true },
  { id: 0, goal: 1, first: 'match', done: true, essay: 'x' },
])
  assert(!ink.valid({ 0: { '2026-01-01': row } }))
assert(!ink.valid({ 0: { '2026-02-29': { id: 1, goal: 1, first: 'hint', done: false } } }))
console.log(
  'PASS 12 separate age and topic tracks, rotating scenes, due windows, same-day merge, bounded records and shape validation',
)
const sample = {
  0: {
    '2026-07-01': { id: 0, goal: 1, first: 'match', done: true },
    '2026-07-02': { id: 1, goal: 2, first: 'subject', done: true },
    '2026-07-03': { id: 2, goal: 2, first: 'match', done: true },
    '2026-07-04': { id: 0, goal: 1, first: 'hint', done: true },
    '2026-07-05': { id: 1, goal: 2, first: 'hint', done: false },
  },
}
assert.equal(ink.evidence(sample, 0, '2026-07-02').transfer, false)
assert.equal(ink.evidence(sample, 0, '2026-07-03').transfer, true)
assert.deepEqual(ink.weekly(sample, '2026-07-01', '2026-07-05'), { solo: 2, revised: 1, guided: 1 })
console.log(
  'PASS repeated success needs two distinct outcomes on different days; guided, revised and independent totals',
)
