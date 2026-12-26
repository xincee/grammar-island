"""Render the offline conversation clips using the project's local Kokoro installation."""
import hashlib, json, math, os, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from kokoro_onnx import Kokoro

os.chdir(Path(__file__).resolve().parent)
model=Kokoro(sys.argv[1],sys.argv[2])
out=Path('assets')
if '--lens' in sys.argv:
    starter=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./assets/lens-start.js')))"]))
    tasks={'lens-'+str(i)+'.m4a':(row[0],'af_heart',.84) for i,row in enumerate(starter)}
    assert len(tasks)==8
    manifest=out/'lens-audio.js'
    prefix='const LensAudio='
else:
    tasks=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./assets/bay-lines.js').tracks))"]))
    assert len(tasks)==208
    manifest=out/'bay-audio.js'
    prefix='const BayAudio='
prior=json.loads(manifest.read_text().removeprefix(prefix)) if manifest.exists() else {}
tracks={}
def sha(data):
    return hashlib.sha256(data).hexdigest()
def runff(*args,raw=None):
    return subprocess.run(['ffmpeg','-loglevel','error','-nostdin',*args],input=raw,stdout=subprocess.PIPE,check=True).stdout
with tempfile.TemporaryDirectory(dir='.') as directory:
    tmp=Path(directory)
    for i,(name,(text,voice,speed)) in enumerate(tasks.items()):
        key=sha((text+'|'+voice+'|'+str(speed)).encode('utf8'))
        old=prior.get(name,{})
        if old.get('key')==key and (out/name).exists() and old['digest']==sha((out/name).read_bytes()):
            tracks[name]=old
            continue
        samples,rate=model.create(text.replace('’',"'"),voice=voice,speed=speed,lang='en-us')
        peak=np.max(np.abs(samples))
        assert rate==24000 and .38<len(samples)/rate<11.5 and peak>.01, (name,text)
        wave=samples*(.80/peak)
        runff('-f','f32le','-ar',str(rate),'-ac','1','-i','pipe:0','-af','adelay=75,apad=pad_dur=0.28',
              '-c:a','aac','-b:a','80k','-movflags','+faststart',str(tmp/name),raw=wave.astype('<f4').tobytes())
        data=np.frombuffer(runff('-i',str(tmp/name),'-ac','1','-ar','8000','-f','s16le','pipe:1'),dtype='<i2').astype(float)
        rms=np.sqrt(np.mean(np.pad(data,(0,(-len(data))%320)).reshape((-1,320))**2,axis=1))
        top=np.sort(rms)[math.floor(.95*len(rms))]
        assert top>150
        levels=''.join(format(round(15*min(1,max(0,(x/top-.045)*1.06)**.55)),'x') for x in rms)
        assert 10<len(levels)<=300 and '0' in levels and 'f' in levels and len(set(levels))>=5,(name,levels)
        tracks[name]=dict(key=key,digest=sha((tmp/name).read_bytes()),levels=levels)
        if i%10==0: print(i,name,voice,round(len(data)/8000,1),text,flush=True)
    for file in tmp.glob('*.m4a'):
        file.replace(out/file.name)
    (tmp/manifest.name).write_text(prefix+json.dumps(tracks,separators=(',',':'))+'\n')
    (tmp/manifest.name).replace(manifest)
print('Rendered',len(tracks),'utterances.')
