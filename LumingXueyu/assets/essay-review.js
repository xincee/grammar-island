// Never let a model choose a DOM selector or a raw offset into a draft.
// Each accepted edit must quote one unique span of the submitted text.
const EssayReview=(()=>{
  const short=(s,n)=>typeof s==='string' && s.trim() && s.length<=n && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/u.test(s)
  function parse(reply,original){
    if(typeof reply!=='string'||reply.length>6000||typeof original!=='string'||original.length>3000)return null
    const text=reply.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'')
    let data
    try{data=JSON.parse(text)}catch{return null}
    if(!data || !short(data.praise,200) || !Array.isArray(data.edits)||data.edits.length>5)return null
    const items=[]
    let skipped=0
    for(const change of data.edits){
      if(!change || !short(change.before,160)||!short(change.after,160)||!short(change.reason,200)||
         change.before===change.after){skipped++;continue}
      const {before,after,reason}=change
      const at=original.indexOf(before),end=at+before.length
      if(at===-1 || original.indexOf(before,at+1)!==-1 || items.some(s=>s.at<end&&s.end>at) ||
        // Do not split a word or a surrogate pair unless the quote includes the complete word.
        (/[A-Za-záéíóúüñ]/i.test(before[0]) && /[A-Za-záéíóúüñ]/i.test(original[at-1]||'')) ||
        (/[A-Za-záéíóúüñ]/i.test(before.at(-1)) && /[A-Za-záéíóúüñ]/i.test(original[end]||'')) ||
        /[\udc00-\udfff]/.test(before[0]) || /[\ud800-\udbff]/.test(before.at(-1))){
          skipped++;continue
        }
      items.push({at,end,before,after,reason})
    }
    const sample=short(data.sample,2000)?data.sample:''
    return {praise:data.praise,items:items.sort((a,b)=>a.at-b.at),sample,skipped}
  }
  function render(original,items,accepted){
    let value='',last=0
    for(let i=0;i<items.length;i++){
      const x=items[i]
      if(original.slice(x.at,x.end)!==x.before || last>x.at)return null
      value+=original.slice(last,x.at)+(accepted.has(i)?x.after:x.before)
      last=x.end
    }
    value+=original.slice(last)
    return value.length<=3000?value:null
  }
  return {parse,render}
})()
if(typeof module!=='undefined')module.exports=EssayReview
function essayFeedback(el,raw,original,field,active){
  const result=EssayReview.parse(raw,original)
  if(!result){
    el.textContent=raw
    return
  }
  if(field.value!==original){
    el.textContent='等待期间草稿已改变。已保留你的新内容，这次建议未套用。'
    return
  }
  let current=original
  const selected=new Set()
  el.textContent=''
  const panel=document.createElement('div')
  panel.className='essay-feedback'
  el.append(panel)
  const detached=()=>{
    if(!panel.isConnected || !active())return
    el.textContent='已保留你手动编辑的版本。上一版建议已收起，内容没有再次发送。'
  }
  field.addEventListener('input',detached,{once:true})
  function draw(){
    panel.innerHTML='<div class="edit-tip">'+editPortrait()+'<div><b>章意老师的反馈</b><p>'+esc(result.praise)+'</p></div></div>'
    if(result.skipped)panel.insertAdjacentHTML('beforeend',info('有 '+result.skipped+' 条建议没有明确对应唯一原文，已略过。'))
    if(result.items.length){
      const title=document.createElement('b')
      title.textContent='已采用 '+selected.size+' / '+result.items.length+' 条 · 未重新发送'
      panel.append(title)
    }
    for(const [i,x] of result.items.entries()){
      const card=document.createElement('article')
      card.className='essay-item'
      card.innerHTML='<small>第 '+(i+1)+' 处</small><p><del>'+esc(x.before)+'</del> → <strong>'+esc(x.after)+'</strong></p>'+
        '<p>'+esc(x.reason)+'</p><button type="button" class="soft">'+(selected.has(i)?'撤销这条':'采用这条建议')+'</button>'
      const button=card.querySelector('button')
      button.setAttribute('aria-label',button.textContent+' · 第 '+(i+1)+' 处')
      button.onclick=()=>{
        if(!active() || !panel.isConnected || !card.isConnected)return
        if(field.value!==current)return detached()
        const was=selected.has(i)
        if(was)selected.delete(i)
        else selected.add(i)
        const value=EssayReview.render(original,result.items,selected)
        if(value===null){
          if(was)selected.add(i)
          else selected.delete(i)
          return notice('超过 3000 个字符，已保留原文。')
        }
        current=field.value=value
        draw()
        panel.querySelectorAll('button')[i].focus({preventScroll:true})
      }
      panel.append(card)
    }
    if(result.sample){
      const details=document.createElement('details')
      details.innerHTML='<summary>对照改写示范</summary><p>'+esc(result.sample)+'</p><small>示范仅供比较，不会覆盖你的草稿。</small>'
      panel.append(details)
    }
  }
  draw()
  panel.scrollIntoView({block:'nearest'})
}
