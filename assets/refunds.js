const refundReason = {
  mistake: '选错套餐',
  repeat: '重复购买',
  unavailable: '功能无法使用',
  changed: '不再需要',
  other: '其他原因',
}
const refundResult = {
  alreadyProvided: '服务已按约提供',
  outsideTerms: '不符合本次退款条件',
  needCheck: '需要先核对订单',
  other: '其他原因',
}
const refundStage = {
  pending: '等待审核',
  declined: '未通过',
  withdrawn: '已撤回',
  processing: '已通过，退款处理中',
  attention: '已通过，等待渠道确认',
  completed: '已退款',
}
const refundMoney = (n) => '¥' + (n / 100).toFixed(2)
const refundDate = (at) => new Date(at + 28800000).toISOString().slice(0, 16).replace('T', ' ')
const refundSelect = (id, list, label) =>
  '<label>' +
  label +
  '<select required id="' +
  id +
  '"><option value="">请选择</option>' +
  Object.entries(list)
    .map(([k, v]) => '<option value="' + k + '">' + v + '</option>')
    .join('') +
  '</select></label>'
function refundActions(o, mode) {
  if (o.mode !== mode) return info('该订单属于其他测试环境')
  if (o.status === 'pending') {
    const detail = info(o.review ? '付款后退款需提交申请，经审核后处理。' : '本地模拟订单支持直接退款。')
    return (
      detail +
      (o.mode === 'sandbox'
        ? btn('显示沙箱二维码', "checkout('" + o.id + "')", 'soft')
        : btn('模拟支付', "payOrder('" + o.id + "','pay')"))
    )
  }
  if (!o.review) return o.status === 'paid' ? btn('模拟退款', "payOrder('" + o.id + "','refund')") : ''
  const r = o.refund
  const desc = r
    ? info(
        '退款申请 #' +
          r.id +
          ' · ' +
          refundStage[r.state] +
          ' · ' +
          refundReason[r.reason] +
          (r.state === 'declined' ? ' · ' + refundResult[r.decision] : '') +
          ' · ' +
          refundDate(r.updated) +
          ' 北京时间',
      )
    : ''
  if (o.status === 'refunded') return desc
  if (!r || ['withdrawn', 'declined'].includes(r.state))
    return (
      desc +
      btn(
        r ? '重新申请退款' : '申请退款',
        "askRefund('" + o.id + "'," + o.cents + ',' + (r?.id || 0) + ')',
        'soft',
      )
    )
  if (r.state === 'pending') return desc + btn('撤回退款申请', 'cancelRefund(' + r.id + ')', 'link')
  return desc + btn('刷新处理进度', 'orders()', 'soft')
}
function askRefund(oid, cents, previous) {
  box(
    '申请全额退款',
    info('订单尾号 ' + oid.slice(-8) + ' · ' + refundMoney(cents) + ' · 测试交易') +
      '<p>审核期间仍可使用有效权益。退款确认后会收回该订单剩余的会员时长，其他续费订单的截止时间会相应前移。家庭会员也会影响共享的孩子。</p>' +
      '<form id="ask-refund">' +
      refundSelect('refund-reason', refundReason, '申请原因') +
      '<button class="primary">提交退款申请</button></form>' +
      btn('返回订单', 'orders()', 'link'),
  )
  const key = keygen()
  $('#ask-refund').onsubmit = async (e) => {
    e.preventDefault()
    await mutate('requestRefund', { key, previous, oid, reason: $('#refund-reason').value }, orders)
    notice('已提交，等待审核')
  }
}
async function cancelRefund(id) {
  if (!confirm('确定撤回本次退款申请？')) return
  await mutate('withdrawRefund', { id }, orders)
  notice('已撤回申请')
}
let refundView
async function refundList(filter = 'open', page = 0, query = '') {
  const x = await call('refundQueue', { filter, page, query })
  refundView = { ...x, query, filter }
  const role = account.role
  const summary =
    x.mode === 'local' ? '本地签名模拟' : x.mode === 'sandbox' ? '支付宝沙箱' : '测试支付已关闭'
  const options = { open: '待处理', closed: '已结束', all: '全部' }
  box(
    '退款审核',
    '<div class="refund-desk">' +
      '<div class="refund-score"><small>' +
      summary +
      ' · 待处理 ' +
      x.stats.open +
      ' 笔</small><strong>' +
      refundMoney(x.stats.cents) +
      '</strong><span>待核对 ' +
      x.stats.attention +
      ' 笔 · 北京时间</span></div>' +
      (x.mode !== 'off' ? btn('核对订单与账本', 'checkLedger()', 'soft') : '') +
      (role === 'admin' && x.mode === 'local'
        ? btn(
            '新订单退款方式 · ' + (x.policy.required ? '人工审核' : '直接模拟退款'),
            'changeRefundPolicy()',
            'soft',
          )
        : '') +
      '<form id="refund-search" class="row"><label class="grow">查找申请<input type="search" name="query" placeholder="申请编号或订单尾号" maxlength="64" value="' +
      esc(query) +
      '"></label><button class="soft">搜索</button></form>' +
      '<div class="refund-filters">' +
      Object.entries(options)
        .map(([k, v]) =>
          btn(v, "refundList('" + k + "',0,refundView.query)", k === filter ? 'primary' : 'soft'),
        )
        .join('') +
      '</div>' +
      '<div class="row"><small>共 ' +
      x.count +
      ' 笔 · 第 ' +
      (x.page + 1) +
      ' 页</small>' +
      btn('刷新', 'refreshRefunds()', 'link') +
      '</div>' +
      (x.items
        .map(
          (r) =>
            '<section class="refund-item"><div class="row"><b>申请 #' +
            r.id +
            '</b><strong>' +
            refundMoney(r.cents) +
            '</strong></div><small>' +
            refundDate(r.created) +
            ' · ' +
            (r.sku === 'family' ? '家庭' : '个人') +
            '会员 · 尾号 ' +
            esc(r.oid.slice(-8)) +
            '</small><p>' +
            refundReason[r.reason] +
            ' · ' +
            refundStage[r.state] +
            '</p>' +
            btn(
              r.state === 'pending' && r.uid !== account.id
                ? '审核申请'
                : r.canRetry
                  ? '核对退款'
                  : '查看记录',
              'refundReview(' + r.id + ')',
              'soft',
            ) +
            '</section>',
        )
        .join('') || info('当前筛选下没有退款申请')) +
      '<div class="row">' +
      (x.page ? btn('上一页', 'refreshRefunds(-1)', 'soft') : '') +
      ((x.page + 1) * 20 < x.count ? btn('下一页', 'refreshRefunds(1)', 'soft') : '') +
      '</div>' +
      btn('返回工作台', 'panel()') +
      '</div>',
  )
  $('#refund-search').onsubmit = (e) => {
    e.preventDefault()
    const value = e.currentTarget.elements.query.value.trim()
    if (!/^[a-zA-Z0-9-]{0,64}$/.test(value)) return notice('请用申请编号或订单尾号查找')
    refundList(filter, 0, value)
  }
}
function refreshRefunds(step = 0) {
  return refundList(refundView.filter, refundView.page + step, refundView.query)
}
function changeRefundPolicy() {
  const p = refundView.policy
  box(
    '新订单退款方式',
    info('仅适用于本地测试。已下单的退款方式保持不变。') +
      '<label class="flex"><input id="review-refunds" type="checkbox" ' +
      (p.required ? 'checked' : '') +
      '>新订单需要人工审核</label>' +
      '<p>开启后，购买者先申请退款，再由其他管理员或财务审核。关闭后可直接模拟退款。沙箱订单始终需要审核。</p>' +
      btn('保存退款方式', 'submitRefundPolicy(' + p.revision + ')', 'primary') +
      btn('取消', 'refreshRefunds()'),
  )
}
async function submitRefundPolicy(revision) {
  await mutate(
    'configureRefundPolicy',
    { revision, required: $('#review-refunds').checked },
    refreshRefunds,
  )
  notice('已保存，仅影响新订单')
}
function refundReview(id) {
  const r = refundView.items.find((item) => item.id === id)
  const event = (title, date, desc) =>
    '<li><b>' + title + '</b><small>' + refundDate(date) + '</small><p>' + esc(desc) + '</p></li>'
  const timeline =
    event('提交申请', r.created, refundReason[r.reason]) +
    (r.decided
      ? event(
          (r.state === 'declined' ? '未通过' : '审核通过') + ' · 审核员 #' + r.reviewer,
          r.decided,
          refundResult[r.decision] || '按原支付渠道退回全部金额',
        )
      : '') +
    (r.state === 'withdrawn'
      ? event('已撤回', r.updated, '购买者已撤回申请')
      : r.attempts
        ? event(refundStage[r.state], r.updated, '已发起 ' + r.attempts + ' 次渠道处理')
        : '')
  box(
    '退款申请 #' + r.id,
    info(
      '账户 #' +
        r.uid +
        ' · ' +
        (r.sku === 'family' ? '家庭' : '个人') +
        '会员 · ' +
        refundMoney(r.cents),
    ) +
      '<small class="refund-oid">订单 ' +
      esc(r.oid) +
      '</small><ol class="refund-timeline">' +
      timeline +
      '</ol>' +
      (r.uid === account.id
        ? info('本人订单需交由其他管理员或财务处理。')
        : r.state === 'pending'
          ? btn('通过并全额退款', 'refundAction(' + id + ",'approve')", 'primary') +
            '<form id="decline-refund">' +
            refundSelect('refund-result', refundResult, '不通过时请选择原因') +
            '<button class="bad">不通过</button></form>'
          : r.canRetry
            ? info('退款结果尚未确认。请先核对渠道记录。重试将沿用原退款单号。') +
              btn('沿用原单号重试', 'refundAction(' + id + ",'retry')", 'primary')
            : '') +
      btn('返回审核列表', 'refreshRefunds()'),
  )
  const form = $('#decline-refund')
  if (form)
    form.onsubmit = (e) => {
      e.preventDefault()
      refundAction(id, 'decline')
    }
}
async function refundAction(id, action) {
  const r = refundView.items.find((item) => item.id === id)
  const tip =
    action === 'decline'
      ? '确认不通过本次申请？'
      : (action === 'retry' ? '重试' : '通过') +
        '订单尾号 ' +
        r.oid.slice(-8) +
        ' 的 ' +
        refundMoney(r.cents) +
        ' 全额测试退款？'
  if (!confirm(tip)) return
  const result = await call('decideRefund', {
    id,
    action,
    attempts: r.attempts,
    decision: $('#refund-result')?.value,
  })
  await refreshRefunds()
  notice(refundStage[result.state])
}
async function checkLedger(page = 0) {
  const x = await call('reconcileOrders', { page })
  const issues = {
    premature: '待支付订单已有交易记录',
    missingRef: '缺少交易凭据编号',
    payment: '付款记录或金额异常',
    refund: '退款记录或金额异常',
    unexpected: '账目与订单状态不一致',
  }
  box(
    '核对订单与账本',
    info((x.mode === 'local' ? '本地签名模拟' : '支付宝沙箱') + ' · ' + refundDate(x.at) + ' 北京时间') +
      '<div class="refund-score"><small>订单与账本净额之差</small><strong>' +
      refundMoney(x.expected - x.net) +
      '</strong><span>共 ' +
      x.count +
      ' 笔订单 · ' +
      x.mismatch +
      ' 笔异常</span></div>' +
      info('按订单计算 ' + refundMoney(x.expected) + ' · 按账本计算 ' + refundMoney(x.net)) +
      '<p>仅核对当前测试环境中的订单、交易编号与内部账本。不会修改数据或查询外部渠道账单。</p>' +
      (x.items
        .map(
          (item) =>
            '<section class="refund-item"><b>' +
            issues[item.issue] +
            '</b><small class="refund-oid">' +
            esc(item.id) +
            '</small><p>订单净额 ' +
            refundMoney(item.expected) +
            ' · 账本净额 ' +
            refundMoney(item.net) +
            '</p></section>',
        )
        .join('') || info('本次核对未发现差异')) +
      '<div class="row">' +
      (x.page ? btn('上一页', 'checkLedger(' + (x.page - 1) + ')', 'soft') : '') +
      ((x.page + 1) * 20 < x.mismatch
        ? btn('下一页', 'checkLedger(' + (x.page + 1) + ')', 'soft')
        : '') +
      '</div>' +
      btn('重新核对', 'checkLedger()', 'soft') +
      btn('返回审核列表', 'refreshRefunds()'),
  )
}
