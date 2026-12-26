// In a separate application sandbox with zero requested permissions.
// Run by the native harness and by offline Chromium against the extracted release.
(()=>{
  if(typeof u==='undefined'||!u || typeof editLetter!=='function' || typeof window.islandBack!=='function')return 'loading'
  if(window.__islandCheck)return window.__islandCheck
  window.__islandCheck='running'
  const requireOK=(x,msg)=>{if(!x)throw Error(msg)}
  const until=async(test,label)=>{
    for(let i=0;i<100;i++){
      if(test())return
      await new Promise(resolve=>setTimeout(resolve,40))
    }
    throw Error(label+' 超时')
  }
  const fit=()=>document.documentElement.scrollWidth<=window.innerWidth+1
  const ready=async(media,label)=>{
    media.muted=true
    await media.play().catch(()=>{throw Error(label+' 播放失败')})
    for(let i=0;i<60;i++){
      if(media.currentTime>.03)return
      await new Promise(r=>setTimeout(r,100))
    }
    throw Error(label+' 解码超时')
  }
  ;(async()=>{
    requireOK(location.protocol==='file:','不是内置资源')
    requireOK(!account&&!localStorage.ticket,'检测到登录状态，停止验收')
    if(localStorage.qaStage==='reload'){
      localStorage.removeItem('qaStage')
      requireOK(u.echo?.[100]===1&&IslandTrail.valid(u.trail,u.days),'重启后听辨或学习足迹错误')
      requireOK(u.reader?.k01?.[1]===1,'重启后听读书签不正确')
      requireOK(u.lens?.start===128,'重启后例句进度不正确')
      requireOK((u.edit?.solo&1) && (u.bay?.[0]?.step===1),'重启后校对或会话进度不正确')
      requireOK(!JSON.stringify(localStorage).includes('qaPrivateDraft'),'自由草稿被保存')
      requireOK(u.age===0,'重启后模式没有恢复')
      requireOK(u.confidence?.[0]?.[0]===1 && u.confidence[0][3]===1,'重启后自评或讲题进度不正确')
      requireOK(u.custom?.length===1 && u.custom[0].questions?.length===3 && !u.errors[u.custom[0].id],'重启后自建题组或订正异常')
      go(1)
      learn(100)
      requireOK(+$('.film-resume')?.dataset.resume>=lessonChapters[100][1]-.1,'重启后续看位置异常')
      return 'passed '+innerWidth+' × '+innerHeight
    }
    // Only the dedicated, zero-permission QA application loads this script.
    u=defaultLearner()
    all=visibleLessons()
    plan()
    switchAge(0)
    u.mute=true
    if(window.IslandDictation){
      requireOK(typeof IslandDictation.begin==='function' && typeof IslandVoice.speakPractice==='function','语音桥接未就绪')
      requireOK(typeof IslandShadow.begin==='function' && typeof IslandReminder.getMinute==='function','跟读或提醒未就绪')
      requireOK(typeof IslandPortfolio!=='undefined'&&typeof IslandPortfolio.openGuest==='function'&&
        typeof IslandPortfolio.readGuest==='function'&&typeof IslandPortfolio.finishGuest==='function','档案桥接未就绪')
    }
    requireOK($('.bay-link') && fit(),'首页超宽或入口缺失')
    requireOK(miChoices().length===65&&!miEligible(159),'小学跟读范围异常')
    miPractice()
    $('.mi-near button').click()
    requireOK(dlg.querySelectorAll('[data-mi-id]').length===65&&fit(),'跟读目录或分龄异常')
    $('#mi-query').value='puppy'
    $('#mi-query').dispatchEvent(new Event('input'))
    $('[data-mi-id="0"]').click()
    $('.mi-split summary').click()
    const rehearsal=shadowTake.reference
    rehearsal.muted=true
    $('#mi-turn').click()
    for(let i=0;i<60&&rehearsal.currentTime<=.03;i++)await new Promise(r=>setTimeout(r,100))
    requireOK(rehearsal.currentTime>.03&&shadowTake.turn==='listen'&&fit(),'轮读音频异常')
    pauseIslandMedia()
    requireOK(rehearsal.paused&&shadowTake.state==='idle'&&!shadowTake.watch&&!shadowTake.wait,'后台轮读未停止')
    closeBox()
    requireOK($('.lens-first'),'缺少看图入门')
    $('.lens-first').click()
    $('.lens-form').click()
    requireOK($('.lens-word span').textContent==='She'&&fit(),'看图读句或代词显示异常')
    const line=$('.lens-view audio')
    await ready(line,'读句示范')
    $('.lens-scenes [data-scene="6"]').click()
    $('.lens-form').click()
    requireOK(line.paused&&$('.lens-word span').textContent==='Are','读句切换异常')
    $('.lens-view [data-try]').click()
    $('.lens-view [data-part="1"]').click()
    $('.lens-view [data-step]').click()
    $('.lens-view [data-part="2"]').click()
    requireOK(u.lens?.start===128&&fit(),'读句练习进度错误或超宽')
    $('.leaf-top button').click()
    trailPage()
    requireOK(main.querySelectorAll('[data-day]').length===28&&!!u.trail?.[today()]&&fit(),'学习足迹错误')
    echoShelf()
    requireOK(main.querySelectorAll('.echo-row').length===65&&fit(),'听辨目录错误')
    echoPlay(100,'all')
    $('[data-hear="0"]').click()
    const sample=echoActive.clip
    await ready(sample,'听辨示范')
    pauseIslandMedia()
    requireOK(sample.paused&&!echoActive.clip&&$('[data-answer="0"]').disabled,'听辨中断未停止')
    $('[data-reveal]').click()
    $('[data-answer="0"]').click()
    requireOK(u.echo?.[100]===1&&fit(),'跟练计分异常')
    closeBox()
    readerShelf()
    requireOK(main.querySelectorAll('.read-volume').length===8&&fit(),'听读目录缺失')
    $('.read-volume').click()
    $('[data-read="star"]').click()
    const narration=activeReader.clip
    await ready(narration,'短文朗读')
    pauseIslandMedia()
    requireOK(narration.paused&&u.reader.k01[1]===1&&fit(),'听读书签或停止播放异常')
    go(0)
    $('.bay-link').click()
    requireOK(main.querySelectorAll('.bay-spot').length===4&&fit(),'场景入口不完整')
    $('.bay-spot').click()
    $('.bay-branch').click()
    const sound=$('.bay-speech audio')
    await ready(sound,'会话音频')
    pauseIslandMedia()
    requireOK(sound.paused,'切到后台后声音未停止')
    const r=BayLines.route(0)
    $('.bay-switch').click()
    $('.bay-form input').value=r.lines[1].en
    $('.bay-submit').click()
    $('.bay-next').click()
    requireOK(u.bay[0].step===1,'会话进度未写入')
    editingMenu()
    $('.edit-post').click()
    for(let i=0;i<3;i++){
      const issue=inspectDraft($('.edit-copy').textContent)[0]
      $('.edit-guess input').value=issue.after
      $('.edit-guess button').click()
      requireOK(fit(),'校对页面超宽')
    }
    $('.edit-continue').click()
    const k=DraftPosts[0].quiz[1]
    Array.from(document.querySelectorAll('.edit-options button')).find(b=>b.textContent===k).click()
    await new Promise(r=>setTimeout(r,60))
    requireOK(u.edit?.solo===1,'换句答题失败')
    workshop()
    $('#draft').value='qaPrivateDraft. We is here.'
    $('.edit-check').click()
    $('.edit-apply').click()
    requireOK($('#draft').value==='qaPrivateDraft. We are here.','自查替换错误')
    requireOK(window.islandBack() && !dlg.open,'系统返回失败')
    go(0)
    learn(136)
    $('.lesson-movie summary').click()
    const media=$('video')
    media.muted=true
    $('.movie-nav button').click()
    await ready(media,'教学视频')
    requireOK(media.videoWidth>0,'视频没有画面')
    pauseIslandMedia()
    requireOK(media.paused,'教学视频未暂停')
    go(1)
    Coach.assess(0)
    $('[data-mark="1"]').click()
    await until(()=>!dlg.open,'自评')
    Coach.start(0,0)
    for(const what of ['reason-0','word-0','word-1','word-2','word-3','check']){
      const control=dlg.querySelector('[data-go="'+what+'"]')
      requireOK(control,'教俊毅缺少操作 '+what)
      control.click()
    }
    await until(()=>dlg.querySelector('.coach-turn audio'),'讲题示范')
    requireOK(u.confidence?.[0]?.[3]===1&&fit(),'讲题进度或布局异常')
    closeBox()
    SetDesk.open()
    $('#editor [data-do="example"]').click()
    $('#editor [type="submit"]').click()
    await until(()=>!dlg.open&&u.custom.length===1,'保存自建题组')
    const topic=u.custom[0].id,coins=u.coins
    requireOK(questionPool(topic).length===4,'题组数量错误')
    SetPractice.start(topic)
    await SetPractice.choose(6)
    requireOK(u.errors[topic]&&fit(),'未收集错题')
    SetPractice.start(topic,'missed')
    await SetPractice.choose(5)
    requireOK(!u.errors[topic]&&u.coins===coins+10&&fit(),'自建错题订正或积分异常')
    closeBox()
    go(1)
    learn(100)
    $('.lesson-movie summary').click()
    const lesson=$('video')
    lesson.muted=true
    await until(()=>lesson.readyState>=1,'视频章节')
    $('.film-speed').click()
    $('.film-jumps [data-step="1"]').click()
    await until(()=>lesson.currentTime>=lessonChapters[100][1]+.12&&lesson.readyState>=2,'跟读跳转')
    requireOK(Math.abs(lesson.playbackRate-.8)<.001 && $('.film-notes').textContent.includes('We are friends')&&fit(),'慢放或同步文字异常')
    pauseIslandMedia()
    requireOK(lesson.paused,'慢放中断后未暂停')
    localStorage.qaStage='reload'
    return 'reload'
  })().then(result=>window.__islandCheck=result).catch(e=>{
    localStorage.removeItem('qaStage')
    window.__islandCheck='fail '+String(e.message||'未知错误').slice(0,110)
  })
  return 'running'
})()
