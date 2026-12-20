// Offline controlled English. Build a small dictionary of meaningful alternatives per scene,
// and accept only whole utterances. Unknown text is never graded or kept in a profile.
const IslandInk = ((studio) => {
  const labels = {
    hint: '看过提示',
    match: '第一次就对上了',
    actor: '谁把东西交给谁',
    subject: '谁来做这件事',
    recipient: '谁收到东西',
    article: '物品前的小词',
    verb: '动作怎么写',
    item: '移动哪件物品',
    place: '放在哪儿',
    time: '动作发生的时间',
    color: '旗子的颜色',
    rule: '什么天气才升旗',
  }
  const kinds = [
    ['actor', 'subject', 'recipient', 'article', 'verb'],
    ['item', 'place', 'article'],
    ['time', 'color', 'verb', 'article'],
    ['color', 'rule', 'verb', 'article'],
  ]
  const index = (age, k) => age * 4 + k
  const stop = () => ({
    kind: 'unknown',
    title: '这句暂时演不了',
    note: '这不代表你写错了。小岛只能读懂本幕约定的短句。试试下面的句式，或查看线索。',
  })
  const prompt = (m, x) => {
    if (m.k === 0)
      return (x.a ? '俊毅' : '丹妮老师') + '把' + m.thing + '递给' + (x.a ? '丹妮老师' : '俊毅') + '。'
    if (m.k === 1) return '把' + m.items[x.a][1] + '放在箱子' + ['里面', '上面', '下面'][x.b] + '。'
    if (m.k === 2) return x.headline
    return (
      '如果' +
      (x.a ? '不' : '') +
      '下雨，我们就升起' +
      { red: '红', blue: '蓝', yellow: '黄' }[x.color] +
      '旗。'
    )
  }
  function hints(m, x) {
    const names =
      m.k === 0
        ? '丹妮是 she，俊毅是 he。动词 give 表示给。' + m.thing + '是 ' + m.noun + '。'
        : m.k === 1
          ? m.items.map((v) => v[1] + '是 ' + v[0]).join('，') + '。箱子是 box。'
          : '升旗可以说 raise the flag。红色是 red，蓝色是 blue，黄色是 yellow。'
    const frames = [
      '___ gives ___ the ' + (m.noun || '') + '.',
      'Put the ___ ___ the box.',
      'He ___ the ___ flag ___.',
      '___ it rains, we will raise the ___ flag.',
    ]
    return [names, frames[m.k], x.line]
  }
  const brief = [
    '用 he、she 等代词和 give 的一般现在时写。',
    '用 Put 开头，也可以直接描述物品的位置。',
    '用 He 开头，写清时间和旗子的颜色。',
    '用 If 或 Unless 写出条件，用 we will 写出行动。',
  ]
  const clean = (value) =>
    typeof value === 'string' && value.length <= 180
      ? value
          .normalize('NFKC')
          .trim()
          .toLowerCase()
          .replace(/[’‘]/g, "'")
          .replace(/[。.!！]$/, '')
          .replace(/\s+/g, ' ')
          .trim()
      : ''
  const each = (list, fn) => list.forEach(fn)
  const articles = (word) => ['the ' + word, (/^[aeiou]/.test(word) ? 'an ' : 'a ') + word]
  const colors = { red: '红旗', blue: '蓝旗', yellow: '黄旗' }
  const cache = new Map()
  function lines(m) {
    if (cache.has(m.id)) return cache.get(m.id)
    const dictionary = new Map()
    const add = (s, x) => {
      if (dictionary.has(s) && dictionary.get(s).bit !== x.bit) throw Error('Ambiguous cue')
      dictionary.set(s, x)
    }
    for (const x of studio.endings(m)) {
      add(clean(x.line), x)
      if (m.k === 0) {
        const sub = x.a ? 'he' : 'she',
          obj = x.b ? 'him' : 'her'
        for (const noun of articles(m.noun))
          for (const v of ['gives', 'hands', 'passes']) {
            add(sub + ' ' + v + ' ' + obj + ' ' + noun, x)
            add(sub + ' ' + v + ' ' + noun + ' to ' + obj, x)
          }
      } else if (m.k === 1) {
        for (const n of articles(x.prop))
          for (const prep of [
            ['in', 'inside', 'inside of'],
            ['on', 'on top of'],
            ['under', 'beneath', 'underneath'],
          ][x.b]) {
            const part = prep + ' the box'
            for (const start of ['put ', 'place ', 'please put ', 'please place ']) {
              add(start + n + ' ' + part, x)
              add(start + n + ' ' + part + ' please', x)
              add(start + n + ' ' + part + ', please', x)
              if (x.b === 0) add(start + n + ' into the box', x)
            }
            add(n + ' is ' + part, x)
          }
      } else if (m.k === 2) {
        const times = [['yesterday'], ['right now', 'now', 'at the moment'], ['tomorrow']][x.a]
        for (const n of articles(x.color + ' flag'))
          for (const verb of [
            ['he raised'],
            ['he is raising', "he's raising"],
            ['he will raise', "he'll raise", 'he is going to raise', "he's going to raise"],
          ][x.a]) {
            const base = verb + ' ' + n
            for (const time of times) {
              add(base + ' ' + time, x)
              add(time + ', ' + base, x)
              add(time + ' ' + base, x)
            }
            if (x.a === 1) add(base, x)
          }
      } else {
        const parts = x.a
          ? [
              'unless it rains',
              'if it does not rain',
              "if it doesn't rain",
              'if it is not raining',
              "if it isn't raining",
              "if it's not raining",
            ]
          : ['if it rains', 'if it is raining', "if it's raining"]
        for (const n of articles(x.color + ' flag'))
          for (const opening of ['we will raise ', "we'll raise "])
            for (const clause of parts) {
              const then = opening + n
              add(clause + ', ' + then, x)
              add(clause + ' ' + then, x)
              add(then + ' ' + clause, x)
              add(then + ', ' + clause, x)
            }
      }
    }
    cache.set(m.id, dictionary)
    return dictionary
  }
  function diagnose(m, text) {
    const issue = (code, note, word) => ({ kind: 'repair', code, title: labels[code], note, word })
    const article = () =>
      issue('article', '说到这一件具体的东西，可以在名词前加 the。再看看你写的名词前面。')
    const verb = (message, word) => issue('verb', message, word)
    let v
    if (m.k === 0) {
      if ((v = /^(her|him) (?:gives?|hands?|passes?) /.exec(text)))
        return issue(
          'subject',
          '先找递东西的人。这个人在句中当主语，代词要用主格。' +
            (v[1] === 'her' ? '她做事，开头用 She。' : '他做事，开头用 He。'),
          v[1],
        )
      if ((v = /^(he|she) (give|hand|pass) /.exec(text)))
        return verb(
          '说他或她平常做的事，动词要相应变化。试试 ' +
            { give: 'gives', hand: 'hands', pass: 'passes' }[v[2]] +
            '。',
          v[2],
        )
      if ((v = /^(he|she) (?:gives|hands|passes) (?:.*? to )?(he|she)(?: |$)/.exec(text)))
        return issue(
          'recipient',
          '收到东西的人在这里作宾语，代词用宾格。' +
            (v[2] === 'he' ? '给他要写 him。' : '给她要写 her。'),
          v[2],
        )
      if (
        /^(he (?:gives|hands|passes) (?:.*? to )?him|she (?:gives|hands|passes) (?:.*? to )?her)(?: |$)/.test(
          text,
        )
      )
        return issue('actor', '这幕只有丹妮和俊毅，递出去的人和收到的人不同。请再看一次方向。')
      if (
        text.endsWith(' ' + m.noun) &&
        /^(he|she) (gives|hands|passes) (her|him) /.test(text) &&
        !/(?: the | a | an )/.test(text)
      )
        return article()
    }
    if (
      m.k === 1 &&
      (/^(?:please )?(?:put|place) (?:ball|shell|ruler|key|pencil|ticket) /.test(text) ||
        / (?:in|on|under|inside) box$/.test(text))
    )
      return article()
    if (m.k === 2) {
      const forms = [
        [/^he (?:is |'s )?raising /, 1],
        [/^he raised /, 0],
        [/^he (?:will raise|is going to raise) /, 2],
      ]
      if (/^he raising /.test(text))
        return verb('正在升旗要在 raising 前加 is。He 是一个人，所以用 is。', 'raising')
      if (/^he (?:will|is going to) (?:raises|raising|raised) /.test(text))
        return verb('will 和 be going to 后面接动作原形 raise。')
      if (/^he is raise /.test(text))
        return verb('正在做的动作可以用 is raising。raise 去掉末尾的 e，再加 ing。', 'raise')
      const action = forms.find(([re]) => re.test(text))
      if (action) {
        const when = [/ yesterday$/, /(?: now| at the moment)$/, / tomorrow$/].findIndex((re) =>
          re.test(text),
        )
        if (when >= 0 && when !== action[1])
          return issue(
            'time',
            '动作和句尾的时间没有对上。昨天用 raised，现在用 is raising，明天用 will raise。',
          )
        if (when < 0 && action[1] !== 1 && / flag$/.test(text))
          return {
            kind: 'unknown',
            title: '再告诉我是哪一天',
            note: '已经看出动作的时间方向。请在这幕里说清是昨天还是明天。',
          }
      }
    }
    if (m.k === 3) {
      if (/(?:^| )(?:if|unless) it (?:will rain|rain)(?:,| |$)/.test(text))
        return issue('rule', '这里是天气条件，it 后面用 rains。把 will 留给后面要做的事情。')
      if (/(?:^| )we will (?:raises|raised|raising) /.test(text))
        return verb('将要升起，will 后面用动词原形 raise。')
    }
    if (m.k >= 2 && / (?:raise|raised|raising) (?:blue|red|yellow) flag/.test(text)) return article()
    return stop()
  }
  function mismatch(m, x, y) {
    const a = x.a !== y.a
    if (m.k === 0)
      return [
        'actor',
        '你写出了一句通顺的英语，递东西的方向反了。先看句首说的是谁，再看谁收到了' + m.thing + '。',
      ]
    if (m.k === 1)
      return a
        ? ['item', '先看看箱子旁边是哪件东西。对照物品，再检查摆放位置。']
        : ['place', '物品选对了。对照箱子和物品的位置，试着只改表示位置的词。']
    if (m.k === 2 && a) return ['time', '你写出的时间让旗子处在另一个阶段。先分清昨天、现在、明天。']
    if (m.k === 3 && a) return ['rule', '让天空下雨，再换成晴天。你写的规则在哪种天气下会升旗？']
    return ['color', '动作对上了。你写的是' + colors[x.color] + '，这次需要' + colors[y.color] + '。']
  }
  function read(m, goal, value) {
    const t = clean(value)
    if (!t || !/^[a-z ,']+$/.test(t)) return stop()
    const x = lines(m).get(t.replace(/ *, */g, ', '))
    if (!x) return diagnose(m, t)
    if (goal.bit === x.bit)
      return { kind: 'match', title: '小岛照着你的话演对了', note: x.note, code: 'match', take: x }
    const [code, note] = mismatch(m, x, goal)
    return { kind: 'other', title: '这句能演，故事变了', note, code, take: x }
  }
  // Store only the scene, outcome number, first signal and completion. A guided attempt
  // cannot become a first-try success after reload or a two-device conflict.
  const isMap = (o) => !!o && typeof o === 'object' && !Array.isArray(o)
  const days = (log) => Object.keys(log || {}).sort()
  const dayValid = (d) =>
    /^(?:19|20|21)\d\d-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().slice(0, 10) === d
  const shift = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10)
  const limit = 14
  function valid(map) {
    if (!isMap(map)) return false
    for (const [key, log] of Object.entries(map)) {
      if (!/^(?:[0-9]|1[01])$/.test(key) || !isMap(log) || days(log).length > limit) return false
      for (const [d, row] of Object.entries(log)) {
        if (!dayValid(d) || !isMap(row) || Object.keys(row).sort().join(',') !== 'done,first,goal,id')
          return false
        const { id, goal, first, done } = row
        if (!Number.isInteger(id) || id < 0 || id > 35 || Math.floor(id / 3) !== Number(key))
          return false
        const m = studio.mission(id)
        if (
          !studio.endings(m).some((x) => x.bit === goal) ||
          !['hint', 'match', ...kinds[m.k]].includes(first) ||
          typeof done !== 'boolean' ||
          (first === 'match' && !done)
        )
          return false
      }
    }
    return true
  }
  function choose(a, b) {
    if (!a || !b) return { ...(a || b) }
    // Tie-break divergent offline scripts without mixing two different prompts.
    if (a.id !== b.id || a.goal !== b.goal)
      return { ...(a.id * 64 + a.goal < b.id * 64 + b.goal ? a : b) }
    const priority = (code) => (code === 'match' ? 'z' : code === 'hint' ? 'y' : code)
    return {
      id: a.id,
      goal: a.goal,
      done: a.done || b.done,
      first: priority(a.first) <= priority(b.first) ? a.first : b.first,
    }
  }
  function combine(a = {}, b = {}) {
    const result = {}
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const both = {}
      for (const d of days({ ...a[k], ...b[k] }).slice(-limit)) both[d] = choose(a[k]?.[d], b[k]?.[d])
      result[k] = both
    }
    return result
  }
  function focus(map, age, k, day) {
    const key = index(age, k),
      log = map?.[key] || {}
    const ordered = days(log)
      .filter((d) => d <= day)
      .reverse()
    const lastDay = ordered[0],
      previous = log[lastDay]
    const onDay = log[day]
    let streak = 0
    for (const d of ordered) {
      if (log[d].first !== 'match') break
      streak++
    }
    const gap = [1, 1, 3, 7, 14][Math.min(4, streak)]
    const due = previous ? (!previous.done && lastDay === day ? day : shift(lastDay, gap)) : day
    const ready = due <= day
    const next = key * 3 + (previous ? (previous.id + 1) % 3 : 0)
    const m = studio.mission(onDay?.id ?? next)
    const ends = studio.endings(m)
    const goal = onDay
      ? ends.find((x) => x.bit === onDay.goal)
      : previous
        ? ends[(ends.findIndex((x) => x.bit === previous.goal) + [1, 1, 5, 3][k]) % ends.length]
        : ends[(ends.findIndex((x) => x.match) + 1) % ends.length]
    return { key, k, m, goal, ready, day, due, previous, lastDay, onDay, streak, gap }
  }
  function mark(map, task, code) {
    const { m, goal, key, day, ready } = task
    if (!ready || map?.[key]?.[day]?.done) return map
    const row = {
      id: m.id,
      goal: goal.bit,
      first: map?.[key]?.[day]?.first || code,
      done: code === 'match',
    }
    return combine(map, { [key]: { [day]: row } })
  }
  function queue(map, age, day) {
    const all = studio.titles.map((_, k) => focus(map, age, k, day))
    const score = (f) =>
      f.onDay && !f.onDay.done ? 0 : f.previous && f.previous.first !== 'match' ? 1 : f.previous ? 2 : 3
    const next = all
      .filter((f) => f.ready)
      .sort((a, b) => score(a) - score(b) || a.due.localeCompare(b.due) || a.k - b.k)[0]
    return { all, next, done: all.filter((x) => x.onDay?.done).length }
  }
  function weekly(map, start, end) {
    const total = { solo: 0, revised: 0, guided: 0 }
    for (const log of Object.values(map || {})) {
      for (const day of days(log)) {
        const row = log[day]
        if (day < start || day > end || !row.done) continue
        total[row.first === 'match' ? 'solo' : row.first === 'hint' ? 'guided' : 'revised']++
      }
    }
    return total
  }
  function evidence(map, key, today) {
    const log = map?.[key] || {}
    const finished = days(log).filter((day) => day <= today && log[day].done)
    const goals = new Set(
      finished.filter((day) => log[day].first === 'match').map((day) => log[day].goal),
    )
    return { written: finished.length > 0, transfer: goals.size >= 2 }
  }
  return {
    weekly,
    evidence,
    read,
    lines,
    labels,
    prompt,
    hints,
    brief,
    clean,
    valid,
    combine,
    focus,
    mark,
    queue,
  }
})(typeof module !== 'undefined' ? require('./screenplay.js') : IslandStudio)
if (typeof module !== 'undefined') module.exports = IslandInk
