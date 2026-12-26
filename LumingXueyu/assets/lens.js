// Phrase boundaries are editorial decisions. Nothing in here tags free text or guesses audio timings.
const LensText=(()=>{
  const roles={
    S:['说的是谁或什么','主语','先找和这个动作或状态搭配的那一组词。主语有时是一整串词。'],
    V:['做什么或处在什么状态','动词部分','它告诉我们发生了什么，或把前后两部分连起来。读的时候把紧挨着它、帮它表示时间的词也带上。'],
    O:['动作涉及谁或什么','宾语','把动作放在前面问一遍，看看动作涉及谁或什么。回答可以是人、东西，也可以是做一件事。'],
    C:['是什么或怎么样','补充说明','它把人或事物的身份、样子或所处的状态说完整。'],
    D:['拿谁来比','比较对象','前面说了一个特点，这里补上拿来比较的人或事物。'],
    T:['什么时候或多久','时间','它说的是动作发生的时间、持续多久，或到什么时候为止。'],
    L:['在哪里或去哪里','地点与方向','找一找这件事发生的地方，或动作指向哪里。'],
    M:['还有什么细节','补充信息','读一读这组词，它给事情添了方式、程度、次数或其他背景。'],
    G:['要满足什么条件','条件','先想象这件事成立，再去读另一部分说的结果。'],
    R:['补充的是哪一个','修饰名词','往前看，这段话给刚刚说到的人或事物补上了细节。'],
    E:['哪部分引出句式','句式开头','它先搭好句子的架子，重点在后面。不要逐个词硬翻。'],
    N:['有什么人或东西','出现的事物','看到 there is 或 there are，可以接着问“有什么”。'],
    I:['要做什么事','不定式','把 to 和后面的动词原形连在一起，读出要做的事。'],
    A:['哪部分帮动词表达意思','辅助动词的部分','留意它是帮忙提问、否定，还是表示时间、能力或说话人的态度。'],
    W:['具体说了什么','展开的内容','先读前面的几组词，再用这一整段话把意思补全。'],
    H:['虽然怎样','让步','先承认一个情况，接着说一个可能出乎意料的结果。'],
    X:['特别突出什么','强调的部分','连起来读，想想说话人为什么要把这组词说得重一点。'],
    K:['怎样说更客气','礼貌用语','这是请别人做事时常加的词，表示客气。'],
    Q:['哪一部分在问','提问的部分','先找说话人想知道或想确认的内容。'],
    Y:['结果怎样','结果','看看前面说了什么情况，这段告诉你它带来了什么后果。'],
    B:['为什么','原因','把这组词放在“为什么”的后面想一想，它解释了前面那件事。'],
    J:['用什么连起来','连接词','它把两边的意思接起来。看看是在补充、转折，还是给出选择。'],
  }
  const forms={i:['I','me'],she:['she','her'],he:['he','him'],we:['we','us'],they:['they','them'],it:['it','it'],you:['you','you']}
  function parse([text,zh,code]){
    const words=text.split(/\s+/)
    let off=0
    const parts=code.split(' ').map(block=>{
      const [,role,n,gloss]=block.match(/^([A-Z])(\d*)(.+)$/)
      const en=words.slice(off,off+=Number(n||1)).join(' ')
      if(!roles[role]||!en||!gloss) throw new Error('读句标注不完整')
      return {role,en,gloss}
    })
    if(off!==words.length) throw new Error('读句标注与原句不相符')
    return {text,zh,parts}
  }
  function explain({role,en},id,index){
    const word=en.toLowerCase().replace(/[.,!?]$/,'')
    if(role==='S'){
      if(word==='it' && [126,143].includes(id)) return '这里用 it 作主语，谈的是天气。它没有具体指某一个人或东西。'
      if(forms[word]){
        const [s,o]=forms[word]
        if(id==='start'&&(index===1||index===3))return (index===1?'丹妮用 She':'俊毅用 He')+' 做主语。这种写法叫主格。如果换成对方看见'+(index===1?'她，就要用宾格 her。':'他，就要用宾格 him。')
        const note=s===o?'做宾语时写法也一样。':'换到宾语的位置，要用 '+o+'。'
        return (id==='start'&&index===7?'虽然 Are 跑到了前面，问的还是他们。':'')+'这里的主语用代词 '+s+'，这种写法叫主格。'+note
      }
      if(id==='start'&&index<4)return (index===0?'谁看见了海豹？狐狸。':'谁看见了狐狸？海豹。')+en+' 这两个词合在一起做主语。'
      if(id==='start'&&index===4)return '问“什么是蓝色的？”答案是整艘小船。The little boat 三个词合起来做主语，主语也可以是东西。'
      if(id===9) return '这句在说“'+(index===0?'蛋糕是怎么做出来的':index===1?'比赛怎么样了':'价格有什么变化')+'”。它是主语，动作却是别人做的。'
      if(id===154) return '把这一整段读成一件事。它在句子里一起做主语。'
      return (word.includes(' ')?'这几个词合在一起做主语。':'这里说的就是它。')+'“主语”说的是它在句子里担任的角色。'
    }
    if(role==='O'){
      if(id==='start'&&index%2===0)return '看见了谁？'+(index===0?'海豹':'狐狸')+'。动作涉及它，所以 '+en.replace(/\.$/,'')+' 做宾语。'
      const pair=Object.values(forms).find(row=>row[1]===word)
      if(pair) return '动作涉及的是“'+(word==='him'?'他':word==='her'?'她':word==='me'?'我':word==='you'?'你或你们':word==='it'?'它':'他们')+'”。这里做宾语，用宾格 '+pair[1]+'。做主语时用 '+pair[0]+'。'
    }
    if(role==='V'&&/^(?:am|is|are|was|were)$/.test(word))
      return '它可以把主语和后面的说明连起来。中文里有时会说“是”，也常常省去不说。'
    if(role==='M'&&id===9) return 'by 后面是做出这个动作的人。爸爸做了蛋糕，句子的主语仍是蛋糕。'
    if(role==='V'&&id==='start') return '谁看到谁？“看到了”就是动作。说的是一个人或一只动物，所以 see 后面多了 s。'
    return roles[role][2]
  }
  // Every trial has one defensible answer. For two parallel clauses, ask about the
  // first occurrence explicitly instead of rejecting another equally valid subject.
  function prompts(parts,id,index){
    const available=[...new Set(parts.map(x=>x.role))]
    const first=id==='start'?'S':({
      7:'D',8:'T',10:'G',11:'R',102:'N',103:'T',106:'I',108:'W',110:'G',111:'H',112:'S',
      113:'G',114:'M',115:'X',117:'V',118:'S',121:'M',122:'D',124:'A',125:'A',126:'Y',127:'Q',
      128:'G',129:'A',130:'W',131:'C',132:'R',133:'T',134:'H',135:'W',136:'Q',137:'X',
      138:'A',140:index===1?'Y':'B',141:'L',143:'A',144:'W',147:'A',149:'Q',151:'J',154:'S',155:'C',157:'M'
    }[id]||'S')
    const preferred=id==='start'&&index<4?['S','O']:id==='start'?['S','C']:[first,'S','V','O','C',...available]
    return [...new Set(preferred)].filter(role=>available.includes(role)).slice(0,2).map(role=>{
      const i=parts.findIndex(x=>x.role===role)
      const label=roles[role][1]
      const repeat=parts.filter(x=>x.role===role).length>1
      return {i,role,title:repeat?'从左到右，找出第一处'+label:roles[role][0]+'？',label}
    })
  }
  return {parse,roles,explain,prompts}
})()
if(typeof module!=='undefined')module.exports=LensText

const lensState=new WeakMap()
const lensSymbol=()=>'<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><circle cx="13.5" cy="13.5" r="10"/><path d="m21 21 7 7M9 14h9m-5-4v8"/></svg>'
const lensMatches=(id,i=u.age||0)=>Number.isInteger(id)&&Object.hasOwn(LensNotes,id)&&
  nowLang()==='en'&&all.some(x=>x.id===id)&&tongue(id)==='en'&&
  LensNotes[id].rows[i]?.[0]===example(id)&&hasVoice(id)
function lensEntry(id){
  if(!lensMatches(id))return ''
  const intro=id===100
  return '<button class="lens-entry" onclick="lensLesson('+id+')">'+lensSymbol()+
    '<span><b>'+(intro?'主语和主格有什么不同？':'把例句拆开看')+'</b><small>'+
    (LensProgress.passed(u.lens,id,u.age||0)?'已独立找对 · 再看一次':'句子放大镜 · 点词组，听整句')+'</small></span>'+icon('next')+'</button>'
}
function lensCounts(){
  const age=u.age||0,ids=all.filter(x=>lensMatches(x.id)).map(x=>x.id)
  return {ids,n:ids.filter(id=>LensProgress.passed(u.lens,id,age)).length,
    start:LensStart.filter((_,i)=>LensProgress.passed(u.lens,'start',i)).length}
}
function lensLink(stats=false){
  const {n,ids,start}=lensCounts()
  if(stats&&!n&&!start) return ''
  return '<button class="lens-entry lens-door" onclick="lensDesk()">'+lensSymbol()+
    '<span><b>句子放大镜</b><small>'+(n||start?'独立找对 · 看图 '+start+'/8 · 本组例句 '+n+'/'+ids.length:'先看图，再弄懂主语、主格和宾语')+'</small></span>'+icon('next')+'</button>'
}
function lensDesk(filter='all'){
  const {n,ids,start}=lensCounts(), age=u.age||0
  const modes=['all','todo','done'],labels=['全部','待练','独立找对']
  const lessons=ids.filter(id=>filter==='all'||LensProgress.passed(u.lens,id,age)===(filter==='done'))
  showPage(pageTop('句子放大镜','本组 '+n+' / '+ids.length)+
    '<div class="leaf-head"><h1>从一句话开始</h1><small>先听，再点开一组词。关掉提示，两处都一次找对，就会在这里留下标记。</small></div>'+
    '<button class="lens-intro-link" onclick="lensPrimer(-1,()=>lensDesk(\''+filter+'\'))">'+artOf('丹妮')+
    '<span><b>看图读句 · 谁看见了谁？</b><small>主语和主格，从这里看懂 · '+start+'/8</small></span>'+icon('next')+'</button>'+
    '<div class="lens-filters" role="group" aria-label="筛选例句">'+modes.map((mode,i)=>
      '<button aria-pressed="'+(mode===filter)+'" onclick="lensDesk(\''+mode+'\')">'+labels[i]+'</button>').join('')+'</div>'+
    '<div class="lens-shelf">'+(lessons.map(id=>
      '<button onclick="lensLesson('+id+',()=>lensDesk(\''+filter+'\'))"><span><small>'+esc(get(id).v[0])+
      (LensProgress.passed(u.lens,id,age)?' · 已独立找对':'')+'</small><b lang="en">'+esc(example(id))+'</b></span>'+icon('next')+'</button>'
    ).join('')||'<p>'+(filter==='done'?'先来一次“我来找”，这里会收下你独立找对的句子。':'这组句子都找对啦！')+'</p>')+
    '</div>',()=>go(page))
}
const lensTips=[
  '丹妮看见俊毅。问“谁看见了？”答案是 The fox，这两个词合起来做主语。试试把名字换成“她”和“他”。',
  '她看见他。She 是做主语时的写法，叫主格。him 是做宾语时的写法，叫宾格。换个方向，听听“她”的写法怎么变。',
  '现在轮到俊毅看见丹妮。海豹成了主语，狐狸成了宾语。名字没有变，句子里的角色换了。',
  '他看见她。俊毅做主语用 He，丹妮做宾语用 her。还是同一只狐狸，换了角色就换写法。',
  '没有人做动作。整句在说哪样东西是蓝色的？The little boat 三个词一起做主语。',
  '前面提过小船，就能用 It 代替。it 做主语和做宾语时，写法刚好一样。',
  '这一次说的是丹妮和俊毅两位。用 They 表示他们，后面接 are。',
  '问“他们准备好了吗？”时，Are 移到前面。问的仍是他们，所以主语仍然是 they。'
]
function lensScene(i){
  const who=(name,label,style)=>'<div class="lens-actor '+style+'">'+artOf(name)+'<b>'+label+'</b></div>'
  const binoculars='<svg class="lens-binoculars" viewBox="0 0 82 46" aria-hidden="true"><g stroke="#093f59" stroke-width="3"><path fill="#f8b749" d="M6 27 17 5Q27-2 35 6L38 11H44L47 6Q55-2 65 5L76 27Z"/><rect fill="#ffe18d" x="30" y="15" width="22" height="19" rx="7"/>'+
    [21,61].map(cx=>'<g transform="translate('+cx+' 26)"><circle r="18" fill="#1b6276"/><circle r="13" fill="#93eaf2"/><path d="M-8-2Q-6-9 1-9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>').join('')+'</g></svg>'
  const boat='<svg class="lens-skiff" viewBox="0 0 220 136" aria-hidden="true"><path stroke="#215d78" stroke-width="5" d="M104 4v89"/><path fill="#fff9df" d="M98 11Q55 35 45 78H98Z"/><path fill="#3085e7" d="m112 18 65 60h-65Z"/><path fill="#fba832" d="M104 4v15l31-7Z"/><path d="M13 84q101 9 192 0l-32 40H50Z" fill="#2973d0" stroke="#124e96" stroke-width="4" stroke-linejoin="round"/><path d="M41 102q63 6 138 0" fill="none" stroke="#8bd5fa" stroke-width="5"/><g fill="none" stroke="#fff" stroke-linecap="round" stroke-width="4"><path d="M4 125q17 10 34 0t34 0 34 0 34 0 34 0 34 0"/></g></svg>'
  const reverse=i===2||i===3
  return '<div class="lens-scene'+(reverse?' reverse':'')+'" aria-hidden="true">'+HarborArt.banner(0)+
    (i===4||i===5?boat:
     '<div class="lens-island">'+who('丹妮','丹妮','fox')+who('俊毅','俊毅','seal-actor')+
     (i>=6?'<b class="lens-ready">'+(i===7?'?':'!')+'</b>':binoculars+
       '<svg class="lens-arrow" viewBox="0 0 112 40" fill="none" stroke="#075269" stroke-width="5" stroke-linecap="round" aria-hidden="true"><path d="M4 28Q53-11 103 26" stroke-dasharray="5 10"/><path d="m89 30 16-3-5-16" stroke-linejoin="round"/></svg>')+'</div>')+'</div>'
}
function lensControls(i){
  const scenes=[0,4,6],current=i<4?0:i<6?1:2
  return '<div class="lens-filters lens-scenes" role="group" aria-label="看图选场景">'+
    ['谁看见谁','蓝色小船','准备好了吗'].map((title,k)=>'<button aria-pressed="'+(k===current)+
      '" data-scene="'+scenes[k]+'">'+title+'</button>').join('')+
    '</div>'+lensScene(i)+'<div class="lens-flips">'+
    (i<4?'<button data-scene="'+(i^2)+'" class="lens-swap">互换角色</button>':'')+
    '<button data-scene="'+(i^1)+'" class="lens-form">'+(i<4?(i%2?'换回动物名':'换成他和她'):i<6?(i%2?'换回小船':'改用 It'):(i%2?'换回陈述句':'改成问句'))+'</button></div>'
}
function lensPrimer(i=0,back=()=>go(page)){
  if(nowLang()!=='en')return
  if(i===-1) i=Math.max(0,LensStart.findIndex((_,j)=>!LensProgress.passed(u.lens,'start',j)))
  if(!Number.isInteger(i)||!LensStart[i])return
  renderLens('start',i,back)
}
function lensLesson(id,back){
  if(!lensMatches(id))return
  const from=lesson.from
  renderLens(id,u.age||0,back||(()=>all.some(x=>x.id===id)?learn(id,from):go(page)))
}
function renderLens(id,i,back){
  const intro=id==='start',row=intro?LensStart[i]:LensNotes[id].rows[i]
  const file=intro?'lens-'+i+'.m4a':'a'+i+'_'+id+'.m4a'
  const sentence=LensText.parse(row)
  const quiz=LensText.prompts(sentence.parts,id,i)
  const title=intro?['谁看见了谁？','小船是什么颜色？','谁准备好了？'][i<4?0:i<6?1:2]:get(id).v[0]
  const flag=LensProgress.passed(u.lens,id,i)
  showPage(pageTop('句子放大镜',intro?'看图 '+(i+1)+' / 8':(flag?'已独立找对':'例句拆解'))+
    '<div class="lens-view">'+
    '<h1>'+esc(title)+'</h1>'+
    (intro?lensControls(i):'')+
    '<div class="lens-paper"><div class="lens-listen">'+
    '<span>听整句</span><button data-rate="1" aria-pressed="false">原速</button><button data-rate="0.75" aria-pressed="false">慢速</button>'+
    '<audio preload="none" src="'+file+'"></audio></div>'+
    '<div class="lens-task" role="status"></div><div class="lens-phrases"></div>'+
    '<div class="lens-meaning">'+esc(sentence.zh)+'</div>'+
    '<div class="lens-note" role="status"></div>'+
    '<div class="lens-actions"></div></div>'+
    '<div class="lens-hints">'+(intro?
      '<div class="lens-tip"><b>梦颖老师的小提示</b><p>'+lensTips[i]+'</p></div>'+
      '<div class="lens-rule"><div><b>主语</b>是句子里的角色。<br><b>主格</b>是代词做主语时的写法。</div><div lang="en"><strong>She</strong> sees him.<br>He sees <strong>her</strong>.</div></div>':
      '<div class="lens-tip"><b>整句放在一起看</b><p>'+esc(LensNotes[id].note)+'</p></div>')+
    '<div class="lens-out">'+(intro?
      '<button class="soft" data-next>'+(i<7?'下一句':'回看第一句')+icon('next')+'</button><button class="link" data-basic>继续零基础入门</button>':
      '<button class="soft" data-start>看图弄懂主语和主格</button><button class="link" data-return>返回上一页</button>')+
    '</div></div></div>',back)
  const root=$('.lens-view'),clip=root.querySelector('audio')
  const state={id,i,back,sentence,quiz,selected:Math.max(0,sentence.parts.findIndex(x=>x.role==='S')),owner:storageKey(),session:sessionKey}
  lensState.set(root,state)
  const sound=()=>root.querySelectorAll('[data-rate]').forEach(b=>{
    const on=!clip.paused&&Number(b.dataset.rate)===clip.playbackRate
    b.setAttribute('aria-pressed',String(on))
    b.textContent=(on?'暂停':'')+(Number(b.dataset.rate)===1?'原速':'慢速')
  })
  clip.onplay=clip.onpause=clip.onended=clip.onratechange=sound
  root.onclick=async e=>{
    const button=e.target.closest('button')
    if(!button||!root.isConnected||state.owner!==storageKey()||state.session!==sessionKey||!sessionCurrent())return
    if(nowLang()!=='en'||(!intro&&((u.age||0)!==i||!lensMatches(id))))return go(0)
    const d=button.dataset
    if(d.rate){
      const speed=Number(d.rate)
      if(!clip.paused&&speed===clip.playbackRate)return clip.pause()
      if(clip.playbackRate!==speed)clip.currentTime=0
      clip.playbackRate=speed
      try{await clip.play();if(!root.isConnected||document.hidden)clip.pause()}
      catch{if(root.isConnected&&!document.hidden)notice('这句没有播放出来，可以再试一次。')}
      return
    }
    if(d.scene!==undefined) return lensPrimer(Number(d.scene),back)
    if(d.start!==undefined)return lensPrimer(0,()=>lensMatches(id)?renderLens(id,i,back):go(page))
    if(d.basic!==undefined){clip.pause();return resumeIntro()}
    if(d.return!==undefined)return back()
    if(d.next!==undefined)return lensPrimer((i+1)%LensStart.length,back)
    if(d.part!==undefined){
      const n=Number(d.part)
      if(!state.attempt)return lensSelect(root,n)
      return lensAnswer(root,n)
    }
    if(d.try!==undefined){
      state.attempt={index:0,help:false,locked:false}
      lensDraw(root)
    }
    if(d.step!==undefined&&state.attempt?.locked){
      state.attempt.index++
      state.attempt.locked=false
      lensDraw(root)
    }
    if(d.review!==undefined){
      delete state.attempt
      lensDraw(root)
    }
  }
  lensDraw(root,true)
}
function lensDraw(root,initial=false){
  const {sentence,attempt,quiz,selected}=lensState.get(root),trial=!!attempt
  const paper=root.querySelector('.lens-paper')
  root.classList.toggle('testing',trial)
  root.querySelectorAll('.lens-hints,.lens-meaning,.lens-flips,.lens-scenes').forEach(el=>el.hidden=trial)
  root.querySelector('.lens-out').hidden=false
  const t=root.querySelector('.lens-task')
  const q=trial?quiz[attempt.index]:null
  t.innerHTML=trial?'<small>我来找 · '+(attempt.index+1)+' / '+quiz.length+'</small><b>'+esc(q.title)+'</b><span>点出'+esc(q.label)+'</span>':'点一组词，看看它在句里做什么。'
  const phrases=root.querySelector('.lens-phrases')
  phrases.innerHTML=sentence.parts.map(({role,en,gloss},k)=>
    '<button class="lens-word" data-part="'+k+'"'+(trial?'':' data-kind="'+role+'" aria-pressed="false"')+'><span lang="en">'+esc(en)+'</span>'+
    (trial?'':'<small>'+esc(gloss)+'</small>')+'</button>').join(' ')
  const note=root.querySelector('.lens-note')
  note.className='lens-note'
  note.innerHTML=''
  if(!trial)lensSelect(root,selected)
  root.querySelector('.lens-actions').innerHTML=trial?'<button class="link" data-review>返回看讲解</button>':
    '<button class="go" data-try>我来找 · 收起提示</button>'
  if(!initial){
    t.tabIndex=-1
    t.focus({preventScroll:true})
    if(paper.getBoundingClientRect().bottom>window.innerHeight||paper.getBoundingClientRect().top<0)
      paper.scrollIntoView({block:'start'})
  }
}
function lensSelect(root,n){
  const s=lensState.get(root),part=s.sentence.parts[n]
  if(!part)return
  s.selected=n
  root.querySelectorAll('.lens-word').forEach((el,k)=>el.setAttribute('aria-pressed',String(k===n)))
  const note=root.querySelector('.lens-note'),[question,label]=LensText.roles[part.role]
  note.innerHTML='<b>'+esc(label)+'</b><strong>'+esc(question)+'？</strong><p>'+esc(LensText.explain(part,s.id,s.i))+'</p>'
}
function lensAnswer(root,n){
  const {sentence,attempt,quiz,id,i}=lensState.get(root)
  if(attempt.locked)return
  const part=sentence.parts[n],q=quiz[attempt.index],answer=sentence.parts[q.i]
  if(!part)return
  const note=root.querySelector('.lens-note'),actions=root.querySelector('.lens-actions')
  const key=root.querySelector('[data-part="'+n+'"]')
  if(n!==q.i){
    attempt.help=true
    key.classList.add('retry')
    note.className='lens-note retry'
    note.innerHTML='<b>再想想</b><p>'+esc(part.role===q.role?'这也是'+q.label+'，试着往前找第一处。':
      '你点的 '+part.en+' 表示“'+part.gloss+'”。试着找出表示“'+answer.gloss+'”的那一组。')+'</p>'
    return
  }
  attempt.locked=true
  key.classList.add('right')
  root.querySelectorAll('.lens-word').forEach(el=>el.setAttribute('aria-disabled','true'))
  note.className='lens-note right'
  note.innerHTML='<b>找对了</b><strong lang="en">'+esc(part.en)+'</strong><p>'+esc(LensText.explain(part,id,i))+'</p>'
  if(attempt.index+1<quiz.length){
    actions.innerHTML='<button class="go" data-step>找下一处</button><button class="link" data-review>返回看讲解</button>'
  }else{
    if(!attempt.help&&(!LensProgress.passed(u.lens,id,i)||!IslandTrail.includes(u.trail,today(),'spot'))){
      markDay('spot')
      u.lens=LensProgress.combine(u.lens,{[id]:1<<i})
      save().catch(()=>{if(root.isConnected)notice('保存遇到问题，请检查设备存储和同步状态。')})
    }
    root.querySelector('.lens-meaning').hidden=false
    root.querySelector('.lens-hints').hidden=false
    root.querySelector('.lens-out').hidden=true
    actions.innerHTML='<p class="lens-result" role="status">'+(attempt.help?'跟着提示找齐了！再独立试一次吧。':'两处都独立找对了！')+'</p>'+
      (attempt.help?'<button class="go" data-try>再独立试一次</button>':
        id==='start'&&i<7?'<button class="go" data-next>读下一句</button>':id==='start'?'<button class="go" data-basic>继续零基础入门</button>':'<button class="go" data-return>返回上一页</button>')+
      '<button class="link" data-review>再看这句</button>'
  }
  actions.querySelector('button').focus({preventScroll:true})
  if(actions.getBoundingClientRect().bottom>window.innerHeight)actions.scrollIntoView({block:'nearest'})
}
if(typeof document!=='undefined'){
  const pauseLens=()=>document.querySelector('main .lens-view audio')?.pause()
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseLens()})
  window.addEventListener('pagehide',pauseLens)
}
