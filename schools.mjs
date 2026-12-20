// Class membership and paid school benefits are intentionally separate.
export function schoolPlans({ one, rows, run, tx, day, now, check, audit }) {
  const seats = (owner) =>
    one(
      `SELECT count(DISTINCT l.child) n
     FROM groupset g JOIN links l ON l.kind='class' AND l.owner=g.id
     JOIN school_terms t ON t.gid=g.id AND t.student=l.child
     WHERE g.owner=? AND l.licensed=1 AND (t.through IS NULL OR t.through>=?)`,
      owner,
      day(),
    ).n
  const current = (owner) => {
    const c = one(
      'SELECT capacity,through,enabled,revision FROM latest_contract WHERE owner=?',
      owner,
    ) || { capacity: null, through: null, enabled: 1, revision: 0 }
    const used = seats(owner)
    return {
      ...c,
      enabled: !!c.enabled,
      active: !!c.enabled && (!c.through || c.through >= day()),
      used,
      remaining: c.capacity === null ? null : Math.max(0, c.capacity - used),
    }
  }
  const detail = (id, role, owner) => {
    check(role === 'admin' || (role === 'school' && owner === id))
    const school = one("SELECT id,login,active FROM users WHERE id=? AND role='school'", owner)
    check(school, '找不到学校账号', 404)
    return {
      school,
      plan: current(owner),
      today: day(),
      history:
        role === 'admin'
          ? rows(
              'SELECT revision,capacity,through,enabled,actor,changed FROM school_contracts WHERE owner=? ORDER BY revision DESC LIMIT 20',
              owner,
            )
          : [],
    }
  }
  const configure = (me, p) =>
    tx(() => {
      check(me.role === 'admin')
      const { capacity, through, enabled, revision, target } = p
      check(Number.isSafeInteger(target) && target > 0, '学校编号无效', 400)
      const { plan, school } = detail(me.id, me.role, target)
      check(revision === plan.revision, '学校方案已更新，请重新查看', 409)
      check(
        typeof enabled === 'boolean' &&
          (capacity === null || (Number.isSafeInteger(capacity) && capacity >= 1 && capacity <= 100000)),
        '请填写 1 至 100000 个名额或选择不限名额',
        400,
      )
      check(
        through === null ||
          (typeof through === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(through) &&
            Number.isFinite(Date.parse(through)) &&
            new Date(through).toISOString().slice(0, 10) === through &&
            (!enabled || through >= day())),
        '请设置正确的学校截止日',
        400,
      )
      check(!enabled || school.active, '学校账号已停用', 409)
      check(
        capacity === null || capacity >= plan.used,
        '已有 ' + plan.used + ' 人占用名额，请先回收部分授权',
        409,
      )
      if (plan.enabled === enabled && plan.capacity === capacity && plan.through === through)
        return { revision }
      run(
        'INSERT INTO school_contracts VALUES(?,?,?,?,?,?,?)',
        target,
        revision + 1,
        capacity,
        through,
        Number(enabled),
        me.id,
        now(),
      )
      audit(
        me.id,
        'schoolPlan',
        JSON.stringify({ owner: target, revision: revision + 1, capacity, through, enabled }),
      )
      return { revision: revision + 1 }
    })
  function checkGrant(owner, p) {
    const plan = current(owner)
    if (p.grant) {
      check(plan.active, '学校会员方案已暂停或到期，请联系平台管理员', 409)
      check((p.planRevision ?? 0) === plan.revision, '学校方案发生变化，请刷新班级再授权', 409)
    }
    return plan
  }
  function checkSeats(owner, plan) {
    if (plan.capacity === null) return
    const used = seats(owner)
    check(
      used <= plan.capacity,
      '本次授权超过学校名额，尚余 ' + plan.remaining + ' 个。整批未变更。',
      409,
    )
  }
  const benefits = (id) =>
    rows(
      `SELECT s.gid,s.label,
      CASE WHEN c.through IS NOT NULL AND (s.through IS NULL OR c.through<s.through)
      THEN c.through ELSE s.through END AS through
     FROM school_access s JOIN groupset g ON g.id=s.gid LEFT JOIN latest_contract c ON c.owner=g.owner
     WHERE s.child=? AND s.licensed=1 AND coalesce(c.enabled,1)=1
      AND (s.through IS NULL OR s.through>=?) AND (c.through IS NULL OR c.through>=?) ORDER BY s.gid`,
      id,
      day(),
      day(),
    )
  return { current, detail, configure, checkGrant, checkSeats, benefits }
}
