import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {chromium} from '../../offline-tests/node_modules/playwright/index.mjs'
import {startSchool,roles,snapshot} from './classroom.mjs'
const read=(p)=>readFileSync(new URL(p,import.meta.url),'utf8')
function html(){
  const logos=runInNewContext(read('../../assets/harbor-art.js')+'\n'+read('../../assets/harbor.js').split('function skiffCast')[0]+'\n;({logo:compassLogo(),island:HarborArt.banner(0),skiff:HarborArt.skiff()})')
  const art=runInNewContext(read('../../assets/actors.js')+'\n;characterArt')
  const parts={...logos,seal:art[4],danni:art[1],mengying:art[0],zhangyi:art[2],chengbin:art[3],
    css:read('guide.css'),js:read('guide.js'),version:JSON.parse(read('../../package.json')).version.replace('-preview','')}
  return read('guide.html').replace(/@@(\w+)@@/g,(_,k)=>{
    if(typeof parts[k]!=='string')throw Error('演示页面字段缺失')
    return parts[k]
  })
}
const label={yu:'小雨',yu2:'子木',adult:'小岚',peer:'阿乔',home:'家长',teacher:'林老师',deputy:'陈老师',school:'学校',author:'教研',reviewer:'运营',finance:'财务',admin:'管理'}
export async function startDemo({headless=false,observe=()=>{},onRequest=()=>{},signal}={}){
  process.umask(0o077)
  let browser,school,landing,finishing=false,resolveDone
  const done=new Promise(resolve=>resolveDone=resolve)
  const opened=new Map(), jobs=new Map()
  const cancel=()=>{void close()}
  async function close(){
    if(finishing)return done
    finishing=true
    signal?.removeEventListener('abort',cancel)
    // Release the temporary classroom even if Chrome takes time to quit.
    try{await Promise.allSettled([school?.close(),browser?.close()])}finally{resolveDone()}
  }
  try{
    if(signal?.aborted) throw Error('已取消')
    signal?.addEventListener('abort',cancel,{once:true})
    school=await startSchool({signal,onExit:cancel})
    const {origin}=school,entry=origin+'/local-walkthrough'
    if(finishing||signal?.aborted)throw Error('已取消')
    const startBrowser=()=>chromium.launch({channel:'chrome',headless,timeout:20000,args:headless?['--disable-audio-output']:[]})
    try{browser=await startBrowser()}catch(error){
      if(!headless||error.name!=='TimeoutError'||signal?.aborted||finishing)throw error
      browser=await startBrowser()
    }
    browser.on('disconnected',()=>void close())
    if(finishing||signal?.aborted)throw Error('已取消')
    async function isolated(key){
      const context=await browser.newContext({
        acceptDownloads:false,locale:'zh-CN',serviceWorkers:'block',timezoneId:'Asia/Shanghai',
        viewport:headless?{width:1190,height:820}:null,permissions:[]
      })
      await context.route('**/*',route=>{
        const target=new URL(route.request().url())
        onRequest(target.origin)
        return target.origin===origin?route.continue():route.abort()
      })
      const page=await context.newPage()
      page.setDefaultTimeout(10000)
      // In an interactive run, leave native confirmation prompts to the person
      // running the walkthrough. Do not auto-accept or auto-dismiss any action.
      if(!headless)page.on('dialog',()=>{})
      observe(key,page)
      return page
    }
    async function enter(key){
      if(!Object.hasOwn(roles,key)||finishing)throw Error('角色无效')
      const existing=opened.get(key)
      if(existing&&!existing.isClosed()){await existing.bringToFront();return existing}
      const page=await isolated(key)
      try{
        const route=roles[key][1]
        await page.goto(origin+'/',{waitUntil:'domcontentloaded'})
        await page.getByRole('button',{name:'已有账号，登录',exact:true}).click()
        const form=page.locator('dialog form').filter({has:page.locator('input[name=login]')})
        const {login,password}=school.credentials(key)
        await form.locator('input[name=login]').fill(login)
        await form.locator('input[name=password]').fill(password)
        const signed=page.waitForResponse(r=>r.url()===origin+'/api'&&r.request().method()==='POST'&&r.request().postDataJSON().op==='login')
        await form.getByRole('button',{name:'登录',exact:true}).click()
        const response=await signed
        if(!response.ok()) throw Error(response.status()===429?'LOGIN_QUOTA':'ROLE_CHANGED')
        await page.waitForFunction(([name,role])=>typeof account!=='undefined'&&account?.login===name&&account.role===role&&typeof authenticating!=='undefined'&&!authenticating,[login,route])
        await page.evaluate(value=>{document.title=value+' · 家校演示 · 鹿鸣学语'},label[key])
        if(route!=='student'){
          await page.locator('button.role-hub').click()
          const current=page.locator('dialog[open]')
          await current.waitFor()
          if(['school','teacher'].includes(route)){
            const group=current.getByRole('button',{name:'灯塔一班',exact:true})
            if(await group.count())await group.click()
          }
          if(['editor','ops','finance'].includes(route)){
            const button=route==='finance'?'退款审核':'课程与审核'
            await current.getByRole('button',{name:button,exact:true}).first().click()
          }
        }
        opened.set(key,page)
        page.once('close',()=>{
          if(opened.get(key)===page)opened.delete(key)
          if(!finishing)void page.context().close().catch(()=>{})
        })
        await page.bringToFront()
        return page
      }catch(e){await page.context().close().catch(()=>{});throw e}
    }
    function open(key){
      if(!jobs.has(key)) jobs.set(key,enter(key).finally(()=>jobs.delete(key)))
      return jobs.get(key)
    }
    landing=await isolated('guide')
    const sourceOK=source=>source.page===landing&&source.frame===landing.mainFrame()&&source.frame.url()===entry&&!finishing
    const body=html()
    await landing.route(entry,route=>route.fulfill({status:200,contentType:'text/html; charset=utf-8',
      headers:{'Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'},body}))
    await landing.exposeBinding('readClassroom',async source=>{
      if(!sourceOK(source))return null
      try{return {view:await snapshot(school),windows:[...opened.keys()]}}catch{return null}
    })
    await landing.exposeBinding('openRole',async (source,key)=>{
      if(!sourceOK(source)||typeof key!=='string'||!Object.hasOwn(roles,key))return 'invalid'
      try{await open(key);return 'ok'}catch(e){
        if(headless)console.error('角色启动未完成',key,e.name,e.message.split('\n')[0].slice(0,80))
        return e.message==='LOGIN_QUOTA'?'quota':'unavailable'
      }
    })
    await landing.exposeBinding('endClassroom',source=>{
      if(!sourceOK(source))return false
      setImmediate(()=>void close())
      return true
    })
    landing.once('close',()=>void close())
    if(signal?.aborted)throw Error('已取消')
    await landing.goto(entry)
    await landing.waitForSelector('[data-ready="yes"]')
    return {landing,opened,school,close,done,open}
  }catch(e){
    if(finishing){await browser?.close().catch(()=>{});await school?.close().catch(()=>{})}
    await close()
    throw e
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const stop=new AbortController()
  for(const s of ['SIGINT','SIGHUP','SIGTERM'])process.on(s,()=>stop.abort())
  try{
    console.log('正在启动独立的本机服务与临时 Chrome 窗口。请只用虚构资料。')
    const demo=await startDemo({signal:stop.signal})
    console.log('已启动。请保留此终端，关闭「家校演示」主窗口或按 Control + C 即可结束。')
    await demo.done
    console.log('本轮演示已结束。')
  }catch{
    if(!stop.signal.aborted){console.error('启动失败。请确认已安装 Node.js 24 或更新版本、Google Chrome，且本机演示文件夹完整。');process.exitCode=1}
  }
}
