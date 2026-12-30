// One script for both roles, audio generation and the learner's practice queue.
// Keep the authored lines intact. Never use a learner's text as speech input.
const SceneBook = (() => {
  const female = new Set(('Mia|Ella|Nina|Judy|Emily|Grandma|Susan|Meg|Rita|Lily|Tina|Ruby|Jane|Sophie|Alice|Lisa|Kate|Nora|Kelly|Vicky|Molly|Karen|Julie|Joy|Tessa|Ms Luo|Ms Qin|Nina|Iris|Ivy|Fiona|Tracy|Gina|Hazel|Emma|Olivia|Rachel|Helen|Laura|Ann|Diana|Sarah|Amanda|Ms Reed|Monica|Eva|Jenny|Ana|Nora|Elsa|Paula|Inés|Vera|Teresa|Alicia|Rocío|Nuria|Marina|Pilar|Lola|Noemí|Bea|Raquel|Lorena|Carla|Begoña').split('|'))
  function script(unit) {
    const {lines, blanks, title, scene} = unit.talk
    const lang = unit.path === 'spanish' ? 'es' : 'en'
    const roles = [...new Set(lines.map(([who]) => who))]
    const turns = lines.map(([who, prompt, zh], i) => {
      const gap = blanks.find(b => b.line === i)
      const fill = a => prompt.replace('___', a).replace(/ (?=[’'])/g, '')
      // Some blanks accept a full subject + verb when answered in isolation.
      const accept = gap ? gap.accept.map(fill).filter(t => !/\b(I I|She she)\b/i.test(t)) : [prompt]
      const src = 'scene-' + unit.id + '-' + i + '.m4a'
      return {who, i, role: roles.indexOf(who), prompt, zh, gap, text: accept[0], accept, src, lang, key: unit.id + '-' + i}
    })
    return {id: unit.id, title, scene, roles, turns, lang, path: unit.path}
  }
  function tasks(units) {
    const out = {}
    for (const unit of units) {
      const {turns, roles, lang} = script(unit)
      for (const {who, text, role, src} of turns) {
        const woman = female.has(who)
        const other = role && woman === female.has(roles[0])
        const voice = lang === 'es' ? (woman ? 'ef_dora' : other ? 'em_santa' : 'em_alex')
          : woman ? (other ? 'af_sarah' : 'af_heart') : 'am_michael'
        const speed = {primary: .86, middle: .92, senior: .98, adult: .96, spanish: .9}[unit.path]
        out[src] = [text, voice, speed, lang === 'es' ? 'es' : 'en-us']
      }
    }
    return out
  }
  return {script, tasks}
})()
if (typeof module !== 'undefined') module.exports = SceneBook
