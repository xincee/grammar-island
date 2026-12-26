const {chromium}=require('./offline-tests/node_modules/playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({offline:true,viewport:{width:320,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
  page.setDefaultTimeout(4000)
  await page.goto(pathToFileURL(path.resolve('assets/index.html')).href)
  await page.evaluate(async()=>{
    u.age=2; u.lang='en'; u.mute=false
    account={id:1,service:serviceOrigin(),login:'test',minor:true}
    ls.ticket=sessionKey='synthetic'
    window.test={spoken:[],starts:[],stops:[],sent:[],version:'v1',tasks:['speech','essay'],reply:'SAY: I love tea. How about you?\nNOTE: 很好，试试反问一句。'}
    window.IslandVoice={hush:()=>{},speakPractice:(...args)=>test.spoken.push(args)}
    window.IslandDictation={begin:(...args)=>test.starts.push(args),cancel:key=>test.stops.push(key)}
    call=async(op,p)=>{
      if(op==='aiPermissions')return {tasks:test.tasks,consentVersion:test.version}
      if(op!=='ai')throw Error('unexpected request '+op)
      test.sent.push(p)
      return {text:test.reply}
    }
    await tutorForm('speech')
  })
  const q=expression=>page.evaluate(expression)
  await page.fill('#prompt','I like')
  await page.click('#voice-start')
  const key=await q(()=>test.starts[0][0])
  assert.match(key,/^\d+(-\d+){3}$/)
  assert.equal(await q(()=>test.starts[0][1]),'en-US')
  assert(await page.isDisabled('#prompt + * ~ button.primary'))
  await q(()=>transcript('wrong','result','junk'))
  assert.equal(await page.inputValue('#prompt'),'I like')
  await q(()=>transcript(test.starts[0][0],'result','tea.'))
  assert.equal(await page.inputValue('#prompt'),'I like tea.')
  assert.equal(await q(()=>test.sent.length),0)
  assert(await q(()=>!JSON.stringify(localStorage).includes('I like tea.')))
  await page.click('dialog form button.primary')
  assert.deepEqual(await q(()=>test.spoken),[['I love tea. How about you?','en',false]])
  assert.equal(await q(()=>test.sent[0].text),'I like tea.')
  assert.equal(await page.textContent('#response'),'I love tea. How about you?\n\n很好，试试反问一句。')
  await page.getByRole('button',{name:'慢听',exact:true}).click()
  assert.deepEqual(await q(()=>test.spoken.at(-1)),['I love tea. How about you?','en',true])
  assert(await q(()=>dlg.scrollWidth<=dlg.clientWidth+1))
  console.log('PASS explicit review before sending, isolated EN feedback, slow repeat and 320px layout')
  const checks=await q(async()=>{
    const copies={}
    const begin=async()=>{await voice();return test.starts.at(-1)[0]}
    const finish=async(k,name)=>{await transcript(k,'result','unexpected');copies[name]=$('#prompt').value}
    $('#prompt').value='draft'
    let key=await begin()
    test.version='v2'
    await finish(key,'revoked')
    copies.notice=$('#voice-status').textContent
    key=await begin()
    $('#prompt').value='manual';$('#prompt').dispatchEvent(new Event('input'))
    await finish(key,'manual')
    key=await begin()
    pauseIslandMedia()
    await finish(key,'hidden')
    key=await begin()
    account.id=2
    await finish(key,'different')
    account.id=1
    key=await begin()
    await tutorForm('essay')
    $('#prompt').value='essay'
    await finish(key,'essay')
    copies.stops=test.stops.length
    await tutorForm('speech')
    key=await begin()
    await voice()
    await finish(key,'cancelled')
    const other=await begin()
    await finish(key,'stale')
    await transcript(other,'result','new')
    copies.latest=$('#prompt').value
    test.tasks=[]
    await voice()
    copies.blocked=!tutorCapture
    test.tasks=['speech','essay']
    copies.sent=test.sent.length
    return copies
  })
  assert.match(checks.notice,/授权/)
  assert(checks.stops>=3)
  delete checks.stops
  delete checks.notice
  assert.deepEqual(checks,{revoked:'draft',manual:'manual',hidden:'manual',different:'manual',essay:'essay',cancelled:'',stale:'',latest:'new',blocked:true,sent:1})
  console.log('PASS consent regrant, manual edit, background, new owner, different task, cancellation and old token')
  const languages=await q(async()=>{
    u.lang='es'
    await tutorForm('speech')
    await voice()
    await transcript(test.starts.at(-1)[0],'denied','')
    test.spoken=[]
    const spoken=[]
    for(const text of ['SAY: ¡Hola! ¿Cómo estás?\nNOTE: 你好吗？','谢谢。Hello.','SAY: 今天 Hi\nNOTE: 中文','<img src=x onerror=alert(1)>','NOTE: Un momento.','Good morning.']){
      test.reply=text
      await askTutor({task:'speech',text:'Hola.'})
      spoken.push(test.spoken.length)
    }
    return [test.starts.at(-1)[1],test.spoken[0],spoken,$('#response img')===null]
  })
  assert.deepEqual(languages,['es-ES',['¡Hola! ¿Cómo estás?','es',false],[1,1,1,1,1,2],true])
  console.log('PASS Spanish locale and accents, mixed text and malformed markup remain silent')
  const race=await q(async()=>{
    const original=call
    test.spoken=[]
    let first,other
    call=()=>new Promise(resolve=>{first=resolve})
    const old=askTutor({task:'speech',text:'uno'})
    call=()=>new Promise(resolve=>{other=resolve})
    const latest=askTutor({task:'speech',text:'dos'})
    other({text:'SAY: Buenas tardes.'});await latest
    first({text:'stale'});await old
    const reply=$('#response').textContent
    const orphan=askTutor({task:'speech',text:'tres'})
    call=original
    closeBox()
    await tutorForm('essay')
    other({text:'stale'});await orphan
    const preserved=$('#response').textContent
    call=()=>new Promise(resolve=>{first=resolve})
    const pending=tutorForm('speech')
    closeBox()
    first({tasks:['speech']})
    await pending
    call=original
    return [test.spoken,reply,preserved,dlg.open]
  })
  assert.deepEqual(race,[[['Buenas tardes.','es',false]],'Buenas tardes.','',false])
  console.log('PASS reversed replies, late response and late consent cannot reopen a closed session')
  await q(async()=>{
    u.lang='en'
    account.minor=false
    test.sent=[]
    test.reply=JSON.stringify({praise:'写得简洁。<img src=x>',edits:[
      {before:'I has',after:'I have',reason:'I 用 have。'},
      {before:'like',after:'likes',reason:'主语为 she。'},
      {before:'fruit',after:'vegetables',reason:'有歧义'}
    ],sample:'<button>not markup</button>'})
    await tutorForm('essay')
  })
  await page.fill('#prompt','I has fruit. She like fruit.')
  await page.check('input[name=allowGlobal]')
  await page.click('form button.primary')
  assert.equal(await page.locator('.essay-item').count(),2)
  assert.equal(await page.locator('#response img,#response details button').count(),0)
  assert.equal(await page.isChecked('input[name=allowGlobal]'),false)
  assert.deepEqual(await q(()=>[test.sent[0].reviewFormat,test.sent[0].allowGlobal]),[1,true])
  await page.locator('.essay-item button').first().click()
  await page.locator('.essay-item button').last().click()
  assert.equal(await page.inputValue('#prompt'),'I have fruit. She likes fruit.')
  await page.locator('.essay-item button').first().click()
  assert.equal(await page.inputValue('#prompt'),'I has fruit. She likes fruit.')
  assert.equal(await q(()=>test.sent.length),1)
  assert(await q(()=>dlg.scrollWidth<=dlg.clientWidth+1))
  await page.fill('#prompt','A new version.')
  assert.equal(await page.locator('.essay-item').count(),0)
  const late=await q(async()=>{
    const original=call
    let finish
    call=()=>new Promise(r=>{finish=r})
    const pending=askTutor({task:'essay',text:$('#prompt').value})
    $('#prompt').value='Still typing.'
    finish({text:test.reply});await pending
    call=original
    return [$('#prompt').value,$('#response').textContent,$('.essay-item')===null,!JSON.stringify(localStorage).includes('Still typing.')]
  })
  assert.equal(late[0],'Still typing.')
  assert.match(late[1],/草稿已改变/)
  assert(late[2] && late[3])
  console.log('PASS optional single-send consent, neutralized markup, anchored essay edits, undo, typing during feedback and no resend')
  const local=await q(async()=>{
    delete window.IslandDictation
    let started=0,aborted=0
    window.SpeechRecognition=class {start(){started++}}
    await tutorForm('speech')
    await voice()
    const unavailable=!tutorCapture
    window.SpeechRecognition=class {
      set processLocally(v){this.local=v}
      get processLocally(){return this.local}
      start(){started++;if(this.local!==true)throw Error('must be local')}
      abort(){aborted++}
    }
    await voice()
    const r=tutorCapture.recognizer
    closeBox()
    r.onresult({results:[[{transcript:'ignored'}]]})
    r.onend()
    return [unavailable,started,aborted,!!tutorCapture]
  })
  assert.deepEqual(local,[true,1,1,false])
  assert.deepEqual(errors,[])
  console.log('PASS browser rejects network-only voice API and aborts local capture, no external traffic')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
