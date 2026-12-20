const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process'),
  { chromium } = require('playwright')
;(async () => {
  let b
  try {
    const release = Number(require('./package.json').version.split('.')[1])
    const previous = Array.from(
      { length: release - 3 },
      (_, i) => 'v0.' + (i + 3) + '/GrammarIsland.apk',
    )
    for (const old of ['../android/v0.2/GrammarIsland.apk', ...previous]) {
      if (!fs.existsSync(old)) {
        console.log('SKIP unavailable ' + old)
        continue
      }
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'island-upgrade-'))
      let p
      try {
        b ??= await chromium.launch({ channel: 'chrome' })
        p = await b.newPage()
        const errors = []
        p.on('pageerror', (e) => errors.push(e.message))
        p.setDefaultTimeout(30000)
        execFileSync('unzip', ['-q', old, 'assets/*', '-d', dir])
        const url = require('node:url').pathToFileURL(dir + '/assets/index.html').href
        await p.goto(url)
        await p.locator('.option').first().click()
        const click = (t) => p.getByText(t, { exact: true }).first().click()
        await click('开始闯关')
        await click('学会了，去练习')
        await click('goes')
        await click('返回')
        let saved = await p.evaluate(() => JSON.parse(localStorage.progress))
        assert.equal(saved.coins, 110)
        await p.goto('about:blank')
        fs.rmSync(dir + '/assets', { recursive: true })
        fs.cpSync('assets', dir + '/assets', { recursive: true })
        await p.goto(url)
        await p.waitForSelector('.teachers')
        for (const key of ['done', 'coins', 'name', 'marks', 'items', 'food'])
          assert.deepEqual(await p.evaluate((k) => u[k], key), saved[key], key)
        await click('学习统计')
        await p.locator('.weekly').waitFor()
        assert.deepEqual(errors, [])
        console.log('PASS Chrome retained lesson, balance and profile after asset upgrade from ' + old)
      } finally {
        await p?.close()
        fs.rmSync(dir, { recursive: true, force: true })
      }
    }
  } finally {
    await b?.close()
  }
})()
