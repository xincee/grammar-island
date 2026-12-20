import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import {
  readFileSync,
  mkdtempSync,
  mkdirSync,
  rmSync,
  existsSync,
  writeFileSync,
  readdirSync,
  statSync,
  copyFileSync,
  cpSync,
  symlinkSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { checkSnapshot, snapshot, beforeUpgrade } from './snapshot.mjs'
import { previewEnvironment, startPreview } from './local-preview.mjs'
import { schemaVersion } from './schema-upgrade.mjs'
const dir = mkdtempSync(join(tmpdir(), 'island-restore-'))
const path = (x) => join(dir, x)
const schema = readFileSync('schema.sql', 'utf8')
const cli = (...args) =>
  JSON.parse(
    execFileSync(process.execPath, ['backup.mjs', ...args], {
      encoding: 'utf8',
      env: { ...process.env, DATA: dir },
      stdio: ['ignore', 'pipe', 'pipe'],
    }),
  )
try {
  const source = path('island.db'),
    copy = path('prepared.db'),
    destination = path('next/island.db')
  const db = new DatabaseSync(source)
  db.exec(schema)
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
 INSERT INTO users(id,login,pass,role,minor,created) VALUES(1,'admin','mock','admin',0,1),(2,'private-name','mock','student',1,2),(3,'guardian','mock','parent',0,1),(4,'teacher','mock','teacher',0,1),(5,'school','mock','school',0,1);
 INSERT INTO state VALUES(2,125,'{"coins":321,"food":9,"adopt":true,"cove":{"places":[4,0,2,3,1,5],"stamps":63,"light":1},"home":[0,1,2,3],"seals":[0,1,2,3]}');
 INSERT INTO groupset VALUES(1,'class',5,4,'local');
 INSERT INTO links VALUES('class',1,2,1),('family',3,2,0);
 INSERT INTO work VALUES(1,1,0,'Review');
 INSERT INTO submission VALUES(1,2,1);
 INSERT INTO family_ai VALUES(3,2,'tutor');
 INSERT INTO family_recording VALUES(3,2);
 UPDATE family_arena SET daily=4;
 INSERT INTO session VALUES('session-fixture',2,123);
 INSERT INTO login_device VALUES('session-fixture','phone');
 INSERT INTO games VALUES(1,2,0,1,4,null,0,'2026-11'),(2,2,0,1,5,1,0,'2026-11');
 INSERT INTO arena_games VALUES(1,'virtual',2),(2,'virtual',2);
 INSERT INTO orders VALUES('monthly',2,'personal',1900,'paid',1,9999999999999,'r1'),('yearly',3,'family',3900,'refunded',2,0,'r2'),('waiting',2,'personal',1000,'pending',3,0,'r3');
 INSERT INTO channels VALUES('monthly','local','local-monthly'),('yearly','local','local-yearly'),('waiting','local',null);
 INSERT INTO ledger(oid,kind,cents,at) VALUES('monthly','pay',1900,1),('yearly','pay',3900,2),('yearly','refund',-3900,4);
 INSERT INTO refund_requests(oid,client_key,reason,created,state,reviewer,decision,updated) VALUES('monthly','refund-test','test',1,'processing',1,'approved',3);
 INSERT INTO aiusage VALUES(2,'2026-04-01','mock','pending',3,'CN')`)
  const profile = db.prepare('select * from state').get()
  const space = db.prepare('select space from profile_namespace where uid=2').get()
  const orderRows = db.prepare('select * from orders order by id').all()
  // Online backup sees committed WAL pages, never an uncommitted write.
  db.exec("BEGIN; UPDATE state SET body='{}'")
  const report = cli('backup', copy)
  db.exec('ROLLBACK')
  db.close()
  assert.equal(report.stable.accounts, 5)
  assert.equal(report.stable.profiles, 1)
  assert.equal(report.stable.netCents, 1900)
  assert.deepEqual(report.review, {
    payments: 1,
    refundFollowup: 1,
    modelCalls: 1,
    inconsistentOrders: 0,
    orphanReceipts: 0,
  })
  assert.equal(statSync(copy).mode & 0o077, 0)
  assert(!existsSync(copy + '-wal'))
  assert(!JSON.stringify(report).includes('private-name'))
  const bytes = readFileSync(copy)
  assert.deepEqual(cli('check', copy).stable, report.stable)
  const drill = cli('drill', copy)
  assert.equal(drill.removed.familyReports, 1)
  assert.equal(drill.removed.refunds, 1)
  assert.equal(drill.removed.familyArena, 1)
  assert.deepEqual(drill.stable, report.stable)
  assert.deepEqual(readFileSync(copy), bytes)
  await snapshot('restore', copy, destination)
  assert.deepEqual(checkSnapshot(destination).stable, report.stable)
  const result = new DatabaseSync(destination, { readOnly: true })
  const first = (q) => result.prepare(q).get()
  const count = (q) => first('SELECT count(*) AS n FROM ' + q).n
  for (const table of [
    'session',
    'login_device',
    'family_ai',
    'family_recording',
    'queue',
    'codes',
    'recovery',
    'link_requests',
    'family_sharing WHERE shared=1',
    'family_arena WHERE daily>0',
  ])
    assert.equal(count(table), 0, table)
  assert.deepEqual(first('select * from state'), profile)
  assert.deepEqual(first('select space from profile_namespace where uid=2'), space)
  assert.deepEqual(result.prepare('select * from orders order by id').all(), orderRows)
  assert.equal(count("links WHERE kind='class' AND licensed=1"), 1)
  assert.equal(count('submission'), 1)
  assert.equal(count("links WHERE kind='family'"), 1)
  assert.equal(first('select state from refund_requests').state, 'attention')
  assert.equal(first('select reason from arena_games where gid=1').reason, 'cancelled')
  assert.equal(first('select reason from arena_games where gid=2').reason, 'virtual')
  assert.equal(count("audit WHERE op='restore'"), 1)
  result.close()
  console.log(
    'PASS online WAL, committed profiles, school work, family links, pet, medals, memberships, receipts, withdrawn grants and isolated rehearsal',
  )
  const race = path('shared.db')
  const attempts = await Promise.allSettled([
    snapshot('backup', source, race),
    snapshot('backup', source, race),
  ])
  assert.equal(attempts.filter((x) => x.status === 'fulfilled').length, 1)
  assert.deepEqual(checkSnapshot(race).stable, report.stable)
  await assert.rejects(snapshot('restore', copy, destination), /已存在/)
  const blocked = path('blocked.db')
  writeFileSync(blocked + '-wal', 'fixture')
  await assert.rejects(snapshot('restore', copy, blocked), /已存在/)
  assert(!existsSync(blocked))
  assert.equal(readFileSync(blocked + '-wal', 'utf8'), 'fixture')
  symlinkSync(path('not-created'), path('pointer'))
  await assert.rejects(snapshot('backup', source, path('pointer')), /已存在/)
  assert(!existsSync(path('not-created')))
  for (const [tag, sql] of [
    ['future', 'PRAGMA user_version=300'],
    ['invalid', "UPDATE state SET body='bad'"],
    [
      'fk',
      "PRAGMA foreign_keys=OFF; INSERT INTO session VALUES('fake',999,0)",
    ],
    ['missing', 'DROP TABLE login_device'],
    ['admin', "UPDATE users SET active=0 WHERE role='admin'"],
  ]) {
    const file = path(tag + '.db')
    copyFileSync(copy, file)
    const changed = new DatabaseSync(file)
    changed.exec(sql)
    changed.close()
    await assert.rejects(snapshot('restore', file, path(tag + '/island.db')))
    assert.deepEqual(readdirSync(path(tag)), [])
  }
  const bad = path('damaged.db')
  writeFileSync(bad, Buffer.alloc(101, 32))
  await assert.rejects(snapshot('restore', bad, path('damaged/island.db')))
  assert.deepEqual(readdirSync(path('damaged')), [])
  const mismatch = path('mismatch.db')
  copyFileSync(copy, mismatch)
  const off = new DatabaseSync(mismatch)
  off.exec(
    "DELETE FROM ledger WHERE oid='monthly';INSERT INTO ledger(oid,kind,cents,at) VALUES('missing','refund',-100,123)",
  )
  off.close()
  const issues = checkSnapshot(mismatch).review
  assert.equal(issues.inconsistentOrders, 1)
  assert.equal(issues.orphanReceipts, 1)
  assert.equal(readdirSync(dir).filter((x) => x.startsWith('.grammar-check-')).length, 0)
  console.log(
    'PASS no overwrite, race, leftover WAL, partial data, foreign keys, incompatible versions, administrator and receipt discrepancy checks',
  )
  const legacy = path('old.db')
  const old = new DatabaseSync(legacy)
  old.exec(readFileSync('legacy-v04.sql', 'utf8'))
  old.exec(
    "INSERT INTO users(id,role,active,login) VALUES(1,'admin',1,'mock-admin'); INSERT INTO state VALUES(1,9,'{}')",
  )
  old.close()
  const saved = await beforeUpgrade(legacy)
  assert.equal(checkSnapshot(saved).version, 2)
  assert.equal(checkSnapshot(legacy).version, 2)
  const oldReport = await snapshot('drill', saved)
  assert.equal(oldReport.version, schemaVersion)
  assert.equal(oldReport.fromVersion, 2)
  assert.equal(await beforeUpgrade(copy), null)
  assert.equal(await beforeUpgrade(path('fresh.db')), null)
  console.log(
    'PASS automatic pre-upgrade copy and isolated schema v2 rehearsal keep both original files unchanged',
  )
  const runner = path('preview')
  mkdirSync(runner)
  const initial = previewEnvironment(runner)
  assert.equal(initial.HOST, '127.0.0.1')
  assert.equal(initial.PORT, '4188')
  assert.equal(initial.DATA, join(runner, 'data'))
  assert.equal(initial.TEST_PAY, '1')
  assert.equal(initial.ADMIN_PASSWORD, previewEnvironment(runner).ADMIN_PASSWORD)
  assert.equal(statSync(join(runner, 'local-admin.txt')).mode & 0o077, 0)
  const conflict = createServer((req, res) => {
    res.end('{"ok":true}')
  })
  conflict.listen(0, '127.0.0.1')
  await once(conflict, 'listening')
  try {
    await assert.rejects(startPreview(conflict.address().port), { code: 'EADDRINUSE' })
  } finally {
    conflict.close()
  }
  for (const file of readdirSync('.').filter(
    (x) => x.endsWith('.mjs') || ['schema.sql', 'seed.json'].includes(x),
  ))
    copyFileSync(file, join(runner, file))
  cpSync('assets', join(runner, 'assets'), { recursive: true })
  const resultLine = execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
   import assert from 'node:assert/strict'
   import {startPreview} from './local-preview.mjs'
   import {readFileSync} from 'node:fs'
   const listener=await startPreview(0)
   try{
    assert.equal(listener.address().address,'127.0.0.1')
    const url='http://127.0.0.1:'+listener.address().port
    const password=readFileSync('local-admin.txt','utf8').trim().split(' ').pop()
    const logged=await fetch(url+'/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'login',login:'admin',password})})
    assert.equal(logged.status,200)
    assert.equal(process.env.MODEL_ENDPOINTS,undefined)
    assert.equal(process.env.ADMIN_PASSWORD,undefined)
    assert.equal(process.env.ALIPAY_SANDBOX_CONFIG,undefined)
    console.log('isolated')
   }finally{listener.close()}
 `,
    ],
    {
      cwd: runner,
      encoding: 'utf8',
      env: {
        ...process.env,
        HOST: '0.0.0.0',
        PORT: '999',
        DATA: path('unused'),
        ADMIN_PASSWORD: 'invalid',
        MODEL_ENDPOINTS: 'bad',
        ALIPAY_SANDBOX_CONFIG: path('invalid.json'),
      },
    },
  )
  assert(resultLine.includes('isolated'))
  assert(!existsSync(path('unused')))
  assert(existsSync(join(runner, 'data', 'island.db')))
  console.log(
    'PASS loopback preview with random private credentials, ignored inherited settings and refusal to open another listener',
  )
} finally {
  rmSync(dir, { recursive: true, force: true })
}
