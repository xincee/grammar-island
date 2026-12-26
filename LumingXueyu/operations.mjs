import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtempSync, rmSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { schemaVersion } from './schema-upgrade.mjs'
const execute = promisify(execFile)

export function recoveryDesk({ dir, now, one, config, cfg, audit, tx, check, mode }) {
  let busy = false,
    cooldown = 0
  const started = now()
  const status = () => ({
    version: schemaVersion,
    mode,
    checkedAt: now(),
    seconds: Math.floor((now() - started) / 1000),
    busy,
    retryAfter: Math.max(0, Math.ceil((cooldown - now()) / 1000)),
    queued: one('SELECT count(*) AS n FROM queue WHERE seen>=?', now() - 4500).n,
    last: cfg('recoveryExercise', null),
  })
  async function run(id, stillAllowed) {
    check(!busy && now() >= cooldown, '演练正在执行或刚刚完成，请稍后刷新。', 429)
    busy = true
    cooldown = now() + 60000
    let report, work
    try {
      // A separate process keeps the service responsive during SQLite integrity checks.
      // An interrupted rehearsal is isolated inside one private temporary directory.
      work = mkdtempSync(join(resolve(dir), '.rehearsal-'))
      const { stdout } = await execute(
        process.execPath,
        ['backup.mjs', 'drill', resolve(dir, 'island.db')],
        {
          timeout: 45000,
          killSignal: 'SIGKILL',
          maxBuffer: 16384,
          env: { TMPDIR: work, TMP: work, TEMP: work },
        },
      )
      const result = JSON.parse(stdout)
      if (
        result.operation !== 'drill' ||
        result.version !== schemaVersion ||
        !result.stable ||
        !result.review
      )
        throw Error()
      report = { ok: true, at: now(), totals: result.stable, review: result.review, verifiedTables:result.verifiedTables, removed:result.removed }
    } catch {
      report = { ok: false, at: now() }
    } finally {
      try {
        if (work) rmSync(work, { recursive: true, force: true })
      } catch {
        report = { ok: false, at: now() }
      }
      busy = false
    }
    tx(() => {
      config('recoveryExercise', report)
      audit(id, report.ok ? 'drillVerified' : 'drillFailed')
    })
    check(stillAllowed(), '登录已变更，请重新登录', 401)
    return status()
  }
  return { run, status }
}
