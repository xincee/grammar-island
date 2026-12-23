const { chromium } = require('playwright'),
  fs = require('node:fs'),
  assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome' })
  try {
    const p = await b.newPage({ viewport: { width: 360, height: 800 } })
    p.setDefaultTimeout(30000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(pathToFileURL(process.cwd() + '/assets/index.html').href)
    await p.locator('.option').first().click()
    const click = (t) => p.getByText(t, { exact: true }).first().click()
    await click('调整计划')
    assert.equal(await p.locator('#dailyAlert').count(), 0)
    await p.keyboard.press('Escape')
    await p.evaluate(() => {
      window.calls = []
      window.IslandReminder = {
        getMinute: () => window.calls.at(-1) ?? -1,
        allowed: () => true,
        setMinute: (v) => window.calls.push(v),
      }
    })
    await click('调整计划')
    assert(!(await p.isChecked('#dailyAlert')))
    await p.check('#dailyAlert')
    await p.fill('#alertTime', '20:15')
    await click('保存计划')
    await click('调整计划')
    assert.equal(await p.inputValue('#alertTime'), '20:15')
    await click('保存计划')
    await click('调整计划')
    await p.uncheck('#dailyAlert')
    await click('保存计划')
    assert.deepEqual(await p.evaluate(() => window.calls), [1215, -1])
    console.log(
      'PASS reminder controls with mock Android bridge, opt in, no duplicate scheduling, cancellation',
    )
    await click('零基础入门 · 什么是主语和主格？')
    await click('apples · 苹果')
    await p.getByText(/再想一想/).waitFor()
    for (const [i, t] of ['She · 她', 'The boat · 小船', 'I · 我', 'She', 'her', 'We'].entries()) {
      if (i === 1) {
        await p.reload()
        await click('继续零基础 · 第 2 步')
      }
      await click(t)
      if (i === 3) await p.screenshot({ path: 'v0.37/basics.png' })
      await click(i === 5 ? '查看主格和宾格对照' : '下一步')
    }
    assert.equal(await p.locator('.pronouns tbody tr').count(), 7)
    await click('换个句子巩固 · 1 题')
    await click('the seal · 海豹')
    await p.getByText(/再试一次吧/).waitFor()
    await click('Leo · 里奥')
    await click('完成巩固')
    assert.deepEqual(await p.evaluate(() => basicProgress().pending), [])
    await p.reload()
    await click('语法库')
    await click('零基础入门')
    await p.getByText(/六步已完成/).waitFor()
    await click('学习人称代词')
    await click('看不懂术语？查语法词典')
    await click('主格')
    await p.getByText(/She 是“她”的主格/).waitFor()
    await click('返回课程')
    await p.locator('video[src="100.mp4"]').waitFor()
    await p.keyboard.press('Escape')
    console.log('PASS zero-level subject, pronoun contrast, retry, dictionary and lesson return')
    assert.deepEqual(
      await p.evaluate(() => bank.filter((x) => plainTerms[x.v[0]]?.length !== 3).map((x) => x.v[0])),
      [],
    )
    await p.evaluate(() => quiz(100))
    const options = () => p.locator('dialog .option').allTextContents()
    const original = await options()
    const lookup = p.getByRole('searchbox', { name: '搜索语法词典' })
    await click('看不懂？原地查词')
    await lookup.fill('zzzzzz')
    await p.getByText('没找到，试试更短的词').waitFor()
    await lookup.fill('SWIM')
    assert((await p.locator('.term:visible').count()) > 0)
    await lookup.fill('主格')
    await p.locator('summary').filter({ hasText: '主格' }).first().click()
    await p.getByText(/She 是“她”的主格/).waitFor()
    await click('看不懂？原地查词')
    assert.deepEqual(await options(), original)
    await click('Us')
    await p
      .locator('dialog .choice-feedback')
      .getByText(/They help us/)
      .waitFor()
    await p.screenshot({ path: 'v0.37/choice.png' })
    await click('查看完整解析')
    await p.getByText(/谁一起学习？米娅/).waitFor()
    await click('查看完整解析')
    await click('看不懂？原地查词')
    await lookup.fill('宾格')
    await p.locator('summary').filter({ hasText: '宾格' }).first().click()
    await p.getByText(/被帮助的人/).waitFor()
    assert(await p.evaluate(() => dlg.scrollWidth <= dlg.clientWidth))
    await click('重新练习')
    await p.locator('dialog .option').first().waitFor()
    await p.keyboard.press('Escape')
    await p.evaluate(() => delete u.errors[100])
    console.log('PASS 48 topic cards, bilingual search, in-place help, unchanged choices and retry')
    const lessons = await p.evaluate(() =>
      bank.map((x) => {
        u.errors[x.id] = today()
        const alt = question(x.id)
        delete u.errors[x.id]
        return {
          ...x,
          alternate: alt.v,
          examples: [0, 1, 2].map((age) => {
            u.age = age
            return example(x.id)
          }),
        }
      }),
    )
    assert.equal(lessons.length, 48)
    const feedback = await p.evaluate(
      (items) =>
        items
          .flatMap((x) => [x.v, x.alternate])
          .map((v) => [choiceHelp(v, 5), choiceHelp(v, 6), choiceHelp(v, 7)]),
      lessons,
    )
    for (const [correct, left, right] of feedback) {
      assert.equal(correct, '')
      assert(left.length > 70 && right.length > 70 && left !== right)
    }
    assert(await p.evaluate(() => !explainChoice('not in bank', 'x', 'constructor')))
    console.log(
      'PASS distinct local feedback for 192 distractors, correct answer suppression and custom fallback',
    )
    const samples = lessons.flatMap((x) => x.examples)
    assert(
      await p.evaluate(
        (texts) =>
          texts.every(
            (t) => !compareDictation(t, t.toUpperCase()).length && compareDictation(t, '').length > 0,
          ),
        samples,
      ),
    )
    const edits = await p.evaluate(() => [
      compareDictation('I really like tea.', 'I like tea'),
      compareDictation('I like tea.', 'I like like tea'),
      compareDictation('She swims.', 'She swim'),
      compareDictation('I’m here.', "I'm here"),
      compareDictation('We can go.', 'We 可以 can go.'),
      compareDictation('He is here.', 'He,is here!'),
    ])
    assert.deepEqual(
      edits.map((a) => a.map((e) => e.type)),
      [['漏写'], ['多写'], ['替换'], [], ['多写'], []],
    )
    assert.equal(edits[0][0].expected, 'really')
    assert.equal(edits[0][0].position, 2)
    console.log(
      'PASS 144 dictation references, insertions, omissions, replacement, punctuation and repeated words',
    )
    const seed = require('./seed.json')
    const questions = new Set()
    for (const { id, v, alternate, examples } of lessons) {
      if (id < 12) assert.deepEqual(v, seed[id])
      assert.equal(examples.length, 3)
      for (const item of [v, alternate]) {
        assert.equal(item.length, 9)
        assert(item.every((s) => s.trim()))
        assert.equal(item[4].split('___').length, 2, item[4])
        assert.equal(new Set(item.slice(5, 8)).size, 3)
        assert(!questions.has(item[4]), item[4])
        questions.add(item[4])
      }
    }
    console.log('PASS 48 lessons and 96 unique question stems, three choices each, base lessons aligned')
    await click('语法库')
    for (const level of ['A1', 'A2', 'B1', 'B2']) {
      await p.selectOption('#grade', level)
      assert.equal(await p.locator('#results > *').count(), 12)
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    await p.evaluate(() => {
      schedule(135, true)
      schedule(135, true)
      if (u.review[135].n !== 1 || u.review[135].due !== date(1)) throw Error('same day advanced')
      for (const [id, n] of [
        [135, 3],
        [134, 1],
      ]) {
        u.errors[id] = today()
        u.review[id] = { due: date(-n), n: 0 }
      }
      go(0)
    })
    await p
      .getByText(/到期复习 · 2/)
      .first()
      .click()
    assert.equal(await p.locator('dialog h3').innerText(), lessons.at(-1).alternate[4])
    await click(lessons.at(-1).alternate[5])
    await click('下一题')
    await click(lessons.at(-2).alternate[6])
    await click('完成复习')
    await p.reload()
    await p.waitForSelector('.teachers')
    assert.deepEqual(
      await p.evaluate(() => [
        !!u.errors[135],
        !!u.errors[134],
        u.review[135].due === date(1),
        u.review[134].n,
        Object.values(u.history).filter((x) => x.source === 'review').length,
      ]),
      [false, true, true, 0, 2],
    )
    assert.deepEqual(
      await p.evaluate(() => {
        const result = []
        for (let i = 0; i < 4; i++) {
          u.review[135].due = today()
          schedule(135, true)
          result.push([1, 3, 7, 14].find((n) => date(n) === u.review[135].due))
        }
        return result
      }),
      [3, 7, 14, 14],
    )
    console.log('PASS level filter, overdue order, changed questions, persistence and spaced intervals')
    await click('语法库')
    await click('学习起点小测')
    await click('开始小测')
    for (let i = 0; i < 12; i++) {
      const correct = i < 6 || i > 8
      await p.locator('dialog button[onclick="examAnswer(' + (correct ? 5 : 6) + ')"]').click()
      if (i < 11) await click('下一题')
    }
    await p.getByText('建议从 B1 开始').waitFor()
    await p.screenshot({ path: 'v0.37/placement.png' })
    await click('采用推荐计划')
    await p.reload()
    await p.waitForSelector('.teachers')
    assert.deepEqual(
      await p.evaluate(() => [u.placement.scores, u.focusLevel, u.plan.map((id) => get(id).level)]),
      [[3, 3, 0, 3], 'B1', ['B1', 'B1', 'B1']],
    )
    console.log('PASS 12-item placement, recommended focus plan and reload')
    for (const x of lessons) {
      const files = [0, 1, 2].map((age) =>
        fs.readFileSync('assets/a' + age + '_' + x.id + '.m4a').toString('base64'),
      )
      const valid = await p.evaluate(
        async ({ data, id }) => {
          const ac = new OfflineAudioContext(1, 1, 22050)
          return Promise.all(
            data.map(async (encoded, age) => {
              const buffer = await ac.decodeAudioData(
                Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)).buffer,
              )
              const frames = voiceTracks['a' + age + '_' + id + '.m4a'].levels.length
              return (
                Math.abs(frames / 25 - buffer.duration) < 0.12 &&
                buffer.duration > 0.4 &&
                buffer.getChannelData(0).some((n) => Math.abs(n) > 0.01)
              )
            }),
          )
        },
        { data: files, id: x.id },
      )
      assert(valid.every(Boolean), 'silent or short recording ' + x.id)
    }
    for (const x of lessons) {
      await p.evaluate((id) => learn(id), x.id)
      await p.waitForFunction(() => {
        const v = document.querySelector('dialog video')
        return v && v.readyState >= 1 && v.videoWidth === 960 && v.videoHeight === 540 && v.duration > 3
      })
      assert.equal(await p.locator('dialog video').getAttribute('src'), x.id + '.mp4')
    }
    await p.locator('video').evaluate((v) => v.play())
    await p.waitForFunction(() => document.querySelector('video').currentTime > 0)
    console.log('PASS metadata and course mapping of all 48 videos, playback of B2 final lesson')
    assert.deepEqual(errors, [])
    console.log('PASS decoded 144 non-silent recordings and checked envelope durations')
  } finally {
    await b.close()
  }
})()
