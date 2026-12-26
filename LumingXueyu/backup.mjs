import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { snapshot } from './snapshot.mjs'
import { prepareRollback } from './schema-upgrade.mjs'
process.umask(0o077)
const [op, file, extra] = process.argv.slice(2)
const live = resolve(process.env.DATA || 'data', 'island.db')
try {
  if (!['backup', 'restore', 'check', 'drill', 'rollback'].includes(op) || !file || (extra && !(op === 'rollback' && ['8', '9'].includes(extra))))
    throw Error('使用 node backup.mjs backup|check|drill|restore|rollback 文件路径（rollback 后可加 9 或 8）')
  // 回退前强制另存一份当前库，再改版本号。须先停止服务。
  if (op === 'rollback') {
    await snapshot('backup', live, file)
    const db = new DatabaseSync(live, { timeout: 5000 })
    try {
      console.log(JSON.stringify({ operation: op, ...prepareRollback(db, Number(extra || 8)) }))
    } finally {
      db.close()
    }
    process.exit(0)
  }
  const report = await snapshot(op, op === 'backup' ? live : file, op === 'backup' ? file : live)
  console.log(JSON.stringify(report))
  if (Object.values(report.review).some((x) => x > 0))
    console.error('请核对 review 中的未决业务和账目差异。此操作不会发起支付、退款或模型请求。')
  if (op === 'restore')
    console.error(
      '已恢复到新目录。旧会话与家长敏感授权已清理。会员销售与模型请求已暂停。请先核对账号状态、离校记录、家庭关系、删除请求和订单，再恢复对外服务。',
    )
} catch (error) {
  console.error(
    '操作失败。' +
      (error.code ? '请检查源文件、目录权限和本机存储。错误码 ' + error.code : error.message),
  )
  process.exitCode = 1
}
