"""Make a self-contained Mac walkthrough from the verified private kit and a single learner APK."""
import hashlib,json,os,re,shutil,stat,subprocess,tempfile
from pathlib import Path,PurePosixPath
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED,ZIP_STORED
os.umask(0o077)
here=Path(__file__).resolve().parent
release=here.parent
version=json.loads((release.parent/'package.json').read_text())['version'].removesuffix('-preview')
tag=version.replace('.0.','')
def require(ok,message):
    if not ok:raise ValueError(message)
require(bool(re.fullmatch(r'1\.0\.[0-9]+',version)),'Version')
source='LumingXueyu-'+version+'-local-private.zip'
learner='LumingXueyu-'+version+'-preview.apk'
manifest='release-'+version+'.json'
build=json.loads((release/manifest).read_text())
name='鹿鸣学语-'+version+'-内部体验'
final=release/('LumingXueyu-'+version+'-desktop-private.zip')
def digest(data):return hashlib.sha256(data).hexdigest()
def call(args,cwd):
    print('CHECK',Path(args[0]).name,Path(args[1]).name,flush=True)
    subprocess.run(args,cwd=cwd,check=True,timeout=300)
def read(folder,filename):
    f=folder/filename
    require(f.is_file() and not f.is_symlink() and f.resolve().is_relative_to(folder.resolve()),filename)
    return f.read_bytes()
share='可分享/'+version+'/'+learner
require(digest(read(release,source))==build['sha256'][source] and digest(read(release,share))==build['sha256'][learner],'Verified originals required')
require('PASS losing the IPC parent' in (release/'qa/class-test.log').read_text(),'Run classroom tests')
require('PASS five offline stations' in (release/'qa/hub-test.log').read_text(),'Run local route lab')
require('PASS offline two-child calendar' in (release/'qa/hub-test.log').read_text(),'Run local family lab')
require('PASS offline pronoun film' in (release/'qa/hub-test.log').read_text(),'Run micro-lesson checks')
require('PASS stalled and blocked' in (release/'qa/hub-test.log').read_text(),'Run offline hub tests')
require('PASS manual device form' in (release/'qa'/f'device-form-{tag}.log').read_text(),'Run device form tests')
call(['node','generate.cjs'],here)
def portable():
    page=(release/'本机体验.html').read_text()
    page=page.replace('href="'+source+'" download>保存闭源开发包','href="程序/README.md">查看闭源项目说明 ↗')
    page=page.replace('href="'+share+'"','href="可分享/'+learner+'"')
    page=page.replace('../assets/','程序/assets/').replace('../本地体验.md','程序/本地体验.md')
    page=page.replace('href="./听','href="程序/releases/听').replace('href="家校演示/','href="程序/releases/家校演示/')
    page=page.replace('href="'+manifest+'"','href="程序/releases/'+manifest+'"')
    page=page.replace('"qa/','"程序/releases/qa/')
    require(source not in page and '../assets/' not in page,'Portable links')
    return page.encode()
verify_files=[
    manifest,'听声选句试音.m4a','听读馆五条路线试音.m4a',
    'qa/review-'+tag+'.txt','qa/class-test.log','qa/clean-build-'+tag+'.log','qa/hub-test.log',
    'qa/billing-quote.png','qa/billing-pending.png','qa/billing-expired.png',
    'qa/billing-underage.png','qa/billing-manager.png',
    'qa/hub-start.png','qa/hub-relay.png','qa/android-emulator-'+tag+'.json',
    'qa/relay-play.png','qa/relay-reveal.png','qa/resume-home.png','qa/resume-tiles.png',
    'qa/voyage-plan.png','qa/voyage-fix.png','qa/voyage-explain.png',
    'qa/start-intro.png','qa/start-question.png','qa/start-result.png','qa/start-reason.png',
    'qa/start-roles.png','qa/start-plan.png','qa/start-history.png',
    'qa/hub-quiet.png',
    'qa/quiet-edit.png',
    'qa/quiet-family.png',
    'qa/quiet-preview.png',
    'qa/quiet-platform.png',
    'qa/quiet-child.png',
    'qa/quiet-paused.png',
    'qa/teaching-list.png',
    'qa/teaching-analysis.png',
    'qa/teaching-board.png',
    'qa/teaching-cast.png',
    'qa/teaching-answer.png',
    'qa/teaching-roles.png',
    'qa/teaching-preview.png',
    'qa/teaching-cohort.png',
    'qa/safety-inbox.png','qa/safety-notice.png','qa/safety-minor.png','qa/safety-result.png',
    'qa/safety-review.png','qa/safety-progress.png','qa/safety-settings.png','qa/safety-finding.png',
    'qa/demo-admin.png','qa/demo-family-week.png','qa/demo-teacher.png','qa/class-start.png',
    'qa/demo-preview.png','qa/demo-response.png','qa/demo-note.png',
    'qa/connect-start.png','qa/connect-confirm.png','qa/connect-ready.png',
    'qa/apk-service-'+tag+'.log','验收工具/test-apk-service.mjs',
    'qa/start-upgrade-'+tag+'.log','验收工具/test-start-upgrade.mjs',
    'qa/start-scale-'+tag+'.log','验收工具/test-start-scale.mjs',
    'qa/quiet-interactions-'+tag+'.log','验收工具/test-quiet-interactions.mjs',
    'qa/quiet-volume-'+tag+'.log','验收工具/test-quiet-volume.mjs',
    'qa/social-volume-'+tag+'.log','验收工具/test-community-volume.mjs',
    'qa/device-form-'+tag+'.log','验收工具/test-device.cjs',
    'qa/film-quiz.png','qa/media-'+tag+'.log','qa/film-apk-'+tag+'.log','验收工具/verify-media.mjs',
    'qa/coach-assemble.png','qa/coach-filter.png','qa/set-questions.png',
    'qa/lens-she.png','qa/mi-turn.png','qa/read-playing.png','qa/edit-menu.png','qa/trail-month.png',
    '打开家校演示.command','验收工具/test-hub.cjs'
]
verify_files.extend('家校演示/'+n for n in (
    'classroom.mjs','temporary-service.mjs','start.mjs','guide.js','guide.css','guide.html',
    'test-demo.mjs','abrupt-stop.mjs','说明.md'))
for n in verify_files:
    if n.endswith('.log'):
        data=read(release,n)
        require(not any(k in data for k in [b'/Users/',b'Authorization:',b'Bearer ',b'ADMIN_PASSWORD',b'/private/var/']),n)
root_launcher=(release/'打开家校演示.command').read_text().replace('cd "'+chr(36)+'{0:A:h}"','cd "'+chr(36)+'{0:A:h}/程序/releases"')
require('/程序/releases"' in root_launcher,'launcher working directory')
hashes={}
modes={}
def add(archive,key,data,mode=0o600):
    path=PurePosixPath(key)
    require(not path.is_absolute() and str(path)==key and key not in hashes and '\\' not in key,key)
    require(not set(path.parts)&{'.private','.git','.ssh','data','..','.env','.DS_Store','local-admin.txt'},key)
    require(path.suffix not in {'.p12','.pem','.keystore','.jks','.key','.sqlite','.db','.db-wal','.db-shm','.aab','.idsig'},key)
    if path.suffix=='.apk':require(key=='可分享/'+learner,key)
    if path.suffix=='.zip':raise ValueError('No nested archives')
    entry=ZipInfo(name+'/'+key,(2026,12,28,0,0,0))
    entry.create_system=3
    entry.external_attr=(stat.S_IFREG|mode)<<16
    entry.compress_type=ZIP_STORED if path.suffix in {'.m4a','.mp4','.apk','.png'} else ZIP_DEFLATED
    archive.writestr(entry,data)
    hashes[key]=digest(data)
    modes[key]=mode
def assemble(out):
    hashes.clear()
    modes.clear()
    with ZipFile(out,'w',allowZip64=True) as z,ZipFile(release/source) as kit:
        add(z,'先读我.txt',read(here,'先读我.txt'))
        add(z,'本机体验.html',portable())
        add(z,'设备验收记录.html',read(release,'设备验收记录.html'))
        add(z,'打开家校演示.command',root_launcher.encode(),0o700)
        add(z,'可分享/'+learner,read(release,share))
        for file in kit.infolist():
            require(not file.is_dir() and not stat.S_ISLNK(file.external_attr>>16),file.filename)
            add(z,'程序/'+file.filename,kit.read(file),0o700 if file.external_attr>>16&0o111 else 0o600)
        for file in verify_files:
            add(z,'程序/releases/'+file,read(release,file),0o700 if file.endswith('.command') else 0o600)
        add(z,'SHA256SUMS',''.join(hashes[k]+'  '+k+'\n' for k in sorted(hashes)).encode())
with tempfile.TemporaryDirectory(dir=release,prefix='.internal-staging-') as stage:
    tmp=Path(stage)
    out=tmp/final.name
    assemble(out)
    tested_digest=digest(out.read_bytes())
    print('PASS staged',len(hashes),'files. One learner APK. No other APK, nested ZIP or local secrets.',flush=True)
    clean=tmp/'异地解压 smoke'
    clean.mkdir()
    call(['/usr/bin/ditto','-x','-k',out,clean],tmp)
    # Only the extracted candidate is needed by the browser checks. Regenerate
    # the byte-identical archive later, keeping temporary disk use bounded.
    out.unlink()
    base=clean/name
    files={p.relative_to(base).as_posix() for p in base.rglob('*') if p.is_file()}
    require(files==set(hashes),sorted(files^set(hashes))[:5])
    for file,expected in hashes.items():
        require(digest(read(base,file))==expected,file)
        if modes[file]&0o100:require(os.access(base/file,os.X_OK),file+' not executable')
    require(len(list((base/'可分享').iterdir()))==1,'APK-only share directory')
    print('PASS extracted paths, file permissions and per-file digests match',flush=True)
    call(['/bin/zsh','-n',str(base/'打开家校演示.command')],base)
    # Check the extracted application and dashboard in a clean headless browser.
    project=base/'程序'
    call(['node','releases/验收工具/test-hub.cjs',str(base/'本机体验.html')],project)
    call(['node','releases/验收工具/test-device.cjs',str(base/'设备验收记录.html'),str(base/'可分享'/learner)],project)
    call(['node','billing-test.mjs','--browser'],project)
    call(['node','community-test.mjs','--browser'],project)
    call(['node','teaching-test.mjs','--browser'],project)
    call(['node','quiet-test.mjs','--browser'],project)
    call(['node','start-test.mjs','--browser'],project)
    call(['node','relay-test.cjs'],project)
    call(['node','lesson-resume-test.cjs'],project)
    call(['node','releases/验收工具/test-start-scale.mjs'],project)
    call(['node','releases/验收工具/test-quiet-interactions.mjs'],project)
    call(['node','order-volume-test.mjs'],project)
    call(['node','releases/验收工具/test-quiet-volume.mjs'],project)
    call(['node','releases/验收工具/test-community-volume.mjs'],project)
    call(['node','releases/验收工具/test-apk-service.mjs'],project)
    # Exercise the packaged .command in a path with spaces and Chinese characters,
    # launched from outside the project as when double-clicked in Finder.
    call([str(base/'打开家校演示.command'),'--self-test'],tmp)
    for file,expected in hashes.items():
        require(digest(read(base,file))==expected,'Original package file changed during checks: '+file)
    print('PASS Mac launcher ran outside its folder and preserved every bundled file',flush=True)
    for n in ['.private','local-admin.txt','data']:
        require(not (project/n).exists(),n)
    require(not any(p.suffix in {'.db','.sqlite','.key','.pem','.p12'} for p in clean.rglob('*')),'Runtime data remnants')
    print('PASS clean desktop demo, no account database, credentials or original signing material after shutdown',flush=True)
    shutil.rmtree(clean)
    assemble(out)
    require(digest(out.read_bytes())==tested_digest,'Packaged inputs changed after extraction')
    print('PASS independently reassembled the byte-identical desktop archive after testing',flush=True)
    if final.exists() and digest(final.read_bytes())!=digest(out.read_bytes()):
        raise FileExistsError('An existing published desktop package differs. Use a new release filename.')
    os.replace(out,final)
    checksum=tmp/'checksum'
    checksum.write_text(digest(final.read_bytes())+'  '+final.name+'\n')
    os.replace(checksum,final.with_suffix('.zip.sha256'))
print('PASS',final.name,final.stat().st_size,flush=True)
