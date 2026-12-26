const coveLights = ['晴日', '月夜', '极光']
function covePicture(mark = -1) {
  const state = IslandCove.safe(u),
    built = (u.home || []).map((i) => buildings[i])
  const places = state.places.map((n, i) => (n < 0 ? '' : IslandCove.command(i, n).name)).join('')
  const label =
    '俊毅的家园，' +
    coveLights[state.light] +
    '。' +
    (built.length ? '建好了' + built.join('、') + '。' : '') +
    places
  return (
    '<div class="pet cove-scene" role="img" aria-label="' +
    esc(label) +
    '">' +
    CoveArt.main(u, mark) +
    '</div>'
  )
}
function garden() {
  go(4)
}
function coveProgress() {
  const n = u.food || 0,
    k = IslandCove.stage(n),
    to = k === 0 ? 3 : 8
  return (
    '<div class="cove-care"><div class="cove-stat"><small>' +
    (u.adopt ? '成长 ' + (k + 1) + ' / 3' : '初次见面') +
    '</small><b>' +
    (u.adopt ? IslandCove.stages[k] : '小海豹俊毅') +
    '</b></div>' +
    '<div class="grow"><small>' +
    (!u.adopt
      ? '一起读书，陪你上岛'
      : k === 2
        ? '已喂食 ' + n + ' 次 · 获得守护星'
        : '再喂 ' + (to - n) + ' 次，成为' + IslandCove.stages[k + 1]) +
    '</small>' +
    (u.adopt
      ? '<div class="progress" role="progressbar" aria-label="俊毅的成长" aria-valuenow="' +
        Math.min(8, n) +
        '" aria-valuemin="0" aria-valuemax="8"><div style="width:' +
        Math.min(100, (n / 8) * 100) +
        '%"></div></div>'
      : '') +
    '</div></div>'
  )
}
function coveShop() {
  const state = IslandCove.safe(u)
  const openCount = IslandCove.things.filter((_, i) => IslandCove.open(i, u.home)).length
  const stamps = IslandCove.things.filter((_, i) => state.stamps & (1 << i)).length
  const n = u.home?.length || 0
  return (
    '<div class="grid cove-home"><div class="stack">' +
    '<section class="cove-house"><div class="cove-name"><h2>俊毅的海边家园</h2><div class="cove-light">' +
    coveLights
      .map(
        (t, i) =>
          '<button aria-pressed="' +
          (i === state.light) +
          '" onclick="coveLight(' +
          i +
          ')">' +
          t +
          '</button>',
      )
      .join('') +
    '</div></div>' +
    covePicture() +
    coveProgress() +
    '<div class="cove-cta">' +
    (u.adopt ? btn('购买并喂食', 'buy(0)', 'soft') : btn('50 积分领养俊毅', 'buy(3)', 'soft')) +
    btn('用英语布置', 'coveStart()', 'primary') +
    '</div>' +
    (u.adopt ? '<small class="cove-fine">喂一次小鱼干用 10 积分。放假也不会退级。</small>' : '') +
    '</section>' +
    rescueShelf() +
    '<section class="cove-missions"><div class="row head"><h2>海边小委托</h2><span class="tag">' +
    stamps +
    ' / 6</span></div>' +
    coveMissionLine(state) +
    btn(icon('plane') + '制作英文明信片', 'covePostcard()', 'soft') +
    '</section>' +
    '</div><div class="stack"><section class="cove-construction"><div class="row head"><h2>岛上建设</h2><span class="tag">' +
    n +
    ' / 4</span></div>' +
    '<div class="cove-lots">' +
    buildings
      .map((name, i) =>
        btn(
          CoveArt.building(i) +
            '<b>' +
            name +
            '</b><small>' +
            (u.home?.includes(i) ? '已建成' : i < seals().length ? '建造 · 20 分' : '待解锁') +
            '</small>',
          'coveBuild(' + i + ')',
          u.home?.includes(i) ? 'built' : '',
        ),
      )
      .join('') +
    '</div>' +
    '<p class="cove-fine">建成一座建筑，添一件新摆件。已解锁 ' +
    openCount +
    ' 件摆件。</p>' +
    btn('阅读岛屿故事', 'stories()', 'link') +
    '</section>' +
    '<section class="cove-outfits"><div class="row head"><h2>俊毅的小店</h2><span class="tag">' +
    u.coins +
    ' 积分</span></div>' +
    [1, 2]
      .map((i) => {
        const owned = u.items.includes(i),
          worn = u.dress === i
        return (
          '<div class="cove-sale"><span class="outfit-icon">' +
          coveAccessory(i) +
          '</span><div class="grow"><b>' +
          ['', '珊瑚蝴蝶结', '金色小皇冠'][i] +
          '</b><small>' +
          (owned ? '已拥有' : !u.adopt ? '领养后解锁' : (i === 1 ? 30 : 60) + ' 积分') +
          '</small></div>' +
          (u.adopt
            ? btn(
                owned ? (worn ? '取下' : '佩戴') : '购买',
                (owned ? 'wear(' : 'buy(') + i + ')',
                'soft',
              )
            : '') +
          '</div>'
        )
      })
      .join('') +
    '</section></div></div>'
  )
}
function coveAccessory(i) {
  const { svg, path, oval } = HarborArt
  const stroke = 'stroke="#653c45" stroke-width="3.5" stroke-linejoin="round"'
  return svg(
    84,
    84,
    i === 1
      ? path('#f47065', 'M41 36Q-3 2 10 57Q13 75 41 48C71 73 83 63 76 28Q73 13 41 36Z', stroke) +
          oval(42, 42, 13, 13, '#ffc06a', stroke)
      : path('#ffce48', 'M13 65L5 24L29 38L42 13L56 38L80 24L72 65Z', stroke) +
          oval(42, 50, 7, 7, '#ec7758', stroke),
    'cove-outfit',
  )
}
function coveLight(i) {
  if (![0, 1, 2].includes(i)) return
  u.cove = { ...IslandCove.safe(u), light: i }
  save()
  go(4)
}
function coveBuild(i) {
  const built = u.home?.includes(i),
    can = seals().length > i
  const gift = IslandCove.things[i + 2][1]
  box(
    buildings[i],
    '<div class="cove-blueprint">' +
      CoveArt.building(i) +
      CoveArt.icon(i + 2) +
      '</div>' +
      '<h3>' +
      names[i] +
      '老师 · ' +
      islands[i] +
      '</h3>' +
      info(
        [
          '木屋门前还缺一盏灯。等你把提灯点亮，晚归的小船就能找到家。',
          '果树已经开花了。把花盆摆在桌上，和俊毅一起看它发芽。',
          '小小的帆船也需要一座灯塔。让它从红桌下的港口出发吧。',
          '风车转起来，远方的朋友捎来了一份礼盒。蓝桌旁留个位置给它。',
        ][i],
      ) +
      info(
        built
          ? '已建成，收到了' + gift + '。'
          : can
            ? '需要 20 积分 · 现有 ' + u.coins + ' 积分。建成可获得' + gift + '。'
            : '通过' + islands[i] + '后，可以建造' + buildings[i] + '并获得' + gift + '。',
      ) +
      (built
        ? btn('摆放' + gift, 'coveStart(' + (i + 2) + ')', 'primary')
        : can && u.coins >= 20
          ? btn('花 20 积分建造', 'construct(' + i + ')', 'primary')
          : btn(can ? '学习赚积分' : '前往海岛探险', can ? 'go(0)' : 'go(5)', 'primary')) +
      btn('返回家园', 'garden()', 'link'),
  )
}
function coveMissionLine(state) {
  const i = IslandCove.plans.findIndex(
    (n, k) => IslandCove.open(k, u.home) && !(state.stamps & (1 << k)),
  )
  if (i < 0)
    return (
      '<p class="cove-fine">' +
      (state.stamps === 63
        ? '六件小委托都完成了，来留一张家园明信片吧。'
        : '现在能接的委托都完成了。去海岛探险，解锁新建筑和摆件。') +
      '</p>' +
      (state.stamps === 63 ? '' : btn('去探险', 'go(5)', 'link'))
    )
  return btn(
    CoveArt.icon(i) +
      '<span class="grow"><small>' +
      names[i % 4] +
      '老师的委托</small><b>' +
      IslandCove.command(i, IslandCove.plans[i]).task +
      '</b></span>' +
      icon('next'),
    'coveStart(' + i + ')',
    'cove-order',
  )
}
let coveMode = null
function coveStart(i) {
  const data = IslandCove.safe(u)
  const item =
    i ?? IslandCove.plans.findIndex((n, k) => IslandCove.open(k, u.home) && !(data.stamps & (1 << k)))
  const id = item >= 0 && IslandCove.open(item, u.home) ? item : 0
  coveMode = { id, slot: Math.max(0, data.places[id]), undo: null, method: 'cards' }
  coveForm()
}
function coveBox(title, inside) {
  box(title, '<div id="cove-ui">' + inside + '</div>')
  dlg.classList.add('cinema')
}
function coveEcho(id, slot) {
  if (id < 0 || slot < 0) return ''
  const { say, caption } = IslandCove.command(id, slot)
  const thing = IslandCove.things[id]
  return (
    '<div class="cove-echo"><b lang="en">' +
    caption +
    '</b>' +
    '<details><summary>为什么指令用 Put，描述用 is？</summary>' +
    '<p lang="en">' +
    say +
    '</p><p>这是给俊毅的指令。开头的 Put 表示“放”，说话时省略了接受指令的“你”。</p>' +
    '<p lang="en">' +
    caption +
    '</p><p>现在描述摆好的家园。我们说的是“' +
    thing[1] +
    '”，所以 The ' +
    thing[0] +
    ' 是主语。is 连起它和它所在的位置。</p>' +
    '<p>主语是句子里被谈到的人或事物。主格是代词做主语时用的形式。这里可以把 The ' +
    thing[0] +
    ' 换成 It，写成 It is …。it 的主格和宾格拼法一样。</p></details></div>'
  )
}
function coveForm(mark = -1, note = '') {
  const { id, slot, method, undo } = coveMode,
    data = IslandCove.safe(u)
  const [color, prep] = IslandCove.position(slot),
    task = IslandCove.command(id, IslandCove.plans[id])
  const known = !!(data.stamps & (1 << id)),
    words = method === 'cards'
  const group = (field, name, choices, selected) =>
    '<fieldset class="word-shelf"><legend>' +
    name +
    '</legend><div>' +
    choices
      .map(
        ([word, meaning], i) =>
          '<button data-cove="' +
          field +
          '-' +
          i +
          '" aria-pressed="' +
          (selected === i) +
          '" onclick="covePick(\'' +
          field +
          "'," +
          i +
          ')"><b lang="en">' +
          word +
          '</b><small>' +
          meaning +
          '</small></button>',
      )
      .join('') +
    '</div></fieldset>'
  coveBox(
    '用英语布置',
    covePicture(mark) +
      (note
        ? '<div role="status" class="cove-note">' +
          esc(note) +
          coveEcho(mark, data.places[mark]) +
          '</div>'
        : '') +
      '<div class="film-topline"><b>' +
      (known ? '委托已完成 · 自由布置' : '小委托 · ' + task.task) +
      '</b>' +
      btn(words ? '自己写指令' : '改用词卡', 'coveSwitch()', 'link') +
      '</div>' +
      '<div class="cove-props">' +
      IslandCove.things
        .map((item, k) =>
          IslandCove.open(k, u.home)
            ? '<button aria-pressed="' +
              (k === id) +
              '" onclick="covePick(\'item\',' +
              k +
              ')" data-cove="item-' +
              k +
              '">' +
              CoveArt.icon(k) +
              '<small lang="en">' +
              item[0] +
              '</small><span>' +
              item[1] +
              (data.places[k] < 0 ? ' · 收纳中' : '') +
              '</span></button>'
            : '',
        )
        .join('') +
      '</div>' +
      (words
        ? '<div class="spoken-line" lang="en">Put the <mark class="word-0">' +
          IslandCove.things[id][0] +
          '</mark> <mark class="word-1">' +
          IslandCove.where[prep][0] +
          '</mark> the ' +
          IslandCove.colors[color][0] +
          ' table.</div>' +
          group('where', '摆在哪里？', IslandCove.where, prep) +
          group('color', '哪张桌子？', IslandCove.colors, color)
        : '<label class="cove-line">写一条英文指令<textarea id="cove-sentence" rows="2" spellcheck="false" maxlength="110" autocomplete="off" lang="en" placeholder="Put the … under the … table."></textarea></label>' +
          '<small class="ink-caption">只在本机识别摆件、位置和桌子。原文不保存。</small>') +
      '<div id="cove-alert" role="status" hidden></div>' +
      '<div class="film-actions">' +
      (data.places[id] >= 0
        ? btn('收起' + IslandCove.things[id][1], 'coveApply(' + id + ',-1)', 'link')
        : '') +
      btn('放到岛上', 'coveCommit()', 'primary') +
      '</div>' +
      (undo ? btn('撤销上次移动', 'coveUndo()', 'soft') : '') +
      btn('制作英文明信片', 'covePostcard(' + id + ')', 'soft') +
      btn('返回家园', 'garden()', 'link'),
  )
}
function coveSwitch() {
  coveMode.method = coveMode.method === 'cards' ? 'text' : 'cards'
  coveForm()
}
function covePick(field, i) {
  const s = coveMode
  if (field === 'item') {
    if (!IslandCove.open(i, u.home)) return
    s.id = i
    const place = IslandCove.safe(u).places[i]
    if (place >= 0) s.slot = place
  } else if (field === 'where') s.slot = Math.floor(s.slot / 3) * 3 + i
  else s.slot = (s.slot % 3) + i * 3
  const previous = $('#cove-sentence')?.value
  const top = dlg.scrollTop
  coveForm()
  if (previous && $('#cove-sentence')) $('#cove-sentence').value = previous
  dlg.scrollTop = top
  dlg.querySelector('[data-cove="' + field + '-' + i + '"]')?.focus({ preventScroll: true })
}
function coveCommit() {
  if (coveMode.method === 'cards') return coveApply(coveMode.id, coveMode.slot)
  const { id, slot, message } = IslandCove.parse($('#cove-sentence').value, u.home)
  if (message) {
    const msg = $('#cove-alert')
    msg.hidden = false
    msg.textContent = message
    msg.scrollIntoView({ block: 'nearest' })
    return
  }
  coveApply(id, slot)
}
function coveApply(id, slot) {
  const old = IslandCove.safe(u),
    prior = old.places[id],
    other = old.places.indexOf(slot)
  const updated = IslandCove.move(old, u.home, id, slot)
  if (prior === slot && updated.stamps === old.stamps) return notice('已经在这里啦')
  if (slot >= 0 && other >= 0 && other !== id) {
    const label = IslandCove.things[other][1]
    if (
      !confirm(
        '这里已经有' +
          label +
          '。' +
          (prior === -1 ? '要把' + label + '收回收纳箱吗？' : '要让这两件摆件交换位置吗？'),
      )
    )
      return
  }
  coveMode.id = id
  if (slot >= 0) coveMode.slot = slot
  coveMode.undo = old.places.slice()
  u.cove = updated
  save()
  tone()
  if (page === 4) main.innerHTML = coveShop()
  const win = old.stamps !== updated.stamps
  coveForm(
    id,
    (win ? '委托完成！' : '') + (slot < 0 ? '已放回收纳箱。' : IslandCove.command(id, slot).name),
  )
}
function coveUndo() {
  if (!coveMode.undo) return
  const next = { ...IslandCove.safe(u), places: coveMode.undo }
  if (!IslandCove.valid(next, u.home)) return notice('家园已有其他改动，请重新打开。')
  u.cove = next
  coveMode.undo = null
  coveMode.slot = Math.max(0, next.places[coveMode.id])
  save()
  if (page === 4) main.innerHTML = coveShop()
  coveForm(-1, '已撤销移动，完成记录保留。')
}
