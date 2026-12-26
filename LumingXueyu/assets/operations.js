function opsRender(data) {
  const { last, busy, retryAfter, seconds } = data
  const label = { local: '本机模拟', sandbox: '沙箱' }[data.mode] || '未启用'
  const row = (name, n) =>
    '<div class="row logline"><span class="grow">' + name + '</span><b>' + esc(String(n)) + '</b></div>'
  const time = seconds < 60 ? '不到 1 分钟' : Math.floor(seconds / 60) + ' 分钟'
  const when = last
    ? new Date(last.at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false }) +
      ' 北京时间'
    : '本库尚无演练结果'
  const lines = last?.ok
    ? '<section><h3>恢复前后数量一致</h3>' +
      row('账号记录 / 学习档案', last.totals.accounts + ' / ' + last.totals.profiles) +
      row('家庭绑定 / 在班关联', last.totals.families + ' / ' + last.totals.enrollments) +
      (last.verifiedTables ? row('已核对内容的数据表',last.verifiedTables)+
        row('副本清除的登录会话',last.removed.session)+
        row('副本清除的 AI 与录音许可',last.removed.family_ai+last.removed.family_recording)+
        info('演练仅修改临时副本。实际恢复后，需重新检查家庭授权、销售开关和平台模型调用上限。') : '') +
      row('作业提交', last.totals.submissions) +
      row('已支付 / 已退款', last.totals.paid + ' / ' + last.totals.refunded) +
      row('收支流水', last.totals.receipts) +
      '</section>' +
      '<section><h3>业务核对</h3>' +
      row('订单与流水不符', last.review.inconsistentOrders) +
      row('找不到订单的流水', last.review.orphanReceipts) +
      row('待支付订单', last.review.payments) +
      row('需核对退款', last.review.refundFollowup) +
      row('等待模型结果', last.review.modelCalls) +
      (last.review.refundFollowup || last.review.orphanReceipts || last.review.inconsistentOrders
        ? info('请核对原始收支记录和退款状态。演练不会重发交易。') +
          btn('打开订单明细', 'financePanel()', 'soft')
        : '') +
      '</section>'
    : last
      ? info('请检查服务器可用空间和数据目录权限，使用备份工具检查完整性。线上数据未被替换。')
      : ''
  box(
    '恢复演练',
    '<div id="recovery-desk" class="stack">' +
      '<section><div class="row head"><h3 class="grow">服务概况</h3><span class="tag">数据库 v' +
      data.version +
      '</span></div>' +
      row('服务运行', time) +
      row('当前排队', data.queued) +
      row('支付环境', label) +
      '</section>' +
      '<div class="stack" role="status"><h3>' +
      (busy ? '正在演练' : !last ? '先试一次恢复' : last.ok ? '最近一次演练通过' : '上次演练未通过') +
      '</h3><small>' +
      esc(when) +
      '</small></div>' +
      info(
        '从当前数据库取一份临时副本，在隔离目录中恢复并核对。完成后删除副本。正式备份需另行保存和验证。',
      ) +
      (busy
        ? ''
        : retryAfter
          ? '<small>刚执行过，' + retryAfter + ' 秒后可刷新再试。</small>'
          : btn('开始恢复演练', 'opsRun(this)', 'primary')) +
      btn('刷新状态', 'opsScreen()', 'soft') +
      lines +
      btn('返回工作台', 'panel()', 'link') +
      '</div>',
  )
}
async function opsScreen() {
  const origin = dlg.querySelector('h2')
  try {
    const data = await call('drillStatus')
    if (dlg.open && origin?.isConnected) opsRender(data)
  } catch (e) {
    notice(e.message)
  }
}
async function opsRun(button) {
  if (button.disabled) return
  button.disabled = true
  button.textContent = '正在核对临时副本…'
  try {
    const data = await call('runDrill')
    if (button.isConnected && dlg.open) opsRender(data)
  } catch (e) {
    if (button.isConnected && dlg.open) {
      button.disabled = false
      button.textContent = '开始恢复演练'
      notice(e.message)
    }
  }
}
