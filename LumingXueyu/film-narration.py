"""Offline narration for a staged island classroom render. System speech only.
Install the Chinese voice locally before rendering. The learner needs no voice pack.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib, json, os, subprocess, sys, tempfile, wave
from array import array
out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
cues=json.loads(subprocess.check_output(['node','-p',"JSON.stringify(require('./assets/film-cues.js'))"]))
voice=os.environ.get('CHINESE_LESSON_VOICE','Tingting')
tasks=[(key,i,row[i]) for key,row in cues.items() for i in [1,2,3]]
def speech(row):
    key,i,text=row
    name='cn-'+key+'-'+str(i)
    path=out/(name+'.wav')
    label=out/(name+'.sha256')
    digest=hashlib.sha256((voice+'|162|'+text).encode()).hexdigest()
    if path.is_file() and label.is_file() and label.read_text()==digest:return
    with tempfile.TemporaryDirectory(prefix='luming-cn-') as temp:
        raw=Path(temp)/'voice.aiff'
        subprocess.run(['/usr/bin/say','-v',voice,'-r','162','-o',str(raw),text],check=True,timeout=40)
        pcm=subprocess.check_output(['ffmpeg','-v','error','-nostdin','-i',str(raw),'-ar','24000','-ac','1','-f','s16le','pipe:1'])
        a=array('h',pcm)
        assert 0.75<len(a)/24000<20 and max(map(abs,a))>500,(key,i)
        start=next(n for n,v in enumerate(a) if abs(v)>135)
        end=len(a)-next(n for n,v in enumerate(reversed(a)) if abs(v)>135)
        with wave.open(str(path),'wb') as f:
            f.setparams((1,2,24000,0,'NONE','not compressed'))
            f.writeframes(a[max(0,start-2000):end+3500].tobytes())
        label.write_text(digest)
with ThreadPoolExecutor(max_workers=2) as pool:
    for n,_ in enumerate(pool.map(speech,tasks),1):
        if n%18==0:print('Local narration',n,'/',len(tasks),flush=True)
print('PASS local Chinese narration',len(tasks),'phrases')

