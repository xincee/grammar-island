import { DatabaseSync } from 'node:sqlite'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createServer } from 'node:http'
import assert from 'node:assert/strict'
import { once } from 'node:events'
const dir = mkdtempSync(tmpdir() + '/island-'),
  password = 'test-pass-1234'
let hits = [],
  messages = []
let gate
const stub = createServer(async (req, res) => {
  let s = ''
  for await (const chunk of req) s += chunk
  hits.push(JSON.parse(s).model)
  messages.push(JSON.parse(s).messages)
  if (gate) {
    gate.ready.resolve()
    await gate.release.promise
  }
  if (req.url === '/fail') {
    res.writeHead(503)
    return res.end()
  }
  res.end(JSON.stringify({ choices: [{ message: { content: '语法测试反馈' } }] }))
}).listen(0, '127.0.0.1')
await once(stub, 'listening')
const mock = 'http://127.0.0.1:' + stub.address().port
let url
let service
async function start() {
  service = spawn(process.execPath, ['server.mjs'], {
    env: {
      ...process.env,
      ALIPAY_SANDBOX_CONFIG: '',
      HOST: '127.0.0.1',
      ADMIN_PASSWORD: password,
      DATA: dir,
      TEST_PAY: '1',
      PORT: '0',
      MODEL_ENDPOINTS: JSON.stringify({
        OVERSEAS: { zone: 'global', url: mock + '/overseas' },
        CN: { zone: 'cn', url: mock + '/cn' },
        FAIL: { zone: 'local', url: mock + '/fail' },
        LOCAL: { zone: 'local', url: mock + '/local' },
      }),
    },
    stdio: ['ignore', 'pipe', 'inherit', 'ipc'],
  })
  const [{ port }] = await Promise.race([
    once(service, 'message'),
    once(service, 'exit').then(() => {
      throw Error('startup failed')
    }),
  ])
  url = 'http://127.0.0.1:' + port
}
async function stop() {
  service.kill()
  await once(service, 'exit')
}
async function req(user, op, p = {}, want = 200) {
  let r = await fetch(url + '/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (user?.token || '') },
      body: JSON.stringify({ op, ...p }),
    }),
    x = await r.json()
  assert.equal(r.status, want, op + ' ' + JSON.stringify(x).slice(0, 150))
  return x
}
const register = (login, role = 'student', minor = false) =>
  req(null, 'register', { login, password, role, minor, accept: true })
try {
  await start()
  let admin = await req(null, 'login', { login: 'admin', password }),
    a = await register('alice'),
    b = await register('bob'),
    parent = await register('mum', 'parent'),
    teacher = await register('teach'),
    school = await register('school')
  for (let [role, x] of [
    ['teacher', teacher],
    ['school', school],
  ]) {
    await req(admin, 'access', { target: x.user.id, active: true, role })
    let r = await req(null, 'login', { login: x.user.login, password })
    Object.assign(x, r)
  }
  await req(a, 'panel', {}, 403)
  await req(
    null,
    'register',
    { role: 'parent', login: 'youngparent', password, minor: true, accept: true },
    400,
  )
  await req(a, 'directory', { query: '', page: 0 }, 403)
  const directory = await req(admin, 'directory', { query: 'ALIC', page: 999 })
  assert.equal(directory.page, 0)
  assert.deepEqual(
    directory.people.map((x) => x.login),
    ['alice'],
  )
  assert(!('pass' in directory.people[0]))
  assert.equal((await req(admin, 'directory', { query: '_', page: 0 })).count, 0)
  console.log('PASS account search, directory permissions and guardian age gate')
  let gid = (await req(school, 'createClass', { label: '甲校 1 班', target: teacher.user.id })).id
  const pendingLink = async (student) => (await req(student, 'relations')).requests[0]
  const decide = async (student, approve = true) =>
    req(student, 'resolveLink', { target: (await pendingLink(student)).id, approve })
  await req(parent, 'bind', await req(a, 'code', { kind: 'family' }))
  const deniedLink = (await pendingLink(a)).id
  await req(parent, 'weekly', { target: a.user.id }, 403)
  await req(b, 'resolveLink', { target: deniedLink, approve: true }, 409)
  await decide(a, false)
  await req(a, 'resolveLink', { target: deniedLink, approve: true }, 409)
  assert.equal((await req(parent, 'relations')).children.length, 0)
  await req(parent, 'bind', await req(a, 'code', { kind: 'family' }))
  const expired = (await pendingLink(a)).id
  const expiryDb = new DatabaseSync(dir + '/island.db')
  expiryDb.prepare('UPDATE link_requests SET expires=0 WHERE id=?').run(expired)
  expiryDb.close()
  await req(a, 'resolveLink', { target: expired, approve: true }, 409)
  assert.equal(await pendingLink(a), undefined)
  console.log('PASS pending family privacy, account isolation, rejection, replay and expiry')
  for (let child of [a, b]) {
    for (let [kind, person] of [
      ['family', parent],
      ['class', teacher],
    ]) {
      let code = (await req(child, 'code', { kind })).code
      await req(person, 'bind', { gid, code })
      await req(person, 'bind', { gid, code }, 403)
      const invitation = await pendingLink(child)
      assert.equal(invitation.kind, kind)
      if (kind === 'class') {
        assert.equal(invitation.teacherName, 'teach')
        assert.equal(invitation.label, '甲校 1 班')
        assert(!(await req(teacher, 'class', { gid })).students.some((x) => x.id === child.user.id))
      }
      await decide(child)
      await req(child, 'resolveLink', { target: invitation.id, approve: true }, 409)
    }
  }
  await req(parent, 'class', { gid }, 403)
  await req(school, 'schools', { page: 0, query: '' }, 403)
  const accessList = await req(admin, 'schools', { page: 100, query: 'school' })
  assert.deepEqual(
    accessList.items.map((x) => x.id),
    [school.user.id],
  )
  assert.equal(accessList.page, 0)
  const owner = school.user.id
  let planRevision = (await req(school, 'schoolPlan')).plan.revision
  const changePlan = async (fields, want = 200) => {
    const res = await req(
      admin,
      'configureSchool',
      {
        target: owner,
        capacity: 2,
        enabled: true,
        through: '2099-12-31',
        revision: planRevision,
        ...fields,
      },
      want,
    )
    if (want === 200) planRevision = res.revision
  }
  const grants = () => ({ gid, ids: [a.user.id, b.user.id], grant: true, planRevision })
  assert.equal((await req(school, 'schoolPlan')).plan.active, false)
  await req(school, 'license', grants(), 409)
  for (const user of [school, a, parent, teacher])
    await req(user, 'configureSchool', { target: owner }, 403)
  for (const user of [a, parent, teacher]) await req(user, 'schoolPlan', { target: owner }, 403)
  assert.deepEqual((await req(school, 'schoolPlan')).history, [])
  await req(school, 'schoolPlan', { target: admin.user.id }, 403)
  await changePlan({ capacity: 0 }, 400)
  await changePlan({ through: '2099-02-29' }, 400)
  await changePlan({ capacity: 1 })
  await changePlan({ revision: planRevision - 1 }, 409)
  await req(school, 'license', grants(), 409)
  assert.equal((await req(school, 'schoolPlan')).plan.used, 0)
  const raced = await Promise.all(
    [a, b].map(
      async (user) =>
        (
          await fetch(url + '/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + school.token },
            body: JSON.stringify({ op: 'license', ...grants(), ids: [user.user.id] }),
          })
        ).status,
    ),
  )
  assert.deepEqual(raced.sort(), [200, 409])
  const licensed = (await req(school, 'class', { gid })).students.find((x) => x.licensed).id
  const enrolled = licensed === a.user.id ? a : b
  const secondGroup = (await req(school, 'createClass', { label: '甲校 2 班', target: teacher.user.id }))
    .id
  await req(teacher, 'bind', { gid: secondGroup, ...(await req(enrolled, 'code', { kind: 'class' })) })
  await decide(enrolled)
  await req(school, 'license', { ...grants(), gid: secondGroup, ids: [licensed] })
  assert.equal((await req(school, 'schoolPlan')).plan.used, 1)
  assert.deepEqual((await req(enrolled, 'me')).rights.schools, [gid, secondGroup])
  await req(enrolled, 'leave', { gid: secondGroup, target: licensed })
  assert.equal((await req(school, 'schoolPlan')).plan.used, 1)
  await changePlan({ through: '2098-12-31' })
  await req(school, 'license', { ...grants(), planRevision: planRevision - 1 }, 409)
  await req(school, 'license', grants())
  await changePlan({ capacity: 1 }, 409)
  assert.equal((await req(b, 'me')).schoolBenefits[0].through, '2098-12-31')
  await changePlan({ enabled: false })
  assert.deepEqual((await req(a, 'me')).rights.schools, [])
  assert.equal((await req(school, 'schoolPlan')).plan.used, 2)
  await req(school, 'license', grants(), 409)
  await changePlan({ through: null })
  assert.equal((await req(a, 'me')).schoolBenefits[0].through, null)
  const expiryContract = new DatabaseSync(dir + '/island.db')
  expiryContract
    .prepare("UPDATE school_contracts SET through='2000-01-01' WHERE owner=? AND revision=?")
    .run(owner, planRevision)
  expiryContract.close()
  await req(b, 'practice', {}, 403)
  assert.equal((await req(school, 'schoolPlan')).plan.active, false)
  await changePlan({ through: null })
  assert.equal((await req(admin, 'schoolPlan', { target: owner })).history[0].revision, planRevision)
  console.log(
    'PASS school contract roles, whole-batch rollback, last-seat contention, same-school deduplication, expiry, pause and renewal',
  )
  await req(teacher, 'assign', { gid, label: '基础', topic: 0 })
  let work = (await req(a, 'work'))[0]
  assert.equal((await req(a, 'submit', { wid: work.id, answer: 'goes' })).correct, 1)
  assert.equal((await req(teacher, 'class', { gid })).students.length, 2)
  assert.equal((await req(parent, 'relations')).children.length, 2)
  console.log('PASS roles, invites, roster, submissions')
  let order = await req(parent, 'order', { sku: 'family', key: 'one' })
  for (let i = 0; i < 2; i++) await req(parent, 'pay', { oid: order.id })
  assert.equal((await req(admin, 'panel')).metrics.net, 3900)
  let rules = ['CN', 'FAIL', 'LOCAL'].map((provider) => ({
    task: 'essay',
    zone: provider === 'CN' ? 'cn' : 'local',
    model: provider,
    provider,
    cost: 3,
  }))
  await req(admin, 'models', { rules, limit: 1, budget: 3 })
  await req(a, 'ai', { task: 'essay', text: 'I walk yesterday.', key: 'a1' })
  assert.deepEqual(hits, ['FAIL', 'LOCAL'])
  const firstUsage = (await req(admin, 'panel')).ai.usage
  assert.deepEqual(
    [firstUsage.attempts, firstUsage.points, firstUsage.failed, firstUsage.successful],
    [2, 6, 1, 1],
  )
  console.log('PASS platform includes failed fallback attempts in point totals')
  await req(a, 'ai', { task: 'essay', text: 'Hello', key: 'a2' }, 429)
  console.log('PASS model policy, fallback and quota (mock)')
  for (let i = 0; i < 2; i++) await req(a, 'leave', { target: a.user.id, gid })
  assert.equal((await req(teacher, 'class', { gid })).students.length, 1)
  assert.deepEqual((await req(a, 'me')).rights, { personal: false, family: true, schools: [] })
  assert.deepEqual((await req(b, 'me')).rights.schools, [gid])
  await req(a, 'submit', { wid: work.id, answer: 'goes' }, 403)
  const archived = await req(a, 'mySubmissions')
  assert.equal(archived.items[0].answer, 'goes')
  assert.equal(archived.items[0].correct, 1)
  assert.deepEqual((await req(teacher, 'mySubmissions', { target: a.user.id })).items, [])
  assert.deepEqual((await req(b, 'mySubmissions', { target: a.user.id })).items, [])
  console.log('PASS student retains assignment review after departure with account isolation')
  await req(teacher, 'bind', { gid, ...(await req(a, 'code', { kind: 'class' })) })
  await decide(a)
  assert.deepEqual(
    (await req(teacher, 'class', { gid })).students.find((x) => x.id === a.user.id).work,
    [],
  )
  assert.deepEqual(await req(a, 'work'), [])
  await req(a, 'submit', { wid: work.id, answer: 'goes' }, 403)
  assert.equal((await req(a, 'mySubmissions')).items[0].correct, 1)
  await req(a, 'leave', { gid, target: a.user.id })
  console.log(
    'PASS rejoining a class never grants staff access to an earlier enrollment or reopens archived work',
  )
  const assignment = { wid: work.id }
  await req(a, 'retryWork', assignment, 403)
  await req(b, 'retryWork', assignment, 409)
  await req(b, 'submit', { ...assignment, answer: 'invalid' }, 400)
  assert.equal((await req(b, 'submit', { ...assignment, answer: 'go' })).correct, 0)
  assert.equal((await req(b, 'submit', { ...assignment, answer: 'goes' })).correct, 0)
  const retry = await req(b, 'retryWork', assignment)
  assert(retry.options.includes('rides') && !retry.answer)
  const wrong = { ...assignment, attempt: retry.attempt, answer: 'ride' }
  assert.equal((await req(b, 'correctWork', wrong)).correct, 0)
  await req(b, 'correctWork', wrong, 409)
  const secondTry = await req(b, 'retryWork', assignment)
  assert.equal(secondTry.question, work.q)
  const right = { ...assignment, attempt: secondTry.attempt, answer: 'goes' }
  assert.equal((await req(b, 'correctWork', right)).correct, 1)
  await req(b, 'correctWork', right, 409)
  const corrected = (await req(b, 'mySubmissions')).items[0]
  assert.equal(corrected.selected, 'go')
  assert.equal(corrected.last.selected, 'goes')
  assert.equal(corrected.fixed, 1)
  assert.equal(corrected.correct, 0)
  const grade = (await req(teacher, 'class', { gid })).students[0].work[0]
  assert.equal(grade.fixed, 1)
  assert.equal(grade.retries, 2)
  assert.equal(grade.correct, 0)
  await req(teacher, 'assign', { gid, topic: 1, label: '第二次练习' })
  console.log(
    'PASS immutable first answer, alternate remediation, invalid and stale submissions, teacher results',
  )

  let young = await register('junior', 'student', true)
  const prompts = {
    explain: 'Why is it he walks?',
    essay: 'Last year I visit a beach.',
    talk: 'Can I buy a ticket?',
    speech: 'What time is the next boat?',
  }
  const configs = Object.keys(prompts).flatMap((task) =>
    ['OVERSEAS', 'CN', 'LOCAL'].map((provider) => ({
      provider,
      zone: { OVERSEAS: 'global', CN: 'cn', LOCAL: 'local' }[provider],
      task,
      cost: 1,
      model: provider,
    })),
  )
  await req(admin, 'models', { policyVersion: 1, rules: configs, limit: 20, budget: 20, global: true })
  const familyGrant = { target: young.user.id, tasks: Object.keys(prompts) }
  const initialHits = hits.length
  await req(young, 'ai', { task: 'essay', text: 'A test.', key: 'before' }, 403)
  await req(parent, 'familyAI', familyGrant, 403)
  const linkParent = async (who) => {
    await req(who, 'bind', { code: (await req(young, 'code', { kind: 'family' })).code })
    await decide(young)
  }
  const recordGrant = { target: young.user.id, allow: true }
  const canRecord = async () => (await req(young, 'recordingPermission')).allowed
  assert.equal(await canRecord(), false)
  assert.equal((await req(a, 'recordingPermission')).allowed, true)
  await req(parent, 'familyRecording', recordGrant, 403)
  await linkParent(parent)
  await req(young, 'familyRecording', recordGrant, 403)
  await req(parent, 'familyRecording', { ...recordGrant, allow: 'yes' }, 400)
  assert.equal((await req(parent, 'familyRecording', recordGrant)).allowed, true)
  assert.deepEqual((await req(young, 'aiPermissions')).tasks, [])
  await req(young, 'familyAI', familyGrant, 403)
  await req(parent, 'familyAI', { ...familyGrant, tasks: ['essay'] })
  await req(young, 'ai', { task: 'speech', text: 'Hello', key: 'noSpeech' }, 403)
  const otherParent = await register('otherparent', 'parent')
  await linkParent(otherParent)
  assert.equal(await canRecord(), false)
  await req(parent, 'familyRecording', recordGrant)
  assert.equal(await canRecord(), false)
  await req(otherParent, 'familyRecording', recordGrant)
  assert.equal(await canRecord(), true)
  await req(parent, 'familyRecording', { ...recordGrant, allow: false })
  assert.equal(await canRecord(), false)
  await req(parent, 'familyRecording', recordGrant)
  assert.deepEqual((await req(young, 'aiPermissions')).tasks, [])
  await req(parent, 'familyAI', familyGrant)
  await req(otherParent, 'familyAI', { ...familyGrant, tasks: ['explain'] })
  assert.deepEqual((await req(young, 'aiPermissions')).tasks, ['explain'])
  await req(young, 'unlink', { target: otherParent.user.id, kind: 'family' })
  assert.equal(await canRecord(), false)
  await req(otherParent, 'familyRecording', recordGrant, 403)
  console.log(
    'PASS local recording defaults off for minors, separate from AI, all parents required and relationship change resets',
  )
  await req(otherParent, 'familyAI', familyGrant, 403)
  assert.deepEqual((await req(young, 'aiPermissions')).tasks, [])
  assert.equal(hits.length, initialHits)
  await req(parent, 'familyAI', familyGrant)
  console.log('PASS default-off minor AI, separate permissions, guardian intersection and unlink reset')
  for (let [task, text] of Object.entries(prompts)) {
    let before = hits.length
    let response = await req(young, 'ai', { task, text, key: task, allowGlobal: true })
    assert.equal(response.model, 'CN')
    assert.equal(messages.at(-1)[1].content, text)
    assert.match(
      messages.at(-1)[0].content,
      { essay: /作文/, speech: /转写/, talk: /对话/, explain: /语法/ }[task],
    )
    await req(young, 'ai', { task, text, key: task }, 409)
    assert.equal(hits.length, before + 1)
  }
  let n = hits.length
  await req(young, 'ai', { task: 'essay', text: 'Contact user@example.org', key: 'private' }, 400)
  assert.equal(hits.length, n)
  assert.equal((await req(a, 'ai', { task: 'essay', text: 'Hello', key: 'adult' })).model, 'CN')
  assert.equal(
    (await req(a, 'ai', { task: 'essay', text: 'Hello', key: 'adult2', allowGlobal: true })).model,
    'OVERSEAS',
  )
  assert.equal(
    (await req(b, 'ai', { task: 'essay', text: 'Hello', key: 'school', allowGlobal: true })).model,
    'LOCAL',
  )
  console.log(
    'PASS four AI role prompts, minor and school restrictions, personal data filter, consent and replay (loopback only)',
  )
  for (let i = 0; i < 2; i++) await req(parent, 'refund', { oid: order.id })
  assert.equal((await req(admin, 'panel')).metrics.net, 0)
  for (const role of ['ops', 'finance', 'editor']) {
    const user = await register('qa_' + role)
    await req(admin, 'access', { target: user.user.id, role, active: true })
    const staff = await req(null, 'login', { login: 'qa_' + role, password })
    const panel = await req(staff, 'panel')
    if (role === 'finance') {
      const daily = await req(staff, 'financeDaily', { days: 7 })
      assert.equal(daily.rows.length, 7)
      for (const k of ['paid', 'refund'])
        assert.equal(
          daily.rows.reduce((sum, r) => sum + r[k], 0),
          3900,
        )
      await req(staff, 'financeDaily', { days: 365 }, 400)
    } else {
      assert.equal(panel.metrics.net, null)
      assert.deepEqual(panel.orders, [])
      await req(staff, 'financeDaily', { days: 7 }, 403)
    }
  }
  console.log('PASS finance role isolation and refund aggregation')
  assert.equal((await req(a, 'me')).rights.family, false)
  await req(a, 'practice', {}, 403)
  assert.equal((await req(b, 'practice')).length, 48)
  const newTeacher = await register('newteacher')
  await req(admin, 'access', { target: newTeacher.user.id, role: 'teacher', active: true })
  const successor = await req(null, 'login', { login: 'newteacher', password })
  const change = { gid, previous: teacher.user.id, target: successor.user.id, login: 'newteacher' }
  await req(teacher, 'reassign', change, 403)
  await req(school, 'reassign', { ...change, login: 'wrong' }, 400)
  await req(teacher, 'bind', { gid, code: (await req(a, 'code', { kind: 'class' })).code })
  const staleLink = (await pendingLink(a)).id
  await req(school, 'reassign', change)
  await req(a, 'resolveLink', { target: staleLink, approve: true }, 409)
  console.log('PASS class request invalidated on teacher handover')
  await req(school, 'reassign', change, 409)
  await req(teacher, 'class', { gid }, 403)
  await req(teacher, 'assign', { gid, topic: 0, label: '不可发布' }, 403)
  assert.deepEqual(
    (await req(successor, 'class', { gid })).students.map((s) => s.id),
    [b.user.id],
  )
  const junior = await register('juniorqa', 'student', true)
  await req(admin, 'access', { target: junior.user.id, role: 'school', active: true }, 400)
  console.log('PASS teacher handover, stale request, former teacher cutoff and minor role restriction')
  await req(admin, 'access', { target: teacher.user.id, role: 'student', active: true })
  await req(teacher, 'class', { gid }, 401)
  let former = await req(null, 'login', { login: 'teach', password })
  await req(former, 'class', { gid }, 403)
  await req(former, 'assign', { gid, label: '旧权限', topic: 0 }, 403)
  let invitation = await req(a, 'code', { kind: 'class' })
  await req(former, 'bind', { gid, code: invitation.code }, 403)
  console.log('PASS role revocation and membership gating')
  console.log('PASS transfers, entitlement isolation, payment and refund replay')
  let x = await req(a, 'duel')
  assert(x.waiting)
  let game = await req(b, 'duel')
  assert.equal((await req(a, 'duel')).id, game.id)
  await req(a, 'duel', { gid: game.id, answer: game.options[0] })
  await stop()
  await start()
  let finish = await req(b, 'duel', { gid: game.id, answer: 'wrong' })
  assert(finish.done)
  assert.equal((await req(b, 'duel', { gid: game.id, answer: game.options[1] })).mine, 0)
  console.log('PASS server restart, two-player match and single settlement')
  const matchReport = { gid: game.id, target: parent.user.id, reason: '核查本局' }
  await req(parent, 'report', matchReport, 403)
  await req(a, 'report', matchReport)
  await req(a, 'report', matchReport)
  const linked = (await req(admin, 'panel')).cases.filter((row) => row.gid === game.id)
  assert.equal(linked.length, 1)
  assert.equal(linked[0].target, b.user.id)
  assert.equal(linked[0].mine, finish.other)
  const ruling = { target: linked[0].id, decision: 'insufficient', note: '测试内部审核依据' }
  await req(b, 'moderate', ruling, 403)
  await req(a, 'reviewQueue', { status: 'open' }, 403)
  await req(admin, 'moderate', { ...ruling, note: '  ' }, 400)
  await req(admin, 'moderate', { ...ruling, decision: 'bad' }, 400)
  assert.equal((await req(a, 'myReports')).items[0].status, 'open')
  await req(admin, 'moderate', ruling)
  await req(admin, 'moderate', { ...ruling, decision: 'confirmed' }, 409)
  const receipt = (await req(a, 'myReports')).items[0]
  assert.equal(receipt.decision, 'insufficient')
  assert(receipt.closed >= receipt.created)
  assert(!('note' in receipt || 'reviewer' in receipt))
  assert.equal((await req(b, 'myReports', { uid: a.user.id })).items.length, 0)
  assert.equal((await req(admin, 'reviewQueue', { status: 'closed' })).items[0].note, ruling.note)
  console.log('PASS review permissions, stale decisions and private notes')
  assert.equal((await req(admin, 'panel')).cases[0].status, 'closed')
  await req(b, 'bind', await req(a, 'code', { kind: 'friend' }))
  assert.equal((await req(a, 'relations')).friends.length, 1)
  await req(a, 'block', { gid: game.id })
  assert.equal((await req(b, 'relations')).friends.length, 0)
  await req(a, 'bind', await req(b, 'code', { kind: 'friend' }), 403)
  const ack = { ack: game.id }
  for (const player of [a, b, a]) assert((await req(player, 'duel', ack)).waiting)
  assert(!(await req(b, 'rank')).some((r) => r.player === a.user.id))
  await req(a, 'unblock', { target: b.user.id })
  assert((await req(b, 'duel', ack)).id > game.id)
  console.log('PASS verified match reports, deduplication, moderation, mutual exclusion and rematch')
  let body = {
    name: 'alice',
    focusLevel: 'B2',
    placement: { day: '2026-04-01', scores: [3, 2, 3, 1] },
    done: {},
    days: {},
    marks: {},
    errors: {},
    coins: 100,
    items: [],
    custom: [],
    plan: [0, 1, 2],
  }
  await req(a, 'sync', { key: 'bad-radio', version: 0, body: { ...body, radio: { 0: 'text' } } }, 400)
  for (const films of [{ 0: 4 }, { 1: 0 }, { 36: 1 }, { 0: { text: 'x' } }, [], { 2: -1 }, { '01': 1 }])
    await req(a, 'sync', { key: 'bad-film', version: 0, body: { ...body, films } }, 400)
  body.takes = { 0: { '2026-05-03': { id: 0, goal: 2, first: 'subject', done: true } } }
  for (const change of [
    { id: 3 },
    { goal: 8 },
    { first: 'color' },
    { done: 0 },
    { text: 'not permitted' },
  ]) {
    const test = structuredClone(body)
    Object.assign(test.takes[0]['2026-05-03'], change)
    await req(a, 'sync', { key: 'bad-take', version: 0, body: test }, 400)
  }
  const scene = { places: [0, 5, -1, -1, -1, -1], light: 1, stamps: 1 }
  for (const invalid of [
    { ...scene, places: [0, 0, -1, -1, -1, -1] },
    { ...scene, places: [0, 5, 3, -1, -1, -1] },
    { ...scene, stamps: 8 },
    { ...scene, light: 3 },
    { ...scene, text: 'no' },
  ])
    await req(a, 'sync', { key: 'bad-cove', version: 0, body: { ...body, cove: invalid } }, 400)
  body.cove = scene
  body.films = { 0: 3, 5: 63, 35: 15 }
  const otherSpace = (await req(b, 'me')).space
  assert.notEqual(otherSpace, (await req(a, 'me')).space)
  await req(a, 'sync', { key: 'wrong-space', space: otherSpace, body, version: 0 }, 401)
  assert.equal((await req(a, 'me')).state.version, 0)
  console.log('PASS mismatched offline profile rejected before writing')
  let r = await req(a, 'sync', { key: 's1', version: 0, body })
  assert.equal(r.version, 1)
  assert.deepEqual((await req(a, 'me')).state.body.takes, body.takes)
  console.log(
    'PASS individual writing metadata sync excludes raw text, mismatched situations and unknown categories',
  )
  assert.deepEqual((await req(a, 'me')).state.body.cove, scene)
  console.log(
    'PASS cove placements and stamps validated, no unknown decorations, text or duplicated slots',
  )
  assert.deepEqual((await req(a, 'me')).state.body.films, body.films)
  console.log('PASS director endings sync, extra text and invalid bit combinations rejected')
  assert.deepEqual((await req(a, 'me')).state.body.placement.scores, [3, 2, 3, 1])
  await req(
    a,
    'sync',
    {
      key: 'badscore',
      version: 1,
      body: { ...body, placement: { day: '2026-04-01', scores: [4, 1, 3, 1] } },
    },
    400,
  )
  assert.equal((await req(a, 'sync', { key: 's2', version: 0, body })).conflict, true)
  assert.equal((await req(a, 'sync', { key: 's1', version: 0, body })).version, 1)
  await req(admin, 'lesson', {
    v: ['新课', 'New', '教学', '例句', 'I ___', 'am', 'is', 'are', '解析'],
    level: 'A1',
  })
  let item = (await req(admin, 'panel')).lessons[0]
  assert.equal((await req(a, 'me')).lessons.length, 0)
  const reviewer = await req(null, 'login', { login: 'qa_ops', password })
  const first = { target: item.id, live: true, revision: item.revision }
  await req(admin, 'publish', first, 403)
  for (let i = 0; i < 21; i++)
    await req(a, 'report', { target: reviewer.user.id, reason: '测试分页 ' + i })
  const batch = await req(admin, 'reviewQueue', { status: 'open' })
  assert.equal(batch.items.length, 20)
  assert.equal((await req(admin, 'panel')).pendingCases, 21)
  await req(reviewer, 'moderate', { ...ruling, target: batch.items[0].id }, 403)
  const lastPage = await req(admin, 'reviewQueue', { status: 'open', before: batch.next })
  assert.equal(lastPage.items.length, 1)
  assert.equal(lastPage.next, null)
  assert.equal(new Set([...batch.items, ...lastPage.items].map((x) => x.id)).size, 21)
  assert.equal((await req(a, 'myReports', { before: batch.next })).items.length, 2)
  console.log('PASS review conflict exclusion, pending totals and cursor pagination')
  await req(reviewer, 'publish', first)
  const draft = { ...first, v: JSON.parse(item.body), level: 'B1' }
  draft.v[0] = '改版'
  await req(admin, 'lesson', draft)
  const latest = async () => (await req(admin, 'panel')).lessons[0]
  const second = { ...first, revision: (await latest()).revision }
  await req(reviewer, 'publish', first, 409)
  assert.equal((await req(a, 'me')).lessons[0].title, '新课')
  await req(reviewer, 'rejectLesson', { ...second, reason: '补充例句' })
  assert.equal((await latest()).reason, '补充例句')
  await req(reviewer, 'publish', second, 409)
  await req(admin, 'lesson', { ...draft, revision: second.revision })
  const third = { ...first, revision: (await latest()).revision }
  await req(reviewer, 'publish', third)
  assert.equal((await req(a, 'me')).lessons[0].title, '改版')
  await req(admin, 'restoreLesson', { ...third, source: first.revision })
  assert.equal((await req(a, 'me')).lessons[0].title, '改版')
  await req(reviewer, 'publish', { ...first, revision: (await latest()).revision })
  assert.equal((await req(a, 'me')).lessons[0].title, '新课')
  console.log('PASS isolated drafts, independent review, stale revision, rejection and rollback')
  assert.equal((await req(a, 'me')).lessons.length, 1)
  console.log('PASS optimistic concurrency and publication')

  const own = await register('devicesqa')
  const secondLogin = await req(null, 'login', { login: 'devicesqa', password, client: 'Android' })
  const deviceList = await req(own, 'sessions')
  assert.equal(deviceList.length, 2)
  const otherDevice = deviceList.find((x) => !x.current)
  assert.equal(otherDevice.label, 'Android')
  assert(!JSON.stringify(deviceList).includes(secondLogin.token))
  await req(a, 'revokeSession', { device: otherDevice.id }, 403)
  await req(own, 'revokeSession', { device: deviceList.find((x) => x.current).id }, 403)
  await req(secondLogin, 'me')
  await req(own, 'revokeSession', { device: otherDevice.id })
  await req(secondLogin, 'me', {}, 401)
  const thirdLogin = await req(null, 'login', { login: 'devicesqa', password })
  assert.equal((await req(own, 'revokeOthers')).removed, 1)
  await req(thirdLogin, 'sync', {}, 401)
  assert.equal((await req(own, 'sessions')).length, 1)
  console.log('PASS session listing, account isolation, single and bulk revocation')
  const test = await register('temporary')
  const originalSpace = (await req(test, 'me')).space
  const code = (await req(test, 'recoveryCode', { password })).code
  const reset = { code, login: 'temporary', password: 'replacement-98' }
  await req(null, 'recover', reset)
  await req(test, 'me', {}, 401)
  await req(null, 'recover', reset, 403)
  const replacement = await req(null, 'login', reset)
  assert.equal((await req(replacement, 'me')).space, originalSpace)
  await req(replacement, 'erase', { confirm: 'temporary', password: reset.password })
  await req(replacement, 'me', {}, 401)
  await req(young, 'weekly', { target: a.user.id }, 403)
  const week = {
    ...body,
    history: {
      123: {
        day: new Date(Date.now() + 28800000).toISOString().slice(0, 10),
        topic: 0,
        correct: true,
        source: 'lesson',
      },
      124: { day: '2020-01-01', topic: 1, correct: false, source: 'lesson' },
    },
  }
  Object.assign(week.history[123], {
    correct: false,
    variant: true,
    choice: 6,
    edition: 1,
    at: Date.now(),
  })
  week.history[125] = { ...week.history[123], choice: 0, source: 'practicePK' }
  const badChoice = structuredClone(week)
  badChoice.history[123].choice = 5
  await req(a, 'sync', { body: badChoice, key: 'badChoice', version: 1 }, 400)
  const stampDay = week.history[123].day
  week.radio = { 0: 2, 1: 2 }
  week.takes = {
    0: { [stampDay]: { id: 0, goal: 2, first: 'recipient', done: true } },
    1: { [stampDay]: { id: 4, goal: 2, first: 'match', done: true } },
  }
  week.letters = {
    0: { start: null, log: { [stampDay]: { id: 0, result: 'solo' } } },
    1: { start: null, log: { [stampDay]: { id: 4, result: 'guided' } } },
  }
  const badMail = structuredClone(week)
  badMail.letters[0].log[stampDay].text = 'not allowed'
  await req(a, 'sync', { body: badMail, key: 'mail-text', version: 1 }, 400)
  await req(a, 'sync', { body: week, key: 'week', version: 1 })
  assert.deepEqual((await req(parent, 'weekly', { target: a.user.id })).letters, { solo: 1, guided: 1 })
  assert.deepEqual((await req(parent, 'weekly', { target: a.user.id })).writing, {
    solo: 1,
    revised: 1,
    guided: 0,
  })
  console.log(
    'PASS family only receives 7-day writing totals without text, scene numbers or error categories',
  )
  console.log('PASS letter progress schema, draft rejection and family totals only')
  assert.deepEqual(Object.keys((await req(parent, 'weekly', { target: a.user.id })).history[0]).sort(), [
    'correct',
    'day',
    'topic',
  ])
  console.log('PASS choice validation, simulation exclusion and family report minimization')
  assert.equal((await req(parent, 'weekly', { target: a.user.id })).history.length, 1)
  await req(parent, 'unlink', { kind: 'family', target: a.user.id })
  await req(parent, 'weekly', { target: a.user.id }, 403)
  console.log('PASS family weekly report and immediate unbinding')
  console.log('PASS one-time recovery, revoked session and profile deletion')
  const graduating = await register('graduating')
  const ids = [b.user.id, graduating.user.id]
  const owned = await req(graduating, 'order', { sku: 'personal', key: 'personal1' })
  await req(graduating, 'pay', { oid: owned.id })
  const before = {
    ...body,
    radio: { 0: 2, 2: 1 },
    adopt: true,
    food: 3,
    items: [1],
    home: [0],
    seals: [0],
    done: { 0: '2026-04-05' },
    coins: 67,
  }
  await req(graduating, 'sync', { version: 0, key: 'keep', body: before })
  await req(successor, 'bind', { gid, code: (await req(graduating, 'code', { kind: 'class' })).code })
  await decide(graduating)
  await req(school, 'license', { gid, ids, grant: true, planRevision })
  const schoolRoster = () => req(school, 'class', { gid })
  const revisions = async () =>
    Object.fromEntries((await schoolRoster()).students.map((s) => [s.id, s.revision]))
  const grantTerms = {
    gid,
    planRevision,
    ids,
    grant: true,
    through: (await schoolRoster()).today,
    revisions: await revisions(),
  }
  await req(successor, 'license', grantTerms, 403)
  await req(school, 'license', { ...grantTerms, through: '2099-02-29' }, 400)
  await req(school, 'license', { ...grantTerms, ids: [ids[0], ids[0]] }, 400)
  await req(
    school,
    'license',
    { ...grantTerms, revisions: { ...grantTerms.revisions, [ids[1]]: 'stale' } },
    409,
  )
  assert.deepEqual(await revisions(), grantTerms.revisions)
  await req(school, 'license', grantTerms)
  await req(school, 'license', grantTerms, 409)
  assert.equal((await req(b, 'me')).schoolBenefits[0].through, grantTerms.through)
  await req(b, 'practice')
  const fixture = new DatabaseSync(dir + '/island.db')
  fixture.prepare("UPDATE school_terms SET through='2000-01-01' WHERE gid=?").run(gid)
  assert((await schoolRoster()).students.every((s) => !s.licensed))
  await req(b, 'practice', {}, 403)
  assert.deepEqual((await req(graduating, 'me')).rights, { personal: true, family: false, schools: [] })
  await req(graduating, 'practice')
  assert.deepEqual((await req(graduating, 'me')).state.body, before)
  assert((await req(b, 'work')).length > 0)
  await req(school, 'license', { ...grantTerms, through: '2099-12-31', revisions: await revisions() })
  await req(b, 'practice')
  await req(school, 'license', { gid, ids, grant: false, revisions: await revisions() })
  await req(b, 'practice', {}, 403)
  await req(school, 'license', { ...grantTerms, through: '2099-12-31', revisions: await revisions() })
  console.log(
    'PASS school term boundary, batch rollback, expiry, renewal, revocation and personal access',
  )
  await req(successor, 'graduate', { gid, ids }, 403)
  await req(school, 'graduate', { gid, ids: [...ids, a.user.id] }, 409)
  await req(
    school,
    'graduate',
    { gid, ids, revisions: { ...(await revisions()), [ids[1]]: 'old-entry' } },
    409,
  )
  assert.equal((await req(successor, 'class', { gid })).students.length, 2)
  await req(successor, 'assign', { gid, topic: 135, label: '提高课' })
  const advanced = (await req(graduating, 'work')).find((x) => x.topic === 135)
  assert.equal((await req(graduating, 'submit', { wid: advanced.id, answer: 'be' })).correct, 1)
  await req(successor, 'assign', { gid, topic: 90, label: '不存在' }, 403)
  console.log('PASS expanded assignments, grading and dictation scope')
  const priorCode = (await req(graduating, 'code', { kind: 'class' })).code
  await req(admin, 'access', { target: school.user.id, role: 'school', active: false })
  await req(successor, 'class', { gid }, 403)
  assert.deepEqual((await req(b, 'me')).rights.schools, [])
  assert.deepEqual(await req(b, 'work'), [])
  await req(graduating, 'submit', { wid: work.id, answer: 'goes' }, 403)
  assert.deepEqual((await req(successor, 'relations')).groups, [])
  await req(admin, 'access', { target: school.user.id, role: 'school', active: true })
  const resumed = await req(null, 'login', { login: school.user.login, password })
  assert.equal((await req(resumed, 'graduate', { gid, ids })).removed, 2)
  assert.equal((await req(successor, 'class', { gid })).students.length, 0)
  await req(successor, 'bind', { gid, code: priorCode }, 403)
  assert.equal(fixture.prepare('SELECT count(*) AS n FROM school_terms WHERE gid=?').get(gid).n, 0)
  fixture.close()
  assert.equal((await req(b, 'mySubmissions')).items[0].fixed, 1)
  await req(b, 'correctWork', right, 403)
  assert.equal((await req(resumed, 'schoolPlan')).plan.used, 0)
  const after = await req(graduating, 'me')
  assert.deepEqual(after.state.body, before)
  assert.deepEqual(after.rights, { personal: true, family: false, schools: [] })
  assert.deepEqual(
    (await req(b, 'relations')).parents.map((x) => x.id),
    [parent.user.id],
  )
  await req(graduating, 'submit', { wid: work.id, answer: 'goes' }, 403)
  console.log(
    'PASS suspended school access, atomic graduation, retained account, pet, badges, family and purchases',
  )
  const offer = { sku: 'personal', days: 7, cents: 899, enabled: true, revision: 0 }
  await req(a, 'configurePlan', offer, 403)
  await req(admin, 'configurePlan', { ...offer, cents: 0 }, 400)
  await req(admin, 'configurePlan', { ...offer, days: 367 }, 400)
  await req(a, 'order', { sku: 'family', key: 'wrongRole' }, 403)
  const pending = await req(a, 'order', { sku: 'personal', key: 'oldPrice' })
  await req(admin, 'configurePlan', offer)
  await req(admin, 'configurePlan', offer, 409)
  await req(a, 'order', { sku: 'personal', key: 'stale' }, 409)
  const buy = async (key) => req(a, 'order', { sku: 'personal', key, revision: 1 })
  const middle = await buy('middle'),
    last = await buy('last')
  await req(admin, 'configurePlan', { ...offer, revision: 1, enabled: false })
  await req(a, 'order', { sku: 'personal', key: 'off', revision: 2 }, 409)
  assert.equal((await buy('middle')).id, middle.id)
  for (const o of [pending, middle, last]) await req(a, 'pay', { oid: o.id })
  const lookup = async (o) => (await req(a, 'orders')).find((item) => item.id === o.id)
  assert.equal((await lookup(pending)).cents, 1900)
  assert.equal((await lookup(pending)).days, 30)
  assert.equal((await lookup(middle)).cents, 899)
  const firstEnd = (await lookup(pending)).until
  assert.equal((await lookup(last)).until, firstEnd + 14 * 86400000)
  for (let i = 0; i < 2; i++) await req(a, 'refund', { oid: middle.id })
  assert.equal((await lookup(last)).until, firstEnd + 7 * 86400000)
  await req(a, 'refund', { oid: pending.id })
  const remaining = (await lookup(last)).until - Date.now()
  assert(Math.abs(remaining - 7 * 86400000) < 5000)
  assert.equal((await req(a, 'me')).rights.personal, true)
  await req(a, 'refund', { oid: last.id })
  assert.equal((await req(a, 'me')).rights.personal, false)
  console.log(
    'PASS plan authorization, frozen prices, legacy terms, stale quotes, delisting and mixed duration refund chain',
  )
  const currentPolicy = async () => (await req(admin, 'panel')).ai
  const saved = await currentPolicy()
  const caps = {
    rules: configs,
    limit: 50,
    budget: 50,
    platformLimit: saved.usage.attempts + 1,
    platformBudget: saved.usage.points + 1,
    policyVersion: saved.policyVersion,
  }
  await req(a, 'models', caps, 403)
  await req(admin, 'models', { ...caps, platformLimit: -1 }, 400)
  await req(admin, 'models', caps)
  await req(admin, 'models', caps, 409)
  const testInput = { task: 'essay', text: 'I swim.', key: 'during' }
  const startHits = hits.length
  gate = { ready: Promise.withResolvers(), release: Promise.withResolvers() }
  const underway = req(a, 'ai', testInput)
  await Promise.race([
    gate.ready.promise,
    underway.then(() => {
      throw Error('expected pending')
    }),
  ])
  assert.equal((await currentPolicy()).usage.unconfirmed, 1)
  await req(a, 'ai', testInput, 409)
  await req(b, 'ai', testInput, 429)
  gate.release.resolve()
  await underway
  gate = undefined
  assert.equal(hits.length, startHits + 1)
  const filled = await currentPolicy()
  assert.equal(filled.usage.unconfirmed, 0)
  assert.equal(filled.usage.points, caps.platformBudget)
  await req(admin, 'models', { ...caps, policyVersion: filled.policyVersion, platformLimit: 500 })
  await req(b, 'ai', testInput, 429)
  assert.equal(hits.length, startHits + 1)
  await req(admin, 'models', {
    ...caps,
    policyVersion: filled.policyVersion + 1,
    platformLimit: 500,
    platformBudget: 500,
  })
  gate = { ready: Promise.withResolvers(), release: Promise.withResolvers() }
  const withheld = req(b, 'ai', testInput, 409)
  await Promise.race([
    gate.ready.promise,
    withheld.then(() => {
      throw Error('expected pending')
    }),
  ])
  await req(admin, 'models', { ...caps, policyVersion: filled.policyVersion + 2, platformLimit: 0 })
  gate.release.resolve()
  await withheld
  gate = undefined
  await req(a, 'ai', { ...testInput, key: 'stopped' }, 429)
  assert.equal(hits.length, startHits + 2)
  const persisted = (await currentPolicy()).usage
  await stop()
  await start()
  assert.deepEqual((await currentPolicy()).usage, persisted)
  console.log('PASS concurrent platform quota, replay, cost-only cap, policy change, pause and restart')
} finally {
  if (service?.exitCode === null) service.kill()
  stub.close()
  rmSync(dir, { recursive: true, force: true })
}
