async function dailyFinance(days = 7) {
  const data = await call('financeDaily', { days })
  const money = (v) => '¥' + (v / 100).toFixed(2)
  const body = data.rows
    .map(
      (r) =>
        '<tr><td>' +
        r.day +
        '</td><td>' +
        r.count +
        '</td><td>' +
        money(r.paid) +
        '</td><td>' +
        money(r.refund) +
        '</td><td>' +
        money(r.paid - r.refund) +
        '</td></tr>',
    )
    .join('')
  const total = data.rows.reduce((n, r) => n + r.paid - r.refund, 0)
  box(
    '收支日报',
    info(
      '北京时间 · ' +
        (data.mode === 'sandbox' ? '沙箱' : data.mode === 'local' ? '本地模拟' : '支付已关闭') +
        ' · 近 ' +
        days +
        ' 天净额 ' +
        money(total),
    ) +
      '<div class="row">' +
      btn('近 7 天', 'dailyFinance(7)', 'soft') +
      btn('近 30 天', 'dailyFinance(30)', 'soft') +
      '</div>' +
      '<div class="finance-scroll"><table><thead><tr><th>日期</th><th>付款笔数</th><th>支付</th><th>退款</th><th>净额</th></tr></thead><tbody>' +
      body +
      '</tbody></table></div>' +
      '<button id="export-daily" class="soft">导出日报 CSV</button><small id="report-status" role="status"></small>' +
      btn('返回工作台', 'panel()'),
  )
  const owner=storageKey(), active=sessionKey
  $('#export-daily').onclick=()=>{
    if(owner!==storageKey() || active!==sessionKey || !sessionCurrent())return
    const csv='\uFEFF日期,付款笔数,'+TrendKit.channel(data.mode)+'支付分,退款分,净额分\r\n'+data.rows
      .map((r) => [r.day,r.count,r.paid,r.refund,r.paid-r.refund].join(',')).join('\r\n')
    exportAggregate(csv,'Luming-'+data.mode+'-'+data.rows[0].day+'.csv')
  }
}

async function planPanel() {
  const { plans, sales, paymentMode, billingVersion } = await call('me')
  box(
    '会员套餐',
    info((sales.enabled ? '销售已开启' : '销售已暂停') + ' · ' +
      ({local:'本地模拟',sandbox:'支付宝沙箱',off:'未配置测试支付'})[paymentMode]) +
      info('暂停后不能新购或为待支付订单发起付款。已发出的支付请求仍可能完成。查单、退款、学校授权与免费听写继续可用。') +
      (paymentMode === 'off' && !sales.enabled ? '' :
        btn(sales.enabled?'暂停销售':'开启测试销售','changeSales('+(!sales.enabled)+','+sales.revision+')','soft')) +
    (billingVersion===1?btn('周期与订单设置','IslandBilling.settings()','soft'):'')+
    info('修改只影响新订单。待支付订单保留原价和期限，已购权益不变。') +
      Object.entries(plans)
        .map(
          ([sku, p]) =>
            '<section><h3>' +
            (sku === 'family' ? '家庭' : '个人') +
            '会员 · ' +
            (p.enabled ? '已上架' : '已下架') +
            '</h3>' +
            '<form id="plan-' +
            sku +
            '" onsubmit="event.preventDefault();savePlan(this)">' +
            hidden('sku', sku) +
            hidden('revision', p.revision) +
            '<label>售价（元）<input type="number" name="price" value="' +
            (p.cents / 100).toFixed(2) +
            '" required min="0.01" step="0.01" max="10000"></label>' +
            '<label>有效天数<input type="number" name="days" required min="1" max="366" value="' +
            p.days +
            '"></label>' +
            '<label><input type="checkbox" name="enabled" ' +
            (p.enabled ? 'checked' : '') +
            '> 允许新购和续费</label>' +
            '<button class="primary">保存' +
            (sku === 'family' ? '家庭' : '个人') +
            '套餐</button></form></section>',
        )
        .join('') +
      btn('返回工作台', 'panel()'),
  )
}
async function savePlan(f) {
  const p = Object.fromEntries(new FormData(f))
  const cents = Math.round(Number(p.price) * 100)
  if (
    !confirm(
      '确认保存' +
        (p.sku === 'family' ? '家庭' : '个人') +
        '会员设置？新订单 ¥' +
        (cents / 100).toFixed(2) +
        ' / ' +
        p.days +
        ' 天，' +
        (p.enabled ? '上架' : '下架') +
        '。',
    )
  )
    return
  await call('configurePlan', {
    sku: p.sku,
    cents,
    days: Number(p.days),
    enabled: !!p.enabled,
    revision: Number(p.revision),
  })
  await planPanel()
  notice('套餐已保存')
}

async function changeSales(enabled,revision) {
  if (!confirm(enabled?'允许成年账号使用测试支付购买已上架的套餐？':'暂停新订单及待支付订单的付款？')) return
  await mutate('configureSales',{enabled,revision},planPanel)
}
