// A backup should be a complete standalone SQLite file, never a partly written target.
// Keep temporary files on the target filesystem. linkSync publishes without replacement.
import { DatabaseSync, backup } from 'node:sqlite'
import {
  chmodSync,
  closeSync,
  fsyncSync,
  linkSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  rmSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { upgrade, schemaVersion } from './schema-upgrade.mjs'

function present(path) {
  try {
    lstatSync(path)
    return true
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}
function vacant(file) {
  for (const extra of ['', '-shm', '-wal', '-journal']) {
    if (present(file + extra)) throw Error('目标或关联日志已存在，请使用空目录或新文件名')
  }
}
function syncFile(file) {
  const fd = openSync(file, 'r')
  try {
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
}
function inspect(db) {
  const get = (query, ...args) => db.prepare(query).get(...args)
  const version = get('PRAGMA user_version').user_version
  if (version < 1 || version > schemaVersion) throw Error('不兼容的数据库版本')
  if (get('PRAGMA integrity_check').integrity_check !== 'ok') throw Error('数据库完整性检查失败')
  if (get('PRAGMA foreign_key_check')) throw Error('数据关联检查失败')
  const has = (name) => !!get("select 1 from sqlite_master where type='table' and name=?", name)
  if (
    ![
      'users',
      'state',
      'orders',
      'ledger',
      'links',
      'session',
      'codes',
      'queue',
      'work',
      'submission',
      'audit',
      'config',
      'games',
      'aiusage',
      'recovery',
      'channels',
    ].every(has)
  )
    throw Error('缺少语法岛基础数据表')
  if (
    version === schemaVersion &&
    ![
      'profile_namespace',
      'family_sharing',
      'family_arena',
      'refund_requests',
      'arena_games',
      'login_device',
      'school_contracts',
      'crew_jobs',
    ].every(has)
  )
    throw Error('当前版本数据结构不完整')
  if (!get("SELECT 1 FROM users WHERE role='admin' AND active=1")) throw Error('找不到可用管理员')
  if (
    get(
      "SELECT 1 FROM state WHERE body IS NULL OR NOT json_valid(body) OR json_type(body)<>'object' LIMIT 1",
    )
  )
    throw Error('有无法读取的学习档案')
  if (
    has('profile_namespace') &&
    get(
      "SELECT 1 FROM users u WHERE role!='deleted' AND NOT EXISTS(SELECT 1 FROM profile_namespace n WHERE n.uid=u.id) LIMIT 1",
    )
  )
    throw Error('学习档案缺少归属编号')
  const count = (q) => get('SELECT count(*) AS n FROM ' + q).n
  const stable = {
    accounts: count('users'),
    profiles: count('state'),
    families: count("links WHERE kind='family'"),
    enrollments: count("links WHERE kind='class'"),
    submissions: count('submission'),
    orders: count('orders'),
    paid: count("orders WHERE status='paid'"),
    refunded: count("orders WHERE status='refunded'"),
    receipts: count('ledger'),
    netCents: get('SELECT coalesce(sum(cents),0) AS n FROM ledger').n,
  }
  const review = {
    payments: count("orders WHERE status='pending'"),
    refundFollowup: has('refund_requests')
      ? count("refund_requests WHERE state IN ('processing','attention')")
      : 0,
    modelCalls: count("aiusage WHERE status='pending'"),
    inconsistentOrders:
      count(`orders o WHERE status NOT IN ('pending','paid','refunded') OR status IS NULL
      OR (SELECT count(*) FROM ledger l WHERE l.oid=o.id) <> CASE o.status WHEN 'paid' THEN 1 WHEN 'refunded' THEN 2 ELSE 0 END
      OR (o.status IN ('paid','refunded') AND NOT EXISTS(SELECT 1 FROM ledger l WHERE l.oid=o.id AND l.kind='pay' AND l.cents=o.cents))
      OR (o.status='refunded' AND NOT EXISTS(SELECT 1 FROM ledger l WHERE l.oid=o.id AND l.kind='refund' AND l.cents=-o.cents))`),
    orphanReceipts: count('ledger l WHERE NOT EXISTS(SELECT 1 FROM orders o WHERE o.id=l.oid)'),
  }
  return { version, stable, review }
}
function resetAccess(db) {
  const at = Date.now()
  db.exec('PRAGMA foreign_keys=ON; BEGIN IMMEDIATE')
  try {
    const removed = {}
    for (const table of [
      'login_device',
      'session',
      'codes',
      'queue',
      'link_requests',
      'recovery',
      'family_ai',
      'family_recording',
    ]) {
      removed[table] = db.prepare('DELETE FROM ' + table).run().changes
    }
    removed.familyReports = db
      .prepare('UPDATE family_sharing SET shared=0, revision=lower(hex(randomblob(16))) WHERE shared=1')
      .run().changes
    removed.familyArena = db
      .prepare('UPDATE family_arena SET daily=0, revision=lower(hex(randomblob(16))) WHERE daily>0')
      .run().changes
    removed.unfinished = db
      .prepare(
        "UPDATE arena_games SET reason='cancelled' WHERE reason!='cancelled' AND gid IN (SELECT id FROM games WHERE sa IS NULL OR sb IS NULL)",
      )
      .run().changes
    removed.refunds = db
      .prepare("UPDATE refund_requests SET state='attention',updated=? WHERE state='processing'")
      .run(at).changes
    db.exec("DELETE FROM config WHERE key='recoveryExercise'")
    db.prepare("INSERT INTO audit(uid,op,target,at) VALUES(0,'restore','',?)").run(at)
    db.exec('COMMIT')
    return removed
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
function readOnly(file) {
  if (!lstatSync(file).isFile()) throw Error('请指定数据库文件')
  return new DatabaseSync(file, { readOnly: true, timeout: 5000 })
}
export function checkSnapshot(file) {
  const db = readOnly(file)
  try {
    return inspect(db)
  } finally {
    db.close()
  }
}
export async function snapshot(op, sourceName, destinationName) {
  if (op === 'check') return { operation: op, ...checkSnapshot(sourceName) }
  if (!['backup', 'restore', 'drill'].includes(op)) throw Error('操作无效')
  const source = resolve(sourceName),
    drill = op === 'drill'
  const destination = drill ? null : resolve(destinationName)
  const parent = drill ? tmpdir() : dirname(destination)
  if (!drill) {
    if (op === 'restore') mkdirSync(parent, { recursive: true, mode: 0o700 })
    vacant(destination)
  }
  const work = mkdtempSync(join(parent, '.grammar-check-'))
  try {
    chmodSync(work, 0o700)
    const staging = join(work, 'copy.db')
    const input = readOnly(source)
    try {
      await backup(input, staging)
    } finally {
      input.close()
    }
    chmodSync(staging, 0o600)
    const output = new DatabaseSync(staging, { timeout: 5000 })
    let before, changes
    try {
      before = inspect(output)
      if (op !== 'backup') {
        upgrade(output)
        changes = resetAccess(output)
      }
      if (output.prepare('PRAGMA journal_mode=DELETE').get().journal_mode !== 'delete')
        throw Error('备份日志未能合并')
    } finally {
      output.close()
    }
    const result = checkSnapshot(staging)
    if (JSON.stringify(before.stable) !== JSON.stringify(result.stable))
      throw Error('恢复前后的业务汇总不一致')
    const report = {
      operation: op,
      fromVersion: before.version,
      ...result,
      ...(changes ? { removed: changes } : {}),
    }
    if (!drill) {
      syncFile(staging)
      vacant(destination)
      linkSync(staging, destination)
      // Some filesystems do not support syncing a directory descriptor.
      try {
        syncFile(parent)
      } catch (e) {
        if (!['EINVAL', 'EISDIR', 'ENOTSUP', 'EPERM', 'EACCES'].includes(e.code)) throw e
      }
    }
    return report
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

// The live file remains untouched until an older schema has a checked backup.
export async function beforeUpgrade(live) {
  if (!present(live)) return null
  const db = readOnly(live)
  let prior
  try {
    prior = db.prepare('PRAGMA user_version').get().user_version
    if (prior === 0 && db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' LIMIT 1").get())
      throw Error('发现未标注版本的已有数据，请先确认数据库来源')
  } finally {
    db.close()
  }
  if (prior === 0 || prior >= schemaVersion) return null
  const dir = join(dirname(live), 'backups')
  mkdirSync(dir, { mode: 0o700, recursive: true })
  const name =
    'before-v' +
    prior +
    '-to-v' +
    schemaVersion +
    '-' +
    new Date().toISOString().replace(/[^0-9ZT]/g, '') +
    '.db'
  const path = join(dir, name)
  await snapshot('backup', live, path)
  return path
}
