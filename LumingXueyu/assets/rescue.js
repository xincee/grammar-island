const rescueChapters=[
 ['沙滩上的脚印','涨潮了！俊毅发现一只迷路的小海龟。它的家人在哪儿？读懂丹妮老师留下的线索。',
  ['岩石边','The turtles ___ beside the rock.',['is','are'],1,'turtles 指不止一只海龟，要用 are。','礁石地图','岩石旁有一串小脚印。俊毅沿着脚印找到了通往灯塔的小路。'],
  ['小船下','The little turtle ___ under the boat.',['is','are'],0,'这里只说一只小海龟，用 is。','船底来信','俊毅从小船下救出另一只海龟。它带来一张画着灯塔的纸条。']],
 ['灯塔里的暗号','雾越来越浓。灯塔里的老米老师想给海龟一家发信号。你来告诉他怎么做。',
  ['点亮灯塔','Please ___ on the light.',['turns','turn'],1,'这里是请求对方做一件事，please 后直接用动词原形 turn。','金色灯光','一道金光穿过雾气，远处的海龟妈妈抬起头，朝岸边游来。'],
  ['吹响海螺','Can you ___ the shell horn?',['blow','blowing'],0,'can 后面用动词原形。blow 是“吹”。','海螺回声','雾里传来三声回应。俊毅认出那是海龟一家约好的暗号。']],
 ['月下重逢','海龟妈妈到了！小海龟还在岸上，怎样才能帮它们安全团聚？',
  ['等潮水退去','We will cross when the tide ___.',['falls','will fall'],0,'说将来的安排时，when 引导的时间从句常用一般现在时。tide 是单数，用 falls。','月光小径','潮水退去，一条银色小路露了出来。小海龟一路跑向妈妈，俊毅在沙滩上画了一颗星。'],
  ['一起绕过礁石','If we swim together, we ___ safe.',['were','will be'],1,'if 后说可能发生的条件。这里预测将来的结果，用 will be。','星海护航','俊毅带着小海龟绕过礁石，海龟妈妈接住了它。海面泛起点点蓝光，像一片星空。']]
]
if(typeof module!=='undefined')module.exports=rescueChapters

function rescueOpen(index){
  return u.adopt && IslandCove.stage(u.food||0)>=index && (!index || (u.rescue & (3<<(2*index-2))))
}
function rescueShelf(){
  const count=(u.rescue||0).toString(2).replaceAll('0','').length
  return '<section class="rescue-shelf"><div class="row head"><h2>潮汐救援</h2><span class="tag">'+count+' / 6 枚纪念章</span></div>'+
    rescueChapters.map(([title],i)=>{
      const unlocked=rescueOpen(i)
      const need=!u.adopt?'领养俊毅后出发':i && !(u.rescue & (3<<(2*i-2)))?'先完成上一章的一条路线':'再喂食 '+([0,3,8][i]-(u.food||0))+' 次解锁'
      return '<div class="rescue-row"><div class="grow"><b>第 '+(i+1)+' 章 · '+title+'</b><small>'+
        (unlocked?rescueChapters[i].slice(2).map((r,j)=>u.rescue&(1<<(2*i+j))?'★ '+r[5]:'☆ '+r[0]).join('　'):need)+'</small></div>'+
        (unlocked?btn('出发','rescueStory('+i+')','soft rescue-go'):'')+'</div>'
    }).join('')+'</section>'
}
function rescueStory(i){
  if(!rescueOpen(i))return
  const [title,story,...routes]=rescueChapters[i]
  box(title,covePicture()+info(story)+routes.map((r,j)=>btn(r[0]+(u.rescue&(1<<(2*i+j))?' · 重温':''),'rescueRoute('+i+','+j+')','soft rescue-route')).join('')+
    btn('回到家园','go(4)','link'))
}
function rescueRoute(i,j){
  if(!rescueOpen(i))return
  const id=i*2+j,owner=storageKey()
  const [title,line,choices,key,why,badge,ending]=rescueChapters[i][j+2]
  box(title,'<div class="sentence" lang="en"><b>'+esc(line)+'</b></div>'+
    choices.map(x=>btn(x,'','option rescue-pick')).join('')+
    '<div role="status" id="rescue-note"></div>'+btn('换条路线','rescueStory('+i+')','link'))
  dlg.querySelectorAll('.rescue-pick').forEach((button,n)=>button.onclick=async()=>{
    if(owner!==storageKey() || !rescueOpen(i) || !button.isConnected)return
    if(n!==key){
      button.disabled=true
      $('#rescue-note').innerHTML=info('再想一想。'+why)
      return
    }
    const repeat=!!(u.rescue&(1<<id))
    u.rescue=(u.rescue||0)|(1<<id)
    await save()
    if(!button.isConnected || owner!==storageKey())return
    tone()
    box((repeat?'重温':'获得纪念章')+' · '+badge,
      '<div class="sentence"><b lang="en">'+esc(line.replace('___',choices[key]))+'</b><p>'+why+'</p></div>'+
      listeningRescue(id)+info(ending)+
      (i<2 && rescueOpen(i+1)?btn('前往下一章','rescueStory('+(i+1)+')','primary'):'')+
      btn('探索另一条路线','rescueRoute('+i+','+(1-j)+')','soft')+btn('回到家园','go(4)','link'))
  })
}
function listeningRescue(id){
  return '<audio controls preload="metadata" style="width:100%" aria-label="老米老师示范" src="rescue'+id+'.m4a"></audio>'
}
