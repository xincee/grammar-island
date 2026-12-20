const { chromium } = require('playwright'),
  assert = require('assert')
;(async () => {
  let b = await chromium.launch({ channel: 'chrome' }),
    p = await b.newPage({ viewport: { width: 390, height: 844 } }),
    errs = []
  p.on('pageerror', (e) => errs.push(e.message))
  p.setDefaultTimeout(30000)
  try {
    await p.goto('file://' + process.cwd() + '/assets/index.html')
    await p.locator('dialog .option').first().click()
    await p.evaluate(() => {
      const base = { ...u, coins: 100, home: [], adopt: false, items: [], food: 0 }
      const local = { ...base, coins: 0, adopt: true, items: [1], home: [0], dress: 1 }
      const duplicate = merge(base, local, structuredClone(local))
      if (duplicate.coins !== 0 || duplicate.items.length !== 1 || duplicate.home.length !== 1)
        throw Error('duplicate charge')
      const funded = { ...base, coins: 250 }
      if (merge(funded, { ...local, coins: 150 }, { ...local, coins: 150 }).coins !== 150)
        throw Error('double spend')
      const pet = { ...base, adopt: true, coins: 60 }
      const merged = merge(
        pet,
        { ...pet, coins: 0, items: [2], dress: 2 },
        { ...pet, coins: 40, home: [1] },
      )
      if (merged.coins !== 40 || merged.items.length || merged.dress || merged.home[0] !== 1)
        throw Error('overdraft')
      const fed = merge(pet, { ...pet, food: 4, coins: 20 }, { ...pet, food: 3, coins: 30 })
      if (fed.coins !== 0 || fed.food !== 6) throw Error('feed balance')
    })
    console.log('PASS purchase merge, duplicate ownership, concurrent feeding and insufficient balance')

    const tap = (t) => p.getByText(t, { exact: true }).first().click()
    const radio = () => tap('海岛电台 · 给俊毅发消息')
    await radio()
    for (let k = 0; k < 4; k++) {
      await p.locator('.station').nth(k).click()
      const send = (i) => p.locator('[onclick="signalSend(' + k + ',' + i + ')"]').click()
      for (const i of [1, 2]) {
        await send(i)
        assert(!(await p.evaluate((k) => u.radio?.[k], k)))
        if (!k && i === 1) {
          assert((await p.innerText('dialog')).includes('俊毅以为船还没开'))
          await p.screenshot({ path: 'v0.36/radio.png' })
        }
        await tap('换句话说')
      }
      await send(0)
      if (!k) {
        await p.reload()
        await radio()
        await p.locator('.station').first().click()
      } else await tap('换个场景试试')
      await p.fill('#signal-form input', 'wrong')
      await tap('发送消息')
      assert(await p.isVisible('#signal-hint details'))
      await p.fill('#signal-form input', ['left', 'She', 'longer', 'rains'][k])
      await tap('发送消息')
      await tap('回到电台')
    }
    await p.reload()
    assert.deepEqual(await p.evaluate(() => Object.values(u.radio)), [2, 2, 2, 2])
    assert.deepEqual(
      await p.evaluate(
        () =>
          merge({ ...u, radio: {} }, { ...u, radio: { 0: 1, 1: 2 } }, { ...u, radio: { 0: 2, 2: 1 } })
            .radio,
      ),
      { 0: 2, 1: 2, 2: 1 },
    )
    console.log('PASS radio consequences, repair, transfer, resume and merge')
    await p.locator('.voyage').click()
    await p.locator('.locked').first().click()
    assert(!(await p.locator('dialog').isVisible()))
    await p.waitForTimeout(2600)
    await p.screenshot({ path: 'v0.36/map.png' })
    let click = (t) => p.getByText(t, { exact: true }).first().click()
    for (let i = 0; i < 4; i++) {
      if (i === 0) await p.locator('.active').click()
      await p.locator('dialog .soft').first().click()
      for (let j = 0; j < 3; j++) {
        await click('学会了，去练习')
        await p.locator('dialog .option[onclick$=",5)"]').click()
        await click(j === 2 ? '进入拼句关' : '下一关')
      }
      await click('开始拼句挑战')
      if (!i) {
        await click('俊毅提示')
        await p.locator('#words button').first().click()
        await p.locator('#sentence button').first().click()
        await click('重新排列')
      }
      await p.evaluate(() => puzzle.words.forEach((_, i) => toggleWord(i)))
      await click('提交')
      if (i !== 3) await p.locator('dialog .primary').click()
    }
    assert.equal(await p.evaluate(() => u.coins), 340)
    await p.reload()
    await p.locator('.voyage').click()
    assert.equal(await p.locator('.won').count(), 4)
    await p.locator('.won').first().click()
    await click('开始拼句挑战')
    await p.evaluate(() => puzzle.words.forEach((_, i) => toggleWord(i)))
    await click('提交')
    assert.equal(await p.evaluate(() => u.coins), 340)
    assert.deepEqual(errs, [])
    console.log('all islands PASS')
  } finally {
    await b.close()
  }
})()
