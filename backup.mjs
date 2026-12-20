import { resolve } from 'node:path'
import { snapshot } from './snapshot.mjs'
process.umask(0o077)
const [op, file, extra] = process.argv.slice(2)
const live = resolve(process.env.DATA || 'data', 'island.db')
try {
  if (!['backup', 'restore', 'check', 'drill'].includes(op) || !file || extra)
    throw Error('使用 node backup.mjs backup|check|drill|restore 文件路径')
  const report = await snapshot(op, op === 'backup' ? live : file, op === 'backup' ? file : live)
  console.log(JSON.stringify(report))
  if (Object.values(report.review).some((x) => x > 0))
    console.error('请核对 review 中的未决业务和账目差异。此操作不会发起支付、退款或模型请求。')
  if (op === 'restore')
    console.error(
      '已恢复到新目录。旧凭证与家长敏感授权已清理。请先核对账号状态、离校记录、家庭关系、删除请求和订单，再恢复对外服务。',
    )
} catch (error) {
  console.error(
    '操作失败。' +
      (error.code ? '请检查源文件、目录权限和本机存储。错误码 ' + error.code : error.message),
  )
  process.exitCode = 1
}
