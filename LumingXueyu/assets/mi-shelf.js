// The shelf, "another sentence" and the English listening game all use the
// current route. The 216 recorded files include references hidden on some routes.
function miEligible(id) {
  return nowLang() === 'en' && Number.isInteger(id) && hasVoice(id) &&
    all.some(x=>x.id===id && suits(x)) && bank.some(x=>x.id===id)
}
function miChoices() {
  if (nowLang()!=='en') return []
  const plan=u.plan||[],due=Object.keys(u.errors||{}).map(Number)
    .filter(id=>!!u.errors[id])
    .sort((a,b)=>String(u.errors[b]).localeCompare(String(u.errors[a])) || a-b)
  return [...new Set([...plan,...due,...routeOrder(),...bank.map(x=>x.id)])].filter(miEligible)
}
function miPractice(){
  const [first]=miChoices()
  if(first===undefined)return notice('当前路线没有可用的英语跟读句。')
  shadowLesson(first)
}
function anotherShadow(id){
  const list=miChoices(),pos=list.indexOf(id)
  if(pos<0||list.length<2)return notice('暂时没有其他可用的句子。')
  shadowLesson(list[(pos+1)%list.length])
}
function miReading(id){
  if(!lensMatches(id))return ''
  const {zh,parts}=LensText.parse(LensNotes[id].rows[u.age||0])
  return '<details class="mi-split"><summary>分组读 · 看中文</summary><div class="mi-chunks">'+
    parts.map(part=>'<div><b lang="en">'+esc(part.en)+'</b><small>'+esc(part.gloss)+'</small></div>').join('')+
    '</div><p>'+esc(zh)+'</p></details>'
}
function miShelf(current,back=false){
  if(!miEligible(current))return
  const owner=tutorOwner(),path=studyPath(),ids=miChoices()
  const normalize=s=>String(s).normalize('NFKC').toLowerCase().replace(/[‘’]/g,"'").replace(/\s+/g,' ').trim()
  const list=ids.map(id=>{
    const item=get(id),en=example(id),title=item.v[0],level=item.level
    const zh=lensMatches(id)?LensNotes[id].rows[u.age||0][1]:''
    return {id,en,title,level,zh,plan:!!u.plan?.includes(id),error:!!u.errors?.[id],key:normalize([title,item.v[1],en,zh,level].join(' '))}
  })
  box('挑一句跟读',
    '<div class="mi-desk"><div class="mi-route">'+miArt+'<div><b>老米老师 · '+esc(routeNames[path])+'路线</b><p>选一句，先听慢速，再试着自己读。</p></div></div>'+
    '<form role="search" id="mi-form"><label for="mi-query">找句子</label><div><input type="search" id="mi-query" maxlength="72" autocomplete="off" placeholder="输入课名、英文或中文"><button type="button" id="mi-reset">清空</button></div></form>'+
    '<div class="mi-tabs" role="group" aria-label="跟读范围">'+
    [['all','全部'],['plan','今日计划'],['error','错题相关']].map(([key,label])=>'<button data-mi-tab="'+key+'" aria-pressed="'+(key==='all')+'">'+label+'</button>').join('')+
    '</div><div id="mi-count" role="status"></div><div class="mi-options"></div>'+
    '<button class="soft" id="mi-back">回到刚才那句</button></div>')
  const root=dlg.querySelector('.mi-desk'),query=root.querySelector('input'),results=root.querySelector('.mi-options')
  const valid=()=>root.isConnected && dlg.open && owner() && path===studyPath()
  let filter='all'
  function render(){
    if(!valid())return
    const q=normalize(query.value)
    const matches=list.filter(x=>(filter==='all'||x[filter])&&x.key.includes(q))
    root.querySelectorAll('[data-mi-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.miTab===filter)))
    root.querySelector('#mi-count').textContent=matches.length?
      '共 '+matches.length+' 句'+(filter==='all'?' · 优先显示今天的计划':''):
      q?'没找到这句话，试试更短的词。':filter==='error'?'还没有相关错题，可以到「全部」挑一句。':'当前计划里没有跟读句，可以到「全部」挑一句。'
    results.innerHTML=matches.map(x=>
      '<button type="button" data-mi-id="'+x.id+'"'+(x.id===current?' aria-current="true"':'')+'>'+
      '<small>'+esc(x.level)+' · '+esc(x.title)+(x.id===current?' · 刚才那句':x.plan?' · 今日计划':x.error?' · 错题相关':'')+'</small>'+
      '<b lang="en">'+esc(x.en)+'</b>'+(x.zh?'<span>'+esc(x.zh)+'</span>':'')+'</button>').join('')
    results.scrollTop=0
  }
  query.oninput=render
  root.querySelector('form').onsubmit=e=>{e.preventDefault();results.querySelector('button')?.focus()}
  root.onclick=e=>{
    const b=e.target.closest('button')
    if(!b||!valid())return
    if(b.dataset.miTab){filter=b.dataset.miTab;return render()}
    if(b.id==='mi-reset'){query.value='';render();query.focus();return}
    if(b.id==='mi-back')return shadowLesson(current,back)
    if(b.hasAttribute('data-mi-id')){
      const id=Number(b.dataset.miId)
      shadowLesson(id,back&&id===current)
    }
  }
  render()
}
