// Fixed, explainable checks only. The draft stays in this dialog.
function inspectDraft(text) {
  const patterns = [
    [/\b(he|she|it)\s+(are|am)\b/gi, '$1 is', '第三人称单数在一般现在时用 is。', 0],
    [/\b(we|you|they)\s+(is|am)\b/gi, '$1 are', 'we、you 和 they 搭配 are。', 0],
    [/\bI\s+(are|is)\b/gi, 'I am', 'I 搭配 am。', 0],
    [/\b(he|she|it)\s+don['’]t\b/gi, "$1 doesn't", '第三人称单数用 doesn’t，后接动词原形。', 0],
    [/\b(he|she|it)\s+go\s+to\b/gi, '$1 goes to', '若描述日常习惯，第三人称单数用 goes。', 0],
    [
      /\b(did|didn['’]t|does|doesn['’]t|can|could|should|will|must)\s+(went|goes|gone)\b/gi,
      '$1 go',
      '助动词或情态动词之后用动词原形。',
      2,
    ],
    [
      /\b(did|didn['’]t|does|doesn['’]t|can|could|should|will|must)\s+(ate|eats|eaten)\b/gi,
      '$1 eat',
      '这里的实义动词用原形 eat。',
      2,
    ],
    [/\b(has|have|had)\s+went\b/gi, '$1 gone', '完成时需要过去分词 gone。', 4],
    [/\b(has|have|had)\s+ate\b/gi, '$1 eaten', 'eat 的过去分词是 eaten。', 4],
    [/\b(we|you|they)\s+was\b/gi, '$1 were', '一般过去时中 we、you、they 搭配 were。', 2],
    [/\b(i)\b/g, 'I', '人称代词 I 要大写。', null],
  ]
  const results = []
  for (const [re, sub, tip, id] of patterns) {
    for (const m of text.matchAll(re)) {
      results.push({ at: m.index, before: m[0], after: m[0].replace(re, sub), tip, id })
    }
  }
  return results.sort((a, b) => a.at - b.at)
}
function workshop() {
  box(
    '章意老师 · 离线自查',
    guide(2) +
      info('本机规则检查主谓搭配、部分动词形式和代词 I。草稿仅在本页使用，关闭后清除。') +
      '<label>英文草稿<textarea id="draft" rows="5" maxlength="3000" placeholder="She likes rain."></textarea></label>' +
      btn('试用例句', 'sampleDraft()', 'soft') +
      btn('检查草稿', 'checkDraft()', 'primary') +
      '<div id="checks" aria-live="polite"></div>' +
      btn('返回学伴', 'tutorMenu()'),
  )
}
function sampleDraft() {
  if ($('#draft').value.trim()) return notice('先清空草稿再试用例句')
  $('#draft').value = "She don't like rain. We have went to the island."
  checkDraft()
}
function checkDraft() {
  const text = $('#draft').value,
    results = inspectDraft(text),
    words = text.match(/[A-Za-z]+(?:['’][a-z]+)*/gi) || []
  $('#checks').innerHTML = !words.length
    ? info('请输入英文句子。')
    : info(words.length + ' 词 · ' + results.length + ' 处建议。规则覆盖有限，请结合上下文判断。') +
      results
        .slice(0, 10)
        .map(
          (x, i) =>
            '<article><h3>' +
            esc(x.before) +
            ' → ' +
            esc(x.after) +
            '</h3>' +
            info(x.tip) +
            btn('采用这条建议', 'applyDraft(' + i + ')', 'soft') +
            '</article>',
        )
        .join('') +
      (results.length > 10 ? info('先显示前 10 条建议，修改后会重新检查。') : '')
}
function applyDraft(i) {
  const el = $('#draft'),
    x = inspectDraft(el.value)[i]
  if (x) el.setRangeText(x.after, x.at, x.at + x.before.length, 'end')
  checkDraft()
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'draft') $('#checks').replaceChildren()
})
