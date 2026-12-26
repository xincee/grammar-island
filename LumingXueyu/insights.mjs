// Only aggregate existing operational records. Never scan learning drafts or return user identifiers.
const DAY=86400000, OFFSET=8*3600000
const date=ms=>new Date(ms+OFFSET).toISOString().slice(0,10)
const add=(list,field)=>list.reduce((a,x)=>a+(x[field]||0),0)
export function trendReport({one,rows,check,now},role,span,mode){
  check(['admin','ops','finance','editor'].includes(role),'无权查看运营数据',403)
  check([7,30,90].includes(span),'只支持 7、30 或 90 个完整日',400)
  const stamp=now(), today=Math.floor((stamp+OFFSET)/DAY)*DAY-OFFSET
  const begin=today-2*span*DAY, start=today-span*DAY
  const days=Array.from({length:2*span+1},(_,i)=>({day:date(begin+i*DAY)}))
  const byDay=new Map(days.map(x=>[x.day,x]))
  const fields=[]
  function fill(columns,records){
    for(const name of columns){
      fields.push(name)
      for(const row of days)row[name]=0
    }
    for(const r of records){
      const row=byDay.get(r.day)
      if(row)for(const k of columns)row[k]=Number(r[k]||0)
    }
  }
  const result={span,asOf:stamp,start:date(start),end:date(today-DAY),now:days.at(-1),
    series:days.slice(span,-1),current:{},prior:{},backlog:{}}
  const end=stamp+1
  const ops=role==='admin'||role==='ops'
  const income=role==='admin'||role==='finance'
  const content=ops||role==='editor'
  const inbox=result.backlog
  if(ops){
    fill(['newStudents'],rows(
      "SELECT date(created/1000,'unixepoch','+8 hours') day,count(*) newStudents FROM users "+
      "WHERE role='student' AND created>=? AND created<? GROUP BY 1",begin,end))
    fill(['firstAnswers','firstRight','corrections'],rows(
      "SELECT date(at/1000,'unixepoch','+8 hours') day,sum(attempt=0) firstAnswers,"+
      "sum(attempt=0 AND choice=5) firstRight,sum(attempt>0 AND choice=5) corrections "+
      'FROM work_answers WHERE at>=? AND at<? GROUP BY 1',begin,end))
    fill(['realGames','practiceGames','cancelledGames'],rows(
      "SELECT date(g.started/1000,'unixepoch','+8 hours') day, "+
      "sum(g.b>0 AND g.sa IS NOT NULL AND g.sb IS NOT NULL AND a.reason!='cancelled') realGames, "+
      "sum(g.b=0 AND g.sa IS NOT NULL AND a.reason='virtual') practiceGames, "+
      "sum(a.reason='cancelled') cancelledGames FROM games g JOIN arena_games a ON a.gid=g.id "+
      'WHERE g.started>=? AND g.started<? GROUP BY 1',begin,end))
    fill(['received'],rows(
      "SELECT date(created/1000,'unixepoch','+8 hours') day,count(*) received FROM case_review "+
      'WHERE created>=? AND created<? GROUP BY 1',begin,end))
    fill(['closed'],rows(
      "SELECT date(closed/1000,'unixepoch','+8 hours') day,count(*) closed FROM case_review "+
      'WHERE closed>=? AND closed<? GROUP BY 1',begin,end))
    Object.assign(inbox,one("SELECT count(*) openReports,coalesce(sum(r.created IS NOT NULL AND r.created<=?),0) oldReports "+
      "FROM cases c LEFT JOIN case_review r ON c.id=r.cid WHERE c.status='open'",stamp-DAY))
  }
  if(content){
    fill(['drafts','published','returned'],rows(
      "SELECT date(changed/1000,'unixepoch','+8 hours') day, "+
      "sum(action IN ('lesson','restoreLesson')) drafts,sum(action='publish') published,sum(action='rejectLesson') returned "+
      "FROM lesson_actions WHERE changed>=? AND changed<? GROUP BY 1",begin,end))
    // Only the latest revision of a lesson can be reviewed.
    Object.assign(inbox,one("SELECT count(*) pendingLessons,coalesce(sum(created<=?),0) oldLessons FROM lesson_versions v "+
      "WHERE status='pending' AND v.revision=(SELECT max(revision) FROM lesson_versions WHERE lesson=v.lesson)",stamp-2*DAY))
  }
  if(income){
    // Keep the same channel and ledger sign convention as the finance journal.
    result.channel=mode
    fill(['payments','refunds','paid','refunded','net'],rows(
      "SELECT date(l.at/1000,'unixepoch','+8 hours') day,sum(l.kind='pay') payments,sum(l.kind='refund') refunds, "+
      "sum(CASE WHEN l.kind='pay' THEN l.cents ELSE 0 END) paid,"+
      "sum(CASE WHEN l.kind='refund' THEN -l.cents ELSE 0 END) refunded,sum(l.cents) net "+
      "FROM ledger l JOIN channels c ON c.oid=l.oid WHERE l.at>=? AND l.at<? AND c.mode=? GROUP BY 1",begin,end,mode))
    Object.assign(inbox,one("SELECT coalesce(sum(r.state='pending'),0) pendingRefunds,coalesce(sum(r.state='attention'),0) attentionRefunds,"+
      "coalesce(sum(r.state='processing'),0) processingRefunds FROM refund_requests r JOIN channels c ON r.oid=c.oid WHERE c.mode=?",mode))
  }
  if(role==='admin'){
    fill(['modelCalls','modelOk','modelFailed','modelUnclear'],rows(
      "SELECT day,attempts modelCalls,successful modelOk,failed modelFailed,attempts-successful-failed modelUnclear "+
      "FROM model_daily WHERE day BETWEEN ? AND ?",date(begin),date(stamp)))
    Object.assign(inbox,one("SELECT count(*) expiringSchools FROM latest_contract s JOIN users u ON s.owner=u.id "+
      "WHERE u.role='school' AND u.active=1 AND s.enabled=1 AND s.through BETWEEN ? AND ?",date(stamp),date(stamp+6*DAY)))
  }
  for(const k of fields){
    result.current[k]=add(result.series,k)
    result.prior[k]=add(days.slice(0,span),k)
  }
  return result
}
