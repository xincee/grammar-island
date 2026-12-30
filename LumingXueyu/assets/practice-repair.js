// A guided comparison, never a second grader. Only use authored reference
// forms and let the learner choose each edit. The undo history belongs to this
// mounted answer and disappears on typing, navigation or verification.
const PracticeRepair=(()=>{
  const scan=text=>Array.from(text.matchAll(/[+−-]\s*\p{N}+(?:[:：.]\p{N}+)*%?|\p{N}+(?:[:：.]\p{N}+)*%|\p{N}+(?:[:：.]\p{N}+)+|[\p{L}\p{M}\p{N}]+(?:['’‘][\p{L}\p{M}\p{N}]+)*/gu),m=>
    ({word:m[0].normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'"),start:m.index,end:m.index+m[0].length}))
  function diff(raw,model) {
    if (typeof raw!=='string'||typeof model!=='string'||raw.length>320||model.length>320) return
    const a=scan(raw),b=scan(model)
    const n=a.length,m=b.length
    if (!n||!m||Math.abs(n-m)>5) return
    const d=Array.from({length:n+1},()=>new Uint16Array(m+1))
    for (let i=0;i<=n;i++) d[i][0]=i
    for (let j=0;j<=m;j++) d[0][j]=j
    const switched=(i,j)=>i>1&&j>1&&a[i-1].word===b[j-2].word&&a[i-2].word===b[j-1].word
    for (let i=1;i<=n;i++) for (let j=1;j<=m;j++) {
      d[i][j]=a[i-1].word===b[j-1].word?d[i-1][j-1]:1+Math.min(d[i-1][j-1],d[i-1][j],d[i][j-1],
        switched(i,j)?d[i-2][j-2]:65534)
    }
    // No instruction to replace an unrelated sentence with a model answer.
    const cost=d[n][m]
    if (cost>5||cost>Math.max(1,Math.ceil(Math.max(n,m)*.55))) return
    const ranges=[]
    let i=n,j=m
    while (i||j) {
      if (i&&j&&a[i-1].word===b[j-1].word) {i--;j--;continue}
      const end=i,stop=j,prev=d[i][j]-1
      if (switched(i,j)&&d[i-2][j-2]===prev) {i-=2;j-=2}
      else if (i&&j&&d[i-1][j-1]===prev) {i--;j--}
      else if (i&&d[i-1][j]===prev) i--
      else j--
      const last=ranges.at(-1)
      if (last&&last.i===end&&last.j===stop) Object.assign(last,{i,j})
      else ranges.push({i,j,end,stop})
    }
    function span(words,start,end) {
      const at=start<words.length?words[start].start:words.at(-1).end
      return [at,start===end?at:words[end-1].end]
    }
    const edits=ranges.reverse().map(({i,j,end,stop})=>{
      const [left,right]=span(a,i,end),[from,to]=span(b,j,stop)
      return {left,right,from,to,old:raw.slice(left,right),fresh:model.slice(from,to)}
    })
    return {raw,model,cost,edits}
  }
  function plan(raw,turn,reference) {
    const forms=[...new Set([reference,turn.text,...(turn.accept||[])].filter(Boolean))]
    const found=forms.map(text=>diff(raw,text)).filter(Boolean).sort((a,b)=>a.cost-b.cost||a.edits.length-b.edits.length)[0]
    if (found?.cost) return found
  }
  function apply(item,index) {
    const {raw}=item,edit=item.edits[index]
    if (!edit) return raw
    let {left,right,fresh}=edit
    if (left===right) {
      if (left>0&&/[\p{L}\p{M}\p{N}]/u.test(raw[left-1])) fresh=' '+fresh
      if (right<raw.length&&/[\p{L}\p{M}\p{N}]/u.test(raw[right])) fresh+=' '
    }
    if (!fresh) {
      if (raw[right]===' ') right++
      else if (raw[left-1]===' ') left--
    }
    return raw.slice(0,left)+fresh+raw.slice(right)
  }
  function marked(item,source) {
    const raw=source?item.raw:item.model
    let at=0,out=''
    for (const x of item.edits) {
      const start=source?x.left:x.from,end=source?x.right:x.to
      out+=esc(raw.slice(at,start))
      if (start!==end) out+=(source?'<del>':'<ins>')+esc(raw.slice(start,end))+(source?'</del>':'</ins>')
      else if (source) out+='<span class="rx-gap" aria-label="补在这里">＋</span>'
      at=end
    }
    return out+esc(raw.slice(at))
  }
  function mount(reply,turn,reference,verify,valid) {
    const input=reply.querySelector('textarea')
    const item=plan(input.value,turn,reference)
    if (!item) return
    const note=reply.querySelector('.sr-feedback')
    const first=item.edits[0]
    // The checker may expand a correct digit into words before comparing.
    // Keep its hint consistent with the numeric form visible in the editor.
    if (/^(对照示范|和示范)/.test(note.textContent)&&/^\d/.test(first.old)&&/^\d/.test(first.fresh)) {
      const what=/[:：]/.test(first.fresh)?'时间':'数字'
      note.textContent='再核对一下'+what+'。你写的是「'+first.old+'」，参考写法是「'+first.fresh+'」。'
    }
    const root=document.createElement('details')
    root.className='rx-fix'
    const history=[]
    const lang=turn.lang==='es'?'es':'en'
    const quote=word=>'<span lang="'+lang+'">'+esc(word)+'</span>'
    const label=x=>!x.old?'补上 '+quote(x.fresh):!x.fresh?'删去 '+quote(x.old):
      quote(x.old)+' '+icon('arrow')+' '+quote(x.fresh)
    function paint(current) {
      const n=current.edits.length
      const changes=current.edits.map((x,i)=>{
        if (apply(current,i).length>input.maxLength) return ''
        return `<button type="button" data-rx="fix" data-i="${i}">
          <b>改第 ${i+1} 处</b><span>${label(x)}</span></button>`
      }).join('')
      const status=n?'对照修改 · '+n+' 处':'已按示范修改'
      root.innerHTML=`<summary>${status}</summary>
        <div class="rx-body">
          ${n?`<div class="rx-lines"><small>你写的</small><p lang="${lang}">${marked(current,true)}</p>
            <small>一种参考写法</small><p lang="${lang}">${marked(current,false)}</p></div>
            <small>只和这句参考写法比较。点下面的词块逐处修改，也可以回到输入框自己改。</small>
            <div class="rx-picks">${changes}</div>`:
            `<p lang="${lang}">${esc(current.raw)}</p><small>再读一遍，确认想表达的意思后核对。</small>`}
          <div class="rx-actions">${history.length?'<button type="button" data-rx="undo">撤销上一步</button>':''}
          ${n?'<button type="button" data-rx="edit">自己改</button>':''}</div></div>`
      root.onclick=e=>{
        const b=e.target.closest('[data-rx]')
        if (!b||!root.isConnected||!valid()) return
        if (input.value!==current.raw) return root.remove()
        if (b.dataset.rx==='edit') {
          const x=current.edits[0]
          input.focus()
          input.setSelectionRange(x.left,x.right)
          return
        }
        const undo=b.dataset.rx==='undo'
        const value=undo?history.pop():apply(current,Number(b.dataset.i))
        if (value===undefined||value===input.value||value.length>input.maxLength) return
        const update=diff(value,current.model)
        if (!update) return
        if (!undo) history.push(input.value)
        input.value=value
        input.dispatchEvent(new Event('input'))
        // Manual edits clear this comparison. Reattach only for our own
        // explicit substitutions so they can be undone without losing focus.
        reply.querySelector('.sr-feedback').after(root)
        paint(update)
        const next=root.querySelector(undo?'[data-rx=undo]':'[data-rx=fix]')||(!update.edits.length?verify:root.querySelector('summary'))
        next.focus({preventScroll:true})
        next.scrollIntoView({block:'nearest'})
      }
    }
    reply.querySelector('.sr-feedback').after(root)
    paint(item)
  }
  return {diff,plan,apply,mount}
})()
if (typeof module!=='undefined') module.exports=PracticeRepair
