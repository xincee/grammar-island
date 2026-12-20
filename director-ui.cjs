const fs = require('node:fs'),
  { chromium } = require('playwright'),
  assert = require('node:assert/strict')
const path = require('node:path'),
  { pathToFileURL } = require('node:url')
const studio = require('./assets/screenplay.js')
const build = 'v0.36'
fs.mkdirSync(build, { recursive: true })
let combinations = 0,
  valid = 0
const voice = new Map()
for (let id = 0; id < 36; id++) {
  const m = studio.mission(id)
  assert(m.context && m.task && m.hint)
  let matches = 0,
    mask = 0
  for (let a = 0; a < m.choices[0].length; a++)
    for (let b = 0; b < m.choices[1].length; b++) {
      const x = studio.direct(m, a, b)
      combinations++
      if (!x.valid) {
        assert(!x.match && x.note && [0, 1].includes(x.bad))
        continue
      }
      valid++
      assert.equal(x.line, x.parts.join(''))
      if (x.match) matches++
      assert.equal(x.bit & mask, 0)
      mask |= x.bit
      assert(studio.valid({ [id]: mask }))
      assert.equal(studio.progress({ [id]: x.bit }, m.age).total, Number(x.match))
      assert(x.headline && x.note)
      const name = studio.track(x)
      assert(!voice.has(name) || voice.get(name) === x.line)
      voice.set(name, x.line)
    }
  assert.equal(matches, 1)
  assert(!studio.valid({ [id]: mask + 1 }))
}
assert.equal(voice.size, 51)
assert.deepEqual(studio.combine({ 1: 1, 6: 2 }, { 1: 2, 6: 4, 8: 8 }), { 1: 3, 6: 6, 8: 8 })
console.log(
  'PASS director branches over three ages, ' +
    combinations +
    ' word pairings, ' +
    valid +
    ' playable outcomes, one goal per scene and disjoint masks',
)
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
    await shot('forest')
    await click('开拍第一幕')
    await shot('director')
    assert(await p.isDisabled('#film-play'))
    await press(0, 2)
    await press(1, 1)
    await click('让小岛演一遍')
    assert.match(await p.innerText('#film-hint'), /主格/)
    assert.equal(await p.evaluate(() => u.films), undefined)
    await press(0, 1)
    await press(1, 0)
    await click('让小岛演一遍')
    assert.equal(await p.innerText('.spoken-line'), 'He gives her the map.')
    assert.match(await p.innerText('.film-review'), /丹妮老师收到了地图/)
    assert.equal(await p.evaluate(() => filmProgress().total), 0)
    assert.equal(await p.locator('.handover').evaluate((e) => e.getAnimations().length), 0)
    await shot('opposite')
    await click('听这句话')
    await p.waitForFunction(() => filmAudio?.duration > 0 && !filmAudio.paused)
    await p.evaluate(() => {
      window.playingBefore = filmAudio
    })
    await click('改一句，再拍一次')
    assert(await p.evaluate(() => playingBefore.paused && !filmAudio))
    await press(0, 0)
    await press(1, 1)
    await click('让小岛演一遍')
    assert.equal(await p.innerText('.spoken-line'), 'She gives him the map.')
    assert.match(await p.innerText('.film-review'), /俊毅收到了地图/)
    const profile = await p.evaluate(() => [u.films, u.coins, filmProgress().total])
    assert.deepEqual(profile, [{ 0: 3 }, 100, 1])
    await click('拍下一幕')
    await p
      .getByText(/第二|第 2 幕/)
      .first()
      .waitFor()
    await p.reload()
    await click('接着拍')
    assert.equal(await p.evaluate(() => shoot.m.id), 1)
    await p.emulateMedia({ reducedMotion: 'no-preference' })
    await p.evaluate(() => {
      filmStart(0, [0, 1])
      shootFilm()
    })
    assert.equal(
      await p.locator('.handover').evaluate((e) => getComputedStyle(e).animationName),
      'passGift',
    )
    await p.emulateMedia({ reducedMotion: 'reduce' })
    await p.evaluate(() => filmStart(10, [1, 1]))
    await click('让小岛演一遍')
    assert.match(await p.innerText('.film-label'), /保持原位/)
    await click('不下雨')
    assert.match(await p.innerText('.film-label'), /升旗/)
    await click('下雨')
    assert.match(await p.innerText('.film-label'), /保持原位/)
    await shot('forecast')
    console.log(
      'PASS wrong case, reverse roles and correct transfer, replay, stop audio, resumed progress, reduced motion and unless simulation',
    )
    const decoded = await p.evaluate(
      async (files) => {
        const context = new AudioContext()
        const duration = []
        try {
          for (const name of files) {
            const el = new Audio()
            el.preload = 'metadata'
            await new Promise((accept, reject) => {
              el.onloadedmetadata = () => {
                duration.push(el.duration)
                accept()
              }
              el.onerror = () => reject(Error(name))
              el.src = name
            })
            el.removeAttribute('src')
            el.load()
          }
        } finally {
          await context.close()
        }
        return duration
      },
      [...voice.keys()],
    )
    assert(decoded.every((t) => Number.isFinite(t) && t > 0.5 && t < 15))
    console.log(
      'PASS local metadata and duration for all 51 different English lines, with no network access',
    )
    await p.setViewportSize({ width: 320, height: 660 })
    for (let age = 0; age < 3; age++) {
      const data = await p.evaluate((age) => {
        switchAge(age)
        u.mute = true
        const fail = []
        for (const m of filmProgress().scripts) {
          for (const branch of IslandStudio.endings(m)) {
            filmStart(m.id, [branch.a, branch.b])
            const fit = () =>
              dlg.scrollWidth <= dlg.clientWidth + 1 &&
              [
                ...dlg.querySelectorAll('.word-shelf button,.spoken-line,.film-review,.film-frame'),
              ].every((el) => el.scrollWidth <= el.clientWidth + 1)
            if (!fit()) fail.push([m.id, 'words'])
            shootFilm()
            if (!fit()) fail.push([m.id, 'result'])
            if (m.k === 3) filmWeather(false)
            if (
              !dlg.querySelector('.coast-art') ||
              dlg.querySelector('.spoken-line').innerText !== branch.line
            )
              fail.push([m.id, branch.line, dlg.querySelector('.spoken-line').innerText])
          }
        }
        filmShelf()
        return { fail, total: filmProgress().total, counts: filmProgress().counts, coins: u.coins }
      }, age)
      assert.deepEqual(data, { fail: [], total: 12, counts: [3, 3, 3, 3], coins: 100 })
      assert.equal(await p.locator('.reel-card.completed').count(), 4)
      await wide()
      if (age === 2) await shot('souvenirs')
    }
    const stats = await p.evaluate(() => [
      Object.keys(u.films).length,
      IslandStudio.valid(u.films),
      merge({ ...u, films: {} }, { ...u, films: { 0: 1, 5: 4 } }, { ...u, films: { 0: 2, 5: 32 } })
        .films,
    ])
    assert.deepEqual(stats, [36, true, { 0: 3, 5: 36 }])
    await p.reload()
    assert.equal(await p.evaluate(() => Object.keys(u.films).length), 36)
    console.log(
      'PASS all 162 stage outcomes at 320px, four souvenir pictures per mode, reload and multi-device ending merge without rewards duplication',
    )
    for (const width of [320, 390, 540, 665, 850, 880, 1200]) {
      await p.setViewportSize({ width, height: 844 })
      await p.evaluate(() => {
        u.films = {}
        switchAge(1)
        $('#toast').hidden = true
      })
      await wide()
      if (width === 1200) await shot('harbor-desktop')
      if (width === 320) await shot('harbor-narrow')
      const fit = await p.evaluate(() => {
        const area = $('.harbor-cover').getBoundingClientRect()
        const inside = (el) => {
          const r = el.getBoundingClientRect()
          return (
            r.x >= area.x - 1 &&
            r.right <= area.right + 1 &&
            r.y >= area.y - 1 &&
            r.bottom <= area.bottom + 1
          )
        }
        return ['.cover-button', '.skiff', '.film-count', '.cover-label'].every((s) => inside($(s)))
      })
      assert(fit, 'Cover overflow at ' + width)
    }
    await p.setViewportSize({ width: 390, height: 844 })
    await p.locator('.voyage').click()
    await p.locator('.ocean-chart').waitFor()
    await wide()
    assert.equal(await p.locator('.ocean-chart .locked').count(), 3)
    await shot('chart')
    await p.evaluate(() => {
      go(0)
      filmStart(13)
    })
    await p.addStyleTag({
      content:
        '.cinema button,.cinema p,.film-script b,.film-review b{font-size:21px!important;overflow-wrap:anywhere}',
    })
    await wide()
    await click('看提示')
    await wide()
    await p.keyboard.press('Escape')
    assert.deepEqual(errors, [])
    assert.deepEqual(traffic, [])
    console.log(
      'PASS home cards and vessel inside 320–1200px covers, map, enlarged labels, keyboard dismissal, no page errors or remote calls',
    )
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
