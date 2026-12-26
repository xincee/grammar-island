// Keep the original SQLite result if an IO or full-disk error has already
// rolled back the transaction. Do not issue another ROLLBACK in that case.
export function atomicWrite(db,fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const value=fn()
    if(value&&typeof value.then==='function')throw TypeError('Database work must finish synchronously')
    db.exec('COMMIT')
    return value
  }catch(error){
    if(db.isTransaction){
      try{db.exec('ROLLBACK')}catch(rollback){
        // Emit numeric diagnostics only. SQL and column values can contain private data.
        console.error('SQLite rollback failed',Number(rollback.errcode)||0)
        try{db.close()}catch{}
      }
    }
    throw error
  }
}
export function databaseFailure(error) {
  if(error?.code!=='ERR_SQLITE_ERROR')return null
  const detail=Number.isInteger(error.errcode)?error.errcode:0
  const primary=detail&255
  if(primary===13)return {detail,status:507,message:'服务端存储空间不足，请稍后再试。'}
  if([5,6,7,8,9,10,14,15].includes(primary))return {detail,status:503,message:'服务端存储暂时不可用，请稍后重试。'}
  return {detail,status:500,message:'服务端未能处理本次数据，请稍后重试。'}
}
