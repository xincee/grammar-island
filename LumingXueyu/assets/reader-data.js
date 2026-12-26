// Plain-text reading lines used by the generator, client and packaging checks.
const ReadLines=(()=>{
  const file=(id,i)=>'read-'+id+'-'+i+'.m4a'
  const items=x=>x.read.text.flat().map(([en,zh])=>[en.replaceAll('*',''),zh])
  const cast={
    primary:['af_heart',.86,'en-us'],
    middle:['af_bella',.91,'en-us'],
    senior:['bf_emma',.94,'en-gb'],
    adult:['am_michael',.95,'en-us'],
    spanish:['ef_dora',.9,'es']
  }
  function tasks(list){
    const out={}
    for(const x of list)items(x).forEach(([text],i)=>{
      out[file(x.id,i)]=[text,...cast[x.path]]
    })
    return out
  }
  return {file,items,cast,tasks}
})()
if(typeof module!=='undefined')module.exports=ReadLines
