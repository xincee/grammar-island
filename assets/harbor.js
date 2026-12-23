function compassLogo() {
  const { svg, path, oval, stroke } = HarborArt
  return svg(
    84,
    84,
    oval(42, 42, 39, 39, '#e3f9f1') +
      oval(50, 29, 14, 14, '#ffbf53') +
      path('#0b736c', 'M9 55L26 19Q30 11 35 20L46 43L50 36Q54 31 58 37L73 55Z') +
      path('#c6f1ba', 'M20 32L27 17Q30 12 34 17L41 32L32 28L28 32L25 28Z') +
      path('#12aeb0', 'M4 50Q14 39 28 48T55 48Q70 42 80 51Q65 81 41 79Q16 78 4 50Z') +
      stroke('#f0fcf9', 5, 'M5 51Q14 42 29 51T56 51Q69 45 79 52M22 64Q37 73 51 65T70 64'),
    'island-brand',
  )
}
function skiffCast() {
  return (
    '<div class="skiff" aria-hidden="true"><div class="junyi-captain">' +
    junyi() +
    '</div>' +
    HarborArt.skiff() +
    '</div>'
  )
}
function harborBanner() {
  const { total, next } = IslandStudio.progress(u.films, u.age || 0)
  const script = IslandStudio.mission(next ?? (u.age || 0) * 12)
  const k = next === null ? 3 : script.k
  const intros = ['帮俊毅取回地图', '把书递给俊毅', '交接房间钥匙']
  const title =
    next === null ? '十二幕，收工！' : script.i === 0 && k === 0 ? intros[u.age || 0] : script.title
  return (
    '<div class="harbor-cover coast-' +
    k +
    '">' +
    HarborArt.banner(k) +
    skiffCast() +
    '<div class="cover-text"><div class="cover-label">' +
    icon('play') +
    ' 句子导演 · ' +
    islands[k] +
    '</div><h1>' +
    title +
    '</h1>' +
    '<p>' +
    (next === null ? '四座岛的故事已完成' : k === 0 ? '用英语说清谁递给谁' : script.skill) +
    '</p>' +
    btn(
      (!total ? '开拍第一幕' : next === null ? '查看纪念册' : '接着拍') + icon('arrow'),
      next === null ? 'filmMenu()' : 'filmStart(' + next + ')',
      'cover-button',
    ) +
    '</div>' +
    btn(icon('book') + ' ' + total + ' / 12 幕', 'filmMenu()', 'film-count') +
    '</div>'
  )
}
function journeyStrip(list, num, next) {
  const label = next ? next.v[0] : '今日任务已完成'
  return (
    '<div class="next-lesson"><div class="progress-ring" style="--arc:' +
    Math.round((360 * num) / Math.max(1, list.length)) +
    'deg"><b>' +
    num +
    '<small>/' +
    list.length +
    '</small></b></div><div class="grow"><small>今日课程' +
    (next ? ' · ' + next.level : '') +
    '</small><h3>' +
    esc(label) +
    '</h3></div>' +
    btn(
      (next ? (num ? '继续闯关' : '开始闯关') : '挑战 PK') + icon('arrow'),
      next ? 'learn(' + next.id + ')' : 'match()',
      'lesson-go',
    ) +
    '</div>'
  )
}
function islandHome() {
  const list = u.plan.map(get).filter(Boolean),
    num = list.filter(finished).length,
    next = list.find((x) => !finished(x))
  const entry = basicHome()
  return (
    '<div class="grid harbor-home"><div class="stack">' +
    roleHome() +
    '<div class="harbor-poster">' +
    harborBanner() +
    journeyStrip(list, num, next) +
    '</div>' +
    (entry ? '<div class="starting-point">' + entry + '</div>' : '') +
    inkHome() +
    revision() +
    '<div class="teaching-team">' +
    teachers() +
    '<button class="mi-studio" onclick="miPractice()">'+miArt+'<span><b>老米老师 · 跟读屋</b><small>听一句，跟一句，回放对比</small></span>'+icon('next')+'</button>' +
    '</div>' +
    voyage() +
    '<section class="study-queue"><div class="sub learner-caption">' +
    esc(u.name) +
    ' · Lv.' +
    level() +
    ' 探索者</div><div class="row head"><div class="flex"><h2>今日任务</h2><span class="tag">' +
    num +
    ' / ' +
    list.length +
    '</span></div>' +
    btn(icon('tune') + '调整计划', 'settings()', 'link') +
    '</div>' +
    list
      .map((x, i) =>
        row(
          x,
          i,
          btn(
            (finished(x) ? '已完成' : x === next ? '去学习' : '学习') +
              icon(finished(x) ? 'check' : 'next'),
            'learn(' + x.id + ')',
            x === next ? 'soft' : 'sub',
          ),
        ),
      )
      .join('') +
    (!list.length ? '请先添加语法点' : '') +
    '</section></div><aside class="stack">' +
    hub() +
    week() +
    pet() +
    battle() +
    '</aside></div>'
  )
}
function routeCard() {
  const k = stage(),
    n = seals().length
  const { svg, group, ripples, shore } = HarborArt
  return (
    '<div class="route-panel">' +
    btn(
      svg(270, 175, shore(k, 133, 144, 0.81), 'islet-thumb') +
        '<span class="grow"><small>海岛探险 · ' +
        n +
        ' / 4 枚岛屿勋章</small><b>' +
        (n === 4 ? '全岛通关' : islands[k]) +
        '</b></span>' +
        icon('next'),
      'go(5)',
      'voyage',
    ) +
    btn(
      '<span class="radio-dial">' +
        icon('plane') +
        '</span><span>海岛电台 · 给俊毅发消息</span>' +
        icon('next'),
      'signalMenu()',
      'route-radio',
    ) +
    '</div>'
  )
}
function chartSea() {
  const {
    svg,
    group,
    ripples,
    linear,
    rect,
    repeat,
    cloud,
    oval,
    stroke,
    sail,
    palm,
    gleam,
    shore,
    path,
  } = HarborArt
  let current = seals().length
  const pos = [
    [200, 201],
    [512, 395],
    [190, 601],
    [502, 802],
  ]
  const stops = 'M200 200C402 109 601 169 512 385S57 319 190 601S619 452 502 795'
  const compass = group(
    583,
    76,
    0.85,
    oval(0, 0, 48, 48, '#fff8db', 'opacity=".76"') +
      stroke('#418a9a', 2.5, 'M0 -46V46M-46 0H46') +
      oval(0, 0, 38, 38, 'none', 'stroke="#6394a1" stroke-width="2"') +
      '<g transform="rotate(21)">' +
      path('#ef6e43', 'M0 -52L-11 0H11Z') +
      path('#1c6485', 'M0 52L-11 0H11Z') +
      oval(0, 0, 6, 6, '#fff1cf') +
      '</g>',
  )
  const art = svg(
    700,
    940,
    '<defs>' +
      linear('chart-ocean', '#b5f2f2', '#43b7d1') +
      '</defs>' +
      rect(0, 0, 700, 940, 'url(#chart-ocean)') +
      repeat(40, (i) => ripples(21 + ((i * 179) % 664), 24 + ((123 * i) % 900), 0.46 + (i % 4) * 0.16)) +
      repeat(20, (i) => oval(30 + ((241 * i) % 635), 20 + ((i * 131) % 890), 3, 3, '#edffff')) +
      stroke('#fffbe3', 8, stops, 'stroke-dasharray="11 20"') +
      stroke('#2385a2', 1.8, stops, 'opacity=".55"') +
      compass +
      cloud(21, 75, 0.86) +
      cloud(680, 243, 0.6) +
      cloud(42, 402, 0.71) +
      cloud(72, 853, 0.8) +
      sail(380, 195, 1.07) +
      sail(282, 811, 0.84) +
      [0, 1, 2, 3].map((k) => shore(k, ...pos[k], 1.04)).join('') +
      gleam(336, 302, 1.5) +
      gleam(649, 671, 1.6) +
      gleam(85, 455, 1.45) +
      gleam(140, 788, 1.5) +
      palm(-3, 941, 1.67) +
      palm(708, 959, 1.29),
    'chart-art',
  )
  return (
    '<div class="ocean-chart">' +
    art +
    islands
      .map((s, k) => {
        const state = k < current ? 'won' : k === current ? 'active' : 'locked'
        const status = k < current ? '已通关' : k === current ? 3 - pending(k).length + ' / 3' : '未解锁'
        return (
          '<button class="' +
          state +
          '" onclick="chapter(' +
          k +
          ')" style="left:' +
          pos[k][0] / 7 +
          '%;top:' +
          pos[k][1] / 9.4 +
          '%">' +
          '<span>' +
          esc(s) +
          '<small>' +
          status +
          '</small></span></button>'
        )
      })
      .join('') +
    '</div>'
  )
}
function routeAtlas() {
  const n = seals().length
  return (
    '<section class="atlas coast-atlas"><div class="row head">' +
    btn('‹ 首页', 'go(0)', 'link') +
    '<h2>海岛探险</h2><span class="tag">' +
    n +
    ' / 4</span></div>' +
    chartSea() +
    btn(
      n === 4 ? '查看全部勋章' : '前往' + islands[n] + icon('arrow'),
      n === 4 ? 'collection()' : 'chapter(' + n + ')',
      'primary',
    ) +
    btn('进入句子导演 · 四岛剧本', 'filmMenu()', 'link') +
    '</section>'
  )
}
function islandWelcome() {
  box(
    '选择学习模式',
    '<div class="welcome harbor-welcome"><div>' +
      HarborArt.banner(0) +
      skiffCast() +
      '<b>欢迎来到语法岛</b><small>我是俊毅，陪你一起学英语</small></div></div>' +
      profiles
        .map((n, i) =>
          btn(
            '<span class="mode-n">' +
              ['01', '02', '03'][i] +
              '</span><span><b>' +
              n +
              '</b><small>' +
              ['动物与日常', '校园与考试', '旅行与工作'][i] +
              '</small></span>' +
              icon('next'),
            'switchAge(' + i + ')',
            'option mode-choice',
          ),
        )
        .join('') +
      '<small>随时可从头像切换模式，学习记录会保留。</small>',
  )
}
