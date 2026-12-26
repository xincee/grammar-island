"""Offline voice generation. Pass the local Kokoro ONNX and voices-v1.0.bin paths."""
import json, sys, subprocess, hashlib
import numpy as np
from kokoro_onnx import Kokoro
from pathlib import Path
model=Kokoro(sys.argv[1],sys.argv[2])
lines=json.loads(subprocess.check_output(['node','-e',"""
let tasks={}
for(const {id,scenes} of require('./assets/curriculum.js').filter(x=>x.id>=136 && x.id<=159))
 scenes.forEach((s,i)=>tasks['a'+i+'_'+id+'.m4a']=[s,[0.84,0.94,1.0][i]])
console.log(JSON.stringify(tasks))
"""]))
assert len(lines)==72
root=Path('releases/neural')
root.mkdir(exist_ok=True,parents=True)
for i,(name,(text,speed)) in enumerate(lines.items()):
    file=root/name
    wave,sr=model.create(text,voice='af_heart',speed=speed,lang='en-us')
    assert sr==24000 and .4<len(wave)/sr<12 and np.max(np.abs(wave))>.01
    wave=wave*(.81/np.max(np.abs(wave)))
    subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','pipe:0','-af','adelay=75,apad=pad_dur=0.26','-c:a','aac','-b:a','88k',str(root/'temp.m4a')],input=wave.astype('<f4').tobytes(),check=True)
    (root/'temp.m4a').replace(file)
    if i%10==0:print(i,text,flush=True)
for f in lines: (Path('assets')/f).write_bytes((root/f).read_bytes())
subprocess.run(['node','voice-track.cjs'],check=True)
