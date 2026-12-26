const planState = (plan, active = true) =>
  !active ? '账号已停用' : !plan.enabled ? '已暂停' : !plan.active ? '已到期' : '生效中'
function seatCard(plan, active = true) {
  const amount = plan.capacity === null ? '不限名额' : plan.capacity + ' 个名额'
  return (
    '<div class="seat-card"><div class="row"><b>学校会员</b><small>' +
    planState(plan, active) +
    '</small></div>' +
    '<div class="seat-count"><b>' +
    plan.used +
    '</b> 人占用 · ' +
    amount +
    '</div>' +
    (plan.capacity !== null
      ? '<progress aria-label="使用名额" value="' +
        plan.used +
        '" max="' +
        plan.capacity +
        '"></progress><small>还可分配 ' +
        (active && plan.active ? plan.remaining : 0) +
        ' 个名额</small>'
      : '') +
    '<small>' +
    (plan.through ? '方案截止日 ' + esc(plan.through) + '（北京时间）' : '方案未设置截止日') +
    '</small></div>'
  )
}
async function schoolList(page = 0, query = '') {
  const data = await call('schools', { page, query })
  const nav = (delta) =>
    'schoolList(' + (data.page + delta) + ",document.getElementById('school-search').defaultValue)"
  box(
    '学校授权方案',
    '<form onsubmit="event.preventDefault();schoolList(0,this.elements.query.value)"><label>学校账号或编号<input id="school-search" name="query" maxlength="32" value="' +
      esc(query) +
      '"></label><button class="soft">搜索学校</button></form>' +
      '<small>共 ' +
      data.count +
      ' 所 · 第 ' +
      (data.page + 1) +
      ' 页</small>' +
      (data.items
        .map((item) =>
          btn(
            '<span><b>' +
              esc(item.login) +
              ' · #' +
              item.id +
              '</b><small>' +
              planState(item.plan, item.active) +
              ' · 已占 ' +
              item.plan.used +
              ' / ' +
              (item.plan.capacity ?? '不限') +
              '</small></span>' +
              icon('next'),
            'schoolEditor(' + item.id + ',true)',
            'school-link',
          ),
        )
        .join('') || info('还没有匹配的学校账号。可从用户与权限分配学校管理员角色。')) +
      (data.page ? btn('上一页', nav(-1), 'soft') : '') +
      (data.more ? btn('下一页', nav(1), 'soft') : '') +
      btn('用户与权限', 'people()', 'soft') +
      btn('返回工作台', 'panel()', 'link'),
  )
}
async function schoolEditor(target, fromList = false) {
  const r = await call('schoolPlan', { target })
  const { school, plan, history } = r,
    admin = account.role === 'admin'
  const unlimited = plan.capacity === null
  box(
    '学校方案 · ' + school.login,
    seatCard(plan, school.active) +
      info(
        '同一学生在本校多个班级只占一个名额。暂停或到期会暂停学校会员，班级作业、个人和家庭权益不受影响。原名额保留到学生授权到期、回收或离班。',
      ) +
      (admin
        ? '<form id="contract-form"><label class="flex"><input type="checkbox" name="enabled" ' +
          (plan.enabled ? 'checked' : '') +
          '>启用学校会员</label>' +
          '<label>全校名额上限<input name="capacity" required type="number" min="1" max="100000" step="1" value="' +
          (plan.capacity ?? '') +
          '" ' +
          (unlimited ? 'disabled' : '') +
          '></label>' +
          '<label class="flex"><input name="unlimited" type="checkbox" ' +
          (unlimited ? 'checked' : '') +
          ' onchange="this.form.elements.capacity.disabled=this.checked">不限名额</label>' +
          '<label>学校截止日（含当天，留空表示长期）<input type="date" name="through" value="' +
          esc(plan.through || '') +
          '"></label>' +
          '<small>方案恢复后，仍在学生授权期内的名额会恢复权益。学生实际截止日以两个期限中较早的为准。</small>' +
          '<div id="contract-error" role="alert"></div><button class="primary">保存学校方案</button></form>' +
          (history.length
            ? '<details class="term"><summary>最近的方案变更</summary>' +
              history
                .map((h) =>
                  info(
                    '第 ' +
                      h.revision +
                      ' 版 · ' +
                      (h.enabled ? '启用' : '暂停') +
                      ' · ' +
                      (h.capacity === null ? '不限名额' : h.capacity + ' 个名额') +
                      ' · ' +
                      (h.through ? '至 ' + h.through : '长期') +
                      ' · ' +
                      (h.actor ? '管理员 #' + h.actor : '初始设置') +
                      ' · ' +
                      new Date(h.changed).toLocaleString('zh-CN'),
                  ),
                )
                .join('') +
              '</details>'
            : '')
        : '') +
      btn('刷新方案', 'schoolEditor(' + target + ',' + fromList + ')', 'soft') +
      btn('返回', admin ? (fromList ? 'schoolList()' : 'people()') : 'relations()', 'link'),
  )
  if (!admin) return
  const form = $('#contract-form')
  form.onsubmit = async (e) => {
    e.preventDefault()
    const data = new FormData(form),
      enabled = data.has('enabled'),
      capacity = data.has('unlimited') ? null : Number(data.get('capacity')),
      through = data.get('through') || null
    const error = form.querySelector('[role=alert]')
    if (capacity !== null && capacity < plan.used) {
      error.textContent = '已有 ' + plan.used + ' 人占用名额，请先回收部分授权。'
      return
    }
    if (enabled && through && through < r.today) {
      error.textContent = '启用时请选择今天或之后的截止日。'
      return
    }
    const detail = enabled
      ? '启用学校会员，' +
        (capacity === null ? '不限名额' : capacity + ' 个名额') +
        '，' +
        (through ? '至 ' + through : '长期有效')
      : '暂停学校会员，保留已分配名额'
    if (!confirm('为 ' + school.login + ' ' + detail + '。确认保存？')) return
    const submit = form.querySelector('button')
    submit.disabled = true
    try {
      await call('configureSchool', { target, capacity, through, enabled, revision: plan.revision })
      if (!form.isConnected) return
      await schoolEditor(target, fromList)
      notice('学校方案已保存')
    } catch (e) {
      error.textContent = e.message
    } finally {
      submit.disabled = false
    }
  }
}
function rosterSearch() {
  const query = $('#roster-query').value.trim().toLowerCase()
  const filter = $('#roster-kind')?.value
  for (const row of dlg.querySelectorAll('.school-member')) {
    row.hidden = !row.dataset.search.includes(query) || (filter && filter !== row.dataset.state)
    if (row.hidden && row.querySelector('.student')) row.querySelector('.student').checked = false
  }
  rosterCount()
}
function rosterCount() {
  const visible = dlg.querySelectorAll('.school-member:not([hidden])')
  const selected = dlg.querySelectorAll('.student:checked')
  $('#member-count').textContent =
    '当前显示 ' +
    visible.length +
    ' 人' +
    (account.role === 'teacher' ? '' : ' · 已选 ' + selected.length + ' 人')
}
function selectRoster(value) {
  let n = 0
  for (const row of dlg.querySelectorAll('.school-member:not([hidden]) .student')) {
    row.checked = value && n++ < 500
  }
  rosterCount()
  if (n > 500) notice('一次最多选 500 人，请分批操作')
}
function rosterTools(count, teacher) {
  return (
    '<div class="roster-tools"><input id="roster-query" type="search" placeholder="查找学生账号或编号" aria-label="查找学生账号或编号" oninput="rosterSearch()">' +
    '<select id="roster-kind" aria-label="按授权状态筛选" onchange="rosterSearch()"><option value="">全部学生</option><option value="active">会员有效</option><option value="reserved">占用但暂停</option><option value="expired">已到期</option><option value="ordinary">未授权</option></select>' +
    (teacher
      ? ''
      : '<div class="row">' +
        btn('选择当前列表', 'selectRoster(true)', 'soft') +
        btn('清空选择', 'selectRoster(false)', 'link') +
        '</div>') +
    '<small id="member-count" role="status">当前显示 ' +
    count +
    ' 人</small></div>'
  )
}
function memberRow(x, teacher, gid, lazy = false) {
  const state = x.licensed ? 'active' : x.reserved ? 'reserved' : x.through ? 'expired' : 'ordinary'
  const status = x.licensed
    ? x.until
      ? '授权至 ' + x.until
      : '长期授权'
    : x.reserved
      ? '保留名额 · 权益暂停'
      : x.through
        ? '已到期 ' + x.through
        : '普通'
  return (
    '<div class="school-member" data-search="' +
    esc(x.name.toLowerCase() + ' #' + x.id) +
    '" data-state="' +
    state +
    '">' +
    '<label class="flex">' +
    (teacher
      ? ''
      : '<input class="student" data-revision="' +
        esc(x.revision) +
        '" type="checkbox" value="' +
        x.id +
        '" onchange="rosterCount()">') +
    esc(x.name) +
    ' · ' + esc(status) +
    '</label><small>#' +
    x.id +
    (x.reserved && x.until !== x.through
      ? ' · 学生原授权' + (x.through ? '至 ' + x.through : '长期')
      : '') +
    '</small>' +
    (lazy&&x.work.length
      ? '<details class="cw-load" data-member="'+x.id+'"><summary>查看 '+x.work.length+' 道作业题</summary></details>'
      : studentWorkDetail(x)) +
    (teacher ? '' : btn('移出班级', 'leave(' + gid + ',' + x.id + ')', 'bad')) +
    '</div>'
  )
}
// 老师看到的掌握状态和学生、家长是同一本账，只列布置过作业的知识点。旧服务端没有这项。
function studentStates(x) {
  const topics = Object.entries(x.states || {}).filter(([id]) => get(+id))
  if (!topics.length) return ''
  return (
    '<div class="student-states">' +
    topics.map(([id, n]) => '<span>' + esc(get(+id).v[0]) + stateTag(n) + '</span>').join('') +
    '</div>'
  )
}
function classStates(students) {
  const topics = new Map()
  for (const x of students)
    for (const [id, n] of Object.entries(x.states || {})) {
      if (!get(+id)) continue
      if (!topics.has(id)) topics.set(id, [0, 0, 0, 0])
      topics.get(id)[n]++
    }
  if (!topics.size) return ''
  return (
    '<details class="term class-states"><summary>各知识点掌握情况</summary><small>包含学生自己练习的结果。在三个不同的日子都过关才算已掌握，订正不算。</small>' +
    [...topics]
      .map(
        ([id, n]) =>
          '<p><b>' +
          esc(get(+id).v[0]) +
          '</b><small>' +
          [2, 1, 3, 0]
            .filter((k) => n[k])
            .map((k) => IslandMastery.labels[k] + ' ' + n[k] + ' 人')
            .join(' · ') +
          '</small></p>',
      )
      .join('') +
    '</details>'
  )
}
function roleHome() {
  const role = account?.role
  const label = {
    teacher: '教师工作台',
    school: '学校工作台',
    parent: '家庭中心',
    admin: '管理工作台',
    ops: '运营工作台',
    editor: '课程工作台',
    finance: '财务工作台',
  }[role]
  if (!label) return ''
  return btn(
    icon('book') +
      '<span>' +
      label +
      '<small>' +
      esc(account.login) +
      ' · ' +
      roles[role] +
      '</small></span>' +
      icon('next'),
    ['teacher', 'school', 'parent'].includes(role) ? 'relations()' : 'panel()',
    'role-hub',
  )
}

function studentWorkDetail(x){
  return studentStates(x) +
    x.work
      .map((w) =>
        info(
          w.label +
            ' · ' +
            w.point +
            ' · ' +
            (w.available===0 && !w.correct && !w.fixed
              ? '当前学习路线暂停'
              : w.correct === null
              ? '未交'
              : w.correct
                ? '首次答对'
                : w.fixed
                  ? '已订正 · ' + w.retries + ' 次'
                  : '待订正'),
        ),
      )
      .join('')
}
function bindMemberDetail(students){
  const records=new Map(students.map(s=>[s.id,s]))
  for(const panel of dlg.querySelectorAll('.cw-load')){
    panel.ontoggle=()=>{
      if(!panel.isConnected)return
      if(!panel.open){
        panel.querySelector('.cw-detail')?.remove()
        return
      }
      const row=records.get(Number(panel.dataset.member))
      if(!row||panel.querySelector('.cw-detail'))return
      const content=document.createElement('div')
      content.className='cw-detail'
      content.innerHTML=studentWorkDetail(row)
      panel.append(content)
    }
  }
}
