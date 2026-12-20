async function panel() {
  const a = await call('panel'),
    r = account.role,
    m = a.metrics
  window.dashboardData = a
  const tabs = [
    ['用户与权限', 'people()', 'admin', 'home'],
    ['学校授权方案', 'schoolList()', 'admin', 'book'],
    ['课程与审核', 'contentPanel()', 'admin ops editor', 'book'],
    ['模型配置', 'modelForm()', 'admin', 'tune'],
    ['匹配与赛季', 'arenaAdmin()', 'admin', 'sword'],
    ['举报处理', 'casesPanel()', 'admin ops', 'flag'],
    ['会员套餐', 'planPanel()', 'admin', 'tune'],
    ['退款审核', 'refundList()', 'admin finance', 'history'],
    ['收支日报', 'dailyFinance()', 'admin finance', 'chart'],
    ['订单明细', 'financePanel()', 'admin finance', 'chart'],
    ['恢复演练', 'opsScreen()', 'admin', 'history'],
    ['审计记录', 'auditLog()', 'admin', 'history'],
  ].filter((x) => x[2].split(' ').includes(r))
  const cards = [
    ['注册用户', m.users, 'home'],
    ['累计对局', m.games, 'sword'],
    ['AI 请求', m.calls, 'star'],
    ['测试净额', '¥' + (m.net / 100).toFixed(2), 'chart'],
  ]
  const events = a.audit
    .slice(0, 6)
    .map(
      (x) =>
        '<div class="row logline"><b>#' +
        x.uid +
        '</b><span class="grow">' +
        esc(
          {
            drillVerified: '完成恢复演练',
            drillFailed: '恢复演练失败',
            restore: '从备份恢复服务',
            requestRefund: '发起退款申请',
            configureRefundPolicy: '修改退款方式',
            approveRefund: '通过退款',
            declineRefund: '不通过退款',
            withdrawRefund: '撤回退款',
            retryRefund: '重试退款',
            refundAttention: '待核对退款',
            configurePlan: '修改会员套餐',
            moderate: '举报结案',
            notice: '发布公告',
            access: '调整权限',
            arenaPolicy: '更新匹配规则',
            arenaSet: '设置未成年账号局数',
            pay: '模拟支付',
            refund: '模拟退款',
            publish: '课程发布状态',
            models: '调整模型',
            bind: '建立关联',
            license: '调整学校授权',
            lesson: '编辑课程',
            leave: '退出班级',
          }[x.op] || x.op,
        ) +
        '</span><small>' +
        new Date(x.at).toLocaleString('zh-CN') +
        '</small></div>',
    )
    .join('')
  const modules = tabs.map(([label, action, , symbol]) => btn(icon(symbol) + label, action)).join('')
  box(
    '管理工作台',
    `<div class="console"><aside><div class="control-brand">${seal}<b>语法岛</b></div><small>${roles[r]}</small>${modules}${btn('返回账号', 'cloud()')}</aside><article><div class="row head"><div><small>运营概览</small><h2>欢迎回来，${esc(account.login)}</h2></div>${btn('刷新数据', 'panel()', 'soft')}</div><div class="metrics-grid">${cards.map(([title, num, sym], i) => '<section><div class="icon c' + i + '">' + icon(sym) + '</div><small>' + title + '</small><b>' + num + '</b></section>').join('')}</div><div class="admin-body"><section><h3 class="head">内容与服务</h3>${[
      ['已发布扩展课', a.lessons.filter((x) => x.live).length],
      ['待审核课程', a.lessons.filter((x) => x.status === 'pending').length],
      ['待处理举报', a.pendingCases ?? '—'],
      ['当前模型路由', a.ai?.rules?.length ?? '—'],
    ]
      .map(([name, n]) => '<div class="row logline">' + name + '<b>' + n + '</b></div>')
      .join(
        '',
      )}</section><section><h3 class="head">${r === 'admin' ? '近期操作' : '工作入口'}</h3>${r === 'admin' ? events || '<small>发布课程或调整权限后，可在这里查看操作记录。</small>' : modules}</section></div>${['admin', 'ops'].includes(r) ? '<section><h3 class="head">学习首页公告</h3>' + form('notice', field('text', '输入要发布的公告'), '发布公告') + '</section>' : ''}</article></div>`,
  )
  dlg.classList.add('admin-main')
}
async function people(page = 0, query = '') {
  const result = await call('directory', { page, query })
  page = result.page
  const navigation =
    (page
      ? btn(
          '上一页',
          'people(' + (page - 1) + ',this.closest(`dialog`).querySelector(`#lookup`).defaultValue)',
          'soft',
        )
      : '') +
    (result.count > (page + 1) * result.size
      ? btn(
          '下一页',
          'people(' + (page + 1) + ',this.closest(`dialog`).querySelector(`#lookup`).defaultValue)',
          'soft',
        )
      : '')

  box(
    '用户与权限',
    '<form onsubmit="event.preventDefault();people(0,this.elements.query.value)"><input id="lookup" name="query" aria-label="账号或编号" maxlength="32" placeholder="账号或编号" value="' +
      esc(query) +
      '"><button class="soft">搜索账号</button></form>' +
      info('共 ' + result.count + ' 个账号 · 第 ' + (page + 1) + ' 页') +
      result.people
        .filter((x) => x.id !== account.id)
        .map(
          (x) =>
            `<div class="stack"><b>#${x.id} ${esc(x.login)} · ${x.active ? '正常' : '停用'}</b><select id="role${x.id}">${Object.keys(
              roles,
            )
              .filter((k) => k !== 'admin' && (!x.minor || k === 'student'))
              .map(
                (k) =>
                  '<option value="' +
                  k +
                  '" ' +
                  (x.role === k ? 'selected' : '') +
                  '>' +
                  roles[k] +
                  '</option>',
              )
              .join(
                '',
              )}</select><div class="row">${btn('保存并启用', 'access(' + x.id + ',true)', 'soft')}${btn('停用', 'access(' + x.id + ',false)', 'bad')}</div>${x.role === 'school' ? btn('配置学校方案', 'schoolEditor(' + x.id + ')', 'soft') : ''}</div>`,
        )
        .join('') +
      navigation +
      btn('返回', 'panel()'),
  )
}
function access(target, active) {
  if (
    confirm(
      '更新权限会退出已有登录。学生转为其他角色时会解除家校及好友关系，家长转岗会解绑孩子。是否继续？',
    )
  )
    mutate('access', { target, active, role: $('#role' + target).value }, panel)
}
function auditLog() {
  box(
    '最近操作',
    dashboardData.audit
      .map((x) => info(new Date(x.at).toLocaleString() + ' · #' + x.uid + ' · ' + x.op + ' ' + x.target))
      .join('') + btn('返回', 'panel()'),
  )
}
async function casesPanel(status = 'open', before) {
  const page = await call('reviewQueue', { status, before })
  box(
    '举报处理',
    btn('待处理', "casesPanel('open')", status === 'open' ? 'primary' : 'soft') +
      btn('已结案', "casesPanel('closed')", status === 'closed' ? 'primary' : 'soft') +
      (page.items
        .map(
          (x) =>
            reportSummary(x) +
            info('#' + x.uid + ' 举报 #' + x.target) +
            (x.gid
              ? info('真人对局 #' + x.gid + ' · 举报人 ' + x.mine + ' 分 · 对手 ' + x.other + ' 分')
              : '') +
            (x.status === 'closed'
              ? x.reviewer
                ? info('审核人 #' + x.reviewer + ' · 内部依据 · ' + x.note)
                : info('历史记录未保存依据')
              : [x.uid, x.target].includes(account.id)
                ? info('请由其他审核人员处理')
                : form(
                    'moderate',
                    hidden('target', x.id) +
                      '<select name="decision" required aria-label="处理结果"><option value="">选择处理结果</option>' +
                      Object.entries(caseLabels)
                        .map(([v, t]) => '<option value="' + v + '">' + t + '</option>')
                        .join('') +
                      '</select>' +
                      field('note', '内部审核依据，仅审核人员可见'),
                    '确认结案',
                  )),
        )
        .join('') || info('暂无记录')) +
      (page.next ? btn('下一页', "casesPanel('" + status + "'," + page.next + ')') : '') +
      btn('返回工作台', 'panel()'),
  )
}
function financePanel() {
  box(
    '测试流水',
    dashboardData.orders
      .map(
        (x) =>
          info(
            '#' +
              x.uid +
              ' · ' +
              x.sku +
              ' · ' +
              x.status +
              ' · ¥' +
              x.cents / 100 +
              ' · ' +
              x.id.slice(-8),
          ) +
          (x.status === 'paid' && x.mode === dashboardData.paymentMode
            ? x.review
              ? btn('查看相关退款申请', "refundList('all',0,'" + x.id + "')", 'soft')
              : btn(
                  x.mode === 'sandbox' ? '沙箱退款' : '模拟退款',
                  "mutate('refund',{oid:'" + x.id + "'},panel)",
                )
            : ''),
      )
      .join('') + btn('返回', 'panel()'),
  )
}
function modelForm() {
  let a = dashboardData.ai
  box(
    '模型路由',
    '<h3>今日平台用量 · ' +
      esc(a.usage.day) +
      '</h3>' +
      info(
        '请求 ' +
          a.usage.attempts +
          ' / ' +
          a.platformLimit +
          ' 次 · 预算 ' +
          a.usage.points +
          ' / ' +
          a.platformBudget +
          ' 分',
      ) +
      info(
        '成功 ' + a.usage.successful + ' · 失败 ' + a.usage.failed + ' · 待确认 ' + a.usage.unconfirmed,
      ) +
      info(
        '北京时间零点重置。平台按每次发出请求计分，包括失败和切换。分值不是实际账单。把请求上限设为 0 可暂停在线教学。',
      ) +
      info(
        '按顺序尝试。provider 对应服务器密钥别名，zone 可填 cn、local、global，task 可填 explain、talk、speech、essay。cost 为单次预算分值。',
      ) +
      form(
        'models',
        hidden('policyVersion', a.policyVersion) +
          '<label>平台每日请求上限<input required type="number" min="0" max="1000000000" name="platformLimit" value="' +
          a.platformLimit +
          '"></label>' +
          '<label>平台每日预算分值<input required type="number" min="0" max="1000000000" name="platformBudget" value="' +
          a.platformBudget +
          '"></label>' +
          '<label>路由 JSON<textarea rows="9" name="rules">' +
          esc(JSON.stringify(a.rules, null, 2)) +
          '</textarea></label><label>每日每人请求数<input name="limit" type="number" value="' +
          a.limit +
          '"></label><label>每日每人预算<input name="budget" type="number" value="' +
          a.budget +
          '"></label><label class="flex"><input type="checkbox" name="global" ' +
          (a.global ? 'checked' : '') +
          '>允许成人主动选择海外模型</label>',
        '保存并审计',
      ) +
      btn('返回', 'panel()'),
  )
}
function contentPanel() {
  const editor = account.role !== 'ops',
    review = account.role !== 'editor'
  box(
    '课程与审核',
    (editor ? btn('新增课程', 'lessonForm()', 'soft') : '') +
      dashboardData.lessons
        .map((x, i) => {
          const status = {
            legacy: '旧稿需重新提交',
            pending: '待审核',
            approved: '已通过',
            rejected: '已退回',
          }[x.status]
          const before = x.current ? JSON.parse(x.current) : []
          const labels = [
            '课程名',
            '英文名',
            '讲解',
            '例句',
            '题目',
            '答案',
            '干扰项一',
            '干扰项二',
            '解析',
          ]
          const diff = JSON.parse(x.body)
            .map(
              (v, j) =>
                '<p><b>' +
                labels[j] +
                '</b> ' +
                (x.current && v !== before[j] ? '<del>' + esc(before[j]) + '</del> → ' : '') +
                esc(v) +
                '</p>',
            )
            .join('')
          const canReview = review && x.author !== account.id
          return (
            '<section class="stack">' +
            info(
              x.title +
                ' · 版本 ' +
                x.revision +
                ' · ' +
                status +
                ' · ' +
                (x.live ? '线上可见' : '未上线'),
            ) +
            (x.reason ? info('退回原因 · ' + x.reason) : '') +
            '<details><summary>查看题目和修改</summary>' +
            info((x.current && x.currentLevel !== x.level ? x.currentLevel + ' → ' : '') + x.level) +
            diff +
            '</details>' +
            (editor
              ? btn('编辑', 'lessonForm(' + i + ')') +
                x.versions
                  .filter((v) => v.revision !== x.revision)
                  .map((v) =>
                    btn(
                      '恢复为待审稿 · ' + v.revision + ' ' + esc(v.title),
                      'reviewLesson(' + i + ',3,' + v.revision + ')',
                    ),
                  )
                  .join('')
              : '') +
            (canReview && x.status === 'pending'
              ? btn('审核通过并发布', 'reviewLesson(' + i + ',1)', 'soft') +
                '<input id="reason' +
                i +
                '" maxlength="400" placeholder="退回原因">' +
                btn('退回修改', 'reviewLesson(' + i + ',2)')
              : '') +
            (canReview && x.status === 'approved' && !x.live
              ? btn('重新上架', 'reviewLesson(' + i + ',1)')
              : '') +
            (review && x.live ? btn('下架线上版本', 'reviewLesson(' + i + ',0)', 'bad') : '') +
            '</section>'
          )
        })
        .join('') +
      btn('返回', 'panel()'),
  )
}
async function reviewLesson(i, action, source) {
  const x = dashboardData.lessons[i]
  const reason = $('#reason' + i)?.value.trim()
  if (action === 2 && !reason) return notice('请填写退回原因')
  if (
    !confirm(
      [
        '确认下架线上课程？',
        '确认已核对题目、选项和解析并发布？',
        '确认退回修改？',
        '确认将旧版本重新提交审核？',
      ][action],
    )
  )
    return
  await call(['publish', 'publish', 'rejectLesson', 'restoreLesson'][action], {
    target: x.id,
    revision: x.revision,
    live: action === 1,
    source,
    reason,
  })
  window.dashboardData = await call('panel')
  contentPanel()
}
function lessonForm(i) {
  let x = dashboardData.lessons[i],
    v = x ? JSON.parse(x.body) : []
  box(
    '课程编辑',
    form(
      'lesson',
      hidden('target', x?.id || 0) +
        hidden('revision', x?.revision || 0) +
        '<select name="level">' +
        options(levels, x?.level) +
        '</select>' +
        [
          '课程名',
          '英文名',
          '讲解',
          '例句',
          '填空题（使用 ___）',
          '答案',
          '干扰项一',
          '干扰项二',
          '解析',
        ]
          .map(
            (s, i) =>
              '<label>' + s + '<input required name="v' + i + '" value="' + esc(v[i]) + '"></label>',
          )
          .join(''),
      '提交审核',
    ),
  )
}
const tutorNames = {
  explain: '梦颖 · 智能讲题',
  talk: '丹妮 · 情景会话',
  speech: '丹妮 · 语音陪练',
  essay: '章意 · 作文批改',
}
function tutorMenu() {
  box(
    'AI 学伴',
    Object.entries(tutorNames)
      .map(([k, v]) => btn(v, "tutorForm('" + k + "')", 'soft'))
      .join('') +
      info('模型由管理员配置。请勿提交个人信息。离线时可继续使用本地语法库。') +
      btn('丹妮 · 本机跟读', 'shadowLesson(0)', 'soft') +
      btn('离线英文自查', 'workshop()', 'soft') +
      btn('离线语法库', 'go(1)'),
  )
}
async function tutorForm(k) {
  if (!account) return cloud()
  if (account.minor && !(await call('aiPermissions')).tasks.includes(k))
    return box(
      '需要家长开启',
      info('请在家庭与学校里绑定家长，由所有绑定家长开启这项功能。你仍可以离线练习。') +
        btn('家庭与学校', 'relations()', 'soft') +
        btn('离线英文自查', 'workshop()'),
    )
  box(
    tutorNames[k],
    guide(k === 'essay' ? 2 : k === 'explain' ? 0 : 1) +
      (k === 'speech' ? btn('录入语音', 'voice()', 'soft') : '') +
      form(
        'ai',
        hidden('task', k) +
          '<textarea required id="prompt" rows="5" maxlength="3000" name="text" placeholder="请输入题目、英文句子或作文"></textarea>' +
          (!account.minor
            ? '<label class="flex"><input type="checkbox" name="allowGlobal">本次允许已启用的海外模型</label>'
            : '') +
          '<small>仅发送本次输入。语音由设备识别，识别后可修改再发送。</small>',
        '发送给老师',
      ) +
      '<div id="response" style="white-space:pre-wrap"></div>' +
      btn('返回', 'tutorMenu()'),
  )
}
async function voice() {
  if (!account || (account.minor && !(await call('aiPermissions')).tasks.includes('speech')))
    return notice('请先由家长开启语音陪练')
  if (window.IslandVoice) return IslandVoice.record()
  let R = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!R) return notice('当前设备没有语音识别服务，可使用文字输入')
  let r = new R()
  r.lang = 'en-US'
  r.onresult = (e) => transcript(e.results[0][0].transcript)
  r.onerror = () => notice('语音识别未成功，请检查权限')
  r.start()
}
function transcript(t) {
  if ($('#prompt')) $('#prompt').value = t
}
async function askTutor(p) {
  let el = $('#response')
  el.textContent = '正在请教老师…'
  try {
    let x = await call('ai', { ...p, key: keygen(), allowGlobal: !!p.allowGlobal })
    el.textContent = x.text
    if (p.task === 'speech' && el.isConnected) {
      if (window.IslandVoice) IslandVoice.speak(x.text)
      else if (window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance(x.text))
    }
  } catch (e) {
    el.textContent = e.message
  }
}
function hub() {
  return (
    '<div class="hub">' +
    btn(icon('book') + 'AI 学伴', 'tutorMenu()') +
    btn(icon('home') + '俊毅家园', 'garden()') +
    btn(icon('chart') + (account ? '我的云端' : '登录同步'), 'cloud()') +
    '</div>' +
    syncBadge() +
    (cache.notice ? info(cache.notice) : '')
  )
}
const buildings = ['木屋', '果树', '灯塔', '风车']
function construct(i) {
  if(!Number.isInteger(i)||i<0||i>3)return
  if ((u.seals?.length || 0) <= i) return notice('先通关对应岛屿')
  u.home ??= []
  if (u.home.includes(i)) return notice('已建成')
  if (u.coins < 20) return notice('积分不足')
  u.coins -= 20
  u.home.push(i)
  save()
  tone()
  garden()
  coveBuild(i)
}
function stories() {
  const lines = [
    '潮水带走了森林湾的路标。俊毅从沙滩挖出一页旧日记，梦颖老师请你找出昨天发生的事，沿着线索找到木屋。',
    '木屋里藏着一封来自珊瑚港的信。丹妮老师约大家明天在码头见面，听清时间就能赶上种树的小船。',
    '海雾遮住了月光岛。章意老师发现航海日志写错了岛的大小，请你用比较级改正记录，找到灯塔。',
    '风暴快到了。成斌老师在山顶等你的天气消息。用条件句说明何时能出航，带俊毅回家。',
  ]
  box(
    '俊毅的航海日记',
    btn('海岛电台 · 改写故事', 'signalMenu()', 'primary') +
      lines
        .map((x, i) =>
          i <= stage()
            ? guide(i) +
              info(x) +
              btn((i < seals().length ? '重温' : '前往') + islands[i], 'chapter(' + i + ')', 'soft')
            : info('第 ' + (i + 1) + ' 章 · 尚未抵达'),
        )
        .join('') +
      (seals().length === 4
        ? info('四枚勋章拼成了新的航海图。俊毅把它挂在木屋门口，等着下一次出发。')
        : ''),
  )
}
async function guardianAI(id) {
  const child = (await call('relations')).children.find((x) => x.id === id)
  if (!child?.minor) return relations()
  box(
    '管理 AI 权限',
    info(child.name + ' · 所有绑定家长都同意后才可使用。家庭绑定变化会重置授权。') +
      info(
        '输入会交给已配置的本地或境内模型。语音由设备语音服务识别。关闭后停止新请求，已发出的内容无法收回。',
      ) +
      Object.entries(tutorNames)
        .map(
          ([task, label]) =>
            '<label class="flex"><input class="grantAI" type="checkbox" value="' +
            task +
            '" ' +
            (child.permissions.includes(task) ? 'checked' : '') +
            '>' +
            label +
            '</label>',
        )
        .join('') +
      btn('保存权限', 'saveGuardianAI(' + id + ')', 'primary') +
      btn('返回家庭与学校', 'relations()'),
  )
}
async function saveGuardianAI(target) {
  const tasks = Array.from(dlg.querySelectorAll('.grantAI:checked'), (x) => x.value)
  await call('familyAI', { target, tasks })
  await relations()
  notice('已更新 AI 权限')
}
