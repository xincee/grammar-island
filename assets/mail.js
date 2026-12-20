// A reply contains only a prompt number and outcome. Never persist the sentence.
const IslandMail = (() => {
  const outcomes = ['hint', 'guided', 'solo']
  const validDay = (d) =>
    typeof d === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().slice(0, 10) === d
  const shift = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10)
  const exact = (v, keys) =>
    v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k))
  function valid(letters, radio) {
    return (
      !!letters &&
      typeof letters === 'object' &&
      !Array.isArray(letters) &&
      Object.entries(letters).every(
        ([k, card]) =>
          /^[0-3]$/.test(k) &&
          radio?.[k] === 2 &&
          exact(card, ['start', 'log']) &&
          (card.start === null || validDay(card.start)) &&
          card.log &&
          typeof card.log === 'object' &&
          !Array.isArray(card.log) &&
          Object.keys(card.log).length <= 32 &&
          Object.entries(card.log).every(
            ([d, row]) =>
              validDay(d) &&
              (!card.start || d > card.start) &&
              exact(row, ['id', 'result']) &&
              Number.isInteger(row.id) &&
              row.id >= 0 &&
              row.id < 9 &&
              outcomes.includes(row.result),
          ),
      )
    )
  }
  const blank = () => ({ start: null, log: {} })
  function combine(a, b) {
    if (!a) return structuredClone(b || blank())
    if (!b) return structuredClone(a)
    const start = a.start && b.start ? [a.start, b.start].sort()[0] : null
    const log = {}
    for (const d of [...new Set([...Object.keys(a.log), ...Object.keys(b.log)])].sort()) {
      const x = a.log[d],
        y = b.log[d]
      if (!x || !y) {
        log[d] = { ...(x || y) }
        continue
      }
      // If two devices recorded help on a day, never promote that day to independent.
      const result = x.result === y.result ? x.result : 'guided'
      const id =
        x.result === 'hint' && y.result !== 'hint'
          ? y.id
          : y.result === 'hint' && x.result !== 'hint'
            ? x.id
            : Math.min(x.id, y.id)
      log[d] = { id, result }
    }
    const keys = Object.keys(log)
    if (keys.length > 32) {
      const solo = new Set(keys.filter((d) => log[d].result === 'solo').slice(0, 3))
      for (const day of keys) if (!solo.has(day) && Object.keys(log).length > 32) delete log[day]
    }
    return { start, log }
  }
  function overview(card, age, today) {
    const { start, log } = card || blank()
    let due = start ? shift(start, 1) : null
    const stamps = []
    let latest
    for (const d of Object.keys(log).sort()) {
      if (d > today || (due && d < due) || stamps.length === 3) continue
      const row = log[d]
      latest = row
      if (row.result === 'solo' && !stamps.some((s) => s.id === row.id)) {
        stamps.push({ ...row, day: d })
        due = shift(d, stamps.length === 1 ? 3 : 7)
      } else if (row.result === 'hint' && d === today) due = d
      else due = shift(d, 1)
    }
    const complete = stamps.length === 3
    const choices = [0, 1, 2].map((i) => age * 3 + i).filter((i) => !stamps.some((s) => s.id === i))
    const id = log[today]?.id ?? choices.find((i) => i !== latest?.id) ?? choices[0]
    return {
      id,
      due: complete ? null : due || today,
      ready: !complete && (!due || due <= today),
      complete,
      stamps,
      entry: log[today],
    }
  }
  function answer(card, age, today, id, success) {
    const s = overview(card, age, today)
    if (!s.ready || s.id !== id) return card
    const result = success ? (s.entry ? 'guided' : 'solo') : 'hint'
    const change = { start: card?.start || null, log: { [today]: { id, result } } }
    return combine(card, change)
  }
  function weekly(letters, start, end) {
    const totals = { solo: 0, guided: 0 }
    for (const card of Object.values(letters || {})) {
      for (const [day, row] of Object.entries(card.log))
        if (day >= start && day <= end && row.result !== 'hint') totals[row.result]++
    }
    return totals
  }
  return { valid, combine, overview, answer, weekly }
})()
if (typeof module !== 'undefined') module.exports = IslandMail
