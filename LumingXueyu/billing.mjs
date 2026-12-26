// Only the owner's existing account can initiate a purchase. Order terms come
// from the service; a repeated attempt refers to the first order forever.
export const startsPayment=(mode,op)=>op==='checkout'||(op==='pay'&&mode==='local')
const states=['all','pending','paid','refunding','refunded','closed','cancelled','expired']
const skus=['personal','family']
const day=86400000
const openRefund="('pending','processing','attention')"
const join=` FROM orders o JOIN order_terms t ON t.oid=o.id JOIN channels c ON c.oid=o.id
  JOIN refund_terms f ON f.oid=o.id JOIN order_checkout q ON q.oid=o.id
  LEFT JOIN refund_requests r ON r.id=(SELECT max(id) FROM refund_requests WHERE oid=o.id)`
const fields=`o.id,o.sku,o.status,o.cents,o.created,o.until,t.days,t.revision,c.mode,
    f.required review,q.offer,q.due,q.closed,q.policy,r.id rid,r.reason,r.state,r.created requested,
    r.updated,r.decision,r.decided`
function shape(row){
  const {rid,reason,state,requested,updated,decision,decided,...record}=row
  record.legacy=record.policy===-1
  record.refund=rid?{id:rid,reason,state,created:requested,updated,decision,decided}:null
  return record
}
export function billingDesk({one,rows,run,tx,now,cfg,config,hash,uid,check,audit,str,gateway,refunds,
  readOrder,rights,schoolBenefits,salesPolicy,membershipPlans,requireSales}){
  const policy=()=>cfg('checkoutPolicy',{minutes:30,reminder:7,revision:0})
  const durations=()=>cfg('membershipDurations',{personal:{},family:{}})
  const finance=user=>check(user.role==='admin'||user.role==='finance')
  const admin=user=>check(user.role==='admin')
  const sku=x=>check(skus.includes(x),'请选择个人或家庭会员',400)
  const duration=x=>check(Number.isInteger(x)&&x>0&&x<=366,'有效期须在 1 到 366 天之间',400)
  function terms(p){
    sku(p.sku)
    duration(p.days)
    check(Number.isInteger(p.cents)&&p.cents>0&&p.cents<=1000000&&typeof p.enabled==='boolean','金额或上架状态不正确',400)
  }
  function baseAllowed(p){
    terms(p)
    check(!p.enabled||!durations()[p.sku][p.days]?.enabled,'同一会员类型已有相同天数的套餐在售',409)
  }
  function configurePeriod(user,p){
    admin(user)
    terms(p)
    return tx(()=>{
      const extra=durations()
      const current=extra[p.sku][p.days]
      check(p.revision===(current?.revision||0),'这个周期的价格已更新，请刷新',409)
      const std=membershipPlans()[p.sku]
      check(!(std.enabled&&p.enabled&&std.days===p.days),'请先调整相同天数的基础套餐',409)
      const value={cents:p.cents,days:p.days,enabled:p.enabled,revision:p.revision+1}
      extra[p.sku][p.days]=value
      config('membershipDurations',extra)
      audit(user.id,'configurePeriod',JSON.stringify({sku:p.sku,previous:current||null,value}))
      return value
    })
  }
  function configurePolicy(user,p){
    admin(user)
    check(Number.isInteger(p.minutes)&&p.minutes>=5&&p.minutes<=1440&&
      Number.isInteger(p.reminder)&&p.reminder>=0&&p.reminder<=30,'请检查付款时限和提醒天数',400)
    return tx(()=>{
      const current=policy()
      check(p.revision===current.revision,'订单设置已更新，请重新打开',409)
      const value={minutes:p.minutes,reminder:p.reminder,revision:current.revision+1}
      config('checkoutPolicy',value)
      audit(user.id,'checkoutPolicy',JSON.stringify({previous:current,value}))
      return value
    })
  }
  function settings(user){
    admin(user)
    return {base:membershipPlans(),periods:durations(),policy:policy(),mode:gateway.mode,sales:salesPolicy()}
  }
  // No background clock is needed. Check the service's clock on the next
  // operation, including immediately before settling a local signed payment.
  // A provider-backed order is never closed on the basis of a local timeout.
  function end(o,reason,at){
    check(o.mode==='local'&&o.status==='pending'&&!o.reference,'只能关闭尚未付款的本地模拟订单',409)
    check(!one('SELECT 1 FROM ledger WHERE oid=?',o.id),'订单已有流水，请先核对',409)
    check(run("UPDATE orders SET status=? WHERE id=? AND status='pending' AND until=0",reason,o.id).changes===1,
      '订单状态已变化',409)
    check(run('UPDATE order_checkout SET closed=? WHERE oid=? AND closed IS NULL',at,o.id).changes===1,
      '订单已经关闭',409)
    audit(o.uid,reason==='expired'?'orderExpired':'cancelOrder',o.id)
  }
  function sweep(at=now()){
    const overdue=` SELECT o.id,o.uid,o.status,c.mode,c.reference,q.due
      FROM order_checkout q JOIN orders o ON o.id=q.oid JOIN channels c ON c.oid=o.id
      WHERE q.closed IS NULL AND q.due IS NOT NULL AND q.due<=? AND o.status='pending' AND c.mode='local'`
    if(!one(overdue+' LIMIT 1',at))return
    tx(()=>{for(const item of rows(overdue,at))end(item,'expired',item.due)})
  }
  function cancel(user,p){
    const at=now()
    sweep(at)
    return tx(()=>{
      const o=readOrder(str(p.oid))
      check(o&&o.uid===user.id)
      if(['cancelled','expired'].includes(o.status))return {status:o.status,closed:o.closed}
      check(o.mode==='local','请先核实渠道状态，未收到渠道确认不能关单',409)
      const closed=Math.max(at,o.created)
      end(o,'cancelled',closed)
      return {status:'cancelled',closed}
    })
  }
  function context(user,sku){
    const last=one(`SELECT o.id,o.status,o.until FROM orders o WHERE o.uid=? AND o.sku=?
      ORDER BY o.rowid DESC LIMIT 1`,user.id,sku)
    const {until}=one("SELECT max(until) AS until FROM orders WHERE uid=? AND sku=? AND status='paid'",user.id,sku)
    return {last,until:until||0}
  }
  // Optimistic concurrency check for an already displayed purchase page.
  // It is not an authorization token. Access and all terms are checked anew.
  const rules=()=>[policy(),refunds.policy(),salesPolicy(),gateway.mode]
  function quote(user,sku,offer,plan,balance,current=rules()){
    return hash(JSON.stringify([user.id,sku,offer,plan,balance,...current]))
  }
  function available(user){
    if(user.minor||gateway.mode==='off'||!salesPolicy().enabled)return []
    const base=membershipPlans(),extra=durations(),result=[],current=rules()
    const open=rows(`SELECT o.id,o.sku,q.offer,o.cents,t.days FROM orders o
      JOIN order_checkout q ON q.oid=o.id JOIN channels c ON c.oid=o.id JOIN order_terms t ON t.oid=o.id
      WHERE o.uid=? AND c.mode=? AND o.status='pending'
      ORDER BY o.created DESC,o.id DESC`,user.id,gateway.mode)
    for(const sku of skus){
      if(sku==='family'&&user.role!=='parent')continue
      const balance=context(user,sku)
      const group=[base[sku],...Object.values(extra[sku])]
      for(const plan of group.filter(p=>p.enabled).sort((a,b)=>a.days-b.days)){
        const offer=plan===base[sku]?0:plan.days
        const pending=open.find(o=>o.sku===sku&&(o.offer===offer||o.days===plan.days))
        result.push({sku,offer,...plan,quote:quote(user,sku,offer,plan,balance,current),prior:balance.until,
          existing:pending?.id||null,locked:pending?{days:pending.days,cents:pending.cents}:null})
      }
    }
    return result
  }
  function order(user,p){
    const at=now()
    sweep(at)
    return tx(()=>{
      check(!user.minor,'请由成人账号购买')
      sku(p.sku)
      check(p.sku!=='family'||user.role==='parent','家庭会员请使用家长账号购买')
      const key=str(p.key),offer=p.offer??0
      if(offer!==0)duration(offer)
      const prior=one('SELECT oid FROM order_replays WHERE uid=? AND request=?',user.id,key)
      if(prior){
        const found=readOrder(prior.oid)
        check(found&&found.uid===user.id&&found.sku===p.sku&&found.offer===offer,'同一订单请求不能更换套餐',409)
        return result(found.id,true)
      }
      check(gateway.mode!=='off','测试支付未启用')
      requireSales()
      const plan=offer===0?membershipPlans()[p.sku]:durations()[p.sku][offer]
      check(plan?.enabled,'套餐已下架',409)
      check((p.revision??0)===plan.revision,'套餐已经变更，请重新打开会员与订单',409)
      const refund=refunds.policy()
      check((p.refundRevision??0)===refund.revision,'退款方式已更改，请刷新',409)
      const rule=policy()
      const open=one(`SELECT o.id,q.offer,o.cents,t.days,t.revision,f.revision refundRevision,q.policy FROM orders o
        JOIN channels c ON c.oid=o.id JOIN order_terms t ON t.oid=o.id
        JOIN order_checkout q ON q.oid=o.id JOIN refund_terms f ON f.oid=o.id
        WHERE o.uid=? AND o.sku=? AND (q.offer=? OR t.days=?) AND c.mode=? AND o.status='pending'
        ORDER BY o.created DESC,o.id DESC LIMIT 1`,user.id,p.sku,offer,plan.days,gateway.mode)
      // Retrying from a second device returns the original price, deadline and
      // ID. Persist its request key too, so even a later retry cannot buy twice.
      if(open){
        check(open.offer===offer&&open.cents===plan.cents&&open.days===plan.days&&
          open.revision===plan.revision&&open.refundRevision===refund.revision&&open.policy===rule.revision,
          '已有旧条件的待支付订单，请先查看原单',409)
        run('INSERT INTO order_replays VALUES(?,?,?)',user.id,key,open.id)
        return result(open.id,true)
      }
      if(p.offer!==undefined||p.quote!==undefined){
        check(p.quote===quote(user,p.sku,offer,plan,context(user,p.sku)),'订单、权益或销售条件已变化，请刷新后重新核对',409)
      }
      const oid=uid()
      run("INSERT INTO orders VALUES(?,?,?,?,'pending',?,0,?)",oid,user.id,p.sku,plan.cents,at,key)
      run('INSERT INTO order_terms VALUES(?,?,?)',oid,plan.days,plan.revision)
      run('INSERT INTO channels(oid,mode) VALUES(?,?)',oid,gateway.mode)
      refunds.freeze(oid,refund.revision)
      run('INSERT INTO order_checkout(oid,offer,policy,due) VALUES(?,?,?,?)',
        oid,offer,rule.revision,gateway.mode==='local'?at+rule.minutes*60000:null)
      run('INSERT INTO order_replays VALUES(?,?,?)',user.id,key,oid)
      audit(user.id,'createOrder',oid)
      return result(oid,false)
    })
  }
  function result(oid,reused){
    const row=one('SELECT '+fields+join+' WHERE o.id=?',oid)
    return {...shape(row),reused}
  }
  function detail(user,p){
    const staff=p.staff===true
    if(staff)finance(user)
    const at=now()
    sweep(at)
    const row=one('SELECT o.uid,'+fields+join+' WHERE o.id=?',str(p.oid))
    check(row&&(staff||row.uid===user.id))
    if(!staff)delete row.uid
    const ledger=rows('SELECT kind,at,cents FROM ledger WHERE oid=? ORDER BY id',row.id)
    const requests=rows(`SELECT id,created,updated,state,reason,decision,decided
      FROM refund_requests WHERE oid=? ORDER BY id DESC LIMIT 20`,row.id)
    return {at,mode:gateway.mode,sales:salesPolicy(),item:shape(row),ledger,requests}
  }
  function list(user,p,staff){
    if(staff)finance(user)
    const page=p.page??0,filter=p.filter??'all',query=p.query??'',product=p.sku??'all'
    check(Number.isSafeInteger(page)&&page>=0&&page<=1000000&&states.includes(filter)&&
      ['all',...skus].includes(product)&&typeof query==='string'&&/^[a-z0-9-]{0,64}$/i.test(query),
      '请检查订单号、页码和筛选条件',400)
    const at=now()
    sweep(at)
    const where=[],args=[]
    if(!staff){where.push('o.uid=?');args.push(user.id)}
    if(product!=='all'){where.push('o.sku=?');args.push(product)}
    if(query){where.push("o.id LIKE ?");args.push('%'+query)}
    const base=join+' WHERE '+(where.join(' AND ')||'1')
    const stats=one(`SELECT count(*) total,coalesce(sum(o.status='pending'),0) waiting,
      coalesce(sum(o.status='paid'),0) paid,coalesce(sum(r.state IN `+openRefund+`),0) reviewing,
      coalesce(sum(o.status='refunded'),0) returned,
      coalesce(sum(o.status IN ('expired','cancelled')),0) closed`+base,...args)
    let from=base
    if(filter==='closed')from+=" AND o.status IN ('expired','cancelled')"
    else if(filter==='refunding')from+=' AND r.state IN '+openRefund
    else if(filter!=='all'){from+=' AND o.status=?';args.push(filter)}
    const count=one('SELECT count(*) n'+from,...args).n
    const size=staff?20:8
    const current=Math.min(page,Math.max(0,Math.ceil(count/size)-1))
    const items=rows('SELECT '+(staff?'o.uid,':'')+fields+from+
      ' ORDER BY o.created DESC,o.id DESC LIMIT ? OFFSET ?',...args,size,current*size).map(shape)
    const data={at,mode:gateway.mode,sales:salesPolicy(),stats,count,size,page:current,items}
    if(!staff){
      const ends=rows(`SELECT sku,max(until) AS expiry FROM orders WHERE uid=? AND status='paid' GROUP BY sku`,user.id)
      const purchases=Object.fromEntries(ends.map(x=>[x.sku,x.expiry]))
      Object.assign(data,{rights:rights(user.id),schoolBenefits:schoolBenefits(user.id),purchases,
        offers:available(user),refund:refunds.policy(),policy:policy()})
    }
    return data
  }
  return {order,cancel,detail,list,sweep,configurePeriod,configurePolicy,settings,baseAllowed}
}
