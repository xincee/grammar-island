import IslandCove from './assets/cove.js'
import { arenaService } from './arena.mjs'
import { crewService } from './crew.mjs'
import { portfolioService } from './portfolio.mjs'
import { refundDesk } from './refunds.mjs'
import { schoolPlans } from './schools.mjs'
import IslandInk from './assets/ink.js'
import IslandStudio from './assets/screenplay.js'
import IslandMail from './assets/mail.js'
import expansion from './assets/curriculum.js'
import { provider } from './payments.mjs'
import { DatabaseSync } from 'node:sqlite'
import { recoveryDesk } from './operations.mjs'
import { beforeUpgrade } from './snapshot.mjs'
import { readFileSync, mkdirSync, existsSync, statSync, createReadStream } from 'node:fs'
import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
process.umask(0o077)
const env = process.env,
  dir = env.DATA || 'data',
  uid = () => randomBytes(24).toString('hex'),
  hash = (s) => createHash('sha256').update(s).digest('hex'),
  seed = JSON.parse(readFileSync('seed.json')),
  courseIds = [...seed.keys(), ...expansion.map((x) => x.id)],
  now = () => Date.now(),
  day = () => new Date(now() + 28800000).toISOString().slice(0, 10),
  json = JSON.stringify
for (const { id, v } of expansion) seed[id] = v
mkdirSync(dir, { recursive: true })
const preUpgradeCopy = await beforeUpgrade(join(dir, 'island.db'))
if (preUpgradeCopy) console.log('升级前已在数据目录的 backups 子目录保存可校验备份。')
const db = new DatabaseSync(join(dir, 'island.db'), { timeout: 5000 }),
  run = (q, ...a) => db.prepare(q).run(...a),
  one = (q, ...a) => db.prepare(q).get(...a),
  rows = (q, ...a) => db.prepare(q).all(...a)
import { upgrade } from './schema-upgrade.mjs'
upgrade(db)
const gateway = await provider(env)
function tx(fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    let value = fn()
    db.exec('COMMIT')
    return value
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
function check(ok, msg = '无权执行该操作', status = 403) {
  if (!ok) throw Object.assign(Error(msg), { status })
}
function str(s, max = 80) {
  check(typeof s === 'string' && s.trim() && s.length <= max, '请检查输入内容和长度', 400)
  return s.trim()
}
function num(i) {
  check(Number.isSafeInteger(i) && i > 0, '编号无效', 400)
  return i
}
const derive = async (pass, salt) =>
  await promisify(scrypt)(pass, salt, 64, { N: 32768, maxmem: 67108864 })
async function password(pass) {
  check(typeof pass === 'string' && pass.length >= 10 && pass.length <= 128, '密码为 10 至 128 位', 400)
  let salt = uid()
  return salt + ':' + (await derive(pass, salt)).toString('hex')
}
if (!one("SELECT id FROM users WHERE role='admin'")) {
  if (!env.ADMIN_PASSWORD) throw Error('首次启动请设置 ADMIN_PASSWORD，至少 10 位')
  run(
    'INSERT INTO users(login,pass,role,minor,created) VALUES(?,?,?,?,?)',
    'admin',
    await password(env.ADMIN_PASSWORD),
    'admin',
    0,
    now(),
  )
}
const active = (id) => one('SELECT id,login,role,minor FROM users WHERE id=? AND active=1', id)
const audit = (id, op, target = '') =>
  run('INSERT INTO audit(uid,op,target,at) VALUES(?,?,?,?)', id, op, String(target), now())
const cfg = (key, fallback) =>
  JSON.parse(one('SELECT val FROM config WHERE key=?', key)?.val ?? json(fallback))
const config = (key, val) => run('INSERT OR REPLACE INTO config VALUES(?,?)', key, json(val))
const recovery = recoveryDesk({ dir, now, one, config, cfg, audit, tx, check, mode: gateway.mode })
const family = (parent, child) =>
  one("SELECT 1 FROM links WHERE kind='family' AND owner=? AND child=?", parent, child)
const member = (gid, id) =>
  one("SELECT * FROM links WHERE kind='class' AND owner=? AND child=?", gid, id)
const group = (gid) => one('SELECT * FROM active_groups WHERE id=?', gid)
const schoolPolicy = schoolPlans({ one, run, rows, tx, now, day, check, audit })
const schoolBenefits = schoolPolicy.benefits
const rights = (id) => ({
  personal: !!one("SELECT 1 FROM orders WHERE uid=? AND status='paid' AND until>?", id, now()),
  family: !!one(
    "SELECT 1 FROM links l JOIN orders o ON o.uid=l.owner JOIN users u ON u.id=l.owner WHERE u.active=1 AND u.role='parent' AND l.kind='family' AND l.child=? AND o.sku='family' AND o.status='paid' AND o.until>?",
    id,
    now(),
  ),
  schools: schoolBenefits(id).map((x) => x.gid),
})
function workQuestion(topic, attempt) {
  const v = attempt % 2 ? expansion.alternates[topic] : seed[topic].slice(4)
  return { question: v[0], options: v.slice(1, 4), answer: v[1], why: v[4] }
}
function state(id) {
  let x = one('SELECT * FROM state WHERE uid=?', id)
  return { version: x?.version || 0, body: JSON.parse(x?.body || 'null') }
}
const fields =
  'name coins done days marks count mode custom items wins plan date age mute attempts right errors food adopt dress listened seals home review exams history focusLevel placement intro radio letters films takes cove'.split(
    ' ',
  )
function validate(x) {
  check(
    x && Object.keys(x).every((k) => fields.includes(k) || k === 'id') && json(x).length < 240000,
    '档案格式错误',
    400,
  )
  if (x.cove !== undefined)
    check(
      (x.home === undefined || Array.isArray(x.home)) && IslandCove.valid(x.cove, x.home),
      '请检查家园摆件',
      400,
    )
  if (x.takes !== undefined) check(IslandInk.valid(x.takes), '台词记录无效', 400)
  if (x.films !== undefined) check(IslandStudio.valid(x.films), '剧本记录无效', 400)
  if (x.letters !== undefined) check(IslandMail.valid(x.letters, x.radio), '回信进度无效', 400)
  if (x.radio !== undefined)
    check(
      x.radio &&
        typeof x.radio === 'object' &&
        !Array.isArray(x.radio) &&
        Object.entries(x.radio).every(([i, n]) => /^[0-3]$/.test(i) && [1, 2].includes(n)),
      '电台进度无效',
      400,
    )
  for (let k of ['done', 'days', 'marks', 'errors'])
    check(
      x[k] && typeof x[k] === 'object' && Object.keys(x[k]).every((n) => /^[0-9-]+$/.test(n)),
      '记录无效',
      400,
    )
  for (let k of ['items', 'plan', 'seals', 'home'])
    check(Array.isArray(x[k] ?? []) && (x[k] ?? []).every(Number.isSafeInteger), '记录无效', 400)
  check(
    Array.isArray(x.custom) &&
      x.custom.every(
        (y) =>
          Number.isSafeInteger(y.id) &&
          ['A1', 'A2', 'B1', 'B2'].includes(y.level) &&
          y.v.length === 9 &&
          y.v.every((z) => typeof z === 'string'),
      ),
    '自定义课程无效',
    400,
  )
  for (let k of ['coins', 'wins', 'right', 'attempts', 'food', 'listened', 'age', 'count'])
    check(Number.isSafeInteger(x[k] ?? 0) && (x[k] ?? 0) >= 0, '数值无效', 400)
  check(
    (x.age ?? 0) <= 2 &&
      Array.isArray(x.plan) &&
      x.plan.length <= 500 &&
      x.plan.every((i) => i >= 0) &&
      Array.isArray(x.items) &&
      x.items.every((i) => [1, 2].includes(i)) &&
      (x.home || []).every((i) => i >= 0 && i < 4) &&
      new Set(x.home || []).size === (x.home || []).length &&
      [0, 1, 2].includes(x.dress ?? 0),
    '档案字段错误',
    400,
  )
  check(['', 'A1', 'A2', 'B1', 'B2'].includes(x.focusLevel ?? ''), '级别无效', 400)
  if (x.intro !== undefined)
    check(
      x.intro &&
        typeof x.intro === 'object' &&
        !Array.isArray(x.intro) &&
        Object.entries(x.intro).every(
          ([k, v]) =>
            /^[0-5]$/.test(k) &&
            v &&
            typeof v.passed === 'boolean' &&
            typeof v.miss === 'string' &&
            (!v.miss || /^\d{1,10}(-\d{1,10}){3}$/.test(v.miss)) &&
            Object.keys(v).length === 2,
        ),
      '入门进度无效',
      400,
    )
  if (x.placement)
    check(
      Array.isArray(x.placement.scores) &&
        x.placement.scores.length === 4 &&
        x.placement.scores.every((n) => Number.isInteger(n) && n >= 0 && n <= 3) &&
        /^\d{4}-\d{2}-\d{2}$/.test(x.placement.day),
      '小测记录无效',
      400,
    )
  const entries = Object.entries(x.history ?? {})
  check(
    entries.length <= 600 &&
      entries.every(
        ([k, v]) =>
          /^[0-9]{1,16}(-[0-9]{1,12}){0,3}$/.test(k) &&
          typeof v.day === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(v.day) &&
          Number.isSafeInteger(v.topic) &&
          typeof v.correct === 'boolean' &&
          ['lesson', 'exam', 'review', 'practicePK'].includes(v.source) &&
          (v.at === undefined || (Number.isSafeInteger(v.at) && v.at > 0)) &&
          (v.choice === undefined
            ? v.variant === undefined && v.edition === undefined
            : !v.correct &&
              v.edition === 1 &&
              typeof v.variant === 'boolean' &&
              ([6, 7].includes(v.choice) || (v.choice === 0 && v.source === 'practicePK')) &&
              ((v.topic >= 0 && v.topic < 12) || (v.topic >= 100 && v.topic < 136))),
      ),
    '周报记录格式错误',
    400,
  )
  str(x.name, 20)
}
const profileSpace = (id) => one('SELECT space FROM profile_namespace WHERE uid=?', id)?.space
function sync(id, p) {
  if (p.space !== undefined) check(p.space === profileSpace(id), '账号档案已变化，请重新登录', 401)
  const old = state(id),
    key = str(p.key)
  if (one('SELECT 1 FROM events WHERE uid=? AND key=?', id, key)) return old
  if (old.version !== p.version) return { ...old, conflict: true }
  validate(p.body)
  if (old.body && json(old.body) === json(p.body)) return old
  run('INSERT OR REPLACE INTO state VALUES(?,?,?)', id, old.version + 1, json(p.body))
  run('INSERT INTO events VALUES(?,?,?)', id, key, old.version + 1)
  return state(id)
}
function sharedSummary(me, child) {
  if (!portfolio.visible(me.id, child)) return { id: child, name: active(child)?.login, shared: false }
  portfolio.read(me, child, 'summary')
  return { ...report(child), shared: true }
}
function report(id) {
  let x = state(id).body || {}
  return {
    id,
    name: active(id)?.login,
    topics: Object.keys(x.done || {}).length,
    days: Object.keys(x.days || {}).length,
    errors: Object.keys(x.errors || {}).length,
  }
}
const membershipPlans = () =>
  cfg('membershipPlans', {
    personal: { cents: 1900, days: 30, enabled: true, revision: 0 },
    family: { cents: 3900, days: 30, enabled: true, revision: 0 },
  })
const readOrder = (oid) =>
  one(
    'SELECT o.*,t.days,t.revision,c.mode,c.reference,f.required AS review FROM orders o JOIN refund_terms f ON f.oid=o.id JOIN order_terms t ON t.oid=o.id JOIN channels c ON c.oid=o.id WHERE o.id=?',
    oid,
  )
const refunds = refundDesk({
  one,
  rows,
  run,
  tx,
  now,
  check,
  audit,
  cfg,
  config,
  readOrder,
  gateway,
  settle,
  num,
  str,
})
const portfolio = portfolioService({
  one,
  rows,
  run,
  tx,
  now,
  day,
  check,
  audit,
  num,
  state,
  rights,
  recordingAllowed,
  allowedTasks,
  personalOrders: refunds.personal,
  seed,
})
portfolio.prune()
const arena = arenaService({
  one,
  rows,
  run,
  tx,
  check,
  num,
  day,
  now,
  active,
  cfg,
  config,
  seed,
  courseIds,
  portfolio,
  audit,
})
const crew = crewService({ one, rows, run, tx, check, num, now, active, group, audit, portfolio })
function settle(id, op, oid, reference, cents, refundId) {
  return tx(() => {
    const o = readOrder(oid)
    check(
      o &&
        o.mode === gateway.mode &&
        o.cents === cents &&
        reference &&
        (!o.reference || o.reference === reference),
      '支付凭据不匹配',
      409,
    )
    if (op === 'pay' && o.status === 'refunded') return { status: o.status }
    run('UPDATE channels SET reference=? WHERE oid=?', reference, oid)
    let status = op === 'pay' ? 'paid' : 'refunded'
    if (o.status === status) return { status }
    check(o.status === (op === 'pay' ? 'pending' : 'paid'), '订单状态不允许', 409)
    let expiry =
      op === 'pay'
        ? Math.max(
            now(),
            one(
              "SELECT max(until) AS t FROM orders WHERE uid=? AND sku=? AND status='paid'",
              o.uid,
              o.sku,
            ).t || 0,
          ) +
          o.days * 86400000
        : 0
    run('UPDATE orders SET status=?,until=? WHERE id=?', status, expiry, o.id)
    if (op === 'refund') {
      refunds.finish(o, refundId)
      const delta = Math.min(o.days * 86400000, Math.max(0, o.until - now()))
      run(
        "UPDATE orders SET until=until-? WHERE uid=? AND sku=? AND status='paid' AND until>?",
        delta,
        o.uid,
        o.sku,
        o.until,
      )
    }
    run(
      'INSERT INTO ledger(oid,kind,cents,at) VALUES(?,?,?,?)',
      o.id,
      op,
      op === 'pay' ? o.cents : -o.cents,
      now(),
    )
    audit(id, op, o.id)
    return { status }
  })
}
async function api(p, token) {
  const op = p.op,
    login = String(p.login || '').toLowerCase()
  if (op === 'recover') {
    let secret = hash(str(p.code, 100)),
      x = one(
        'SELECT u.id FROM users u JOIN recovery r ON u.id=r.uid WHERE login=? AND active=1 AND r.secret=?',
        login,
        secret,
      )
    check(x, '恢复码或账号不正确')
    let pw = await password(str(p.password, 128))
    return tx(() => {
      check(
        run('DELETE FROM recovery WHERE uid=? AND secret=?', x.id, secret).changes === 1,
        '恢复码已使用',
      )
      run('UPDATE users SET pass=? WHERE id=?', pw, x.id)
      run('DELETE FROM session WHERE uid=?', x.id)
      audit(x.id, op)
      return {}
    })
  }
  if (op === 'login' || op === 'register') {
    check(/^[a-z0-9_]{3,32}$/.test(login), '账号用 3 至 32 位字母、数字或下划线', 400)
    if (op === 'register') {
      check(p.role !== 'parent' || p.minor === false, '家长账号需确认成年', 400)
      let pass = await password(str(p.password, 128))
      check(['student', 'parent'].includes(p.role) && p.accept === true, '请确认账号类型与隐私说明', 400)
      check(!one('SELECT id FROM users WHERE login=?', login), '账号已使用', 409)
      run(
        'INSERT INTO users(login,pass,role,minor,created) VALUES(?,?,?,?,?)',
        login,
        pass,
        p.role,
        Number(p.minor !== false),
        now(),
      )
    }
    const x = one('SELECT * FROM users WHERE login=?', login)
    let [salt, digest] = (x?.pass || 'empty:').split(':')
    const computed = await derive(str(p.password, 128), salt)
    check(x && x.active && timingSafeEqual(computed, Buffer.from(digest, 'hex')), '账号或密码错误', 401)
    const secret = uid()
    tx(() => {
      check(
        active(x.id) && one('SELECT pass FROM users WHERE id=?', x.id).pass === x.pass,
        '登录信息已变化，请重试',
        401,
      )
      run('INSERT INTO session VALUES(?,?,?)', hash(secret), x.id, now() + 604800000)
      run(
        'INSERT INTO login_device VALUES(?,?)',
        hash(secret),
        ['Android', '网页'].includes(p.client) ? p.client : '其他客户端',
      )
    })
    return { token: secret, user: active(x.id) }
  }
  const me = active(
    one('SELECT uid FROM session WHERE hash=? AND expires>?', hash(token), now())?.uid || 0,
  )
  check(me, '请重新登录', 401)
  const { id, role } = me,
    admin = role === 'admin',
    can = (...roles) => check(admin || roles.includes(role)),
    target = p.target ?? 0,
    g = group(p.gid || 0)
  if (['sessions', 'revokeSession', 'revokeOthers'].includes(op)) {
    const current = hash(token)
    const devices = rows(
      'SELECT s.hash,s.expires,d.label FROM session s LEFT JOIN login_device d ON d.session_hash=s.hash WHERE s.uid=? AND s.expires>? ORDER BY s.expires DESC',
      id,
      now(),
    )
    const publicId = (s) => hash('login-device:' + s.hash).slice(0, 32)
    if (op === 'sessions')
      return devices.map((s) => ({
        id: publicId(s),
        current: s.hash === current,
        label: s.label || '旧版客户端',
        loginAt: s.expires - 604800000,
        expires: s.expires,
      }))
    return tx(() => {
      let result
      if (op === 'revokeOthers') result = run('DELETE FROM session WHERE uid=? AND hash<>?', id, current)
      else {
        const match = devices.find((s) => publicId(s) === p.device && s.hash !== current)
        check(match, '登录已失效或不可移除', 403)
        result = run('DELETE FROM session WHERE uid=? AND hash=?', id, match.hash)
      }
      audit(id, op, result.changes)
      return { removed: result.changes }
    })
  }
  if (typeof op === 'string' && op.startsWith('crew')) return crew(me, p)
  if (
    [
      'rank',
      'duel',
      'unblock',
      'arenaMine',
      'arenaHistory',
      'arenaGuard',
      'arenaSet',
      'arenaPolicy',
      'arenaSave',
    ].includes(op)
  )
    return arena.api(me, p)
  if (op === 'portfolio') return portfolio.overview(me)
  if (op === 'profileViews') return portfolio.recent(me, p)
  if (op === 'shareSummary') return portfolio.share(me, p)
  if (['recoveryCode', 'erase', 'changePassword', 'exportPortfolio'].includes(op)) {
    const x = one('SELECT pass FROM users WHERE id=?', id)
    let [salt, digest] = x.pass.split(':')
    check(
      timingSafeEqual(await derive(str(p.password, 128), salt), Buffer.from(digest, 'hex')),
      '密码不正确',
    )
    const validSession = () =>
      check(
        one(
          'SELECT u.id FROM session s JOIN users u ON s.uid=u.id WHERE s.hash=? AND s.expires>? AND u.id=? AND u.active AND u.pass=?',
          hash(token),
          now(),
          id,
          x.pass,
        ),
        '登录信息已更改，请重新登录',
        401,
      )
    validSession()
    if (op === 'exportPortfolio') {
      check(p.target === undefined && p.uid === undefined, '只能导出当前账号', 403)
      return portfolio.download(me)
    }
    if (op === 'changePassword') {
      const value = str(p.next, 128)
      check(value !== p.password.trim(), '新密码应与原密码不同', 400)
      const encoded = await password(value)
      return tx(() => {
        validSession()
        run('UPDATE users SET pass=? WHERE id=?', encoded, id)
        run('DELETE FROM recovery WHERE uid=?', id)
        run('DELETE FROM session WHERE uid=?', id)
        run('DELETE FROM codes WHERE child=?', id)
        run(
          'DELETE FROM link_requests WHERE requester=? OR child=? OR owner=? OR teacher=?',
          id,
          id,
          id,
          id,
        )
        run('DELETE FROM queue WHERE uid=?', id)
        audit(id, 'changePassword')
        return { changed: true }
      })
    }
    if (op === 'recoveryCode') {
      const code = uid()
      run('INSERT OR REPLACE INTO recovery VALUES(?,?)', id, hash(code))
      audit(id, op)
      return { code }
    }
    check(['student', 'parent'].includes(role) && p.confirm === me.login, '账号或身份不符合注销条件')
    return tx(() => {
      for (let table of [
        'session',
        'events',
        'state',
        'aiusage',
        'queue',
        'recovery',
        'profile_namespace',
      ])
        run('DELETE FROM ' + table + ' WHERE uid=?', id)
      run('DELETE FROM blocks WHERE uid=? OR target=?', id, id)
      run('DELETE FROM arena_handles WHERE uid=?', id)
      run('DELETE FROM codes WHERE child=?', id)
      run("DELETE FROM links WHERE child=? OR (kind!='class' AND owner=?)", id, id)
      run('DELETE FROM crew_seats WHERE child=?', id)
      run('DELETE FROM submission WHERE child=?', id)
      run('DELETE FROM study_views WHERE child=? OR viewer=?', id, id)
      run("UPDATE users SET active=0,login=?,pass='',role='deleted' WHERE id=?", 'deleted-' + uid(), id)
      audit(id, 'erase')
      return {}
    })
  }
  if (op === 'logout') {
    run('DELETE FROM session WHERE hash=?', hash(token))
    return {}
  }
  if (op === 'me')
    return {
      user: me,
      space: profileSpace(id),
      rights: rights(id),
      schoolBenefits: schoolBenefits(id),
      plans: membershipPlans(),
      paymentMode: gateway.mode,
      refundPolicy: refunds.policy(),
      state: state(id),
      notice: cfg('notice', ''),
      lessons: rows('SELECT * FROM lessons WHERE live=1'),
    }
  if (op === 'sync') return tx(() => sync(id, p))
  if (op === 'code') {
    check(['family', 'class', 'friend'].includes(p.kind) && role === 'student')
    check(!me.minor || p.kind !== 'friend', '未成年人暂不开放好友')
    let code = uid().slice(0, 12)
    run('INSERT INTO codes VALUES(?,?,?,?)', code, id, p.kind, now() + 600000)
    return { code }
  }
  if (op === 'resolveLink')
    return tx(() => {
      check(role === 'student' && typeof p.approve === 'boolean')
      const request = one(
        'SELECT * FROM link_requests WHERE id=? AND child=? AND expires>?',
        num(target),
        id,
        now(),
      )
      check(request, '申请已过期或失效，请刷新', 409)
      if (p.approve) {
        const who = active(request.requester)
        if (request.kind === 'class') {
          const cls = group(request.gid)
          check(
            cls &&
              cls.owner === request.owner &&
              cls.teacher === request.teacher &&
              active(cls.teacher)?.role === 'teacher' &&
              who &&
              ((who.role === 'teacher' && who.id === cls.teacher) ||
                (['school', 'admin'].includes(who.role) && who.id === cls.owner)),
            '班级信息已变更',
            409,
          )
        } else check(who?.role === 'parent' && !who.minor && who.id === request.owner)
        run(
          'INSERT INTO links(kind,owner,child) VALUES(?,?,?)',
          request.kind,
          request.gid ?? request.owner,
          id,
        )
      }
      run('DELETE FROM link_requests WHERE id=?', target)
      audit(
        id,
        p.approve ? 'approveLink' : 'rejectLink',
        json({
          kind: request.kind,
          owner: request.owner,
          gid: request.gid,
          requester: request.requester,
        }),
      )
      return {}
    })
  if (op === 'bind')
    return tx(() => {
      let c = one('SELECT * FROM codes WHERE code=? AND expires>?', str(p.code), now())
      check(c && c.child !== id && active(c.child), '邀请码无效或过期')
      let owner = id
      if (c.kind === 'family') check(role === 'parent' && !me.minor)
      if (c.kind === 'class') {
        check(
          g &&
            ((role === 'teacher' && g.teacher === id) ||
              ((role === 'school' || admin) && g.owner === id)),
        )
        owner = g.id
      }
      if (c.kind === 'class' || c.kind === 'family') {
        check(active(c.child).role === 'student')
        const cls = c.kind === 'class' ? g : null
        if (cls) check(active(cls.teacher)?.role === 'teacher', '请先指定有效教师')
        check(
          !one('SELECT 1 FROM links WHERE kind=? AND owner=? AND child=?', c.kind, owner, c.child),
          '已经建立关联',
          409,
        )
        check(
          !one(
            'SELECT 1 FROM link_requests WHERE kind=? AND coalesce(gid,owner)=? AND child=? AND expires>?',
            c.kind,
            owner,
            c.child,
            now(),
          ),
          '已有申请等待确认',
          409,
        )
        run(
          'INSERT INTO link_requests(kind,child,requester,owner,gid,teacher,expires) VALUES(?,?,?,?,?,?,?)',
          c.kind,
          c.child,
          id,
          cls?.owner ?? id,
          cls?.id ?? null,
          cls?.teacher ?? null,
          now() + 600000,
        )
        run('DELETE FROM codes WHERE code=?', c.code)
        audit(id, 'requestLink', c.kind)
        return { kind: c.kind, pending: true }
      }
      if (c.kind === 'friend') {
        check(
          !one(
            'SELECT 1 FROM blocks WHERE (uid=? AND target=?) OR (uid=? AND target=?)',
            id,
            c.child,
            c.child,
            id,
          ),
          '无法添加该好友',
        )
        check(role === 'student' && !me.minor && !active(c.child).minor, '未成年人暂不开放好友')
        run("INSERT OR IGNORE INTO links(kind,owner,child) VALUES('friend',?,?)", c.child, id)
      }
      run('INSERT OR IGNORE INTO links(kind,owner,child) VALUES(?,?,?)', c.kind, owner, c.child)
      run('DELETE FROM codes WHERE code=?', c.code)
      audit(id, op, c.child)
      return { kind: c.kind }
    })
  if (op === 'recordingPermission') return { allowed: recordingAllowed(me) }
  if (op === 'familyRecording')
    return tx(() => {
      check(role === 'parent' && !me.minor && family(id, num(target)) && active(target)?.minor)
      check(typeof p.allow === 'boolean', '请确认授权状态', 400)
      if (p.allow) run('INSERT OR IGNORE INTO family_recording VALUES(?,?)', id, target)
      else run('DELETE FROM family_recording WHERE parent=? AND child=?', id, target)
      audit(id, 'familyRecording', target + '/' + Number(p.allow))
      return { allowed: recordingAllowed(active(target)) }
    })
  if (op === 'aiPermissions') return { tasks: allowedTasks(me) }
  if (op === 'familyAI')
    return tx(() => {
      check(role === 'parent' && !me.minor && family(id, num(target)) && active(target)?.minor)
      check(
        Array.isArray(p.tasks) &&
          p.tasks.length <= 4 &&
          p.tasks.every((k) => aiTasks.includes(k)) &&
          new Set(p.tasks).size === p.tasks.length,
        '项目无效',
        400,
      )
      run('DELETE FROM family_ai WHERE parent=? AND child=?', id, target)
      for (const task of p.tasks) run('INSERT INTO family_ai VALUES(?,?,?)', id, target, task)
      audit(id, op, target + '/' + p.tasks.join(','))
      return { tasks: allowedTasks(active(target)) }
    })
  if (op === 'weekly') {
    check(
      role === 'parent' && portfolio.visible(id, num(target)) && active(target),
      '此账号未向你分享学习概况',
    )
    portfolio.read(me, target, 'week')
    const start = new Date(now() + 28800000 - 6 * 86400000).toISOString().slice(0, 10)
    const profile = state(target).body
    let history = Object.values(profile?.history || {})
      .filter((x) => x.source !== 'practicePK' && x.day >= start && x.day <= day())
      .map(({ day, topic, correct }) => ({ day, topic: topic < 1000 ? topic : -1, correct }))
    return {
      name: active(target).login,
      history,
      writing: IslandInk.weekly(profile?.takes, start, day()),
      letters: IslandMail.weekly(profile?.letters, start, day()),
    }
  }
  if (op === 'relations')
    return {
      requests:
        role === 'student'
          ? rows(
              `SELECT r.id,r.kind,r.expires,r.owner,r.teacher,r.requester,r.gid,u.login AS ownerName,t.login AS teacherName,g.label
        FROM link_requests r JOIN users u ON u.id=r.owner LEFT JOIN users t ON t.id=r.teacher LEFT JOIN groupset g ON g.id=r.gid
        WHERE r.child=? AND r.expires>? ORDER BY r.id DESC`,
              id,
              now(),
            )
          : [],
      groups: rows(
        "SELECT DISTINCT g.* FROM groupset g LEFT JOIN links l ON l.owner=g.id AND l.kind='class' WHERE g.owner=? OR (g.teacher=? AND g.id IN (SELECT id FROM active_groups)) OR l.child=?",
        role === 'school' || admin ? id : -1,
        role === 'teacher' ? id : -1,
        id,
      ),
      children: rows(
        "SELECT child FROM links JOIN users ON users.id=links.child WHERE owner=? AND kind='family' AND users.active=1",
        role === 'parent' ? id : -1,
      ).map((x) => ({
        ...sharedSummary(me, x.child),
        minor: !!active(x.child).minor,
        permissions: rows('SELECT task FROM family_ai WHERE parent=? AND child=?', id, x.child).map(
          (r) => r.task,
        ),
        effective: allowedTasks(active(x.child)),
        localRecording: !!one('SELECT 1 FROM family_recording WHERE parent=? AND child=?', id, x.child),
        mayRecord: recordingAllowed(active(x.child)),
      })),
      blocked: arena.blocked(me),
      friends: rows(
        "SELECT u.id,u.login FROM links l JOIN users u ON l.child=u.id WHERE l.kind='friend' AND owner=? AND u.active=1",
        id,
      ),
      parents: rows(
        "SELECT u.id,u.login FROM links l JOIN users u ON l.owner=u.id WHERE l.kind='family' AND child=?",
        id,
      ),
    }
  if (op === 'unlink') {
    check(['family', 'friend'].includes(p.kind))
    num(target)
    run(
      'DELETE FROM links WHERE kind=? AND ((owner=? AND child=?) OR (owner=? AND child=?))',
      p.kind,
      id,
      target,
      target,
      id,
    )
    audit(id, op, target)
    return {}
  }
  if (op === 'schools') {
    can()
    const query = typeof p.query === 'string' ? p.query.trim().toLowerCase() : null
    check(
      query !== null && query.length <= 32 && Number.isSafeInteger(p.page) && p.page >= 0,
      '学校查询条件无效',
      400,
    )
    const where = " FROM users WHERE role='school' AND (instr(login,?)>0 OR CAST(id AS TEXT)=?)"
    const count = one('SELECT count(*) n' + where, query, query).n
    const page = Math.min(p.page, Math.max(0, Math.ceil(count / 20) - 1))
    const items = rows(
      'SELECT id,login,active' + where + ' ORDER BY id DESC LIMIT 20 OFFSET ?',
      query,
      query,
      page * 20,
    )
    return {
      count,
      page,
      more: count > 20 * (page + 1),
      items: items.map((x) => ({ ...x, plan: schoolPolicy.current(x.id) })),
    }
  }
  if (op === 'schoolPlan') return schoolPolicy.detail(id, role, num(p.target ?? id))
  if (op === 'configureSchool') return schoolPolicy.configure(me, p)
  if (op === 'createClass') {
    can('school')
    check(active(num(target))?.role === 'teacher', '教师编号无效')
    return {
      id: run('INSERT INTO groupset(label,owner,teacher) VALUES(?,?,?)', str(p.label), id, target)
        .lastInsertRowid,
    }
  }
  if (op === 'reassign')
    return tx(() => {
      check(g && (admin || (role === 'school' && g.owner === id)))
      check(p.previous === g.teacher, '任课教师已发生变化，请刷新班级', 409)
      const successor = active(num(target))
      check(
        successor?.role === 'teacher' && successor.login === p.login && target !== g.teacher,
        '请核对新教师的编号和账号',
        400,
      )
      run('UPDATE groupset SET teacher=? WHERE id=?', target, g.id)
      audit(id, op, [g.id, g.teacher, target].join('/'))
      return {}
    })
  if (op === 'leave' || op === 'graduate')
    return tx(() => {
      const gid = num(p.gid)
      const self = op === 'leave' && id === target
      check(self || admin || (role === 'school' && g?.owner === id))
      const ids = op === 'leave' ? [target] : p.ids
      check(
        Array.isArray(ids) && ids.length > 0 && ids.length <= 500 && new Set(ids).size === ids.length,
        '请重新选择学生',
        400,
      )
      if (op === 'leave' && !member(gid, num(target))) return { removed: 0 }
      for (const child of ids) {
        check(member(gid, num(child)), '班级名单已变化，请刷新后重试', 409)
        if (p.revisions !== undefined) {
          const entry = one('SELECT revision FROM school_terms WHERE gid=? AND student=?', gid, child)
          check(
            entry && p.revisions?.[child] === entry.revision,
            '学生授权或入班信息已变化，请刷新后重试',
            409,
          )
        }
        run("DELETE FROM links WHERE owner=? AND child=? AND kind='class'", gid, child)
        run("DELETE FROM codes WHERE child=? AND kind='class'", child)
        run("DELETE FROM link_requests WHERE kind='class' AND child=?", child)
        audit(id, op, gid + '/' + child)
      }
      return { removed: ids.length }
    })
  if (op === 'license')
    return tx(() => {
      check(g && (admin || (role === 'school' && g.owner === id)))
      const ids = p.ids
      check(
        Array.isArray(ids) &&
          ids.length > 0 &&
          ids.length <= 500 &&
          new Set(ids).size === ids.length &&
          typeof p.grant === 'boolean',
        '请选择 1 至 500 名不同学生',
        400,
      )
      const contract = schoolPolicy.checkGrant(g.owner, p)
      const through = p.grant ? (p.through ?? null) : null
      if (through !== null) {
        check(
          typeof through === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(through) &&
            through >= day() &&
            Number.isFinite(Date.parse(through)) &&
            new Date(through).toISOString().slice(0, 10) === through,
          '截止日需为今天或之后的有效日期',
          400,
        )
      }
      for (const child of ids) {
        const item = one('SELECT * FROM school_access WHERE gid=? AND child=?', g.id, num(child))
        check(item && (!p.grant || active(child)?.role === 'student'), '班级名单已变化，请刷新', 409)
        if (p.revisions !== undefined || item.through !== null || through !== null)
          check(p.revisions?.[child] === item.revision, '授权信息已变化，请刷新班级后重试', 409)
        run(
          "UPDATE links SET licensed=? WHERE owner=? AND child=? AND kind='class'",
          Number(p.grant),
          g.id,
          child,
        )
        run(
          'UPDATE school_terms SET through=?,revision=? WHERE gid=? AND student=?',
          through,
          uid(),
          g.id,
          child,
        )
        audit(id, op, json({ gid: g.id, child, grant: p.grant, through }))
      }
      if (p.grant) schoolPolicy.checkSeats(g.owner, contract)
      return { changed: ids.length }
    })
  if (op === 'class') {
    check(
      g && (admin || (role === 'school' && g.owner === id) || (role === 'teacher' && g.teacher === id)),
    )
    portfolio.readClass(me, g.id)
    const contract = schoolPolicy.current(g.owner)
    const assignments = new Map()
    for (const w of rows(
      'SELECT w.child,w.id,w.label,s.correct,s.fixed,s.retries FROM visible_work w LEFT JOIN graded_work s ON w.id=s.wid AND s.child=w.child WHERE w.gid=? ORDER BY w.id DESC',
      g.id,
    )) {
      const { child, ...work } = w
      if (!assignments.has(child)) assignments.set(child, [])
      assignments.get(child).push(work)
    }
    return {
      today: day(),
      ...(role === 'teacher' ? {} : { contract }),
      instructor: {
        id: g.teacher,
        login: active(g.teacher)?.role === 'teacher' ? active(g.teacher).login : null,
      },
      students: rows(
        'SELECT s.child,s.licensed,s.through,s.revision,u.login,u.active FROM school_access s JOIN users u ON u.id=s.child WHERE s.gid=? AND (u.active=1 OR ?=1) ORDER BY s.child',
        g.id,
        Number(admin || role === 'school'),
      ).map((x) => {
        const reserved = !!x.licensed && (!x.through || x.through >= day())
        const until =
          contract.through && (!x.through || x.through > contract.through) ? contract.through : x.through
        return {
          id: x.child,
          name: x.active ? x.login : '已停用账号 #' + x.child,
          active: !!x.active,
          licensed: Number(!!x.active && reserved && contract.active),
          reserved,
          through: x.through,
          until,
          revision: x.revision,
          work: x.active ? assignments.get(x.child) || [] : [],
        }
      }),
    }
  }
  if (op === 'assign') {
    check(role === 'teacher' && g && g.teacher === id && seed[p.topic] && Number.isInteger(p.topic))
    run('INSERT INTO work(gid,topic,label) VALUES(?,?,?)', g.id, p.topic, str(p.label))
    return {}
  }
  if (op === 'mySubmissions') {
    const page = p.page ?? 0
    check(Number.isSafeInteger(page) && page >= 0 && page < 1000000, '页码无效', 400)
    const records = rows(
      'SELECT w.id,w.label,w.topic,s.correct,s.firstChoice,s.lastChoice,s.retries,s.fixed FROM submission orig JOIN graded_work s ON s.wid=orig.wid AND s.child=orig.child JOIN work w ON w.id=s.wid WHERE s.child=? ORDER BY orig.rowid DESC LIMIT 11 OFFSET ?',
      id,
      page * 10,
    )
    return {
      more: records.length > 10,
      items: records.slice(0, 10).map((r) => ({
        ...r,
        selected: r.firstChoice ? seed[r.topic][r.firstChoice] : null,
        last: r.retries
          ? {
              ...workQuestion(r.topic, r.retries),
              selected: workQuestion(r.topic, r.retries).options[r.lastChoice - 5],
            }
          : null,
        canRetry:
          !r.correct && !r.fixed && !!one('SELECT 1 FROM visible_work WHERE id=? AND child=?', r.id, id),
        question: seed[r.topic][4],
        answer: seed[r.topic][5],
        why: seed[r.topic][8],
      })),
    }
  }
  if (op === 'work')
    return rows(
      'SELECT w.id,w.gid,w.label,w.topic,w.class FROM visible_work w LEFT JOIN submission s ON s.wid=w.id AND s.child=w.child WHERE w.child=? AND s.wid IS NULL ORDER BY w.id',
      id,
    ).map((w) => ({ ...w, q: seed[w.topic][4], options: seed[w.topic].slice(5, 8).sort() }))
  if (['submit', 'retryWork', 'correctWork'].includes(op))
    return tx(() => {
      const w = one('SELECT * FROM visible_work WHERE id=? AND child=?', num(p.wid), id)
      check(w && role === 'student')
      const prior = one('SELECT * FROM graded_work WHERE wid=? AND child=?', w.id, id)
      if (op === 'submit' && prior)
        return {
          correct: prior.correct,
          question: seed[w.topic][4],
          selected: prior.firstChoice ? seed[w.topic][prior.firstChoice] : null,
          why: seed[w.topic][8],
          answer: seed[w.topic][5],
          canRetry: !prior.correct && !prior.fixed,
        }
      if (op !== 'submit') check(prior && !prior.correct && !prior.fixed, '无需订正或记录已更新', 409)
      const attempt = op === 'submit' ? 0 : prior.retries + 1
      const q = workQuestion(w.topic, attempt)
      if (op === 'retryWork')
        return { attempt, question: q.question, options: [...q.options].sort(), label: w.label }
      if (attempt) check(p.attempt === attempt, '订正记录已更新，请重新打开', 409)
      const choice = q.options.indexOf(p.answer) + 5
      check(choice >= 5, '请从本题选项中选择', 400)
      const correct = Number(choice === 5)
      if (!attempt) run('INSERT INTO submission VALUES(?,?,?)', w.id, id, correct)
      run('INSERT INTO work_answers VALUES(?,?,?,?,?)', w.id, id, attempt, choice, now())
      return {
        correct,
        question: q.question,
        selected: p.answer,
        why: q.why,
        answer: q.answer,
        canRetry: !correct,
      }
    })
  if (op === 'practice') {
    const r = rights(id)
    check(r.personal || r.family || r.schools.length, '暂未开通专项训练权益')
    return courseIds.map((i) => ({ topic: i, title: seed[i][0], example: seed[i][3], hint: seed[i][2] }))
  }
  if (op === 'configurePlan')
    return tx(() => {
      check(admin)
      check(['personal', 'family'].includes(p.sku), '未知套餐', 400)
      check(
        Number.isInteger(p.cents) &&
          p.cents >= 1 &&
          p.cents <= 1000000 &&
          Number.isInteger(p.days) &&
          p.days >= 1 &&
          p.days <= 366 &&
          typeof p.enabled === 'boolean',
        '金额或有效天数不正确',
        400,
      )
      const plans = membershipPlans()
      const previous = plans[p.sku]
      check(previous.revision === p.revision, '套餐已经变更，请重新打开', 409)
      const plan = { cents: p.cents, days: p.days, enabled: p.enabled, revision: previous.revision + 1 }
      plans[p.sku] = plan
      config('membershipPlans', plans)
      audit(id, op, json({ sku: p.sku, previous, plan }))
      return plan
    })
  if (op === 'order')
    return tx(() => {
      check(gateway.mode !== 'off', '测试支付未启用')
      check(!me.minor && ['family', 'personal'].includes(p.sku), '请由成人账号购买')
      let key = str(p.key)
      const previous = one('SELECT * FROM orders WHERE uid=? AND request=?', id, key)
      if (previous) {
        check(previous.sku === p.sku, '同一订单请求不能更换套餐', 409)
        return readOrder(previous.id)
      }
      check(p.sku !== 'family' || role === 'parent', '家庭会员请使用家长账号购买')
      const plan = membershipPlans()[p.sku]
      check(plan.enabled, '套餐已下架', 409)
      check((p.revision ?? 0) === plan.revision, '套餐已经变更，请重新打开会员与订单', 409)
      let oid = uid()
      run("INSERT INTO orders VALUES(?,?,?,?,'pending',?,0,?)", oid, id, p.sku, plan.cents, now(), key)
      run('INSERT INTO order_terms VALUES(?,?,?)', oid, plan.days, plan.revision)
      run('INSERT INTO channels(oid,mode) VALUES(?,?)', oid, gateway.mode)
      refunds.freeze(oid, p.refundRevision)
      return readOrder(oid)
    })
  if (op === 'configureRefundPolicy') return refunds.configure(me, p)
  if (op === 'orders') return refunds.personal(id)
  if (op === 'requestRefund') return refunds.request(me, p)
  if (op === 'withdrawRefund') return refunds.withdraw(me, p)
  if (op === 'reconcileOrders') return refunds.reconcile(me, p)
  if (op === 'refundQueue') return refunds.queue(me, p)
  if (op === 'decideRefund') return refunds.decide(me, p)
  if (['pay', 'refund', 'checkout'].includes(op)) {
    const o = readOrder(str(p.oid))
    check(o && (o.uid === id || ((admin || role === 'finance') && op === 'refund')))
    check(gateway.mode !== 'off' && gateway.mode === o.mode, '订单与当前测试环境不匹配')
    if (op === 'refund')
      check(
        !o.review && o.mode === 'local',
        '该订单需先由购买者申请退款，再由其他财务人员或管理员审核',
        409,
      )
    if (op === 'checkout') check(o.mode === 'sandbox' && o.status === 'pending')
    if ((op === 'pay' && o.status === 'paid') || (op === 'refund' && o.status === 'refunded'))
      return { status: o.status }
    check(o.status === (op === 'refund' ? 'paid' : 'pending'), '订单状态不允许', 409)
    const result = await gateway.transact(o, op, o.reference)
    return op === 'checkout' ? result : settle(id, op, o.id, result.reference, o.cents)
  }
  if (op === 'block' || op === 'report')
    return tx(() => {
      check(!me.minor || p.gid != null, '未成年账号只能对自己的已完成对局操作')
      let peer = p.gid == null ? num(target) : null
      if (p.gid != null) {
        const game = one(
          'SELECT * FROM games WHERE id=? AND b>0 AND sa IS NOT NULL AND sb IS NOT NULL AND (a=? OR b=?)',
          num(p.gid),
          id,
          id,
        )
        check(game, '只能操作自己已完成的真人对局')
        peer = game.a === id ? game.b : game.a
      }
      check(peer !== id && one('SELECT 1 FROM users WHERE id=? AND active=1', peer), '账号不可用')
      if (p.gid == null) check(!active(peer)?.minor, '请从自己的对局中操作')
      if (op === 'block') {
        run('INSERT OR IGNORE INTO blocks VALUES(?,?)', id, peer)
        run(
          "DELETE FROM links WHERE kind='friend' AND ((owner=? AND child=?) OR (owner=? AND child=?))",
          id,
          peer,
          peer,
          id,
        )
        return {}
      }
      if (p.gid != null && one('SELECT 1 FROM case_games WHERE gid=? AND reporter=?', p.gid, id))
        return {}
      const cid = run(
        "INSERT INTO cases(uid,target,reason,status) VALUES(?,?,?,'open')",
        id,
        peer,
        str(p.reason, 400),
      ).lastInsertRowid
      run('INSERT INTO case_review(cid,created) VALUES(?,?)', cid, now())
      if (p.gid != null) run('INSERT INTO case_games VALUES(?,?,?)', cid, p.gid, id)
      return {}
    })
  if (op === 'myReports' || op === 'reviewQueue') {
    const staff = op === 'reviewQueue'
    if (staff) {
      can('ops')
      check(['closed', 'open'].includes(p.status), '请选择举报状态', 400)
    }
    const before = p.before == null ? Number.MAX_SAFE_INTEGER : num(p.before)
    const fields = staff
      ? 'c.*,r.*,cg.gid,CASE WHEN c.uid=g.a THEN g.sa ELSE g.sb END AS mine,CASE WHEN c.uid=g.a THEN g.sb ELSE g.sa END AS other'
      : 'c.id,CASE WHEN cg.gid IS NULL THEN c.target ELSE NULL END AS target,c.status,c.reason,cg.gid,r.created,r.closed,r.decision'
    const list = rows(
      `SELECT ${fields} FROM cases c LEFT JOIN case_review r ON r.cid=c.id LEFT JOIN case_games cg ON cg.cid=c.id LEFT JOIN games g ON g.id=cg.gid WHERE ${staff ? 'c.status' : 'c.uid'}=? AND c.id<? ORDER BY c.id DESC LIMIT 21`,
      staff ? p.status : id,
      before,
    )
    return { items: list.slice(0, 20), next: list.length > 20 ? list[19].id : null }
  }
  if (op === 'moderate') {
    can('ops')
    return tx(() => {
      const item = one('SELECT * FROM cases WHERE id=?', num(target))
      check(item, '举报不存在', 404)
      check(item.uid !== id && item.target !== id, '请由其他审核人员处理')
      check(item.status === 'open', '该举报已由其他人员处理，请刷新', 409)
      check(['confirmed', 'insufficient', 'dismissed'].includes(p.decision), '请选择处理结果', 400)
      const note = str(p.note, 400)
      run(
        'INSERT INTO case_review(cid,reviewer,decision,note,closed) VALUES(?,?,?,?,?) ON CONFLICT(cid) DO UPDATE SET reviewer=excluded.reviewer,decision=excluded.decision,note=excluded.note,closed=excluded.closed',
        target,
        id,
        p.decision,
        note,
        now(),
      )
      run("UPDATE cases SET status='closed' WHERE id=?", target)
      audit(id, op, target)
      return {}
    })
  }
  if (op === 'notice') {
    can('ops')
    config('notice', str(p.text, 200))
    audit(id, op)
    return {}
  }
  if (['lesson', 'publish', 'rejectLesson', 'restoreLesson'].includes(op))
    return tx(() => {
      const edit = op === 'lesson' || op === 'restoreLesson'
      if (edit) can('editor')
      else can('ops')
      const key = target
        ? num(target)
        : Math.max(now(), one('SELECT coalesce(max(id),0)+1 n FROM lessons').n)
      const last = one(
        'SELECT * FROM lesson_versions WHERE lesson=? ORDER BY revision DESC LIMIT 1',
        key,
      )
      if (target) check(last && last.revision === p.revision, '课程已变化，请刷新后重新查看', 409)
      else check(op === 'lesson')
      if (edit) {
        let v = p.v,
          level = p.level
        if (op === 'restoreLesson') {
          const prior = one(
            "SELECT * FROM lesson_versions WHERE lesson=? AND revision=? AND status='approved'",
            key,
            num(p.source),
          )
          check(prior)
          v = JSON.parse(prior.body)
          level = prior.level
        }
        check(
          ['A1', 'A2', 'B1', 'B2'].includes(level) &&
            Array.isArray(v) &&
            v.length === 9 &&
            v.every((x) => str(x, 1000)) &&
            v[4].split('___').length === 2 &&
            new Set(v.slice(5, 8).map((x) => x.trim().toLowerCase())).size === 3,
          '请检查级别、题干和三个不同的选项',
          400,
        )
        if (!target)
          run('INSERT INTO lessons(id,title,level,body) VALUES(?,?,?,?)', key, v[0], level, json(v))
        run(
          "INSERT INTO lesson_versions(lesson,level,body,author,status,created) VALUES(?,?,?,?,'pending',?)",
          key,
          level,
          json(v),
          id,
          now(),
        )
      } else if (op === 'publish' && p.live === false) {
        run('UPDATE lessons SET live=0 WHERE id=?', key)
      } else {
        check(last.author !== id, '请由其他审核人员处理')
        const approve = op === 'publish' && p.live === true
        check(approve || op === 'rejectLesson')
        check(
          last.status === 'pending' ||
            (approve &&
              last.status === 'approved' &&
              !one('SELECT live FROM lessons WHERE id=?', key).live),
          '当前版本不能审核',
          409,
        )
        if (last.status === 'pending')
          run(
            'UPDATE lesson_versions SET reviewer=?,status=?,reason=? WHERE revision=?',
            id,
            approve ? 'approved' : 'rejected',
            approve ? '' : str(p.reason, 400),
            last.revision,
          )
        if (approve)
          run(
            'UPDATE lessons SET title=?,level=?,body=?,live=1 WHERE id=?',
            JSON.parse(last.body)[0],
            last.level,
            last.body,
            key,
          )
      }
      audit(id, op, key + '/' + (last?.revision || 0))
      return { id: key }
    })
  if (op === 'access')
    return tx(() => {
      can()
      check(
        target !== id &&
          ['student', 'teacher', 'school', 'parent', 'editor', 'ops', 'finance'].includes(p.role) &&
          one("SELECT id FROM users WHERE id=? AND role NOT IN ('admin','deleted')", num(target)),
      )
      let prior = one('SELECT role,minor FROM users WHERE id=?', target)
      check(!prior.minor || p.role === 'student', '未成年人账号不能设置为管理或成人角色', 400)
      if (prior && prior.role !== p.role) {
        if (prior.role === 'student') {
          run("DELETE FROM links WHERE child=? OR (kind='friend' AND owner=?)", target, target)
        }
        run('DELETE FROM codes WHERE child=?', target)
        if (prior.role === 'parent') run("DELETE FROM links WHERE kind='family' AND owner=?", target)
      }
      run('UPDATE users SET role=?,active=? WHERE id=?', p.role, Number(!!p.active), target)
      run('DELETE FROM session WHERE uid=?', target)
      run('DELETE FROM queue WHERE uid=?', target)
      audit(id, op, target)
      return {}
    })
  if (op === 'financeDaily') {
    can('finance')
    check([7, 30].includes(p.days), '请选择 7 或 30 天', 400)
    const end = Date.parse(day() + 'T00:00:00+08:00') + 86400000
    const start = end - p.days * 86400000
    const grouped = rows(
      `SELECT date(l.at/1000,'unixepoch','+8 hours') AS day,
    sum(l.kind='pay') AS count,
    sum(CASE WHEN l.kind='pay' THEN l.cents ELSE 0 END) AS paid,
    sum(CASE WHEN l.kind='refund' THEN -l.cents ELSE 0 END) AS refund
    FROM ledger l JOIN channels c ON c.oid=l.oid
    WHERE l.at>=? AND l.at<? AND c.mode=? GROUP BY day`,
      start,
      end,
      gateway.mode,
    )
    return {
      mode: gateway.mode,
      rows: Array.from({ length: p.days }, (_, i) => {
        const date = new Date(end - (i + 1) * 86400000 + 28800000).toISOString().slice(0, 10)
        return grouped.find((r) => r.day === date) || { day: date, count: 0, paid: 0, refund: 0 }
      }),
    }
  }
  if (op === 'directory') {
    can()
    check(
      Number.isSafeInteger(p.page) &&
        p.page >= 0 &&
        p.page < 1000000 &&
        typeof p.query === 'string' &&
        p.query.length <= 32,
      '查询条件无效',
      400,
    )
    const query = p.query.trim().toLowerCase()
    const where =
      " FROM users WHERE role NOT IN ('admin','deleted') AND (instr(login,?)>0 OR CAST(id AS TEXT)=?)"
    const count = one('SELECT count(*) AS n' + where, query, query).n
    const size = 20,
      page = Math.min(p.page, Math.max(0, Math.ceil(count / size) - 1))
    return {
      count,
      page,
      size,
      people: rows(
        'SELECT id,login,active,role,minor' + where + ' ORDER BY id DESC LIMIT ? OFFSET ?',
        query,
        query,
        size,
        page * size,
      ),
    }
  }
  if (op === 'drillStatus' || op === 'runDrill') {
    can()
    if (op === 'drillStatus') return recovery.status()
    return recovery.run(
      id,
      () =>
        active(id)?.role === 'admin' &&
        one('SELECT 1 FROM session WHERE uid=? AND hash=? AND expires>?', id, hash(token), now()),
    )
  }
  if (op === 'panel') {
    can('ops', 'editor', 'finance')
    return {
      paymentMode: gateway.mode,
      refundStats: admin || role === 'finance' ? refunds.stats() : null,
      lessons:
        role === 'finance'
          ? []
          : rows('SELECT * FROM lessons').map((item) => {
              const versions = rows(
                'SELECT * FROM lesson_versions WHERE lesson=? ORDER BY revision DESC',
                item.id,
              )
              const latest = versions[0]
              return {
                ...item,
                current: item.live ? item.body : null,
                currentLevel: item.level,
                level: latest.level,
                body: latest.body,
                title: JSON.parse(latest.body)[0],
                revision: latest.revision,
                status: latest.status,
                author: latest.author,
                reason: latest.reason,
                versions: versions
                  .filter((v) => v.status === 'approved')
                  .map((v) => ({ revision: v.revision, title: JSON.parse(v.body)[0] })),
              }
            }),
      pendingCases:
        admin || role === 'ops' ? one("SELECT count(*) AS n FROM cases WHERE status='open'").n : null,
      cases:
        admin || role === 'ops'
          ? rows(
              'SELECT c.*,cg.gid,CASE WHEN c.uid=g.a THEN g.sa ELSE g.sb END AS mine,CASE WHEN c.uid=g.a THEN g.sb ELSE g.sa END AS other FROM cases c LEFT JOIN case_games cg ON cg.cid=c.id LEFT JOIN games g ON g.id=cg.gid ORDER BY c.status DESC,c.id DESC LIMIT 100',
            )
          : [],
      orders:
        admin || role === 'finance'
          ? rows(
              'SELECT o.id,o.uid,o.sku,o.cents,o.status,o.created,o.until,t.days,t.revision,c.mode,f.required AS review FROM orders o JOIN refund_terms f ON f.oid=o.id JOIN order_terms t ON t.oid=o.id JOIN channels c ON c.oid=o.id ORDER BY created DESC LIMIT 200',
            )
          : [],
      metrics: {
        ...one(
          'SELECT (SELECT count(*) FROM users WHERE role!=? ) AS users,(SELECT count(*) FROM games) AS games,(SELECT count(*) FROM aiusage) AS calls',
          'deleted',
        ),
        net:
          admin || role === 'finance'
            ? one(
                'SELECT coalesce(sum(l.cents),0) AS net FROM ledger l JOIN channels c ON l.oid=c.oid WHERE c.mode=?',
                gateway.mode,
              ).net
            : null,
      },
      audit: admin ? rows('SELECT * FROM audit ORDER BY id DESC LIMIT 100') : [],
      ai: admin ? { ...modelPolicy(), usage: platformUsage(day()) } : null,
    }
  }
  if (op === 'models') {
    can()
    const r = p.rules
    check(
      Array.isArray(r) &&
        r.length <= 30 &&
        r.every(
          (x) =>
            ['local', 'cn', 'global'].includes(x.zone) &&
            /^[A-Z0-9_]{1,32}$/.test(x.provider) &&
            str(x.model) &&
            ['talk', 'essay', 'explain', 'speech'].includes(x.task) &&
            Number.isSafeInteger(x.cost) &&
            x.cost <= 100000000 &&
            x.cost >= 0,
        ),
    )
    const prior = modelPolicy()
    const platformLimit = p.platformLimit === undefined ? prior.platformLimit : p.platformLimit
    const platformBudget = p.platformBudget === undefined ? prior.platformBudget : p.platformBudget
    check(
      [platformLimit, platformBudget].every((v) => Number.isSafeInteger(v) && v >= 0 && v <= 1000000000),
      '平台上限需为 0 至 10 亿的整数',
      400,
    )
    check((p.policyVersion ?? 0) === prior.policyVersion, '配置已更新，请重新打开', 409)
    config('ai', {
      rules: r.map(({ provider, zone, task, model, cost }) => ({ provider, zone, task, model, cost })),
      limit: num(p.limit),
      budget: num(p.budget),
      platformLimit,
      platformBudget,
      policyVersion: prior.policyVersion + 1,
      global: p.global === true,
    })
    audit(id, op)
    return {}
  }
  if (op === 'ai') return tutor(me, p, hash(token))
  if (op === 'cancel') {
    run('DELETE FROM queue WHERE uid=?', id)
    return {}
  }
  check(false, '操作不存在', 404)
}
const defaults = {
  rules: [],
  limit: 20,
  budget: 200,
  global: false,
  platformLimit: 10000,
  platformBudget: 100000,
  policyVersion: 0,
}
const modelPolicy = () => ({ ...defaults, ...cfg('ai', {}) })
function platformUsage(date) {
  const usage = one('SELECT * FROM model_daily WHERE day=?', date) ?? {
    day: date,
    attempts: 0,
    points: 0,
    successful: 0,
    failed: 0,
  }
  return { ...usage, unconfirmed: usage.attempts - usage.successful - usage.failed }
}
const aiTasks = ['talk', 'essay', 'explain', 'speech']
function recordingAllowed(user) {
  if (!user) return false
  if (!user.minor) return true
  if (user.role !== 'student') return false
  const parents = rows(
    "SELECT p.role,p.active,r.parent FROM links l JOIN users p ON l.owner=p.id LEFT JOIN family_recording r ON r.parent=l.owner AND r.child=l.child WHERE l.child=? AND l.kind='family'",
    user.id,
  )
  return parents.length > 0 && parents.every((p) => p.active && p.role === 'parent' && p.parent)
}
function allowedTasks(user) {
  if (!user) return []
  if (!user.minor) return aiTasks
  const parents = rows(
    "SELECT l.owner,u.active,u.role FROM links l JOIN users u ON u.id=l.owner WHERE l.kind='family' AND l.child=?",
    user.id,
  )
  if (!parents.length || parents.some((p) => !p.active || p.role !== 'parent')) return []
  const grants = rows('SELECT parent,task FROM family_ai WHERE child=?', user.id)
  return aiTasks.filter((task) =>
    parents.every((p) => grants.some((g) => g.parent === p.owner && g.task === task)),
  )
}
async function tutor(me, p, sessionHash) {
  const { id } = me,
    task = p.task,
    input = str(p.text, 3000),
    req = str(p.key),
    policy = modelPolicy()
  check(allowedTasks(me).includes(task), '请先由绑定家长开启对应的 AI 功能')
  check(
    !/(?:^|\D)1[3-9]\d{9}(?!\d)|[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}/.test(input),
    '请移除联系方式后重试',
    400,
  )
  const zones = rows(
    "SELECT g.policy FROM links l JOIN groupset g ON g.id=l.owner WHERE kind='class' AND child=?",
    id,
  )
  const rules = policy.rules.filter(
    (r) =>
      r.task === task &&
      (!zones.length || r.zone === 'local') &&
      (r.zone !== 'global' || (!me.minor && policy.global && p.allowGlobal === true)),
  )
  const providers = JSON.parse(env.MODEL_ENDPOINTS || '{}')
  function revalidate(r) {
    check(
      one('SELECT 1 FROM session WHERE hash=? AND uid=? AND expires>?', sessionHash, id, now()),
      '登录已失效',
      401,
    )
    check(allowedTasks(active(id)).includes(task), 'AI 授权已变更')
    check(modelPolicy().policyVersion === policy.policyVersion, '模型配置已变更，请重试', 409)
    if (r.zone !== 'local')
      check(!one("SELECT 1 FROM links WHERE kind='class' AND child=?", id), '学校授权范围已变更')
  }
  let first = true
  for (const r of rules) {
    const service = providers[r.provider]
    if (!service || r.zone !== service.zone || !/^https:\/\/|^http:\/\/127\.0\.0\.1:/.test(service.url))
      continue
    const date = tx(() => {
      revalidate(r)
      const date = day()
      if (first)
        check(
          !one('SELECT 1 FROM aiusage WHERE uid=? AND req=?', id, req),
          '请求已处理，请勿重复提交',
          409,
        )
      const usage = one(
        "SELECT count(*) AS calls,coalesce(sum(cost),0) AS cost FROM aiusage WHERE day=? AND uid=? AND status!='failed'",
        date,
        id,
      )
      check(
        usage.calls < policy.limit && usage.cost + r.cost <= policy.budget,
        '今日个人额度已用完',
        429,
      )
      const total = platformUsage(date)
      check(
        total.attempts < policy.platformLimit && total.points + r.cost <= policy.platformBudget,
        '今日平台额度已用完，请使用离线课程',
        429,
      )
      run(
        'INSERT INTO model_daily VALUES(?,?,?,0,0) ON CONFLICT(day) DO UPDATE SET attempts=attempts+1,points=points+excluded.points',
        date,
        1,
        r.cost,
      )
      run(
        "INSERT OR REPLACE INTO aiusage VALUES(?,?,?,'pending',?,?)",
        id,
        date,
        req,
        r.cost,
        r.provider,
      )
      return date
    })
    first = false
    let text
    try {
      const prompt = {
        essay: '逐句批改英语作文，保留原意，中文解释修改并给一版改写。',
        talk: '与学生进行简短英语对话，温和纠正一句并继续提问。',
        speech: '根据英语转写内容进行英语口语对话和中文反馈，不推断发音。',
        explain: '用中文讲解英语语法，给例句和一道引导题。',
      }[task]
      const response = await fetch(service.url, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(18000),
        headers: {
          'Content-Type': 'application/json',
          ...(service.key ? { Authorization: 'Bearer ' + service.key } : {}),
        },
        body: json({
          model: r.model,
          max_tokens: 700,
          messages: [
            { role: 'system', content: prompt + '仅讨论英语学习，使用适龄表达，拒绝索取联系信息。' },
            { role: 'user', content: input },
          ],
        }),
      })
      if (!response.ok) throw Error()
      text = str((await response.json()).choices[0].message.content, 6000)
      if (/1[3-9]\d{9}|加我微信/.test(text)) throw Error()
    } catch {
      tx(() => {
        run("UPDATE aiusage SET status='failed',cost=0 WHERE uid=? AND req=?", id, req)
        run('UPDATE model_daily SET failed=failed+1 WHERE day=?', date)
      })
      continue
    }
    tx(() => {
      run("UPDATE aiusage SET status='ok' WHERE uid=? AND req=?", id, req)
      run('UPDATE model_daily SET successful=successful+1 WHERE day=?', date)
    })
    revalidate(r)
    return { text, model: r.model }
  }
  check(false, '暂无可用且已授权的模型，输入已保留，可使用离线课程', 503)
}
const rates = new Map()
setInterval(() => {
  rates.clear()
  portfolio.prune()
  run('DELETE FROM session WHERE expires<?', now())
  run('DELETE FROM codes WHERE expires<?', now())
  run('DELETE FROM link_requests WHERE expires<=?', now())
}, 60000).unref()
export const listener = createServer(async (req, res) => {
  const reply = (status, x) => {
    res.writeHead(status, {
      'Content-Type': 'application/json;charset=UTF-8',
      'Cache-Control': 'no-store',
    })
    res.end(json(x))
  }
  try {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    if (req.url === '/payments/alipay/notify' && gateway.mode === 'sandbox') {
      try {
        check(
          req.method === 'POST' &&
            req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'),
        )
        let body = ''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          body += chunk
          check(body.length < 32768)
        }
        const receipt = gateway.verifyNotice(body)
        settle(0, 'pay', receipt.id, receipt.reference, receipt.cents)
        res.writeHead(200, { 'Content-Type': 'text/plain' })
        return res.end('success')
      } catch {
        res.writeHead(400)
        return res.end('failure')
      }
    }
    if (req.url === '/health') return reply(200, { ok: !!one('SELECT 1') })
    if (req.url === '/api') {
      if (req.headers.origin === 'null') res.setHeader('Access-Control-Allow-Origin', 'null')
      res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type')
      res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS')
      if (req.method === 'OPTIONS') {
        res.writeHead(204)
        return res.end()
      }
      check(req.method === 'POST' && req.headers['content-type'] === 'application/json', '格式错误', 400)
      let data = ''
      req.setEncoding('utf8')
      for await (let ch of req) {
        data += ch
        check(data.length < 270000, '请求过大', 413)
      }
      let p = JSON.parse(data),
        auth = ['register', 'login', 'recover', 'erase', 'recoveryCode'].includes(p.op),
        key = req.socket.remoteAddress + (auth ? 'auth' : 'api')
      rates.set(key, (rates.get(key) || 0) + 1)
      check(rates.get(key) < (auth ? 35 : 3000), '请求过多，请稍后重试', 429)
      return reply(200, await api(p, (req.headers.authorization || '').replace(/^Bearer /, '')))
    }
    let path = req.url === '/' ? 'index.html' : req.url.split('?')[0].slice(1)
    const mime = {
      html: 'text/html;charset=utf-8',
      js: 'text/javascript',
      css: 'text/css',
      mp4: 'video/mp4',
      m4a: 'audio/mp4',
      svg: 'image/svg+xml',
    }
    check(/^[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(path) && existsSync('assets/' + path), '未找到', 404)
    let file = 'assets/' + path,
      size = statSync(file).size,
      range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
    res.setHeader('Content-Type', mime[path.split('.')[1]] || 'application/octet-stream')
    if (range) {
      let start = +range[1],
        end = range[2] ? Math.min(size - 1, +range[2]) : size - 1
      check(start <= end, '范围错误', 416)
      res.writeHead(206, {
        'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
        'Content-Length': end - start + 1,
      })
      createReadStream(file, { start, end }).pipe(res)
    } else createReadStream(file).pipe(res)
  } catch (e) {
    if (!e.status) console.error(e.name, e.code)
    reply(e.status || 400, { error: e.status ? e.message : '请求无法处理' })
  }
}).listen(Number(env.PORT || 4188), env.HOST || '127.0.0.1', function () {
  process.send?.({ port: this.address().port })
  console.log('语法岛服务已启动')
})
