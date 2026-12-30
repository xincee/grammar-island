"""Build unit readings, --examples, --scenes, --transfer, --missions, --pocket, --field, --pairs, --voicebox or --starts using the local speech models."""
import hashlib, json, math, os, re, subprocess, sys, tempfile, time
from pathlib import Path
import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro

os.chdir(Path(__file__).resolve().parent)
folder=Path(os.environ.get('LUMING_VOICE_OUT', 'assets'))
folder.mkdir(exist_ok=True)
collections={
    '--readings':('reader','Reader'), '--examples':('echo','Echo'),
    '--scenes':('scene','Scene'), '--transfer':('transfer','Transfer'),
    '--missions':('mission','Mission'), '--pocket':('pocket','Pocket'),
    '--voicebox':('voicebox','VoiceBox'),
    '--field':('field','Field'), '--starts':('start','Start'), '--pairs':('pair','Pair')
}
flags=sys.argv[3:] or ['--readings']
if len(flags)!=1 or flags[0] not in collections:
    raise ValueError('Select one collection from '+', '.join(collections))
group,symbol=collections[flags[0]]
manifest=folder/(group+'-clips.js')
prefix='const '+symbol+'Clips='
field=group=='field'
pocket=group=='pocket'
missions=group=='mission'
transfer=group=='transfer'
scenes=group=='scene'
examples=group=='echo'
starts=group=='start'
pairs=group=='pair'
if group=='voicebox':
    tasks=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./assets/voice-book.js').tasks()))"]))
    assert len(tasks)==132
elif pairs:
    tasks=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./assets/pair-book.js').tasks()))"]))
    assert len(tasks)==444
elif field:
    tasks=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./assets/field-book.js').tasks()))"]))
    assert len(tasks)==330 and all(len(row)==5 for row in tasks.values())
elif pocket:
    tasks=json.loads(subprocess.check_output(['node','-e',"""
const lib=require('./assets/pocket-book.js')
console.log(JSON.stringify(lib.tasks()))
"""]))
    assert len(tasks)==360
elif missions:
    tasks=json.loads(subprocess.check_output(['node','-e',"""
const lib=require('./assets/mission-book.js')
console.log(JSON.stringify(lib.tasks(require('./assets/unit-data.js'))))
"""]))
    assert len(tasks)==420
elif transfer:
    tasks=json.loads(subprocess.check_output(['node','-e',"""
const lib=require('./assets/transfer-book.js')
console.log(JSON.stringify(lib.tasks(require('./assets/unit-data.js'))))
"""]))
    assert len(tasks)==132
elif scenes:
    tasks=json.loads(subprocess.check_output(['node','-e',"""
const voices=require('./assets/scene-book.js')
console.log(JSON.stringify(voices.tasks(require('./assets/unit-data.js'))))
"""]))
    assert len(tasks)==723
elif starts:
    tasks=json.loads(subprocess.check_output(['node','-e',"""
const voices=require('./assets/start-voices.js')
console.log(JSON.stringify(voices.tasks(require('./assets/start-cards.js'))))
"""]))
    assert len(tasks)==120
elif examples:
    tasks=json.loads(subprocess.check_output(['node','-e',"""
const lib=require('./assets/echo-lines.js'),{lessonNotes}=require('./assets/lesson-notes.js')
const notes={...lessonNotes,...Object.fromEntries(require('./assets/spanish-data.js').map(x=>[x.id,x.note]))}
console.log(JSON.stringify(lib.tasks(notes)))
"""]))
    assert len(tasks)==1644
else:
    tasks=json.loads(subprocess.check_output(['node','-e',"""
const lib=require('./assets/reader-data.js'), book=require('./assets/unit-data.js')
console.log(JSON.stringify(lib.tasks(book.unitData||book)))
"""]))
    assert len(tasks)==706
prior=json.loads(manifest.read_text(encoding='utf-8').removeprefix(prefix)) if manifest.exists() else {}
options=ort.SessionOptions()
options.intra_op_num_threads=4
options.inter_op_num_threads=1
options.add_session_config_entry('session.intra_op.allow_spinning','0')
sess=ort.InferenceSession(sys.argv[1],sess_options=options,providers=['CPUExecutionProvider'])
tts=Kokoro.from_session(sess,sys.argv[2])
def say(text,lang):
    line=text.replace('’',"'").replace('‘',"'").replace('“','"').replace('”','"').replace('…','...')
    if examples:
        if lang=='es':
            line=line.replace('aula 3','aula tres').replace('desde 2020','desde dos mil veinte').replace('el 5 de mayo','el cinco de mayo').replace('el 20 de octubre','el veinte de octubre')
            assert not re.search('[0-9]',line),line
        else:
            line=line.replace('2015','twenty fifteen').replace('1990','nineteen ninety').replace('800 words','eight hundred words').replace('on 6 May','on the sixth of May')
            # The only four 'read' examples in this collection are past forms.
            line=re.sub(r'\bread\b','red',line)
            if line in ("it's",'its'):line="it's"
        if not line.endswith(('.','!','?')):line+='.'
    if scenes:
        line=(line.replace('305','three oh five').replace('2009','two thousand nine')
              .replace('1208','twelve oh eight').replace('300 yuan','three hundred yuan')
              .replace('506','five oh six').replace('Shenzhen','Shen Jen'))
    if not lang.startswith('en'):return line
    if starts:
        line=(line.replace('Junyi','June Yee').replace('on 3 May','on the third of May')
              .replace('2018','twenty eighteen').replace('50%','fifty percent')
              .replace('8:30','eight thirty'))
    for a,b in [
        ('12 May 1998','the twelfth of May, nineteen ninety-eight'),
        ('9:00 in London, 17:00 in Shanghai','nine o’clock in London, seventeen hundred in Shanghai'),
        ('Room 806','room eight oh six'),('1995','nineteen ninety-five'),('1998','nineteen ninety-eight'),
        ('120 yuan','one hundred and twenty yuan'),('32 yuan','thirty-two yuan'),('Line 5','line five'),
        ('Gate 12','gate twelve'),('Exit C','exit C'),('Yang Fan read','Yang Fan red'),('Ms Du read','Ms Du red'),
        ('Mr ','Mister '),('Mrs ','Missus '),('Ms ','Miz '),('Dr ','Doctor '),
    ]:line=line.replace(a,b)
    # Pronunciation hints affect only the spoken form of proper names.
    for name,spelling in [('Zhou','Joe'),('Zheng','Jung'),('Qiao','Chiao'),('Qian','Chien'),('Qing','Ching'),
        ('Qiu','Chyou'),('Xu','Shu'),('Liu','Lyou'),('Guo','Gwoh'),('Xiao','Shao'),('Jie','Jyeh'),
        ('Shi','Shir'),('Cao','Tsao'),('Lin','Lin'),('Du','Doo'),('Li','Lee'),('Wu','Woo'),('Ye','Yeh')]:
        line=re.sub(r'\b'+name+r'\b',spelling,line)
    assert not re.search('[0-9]',line),line
    return line
def sha(data):return hashlib.sha256(data).hexdigest()
def ff(*args,raw=None):
    return subprocess.run(['ffmpeg','-loglevel','error','-nostdin','-threads','1',*args],input=raw,stdout=subprocess.PIPE,check=True).stdout
def short_word(line,lang):
    return examples and lang=='es' and len(line.split())==1
def carrier_word(line,voice):
    # Very short standalone Spanish prompts can acquire spurious onset/coda
    # phonemes. Use the same carrier and retain only the target word. The
    # 10 ms envelope and short fade keep the initial consonant and avoid a pop.
    word=tts.tokenizer.phonemize(line.rstrip('.'),'es').strip().rstrip('.')
    x,rate=tts.create('la palˈaβɾa ˈes: '+word+'.',voice=voice,speed=.9,lang='es',is_phonemes=True,trim=True,sentence_pause=0,clause_pause=0)
    frame=240
    db=10*np.log10(np.mean(x[:len(x)//frame*frame].reshape(-1,frame)**2,axis=1)+1e-10)
    avg=np.convolve(db,np.ones(4)/4,'same')
    gap=35+np.argmin(avg[35:min(107,len(db)-24)])
    # The stop closure before the stressed syllable in setenta is quieter
    # than the carrier boundary. Retain its first syllable and initial /s/.
    if line.rstrip('.').lower()=='setenta':gap=87
    y=x[gap*frame:].copy()
    assert .19<len(y)/rate<1.5, (line,gap,len(y)/rate)
    y[:300]*=np.linspace(0,1,300)
    return np.pad(y,(0,max(0,8400-len(y)))),rate
def create(tmp,name,line,voice,speed,lang):
    if starts and line.startswith('"'):
        # A spoken exchange needs a real turn boundary and two distinct voices.
        first,reply=re.fullmatch(r'"([^"]+)"\s+"([^"]+)"',line).groups()
        other='am_michael' if voice=='af_heart' else 'af_heart'
        a,rate=tts.create(first,voice=voice,speed=speed,lang=lang)
        b,rate2=tts.create(reply,voice=other,speed=speed,lang=lang)
        assert rate==rate2 and min(len(a),len(b))>rate*.4
        samples=np.concatenate((a,np.zeros(round(rate*.29)),b))
    elif short_word(line,lang):samples,rate=carrier_word(line,voice)
    else:samples,rate=tts.create(line,voice=voice,speed=speed,lang=lang)
    peak=np.max(np.abs(samples))
    if len(samples)/rate>11.4:
        samples,rate=tts.create(line,voice=voice,speed=speed*1.08,lang=lang)
        peak=np.max(np.abs(samples))
    assert rate==24000 and .3<len(samples)/rate<11.7 and peak>.01 and np.isfinite(samples).all(),(name,line,len(samples)/rate,peak)
    # Match the normal RMS of audible frames while leaving headroom for peaks.
    frames=samples[:len(samples)//480*480].reshape(-1,480)
    rms=np.sqrt(np.mean(frames**2,axis=1))
    active=max(.01,float(np.percentile(rms,80)))
    wave=samples*min(.88/peak,.14/active)
    dest=tmp/name
    ff('-f','f32le','-ar','24000','-ac','1','-i','pipe:0','-af','adelay=55,apad=pad_dur=0.22',
       '-c:a','aac','-b:a','64k','-movflags','+faststart',str(dest),raw=wave.astype('<f4').tobytes())
    data=np.frombuffer(ff('-i',str(dest),'-ac','1','-ar','8000','-f','s16le','pipe:1'),dtype='<i2').astype(float)
    rms=np.sqrt(np.mean(np.pad(data,(0,(-len(data))%320)).reshape((-1,320))**2,axis=1))
    top=np.sort(rms)[math.floor(.95*len(rms))]
    assert top>150
    levels=''.join(format(round(15*min(1,max(0,(x/top-.045)*1.06)**.55)),'x') for x in rms)
    assert 10<len(levels)<=300 and '0' in levels and 'f' in levels and len(set(levels))>=5,(name,levels)
    digest=sha(dest.read_bytes())
    dest.replace(folder/name)
    return dict(digest=digest,levels=levels)
def save(tmp):
    filename=tmp/'manifest'
    filename.write_text(prefix+json.dumps({k:prior[k] for k in tasks if k in prior},ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
    filename.replace(manifest)
with tempfile.TemporaryDirectory(dir=folder.parent) as directory:
    tmp=Path(directory)
    # Start with one sample for each age route so voice choices can be checked immediately.
    demo=['read-'+p+'01-0.m4a' for p in 'kjsae']
    if group=='voicebox':
        demo=['voicebox-'+p+'01-0.m4a' for p in 'kjsae']
    if pairs:
        demo=['pair-'+key+'-0.m4a' for key in ['k01-100','j01-100','s01-4','a01-100','e01-500']]
    if field:
        demo=['field-'+code+'-3.m4a' for code in ['k01','j11','s01','a06','e04']]
    if pocket:
        demo=['pocket-'+lang+'-talk1-'+str(i)+'.m4a' for lang in ['en','es'] for i in [0,1]]
    if missions:
        demo=['mission-'+code+'-start.m4a' for code in ['k01','j11','s01','a06','e04']]
    if transfer:
        demo=['transfer-'+p+'01-0.m4a' for p in 'kjsae']
    if scenes:
        demo=['scene-'+p+'01-0.m4a' for p in 'kjsae']
    if starts:
        demo=['start-'+p+'0-0-0.m4a' for p in 'kjsae']
    if examples:
        demo=['echo-0-0c0-0.m4a','echo-0-0c0-1.m4a','echo-100-0m0-0.m4a','echo-500-0c0-0.m4a','echo-500-0c0-1.m4a']
    order=demo+[name for name in tasks if name not in demo]
    lines={name:say(row[4] if field else row[0],row[3]) for name,row in tasks.items()}
    if examples:
        order=demo+sorted(order[len(demo):],key=lambda name:len(lines[name]))
    start=time.monotonic()
    for i,name in enumerate(order):
        text,voice,speed,lang=tasks[name][:4]
        key=sha((json.dumps(tasks[name],ensure_ascii=False,separators=(',',':'))+'|'+lines[name]+('|es-carrier-2' if text=='setenta' else '|es-carrier-1' if short_word(lines[name],lang) else '')).encode())
        old=prior.get(name,{})
        if old.get('key')==key and (folder/name).exists() and old['digest']==sha((folder/name).read_bytes()):continue
        prior[name]=dict(key=key,text=text,**create(tmp,name,lines[name],voice,speed,lang))
        if i<5 or i%20==19:
            save(tmp)
            print(i+1,name,voice,len(prior[name]['levels'])/25,round(time.monotonic()-start,1),flush=True)
    save(tmp)
print('PASS',len(tasks),'local utterances',round(sum(len(prior[k]['levels']) for k in tasks)/25,1),'seconds')
