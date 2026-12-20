import { DatabaseSync } from 'node:sqlite'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const dir = mkdtempSync(tmpdir() + '/arena-')
let url, service
const password = 'testing-only-desktop'
async function start() {
  service = spawn(process.execPath, ['server.mjs'], {
    env: {
      ...process.env,
      MODEL_ENDPOINTS: '',
      ALIPAY_SANDBOX_CONFIG: '',
      TEST_PAY: '1',
      HOST: '127.0.0.1',
      PORT: '0',
      ADMIN_PASSWORD: password,
      DATA: dir,
    },
    stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
  })
  const [{ port }] = await Promise.race([
    once(service, 'message'),
    once(service, 'exit').then(() => {
      throw Error('startup')
    }),
  ])
  url = 'http://127.0.0.1:' + port + '/api'
}
async function stop() {
  if (service && service.exitCode === null) {
    const closed = once(service, 'exit')
    service.kill()
    await closed
  }
}
async function req(user, op, p = {}, want = 200) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + (user?.token || '') },
    body: JSON.stringify({ ...p, op }),
  })
  const x = await res.json()
  assert(
    [want].flat().includes(res.status),
    op + ' ' + res.status + ' ' + JSON.stringify(x).slice(0, 130),
  )
  return x
}
const create = (login, role = 'student', minor = false) =>
  req(null, 'register', { login, password, role, minor, accept: true })
const login = (login) => req(null, 'login', { login, password })
try {
  await start()
  const admin = await login('admin'),
    p = await create('buyer', 'parent'),
    kid = await create('child', 'student', true)
  const kid2 = await create('sibling', 'student', true)
  const second = await create('parent2', 'parent')
  const child = kid.user.id,
    parent = p.user.id
  const bind = async (who, student, kind = 'family', gid) => {
    await req(who, 'bind', { ...(await req(student, 'code', { kind })), gid })
    const target = (await req(student, 'relations')).requests[0].id
    await req(student, 'resolveLink', { target, approve: true })
  }
  await bind(p, kid)
  await bind(p, kid2)
  await bind(second, kid)
  const db = new DatabaseSync(dir + '/island.db')
  const policy = () => req(admin, 'arenaPolicy')
  const mine = (who) => req(who, 'arenaMine')
  const guard = (who, target = child) => req(who, 'arenaGuard', { target })
  async function cap(who, n, student = kid) {
    const target = student.user.id
    const r = await guard(who, target)
    return req(who, 'arenaSet', { target, daily: n, revision: r.revision })
  }
  const duel = (who, ack = 0, p = {}) => req(who, 'duel', { ack, ...p })
  const adult = await create('older')
  const adultB = await create('older_two')
  const other = await create('anotherkid', 'student', true)
  assert((await duel(kid)).denied)
  assert((await duel(other)).denied)
  await req(kid, 'code', { kind: 'friend' }, 403)
  await req(kid, 'block', { target: adult.user.id }, 403)
  await req(adult, 'report', { target: child, reason: '未关联' }, 403)
  await req(adult, 'arenaGuard', { target: child }, 403)
  await req(p, 'arenaGuard', { target: adult.user.id }, 403)
  await req(p, 'arenaPolicy', {}, 403)
  const settings = await policy()
  await req(p, 'arenaSave', settings, 403)
  for (const opts of [
    { enabled: 0 },
    { minorLimit: 30 },
    { fromHour: 24 },
    { toHour: 0 },
    { pairCap: 0 },
    { pairCap: 1.1 },
  ]) {
    await req(admin, 'arenaSave', { ...settings, ...opts }, 400)
  }
  const original = await guard(p)
  assert.equal(original.daily, 0)
  await req(p, 'arenaSet', { target: child, daily: 35, revision: original.revision }, 400)
  await cap(p, 8)
  await req(p, 'arenaSet', { target: child, daily: 1, revision: original.revision }, 409)
  assert(!(await mine(kid)).allowed)
  await cap(second, 3)
  await cap(p, 2, kid2)
  assert.equal((await mine(kid)).cap, 3)
  const pc = (await req(kid, 'portfolio')).parents.find((x) => x.id === parent)
  await req(kid, 'shareSummary', { parent, revision: pc.revision, shared: false })
  assert.equal((await guard(p)).used, null)
  assert.equal((await guard(second)).used, 0)
  assert.equal((await mine(kid)).cap, 3)
  assert((await duel(kid)).waiting)
  assert((await duel(adult)).waiting)
  const pair = await duel(kid2)
  assert.equal(pair.reason, 'ranked')
  assert.match(pair.opponent, /^岛友 [一-龥]{4} [0-9]{4}$/)
  assert.equal((await mine(kid)).tag, pair.opponent)
  assert(!Object.hasOwn(pair, 'answer'))
  assert.equal((await mine(kid)).used, 1)
  const a1 = await duel(adultB)
  assert(!a1.waiting)
  assert.notEqual(a1.id, pair.id)
  assert.equal((await mine(adult)).tag, a1.opponent)
  // Use the testing database only to select an expected answer; the live question never leaks it.
  const data = JSON.parse((await import('node:fs')).readFileSync('seed.json'))
  for (const x of (await import('./assets/curriculum.js')).default) data[x.id] = x.v
  const correct = (id) => data[db.prepare('SELECT q FROM games WHERE id=?').get(id).q][5]
  const finish = async (winner, other, game) => {
    const gid = game.id
    const reply = await duel(winner, 0, { gid, answer: correct(gid) })
    assert(reply.mine > 0)
    const r = await duel(other, 0, { gid, answer: 'intentionally wrong' })
    assert(r.done && r.other > r.mine)
    assert.equal((await duel(other, 0, { gid, answer: r.answer })).mine, 0)
  }
  await finish(kid, kid2, pair)
  await finish(adult, adultB, a1)
  const young = await req(kid, 'rank'),
    adults = await req(adult, 'rank')
  assert.deepEqual(young, [{ mine: true, wins: 1, display: pair.opponent }])
  assert.deepEqual(adults, [{ mine: true, wins: 1, display: a1.opponent }])
  assert.deepEqual(await req(other, 'rank'), [])
  assert(!young[0].player)
  await req(kid2, 'report', { gid: pair.id, reason: '复核此局' })
  assert.equal((await req(kid2, 'myReports')).items[0].target, null)
  console.log(
    'PASS guardian intersection and revisions, private daily counts, minor/adult pools and season aliases, suppressed report target IDs',
  )
  await req(kid2, 'block', { gid: pair.id })
  const block = (await req(kid2, 'relations')).blocked[0]
  assert.equal(block.display, pair.opponent)
  assert(!('target' in block))
  await req(kid, 'unblock', { token: block.token }, 409)
  await req(kid2, 'unblock', { target: child }, 403)
  assert.deepEqual(await req(kid2, 'rank'), [])
  await req(kid2, 'unblock', { token: block.token })
  assert.equal((await req(kid2, 'rank')).length, 1)
  assert((await duel(kid, pair.id)).waiting)
  const battle = await duel(kid2, pair.id)
  assert.equal(battle.reason, 'ranked')
  await cap(second, 0)
  assert((await duel(kid2)).cancelled)
  await stop()
  await start()
  assert((await duel(kid)).cancelled)
  assert((await duel(kid, battle.id)).denied)
  assert((await duel(kid2, battle.id)).denied)
  assert.deepEqual(await req(kid2, 'rank'), [])
  await cap(second, 3)
  assert.equal((await mine(kid)).used, 2)
  assert((await duel(kid, battle.id)).waiting)
  const old = await guard(p)
  await req(kid, 'unlink', { target: second.user.id, kind: 'family' })
  assert.equal((await guard(p)).daily, 0)
  assert.equal(db.prepare('SELECT count(*) n FROM queue WHERE uid=?').get(child).n, 0)
  await req(p, 'arenaSet', { target: child, daily: 3, revision: old.revision }, 409)
  await cap(p, 3)
  assert((await duel(kid, battle.id)).waiting)
  await bind(second, kid)
  assert.equal((await guard(p)).daily, 0)
  assert.equal((await guard(second)).daily, 0)
  assert.equal(db.prepare('SELECT count(*) n FROM queue WHERE uid=?').get(child).n, 0)
  assert(!db.prepare('PRAGMA foreign_key_check').get())
  console.log(
    'PASS opaque block handles, immediate queue clearance, in-flight cancellation, restart and daily cap including cancelled matches',
  )
  const changed = await req(admin, 'arenaSave', { ...settings, pairCap: 1, minorLimit: 0 })
  await req(admin, 'arenaSave', settings, 409)
  await cap(second, 8)
  await cap(p, 8)
  assert(!(await mine(kid)).allowed)
  assert((await duel(adult, a1.id)).waiting)
  const repeat = await duel(adultB, a1.id)
  assert.equal(repeat.reason, 'repeat')
  await finish(adult, adultB, repeat)
  assert.equal((await req(adult, 'rank'))[0].wins, 1)
  await req(admin, 'arenaSave', { ...changed, enabled: false })
  assert((await duel(adult, repeat.id)).denied)
  await req(admin, 'arenaSave', { ...(await policy()), enabled: true, minorLimit: 3 })
  assert.equal((await mine(kid)).cap, 3)
  assert((await duel(kid, battle.id)).waiting)
  db.prepare('UPDATE queue SET since=since-9000 WHERE uid=?').run(child)
  const virtual = await duel(kid, battle.id)
  assert.equal(virtual.reason, 'virtual')
  const last = await duel(kid, battle.id, { gid: virtual.id, answer: correct(virtual.id) })
  assert(last.done && last.mine > last.other && !last.human)
  assert((await duel(kid, last.id)).denied)
  assert.equal((await req(kid, 'rank'))[0].wins, 1)
  const history = await req(adult, 'arenaHistory', { target: child })
  const { current, items } = history
  assert.deepEqual(items, [
    {
      season: current,
      rated: 1,
      wins: 1,
      ties: 0,
      losses: 0,
      rematches: 1,
      virtual: 0,
      correct: 2,
      total: 2,
    },
  ])
  assert.equal((await req(kid, 'arenaHistory')).items[0].virtual, 1)
  assert.equal((await req(kid, 'arenaHistory')).items[0].total, 2)
  db.close()
  console.log(
    'PASS practice rematch ceiling, admin pause and revision conflicts, virtual fallback, last permitted match can finish',
  )
} finally {
  await stop()
  rmSync(dir, { recursive: true, force: true })
}

// Isolated server clock for day and season boundaries. No change to the host clock.
{
  const { arenaService } = await import('./arena.mjs')
  const { upgrade } = await import('./schema-upgrade.mjs')
  const db = new DatabaseSync(':memory:')
  upgrade(db)
  const run = (sql, ...p) => db.prepare(sql).run(...p),
    one = (sql, ...p) => db.prepare(sql).get(...p),
    rows = (sql, ...p) => db.prepare(sql).all(...p)
  const active = (id) => one('SELECT * FROM users WHERE id=? AND active=1', id)
  for (const [n, r, under] of [
    [1, 'admin', 0],
    [2, 'student', 1],
    [3, 'student', 1],
    [4, 'parent', 0],
    [5, 'student', 0],
    [6, 'student', 0],
  ])
    run('INSERT INTO users(id,login,role,minor) VALUES(?,?,?,?)', n, 'local' + n, r, under)
  for (const id of [2, 3]) run("INSERT INTO links(kind,owner,child) VALUES('family',4,?)", id)
  run('UPDATE family_arena SET daily=2')
  let time = Date.parse('2026-12-31T07:59:59+08:00'),
    policy
  const day = () => new Date(time + 28800000).toISOString().slice(0, 10)
  const engine = arenaService({
    one,
    rows,
    run,
    tx: (f) => f(),
    check: assert,
    num: (n) => n,
    day,
    now: () => time,
    active,
    cfg: (_, fallback) => policy || fallback,
    config: (_, v) => (policy = v),
    seed: [['t', 'v', 'r', 'e', 'a question', 'yes', 'no', 'na', 'why']],
    courseIds: [0],
    audit: () => {},
    portfolio: {},
  })
  const ask = (id, op, p = {}) => engine.api(active(id), { op, ...p })
  const match = (id, p) => ask(id, 'duel', p)
  ask(1, 'arenaSave', { ...ask(1, 'arenaPolicy'), fromHour: 8, toHour: 22 })
  assert(!ask(2, 'arenaMine').allowed)
  time += 1000
  assert(ask(2, 'arenaMine').allowed)
  assert(match(2).waiting)
  const game = match(3)
  const oldTag = game.opponent
  assert.equal(match(2, { gid: game.id, answer: 'yes' }).mine, 100)
  time += 30000
  assert.equal(match(3, { gid: game.id, answer: 'yes' }).mine, 0)
  assert.equal(ask(2, 'rank')[0].wins, 1)
  time = Date.parse('2026-12-31T21:59:59+08:00')
  assert(match(2, { ack: game.id }).waiting)
  const pending = match(3, { ack: game.id })
  time += 1000
  assert(match(2).cancelled)
  assert(match(2, { ack: pending.id }).denied)
  assert.equal(ask(3, 'arenaMine').used, 2)
  time = Date.parse('2027-01-01T08:00:00+08:00')
  const next = ask(2, 'arenaMine')
  assert.equal(next.used, 0)
  assert.equal(next.season, '2027-01')
  assert.notEqual(next.tag, oldTag)
  assert.deepEqual(ask(2, 'rank'), [])
  assert.equal(ask(2, 'arenaHistory').items[0].wins, 1)
  assert(match(2, { ack: pending.id }).waiting)
  assert.equal(match(3, { ack: pending.id }).reason, 'ranked')
  assert(match(5).waiting)
  time += 4200
  assert(match(5).waiting)
  time += 4000
  const virtual = match(5)
  assert.equal(virtual.reason, 'virtual')
  assert.equal(ask(5, 'arenaHistory').items.length, 0)
  db.close()
  console.log(
    'PASS simulated Beijing hour, month and year boundaries, late answer, quota reset, fresh pseudonym, retained private history and virtual wait',
  )
}
