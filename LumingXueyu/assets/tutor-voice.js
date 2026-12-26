// A recognition belongs to one account, one input and one grant. Never persist it.
let tutorCapture=null, tutorTurn=0, tutorOpening=0
function tutorOwner() {
  const id=storageKey(), session=sessionKey, lang=nowLang()
  return ()=>storageKey()===id && sessionKey===session && sessionCurrent() && nowLang()===lang
}
function stopCapture(message='',abort=true) {
  const c=tutorCapture
  if(!c)return
  tutorCapture=null
  clearTimeout(c.timer)
  c.unwatch?.()
  c.input.removeEventListener('input',c.edited)
  if(abort){
    try{
      c.recognizer?.abort()
      if(c.native)window.IslandDictation?.cancel(c.key)
    }catch{}
  }
  if(c.button.isConnected){
    c.button.disabled=false
    c.button.textContent='本机语音输入'
    c.status.textContent=message
    c.send.disabled=false
  }
}
function leaveTutor(){
  tutorOpening++
  tutorTurn++
  stopCapture()
}
function localRecognizer() {
  const R=window.SpeechRecognition || window.webkitSpeechRecognition
  // Do not silently start a browser recognition service that might upload audio.
  return R && 'processLocally' in R.prototype ? R : null
}
function tutorDictation(){
  return '<div class="tutor-dictation"><button type="button" class="soft" id="voice-start" onclick="voice()">本机语音输入</button>'+
    '<small id="voice-status" role="status">仅用设备离线识别。识别后请核对文字，再自行发送。也可以直接打字。</small></div>'
}
async function checkSpeechGrant(stamp,c) {
  if(!account)throw Error('请先登录')
  if(!account.minor)return null
  const sent=performance.now(),x=await call('aiPermissions',{watch:true})
  if(x.tutor?.quiet||x.mic?.quiet)throw Error((x.tutor?.quiet?x.tutor:x.mic).message)
  const grant=x.grant||x.consentVersion
  if(!x.tasks?.includes('speech') || !x.consentVersion || (stamp!=null && grant!==stamp))
    throw Error('家长授权已变化，请重新打开语音陪练。')
  if(c&&c===tutorCapture)c.unwatch=QuietHours.watch('speech',x,sent,()=>tutorCapture===c,message=>stopCapture(message))
  return grant
}
async function voice(){
  const input=$('#prompt'),button=$('#voice-start'),status=$('#voice-status')
  if(!input || !button || !status || !account || document.hidden)return
  if(tutorCapture)return stopCapture('已取消，原来的文字还在。')
  if(input.form.dataset.busy)return
  const c=tutorCapture={input,button,status,key:keygen(),owner:tutorOwner(),start:input.value,
    send:input.form.querySelector('button.primary'),edited:()=>stopCapture('已保留你的手动输入。')}
  stopTutorSpeech()
  button.textContent='取消输入'
  c.send.disabled=true
  input.addEventListener('input',c.edited)
  status.textContent='准备中…'
  c.timer=setTimeout(()=>{if(tutorCapture===c)stopCapture('本次语音输入已超时，请重试或打字。')},30000)
  try{
    c.grant=await checkSpeechGrant(undefined,c)
    if(c!==tutorCapture)return
    if(!c.owner() || !input.isConnected || document.hidden)return stopCapture()
    const lang=nowLang()==='es'?'es-ES':'en-US'
    status.textContent='请说一句'+(lang==='es-ES'?'西班牙语':'英语')+'。'
    if(window.IslandDictation){
      c.native=true
      return IslandDictation.begin(c.key,lang)
    }
    const R=localRecognizer()
    if(!R)return stopCapture('此设备没有可用的离线语音识别，请打字或到会话馆听读。')
    const rec=c.recognizer=new R()
    rec.processLocally=true
    if(!rec.processLocally)throw Error('请改用文字输入。')
    rec.lang=lang
    rec.continuous=false
    rec.interimResults=false
    rec.maxAlternatives=1
    rec.onresult=e=>transcript(c.key,'result',e.results?.[0]?.[0]?.transcript)
    rec.onerror=e=>transcript(c.key,e.error==='not-allowed'?'denied':e.error==='language-not-supported'?'unavailable':'empty')
    rec.onend=()=>{if(!c.returning)transcript(c.key,'empty')}
    rec.start()
  }catch(e){if(c===tutorCapture)stopCapture(e.message || '无法开始识别，请改用文字输入。')}
}
async function transcript(token,state,text){
  const c=tutorCapture
  if(!c || c.key!==token || c.returning)return
  c.returning=true
  if(!c.owner() || !c.input.isConnected || document.hidden)return stopCapture()
  const error={
    unavailable:'此设备未安装对应的离线识别服务，请直接打字。',
    denied:'未获得麦克风权限，仍可打字。',
    allowed:'麦克风已获许可，再点一次开始输入。',
    interrupted:'语音输入已中断，请重试。',
    empty:'没听清，再试一次或打字。'
  }
  if(state!=='result' || typeof text!=='string' || !text.trim())return stopCapture(error[state]||error.empty,false)
  c.status.textContent='正在核对权限…'
  try{
    await checkSpeechGrant(c.grant)
    if(tutorCapture!==c)return
    const {input}=c
    if(!c.owner() || !input.isConnected || document.hidden || input.value!==c.start)return stopCapture()
    const value=[input.value.trim(),text.trim()].filter(Boolean).join(' ')
    if(value.length>input.maxLength)return stopCapture('超出输入长度，原内容已保留。',false)
    input.value=value
    stopCapture('已填入文字，尚未发送。检查或修改后再发给老师。',false)
  }catch(e){if(c===tutorCapture)stopCapture(e.message || '无法核对权限，本次识别已丢弃。',false)}
}
// Allow a bounded foreign-language utterance only. Keep malformed or mixed replies readable.
function tutorReply(raw,lang){
  const text=String(raw||'').trim()
  const match=/^SAY:[ \t]*([^\r\n]+)(?:\r?\n+NOTE:[ \t]*([\s\S]+))?$/i.exec(text)
  const phrase=(match?.[1]||text).trim()
  const grammar=lang==='es'?/^[a-záéíóúüñ0-9 ¡!¿?.,'’"“”():…–—-]+$/iu:/^[a-z0-9 !?.,'’"“”():…–—-]+$/i
  const safe=phrase.length<=360 && /[a-z]/i.test(phrase) && grammar.test(phrase) &&
    !/^(?:NOTE|SAY|feedback|english|spanish)\s*:/i.test(phrase) && !hasTutorContact(phrase)
  return safe?{phrase,note:(match?.[2]||'').trim()}:{phrase:'',note:text}
}
function playTutorPhrase(phrase,lang,rate){
  if(document.hidden || !phrase || tutorCapture)return
  stopTutorSpeech()
  if(window.IslandVoice?.speakPractice)return IslandVoice.speakPractice(phrase,lang,rate<1)
  if(window.IslandVoice)return lang==='es'?IslandVoice.saySpanish(phrase):IslandVoice.speak(phrase)
  const local=window.speechSynthesis?.getVoices().find(v=>v.localService && v.lang.toLowerCase().split(/[-_]/)[0]===lang)
  if(!local)return notice('没有对应的本机语音，请查看文字反馈。')
  const line=new SpeechSynthesisUtterance(phrase)
  line.voice=local
  line.lang=local.lang
  line.rate=rate
  speechSynthesis.speak(line)
}
async function askTutor(p){
  const el=$('#response'), controls=$('#tutor-audio'), lang=nowLang(), owner=tutorOwner()
  if(!el || tutorCapture)return
  const field=$('#prompt'), essay=p.task==='essay' && !!field && p.topic===undefined
  const overseas=field?.form?.querySelector('input[name=allowGlobal]')
  // The overseas opt-in is for one request, even on failure.
  if(overseas)overseas.checked=false
  const turn=++tutorTurn, current=()=>turn===tutorTurn && owner() && el.isConnected
  stopTutorSpeech()
  const generation=speechGeneration
  if(controls)controls.replaceChildren()
  el.textContent='正在请教老师…'
  try{
    const x=await call('ai',{...p,lang,key:keygen(),allowGlobal:!!p.allowGlobal,...(essay?{reviewFormat:1}:{})})
    if(!current())return
    if(essay)return essayFeedback(el,x.text,p.text,field,current)
    if(p.task!=='speech'){el.textContent=x.text;return}
    const {phrase,note}=tutorReply(x.text,lang)
    el.textContent=[phrase,note].filter(Boolean).join('\n\n')
    if(!phrase)return
    if(controls){
      for(const [label,rate] of [['再听',1],['慢听',.76],['停止',0]]){
        const b=document.createElement('button')
        b.className='soft'
        b.type='button'
        b.textContent=label
        b.onclick=()=>{if(current())rate?playTutorPhrase(phrase,lang,rate):stopTutorSpeech()}
        controls.append(b)
      }
    }
    if(!document.hidden && generation===speechGeneration && !u.mute)
      playTutorPhrase(phrase,lang,1)
  }catch(e){if(current())el.textContent=e.message}
}
