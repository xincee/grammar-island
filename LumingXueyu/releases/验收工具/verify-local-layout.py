"""Verify the Docker build inputs and run a host-side smoke test without an engine."""
import hashlib,json,os,secrets,shutil,subprocess,tempfile,zipfile
from pathlib import Path
release=Path(__file__).resolve().parents[1]
v=json.loads((release.parent/'package.json').read_text())['version'].split('-')[0]
manifest=json.loads((release/f'release-{v}.json').read_text())
file=release/f'LumingXueyu-{v}-local-private.zip'
assert hashlib.sha256(file.read_bytes()).hexdigest()==manifest['sha256'][file.name]
os.umask(0o077)
with tempfile.TemporaryDirectory(prefix='luming-offline-layout-') as folder,zipfile.ZipFile(file) as kit:
    base=Path(folder)
    app=base/'srv'
    app.mkdir()
    docker=kit.read('Dockerfile').decode()
    allowed=set(x[1:] for x in kit.read('.dockerignore').decode().splitlines() if x.startswith('!'))
    assert kit.read('.dockerignore').splitlines()[0]==b'*'
    copies=[line.split()[1:-1] for line in docker.split('FROM local AS service')[0].splitlines() if line.startswith('COPY ')]
    got=set(x for group in copies for x in group)
    assert not (got-allowed)
    assert {'quiet-time.mjs','teaching.mjs','community.mjs','billing.mjs','schema-upgrade.mjs','schema.sql','server.mjs','assets'}<=got
    assert 'assets/**' in allowed and 'USER node' in docker and 'WORKDIR /srv' in docker
    assert all('/' not in item and item not in ('.','..') for item in got)
    for member in kit.namelist():
        if member not in got and not member.startswith('assets/'):continue
        assert '..' not in Path(member).parts and not Path(member).is_absolute()
        kit.extract(member,app)
    assert {f.name for f in app.iterdir()}==got
    assert len(list((app/'assets').glob('*')))==manifest['learnerAssets']
    data=app/'data'
    data.mkdir()
    (base/'compose.yaml').write_bytes(kit.read('compose.yaml'))
    env={'PATH':os.environ['PATH'],'HOME':os.environ['HOME'],'ADMIN_PASSWORD':secrets.token_hex(24),'MODEL_ENDPOINTS':'','TEST_PAY':'1','LOCAL_PORT':'0'}
    if shutil.which('docker'):
        for target in ['service','local']:
            conf=json.loads(subprocess.check_output(['docker','compose','--env-file','/dev/null','-p','luming-check','-f','compose.yaml','config','--format','json'],env={**env,'BUILD_TARGET':target},cwd=base,timeout=12))
            service=conf['services']['island']
            assert service['build']['target']==target
            assert service['ports'][0]['host_ip']=='127.0.0.1'
            assert service['cap_drop']==['ALL'] and service['read_only']
            assert service['security_opt']==['no-new-privileges:true']
            assert service['volumes'][0]['target']=='/srv/data'
            assert service['environment']['MODEL_ENDPOINTS']==''
        print('PASS Compose validation for both build targets, loopback ports, read-only root and isolated database mount',flush=True)
    else:
        print('SKIP Docker Compose config check, CLI not installed')
    print('PASS exact private archive deployment allowlist',len(got)-1,'top-level files and',manifest['learnerAssets'],'assets',flush=True)
    for f in app.rglob('*'):
        if f.is_file(): f.chmod(0o400)
    (app/'assets').chmod(0o500)
    app.chmod(0o500)
    try:
        subprocess.run(['node','--input-type=module','-e',"""
import {fork} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
const env={HOST:'127.0.0.1',PORT:'0',TEST_PAY:'1',ADMIN_PASSWORD:process.env.ADMIN_PASSWORD,DATA:process.cwd()+'/data'}
const fixed=readdirSync('.')
for(let phase=1;phase<=2;phase++){
  const srv=fork('./server.mjs',[],{env,execArgv:[]})
  try{
    const [addr]=await Promise.race([once(srv,'message'),once(srv,'exit').then(()=>{throw Error('service failed')})])
    const url='http://127.0.0.1:'+addr.port
    const api=async(op,params={},token='')=>{
      const r=await fetch(url+'/api',{method:'POST',body:JSON.stringify({op,...params}),headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})}})
      assert.equal(r.status,200,op)
      return r.json()
    }
    assert.equal((await (await fetch(url+'/health')).json()).ok,true)
    for(const file of ['index.html','app.js','teaching.js','teaching.css','quiet-time.js','quiet-time.css','time-slots.js','start-map.js','start-cards.js','start-view.js','start-view.css'])assert((await fetch(url+'/'+file)).ok,file)
    for(const file of ['server.mjs','schema.sql','teaching.mjs','quiet-time.mjs','quiet-test.mjs','quiet-ui.mjs','start-test.mjs','start-ui.mjs','data/island.db','backup.mjs','local-admin.txt'])assert(!(await fetch(url+'/'+file)).ok,file)
    const password=env.ADMIN_PASSWORD
    const admin=await api('login',{login:'admin',password})
    assert.equal(admin.user.role,'admin')
    if(phase===1){
      await api('register',{login:'classroom_qa',password,role:'student',minor:false,accept:true})
      await api('register',{login:'hours_qa',password,role:'student',minor:true,accept:true})
      const scope='platform'
      const {version}=await api('quietSettings',{scope},admin.token)
      const data={scope,version,rules:[{days:[1,2,3,4,5,6,7],from:0,until:1440,features:['mic','tutor']}]}
      const {proof}=await api('quietPreview',data,admin.token)
      await api('saveQuietHours',{...data,proof},admin.token)
    }
    const kid=await api('login',{login:'hours_qa',password})
    const calendar=await api('myQuietHours',{},kid.token)
    assert.deepEqual(calendar.spans,{arena:[],mic:[[0,10080]],tutor:[[0,10080]]})
    assert.equal((await api('aiPermissions',{},kid.token)).tutor.quiet,true)
    const user=await api('login',{login:'classroom_qa',password})
    assert.equal(user.user.role,'student')
    assert.deepEqual(readdirSync('.'),fixed)
    const db=new DatabaseSync('data/island.db',{readOnly:true})
    try{
      assert.equal(db.prepare('PRAGMA user_version').get().user_version,17)
      assert.equal(db.prepare('SELECT COUNT(*) n FROM work_followups').get().n,0)
      assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
    }finally{db.close()}
  }finally{
    if(srv.exitCode===null&&srv.signalCode===null){const end=once(srv,'exit');srv.kill();await end}
  }
}
console.log('PASS isolated read-only application layout, health checks, browser assets, private-file refusal, v17 restart, account and quiet hours persistence on host Node')
"""],cwd=app,env=env,timeout=45,check=True)
    finally:
        app.chmod(0o700)
        (app/'assets').chmod(0o700)
print('Host-side check only. No Docker engine, container, student database, external endpoint or payment was used.')

