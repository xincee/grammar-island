"""Build and exercise the closed-source local kit. Never package runtime data."""
from pathlib import Path, PurePosixPath
import json, os, re, subprocess, tempfile, zipfile

ROOT=Path(__file__).resolve().parent
FILES="""
assets android android-qa chrome-audio.cjs build-preview.sh build-classroom.py pack-local.py pack-web.py release-local.py
bay-test.cjs bay-ui.cjs draft-test.cjs draft-ui.cjs tutor-ui.cjs insights-test.mjs insights-ui.cjs faculty-tests.mjs lens-test.cjs mi-test.cjs reader-test.cjs echo-test.cjs trail-test.cjs guest-move-test.cjs full-profile.cjs upgrade-test.cjs
film-cut.py film-voices.py film-narration.py film-board.css film-test.cjs
render-bay.py render-readings.py render-rescue.py render-lessons.cjs video-index.cjs voice-track.cjs render-lessons.py
offline-tests/node_modules/playwright offline-tests/node_modules/playwright-core
Dockerfile .dockerignore .gitignore compose.yaml package.json package-lock.json
server.mjs operations.mjs insights.mjs faculty.mjs assignments.mjs work-feedback.mjs database-write.mjs backup.mjs arena.mjs community.mjs teaching.mjs quiet-time.mjs schema-upgrade.mjs schema.sql snapshot.mjs
payments.mjs billing.mjs refunds.mjs portfolio.mjs crew.mjs schools.mjs seed.json
coach-test.cjs lesson-set-test.mjs lesson-set-ui.mjs lesson-resume-test.cjs day-voyage-test.cjs scene-test.cjs word-test.cjs transfer-test.cjs goals-test.cjs listen-test.cjs blocks-test.cjs mix-test.cjs mission-test.cjs recall-test.cjs pocket-test.cjs field-test.cjs review-desk-test.cjs repair-test.cjs voice-test.cjs pair-test.cjs finder-test.cjs replies-test.cjs practice-online-test.cjs practice-check.cjs relay-test.cjs
continuity-test.mjs billing-test.mjs billing-ui.mjs community-test.mjs community-ui.mjs teaching-test.mjs teaching-ui.mjs quiet-test.mjs quiet-ui.mjs start-test.mjs start-ui.mjs order-volume-test.mjs assignment-test.mjs assignment-ui.mjs feedback-test.mjs classwork-scale.mjs service-upgrade-test.mjs connect-test.mjs storage-test.mjs test-local.cjs verify-container.sh local-preview.mjs
启动鹿鸣学语.command 本地体验.md 开发验收.md README.md
""".split()
ALLOWED={'assets':{'.js','.json','.css','.html','.svg','.mp4','.m4a','.png'},
         'android':{'.java','.xml','.png'},'android-qa':{'.java','.xml','.js','.md','.cjs'}}
FORBIDDEN={'.private','data','local-admin.txt','.git','.ssh','releases'}
BANNED={'.p12','.key','.pem','.jks','.keystore','.sqlite','.db','.db-wal','.db-shm','.apk','.aab','.idsig'}

def require(ok,description):
    if not ok: raise ValueError(description)

def contents():
    for name in FILES:
        item=Path(name)
        require(item.resolve()==ROOT/item and item.exists(),'Missing or linked input '+name)
        for p in (sorted(item.rglob('*')) if item.is_dir() else [item]):
            require(not p.is_symlink(),'Link not permitted '+str(p))
            if p.is_dir() or p.name=='.DS_Store': continue
            require(p.is_file() and p.resolve()==ROOT/p,'Unexpected input '+str(p))
            require(not (set(p.parts)&FORBIDDEN) and not p.name.startswith('.env') and
                    p.suffix.lower() not in BANNED,'Private input excluded '+str(p))
            if name in ALLOWED: require(p.suffix in ALLOWED[name],'Unexpected type '+str(p))
            yield p

def check_image_inputs(folder):
    """Start Node from the files copied by the local Docker stage, without Docker or npm."""
    import shutil
    spec=(folder/'Dockerfile').read_text().split('FROM local AS service')[0]
    rules=[x.strip() for x in (folder/'.dockerignore').read_text().splitlines() if x.strip() and not x.startswith('#')]
    require(rules[0]=='*' and all(x.startswith('!') for x in rules[1:]),'Review local image allowlist')
    allowed={r[1:] for r in rules[1:]}
    require(not (allowed&FORBIDDEN) and not any('*' in r and r!='assets/**' for r in allowed),'Overbroad image input')
    with tempfile.TemporaryDirectory(prefix='luming-image-') as tmp:
        target=Path(tmp)
        for line in spec.splitlines():
            if not line.startswith('COPY '):continue
            sources=line.split()[1:]
            dest=sources.pop()
            for name in sources:
                require(name in allowed and Path(name).name==name,'Image input excluded '+name)
                src=folder/name
                if name=='assets':
                    require(dest=='./assets' and 'assets/**' in allowed,'Image requires all assets')
                    def clone(a,b):
                        try:os.link(a,b)
                        except OSError:shutil.copyfile(a,b)
                    shutil.copytree(src,target/'assets',copy_function=clone)
                else:
                    require(dest=='./' and src.is_file(),'Invalid service file '+name)
                    shutil.copyfile(src,target/name)
        subprocess.run(['node','--input-type=module','-e',"""
          import {fork} from 'node:child_process'
          import {once} from 'node:events'
          import {randomBytes} from 'node:crypto'
          import assert from 'node:assert/strict'
          const password=randomBytes(24).toString('hex')
          const client=fork('./server.mjs',[],{execArgv:[],env:{
            HOST:'127.0.0.1',PORT:'0',ADMIN_PASSWORD:password,TEST_PAY:'1'
          }})
          try{
            const [{port}]=await Promise.race([once(client,'message'),once(client,'exit').then(()=>{throw Error('Missing local image input')})])
            const url='http://127.0.0.1:'+port
            assert((await (await fetch(url+'/health')).json()).ok)
            let token=''
            async function api(op,fields={}){
              const result=await fetch(url+'/api',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({op,...fields})})
              assert.equal(result.status,200,op)
              return result.json()
            }
            token=(await api('login',{login:'admin',password})).token
            const config=await api('salesSettings')
            assert.equal(config.mode,'local')
            assert.equal(config.sales.enabled,false)
            assert.equal((await api('paymentBook')).count,0)
            for(const name of ['billing.js','billing.css','community.js','community.css','teaching.js','teaching.css','time-slots.js','quiet-time.js','quiet-time.css','start-map.js','start-cards.js','start-view.js','start-view.css','start-clips.js','start-voices.js','start-phrases.js','start-relay.js','start-relay.css','start-k0-0-1.m4a','lesson-resume.js','lesson-resume.css'])assert((await fetch(url+'/'+name)).ok)
            for(const name of ['community.mjs','teaching.mjs','teaching-test.mjs','quiet-time.mjs','quiet-test.mjs','quiet-ui.mjs','start-test.mjs','start-ui.mjs','lesson-resume-test.cjs','relay-test.cjs','billing.mjs','server.mjs','data/island.db','schema.sql'])assert(!(await fetch(url+'/'+name)).ok)
            console.log('PASS local Dockerfile inputs alone booted under host Node, signed test mode, sales paused and private routes closed')
          }finally{
            if(client.exitCode===null&&!client.signalCode){
              const stopped=once(client,'exit')
              client.kill()
              await stopped
            }
          }
        """],cwd=target,check=True,timeout=35)

def check_extracted(folder):
    check_image_inputs(folder)
    def run(*args):subprocess.run(['node',*args],cwd=folder,check=True)
    for name in ['bay-test.cjs','bay-ui.cjs','draft-test.cjs','draft-ui.cjs','tutor-ui.cjs','insights-test.mjs','insights-ui.cjs','lens-test.cjs','mi-test.cjs','reader-test.cjs','echo-test.cjs','trail-test.cjs','guest-move-test.cjs','android-qa/probe-test.cjs']:
        run(name)
    run('voice-track.cjs','--check')
    run('video-index.cjs','--check')
    run('film-test.cjs')
    run('connect-test.mjs')
    run('storage-test.mjs')
    run('coach-test.cjs')
    run('lesson-set-test.mjs','--browser')
    run('assignment-test.mjs','--browser','--scale')
    run('billing-test.mjs','--browser')
    run('community-test.mjs','--browser')
    run('teaching-test.mjs','--browser')
    run('quiet-test.mjs','--browser')
    run('start-test.mjs','--browser')
    run('relay-test.cjs')
    run('lesson-resume-test.cjs')
    run('day-voyage-test.cjs')
    for area in ['scene','word','transfer','blocks','listen','goals','mix','mission','replies','recall','pocket','field','review-desk','repair','voice','pair','finder']:
        run(area+'-test.cjs','--browser')
    run('practice-online-test.cjs')
    run('order-volume-test.mjs')
    run('continuity-test.mjs','--browser')
    run('--input-type=module','-e',"""
      import {startPreview} from './local-preview.mjs'
      import assert from 'node:assert/strict'
      const server=await startPreview(0)
      try{
        const {address,port}=server.address()
        assert.equal(address,'127.0.0.1')
        const url='http://'+address+':'+port
        assert.match(await (await fetch(url)).text(),/鹿鸣学语/)
        assert((await (await fetch(url+'/health')).json()).ok)
        for(const name of ['teaching.js','teaching.css','time-slots.js','quiet-time.js','quiet-time.css','start-map.js','start-cards.js','start-view.js','start-view.css','start-clips.js','start-voices.js','start-phrases.js','start-relay.js','start-relay.css','start-k0-0-1.m4a','lesson-resume.js','lesson-resume.css'])assert((await fetch(url+'/'+name)).ok)
        for(const name of ['server.mjs','teaching.mjs','teaching-test.mjs','quiet-time.mjs','quiet-test.mjs','quiet-ui.mjs','start-test.mjs','start-ui.mjs','lesson-resume-test.cjs','relay-test.cjs','local-admin.txt','data/island.db','.private/password','android-qa/probe.js','package.json']){
          const res=await fetch(url+'/'+name)
          assert(!res.ok,'Private resource accessible '+name)
        }
        console.log('PASS loopback preview, landing page, health, private service files not exposed')
      }finally{server.close()}
    """)
    run('test-local.cjs')

def build():
    os.chdir(ROOT)
    os.umask(0o077)
    version=json.loads(Path('package.json').read_text())['version']
    require(re.fullmatch(r'\d+\.\d+\.\d+-preview',version),'Only local preview builds are supported')
    target=Path(os.environ.get('RELEASE_OUT',ROOT/'releases'))/('LumingXueyu-'+version.split('-')[0]+'-local-private.zip')
    target.parent.mkdir(exist_ok=True,parents=True)
    with tempfile.TemporaryDirectory(dir=target.parent,prefix='.private-kit.') as scratch:
        folder=Path(scratch)/'extracted'
        tmp=Path(scratch)/target.name
        with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED) as z:
            for p in contents():z.write(p)
        with zipfile.ZipFile(tmp) as z:
            require(z.testzip() is None,'Archive integrity error')
            require(z.getinfo('启动鹿鸣学语.command').external_attr>>16 & 0o100,'Launcher must be executable')
            require(len(set(z.namelist()))==len(z.namelist()),'Duplicate path')
            for path in z.namelist():
                p=PurePosixPath(path)
                require(not p.is_absolute() and '..' not in p.parts,'Unsafe path')
            z.extractall(folder)
        check_extracted(folder)
        tmp.chmod(0o600)
        tmp.replace(target)
        print('PASS private kit from clean extraction')
if __name__=='__main__':build()
