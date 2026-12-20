import { DatabaseSync } from 'node:sqlite'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const dir = mkdtempSync(tmpdir() + '/privacy-')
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
  const body = {
    name: '个人昵称',
    coins: 134,
    plan: [0, 1, 2],
    seals: [0, 1],
    days: { '2026-02-10': true },
    done: { 0: '2026-02-10' },
    errors: {},
    marks: {},
    items: [1],
    adopt: true,
    home: [3],
    food: 8,
    custom: [],
    films: { 0: 3, 12: 2 },
  }
  await req(kid, 'sync', { version: 0, body, key: 'progress' })
  const purchase = await req(p, 'order', { sku: 'family', key: 'family-test-private-key' })
  await req(p, 'pay', { oid: purchase.id })
  await req(p, 'familyAI', { target: child, tasks: ['explain'] })
  await req(second, 'familyAI', { target: child, tasks: ['explain'] })
  await req(p, 'familyRecording', { target: child, allow: true })
  await req(second, 'familyRecording', { target: child, allow: true })
  const overview = () => req(kid, 'portfolio')
  const current = (await overview()).parents.find((x) => x.id === parent)
  const history = async (user = kid) => (await req(user, 'profileViews', { page: 0 })).items
  const familyData = async (viewer = p) =>
    (await req(viewer, 'relations')).children.find((x) => x.id === child)
  assert.equal((await familyData()).topics, 1)
  assert.equal((await familyData()).days, 1)
  await req(p, 'weekly', { target: child })
  assert.equal((await history()).find((r) => r.scope === 'summary').reads, 2)
  assert.equal((await history()).find((r) => r.scope === 'week').reads, 1)
  const remove = { parent, shared: false, revision: current.revision }
  await req(kid2, 'shareSummary', remove, 409)
  await req(p, 'shareSummary', remove, 403)
  await req(kid, 'shareSummary', { ...remove, shared: '1' }, 400)
  await req(kid, 'shareSummary', remove)
  await req(kid, 'shareSummary', remove, 409)
  const hidden = await familyData()
  for (const k of ['topics', 'days', 'errors']) assert(!(k in hidden))
  assert.equal(hidden.shared, false)
  await req(p, 'weekly', { target: child }, 403)
  assert.equal((await history()).length, 2)
  assert.equal((await familyData(second)).topics, 1)
  assert((await overview()).rights.family)
  assert((await overview()).recording)
  assert.deepEqual((await overview()).ai, ['explain'])
  assert(!(await history(kid2)).some((x) => x.scope === 'week'))
  await stop()
  await start()
  assert(!(await familyData()).shared)
  const old = (await overview()).parents.find((x) => x.id === parent)
  await req(kid, 'unlink', { target: parent, kind: 'family' })
  await bind(p, kid)
  await req(kid, 'shareSummary', { ...remove, revision: old.revision }, 409)
  assert.equal((await familyData()).shared, true)
  assert.equal((await overview()).recording, false)
  console.log(
    'PASS per-parent read access, history, siblings, persisted revocation, rebind revision and separate guardian settings',
  )
  const teach = await create('private_teacher')
  await req(admin, 'access', { target: teach.user.id, role: 'teacher', active: true })
  const teacher = await login('private_teacher')
  const gid = (await req(admin, 'createClass', { target: teach.user.id, label: '岬角一班' })).id
  await bind(teacher, kid, 'class', gid)
  await req(teacher, 'assign', { gid, label: '星期三作业', topic: 0 })
  const { id: wid } = (await req(kid, 'work'))[0]
  await req(kid, 'submit', { wid, answer: 'goes' })
  await req(teacher, 'class', { gid })
  await req(admin, 'class', { gid })
  const records = await history()
  assert.deepEqual(
    records
      .filter((x) => x.scope === 'class')
      .map((x) => x.role)
      .sort(),
    ['admin', 'teacher'],
  )
  const enrollment = (await overview()).groups[0]
  assert.equal(enrollment.instructor, 'private_teacher')
  await req(kid, 'leave', { gid, target: child, revisions: { [child]: 'stale' } }, 409)
  await req(kid, 'leave', { gid, target: child, revisions: { [child]: enrollment.revision } })
  assert.deepEqual((await overview()).groups, [])
  assert.equal((await req(teacher, 'class', { gid })).students.length, 0)
  assert.deepEqual(await history(), records)
  const code = (await req(kid, 'recoveryCode', { password })).code
  await req(p, 'exportPortfolio', { password, target: child }, 403)
  await req(kid, 'exportPortfolio', { password: 'wrong-password' }, 403)
  const memo = await req(kid, 'exportPortfolio', { password })
  assert.deepEqual(memo.profile.body, body)
  assert.equal(memo.homework.length, 1)
  assert.equal(memo.homework[0].label, '星期三作业')
  assert.equal(memo.topics[0].title, '一般现在时')
  assert.equal(memo.orders.length, 0)
  assert.equal(memo.memberships.shared, true)
  for (const privateValue of [
    code,
    kid.token,
    password,
    'sibling',
    'buyer',
    'parent2',
    'private_teacher',
    'family-test-private-key',
    'profile_namespace',
    'transaction',
  ])
    assert(!JSON.stringify(memo).includes(privateValue))
  const other = await req(p, 'exportPortfolio', { password })
  assert.equal(other.orders[0].status, 'paid')
  assert(!JSON.stringify(other).includes('family-test-private-key'))
  assert(!JSON.stringify(other).includes('个人昵称'))
  assert(!JSON.stringify(other).includes('星期三作业'))
  console.log(
    'PASS membership and personal archive after departure, teacher access ends, family and credential isolation',
  )
  const another = await login('child')
  const next = 'next-password-for-testing'
  const codeToRevoke = (await req(kid, 'code', { kind: 'family' })).code
  await req(kid, 'changePassword', { password, next: password }, 400)
  await req(kid, 'changePassword', { password, next: 'short' }, 400)
  await req(kid, 'changePassword', { password: 'wrong-old-password', next }, 403)
  const attempts = await Promise.all([
    req(kid, 'changePassword', { password, next }, [200, 401]),
    req(another, 'changePassword', { password, next }, [200, 401]),
  ])
  assert.equal(attempts.filter((x) => x.changed).length, 1)
  await req(kid, 'me', {}, 401)
  await req(another, 'me', {}, 401)
  await req(null, 'login', { login: 'child', password }, 401)
  await req(null, 'recover', { login: 'child', code, password }, 403)
  await req(p, 'bind', { code: codeToRevoke }, 403)
  const logged = await req(null, 'login', { login: 'child', password: next })
  assert.deepEqual((await req(logged, 'me')).state.body, body)
  assert.equal((await req(logged, 'mySubmissions')).items.length, 1)
  const db = new DatabaseSync(dir + '/island.db')
  db.prepare("UPDATE study_views SET day='2001-01-01' WHERE child=? AND scope='class'").run(child)
  assert(!(await history(logged)).some((x) => x.scope === 'class'))
  await stop()
  await start()
  assert.equal(db.prepare("SELECT count(*) AS n FROM study_views WHERE day='2001-01-01'").get().n, 0)
  await req(logged, 'erase', { confirm: 'child', password: next })
  for (const t of [
    'study_views',
    'class_entry',
    'work_answers',
    'family_sharing',
    'family_recording',
    'submission',
  ])
    assert.equal(db.prepare('SELECT count(*) AS n FROM ' + t + ' WHERE child=?').get(child).n, 0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM state WHERE uid=?').get(child).n, 0)
  db.close()
  console.log(
    'PASS racing password changes, all sessions and recovery revoked, learning retained, access history cutoff and erasure',
  )
} finally {
  await stop()
  rmSync(dir, { recursive: true, force: true })
}
