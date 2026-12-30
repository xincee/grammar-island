// Listening and reporting count as one review. Keep the type of evidence
// from the note separately from the learner's own judgment of an oral reply.
const VoiceStudy=(()=>{
  const S=typeof SceneStudy==='undefined'?require('./scene-study.js'):SceneStudy
  const facts={heard:'听后写对',slow:'慢听写对',picked:'听后选对',read:'读原文答对',retry:'需要再练'}
  const results={typed:'独立写出',self:'自评说出',retry:'需要再练'}
  const valid=(table,key)=>typeof key==='string'&&Object.hasOwn(table,key)
  const start=()=>({helped:false,slow:false,seen:false,text:false,fact:'',send:false})
  function clean(r) {
    const fact=valid(facts,r.fact)?r.fact:''
    return {helped:r.helped===true||fact==='retry',slow:r.slow===true,seen:r.seen===true,text:r.text===true,
      fact,send:!!fact&&r.send===true}
  }
  function read(raw,list) {
    const d={v:1,cards:{},runs:{},last:'',typing:false}
    if (!raw||raw.length>32000) return d
    let x
    try {x=JSON.parse(raw)} catch {return d}
    if (x?.v!==1) return d
    d.typing=x.typing===true
    for (const {id} of list) {
      const c=x.cards?.[id]
      if (S.validCard(c)&&valid(facts,c.fact)&&valid(results,c.mark)&&(c.stage===0)===(c.mark==='retry')&&
        (c.fact!=='retry'||!c.stage)) {
        d.cards[id]={day:c.day,stage:c.stage,mark:c.mark,fact:c.fact}
      }
      const r=x.runs?.[id]
      if (r&&typeof r==='object'&&!Array.isArray(r)) {
        d.runs[id]=clean(r)
        if (id===x.last) d.last=id
      }
    }
    d.last ||= Object.keys(d.runs)[0]||''
    return d
  }
  function begin(data,id) {
    data.last=id
    return data.runs[id]||=start()
  }
  function credit(r) {
    return r.fact||=r.helped?'retry':r.text?'read':r.seen?'picked':r.slow?'slow':'heard'
  }
  function rate(d,id,day,run,mark) {
    if (!valid(facts,run.fact)||!run.send||!valid(results,mark)) return
    const prev=d.cards[id]
    const result=run.helped||run.fact==='retry'?'retry':mark
    const card=S.rate(d,id,day,result)
    if (card!==prev) Object.assign(card,{mark:result,fact:run.fact})
    return result
  }
  function finish(d,id,day,mark) {
    const r=d.runs[id]
    if (!r) return
    const result=rate(d,id,day,r,mark)
    if (!result) return
    delete d.runs[id]
    d.last=Object.keys(d.runs)[0]||''
    return result
  }
  const norm=text=>String(text).normalize('NFKC').toLowerCase().replace(/[’‘]/gu,"'").trim()
    .replace(/\s+/gu,' ').replace(/^[¿¡“"]+|[.,!?。，！？“”"]+$/gu,'').trim()
  const plain=v=>v.normalize('NFD').replace(/\p{M}/gu,'')
  function check(m,value) {
    const got=norm(value)
    if (!got) return {empty:true,note:'写下这个要点，或打开备选答案。'}
    if (m.accept.some(v=>norm(v)===got)) return {ok:true}
    if (m.lang==='es'&&m.accept.some(v=>plain(norm(v))===plain(got)))
      return {note:got.includes('ñ')!==norm(m.word).includes('ñ')?'注意区分 n 和 ñ。':'留意重音符号和分音符号。'}
    return {note:m.choices.slice(1).some(v=>norm(v)===got)?
      '再听一次，留意前后两条信息有什么不同。':'这里只核对留言中的要点。可以再听一遍，或展开备选答案。'}
  }
  // Normalize numbers only where the same quantity is intentional. In
  // particular, do not turn a platform number into a time or silently
  // replace an incorrect time with the expected answer.
  const numbers={
    k06:[[/\b4\b/g,'four']],j02:[[/\b3rd\b/gi,'third']],j06:[[/\b3\b/g,'three']],
    j07:[[/\b(?:5|17)[:.]15\b/g,'five fifteen']],j16:[[/\b2\b/g,'two']],
    s09:[[/\b(?:1|one) hour\b/gi,'an hour']],a02:[[/\b6th\b/gi,'sixth']],
    a05:[[/\b10\b/g,'ten']],a07:[[/\b(?:3(:00)?\s*p\.?m\.?|15:00)\b/gi,'three in the afternoon']],
    a08:[[/\b10[:.]15\b/g,'ten fifteen'],[/\bplatform 4\b/gi,'platform four'],[/\ba quarter past ten\b/gi,'ten fifteen']],
    a10:[[/\b3\b/g,'three']],a12:[[/\b6\b/g,'six']],e02:[[/\b2\b/g,'dos']],
    e07:[[/\b11[:.]30\b/g,'once y media']],e16:[[/\b4\b/g,'cuatro']],e19:[[/\b6[:.]15\b/g,'seis y cuarto']]
  }
  function compare(m,input) {
    return S.compareForms(m.reply,input,numbers[m.id])
  }
  return {facts,results,start,clean,read,begin,credit,rate,finish,check,compare}
})()
if (typeof module!=='undefined') module.exports=VoiceStudy
