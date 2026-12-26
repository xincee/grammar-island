// Every article uses the stable unit id. Each of the three masks has one bit per
// sentence: completed playback, user bookmarks, independent listening answers.
const ReadProgress=(()=>{
  const units=typeof module!=='undefined'?require('./unit-data.js'):unitData
  const lengths=Object.fromEntries(units.map(x=>[x.id,x.read.text.flat().length]))
  const count=n=>{let k=0;while(n>0){k+=n&1;n>>>=1}return k}
  const valid=book=>!!book&&typeof book==='object'&&!Array.isArray(book)&&Object.entries(book).every(([id,x])=>
    Object.hasOwn(lengths,id)&&Array.isArray(x)&&x.length===3&&
    x.every(n=>Number.isInteger(n)&&n>=0&&n<(1<<lengths[id]))&&(x[2]&x[0])===x[2])
  const row=(book,id)=>book?.[id]||[0,0,0]
  function mark(book,id,n,field){
    if(!Object.hasOwn(lengths,id)||!Number.isInteger(n)||n<0||n>=lengths[id]||![0,1,2].includes(field))throw Error('听读编号无效')
    const a=[...row(book,id)]
    if(field===1)a[1]^=1<<n
    else if(field===0||(a[0]&(1<<n)))a[field]|=1<<n
    return {...book,[id]:a}
  }
  function merge(base={},local={},remote={}){
    const out={...remote}
    for(const id of Object.keys(local)){
      const a=row(base,id),b=local[id],c=row(remote,id)
      // Resolve only the bookmark bits changed locally. Independent listens and
      // correct answers are additive. Older versions may omit this entry entirely.
      const changed=a[1]^b[1]
      out[id]=[b[0]|c[0],(c[1]&~changed)|(b[1]&changed),b[2]|c[2]]
    }
    return out
  }
  function retain(old={},received={}){
    const result={...old}
    for(const [id,b] of Object.entries(received)){
      const a=row(old,id)
      result[id]=[a[0]|b[0],b[1],a[2]|b[2]]
    }
    return result
  }
  function next(book,id){
    const [heard]=row(book,id)
    for(let i=0;i<lengths[id];i++)if(!(heard&(1<<i)))return i
    return 0
  }
  function totals(book,x){
    const [heard,stars,solo]=row(book,x.id)
    const n=lengths[x.id]
    return {heard:count(heard),stars:count(stars),solo:count(solo),n,complete:count(heard)===n}
  }
  return {valid,mark,row,merge,retain,next,totals,lengths,count}
})()
if(typeof module!=='undefined')module.exports=ReadProgress
