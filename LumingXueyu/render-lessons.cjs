// Assemble original local illustrations, checked examples and a single aligned
// audio stream into interactive, seekable videos. Output stays in staging until
// video-index.cjs verifies the complete set and the caller installs it.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {createHash}=require('node:crypto'),assert=require('node:assert/strict')
const {chromium}=require('./offline-tests/node_modules/playwright')
const {PNG}=require('./offline-tests/node_modules/playwright-core/lib/utilsBundle.js')
const folder=path.resolve(process.argv[2]||'releases/film-stage')
const text=file=>fs.readFileSync(file,'utf8')
const stage=(name)=>path.join(folder,name)
const read=name=>JSON.parse(text(stage(name)))
const fps=12,w=960,h=540
const bank=[...require('./seed.json').map((v,id)=>({id,v,level:id<4?'A1':id<8?'A2':'B1'})),...require('./assets/curriculum.js')]
const notes=require('./assets/lens-notes.js'),scripts=require('./assets/film-cues.js')
const answers=read('replies.json')
const art=vm.runInNewContext(text('assets/harbor-art.js')+'\n'+text('assets/harbor.js').split('function skiffCast')[0]+'\n;({logo:compassLogo(),scenes:[0,1,2,3].map(k=>HarborArt.banner(k))})')
const cast=vm.runInNewContext(text('assets/actors.js')+'\n;characterArt')
const deer=cast[0].replace(/<circle cx="60" cy="60" r="59"[^>]*\/>/,'').replace('<path fill="none" d="M60 73','<ellipse class="voice" cx="60" cy="80" rx="5" ry="5" stroke-width="2" fill="#e87479"/><path fill="none" d="M60 73')
const otter=text('assets/laomi.svg').replace(/<circle cx="80" cy="80" r="79"[^>]*\/>/,'')
const seal=cast[4].replace('viewBox="0 0 240 230"','viewBox="10 2 200 200"')
const styles=text('film-board.css')
const html='<!doctype html><meta charset="utf-8"><style>'+styles+'</style><body lang="zh-CN">'+
  '<div class="coast"></div><header><b>'+art.logo+'<span></span></b><aside></aside></header>'+
  '<main><label><strong></strong><span class="teacher"></span><span class="cue"></span></label>'+
  '<h1 lang="en"><span></span></h1><section></section></main><div class="portrait"></div><footer></footer></body>'
const esc=x=>x.replaceAll('&','&amp;').replaceAll('<','&lt;')
const digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const layout=[]
const cache=new Map()
function content(x,j,late){
  const [title,,, ,question,answer,d1,d2]=x.v
  const [contrast,rule,tip,reason]=scripts[x.id]
  const [line,translation]=notes[x.id].rows[1]
  assert.equal(answers[x.id].line,question.replace('___',answer))
  const order=[answer,d1,d2].sort((a,b)=>a.toLowerCase().localeCompare(b.toLowerCase()))
  const [before,after]=question.split('___').map(esc)
  const solved=before+'<mark>'+esc(answer)+'</mark>'+after
  const choices='<div class="options" lang="en">'+order.map(v=>'<b>'+esc(v)+'</b>').join('')+'</div>'
  const headings=[esc(contrast).replaceAll('  ·  ',' <em>·</em> ').replaceAll('  →  ',' <em>→</em> '),esc(line),before+'<span class="gap">___</span>'+after,solved]
  const captions=['<p>'+esc(rule)+'</p>','<p>'+esc(translation)+'</p><small>'+(late?'轮到你了，试着读一遍。':'听一遍，留意老师在哪里停顿。')+'</small>',
    '<p>'+esc(tip)+'</p>'+choices,'<p>'+esc(reason)+'</p>']
  const presenter=j===1||j===3&&!late?'老米老师':j===2?'俊毅':'梦颖老师'
  return {k:j,heading:headings[j],caption:captions[j],title,level:x.level,presenter,
    action:['讲规则','跟着读','自己选','看解析'][j],indicator:['',late?'换你来读':'示范','想一想',late?'为什么':'听答案'][j],
    coast:art.scenes[['A1','A2','B1','B2'].indexOf(x.level)],art:presenter==='老米老师'?otter:presenter==='俊毅'?seal:deer}
}
async function board(page,x,j,late=false){
  const data=content(x,j,late)
  const sizes=await page.evaluate(async d=>{
    const $=q=>document.querySelector(q)
    document.body.dataset.k=d.k
    $('.coast').innerHTML=d.coast
    $('header b span').textContent=d.level+'  ·  '+d.title
    $('header aside').innerHTML='<strong>0'+(d.k+1)+' / 04</strong>'+[0,1,2,3].map(i=>'<i class="'+(i===d.k?'active':i<d.k?'done':'')+'"></i>').join('')
    $('label strong').textContent=d.action
    $('.teacher').textContent=d.presenter
    $('.cue').hidden=!d.indicator
    $('.cue').textContent=d.indicator
    $('h1 span').innerHTML=d.heading
    $('section').className=d.k===2?'choices':''
    $('section').innerHTML=d.caption
    $('.portrait').className='portrait'
    $('.portrait').innerHTML=d.art
    await document.fonts.ready
    const fit=(node,minimum,highest,within)=>{
      for(let i=highest;i>=minimum;i--){
        node.style.fontSize=i+'px'
        if(within())return i
      }
      throw Error('No fit for '+d.title+'/'+d.k+' '+node.textContent)
    }
    // A two-line contrast reads as two complete examples. Keep short pairs
    // together, with a divider only where there is space for both on one line.
    const divided=d.k===0 && d.heading.split(' <em>·</em> ').length===2
    if(divided){
      const row=$('h1 span')
      row.style.whiteSpace='nowrap'
      $('h1').style.fontSize='50px'
      if(row.scrollWidth>622)row.innerHTML=d.heading.replace(' <em>·</em> ','<br>')
      row.style.whiteSpace=''
    }
    const title=fit($('h1'),33,divided&&!$('h1 br')?50:61,()=>$('h1 span').offsetHeight<=124 && $('h1').scrollWidth<=626)
    const options=$('.options')?fit($('.options'),23,36,()=>$('.options').scrollWidth<=811):0
    let caption=fit($('section p'),24,d.k===2?31:36,()=>{
      const children=[...$('section').children]
      return children[0].getBoundingClientRect().top>=$('section').getBoundingClientRect().top-1 &&
        children.at(-1).getBoundingClientRect().bottom<=$('section').getBoundingClientRect().bottom+1 &&
        children.every(n=>n.scrollWidth<=811)
    })
    if((d.k===0||d.k===3) && $('section p').offsetHeight>caption*1.65){
      const p=$('section p'),s=p.textContent,original=p.innerHTML
      const cuts=[...s].flatMap((char,i)=>'。，？'.includes(char)&&i+1<s.length?[i+1]:[])
      const score=i=>Math.abs(s.length-2*i)+(s[i-1]==='，'?3:0)
      cuts.sort((a,b)=>score(a)-score(b))
      let pair=false
      for(const i of cuts){
        p.innerHTML=s.slice(0,i)+'<br>'+s.slice(i)
        for(let size=caption;size>=caption-4;size--){
          p.style.fontSize=size+'px'
          if(p.offsetHeight<=2.76*size){pair=true;caption=size;break}
        }
        if(pair)break
      }
      if(!pair){p.innerHTML=original;p.style.fontSize=caption+'px'}
    }
    if($('header b').offsetHeight>60 || $('header b span').offsetHeight>52 || $('label').offsetWidth>642)throw Error('Header overlap '+d.title)
    return [title,caption,options]
  },data)
  layout.push([x.id,j,late,...sizes])
  const shot=await page.screenshot()
  if(process.argv.includes('--samples'))fs.writeFileSync(stage('board-'+x.id+'-'+j+(late?'b':'')+'.png'),shot)
  const pixels=PNG.sync.read(shot).data
  const key=j+'-'+data.presenter
  if(!cache.has(key)){
    const clips=[]
    for(const state of ['open','closed']){
      await page.evaluate(c=>document.querySelector('.portrait').className='portrait '+c,state)
      const clip=await page.screenshot({clip:{x:717,y:122,width:184,height:184}})
      clips.push(PNG.sync.read(clip).data)
    }
    cache.set(key,clips)
  }
  return {pixels,clips:cache.get(key)}
}
const rateColor=Buffer.from([11,135,114,255]),waitColor=Buffer.from([246,164,44,255])
function frame(slide,t,n,level,prior,waiting) {
  const rgba=Buffer.from(slide.pixels)
  const blink=t%45===20 || t%58===34
  const speaking=level>=2 && (t%4!==2 || prior<2)
  if(blink||speaking){
    const src=slide.clips[blink?1:0]
    for(let row=0;row<184;row++)src.copy(rgba,((122+row)*w+717)*4,row*736,(row+1)*736)
  }
  const color=waiting?waitColor:rateColor, p=Math.ceil((t+1)/n*838)
  for(let y=492;y<499;y++)rgba.fill(color,(y*w+61)*4,(y*w+61+p)*4)
  return rgba
}
async function encode(x,timeline,slides){
  const target=stage(x.id+'.mp4')
  const s=timeline.starts.slice(1).map(t=>(t/fps).toFixed(7))
  const proc=spawn('ffmpeg',['-v','error','-hide_banner','-nostdin','-y','-f','rawvideo','-pix_fmt','rgba','-s','960x540',
    '-r',String(fps),'-i','pipe:0','-i',stage('lesson-'+x.id+'.wav'),'-map','0:v:0','-map','1:a:0',
    '-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-threads','3','-crf','20','-g','1500',
    '-sc_threshold','0','-force_key_frames',s.join(','),'-c:a','aac','-b:a','72k','-movflags','+faststart',
    '-metadata','title=鹿鸣学语 · '+x.v[0],target],{stdio:['pipe','ignore','inherit']})
  const closed=once(proc,'close')
  let pipeError
  proc.stdin.on('error',e=>pipeError=e)
  try{
    for(let j=0;j<4;j++){
      const count=timeline.frames[j]
      for(let t=0;t<count;t++){
        const f=timeline.starts[j]+t
        const replay=j===1&&t>=timeline.repeatAt
        const detail=j===3&&t>=timeline.reasonAt
        const slide=slides[replay?4:detail?5:j]
        const raw=frame(slide,t,count,timeline.levels[f],timeline.levels[f-1],replay||(j===2&&count-t<=40))
        if(pipeError)throw pipeError
        if(!proc.stdin.write(raw))await once(proc.stdin,'drain')
      }
    }
    proc.stdin.end()
    const [status]=await closed
    assert.equal(status,0,'encoding failed for '+x.id)
  }catch(e){proc.kill();await closed;throw e}
}
;(async()=>{
  const ids=process.argv.slice(3).filter(s=>/^\d+$/.test(s)).map(Number)
  const list=bank.filter(x=>!ids.length||ids.includes(x.id))
  assert(list.length&&list.length===(ids.length||72))
  const browser=await chromium.launch({...require('./chrome-audio.cjs'),headless:true})
  try{
    const page=await browser.newPage({offline:true,viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:'reduce'})
    await page.setContent(html)
    let active=null,n=0
    for(const x of list){
      const timeline=read('lesson-'+x.id+'.json')
      assert.equal(timeline.sha256,digest(stage('lesson-'+x.id+'.wav')))
      const screens=[]
      for(const j of [0,1,2,3])screens.push(await board(page,x,j))
      for(const j of [1,3])screens.push(await board(page,x,j,true))
      if(active)await active
      if(!process.argv.includes('--layout-only')){
        active=encode(x,timeline,screens)
        active.catch(()=>{})
      }
      n++
      if(n%6===0||n===list.length)console.log('Composed',n,'/',list.length)
    }
    await active
    fs.writeFileSync(stage('layout'+(ids.length?'-sample':'')+'.json'),JSON.stringify(layout))
    console.log('PASS',layout.length,'boards, captions and choices fit')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

