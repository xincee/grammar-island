// In each exchange every radio message is grammatical. Its meaning changes the outcome.
const signals = [
  {
    title: '错过的渡船',
    topic: 2,
    mission: '渡船已经开走了。告诉俊毅别再跑，让他去木屋等下一班。',
    lines: [
      ['The boat left.', '俊毅停下脚步，转身走向木屋。', 'left 是 leave 的过去式，说明船已经离开。'],
      [
        'The boat will leave.',
        '俊毅以为船还没开，抱着书向码头跑去。',
        'will leave 表示将要离开，他觉得还赶得上。',
      ],
      [
        'The boat leaves at six.',
        '俊毅去看时刻表，却还不知道这班船走了没有。',
        'leaves at six 讲时刻表，没说今天这趟有没有开走。',
      ],
    ],
    test: '木屋里有人问昨天的事。用 leave 的过去式告诉他，末班巴士昨天就开走了。',
    before: 'The last bus',
    after: 'yesterday.',
    answer: 'left',
    hint: 'leave 是不规则动词，过去式以 l 开头，不加 ed。',
    post: '木屋的灯亮了，俊毅找到了下一班船的时刻表。',
    positions: [16, 79, 45],
  },
  {
    title: '谁带着船票',
    topic: 100,
    mission: '丹妮老师问船票在哪。票在俊毅手里，你要告诉她「他拿着票」。',
    lines: [
      ['He has the tickets.', '丹妮向俊毅招手，俊毅把船票递给她。', 'He 表示他，这句话说拿票的是俊毅。'],
      ['I have the tickets.', '丹妮伸手向你要票，可你两手空空。', 'I 是说话的人。你说自己拿着票。'],
      [
        'You have the tickets.',
        '丹妮低头翻自己的口袋，里面只有一枚贝壳。',
        'You 指听你说话的丹妮。你说票在她手里。',
      ],
    ],
    test: '现在地图在丹妮手里。你向俊毅介绍「她拿着地图」，请用一个英文代词。',
    before: '',
    after: 'has the map.',
    answer: 'She',
    hint: '说的是另一位女性，和 he 一样，放在句首说明谁拿着地图。',
    post: '船票和地图都找齐了。小船穿过珊瑚港，驶向月光岛。',
    positions: [51, 16, 81],
  },
  {
    title: '雾里的两条路',
    topic: 7,
    mission: '左边的路更短。雾越来越浓，请把这个比较结果告诉俊毅。',
    lines: [
      [
        'The left path is shorter.',
        '俊毅选择左边的近路，赶在浓雾前到达灯塔。',
        'shorter 表示更短。它把左边的路和另一条路作比较。',
      ],
      [
        'The right path is shorter.',
        '俊毅向右绕过岩石，多走了好长一段路。',
        'shorter 用对了，但 right 指右边。你把近路说反了。',
      ],
      [
        'Both paths are short.',
        '俊毅停在岔路口，还是不知道哪条更近。',
        '两条路都短，也可能一条比另一条短。short 没有比较两者。',
      ],
    ],
    test: '灯塔上有两根绳子，蓝色的更长。请把 long 改成表示「更长」的形式。',
    before: 'The blue rope is',
    after: 'than the red one.',
    answer: 'longer',
    hint: '看到 than，想想刚才 short 加了哪两个字母。',
    post: '蓝绳够长，俊毅拉响了雾钟。远处传来回应。',
    positions: [16, 82, 50],
  },
  {
    title: '等风停再出发',
    topic: 10,
    mission: '成斌老师正在等你的决定。只有风停了才起航，不要告诉他风已经停了。',
    lines: [
      [
        'We’ll sail if the wind stops.',
        '俊毅把船系好，等风停了才解开绳子。',
        'if 把风停设为条件。现在还不知道风会不会停。',
      ],
      [
        'We’ll sail because the wind stopped.',
        '俊毅以为风已经停了，正准备解开绳子。',
        'because 后说的是原因。你把风停当成了已经发生的事。',
      ],
      [
        'We’ll sail even if it’s windy.',
        '俊毅穿上雨衣，以为有风也照常出发。',
        'even if 是即使。你说有风也不影响出发。',
      ],
    ],
    test: '回到港口，想说「如果下雨，我们就留在屋里」。用 rain 的正确形式补全条件。',
    before: 'If it',
    after: ', we’ll stay inside.',
    answer: 'rains',
    hint: 'if 后面描述将来的现实条件时常用现在时，it 后的 rain 要加一个字母。',
    post: '风停了，船帆鼓起。俊毅把一路收到的电台消息装进了漂流瓶。',
    positions: [50, 78, 85],
  },
]
function radioScene(k, choice = -1) {
  const scene = signals[k],
    left = choice < 0 ? 50 : scene.positions[choice]
  return (
    '<div class="radio-scene sky' +
    k +
    '" aria-hidden="true"><div class="radio-sun"></div><img class="shore" src="b' +
    k +
    '.svg"><div class="radio-water"></div><div class="radio-boat" style="--landing:' +
    left +
    '%"><img src="seal.svg"><svg viewBox="0 0 100 40"><path fill="#f8784e" stroke="#17475c" stroke-width="3" d="M4 5 Q50 14 96 5 L80 29 Q50 37 20 29Z"/><path d="M17 16Q50 22 83 16" fill="none" stroke="#ffe697" stroke-width="4"/></svg></div></div>'
  )
}
function signalMenu() {
  box(
    '海岛电台',
    info('三句话的语法都正确，俊毅却可能走向不同的地方。发一条消息，看看他听懂了什么。') +
      btn('海岛邮局 · ' + stampTotal() + ' / 12 枚邮戳', 'postOffice()', 'soft') +
      signals
        .map((s, k) =>
          btn(
            '<small>' +
              islands[k] +
              ' · ' +
              ['发消息', '继续任务', '查看明信片'][u.radio?.[k] || 0] +
              '</small><b>' +
              s.title +
              '</b>',
            'signalStart(' + k + ')',
            'station',
          ),
        )
        .join('') +
      btn('返回首页', 'go(0)'),
  )
}
function signalStart(k) {
  const n = u.radio?.[k] || 0
  if (n === 2) return signalPost(k)
  if (n === 1) return signalWrite(k)
  signalChoose(k)
}
function signalChoose(k) {
  const s = signals[k]
  const order = [0, 1, 2]
  for (let i = 2; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  box(
    s.title,
    radioScene(k) +
      info(s.mission) +
      '<small>三句话都符合语法，哪句传达了你的意思？</small>' +
      order.map((i) => btn(s.lines[i][0], 'signalSend(' + k + ',' + i + ')', 'signal-line')).join('') +
      btn('返回电台', 'signalMenu()', 'link'),
  )
}
function saveSignal(k, n) {
  u.radio ??= {}
  if ((u.radio[k] || 0) >= n) return
  u.radio[k] = n
  if (n === 2) startLetters(k)
  save()
}
function signalSend(k, i) {
  const s = signals[k],
    line = s.lines[i]
  if (!i) saveSignal(k, 1)
  box(
    i ? '对方听成了什么？' : '消息传到了！',
    radioScene(k, i) +
      '<blockquote>' +
      line[0] +
      '</blockquote><strong>' +
      line[1] +
      '</strong>' +
      info(names[k] + '老师 · ' + line[2]) +
      (i
        ? btn('换句话说', 'signalChoose(' + k + ')', 'primary')
        : btn('换个场景试试', 'signalWrite(' + k + ')', 'primary')) +
      btn('返回电台', 'signalMenu()', 'link'),
  )
}
function signalWrite(k) {
  const s = signals[k]
  box(
    '换个场景试试',
    guide(k) +
      info(s.test) +
      '<form id="signal-form"><label>补全新消息<blockquote>' +
      s.before +
      ' <input aria-label="补全新消息" autocomplete="off" spellcheck="false" maxlength="24" required>' +
      (s.after.startsWith(',') ? '' : ' ') +
      s.after +
      '</blockquote></label><div role="status" id="signal-hint"></div><button class="primary">发送消息</button></form>' +
      btn('返回电台', 'signalMenu()', 'link'),
  )
  const form = $('#signal-form')
  form.onsubmit = (e) => {
    e.preventDefault()
    const word = form.querySelector('input').value.trim()
    if (word.toLowerCase() !== s.answer.toLowerCase()) {
      $('#signal-hint').innerHTML =
        info(s.hint) +
        '<details class="term"><summary>查看示范</summary>' +
        info(s.answer + ' · ' + get(s.topic).v[0]) +
        '</details>'
      return
    }
    saveSignal(k, 2)
    tone()
    signalPost(k)
  }
}
function signalPost(k) {
  const s = signals[k]
  box(
    islands[k] + ' · 明信片',
    radioScene(k, 0) +
      '<strong>' +
      s.post +
      '</strong><blockquote>' +
      [s.before, s.answer, s.after].join(' ').trim().replace(' ,', ',') +
      '</blockquote>' +
      info('已收到 ' + signals.filter((_, i) => u.radio?.[i] === 2).length + ' / 4 张明信片') +
      btn('海岛邮局 · ' + letterBadge(k), 'postOffice()', 'soft') +
      btn('回到电台', 'signalMenu()', 'primary') +
      btn('重演这段对话', 'signalChoose(' + k + ')', 'soft') +
      btn('学习相关语法', 'learn(' + s.topic + ')', 'link'),
  )
}
