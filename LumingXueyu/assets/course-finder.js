// Search public lesson content for the current route. The term, scroll
// position and focus target live only in the callback for this navigation.
const CourseFinder = (() => {
  const groups={all:'全部',lesson:'课程',read:'阅读',talk:'对话',phrase:'用语'}
  const kinds={voice:['talk','听完转告','voice'],unit:['lesson','单元','book'],field:['read','生活阅读','paper'],text:['read','单元短文','book'],
    mission:['talk','临场应对','fork'],scene:['talk','角色实战','chat'],pocket:['phrase','随身用语','plane']}
  const suggestions={
    primary:['介绍自己','水果','周末'],middle:['买东西','社团','图书馆'],senior:['调查','采访','建议'],
    adult:['车票','点餐','运费'],spanish:['买票','结账','¿Dónde?']
  }
  const tags={
    k02:'失物招领 铅笔',k06:'买水果 水果摊 价格 多少钱',k07:'火车票 车票 改签',j04:'借书 入口',j07:'球场 改时间 改期 预约',
    j10:'打折 购物 价格',j15:'延长报名 截止时间',s04:'采访 照片',s08:'问卷 调查 数据',s09:'建议 预约',
    a01:'参展 登记',a02:'入住 宾馆 换房',a03:'班车 通勤',a04:'机场 问路 换乘 地铁',
    a05:'来电 接电话 邮件',a06:'点餐 咖啡 点单 饭店 套餐 菜单',a07:'改时间 约时间 延期 改期',
    a08:'车票 时刻表 改签 站台 晚点 延误 列车 火车票',a09:'租金 房租 网络',a10:'求职 面试',
    a11:'行李箱 送错 托运',a12:'包邮 邮费 快递费 询价 起订量 采购 数量',a13:'开票 邮件 发票',
    e04:'问路 位置',e05:'营业时间',e07:'车票 买票 时刻表 改签 列车 火车票',e08:'点餐 菜单 餐厅 素食',
    e09:'电影票 约会',e11:'接站 车站',e12:'送礼 购物',e15:'展览 问路',e18:'包裹 快递 物流',e20:'入口 剧院 进场'
  }
  const sceneTags={
    k01:'交朋友 打招呼',k02:'找东西 失物招领',k06:'买水果 购物',j03:'兴趣 爱好',
    j07:'约时间 邀请',j10:'购物 买鞋 尺码',s01:'采访 调研',s05:'展览 布展',
    a02:'订房 酒店 宾馆 入住',a04:'问路 指路 路线',a06:'点餐 点菜 点单 餐馆 吃饭 饭店',
    a07:'开会 改时间 改期 会议',a09:'租房 房租 租金',a10:'面试 求职',a11:'报修 维修',
    a12:'价格 涨价 议价 采购 报价',a13:'来电 回电话 转达',e04:'见面 地点 约会',
    e07:'买票 车票 出行',e08:'点菜 餐厅 点餐 点单',e09:'看电影 约会'
  }
  const normalize=text=>String(text).normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
    .replace(/['’‘]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
  const cache=new Map()
  function books(route,units) {
    if (cache.has(route)) return cache.get(route)
    const out=[]
    const add=(kind,id,title,desc,lines=[],extra='')=>{
      const [group,label,symbol]=kinds[kind]
      const key=kind+'-'+id
      const fields=[title,label+' '+extra,desc,...lines].map(normalize)
      out.push({key,kind,id,group,label,symbol,title,desc,fields,lines})
    }
    for (const u of units) {
      const m=FieldBook.byID.get(u.id)
      if (m) add('field',u.id,m.title,badge(m),[...m.rows,m.update,m.reply].map(t=>t.text+' · '+t.zh),tags[u.id])
      const message=VoiceBook.byID.get(u.id)
      if (message) add('voice',u.id,message.title,message.from+' → '+message.to,
        [message.question,message.prompt.text+' · '+message.prompt.zh,message.reply.text+' · '+message.reply.zh],tags[u.id])
      const b=SceneBook.script(u)
      add('scene',u.id,b.title,b.scene,b.turns.map(t=>t.text+' · '+t.zh),sceneTags[u.id])
      add('text',u.id,u.read.title,'第 '+Number(u.id.slice(1))+' 单元 · '+u.title,ReadLines.items(u).map(pair=>pair.join(' · ')))
      add('unit',u.id,u.title,u.can,[],u.brief||'')
    }
    for (const m of MissionBook.list(route))
      add('mission',m.id,m.title,m.goal,MissionBook.lines(m).map(t=>t.text+' · '+t.zh),m.topic+' '+(sceneTags[m.id]||''))
    for (const c of PocketBook.cards) {
      const lang=route==='spanish'?'es':'en'
      add('pocket',c.id,c.title,c.rows[0][lang],c.rows.map(row=>row[lang]+' · '+row.zh),c.tags+' '+c.topic.name)
    }
    cache.set(route,out)
    return out
  }
  const badge=m=>FieldBook.kinds[m.kind]+' · '+m.source
  const contains=(field,term)=>/\p{Script=Han}/u.test(term)?field.includes(term):
    field.split(' ').some(w=>w===term||(term.length>2&&w.startsWith(term)))
  function related(route,units,query) {
    const text=normalize(query).slice(0,96)
    if (!text) return []
    const words=text.split(' ').filter(Boolean)
    const results=[]
    for (const item of books(route,units)) {
      const {fields,lines}=item
      if (!words.every(t=>fields.some(f=>contains(f,t)))) continue
      const i=fields.findIndex(f=>words.every(t=>contains(f,t)))
      const hit=i>=3?lines[i-3]:undefined
      const rank=fields[0]===text?0:i===0?1:i===1?2:i===2?3:i>=3?4:5
      results.push({...item,rank,hit})
    }
    return results.sort((a,b)=>a.rank-b.rank)
  }
  function lessonMatches(query) {
    const words=normalize(query).split(' ').filter(Boolean)
    const matches=new Map()
    if (!words.length||!PracticeSession.available()) return matches
    for (const m of PairBook.list(routeUnits())) {
      for (const line of m.lines) {
        const text=normalize(line.text+' '+line.zh)
        if (!words.every(t=>contains(text,t))) continue
        matches.set(m.lesson,line)
        break
      }
    }
    return matches
  }
  function render(query,lessons,restricted) {
    const root=$('#finder-extra'), search=$('#search')
    if (!root) return false
    const reset=()=>{root.dataset.group='all';root.dataset.limit='5'}
    if (root.term!==query || root.restricted!==restricted) reset()
    root.term=query
    root.restricted=restricted
    const clear=$('.cf-clear')
    clear.hidden=!search.value
    root.hidden=restricted||!PracticeSession.available()
    const narrow=!!query&&!root.hidden
    main.querySelector('.library').classList.toggle('cf-targeted',narrow&&(!lessons||!['all','lesson'].includes(root.dataset.group)))
    main.querySelector('.library').classList.toggle('cf-query',narrow)
    if (root.hidden) {root.innerHTML='';return false}
    const route=studyPath()
    const terms=suggestions[route].map(t=>`<button data-term="${esc(t)}">${esc(t)}</button>`).join('')
    const quick=`<div class="cf-quick"><span>试试</span>${terms}</div>`
    root.onclick=e=>{
      const b=e.target.closest('button')
      if (!b || !root.isConnected || !PracticeSession.available()) return
      const {term,group,more,key}=b.dataset
      if (term!=null) {
        search.value=term
        filterList()
        return search.focus({preventScroll:true})
      }
      if (group) {
        root.dataset.group=group
        root.dataset.limit='5'
        filterList()
        root.querySelector('[data-group="'+group+'"]')?.focus({preventScroll:true})
      }
      if (more) {
        root.dataset.limit=String(Number(root.dataset.limit)+6)
        const n=root.querySelectorAll('[data-key]').length
        filterList()
        root.querySelectorAll('[data-key]')[n]?.focus()
      }
      if (key) {
        const result=books(route,routeUnits()).find(t=>t.key===key)
        if (!result) return
        const {kind,id}=result,back=remember()
        if (kind==='field') return FieldRoom.open(id,back)
        if (kind==='voice') return VoiceRoom.open(id,back)
        if (kind==='scene') return SceneRoom.open(id,back)
        if (kind==='mission') return MissionRoom.open(id,back)
        if (kind==='pocket') return PocketRoom.open(id,back)
        if (kind==='text'||kind==='unit') return unitOpen(id,kind==='text'?'read':'')
      }
    }
    if (!query) {
      root.innerHTML=quick+PairRoom.entry()
      return false
    }
    const matches=related(route,routeUnits(),query)
    const group=root.dataset.group
    const counts={all:lessons+matches.length,lesson:lessons,read:0,talk:0,phrase:0}
    for (const x of matches) counts[x.group]++
    const tabs=Object.entries(groups).filter(([key])=>counts[key]||key==='all').map(([key,name])=>
      `<button data-group="${key}" aria-pressed="${key===group}">${name} ${counts[key]}</button>`).join('')
    const list=matches.filter(row=>group==='all'||row.group===group)
    const limit=Number(root.dataset.limit)
    const rows=list.slice(0,limit).map(row=>`<button class="cf-hit cf-${row.group}" data-key="${row.key}">
      ${icon(row.symbol)}<span><small>${row.label}</small><b>${esc(row.title)}</b>
      <span>${esc(row.hit||row.desc)}</span></span>${icon('next')}</button>`).join('')
    root.innerHTML=counts.all?`${Object.values(counts).filter(Boolean).length>2?'<div class="cf-tabs" role="group" aria-label="按内容筛选">'+tabs+'</div>':''}
      <span class="cf-count" role="status">找到 ${counts[group]} 项${group==='all'&&lessons&&list.length?' · 含 '+lessons+' 堂语法课':''}</span>
      <div class="cf-list">${rows}</div>
      ${list.length>limit?'<button class="cf-more" data-more="true">显示更多 · 还有 '+(list.length-limit)+' 项'+icon('down')+'</button>':''}`:
      `<div class="cf-none" role="status"><b>这条路线里没找到相关内容</b><span>试试简短的主题或例句里的词。</span>${quick}</div>`
    return group!=='all'&&group!=='lesson'||!lessons
  }
  function remember() {
    if (!$('#search') || page!==1 || !$('#finder-extra')) return
    const root=$('#finder-extra'),scope=libraryScope(),ticket=sessionKey,age=u.age
    const query=$('#search').value,grade=$('#grade').value,order=$('#order').selectedIndex
    const rank=$('#rating').dataset.rank,group=root.dataset.group,limit=root.dataset.limit,y=scrollY
    const buttons=Array.from(main.querySelectorAll('button'))
    const focus=buttons.indexOf(document.activeElement)
    const id=document.activeElement?.dataset.key
    const action=document.activeElement?.getAttribute('onclick')
    return ()=>{
      if (scope!==libraryScope() || age!==u.age || ticket!==sessionKey || !sessionCurrent()) return go(0)
      if (!$('#search') || page!==1) go(1)
      if (!$('#finder-extra')) return
      $('#search').value=query
      $('#grade').value=grade
      $('#order').selectedIndex=order
      $('#rating').dataset.rank=rank
      filterList()
      const fresh=$('#finder-extra')
      if (group) fresh.dataset.group=group
      if (limit) fresh.dataset.limit=limit
      if (group&&group!=='all'||Number(limit)>5) filterList()
      const all=Array.from(main.querySelectorAll('button'))
      const node=id?all.find(b=>b.dataset.key===id):action?all.find(b=>b.getAttribute('onclick')===action):all[focus]
      node?.focus({preventScroll:true})
      window.scrollTo(0,y)
    }
  }
  function clear() {
    const input=$('#search')
    input.value=''
    filterList()
    input.focus()
  }
  const topic=id=>[tags[id],sceneTags[id]].filter(Boolean).join(' ')
  return {render,remember,clear,related,normalize,lessonMatches,topic}
})()
