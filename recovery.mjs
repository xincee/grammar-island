import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
let dir = mkdtempSync(tmpdir() + '/restore-test-')
try {
  let db = new DatabaseSync(dir + '/island.db')
  db.exec(readFileSync('schema.sql', 'utf8'))
  db.exec(
    "insert into users(id,login,pass,role,minor,created) values(1,'root','test','admin',0,0);insert into session values('test',1,0);insert into state values(1,3,'{\"coins\":163}')",
  )
  db.exec(
    "insert into recovery values(1,'old');insert into codes values('1234',1,'family',1);insert into queue values(1,0,0,0);insert into login_device values('test','网页');insert into link_requests(kind,child,requester,owner,expires) values('family',1,1,1,1)",
  )
  const space = db.prepare('SELECT space FROM profile_namespace WHERE uid=1').get().space
  db.close()
  for (let op of ['backup', 'restore'])
    execFileSync(process.execPath, ['backup.mjs', op, dir + '/snapshot.db'], {
      env: { ...process.env, DATA: op === 'backup' ? dir : dir + '/restored' },
      stdio: 'inherit',
    })
  db = new DatabaseSync(dir + '/restored/island.db')
  assert.equal(JSON.parse(db.prepare('select body from state').get().body).coins, 163)
  assert.equal(db.prepare('select count(*) n from session').get().n, 0)
  for (const table of ['login_device', 'codes', 'queue', 'link_requests', 'recovery'])
    assert.equal(db.prepare('select count(*) n from ' + table).get().n, 0)
  assert.equal(db.prepare('SELECT space FROM profile_namespace WHERE uid=1').get().space, space)
  console.log(
    'PASS restoration retains profile and clears sessions, devices, invitations, requests, recovery codes and queue',
  )
  db.close()
} finally {
  rmSync(dir, { recursive: true, force: true })
}
