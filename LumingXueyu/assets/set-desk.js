// 教研稿与个人课程共用题目结构和表单。预览只在内存中进行。
const SetDesk=(()=>{
  let session=null
  const stages=['全年龄段','青少年和成人','仅成人']
  const examples={
    en: {
      meta:['谁在做这件事？','Subject pronouns','主语是句子里说的那个人或事物。比如「我看见海豹」，谁看见？我。所以「我」是主语。I 和 me 都是「我」，做主语时用 I，这种形式叫主格。换成「海豹看见我」，就说 A seal sees me。','I see a seal.'],
      items:[
        ['___ can see a little seal.','I','Me','My','先问「谁看到了小海豹？」是我。在 can 前面做主语，用 I。Me 放在动词后表示动作落在我身上，my 表示「我的」。'],
        ['Mia is on the boat. ___ waves to us.','She','Her','Hers','谁在招手？是 Mia。第二句用 she 代替 Mia 做主语。Her 可以说「她的船」，hers 可以单独表示「她的」。'],
        ['My brother and I are at the beach. ___ collect shells.','We','Us','Our','捡贝壳的是哥哥和我。我们一起做这件事，用主格 we。Us 作宾语，our 后面一般要接名词。'],
        ['The little seal swims to ___.','me','I','my','这次游过来的是小海豹，主语已经有了。To 后面写「我」要用 me。']
      ]
    },
    es: {
      meta:['介绍自己和伙伴','El verbo ser','介绍某人是谁时，ser 要跟说的是谁一起变。说我用 soy，说你用 eres，说他或她用 es。','Yo soy Ana.'],
      items:[
        ['Yo ___ Ana.','soy','eres','es','说的是我 yo，ser 用 soy。'],
        ['Tú ___ mi amigo.','eres','soy','son','说的是你 tú，ser 用 eres。'],
        ['Ella ___ mi profesora.','es','soy','eres','说的是她 ella，ser 用 es。']
      ]
    }
  }
  const button=(label,job,style='',disabled=false)=>'<button type="button" data-do="'+job+'" class="'+style+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
  const blank=()=>['','','','','']
  const inUse=s=>!!s && s===session && s.root.isConnected && s.owner===storageKey() && sessionCurrent()
  function allowClose() {
    const s=session
    if(!s || !s.root.isConnected || !inUse(s)){session=null;return true}
    if(s.busy)return false
    if(s.dirty && !confirm('离开会丢失尚未保存的修改。确定离开吗？'))return false
    session=null
    return true
  }
  function item(s){
    const clean=v=>v.map(t=>t.trim())
    return {level:s.level,v:[...clean(s.meta),...clean(s.items[0])],questions:s.items.slice(1).map(clean),
      ...(s.lang==='es'?{lang:'es'}:{})}
  }
  function open(old,editor=false,source) {
    const lang=editor?'en':old?langOf(old):nowLang()
    box(editor?'课程编辑':old?'编辑自建课':'新建语法课','<form novalidate id="editor" class="set-desk"></form>')
    dlg.classList.add('set-dialog')
    const root=$('#editor')
    const s=session={root,editor,source,lang,owner:storageKey(),old:old?structuredClone(old):undefined,
      minAge:source?.minAge||0,meta:old?old.v.slice(0,4):['','','',''],level:old?.level||'A1',
      items:old?structuredClone(LessonBank.rows(old)):[blank()],step:'course',index:0,raw:'',dirty:false,busy:false}
    root.onsubmit=e=>{e.preventDefault();act(s,s.step==='bulk'?'apply':'save')}
    root.onclick=e=>{
      const target=e.target.closest('[data-do]')
      if(target && !target.disabled)act(s,target.dataset.do)
    }
    root.oninput=e=>{
      if(!inUse(s))return
      const el=e.target, n=Number(el.dataset.field)
      if(el.name==='level')s.level=el.value
      else if(el.name==='minAge')s.minAge=Number(el.value)
      else if(el.id==='set-paste')s.raw=el.value
      else if(n<4)s.meta[n]=el.value
      else if(n<9)s.items[s.index][n-4]=el.value
      s.dirty=true
      const alert=root.querySelector('[role=alert]')
      if(alert)alert.hidden=true
      el.removeAttribute('aria-invalid')
    }
    render(s)
  }
  function field(s,n,label,ph,lines=0) {
    const text=n<4?s.meta[n]:s.items[s.index][n-4]
    const attrs=' data-field="'+n+'" name="'+(s.editor?'v'+n:'v')+'" maxlength="1000" required placeholder="'+esc(ph)+'"'
    return '<label>'+label+(lines?'<textarea rows="'+lines+'"'+attrs+'>'+esc(text)+'</textarea>':
      '<input'+attrs+' value="'+esc(text)+'">')+'</label>'
  }
  function course(s) {
    const sample=examples[s.lang].meta
    return '<div class="set-hero">'+artOf('章意')+'<div><b>'+langNames[s.lang]+' · '+(s.editor?'教研扩展课':'我的语法课')+'</b><p>'+
      (s.editor?'送审后，由另一位审核人员核对整组题。':'写一条规则，换几个句子练。仅保存到自己的学习档案。')+'</p></div></div>'+
      (s.old?'':button('填入示例课 · '+sample[0],'example','soft'))+
      (s.editor?'<label>适用学习阶段<select name="minAge">'+stages.map((label,i)=>'<option value="'+i+'"'+(s.minAge===i?' selected':'')+'>'+label+'</option>').join('')+'</select></label>':'')+
      '<div class="set-course-title">'+field(s,0,'课程名',sample[0])+'<label>分级<select name="level">'+options(levels,s.level)+'</select></label></div>'+
      field(s,1,s.lang==='es'?'西班牙文名称':'英文名称',sample[1])+
      field(s,2,'知识讲解','用自己的话解释一条规则。',3)+
      field(s,3,'例句',sample[3])
  }
  function pager(s) {
    return '<div class="set-pager" role="group" aria-label="切换题目">'+s.items.map((row,i)=>
      '<button type="button" aria-label="第 '+(i+1)+' 题" aria-pressed="'+(i===s.index)+'" data-do="at-'+i+'">'+(i+1)+'</button>').join('')+
      (s.step==='items'&&s.items.length<LessonBank.limit?button('＋ 加题','add','soft'):'')+'</div>'
  }
  function question(s) {
    const row=examples[s.lang].items[0],n=s.index
    return pager(s)+'<div class="set-heading"><b>第 '+(n+1)+' 题</b>'+
      button('前移','prev','link',n===0)+button('后移','next','link',n===s.items.length-1)+
      button('移除','drop','bad',s.items.length===1)+'</div>'+
      field(s,4,'填空题 · 用 ___ 留一个空',row[0],2)+field(s,5,'正确答案',row[1])+
      '<div class="set-two">'+field(s,6,'干扰项一',row[2])+field(s,7,'干扰项二',row[3])+'</div>'+
      field(s,8,'答案解析','告诉学习者先看哪个词，再解释为什么。',3)+
      button('从表格批量粘贴','bulk','soft')
  }
  function bulk(s) {
    return '<div class="set-hero">'+artOf('章意')+'<div><b>一行一道题 · 最多 '+LessonBank.limit+' 题</b><p>从表格复制五列，或用竖线 | 分隔。可直接复制下方示例。</p></div></div>'+
      '<div class="set-example">题干 | 正确答案 | 干扰项一 | 干扰项二 | 解析<br>'+esc(examples[s.lang].items[0].join(' | '))+'</div>'+
      '<label>粘贴题目<textarea id="set-paste" maxlength="64000" rows="7" placeholder="粘贴后可逐道检查">'+esc(s.raw)+'</textarea></label>'+
      '<small>新题会追加到已有题目后面，当前空白题会被替换。遇到错误会保留原题组。</small>'
  }
  function preview(s) {
    const row=s.items[s.index]
    return '<div class="set-hero">'+artOf('梦颖')+'<div><b>试做 · 不计入成绩</b><p>'+esc(s.meta[0])+' · '+esc(s.level)+'</p></div></div>'+
      '<details class="set-rule"><summary>查看讲解和例句</summary><p>'+esc(s.meta[2])+'</p><blockquote>'+esc(s.meta[3])+'</blockquote></details>'+
      pager(s)+'<h3>'+said(row[0])+'</h3>'+shuffled([1,2,3]).map(i=>button(esc(row[i]),'pick-'+i,'option')).join('')+
      '<div class="set-preview-result" aria-live="polite"></div>'
  }
  function render(s,focus) {
    const n=s.items.length, meta=s.step==='course',paste=s.step==='bulk',look=s.step==='preview'
    const tabs=[['course','讲解'],['items','题组 · '+n],['preview','试做']]
    const bar='<div class="set-tabs" role="group" aria-label="编辑步骤">'+tabs.map(([k,title])=>
      '<button type="button" data-do="'+k+'" aria-pressed="'+(s.step===k||(k==='items'&&paste))+'">'+title+'</button>').join('')+'</div>'
    const footer=paste?button('取消','discard')+button('加入题组','apply','primary'):
      (meta?button('编写题目','items','soft'):look?button('返回修改','items','soft'):button('试做','preview','soft'))+
      '<button type="submit" class="primary">'+(s.editor?'提交审核':'保存课程')+'</button>'
    s.root.innerHTML=bar+'<p role="alert" hidden></p>'+(meta?course(s):paste?bulk(s):look?preview(s):question(s))+
      '<div class="set-footer">'+footer+'</div>'+
      (meta && s.old && !s.editor?button('删除这堂课','remove','bad'):'')+
      (meta && s.editor?button('回到课程审核','back','link'):'')
    dlg.scrollTop=0
    if(focus)s.root.querySelector(focus)?.focus({preventScroll:true})
  }
  function warn(s,text,field) {
    const el=s.root.querySelector('[role=alert]')
    el.hidden=false
    el.textContent=text
    dlg.scrollTop=0
    if(field!==undefined) {
      const target=s.root.querySelector('[data-field="'+field+'"]')
      target?.setAttribute('aria-invalid','true')
      target?.focus({preventScroll:true})
    }
  }
  function validate(s) {
    const error=LessonBank.check(item(s))
    if(!error)return true
    s.step=error.at<0?'course':'items'
    if(error.at>=0)s.index=error.at
    render(s)
    warn(s,error.message,error.field)
    return false
  }
  async function submit(s,remove) {
    const x=item(s)
    if(s.editor) {
      const source=s.source
      if(window.dashboardData?.lessonSets!==1)
        return warn(s,'服务版本较早，请升级到 1.0.38 或更高版本后再提交题组。')
      if([...x.v,...x.questions.flat()].some(hasTutorContact))return warn(s,'请移除课程中的联系方式。')
      await call('lesson',{...x,minAge:s.minAge,target:source?.id||0,revision:source?.revision||0,actionVersion:source?.actionVersion||0})
      if(!inUse(s))return
      s.dirty=false
      session=null
      try{
        window.dashboardData=await call('panel')
        if(s.root.isConnected)contentPanel()
        notice('已提交整组题目，等待审核。')
      }catch{
        if(s.root.isConnected)box('已提交审核',info('刷新列表暂时失败，已保存本次提交。')+btn('重新查看','panel()','primary'))
      }
      return
    }
    if(s.lang!==nowLang())return warn(s,'学习语言已变化，请切回原来的语言后再编辑。')
    const prior=s.old, latest=prior && u.custom.find(y=>y.id===prior.id)
    const changed=prior && !LessonBank.same(prior,latest)
    if(changed && remove)return warn(s,'这堂课已在另一台设备上修改，请刷新后再删除。')
    if(changed && !confirm('其他设备已修改这堂课。要保留当前版本，并将你的修改另存为副本吗？'))return
    const id=prior&&!changed ? prior.id : LessonBank.newId(new Set([...all,...u.custom].map(y=>y.id)))
    if(changed)x.v[0]=x.v[0].slice(0,988)+'（冲突副本）'
    const next={...x,id}
    const custom=remove ? u.custom.filter(y=>y.id!==id) :
      latest&&!changed ? u.custom.map(y=>y.id===id?next:y) : [...u.custom,next]
    if(!remove && JSON.stringify({...u,custom}).length>=560000)
      return warn(s,'档案空间不足，请先导出学习档案并精简旧课程，再保存。')
    const previous=structuredClone(u)
    try{
      u.custom=custom
      all=visibleLessons()
      if(remove){
        desk().plan=desk().plan.filter(n=>n!==id)
        if(!desk().plan.length)plan()
      }
      await save()
    }catch(error){
      u=previous
      all=visibleLessons()
      throw error
    }
    if(!inUse(s))return
    s.dirty=false
    session=null
    go(1)
    $('#order').selectedIndex=2
    filterList()
    if(!remove){
      const first=$('#results [onclick="learn('+id+')"]')
      first?.scrollIntoView({block:'center'})
      notice('已保存 · 共 '+s.items.length+' 题')
    }else notice('已删除这堂课，历史学习记录已保留。')
  }
  async function act(s,action) {
    if(!inUse(s)||s.busy)return
    if(action==='save'||action==='remove') {
      if(action==='save' && !validate(s))return
      if(action==='remove' && !confirm('确定删除这堂自建课和全部配套题目？'))return
      s.busy=true
      s.root.setAttribute('aria-busy','true')
      const controls=[...s.root.querySelectorAll('button:not(:disabled),input,textarea,select')]
      for(const c of controls)c.disabled=true
      try{await submit(s,action==='remove')}
      catch(e){if(inUse(s))warn(s,e.name==='QuotaExceededError'?'本机存储空间不足，请保留编辑内容并清理可用空间。':e.message)}
      finally{s.busy=false;s.root.removeAttribute('aria-busy');for(const c of controls)c.disabled=false}
      return
    }
    if(action==='back') {if(allowClose())contentPanel();return}
    if(action.startsWith('pick-')){
      const n=Number(action.slice(5)),row=s.items[s.index]
      s.root.querySelector('.set-preview-result').innerHTML='<b>'+(n===1?'选对了':'再想想')+' · '+esc(row[1])+'</b>'+
        '<p>'+esc(row[0].replace('___',()=>row[1]))+'</p><p>'+esc(row[4])+'</p>'
      s.root.querySelector('.set-preview-result').scrollIntoView({block:'nearest'})
      return
    }
    if(action==='preview' && !validate(s))return
    if(s.step==='bulk' && action!=='apply' && s.raw.trim() && !confirm('还没有加入这些题，确定放弃粘贴内容？'))return
    if(s.step==='bulk'&&action!=='apply')s.raw=''
    if(['course','items','bulk','preview'].includes(action))s.step=action
    if(action==='discard')s.step='items'
    if(action.startsWith('at-'))s.index=Number(action.slice(3))
    if(action==='example'){
      if((s.meta.some(Boolean)||s.items.flat().some(Boolean))&&!confirm('要用示例替换当前讲解和题目吗？'))return
      const sample=examples[s.lang]
      s.meta=sample.meta.slice()
      s.items=structuredClone(sample.items)
      s.index=0
      s.level='A1'
      s.dirty=true
    }
    if(action==='apply'){
      try{
        const added=LessonBank.parseLines(s.raw)
        const keep=s.items.filter((q,i)=>i!==s.index||q.some(t=>t.trim()))
        const rows=keep.concat(added)
        if(rows.length>LessonBank.limit)return warn(s,'合并后共有 '+rows.length+' 题，每堂课最多 '+LessonBank.limit+' 题。')
        const stems=new Set(keep.map(q=>LessonBank.normalized(q[0])))
        for(const [i,q]of added.entries()){
          const stem=LessonBank.normalized(q[0])
          if(stems.has(stem))return warn(s,'粘贴的第 '+(i+1)+' 题有重复题干，请修改后重试。')
          stems.add(stem)
        }
        s.items=rows
        s.index=keep.length
        s.raw=''
        s.step='items'
        s.dirty=true
      }catch(e){return warn(s,e.message)}
    }
    if(action==='add' && s.items.length<LessonBank.limit){
      s.index=s.items.push(blank())-1
      s.dirty=true
    }
    if(action==='drop' && s.items.length>1) {
      if(s.items[s.index].some(Boolean)&&!confirm('确定移除第 '+(s.index+1)+' 题？保存后生效。'))return
      s.items.splice(s.index,1)
      s.index=Math.min(s.index,s.items.length-1)
      s.dirty=true
    }
    if(action==='prev'||action==='next'){
      const i=s.index,n=i+(action==='prev'?-1:1)
      if(!s.items[n])return
      s.items.splice(n,0,s.items.splice(i,1)[0])
      s.index=n
      s.dirty=true
    }
    render(s,action==='add'?'[data-field="4"]':action==='bulk'?'#set-paste':action.startsWith('at-')?'[aria-pressed="true"][data-do^="at-"]':null)
  }
  function revision(x) {
    const current=x.current ? {v:JSON.parse(x.current),questions:x.currentQuestions||[]} : null
    const draft=LessonBank.imported(x), prior=current?LessonBank.rows(current):[], rows=LessonBank.rows(draft)
    const field=(v,i,old)=>'<p><b>'+LessonBank.labels[i]+'</b> '+
      (old!==undefined&&old!==v?'<del>'+esc(old)+'</del> → ':'')+esc(v)+'</p>'
    const ages='<p><b>适用学习阶段</b> '+(current && x.currentMinAge!==x.minAge?'<del>'+stages[x.currentMinAge||0]+'</del> → ':'')+stages[x.minAge||0]+'</p>'
    const body=ages+draft.v.slice(0,4).map((v,i)=>field(v,i,current?.v[i])).join('')
    const matched=new Set()
    const diffs=rows.map((row,i)=>{
      const before=prior.findIndex(a=>LessonBank.normalized(a[0])===LessonBank.normalized(row[0]))
      if(before!==-1)matched.add(before)
      const old=prior[before]
      const label=!old?'新增':!same(old,row)?'修改':before!==i?'原第 '+(before+1)+' 题':'无修改'
      return '<div class="set-diff"><b>第 '+(i+1)+' 题 · '+label+'</b>'+
        row.map((v,j)=>field(v,4+j,old?.[j])).join('')+'</div>'
    }).join('')
    return '<div class="set-revision">'+body+diffs+prior.map((row,i)=>matched.has(i)?'':
      '<div class="set-diff removed"><b>移除原第 '+(i+1)+' 题</b><del>'+esc(row.join(' · '))+'</del></div>').join('')+'</div>'
  }
  return {open,allowClose,revision}
})()
