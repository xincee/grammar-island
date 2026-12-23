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
        if (name !== 'kidqa') await p.check('[name=adult]')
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
    const download = async (page) => {
      await page.check('#portfolio-save input[name=safe]')
      const file = page.waitForEvent('download')
      await click(page, '选择保存位置或下载')
      const item = await file
      assert.match(item.suggestedFilename(), /^GrammarIsland-\d{4}-\d\d-\d\d.json$/)
      const path = await item.path()
      const json = JSON.parse(fs.readFileSync(path, 'utf8'))
      await item.delete()
      assert.equal(json.format, 'grammar-island.learning.v1')
      return json
    }
    await kid.locator('.avatar').click()
    await click(kid, '我的学习档案')
    await click(kid, '导出本机游客档案')
    assert.equal((await download(kid)).account, null)
    await kid.evaluate(() => {
      window.IslandPortfolio = {
        save(txt) {
          window.testDownload = JSON.parse(txt)
          portfolioEvent('cancelled')
        },
      }
    })
    await kid.check('[name=safe]')
    await click(kid, '选择保存位置或下载')
    await ready(kid, '已取消保存。')
    assert.equal(await kid.evaluate(() => testDownload.account), null)
    assert(await kid.locator('#portfolio-save button').isEnabled())
    await kid.evaluate(() => delete window.IslandPortfolio)
    await kid.keyboard.press('Escape')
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
    await click(guardian, '查看学习周报')
    await guardian.locator('.weekly').waitFor()
    await kid.keyboard.press('Escape')
    await click(kid, '我的云端')
    await click(kid, '我的学习档案')
    await click(kid, '谁能看我的记录')
    await click(kid, '停止分享学习概况')
    await ready(kid, '恢复分享学习概况')
    await guardian.evaluate(() => relations())
    assert.equal(await guardian.getByText('查看学习周报', { exact: true }).count(), 0)
    await guardian.getByText(/学习概况未分享/).waitFor()
    assert(await kid.evaluate(() => dlg.clientWidth >= dlg.scrollWidth))
    await click(kid, '近 30 天访问记录')
    await ready(kid, '学习周报')
    await ready(kid, '学习概况')
    await kid.waitForTimeout(2500)
    await kid.screenshot({ path: 'v0.37/views.png' })
    await click(kid, '谁能看我的记录')
    await click(kid, '恢复分享学习概况')
    await ready(kid, '停止分享学习概况')
    await guardian.evaluate(() => relations())
    await ready(guardian, '查看学习周报')
    await click(kid, '返回我的档案')
    await kid.waitForTimeout(2600)
    await kid.screenshot({ path: 'v0.37/portfolio.png' })
    await click(kid, '导出个人学习档案')
    await kid.fill('input[name=password]', 'demo-password')
    const profile = await download(kid)
    assert.equal(profile.account.login, 'kidqa')
    assert.equal(profile.profile.body.name, '风筝')
    assert.deepEqual(profile.profile.body.films, { 0: 3 })
    assert(!JSON.stringify(profile).includes('parentqa'))
    assert.equal(await kid.inputValue('input[name=password]'), '')
    console.log(
      'PASS guest and authenticated download, cancelled Android picker simulation, guardian summary withdrawal and access history',
    )
    await click(kid, '返回我的档案')
    await click(kid, '返回云端中心')
    await click(kid, '账号安全')
    await click(kid, '修改密码')
    await kid.fill('input[name=password]', 'demo-password')
    await kid.fill('input[name=next]', 'new-demo-password')
    await kid.fill('input[name=again]', 'other-demo-password')
    await click(kid, '保存密码并退出所有设备')
    await ready(kid, '两次输入的新密码不一样。')
    await kid.fill('input[name=again]', 'new-demo-password')
    const reload = kid.waitForEvent('load')
    await click(kid, '保存密码并退出所有设备')
    await reload
    assert(await kid.evaluate(() => !localStorage.ticket && !localStorage.identity))
    await click(kid, '登录同步')
    await kid.fill('[name=login]', 'kidqa')
    await kid.fill('[name=password]', 'new-demo-password')
    await click(kid, '登录')
    await kid.waitForFunction(() => account?.login === 'kidqa' && u?.name === '风筝')
    assert(await kid.evaluate(() => !JSON.stringify(localStorage).includes('new-demo-password')))
    assert.deepEqual(logs, [])
    console.log(
      'PASS password form rejects mismatch, clears local session and restores portfolio with new password',
    )
  } finally {
    console.log(logs)
    await b.close()
    service.kill()
    fs.rmSync(dir, { recursive: true, force: true })
  }
})()
