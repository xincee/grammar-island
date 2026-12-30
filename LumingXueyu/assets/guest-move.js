// Only an explicit "open this copy" click can write a visitor profile.
// Previewing a file does not touch any credential, sync record or existing slot.
const GuestShelf=(()=>{
  const ids=store=>['progress',...Object.keys(store).filter(s=>guestSlotPattern.test(s)).sort()]
  const allowed=key=>key==='progress'||guestSlotPattern.test(key)
  const readSafe=(store,key)=>{try{return JSON.parse(store.getItem(key))}catch{return null}}
  function cards(store){
    return ids(store).map(key=>{
      const item=readSafe(store,key)
      if(!item||typeof item.name!=='string')return null
      const meta=readSafe(store,key+'|source')
      return {key,name:item.name,days:Object.keys(item.days||{}).length,done:Object.keys(item.done||{}).length,
        exportedAt:meta?.exportedAt,importedAt:meta?.importedAt}
    }).filter(Boolean).sort((x,y)=>String(y.importedAt||'').localeCompare(String(x.importedAt||'')))
  }
  function activate(store,key){
    if(!allowed(key)||!readSafe(store,key))throw Error('档案已变更，请重新选择。')
    if(key==='progress')store.removeItem('guestSlot')
    else store.setItem('guestSlot',key)
  }
  function install(store,file,key){
    if(!guestSlotPattern.test(key)||Object.keys(store).some(k=>k===key||k.startsWith(key+'|')))throw Error('请重新选择文件。')
    const body=JSON.stringify(file.body)
    const extra=file.practice ? Object.entries(PracticeArchive.parse(file.practice).records)
      .map(([suffix,value])=>[key+'|'+suffix,JSON.stringify(value)]) : []
    // Last write is the active pointer. If storage is full we only discard the
    // freshly staged keys, never the visitor's original data or lesson drafts.
    try{
      store.setItem(key,body)
      store.setItem(key+'|source',JSON.stringify({exportedAt:file.exportedAt,importedAt:new Date().toISOString()}))
      for(const [name,raw] of extra)store.setItem(name,raw)
      if(store.getItem(key)!==body || extra.some(([name,raw])=>store.getItem(name)!==raw))throw Error()
      activate(store,key)
    }catch{
      for(const [name] of extra)store.removeItem(name)
      store.removeItem(key+'|source')
      store.removeItem(key)
      throw Error('副本没有写入。请检查本机可用空间，原档案仍然保留。')
    }
  }
  function remove(store,key,current){
    if(!guestSlotPattern.test(key)||key===current||store.getItem('guestSlot')===key)return false
    for(const name of Object.keys(store))if(name===key||name.startsWith(key+'|'))store.removeItem(name)
    return true
  }
  return {cards,activate,install,remove}
})()
const guestReady=()=>!account&&!authenticating&&sessionCurrent()&&guestSlot===selectedGuest()
const guestDay=value=>new Date(Date.parse(value)+28800000).toISOString().slice(0,16).replace('T',' ')
let guestPicker=null
function guestLibrary(){
  if(!guestReady())return
  guestPicker=null
  const list=GuestShelf.cards(ls)
  list.sort((a,b)=>Number(b.key===guestSlot)-Number(a.key===guestSlot))
  box('迁入或切换游客档案','<div id="visitor-list">'+
    '<div class="visitor-hero">'+artOf('俊毅')+'<div><b>带回旧版进度</b><p>在旧版打开「我的学习档案」，导出本机游客档案，再从这里选择 JSON 文件。</p></div></div>'+
    '<small>只在这台设备上读取。先核对摘要，再另存副本。个人账号请直接登录。游客副本可被这台设备的其他使用者打开。</small>'+
    '<button class="primary" type="button" id="visitor-pick">选择游客档案</button>'+
    '<input hidden type="file" id="visitor-file" aria-label="游客 JSON 文件" accept=".json,application/json">'+
    '<p id="visitor-message" role="status"></p><h3>本机档案</h3>'+
    list.map(({name,key,done,days,importedAt},i)=>
      '<div class="visitor-card'+(key===guestSlot?' current':'')+'">'+
      '<div><b>'+esc(name)+'</b><small>'+(key==='progress'?'原始档案':'迁入副本'+(importedAt&&Number.isFinite(Date.parse(importedAt))?' · '+esc(guestDay(importedAt)):''))+'</small>'+
      '<span>'+days+' 天 · 已学 '+done+' 课</span></div>'+
      (key===guestSlot?'<strong>使用中</strong>':
        '<div><button class="soft" data-open-guest="'+i+'">切换</button>'+
        (key==='progress'?'':'<button class="link" data-drop-guest="'+i+'">移除</button>')+'</div>')+
      '</div>').join('')+
    (u.age==null?btn('返回选择学习模式','choose()','link'):btn('返回我的档案','studyPortfolio()','link'))+'</div>')
  const root=$('#visitor-list'),pick=$('#visitor-pick'),input=$('#visitor-file'),msg=$('#visitor-message')
  const valid=()=>root.isConnected&&guestReady()&&dlg.open
  const message=t=>{if(valid()){msg.textContent=t;pick.disabled=false}}
  const preview=raw=>{
    if(!valid())return
    try{guestPreview(GuestArchive.parse(raw))}
    catch(e){message(e.message||'无法读取这个文件。')}
  }
  root.querySelectorAll('[data-open-guest]').forEach(button=>{
    const x=list[Number(button.dataset.openGuest)]
    button.onclick=()=>{
      if(!valid())return
      try{GuestShelf.activate(ls,x.key);location.reload()}catch{message('未能切换。请重新打开档案列表。')}
    }
  })
  root.querySelectorAll('[data-drop-guest]').forEach(button=>{
    const x=list[Number(button.dataset.dropGuest)],before=ls.getItem(x.key)
    button.onclick=()=>{
      if(!valid()||x.key===guestSlot||x.key==='progress')return
      box('移除这个迁入副本？',info(x.name+' · '+x.days+' 天 · 已学 '+x.done+' 课')+
        info('这份副本及其在本机新增的进度和未完成草稿会一起删除。不会删除原始档案、导出的文件或云端记录。要保留新增进度，请先切换到这个副本重新导出。')+
        '<label class="flex"><input type="checkbox" id="visitor-delete-ack">我已确认不需要这份本机副本</label>'+
        '<button class="bad" id="visitor-delete" disabled>移除这个副本</button>'+btn('取消','guestLibrary()','soft'))
      const ack=$('#visitor-delete-ack'),drop=$('#visitor-delete')
      ack.onchange=()=>{drop.disabled=!ack.checked}
      drop.onclick=()=>{
        if(!guestReady()||!ack.checked||!drop.isConnected)return
        if(ls.getItem(x.key)!==before||!GuestShelf.remove(ls,x.key,guestSlot))notice('档案已变更，请重新确认。')
        guestLibrary()
      }
    }
  })
  pick.onclick=()=>{
    if(!valid()||pick.disabled)return
    if(!window.IslandPortfolio?.openGuest){input.value='';input.click();return}
    msg.textContent='请选择本人导出的游客档案。'
    pick.disabled=true
    const token=keygen()
    guestPicker={token,preview,valid,message}
    try{IslandPortfolio.openGuest(token)}
    catch{guestPicker=null;message('无法打开文件选择器。')}
  }
  input.onchange=async()=>{
    const source=input.files?.[0]
    if(!source||!valid()||pick.disabled)return
    pick.disabled=true
    msg.textContent='正在本机核对…'
    try{
      if(!source.size||source.size>GuestArchive.limit)return message('请选择不超过 8 MiB 的 JSON 文件。')
      preview(new TextDecoder('utf-8',{fatal:true}).decode(await source.arrayBuffer()))
    }catch{message('文件不可读，请重新选择原始 JSON。')}
    finally{input.value=''}
  }
}
function guestPreview(file){
  if(!guestReady())return
  const b=file.body, owner=guestSlot, initial=ls.getItem(owner)
  const sameCopy=key=>ls.getItem(key)===JSON.stringify(b) &&
    (!file.practice || PracticeArchive.equal(PracticeArchive.capture(ls,key),file.practice))
  const sameKey=GuestShelf.cards(ls).find(x=>sameCopy(x.key))?.key
  const stats=[
    [Object.keys(b.done).length,'已学语法点'],[Object.keys(b.days).length,'学习天数'],
    [b.seals?.length||0,'海岛勋章'],[b.custom.length,'自建课程'],
    [b.custom.reduce((n,x)=>n+LessonBank.total(x),0),'自建题目'],
    [Object.values(b.starts||{}).flat().length,'起点小测'],
    [Object.values(b.confidence||{}).filter(x=>x[0]).length,'自评语法点'],
    [Object.values(b.confidence||{}).reduce((n,x)=>n+Confidence.num(x[2]),0),'讲过的例句'],
    [Object.values(b.confidence||{}).reduce((n,x)=>n+Confidence.num(x[3]),0),'独立讲清']
  ]
  if(file.practice)stats.push(...PracticeArchive.summary(file.practice))
  box('先核对，再迁入','<div id="visitor-review"><div class="visitor-hero">'+artOf('俊毅')+
    '<div><small>文件导出时间 · 北京时间</small><p>'+esc(guestDay(file.exportedAt))+'</p><b>'+esc(b.name)+'</b></div></div>'+
    '<div class="archive-metrics">'+stats.map(([n,k])=>'<div><b>'+n+'</b><small>'+k+'</small></div>').join('')+'</div>'+
    info((b.adopt?'已领养俊毅，喂食 '+(b.food||0)+' 次。':'尚未领养俊毅。')+'学习积分 '+b.coins+'。')+
    info('导入不会覆盖「'+u.name+'」。未完成的草稿、设备提醒、云端账号、会员和支付记录不会随文件迁入。')+
    (sameKey?info(sameKey===owner?'当前就是这份档案，无需重复迁入。':'本机已有完全相同的档案，可以直接切换。'):'')+
    (sameKey===owner?'':'<label class="flex"><input type="checkbox" id="visitor-ack">这是我有权使用的游客档案，我已核对内容</label>'+
      '<button class="primary" disabled id="visitor-install">'+(sameKey?'切换到已有档案':'另存副本并打开')+'</button>')+
    '<p id="visitor-error" role="alert"></p>'+btn('返回，不导入','guestLibrary()','link')+'</div>')
  const ack=$('#visitor-ack'),submit=$('#visitor-install')
  if(!ack)return
  ack.onchange=()=>{submit.disabled=!ack.checked}
  submit.onclick=()=>{
    if(!ack.checked||submit.disabled||!submit.isConnected||!guestReady())return
    submit.disabled=true
    try{
      if(initial!==ls.getItem(owner))throw Error('本机档案已变更，请重新核对。')
      if(sameKey){
        if(!sameCopy(sameKey))throw Error('副本已变更，请重新选择。')
        GuestShelf.activate(ls,sameKey)
      }else GuestShelf.install(ls,file,'visitor-'+keygen())
      location.reload()
    }catch(e){$('#visitor-error').textContent=e.message;submit.disabled=false}
  }
}
// Never evaluate file data as JavaScript. The Android bridge only signals a
// request identifier, and sends the chosen UTF-8 bytes as bounded base64 chunks.
window.guestEvent=(token,status,size)=>{
  const pending=guestPicker
  if(!pending||token!==pending.token)return
  guestPicker=null
  try{
    if(!pending.valid())return
    if(status!=='ready')return pending.message(({busy:'请等上次文件操作结束。',cancelled:'已取消，没有修改档案。',invalid:'请选择完整的游客 JSON 文件，大小不超过 8 MiB。'})[status]||'没有读取到文件，请重试。')
    if(!Number.isInteger(size)||size<1||size>GuestArchive.limit)throw Error()
    const bytes=new Uint8Array(size)
    try{
      for(let offset=0;offset<size;){
        const encoded=IslandPortfolio.readGuest(token,offset)
        if(!encoded)throw Error()
        const part=atob(encoded)
        if(!part.length||part.length>49152||offset+part.length>size)throw Error()
        for(let i=0;i<part.length;i++)bytes[offset+i]=part.charCodeAt(i)
        offset+=part.length
      }
      pending.preview(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
    }finally{bytes.fill(0)}
  }catch{pending.message('读取没有完成，请重新选择原始 JSON。')}
  finally{if(status==='ready')window.IslandPortfolio?.finishGuest?.(token)}
}
window.addEventListener('pagehide',()=>{guestPicker=null})
