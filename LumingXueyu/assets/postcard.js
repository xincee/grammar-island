// Use only our own vector art and preset captions. No dates, names, identifiers or free text.
function homeCardSvg(profile, id) {
  const { places } = IslandCove.safe(profile)
  const has =
    Number.isInteger(id) && id >= 0 && id < 6 && places[id] >= 0 && IslandCove.open(id, profile.home)
  const pos = has ? IslandCove.position(places[id]) : null
  const noun = has ? 'The ' + IslandCove.things[id][0] + ' is' : 'This is'
  const rest = has
    ? IslandCove.where[pos[1]][0] + ' the ' + IslandCove.colors[pos[0]][0] + ' table.'
    : 'my island home.'
  const cn = has ? IslandCove.command(id, places[id]).name : '这是我的海岛小家。'
  const { rect, group, path, stroke, oval, sail, repeat } = HarborArt
  const image = CoveArt.main(profile)
    .replace(/^<svg[^>]*>/, '')
    .replace(/<\/svg>$/, '')
  const stripe = repeat(18, (i) =>
    group(40 * i - 13, 0, 1, path(i % 2 ? '#e98352' : '#168a8a', 'M0 14L12 0H33L21 14Z')),
  )
  const txt = (x, y, c, size, weight, value, props = '') =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    c +
    '" font-size="' +
    size +
    '" font-weight="' +
    weight +
    '" ' +
    props +
    '>' +
    value +
    '</text>'
  const logo = group(
    43,
    52,
    1,
    oval(0, 0, 26, 26, '#177f81') +
      path('#f6f5d0', 'M-1 -21L-18 3H-1ZM3 -16V3H15Z M-18 7H18L10 15H-11Z'),
  )
  const seal =
    group(
      598,
      791,
      1,
      '<g transform="rotate(10)">' +
        rect(-69, -90, 138, 180, '#ffe6ba', 3) +
        repeat(
          9,
          (i) => oval(-60 + 15 * i, -90, 4, 4, '#fff9e8') + oval(-60 + 15 * i, 90, 4, 4, '#fff9e8'),
        ) +
        repeat(
          12,
          (i) => oval(-69, -82 + 15 * i, 4, 4, '#fff9e8') + oval(69, -82 + 15 * i, 4, 4, '#fff9e8'),
        ) +
        rect(-58, -78, 116, 156, '#6bc8cc', 2) +
        oval(9, -23, 31, 31, '#fff2bc') +
        path('#1e91a7', 'M-58 17Q-32 7 -7 17Q22 27 58 12V78H-58Z') +
        sail(-3, 27, 1.08) +
        stroke('#fff3cc', 3, 'M-37 38H5M-7 45H32') +
        txt(-44, 69, '#fff9de', 17, 800, 'JUNYI', 'letter-spacing="4"') +
        '</g>',
    ) +
    stroke(
      '#295862',
      3,
      'M467 822Q486 809 508 819T554 818M472 834Q491 821 513 831T559 830M477 846Q496 833 518 843T564 842',
      'opacity=".62"',
    )
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1440" viewBox="0 0 720 960" role="img" class="postcard-preview" aria-label="' +
    cn +
    '"><style>.postcard-preview text{font-family:Arial,"PingFang SC","Microsoft YaHei",sans-serif}.postcard-preview .chew,.postcard-preview .fishArt,.postcard-preview .hearts{display:none}</style>' +
    rect(0, 0, 720, 960, '#fff9e8') +
    stripe +
    logo +
    txt(83, 61, '#164955', 29, 700, brand.zh) +
    txt(202, 60, '#287676', 19, 700, brand.en.toUpperCase(), 'letter-spacing="2"') +
    txt(674, 61, '#ae5e38', 21, 700, '俊毅的海边家园', 'text-anchor="end"') +
    group(0, 92, 1, image) +
    stroke('#e1caa5', 3, 'M30 655H690', 'stroke-dasharray="8 9"') +
    txt(40, 744, '#193f4f', 42, 700, noun) +
    txt(40, 802, '#087771', 42, 700, rest) +
    txt(42, 870, '#56716e', 28, 600, cn) +
    seal +
    group(0, 946, 1, stripe) +
    '</svg>'
  )
}
function covePostcard(id) {
  const state = IslandCove.safe(u)
  const choices = state.places
    .map((slot, k) => (slot >= 0 ? { id: k, name: IslandCove.command(k, slot).name } : null))
    .filter(Boolean)
  const current = choices.some((x) => x.id === id) ? id : (choices[0]?.id ?? -1)
  coveBox(
    '海岛明信片',
    '<div id="card-art"></div><label class="postcard-options">选一句英文说明<select id="card-choice" onchange="cardPreview()">' +
      choices
        .concat({ id: -1, name: '这是我的海岛小家。' })
        .map(
          (x) =>
            '<option value="' +
            x.id +
            '" ' +
            (x.id === current ? 'selected' : '') +
            '>' +
            x.name +
            '</option>',
        )
        .join('') +
      '</select></label>' +
      '<small class="ink-caption">图片只包含家园和预设台词，不含账号、昵称、学习数据或个人输入。仅保存到你选择的位置。</small>' +
      '<button class="primary" id="card-save" onclick="saveCard(this)">保存 PNG 明信片</button><div id="card-status" role="status" hidden></div>' +
      btn('继续布置', 'coveStart()', 'soft') +
      btn('返回家园', 'garden()', 'link'),
  )
  cardPreview()
}
function cardPreview() {
  const image = homeCardSvg(u, +$('#card-choice').value)
  const holder = $('#card-art')
  holder.innerHTML = image
  holder.dataset.choice = $('#card-choice').value
  $('#card-status').hidden = true
}
function cardEvent(status) {
  const feedback = $('#card-status')
  if (!feedback) return
  const meanings = {
    saved: '明信片已保存。',
    cancelled: '已取消保存。',
    sent: '已请求下载，请在浏览器的下载列表确认。',
    busy: '请先完成上一次保存。',
    invalid: '图片格式或大小不合适，请重新制作。',
  }
  feedback.textContent = meanings[status] || '保存未完成，请检查存储空间或换一个保存位置。'
  feedback.hidden = false
  $('#card-save').disabled = false
  $('#card-choice').disabled = false
}
window.cardEvent = cardEvent
async function saveCard(button) {
  if (button.disabled) return
  button.disabled = $('#card-choice').disabled = true
  const svg = homeCardSvg(u, Number($('#card-art').dataset.choice))
  const picture = new Image()
  try {
    const paint = new Promise((resolve, reject) => {
      picture.onload = resolve
      picture.onerror = reject
    })
    picture.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    await paint
    if (!button.isConnected) return
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1440
    canvas.getContext('2d').drawImage(picture, 0, 0, 1080, 1440)
    // 用同步编码：toBlob 排在浏览器空闲时间里，页面忙时实测要拖 6 秒以上，同步编码约 0.1 秒。
    const data = canvas.toDataURL('image/png')
    if (!data.startsWith('data:image/png;base64,')) throw Error()
    const base64 = data.slice(data.indexOf(',') + 1)
    if (window.IslandPortfolio?.saveCard) IslandPortfolio.saveCard(base64)
    else {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
      const url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' })),
        link = document.createElement('a')
      link.href = url
      link.download = brand.file + '-Postcard.png'
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
      cardEvent('sent')
    }
  } catch {
    if (button.isConnected) cardEvent('error')
  }
}
