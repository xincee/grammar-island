// A tiny, deterministic grammar for the island stage. All selectable sentences and consequences
// live together. Only a bounded bit mask of viewed endings is part of the learner profile.
const IslandStudio = (() => {
  const titles = ['漂来的包裹', '码头寻物', '信号旗升起时', '灯塔值班室']
  const skills = ['谁递给谁', '物品在哪里', '过去、现在与将来', '条件与结果']
  const badges = ['邮船', '贝壳盒', '信号旗', '晴雨灯']
  const paths = [100, 117, 2, 10]
  const parcels = [
    ['map', '地图', '俊毅要去寻宝，地图在丹妮老师手上。'],
    ['apple', '苹果', '丹妮老师还没吃早饭，俊毅带了一只苹果。'],
    ['kite', '风筝', '风来了！丹妮老师把风筝带给等在岸边的俊毅。'],
    ['book', '书', '俊毅忘带课本，丹妮老师借他一本。'],
    ['pencil', '铅笔', '丹妮老师正在画航线，俊毅帮她拿铅笔。'],
    ['ticket', '船票', '班级要出发了，丹妮老师给俊毅发船票。'],
    ['key', '钥匙', '俊毅来办入住，丹妮老师负责交接钥匙。'],
    ['pass', '通行证', '丹妮老师要登船，俊毅负责发放通行证。'],
    ['note', '便条', '交班时，丹妮老师要把留言交给俊毅。'],
  ]
  const cargo = [
    [['shell', '贝壳'], ['ball', '球'], '收好海滩上的玩具和宝贝。'],
    [['pencil', '铅笔'], ['ruler', '尺子'], '整理班级的美术用品。'],
    [['key', '钥匙'], ['ticket', '船票'], '按约定的位置交接物品。'],
  ]
  const locations = [
    ['in', '里面'],
    ['on', '上面'],
    ['under', '下面'],
  ]
  const times = [
    ['raised', 'yesterday', '昨天', '已经升起了', 'raised 是 raise 的过去式，事情已经发生。'],
    ['is raising', 'right now', '现在', '正在升起', 'is raising 表示动作正在进行。'],
    ['will raise', 'tomorrow', '明天', '将会升起', 'will 后接原形 raise，表示将要做的事。'],
  ]
  const flags = [
    ['red', '红'],
    ['blue', '蓝'],
    ['yellow', '黄'],
  ]
  const pair = (age, k) => [flags[age], flags[(age + 1) % 3]][k]
  const flag = (color) => color[1] + '旗'
  const describe = (sub) => (sub === 'She' ? '丹妮老师' : '俊毅')
  const validID = (id) => Number.isInteger(id) && id >= 0 && id < 36
  const names = ['丹妮老师', '俊毅']
  const objective = (m, a, b) => a === m.want[0] && b === m.want[1]
  function mission(id) {
    if (!validID(id)) throw RangeError('Unknown story')
    const age = Math.floor(id / 12),
      i = id % 3,
      k = Math.floor(id / 3) % 4
    const m = { id, age, k, i, title: titles[k], skill: skills[k], badge: badges[k], topic: paths[k] }
    if (k === 0) {
      const [noun, thing, context] = parcels[age * 3 + i]
      const sender = i === 1 ? 1 : 0
      return {
        ...m,
        noun,
        thing,
        context,
        task: '让' + names[sender] + '把' + thing + '递给' + names[1 - sender] + '。',
        parts: ['', ' gives ', ' the ' + noun + '.'],
        labels: ['谁递出去？', '递给谁？'],
        choices: [
          ['She', 'He', 'Her', 'Him'],
          ['her', 'him', 'she', 'he'],
        ],
        want: [sender, 1 - sender],
        hint: 'gives 在这里表示“递给”。she 指丹妮老师，he 指俊毅。递出去的人放在 gives 前面，用 She 或 He。收到东西的人放在 gives 后面，用 her 或 him。',
      }
    }
    if (k === 1) {
      const items = cargo[age].slice(0, 2)
      const what = (i + age) % 2,
        where = (i + age) % 3
      return {
        ...m,
        items,
        context: cargo[age][2],
        task: '把' + items[what][1] + '放在箱子' + locations[where][1] + '。',
        parts: ['Put the ', ' ', ' the box.'],
        labels: ['移动哪样物品？', '放在什么位置？'],
        choices: [items.map((x) => x[0]), locations.map((x) => x[0])],
        want: [what, where],
        hint:
          'Put 是“放”。' +
          items.map((x) => x[0] + ' 是' + x[1]).join('，') +
          '。先说物品，再用 in 表示在里面，on 表示在上面，under 表示在下面。例句里省略了听指令的“你”。',
      }
    }
    if (k === 2) {
      const when = [1, 0, 2][(i + age) % 3],
        color = (i + age) % 2
      return {
        ...m,
        topic: [2, 1, 3][when],
        context: [
          '沙滩运动会要用旗子做信号。',
          '学校帆船队需要一条训练记录。',
          '你在核对码头的值班日志。',
        ][age],
        task: '告诉大家，俊毅' + times[when][2] + times[when][3] + flag(pair(age, color)) + '。',
        parts: ['He ', ' the ', ' flag.'],
        labels: ['动作发生在什么时候？', '升起哪面旗？'],
        choices: [times.map((x) => x[0]), [0, 1].map((n) => pair(age, n)[0])],
        want: [when, color],
        hint:
          pair(age, 0)[0] +
          ' 是' +
          pair(age, 0)[1] +
          '色，' +
          pair(age, 1)[0] +
          ' 是' +
          pair(age, 1)[1] +
          '色。raised 说已经发生的事，is raising 说正在做的事，will raise 说接下来会做的事。再看清旗子的颜色。',
      }
    }
    const condition = (i + age) % 2,
      color = i === 2 ? 0 : 1
    return {
      ...m,
      context: [
        '给海边的游戏定一条天气规则。',
        '为运动会写一条旗语指令。',
        '为码头值班员写一条天气指令。',
      ][age],
      task: '如果' + (condition ? '不下雨' : '下雨') + '，我们就升起' + flag(pair(age, color)) + '。',
      parts: ['', ' it rains, we will raise the ', ' flag.'],
      labels: ['什么情况下行动？', '升起哪面旗？'],
      choices: [['If', 'Unless'], [0, 1].map((n) => pair(age, n)[0])],
      want: [condition, color],
      hint:
        pair(age, 0)[0] +
        ' 是' +
        pair(age, 0)[1] +
        '色，' +
        pair(age, 1)[0] +
        ' 是' +
        pair(age, 1)[1] +
        '色。If it rains 表示“如果下雨”。Unless it rains 在这里相当于 If it does not rain，表示“如果不下雨”。条件部分用 rains，主句用 will raise。',
    }
  }
  function direct(m, a, b) {
    if (!m.choices[0][a] || !m.choices[1][b] || ![a, b].every(Number.isInteger))
      throw RangeError('Choose both words')
    const parts = [m.parts[0], m.choices[0][a], m.parts[1], m.choices[1][b], m.parts[2]]
    const line = parts.join('')
    const result = { line, parts, match: objective(m, a, b), valid: true, a, b }
    if (m.k === 0) {
      const wrong = (note, bad) => ({ ...result, valid: false, bad, note })
      if (a >= 2)
        return wrong(
          '先找递出' +
            m.thing +
            '的人。这个人是句子的主语。表示“她”做事写 She，表示“他”做事写 He。这两种写法都叫主格。',
          0,
        )
      if (b >= 2)
        return wrong(
          'gives 后面是收到' + m.thing + '的人。这里用宾格，表示“她”写 her，表示“他”写 him。',
          1,
        )
      if (a === b)
        return wrong(
          '你选了同一个人。给自己要用 herself 或 himself。这一幕需要把' + m.thing + '递给另一个人。',
          1,
        )
      const actor = describe(parts[1])
      return {
        ...result,
        bit: 1 << a,
        headline: names[b] + '收到了' + m.thing + '。',
        note:
          actor +
          '递出' +
          m.thing +
          '，所以主语是 ' +
          parts[1] +
          '。这是代词的主格。' +
          names[b] +
          '收到' +
          m.thing +
          '，这里用宾格 ' +
          parts[3] +
          '。',
        prop: m.noun,
      }
    }
    const bit = 1 << (a * m.choices[1].length + b)
    if (m.k === 1) {
      return {
        ...result,
        bit,
        prop: m.items[a][0],
        headline: m.items[a][1] + '在箱子' + locations[b][1] + '。',
        note:
          'the ' +
          m.items[a][0] +
          ' 是要移动的' +
          m.items[a][1] +
          '，' +
          locations[b][0] +
          ' the box 决定它和箱子的位置关系。',
      }
    }
    const color = pair(m.age, b)
    if (m.k === 2) {
      const full = line.slice(0, -1) + ' ' + times[a][1] + '.'
      return {
        ...result,
        line: full,
        parts: [...parts.slice(0, 4), ' flag ' + times[a][1] + '.'],
        bit,
        color: color[0],
        headline: '俊毅' + times[a][2] + times[a][3] + flag(color) + '。',
        note: times[a][4] + ' 这里配上 ' + times[a][1] + '（' + times[a][2] + '），把时间说得更清楚。',
      }
    }
    return {
      ...result,
      bit,
      color: color[0],
      headline: (a ? '不下雨' : '下雨') + '时升起' + flag(color) + '。',
      note:
        (a ? 'Unless it rains 在这里是“如果不下雨”。' : 'If it rains 是“如果下雨”。') +
        ' 这台灯塔只执行这一条规则。条件不满足时，旗子保持原位。',
    }
  }
  function endings(m) {
    return m.choices[0]
      .flatMap((_, a) => m.choices[1].map((__, b) => direct(m, a, b)))
      .filter((x) => x.valid)
  }
  function outcome(m) {
    return direct(m, ...m.want)
  }
  function progress(films = {}, age = 0) {
    const scripts = Array.from({ length: 12 }, (_, i) => mission(age * 12 + i))
    const done = scripts.map((m) => !!((films?.[m.id] || 0) & outcome(m).bit))
    const counts = titles.map((_, k) => done.slice(3 * k, 3 * k + 3).filter(Boolean).length)
    const next = done.indexOf(false)
    return {
      scripts,
      done,
      counts,
      total: done.filter(Boolean).length,
      next: next < 0 ? null : scripts[next].id,
    }
  }
  function valid(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).length > 36)
      return false
    return Object.entries(data).every(([key, mask]) => {
      if (
        !validID(Number(key)) ||
        String(Number(key)) !== key ||
        !Number.isSafeInteger(mask) ||
        mask < 1 ||
        mask > 63
      )
        return false
      return mask <= (1 << [2, 6, 6, 4][Math.floor(+key / 3) % 4]) - 1
    })
  }
  function combine(a = {}, b = {}) {
    const out = { ...a }
    for (const [id, mask] of Object.entries(b)) out[id] = (out[id] || 0) | mask
    return out
  }
  const track = (x) =>
    'take-' +
    x.line
      .toLowerCase()
      .replace(/[^a-z]+/g, '-')
      .replace(/-$/, '') +
    '.m4a'
  return { titles, badges, skills, mission, direct, endings, outcome, progress, valid, combine, track }
})()
if (typeof module !== 'undefined') module.exports = IslandStudio
