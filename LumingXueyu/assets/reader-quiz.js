// Use the exact answer spoken in the passage. Pick a marked grammar word when
// possible, avoid giving away answers by leaving another instance visible.
const ReadQuiz=(()=>{
  const clean=t=>String(t).normalize('NFC').toLowerCase().trim().replace(/[‘’]/g,"'")
    .replace(/^[\s.¿¡!?,"“”:;()]+|[\s.¿¡!?,"“”:;()]+$/gu,'')
  const letters=/\p{L}+(?:['’\-]\p{L}+)*/gu
  function item(line){
    const marked=new Set([...line.matchAll(/\*([^*]+)\*/g)].flatMap(m=>(m[1].match(letters)||[]).map(clean)))
    const plain=line.replaceAll('*','')
    const opts=[...plain.matchAll(letters)].map(([word])=>word)
    const score=word=>{
      const key=clean(word)
      return (marked.has(key)?80:0)+(key.length<=12?10:0)+Math.min(key.length,7)-
        (opts.filter(w=>clean(w)===key).length-1)*15-(/^[A-Z][a-z]/.test(word)?5:0)
    }
    const answer=[...opts].sort((a,b)=>score(b)-score(a))[0]
    if(!answer)throw Error('短文缺少可听写的单词')
    const prompt=plain.replace(letters,s=>clean(s)===clean(answer)?'___':s)
    return {answer,prompt,plain}
  }
  function grade(answer,input){
    const want=clean(answer),got=clean(input)
    if(!got)return 'blank'
    if(want===got)return 'right'
    const basic=s=>s.normalize('NFD').replace(/\p{M}/gu,'')
    return basic(want)===basic(got)?'accent':got.includes(' ')?'word':'retry'
  }
  return {item,grade}
})()
if(typeof module!=='undefined')module.exports=ReadQuiz
