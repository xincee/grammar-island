// Human-reviewed findings and private appeals. A report cannot freeze an
// account. Limits apply only to matchmaking, ranking and new friendships.
import hasContact from './assets/tutor-contact.js'
const hour=3600000, windowMs=720*hour
const categories=['fairness','disturbance','contact','conduct']
const grounds=['mistake','device','context','ownership','other']
const answers={lift:['not_proven','mistaken','reconsidered'],uphold:['verified','applies']}
const from=` FROM social_actions a LEFT JOIN social_appeals p ON p.aid=a.id `
const live=`a.hours>0 AND a.until>? AND (p.decision IS NULL OR p.decision='uphold')`
const ownFields=`a.id,a.category,a.created,a.hours,a.until,a.seen,
  p.reason,p.detail,p.created appealed,p.decision,p.answer,p.decided,p.seen resultSeen`
const privileged=` FROM social_appeals p JOIN social_actions a ON a.id=p.aid
  JOIN cases c ON c.id=a.cid JOIN case_review r ON r.cid=a.cid
  LEFT JOIN case_games cg ON cg.cid=a.cid LEFT JOIN games g ON g.id=cg.gid `
const projected=`p.id,p.reason,p.detail,p.created,p.decision,p.answer,p.decided,p.reviewer,p.note,
  a.id aid,a.category,a.created issued,a.hours,a.until,a.uid,a.cid,c.reason report,
  r.reviewer original,r.note basis,cg.gid,g.started,
  CASE WHEN a.uid=g.a THEN g.sa ELSE g.sb END subjectScore,
  CASE WHEN a.uid=g.a THEN g.sb ELSE g.sa END opponentScore`
const independent='c.uid<>? AND a.uid<>? AND r.reviewer<>?'
export function communityDesk({one,rows,run,tx,now,cfg,config,check,num,str,active,audit}){
  const staff=me=>check(['admin','ops'].includes(me.role))
  const policy=()=>cfg('socialPolicy',{enabled:true,maxHours:168,revision:0})
  const safe=(value,max=400)=>{
    const text=str(value,max)
    check(!hasContact(text)&&!/(?:https?:\/\/|www\.|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069])/iu.test(text),
      '请勿填写联系方式、网址或不可见控制字符',400)
    return text
  }
  function settings(me,p){
    check(me.role==='admin')
    return tx(()=>{
      const last=policy()
      check(p.revision===last.revision,'设置已更新，请重新打开',409)
      check(typeof p.enabled==='boolean'&&Number.isSafeInteger(p.maxHours)&&p.maxHours>0&&p.maxHours<=720,
        '暂停时长上限应为 1 至 720 小时',400)
      const next={enabled:p.enabled,maxHours:p.maxHours,revision:last.revision+1}
      config('socialPolicy',next)
      audit(me.id,'socialPolicy',JSON.stringify(next))
      return next
    })
  }
  function until(uid,at=now()){
    return one('SELECT max(a.until) expires'+from+'WHERE a.uid=? AND '+live,uid,at).expires||0
  }
  function brief(uid,at=now()){
    const unseen=one(`SELECT count(*) n`+from+`WHERE a.uid=? AND
      (a.seen IS NULL OR (p.decided IS NOT NULL AND p.seen IS NULL))`,uid).n
    return {at,until:until(uid,at),unseen}
  }
  function removeWaits(uid){
    run(`DELETE FROM queue WHERE uid=? OR uid IN (SELECT uid FROM friend_wait WHERE peer=?)`,uid,uid)
    run(`DELETE FROM codes WHERE child=? AND kind='friend'`,uid)
    run('DELETE FROM friend_requests WHERE sender=? OR recipient=?',uid,uid)
    run(`UPDATE arena_games SET reason='cancelled' WHERE reason!='cancelled' AND gid IN
      (SELECT id FROM games WHERE (a=? OR b=?) AND (sa IS NULL OR sb IS NULL))`,uid,uid)
  }
  // Called inside the same write transaction as closing the original report.
  function issue(me,item,p,at){
    staff(me)
    const measure=p.measure??'none'
    check(['none','notice','limit'].includes(measure),'请选择处理方式',400)
    if(measure==='none'){
      check(!p.hours&&!p.category,'仅结案时不能附带限制',400)
      return {}
    }
    check(p.decision==='confirmed'&&categories.includes(p.category),'仅核实违规后可以发出通知，请选择具体类别',400)
    check(active(item.target)?.role==='student','仅可对有效学生账号发出通知',409)
    const rules=policy()
    check(p.revision===rules.revision,'管理设置已更新，请重新核对',409)
    const hours=p.hours??0
    if(measure==='limit'){
      check(rules.enabled,'已关闭新增限时暂停',409)
      check(Number.isSafeInteger(hours)&&hours>0&&hours<=rules.maxHours,'请输入允许范围内的整数小时',400)
    }else check(hours===0,'提醒不会暂停功能',400)
    const id=Number(run('INSERT INTO social_actions(cid,uid,category,hours,created,until) VALUES(?,?,?,?,?,?)',
      item.id,item.target,p.category,hours,at,at+hours*hour).lastInsertRowid)
    if(hours)removeWaits(item.target)
    audit(me.id,'socialAction',id)
    return {action:id}
  }
  function personal(row,at){
    const {reason,detail,appealed,decision,answer,decided,resultSeen,...action}=row
    return {...action,active:!!action.hours&&action.until>at&&decision!=='lift',
      deadline:action.created+windowMs,
      unread:!action.seen||!!decided&&!resultSeen,
      appeal:appealed?{reason,detail,created:appealed,decision,answer,decided,seen:resultSeen}:null}
  }
  function exported(uid){
    const at=now()
    return rows('SELECT '+ownFields+from+'WHERE a.uid=? ORDER BY a.id DESC',uid).map(r=>personal(r,at))
  }
  function mine(me,p){
    const before=p.before==null?Number.MAX_SAFE_INTEGER:num(p.before)
    const at=now()
    const items=rows('SELECT '+ownFields+from+'WHERE a.uid=? AND a.id<? ORDER BY a.id DESC LIMIT 11',me.id,before)
    return {...brief(me.id,at),items:items.slice(0,10).map(r=>personal(r,at)),next:items.length>10?items[9].id:null}
  }
  function single(me,p,ack=false){
    const at=now()
    let item=one('SELECT '+ownFields+from+'WHERE a.uid=? AND a.id=?',me.id,num(p.id))
    check(item,'没有这条通知',404)
    if(ack){
      const stamp=Math.max(at,item.created)
      run('UPDATE social_actions SET seen=? WHERE id=? AND uid=? AND seen IS NULL',stamp,item.id,me.id)
      item.seen??=stamp
      // Never mark a decision read if it arrived after the viewer opened the page.
      if(item.decided&&p.decided===item.decided){
        run('UPDATE social_appeals SET seen=? WHERE aid=? AND seen IS NULL',Math.max(stamp,item.decided),item.id)
        item.resultSeen??=Math.max(stamp,item.decided)
      }
    }
    return {...brief(me.id,at),item:personal(item,at)}
  }
  function appeal(me,p){
    return tx(()=>{
      const {item,at}=single(me,p)
      check(grounds.includes(p.reason),'请选择申诉原因',400)
      check(p.detail==null||typeof p.detail==='string','请检查说明',400)
      const detail=p.detail?.trim()?safe(p.detail,240):''
      check(!me.minor||!detail,'未成年账号请只选择申诉原因',400)
      if(item.appeal){
        check(item.appeal.reason===p.reason&&item.appeal.detail===detail,'该通知已有申诉，请查看最新进度',409)
        return single(me,p)
      }
      check(at>=item.created&&at<item.deadline,'已超过申请复核的时间',409)
      const id=Number(run('INSERT INTO social_appeals(aid,reason,detail,created) VALUES(?,?,?,?)',
        item.id,p.reason,detail,at).lastInsertRowid)
      run('UPDATE social_actions SET seen=coalesce(seen,?) WHERE id=?',at,item.id)
      audit(me.id,'appeal',id)
      return single(me,p)
    })
  }
  function workload(me){
    staff(me)
    const n=one('SELECT count(*) n'+privileged+'WHERE p.decision IS NULL AND '+independent,me.id,me.id,me.id).n
    const other=one('SELECT count(*) n FROM social_appeals WHERE decision IS NULL').n-n
    return {available:n,excluded:other}
  }
  function queue(me,p){
    staff(me)
    const pending=p.status==='open'
    check(pending||p.status==='closed','请选择复核状态',400)
    const before=p.before==null?Number.MAX_SAFE_INTEGER:num(p.before)
    const pages=rows('SELECT p.id,p.created,p.reason,p.decision,p.decided,a.category,a.until,a.hours,a.id aid'+privileged+
      'WHERE '+independent+' AND p.decision IS '+(pending?'':'NOT ')+'NULL AND p.id<? ORDER BY p.id DESC LIMIT 11',
      me.id,me.id,me.id,before)
    return {at:now(),...workload(me),items:pages.slice(0,10),next:pages.length>10?pages[9].id:null}
  }
  function review(me,p){
    staff(me)
    const item=one('SELECT '+projected+privileged+'WHERE p.id=? AND '+independent,num(p.id),me.id,me.id,me.id)
    check(item,'无权复核此申请，或记录不存在',403)
    return {at:now(),item}
  }
  function decide(me,p){
    return tx(()=>{
      const {item,at}=review(me,p)
      check(item.decision==null,'其他人员已复核，请刷新记录',409)
      check(['uphold','lift'].includes(p.decision)&&answers[p.decision].includes(p.answer),'请核对结果和回复',400)
      const note=safe(p.note)
      check(run(`UPDATE social_appeals SET reviewer=?,decision=?,answer=?,note=?,decided=?
        WHERE id=? AND decision IS NULL`,me.id,p.decision,p.answer,note,Math.max(at,item.created),item.id).changes===1,
        '这条申诉已有结果',409)
      audit(me.id,'resolveAppeal',item.id)
      return review(me,p)
    })
  }
  function erase(uid){
    // Keep the pseudonymous ledger. Deleting a reporter must not remove
    // the subject's own appeal or change which reviewer is eligible.
    run(`UPDATE cases SET reason='已移除个人说明' WHERE uid=? OR target=?`,uid,uid)
    run(`UPDATE case_review SET note='已移除个人说明' WHERE note IS NOT NULL AND
      cid IN (SELECT id FROM cases WHERE uid=? OR target=?)`,uid,uid)
    run(`UPDATE social_appeals SET detail='' WHERE aid IN (SELECT id FROM social_actions WHERE uid=?)`,uid)
    run(`UPDATE social_appeals SET note=CASE WHEN note IS NULL THEN NULL ELSE '已移除个人说明' END
      WHERE aid IN (SELECT a.id FROM social_actions a JOIN cases c ON a.cid=c.id WHERE c.uid=? OR a.uid=?)`,uid,uid)
  }
  return {brief,until,issue,queue,workload,review,decide,settings,safe,policy,mine,appeal,erase,exported,
    see:(me,p)=>tx(()=>single(me,p,true)),detail:(me,p)=>single(me,p)}
}
