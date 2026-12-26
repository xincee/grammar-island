// Same profile contract for cloud sync and offline migration.
// Callers supply the existing domain validators and the appropriate error adapter.
function ProfileRules({check, str, json, IslandMastery, IslandInk, IslandStudio, IslandMail, IslandCove, EchoScenes, IslandTrail, ReadProgress, LensProgress, BayProgress, DraftDesk, spanish}) {
  const sets = typeof module!=='undefined' ? require('./lesson-bank.js') : LessonBank
  const starts = typeof module!=='undefined' ? require('./start-map.js') : RouteStart
  const confidence = typeof module!=='undefined' ? require('./confidence.js') : Confidence
  const fields =
    'name coins done days marks count mode custom confidence starts items wins plan date age mute attempts right errors food adopt dress listened seals home review exams history focusLevel placement intro subjectLab objectLab echo trail reader lens bay edit radio letters films takes cove rescue goal lang es'.split(
      ' ',
    )
  // 档案上限 60 万字：node full-profile.cjs 造出的最坏情况是 38.5 万字。请求另加外层，再宽一成。
  function validate(x) {
    check(
      x && Object.keys(x).every((k) => fields.includes(k) || k === 'id') && json(x).length < 600000,
      '档案格式错误',
      400,
    )
    check(x.lang === undefined || ['en', 'es'].includes(x.lang), '语种无效', 400)
    if (x.es !== undefined)
      check(
        x.es &&
          typeof x.es === 'object' &&
          !Array.isArray(x.es) &&
          Object.keys(x.es).every((k) => ['plan', 'date', 'focusLevel'].includes(k)) &&
          Array.isArray(x.es.plan ?? []) &&
          (x.es.plan ?? []).length <= 500 &&
          (x.es.plan ?? []).every((i) => Number.isSafeInteger(i) && i >= 0) &&
          /^(\d{4}-\d{2}-\d{2})?$/.test(x.es.date ?? '') &&
          ['', 'A1', 'A2', 'B1', 'B2'].includes(x.es.focusLevel ?? ''),
        '西语计划无效',
        400,
      )
    if (x.starts !== undefined) check(starts.valid(x.starts),'起点小测记录无效',400)
    if (x.confidence !== undefined) check(confidence.valid(x.confidence),'自评或讲题记录无效',400)
    if (x.edit !== undefined) check(DraftDesk.valid(x.edit),'校对记录无效',400)
    if (x.echo !== undefined) check(EchoScenes.valid(x.echo),'听辨记录无效',400)
    if (x.trail !== undefined) check(IslandTrail.valid(x.trail,x.days),'学习足迹无效',400)
    if (x.reader !== undefined) check(ReadProgress.valid(x.reader),'听读记录无效',400)
    if (x.lens !== undefined) check(LensProgress.valid(x.lens),'读句记录无效',400)
    if (x.bay !== undefined) check(BayProgress.valid(x.bay),'会话记录无效',400)
    if (x.cove !== undefined)
      check(
        (x.home === undefined || Array.isArray(x.home)) && IslandCove.valid(x.cove, x.home),
        '请检查家园摆件',
        400,
      )
    if (x.takes !== undefined) check(IslandInk.valid(x.takes), '台词记录无效', 400)
    if (x.films !== undefined) check(IslandStudio.valid(x.films), '剧本记录无效', 400)
    if (x.letters !== undefined) check(IslandMail.valid(x.letters, x.radio), '回信进度无效', 400)
    if (x.radio !== undefined)
      check(
        x.radio &&
          typeof x.radio === 'object' &&
          !Array.isArray(x.radio) &&
          Object.entries(x.radio).every(([i, n]) => /^[0-3]$/.test(i) && [1, 2].includes(n)),
        '电台进度无效',
        400,
      )
    for (let k of ['done', 'days', 'marks', 'errors'])
      check(
        x[k] && typeof x[k] === 'object' && Object.keys(x[k]).every((n) => /^[0-9-]+$/.test(n)),
        '记录无效',
        400,
      )
    for (let k of ['items', 'plan', 'seals', 'home'])
      check(Array.isArray(x[k] ?? []) && (x[k] ?? []).every(Number.isSafeInteger), '记录无效', 400)
    check(
      Array.isArray(x.custom) &&
        x.custom.every(sets.personal) &&
        new Set(x.custom.map(item=>item.id)).size===x.custom.length,
      '自定义课程无效',
      400,
    )
    for (let k of ['coins', 'wins', 'right', 'attempts', 'food', 'listened', 'age', 'count'])
      check(Number.isSafeInteger(x[k] ?? 0) && (x[k] ?? 0) >= 0, '数值无效', 400)
    check(
      (x.age ?? 0) <= 2 &&
        Array.isArray(x.plan) &&
        x.plan.length <= 500 &&
        x.plan.every((i) => i >= 0) &&
        Array.isArray(x.items) &&
        x.items.every((i) => [1, 2].includes(i)) &&
        new Set(x.items).size === x.items.length &&
        (x.adopt === undefined || typeof x.adopt === 'boolean') &&
        (x.adopt || (!x.items.length && !x.food)) &&
        (!x.dress || x.items.includes(x.dress)) &&
        Array.isArray(x.home ?? []) &&
        (x.home ?? []).every((i) => Number.isInteger(i) && i >= 0 && i < 4) &&
        new Set(x.home || []).size === (x.home || []).length &&
        [0, 1, 2].includes(x.dress ?? 0),
      '档案字段错误',
      400,
    )
    check(['', 'A1', 'A2', 'B1', 'B2'].includes(x.focusLevel ?? ''), '级别无效', 400)
    check(
      x.goal === undefined || (Number.isInteger(x.goal) && x.goal >= 1 && x.goal <= 7),
      '每周目标无效',
      400,
    )
    if (x.rescue !== undefined) {
      const mask=x.rescue
      check(Number.isInteger(mask) && mask>=0 && mask<64 &&
        (!mask || x.adopt===true) &&
        (!(mask & 12) || ((mask & 3) && x.food>=3)) &&
        (!(mask & 48) || ((mask & 12) && x.food>=8)), '救援旅程记录无效',400)
    }
    for (const lab of [x.subjectLab,x.objectLab]) {
      if (lab === undefined) continue
      check(lab && typeof lab === 'object' && !Array.isArray(lab) &&
        Object.keys(lab).length === 4 && Number.isSafeInteger(lab.round) && lab.round > 0 &&
        lab.round < 1000000000 &&
        [lab.done,lab.missed,lab.reviewed].every(v=>Number.isInteger(v) && v>=0 && v<=255) &&
        (lab.reviewed & lab.missed) === lab.reviewed && (!lab.reviewed || lab.done === 255),
        '观察课进度无效',400)
    }
    if (x.intro !== undefined)
      check(
        x.intro &&
          typeof x.intro === 'object' &&
          !Array.isArray(x.intro) &&
          Object.entries(x.intro).every(
            ([k, v]) =>
              /^[0-5]$/.test(k) &&
              v &&
              typeof v.passed === 'boolean' &&
              typeof v.miss === 'string' &&
              (!v.miss || /^\d{1,10}(-\d{1,10}){3}$/.test(v.miss)) &&
              Object.keys(v).length === 2,
          ),
        '入门进度无效',
        400,
      )
    if (x.placement)
      check(
        Array.isArray(x.placement.scores) &&
          x.placement.scores.length === 4 &&
          x.placement.scores.every((n) => Number.isInteger(n) && n >= 0 && n <= 3) &&
          /^\d{4}-\d{2}-\d{2}$/.test(x.placement.day),
        '小测记录无效',
        400,
      )
    const entries = Object.entries(x.history ?? {})
    check(
      entries.length <= 600 &&
        entries.every(
          ([k, v]) =>
            /^[0-9]{1,16}(-[0-9]{1,12}){0,3}$/.test(k) &&
            typeof v.day === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(v.day) &&
            Number.isSafeInteger(v.topic) &&
            typeof v.correct === 'boolean' &&
            ['lesson', 'exam', 'review', 'practicePK', 'homework', 'video'].includes(v.source) &&
            (v.at === undefined || (Number.isSafeInteger(v.at) && v.at > 0)) &&
            (v.topic>=1000 && typeof v.qid==='string' && /^q[0-9a-f]{16}$/.test(v.qid)
              ? (v.correct
                ? v.choice===undefined && v.variant===undefined && v.edition===undefined
                : [6,7].includes(v.choice) && v.edition===1 && typeof v.variant==='boolean')
              : (v.qid === undefined || (v.choice !== undefined && /^(?:[ckta][01]|m1?\d|x\d{1,2})$/.test(v.qid))) &&
                (v.choice === undefined
                  ? v.variant === undefined && v.edition === undefined
                  : !v.correct &&
                    v.edition === 1 &&
                    typeof v.variant === 'boolean' &&
                    ([6, 7].includes(v.choice) || (v.choice === 0 && v.source === 'practicePK')) &&
                    ((v.topic >= 0 && v.topic < 12) || (v.topic >= 100 && v.topic < 160) || spanish.isSpanish(v.topic)))),
        ),
      '周报记录格式错误',
      400,
    )
    check(IslandMastery.valid(x.review), '复习记录格式错误', 400)
    str(x.name, 20)
  }
  return validate
}
if(typeof module!=='undefined')module.exports=ProfileRules
