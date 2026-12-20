import { randomInt } from 'node:crypto'
const shores = [
  '晨曦',
  '星湾',
  '晴空',
  '暖阳',
  '碧海',
  '蓝帆',
  '白浪',
  '浅滩',
  '听潮',
  '南风',
  '珊瑚',
  '晚霞',
  '海风',
  '晴湾',
  '月光',
  '小岛',
]
const guests = [
  '海星',
  '海燕',
  '海豚',
  '飞鱼',
  '海龟',
  '白鲸',
  '水獭',
  '海豹',
  '小鹿',
  '白鹭',
  '小熊',
  '海马',
  '海鸥',
  '企鹅',
  '螃蟹',
  '鲸鲨',
]
const newAlias = () =>
  shores[randomInt(shores.length)] +
  guests[randomInt(guests.length)] +
  ' ' +
  String(randomInt(10000)).padStart(4, '0')
// Matchmaking, minimum guardian allowance, rotating pseudonyms and season scoring.
// All decisions are made in the same write transaction as pairing and grading.
const defaults = { enabled: true, minorLimit: 5, fromHour: 0, toHour: 24, pairCap: 3, revision: 0 }
export function arenaService({
  one,
  rows,
  run,
  tx,
  check,
  num,
  day,
  now,
  active,
  cfg,
  config,
  seed,
  courseIds,
  portfolio,
  audit,
}) {
  const policy = () => cfg('arena', defaults)
  const since = () => Date.parse(day() + 'T00:00:00+08:00')
  const season = () => day().slice(0, 7)
  const inHours = (rules) => {
    const hour = new Date(now() + 28800000).getUTCHours()
    return hour >= rules.fromHour && hour < rules.toHour
  }
  function allowed(child, rules = policy(), usage = true) {
    if (!child) return { allowed: false, reason: '账号状态变化' }
    const minor = !!child.minor
    const guardians = minor
      ? one(
          `SELECT count(*) n,min(CASE WHEN p.active AND p.role='parent' AND p.minor=0 THEN coalesce(a.daily,0) ELSE 0 END) daily
    FROM links l JOIN users p ON p.id=l.owner LEFT JOIN family_arena a ON a.parent=l.owner AND a.child=l.child
    WHERE l.kind='family' AND l.child=?`,
          child.id,
        )
      : null
    const cap = minor ? Math.min(guardians.daily || 0, rules.minorLimit) : null
    const used =
      minor && usage
        ? one(
            'SELECT count(*) n FROM games WHERE (a=? OR b=?) AND started>=? AND started<?',
            child.id,
            child.id,
            since(),
            since() + 86400000,
          ).n
        : null
    const reason = !rules.enabled
      ? '线上匹配暂时关闭'
      : !minor
        ? ''
        : !rules.minorLimit
          ? '未成年人线上匹配暂时关闭'
          : !guardians.n
            ? '请先绑定家长，由家长设置每日局数'
            : !cap
              ? '需要所有已绑定家长允许线上匹配'
              : !inHours(rules)
                ? '现在不在开放时段'
                : usage && used >= cap
                  ? '今天的线上局数已用完'
                  : ''
    return {
      minor,
      cap,
      used,
      allowed: !reason,
      reason,
      fromHour: rules.fromHour,
      toHour: rules.toHour,
      pairCap: rules.pairCap,
      day: day(),
    }
  }
  function handle(id, when = season()) {
    const read = () => one('SELECT tag FROM arena_handles WHERE uid=? AND season=?', id, when)?.tag
    let tag = read()
    for (let trial = 0; !tag && trial < 8; trial++) {
      run('INSERT OR IGNORE INTO arena_handles(season,uid,tag) VALUES(?,?,?)', when, id, newAlias())
      tag = read()
    }
    if (!tag) {
      run('INSERT OR IGNORE INTO arena_handles(season,uid) VALUES(?,?)', when, id)
      tag = read()
    }
    return '岛友 ' + (tag || '同行者')
  }
  function blocked(me) {
    return rows('SELECT peer,token FROM arena_blocks WHERE owner=?', me.id).map((b) => ({
      token: b.token,
      display: handle(b.peer),
    }))
  }
  function unblock(me, p) {
    if (typeof p.token === 'string') {
      check(
        run(
          'DELETE FROM blocks WHERE uid=? AND target=(SELECT peer FROM arena_blocks WHERE owner=? AND token=?)',
          me.id,
          me.id,
          p.token,
        ).changes === 1,
        '已更新，请刷新',
        409,
      )
    } else {
      check(!me.minor)
      run('DELETE FROM blocks WHERE uid=? AND target=?', me.id, num(p.target))
    }
    return {}
  }
  function savePolicy(me, p) {
    check(me.role === 'admin')
    const prev = policy()
    check(p.revision === prev.revision, '参数已更新，请重新加载', 409)
    const { enabled, minorLimit, fromHour, toHour, pairCap } = p
    check(
      typeof enabled === 'boolean' &&
        [minorLimit, fromHour, toHour, pairCap].every(Number.isInteger) &&
        minorLimit >= 0 &&
        minorLimit <= 20 &&
        fromHour >= 0 &&
        fromHour < toHour &&
        toHour <= 24 &&
        pairCap >= 1 &&
        pairCap <= 20,
      '请检查开放时段和局数上限',
      400,
    )
    const next = { enabled, minorLimit, fromHour, toHour, pairCap, revision: prev.revision + 1 }
    config('arena', next)
    // Existing pairs retain their scoring terms; permission changes apply straight away.
    if (!enabled) {
      run('DELETE FROM queue')
      run(
        "UPDATE arena_games SET reason='cancelled' WHERE gid IN (SELECT id FROM games WHERE sa IS NULL OR sb IS NULL)",
      )
    } else if (!minorLimit || !inHours(next)) {
      run('DELETE FROM queue WHERE uid IN (SELECT id FROM users WHERE minor=1)')
      run(
        `UPDATE arena_games SET reason='cancelled' WHERE gid IN (SELECT g.id FROM games g JOIN users u ON u.id=g.a WHERE u.minor=1 AND (g.sa IS NULL OR g.sb IS NULL))`,
      )
    }
    audit(me.id, 'arenaPolicy', next.revision)
    return next
  }
  function guardian(me, p) {
    const child = active(num(p.target))
    check(me.role === 'parent' && !me.minor && child?.minor && child.role === 'student')
    let row = one('SELECT daily,revision FROM family_arena WHERE parent=? AND child=?', me.id, child.id)
    check(row)
    if (p.op === 'arenaSet') {
      check(Number.isInteger(p.daily) && p.daily >= 0 && p.daily <= 20, '每日可设置 0 至 20 局', 400)
      check(row.revision === p.revision, '家长绑定或设置已变化，请重新打开', 409)
      run(
        'UPDATE family_arena SET daily=?,revision=lower(hex(randomblob(16))) WHERE parent=? AND child=?',
        p.daily,
        me.id,
        child.id,
      )
      run('DELETE FROM queue WHERE uid=?', child.id)
      audit(me.id, 'arenaSet', child.id + '/' + p.daily)
      row = one('SELECT daily,revision FROM family_arena WHERE parent=? AND child=?', me.id, child.id)
    }
    const shared = portfolio.visible(me.id, child.id)
    if (shared) portfolio.read(me, child.id, 'summary')
    return {
      name: child.login,
      ...row,
      ...allowed(child, policy(), shared),
      maximum: policy().minorLimit,
    }
  }
  function ranking(me) {
    // A minor outside of active permission cannot be identified on the leaderboard.
    if (me.minor && !allowed(me, policy(), false).allowed) return []
    const board = rows(
      `WITH victories AS (
      SELECT CASE WHEN g.sa>g.sb THEN g.a ELSE g.b END AS player FROM games g
      JOIN arena_games a ON a.gid=g.id AND a.reason='ranked'
      WHERE g.season=? AND g.a>0 AND g.b>0 AND g.sa IS NOT NULL AND g.sb IS NOT NULL AND g.sa<>g.sb)
      SELECT v.player,count(*) AS wins FROM victories v JOIN users u ON u.id=v.player AND u.active=1 AND u.minor=?
      WHERE v.player NOT IN (SELECT target FROM blocks WHERE uid=? UNION SELECT uid FROM blocks WHERE target=?)
      AND (u.minor=0 OR (EXISTS(SELECT 1 FROM family_arena WHERE child=u.id) AND
        NOT EXISTS(SELECT 1 FROM family_arena f JOIN users p ON f.parent=p.id WHERE f.child=u.id AND (f.daily=0 OR p.active=0 OR p.role!='parent'))))
      GROUP BY v.player ORDER BY wins DESC,v.player LIMIT 50`,
      season(),
      me.minor,
      me.id,
      me.id,
    )
    return board.map((x) => ({ wins: x.wins, mine: x.player === me.id, display: handle(x.player) }))
  }
  function history(me) {
    const items = rows(
      `WITH records AS (
    SELECT g.season,g.id,s.reason,CASE WHEN g.a=? THEN g.sa ELSE g.sb END AS mine,CASE WHEN g.a=? THEN g.sb ELSE g.sa END AS other
    FROM games g JOIN arena_games s ON g.id=s.gid WHERE (g.a=? OR g.b=?) AND s.reason!='cancelled'
     AND g.sa IS NOT NULL AND g.sb IS NOT NULL)
    SELECT season,
    SUM(reason='ranked') AS rated,SUM(reason='ranked' AND mine>other) AS wins,
    SUM(reason='ranked' AND mine=other) AS ties,
    SUM(reason='ranked' AND mine<other) AS losses,
    SUM(reason='repeat') AS rematches,SUM(reason='virtual') AS virtual,
    SUM(mine>0) AS correct,COUNT(*) AS total
    FROM records GROUP BY season ORDER BY season DESC LIMIT 6`,
      me.id,
      me.id,
      me.id,
      me.id,
    )
    return { current: season(), items }
  }
  function previous(id) {
    return one(
      `SELECT g.*,s.reason,s.cap FROM games g JOIN arena_games s ON s.gid=g.id WHERE g.a=? OR g.b=? ORDER BY g.id DESC LIMIT 1`,
      id,
      id,
    )
  }
  function countWins(id) {
    return one(
      `SELECT count(*) AS n FROM games g JOIN arena_games s ON s.gid=g.id AND s.reason='ranked'
   WHERE (g.a=? AND g.sa>g.sb) OR (g.b=? AND g.sb>g.sa)`,
      id,
      id,
    ).n
  }
  function pairing(me, t, rules) {
    const id = me.id,
      level = Math.floor(countWins(id) / 3)
    run('DELETE FROM queue WHERE seen<?', t - 4500)
    run(
      'INSERT INTO queue VALUES(?,?,?,?) ON CONFLICT(uid) DO UPDATE SET seen=excluded.seen,level=excluded.level',
      id,
      t,
      t,
      level,
    )
    const wait = t - one('SELECT since FROM queue WHERE uid=?', id).since
    const entries = rows(
      `SELECT u.id,u.minor FROM queue q JOIN users u ON q.uid=u.id WHERE q.uid!=? AND
      NOT EXISTS (SELECT 1 FROM blocks bl WHERE (bl.uid=? AND bl.target=q.uid) OR (bl.target=? AND bl.uid=q.uid))
      AND u.active=1 AND u.minor=? AND abs(q.level-?)<=? ORDER BY abs(q.level-?),q.since LIMIT 64`,
      id,
      id,
      id,
      me.minor,
      level,
      wait >= 4000 ? 1 : 0,
      level,
    )
    let b = 0
    for (const candidate of entries) {
      if (allowed(candidate, rules).allowed) {
        b = candidate.id
        break
      }
      run('DELETE FROM queue WHERE uid=?', candidate.id)
    }
    if (!b && wait < 8000) return { waiting: true, wait }
    run('DELETE FROM queue WHERE uid IN (?,?)', id, b)
    const plays = b
      ? one(
          `SELECT count(*) n FROM games g JOIN arena_games s ON s.gid=g.id AND s.reason='ranked'
     WHERE ((g.a=? AND g.b=?) OR (g.b=? AND g.a=?)) AND g.started>=? AND g.started<?`,
          id,
          b,
          b,
          id,
          since(),
          since() + 86400000,
        ).n
      : 0
    const reason = !b ? 'virtual' : plays >= rules.pairCap ? 'repeat' : 'ranked'
    const gid = run(
      'INSERT INTO games(a,b,q,started,sb,season) VALUES(?,?,?,?,?,?)',
      id,
      b,
      courseIds[Math.floor(Math.random() * courseIds.length)],
      t,
      b ? null : 55,
      season(),
    ).lastInsertRowid
    run('INSERT INTO arena_games VALUES(?,?,?)', gid, reason, rules.pairCap)
    return previous(id)
  }
  function duel(me, p) {
    const id = me.id,
      t = now(),
      rules = policy()
    let game = previous(id)
    if (
      game &&
      game.id === p.ack &&
      ((game.sa != null && game.sb != null) || game.reason === 'cancelled')
    )
      game = null
    const permit = allowed(me, rules)
    if (!game) {
      if (!permit.allowed) {
        run('DELETE FROM queue WHERE uid=?', id)
        return { denied: true, ...permit }
      }
      if (p.gid != null) return { expired: true }
      game = pairing(me, t, rules)
      if (game.waiting) return game
    }
    const id2 = game.a === id ? game.b : game.a
    const voidGame = () => ({ id: game.id, cancelled: true })
    if (game.reason === 'cancelled') return voidGame()
    const finished = game.sa != null && game.sb != null
    if (!finished) {
      const a = allowed(me, rules, false),
        b = id2 ? allowed(active(id2), rules, false) : { allowed: true }
      if (
        !a.allowed ||
        !b.allowed ||
        (me.minor && (permit.used > permit.cap || (id2 && allowed(active(id2), rules).used > b.cap))) ||
        (id2 &&
          one(
            'SELECT 1 FROM blocks WHERE (uid=? AND target=?) OR (uid=? AND target=?)',
            id,
            id2,
            id2,
            id,
          ))
      ) {
        run("UPDATE arena_games SET reason='cancelled' WHERE gid=?", game.id)
        return voidGame()
      }
    }
    if (me.minor && !allowed(me, rules, false).allowed) return { denied: true, ...permit }
    const side = game.a === id ? 'sa' : 'sb',
      other = side === 'sa' ? 'sb' : 'sa',
      q = seed[game.q],
      elapsed = Math.max(0, t - game.started)
    if (elapsed >= 30000) {
      game.sa ??= 0
      game.sb ??= 0
    }
    if (p.gid === game.id && typeof p.answer === 'string' && game[side] == null)
      game[side] = p.answer === q[5] ? Math.max(1, 100 - Math.floor(elapsed / 300)) : 0
    if (!finished) run('UPDATE games SET sa=?,sb=? WHERE id=?', game.sa, game.sb, game.id)
    const done = game.sa != null && game.sb != null
    return {
      id: game.id,
      opponent: id2 ? handle(id2, game.season) : '虚拟对手',
      question: q[4],
      options: q.slice(5, 8).sort(),
      seconds: Math.max(0, Math.ceil((30000 - elapsed) / 1000)),
      mine: game[side],
      done,
      reason: game.reason,
      cap: game.cap,
      ...(done ? { human: game.b > 0, other: game[other], answer: q[5], why: q[8], topic: game.q } : {}),
    }
  }
  function api(me, p) {
    return tx(() => {
      if (p.op === 'duel') return duel(me, p)
      if (p.op === 'rank') return ranking(me)
      if (p.op === 'arenaGuard' || p.op === 'arenaSet') return guardian(me, p)
      if (p.op === 'arenaHistory') return history(me)
      if (p.op === 'arenaMine') return { ...allowed(me), season: season(), tag: handle(me.id) }
      if (p.op === 'arenaPolicy') {
        check(me.role === 'admin')
        return policy()
      }
      if (p.op === 'arenaSave') return savePolicy(me, p)
      if (p.op === 'unblock') return unblock(me, p)
      check(false, '操作不存在', 404)
    })
  }
  return { api, blocked }
}
