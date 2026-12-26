import { readFileSync } from 'node:fs'
import IslandMastery from './assets/mastery.js'
import RouteStart from './assets/start-map.js'
import Clock from './assets/time-slots.js'
// 9：定向再练、多题对战和新的档案字段。旧服务端据此拒绝直接打开。
// 10：掌握账本（存在档案的 review 里）和作业换题记录。
// 11：分龄作业收件范围、重复提交回执。旧服务不应直接打开。
// 12：扩展课和每一份审核稿分别保存配套题组，旧单题课保留原文。
// 13：多周期会员、待付期限、关单记录、跨端重试指向的原始订单。
// 14：社交提醒、限时暂停和独立复核。不得退回不识别限制的服务。
// 15：按实际首答选项讲评，定向换题和原题关联回执。
// 16：按孩子和平台合并的休息时段，遵循北京时间和原有授权。
// 17：每条路线保留三次起点记录。旧服务不校验新字段，不能直接打开。
export const schemaVersion = 17
const beijing = () => new Date(Date.now() + 28800000).toISOString().slice(0, 10)
function eachProfile(db, change) {
  const save = db.prepare('UPDATE state SET body=? WHERE uid=?')
  for (const { uid, body } of db.prepare('SELECT uid,body FROM state').all()) {
    const profile = JSON.parse(body || 'null')
    if (!profile) continue
    change(profile)
    const next = JSON.stringify(profile)
    if (next !== body) save.run(next, uid)
  }
}
export function verifyStartRows(db){
  for(const {body} of db.prepare("SELECT body FROM state WHERE body IS NOT NULL AND json_type(body,'$.starts') IS NOT NULL").iterate()){
    const {starts}=JSON.parse(body)
    if(!RouteStart.valid(starts))throw Error('起点小测记录无效')
  }
}
export function verifyQuietRows(db){
  const bad=db.prepare(`SELECT 1 FROM quiet_hours q LEFT JOIN links l ON
    l.kind='family' AND l.owner=q.parent AND l.child=q.child
    WHERE (q.id<>0 AND l.child IS NULL) OR q.revision<1
       OR length(q.proof)<>64 OR q.proof GLOB '*[^0-9a-f]*' LIMIT 1`).get()
  if(bad)throw Error('休息时段关联或回执无效')
  for(const {rules} of db.prepare('SELECT rules FROM quiet_hours').iterate()){
    const value=JSON.parse(rules)
    if(!Clock.valid(value)||JSON.stringify(Clock.normalize(value))!==rules)
      throw Error('休息时段的星期、时间或功能无效')
  }
}
export function verifyTeachingRows(db){
  // The source can be withdrawn but must still belong to this same class
  // and frozen edition. A deletion may legitimately shrink the target list.
  const bad=db.prepare(`SELECT 1 FROM work_followups f
    LEFT JOIN work a ON a.id=f.source LEFT JOIN work b ON b.id=f.wid
    LEFT JOIN work_versions av ON av.wid=a.id LEFT JOIN work_versions bv ON bv.wid=b.id
    LEFT JOIN work_batch wb ON wb.wid=b.id LEFT JOIN work_batch wa ON wa.wid=a.id
    WHERE a.id IS NULL OR b.id IS NULL OR a.gid<>b.gid OR a.topic<>b.topic
      OR av.edition IS NULL OR av.edition IS NOT bv.edition OR av.lesson_revision IS NOT bv.lesson_revision
      OR wb.batch IS NOT f.wid OR (wa.withdrawn IS NOT NULL AND wb.withdrawn IS NULL)
      OR NOT EXISTS(SELECT 1 FROM targeted_work t WHERE t.wid=f.wid)
      OR EXISTS(SELECT 1 FROM work_followups ancestor WHERE ancestor.wid=f.source)
      OR f.recipients<(SELECT count(*) FROM work_target t WHERE t.wid=f.wid)
      OR EXISTS(SELECT 1 FROM work_target t
        LEFT JOIN work_answers aa ON aa.wid=f.source AND aa.child=t.child AND aa.attempt=0
        LEFT JOIN work_question orig ON orig.wid=f.source AND orig.child=t.child AND orig.attempt=0
        LEFT JOIN work_question next ON next.wid=t.wid AND next.child=t.child AND next.attempt=0
        WHERE t.wid=f.wid AND (aa.choice IS NULL OR aa.choice=5 OR (f.choice<>0 AND f.choice<>aa.choice)
         OR COALESCE(orig.q,'c'||coalesce(wa.variant,0))<>f.source_key OR next.q IS NULL OR next.q=f.source_key))
    LIMIT 1`).get()
  if(bad)throw Error('定向巩固与原作业或首次选项不一致')
  const duplicate=db.prepare(`SELECT 1 FROM work_followups f
    JOIN work_target t ON t.wid=f.wid JOIN work_batch b ON b.wid=f.wid
    WHERE b.withdrawn IS NULL GROUP BY f.source,t.child HAVING count(*)>1 LIMIT 1`).get()
  if(duplicate)throw Error('定向巩固在同一原题重复发给同一名学生')
  const variants=db.prepare(`SELECT DISTINCT v.edition,f.source_key AS original,q.q AS replacement
    FROM work_followups f JOIN work_versions v ON v.wid=f.wid
    JOIN work_target t ON t.wid=f.wid JOIN work_question q ON q.wid=t.wid AND q.child=t.child AND q.attempt=0
    ORDER BY v.edition`)
  const getEdition=db.prepare('SELECT bank FROM work_editions WHERE id=?')
  let current,bank
  const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim()
  for(const {edition,original,replacement} of variants.iterate()){
    if(current!==edition){
      current=edition
      bank=JSON.parse(getEdition.get(edition)?.bank||'{}')
    }
    const a=normalize(bank[original]?.question),b=normalize(bank[replacement]?.question)
    if(!a||!b||a===b)throw Error('定向巩固的题目不存在或与原题相同')
  }
}
export function verifySocialRows(db){
  if(db.prepare(`SELECT 1 FROM social_actions a
    LEFT JOIN cases c ON c.id=a.cid LEFT JOIN case_review r ON r.cid=c.id
    LEFT JOIN social_appeals p ON p.aid=a.id
    WHERE c.status IS NOT 'closed' OR c.target IS NOT a.uid OR c.uid IS NULL OR c.uid=a.uid
       OR r.decision IS NOT 'confirmed' OR r.closed IS NOT a.created
       OR r.reviewer IS NULL OR r.reviewer IN (c.uid,c.target)
       OR (p.id IS NOT NULL AND (p.created<a.created OR p.created>=a.created+2592000000
         OR p.reviewer IN (a.uid,r.reviewer,c.uid)))
    LIMIT 1`).get() ||
    db.prepare(`SELECT 1 FROM social_appeals p WHERE NOT EXISTS(SELECT 1 FROM social_actions a WHERE a.id=p.aid) LIMIT 1`).get())
    throw Error('社交处理记录或复核人员不一致')
}
export function verifyCheckoutRows(db){
  const bad=db.prepare(`SELECT 1 FROM orders o
    LEFT JOIN order_checkout p ON p.oid=o.id
    LEFT JOIN channels c ON c.oid=o.id
    LEFT JOIN order_terms t ON t.oid=o.id
    LEFT JOIN refund_terms f ON f.oid=o.id
    WHERE p.oid IS NULL OR c.oid IS NULL OR t.oid IS NULL OR f.oid IS NULL
       OR o.status IS NULL OR o.status NOT IN ('pending','paid','refunded','cancelled','expired')
       OR (p.offer<>0 AND p.offer<>t.days)
       OR (p.policy=-1 AND (p.offer<>0 OR p.due IS NOT NULL))
       OR (c.mode='local' AND p.policy>=0 AND (p.due IS NULL OR p.due-o.created NOT BETWEEN 300000 AND 86400000))
       OR (c.mode!='local' AND p.due IS NOT NULL)
       OR ((p.closed IS NOT NULL)<>(o.status IN ('cancelled','expired')))
       OR (o.status='expired' AND (p.due IS NULL OR p.closed<>p.due))
       OR (o.status='cancelled' AND p.due IS NOT NULL AND p.closed>=p.due)
       OR (p.closed IS NOT NULL AND (c.mode<>'local' OR p.closed<o.created OR c.reference IS NOT NULL
         OR o.until<>0 OR EXISTS(SELECT 1 FROM ledger l WHERE l.oid=o.id)))
       OR NOT EXISTS(SELECT 1 FROM order_replays r WHERE r.uid=o.uid AND r.oid=o.id AND r.request=o.request)
    LIMIT 1`).get()
  if(bad)throw Error('订单期限、关闭状态或请求记录不完整')
}
export function upgrade(db, sql = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')) {
  const version = db.prepare('PRAGMA user_version').get().user_version
  if (version > schemaVersion) throw Error('数据库版本较新，请勿直接降级。')
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; BEGIN IMMEDIATE')
  try {
    // Add fields before recreating views that use them. A failed migration rolls
    // back both DDL and data. An empty database gets all fields from schema.sql.
    function extend(table, column, spec) {
      const fields=db.prepare('PRAGMA table_info('+table+')').all()
      if(!fields.length||fields.some(c=>c.name===column))return
      if(version>=12)throw Error('缺少课程题组字段')
      db.exec('ALTER TABLE '+table+' ADD COLUMN '+column+' '+spec)
    }
    for(const table of ['lessons','lesson_versions']){
      extend(table,'questions',"TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(questions) AND json_type(questions)='array')")
      extend(table,'min_age','INTEGER NOT NULL DEFAULT 0 CHECK(min_age BETWEEN 0 AND 2)')
    }
    extend('work_versions','lesson_revision','INTEGER REFERENCES lesson_versions(revision)')
    if(version>=13)verifyCheckoutRows(db)
    if(version>=14)verifySocialRows(db)
    if(version>=15)verifyTeachingRows(db)
    if(version>=16)verifyQuietRows(db)
    db.exec(sql)
    verifyStartRows(db)
    if(version<13){
      // Keep the exact original terms. Never infer that a payment was cancelled
      // from its age. A legacy pending order can still be handled by its owner.
      db.exec("INSERT OR IGNORE INTO order_checkout(oid,offer,policy) SELECT id,0,-1 FROM orders")
      db.exec("INSERT OR IGNORE INTO order_replays(uid,request,oid) SELECT uid,request,id FROM orders")
      verifyCheckoutRows(db)
    }
    // 旧「已掌握」改成「要复习」，其他记录不动。版本号不变，学生设备下次同步时接上。
    if (version && version < 10) eachProfile(db, (x) => IslandMastery.adopt(x, beijing()))
    if (db.prepare('PRAGMA foreign_key_check').get()) throw Error('数据关联检查失败')
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
// 回退到旧服务端之前调用（先停服务、先备份）。9 是第 6 轮，8 是 main。
// 还没重考的旧「已掌握」恢复原标记；掌握账本留在档案里，旧服务端不读也不删。
//新增的表和过滤视图保留：
// 旧服务端沿用现有视图，撤回和定向作业不会因此发给全班。
export function prepareRollback(db, target = 8) {
  if (![8, 9].includes(target)) throw Error('只能回退到数据库版本 8 或 9')
  const version = db.prepare('PRAGMA user_version').get().user_version
  if (version !== schemaVersion) throw Error('只能从数据库版本 ' + schemaVersion + ' 回退')
  db.exec('PRAGMA foreign_keys=ON; BEGIN IMMEDIATE')
  try {
    verifyStartRows(db)
    if(db.prepare("SELECT 1 FROM state WHERE json_type(body,'$.starts') IS NOT NULL LIMIT 1").get())
      throw Error('旧服务不能处理起点小测，请在隔离环境恢复升级前的备份')
    verifyQuietRows(db)
    if(db.prepare("SELECT 1 FROM quiet_hours WHERE rules<>'[]' LIMIT 1").get())
      throw Error('旧服务不能处理休息时段，请在隔离环境恢复升级前的备份')
    verifyTeachingRows(db)
    if(db.prepare('SELECT 1 FROM work_followups LIMIT 1').get())
      throw Error('旧服务不能处理定向巩固，请在隔离环境恢复升级前的备份')
    verifySocialRows(db)
    if(db.prepare('SELECT 1 FROM social_actions LIMIT 1').get())
      throw Error('旧服务不能处理社交限制和申诉，请在隔离环境恢复升级前的备份')
    // Earlier services do not understand an order deadline, a withdrawn order,
    // or request aliases. Refuse downgrade before restoring any profile marks.
    verifyCheckoutRows(db)
    if(db.prepare(`SELECT 1 FROM order_checkout q JOIN orders o ON o.id=q.oid
      WHERE q.policy>=0 OR q.closed IS NOT NULL OR EXISTS(
        SELECT 1 FROM order_replays r WHERE r.oid=o.id AND r.request<>o.request) LIMIT 1`).get())
      throw Error('旧服务不能处理新版订单，请在隔离环境恢复升级前的备份')
    // 旧服务端按单题处理对局，未结束的多题对局作废。
    const cancelled = target === 9 ? 0 : db
      .prepare(
        "UPDATE arena_games SET reason='cancelled' WHERE reason!='cancelled' AND gid IN (SELECT g.id FROM games g WHERE (g.sa IS NULL OR g.sb IS NULL) AND (SELECT count(*) FROM arena_rounds r WHERE r.gid=g.id)>1)",
      )
      .run().changes
    eachProfile(db, (x) => IslandMastery.restoreMarks(x))
    db.exec('PRAGMA user_version=' + target + '; COMMIT')
    return { version: target, cancelledGames: Number(cancelled) }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
