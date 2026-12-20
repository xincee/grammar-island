// There are six places on the beach. A prop may be in one place or in the cabinet.
const IslandCove = (() => {
  const things = [
    ['shell', '贝壳'],
    ['ball', '皮球'],
    ['lantern', '提灯'],
    ['flowerpot', '花盆'],
    ['boat', '帆船模型'],
    ['gift', '礼盒'],
  ]
  const colors = [
    ['red', '红桌'],
    ['blue', '蓝桌'],
  ]
  const where = [
    ['on', '上'],
    ['under', '下'],
    ['beside', '旁'],
  ]
  const plans = [4, 0, 2, 3, 1, 5]
  const position = (i) => [Math.floor(i / 3), i % 3]
  const open = (id, home = []) =>
    Number.isInteger(id) && id >= 0 && id < things.length && (id < 2 || home.includes(id - 2))
  const defaults = () => ({ places: [0, 5, -1, -1, -1, -1], light: 0, stamps: 0 })
  const safe = (profile) => profile.cove || defaults()
  function valid(data, home) {
    if (
      !data ||
      Array.isArray(data) ||
      typeof data !== 'object' ||
      Object.keys(data).sort().join(',') !== 'light,places,stamps'
    )
      return false
    const { places, light, stamps } = data
    if (
      ![0, 1, 2].includes(light) ||
      !Array.isArray(places) ||
      places.length !== 6 ||
      !Number.isInteger(stamps) ||
      stamps < 0 ||
      stamps > 63
    )
      return false
    const seen = new Set()
    return Array.from(places).every((n, i) => {
      if (!Number.isInteger(n) || n < -1 || n > 5 || ((n >= 0 || stamps & (1 << i)) && !open(i, home)))
        return false
      if (n === -1) return true
      if (seen.has(n)) return false
      seen.add(n)
      return true
    })
  }
  function command(id, slot) {
    const [color, prep] = position(slot)
    const link = where[prep][0] + ' the ' + colors[color][0] + ' table.'
    const target = colors[color][1] + where[prep][1]
    return {
      say: 'Put the ' + things[id][0] + ' ' + link,
      caption: 'The ' + things[id][0] + ' is ' + link,
      name: things[id][1] + '在' + target + '。',
      task: '把' + things[id][1] + '放在' + target + '。',
    }
  }
  function parse(text, home = []) {
    const plain =
      typeof text === 'string' && text.length <= 110
        ? text
            .normalize('NFKC')
            .toLowerCase()
            .trim()
            .replace(/[.!。]$/, '')
            .replace(/\s+/g, ' ')
            .trim()
        : ''
    const part =
      /^(?:please )?(?:put|place|move) the ([a-z]+) (on|on top of|under|beneath|beside|next to|by) the (red|blue) table(?:,? please)?$/.exec(
        plain,
      )
    if (!part)
      return {
        message:
          '还听不懂这条指令。试试 Put the … on / under / beside the … table. 也可以用下面的词卡。',
      }
    const id = things.findIndex((t) => t[0] === part[1])
    if (id < 0) return { message: '家园里暂时找不到这件物品。看看下方已经解锁的摆件。' }
    if (!open(id, home)) return { message: things[id][1] + '还没解锁，先去建造对应的建筑。' }
    const relation = { on: 0, 'on top of': 0, under: 1, beneath: 1, beside: 2, 'next to': 2, by: 2 }[
      part[2]
    ]
    return { id, slot: (part[3] === 'red' ? 0 : 3) + relation }
  }
  function move(data, home, id, slot) {
    if (!open(id, home) || !Number.isInteger(slot) || slot < -1 || slot > 5)
      throw Error('这件摆设还不能移动')
    const places = data.places.slice()
    const prior = places[id],
      occupied = slot === -1 ? -1 : places.indexOf(slot)
    if (occupied >= 0 && occupied !== id) places[occupied] = prior
    places[id] = slot
    const stamps = data.stamps | (plans[id] === slot ? 1 << id : 0)
    return { ...data, places, stamps }
  }
  function combine(base, local, remote, home = []) {
    const prior = base || defaults(),
      x = local || prior,
      y = remote || prior
    const merged = {
      places: Array(6).fill(-1),
      light: x.light === prior.light ? y.light : x.light,
      stamps: 0,
    }
    const plan = things
      .map((thing, i) => {
        if (!open(i, home)) return null
        if ((x.stamps | y.stamps) & (1 << i)) merged.stamps |= 1 << i
        // Keep a remotely moved object, then merge unrelated device edits. Any displaced
        // object stays in its owner's cabinet; a failed building purchase cannot unlock it.
        const changed = y.places[i] !== prior.places[i]
        return {
          i,
          slot: changed ? y.places[i] : x.places[i],
          priority: changed ? 0 : x.places[i] !== prior.places[i] ? 1 : 2,
        }
      })
      .filter(Boolean)
      .sort((a, b) => a.priority - b.priority || a.i - b.i)
    for (const { i, slot } of plan)
      if (slot >= 0 && !merged.places.includes(slot)) merged.places[i] = slot
    return merged
  }
  const stage = (food) => (food >= 8 ? 2 : food >= 3 ? 1 : 0)
  const stages = ['海豹宝宝', '小小探险家', '海岛守护者']
  return {
    things,
    colors,
    where,
    plans,
    position,
    open,
    defaults,
    safe,
    valid,
    command,
    parse,
    move,
    combine,
    stage,
    stages,
  }
})()
if (typeof module !== 'undefined') module.exports = IslandCove
