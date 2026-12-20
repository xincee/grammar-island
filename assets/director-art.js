// Foreground props are vector parts. Their geometry is reused on the word rail and on stage.
const FilmArt = (() => {
  const {
    svg,
    group,
    path,
    stroke,
    oval,
    rect,
    repeat,
    gleam,
    cloud,
    ripples,
    rock,
    shore,
    horizon,
    tower,
    sail,
  } = HarborArt
  const ink = '#20455a',
    paper = '#fff2c8',
    blue = '#2e80ad',
    salmon = '#fa7951'
  const art = (d, c = paper, w = 3) =>
    path(c, d, 'stroke="' + ink + '" stroke-width="' + w + '" stroke-linejoin="round"')
  const outlines = {
    map: () =>
      art('M7 15L35 5L62 15L91 6L94 79L64 91L34 80L7 92Z') +
      path('#afdeb0', 'M12 23L30 15L28 43L18 51L11 36Z M44 67Q53 38 84 37L87 63L66 81Z') +
      stroke('#ba8649', 3, 'M34 7V80M63 17V89') +
      stroke('#427791', 3, 'M20 72Q23 41 44 50T73 30', 'stroke-dasharray="5 8"') +
      stroke('#d34839', 6, 'M67 16L83 32 M83 16L67 32'),
    apple: () =>
      art('M46 29Q16 7 11 47C7 83 29 100 49 90Q73 103 87 70Q102 18 67 20Z', '#f46048', 4) +
      stroke('#8d493e', 6, 'M50 32Q49 13 40 8') +
      art('M51 22Q58 0 83 6Q78 27 51 22Z', '#6ac070') +
      stroke('#ffcba9', 6, 'M22 51Q21 39 31 36'),
    kite: () =>
      art('M11 32L52 3L88 32L52 75Z', '#ffd562', 4) +
      path('#ef6b48', 'M52 6L85 31H52V72L14 34H52Z') +
      stroke('#715246', 3, 'M12 32H86M52 5V75Q49 90 74 95') +
      art('M48 78L57 86L68 77L65 91L55 86L47 92Z', '#4bb8b2', 2),
    book: () =>
      art('M14 8H84V85H14Z', '#20b2a9', 4) +
      art('M14 78H84V91H14Q5 84 14 78Z', paper) +
      rect(22, 12, 4, 64, '#0b7e84') +
      rect(36, 25, 34, 24, paper, 3) +
      stroke(blue, 3, 'M42 33H63M42 41H55'),
    pencil: () =>
      art('M7 93L17 63L71 8Q80 1 95 20L38 82Z', '#ffcb49', 4) +
      path('#fff0c3', 'M10 89L19 65L35 81Z') +
      path(ink, 'M8 90L12 80L20 87Z') +
      stroke('#ed8d3d', 4, 'M27 71L81 17') +
      art('M63 16L73 5Q80 -1 95 20L83 32Z', '#f78683'),
    ticket: () =>
      art('M4 22H96V41Q80 50 96 59V79H4V60Q18 50 4 40Z', '#ffc364', 4) +
      stroke(ink, 3, 'M69 26V75', 'stroke-dasharray="4 5"') +
      stroke('#924844', 5, 'M22 40H54M22 52H44 M22 63H50'),
    key: () =>
      art('M47 51Q34 35 46 18C63 -6 100 13 93 38Q89 61 64 56L51 70H40V80H30V92H8V77Z', '#fbc743', 4) +
      oval(70, 31, 10, 10, '#fffae9', 'stroke="' + ink + '" stroke-width="4"') +
      stroke('#ffec93', 4, 'M17 78L43 53'),
    pass: () =>
      stroke(blue, 7, 'M29 5L50 35L71 5') +
      art('M13 31Q13 23 23 23H77Q87 23 87 31V86Q87 94 77 94H23Q13 94 13 86Z', '#f3feff', 4) +
      rect(38, 21, 24, 12, blue, 4) +
      oval(34, 52, 10, 10, salmon) +
      path('#149a91', 'M20 78Q34 50 49 78Z') +
      stroke(ink, 4, 'M57 53H76M57 65H71'),
    note: () =>
      art('M14 4H87V68L62 94H14Z', '#fff1aa', 4) +
      art('M62 94V68H87Z', '#ffbc69') +
      stroke('#6290ae', 4, 'M26 31H73M26 45H73M26 59H49') +
      rect(33, 2, 33, 11, '#e49180', 3),
    shell: () =>
      art(
        'M48 92Q41 99 32 86Q-3 58 9 39Q10 19 28 21Q37 5 49 13Q68 4 74 21Q93 18 93 39Q104 53 69 87Q61 98 48 92Z',
        '#ffaca1',
        4,
      ) +
      stroke('#dc7169', 4, 'M45 83L25 33M49 82V22M55 82L73 32') +
      stroke('#fff0cb', 4, 'M37 88H63'),
    ball: () =>
      oval(50, 50, 43, 43, '#fff9d4', 'stroke="' + ink + '" stroke-width="4"') +
      path(
        '#fc7745',
        'M50 9Q85 20 85 40Q69 25 50 30Q74 65 53 91Q47 47 42 40Q26 62 12 68Q3 59 11 36Q28 41 40 30Z',
      ) +
      path('#3298b4', 'M9 42Q18 11 47 10L40 27Q17 28 9 42 M56 38Q75 30 91 47Q92 69 72 83Q83 49 56 38Z') +
      oval(46, 34, 11, 9, '#ffd03d'),
    ruler: () =>
      art('M5 69L74 4L95 28L25 93Z', '#ffd777', 4) +
      repeat(7, (i) =>
        stroke(
          '#8b5831',
          3,
          'M' + (15 + i * 9) + ' ' + (62 - i * 8.5) + 'l' + (i % 2 ? 6 : 10) + ' ' + (i % 2 ? 6 : 10),
        ),
      ),
  }
  const prop = (name, x, y, s = 1) => group(x - 50 * s, y - 50 * s, s, outlines[name]())
  const actor = (i, x, y, s, accent = '') => {
    const inner = (i === 4 ? junyi() : characterArt[i])
      .replace(/^<svg[^>]*>/, '')
      .replace(/<\/svg>$/, '')
      .replace(/^<circle cx="60" cy="60" r="59"[^>]*\/>/, '')
    const feet =
      i === 4
        ? ''
        : art('M26 107Q-2 116 -12 83Q-30 110 7 119L37 115Z', '#e47636', 2) +
          path('#ffe8c9', 'M-12 86L-9 97L-13 95L-16 103Q-19 94 -12 86Z') +
          oval(41, 120, 16, 7, '#5c4851') +
          oval(80, 120, 16, 7, '#5c4851') +
          oval(17, 99, 9, 14, '#ffead0', 'stroke="' + ink + '" stroke-width="3"') +
          oval(103, 99, 9, 14, '#ffead0', 'stroke="' + ink + '" stroke-width="3"')
    const flippers =
      i === 4
        ? '<g class="seal-flippers" stroke="#245369" stroke-width="4" stroke-linecap="round" fill="#fbffff"><path class="flipper-left" d="M62 151C40 140 5 151 17 171Q26 188 52 173"/><path class="flipper-right" d="M145 151C176 139 197 156 181 178Q166 191 146 174"/></g>'
        : ''
    return group(
      x,
      y,
      s,
      '<g class="actor tutor' + i + ' ' + accent + '">' + feet + inner + flippers + '</g>',
    )
  }
  function deck() {
    return (
      path('#f3ba76', 'M0 249H720V400H0Z') +
      path('#ae6749', 'M0 337H720V400H0Z') +
      rect(0, 342, 720, 9, '#864f3d') +
      stroke(
        '#d78b55',
        4,
        'M0 272H720M0 302H720M0 335H720M94 249L49 271 M260 272L250 302 M546 303L603 335 M655 249L685 272',
      ) +
      stroke('#ffdb9d', 5, 'M0 252H720M0 276H720 M0 306H720') +
      repeat(12, (i) => oval(30 + i * 63, 330, 4, 2, '#b36941')) +
      repeat(4, (i) => {
        const x = [30, 276, 451, 690][i]
        return (
          rect(x - 10, 202, 20, 49, '#9c583d', 6) +
          rect(x - 9, 198, 18, 8, '#d89b60', 3) +
          stroke('#fff8d5', 5, 'M' + (x - 10) + ' 221h20M' + (x - 10) + ' 229h20')
        )
      })
    )
  }
  const boxBack = () =>
    group(
      360,
      213,
      1,
      oval(0, 94, 151, 17, '#86553d', 'opacity=".27"') +
        path('#774329', 'M-107 -33L-77 -76H77L107 -33V57H-107Z') +
        path('#e3a059', 'M-112 -34L-88 -78H88L112 -34H98L77 -69H-77L-98 -34Z') +
        path('#b8673c', 'M-100 -35L-75 -68V16L-100 58ZM100 -35L75 -68V16L100 58Z'),
    )
  const boxFront = () =>
    group(
      360,
      213,
      1,
      rect(-108, -20, 216, 80, '#d38145', 5) +
        rect(-108, -33, 216, 22, '#f6b464', 4) +
        rect(-108, 44, 216, 17, '#f4a552', 3) +
        stroke('#ffc574', 9, 'M-98 -26L-96 55M98 -26L96 55') +
        stroke('#ae623b', 3, 'M-89 19H89') +
        rect(-23, -27, 46, 40, '#af6038', 6) +
        rect(-17, -23, 34, 30, '#ffda68', 5) +
        oval(0, -8, 5, 6, ink) +
        repeat(4, (i) => oval(i % 2 ? 96 : -96, i < 2 ? -24 : 52, 4, 4, '#8b492b')),
    )
  function giftScene(m, x) {
    const direction = x?.a ?? 0
    const show = x?.valid
    const goal = show ? x.b : 0
    const origin = direction ? 538 : 182,
      finish = goal ? 545 : 172
    const obj = show
      ? '<g class="handover" style="--flight:' +
        (origin - finish) +
        'px">' +
        prop(m.noun, finish, 242, 0.82) +
        '</g>'
      : prop(m.noun, 360, 145, 0.93)
    return (
      horizon(0, 720, 387, 174) +
      shore(0, 362, 173, 0.6) +
      sail(668, 190, 0.53) +
      stroke('#a6774b', 6, 'M0 216Q171 281 278 216Q361 252 452 216Q553 268 720 216') +
      deck() +
      oval(159, 288, 104, 15, '#855536', 'opacity=".28"') +
      oval(548, 288, 104, 15, '#855536', 'opacity=".28"') +
      actor(1, 62, 78, 1.64, show && goal === 0 ? 'receive' : '') +
      actor(4, 445, 75, 0.98, show && goal === 1 ? 'receive' : '') +
      (show
        ? stroke('#fff3bd', 7, 'M216 183Q360 40 505 183', 'stroke-dasharray="9 14"') +
          gleam(finish - 44, 212, 0.9) +
          gleam(finish + 42, 253, 0.73)
        : oval(360, 145, 61, 61, '#fff8db')) +
      obj
    )
  }
  function storageScene(m, x) {
    const shown = x?.valid
    const layer = shown ? x.b : -1
    const where = [
      [360, 177],
      [356, 109],
      [361, 302],
    ][layer]
    const object = shown
      ? '<g class="cargo-fall">' + prop(x.prop, ...where, layer === 2 ? 0.58 : 0.76) + '</g>'
      : ''
    return (
      horizon(1, 720, 387, 170) +
      shore(1, 586, 173, 0.74) +
      sail(98, 185, 0.63) +
      deck() +
      (!shown || x.a === 1
        ? prop(m.items[0][0], 122, 237, 1.02)
        : oval(125, 270, 53, 11, '#96683d', 'opacity=".20"')) +
      (!shown || x.a === 0
        ? prop(m.items[1][0], 596, 237, 1.02)
        : oval(592, 270, 53, 11, '#96683d', 'opacity=".20"')) +
      boxBack() +
      (layer === 0 ? object : '') +
      (layer === 1
        ? path('#ffce7a', 'M-1 0H1V1Z') +
          path('#f0b263', 'M249 179L271 134H447L471 179Z') +
          stroke('#c27d3c', 4, 'M249 179L271 134H447L471 179Z')
        : '') +
      boxFront() +
      (layer !== 0 ? object : '') +
      (shown ? gleam(where[0] - 56, where[1] - 36, 0.8) + gleam(where[0] + 54, where[1] + 2, 0.74) : '')
    )
  }
  const flagPalette = { red: '#ed5140', yellow: '#ffdd40', blue: '#2e69d6' }
  function flagScene(m, x, rain) {
    const rule = m.k === 3
    const shouldRise = !!(x?.valid && (rule ? Boolean(rain) === !x.a : x.a !== 2))
    const y = !shouldRise ? 200 : !rule && x.a === 1 ? 113 : 44
    const sky = rule ? (rain ? 3 : 0) : x?.a === 0 ? 2 : x?.a === 1 ? 1 : 0
    return (
      horizon(sky, 720, 387, 185) +
      (rule ? tower(128, 189, 0.86, !!rain) : shore(2, 138, 191, 0.78)) +
      sail(640, 200, 0.6) +
      deck() +
      actor(4, 105, 104, 0.88, shouldRise ? 'raising' : '') +
      rect(389, 21, 12, 267, '#a1643b', 5) +
      rect(392, 25, 4, 264, '#ffdf99', 2) +
      oval(395, 21, 12, 12, '#ffce4e', 'stroke="#995b36" stroke-width="4"') +
      rect(368, 276, 54, 17, ink, 5) +
      (x?.valid
        ? group(
            401,
            y,
            1,
            '<g class="hoist" style="--lift:' +
              (200 - y) +
              'px">' +
              art('M0 0Q38 25 78 6T173 10L151 46L174 76Q120 50 76 71T0 68Z', flagPalette[x.color], 4) +
              stroke('#fffae3', 5, 'M17 17Q43 29 76 15T145 12', 'opacity=".69"') +
              path('#fff9d7', 'M68 20L75 32L89 33L78 44L80 56L68 50L56 57L58 43L47 34L62 32Z') +
              '</g>',
          )
        : '') +
      (rule && rain
        ? cloud(205, 50, 1.35) +
          cloud(598, 42, 1.14) +
          repeat(42, (i) =>
            stroke(
              '#e0f5fe',
              3,
              'M' + ((i * 55) % 710) + ' ' + (62 + ((i * 37) % 238)) + 'l-6 13',
              'class="rain-spray" opacity=".75"',
            ),
          )
        : '') +
      (x?.valid && shouldRise ? gleam(614, y + 28, 1.45) + gleam(371, y + 11, 0.9) : '')
    )
  }
  function scene(m, x, rain, blind = false) {
    const draw = m.k === 0 ? giftScene(m, x) : m.k === 1 ? storageScene(m, x) : flagScene(m, x, rain)
    const badge = (i, text) => '<span class="film-label p-' + i + '">' + text + '</span>'
    const labels =
      m.k === 0
        ? badge(0, '丹妮老师') + badge(1, '俊毅')
        : m.k === 1
          ? badge(
              2,
              x
                ? m.items[x.a][1] + (blind ? '' : ' · ' + x.parts[3])
                : m.items[0][1] + ' / ' + m.items[1][1],
            )
          : m.k === 2
            ? badge(
                2,
                x ? ['昨天 · 已经升起', '现在 · 正在升起', '明天 · 还没升起'][x.a] : '俊毅的信号旗',
              )
            : badge(
                2,
                x
                  ? (rain ? '下雨' : '没下雨') + ' · ' + (Boolean(rain) === !x.a ? '升旗' : '保持原位')
                  : '灯塔天气站',
              )
    return '<div class="film-frame">' + svg(720, 387, draw) + labels + '</div>'
  }
  return { scene, prop, actor }
})()
