// A short document, a follow-up message and a response for each course unit.
// Asterisks locate the supporting evidence. A number followed by {words}
// keeps the printed form on screen while spelling it out for speech.
// The extra accepted expressions (~) are never passed to the synthesizer.
const FieldBook = (() => {
  const kinds = {card:'资料卡',note:'便条',plan:'日程',board:'公告',chat:'消息',menu:'价目单',pass:'票证',mail:'邮件'}
  const cast = {
    k:['af_heart','am_michael','af_sarah',.86,'en-us'],
    j:['af_bella','am_michael','af_heart',.91,'en-us'],
    s:['bf_emma','am_michael','af_heart',.96,'en-gb'],
    a:['am_michael','af_heart','af_sarah',.95,'en-us'],
    e:['ef_dora','em_alex','ef_dora',.9,'es']
  }
  function parse(section) {
    const [head,...body] = section.split('\n').map(line=>line.split('|'))
    const [id,kind,title,source,find,tip] = head
    const [question,right,other,last,why] = body[4]
    const [cue,sample,variants,explain] = body[5]
    const lang = id[0] === 'e' ? 'es' : 'en'
    const line = ([marked,zh],i) => {
      const clean = marked.replace(/\{[^{}]+\}/g,'')
      return {lang,zh,src:'field-'+id+'-'+i+'.m4a',text:clean.replaceAll('*',''),
        phrase:clean.split('*')[1],voice:marked.replaceAll('*','').replace(/\$?\d+(?::\d+)?\{([^{}]+)\}/g,'$1')}
    }
    const rows = body.slice(0,3).map(line)
    const update = line(body[3],3)
    const reply = {...line([sample,cue],4),accept:[sample,...variants.split('~')]}
    const clue = rows.findIndex(row=>row.phrase)
    return {id,kind,title,source,find,tip,lang,rows,clue,update,question,choices:[right,other,last],why,reply,explain}
  }
  const book = `k01|card|谁来带我参观？|Welcome Club|哪句话介绍了最初的向导？|I'm 是 I am 的缩写，guide 在这里指带你参观的人。
Hi! I'm Amy.|嗨！我是埃米。
I'm *your guide*.|我是你的向导。
This is my dog, Coco.|这是我的小狗可可。
Hi, I'm Ben. I'm your guide today. Amy is at home.|嗨，我是本。今天我给你当向导。埃米在家。
今天该跟谁走？|本|埃米|可可|today 说的是今天。埃米今天在家，可可是小狗。
把向导介绍给朋友，说「这是本」。|This is Ben.|Here's Ben.|介绍身边的人时，用 This is 加名字。

k02|note|找回美术袋|Lost and Found|哪一句能看出谁是蓝包的主人？|Tom's 表示「汤姆的」。先找颜色，再找人名。
The red bag is mine.|红色的包是我的。
There are two pens inside.|里面有两支笔。
The blue bag is *Tom's*.|蓝色的包是汤姆的。
My bag is blue, but the green pencil in it is Lily's.|我的包是蓝的，但里面那支绿色铅笔是莉莉的。
听汤姆说完，绿色铅笔该还给谁？|莉莉|汤姆|红色包的主人|but 后面说的是铅笔的主人。放在汤姆的包里，东西也可能是莉莉的。
告诉大家「这支铅笔是莉莉的」。|This pencil is Lily's.|The pencil is Lily's.|可以把主人放在 is 后，Lily's 就表示「莉莉的」。

k03|plan|小兔的早餐|Bunny Club|哪一行说了小兔每天早上吃什么？|every morning 提醒你，这是每天都会发生的事。
I give Pip water at night.|我夜里给皮皮喂水。
Pip eats grass *every morning*.|皮皮每天早上吃草。
She likes apples, too.|她也喜欢苹果。
It's morning. Pip has grass now. Please bring her some water.|现在是早上。皮皮已经有草了。请给她拿些水来。
现在需要拿什么？|水|草|苹果|has grass 说明已经有草。bring her some water 才是现在要做的事。
告诉同伴「她现在有草了」。|She has grass now.|Now she has grass.|说 she 时，用 has 表示「有」。

k04|board|教室里的小书架|Book Corner|原来应该把书放在哪里？|on 指在物体的表面，shelf 是架子。
Put the books *on the shelf*.|把书放在架子上。
Don't run here.|不要在这里跑。
You can sit by the window.|你可以坐在窗边。
The shelf is full. Put the books in the box, please.|架子满了。请把书放进箱子里。
这一次应该把书放在哪儿？|箱子里|架子上|窗户边|full 表示「满了」。这次要用 in the box，窗边是座位。
请朋友把书放进箱子里。|Put the books in the box, please.|Please put the books in the box.|放在里面用 in。please 放在开头或末尾都可以。

k05|chat|请谁接电话？|Family Chat|哪条消息说爸爸正在做什么？|is 加动词的 -ing 形式，告诉你他此刻在做什么。
Mum is in the garden.|妈妈在花园里。
Dad *is cooking*.|爸爸正在做饭。
Sam is reading a book.|萨姆正在看书。
Dad is washing his hands now. Mum is here. She can talk.|爸爸现在正在洗手。妈妈在这儿。她可以说话。
现在谁方便接电话？|妈妈|爸爸|萨姆|She 指前一句的 Mum，can talk 表示可以通话。
告诉来电的人「爸爸正在洗手」。|Dad is washing his hands.|My dad is washing his hands.|英语里常说 wash his hands，指出洗的是他自己的手。

k06|menu|水果摊的小价牌|Fruit Stand|哪一行写了一个梨的价格？|each 指每一个。别把整盒的价格当成单价。
Apples are two yuan each.|苹果每个两元。
Pears are three yuan *each*.|梨每个三元。
A box of grapes is ten yuan.|一盒葡萄十元。
Today, two pears are five yuan. One pear is still three yuan.|今天两个梨卖五元。一个梨还是三元。
今天买两个梨要付多少？|五元|三元|六元|two pears 是两个梨的合价。still 说明只买一个时单价没有变。
告诉摊主「我想要两个梨」。|I'd like two pears, please.|I would like two pears, please.|two 后接复数 pears。I'd like 听起来很客气。

k07|pass|周末坐小火车|Park Train|票上原定哪天坐车？|on 后面可以接具体的星期几。
Your ride is *on Saturday*.|你的乘车日期是周六。
The train leaves at ten.|小火车十点发车。
Keep your ticket.|请保管好车票。
It rained on Saturday. You can use your ticket on Sunday at ten.|周六下雨了。你可以在周日十点用这张票。
这张票现在什么时候能用？|周日十点|周六十点|周日九点|听 on Sunday 和 at ten。日期变了，时间没变。
告诉同伴「周六下雨了」。|It rained on Saturday.|On Saturday, it rained.|说已经下过的雨，用 rained。说天气时用 it 开头。

k08|plan|运动会选场地|Sports Day|哪一句在比较两块场地？|bigger than 是「比……大」。big 变成 bigger 要双写 g。
We'll play a game tomorrow.|我们明天会玩一个游戏。
Bring a ball.|带一个球来。
The park is *bigger than* the yard.|公园比院子大。
The park is wet. We're going to play in the yard tomorrow.|公园里地面是湿的。明天我们打算在院子里玩。
明天应该把球带到哪里？|院子|公园|教室|公园虽然大，但地面是湿的。听 going to 后面的安排。
告诉同伴「我们打算在院子里玩」。|We're going to play in the yard.|We are going to play in the yard.|be going to 后面接原形 play，表示已经有这个打算。

j01|card|给新同学带路|Buddy Team|哪一行指出谁是你的搭档？|your buddy 是「你的伙伴」，看清写在它前面的人名。
I'm Ivy from Class One.|我是来自一班的艾薇。
Leo is *your buddy*.|利奥是你的伙伴。
Our teacher is Mr Green.|我们的老师是格林先生。
Leo is away today. I'm his sister, Eva. I'm here to help you.|利奥今天不在。我是他的姐姐伊娃。我来帮你。
今天在门口接你的搭档是谁？|伊娃|利奥|艾薇|his sister 和 I'm here to help you 连起来说明是伊娃在接替利奥。
向同伴介绍伊娃，说「她是利奥的姐姐」。|She is Leo's sister.|She's Leo's sister.|She 指刚提到的伊娃。名字后加 's 交代她和利奥的关系。

j02|note|第二个柜子是谁的？|Team Lockers|要取队服，哪一行告诉你梅的柜子在哪里？|second 表示「第二个」，two 则表示数量。
The first locker is mine.|第一个柜子是我的。
The *second locker* is May's.|第二个柜子是梅的。
The keys are on the desk.|钥匙在桌上。
May left her shirt in my locker. The one in hers is mine.|梅把她的队服留在了我的柜子里。她柜子里的那件是我的。
写便条的人又发来了语音。梅的队服现在在哪儿？|第一个柜子|第二个柜子|桌上|my locker 和便条里的 mine 指同一个柜子。hers 代替 May's locker。
说明「第二个柜子里的队服是我的」。|The shirt in the second locker is mine.|The shirt in the second locker belongs to me.|in the second locker 修饰 shirt，mine 在句末就能表示「我的队服」。

j03|plan|广播站值班|School Radio|哪一句介绍了乔平常的工作？|usually 说的是通常情况。单数人名后用 checks。
We meet after lunch.|午饭后我们碰面。
I write the news.|我写新闻稿。
Joe *usually checks* the sound.|乔通常检查音响。
Joe has a match today, so I need you to check the sound for him.|乔今天有比赛，所以我需要你替他检查音响。
今天你需要做哪件事？|替乔检查音响|替播音员写新闻稿|去参加比赛|for him 在这里指替乔做事。参加比赛的是乔。
问同伴「乔通常检查音响吗？」|Does Joe usually check the sound?|Does Joe normally check the sound?|问平常的习惯，用 Does 开头，后面把 checks 还原成 check。

j04|board|图书馆换入口|Library Notice|哪行规定了进馆的入口？|use the east door 表示从东门进出。
Please *use the east door*.|请走东门。
Keep drinks outside.|饮料请留在外面。
You can borrow three books.|你可以借三本书。
The east door is closed for an hour. Please come in through the west door.|东门暂时关闭一小时。请从西门进入。
现在带同学去哪里进馆？|西门|东门|还书箱旁边|听 through the west door。for an hour 说明这是临时安排。
请同学先别走东门。|Don't use the east door yet.|Do not use the east door yet.|Don't 加动词原形表示「不要」。yet 放在否定句末表示「暂时还不」。

j05|chat|摄影小组集合|Photo Club|哪条消息告诉你凯正在拍什么？|is taking photos of 后面接镜头里的对象。
We're near the pool.|我们在游泳池附近。
Kay *is taking photos of* the birds.|凯正在拍鸟。
Dan is looking for a bench.|丹正在找长椅。
The birds are gone. Kay is taking pictures of the boats by the bridge now.|鸟飞走了。凯现在正在拍桥边的船。
要找到凯和她正在拍的东西，应该去哪儿？|桥边找船|泳池边找鸟|长椅边找丹|the boats 是现在拍的对象，by the bridge 说明位置。
替同学问「凯现在正在拍什么？」|What is Kay taking pictures of now?|What is Kay taking photos of now?|take pictures of 是一组。把对象换成 what 放在句首，of 仍留在后面。

j06|menu|义卖摊的套餐|Bake Sale|哪一行能看出一袋饼干有几块？|a bag of 表示一袋。接可数的单个物品时留意复数。
A bag has *six cookies*.|一袋有六块饼干。
A bag costs twelve yuan.|一袋十二元。
Juice is four yuan a cup.|果汁每杯四元。
One bag is still twelve yuan, but now you get a free cup of juice with it.|一袋还是十二元，不过现在还送一杯果汁。
按新优惠买一袋饼干和赠送的果汁，共付多少？|十二元|十六元|四元|a free cup 表示赠饮。十二元是整袋价格，无需再加单杯价。
想确认数量，问「一袋里有多少块饼干？」|How many cookies are there in a bag?|How many cookies are in a bag?|cookies 可以数，问数量用 how many。问总价才用 how much。

j07|pass|球场预约变动|Court Booking|原来从几点开始打球？|from 和 to 连在一起划定时段，from 后是开始时间。
The booking is for Friday.|预约的是周五。
Play *from 4:00{four} to 5:00{five}*.|打球时间为四点到五点。
Bring your student card.|带上学生证。
Your court is free half an hour later than planned. You still have a full hour.|场地要比原定晚半小时才空出来。你们仍有整整一小时。
现在这场球几点结束？|五点半|四点半|五点|四点推迟半小时是四点半。再加 a full hour，结束时是五点半。
通知队友「我们四点半开始」。|We start at four thirty.|We start at half past four.~We start at 4:30.~We start at 4.30.|四点半可以说 four thirty 或 half past four，具体时间前用 at。

j08|mail|研学改行程|Museum Visit|哪一句说的是上一次的参观经历？|Last time 把时间放在过去，参观用 visited。
*Last time* we visited the art museum.|上次我们参观了美术馆。
This Friday we'll visit the science museum.|这周五我们要参观科技馆。
Lunch will be outside.|午餐将在户外吃。
The science museum will be closed on Friday. We're going to visit the aquarium instead.|科技馆周五不开放。我们打算改去水族馆。
这周五最终去哪里？|水族馆|美术馆|科技馆|instead 表示替换原来的计划。美术馆属于上一次的行程。
告诉家人「我们打算改去水族馆」。|We're going to visit the aquarium instead.|We are going to visit the aquarium instead.|be going to 表示打算。instead 放在句末说明这项安排替代了前一项。

j09|board|借用录音笔|Media Room|哪行写了借设备前要征得许可？|ask first 是先询问。must 说明这是必须做的事。
You *must ask first*.|你必须先询问。
You can borrow a recorder for a day.|录音笔可以借一天。
Please return it here.|请把它还到这里。
You may take the recorder now, but you must return it before lunch today.|你现在可以拿走录音笔，不过今天午饭前必须归还。
拿到老师的许可后，最迟要在什么时候还？|今天午饭前|今天放学后|明天同一时间|may 给出许可，but 后的 must 给出这一次的归还要求。
礼貌地问「我现在可以借这支录音笔吗？」|May I borrow this recorder now?|Can I borrow this recorder now?|borrow 是从别处借来。May I 可以用来向老师征求许可。

j10|menu|挑一个书包|Bag Shop|哪一句直接比较了两个包的轻重？|lighter than 比较重量，别和价格的比较混在一起。
The red bag is cheaper.|红色的包更便宜。
The blue bag is *lighter than* the red one.|蓝色的包比红色的轻。
Both bags have side pockets.|两个包都有侧袋。
The blue bag is on sale now. It costs as much as the red one.|蓝色的包现在打折。它和红色的一样贵。
想买轻一点又不多花钱的包，现在该选哪一个？|蓝色的包|红色的包|两个包同样重|as much as 表示现在同价。重量没有变，蓝包仍然更轻。
告诉店员「蓝色的包和红色的一样贵」。|The blue bag costs as much as the red one.|The blue bag is as expensive as the red one.|比较两件东西的价格时，costs as much as 表示花费相同，one 代替 bag。

j11|card|社团体验日|Garden Club|哪一句说了平常喜欢做的活动？|enjoy 后面用动词的 -ing 形式。
We want to meet new friends.|我们想认识新朋友。
We grow our own food.|我们自己种食物。
We *enjoy growing* flowers.|我们喜欢种花。
It is too cold to plant flowers today. Would you like to make signs for the garden instead?|今天太冷了，不适合种花。你愿意改为给花园做标牌吗？
对方邀请你今天做什么？|做花园标牌|种花|买花|too cold to plant 表示太冷而不宜种花。make signs 是新邀请的内容。
接受邀请，说「我想帮忙做标牌」。|I'd like to help make signs.|I would like to help make signs.|would like to 表达意愿，help 后面可以直接接 make。

j12|chat|还差最后一步|Science Group|哪一条表示已经完成了实验？|already 提示动作已完成，have finished 强调现在的结果。
We worked carefully yesterday.|我们昨天做得很仔细。
We've *already finished* the experiment.|我们已经做完实验了。
We took some photos, too.|我们还拍了一些照片。
I've just sent the photos, but I haven't written the report yet. Can you do it?|我刚把照片发了，但还没写报告。你能写吗？
同伴希望你接手哪件事？|写报告|发照片|重新做实验|just sent 表示刚发完，haven't written ... yet 表示还没写。it 指写报告这件事。
向老师汇报「我们已经做完实验了」。|We've already finished the experiment.|We have already finished the experiment.|用 have 加过去分词说明现在已经有了结果。already 放在两者之间。

j13|note|找回操场上的礼物|Found Items|哪一句说明当时大家正在做什么？|were playing 交代一段时间内正在进行的动作。
We *were playing* on the playground at noon.|中午我们正在操场上玩。
A gift box fell near the steps.|一个礼物盒掉在台阶附近。
It was blue with a ribbon.|盒子是蓝色的，带着一条丝带。
I picked up the box while you were playing. It's in the office now.|你们玩的时候我捡起了盒子。它现在在办公室。
要拿回盒子，现在该去哪儿？|办公室|台阶旁|操场中央|while 后是背景动作，picked up 说的是当时发生的事。now 引出当前位置。
向捡到盒子的人确认「你在操场上捡到了它，对吗？」|You picked it up on the playground, didn't you?|You picked it up in the playground, didn't you?|肯定的过去时陈述后面，可以用 didn't you 来求证。it 放在 picked 和 up 之间。

j14|card|展品标签配错了|Art Show|哪一句写出了这件作品的原材料？|is made of 说明能看出来的材料。
This is a model of our school.|这是我们学校的模型。
The model *is made of* wood.|这个模型是木制的。
It was built by Class Three.|它由三班制作。
Sorry, that label belongs to the other model. Ours is made of paper, but Class Three did build it.|抱歉，那张标签属于另一个模型。我们的是纸做的，不过确实是三班制作的。
给面前的模型换哪张标签？|纸制，三班|木制，三班|纸制，一班|ours 指眼前的模型。did build 在这里强调制作班级没有错，要改的是材料。
向参观者说明「这个模型是纸做的」。|This model is made of paper.|The model is made of paper.|说材料用 made of，说制作人用 made by。

j15|mail|演讲报名延期|Speech Contest|哪行解释了原来为什么要提前报名？|because 后面给出原因，seats 指座位。
The talk is on Friday.|演讲安排在周五。
Please sign up by Tuesday.|请最晚在周二报名。
We need names early *because* seats are limited.|由于座位有限，我们需要早点知道名单。
We've found a bigger room, so you can sign up until Thursday. The talk is still on Friday.|我们找到了一个更大的教室，所以到周四仍可以报名。演讲仍在周五。
现在最晚哪天报名？|周四|周二|周五|so 引出换教室带来的结果。until Thursday 指报名期限，Friday 是活动日。
礼貌地询问「能告诉我去哪里报名吗？」|Could you tell me where I can sign up?|Could you tell me where to sign up?|把问题放进 Could you tell me 后，where I can sign up 用陈述语序。

j16|mail|模型赛的备用方案|Robot Team|哪一行写了团队一直在做的事？|have been testing 强调测试持续了一段时间。
We had built a small robot before the term began.|学期开始前我们就做好了一个小机器人。
We *have been testing* its arms for weeks.|我们几个星期以来一直在测试它的机械臂。
The final is tomorrow.|决赛就在明天。
If we had another week, we would test the legs too. For tomorrow, we'll just show the arms.|要是再有一周，我们还会测一下腿。明天我们只展示机械臂。
明天确认会展示什么？|只有机械臂|只有腿|机械臂和腿|If we had another week 是不符合现实的设想。just 限定了实际要展示的部分。
向评委说明「我们几个星期以来一直在测试机械臂」。|We've been testing the arms for weeks.|We have been testing the arms for weeks.|have been 加 testing 说一段时间内持续在做的事，for 后面接时长。

s01|card|校友口述史|Alumni Archive|哪一句能看出参观那一刻，电台在做什么？|was broadcasting 表示在来访那一刻持续进行的动作。
We started a student radio station ten years ago.|十年前我们成立了学生电台。
The station *was broadcasting* live when I visited.|我去参观时电台正在直播。
It has reached thousands of listeners since then.|从那以后，听众已有数千人。
I actually visited twice. They were recording a show on my first visit. The live broadcast was on my second.|其实我去过两次。第一次去时他们在录节目，第二次去时才是在直播。
怎样给直播照片标注访问次序？|第二次来访|第一次来访|两次都在直播|recording 不一定是现场直播。听清 first 和 second 分别对应什么。
告诉编辑「我第二次去时，他们正在直播」。|They were broadcasting live when I visited for the second time.|When I visited for the second time, they were broadcasting live.|用 when 和一般过去时定位来访这件事，再用过去进行时交代当时的情景。

s02|pass|旧厂房开放日|Mill Open Day|哪条说明了哪类参观者能进钟楼？|who 引导的部分缩小 visitors 的范围，必须持有蓝色通行证。
The old mill was turned into a gallery.|旧工厂改成了美术馆。
Visitors *who have a blue pass* may enter the tower.|持蓝色通行证的游客可以进入钟楼。
The main hall is open to everyone.|主厅对所有人开放。
The tower is being repaired. If you have a blue pass, you can join a guided tour of the roof instead.|钟楼正在维修。如果你有蓝色通行证，可以改为参加有人带领的屋顶参观。
现在蓝证提供哪项额外活动？|有人带领的屋顶参观|自由进入钟楼|独自进入屋顶|is being repaired 表示维修还在进行。guided tour 指有人带领，instead 表示替代原项目。
告诉朋友「钟楼正在维修」。|The tower is being repaired.|They're repairing the tower.|钟楼是维修的对象。is being repaired 同时表达「正在进行」和「被维修」。

s03|board|雨天志愿活动|River Cleanup|哪句话说明最初为何把集合点设在桥边？|because 后交代选址理由。wide 描述的是步道。
Although rain is expected, the cleanup will go ahead.|虽然预报有雨，清理活动仍将进行。
We'll meet by the bridge *because* the path is wide.|集合点定在桥边，因为那里的步道很宽。
Please bring a pair of gloves.|请带一双手套。
The river is so high that the path is closed. Meet in the school hall for an indoor workshop instead.|河水涨得很高，步道已经关闭。请改到学校礼堂集合，参加室内工作坊。
最新安排会如何改变今天的活动？|改到礼堂参加工作坊|按原计划在桥边清理|取消所有活动|so high that 表示水位高到造成了封路的结果。室内活动仍然举行。
解释「水位太高，步道因此关闭了」。|The water is so high that the path is closed.|The path is closed because the water is so high.|so 加形容词再接 that 引出结果。换用 because 时，后面给的是原因。

s04|chat|采访稿最后确认|Editorial Desk|哪一行转述的是校长的问题？|asked 后的 whether 引出「是否」，后面按陈述句排列。
The reporter said the article was ready.|记者说文章已准备好。
The principal *asked whether* we had checked the names.|校长问我们是否已核对过人名。
I told her we had sent a draft.|我告诉她我们已发出一份草稿。
She has now confirmed that the names are correct. She wants to know when the photos will arrive.|她现在已经确认人名无误。她想知道照片什么时候能到。
还需要向摄影社追问什么？|照片送达时间|人名是否正确|草稿有没有发出|has now confirmed 表示人名已有结论。when 引出的才是待确认的信息。
礼貌地问「能告诉我照片什么时候能到吗？」|Could you tell me when the photos will arrive?|Could you tell me when the pictures will arrive?|直接提问可以说 When will the photos arrive? 放在 tell me 后，要改成 when the photos will arrive。

s05|mail|展览开幕前的照片|Exhibition Team|哪行说到请别人处理照片，而没有指明谁动手？|have 加宾语和过去分词，表示安排别人处理某件事。
Mia, who runs the club, has chosen the photos.|负责社团的米娅选好了照片。
We've *had the photos printed*.|我们已请人把照片印好了。
The frames are in the hall.|相框在礼堂里。
The prints look fine, but the frames are too small. I've asked the shop to make larger frames by Friday.|印出来的照片不错，但相框太小了。我已经请店里最晚周五做好更大的相框。
周五要去店里取的是哪一样？|更大的相框|重新印的照片|更小的照片|prints 指印好的照片。but 后指出问题，larger 修饰 frames。
告诉同伴「我们得请人把相框做大一点」。|We need to have the frames made bigger.|We need to get the frames made bigger.|have the frames made 描述交给别人做的事，bigger 补充说明要达到的效果。

s06|note|天文社的空箱子|Telescope Log|哪一条是根据线索得出的推测？|must have 加过去分词表示对过去情况很有把握的推断。
The case was empty at noon.|中午箱子是空的。
The door was locked.|门是锁着的。
Someone *must have moved* the telescope.|肯定有人移动过望远镜。
I took it to the roof before lunch. If I had seen your note, I would have told you earlier.|我午饭前把它拿到屋顶去了。我要是早看到你的便条，就会早些告诉你。
新消息能直接证实哪件事？|望远镜午饭前被拿去屋顶|对方午饭前读过便条|有人忘记锁门|第一句陈述事实。If I had seen 是与实际过去相反的假设，不能用来证明看过便条。
设想自己早看到便条，说「我就会早些告诉你」。|I would have told you earlier.|I'd have told you earlier.|说过去没有发生的结果，用 would have 加过去分词 told。这里 I'd 表示 I would。

s07|mail|赛后复盘的遗憾|Match Review|哪一句把过去的选择和现在的遗憾联系起来？|wish 加 had 和过去分词，常用于回想已经无法改变的事。
We lost the last point.|我们丢了最后一分。
I *wish I had listened* to our coach.|我要是当时听了教练的话就好了。
Feeling tired, I rushed the final shot.|我觉得累，最后一球出手太急了。
Watching the replay, I noticed we still had time. I wish I had waited for a better chance.|看回放时，我发现我们当时还有时间。真希望我当时等到了更好的机会再出手。
队员看完回放后具体后悔什么？|没有等更好的时机|等待的时间太久|没有观看回放|Watching the replay 交代发现问题的背景。wish I had waited 说明当时没等。
用一句话表达「我真希望当时等了等」。|I wish I had waited.|I wish I'd waited.|wish 后的 had waited 把遗憾指向过去。这里 I'd 是 I had 的缩写。

s08|card|别把问卷读反了|Reading Survey|哪一行概括了学生最需要的东西？|What 引导的整段是主语，is 后面的内容给出答案。
We surveyed two classes.|我们调查了两个班。
*What students need most* is a quiet room.|学生最需要的是一个安静的房间。
The question is whether we can offer one.|问题是我们能否提供这样的房间。
The two classes disagreed. Most students in the first class chose quiet rooms, while the second class preferred longer opening hours.|两个班的意见不同。一班大多数同学选了安静的房间，而二班更希望延长开放时间。
怎样改写结论才符合补充信息？|分开报告两个班的偏好|说两个班都最想要安静的房间|说二班要求缩短时间|while 在这里表示两组对照。没有给出各班人数和具体票数，不能推算总体第一名。
汇报二班的需求，说「二班想要的是更长的开放时间」。|What the second class wants is longer opening hours.|The second class wants longer opening hours.|把 What the second class wants 当作一个整体，用 is 接出重点。

s09|board|给校刊提建议|Library Proposal|哪句话通过强调句突出试点的地点？|It was ... that 把地点夹在中间，突出试点的地点。
*It was in the library that* we tested the plan.|我们正是在图书馆试行了这一计划。
Only then did we notice the long lines.|直到那时我们才注意到长队。
We suggest that the school add another desk.|我们建议学校增加一个服务台。
The school has accepted a different proposal. It will try online booking first and review the queues in a month.|学校采纳了另一个方案。会先试行网上预约，一个月后再检查排队情况。
校刊应该把哪项写成已确定的第一步？|试行网上预约|立刻增加服务台|一个月后取消预约|suggest 只是建议。accepted a different proposal 表明决定有变，review 表示再评估。
代表学生建议「我们建议学校试行网上预约」。|We suggest that the school try online booking.|We recommend that the school try online booking.|表示提议时，suggest that 后面可以用动词原形。主语是 the school，这里仍用 try。

a01|card|展会找对接人|Visitor Badge|名牌上哪一行介绍了负责接待的同事？|host 在展会名牌上指接待来宾的负责人。
I'm Alex Hill.|我是亚历克斯·希尔。
Sara Lee is *your host*.|萨拉·李是你的接待人。
This is a visitor pass.|这是一张访客证。
Hi, I'm Sara. I'm in a meeting. My colleague Tom is at the front desk for you.|你好，我是萨拉。我在开会。我的同事汤姆在前台等你。
现在应该到哪里找谁？|去前台找汤姆|去会议室找萨拉|去前台找亚历克斯|I'm in a meeting 解释萨拉暂时不在。at the front desk 是新接待人的位置。
向前台表明身份，说「我是亚历克斯·希尔，我来找汤姆」。|I'm Alex Hill. I'm here to see Tom.|My name is Alex Hill. I'm here to see Tom.|在前台说 I'm here to see 加人名，可以说明来意。see 在这里是拜访。

a02|pass|酒店换房卡|Harbor Hotel|卡套上哪句写着最初的楼层？|on the third floor 表示在三楼。序数词前有 the。
Your room is *on the third floor*.|您的房间在三楼。
Here are your two key cards.|这是您的两张房卡。
Breakfast is on the first floor.|早餐厅在一楼。
We've moved you to the fifth floor. Please exchange both cards at reception.|我们给您换到了五楼。请到前台更换两张房卡。
上楼前要怎么做？|去前台更换两张卡|直接去三楼|在早餐厅更换一张卡|both 表示两张都要换，reception 指前台。五楼是新房间所在的楼层。
向前台确认「我的房间现在在五楼吗？」|Is my room on the fifth floor now?|Am I on the fifth floor now?|把 is 提到主语前面来确认。fifth 表示第五，five 只是数量。

a03|plan|通勤班车表|Staff Shuttle|哪一行说明班车平日在哪里接人？|picks us up 表示开车来接我们，us 放在中间。
The shuttle runs on weekdays.|班车在工作日运行。
It *picks us up* outside the station.|班车在车站外接我们。
The ride takes twenty minutes.|车程二十分钟。
On Fridays only, the shuttle leaves from the bank across the street. The journey takes the same time.|仅在周五，班车从街对面的银行出发。车程不变。
周五到哪里等车，车程多久？|银行旁，二十分钟|车站外，二十分钟|银行旁，四十分钟|On Fridays only 限定了例外的日期。the same time 指车程仍是二十分钟。
问同事「车周五在哪里接我们？」|Where does the shuttle pick us up on Fridays?|Where does the bus pick us up on Fridays?|问固定安排用 does 加动词原形，Fridays 用复数表示每周五。

a04|board|机场换乘指示|Airport Link|哪一句告诉你原本去哪里换乘？|change 在交通场景里表示换乘。at 后接站名或站点。
Take the train towards the city.|乘坐开往市区的列车。
*Change at Central* for the airport.|去机场请在中央站换乘。
Follow the blue signs.|沿蓝色指示牌走。
Airport trains are skipping Central today. Stay on for one more stop and change at River Park.|今天机场线列车不停中央站。请再坐一站，到河滨公园站换乘。
到中央站时应该怎么做？|继续坐一站再换乘|马上下车换机场线|下车找蓝色标牌|skipping Central 在这里指列车不停站。stay on 是留在车上。
问乘务员「我应该在河滨公园站换乘吗？」|Should I change at River Park?|Do I need to change at River Park?|用 Should I 加动词原形求证做法。也可以直接问是否需要换乘。

a05|chat|替同事接一通电话|Office Messages|哪条消息说明了妮娜正在做什么？|is showing ... around 表示正带着某人参观。
The client is calling again.|客户又来电话了。
Nina *is showing a visitor around*.|妮娜正在带访客参观。
Her assistant is at lunch.|她的助理正在吃午饭。
I'm free now, but I'm walking into a noisy hall. Please ask the client to email me the details.|我现在有空了，但正走进一个嘈杂的大厅。请让客户把详情发邮件给我。
妮娜刚发来消息。现在该怎么回复客户？|请客户把详情发邮件给妮娜|立刻把电话转给妮娜|让客户去找正在吃饭的助理|free 只表示有空。but 后交代不方便通话的原因，email 在这里是动词。
请客户把详情发邮件给妮娜。|Could you email Nina the details?|Could you email the details to Nina?|email 后可以先接人再接内容，也可以把内容放前面，用 to 指明收件人。

a06|menu|午餐套餐怎么收钱？|Lunch Set|哪一行说明午餐本来包含什么饮品？|comes with 在菜单上表示随餐附送或包含。
A lunch set costs $12{twelve dollars}.|一份午餐套餐十二美元。
It *comes with tea*.|套餐含茶。
Coffee is $3{three dollars} a cup.|咖啡每杯三美元。
We're out of tea. You can have coffee instead at no extra charge, or pay a dollar more for juice.|茶卖完了。您可以免费换成咖啡，或加一美元换果汁。
点一份套餐并把茶换成咖啡，按报价一共多少？|十二美元|十五美元|十三美元|at no extra charge 是不加价。单点咖啡的价格不适用于这次替换，额外一美元是换果汁的价钱。
接受店员的建议，表示「那我要咖啡，谢谢」。|I'll have coffee instead, thank you.|I'll take coffee instead, thanks.|点单时 I'll have 表示「我要」。instead 指用咖啡替代原配的茶。

a07|mail|会议临时改期|Design Review|哪一句确认了原来的会议时段？|scheduled for 后面常接安排好的日期或时间。
The review is *scheduled for Tuesday at 3:00{three}*.|评审会定在周二三点。
We meet every two weeks.|我们每两周开一次会。
Please use the usual link.|请使用平常的链接。
Can we move this week's review to Wednesday at the same time? The link hasn't changed.|这周的评审会能移到周三同一时间吗？链接没变。
如果接受这次调整，日历上应该怎么记？|周三三点，沿用原链接|周二三点，换新链接|周三两点，沿用原链接|move ... to 改的是日期。at the same time 需要回到原邮件找三点。every two weeks 表示会议频率。
回复对方「周三三点我可以」。|Wednesday at three works for me.|Three on Wednesday works for me.~Wednesday at 3 works for me.~Wednesday at 3:00 works for me.~3 on Wednesday works for me.|works for me 用于说明时间合适。把整个时间安排看作一件事，因此用 works。

a08|pass|火车改点通知|Bay Rail|哪一行写的是原定发车时间？|leaves 在时刻表里用一般现在时表示安排好的发车时间。
Your train *leaves at 9:30{nine thirty}*.|您的列车九点半发车。
Go to Platform 6{six}.|请去六号站台。
The trip takes one hour.|行程需要一小时。
Your train will leave twenty minutes late from Platform Eight. The journey time is unchanged.|您的列车将晚二十分钟从八号站台发车。行程时长不变。
同行的人在等你。应该告诉他哪个时间和站台？|九点五十，八号站台|九点半，八号站台|九点五十，六号站台|在九点半上加 twenty minutes，得到九点五十。unchanged 说的是行程时长，站台也换了。
告诉朋友「列车将于九点五十从八号站台发车」。|The train will leave from Platform Eight at nine fifty.|The train will leave at nine fifty from Platform Eight.~The train will leave from Platform 8 at 9:50.~The train will leave at 9:50 from Platform 8.~The train leaves at 9:50 from Platform 8.~The train leaves from Platform 8 at 9:50.~The train will leave from Platform Eight at 9:50.~The train will leave from Platform 8 at nine fifty.|from 后接出发的站台，at 后接时间。两组信息可以交换位置。

a09|card|租房时确认费用|Apartment Listing|哪一行比较了两套房的月租？|less than 表示比另一项少。per month 表示每月。
The studio costs $50{fifty dollars} *less per month* than the loft.|单间月租比阁楼公寓少五十美元。
The loft includes internet.|阁楼公寓的租金含网络费。
Pets are welcome in both.|两套都可养宠物。
Internet for the studio is sixty dollars a month, and you have to take it with the lease.|单间的网络费每月六十美元，签租约时必须一起订。
只看月租和网络费，哪套每月更省？|阁楼公寓省十美元|单间省五十美元|单间省十美元|单间租金少五十，却要额外支付六十。have to 表示不能省掉这项费用。
向中介确认「我必须另付网络费吗？」|Do I have to pay extra for internet?|Do I need to pay extra for internet?|pay extra for 是为某项服务另外付钱。have to 用来询问是否有这项要求。

a10|mail|面试准备清单|Interview Notes|哪条要求你介绍做过的工作？|you've worked on 修饰 projects，指曾经参与过的项目。
Tell us about two projects *you've worked on*.|请介绍两个你参与过的项目。
We'd like to hear about your goals.|我们想了解你的目标。
Bring a printed copy of your resume.|请带一份纸质简历。
We're short on time, so please choose just one project and explain how you solved a problem.|时间有限，请只选一个项目，说明你是怎样解决一个问题的。
按最新要求，项目介绍的重点是什么？|选一个项目，讲解决问题的过程|快速列出两个项目名称|只介绍今后的目标|just one 缩小数量，how 指向解决问题的过程。给出实际做法比列名称更符合要求。
开始介绍经历，说「我参与过一个类似的项目」。|I've worked on a similar project.|I have worked on a similar project.|谈与眼前职位有关的经历，可以用现在完成时。work on 后接做过的项目。

a11|note|行李送错了房间|Baggage Desk|哪一行交代行李在运输途中发生了什么？|was sent 强调被送走的东西，不需要先说清是谁送的。
We received your suitcase at noon.|我们中午收到了您的行李箱。
It *was sent to Room 305{three oh five}*.|行李箱被送到了三零五室。
The desk closes at six.|服务台六点关闭。
The guest in that room called while we were checking the records. Your bag is back at the desk now.|我们查记录时，那个房间的客人打来了电话。您的包现在已回到服务台。
现在去哪里取回行李？|行李服务台|三零五室|档案室|while 交代电话打来时发生的事。is back at 才说明现在的位置。
向同行的人解释「我的包被送错了房间」。|My bag was sent to the wrong room.|My suitcase was sent to the wrong room.|用 was sent to 说明包遭遇了什么，the wrong room 表示送错的房间。

a12|menu|核对客户报价单|Sample Quote|哪一行说明旧报价是否包含运费？|included 是已包含。not included 表示需另外计算。
Each sample costs $20{twenty dollars}.|每个样品二十美元。
Shipping is *not included*.|运费未包含。
The minimum order is two samples.|最少订两个样品。
For orders of four samples or more, we'll cover shipping because we can send them in one box.|订四个或更多样品时，我们会承担运费，因为可以装在一个箱子里寄出。
客户订四个样品。按新说明，样品和运费合计多少？|八十美元，卖方承担运费|八十美元，客户另付运费|四十美元，卖方承担运费|four or more 包括刚好四个。cover shipping 是承担运费，四个样品每个二十美元。
给客户写「如果您订四个样品，我们将承担运费」。|We'll cover shipping if you order four samples.|If you order four samples, we'll cover shipping.|if 引出条件，这里用 order 表示将来满足的条件。结果部分用 we'll cover。

a13|chat|转达客户的留言|Call Log|原记录里客户想知道什么？|asked if 引出对方问的「是否」，后面用陈述语序。
A customer called before lunch.|一位客户午饭前打过电话。
She *asked if* the samples had been sent.|她问样品是否已寄出。
I said I'd call her back.|我说我会回电。
She just called again. She's received the samples and would like a copy of the invoice by email.|她刚刚又来过电话。她已经收到样品，希望通过邮件收到发票副本。
现在要请同事做什么？|发邮件提供发票副本|再寄一批样品|只确认样品是否送达|She's received 交代前一个问题已解决。would like 后面是新的具体请求。
转告同事「她问我们能否用邮件把发票发给她」。|She asked if we could email her the invoice.|She asked whether we could email her the invoice.|用 if 或 whether 引出转述的问句，顺序是 we could，email 可以直接作动词。

e01|card|名字写对了吗？|Club de lectura|哪一句给出了名字的拼写？|me llamo 用来报名字。看清 Marta 的首字母。
Hola, buenos días.|你好，早上好。
Me llamo *Marta*.|我叫玛尔塔。
Soy de Lima.|我来自利马。
Mi hermana se llama María. Su nombre lleva tilde en la í.|我的姐姐叫玛丽亚。她的名字在字母 i 上有重音符号。
要给说话人的姐姐补一张名牌，选哪个拼写？|María|Maria|Marta|su nombre 指刚提到的姐姐的名字。María 的 í 有重音符号，Marta 是说话人。
介绍姐姐，说「她叫玛丽亚」。|Se llama María.|Ella se llama María.|说自己用 me llamo，介绍她用 se llama。不要漏写 María 的重音符号。

e02|menu|文具袋分给谁？|Material de clase|哪行写着原来留给安娜的东西？|para 表示给谁用。un 是阳性名词前的不定冠词。
Hay *un cuaderno para Ana*.|有一本给安娜的本子。
Hay dos lápices para Luis.|有两支给路易斯的铅笔。
Hay una goma para mí.|有一块给我的橡皮。
Ana ya tiene un cuaderno. Los dos lápices son para ella y el cuaderno es para Luis.|安娜已有本子了。两支铅笔给她，本子给路易斯。
按照最新的分配，谁拿两支铅笔？|安娜|路易斯|说话的人|ella 指刚提到的 Ana。两支都给她，原来给她的本子转给 Luis。
告诉同学「这两支铅笔是给安娜的」。|Los dos lápices son para Ana.|Estos dos lápices son para Ana.|一支是 lápiz，复数把 z 变成 c 再加 es，写作 lápices。

e03|card|两张交换生名片|Intercambio|哪一行写了名片主人的家乡？|soy de 后面接来自的地方，vivo en 说现在住在哪里。
Soy Clara.|我是克拉拉。
*Soy de* Sevilla.|我来自塞维利亚。
Vivo en Madrid.|我住在马德里。
Mi compañero Pablo también vive en Madrid, pero es de Valencia.|我的搭档巴勃罗也住在马德里，但他来自瓦伦西亚。
给巴勃罗填「来自哪里」，应该选哪座城市？|瓦伦西亚|马德里|塞维利亚|también vive 表示也住在这里。pero 后的 es de 说明他的家乡。
向同伴介绍「巴勃罗来自瓦伦西亚」。|Pablo es de Valencia.|Él es de Valencia.|说自己来自哪里用 soy de，说 Pablo 时换成 es de。

e04|board|广场上的约定|Punto de encuentro|哪一句能确定最初约好的等候地点？|junto a 表示紧挨着。la fuente 是喷泉。
Hay una plaza cerca.|附近有个广场。
La fuente está en el centro.|喷泉在广场中央。
Te espero *junto a la fuente*.|我在喷泉旁等你。
Hay mucha gente en la plaza. Ahora estoy delante del banco, al lado del hotel.|广场上人很多。我现在在银行前面，就在酒店旁。
此刻应该在哪里找朋友？|酒店旁的银行前|广场中央的喷泉旁|酒店大堂里|ahora 提醒你地点变了。delante del banco 指银行前面，al lado del hotel 补充位置。
确认位置，问「你在银行前面吗？」|¿Estás delante del banco?|¿Estás frente al banco?|问人在哪里用 estar。de 和 el 在这里合成 del，注意 estás 的重音。

e05|plan|面包店的营业时间|Panadería Sol|哪一行表示店铺平时几点开门？|abrimos 是「我们开门」，a las 后面跟时间。
*Abrimos a las 8:00{ocho}*.|我们八点开门。
Cerramos a las dos.|我们两点关门。
Descansamos los lunes.|我们每周一休息。
Mañana es martes, pero abrimos una hora más tarde porque llega un horno nuevo.|明天是周二，不过因为要送来一台新烤箱，我们会晚一小时开门。
明天最早几点能进店？|九点|八点|十点|una hora más tarde 是晚一小时。平时八点开门，明天要到九点。
问店员「你们明天几点开门？」|¿A qué hora abren mañana?|¿A qué hora abrís mañana?|问具体时刻用 a qué hora。对 ustedes 用 abren，对 vosotros 用 abrís。

e06|note|周末去谁家？|Plan familiar|哪条说的是最初要去的地方？|vamos a 后接地点。a casa de 加人名表示去某人家。
Esta es mi hermana, Elena.|这是我的姐姐埃莱娜。
El sábado *vamos a casa de Elena*.|周六我们去埃莱娜家。
Sus hijos vienen también.|她的孩子们也来。
Elena viene a nuestra casa el sábado. Después vamos todos al parque.|周六埃莱娜来我们家。之后我们大家一起去公园。
按新计划，大家先在哪里见面？|说话人的家里|埃莱娜家里|公园里|nuestra casa 是我们家。después 把去公园这件事排在后面。
告诉家人「之后我们去公园」。|Después vamos al parque.|Vamos al parque después.|动作有方向，用 ir a。a 和 el 遇到一起写成 al，después 要写重音。

e07|pass|车票上的时间|Billete de tren|票上哪行是发车时间？|sale 是出发，llega 才是到达。
El tren *sale a las 10:15{diez y cuarto}*.|列车十点一刻出发。
Llega a las doce.|十二点到达。
Su asiento es el ocho.|您的座位是八号。
El tren sale a las diez y media. La hora de llegada no cambia.|列车十点半出发。到达时间不变。
现在的出发和到达时间分别是几点？|十点半出发，十二点到|十点一刻出发，十二点到|十点半出发，十二点半到|y media 是半点，y cuarto 是一刻。no cambia 说明到达时间保持不变。
告诉朋友「火车十点半出发」。|El tren sale a las diez y media.|Sale a las diez y media.~El tren sale a las 10:30.~Sale a las 10:30.~El tren sale a las diez treinta.|说一个具体时间点用 a las。半点用 y media，指半小时。

e08|menu|午餐还剩什么？|Menú del día|哪一行介绍了主菜的选择？|puede elegir 是「您可以选择」。o 连接可选的两项。
La sopa está muy caliente.|汤很烫。
*Puede elegir* pollo o pescado.|您可以选鸡肉或鱼肉。
El agua está incluida.|含饮用水。
Ya no queda pescado. Puede pedir pollo o una ensalada sin carne.|鱼卖完了。您可以点鸡肉或一份不含肉的沙拉。
同行人今天不想吃肉，现在哪一道明确符合要求？|不含肉的沙拉|原菜单里的鱼|鸡肉|ya no queda 表示已经没有了，sin carne 说明沙拉不含肉。
向店员要一份不含肉的沙拉。|Quiero una ensalada sin carne, por favor.|Quisiera una ensalada sin carne, por favor.|sin 表示不带某种东西。Quisiera 比 Quiero 更委婉，末尾可以加 por favor。

e09|chat|影院临时换片|Cine del barrio|哪一句写了朋友原来的打算？|ir a 加动词原形表示计划。voy a ver 是「我打算看」。
Me gustan las comedias.|我喜欢喜剧。
Nunca voy al cine solo.|我从不独自去电影院。
Hoy *voy a ver* una comedia con Ana.|今天我打算和安娜去看一部喜剧。
No quedan entradas para la comedia. Vamos a ver una película de aventuras a las seis.|喜剧没票了。我们打算六点去看一部冒险片。
六点要买哪部电影的票？|冒险片|喜剧|纪录片|原来的喜好没有改变，改变计划的原因是 no quedan entradas，票卖完了。
告诉家人「我们打算看一部冒险片」。|Vamos a ver una película de aventuras.|Nosotros vamos a ver una película de aventuras.|主语是我们，voy 要换成 vamos。a 后用原形 ver。

e10|plan|训练后在哪里碰面？|Rutina del equipo|哪一句说的是平时训练后的习惯？|me ducho 表示自己洗澡，después de 表示在某件事之后。
Me levanto temprano.|我很早起床。
Entreno por la mañana.|我上午训练。
*Me ducho después de* entrenar.|训练后我洗澡。
Hoy no estoy entrenando. Estoy preparando la sala para una reunión. Ven aquí cuando puedas.|今天我没在训练。我正在为会议布置房间。你方便时过来吧。
朋友此刻正在做什么？|布置会场|训练|洗澡|表格里是习惯。语音用 estoy preparando 指明现在正在做的事，第一句还有 no。
向同伴解释「我正在布置房间」。|Estoy preparando la sala.|Ahora estoy preparando la sala.|用 estar 加准备这个动作的副动词 preparando 表示动作正在发生。

e11|note|车站接人|Llegadas|哪句话能看出谁认识新老师？|conocer a 表示认识某个人。a 在这里引出具体的人。
Yo *conozco a la profesora nueva*.|我认识新来的女老师。
Pablo sabe conducir.|巴勃罗会开车。
Os espero en la estación.|我在车站等你们。
Ya veo a la profesora. La veo cerca de la salida, pero no veo a Pablo.|我已经看到老师了。我看到她在出口附近，但没看见巴勃罗。
第二句的 La 指的是谁？|新来的女老师|巴勃罗|说话人的朋友们|La 代替上文的 la profesora，放在 veo 前面。最后一句明确没看到 Pablo。
告诉同伴「我看到她在出口旁边」。|La veo cerca de la salida.|La veo junto a la salida.|提过具体的人以后，可以用 la 替代她。把 la 放在变位动词 veo 前。

e12|menu|送礼物选哪一件？|Tienda de regalos|哪行说明了两个围巾款式的价格差别？|más ... que 夹住形容词，表示「比……更」。bufanda 是阴性名词。
La bufanda azul es *más cara que* la roja.|蓝围巾比红围巾贵。
La roja es más larga.|红围巾更长。
Las dos son de lana.|两条都是羊毛的。
Hoy las dos cuestan lo mismo. A mi madre le gustan las bufandas largas.|今天两条价格一样。我妈妈喜欢长围巾。
按新价格和妈妈的喜好，该选哪一条？|红色的长围巾|蓝色的短围巾|两条一样长，任选|lo mismo 表示价格相同，长短却没有变化。原文里的 la roja 指红围巾。
告诉店员「我要把红色的送给我妈妈」。|Le voy a regalar la roja a mi madre.|Voy a regalarle la roja a mi madre.|le 指收礼的人，可以放在 voy 前，也可以接到 regalar 后面。la roja 代替红围巾。

e13|chat|请人代还书|Biblioteca|哪条消息提出了帮忙的请求？|puedes 加动词原形，可以向熟人提出请求。
Ayer fui a la biblioteca.|昨天我去了图书馆。
He terminado los dos libros.|我已读完两本书了。
¿*Puedes devolver* los libros por mí?|你能帮我还书吗？
Ya he devuelto el libro de historia. Lleva solo el de arte, por favor.|我已经还了历史书。请只拿美术书去。
现在帮朋友还哪本书？|只还美术书|只还历史书|两本都还|ya he devuelto 表明已经归还。el de arte 省略了前面说过的 libro。
确认一下，问「你已经还了历史书吗？」|¿Ya has devuelto el libro de historia?|¿Has devuelto ya el libro de historia?|对 tú 用 has。devolver 的过去分词是 devuelto，ya 表示已经。

e14|mail|海边小店的旧照片|Recuerdos del puerto|哪一行说的是过去反复发生的习惯？|cada verano 表明每年都会发生，用 íbamos 交代习惯。
De niña vivía cerca del mar.|小时候我住在海边。
*Cada verano íbamos* a una tienda del puerto.|我们每年夏天都去港口的一家商店。
Un día la tienda cerró.|有一天那家店关门了。
El mes pasado pasé por el puerto y vi una librería en el mismo lugar.|上个月我经过港口，在原来的位置看见了一家书店。
要给上个月的照片配说明，原来的位置上有什么？|一家书店|以前的那家商店|一间图书馆|vi 是那一次看到的事物。librería 是书店，biblioteca 才是图书馆。
说「上个月我经过了港口」。|El mes pasado pasé por el puerto.|Pasé por el puerto el mes pasado.|el mes pasado 把动作限定在已结束的时间里，第一人称单次经过用 pasé。

e15|board|无人值守的展厅|Sala de arte|哪一行说明了哪个展厅有人值守？|que 引出补充条件，先定位带有绿色门的展厅。
No hay nadie en la entrada.|入口处没有人。
En la sala *que tiene la puerta verde* hay una guía.|绿门的展厅里有一名女讲解员。
Habla muy despacio.|她说话很慢。
La guía acaba de salir. Ahora no hay nadie en la sala verde. Pregunta en la tienda.|讲解员刚出去。现在绿门展厅里没有人。请去商店问。
现在要询问展览信息，应该去哪里？|商店|绿门展厅|入口处|no hay nadie 表示没有人。Pregunta en la tienda 表明新的询问地点。
告诉同伴「绿门展厅现在没有人」。|Ahora no hay nadie en la sala verde.|No hay nadie en la sala verde ahora.|nadie 放在动词后时，前面保留 no，两个词一起表达否定。

e16|card|吉他课的新进度|Escuela de música|哪行说明弹吉他已经持续了多久？|llevo 加一段时间和动词的 -ndo 形式，表示动作持续到现在。
Acabo de comprar una guitarra.|我刚买了一把吉他。
*Llevo dos años tocando* la guitarra.|我弹吉他已经两年了。
Ya no estudio solo.|我不再独自学习了。
Mi hermana acaba de empezar. Ahora volvemos a practicar juntos, como cuando tocábamos el piano.|我的姐姐才刚开始学。现在我们又一起练了，就像以前弹钢琴时那样。
哪一个说法准确区分了两人的学习经历？|说话人已弹两年，她才刚开始|两个人都已弹了两年|两个人都刚买了钢琴|acaba de empezar 指姐姐刚开始。volvemos a practicar 指两人再次一起练习，并非重新算学习时长。
介绍自己的经历，说「我弹吉他已经两年了」。|Llevo dos años tocando la guitarra.|Toco la guitarra desde hace dos años.|还在继续的动作可以用 llevar 加时长和 tocando，也可以用现在时加 desde hace。

e17|plan|周末要不要改线？|Ruta de montaña|哪一句说明下雨时的备用安排？|si 引导可能发生的条件，llueve 用现在时，结果用将来时。
Saldremos a las nueve.|我们九点出发。
*Si llueve*, iremos al museo.|如果下雨，我们将去博物馆。
Si hace sol, subiremos al mirador.|如果晴天，我们将登上观景台。
Lloverá todo el día y el museo está cerrado. Yo iría al cine, pero aún no hemos decidido nada.|会下一整天雨，博物馆也没开。要是我就去电影院，不过我们还没作出任何决定。
现在能确定的情况是哪一项？|影院只是建议，去处还没定|已经决定去电影院|一定按原计划去博物馆|Yo iría 表示委婉建议。aún no hemos decidido nada 是还没有定下来。
提出你的建议，说「要是我，我会去电影院」。|Yo iría al cine.|En tu lugar, iría al cine.|iría 是条件式，可用于提出个人建议。它和表示将来事实的 iré 不同。

e18|mail|转述包裹的去向|Entrega de libros|哪一行说明快递员来电之前就完成了什么？|había dejado 把放下包裹这件事放在了来电之前。
El mensajero llamó ayer.|快递员昨天打来了电话。
Dijo que *había dejado el paquete* en recepción.|他说他已经把包裹放在前台了。
Por eso fui a buscarlo allí.|所以我去那里找包裹。
En recepción me explicaron que Laura ya lo había recogido y que lo tenía en su despacho.|前台的人向我解释说，劳拉已经取走包裹，当时包裹在她的办公室里。
按最新线索，下一步该向谁打听包裹？|劳拉|正在送件的快递员|书店收银员|lo 代替 el paquete。ya lo había recogido 说明前台作解释时劳拉已经取走包裹。
转述「他们告诉我劳拉已经取走了包裹」。|Me dijeron que Laura ya había recogido el paquete.|Me explicaron que Laura ya había recogido el paquete.|主句说过去听到的消息。取件更早发生，使用 había 加过去分词 recogido。

e19|note|排练前的两项要求|Ensayo general|哪一行直接建议对方要带什么？|te recomiendo que 引出建议，后面带虚拟式 traigas。
Espero que llegues a tiempo.|我希望你按时来。
*Te recomiendo que* traigas el texto.|我建议你带上台词本。
Es importante que escuches al director.|听导演的安排很重要。
El director ya tiene copias del texto. Quiere que llevemos una botella de agua en lugar del texto.|导演已经准备了台词本的复印件。他希望我们带一瓶水，台词本就不用带了。
现在导演希望大家带什么？|一瓶水|自己的台词本|一份导演名单|en lugar de 表示替代。quiere que 后面的 llevemos 说的是希望我们做的事。
给朋友建议「我建议你带水」。|Te recomiendo que traigas agua.|Te aconsejo que traigas agua.|对朋友用 tú。建议别人做某事时，这里用 traigas，而不用陈述式 traes。

e20|board|等到开门再进场|Entrada al teatro|哪一句要求大家在某个动作发生前等待？|hasta que 表示直到。还没开门，所以用虚拟式 abran。
No hagas fotos durante la función.|演出期间不要拍照。
Espera *hasta que abran las puertas*.|请等到门开了再行动。
Entra por la puerta principal.|从正门进入。
No entres por la puerta principal. Cuando se encienda la luz verde, usa la puerta lateral.|不要从正门进入。绿灯亮起时，请走侧门。
按现场新要求，什么时候走哪扇门？|绿灯亮后走侧门|现在就走正门|绿灯亮后走正门|No entres 取消了原本的入口。cuando se encienda 指将来绿灯亮起的那一刻。
提醒朋友「绿灯亮之前先别进去」。|No entres hasta que se encienda la luz verde.|Espera a que se encienda la luz verde para entrar.|否定命令对 tú 用 no entres。尚未发生的事放在 hasta que 后面，这里用 se encienda。`.split('\n\n').map(parse)
  const byID = new Map(book.map(item=>[item.id,item]))
  const list = units=>units.map(unit=>byID.get(unit.id)).filter(Boolean)
  function tasks() {
    const out = {}
    for (const item of book) {
      const [narrator,guest,learner,speed,lang] = cast[item.id[0]]
      for (const t of item.rows) out[t.src]=[t.text,narrator,speed,lang,t.voice]
      const {update,reply} = item
      const speaker = ['j01','a01','e01','e14'].includes(item.id)?learner:guest
      out[update.src]=[update.text,speaker,speed,lang==='es'?lang:'en-us',update.voice]
      out[reply.src]=[reply.text,learner,speed,lang==='es'?lang:'en-us',reply.voice]
    }
    return out
  }
  return {kinds,byID,list,tasks}
})()
if (typeof module!=='undefined') module.exports = FieldBook
