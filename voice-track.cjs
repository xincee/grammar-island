const fs = require('node:fs'),
  crypto = require('node:crypto'),
  { execFileSync } = require('node:child_process'),
  assert = require('node:assert/strict')
const files = fs
  .readdirSync('assets')
  .filter((f) => /^a[012]_\d+\.m4a$/.test(f))
  .sort()
assert.equal(files.length, 144)
const file = 'assets/voice-data.js',
  prefix = 'const voiceTracks=',
  verify = process.argv.includes('--check')
const tracks = verify ? JSON.parse(fs.readFileSync(file, 'utf8').slice(prefix.length)) : {}
for (const name of files) {
  const path = 'assets/' + name
  const digest = crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex')
  if (!verify) {
    const data = execFileSync('ffmpeg', [
      '-loglevel',
      'error',
      '-i',
      path,
      '-ac',
      '1',
      '-ar',
      '8000',
      '-f',
      's16le',
      'pipe:1',
    ])
    const rms = []
    for (let i = 0; i < data.length; i += 640) {
      let power = 0
      for (let j = i; j < Math.min(i + 640, data.length); j += 2) power += data.readInt16LE(j) ** 2
      rms.push(Math.sqrt(power / 320))
    }
    const peak = [...rms].sort((a, b) => a - b)[Math.floor(rms.length * 0.95)]
    const levels = rms
      .map((v) =>
        Math.round(15 * Math.min(1, Math.max(0, (v / peak - 0.045) * 1.06) ** 0.55)).toString(16),
      )
      .join('')
    tracks[name] = { digest, levels }
  }
  const track = tracks[name]
  assert.equal(track.digest, digest, name)
  assert(
    /^[a-f0-9]+$/.test(track.levels) &&
      track.levels.includes('f') &&
      track.levels.includes('0') &&
      new Set(track.levels).size >= 5,
    name,
  )
}
assert.equal(Object.keys(tracks).length, files.length)
if (!verify) fs.writeFileSync(file, prefix + JSON.stringify(tracks) + '\n')
console.log('PASS 144 audio digests and varied 40 ms speech envelopes')
