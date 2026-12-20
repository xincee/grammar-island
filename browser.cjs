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
    let revokedPage,
      rejectedSync = 0
    async function open() {
      let p = await b.newPage({ viewport: { width: 390, height: 844 } })
      p.setDefaultTimeout(30000)
      p.on('pageerror', (e) => logs.push(e.message))
      p.on('dialog', (d) => d.accept())
      p.on('response', async (r) => {
        if (p === revokedPage && r.status() === 401 && r.request().postDataJSON()?.op === 'sync') {
          rejectedSync++
          return
        }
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
    let a = await open()
    await auth(a, 'daisy', true)
    await a.waitForTimeout(2700)
    assert.match(await a.innerText('.sync-state'), /已同步/)
    await a.screenshot({ path: 'v0.36/home.png' })
    let other = await open()
    await auth(other, 'daisy')
    await other.context().setOffline(true)
    await click(other, '零基础入门 · 什么是主语和主格？')
    await click(other, 'apples · 苹果')
    await click(other, 'She · 她')
    await other.keyboard.press('Escape')
    await click(other, '开始闯关')
    await click(other, '学会了，去练习')
    await click(other, 'goes')
    await click(other, '返回')
    await a.locator('.avatar').click()
    await a.fill('#name', '测试学员')
    await click(a, '保存昵称')
    await a.waitForFunction(() => record().base.body.name === '测试学员')
    await other.context().setOffline(false)
    await other.evaluate(() => sync(true))
    await other.waitForFunction(() => u.name === '测试学员' && u.done[0] && u.coins === 110)
    await a.evaluate(() => sync())
    assert.equal(await a.evaluate(() => u.coins), 110)
    await click(a, '继续零基础 · 第 2 步')
    await a.getByText('The boat is blue.').waitFor()
    assert.deepEqual(await a.evaluate(() => basicProgress().pending), [0])
    await a.keyboard.press('Escape')
    console.log('PASS beginner step and remediation preserved across offline device merge')
    await click(a, '学习统计')
    await a.locator('.weekly').waitFor()
    assert.deepEqual(await a.locator('.weekly .metrics b').allTextContents(), ['1', '1', '100%'])
    assert.equal(await a.locator('.weekly .series > div').count(), 7)
    assert(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await a.screenshot({ path: 'v0.36/weekly.png', fullPage: true })
    console.log('PASS weekly report after offline sync')
    console.log('PASS UI login, offline merge and cloud read')
    let c = await open()
    await auth(c, 'lily', true)
    for (let p of [a, c]) {
      await click(p, '语法 PK')
      await click(p, '真人匹配')
    }
    for (let p of [a, c]) await p.locator('#answers button').first().click()
    await a.waitForSelector('dialog blockquote,dialog .hint')
    assert(
      await a
        .locator('dialog')
        .innerText()
        .then((t) => t.includes('岛友')),
    )
    await c.fill('dialog [name=reason]', '测试本局举报')
    await click(c, '举报本局对手')
    await c.waitForSelector('dialog[open]', { state: 'hidden' })
    await click(a, '屏蔽对手')
    await a
      .getByText(/解除屏蔽/)
      .first()
      .click()
    await a
      .getByText(/解除屏蔽/)
      .first()
      .waitFor({ state: 'hidden' })
    console.log('PASS match report, block and unblock UI')
    await a.keyboard.press('Escape')
    await a.locator('.avatar').click()
    await click(a, '云端中心')
    await click(a, '会员与订单')
    await click(a, '个人会员 · ¥19')
    await click(a, '模拟支付')
    await click(a, '开启会员听写训练')
    await a.locator('#dictation').fill('Listening test')
    await click(a, '慢速 0.75×')
    await click(a, '连听三遍')
    await a.waitForSelector('.speaking', { state: 'attached' })
    await a.evaluate(() => (window.oldAudio = dlg.querySelector('audio')))
    assert.equal(await a.inputValue('#dictation'), 'Listening test')
    await click(a, '返回')
    await a.getByText('模拟退款', { exact: true }).waitFor()
    assert(await a.evaluate(() => oldAudio.paused && oldAudio.dataset.repeats === '0'))
    console.log('PASS member dictation retains input and stops repeat on exit')
    await click(a, '开启会员听写训练')
    const distinct = new Set(),
      sent = []
    const watch = (r) => sent.push(r.postData() || '')
    a.on('request', watch)
    for (let i = 0; i < 5; i++) {
      await a.getByText(new RegExp('专项听写 · ' + (i + 1) + ' / 5')).waitFor()
      const sample = await a.evaluate(() => {
        const src = dlg.querySelector('audio').getAttribute('src')
        return { src, text: example(+src.split('_')[1].split('.')[0]) }
      })
      distinct.add(sample.src)
      if (i === 0) {
        const wrong = 'wrongDraftToken ' + sample.text
        await a.fill('#dictation', wrong)
        await click(a, '检查')
        await a.getByText(/多写.*wrongDraftToken/).waitFor()
        await click(a, '查看完整原句')
        await a.screenshot({ path: 'v0.36/dictation.png' })
        assert(await a.evaluate(() => dlg.scrollWidth <= dlg.clientWidth))
        await click(a, '隐藏提示，重听订正')
        assert.equal(await a.inputValue('#dictation'), wrong)
        assert.equal(await a.locator('#wordFeedback').innerText(), '')
      }
      await a.fill('#dictation', sample.text.toUpperCase())
      await click(a, '检查')
      if (i < 4) await click(a, '下一句')
    }
    await a.getByText('本轮 5 句 · 首次答对 4 · 订正成功 1').waitFor()
    assert.equal(distinct.size, 5)
    assert(!sent.join('').includes('wrongDraftToken'))
    assert(!(await a.evaluate(() => JSON.stringify(localStorage).includes('wrongDraftToken'))))
    a.off('request', watch)
    await click(a, '返回')
    console.log('PASS five unique dictations, retry, summary and local-only draft')
    await click(a, '模拟退款')
    await a.getByText(/已退款/).waitFor()
    console.log('PASS UI match and test checkout')
    let admin = await open()
    await auth(admin, 'admin')
    await click(admin, '我的云端')
    await click(admin, '进入管理后台')
    const schoolId = await admin.evaluate(async () => {
      const { user } = await call('register', {
        login: 'oceanacademy',
        password: 'demo-password',
        accept: true,
        minor: false,
        role: 'student',
      })
      await call('access', { target: user.id, active: true, role: 'school' })
      return user.id
    })
    await click(admin, '学校授权方案')
    await admin.fill('#school-search', 'academy')
    await click(admin, '搜索学校')
    await admin.locator('.school-link').first().click()
    await admin.getByText('已暂停', { exact: true }).waitFor()
    await admin.check('#contract-form [name=enabled]')
    await admin.uncheck('#contract-form [name=unlimited]')
    await admin.fill('#contract-form [name=capacity]', '18')
    await admin.fill('#contract-form [name=through]', '2099-06-30')
    await click(admin, '保存学校方案')
    await admin.getByText('生效中', { exact: true }).waitFor()
    assert((await admin.innerText('.seat-card')).includes('18 个名额'))
    await admin.waitForTimeout(2600)
    await admin.screenshot({ path: 'v0.36/contract.png' })
    assert(await admin.evaluate(() => dlg.scrollWidth <= dlg.clientWidth))
    await click(admin, '最近的方案变更')
    await admin.getByText(/第 2 版 · 启用/).waitFor()
    await click(admin, '返回')
    await click(admin, '返回工作台')
    const school = await open()
    await auth(school, 'oceanacademy')
    await school.locator('.role-hub').click()
    await click(school, '学校会员名额')
    await school.getByText('生效中', { exact: true }).waitFor()
    assert.equal(await school.locator('#contract-form').count(), 0)
    assert.equal((await school.evaluate(() => call('schoolPlan'))).school.id, schoolId)
    await school.close()
    console.log(
      'PASS admin school plan search, capacity, term, revision history and school read-only dashboard',
    )
    await click(admin, '模型配置')
    await admin.fill('[name=platformLimit]', '0')
    await admin.fill('[name=platformBudget]', '250')
    await click(admin, '保存并审计')
    await click(admin, '模型配置')
    await admin.getByText(/请求 0 \/ 0 次 · 预算 0 \/ 250 分/).waitFor()
    await admin.screenshot({ path: 'v0.36/limits.png' })
    await click(admin, '返回')
    console.log('PASS UI admin sets and reloads platform AI caps')
    await click(admin, '会员套餐')
    await admin.fill('#plan-personal [name=price]', '8.99')
    await admin.fill('#plan-personal [name=days]', '7')
    await click(admin, '保存个人套餐')
    await admin.getByText('套餐已保存', { exact: true }).waitFor()
    await click(admin, '返回工作台')
    await click(a, '返回')
    await click(a, '会员与订单')
    await a.getByText('个人会员 · ¥8.99', { exact: true }).waitFor()
    await a.getByText(/7 天 · 仅本人使用/).waitFor()
    await a.getByText(/个人 · ¥19 · 30 天/).waitFor()
    console.log('PASS UI admin pricing reflected without changing prior orders')
    await click(admin, '举报处理')
    await admin.getByText('测试本局举报', { exact: true }).waitFor()
    await admin.selectOption('[name=decision]', 'insufficient')
    await admin.fill('[name=note]', '仅供内部复核')
    await click(admin, '确认结案')
    await admin.getByText(/内部依据.*仅供内部复核/).waitFor()
    await click(admin, '返回工作台')
    await click(c, '好友与赛季')
    await click(c, '我的举报')
    await c.getByText(/证据不足/).waitFor()
    assert(!(await c.locator('dialog').innerText()).includes('仅供内部复核'))
    console.log('PASS UI moderation and private report receipt')
    await click(admin, '收支日报')
    await admin.waitForSelector('tbody tr')
    assert.equal(await admin.locator('tbody tr').count(), 7)
    await click(admin, '近 30 天')
    await admin.locator('tbody tr').nth(29).waitFor()
    const [download] = await Promise.all([admin.waitForEvent('download'), click(admin, '导出日报 CSV')])
    const csv = fs.readFileSync(await download.path(), 'utf8')
    assert.match(csv, /,1,1900,1900,0/)
    assert(!csv.includes('daisy'))
    await click(admin, '返回工作台')
    console.log('PASS daily finance 7/30 day summaries and anonymized CSV')
    await click(admin, '用户与权限')
    await admin.getByText(/daisy/).waitFor()
    await admin.fill('#lookup', 'lily')
    await click(admin, '搜索账号')
    await admin.getByText(/共 1 个账号/).waitFor()
    assert.equal(await admin.getByText(/daisy/).count(), 0)
    await admin.keyboard.press('Escape')
    await click(admin, '语法库')
    await click(admin, '分级专项练习')
    await click(admin, 'B2 · 进阶备考')
    for (let i = 0; i < 4; i++) {
      await admin.locator('dialog .option').first().click()
      if (i < 3) await click(admin, '下一题')
    }
    await admin.getByText(/本轮答对/).waitFor()
    console.log('PASS UI admin, B2 exam')
    const ids = await admin.evaluate(async () => {
      const ids = []
      for (const login of ['teachera', 'teacherb']) {
        const { user } = await call('register', {
          login,
          password: 'demo-password',
          accept: true,
          minor: false,
          role: 'student',
        })
        await call('access', { target: user.id, role: 'teacher', active: true })
        ids.push(user.id)
      }
      await relations()
      return ids
    })
    await admin.getByPlaceholder('班级名').fill('海岛测试班')
    await admin.locator('[name=target]').fill(String(ids[0]))
    await click(admin, '创建班级')
    await click(admin, '海岛测试班')
    await click(admin, '更换任课教师')
    await admin.getByPlaceholder('新教师编号').fill(String(ids[1]))
    await admin.getByPlaceholder('新教师登录账号').fill('teacherb')
    await click(admin, '确认更换')
    await admin.getByText(/当前教师.*teacherb/).waitFor()
    console.log('PASS UI class creation and teacher handover')
    for (const student of [a, c]) {
      const code = await student.evaluate(async () => (await call('code', { kind: 'class' })).code)
      await admin.getByPlaceholder('学生提供的入班码').fill(code)
      await click(admin, '学生入班')
      await admin.getByText('等待学生确认').waitFor()
      await student.evaluate(() => relations())
      await student.getByText(/海岛测试班.*任课教师 teacherb/).waitFor()
      await click(student, '同意入班')
      await student.getByText('退出 海岛测试班').waitFor()
      await click(admin, '刷新关联')
      await click(admin, '海岛测试班')
    }
    await admin.locator('.student').nth(1).waitFor()
    assert.equal(await admin.locator('.student').count(), 2)
    await admin.fill('#roster-query', 'daisy')
    await click(admin, '选择当前列表')
    assert.equal(await admin.locator('.student:checked').count(), 1)
    await admin.fill('#roster-query', 'lily')
    assert.equal(await admin.locator('.student:checked').count(), 0)
    await admin.fill('#roster-query', '')
    await click(admin, '选择当前列表')
    assert.equal(await admin.locator('.student:checked').count(), 2)
    await click(admin, '清空选择')
    assert.equal(await admin.locator('.student:checked').count(), 0)
    await admin.check('#noSchoolEnd')
    assert(await admin.isDisabled('#schoolEnd'))
    await admin.uncheck('#noSchoolEnd')
    await admin.fill('#schoolEnd', '2099-06-30')
    for (const student of await admin.locator('.student').all()) await student.check()
    await click(admin, '授权所选')
    await admin.getByText(/已授权 2 人/).waitFor()
    assert.equal(await admin.locator('label').filter({ hasText: '授权至 2099-06-30' }).count(), 2)
    await a.evaluate(() => orders())
    await a.getByText(/学校授权至 2099-06-30/).waitFor()
    await a.keyboard.press('Escape')
    console.log('PASS UI batch dated grants and student membership expiry display')
    const instructor = await open()
    await auth(instructor, 'teacherb')
    await instructor.evaluate(() => relations())
    await click(instructor, '海岛测试班')
    await instructor.getByPlaceholder('作业名称').fill('日常习惯')
    await click(instructor, '发布作业')
    await instructor.getByText('海岛测试班', { exact: true }).waitFor()
    await a.evaluate(() => relations())
    await a.selectOption('select[name=answer]', 'goes')
    await click(a, '提交作业')
    await a.getByText('作业答对了').waitFor()
    await c.evaluate(() => relations())
    await c.selectOption('select[name=answer]', 'go')
    await click(c, '提交作业')
    await c
      .locator('dialog .choice-feedback')
      .getByText(/换成 I 或 they/)
      .waitFor()
    await click(c, '换一道题订正')
    await c.selectOption('select[name=answer]', 'rides')
    await click(c, '提交订正')
    await c.getByText('订正成功').waitFor()
    await click(c, '查看作业记录')
    await c.getByText('首次选择 · go', { exact: true }).waitFor()
    await c.getByText(/上次订正/).click()
    await c.getByText(/选择 rides/).waitFor()
    await c.screenshot({ path: 'v0.36/correction.png' })
    await click(instructor, '海岛测试班')
    await instructor.getByText(/作业统计/).click()
    await instructor.getByText(/首次答对 1 · 已订正 1 · 待订正 0 · 未交 0/).waitFor()
    console.log('PASS UI student correction history and class breakdown')
    for (const box of await admin.locator('.student').all()) await box.check()
    await click(admin, '办理毕业或转出')
    await admin.locator('.student').first().waitFor({ state: 'detached' })
    for (const student of [a, c])
      assert.deepEqual(await student.evaluate(async () => (await call('relations')).groups), [])
    console.log('PASS UI two students admitted and graduated together')
    await a.evaluate(() => relations())
    await click(a, '我的作业记录')
    await a.getByText(/答案 goes/).waitFor()
    await a.screenshot({ path: 'v0.36/submissions.png' })
    await click(a, '复习相关语法')
    await a.getByText('学会了，去练习').waitFor()
    console.log('PASS UI assignment, submission, graduation and personal review')
    await a.evaluate(() => securityForm())
    await click(a, '管理登录设备')
    await a.getByText('网页 · 当前登录').waitFor()
    await other.context().setOffline(true)
    const cached = await other.evaluate(() => ({ ticket: ls.ticket, saved: ls[storageKey()] }))
    assert(cached.saved && cached.ticket)
    await click(a, '退出这次登录')
    await a.getByText('退出这次登录').waitFor({ state: 'detached' })
    assert.equal(await a.evaluate(async () => (await call('sessions')).length), 1)
    assert.equal(await other.evaluate(() => ls[storageKey()]), cached.saved)
    revokedPage = other
    await other.context().setOffline(false)
    await other.waitForFunction(() => !localStorage.ticket && !localStorage.identity)
    assert.equal(rejectedSync, 1)
    const denied = await other.request.post(origin + '/api', {
      data: { op: 'me' },
      headers: { Authorization: 'Bearer ' + cached.ticket },
    })
    assert.equal(denied.status(), 401)
    console.log('PASS UI device management, offline copy retained and subsequent server access denied')
    const kid = await open(),
      guardian = await open()
    await auth(kid, 'kidqa', true)
    await auth(guardian, 'parentqa', true)
    await kid.evaluate(() => tutorForm('explain'))
    await kid.getByText('需要家长开启').waitFor()
    const familyCode = await kid.evaluate(async () => (await call('code', { kind: 'family' })).code)
    await guardian.evaluate(() => relations())
    await guardian.fill('[name=code]', familyCode)
    await click(guardian, '绑定孩子')
    await guardian.getByText('等待学生确认').waitFor()
    await kid.evaluate(() => relations())
    await kid.getByText(/家长账号 parentqa/).waitFor()
    await kid.screenshot({ path: 'v0.36/confirm.png' })
    await click(kid, '同意绑定')
    await kid.getByText('解绑家长 parentqa').waitFor()
    await click(guardian, '刷新关联')
    console.log('PASS UI student approval of school and family access')
    await kid.evaluate(() => {
      window.micStarts = 0
      window.IslandShadow = {
        begin(token) {
          window.micStarts++
          shadowEvent(token, 'denied')
        },
        discard() {},
        stop() {},
        play() {},
      }
      shadowLesson(0)
    })
    const tryMic = async (allowed, n) => {
      await click(kid, '开始录音')
      await kid
        .locator('#shadow-status')
        .filter({ hasText: allowed ? /麦克风未允许/ : /需要所有/ })
        .waitFor()
      assert.equal(await kid.evaluate(() => micStarts), n)
    }
    await tryMic(false, 0)
    await click(guardian, '本机跟读录音 · 未开启')
    await guardian.check('#record-consent')
    await click(guardian, '保存录音许可')
    await guardian.getByText('本机跟读录音 · 已开启', { exact: true }).waitFor()
    await tryMic(true, 1)
    await click(guardian, '本机跟读录音 · 已开启')
    await guardian.uncheck('#record-consent')
    await click(guardian, '保存录音许可')
    await guardian.getByText('本机跟读录音 · 未开启', { exact: true }).waitFor()
    await tryMic(false, 1)
    await kid.keyboard.press('Escape')
    await kid.evaluate(() => delete window.IslandShadow)
    console.log(
      'PASS UI guardian local microphone permission, before and after revocation, separate from AI',
    )
    await click(guardian, '管理 AI 权限 · 0 项已开启')
    await guardian.check('input[value=explain]')
    await guardian.screenshot({ path: 'v0.36/permissions.png' })
    await click(guardian, '保存权限')
    await click(guardian, '管理 AI 权限 · 1 项已开启')
    await kid.evaluate(() => tutorForm('explain'))
    await kid.locator('#prompt').waitFor()
    await guardian.uncheck('input[value=explain]')
    await click(guardian, '保存权限')
    await guardian.getByText('管理 AI 权限 · 0 项已开启').waitFor()
    await kid.evaluate(() => tutorForm('explain'))
    await kid.getByText('需要家长开启').waitFor()
    console.log('PASS UI child restricted, parent enables and revokes AI explanations')
    const editor = await open()
    await auth(editor, 'writerqa', true)
    const writer = await editor.evaluate(() => account.id)
    await editor.close()
    await admin.evaluate((target) => call('access', { target, role: 'editor', active: true }), writer)
    const writerPage = await open()
    await auth(writerPage, 'writerqa')
    await writerPage.evaluate(async () => {
      await panel()
      contentPanel()
    })
    await click(writerPage, '新增课程')
    const values = [
      '海滩例句',
      'Beach',
      '学习复数',
      'Two boats.',
      'Two ___.',
      'boats',
      'boat',
      'a boat',
      'two 指两个',
    ]
    for (const [i, v] of values.entries()) await writerPage.fill('[name=v' + i + ']', v)
    await click(writerPage, '提交审核')
    await writerPage.locator('dialog').waitFor({ state: 'hidden' })
    await admin.evaluate(async () => {
      await panel()
      contentPanel()
    })
    await click(admin, '查看题目和修改')
    await click(admin, '审核通过并发布')
    await admin.getByText(/已通过 · 线上可见/).waitFor()
    await writerPage.evaluate(async () => {
      await panel()
      contentPanel()
    })
    await click(writerPage, '编辑')
    await writerPage.fill('[name=v0]', '海边练习')
    await click(writerPage, '提交审核')
    await writerPage.locator('dialog').waitFor({ state: 'hidden' })
    await admin.evaluate(async () => {
      await panel()
      contentPanel()
    })
    await click(admin, '查看题目和修改')
    assert.equal(await admin.locator('del').innerText(), '海滩例句')
    await admin.fill('[placeholder=退回原因]', '请完善例句')
    await click(admin, '退回修改')
    await admin.getByText(/退回原因 · 请完善例句/).waitFor()
    assert.equal(await a.evaluate(async () => (await call('me')).lessons[0].title), '海滩例句')
    console.log('PASS UI author submission, independent release, change comparison and rejection')
    assert.deepEqual(logs, [])
  } finally {
    console.log(logs)
    await b.close()
    service.kill()
    fs.rmSync(dir, { recursive: true, force: true })
  }
})()
