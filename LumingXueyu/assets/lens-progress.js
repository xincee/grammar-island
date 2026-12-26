// Each lesson keeps one bit per age variant. 'start' keeps one bit per illustrated sentence.
// No phrase text, taps, recordings, time or other learner data are needed for a credit.
const LensProgress=(()=>{
  const valid=book=>!!book && typeof book==='object' && !Array.isArray(book) &&
    Object.entries(book).every(([id,x])=>/^(?:[0-9]|1[01]|1[0-5][0-9]|start)$/.test(id)
      && Number.isInteger(x) && x>0 && x<=(id==='start'?255:7))
  function combine(a={},b={}){
    const out={}
    for (const key of new Set([...Object.keys(a),...Object.keys(b)])) out[key]=(a[key]||0)|(b[key]||0)
    return out
  }
  const passed=(book,id,i)=>!!(book?.[id]&(1<<i))
  return {valid,combine,passed}
})()
if(typeof module!=='undefined')module.exports=LensProgress
