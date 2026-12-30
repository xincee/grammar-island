// 单元：几课 → 短文 → 对话 → 写几句 → 小测 → 错的回哪一课、只重考那一课。内容在 unit-data.js。
// 需排在 resume.js、drills.js 之后，app.js 之前加载。
//
// 跟着账号走的记在 u.exams 里（服务端原样收下，旧版应用只存不读）：
//   path              'middle' 或 'senior'，只有「青少年」用得到
//   from-middle       起点小测定的起始单元，如 'j08'
//   u-j01-read / -talk / -write   做完的日子
//   u-j01             小测：{ right, day, miss: [[课号, 题号]], back: [重考过了的课号] }
//   u-j01-pass        通过的日子。单独一项，两台设备合并时不会被没通过的那次盖掉
// 选了什么、写了什么只在本机，见 resume.js 的 unitDraft。
const unitPaths = { primary: '小学', middle: '初中', senior: '高中', adult: '成人', spanish: '西语' }
const UNIT_PASS = 7
const unitById = Object.fromEntries(unitData.map((x) => [x.id, x]))
const unitExams = () => u.exams || {}
const unitSave = (key, value) => ((u.exams ??= {})[key] = value)

// 小测里的选择题换成和旧题一样的样子，错题本、同类题和每个错项的解释就都能用。
// 中文跟在题目后面，答题、错题本里都一直看得见：西语有几题要靠它定答案。
const unitChoices = {},
  unitWrites = {}
for (const x of unitData) {
  for (const q of x.quiz)
    if (q.v) {
      const [text, answer, a, b, why] = q.v,
        full = text + (q.zh ? '\n' + q.zh : '')
      unitChoices[q.id + q.q] = [full, answer, a, b, why]
      choiceGuide[full] = { answer, reasons: { [a]: q.why[0], [b]: q.why[1] } }
    } else unitWrites[q.id + q.q] = q
  for (const b of x.talk.blanks) {
    const [, text, zh] = x.talk.lines[b.line]
    unitWrites[b.id + b.q] = { ...b, ask: b.cue, text, zh }
  }
  for (const g of x.write.guided) unitWrites[g.id + g.q] = { ...g, text: '' }
}
const unitChoice = (id, key) => {
  const point = unitChoices[id + key] && get(id)
  return point ? { ...point, q: key, v: [...point.v.slice(0, 4), ...unitChoices[id + key]] } : undefined
}
const unitWrite = (id, key) => unitWrites[id + key]

// 一、走到哪了
const unitList = (path = studyPath()) => unitData.filter((x) => x.path === path)
const unitNo = (x) => unitList(x.path).indexOf(x) + 1
const unitOfLesson = (id, path) => unitList(path).find((x) => x.lessons.includes(id))
// 账号上的记录服务端原样收下，缺了错题单子（别的版本写的）就当没有错题，页面照常打开。
const unitQuizOf = (x) => {
  const q = unitExams()['u-' + x.id]
  return q && !Array.isArray(q.miss) ? { ...q, right: q.right || 0, miss: [] } : q
}
const unitPassed = (x) => !!unitExams()['u-' + x.id + '-pass']
const unitTodo = (x) => {
  const q = unitQuizOf(x)
  return q ? [...new Set(q.miss.map(([id]) => id))].filter((id) => !q.back?.includes(id)) : []
}
const unitDid = (x, kind) =>
  kind === 'quiz' ? !!unitQuizOf(x) || unitPassed(x) : !!unitExams()['u-' + x.id + '-' + kind]
const unitDone = (x) => x.lessons.every((id) => u.done[id]) && ['read', 'talk', 'write'].every((k) => unitDid(x, k)) && unitPassed(x)
const unitStarted = (x) => x.lessons.some((id) => u.done[id]) || ['read', 'talk', 'write', 'quiz'].some((k) => unitDid(x, k))
const unitSteps = { read: '读短文', talk: '补对话', write: '写几句', quiz: '做单元小测' }
const unitHalf = (x, kind) => {
  const d = unitDraft(x.id)[kind]
  return !!d && !d.done && !unitDid(x, kind) && (!!d.free || Object.keys({ ...d.tried, ...d.said, ...d.tries, ...d.pick }).length > 0)
}
// 一个单元里第一件没做完的事。小测没过也算走完，不拦着往下学；回去重学过的课先重考。
function unitStep(x) {
  const n = x.lessons.findIndex((id) => !u.done[id])
  if (n >= 0) {
    const id = x.lessons[n]
    return { kind: 'lesson', unit: x.id, id, label: '开始第 ' + (n + 1) + ' 课 · ' + get(id).v[0], run: 'learn(' + id + ",'unit')" }
  }
  const kind = Object.keys(unitSteps).find((k) => !unitDid(x, k))
  if (kind)
    return {
      kind,
      unit: x.id,
      id: x.id,
      label: (unitHalf(x, kind) ? '接着' : '') + unitSteps[kind] + (x[kind].title ? ' · ' + x[kind].title : ''),
      run: "unitOpen('" + x.id + "','" + kind + "')",
    }
  const again = unitTodo(x).find((id) => unitDraft(x.id).again?.includes(id))
  if (again && !unitPassed(x))
    return { kind: 'retest', unit: x.id, id: again, label: unitJoin('重考', get(again).v[0]), run: "unitRetest('" + x.id + "'," + again + ')' }
  return null
}
// 首页和课程页用的四个函数：unitHome、unitOpen、unitNext、unitBack。返回的样子写在 v1/progress.md。
// 不写单元号：整条路线里第一件没做完的事。写了：先把这个单元做完，再往后走。
function unitNext(from) {
  const list = unitList(),
    start = Math.max(0, list.findIndex((x) => x.id === (from || unitExams()['from-' + studyPath()])))
  for (const x of [...list.slice(start), ...list.slice(0, start)]) {
    const step = unitStep(x)
    if (step) return step
  }
  return null
}
const unitCard = (x) => ({
  id: x.id,
  no: unitNo(x),
  title: x.title,
  can: x.can,
  brief: x.brief,
  lessons: x.lessons,
  tips: x.tips,
  done: unitDone(x),
  started: unitStarted(x),
  todo: unitTodo(x).length,
  pic: unitPic(x),
  tint: unitTint(x),
  run: "unitOpen('" + x.id + "')",
})
function unitHome() {
  // 首页和全部课程会来要这份数据，这时已经不在单元里了。
  unitAt = null
  const list = unitList()
  if (!list.length) return null
  const next = unitNext(),
    x = next ? unitById[next.unit] : list.at(-1),
    left = x.lessons.filter((id) => !u.done[id]).length
  const say = !next
    ? '这条路线都走完了，到日子来复习。'
    : next.kind === 'lesson'
      ? (left === x.lessons.length ? '先学 ' : '再学 ') + left + ' 课，' + (unitDid(x, 'read') ? '接着往下做。' : '然后读一篇短文。')
      : next.kind === 'retest'
        ? '重新学过了，就考这一课。'
        : { read: '课学完了，读一篇短文。', talk: '短文读完了，去补一段对话。', write: '该你写几句了。', quiz: '最后做 8 道题，看看学会没有。' }[next.kind]
  return {
    path: studyPath(),
    name: unitPaths[studyPath()],
    count: list.length,
    finished: list.filter(unitDone).length,
    ...unitCard(x),
    lessons: x.lessons.length,
    say,
    next,
    list: list.map(unitCard),
  }
}
// 手动选定优先级别以后，从这一级占一半以上的第一个单元开始。返回单元号。
function unitFrom(level) {
  const list = unitList(),
    x = list.find((x) => x.lessons.filter((id) => get(id)?.level >= level).length * 2 >= x.lessons.length) || list.at(-1)
  if (x) unitSave('from-' + studyPath(), x.id)
  return x?.id
}


// 二、小图和人物头像在 unit-art.js（unit-art.cjs 从画图稿生成）。没有图的退回老师的形象。
const unitArts = typeof unitArt === 'undefined' ? { units: {}, faces: {}, people: {} } : unitArt
const unitTints = ['#fff0c9', '#dff3ff', '#ffe6dc', '#ece6ff', '#d8f6e8']
const unitTint = (x) => unitArts.units[x.id]?.bg || unitTints[(unitNo(x) - 1) % unitTints.length]
const unitLabel = (svg, label) => svg.replace('<svg ', '<svg role="img" aria-label="' + esc(label) + '" ')
const unitPic = (x) => {
  const art = unitArts.units[x.id]
  return art ? unitLabel(art.svg, art.alt) : artOf('梦颖')
}
// 一个单元里谁用哪个头像，生成时就分好了，对话两个人一定不同。
function unitPerson(x, name) {
  const svg = unitArts.faces[unitArts.people[x.id]?.[name]]
  return '<span class="face">' + (svg ? unitLabel(svg, name) : artOf(name === x.talk.lines[0][0] ? '丹妮' : '俊毅')) + '</span>'
}

// 三、页面的零件
const unitTongue = (x) => (x.path === 'spanish' ? 'es' : 'en')
const unitJoin = (verb, name) => verb + (/^[\u4e00-\u9fff]/.test(name) ? '' : ' ') + name
const unitGo = (text, run, c = 'go', key = 'go') => '<button type="button" class="' + c + '" data-f="' + key + '" onclick="' + run + '">' + esc(text) + '</button>'
const unitTip = (who, title, text, c) =>
  '<div class="tip ' + c + '">' + artOf(who) + '<p>' + (title ? '<b>' + esc(title) + '</b>' : '') + text + '</p></div>'
const unitWords = (x, words) =>
  words.length
    ? '<section class="card words"><h2>生词</h2><dl>' + words.map(([w, zh]) => '<div><dt lang="' + unitTongue(x) + '">' + esc(w) + '</dt><dd>' + esc(zh) + '</dd></div>').join('') + '</dl>' + WordDesk.unitLink(x,words===x.read.words?'read':'talk') + '</section>'
    : ''
// 撇号只在要写整句、或答案里用得到时给。
const unitKeys = (x, need = true) =>
  x.path !== 'spanish' && !need
    ? ''
    : '<div class="keys" aria-label="' + (x.path === 'spanish' ? '西语字母' : '撇号') + '">' +
  [...(x.path === 'spanish' ? 'áéíóúñü¿¡' : '’')].map((c) => '<button type="button" data-key="' + c + '" aria-label="输入 ' + c + '">' + c + '</button>').join('') +
  '</div>'
const unitField = (x, key, value, label, long, more = '') => {
  const same =
    'data-f="' + key + '" data-in="' + key + '" lang="' + unitTongue(x) + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="' + (long > 1 ? 600 : 200) + '" aria-label="' + esc(label) + '" ' + more
  return long ? '<textarea rows="' + (long > 1 ? 5 : 2) + '" ' + same + '>' + esc(value) + '</textarea>' : '<input type="text" enterkeyhint="done" value="' + esc(value) + '" ' + same + '>'
}
// 句子里的空换成学生的答案和正确答案；没有空的题分两行写。
const unitFixed = (lang, text, mine, right) => {
  const pair = (mine ? '<s><span class="hide">你的答案：</span>' + esc(mine) + '</s> ' : '') + '<b><span class="hide">正确答案：</span>' + esc(right) + '</b>'
  const [before, after] = text.includes('___') ? text.split('___') : [text + (text ? '<br>' : ''), '']
  return '<p class="s" lang="' + lang + '">' + (text.includes('___') ? esc(before) : before && esc(text) + '<br>') + pair + esc(after) + '</p>'
}
// 做完这一件，下一件是什么。
const unitOnward = (x) => {
  const step = unitNext(x.id)
  return step?.unit === x.id ? unitGo(step.label, step.run) : unitGo('回到单元', "unitOpen('" + x.id + "')")
}
const unitTell = (text) => {
  let el = $('#unitTell')
  if (!el) document.body.insertAdjacentHTML('beforeend', '<div id="unitTell" class="hide" role="status"></div>')
  el = $('#unitTell')
  el.textContent = ''
  setTimeout(() => (el.textContent = text), 60)
}

// 四、打开、重画、返回
let unitAt = null
const unitNow = () => unitAt?.id
const unitViews = { '': unitMain, read: unitRead, talk: unitTalk, write: unitWritePage, quiz: unitQuiz, retest: unitRetestPage }
const unitHtml = () => '<div class="un" data-part="' + unitAt.part + '">' + unitViews[unitAt.part](unitById[unitAt.id]) + '</div>'
const unitShown = () => !!unitAt && !!main.querySelector('.un')
function unitOpen(id, part = '') {
  const entry=page===1&&$('#search')?{back:CourseFinder.remember(),part}:unitAt?.id===id?unitAt.entry:undefined
  unitAt = { id, part, entry }
  showPage(unitHtml(), unitBack)
  unitBind()
}
// 课程页返回时带课号，回到这一课所在的单元。
function unitBack(lesson) {
  const x = lesson !== undefined && unitOfLesson(lesson)
  if (x) return unitOpen(x.id)
  if (!unitAt) return go(0)
  if (unitShown() && unitAt.entry && (!unitAt.part || unitAt.entry.part===unitAt.part)) return unitAt.entry.back()
  if (unitShown() && !unitAt.part) return unitHomeward()
  unitOpen(unitAt.id)
}
// 原地重画：滚动位置和焦点都留着。
function unitDraw(focus) {
  if (!unitShown()) return
  const at = focus || document.activeElement?.dataset?.f,
    y = window.scrollY
  main.querySelector('.leaf').innerHTML = unitHtml()
  unitBind()
  window.scrollTo(0, y)
  const el = main.querySelector('[data-f="' + at + '"]')
  el?.focus({ preventScroll: true })
  if (focus) el?.scrollIntoView({ block: el.offsetHeight > innerHeight * 0.7 ? 'start' : 'center' })
}
let unitLast
function unitBind() {
  const inputs = [...main.querySelectorAll('[data-in]')]
  // 对话里每处都能打字母，但只在正写的那一处摆出字母键。
  const here = (el) => {
    unitLast = el
    for (const line of main.querySelectorAll('.line')) line.classList.toggle('here', line.contains(el))
  }
  here(inputs.find((el) => !el.value) || inputs[0])
  for (const el of inputs) {
    el.onfocus = () => here(el)
    el.oninput = () => unitTyped(el.dataset.in, el.value)
    el.onkeydown = (e) => {
      if (e.key !== 'Enter' || e.isComposing || el.dataset.in === 'free') return
      e.preventDefault()
      const next = inputs[inputs.indexOf(el) + 1]
      if (next) next.focus()
      else main.querySelector('[data-enter]')?.click()
    }
  }
  main.querySelectorAll('.keys button').forEach((b) => {
    // 按字母时不让输入框失去焦点，手机键盘就不会收起。
    b.onpointerdown = b.onmousedown = (e) => e.preventDefault()
    b.onclick = () => {
      const el = b.closest('.line')?.querySelector('[data-in]') || unitLast
      if (!el) return
      el.focus()
      el.setRangeText(b.dataset.key, el.selectionStart, el.selectionEnd, 'end')
      el.dispatchEvent(new Event('input'))
    }
  })
}
const unitPart = () => unitDraft(unitAt.id)[unitAt.part] || {}
const unitStore = (value) => keepUnit(unitAt.id, unitAt.part, value)
function unitTyped(key, value) {
  const d = unitPart()
  if (key === 'free') d.free = value
  else (d.said ??= {})[key] = value
  unitStore(d)
}
function unitFinish(kind) {
  unitSave('u-' + unitAt.id + '-' + kind, today())
  markDay(kind)
  save()
}
function unitAgain() {
  unitStore(undefined)
  unitOpen(unitAt.id, unitAt.part)
}

// 五、单元页
const unitTile = (id) => questionPool(id, 1).map((x) => x.v[5]).find((s) => /^[\p{L}’]{1,7}$/u.test(s)) || ''
function unitMain(x) {
  const lang = unitTongue(x),
    list = unitList(x.path),
    q = unitQuizOf(x),
    todo = unitTodo(x),
    step = unitNext(x.id),
    say = x.say.shadow
  const row = (id, n) =>
    '<button type="button" class="r" onclick="learn(' + id + ",'unit')\"><span class=\"w f" + [0, 1, 3, 4][n % 4] + '" lang="' + lang + '" aria-hidden="true">' + esc(unitTile(id) || String(n + 1)) + '</span><span><b>' + esc(get(id).v[0]) + '</b><small>' + esc(x.tips[n]) + '</small></span>' + unitMark(!!u.done[id]) + '</button>'
  const duty = (kind, who, c, lead, title, note, did) =>
    '<button type="button" class="duty f' + c + '" onclick="unitOpen(\'' + x.id + "','" + kind + '\')">' + artOf(who) + '<span><em>' + who + '老师' + lead + '</em><b>' + esc(title) + '</b><small>' + (unitHalf(x, kind) ? '做了一半，接着做' : note) + '</small></span>' + unitMark(did) + '</button>'
  const mend =
    '<em>章意老师讲错题</em><b>小测里错的</b><small>' +
    (!q ? '做完小测，错在哪一课就回哪一课' : todo.length ? '回去再学 ' + todo.map((id) => esc(get(id).v[0])).join('、') + '。' + esc(x.say.mend) : q.miss.length ? '错的都重考过了' : '8 道全对，没有错的') +
    '</small>'
  return (
    pageTop(unitPaths[x.path] + '路线', '第 ' + unitNo(x) + ' / ' + list.length + ' 单元') +
    '<div class="head"><div><h1 tabindex="-1">' + esc(x.title) + '</h1><p>' + esc(x.can) + '</p></div>' + unitPic(x) + '</div>' +
    '<div class="cols"><div>' +
    sayBox('梦颖', x.say.lesson) +
    '<div class="card less">' +
    x.lessons.map(row).join('') +
    (say && hasVoice(say.id)
      ? '<button type="button" class="mi" onclick="shadowLesson(' + say.id + ')"><span><b>老米老师 · 跟我读</b>' + esc(say.text) + '</span>' + artOf('老米') + '</button>'
      : '') +
    '</div></div><div class="use"><h2>学完用起来</h2>' +
    duty('read', '梦颖', 0, '带你读', '短文：' + x.read.title, '读完做 3 道题', unitDid(x, 'read')) +
    duty('talk', '丹妮', 1, '带你说', '对话：' + x.talk.title, '补 ' + x.talk.blanks.length + ' 处', unitDid(x, 'talk')) +
    SceneRoom.entry(x,'unit') +
    FieldRoom.entry('unit',x.id) +
    duty('write', '梦颖', 0, '带你写', '写几句：' + x.write.title, '先写 3 句，再写自己的', unitDid(x, 'write')) +
    duty('quiz', '成斌', 3, '出题', '单元小测', q ? '对了 ' + q.right + ' 道' + (unitPassed(x) ? '，过了' : '') : x.quiz.length + ' 道新题，对 ' + UNIT_PASS + ' 道就过', unitPassed(x)) +
    (todo.length
      ? '<button type="button" class="duty f2" onclick="unitOpen(\'' + x.id + '\',\'quiz\')">' + artOf('章意') + '<span>' + mend + '</span>' + unitMark(false) + '</button>'
      : '<div class="duty f2">' + artOf('章意') + '<span>' + mend + '</span></div>') +
    '</div></div>' +
    (unitDone(x) ? unitCheer(x) : '') +
    (step ? '<div class="stick">' + unitGo(step.unit === x.id ? step.label : '下一单元 · ' + unitById[step.unit].title, step.unit === x.id ? step.run : "unitOpen('" + step.unit + "')") + '</div>' : '')
  )
}
const unitMark = (did) => (did ? '<i class="did">' + icon('check') + '<span class="hide">做过了</span></i>' : '<i>' + icon('next') + '</i>')
function unitCheer(x, link) {
  const list = unitList(x.path),
    next = list[unitNo(x)]
  return (
    '<section class="end">' + artOf('俊毅') + '<div><h2>' + (unitDone(x) ? '第 ' + unitNo(x) + ' 单元学完了！' : '单元小测过了！') + '</h2><p>' + esc(x.say.done) + '</p>' +
    (next && link ? unitGo('下一单元：' + next.title, "unitOpen('" + next.id + "')", 'lk', 'next') : '') +
    '</div></section>'
  )
}

// 六、短文。三道题只看读懂没有，不进掌握账。
function unitRead(x) {
  const d = unitPart(),
    lang = unitTongue(x),
    open = d.open || [],
    bold = (s) => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>')
  let n = 0
  const text = x.read.text
    .map(
      (p) =>
        '<p>' +
        p
          .map(([s, zh]) => {
            const k = n++,
              on = d.all || open.includes(k)
            return '<span class="sen" role="button" tabindex="0" data-f="s' + k + '" aria-expanded="' + on + '" onclick="unitSentence(' + k + ')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();this.click()}">' + bold(s) + '</span>' + (on ? '<small class="zh" lang="zh-CN">' + esc(zh) + '</small>' : ' ')
          })
          .join('') +
        '</p>',
    )
    .join('')
  const ask = x.read.ask
    .map((a, i) => {
      const tried = d.tried?.[i] || [],
        ok = tried.includes(0),
        order = unitOrder(d, 'r' + i, 3)
      return (
        '<section class="card q"><h2>' + (i + 1) + '. ' + esc(a.q) + '</h2>' +
        order
          .map((k) => {
            const on = tried.includes(k)
            return '<button type="button" class="op ' + (on ? (k ? 'no' : 'ok') : '') + '" data-f="r' + i + k + '" ' + (ok || on ? 'aria-disabled="true"' : 'onclick="unitReadPick(' + i + ',' + k + ')"') + '><span>' + esc(k ? a.d[k - 1] : a.a) + '</span>' + (on ? '<span>' + (k ? '不对' : '对') + '</span>' : '') + '</button>'
          })
          .join('') +
        (ok ? unitTip('梦颖', '', esc(a.why), 'f0') : tried.length ? '<p class="hintline">不是这个。回到短文里再找一找。</p>' : '') +
        '</section>'
      )
    })
    .join('')
  unitKeepOrder(d)
  const did = x.read.ask.every((_, i) => d.tried?.[i]?.includes(0))
  return (
    pageTop(x.title, '短文') +
    '<div>' + sayBox('梦颖', x.say.read) +
    readerEntry(x) +
    '<section class="card paper"><div class="cap"><h1 tabindex="-1">' + esc(x.read.title) + '</h1>' + unitPic(x) + '</div><div lang="' + lang + '">' + text + '</div><div class="foot"><small>点一句，看中文。</small>' +
    unitGo(d.all ? '收起中文' : '全部中文', 'unitAllZh()', 'lk', 'all') + '</div></section></div>' +
    unitWords(x, x.read.words) +
    ask +
    (did ? unitOnward(x) + unitGo('重读一遍', 'unitAgain()', 'lk', 'again') : '<p class="wait">3 道都答对，就接着往下做。</p>')
  )
}
// 选项的先后只打乱一次，重画和退出再进来都不变。
function unitOrder(d, key, n) {
  if (!d.order?.[key]) {
    ;(d.order ??= {})[key] = shuffled([...Array(n).keys()])
    d.fresh = true
  }
  return d.order[key]
}
function unitKeepOrder(d) {
  if (!d.fresh) return
  delete d.fresh
  unitStore(d)
}
function unitSentence(k) {
  const d = unitPart(),
    open = d.open || []
  d.open = open.includes(k) ? open.filter((n) => n !== k) : [...open, k]
  if (d.all) {
    d.open = unitById[unitAt.id].read.text.flat().map((_, n) => n).filter((n) => n !== k)
    d.all = false
  }
  unitStore(d)
  unitDraw()
  if (d.open.includes(k)) unitTell(unitById[unitAt.id].read.text.flat()[k][1])
}
function unitAllZh() {
  const d = unitPart()
  d.all = !d.all
  d.open = []
  unitStore(d)
  unitDraw()
}
function unitReadPick(i, k) {
  const x = unitById[unitAt.id],
    d = unitPart()
  ;((d.tried ??= {})[i] ??= []).push(k)
  d.done = x.read.ask.every((_, n) => d.tried[n]?.includes(0))
  unitStore(d)
  if (d.done) unitFinish('read')
  unitDraw()
  unitTell(k ? '不对，再找一找' : '对。' + x.read.ask[i].why)
}

// 七、对话和写几句：第一次怎么写就怎么记账；写错给解释，再写一次；还不对才给答案。
// tries[key] = { n: 写过几次, ok, said, why, remind }
function unitTry(d, key, x, said) {
  const t = ((d.tries ??= {})[key] ??= { n: 0 }),
    r = gradeTyped({ ...x, q: '' }, said)
  if (!t.n) drillMark(x, r.ok, said)
  t.n++
  Object.assign(t, { ok: r.ok, said: said.trim(), why: r.empty ? '还没填。' + x.why : r.why, remind: r.remind || '' })
  return r.ok
}
const unitOver = (t) => !!t && (t.ok || t.n > 1)
const unitShows = (x) => (x.show || x.accept)[0]
function unitTalk(x) {
  const d = unitPart(),
    lang = unitTongue(x),
    names = [...new Set(x.talk.lines.map(([who]) => who))],
    zhOn = d.zh ?? ['primary', 'spanish'].includes(x.path),
    left = x.talk.blanks.filter((b) => !unitOver(d.tries?.[b.q + b.id]))
  const lines = x.talk.lines
    .map(([who, text, zh], n) => {
      const i = x.talk.blanks.findIndex((b) => b.line === n),
        b = x.talk.blanks[i],
        me = who !== names[0]
      let inner = esc(text),
        under = ''
      if (b) {
        const key = b.q + b.id,
          t = d.tries?.[key],
          over = unitOver(t),
          said = d.said?.[key] ?? '',
          [before, after] = text.split('___').map(esc),
          label = '第 ' + (i + 1) + ' 处，' + b.cue
        // 空在一个词的中间时，提示放到句末，不把词拆开。
        const inside = /^\p{L}/u.test(after) || /\p{L}$/u.test(before),
          hint = '<span class="cue" lang="zh-CN">（' + esc(b.cue) + '）</span>',
          cue = inside ? '' : hint
        const gap = over
          ? '<b class="bl ' + (t.ok ? '' : 'fixed') + '">' + (t.ok ? '' : '<s>' + esc(t.said) + '</s> ') + esc(t.ok ? t.said : unitShows(b)) + '</b>'
          : b.pick
            ? '<b class="bl ' + (t ? 'no' : '') + '">' + (said ? esc(said) : i + 1) + '</b>' + cue
            : '<span class="bl ' + (t ? 'no' : '') + '">' + unitField(x, key, said, label, 0, 'placeholder="' + (i + 1) + '" style="width:' + Math.max(3.4, Math.min(12, Math.max(b.accept[0].length, said.length) * 0.55 + 1.4)) + 'em"' + (t ? ' aria-invalid="true"' : '')) + '</span>' + cue
        inner = before + gap + after + (inside && !over ? hint : '')
        if (!over && b.pick)
          under +=
            '<div class="picks" role="group" aria-label="' + esc(label) + '">' +
            unitOrder(d, key, 3)
              .map((k) => '<button type="button" lang="' + lang + '" data-f="' + key + k + '" aria-pressed="' + (said === b.pick[k]) + '" onclick="unitPick(\'' + key + "'," + i + ',' + k + ')">' + esc(b.pick[k]) + '</button>')
              .join('') +
            '</div>'
        if (!over && !b.pick) under += unitKeys(x, b.accept[0].includes('’'))
        if (t && !(t.ok && !t.remind))
          under += unitTip('丹妮', t.ok ? '算对' : over ? '第 ' + (i + 1) + ' 处是 ' + unitShows(b) : '第 ' + (i + 1) + ' 处再想想', esc(t.ok ? t.remind : t.why) + (over && !t.ok && t.why !== b.why ? '<br>' + esc(b.why) : ''), 'f1')
      }
      return (
        '<div class="line"' + (b ? ' tabindex="-1" data-f="L' + b.q + b.id + '"' : '') + '><div class="t1 ' + (me ? 'me' : '') + '">' + unitPerson(x, who) + '<div><small>' + esc(who) + '</small><div class="b" lang="' + lang + '">' + inner + (zhOn ? '<small class="zh" lang="zh-CN">' + esc(zh) + '</small>' : '') + '</div></div></div>' + under + '</div>'
      )
    })
    .join('')
  unitKeepOrder(d)
  return (
    pageTop(x.title, '对话') +
    '<div class="head one"><div><h1 tabindex="-1">' + esc(x.talk.title) + '</h1><p>' + esc(x.talk.scene) + '补 ' + x.talk.blanks.length + ' 处。</p></div></div>' +
    '<div class="tip big f1">' + artOf('丹妮') + '<p><b>丹妮老师</b>' + esc(x.say.talk) + '</p></div>' +
    '<div class="foot">' + unitGo(zhOn ? '收起中文' : '显示中文', 'unitZh(' + !zhOn + ')', 'lk', 'zh') + '</div>' +
    lines +
    '<p class="hintline" id="unitNote" role="status">' + esc(unitAt.note || '') + '</p>' +
    (left.length
      ? unitGo('检查', 'unitTalkCheck()').replace('<button', '<button data-enter')
      : '<p class="wait">' + x.talk.blanks.filter((b) => d.tries[b.q + b.id].ok && d.tries[b.q + b.id].n === 1).length + ' 处一次就对。</p>' + unitOnward(x) + unitGo('再补一遍', 'unitAgain()', 'lk', 'again')) +
    unitWords(x, x.talk.words)
  )
}
function unitZh(on) {
  unitStore({ ...unitPart(), zh: on })
  unitDraw('zh')
}
function unitPick(key, i, k) {
  const d = unitPart()
  ;(d.said ??= {})[key] = unitById[unitAt.id].talk.blanks[i].pick[k]
  unitStore(d)
  unitDraw()
}
function unitTalkCheck() {
  const x = unitById[unitAt.id],
    d = unitPart(),
    open = x.talk.blanks.filter((b) => !unitOver(d.tries?.[b.q + b.id])),
    empty = open.filter((b) => !d.said?.[b.q + b.id]?.trim())
  if (empty.length && !(unitAt.warned && empty.length < open.length)) {
    unitAt.warned = true
    unitAt.note = '还有 ' + empty.length + ' 处没填。' + (empty.length < open.length ? '不会的可以空着，再点一次「检查」。' : '')
    return unitDraw()
  }
  unitAt.warned = false
  unitAt.note = ''
  const bad = open.filter((b) => !unitTry(d, b.q + b.id, unitWrite(b.id, b.q), d.said?.[b.q + b.id] || ''))
  d.done = x.talk.blanks.every((b) => unitOver(d.tries[b.q + b.id]))
  unitStore(d)
  if (d.done) unitFinish('talk')
  else save()
  // 停在第一处不对的那句，先看解释，不急着弹出键盘。
  unitDraw(bad.length ? 'L' + bad[0].q + bad[0].id : 'go')
  unitTell(bad.length ? '还有 ' + bad.length + ' 处不对' : '都对了')
}

function unitWritePage(x) {
  const d = unitPart(),
    lang = unitTongue(x),
    list = x.write.guided,
    f = x.write.free,
    at = list.findIndex((g) => !unitOver(d.tries?.[g.q + g.id]))
  const card = (g, i) => {
    const key = g.q + g.id,
      t = d.tries?.[key],
      over = unitOver(t)
    if (at >= 0 && i > at) return ''
    return (
      '<section class="card q line" tabindex="-1" data-f="L' + key + '"><small>第 ' + (i + 1) + ' / ' + list.length + ' 句</small><h2>' + esc(g.zh) + '</h2><p>' + esc(g.ask) + '</p>' +
      (over
        ? t.ok
          ? '<div class="op ok" lang="' + lang + '"><span>' + esc(t.said) + '</span><span lang="zh-CN">对</span></div>' + (t.remind ? '<p class="hintline">' + esc(t.remind) + '</p>' : '')
          : unitFixed(lang, '', t.said, unitShows(g))
        : unitField(x, key, d.said?.[key] ?? '', '写出整句：' + g.zh, 1, t ? 'aria-invalid="true"' : '') + unitKeys(x)) +
      (t && !t.ok ? unitTip('梦颖', over ? '' : '再写一次', esc(t.why) + (over && t.why !== g.why ? '<br>' + esc(g.why) : ''), 'f0') : '') +
      (over ? '' : '<p class="hintline" role="status">' + esc(unitAt.note || '') + '</p>' + unitGo('检查', 'unitWriteCheck()').replace('<button', '<button data-enter')) +
      '</section>'
    )
  }
  const free =
    at >= 0
      ? ''
      : '<section class="card q line" tabindex="-1" data-f="Lfree"><small>写自己的</small><h2>' + esc(f.ask) + '</h2>' +
        unitField(x, 'free', d.free || '', '写自己的几句', 2) + unitKeys(x) +
        '<small>只存在这台设备上，不上传。</small>' +
        (d.shown
          ? '<div class="sample"><h3>范文</h3>' + f.sample.map(([s, zh]) => '<p lang="' + lang + '">' + esc(s) + '<small lang="zh-CN">' + esc(zh) + '</small></p>').join('') + '</div>' +
            unitTip('梦颖', '机器判不了，对照范文自己看', '一条一条看，看过就勾上。', 'f0') +
            '<div class="checks">' + f.check.map((c, i) => '<label><input type="checkbox" data-f="c' + i + '" ' + (d.checks?.[i] ? 'checked' : '') + ' onchange="unitTick(' + i + ',this.checked)"><span>' + esc(c) + '</span></label>').join('') + '</div>'
          : '<p class="hintline" role="status">' + esc(unitAt.note || '') + '</p>' + unitGo('写好了，看范文', 'unitSample()')) +
        '</section>'
  return (
    pageTop(x.title, '写几句') +
    '<div class="head one"><div><h1 tabindex="-1">' + esc(x.write.title) + '</h1></div></div>' +
    '<div>' + sayBox('梦颖', '先照提示写 3 句，再写自己的「' + x.write.title + '」。') +
    list.map(card).join('') +
    free + '</div>' +
    (d.shown ? (unitDid(x, 'write') ? unitOnward(x) + unitGo('重写一遍', 'unitAgain()', 'lk', 'again') : unitGo('写完了', 'unitWritten()')) : '')
  )
}
function unitWriteCheck() {
  const x = unitById[unitAt.id],
    d = unitPart(),
    g = x.write.guided.find((g) => !unitOver(d.tries?.[g.q + g.id])),
    key = g.q + g.id,
    said = d.said?.[key] || ''
  if (!said.trim()) {
    unitAt.note = '还没写呢。先写出整句，再点「检查」。'
    return unitDraw(key)
  }
  unitAt.note = ''
  const ok = unitTry(d, key, g, said)
  unitStore(d)
  save()
  const next = x.write.guided.find((g) => !unitOver(d.tries?.[g.q + g.id]))
  unitDraw(!ok ? 'L' + key : next ? 'L' + next.q + next.id : 'Lfree')
  unitTell(ok ? '对了' : d.tries[key].why)
}
function unitSample() {
  const d = unitPart()
  if (!d.free?.trim() && !unitAt.warned) {
    unitAt.warned = true
    unitAt.note = '先自己写几句，再看范文。实在写不出，再点一次就能看。'
    return unitDraw('free')
  }
  unitAt.note = ''
  d.shown = true
  unitStore(d)
  unitDraw('c0')
}
function unitTick(i, on) {
  const d = unitPart()
  ;(d.checks ??= {})[i] = on
  unitStore(d)
}
function unitWritten() {
  unitStore({ ...unitPart(), done: true })
  unitFinish('write')
  unitDraw('go')
}

// 八、小测和重考。做完再看对错，中途退出从这一题接着做。
// 一道题统一成 { id, q, v } 或 { id, q, text, … }，v 和旧题一样。
const unitItem = (id, key) => unitWrite(id, key) || questionByKey(id, key)
const unitStem = (x, text, zh) => '<h2 class="stem" lang="' + unitTongue(x) + '">' + esc(text) + '</h2>' + (zh ? '<p class="meaning">' + esc(zh) + '</p>' : '')
function unitAskPage(x, list, name, say) {
  const d = unitPart(),
    i = Math.min(d.i || 0, list.length - 1),
    [id, key] = list[i],
    item = unitItem(id, key),
    at = id + key,
    shell = (n) => '<li class="' + (unitAnswered(d, list[n]) ? '' : 'off') + (n === i ? ' on' : '') + '">' + unitShell + '</li>'
  let body
  if (item.v) {
    const [text, zh] = item.v[4].split('\n')
    body =
      unitStem(x, text, zh) +
      unitOrder(d, at, 3)
        .map((k) => '<button type="button" class="op ' + (d.pick?.[at] === k + 5 ? 'on' : '') + '" lang="' + unitTongue(x) + '" data-f="' + at + k + '" aria-pressed="' + (d.pick?.[at] === k + 5) + '" onclick="unitChoose(\'' + at + "'," + (k + 5) + ')">' + esc(item.v[k + 5]) + '</button>')
        .join('')
    unitKeepOrder(d)
  } else {
    const long = Math.max(...item.accept.map((s) => s.length)) > 24
    body = '<p>' + esc(item.ask) + '</p>' + unitStem(x, item.text, item.zh) + unitField(x, at, d.said?.[at] ?? '', '写出答案。' + item.ask, long ? 1 : 0) + unitKeys(x, long || item.accept[0].includes('’'))
  }
  const last = i === list.length - 1
  return (
    pageTop(x.title, name) +
    '<div>' + sayBox('成斌', say) +
    '<section class="card q line"><div class="count"><h1 tabindex="-1">第 ' + (i + 1) + ' / ' + list.length + ' 题</h1><ol class="sh" aria-hidden="true">' + list.map((_, n) => shell(n)).join('') + '</ol></div>' +
    body + '</section></div>' +
    '<p class="hintline" role="status">' + esc(unitAt.note || '') + '</p>' +
    unitGo(last ? '交卷，看结果' : '下一题', last ? 'unitHandIn()' : 'unitTurn(1)').replace('<button', '<button data-enter') +
    (i ? unitGo('上一题', 'unitTurn(-1)', 'lk', 'prev') : '<p class="wait">做完再看对错。</p>')
  )
}
const unitShell = '<svg viewBox="0 0 100 100">' + FilmArt.prop('shell', 50, 50, 0.94) + '</svg>'
const unitAnswered = (d, [id, key]) => d.pick?.[id + key] !== undefined || !!d.said?.[id + key]?.trim()
const unitQuizList = (x) => x.quiz.map((q) => [q.id, q.q])
const unitListNow = () => (unitAt.part === 'retest' ? unitPart().list : unitQuizList(unitById[unitAt.id]))
function unitChoose(at, k) {
  const d = unitPart()
  ;(d.pick ??= {})[at] = k
  unitStore(d)
  unitAt.note = ''
  unitDraw()
}
function unitTurn(n) {
  const d = unitPart()
  unitTo(d, (d.i || 0) + n)
}
function unitTo(d, i, note = '') {
  d.i = i
  unitStore(d)
  unitAt.note = note
  unitDraw()
  window.scrollTo(0, 0)
  main.querySelector('h1').focus({ preventScroll: true })
}
function unitQuiz(x) {
  return unitQuizOf(x) ? unitResult(x) : unitAskPage(x, unitQuizList(x), '单元小测', x.say.quiz)
}
// 交卷：选择题没选的要选，自己写的可以空着，算不会。
function unitHandIn() {
  const x = unitById[unitAt.id],
    d = unitPart(),
    list = unitListNow(),
    miss = list.findIndex(([id, key]) => unitItem(id, key).v && d.pick?.[id + key] === undefined),
    blank = list.findIndex((q) => !unitAnswered(d, q))
  if (miss >= 0) return unitTo(d, miss, '第 ' + (miss + 1) + ' 题还没选，选好再交。')
  if (blank >= 0 && !unitAt.warned) {
    unitAt.warned = true
    return unitTo(d, blank, '第 ' + (blank + 1) + ' 题还没写。不会可以空着，到最后一题再交一次。')
  }
  unitAt.warned = false
  unitAt.note = ''
  const graded = list.map(([id, key]) => {
    const item = unitItem(id, key),
      said = d.said?.[id + key] || ''
    return { id, key, item, said, pick: d.pick?.[id + key], ok: item.v ? d.pick[id + key] === 5 : gradeTyped({ ...item, q: item.text }, said).ok }
  })
  // 先记对的再记错的，同一课有对有错时留在错题本里。
  for (const g of [...graded].sort((a, b) => b.ok - a.ok)) {
    if (!g.item.v) drillMark(g.item, g.ok, g.said)
    else {
      u.attempts = (u.attempts || 0) + 1
      if (g.ok) {
        u.right = (u.right || 0) + 1
        delete u.errors[g.id]
        markDay()
      } else u.errors[g.id] = today()
      track(g.id, g.ok, 'exam', g.item, g.pick)
    }
  }
  const wrong = graded.filter((g) => !g.ok),
    // 留在本机的作答，结果页拿来对照。换了设备就只有正确答案。
    mine = Object.fromEntries(wrong.map((g) => [g.id + g.key, g.item.v ? g.pick : g.said]))
  if (unitAt.part === 'retest') return unitRetestDone(x, d.id, wrong, mine)
  unitSave('u-' + x.id, { right: graded.length - wrong.length, day: today(), miss: wrong.map((g) => [g.id, g.key]) })
  if (graded.length - wrong.length >= UNIT_PASS) unitSave('u-' + x.id + '-pass', today())
  keepUnit(x.id, 'quiz', { done: true, mine })
  save()
  unitOpen(x.id, 'quiz')
}
// 只错一道时，专门的解释由章意在气泡里说，卡片里不重复。
function unitWhy(lang, id, key, mine, brief) {
  const item = unitItem(id, key)
  if (!item) return ''
  if (item.v) {
    const [text, zh] = item.v[4].split('\n'),
      chosen = item.v[mine],
      reason = chosen && choiceGuide[item.v[4]]?.reasons[chosen]
    return unitFixed(lang, text, chosen, item.v[5]) + (zh ? '<p class="meaning">' + esc(zh) + '</p>' : '') + (reason && !brief ? '<p>' + esc(reason) + '</p>' : '') + '<p>' + esc(item.v[8]) + '</p>'
  }
  const r = mine ? gradeTyped({ ...item, q: item.text }, mine) : { why: item.why }
  return '<p>' + esc(item.ask) + '</p>' + unitFixed(lang, item.text, mine, unitShows(item)) + (item.zh ? '<p class="meaning">' + esc(item.zh) + '</p>' : '') + (r.why && r.why !== item.why && !brief ? '<p>' + esc(r.why) + '</p>' : '') + '<p>' + esc(item.why) + '</p>'
}
const unitReason = (id, key, mine) => {
  const item = unitItem(id, key)
  if (item?.v) return choiceGuide[item.v[4]]?.reasons[item.v[mine]] || ''
  const r = item && mine ? gradeTyped({ ...item, q: item.text }, mine) : {}
  return r.why && r.why !== item.why ? r.why : ''
}
function unitResult(x) {
  const q = unitQuizOf(x),
    d = unitDraft(x.id),
    lang = unitTongue(x),
    todo = unitTodo(x),
    total = x.quiz.length,
    pass = unitPassed(x),
    wrong = total - q.right,
    mix = x.lessons.map(mixButton).find(Boolean)
  const slips = (id) => (d.missed?.[id] ? Object.entries(d.missed[id]).map(([at, mine]) => [id, at.slice(String(id).length), mine]) : q.miss.filter(([k]) => k === id).map(([k, key]) => [k, key, d.quiz?.mine?.[k + key]])),
    open = todo.flatMap(slips),
    word = open.length === 1 ? unitReason(...open[0]) : ''
  const line = !wrong ? '全对！' : q.right >= UNIT_PASS ? '过了！只差一道。' : pass ? '错的都重考过了，这个单元算过。' : '对 ' + UNIT_PASS + ' 道就过。错在哪一课，就只补那一课。'
  const lesson = (id) => {
    const n = q.miss.filter(([k]) => k === id).length,
      all = x.quiz.filter((k) => k.id === id).length,
      back = q.back?.includes(id)
    return '<li class="' + (n && !back ? 'no' : '') + '"><span>' + esc(get(id).v[0]) + '</span><small>' + (!n ? all + ' 道全对' : back ? '重考对了' : '错 ' + n + ' 道') + '</small></li>'
  }
  const fix = (id, n) => {
    const again = d.again?.includes(id),
      last = d.missed?.[id],
      items = slips(id),
      name = get(id).v[0],
      learn = unitGo(unitJoin('回去再学', name), "unitRelearn('" + x.id + "'," + id + ')', again || n ? 'go soft' : 'go', 'learn' + id),
      test = unitGo(unitJoin(again ? '重考' : '不用再学，直接重考', name) + '，2 道', "unitRetest('" + x.id + "'," + id + ')', again ? 'go' : 'lk', 'test' + id)
    return (
      '<section class="card fix"><h2>' + esc(name) + (last ? '<small>重考还错 ' + items.length + ' 道</small>' : '') + '</h2>' +
      items.map((slip) => '<div>' + unitWhy(lang, ...slip, !!word) + '</div>').join('') +
      (again ? test + learn : learn + '<small class="mid">学完只重考这一课，2 道</small>' + test) +
      '</section>'
    )
  }
  return (
    pageTop(x.title, '单元小测') +
    '<div class="score"><div><small>成斌老师</small><h1 tabindex="-1">' + total + ' 道对 ' + q.right + ' 道</h1><p>' + line + '</p></div>' + artOf('成斌') +
    '<ol class="sh" aria-hidden="true">' + Array.from({ length: total }, (_, n) => '<li class="' + (n < q.right ? '' : 'off') + '">' + unitShell + '</li>').join('') + '</ol></div>' +
    '<ul class="ls">' + x.lessons.map(lesson).join('') + '</ul>' +
    (todo.length ? '<div class="zy">' + sayBox('章意', word || x.say.mend) + todo.map(fix).join('') + '</div>' : '') +
    (pass ? unitCheer(x, todo.length > 0) : '') +
    unitLeave(x) +
    (mix ? '<div class="foot only">' + mix.replace('class="soft"', 'class="lk"') + '</div>' : '')
  )
}
// 结果页最下面：过了接着做单元里剩下的；没过也能先往下学。
function unitLeave(x) {
  const step = unitNext(x.id)
  if (step?.kind === 'retest' && step.unit === x.id) return ''
  const main = unitTodo(x).length ? 'go soft' : 'go'
  if (!step) return unitGo('回首页', 'unitHomeward()', main)
  if (step.unit === x.id) return unitGo(step.label, step.run, main)
  if (!unitTodo(x).length) return unitGo('下一单元 · ' + unitById[step.unit].title, "unitOpen('" + step.unit + "')")
  return unitPassed(x) ? '' : unitGo('先往下学：' + unitById[step.unit].title, "unitOpen('" + step.unit + "')", 'lk', 'next')
}
function unitHomeward() {
  unitAt = null
  go(0)
}
function unitRelearn(unit, id) {
  keepUnit(unit, 'again', [...new Set([...(unitDraft(unit).again || []), id])])
  if (unitShown()) unitDraw()
  learn(id, 'unit')
}
// 重考 2 道旧题：先出和错的那几道同类的，今天没看过答案的优先，不够再拿隔得最久的。
function unitRetestPick(x, id) {
  const pool = questionOrder(id),
    seen = u.review?.[id]?.seen || {},
    out = []
  for (const [, key] of unitQuizOf(x).miss.filter(([k]) => k === id)) {
    const kin = kinOf(id, key, pool.filter((y) => !out.includes(y)))
    if (kin) out.push(kin)
  }
  const rest = pool.filter((y) => !out.includes(y))
  out.push(...rest.filter((y) => seen[keyOf(y)] !== today()), ...rest.filter((y) => seen[keyOf(y)] === today()))
  return out.slice(0, 2).map((y) => [id, keyOf(y)])
}
function unitRetest(unit, id) {
  const x = unitById[unit],
    kept = unitDraft(unit).retest
  if (kept?.id !== id || !kept.list.every(([k, key]) => unitItem(k, key))) keepUnit(unit, 'retest', { id, list: unitRetestPick(x, id) })
  unitOpen(unit, 'retest')
}
function unitRetestPage(x) {
  const { id, list } = unitPart()
  return unitAskPage(x, list, '重考', '只考「' + get(id).v[0] + '」，2 道都对就补上了。')
}
function unitRetestDone(x, id, wrong, mine) {
  const q = unitQuizOf(x),
    d = unitDraft(x.id)
  keepUnit(x.id, 'retest', undefined)
  keepUnit(x.id, 'again', (d.again || []).filter((k) => k !== id))
  const missed = { ...d.missed }
  if (wrong.length) missed[id] = mine
  else {
    delete missed[id]
    unitSave('u-' + x.id, { ...q, back: [...new Set([...(q.back || []), id])] })
    if (!unitTodo(x).length) unitSave('u-' + x.id + '-pass', today())
  }
  keepUnit(x.id, 'missed', missed)
  save()
  unitOpen(x.id, 'quiz')
}
