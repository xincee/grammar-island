// A compact record of completed practice. Only the date and the six activity
// flags are stored. No sentence, audio, device, precise time or score here.
const IslandTrail=(()=>{
  const skills=['grammar','spot','listen','talk','read','write']
  const limit=28, all=(1<<skills.length)-1, dayMs=86400000
  function isDay(day){
    if(typeof day!=='string'||!/^(?:19|20|21)\d\d-\d\d-\d\d$/.test(day))return false
    const ms=Date.parse(day)
    return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===day
  }
  const shift=(day,n)=>new Date(Date.parse(day)+n*dayMs).toISOString().slice(0,10)
  function bit(kind){
    const n=skills.indexOf(kind)
    if(n===-1)throw Error('学习活动类型无效')
    return 1<<n
  }
  const includes=(log,day,kind)=>!!(log?.[day]&bit(kind))
  function valid(log,days){
    return !!log&&typeof log==='object'&&!Array.isArray(log)&&Object.keys(log).length<=limit&&
      Object.entries(log).every(([day,n])=>isDay(day)&&days?.[day]===true&&Number.isInteger(n)&&n>0&&n<=all)
  }
  // Set union is independent of the sync order. The 28 most recent active
  // dates retain their category flags. Long-term streaks continue to use days.
  function combine(left={},right={}){
    const keys=[...new Set([...Object.keys(left),...Object.keys(right)])].sort().slice(-limit)
    return Object.fromEntries(keys.map(day=>[day,(left[day]||0)|(right[day]||0)]))
  }
  function add(log,day,kind){
    if(!isDay(day))throw Error('学习日期无效')
    return combine(log,{[day]:bit(kind)})
  }
  function rows(profile,end,count=7,homework=[]){
    if(!isDay(end)||!Number.isInteger(count)||count<1||count>limit)throw Error('学习日期范围无效')
    const submitted=new Set(homework.filter(x=>x.correct).map(x=>x.day))
    return Array.from({length:count},(_,i)=>{
      const day=shift(end,i-count+1)
      const mask=(profile?.trail?.[day]||0)|(submitted.has(day)?bit('grammar'):0)
      return {day,active:profile?.days?.[day]===true||!!mask,mask}
    })
  }
  // This is the complete additional payload a parent can receive. No per-day
  // calendar, links, utterances, lesson ids or other profile fields are exposed.
  function summary(list){
    return {active:list.filter(r=>r.active).length,
      skills:skills.map(k=>list.filter(r=>r.mask&bit(k)).length)}
  }
  const weekly=(profile,end,homework=[])=>summary(rows(profile,end,7,homework))
  return Object.freeze({skills:Object.freeze(skills),limit,isDay,shift,bit,includes,valid,combine,add,rows,summary,weekly})
})()
if(typeof module!=='undefined')module.exports=IslandTrail
