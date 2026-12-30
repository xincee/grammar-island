// No login, rights, attachments or free-writing drafts are part of a visitor transfer.
// The file must be the application export envelope, never a raw device storage dump.
const GuestArchive=(()=>{
  const limit=8*1024*1024
  const record=x=>x&&typeof x==='object'&&!Array.isArray(x)
  const only=(x,keys)=>record(x)&&Object.keys(x).every(k=>keys.includes(k))
  const number=n=>Number.isSafeInteger(n)&&n>=0
  const topic=n=>number(n)&&n<Number.MAX_SAFE_INTEGER
  const indexed=m=>record(m)&&Object.keys(m).every(k=>/^(0|[1-9]\d{0,15})$/.test(k)&&topic(+k))
  function date(s){
    if(typeof s!=='string'||!/^(?:19|20|21)\d{2}-\d{2}-\d{2}$/.test(s))return false
    const stamp=Date.parse(s)
    return Number.isFinite(stamp)&&new Date(stamp).toISOString().slice(0,10)===s
  }
  const problem=(msg='请使用这款应用导出的完整游客档案。')=>{throw new Error(msg)}
  const ensure=(ok,msg)=>{if(!ok)problem(msg)}
  const validator=()=>ProfileRules({
    check:ensure,str:(s,n)=>ensure(typeof s==='string'&&s.trim()&&s.length<=n,'游客昵称无效。'),
    json:JSON.stringify, IslandMastery,IslandInk,IslandStudio,IslandMail,IslandCove,EchoScenes,IslandTrail,ReadProgress,LensProgress,BayProgress,DraftDesk,spanish
  })
  // Reject objects that can change property lookup. Bound the depth before
  // serializing the object again or handing it to any of the profile validators.
  function safeTree(root){
    const stack=[[root,0]]
    let total=0
    while(stack.length){
      const [v,depth]=stack.pop()
      ensure(depth<=16,'档案嵌套过深。')
      if(v&&typeof v==='object'){
        const keys=Object.keys(v)
        total+=keys.length
        ensure(total<=160000,'档案记录过多。')
        for(const k of keys){
          ensure(k.length<=100&&!['__proto__','prototype','constructor','password','session','token','ticket','recovery','secret'].includes(k))
          stack.push([v[k],depth+1])
        }
      }else if(typeof v==='string')ensure(v.length<=30000&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))
      else if(typeof v==='number')ensure(Number.isSafeInteger(v))
    }
  }
  const taskKey=k=>typeof k==='string'&&/^(?:[a-z][0-9]{1,2}|q[0-9a-f]{16})$/.test(k)
  const pairs=list=>Array.isArray(list)&&list.length<=20&&list.every(pair=>
    Array.isArray(pair)&&pair.length===2&&topic(pair[0])&&taskKey(pair[1]))
  function placement(x,prior=false){
    return only(x,prior?['day','scores','items']:['day','scores','items','history'])&&date(x.day)&&
      Array.isArray(x.scores)&&x.scores.length===4&&x.scores.every(n=>number(n)&&n<=3)&&
      (x.items===undefined||(Array.isArray(x.items)&&x.items.length<=12&&x.items.every(t=>
        Array.isArray(t)&&topic(t[0])&&((t.length===2&&(taskKey(t[1])||[0,1].includes(t[1])))||
        (t.length===3&&[0,1].includes(t[1])&&taskKey(t[2]))))))&&
      (x.history===undefined||(Array.isArray(x.history)&&x.history.length<=4&&x.history.every(v=>placement(v,true))))
  }
  function validExam(k,v){
    if(k==='path')return ['primary','middle','senior','adult','spanish'].includes(v)
    if(/^from-(?:primary|middle|senior|adult|spanish)$/.test(k))return typeof v==='string'&&/^[kjsae]\d\d$/.test(v)
    if(/^u-[kjsae]\d\d-(?:read|talk|write|pass)$/.test(k))return date(v)
    if(/^(es-)?[AB][12]$/.test(k))return only(v,['right','day'])&&date(v.day)&&number(v.right)&&v.right<=100
    if(!/^u-[kjsae]\d\d$/.test(k))return false
    return only(v,['right','day','miss','back','read','talk','write','quiz','tries','wrong'])&&
      number(v.right)&&v.right<=8&&['day','read','talk','write','quiz'].every(f=>v[f]===undefined||date(v[f]))&&
      (v.miss===undefined||pairs(v.miss))&&(v.tries===undefined||number(v.tries))&&
      (v.back===undefined||(Array.isArray(v.back)&&v.back.length<=20&&v.back.every(topic)))&&
      (v.wrong===undefined||(Array.isArray(v.wrong)&&v.wrong.length<=20&&v.wrong.every(x=>typeof x==='string'&&/^\d{1,16}-[a-z]\d{1,2}$/.test(x))))
  }
  function details(b){
    ensure(b.id===undefined||b.id==='local','这不是本机游客档案。')
    ensure(['顺序推荐','随机推荐','优先复习'].includes(b.mode)&&number(b.count)&&b.count>=1&&b.count<=10,'学习计划无效。')
    ensure(number(b.coins)&&number(b.wins)&&[true,false,undefined].includes(b.mute))
    ensure([b.date,b.es?.date].every(s=>s===undefined||s===''||date(s)),'学习日期无效。')
    ensure([b.done,b.marks,b.errors].every(indexed)&&[...Object.values(b.done),...Object.values(b.errors)].every(date),'课程记录无效。')
    ensure(Object.values(b.marks).every(n=>number(n)&&n<=3)&&record(b.days)&&Object.entries(b.days).every(([d,v])=>date(d)&&v===true),'学习日记录无效。')
    ensure((b.seals??[]).every(n=>number(n)&&n<4)&&new Set(b.seals??[]).size===(b.seals??[]).length,'勋章记录无效。')
    const ids=new Set()
    for(const item of b.custom){
      ensure(only(item,['id','v','level','lang','questions'])&&item.id>=1000&&!ids.has(item.id)&&[undefined,'en','es'].includes(item.lang),'自建课程编号或语言无效。')
      ensure(Array.isArray(item.v)&&item.v.every(s=>s.trim()&&!/[<>]/.test(s))&&item.v[4].includes('___')&&new Set(item.v.slice(5,8)).size===3,'自建课程需要完整的题目、答案和纯文字内容。')
      ids.add(item.id)
    }
    if(b.placement!==undefined)ensure(placement(b.placement),'起点小测记录无效。')
    if(b.exams!==undefined)ensure(record(b.exams)&&Object.entries(b.exams).every(([k,v])=>validExam(k,v)),'单元或专项测验记录无效。')
    if(b.history!==undefined)ensure(record(b.history)&&Object.values(b.history).every(e=>only(e,
      ['day','topic','correct','source','at','m','choice','variant','edition','qid'])&&
      topic(e.topic)&&date(e.day)&&[1,undefined].includes(e.m)),'答题历史无效。')
    if(b.review!==undefined)for(const entry of Object.values(b.review)){
      ensure(only(entry,['days','seen','old','ever','cut','n','due','lastVariant'])&&
        (entry.n===undefined||(number(entry.n)&&entry.n<=3))&&
        (entry.due===undefined||entry.due==='9999-12-31'||date(entry.due))&&
        [true,false,undefined].includes(entry.lastVariant)&&[entry.old,entry.cut].every(s=>s===undefined||date(s))&&
        Object.entries(entry.days||{}).every(([d,v])=>date(d)&&only(v,['r','b','w','t'])&&(v.r||[]).every(taskKey))&&
        Object.values(entry.seen||{}).every(date),'复习记录无效。')
    }
  }
  function parse(raw,validate=validator()){
    ensure(typeof raw==='string'&&raw.length>0&&raw.length<=limit,'请选择不超过 8 MiB 的 JSON 文件。')
    let x
    try{x=JSON.parse(raw.replace(/^\ufeff/,''))}catch{problem('文件没有读完整，或不是有效的 JSON。请重新导出。')}
    ensure(record(x)&&x.format==='grammar-island.learning.v1','文件格式不适用，请选本应用导出的游客 JSON。')
    ensure(x.account===null,'只支持游客档案。已有个人账号请直接登录同步。')
    ensure(only(x,['format','exportedAt','account','profile'])&&only(x.profile,['body','practice'])&&record(x.profile.body))
    ensure(typeof x.exportedAt==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x.exportedAt)&&
      Number.isFinite(Date.parse(x.exportedAt))&&new Date(x.exportedAt).toISOString()===x.exportedAt,'文件导出日期无效。')
    const body=x.profile.body
    safeTree(body)
    try{validate(body);details(body)}
    catch(e){if(e instanceof TypeError||e instanceof RangeError)problem('档案内容不完整，请从原设备重新导出。');throw e}
    const result={body,exportedAt:x.exportedAt}
    if(Object.hasOwn(x.profile,'practice')){
      safeTree(x.profile.practice)
      const lib=typeof PracticeArchive==='undefined'?require('./practice-archive.js'):PracticeArchive
      result.practice=lib.parse(x.profile.practice)
    }
    return result
  }
  return {parse,limit}
})()
if(typeof module!=='undefined')module.exports=GuestArchive
