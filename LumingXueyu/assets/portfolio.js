function studyPortfolio() {
  const stats = [
    [Object.keys(u.done || {}).length, '已学语法点'],
    [Object.keys(u.days || {}).length, '学习天数'],
    [seals().length, '海岛勋章'],
    [filmProgress().total, '本模式剧本'],
  ]
  box(
    '我的学习档案',
    '<div class="archive-hero">' +
      junyi() +
      '<div><small>' +
      (account ? '个人账号 · ' + esc(account.login) : '当前设备 · 游客') +
      '</small><h3>' +
      esc(u.name) +
      '</h3><p>' +
      (u.adopt ? '已领养俊毅 · 喂食 ' + (u.food || 0) + ' 次' : '和俊毅一起成长') +
      '</p></div></div>' +
      '<div class="archive-metrics">' +
      stats
        .map(([value, label]) => '<div><b>' + value + '</b><small>' + label + '</small></div>')
        .join('') +
      '</div>' +
      (account
        ? syncBadge() +
          info(
            '学习记录、俊毅和勋章属于你的账号。离班后仍能查看已交作业。',
          ) +
          (account.role === 'student'
            ? btn('谁能看我的记录', 'sharingOverview()', 'soft') +
              btn('近 30 天访问记录', 'profileViews()', 'soft') +
              btn('查看我的作业记录', 'submissionHistory()', 'soft')+btn('查看老师反馈','myFeedback()','soft')
            : '')
        : info('当前档案只存在这台设备。清除浏览器数据或卸载应用会清掉未同步的记录。')) +
      btn('我的台词练习', 'inkMenu()', 'soft') +
      btn(account ? '导出个人学习档案' : '导出本机游客档案', 'exportForm()', 'primary') +
      (account?'':btn('迁入或切换游客档案','guestLibrary()','soft guest-import')) +
      btn('查看学习统计', 'go(3)') +
      btn(account ? '返回云端中心' : '登录同步', 'cloud()', 'link'),
  )
}
async function sharingOverview() {
  const { parents, groups, recording, ai, counts } = await call('portfolio')
  const taskNames = { talk: '对话', essay: '作文', explain: '讲题', speech: '语音陪练' }
  box(
    '谁能看我的记录',
    '<p>你可以分别设置每位家长的查看权限。周报包括近七天各类练习的天数，不展示足迹日历、录音和草稿。停止分享会隐藏学习概况和周报，结束与这位家长的合作片场，保留家长绑定和监护设置。</p><h3>家庭</h3>' +
      (parents
        .map(
          (x) =>
            '<div class="sharing-record"><b>' +
            esc(x.login) +
            '</b><small>' +
            (!x.active
              ? '账号停用中'
              : x.shared
                ? '可发合作任务，查看首次选择、课程数量、学习天数、待复习数和周报（含台词练习统计）'
                : '学习概况与周报已隐藏') +
            '</small>' +
            btn(
              x.shared ? '停止分享学习概况' : '恢复分享学习概况',
              'setSummary(' + x.id + ',' + !x.shared + ",'" + x.revision + "')",
              x.shared ? 'link' : 'soft',
            ) +
            '</div>',
        )
        .join('') || info('没有绑定家长。')) +
      (account.minor
        ? info(
            '当前家长许可 · 本机跟读录音' +
              (recording ? '已开启' : '未开启') +
              ' · 在线 AI ' +
              (ai.length ? ai.map((k) => taskNames[k]).join('、') : '未开启') +
              '。实际可用功能还受设备、学校和服务设置影响。',
          )
        : '') +
      '<h3>学校与班级</h3><p>学校管理员、目前的任课教师和平台管理员可查看班级名单和本次在班期间的作业结果。任课教师还能看到作业知识点的掌握状态，其中包含你自己练习的结果。老师能核对你可接收的题数，为已提交的答案选择学习建议。离班后老师不能再查看或发送，你仍能在个人档案里查阅和导出。个人错题本和宠物不会出现在班级列表。</p>' +
      (groups
        .map(
          (x) =>
            '<div class="sharing-record"><b>' +
            esc(x.label) +
            '</b><small>学校账号 ' +
            esc(x.school) +
            ' · ' +
            (x.active ? '教师 ' + esc(x.instructor || '暂未启用') : '学校已停用') +
            '</small>' +
            btn('退出这个班级', 'exitThroughPortfolio(' + x.id + ",'" + x.revision + "')", 'bad') +
            '</div>',
        )
        .join('') || info('没有关联班级。')) +
      info('个人档案里已保留 ' + counts.coursework + ' 份作业记录。') +
      btn('近 30 天访问记录', 'profileViews()', 'soft') +
      btn('管理家庭与学校', 'relations()') +
      btn('返回我的档案', 'studyPortfolio()', 'link'),
  )
}
async function setSummary(parent, shared, revision) {
  if (
    !confirm(
      shared
        ? '允许这位家长查看学习概况、周报并发起新合作？'
        : '停止分享也将结束与这位家长的合作片场。恢复分享后，旧片场仍对家长关闭。已查看的内容无法收回。确定停止？',
    )
  )
    return
  await mutate('shareSummary', { parent, shared, revision }, sharingOverview)
  notice(shared ? '已恢复分享' : '已停止分享')
}
async function exitThroughPortfolio(gid, revision) {
  if (
    !confirm(
      '退出后将移除本班关联，保留个人进度、宠物、勋章和历史作业。确认退出？',
    )
  )
    return
  await mutate(
    'leave',
    { gid, target: account.id, revisions: { [account.id]: revision } },
    sharingOverview,
  )
  notice('已退出班级')
}
async function profileViews(page = 0) {
  const x = await call('profileViews', { page })
  const labels = { summary: '学习概况', week: '学习周报', class: '班级名单、作业与合作片场' }
  box(
    '近 30 天访问记录',
    info(
      '这里记录从 ' +
        x.start +
        ' 起家长和班级管理人员获取学习数据的请求。按北京时间合并同一天、同一账号、同一类请求。刷新页面也会计入次数。',
    ) +
      (x.items
        .map(
          (v) =>
            '<div class="sharing-record"><small>' +
            refundDate(v.seen) +
            ' · 当天 ' +
            v.reads +
            ' 次</small><b>' +
            esc(roles[v.role]) +
            ' · ' +
            esc(v.name || '账号已注销') +
            '</b><span>' +
            labels[v.scope] +
            (v.label ? ' · ' + esc(v.label) : '') +
            '</span></div>',
        )
        .join('') || info('当前没有可显示的访问记录。')) +
      '<div class="row">' +
      (page ? btn('上一页', 'profileViews(' + (page - 1) + ')', 'soft') : '') +
      (x.more ? btn('下一页', 'profileViews(' + (page + 1) + ')', 'soft') : '') +
      '</div>' +
      '<small>只统计功能启用后的成功读取。打开家庭管理页可能会自动获取概况。账号注销后相关访问记录会清除。</small>' +
      btn('谁能看我的记录', 'sharingOverview()', 'soft') +
      btn('返回我的档案', 'studyPortfolio()', 'link'),
  )
}
function exportForm() {
  const cloud = !!account
  const hasPractice = !cloud && guestReady() && !!PracticeArchive.capture(ls,storageKey())
  box(
    cloud ? '导出个人学习档案' : '导出本机游客档案',
    info(
      cloud
        ? '将先同步到当前账号，再导出个人进度、宠物、勋章、作业与合作片场记录。只导出当前账号，不含绑定孩子或同学的档案。'
        : '仅导出当前设备上的游客学习数据。',
    ) +
      '<p>文件格式为 JSON，包含昵称、自建题目和学习记录。不会导出登录密码、恢复码或跟读录音。' +
      (cloud?'个人账号档案只供查看，不能用于恢复账号，不含本机实战记录。':'可在另一台设备上作为独立游客副本导入，不含草稿或设备提醒。')+'</p>' +
      '<form id="portfolio-save">' +
      (cloud
        ? '<label>验证当前密码<input required autocomplete="current-password" name="password" type="password" maxlength="128"></label>'
        : '') +
      (hasPractice ? '<label class="flex"><input type="checkbox" checked name="practice">包含各路线实战进度、收藏和实用目标</label>'+
        '<small>导入到不支持实战记录的旧版时，请取消勾选后再导出。不包含练到一半的题目。</small>' : '') +
      '<label class="flex"><input type="checkbox" required name="safe">我知道文件没有加密，会保存到自己的位置</label>' +
      '<button class="primary">选择保存位置或下载</button></form><div id="archive-export-status" role="status"></div>' +
      btn('返回我的档案', 'studyPortfolio()', 'link'),
  )
  $('#portfolio-save').onsubmit = exportData
}
function portfolioEvent(status) {
  const message = {
    busy: '请等待上一次保存结束。',
    saved: '档案已保存。',
    sent: '已请求浏览器下载，请在下载列表确认。',
    cancelled: '已取消保存。',
    invalid: '文件较大或格式不正确，请使用网页版导出。',
    error: '保存没有完成，请检查存储空间和目标位置。',
  }[status]
  const output = $('#archive-export-status')
  if (!output) return
  output.textContent = message
  const form = $('#portfolio-save')
  form.querySelector('button').disabled = false
  if (status === 'saved' || status === 'sent') form.reset()
}
window.portfolioEvent = portfolioEvent
async function exportData(e) {
  e.preventDefault()
  const form = e.currentTarget,
    button = form.querySelector('button'),
    status = $('#archive-export-status')
  if (button.disabled) return
  button.disabled = true
  const user = account,
    owner = storageKey()
  try {
    let data
    if (user) {
      status.textContent = '正在核对同步状态…'
      await sync()
      if (!form.isConnected || user !== account || !sessionCurrent()) return
      const r = record()
      if (r.pending || !same(r.draft, r.base?.body)) throw Error('请先完成同步。')
      const password = form.elements.password.value
      form.elements.password.value = ''
      data = await call('exportPortfolio', { password })
    } else {
      data = {
        format: 'grammar-island.learning.v1',
        exportedAt: new Date().toISOString(),
        account: null,
        profile: { body: u },
      }
      if (!guestReady()) throw Error('游客档案已变化，请重新打开。')
      if (form.elements.practice?.checked) data.profile.practice = PracticeArchive.capture(ls,owner)
    }
    if (!form.isConnected || owner !== storageKey() || !sessionCurrent()) return
    let json = JSON.stringify(data, null, 2)
    if (!user && new Blob([json]).size>GuestArchive.limit) {
      json = JSON.stringify(data)
      if (new Blob([json]).size>GuestArchive.limit) throw Error('档案超过 8 MiB，请减少自建内容或取消包含实战记录。')
    }
    status.textContent = '请检查保存位置。'
    if (window.IslandPortfolio) {
      IslandPortfolio.save(json)
    } else {
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = brand.file + '-' + today() + '.json'
      try {
        a.click()
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 15000)
      }
      portfolioEvent('sent')
    }
  } catch (error) {
    if (form.isConnected) {
      status.textContent = error.message || '导出失败，请稍后重试。'
      button.disabled = false
    }
  }
}
function passwordForm() {
  box(
    '修改密码',
    info(
      '保存后所有设备会退出登录。原恢复码、邀请码和未处理的绑定申请会失效。重新登录后请生成新的恢复码。学习档案和权益不变。',
    ) +
      '<form id="password-update">' +
      '<label>当前密码<input required name="password" type="password" autocomplete="current-password" maxlength="128"></label>' +
      '<label>新密码，10 至 128 位<input required name="next" type="password" autocomplete="new-password" minlength="10" maxlength="128"></label>' +
      '<label>再次输入新密码<input required name="again" type="password" autocomplete="new-password" minlength="10" maxlength="128"></label>' +
      '<p id="password-status" role="status"></p><button class="primary">保存密码并退出所有设备</button></form>' +
      btn('返回账号安全', 'securityForm()', 'link'),
  )
  $('#password-update').onsubmit = async (e) => {
    e.preventDefault()
    const f = e.currentTarget
    const p = Object.fromEntries(new FormData(f))
    const msg = $('#password-status')
    if (p.next !== p.again) {
      msg.textContent = '两次输入的新密码不一样。'
      return
    }
    if (p.next.trim() !== p.next) {
      msg.textContent = '新密码开头或结尾不能有空格。'
      return
    }
    const b = f.querySelector('button')
    if (b.disabled) return
    b.disabled = true
    try {
      const user = account
      msg.textContent = '正在同步进度…'
      await sync()
      if (!f.isConnected || account !== user || !sessionCurrent()) return
      const r = record()
      if (r.pending || !same(r.draft, r.base?.body)) throw Error('仍有待同步的进度，请稍后重试。')
      msg.textContent = '正在更新…'
      f.reset()
      await call('changePassword', { password: p.password, next: p.next })
      clearSession(false)
    } catch (e) {
      msg.textContent = e.message || '请重新登录后重试。'
      b.disabled = false
    }
  }
}
