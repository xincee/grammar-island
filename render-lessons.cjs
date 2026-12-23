const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  { promisify } = require('node:util'),
  exec = promisify(require('node:child_process').execFile),
  { chromium } = require('playwright')
const basic = require('vm').runInNewContext(fs.readFileSync('assets/app.js','utf8').split('const scenes = ')[1].split('\nconst example')[0])
const root = process.cwd(),
  files = [
    ...require('./seed.json').map((v,id)=>({id,level:id<4?'A1':id<8?'A2':'B1',v:v.map((x,j)=>j===3?basic[id][1]:x)})),
    ...require('./assets/curriculum.js'),
  ].filter(
    (x) =>
      process.argv.length === 2 ||
      process.argv.includes('--resume') ||
      process.argv.includes(String(x.id)),
  )
const img = (name) =>
  'data:image/svg+xml;base64,' + fs.readFileSync('assets/' + name + '.svg').toString('base64')
async function produce(p, x) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yfd-movie-'))
  try {
    const [title, en, rule, sentence, q, answer, , , why] = x.v
    await p.setContent(`<!doctype html><meta charset="utf-8"><style>
 *{box-sizing:border-box}body{margin:0;background:#aff0ef url("${img('sea')}") center 62%/100% auto;color:#143c51;font:600 27px "PingFang SC",sans-serif;padding:32px 42px}
 header{display:flex;align-items:center;gap:16px;height:76px}header b{border-radius:44px;background:#fff;display:flex;align-items:center;padding:5px 26px 5px 6px;gap:16px;font-weight:650}header img{width:74px}header span{margin-left:auto;background:#fff9df;color:#875327;border-radius:30px;padding:9px 23px;font-size:23px}
 main{margin-top:22px;background:#fffeff;border-radius:38px;padding:30px 42px;height:350px;box-shadow:0 9px #2c93aa44}
 small{display:block;font-size:25px;color:#007d72;font-weight:600;letter-spacing:2px}
 h1{margin:20px 0 0;font-size:42px;line-height:1.3}
 p{margin:15px 0 0;line-height:1.45;font-size:33px;font-weight:500}
 footer{display:flex;gap:14px;margin:24px auto 0;width:290px}i{height:9px;flex:1;border-radius:8px;background:#ffffff99}i.on{background:#106472}</style>
 <header><b><img src="${img('t0')}">梦颖老师 · 语法岛</b><span></span></header>
 <main><small></small><h1></h1><p></p></main><footer><i></i><i></i><i></i></footer>`)
    const parts =
      x.id === 100
        ? [
            ['She likes apples.', '她喜欢苹果。谁喜欢苹果？', '她喜欢苹果。试着找一找，谁喜欢苹果？'],
            [
              'She  →  她',
              '这句话在说她。She 在句子里担任的角色叫主语。',
              '是她。这句话在说她。这个词在句子里担任的角色，叫主语。',
            ],
            [
              'She is happy.',
              '她很开心。没有做动作，也能找到主语。谁很开心？还是 She。',
              '她很开心。这句话没有说她做了什么，但我们仍然知道，说的是她。她仍然是主语。',
            ],
            [
              'She likes apples.',
              '英语里，“她”作主语写 she。像 she 这样用来作主语的形式，叫主格。',
              '英语里的她，作主语时要写成 she。这种用来做主语的形式，叫主格。',
            ],
            [
              'I like her.',
              '我喜欢她。谁喜欢？我，所以主语是 I。喜欢谁？她，这里用 her。',
              '现在换成我喜欢她。谁喜欢？我。这里主语换成了我。喜欢谁？她。这时要用 her。',
            ],
            ['We are friends.', '我们是朋友。谁是朋友？我们。We 是“我们”的主格。', 'We are friends.'],
            [
              'We study together.',
              '米娅和我一起学习。谁一起学习？我们。用 We 开头。',
              '米娅和我一起学习。谁一起学习？我们。所以这里要用 We。',
            ],
          ]
        : x.id === 0
          ? [
              [
                'She reads every night.',
                '她每天晚上读书。这件事经常发生，英语用一般现在时。',
                '她每天晚上读书。这件事经常发生，英语里常用一般现在时表示习惯。',
              ],
              [
                'She  →  她',
                '谁读书？她。句子说的是她，She 就是主语。',
                '谁读书？她。这句话说的是她，所以她就是主语。',
              ],
              [
                'I read.   /   She reads.',
                '我读书。她读书。说到他、她或它这一个人或事物，表示动作的词通常要加 s。',
                '说我读书，用 read。说她读书，读这个词通常要多加一个字母 s。',
              ],
              [
                'She studies after school.',
                '她放学后学习。留意 study 变成了 studies。',
                'She studies after school.',
              ],
              [
                'She goes to school every day.',
                '她每天去上学。谁去？她。所以 go 要变成 goes。',
                '她每天去上学。谁去？她。表示去的这个词，要从 go 变成 goes。',
              ],
            ]
          : [
              [title, rule, rule],
              [sentence, en, sentence],
              [q.replace('___', answer), why, why],
            ]
    for (let j = 0; j < parts.length; j++) {
      const [heading, caption, text] = parts[j]
      const isEnglish = text === heading && j !== 0
      await p.evaluate(
        ({ j, heading, caption, level, title, total }) => {
          const set = (sel, v) => (document.querySelector(sel).textContent = v)
          set('span', level + ' · ' + title)
          set(
            'small',
            total === 3
              ? ['01  理解规则', '02  例句跟读', '03  题目解析'][j]
              : '跟着梦颖老师想一想 · ' + (j + 1) + ' / ' + total,
          )
          document.querySelector('footer').innerHTML = '<i></i>'.repeat(total)
          set('h1', heading)
          set('p', caption)
          document.querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i <= j))
          const main = document.querySelector('main')
          for (let n = 0; n < 15; n++) {
            document.querySelector('h1').style.fontSize = 42 - n + 'px'
            document.querySelector('p').style.fontSize = 33 - n * 0.6 + 'px'
            if (
              document.querySelector('p').getBoundingClientRect().bottom <=
              main.getBoundingClientRect().bottom - 18
            )
              return
          }
          throw Error('overflow ' + title)
        },
        { j, heading, caption, level: x.level, title, total: parts.length },
      )
      await p.screenshot({ path: dir + '/slide.png' })
      const english = path.join(root, process.env.VOICE_DIR || 'assets', 'a1_' + x.id + '.m4a')
      let audio = 'speech' + j + '.aiff'
      if (isEnglish) audio = english
      else
        await exec(
          'say',
          [
            '-v',
            'Tingting',
            '-r',
            '155',
            '-o',
            audio,
            text,
          ],
          { cwd: dir },
        )
      await exec(
        'ffmpeg',
        [
          '-loglevel',
          'error',
          '-y',
          '-loop',
          '1',
          '-framerate',
          '6',
          '-i',
          'slide.png',
          '-i',
          audio,
          '-af',
          'apad=pad_dur=1',
          '-ar',
          '44100',
          '-ac',
          '1',
          '-shortest',
          '-pix_fmt',
          'yuv420p',
          '-c:v',
          'libx264',
          '-threads',
          '2',
          '-preset',
          'veryfast',
          '-crf',
          '21',
          '-c:a',
          'aac',
          '-b:a',
          '72k',
          j + '.mp4',
        ],
        { cwd: dir },
      )
    }
    fs.writeFileSync(dir + '/list.txt', parts.map((_, i) => 'file ' + i + '.mp4').join('\n'))
    await exec(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'concat',
        '-i',
        'list.txt',
        '-c',
        'copy',
        '-movflags',
        '+faststart',
        dir + '/lesson.mp4',
      ],
      { cwd: dir },
    )
    fs.copyFileSync(dir + '/lesson.mp4', root + '/assets/' + x.id + '.mp4')
    console.log('Lesson', x.id)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
;(async () => {
  const b = await chromium.launch({ channel: 'chrome' })
  try {
    await Promise.all(
      [0, 1, 2].map(async () => {
        const p = await b.newPage({ viewport: { width: 960, height: 540 } })
        while (files.length) {
          const x = files.shift()
          if (process.argv.includes('--resume') && fs.existsSync('assets/' + x.id + '.mp4')) continue
          await produce(p, x)
        }
      }),
    )
  } finally {
    await b.close()
  }
})()
