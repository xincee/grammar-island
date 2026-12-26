// 混着练、改错、短文填空。都给初中以上（u.age 为 1、2）用，「儿童探索」没有入口。
// 对错记在同一本掌握账里：题号 x、f、p。规则和别的题一样，见 mastery.js。
const mixQuestion = (id, key) => {
  for (const g of mixGroups)
    for (const x of g.list)
      if (x.id === id && x.q === key) {
        const point = get(id)
        return { ...point, q: key, lab: x.lab, v: [...point.v.slice(0, 4), ...x.v] }
      }
  // 单元小测的选择题也用 x 题号，见 units.js。
  return unitChoice(id, key)
}
for (const g of mixGroups)
  for (const x of g.list)
    choiceGuide[x.v[0]] = { answer: x.v[1], reasons: { [x.v[2]]: x.why[0], [x.v[3]]: x.why[1] } }
// “什么都不加”的空，写整句时把空去掉。
const filled = (v) => (v[5] === '（不填）' ? v[4].replace('___ ', '') : v[4].replace('___', v[5]))
const drillDay = (x) => u.review?.[x.id]?.seen?.[x.q] || ''
const oldest = (list) => shuffled([...list]).sort((a, b) => drillDay(a).localeCompare(drillDay(b)))

const drillMenu = () =>
  u.age && nowLang() === 'en'
    ? btn('混着练 · 容易混的放一起', 'mixMenu()', 'option') +
      btn('改错 · 一句里找一处错', 'fixStart()', 'option') +
      btn('短文填空', 'clozeMenu()', 'option') +
      '<h3>按级别练</h3>'
    : ''
// 从练习里去看讲解，看完能回来。
let drillBack
function drillLearn(id, label, back) {
  learn(id, { label, back })
}

// 一、混着练
const mixDone = (g) => g.list.filter(drillDay).length
function mixMenu() {
  box(
    '混着练',
    '<small>每组 10 道，都是容易混的。</small>' +
      mixGroups
        .map((g, n) => btn('<span>' + esc(g.title) + '<small>' + g.level + ' · ' + (keptRound(n) ? '接着做' + keptLabel(keptRound(n)) + ' · ' : '') + (mixDone(g) ? '做过 ' + mixDone(g) + ' / ' : '') + g.list.length + ' 题</small></span>', 'mixStart(' + n + ')', 'option drill-row'))
        .join(''),
  )
}
const mixButton = (id) => {
  const n = u.age ? mixGroups.findIndex((g) => g.topics.includes(id)) : -1
  return n < 0 ? '' : btn('混着练 · ' + esc(mixGroups[n].title), 'mixStart(' + n + ')', 'soft')
}
function mixStart(n) {
  const g = mixGroups[n]
  round = keptRound(n) || { list: oldest(g.list).map((x) => mixQuestion(x.id, x.q)), i: 0, right: 0, level: '混着练', mix: true, group: n }
  drillBack = () => (round.i < round.list.length ? examQuestion() : box('这一组做完了', roundEnd(round)))
  examQuestion()
}

// 二、改错。点出错的词，改成对的；多写、少写、删掉都行，按整句判。
const FIX_ROUND = 5
let fixing
function fixStart() {
  // 学过的知识点先出，今天看过答案的不再出。
  const fresh = oldest(fixItems).filter((x) => drillDay(x) !== today()),
    known = (x) => (u.done[x.id] ? 0 : 1)
  const list = fresh.sort((a, b) => (drillDay(a) ? 1 : 0) - (drillDay(b) ? 1 : 0) || known(a) - known(b)).slice(0, FIX_ROUND)
  if (!list.length) return box('改错', info('这些句子今天都看过答案了，明天再来。') + btn('返回', 'go(page)'))
  fixing = { list, i: 0, right: 0 }
  fixQuestion()
}
const wordParts = (s) => s.match(/^(.*?)([.,?!]*)$/)
function fixQuestion() {
  const f = fixing,
    x = f.list[f.i],
    skip = x.before.trim() ? x.before.trim().split(' ').length : 0
  Object.assign(f, { x, words: x.text.split(' '), edits: {}, at: null, hinted: false, wrongAt: [skip, skip + x.bad.split(' ').length] })
  box(
    '改错 · 第 ' + (f.i + 1) + ' / ' + f.list.length + ' 题',
    '<p class="typed-ask">这句有一处错。点错的地方，把它改对。</p><div class="fix-line" id="fixLine" lang="en"></div>' +
      '<form id="fixForm" class="typed-form"><div id="fixEdit" hidden><label id="fixLabel" for="typed"></label><div class="typed-row"><input type="text" id="typed" lang="en" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="60"><button type="button" class="soft" id="typedMark" aria-label="输入撇号">’</button></div>' +
      '<div class="row">' + btn('去掉这个词', 'fixDrop()', 'link').replace('<button', '<button type="button"') + btn('恢复原样', 'fixUndo()', 'link').replace('<button', '<button type="button"') + '</div></div>' +
      '<div class="hint" id="typedNote" role="status" hidden></div><button class="primary">检查</button></form>',
  )
  const input = $('#typed')
  typedMark(input)
  input.oninput = () => {
    f.edits[f.at] = input.value
    $('#typedNote').hidden = true
    fixLine()
  }
  input.onfocus = keepTyping
  $('#fixForm').onsubmit = (e) => {
    e.preventDefault()
    fixCheck()
  }
  fixLine()
}
const fixWord = (n) => {
  const [, core, tail] = wordParts(fixing.words[n])
  return n in fixing.edits ? fixing.edits[n].trim() + tail : core + tail
}
function fixLine() {
  $('#fixLine').innerHTML = fixing.words
    .map((w, n) => {
      const gone = n in fixing.edits && !fixing.edits[n].trim()
      return '<button type="button" class="' + (n === fixing.at ? 'on ' : '') + (gone ? 'gone' : n in fixing.edits ? 'edited' : '') + '" onclick="fixPick(' + n + ')">' + esc(gone ? w : fixWord(n)) + '</button>'
    })
    .join('')
}
function fixPick(n) {
  const [, core] = wordParts(fixing.words[n])
  fixing.at = n
  $('#fixEdit').hidden = false
  $('#fixLabel').textContent = '把 ' + core + ' 改成'
  $('#typed').value = fixing.edits[n] ?? core
  $('#typedNote').hidden = true
  fixLine()
  $('#typed').focus()
}
function fixDrop() {
  fixing.edits[fixing.at] = $('#typed').value = ''
  fixLine()
}
function fixUndo() {
  delete fixing.edits[fixing.at]
  fixPick(fixing.at)
}
function fixCheck() {
  const f = fixing,
    x = f.x,
    draft = f.words.map((_, n) => fixWord(n)).filter((w) => /[A-Za-z]/.test(w)).join(' '),
    note = (t) => {
      $('#typedNote').textContent = t
      $('#typedNote').hidden = false
    }
  if (typedSame(draft, x.text)) return note('还没改呢。先点出错的词。')
  const r = gradeTyped({ q: '', accept: x.accept, wrong: x.wrong, why: x.why }, draft),
    touched = Object.keys(f.edits).some((n) => +n >= f.wrongAt[0] && +n < f.wrongAt[1] && !typedSame(f.edits[n], wordParts(f.words[n])[1]))
  // 第一次点错地方不算错，但也不再算“第一次就答对”。
  if (!r.ok && !touched && !f.hinted) {
    f.hinted = true
    f.edits = {}
    f.at = null
    IslandMastery.see(u, x.id, x.q, today())
    save()
    $('#fixEdit').hidden = true
    fixLine()
    return note('错不在这里，再找找。')
  }
  f.i++
  if (r.ok) f.right++
  drillMark(x, r.ok, draft)
  const more = f.i < f.list.length,
    again = r.ok ? '' : mendButton(x.id, x.q, [more ? '下一题' : '看这一轮的结果', 'fixNext()'])
  box(
    r.ok ? '改对了！' : '再看一下',
    guide(r.ok ? 0 : 2) +
      (r.ok ? '' : '<div class="typed-mine"><small>你改成</small><b lang="en">' + esc(draft) + '</b></div>') +
      '<div class="lesson-slip"><p class="slip-bad"><span>错</span>' + esc(x.text) + '</p><p class="slip-good"><span>对</span>' + esc(x.accept[0]) + '</p><small>' + esc(r.ok || touched || r.why !== x.why ? r.why : '错在 ' + x.bad + '。' + x.why) + '</small>' + (r.ok || r.why === x.why ? '' : '<small>' + esc(x.why) + '</small>') + '</div>' +
      (x.accept.length > 1 ? '<small>也可以写：' + x.accept.slice(1).map(esc).join('<br>') + '</small>' : '') +
      btn('回看讲解：' + esc(get(x.id).v[0]), 'drillLearn(' + x.id + ',\'回到改错\',fixNext)', 'soft') +
      info(passNote(x.id)) +
      again +
      (more ? '' : '<h3>这一轮改对 ' + f.right + ' / ' + f.list.length + '</h3>') +
      btn(more ? '下一题' : '再改 5 句', more ? 'fixQuestion()' : 'fixStart()', more && !again ? 'primary' : 'soft') +
      btn(more ? '先改到这里' : '返回', 'go(page)', more ? '' : again ? 'soft' : 'primary'),
  )
  goBehind()
  save()
}
function fixNext() {
  if (fixing.i < fixing.list.length) return fixQuestion()
  box('改错', '<h3>这一轮改对 ' + fixing.right + ' / ' + fixing.list.length + '</h3>' + btn('再改 5 句', 'fixStart()', 'soft') + btn('返回', 'go(page)', 'primary'))
}
// 写出来的答案记账，和「自己写」一样。
function drillMark(x, ok, draft) {
  u.attempts = (u.attempts || 0) + 1
  if (ok) {
    u.right = (u.right || 0) + 1
    markDay('write')
  } else u.errors[x.id] = today()
  IslandMastery.answer(u, x.id, x.q, ok, today())
  trackTyped(x.id, x.q, ok, draft)
}
// 点「’」时不让输入框失去焦点，手机键盘就不会收起。
function typedMark(input) {
  const mark = $('#typedMark')
  mark.onpointerdown = mark.onmousedown = (e) => e.preventDefault()
  mark.onclick = () => {
    input.focus()
    input.setRangeText('’', input.selectionStart, input.selectionEnd, 'end')
    input.dispatchEvent(new Event('input'))
  }
}

// 三、短文填空
const clozeDay = (p) => p.blanks.map(drillDay).sort()[0]
function clozeMenu() {
  box(
    '短文填空',
    '<small>从易到难。读完全文再填。</small>' +
      clozeItems
        .map((p, n) => btn('<span>' + p.n + '. ' + esc(p.zh) + '<small lang="en">' + esc(p.en) + '</small></span><small>' + p.level + (clozeDrafts()[n] ? ' · 填了一半' : clozeDay(p) ? ' · 做过' : '') + '</small>', 'clozeStart(' + n + ')', 'option drill-row'))
        .join(''),
  )
}
let cloze
// 不指定时：先做没做过的，都做过就做隔得最久的。
function clozeStart(n) {
  const p = n === undefined ? clozeItems[Object.keys(clozeDrafts())[0]] || clozeItems.find((p) => !clozeDay(p)) || [...clozeItems].sort((a, b) => clozeDay(a).localeCompare(clozeDay(b)))[0] : clozeItems[n]
  cloze = { p, warned: false }
  const text = p.text.split('___').map(esc)
  box(
    p.n + '. ' + p.zh,
    '<form id="clozeForm"><p class="cloze" lang="en">' +
      text
        .map((s, i) => {
          const b = p.blanks[i]
          return (
            s +
            (b
              ? '<span class="blank"><small>' + (i + 1) + '</small><input type="text" name="b' + i + '" size="' + Math.max(5, Math.min(14, b.accept[0].length)) + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" maxlength="40" aria-label="第 ' + (i + 1) + ' 空，' + esc(b.cue) + '">' + (b.cue === '填一个词' ? '' : '<i>（' + esc(b.cue) + '）</i>') + '</span>'
              : '')
          )
        })
        .join('') +
      '</p><small>括号里给了词，就写它的正确形式。没给的，自己想一个词。</small><div class="hint" id="typedNote" role="status" hidden></div><button class="primary">检查</button></form>',
  )
  const form = $('#clozeForm'),
    inputs = [...form.querySelectorAll('input')],
    at = clozeItems.indexOf(p),
    draft = clozeDrafts()[at] || []
  form.oninput = () => keepCloze(at, inputs.map((x) => x.value.trim()))
  inputs.forEach((x, i) => {
    x.value = draft[i] || ''
    x.onkeydown = (e) => {
      if (e.key !== 'Enter' || e.isComposing) return
      e.preventDefault()
      if (inputs[i + 1]) inputs[i + 1].focus()
      else form.requestSubmit()
    }
  })
  form.onsubmit = (e) => {
    e.preventDefault()
    clozeCheck(inputs)
  }
}
function clozeCheck(inputs) {
  const c = cloze,
    empty = inputs.filter((x) => !x.value.trim())
  if (empty.length === inputs.length || (empty.length && !c.warned)) {
    c.warned = empty.length < inputs.length
    $('#typedNote').textContent = '还有 ' + empty.length + ' 空没填。' + (c.warned ? '不会的可以空着，再点一次「检查」。' : '')
    // 提示就在按钮上面，不跳回开头，免得看不见。
    $('#typedNote').hidden = false
    return
  }
  c.result = c.p.blanks.map((b, i) => ({ b, draft: inputs[i].value.trim(), ...gradeTyped({ ...b, q: '' }, inputs[i].value) }))
  for (const { b, ok, draft } of c.result) drillMark(b, !!ok, draft)
  keepCloze(clozeItems.indexOf(c.p))
  goBehind()
  save()
  clozeResult()
}
function clozeResult() {
  const { p, result } = cloze,
    right = result.filter((r) => r.ok).length,
    line = (r, i) =>
      '<div class="cloze-note ' + (r.ok ? 'ok' : 'no') + '"><b>' + (i + 1) + '. <span lang="en">' + esc(r.b.accept.join(' / ')) + '</span></b>' +
      (r.ok ? '' : '<small>' + (r.empty ? '没填' : '你写的：' + esc(r.draft)) + '</small>') +
      '<p>' + esc(r.empty || r.ok ? r.b.why : r.why) + '</p>' + (r.ok || r.empty || r.why === r.b.why ? '' : '<p>' + esc(r.b.why) + '</p>') +
      btn(esc(get(r.b.id).v[0]) + icon('next'), 'drillLearn(' + r.b.id + ',\'回到短文\',clozeResult)', 'link') + '</div>'
  const notes = result.map((r, i) => [r, line(r, i)]),
    miss = notes.filter(([r]) => !r.ok),
    fine = notes.filter(([r]) => r.ok)
  box(
    '对了 ' + right + ' / ' + result.length + ' 空',
    '<p class="cloze" lang="en">' +
      p.text.split('___').map((s, i) => esc(s) + (result[i] ? '<b class="' + (result[i].ok ? 'ok' : 'no') + '">' + esc(result[i].ok ? result[i].draft : result[i].b.accept[0]) + '</b>' : '')).join('') +
      '</p>' +
      (miss.length ? '<h3>这几空再看看</h3>' + miss.map((x) => x[1]).join('') : '') +
      (fine.length ? '<details class="level-group"><summary><b>答对的 ' + fine.length + ' 空</b><span>点开看解释</span></summary>' + fine.map((x) => x[1]).join('') + '</details>' : '') +
      (miss.length ? '<small>错的知识点会排进复习。</small>' : '') +
      btn('换一篇', 'clozeMenu()', 'soft') +
      btn('返回', 'go(page)', 'primary'),
  )
}
