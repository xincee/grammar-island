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
    fs.mkdirSync('v0.36', { recursive: true })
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
    function within(p) {
      return p.evaluate(
        () => dlg.clientWidth >= dlg.scrollWidth && document.querySelectorAll('#crew').length === 1,
      )
    }
    const buttons = (p, i, k) => p.locator('[data-crew="' + i + '"][data-idx="' + k + '"]').click()
    const go = async (p) => {
      await p.evaluate(() => crewInbox())
      await p.locator('.crew-item').first().click()
    }
    await click(guardian, '发一幕给孩子')
    await ready(guardian, '发给孩子')
    await guardian.locator('#crew select').nth(0).selectOption('0')
    await guardian.locator('#crew select').nth(1).selectOption('0')
    assert(await within(guardian))
    await click(guardian, '发给孩子')
    await ready(guardian, '亲子接力')
    await kid.setViewportSize({ width: 390, height: 844 })
    await go(kid)
    await ready(kid, '看画面配台词')
    assert(await within(kid))
    assert(await kid.locator('#crew-submit').isDisabled())
    await buttons(kid, 0, 2)
    await buttons(kid, 1, 1)
    await click(kid, '合拍看看')
    await kid
      .locator('#crew-result')
      .getByText(/写 She/)
      .waitFor()
    await buttons(kid, 0, 1)
    await buttons(kid, 1, 0)
    await click(kid, '合拍看看')
    await ready(kid, '你演出的另一幕')
    await buttons(kid, 0, 0)
    await buttons(kid, 1, 1)
    await kid.waitForTimeout(1100)
    await kid.screenshot({ path: 'v0.36/crew-words.png' })
    await click(kid, '合拍看看')
    await click(kid, '换个结局考考家长')
    await kid.locator('.crew-back').click()
    await kid.getByText(/已送达。/).waitFor()
    await click(guardian, '刷新结果')
    await ready(guardian, '主语位置用了宾格')
    await click(guardian, '接孩子的回信')
    await ready(guardian, '读台词摆画面')
    await click(guardian, '俊毅递给丹妮老师')
    await click(guardian, '合拍看看')
    await guardian.getByText(/你也演对了回信/).waitFor()
    await go(kid)
    await kid.getByText(/家长也演对了/).waitFor()
    assert.deepEqual(await kid.evaluate(() => u.films), { 0: 3 })
    console.log(
      'PASS two-browser parent/child words, first-case diagnostic, alternative outcome, student reply, inverse challenge and role separation',
    )
    // Enter a verified class using the same API and the normal browser renderer.
    const teacher = await open()
    const api = async (op, p = {}, token = '') => {
      const res = await fetch(origin + '/api', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ ...p, op }),
      })
      const data = await res.json()
      assert(res.ok, op + JSON.stringify(data))
      return data
    }
    const admin = await api('login', { login: 'admin', password: 'demo-password' })
    const user = await api('register', {
      login: 'teachqa',
      password: 'demo-password',
      role: 'student',
      minor: false,
      accept: true,
    })
    await api('access', { target: user.user.id, role: 'teacher', active: true }, admin.token)
    const gid = (await api('createClass', { label: '帆船一班', target: user.user.id }, admin.token)).id
    await auth(teacher, 'teachqa')
    let code2 = await kid.evaluate(async () => (await call('code', { kind: 'class' })).code)
    await teacher.evaluate(([code, gid]) => call('bind', { code, gid }), [code2, gid])
    await kid.evaluate(() => relations())
    await click(kid, '同意入班')
    await ready(kid, '退出 帆船一班')
    await teacher.evaluate(() => relations())
    await click(teacher, '帆船一班')
    await click(teacher, '发一幕给全班')
    await teacher.locator('#crew select').nth(0).selectOption('0')
    await teacher.locator('#crew select').nth(1).selectOption('9')
    await teacher.locator('#crew select').nth(2).selectOption('4')
    assert(await within(teacher))
    await click(teacher, '发给全班')
    await ready(teacher, '全班第一次怎么演')
    await kid.setViewportSize({ width: 320, height: 700 })
    await go(kid)
    await ready(kid, '读台词摆画面')
    assert(await within(kid))
    await buttons(kid, 0, 0)
    await buttons(kid, 1, 1)
    await click(kid, '合拍看看')
    await ready(kid, '你演出的另一幕')
    await buttons(kid, 0, 1)
    await buttons(kid, 1, 0)
    await kid.locator('.crew-weather button').last().click()
    await ready(kid, '没下雨 · 升旗')
    await kid.setViewportSize({ width: 390, height: 844 })
    await kid.evaluate(() => (dlg.scrollTop = 0))
    await kid.waitForTimeout(1050)
    await kid.screenshot({ path: 'v0.36/crew-scene.png' })
    await click(kid, '合拍看看')
    await ready(kid, '这一幕合拍了')
    await click(teacher, '刷新结果')
    await ready(teacher, '下雨时升起蓝旗。')
    await teacher.locator('.crew-bar').click()
    await ready(teacher, '所选演法')
    assert(await within(teacher))
    assert(!(await teacher.locator('#crew').innerText()).includes('kidqa'))
    await click(teacher, '看原来的一幕')
    await ready(teacher, '约定的一幕')
    await teacher.waitForTimeout(1350)
    await teacher.screenshot({ path: 'v0.36/crew-class.png' })
    await click(teacher, '提前收工')
    await ready(teacher, '已收工')
    await kid.evaluate(() => relations())
    await click(kid, '退出 帆船一班')
    await kid.getByText('退出 帆船一班', { exact: true }).waitFor({ state: 'detached' })
    await go(kid)
    await ready(kid, '个人留存')
    console.log(
      'PASS mobile teacher assignment, learner weather simulation, aggregate replay, class closure, personal archive after leaving',
    )
    await guardian.evaluate(() => crewPick())
    await click(guardian, 'kidqa')
    await guardian.locator('#crew select').nth(0).selectOption('0')
    await guardian.locator('#crew select').nth(1).selectOption('3')
    await guardian.locator('#crew select').nth(2).selectOption('4')
    await click(guardian, '发给孩子')
    await ready(guardian, '亲子接力')
    await go(kid)
    await ready(kid, '看画面配台词')
    assert.equal(await kid.locator('.film-label').innerText(), '贝壳')
    await buttons(kid, 0, 0)
    await buttons(kid, 1, 2)
    await click(kid, '合拍看看')
    await ready(kid, '这一幕合拍了')
    assert.deepEqual(logs, [])
    console.log('PASS scene prompt hides the English preposition, no script errors or HTTP failures')
  } finally {
    console.log(logs)
    await b.close()
    service.kill()
    fs.rmSync(dir, { recursive: true, force: true })
  }
})()
