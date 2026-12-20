import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { upgrade } from './schema-upgrade.mjs'
const db = new DatabaseSync(':memory:')
db.exec(readFileSync('legacy-v04.sql', 'utf8'))
db.exec(`INSERT INTO users(id,role,login) VALUES(1,'school','school'),(2,'student','student'),(3,'teacher','teacher');
INSERT INTO groupset(id,owner,teacher,label) VALUES(1,1,3,'A');
INSERT INTO links VALUES('class',1,2,1);
INSERT INTO state VALUES(2,12,'{"coins":100,"adopt":true}');
INSERT INTO orders(id,uid,sku,cents,status) VALUES('old',2,'personal',1900,'paid');
INSERT INTO channels VALUES('old','local','local-old');
INSERT INTO work VALUES(1,1,0,'Review');
INSERT INTO submission VALUES(1,2,1);`)
const snapshot = () =>
  ['users', 'groupset', 'links', 'state', 'orders', 'channels', 'work', 'submission'].map((t) =>
    db.prepare('SELECT * FROM ' + t).all(),
  )
const before = snapshot()
assert.throws(
  () =>
    upgrade(
      db,
      'DELETE FROM state; CREATE TABLE bad_migration(id INTEGER); INSERT INTO missing_table VALUES(1);',
    ),
  /missing_table/,
)
assert.deepEqual(snapshot(), before)
assert.equal(db.prepare("SELECT name FROM sqlite_master WHERE name='bad_migration'").get(), undefined)
let space
for (let i = 0; i < 2; i++) {
  upgrade(db)
  const ids = db
    .prepare('SELECT space FROM profile_namespace ORDER BY uid')
    .all()
    .map((r) => r.space)
  assert.equal(new Set(ids).size, 3)
  if (space) assert.deepEqual(space, ids)
  space = ids
  assert.equal(db.prepare("SELECT days FROM order_terms WHERE oid='old'").get().days, 30)
  assert.equal(db.prepare('PRAGMA user_version').get().user_version, 8)
  assert.equal(db.prepare("SELECT required FROM refund_terms WHERE oid='old'").get().required, 0)
  assert.deepEqual(snapshot(), before)
  assert.equal(db.prepare('SELECT count(*) n FROM active_groups').get().n, 1)
}
assert.equal(db.prepare('SELECT count(*) n FROM visible_work').get().n, 1)
assert.equal(db.prepare('SELECT licensed FROM school_access WHERE child=2').get().licensed, 1)
assert.equal(db.prepare('SELECT count(*) n FROM latest_contract').get().n, 0)
db.exec("DELETE FROM links WHERE child=2; INSERT INTO links VALUES('class',1,2,0)")
upgrade(db)
assert.equal(db.prepare('SELECT count(*) n FROM visible_work').get().n, 0)
assert.equal(db.prepare('SELECT count(*) n FROM submission').get().n, 1)
db.exec("INSERT INTO work VALUES(2,1,0,'New')")
assert.equal(db.prepare('SELECT id FROM visible_work').get().id, 2)
console.log('PASS legacy class access retained, enrollment cutoff persists across restart')
db.exec('PRAGMA user_version=9')
assert.throws(() => upgrade(db), /降级/)
assert.equal(db.prepare('PRAGMA user_version').get().user_version, 9)
db.close()
console.log('PASS V0.4 database upgrade, repeat startup, rollback on failure and future version refusal')
