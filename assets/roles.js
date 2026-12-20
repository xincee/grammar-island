// Swap who helps whom. Keep the characters fixed in space while the action changes direction.
const rolePairs = (() => {
  const face = (name) => '<img alt="" src="' + name + '.svg">'
  const me = '<span class="self-card" aria-hidden="true">我</span>'
  const sealFriend = ['俊毅', 'He', 'him', face('seal')]
  return [
    [['丹妮老师', 'She', 'her', face('t1')], sealFriend],
    [['我', 'I', 'me', me], sealFriend],
    [
      ['梦颖和章意', 'They', 'them', face('t0') + face('t2')],
      ['我和俊毅', 'We', 'us', me + face('seal')],
    ],
  ]
})()
function roleStage(step = 0, back = -1, scene = 0, direction = 0) {
  const room = rolePairs[scene],
    doer = room[direction],
    receiver = room[1 - direction],
    verb = ['She', 'He'].includes(doer[1]) ? 'helps' : 'help'
  const person = (p, i) =>
    '<div class="role-person ' +
    (i === direction ? 'helper' : 'helped') +
    '"><div class="role-avatar">' +
    p[3] +
    '</div><b>' +
    p[0] +
    '</b><small>' +
    (i === direction ? '帮忙的人' : '得到帮助的人') +
    '</small></div>'
  const explain = (who) =>
    who === 0
      ? '<b>谁在帮忙？</b> ' +
        doer[0] +
        '。这句话里，' +
        doer[0] +
        '是<strong>主语</strong>。用英语代词来表示，写成 <b>' +
        doer[1] +
        '</b>，这种写法叫<strong>主格</strong>。'
      : '<b>帮的是谁？</b> ' +
        receiver[0] +
        '。在这句话里，' +
        receiver[0] +
        '是<strong>宾语</strong>。用英语代词来表示，写成 <b>' +
        receiver[2] +
        '</b>，这种写法叫<strong>宾格</strong>。'
  const call = (n, d) => 'roleStage(' + [step, back, n, d].join(',') + ')'
  box(
    '谁帮谁？',
    '<div class="role-choices" aria-label="选择人物">' +
      ['她和他', '我和他', '他们和我们']
        .map(
          (t, i) =>
            '<button aria-pressed="' +
            (i === scene) +
            '" onclick="' +
            call(i, 0) +
            '">' +
            t +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="role-show ' +
      (direction ? 'reversed' : '') +
      '">' +
      person(room[0], 0) +
      '<div class="role-direction" aria-hidden="true"><svg viewBox="0 0 80 44"><path d="M4 26 H74 M60 15 L74 26 60 37" fill="none" stroke="#17786d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>♥</span></div>' +
      person(room[1], 1) +
      '</div><div class="role-caption"><b>' +
      doer[0] +
      '帮助' +
      receiver[0] +
      '。</b><div lang="en"><span>' +
      doer[1] +
      '</span> ' +
      verb +
      ' <span>' +
      receiver[2] +
      '</span>.</div></div>' +
      btn('交换角色，再看一次', call(scene, 1 - direction), 'primary') +
      '<div class="role-note">' +
      explain(0) +
      '</div><div class="role-note object">' +
      explain(1) +
      '</div>' +
      '<details class="term"><summary>为什么有时是 helps？</summary>' +
      info('在这几个例句里，开头是 He 或 She 时写 helps，开头是 I、We 或 They 时写 help。') +
      '</details>' +
      btn('轮到我来填词', 'roleTry(' + [step, back, scene, direction].join(',') + ')', 'soft') +
      btn(
        '回到入门课',
        step === 6 ? 'pronouns(' + back + ')' : 'basics(' + step + ',' + back + ')',
        'link',
      ),
  )
}
function roleTry(step, back, scene, direction, part = 0) {
  const room = rolePairs[scene],
    a = room[1 - direction],
    b = room[direction]
  const verb = ['He', 'She'].includes(a[1]) ? 'helps' : 'help'
  const words = part
    ? [b[1].toLowerCase() === 'i' ? 'I' : b[1].toLowerCase(), b[2]]
    : [a[1], a[2][0].toUpperCase() + a[2].slice(1)]
  const answer = part ? b[2] : a[1]
  if (Math.random() < 0.5) words.reverse()
  box(
    '换个方向，试着说',
    '<div class="sentence"><b>' +
      (part ? a[1] : '___') +
      ' ' +
      verb +
      ' ' +
      (part ? '___' : b[2]) +
      '.</b><p>' +
      a[0] +
      '帮助' +
      b[0] +
      '。</p></div>' +
      '<h3>' +
      (part ? '帮的是谁？' : '谁在帮忙？') +
      '</h3>' +
      words
        .map((word, i) => '<button class="option" data-role-word="' + i + '">' + word + '</button>')
        .join('') +
      '<div role="status" id="role-check"></div>' +
      btn('回到小剧场', 'roleStage(' + [step, back, scene, direction].join(',') + ')', 'link'),
  )
  const buttons = dlg.querySelectorAll('[data-role-word]'),
    note = $('#role-check')
  buttons.forEach(
    (button, i) =>
      (button.onclick = () => {
        if (words[i] !== answer) {
          note.innerHTML = info(
            part
              ? '想想 ' + b[0] + ' 正在接受帮助，应该用宾格。'
              : '这次是 ' + a[0] + ' 主动帮忙，要用主格。',
          )
          return
        }
        buttons.forEach((el) => (el.disabled = true))
        button.classList.add('correct-basic')
        tone()
        note.innerHTML =
          info(
            part
              ? a[1] + ' ' + verb + ' ' + b[2] + '. 你把两个角色都说清楚了。'
              : a[0] + '是主语，所以要用 ' + a[1] + '。',
          ) +
          (part
            ? btn(
                '回到入门课',
                step === 6 ? 'pronouns(' + back + ')' : 'basics(' + step + ',' + back + ')',
                'primary',
              )
            : btn(
                '再填另一个词',
                'roleTry(' + [step, back, scene, direction, 1].join(',') + ')',
                'primary',
              ))
      }),
  )
}
