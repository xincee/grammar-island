// Orders, refunds and school access remain available when sales are paused.
function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b)
}
function mergeSubject(a,b) {
  if (!a || a.round < b.round) return {...b}
  if (a.round > b.round) return {...a}
  return {round:a.round, done:a.done|b.done, missed:a.missed|b.missed, reviewed:a.reviewed|b.reviewed}
}
function merge(base, local, remote) {
  let out = structuredClone(remote)
  for (let k of Object.keys(local)) {
    if (same(local[k], base[k])) continue
    if (k === 'rescue') out.rescue = (remote.rescue || 0) | local.rescue
    else if(k==='starts')out.starts=RouteStart.combine(remote.starts,local.starts)
    else if(k==='confidence')out.confidence=Confidence.combine(remote.confidence,local.confidence)
    else if (k === 'edit') out.edit = DraftDesk.merge(remote.edit,local.edit)
    else if (k === 'echo') out.echo=EchoScenes.combine(remote.echo,local.echo)
    else if (k === 'trail') out.trail = IslandTrail.combine(remote.trail,local.trail)
    else if (k === 'reader') out.reader = ReadProgress.merge(base.reader,local.reader,remote.reader)
    else if (k === 'lens') out.lens = LensProgress.combine(remote.lens,local.lens)
    else if (k === 'bay') out.bay = BayProgress.combine(remote.bay,local.bay)
    else if (k === 'subjectLab' || k === 'objectLab') out[k] = mergeSubject(remote[k],local[k])
    else if (k === 'es') {
      out.es = { ...remote.es, ...Object.fromEntries(Object.entries(local.es).filter(([n, v]) => !same(v, base.es?.[n]))) }
    } else if (k === 'takes') {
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
    } else if (k === 'review') {
      out.review = IslandMastery.combine(base.review, local.review, remote.review)
    } else if (['done', 'days', 'errors', 'marks', 'exams'].includes(k)) {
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
      out.custom = LessonBank.combine(base.custom,local.custom,remote.custom)
      if(out.custom.some(x=>x.v[0].endsWith('（冲突副本）')&&!remote.custom.some(y=>x.id===y.id)))
        notice('多台设备同时编辑，已把不同的修改保留为冲突副本。')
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
    }
  }
  for (const id of Object.keys(out.review || {})) IslandMastery.settle(out, id)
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
  if (out.rescue) out.rescue &= !out.adopt ? 0 : out.food>=8 ? 63 : out.food>=3 ? 15 : 3
  if (rejected || feeds > accepted) notice('其他设备已使用积分，余额不足的购买已取消')
  return out
}
const field = (name, placeholder, type = 'text') =>
  `<input name="${name}" placeholder="${placeholder}" aria-label="${placeholder}" type="${type}" required>`
const form = (action, fields, label) =>
  `<form${['login','register','recover'].includes(action)?' class="account-entry"':''} onsubmit="event.preventDefault();submitOnce('${action}',this)">${fields}<button class="primary">${label}</button></form>`
const info = (t) => '<div class="hint">' + esc(t) + '</div>'
// 请求没返回前忽略重复点击，避免重复发布作业或重复提交。
async function submitOnce(action, f) {
  if (f.dataset.busy || !f.isConnected) return
  const signedOut=['register','login','recover'].includes(action)
  const submit=f.querySelector('button.primary')
  const scope=sessionKey
  f.dataset.busy = '1'
  f.setAttribute('aria-busy','true')
  if(submit)submit.disabled=true
  f.querySelector('.login-problem')?.remove()
  try {
    if(signedOut){
      if(!SchoolConnection.approved(f))throw Error('服务地址或登录状态已变化，请重新打开云端中心。')
      if(!navigator.onLine)throw Error('当前离线，联网后可继续登录。')
    }
    await sendForm(action, f)
  } catch(error) {
    if(!f.isConnected||sessionKey!==scope)return
    const description=error?.name==='TimeoutError'?'等待服务响应超时，请稍后重试。':
      ['SyntaxError','TypeError','AbortError'].includes(error?.name)?'没有收到有效回复，请检查服务地址与网络。':
      String(error?.message||'本次操作未完成，请稍后重试。').slice(0,180)
    const warning=document.createElement('p')
    warning.setAttribute('role','alert')
    warning.className='login-problem'
    warning.textContent=description
    if(submit)submit.before(warning)
    else f.append(warning)
    warning.scrollIntoView({block:'nearest'})
  } finally {
    f.removeAttribute('aria-busy')
    if(submit)submit.disabled=false
    delete f.dataset.busy
  }
}
function cloud() {
  if (!account && file && !SchoolConnection.current()) return SchoolConnection.inspect()
  if (!account)
    return box(
      '云端中心',
      info('使用独立账号保存进度。设备上的游客记录会单独保留。') +
        form('login', SchoolConnection.badge() + field('login', '账号') + field('password', '密码', 'password'), '登录') +
        (file ? btn('检查或更换服务地址','SchoolConnection.inspect()','soft') : '') +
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
      (account.role==='student'?'<div data-safety-home>'+IslandSafety.entry(cache?.safety)+'</div>':'') +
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
    (file?info('连接检查只向你填写的地址询问服务是否兼容。请先核实提供方。确认后，本机会记住该地址。退出账号后可在服务地址页面选择忘记地址。'):'') +
    info(
      '游客记录和迁入副本保存在当前设备，同一设备的其他使用者可以打开。选择游客文件会先在本机预览，确认后另存。登录空的学生账号时，会先询问是否把当前游客进度和自建题目复制到该账号。登录后，学习档案与账号同步到所选服务。授权家长可看学习概况。任课教师可查看班级作业、按首次选项讲评和安排巩固，也能查看布置过作业的知识点现在是未学、学习中、已掌握还是要复习。离校解除学校访问权限。',
    ) +
      info(
        'AI 请求会把本次输入交给获准的模型服务，请勿输入姓名、学校或联系方式。语音识别由设备的语音服务处理。服务端记录模型用量，不保存对话正文。',
      ) +
      info(
        '本机跟读仅在点按后申请麦克风，录音最多 12 秒。录音用于本机回放与时长对照，离开练习或切到后台即清除，不发送给' + brand.zh + '服务或模型。未成年人每次开始前联网核对所有已绑定家长的单独许可。',
      ) +
      info('未成年学生可在“家庭与学校”查看合并后的休息时段。平台和绑定家长可分别暂停在线对战、AI 学伴或麦克风。录音和语音输入期间按需核对授权，不传声音。解绑会删除该位家长为这个孩子设置的时段。学校看不到家庭时段。') +
      info(
        '在“我的学习档案”可以查看谁能读取学习概况、调整家长分享、退出班级或导出当前档案。合作片场保存选项与完成记录，发起家长可看孩子的首次选择和回信，任课教师可看本次全班的汇总。家长周报含班级作业答题数与对错、近七天各类练习天数和台词完成数，不含足迹日历、听辨选项、台词或草稿。家庭与学校的学习数据读取记录按天汇总，保留近 30 天。',
      ) +
      info(
        '匹配时按账号登记的成人、未成年组分开排队和排名，显示本月赛季化名。未成年人需所有已绑定家长同意才能线上匹配。家庭变化后权限重置。举报时请勿填写真实姓名或联系方式。',
      ) +
      info('举报由人工核对。社交通知只向本人展示类别、时限及复核结果。未成年人仅可选择申诉原因。授权审核人员可读申诉说明，原处理人和当事人须回避复核。注销会清除本人提交的举报和申诉说明，保留去除这些文字后的处理记录。') +
      info('测试环境请使用虚构信息。退出登录后会保留本机游客进度。') +
      btn('返回云端中心', 'cloud()'),
  )
}
function signup() {
  if (file && !SchoolConnection.current()) return SchoolConnection.inspect()
  box(
    '注册学习账号',
    form(
      'register',
      SchoolConnection.badge() + field('login', '字母、数字或下划线，3–32 位') +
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
  if (['login', 'register'].includes(action)) {
    p.client = window.IslandVoice ? 'Android' : '网页'
    if (p.role === 'parent' && !p.adult) return notice('家长需年满 18 岁')
    return authenticate(action, p, f)
  }
  if (action === 'ai') return askTutor(p)
  for (let k of [
    'gid',
    'wid',
    'attempt',
    'target',
    'revision',
    'actionVersion',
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
  // 告诉服务端本机认得到哪一课，旧版应用没有这一项。
  if (action === 'submit' || action === 'correctWork') {p.upto=spanish.lessons.at(-1).id;p.sets=true}
  const left = action === 'submit' ? workCount() - 1 : 0
  let x = await call(action, p)
  if (action==='requestFriend' && x.pending) return social()
  if (action === 'bind' && x.pending)
    return box(
      '等待学生确认',
      info('请学生在「家庭与学校」刷新申请，核对后于 10 分钟内确认。确认前无法访问学生信息。') +
        btn('刷新关联', 'relations()', 'primary'),
    )
  if (action === 'models') return panel()
  if (action === 'moderate') return casesPanel('closed')
  if (action === 'submit') refreshWork()
  if (action === 'submit' || action === 'correctWork') recordHomework(x, action === 'submit')
  if (action === 'submit' || action === 'correctWork')
    return box(
      x.correct ? (action === 'submit' ? '作业答对了' : '订正成功') : '再看一下规则',
      explainChoice(x.question, x.answer, x.selected) +
        info('正确答案 · ' + x.answer) +
        fullReason(x.why, explainChoice(x.question, x.answer, x.selected)) +
        TeachingRoom.simple(x.topic,x.why) +
        (action === 'submit' && x.topic !== undefined ? info(passNote(x.topic)) : '') +
        (x.canRetry ? btn('换一道题订正', 'retryWork(' + p.wid + ')', 'primary') : '') +
        (left > 0 ? btn('接着做 · 还有 ' + left + ' 题', 'relations()', x.canRetry ? 'soft' : 'primary') : '') +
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
  if (!account) return
  const prompt=PracticeSession.hasLocal()
    ? '退出会同步课程记录，并清除本账号在此设备上的实战进度、收藏和目标。想保留这些内容，请取消后选择“仅退出本机并保留进度”。确定退出账号吗？'
    : '将同步当前记录并退出账号，是否继续？'
  if (!confirm(prompt)) return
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
  clearSyncedCache(erased)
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
        ? info('对方提交后，请核对账号。只有你同意后才会成为好友。') + btn('查看好友申请', 'social()','primary')
        : info('对方使用后，请核对申请人身份再决定是否同意。') +
          btn('查看绑定申请', 'relations()', 'primary')),
  )
}
const hidden = (k, v) => `<input type="hidden" name="${k}" value="${v}">`
async function relations() {
  const initial=dlg.firstElementChild,session=sessionKey,route=studyPath()
  const r = await call('relations')
  if(session!==sessionKey||initial!==dlg.firstElementChild)return
  const role=account.role
  const inbox=role==='student'?await fetchWorkInbox():null
  if(session!==sessionKey||initial!==dlg.firstElementChild||route!==studyPath())return
  box(
    '家庭与学校',
    info(roles[role] + ' · 账号编号 ' + account.id) +
      relationsGuide(role, r) +
      (role==='student' && r.quietVersion===1 ? btn('我的休息时段','QuietHours.mine()','soft') : '') +
      (role === 'student' ? learnerFeedbackLink(inbox.unread) + homeworkForms(inbox.items,inbox.unread) + btn('本周进步榜', 'classBoardView()', 'soft') : '') +
      (nowLang() === 'en' ? crewLink() : '') +
      (role === 'school' ? btn('教师与任课','facultyDirectory()','soft')+btn('学校会员名额', 'schoolEditor(' + account.id + ')', 'soft') : '') +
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
                      '学校管理员和任课教师可查看你的账号和本次入班后发布的作业情况。老师预览作业时能看到你可接收的题数，交卷后可为本次作答选择学习建议，按首次选择安排巩固练习。课堂投屏仅展示题目、答案和讲解，不展示名单和得分。任课教师还能看到这些作业知识点的掌握状态，其中包含你自己练习的结果。离班后解除授权，个人学习记录保留。',
                    )
                  : info(
                      '绑定后，家长能发合作任务、查看学习概况与周报，管理未成年人的在线 AI、跟读和匹配权限，设置休息时段。可随时解绑。',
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
                    ' 天 · 薄弱点 ' +
                    x.errors +
                    ' 个' +
                    (x.lang === 'es' ? ' · 正在学西班牙语' : ''),
            ) +
            (x.counts ? statusStrip(x.counts) : '') +
            (x.shared === false ? '' : btn('查看学习周报', 'familyReport(' + x.id + ')', 'primary')) +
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
            (x.minor && r.quietVersion===1 ? btn('设置休息时段','QuietHours.family('+x.id+')','soft') : '') +
            (x.minor ? btn('线上匹配保护', 'arenaGuard(' + x.id + ')', 'soft') : '') +
            (x.shared === false ? '' : btn('发一幕给孩子', 'crewPick(' + x.id + ')', 'soft')) +
            btn('解除绑定', "unlink('family'," + x.id + ')'),
        )
        .join('') +
      r.parents.map((x) => btn('解绑家长 ' + x.login, "unlink('family'," + x.id + ')')).join('') +
      (['admin', 'school'].includes(role)
        ? form(
            'createClass',
            field('label', '班级名') + field('target', '教师编号', 'number') + field('login','教师账号'),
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
      btn('返回', 'cloud()'),
  )
}
// 下拉框必须主动选择，避免没看题就把第一项当答案交上去（首答成绩不可改）。
function visibleHomework(items){
  return items.filter(w=>w.topic===undefined || suits({id:w.topic}))
}
function homeworkForms(items,unread) {
  items=visibleHomework(items)
  setPendingWork(items.length,unread)
  if (!items.length) return ''
  return (
    '<h3>待交作业 · ' +
    items.length +
    ' 题</h3>' +
    items
      .map((x) =>
        form(
          'submit',
          hidden('wid', x.id) +
            '<span class="cw-learner" hidden></span>' + info(
              x.class +
                ' · ' +
                x.label +
                (x.total > 1 ? ' · 第 ' + x.pos + ' / ' + x.total + ' 题' : '') +
                (x.due ? ' · 截止 ' + x.due + (x.overdue ? '（已过期，可补交）' : '') : ''),
            ) +
            '<h3>' +
            said(x.q) +
            '</h3><select required name="answer" aria-label="作业答案"><option value="">请选择答案</option>' +
            options(x.options) +
            '</select>',
          '提交作业',
        ),
      )
      .join('')
  )
}
let pendingWork = { owner: 0, count: 0 },workRead=0
function clearWorkRoute(){
  if(account?.role!=='student')return
  workRead++
  pendingWork={owner:account.id,count:0,unread:feedbackCount()}
}
function setPendingWork(count,unread) {
  workRead++
  pendingWork = { owner: account.id, count,unread:unread??0 }
  if (!page && u) goBehind()
}
async function fetchWorkInbox(){
  try{return await call('workInbox')}
  catch(error){
    if(error.status!==404)throw error
    return {items:await call('work')}
  }
}
// 学生首页的作业提醒。离线或读取失败时不猜测，保持上次结果。
async function refreshWork() {
  if (account?.role !== 'student') return
  const owner=account.id,ticket=++workRead,route=studyPath()
  try {
    const inbox=await fetchWorkInbox()
    if(ticket===workRead&&account?.id===owner&&route===studyPath())setPendingWork(visibleHomework(inbox.items).length,inbox.unread)
  } catch {}
}
async function retryWork(wid) {
  const r = await call('retryWork', { wid })
  box(
    '订正 · ' + r.label,
    '<span class="cw-learner" hidden></span>'+info('第 ' + r.attempt + ' 次订正，换了一道没看过答案的题。首次成绩保留，订正不算掌握。') +
      form(
        'correctWork',
        hidden('wid', wid) +
          hidden('attempt', r.attempt) +
          '<h3>' +
          said(r.question) +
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
    '<span class="cw-learner" hidden></span>'+info('已提交的作业随个人账号保留。离班后仍可查看答案和解析。') +
      (items
        .map(
          (x) =>
            '<section><h3>' +
            esc(x.label) +
            '</h3><small>' +
            (x.captured?'布置时原题 · ':'旧记录按当前题库显示 · ') +
            (x.withdrawn ? '老师已撤回 · ' : '') +
            (x.correct
              ? '首次答对'
              : x.fixed
                ? '已订正 · ' + x.retries + ' 次'
                : x.canRetry
                  ? '待订正'
                  : x.paused ? '当前路线暂停' : x.withdrawn
                    ? '无需订正'
                    : '已离班 · 可复习') +
            '</small><p>' +
            said(x.question) +
            '</p>' +
            (x.selected ? info('首次选择 · ' + x.selected) : '') +
            explainChoice(x.question, x.answer, x.selected) +
            info('答案 ' + x.answer + ' · ' + x.why) +
            (x.last
              ? '<details class="term"><summary>上次订正 · 第 ' +
                x.retries +
                ' 次</summary>' +
                '<div class="hint">' + said(x.last.question) + '</div>' +
                info('选择 ' + x.last.selected + ' · 答案 ' + x.last.answer) +
                explainChoice(x.last.question, x.last.answer, x.last.selected) +
                info(x.last.why) +
                '</details>'
              : '') +
            (x.feedback||[]).map(noteBlock).join('') +
            (x.canRetry && canReviewTopic(x.topic) ? btn('换一道题订正', 'retryWork(' + x.id + ')', 'primary') : '') +
            historyLessonButton(x,page) +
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
  const initial=dlg.firstElementChild
  let { students, instructor, contract, handover, teachingVersion, today: schoolDay } = await readRoster(gid),
    teacher = account.role === 'teacher'
  if(initial!==dlg.firstElementChild)return
  box(
    '班级管理',
    (contract ? seatCard(contract) : '') +
      (teacher && students.length ? btn('布置作业','classworkDesk('+gid+')','primary') : '') +
      (teacher && teachingVersion===1 ? btn('作业讲评','TeachingRoom.open('+gid+')','soft') : '') +
      (teacher ? feedbackEntry(gid,students) + classGuide(students) + classFocus(students, gid) : '') +
      workSummary(students, teacher ? gid : 0) +
      (teacher ? classStates(students) : '') +
      (teacher && students.some((s) => s.work.length)
        ? btn('作业对错变化', 'classProgressView(' + gid + ')', 'soft') +
          btn('本周进步榜', 'classBoardView(' + gid + ')', 'soft')
        : '') +
      (teacher && nowLang() === 'en' ? btn('发一幕给全班', 'crewPick(' + gid + ')', 'soft') : '') +
      info('当前教师 #' + instructor.id + ' · ' + (instructor.login || '已停用或转岗')) +
      (teacher
        ? ''
        : !handover ? info('请升级服务端后办理教师交接。')
        : '<details class="handover"><summary>更换任课教师</summary>' +
          info('新教师可查看本班 '+handover.students+' 名学生的名单及在班期间的作业情况。当前有 '+handover.batches+' 批未撤回作业。原教师将失去本班访问权限。') +
          info('交接会取消 '+handover.invitations+' 份待确认入班邀请，结束 '+handover.collaborations+' 项合作片场的班级访问。已发作业及学生个人档案保留。') +
          form(
            'reassign',
            hidden('gid', gid) +
              hidden('previous', instructor.id) +
              hidden('snapshot',handover.snapshot) +
              field('target', '新教师编号', 'number') +
              field('login', '新教师登录账号'),
            '确认更换',
          ) +
          (handover.recent.length ? '<h3>最近交接 · 最多五次</h3>'+handover.recent.map(h=>
            info(refundDate(h.changed)+' 北京时间 · 教师 #'+h.previous+' → #'+h.successor+' · 经办人 #'+h.actor+' · '+h.students+' 名学生，'+h.batches+' 批作业')).join('') : '')+
          '</details>') +
      form('bind', hidden('gid', gid) + field('code', '学生提供的入班码'), '学生入班') +
      (teacher
        ? (students.length ? '' : info('学生确认入班后可布置作业。'))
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
          btn('回收所选', 'grant(' + gid + ',false)')
 +
          btn('办理毕业或转出', 'graduate(' + gid + ')', 'bad')) +
      rosterTools(students.length, teacher) +
      students.map((x) => memberRow(x, teacher, gid,students.length>20)).join('') +
      btn('返回', 'relations()'),
  )
  if(students.length>20)bindMemberDetail(students)
}
async function graduate(gid) {
  const ids = [...dlg.querySelectorAll('.student:checked')].map((x) => Number(x.value))
  if (!ids.length) return notice('请先选择学生')
  if (
    !confirm(
      '确认将所选 ' +
        ids.length +
        ' 名学生移出本班？本班授权和作业访问将结束，个人学习记录、宠物和勋章保留。',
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
function benefitSummary(r) {
  const expiry = time => refundDate(time)+'（北京时间）'
  return (r.ownUntil ? info('自购权益至 '+expiry(r.ownUntil)) : '') +
    (r.familyUntil ? info('家长共享至 '+expiry(r.familyUntil)+'。解除绑定后，该家长提供的权益随即结束。') : '') +
    (r.sharingUntil ? info('正在向 '+r.covered+' 个已绑定账号共享，至 '+expiry(r.sharingUntil)+
      '。家庭套餐退款后共享时长会相应缩短，个人购买和学校授权不受影响。')+
      btn('查看绑定的孩子','relations()','soft') : '')
}
async function orders() {
  if(cache?.billingVersion===1)return IslandBilling.home()
  const who=storageKey(),node=dlg.querySelector('.head')
  const profile=await call('me')
  if(!sessionCurrent()||who!==storageKey()||node!==dlg.querySelector('.head'))return
  if(profile.billingVersion===1)return IslandBilling.home()
  const x = await call('orders'),
    {
      rights: r,
      paymentMode,
      sales,
      plans,
      schoolBenefits = [],
      refundPolicy = { revision: 0, required: false },
    } = profile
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
      benefitSummary(r) +
      (!sales?.enabled ? info('销售暂停中。已购权益、历史订单和退款不受影响。') : '') +
      schoolBenefits
        .map((x) =>
          info(
            x.label + ' · ' + (x.through ? '学校授权至 ' + x.through + '（北京时间）' : '学校长期授权'),
          ),
        )
        .join('') +
      (r.personal || r.family || r.schools.length
        ? btn('开启会员听写训练', 'dictate(null,true)', 'primary')
        : '') +
      (sales?.enabled && !account.minor && paymentMode !== 'off'
        ? info(
            refundPolicy.required
              ? '新订单退款须由购买者申请，并由其他财务人员或管理员审核。'
              : '新订单支持本地直接模拟退款。',
          )
        : '') +
      (sales?.enabled && !account.minor && paymentMode !== 'off'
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
            ) + (o.status === 'pending' && !sales?.enabled ? info('暂停付款') : refundActions(o, paymentMode)),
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
function friendInbox(requests) {
  if(!requests) return info('请更新服务端后使用好友申请。')
  return '<h3>好友申请</h3>'+info('提交后对方会看到你的登录名。请在 10 分钟内确认，双方同意后互见登录名。')+
    btn('生成好友码', "code('friend')", 'soft')+
    form('requestFriend',field('code','好友邀请码'),'发送申请')+
    btn('刷新好友申请','social()','link')+
    requests.map(x=>{
      const action=(label,value)=>btn(label,"mutate('resolveFriend',{target:"+x.id+",action:'"+value+"'},social)",value==='accept'?'primary':'soft')
      return '<section class="friend-ticket"><b>'+(x.outgoing?'已发送 · 等待确认':esc(x.login)+' 申请加你为好友')+
        '</b><p>申请 #'+x.id+' · '+new Date(x.expires).toTimeString().slice(0,8)+' 到期（本机时间）</p>'+
        (x.outgoing?action('撤回申请','cancel'):action('同意','accept')+action('拒绝','reject'))+'</section>'
    }).join('')+'<h3>我的好友</h3>'
}
async function social() {
  const [r, rank, guard] = await Promise.all([call('relations'), call('rank'), call('arenaMine')])
  IslandSafety.update(r.safety)
  box(
    '好友与本月赛季',
    IslandSafety.entry(r.safety) +
      arenaIdentity(guard) +
      (guard.allowed
        ? btn('匹配对手', 'onlineGame()', 'primary')
        : btn('离线模拟赛', 'match()', 'primary')) +
      btn('我的赛季记录', 'seasonHistory()', 'soft') +
      btn('对战回顾与错题','arenaReview()','soft') +
      arenaLimits(guard) +
      (!account.minor && account.role === 'student'
        ? r.safety?.until ? info('已有好友保留，暂停期间暂时不能添加好友。') : friendInbox(r.friendRequests)
        : account.minor
          ? '未成年人暂不开放添加好友。'
          : '好友功能供成年学生账号使用。') +
      (guard.allowed && r.friends.length ? info('约好时间，双方在一分钟内互选「一起练」。每局五题，不计入排名，不匹配其他人。'):'') +
      r.friends.map(x=>'<section class="friend-ticket">'+(guard.allowed?btn('和 '+esc(x.login)+' 一起练','onlineGame('+x.id+')','soft friend-play'):'')+
        btn(esc(x.login)+' · 移除',"unlink('friend',"+x.id+')','link')+'</section>').join('') +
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
        .join('') || (r.safety?.until?'暂停期间，暂时不显示排名。':'还没有排名')) +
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
async function onlineGame(peer) {
  if (!account) return cloud()
  closeBox()
  if(peer) box('好友练习','正在等待好友互选…')
  else box('匹配中', '先匹配同级，4 秒后扩大至相邻等级，8 秒后匹配虚拟对手。')
  duelEpoch = epoch
  await pollGame(undefined,undefined,undefined,peer)
}
// 全部答完后逐题回看，错题可以接着练。
function duelReview(items) {
  // 对战不算掌握。看过答案的题，今天不再拿来考。
  for (const x of items) {
    const same = [0, 1, 2].flatMap((age) => (get(x.topic) ? questionPool(x.topic, age) : []))
    const key = same.find((y) => y.v[4] === x.question)?.q
    if (key) IslandMastery.see(u, x.topic, key, today())
  }
  save()
  return items
    .map((x, i) => {
      const ok = x.picked === x.answer
      return (
        '<details class="term"' +
        (ok ? '' : ' open') +
        '><summary>第 ' +
        (i + 1) +
        ' 题 · ' +
        (ok ? '答对 ' + x.score + ' 分' : x.picked ? '当时选了 ' + esc(x.picked) : '超时未答') +
        '</summary><p>' +
        esc(x.question.replace('___', x.answer)) +
        '</p><p>' +
        esc(x.why) +
        '</p>' +
        (get(x.topic) ? btn('换个情境再练一题', 'postgame(' + x.topic + ')', 'soft') : '') +
        '</details>'
      )
    })
    .join('')
}
async function pollGame(gid, answer, round, peer) {
  const marker = duelEpoch
  if (marker !== epoch) return
  clearTimeout(duelTimer)
  const sequence = ++duelRequest
  let r
  try {
    r = await call(peer?'friendDuel':'duel', { peer, gid, answer, round, rounds: true, ack: +ls[storageKey() + '|game'] || 0 })
  } catch (e) {
    if (marker !== epoch || sequence !== duelRequest) return
    // 断网或服务短暂故障时自动重试；页面关掉后定时器随之清除。
    const retryable = !e.status || e.status >= 500 || e.status === 429
    const retry = () => {
      if (marker !== epoch || sequence !== duelRequest) return
      return retryable ? pollGame(gid, answer, round,peer) : pollGame(undefined,undefined,undefined,peer)
    }
    if (retryable) duelTimer = setTimeout(retry, 3000)
    box(
      '连接中断',
      info(e.message) +
        info(retryable && answer !== undefined
          ? '将重试提交第 '+round+' 题。倒计时继续，已提交的答案不会重复计分。'
          : '重连后将核对本局进度，倒计时继续。') +
        btn('重新连接', '', 'primary duel-retry') +
        btn('离线模拟赛', 'closeBox();match()', 'soft'),
    )
    dlg.querySelector('.duel-retry').onclick=retry
    return
  }
  if (marker !== epoch || sequence !== duelRequest) return
  if(r.resumeOther || (peer && r.expired)){
    duelEpoch=-1
    return box('好友练习',r.resumeOther?
      info('有上一局待处理，请先回到原对局。')+btn('回到原对局','pollPrevious('+r.id+')','primary'):
      info('这次没有等到好友。可以重新约好时间再试。')+btn('返回好友列表','social()','soft'))
  }
  if (r.denied || r.expired || r.cancelled) {
    duelEpoch = -1
    if(peer && r.cancelled){
      ls[storageKey()+'|game']=r.id
      return box('好友练习已结束',info('上一局已取消，不计入排名。')+btn('返回好友列表','social()','primary'))
    }
    return arenaRestricted(r)
  }
  if (r.done) {
    duelEpoch = -1
    ls[storageKey() + '|game'] = r.id
    box(
      r.mine > r.other ? '赢啦！' : r.mine === r.other ? '平局' : '再接再厉',
      info('我 ' + r.mine + ' · ' + r.opponent + ' ' + r.other) +
        arenaOutcome(r) +
        duelReview(r.review) +
        (r.reason==='friend'?btn('返回好友列表','social()','primary'):btn('再来一局', 'onlineGame()', 'primary')) +
        (r.human
          ? btn('屏蔽对手', 'blockOpponent(' + r.id + ')', 'soft') +
            form('report', hidden('gid', r.id) + field('reason', '举报原因'), '举报本局对手')
          : ''),
    )
    return
  }
  if (r.waiting) {
    if (!$('#duel-wait')) box('匹配中','<div id="duel-wait" role="status"></div>'+btn('取消匹配','closeBox()','soft'))
    const elapsed=Math.floor(r.wait/1000)
    $('#duel-wait').textContent=r.friendly?'仅等待双方互选 · 还剩 '+Math.max(0,60-elapsed)+' 秒。请好友也在好友列表选择你。':'已等待 '+elapsed+' 秒 · '+(elapsed<4?'正在寻找同级对手':'正在寻找同级和相邻等级对手')+'，约 '+Math.max(1,8-elapsed)+' 秒后可与虚拟对手练习。'
  } else {
    if ($('#clock')?.dataset.round !== String(r.round))
      box(
        (r.reason==='friend'?'好友练习 · ':'')+r.opponent,
        '<small id="clock" data-round="' +
          r.round +
          '"></small><small>第 ' +
          r.round +
          ' / ' +
          r.total +
          ' 题 · 已得 ' +
          r.score +
          ' 分</small><h2>' +
          esc(r.question) +
          '</h2><div id="answers" class="stack"></div>',
      )
    $('#clock').textContent = r.mine == null ? '本题剩余 ' + r.seconds + ' 秒' : '我的题答完了'
    if (r.mine != null) $('#answers').textContent = '已提交，等待对方' + (r.opponentProgress == null ? '' : ' · 对方已完成 '+r.opponentProgress+' / '+r.total+' 题')
    else if (!$('#answers').childElementCount && !$('#answers').dataset.sent)
      $('#answers').innerHTML = r.options
        .map((x, i) => btn(esc(x), 'pick(' + r.id + ',' + i + ')', 'option'))
        .join('')
    window.pick = (g, i) => {
      const answers = $('#answers')
      if (answers) {
        answers.dataset.sent = '1'
        answers.textContent = '正在提交'
      }
      pollGame(g, r.options[i], r.round,peer)
    }
  }
  duelTimer = setTimeout(() => pollGame(r.id,undefined,undefined,peer), 850)
}
let courseRefresh=0
async function refreshCloud(button) {
  const request=++courseRefresh, viewer=account
  if(button) button.disabled=true
  try {
    let r = await call('me')
    if (!account || account!==viewer || !sessionCurrent() || request!==courseRefresh) return
    if (account.space && account.space !== r.space) throw Error('档案不匹配')
    cache = r
    write(courseKey(), r.lessons)
    bank = bank
      .filter((x) => x.id < 1000)
      .concat(r.lessons.map(LessonBank.imported))
    all = visibleLessons()
    const moved=SetPractice.changed()
    if (!moved && page===1 && !insideBack && $('#search')) filterList()
    if (!moved && button?.isConnected) notice('课程已刷新 · 已发布 '+r.lessons.length+' 堂扩展课')
    if (!dlg.open && !insideBack && !page) go(0)
    queueSync()
    refreshWork()
  } catch {
    if (account) {
      queueSync()
      notice('服务暂不可用，保留本机进度')
    }
  } finally {
    if(button?.isConnected) button.disabled=false
  }
}
function recoverForm() {
  if (file && !SchoolConnection.current()) return SchoolConnection.inspect()
  box(
    '重设密码',
    form(
      'recover',
      SchoolConnection.badge() + field('login', '账号') +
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
      info('用当前密码生成一次性恢复码。忘记密码时可在登录页使用。重设后所有设备退出，旧邀请码和未确认的绑定申请失效，已建立的家庭和班级关系保留。') +
      form('recoveryCode', field('password', '当前密码', 'password'), '生成恢复码') +
      (['student', 'parent'].includes(account.role)
        ? '<h3>注销账号</h3>' +
          info(
            '仅离校请解除班级关联，无需注销。注销将清除云端学习档案和关联，同名注册也无法恢复进度和权益。请先导出个人档案。订单、对战与审计记录按内部编号保留。不会清除游客记录或其他设备的离线副本。',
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
        : (x.decision==='reversed'?'复核后撤销':caseLabels[x.decision] || '已结案') + (x.closed ? ' · ' + date(x.closed) : ''),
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

function workSummary(students, gid = 0) {
  const totals = new Map()
  for (const student of students)
    for (const w of student.work) {
      if (!totals.has(w.id))
        totals.set(w.id, {
          id: w.id,
          batch: w.batch,
          due: w.due,
          label: w.label,
          point: w.point,
          first: 0,
          miss: 0,
          fixed: 0,
          open: 0,
          paused: 0,
          late: 0,
          picks: new Map(),
        })
      const t = totals.get(w.id)
      if (w.picked) {
        t.question = w.question
        t.picks.set(w.picked, (t.picks.get(w.picked) || 0) + 1)
      }
      if (w.late) t.late++
      t[w.correct === null ? (w.available===0 ? 'paused':'open') : w.correct ? 'first' : w.fixed ? 'fixed' : w.available===0?'paused':'miss']++
    }
  const batches = new Map()
  for (const t of [...totals.values()].sort((a, b) => a.id - b.id)) {
    if (!batches.has(t.batch)) batches.set(t.batch, [])
    batches.get(t.batch).push(t)
  }
  const line = (t, n, of) =>
    info(
      t.label +
        (of > 1 ? ' · 第 ' + n + ' 题' : '') +
        ' · ' +
        t.point +
        ' · 首次答对 ' +
        t.first +
        ' · 已订正 ' +
        t.fixed +
        ' · 待订正 ' +
        t.miss +
        ' · 未交 ' +
        t.open +
        (t.paused ? ' · 路线暂停 '+t.paused : '') +
        (t.late ? ' · 逾期提交 ' + t.late : ''),
    ) +
    (t.picks.size
      ? '<small class="work-picks">' +
        said(t.question) +
        '<br>首次错选：' +
        [...t.picks]
          .sort((a, b) => b[1] - a[1])
          .map(([word, n]) => esc(word) + ' × ' + n)
          .join('，') +
        '</small>'
      : '')
  return batches.size
    ? '<details class="term"><summary>作业统计 · ' +
        batches.size +
        ' 份</summary>' +
        [...batches]
          .sort((a, b) => b[0] - a[0])
          .map(
            ([batch, list]) =>
              '<div class="work-batch">' +
              (list[0].due ? '<small>截止 ' + esc(list[0].due) + '</small>' : '') +
              list.map((t, i) => line(t, i + 1, list.length)).join('') +
              (gid
                ? btn('撤回这份作业', 'withdrawWork(' + gid + ',' + batch + ')', 'link withdraw')
                : '') +
              '</div>',
          )
          .join('') +
        '</details>'
    : ''
}
async function withdrawWork(gid, batch) {
  if (!confirm('撤回后学生不能再作答或订正，关联的巩固练习也会一并撤回。已交的答案仍保留在学生的作业记录里。确定撤回？')) return
  try {
    await mutate('withdraw', { gid, batch }, () => roster(gid))
    notice('作业已撤回')
  } catch (e) {
    notice(e.message)
  }
}

function pollPrevious(gid){
  closeBox()
  duelEpoch=epoch
  return pollGame(gid)
}
