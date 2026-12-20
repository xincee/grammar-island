const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { fork } = require('node:child_process')
const { once } = require('node:events')
const { mkdtempSync, rmSync, mkdirSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { pathToFileURL } = require('node:url')
const labs = [],
  errors = []
const password = 'local-teaching-25'
async function lab() {
  const directory = mkdtempSync(join(tmpdir(), 'radio-local-'))
  const child = fork('server.mjs', [], {
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: '0',
      DATA: directory,
      ADMIN_PASSWORD: password,
      ALIPAY_SANDBOX_CONFIG: '',
      TEST_PAY: '',
      MODEL_ENDPOINTS: '',
    },
    stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
  })
  labs.push({ directory, child })
  const [{ port }] = await once(child, 'message')
  return 'http://127.0.0.1:' + port
}
async function auth(p, login, register = false) {
  await p.evaluate(
    async ({ login, register, password }) => {
      await authenticate(register ? 'register' : 'login', {
        login,
        password,
        accept: true,
        adult: true,
        role: 'student',
      })
      if (u.age == null) switchAge(1)
      await sync()
    },
    { login, register, password },
  )
  await p.waitForFunction(() => account && !!record().base && !running)
  assert.match(await p.innerText('main .sync-state'), /已同步/)
}
async function start() {
  const first = await lab(),
    second = await lab()
  const b = await chromium.launch({ channel: 'chrome' })
  try {
    mkdirSync('v0.36', { recursive: true })
    async function open(file = false) {
      const p = await b.newPage({ viewport: { width: 390, height: 844 } })
      p.setDefaultTimeout(30000)
      p.on('dialog', (d) => d.accept())
      p.on('pageerror', (e) => errors.push(e.message))
      await p.goto(file ? pathToFileURL(join(process.cwd(), 'assets/index.html')).href : first)
      await p.locator('dialog .option').first().click()
      return p
    }
    const a = await open(),
      other = await open()
    await auth(a, 'harbor', true)
    await auth(other, 'harbor')
    const space = await a.evaluate(() => account.space)
    assert.equal(space, await other.evaluate(() => account.space))
    assert.match(space, /^[0-9a-f]{32}$/)
    let count = 0,
      keys = []
    await a.route('**/api', async (route) => {
      const body = route.request().postDataJSON()
      if (body.op !== 'sync') return route.continue()
      keys.push(body.key)
      if (++count === 1) {
        const receipt = await route.fetch()
        assert.equal(receipt.status(), 200)
        return route.abort('failed')
      }
      return route.continue()
    })
    // Lost receipt on device A, more work on A and B before the original is retried.
    await a.evaluate(async () => {
      u.coins += 10
      u.done[0] = today()
      u.radio = { 0: 1 }
      await save()
      await sync().catch(() => {})
      clearTimeout(debounce)
    })
    assert.match(await a.innerText('main .sync-state'), /同步中断/)
    assert(await a.evaluate(() => !!record().pending))
    await a.evaluate(async () => {
      u.coins += 10
      u.done[1] = today()
      await save()
      clearTimeout(debounce)
    })
    await other.evaluate(async () => {
      u.name = '小水手'
      u.radio = { 0: 2, 1: 1 }
      await save()
      await sync()
    })
    await a.reload()
    await a.waitForFunction(() => record().base?.body?.done[1] && !running)
    assert.equal(keys[0], keys[1])
    assert.notEqual(keys[1], keys[2])
    assert.deepEqual(await a.evaluate(() => [u.coins, u.name, u.radio]), [120, '小水手', { 0: 2, 1: 1 }])
    await other.evaluate(() => sync())
    assert.deepEqual(await other.evaluate(() => [u.coins, u.name, u.radio]), [
      120,
      '小水手',
      { 0: 2, 1: 1 },
    ])
    console.log(
      'PASS lost receipt, same-key retry after reload, newer local work and remote progress kept exactly once',
    )
    await a.unroute('**/api')
    let phase = 0
    await a.route('**/api', async (route) => {
      const p = route.request().postDataJSON()
      if (p.op === 'sync' && ++phase === 2) return route.abort('failed')
      return route.continue()
    })
    await other.evaluate(async () => {
      u.coins += 10
      u.done[2] = today()
      await save()
      await sync()
    })
    await a.evaluate(async () => {
      u.coins += 10
      u.done[3] = today()
      await save()
      await sync().catch(() => {})
      clearTimeout(debounce)
    })
    assert.equal(phase, 2)
    assert.deepEqual(
      await a.evaluate(() => [
        record().base.body.coins,
        record().draft.coins,
        record().pending.version === record().base.version,
      ]),
      [130, 140, true],
    )
    await a.reload()
    await a.waitForFunction(() => record().base?.body?.coins === 140 && !record().pending && !running)
    await other.evaluate(() => sync())
    assert.equal(await other.evaluate(() => u.coins), 140)
    console.log('PASS reloaded between conflict and retry without losing or doubling points')
    await a.unroute('**/api')
    let release
    const gate = new Promise((r) => (release = r))
    let sent
    const received = new Promise((r) => (sent = r))
    await a.route('**/api', async (route) => {
      if (route.request().postDataJSON().op !== 'sync') return route.continue()
      const response = await route.fetch()
      sent()
      await gate
      await route.fulfill({ response })
    })
    await a.evaluate(async () => {
      u.radio[2] = 1
      await save()
      window.inFlight = sync()
    })
    await received
    await a.evaluate(async () => {
      u.radio[2] = 2
      u.name = '海风'
      await save()
    })
    release()
    await a.evaluate(() => window.inFlight)
    assert.deepEqual(
      await a.evaluate(() => [record().base.body.radio[2], record().base.body.name, record().pending]),
      [2, '海风', undefined],
    )
    await a.unroute('**/api')
    console.log('PASS edits during an upload preserved and flushed before reporting success')
    let reject = true
    await a.route('**/api', (route) => {
      if (reject && route.request().postDataJSON().op === 'sync') {
        reject = false
        return route.fulfill({ status: 400, json: { error: '请检查本机课程' } })
      }
      return route.continue()
    })
    await a.evaluate(async () => {
      u.name = '云帆'
      await save()
      await sync().catch(() => {})
    })
    assert.match(await a.innerText('main .sync-state'), /请检查本机课程/)
    assert.equal(await a.evaluate(() => record().pending), null)
    await a.evaluate(async () => {
      u.name = '灯塔'
      await save()
      await sync()
    })
    assert.equal(await a.evaluate(() => record().base.body.name), '灯塔')
    await a.unroute('**/api')
    console.log('PASS a rejected draft can be corrected without replaying an invalid request')
    let attempts = 0
    await a.route('**/api', (route) => {
      if (route.request().postDataJSON().op === 'sync' && ++attempts === 1)
        return route.fulfill({ status: 503, json: { error: '暂时不可用' } })
      return route.continue()
    })
    await a.evaluate(async () => {
      u.radio[3] = 1
      await save()
      await sync().catch(() => {})
    })
    await a.waitForFunction(() => record().base.body.radio[3] === 1 && !running)
    assert.equal(attempts, 2)
    await a.unroute('**/api')
    console.log('PASS transient failure retries automatically and restores successful status')
    await a.context().setOffline(true)
    await a.evaluate(async () => {
      u.name = '离线水手'
      await save()
      cloud()
    })
    assert.match(await a.innerText('dialog .sync-state'), /联网后自动同步/)
    assert(await a.evaluate(() => dlg.scrollWidth <= dlg.clientWidth))
    await a.screenshot({ path: 'v0.36/offline.png' })
    await a.getByText('仅退出本机并保留进度', { exact: true }).click()
    await a.context().setOffline(false)
    await a.goto(first)
    await a.waitForFunction(() => !account && !!u)
    assert.notEqual(await a.evaluate(() => u.name), '离线水手')
    await auth(a, 'harbor')
    assert.equal(await a.evaluate(() => record().base.body.name), '离线水手')
    console.log(
      'PASS local lock, separate guest identity and offline work restored on same-account login',
    )
    await other.evaluate(() => sync())
    await other.context().setOffline(true)
    const transmitted = []
    for (const p of [a, other]) {
      p.on('request', (req) => transmitted.push(req.postData() || ''))
      await p.evaluate(() => writeLetter(0))
    }
    await a.click('#letter-help')
    await a.evaluate(() => sync())
    const model = await other.evaluate(() => ReplyPractice.sets[0][letterStatus(0).id].model)
    await other.fill('#letter-body', model + '.')
    await other.click('#reply-form button')
    assert.equal(await other.evaluate(() => stampTotal()), 1)
    await other.context().setOffline(false)
    await other.evaluate(() => sync())
    await a.evaluate(() => sync())
    for (const p of [a, other]) {
      assert.equal(await p.evaluate(() => stampTotal()), 0)
      assert.equal(await p.evaluate(() => record().base.body.letters[0].log[today()].result), 'guided')
      assert(!(await p.evaluate((t) => JSON.stringify(localStorage).includes(t), model)))
      await p.keyboard.press('Escape')
    }
    assert(!transmitted.some((t) => t.includes(model)))
    console.log(
      'PASS same-day letter help from another device reconciles without duplicate stamps or sending replies',
    )
    const file = await open(true)
    const hosts = { 'https://a.invalid': first, 'https://b.invalid': second }
    let breakAuth = false
    await file.route('https://**/api', async (route) => {
      const req = route.request(),
        origin = new URL(req.url()).origin
      assert(hosts[origin])
      const headers = {
        'Access-Control-Allow-Origin': 'null',
        'Access-Control-Allow-Methods': 'POST,OPTIONS',
        'Access-Control-Allow-Headers': 'authorization,content-type',
      }
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
      if (breakAuth && req.postDataJSON().op === 'me') return route.abort()
      const response = await file.request.post(hosts[origin] + '/api', {
        data: req.postDataJSON(),
        headers: { authorization: req.headers().authorization || '' },
      })
      await route.fulfill({ status: response.status(), headers, json: await response.json() })
    })
    async function point(host) {
      await file.evaluate(() => cloud())
      await file.fill('dialog [name=url]', 'https://' + host + '.invalid')
      await file.getByText('设置服务地址', { exact: true }).click()
    }
    await point('a')
    breakAuth = true
    assert(
      await file.evaluate(async (password) => {
        try {
          await authenticate('login', { login: 'harbor', password })
        } catch {
          return !account && !ls.ticket && !ls.identity
        }
      }, password),
    )
    breakAuth = false
    await auth(file, 'harbor')
    const originalId = await file.evaluate(() => account.id)
    await file.evaluate(async () => {
      u.name = '只在服务甲'
      await save()
      clearTimeout(debounce)
      forgetIdentity()
    })
    await file.reload()
    await point('b')
    await auth(file, 'harbor', true)
    assert.equal(await file.evaluate(() => account.id), originalId)
    assert.notEqual(await file.evaluate(() => account.space), space)
    assert.equal(await file.evaluate(() => u.name), '小岛主')
    assert.deepEqual(await file.evaluate(() => u.done), {})
    await file.evaluate(() => forgetIdentity())
    await file.reload()
    await point('a')
    await auth(file, 'harbor')
    assert.equal(await file.evaluate(() => record().base.body.name), '只在服务甲')
    console.log(
      'PASS interrupted login stays guest, file client isolates identical logins and IDs across two local services',
    )
    await file.evaluate(async () => {
      u.name = '服务甲本机记录'
      await save()
      clearTimeout(debounce)
      forgetIdentity()
    })
    hosts['https://a.invalid'] = second
    await file.reload()
    await auth(file, 'harbor')
    assert.equal(await file.evaluate(() => u.name), '小岛主')
    console.log('PASS replacement database at the same origin cannot inherit a former account cache')
    const legacy = await open()
    await legacy.evaluate(async (password) => {
      const login = await call('login', { login: 'harbor', password })
      const info = await requestAPI('me', {}, login.token, serviceOrigin())
      const key = 'learner' + login.user.id
      write('identity', login.user)
      ls.ticket = login.token
      write(key + 'base', info.state)
      write(key, { ...info.state.body, name: '旧版离线进度' })
      write(key + 'baserequest', { body: read(key), version: info.state.version, key: keygen() })
    }, password)
    await legacy.reload()
    await legacy.waitForFunction(
      () => account?.space && record().base?.body?.name === '旧版离线进度' && !running,
    )
    assert.equal(await legacy.evaluate(() => ls['learner' + account.id]), undefined)
    assert.equal(await legacy.evaluate(() => u.coins), 140)
    console.log('PASS Legacy ID-only signed-in cache and pending edit migrate to a verified profile')
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
start()
  .finally(async () => {
    for (const { child, directory } of labs) {
      if (child.exitCode === null) {
        const exited = once(child, 'exit')
        child.kill()
        await exited
      }
      rmSync(directory, { recursive: true, force: true })
    }
  })
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
