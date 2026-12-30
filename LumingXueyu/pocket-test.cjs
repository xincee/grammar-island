const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const {pathToFileURL}=require('node:url')
const {createHash}=require('node:crypto')
const {layout,buffered}=require('./practice-check.cjs')
const B=require('./assets/pocket-book.js')
const file=name=>join(__dirname,'assets',name)
function catalog(){
  const tasks=B.tasks()
  const clips=JSON.parse(readFileSync(file('pocket-clips.js'),'utf8').replace(/^const PocketClips=/,''))
  assert.deepEqual(Object.keys(tasks),Object.keys(clips))
  assert.equal(Object.keys(clips).length,360)
  assert.equal(B.cards.length,60)
  assert.equal(B.byId.size,60)
  assert.equal(B.topics.length,10)
  for(const topic of B.topics)assert.equal(B.find('',topic.id).length,6)
  for(const c of B.cards){
    assert.equal(c.rows.length,3)
    assert.equal(B.find(c.title)[0].card.id,c.id)
    for(const lang of ['en','es'])for(const [i,t] of B.lines(c,lang).entries()){
      assert.equal(t.lang,lang)
      assert.match(t.zh,/[\u3400-\u9fff]/)
      assert.match(t.text,/[A-Za-z]/)
      assert.doesNotMatch(t.text,/[\u3400-\u9fff|]/)
      assert.equal(clips[t.src].text,t.text)
      assert.equal(tasks[t.src][0],t.text)
      assert.match(clips[t.src].levels,/^[0-9a-f]{11,300}$/)
      assert.equal(createHash('sha256').update(readFileSync(file(t.src))).digest('hex'),clips[t.src].digest)
      assert.ok(B.find(t.text).some(x=>x.card.id===c.id),t.text)
      assert.equal(c.rows[i].zh,t.zh)
    }
  }
  const samples={
    '麻烦您说慢一点':'talk1','请再说一次':'talk2','中文服务':'talk6','请问厕所在哪里':'way1',
    'bano':'way1','地图':'way2','两张车票':'ride1','转机':'ride6','打车去机场':'way6',
    '能不能不要辣':'food1','我想知道有没有不辣的':'food1','不要肉':'food2','能打包吗':'food4',
    '买单':'food5','ＢＩＬＬ':'food5','por separado':'food5','寄行李':'stay2','有wifi吗':'stay3',
    '空调坏了':'stay4','退房':'stay5','发票':'stay6','小票':'shop4','请问这里可以刷卡吗':'shop4',
    '只是问问':'shop6','pencil':'class2','开会':'work1','会议改期':'work1',
    '采购报价':'trade1','运费':'trade2','最小订购量':'trade3','发货时间':'trade4',
    '样品':'trade5','追踪号':'trade6','I lost my phone':'help2','充电器':'help4'
  }
  for(const [term,id] of Object.entries(samples))assert.equal(B.find(term)[0]?.card.id,id,term)
  assert.equal(B.find('por separado')[0].hit,2)
  assert.equal(B.find('一起付')[0].hit,1)
  for(const term of ['要冰','要辣','要肉','有辣椒','bajar','不存在的句子','!!!','x'.repeat(5000)])
    assert.deepEqual(B.find(term),[],term)
  const stars=['food3','shop1','talk5']
  assert.deepEqual(B.find('','',stars).map(x=>x.card.id),stars)
  assert.deepEqual(B.read(JSON.stringify({v:1,stars:[...stars,'food3','bad'],query:'secret'})),{v:1,stars})
  assert.deepEqual(B.read('{'),{v:1,stars:[]})
  console.log('PASS 60 pocket cards, both languages, 360 media digests, complete phrase lookup, accents and everyday search terms')
}
async function browserChecks(){
  const {chromium}=require(require.resolve('playwright',{paths:[join(__dirname,'offline-tests'),__dirname]}))
  const browser=await chromium.launch(require('./chrome-audio.cjs'))
  try{
    const p=await browser.newPage({offline:true,viewport:{width:390,height:844},reducedMotion:'reduce',locale:'zh-CN'})
    const errors=[]
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    p.setDefaultTimeout(7800)
    const loc=q=>p.locator(q),click=q=>loc(q).first().click()
    const pk=k=>click('[data-pk="'+k+'"]')
    const back=()=>click('.leaf-top button')
    const query=text=>loc('.pk input').fill(text)
    const state=()=>p.evaluate(()=>PracticeSession.start('pocket').raw)
    const profile=()=>p.evaluate(()=>JSON.stringify(u))
    await p.goto(pathToFileURL(file('index.html')).href,{timeout:30000})
    await loc('.mode-choice').last().click()
    const initial=await profile()
    await click('#bar [onclick="go(7)"]')
    await click('[data-sr=pocket]')
    await layout(p,'pocket')
    await pk('more')
    assert.equal(await loc('.pk-list article').count(),12)
    await query('privateSearchNeverStored')
    assert.equal(await loc('.pk-list article').count(),0)
    assert.equal(await state(),null)
    await pk('reset')
    await query('买单')
    assert.equal(await loc('.pk-list article').count(),1)
    await pk('star')
    assert.deepEqual(JSON.parse(await state()),{v:1,stars:['food5']})
    await pk('slow')
    assert.deepEqual(await loc('.pk audio').evaluate(a=>[a.src.split('/').at(-1),a.playbackRate]),['pocket-en-food5-0.m4a',.75])
    await click('[data-code=es]')
    assert.equal(await loc('.pk audio').evaluate(a=>a.paused),true)
    await pk('large')
    assert.equal(await loc('.pk h1').innerText(),'La cuenta, por favor.')
    await layout(p,'large text')
    await pk('back')
    assert.equal(await loc('.pk input').inputValue(),'买单')
    await pk('detail')
    await layout(p,'two turns')
    assert.equal(await loc('[data-turn="2"] [lang]').count(),0)
    await pk('chain')
    await p.waitForFunction(()=>main.querySelector('audio').src.endsWith('pocket-es-food5-1.m4a'))
    await pk('answer')
    assert.equal(await loc('.pk audio').evaluate(a=>a.paused),true)
    assert.equal(await loc('[data-turn="2"] [lang]').innerText(),'Por separado, gracias.')
    await layout(p,'model')
    await click('[data-turn="2"] [data-pk=large]')
    assert.equal(await loc('h1').innerText(),'Por separado, gracias.')
    await back()
    await back()
    await query('juntos o por separado')
    assert.equal(await loc('.pk-item [data-pk=large]').count(),0)
    await query('Por separado')
    await pk('detail')
    assert.equal(await loc('[data-turn="2"] [lang]').count(),1)
    await back()
    await query('')
    await loc('.pk select').selectOption('trade')
    assert.equal(await loc('.pk-item').count(),6)
    await pk('star')
    await pk('saved')
    assert.equal(await loc('.pk-item').count(),2)
    await pk('star')
    assert.deepEqual(JSON.parse(await state()),{v:1,stars:['food5']})
    await pk('star')
    assert.equal(await loc('.pk-item').count(),0)
    await pk('reset')
    assert.equal(await profile(),initial)
    await p.evaluate(()=>ls.setItem(PracticeSession.start('pocket').key,'{}'))
    await pk('star')
    assert.equal(await loc('.pk').count(),0)
    assert.equal(await state(),'{}')
    const total=await p.evaluate(()=>{
      const tap=selector=>{
        const b=main.querySelector(selector)
        if (!b) throw Error(selector)
        b.click()
      }
      const act=k=>tap('[data-pk="'+k+'"]')
      const expect=(sel,str)=>{
        if(main.querySelector(sel)?.textContent!==str)throw Error(sel+' '+str)
      }
      let n=0
      for(const lang of ['en','es']){
        switchAge(2,undefined,lang)
        const initial=JSON.stringify(u)
        PocketRoom.open()
        for(const c of PocketBook.cards){
          const input=main.querySelector('.pk input')
          input.value=c.title
          input.dispatchEvent(new Event('input'))
          const rows=PocketBook.lines(c,lang)
          expect('.pk-item [lang]',rows[0].text)
          act('detail')
          act('answer')
          for(const [i,t] of rows.entries()){
            const turn='[data-turn="'+i+'"]'
            expect(turn+' [lang]',t.text)
            expect(turn+' .sr-zh',t.zh)
            if(i!==1){
              tap(turn+' [data-pk=large]')
              expect('.pk-large h1',t.text)
              act('back')
            }
            n++
          }
          tap('.leaf-top button')
        }
        if(initial!==JSON.stringify(u))throw Error('profile changed')
      }
      return n
    })
    assert.equal(total,360)
    const media=await buffered(p,'pocket')
    assert.deepEqual(errors,[])
    console.log('PASS 360 sentences, 240 display cards, '+media.seconds+' seconds buffered, slow and continuous play, private searches, bookmark isolation, eight viewport sizes')
  }finally{await browser.close()}
}
catalog()
if(process.argv.includes('--browser')) browserChecks().catch(e=>{console.error(e);process.exitCode=1})
