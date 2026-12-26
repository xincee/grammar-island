"""Render the 72 worked solutions with the same local English model as the examples.
Pass an existing ONNX file, local voice archive and staging folder. No downloads.
"""
from pathlib import Path
import hashlib, json, subprocess, sys, wave, re
import numpy as np
from kokoro_onnx import Kokoro

model=Kokoro(sys.argv[1],sys.argv[2])
out=Path(sys.argv[3])
out.mkdir(parents=True,exist_ok=True)
bank=json.loads(subprocess.check_output(['node','-e',"""
const x=[...require('./seed.json').map((v,id)=>({id,v})),...require('./assets/curriculum.js')]
console.log(JSON.stringify(x.map(({id,v})=>[id,v[4].replace('___',v[5])])))
"""]))
assert len(bank)==72
result={}
def write_pcm(p,a,sr):
    with wave.open(str(p),'wb') as w:
        w.setparams((1,2,sr,0,'NONE','not compressed'))
        w.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
for num,(idx,text) in enumerate(bank):
    # Speaker names in a dialogue are layout cues. Give the reply a separate beat.
    parts=text.replace('1990','nineteen ninety').replace('8:30','eight thirty').replace('’',"'")
    parts=re.sub('^A: ','',parts).split(' B: ')
    clips=[]
    for line in parts:
        a,sr=model.create(line,voice='af_heart',speed=0.92,lang='en-us')
        assert sr==24000 and 0.35<len(a)/sr<12 and np.isfinite(a).all() and np.max(np.abs(a))>.01,idx
        a=a*(.79/np.max(np.abs(a)))
        active=np.nonzero(np.abs(a)>.014)[0]
        a=a[max(0,active[0]-1600):min(len(a),active[-1]+3300)]
        if clips:clips.append(np.zeros(8800))
        clips.append(a)
    track=np.concatenate([np.zeros(3000),*clips,np.zeros(6250)])
    assert .75<len(track)/sr<15,idx
    name='reply-'+str(idx)
    write_pcm(out/(name+'.wav'),track,sr)
    file=out/(name+'.m4a')
    subprocess.run(['ffmpeg','-nostdin','-hide_banner','-v','error','-y','-i',str(out/(name+'.wav')),'-c:a','aac','-b:a','88k','-movflags','+faststart',str(file)],check=True)
    result[str(idx)]={'line':text,'digest':hashlib.sha256(file.read_bytes()).hexdigest()}
    if num%8==7: print('Local spoken solutions',num+1,'/',len(bank),flush=True)
(out/'replies.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
print('PASS local voice, 72 complete sentences, no network required')

