"""Rebuild the two locally signed packages using the closed kit and a new key each.
Run from any cwd. Nothing is installed. Output remains inside a temporary directory.
"""
from hashlib import sha256
import json, os, re, subprocess, tempfile
from pathlib import Path
from zipfile import ZipFile
release=Path(__file__).resolve().parents[1]
project=release.parent
version=json.loads((project/'package.json').read_text())['version'].removesuffix('-preview')
manifest=json.loads((release/f'release-{version}.json').read_text())
tools=Path(os.environ.get('LOCAL_ANDROID_TOOLS',project.parent/'grammar-island/commercial/tools')).resolve()
bt=Path(os.environ.get('BUILD_TOOLS',tools/'android-15')).resolve()
java=Path(os.environ.get('JAVA_HOME',tools/'amazon-corretto-17.jdk/Contents/Home')).resolve()
env={**os.environ,'JAVA_HOME':str(java),'LOCAL_ANDROID_TOOLS':str(tools)}
def verify(test,msg):
    if not test: raise RuntimeError(msg)
    print('PASS',msg,flush=True)
def signing(f):
    command=[java/'bin/java','-jar',bt/'lib/apksigner.jar','verify','--print-certs',f]
    return re.search('certificate SHA-256 digest: ([0-9a-f]{64})',subprocess.check_output(command,text=True))[1]
def payload(f):
    with ZipFile(f) as apk:
        return {n:sha256(apk.read(n)).digest() for n in apk.namelist() if not n.startswith('META-INF/')}
def info(f):
    return [s for s in subprocess.check_output([bt/'aapt2','dump','badging',f],text=True).splitlines() if s.startswith(('package:', 'application-label:', 'sdkVersion:', 'targetSdkVersion:', 'uses-permission:'))]
with tempfile.TemporaryDirectory(prefix='luming-rebuild-') as td:
    src=Path(td)/'source'
    out=Path(td)/'apk'
    env['RELEASE_OUT']=str(out)
    for n,digest in manifest['sha256'].items():
        verify(sha256((release/n).read_bytes()).hexdigest()==digest,'verified '+n)
    with ZipFile(release/f'LumingXueyu-{version}-local-private.zip') as archive:
        verify(all(not any(n in path.parts for n in ['.private','data','local-admin.txt','..','/']) and path.suffix not in {'.p12','.jks','.apk','.pem','.key','.db'} for path in map(Path,archive.namelist())),'distribution contains no original signing store, local database or APK')
        archive.extractall(src)
    keys=set()
    for mode,suffix in [('preview','preview'),('check','device-check')]:
        subprocess.run(['/bin/bash','build-preview.sh',mode],cwd=src,env=env,check=True)
        orig=release/f'LumingXueyu-{version}-{suffix}.apk'
        repro=out/orig.name
        different=signing(repro)
        verify(different != signing(orig) and different not in keys,mode+' signed with an independent temporary key')
        keys.add(different)
        verify(info(orig)==info(repro),mode+' version, ID and permissions match')
        old,new=payload(orig),payload(repro)
        diff=[p for p in old.keys() | new.keys() if old.get(p)!=new.get(p)]
        verify(not diff,mode+f' payload matches all {len(old)} entries including DEX, manifest, resources and media, differences '+str(diff[:4]))
        # The second reconstruction does not need the first APK on disk.
        repro.unlink()
print('PASS closed source extraction rebuilt both APKs. Temporary files removed.')
