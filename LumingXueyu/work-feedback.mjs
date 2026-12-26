// Only a current teacher can send these lesson-specific prompts. The student
// copy stores the approved wording in force at the time of delivery.
const prompts=Object.freeze({
  steady:['表扬坚持','谢谢你认真完成这道题。明天盖住答案，再试着讲一遍自己的思路。'],
  extend:['换个场景','把例句里的人物或地点换成你熟悉的，再说一句。你已经可以试着自己造句了。'],
  subject:['找主语','先问自己，句子在说谁或什么？圈出这一部分，再看动词怎么变。'],
  time:['看时间线索','先找出时间词，说说这件事是平时做的、正在做的，还是已经发生的。再读一遍完整的句子。'],
  compare:['对照选项','把你选的词和答案分别放回原句，读一读。哪一句更符合题目的意思？先说出区别，再做下一题。'],
  rhythm:['跟读例句','先听原句，再慢慢跟读。最后合上文字，试着把整句话说出来。'],
  retry:['鼓励订正','谢谢你愿意再试。回到讲解里找一条规则，用自己的话说清楚后，再换一道题练练。'],
  growth:['肯定进步','我看到了你这次的进步。把刚才用到的方法记下来，下次遇到类似的句子就能用上。']
})
export function workFeedback({one,rows,run,tx,check,num,now,audit,portfolio,workTitle,workQuestion,workKey}){
  const unread=child=>one('SELECT count(*) n FROM work_feedback WHERE child=? AND opened IS NULL',child).n
  const history=(child,wid)=>rows('SELECT id,attempt,message,issued,opened FROM work_feedback WHERE child=? AND wid=? ORDER BY attempt DESC',child,wid)
  function reviewRows(gid,wid){
    return rows(
      'SELECT w.topic,w.label,w.available,u.id,u.login,s.revision,r.correct,r.fixed,r.retries,r.firstChoice,r.lastChoice,'+
      'f.teacher,f.message,f.code,f.issued FROM work_access w JOIN users u ON u.id=w.child '+
      'JOIN school_access s ON s.gid=w.gid AND s.child=w.child '+
      'JOIN graded_work r ON r.child=w.child AND r.wid=w.id '+
      'LEFT JOIN work_feedback f ON f.wid=w.id AND f.child=w.child AND f.attempt=r.retries '+
      'WHERE w.gid=? AND w.id=? ORDER BY w.child',gid,wid)
  }
  function inspect(me,g,p) {
    check(me.role==='teacher'&&g&&g.teacher===me.id)
    const wid=num(p.wid)
    const members=reviewRows(g.id,wid)
    check(members.length,'暂时没有可查看的作答，请刷新班级',409)
    portfolio.readClass(me,g.id)
    const {label,topic}=members[0]
    return {label,topic,title:workTitle(wid,topic),prompts:Object.entries(prompts).map(([code,[name,text]])=>({code,name,text})),
      students:members.map(r=>{
        const q=workQuestion(topic,workKey(wid,r.id,r.retries),wid)
        const choice=r.retries ? r.lastChoice : r.firstChoice
        return {id:r.id,name:r.login,revision:r.revision,attempt:r.retries,correct:!!(r.correct||r.fixed),
          question:q.question,selected:choice?q.options[choice-5]:null,answer:q.answer,
          available:!!r.available,message:r.message,issued:r.issued}
      })}
  }
  function send(me,g,p) {
    check(me.role==='teacher'&&g&&g.teacher===me.id)
    const wid=num(p.wid),{targets,code}=p
    check(typeof code==='string' && Object.hasOwn(prompts,code) && p.text===undefined && p.message===undefined,
      '请选择列表中的反馈',400)
    check(Array.isArray(targets)&&targets.length>0&&targets.length<=500&&
      targets.every(t=>t&&Number.isSafeInteger(t.id)&&t.id>0&&Number.isSafeInteger(t.attempt)&&
        t.attempt>=0&&typeof t.revision==='string')&&new Set(targets.map(t=>t.id)).size===targets.length,
      '请核对作答名单',400)
    return tx(()=>{
      const all=new Map(reviewRows(g.id,wid).map(r=>[r.id,r]))
      const at=now(),text=prompts[code][1]
      let sent=0
      for(const t of targets){
        const item=all.get(t.id)
        check(item&&item.available&&item.revision===t.revision&&item.retries===t.attempt,
          '学生、路线或作答有变化，请刷新后再选',409)
        if(item.message){
          check(item.code===code&&item.teacher===me.id,'该次作答已有反馈，请刷新',409)
          continue
        }
        run('INSERT INTO work_feedback(wid,child,attempt,teacher,code,message,issued) VALUES(?,?,?,?,?,?,?)',
          wid,t.id,t.attempt,me.id,code,text,at)
        sent++
      }
      if(sent)audit(me.id,'workFeedback',JSON.stringify({gid:g.id,wid,code,sent}))
      return {sent,existing:targets.length-sent}
    })
  }
  function list(me,p) {
    check(me.role==='student')
    const before=p.before===undefined?Number.MAX_SAFE_INTEGER:num(p.before)
    check(p.unread===undefined||typeof p.unread==='boolean','请检查筛选条件',400)
    const result=rows(
      'SELECT f.id,f.wid,f.code,f.message,f.issued,f.opened,f.attempt,w.topic,w.label,a.choice '+
      'FROM work_feedback f JOIN work w ON w.id=f.wid '+
      'LEFT JOIN work_answers a ON a.wid=f.wid AND a.child=f.child AND a.attempt=f.attempt '+
      'WHERE f.child=? AND f.id<? '+(p.unread?'AND f.opened IS NULL ':'')+'ORDER BY f.id DESC LIMIT 11',me.id,before)
    return {unread:unread(me.id),more:result.length>10,items:result.slice(0,10).map(({choice,...r})=>{
      const q=workQuestion(r.topic,workKey(r.wid,me.id,r.attempt),r.wid)
      return {...r,title:workTitle(r.wid,r.topic),question:q.question,selected:choice?q.options[choice-5]:null,answer:q.answer,why:q.why}
    })}
  }
  function acknowledge(me,p){
    check(me.role==='student')
    return tx(()=>{
      const result=run('UPDATE work_feedback SET opened=coalesce(opened,?) WHERE child=? AND id=?',now(),me.id,num(p.id))
      check(result.changes===1,'这条反馈不存在',404)
      return {unread:unread(me.id)}
    })
  }
  return {unread,history,inspect,send,list,acknowledge}
}
