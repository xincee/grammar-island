const islands = ['森林湾', '珊瑚港', '月光岛', '极光峰']
const treasures = ['森林叶章', '珊瑚贝章', '月光羽章', '极光星章']
const trials = [
  [
    '昨天，俊毅找到了一张地图。',
    'Junyi found a map yesterday.',
    '时间提示是 yesterday，注意动词的过去式。',
  ],
  ['我们明天将参观珊瑚港。', 'We will visit Coral Harbor tomorrow.', '主语后放 will，再接动词原形。'],
  ['这座岛比我们的船大。', 'This island is bigger than our boat.', '比较两样东西时，用 bigger than。'],
  [
    '如果明天放晴，我们就出航。',
    'If it clears up tomorrow, we will sail.',
    '先把 if 从句排好，再接 we will。',
  ],
]
const seals = () => u.seals || []
const stage = () => Math.min(3, seals().length)
const topics = (k) => bank.slice(k * 3, k * 3 + 3)
const pending = (k) => topics(k).filter((x) => !u.done[x.id])
function atlas() {
  return routeAtlas()
}
function collection() {
  box(
    '探险勋章',
    treasures
      .map(
        (t, k) =>
          '<div class="flex mentor"><img src="t' +
          k +
          '.svg">' +
          t +
          ' · ' +
          (seals().includes(k) ? '已获得' : '待解锁') +
          '</div>',
      )
      .join(''),
  )
}
function chapter(k) {
  if (k > seals().length) return notice('先通过' + islands[stage()] + '的拼句挑战')
  let left = pending(k).length
  box(
    islands[k],
    '<div class="mentor flex"><img src="t' +
      k +
      '.svg"><b>' +
      names[k] +
      '老师 · 已学 ' +
      (3 - left) +
      ' / 3</b></div>' +
      topics(k)
        .map((x) =>
          btn(esc(x.v[0]) + (u.done[x.id] ? ' ✓' : icon('next')), 'learn(' + x.id + ')', 'soft'),
        )
        .join('') +
      (left
        ? '<small>学完本岛的三个语法点，即可挑战拼句关。</small>'
        : btn('开始拼句挑战', 'startPuzzle(' + k + ')', 'primary') +
          (seals().includes(k) ? btn('换句子练拼句', 'startPuzzle(' + k + ',true)', 'soft') : '')) +
      btn('查看勋章', 'collection()'),
  )
}
let puzzle
// 第一次通关用固定句；通关后按学习模式换本岛的追加句。
function extraSentence(k, not) {
  const age = u.age || 0,
    pool = islandSentences[k].slice(age * 2, age * 2 + 2).concat(age ? [] : islandSentences[k].slice(2, 4))
  const rest = pool.filter((line) => line.split('|')[1] !== not)
  return rest[Math.floor(Math.random() * rest.length)].split('|')
}
function startPuzzle(k, more = false) {
  if (k > seals().length || pending(k).length) return
  const trial = more && seals().includes(k) ? extraSentence(k, puzzle?.trial[1]) : trials[k]
  const words = trial[1].split(' '),
    order = words.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  if (order.every((v, i) => v === i)) order.reverse()
  puzzle = { k, trial, words, order, picked: [] }
  box(
    '拼句挑战 · ' + islands[k],
    `<h3>${trial[0]}</h3><div id="sentence" class="puzzle tray"></div><div class="puzzle" id="words"></div><div class="hint flex">${seal}<span id="clue">点单词组成句子，再点一次可撤回。</span></div><div class="row">${btn('俊毅提示', 'hintMe()', 'link')}${btn('重新排列', 'resetWords()', 'link')}${btn('提交', 'judge()', 'primary')}</div>`,
  )
  showWords()
}
function showWords() {
  let { words, order, picked } = puzzle
  $('#sentence').innerHTML = picked.map((i) => btn(words[i], 'toggleWord(' + i + ')')).join('')
  $('#words').innerHTML = order
    .filter((i) => !picked.includes(i))
    .map((i) => btn(words[i], 'toggleWord(' + i + ')'))
    .join('')
}
function toggleWord(i) {
  let a = puzzle.picked,
    j = a.indexOf(i)
  if (j < 0) a.push(i)
  else a.splice(j, 1)
  showWords()
}
function resetWords() {
  puzzle.picked = []
  showWords()
}
function hintMe() {
  $('#clue').textContent = puzzle.trial[2]
}
function judge() {
  let { k, picked, words } = puzzle
  if (picked.length !== words.length) return notice('还有单词没放进句子哦')
  if (picked.map((i) => words[i]).join(' ') !== puzzle.trial[1]) {
    hintMe()
    return notice('再检查一下词序')
  }
  let fresh = seals().length === k
  if (fresh) {
    u.seals = [...seals(), k]
    u.coins += 30
    save()
  }
  tone()
  go(5)
  box(
    islands[k] + '通关！',
    '<blockquote>' +
      puzzle.trial[1] +
      '</blockquote><b>' +
      treasures[k] +
      (fresh ? ' · 获得 30 积分' : ' · 已收集') +
      '</b>' +
      btn(
        k === 3 ? '查看全部勋章' : '前往' + islands[k + 1],
        k === 3 ? 'collection()' : 'chapter(' + (k + 1) + ')',
        'primary',
      ) +
      btn('再拼一句', 'startPuzzle(' + k + ',true)', 'soft') +
      btn('返回地图', 'go(5)'),
  )
}
