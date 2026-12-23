const assert = require('node:assert/strict')
const fs = require('node:fs'),
  { pathToFileURL } = require('node:url'),
  { chromium } = require('playwright')
const build = 'v0.37'
fs.mkdirSync(build, { recursive: true })
;(async () => {
  const b = await chromium.launch({ channel: 'chrome' })
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    p.setDefaultTimeout(4200)
    const errors = [],
      traffic = []
    let confirm = true,
      confirmations = 0
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) traffic.push(r.url())
    })
    p.on('dialog', (d) => {
      confirmations++
      return confirm ? d.accept() : d.dismiss()
    })
    const click = (s) => p.getByRole('button', { name: s, exact: true }).click()
    const shot = (id) => p.screenshot({ path: build + '/cove-' + id + '.png' })
    const state = () => p.evaluate(() => u)
    const width = async () =>
      assert(
        await p.evaluate(() =>
          [
            document.documentElement,
            document.querySelector('dialog[open]'),
            document.querySelector('#cove-ui'),
          ]
            .filter(Boolean)
            .every((e) => e.scrollWidth <= e.clientWidth + 2),
        ),
      )
    await p.goto(pathToFileURL(process.cwd() + '/assets/index.html').href)
    await p.locator('.mode-choice').first().click()
    await click('我的宠物')
    await p.evaluate(() => ($('#toast').hidden = true))
    await width()
    await shot('day')
    await p.locator('.cove-lots button').first().click()
    assert((await p.locator('dialog').innerText()).includes('通过'))
    await click('返回家园')
    await click('用英语布置')
    assert.equal(await p.locator('.cove-props button').count(), 2)
    await p.locator('[data-cove="where-1"]').focus()
    await p.keyboard.press('Enter')
    assert(await p.locator('[data-cove="where-1"]').evaluate((e) => document.activeElement === e))
    await p.click('[data-cove="color-1"]')
    assert.equal(await p.locator('.spoken-line').innerText(), 'Put the shell under the blue table.')
    await click('放到岛上')
    assert.equal((await state()).cove.stamps, 1)
    assert.equal(await p.locator('.cove-echo b').innerText(), 'The shell is under the blue table.')
    await p.locator('.cove-echo summary').click()
    assert((await p.locator('.cove-note').innerText()).includes('The shell 是主语'))
    await width()
    await shot('lesson')
    await click('撤销上次移动')
    assert.deepEqual((await state()).cove.places, [0, 5, -1, -1, -1, -1])
    assert.equal((await state()).cove.stamps, 1)
    await click('自己写指令')
    const write = async (text) => {
      await p.fill('#cove-sentence', text)
      await click('放到岛上')
    }
    await write('Place the gift beside the red table.')
    assert.match(await p.innerText('#cove-alert'), /没解锁/)
    await write('Put this address in a mailbox')
    assert.match(await p.innerText('#cove-alert'), /还听不懂/)
    await write('Put the shell under the blue table.')
    assert.equal((await state()).cove.places[0], 4)
    assert.equal(await p.inputValue('#cove-sentence'), '')
    confirm = false
    await write('Place the ball under the blue table.')
    assert.equal((await state()).cove.places[1], 5)
    confirm = true
    await click('放到岛上')
    assert.deepEqual((await state()).cove.places, [5, 4, -1, -1, -1, -1])
    assert.equal(confirmations, 2)
    await click('收起皮球')
    assert.equal((await state()).cove.places[1], -1)
    await click('返回家园')
    await click('极光')
    await p.reload()
    await click('我的宠物')
    assert.equal((await state()).cove.light, 2)
    assert.deepEqual((await state()).cove.places, [5, -1, -1, -1, -1, -1])
    assert(
      !/Put the shell under|Place the ball under|in a mailbox/.test(
        await p.evaluate(() => JSON.stringify(localStorage)),
      ),
    )
    await click('50 积分领养俊毅')
    await p.evaluate(() => {
      buy(3)
      buy(1)
      buy(1)
      buy(2)
      construct(0)
      $('#toast').hidden = true
    })
    const adopted = await state()
    assert.equal(adopted.coins, 20)
    assert.deepEqual(adopted.items, [1])
    assert.deepEqual(adopted.home || [], [])
    const conflict = await p.evaluate(() => {
      const base = { ...u, coins: 100, adopt: false, items: [], food: 0, dress: 0, home: [] }
      const local = {
        ...base,
        coins: 10,
        adopt: true,
        dress: 1,
        items: [1],
        food: 1,
        cove: { light: 1, places: [0, 5, -1, -1, -1, -1], stamps: 1 },
      }
      return merge(base, local, { ...base, coins: 40, home: [1, 2, 3] })
    })
    assert.deepEqual(
      [conflict.coins, conflict.adopt, conflict.food, conflict.dress, conflict.items],
      [40, false, 0, 0, []],
    )
    console.log(
      'PASS word cards, keyboard, private typed commands, swap, undo, reload, adoption and spending conflicts',
    )
    await p.evaluate(() => {
      u.coins = 160
      u.seals = [0, 1, 2, 3]
      go(4)
      $('#toast').hidden = true
    })
    for (let i = 0; i < 4; i++) {
      await p.locator('.cove-lots button').nth(i).click()
      await click('花 20 积分建造')
      await p.evaluate((i) => {
        construct(i)
        $('#toast').hidden = true
      }, i)
      await click('返回家园')
    }
    assert.equal((await state()).coins, 80)
    for (let i = 0; i < 8; i++) await click('购买并喂食')
    assert.equal((await state()).food, 8)
    assert.equal((await state()).coins, 0)
    assert.equal(await p.locator('.cove-stat b').innerText(), '海岛守护者')
    await p.evaluate(() => {
      u.name = '测试昵称不可分享'
      $('#toast').hidden = true
    })
    await click('用英语布置')
    await click('自己写指令')
    for (const line of [
      'Move the ball on the red table.',
      'Put the shell under the blue table.',
      'Place the flowerpot on the blue table.',
      'Move the boat beneath the red table.',
      'Place the gift beside the blue table.',
      'Put the lantern by the red table.',
    ])
      await write(line)
    assert.equal((await state()).cove.stamps, 63)
    await click('返回家园')
    await click('月夜')
    await p.evaluate(() => ($('#toast').hidden = true))
    await shot('night')
    await click('制作英文明信片')
    for (const w of [320, 390, 850, 1120, 390]) {
      await p.setViewportSize({ width: w, height: 844 })
      await width()
      await p.selectOption('#card-choice', '3')
      assert((await p.innerText('#card-art')).includes('The flowerpot is'))
    }
    await p.selectOption('#card-choice', '0')
    assert(!/测试昵称|Put the lantern|<script|https:\/\//.test(await p.innerHTML('#card-art')))
    await shot('card')
    const file = p.waitForEvent('download')
    await p.click('#card-save')
    const download = await file
    const check = (bytes) => {
      assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a')
      assert.equal(bytes.readUInt32BE(16), 1080)
      assert.equal(bytes.readUInt32BE(20), 1440)
      assert(bytes.length > 20000 && bytes.length < 3145728)
      assert(!bytes.includes(Buffer.from('测试昵称')))
    }
    assert.equal(download.suggestedFilename(), 'GrammarIsland-Postcard.png')
    const png = fs.readFileSync(await download.path())
    check(png)
    fs.writeFileSync(build + '/island-postcard.png', png)
    await p.evaluate(() => {
      window.IslandPortfolio = {
        saveCard(data) {
          window.actualPng = data
          window.cardEvent('cancelled')
        },
      }
    })
    await p.click('#card-save')
    await p.locator('#card-status').filter({ hasText: '已取消' }).waitFor()
    check(Buffer.from(await p.evaluate(() => window.actualPng), 'base64'))
    assert(await p.locator('#card-choice').isEnabled())
    await click('继续布置')
    for (const w of [320, 390, 850, 1120]) {
      await p.setViewportSize({ width: w, height: 800 })
      await width()
    }
    assert.deepEqual(errors, [])
    assert.deepEqual(traffic, [])
    console.log(
      'PASS six seaside missions, all four buildings, 3 growth stages, bilingual PNG and simulated Android cancel, no HTTP',
    )
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
