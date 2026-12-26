// Private child of the walkthrough. Only the disposable database is mounted.
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
if (!process.connected || process.env.HOST!=='127.0.0.1' || process.env.PORT!=='0' ||
  !process.env.ADMIN_PASSWORD || process.env.TEST_PAY!=='1' || process.env.MODEL_ENDPOINTS || process.env.ALIPAY_SANDBOX_CONFIG) {
  throw Error('请使用家校演示启动器。')
}
process.umask(0o077)
const dir=mkdtempSync(join(tmpdir(),'luming-class-'))
process.env.DATA=dir
// The directory is created here and its path is never supplied by the launcher.
process.once('exit',()=>rmSync(dir,{recursive:true,force:true,maxRetries:2}))
process.once('disconnect',()=>process.exit(0))
for(const s of ['SIGINT','SIGHUP','SIGTERM'])process.once(s,()=>process.exit(0))
await import('../../server.mjs')
delete process.env.ADMIN_PASSWORD
