// In this notebook "picked" means recognizing an answer and "filled" means
// producing it without choices. Neither changes formal course marks.
const PairStudy=(()=>{
  const S=typeof SceneStudy==='undefined'?require('./scene-study.js'):SceneStudy
  const labels={picked:'选对词块',assisted:'参考后补写',filled:'独立补写',retry:'需要再练'}
  const valid=(mark)=>typeof mark==='string'&&Object.hasOwn(labels,mark)
  const validSide=v=>v===0||v===1
  function read(raw,byKey,day) {
    const d={v:1,cards:{}}
    if (!raw||raw.length>48000) return d
    let x
    try {x=JSON.parse(raw)} catch {return d}
    if (x?.v!==1) return d
    for (const k of byKey.keys()) {
      const c=x.cards?.[k]
      if (!S.validCard(c)||!valid(c.mark)||!validSide(c.side)||(c.stage===0)!==(c.mark==='retry')) continue
      d.cards[k]={day:c.day,stage:c.stage,mark:c.mark,side:c.side}
    }
    // A local, one-day bit mask records which side has had an answer
    // revealed. It never contains a response or travels in a guest export.
    if (day && x.hints?.day===day) {
      for (const id of byKey.keys()) {
        const flags=x.hints.seen?.[id]
        if ([1,2,3].includes(flags)) {
          d.hints||={day,seen:{}}
          d.hints.seen[id]=flags
        }
      }
    }
    const r=x.round
    if (day&&r?.day===day&&Array.isArray(r.items)&&r.items.length>=1&&r.items.length<=3&&
      r.items.every(t=>byKey.has(t?.id)&&validSide(t.side))&&new Set(r.items.map(t=>t.id)).size===r.items.length&&
      Array.isArray(r.marks)&&r.marks.length<r.items.length&&r.marks.every(valid)) {
      d.round={day,items:r.items.map(({id,side})=>({id,side})),marks:r.marks,helped:r.helped===true,seen:r.seen===true}
    }
    return d
  }
  function reveal(data,day,id,which) {
    if (!validSide(which)) return
    if (data.hints?.day!==day) data.hints={day,seen:{}}
    data.hints.seen[id]=(data.hints.seen[id]||0)|(1<<which)
  }
  function shown(data,day,id,which) {
    return data.hints?.day===day && !!(data.hints.seen[id]&(1<<which))
  }
  function side(card) {
    return card?card.stage?1-card.side:card.side:1
  }
  function rate(data,id,day,which,mark) {
    if (!validSide(which)||!valid(mark)) return
    const prev=data.cards[id]
    const c=S.rate(data,id,day,mark)
    if (prev!==c || (c.day===day&&c.mark!=='filled'&&mark==='filled')) Object.assign(c,{side:which,mark})
    return c
  }
  // Due gaps first, then the learner's current lesson plan, then unseen
  // material and lastly older cards. No duplicated lesson within a round.
  function select(list,data,day,plan=[]) {
    const entries=new Map(list.map(m=>[m.id,m]))
    const queue=[]
    function offer(id) {
      if (queue.length>=3||!entries.has(id)||queue.some(t=>t.id===id)) return
      queue.push({id,side:side(data.cards[id])})
    }
    S.queue(data,day).forEach(offer)
    for (const n of plan) {
      const m=list.find(x=>x.lesson===n&&!data.cards[x.id])
      if (m) offer(m.id)
    }
    for (const m of list) if (!data.cards[m.id]) offer(m.id)
    const older=Object.entries(data.cards).sort((a,b)=>S.due(a[1]).localeCompare(S.due(b[1])))
    older.forEach(([k])=>offer(k))
    return queue
  }
  const norm=text=>String(text).normalize('NFKC').replace(/[’‘]/gu,"'").trim().replace(/\s+/g,' ')
    .replace(/^[¿¡“"]+|[.!?,。！？“”"]+$/gu,'').toLowerCase()
  const bare=text=>text.normalize('NFD').replace(/\p{M}/gu,'')
  const expand=s=>s.replace(/\bdidn't you\b/g,'did you not').replace(/\bwon't\b/g,'will not').replace(/\bcan't\b/g,'cannot')
    .replace(/\bcan not\b/g,'cannot').replace(/\b(did|do|should|must|are|is|does)n't\b/g,'$1 not')
  function compare(m,which,value) {
    const actual=norm(value)
    const check=t=>m.lang==='en'?expand(norm(t)):norm(t)
    const want=m.lines[which]
    if (!actual) return {empty:true,note:'先填上空缺的部分。'}
    if (want.accept.some(w=>check(w)===check(actual))) return {ok:true,other:check(actual)!==check(want.word)}
    for (const w of want.accept) {
      if (check(actual)===check(want.before+w+want.after)) return {ok:true,whole:true,other:w!==want.word}
    }
    const other=m.lines[1-which].word
    if (m.lang==='es'&&want.accept.some(w=>bare(norm(w))===bare(actual)))
      return {note:actual.includes('ñ')!==norm(want.word).includes('ñ')?'注意 n 和 ñ 是不同的字母。':'留意重音符号的位置。再写一次。'}
    if (actual===norm(other)) return {note:'这个词块适合另一个意思。'+m.why}
    if (m.lang==='en'&&norm(want.word).replaceAll("'","")===actual.replaceAll("'",""))
      return {note:'留意撇号的位置，看看要表达的是谁的，或是否用了缩写。'}
    return {note:'这次只核对课内示例。可以只写空缺部分，或看两个词块再试。'}
  }
  return {read,labels,select,side,rate,compare,reveal,shown}
})()
if (typeof module!=='undefined') module.exports=PairStudy
