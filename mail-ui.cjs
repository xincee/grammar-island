const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')
const mail = require('./assets/mail.js')
const tasks = require('./assets/letter-prompts.js')
const version = 'v0.36'
const first = '2026-12-31',
  day = (n) => new Date(Date.parse(first) + 86400000 * n).toISOString().slice(0, 10)
function check() {
  const seen = new Set()
  assert.deepEqual(
    tasks.sets.map((s) => s.length),
    [9, 9, 9, 9],
  )
  let alternatives = 0
  for (const [k, set] of tasks.sets.entries()) {
    for (const [id, q] of set.entries()) {
      assert(!seen.has(q.model))
      seen.add(q.model)
      for (const sentence of q.accepted) {
        assert.equal(
          tasks.evaluate(k, id, '  ' + sentence.toUpperCase().replaceAll(' ', '  ') + '。 ').type,
          'matched',
        )
        alternatives++
      }
      for (const mismatch of ['', 'No.', 'What?', '我不知道', q.model + ' not', q.model + '?'])
        assert.notEqual(tasks.evaluate(k, id, mismatch).type, 'matched')
      if (q.reversed) assert.equal(tasks.evaluate(k, id, q.reversed).type, 'retry')
      if (q.opposite) assert.equal(tasks.evaluate(k, id, q.opposite).type, 'retry')
    }
  }
  assert.equal(tasks.evaluate(0, 6, 'The train HAS already left.').type, 'matched')
  assert.equal(tasks.evaluate(0, 6, 'The train will leave.').type, 'retry')
  assert.equal(tasks.evaluate(1, 0, 'Her helps him.').type, 'retry')
  assert.equal(tasks.evaluate(3, 0, 'We’ll stay home if it rains.').type, 'matched')
  assert.equal(tasks.evaluate(3, 0, 'If it will rain, we will stay home.').type, 'retry')
  assert.equal(tasks.evaluate(0, 6, 'The train is gone.').type, 'unknown')
  console.log(
    'PASS 36 different age-specific letter tasks, ' +
      alternatives +
      ' sentence patterns, semantic mixups and uncertain wording',
  )
  for (let age = 0; age < 3; age++) {
    let card = { start: first, log: {} }
    const status = (n) => mail.overview(card, age, day(n))
    assert(!status(0).ready)
    assert(status(1).ready)
    const original = status(1).id
    card = mail.answer(card, age, day(1), original, false)
    assert.equal(status(1).entry.result, 'hint')
    assert.equal(mail.overview(card, (age + 1) % 3, day(1)).id, original)
    card = mail.answer(card, age, day(1), original, true)
    assert.equal(status(1).entry.result, 'guided')
    assert.equal(status(1).stamps.length, 0)
    assert.equal(status(1).due, day(2))
    assert.notEqual(status(2).id, original)
    for (const [i, n] of [2, 5, 12].entries()) {
      assert(!status(n - 1).ready)
      assert(status(n).ready)
      card = mail.answer(card, age, day(n), status(n).id, true)
      assert.equal(status(n).stamps.length, i + 1)
      assert.equal(mail.answer(card, age, day(n), 0, true), card)
    }
    assert(status(42).complete)
    assert.equal(status(42).ready, false)
    assert.equal(new Set(status(42).stamps.map((s) => s.id)).size, 3)
    assert(mail.valid({ 0: card }, { 0: 2 }))
    assert(!mail.valid({ 0: card }, { 0: 1 }))
  }
  console.log(
    'PASS next day, three and seven day intervals, year rollover, hints, age switch and repeated submission',
  )
  const a = { start: null, log: { [day(0)]: { id: 1, result: 'hint' } } }
  const b = { start: first, log: { [day(1)]: { id: 4, result: 'solo' } } }
  const c = { start: null, log: { [day(0)]: { id: 1, result: 'solo' } } }
  assert.deepEqual(mail.combine(a, c), mail.combine(c, a))
  assert.equal(mail.combine(a, c).log[first].result, 'guided')
  assert.deepEqual(mail.combine(b, b), b)
  assert.deepEqual(mail.combine(mail.combine(a, c), b), mail.combine(a, mail.combine(c, b)))
  assert.equal(mail.overview(mail.combine(b, c), 0, day(3)).stamps.length, 1)
  let card = { start: first, log: {} }
  for (let i = 1; i < 70; i++)
    card = mail.answer(card, 0, day(i), mail.overview(card, 0, day(i)).id, false)
  assert.equal(Object.keys(card.log).length, 32)
  assert(mail.valid({ 0: card }, { 0: 2 }))
  for (const v of [
    { start: '2026-02-30', log: {} },
    { start: null, log: { '2026-02-29': { id: 2, result: 'solo' } } },
    { ...b, text: 'draft' },
    { start: null, log: { [first]: { id: 9, result: 'solo' } } },
    { start: null, log: { [first]: { id: 2, result: 'other' } } },
  ])
    assert(!mail.valid({ 0: v }, { 0: 2 }))
  console.log('PASS letter merge, duplicate days, bounded history, leap-date and field restrictions')
}
async function run() {
  check()
  fs.mkdirSync(version, { recursive: true })
  const b = await chromium.launch({ channel: 'chrome' })
  const errors = [],
    remote = []
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } })
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (req) => {
      if (!req.url().startsWith('file:')) remote.push(req.url())
    })
    const click = (t) => p.getByText(t, { exact: true }).first().click()
    const fit = () =>
      p.evaluate(
        () => dlg.scrollWidth <= dlg.clientWidth && document.documentElement.scrollWidth <= innerWidth,
      )
    const open = async () => {
      await p.locator('.post-inbox').click()
      await p.locator('.post-row.unread').first().click()
    }
    const submit = async (text) => {
      await p.fill('#letter-body', text)
      await p.click('#reply-form button')
    }
    await p.clock.setFixedTime(new Date('2026-12-31T15:58:00Z'))
    await p.goto(pathToFileURL(join(process.cwd(), 'assets/index.html')).href)
    await p.locator('dialog .option').nth(2).click()
    await click('零基础入门 · 什么是主语和主格？')
    await click('看俊毅演一遍 · 谁帮谁？')
    assert.equal(await p.innerText('.role-caption [lang=en]'), 'She helps him.')
    await click('交换角色，再看一次')
    assert.equal(await p.innerText('.role-caption [lang=en]'), 'He helps her.')
    await p.screenshot({ path: version + '/roles.png' })
    await click('轮到我来填词')
    await click('Her')
    assert.match(await p.innerText('#role-check'), /主格/)
    await click('She')
    await click('再填另一个词')
    await click('he')
    assert.match(await p.innerText('#role-check'), /宾格/)
    await click('him')
    await click('回到入门课')
    assert((await p.innerText('dialog')).includes('She likes apples.'))
    await p.emulateMedia({ reducedMotion: 'reduce' })
    await p.setViewportSize({ width: 320, height: 640 })
    for (const [i, sentence] of [
      'She helps him.',
      'He helps her.',
      'I help him.',
      'He helps me.',
      'They help us.',
      'We help them.',
    ].entries()) {
      await p.evaluate((i) => roleStage(0, -1, Math.floor(i / 2), i % 2), i)
      assert.equal(await p.innerText('.role-caption [lang=en]'), sentence)
      assert.equal(
        await p.locator('.role-direction span').evaluate((el) => getComputedStyle(el).animationName),
        'none',
      )
      assert(await fit())
      const [subject, , obj] = sentence.slice(0, -1).split(' ')
      await click('交换角色，再看一次')
      await click('轮到我来填词')
      await click(subject)
      await click('再填另一个词')
      await click(obj)
      assert((await p.innerText('#role-check')).includes(sentence))
    }
    assert.equal(await p.evaluate(() => u.intro), undefined)
    await p.emulateMedia({ reducedMotion: 'no-preference' })
    await p.setViewportSize({ width: 390, height: 844 })
    await p.keyboard.press('Escape')
    console.log(
      'PASS six role swaps, subject and object forms, mistake feedback, reduced motion and return to beginner step',
    )
    await click('海岛电台 · 给俊毅发消息')
    await p.locator('.station').first().click()
    await click('The boat left.')
    await click('换个场景试试')
    await p.fill('#signal-form input', 'left')
    await click('发送消息')
    assert(await p.getByText(/1 月 1 日 收信/).isVisible())
    await p.keyboard.press('Escape')
    assert.equal(await p.locator('.post-inbox').count(), 0)
    await p.clock.setFixedTime(new Date('2026-12-31T16:01:00Z'))
    await p.reload()
    await p.locator('.post-inbox').click()
    assert(await fit())
    await p.screenshot({ path: version + '/mailbox.png' })
    await p.locator('.post-row.unread').click()
    await p.getByText('站台广播', { exact: true }).waitFor()
    assert(await fit())
    await p.screenshot({ path: version + '/letter.png' })
    await submit('This is a private draft phrase')
    assert.match(await p.innerText('#reply-note'), /不能可靠判断/)
    assert(!(await p.evaluate(() => JSON.stringify(localStorage).includes('private draft'))))
    await submit('The train will leave.')
    assert.match(await p.innerText('#reply-note'), /还没发生/)
    await p.reload()
    await open()
    await click('给我一点提示')
    await click('查看示范句')
    await submit('The train has already left.')
    await p.getByText('提示后完成', { exact: true }).waitFor()
    assert.equal(await p.evaluate(() => stampTotal()), 0)
    assert.deepEqual(await p.evaluate(() => u.letters[0].log), {
      '2027-01-01': { id: 6, result: 'guided' },
    })
    await p.clock.setFixedTime(new Date('2027-01-02T02:00:00Z'))
    await p.reload()
    await open()
    await submit('The plane took off.')
    await p.getByText('独立完成 · 邮戳 +1', { exact: true }).waitFor()
    assert.equal(await p.evaluate(() => stampTotal()), 1)
    await p
      .locator('.stamp-result')
      .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
    await p.screenshot({ path: version + '/postmark.png' })
    await click('回到邮局')
    await p.locator('.post-row').first().click()
    assert.match(await p.innerText('dialog'), /1 月 5 日 收信/)
    await p.keyboard.press('Escape')
    await click('学习统计')
    assert.deepEqual(await p.locator('.reply-week span b').allTextContents(), ['1', '1'])
    console.log(
      'PASS real postcard, Beijing midnight, private reply text, reload after a hint, next-day transfer and personal weekly report',
    )
    for (const [age, width] of [
      [0, 320],
      [1, 390],
      [2, 768],
    ]) {
      await p.setViewportSize({ width, height: 700 })
      for (let k = 0; k < 4; k++) {
        await p.evaluate(
          ([age, k]) => {
            u.radio = { [k]: 2 }
            u.letters = {}
            switchAge(age)
            postOffice()
          },
          [age, k],
        )
        assert(await fit())
        await p.locator('.post-row.unread').first().click()
        assert(await fit())
        const task = tasks.sets[k][age * 3]
        assert((await p.innerText('dialog')).includes(task.title))
        await submit(task.model + '.')
        assert(await fit())
        assert.equal(await p.evaluate(() => stampTotal()), 1)
        assert(!(await p.evaluate((model) => JSON.stringify(localStorage).includes(model), task.model)))
      }
    }
    assert.deepEqual(errors, [])
    assert.deepEqual(remote, [])
    console.log(
      'PASS old postcards, all four islands at three widths, 12 first attempts, no network or retained input',
    )
  } finally {
    await b.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
