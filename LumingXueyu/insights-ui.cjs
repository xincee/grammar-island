const {chromium}=require('./offline-tests/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const kit=require('./assets/insights.js')
function fixture(span){
 const series=Array.from({length:span},(_,i)=>{
   const count=[16,29,19,27,42,24,45,22,40,46,34,56,46,49,30,25,54,30,61,45,31,48,30,50,47,68,36,42,63,66][i%30]
   const date=new Date(Date.parse('2026-12-25')-(span-1-i)*86400000).toISOString().slice(0,10)
   const paid=(2+i%7)*1900,refunded=(i===2?6:i%3)*1900
   return {day:date,newStudents:count,firstAnswers:count*6,firstRight:count*5,corrections:i,
     realGames:count%11,practiceGames:15,cancelledGames:2,drafts:i%2,published:i%5,returned:1,received:i%3,closed:2,
     paid,refunded,net:paid-refunded,payments:paid/1900,refunds:refunded/1900,
     modelCalls:count,modelOk:count-3,modelFailed:3,modelUnclear:0}
 })
 const keys=Object.keys(series[0]).filter(k=>k!=='day')
 const current=Object.fromEntries(keys.map(k=>[k,series.reduce((sum,r)=>sum+r[k],0)]))
 const prior=Object.fromEntries(keys.map(k=>[k,Math.round(current[k]*.84)]))
 return {span,start:series[0].day,end:series.at(-1).day,channel:'local',current,prior,series,
   now:{...series[1],day:'2026-12-26'},backlog:{pendingLessons:4,oldLessons:1,openReports:3,oldReports:1,
   pendingRefunds:2,attentionRefunds:1,processingRefunds:0,expiringSchools:1}}
}
const bad=fixture(7)
bad.series[1].firstAnswers='=A1'
assert.throws(()=>kit.csv(bad))
assert.match(kit.csv(fixture(7)),/本地模拟净额分/)
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
   const p=await browser.newPage({offline:true,viewport:{width:1260,height:958}})
   p.setDefaultTimeout(4000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('external traffic')})
   await p.goto(pathToFileURL(path.resolve('assets/index.html')).href)
   await p.evaluate(async(data)=>{
     account={id:9,role:'admin',service:serviceOrigin()}
     ls.ticket=sessionKey='test'
     call=async(op,v)=>op==='trends'?data[v.days]:null
     await trendsView(30)
   },{7:fixture(7),30:fixture(30),90:fixture(90)})
   async function shot(name){
     if(!process.env.REPORT_SCREENSHOTS)return
     fs.mkdirSync('releases/qa',{recursive:true})
     await p.screenshot({path:'releases/qa/'+name+'.png',animations:'disabled'})
   }
   await shot('trend-example')
   for(const width of [320,390,760,810,1100]){
     await p.setViewportSize({width,height:830})
     for(const key of Object.keys(kit.labels)){
       await p.selectOption('#trend-field',key)
       assert.equal(await p.locator('[data-trend][aria-pressed=true]').getAttribute('data-trend'),key)
       const measure=await p.evaluate(()=>[dlg.scrollWidth-dlg.clientWidth,$('.trends').scrollWidth-$('.trends').clientWidth])
       assert(measure.every(n=>n<=1),[width,key,measure].join(':'))
     }
   }
   await p.setViewportSize({width:390,height:844})
   await p.selectOption('#trend-field','net')
   await p.click('[data-days="7"]')
   await p.waitForSelector('[data-days="7"][aria-pressed=true]')
   assert.equal(await p.locator('rect[fill="#be5b33"]').count(),1)
   await p.locator('.trend-graph svg').click({position:{x:104,y:12}})
   assert.match(await p.innerText('#trend-point'),/−¥38.00/)
   await p.press('#trend-day','Home')
   assert.match(await p.innerText('#trend-point'),/2026-12-19/)
   await p.press('#trend-day','ArrowRight')
   assert.match(await p.innerText('#trend-point'),/2026-12-20/)
   await p.press('#trend-day','ArrowRight')
   await shot('trend-mobile-example')
   const result=await p.evaluate(()=>{
     let raw
     window.IslandPortfolio={saveReport:s=>raw=s}
     $('#trend-export').click()
     reportEvent('saved')
     return [raw,$('#report-status').textContent]
   })
   assert.equal(result[0],kit.csv(fixture(7)))
   assert.match(result[1],/已保存/)
   const late=await p.evaluate(async(data)=>{
     let send
     call=()=>new Promise(resolve=>{send=resolve})
     const old=trendsView(90)
     closeBox()
     send(data)
     await old
     return dlg.open
   },fixture(90))
   assert.equal(late,false)
   assert.deepEqual(errors,[])
   console.log('PASS all metrics, chart signs, 5 widths, CSV numeric guard, local Android handoff and stale window')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
