"""One-command offline release gate. Verify staged artifacts before making them available."""
import hashlib, json, os, re, shutil, subprocess, sys, tempfile, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from datetime import datetime, timezone

ROOT=Path(__file__).resolve().parent
DEST=ROOT/'releases'
TOOLS=Path(os.environ.get('LOCAL_ANDROID_TOOLS',ROOT/'../grammar-island/commercial/tools')).resolve()
BT=Path(os.environ.get('BUILD_TOOLS',TOOLS/'android-15')).resolve()
JDK=Path(os.environ.get('JAVA_HOME',TOOLS/'amazon-corretto-17.jdk/Contents/Home')).resolve()
N='{http://schemas.android.com/apk/res/android}'
PKG='cn.lumingxueyu.preview'
QA='cn.lumingxueyu.localcheck'
def require(ok,reason):
    if not ok:raise ValueError(reason)
def digest(file):
    sha=hashlib.sha256()
    with open(file,'rb') as handle:
        for chunk in iter(lambda:handle.read(1024*1024),b''):sha.update(chunk)
    return sha.hexdigest()
def read(*args):
    return subprocess.check_output(args,text=True)
def cert(apk):
    log=read(JDK/'bin/java','-jar',BT/'lib/apksigner.jar','verify','--verbose','--print-certs',apk)
    for v in ('v2','v3'):
        require(re.search('Verified using '+v+r' scheme.*: true',log),'Incomplete signature '+v)
    result=re.findall(r'Signer #\d+ certificate SHA-256 digest: (\w+)',log)
    require(len(result)==1,'Expected one signing certificate')
    return result[0]
def identity(apk):
    m=re.search(r"^package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'",read(BT/'aapt2','dump','badging',apk),re.M)
    require(m is not None,'Android metadata unavailable')
    return m[1],int(m[2]),m[3]
def permissions(apk):
    raw=read(BT/'aapt2','dump','permissions',apk)
    return set(re.findall(r"uses-permission[^:]*: name='([^']+)'",raw))
def files_in(apk,probe):
    subprocess.run([BT/'zipalign','-c','-P','16','4',apk],check=True)
    with zipfile.ZipFile(apk) as z:
        require(z.testzip() is None,'Invalid APK archive')
        require(len(z.namelist())==len(set(z.namelist())),'Duplicate APK paths')
        names=set(x for x in z.namelist() if x.startswith('assets/'))
        expected={str(p) for p in Path('assets').rglob('*') if p.is_file() and p.name!='.DS_Store'}
        if probe:expected.add('assets/probe.js')
        require(names==expected,'Unexpected APK assets '+str(names^expected))
        for x in names:
            path=Path('android-qa/probe.js') if x=='assets/probe.js' else Path(x)
            require(z.read(x)==path.read_bytes(),'Asset mismatch '+x)
            if x.endswith(('.mp4','.m4a')):require(z.getinfo(x).compress_type==0,'Media must permit random access')
        require((b'ProbeActivity' in z.read('classes.dex'))==probe,'Test harness separation failed')
        require(all(x.startswith(('assets/','res/','META-INF/')) or x in ('AndroidManifest.xml','classes.dex','resources.arsc') for x in z.namelist()),'Unexpected application entry')
        return len(names)
def version_tuple(v):return tuple(map(int,v.split('.')))
def previous(version):
    known=[]
    for p in DEST.glob('LumingXueyu-*-preview.apk'):
        m=re.fullmatch(r'LumingXueyu-(\d+\.\d+\.\d+)-preview.apk',p.name)
        if m and version_tuple(m[1])<version_tuple(version):known.append((version_tuple(m[1]),p))
    return [p for _,p in sorted(known,reverse=True)]
def build():
    os.chdir(ROOT)
    os.umask(0o077)
    DEST.mkdir(exist_ok=True)
    current=json.loads(Path('package.json').read_text())
    lock=json.loads(Path('package-lock.json').read_text())
    version=current['version']
    require(current.get('private') is True and re.fullmatch(r'\d+\.\d+\.\d+-preview',version),'Closed preview only')
    manifest=ET.parse('android/AndroidManifest.xml').getroot()
    require(version==lock['version']==lock['packages']['']['version']==manifest.get(N+'versionName'),'Version mismatch')
    short=version.split('-')[0]
    require(short in Path('本地体验.md').read_text().splitlines()[0],'Update the local guide')
    code=int(manifest.get(N+'versionCode'))
    app=manifest.find('application')
    require(app.get(N+'usesCleartextTraffic')=='false' and app.get(N+'allowBackup')=='false','Check Android flags')
    prior=previous(short)
    name='LumingXueyu-'+short
    with tempfile.TemporaryDirectory(dir=DEST,prefix='.candidate.') as temp:
        stage=Path(temp)
        env={k:v for k,v in os.environ.items() if k not in {'ADMIN_PASSWORD','MODEL_ENDPOINTS','ALIPAY_SANDBOX_CONFIG','HOST','PORT','DATA','NODE_OPTIONS','TEST_PAY'}}
        env.update(RELEASE_OUT=str(stage),JAVA_HOME=str(JDK),BUILD_TOOLS=str(BT))
        def run(*args):
            subprocess.run(args,check=True,env=env)
        learner=stage/(name+'-preview.apk')
        check=stage/(name+'-device-check.apk')
        kit=stage/(name+'-local-private.zip')
        run('bash','build-preview.sh')
        run('bash','build-preview.sh','check')
        require(identity(learner)==(PKG,code,version) and identity(check)[0]==QA,'Unexpected Android package metadata')
        require(permissions(learner)=={'android.permission.'+i for i in ['INTERNET','RECORD_AUDIO','POST_NOTIFICATIONS','RECEIVE_BOOT_COMPLETED']},'Unexpected learner permissions')
        require(not permissions(check),'Device test must request no permissions')
        signer=cert(learner)
        require(cert(check)!=signer,'QA must use a separate certificate')
        if (DEST/learner.name).exists():require(cert(DEST/learner.name)==signer,'Signing key changed within this version')
        count=files_in(learner,False)
        require(files_in(check,True)==count+1,'QA resources changed')
        print('PASS',count,'byte-identical learner assets, aligned media, separate QA package, signatures and zero QA permissions',flush=True)
        run('node','android-qa/probe-test.cjs',check)
        run('node','film-test.cjs',learner)
        tested=[]
        if prior:
            candidates=list(dict.fromkeys([prior[0],prior[-1]]))
            for old in candidates:
                package,oldcode,oldversion=identity(old)
                require(package==PKG and oldcode<code and cert(old)==signer,'Incompatible prior installation '+old.name)
                tested.append(oldversion)
            run('node','upgrade-test.cjs',learner,*candidates)
        transfer_source=os.environ.get('GUEST_TEST_APK') or (prior[0] if prior else learner)
        run('node','guest-move-test.cjs',transfer_source,learner)
        upgraded=[]
        for baseline in ('35','37','39','40','41','42','43','44','45'):
            reference=DEST/('LumingXueyu-1.0.'+baseline+'-local-private.zip')
            if reference.is_file():
                run('node','service-upgrade-test.mjs',reference)
                upgraded.append('1.0.'+baseline)
        run(sys.executable,'pack-local.py')
        with zipfile.ZipFile(kit) as private,zipfile.ZipFile(learner) as public:
            for name in public.namelist():
                if name.startswith('assets/'):require(public.read(name)==private.read(name),'Service and learner contents differ')
        hashes={p.name:digest(p) for p in (learner,kit,check)}
        meta=stage/('release-'+short+'.json')
        meta.write_text(json.dumps({'version':version,'androidVersionCode':code,'package':PKG,'deviceTestPackage':QA,
            'generated':datetime.now(timezone.utc).isoformat(),'learnerAssets':count,'upgradedInChromium':tested,
            'serviceUpgradesTestedFrom':upgraded,
            'guestTransferTestedFrom':Path(transfer_source).name,
            'deviceRuntime':'not run','paidServices':'not called',
            'chromiumAudio':'system device requested' if env.get('LUMING_AUDIO_TEST')=='device' else 'virtual output','sha256':hashes},indent=2)+'\n')
        sums=stage/('SHA256SUMS-'+short)
        sums.write_text(''.join(v+'  '+k+'\n' for k,v in hashes.items()))
        previous_sums=DEST/'SHA256SUMS'
        lines=previous_sums.read_text().splitlines() if previous_sums.exists() else []
        clean=[line for line in lines if line.strip() and line.split()[-1] not in hashes]
        (stage/'SHA256SUMS').write_text(''.join(x+'\n' for x in clean)+sums.read_text())
        # Only the tested learner APK enters the user-facing folder.
        share=DEST/'可分享'/short
        share.mkdir(exist_ok=True,parents=True)
        require(not share.is_symlink() and not share.parent.is_symlink(),'Linked target not allowed')
        require(all(x.name in {learner.name,'.DS_Store'} for x in share.iterdir()),'Existing share folder contains other files')
        share_copy=stage/'share.apk'
        if sys.platform=='darwin':
            subprocess.run(['/bin/cp','-c',learner,share_copy],check=True)
        else:
            shutil.copyfile(learner,share_copy)
        require(digest(share_copy)==hashes[learner.name],'Share copy mismatch before publishing')
        for f in [learner,kit,check,meta,sums,stage/'SHA256SUMS']:f.replace(DEST/f.name)
        for key,value in hashes.items():require(digest(DEST/key)==value,'Checksum failure after publishing')
        share_copy.replace(share/learner.name)
        require(digest(share/learner.name)==hashes[learner.name],'Share copy mismatch')
        print('PASS service and learner parity, staged checksums and APK-only sharing folder',flush=True)
if __name__=='__main__':build()
