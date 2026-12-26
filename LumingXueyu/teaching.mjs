// Classroom analysis is always derived from the teacher's current enrollment
// window. Never group by a topic alone: a single work ID may carry several
// different questions. The public board never receives a roster or names.
const firstKey="coalesce(q.q,'c'||coalesce(b.variant,0))"
const count=list=>{
  const submitted=list.filter(r=>r.correct!==null)
  const right=submitted.filter(r=>r.correct).length
  const fixed=submitted.filter(r=>!r.correct&&r.fixed).length
  const waiting=list.filter(r=>r.correct===null&&r.available).length
  return {total:list.length,answered:submitted.length,right,fixed,
    wrong:submitted.length-right,open:submitted.length-right-fixed,
    waiting,paused:list.length-submitted.length-waiting}
}
const promptToken=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim()
const summarize=`count(*) total, count(s.correct) answered, coalesce(sum(s.correct),0) AS right,
  coalesce(sum(s.fixed),0) fixed, sum(CASE WHEN s.correct IS NULL AND w.available=1 THEN 1 ELSE 0 END) waiting,
  sum(CASE WHEN s.correct IS NULL AND w.available=0 THEN 1 ELSE 0 END) paused`
export function teachingDesk({one,rows,run,tx,check,num,hash,day,now,portfolio,audit,workTitle,publishedSet,setQuestion}){
  const digest=x=>hash(JSON.stringify(x))
  const scope=(me,g)=>check(me.role==='teacher'&&g&&g.teacher===me.id)
  const access=(g,wid)=>rows(`SELECT w.child,w.available,s.correct,s.fixed,s.firstChoice,s.retries,
      ${firstKey} AS item, u.login name, t.revision, coalesce(json_extract(st.body,'$.age'),0) age
    FROM work_access w JOIN users u ON u.id=w.child
    JOIN school_access t ON t.gid=w.gid AND t.child=w.child
    LEFT JOIN state st ON st.uid=w.child LEFT JOIN work_batch b ON b.wid=w.id
    LEFT JOIN work_question q ON q.wid=w.id AND q.child=w.child AND q.attempt=0
    LEFT JOIN graded_work s ON s.wid=w.id AND s.child=w.child
    WHERE w.gid=? AND w.id=? ORDER BY w.child`,g.id,wid)
  function page(me,g,p){
    const before=p.before==null?Number.MAX_SAFE_INTEGER:num(p.before)
    const list=rows(`SELECT w.id wid,w.topic,w.label,coalesce(b.batch,w.id) batch,b.due,
      f.source,${summarize}
      FROM work_access w LEFT JOIN graded_work s ON s.wid=w.id AND s.child=w.child
      LEFT JOIN work_batch b ON b.wid=w.id LEFT JOIN work_followups f ON f.wid=w.id
      WHERE w.gid=? AND w.id<? GROUP BY w.id HAVING count(s.correct)>0
      ORDER BY w.id DESC LIMIT 11`,g.id,before)
    portfolio.readClass(me,g.id)
    return {className:g.label,items:list.slice(0,10).map(x=>({...x,title:workTitle(x.wid,x.topic),
      open:x.answered-x.right-x.fixed,wrong:x.answered-x.right})),next:list.length>10?list[9].wid:null}
  }
  function load(g,p){
    const wid=num(p.wid)
    const recipients=access(g,wid)
    check(recipients.some(r=>r.correct!==null),'当前班级没有可讲评的作答，请刷新',409)
    const master=one(`SELECT w.topic,w.label,v.edition,v.lesson_revision rev,e.bank,b.due,b.batch,
       f.source FROM work w LEFT JOIN work_versions v ON v.wid=w.id LEFT JOIN work_editions e ON e.id=v.edition
       LEFT JOIN work_batch b ON b.wid=w.id LEFT JOIN work_followups f ON f.wid=w.id
       WHERE w.id=? AND w.gid=?`,wid,g.id)
    const bank=master.bank?JSON.parse(master.bank):null
    const topic=master.topic
    const live=topic<1000||publishedSet(topic)?.revision===master.rev
    const reason=!bank?'这份历史作业没有保存原题，只显示交卷情况。':
      !live?'扩展课已下架或换版，保留历史统计。请按最新版本另行布置。':
      master.source?'这是巩固作业。请从原题查看两次作答的对照。':''
    const groups=Map.groupBy(recipients,r=>r.item)
    return {master,wid,bank,groups,topic,recipients,live,reason}
  }
  function summary(g,origin){
    const {wid,groups,topic,master,recipients,bank,reason,live}=origin
    const links=rows(`SELECT f.wid,f.source_key item,f.choice,f.include_fixed AS includeFixed,f.issued,w.label,
        ${summarize}
      FROM work_followups f JOIN work_access w ON w.id=f.wid AND w.gid=?
      JOIN work_access src ON src.id=f.source AND src.child=w.child AND src.gid=w.gid
      LEFT JOIN graded_work s ON s.wid=w.id AND s.child=w.child
      WHERE f.source=? GROUP BY f.wid ORDER BY f.wid DESC`,g.id,wid)
    const items=[]
    for(const [key,group] of groups){
      if(!bank||!Object.hasOwn(bank,key))continue
      const q=bank[key],stats=count(group)
      if(!stats.answered)continue
      const options=q.options.map((text,n)=>{
        const selected=group.filter(r=>r.firstChoice===n+5)
        return {text,slot:n+5,n:selected.length,fixed:selected.filter(r=>r.fixed).length,
          eligible:selected.filter(r=>!r.correct&&r.available&&!r.fixed).length}
      })
      items.push({key,question:q.question,answer:q.answer,why:q.why,options,
        missing:stats.answered-options.reduce((sum,r)=>sum+r.n,0),...stats,
        canProject:live&&stats.total===stats.answered,
        followups:links.filter(r=>r.item===key).map(({item,...r})=>r)})
    }
    items.sort((a,b)=>b.open-a.open||b.answered-a.answered||a.key.localeCompare(b.key))
    return {wid,topic,label:master.label,title:workTitle(wid,topic),batch:master.batch||wid,due:master.due,
      source:master.source,reason,...count(recipients),items}
  }
  function select(origin,p){
    const {groups,bank}=origin
    check(typeof p.key==='string'&&bank&&Object.hasOwn(bank,p.key)&&groups.has(p.key),
      '找不到这组原题，请重新查看',409)
    const group=groups.get(p.key)
    check(group.some(r=>r.correct!==null),'还没有收到这组题的作答',409)
    return {group,q:bank[p.key]}
  }
  // A projected answer could give away the solution to a still-open item,
  // including a different assignment that reused the same prompt.
  function projection(g,origin,p){
    const {group,q}=select(origin,p)
    check(origin.live&&group.every(r=>r.correct!==null),'同题仍有人未交或课程已调整，暂不能投屏讲评',409)
    const unfinished=rows(`SELECT DISTINCT ${firstKey} item,v.edition,w.topic
      FROM work_access w LEFT JOIN work_batch b ON b.wid=w.id
      LEFT JOIN submission s ON s.wid=w.id AND s.child=w.child
      LEFT JOIN work_question q ON q.wid=w.id AND q.child=w.child AND q.attempt=0
      LEFT JOIN work_versions v ON v.wid=w.id
      WHERE w.gid=? AND s.wid IS NULL
      UNION
      SELECT q.q item,v.edition,w.topic
      FROM work_access w JOIN graded_work s ON s.wid=w.id AND s.child=w.child
      JOIN work_question q ON q.wid=w.id AND q.child=w.child AND q.attempt=s.retries+1
      LEFT JOIN work_versions v ON v.wid=w.id
      WHERE w.gid=? AND s.correct=0 AND s.fixed=0`,g.id,g.id)
    const held=new Map()
    for(const other of unfinished){
      if(!held.has(other.edition)){
        const record=other.edition?one('SELECT bank FROM work_editions WHERE id=?',other.edition):null
        held.set(other.edition,record?JSON.parse(record.bank):null)
      }
      const pending=held.get(other.edition)?.[other.item]
      check(pending?promptToken(pending.question)!==promptToken(q.question):(other.topic!==origin.topic||other.item!==p.key),
        '班内还有同一道题待交，请收齐后再投屏',409)
    }
    // No assignment label (it can contain a name), analytics or identifiers.
    return {question:q.question,options:[...q.options].sort(),...(p.reveal===true?{answer:q.answer,why:q.why}:{})}
  }
  function normalize(p){
    check(typeof p.key==='string'&&p.key.length>0&&p.key.length<=96&&[0,6,7].includes(p.choice)
      &&typeof p.includeFixed==='boolean'&&p.targets===undefined&&p.students===undefined&&p.answer===undefined
      &&p.topic===undefined&&p.label===undefined&&p.question===undefined,'请从讲评页面选择原题和练习范围',400)
    const due=p.due??null
    if(due!==null){
      const t=typeof due==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(due)?Date.parse(due+'T00:00:00Z'):NaN
      check(Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===due,'请选择有效截止日期',400)
    }
    return {source:num(p.wid),key:p.key,choice:p.choice,includeFixed:p.includeFixed,due}
  }
  function plan(me,g,origin,params){
    const {master,topic,wid,bank}=origin
    const {key,choice,includeFixed,due}=params
    check(!origin.reason,origin.reason,409)
    check(!due||due>=day(),'截止日应为今天或之后的日期',400)
    const {group,q}=select(origin,params)
    const selected=group.filter(r=>!r.correct&&r.firstChoice>=6&&(!choice||choice===r.firstChoice))
    const recipients=[],skipped={fixed:0,paused:0,assigned:0,exhausted:0}
    const already=rows(`SELECT t.child,f.wid FROM work_followups f JOIN work_target t ON t.wid=f.wid
      JOIN work_batch b ON b.wid=f.wid WHERE f.source=? AND b.withdrawn IS NULL ORDER BY t.child,f.wid`,wid)
    const reserved=new Set(already.map(r=>r.child))
    // The same bank can be shared by many deliveries. Load editions once
    // and compare prompt text as well as keys across question revisions.
    const used=new Map(),editions=new Map([[master.edition,bank]])
    const history=rows(`SELECT w.child,${firstKey} item,v.edition,z.q extra
      FROM work_access w JOIN school_access sc ON sc.child=w.child AND sc.gid=?
      LEFT JOIN work_batch b ON b.wid=w.id
      LEFT JOIN work_question q ON q.wid=w.id AND q.child=w.child AND q.attempt=0
      LEFT JOIN work_question z ON z.wid=w.id AND z.child=w.child AND z.attempt>0
      LEFT JOIN work_versions v ON v.wid=w.id
      WHERE w.topic=? ORDER BY w.child,w.id,z.attempt`,g.id,topic)
    for(const {child,item,edition,extra} of history){
      if(!editions.has(edition)){
        const row=edition?one('SELECT bank FROM work_editions WHERE id=?',edition):null
        editions.set(edition,row?JSON.parse(row.bank):null)
      }
      const capture=editions.get(edition)
      if(!used.has(child))used.set(child,new Set())
      for(const k of [item,extra])if(k){
        const question=capture?.[k]?.question??bank[k]?.question
        if(question)used.get(child).add(promptToken(question))
      }
    }
    const selectedWork=[],alternates=new Map()
    const original=promptToken(q.question)
    const alternateKeys=Object.keys(bank).filter(k=>k!==key&&promptToken(bank[k].question)!==original)
    for(const learner of selected){
      const {child,name,age,fixed,available}=learner
      if(reserved.has(child)){skipped.assigned++;continue}
      if(fixed&&!includeFixed){skipped.fixed++;continue}
      if(!available){skipped.paused++;continue}
      const tier=['k','t','a'][age||0]
      const next=alternateKeys.find(k=>(topic>=136||k[0]==='c'||k[0]===tier)&&!used.get(child)?.has(promptToken(bank[k].question)))
      if(!next){skipped.exhausted++;continue}
      if(!alternates.has(next))alternates.set(next,{index:alternates.size+1,question:bank[next].question,options:[...bank[next].options].sort(),count:0})
      const variant=alternates.get(next)
      variant.count++
      recipients.push({id:child,name,index:variant.index,fixed:!!fixed})
      selectedWork.push([child,next])
    }
    check(recipients.length<=500,'每组最多 500 人，请按首答选项分组',409)
    const last=one('SELECT max(wid) n FROM work_followups WHERE source=?',wid).n
    const transfer=one('SELECT max(id) n FROM class_handover WHERE gid=?',g.id).n
    const proof=digest([me.id,g.id,transfer,master.edition,master.rev,params,group,selectedWork,last])
    const label=('巩固练习 · '+workTitle(wid,topic)).slice(0,75)
    const preview={proof,label,due,matched:selected.length,skipped,recipients,questions:[...alternates.values()]}
    return {preview,selectedWork}
  }
  function followup(me,g,p,publish){
    const params=normalize(p)
    const {source,key,choice,includeFixed,due}=params
    if(publish){
      check(typeof p.proof==='string'&&/^[a-f0-9]{64}$/.test(p.proof),'请先预览收件人和题目',400)
      const receipt=one(`SELECT f.*,b.due,b.withdrawn,w.gid FROM work_followups f
        JOIN work w ON w.id=f.wid JOIN work_batch b ON b.wid=f.wid WHERE f.proof=?`,p.proof)
      if(receipt){
        check(receipt.teacher===me.id&&receipt.gid===g.id&&receipt.source===source&&receipt.source_key===key&&
          receipt.choice===choice&&!!receipt.include_fixed===includeFixed&&receipt.due===due,
          '发布内容和预览不符，请刷新',409)
        check(!receipt.withdrawn&&one('SELECT 1 FROM work_access WHERE gid=? AND id=? LIMIT 1',g.id,receipt.wid),
          '该练习已撤回或接收范围已变化',409)
        return {wid:receipt.wid,recipients:receipt.recipients,replayed:true}
      }
    }
    const origin=load(g,p)
    const {preview,selectedWork}=plan(me,g,origin,params)
    if(!publish){
      portfolio.readClass(me,g.id)
      return preview
    }
    check(preview.proof===p.proof,'名单、作答或可用题目有变化，请重新预览',409)
    check(selectedWork.length>0,'没有符合条件的学生或可用新题',409)
    const wid=Number(run('INSERT INTO work(gid,topic,label) VALUES(?,?,?)',g.id,origin.topic,preview.label).lastInsertRowid)
    run('INSERT INTO work_versions(wid,edition,lesson_revision) SELECT ?,edition,lesson_revision FROM work_versions WHERE wid=?',wid,source)
    run('INSERT INTO work_batch(wid,batch,variant,due) VALUES(?,?,0,?)',wid,wid,due)
    for(const [child,variant] of selectedWork){
      run('INSERT INTO work_target VALUES(?,?)',wid,child)
      setQuestion(wid,child,0,variant)
    }
    run(`INSERT INTO work_followups(wid,source,source_key,choice,include_fixed,teacher,issued,proof,recipients)
      VALUES(?,?,?,?,?,?,?,?,?)`,wid,source,key,choice,Number(includeFixed),me.id,now(),p.proof,selectedWork.length)
    audit(me.id,'publishFollowup',JSON.stringify({gid:g.id,wid,source,count:selectedWork.length}))
    return {wid,recipients:selectedWork.length,replayed:false}
  }
  function withdraw(wids,at){
    let changed=0
    for(const id of wids)changed+=run(`UPDATE work_batch SET withdrawn=?
      WHERE withdrawn IS NULL AND wid IN (SELECT wid FROM work_followups WHERE source=?)`,at,id).changes
    return changed
  }
  function api(me,g,p){
    scope(me,g)
    return tx(()=>{
      if(p.op==='teachingList')return page(me,g,p)
      if(p.op==='followupPreview'||p.op==='publishFollowup')return followup(me,g,p,p.op==='publishFollowup')
      const origin=load(g,p)
      portfolio.readClass(me,g.id)
      if(p.op==='teachingBoard')return projection(g,origin,p)
      check(p.op==='teachingDetail','操作不存在',404)
      return {...summary(g,origin),today:day()}
    })
  }
  return {api,withdraw}
}
