// An entirely offline, fictional schedule. Use the learner's actual logic.
;(()=>{
  const $=key=>document.getElementById('hours-'+key)
  const C=QuietClock,days=[1,2,3,4,5,6,7]
  const platform=[
    {days,from:1320,until:360,features:['arena','tutor']},
    {days:days.slice(0,5),from:720,until:780,features:['mic']}
  ]
  const night={days,from:1260,until:420,features:C.features}
  let child='rain'
  function update(){
    const name=child==='rain'?'小雨':'子木'
    const minute=Number($('minute').value),day=Number($('day').value)
    const at=Date.UTC(2026,11,20,16)+((day-1)*1440+minute)*60000
    const rules=child==='rain'&&$('extra').checked?[...platform,night]:platform
    const label=C.clock(at)
    $('read').textContent=label
    $('minute').setAttribute('aria-valuetext',C.labels[day-1]+' '+label)
    for(const id of ['rain','wood'])$(id).setAttribute('aria-pressed',String(id===child))
    const held=[]
    const fields=C.features.map(k=>{
      const spans=C.intervals(rules,k),parts=C.daily(spans,day)
      const {quiet}=C.state(spans,at)
      if(quiet)held.push(C.names[k])
      const band=parts.map(([a,b])=>`<i style="left:${a/14.4}%;width:${(b-a)/14.4}%"></i>`).join('')
      return `<div class="hours-part" data-key="${k}" data-quiet="${quiet}">
        <div><b>${C.names[k]}</b><span>${quiet?'休息中':'非休息时段'}</span></div>
        <div class="hours-band" aria-hidden="true">${band}<em style="left:${minute/14.4}%"></em></div>
        <small>${C.describe(spans,at)}</small></div>`
    })
    $('map').innerHTML=fields.join('')
    const message=held.length===3?'三项都在休息，还能听示范、上课和做作业。':
      held.length===0?'三项都不在休息时段，使用时仍要满足原有授权。':
      held.join('、')+'正在休息。'+(held.length===1&&held[0]===C.names.mic?'已获许可的 AI 学伴还能打字。':'')
    $('caption').textContent=name+' · '+C.labels[day-1]+' '+label+'　'+message
  }
  for(const id of ['rain','wood'])$(id).onclick=()=>{child=id;update()}
  $('minute').oninput=$('day').onchange=$('extra').onchange=update
  for(const button of $('lab').querySelectorAll('[data-jump]'))
    button.onclick=()=>{$('minute').value=button.dataset.jump;update()}
  update()
})()
