// Monday is day 1. All bounds are integer minutes in Beijing, with an
// inclusive beginning and exclusive end. No host timezone or device time.
const QuietClock=(()=>{
  const features=['arena','tutor','mic'],limit=8
  const day=1440,week=7*day,minute=60000,zone=8*60*minute
  const names={arena:'在线对战',tutor:'AI 学伴',mic:'麦克风'}
  const labels=['周一','周二','周三','周四','周五','周六','周日']
  const unique=(list,choices)=>Array.isArray(list)&&list.length>0&&list.length<=choices.length&&
    new Set(list).size===list.length&&list.every(x=>choices.includes(x))
  function valid(rules){
    const days=[1,2,3,4,5,6,7]
    return Array.isArray(rules)&&rules.length<=limit&&rules.every(r=>
      r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).sort().join(',')==='days,features,from,until'&&
      unique(r.days,days)&&unique(r.features,features)&&
      Number.isInteger(r.from)&&r.from>=0&&r.from<day&&
      Number.isInteger(r.until)&&r.until>0&&r.until<=day&&r.from!==r.until)
  }
  function normalize(rules){
    if(!valid(rules))throw new TypeError('休息时段格式不正确')
    return rules.map(r=>({days:r.days.slice().sort((a,b)=>a-b),from:r.from,until:r.until,
      features:features.filter(k=>r.features.includes(k))}))
  }
  // Union overlapping and adjacent restrictions. Never deduce an entitlement
  // from an empty calendar. Other guardian permissions are checked separately.
  function intervals(rules,kind){
    const source=[],result=[]
    for(const r of rules)if(r.features.includes(kind))for(const d of r.days){
      const a=(d-1)*day+r.from,b=(d-1)*day+r.until+(r.until<r.from?day:0)
      source.push([a,Math.min(week,b)])
      if(b>week)source.push([0,b-week])
    }
    for(const [a,b] of source.sort((l,r)=>l[0]-r[0]||l[1]-r[1])){
      const last=result[result.length-1]
      if(last&&last[1]>=a)last[1]=Math.max(b,last[1])
      else result.push([a,b])
    }
    return result
  }
  function position(at){
    const local=new Date(at+zone)
    const start=(local.getUTCDay()+6)%7
    const now=start*day+local.getUTCHours()*60+local.getUTCMinutes()
    return {now,base:Math.floor(at/minute)*minute-now*minute}
  }
  function state(spans,at){
    if(!spans.length)return {quiet:false,change:null}
    const {now,base}=position(at)
    if(spans.length===1&&spans[0][0]===0&&spans[0][1]===week)return {quiet:true,change:null}
    for(const [a,b] of spans){
      if(now<a)return {quiet:false,change:base+a*minute}
      if(now<b)return {quiet:true,change:base+(b===week&&spans[0][0]===0?b+spans[0][1]:b)*minute}
    }
    return {quiet:false,change:base+(week+spans[0][0])*minute}
  }
  function daily(spans,n){
    const a=(n-1)*day
    return spans.filter(([s,e])=>s<a+day&&e>a).map(([s,e])=>[Math.max(0,s-a),Math.min(day,e-a)])
  }
  const pad=n=>String(n).padStart(2,'0')
  const hm=n=>pad(Math.floor(n/60))+':'+pad(n%60)
  const clock=at=>{const d=new Date(at+zone);return pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())}
  const weekday=at=>Math.floor(position(at).now/day)+1
  function when(at,change){
    if(change==null)return ''
    const delta=Math.floor((change+zone)/86400000)-Math.floor((at+zone)/86400000)
    const w=labels[weekday(change)-1]
    return (delta===0?'今天':delta===1?'明天':delta===7?'下'+w:w)+' '+clock(change)
  }
  function describe(spans,at){
    const {quiet,change}=state(spans,at)
    if(!change)return quiet?'整周休息':'未设休息时段'
    return quiet?when(at,change)+' 结束休息':when(at,change)+' 开始休息'
  }
  return {features,limit,names,labels,valid,normalize,intervals,state,daily,hm,clock,weekday,when,describe}
})()
if(typeof module!=='undefined')module.exports=QuietClock
