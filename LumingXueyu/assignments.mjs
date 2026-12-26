// A teacher previews actual recipients, not dates of birth or learner profiles.
// A receipt deduplicates delivery even if the first HTTP response never arrived.
export function assignmentDesk({one,rows,run,tx,check,num,str,hash,day,seed,classPicker,captureWork,setQuestion,audit,portfolio,publishedSet}) {
  const digest = value => hash(JSON.stringify(value))
  function normalize(p) {
    const topics=p.topics??[p.topic]
    check(Array.isArray(topics) && topics.length>=1 && topics.length<=10 &&
      new Set(topics).size===topics.length && topics.every(t=>Number.isSafeInteger(t) && t>=0 && (seed[t] || t>=1000)),
      '请选择 1 至 10 个不同的知识点',400)
    const perTopic=p.perTopic??1, due=p.due||null
    check(perTopic===1 || perTopic===2,'每个知识点可出 1 或 2 题',400)
    check(due===null || (typeof due==='string' && /^\d{4}-\d{2}-\d{2}$/.test(due) &&
      Number.isFinite(Date.parse(due)) && new Date(due).toISOString().slice(0,10)===due),
      '请填写有效的截止日',400)
    let targets=null
    if (p.targets!==undefined) {
      check(Array.isArray(p.targets) && p.targets.length>=1 && p.targets.length<=500 &&
        new Set(p.targets).size===p.targets.length,'请选择 1 至 500 名不同的学生',400)
      targets=p.targets.map(num).sort((a,b)=>a-b)
    }
    return {gid:num(p.gid),label:str(p.label),topics,perTopic,due,targets,fresh:p.fresh===true}
  }
  function plan(teacher,g,params,intent) {
    const {topics,perTopic,due,targets}=params
    check(!due || due>=day(),'截止日应为今天或之后的日期',400)
    const extensions=new Map()
    for(const topic of topics)if(topic>=1000) {
      const set=publishedSet(topic)
      check(set,'扩展课未发布或已下架，请刷新后重新选择。',409)
      check(set.keys.length>=perTopic,'《'+set.title+'》只有一道题，请改用每课一题。',400)
      extensions.set(topic,set)
    }
    const all=rows("SELECT s.child,u.login,s.revision,coalesce(json_extract(p.body,'$.age'),0) AS tier " +
      "FROM school_access s JOIN users u ON u.id=s.child AND u.active=1 AND u.role='student' " +
      "LEFT JOIN state p ON p.uid=s.child WHERE s.gid=? ORDER BY s.child",g.id)
    const selected=targets && new Set(targets)
    const roster=selected ? all.filter(s=>selected.has(s.child)) : all
    check(!targets || roster.length===targets.length,'所选学生已不在当前班级，请刷新名单',409)
    check(roster.length,'请先让学生入班，再布置作业',409)
    const distribution=new Map()
    const recipients=roster.map(({child,login,tier})=>{
      const available=topics.filter(topic=>topic>=1000?tier>=extensions.get(topic).minAge:topic<153 || tier===1 || tier===2)
      for(const topic of available){
        if(!distribution.has(topic))distribution.set(topic,[])
        distribution.get(topic).push(child)
      }
      return {id:child,name:login,count:available.length*perTopic}
    })
    const points=topics.map(topic=>{
      const set=extensions.get(topic)
      return {topic,title:set?.title??seed[topic][0],students:distribution.get(topic)?.length||0,
        ...(set?{revision:set.revision,minAge:set.minAge,count:set.keys.length}:{})}
    })
    const previous=one('SELECT max(id) AS id FROM work WHERE gid=?',g.id).id
    const handover=one('SELECT max(id) AS id FROM class_handover WHERE gid=?',g.id).id
    const proof=digest([teacher,g.id,g.label,handover,previous,intent,roster,points])
    const audience=new Set([...distribution.values()].flat())
    const summary={count:distribution.size*perTopic,students:audience.size,
      deliveries:recipients.reduce((n,r)=>n+r.count,0)}
    return {distribution,audience,extensions,preview:{proof,className:g.label,points,recipients,...summary},summary}
  }
  return function assignment(me,g,p) {
    check(me.role==='teacher' && g && g.teacher===me.id)
    const legacy=p.op==='assign', preview=p.op==='assignmentPreview'
    if(legacy)check(p.targets===undefined && p.proof===undefined,'请先预览分组作业',400)
    if(!legacy&&!preview)check(typeof p.proof==='string' && /^[0-9a-f]{64}$/.test(p.proof),'请重新预览作业',400)
    const params=normalize(p),intent=digest(params),teacher=me.id
    const {label,topics,perTopic,due,fresh}=params
    return tx(()=>{
      if(!legacy&&!preview){
        const receipt=one('SELECT * FROM assignment_receipts WHERE teacher=? AND proof=?',teacher,p.proof)
        if(receipt){
          check(receipt.gid===g.id && receipt.intent===intent,'发布内容与预览不符，请重新核对',409)
          check(!one('SELECT 1 FROM work_batch WHERE batch=? AND withdrawn IS NOT NULL',receipt.batch),'这份作业已经撤回，请重新预览',409)
          return {batch:receipt.batch,count:receipt.questions,students:receipt.recipients,deliveries:receipt.deliveries,replayed:true}
        }
      }
      const current=plan(teacher,g,params,intent)
      if(preview){
        portfolio.readClass(me,g.id)
        return current.preview
      }
      const {distribution,audience,extensions,summary}=current
      check(!legacy || !extensions.size,'布置扩展课前请先预览。',409)
      if(legacy)check(summary.deliveries===current.preview.recipients.length*topics.length*perTopic,
        '有学生无法学习所选课程，请在新版本中预览后分组发布',409)
      else check(p.proof===current.preview.proof,'班级、学习路线或作业已变化，请重新预览',409)
      check(summary.students>0,'没有能学习这些课程的学生，请调整知识点或名单',409)
      const picker=fresh?classPicker([...audience]):null
      // Plan every choice before inserting anything, so a second question is
      // never counted as an earlier exposure to the first one in this batch.
      const picks=new Map()
      if(picker)for(const [topic,ids] of distribution)picks.set(topic,picker.pick(topic,perTopic,new Set(ids),extensions.get(topic)?.keys))
      let batch
      for(const topic of topics){
        const children=distribution.get(topic)
        if(!children)continue
        for(let variant=0;variant<perTopic;variant++){
          const wid=Number(run('INSERT INTO work(gid,topic,label) VALUES(?,?,?)',g.id,topic,label).lastInsertRowid)
          captureWork(wid,topic,extensions.get(topic))
          batch??=wid
          run('INSERT INTO work_batch(wid,batch,variant,due) VALUES(?,?,?,?)',wid,batch,variant,due)
          const key=picks.get(topic)?.[variant]??extensions.get(topic)?.keys[variant]??'c'+variant
          for(const child of children){
            run('INSERT INTO work_target VALUES(?,?)',wid,child)
            if(key!=='c'+variant)setQuestion(wid,child,0,key)
          }
        }
      }
      if(!legacy)run('INSERT INTO assignment_receipts(teacher,proof,intent,gid,batch,questions,recipients,deliveries) VALUES(?,?,?,?,?,?,?,?)',
        teacher,p.proof,intent,g.id,batch,summary.count,summary.students,summary.deliveries)
      audit(teacher,'assign',JSON.stringify({gid:g.id,batch,due,selected:!!params.targets,...summary}))
      return {batch,...summary}
    })
  }
}
