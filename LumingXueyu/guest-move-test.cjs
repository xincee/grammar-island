// Independently exercise the old export and new import. This checks actual APK assets
// when supplied. Each profile gets a fresh browser context, no Android storage is read.
const {chromium}=require('./offline-tests/node_modules/playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const os=require('node:os'),url=require('node:url'),{execFileSync}=require('node:child_process')
const {fullProfile}=require('./full-profile.cjs')
const profile=require('./assets/profile-rules.js'),archive=require('./assets/guest-archive.js')
const deps={}
for(const [key,name]of Object.entries({IslandMail:'mail',IslandMastery:'mastery',IslandInk:'ink',IslandCove:'cove',IslandStudio:'screenplay',EchoScenes:'echo-scenes',IslandTrail:'trail',ReadProgress:'reader-progress',LensProgress:'lens-progress',BayProgress:'bay-progress',DraftDesk:'draft-desk',spanish:'spanish'}))
  deps[key]=require('./assets/'+name+'.js')
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const rules=profile({...deps,json:JSON.stringify,check,str:(s,n)=>check(typeof s==='string'&&s.trim()&&s.length<=n)})
const parse=s=>archive.parse(s,rules)
const make=body=>({format:'grammar-island.learning.v1',account:null,exportedAt:new Date().toISOString(),profile:{body}})
const big=fullProfile()
big.echo=Object.fromEntries(Object.keys(deps.EchoScenes.scenes).map(id=>[id,2]))
big.trail=Object.fromEntries(Object.keys(big.days).sort().slice(-28).map(d=>[d,63]))
big.reader={k01:[2047,12,2],a01:[8,11,8]}
big.lens={start:255,159:7,100:3}
big.bay={17:{step:3,help:6,cleared:4}}
big.edit={fixed:81,solo:80}
const largeFile=JSON.stringify(make(big),null,2)
assert.deepEqual(parse('\ufeff'+largeFile).body,big)
const base={id:'local',name:'蓝鲸',mode:'顺序推荐',count:3,wins:1,coins:10,plan:[],custom:[],days:{},done:{},errors:{},marks:{},items:[],age:0}
const good=make(base)
for(const bad of [
  {...good,account:{id:3}}, {...good,orders:[]}, {...good,profile:{body:base,owner:1}}, {...good,format:'new'},
  {...good,exportedAt:'2025-02-30T12:00:00.000Z'}, {profile:{body:base}},[],0,null
]) assert.throws(()=>parse(JSON.stringify(bad)))
for(const bad of [
  {id:5},{vip:true},{name:[]},{custom:[null]},{custom:[{id:100,level:'A1',v:Array(9).fill('yes')}]},
  {custom:[{id:1099,level:'B1',v:['课程','Grammar','<script>','OK','___','a','b','c','OK']}]},
  {echo:{0:'yes'}},{echo:{112:3}},{echo:{999:1}},
  {trail:{'2024-12-01':1}},{days:{'2024-12-01':true},trail:{'2024-12-01':64}},
  {days:{'2024-02-31':true}},{plan:['0']},{marks:{1:'ready'}},{lens:{start:-1}},
  {history:{1:{day:'2024-12-01',source:'lesson',topic:0,correct:false,ticket:'x'}}},
  {review:{1:{days:{'2024-04-02':{w:1,raw:'unknown'}}}}},{exams:{'u-j01':{right:'8'}}},
  {exams:{path:'other'}},{days:[]},{attempts:-1},{adopt:false,food:3},{seals:[9]},
  {subjectLab:{done:8}},{placement:{day:'2024-01-01',scores:[2,2,2,2],items:[{}]}},
  {exams:JSON.parse('{"__proto__":{}}')},{exams:JSON.parse('{"constructor":{}}')},
  {custom:[Array(25).fill('x').reduce(a=>[a],'x')]}
])assert.throws(()=>parse(JSON.stringify(make({...base,...bad}))))
assert.throws(()=>parse('{'))
assert.throws(()=>parse(' '.repeat(archive.limit+1)))
console.log('PASS visitor file, three-year profile, '+Buffer.byteLength(largeFile)+' bytes, strict guest envelope and malformed record refusals')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luming-transfer-'))
function pageURL(apk,folder){
  if(!apk)return url.pathToFileURL(path.resolve('assets/index.html')).href
  const out=path.join(dir,folder)
  fs.mkdirSync(out)
  execFileSync('unzip',['-q',path.resolve(apk),'assets/*','-d',out])
  return url.pathToFileURL(path.join(out,'assets/index.html')).href
}
const browserOptions={offline:true,viewport:{width:320,height:710},acceptDownloads:true}
const errors=[]
async function open(browser,source){
  const p=await browser.newPage(browserOptions)
  p.setDefaultTimeout(6000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(source)
  await p.waitForFunction(()=>typeof u!=='undefined'&&!!u)
  return p
}
async function exported(p,include=true){
  await p.evaluate(()=>studyPortfolio())
  await p.getByRole('button',{name:'导出本机游客档案',exact:true}).click()
  if(!include)await p.uncheck('#portfolio-save [name=practice]')
  await p.check('#portfolio-save [name=safe]')
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#portfolio-save button')])
  assert.match(file.suggestedFilename(),/\.json$/)
  const raw=fs.readFileSync(await file.path(),'utf8')
  await file.delete()
  return raw
}
async function select(p,raw){
  await p.setInputFiles('#visitor-file',{name:'访客.json',mimeType:'application/json',buffer:Buffer.isBuffer(raw)?raw:Buffer.from(raw)})
}
async function reloadAfter(p,button){
  await Promise.all([p.waitForEvent('load'),p.click(button)])
  await p.waitForFunction(()=>typeof u!=='undefined'&&!!u&&document.querySelector('.now-in'))
}
async function practiceTransfer(browser) {
  const page=await open(browser,pageURL())
  await page.locator('.mode-choice').last().click()
  const initial=await page.evaluate(async()=>{
    u.mute=true
    await save()
    const day=today()
    const w=WordDesk.state().list[0].key, card={day,stage:1}
    const put=(slot,x)=>ls.setItem('progress|'+slot,JSON.stringify({v:1,...x,raw:'qaPrivateDraft'}))
    put('words-adult-2',{stars:[w],cards:{[w]:card},round:{day,keys:[w],marks:[],mode:'mix',helped:true}})
    put('scenes-adult-2',{stars:['a02-0'],cards:{'a02-0':{...card,mark:'self'}},complete:{'a02-0':day},
      runs:{'a01-1':{day,marks:[],helped:true}}})
    put('goals-adult-2',{id:'travel'})
    put('pocket-adult-2',{stars:['trade1','talk2','food3','unknown','talk2'],query:'qaPrivateQuery'})
    put('missions-adult-2',{complete:{'a06-1':{day,first:2}},cards:{'a06-1-0':{day,stage:0,mark:'retry'}},runs:{a07:{path:1,step:1,order:[1,1],errors:[false,false]}}})
    put('listen-adult-2',{cards:{'a02-1':{...card,mark:'slow'}}})
    put('transfer-spanish-1',{cards:{'e01-0':{...card,mark:'typed'}}})
    put('words-spanish-0',{stars:[w]})
    put('goals-adult-9',{id:'travel'})
    put('audio',{recording:'qaPrivateVoice'})
    ls.setItem('visitor-4-3-2-1|goals-adult-2',JSON.stringify({v:1,id:'business'}))
    return PracticeArchive.capture(ls,'progress')
  })
  const raw=await exported(page)
  const file=parse(raw)
  assert.deepEqual(file.practice,initial)
  assert.equal(Object.keys(initial.records).length,7)
  assert.deepEqual(initial.records['pocket-adult-2'],{v:1,stars:['trade1','talk2','food3']})
  assert.doesNotMatch(raw,/qaPrivate|raw"|recording|warmups|"round"|business|runs"|words-spanish-0|goals-adult-9/)
  const invalid=patch=>{
    const data=JSON.parse(raw)
    patch(data.profile.practice)
    assert.throws(()=>parse(JSON.stringify(data)))
  }
  invalid(x=>x.v=2)
  invalid(x=>x.records['scenes-adult-2'].stars.push('e01-0'))
  invalid(x=>x.records['transfer-spanish-1'].cards['e01-0'].mark='automatic')
  invalid(x=>x.records['listen-adult-2'].cards['a02-1'].stage=-1)
  invalid(x=>x.records['goals-adult-2'].id='friends')
  invalid(x=>x.records['pocket-adult-2'].stars.push('not-a-phrase'))
  invalid(x=>x.records['pocket-adult-2'].query='private')
  invalid(x=>x.records['missions-adult-2'].complete['a06-1'].first=3)
  assert.equal(initial.records['missions-adult-2'].cards['a06-1-0'].mark,'retry')
  invalid(x=>x.records['missions-adult-2'].cards['a06-1-0'].draft='private')
  invalid(x=>x.records['words-adult-2'].draft='private')
  invalid(x=>x.records['visitor-1-2-3-4|claimed']={v:1})
  invalid(x=>x.records=JSON.parse('{"__proto__":{"v":1}}'))
  assert.ok(!parse(await exported(page,false)).practice)
  await page.close()
  const dest=await open(browser,pageURL())
  await dest.locator('.mode-choice').last().click()
  const failures=await dest.evaluate(input=>{
    const failures=[]
    const key='visitor-1-2-3-4'
    for(let failure=0;failure<Object.keys(input.practice.records).length+3;failure++){
      const fake=Object.assign(Object.create({
        getItem(k){return this[k]??null},
        removeItem(k){delete this[k]}
      }),{progress:'original',claimed:'8','progress|units':'private'})
      let left=failure
      Object.defineProperty(fake,'setItem',{value:function(k,v){if(left--===0)throw Error('quota');this[k]=v}})
      const before=JSON.stringify(fake)
      try{GuestShelf.install(fake,input,key);failures.push('unexpected success')}catch{}
      if(before!==JSON.stringify(fake))failures.push('partial write')
    }
    return failures
  },file)
  assert.deepEqual(failures,[])
  const prior=await dest.evaluate(async body=>{
    // Same course profile, different practice collection: this must be offered
    // as a new copy instead of being silently treated as an existing visitor.
    ls.setItem('progress',JSON.stringify(body))
    guestLibrary()
    return ls.progress
  },file.body)
  await select(dest,raw)
  await dest.waitForSelector('#visitor-review')
  assert.match(await dest.innerText('#visitor-review'),/实战收藏/)
  assert.match(await dest.innerText('#visitor-install'),/另存副本/)
  await dest.check('#visitor-ack')
  await reloadAfter(dest,'#visitor-install')
  const actual=await dest.evaluate(()=>({
    archive:PracticeArchive.capture(ls,storageKey()),original:ls.progress,
    target:PracticeGoals.read(PracticeSession.start('goals').raw,studyPath()).id,
    scene:SceneRoom.readState().data,words:WordDesk.state().data
  }))
  assert.deepEqual(actual.archive,initial)
  assert.equal(actual.target,'travel')
  assert.equal(actual.original,prior)
  assert.deepEqual(actual.scene.runs,{})
  assert.equal(actual.words.round,null)
  await dest.evaluate(()=>guestLibrary())
  await select(dest,raw)
  await dest.waitForSelector('#visitor-review')
  assert.match(await dest.innerText('#visitor-review'),/无需重复/)
  await dest.close()
  console.log('PASS optional practice export, independent guest copy and duplicate checks, cross-language restore, 10 failed writes rolled back, unknown keys and private data excluded')
}
async function scenario(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const source=pageURL(process.argv[2],'original'),target=pageURL(process.argv[3],'current')
  const from=await open(browser,source)
  const expected=await from.evaluate(async()=>{
    switchAge(1,'middle')
    const date=today()
    Object.assign(u,{name:'海风学员',adopt:true,food:5,coins:247,items:[1],dress:1,home:[0],plan:[0,100],date,
      done:{0:date},marks:{0:1},errors:{1:date},days:{[date]:true},seals:[0],mute:true,
      custom:[{id:1623000000000,level:'A1',v:['我的例句','Singing','第三人称单数','She sings.','She ___.','sings','sing','singing','她唱歌。']}],
      placement:{day:date,scores:[1,1,2,0],items:[[0,1,'c0']]},
      exams:{path:'middle','u-j01':{day:date,right:7,miss:[[100,'x20']]},'u-j01-talk':date}})
    IslandMastery.answer(u,0,'c0',true,date)
    if(typeof EchoScenes!=='undefined')u.echo={100:1,0:2,534:1}
    if(typeof IslandTrail!=='undefined')u.trail={[date]:14}
    if(typeof ReadProgress!=='undefined')u.reader={k01:[3,1,2]}
    if(typeof LensText!=='undefined')u.lens={start:128,100:1}
    if(typeof DraftDesk!=='undefined')u.edit={fixed:8,solo:8}
    if(typeof BayProgress!=='undefined')u.bay={2:{step:3,help:4,cleared:4}}
    await save()
    localStorage.setItem('progress|units',JSON.stringify({k01:{talk:['qaPrivateDraft']}}))
    return JSON.parse(JSON.stringify(u))
  })
  const raw=await exported(from)
  assert.ok(!raw.includes('qaPrivateDraft'))
  assert.deepEqual(parse(raw).body,expected)
  await from.close()
  const p=await open(browser,target)
  await p.click('.start-import')
  await p.getByRole('button',{name:'返回选择学习模式',exact:true}).click()
  await p.locator('.mode-choice').first().click()
  const original=await p.evaluate(async()=>{
    u.name='原有学生';u.coins=139
    await save()
    localStorage['progress|units']=JSON.stringify({k01:{talk:['stay private']}})
    localStorage.claimed='402'
    return localStorage.progress
  })
  await p.evaluate(()=>profile())
  await p.getByRole('button',{name:'我的学习档案',exact:true}).click()
  await p.click('.guest-import')
  const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&dlg.scrollWidth<=dlg.clientWidth+1)
  assert.ok(await fits())
  for(const [content,reason]of [
    ['{',/有效的 JSON/],[Buffer.from([255,254,255]),/文件不可读/],
    [JSON.stringify({...good,account:{id:7}}),/直接登录/],[Buffer.alloc(archive.limit+1),/8 MiB/],
    [JSON.stringify(make({...base,orders:{}})),/档案格式错误/]
  ]){
    await select(p,content)
    await p.waitForFunction(pattern=>new RegExp(pattern).test(document.querySelector('#visitor-message')?.innerText),reason.source)
    assert.equal(await p.evaluate(()=>localStorage.progress),original)
    assert.equal(await p.evaluate(()=>localStorage.guestSlot),undefined)
  }
  await select(p,raw)
  await p.waitForSelector('#visitor-review')
  assert.ok(await p.isDisabled('#visitor-install'))
  assert.ok(await fits())
  assert.match(await p.innerText('#visitor-review'),/海风学员/)
  await p.getByRole('button',{name:'返回，不导入',exact:true}).click()
  assert.equal(await p.evaluate(()=>localStorage.progress),original)
  await select(p,raw)
  await p.check('#visitor-ack')
  await reloadAfter(p,'#visitor-install')
  const moved=await p.evaluate(()=>({slot:storageKey(),u,original:localStorage.progress,old:localStorage['progress|units'],private:localStorage[unitsKey()],claimed:localStorage[guestClaim],originalClaim:localStorage.claimed}))
  assert.match(moved.slot,/^visitor-/)
  assert.equal(moved.original,original)
  assert.equal(moved.private,undefined)
  assert.ok(moved.old.includes('stay private'))
  assert.equal(moved.claimed,undefined)
  assert.equal(moved.originalClaim,'402')
  assert.deepEqual(moved.u,expected)
  const again=await exported(p)
  assert.deepEqual(parse(again).body,expected)
  await p.evaluate(()=>guestLibrary())
  await select(p,again)
  await p.waitForSelector('#visitor-review')
  assert.match(await p.innerText('#visitor-review'),/无需重复/)
  assert.equal(await p.locator('#visitor-install').count(),0)
  await p.evaluate(async()=>{u.coins=252;keepUnit('j01','write',['only on the copy']);await save();guestLibrary()})
  await reloadAfter(p,'[data-open-guest]')
  assert.deepEqual(await p.evaluate(()=>[storageKey(),u.name,u.coins,read(unitsKey()).k01.talk[0]]),['progress','原有学生',139,'stay private'])
  await p.evaluate(()=>guestLibrary())
  await reloadAfter(p,'[data-open-guest]')
  assert.deepEqual(await p.evaluate(()=>[u.name,u.coins,read(unitsKey()).j01.write[0]]),['海风学员',252,'only on the copy'])
  await p.evaluate(()=>guestLibrary())
  await reloadAfter(p,'[data-open-guest]')
  await p.evaluate(()=>guestLibrary())
  assert.equal(await p.locator('[data-drop-guest]').count(),1)
  await p.click('[data-drop-guest]')
  assert.ok(await p.isDisabled('#visitor-delete'))
  await p.getByText('取消',{exact:true}).click()
  assert.equal(await p.locator('.visitor-card').count(),2)
  await p.click('[data-drop-guest]')
  await p.check('#visitor-delete-ack')
  await p.click('#visitor-delete')
  assert.equal(await p.locator('.visitor-card').count(),1)
  assert.equal(await p.evaluate(key=>Object.keys(localStorage).some(x=>x.startsWith(key)),moved.slot),false)
  assert.equal(await p.evaluate(()=>localStorage.progress),original)
  console.log('PASS guest transfer',process.argv[2]?path.basename(process.argv[2]):'current UI','to',process.argv[3]?path.basename(process.argv[3]):'current UI','independent profiles, draft isolation, original record, duplicate detection, safe copy removal')
  const result=await p.evaluate(({base,stamp})=>{
    const errors=[]
    const fake=()=>Object.assign(Object.create({
      getItem(k){return this[k]??null},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}
    }),{progress:'original',claimed:'8','progress|units':'private'})
    const key='visitor-1-2-3-4'
    for(let fail of [0,1,2]){
      const store=fake(),before=JSON.stringify(store)
      const set=store.setItem
      Object.defineProperty(store,'setItem',{value:function(k,v){if(fail--===0)throw Error('QuotaExceeded');set.call(this,k,v)}})
      try{GuestShelf.install(store,{body:base,exportedAt:stamp},key);errors.push('quota accepted')}catch{}
      if(JSON.stringify(store)!==before)errors.push('partial write')
    }
    const store=fake()
    GuestShelf.install(store,{body:base,exportedAt:stamp},key)
    if(GuestShelf.remove(store,key,key)||GuestShelf.remove(store,'progress',key))errors.push('removed protected profile')
    const previous=localStorage.guestSlot
    localStorage.setItem(key,JSON.stringify(base));localStorage.guestSlot=key
    try{saveDraft(base);errors.push('stale write')}catch{}
    localStorage.removeItem(key)
    if(previous) localStorage.guestSlot=previous
    else localStorage.removeItem('guestSlot')
    return errors
  },{base,stamp:good.exportedAt})
  assert.deepEqual(result,[])
  await p.evaluate(()=>{
    window.mockArchive={requests:[],finished:[],bytes:[],reads:0}
    window.IslandPortfolio={
      openGuest(t){mockArchive.requests.push(t)},
      readGuest(t,i){
        mockArchive.reads++
        if(t!==mockArchive.requests.at(-1))return ''
        return btoa(String.fromCharCode(...mockArchive.bytes.subarray(i,i+32768)))
      },
      finishGuest(t){mockArchive.finished.push(t)}
    }
    guestLibrary()
  })
  await p.click('#visitor-pick')
  await p.evaluate(()=>guestEvent('old','ready',10))
  assert.equal(await p.evaluate(()=>mockArchive.reads),0)
  await p.evaluate(()=>guestEvent(mockArchive.requests.at(-1),'cancelled',0))
  assert.match(await p.innerText('#visitor-message'),/已取消/)
  await p.click('#visitor-pick')
  await p.evaluate(()=>{studyPortfolio();guestEvent(mockArchive.requests.at(-1),'ready',100)})
  assert.equal(await p.evaluate(()=>mockArchive.reads),0)
  assert.equal(await p.locator('#visitor-review').count(),0)
  await p.evaluate(()=>guestLibrary())
  await p.click('#visitor-pick')
  await p.evaluate(raw=>{
    mockArchive.bytes=new TextEncoder().encode(raw)
    guestEvent(mockArchive.requests.at(-1),'ready',mockArchive.bytes.length)
  },largeFile)
  assert.ok(await p.isVisible('#visitor-review'))
  assert.ok(await p.evaluate(()=>mockArchive.reads>1&&mockArchive.finished.at(-1)===mockArchive.requests.at(-1)))
  assert.ok(await fits())
  assert.equal(await p.evaluate(()=>localStorage.progress),original)
  if(!process.argv[2]&&!process.argv[3])await practiceTransfer(browser)
  assert.deepEqual(errors,[])
  console.log('PASS three failed storage writes, stale tab, simulated Android document callback, cancelled and stale actions, multi-chunk preview, no network')
 }finally{await browser.close()}
}
scenario().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(dir,{recursive:true,force:true}))
