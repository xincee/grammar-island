// Match permissions and in-game help have their own scope. Offline practice is always available.
const hourLabel = (n) => String(n).padStart(2, '0') + ':00'
const arenaWindow = (r) => hourLabel(r.fromHour) + '–' + hourLabel(r.toHour) + '（北京时间）'
function capLabel(r) {
  if (!r.minor) return '成人组'
  return r.cap
    ? '未成年组 · 每天 ' + r.cap + ' 局' + (r.used == null ? '' : ' · 今天已开 ' + r.used + ' 局')
    : '未成年组 · 暂未开放'
}
function arenaIdentity(r) {
  return (
    '<div class="arena-pass"><div class="arena-icon">' +
    HarborArt.svg(250, 175, HarborArt.shore(r.minor ? 0 : 2, 125, 150, 0.82), 'arena-art') +
    '</div><div><small>' +
    r.season +
    ' · ' +
    (r.minor ? '未成年组' : '成人组') +
    '</small><b>' +
    esc(r.tag) +
    '</b><small>这是你本月的赛季化名</small></div></div>' +
    (r.minor ? info(capLabel(r) + '。开放时段 ' + arenaWindow(r)) : '') +
    (r.allowed ? '' : info(r.reason + '。仍可参加离线模拟赛。'))
  )
}
function arenaLimits(r) {
  return (
    '<p class="safe-caption">同一对手每天前 ' +
    r.pairCap +
    ' 场真人赛有资格计入赛季。达到上限后的对局、虚拟对手和模拟赛都不计榜。按北京时间每月重新排名。</p>'
  )
}
async function seasonInfo() {
  if (!account) return cloud()
  const r = await call('arenaMine')
  box(
    '本月赛季与匹配规则',
    arenaIdentity(r) +
      arenaLimits(r) +
      info('先找同级对手，等待 4 秒后扩大到相邻级别，8 秒后匹配虚拟对手。成年和未成年账号分组。') +
      (r.minor
        ? info(
            '线上局数从开局时计算，含虚拟对手和中途结束的对局。未开始的排队不计。所有绑定家长都同意后才开放，取家长和平台设置中较低的上限。家庭绑定变更会重置。',
          )
        : '') +
      (r.allowed ? btn('开始匹配', 'onlineGame()', 'primary') : '') +
      btn('离线模拟赛', 'match()', 'soft') +
      btn('家庭与学校', 'relations()', 'link'),
  )
}
function arenaRestricted(r) {
  if (r.id) ls[storageKey() + '|game'] = r.id
  const message = r.denied
    ? r.reason + '。' + (r.minor ? ' ' + capLabel(r) + '，开放时段 ' + arenaWindow(r) : '')
    : r.cancelled
      ? '对局权限发生变化，这一局已经结束，不计入赛季。'
      : '这局已经结束，重新匹配即可。'
  box(
    r.denied ? '暂时不能匹配' : '本局已结束',
    info(message) +
      btn('离线模拟赛', 'match()', 'primary') +
      btn('查看匹配规则', 'seasonInfo()', 'soft') +
      (!r.denied ? btn('重新匹配', 'onlineGame()', 'link') : '') +
      btn('返回挑战赛', 'go(2)', 'link'),
  )
}
async function arenaGuard(target) {
  const r = await call('arenaGuard', { target })
  box(
    '线上匹配保护',
    '<div class="safe-slab"><small>孩子账号 · ' +
      esc(r.name) +
      '</small><b>' +
      capLabel(r) +
      '</b><p>' +
      esc(r.reason || '当前可以线上匹配') +
      '</p></div>' +
      '<label class="safe-field">我允许的每日线上局数<select id="guard-count">' +
      Array.from(
        { length: 21 },
        (_, n) =>
          '<option value="' +
          n +
          '" ' +
          (n === r.daily ? 'selected' : '') +
          '>' +
          (n === 0 ? '关闭线上匹配' : n + ' 局') +
          '</option>',
      ).join('') +
      '</select></label>' +
      info(
        '平台每天最多 ' +
          r.maximum +
          ' 局。开放时段 ' +
          arenaWindow(r) +
          '。需要全部绑定家长允许，按最低局数执行。',
      ) +
      '<p class="safe-caption">匹配成功即占用一局，包括虚拟对手和中途结束。关闭后，排队和仍在进行的对局将结束。绑定关系变化时重新征求所有家长同意。</p>' +
      '<p class="safe-caption">未成年人仅匹配同组，榜单用赛季化名。没有好友申请或私聊。录音、AI 与学习概况分享单独管理。</p>' +
      btn('保存每日局数', 'saveArenaGuard(' + target + ",'" + r.revision + "',this)", 'primary') +
      btn('返回家庭与学校', 'relations()', 'link'),
  )
}
async function saveArenaGuard(target, revision, button) {
  const daily = Number($('#guard-count').value)
  button.disabled = true
  try {
    await call('arenaSet', { target, daily, revision })
    if (button.isConnected) await arenaGuard(target)
    notice(daily ? '已保存你的每日局数设置' : '已关闭线上匹配')
  } finally {
    button.disabled = false
  }
}
async function arenaAdmin() {
  const r = await call('arenaPolicy')
  const n = (key, label, min, max) =>
    '<label class="safe-field">' +
    label +
    '<input name="' +
    key +
    '" type="number" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    r[key] +
    '" required></label>'
  box(
    '匹配与赛季规则',
    '<form id="arena-settings"><label class="flex"><input type="checkbox" name="enabled" ' +
      (r.enabled ? 'checked' : '') +
      '>允许线上匹配</label>' +
      n('minorLimit', '未成年人每日局数上限（0 关闭）', 0, 20) +
      '<div class="arena-hours">' +
      n('fromHour', '开放整点', 0, 23) +
      n('toHour', '结束整点', 1, 24) +
      '</div>' +
      '<small>北京时间，含开始、不含结束。0 到 24 为全天。只影响未成年账号。</small>' +
      n('pairCap', '同一对手每日最多计榜场次', 1, 20) +
      '<p class="safe-caption">关闭线上匹配会中止所有进行中的线上对局，不改变离线练习。修改计榜场次只影响新对局。家长仍需单独授权。</p>' +
      '<button class="primary">保存匹配规则</button></form>' +
      btn('返回工作台', 'panel()', 'link'),
  )
  $('#arena-settings').onsubmit = async (e) => {
    e.preventDefault()
    const f = e.target,
      fields = Object.fromEntries(new FormData(f))
    if (!fields.enabled && !confirm('将立即中止所有正在进行的线上对局，确定关闭？')) return
    const data = { enabled: !!fields.enabled, revision: r.revision }
    for (const k of ['minorLimit', 'fromHour', 'toHour', 'pairCap']) data[k] = Number(fields[k])
    if (data.toHour <= data.fromHour) return notice('结束整点应晚于开放整点')
    await call('arenaSave', data)
    if (f.isConnected) await panel()
    notice('匹配规则已更新')
  }
}
function arenaOutcome(r) {
  return (
    '<span class="season-result">' +
    (r.reason === 'repeat'
      ? '同一对手已达今日计榜上限 · 本局为练习'
      : !r.human
        ? '虚拟对手 · 练习局'
        : r.mine === r.other
          ? '平局 · 双方不增加胜场'
          : '本局计入赛季') +
    '</span>'
  )
}
function postgame(topic, choice = 0) {
  const lesson = get(topic),
    variant = variants[topic] || extraVariants[topic - 100]
  if (!lesson || !variant) return go(2)
  const v = [...lesson.v.slice(0, 4), ...variant]
  const group = { 0: 0, 100: 0, 117: 1, 1: 2, 2: 2, 3: 2, 10: 3 }[topic]
  box(
    choice ? '赛后讲解' : '换个情境试试',
    info(lesson.v[0] + ' · 赛后加练不计分') +
      '<h3>' +
      esc(v[4]) +
      '</h3>' +
      (choice
        ? '<div class="film-review ' +
          (choice === 5 ? 'complete' : 'different') +
          '"><b>' +
          (choice === 5 ? '答对了！' : '看看这句怎么说') +
          '</b><p>' +
          esc(v[4].replace('___', v[5])) +
          '</p><p>' +
          esc(v[8]) +
          '</p></div>' +
          choiceHelp(v, choice) +
          (group != null ? btn('去岛上自己写一幕', 'inkStart(' + group + ')', 'soft') : '') +
          btn('看看知识点', 'learn(' + topic + ')', 'soft')
        : [5, 6, 7]
            .sort(() => Math.random() - 0.5)
            .map((i) => btn(esc(v[i]), 'postgame(' + topic + ',' + i + ')', 'option'))
            .join('')) +
      btn('返回挑战赛', 'go(2)', 'link'),
  )
}
async function seasonHistory() {
  const { items, current } = await call('arenaHistory')
  const section = (x) =>
    '<section class="season-ledger"><div class="film-topline"><b>' +
    esc(x.season) +
    '</b><span>' +
    (x.season === current ? '本月进行中' : '已结束') +
    '</span></div>' +
    '<div class="season-head"><b>' +
    x.wins +
    ' 胜</b><span>' +
    x.ties +
    ' 平 · ' +
    x.losses +
    ' 负</span></div>' +
    '<div class="season-track" role="img" aria-label="计榜真人赛 ' +
    x.rated +
    ' 场，其中 ' +
    x.wins +
    ' 胜、' +
    x.ties +
    ' 平、' +
    x.losses +
    ' 负">' +
    [x.wins, x.ties, x.losses]
      .map((n) => '<i style="width:' + (100 * n) / Math.max(1, x.rated) + '%"></i>')
      .join('') +
    '</div>' +
    '<p>计榜真人赛 ' +
    x.rated +
    ' 场 · 重复对手练习 ' +
    x.rematches +
    ' 场 · 虚拟对手 ' +
    x.virtual +
    ' 场</p>' +
    '<small>线上合计 ' +
    x.total +
    ' 场，答对 ' +
    x.correct +
    ' 场。</small></section>'
  box(
    '我的赛季记录',
    info('只有你能看这份记录。列出最近 6 个有完赛记录的月份。提前中止和离线模拟赛不计。') +
      (items.map(section).join('') || info('完成一局线上比赛后，这里会留下本月的记录。')) +
      btn('返回好友与赛季', 'social()', 'soft'),
  )
}
