import { DatabaseSync } from 'node:sqlite'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { refundDesk } from './refunds.mjs'
import { upgrade } from './schema-upgrade.mjs'
const dir = mkdtempSync(tmpdir() + '/review-')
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
  const stranger = await create('other')
  const fin = await create('review')
  await req(admin, 'access', { target: fin.user.id, role: 'finance', active: true })
  const reviewer = await login('review')
  const familyCode = (await req(kid, 'code', { kind: 'family' })).code
  await req(p, 'bind', { code: familyCode })
  const incoming = (await req(kid, 'relations')).requests
  await req(kid, 'resolveLink', { target: incoming[0].id, approve: true })
  const premium = async () => (await req(kid, 'me')).rights.family
  const queue = { filter: 'open', page: 0, query: '' }
  const old = await req(p, 'order', { sku: 'personal', key: 'legacy' })
  assert.equal(old.review, 0)
  const policy = { required: true, revision: 0 }
  await req(reviewer, 'configureRefundPolicy', policy, 403)
  await req(p, 'refundQueue', queue, 403)
  await req(admin, 'configureRefundPolicy', { ...policy, required: '1' }, 400)
  await req(admin, 'configureRefundPolicy', policy)
  await req(admin, 'configureRefundPolicy', policy, 409)
  await req(p, 'order', { sku: 'family', key: 'changed' }, 409)
  assert.equal((await req(p, 'orders')).length, 1)
  await req(p, 'pay', { oid: old.id })
  await req(p, 'refund', { oid: old.id })
  const o = await req(p, 'order', { sku: 'family', key: 'changed', refundRevision: 1 })
  const oid = o.id
  assert.equal(o.review, 1)
  const first = { oid, reason: 'mistake', key: 'apply1', previous: 0 }
  await req(p, 'requestRefund', first, 409)
  await req(p, 'pay', { oid })
  await req(admin, 'configureRefundPolicy', { required: false, revision: 1 })
  assert.equal((await req(p, 'order', { sku: 'family', key: 'changed' })).review, 1)
  for (const user of [admin, reviewer, p]) await req(user, 'refund', { oid }, 409)
  await req(stranger, 'requestRefund', first, 403)
  await req(p, 'requestRefund', { ...first, reason: 'sent arbitrary data' }, 400)
  const [a, b] = await Promise.all([req(p, 'requestRefund', first), req(p, 'requestRefund', first)])
  assert.equal(a.id, b.id)
  await req(p, 'requestRefund', { ...first, reason: 'repeat' }, 409)
  await req(p, 'requestRefund', { ...first, key: 'apply2', previous: a.id }, 409)
  await req(stranger, 'withdrawRefund', { id: a.id }, 403)
  await req(p, 'withdrawRefund', { id: a.id })
  assert.equal((await req(p, 'requestRefund', first)).state, 'withdrawn')
  await req(admin, 'decideRefund', { id: a.id, action: 'approve' }, 409)
  await req(p, 'requestRefund', { ...first, key: 'apply2' }, 409)
  const second = await req(p, 'requestRefund', { ...first, key: 'apply2', previous: a.id })
  const decline = { id: second.id, action: 'decline', decision: 'needCheck' }
  await req(stranger, 'decideRefund', decline, 403)
  await req(admin, 'decideRefund', { ...decline, decision: 'bad' }, 400)
  await req(reviewer, 'decideRefund', decline)
  await req(admin, 'decideRefund', { id: second.id, action: 'approve' }, 409)
  const read = async () => (await req(p, 'orders')).find((x) => x.id === oid)
  assert.equal((await read()).refund.decision, 'needCheck')
  assert(!('reviewer' in (await read()).refund))
  assert(await premium())
  console.log(
    'PASS frozen refund terms, stale checkout rollback, withdrawal, structured rejection, ownership and key replay',
  )
  const third = await req(p, 'requestRefund', { ...first, key: 'apply3', previous: second.id })
  const q = await req(admin, 'refundQueue', { ...queue, query: oid.slice(-8) })
  assert.equal(q.items.length, 1)
  assert.equal(q.stats.cents, 3900)
  await req(admin, 'refundQueue', { ...queue, query: '%' }, 400)
  assert.equal((await req(reviewer, 'refundQueue', { ...queue, filter: 'closed', page: 500 })).count, 2)
  await stop()
  await start()
  assert.equal((await req(reviewer, 'refundQueue', queue)).items[0].id, third.id)
  const approve = { id: third.id, action: 'approve' }
  const results = await Promise.all([
    req(admin, 'decideRefund', approve, [200, 409]),
    req(reviewer, 'decideRefund', approve, [200, 409]),
  ])
  assert(results.some((x) => x.state === 'completed'))
  assert.equal((await req(reviewer, 'decideRefund', approve)).state, 'completed')
  assert.equal((await read()).status, 'refunded')
  assert.equal((await read()).refund.state, 'completed')
  assert(!(await premium()))
  assert.equal((await req(admin, 'panel')).metrics.net, 0)
  assert.equal((await req(admin, 'refundQueue', queue)).stats.open, 0)
  await req(p, 'withdrawRefund', { id: third.id }, 409)
  assert.equal(
    (await req(p, 'requestRefund', { ...first, key: 'apply3', previous: second.id })).state,
    'completed',
  )
  const data = new DatabaseSync(dir + '/island.db')
  assert.equal(
    data.prepare("SELECT count(*) AS n FROM ledger WHERE oid=? AND kind='refund'").get(oid).n,
    1,
  )
  assert.equal(data.prepare("SELECT count(*) AS n FROM audit WHERE op='approveRefund'").get().n, 1)

  await req(p, 'reconcileOrders', { page: 0 }, 403)
  const reconcile = async () => req(reviewer, 'reconcileOrders', { page: 0 })
  const correct = await reconcile()
  assert.equal(correct.count, 2)
  assert.equal(correct.mismatch, 0)
  assert.equal(correct.net, 0)
  data.prepare("UPDATE ledger SET cents=-1800 WHERE oid=? AND kind='refund'").run(oid)
  const mismatch = await reconcile()
  assert.equal(mismatch.net, 2100)
  assert.equal(mismatch.expected, 0)
  assert.equal(mismatch.mismatch, 1)
  assert.equal(mismatch.items[0].issue, 'refund')
  assert.equal((await reconcile()).mismatch, 1)
  data.prepare("UPDATE ledger SET cents=-3900 WHERE oid=? AND kind='refund'").run(oid)
  assert.equal((await reconcile()).mismatch, 0)
  console.log('PASS read-only transaction check flags amount mismatch and excludes non-finance accounts')
  data.close()
  console.log(
    'PASS two reviewers and restart, single approval and ledger entry, reversal of family rights and queue totals',
  )
  await req(admin, 'configureRefundPolicy', { revision: 2, required: true })
  const own = await req(reviewer, 'order', { sku: 'personal', key: 'self', refundRevision: 3 })
  await req(reviewer, 'pay', { oid: own.id })
  let previous = 0
  for (let i = 1; i <= 21; i++) {
    const current = await req(reviewer, 'requestRefund', {
      ...first,
      oid: own.id,
      key: 'q' + i,
      previous,
    })
    previous = current.id
    if (i !== 21) await req(reviewer, 'withdrawRefund', { id: current.id })
  }
  await req(reviewer, 'decideRefund', { id: previous, action: 'approve' }, 403)
  await req(reviewer, 'decideRefund', { id: previous, action: 'decline', decision: 'needCheck' }, 403)
  const paged = await req(admin, 'refundQueue', { ...queue, page: 1, query: own.id, filter: 'all' })
  assert.equal(paged.count, 21)
  assert.equal(paged.items.length, 1)
  await req(admin, 'decideRefund', { id: previous, action: 'approve' })
  console.log('PASS finance cannot approve or decline own order, search across pages')
} finally {
  await stop()
  rmSync(dir, { recursive: true, force: true })
}
// Simulate a provider losing a receipt, a failed ledger transaction, a process interruption,
// and a concurrent replay on a completely isolated in-memory test fixture.
const db = new DatabaseSync(':memory:')
upgrade(db)
const run = (sql, ...v) => db.prepare(sql).run(...v)
const one = (sql, ...v) => db.prepare(sql).get(...v)
const rows = (sql, ...v) => db.prepare(sql).all(...v)
const tx = (fn) => {
  db.exec('BEGIN IMMEDIATE')
  try {
    const x = fn()
    db.exec('COMMIT')
    return x
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
function check(x, msg) {
  if (!x) throw Error(msg || 'forbidden')
}
const user = { id: 1, role: 'finance' },
  order = {
    id: 'stub',
    uid: 2,
    cents: 1900,
    mode: 'local',
    status: 'paid',
    review: 1,
    reference: 'local-stub',
  }
run("INSERT INTO users(id,role,minor) VALUES(1,'finance',0),(2,'student',0)")
run("INSERT INTO orders(id,uid,status,cents) VALUES('stub',2,'paid',1900)")
run("INSERT INTO channels VALUES('stub','local','local-stub')")
let clock = 1,
  calls = 0
const gate = Promise.withResolvers()
const desk = refundDesk({
  one,
  rows,
  run,
  tx,
  now: () => clock,
  check,
  audit: () => {},
  cfg: () => {},
  config: () => {},
  readOrder: () => order,
  num: (x) => x,
  str: (x) => x,
  gateway: {
    mode: 'local',
    transact: async (o, op, reference) => {
      assert.equal(op, 'refund')
      assert.equal(reference, 'local-stub')
      assert.equal(o.id, 'stub')
      calls++
      if (calls === 1) throw Error('no confirmation')
      if (calls === 3) await gate.promise
      return { reference }
    },
  },
  settle: (uid, op, oid, ref, cents, id) =>
    tx(() => {
      if (!one("SELECT 1 FROM ledger WHERE oid=? AND kind='refund'", oid)) {
        desk.finish(order, id)
        run('INSERT INTO ledger(oid,kind,cents,at) VALUES(?,?,?,?)', oid, op, -cents, clock)
        if (calls === 2) throw Error('disk unavailable')
      }
    }),
})
const { id } = desk.request({ id: 2 }, { oid: 'stub', key: 'a', reason: 'mistake', previous: 0 })
const decide = (action, attempts) => desk.decide(user, { action, id, attempts, decision: 'other' })
assert.equal((await decide('approve')).state, 'attention')
await assert.rejects(decide('decline'))
assert.equal((await decide('retry', 1)).state, 'attention')
assert.equal(rows('SELECT * FROM ledger').length, 0)
await assert.rejects(decide('retry', 1))
const lost = decide('retry', 2)
await assert.rejects(decide('retry', 3))
clock += 61000
assert.equal(desk.stats().attention, 1)
assert.equal((await decide('retry', 3)).state, 'completed')
gate.resolve()
assert.equal((await lost).state, 'completed')
assert.equal(rows('SELECT * FROM ledger').length, 1)
assert.equal(one('SELECT state FROM refund_requests').state, 'completed')
db.close()
console.log(
  'PASS refund recovery from missing receipt, rolled back ledger, claim timeout and late success',
)
