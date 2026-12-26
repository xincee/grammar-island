// A quote and its retry key live only as long as the visible confirmation.
// All balances, dates, renewal terms and order data come from the service.
const IslandBilling=(()=>{
  const product={personal:'个人会员',family:'家庭会员'}
  const labels={all:'全部状态',pending:'待支付',paid:'已支付',refunding:'退款处理中',refunded:'已退款',
    closed:'已关闭',cancelled:'已取消',expired:'已超时'}
  const modeName={local:'本地签名模拟',sandbox:'支付宝沙箱',off:'测试支付关闭'}
  const day=86400000
  const amount=n=>'¥'+(n/100).toFixed(2)
  const time=t=>refundDate(t)
  const button=(text,action,style='soft',extra='')=>'<button type="button" data-bill="'+action+'" class="'+style+'" '+extra+'>'+text+'</button>'
  const line=(a,b)=>'<div><dt>'+esc(a)+'</dt><dd>'+esc(String(b))+'</dd></div>'
  const field=(a,name,value,min,max)=>'<label>'+a+'<input required type="number" inputmode="numeric" name="'+name+
    '" min="'+min+'" max="'+max+'" value="'+value+'" step="1"></label>'
  const modeNote=x=>'<div class="bill-notice">'+icon('tune')+'<span>'+modeName[x.mode]+' · 测试环境不实际扣费</span></div>'
  const waiting=x=>x.status==='pending'
  const folded=r=>r&&['pending','processing','attention'].includes(r.state)
  const title=x=>product[x.sku]+' · '+x.days+' 天'
  const badge=x=>'<span class="bill-tag state-'+x.status+'">'+(folded(x.refund)?'退款处理中':labels[x.status])+'</span>'
  const isPaid=x=>x.status==='paid'
  const defaultFilter=()=>({page:0,query:'',filter:'all',sku:'all'})
  const roleOk=()=>account&&sessionCurrent()
  let seq=0,timer
  function abandon(){
    clearInterval(timer)
    timer=null
    seq++
  }
  function owner(){
    const key=storageKey(),ticket=sessionKey,node=dlg.querySelector('.head'),stamp=++seq
    return ()=>stamp===seq&&roleOk()&&ticket===sessionKey&&key===storageKey()&&node===dlg.querySelector('.head')
  }
  function show(title,body,events){
    box(title,'<div class="bill">'+body+'<p class="bill-alert" tabindex="-1" role="alert" hidden></p></div>')
    dlg.classList.add('billing-room')
    const root=dlg.querySelector('.bill')
    const key=storageKey(),ticket=sessionKey
    const active=()=>root.isConnected&&dlg.open&&key===storageKey()&&ticket===sessionKey&&roleOk()
    const warn=message=>{
      if(!active())return
      const note=root.querySelector('.bill-alert')
      note.textContent=message
      note.hidden=false
      note.focus({preventScroll:true})
      note.scrollIntoView({block:'nearest'})
    }
    async function act(job,control){
      if(!job||!active()||root.dataset.busy)return
      root.dataset.busy=job
      root.setAttribute('aria-busy','true')
      root.querySelector('.bill-alert').hidden=true
      try{
        await events(job,control,active,root)
      }catch(e){
        if(!active())return
        const unknown=!e.status&&['confirm','cancel','quick-refund','pay'].includes(job)
        if(unknown&&job==='confirm')control.textContent='重试原请求'
        warn(unknown?'结果暂时无法确认。可重试原请求，或返回订单列表核对。':e.status?e.message:'暂时无法读取订单，请检查连接后重试。')
      }finally{
        delete root.dataset.busy
        root.removeAttribute('aria-busy')
      }
    }
    root.onclick=e=>{
      const c=e.target.closest('[data-bill]')
      if(c&&!c.disabled)act(c.dataset.bill,c)
    }
    root.onsubmit=e=>{
      if(!e.target.dataset.billForm)return
      e.preventDefault()
      act(e.target.dataset.billForm,e.target)
    }
    return root
  }
  function benefits(x){
    const r=x.rights,active=r.personal||r.family||r.schools.length
    const sources=[r.personal?'自购':'',r.family?'家庭共享':'',r.schools.length?'学校授权':''].filter(Boolean)
    const text=active?sources.join(' · '):'免费学习中'
    const detail=Object.entries(x.purchases).filter(([k])=>product[k]).map(([k,t])=>{
      const rest=Math.ceil((t-x.at)/day)
      const tag=rest<=0?'已到期':x.policy.reminder>0&&rest<=x.policy.reminder?'还剩 '+rest+' 天':'有效至'
      return line(product[k],tag+' '+time(t))
    }).join('')+
      (r.familyUntil?line('家长共享至',time(r.familyUntil)):'')+
      (r.sharingUntil?line('家庭共享',r.covered+' 个已绑定账号'):'')+
      x.schoolBenefits.map(s=>line(s.label,s.through?'授权至 '+s.through:'长期授权')).join('')
    return '<div class="bill-pass"><div><small>我的权益</small><h3>'+esc(text)+'</h3><p>'+
      (active?'可使用会员听写训练':'基础课免费，会员可加练听写')+'</p></div>'+artOf('俊毅')+'</div>'+
      (detail?'<dl class="bill-rows">'+detail+'</dl><small>时间为北京时间。各来源分别计算。</small>':'')+
      (r.sharingUntil?btn('查看绑定的孩子','relations()','soft'):'')+
      (r.familyUntil?'<small>解除绑定后，该家长共享的权益随即结束。</small>':'')+
      (active?btn('开启会员听写训练','dictate(null,true)','primary'):'')
  }
  function offers(x){
    if(account.minor)return '<p class="bill-muted">当前账号不提供购买入口。家长可在自己的账号管理家庭会员。</p>'
    if(!x.sales.enabled||x.mode==='off')return '<p class="bill-muted">销售暂停中。已购权益、历史订单和退款不受影响。</p>'
    if(!x.offers.length)return '<p class="bill-muted">暂无可购买套餐。</p>'
    return '<section class="bill-group"><h3>选择会员周期</h3><p>手动续订，不自动扣费。同类会员的剩余时长可累加。</p>'+
      ['personal','family'].map(k=>{
        const items=x.offers.filter(a=>a.sku===k)
        if(!items.length)return ''
        return '<div class="bill-prices"><b>'+product[k]+'</b><small>'+(k==='family'?'家长与绑定的孩子共享':'仅限本人使用')+'</small></div>'+
          '<div class="bill-periods">'+items.map(a=>{
            const n=x.offers.indexOf(a)
            const shown=a.locked||a
            const label=a.existing?'查看原单 · 待支付':a.prior>x.at?'手动续订':'查看套餐'
            return button('<span><b>'+shown.days+' 天</b><small>'+label+'</small></span><strong>'+amount(shown.cents)+'</strong>'+icon('next'),
              'offer-'+n,'bill-offer','aria-label="'+product[k]+' · '+amount(shown.cents)+' · '+shown.days+' 天 · '+label+'"')
          }).join('')+'</div>'
      }).join('')+'</section>'
  }
  function invoice(plan,x,state){
    const key=keygen()
    const expires=Math.max(x.at,plan.prior)+plan.days*day
    const overlap=x.rights.family||x.rights.schools.length||x.purchases[plan.sku==='family'?'personal':'family']>x.at
    const rule=x.refund.required?'购买者提交申请，由其他财务人员或管理员审核。':'本地模拟订单可由购买者直接模拟全额退款。'
    show('核对套餐',modeNote(x)+'<div class="bill-total"><p>'+title(plan)+'</p><strong>'+amount(plan.cents)+'</strong>'+
      '<small>手动续订 · 不自动扣费</small></div>'+
      (overlap?'<p class="bill-callout">你已通过其他途径获得听写权益。两个来源的有效期可能重叠，购买前请核对。</p>':'')+
      '<dl class="bill-rows">'+line('会员内容','会员听写训练')+line('使用范围',plan.sku==='family'?'家长和已绑定的孩子':'仅本人')+
      (plan.prior>x.at?line('同类权益至',time(plan.prior)):'')+
      line('预计有效至',time(expires))+
      line('付款时限',x.mode==='local'?x.policy.minutes+' 分钟':'以渠道页面为准')+'</dl>'+
      '<p>按现在付款估算，北京时间。以实际确认时的权益为准。个人和家庭周期分别计算。</p>'+
      '<p><b>退款方式</b>　'+rule+'</p>'+
      button('确认生成订单','confirm','primary')+button('返回会员与订单','back','link'),async(job,c,active)=>{
        if(job==='back')return home(state)
        if(job!=='confirm')return
        const result=await call('order',{sku:plan.sku,offer:plan.offer,quote:plan.quote,revision:plan.revision,
          refundRevision:x.refund.revision,key})
        if(!active())return
        c.textContent='查看已生成的订单'
        await detail(result.id,false,state,result.reused?'已找到原订单，不会重复下单。':'订单已生成，请核对后再付款。')
      })
  }
  function filters(state,x,staff){
    const select=(name,label,options)=>'<label>'+label+'<select name="'+name+'">'+Object.entries(options).map(([k,v])=>
      '<option value="'+k+'"'+(k===state[name]?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'
    const s=x.stats
    return '<div class="bill-stats">'+[['all','总订单',s.total],['pending','待支付',s.waiting],['refunding','退款中',s.reviewing]].map(([k,label,n])=>
      button('<span>'+label+'</span><b>'+n+'</b>','filter-'+k,'bill-stat','aria-pressed="'+(k===state.filter)+'"')).join('')+
      '</div><form class="bill-search" data-bill-form="search"><div class="bill-pair">'+select('filter','订单状态',labels)+
      select('sku','会员类型',{all:'全部类型',...product})+'</div><div class="bill-searchbar">'+
      '<input type="search" name="query" maxlength="64" autocomplete="off" aria-label="订单号或尾号" placeholder="输入订单号或尾号" value="'+esc(state.query)+'">'+
      '<button class="soft">查找</button></div></form>'+
      '<div class="bill-row"><small role="status">共 '+x.count+' 笔 · 按创建时间从新到旧</small>'+
      button(state.query||state.sku!=='all'||state.filter!=='all'?'清除筛选':'刷新订单','reset','link')+'</div>'
  }
  function record(o,i,staff){
    return '<button class="bill-record" type="button" data-bill="item-'+i+'"><span><b>'+title(o)+'</b>'+badge(o)+
      '<small>'+time(o.created)+' · 尾号 '+esc(o.id.slice(-8))+(staff?' · 账号 #'+o.uid:'')+'</small></span>'+
      '<span><strong>'+amount(o.cents)+'</strong>'+icon('next')+'</span></button>'
  }
  function listing(x,state,staff){
    const pages=Math.ceil(x.count/x.size)
    return '<section class="bill-group"><h3>'+(staff?'查找测试订单':'我的订单')+'</h3>'+filters(state,x,staff)+
      (x.items.length?'<div class="bill-log">'+x.items.map((o,i)=>record(o,i,staff)).join('')+'</div>':
        '<p class="bill-muted">'+(state.query||state.filter!=='all'||state.sku!=='all'?'没有符合条件的订单，换个条件试试。':'暂时没有订单。')+'</p>')+
      (pages>1?'<div class="bill-pages">'+button('上一页','prev','soft',x.page?'':'disabled')+'<small>'+(x.page+1)+' / '+pages+
        '</small>'+button('下一页','next','soft',x.page+1<pages?'':'disabled')+'</div>':'')+'</section>'
  }
  async function home(state=defaultFilter(),staff=false,showList=false){
    const current=owner()
    const x=await call(staff?'paymentBook':'billing',state)
    if(!current())return
    state={...state,page:x.page}
    const back=()=>staff?panel():cloud()
    const body=staff?'<p>仅显示账号编号和订单资料。筛选结果包含本地模拟与沙箱记录，收支请按各环境分别核对。</p>':
      benefits(x)+modeNote(x)+
        (x.stats.waiting?button('查看待支付订单（'+x.stats.waiting+'）','filter-pending'):'')+offers(x)
    show(staff?'订单明细':'会员与订单',body+listing(x,state,staff)+
      button(staff?'返回工作台':'返回云端中心','back','link'),(job,el)=>{
        const [k,n]=job.split('-')
        if(k==='back')return back()
        if(k==='reset')return home(defaultFilter(),staff,true)
        if(k==='search'){
          const q=Object.fromEntries(new FormData(el))
          q.query=q.query.trim()
          if(!/^[a-z0-9-]{0,64}$/i.test(q.query))throw Object.assign(Error('请输入订单号或尾号，只能使用字母、数字与短横线。'),{status:400})
          return home({...q,page:0},staff,true)
        }
        if(k==='filter')return home({...state,filter:n,page:0},staff,true)
        if(k==='next'||k==='prev')return home({...state,page:state.page+(k==='next'?1:-1)},staff,true)
        if(k==='item')return detail(x.items[n].id,staff,state)
        if(k==='offer'&&!staff){
          const item=x.offers[n]
          return item.existing?detail(item.existing,false,state,'请先处理已有的待支付订单。金额和天数以这笔原单为准。'):invoice(item,x,state)
        }
      })
    if(!staff&&(showList||state.page||state.query||state.filter!=='all'||state.sku!=='all'))
      dlg.querySelector('.bill-stats').scrollIntoView({block:'center'})
  }
  function events(x){
    const item=x.item,steps=[{at:item.created,text:'已生成订单'}]
    if(item.closed)steps.push({at:item.closed,text:item.status==='expired'?'超过付款时限，订单已关闭':'购买者已取消订单'})
    for(const l of x.ledger)steps.push({at:l.at,text:(l.kind==='pay'?'付款确认　':'已全额退款　')+amount(Math.abs(l.cents))})
    for(const r of x.requests){
      steps.push({at:r.created,text:'提交退款申请 #'+r.id+' · '+refundReason[r.reason]})
      if(r.decided)steps.push({at:r.decided,text:r.decision==='approved'?'退款审核通过':'未通过 · '+refundResult[r.decision]})
      if(['attention','withdrawn'].includes(r.state))steps.push({at:r.updated,text:refundStage[r.state]})
    }
    return '<section class="bill-group"><h3>订单进度</h3><ol class="bill-events">'+steps.sort((a,b)=>b.at-a.at).map(e=>
      '<li><b>'+esc(e.text)+'</b><small>'+time(e.at)+'</small></li>').join('')+'</ol>'+
      (x.requests.length===20?'<small>仅列最近 20 次退款申请。</small>':'')+'</section>'
  }
  function actions(x,staff){
    const o=x.item
    if(['expired','cancelled'].includes(o.status))return '<p class="bill-muted">这笔订单未付款，没有扣费或开通权益。</p>'
    if(staff){
      if(o.review)return button('查看相关退款申请','requests')
      return o.mode===x.mode&&o.mode==='local'&&isPaid(o)?button('模拟退款','quick-refund'):''
    }
    const cancel=waiting(o)&&o.mode==='local'?button('取消订单','cancel','link'):''
    if(o.mode!==x.mode)return '<p>当前环境不能处理此订单的收付款。</p>'+cancel
    if(waiting(o)){
      const paused=x.sales.enabled?'':'<p class="bill-muted">销售已暂停，暂时无法发起付款。</p>'
      if(x.mode==='sandbox')return paused+(x.sales.enabled?button('显示沙箱二维码','checkout','primary'):'')+
        button('查询付款结果','query')+'<small>已扫码的订单请查询原单。收到渠道确认前不会按本地时间关单。</small>'
      return paused+(x.sales.enabled?button('模拟支付','pay','primary'):'')+cancel
    }
    if(!o.review&&isPaid(o))return button('模拟退款','quick-refund')
    return refundActions(o,x.mode)
  }
  function countdown(root,x){
    const o=x.item
    if(!o.due||!waiting(o))return
    const started=performance.now()
    const node=root.querySelector('.bill-clock')
    const tick=()=>{
      if(!node?.isConnected||!dlg.open){clearInterval(timer);return}
      const seconds=Math.max(0,Math.ceil((o.due-x.at-performance.now()+started)/1000))
      node.textContent=seconds?'还可支付 '+Math.floor(seconds/60)+' 分 '+String(seconds%60).padStart(2,'0')+' 秒':'已到付款时限，请刷新订单'
      if(!seconds){
        clearInterval(timer)
        for(const c of root.querySelectorAll('[data-bill=pay],[data-bill=cancel]'))c.disabled=true
      }
    }
    timer=setInterval(tick,1000)
    tick()
  }
  async function detail(id,staff=false,state=defaultFilter(),notice=''){
    const current=owner()
    const x=await call('orderDetail',{oid:id,staff})
    if(!current())return
    const o=x.item
    const terms=o.review?'申请后由其他财务人员或管理员审核':'可直接模拟全额退款'
    const end=isPaid(o)?line(x.at<o.until?'权益有效至':'此单权益已到期',time(o.until)):''
    const root=show('订单详情',(notice?'<p class="bill-callout" role="status">'+esc(notice)+'</p>':'')+
      '<div class="bill-total"><div class="bill-row"><b>'+title(o)+'</b>'+badge(o)+'</div><strong>'+amount(o.cents)+'</strong>'+
      '<small>'+modeName[o.mode]+' · 测试订单</small>'+
      (o.due&&waiting(o)?'<b class="bill-clock" role="timer"></b>':'')+'</div>'+
      '<dl class="bill-rows">'+(staff?line('购买账号','#'+o.uid):'')+line('下单时间',time(o.created))+
      (o.due&&waiting(o)?line('付款截止',time(o.due)):'')+end+
      line('使用范围',o.sku==='family'?'家长和已绑定的孩子':'购买者本人')+line('退款方式',terms)+'</dl>'+
      '<small>以上时间均为北京时间。套餐按下单时的价格和天数执行。</small>'+
      (o.legacy&&waiting(o)?'<p>旧版订单沿用原条件，没有追加付款时限。</p>':'')+
      actions(x,staff)+'<div class="bill-ref"><small>完整订单号</small><code>'+esc(o.id)+'</code></div>'+events(x)+
      button('刷新订单','refresh')+button('返回订单列表','back','link'),async(job,c,active)=>{
        if(job==='back')return home(state,staff,true)
        if(job==='refresh')return detail(id,staff,state)
        if(job==='requests')return refundList('all',0,o.id)
        if(job==='checkout')return checkout(o.id)
        const op=({cancel:'cancelOrder',pay:'pay',query:'pay','quick-refund':'refund'})[job]
        if(!op)return
        const message={cancel:'取消这笔待支付订单？不会扣款，取消后不能继续支付。',
          pay:'确认模拟支付 '+amount(o.cents)+' 购买'+title(o)+'？不会实际扣款。',
          'quick-refund':'确认模拟全额退款 '+amount(o.cents)+'？将收回本单剩余时长，后续同类订单的到期日也会相应前移。'}[job]
        if(message&&!confirm(message))return
        try{
          const update=await call(op,{oid:id})
          if(active())return detail(id,staff,state,'订单状态已更新 · '+labels[update.status])
        }catch(e){
          if(active()&&e.status===409)return detail(id,staff,state,e.message)
          throw e
        }
      })
    countdown(root,x)
  }
  function periodEditor(data,which,original){
    const value=original||{days:'',cents:0,enabled:false,revision:0}
    const active=value.enabled
    const target=product[which]
    const rec=original?value.days+' 天':'新周期'
    show(target+' · '+rec,
      '<p>新周期与基础套餐共享同一类权益。保存后可随时调整价格或下架，天数固定。已有订单不变。</p>'+
      '<form class="bill-form" data-bill-form="period">'+(original?'<b>'+value.days+' 天</b>':field('有效天数','days','',1,366))+
        '<label>售价（元）<input required name="price" inputmode="decimal" type="text" maxlength="8" placeholder="例如 49.90" value="'+
        (value.cents?(value.cents/100).toFixed(2):'')+'"></label>'+
        '<label class="bill-check"><input name="enabled" type="checkbox" '+(active?'checked':'')+'>允许购买和手动续订</label>'+
        '<button class="primary">保存周期</button></form>'+button('返回周期设置','back','link'),async(job,form,still)=>{
          if(job==='back')return settings()
          const raw=new FormData(form)
          const price=raw.get('price').trim()
          const total=/^(\d{1,5})(?:\.(\d{1,2}))?$/.exec(price)
          const cents=total?Number(total[1])*100+Number((total[2]||'').padEnd(2,'0')):0
          if(cents<1||cents>1000000)throw Object.assign(Error('售价为 0.01 至 10000 元，最多保留两位小数。'),{status:400})
          const days=original?value.days:Number(raw.get('days'))
          const enabled=raw.has('enabled')
          if(!confirm('保存'+target+' '+days+' 天，售价 '+amount(cents)+'，'+(enabled?'上架':'下架')+'？'))return
          await call('configurePeriod',{sku:which,cents,days,enabled,revision:value.revision})
          if(still())return settings('已保存'+target+' '+days+' 天的设置。')
        })
  }
  async function settings(message=''){
    const current=owner()
    const data=await call('salesSettings')
    if(!current())return
    const p=data.policy
    const body=['personal','family'].map(k=>{
      const base=data.base[k],items=Object.values(data.periods[k]).sort((a,b)=>a.days-b.days)
      return '<section class="bill-group"><div class="bill-row"><h3>'+product[k]+'</h3>'+button('新增周期','new-'+k)+'</div>'+
        '<small>基础套餐　'+base.days+' 天 · '+amount(base.cents)+' · '+(base.enabled?'上架':'下架')+'</small>'+
        items.map(o=>button('<span><b>'+o.days+' 天 · '+amount(o.cents)+'</b><small>'+(o.enabled?'上架':'下架')+' · 第 '+o.revision+' 版</small></span>'+icon('next'),
          'edit-'+k+'-'+o.days,'bill-record')).join('')+'</section>'
    }).join('')
    show('周期与订单设置',(message?'<p role="status" class="bill-callout">'+esc(message)+'</p>':'')+
      modeNote(data)+body+
      '<section class="bill-group"><h3>待付款与到期提醒</h3><p>付款时限只影响新的本地模拟订单。会员即将到期时，在会员页显示剩余天数。填 0 关闭提醒。</p>'+
      '<form class="bill-form" data-bill-form="policy">'+field('本地付款时限（5 至 1440 分钟）','minutes',p.minutes,5,1440)+
        field('会员到期前提醒（0 至 30 天）','reminder',p.reminder,0,30)+
        '<button class="primary">保存订单设置</button></form></section>'+button('返回会员套餐','back','link'),
      async(job,c,still)=>{
        const [action,k,d]=job.split('-')
        if(action==='back')return planPanel()
        if(action==='new'||action==='edit')return periodEditor(data,k,d?data.periods[k][d]:undefined)
        if(action==='policy'){
          const raw=new FormData(c)
          const minutes=Number(raw.get('minutes')),reminder=Number(raw.get('reminder'))
          if(!confirm('新本地订单在 '+minutes+' 分钟后关闭未付款项。'+(reminder?'会员到期前 '+reminder+' 天显示提醒。':'关闭到期提醒。')+'确认保存？'))return
          await call('checkoutPolicy',{minutes,reminder,revision:p.revision})
          if(still())return settings('已更新付款时限和会员到期提醒。')
        }
      })
  }
  return {home,staff:()=>home(defaultFilter(),true),settings,abandon}
})()
