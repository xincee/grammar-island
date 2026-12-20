const assert = require('node:assert/strict')
const c = require('./assets/cove.js')
const all = [0, 1, 2, 3]
assert.deepEqual([0, 2, 3, 7, 8, 10, 400].map(c.stage), [0, 0, 1, 1, 2, 2, 2])
let total = 0
for (let mask = 0; mask < 16; mask++) {
  const home = all.filter((i) => mask & (1 << i))
  let data = c.defaults()
  assert(c.valid(data, home))
  for (let i = 0; i < 6; i++) {
    if (!c.open(i, home)) {
      assert.throws(() => c.move(data, home, i, 1))
      assert(c.parse(c.command(i, i).say, home).message)
      assert(!c.valid({ ...data, stamps: 1 << i }, home))
      continue
    }
    for (let n = 0; n < 6; n++) {
      const phrase = c.command(i, n)
      assert.deepEqual(c.parse(phrase.say, home), { id: i, slot: n })
      assert.deepEqual(c.parse(' Please ' + phrase.say.replace('Put', 'Move').toUpperCase(), home), {
        id: i,
        slot: n,
      })
      const next = c.move(data, home, i, n)
      assert(c.valid(next, home))
      assert.equal(next.places[i], n)
      assert.equal(!!(next.stamps & (1 << i)), n === c.plans[i])
      total++
    }
    data = c.move(data, home, i, c.plans[i])
    assert(c.valid(data, home))
  }
  if (mask === 15) {
    assert.equal(data.stamps, 63)
    assert.deepEqual(data.places, c.plans)
    assert.deepEqual(c.move(data, home, 2, 0).places, [4, 2, 0, 3, 1, 5])
  }
}
assert.deepEqual(c.parse('PLACE the boat beneath the red table, please!', all), { id: 4, slot: 1 })
assert.deepEqual(c.parse('Move the ball next to the red table.'), { id: 1, slot: 2 })
for (const s of [
  'on the red table',
  'put shell on red table',
  'Email me now!',
  'Put the ball near the blue table.',
  456,
  'X'.repeat(1050),
])
  assert(c.parse(s).message)
const start = c.defaults()
for (const invalid of [
  { places: [0, 0, -1, -1, -1, -1] },
  { places: [0, 1, 2, 3, 4, 6] },
  { places: [0, 1, 2, 3, 4, 5.5] },
  { places: Array(6) },
  { light: 4 },
  { stamps: -1 },
  { stamps: 64 },
  { stamps: '1' },
  { hidden: 'text' },
])
  assert(!c.valid({ ...start, ...invalid }, all))
const local = c.move(start, [], 0, 4),
  remote = c.move(start, [], 1, 4)
const combined = c.combine(start, local, remote, [])
assert.deepEqual(combined.places, [-1, 4, -1, -1, -1, -1])
assert(c.valid(combined, []))
assert.equal(combined.stamps, 1)
assert.deepEqual(c.combine(start, c.move(start, all, 2, 2), start, []), start)
for (let a = 0; a < 6; a++)
  for (let b = 0; b < 6; b++)
    for (let i = -1; i < 6; i++)
      for (let j = -1; j < 6; j++) {
        const x = c.move(start, all, a, i),
          y = c.move(start, all, b, j)
        const merged = c.combine(start, x, y, all)
        assert(c.valid(merged, all))
        assert.equal(merged.stamps, x.stamps | y.stamps)
        if (y.places[b] !== start.places[b]) assert.equal(merged.places[b], j)
      }
console.log(
  'PASS cove ' + total + ' place-and-describe cases, locked props, growth and 1764 paired device moves',
)
