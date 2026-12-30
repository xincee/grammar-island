// 首页：现在的单元和一个按钮，五位老师，接下来的单元。还有课程页和整页的外壳。
const statusCounts = () => {
  const counts = [0, 0, 0, 0]
  for (const x of all) counts[statusOf(x.id)]++
  return counts
}
const stateTag = (n) => '<span class="state-tag s' + n + '">' + IslandMastery.labels[n] + '</span>'
const statusStrip = (counts) =>
  '<div class="state-strip">' +
  [2, 1, 3, 0]
    .map((n) => '<div class="s' + n + '"><b>' + counts[n] + '</b><small>' + IslandMastery.labels[n] + '</small></div>')
    .join('') +
  '</div>'
const workCount = () =>
  account?.role === 'student' && pendingWork.owner === account.id ? pendingWork.count : 0
const nextLesson = () => DayVoyage.readDay().next

// ---- 整页和形象，首页、课程页、单元里的页都用 ----
// 返回时做什么；null 表示现在是导航里的页面，不是整页。
let insideBack = null
function hushPage(release=false) {
  SceneRoom.stop()
  FilmPlayer.suspend()
  stopReader(release)
  stopBayStory()
  main.querySelectorAll('audio, video').forEach((x) => x.pause())
}
function showPage(html, back) {
  closeBox()
  hushPage(true)
  insideBack = back || (() => go(page))
  document.body.classList.add('inside')
  main.innerHTML = '<div class="leaf">' + html + '</div>'
  window.scrollTo(0, 0)
  const head = main.querySelector('h1')
  if (head) {
    head.tabIndex = -1
    head.focus({ preventScroll: true })
  }
}
// 练习做完点「返回」：整页里做的回到那一页的上一层，别处做的关掉弹窗。
const stepBack = () => (insideBack ? insideBack() : go(page))
const pageTop = (left, right = '') =>
  '<div class="leaf-top"><button onclick="insideBack()" aria-label="返回">' +
  icon('next') +
  '</button><span>' +
  esc(left) +
  '</span><span>' +
  esc(right) +
  '</span></div>'
// 现成形象去掉圆底，下边切平，好站在卡片边上。
const cast = {
  梦颖: [0, '小鹿'],
  丹妮: [1, '狐狸'],
  章意: [2, '猫头鹰'],
  成斌: [3, '北极熊'],
  俊毅: [4, '小海豹'],
  老米: [5, '海獭'],
}
function artOf(name) {
  const [i, kind] = cast[name],
    svg =
      i === 4
        ? junyi()
        : i === 5
          ? miArt.replace(/<circle cx="80" cy="80" r="79"[^>]*\/>/, '').replace(/viewBox="[^"]*"/, 'viewBox="12 6 136 134"')
          : characterArt[i].replace(/<circle cx="60" cy="60" r="59"[^>]*\/>/, '').replace(/viewBox="[^"]*"/, 'viewBox="4 0 112 111"')
  return (
    '<span class="art" role="img" aria-label="' +
    kind +
    name +
    (i === 4 ? '' : '老师') +
    '">' +
    svg.replace(/ role="img"/, '').replace(/ aria-label="[^"]*"/, '').replace('<svg ', '<svg aria-hidden="true" ') +
    '</span>'
  )
}
const sayBox = (name, text) =>
  '<div class="stand">' + artOf(name) + '<div class="say"><b>' + name + (name === '俊毅' ? '' : '老师') + '</b><p>' + esc(text) + '</p></div></div>'
// 单元小图和底色由 units.js 给；还没画的退回带课老师。
const unitFace = (x) => x.pic || artOf('梦颖')

// ---- 课程页 ----
// 规则开头是“例句 中文”一对一对写的，拆成两行对着看；字一个不改、次序不变，拆不开的原样放。
function splitRule(text) {
  const parts = text.split(/(?<=[。？！])|(?<=[.?!])\s+(?![a-z.])/).filter((s) => s.trim()),
    pairs = [],
    rest = []
  for (const s of parts.map((s) => s.trim())) {
    if (/[\u4e00-\u9fff]/.test(s)) (pairs.length ? pairs.at(-1).zh : rest).push(s)
    else if (rest.length) return { pairs: [], rule: [text] }
    else pairs.push({ text: s, zh: [] })
  }
  const last = pairs.at(-1)
  if (last) {
    // 最后一组里，不带外文的第一句是在解释例句，后面的都是规则。
    const said = last.zh.length > 1 && !/[a-zà-ÿ]/i.test(last.zh[0]) && last.zh[0].length <= 20 ? 1 : 0
    rest.push(...last.zh.splice(said))
  }
  return { pairs, rule: rest }
}
// 两句对着看，只把不一样的词标出来。
function markApart(lines) {
  const words = lines.map((s) => s.toLowerCase().match(/[\p{L}’]+/gu) || [])
  return lines.map((s, n) => {
    const others = words.filter((_, k) => k !== n).flat(),
      same = (w) => others.some((o) => w.length > 2 && o.length > 2 && (o.startsWith(w) || w.startsWith(o)))
    let fresh = words[n].filter((w) => !others.includes(w))
    // 每个词都不一样时，like 和 likes 这样的算同一个词。
    if (fresh.length === words[n].length) fresh = fresh.filter((w) => !same(w))
    if (lines.length < 2 || fresh.length === words[n].length) return esc(s)
    return s.replace(/[\p{L}’]+|[^\p{L}’]+/gu, (w) => (fresh.includes(w.toLowerCase()) ? '<b>' + esc(w) + '</b>' : esc(w)))
  })
}
// 梦颖的话：单元里写好的一句提示；不在单元里的课，说学完能分清哪两句。
function lessonHint(id, unit) {
  const tip = unit?.tips?.[unit.lessons.indexOf(id)],
    pair = lessonNotes[id]?.compare?.[0]
  if (tip) return '这一课先看：' + tip.replace(/[。？！]$/, '') + '。'
  return pair ? '学完这一课，要能分清 ' + pair[0].replace(/[.]$/, '') + ' 和 ' + pair[1].replace(/[.]$/, '') + '。' : '先看例子，再看规则。'
}
function lessonPage(id) {
  const { v } = get(id),
    { from } = lesson,
    unit = routeUnits().find((x) => x.lessons.includes(id)),
    context = PairRoom.inline(unit,id),
    lang = tongue(id),
    { pairs, rule } = splitRule(v[2]),
    marked = markApart(pairs.map((x) => x.text)),
    own = '<p lang="' + lang + '">' + esc(example(id)) + '</p>' + (meaningOf(id) ? '<small>' + esc(meaningOf(id)) + '</small>' : '') + (lang === 'es' ? echoExampleButton(id,example(id)) : ''),
    shows = pairs.length
      ? pairs.map((x, n) => '<p lang="' + lang + '">' + marked[n] + '</p>' + (x.zh.length ? '<small>' + esc(x.zh.join('')) + '</small>' : '')).join('')
      : own,
    // “放在前面用……。放在后面用……。”这样正好两句短的，左右并排。
    tiles = rule.length === 2 && rule.every((s) => s.length <= 40) ? rule : [rule.join('')],
    shadow = unit?.say?.shadow
  return (
    pageTop(from?.label || (unit ? unit.title : '全部课程'), unit ? '第 ' + (unit.lessons.indexOf(id) + 1) + ' / ' + unit.lessons.length + ' 课' : get(id).level) +
    '<header class="leaf-head"><h1>' +
    esc(v[0]) +
    '</h1><small lang="' + (/[\u4e00-\u9fff]/.test(v[1]) ? 'zh-CN' : 'en') + '">' +
    esc(v[1]) +
    '</small></header>' +
    LessonResume.strip(id) +
    context +
    lensEntry(id) +
    (context ? '<details class="pg-hints"><summary>课本例句和规则</summary>' : '') +
    '<div>' +
    sayBox('梦颖', lessonHint(id, unit)) +
    '<div class="card show"><div>' +
    shows +
    '</div>' +
    artOf('俊毅') +
    '</div></div>' +
    (rule.length ? '<div class="rules' + (tiles.length > 1 ? ' two' : '') + '">' + tiles.map((s) => '<p>' + esc(s) + '</p>').join('') + '</div>' : '') +
    (context ? '</details>' : '') +
    // 老米只在有录音的课出现。
    (hasVoice(id)
      ? '<div class="read-along">' +
        artOf('老米') +
        '<div><b>老米老师</b><p lang="en">' +
        esc(example(id)) +
        '</p><p>' +
        esc(shadow?.id === id ? shadow.text : '听一遍，跟我读。') +
        '</p>' +
        btn('跟老米老师读这句', 'shadowLesson(' + id + ',true)', 'link') +
        '</div><button class="play" aria-label="播放例句" onclick="playLine(this)">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4l14 8-14 8z"/></svg></button><audio preload="none" src="a' +
        (u.age || 0) +
        '_' +
        id +
        '.m4a"></audio></div>'
      : pairs.length
        ? '<div class="card line">' + own + '</div>'
        : '') +
    (lang === 'en'
      ? '<div class="helps">' +
        btn('看不懂术语？查语法词典', 'glossary(' + id + ')', 'link') +
        ([0, 100].includes(id) ? btn('先弄懂主语、主格和宾格', 'resumeIntro(' + id + ')', 'link') : '') +
        '</div>'
      : '') +
    echoDoor(id) +
    lessonDetail(id) +
    (hasVideo(id) ? lessonMovie(id,v[0]) : '') +
    btn('学会了，去练习', 'quiz(' + id + ')', 'go') +
    (id>=1000 ? SetPractice.entry(id) : '') +
    SceneRoom.entry(unit,'lesson') +
    Coach.entry(id) +
    '<div class="small-ways">' +
    writeButton(id, 'link') +
    '<div id="sentence-offer"></div></div>'
  )
}
async function playLine(button) {
  PracticeSession.stop()
  const audio = button.parentElement.querySelector('audio'),
    show = () => {
      button.classList.toggle('on', !audio.paused)
      button.setAttribute('aria-label', audio.paused ? '播放例句' : '暂停')
    }
  audio.onplay = audio.onpause = audio.onended = show
  if (!audio.paused) return audio.pause()
  try {
    await audio.play()
  } catch {
    if (audio.isConnected) notice('没放出来，请再点一次')
  }
}

// ---- 下一件事 ----
// 自己在「调整计划」里挑过课，或选了随机推荐：先照自己的计划学，不照单元顺序。
function ownPlan(next=nextLesson(),step=unitNext()) {
  if (!next) return false
  if (u.done[next.id] || step?.kind==='lesson'&&step.id!==next.id) return true
  const left=DayVoyage.readDay().list.filter(x=>!DayVoyage.learned(x))
  const fresh=freshLessons()
  return left.some((x,n)=>fresh[n]!==x)
}
// 做完一课以后接着做什么：[按钮文字, 执行的代码]。
function onwardStep(id) {
  if (page === 5) {
    const k = Math.floor(id / 3),
      next = pending(k)[0]
    return next ? ['下一关', 'learn(' + next.id + ')'] : ['进入拼句关', 'chapter(' + k + ')']
  }
  const end=DayVoyage.follow(id)
  if(end)return end
  const step=unitNext(lesson.from === 'unit' ? unitNow() : undefined),next=nextLesson()
  if (step&&!ownPlan(next,step)) return [step.label, step.run]
  return next ? ['下一课 · ' + next.v[0], 'learn(' + next.id + ')'] : ['完成学习', 'stepBack()']
}
// 顺序固定：没交的作业，学了一半的课，到期的复习，单元里的下一件。
// [小字, 标题, 说明, 按钮, 执行的代码, 俊毅说的话]
function todayTask(home,day=DayVoyage.readDay()) {
  const work = workCount(),
    due = dueList(),
    next = day.next,
    bookmark = LessonResume.readPoint(),
    half = halfLesson()
  if (work) return ['先做这件事', '交老师的作业', '还有 ' + work + ' 题没交。', '去做作业', 'relations()', '先交作业，再学新的。']
  if (bookmark&&!bookmark.parked) return LessonResume.task(bookmark)
  if (half&&half.id!==bookmark?.id) return ['先做这件事', '接着学 · ' + half.v[0], '刚才学了一半，再对 1 道题今天就过关。', '接着学', 'learn(' + half.id + ",'unit');resumeLesson(" + half.id + ')', '还差 1 道题。']
  if (due.length > REVIEW_ROUND)
    return ['先做这件事', '复习 ' + due.length + ' 个知识点', '不用一次做完。先做 ' + REVIEW_ROUND + ' 个，约 ' + due.slice(0, REVIEW_ROUND).flatMap((x) => reviewSteps(x.id)).length + ' 道题。', '开始复习', 'reviewQueue()', '先做 ' + REVIEW_ROUND + ' 个就好。']
  if (due.length) return ['先做这件事', '复习 ' + due.length + ' 个知识点', '到日子了，看看还会不会。', '开始复习', 'reviewQueue()', '先复习，再学新的。']
  if(day.complete&&!staffAccount())return DayVoyage.arrived(day)
  if (next && ownPlan(next,home?.next)) {
    const review=!!u.done[next.id]
    return ['今天的计划', next.v[0], review?'先回想例句，再试一道题。':'先看例句，再试一道题。', review?'再练一遍':'开始学习', 'learn(' + next.id + ')', '按你的节奏来。']
  }
  if (home?.next) {
    const left=day.list.length-day.done.length
    const words=home.next.kind==='lesson'&&left?(day.done.length?'今天还剩 ':'今天先学 ')+left+' 课。':home.say
    return [routeNames[home.path] + '路线 · 第 ' + home.no + ' 单元', home.title, home.can, home.next.label, home.next.run, words]
  }
  // 小学路线学完就停在复习；自己另外挑了没学过的课时照常往下走。
  if (routeDone() && !(next && !u.done[next.id]))
    return ['小学路线', '今天的任务做完了', '小学路线的 ' + childOrder.length + ' 课都学过了，到日子再复习。', '去全部课程看看', 'go(1)', '新课都学过啦！']
  if (next) return ['今天的新课', '学新课 · ' + next.v[0], '先看讲解，再做两道题、拼一句话。', '开始学习', 'learn(' + next.id + ')', '先看例子，再做题。']
  // 主线都做完了，还想学的给一篇短文。「儿童探索」没有。
  if (u.age && nowLang() === 'en') return ['今天的新课', '今天的任务做完了', '还想练，可以做一篇短文填空。', '做一篇短文', 'clozeStart()', '今天学完啦！']
  return ['今天的新课', '今天的任务做完了', '明天再来，隔几天还会才算学会。', '看看我的进度', 'go(3)', '今天学完啦！']
}
// 五位老师各管一处。西语没有录音和对战，丹妮、成斌带的是单元里的对话和小测，老米不出现。
function crewRow(home) {
  const es = nowLang() === 'es',
    here = home && "unitOpen('" + home.id + "')",
    list = es
      ? [['梦颖', '语法课', 'mentor(0)'], here && ['丹妮', '对话', here], here && ['成斌', '小测', here], ['章意', '错题本', 'mentor(2)']]
      : [['梦颖', '语法课', 'mentor(0)'], ['丹妮', '听力屋', 'mentor(1)'], ['老米', '跟读屋', 'miPractice()'], ['成斌', '挑战赛', 'mentor(3)'], ['章意', '错题本', 'mentor(2)']]
  return (
    '<nav class="card staff-row" aria-label="老师">' +
    list
      .filter(Boolean)
      .map(([name, room, run]) => '<button data-who="' + name + '" onclick="' + run + '">' + artOf(name) + '<b>' + name + '</b><small>' + room + '</small></button>')
      .join('') +
    '</nav>'
  )
}
const dutyCard = (name, title, note, action, run) =>
  '<section class="duty">' + artOf(name) + '<div><h2>' + title + '</h2><p>' + note + '</p></div>' + btn(action + icon('next'), run, 'link') + '</section>'
function islandHome() {
  const home = unitHome(),
    day=DayVoyage.readDay(),
    [kicker, title, note, action, run, words, park] = todayTask(home,day),
    work = workCount(),
    due = dueList(),
    counts = statusCounts(),
    es = nowLang() === 'es',
    fresh = nowLang() === 'en' && !u.placement && !done().length && !staffAccount(),
    // 大卡片已经是这个单元时，下面从后一个列起；全学完了就不列。
    onUnit = !!home?.next && title === home.title,
    at = home ? home.list.findIndex((x) => x.id === home.id) + (onUnit ? 1 : 0) : 0,
    ahead = home ? home.list.slice(at, at + 4) : []
  const practical=PracticePath.home(), placement=StartView.shouldShow()
  const idle = [!work && account && '没有要交的作业', !due.length && '没有到期的课程复习'].filter(Boolean).join('，'),
    // 学过课、今天又没有复习的，可以混着练。
    mix = !due.length && u.age && !es && done().length
  return (
    '<div class="today-home">' +
    (es ? '<small class="trial-note">西班牙语 · 内容试用中 · AI 写、AI 查，没有老师看过</small>' : '') +
    roleHome() +
    (account?.role==='student'?'<div data-safety-slot>'+IslandSafety.entry(cache?.safety,true)+'</div>':'') +
    (cache.notice ? info(cache.notice) : '') +
    '<section class="today-now"><div class="sea">' +
    (day.complete && run==='DayVoyage.open()' ? DayVoyage.dusk() : HarborArt.banner(0)) +
    '<div class="boat">' +
    artOf('俊毅') +
    HarborArt.skiff().replace('<svg ', '<svg aria-hidden="true" ') +
    '</div><p class="say">' +
    esc(words).replace(/^(.{2,9}，)(.{2,9})$/, '$1<br>$2') +
    '</p></div><div class="now-in">' + DayVoyage.strip(day) + '<small>' +
    esc(kicker) +
    '</small><h1>' +
    esc(title) +
    '</h1><p>' +
    esc(note) +
    '</p>' +
    btn(esc(action), run, 'primary go') +
    (park ? btn('先按原计划学',park,'lesson-park link') : fresh ? btn(lensSymbol()+'第一次学？先看懂一句话', 'lensPrimer()', 'lens-first') : '') +
    '</div></section>' +
    (feedbackCount()?dutyCard('梦颖','老师反馈','还有 '+feedbackCount()+' 条作业建议没读。','看反馈','myFeedback()'):'') +
    (due.length&&run!=='reviewQueue()'
      ? dutyCard('章意', '今天要复习', due.length + ' 个：' + esc(due.slice(0, 3).map((x) => x.v[0]).join('、')) + (due.length > 3 ? ' 等' : ''), '复习', 'reviewQueue()')
      : '') +
    (es?'':'<div id="lab-reminder">'+labReminder()+'</div>') +
    (practical || (placement?PracticePath.first():'')) +
    FieldRoom.entry('home') +
    crewRow(home) +
    readerLink('home') +
    (es ? '' : bayLink()) +
    (idle || !account
      ? '<div class="card idle"><span>' + (account ? idle + '。' : (due.length ? '' : '没有到期的课程复习，') + '登录可收作业。') + '</span>' + (mix ? btn('混着练', 'mixMenu()', 'link') : '') + (account ? '' : btn('登录同步', 'cloud()', 'link')) + '</div>'
      : '') +
    (home
      ? '<div class="between"><h2>' + (!home.next ? '学过的单元' : !ahead.length ? '最后一个单元' : onUnit ? '接下来' : '学到这里') + '</h2>' + btn('全部 ' + home.count + ' 个单元', 'go(1)', 'link') + '</div>' +
        '<div class="unit-cards">' +
        (home.next ? ahead : home.list.slice(-4))
          .map(
            (x) =>
              '<button onclick="unitOpen(\'' + x.id + '\')"><span class="unit-pic" style="background:' + x.tint + '"><i>' + (x.done ? icon('check') + '<span class="hush">学完了 </span>' : '') + x.no + '</i>' + unitFace(x) + '</span><span class="tx"><b>' + esc(x.title) + '</b><small>' + esc(x.brief) + '</small></span></button>',
          )
          .join('') +
        '</div>'
      : '') +
    (placement && practical ? StartView.home() : '') +
    '<div class="card mine"><div class="between"><h2>我的进度</h2>' +
    btn('详情' + icon('next'), 'go(3)', 'link') +
    '</div><p class="tally">' +
    [2, 1, 3].map((n) => '<span class="s' + n + '">' + IslandMastery.labels[n] + ' <b>' + counts[n] + '</b></span>').join('') +
    '<span>连续学习 <b>' + streakDays() + '</b> 天</span>' +
    (u.goal ? '<span>本周 <b>' + weekDone() + ' / ' + u.goal + '</b> 天</span>' : '') +
    '</p>' +
    syncBadge() +
    btn('调整计划', 'settings()', 'link') +
    '</div></div>'
  )
}
// 不在今天主线上的功能都从这里进，一个也没有删。
function more() {
  const aiNote = '<small class="trial-note">1.0 的内容由 AI 写、AI 查，没有老师看过。</small>'
  // 小剧场、合作片场、家园、写信、入门课、对战和跟读都是给英语做的，西语下不放。
  if (nowLang() === 'es')
    return (
      '<div class="grid harbor-home more-page"><div class="stack"><section class="more-group"><h2 class="head">学习工具</h2><div class="more-tools">' +
      btn('学习起点小测', 'placementIntro()', 'soft') +
      btn('分级专项练习', 'examMenu()', 'soft') +
      '</div></section>' + readerLink() + echoDoor() + '<div class="teaching-team">' +
      teachers() +
      '</div>' + aiNote + '</div><aside class="stack">' +
      hub() +
      '</aside></div>'
    )
  const entry = basicHome(),
    ready = mailboxHome()
  const group = (name, body) => '<section class="more-group"><h2 class="head">' + name + '</h2>' + body + '</section>'
  return (
    '<div class="grid harbor-home more-page"><div class="stack">' +
    group(
      '学习工具',
      '<div class="more-tools">' +
        (entry || btn('零基础入门', 'resumeIntro()', 'soft')) +
        btn('学习起点小测', 'placementIntro()', 'soft') +
        btn('分级专项练习', 'examMenu()', 'soft') +
        btn('语法词典', 'glossary()', 'soft') +
        btn('听写训练', 'dictate()', 'soft') +
        '</div>',
    ) +
    readerLink() + echoDoor() + lensLink() + bayLink() + editingLink() +
    '<div class="teaching-team">' +
    teachers() +
    '<button class="mi-studio" onclick="miPractice()">' +
    miArt +
    '<span><b>老米老师 · 跟读屋</b><small>挑一句，轮流读，也可以录音对比</small></span>' +
    icon('next') +
    '</button></div>' +
    group(
      '小剧场和写信',
      '<div class="harbor-poster">' +
        harborBanner() +
        '</div>' +
        inkHome() +
        '<div class="more-tools">' +
        (ready ? '' : btn('海岛写信', 'postOffice()', 'soft')) +
        (crewLink(true) || '') +
        '</div>' +
        ready,
    ) +
    routeCard() +
    aiNote +
    '</div><aside class="stack">' +
    hub() +
    battle() +
    btn('真人对战、好友与赛季' + icon('next'), 'go(2)', 'soft') +
    pet() +
    '</aside></div>'
  )
}

function lessonMovie(id,title) {
  return FilmPlayer.view(id,title)
}
function moviePrompt(movie,id) {
  if(!FilmPlayer.allowed(movie))return
  const [, ,question,answer]=lessonChapters[id]
  const panel=movie.parentElement.querySelector('.movie-quiz')
  if(panel.dataset.extra && movie.paused && !movie.seeking)return
  delete panel.dataset.extra
  if(movie.currentTime<question || movie.currentTime>=answer){
    panel.querySelectorAll('audio').forEach(x=>x.pause())
    if(movie.currentTime>=answer && u.review?.[id]?.seen?.c0!==today()){
      IslandMastery.see(u,id,'c0',today())
      save()
    }
    panel.hidden=true
    if(movie.currentTime<question)movie.dataset.answered=''
    return
  }
  if(movie.currentTime<answer-2.5 || movie.dataset.answered || movie.seeking)return
  movie.dataset.answered='yes'
  movie.pause()
  FilmPlayer.question(movie)
  movieExercise(panel,questionByKey(id,'c0'))
}
function moviePractice(el,id) {
  const root=el.closest('.lesson-movie')
  const movie=root.querySelector('video')
  if(!FilmPlayer.allowed(movie))return
  movie.pause()
  FilmPlayer.question(movie)
  const panel=root.querySelector('.movie-quiz')
  panel.querySelectorAll('audio').forEach(x=>x.pause())
  panel.dataset.extra='1'
  const options=questionPool(id).filter(x=>x.q!=='c0')
  const fresh=options.filter(x=>u.review?.[id]?.seen?.[x.q]!==today())
  const item=shuffled(fresh.length?fresh:options)[0]
  if(item)movieExercise(panel,item)
}
function movieExercise(panel,item) {
  const {id,v,q}=item
  const owner=storageKey()
  const order=q==='c0'?[5,6,7].sort((a,b)=>v[a].toLowerCase().localeCompare(v[b].toLowerCase())):shuffled([5,6,7])
  panel.querySelectorAll('audio').forEach(x=>x.pause())
  panel.hidden=false
  panel.innerHTML='<b lang="en">'+esc(v[4])+'</b><div class="movie-nav">'+
    order.map(i=>btn(esc(v[i]),'','option')).join('')+
    '</div><div role="status">'+(u.review?.[id]?.seen?.[q]===today()?'今天已看过这题，重练不重复计入周报。':'只记录第一次选择，选错后可以重试。')+'</div>'
  const options=panel.querySelectorAll('button')
  let attempted=false,missed=false
  options.forEach((button,n)=>button.onclick=()=>{
    if(!panel.isConnected || storageKey()!==owner || !FilmPlayer.allowed(panel.closest('.lesson-movie')?.querySelector('video')))return
    const correct=order[n]===5
    if(!attempted && u.review?.[id]?.seen?.[q]!==today()){
      if(!correct){
        u.errors[id]=today()
        missed=true
      }
      if(correct)markDay()
      track(id,correct,'video',item,order[n],true)
      save()
    }
    attempted=true
    button.disabled=true
    if(correct){
      tone()
      options.forEach(x=>x.disabled=true)
      button.classList.add('correct-basic')
    }
    const note=panel.querySelector('[role=status]')
    note.textContent=(correct?'答对了！'+v[8]:'再读一遍，想想这句话要表达什么。')+
      (missed?' 首次错选已存入错题本。':'')
    if(correct&&q==='c0'){
      const line=document.createElement('p')
      line.lang='en'
      line.textContent=filled(v)
      note.append(line)
      note.insertAdjacentHTML('afterend',FilmPlayer.reply(item))
    }
    if(u.errors[id])note.appendChild(Object.assign(document.createElement('button'),{
      className:'link',textContent:'换题订正',onclick:()=>quiz(id)}))
  })
  panel.scrollIntoView({block:'nearest'})
}
