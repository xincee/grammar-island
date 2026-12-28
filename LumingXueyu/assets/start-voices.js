// Stable recording names use the station and branch, not the order in one attempt.
const StartVoices=(()=>{
  const voices={
    primary:['k','af_heart',.87,'en-us'],
    middle:['j','af_bella',.92,'en-us'],
    senior:['s','bf_emma',.95,'en-gb'],
    adult:['a','am_michael',.96,'en-us'],
    spanish:['e','ef_dora',.91,'es']
  }
  function file(path,g,branch,form){
    return 'start-'+voices[path][0]+g+'-'+branch+'-'+form+'.m4a'
  }
  const line=f=>f.prompt.replace('___',()=>f.choices[0])
  function tasks(book){
    const out={}
    for(const [path,route] of Object.entries(book)){
      const [,voice,speed,lang]=voices[path]
      route.groups.forEach((group,g)=>group.cards.forEach((card,branch)=>{
        card.forms.forEach((f,form)=>{
          out[file(path,g,branch,form)]=[line(f),voice,speed,lang]
        })
      }))
    }
    return out
  }
  return {file,line,tasks}
})()
if(typeof module!=='undefined')module.exports=StartVoices
