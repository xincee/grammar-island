// Bind the procedure to each order. No model calls, free-form customer text, or client amounts.
const reasons = ['mistake', 'repeat', 'unavailable', 'changed', 'other']
const declines = ['alreadyProvided', 'outsideTerms', 'needCheck', 'other']
const visible = 'id,reason,state,created,updated,decision,decided'
const active = "('pending','processing','attention')"
const timeout = 60000
export function refundDesk({
  one,
  rows,
  run,
  tx,
  now,
  check,
  audit,
  cfg,
  config,
  readOrder,
  gateway,
  settle,
  num,
  str,
}) {
  const policy = () =>
    gateway.mode === 'local'
      ? cfg('localRefundPolicy', { required: false, revision: 0 })
      : { required: true, revision: 0 }
  function configure(user, p) {
    check(user.role === 'admin' && gateway.mode === 'local')
    return tx(() => {
      check(typeof p.required === 'boolean', '请确认退款方式', 400)
      const previous = policy()
      check(p.revision === previous.revision, '退款方式已更改，请刷新', 409)
      const value = { required: p.required, revision: previous.revision + 1 }
      config('localRefundPolicy', value)
      audit(user.id, 'configureRefundPolicy', JSON.stringify({ previous, value }))
      return value
    })
  }
  function freeze(oid, revision) {
    const x = policy()
    check((revision ?? 0) === x.revision, '退款方式已更改，请重新打开会员与订单', 409)
    run('INSERT INTO refund_terms VALUES(?,?,?)', oid, Number(x.required), x.revision)
  }
  function personal(id) {
    return rows(
      `SELECT o.id,o.sku,o.cents,o.created,o.status,o.until,t.days,t.revision,c.mode,f.required AS review,q.offer,q.due,q.closed,
    r.id AS rid,r.reason,r.state,r.created AS requested,r.updated,r.decision,r.decided
    FROM orders o JOIN order_terms t ON t.oid=o.id JOIN channels c ON c.oid=o.id
    JOIN refund_terms f ON f.oid=o.id JOIN order_checkout q ON q.oid=o.id
    LEFT JOIN refund_requests r ON r.id=(SELECT max(id) FROM refund_requests WHERE oid=o.id)
    WHERE o.uid=? ORDER BY o.created DESC,o.id DESC`,
      id,
    ).map(({ rid, reason, state, requested, updated, decision, decided, ...order }) => ({
      ...order,
      refund: rid ? { id: rid, reason, state, created: requested, updated, decision, decided } : null,
    }))
  }
  function checkMode(o) {
    check(gateway.mode !== 'off' && o.mode === gateway.mode, '订单与当前测试环境不匹配')
    check(o.review === 1, '该订单不使用人工审核', 409)
  }
  function request(user, p) {
    return tx(() => {
      const o = readOrder(str(p.oid))
      check(o && o.uid === user.id && !user.minor)
      checkMode(o)
      const key = str(p.key)
      check(reasons.includes(p.reason), '请选择申请原因', 400)
      const replay = one(
        'SELECT ' + visible + ' FROM refund_requests WHERE oid=? AND client_key=?',
        o.id,
        key,
      )
      if (replay) {
        check(replay.reason === p.reason, '重复申请与原来的原因不同', 409)
        return replay
      }
      check(o.status === 'paid', '该订单无法申请退款', 409)
      const prev = one('SELECT id,state FROM refund_requests WHERE oid=? ORDER BY id DESC LIMIT 1', o.id)
      check(
        (prev?.id || 0) === p.previous && (!prev || ['withdrawn', 'declined'].includes(prev.state)),
        '申请状态已更新，请刷新订单',
        409,
      )
      const at = now()
      const { lastInsertRowid } = run(
        "INSERT INTO refund_requests(oid,client_key,reason,created,state,updated) VALUES(?,?,?,?,'pending',?)",
        o.id,
        key,
        p.reason,
        at,
        at,
      )
      audit(user.id, 'requestRefund', lastInsertRowid)
      return one('SELECT ' + visible + ' FROM refund_requests WHERE id=?', lastInsertRowid)
    })
  }
  function withdraw(user, p) {
    return tx(() => {
      const item = one('SELECT * FROM refund_requests WHERE id=?', num(p.id))
      const o = item && readOrder(item.oid)
      check(o && o.uid === user.id)
      checkMode(o)
      if (item.state === 'withdrawn') return { state: item.state }
      check(item.state === 'pending' && o.status === 'paid', '已开始处理，无法撤回', 409)
      run("UPDATE refund_requests SET state='withdrawn',updated=? WHERE id=?", now(), item.id)
      audit(user.id, 'withdrawRefund', item.id)
      return { state: 'withdrawn' }
    })
  }
  function stats() {
    return one(
      `SELECT count(*) AS open,coalesce(sum(o.cents),0) AS cents,coalesce(sum(r.state='attention' OR (r.state='processing' AND r.updated<=?)),0) AS attention
      FROM refund_requests r JOIN orders o ON o.id=r.oid JOIN channels c ON c.oid=o.id WHERE c.mode=? AND r.state IN ${active}`,
      now() - timeout,
      gateway.mode,
    )
  }
  function queue(user, p) {
    check(['admin', 'finance'].includes(user.role))
    check(
      ['open', 'closed', 'all'].includes(p.filter) &&
        Number.isSafeInteger(p.page) &&
        p.page >= 0 &&
        p.page < 1000000 &&
        typeof p.query === 'string' &&
        /^[a-zA-Z0-9-]{0,64}$/.test(p.query),
      '请检查筛选条件',
      400,
    )
    const cond =
      ` FROM refund_requests r JOIN orders o ON o.id=r.oid JOIN channels c ON c.oid=o.id
       WHERE c.mode=? AND (o.id LIKE ? OR CAST(r.id AS TEXT)=?)` +
      (p.filter === 'all' ? '' : ' AND r.state ' + (p.filter === 'open' ? '' : 'NOT ') + 'IN ' + active)
    const args = [gateway.mode, '%' + p.query, p.query]
    const count = one('SELECT count(*) AS n' + cond, ...args).n
    const page = Math.min(Math.max(0, Math.ceil(count / 20) - 1), p.page)
    const items = rows(
      `SELECT r.id,r.oid,r.state,r.reason,r.created,r.updated,r.reviewer,r.decision,r.decided,r.attempts,o.uid,o.cents,o.sku,o.until` +
        cond +
        ' ORDER BY r.id DESC LIMIT 20 OFFSET ?',
      ...args,
      page * 20,
    )
    return {
      mode: gateway.mode,
      policy: policy(),
      stats: stats(),
      page,
      count,
      items: items.map((r) => ({
        ...r,
        canRetry: r.state === 'attention' || (r.state === 'processing' && r.updated <= now() - timeout),
      })),
    }
  }
  // A durable claim commits before provider I/O. Retrying uses the same merchant request number.
  // After a timeout the desk can never turn an uncertain provider refund into a rejection.
  async function decide(user, p) {
    check(['admin', 'finance'].includes(user.role))
    check(['approve', 'decline', 'retry'].includes(p.action), '请选择处理方式', 400)
    const claimed = tx(() => {
      const item = one('SELECT * FROM refund_requests WHERE id=?', num(p.id))
      const order = item && readOrder(item.oid)
      check(order && order.uid !== user.id, '不能处理自己的申请')
      checkMode(order)
      if (item.state === 'completed' && p.action !== 'decline') return { state: 'completed' }
      if (item.state === 'declined' && p.action === 'decline' && item.decision === p.decision)
        return { state: 'declined' }
      check(order.status === 'paid', '订单无法退款', 409)
      const at = now()
      if (p.action === 'retry') {
        check(
          (item.state === 'attention' ||
            (item.state === 'processing' && item.updated <= at - timeout)) &&
            p.attempts === item.attempts,
          '当前不能重试，请刷新',
          409,
        )
        run(
          "UPDATE refund_requests SET state='processing',attempts=attempts+1,updated=? WHERE id=?",
          at,
          item.id,
        )
        audit(user.id, 'retryRefund', item.id)
      } else {
        check(item.state === 'pending', '该申请已处理，请刷新', 409)
        const reject = p.action === 'decline'
        if (reject) check(declines.includes(p.decision), '请提供处理原因', 400)
        run(
          'UPDATE refund_requests SET state=?,reviewer=?,decision=?,decided=?,updated=?,attempts=? WHERE id=?',
          reject ? 'declined' : 'processing',
          user.id,
          reject ? p.decision : 'approved',
          at,
          at,
          reject ? 0 : 1,
          item.id,
        )
        audit(user.id, reject ? 'declineRefund' : 'approveRefund', item.id)
        if (reject) return { state: 'declined' }
      }
      return { order, id: item.id, attempt: item.attempts + 1 }
    })
    if (!claimed.order) return claimed
    const { order, id, attempt } = claimed
    try {
      const result = await gateway.transact(order, 'refund', order.reference)
      settle(user.id, 'refund', order.id, result.reference, order.cents, id)
      return { state: 'completed' }
    } catch {
      return tx(() => {
        const r = one('SELECT state,attempts FROM refund_requests WHERE id=?', id)
        if (r.state === 'processing' && r.attempts === attempt) {
          run("UPDATE refund_requests SET state='attention',updated=? WHERE id=?", now(), id)
          audit(user.id, 'refundAttention', id)
          return { state: 'attention' }
        }
        return { state: r.state }
      })
    }
  }
  function finish(order, id) {
    // Executed inside the very same transaction as the negative ledger entry.
    if (!order.review) {
      check(order.mode === 'local' && !id)
      return
    }
    check(
      id &&
        run(
          "UPDATE refund_requests SET state='completed',updated=? WHERE id=? AND oid=? AND state IN ('processing','attention') AND decision='approved'",
          now(),
          id,
          order.id,
        ).changes === 1,
      '需要审核通过的申请',
      409,
    )
  }
  function reconcile(user, p) {
    check(['admin', 'finance'].includes(user.role))
    check(gateway.mode !== 'off', '测试支付未启用', 409)
    check(Number.isSafeInteger(p.page) && p.page >= 0 && p.page < 1000000, '页码无效', 400)
    return tx(() => {
      const compared = `WITH totals AS (
        SELECT o.id, o.status, o.cents, c.reference,
          CASE WHEN o.status='paid' THEN o.cents ELSE 0 END expected,
          coalesce(sum(l.cents),0) net,
          coalesce(sum(l.kind='pay' AND l.cents=o.cents),0) paid,
          coalesce(sum(l.kind='refund' AND l.cents=-o.cents),0) refunded,
          count(l.id) entries
        FROM channels c JOIN orders o ON c.oid=o.id LEFT JOIN ledger l ON l.oid=o.id
        WHERE c.mode=? GROUP BY o.id),
      compared AS (SELECT *, CASE
        WHEN status IN ('pending','expired','cancelled') AND entries=0 AND reference IS NULL THEN NULL
        WHEN status IN ('pending','expired','cancelled') THEN 'premature'
        WHEN reference IS NULL OR length(reference)=0 THEN 'missingRef'
        WHEN paid!=1 THEN 'payment'
        WHEN status='refunded' AND refunded!=1 THEN 'refund'
        WHEN status='refunded' AND entries=2 AND net=0 THEN NULL
        WHEN status='paid' AND entries=1 AND net=expected THEN NULL
        ELSE 'unexpected' END AS issue FROM totals)`
      const summary = one(
        compared +
          ` SELECT count(*) AS count,count(issue) AS mismatch,
        coalesce(sum(expected),0) AS expected,coalesce(sum(net),0) AS net FROM compared`,
        gateway.mode,
      )
      const page = Math.min(p.page, Math.max(0, Math.ceil(summary.mismatch / 20) - 1))
      const items = rows(
        compared +
          ' SELECT id,status,cents,expected,net,issue FROM compared WHERE issue IS NOT NULL ORDER BY id LIMIT 20 OFFSET ?',
        gateway.mode,
        page * 20,
      )
      return { mode: gateway.mode, at: now(), ...summary, page, items }
    })
  }
  return {
    policy,
    configure,
    freeze,
    personal,
    request,
    withdraw,
    queue,
    decide,
    finish,
    stats,
    reconcile,
  }
}
