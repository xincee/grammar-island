import { randomInt } from 'node:crypto'
import brand from './assets/brand.js'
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
const ARENA_BEFORE = 136
export const ROUNDS = 5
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
  socialUntil=()=>0,
  restPeriod=()=>null,
  audit,
}) {
  const policy = () => cfg('arena', defaults)
  const since = () => Date.parse(day() + 'T00:00:00+08:00')
  const season = () => day().slice(0, 7)
  const inHours = (rules) => {
    const hour = new Date(now() + 28800000).getUTCHours()
    return hour >= rules.fromHour && hour < rules.toHour
  }
  function allowed(child, rules = policy(), usage = true, started) {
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
    const until=socialUntil(child.id)
    const rest=minor?restPeriod(child,started):null
    const reason = until?'线上匹配暂时停用':!rules.enabled
      ? '线上匹配暂时关闭'
      : !minor
        ? ''
        : !rules.minorLimit
          ? '未成年人线上匹配暂时关闭'
          : !guardians.n
            ? '请先绑定家长，由家长设置每日局数'
            : !cap
              ? '需要所有已绑定家长允许线上匹配'
              : rest?.quiet ? rest.message
              : rest?.interrupted ? '本局经过休息时段，已经结束'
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
      ...(until?{socialHold:true}:{}),
      ...(rest?.quiet?{quietHours:true}:{}),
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
  // Apply a limit reduction within the settings transaction, even between client polls.
  function enforceCap(child, rules) {
    const {used,cap} = allowed(child,rules)
    if (used >= cap) run('DELETE FROM queue WHERE uid=?',child.id)
    if (used > cap) run(
      `UPDATE arena_games SET reason='cancelled' WHERE reason!='cancelled' AND gid IN (
       SELECT id FROM games WHERE (a=? OR b=?) AND (sa IS NULL OR sb IS NULL))`,
      child.id,child.id)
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
    } else if (minorLimit < prev.minorLimit) {
      const affected = rows(`SELECT id,minor FROM users WHERE minor=1 AND id IN (
        SELECT uid FROM queue UNION
        SELECT g.a FROM games g JOIN arena_games s ON s.gid=g.id WHERE (g.sa IS NULL OR g.sb IS NULL) AND s.reason!='cancelled' UNION
        SELECT g.b FROM games g JOIN arena_games s ON s.gid=g.id WHERE (g.sa IS NULL OR g.sb IS NULL) AND s.reason!='cancelled')`)
      for (const child of affected) enforceCap(child,next)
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
      if (p.daily > 0 && p.daily < row.daily) enforceCap(child,policy())
      audit(me.id, 'arenaSet', child.id + '/' + p.daily)
      row = one('SELECT daily,revision FROM family_arena WHERE parent=? AND child=?', me.id, child.id)
    }
    const shared = portfolio.visible(me.id, child.id)
    if (shared) portfolio.read(me, child.id, 'summary')
    const {socialHold,...permission}=allowed(child,policy(),shared)
    if(socialHold)permission.reason='线上匹配暂不可用'
    return {
      name: child.login,
      ...row,
      ...permission,
      maximum: policy().minorLimit,
    }
  }
  function ranking(me) {
    // A minor outside of active permission cannot be identified on the leaderboard.
    if (socialUntil(me.id) || (me.minor && !allowed(me, policy(), false).allowed)) return []
    const board = rows(
      `WITH victories AS (
      SELECT CASE WHEN g.sa>g.sb THEN g.a ELSE g.b END AS player FROM games g
      JOIN arena_games a ON a.gid=g.id AND a.reason='ranked'
      WHERE g.season=? AND g.a>0 AND g.b>0 AND g.sa IS NOT NULL AND g.sb IS NOT NULL AND g.sa<>g.sb)
      SELECT v.player,count(*) AS wins FROM victories v JOIN users u ON u.id=v.player AND u.active=1 AND u.minor=?
      WHERE v.player NOT IN (SELECT target FROM blocks WHERE uid=? UNION SELECT uid FROM blocks WHERE target=?)
      AND (u.minor=0 OR (EXISTS(SELECT 1 FROM family_arena WHERE child=u.id) AND
        NOT EXISTS(SELECT 1 FROM family_arena f JOIN users p ON f.parent=p.id WHERE f.child=u.id AND (f.daily=0 OR p.active=0 OR p.role!='parent'))))
      AND NOT EXISTS(SELECT 1 FROM social_actions x LEFT JOIN social_appeals ap ON ap.aid=x.id
        WHERE x.uid=v.player AND x.hours>0 AND x.until>? AND (ap.decision IS NULL OR ap.decision='uphold'))
      GROUP BY v.player ORDER BY wins DESC,v.player LIMIT 50`,
      season(),
      me.minor,
      me.id,
      me.id,
      now(),
    )
    return board.map((x) => ({ wins: x.wins, mine: x.player === me.id, display: handle(x.player) }))
  }
  function history(me) {
    const items = rows(
      `WITH records AS (
    SELECT g.season,g.id,CASE WHEN g.id IN (SELECT gid FROM friend_games) THEN 'friend' ELSE s.reason END reason,CASE WHEN g.a=? THEN g.sa ELSE g.sb END AS mine,CASE WHEN g.a=? THEN g.sb ELSE g.sa END AS other
    FROM games g JOIN arena_games s ON g.id=s.gid WHERE (g.a=? OR g.b=?) AND s.reason!='cancelled'
     AND g.sa IS NOT NULL AND g.sb IS NOT NULL)
    SELECT season,
    SUM(reason='ranked') AS rated,SUM(reason='ranked' AND mine>other) AS wins,
    SUM(reason='ranked' AND mine=other) AS ties,
    SUM(reason='ranked' AND mine<other) AS losses,
    SUM(reason='friend') AS friendly,SUM(reason='repeat') AS rematches,SUM(reason='virtual') AS virtual,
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
  function friends(me,peer) {
    const other=active(peer)
    return me.role==='student' && !me.minor && other?.role==='student' && !other.minor &&
      me.id!==peer && !socialUntil(me.id) && !socialUntil(peer) && one(`SELECT 1 FROM links a JOIN links b ON b.kind=a.kind AND a.owner=b.child AND a.child=b.owner
      WHERE a.kind='friend' AND a.owner=? AND a.child=? AND NOT EXISTS (
        SELECT 1 FROM blocks WHERE (uid=a.owner AND target=a.child) OR (uid=a.child AND target=a.owner))`,me.id,peer)
  }
  function pairing(me, t, rules, peer) {
    const id = me.id,
      level = Math.floor(countWins(id) / 3)
    run('DELETE FROM queue WHERE seen<?', t - 4500)
    const current=one('SELECT peer FROM friend_wait WHERE uid=?',id)?.peer
    if(current!==peer) run('DELETE FROM queue WHERE uid=?',id)
    if(peer!==undefined)check(friends(me,peer),'仅可与已确认的成年好友练习',403)
    run(
      'INSERT INTO queue VALUES(?,?,?,?) ON CONFLICT(uid) DO UPDATE SET seen=excluded.seen,level=excluded.level',
      id,
      t,
      t,
      level,
    )
    const wait = t - one('SELECT since FROM queue WHERE uid=?', id).since
    if(peer!==undefined){
      run('INSERT OR IGNORE INTO friend_wait(uid,peer) VALUES(?,?)',id,peer)
      if(wait>=60000){
        run('DELETE FROM queue WHERE uid=?',id)
        return {expired:true}
      }
      const ready=one('SELECT 1 FROM friend_wait w JOIN queue q ON q.uid=w.uid WHERE w.uid=? AND w.peer=? AND q.since>?',peer,id,t-60000)
      if(!ready || !allowed(active(peer),rules).allowed) return {waiting:true,wait,friendly:true}
      return startMatch(id,peer,t,rules,true)
    }
    const entries = rows(
      `SELECT u.id,u.minor FROM queue q JOIN users u ON q.uid=u.id WHERE q.uid!=? AND NOT EXISTS (SELECT 1 FROM friend_wait f WHERE f.uid=q.uid) AND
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
    return startMatch(id,b,t,rules,false)
  }
  function startMatch(id,b,t,rules,friendly) {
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
    const reason = friendly ? 'repeat' : !b ? 'virtual' : plays >= rules.pairCap ? 'repeat' : 'ranked'
    // 旧版应用没有 136 以后的课，抽到会退出对局。等学生都升级后，把这个上限去掉。
    const pool = courseIds.filter((x) => x < ARENA_BEFORE),
      topics = Array.from(
        { length: Math.min(ROUNDS, pool.length) },
        () => pool.splice(randomInt(pool.length), 1)[0],
      )
    const gid = run(
      'INSERT INTO games(a,b,q,started,sb,season) VALUES(?,?,?,?,?,?)',
      id,
      b,
      topics[0],
      t,
      // 虚拟对手固定每题 55 分
      b ? null : 55 * topics.length,
      season(),
    ).lastInsertRowid
    run('INSERT INTO arena_games VALUES(?,?,?)', gid, reason, rules.pairCap)
    if(friendly)run('INSERT INTO friend_games(gid) VALUES(?)',gid)
    topics.forEach((topic,n)=>{
      run('INSERT INTO arena_rounds VALUES(?,?,?)',gid,n,topic)
      const v=seed[topic], fields=[v[0],...v.slice(4,9)]
      run('INSERT OR IGNORE INTO arena_editions(title,prompt,answer,alt1,alt2,explanation) VALUES(?,?,?,?,?,?)',...fields)
      const edition=one(`SELECT id FROM arena_editions WHERE title=? AND prompt=? AND answer=?
        AND alt1=? AND alt2=? AND explanation=?`,...fields)
      run('INSERT INTO arena_round_editions VALUES(?,?,?)',gid,n,edition.id)
    })
    return previous(id)
  }
  function gameQuestions(gid){
    return rows(`SELECT r.n,r.q,e.* FROM arena_rounds r
      LEFT JOIN arena_round_editions x ON x.gid=r.gid AND x.n=r.n
      LEFT JOIN arena_editions e ON e.id=x.edition WHERE r.gid=? ORDER BY r.n`,gid)
      .map(r=>({topic:r.q,captured:r.id!=null,v:r.id!=null?
        [r.title,null,null,null,r.prompt,r.answer,r.alt1,r.alt2,r.explanation]:seed[r.q]}))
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
      // 旧客户端只会显示第一题，开新局前提示更新。
      check(p.rounds === true, '请把' + brand.zh + '更新到新版本后再进行真人匹配', 409)
      game = pairing(me,t,rules,p.op==='friendDuel'?num(p.peer):undefined)
      if (game.waiting || game.expired) return game
    }
    const id2 = game.a === id ? game.b : game.a
    const friendly=!!one('SELECT 1 FROM friend_games WHERE gid=?',game.id)
    if(p.op==='friendDuel' && (!friendly || id2!==p.peer)) return {resumeOther:true,id:game.id}
    const voidGame = () => ({ id: game.id, cancelled: true })
    if (game.reason === 'cancelled') return voidGame()
    const finished = game.sa != null && game.sb != null
    if (!finished) {
      // Both clients may have been offline throughout the whole interval.
      const a = allowed(me, rules, false, game.started),
        b = id2 ? allowed(active(id2), rules, false, game.started) : { allowed: true }
      if (
        (friendly && !friends(me,id2)) ||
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
      other = side === 'sa' ? 'sb' : 'sa'
    // 升级前开始的对局没有分题记录，按原来的一题处理。
    const questions=gameQuestions(game.id)
    if(!questions.length) questions.push({topic:game.q,v:seed[game.q],captured:false})
    if(questions.some(x=>!x.v)){
      if(!finished)run("UPDATE arena_games SET reason='cancelled' WHERE gid=?",game.id)
      return voidGame()
    }
    const topics=questions.map(x=>x.topic)
    if (game.sa == null || game.sb == null)
      check(p.rounds === true || topics.length === 1, '请把' + brand.zh + '更新到新版本后再进行真人匹配', 409)
    const answers = (which) =>
      rows('SELECT choice,score,at FROM arena_answers WHERE gid=? AND side=? ORDER BY n', game.id, which[1])
    const record = (which, n, choice, score, at) =>
      run('INSERT INTO arena_answers VALUES(?,?,?,?,?,?)', game.id, which[1], n, choice, score, at)
    // 各自按自己的进度走：上一题交卷后下一题开始计时，超时记 0 分。
    function progress(which) {
      const list = answers(which)
      let start = list.length ? list[list.length - 1].at : game.started
      while (list.length < topics.length && t - start >= 30000) {
        start += 30000
        record(which, list.length, '', 0, start)
        list.push({ choice: '', score: 0, at: start })
      }
      return { list, start }
    }
    let mine = { list: answers(side), start: game.started }
    if (!finished) {
      mine = progress(side)
      const k = mine.list.length
      if (p.gid === game.id && typeof p.answer === 'string' && game[side] == null && k < topics.length) {
        const q = questions[k].v
        // 重发的旧答案带着旧题号，不能落到下一题上。
        check(Number.isInteger(p.round) || (topics.length === 1 && p.round === undefined), '请携带本题题号', 400)
        if (p.round === k + 1 || p.round === undefined) {
          check(q.slice(5,8).includes(p.answer), '请选择当前题目的答案', 400)
          const score =
            p.answer === q[5] ? Math.max(1, 100 - Math.floor(Math.max(0, t - mine.start) / 300)) : 0
          record(side, k, p.answer, score, t)
          mine.list.push({ choice: p.answer, score, at: t })
          mine.start = t
        }
      }
      const total = (list) => list.reduce((n, a) => n + a.score, 0)
      if (mine.list.length === topics.length) game[side] ??= total(mine.list)
      if (id2) {
        const theirs = progress(other)
        if (theirs.list.length === topics.length) game[other] ??= total(theirs.list)
      }
      run('UPDATE games SET sa=?,sb=? WHERE id=?', game.sa, game.sb, game.id)
    }
    const done = game.sa != null && game.sb != null
    const k = Math.min(mine.list.length, topics.length - 1),
      q = questions[k].v
    return {
      id: game.id,
      opponent: id2 ? handle(id2, game.season) : '虚拟对手',
      round: k + 1,
      total: topics.length,
      opponentProgress: id2 ? answers(other).length : null,
      question: q[4],
      options: q.slice(5, 8).sort(),
      score: mine.list.reduce((n, a) => n + a.score, 0),
      seconds:
        game[side] == null ? Math.max(0, Math.ceil((30000 - Math.max(0, t - mine.start)) / 1000)) : 0,
      mine: game[side],
      done,
      reason: friendly?'friend':game.reason,
      cap: game.cap,
      ...(done
        ? {
            human: game.b > 0,
            other: game[other],
            review: topics.map((topic, n) => ({
              topic,
              question: questions[n].v[4],
              answer: questions[n].v[5],
              why: questions[n].v[8],
              picked: mine.list[n]?.choice ?? null,
              score: mine.list[n]?.score ?? null,
            })),
          }
        : {}),
    }
  }
  function reviewLog(me,p) {
    check(p.target===undefined && p.uid===undefined && p.gid===undefined,'只能查看自己的记录',403)
    check(typeof p.missed==='boolean','请选择回顾范围',400)
    const before=p.before===undefined?Number.MAX_SAFE_INTEGER:num(p.before)
    const games=rows(`SELECT g.id,g.started,CASE WHEN g.a=? THEN 'a' ELSE 'b' END side,
        CASE WHEN f.gid IS NULL THEN s.reason ELSE 'friend' END kind
      FROM games g JOIN arena_games s ON g.id=s.gid LEFT JOIN friend_games f ON f.gid=g.id
      WHERE (g.a=? OR g.b=?) AND g.id<? AND s.reason!='cancelled'
        AND g.sa IS NOT NULL AND g.sb IS NOT NULL
        AND EXISTS(SELECT 1 FROM arena_answers a JOIN arena_rounds r ON r.gid=a.gid AND r.n=a.n
          WHERE a.gid=g.id AND a.side=CASE WHEN g.a=? THEN 'a' ELSE 'b' END
          AND (?=0 OR a.score=0))
      ORDER BY g.id DESC LIMIT 6`,me.id,me.id,me.id,before,me.id,+p.missed)
    const items=games.slice(0,5).map(({id,started,side,kind})=>{
      const bank=gameQuestions(id)
      const answers=rows(`SELECT r.n,r.q,a.choice,a.score FROM arena_answers a
        JOIN arena_rounds r ON r.gid=a.gid AND r.n=a.n
        WHERE a.gid=? AND a.side=? ORDER BY r.n`,id,side)
      return {id,started,kind,total:answers.length,right:answers.filter(a=>a.score>0).length,
        questions:answers.filter(a=>!p.missed || !a.score).map(a=>{
          const {v,captured}=bank[a.n]
          return {round:a.n+1,topic:a.q,captured,picked:a.choice,score:a.score,
            ...(v?{title:v[0],question:v[4],options:v.slice(5,8).sort(),answer:v[5],why:v[8]}:{})}
        })}
    })
    return {items,next:games.length>5?items.at(-1).id:null}
  }
  function api(me, p) {
    return tx(() => {
      if (p.op === 'duel' || p.op==='friendDuel') return duel(me, p)
      if (p.op==='arenaReview') return reviewLog(me,p)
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
