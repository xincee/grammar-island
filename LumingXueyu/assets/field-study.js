// Three separate recall records per course. Keep only curriculum IDs and
// fixed outcomes. A partial lesson can resume without storing a typed draft.
const FieldStudy = (() => {
  const S = typeof SceneStudy==='undefined'?require('./scene-study.js'):SceneStudy
  const steps = ['找线索','听消息','回一句']
  const labels = {found:'找对线索',heard:'原速听懂',slow:'慢速听懂',read:'读懂文字',self:'自评说出',typed:'独立写出',retry:'需要再练'}
  const allowed = [['found','retry'],['heard','slow','read','retry'],['self','typed','retry']]
  const key = (id,i)=>id+'-'+i
  const finished = (data,id)=>steps.every((_,i)=>!!data.cards[key(id,i)])
  function turns(list) {
    const map = new Map()
    for (const item of list) for (const i of steps.keys()) map.set(key(item.id,i),{item,i})
    return map
  }
  function read(raw,list) {
    const d = {v:1,cards:{},stars:[],runs:{},last:'',typing:false,silent:false}
    if (!raw || raw.length>32000) return d
    let record
    try {record=JSON.parse(raw)} catch {return d}
    if (record?.v!==1) return d
    d.typing=record.typing===true
    d.silent=record.silent===true
    for (const {id} of list) {
      if (Array.isArray(record.stars)&&record.stars.includes(id)) d.stars.push(id)
      const cards=steps.map((_,i)=>record.cards?.[key(id,i)])
      if (cards.every((c,i)=>S.validCard(c)&&allowed[i].includes(c.mark)&&(c.stage===0)===(c.mark==='retry'))) {
        cards.forEach(({day,stage,mark},i)=>{d.cards[key(id,i)]={day,stage,mark}})
      }
      const r=record.runs?.[id]
      if (!Array.isArray(r?.marks)||r.marks.length>2||!r.marks.every((m,i)=>allowed[i].includes(m))) continue
      const at=r.marks.length
      d.runs[id]={marks:r.marks,helped:r.helped===true,slow:at===1&&r.slow===true,
        text:at===1&&r.text===true,solved:at<2&&allowed[at].includes(r.solved)?r.solved:''}
      if (record.last===id) d.last=id
    }
    d.last ||= Object.keys(d.runs)[0]||''
    return d
  }
  function begin(data,id) {
    data.last=id
    return data.runs[id] ||= {marks:[],helped:false,slow:false,text:false,solved:''}
  }
  function choice(r,i,correct) {
    if (r.solved||i>1) return
    if (!correct) {r.helped=true;return}
    r.solved=r.helped?'retry':i===0?'found':r.text?'read':r.slow?'slow':'heard'
    return r.solved
  }
  function advance(run) {
    if (!run.solved || !allowed[run.marks.length]?.includes(run.solved)) return false
    run.marks.push(run.solved)
    Object.assign(run,{helped:false,slow:false,text:false,solved:''})
    return true
  }
  function rate(data,id,i,mark,day) {
    if (!allowed[i]?.includes(mark)) return
    const k=key(id,i), before=data.cards[k]
    const card=S.rate(data,k,day,mark)
    // A guided replay cannot overwrite evidence of an independent response
    // before its due date. A retry still comes back immediately.
    if (card!==before) card.mark=mark
    return card
  }
  function finish(data,id,mark,day) {
    const run=data.runs[id]
    if (run?.marks.length!==2 || !allowed[2].includes(mark)) return
    const marks=[...run.marks,run.helped?'retry':mark]
    marks.forEach((m,i)=>rate(data,id,i,m,day))
    delete data.runs[id]
    data.last=Object.keys(data.runs)[0]||''
    return marks
  }
  const numbers={
    j07:[[/\b0?4[:.]30\b/g,'four thirty']],
    a07:[[/\b0?3(?::00)?\b/g,'three']],
    a08:[[/\b0?9[:.]50\b/g,'nine fifty'],[/\bplatform 8\b/gi,'platform eight']],
    e07:[[/\b10[:.]30\b/g,'diez y media']]
  }
  const compare=(m,input)=>S.compareForms(m.reply,input,numbers[m.id])
  function progress(s,id) {
    const cards=steps.map((_,i)=>s.data.cards[key(id,i)]).filter(Boolean)
    const due=cards.filter(c=>S.due(c)<=s.day).length
    const run=s.data.runs[id]
    const done=finished(s.data,id)
    return {done,due,run,star:s.data.stars.includes(id),
      label:run?'继续第 '+(run.marks.length+1)+' 步':due?'待复习 '+due+' 项':done?'已完成':'未练习'}
  }
  return {read,begin,choice,advance,finish,rate,steps,labels,key,finished,progress,turns,compare}
})()
if (typeof module!=='undefined') module.exports=FieldStudy
