const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')
const build = 'v0.37'
;(async () => {
  fs.mkdirSync(build, { recursive: true })
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream'] })
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } })
    const remote = [],
      errors = []
    p.setDefaultTimeout(20000)
    p.on('request', (req) => {
      if (!req.url().startsWith('file:')) remote.push(req.url())
    })
    p.on('pageerror', (e) => errors.push(e.message))
    await p.addInitScript(() => {
      window.synthetic = { calls: [], mode: 'ok', tracks: [] }
      Object.defineProperty(navigator, 'mediaDevices', {
        value: {
          getUserMedia: async (spec) => {
            synthetic.calls.push(spec)
            if (synthetic.mode === 'deny') throw new DOMException('Denied for test', 'NotAllowedError')
            const context = new AudioContext()
            const tone = context.createOscillator(),
              vol = context.createGain(),
              output = context.createMediaStreamDestination()
            tone.connect(vol).connect(output)
            const origin = context.currentTime
            for (let i = 0; i < 10; i++) {
              vol.gain.setValueAtTime(0.03, origin + i * 0.2)
              vol.gain.linearRampToValueAtTime(0.36, origin + i * 0.2 + 0.08)
              vol.gain.linearRampToValueAtTime(0.005, origin + i * 0.2 + 0.19)
            }
            tone.start()
            await context.resume()
            synthetic.context = context
            synthetic.tracks.push(...output.stream.getTracks())
            if (synthetic.mode === 'hold') await new Promise((resolve) => (synthetic.release = resolve))
            return output.stream
          },
        },
      })
    })
    await p.goto(pathToFileURL(join(process.cwd(), 'assets/index.html')).href)
    const click = (t) => p.getByText(t, { exact: true }).first().click()
    const status = (state) => p.waitForFunction((s) => shadowTake?.state === s, state)
    await p.locator('.option').first().click()
    await click('开始闯关')
    await click('跟老米老师读这句')
    await click('听慢速')
    await status('reference')
    assert.equal(await p.evaluate(() => shadowTake.reference.playbackRate), 0.75)
    await click('停止播放')
    await p.getByText('登录后录音', { exact: true }).waitFor()
    assert.equal(await p.evaluate(() => synthetic.calls.length), 0)
    await click('返回课程')
    await p.evaluate(() => {
      account = { id: 42, minor: 0, service: serviceOrigin() }
      shadowLesson(0, true)
    })
    const before = await p.evaluate(() => JSON.stringify(localStorage))
    assert.equal(
      await p.evaluate(() => shadowFeedback('f'.repeat(30), '0'.repeat(20)).includes('音量太低')),
      true,
    )
    assert.match(
      await p.evaluate(() =>
        shadowFeedback('f'.repeat(30), 'f'.repeat(9) + '0'.repeat(22) + 'f'.repeat(8)),
      ),
      /停顿/,
    )
    await click('开始录音')
    await status('recording')
    await p.waitForTimeout(1350)
    await click('结束录音')
    await status('ready')
    assert.deepEqual(await p.evaluate(() => synthetic.calls), [{ audio: true, video: false }])
    assert(
      await p.evaluate(
        () =>
          synthetic.tracks.every((x) => x.readyState === 'ended') &&
          shadowTake.levels.length > 12 &&
          shadowTake.levels.includes('f'),
      ),
    )
    assert(await p.evaluate(() => dlg.clientWidth >= dlg.scrollWidth))
    await p.screenshot({ path: build + '/shadow.png' })
    await click('只听我的跟读')
    await status('playing')
    await click('停止回放')
    await status('ready')
    await click('对照听 · 示范和我的声音')
    await status('reference')
    await status('playing')
    await status('ready')
    await p.evaluate(() => {
      window.retainedForTest = shadowTake.buffer.getChannelData(0)
    })
    await click('清除这次录音')
    assert(
      await p.evaluate(
        () =>
          retainedForTest.every((v) => v === 0) &&
          !shadowTake.buffer &&
          !shadowTake.stream &&
          !shadowTake.context,
      ),
    )
    await p.evaluate(() => synthetic.context.close())
    console.log(
      'PASS synthetic Web Audio capture, guest gate, reference and own playback, stop, comparison and memory cleanup',
    )
    await p.evaluate(() => (synthetic.mode = 'deny'))
    await click('开始录音')
    await p.getByText(/麦克风未允许/).waitFor()
    await p.evaluate(() => (synthetic.mode = 'hold'))
    await click('开始录音')
    await p.waitForFunction(() => synthetic.release)
    await p.keyboard.press('Escape')
    await p.evaluate(() => synthetic.release())
    await p.waitForFunction(() => synthetic.tracks.every((t) => t.readyState === 'ended'))
    await p.evaluate(() => synthetic.context.close())
    await p.evaluate(() => {
      synthetic.mode = 'ok'
      shadowLesson(0)
    })
    await click('开始录音')
    await status('recording')
    await p.keyboard.press('Escape')
    assert(
      await p.evaluate(() => !shadowTake && synthetic.tracks.every((t) => t.readyState === 'ended')),
    )
    await p.evaluate(() => synthetic.context.close())
    console.log(
      'PASS microphone denial, delayed stream after dismissal and cancellation while recording',
    )
    await p.setViewportSize({ width: 320, height: 660 })
    await p.evaluate(() => {
      window.bridge = []
      window.IslandShadow = {
        begin: (t) => bridge.push(['begin', t]),
        stop: (t) => bridge.push(['stop', t]),
        discard: (t) => bridge.push(['discard', t]),
        play: (t) => bridge.push(['play', t]),
      }
      shadowLesson(0)
    })
    await click('开始录音')
    await p.evaluate(() => shadowEvent(shadowTake.token, 'allowed'))
    await p.getByText(/再点一次开始录音/).waitFor()
    assert.equal(await p.evaluate(() => bridge.filter((c) => c[0] === 'begin').length), 1)
    await click('开始录音')
    await p.evaluate(() => shadowEvent(shadowTake.token, 'recording'))
    await click('结束录音')
    await status('finishing')
    await p.evaluate(() => shadowEvent(shadowTake.token, 'ready', '0abcdeffffedcba0'))
    await click('只听我的跟读')
    await p.evaluate(() => shadowEvent(shadowTake.token, 'ended'))
    await status('ready')
    assert(await p.evaluate(() => dlg.scrollWidth <= dlg.clientWidth))
    await p.evaluate(() => {
      const token = shadowTake.token
      Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
      delete document.hidden
      shadowEvent(token, 'ready', 'abcdef')
    })
    assert(
      await p.evaluate(
        () => shadowTake.state === 'idle' && !shadowTake.levels && bridge.at(-1)[0] === 'discard',
      ),
    )
    await click('开始录音')
    await p.evaluate(() => {
      shadowEvent(shadowTake.token, 'recording')
      shadowEvent(shadowTake.token, 'short')
    })
    assert.match(await p.innerText('#shadow-status'), /太短了/)
    await p.keyboard.press('Escape')
    assert.deepEqual(await p.evaluate(() => JSON.stringify(localStorage)), before)
    assert.deepEqual(remote, [])
    assert.deepEqual(errors, [])
    console.log(
      'PASS mock Android bridge, permission re-tap, short take, background cleanup, stale callbacks, no storage or network',
    )
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
