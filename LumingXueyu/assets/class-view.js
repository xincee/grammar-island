// For a large class almost every learner receives the same set of questions.
// Send the common metadata once. Preserve the existing view for older clients.
const ClassView=(()=>{
  const format='grouped-work-v1'
  function compact(data) {
    const catalog={}
    const students=data.students.map(({work,...s})=>({...s,work:work.map(w=>{
      const {id,topic,point,label,batch,due,...status}=w
      catalog[id]??={id,topic,point,label,batch,due}
      if(status.correct===null&&status.available===1)return id
      return [id,status]
    })}))
    return {...data,format,catalog,students}
  }
  function restore(data){
    if(data.format!==format)return data
    const {catalog,format:_,students,...base}=data
    return {...base,students:students.map(({work,...s})=>({...s,work:work.map(row=>{
      if(Array.isArray(row))return {...catalog[row[0]],...row[1]}
      return {...catalog[row],available:1,correct:null,fixed:null,retries:null,late:false,...(s.states?{hasFeedback:false}:{})}
    })}))}
  }
  return {format,compact,restore}
})()
if(typeof module!=='undefined')module.exports=ClassView
