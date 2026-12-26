const {strict:assert}=require('node:assert'),fs=require('node:fs'),crypto=require('node:crypto')
const bay=require('./assets/bay-lines.js'), progress=require('./assets/bay-progress.js')
const tracks=JSON.parse(fs.readFileSync('assets/bay-audio.js','utf8').slice('const BayAudio='.length))
const sha=x=>crypto.createHash('sha256').update(x).digest('hex')
assert.equal(bay.list.length,16)
assert.equal(Object.keys(bay.tracks).length,208)
assert.deepEqual(Object.keys(tracks).sort(),Object.keys(bay.tracks).sort())
let duration=0
for(const [key,[en,voice,speed]] of Object.entries(bay.tracks)){
 const {levels,digest,key:fingerprint}=tracks[key]
 assert.equal(sha(fs.readFileSync('assets/'+key)),digest,key)
 assert.equal(sha([en,voice,speed].join('|')),fingerprint,key)
 assert(/^[0-9a-f]{10,300}$/.test(levels) && levels.includes('f') && levels.includes('0') && new Set(levels).size>=5,key)
 duration+=levels.length*.04
}
console.log('PASS 208 offline conversation recordings, script and envelope integrity · '+Math.round(duration)+' s')
const book={}
for(let id=0;id<32;id++){
 const r=bay.route(id)
 assert.equal(r.lines.length,7)
 assert(bay.levels[id>>3])
 assert.notEqual(r.name,bay.route(id^1).name)
 for(const [i,line] of r.lines.entries()){
   assert(line.en && line.zh && line.src && bay.tracks[line.src][0]===line.en)
   if(!(i%2))continue
   const n=(i-1)/2
   assert(line.tip && line.extra && line.chunks.length>=3 && line.chunks.join(' ')===line.en,line.en)
   assert.equal(new Set([...line.chunks,line.extra]).size,line.chunks.length+1)
   assert.equal(bay.tracks[line.src][1],'af_heart')
   book[id]=progress.mark(book,id,n,'hint')
   assert(progress.valid(book))
   book[id]=progress.mark(book,id,n,'pass')
 }
 assert.deepEqual(progress.waiting(book[id]),[0,1,2])
 book[id]=progress.mark(book,id,1,'clear')
 assert.deepEqual(progress.waiting(book[id]),[0,2])
}
assert(progress.valid(book))
for(let i=0;i<4;i++){
 const {completed,open,todo}=progress.report(book,i)
 assert.equal(completed,8)
 assert.equal(open,undefined)
 assert.equal(todo.length,16)
}
for(const bad of [null,[],{32:book[0]},{1:{step:0,help:2,cleared:0}},{1:{step:3,help:1,cleared:2}},{1:{...book[0],draft:'x'}}])
 assert(!progress.valid(bad))
assert.deepEqual(progress.combine({0:{step:2,help:1,cleared:0}},{0:{step:3,help:6,cleared:4}}),{0:{step:3,help:7,cleared:4}})
console.log('PASS 32 dialogues, 96 learner turns, alternate choices, assisted practice and independent progress')
