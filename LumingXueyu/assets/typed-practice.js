// 讲解里的分步、对比、常见错误和例句，以及「自己写」练习。
// 初中以上难度的加题对「儿童探索」不出，逐题写在 question-more.js 的 juniorKeys 里：m 是选择题，w 是写答案题。
const hideExtra = (id, key, age = u.age || 0) => !age && !!juniorKeys[id]?.split(' ').includes(key)

function lessonDetail(id) {
  const note = lessonNotes[id]
  if (!note) return ''
  const pairs = (list,depth=0) =>
      list
        .map(
          ([a, b, why],index) =>
            '<div class="lesson-pair"><b>' + esc(a) + '</b><b>' + esc(b) + '</b><p>' + esc(why) + '</p>'+echoPhraseButton(id,depth,'compare',index)+'</div>',
        )
        .join(''),
    slips = (list,depth=0) =>
      list
        .map(
          ([bad, good, why],index) =>
            '<div class="lesson-slip"><p class="slip-bad"><span>错</span>' +
            esc(bad) +
            '</p><p class="slip-good"><span>对</span>' +
            esc(good) +
            '</p><small>' +
            esc(why) +
            '</small>'+echoPhraseButton(id,depth,'mistakes',index)+'</div>',
        )
        .join('')
  const shown = example(id),
    more = (note.examples || []).filter(([en]) => en !== shown)
  // 一步一步看全部摊开，其余点开看。
  const fold = (title, body, cls = '') =>
    '<details class="card fold ' + cls + '"><summary>' + title + icon('next') + '</summary><div>' + body + '</div></details>'
  return (
    '<div class="lesson-detail"><section class="card"><h2>一步一步看</h2><ol>' +
    note.steps.map((s) => '<li>' + esc(s) + '</li>').join('') +
    '</ol></section>' +
    fold('容易混的，放一起比', pairs(note.compare)) +
    fold('常见错误', slips(note.mistakes)) +
    (more.length
      ? fold(
          '再看几句',
          '<ul class="lesson-more">' +
            more.map(([en, zh]) => '<li><b lang="' + tongue(id) + '">' + esc(en) + '</b>' + echoExampleButton(id,en) + '<small>' + esc(zh) + '</small></li>').join('') +
            '</ul>',
        )
      : '') +
    // 初中以上的特殊用法和考点，「儿童探索」不显示。
    (note.deep && u.age
      ? fold(
          '再深一点',
          '<ul>' + note.deep.steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>' + pairs(note.deep.compare,1) + slips(note.deep.mistakes,1),
          'lesson-deep',
        )
      : '') +
    (note.region?.length ? fold('各地说法', '<ul>' + note.region.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>') : '') +
    '</div>'
  )
}

// 写答案题单独成一步，不进 questionPool。题号 w0 起，和选择题记在同一本掌握账里：
// 当天第一次就写对算 1 道题，写错当天不过关，查了提示或当天看过答案的不算。
const writeList = (id) =>
  (questionWrite[id] || []).map((x, n) => ({ ...x, id, q: 'w' + n, text: x.q })).filter((x) => !hideExtra(id, x.q))
// 一轮最多写 5 题，写完还有没写过的，可以接着写。
const WRITE_ROUND = 5
const writeFresh = (id) => {
  const seen = u.review?.[id]?.seen || {}
  return writeList(id)
    .filter((x) => seen[x.q] !== today())
    .sort((a, b) => (seen[a.q] || '').localeCompare(seen[b.q] || ''))
}
const writeButton = (id, style = 'soft') =>
  writeList(id).length ? btn('自己写一写 · ' + writeList(id).length + ' 题', 'writeStart(' + id + ')', style) : ''
let writing
function writeStart(id) {
  const list = writeFresh(id).slice(0, WRITE_ROUND)
  if (!list.length)
    return box(
      '自己写 · ' + get(id).v[0],
      info('这几道题今天都看过答案了，明天再来写。') + btn('回看讲解', 'learn(' + id + ')', 'soft') + btn('返回', 'stepBack()'),
    )
  writing = { id, list, i: 0, right: 0 }
  writeQuestion()
}
function writeQuestion() {
  const w = writing,
    x = (asked = w.list[w.i]),
    v = get(w.id).v,
    es = tongue(w.id) === 'es',
    long = Math.max(...x.accept.map((s) => s.length)) > 24
  const field =
    'id="typed" lang="' + (es ? 'es' : 'en') + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="200" aria-label="写出答案"'
  box(
    '自己写 · 第 ' + (w.i + 1) + ' / ' + w.list.length + ' 题',
    '<small>' +
      esc(v[0]) +
      '</small><p class="typed-ask">' +
      esc(x.ask) +
      '</p><h2 class="typed-text" lang="' + (es ? 'es' : 'en') + '">' +
      esc(x.text) +
      '</h2>' +
      (x.zh ? '<small class="meaning">' + esc(x.zh) + '</small>' : '') +
      '<form id="typedForm" class="typed-form"><div class="typed-row' + (es ? ' spanish' : '') + '">' +
      (long ? '<textarea rows="2" ' + field + '></textarea>' : '<input type="text" ' + field + '>') +
      (es
        ? '</div>' + spanishKeys() + '<small>大小写和标点不影响对错，重音符号和 ñ 要写。' + (x.text.includes('___') ? '只写空里的词。' : '') + '</small>'
        : '<button type="button" class="soft" id="typedMark" aria-label="输入撇号">’</button></div>' +
          '<small>大小写和句末标点不影响对错，撇号要写。</small>') +
      '<div class="hint" id="typedNote" role="status" hidden></div>' +
      '<button class="primary">检查</button></form>' +
      inlineTerms(v, true),
  )
  const input = $('#typed'),
    mark = $('#typedMark')
  // 点「’」时不让输入框失去焦点，手机键盘就不会收起。
  if (es) bindSpanishKeys(input)
  else mark.onpointerdown = mark.onmousedown = (e) => e.preventDefault()
  if (!es) mark.onclick = () => {
    input.focus()
    input.setRangeText('’', input.selectionStart, input.selectionEnd, 'end')
    input.dispatchEvent(new Event('input'))
  }
  input.oninput = () => ($('#typedNote').hidden = true)
  input.onfocus = keepTyping
  input.onkeydown = (e) => {
    if (e.key !== 'Enter' || e.isComposing) return
    e.preventDefault()
    $('#typedForm').requestSubmit()
  }
  $('#typedForm').onsubmit = (e) => {
    e.preventDefault()
    writeCheck(input.value)
  }
}
// 键盘弹出后可见区域变矮，把题目、输入框和「检查」一起留在可见区域里。
function keepTyping() {
  const form = $('#typedForm')
  if (form && form.contains(document.activeElement)) form.scrollIntoView({ block: 'end' })
}
;(window.visualViewport || window).addEventListener('resize', () => requestAnimationFrame(keepTyping))
async function writeCheck(draft) {
  const w = writing,
    x = w.list[w.i],
    id = w.id
  if (asked !== x) return
  const r = gradeTyped({ ...x, q: x.text }, draft)
  if (r.empty) {
    // 没写不算错，什么也不记。
    const note = $('#typedNote')
    note.textContent = '还没写呢。先写出答案，再点「检查」。'
    note.hidden = false
    $('#typed').focus()
    return
  }
  asked = null
  w.i++
  if (r.ok) w.right++
  u.attempts = (u.attempts || 0) + 1
  if (r.ok) {
    u.right = (u.right || 0) + 1
    markDay('write')
    tone()
  } else u.errors[id] = today()
  IslandMastery.answer(u, id, x.q, r.ok, today())
  trackTyped(id, x.q, r.ok, draft)
  const again = r.ok ? '' : mendButton(id, x.q, w.i < w.list.length ? ['下一题', 'writeQuestion()'] : ['写完这一轮', 'writeDone()'])
  const whole = (s) => {
      if (!x.text.includes('___')) return esc(s)
      const [before, after] = x.text.split('___')
      return esc(s.startsWith('’') ? before.trimEnd() : before) + '<b>' + esc(s) + '</b>' + esc(after)
    },
    es = tongue(id) === 'es',
    // 少数写法判对但不大自然，不展示给学生。
    shown = x.show || x.accept,
    others = shown.slice(1)
  const repair = !es && !r.ok ? wordRepair({...x,q:x.text},draft.trim()) : ''
  box(
    r.ok ? '写对了！' : '再看一下',
    guide(r.ok ? 0 : 2) +
      '<p class="typed-ask">' +
      esc(x.ask) +
      '</p>' +
      (r.ok ? '' : '<button id="repair-open" class="soft">遮住答案，自己改一次</button><div id="repair-panel" hidden></div><div id="repair-solution">') +
      (r.remind ? '<div class="hint" id="typedRemind">' + esc(r.remind) + '</div>' : '') +
      (r.ok
        ? ''
        : '<div class="typed-mine"><small>你写的</small><b lang="' + (es ? 'es' : 'en') + '">' +
          esc(draft.trim()) +
          '</b></div>' +
          (repair ? '<div class="word-repair" role="status"><b>对照参考答案</b><br>'+esc(repair)+'</div>' : '') +
          '<aside class="choice-feedback"><strong>为什么不对？</strong><p>' +
          esc(r.why) +
          '</p></aside>') +
      '<blockquote lang="' + (es ? 'es' : 'en') + '"><small>' +
      (r.ok ? '完整答案' : '正确答案') +
      '</small><br>' +
      whole(shown[0]) +
      (x.zh ? '<small class="meaning" lang="zh-CN">' + esc(x.zh) + '</small>' : '') +
      '</blockquote>' +
      (x.kind === 'fix' || others.length
        ? '<small>' +
          (x.kind === 'fix' ? '原题：' + esc(x.text) + (others.length ? '<br>' : '') : '') +
          (others.length ? '也可以写：' + others.map(esc).join('，') : '') +
          '</small>'
        : '') +
      (r.ok || r.why !== x.why ? fullReason(x.why, !r.ok) : '') +
      (r.ok ? '' : mendNote(id, x.q)) +
      (r.ok ? '' : '</div>') +
      info(passNote(id)) +
      again +
      second(writeNext(w), again),
  )
  if (!r.ok) setupCorrection({...x,q:x.text}, es)
  goBehind()
  await save()
}
const writeDone = () => box('自己写 · ' + get(writing.id).v[0], writeNext(writing))
function writeNext(w) {
  if (w.i < w.list.length) return btn('下一题', 'writeQuestion()', 'primary') + btn('先写到这里', 'stepBack()')
  const left = IslandMastery.rest(u, w.id, today()),
    fresh = writeFresh(w.id).length
  return (
    '<h3>这一轮写对 ' +
    w.right +
    ' / ' +
    w.list.length +
    '</h3>' +
    (left?.build && !left.questions && canBuild(w.id)
      ? btn('拼一句话，完成今天的过关', 'writeBuild(' + w.id + ')', 'primary')
      : '') +
    (fresh ? btn('再写 ' + Math.min(fresh, WRITE_ROUND) + ' 题', 'writeStart(' + w.id + ')', 'soft') : '') +
    btn('回看讲解', 'learn(' + w.id + ')', 'soft') +
    btn('返回', 'stepBack()')
  )
}
function writeBuild(id) {
  consolidation = { id, next: onwardStep(id) }
  buildStep('拼一句话', id, finishConsolidation)
}

// The correction stays inside the dialog. Only the first submission affects the record.
function setupCorrection(item, es) {
  const start = $('#repair-open'), panel = $('#repair-panel'), solution = $('#repair-solution')
  start.onclick = () => {
    start.hidden = solution.hidden = true
    panel.hidden = false
    panel.innerHTML = '<form class="retry-card"><b lang="'+(es?'es':'en')+'">'+esc(item.text)+'</b>'+
      '<small>不限次数，不计分。原题仍会安排复习。</small>'+
      '<input maxlength="200" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="off" aria-label="重写答案" lang="'+(es?'es':'en')+'">'+
      (es ? spanishKeys() : '<button type="button" class="soft apostrophe">插入撇号 ’</button>')+
      '<div role="status" aria-live="polite"></div><button class="primary">检查订正</button>'+
      '<button type="button" class="link see-answer">再看讲解</button></form>'
    const form=panel.querySelector('form'), input=form.querySelector('input'), note=form.querySelector('[role=status]')
    if(es) bindSpanishKeys(input)
    else form.querySelector('.apostrophe').onclick=()=>{
      input.focus()
      input.setRangeText('’',input.selectionStart,input.selectionEnd,'end')
      note.textContent=''
    }
    input.oninput=()=>{note.textContent=''}
    input.onkeydown=e=>{if(e.isComposing && e.key==='Enter')e.preventDefault()}
    form.querySelector('.see-answer').onclick=()=>{
      panel.replaceChildren()
      panel.hidden=true
      solution.hidden=start.hidden=false
      start.focus()
    }
    form.onsubmit=e=>{
      e.preventDefault()
      const draft=input.value.trim(), result=gradeTyped(item,draft)
      if(!result.ok) {
        note.textContent=result.empty?'先写下你的答案。':(!es && wordRepair(item,draft)) || result.why
        input.focus()
        note.scrollIntoView({block:'nearest'})
        return
      }
      panel.innerHTML='<div class="word-repair" role="status" tabindex="-1"><b>这次改对了！</b><br>这次订正不改变首次成绩。'+(result.remind?'<br>'+esc(result.remind):'')+'</div>'
      solution.hidden=false
      panel.firstElementChild.focus()
    }
    input.focus()
    form.scrollIntoView({block:'nearest'})
  }
}
