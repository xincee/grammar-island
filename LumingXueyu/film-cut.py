"""Compose a lesson as a single continuous mono PCM stream, including the quiet
beats for thinking and repetition. Encode to AAC once when muxing the video."""
from pathlib import Path
import json, re, sys, hashlib, subprocess, wave
import numpy as np

folder=Path(sys.argv[1])
fps=12
rate=24000
block=rate//fps
narration=json.loads(subprocess.check_output(['node','-p',"JSON.stringify(require('./assets/film-cues.js'))"]))
answers=json.loads((folder/'replies.json').read_text())
labels=json.loads(Path('assets/voice-data.js').read_text().split('=',1)[1])
assert len(narration)==len(answers)==72
def source(path):
    if path.suffix=='.m4a':
        raw=subprocess.check_output(['ffmpeg','-v','error','-nostdin','-xerror','-i',str(path),'-ar',str(rate),'-ac','1','-f','s16le','pipe:1'])
    else:
        with wave.open(str(path),'rb') as r:
            assert (r.getnchannels(),r.getframerate(),r.getsampwidth())==(1,rate,2)
            raw=r.readframes(r.getnframes())
    samples=np.frombuffer(raw,dtype='<i2').astype(np.float32)
    peak=max(abs(samples))
    assert peak>600 and .35*rate<len(samples)<21*rate,path
    active=samples[np.abs(samples)>peak*.023]
    rms=np.sqrt(np.mean(active*active))
    # Match speech levels rather than normalizing pauses. Never saturate a peak.
    return samples*min(3.5,28500/peak,4100/rms)

def render(k):
    ref=Path('assets')/('a1_'+k+'.m4a')
    hashfile=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
    assert hashfile(ref)==labels[ref.name]['digest']
    assert hashfile(folder/('reply-'+k+'.m4a'))==answers[k]['digest']
    example=source(ref)
    solution=source(folder/('reply-'+k+'.wav'))
    intro,prompt,reason=[source(folder/('cn-'+k+'-'+str(i)+'.wav')) for i in [1,2,3]]
    silence=lambda n:np.zeros(round(rate*n),dtype=np.float32)
    stages=[]
    spans=[]
    def stage(parts):
        speech=np.concatenate(parts)
        track=np.pad(speech,(0,(-len(speech))%block))
        stages.append(track)
        spans.append(len(track)//block)
    stage([silence(.29),intro,silence(.92)])
    stage([silence(.22),example,silence(min(5.0,len(example)/rate+.65))])
    stage([silence(.26),prompt,silence(3.6)])
    stage([silence(.23),solution,silence(.27),reason,silence(1.05)])
    track=np.concatenate(stages)
    assert len(track)==sum(spans)*block
    result=folder/('lesson-'+k+'.wav')
    with wave.open(str(result),'wb') as f:
        f.setparams((1,2,rate,0,'NONE','not compressed'))
        f.writeframes(np.round(track).astype('<i2').tobytes())
    offsets=[sum(spans[:n]) for n in range(4)]
    # Speech windows in frames, used for the replay bar and character articulation.
    levels=np.sqrt(np.mean(track.reshape(-1,block)**2,axis=1))
    levels=np.clip(np.rint(levels/254),0,15).astype(int).tolist()
    return dict(frames=spans,starts=offsets,levels=levels,
                repeatAt=round((.22+len(example)/rate)*fps),
                reasonAt=round((.5+len(solution)/rate)*fps),sha256=hashfile(result))
keys=sys.argv[2:] or list(narration)
for k in keys:
    data=render(k)
    (folder/('lesson-'+k+'.json')).write_text(json.dumps(data,separators=(',',':')))
print('PASS',len(keys),'continuous aligned lesson timelines, 12 fps, 24 kHz, one final AAC encode')

