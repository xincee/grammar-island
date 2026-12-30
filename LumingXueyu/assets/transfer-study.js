// An authored set can verify a known expression and locate differences. It
// cannot grade arbitrary paraphrases or infer whether a spoken reply was correct.
const TransferStudy = (() => {
  const S = typeof SceneStudy === 'undefined' ? require('./scene-study.js') : SceneStudy
  const marks = ['self','typed','retry']
  function compare(t,draft) {
    const result = S.compare(t,draft)
    if (result.ok || result.empty) return result
    const norm = x => ' '+S.words(x.toLowerCase()).join(' ')+' '
    const input = norm(draft)
    if (!t.terms.some(term=>input.includes(norm(term))) && !/重音|分音|ñ 和 n/.test(result.note)) {
      const detail = '这次要表达「'+t.detail+'」。'
      result.note = detail + '试试用 '+t.terms[0]+'，再检查整句。'
    } else if (result.note.startsWith('和示范')) {
      result.note = '已经提到「'+t.detail+'」。整句与参考表达不同，可以换种说法或看示范。'
    }
    return result
  }
  // Each unit has its own two-part session. Leaving one midway to practise a
  // different unit must not clear its help flag, position or completed turn.
  function parse(raw,byKey) {
    const out = {v:1, typing:true, cards:{}, runs:{}, last:''}
    if (!raw || raw.length > 70000) return out
    let data
    try { data = JSON.parse(raw) } catch { return out }
    if (data?.v !== 1) return out
    out.typing = data.typing !== false
    for (const [key,t] of byKey) {
      const c = data.cards?.[key]
      if (S.validCard(c) && marks.includes(c.mark)) out.cards[key] = {day:c.day,stage:c.stage,mark:c.mark}
      if (t.index) continue
      const id = key.split('-')[0], r = data.runs?.[id]
      if (Array.isArray(r?.marks) && r.marks.length < 2 && r.marks.every(m=>marks.includes(m)))
        out.runs[id] = {marks:r.marks,helped:r.helped===true}
    }
    const review = data.runs?.review
    if (Array.isArray(review?.keys) && review.keys.length && review.keys.length <= 5 &&
        new Set(review.keys).size === review.keys.length && review.keys.every(k=>byKey.has(k)) &&
        Array.isArray(review.marks) && review.marks.length < review.keys.length && review.marks.every(m=>marks.includes(m)))
      out.runs.review = {keys:review.keys,marks:review.marks,helped:review.helped===true}
    if (typeof data.last === 'string' && Object.hasOwn(out.runs,data.last)) out.last = data.last
    return out
  }
  return {parse,compare}
})()
if (typeof module !== 'undefined') module.exports = TransferStudy
