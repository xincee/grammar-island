// School staff can see only existing assignments owned by their own school.
// Neither roster summaries nor batch previews need student names or individual results.
export function facultyDesk({one,rows,run,tx,check,num,active,now,group,handoverSummary,audit}){
  const size=12
  const allowed=(who)=>check(who.role==='school'||who.role==='admin')
  function pageNumber(p){
    check(Number.isInteger(p.page)&&p.page>=0&&p.page<1000000,'页码无效',400)
    return p.page
  }
  function directory(who,p){
    allowed(who)
    const page=pageNumber(p)
    check(typeof p.query==='string' && p.query.length<=32 && typeof p.gaps==='boolean','请重新输入搜索条件',400)
    const admin=who.role==='admin', query=p.query.trim().toLowerCase()
    const scope=admin?'':'WHERE owner=?'
    const args=admin?[]:[who.id]
    const base='WITH scope AS (SELECT id,owner,teacher FROM active_groups '+scope+'), '+
      'assignments AS (SELECT teacher,count(*) classes,count(DISTINCT owner) schools FROM scope GROUP BY teacher), '+
      'directory AS (SELECT u.id, CASE WHEN u.role=\'teacher\' THEN u.login ELSE NULL END login, '+
      "CASE WHEN u.role='teacher' AND u.active=1 THEN 1 ELSE 0 END ready, "+
      "coalesce(a.classes,0) classes,coalesce(a.schools,0) schools FROM users u LEFT JOIN assignments a ON a.teacher=u.id "+
      (admin?"WHERE u.role='teacher' OR a.classes>0":"WHERE a.classes>0")+') '
    const filter=' FROM directory WHERE (instr(coalesce(login,\'\'),?)>0 OR cast(id AS TEXT)=?)'+
      (p.gaps?' AND ready=0 AND classes>0':'')
    const totals=one(base+'SELECT count(*) teachers,coalesce(sum(classes),0) classes,'+
      'coalesce(sum(CASE WHEN ready=0 THEN classes ELSE 0 END),0) uncovered FROM directory',...args)
    const count=one(base+'SELECT count(*) n'+filter,...args,query,query).n
    const current=Math.min(page,Math.max(0,Math.ceil(count/size)-1))
    const list=rows(base+'SELECT *'+filter+' ORDER BY (ready=0 AND classes>0) DESC,classes DESC,id LIMIT ? OFFSET ?',
      ...args,query,query,size,current*size)
    return {page:current,size,totals,count,list}
  }
  function detail(who,p){
    allowed(who)
    const previous=num(p.previous),page=pageNumber(p)
    const args=[previous]
    const scope=' FROM active_groups g JOIN users s ON s.id=g.owner WHERE g.teacher=?'+
      (who.role==='admin'?'':' AND g.owner=?')
    if(who.role!=='admin')args.push(who.id)
    const count=one('SELECT count(*) n'+scope,...args).n
    const person=one('SELECT id,login,role,active FROM users WHERE id=?',previous)
    check(count>0 || (who.role==='admin'&&person?.role==='teacher'),'当前没有可查看的任课信息')
    const current=Math.min(page,Math.max(0,Math.ceil(count/size)-1))
    const list=rows('SELECT g.id,g.label,g.owner,s.login school'+scope+' ORDER BY g.owner,g.id LIMIT ? OFFSET ?',
      ...args,size,current*size).map(record=>{
        const {recent,...summary}=handoverSummary(record.id)
        return {...record,...summary}
      })
    return {previous,login:person?.role==='teacher'?person.login:null,ready:person?.role==='teacher'&&!!person.active,
      page:current,size,count,list}
  }
  function apply(who,p,single=false){
    allowed(who)
    return tx(()=>{
      const previous=num(p.previous),target=num(p.target)
      const selections=single?[{gid:p.gid,snapshot:p.snapshot}]:p.classes
      check(Array.isArray(selections)&&selections.length>0&&selections.length<=size&&
        new Set(selections.map(x=>x?.gid)).size===selections.length,'每次请选择 1 至 12 个不同的班级',400)
      // Resolve ownership and recheck every preview before writing any row.
      const batch=selections.map(item=>{
        const g=group(num(item?.gid))
        check(g&&(who.role==='admin'||g.owner===who.id))
        check(g.teacher===previous,'任课教师已发生变化，请刷新班级',409)
        const impact=handoverSummary(g.id)
        check(item.snapshot===impact.snapshot,'班级交接信息已变化，请重新打开班级核对后再提交',409)
        return {g,impact}
      })
      const next=active(target)
      check(next?.role==='teacher'&&next.login===p.login&&target!==previous,'请核对新教师的编号和账号',400)
      const at=now()
      for(const {g,impact} of batch){
        run('UPDATE groupset SET teacher=? WHERE id=?',target,g.id)
        run('INSERT INTO class_handover(gid,previous,successor,actor,changed,students,batches,invitations,collaborations) VALUES(?,?,?,?,?,?,?,?,?)',
          g.id,previous,target,who.id,at,impact.students,impact.batches,impact.invitations,impact.collaborations)
        audit(who.id,'reassign',[g.id,previous,target].join('/'))
      }
      return single?{}:{count:batch.length}
    })
  }
  return {directory,detail,apply}
}
