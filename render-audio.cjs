const { execFileSync: run } = require('node:child_process'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path')
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'island-speech-'))
try {
  for (const x of require('./assets/curriculum.js')) {
    for (const [age, text] of x.scenes.entries()) {
      const output = 'assets/a' + age + '_' + x.id + '.m4a',
        file = temp + '/voice.aiff'
      fs.rmSync(file, { force: true })
      run('say', ['-v', 'Samantha', '-r', String([130, 150, 165][age]), '-o', file, text])
      run('ffmpeg', [
        '-loglevel',
        'error',
        '-y',
        '-i',
        file,
        '-af',
        'apad=pad_dur=0.25',
        '-c:a',
        'aac',
        '-b:a',
        '64k',
        output,
      ])
    }
    console.log('Rendered', x.id)
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true })
}
