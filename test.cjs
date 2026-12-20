const { chromium } = require('playwright'),
  assert = require('assert')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome' }),
    p = await b.newPage({ viewport: { width: 360, height: 780 } }),
    errors = []
  try {
    p.setDefaultTimeout(30000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('requestfailed', (r) => {
      if (!r.url().endsWith('.mp4')) console.log('failed', r.url())
    })
    await p.goto('file://' + process.cwd() + '/assets/index.html')
    const click = (x) => p.getByText(x, { exact: true }).first().click()
    const back = () => p.evaluate(() => window.islandBack())
    await p.locator('.option').first().click()
    const outgoing = []
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) outgoing.push(r.url())
    })
    await click('AI 学伴')
    await click('离线英文自查')
    await click('试用例句')
    assert.equal(await p.locator('#checks article').count(), 2)
    for (let i = 0; i < 2; i++) await click('采用这条建议')
    assert.equal(await p.inputValue('#draft'), "She doesn't like rain. We have gone to the island.")
    await p.fill('#draft', 'They is here. i must ate. <img src=x>')
    await click('检查草稿')
    assert.equal(await p.locator('#checks article').count(), 3)
    assert.equal(await p.locator('#checks img').count(), 0)
    await back()
    assert.deepEqual(outgoing, [])
    assert(!(await p.evaluate(() => JSON.stringify(localStorage).includes('must ate'))))
    console.log('PASS offline grammar checks, selective corrections, no HTTP or draft persistence')
    const motion = (selector) =>
      p
        .locator(selector)
        .first()
        .evaluate((el) => getComputedStyle(el).animationName)
    assert.equal(await p.locator('.teachers .actor').count(), 4)
    await p.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(await motion('.teachers .eyes'), 'blinkArt')
    await click('开始闯关')
    assert.equal(await motion('dialog .flower'), 'flowerArt')
    await p.waitForFunction(() => document.querySelector('video').duration > 0)
    await click('学会了，去练习')
    await click('go')
    assert.equal(await motion('dialog .glasses'), 'liftArt')
    await back()
    await click('错题本')
    await p.getByText('当时选了 go', { exact: true }).waitFor()
    await p.getByText('正确答案 · goes', { exact: true }).waitFor()
    await p.screenshot({ path: 'v0.36/mistakes.png' })
    await click('一般现在时 · 重新挑战')
    await click('rides')
    assert.equal(await motion('dialog .hearts'), 'heartArt')
    await p.evaluate(() => {
      for (const a of document.querySelector('.rewardArt').getAnimations({ subtree: true })) {
        a.pause()
        a.currentTime = 700
      }
    })
    await p.screenshot({ path: 'v0.36/reward.png' })
    await click('返回')
    await p.reload()
    await p.waitForSelector('.teachers')
    assert.equal(await p.evaluate(() => u.coins), 110)
    await click('错题本')
    assert.equal(await p.locator('dialog .soft').count(), 0)
    await click('已订正 · 1')
    await p.getByText('当时选了 go', { exact: true }).waitFor()
    await p.getByText(/复习日/).waitFor()
    await p.evaluate(() => {
      const prior = structuredClone(u)
      prior.errors[0] = today()
      const missed = structuredClone(prior),
        solved = structuredClone(u)
      missed.history['888'] = {
        topic: 0,
        day: today(),
        at: Date.now(),
        source: 'review',
        correct: false,
        variant: true,
        edition: 1,
        choice: 7,
      }
      missed.review[0] = { n: 0, lastVariant: true, due: date(1) }
      for (const next of [merge(prior, missed, solved), merge(prior, solved, missed)]) {
        if (!next.errors[0] || next.review[0].n !== 0) throw Error('lost new miss')
      }
      const original = u
      u = merge(prior, solved, missed)
      mistakeBook()
      u = original
    })
    await p.getByText('当时选了 riding', { exact: true }).waitFor()
    await p.locator('dialog .choice-feedback').getByText(/骑时还需要 is/).waitFor()
    await p.getByText('正确答案 · rides', { exact: true }).waitFor()
    console.log('PASS original answer, corrected archive, variant and both offline merge orders')
    await back()
    for (let age = 0; age < 3; age++) {
      await p.locator('.avatar').click()
      await click('切换学习模式')
      await p.locator('.option').nth(age).click()
      await click('听力屋')
      await p.waitForFunction(() => document.querySelector('audio').duration > 0)
      await p.evaluate(() => {
        const audio=dlg.querySelector('audio')
        audio.loop=true
        return audio.play()
      })
      await p.waitForFunction(() => document.querySelector('audio').currentTime > 0)
      await p.waitForSelector('.speaking .voice', { state: 'attached' })
      await p.waitForFunction(
        () => Number(document.querySelector('.speaking')?.style.getPropertyValue('--opening')) > 0,
      )
      assert.equal(await motion('dialog .voice'), 'none')
      await p.evaluate(() => {
        const audio=dlg.querySelector('audio')
        audio.pause()
        audio.loop=false
      })
      await p.waitForSelector('.speaking', { state: 'detached' })
      assert.equal(await motion('dialog .voice'), 'none')
      if (age === 0) {
        await click('慢速 0.75×')
        assert.equal(await p.locator('audio').evaluate((a) => a.playbackRate), 0.75)
        await p.waitForFunction(
          () =>
            getComputedStyle(document.querySelector('.listen-tools button')).backgroundColor ===
            'rgb(9, 102, 94)',
        )
        await p.screenshot({ path: 'v0.36/listen.png' })
        await p.evaluate(() => {
          const a = dlg.querySelector('audio')
          a.muted = true
          a.currentTime = a.duration * 0.3
          return a.play()
        })
        assert.equal(await p.locator('.speaking').count(), 0)
        await p.evaluate(() => {
          dlg.querySelector('audio').muted = false
        })
        await p.waitForSelector('.speaking', { state: 'attached' })
        await click('连听三遍')
        await click('取消连听')
        assert(await p.locator('audio').evaluate((a) => a.paused))
        await click('慢速 0.75×')
        await p.evaluate(() => {
          const a = dlg.querySelector('audio')
          window.playsEnded = 0
          a.addEventListener('ended', () => playsEnded++)
        })
        await click('连听三遍')
        await p.getByText('三遍已听完').waitFor()
        assert.equal(await p.evaluate(() => playsEnded), 3)
        await click('重听')
        await p.waitForSelector('.speaking', { state: 'attached' })
        await p.emulateMedia({ reducedMotion: 'reduce' })
        await p.waitForSelector('.speaking', { state: 'detached' })
        await p.emulateMedia({ reducedMotion: 'no-preference' })
        console.log('PASS natural audio replay count, mute, seek, slow speed, cancel and reduced motion')
      }
      await p.evaluate(() => {
        let n = document.querySelector('audio').src.split('_').pop().split('.')[0]
        ;[...document.querySelectorAll('.option')].find((v) => v.textContent === example(+n)).click()
      })
      await click('学习相关语法')
      await back()
      assert.equal(await p.evaluate(() => u.coins), 110)
      for (let width of [320, 390, 768]) {
        await p.setViewportSize({ width, height: 800 })
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
    }
    await click('挑战赛')
    assert.equal(await motion('.mentor .cap'), 'saluteArt')
    await click('模拟对战')
    await p.locator('.option').first().click()
    await back()
    await click('我的宠物')
    await click('50 积分领养俊毅')
    await click('购买并喂食')
    assert.equal(await p.evaluate(() => u.food), 1)
    assert.equal(await motion('.feeding .fishArt'), 'fishArt')
    await p.evaluate(() => {
      for (const a of document.querySelector('.feeding').getAnimations({ subtree: true })) {
        a.pause()
        a.currentTime = 480
      }
    })
    assert.equal(
      await p.locator('.feeding .fishArt').evaluate((el) => getComputedStyle(el).opacity),
      '1',
    )
    await p.locator('.pet').screenshot({ path: 'v0.36/feeding.png' })
    await p.evaluate(() => {
      for (const a of document.querySelector('.feeding').getAnimations({ subtree: true }))
        a.currentTime = 3000
    })
    assert.equal(
      await p.locator('.feeding .fishArt').evaluate((el) => getComputedStyle(el).opacity),
      '0',
    )
    await p.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await motion('.feeding .fishArt'), 'none')
    await p.evaluate(() => go(0))
    assert.equal(
      await p.evaluate(
        () => document.getAnimations().filter((a) => a.effect.target.closest('.actor')).length,
      ),
      0,
    )
    console.log('PASS five animated characters, playback pause, feeding keyframes and reduced motion')
    assert.deepEqual(errors, [])
    console.log('PASS')
  } finally {
    console.log(errors)
    await b.close()
  }
})()
