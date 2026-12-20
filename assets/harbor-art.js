// Original vector scenery. Each scene owns its gradient ids and can be composed at any aspect ratio.
const HarborArt = (() => {
  let unique = 0
  const svg = (w, h, body, kind = '') =>
    '<svg xmlns="http://www.w3.org/2000/svg" class="coast-art ' +
    kind +
    '" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '">' +
    body +
    '</svg>'
  const group = (x, y, size, inside, attr = '') =>
    '<g transform="translate(' + x + ' ' + y + ') scale(' + size + ')" ' + attr + '>' + inside + '</g>'
  const path = (fill, d, atts = '') => '<path fill="' + fill + '" d="' + d + '" ' + atts + '/>'
  const stroke = (c, w, d, atts = '') =>
    path(
      'none',
      d,
      'stroke="' +
        c +
        '" stroke-width="' +
        w +
        '" stroke-linecap="round" stroke-linejoin="round" ' +
        atts,
    )
  const oval = (x, y, a, b, c, attr = '') =>
    '<ellipse cx="' +
    x +
    '" cy="' +
    y +
    '" rx="' +
    a +
    '" ry="' +
    b +
    '" fill="' +
    c +
    '" ' +
    attr +
    '/>'
  const rect = (x, y, w, h, c, r = 0) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" fill="' +
    c +
    '" rx="' +
    r +
    '"/>'
  const linear = (id, c1, c2) =>
    '<linearGradient id="' +
    id +
    '" x2="0" y2="1"><stop stop-color="' +
    c1 +
    '"/><stop offset="1" stop-color="' +
    c2 +
    '"/></linearGradient>'
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  const gleam = (x, y, s = 1) =>
    group(
      x,
      y,
      s,
      path('#fffbdc', 'M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12Z'),
      'class="gleam"',
    )
  const cloud = (x, y, s = 1) =>
    group(
      x,
      y,
      s,
      path('#fffef6', 'M-57 0Q-57 -16 -40 -15 Q-34 -36 -12 -31 C-3 -64 46 -53 42 -17 Q65 -19 66 0Z') +
        path('#def4f5', 'M-56 2H66Q63 -10 39 -7 C23 -13 4 -11 -4 -4Q-37 -11 -56 2'),
      'opacity=".92"',
    )
  const gull = (x, y, s) => group(x, y, s, stroke('#306580', 3.6, 'M-17 -5Q-7 -8 0 1 Q5 -10 17 -10'))
  const ripples = (x, y, s = 1, c = '#e4fffe') =>
    group(x, y, s, stroke(c, 4, 'M-24 0Q-17 6 -11 0 Q-4 6 3 0 M14 0H20'))
  const pine = (x, y, s = 1, color = '#237e70') =>
    group(
      x,
      y,
      s,
      rect(-3, -20, 6, 22, '#916450') +
        path(color, 'M-23 -11L-12 -29H-19L-7 -49H-14L0 -76L15 -49H9L21 -29H15L25 -11Z') +
        path('#b3eb8c', 'M0 -76V-11H-23L-12 -29H-19L-7 -49H-14Z', 'opacity=".45"') +
        stroke('#e1fbac', 2, 'M-13 -34L-6 -45', 'opacity=".7"'),
    )
  const palm = (x, y, s = 1) =>
    group(
      x,
      y,
      s,
      path('#935633', 'M-6 0Q12 -41 -5 -88L4 -92Q25 -42 7 0Z') +
        stroke('#d4934c', 4, 'M1 -6Q15 -42 0 -86') +
        stroke('#935633', 2, 'M1 -20L11 -18M4 -36L13 -35M4 -54L11 -55M-1 -74L6 -75') +
        path(
          '#117861',
          'M1 -86Q38 -119 57 -68L35 -82L39 -74L13 -85Q54 -72 32 -26L26 -47L23 -41Q21 -68 1 -86Q-5 -71 -13 -62L-15 -70L-27 -35Q-43 -74 -3 -87Q-22 -92 -35 -77L-32 -87L-60 -70Q-48 -107 1 -86Z',
        ) +
        path(
          '#35a76d',
          'M-2 -87Q-51 -85 -60 -70Q-43 -111 1 -92Q-17 -113 -40 -115Q-9 -132 2 -95Q27 -142 54 -110L33 -111L38 -107Q19 -109 1 -87Q25 -105 50 -80Q32 -94 1 -86Q28 -75 32 -26Q23 -72 1 -86Q-27 -73 -27 -35Q-43 -75 -2 -87Z',
        ) +
        stroke(
          '#97d966',
          3,
          'M-1 -91Q-14 -107 -29 -112M3 -91Q17 -112 38 -114M-3 -88Q-29 -95 -44 -84M-3 -81Q-20 -71 -23 -55',
        ) +
        oval(-2, -83, 6, 7, '#ba622d') +
        oval(7, -84, 6, 6, '#ec9f44'),
    )
  const house = (x, y, s, roof = '#f46e4f') =>
    group(
      x,
      y,
      s,
      rect(-39, -52, 78, 52, '#fff3ce', 3) +
        path('#f3be85', 'M7 -50H39V0H7Z') +
        path('#b55743', 'M-48 -40L-16 -81H23L50 -40Z') +
        path(roof, 'M-16 -81H26L51 -45H10Z') +
        path('#fff4d6', 'M-40 -46L-16 -75L8 -46Z') +
        stroke('#fffcd9', 4, 'M-46 -42L-16 -79L11 -43H48') +
        rect(-27, -27, 18, 27, '#256875', 8) +
        rect(15, -31, 16, 16, '#287d89', 3) +
        stroke('#ffedbb', 2, 'M23 -31V-15 M15 -23H31') +
        oval(-16, -48, 5, 5, '#427e83') +
        rect(-13, -16, 3, 3, '#ffca4d', 1),
    )
  const tower = (x, y, s = 1, light = false) =>
    group(
      x,
      y,
      s,
      path('#fff8df', 'M-32 0L-16 -121H16L32 0Z') +
        path('#d0e6e7', 'M9 -121H16L32 0H12Z') +
        path('#ed6651', 'M-29 -20L-25 -48H25L29 -20ZM-22 -75L-19 -100H19L22 -75Z') +
        path('#ca5046', 'M10 -100H19L22 -75H11ZM11 -48H25L29 -20H12Z') +
        rect(-9, -25, 18, 25, '#27546a', 9) +
        rect(-4, -69, 8, 13, '#27546a', 4) +
        rect(-4, -104, 8, 11, '#27546a', 4) +
        rect(-27, -124, 54, 8, '#27465c', 3) +
        rect(-17, -153, 34, 29, '#18485c', 3) +
        rect(-13, -149, 26, 20, light ? '#ffe27a' : '#9eeee4', 2) +
        stroke('#27546a', 3, 'M-4 -149V-129M6 -149V-129M0 -169V-187') +
        (light ? path('#fff2a0', 'M4 -145L167 -186V-82L4 -133Z', 'opacity=".30"') : '') +
        path('#e85b4b', 'M-23 -152Q-19 -171 0 -174Q19 -171 23 -152Z') +
        rect(-26, -155, 52, 6, '#ae443d', 3) +
        stroke('#225369', 3, 'M-26 -116V-136H26V-116M-18 -135V-121M18 -135V-121') +
        path('#fa684a', 'M1 -188Q10 -192 28 -184Q19 -177 1 -179Z', 'class="pennant"'),
    )
  const mill = (x, y, s) =>
    group(
      x,
      y,
      s,
      path('#fff4d5', 'M-26 0L-14 -76H14L26 0Z') +
        path('#f09256', 'M-21 -65L0 -98L21 -65Z') +
        rect(-6, -18, 12, 18, '#427281', 6) +
        group(
          0,
          -65,
          1,
          '<g class="wind-wheel">' +
            repeat(
              4,
              (i) =>
                '<g transform="rotate(' +
                i * 90 +
                ')">' +
                stroke('#a1634c', 4, 'M0 0V-65') +
                path('#fffbdb', 'M2 -64H17L10 -18H2Z') +
                stroke('#e58d5b', 2, 'M5 -53H14M5 -42H12') +
                '</g>',
            ) +
            oval(0, 0, 7, 7, '#964d40') +
            '</g>',
        ),
    )
  const sail = (x, y, s = 1) =>
    group(
      x,
      y,
      s,
      oval(0, 1, 33, 3, '#2388af', 'opacity=".45"') +
        stroke('#7c6959', 2, 'M0 -67V-10') +
        path('#fffcee', 'M-4 -65Q-23 -44 -30 -15H-4Z') +
        path('#ff8859', 'M4 -50L26 -15H4Z M-31 -10H30L21 0H-19Z') +
        stroke('#fff4d2', 3, 'M-29 -8H27'),
    )
  const rock = (x, y, s, c = '#7b9394') =>
    group(
      x,
      y,
      s,
      path(c, 'M-23 0L-15 -18L4 -25L22 0Z') +
        path('#dff2e1', 'M-15 -18L4 -25L-3 -7L-18 -10Z', 'opacity=".55"'),
    )
  const palettes = [
    ['#99def4', '#fff6ca', '#6ddddb', '#17aaba', '#9bd982', '#357e75'],
    ['#8ed6f8', '#ffefcf', '#58dadd', '#2499be', '#7bdaab', '#33758c'],
    ['#293f78', '#edb0af', '#647fc2', '#243e79', '#5985a3', '#263965'],
    ['#173e68', '#66d0c6', '#4085b0', '#1b4275', '#59aca9', '#23657b'],
  ]
  function horizon(k, width = 720, height = 450, h = 227, quiet = false) {
    const id = 'hzn' + ++unique
    const [a, b, c, d, e, f] = palettes[k]
    const dusk = k >= 2
    return (
      '<defs>' +
      linear(id + 'sky', a, b) +
      linear(id + 'sea', c, d) +
      '</defs>' +
      rect(0, 0, width, h + 1, 'url(#' + id + 'sky)') +
      (dusk
        ? repeat(20, (i) =>
            oval(
              (i * 31 + 38) % width,
              11 + ((i * 47) % 148),
              1 + (i % 2),
              1 + (i % 2),
              '#fff9d9',
              'opacity=".8"',
            ),
          )
        : '') +
      (k === 3
        ? path(
            '#96ffcc',
            'M70 0Q214 142 371 59C491 1 548 110 720 13V78C580 147 492 61 371 113Q216 185 70 0',
            'opacity=".37"',
          ) + stroke('#c4fabb', 7, 'M151 66Q210 135 347 106T579 93T720 73', 'opacity=".50"')
        : '') +
      oval(536, 100, 71, 71, '#fffad4', 'opacity=".28"') +
      oval(536, 100, 53, 53, '#fff4bb') +
      (k === 2 ? oval(558, 85, 46, 46, '#555889') : '') +
      cloud(654, 143, 0.86) +
      cloud(384, 83, 0.58) +
      (quiet ? '' : cloud(84, 126, 1.08)) +
      (!dusk
        ? gull(425, 125, 0.85) + gull(461, 106, 0.62) + gull(394, 131, 0.46)
        : gleam(379, 103, 0.6) + gleam(211, 55, 0.8)) +
      path(
        e,
        'M0 ' +
          h +
          'q98 -49 163 -11Q248 ' +
          (h - 100) +
          ' 297 ' +
          (h - 43) +
          'Q330 ' +
          (h - 7) +
          ' 389 ' +
          (h - 16) +
          'q56 -23 125 -9Q612 ' +
          (h - 110) +
          ' 720 ' +
          (h - 35) +
          'V' +
          (h + 5) +
          'H0Z',
        'opacity=".52"',
      ) +
      path(
        f,
        'M0 ' +
          (h - 11) +
          'Q67 ' +
          (h - 40) +
          ' 150 ' +
          h +
          'Q219 ' +
          (h - 43) +
          ' 296 ' +
          h +
          'q142 -52 238 0Q624 ' +
          (h - 61) +
          ' 720 ' +
          (h - 9) +
          'v14H0Z',
        'opacity=".36"',
      ) +
      rect(0, h, width, height - h, 'url(#' + id + 'sea)') +
      stroke(dusk ? '#a3d7fe' : '#fffde4', 3, 'M0 ' + h + 'H720', 'opacity=".8"') +
      repeat(19, (i) => {
        const x = (i * 159 + 45) % width,
          y = h + 18 + ((i * 67) % (height - h - 22))
        return rect(x, y, 16 + ((i * 17) % 68), 2 + (i % 3), '#ffffff', 4).replace(
          '/>',
          ' opacity=".' + (2 + (i % 5)) + '"/>',
        )
      }) +
      repeat(8, (i) =>
        rect(503 - i * 4 + (i % 2) * 19, h + 9 + i * 9, 68 - i * 4, 4, '#fff4b7', 3).replace(
          '/>',
          ' opacity=".45"/>',
        ),
      ) +
      ripples(268, h + 66, 0.86) +
      ripples(70, h + 92, 0.66) +
      ripples(371, h + 32, 0.7)
    )
  }
  function shore(k, x, y, scale) {
    const leaf = ['#57be80', '#62bf8a', '#538892', '#58a9a3'][k]
    const plant = ['#247766', '#28816e', '#315979', '#246775'][k]
    const sand = k < 2 ? '#ffda8f' : '#9cc6ce'
    return group(
      x,
      y,
      scale,
      oval(0, 0, 162, 25, '#ddffef', 'opacity=".55"') +
        path(sand, 'M-148 0Q-139 -22 -81 -27Q1 -65 71 -23Q127 -32 147 1Q120 21 28 17Q-110 29 -148 0Z') +
        path(
          leaf,
          'M-128 -10Q-108 -54 -85 -41Q-65 -86 -12 -49Q10 -79 37 -63Q72 -70 84 -37Q119 -54 133 -5Q41 11 -128 -10Z',
        ) +
        (k === 0
          ? pine(-61, -22, 1.25, plant) +
            pine(-99, -20, 0.65) +
            pine(91, -25, 1.25, plant) +
            pine(57, -35, 1.42, plant) +
            house(-14, -12, 0.92) +
            pine(21, -7, 0.71, plant)
          : k === 1
            ? palm(-71, -15, 0.91) +
              house(3, -9, 1.05, '#fb7b57') +
              palm(58, -17, 1.18) +
              palm(95, -12, 0.63)
            : k === 2
              ? pine(-91, -12, 0.79, plant) +
                pine(88, -16, 0.92, plant) +
                house(-34, -10, 0.73, '#997ac6') +
                mill(35, -14, 1) +
                gleam(-78, -112, 0.9)
              : pine(-91, -17, 0.87, plant) +
                pine(-60, -30, 1.3, plant) +
                pine(80, -16, 0.77, plant) +
                tower(7, -11, 0.91, true) +
                house(59, -4, 0.52, '#eb635d')) +
        rock(-113, 5, 0.62) +
        rock(112, 2, 0.76) +
        rock(87, 6, 0.47) +
        repeat(7, (i) => oval(-80 + i * 27, (i % 3) * 3, 3 + (i % 2), 2, '#ffffcb')) +
        ripples(-36, 19, 0.8),
    )
  }
  function banner(k = 0) {
    return svg(
      720,
      450,
      horizon(k, 720, 450, 233, true) +
        shore(k, 597, 237, 0.95) +
        sail(384, 268, 0.82) +
        sail(72, 260, 0.49) +
        '<g class="far-waves">' +
        ripples(129, 285, 0.95) +
        ripples(343, 388, 0.7) +
        ripples(698, 306, 0.8) +
        gleam(395, 308, 0.55) +
        gleam(370, 349, 0.9) +
        '</g>' +
        path('#d1f1ce', 'M-10 328Q120 321 275 418Q387 445 468 456H-10Z', 'opacity=".65"') +
        path('#ffedba', 'M0 334Q156 350 261 447L280 455H0Z') +
        palm(-19, 421, 1.05) +
        rock(59, 431, 0.86) +
        rock(96, 434, 0.47) +
        path('#149679', 'M0 450V406Q38 409 48 447Q60 426 84 417L71 450Z') +
        path('#50bc8c', 'M0 450V424Q25 424 34 450Q66 429 73 439L58 450Z') +
        rect(456, 425, 133, 7, '#a9f6e2', 5) +
        rect(507, 435, 65, 4, '#e9fff3', 4),
      'banner-view',
    )
  }
  function skiff() {
    return svg(
      300,
      118,
      oval(153, 98, 132, 13, '#146383', 'opacity=".38"') +
        path('#de5840', 'M7 13Q148 40 294 9L268 55Q254 86 219 91H76Q41 84 24 51Z') +
        path('#ff9141', 'M7 13Q148 40 294 9Q275 63 239 66L67 68Q31 66 7 13Z') +
        stroke('#743e35', 6, 'M7 13Q148 40 294 9L268 55Q254 86 219 91H76Q41 84 24 51Z') +
        stroke('#fff0be', 13, 'M10 10Q148 37 292 7') +
        stroke('#733e31', 4, 'M10 4Q148 31 292 1') +
        stroke('#ffdd89', 5, 'M44 46H108M185 46H250') +
        oval(146, 50, 35, 35, '#f6f1da', 'stroke="#743e35" stroke-width="4"') +
        oval(146, 50, 18, 18, '#e35238', 'stroke="#99432f" stroke-width="4"') +
        repeat(
          4,
          (i) =>
            '<g transform="rotate(' +
            90 * i +
            ' 146 50)">' +
            path('#ed5741', 'M134 20Q146 15 158 20L152 32H140Z') +
            '</g>',
        ) +
        stroke('#e0ffff', 6, 'M9 90Q26 99 44 91Q65 98 83 93M208 91Q229 100 243 90Q261 98 282 85') +
        oval(23, 77, 4, 4, 'white') +
        oval(294, 77, 5, 5, 'white') +
        oval(273, 63, 3, 3, 'white'),
      'boat-hull',
    )
  }
  return {
    svg,
    group,
    path,
    stroke,
    oval,
    rect,
    linear,
    repeat,
    gleam,
    cloud,
    gull,
    ripples,
    pine,
    palm,
    house,
    tower,
    mill,
    sail,
    rock,
    horizon,
    shore,
    banner,
    skiff,
  }
})()
