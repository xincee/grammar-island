// Personal profile, relationship visibility and access history. Do not expose a target-user export API.
export function portfolioService({
  one,
  rows,
  run,
  tx,
  now,
  day,
  check,
  audit,
  num,
  state,
  rights,
  recordingAllowed,
  allowedTasks,
  personalOrders,
  personalActions=()=>[],
  personalHours=()=>({}),
  seed,
}) {
  const since = () => new Date(now() + 28800000 - 29 * 86400000).toISOString().slice(0, 10)
  const prune = () => run('DELETE FROM study_views WHERE day<?', since())
  const upsert =
    ' ON CONFLICT(child,viewer,role,scope,gid,day) DO UPDATE SET seen=excluded.seen,reads=study_views.reads+1'
  const read = (viewer, child, scope, gid = 0) =>
    run(
      'INSERT INTO study_views VALUES(?,?,?,?,?,?,?,1)' + upsert,
      child,
      viewer.id,
      viewer.role,
      scope,
      gid,
      day(),
      now(),
    )
  const readClass = (viewer, gid) =>
    run(
      `INSERT INTO study_views(child,viewer,role,scope,gid,day,seen,reads)
    SELECT l.child,?,?,'class',l.owner,?,?,1 FROM links l JOIN users u ON u.id=l.child
      WHERE l.kind='class' AND l.owner=? AND u.active=1` + upsert,
      viewer.id,
      viewer.role,
      day(),
      now(),
      gid,
    )
  function visible(parent, child) {
    return !!one(
      `SELECT 1 FROM family_sharing s JOIN users p ON s.parent=p.id JOIN links l ON l.kind='family' AND l.owner=s.parent AND l.child=s.child
       WHERE s.shared AND p.role='parent' AND p.active AND s.parent=? AND s.child=?`,
      parent,
      child,
    )
  }
  function share(me, p) {
    check(me.role === 'student')
    check(
      typeof p.shared === 'boolean' && typeof p.revision === 'string',
      '请确认要调整的家长和权限',
      400,
    )
    return tx(() => {
      check(
        run(
          `UPDATE family_sharing SET shared=?,revision=lower(hex(randomblob(16)))
        WHERE parent=? AND child=? AND revision=?`,
          Number(p.shared),
          num(p.parent),
          me.id,
          p.revision,
        ).changes === 1,
        '绑定或分享状态已改变，请刷新',
        409,
      )
      audit(me.id, 'summarySharing', p.parent + '/' + Number(p.shared))
      return { shared: p.shared }
    })
  }
  function overview(me) {
    const id = me.id
    const parents = rows(
      `SELECT u.id,u.login,u.active,s.shared,s.revision
      FROM family_sharing s JOIN users u ON s.parent=u.id WHERE s.child=? AND u.role='parent' ORDER BY u.id`,
      id,
    )
    const groups = rows(
      `SELECT g.id,g.label,s.revision,sch.login AS school,sch.active AS active,
      CASE WHEN t.role='teacher' AND t.active=1 THEN t.login ELSE NULL END AS instructor
      FROM school_terms s JOIN groupset g ON g.id=s.gid JOIN users sch ON sch.id=g.owner
      LEFT JOIN users t ON t.id=g.teacher WHERE s.student=? ORDER BY g.id DESC`,
      id,
    )
    const counts = one(
      'SELECT (SELECT count(*) FROM submission WHERE child=?) AS coursework,(SELECT count(*) FROM orders WHERE uid=?) AS orders',
      id,
      id,
    )
    return {
      parents,
      groups,
      counts,
      ai: allowedTasks(me),
      recording: recordingAllowed(me),
      rights: rights(id),
      start: since(),
    }
  }
  function recent(me, p) {
    check(Number.isSafeInteger(p.page) && p.page >= 0 && p.page < 1000000, '页码无效', 400)
    const data = rows(
      `SELECT v.role,v.scope,v.day,v.seen,v.reads,
        CASE WHEN u.role='deleted' THEN NULL ELSE u.login END AS name,g.label
      FROM study_views v JOIN users u ON u.id=v.viewer LEFT JOIN groupset g ON g.id=v.gid
      WHERE v.child=? AND v.day>=? ORDER BY v.seen DESC,v.rowid DESC LIMIT 21 OFFSET ?`,
      me.id,
      since(),
      p.page * 20,
    )
    return { items: data.slice(0, 20), more: data.length > 20, page: p.page, start: since() }
  }
  function download(me) {
    const id = me.id
    return tx(() => {
      const profile = state(id)
      const info = one('SELECT login,created,role,minor FROM users WHERE id=? AND active=1', id)
      check(info, '请重新登录', 401)
      const homework = rows(
        `SELECT w.id AS wid,w.label,w.topic,s.correct,s.retries,s.fixed,e.title AS topicName FROM graded_work s JOIN work w ON w.id=s.wid
        LEFT JOIN work_versions v ON v.wid=w.id LEFT JOIN work_editions e ON e.id=v.edition
        WHERE s.child=? ORDER BY w.id`,
        id,
      ).map(({wid,...r}) => ({ ...r,topicName:r.topicName || seed[r.topic]?.[0] || null,
        feedback:rows('SELECT attempt,message,issued,opened FROM work_feedback WHERE child=? AND wid=? ORDER BY attempt',id,wid) }))
      const orders = personalOrders(id).map(
        ({ id, sku, cents, days, status, created, until, mode, review, refund }) => ({
          id,
          sku,
          cents,
          days,
          status,
          created,
          until,
          mode,
          review,
          refund,
        }),
      )
      const topics = Object.keys(profile.body?.done || {})
        .map(Number)
        .map((topic) => {
          const own = profile.body?.custom?.find((x) => x.id === topic)
          return {
            topic,
            title: seed[topic]?.[0] || own?.v?.[0] || one('SELECT title FROM lessons WHERE id=? AND live=1',topic)?.title || null,
            lastCompleted: profile.body.done[topic],
          }
        })
      const r = rights(id)
      const data = {
        format: 'grammar-island.learning.v1',
        exportedAt: new Date(now()).toISOString(),
        account: info,
        profile,
        topics,
        homework,
        collaborations: rows(
          `SELECT j.script,j.mode,j.goal,s.first,s.last,s.tried,s.completed,s.reply
          FROM crew_seats s JOIN crew_jobs j ON s.job=j.id WHERE s.child=? AND s.first IS NOT NULL ORDER BY j.id`,
          id,
        ),
        orders,
        socialNotices:personalActions(id),
        ...personalHours(me),
        memberships: { personal: r.personal, shared: r.family, ownUntil: r.ownUntil, familyUntil: r.familyUntil, sharingUntil: r.sharingUntil, schoolCount: r.schools.length },
      }
      check(
        Buffer.byteLength(JSON.stringify(data, null, 2)) <= 8 * 1024 * 1024,
        '档案较大，请联系管理员分批处理',
        413,
      )
      audit(id, 'exportPortfolio', profile.version)
      return data
    })
  }
  return { prune, read, readClass, visible, share, overview, recent, download }
}
