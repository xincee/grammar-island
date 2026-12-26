// v[0..3] describes the lesson. v[4..8] remains the first playable question for
// older clients. Additional questions use the same five strings, in display order.
const LessonBank = (() => {
  const limit = 12
  const labels = ['课程名', '外文名', '知识讲解', '例句', '填空题', '正确答案', '干扰项一', '干扰项二', '答案解析']
  const levels = ['A1','A2','B1','B2']
  const normalized = s => s.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase()
  const rows = x => [x.v.slice(4,9), ...(x.questions || [])]
  const total = x => 1 + (x.questions?.length || 0)
  const shape = (v,n) => Array.isArray(v) && v.length === n && v.every(s => typeof s === 'string')
  // An answer is tied to its prompt and three options, never to the position
  // in the set. Editing just the teaching note can improve existing corrections.
  // This is a local content label, not a credential or an integrity check.
  function key(row) {
    const text = JSON.stringify(row.slice(0,4))
    let a = 0x811c9dc5, b = 0x9e3779b9
    for (let i=0;i<text.length;i++){
      a = Math.imul(a ^ text.charCodeAt(i), 16777619)
      b = Math.imul(b ^ text.charCodeAt(text.length-1-i), 0x5bd1e995)
    }
    return 'q' + [a,b].map(n => (n >>> 0).toString(16).padStart(8,'0')).join('')
  }
  function issue(at,field,why) {
    return {at,field,message:(at < 0 ? '' : '第 '+ (at+1)+' 题 · ') + why}
  }
  function invalid(s) {
    return !s.trim() || s.length>1000 || /[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s)
  }
  function checkQuestion(row,i=0) {
    if(!shape(row,5))return issue(i,4,'每题需要题干、正确答案、两个干扰项和解析。')
    for (let j=0;j<5;j++) if(invalid(row[j]))
      return issue(i,4+j,labels[4+j]+'需要 1 至 1000 个纯文字字符，不能含尖括号。')
    if(!/^[^_]*___[^_]*$/u.test(row[0]) || !row[0].replace('___','').trim())
      return issue(i,4,'请写完整的句子，用三个下划线 ___ 留一个空。')
    const opts = row.slice(1,4).map(normalized)
    const same = opts.findIndex((x,i)=>opts.indexOf(x)!==i)
    if(same!==-1)return issue(i,5+same,'三个选项需要不同，大小写、全半角和多余空格不计。')
    return null
  }
  function check(x) {
    if(!x || !levels.includes(x.level) || !shape(x.v,9) ||
        (x.questions!==undefined && !Array.isArray(x.questions)))return issue(-1,0,'课程格式或分级无效。')
    if(total(x)>limit)return issue(-1,4,'每课最多 '+limit+' 题。')
    for(let j=0;j<4;j++)if(invalid(x.v[j]))
      return issue(-1,j,labels[j]+'需要 1 至 1000 个纯文字字符，不能含尖括号。')
    const first = new Map()
    for(const [i,row] of rows(x).entries()) {
      const error = checkQuestion(row,i)
      if(error)return error
      const stem = normalized(row[0])
      if(first.has(stem))return issue(i,4,'题干与第 '+(first.get(stem)+1)+' 题相同，请换个例句。')
      first.set(stem,i)
    }
    return null
  }
  function personal(x) {
    if(!x || !Number.isSafeInteger(x.id) || x.id<1000 || ![undefined,'en','es'].includes(x.lang) ||
       !Object.keys(x).every(k=>['id','v','level','lang','questions'].includes(k)))return false
    // Legacy editors did not restrict lengths, blank counts or case variants.
    // Keep those profiles readable. All edited material uses check() before save.
    if(x.questions===undefined)return levels.includes(x.level) && shape(x.v,9) && x.v.every(s=>s.trim()) &&
      x.v[4].includes('___') && new Set(x.v.slice(5,8)).size===3
    return !check(x)
  }
  const same = (x,y)=>!x || !y ? x===y : x.level===y.level && (x.lang||'en')===(y.lang||'en') &&
    JSON.stringify([x.v,x.questions||[]])===JSON.stringify([y.v,y.questions||[]])
  const imported = x => ({id:x.id,level:x.level,v:JSON.parse(x.body),questions:x.questions||[],minAge:x.minAge||0,revision:x.revision})
  // Keep personal ids in a separate range from server-generated/legacy millisecond ids.
  function newId(taken) {
    let id
    do {
      const [a,b] = crypto.getRandomValues(new Uint32Array(2))
      id = 4000000000000000 + (a & 0x7ffff)*4294967296 + b
    } while(taken.has(id))
    return id
  }
  function combine(base=[],local=[],remote=[]) {
    const map = list=>new Map(list.map(x=>[x.id,x]))
    const before=map(base), mine=map(local), out=map(remote)
    const reserved=new Set([...before.keys(),...mine.keys(),...out.keys()])
    for (const id of new Set([...before.keys(),...mine.keys()])) {
      const prior=before.get(id), a=mine.get(id), b=out.get(id)
      if(same(a,prior)||same(a,b))continue
      if(!a) {
        if(same(b,prior))out.delete(id)
        continue
      }
      if(!b||same(b,prior)){out.set(id,a);continue}
      // Concurrent rewrites must not silently replace one another. An identical
      // draft copied by an earlier receipt should not produce a second copy.
      const copy={...a,v:[a.v[0].slice(0,988)+'（冲突副本）',...a.v.slice(1)]}
      if([...out.values()].some(x=>same(x,copy)))continue
      copy.id = newId(reserved)
      reserved.add(copy.id)
      out.set(copy.id,copy)
    }
    return [...out.values()]
  }
  function parseLines(raw) {
    if(typeof raw!=='string'||raw.length>64000)throw Error('请分批粘贴，每次不超过 64000 个字符。')
    const items=[]
    for(const line of raw.split(/\r\n?|\n/)) {
      if(!line.trim())continue
      const fields=line.split(line.includes('\t')?'\t':'|').map(s=>s.trim())
      if(!items.length && ['题干','填空题'].includes(fields[0]) && ['答案','正确答案'].includes(fields[1]))continue
      const error=checkQuestion(fields,items.length)
      if(error)throw Error(error.message)
      items.push(fields)
    }
    if(!items.length)throw Error('请先粘贴题目。')
    return items
  }
  return {limit,labels,normalized,rows,total,key,checkQuestion,check,personal,same,imported,newId,combine,parseLines}
})()
if(typeof module!=='undefined')module.exports=LessonBank
