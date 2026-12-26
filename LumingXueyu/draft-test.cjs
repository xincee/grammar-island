const assert=require('node:assert/strict')
const e=require('./assets/draft-desk.js')
const posts=require('./assets/draft-posts.js')
const valid=[
  "Can she go now?","I can swim, and he can too.","I have a dog. It runs every day.","They are here.",
  "When I was little, she was my hero.","She loves to read.","He will read it tomorrow.",
  "My friends and I are ready.","I suggest he go to the office.","I have been to the island twice.",
  "Read this book.","Those books cost two dollars.","This child can play.","Can I help with the party?",
  "A friend of mine called.","A can fell off a shelf.","I know that reports are due.",
  "We saw that boats were waiting.","She has left town.","I want her to swim.",
  "If I were there, I would help.","Please save two seats.","The word 'i' is a letter.",
  "The word ‘i’ is a letter.","Can you tell me what this book is about?","We are open from 9 to 5.",
  "I like apples. They taste good.","I was glad to see them.","I heard that books cost less online.",
  "It was the best I had ever seen.","They study English together.","I found this book yesterday.",
  "I've been working all day.","I have read the last two reports.","She said that hats look nice.",
  "I saw her yesterday.","His name is Tom.","My sister and she are coming.","My brother and he don't swim.",
  "Come to see me when you can.","The captain said that boats are safe.","She and I have finished.",
  "I think I am right.","General information: i@example.org","I've known him for years.",
  "She works hard. I work with her.","This is for him.","They have to go.","If she were here, she would sing.",
  "I have read the book I bought.","Ben and I don't agree.","Go to the store with her.",
  "If only I were a bird!","I have an idea.","I am here.\nCan I help?","Let me see the map.",
  "That book is here.","Two day trips were enough.","Can she see us?","What do you want?",
]
for(const text of valid)assert.deepEqual(e.inspect(text),[],text)
const samples=[
  ['I is here.','I am here.'],['He have a map.','He has a map.'],
  ['🦭 i like red.','🦭 I like red.'],['It don’t cost much.',"It doesn't cost much."],
  ['They has ate.','They have eaten.'],['Didn’t went','Didn’t go'],['This books are here.','These books are here.'],
  ['That boats are green.','Those boats are green.'],["They doesn't plays here.","They don't play here."],
  ['Him can sends the notes to we.','He can send the notes to us.'],['She\tare on time.','She\tis on time.'],
  ['He is here. We was there. You is nice.','He is here. We were there. You are nice.'],
  ['I can eats. I can eats.','I can eat. I can eat.'],['We have chose the best photos.','We have chosen the best photos.']
]
function corrected(s) {
 const items=e.inspect(s)
 assert(!items.some((v,i)=>i&&items[i-1].end>v.at))
 return items.reverse().reduce((s,x)=>e.patch(s,x),s)
}
for(const [text,expected] of samples)assert.equal(corrected(text),expected,text)
console.log('PASS',valid.length,'clean texts and',samples.length,'edits, punctuation, compounds, embedded clauses and Unicode offsets')
assert.equal(posts.length,12)
for(const m of posts){
 assert.equal(e.inspect(m.source).length,3,m.title)
 assert.equal(corrected(m.source),m.target,m.title)
 assert.deepEqual(e.inspect(m.target),[],m.title)
 for(const [q,key,f1,f2,why] of [m.quiz,m.again]){
   assert.equal(q.split('___').length,2)
   assert.equal(new Set([key,f1,f2]).size,3)
   assert(why.length>5)
   assert.deepEqual(e.inspect(q.replace('___',key)),[],q)
 }
}
console.log('PASS 12 authored editing tasks, 36 corrections and 24 transfer questions')
const h=e.journal()
h.remember('a');h.remember('ab')
assert.equal(h.back('abc'),'ab');assert.equal(h.back('ab'),'a')
assert.equal(h.forward('a'),'ab')
h.remember('new');assert(!h.forwardReady)
h.sync();assert(!h.backReady)
const x=e.inspect('She are nice.')[0]
assert.equal(e.patch('She was nice.',x),null)
assert.equal(e.patch('a'.repeat(3000),{at:0,end:1,before:'a',after:'aa'}),null)
assert.equal(e.patch('abc',{at:-1,end:2,before:'a',after:'b'}),null)
const progress=e.merge(e.finish({},0,false),e.finish({},11,true))
assert(e.valid(progress))
assert.deepEqual(progress,{fixed:2049,solo:2048})
for(const bad of [null,[],{},-1,'x',{fixed:5,solo:2},{fixed:4096,solo:0},{fixed:2,solo:0,essay:'no'},{fixed:2,solo:1.2}])assert(!e.valid(bad))
console.log('PASS reversible changes, stale or oversized edit rejected and isolated completion masks')
const Review=require('./assets/essay-review.js')
{
 const source='The cat run. I did went. The cat sat.'
 const suggestions=[
  {before:'run',after:'runs',reason:'猫只有一只。'},
  {before:'did went',after:'did go',reason:'did 加原形。'},
  {before:'cat',after:'dog',reason:'重复'},
  {before:'went',after:'jump',reason:'重叠'},
  {before:'missing',after:'there',reason:'不存在'},
 ]
 const data={praise:'句意清楚。',edits:suggestions,sample:'Try again.'}
 const r=Review.parse(JSON.stringify(data),source)
 assert.equal(r.skipped,3)
 assert.equal(r.items.length,2)
 assert.equal(Review.render(source,r.items,new Set([0,1])),'The cat runs. I did go. The cat sat.')
 assert.equal(Review.render(source,r.items,new Set([1])),'The cat run. I did go. The cat sat.')
 assert.equal(Review.render('modified',r.items,new Set()),null)
 assert.equal(Review.parse(JSON.stringify(data),'runaway').items.length,0)
 assert.equal(Review.parse(JSON.stringify(data),'run').items.length,1)
 for(const invalid of ['',null,'[]','{}','{"praise":3}',JSON.stringify({...data,edits:[...suggestions,null]})])assert.equal(Review.parse(invalid,source),null)
 assert.equal(Review.render('a'.repeat(3000),[{at:0,end:1,before:'a',after:'ab'}],new Set([0])),null)
 console.log('PASS exact unique quote matching, overlapping, repeated, malformed and oversized model edits')
}
