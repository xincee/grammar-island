// Run against source or the freshly extracted Android learner APK. Uses virtual
// audio and a local file origin with networking disabled. This is not Android.
const {chromium}=require('./offline-tests/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {pathToFileURL}=require('node:url')
const {createHash}=require('node:crypto')
const apk=process.argv[2], folder=apk?fs.mkdtempSync(path.join(require('node:os').tmpdir(),'luming-films-')):process.cwd()
const image=process.env.FILM_SHOTS
const browserOptions=require('./chrome-audio.cjs')
;(async()=>{
  let browser
  try{
    if(apk)execFileSync('/usr/bin/unzip',['-q',path.resolve(apk),'assets/*','-d',folder])
    browser=await chromium.launch(browserOptions)
    const p=await browser.newPage({locale:'zh-CN',offline:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
    const faults=[]
    p.on('pageerror',e=>faults.push(e.message))
    p.on('request',r=>{if(/^https?:/.test(r.url()))faults.push('outside request')})
    p.setDefaultTimeout(5800)
    await p.goto(pathToFileURL(path.join(folder,'assets/index.html')).href)
    const ready=()=>p.waitForFunction(()=>typeof u!=='undefined'&&!!u)
    await ready()
    await p.evaluate(async()=>{u.age=0;u.mute=true;go(1);await save()})
    const open=async id=>{
      await p.evaluate(i=>learn(i),id)
      await p.click('.lesson-movie summary')
      await p.waitForFunction(()=>document.querySelector('.lesson-movie video')?.readyState>=1)
      await p.evaluate(()=>document.querySelector('.lesson-movie').scrollIntoView({block:'start'}))
    }
    const shot=async name=>{
      if(!image)return
      await p.evaluate(()=>document.querySelector('.lesson-movie').scrollIntoView({block:'start'}))
      await p.waitForFunction(()=>document.querySelector('.lesson-movie video')?.readyState>=2)
      await p.waitForTimeout(370)
      await p.screenshot({path:path.join(image,'film-'+name+'.png')})
    }
    const video=()=>p.locator('.lesson-movie video')
    const seek=t=>video().evaluate((v,t)=>new Promise((resolve,reject)=>{
      v.pause()
      v.addEventListener('seeked',()=>requestAnimationFrame(()=>resolve(v.currentTime)),{once:true})
      v.addEventListener('error',()=>reject(Error('seek error')),{once:true})
      v.currentTime=t
    }),t)
    const byStep=n=>p.locator('.film-jumps [data-step="'+n+'"]')
    const playing=media=>media.evaluate(v=>!v.paused&&v.readyState>=2)
    const layout=async()=>{
      for(const w of [320,346,390,768,1280]){
        await p.setViewportSize({width:w,height:860})
        const report=await p.evaluate(()=>{
          const root=document.querySelector('.lesson-movie')
          const small=[...root.querySelectorAll('button')].filter(b=>b.getClientRects().length&&b.getBoundingClientRect().height<43.9)
          return [document.documentElement.scrollWidth-innerWidth,root.scrollWidth-root.clientWidth,small.map(x=>x.textContent)]
        })
        assert(report[0]<2&&report[1]<2&&!report[2].length,JSON.stringify({w,report}))
      }
      await p.setViewportSize({width:390,height:844})
    }
    await open(100)
    const [intro,example,quiz,answer]=await p.evaluate(()=>lessonChapters[100])
    assert.equal(intro,0)
    assert.match(await p.innerText('.film-notes'),/主格/)
    await layout()
    // Check every title against the native video slot, including the longest
    // mixed English/Chinese one. No layout change when playback begins.
    for(const width of [320,344,390,510,768,1280]){
      await p.setViewportSize({width,height:840})
      const result=await p.evaluate(async()=>{
        const v=document.querySelector('.lesson-movie video'),cover=document.querySelector('.film-cover')
        const bg=new Image()
        bg.src=v.poster
        await bg.decode()
        const heading=cover.querySelector('strong'),label=cover.querySelector('.film-start'),old=heading.textContent
        const issues=[],ids=Object.keys(filmDetails)
        for(const key of ids){
          const title=get(+key).v[0]
          heading.textContent=title
          const box=cover.getBoundingClientRect(),art=cover.querySelector('.art svg').getBoundingClientRect()
          if(!title||!art.width||Math.abs(box.height-box.width*9/16)>1||heading.scrollWidth>heading.clientWidth+1||
             Math.max(heading.getBoundingClientRect().right,label.getBoundingClientRect().right)>art.left+.5||
             label.getBoundingClientRect().bottom>box.bottom)issues.push([key,title])
        }
        heading.textContent=old
        return [ids.length,old,v.getAttribute('poster'),issues]
      })
      assert.deepEqual(result,[72,'人称代词','island.svg',[]],JSON.stringify({width,result}))
    }
    await p.setViewportSize({width:390,height:844})
    await shot('intro')
    await p.waitForFunction(()=>document.querySelector('.lesson-movie video').readyState>=3)
    // Fake only the buffering flags. The next click exercises real local playback.
    await video().evaluate(v=>{
      for(const [key,value] of Object.entries({paused:false,seeking:true,currentTime:lessonChapters[100][1]})){
        Object.defineProperty(v,key,{configurable:true,value})
      }
      v.dispatchEvent(new Event('waiting'))
    })
    await p.locator('.film-loading').waitFor({state:'visible'})
    assert.match(await p.innerText('.film-loading'),/跟着读/)
    await video().evaluate(v=>{
      for(const key of ['paused','seeking','currentTime'])delete v[key]
      v.dispatchEvent(new Event('canplay'))
    })
    assert.equal(await p.locator('.film-loading').textContent(),'')
    console.log('PASS 72 teacher video covers at six widths, decoded local poster, chapter wait and recovery')
    await p.click('.film-cover')
    await p.waitForFunction(()=>document.querySelector('video').currentTime>.04)
    assert(await video().evaluate(v=>v.controls))
    assert.equal(await p.locator('.film-cover').isVisible(),false)
    await byStep(1).click()
    await p.waitForFunction(t=>document.querySelector('video').currentTime>t+.1,example)
    await p.click('.film-speed')
    assert(Math.abs(await video().evaluate(v=>v.playbackRate)-.8)<.001)
    assert.match(await p.innerText('.film-notes'),/We are friends/)
    await p.click('.film-text')
    assert(!await p.locator('.film-notes').isVisible())
    await p.click('.film-text')
    assert(await p.locator('.film-notes').isVisible())
    await p.click('.film-speed')
    assert.equal(await video().evaluate(v=>v.playbackRate),1)
    await seek(quiz-.7)
    assert.match(await p.innerText('.film-notes'),/轮到你读/)
    await shot('turn')
    await p.evaluate(()=>{pauseIslandMedia();go(1)})
    // A second guest on the same device must not be shown the first guest's place.
    await p.evaluate(()=>{
      const key='visitor-2026-12-26-39'
      localStorage.setItem(key,JSON.stringify({...defaultLearner(),age:0}))
      localStorage.setItem('guestSlot',key)
    })
    await p.reload()
    await ready()
    await open(100)
    assert.equal(await p.locator('.film-resume').count(),0)
    await p.evaluate(()=>localStorage.removeItem('guestSlot'))
    await p.reload()
    await ready()
    await open(100)
    assert.equal(await p.locator('.film-resume').count(),1)
    await shot('resume')
    await p.click('.film-resume')
    await p.waitForFunction(t=>document.querySelector('video').currentTime>=t-.25,quiz-.7)
    await video().evaluate(v=>v.pause())
    assert.equal(await p.locator('.film-resume').count(),0)
    assert.deepEqual(await p.evaluate(()=>Object.values(u.history||{}).filter(x=>x.source==='video')),[])
    await byStep(2).click()
    await seek(answer-2.1)
    await p.locator('.movie-quiz:not([hidden])').waitFor()
    assert(await video().evaluate(v=>v.paused))
    assert.match(await p.innerText('.film-notes'),/米娅和我/)
    await layout()
    assert.equal(await video().evaluate(v=>v.controls),false)
    assert(await p.locator('.film-continue').isVisible())
    await shot('quiz')
    const opt=name=>p.locator('.movie-quiz').getByRole('button',{name,exact:true})
    await opt('Us').click()
    await opt('We').click()
    assert.match(await p.innerText('.movie-quiz'),/We study together/)
    await layout()
    await shot('fixed')
    await opt('慢听').click()
    await p.waitForFunction(()=>document.querySelector('.movie-quiz audio').currentTime>.04)
    assert(Math.abs(await p.locator('.movie-quiz audio').evaluate(v=>v.playbackRate)-.78)<.001)
    await byStep(3).click()
    await p.waitForFunction(t=>document.querySelector('video').currentTime>t,answer)
    assert.equal(await p.locator('.movie-quiz audio').count(),0)
    assert.equal(await byStep(3).getAttribute('aria-pressed'),'true')
    assert.match(await p.innerText('.film-notes'),/We study together/)
    await p.click('.movie-extra')
    await p.evaluate(()=>document.querySelector('video').dispatchEvent(new Event('timeupdate')))
    assert.equal(await p.locator('.movie-quiz:not([hidden]) .option').count(),3)
    assert.equal(await p.locator('.movie-quiz .film-reply').count(),0)
    await p.click('.film-continue')
    await p.waitForFunction(()=>!document.querySelector('video').paused&&document.querySelector('video').controls&&document.querySelector('.movie-quiz').hidden)
    await p.evaluate(()=>pauseIslandMedia())
    assert(!await playing(video()))
    await p.evaluate(()=>mistakeBook())
    await p.locator('dialog .film-reply .soft').first().click()
    await p.waitForFunction(()=>document.querySelector('dialog .film-reply audio').currentTime>.03)
    await p.evaluate(()=>{window.savedAudio=dlg.querySelector('.film-reply audio');closeBox()})
    assert(await p.evaluate(()=>window.savedAudio.paused))
    const history=()=>p.evaluate(()=>Object.values(u.history||{}).filter(x=>x.source==='video'))
    assert.deepEqual((await history()).map(e=>[e.topic,e.correct,e.qid]),[[100,false,'c0']])
    console.log('PASS voice, slow rate, caption toggle, chapter pause, first miss, reply after retry, isolated resume and movie-to-mistake replay at five widths')

    await open(0)
    await byStep(3).click()
    await p.waitForFunction(()=>u.review?.[0]?.seen?.c0===today())
    await byStep(2).click()
    await seek(await p.evaluate(()=>lessonChapters[0][3]-2))
    await opt('goes').click()
    assert.equal((await history()).length,1)
    assert.match(await p.innerText('.movie-quiz'),/She goes to school/)
    await p.evaluate(()=>{go(1);quiz(5)})
    await p.locator('[onclick="answer(5,5)"]').click()
    const demo=p.locator('dialog .film-reply')
    await demo.locator('.soft').click()
    await p.waitForFunction(()=>document.querySelector('dialog .film-reply audio')?.currentTime>.05)
    await p.evaluate(()=>pauseIslandMedia())
    assert(await demo.locator('audio').evaluate(v=>v.paused))
    await p.evaluate(()=>{closeBox();go(1)})
    const contract=await p.evaluate(async()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)}
      const size=all.filter(x=>x.id<1000&&hasVideo(x.id)).length
      check(size===65,'child list')
      check(FilmPlayer.view(159,'older')===''&&FilmPlayer.reply({q:'c0',id:159,v:get(159).v})==='','younger gate')
      u.age=1;go(1)
      const ids=all.filter(x=>x.id<1000).map(x=>x.id)
      check(ids.length===72,'older list')
      let entries=0
      for(const id of ids){
        learn(id)
        const root=main.querySelector('.lesson-movie'),v=root.querySelector('video')
        root.open=true
        const wait=async(media,event,action)=>new Promise((resolve,reject)=>{
          const bad=()=>reject(Error('decode '+id))
          const t=setTimeout(()=>reject(Error('timeout '+event+' '+id)),3900)
          media.addEventListener('error',bad,{once:true})
          media.addEventListener(event,()=>{clearTimeout(t);media.removeEventListener('error',bad);resolve()},{once:true})
          action()
        })
        await wait(v,'loadedmetadata',()=>v.load())
        const d=filmDetails[id]
        check(v.videoWidth===960&&v.videoHeight===540&&Math.abs(v.duration-d.frames/12)<.07,'timing '+id)
        for(const [i,t] of lessonChapters[id].entries()){
          await wait(v,'seeked',()=>{v.currentTime=t+.08})
          const tag=root.querySelector('.film-jumps [aria-pressed="true"]')
          check(+tag.dataset.step===i&&v.readyState>=2,'seek '+id+' '+i+' '+tag.dataset.step)
          const notes=root.querySelector('.film-notes').textContent
          if(i===1)check(notes.includes(LensNotes[id].rows[1][0]),'wrong demonstration '+id)
          if(i===2)check(notes.includes(get(id).v[4])&&!notes.includes(d.line),'answer disclosed '+id)
          if(i===3)check(notes.includes(d.line)&&u.review[id].seen.c0===today(),'missing answer '+id)
          entries++
        }
        const test=document.createElement('div')
        test.innerHTML=FilmPlayer.reply(questionByKey(id,'c0'))
        const media=test.querySelector('audio')
        check(media.getAttribute('src')==='reply-'+id+'.m4a','reply '+id)
        await wait(media,'canplaythrough',()=>{media.preload='auto';media.load()})
        check(media.duration>.65&&media.duration<16,'duration '+id)
        media.removeAttribute('src');media.load()
        check(FilmPlayer.reply(questionByKey(id,'c1'))==='','wrong recording for variant '+id)
        check(document.documentElement.scrollWidth<=innerWidth+1,'width '+id)
      }
      const sample=questionByKey(0,'c0')
      u.lang='es'
      all=visibleLessons()
      go(1)
      check(nowLang()==='es'&&FilmPlayer.view(0,'English')===''&&FilmPlayer.reply(sample)==='','language gate')
      const privateState=JSON.stringify(u)
      check(!privateState.includes('video-position'),'local progress leaked')
      return {ids,entries}
    })
    assert.equal(contract.entries,288)
    assert.equal((await history()).length,1)
    assert.deepEqual(faults,[])
    if(apk)console.log('PASS signed payload read',createHash('sha256').update(fs.readFileSync(apk)).digest('hex'))
    console.log('PASS 288 offline chapter seeks across 72 lessons, full solution visibility and no double credit, 72 playable answers, no cross-language or extra-question reuse')
  }finally{
    await browser?.close()
    if(apk)fs.rmSync(folder,{recursive:true,force:true})
  }
})().catch(e=>{console.error(e);process.exitCode=1})

