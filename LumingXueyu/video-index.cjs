// Verify the final packet timeline in each MP4 before installing it. No ffmpeg
// is required to recheck the installed payload against the generated index.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm')
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict'),{createHash}=require('node:crypto')
const bank=[...require('./seed.json').map((v,id)=>({id,v})),...require('./assets/curriculum.js')]
const cues=require('./assets/film-cues.js'), notes=require('./assets/lens-notes.js')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const source=x=>hash(JSON.stringify([x.v,cues[x.id],notes[x.id].rows[1]]))
const read=file=>fs.readFileSync(file)
const check=process.argv[2]==='--check'
const stage=path.resolve(check?'assets':process.argv[2]||'releases/film-stage')
const json=file=>JSON.parse(read(path.join(stage,file)))
const index='assets/video-index.js'
const {chapters,movies}=check?vm.runInNewContext(read(index).toString()+'\n;({chapters:lessonChapters,movies:filmDetails})'):{chapters:{},movies:{}}
const replies=check?null:json('replies.json')
const frameRate=12
let frames=0,seconds=0
assert.equal(bank.length,72)
assert.equal(Object.keys(cues).length,72)
for(const x of bank){
  const {id,v}=x
  const video=path.join(stage,id+'.mp4'), reply=path.join(stage,'reply-'+id+'.m4a')
  const line=v[4].replace('___',v[5])
  assert(cues[id].length===4&&cues[id].every(t=>typeof t==='string'&&t.trim()))
  if(!check){
    const plan=json('lesson-'+id+'.json')
    const info=JSON.parse(execFileSync('ffprobe',['-hide_banner','-v','error','-show_entries',
      'stream=index,codec_name,codec_type,time_base,duration,width,height,sample_rate,channels,nb_frames:packet=stream_index,dts,pts,flags',
      '-of','json',video],{maxBuffer:2*1024*1024,encoding:'utf8'}))
    const [vstream,astream]=info.streams
    const vpack=info.packets.filter(x=>x.stream_index===0),apack=info.packets.filter(x=>x.stream_index===1)
    assert.equal(vstream.codec_name,'h264')
    assert.equal(astream.codec_name,'aac')
    assert.equal(+astream.sample_rate,24000)
    assert.equal(astream.channels,1)
    assert.equal(vstream.width,960);assert.equal(vstream.height,540)
    assert.equal(vpack.length,plan.levels.length)
    assert.equal(+vstream.nb_frames,plan.frames.reduce((a,b)=>a+b,0))
    assert(Math.abs(+astream.duration-vpack.length/frameRate)<.003,'audio duration '+id)
    assert(Math.abs(+vstream.duration-vpack.length/frameRate)<.003,'video duration '+id)
    for(let i=1;i<apack.length;i++)assert.equal(apack[i].dts-apack[i-1].dts,1024,'AAC packet '+id)
    const [num,den]=vstream.time_base.split('/').map(Number)
    vpack.map(v=>v.pts).sort((a,b)=>a-b).forEach((pts,i)=>assert(Math.abs(pts*num/den-i/frameRate)<.0001))
    const starts=vpack.filter(p=>p.flags.includes('K')).map(p=>p.pts*num/den)
    assert.equal(starts.length,4,'keyframe count for '+id)
    assert(starts.every((t,j)=>Math.abs(t-plan.starts[j]/frameRate)<.0001 && (!j||t>starts[j-1]+1)),'keyframe timing '+id)
    assert.equal(replies[id].line,line)
    assert.equal(hash(read(reply)),replies[id].digest)
    const round=t=>Number(t.toFixed(4))
    chapters[id]=starts.map(round)
    movies[id]={line,frames:vpack.length,repeat:round((plan.starts[1]+plan.repeatAt)/frameRate),
      why:round((plan.starts[3]+plan.reasonAt)/frameRate),video:hash(read(video)),reply:hash(read(reply)),source:source(x)}
  }
  const data=movies[id],marks=chapters[id]
  assert.equal(data.source,source(x),'outdated teaching material for '+id)
  assert.equal(data.line,line)
  assert.equal(hash(read(video)),data.video,'movie payload '+id)
  assert.equal(hash(read(reply)),data.reply,'reply payload '+id)
  assert(marks.length===4&&marks[0]===0&&data.repeat>marks[1]&&marks[2]-data.repeat>1)
  assert(marks[3]-marks[2]>3.4 && data.why>marks[3]&&data.why<data.frames/frameRate-1)
  frames+=data.frames
  seconds+=data.frames/frameRate
}
assert.equal(Object.keys(movies).length,72)
assert.equal(Object.keys(chapters).length,72)
if(!check){
  const result='const lessonChapters='+JSON.stringify(chapters)+'\nconst filmDetails='+JSON.stringify(movies)+'\n'
  fs.writeFileSync(path.join(stage,'video-index.js'),result)
  if(process.argv.includes('--install')){
    for(const x of bank)for(const file of [x.id+'.mp4','reply-'+x.id+'.m4a']){
      fs.copyFileSync(path.join(stage,file),'assets/'+file+'.tmp')
      fs.renameSync('assets/'+file+'.tmp','assets/'+file)
    }
    fs.writeFileSync(index+'.tmp',result)
    fs.renameSync(index+'.tmp',index)
  }
  console.log('PASS 72 mono AAC tracks, constant 1024-sample DTS steps, no MP4 timeline gaps, all 288 chapter keyframes aligned')
}
console.log('PASS 72 illustrated lessons, '+frames+' frames, '+seconds.toFixed(1)+' s, 288 chapters and 72 native-model solution recordings match the curriculum')

