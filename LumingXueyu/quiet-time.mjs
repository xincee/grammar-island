import Clock from './assets/time-slots.js'

// A blocked interval can only remove access. Consent, the platform model
// config, matching caps and other safety controls keep their own checks.
export function quietDesk({one,rows,run,tx,check,num,hash,now,active,family,audit}){
  const decode=row=>row?JSON.parse(row.rules):[]
  const globalRow=()=>one('SELECT revision,rules,proof FROM quiet_hours WHERE id=0')
  const ownRow=(parent,child)=>one('SELECT revision,rules,proof FROM quiet_hours WHERE parent=? AND child=?',parent,child)
  const globalRevision=()=>globalRow()?.revision||0
  const stamp=x=>hash(JSON.stringify(x))
  const select=(child,skip=0)=>rows('SELECT rules FROM quiet_hours WHERE child=? AND parent<>? ORDER BY parent',child,skip).flatMap(decode)
  const fold=(data)=>Object.fromEntries(Clock.features.map(k=>[k,Clock.intervals(data,k)]))
  const policy=(child)=>[...decode(globalRow()),...select(child)]
  function window(user,kind,at=now(),started){
    if(!user?.minor||user.role!=='student')return null
    const intervals=Clock.intervals(policy(user.id),kind)
    if(!intervals.length)return null
    const data=Clock.state(intervals,at)
    const message=data.quiet?Clock.names[kind]+'现在是休息时间。'+
      (data.change?Clock.when(at,data.change)+' 结束休息。':'每周都暂停使用。')+'可以继续学习课程和做作业。':''
    if(Number.isSafeInteger(started)&&started<at){
      const first=Clock.state(intervals,started)
      if(first.quiet||(first.change!==null&&first.change<=at))data.interrupted=true
    }
    return {...data,at,message}
  }
  // Do not return individual schedules, owner identifiers or override flags
  // in a student's view. The public calendar shows only the merged intervals.
  function current(user){
    check(user.role==='student'&&user.minor)
    return {at:now(),spans:fold(policy(user.id))}
  }
  function inspect(me,p){
    const platform=p.scope==='platform'
    check(platform||p.scope==='family','请选择家庭或平台设置',400)
    let student,consent
    if(platform){
      check(me.role==='admin'&&!me.minor)
      check(p.target===undefined,'平台设置不接受个人账号',400)
    }else{
      check(me.role==='parent'&&!me.minor)
      const a=num(p.target)
      student=active(a)
      check(student?.minor&&student.role==='student'&&family(me.id,a),'当前没有该孩子的管理权限')
      consent=one('SELECT revision FROM consent_version WHERE child=?',a)?.revision
      check(consent&&one('SELECT 1 FROM family_arena WHERE parent=? AND child=?',me.id,a),'请刷新家庭关联',409)
    }
    const common=globalRow()
    const record=platform?common:ownRow(me.id,student.id)
    const others=platform?[]:[...decode(common),...select(student.id,me.id)]
    const version=stamp([me.id,me.role,student?.id,record?.revision||0,common?.revision||0,consent])
    return {platform,student,version,record,others,consent}
  }
  function view(owner,rules=decode(owner.record),at=now()){
    const {version,student,platform,others}=owner
    const spans=fold([...others,...rules])
    return {scope:platform?'platform':'family',...(student?{target:student.id,login:student.login}:{}),
      at,version,rules,spans}
  }
  function stop(child){
    run('DELETE FROM queue WHERE uid=?',child)
    run(`UPDATE arena_games SET reason='cancelled' WHERE reason<>'cancelled' AND gid IN
      (SELECT id FROM games WHERE (a=? OR b=?) AND (sa IS NULL OR sb IS NULL))`,child,child)
  }
  function stopPlatform(){
    run(`DELETE FROM queue WHERE uid IN (SELECT id FROM users WHERE minor=1 AND role='student')`)
    run(`UPDATE arena_games SET reason='cancelled' WHERE reason<>'cancelled' AND gid IN
      (SELECT g.id FROM games g JOIN users u ON u.id=g.a WHERE (g.sa IS NULL OR g.sb IS NULL) AND u.minor=1)`)
  }
  function write(me,p,publish){
    const owner=inspect(me,p)
    const {student,version,platform,record,consent}=owner
    check(Clock.valid(p.rules)&&typeof p.version==='string'&&/^[a-f0-9]{64}$/.test(p.version),
      '请选择星期、适用功能和有效时段，每个页面最多设置 8 个时段',400)
    const rules=Clock.normalize(p.rules)
    const proof=stamp(['quiet-hours',me.id,p.scope,student?.id,p.version,rules])
    if(publish){
      check(typeof p.proof==='string'&&/^[a-f0-9]{64}$/.test(p.proof),'请先预览休息时段',400)
      check(p.proof===proof,'预览与要保存的内容不一致，请重新预览',409)
      if(record?.proof===proof)return {...view(owner),replayed:true}
    }
    check(p.version===version,'家庭关联、授权或时段已变化，请重新打开核对',409)
    const result=view(owner,rules)
    if(!publish)return {...result,proof}
    if(platform){
      run(`INSERT INTO quiet_hours(id,revision,rules,proof) VALUES(0,1,?,?)
        ON CONFLICT(id) DO UPDATE SET rules=excluded.rules,proof=excluded.proof,revision=quiet_hours.revision+1`,JSON.stringify(rules),proof)
    }else{
      run(`INSERT INTO quiet_hours(parent,child,revision,rules,proof) VALUES(?,?,1,?,?)
        ON CONFLICT(parent,child) DO UPDATE SET rules=excluded.rules,proof=excluded.proof,revision=quiet_hours.revision+1`,
        me.id,student.id,JSON.stringify(rules),proof)
      check(run('UPDATE consent_version SET revision=lower(hex(randomblob(16))) WHERE child=? AND revision=?',
        student.id,consent).changes===1,'家庭授权已变化',409)
      run('UPDATE family_arena SET revision=lower(hex(randomblob(16))) WHERE child=?',student.id)
    }
    if(Clock.state(result.spans.arena,now()).quiet){
      if(platform)stopPlatform()
      else stop(student.id)
    }
    audit(me.id,platform?'platformQuietHours':'familyQuietHours',JSON.stringify({child:student?.id,total:rules.length}))
    return {...view(inspect(me,p)),replayed:false}
  }
  function api(me,p){
    check(p.parent===undefined&&p.owner===undefined&&p.child===undefined,'请使用当前身份',400)
    if(p.op==='myQuietHours'){
      check(p.target===undefined&&p.scope===undefined,'只能查看本人合并后的时段',400)
      return current(me)
    }
    if(p.op==='quietSettings')return view(inspect(me,p))
    check(p.op==='quietPreview'||p.op==='saveQuietHours','未知的时段操作',404)
    return tx(()=>write(me,p,p.op==='saveQuietHours'))
  }
  const exported=user=>user.minor&&user.role==='student'?{restCalendar:fold(policy(user.id))}:
    user.role==='parent'?{familyHours:rows('SELECT child,rules FROM quiet_hours WHERE parent=? ORDER BY child',user.id)
      .map(r=>({child:r.child,rules:decode(r)}))}:{}
  return {api,window,current,globalRevision,exported}
}
