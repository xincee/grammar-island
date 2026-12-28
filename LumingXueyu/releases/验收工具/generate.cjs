// Build a local, offline entry point. No secrets, account data or service configuration are read.
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const {createHash} = require('node:crypto')
const root = path.resolve(__dirname, '..')
const read = name => fs.readFileSync(path.join(root, name), 'utf8')
const asset = name => read('../assets/' + name + '.js')
const digest = name => createHash('sha256').update(fs.readFileSync(path.join(root, name))).digest('hex')
const version = JSON.parse(read('../package.json')).version.replace(/-preview$/, '')
assert.match(version,/^1\.0\.\d+$/)
const release=JSON.parse(read('release-' + version + '.json'))
assert.equal(release.version,version+'-preview')
assert.equal(release.deviceRuntime,'emulator')
assert.equal(release.paidServices,'not called')
assert.equal(release.chromiumAudio,'virtual output')
const runId = '1' + version.split('.')[2]
assert.equal(release.emulatorReport,'qa/android-emulator-'+runId+'.json')
const device=JSON.parse(read(release.emulatorReport))
assert.ok(device.passed&&device.kind==='emulator'&&device.api>=26&&device.width>0&&device.height>0)
assert.equal(device.version,version)
assert.equal(device.apk,'LumingXueyu-'+version+'-device-check.apk')
assert.equal(device.sha256,release.sha256[device.apk])
assert.match(device.webView,/^\d+(\.\d+){2,4}$/)
const emulator='Android API '+device.api+' 模拟器，WebView '+device.webView+'，窗口 '+device.width+' × '+device.height
const verify = read('verify'+runId+'.log')
const clean = read('qa/clean-build-'+runId+'.log')
const kit = 'LumingXueyu-' + version + '-local-private.zip'
const apk = 'LumingXueyu-' + release.version + '.apk'
const share = '可分享/'+version+'/'
const keys = Object.keys(release.sha256)
assert.equal(keys.length,3)
for (const file of keys) {
  assert.equal(path.basename(file),file)
  assert.equal(digest(file),release.sha256[file],file)
}
assert.deepEqual(fs.readdirSync(path.join(root,share)).filter(n=>n!=='.DS_Store'),[apk])
assert.equal(digest(share+apk),release.sha256[apk])
assert.ok(verify.includes('PASS service and learner parity, staged checksums and APK-only sharing folder'))
assert.ok(verify.includes('PASS guest transfer '+release.guestTransferTestedFrom+' to '+apk))
assert.ok(verify.includes('PASS all 133 contextual tasks') && verify.includes('PASS 66 reading units, 706'))
assert.ok(verify.includes('PASS 281 route sentence checks'))
assert.deepEqual(release.serviceUpgradesTestedFrom,['1.0.35','1.0.37','1.0.39','1.0.40','1.0.41','1.0.42','1.0.43','1.0.44','1.0.45'])
for(const expected of [
  'PASS voyage · one planned lesson',
  'PASS voyage · stable random order',
  'PASS voyage · all five routes, 342 course/route pairs, 1236 tappable role explanations',
  'PASS voyage · 179 contextual pronoun retries',
  'PASS voyage · multi-card reset, Spanish local playback',
  'PASS 1.0.45 service database v17 opened without migration',
  'PASS 1.0.44 service database v17 opened without migration',
  'PASS independent v17 restore invalidated prior sessions',
  'PASS notification retry and delayed inbox response',
  'PASS manual plan · the modal controls',
  'PASS relay · 120 recordings',
  'PASS relay · all 120 file URLs',
  'PASS resume · first and second prompts',
  'PASS resume · stale tab',
  'PASS 1.0.43 service database v16 upgraded with verified pre-upgrade backup',
  'PASS independent v16 restore invalidated prior sessions',
  'PASS v16 saved family and platform calendars survive upgrade',
  'PASS 120 original paired examples',
  'PASS 6480 complete course paths and 69120 prefixes',
  'PASS same-account sessions, version conflict',
  'PASS 47-table recovery, malformed placement refused',
  'PASS first lesson, uncertain choice',
  'PASS five viewport widths, keyboard, stale account/route/day/plan guards',
  'PASS offline attempts on independent clients converge',
  'PASS 1.0.42 service database v15 upgraded with verified pre-upgrade backup',
  'PASS independent v15 restore invalidated prior sessions',
  'PASS v15 targeted practice, frozen question and family defaults retained on upgrade',
  'PASS 30240 feature-minute comparisons',
  'PASS family membership isolation, admin-only platform scope',
  'PASS overlapping guardians, platform additions, stale previews',
  'PASS live minor match stops at the configured minute',
  'PASS immediate queue eviction, independent mic and keyboard grants',
  'PASS reconnecting after a whole quiet period',
  'PASS real family UI two children, draft editing',
  'PASS platform and child calendars, private merged week',
  'PASS synthetic local microphone and dictation stop',
  'PASS recovered 47 tables with restrictions intact',
  'PASS unbinding, relinking, account erasure',
  'PASS 1.0.41 service database v14 upgraded with verified pre-upgrade backup',
  'PASS independent v14 restore invalidated prior sessions',
  'PASS v14 suspended play, pending appeal, original assignment question and grade preserved on upgrade',
  'PASS teacher-only review, first-choice totals',
  'PASS plain-language subject vs pronoun case',
  'PASS teacher preview blocks stale recipients',
  'PASS teaching UI 320–1280px',
  'PASS 500-student targeted follow-up',
  'PASS assigned corrections stay private',
  'PASS withdrawal of school authorization keeps personal history',
  'PASS teaching review respects frozen extensions',
  'PASS immutable follow-up linkage survives recovery',
  'PASS 1.0.40 service database v13 upgraded with verified pre-upgrade backup',
  'PASS independent v13 restore invalidated prior sessions',
  'PASS v13 frozen checkout and prior report were preserved without retroactive restriction',
  'PASS human-only measures, case rollback, contact filtering',
  'PASS five-round real fixture, interrupted duel closed',
  'PASS independent appeals, double submit and review race',
  'PASS minor match-only reporting, preset appeals',
  'PASS social inbox pagination, erasure ownership',
  'PASS social policy changed in another window',
  'PASS browser notice to appeal to independent lift',
  'PASS five viewport widths 320–1280, preset-only minor appeal',
  'PASS thirty-day private appeal deadline',
  'PASS 1.0.39 service database v12 upgraded with verified pre-upgrade backup',
  'PASS pre-13 payment history preserved, no retroactive expiry',
  'PASS 10000 synthetic orders across 500 owners, 1000 due',
  'PASS single closure per overdue order, two cancellations for one receipt',
  'PASS 47-table recovery comparison, immutable terms',
  'PASS concurrent purchases converged on one frozen order',
  'PASS browser period editor, no child checkout, lost order reply',
  'PASS browser suffix search and approval by finance, refund revocation',
  'PASS legacy rollback refuses new order semantics',
  'PASS local Dockerfile inputs alone booted under host Node',
  'PASS 72 illustrated lessons, 27613 frames',
  'PASS 288 offline chapter seeks across 72 lessons',
  'PASS signed payload read '+release.sha256[apk],
  'self-rating, teach-back, missed questions, slow film chapter and resume',
  'PASS previous single-question lesson upgraded to a saved set',
  'PASS 1.0.37 service database v11 upgraded with verified pre-upgrade backup',
  'PASS 401 bilingual playable corrections',
  'PASS offline personal sets in two languages',
  'PASS independent self-assessment sync',
  'PASS active set and quiz close on withdrawal without awarding points',
  'PASS two simultaneous learner sessions',
  'PASS approved sets, version-bound publication',
  'PASS author and reviewer screens',
  'PASS 1.0.35 service database v10 upgraded with verified pre-upgrade backup',
  'PASS teacher viewed an actual answer',
  'PASS offline route changed, reconnected and refreshed',
  'PASS offline entry, 23 malformed endpoints rejected before any requests',
  'PASS stale login, registration and recovery forms blocked',
  'PASS anonymous service check returns only the compatibility marker',
  'PASS in-memory SQLite page quota reached with code 13',
  'PASS failed first session, device, namespace',
  'PASS write failure preserved unsynced profile',
  'PASS 500 licenses, 10 topics, 10000 individualized deliveries',
  'PASS 320px 500-student class'
])assert.ok(verify.includes(expected),expected)
assert.ok(read('qa/class-test.log').includes('PASS real teacher response reached one learner'))
assert.ok(read('qa/class-test.log').includes('PASS classroom age preview separated'))
assert.ok(read('qa/class-test.log').includes('PASS reviewed four-question demo'))
const evidence=read('qa/apk-service-'+runId+'.log')
assert.ok(evidence.includes('PASS APK offline revocation check erased a simulated take'))
assert.ok(evidence.includes('PASS APK HTTPS family quiet hours'))
assert.ok(read('qa/class-test.log').includes('PASS family quiet hours remain independent'))
assert.ok(evidence.includes('PASS APK offline route check, local resume, private answer review on another HTTPS session'))
const journey=read('qa/start-upgrade-'+runId+'.log')
for(const prior of ['1.0.43','1.0.44','1.0.45'])assert.ok(journey.includes('PASS real '+prior+' and '+version+' assets'))
assert.ok(evidence.includes('PASS APK manual daily order survives closing the picker'))
assert.ok(evidence.includes('PASS APK second HTTPS session replays placement speech'))
for(const view of ['relay-play','relay-reveal','resume-home','resume-tiles','voyage-plan','voyage-fix','voyage-explain']){
  const file=fs.readFileSync(path.join(root,'qa/'+view+'.png'))
  assert.equal(file.subarray(1,4).toString(),'PNG')
  assert.deepEqual([file.readUInt32BE(16),file.readUInt32BE(20)],[390,844])
}
assert.ok(journey.includes('PASS tested learner SHA-256 '+release.sha256[apk]))
const scale=read('qa/start-scale-'+runId+'.log')
assert.ok(scale.includes('PASS 500 synthetic accounts, 500 concurrent revision conflicts'))
assert.ok(scale.includes('PASS 7500 restored receipts checked'))
assert.ok(read('qa/quiet-interactions-'+runId+'.log').includes('PASS forced colors, keyboard week disclosure'))
for(const view of ['intro','question','result','reason','roles','plan','history']){
  const file=fs.readFileSync(path.join(root,'qa/start-'+view+'.png'))
  assert.equal(file.subarray(1,4).toString(),'PNG')
  assert.deepEqual([file.readUInt32BE(16),file.readUInt32BE(20)],[390,844])
}
const calendarLog=read('qa/quiet-volume-'+runId+'.log')
assert.ok(calendarLog.includes('PASS 500 synthetic children, 1000 family calendars, 8000 weekly rules'))
assert.ok(calendarLog.includes('PASS restored 1001 calendar rows, zero prior sessions'))
for(const view of ['child','family','preview','platform','edit','paused']){
  const file=fs.readFileSync(path.join(root,'qa/quiet-'+view+'.png'))
  assert.equal(file.subarray(1,4).toString(),'PNG')
  assert.deepEqual([file.readUInt32BE(16),file.readUInt32BE(20)],[390,844])
}
assert.ok(evidence.includes('PASS APK teacher distribution over HTTPS, classroom board'))
assert.ok(read('qa/class-test.log').includes('PASS live classroom board, private re-entry'))
assert.ok(evidence.includes('PASS APK two HTTPS learner sessions, private appeal'))
assert.ok(read('qa/class-test.log').includes('PASS four-role match report, private learner appeal'))
assert.ok(read('qa/class-test.log').includes('PASS isolated test directory'))
for(const view of ["list","analysis","board","cast","answer","roles","preview","cohort"]){
  const file=fs.readFileSync(path.join(root,'qa/teaching-'+view+'.png'))
  assert.equal(file.subarray(1,4).toString(),'PNG')
  assert.deepEqual([file.readUInt32BE(16),file.readUInt32BE(20)],view==='cast'?[1280,720]:[390,844])
}
const socialLog=read('qa/social-volume-'+runId+'.log')
assert.ok(socialLog.includes('PASS 10000 synthetic social notices and appeals across 500 accounts'))
assert.ok(socialLog.includes('PASS 1500 pending appeals across 150 pages, no missing or duplicate entries'))
for(const view of ['inbox','settings','finding','notice','minor','review','progress','result']){
  const file=fs.readFileSync(path.join(root,'qa/safety-'+view+'.png'))
  assert.equal(file.subarray(1,4).toString(),'PNG')
  assert.equal(file.readUInt32BE(16),390)
  assert.equal(file.readUInt32BE(20),844)
}
assert.ok(evidence.includes('PASS signed learner payload over loopback HTTPS'))
assert.ok(evidence.includes('PASS APK offline plan change reconnected and synced'))
assert.ok(evidence.includes('PASS APK child shares rights without checkout, 365-day family quote'))
assert.ok(read('qa/class-test.log').includes('PASS guided 90-day quote, pending count, cancel'))
for(const view of ['quote','pending','manager','expired','underage']){
  const file=fs.readFileSync(path.join(root,'qa/billing-'+view+'.png'))
  assert.equal(file.subarray(1,4).toString(),'PNG')
  assert.equal(file.readUInt32BE(16),390)
  assert.equal(file.readUInt32BE(20),844)
}
assert.ok(evidence.includes('PASS APK private offline set and self-rating'))
assert.ok(evidence.includes('PASS APK offline film mistake synced once, answer heard on second device'))
assert.ok(evidence.includes('PASS temporary TLS key'))
assert.ok(evidence.includes('PASS learner APK SHA-256 '+release.sha256[apk]))
assert.ok(verify.includes('Verified using v2 scheme (APK Signature Scheme v2): true') && verify.includes('Verified using v3 scheme (APK Signature Scheme v3): true'))
assert.ok(clean.includes('PASS closed source extraction rebuilt both APKs.'))
for(const file of keys) assert.ok(clean.includes('PASS verified '+file+'\n'))
const previewEntries = clean.match(/PASS preview payload matches all (\d+) entries/)[1]
const checkEntries = clean.match(/PASS check payload matches all (\d+) entries/)[1]
const mediaLog=read('qa/media-'+runId+'.log')
const filmLog=read('qa/film-apk-'+runId+'.log')
assert.ok(mediaLog.includes('学员 APK SHA-256 '+release.sha256[apk]))
assert.ok(mediaLog.includes('PASS 全部 3031 个音频与 72 个视频均可完整解码。'))
assert.ok(mediaLog.includes('共 27613 帧'))
assert.ok(mediaLog.includes('AAC 分段间隔不恒定的影片 0 支'))
assert.ok(filmLog.includes('PASS signed payload read '+release.sha256[apk]))
assert.ok(filmLog.includes('PASS 288 offline chapter seeks across 72 lessons'))
const film=vm.runInNewContext(asset('video-index')+';({steps:lessonChapters[100],info:filmDetails[100]})')
const lesson=require('../../assets/curriculum.js').find(x=>x.id===100).v
const cues=require('../../assets/film-cues.js')[100]
const sample=require('../../assets/lens-notes.js')[100].rows[1]
assert.equal(film.info.video,digest('../assets/100.mp4'))
assert.equal(film.info.reply,digest('../assets/reply-100.m4a'))
assert.equal(film.info.line,lesson[4].replace('___',lesson[5]))
const demo={steps:film.steps,question:lesson[4],options:lesson.slice(5,8).sort(),answer:lesson[5],why:lesson[8],
  notes:[[cues[0],cues[1]],sample.slice(0,2),[lesson[4],cues[2]],[film.info.line,cues[3]]]}
const art=vm.runInNewContext(asset('harbor-art')+'\n'+asset('harbor').split('function skiffCast')[0]+'\n;({logo:compassLogo(),island:HarborArt.banner(0),skiff:HarborArt.skiff()})')
const cast=vm.runInNewContext(asset('actors')+'\n;characterArt')
const clips=vm.runInNewContext(asset('echo-clips')+'\n;EchoClips')
const sceneLines=asset('echo-scenes').split('\n')
const rounds=[
  [0,'上学路上','英语','en','walks 说的是平时走路上学。is walking 说的是此刻，他正走在上学路上。'],
  [1,'下棋的爱好','英语','en','often 是“经常”。要介绍爱好，用 He often plays chess. 如果只说眼前这盘棋，才用 is playing。'],
  [519,'找座位','西班牙语','es','sesenta 是 60，setenta 是 70。留心中间的音节，听到 se 还是 te？']
].map(([id,title,language,lang,why])=>{
  const row=sceneLines.find(l=>l.trimStart().startsWith(id+':['))
  const [prompt,answer,other]=JSON.parse(row.slice(row.indexOf('['),row.lastIndexOf(']')+1))
  const sounds=[0,1].map(i=>{
    const name='echo-'+id+'-0c0-'+i+'.m4a'
    const {text,digest:hash,levels}=clips[name]
    assert.equal(digest('../assets/'+name),hash)
    return {file:'../assets/'+name,text,levels}
  })
  assert.deepEqual(sounds.map(s=>s.text).sort(),[answer,other].sort())
  return {title,language,lang,why,prompt,answer,sounds}
})
const gallery=[
  ['voyage-plan','今日航线','首页 → 今日航线 → 调整计划','今天想先学哪一课？','点「调整计划」，选每天几课。手动选课时可以搜索和换顺序。每天只想学一课也可以，学完就能跟俊毅靠岸。','俊毅在海边读书，今日航线列出了计划里的三堂课和学习进度'],
  ['voyage-fix','听音拼句','人称代词 → 换个句子练，再拼一句','开头对了，后面怎么改？','先点慢速听一遍。They are 已经放对了，点「保留前 2 个词」就能接着试。今天是否过关看下方说明。','老米老师的波形播放器，绿色词块是正确开头，标出的第三个词需要调整'],
  ['voyage-explain','回想例句','今日学习卡 → 回想今天的例句','看见了它们，该用 they 还是 them？','先看中文，试着说出来。翻面点 They，看看原句说的是谁。换成 I can see ___. 时，「它们」成了被看见的对象。自己试答不计分。','俊毅的学习卡先解释代词的主格，再请学生在不同句子里试一试'],
  ['lens-she','看懂主语','更多 → 句子放大镜','主语和主格有什么区别？','主语是句子里的角色，主格是代词做主语时的写法。点「互换角色」，看看 she 什么时候变成 her。','丹妮看见俊毅，例句 She sees him. 下方用颜色标出主语、动词和宾语。'],
  ['film-quiz','视频选词','全部课程 → 人称代词 → 看视频讲解','米娅和我一起学习，该用哪个词？','先听老米老师读 We are friends.，再跟着说一遍。视频会在解析前停下来。帮俊毅选词，答对后可以只听完整的这一句。全部 72 堂内置英语课都可以这样练。','视频在选词处暂停，俊毅等你从 Our、Us 和 We 中选出合适的词。'],
  ['coach-assemble','教教俊毅','我的进度 → 教俊毅改句子','俊毅说错了，你会怎么教他？','读一读 He don’t like tea. 想想 he 后面要用哪个词，再把正确句子拼给俊毅看。听一遍示范，用过提示也可以重新独立完成。','俊毅把 doesn’t 说成了 don’t。第一个词 He 已经放好，剩下三个词块等你排列。'],
  ['coach-filter','我的自评','全部课程 → 自评','会选答案，也能把理由说清吗？','选最符合自己感受的标记。点「没看懂」集中找出还要再学的课，也可以在学习设置里选「优先复习」。自评只给自己看。','小学路线的全部课程页，筛选出标记为没看懂的一般现在时。'],
  ['set-questions','出一道题','全部课程 → ＋ 自定义语法','我看见海豹，应该用 I 还是 me？','填入示例课「谁在做这件事？」，点「题组」查看四个不同的情境。试做不计分。保存后可整组练习，也能单独重做那道错题。','自建题组含四题。第一题用 I、Me 和 My 三个选项区分主语和主格。'],
  ['mi-turn','老米跟读','更多 → 老米老师 · 跟读屋','听一遍，自己读，再听一遍','点「挑一句练」，用课名、英文或中文找句子。展开「分组读 · 看中文」，再点「轮流读 · 不录音」。老米会先慢读，留出时间让你读，再放一遍原速示范。','老米老师的跟读屋。例句 My puppy loves milk. 下方可以慢听、轮流读或自己挑句。'],
  ['read-playing','听读短文','更多 → 海岛听读馆','一句没听清，就让它再读一次','在 66 篇分龄短文里选一篇。先关掉文字听一遍，再看双语原文。挑一句听写单词，或跟老米老师练发音。','海岛听读馆正在播放小学短文《新朋友和他的狗》的第 3 句。'],
  ['edit-menu','改一封信','更多 → 章意老师的编辑室','帮章意老师给海岛小报校对','选一封读者来信，找出三处错误，再用新句子试试看。也可以写下自己的句子，在本机检查常见问题。','来信编辑室的小学路线，有俊毅的合照、贝壳小摊和周末游泳队三封信。'],
  ['trail-month','回看足迹','我的进度 → 学习足迹','今天练了什么，明天接着学什么？','点日历里的一天，查看练过的项目。从下方建议接着练。图中的日期和进度来自测试档案。','28 天的学习日历示例，下方按语法、找词、听力、对话、阅读和写作列出近七天的进度。']
].map(([id,label,route,title,body,alt])=>({file:'qa/'+id+'.png',label,route,title,body,alt}))
for (const f of [...gallery.map(g=>g.file),'听声选句试音.m4a','听读馆五条路线试音.m4a','../assets/index.html','../本地体验.md']) assert.ok(fs.statSync(path.join(root,f)).size>0)
const results=verify.split(/\r?\n/).filter(s=>s.startsWith('PASS '))
// Attach each example to this release's checks. Do not carry results forward
// from an older package or treat a local integration as a production sign-off.
const coverage=[
  ['课程和智能复习','从「今日航线」手排一堂人称代词。完成拼句后翻开学习卡，点 They，换个句子再试。自评后可打开优先复习。',
    '检查了五条路线、1,236 处词组讲解、计划排序和纠错。答错可保留拼对的开头，回想不重复发奖励，也不改变复习日期。',
    '各年龄路线的难度、讲法、干扰项和答案还需要教研逐课复核。',
    ['voyage · one planned lesson','voyage · all five routes','voyage · 179 contextual pronoun','voyage · the third review','lesson set parsing, stable question labels','fast ratings, priority review','first video miss, next day review']],
  ['海岛角色和影音','看一节微课，跳到「自己选」，答错再试。跟老米老师慢读，退出后从上次位置接着看。',
    '核对 72 堂视频的内容与章节，测试了慢放、暂停和答后示范。播放通过虚拟音频设备。',
    '在实体手机上确认画面、外放、蓝牙切换和录音质量。发行前另核对配音和素材许可。',
    ['72 illustrated lessons, 27613 frames','288 offline chapter seeks','voice, slow rate, caption toggle']],
  ['智能讲题和写作','先在编辑室尝试改句。需要验证模型授权时，在内部开发目录使用临时账号运行本地测试。',
    '验证本地模拟服务的讲题请求、额度、授权撤回、联系信息过滤和结构化作文建议。没有上传学生资料。',
    '正式模型的答复质量、口语效果、响应时间、成本与数据处理方式尚未验收。没有调用收费接口。',
    ['loopback AI routing, fallback','local structured essay suggestions','guardian queue removal, immediate revocation']],
  ['俊毅和海边家园','打开家园，看看俊毅的成长和摆件。家校演示中让学生毕业，再核对个人档案。',
    '验证领养、喂食、换装和重复购买。离校后保留宠物和家庭权益。明信片输出检查了文件结构和大小。',
    '仍需长期体验成长节奏、奖励平衡和不同机型的保存流程。',
    ['adoption, feeding, clothing','graduation, retained account, pet','postcard PNG dimensions']],
  ['举报和申诉','在「好友一起练」完成一局，再用阿乔的窗口提交举报。运营发出提醒后，由小岚申诉、管理员复核。',
    '验证提醒与限时暂停、申诉时限和回避机制，另测过并发操作、到期恢复和未成年账号的预设原因。',
    '上线前仍需安排复核值班、确认响应期限、制定记录保留规则并演练突发事件。',
    ['human-only measures, case rollback','independent appeals, double submit','minor match-only reporting','browser notice to appeal','thirty-day private appeal deadline']],
  ['好友和对战','用家校演示中的两个成年账号打一局好友练习。好友练习不计入赛季排名。',
    '验证好友确认与屏蔽、五题实时对局、丢失应答后的重试和赛季单次计分。无人匹配可转虚拟练习。',
    '仍需验证广域网延迟、集中并发和长期赛季公平性。',
    ['adult friend consent, privacy','live 5-round duel, dropped request','blocked pairing, cancel, 8-second virtual fallback']],
  ['作业讲评和定向巩固','让学生交一道错题。教师从「班级管理 → 作业讲评」查看实际首答，核对名单和换题，再返回原题看结果。',
    '覆盖投屏前检查、主语与主格示范、接收名单变化和 500 人分发。首答正确率只统计已交人数。',
    '仍需用真实手机、投影设备和课堂网络验收。课堂成效需要持续观察，单次答对不能证明长期掌握。',
    ['teacher-only review, first-choice totals','plain-language subject vs pronoun case','teacher preview blocks stale recipients','500-student targeted follow-up']],
  ['个人、家庭与学校','在家校演示撤回一个孩子的分享，再让学校办理毕业，观察另一个孩子和个人记录。',
    '测试双监护人权限、交接教师、离校解除授权。另用 500 个虚构学员检查分级派题。',
    '真实学校的批量入校、授权到期、交接和售后流程需要用获准的试点环境验证。',
    ['two guardians, sibling isolation','scoped faculty coverage, pagination','500 licenses, 10 topics']],
  ['账号和同步','用两个独立测试窗口登录，断线后修改学习计划，恢复连接，再让其中一个窗口退出。',
    '验证多端冲突、密码更新、单设备退出和备份恢复。恢复时检查 47 张业务表。',
    '生产网络、证书、持续可用性、备份保管和恢复时间还需要部署环境实测。',
    ['second device, stale conflict','device revocation, recovery','47-table recovery comparison']],
  ['会员和订单','打开「订单与退款」，给小岚生成一笔待付款订单，再取消。财务可审核原有的另一笔退款。',
    '测试了跨端重试、按原价查单、过期、取消和审核退款。10,000 笔历史测试订单对账无差异。',
    '仅本机签名模拟，手动续订。没有接入沙箱或实际收款，真实回执与退款仍待核对。',
    ['browser period editor, no child checkout','browser suffix search and approval by finance','10000 synthetic orders across 500 owners']],
  ['管理和运营','在「课程审核」查看四题稿件，由运营确认发布，再在学员端刷新课程。管理员可看收支趋势。',
    '验证编写与审核分离、下架后停止答题，以及窄屏查看和导出经营趋势。',
    '仍需用正式组织的权限分工核对审批、财务口径和审计流程。',
    ['author and reviewer screens','active set and quiz close on withdrawal','real admin trend controls at 320px']],
  ['分路线起点小测','在「更多」打开小测。给第一题勾选没把握，试试中途返回，再看解析和今天的建议。',
    '五条路线、120 道独立例题。检查 6,480 条分支、跨端合并和取消排课。另用 500 个虚构账号核对 7,500 份还原记录。',
    '需要教师审校，并用真实学习反馈验证选课建议。仍需在 Android 真机验证重启、跨日和弱网续答。',
    ['6480 complete course paths','first lesson, uncertain choice','offline attempts on independent clients converge','parent, teacher and admin summaries exclude personal placement attempts']],
  ['听后拼句和本机续学','试答一站，盖住解析，按老米的示范拼回原句。在正式课里放好两个词，退出后从首页接着拼。',
    '120 个示范与词块逐句对应。核对慢速、后台停止、同题顺序、跨日、档案切换和不重复计分。独立验收包也在 '+emulator+' 通过重载检查。',
    '仍需由教师审听。用不同品牌手机检查扬声器、耳机切换、后台回收和大字号。',
    ['relay · 120 recordings','relay · no early answers','relay · all 120 file URLs','resume · first and second prompts','resume · revealed questions','resume · route/age','resume · stale tab']],
  ['家庭休息时段','家长为小雨添加一段跨夜安排。到孩子端核对合并后的一周，再看看子木的安排。',
    '逐分钟核对三项功能。另用 500 个虚构孩子、1,000 份家庭设置和 8,000 条时段验证合并与恢复。试验只在本机进行。',
    '需用 Android 真机验证跨分钟时系统录音是否停止、离线识别能否及时取消，以及断网和切后台的行为。',
    ['30240 feature-minute comparisons','real family UI two children','reconnecting after a whole quiet period','synthetic local microphone and dictation stop']],
  ['隐私与未成年人保护','用虚构未成年账号查看权限。让家长撤回分享，在另一个测试窗口刷新，查看授权变化。',
    '验证家长授权版本、内容联系方式检查、个人导出和账号注销。未成年账号无选购入口。',
    '功能测试不等于合规审核。上线前还需独立安全检查、儿童隐私和内容审核，以及商店材料复核。',
    ['guardian AI and recording forms','invalid and duplicate questions, contact moderation','private export, empty targeted roster']]
].map(([title,tryIt,passed,pending,prefixes])=>({
  title,tryIt,passed,pending,
  records:prefixes.map(prefix=>{
    const index=results.findIndex(s=>s.startsWith('PASS '+prefix))
    assert.notEqual(index,-1,'No matching evidence for '+prefix)
    return [index+1,results[index].slice(5)]
  })
}))
const data={
  coverage:JSON.stringify(coverage).replaceAll('<','\\u003c'),
  ...art, seal:cast[4],fox:cast[1],id:runId,version, apk:share+apk, kit,emulator,
  size:(fs.statSync(path.join(root,apk)).size/1048576).toFixed(1),
  code:release.androidVersionCode, app:release.package, sha:release.sha256[apk],
  previewEntries,checkEntries, count:release.learnerAssets.toLocaleString('en'),
  prior:release.upgradedInChromium.map(v=>v.replace('-preview','')).join('、'),
  date: new Date(release.generated).toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai',dateStyle:'long'}),
  rounds:JSON.stringify(rounds).replaceAll('<','\\u003c'),
  demo:JSON.stringify(demo).replaceAll('<','\\u003c'),
  gallery:JSON.stringify(gallery).replaceAll('<','\\u003c'),
  css:read('验收工具/hub.css'), js:[asset('time-slots'),asset('start-map'),asset('start-cards'),asset('start-voices'),asset('start-phrases'),read('验收工具/hub.js'),read('验收工具/hub-quiet.js'),read('验收工具/hub-start.js')].join('\n;\n')
}
// Inline SVG paint servers share the document's ID namespace, even in closed details.
let sealCount=0
const html=read('验收工具/hub.template.html').replace(/@@(\w+)@@/g,(_,k)=>{
  assert.notEqual(data[k],undefined,'Unknown field '+k)
  if(k==='seal'){
    const gradient='junyi-shading-'+(++sealCount)
    return data[k].replaceAll('id="s"','id="'+gradient+'"').replaceAll('url(#s)','url(#'+gradient+')')
  }
  return data[k]
})
assert.ok(!html.includes('@@'))
const report=[
  '鹿鸣学语 '+release.version+' · 本机回归记录',
  '学员包 '+apk,
  'SHA-256  '+release.sha256[apk],
  '生成时间 '+release.generated,
  '',
  '本次打包输出共 '+results.length+' 条 PASS 记录。部分检查会在源码和解压后的目录各跑一次。',
  '这些记录含打包、升级、访客迁入、课堂、离线课程、账号和演示环境检查。请勿把记录条数当作独立用例数。',
  '独立验收包通过 '+emulator+' 的内置检查和重载续学。模拟器检查不代表实体手机结果。',
  '未执行 Android 真机检查，音频使用虚拟输出。订单、退款和模型使用本地测试环境。',
  '下方为打包脚本输出中以 PASS 开头的行，原顺序保留。重建、媒体解码、章节跳转、家校演示和 APK 回环连接记录另附。',
  '',...results,''
].join('\n')
assert.ok(!/\/Users\/|\/private\/var\/|Bearer |Authorization:|ADMIN_PASSWORD|\S+@\S+/.test(report))
const reportPath=path.join(root,'qa','review-'+runId+'.txt')
fs.writeFileSync(reportPath+'.tmp',report,{mode:0o600})
fs.renameSync(reportPath+'.tmp',reportPath)
const filename=path.join(root,'本机体验.html')
const recordData={...data,bytes:fs.statSync(path.join(root,apk)).size,script:read('验收工具/device.js')}
const recordPage=read('验收工具/device.template.html').replace(/@@(\w+)@@/g,(_,k)=>{
  assert.notEqual(recordData[k],undefined,'Unknown device form field '+k)
  return recordData[k]
})
assert.ok(!recordPage.includes('@@'))
const recordPath=path.join(root,'设备验收记录.html')
fs.writeFileSync(recordPath+'.tmp',recordPage,{mode:0o600})
fs.renameSync(recordPath+'.tmp',recordPath)
fs.writeFileSync(filename+'.tmp',html,{mode:0o600})
fs.renameSync(filename+'.tmp',filename)
console.log('PASS '+version+' generated offline hub after verifying release checksums, clean rebuild, share folder and media')
