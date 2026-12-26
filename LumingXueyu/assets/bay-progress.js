// Progress contains no phrases, draft text, audio or account IDs.
// Each of the 32 routes has three prompts, in order. A bit identifies a helped reply.
const BayProgress = (() => {
  const blank=()=>({step:0,help:0,cleared:0})
  const record=x=>!!x && typeof x==='object' && !Array.isArray(x)
  const valid=book=>record(book) && Object.entries(book).every(([id,x])=>
    /^(?:[0-9]|[12][0-9]|3[01])$/.test(id) && record(x) && Object.keys(x).length===3 &&
    [x.step,x.help,x.cleared].every(n=>Number.isInteger(n) && n>=0 && n<=7) && x.step<=3 &&
    x.help<(1<<Math.min(x.step+1,3)) && (x.cleared & x.help)===x.cleared &&
    (!x.cleared || x.step===3))
  function combine(a={},b={}){
    const out={}
    for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
      const x=a[key]||blank(), y=b[key]||blank()
      out[key]={step:Math.max(x.step,y.step),help:x.help|y.help,cleared:x.cleared|y.cleared}
    }
    return out
  }
  function mark(book,id,turn,action){
    const x={...(book?.[id]||blank())}
    if(!Number.isInteger(turn)||turn<0||turn>=3||turn>x.step)return x
    if(action==='hint' && turn===x.step)x.help|=1<<turn
    if(action==='pass' && turn===x.step)x.step++
    if(action==='clear' && x.step===3)x.cleared|=x.help & (1<<turn)
    return x
  }
  const waiting=x=>x?.step===3?[0,1,2].filter(n=>(x.help & ~x.cleared) & (1<<n)):[]
  function report(book,level){
    const routes=Array.from({length:8},(_,i)=>level*8+i)
    const completed=routes.filter(id=>book?.[id]?.step===3)
    const open=routes.find(id=>book?.[id] && book[id].step<3)
    const todo=completed.flatMap(id=>waiting(book[id]).map(turn=>({id,turn})))
    return {completed:completed.length,open,todo}
  }
  return {valid,blank,combine,mark,waiting,report}
})()
if(typeof module!=='undefined')module.exports=BayProgress
