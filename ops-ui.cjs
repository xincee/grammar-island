const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('fs'),
  { spawn } = require('child_process'),
  { once } = require('events')
;(async () => {
  const dir = fs.mkdtempSync(require('os').tmpdir() + '/learn-')
  const service = spawn(process.execPath, ['server.mjs'], {
    env: {
      ...process.env,
      ALIPAY_SANDBOX_CONFIG: '',
      MODEL_ENDPOINTS: '',
      HOST: '127.0.0.1',
      ADMIN_PASSWORD: 'demo-password',
      TEST_PAY: '1',
      PORT: '0',
      DATA: dir,
    },
    stdio: ['ignore', 'pipe', 'inherit', 'ipc'],
  })
  const [{ port }] = await once(service, 'message')
  const origin = 'http://127.0.0.1:' + port
  const b = await chromium.launch({ channel: 'chrome' }),
    logs = []
  try {
    async function open() {
      let p = await b.newPage({ viewport: { width: 390, height: 844 } })
      p.setDefaultTimeout(12000)
      p.on('pageerror', (e) => logs.push(e.message))
      p.on('dialog', (d) => d.accept())
      p.on('response', async (r) => {
        if (r.status() >= 400) logs.push([r.status(), r.url(), await r.text().catch(() => '-')])
      })
      await p.goto(origin)
      await p.locator('.option').nth(1).click()
      return p
    }
    const click = (p, t) => p.getByText(t, { exact: true }).first().click()
    async function auth(p, name, reg = false) {
      await click(p, '登录同步')
      if (reg) await click(p, '注册新账号')
      await p.fill('[name=login]', name)
      await p.fill('[name=password]', 'demo-password')
      if (reg) {
        if (!name.startsWith('kidqa')) await p.check('[name=adult]')
        if (name === 'parentqa') await p.selectOption('[name=role]', 'parent')
        await p.check('[name=accept]')
      }
      await p.locator('dialog form button').click()
      await p.waitForFunction(() => account && u && document.querySelector('.hub') && !dlg.open)
      await p.waitForFunction(() => !!record().base)
    }
    fs.mkdirSync('v0.37', { recursive: true })
    const api = async (op, token, body = {}) => {
      const r = await fetch(origin + '/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || '') },
        body: JSON.stringify({ op, ...body }),
      })
      return { status: r.status, data: await r.json() }
    }
    const reg = await api('register', '', {
      login: 'learner_demo',
      password: 'demo-password',
      role: 'student',
      minor: true,
      accept: true,
    })
    assert.equal(reg.status, 200)
    for (const op of ['drillStatus', 'runDrill']) {
      assert.equal((await api(op)).status, 401)
      assert.equal((await api(op, reg.data.token)).status, 403)
    }
    const admin = await open()
    await auth(admin, 'admin')
    const token = await admin.evaluate(() => sessionKey)
    const refresh = () => admin.getByRole('button', { name: '刷新状态' }).click()
    await click(admin, '我的云端')
    await click(admin, '进入管理后台')
    await click(admin, '恢复演练')
    await admin.getByText('先试一次恢复').waitFor()
    const completion = admin.waitForResponse(
      async (res) => res.url().endsWith('/api') && res.request().postDataJSON()?.op === 'runDrill',
    )
    await click(admin, '开始恢复演练')
    const answer = await (await completion).json()
    assert(answer.last.ok)
    assert.equal(answer.last.totals.accounts, 2)
    assert(!JSON.stringify(answer).includes('learner_demo'))
    assert(!JSON.stringify(answer).includes(dir))
    await admin.getByText('最近一次演练通过').waitFor()
    for (const w of [320, 390, 936]) {
      await admin.setViewportSize({ width: w, height: 844 })
      assert(await admin.evaluate(() => dlg.scrollWidth <= dlg.clientWidth + 2))
      if (w === 390) await admin.screenshot({ path: 'v0.37/restore.png' })
    }
    await refresh()
    await admin.getByText('恢复前后数量一致').waitFor()
    assert.equal((await api('runDrill', token)).status, 429)
    const panel = await api('panel', token)
    assert.equal(panel.data.audit.filter((x) => x.op === 'drillVerified').length, 1)
    assert.equal((await api('me', reg.data.token)).status, 200)
    assert(!fs.readdirSync(dir).some((x) => x.startsWith('.rehearsal-')))
    await click(admin, '返回工作台')
    await admin.getByText('完成恢复演练').waitFor()
    assert.deepEqual(logs, [])
    console.log(
      'PASS recovery desk role checks, isolated SQLite child, cooldown, audit, private aggregate report and mobile widths',
    )
  } finally {
    await b.close()
    service.kill()
    if (service.exitCode === null && !service.signalCode) await once(service, 'exit')
    fs.rmSync(dir, { recursive: true, force: true })
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
