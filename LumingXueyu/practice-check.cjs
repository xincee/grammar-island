// Common offline checks for the optional practice views.
const assert=require('node:assert/strict')

async function layout(p,tag) {
  for (const [width,height] of [[320,570],[375,667],[412,890],[760,380],[850,690],[851,690],[1280,800],[390,844]]) {
    await p.setViewportSize({width,height})
    const failures=await p.evaluate(()=>{
      const host=dlg.open?dlg:document.body
      const bad=[]
      if (host.scrollWidth > innerWidth+1 || document.documentElement.scrollWidth > innerWidth+1) bad.push('page')
      for(const b of host.querySelectorAll('.vb-entry,.pg button,.pg input,.pg-door,.pg-hints>summary,#finder-extra button,.cf-input button,.sr button,.sr-entry,.welcome-language button,#bar nav button,.route-pick,.sr input,.sr textarea')) {
        const r=b.getBoundingClientRect()
        if(r.width && (r.left < -1 || r.right > innerWidth+1 || r.height < 43.9 || r.width < 43.9 ||
          (b.tagName==='BUTTON' && b.scrollWidth>b.clientWidth+1))) bad.push([b.innerText,r.left,r.width,r.height])
      }
      return bad
    })
    assert.deepEqual(failures,[],tag+' '+width+' '+JSON.stringify(failures))
  }
}

async function buffered(p,name) {
  const media=await p.evaluate(async name=>{
    const tracks=Object.entries(name==='voicebox'?VoiceBoxClips:name==='pairs'?PairClips:name==='field'?FieldClips:name==='pocket'?PocketClips:name==='mission'?MissionClips:name==='transfer'?TransferClips:SceneClips),fail=[]
    let seconds=0
    async function player() {
      const audio=new Audio()
      while (tracks.length) {
        const [file,track]=tracks.pop()
        const ok=await new Promise(resolve=>{
          const timeout=setTimeout(()=>resolve(false),12000)
          function finish(ok){clearTimeout(timeout);resolve(ok)}
          audio.oncanplay=()=>finish(true)
          audio.onerror=()=>finish(false)
          audio.src=file;audio.load()
        })
        if(!ok || !Number.isFinite(audio.duration) || Math.abs(audio.duration - track.levels.length/25)>.12) fail.push(file)
        else seconds+=audio.duration
        audio.oncanplay=audio.onerror=null
        audio.removeAttribute('src');audio.load()
      }
    }
    await Promise.all(Array.from({length:6},player))
    return {fail,seconds:Math.round(seconds)}
  },name)
  assert.deepEqual(media.fail,[])
    return media
}
module.exports={layout,buffered}
