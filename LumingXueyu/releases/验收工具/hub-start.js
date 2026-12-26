// One station using the learner's actual cards and branch logic. No persistence.
;(()=>{
  const root=document.getElementById('voy-body')
  const select=document.getElementById('voy-path')
  const title=document.getElementById('voy-title')
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
  let path,group,form,picks,choice
  for(const p of RouteStart.paths)select.add(new Option(RouteStart.label[p]+(p==='spanish'?'':'英语'),p))
  function reset(next=false){
    path=select.value
    const course=StartCards[path]
    title.textContent=course.title
    group=course.groups[0];picks='';form=next?1-form:0
    paint(next)
  }
  function paint(focus){
    const test=RouteStart.replay(path,picks)
    const lang=path==='spanish'?'es':'en'
    if(test.stations.length){
      const rows=test.stations[0]
      const todo=rows.find(x=>!RouteStart.yes(x.pick))
      root.innerHTML=`<h4 tabindex="-1">${todo?'先练习'+group.cards[todo.branch].goal:'第一站的两句都很稳'}</h4>
        <small>${rows.length} 题中，有把握答对 ${rows.filter(x=>RouteStart.yes(x.pick)).length} 题</small>
        ${rows.map(x=>{
          const f=group.cards[x.branch].forms[form]
          const [a,b]=f.prompt.split('___')
          const answer=RouteStart.chosen(x.pick)
          return `<div class="voy-reason"><small>${answer===null?'跳过了':'选了 '+esc(f.choices[answer])+(RouteStart.unsure(x.pick)?' · 没把握':'')}</small>
          <b lang="${lang}">${esc(a)}<mark>${esc(f.choices[0])}</mark>${esc(b)}</b><p>${esc(f.why)}</p></div>`
        }).join('')}
        <button data-voy="again">换一套，再试一站</button>`
    }else{
      const x=test.next
      const f=group.cards[x.branch].forms[form]
      const ordered=[[1,0,2],[2,1,0],[0,2,1]][(select.selectedIndex+x.branch+form)%3]
      choice=null
      root.innerHTML=`<small>${esc(group.name)} · 第 ${x.index+1} 题</small><h4 tabindex="-1">${esc(f.cue)}</h4>
        <p class="voy-line" lang="${lang}">${esc(f.prompt)}</p>
        <div class="voy-answers" role="group" aria-label="选词">${ordered.map(i=>
        `<button lang="${lang}" aria-pressed="false" data-voy="pick" data-index="${i}">${esc(f.choices[i])}</button>`).join('')}</div>
        <label class="voy-guess"><input type="checkbox" id="voy-guess"> 我没把握</label>
        <div class="voy-next"><button data-voy="go" disabled>确认并继续</button><button data-voy="skip">还没学过，跳过</button></div>`
    }
    if(focus)root.querySelector('h4').focus()
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button[data-voy]')
    if(!b||b.disabled||!root.contains(b))return
    const action=b.dataset.voy
    if(action==='again')return reset(true)
    if(action==='pick'){
      choice=Number(b.dataset.index)
      for(const el of root.querySelectorAll('[data-voy=pick]'))el.setAttribute('aria-pressed',String(el===b))
      root.querySelector('[data-voy=go]').disabled=false
      return
    }
    if(action!=='skip'&&choice===null)return
    picks+=RouteStart.encode(action==='skip'?null:choice,document.getElementById('voy-guess').checked)
    paint(true)
  })
  select.addEventListener('change',()=>reset(false))
  reset(false)
})()
