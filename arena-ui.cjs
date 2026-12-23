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
    const kid = await open(),
      guardian = await open()
    const ready = (p, text) => p.getByText(text, { exact: true }).first().waitFor()
    await kid.setViewportSize({ width: 320, height: 700 })
    await auth(kid, 'kidqa', true)
    await auth(guardian, 'parentqa', true)
    const code = await kid.evaluate(async () => {
      u.name = '风筝'
      u.films = { 0: 3 }
      await save()
      await sync()
      return (await call('code', { kind: 'family' })).code
    })
    await guardian.evaluate((code) => call('bind', { code }), code)
    await kid.evaluate(() => relations())
    await click(kid, '同意绑定')
    await ready(kid, '解绑家长 parentqa')
    await guardian.evaluate(() => relations())
    const width = async (p) =>
      assert(
        await p.evaluate(
          () => dlg.scrollWidth <= dlg.clientWidth && document.documentElement.scrollWidth <= innerWidth,
        ),
      )
    await kid.keyboard.press('Escape')
    await click(kid, '语法 PK')
    await click(kid, '真人匹配')
    await ready(kid, '暂时不能匹配')
    await width(kid)
    await click(kid, '离线模拟赛')
    await kid.locator('dialog .option').first().waitFor()
    await kid.keyboard.press('Escape')
    await click(guardian, '线上匹配保护')
    assert.equal(await guardian.inputValue('#guard-count'), '0')
    await guardian.selectOption('#guard-count', '3')
    await click(guardian, '保存每日局数')
    await guardian.getByText(/每天 3 局/).waitFor()
    await width(guardian)
    await guardian.waitForFunction(() => document.querySelector('#toast').hidden)
    await guardian.screenshot({ path: 'v0.37/arena-family.png' })
    await click(kid, '匹配规则')
    await ready(kid, '开始匹配')
    await width(kid)
    await kid.setViewportSize({ width: 390, height: 844 })
    await kid.screenshot({ path: 'v0.37/arena-season.png' })
    await kid.keyboard.press('Escape')
    const second = await open()
    await auth(second, 'kidqa2', true)
    const other = await second.evaluate(async () => ({
      code: (await call('code', { kind: 'family' })).code,
      id: account.id,
    }))
    await guardian.evaluate((code) => call('bind', { code }), other.code)
    await second.evaluate(() => relations())
    await click(second, '同意绑定')
    await ready(second, '解绑家长 parentqa')
    await guardian.evaluate((id) => arenaGuard(id), other.id)
    await guardian.selectOption('#guard-count', '3')
    await click(guardian, '保存每日局数')
    await guardian.getByText(/每天 3 局/).waitFor()
    await second.keyboard.press('Escape')
    await click(second, '语法 PK')
    await click(kid, '真人匹配')
    await click(second, '真人匹配')
    for (const p of [kid, second]) await p.locator('#answers .option').first().waitFor()
    await guardian.selectOption('#guard-count', '0')
    await click(guardian, '保存每日局数')
    for (const p of [kid, second]) await ready(p, '本局已结束')
    await guardian.getByText(/需要所有已绑定家长/).waitFor()
    await guardian.selectOption('#guard-count', '3')
    await click(guardian, '保存每日局数')
    await guardian.getByText(/每天 3 局/).waitFor()
    for (const p of [kid, second]) await click(p, '重新匹配')
    for (const p of [kid, second]) await p.locator('#answers .option').first().click()
    for (const p of [kid, second]) await ready(p, '换个情境再练一题')
    await click(kid, '换个情境再练一题')
    await kid.locator('dialog .option').first().click()
    await ready(kid, '赛后讲解')
    await width(kid)
    await click(kid, '返回挑战赛')
    await click(second, '屏蔽对手')
    await second.getByText(/解除屏蔽/).click()
    await second.getByText(/解除屏蔽/).waitFor({ state: 'detached' })
    assert.equal(await second.locator('[name=target]').count(), 0)
    await click(second, '我的赛季记录')
    await second.locator('.season-ledger').first().waitFor()
    await width(second)
    await second.screenshot({ path: 'v0.37/arena-history.png' })
    console.log(
      'PASS minor closed access, guardian opt-in, in-match stop, re-enable, opaque blocking and unscored alternate drill',
    )
    const admin = await open()
    await auth(admin, 'admin')
    await click(admin, '我的云端')
    await click(admin, '进入管理后台')
    await click(admin, '匹配与赛季')
    await admin.fill('[name=minorLimit]', '1')
    await admin.fill('[name=pairCap]', '2')
    await width(admin)
    await admin.screenshot({ path: 'v0.37/arena-admin.png' })
    await click(admin, '保存匹配规则')
    await ready(admin, '管理工作台')
    await click(admin, '匹配与赛季')
    assert.equal(await admin.inputValue('[name=minorLimit]'), '1')
    assert.equal(await admin.inputValue('[name=pairCap]'), '2')
    await click(kid, '真人匹配')
    await ready(kid, '暂时不能匹配')
    await kid.getByText(/已用完/).waitFor()
    assert.deepEqual(logs, [])
    console.log(
      'PASS mobile administrator updates allowance and ranking rules, previous matches retained in daily cap',
    )
  } finally {
    console.log(logs)
    await b.close()
    service.kill()
    fs.rmSync(dir, { recursive: true, force: true })
  }
})()
