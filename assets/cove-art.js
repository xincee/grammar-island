// Original, composable island artwork. The placement model also supplies the
// coordinates for the language lesson, the living home and the offline postcard.
const CoveArt = (() => {
  const {
    svg,
    group,
    path,
    stroke,
    rect,
    oval,
    repeat,
    gleam,
    palm,
    pine,
    tower,
    mill,
    house,
    sail,
    horizon,
    rock,
  } = HarborArt
  const ink = '#245067'
  const edge = (color, d, width = 3) =>
    path(
      color,
      d,
      'stroke="' + ink + '" stroke-width="' + width + '" stroke-linejoin="round" stroke-linecap="round"',
    )
  function wood(x, y, blue) {
    const base = blue ? '#1263ac' : '#b23c3e',
      paint = blue ? '#378ed9' : '#f56253',
      lit = blue ? '#78ccf3' : '#ff9e76'
    return group(
      x,
      y,
      1,
      oval(0, 84, 83, 12, '#7e5042', 'opacity=".19"') +
        edge('#bf7545', 'M-65 5H-49L-56 85H-75ZM47 5H65L74 85H55Z', 3) +
        stroke('#e79651', 5, 'M-60 26L-66 79M58 26L66 79') +
        edge(base, 'M-77 -2H77V17Q77 23 69 23H-69Q-77 23 -77 15Z') +
        edge(paint, 'M-65 -19H65L80 2H-80Z') +
        stroke(lit, 3, 'M-60 -13H57M-67 -5H61') +
        stroke('#fff4cf', 3, 'M-65 11H-50M50 11H65') +
        (blue
          ? edge('#ffe89f', 'M0 4L3 10L10 11L4 15L5 21L0 18L-5 21L-4 15L-10 11L-3 10Z', 1.5)
          : oval(0, 12, 6, 6, '#fff4c8')),
    )
  }
  function trinket(id, x, y, scale = 1) {
    let body
    if (id < 2) body = FilmArt.prop(IslandCove.things[id][0], 0, 0, 0.62)
    if (id === 2)
      body =
        stroke(ink, 4, 'M-10 -16Q-16 -36 0 -35T10 -16') +
        edge('#f99b38', 'M-20 -14H20L23 18H-23Z') +
        rect(-15, -11, 30, 25, '#fff19b', 6) +
        edge('#19747c', 'M-23 -14L-10 -24H10L23 -14ZM-24 16H24V24H-24Z') +
        path('#ff9b45', 'M0 13Q-10 11 -4 1L-2 5L4 -6Q13 10 0 13Z') +
        stroke(ink, 2, 'M-15 -13V15M15 -13V15')
    if (id === 3)
      body =
        stroke('#287e58', 4, 'M0 4V-20') +
        edge('#5ab671', 'M0 2Q-25 2 -23 -13Q-2 -12 0 2ZM1 2Q6 -15 24 -13Q23 1 1 2Z', 2) +
        repeat(
          6,
          (i) =>
            '<g transform="rotate(' +
            60 * i +
            ' 0 -19)">' +
            oval(0, -31, 7, 10, '#fc8291', 'stroke="#a94258" stroke-width="2"') +
            '</g>',
        ) +
        oval(0, -19, 8, 8, '#ffdf59') +
        edge('#ed7c4f', 'M-21 3H21L16 27H-16Z') +
        edge('#ffb26a', 'M-23 1H23V9H-23Z')
    if (id === 4)
      body =
        group(0, 22, 0.93, sail(0, 0, 1.05)) +
        stroke(ink, 2.6, 'M0 -40V11M-26 13H26L17 23H-17Z') +
        path('#ef6658', 'M2 -41L19 -36L2 -31Z')
    if (id === 5)
      body =
        edge('#ec6b64', 'M-24 -11H24V25H-24Z') +
        edge('#fe9972', 'M-29 -18H29V-4H-29Z') +
        rect(-5, -18, 10, 42, '#ffe897', 1) +
        edge('#ffe593', 'M0 -17C-41 -11 -20 -54 0 -17C24 -51 35 -10 0 -17Z')
    return group(x, y, scale, oval(0, 26, 25, 5, '#975c48', 'opacity=".26"') + body)
  }
  function fruitTree(x, y) {
    return group(
      x,
      y,
      1,
      oval(0, 2, 65, 13, '#27735b', 'opacity=".22"') +
        edge(
          '#b96c3c',
          'M-23 3Q-4 -26 -19 -68L-42 -92L-31 -98L-4 -75L8 -117L18 -110L11 -68L42 -89L45 -77L12 -47Q7 -25 21 3Z',
        ) +
        stroke('#e19a53', 4, 'M-9 -4L-6 -48') +
        path(
          '#217d62',
          'M-65 -51Q-106 -70 -70 -112Q-67 -165 -11 -143Q40 -176 59 -124C102 -120 100 -60 63 -54Q37 -31 3 -52Q-28 -33 -65 -51',
        ) +
        path(
          '#5dbe65',
          'M-72 -65Q-98 -90 -64 -113C-60 -149 -22 -157 1 -134C32 -162 73 -146 68 -110Q96 -86 62 -68Q24 -42 8 -69Q-18 -48 -36 -70Z',
        ) +
        path(
          '#97d958',
          'M-76 -88Q-78 -121 -50 -113Q-51 -143 -27 -143Q8 -147 6 -117Q36 -154 57 -119Q19 -120 18 -94Q-15 -120 -39 -93Q-55 -103 -76 -88Z',
        ) +
        [
          [-53, -92],
          [-18, -126],
          [20, -91],
          [53, -113],
          [54, -74],
          [-16, -77],
        ]
          .map(([a, b]) =>
            group(
              a,
              b,
              1,
              stroke('#745236', 3, 'M0 0L-1 -11') +
                oval(0, 2, 9, 10, '#ff6844', 'stroke="#c5453c" stroke-width="2"') +
                oval(-3, -1, 2, 3, '#fff3a2'),
            ),
          )
          .join(''),
    )
  }
  function clump(x, y, s = 1) {
    return group(
      x,
      y,
      s,
      path('#27795b', 'M-38 0Q-43 -18 -23 -20Q-28 -43 -5 -27Q5 -59 18 -26Q44 -30 32 -11Q51 -14 41 0Z') +
        path(
          '#58b267',
          'M-39 -5Q-37 -24 -16 -18Q-16 -37 1 -24Q7 -39 15 -19Q35 -28 32 -10Q17 -15 12 -4Q-2 -15 -9 -7Q-27 -15 -39 -5Z',
        ) +
        repeat(3, (i) =>
          group(
            -24 + 20 * i,
            -8 - 8 * (i % 2),
            1,
            oval(0, 0, 5, 5, '#fff4d4') + oval(0, 0, 2, 2, '#ffb24d'),
          ),
        ),
    )
  }
  function sand(night) {
    const soil = night ? '#9a7166' : '#df9666',
      light = night ? '#d9bd9f' : '#ffe9b5'
    return (
      oval(360, 406, 402, 114, '#fffdea', 'opacity=".54"') +
      path(soil, 'M-19 317C10 232 199 185 346 187Q677 184 739 316L753 458C601 541 115 525 -32 449Z') +
      path(light, 'M-8 305Q40 224 273 193Q609 154 742 309L728 443C618 533 97 513 -22 438Z') +
      path(
        night ? '#247670' : '#5cb87b',
        'M10 307C-17 240 54 236 79 218C127 205 139 233 191 209Q214 174 277 177Q336 139 393 179Q463 151 516 207C608 174 729 233 705 302C682 347 551 256 475 289Q373 300 303 285C93 270 115 346 10 307Z',
      ) +
      path(
        night ? '#62a389' : '#a7dd75',
        'M14 291C-8 233 59 242 83 223C143 215 132 242 208 208Q236 169 280 180Q328 157 393 186Q456 158 512 211C625 190 700 222 702 292C581 271 556 252 482 274Q371 280 277 268Q108 261 14 291Z',
      ) +
      path(
        night ? '#d1b79b' : '#ffebb0',
        'M105 298Q180 248 329 241Q410 235 456 207L473 212Q411 251 350 254Q262 257 252 298Z',
      ) +
      repeat(40, (i) =>
        oval(
          (i * 131 + 35) % 720,
          303 + ((i * 47) % 164),
          2 + (i % 6),
          1 + (i % 3),
          i % 3 ? '#db9859' : '#fffdef',
          'opacity=".4"',
        ),
      )
    )
  }
  function island(u, light) {
    const night = light !== 0,
      has = (n) => u.home?.includes(n)
    return (
      horizon([0, 2, 3][light], 720, 550, 165, true) +
      sail(66, 200, 0.81) +
      sail(660, 187, 0.49) +
      sand(night) +
      pine(234, 228, 1.16) +
      pine(191, 237, 0.75) +
      pine(488, 219, 0.9) +
      palm(38, 284, 1.13) +
      palm(676, 285, 1.12) +
      (has(2) ? tower(298, 213, 0.94, night) : rock(298, 207, 1.1)) +
      (has(3) ? mill(421, 222, 1.28) : pine(414, 211, 0.9)) +
      (has(0) ? house(148, 263, 1.59) : tent(146, 263)) +
      (has(1) ? fruitTree(578, 264) : group(584, 250, 0.72, palm(0, 0, 1))) +
      clump(237, 262, 0.73) +
      clump(60, 275, 0.75) +
      clump(641, 268, 0.8) +
      clump(510, 260, 0.68) +
      (night ? rect(0, 0, 720, 550, '#142f66').replace('/>', ' opacity=".15"/>') : '') +
      (has(0) && night
        ? rect(172, 214, 25, 25, '#ffe87d', 5) +
          stroke('#c7824b', 3, 'M184 214V239 M172 226H197') +
          oval(184, 226, 29, 29, '#ffef9a', 'opacity=".18"')
        : '') +
      (night
        ? repeat(10, (i) => gleam(22 + ((i * 109) % 675), 82 + ((i * 91) % 206), 0.36 + (i % 3) * 0.16))
        : '') +
      oval(365, 494, 142, 9, '#b77a56', 'opacity=".22"') +
      ripples()
    )
  }
  function tent(x, y) {
    return group(
      x,
      y,
      1,
      oval(0, 0, 81, 11, '#578c56', 'opacity=".33"') +
        path('#e99049', 'M-81 0L-14 -84L38 -79L83 0Z') +
        path('#ffd371', 'M-83 0L-14 -84L36 0Z') +
        path('#316773', 'M-57 0L-14 -57L1 0Z') +
        stroke('#fff1c3', 5, 'M-84 0L-14 -84L38 -79M-14 -84L35 0') +
        stroke('#8f533f', 3, 'M-14 -82V-115') +
        path('#fd7654', 'M-13 -112L27 -104L-13 -95Z'),
    )
  }
  const ripples = () =>
    HarborArt.ripples(109, 498, 0.87) +
    HarborArt.ripples(597, 523, 0.67) +
    HarborArt.ripples(335, 536, 0.66)
  function companion(u) {
    const evolution = IslandCove.stage(u.food || 0)
    const outfit = u.adopt ? evolution : 0
    const accessory =
      u.dress === 2
        ? edge('#ffce48', 'M96 22L85 -14L111 -3L131 -26L147 -3L174 -14L165 26Z') +
          stroke('#fff3b5', 4, 'M99 15L162 19') +
          oval(132, 9, 6, 6, '#f37453')
        : u.dress === 1
          ? edge('#ff755c', 'M141 38Q109 9 113 52Q118 66 141 48C169 80 180 24 141 38Z') +
            oval(142, 43, 9, 9, '#ffad73', 'stroke="#933b37" stroke-width="3"')
          : ''
    const style =
      outfit === 2
        ? edge('#0e7e96', 'M45 129Q107 161 182 123L180 139Q106 173 44 143Z') +
          edge(
            '#ffce54',
            'M114 143L123 157L140 160L128 172L129 189L114 180L97 187L100 171L89 158L106 156Z',
          ) +
          gleam(191, 60, 0.85) +
          gleam(24, 97, 0.7)
        : outfit === 1
          ? edge('#2fa99a', 'M132 143L159 137L164 153L148 171L135 161Z') +
            stroke('white', 3, 'M142 153L149 148L156 151')
          : ''
    const s = [0.95, 1.03, 1.09][outfit]
    return group(357 - 115 * s, 453 - 210 * s, s, FilmArt.actor(4, 0, 0, 1, 'junyi') + style + accessory)
  }
  const slots = [
    [151, 339],
    [151, 424],
    [44, 426],
    [569, 339],
    [569, 424],
    [676, 426],
  ]
  function main(u, highlight = -1) {
    const state = IslandCove.safe(u)
    const art =
      island(u, state.light) +
      wood(151, 376, false) +
      wood(569, 376, true) +
      state.places
        .map((spot, id) => {
          if (spot < 0 || !IslandCove.open(id, u.home)) return ''
          const [x, y] = slots[spot]
          return (
            '<g data-trinket="' +
            id +
            '" data-slot="' +
            spot +
            '" class="' +
            (id === highlight ? 'new-trinket' : '') +
            '">' +
            (id === 2 && state.light ? oval(x, y, 39, 39, '#fff9a8', 'opacity=".35"') : '') +
            trinket(id, x, y, 0.91) +
            (id === highlight ? gleam(x + 24, y - 25, 0.65) + gleam(x - 23, y + 2, 0.5) : '') +
            '</g>'
          )
        })
        .join('') +
      companion(u)
    return svg(720, 550, art, 'cove-picture')
  }
  const icon = (id) => svg(90, 90, trinket(id, 45, 50, 1.15), 'trinket-icon')
  const building = (i) =>
    svg(
      180,
      170,
      [
        house(90, 152, 1.46),
        group(85, 159, 0.92, fruitTree(0, 0)),
        tower(90, 160, 0.8, true),
        mill(90, 160, 1.12),
      ][i],
      'cove-building',
    )
  return { main, icon, building, slots }
})()
