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
    const admin = await open(),
      buyer = await open()
    await auth(admin, 'admin')
    await auth(buyer, 'valley', true)
    await click(admin, '我的云端')
    await click(admin, '进入管理后台')
    await click(admin, '退款审核')
    await click(admin, '新订单退款方式 · 直接模拟退款')
    await admin.check('#review-refunds')
    await click(admin, '保存退款方式')
    await admin.getByText('新订单退款方式 · 人工审核', { exact: true }).waitFor()
    await click(buyer, '我的云端')
    await click(buyer, '会员与订单')
    await buyer.getByText(/新订单退款须由购买者/).waitFor()
    await click(buyer, '个人会员 · ¥19')
    await click(buyer, '模拟支付')
    const submit = async (label) => {
      await click(buyer, label)
      await buyer.selectOption('#refund-reason', 'repeat')
      await click(buyer, '提交退款申请')
      await buyer
        .locator('.hint')
        .filter({ hasText: /等待审核/ })
        .waitFor()
    }
    await submit('申请退款')
    await click(buyer, '撤回退款申请')
    await submit('重新申请退款')
    await click(admin, '刷新')
    await click(admin, '审核申请')
    await admin.selectOption('#refund-result', 'needCheck')
    await click(admin, '不通过')
    await admin.getByText(/当前筛选下没有退款申请/).waitFor()
    await buyer.evaluate(() => orders())
    await buyer.getByText(/需要先核对订单/).waitFor()
    await submit('重新申请退款')
    const suffix = await buyer.evaluate(async () => (await call('orders'))[0].id.slice(-8))
    await admin.fill('#refund-search input', suffix)
    await click(admin, '搜索')
    await admin.getByText('申请 #3', { exact: true }).waitFor()
    await admin.setViewportSize({ width: 320, height: 680 })
    await admin.waitForTimeout(2600)
    assert(await admin.evaluate(() => dlg.scrollWidth <= dlg.clientWidth))
    await admin.screenshot({ path: 'v0.37/refund.png' })
    await click(admin, '审核申请')
    assert(await admin.evaluate(() => dlg.scrollWidth <= dlg.clientWidth))
    await click(admin, '通过并全额退款')
    await admin.getByText(/当前筛选下没有/).waitFor()
    await click(admin, '已结束')
    await admin.getByText(/共 3 笔/).waitFor()
    await admin.getByText('查看记录', { exact: true }).first().click()
    await admin.getByText(/审核通过 · 审核员/).waitFor()
    await buyer.evaluate(() => orders())
    await buyer
      .locator('.hint')
      .filter({ hasText: /申请 #3 · 已退款/ })
      .waitFor()
    assert.equal(await buyer.getByText('开启会员听写训练').count(), 0)
    assert.equal(await buyer.getByText('模拟退款').count(), 0)
    await click(admin, '返回审核列表')
    await click(admin, '核对订单与账本')
    await admin.getByText(/本次核对未发现差异/).waitFor()
    assert(await admin.evaluate(() => dlg.scrollWidth <= dlg.clientWidth))
    assert.deepEqual(logs, [])
    console.log(
      'PASS refund buyer, admin, new policy, withdrawal, rejection, resubmission, search, mobile review and rights reversal',
    )
  } finally {
    console.log(logs)
    await b.close()
    service.kill()
    fs.rmSync(dir, { recursive: true, force: true })
  }
})()
