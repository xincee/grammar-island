// 打字题判分。复用 listening.js 的 compareDictation：忽略大小写、标点、弯直撇号，逐词比较。
// 需排在 listening.js 之后加载。
// Quoted words are punctuation, but an unpaired leading apostrophe marks a suffix.
function typedSuffix(text) {
  return /^['’‘](?:s|d|m|re|ve|ll)\b(?!['’‘])/i.test(text.normalize('NFKC').trim())
}
const typedSame = (a, b) => typedSuffix(a) === typedSuffix(b) && compareDictation(a, b).length === 0
function typedForms(x, answer) {
  if (!x.q.includes('___')) return [answer]
  // 填空题也接受把整句写出来；缩写要贴回前一个词，如 I ’m → I’m。
  const whole = (/^A: /.test(x.q) ? '' : x.q).replace('___', answer).replace(/ (?=[’'])/g, '')
  return whole ? [answer, whole] : [answer]
}
// 返回 { ok, why }。why 是这个错误答案的专门解释，没有专门解释时给整题解析。
function gradeTyped(x, input) {
  if (x.accent) return spanish.gradeWritten(x, input)
  const draft = String(input ?? '').trim()
  if (!draft) return { ok: false, empty: true, why: '' }
  if (!/[\p{L}\p{N}]/u.test(draft)) return {ok:false,empty:true,why:''}
  if (x.accept.some((a) => typedForms(x, a).some((s) => typedSame(s, draft)))) return { ok: true, why: x.why }
  const known = Object.entries(x.wrong).find(([w]) => typedForms(x, w).some((s) => typedSame(s, draft)))
  return { ok: false, why: known ? known[1] : x.why }
}
if (typeof module !== 'undefined') module.exports = { gradeTyped, typedForms }

// Feedback only. Never record a second attempt or assign a score from this comparison.
function wordRepair(x, draft) {
  if (x.accent) return ''
  const choices = (x.show || x.accept).flatMap(a => typedForms(x, a))
  const candidates = choices.map(answer => ({answer, edits:compareDictation(answer,draft)}))
  const {answer,edits} = candidates.sort((a,b)=>a.edits.length-b.edits.length)[0]
  if (!edits.length && typedSuffix(answer) !== typedSuffix(draft))
    return typedSuffix(answer) ? '开头漏了撇号。写成 '+answer+'，表示它和前面的词连在一起。' : '检查开头的撇号，这里要写独立的词。'
  if (!edits.length || edits.length > 3) return ''
  const quote = s => '「'+s.slice(0,32)+(s.length>32?'…':'')+'」'
  if (edits.length===2 && edits[0].type==='多写' && edits[1].type==='漏写' &&
      edits[0].actual.toLowerCase()===edits[1].expected.toLowerCase())
    return '看看词序。试着把'+quote(edits[0].actual)+'往后移。'
  const e=edits[0]
  const prefix=edits.length>1?'先看第一处。':''
  if(e.type==='漏写')return prefix+'第 '+e.position+' 个词漏写了，补上'+quote(e.expected)+'。'
  if(e.type==='多写')return prefix+'你写的第 '+e.position+' 个词'+quote(e.actual)+'可以去掉。'
  return prefix+'把'+quote(e.actual)+'换成'+quote(e.expected)+'。'
}
