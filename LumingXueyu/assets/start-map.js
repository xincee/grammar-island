// The route map is deliberately separate from course quiz IDs and mastery.
// V1 question positions, meaning and form numbers are fixed for saved results.
const RouteStart=(()=>{
  const paths=['primary','middle','senior','adult','spanish']
  // Each row is [anchor, foundation, extension]. A secure answer leads to
  // the extension, otherwise we check the foundation. Mixed evidence needs
  // a third example. Skipping is always distinct from answering incorrectly.
  const topics={
    primary:[[100,145,101],[0,146,118],[1,117,136],[2,103,3]],
    middle:[[101,100,119],[118,0,121],[2,1,138],[10,104,11]],
    senior:[[139,4,109],[11,140,132],[110,10,113],[159,9,114]],
    adult:[[145,100,101],[118,0,136],[3,103,104],[4,2,108]],
    spanish:[[502,500,503],[510,508,511],[512,507,518],[526,520,527]]
  }
  const label={primary:'小学',middle:'初中',senior:'高中',adult:'成人',spanish:'西班牙语'}
  const keyOK=k=>typeof k==='string'&&/^\d{1,10}(-\d{1,10}){3}$/.test(k)
  const dateOK=day=>typeof day==='string'&&/^(?:19|20|21)\d{2}-\d{2}-\d{2}$/.test(day)&&
    Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day
  const validChoice=n=>typeof n==='string'&&/^[-012345]$/.test(n)
  const yes=n=>n==='0'
  const right=n=>n==='0'||n==='3'
  const category=n=>n==='-'?'skip':yes(n)?'solo':n==='3'?'maybe':'miss'
  const chosen=n=>n==='-'?null:Number(n)%3
  const unsure=n=>n!=='-'&&Number(n)>=3
  const encode=(i,guess=false)=>i===null?'-':[0,1,2].includes(i)?String(i+(guess?3:0)):null
  function replay(path,picks){
    if(!paths.includes(path)||typeof picks!=='string'||!/^[0-5-]{0,12}$/.test(picks))return null
    const list=[],stations=[]
    for(let g=0;g<4;g++){
      const group=[]
      for(let t=0;t<3;t++){
        const branch=t===0?0:yes(group[0].pick)?(t===1?2:1):(t===1?1:2)
        const item={g,branch,topic:topics[path][g][branch],index:list.length}
        if(picks.length===list.length)return {next:item,list,stations,done:false}
        const pick=picks[list.length]
        const data={...item,pick}
        group.push(data);list.push(data)
        if(t===1&&yes(group[0].pick)===yes(pick))break
      }
      stations.push(group)
    }
    return picks.length===list.length?{next:null,list,stations,done:true}:null
  }
  const fields=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join(',')===keys
  function card(path,row,finished=true){
    if(!fields(row,'at,day,form,key,picks,v')||row.v!==1||!keyOK(row.key)||!dateOK(row.day)||
       !Number.isSafeInteger(row.at)||row.at<1||row.at>=7258118400000||![0,1].includes(row.form))return false
    return replay(path,row.picks)?.done===finished
  }
  function valid(book){
    if(!book||typeof book!=='object'||Array.isArray(book))return false
    return Object.entries(book).every(([path,list])=>paths.includes(path)&&Array.isArray(list)&&
      list.length>0&&list.length<=3&&list.every(row=>card(path,row))&&
      new Set(list.map(row=>row.key)).size===list.length)
  }
  const compare=(a,b)=>a.at-b.at||(a.key<b.key?-1:a.key>b.key?1:0)
  function combine(...books){
    const out={}
    for(const path of paths){
      const pool=new Map()
      for(const book of books)for(const row of Array.isArray(book?.[path])?book[path]:[]){
        if(!card(path,row))continue
        const {at,day,form,key,picks,v}=row
        const clean={at,day,form,key,picks,v},last=pool.get(key)
        // Same key, different bytes can only come from incompatible drafts.
        // Pick a single canonical receipt, never splice answers into a new run.
        if(!last||at>last.at||(at===last.at&&JSON.stringify(clean)<JSON.stringify(last)))pool.set(key,clean)
      }
      if(pool.size)out[path]=[...pool.values()].sort(compare).slice(-3)
    }
    return out
  }
  const latest=(book,path)=>book?.[path]?.at(-1)
  function compareRuns(path,row,previous){
    if(!card(path,row)||!card(path,previous))return null
    const byTopic=new Map(replay(path,previous.picks).list.map(x=>[x.topic,x.pick]))
    const common=replay(path,row.picks).list.filter(x=>byTopic.has(x.topic)&&x.pick!=='-'&&byTopic.get(x.topic)!=='-')
    if(!common.length)return null
    return {n:common.length,was:common.filter(x=>yes(byTopic.get(x.topic))).length,now:common.filter(x=>yes(x.pick)).length}
  }
  function report(path,row){
    if(!card(path,row))return null
    const {list,stations}=replay(path,row.picks)
    const count=k=>list.filter(x=>category(x.pick)===k).length
    return {list,stations,solo:count('solo'),skip:count('skip'),miss:count('miss'),maybe:count('maybe'),
      tentative:list.filter(x=>unsure(x.pick)).length}
  }
  // Try a foundation first in a mixed group. Do not overwrite today's
  // finished work, recredit a known skill, or enqueue a cross-route topic.
  function suggest(path,row,{order,done,held,limit}){
    const result=report(path,row)
    if(!result||!Array.isArray(order)||!Number.isInteger(limit)||limit<1||limit>10)return null
    const active=new Set(order)
    if(!result.list.every(x=>active.has(x.topic)))return null
    const tested=new Set(result.list.map(x=>x.topic))
    const gaps=result.list.filter(x=>!yes(x.pick)).sort((a,b)=>order.indexOf(a.topic)-order.indexOf(b.topic))
    const uncertain=gaps.map(x=>x.topic)
    const remaining=order.filter(id=>!tested.has(id))
    const proposed=[...new Set([...uncertain,...remaining,...order])].filter(id=>!done.has(id))
    const preserved=[...new Set(held)],room=Math.max(0,limit-preserved.length)
    const add=proposed.filter(id=>!preserved.includes(id)).slice(0,room)
    return {uncertain,first:proposed[0]??null,held:preserved,add,plan:[...preserved,...add]}
  }
  return {paths,label,topics,keyOK,dateOK,validChoice,yes,right,category,chosen,unsure,encode,replay,card,valid,combine,latest,compareRuns,report,suggest}
})()
if(typeof module!=='undefined')module.exports=RouteStart
