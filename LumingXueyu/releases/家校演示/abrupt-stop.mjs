// Signal the launcher and simulate losing its control channel. The server uses
// only its new disposable directory and must not outlive either event.
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {readdirSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {startDemo} from './start.mjs'
const folders=()=>readdirSync(tmpdir()).filter(n=>n.startsWith('luming-class-'))
const old=new Set(folders())
const created=()=>folders().filter(n=>!old.has(n))
async function closed(origin){
  assert.equal(created().length,0)
  await assert.rejects(fetch(origin+'/health',{signal:AbortSignal.timeout(2000)}))
}
const early=new AbortController()
const launching=startDemo({headless:true,signal:early.signal})
early.abort()
await assert.rejects(launching)
assert.equal(created().length,0)
await assert.rejects(startDemo({headless:true,signal:early.signal}))
assert.equal(created().length,0)
console.log('PASS cancellation during classroom startup and before launch left no temporary service')
const controller=new AbortController()
const demo=await startDemo({headless:true,signal:controller.signal})
try{
  await demo.open('yu')
  assert.equal(created().length,1)
  controller.abort()
  await demo.done
  await closed(demo.school.origin)
  console.log('PASS launcher interruption closes the learner and clears the classroom')
}finally{await demo.close()}
const child=fork(fileURLToPath(new URL('temporary-service.mjs',import.meta.url)),[],{
  env:{HOST:'127.0.0.1',PORT:'0',TEST_PAY:'1',TMPDIR:tmpdir(),ADMIN_PASSWORD:randomBytes(20).toString('hex')},
  execArgv:[],stdio:['ignore','ignore','inherit','ipc']
})
try{
  const [ready]=await once(child,'message',{signal:AbortSignal.timeout(12000)})
  const origin='http://127.0.0.1:'+ready.port
  assert.equal((await fetch(origin+'/health')).ok,true)
  assert.equal(created().length,1)
  const exited=once(child,'exit',{signal:AbortSignal.timeout(8000)})
  child.disconnect()
  await exited
  await closed(origin)
  console.log('PASS losing the IPC parent also stops the disposable server and removes the temporary database')
}finally{
  if(child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await delay(250)}
}
