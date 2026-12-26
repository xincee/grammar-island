// 一个知识点只记四个数。自评档位、编辑序号、讲过的例子、独立完成的例子。
// 不保存输入的句子或语音。自评不会写入课程成绩、作业或掌握账本。
const Confidence=(()=>{
  const notes=typeof module!=='undefined'
    ? {...require('./lesson-notes.js').lessonNotes,...Object.fromEntries(require('./spanish.js').data.map(x=>[x.id,x.note]))}
    : lessonNotes
  const count=id=>notes[id]?.mistakes.length||0
  const get=(book,id)=>book?.[id]||[0,0,0,0]
  const topic=id=>Number.isSafeInteger(id) && ((id>=0&&id<12) || (id>=100&&id<160) ||
    (id>=500&&id<=560) || id>=1000)
  function valid(book){
    return !!book && typeof book==='object'&&!Array.isArray(book) && Object.entries(book).every(([k,x])=>{
      const id=Number(k)
      if(!topic(id)||String(id)!==k||!Array.isArray(x)||x.length!==4||
         !x.every(n=>Number.isSafeInteger(n)&&n>=0))return false
      const [value,edit,done,solo]=x
      return value<=3 && (!value||edit>0) && edit<=1000000000 && done<(1<<count(id)) &&
        solo<=done && (done&solo)===solo
    })
  }
  function rate(book,id,value) {
    if(!topic(id)||![0,1,2,3].includes(value))throw Error('自评标记无效')
    const [last,edit,done,solo]=get(book,id)
    if(edit>=1000000000)throw Error('自评次数超出范围')
    return last===value?book:{...book,[id]:[value,edit+1,done,solo]}
  }
  function teach(book,id,index,alone) {
    if(!Number.isInteger(id)||!Number.isInteger(index)||index<0||index>=count(id))throw Error('讲题记录无效')
    const [value,edit,done,solo]=get(book,id),bit=1<<index
    return {...book,[id]:[value,edit,done|bit,alone?solo|bit:solo]}
  }
  // Logical edit counters work offline and don't trust device clocks. At the
  // same edit number a clear wins, then the more cautious assessment wins.
  function combine(a={},b={}){
    const next={}
    for(const id of [...new Set([...Object.keys(a),...Object.keys(b)])].sort()){
      const [v,i,p,q]=get(a,id),[w,j,r,s]=get(b,id)
      next[id]=[i===j?Math.min(v,w):i>j?v:w,Math.max(i,j),p|r,q|s]
    }
    return next
  }
  const num=mask=>mask.toString(2).replaceAll('0','').length
  function queue(book,id){
    const [,,done,solo]=get(book,id)
    const score=i=>solo&(1<<i)?2:done&(1<<i)?1:0
    return Array.from({length:count(id)},(_,i)=>i).sort((i,j)=>score(i)-score(j))
  }
  // A correction can legitimately be a single word (more taller → taller).
  // Include the incorrect extra word so there is still a choice to make.
  function puzzle(bad,good){
    const target=good.trim().split(/\s+/)
    const offered=[...target]
    if(target.length===1){
      const other=bad.trim().split(/\s+/).find(t=>!target.includes(t))
      if(other)offered.push(other)
    }
    return {target,offered}
  }
  return {valid,get,count,rate,teach,combine,num,queue,puzzle}
})()
if(typeof module!=='undefined')module.exports=Confidence
