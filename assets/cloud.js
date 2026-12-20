function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b)
}
function merge(base, local, remote) {
  let out = structuredClone(remote)
  for (let k of Object.keys(local)) {
    if (same(local[k], base[k])) continue
    if (k === 'takes') {
      out.takes = IslandInk.combine(remote.takes, local.takes)
    } else if (k === 'films') {
      out.films = IslandStudio.combine(remote.films, local.films)
    } else if (k === 'letters') {
      out.letters ??= {}
      for (const [island, card] of Object.entries(local.letters)) {
        out.letters[island] = IslandMail.combine(card, remote.letters?.[island])
      }
    } else if (k === 'radio') {
      out.radio ??= {}
      for (const [island, n] of Object.entries(local.radio))
        out.radio[island] = Math.max(n, out.radio[island] || 0)
    } else if (k === 'intro') {
      out.intro ??= {}
      for (const [step, current] of Object.entries(local.intro)) {
        const prior = base.intro?.[step],
          cloud = remote.intro?.[step]
        const newLocalMiss = current.miss && current.miss !== prior?.miss
        const newRemoteMiss = cloud?.miss && cloud.miss !== prior?.miss
        out.intro[step] = {
          passed: !!(cloud?.passed || current.passed),
          miss:
            newRemoteMiss || newLocalMiss
              ? newRemoteMiss
                ? cloud.miss
                : current.miss
              : cloud?.miss && current.miss
                ? current.miss
                : '',
        }
      }
    } else if (k === 'history') {
      const all = { ...remote.history, ...local.history }
      out.history = Object.fromEntries(
        Object.entries(all)
          .sort((a, b) => a[1].day.localeCompare(b[1].day) || (a[1].at || 0) - (b[1].at || 0))
          .slice(-600),
      )
    } else if (['done', 'days', 'errors', 'marks', 'review', 'exams'].includes(k)) {
      out[k] ??= {}
      for (let name of new Set([...Object.keys(local[k]), ...Object.keys(base[k] || {})])) {
        if (same(local[k][name], base[k]?.[name])) continue
        if (local[k][name] === undefined) delete out[k][name]
        else if (k !== 'done' || !out[k][name] || out[k][name] < local[k][name])
          out[k][name] = local[k][name]
      }
    } else if (['home', 'seals', 'items'].includes(k))
      out[k] = [...new Set([...(out[k] || []), ...local[k]])].sort()
    else if (['attempts', 'right', 'food', 'wins', 'listened', 'coins'].includes(k))
      out[k] = Math.max(k === 'coins' ? -Infinity : 0, (out[k] || 0) + local[k] - (base[k] || 0))
    else if (k === 'custom') {
      let a = new Map(out.custom.map((x) => [x.id, x]))
      for (let item of local.custom)
        if (
          !same(
            item,
            base.custom?.find((x) => x.id === item.id),
          )
        )
          a.set(item.id, item)
      for (let old of base.custom || []) if (!local.custom.some((x) => old.id === x.id)) a.delete(old.id)
      out.custom = [...a.values()]
    } else out[k] = local[k]
  }
  // A correction on one device cannot resolve a new miss it never saw.
  for (const [side, other] of [
    [local, remote],
    [remote, local],
  ]) {
    for (const [key, event] of Object.entries(side.history || {})) {
      const topic = event.topic
      if (
        event.correct ||
        base.history?.[key] ||
        other.history?.[key] ||
        !side.errors?.[topic] ||
        other.errors?.[topic]
      )
        continue
      out.errors ??= {}
      out.errors[topic] = side.errors[topic]
      if (side.review?.[topic]) (out.review ??= {})[topic] = side.review[topic]
      if (side.marks?.[topic] != null) (out.marks ??= {})[topic] = side.marks[topic]
    }
  }
  for (let [k, date] of Object.entries(local.done))
    if (date !== base.done?.[k] && date === remote.done[k]) out.coins -= 10
  for (let k of local.seals || [])
    if (!base.seals?.includes(k) && remote.seals?.includes(k)) out.coins -= 30
  // Both devices already subtracted their purchases. Restore the local debit,
  // then replay only affordable purchases missing from the remote snapshot.
  const purchases = []
  if (local.adopt && !base.adopt) purchases.push(['adopt', true, 50])
  for (const id of local.items || [])
    if (!base.items?.includes(id)) purchases.push(['items', id, id === 1 ? 30 : 60])
  for (const id of local.home || []) if (!base.home?.includes(id)) purchases.push(['home', id, 20])
  const feeds = Math.max(0, (local.food || 0) - (base.food || 0))
  out.coins += feeds * 10 + purchases.reduce((n, p) => n + p[2], 0)
  let rejected = false
  for (const [field, id, price] of purchases) {
    if (field === 'adopt' ? remote.adopt : remote[field]?.includes(id)) continue
    if (out.coins >= price && (field !== 'items' || out.adopt)) out.coins -= price
    else {
      rejected = true
      if (field === 'adopt') out.adopt = false
      else out[field] = out[field].filter((i) => i !== id)
    }
  }
  if (local.cove || remote.cove) {
    out.cove = IslandCove.combine(base.cove, local.cove, remote.cove, out.home)
  }
  if (out.dress && !out.items?.includes(out.dress)) out.dress = remote.dress || 0
  const accepted = out.adopt ? Math.max(0, Math.min(feeds, Math.floor(out.coins / 10))) : 0
  out.coins = Math.max(0, out.coins - accepted * 10)
  if (feeds) out.food = (remote.food || 0) + accepted
  if (rejected || feeds > accepted) notice('其他设备已使用积分，余额不足的购买已取消')
  return out
}
const field = (name, placeholder, type = 'text') =>
  `<input name="${name}" placeholder="${placeholder}" aria-label="${placeholder}" type="${type}" required>`
const form = (action, fields, label) =>
  `<form onsubmit="event.preventDefault();sendForm('${action}',this)">${fields}<button class="primary">${label}</button></form>`
const info = (t) => '<div class="hint">' + esc(t) + '</div>'
function cloud() {
  if (!account)
    return box(
      '云端中心',
      info('使用独立账号保存进度。设备上的游客记录会单独保留。') +
        (file
          ? form('server', field('url', 'https://你的服务器', 'url'), '设置服务地址') +
            esc(ls.server || '当前仅离线使用')
          : '') +
        form('login', field('login', '账号') + field('password', '密码', 'password'), '登录') +
        btn('注册新账号', 'signup()', 'soft') +
        btn('使用恢复码重设密码', 'recoverForm()') +
        btn('隐私说明', 'privacy()'),
    )
  box(
    '云端中心 · ' + account.login,
    info('账号 #' + account.id + ' · ' + roles[account.role]) +
      syncBadge() +
      btn('同步学习记录', 'sync(true).catch(()=>{})', 'primary') +
      crewLink() +
      btn('家庭与学校', 'relations()', 'soft') +
      btn('会员与订单', 'orders()', 'soft') +
      btn('好友与赛季', 'social()', 'soft') +
      (['admin', 'ops', 'finance', 'editor'].includes(account.role)
        ? btn('进入管理后台', 'panel()', 'soft')
        : '') +
      btn('我的学习档案', 'studyPortfolio()', 'soft') +
      btn('隐私说明', 'privacy()') +
      btn('账号安全', 'securityForm()') +
      btn('退出账号', 'signout()', 'bad') +
      btn('仅退出本机并保留进度', 'lockOffline()', 'link'),
  )
}
const roles = {
  student: '学生',
  parent: '家长',
  school: '学校管理员',
  teacher: '教师',
  ops: '运营',
  finance: '财务',
  editor: '课程编辑',
  admin: '系统管理员',
}
function privacy() {
  box(
    '数据与隐私',
    info(
      '游客记录保存在当前设备。登录后，学习档案与账号同步到所选服务。授权家长可看学习概况，任课教师可看班级作业。离校解除学校访问权限。',
    ) +
      info(
        'AI 请求会把本次输入交给获准的模型服务，请勿输入姓名、学校或联系方式。语音识别由设备的语音服务处理。服务端记录模型用量，不保存对话正文。',
      ) +
      info(
        '本机跟读仅在点按后申请麦克风，录音最多 12 秒。录音用于本机回放与时长对照，离开练习或切到后台即清除，不发送给语法岛服务或模型。未成年人每次开始前联网核对所有已绑定家长的单独许可。',
      ) +
      info(
        '在“我的学习档案”可以查看谁能读取学习概况、调整家长分享、退出班级或导出当前档案。合作片场保存选项与完成记录，发起家长可看孩子的首次选择和回信，任课教师可看本次全班的汇总。家长周报包含七天内的台词练习完成数，不含台词或具体选词。家庭与学校的学习数据读取记录按天汇总，保留近 30 天。',
      ) +
      info(
        '匹配时按账号登记的成人、未成年组分开排队和排名，显示本月赛季化名。未成年人需所有已绑定家长同意才能线上匹配。家庭变化后权限重置。举报时请勿填写真实姓名或联系方式。',
      ) +
      info('测试环境请使用虚构信息。退出登录后会保留本机游客进度。') +
      btn('返回云端中心', 'cloud()'),
  )
}
function signup() {
  box(
    '注册学习账号',
    form(
      'register',
      field('login', '字母、数字或下划线，3–32 位') +
        field('password', '密码至少 10 位', 'password') +
        '<select name="role"><option value="student">学生</option><option value="parent">成年家长</option></select><label class="flex"><input type="checkbox" name="adult">已满 18 周岁</label><label class="flex"><input required type="checkbox" name="accept">我已阅读隐私说明，未成年人由监护人陪同注册</label>',
      '注册',
    ) + btn('隐私说明', 'privacy()'),
  )
}
async function sendForm(action, f) {
  const p = Object.fromEntries(new FormData(f))
  if (action === 'recoveryCode') {
    const result = await call(action, p)
    return box(
      '一次性恢复码',
      info('请保存在安全位置。生成新码会立即作废旧码。') +
        '<code style="overflow-wrap:anywhere;user-select:all">' +
        result.code +
        '</code>' +
        btn('完成', 'cloud()'),
    )
  }
  if (action === 'recover') {
    await call(action, p)
    cloud()
    return notice('密码已重设，请重新登录')
  }
  if (action === 'erase') {
    if (!confirm('将清除该账号的云端学习档案和家庭、班级关联，无法撤销。确定继续？')) return
    await call(action, p)
    clearSession()
    return
  }
  if (action === 'server') {
    const url = new URL(p.url)
    if (url.protocol !== 'https:' || url.username || url.password) throw Error('需要 HTTPS 地址')
    if (account || authenticating) throw Error('请先退出当前账号')
    if (url.pathname !== '/' || url.search || url.hash) throw Error('请输入服务根地址，无需路径或参数')
    ls.server = url.origin
    cloud()
    return
  }
  if (['login', 'register'].includes(action)) {
    p.client = window.IslandVoice ? 'Android' : '网页'
    if (p.role === 'parent' && !p.adult) return notice('家长需年满 18 岁')
    return authenticate(action, p)
  }
  if (action === 'ai') return askTutor(p)
  for (let k of [
    'gid',
    'wid',
    'attempt',
    'target',
    'revision',
    'topic',
    'budget',
    'limit',
    'platformLimit',
    'platformBudget',
    'policyVersion',
  ])
    if (k in p) p[k] = Number(p[k])
  if (action === 'reassign') {
    p.previous = Number(p.previous)
    if (!confirm('确认将本班学生名单及作业权限交给 ' + p.login + '？原教师的访问权限将立即失效。'))
      return
    await call(action, p)
    return roster(p.gid)
  }
  if (action === 'models') {
    p.rules = JSON.parse(p.rules)
    p.global = !!p.global
  }
  if (action === 'lesson') p.v = Array.from({ length: 9 }, (_, i) => p['v' + i])
  let x = await call(action, p)
  if (action === 'bind' && x.pending)
    return box(
      '等待学生确认',
      info('请学生在「家庭与学校」刷新申请，核对后于 10 分钟内确认。确认前无法访问学生信息。') +
        btn('刷新关联', 'relations()', 'primary'),
    )
  if (action === 'models') return panel()
  if (action === 'moderate') return casesPanel('closed')
  if (action === 'submit' || action === 'correctWork')
    return box(
      x.correct ? (action === 'submit' ? '作业答对了' : '订正成功') : '再看一下规则',
      explainChoice(x.question, x.answer, x.selected) +
        info('正确答案 · ' + x.answer) +
        fullReason(x.why, explainChoice(x.question, x.answer, x.selected)) +
        (x.canRetry ? btn('换一道题订正', 'retryWork(' + p.wid + ')', 'primary') : '') +
        btn('查看作业记录', 'submissionHistory()', 'soft') +
        btn('返回', 'relations()'),
    )
  if (['notice', 'lesson', 'report'].includes(action)) {
    closeBox()
    notice('已提交')
    return
  }
  relations()
}
async function signout() {
  if (!account || !confirm('将同步当前记录并退出账号，是否继续？')) return
  if (!navigator.onLine) return notice('当前离线，可选择仅退出本机并保留进度')
  try {
    await sync()
    const r = record()
    if (r.pending || !same(r.draft, r.base?.body)) return notice('仍有未同步进度，请稍后重试')
    await call('logout')
    clearSession(false)
  } catch {
    notice('未能完成退出，可选择仅退出本机并保留进度')
  }
}
function clearSession(erased = true) {
  if (!account || !sessionCurrent()) return
  const r = record()
  if (erased || (!r.pending && same(r.draft, r.base?.body))) {
    delete ls[storageKey()]
    delete ls[courseKey()]
    delete ls[storageKey() + '|game']
  }
  forgetIdentity()
  location.reload()
}
async function mutate(op, p, refresh) {
  await call(op, p)
  await refresh()
}
async function code(kind) {
  let r = await call('code', { kind })
  box(
    '一次性邀请码',
    info(
      '仅交给你信任的' + { family: '家长', class: '老师', friend: '好友' }[kind] + '，10 分钟内有效。',
    ) +
      '<blockquote style="user-select:text">' +
      r.code +
      '</blockquote>' +
      (kind === 'friend'
        ? btn('返回', 'social()')
        : info('对方使用后，请核对申请人身份再决定是否同意。') +
          btn('查看绑定申请', 'relations()', 'primary')),
  )
}
const hidden = (k, v) => `<input type="hidden" name="${k}" value="${v}">`
async function relations() {
  let r = await call('relations'),
    w = await call('work'),
    role = account.role
  box(
    '家庭与学校',
    info(roles[role] + ' · 账号编号 ' + account.id) +
      crewLink() +
      (role === 'school' ? btn('学校会员名额', 'schoolEditor(' + account.id + ')', 'soft') : '') +
      (role === 'student'
        ? btn('刷新绑定申请', 'relations()', 'soft') +
          (r.requests || [])
            .map(
              (x) =>
                '<section class="mistake"><h3>' +
                (x.kind === 'class' ? '入班申请' : '家长绑定申请') +
                '</h3>' +
                info(
                  (x.kind === 'class' ? '学校管理账号 ' : '家长账号 ') + x.ownerName + ' #' + x.owner,
                ) +
                (x.kind === 'class'
                  ? info(
                      x.label +
                        ' #' +
                        x.gid +
                        ' · 任课教师 ' +
                        x.teacherName +
                        ' #' +
                        x.teacher +
                        ' · 申请人 #' +
                        x.requester,
                    ) +
                    info(
                      '学校管理员和任课教师可查看你的账号和本次入班后发布的作业情况。离班后解除授权，个人学习记录保留。',
                    )
                  : info(
                      '绑定后，家长能发合作任务、查看学习概况与周报，管理未成年人的在线 AI、跟读和匹配权限。可随时解绑。',
                    )) +
                info(
                  '请核对身份。申请于 ' + new Date(x.expires).toLocaleTimeString('zh-CN') + ' 失效。',
                ) +
                btn(
                  x.kind === 'class' ? '同意入班' : '同意绑定',
                  'resolveLink(' + x.id + ',true)',
                  'primary',
                ) +
                btn('拒绝申请', 'resolveLink(' + x.id + ',false)') +
                '</section>',
            )
            .join('')
        : '') +
      (role === 'student'
        ? btn('邀请家长', "code('family')", 'soft') + btn('生成入班码', "code('class')", 'soft')
        : '') +
      (role === 'parent' ? form('bind', field('code', '孩子提供的家庭邀请码'), '绑定孩子') : '') +
      r.children
        .map(
          (x) =>
            info(
              x.shared === false
                ? x.name + ' · 学习概况未分享'
                : x.name +
                    ' · 已学 ' +
                    x.topics +
                    ' 课 · ' +
                    x.days +
                    ' 天 · 待复习 ' +
                    x.errors +
                    ' 课',
            ) +
            (x.minor
              ? btn(
                  '管理 AI 权限 · ' + x.effective.length + ' 项已开启',
                  'guardianAI(' + x.id + ')',
                  'soft',
                )
              : '') +
            (x.minor
              ? btn(
                  '本机跟读录音 · ' + (x.mayRecord ? '已开启' : '未开启'),
                  'recordingSettings(' + x.id + ')',
                  'soft',
                )
              : '') +
            (x.minor ? btn('线上匹配保护', 'arenaGuard(' + x.id + ')', 'soft') : '') +
            (x.shared === false ? '' : btn('查看学习周报', 'familyReport(' + x.id + ')', 'soft')) +
            (x.shared === false ? '' : btn('发一幕给孩子', 'crewPick(' + x.id + ')', 'soft')) +
            btn('解除绑定', "unlink('family'," + x.id + ')'),
        )
        .join('') +
      r.parents.map((x) => btn('解绑家长 ' + x.login, "unlink('family'," + x.id + ')')).join('') +
      (['admin', 'school'].includes(role)
        ? form(
            'createClass',
            field('label', '班级名') + field('target', '教师编号', 'number'),
            '创建班级',
          )
        : '') +
      r.groups
        .map((g) =>
          role === 'student'
            ? btn('退出 ' + esc(g.label), 'leave(' + g.id + ',' + account.id + ')', 'bad')
            : btn(esc(g.label), 'roster(' + g.id + ')', 'soft'),
        )
        .join('') +
      (role === 'student' ? btn('我的作业记录', 'submissionHistory()', 'soft') : '') +
      w
        .map((x) =>
          form(
            'submit',
            hidden('wid', x.id) +
              info(x.class + ' · ' + x.label) +
              esc(x.q) +
              '<select name="answer">' +
              options(x.options) +
              '</select>',
            '提交作业',
          ),
        )
        .join('') +
      btn('返回', 'cloud()'),
  )
}
async function retryWork(wid) {
  const r = await call('retryWork', { wid })
  box(
    '订正 · ' + r.label,
    info('第 ' + r.attempt + ' 次订正，保留首次成绩。') +
      form(
        'correctWork',
        hidden('wid', wid) +
          hidden('attempt', r.attempt) +
          '<h3>' +
          esc(r.question) +
          '</h3><select required name="answer" aria-label="订正答案"><option value="">请选择</option>' +
          options(r.options) +
          '</select>',
        '提交订正',
      ) +
      btn('返回记录', 'submissionHistory()'),
  )
}
async function submissionHistory(page = 0) {
  const { more, items } = await call('mySubmissions', { page })
  box(
    '我的作业记录',
    info('已提交的作业随个人账号保留。离班后仍可查看答案和解析。') +
      (items
        .map(
          (x) =>
            '<section><h3>' +
            esc(x.label) +
            '</h3><small>' +
            (x.correct
              ? '首次答对'
              : x.fixed
                ? '已订正 · ' + x.retries + ' 次'
                : x.canRetry
                  ? '待订正'
                  : '已离班 · 可复习') +
            '</small><p>' +
            esc(x.question) +
            '</p>' +
            (x.selected ? info('首次选择 · ' + x.selected) : '') +
            explainChoice(x.question, x.answer, x.selected) +
            info('答案 ' + x.answer + ' · ' + x.why) +
            (x.last
              ? '<details class="term"><summary>上次订正 · 第 ' +
                x.retries +
                ' 次</summary>' +
                info(x.last.question) +
                info('选择 ' + x.last.selected + ' · 答案 ' + x.last.answer) +
                explainChoice(x.last.question, x.last.answer, x.last.selected) +
                info(x.last.why) +
                '</details>'
              : '') +
            (x.canRetry ? btn('换一道题订正', 'retryWork(' + x.id + ')', 'primary') : '') +
            btn('复习相关语法', 'learn(' + x.topic + ')', 'soft') +
            '</section>',
        )
        .join('') || info('暂时还没有提交记录。')) +
      (page ? btn('上一页', 'submissionHistory(' + (page - 1) + ')') : '') +
      (more ? btn('下一页', 'submissionHistory(' + (page + 1) + ')') : '') +
      btn('返回家庭与学校', 'relations()'),
  )
}
function unlink(kind, target) {
  if (confirm('确认解除关联？'))
    mutate('unlink', { kind, target }, kind === 'friend' ? social : relations)
}
function leave(gid, target) {
  const box = dlg.querySelector('.student[value="' + target + '"]')
  const revisions = box ? { [target]: box.dataset.revision } : undefined
  if (confirm('退出班级并解除该班授权？')) mutate('leave', { gid, target, revisions }, relations)
}
async function roster(gid) {
  let { students, instructor, contract, today: schoolDay } = await call('class', { gid }),
    teacher = account.role === 'teacher'
  box(
    '班级管理',
    (contract ? seatCard(contract) : '') +
      (teacher ? btn('发一幕给全班', 'crewPick(' + gid + ')', 'primary') : '') +
      workSummary(students) +
      info('当前教师 #' + instructor.id + ' · ' + (instructor.login || '已停用或转岗')) +
      (teacher
        ? ''
        : '<details><summary>更换任课教师</summary>' +
          form(
            'reassign',
            hidden('gid', gid) +
              hidden('previous', instructor.id) +
              field('target', '新教师编号', 'number') +
              field('login', '新教师登录账号'),
            '确认更换',
          ) +
          '</details>') +
      form('bind', hidden('gid', gid) + field('code', '学生提供的入班码'), '学生入班') +
      (teacher
        ? form(
            'assign',
            hidden('gid', gid) +
              field('label', '作业名称') +
              '<select name="topic">' +
              bank
                .filter((x) => x.id < 1000)
                .map(
                  ({ id, v, level }) =>
                    '<option value="' + id + '">' + level + ' · ' + esc(v[0]) + '</option>',
                )
                .join('') +
              '</select>',
            '发布作业',
          )
        : '<label>会员授权截止日（北京时间，含当天）<input id="schoolEnd" type="date" min="' +
          schoolDay +
          '"></label>' +
          '<label><input type="checkbox" id="noSchoolEnd" onchange="this.closest(&quot;.stack&quot;).querySelector(&quot;#schoolEnd&quot;).disabled=this.checked"> 长期授权至回收或离班</label>' +
          info(
            '已授权 ' +
              students.filter((x) => x.licensed).length +
              ' 人 · 已到期 ' +
              students.filter((x) => x.through && !x.reserved).length +
              ' 人。续期请设置新的截止日。',
          ) +
          (contract.active
            ? btn('授权所选', 'grant(' + gid + ',true,' + contract.revision + ')', 'soft')
            : info('学校会员方案已暂停或到期。可回收已有名额。')) +
          btn('回收所选', 'grant(' + gid + ',false)') +
          btn('办理毕业或转出', 'graduate(' + gid + ')', 'bad')) +
      rosterTools(students.length, teacher) +
      students.map((x) => memberRow(x, teacher, gid)).join('') +
      btn('返回', 'relations()'),
  )
}
async function graduate(gid) {
  const ids = [...dlg.querySelectorAll('.student:checked')].map((x) => Number(x.value))
  if (!ids.length) return notice('请先选择学生')
  if (
    !confirm(
      '确认将所选 ' +
        ids.length +
        ' 名学生移出本班？本班授权和作业访问将结束，个人学习记录、宠物、勋章及自购权益保留。',
    )
  )
    return
  const revisions = Object.fromEntries(
    [...dlg.querySelectorAll('.student:checked')].map((x) => [x.value, x.dataset.revision]),
  )
  const result = await call('graduate', { gid, ids, revisions })
  await roster(gid)
  notice('已办理 ' + result.removed + ' 人离班')
}
async function grant(gid, grant, planRevision) {
  const selected = [...dlg.querySelectorAll('.student:checked')]
  if (!selected.length) return notice('请先选择学生')
  const through = grant && !$('#noSchoolEnd').checked ? $('#schoolEnd').value : null
  if (through === '') return notice('请选择截止日期或勾选长期授权')
  if (
    !confirm(
      '实际有效期受学校方案限制。将为 ' +
        selected.length +
        ' 名学生' +
        (grant ? (through ? '设置授权至 ' + through : '设置长期授权') : '回收学校会员权益') +
        '。原期限会被替换，是否继续？',
    )
  )
    return
  const revisions = Object.fromEntries(selected.map((x) => [x.value, x.dataset.revision]))
  await mutate(
    'license',
    { gid, grant, through, revisions, planRevision, ids: selected.map((x) => Number(x.value)) },
    () => roster(gid),
  )
}
async function orders() {
  const x = await call('orders'),
    {
      rights: r,
      paymentMode,
      plans,
      schoolBenefits = [],
      refundPolicy = { revision: 0, required: false },
    } = await call('me')
  box(
    '会员与订单',
    info(
      { off: '支付未开启', local: '本地签名模拟', sandbox: '支付宝沙箱' }[paymentMode] +
        ' · 不实际扣费，手动续订，同套餐时长累加。',
    ) +
      info(
        '有效权益 · ' +
          ([r.personal ? '自购' : '', r.family ? '家庭共享' : '', r.schools.length ? '学校授权' : '']
            .filter(Boolean)
            .join(' / ') || '免费版'),
      ) +
      schoolBenefits
        .map((x) =>
          info(
            x.label + ' · ' + (x.through ? '学校授权至 ' + x.through + '（北京时间）' : '学校长期授权'),
          ),
        )
        .join('') +
      (r.personal || r.family || r.schools.length
        ? btn('开启会员听写训练', 'dictate()', 'primary')
        : '') +
      (!account.minor && paymentMode !== 'off'
        ? info(
            refundPolicy.required
              ? '新订单退款须由购买者申请，并由其他财务人员或管理员审核。'
              : '新订单支持本地直接模拟退款。',
          )
        : '') +
      (!account.minor && paymentMode !== 'off'
        ? Object.entries(plans)
            .filter(([sku, plan]) => plan.enabled && (sku !== 'family' || account.role === 'parent'))
            .map(
              ([sku, plan]) =>
                info(plan.days + ' 天 · ' + (sku === 'family' ? '家长与绑定孩子共享' : '仅本人使用')) +
                btn(
                  (sku === 'family' ? '家庭' : '个人') + '会员 · ¥' + plan.cents / 100,
                  "createOrder('" + sku + "'," + plan.revision + ',' + refundPolicy.revision + ')',
                  'soft',
                ),
            )
            .join('') || info('暂无可购买套餐')
        : '') +
      x
        .map(
          (o) =>
            info(
              (o.sku === 'family' ? '家庭' : '个人') +
                ' · ¥' +
                o.cents / 100 +
                ' · ' +
                o.days +
                ' 天 · ' +
                o.id.slice(-8) +
                ' · ' +
                { pending: '待支付', paid: '已支付', refunded: '已退款' }[o.status] +
                (o.status === 'paid'
                  ? ' · ' +
                    (o.until > Date.now() ? '有效至 ' : '已到期 ') +
                    new Date(o.until).toLocaleString('zh-CN')
                  : ''),
            ) + refundActions(o, paymentMode),
        )
        .join('') +
      btn('返回', 'cloud()'),
  )
}
function createOrder(sku, revision, refundRevision) {
  return mutate('order', { sku, revision, refundRevision, key: keygen() }, orders)
}
function payOrder(oid, op) {
  if (confirm('确认执行测试操作？')) return mutate(op, { oid }, orders)
}
async function social() {
  const [r, rank, guard] = await Promise.all([call('relations'), call('rank'), call('arenaMine')])
  box(
    '好友与本月赛季',
    arenaIdentity(guard) +
      (guard.allowed
        ? btn('匹配对手', 'onlineGame()', 'primary')
        : btn('离线模拟赛', 'match()', 'primary')) +
      btn('我的赛季记录', 'seasonHistory()', 'soft') +
      arenaLimits(guard) +
      (!account.minor && account.role === 'student'
        ? btn('生成好友码', "code('friend')", 'soft') +
          form('bind', field('code', '好友邀请码'), '添加好友')
        : account.minor
          ? '未成年人暂不开放添加好友。'
          : '好友功能供成年学生账号使用。') +
      r.friends.map((x) => btn(x.login + ' · 移除', "unlink('friend'," + x.id + ')')).join('') +
      (r.blocked?.length
        ? '<h3>已屏蔽</h3>' +
          r.blocked
            .map((x) =>
              btn(esc(x.display) + ' · 解除屏蔽', "mutate('unblock',{token:'" + x.token + "'},social)"),
            )
            .join('')
        : '') +
      btn('我的举报', 'myReports()', 'soft') +
      '<h3>本月真人赛胜场</h3>' +
      (rank
        .map((x, i) => info(i + 1 + ' · ' + (x.mine ? '我' : x.display) + ' · ' + x.wins + ' 胜'))
        .join('') || '还没有排名') +
      (account.minor
        ? info('对局结束后可以举报本局对手或屏蔽对方。')
        : form(
            'report',
            field('target', '举报账号编号', 'number') + field('reason', '举报原因'),
            '提交举报',
          )),
  )
}
async function blockOpponent(gid) {
  if (!confirm('屏蔽后将解除好友关系，双方不再匹配。确定屏蔽吗？')) return
  await call('block', { gid })
  await social()
}
let duelTimer,
  duelEpoch,
  duelRequest = 0
async function onlineGame() {
  if (!account) return cloud()
  closeBox()
  box('匹配中', '先匹配同级，4 秒后扩大至相邻等级，8 秒后匹配虚拟对手。')
  duelEpoch = epoch
  await pollGame()
}
async function pollGame(gid, answer) {
  const marker = duelEpoch
  if (marker !== epoch) return
  clearTimeout(duelTimer)
  const sequence = ++duelRequest
  let r
  try {
    r = await call('duel', { gid, answer, ack: +ls[storageKey() + '|game'] || 0 })
  } catch (e) {
    if (marker !== epoch || sequence !== duelRequest) return
    return box(
      '连接中断',
      info(e.message) +
        info('重连后将核对本局进度，倒计时继续。') +
        btn('重新连接', 'onlineGame()', 'primary') +
        btn('离线模拟赛', 'match()', 'soft'),
    )
  }
  if (marker !== epoch || sequence !== duelRequest) return
  if (r.denied || r.expired || r.cancelled) {
    duelEpoch = -1
    return arenaRestricted(r)
  }
  if (r.done) {
    duelEpoch = -1
    ls[storageKey() + '|game'] = r.id
    box(
      r.mine > r.other ? '赢啦！' : r.mine === r.other ? '平局' : '再接再厉',
      info('我 ' + r.mine + ' · ' + r.opponent + ' ' + r.other) +
        arenaOutcome(r) +
        info(r.answer + ' · ' + r.why) +
        (get(r.topic) ? btn('换个情境再练一题', 'postgame(' + r.topic + ')', 'soft') : '') +
        btn('再来一局', 'onlineGame()', 'primary') +
        (r.human
          ? btn('屏蔽对手', 'blockOpponent(' + r.id + ')', 'soft') +
            form('report', hidden('gid', r.id) + field('reason', '举报原因'), '举报本局对手')
          : ''),
    )
    return
  }
  if (!r.waiting) {
    if (!$('#clock'))
      box(
        r.opponent,
        '<small id="clock"></small><h2>' +
          esc(r.question) +
          '</h2><div id="answers" class="stack"></div>',
      )
    $('#clock').textContent = '剩余 ' + r.seconds + ' 秒'
    $('#answers').innerHTML =
      r.mine == null
        ? r.options.map((x, i) => btn(esc(x), 'pick(' + r.id + ',' + i + ')', 'option')).join('')
        : '已提交，等待对方'
    window.pick = (g, i) => {
      if ($('#answers')) $('#answers').textContent = '正在提交'
      pollGame(g, r.options[i])
    }
  }
  duelTimer = setTimeout(() => pollGame(), 850)
}
async function refreshCloud() {
  try {
    let r = await call('me')
    if (!account) return
    cache = r
    if (account.space && account.space !== r.space) throw Error('档案不匹配')
    write(courseKey(), r.lessons)
    bank = bank
      .filter((x) => x.id < 1000)
      .concat(r.lessons.map((x) => ({ id: x.id, level: x.level, v: JSON.parse(x.body) })))
    all = [...bank, ...u.custom]
    if (!dlg.open && !page) go(0)
    queueSync()
  } catch {
    if (account) {
      queueSync()
      notice('服务暂不可用，保留本机进度')
    }
  }
}
function recoverForm() {
  box(
    '重设密码',
    form(
      'recover',
      field('login', '账号') +
        field('code', '已保存的恢复码') +
        field('password', '新密码，至少 10 位', 'password'),
      '重设并退出所有设备',
    ) + btn('返回', 'cloud()'),
  )
}
function securityForm() {
  box(
    '账号安全',
    btn('管理登录设备', 'devicesPanel()', 'soft') +
      btn('修改密码', 'passwordForm()', 'soft') +
      info('用当前密码生成一次性恢复码。忘记密码时可在登录页使用。') +
      form('recoveryCode', field('password', '当前密码', 'password'), '生成恢复码') +
      (['student', 'parent'].includes(account.role)
        ? '<h3>注销账号</h3>' +
          info(
            '将清除云端学习档案和关联，订单、对战与审计记录按匿名编号保留。不会清除游客记录或其他设备的离线副本。',
          ) +
          form(
            'erase',
            field('confirm', '再次输入当前账号名') + field('password', '当前密码', 'password'),
            '注销并清除学习档案',
          )
        : '') +
      btn('返回', 'cloud()'),
  )
}

async function checkout(oid) {
  let { qr } = await call('checkout', { oid })
  box(
    '支付宝沙箱',
    info('仅用沙箱钱包扫码。完成后查询订单，系统将以服务端结果为准。') +
      '<img style="width:100%;max-width:260px;justify-self:center" src="' +
      esc(qr) +
      '" alt="测试付款码">' +
      btn('查询付款结果', "mutate('pay',{oid:'" + oid + "'},orders)", 'primary') +
      btn('返回订单', 'orders()'),
  )
}
async function devicesPanel() {
  const entries = await call('sessions')
  box(
    '登录设备',
    info('每次登录单独显示。退出后该次登录不能再访问云端，已下载的离线数据仍可能留在设备上。') +
      entries
        .map(
          (d) =>
            '<section><b>' +
            esc(d.label) +
            (d.current ? ' · 当前登录' : '') +
            '</b><p>登录时间 ' +
            esc(new Date(d.loginAt).toLocaleString('zh-CN')) +
            '</p><small>到期时间 ' +
            esc(new Date(d.expires).toLocaleString('zh-CN')) +
            '</small>' +
            (d.current ? '' : btn('退出这次登录', "removeLogin('" + d.id + "')", 'bad')) +
            '</section>',
        )
        .join('') +
      (entries.length > 1 ? btn('退出其他所有登录', 'removeLogin()', 'bad') : '') +
      btn('返回账号安全', 'securityForm()'),
  )
}
async function removeLogin(device) {
  if (!confirm(device ? '确定退出这次登录？' : '确定退出其他所有登录？')) return
  await call(device ? 'revokeSession' : 'revokeOthers', { device })
  await devicesPanel()
  notice('已更新登录设备')
}

const caseLabels = { confirmed: '核实存在违规', insufficient: '证据不足', dismissed: '未发现违规' }
function reportSummary(x) {
  const date = (t) => new Date(t).toLocaleString('zh-CN')
  return (
    info(
      '举报单 #' +
        x.id +
        ' · ' +
        (x.gid ? '对局 #' + x.gid : '账号 #' + x.target) +
        (x.created ? ' · ' + date(x.created) : ''),
    ) +
    info(x.reason) +
    info(
      x.status === 'open'
        ? '待处理'
        : (caseLabels[x.decision] || '已结案') + (x.closed ? ' · ' + date(x.closed) : ''),
    )
  )
}
async function myReports(before) {
  const page = await call('myReports', { before })
  box(
    '我的举报',
    (page.items.map(reportSummary).join('') || info('暂无举报记录')) +
      (page.next ? btn('下一页', 'myReports(' + page.next + ')') : '') +
      btn(before ? '回到最新' : '刷新记录', 'myReports()', 'soft') +
      btn('返回好友与赛季', 'social()'),
  )
}

async function resolveLink(target, approve) {
  if (approve && !confirm('已核对申请人身份，并同意上述授权范围？')) return
  await mutate('resolveLink', { target, approve }, relations)
  notice(approve ? '关联已建立' : '已拒绝申请')
}

function workSummary(students) {
  const totals = new Map()
  for (const student of students)
    for (const w of student.work) {
      if (!totals.has(w.id)) totals.set(w.id, { label: w.label, first: 0, miss: 0, fixed: 0, open: 0 })
      const t = totals.get(w.id)
      t[w.correct === null ? 'open' : w.correct ? 'first' : w.fixed ? 'fixed' : 'miss']++
    }
  return totals.size
    ? '<details class="term"><summary>作业统计 · ' +
        totals.size +
        ' 份</summary>' +
        [...totals.values()]
          .map((t) =>
            info(
              t.label +
                ' · 首次答对 ' +
                t.first +
                ' · 已订正 ' +
                t.fixed +
                ' · 待订正 ' +
                t.miss +
                ' · 未交 ' +
                t.open,
            ),
          )
          .join('') +
        '</details>'
    : ''
}
