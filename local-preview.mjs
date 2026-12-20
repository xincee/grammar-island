// The double-click preview is always a loopback-only, local-simulation instance.
import { resolve, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { existsSync, lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { execFile } from 'node:child_process'
const loopback = '127.0.0.1'
export function previewEnvironment(root, port = 4188) {
  const data = join(root, 'data'),
    credentials = join(root, 'local-admin.txt')
  const env = { HOST: loopback, PORT: String(port), DATA: data, TEST_PAY: '1' }
  if (existsSync(data) && !lstatSync(data).isDirectory()) throw Error('请确认本机测试数据目录')
  if (!existsSync(join(data, 'island.db'))) {
    if (!existsSync(credentials)) {
      const password = randomBytes(18).toString('hex')
      writeFileSync(credentials, '账号 admin\n密码 ' + password + '\n', { mode: 0o600, flag: 'wx' })
    }
    const file = lstatSync(credentials)
    if (!file.isFile() || file.mode & 0o077 || file.size > 1024)
      throw Error('请检查 local-admin.txt 的文件类型和访问权限。应仅本人可读写。')
    const match = /^账号 admin\r?\n密码 (\S{10,128})\r?\n?$/u.exec(readFileSync(credentials, 'utf8'))
    if (!match) throw Error('初始管理员文件格式不完整，未启动服务。')
    env.ADMIN_PASSWORD = match[1]
  }
  return env
}
export async function startPreview(port = 4188) {
  const root = fileURLToPath(new URL('.', import.meta.url))
  process.umask(0o077)
  // Never treat an arbitrary HTTP /health response as proof of our own instance.
  const guard = createServer((socket) => socket.destroy())
  guard.listen(port, loopback)
  await once(guard, 'listening')
  try {
    for (const key of ['ADMIN_PASSWORD', 'MODEL_ENDPOINTS', 'ALIPAY_SANDBOX_CONFIG'])
      delete process.env[key]
    Object.assign(process.env, previewEnvironment(root, port))
  } finally {
    await new Promise((resolve) => guard.close(resolve))
  }
  const { listener } = await import('./server.mjs')
  if (!listener.listening) await once(listener, 'listening')
  delete process.env.ADMIN_PASSWORD
  return listener
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const server = await startPreview()
    const url = 'http://' + loopback + ':' + server.address().port + '/'
    console.log('仅本机测试。' + url + ' 初次生成的管理员信息见 local-admin.txt。关闭终端会停止服务。')
    if (process.platform === 'darwin')
      execFile('/usr/bin/open', [url], (error) => {
        if (error) console.error('请手动在浏览器打开 ' + url)
      })
  } catch (error) {
    console.error(
      error.code === 'EADDRINUSE'
        ? '4188 端口正在使用。请关闭原服务再启动此版本。未打开已有网页。'
        : '本机服务启动失败。' + (error.code || error.message),
    )
    process.exitCode = 1
  }
}
