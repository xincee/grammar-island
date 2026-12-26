CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,login TEXT UNIQUE,pass TEXT,role TEXT,active INTEGER DEFAULT 1,minor INTEGER,created INTEGER);
CREATE TABLE IF NOT EXISTS session(hash TEXT PRIMARY KEY,uid INTEGER REFERENCES users,expires INTEGER);
CREATE TABLE IF NOT EXISTS state(uid INTEGER PRIMARY KEY REFERENCES users,version INTEGER,body TEXT);
CREATE TABLE IF NOT EXISTS events(uid INTEGER,key TEXT,version INTEGER,PRIMARY KEY(uid,key));
CREATE TABLE IF NOT EXISTS groupset(id INTEGER PRIMARY KEY,label TEXT,owner INTEGER REFERENCES users,teacher INTEGER REFERENCES users,policy TEXT DEFAULT 'local');
CREATE TABLE IF NOT EXISTS links(kind TEXT,owner INTEGER,child INTEGER REFERENCES users,licensed INTEGER DEFAULT 0,PRIMARY KEY(kind,owner,child));
CREATE TABLE IF NOT EXISTS codes(code TEXT PRIMARY KEY,child INTEGER,kind TEXT,expires INTEGER);
CREATE TABLE IF NOT EXISTS lessons(id INTEGER PRIMARY KEY,title TEXT,level TEXT,body TEXT,live INTEGER DEFAULT 0,questions TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(questions) AND json_type(questions)='array'), min_age INTEGER NOT NULL DEFAULT 0 CHECK(min_age BETWEEN 0 AND 2));
CREATE TABLE IF NOT EXISTS work(id INTEGER PRIMARY KEY,gid INTEGER,topic INTEGER,label TEXT);
CREATE TABLE IF NOT EXISTS submission(wid INTEGER,child INTEGER,correct INTEGER,PRIMARY KEY(wid,child));
CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,uid INTEGER,sku TEXT,cents INTEGER,status TEXT,created INTEGER,until INTEGER,request TEXT,UNIQUE(uid,request));
CREATE TABLE IF NOT EXISTS ledger(id INTEGER PRIMARY KEY,oid TEXT,kind TEXT,cents INTEGER,at INTEGER,UNIQUE(oid,kind));
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,uid INTEGER,op TEXT,target TEXT,at INTEGER);
CREATE TABLE IF NOT EXISTS config(key TEXT PRIMARY KEY,val TEXT);
CREATE TABLE IF NOT EXISTS cases(id INTEGER PRIMARY KEY,uid INTEGER,target INTEGER,reason TEXT,status TEXT);
CREATE TABLE IF NOT EXISTS queue(uid INTEGER PRIMARY KEY,since INTEGER,seen INTEGER,level INTEGER);
CREATE TABLE IF NOT EXISTS games(id INTEGER PRIMARY KEY,a INTEGER,b INTEGER,q INTEGER,started INTEGER,sa INTEGER,sb INTEGER,season TEXT);
CREATE TABLE IF NOT EXISTS aiusage(uid INTEGER,day TEXT,req TEXT,status TEXT,cost INTEGER,provider TEXT,PRIMARY KEY(uid,req));
CREATE TABLE IF NOT EXISTS recovery(uid INTEGER PRIMARY KEY REFERENCES users,secret TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS channels(oid TEXT PRIMARY KEY REFERENCES orders,mode TEXT NOT NULL,reference TEXT UNIQUE);
INSERT OR IGNORE INTO channels(oid,mode,reference) SELECT id,'local',CASE WHEN status IN ('paid','refunded') THEN 'local-'||id ELSE NULL END FROM orders;
CREATE VIEW IF NOT EXISTS active_groups AS
 SELECT g.* FROM groupset g JOIN users u ON u.id=g.owner
 WHERE u.active=1 AND u.role IN ('school','admin');
CREATE INDEX IF NOT EXISTS links_child ON links(child,kind);
CREATE INDEX IF NOT EXISTS work_group ON work(gid);
PRAGMA user_version=17;
CREATE TABLE IF NOT EXISTS login_device(
 session_hash TEXT PRIMARY KEY REFERENCES session(hash) ON DELETE CASCADE,
 label TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS session_user ON session(uid,expires);
CREATE TABLE IF NOT EXISTS family_ai(parent INTEGER REFERENCES users,child INTEGER REFERENCES users,task TEXT,PRIMARY KEY(parent,child,task));
CREATE TRIGGER IF NOT EXISTS reset_ai_on_unlink AFTER DELETE ON links WHEN OLD.kind='family'
BEGIN DELETE FROM family_ai WHERE child=OLD.child; END;
CREATE TRIGGER IF NOT EXISTS reset_ai_on_bind AFTER INSERT ON links WHEN NEW.kind='family'
BEGIN DELETE FROM family_ai WHERE child=NEW.child; END;
CREATE TABLE IF NOT EXISTS lesson_versions(
 revision INTEGER PRIMARY KEY,lesson INTEGER REFERENCES lessons,level TEXT,body TEXT,
 author INTEGER,reviewer INTEGER,status TEXT,reason TEXT,created INTEGER,
 questions TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(questions) AND json_type(questions)='array'),
 min_age INTEGER NOT NULL DEFAULT 0 CHECK(min_age BETWEEN 0 AND 2)
);
CREATE INDEX IF NOT EXISTS by_lesson ON lesson_versions(lesson,revision);
INSERT INTO lesson_versions(lesson,level,body,status,created)
 SELECT id,level,body,CASE WHEN live=1 THEN 'approved' ELSE 'legacy' END,id
 FROM lessons WHERE NOT EXISTS(SELECT 1 FROM lesson_versions WHERE lesson=lessons.id);

CREATE TABLE IF NOT EXISTS blocks(uid INTEGER NOT NULL,target INTEGER NOT NULL,PRIMARY KEY(uid,target),CHECK(uid<>target));
CREATE TABLE IF NOT EXISTS case_games(cid INTEGER PRIMARY KEY REFERENCES cases(id),gid INTEGER NOT NULL REFERENCES games(id),reporter INTEGER NOT NULL,UNIQUE(gid,reporter));
CREATE TABLE IF NOT EXISTS case_review(
 cid INTEGER PRIMARY KEY REFERENCES cases(id),created INTEGER,reviewer INTEGER REFERENCES users(id),
 decision TEXT CHECK(decision IN ('confirmed','insufficient','dismissed')),note TEXT,closed INTEGER);
CREATE INDEX IF NOT EXISTS cases_personal ON cases(uid,id);
CREATE INDEX IF NOT EXISTS cases_queue ON cases(status,id);
CREATE TABLE IF NOT EXISTS order_terms(oid TEXT PRIMARY KEY REFERENCES orders(id),days INTEGER NOT NULL CHECK(days BETWEEN 1 AND 366),revision INTEGER NOT NULL);
INSERT OR IGNORE INTO order_terms(oid,days,revision) SELECT id,30,0 FROM orders;

CREATE TABLE IF NOT EXISTS school_terms(
 gid INTEGER NOT NULL, student INTEGER NOT NULL, through TEXT, revision TEXT NOT NULL,
 PRIMARY KEY(gid,student));
CREATE TRIGGER IF NOT EXISTS clear_school_term AFTER DELETE ON links WHEN OLD.kind='class'
 BEGIN DELETE FROM school_terms WHERE gid=OLD.owner AND student=OLD.child; END;
CREATE TRIGGER IF NOT EXISTS initialize_school_term AFTER INSERT ON links WHEN NEW.kind='class'
 BEGIN INSERT INTO school_terms VALUES(NEW.owner,NEW.child,NULL,lower(hex(randomblob(16)))); END;
INSERT OR IGNORE INTO school_terms SELECT owner,child,NULL,lower(hex(randomblob(16))) FROM links WHERE kind='class';
CREATE VIEW IF NOT EXISTS school_access AS
 SELECT l.owner AS gid,l.child,l.licensed,t.through,t.revision,g.label
 FROM links l JOIN active_groups g ON g.id=l.owner JOIN school_terms t ON t.gid=l.owner AND t.student=l.child
 WHERE l.kind='class';

CREATE TABLE IF NOT EXISTS link_requests(
 id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL CHECK(kind IN ('family','class')),
 child INTEGER NOT NULL REFERENCES users(id), requester INTEGER NOT NULL REFERENCES users(id),
 owner INTEGER NOT NULL REFERENCES users(id), gid INTEGER REFERENCES groupset(id),
 teacher INTEGER REFERENCES users(id), expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS link_requests_child ON link_requests(child,expires);
CREATE TRIGGER IF NOT EXISTS cancel_on_teacher_change AFTER UPDATE OF teacher ON groupset WHEN OLD.teacher<>NEW.teacher
 BEGIN DELETE FROM link_requests WHERE gid=OLD.id; END;
CREATE TRIGGER IF NOT EXISTS cancel_on_access_change AFTER UPDATE OF active,role ON users
 WHEN NEW.active=0 OR OLD.role<>NEW.role
 BEGIN
 DELETE FROM link_requests WHERE child=OLD.id OR requester=OLD.id OR owner=OLD.id OR teacher=OLD.id;
 DELETE FROM codes WHERE child=OLD.id;
 END;

CREATE TABLE IF NOT EXISTS work_answers(
 wid INTEGER NOT NULL,child INTEGER NOT NULL,attempt INTEGER NOT NULL CHECK(attempt>=0),
 choice INTEGER NOT NULL CHECK(choice BETWEEN 5 AND 7),at INTEGER NOT NULL,
 PRIMARY KEY(wid,child,attempt),
 FOREIGN KEY(wid,child) REFERENCES submission(wid,child) ON DELETE CASCADE);
CREATE VIEW IF NOT EXISTS graded_work AS
 SELECT s.*,a.choice AS firstChoice,coalesce(last.attempt,0) AS retries,last.choice AS lastChoice,
 CASE WHEN s.correct=0 AND last.attempt>0 AND last.choice=5 THEN 1 ELSE 0 END AS fixed
 FROM submission s LEFT JOIN work_answers a ON a.wid=s.wid AND a.child=s.child AND a.attempt=0
 LEFT JOIN work_answers last ON last.wid=s.wid AND last.child=s.child AND last.attempt=(
 SELECT max(t.attempt) FROM work_answers t WHERE t.wid=s.wid AND t.child=s.child);

CREATE TABLE IF NOT EXISTS model_daily(
 day TEXT PRIMARY KEY,attempts INTEGER NOT NULL,points INTEGER NOT NULL,successful INTEGER NOT NULL,failed INTEGER NOT NULL);
INSERT OR IGNORE INTO model_daily(day,attempts,points,successful,failed)
 SELECT day,count(*),coalesce(sum(cost),0),sum(status='ok'),sum(status='failed')
 FROM aiusage GROUP BY day;
CREATE INDEX IF NOT EXISTS aiusage_daily ON aiusage(day,uid,status);

-- A profile namespace is stable between logins, including after a password reset.
-- A fresh database at the same server address must not claim another user's offline work.
CREATE TABLE IF NOT EXISTS profile_namespace(
 uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 space TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16))))
);
INSERT OR IGNORE INTO profile_namespace(uid) SELECT id FROM users WHERE role!='deleted';
CREATE TRIGGER IF NOT EXISTS new_profile_namespace AFTER INSERT ON users
BEGIN INSERT INTO profile_namespace(uid) VALUES(NEW.id); END;

-- Preserve existing school grants on upgrade. Newly designated schools start
-- paused until a platform administrator explicitly authorizes subscriptions.
CREATE TABLE IF NOT EXISTS school_contracts(
 owner INTEGER NOT NULL REFERENCES users(id),
 revision INTEGER NOT NULL,
 capacity INTEGER CHECK(capacity IS NULL OR capacity BETWEEN 1 AND 100000),
 through TEXT,
 enabled INTEGER NOT NULL CHECK(enabled IN(0,1)),
 actor INTEGER REFERENCES users(id),
 changed INTEGER NOT NULL,
 PRIMARY KEY(owner,revision)
);
CREATE TRIGGER IF NOT EXISTS new_school_contract AFTER INSERT ON users WHEN NEW.role='school'
 BEGIN INSERT INTO school_contracts VALUES(NEW.id,1,NULL,NULL,0,NULL,unixepoch()*1000); END;
CREATE TRIGGER IF NOT EXISTS pause_new_school AFTER UPDATE OF role ON users WHEN OLD.role<>'school' AND NEW.role='school'
 BEGIN INSERT INTO school_contracts(owner,revision,enabled,changed)
 SELECT NEW.id,coalesce(max(revision),0)+1,0,unixepoch()*1000 FROM school_contracts WHERE owner=NEW.id; END;
CREATE VIEW IF NOT EXISTS latest_contract AS
 SELECT c.* FROM school_contracts c WHERE revision=(
 SELECT max(revision) FROM school_contracts WHERE owner=c.owner
 );
CREATE INDEX IF NOT EXISTS group_school ON groupset(owner);
CREATE INDEX IF NOT EXISTS school_seats ON links(owner,licensed,child) WHERE kind='class';

-- A new authorization begins with the next assignment. Existing members
-- keep their history when migrating the database.
CREATE TABLE IF NOT EXISTS class_entry(
 gid INTEGER NOT NULL REFERENCES groupset(id),
 child INTEGER NOT NULL REFERENCES users(id),
 after_work INTEGER NOT NULL,
 PRIMARY KEY(gid,child)
);
INSERT OR IGNORE INTO class_entry SELECT owner,child,0 FROM links WHERE kind='class';
CREATE TRIGGER IF NOT EXISTS new_entry AFTER INSERT ON links WHEN NEW.kind='class'
 BEGIN INSERT INTO class_entry VALUES(NEW.owner,NEW.child,coalesce((SELECT max(id) FROM work WHERE gid=NEW.owner),0)); END;
CREATE TRIGGER IF NOT EXISTS clear_entry AFTER DELETE ON links WHEN OLD.kind='class'
 BEGIN DELETE FROM class_entry WHERE gid=OLD.owner AND child=OLD.child; END;
-- Additive: assignments made before this table have no row here and stay single
-- questions with no due date. batch is the first work id of one assignment.
CREATE TABLE IF NOT EXISTS work_batch(
 wid INTEGER PRIMARY KEY REFERENCES work(id) ON DELETE CASCADE,
 batch INTEGER NOT NULL,
 variant INTEGER NOT NULL DEFAULT 0 CHECK(variant IN (0,1)),
 due TEXT,
 withdrawn INTEGER
);
-- 有记录时只发给指定学生（再练未过关），没有记录的作业仍发全班。
CREATE TABLE IF NOT EXISTS work_target(
 wid INTEGER NOT NULL REFERENCES work(id) ON DELETE CASCADE,
 child INTEGER NOT NULL,
 PRIMARY KEY(wid,child)
);
-- 没有记录时按 work_batch.variant 出第 0、1 种题。订正和再练在这里记下给每个学生换的题。
CREATE TABLE IF NOT EXISTS work_question(
 wid INTEGER NOT NULL REFERENCES work(id) ON DELETE CASCADE,
 child INTEGER NOT NULL,
 attempt INTEGER NOT NULL CHECK(attempt>=0),
 q TEXT NOT NULL,
 PRIMARY KEY(wid,child,attempt)
);
-- 定向范围独立于名单，最后一名学生注销后也不能变为全班作业。
CREATE TABLE IF NOT EXISTS targeted_work(wid INTEGER PRIMARY KEY REFERENCES work(id) ON DELETE CASCADE);
INSERT OR IGNORE INTO targeted_work SELECT DISTINCT wid FROM work_target;
-- 旧版本可能已清空再练名单，按教师发放记录还原整批的定向范围。
INSERT OR IGNORE INTO targeted_work
 SELECT wid FROM work_batch WHERE batch IN (
 SELECT json_extract(target,'$.batch') FROM audit WHERE op='redo' AND json_valid(target));
CREATE TRIGGER IF NOT EXISTS remember_work_scope AFTER INSERT ON work_target
 BEGIN INSERT OR IGNORE INTO targeted_work VALUES(NEW.wid); END;
DROP VIEW IF EXISTS work_inbox;
DROP VIEW IF EXISTS work_access;
DROP VIEW IF EXISTS visible_work;
CREATE VIEW visible_work AS
 SELECT w.*,g.label AS class,e.child FROM work w
 JOIN active_groups g ON g.id=w.gid
 JOIN class_entry e ON e.gid=w.gid AND w.id>e.after_work
 JOIN links l ON l.kind='class' AND l.owner=w.gid AND l.child=e.child
 LEFT JOIN work_batch b ON b.wid=w.id
 WHERE b.withdrawn IS NULL
 AND (NOT EXISTS(SELECT 1 FROM targeted_work t WHERE t.wid=w.id)
  OR EXISTS(SELECT 1 FROM work_target t WHERE t.wid=w.id AND t.child=e.child));

-- A delivery belongs to an enrollment. Changing learning routes can suspend it,
-- while submitted work remains a permanent part of the personal account.
CREATE VIEW work_access AS
 SELECT w.*, CASE
 WHEN w.topic>=1000 THEN CASE WHEN l.live=1 AND r.status='approved' AND r.lesson=w.topic
   AND coalesce(json_extract(p.body,'$.age'),0)>=max(l.min_age,r.min_age) THEN 1 ELSE 0 END
 WHEN json_extract(p.body,'$.age') IN (1,2) THEN 1
 WHEN w.topic>=153 THEN 0
 WHEN w.topic<136 AND q.q IN ('t0','t1','a0','a1') THEN 0
 ELSE 1 END AS available
 FROM visible_work w JOIN users u ON u.id=w.child AND u.active=1 AND u.role='student'
 LEFT JOIN state p ON p.uid=w.child
 LEFT JOIN lessons l ON w.topic>=1000 AND l.id=w.topic
 LEFT JOIN work_versions v ON w.topic>=1000 AND v.wid=w.id
 LEFT JOIN lesson_versions r ON r.revision=v.lesson_revision
 LEFT JOIN work_question q ON q.wid=w.id AND q.child=w.child AND q.attempt=0;
CREATE VIEW work_inbox AS SELECT * FROM work_access WHERE available=1;
CREATE TABLE IF NOT EXISTS assignment_receipts(
 teacher INTEGER NOT NULL REFERENCES users(id),
 proof TEXT NOT NULL,
 intent TEXT NOT NULL,
 gid INTEGER NOT NULL REFERENCES groupset(id),
 batch INTEGER NOT NULL UNIQUE REFERENCES work(id),
 questions INTEGER NOT NULL CHECK(questions>0),
 recipients INTEGER NOT NULL CHECK(recipients>0),
 deliveries INTEGER NOT NULL CHECK(deliveries>0),
 PRIMARY KEY(teacher,proof)
);
CREATE INDEX IF NOT EXISTS work_for_student ON work_target(child,wid);
CREATE INDEX IF NOT EXISTS class_for_student ON class_entry(child,gid);
-- One immutable, curated note per graded attempt. A student keeps it when
-- leaving a class. Removing the personal submission removes the feedback.
CREATE TABLE IF NOT EXISTS work_feedback(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 wid INTEGER NOT NULL,
 child INTEGER NOT NULL,
 attempt INTEGER NOT NULL CHECK(attempt>=0),
 teacher INTEGER NOT NULL REFERENCES users(id),
 code TEXT NOT NULL,
 message TEXT NOT NULL,
 issued INTEGER NOT NULL,
 opened INTEGER,
 UNIQUE(wid,child,attempt),
 FOREIGN KEY(wid,child) REFERENCES submission(wid,child) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS feedback_by_child ON work_feedback(child,id DESC);
CREATE INDEX IF NOT EXISTS unread_by_child ON work_feedback(child,id DESC) WHERE opened IS NULL;

-- Local recording consent is independent of sending text to a model.
CREATE TABLE IF NOT EXISTS family_recording(
 parent INTEGER NOT NULL REFERENCES users(id),
 child INTEGER NOT NULL REFERENCES users(id),
 PRIMARY KEY(parent,child)
);
CREATE TRIGGER IF NOT EXISTS recording_consent_remove AFTER DELETE ON links WHEN OLD.kind='family'
 BEGIN DELETE FROM family_recording WHERE child=OLD.child; END;
CREATE TRIGGER IF NOT EXISTS recording_consent_add AFTER INSERT ON links WHEN NEW.kind='family'
 BEGIN DELETE FROM family_recording WHERE child=NEW.child; END;

-- The refund procedure is part of the quote. A later setting never changes it.
CREATE TABLE IF NOT EXISTS refund_terms(
  oid TEXT PRIMARY KEY REFERENCES orders(id),
  required INTEGER NOT NULL CHECK(required IN (0,1)),
  revision INTEGER NOT NULL CHECK(revision>=0)
);
INSERT OR IGNORE INTO refund_terms
  SELECT oid,mode!='local',0 FROM channels;
CREATE TABLE IF NOT EXISTS refund_requests(
  id INTEGER PRIMARY KEY, oid TEXT NOT NULL REFERENCES orders(id),
  client_key TEXT NOT NULL, reason TEXT NOT NULL, created INTEGER NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('pending','withdrawn','declined','processing','attention','completed')),
  reviewer INTEGER REFERENCES users(id), decision TEXT, decided INTEGER, updated INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0, UNIQUE(oid,client_key)
);
CREATE UNIQUE INDEX IF NOT EXISTS refund_active ON refund_requests(oid)
 WHERE state IN ('pending','processing','attention');
CREATE INDEX IF NOT EXISTS refund_order ON refund_requests(oid,id DESC);
CREATE INDEX IF NOT EXISTS refund_queue ON refund_requests(state,id DESC);
CREATE INDEX IF NOT EXISTS orders_purchased ON orders(uid,created DESC);
CREATE INDEX IF NOT EXISTS ledger_dates ON ledger(at,oid);

-- Sharing of study summaries is separate from joining a family or receiving a subscription.
CREATE TABLE IF NOT EXISTS family_sharing(
  parent INTEGER REFERENCES users(id), child INTEGER REFERENCES users(id),
  shared INTEGER NOT NULL DEFAULT 1 CHECK(shared IN (0,1)),
  revision TEXT NOT NULL DEFAULT (lower(hex(randomblob(16)))),
  PRIMARY KEY(parent,child)
);
INSERT OR IGNORE INTO family_sharing(parent,child) SELECT owner,child FROM links WHERE kind='family';
CREATE TRIGGER IF NOT EXISTS start_family_sharing AFTER INSERT ON links WHEN NEW.kind='family'
 BEGIN INSERT INTO family_sharing(parent,child) VALUES(NEW.owner,NEW.child); END;
CREATE TRIGGER IF NOT EXISTS end_family_sharing AFTER DELETE ON links WHEN OLD.kind='family'
 BEGIN DELETE FROM family_sharing WHERE parent=OLD.owner AND child=OLD.child; END;
CREATE TABLE IF NOT EXISTS study_views(
  child INTEGER NOT NULL REFERENCES users(id), viewer INTEGER NOT NULL REFERENCES users(id),
  role TEXT NOT NULL, scope TEXT NOT NULL CHECK(scope IN ('summary','week','class')),
  gid INTEGER NOT NULL DEFAULT 0, day TEXT NOT NULL, seen INTEGER NOT NULL, reads INTEGER NOT NULL,
  PRIMARY KEY(child,viewer,role,scope,gid,day)
);
CREATE INDEX IF NOT EXISTS study_views_recent ON study_views(child,seen DESC);
CREATE INDEX IF NOT EXISTS study_views_cleanup ON study_views(day);

-- The student's take belongs to their account. Access is a separate, revocable join.
CREATE TABLE IF NOT EXISTS crew_jobs(
 id INTEGER PRIMARY KEY AUTOINCREMENT, creator INTEGER NOT NULL REFERENCES users,
 kind TEXT NOT NULL CHECK(kind IN ('family','class')), target INTEGER NOT NULL,
 script INTEGER NOT NULL CHECK(script BETWEEN 0 AND 35), goal INTEGER NOT NULL CHECK(goal IN (1,2,4,8,16,32)),
 mode TEXT NOT NULL CHECK(mode IN ('words','scene')), created INTEGER NOT NULL, ends INTEGER NOT NULL,
 closed INTEGER, nonce TEXT NOT NULL, UNIQUE(creator,nonce)
);
CREATE INDEX IF NOT EXISTS crew_jobs_open ON crew_jobs(creator,kind,target,ends) WHERE closed IS NULL;
CREATE TABLE IF NOT EXISTS crew_seats(
 job INTEGER NOT NULL REFERENCES crew_jobs(id) ON DELETE CASCADE, child INTEGER NOT NULL REFERENCES users,
 first INTEGER, last INTEGER, tried INTEGER NOT NULL DEFAULT 0, completed INTEGER, updated INTEGER,
 reply INTEGER, reverseTried INTEGER NOT NULL DEFAULT 0, reverseDone INTEGER,
 PRIMARY KEY(job,child)
);
CREATE INDEX IF NOT EXISTS crew_seats_child ON crew_seats(child,job DESC);
CREATE TABLE IF NOT EXISTS crew_access(
 job INTEGER NOT NULL, child INTEGER NOT NULL, kind TEXT NOT NULL, owner INTEGER NOT NULL,
 PRIMARY KEY(job,child), FOREIGN KEY(job,child) REFERENCES crew_seats(job,child) ON DELETE CASCADE,
 FOREIGN KEY(kind,owner,child) REFERENCES links(kind,owner,child) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS crew_access_link ON crew_access(kind,owner,child);
CREATE TRIGGER IF NOT EXISTS stop_crew_share AFTER UPDATE OF shared ON family_sharing WHEN NEW.shared=0
 BEGIN DELETE FROM crew_access WHERE kind='family' AND owner=NEW.parent AND child=NEW.child; END;
CREATE TRIGGER IF NOT EXISTS stop_crew_class AFTER UPDATE OF teacher,owner ON groupset
 WHEN OLD.teacher IS NOT NEW.teacher OR OLD.owner IS NOT NEW.owner
 BEGIN DELETE FROM crew_access WHERE kind='class' AND owner=OLD.id; END;
CREATE TRIGGER IF NOT EXISTS stop_crew_role AFTER UPDATE OF role ON users WHEN OLD.role<>NEW.role
 BEGIN
 DELETE FROM crew_access WHERE job IN (SELECT id FROM crew_jobs WHERE creator=OLD.id);
 DELETE FROM crew_access WHERE kind='class' AND owner IN (SELECT id FROM groupset WHERE owner=OLD.id);
 END;
CREATE TRIGGER IF NOT EXISTS discard_empty_take AFTER DELETE ON crew_access
 BEGIN DELETE FROM crew_seats WHERE job=OLD.job AND child=OLD.child AND first IS NULL; END;
CREATE VIEW IF NOT EXISTS crew_visible AS
 SELECT a.job,a.child,j.creator,j.kind,j.target,
 CASE WHEN j.kind='class' THEN g.label ELSE p.login END AS sender,u.login AS student
 FROM crew_access a JOIN crew_jobs j ON a.job=j.id AND j.kind=a.kind
 JOIN users p ON p.id=j.creator AND p.active=1
 JOIN users u ON u.id=a.child AND u.role='student' AND u.active=1
 LEFT JOIN active_groups g ON a.kind='class' AND g.id=a.owner AND g.teacher=j.creator
 LEFT JOIN family_sharing f ON a.kind='family' AND f.parent=a.owner AND f.child=a.child
 WHERE (a.kind='class' AND g.id=j.target AND p.role='teacher')
 OR (a.kind='family' AND a.child=j.target AND p.id=a.owner AND p.role='parent' AND f.shared=1);

-- A game is counted from its start in Beijing time. Social permission never grants
-- microphone, AI, family-summary or purchase permissions.
CREATE TABLE IF NOT EXISTS family_arena(
 parent INTEGER NOT NULL REFERENCES users, child INTEGER NOT NULL REFERENCES users,
 daily INTEGER NOT NULL DEFAULT 0 CHECK(daily BETWEEN 0 AND 20),
 revision TEXT NOT NULL DEFAULT (lower(hex(randomblob(16)))), PRIMARY KEY(parent,child)
);
CREATE INDEX IF NOT EXISTS family_arena_student ON family_arena(child);
INSERT OR IGNORE INTO family_arena(parent,child) SELECT owner,child FROM links WHERE kind='family';
CREATE TRIGGER IF NOT EXISTS arena_guardian_add AFTER INSERT ON links WHEN NEW.kind='family'
 BEGIN
  UPDATE family_arena SET daily=0,revision=lower(hex(randomblob(16))) WHERE child=NEW.child;
  INSERT INTO family_arena(parent,child) VALUES(NEW.owner,NEW.child);
  DELETE FROM queue WHERE uid=NEW.child;
 END;
CREATE TRIGGER IF NOT EXISTS arena_guardian_remove AFTER DELETE ON links WHEN OLD.kind='family'
 BEGIN
  DELETE FROM family_arena WHERE parent=OLD.owner AND child=OLD.child;
  UPDATE family_arena SET daily=0,revision=lower(hex(randomblob(16))) WHERE child=OLD.child;
  DELETE FROM queue WHERE uid=OLD.child;
 END;
CREATE TABLE IF NOT EXISTS arena_games(
 gid INTEGER PRIMARY KEY REFERENCES games ON DELETE CASCADE,
 reason TEXT NOT NULL CHECK(reason IN ('ranked','repeat','virtual','cancelled')),
 cap INTEGER NOT NULL CHECK(cap BETWEEN 1 AND 20)
);
INSERT OR IGNORE INTO arena_games SELECT id,CASE WHEN b=0 THEN 'virtual' ELSE 'ranked' END,3 FROM games;
CREATE INDEX IF NOT EXISTS arena_a ON games(a,started DESC);
CREATE INDEX IF NOT EXISTS arena_b ON games(b,started DESC);
CREATE INDEX IF NOT EXISTS arena_pair ON games(a,b,started);
CREATE INDEX IF NOT EXISTS arena_season ON games(season,sa,sb);
CREATE TABLE IF NOT EXISTS arena_handles(
 season TEXT NOT NULL, uid INTEGER NOT NULL REFERENCES users,
 tag TEXT NOT NULL DEFAULT (upper(hex(randomblob(4)))),
 PRIMARY KEY(season,uid),UNIQUE(season,tag)
);
CREATE TABLE IF NOT EXISTS arena_blocks(
 owner INTEGER NOT NULL, peer INTEGER NOT NULL, token TEXT NOT NULL DEFAULT (lower(hex(randomblob(16)))),
 PRIMARY KEY(owner,peer), UNIQUE(token), FOREIGN KEY(owner,peer) REFERENCES blocks(uid,target) ON DELETE CASCADE
);
INSERT OR IGNORE INTO arena_blocks(owner,peer) SELECT uid,target FROM blocks;
CREATE TRIGGER IF NOT EXISTS arena_block_add AFTER INSERT ON blocks
 BEGIN INSERT OR IGNORE INTO arena_blocks(owner,peer) VALUES(NEW.uid,NEW.target); END;
CREATE TRIGGER IF NOT EXISTS arena_revoke AFTER UPDATE OF daily ON family_arena WHEN NEW.daily=0
 BEGIN
 DELETE FROM queue WHERE uid=NEW.child;
 UPDATE arena_games SET reason='cancelled' WHERE gid IN (
  SELECT g.id FROM games g JOIN users u ON u.id=NEW.child AND u.minor=1
  WHERE (g.a=NEW.child OR g.b=NEW.child) AND (g.sa IS NULL OR g.sb IS NULL));
 END;
CREATE TRIGGER IF NOT EXISTS arena_leave AFTER DELETE ON family_arena
 BEGIN
 UPDATE arena_games SET reason='cancelled' WHERE gid IN (
  SELECT g.id FROM games g JOIN users u ON u.id=OLD.child AND u.minor=1
  WHERE (g.a=OLD.child OR g.b=OLD.child) AND (g.sa IS NULL OR g.sb IS NULL));
 END;
CREATE TRIGGER IF NOT EXISTS arena_disabled AFTER UPDATE OF role,active ON users WHEN NEW.active=0 OR OLD.role<>NEW.role
 BEGIN
 DELETE FROM queue WHERE uid=OLD.id;
 UPDATE family_arena SET daily=0, revision=lower(hex(randomblob(16))) WHERE parent=OLD.id OR child=OLD.id;
 UPDATE arena_games SET reason='cancelled' WHERE gid IN (
  SELECT g.id FROM games g WHERE (g.a=OLD.id OR g.b=OLD.id) AND (g.sa IS NULL OR g.sb IS NULL));
 END;

-- Multi-question duels. Games without rows here are older single-question games.
-- games.sa / games.sb keep the total score of a side once it has finished.
CREATE TABLE IF NOT EXISTS arena_rounds(
 gid INTEGER NOT NULL REFERENCES games ON DELETE CASCADE,n INTEGER NOT NULL,q INTEGER NOT NULL,PRIMARY KEY(gid,n));
CREATE TABLE IF NOT EXISTS arena_answers(
 gid INTEGER NOT NULL REFERENCES games ON DELETE CASCADE,side TEXT NOT NULL CHECK(side IN ('a','b')),
 n INTEGER NOT NULL,choice TEXT NOT NULL,score INTEGER NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(gid,side,n));

-- Invalidate open consent dialogs on membership changes or concurrent edits.
CREATE TABLE IF NOT EXISTS consent_version(
 child INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 revision TEXT NOT NULL DEFAULT (lower(hex(randomblob(16))))
);
INSERT OR IGNORE INTO consent_version(child) SELECT DISTINCT child FROM links WHERE kind='family';
CREATE TRIGGER IF NOT EXISTS consent_join AFTER INSERT ON links WHEN NEW.kind='family'
 BEGIN INSERT OR REPLACE INTO consent_version(child) VALUES(NEW.child); END;
CREATE TRIGGER IF NOT EXISTS consent_leave AFTER DELETE ON links WHEN OLD.kind='family'
 BEGIN UPDATE consent_version SET revision=lower(hex(randomblob(16))) WHERE child=OLD.child; END;

-- Keep handover history independent of staff account deletion.
CREATE TABLE IF NOT EXISTS class_handover(
 id INTEGER PRIMARY KEY AUTOINCREMENT, gid INTEGER NOT NULL REFERENCES groupset(id),
 previous INTEGER NOT NULL, successor INTEGER NOT NULL, actor INTEGER NOT NULL,
 changed INTEGER NOT NULL, students INTEGER NOT NULL, batches INTEGER NOT NULL,
 invitations INTEGER NOT NULL, collaborations INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS class_handover_recent ON class_handover(gid,id DESC);

CREATE TABLE IF NOT EXISTS lesson_actions(
 id INTEGER PRIMARY KEY AUTOINCREMENT,lesson INTEGER NOT NULL REFERENCES lessons(id),
 revision INTEGER NOT NULL REFERENCES lesson_versions(revision),
 actor INTEGER NOT NULL,action TEXT NOT NULL,changed INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS lesson_action_recent ON lesson_actions(lesson,id DESC);

CREATE TABLE IF NOT EXISTS friend_requests(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 recipient INTEGER NOT NULL REFERENCES users(id),
 sender INTEGER NOT NULL REFERENCES users(id),
 expires INTEGER NOT NULL,
 CHECK(recipient<>sender));
CREATE UNIQUE INDEX IF NOT EXISTS friend_pair ON friend_requests(min(recipient,sender),max(recipient,sender));
CREATE INDEX IF NOT EXISTS friend_inbox ON friend_requests(recipient,expires);
CREATE INDEX IF NOT EXISTS friend_outbox ON friend_requests(sender,expires);
CREATE TRIGGER IF NOT EXISTS clear_friend_access AFTER UPDATE OF active,role,minor ON users
 WHEN NEW.active=0 OR NEW.role<>'student' OR NEW.minor<>0
 BEGIN
 DELETE FROM friend_requests WHERE recipient=OLD.id OR sender=OLD.id;
 DELETE FROM codes WHERE kind='friend' AND child=OLD.id;
 END;
CREATE TRIGGER IF NOT EXISTS cancel_friend_block AFTER INSERT ON blocks
 BEGIN DELETE FROM friend_requests WHERE (recipient=NEW.uid AND sender=NEW.target)
 OR (recipient=NEW.target AND sender=NEW.uid); END;

CREATE TABLE IF NOT EXISTS friend_wait(
 uid INTEGER PRIMARY KEY REFERENCES queue(uid) ON DELETE CASCADE,
 peer INTEGER NOT NULL REFERENCES users(id), CHECK(uid<>peer));
CREATE TABLE IF NOT EXISTS friend_games(
 gid INTEGER PRIMARY KEY REFERENCES arena_games(gid) ON DELETE CASCADE);
CREATE TRIGGER IF NOT EXISTS end_friend_practice AFTER DELETE ON links WHEN OLD.kind='friend'
 BEGIN
 DELETE FROM queue WHERE uid IN (SELECT uid FROM friend_wait WHERE
 (uid=OLD.owner AND peer=OLD.child) OR (uid=OLD.child AND peer=OLD.owner));
 UPDATE arena_games SET reason='cancelled' WHERE gid IN (
 SELECT g.id FROM games g JOIN friend_games f ON g.id=f.gid
 WHERE ((g.a=OLD.owner AND g.b=OLD.child) OR (g.b=OLD.owner AND g.a=OLD.child))
 AND (g.sa IS NULL OR g.sb IS NULL));
 END;

-- Share immutable question text across games. Older rounds have no captured edition.
CREATE TABLE IF NOT EXISTS arena_editions(
 id INTEGER PRIMARY KEY,
 title TEXT NOT NULL, prompt TEXT NOT NULL, answer TEXT NOT NULL,
 alt1 TEXT NOT NULL, alt2 TEXT NOT NULL, explanation TEXT NOT NULL,
 UNIQUE(title,prompt,answer,alt1,alt2,explanation));
CREATE TABLE IF NOT EXISTS arena_round_editions(
 gid INTEGER NOT NULL,n INTEGER NOT NULL,edition INTEGER NOT NULL REFERENCES arena_editions(id),
 PRIMARY KEY(gid,n),FOREIGN KEY(gid,n) REFERENCES arena_rounds(gid,n) ON DELETE CASCADE);
CREATE TRIGGER IF NOT EXISTS protect_arena_edition BEFORE UPDATE ON arena_editions
 BEGIN SELECT RAISE(ABORT,'historical question is immutable'); END;

-- Each assignment references one edition shared by all students and attempts.
CREATE TABLE IF NOT EXISTS work_editions(
 id INTEGER PRIMARY KEY, title TEXT NOT NULL, bank TEXT NOT NULL CHECK(json_valid(bank)),
 UNIQUE(title,bank));
CREATE TABLE IF NOT EXISTS work_versions(
 wid INTEGER PRIMARY KEY REFERENCES work(id) ON DELETE CASCADE,
 edition INTEGER NOT NULL REFERENCES work_editions(id),
 lesson_revision INTEGER REFERENCES lesson_versions(revision));
CREATE TRIGGER IF NOT EXISTS protect_work_edition BEFORE UPDATE ON work_editions
 BEGIN SELECT RAISE(ABORT,'historical assignment is immutable'); END;

-- Calendar reports are bounded by the selected date range.
CREATE INDEX IF NOT EXISTS student_registrations ON users(created) WHERE role='student';
CREATE INDEX IF NOT EXISTS answer_dates ON work_answers(at,attempt,choice);
CREATE INDEX IF NOT EXISTS match_dates ON games(started);
CREATE INDEX IF NOT EXISTS report_received ON case_review(created);
CREATE INDEX IF NOT EXISTS report_completed ON case_review(closed) WHERE closed IS NOT NULL;
CREATE INDEX IF NOT EXISTS content_dates ON lesson_actions(changed,action);
CREATE INDEX IF NOT EXISTS classes_by_teacher ON groupset(teacher,owner,id);

-- Version 13. Checkout policy is frozen per order. A later renewal is a
-- separate purchase. The payment and refund ledger remains the source of truth.
CREATE UNIQUE INDEX IF NOT EXISTS orders_id_user ON orders(id,uid);
CREATE INDEX IF NOT EXISTS orders_user_search ON orders(uid,status,created DESC,id DESC);
CREATE INDEX IF NOT EXISTS orders_recent ON orders(created DESC,id DESC);
CREATE TABLE IF NOT EXISTS order_checkout(
  oid TEXT PRIMARY KEY REFERENCES orders(id),
  offer INTEGER NOT NULL CHECK(offer BETWEEN 0 AND 366),
  policy INTEGER NOT NULL CHECK(policy>=-1),
  due INTEGER CHECK(due IS NULL OR due>0),
  closed INTEGER CHECK(closed IS NULL OR closed>0)
) STRICT;
CREATE INDEX IF NOT EXISTS checkout_deadlines ON order_checkout(due) WHERE closed IS NULL AND due IS NOT NULL;
CREATE TABLE IF NOT EXISTS order_replays(
  uid INTEGER NOT NULL,
  request TEXT NOT NULL,
  oid TEXT NOT NULL,
  PRIMARY KEY(uid,request),
  FOREIGN KEY(oid,uid) REFERENCES orders(id,uid)
) STRICT;
CREATE INDEX IF NOT EXISTS replay_order ON order_replays(oid);
CREATE TRIGGER IF NOT EXISTS immutable_checkout
BEFORE UPDATE OF oid,offer,policy,due ON order_checkout
BEGIN SELECT RAISE(ABORT,'frozen checkout terms'); END;
CREATE TRIGGER IF NOT EXISTS immutable_checkout_end
BEFORE UPDATE OF closed ON order_checkout WHEN OLD.closed IS NOT NULL
BEGIN SELECT RAISE(ABORT,'checkout already closed'); END;

-- A staff finding alone never creates a restriction. An explicit decision
-- names an immutable case, subject, category, effective time, and duration.
CREATE TABLE IF NOT EXISTS social_actions(
  id INTEGER PRIMARY KEY,
  cid INTEGER NOT NULL UNIQUE REFERENCES case_review(cid),
  uid INTEGER NOT NULL REFERENCES users(id),
  category TEXT NOT NULL CHECK(category IN ('fairness','disturbance','contact','conduct')),
  hours INTEGER NOT NULL CHECK(hours BETWEEN 0 AND 720),
  created INTEGER NOT NULL CHECK(created>0),
  until INTEGER NOT NULL CHECK(until=created+hours*3600000),
  seen INTEGER CHECK(seen>=created)
) STRICT;
CREATE INDEX IF NOT EXISTS social_personal ON social_actions(uid,id DESC);
CREATE INDEX IF NOT EXISTS social_due ON social_actions(uid,until) WHERE hours>0;
CREATE TABLE IF NOT EXISTS social_appeals(
  id INTEGER PRIMARY KEY,
  aid INTEGER NOT NULL UNIQUE REFERENCES social_actions(id),
  reason TEXT NOT NULL CHECK(reason IN ('mistake','device','context','ownership','other')),
  detail TEXT NOT NULL CHECK(length(detail)<=240),
  created INTEGER NOT NULL CHECK(created>0),
  reviewer INTEGER REFERENCES users(id),
  decision TEXT CHECK(decision IN ('lift','uphold')),
  answer TEXT CHECK(answer IN ('not_proven','mistaken','reconsidered','verified','applies')),
  note TEXT CHECK(length(note) BETWEEN 1 AND 400),
  decided INTEGER CHECK(decided>=created),
  seen INTEGER CHECK(seen>=decided),
  CHECK((decision IS NULL AND reviewer IS NULL AND answer IS NULL AND decided IS NULL AND note IS NULL AND seen IS NULL)
    OR (decision IS NOT NULL AND reviewer IS NOT NULL AND answer IS NOT NULL AND decided IS NOT NULL AND note IS NOT NULL
      AND ((decision='lift' AND answer IN ('not_proven','mistaken','reconsidered'))
        OR (decision='uphold' AND answer IN ('verified','applies')))))
) STRICT;
CREATE INDEX IF NOT EXISTS appeal_inbox ON social_appeals(decision,id DESC);
CREATE INDEX IF NOT EXISTS appeal_pending ON social_appeals(id DESC) WHERE decision IS NULL;
CREATE TRIGGER IF NOT EXISTS social_frozen
BEFORE UPDATE OF id,cid,uid,category,hours,created,until ON social_actions
BEGIN SELECT RAISE(ABORT,'frozen social action'); END;
CREATE TRIGGER IF NOT EXISTS appeal_frozen
BEFORE UPDATE OF id,aid,reason,created ON social_appeals
BEGIN SELECT RAISE(ABORT,'frozen appeal'); END;
CREATE TRIGGER IF NOT EXISTS appeal_decided
BEFORE UPDATE OF decision,reviewer,decided,answer ON social_appeals WHEN OLD.decision IS NOT NULL
BEGIN SELECT RAISE(ABORT,'appeal already decided'); END;

-- A teacher's follow-up uses a different item from the original edition.
-- Membership and student results stay in the existing, revocable work tables.
CREATE TABLE IF NOT EXISTS work_followups(
 wid INTEGER PRIMARY KEY REFERENCES work(id),
 source INTEGER NOT NULL REFERENCES work(id) CHECK(source<wid),
 source_key TEXT NOT NULL CHECK(length(source_key) BETWEEN 1 AND 96),
 choice INTEGER NOT NULL CHECK(choice IN (0,6,7)),
 include_fixed INTEGER NOT NULL CHECK(include_fixed IN (0,1)),
 teacher INTEGER NOT NULL REFERENCES users(id),
 issued INTEGER NOT NULL CHECK(issued>0),
 proof TEXT NOT NULL UNIQUE CHECK(length(proof)=64),
 recipients INTEGER NOT NULL CHECK(recipients BETWEEN 1 AND 500)
) STRICT;
CREATE INDEX IF NOT EXISTS followup_source ON work_followups(source,source_key,wid);
CREATE TRIGGER IF NOT EXISTS immutable_followup BEFORE UPDATE ON work_followups
 BEGIN SELECT RAISE(ABORT,'immutable teaching receipt'); END;

-- A schedule can only withhold a separately granted capability. Restrictions
-- survive restoring a backup, but no AI, voice or matching grant is restored.
CREATE TABLE IF NOT EXISTS quiet_hours(
 id INTEGER PRIMARY KEY CHECK(id>=0),
 parent INTEGER, child INTEGER,
 revision INTEGER NOT NULL CHECK(revision>0),
 rules TEXT NOT NULL CHECK(json_valid(rules) AND json_type(rules)='array' AND length(rules)<=4096),
 proof TEXT NOT NULL UNIQUE CHECK(length(proof)=64),
 CHECK((id=0 AND parent IS NULL AND child IS NULL) OR
       (id>0 AND parent IS NOT NULL AND child IS NOT NULL AND parent<>child)),
 UNIQUE(parent,child),
 FOREIGN KEY(parent,child) REFERENCES family_arena(parent,child) ON DELETE CASCADE
) STRICT;
CREATE INDEX IF NOT EXISTS quiet_child ON quiet_hours(child,parent);
CREATE TRIGGER IF NOT EXISTS quiet_revision_guard BEFORE UPDATE ON quiet_hours
 WHEN NEW.id<>OLD.id OR OLD.parent IS NOT NEW.parent OR OLD.child IS NOT NEW.child OR NEW.revision<>OLD.revision+1
 BEGIN SELECT RAISE(ABORT,'invalid quiet schedule revision'); END;
