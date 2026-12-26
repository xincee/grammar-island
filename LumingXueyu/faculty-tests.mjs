import assert from 'node:assert/strict'
export async function facultyChecks({call,create,login,admin,teacher,ops,student}){
  const enroll=async(loginName,role)=>{
    const user=await create(loginName)
    await call(admin,'access',{target:user.user.id,active:true,role})
    return login(loginName)
  }
  const office=await enroll('harborschool','school'),other=await enroll('eastschool','school')
  const leaving=await enroll('profharbor','teacher'),next=await enroll('profmap','teacher')
  const previous=leaving.user.id,target=next.user.id,name=next.user.login
  const search={query:'',page:0,gaps:false},person={previous,page:0}
  const move=(list)=>({classes:list.map(x=>({gid:x.id,snapshot:x.snapshot})),target,previous,login:name})
  await call(office,'createClass',{label:'班级',target:previous,login:'notprof'},400)
  const local=[]
  for(let i=0;i<13;i++){
    const row=await call(office,'createClass',{label:'海风课堂 '+(i+1),target:previous,login:leaving.user.login})
    local.push(row.id)
  }
  const outside=(await call(other,'createClass',{label:'独立班级',target:previous})).id
  for(const u of [teacher,ops,student,leaving]){
    await call(u,'faculty',search,403)
    await call(u,'facultyDetail',person,403)
    await call(u,'facultyTransfer',{classes:[]},403)
  }
  const own=await call(office,'faculty',search)
  assert.equal(own.totals.classes,13)
  assert.equal(own.list.length,1)
  assert.equal(own.list[0].schools,1)
  assert.equal((await call(admin,'faculty',{...search,query:'profharbor'})).list[0].schools,2)
  assert.equal((await call(office,'faculty',{...search,query:'profmap'})).count,0)
  await call(office,'facultyDetail',{previous:target,page:0},403)
  await call(office,'faculty',{...search,query:null},400)
  const before=await call(office,'facultyDetail',person)
  assert.equal(before.list.length,12)
  assert.equal((await call(office,'facultyDetail',{...person,page:1})).list.length,1)
  assert(!JSON.stringify(before).includes('独立班级'))
  const outsideClass=(await call(other,'facultyDetail',person)).list[0]
  assert.equal(outsideClass.id,outside)
  await call(office,'facultyTransfer',move([before.list[0],outsideClass]),403)
  await call(office,'facultyTransfer',move([before.list[0],before.list[0]]),400)
  await call(office,'facultyTransfer',move([]),400)
  await call(admin,'facultyTransfer',move([...before.list,outsideClass]),400)
  await call(office,'facultyTransfer',{...move(before.list),login:'wrong'},400)
  const work={gid:local[1],topics:[0],label:'移交前'}
  await call(leaving,'assign',work,409)
  const pupil=await create('faculty_pupil')
  const {code}=await call(pupil,'code',{kind:'class'})
  await call(leaving,'bind',{gid:local[1],code})
  const invitation=(await call(pupil,'relations')).requests.find(r=>r.gid===local[1])
  await call(pupil,'resolveLink',{target:invitation.id,approve:true})
  const refreshed=await call(office,'facultyDetail',person)
  await call(leaving,'assign',work)
  await call(office,'facultyTransfer',move(refreshed.list.slice(0,2)),409)
  await call(office,'facultyTransfer',move(before.list.slice(0,2)),409)
  assert.equal((await call(office,'facultyDetail',person)).count,13)
  assert.equal((await call(leaving,'class',{gid:local[0]})).students.length,0)
  await call(admin,'access',{target:previous,active:false,role:'teacher'})
  assert.equal((await call(office,'faculty',{...search,gaps:true})).totals.uncovered,13)
  const selected=move((await call(office,'facultyDetail',person)).list.slice(0,2))
  assert.equal((await call(office,'facultyTransfer',selected)).count,2)
  await call(office,'facultyTransfer',selected,409)
  assert.equal((await call(office,'faculty',{...search,gaps:true})).totals.uncovered,11)
  assert.equal((await call(other,'faculty',{...search,gaps:true})).totals.uncovered,1)
  await call(next,'class',{gid:outside},403)
  assert.equal((await call(next,'relations')).groups.length,2)
  const audit=(await call(office,'class',{gid:local[1]})).handover.recent[0]
  assert.deepEqual([audit.previous,audit.successor,audit.batches],[previous,target,1])
  await call(admin,'access',{target:previous,active:true,role:'teacher'})
  await call(await login(leaving.user.login),'class',{gid:local[1]},403)
  console.log('PASS scoped faculty coverage, pagination, inactive instructors, atomic transfer, classroom audit, stale requests and prior access')
  return {office:office.user.login,previous,target,name}
}
