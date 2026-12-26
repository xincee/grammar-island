// Derive the local recordings from accepted examples only. Neither the wrong
// answers nor a learner's input is ever handed to the synthesis script.
const EchoLines=(()=>{
  const language=id=>+id>=500?'es':'en'
  const key=(lang,text)=>lang+'|'+String(text).normalize('NFC').trim()
  const spoken=text=>typeof text==='string' && !!text.trim() && !/[\u3400-\u9fff]/u.test(text)
  function *entries(notes){
    for(const [id,lesson] of Object.entries(notes)){
      const lang=language(id)
      for(const [depth,note]of [lesson,lesson.deep].entries()){
        if(!note)continue
        for(const [i,[a,b]]of (note.compare||[]).entries()){
          for(const [side,text]of [a,b].entries())if(spoken(text))yield {text,lang,id:+id,depth,part:'compare',i,side}
        }
        for(const [i,[,text]]of (note.mistakes||[]).entries())if(spoken(text))yield {text,lang,id:+id,depth,part:'mistakes',i}
        if(!depth)for(const [i,[text]]of (note.examples||[]).entries())if(spoken(text))yield {text,lang,id:+id,depth,part:'examples',i}
      }
    }
  }
  function tasks(notes){
    const result={},seen=new Set()
    for(const {text,lang,id,depth,part,i,side=0}of entries(notes)){
      const word=key(lang,text)
      if(seen.has(word))continue
      seen.add(word)
      const file='echo-'+id+'-'+depth+part[0]+i+'-'+side+'.m4a'
      result[file]=lang==='es'?[text,'ef_dora',.88,'es']:[text,'af_heart',.9,'en-us']
    }
    return result
  }
  return {language,key,spoken,entries,tasks}
})()
if(typeof module!=='undefined')module.exports=EchoLines
