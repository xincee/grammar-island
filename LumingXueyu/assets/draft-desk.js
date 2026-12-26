// Offsets use textarea UTF-16 positions. Match adjacent words, never across punctuation.
// These are high-confidence reminders, not a score or a substitute for reading context.
const DraftDesk=(()=>{
  const forms=[
    'go goes went gone','eat eats ate eaten','see sees saw seen','write writes wrote written',
    'take takes took taken','make makes made made','read reads read read','meet meets met met',
    'come comes came come','bring brings brought brought','find finds found found',
    'buy buys bought bought','get gets got got','give gives gave given','do does did done',
    'drink drinks drank drunk','send sends sent sent','ride rides rode ridden',
    'speak speaks spoke spoken','leave leaves left left','run runs ran run',
    'play plays played played','help helps helped helped','like likes liked liked',
    'live lives lived lived','study studies studied studied','work works worked worked',
    'finish finishes finished finished','start starts started started','use uses used used',
    'visit visits visited visited','want wants wanted wanted','need needs needed needed',
    'watch watches watched watched','enjoy enjoys enjoyed enjoyed','walk walks walked walked',
    'love loves loved loved','know knows knew known','swim swims swam swum','have has had had',
    'choose chooses chose chosen','tell tells told told','begin begins began begun',
    'break breaks broke broken','drive drives drove driven','fly flies flew flown'
  ].map(line=>line.split(' '))
  const modal=new Set("can can't cannot could couldn't may might must mustn't should shouldn't will won't would wouldn't shall".split(' '))
  const auxiliary=new Set("did didn't does doesn't do don't".split(' '))
  const subjects=['i','you','we','they','he','she','it']
  const isThird=x=>['he','she','it'].includes(x)
  const subjectForm={me:'I',him:'He',her:'She',us:'We',them:'They'}
  const objectForm={i:'me',he:'him',she:'her',we:'us',they:'them'}
  const countable='friends boats shells flags bags books cups maps hats tickets messages projects places rooms chairs photos apples days windows reports'.split(' ')
  const irregular=new Map(forms.filter(([b,s,p,d])=>p!==d && p!==b).map(([b,s,p,d])=>[p,[b,d]]))
  const baseFrom=new Map()
  for(const [base,...others] of forms)for(const word of others)if(word!==base)baseFrom.set(word,base)
  // Homographs can be nouns or adjectives after a modal-looking word (a tin can).
  const tokenize=text=>Array.from(text.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)*/g),m=>({
    at:m.index, end:m.index+m[0].length, raw:m[0], word:m[0].toLowerCase().replaceAll('’',"'")
  }))
  const near=(a,b,s)=>a&&b&&/^[ \t]+$/.test(s.slice(a.end,b.at))
  const cap=(sample,word)=>word==='I'?'I':sample[0]===sample[0].toUpperCase()?word[0].toUpperCase()+word.slice(1):word
  function inspect(text){
    const tokens=tokenize(text),results=[]
    for(let i=0;i<tokens.length;i++){
      const t=tokens[i],p=tokens[i-1],n=tokens[i+1],n2=tokens[i+2]
      const a=near(p,t,text)?p.word:'',w=t.word,b=near(t,n,text)?n.word:'',c=b&&near(n,n2,text)?n2.word:''
      const prefix=text.slice(0,t.at).trimEnd()
      const start=!prefix || /[.!?。？！“":]$/.test(prefix)
      const priorStart=p?text.slice(0,p.at).trimEnd():''
      const opening=!priorStart || /[.!?。？！“":]$/.test(priorStart)
      const compound=['and','or','nor','plus'].includes(tokens[i-2]?.word)
      const singleQuote=/[‘'“"]/.test(text[t.at-1]||'') && /[’'”"]/.test(text[t.end]||'')
      if(singleQuote || /[@_0-9/\-]/.test(text[t.at-1]||'') || /[@_0-9/\-]/.test(text[t.end]||''))continue
      const add=(after,title,tip,example)=>{
        const before=t.raw
        if(before!==after)results.push({at:t.at,end:t.end,before,after,title,tip,example})
      }
      if(start && Object.prototype.hasOwnProperty.call(subjectForm,w) && ['am','is','are','was','were','will','can','could','should'].includes(b)){
        const answer=subjectForm[w]
        add(answer,'谁在做这件事','句首这里是在说谁。做主语时用 '+answer+'，这种写法叫主格。','He is ready. 他准备好了。')
      }else if(Object.prototype.hasOwnProperty.call(objectForm,w) && ['with','for','to','from','between','behind','beside','near'].includes(a) &&
          (!b || ['and','at','on','in','now','yesterday','today','tomorrow','after','before','again','too','every','this','by','next'].includes(b))){
        add(objectForm[w],'动作指向谁','这里的 '+p.raw+' 后面接人，代词用宾格 '+objectForm[w]+'。','Come with me. 和我一起来。')
      }else if(t.raw==='i'){
        add('I','说到自己','表示“我”的代词 I 单独出现时要大写。','You and I can help. 你和我可以帮忙。')
      }else if(!compound && subjects.includes(a) && ['am','is','are'].includes(w)){
        const to=a==='i'?'am':isThird(a)?'is':'are'
        add(to,'谁和谁搭配','说现在的情况，I 后面用 am，he、she、it 后面用 is，you、we、they 后面用 are。','She is here. They are here.')
      }else if(!compound && subjects.includes(a) && ['we','they','you'].includes(a) && w==='was'){
        add('were','说过去的情况','过去说“我们、他们或你当时怎样”，用 were。','We were late yesterday.')
      }else if(!compound && subjects.includes(a) && ["don't","doesn't"].includes(w)){
        const wanted=isThird(a)?"doesn't":"don't"
        if(w!==wanted)add(wanted,'说平时不做什么',p.raw+' 后面用 '+wanted+'，后面的动作词保留原形。','He doesn’t swim. They don’t swim.')
      }else if((modal.has(a)||auxiliary.has(a)) && baseFrom.has(w) &&
          !['a','the','this','that','every','my','your'].includes(tokens[i-2]?.word)){
        const base=baseFrom.get(w)
        add(base,'动作词用原形',p.raw+' 已经说明了时间、能力或语气，后面的动作词就用最基本的形式 '+base+'。','She can swim. We didn’t go.')
      }else if((a==='has'||a==='have'||a==='had') && irregular.has(w)){
        const [base,done]=irregular.get(w)
        add(done,'已经做过的事','用 '+p.raw+' 表示已经发生的事时，'+base+' 要换成过去分词 '+done+'。','We have seen it. 我们已经看过了。')
      }else if((w==='this'||(w==='that' && start)) && countable.includes(b) && ['are','were','look','have','need','belong','seem','cost'].includes(c)){
        const to=w==='this'?'these':'those'
        add(cap(t.raw,to),'一个还是多个',n.raw+' 在这里指多个，所以要用 '+to+'。','This boat is blue. These boats are blue.')
      }else if(['many','two','three','four','five','six','both','several'].includes(a) && countable.includes(w+'s') &&
         (!b || ['are','were','and','in','on','near','for','from','this','every','by','to','with','at','of','before','after'].includes(b))){
        add(t.raw+'s','数一数',p.raw+' 说的是多个，'+t.raw+' 这里要加 s。','I have two maps.')
      }else if(subjects.includes(a) && opening){
        // Limit subject agreement guesses to plain sentence openings.
        const form=forms.find(([base,s])=>w===base || w===s)
        if(form){
          const [base,s]=form,to=isThird(a)?s:base
          if(w!==to && !['read','put'].includes(base))
            add(to,'平常怎么说','如果是在讲常态或习惯，主语 '+p.raw+' 和 '+to+' 搭配。','She walks every day. We walk every day.')
        }
      }
    }
    return results
  }
  function patch(text,x){
    if(!x || !Number.isInteger(x.at)||!Number.isInteger(x.end) || x.at<0 || x.end<=x.at ||
       x.end>text.length || text.slice(x.at,x.end)!==x.before || typeof x.after!=='string')return null
    const result=text.slice(0,x.at)+x.after+text.slice(x.end)
    return result.length<=3000?result:null
  }
  function journal(){
    let undo=[],redo=[]
    return {
      remember(text){undo.push(text);if(undo.length>25)undo.shift();redo=[]},
      back(text){if(!undo.length)return text;redo.push(text);return undo.pop()},
      forward(text){if(!redo.length)return text;undo.push(text);return redo.pop()},
      sync(){undo=[];redo=[]},
      get backReady(){return !!undo.length},get forwardReady(){return !!redo.length}
    }
  }
  const valid=x=>x!==null && typeof x==='object' && !Array.isArray(x) && Object.keys(x).length===2 &&
    [x.fixed,x.solo].every(n=>Number.isInteger(n) && n>=0 && n<4096) && (x.solo & x.fixed)===x.solo
  const merge=(a,b)=>({fixed:(a?.fixed||0)|(b?.fixed||0),solo:(a?.solo||0)|(b?.solo||0)})
  function finish(old,id,solo){
    if(!Number.isInteger(id)||id<0||id>=12)throw Error('未知任务')
    return merge(old,{fixed:1<<id,solo:solo?1<<id:0})
  }
  return {inspect,patch,tokenize,journal,valid,merge,finish}
})()
if(typeof module!=='undefined')module.exports=DraftDesk
