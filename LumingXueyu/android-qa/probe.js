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
      requireOK(u.starts?.primary?.[0]?.picks==='--------','重启后小测结果不正确')
      const earned=u.coins,events=Object.keys(u.history||{}).length
      const resume=main.querySelector('.today-now .go[onclick^="LessonResume.open"]')
      requireOK(resume&&LessonResume.readPoint()?.id===100&&fit(),'未找到本机续学入口')
      resume.click()
      requireOK(tiles.id===100&&tiles.picked.join(',')==='0,1'&&$('#built').children.length===2,'重启后拼句顺序不正确')
      requireOK(tiles.words.length===4&&$('.td-deck')&&$('#tiles').querySelectorAll('button:disabled').length===2,'词库状态不正确')
      const bankY=()=>Math.round($('#tiles').getBoundingClientRect().top),heldY=bankY()
      const demo=dlg.querySelector('.td-player audio')
      demo.muted=true
      repeatAudio()
      await until(()=>demo.currentTime>.04&&Number(demo.dataset.repeats)>0,'拼句连听')
      requireOK(bankY()===heldY,'连听时词库发生跳动')
      repeatAudio()
      requireOK(bankY()===heldY&&demo.paused,'取消时词库跳动或示范未暂停')
      pickTile(3);pickTile(2);checkTiles()
      requireOK(tilePrefix()===2&&$('.td-fix')&&$('[data-td-repair]')&&!$('[data-td-repair]').hidden,'拼句定位不正确')
      $('[data-td-repair]').click()
      requireOK(tiles.picked.join(',')==='0,1'&&fit(),'没有保留拼对的部分')
      pickTile(2);pickTile(3);checkTiles()
      requireOK(!LessonResume.readPoint()&&earned===u.coins&&events===Object.keys(u.history||{}).length,'续学重复计分或未清除')
      go(0)
      settings()
      const edit=dlg.querySelector('.de-pick')
      edit.open=true
      $('[data-de-clear]').click()
      $('#de-search').value='人称代词'
      $('#de-search').dispatchEvent(new Event('input'))
      const course=dlg.querySelector('.de-choices input[value="100"]')
      requireOK(!course.closest('label').hidden,'搜不到课程')
      course.click()
      edit.open=false
      await setPlan()
      requireOK(desk().plan.join(',')==='100'&&$('.dv-strip')&&DayVoyage.readDay().complete,'今日计划未保留')
      $('.dv-strip').click()
      const record=JSON.stringify(u)
      $('[data-dv-recall]').click()
      requireOK($('#dv-answer').hidden,'回想前显示了原句')
      $('[data-dv-flip]').click()
      $('[data-dv-part]').click()
      requireOK($('.dv-gloss').textContent.includes('主格')&&fit(),'词组讲解异常')
      const flip=[...dlg.querySelectorAll('.dv-swap button')]
      flip.find(x=>x.textContent==='they').click()
      requireOK($('.dv-swap p').textContent.includes('再选'),'换一句提示异常')
      flip.find(x=>x.textContent==='them').click()
      requireOK($('.dv-swap-line').textContent==='I can see them.'&&$('.dv-swap p').textContent.includes('宾格 them')&&fit(),'换一句练习异常')
      const line=dlg.querySelector('audio')
      line.muted=true
      const slow=$('[data-dv-rate="0.78"]'),before=slow.getBoundingClientRect().top
      slow.click()
      await until(()=>line.currentTime>.03&&line.playbackRate===.78,'学习卡慢听')
      requireOK(Math.abs(slow.getBoundingClientRect().top-before)<1&&slow.textContent==='暂停','回想卡播放时按钮发生跳动')
      $('[data-dv-next]').click()
      requireOK($('.dv-sheet')&&line.paused&&JSON.stringify(u)===record,'回想改变了学习档案或声音未停止')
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
    placementIntro()
    const tap=key=>dlg.querySelector('[data-start="'+key+'"]').click()
    tap('begin')
    requireOK(!dlg.querySelector('[data-start^="relay-"]'),'小测完成前不应显示答案')
    for(let i=0;i<8;i++)tap('skip')
    const original=JSON.stringify(u)
    tap('relay-begin')
    requireOK(dlg.querySelector('.st-sailing').children.length===8&&fit(),'听后拼句缺句或超宽')
    const audioAt=rate=>dlg.querySelector('[data-start="relay-listen"][data-rate="'+rate+'"]')
    audioAt(1).click()
    const track=dlg.querySelector('.st-radio audio')
    track.muted=true
    await until(()=>track.currentTime>.03,'听后拼句原速播放')
    audioAt(.78).click()
    const slow=dlg.querySelector('.st-radio audio')
    slow.muted=true
    await until(()=>slow.currentTime>.03,'听后拼句慢速播放')
    requireOK(track.paused&&Math.abs(slow.playbackRate-.78)<.01,'示范重叠或倍速不正确')
    pauseIslandMedia()
    requireOK(slow.paused,'听后拼句切后台未停止')
    const pieces=[...dlg.querySelectorAll('[data-piece]')].sort((a,b)=>a.dataset.piece-b.dataset.piece)
    for(const piece of pieces)piece.click()
    requireOK(dlg.querySelector('.st-puzzle h4')&&JSON.stringify(u)===original&&fit(),'听后拼句结果或计分异常')
    const relayAnswer=dlg.querySelector('.st-puzzle'),relayPlayer=dlg.querySelector('.st-radio')
    requireOK(relayAnswer.nextElementSibling===relayPlayer,'跟读原句顺序异常')
    requireOK(relayAnswer.getBoundingClientRect().bottom<=relayPlayer.getBoundingClientRect().top,'跟读原句与播放器重叠')
    requireOK(dlg.querySelectorAll('.st-sailing .past').length===1,'跟读进度异常')
    const relayTitle=dlg.querySelector('.st-radio-head h3')
    requireOK(relayTitle&&document.activeElement===relayTitle,'跟读标题未收到焦点')
    requireOK(document.hasFocus()&&relayTitle.matches(':focus'),'验收窗口或跟读标题没有焦点')
    requireOK(getComputedStyle(relayPlayer).backgroundImage==='none','播放器需保持纯色背景')
    tap('relay-back')
    go(0)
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
    main.querySelector('.lesson-tools [onclick^="LessonResume.video"]').click()
    const lesson=main.querySelector('.lesson-movie[open] video')
    requireOK(lesson,'课程视频快捷入口未打开')
    lesson.muted=true
    await until(()=>{
      const bounds=lesson.getBoundingClientRect()
      return lesson.readyState>=1&&bounds.width>0&&bounds.height>0&&bounds.bottom>0&&bounds.top<innerHeight
    },'视频章节进入窗口')
    requireOK(lesson.paused,'展开讲解时不应自动播放')
    const cover=$('.film-cover')
    requireOK(lesson.getAttribute('poster')==='island.svg'&&cover?.querySelector('strong')?.textContent==='人称代词'&&
      cover.querySelector('.art svg')&&cover.getBoundingClientRect().height>40&&fit(),'课程封面或老师缺失')
    $('.film-speed').click()
    $('.film-jumps [data-step="1"]').click()
    await until(()=>lesson.currentTime>=lessonChapters[100][1]+.12&&lesson.readyState>=2,'跟读跳转')
    requireOK(cover.hidden&&!$('.film-loading').textContent,'跟读开始后仍有封面或加载提示')
    requireOK(Math.abs(lesson.playbackRate-.8)<.001 && $('.film-notes').textContent.includes('We are friends')&&fit(),'慢放或同步文字异常')
    pauseIslandMedia()
    requireOK(lesson.paused,'慢放中断后未暂停')
    main.querySelector('.lesson-tools [onclick^="quiz"]').click()
    await answer(100,5)
    $('#consolidate').click()
    await consolidationAnswer(5)
    dlg.querySelector('.primary').click()
    pickTile(0)
    pickTile(1)
    requireOK(LessonResume.readPoint()?.picked?.join(',')==='0,1','没有保存两枚词块')
    localStorage.qaStage='reload'
    return 'reload'
  })().then(result=>window.__islandCheck=result).catch(e=>{
    localStorage.removeItem('qaStage')
    window.__islandCheck='fail '+String(e.message||'未知错误').slice(0,110)
  })
  return 'running'
})()
