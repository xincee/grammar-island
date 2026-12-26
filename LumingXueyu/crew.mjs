// Trusted groups only. No chat, uploads, contact search, rewards or public rankings.
import studio from './assets/screenplay.js'
const week = 7 * 86400000
export function crewService({ one, rows, run, tx, check, num, now, active, group, audit, portfolio }) {
  function ending(script, goal) {
    check(Number.isInteger(script) && script >= 0 && script < 36, '请选择片场', 400)
    const m = studio.mission(script)
    check(
      studio.endings(m).some((x) => x.bit === goal),
      '请选择剧本中的结局',
      400,
    )
    return m
  }
  function create(me, p) {
    const { kind, script, mode, goal, key } = p,
      target = num(p.target)
    check(
      (kind === 'family' &&
        me.role === 'parent' &&
        portfolio.visible(me.id, target) &&
        active(target)?.role === 'student') ||
        (kind === 'class' && me.role === 'teacher' && group(target)?.teacher === me.id),
    )
    ending(script, goal)
    check(
      ['words', 'scene'].includes(mode) && typeof key === 'string' && /^[a-zA-Z0-9_-]{12,72}$/.test(key),
      '请重新选择演出方式',
      400,
    )
    const old = one('SELECT * FROM crew_jobs WHERE creator=? AND nonce=?', me.id, key)
    if (old) {
      check(
        old.kind === kind &&
          old.target === target &&
          old.script === script &&
          old.goal === goal &&
          old.mode === mode,
        '请重新发起',
        409,
      )
      check(one('SELECT 1 FROM crew_visible WHERE job=?', old.id), '这次合作已结束', 409)
      return { id: old.id }
    }
    const stamp = now()
    check(
      one(
        `SELECT count(*) AS n FROM crew_jobs j WHERE j.creator=? AND j.kind=? AND j.target=?
     AND j.closed IS NULL AND j.ends>? AND EXISTS(SELECT 1 FROM crew_access a WHERE a.job=j.id)`,
        me.id,
        kind,
        target,
        stamp,
      ).n < 12,
      '进行中的合作已达 12 场，请先收工',
      409,
    )
    const owner = kind === 'family' ? me.id : target
    const id = run(
      'INSERT INTO crew_jobs(creator,kind,target,script,goal,mode,created,ends,nonce) VALUES(?,?,?,?,?,?,?,?,?)',
      me.id,
      kind,
      target,
      script,
      goal,
      mode,
      stamp,
      stamp + week,
      key,
    ).lastInsertRowid
    const n = run(
      `INSERT INTO crew_seats(job,child) SELECT ?,l.child FROM links l JOIN users u ON l.child=u.id
   WHERE l.kind=? AND l.owner=? AND u.role='student' AND u.active=1 AND (?='class' OR l.child=?) LIMIT 501`,
      id,
      kind,
      owner,
      kind,
      target,
    ).changes
    check(n && n <= 500, '请选择有 1 至 500 名学生的班级', 409)
    run(
      'INSERT INTO crew_access(job,child,kind,owner) SELECT job,child,?,? FROM crew_seats WHERE job=?',
      kind,
      owner,
      id,
    )
    audit(me.id, 'crewCreate', id)
    return { id }
  }
  function inbox(me, p) {
    const page = p.page ?? 0
    check(Number.isInteger(page) && page >= 0 && page < 1000000, '页码无效', 400)
    const base = 'j.id,j.kind,j.script,j.mode,j.ends,j.closed'
    const sql =
      me.role === 'student'
        ? `SELECT ${base},s.completed,v.sender AS label,v.job IS NULL AS archival,
      CASE WHEN v.job IS NOT NULL AND j.ends>? AND j.closed IS NULL AND s.completed IS NULL THEN 0 ELSE 1 END AS bucket
      FROM crew_seats s JOIN crew_jobs j ON j.id=s.job LEFT JOIN crew_visible v ON v.job=s.job AND v.child=s.child
      WHERE s.child=? AND (v.job IS NOT NULL OR s.first IS NOT NULL) ORDER BY bucket,j.id DESC`
        : `SELECT ${base},CASE WHEN j.kind='class' THEN v.sender ELSE v.student END AS label,
      CASE WHEN j.ends>? AND j.closed IS NULL THEN 0 ELSE 1 END AS bucket
      FROM crew_jobs j JOIN crew_visible v ON j.id=v.job WHERE j.creator=? GROUP BY j.id ORDER BY bucket,j.id DESC`
    const list = rows(sql + ' LIMIT 21 OFFSET ?', now(), me.id, page * 20)
    return { items: list.slice(0, 20), more: list.length > 20, page }
  }
  function detail(me, j) {
    const base = {
      id: j.id,
      mode: j.mode,
      kind: j.kind,
      ends: j.ends,
      script: j.script,
      goal: j.goal,
      open: !j.closed && j.ends > now(),
    }
    if (me.role === 'student') {
      const s = one(
        `SELECT s.first,s.last,s.tried,s.completed,s.reply,s.reverseDone,v.sender AS label,v.job IS NULL AS archival
       FROM crew_seats s LEFT JOIN crew_visible v ON s.job=v.job AND s.child=v.child WHERE s.job=? AND s.child=? AND
        (v.job IS NOT NULL OR s.first IS NOT NULL)`,
        j.id,
        me.id,
      )
      check(s, '这次合作已结束或暂不可见')
      if (s.archival) {
        base.open = false
        delete s.reverseDone
      }
      return { ...base, ...s }
    }
    check(me.id === j.creator)
    const list = rows(
      `SELECT s.child,s.first,s.completed,s.reply,s.reverseDone,v.student,v.sender FROM crew_visible v JOIN crew_seats s
    ON v.job=s.job AND v.child=s.child WHERE v.job=?`,
      j.id,
    )
    check(list.length, '这次合作已结束或暂不可见')
    const counts = {},
      family = j.kind === 'family'
    let completed = 0,
      started = 0
    for (const s of list) {
      if (s.first !== null) {
        counts[s.first] = (counts[s.first] || 0) + 1
        started++
      }
      if (s.completed) completed++
      portfolio.read(me, s.child, family ? 'summary' : 'class', family ? 0 : j.target)
    }
    const x = list[0]
    return {
      ...base,
      label: family ? x.student : x.sender,
      started,
      completed,
      total: list.length,
      counts,
      ...(family ? { reply: x.reply, reverseDone: x.reverseDone } : {}),
    }
  }
  function attempt(me, j, p) {
    const reverse = me.role === 'parent'
    check(me.role === 'student' || (reverse && me.id === j.creator && j.kind === 'family'))
    const child = reverse ? j.target : me.id
    const s = one(
      `SELECT s.* FROM crew_seats s JOIN crew_visible a ON s.job=a.job AND s.child=a.child
      WHERE s.job=? AND s.child=?`,
      j.id,
      child,
    )
    check(s, '合作权限已变化，请刷新')
    const goal = reverse ? s.reply : j.goal
    check(goal, '对方还未发出回信', 409)
    const m = ending(j.script, goal)
    if (p.op === 'crewReply') {
      check(!reverse && j.kind === 'family' && s.completed)
      ending(j.script, p.goal)
      check(p.goal !== j.goal, '请换一个结局', 400)
      check(!s.reply || p.goal === s.reply, '已发出另一封回信', 409)
      if (!s.reply) run('UPDATE crew_seats SET reply=? WHERE job=? AND child=?', p.goal, j.id, child)
      return { sent: true }
    }
    const pair = [p.a, p.b]
    check(
      pair.every((n, i) => Number.isInteger(n) && n >= 0 && n < m.choices[i].length),
      '选择不完整',
      400,
    )
    const take = studio.direct(m, ...pair)
    const words = reverse ? j.mode === 'scene' : j.mode === 'words'
    check(words || take.valid, '请摆出一个完整画面', 400)
    const code = take.valid ? take.bit : take.bad === 0 ? -1 : p.b >= 2 ? -2 : -3
    const flag = code > 0 ? code : 1 << (5 - code)
    const success = code === goal
    const finished = reverse ? s.reverseDone : s.completed
    if (finished) {
      check(success, '本轮已完成，请刷新', 409)
      return { success, code }
    }
    if (reverse) {
      run(
        'UPDATE crew_seats SET reverseTried=reverseTried|?,reverseDone=? WHERE job=? AND child=?',
        flag,
        success ? now() : null,
        j.id,
        child,
      )
    } else {
      run(
        'UPDATE crew_seats SET first=coalesce(first,?),last=?,tried=tried|?,completed=?,updated=? WHERE job=? AND child=?',
        code,
        code,
        flag,
        success ? now() : null,
        now(),
        j.id,
        child,
      )
    }
    return { success, code }
  }
  return (me, p) =>
    tx(() => {
      check(['student', 'parent', 'teacher'].includes(me.role))
      if (p.op === 'crewCreate') return create(me, p)
      if (p.op === 'crewInbox') return inbox(me, p)
      const j = one('SELECT * FROM crew_jobs WHERE id=?', num(p.id))
      check(j, '合作已结束或暂不可见')
      if (p.op === 'crewDetails') return detail(me, j)
      if (p.op === 'crewClose') {
        check(me.id === j.creator && one('SELECT 1 FROM crew_visible WHERE job=?', j.id))
        if (!j.closed) {
          run('UPDATE crew_jobs SET closed=? WHERE id=?', now(), j.id)
          audit(me.id, 'crewClose', j.id)
        }
        return { closed: true }
      }
      check(['crewReply', 'crewAnswer'].includes(p.op), '未知操作', 400)
      check(!j.closed && now() < j.ends, '本次合作已收工', 409)
      return attempt(me, j, p)
    })
}
