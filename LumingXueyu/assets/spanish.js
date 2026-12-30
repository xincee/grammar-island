// 学英语 / 学西班牙语。西语知识点用 500 至 799 的编号，内容在 spanish-data.js。
// 档案里 lang 是当前语种，没有就是英语；es 是西语自己的今日计划和优先级别。没选过西语的档案不会多出这两项。
const spanish = (() => {
  const data = typeof require === 'function' ? require('./spanish-data.js') : spanishData
  const isSpanish = (id) => id >= 500 && id < 800
  const lessons = data.map(({ id, level, head, choice }) => ({ id, level, v: [...head, ...choice[0]] }))
  const each = (fn) => Object.fromEntries(data.map((x) => [x.id, fn(x)]))
  const second = each((x) => x.choice[1]),
    bank = each((x) => x.choice.slice(2, 8).map((q) => q.join('|'))),
    extra = each((x) => x.choice.slice(8).map((q) => q.join('|')))

  // 写答案题的判分，规矩见内容稿的《格式说明》：少写 ¿ ¡ 只提醒；漏重音按每题的 accent 决定；ñ 写成 n 算错。
  const plain = (s) => s.normalize('NFC').replace(/[áéíóúü]/g, (c) => 'aeiouu'['áéíóúü'.indexOf(c)])
  const norm = (s) =>
    s
      .normalize('NFKC')
      .toLowerCase()
      .normalize('NFC')
      .replace(/[¿?¡!.,;:"“”«»()…]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  function grade(x, typed) {
    const t = norm(typed),
      wrong = Object.entries(x.wrong).find(([w]) => norm(w) === t)
    if (wrong) return { ok: false, why: wrong[1] }
    const accept = x.accept.map((a) => [a, norm(a)])
    const marks = (a) =>
      (/¿/.test(a) && !/¿/.test(typed)) || (/¡/.test(a) && !/¡/.test(typed)) ? '前面还要有倒过来的 ¿ 或 ¡。' : ''
    const same = accept.find(([, a]) => a === t)
    if (same) return { ok: true, remind: x.accept.some((a) => /[¿¡]/.test(a)) ? marks(same[0]) : '' }
    const enye = (s) => plain(s).replace(/ñ/g, 'n')
    for (const [a, na] of accept) {
      if (plain(na) !== plain(t)) continue
      const A = na.split(' '),
        T = t.split(' ')
      const miss = A.filter((w, i) => w !== T[i])
      // 只许漏，不许多写或写错位置
      const onlyMissing = A.every((w, i) => [...w].every((c, k) => T[i][k] === c || T[i][k] === plain(c)))
      if (!onlyMissing) return { ok: false, why: '重音符号多写了，或写错了位置。正确写法：' + a }
      if (miss.some((w) => x.accent.must.includes(w))) return { ok: false, why: '这里漏了重音符号，意思会变。正确写法：' + a }
      return { ok: true, remind: '算对。注意重音符号：' + miss.join('、') + '。' + marks(a) }
    }
    const n = accept.find(([, a]) => enye(a) === enye(t))
    if (n) return { ok: false, why: 'ñ 和 n 是两个不同的字母。正确写法：' + n[0] }
    return { ok: false, why: x.why }
  }
  const gradeWritten = (x, typed) => {
    const draft = String(typed ?? '')
    if (!norm(draft)) return { ok: false, empty: true, why: '' }
    const r = grade(x, draft)
    return r.ok ? { ...r, why: x.why } : r
  }
  return { data, lessons, isSpanish, second, bank, extra, grade, gradeWritten }
})()

if (typeof module !== 'undefined') module.exports = spanish
else {
  Object.assign(variants, spanish.second)
  Object.assign(questionBank, spanish.bank)
  for (const { id, choice, reasons, write, note } of spanish.data) {
    questionMore[id] = spanish.extra[id]
    questionWrite[id] = write
    lessonNotes[id] = note
    choice.forEach(([q, answer, a, b], n) => (choiceGuide[q] = { answer, reasons: { [a]: reasons[n][0], [b]: reasons[n][1] } }))
  }
}

// 「儿童探索」先不开放西语：题目还没按小学生挑过，写答案要打重音符号，发音两课没有录音也讲不清。
const langAllowed = () => !!u.age || staffAccount()
const nowLang = () => (u.lang === 'es' && langAllowed() ? 'es' : 'en')
const langNames = { en: '英语', es: '西班牙语' }
// 自建课记着自己是哪个语种的，没记的都是英语。
const langOf = (x) => (x.lang === 'es' || spanish.isSpanish(x.id) ? 'es' : 'en')
const tongue = (id) => langOf(get(id) || { id })
// 今日计划、日期和优先级别各语种一份。英语的仍在档案原来的位置。
const desk = () => (nowLang() === 'es' ? (u.es ??= { plan: [], date: '' }) : u)
const spanishStages = [...new Set(spanish.lessons.map((x) => x.v[1]))]
const inLang = (history) =>
  Object.fromEntries(Object.entries(history || {}).filter(([, e]) => (e.topic>=1000 ? langOf(u.custom.find(c=>c.id===e.topic)||{id:e.topic}) : spanish.isSpanish(e.topic) ? 'es' : 'en') === nowLang()))

function langPicker() {
  if (!langAllowed()) return u.age === 0 ? '<small>西班牙语先给初中以上用，「儿童探索」暂时没有。</small>' : ''
  return (
    '<div class="lang-pick" role="group" aria-label="学哪种语言">' +
    Object.entries(langNames)
      .map(([k, name]) => '<button aria-pressed="' + (nowLang() === k) + '" onclick="switchLang(\'' + k + '\')">学' + name + '</button>')
      .join('') +
    '</div>'
  )
}
async function switchLang(lang) {
  if (lang === nowLang()) return
  if (lang === 'es' && !langAllowed()) return
  const prior = englishPath()
  u.lang = lang
  all = visibleLessons()
  openLevels = undefined
  clearWorkRoute()
  restoreLanguagePlan(prior)
  await save()
  go(0)
  notice('现在学' + langNames[lang])
}
// The first launch can create a provisional primary plan before a route is
// chosen. A Spanish age selection must not turn that into an adult English plan.
// Remember the route of this exact English plan, leaving the profile unchanged.
function restoreLanguagePlan(prior) {
  const key = storageKey()+'|english-route'
  if (nowLang()==='es') {
    try { write(key,{path:prior,day:u.date,ids:u.plan}) } catch {}
  } else {
    let saved
    try { saved = read(key) } catch {}
    if (saved && saved.day === u.date && JSON.stringify(saved.ids)===JSON.stringify(u.plan) &&
        ['primary','middle','senior','adult'].includes(saved.path)) prior = saved.path
    if (prior !== englishPath() && u.date===today()) return replanEnglish()
  }
  freshPlan()
}
function replanEnglish() {
  const kept = (u.plan || []).filter(id=>all.some(x=>x.id===id) && finished(get(id)))
  plan()
  u.plan = [...new Set([...kept, ...u.plan])].slice(0,u.count)
}
// 换语种、换设备或隔天回来时，当前语种的计划可能是空的或过期的。
function freshPlan() {
  const ids = (desk().plan || []).filter((id) => all.some((x) => x.id === id))
  if (desk().date === today() && ids.length) desk().plan = ids
  else plan()
}

// 题目带中文意思时显示成两行；英语题原样输出。
const said = (s) => {
  const [text, zh] = String(s ?? '').split('\n')
  return zh ? '<span lang="es">' + esc(text) + '</span><small class="meaning">' + esc(zh) + '</small>' : esc(s)
}
// 填好答案的整句。有的西语题没有空，答案接在问题后面。
const solved = (v) => (v[4].includes('___') ? said(filled(v)) : esc(v[4]) + ' <b>' + esc(v[5]) + '</b>')
const meaningOf = (id) =>
  tongue(id) === 'es' ? (lessonNotes[id]?.examples || []).find(([s]) => s === example(id))?.[1] || '' : ''
const exampleLine = (id) => {
  const zh = meaningOf(id)
  return zh ? said(example(id) + '\n' + zh) + sayButton(example(id)) : esc(example(id))
}

// 点字母时不让输入框失去焦点，手机键盘就不会收起。
const spanishKeys = () =>
  '<div class="accent-keys" aria-label="西语字母">' +
  [...'áéíóúñü¿¡'].map((c) => '<button type="button" class="soft" data-key="' + c + '" lang="es">' + c + '</button>').join('') +
  '</div>'
function bindSpanishKeys(input) {
  dlg.querySelectorAll('.accent-keys button').forEach((b) => {
    b.onpointerdown = b.onmousedown = (e) => e.preventDefault()
    b.onclick = () => {
      input.focus()
      input.setRangeText(b.dataset.key, input.selectionStart, input.selectionEnd, 'end')
      input.dispatchEvent(new Event('input'))
    }
  })
}

// 内置课程已有例句和对照音频。其他西语内容只使用已安装的本机声音。
const deviceVoice = () =>
  window.speechSynthesis?.getVoices().find((v) => v.localService && /^es([-_]|$)/i.test(v.lang))
const canSaySpanish = () => (window.IslandVoice?.speaksSpanish ? !!IslandVoice.speaksSpanish() : !!deviceVoice())
const sayButton = (text) =>
  canSaySpanish()
    ? '<button type="button" class="link say" data-say="' + esc(text) + '" onclick="saySpanish(this.dataset.say)" aria-label="听这一句">' + icon('play') + '听</button>'
    : ''
let sayingSpanish = false
function hushSpanish() {
  if (!sayingSpanish) return
  sayingSpanish = false
  if (window.IslandVoice?.hush) IslandVoice.hush()
  else window.speechSynthesis?.cancel()
}
function saySpanish(text) {
  sayingSpanish = true
  if (window.IslandVoice?.speaksSpanish) return IslandVoice.saySpanish(text)
  const voice = deviceVoice()
  if (!voice) return
  speechSynthesis.cancel()
  const line = new SpeechSynthesisUtterance(text)
  line.voice = voice
  line.lang = voice.lang
  line.rate = 0.9
  speechSynthesis.speak(line)
}
// 浏览器的语音清单要先问一次才会准备好。
if (typeof window !== 'undefined') window.speechSynthesis?.getVoices()
