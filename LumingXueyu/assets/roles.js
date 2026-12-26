// Swap who helps whom. Keep the characters fixed in space while the action changes direction.
const rolePairs = (() => {
  const face = (name) => '<img alt="" src="' + name + '.svg">'
  const me = '<span class="self-card" aria-hidden="true">我</span>'
  const sealFriend = ['俊毅', 'He', 'him', face('seal')]
  return [
    [['丹妮老师', 'She', 'her', face('t1')], sealFriend],
    [['我', 'I', 'me', me], sealFriend],
    [
      ['梦颖和章意', 'They', 'them', face('t0') + face('t2')],
      ['我和俊毅', 'We', 'us', me + face('seal')],
    ],
  ]
})()
function roleStage(step = 0, back = -1, scene = 0, direction = 0) {
  const room = rolePairs[scene],
    doer = room[direction],
    receiver = room[1 - direction],
    verb = ['She', 'He'].includes(doer[1]) ? 'helps' : 'help'
  const person = (p, i) =>
    '<div class="role-person ' +
    (i === direction ? 'helper' : 'helped') +
    '"><div class="role-avatar">' +
    p[3] +
    '</div><b>' +
    p[0] +
    '</b><small>' +
    (i === direction ? '帮忙的人' : '得到帮助的人') +
    '</small></div>'
  const explain = (who) =>
    who === 0
      ? '<b>谁在帮忙？</b> ' +
        doer[0] +
        '。这句话里，' +
        doer[0] +
        '是<strong>主语</strong>。用英语代词来表示，写成 <b>' +
        doer[1] +
        '</b>，这种写法叫<strong>主格</strong>。'
      : '<b>帮的是谁？</b> ' +
        receiver[0] +
        '。在这句话里，' +
        receiver[0] +
        '是<strong>宾语</strong>。用英语代词来表示，写成 <b>' +
        receiver[2] +
        '</b>，这种写法叫<strong>宾格</strong>。'
  const call = (n, d) => 'roleStage(' + [step, back, n, d].join(',') + ')'
  box(
    '谁帮谁？',
    '<div class="role-choices" aria-label="选择人物">' +
      ['她和他', '我和他', '他们和我们']
        .map(
          (t, i) =>
            '<button aria-pressed="' +
            (i === scene) +
            '" onclick="' +
            call(i, 0) +
            '">' +
            t +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="role-show ' +
      (direction ? 'reversed' : '') +
      '">' +
      person(room[0], 0) +
      '<div class="role-direction" aria-hidden="true"><svg viewBox="0 0 80 44"><path d="M4 26 H74 M60 15 L74 26 60 37" fill="none" stroke="#17786d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>♥</span></div>' +
      person(room[1], 1) +
      '</div><div class="role-caption"><b>' +
      doer[0] +
      '帮助' +
      receiver[0] +
      '。</b><div lang="en"><span>' +
      doer[1] +
      '</span> ' +
      verb +
      ' <span>' +
      receiver[2] +
      '</span>.</div></div>' +
      btn('交换角色，再看一次', call(scene, 1 - direction), 'primary') +
      '<div class="role-note">' +
      explain(0) +
      '</div><div class="role-note object">' +
      explain(1) +
      '</div>' +
      '<details class="term"><summary>为什么有时是 helps？</summary>' +
      info('在这几个例句里，开头是 He 或 She 时写 helps，开头是 I、We 或 They 时写 help。') +
      '</details>' +
      btn('轮到我来填词', 'roleTry(' + [step, back, scene, direction].join(',') + ')', 'soft') +
      btn(
        '回到入门课',
        step === 6 ? 'pronouns(' + back + ')' : 'basics(' + step + ',' + back + ')',
        'link',
      ),
  )
}
function roleTry(step, back, scene, direction, part = 0) {
  const room = rolePairs[scene],
    a = room[1 - direction],
    b = room[direction]
  const verb = ['He', 'She'].includes(a[1]) ? 'helps' : 'help'
  const words = part
    ? [b[1].toLowerCase() === 'i' ? 'I' : b[1].toLowerCase(), b[2]]
    : [a[1], a[2][0].toUpperCase() + a[2].slice(1)]
  const answer = part ? b[2] : a[1]
  if (Math.random() < 0.5) words.reverse()
  box(
    '换个方向，试着说',
    '<div class="sentence"><b>' +
      (part ? a[1] : '___') +
      ' ' +
      verb +
      ' ' +
      (part ? '___' : b[2]) +
      '.</b><p>' +
      a[0] +
      '帮助' +
      b[0] +
      '。</p></div>' +
      '<h3>' +
      (part ? '帮的是谁？' : '谁在帮忙？') +
      '</h3>' +
      words
        .map((word, i) => '<button class="option" data-role-word="' + i + '">' + word + '</button>')
        .join('') +
      '<div role="status" id="role-check"></div>' +
      btn('回到小剧场', 'roleStage(' + [step, back, scene, direction].join(',') + ')', 'link'),
  )
  const buttons = dlg.querySelectorAll('[data-role-word]'),
    note = $('#role-check')
  buttons.forEach(
    (button, i) =>
      (button.onclick = () => {
        if (words[i] !== answer) {
          note.innerHTML = info(
            part
              ? '想想 ' + b[0] + ' 正在接受帮助，应该用宾格。'
              : '这次是 ' + a[0] + ' 主动帮忙，要用主格。',
          )
          return
        }
        buttons.forEach((el) => (el.disabled = true))
        button.classList.add('correct-basic')
        tone()
        note.innerHTML =
          info(
            part
              ? a[1] + ' ' + verb + ' ' + b[2] + '. 你把两个角色都说清楚了。'
              : a[0] + '是主语，所以要用 ' + a[1] + '。',
          ) +
          (part
            ? btn(
                '回到入门课',
                step === 6 ? 'pronouns(' + back + ')' : 'basics(' + step + ',' + back + ')',
                'primary',
              )
            : btn(
                '再填另一个词',
                'roleTry(' + [step, back, scene, direction, 1].join(',') + ')',
                'primary',
              ))
      }),
  )
}

// Two decisions per scene. Revisit only the decisions that needed a hint.
const islandSubjects = [
  ['The little boat is blue.', '小船是蓝色的。', '什么是蓝色的？',
    ['The little boat','blue','is'], 0, ['','blue 说的是颜色。找找看，什么东西有这个颜色？','is 表示“是”。往前看，哪几个词合起来表示小船？'],
    'The little boat 三个词一起作主语。没有人在做动作，句子也有主语。',
    '___ is blue.', ['It','Its'], 0, 'Its 表示“它的”，例如 its color（它的颜色）。这里要说“它”。','It is blue.'],
  ['Mia sees the seal.', '米娅看见了小海豹。', '谁看见了小海豹？',
    ['the seal','Mia','sees'], 1, ['小海豹是被看见的。想想是谁在看。','','sees 是“看见”。谁在看？'],
    'Mia 是主语。换成“她”时，才需要在 She 和 Her 之间选。',
    '___ sees the seal.', ['Her','She'], 1, 'Her 可以用在 I see her.（我看见她。）这里是她在看。','She sees the seal.'],
  ['Are Tom and Mia ready?', '汤姆和米娅准备好了吗？', '谁准备好了？',
    ['Are','ready','Tom and Mia'], 2, ['问句把 Are 移到了前面。试着先说“汤姆和米娅准备好了”。','ready 是“准备好了”。找出两个人的名字。',''],
    '还原成 Tom and Mia are ready. 就容易找了。问句里的主语不一定在最前面。',
    'Are ___ ready?', ['them','they'], 1, 'them 用在 I see them. 这里两个人仍是主语，即使空格在 Are 后面。','Are they ready?'],
  ['Tom is helped by Mia.', '汤姆得到了米娅的帮助。', '这句话说的是谁得到了帮助？',
    ['Tom','Mia','is helped'], 0, ['','米娅确实在帮忙。可是这句话从接受帮助的人说起，谁得到了帮助？','is helped 表示“得到帮助”。找一找得到帮助的人。'],
    'Tom 是主语，by Mia 说明谁提供了帮助。主语也可以是接受帮助的人。',
    '___ is helped by Mia.', ['He','Him'], 0, 'Mia helps him. 里 him 在动词后。现在从汤姆说起，他作主语，要用主格。','He is helped by Mia.'],
]
function subjectLabel(object=false) {
  const state=object?u.objectLab:u.subjectLab
  if (!state) return object?'再找宾语，试选宾格 · 4 幕观察课': '先找主语，再选主格 · 4 幕观察课'
  const count=bits=>bits.toString(2).replaceAll('0','').length
  if (state.done!==255) return (object?'继续宾格课':'继续观察课')+' · 已完成 '+count(state.done)+' / 8'
  const left=count(state.missed & ~state.reviewed)
  return (object?'宾格 · ':'')+(left ? '继续观察课 · 待复习 '+left+' 题' : '观察课已完成 · 查看小结')
}
function subjectLab(step=0, back=-1, restart=false,object=false) {
  const slot=object?'objectLab':'subjectLab', scenes=object?islandObjects:islandSubjects
  const title=object?'海岛观察课 · 宾格':'小岛观察课'
  const owner=storageKey()
  let state=(!restart && u[slot]) || {round:(u[slot]?.round||0)+1,done:0,missed:0,reviewed:0}
  function checkpoint(field,id) {
    if(owner!==storageKey() || (u[slot]?.round||0)>state.round) return
    if(field==='done' && !(state.missed&(1<<id)))markDay('spot')
    state[field]|=1<<id
    u[slot]=mergeSubject(u[slot],state)
    const reminder=$('#lab-reminder'), summary=$('#lab-summary')
    if(reminder) reminder.innerHTML=labReminder()
    if(summary) summary.innerHTML=labSummary()
    if(page===6 && !insideBack) main.innerHTML=more()
    save()
  }
  const queue = scenes.flatMap((_,i)=>[2*i,2*i+1])
  const misses = new Set(queue.filter(id=>state.missed & (1<<id)))
  queue.push(...misses)
  const pending=n=>n<queue.length && !((n<8?state.done:state.reviewed) & (1<<queue[n]))
  const exit = () => step===6 ? pronouns(back) : basics(step,back)
  function render(n) {
    while(n<queue.length && !pending(n)) n++
    if(n===queue.length){
      box(title+' · 完成', guide(0)+info(misses.size
        ? '第一轮有 '+misses.size+' 处用到了提示。你已经把它们再练了一遍！'
        : '8 次判断都一次答对了！')+
        (object?'<div class="sentence"><b>She sees me. → I see her.</b><p>她看我，用主格 She。我看她，用宾格 her。跟在 for、with 后面也用宾格，例如 for her、with her。</p></div>':'<div class="sentence"><b>Mia → She</b><p>主语是句子里的角色。Mia 可以直接当主语。用“她”来替换时，She 就是主格形式。</p></div>')+
        (object?'':btn(subjectLabel(true),'subjectLab('+step+','+back+',false,true)','soft object-open'))+
        btn('回到入门课','','primary lab-exit')+btn('再练一次','','soft lab-again'))
      dlg.querySelector('.lab-again').onclick=()=>subjectLab(step,back,true,object)
    }else{
      const id=queue[n], index=Math.floor(id/2), form=id%2
      const [line,zh,ask,parts,key,hints,why,gap,forms,correct,hint,full]=scenes[index]
      const options=form?forms:parts, right=form?correct:key
      const progress=n<8?'第 '+(index+1)+' 幕 / 4 · '+(form?'换成代词':object?'找完整宾语':'找完整主语'):'再试一次 · '+(n-7)+' / '+misses.size
      box(title, '<small>'+progress+'</small><div class="sentence" lang="en"><b>'+(form?gap:line)+'</b><p lang="zh">'+zh+'</p></div><h3>'+
        (form?'用代词替换 '+parts[key]+(object?'，哪种写法能作宾语？':'，哪种写法能作主语？'):ask)+'</h3>'+
        options.map(word=>btn(word,'','option lab-choice')).join('')+
        '<div role="status" id="lab-note"></div>'+btn('回到入门课','','link lab-exit'))
      const buttons=dlg.querySelectorAll('.lab-choice'), note=$('#lab-note')
      buttons.forEach((button,i)=>button.onclick=()=>{
        if(i!==right){
          if(!misses.has(id)){misses.add(id);queue.push(id);checkpoint("missed",id)}
          note.innerHTML=info(form?hint:hints[i])
        }else{
          checkpoint(n<8?'done':'reviewed',id)
          buttons.forEach(b=>b.disabled=true)
          button.classList.add('correct-basic')
          tone()
          note.innerHTML=info(form?full+' 这里的 '+forms[right]+(object?' 是宾格，替换了宾语 ':' 是主格，替换了主语 ')+parts[key]+'。':why)+
            btn(n+1===queue.length?'看小结':n+1>=8?'重练易错点':form?'下一幕':'换成代词','','primary lab-next')
          note.querySelector('button').onclick=()=>render(n+1)
          note.querySelector('button').focus()
        }
        note.scrollIntoView({block:'nearest'})
      })
    }
    dlg.querySelector('.lab-exit').onclick=exit
  }
  render(0)
}

// Match the same person across a change in sentence role.
const islandObjects = [
  ['I see Mia.', '我看见米娅。','我看见了谁？',
   ['I','Mia','see'],1,['I 是看的人。再找找被看见的人。','','see 是“看见”。看见谁了？'],
   'Mia 是看见的对象，叫宾语。换成“她”时，得选能当宾语的写法。',
   'I see ___.',['her','she'],0,'She sees me. 是她看见我。现在是我看见她，试试另一种写法。','I see her.'],
  ['Does Mia know Tom?', '米娅认识汤姆吗？','米娅认识的那个人是谁？',
   ['Does','Mia','Tom'],2,['Does 帮我们提问。先试着说“米娅认识汤姆”。','米娅是主语。找的是她认识的人。',''],
   '去掉提问的语气就是 Mia knows Tom. 问句里，Tom 仍是 know 的宾语。',
   'Does Mia know ___?',['he','him'],1,'He knows Mia. 才是他认识米娅。这次他是米娅认识的人。','Does Mia know him?'],
  ['This map is for Tom and me.', '这张地图是给汤姆和我的。','地图是给哪两个人的？',
   ['Tom and me','This map','Tom'],0,['','This map 是送的东西。看看 for 后面有谁。','还有我呢！and 把两个人连在了一起。'],
   'for 在这里表示“给”，是介词。它后面的 Tom and me 合起来作宾语，也就是“我们”。',
   'This map is for ___.',['we','us'],1,'We have a map. 里我们作主语。现在跟在 for 后面，要用宾格。','This map is for us.'],
  ['I swim with Mia and Tom.', '我和米娅、汤姆一起游泳。','我和谁一起游泳？',
   ['swim','Mia and Tom','I'],1,['swim 是游泳。找出和我一起游的人。','','I 是我。看看 with 后面还有谁。'],
   '大家都在游泳，但这句英语用 I 作主语。with 表示“和……一起”，后面两个人是介词的宾语。',
   'I swim with ___.',['them','they'],0,'They swim with me. 才是他们和我一起游泳。现在“他们”跟在 with 后面。','I swim with them.'],
]

// Derive the next decision from the same bit masks as the lesson, including merged rounds.
function labJourney() {
  return [false,true].map(object=>{
    const state=object?u.objectLab:u.subjectLab
    const done=state?.done || 0, missed=state?.missed || 0, reviewed=state?.reviewed || 0
    const ids=[0,1,2,3,4,5,6,7]
    const pending=ids.filter(i=>!(done & (1<<i)))
    const retry=ids.filter(i=>(missed & ~reviewed) & (1<<i))
    const next=pending[0]??retry[0]
    const parts=object?['找宾语','选宾格']:['找主语','选主格']
    const scenes=object?['看见谁','认识谁','地图给谁','和谁游泳']:['小船的颜色','谁看见海豹','谁准备好了','谁得到帮助']
    const detail=parts.map((name,k)=>{
      const completed=ids.filter(i=>i%2===k && (done & (1<<i)))
      const unaided=completed.filter(i=>!(missed & (1<<i))).length
      return name+' · '+(completed.length?'独立答对 '+unaided+' / '+completed.length:'还没作答')
    })
    return {state,detail,object,title:object?'宾语与宾格':'主语与主格',
      completed:8-pending.length,review:!pending.length && !!retry.length,
      next:next===undefined?'':(pending.length?'下一题':'重练')+' · '+scenes[next>>1]+' · '+parts[next%2],
      run:'subjectLab(6,-1,false,'+object+')'}
  })
}
function activeLab() {
  const open=labJourney().filter(x=>x.state && x.next)
  return open.find(x=>x.review) || open[0]
}
function labReminder() {
  const x=activeLab()
  return x?dutyCard('梦颖',x.title,x.next,x.review?'重练':'继续',x.run):''
}
function labSummary() {
  const labs=labJourney()
  if(!labs.some(x=>x.state))return ''
  return '<section class="state-panel"><h2>观察课 · 本轮表现</h2><small>只看首次练习。用过提示的题会在本轮最后重练，重练不改变首次记录。</small>'+
    labs.map(x=>'<div class="lab-summary"><h3>'+x.title+' · '+x.completed+' / 8</h3>'+
      x.detail.map(t=>'<p>'+t+'</p>').join('')+
      btn(!x.state?'开始'+x.title:x.next||'已完成 · 看小结',x.run,'soft')+'</div>').join('')+'</section>'
}
