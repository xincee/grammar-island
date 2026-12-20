import { generateKeyPairSync, sign } from 'node:crypto'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import { localProvider, sandboxProvider, cents } from './payments.mjs'
import qr from 'qrcode'
const local = localProvider(),
  sample = { id: 'a'.repeat(48), cents: 1900 },
  payment = local.issue(sample, 'pay')
assert(local.confirm(sample, 'pay', payment))
assert.throws(() => local.confirm(sample, 'refund', payment))
assert.throws(() => local.confirm({ ...sample, cents: 1234 }, 'pay', payment))
assert.throws(() => local.confirm(sample, 'pay', { ...payment, body: payment.body + ' ' }))
for (let invalid of ['1e2', '19.999', '-1', 'NaN', '0.1x']) assert.throws(() => cents(invalid))
console.log('PASS local RSA receipts and exact decimal amounts')
let requests = []
const sdk = {
  async exec(name, p, flags) {
    assert(flags.validateSign)
    requests.push(name)
    assert.equal(p.bizContent.outTradeNo, sample.id)
    return {
      code: '10000',
      outTradeNo: sample.id,
      tradeNo: '123456789',
      qrCode: 'https://example.invalid/qr',
      tradeStatus: 'TRADE_SUCCESS',
      totalAmount: '19.00',
      refundFee: '19.00',
    }
  },
}
const adapter = sandboxProvider({}, sdk, qr)
assert((await adapter.transact(sample, 'checkout')).qr.startsWith('data:image/png;base64,'))
assert.equal((await adapter.transact(sample, 'pay')).reference, '123456789')
assert.equal((await adapter.transact(sample, 'refund', '123456789')).reference, '123456789')
assert.deepEqual(requests, ['alipay.trade.precreate', 'alipay.trade.query', 'alipay.trade.refund'])
console.log('PASS QR, query and refund contract (stub SDK transport)')
const dir = mkdtempSync(tmpdir() + '/island-sandbox-')
const keypair = () =>
  generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  })
const merchant = keypair(),
  service = keypair()
const file = dir + '/keys.json',
  appId = '2021999999999999',
  sellerId = '2088999999999999'
writeFileSync(
  file,
  JSON.stringify({
    appId,
    sellerId,
    privateKey: merchant.privateKey,
    alipayPublicKey: service.publicKey,
  }),
  { mode: 0o600 },
)
const password = 'test-fixture-102'
const server = spawn(process.execPath, ['server.mjs'], {
  env: {
    ...process.env,
    PORT: '0',
    HOST: '127.0.0.1',
    DATA: dir,
    ADMIN_PASSWORD: password,
    TEST_PAY: '0',
    ALIPAY_SANDBOX_CONFIG: file,
  },
  stdio: ['ignore', 'pipe', 'inherit', 'ipc'],
})
try {
  const [{ port }] = await Promise.race([
    once(server, 'message'),
    once(server, 'exit').then(() => {
      throw Error('start failed')
    }),
  ])
  const url = 'http://127.0.0.1:' + port
  let token = ''
  async function api(op, p = {}) {
    let r = await fetch(url + '/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ op, ...p }),
    })
    let x = await r.json()
    assert(r.ok, x.error)
    return x
  }
  token = (await api('login', { login: 'admin', password })).token
  const first = await api('order', { sku: 'personal', key: '1' }),
    adminToken = token
  token = (
    await api('register', { login: 'payparent', password, role: 'parent', minor: false, accept: true })
  ).token
  const second = await api('order', { sku: 'family', key: '2' })
  token = adminToken
  const data = {
    app_id: appId,
    seller_id: sellerId,
    trade_no: '1234567891234',
    out_trade_no: first.id,
    trade_status: 'TRADE_SUCCESS',
    total_amount: '19.00',
    subject: '语法岛测试会员',
  }
  const event = (patch = {}) => {
    const args = { ...data, ...patch }
    const raw = Object.keys(args)
      .sort()
      .map((k) => k + '=' + args[k])
      .join('&')
    const signature = sign('RSA-SHA256', Buffer.from(raw), service.privateKey).toString('base64')
    return new URLSearchParams({ ...args, sign_type: 'RSA2', sign: signature })
  }
  async function notify(body, want) {
    const r = await fetch(url + '/payments/alipay/notify', { method: 'POST', body })
    assert.equal(await r.text(), want)
  }
  const bad = event()
  bad.set('subject', '金额修改')
  await notify(bad, 'failure')
  const duplicate = event()
  duplicate.append('app_id', appId)
  await notify(duplicate, 'failure')
  for (const patch of [
    { total_amount: '19.01' },
    { seller_id: '2088123456789012' },
    { app_id: '2021000011112222' },
    { trade_status: 'WAIT_BUYER_PAY' },
    { out_trade_no: 'b'.repeat(48) },
  ])
    await notify(event(patch), 'failure')
  assert.equal((await api('panel')).metrics.net, 0)
  await Promise.all([notify(event(), 'success'), notify(event(), 'success')])
  await notify(event({ out_trade_no: second.id, total_amount: '39.00' }), 'failure')
  assert.equal((await api('panel')).metrics.net, 1900)
  assert.equal((await api('me')).rights.personal, true)
  console.log(
    'PASS local callback with real SDK signature verification: valid, tampered, wrong amount, merchant, app, status, unknown order, concurrent replay, reused trade number',
  )
} finally {
  server.kill()
  rmSync(dir, { recursive: true, force: true })
}
