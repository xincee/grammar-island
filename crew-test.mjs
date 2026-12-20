import { DatabaseSync } from 'node:sqlite'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const dir = mkdtempSync(tmpdir() + '/crew-')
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
  const base = { kind: 'family', target: child, script: 0, mode: 'words', goal: 1, key: 'new-crew-f01' }
  const challenge = (who, opts = {}, code = 200) => req(who, 'crewCreate', { ...base, ...opts }, code)
  const answer = (who, id, a, b, code = 200) => req(who, 'crewAnswer', { id, a, b }, code)
  const detail = (who, id, code = 200) => req(who, 'crewDetails', { id }, code)
  const send = (who, id, goal, code = 200) => req(who, 'crewReply', { id, goal }, code)
  const inbox = async (who) => (await req(who, 'crewInbox')).items
  const [{ id }, dupe] = await Promise.all([challenge(p), challenge(p)])
  assert.equal(id, dupe.id)
  assert.equal((await inbox(kid)).length, 1)
  await challenge(p, { goal: 2 }, 409)
  await challenge(kid, {}, 403)
  for (const opts of [
    { mode: 'chat' },
    { goal: 3 },
    { goal: 4 },
    { script: -1 },
    { script: '0' },
    { key: '??' },
  ])
    await challenge(p, opts, 400)
  for (const stranger of [admin, second, kid2]) {
    await detail(stranger, id, 403)
    await answer(stranger, id, 0, 1, 403)
    await req(stranger, 'crewClose', { id }, 403)
  }
  await send(kid, id, 2, 403)
  await answer(p, id, 0, 1, 409)
  await answer(kid, id, 0, '1', 400)
  await answer(kid, id, -1, 0, 400)
  assert.equal((await answer(kid, id, 2, 1)).code, -1)
  assert.equal((await answer(kid, id, 0, 3)).code, -2)
  assert.equal((await answer(kid, id, 1, 1)).code, -3)
  assert.equal((await answer(kid, id, 1, 0)).code, 2)
  await stop()
  await start()
  assert.deepEqual((await detail(p, id)).counts, { '-1': 1 })
  assert.equal((await detail(kid, id)).tried, 64 | 128 | 256 | 2)
  const result = await Promise.all([answer(kid, id, 0, 1), answer(kid, id, 0, 1)])
  assert(result.every((x) => x.success))
  await answer(kid, id, 1, 0, 409)
  await send(kid, id, 1, 400)
  await send(kid, id, 2)
  await send(kid, id, 2)
  await answer(p, id, 1, 1, 400)
  assert(!(await answer(p, id, 0, 1)).success)
  assert((await answer(p, id, 1, 0)).success)
  assert((await detail(kid, id)).reverseDone)
  assert.equal((await detail(p, id)).completed, 1)
  assert.equal((await req(kid, 'me')).state.version, 0)
  const view = (await req(kid, 'profileViews', { page: 0 })).items
  assert(view.some((x) => x.name === 'buyer' && x.scope === 'summary'))
  console.log(
    'PASS trusted co-directing, isolated users, case diagnostics, first answer persistence, idempotent issue and reversed family exchange',
  )
  const other = await challenge(p, { key: 'new-crew-f02' })
  const share = async (shared) => {
    const { revision } = (await req(kid, 'portfolio')).parents.find((x) => x.id === parent)
    await req(kid, 'shareSummary', { parent, shared, revision })
  }
  await share(false)
  await detail(p, id, 403)
  await detail(kid, other.id, 403)
  await challenge(p, {}, 403)
  assert((await detail(kid, id)).archival)
  await share(true)
  await detail(p, id, 403)
  await challenge(p, {}, 409)
  const newJob = (await challenge(p, { key: 'new-crew-f03', script: 5, goal: 16 })).id
  await answer(kid, newJob, 1, 1)
  await send(kid, newJob, 2)
  await send(kid, newJob, 4, 409)
  await req(kid, 'unlink', { target: parent, kind: 'family' })
  await bind(p, kid)
  await detail(p, newJob, 403)
  assert.equal((await inbox(p)).length, 0)
  assert.equal((await inbox(kid)).length, 2)
  console.log(
    'PASS pause and re-enable, unlink and rebind never reopen old participation; personal takes retained',
  )
  const staff = async (loginName) => {
    const start = await create(loginName)
    await req(admin, 'access', { target: start.user.id, role: 'teacher', active: true })
    return login(loginName)
  }
  const teacher = await staff('instructor1'),
    next = await staff('instructor2')
  const gid = (await req(admin, 'createClass', { label: '帆船班', target: teacher.user.id })).id
  const classJob = {
    target: gid,
    kind: 'class',
    key: 'school-studio-001',
    script: 9,
    mode: 'scene',
    goal: 4,
  }
  await challenge(teacher, classJob, 409)
  await bind(teacher, kid, 'class', gid)
  await bind(teacher, kid2, 'class', gid)
  await challenge(next, classJob, 403)
  await challenge(admin, classJob, 403)
  const job = (await challenge(teacher, classJob)).id
  const third = await create('newmember')
  await bind(teacher, third, 'class', gid)
  await detail(third, job, 403)
  await answer(kid, job, 0, 1)
  await answer(kid2, job, 1, 0)
  await send(kid2, job, 2, 403)
  const stats = await detail(teacher, job)
  assert.deepEqual(stats.counts, { 2: 1, 4: 1 })
  assert.equal(stats.started, 2)
  assert.equal(stats.total, 2)
  assert.equal(stats.completed, 1)
  assert(!JSON.stringify(stats).includes('sibling'))
  assert(!(await detail(kid2, job)).counts)
  const history = async (student) =>
    (await req(student, 'profileViews', { page: 0 })).items.some(
      (x) => x.name === 'instructor1' && x.scope === 'class',
    )
  assert(!(await history(third)))
  assert(await history(kid))
  await req(kid, 'leave', { target: child, gid })
  await bind(teacher, kid, 'class', gid)
  assert.equal((await detail(teacher, job)).total, 1)
  assert.equal((await detail(kid, job)).archival, 1)
  await answer(kid, job, 1, 0, 403)
  await req(admin, 'reassign', {
    gid,
    previous: teacher.user.id,
    target: next.user.id,
    login: 'instructor2',
  })
  await detail(teacher, job, 403)
  await detail(next, job, 403)
  await req(admin, 'reassign', {
    gid,
    previous: next.user.id,
    target: teacher.user.id,
    login: 'instructor1',
  })
  await detail(teacher, job, 403)
  assert.equal((await detail(kid2, job)).archival, 1)
  const dl = await req(kid, 'exportPortfolio', { password })
  assert.equal(dl.collaborations.length, 3)
  assert.equal(dl.collaborations.at(-1).first, 2)
  for (const f of ['sibling', '帆船班', 'instructor1', 'buyer']) assert(!JSON.stringify(dl).includes(f))
  console.log(
    'PASS class snapshot excludes late members, aggregate results, real read scope, permanent departure/teacher handover isolation and personal export',
  )
  const closed = (await challenge(teacher, { ...classJob, key: 'school-studio-002' })).id
  await req(teacher, 'crewClose', { id: closed })
  await answer(kid, closed, 1, 0, 409)
  assert(!(await detail(teacher, closed)).open)
  const expires = (await challenge(teacher, { ...classJob, key: 'school-studio-003' })).id
  const db = new DatabaseSync(dir + '/island.db')
  db.prepare('UPDATE crew_jobs SET ends=1 WHERE id=?').run(expires)
  await answer(kid, expires, 1, 0, 409)
  assert(!(await detail(kid, expires)).open)
  await req(kid, 'erase', { password, confirm: 'child' })
  assert.equal(db.prepare('SELECT count(*) AS n FROM crew_seats WHERE child=?').get(child).n, 0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM crew_access WHERE child=?').get(child).n, 0)
  assert(!db.prepare('PRAGMA foreign_key_check').get())
  db.close()
  console.log('PASS studio closure, expiry, account deletion, foreign key integrity')
} finally {
  await stop()
  rmSync(dir, { recursive: true, force: true })
}
