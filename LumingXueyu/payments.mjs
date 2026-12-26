import { generateKeyPairSync, sign, verify } from 'node:crypto'
import { readFileSync } from 'node:fs'
import brand from './assets/brand.js'

const gateway = 'https://openapi-sandbox.dl.alipaydev.com/gateway.do'
const money = (cents) => (cents / 100).toFixed(2)
function requireValid(test, message = '交易验证未通过') {
  if (!test) throw Object.assign(Error(message), { status: 409 })
}
export function cents(value) {
  const m = /^(0|[1-9][0-9]{0,7})(?:\.([0-9]{1,2}))?$/.exec(String(value))
  requireValid(m)
  return Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0'))
}
export function localProvider() {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const issue = (order, op) => {
    const body = JSON.stringify({
      id: order.id,
      op,
      amount: money(order.cents),
      reference: 'local-' + order.id,
    })
    return { body, signature: sign('sha256', Buffer.from(body), privateKey).toString('base64') }
  }
  const confirm = (order, op, event) => {
    requireValid(
      verify('sha256', Buffer.from(event.body), publicKey, Buffer.from(event.signature, 'base64')),
    )
    const data = JSON.parse(event.body)
    requireValid(
      data.id === order.id &&
        data.op === op &&
        cents(data.amount) === order.cents &&
        data.reference === 'local-' + order.id,
    )
    return data.reference
  }
  return {
    mode: 'local',
    issue,
    confirm,
    async transact(o, op) {
      return { reference: confirm(o, op, issue(o, op)) }
    },
  }
}
export function sandboxProvider({ appId, sellerId, notifyUrl }, sdk, qr) {
  const matches = (order, result) =>
    requireValid(
      result.outTradeNo === order.id &&
        typeof result.tradeNo === 'string' &&
        /^\d{8,64}$/.test(result.tradeNo),
    )
  async function execute(method, bizContent, extra = {}) {
    let result
    try {
      result = await sdk.exec('alipay.trade.' + method, { bizContent, ...extra }, { validateSign: true })
    } catch {
      requireValid(false, '沙箱服务暂不可用，请稍后查单')
    }
    requireValid(result.code === '10000', '沙箱未确认交易，请稍后重试')
    return result
  }
  return {
    mode: 'sandbox',
    async transact(o, op, reference) {
      if (op === 'checkout') {
        const r = await execute(
          'precreate',
          {
            outTradeNo: o.id,
            totalAmount: money(o.cents),
            subject:
              brand.zh + '测试' + (o.sku === 'family' ? '家庭' : '个人') + '会员 ' + (o.days || 30) + ' 天',
            timeoutExpress: '15m',
          },
          notifyUrl ? { notifyUrl } : {},
        )
        requireValid(r.outTradeNo === o.id && typeof r.qrCode === 'string' && r.qrCode.length <= 1500)
        return { qr: await qr.toDataURL(r.qrCode, { margin: 2, width: 260 }) }
      }
      if (op === 'pay') {
        const r = await execute('query', { outTradeNo: o.id })
        matches(o, r)
        requireValid(['TRADE_SUCCESS', 'TRADE_FINISHED'].includes(r.tradeStatus), '订单暂未支付')
        requireValid(cents(r.totalAmount) === o.cents)
        return { reference: r.tradeNo }
      }
      requireValid(op === 'refund' && reference)
      const r = await execute('refund', {
        outTradeNo: o.id,
        tradeNo: reference,
        refundAmount: money(o.cents),
        outRequestNo: 'R' + o.id,
      })
      matches(o, r)
      requireValid(reference === r.tradeNo && cents(r.refundFee) === o.cents)
      return { reference }
    },
    verifyNotice(body) {
      const params = new URLSearchParams(body),
        notice = Object.fromEntries(params)
      requireValid(
        [...params].length === Object.keys(notice).length &&
          notice.sign_type === 'RSA2' &&
          !!notice.sign,
      )
      requireValid(sdk.checkNotifySignV2(notice))
      requireValid(notice.app_id === appId && notice.seller_id === sellerId)
      requireValid(
        ['TRADE_SUCCESS', 'TRADE_FINISHED'].includes(notice.trade_status) && !notice.refund_fee,
      )
      requireValid(/^[0-9a-f]{48}$/.test(notice.out_trade_no) && /^\d{8,64}$/.test(notice.trade_no))
      return { id: notice.out_trade_no, cents: cents(notice.total_amount), reference: notice.trade_no }
    },
  }
}
export async function provider(env) {
  if (!env.ALIPAY_SANDBOX_CONFIG) return env.TEST_PAY === '1' ? localProvider() : { mode: 'off' }
  if (env.TEST_PAY === '1') throw Error('本地账本与沙箱不能同时启用')
  const conf = JSON.parse(readFileSync(env.ALIPAY_SANDBOX_CONFIG, 'utf8'))
  const { AlipaySdk } = await import('alipay-sdk')
  const { default: qr } = await import('qrcode')
  requireValid(
    conf.privateKey &&
      conf.alipayPublicKey &&
      /^\d{12,24}$/.test(conf.appId) &&
      /^\d{12,24}$/.test(conf.sellerId),
  )
  if (conf.notifyUrl) requireValid(new URL(conf.notifyUrl).protocol === 'https:')
  const sdk = new AlipaySdk({
    appId: conf.appId,
    privateKey: conf.privateKey,
    alipayPublicKey: conf.alipayPublicKey,
    keyType: 'PKCS8',
    signType: 'RSA2',
    gateway,
    timeout: 12000,
  })
  return sandboxProvider(conf, sdk, qr)
}
