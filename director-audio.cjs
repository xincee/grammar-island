const { execFileSync } = require('node:child_process')
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  assert = require('node:assert/strict')
const crypto = require('node:crypto')
const studio = require('./assets/screenplay.js')
const verify = process.argv.includes('--check')
const manifest = 'assets/film-tracks.json'
const digests = verify ? JSON.parse(fs.readFileSync(manifest, 'utf8')) : {}
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'junyi-studio-'))
try {
  const seen = new Map()
  for (let id = 0; id < 36; id++) {
    const m = studio.mission(id)
    for (const line of studio.endings(m)) {
      const fn = studio.track(line),
        location = 'assets/' + fn
      if (seen.has(fn)) {
        assert.equal(seen.get(fn), line.line)
        continue
      }
      seen.set(fn, line.line)
      if (!verify) {
        const aiff = path.join(dir, 'actor.aiff')
        fs.rmSync(aiff, { force: true })
        execFileSync('say', ['-v', 'Samantha', '-r', '137', '-o', aiff, line.line], { timeout: 15000 })
        execFileSync(
          'ffmpeg',
          [
            '-loglevel',
            'error',
            '-y',
            '-i',
            aiff,
            '-af',
            'apad=pad_dur=0.2',
            '-c:a',
            'aac',
            '-b:a',
            '64k',
            location,
          ],
          { timeout: 15000 },
        )
      }
      const data = fs.readFileSync(location),
        digest = crypto.createHash('sha256').update(data).digest('hex')
      assert(data.length > 4000)
      if (verify) assert.equal(digests[fn], digest, fn)
      else digests[fn] = digest
    }
  }
  if (!verify) fs.writeFileSync(manifest, JSON.stringify(digests, null, 2) + '\n')
  assert.equal(Object.keys(digests).length, seen.size)
  assert.equal(fs.readdirSync('assets').filter((x) => /^take-.*\.m4a$/.test(x)).length, seen.size)
  console.log('PASS', seen.size, 'distinct local sentence recordings for 36 director missions')
} finally {
  fs.rmSync(dir, { recursive: true, force: true })
}
