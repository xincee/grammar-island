// The guest profile stays separate. A signed-in profile has a stable server-issued
// namespace. Commit the draft, server snapshot and outstanding request in one write.
const ls = localStorage,
  read = (k) => JSON.parse(ls[k] || 'null'),
  write = (k, v) => (ls[k] = JSON.stringify(v)),
  keygen = () => Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),
  file = location.protocol === 'file:',
  serviceOrigin = () => (file ? ls.server || '' : location.origin)
let account = read('identity'),
  sessionKey = ls.ticket,
  cache = {},
  running = null,
  debounce,
  retryCount = 0,
  lastSeen,
  failure = '',
  authenticating = false
const validSpace = (space) => typeof space === 'string' && /^[0-9a-f]{32}$/.test(space)
// An imported, local-only copy has its own namespace. Pin the slot for this
// document so old async callbacks can never start writing to a newly opened guest.
const guestSlotPattern=/^visitor-[0-9]{1,10}(?:-[0-9]{1,10}){3}$/
function selectedGuest(){
  const slot=ls.getItem('guestSlot')
  return slot&&guestSlotPattern.test(slot)&&ls.getItem(slot)!==null?slot:'progress'
}
const guestSlot=selectedGuest()
const guestClaim=guestSlot==='progress'?'claimed':guestSlot+'|claimed'
const storageKey = (user = account) =>
  user ? ['island', user.service, user.id, user.space || 'upgrade-' + user.login].join('|') : guestSlot
const record = () => read(storageKey()) || {}
const courseKey = () => storageKey() + '|courses'
function sessionCurrent() {
  return sessionKey === ls.ticket && (account ? account.service === serviceOrigin() : guestSlot===selectedGuest())
}
function clearSyncedCache(erased=false) {
  if(!account || !sessionCurrent())return
  const key=storageKey()
  if(!erased){
    const r=record()
    if(r.pending || !same(r.draft,r.base?.body))return
  }
  for(const name of Object.keys(ls)){
    if(name===key || name.startsWith(key+'|'))ls.removeItem(name)
  }
}
function forgetIdentity() {
  clearTimeout(debounce)
  window.IslandReminder?.setMinute(-1)
  delete ls.ticket
  delete ls.identity
  account = null
  sessionKey = undefined
}
function restoreIdentity() {
  if (!account && !sessionKey) return
  if (!account || !sessionKey || (account.service && account.service !== serviceOrigin())) {
    forgetIdentity()
    return
  }
  if (account.service) return
  // Only the active pre-v0.25 identity can claim its old id-only local cache.
  account.service = serviceOrigin()
  const k = 'learner' + account.id
  if (!ls[storageKey()] && ls[k]) {
    write(storageKey(), { draft: read(k), base: read(k + 'base'), pending: read(k + 'baserequest') })
    if (ls.courses) write(courseKey(), read('courses'))
  }
  write('identity', account)
  for (const key of [k, k + 'base', k + 'baserequest', 'courses', 'pending']) delete ls[key]
}
restoreIdentity()
async function requestAPI(op, p, token, root) {
  if (file && (!root || !root.startsWith('https://') || new URL(root).origin !== root))
    throw Error('请在云端中心设置 HTTPS 服务地址')
  const response = await fetch(root + '/api', {
    method: 'POST',
    redirect: 'error',
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || '') },
    body: JSON.stringify({ ...p, op }),
    signal: AbortSignal.timeout(['ai', 'runDrill'].includes(op) ? 60000 : 12000),
  })
  const result = await response.json()
  if (!response.ok || result.error)
    throw Object.assign(Error(result.error || '服务暂不可用'), { status: response.status })
  return result
}
async function call(op, p = {}) {
  if (op === 'ai' && hasTutorContact(p.text))
    throw Error('请先移除电话号码、邮箱或社交账号。本次内容尚未发送给 AI 教师。')
  const ticket = sessionKey
  if (!sessionCurrent()) throw Error('登录已变更，请刷新页面')
  try {
    const result = await requestAPI(op, p, ticket, serviceOrigin())
    if (ticket !== sessionKey || !sessionCurrent()) throw Error('登录已变更，请刷新页面')
    return result
  } catch (error) {
    if (error.status === 401 && ticket && ticket === sessionKey && sessionCurrent()) {
      try { clearSyncedCache() } finally { forgetIdentity(); location.reload() }
    }
    throw error
  }
}
function bindProfile(user, info, service, allowUpgrade) {
  if (!validSpace(info.space) || info.user.id !== user.id || info.user.login !== user.login)
    throw Error('请更新' + brand.zh + '服务并重新登录，当前设备的学习记录会保留')
  const next = { ...info.user, service, space: info.space }
  const key = storageKey(next),
    previous = storageKey({ ...next, space: null })
  if (allowUpgrade && !ls[key] && ls[previous]) {
    write(key, read(previous))
    delete ls[previous]
    delete ls[previous + '|courses']
  }
  write(key + '|courses', info.lessons)
  return next
}
async function authenticate(action, p, form) {
  if (authenticating || account) return
  if (file && !SchoolConnection.approved(form)) throw Error('地址已更新，请重新确认登录服务。')
  authenticating = true
  const service = serviceOrigin()
  let token
  try {
    const x = await requestAPI(action, { ...p, accept: !!p.accept, minor: !p.adult }, null, service)
    token = x.token
    if (form && !form.isConnected) return
    const r = await requestAPI('me', {}, token, service)
    if (form && !form.isConnected) return
    if (service !== serviceOrigin() || (file && service!==SchoolConnection.current()) || ls.ticket || account || guestSlot!==selectedGuest())
      throw Error('登录已变更，请重新打开云端中心')
    const next = bindProfile(x.user, r, service, action === 'login')
    const k = storageKey(next)
    let claimed = false
    if (!ls[k]) {
      if (r.state.body) write(k, { draft: r.state.body, base: r.state, lastOk: Date.now() })
      else if (next.role==='student' && read(guestSlot) && !ls[guestClaim] &&
        confirm('要把当前游客“'+String(read(guestSlot).name||'小岛主')+'”的学习记录和自建题目复制到这个空账号吗？文件中的会员、付款和登录信息不会导入。')) {
        write(k, { draft: read(guestSlot) })
        claimed = true
      }
    }
    write('identity', next)
    sessionKey = ls.ticket = token
    account = next
    token = null
    if (claimed) ls[guestClaim] = next.id
    cache = r
    await init()
    queueSync()
    refreshWork()
    if (location.hash === '#admin' && account.role === 'admin') return panel()
    studyPreview = false
    if (staffAccount()) go(0)
    if (u.age == null && !staffAccount()) choose()
    else notice('欢迎，' + account.login)
  } finally {
    authenticating = false
    if (token) requestAPI('logout', {}, token, service).catch(() => {})
  }
}
function readDraft() {
  const draft = account ? record().draft : read(guestSlot)
  lastSeen = structuredClone(draft)
  return draft
}
function saveDraft(data) {
  if (!sessionCurrent()) throw Error('登录已变更，请刷新页面')
  if (!account) {
    write(guestSlot, data)
    return
  }
  const current = record()
  if (current.draft && lastSeen && !same(lastSeen, current.draft)) {
    const previous=studyPath()
    data = merge(lastSeen, data, current.draft)
    u = data
    all = visibleLessons()
    refreshReadingRoute(previous)
  }
  write(storageKey(), { ...current, draft: data })
  lastSeen = structuredClone(data)
  failure = ''
  queueSync()
  renderSync()
}
// A second device may change the study route while a local reader or quiz is open.
// A routine sync receipt for the same account must leave its controls usable.
function refreshReadingRoute(previous){
  if(previous!==studyPath()&&account?.role==='student'){
    clearWorkRoute()
    refreshWork()
    if(dlg.querySelector('.cw-learner')){
      closeBox()
      go(0)
      notice('学习路线已变化，请重新查看班级作业。')
      return true
    }
  }
  if(Coach.routeChanged()||SetPractice.changed())return true
  const calendar=main.querySelector('.trail-board')
  const echoBoard=main.querySelector('.echo-library')
  const listening=shadowTake || dlg.querySelector('.mi-desk,.listen-tools')
  if(!calendar&&!echoBoard&&!echoActive&&!listening&&!main.querySelector('.reader,.read-library,.lens-view,.lens-shelf,.sr-sheet,.sr-hub'))return false
  if(previous!==studyPath()){
    pauseIslandMedia()
    go(0)
    notice('学习路线已在其他设备更改，已回到当前路线。')
    return true
  }
  if(echoBoard){
    echoShelf(echoBoard.querySelector('[data-filter][aria-pressed=true]')?.dataset.filter||'all',true)
    return true
  }
  if(calendar){
    trailPage(calendar.dataset.choice,true)
    return true
  }
  if(readerCurrent(activeReader))readerMarks(activeReader)
  return false
}
function applySyncedProfile(draft) {
  const previous=studyPath()
  const changed = !same(u, draft)
  u = draft
  lastSeen = structuredClone(draft)
  all = visibleLessons()
  if (changed) {
    if(refreshReadingRoute(previous))return
    if (!dlg.open && !insideBack) go(page)
    else goBehind()
  }
}
function syncMessage() {
  const r = record(),
    dirty = r.pending || !same(r.draft, r.base?.body)
  if (running) return '正在同步学习记录…'
  if (!navigator.onLine) return dirty ? '已存本机 · 联网后自动同步' : '当前离线 · 可继续学习'
  if (failure) return failure
  if (dirty) return '已存本机 · 等待同步'
  return r.lastOk
    ? '已同步 · ' +
        new Date(r.lastOk).toLocaleString('zh-CN', {
          month: 'numeric',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
    : '等待首次同步'
}
function syncBadge() {
  return account ? '<small class="sync-state" role="status">' + esc(syncMessage()) + '</small>' : ''
}
function renderSync() {
  if (!account) return
  const label = syncMessage()
  document.querySelectorAll('.sync-state').forEach((el) => (el.textContent = label))
}
function queueSync(delay = 900) {
  clearTimeout(debounce)
  if (!account || !navigator.onLine) return
  debounce = setTimeout(() => sync().catch(() => {}), delay)
}
async function flushDraft() {
  const user = account
  if (!user.space) {
    const info = await call('me')
    if (user !== account) return
    const next = bindProfile(user, info, user.service, true)
    write('identity', next)
    account = next
  }
  const key = storageKey()
  for (let attempt = 0; attempt < 6; attempt++) {
    const current = record()
    if (!current.draft) return
    const base = current.base || { version: 0, body: null }
    if (!current.pending || current.pending.version !== base.version) {
      current.pending = { key: keygen(), version: base.version, body: current.draft }
      write(key, current)
    }
    const pending = current.pending
    let result
    try {
      result = await call('sync', { ...pending, space: account.space })
    } catch (e) {
      // A validation rejection cannot have committed. Keep the draft editable.
      if ([400, 413, 422].includes(e.status) && account && key === storageKey() && sessionCurrent()) {
        const latest = record()
        if (latest.pending?.key === pending.key) write(key, { ...latest, pending: null })
      }
      throw e
    }
    if (!account || key !== storageKey() || !sessionCurrent()) return
    const latest = record()
    // A different tab may already have folded this receipt into the shared draft.
    if (latest.pending?.key !== pending.key) {
      if (latest.draft) applySyncedProfile(latest.draft)
      if (!latest.pending && same(latest.draft, latest.base?.body)) return
      continue
    }
    if (!result.body || !Number.isSafeInteger(result.version)) throw Error('同步回复不完整')
    const common = result.conflict ? base.body || defaultLearner() : pending.body
    const draft = same(latest.draft, common) ? result.body : merge(common, latest.draft, result.body)
    const clean = same(draft, result.body)
    write(key, {
      draft,
      base: { version: result.version, body: result.body },
      lastOk: clean ? Date.now() : latest.lastOk,
    })
    applySyncedProfile(draft)
    if(clean&&pending.body?.age!==base.body?.age){
      refreshWork()
      if(account?.role==='student')refreshCloud()
    }
    if (clean) return
  }
  throw Error('其他设备仍在更新进度')
}
async function sync(manual = false) {
  if (!account) return
  if (running) return running
  if (!navigator.onLine) {
    renderSync()
    if (manual) notice('当前离线，联网后将自动同步')
    throw Error('当前离线')
  }
  clearTimeout(debounce)
  running = flushDraft()
  renderSync()
  try {
    await running
    failure = ''
    retryCount = 0
    if (account && manual) notice('进度已同步')
  } catch (e) {
    const retry = !e.status || e.status >= 500 || e.status === 429
    failure = retry ? '已存本机 · 同步中断，稍后自动重试' : '本机记录尚未同步 · ' + e.message
    if (account && retry) queueSync([3000, 10000, 30000, 120000][Math.min(3, retryCount++)])
    if (manual) notice(failure)
    throw e
  } finally {
    running = null
    renderSync()
  }
}
function lockOffline() {
  if (
    !account ||
    !sessionCurrent() ||
    !confirm(
      '将结束本机登录，保留这次学习进度。同一账号重新登录后会继续同步。云端会话仍需在登录设备中撤销。',
    )
  )
    return
  forgetIdentity()
  location.reload()
}
let checkingTicket
async function verifyCurrentSession(){
  if(!sessionKey || checkingTicket===sessionKey || !account || !navigator.onLine)return
  const ticket=checkingTicket=sessionKey
  try{
    const result=await call('sessionCheck',{safety:account.role==='student'})
    if(result?.safety&&ticket===sessionKey&&sessionCurrent())IslandSafety.update(result.safety)
  }catch{
    // call handles confirmed revocation. A transport error must leave offline work intact.
  }finally{if(checkingTicket===ticket)checkingTicket=undefined}
}
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)void verifyCurrentSession()
})
window.addEventListener('online', () => {
  void verifyCurrentSession()
  retryCount = 0
  renderSync()
  queueSync(250)
})
window.addEventListener('offline', () => {
  clearTimeout(debounce)
  renderSync()
})
window.addEventListener('storage', (e) => {
  if (!sessionCurrent() || e.key === 'server' || e.key === null) {
    location.reload()
    return
  }
  if (account && e.key === storageKey() && e.newValue && typeof u !== 'undefined') {
    const current = record()
    if (current.draft && same(u, lastSeen)) applySyncedProfile(current.draft)
    renderSync()
  }
})
