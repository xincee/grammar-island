import { readFileSync } from 'node:fs'
export const schemaVersion = 8
export function upgrade(db, sql = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')) {
  const version = db.prepare('PRAGMA user_version').get().user_version
  if (version > schemaVersion) throw Error('数据库版本较新，请勿直接降级。')
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; BEGIN IMMEDIATE')
  try {
    db.exec(sql)
    if (db.prepare('PRAGMA foreign_key_check').get()) throw Error('数据关联检查失败')
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
