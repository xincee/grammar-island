// Compile the original SVG layers into offline, script-free inline artwork.
const fs = require('node:fs')
const read = (name) => fs.readFileSync('assets/' + name + '.svg', 'utf8').trim()
const wrap = (s, from, to, cls) => {
  const start = s.indexOf(from),
    end = s.indexOf(to, start + 1)
  if (start < 0 || end < 0) throw Error('Missing layer ' + cls)
  return s.slice(0, start) + '<g class="' + cls + '">' + s.slice(start, end) + '</g>' + s.slice(end)
}
const cast = [0, 1, 2, 3].map((i) => {
  let s = read('t' + i)
  s = wrap(s, '<ellipse cx="38"', '</g>', 'eyes')
  if (i === 0) s = wrap(s, '<path fill="#ffda80"', '<path stroke="white"', 'flower')
  if (i === 1)
    s = s.replace(
      '<path fill="none" d="M60 73',
      '<ellipse class="voice" fill="#9e4450" stroke="none" cx="60" cy="79" rx="6" ry="5"/><path fill="none" d="M60 73',
    )
  if (i === 2) s = s.replace('<g stroke="#442e55"', '<g class="glasses" stroke="#442e55"')
  if (i === 3) s = s.replace('<g fill="#347bb7">', '<g class="cap" fill="#347bb7">')
  s = wrap(s, '<path d="M' + ['38 37', '16 61', '17 47', '14 58'][i], '</g></svg>', 'headArt')
  return s.replace('<svg ', '<svg class="actor tutor' + i + '" aria-hidden="true" ')
})
let s = read('seal')
s = wrap(s, '<ellipse cx="74"', '<ellipse cx="105"', 'eyes')
s = wrap(s, '<g fill="white">', '<g fill="#ffb2a1"', 'eyes')
s = wrap(s, '<path fill="url(#s)" d="M155', '<path fill="#ff804a"', 'tailArt')
s = wrap(s, '<path fill="#ff804a"', '<path fill="url(#s)" d="M54', 'scarf')
s = wrap(s, '<path fill="#22bfae"', '</g></svg>', 'bookArt')
s = s.replace(
  '<path d="M105 93',
  '<ellipse class="chew" cx="106" cy="103" rx="9" ry="6" fill="#a63e4e" stroke="none"/><path d="M105 93',
)
s = s.replace(
  '</svg>',
  '<g class="fishArt" fill="#46d5dc" stroke="#245369" stroke-width="3" stroke-linejoin="round"><path d="M174 112l24-14v28z"/><ellipse cx="158" cy="112" rx="25" ry="14"/><path fill="#ffd566" d="M152 99q9-14 17-5l-3 7z"/><circle cx="145" cy="110" r="2"/></g><g class="hearts" fill="#f96573"><path d="M202 60C163 36 195 19 202 36C211 17 241 38 202 60Z"/></g></svg>',
)
cast.push(s.replace('<svg ', '<svg class="actor junyi" role="img" aria-label="小海豹俊毅" '))
const output = 'const characterArt=' + JSON.stringify(cast) + '\n'
if (process.argv.includes('--check'))
  require('node:assert/strict').equal(fs.readFileSync('assets/actors.js', 'utf8'), output)
else fs.writeFileSync('assets/actors.js', output)
