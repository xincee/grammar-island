// Optional scaffolding for dialogue and transfer responses. The small, fixed
// deck is separate from the graded lesson puzzle. Only "helped" persists.
const PracticeTiles = (() => {
  function groups(line) {
    const words=line.trim().split(/\s+/u)
    if (words.length<=9) return words
    const out=[]
    let piece=[]
    const end=/[.!?…,:;]["”’)]?$/u
    const links=/^(?:a|an|the|my|your|their|his|her|our|to|at|of|for|on|in|and|but|or|de|del|la|las|el|los|mi|su|al|en|un|una|y|pero|que|por|para)$/iu
    for (let i=0;i<words.length;i++) {
      const word=words[i]
      piece.push(word)
      const close=end.test(word) || i===words.length-1
      if (close || piece.length>=4 || (piece.length>=2 && !links.test(word) &&
        (links.test(words[i+1]) || piece.length===3 || end.test(words[i+2]||'')))) {
        out.push(piece.join(' '))
        piece=[]
      }
    }
    return out
  }
  function make(words,shuffle) {
    const result={words,order:shuffle(words.map((_,i)=>i)),picked:[]}
    // Avoid displaying the solution even for palindromes or repeated words.
    if (result.order.every((j,i)=>words[i]===words[j])) result.order.push(result.order.shift())
    return result
  }
  function prefix({words,picked}) {
    let n=0
    while(n<picked.length && words[picked[n]]===words[n]) n++
    return n
  }
  function view(button) {
    return `<div class="pt" role="group" aria-label="借助词块拼句">
      <small>按顺序点选词块。拼完会安排一次不看词块的复习。</small>
      <div class="pt-picked" role="group" aria-label="拼好的部分，点词可放回"></div>
      <div class="pt-tools">${button('ptUndo',icon('history')+'撤回')}${button('ptHint','提示下一块')}${button('ptReset','重拼')}</div>
      <div class="pt-bank" role="group" aria-label="待选词块"></div>
      <p class="pt-message" role="status"></p>
      ${button('ptFix','留住正确开头，重新选','sr-soft','hidden')}
      ${button('ptCheck','核对顺序','sr-primary')}</div>`
  }
  function mount(reply,puzzle,button,control,complete) {
    const {words,order,picked}=puzzle, root=reply.querySelector('.pt')
    const bank=root.querySelector('.pt-bank'), tray=root.querySelector('.pt-picked'), msg=root.querySelector('.pt-message')
    const tile=(k,source)=>button(source,esc(words[k]),'pt-chip','data-chip="'+k+'"')
    bank.innerHTML=order.map(k=>tile(k,'ptAdd')).join('')
    const source=k=>bank.querySelector('[data-chip="'+k+'"]')
    function redraw() {
      const first=prefix(puzzle)
      for (const b of bank.querySelectorAll('button')) {
        b.disabled=picked.includes(Number(b.dataset.chip))
        b.classList.remove('pt-clue')
      }
      tray.style.minHeight=Math.max(58,bank.offsetHeight+16)+'px'
      tray.innerHTML=picked.map(k=>tile(k,'ptRemove')).join('')||'<small>把词块放在这里</small>'
      control('ptUndo').disabled=!picked.length
      control('ptReset').disabled=!picked.length
      control('ptFix').hidden=true
      control('ptHint').disabled=first===words.length
      control('ptCheck').disabled=!picked.length
      msg.textContent='已选 '+picked.length+' / '+words.length+' 块'
    }
    function issue(hint) {
      const n=prefix(puzzle)
      if (n===words.length) return complete()
      if (n<picked.length) {
        const bad=tray.querySelectorAll('button')[n]
        bad.classList.add('pt-wrong')
        control('ptFix').hidden=false
        msg.textContent='对照录音，第 '+(n+1)+' 块开始不同。'+(hint?'可以换成「'+words[n]+'」。':'')
      } else if (hint) {
        const next=order.find(k=>words[k]===words[n]&&!picked.includes(k))
        const chip=source(next)
        chip.classList.add('pt-clue')
        msg.textContent='下一块试试「'+words[n]+'」。'
        chip.focus({preventScroll:true})
      } else msg.textContent='开头对了。还有 '+(words.length-n)+' 块，接着拼吧。'
      msg.scrollIntoView({block:'nearest'})
    }
    redraw()
    return (action,b)=>{
      const k=Number(b.dataset.chip)
      if (action==='ptHint'||action==='ptCheck') return issue(action==='ptHint')
      let focus
      if (action==='ptAdd' && order.includes(k) && !picked.includes(k)) picked.push(k)
      else if (action==='ptRemove' && picked.includes(k)) {
        picked.splice(picked.indexOf(k),1)
        focus=k
      } else if (action==='ptUndo') focus=picked.pop()
      else if (action==='ptReset') picked.length=0
      else if (action==='ptFix') picked.length=prefix(puzzle)
      else return
      redraw()
      const next=focus!=null?source(focus):bank.querySelector('button:enabled')||control('ptCheck')
      next.focus({preventScroll:true})
      if (picked.length===words.length) control('ptCheck').scrollIntoView({block:'nearest'})
    }
  }
  return {groups,make,prefix,view,mount}
})()
if(typeof module!=='undefined')module.exports=PracticeTiles
