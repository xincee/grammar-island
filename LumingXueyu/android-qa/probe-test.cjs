const {chromium}=require('../offline-tests/node_modules/playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
;(async()=>{
 const apk=process.argv[2]
 const root=apk?fs.mkdtempSync(path.join(require('os').tmpdir(),'luming-probe-')):path.resolve(__dirname,'..')
 const browser=await chromium.launch(require('../chrome-audio.cjs'))
 try{
   if(apk)execFileSync('unzip',['-q',path.resolve(apk),'assets/*','-d',root])
   const page=await browser.newPage({offline:true,viewport:{width:360,height:800}})
   const errors=[]
   page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('external request')})
   page.on('pageerror',e=>errors.push(e.message))
   const file=path.join(root,'assets/probe.js')
   const script=fs.readFileSync(fs.existsSync(file)?file:path.join(__dirname,'probe.js'),'utf8')
   await page.goto(pathToFileURL(path.join(root,'assets/index.html')).href)
   await page.waitForFunction(()=>typeof u!=='undefined'&&u)
   const through=async()=>{
     await page.evaluate(script)
     await page.waitForFunction(()=>window.__islandCheck && window.__islandCheck!=='running',null,{timeout:17000})
     return page.evaluate(()=>window.__islandCheck)
   }
   for(let i=0;i<2;i++){
     assert.equal(await through(),'reload')
     await page.reload()
     assert.match(await through(),/^passed 360/)
     await page.reload()
   }
   assert.deepEqual(errors,[])
   console.log('PASS two offline QA script runs against '+(apk?path.basename(apk):'source')+' in Chromium, multimedia and reload, self-rating, teach-back, missed questions, slow film chapter and resume, placement audio and lesson checkpoints, daily plan, prefix repair, role explanations and slow playback')
 }finally{
   await browser.close()
   if(apk)fs.rmSync(root,{recursive:true,force:true})
 }
})().catch(e=>{console.error(e);process.exitCode=1})
