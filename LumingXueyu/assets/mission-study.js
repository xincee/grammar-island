// At either decision a detour produces a real reply and another attempt.
// Keep only curriculum positions and review results, never the learner's words.
const MissionStudy = (() => {
  const S=typeof SceneStudy==='undefined'?require('./scene-study.js'):SceneStudy
  function read(raw,list) {
    const data={v:1,runs:{},complete:{},cards:{},last:'',blind:false,writing:false,typing:false}
    if (!raw || raw.length>20000) return data
    let record
    try {record=JSON.parse(raw)} catch {return data}
    if (record?.v!==1) return data
    data.blind=record.blind===true
    data.writing=record.writing===true
    data.typing=record.typing===true
    for (const {id} of list) {
      for (let i=0;i<2;i++) {
        const key=id+'-'+i, c=record.complete?.[key]
        if (!S.validDay(c?.day) || ![0,1,2].includes(c.first)) continue
        data.complete[key]={day:c.day,first:c.first}
        for (const n of [0,1]) {
          const turn=key+'-'+n, card=record.cards?.[turn]
          if (!S.validCard(card)) continue
          const {day,stage,mark}=card
          if (stage===0 ? mark==='retry' : (stage===1 && mark==='practice')||['self','typed'].includes(mark))
            data.cards[turn]={day,stage,mark}
        }
      }
      const r=record.runs?.[id]
      if (!r || ![0,1].includes(r.path) || ![0,1].includes(r.step) ||
        !Array.isArray(r.order) || r.order.length!==2 || !r.order.every(n=>n===0||n===1) ||
        !Array.isArray(r.errors) || r.errors.length!==2 || !r.errors.every(b=>typeof b==='boolean') ||
        (!r.step && r.errors[1])) continue
      const hints=[r.hints?.[0]===true,!!r.step&&r.hints?.[1]===true]
      data.runs[id]={path:r.path,step:r.step,order:r.order,errors:r.errors,hints,retry:r.retry===true&&r.errors[r.step]}
      if (record.last===id) data.last=id
    }
    return data
  }
  function begin(data,id,path,flip) {
    data.last=id
    return data.runs[id]={path,step:0,order:[flip(),flip()],errors:[false,false],hints:[false,false],retry:false}
  }
  function answer(data,id,choice,day) {
    const run=data.runs[id]
    if (!run || run.retry || ![0,1].includes(choice)) return
    if (choice!==run.order[run.step]) {
      run.errors[run.step]=run.retry=true
      return 'repair'
    }
    if (!run.step) {
      run.step=1
      return 'next'
    }
    const key=id+'-'+run.path
    const first=run.errors.filter(b=>!b).length
    data.complete[key]={day,first:Math.max(first,data.complete[key]?.first||0)}
    // A choice is exposure, not independent recall. A repeated playthrough
    // cannot clear a repair or push an already scheduled review further out.
    for (const i of [0,1]) {
      const turn=key+'-'+i
      if (run.errors[i] || run.hints[i]) S.rate(data,turn,day,'retry').mark='retry'
      else if (!data.cards[turn]) S.rate(data,turn,day,'practice').mark='practice'
    }
    delete data.runs[id]
    data.last=Object.keys(data.runs)[0]||''
    return 'end'
  }
  // Rebuild the exchange from course material. In particular, the review
  // includes the misunderstanding and its consequence, not just the solution.
  function transcript(m,r,end=false) {
    const log=[m.opening]
    if (!r) return log
    const p=m.paths[r.path]
    log.push(p.start)
    for (let i=0;i<=r.step;i++) {
      const q=p.steps[i]
      log.push(q.prompt)
      if (r.errors[i]) log.push(q.detour,q.effect)
      if (i<r.step||end) log.push(q.reply)
    }
    if (end) log.push(p.end)
    return log
  }
  function turns(list) {
    const items=new Map()
    for (const m of list) for (const [path,p] of m.paths.entries())
      for (const [step,q] of p.steps.entries()) {
        const key=m.id+'-'+path+'-'+step
        items.set(key,{...q.reply,key,m,path,step,q,previous:step?p.steps[0].reply:p.start})
      }
    return items
  }
  return {read,begin,answer,transcript,turns}
})()
if (typeof module!=='undefined') module.exports=MissionStudy
