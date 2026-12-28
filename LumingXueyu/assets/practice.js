// 课后巩固与听写拼句。只用内置课程已有的题目、例句和录音，判定在本机完成。
let tiles
function tileWords(sentence) {
  const words = sentence.split(' '),
    order = words.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  if (order.every((v, i) => words[v] === words[i])) order.reverse()
  return { words, order, picked: [] }
}
// 还没补录音的课、扩展课和自定义语法没有录音，改为看一眼例句后凭记忆拼。
// graded：这次拼句算进过关。用了提示或第一次没拼对，当天就不算。
function buildSentence(title, id, done, graded = false, valid, journey, saved) {
  if(!LessonResume.allow(journey))return
  tiles = { ...tileWords(example(id)), id, done, graded, voiced: hasVoice(id), journey }
  if(saved)Object.assign(tiles,{order:saved.order.slice(),picked:saved.picked.slice()})
  const { voiced } = tiles
  box(
    title,
    (voiced
      ? miGuide(false, '我读一遍，你来拼出这句话。') +
        listeningPlayer(id) +
        '<small>听一听，按顺序点单词拼出这句话，再点一次可撤回。大写的开头和句末标点会帮你定位。</small>'
      : '<small>这句没有录音。按记忆依次点单词拼出刚才的例句，再点一次可撤回。</small>') +
      (meaningOf(id) ? '<p class="typed-ask">' + esc(meaningOf(id)) + '</p>' : '') +
      '<div id="built" class="puzzle tray" aria-label="已拼的句子"></div><div class="puzzle" id="tiles" aria-label="待选单词"></div>' +
      '<div class="hint" id="tileClue" role="status">拼好后点「检查」。</div>' +
      '<div class="row">' +
      btn('提示一下', 'tileHint()', 'link') +
      btn('重新排列', 'clearTiles()', 'link') +
      btn('检查', 'checkTiles()', 'primary') +
      '</div>',
  )
  SetPractice.watch([id],valid)
  showTiles()
  if(saved&&u.review?.[id]?.days?.[today()]?.b===0)
    $('#tileClue').textContent='今天的拼句已用过提示或没一次拼对。可以继续练习，明天再过关。'
}
function showTiles() {
  const { words, order, picked } = tiles
  $('#built').innerHTML = picked.map((i) => btn(esc(words[i]), 'pickTile(' + i + ')')).join('')
  $('#tiles').innerHTML = order
    .filter((i) => !picked.includes(i))
    .map((i) => btn(esc(words[i]), 'pickTile(' + i + ')'))
    .join('')
  LessonResume.tile(tiles)
}
function clearTiles(){
  if(!LessonResume.allow(tiles.journey))return
  tiles.picked=[]
  showTiles()
}
function pickTile(i) {
  if(!LessonResume.allow(tiles.journey))return
  const at = tiles.picked.indexOf(i)
  if (at < 0) tiles.picked.push(i)
  else tiles.picked.splice(at, 1)
  showTiles()
}
// 按单词内容比较，句中两个相同的词互换位置也算对。
function tilePrefix() {
  const { words, picked } = tiles
  let n = 0
  while (n < picked.length && words[picked[n]] === words[n]) n++
  return n
}
function gradeTiles(clean) {
  if (!tiles.graded) return
  IslandMastery.build(u, tiles.id, clean, today())
  save()
}
function tileHint() {
  if(!LessonResume.allow(tiles.journey))return
  const n = tilePrefix()
  if (n === tiles.words.length) return
  gradeTiles(false)
  LessonResume.tile(tiles)
  $('#tileClue').textContent =
    (n ? '前 ' + n + ' 个词是对的。' : '从开头想起。') + '下一个词是 ' + tiles.words[n] + (tiles.graded ? '（用了提示，这次拼句不算过关）' : '')
}
function checkTiles() {
  if(tiles.complete||!LessonResume.allow(tiles.journey))return
  const { words, picked } = tiles
  if (picked.length !== words.length) {
    $('#tileClue').textContent = '还有单词没放进句子。'
    return
  }
  const n = tilePrefix()
  if (n < words.length) {
    gradeTiles(false)
    LessonResume.tile(tiles)
    $('#tileClue').textContent =
      (n ? '前 ' + n + ' 个词是对的，' : '') + '从第 ' + (n + 1) + ' 个词起再' + (tiles.voiced ? '听一听' : '想一想') + '。'
    return
  }
  tiles.complete=true
  gradeTiles(true)
  LessonResume.finish(tiles.journey)
  tone()
  tiles.done()
}

// 课后巩固：换一道题 + 拼出例句。和课后第一题合起来，就是一次完整的过关。
let consolidation
const hasPractice = (id) => id < 1000 && !!(variants[id] || extraVariants[id - 100])
// 能拆成词块的英文例句才用来拼句；拼不了的自建课只看答题。
const tileable = (s, es) =>
  (es ? /^[¿¡]?[\p{L}][\p{L}0-9 ,;:¿?¡!.-]*[.?!]$/u : /^[A-Za-z][A-Za-z0-9’' ,;:-]*[.?!]$/).test(s) && s.split(' ').length >= 3 && s.split(' ').length <= 14
const canRecall = (id) => !hasPractice(id) && tileable(example(id), tongue(id) === 'es')
function startRecall(id, next, journey) {
  consolidation = { id, next, journey }
  buildStep('巩固 · 凭记忆拼句', id, finishConsolidation,undefined,journey)
}
// 有录音的听音拼句；没有录音的先看一眼，再凭记忆拼。
let recallStep
function buildStep(title, id, done, valid, journey) {
  if(!LessonResume.allow(journey))return
  if (hasVoice(id)) return buildSentence(title, id, done, true, valid,journey)
  recallStep = () => buildSentence(title, id, done, true, valid,journey)
  box(
    '记住例句',
    '<small>先看清这句话，下一步要凭记忆拼出来。</small><blockquote>' +
      exampleLine(id) +
      '</blockquote>' +
      btn('盖住，开始拼', 'recallStep()', 'primary'),
  )
  SetPractice.watch([id],valid)
}
function startConsolidation(id, seen, next, journey) {
  const item = questionOrder(id).find((x) => x.v[4] !== seen)
  consolidation = { id, item, next, journey }
  consolidationQuestion()
}
function consolidationQuestion(order=shuffled([5,6,7])) {
  const {id,journey}=consolidation
  if(!LessonResume.allow(journey))return
  const { v } = (asked = consolidation.item)
  box(
    '巩固 1 / 2 · 换个句子',
    sayBox('梦颖', '同一个语法点，换一句话还会用吗？') +
      '<h2>' +
      said(v[4]) +
      '</h2>' +
      order
        .map((i) => btn(esc(v[i]), 'consolidationAnswer(' + i + ')', 'option'))
        .join('') +
      inlineTerms(v, true),
  )
  SetPractice.watch([id])
  if(journey){
    lessonQuestions.set(asked,{journey,stage:'second'})
    LessonResume.choice(journey,'second',asked,order)
  }
}
async function consolidationAnswer(i) {
  const c = consolidation,
    x = c.item,
    ok = i === 5
  if(SetPractice.changed()||!LessonResume.allow(c.journey)||c.journey&&asked!==x)return
  u.attempts = (u.attempts || 0) + 1
  if (ok) u.right = (u.right || 0) + 1
  else u.errors[c.id] = today()
  asked = null
  track(c.id, ok, 'lesson', x, i)
  // 刚看过答案的题不再原样出，换一道。
  if (!ok) c.item = mendPick(c.id, keyOf(x)) || x
  if (ok) tone()
  box(
    ok ? '换了句子也会用！' : '这一句再想想',
    guide(ok ? 0 : 2) +
      choiceHelp(x.v, i) +
      (ok
        ? '<blockquote>' + solved(x.v) + '</blockquote>' + fullReason(x.v[8], choiceHelp(x.v, i))
        : mendNote(c.id, keyOf(x)) + info(passNote(c.id))) +
      btn(
        ok ? '下一步：拼一句' : '再选一次',
        ok
          ? "buildStep('巩固 2 / 2 · " + (hasVoice(c.id) ? '听音' : '凭记忆') + "拼句'," + c.id + ',finishConsolidation,undefined,consolidation.journey)'
          : 'consolidationQuestion()',
        'primary',
      ),
  )
  SetPractice.watch([c.id])
  LessonResume.afterSecond(c.journey,ok,c.item)
  await save()
}
async function finishConsolidation() {
  const c = consolidation,
    s = IslandMastery.fold(u, c.id),
    passed = s.last === today()
  goBehind()
  box(
    passed && statusOf(c.id) === 2
      ? '已掌握 · ' + get(c.id).v[0]
      : passed
        ? '今天过关 · ' + get(c.id).v[0]
        : '巩固完成',
    '<div class="rewardArt">' +
      junyi() +
      '</div><blockquote>' +
      exampleLine(c.id) +
      '</blockquote>' +
      info(passNote(c.id)) +
      btn(esc(c.next[0]), c.next[1], 'primary') +
      '<div class="small-ways">' + writeButton(c.id, 'link') + mixButton(c.id).replace('"soft"', '"link"') + btn('返回', 'stepBack()', 'link') + '</div>',
  )
  SetPractice.watch([c.id])
  await save()
}
