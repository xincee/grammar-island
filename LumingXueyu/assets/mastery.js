// 「已掌握」的唯一规则，学生页、家长周报、班级页和服务端共用这一份。
//
// 每个知识点记一本按天的账，存在学习档案的 review[编号] 里：
//   days  { 日期: { r: [当天第一次就答对的题], w: 1 当天答错过, b: 1 拼句一次拼对 / 0 没有 } }
//   seen  { 题: 最近一次看到这道题答案的日期 }
//   old   旧版「已掌握」迁移过来的日期    ever  曾经掌握过    cut  更早的日子已精简
// 状态不单独保存，每次都由这本账算出来。两台设备的账按天合并，答错优先。
//
// 过关：一天里 2 道题第一次就答对，没看提示，当天没有答错。
// 掌握：三个不同的日子过关，间隔至少 1 天和 3 天，第三次还要一次拼对一句。
// 掌握后隔 7、14、30 天各抽查一次。任何时候答错，都从头再来；掌握过的变成「要复习」。
const IslandMastery = (() => {
  const labels = ['未学', '学习中', '已掌握', '要复习']
  const PASSES = 3,
    GAPS = [0, 1, 3],
    CHECKS = [7, 14, 30],
    KEEP = 10
  // 题号顺序固定，服务端作业的第 0、1 种题就是 c0、c1。
  const KEYS = ['c0', 'c1', 'k0', 'k1', 't0', 't1', 'a0', 'a1']
  // 以后加题只会多出新的题号，校验不限定具体是哪几个。
  const isKey = (k) => typeof k==='string' && /^(?:[a-z]\d{1,2}|q[0-9a-f]{16})$/.test(k)
  const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
  const add = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10)
  const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)
  // 每天单独记当时的题量。增加新题，不会追溯取消旧单题课的过关。
  const need = (id,day={},multi=false) => (+id < 1000 || day.t===2 || (multi && !day.r?.length) ? 2 : 1)
  const tracked = (e) => !!e && !!(e.days || e.old || e.ever)
  const max = (a, b) => (!a ? b : !b ? a : a > b ? a : b)
  const min = (a, b) => (!a ? b : !b ? a : a < b ? a : b)

  function fold(id, e = {}) {
    const s = { stage: 0, last: null, checks: 0, ever: !!e.ever, old: false, missed: null, steps: [] }
    let waiting = e.old
    const migrate = () => {
      Object.assign(s, { stage: 0, last: null, checks: 0, ever: true, old: true, steps: [] })
      waiting = null
    }
    for (const day of Object.keys(e.days || {}).sort()) {
      if (waiting && day >= waiting) migrate()
      const { r = [], w, b } = e.days[day]
      if (w) {
        Object.assign(s, { stage: 0, last: null, checks: 0, old: false, missed: day, steps: [day] })
        continue
      }
      if (r.length < need(id,e.days[day])) continue
      if (s.old || s.stage === PASSES - 1) {
        if (b !== 1 || (!s.old && gap(s.last, day) < GAPS[s.stage])) continue
        Object.assign(s, { stage: PASSES, checks: 0, ever: true, old: false, missed: null })
      } else if (s.stage === PASSES) {
        if (s.checks === CHECKS.length || gap(s.last, day) < CHECKS[s.checks]) continue
        s.checks++
      } else {
        if (s.last && gap(s.last, day) < GAPS[s.stage]) continue
        s.stage++
      }
      s.last = day
      s.steps.push(day)
    }
    if (waiting) migrate()
    return s
  }
  function status(profile, id) {
    const e = profile?.review?.[id]
    if (tracked(e)) {
      const s = fold(id, e)
      return s.stage === PASSES ? 2 : s.ever ? 3 : 1
    }
    return profile?.done?.[id] ? 1 : 0
  }
  // 薄弱点 = 要复习的，加上做错过还没掌握的。
  function weak(profile, id) {
    const at = status(profile, id)
    return at === 3 || (at === 1 && !!fold(id, profile.review?.[id]).missed)
  }
  // 下次该考的日子；没有安排时为 null。
  function due(profile, id) {
    const e = profile?.review?.[id]
    if (!tracked(e)) return isDay(e?.due) && e.due < '9999' ? e.due : null
    const s = fold(id, e),
      days = Object.keys(e.days || {}).sort(),
      final = days.at(-1)
    let next
    if (s.old) next = e.old
    else if (s.stage === PASSES) next = s.checks < CHECKS.length ? add(s.last, CHECKS[s.checks]) : null
    else if (s.stage) next = add(s.last, GAPS[s.stage])
    else next = s.missed ? add(s.missed, 1) : final ? add(final, 1) : null
    // 拼句当天没有一次拼对，要换一天。
    if (next && final && needsBuild(id, e, final) && e.days[final].b === 0) next = max(next, add(final, 1))
    return next
  }
  function needsBuild(id, e, day) {
    const s = fold(id, e)
    return s.old || (s.stage === PASSES - 1 && gap(s.last, day) >= GAPS[s.stage])
  }
  // 今天还差什么才算过关；今天已经不可能过关时返回 null。
  function rest(profile, id, day, multi=false) {
    const e = profile?.review?.[id],
      today = e?.days?.[day] || {}
    if (today.w) return null
    const build = tracked(e) && needsBuild(id, e, day)
    if (build && today.b === 0) return null
    return { questions: Math.max(0, need(id,today,multi) - (today.r || []).length), build: build && today.b !== 1 }
  }

  function entry(profile, id) {
    profile.review ??= {}
    return (profile.review[id] ??= {})
  }
  // 只是看到了答案（小测、对战、订正、查了提示），这道题当天再答对不算。
  function see(profile, id, key, day) {
    const e = entry(profile, id)
    e.seen = { ...e.seen, [key]: max(e.seen?.[key], day) }
  }
  function answer(profile, id, key, ok, day, multi=false) {
    const first = profile.review?.[id]?.seen?.[key] !== day
    see(profile, id, key, day)
    const e = entry(profile, id)
    if (!ok || first) {
      const at = ((e.days ??= {})[day] ??= {})
      if (+id>=1000 && multi && !at.r?.length) at.t=2
      if (!ok) at.w = 1
      else at.r = [...new Set([...(at.r || []), key])].sort()
    }
    settle(profile, id)
  }
  function build(profile, id, clean, day) {
    const e = entry(profile, id),
      at = ((e.days ??= {})[day] ??= {})
    if (at.b === undefined) at.b = clean ? 1 : 0
    settle(profile, id)
  }

  function joinDay(a = {}, b = {}) {
    const out = {},
      r = [...new Set([...(a.r || []), ...(b.r || [])])].sort()
    if (r.length) out.r = r
    if (a.t===2 || b.t===2) out.t=2
    if (a.w || b.w) out.w = 1
    const built = [a.b, b.b].filter((x) => x !== undefined)
    if (built.length) out.b = Math.min(...built)
    return out
  }
  // 合并同一知识点的两本账。与先后顺序无关，重复合并结果不变。
  function join(a = {}, b = {}) {
    const out = { ...a, ...b }
    for (const k of ['days', 'seen', 'old', 'ever', 'cut']) delete out[k]
    const cut = max(a.cut, b.cut),
      days = {},
      seen = {}
    for (const day of [...new Set([...Object.keys(a.days || {}), ...Object.keys(b.days || {})])].sort())
      if (!cut || day >= cut || (a.days?.[day] && b.days?.[day])) days[day] = joinDay(a.days?.[day], b.days?.[day])
    for (const key of [...new Set([...Object.keys(a.seen || {}), ...Object.keys(b.seen || {})])].sort())
      seen[key] = max(a.seen?.[key], b.seen?.[key])
    if (Object.keys(days).length) out.days = days
    if (Object.keys(seen).length) out.seen = seen
    const old = min(a.old, b.old)
    if (old && !(cut && old < cut)) out.old = old
    if (a.ever || b.ever) out.ever = 1
    if (cut) out.cut = cut
    return out
  }
  // 日子太多时丢掉不影响结果的：只留最近一次答错之后推进过进度的，和最近几天的。
  function trim(id, e) {
    const days = Object.keys(e.days || {}).sort()
    if (days.length <= KEEP) return
    const s = fold(id, e)
    const keep = new Set([...s.steps, ...days.slice(-3)]),
      failed = days.filter((d) => e.days[d].w).at(-1)
    if (failed) keep.add(failed)
    if (e.old && failed && e.old <= failed) delete e.old
    const cut = [...keep, ...(e.old ? [e.old] : [])].sort()[0]
    if (s.ever) e.ever = 1
    for (const day of days) if (!keep.has(day)) delete e.days[day]
    e.cut = max(e.cut, cut)
  }
  // n、due 和 marks 是给旧版应用看的，由账本推出来。
  function settle(profile, id) {
    const e = profile.review?.[id]
    if (!tracked(e)) return
    trim(id, e)
    const at = fold(id, e)
    // 当天掌握、当天又答错，也要记得掌握过，状态才是「要复习」。
    if (at.stage === PASSES) e.ever = 1
    e.n = at.stage
    e.due = due(profile, id) || '9999-12-31'
    e.lastVariant ??= false
    ;(profile.marks ??= {})[id] = status(profile, id) === 2 ? 2 : 1
  }
  function combine(base, local, remote) {
    const out = { ...remote }
    for (const id of Object.keys(local || {})) {
      const mine = local[id],
        other = remote?.[id]
      if (tracked(mine) || tracked(other) || mine?.seen || other?.seen) out[id] = join(other, mine)
      else if (JSON.stringify(mine) !== JSON.stringify(base?.[id])) out[id] = mine
    }
    for (const id of Object.keys(base || {}))
      if (!local?.[id] && !tracked(remote?.[id]) && !remote?.[id]?.seen) delete out[id]
    return out
  }

  // 接手旧版应用写的档案。旧「已掌握」改成「要复习」；旧版里做错过、还没练稳的记为做错过。
  function adopt(profile, day) {
    if (!profile) return profile
    for (const [id, mark] of Object.entries(profile.marks || {}))
      if (mark === 2 && !tracked(profile.review?.[id])) entry(profile, id).old = day
    for (const x of Object.values(profile.history || {})) {
      if (x.correct || x.m || !['lesson', 'review'].includes(x.source)) continue
      const e = profile.review?.[x.topic]
      if (!tracked(e) && e?.n >= 3 && !profile.errors?.[x.topic]) continue
      const after = Object.keys(e?.days || {})
        .filter((d) => e.days[d].w)
        .sort()
        .at(-1)
      if (!isDay(x.day) || (after && x.day <= after) || (e?.cut && x.day < e.cut)) continue
      ;((entry(profile, x.topic).days ??= {})[x.day] ??= {}).w = 1
    }
    for (const id of Object.keys(profile.review || {})) settle(profile, id)
    return profile
  }
  // 老师作业的第一次作答与自己练习同样算；订正只记「看过答案」。rows 按作答时间排列。
  function homework(profile, rows) {
    const own = {}
    for (const { topic, key, correct, day, attempt, multi } of rows) {
      const cut = profile.review?.[topic]?.cut
      const e = (own[topic] ??= {}),
        mine = profile.review?.[topic],
        // 当天自己练习时已经看过这道题的答案，再交作业答对也不算。
        known = mine?.seen?.[key] === day && !mine.days?.[day]?.r?.includes(key),
        repeated = known || e.seen?.[key] === day
      ;(e.seen ??= {})[key] = day
      if (attempt || (cut && day < cut)) continue
      if (multi && topic>=1000 && !e.days?.[day]?.r?.length) ((e.days ??= {})[day] ??= {}).t=2
      if (!correct) ((e.days ??= {})[day] ??= {}).w = 1
      else if (!repeated) {
        const at = ((e.days ??= {})[day] ??= {})
        at.r = [...new Set([...(at.r || []), key])].sort()
      }
    }
    for (const [topic, e] of Object.entries(own)) {
      ;(profile.review ??= {})[topic] = join(profile.review[topic], e)
      settle(profile, topic)
    }
    return profile
  }
  // 回退到旧版应用前，把从旧「已掌握」迁来、还没重考的标记还原。
  function restoreMarks(profile) {
    for (const [id, e] of Object.entries(profile.review || {})) if (fold(id, e).old) (profile.marks ??= {})[id] = 2
    return profile
  }
  function valid(review) {
    if (review === undefined) return true
    if (!review || typeof review !== 'object' || Array.isArray(review)) return false
    return Object.entries(review).every(([id, e]) => {
      if (!/^\d{1,16}$/.test(id) || !e || typeof e !== 'object' || Array.isArray(e)) return false
      const { days = {}, seen = {}, old, ever, cut } = e
      return (
        [days, seen].every((x) => x && typeof x === 'object' && !Array.isArray(x)) &&
        Object.keys(days).length <= 60 &&
        Object.entries(days).every(
          ([d, x]) =>
            isDay(d) &&
            Number.isFinite(Date.parse(d)) &&
            x &&
            typeof x === 'object' &&
            (x.r === undefined || (Array.isArray(x.r) && x.r.length <= 99 && x.r.every(isKey))) &&
            (x.t===undefined || (+id>=1000 && x.t===2)) &&
            [undefined, 1].includes(x.w) &&
            [undefined, 0, 1].includes(x.b),
        ) &&
        Object.entries(seen).every(([k, d]) => isKey(k) && isDay(d)) &&
        [old, cut].every((d) => d === undefined || (isDay(d) && Number.isFinite(Date.parse(d)))) &&
        [undefined, 1].includes(ever)
      )
    })
  }
  return {
    labels,
    KEYS,
    PASSES,
    CHECKS,
    fold: (profile, id) => fold(id, profile?.review?.[id]),
    status,
    weak,
    due,
    rest,
    see,
    answer,
    build,
    join,
    combine,
    settle,
    adopt,
    homework,
    restoreMarks,
    valid,
  }
})()
if (typeof module !== 'undefined') module.exports = IslandMastery
