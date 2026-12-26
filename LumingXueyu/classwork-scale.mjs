import ClassView from './assets/class-view.js'
import assert from 'node:assert/strict'
// Synthetic setup runs only inside assignment-test's freshly created SQLite DB.
// Publication and feedback use the normal HTTP endpoints and permissions.
export async function scaleClass({db,office,teacher,admin,call,root,password}){
  const gid=(await call(office,'createClass',{label:'群岛大班',target:teacher.user.id})).id
  const insert=db.prepare("INSERT INTO users(login,pass,role,minor,active,created) VALUES(?,'','student',1,1,?)")
  const member=db.prepare("INSERT INTO links(kind,owner,child) VALUES('class',?,?)")
  const save=db.prepare("INSERT INTO state VALUES(?,1,?)")
  const now=Date.now()
  db.exec('BEGIN IMMEDIATE')
  const ids=[]
  try{
    for(let i=0;i<500;i++){
      const child=Number(insert.run('synthetic_pupil_'+String(i+1).padStart(3,'0'),now).lastInsertRowid)
      ids.push(child)
      member.run(gid,child)
      save.run(child,JSON.stringify({name:'学员',age:i%3,coins:60,days:{},home:[],marks:{},plan:[],done:{},errors:{},custom:[],count:3,wins:0,mode:'顺序推荐'}))
    }
    db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  const timed=async (label,fn)=>{
    const t=performance.now(),v=await fn()
    console.log('Local sample',label,Math.round(performance.now()-t),'ms',Buffer.byteLength(JSON.stringify(v)),'bytes')
    return v
  }
  const roster=await call(office,'class',{gid})
  const revisions=Object.fromEntries(roster.students.map(s=>[s.id,s.revision]))
  const seats={gid,ids,grant:true,through:'2099-12-31',planRevision:roster.contract.revision,revisions}
  const configure=capacity=>call(admin,'configureSchool',{target:office.user.id,capacity,enabled:true,through:'2099-12-31',revision:seats.planRevision})
  await call(office,'license',seats,409)
  seats.planRevision=(await configure(499)).revision
  await call(office,'license',seats,409)
  assert.equal((await call(office,'schoolPlan')).plan.used,0)
  seats.planRevision=(await configure(500)).revision
  const granted=await timed('grant',()=>call(office,'license',seats))
  assert.equal(granted.changed,500)
  await call(office,'license',seats,409)
  const input={gid,label:'听说综合复习',topics:[0,1,2,3,4,5,6,7,8,9],perTopic:2,targets:ids,fresh:true}
  const plan=await timed('preview',()=>call(teacher,'assignmentPreview',input))
  assert.deepEqual([plan.students,plan.deliveries,plan.count],[500,10000,20])
  const {batch}=await timed('publish',()=>call(teacher,'publishAssignment',{...input,proof:plan.proof}))
  const mark=db.prepare('INSERT INTO submission VALUES(?,?,1)')
  const answer=db.prepare('INSERT INTO work_answers VALUES(?,?,0,5,?)')
  db.exec('BEGIN IMMEDIATE')
  try{
    for(const child of ids){mark.run(batch,child);answer.run(batch,child,now)}
    db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  const page=await timed('teacher roster',()=>call(teacher,'class',{gid}))
  const reduced=await timed('grouped teacher roster',()=>call(teacher,'class',{gid,format:ClassView.format}))
  assert.deepEqual(ClassView.restore(reduced),page)
  assert.ok(JSON.stringify(reduced).length < JSON.stringify(page).length/3)
  const names=await timed('recipient directory',()=>call(teacher,'class',{gid,directory:true}))
  assert.equal(names.students.length,500)
  assert.deepEqual(Object.keys(names.students[0]).sort(),['id','name'])
  assert.ok(JSON.stringify(names).length<JSON.stringify(page).length/20)
  assert.equal(page.students.length,500)
  assert.ok(page.students.every(s=>s.work.length===20&&s.work.filter(w=>w.correct===1).length===1&&s.licensed))
  const detail=await timed('responses',()=>call(teacher,'reviewClasswork',{gid,wid:batch}))
  assert.equal(detail.students.length,500)
  const selection=detail.students.map(({id,revision,attempt})=>({id,revision,attempt}))
  const send=targets=>call(teacher,'sendClassFeedback',{gid,wid:batch,targets,code:'steady'})
  if(process.argv.includes('--browser'))await scaleUI({root,password,teacher,office,batch})
  else assert.equal((await timed('feedback',()=>send(selection))).sent,500)
  assert.equal((await send(selection)).existing,500)
  const {n}=db.prepare('SELECT count(*) n FROM work_feedback WHERE wid=?').get(batch)
  assert.equal(n,500)
  const report=await timed('progress',()=>call(teacher,'classProgress',{gid}))
  assert.deepEqual(report.batches[0].points[0].first,{right:500,total:500})
  assert.ok(report.batches[0].points.every(point=>point.waiting===500))
  console.log('PASS 500 licenses, 10 topics, 10000 individualized deliveries, 500 submissions, feedback redelivery, enrollment boundaries and class totals')
  // Capture 500 initial wrong answers in a separate task in this same class.
  // Keep the real publication, filtering and grading paths for the second round.
  const source=(await call(teacher,'assign',{gid,label:'大班讲评',topics:[10]})).batch
  const misses=db.prepare('INSERT INTO submission VALUES(?,?,0)')
  const selected=db.prepare('INSERT INTO work_answers VALUES(?,?,0,6,?)')
  db.exec('BEGIN IMMEDIATE')
  try{
    for(const child of ids){misses.run(source,child);selected.run(source,child,now)}
    db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  const group={gid,wid:source},request={...group,key:'c0',choice:6,includeFixed:false,due:null}
  const list=await timed('review list',()=>call(teacher,'teachingList',{gid}))
  assert.equal(list.items[0].wrong,500)
  const summary=await timed('review distribution',()=>call(teacher,'teachingDetail',group))
  assert.deepEqual(summary.items[0].options.map(o=>o.n),[0,500,0])
  assert.ok(!JSON.stringify(summary).includes('synthetic_pupil_'))
  const draft=await timed('follow-up preview',()=>call(teacher,'followupPreview',request))
  assert.deepEqual(draft.recipients.map(r=>r.id),ids)
  assert.equal(draft.questions.reduce((a,v)=>a+v.count,0),500)
  const post={...request,proof:draft.proof}
  const result=await timed('follow-up publish',()=>call(teacher,'publishFollowup',post))
  assert.equal(result.recipients,500)
  assert.equal((await call(teacher,'publishFollowup',post)).replayed,true)
  assert.equal(db.prepare("SELECT count(*) n FROM work_question WHERE wid=? AND q<>'c0'").get(result.wid).n,500)
  const snapshot=await timed('follow-up comparison',()=>call(teacher,'teachingDetail',group))
  const f=snapshot.items[0].followups[0]
  assert.deepEqual([f.total,f.answered,f.waiting],[500,0,500])
  assert.equal((await call(teacher,'followupPreview',request)).skipped.assigned,500)
  console.log('PASS 500-student targeted follow-up, private distribution, single publication, no original questions and no false attempts')
}

async function scaleUI({root,password,teacher,office,batch}){
  const {chromium}=await import('./offline-tests/node_modules/playwright/index.mjs')
  const launch=(await import('./chrome-audio.cjs')).default
  const browser=await chromium.launch(launch),errors=[],external=[]
  const button=(p,name)=>p.getByRole('button',{name,exact:true}).first()
  const fit=async p=>assert.ok(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+1&&document.documentElement.scrollWidth===innerWidth))
  const open=async(user)=>{
    const p=await browser.newPage({viewport:{width:320,height:700},reducedMotion:'reduce',locale:'zh-CN'})
    p.setDefaultTimeout(9000)
    p.on('pageerror',err=>errors.push(err.message))
    p.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==root)external.push(r.url())})
    await p.goto(root)
    await p.evaluate(d=>authenticate('login',d),{login:user.user.login,password})
    await p.locator('button.role-hub').first().click()
    await button(p,'群岛大班').click()
    await p.locator('.school-member').first().waitFor()
    assert.equal(await p.locator('.school-member').count(),500)
    assert.equal(await p.locator('.cw-detail').count(),0)
    await fit(p)
    return p
  }
  try{
    const p=await open(teacher)
    await p.locator('#roster-query').fill('pupil_500')
    assert.equal(await p.locator('.school-member:visible').count(),1)
    await p.locator('.school-member:visible summary').click()
    await p.locator('.cw-detail').waitFor()
    assert.equal(await p.locator('.cw-detail .hint').count(),20)
    await p.locator('.school-member:visible summary').click()
    await p.waitForFunction(()=>!document.querySelector('.cw-detail'))
    await button(p,'布置作业').click()
    const draft=p.locator('#cw-draft')
    await draft.locator('[name=label]').fill('小组作业')
    await draft.locator('input[name=topic]').first().check()
    await button(p,'指定学生').click()
    await button(p,'选中搜索结果').click()
    assert.equal(await draft.locator('input[name=child]:checked').count(),500)
    await button(p,'预览作业').click()
    await p.locator('#cw-preview').waitFor()
    assert.equal(await p.locator('#cw-preview .cw-review-list li').count(),500)
    await fit(p)
    await button(p,'刷新班级名单').click()
    await button(p,'作业反馈 · 500 份待反馈').click()
    await p.locator('[data-wid="'+batch+'"]').click()
    const f=p.locator('#cw-writer')
    await f.waitFor()
    assert.equal(await f.locator('.cw-candidates input').count(),20)
    await button(p,'下一组').click()
    await f.getByLabel('选择 synthetic_pupil_021',{exact:true}).check()
    await f.locator('#cw-lookup').fill('pupil_500')
    await button(p,'选中待反馈 1 人').click()
    await f.locator('#cw-lookup').clear()
    await f.locator('#cw-subset').selectOption('chosen')
    assert.equal(await f.locator('.cw-candidates input:checked').count(),2)
    await button(p,'清空选择').click()
    await f.locator('#cw-subset').selectOption('miss')
    assert.equal(await f.locator('.cw-candidates input').count(),0)
    await f.locator('#cw-subset').selectOption('hit')
    await button(p,'选中待反馈 500 人').click()
    assert.ok(await button(p,'发送给 500 人').isEnabled())
    await fit(p)
    await button(p,'发送给 500 人').click()
    await p.locator('#cw-delivered').getByText('500 份新反馈',{exact:true}).waitFor()
    const s=await open(office)
    await button(s,'选择当前列表').click()
    assert.equal(await s.locator('.student:checked').count(),500)
    await s.locator('#roster-query').fill('pupil_005')
    assert.equal(await s.locator('.student:checked').count(),1)
    assert.deepEqual(errors,[]);assert.deepEqual(external,[])
    console.log('PASS 320px 500-student class, collapsed work records, directory selection, per-answer pagination, cross-page filtering, all 500 notes and school seat selection')
  }finally{await browser.close()}
}
