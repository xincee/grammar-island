const fs = require('node:fs'),
  { chromium } = require('playwright'),
  assert = require('node:assert/strict')
const path = require('node:path'),
  { pathToFileURL } = require('node:url')
const studio = require('./assets/screenplay.js')
const build = 'v0.37'
fs.mkdirSync(build, { recursive: true })
;(async () => {
  const b = await chromium.launch({ channel: 'chrome' })
  const errors = [],
    traffic = []
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    p.setDefaultTimeout(12000)
    p.on('request', (r) => {
      if (!r.url().startsWith('file:')) traffic.push(r.url())
    })
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(pathToFileURL(path.join(process.cwd(), 'assets/index.html')).href)
    const click = (t) => p.getByText(t, { exact: true }).first().click()
    const shot = (f) => p.screenshot({ path: build + '/' + f + '.png' })
    const press = (i, j) => p.locator('[data-lane="' + i + '"][data-value="' + j + '"]').click()
    const wide = async () =>
      assert(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            (!dlg.open || dlg.scrollWidth <= dlg.clientWidth),
        ),
      )
    await p.locator('.mode-choice').first().waitFor()
    await shot('welcome')
    await p.locator('.mode-choice').first().click()
    await p.waitForFunction(() => document.getElementById('toast').hidden)
    await p.locator('.film-count').click()
    await click('自己写台词')
    await click('自己写这一幕')
    await wide()
    const enter = async (value) => {
      await p.fill('#ink-text', value)
      await p.click('#ink-check')
    }
    assert(await p.isDisabled('#ink-check'))
    const first = await p.evaluate(() => inkRun.f)
    assert.equal(first.goal.line, 'He gives her the map.')
    await enter('<img src=x onerror=alert(1)>')
    assert.match(await p.innerText('#ink-feedback'), /不代表你写错/)
    assert.equal(await p.evaluate(() => u.takes), undefined)
    await enter('Him gives her the map.')
    assert.match(await p.innerText('#ink-feedback'), /代词要用主格/)
    await click('接着写')
    assert.deepEqual(
      await p.locator('#ink-text').evaluate((el) => [el.selectionStart, el.selectionEnd]),
      [0, 3],
    )
    await enter('She gives him the map.')
    assert.match(await p.innerText('#ink-display'), /俊毅收到/)
    await shot('ink-different')
    await click('想要的画面')
    assert.match(await p.innerText('#ink-display'), /丹妮老师收到/)
    await click('我写的画面')
    await click('改一句再演')
    await enter('He hands the map to her.')
    await wide()
    await shot('ink-match')
    assert.match(await p.innerText('#ink-feedback'), /改过之后/)
    assert.equal(await p.locator('#ink-text').count(), 0)
    assert(!(await p.evaluate(() => JSON.stringify(localStorage).includes('He hands'))))
    const saved = await p.evaluate(() => u.takes)
    assert.equal(saved[0][first.day].first, 'subject')
    assert(saved[0][first.day].done)
    await click('听参考台词')
    await p.waitForFunction(() => filmAudio && !filmAudio.paused)
    await click('换个画面自由写')
    assert(await p.evaluate(() => !filmAudio))
    await enter(await p.evaluate(() => inkRun.f.goal.line))
    assert.deepEqual(await p.evaluate(() => u.takes), saved)
    await click('我的台词练习')
    await click('回看写过的台词')
    assert.match(await p.innerText('#ink-stage'), /原文不会保存/)
    await p.reload()
    await p.locator('.ink-home').click()
    await click('自己写这一幕')
    assert.equal(await p.evaluate(() => inkRun.f.m.k), 1)
    await click('给点线索')
    await click('看句式')
    await click('看参考台词')
    assert(await p.isDisabled('#ink-help'))
    await p.reload()
    await p.locator('.ink-home').click()
    await click('自己写这一幕')
    assert.equal(await p.inputValue('#ink-text'), '')
    await enter('Please put the shell on top of the box.')
    assert.match(await p.innerText('#ink-feedback'), /看过线索/)
    await click('再写一幕 · 过去、现在与将来')
    await enter(await p.evaluate(() => inkRun.f.goal.line))
    assert.match(await p.innerText('#ink-feedback'), /第一次就演对了/)
    await click('再写一幕 · 条件与结果')
    await click('模拟晴天')
    await enter('If it rains, we will raise the red flag.')
    assert(await p.isVisible('.ink-switch'))
    await click('模拟下雨')
    await click('想要的画面')
    await readyFlag()
    async function readyFlag() {
      assert.match(await p.innerText('#ink-draw'), /保持原位/)
    }
    await enter(await p.evaluate(() => inkRun.f.goal.line))
    assert.equal(await p.evaluate(() => inkQueue().done), 4)
    assert.equal(await p.evaluate(() => u.coins), 100)
    console.log(
      'PASS local writing, subject guidance, scene comparison, voice cleanup, unaided vs revised vs guided, reload and journal',
    )
    for (const width of [320, 390, 860]) {
      await p.setViewportSize({ width, height: 726 })
      const checks = await p.evaluate(() => {
        const errors = []
        for (let age = 0; age < 3; age++) {
          u.age = age
          for (let k = 0; k < 4; k++) {
            inkMenu()
            if (dlg.scrollWidth > dlg.clientWidth) errors.push([age, k, 'menu'])
            inkStart(k)
            inkHint()
            if (dlg.scrollWidth > dlg.clientWidth) errors.push([age, k, 'prompt'])
            const input = $('#ink-text')
            input.value = inkRun.f.goal.line
            inkTyping()
            inkTry()
            if (!inkRun.correct || dlg.scrollWidth > dlg.clientWidth) errors.push([age, k, 'match'])
          }
        }
        return errors
      })
      assert.deepEqual(checks, [])
      await wide()
    }
    const res = await p.evaluate(() => {
      const day = today(),
        left = { 0: { [day]: { id: 0, goal: 2, first: 'hint', done: false } } },
        right = { 0: { [day]: { id: 0, goal: 2, first: 'match', done: true } } }
      const mixed = merge({ ...u, takes: {} }, { ...u, takes: left }, { ...u, takes: right })
      return mixed.takes[0][day]
    })
    assert.deepEqual(res, { id: 0, goal: 2, done: true, first: 'hint' })
    await p.evaluate(() => go(3))
    await p.locator('.ink-panel').waitFor()
    assert.equal(await p.locator('.ink-skill').count(), 4)
    await p.setViewportSize({ width: 320, height: 780 })
    await wide()
    await p.setViewportSize({ width: 390, height: 844 })
    await p.locator('.ink-panel').scrollIntoViewIfNeeded()
    await shot('ink-progress')
    await p.locator('.ink-skill').nth(2).click()
    await p.locator('#ink-stage').waitFor()
    await wide()
    assert.deepEqual(errors, [])
    assert.deepEqual(traffic, [])
    console.log(
      'PASS 12 themes across three ages and 320–860px widths, no extra requests or saved text, cross-device help preserved',
    )
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
