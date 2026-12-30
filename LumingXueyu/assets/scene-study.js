// The scene notebook is local, scoped to one learner and one route.
// It contains only curriculum IDs, dates and choices, never free text or audio.
const SceneStudy = (() => {
  const intervals = [0, 1, 3, 7, 14, 30]
  const validDay = d => typeof d === 'string' && d < '9999' && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d
  const due = card => new Date(Date.parse(card.day) + 86400000 * intervals[card.stage]).toISOString().slice(0, 10)
  const empty = () => ({v:1, cards:{}, stars:[], runs:{}, complete:{}, typing:false, subtitles:false})
  const keysFor = (book, role) => book.turns.filter(t => t.role === role).map(t => t.key)
  const validCard = c => c && validDay(c.day) && Number.isInteger(c.stage) && c.stage >= 0 && c.stage < intervals.length
  function parse(raw, books) {
    const out = empty()
    if (!raw || raw.length > 100000) return out
    let data
    try { data = JSON.parse(raw) } catch { return out }
    if (data?.v !== 1) return out
    out.typing = data.typing === true
    out.subtitles = data.subtitles === true
    for (const b of books) {
      for (const t of b.turns) {
        const c = data.cards?.[t.key]
        if (validCard(c))
          out.cards[t.key] = {day:c.day, stage:c.stage,...(['self','typed','retry'].includes(c.mark)?{mark:c.mark}:{})}
        if (Array.isArray(data.stars) && data.stars.includes(t.key)) out.stars.push(t.key)
      }
      for (const role of [0,1]) {
        const id = b.id + '-' + role
        const run = data.runs?.[id], complete = data.complete?.[id]
        if (validDay(complete)) out.complete[id] = complete
        if (run && validDay(run.day) && Array.isArray(run.marks) &&
          run.marks.length < keysFor(b,role).length && run.marks.every(m => ['retry','self','typed'].includes(m)))
          out.runs[id] = {day:run.day, marks:run.marks, helped:run.helped === true}
      }
    }
    if (typeof data.last==='string' && Object.hasOwn(out.runs,data.last)) out.last = data.last
    return out
  }
  // A helped response stays due. Retrying on the same day can clear a
  // retry, but cannot earn multiple spaced intervals or postpone a review.
  function rate(data, key, day, mark) {
    const prev = data.cards[key]
    if (mark === 'retry') data.cards[key] = {day, stage:0}
    else if (!prev || due(prev) <= day)
      data.cards[key] = {day, stage:Math.min((prev?.stage || 0) + 1, intervals.length - 1)}
    return data.cards[key]
  }
  function queue(data, day) {
    return Object.keys(data.cards).filter(k => due(data.cards[k]) <= day)
      .sort((a,b) => due(data.cards[a]).localeCompare(due(data.cards[b])) || data.cards[a].stage - data.cards[b].stage)
  }
  const words = t => t.normalize('NFKC').replace(/[’‘]/gu,"'").match(/[\p{L}\p{N}]+(?:'[\p{L}]+)*/gu) || []
  function tokens(text, lang) {
    const lower = text.normalize('NFKC').toLowerCase()
    if (lang === 'es') return words(lower)
    const expanded = lower.replace(/[’‘]/gu,"'").replace(/\bwon't\b/g,'will not')
      .replace(/\b(can't|cannot)\b/g,'can not').replace(/\bshan't\b/g,'shall not')
      .replace(/\b(is|are|was|were|do|does|did|have|has|had|would|could|should|must|need)n't\b/g,'$1 not')
      .replace(/\bi'm\b/g,'i am').replace(/\b(we|you|they)'re\b/g,'$1 are')
      .replace(/\b(i|we|you|they)'ve\b/g,'$1 have').replace(/\b(i|we|you|they|he|she|it)'ll\b/g,'$1 will')
      // Expand ambiguous contractions only in the frames taught here.
      .replace(/\b(he|she|it|who|that)'s(?=\s+(?:been\b|managed a team\b|received the samples\b))/g,'$1 has')
      .replace(/\b(i|we|you|they|he|she|it)'d(?=\s+(?:like|prefer|rather|call|have)\b)/g,'$1 would')
      .replace(/\b(i|we|you|they|he|she|it)'d(?=\s+(?:waited|tested)\b)/g,'$1 had')
      .replace(/\b(he|she|it|that|what|who|when|where|there|here)'s\b/g,'$1 is')
    return words(expanded)
  }
  // Word alignment for a useful first difference, not a free-form language grade.
  function align(expected, actual) {
    const table = Array.from({length:expected.length + 1}, () => new Uint16Array(actual.length + 1))
    for (let i = 0; i <= expected.length; i++) table[i][0] = i
    for (let j = 0; j <= actual.length; j++) table[0][j] = j
    for (let i = 1; i <= expected.length; i++) for (let j = 1; j <= actual.length; j++)
      table[i][j] = expected[i-1] === actual[j-1] ? table[i-1][j-1]
        : 1 + Math.min(table[i-1][j],table[i][j-1],table[i-1][j-1])
    let i = expected.length, j = actual.length
    const edits = []
    while (i || j) {
      if (i && j && expected[i-1] === actual[j-1]) { i--; j--; continue }
      const prev = table[i][j] - 1
      if (i && j && table[i-1][j-1] === prev) edits.push({want:expected[--i], got:actual[--j], at:j})
      else if (i && table[i-1][j] === prev) edits.push({want:expected[--i], at:j})
      else edits.push({got:actual[--j], at:j})
    }
    return edits.reverse()
  }
  function compare(turn, input) {
    const actual = tokens(String(input).slice(0,320),turn.lang)
    if (!actual.length) return {empty:true, note:'先写一句，或切到「开口说」自己对照。'}
    const best = turn.accept.map(text => ({text, edits:align(tokens(text,turn.lang),actual)}))
      .sort((a,b) => a.edits.length - b.edits.length)[0]
    if (!best.edits.length) return {ok:true, text:best.text,
      note:turn.lang === 'es' && /[¿¡]/.test(best.text) && !/[¿¡]/.test(input) ? '写西语时，别忘了句首的 ¿ 或 ¡。' : ''}
    const {want,got,at} = best.edits[0]
    const plain = word => word.normalize('NFD').replace(/\p{M}/gu,'')
    let note = '和示范的说法不同。可以换个说法再试，也可以直接对照。'
    if (turn.lang === 'es' && want && got && plain(want) === plain(got)) {
      note = (want.includes('ñ') !== got.includes('ñ') ? 'ñ 和 n 是不同的字母。' : '留意重音或分音符号。') +
        '对照一下 ' + got + ' 和 ' + want + '。'
    } else if (best.edits.length <= 3) {
      const second = best.edits[1]
      if (second && ((want && want === second.got) || (got && got === second.want))) {
        note = '词序可能不同。看看「' + (want || got) + '」放在哪里。'
      } else if (!got) note = '对照示范，' + (at ? '「' + actual[at-1] + '」后面' : '开头') + '还少了「' + want + '」。'
      else if (!want) note = '示范里没有「' + got + '」，试试去掉它。'
      else note = '对照示范，这里用「' + want + '」，你写的是「' + got + '」。'
    }
    return {ok:false, note, text:best.text}
  }
  // Treat only lesson-specific, authored times and quantities as equivalent.
  // Punctuation may be optional, but a negative sign or a percent sign
  // would change the fact that the speaker is conveying.
  function compareForms(turn,input,forms) {
    if (!forms) return compare(turn,input)
    const source=String(input).normalize('NFKC')
    if (/[−+-]\s*\d|\d\s*%/u.test(source)) {
      return {ok:false,text:turn.text,note:'再看一下数字旁的符号。这里需要原来的时间或数量。'}
    }
    const normalize=text=>forms.reduce((v,[rx,w])=>v.replace(rx,w),text.normalize('NFKC'))
    const accept=turn.accept.map(normalize)
    const result=compare({...turn,accept},normalize(source))
    if (result.text) result.text=turn.accept[accept.indexOf(result.text)]
    return result
  }
  return {validDay, validCard, empty, parse, due, queue, rate, keysFor, compare, compareForms, words, tokens}
})()
if (typeof module !== 'undefined') module.exports = SceneStudy
