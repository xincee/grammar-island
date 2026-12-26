// The installed learner starts offline. A service probe carries no account,
// learner state, session or user-provided text. Never use a probe as identity proof.
const SchoolConnection=(()=>{
  const label='请填写完整的 HTTPS 地址，例如 https://study.example.com'
  const rootOnly='请只填写服务根地址，去掉路径、参数和账号信息。'
  const mismatch='这里没有兼容的鹿鸣学语服务。请核对地址，或请服务方更新到 1.0.37 及以上版本。'
  const changed='登录状态或服务已变化，请重新打开云端中心。'
  const offline='当前离线。可先在本机学习，联网后再试。'
  const unavailable='暂时连不上，请核对网络、地址和证书后重试。'
  const marker=origin=>'1|'+origin
  let checking=null
  function parse(value){
    const text=String(value||'').trim()
    if(!text||text.length>300||!/^https:\/\//i.test(text))throw Error(label)
    if(/[\s\\@?#%\u0000-\u001f\u007f]/u.test(text)||!/^https:\/\/[^/]+\/?$/i.test(text))throw Error(rootOnly)
    let url
    try{url=new URL(text)}catch{throw Error(label)}
    if(url.protocol!=='https:'||!url.hostname||url.username||url.password||url.pathname!=='/'||url.search||url.hash||url.port==='0')
      throw Error(label)
    const host=url.hostname
    if(!host.startsWith('[')){
      const typed=text.slice(8).split('/')[0].split(':')[0]
      if(host.length>253||host.split('.').some(part=>!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part)))throw Error(label)
      if(/^[\d.]+$/.test(host)&&typed!==host)throw Error(label)
    }
    if(/:\/?$/.test(text))throw Error(label)
    return url.origin
  }
  function current(){
    try{
      const saved=ls.server
      return saved&&parse(saved)===saved&&ls.checkedOrigin===marker(saved)?saved:''
    }catch{return ''}
  }
  function stop(){
    const job=checking
    checking=null
    if(job)job.abort()
  }
  function canUse(root){
    return file&&!account&&!authenticating&&!ls.ticket&&!sessionKey&&serviceOrigin()===root
  }
  function approved(f){
    if(!file)return true
    const ok=current()
    return !!ok&&canUse(ok)&&ok===f?.querySelector('[data-sign-in-root]')?.dataset.signInRoot
  }
  function badge(){
    if(!file)return ''
    return '<div class="sc-address" data-sign-in-root="'+esc(current())+'"><small>当前服务</small><b dir="ltr">'+esc(current())+'</b></div>'
  }
  function setAddress(origin){
    const previous=ls.getItem('checkedOrigin')
    try{
      ls.setItem('checkedOrigin',marker(origin))
      ls.setItem('server',origin)
    }catch{
      if(previous===null)ls.removeItem('checkedOrigin')
      else try{ls.setItem('checkedOrigin',previous)}catch{}
      throw Error('本机没能保存地址，请检查可用空间。')
    }
  }
  function inspect(){
    if(!file||account||authenticating||ls.ticket||sessionKey)return notice(changed)
    const original=serviceOrigin()
    let initial=''
    try{initial=parse(original)}catch{}
    box('连接学习服务','<div class="sc-desk" id="sc-desk">'+
      '<div class="sc-intro">'+artOf('俊毅')+'<div><b>你的学习进度跟着账号走</b><p>需要登录或加入班级时，先向学校或服务方确认地址。</p></div></div>'+
      (initial&&!current()?'<p class="sc-saved">上次的地址已填好，请先检查连接。</p>':'')+
      '<form id="sc-form" novalidate><label for="sc-url">服务地址</label>'+
      '<input id="sc-url" type="url" name="url" inputmode="url" spellcheck="false" dir="ltr" autofocus autocapitalize="none" autocomplete="off" maxlength="300" placeholder="https://study.example.com" value="'+esc(initial)+'" aria-describedby="sc-help sc-error">'+
      '<small id="sc-help">只检查服务版本，不发送账号、密码或学习记录。</small>'+
      '<p role="alert" id="sc-error" class="sc-error" hidden></p>'+
      '<button type="submit" class="primary">检查连接</button></form>'+
      '<div id="sc-verified" hidden><div class="sc-address"><small>连接成功，请核对完整地址</small><b dir="ltr"></b></div>'+
      '<p>请确认这是学校或服务方提供的地址。登录后会向这个地址发送账号信息并同步学习记录。</p>'+
      '<button id="sc-confirm" class="primary" type="button">使用此地址</button>'+
      '<button id="sc-edit" class="soft" type="button">重新填写</button></div>'+
      (current()?'<button id="sc-return" class="link" type="button">返回原地址登录</button>':'')+
      '<button id="sc-offline" class="link" type="button">先离线学习</button>'+
      '<button class="link" type="button" onclick="privacy()">隐私说明</button>'+
      (initial?'<button id="sc-forget" type="button" class="link">忘记本机服务地址</button>':'')+
      '</div>')
    const root=$('#sc-desk'),form=$('#sc-form'),input=$('#sc-url'),warning=$('#sc-error')
    const confirmed=$('#sc-verified'),submit=form.querySelector('[type=submit]')
    let verified=''
    function showError(message,focus=false){
      form.hidden=false
      confirmed.hidden=true
      verified=''
      warning.textContent=message
      warning.hidden=false
      if(focus){input.setAttribute('aria-invalid','true');input.focus()}
    }
    function reset(){
      stop()
      verified=''
      form.hidden=false
      confirmed.hidden=true
      warning.hidden=true
      input.removeAttribute('aria-invalid')
      form.removeAttribute('aria-busy')
      submit.disabled=false
      submit.textContent='检查连接'
    }
    input.oninput=reset
    $('#sc-edit').onclick=()=>{reset();input.focus()}
    $('#sc-return')?.addEventListener('click',()=>cloud())
    $('#sc-forget')?.addEventListener('click',()=>{
      reset()
      if(!canUse(original))return showError(changed)
      if(!confirm('仅从本机移除服务地址。游客档案、未同步记录和个人账号都会保留。下次登录需重新填写原地址。'))return
      if(!canUse(original))return showError(changed)
      ls.removeItem('checkedOrigin')
      ls.removeItem('server')
      inspect()
      notice('已忘记地址，学习记录保留在原处。')
    })
    $('#sc-offline').onclick=()=>u.age==null?choose():closeBox()
    $('#sc-confirm').onclick=()=>{
      if(!root.isConnected||!verified)return
      if(!canUse(original))return showError(changed)
      try{
        if(parse(input.value)!==verified)return showError('地址已更改，请再检查一次。')
        setAddress(verified)
      }catch(error){return showError(error.message)}
      cloud()
    }
    form.onsubmit=async event=>{
      event.preventDefault()
      if(checking||form.hidden||!root.isConnected)return
      if(!canUse(original))return showError(changed)
      let target
      try{target=parse(input.value)}catch(error){return showError(error.message,true)}
      if(!navigator.onLine)return showError(offline)
      const job=checking=new AbortController()
      const timer=setTimeout(()=>job.abort(),8000)
      form.setAttribute('aria-busy','true')
      submit.disabled=true
      submit.textContent='正在检查…'
      try{
        const ok=await probe(target,job.signal)
        if(job!==checking||!root.isConnected)return
        if(!canUse(original))return showError(changed)
        if(!ok)return showError(mismatch)
        if(input.value.trim()===''||parse(input.value)!==target)return showError('地址已更改，请再检查一次。')
        verified=target
        form.hidden=true
        confirmed.hidden=false
        confirmed.querySelector('b').textContent=target
        $('#sc-confirm').focus()
      }catch(error){
        if(job===checking&&root.isConnected)showError(!navigator.onLine?offline:
          job.signal.aborted?'检查超时，请稍后重试。':error.status===429?'操作较频繁，稍后再检查。':unavailable)
      }finally{
        clearTimeout(timer)
        if(job===checking){
          checking=null
          submit.disabled=false
          submit.textContent='检查连接'
          form.removeAttribute('aria-busy')
        }
      }
    }
  }
  async function probe(origin,signal){
    const response=await fetch(origin+'/api',{method:'POST',credentials:'omit',redirect:'error',
      referrerPolicy:'no-referrer',cache:'no-store',signal,headers:{'Content-Type':'application/json'},
      body:JSON.stringify({op:'serviceCheck'})})
    if(response.status===429||response.status>=500)throw Object.assign(Error('unavailable'),{status:response.status})
    if(!response.ok||!/^application\/json(?:;|$)/i.test(response.headers.get('content-type')||'')||!response.body)return false
    const reader=response.body.getReader(),bytes=new Uint8Array(2048)
    let n=0
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      if(n+value.byteLength>bytes.length){await reader.cancel();return false}
      bytes.set(value,n)
      n+=value.byteLength
    }
    let reply
    try{reply=JSON.parse(new TextDecoder().decode(bytes.subarray(0,n)))}catch{return false}
    return reply?.app==='cn.lumingxueyu'&&reply.protocol===1&&reply.account===true&&reply.classwork===true
  }
  return Object.freeze({inspect,stop,approved,badge,current,parse})
})()
