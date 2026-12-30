// New voice messages linked to the grammar point the learner can use
// when relaying the news. Only the message and reference reply are voiced.
const VoiceBook=(()=>{
  const cast={
    k:['af_heart','am_michael',.86,'en-us'],j:['af_bella','am_michael',.92,'en-us'],
    s:['bf_emma','bm_george',.93,'en-gb'],a:['am_michael','af_heart',.95,'en-us'],
    e:['ef_dora','em_alex',.90,'es']
  }
  function parse(block) {
    const [head,message,fact,response]=block.split('\n').map(row=>row.split('|'))
    const [id,n,title,from,to,cue]=head
    const lang=id[0]==='e'?'es':'en'
    const [text,zh]=message
    const [question,word,a,b,variants,note]=fact
    const [model,meaning,forms,why]=response
    const src=i=>'voicebox-'+id+'-'+i+'.m4a'
    const [before,proof,after]=text.split('*')
    const prompt={lang,src:src(0),text:before+proof+after,zh,before,proof,after}
    const reply={lang,src:src(1),text:model,zh:meaning,accept:[model,...forms.split('~')]}
    return {id,lesson:Number(n),title,from,to,cue,lang,prompt,reply,question,word,
      accept:[...new Set([word,...variants.split('~'),proof])],choices:[word,a,b],note,why}
  }
  const items=`k01|116|校门口接人|新同学|值日生|把来接你的同学介绍给值日生。
Hi, I'm *Mia*. I'm at the gate with my dog.|你好，我是米娅。我和小狗在校门口。
谁在校门口等你？|Mia|Lily|Ben|I'm Mia|听 I'm 后面的名字。小狗跟她在一起。
This is Mia.|这是米娅。|She's Mia.~Her name is Mia.|面对面介绍身边的人，用 This is 加名字。

k02|119|谁的画笔？|美术老师|同桌|告诉同桌这支画笔是谁的。
The red brush is *Ben's*. The blue brush is mine.|红色的画笔是本的，蓝色的才是我的。
红色画笔是谁的？|Ben|Tom|Max|Ben's~It is Ben's|先听 red brush。mine 说的是另一支蓝色的笔。
The red brush is Ben's.|红色画笔是本的。|It's Ben's.~This is Ben's brush.~The brush is Ben's.|人名后面的 's 表示所属。Ben's brush 也可以把主人放在前面。

k03|146|小兔要吃什么？|饲养员|小组长|告诉小组长小兔现在有什么吃的。
We have no apples today. The rabbit has *a carrot*.|今天没有苹果，小兔有一根胡萝卜。
小兔有哪种食物？|a carrot|an apple|a pear|carrot~one carrot|no apples 说的是没有的东西。has 后面才是小兔拿到的。
The rabbit has a carrot.|小兔有一根胡萝卜。|It has a carrot.~The rabbit has one carrot.~She has a carrot.|主语是单只小兔，have 要换成 has。

k04|141|藏好的小礼物|同桌|找礼物的朋友|告诉朋友从书桌的什么位置找礼物。
Look at my desk. The gift is *under* it, in a yellow bag.|看看我的书桌。礼物在桌子下面，装在一个黄色袋子里。
礼物在书桌的哪个位置？|under|on|behind|under it~under the desk~under my desk|it 指前面那张书桌。in 说的是礼物装在袋子里。
The gift is under the desk.|礼物在书桌下面。|It is under the desk.~It's under the desk.~The present is under the desk.|under 加物品，说明在什么下面。说装在袋子里才用 in。

k05|1|谁在敲门？|妈妈|哥哥|告诉哥哥爸爸现在正在做什么。
Dad is *cooking* in the kitchen. Can you open the door for me?|爸爸正在厨房做饭。你能帮我开门吗？
爸爸在做什么？|cooking|reading|running|cook~is cooking~cooking in the kitchen|第一句说爸爸在做的事。第二句是妈妈请你帮忙。
Dad is cooking.|爸爸正在做饭。|Dad is cooking in the kitchen.~He is cooking.~My dad is cooking.~He's cooking in the kitchen.|描述眼前的动作，用 is 加 cooking。Dad 是一个人，所以这里用 is。

k06|149|带几个橙子？|老师|水果店员|告诉店员你需要几个橙子。
Please bring *four* oranges and two bananas for our game.|请带四个橙子和两根香蕉来玩游戏。
需要几个橙子？|four|two|five|4~four oranges~4 oranges|先找 oranges，再听紧靠它前面的数量。two 说的是香蕉。
I'd like four oranges, please.|我想买四个橙子。|I need four oranges.~Can I have four oranges, please?~Four oranges, please.~I need 4 oranges.~4 oranges, please.|可以一个个数的水果用 how many 来问。回答时数量超过一，orange 要加 s。

k07|2|周末去了哪里？|同学|班长|用过去时说出汤姆周末去了哪里。
Tom went to the *zoo* on Sunday. I went to the park.|汤姆周日去了动物园，我去了公园。
汤姆去了哪里？|the zoo|the park|the farm|zoo~to the zoo|先锁定 Tom。后半句的 I 换成了留言的人。
Tom went to the zoo.|汤姆去了动物园。|He went to the zoo.~Tom went to the zoo on Sunday.~On Sunday, Tom went to the zoo.|去过的地方用 went to。说现在常去才用 goes to。

k08|138|周五踢什么球？|体育老师|队友|把周五要参加的活动告诉队友。
We're going to play *football* on Friday. Bring some water.|我们周五打算踢足球。记得带水。
计划参加哪项运动？|football|tennis|basketball|soccer~play football~play soccer|听 play 后的运动名。water 是需要带的东西。
We're going to play football on Friday.|我们周五打算踢足球。|We're playing football on Friday.~We're going to play soccer on Friday.~On Friday, we're going to play football.~We will play football on Friday.|we 后用 are going to 加动词原形。说具体星期几用 on。

j01|145|新来的两位同学|班主任|学习委员|用一句话介绍两位新同学来自哪里。
We have two new students. Ana and Luis are from *Spain*, but they speak English too.|来了两位新同学。安娜和路易斯来自西班牙，也会说英语。
两位新同学来自哪个国家？|Spain|England|Brazil|from Spain~España|are from 后是来源地。English 是他们也会说的语言。
Ana and Luis are from Spain.|安娜和路易斯来自西班牙。|They are from Spain.~The two new students are from Spain.~Ana and Luis come from Spain.|把两个人放在一起作主语时，用 are。from 后放国家名。

j02|152|球衣领错了|体育委员|领队|转告领队，我们的球衣放在第几个柜子里。
Please leave the first locker for the visitors. Our shirts are in the *third* locker.|请将第一个柜子留给访客。我们的球衣在第三个柜子里。
球衣在第几个柜子里？|third|first|second|3~3rd~three~the third locker~third locker|first 给客人用。听到 our shirts 再找和它相连的序数词。
Our shirts are in the third locker.|我们的球衣在第三个柜子里。|They're in the third locker.~The shirts are in the third locker.~Our shirts are in locker three.~Our shirts are in the 3rd locker.|说第几个用 the third locker。若用柜子编号，可以说 locker three。

j03|118|广播站排班|站长|新志愿者|替站长问新志愿者，留言里说的那天通常有没有空。
I need one more person for *Thursdays*. Can you ask the new volunteer if she's usually free then?|每周四我还缺一个人。能帮忙问问新志愿者那天她通常有没有空吗？
要确认每周哪天的安排？|Thursday|Tuesday|Saturday|Thursdays~on Thursdays~on Thursday|这里的 Thursdays 用复数，表示每周四。then 指的就是前面那一天。
Are you usually free on Thursdays?|你每周四通常有空吗？|Are you free on Thursdays?~Do you usually have time on Thursdays?~Are you usually available on Thursdays?|free 在这里表示有空。用 be 动词时，把 are 放到 you 前面。

j04|117|临时还书点|图书管理员|借书的同学|告诉同学现在要把书放在哪里。
The front desk is closed for lunch. Please put your books in the *blue box* by the door.|服务台午休关闭，请把书放在门边的蓝色箱子里。
还书应该用哪个箱子？|blue box|red box|white box|blue~the blue box~in the blue box|by the door 指门旁的地点。需要认出的物品是前面的箱子。
Put the books in the blue box, please.|请把书放进蓝色箱子。|Please put the books in the blue box.~Put your books in the blue box.~Please put your books in the blue box by the door.~Put the books in the blue box.|直接说明怎么做时，用动词原形 put 开头。please 可以放在前面或后面。

j05|1|合影先别走|摄影组长|老师|向老师说明大家正在等谁。
The photographer is here. We're still waiting for *Kate* before we take the group photo.|摄影师已经到了，我们还在等凯特来合影。
现在还在等谁？|Kate|the photographer|the teacher|for Kate~waiting for Kate|is here 表示已经到了。waiting for 后面才是没到的人。
We're still waiting for Kate.|我们还在等凯特。|We are waiting for Kate.~We're waiting for Kate to take the group photo.~Everyone is waiting for Kate.|wait for 后接要等的人。现在还在等，用 are still waiting。

j06|120|给义卖摊补货|义卖负责人|面包店员|告诉店员要几条面包，别说成几片。
We have enough cake. Please get *three loaves* of bread for the sandwiches.|蛋糕够了。请给做三明治的人买三条面包。
买多少面包？|three loaves|three slices|two loaves|3 loaves~three loaves of bread~3 loaves of bread|整条面包用 loaf，复数读作 loaves。一片才是 slice。
I'd like three loaves of bread, please.|请给我三条面包。|Three loaves of bread, please.~I need three loaves of bread.~Can I have three loaves of bread?~I'd like 3 loaves of bread, please.|bread 本身通常不加 s。这里要变化的是表示计量单位的 loaf。

j07|103|球馆空出来了|球馆前台|球友|把最新开场时间告诉球友。
Your court is free half an hour earlier this afternoon. You can start at *a quarter past five*.|你们的球场今天下午提前半小时空出来了。五点一刻就可以开始。
现在几点可以开始？|5:15|5:30|4:45|five fifteen~quarter past five~at five fifteen~17:15~5.15|a quarter 是十五分钟，past 表示已经过了这个小时。
We can start at five fifteen.|我们五点一刻就可以开始。|We can start at a quarter past five.~We can start at 5:15.~We can start at 17:15.~We can start at quarter past five.|具体时刻前面用 at。五点一刻也可以说 a quarter past five。

j08|138|雨天研学|带队老师|同组同学|说清楚你们打算改去哪里。
The farm is too muddy after the rain. We're going to visit the *science museum* instead.|雨后农场泥泞，我们打算改去科技馆。
研学地点改到哪里？|the science museum|the farm|the art museum|science museum~museum of science~the museum of science|instead 表示替换。前一句说的是取消原安排的原因。
We're going to visit the science museum instead.|我们打算改去科技馆。|We're going to visit the science museum.~We'll visit the science museum instead.~We're visiting the science museum instead.|we 后面用 are going to，visit 后直接接要参观的地方。

j09|143|录音笔归还规则|设备老师|借用设备的同学|说明今天必须还还是不必还。
You can keep the recorder until Friday. You *don't have to* return it today.|录音笔可以留到周五，今天不必还。
用哪几个词说明今天没有这个义务？|don't have to|mustn't|have to|do not have to~you don't have to~you do not have to|don't have to 表示没有必要，仍可以提前归还。mustn't 才表示禁止。
You don't have to return it today.|你今天不必还。|You don't have to return the recorder today.~You needn't return it today.~You don't need to return it today.|have to 前加 don't 就取消了这项要求。别把不必还说成不许还。

j10|7|挑运动鞋|队友|同桌|告诉同桌哪种颜色的鞋更轻。
The white shoes look nicer, but the *black* ones are lighter. I tried both pairs.|白鞋更好看，但黑鞋更轻。我两双都试了。
比较重量时，说的是哪种颜色更轻？|black|white|gray|black ones~the black ones~black shoes~the black shoes|but 后面的比较点换成了重量。ones 指前面那双鞋。
The black shoes are lighter.|黑鞋更轻。|The black ones are lighter.~The black shoes are lighter than the white ones.~The black pair is lighter.|light 说重量轻。比较两双时用 lighter，需要带出另一双时接 than。

j11|106|社团里的新工作|社团老师|新成员|提醒新成员，明天别忘了带剪刀。
We've finished making posters. Please remember to bring *scissors* tomorrow.|我们已经做完海报了。明天请记得带剪刀。
明天需要带什么？|scissors|posters|glue|a pair of scissors~some scissors~your scissors|finished making 指海报已经做好。remember to bring 后面是明天要办的事。
Remember to bring scissors tomorrow.|记得明天带剪刀。|Please remember to bring scissors tomorrow.~Don't forget to bring scissors tomorrow.~Remember to bring your scissors tomorrow.~Please bring a pair of scissors tomorrow.|remember to do 提醒人去做还没做的事。remember doing 是记得曾经做过。

j12|4|实验报告发出了吗？|实验搭档|老师|告诉老师你们已经发出了什么。
We've already sent the *report*. We're still working on the slides.|我们已经发送了报告，还在制作幻灯片。
已经发出的是什么？|the report|the slides|the photos|report~our report~the lab report|already 对应已经完成的事。still working 表示另一件事尚未结束。
We've already sent the report.|我们已经发出了报告。|We've sent the report.~We already sent the report.~We have sent our report.~The report has already been sent.|we 后用 have，send 的过去分词是 sent。already 可以放在 have 和 sent 之间。

j13|127|球场旁的东西|班长|同学|用一句反意疑问句确认对方是不是捡到了那把伞。
Someone found a *yellow umbrella* by the court. Was it your friend who picked it up?|有人在球场旁捡到一把黄伞。是你朋友捡的吗？
捡到的物品是什么？|a yellow umbrella|a blue umbrella|a yellow bag|yellow umbrella~the yellow umbrella|听 found 后面的颜色和物品。by the court 说明地点。
You found a yellow umbrella, didn't you?|你捡到了一把黄伞，对吗？|You picked up a yellow umbrella, didn't you?~You found the yellow umbrella, didn't you?~You picked up the yellow umbrella, didn't you?|先陈述已经发生的动作，再用 didn't you 求证。found 和 picked up 都是过去式。

j14|9|展品是哪里做的？|讲解员|参观的朋友|告诉朋友，这件模型是在哪里制作的。
The design came from London, but the model was made in *Paris*.|设计出自伦敦，但模型是在巴黎制作的。
模型的制作地点是哪座城市？|Paris|London|Rome|in Paris|came from 说的是设计的来源。was made in 引出的才是制作地点。
The model was made in Paris.|模型是在巴黎制作的。|It was made in Paris.~This model was made in Paris.~They made the model in Paris.|把模型放在句首，用 was made。in 后接城市名，by 后才接制作者。

j15|108|报名时间要再问一次|演讲队长|活动前台|礼貌地询问报名几点开始。
We know the contest starts at nine. Could you ask what time *registration* opens?|我们知道比赛九点开始。你能问问几点开始报名吗？
还要确认哪件事的时间？|registration|the contest|lunch|sign up~sign-up~when registration opens~what time registration opens|九点是比赛时间。报名是另一件事，目前还不知道几点开始。
Could you tell me what time registration opens?|能请你告诉我几点开始报名吗？|Could you tell me when registration opens?~What time does registration open?~Do you know what time registration opens?~Could you tell me what time registration starts?|直接提问可以用 does。放进 Could you tell me 后，改成 registration opens 的顺序。

j16|125|机器人测试进度|制作组同学|老师|告诉老师你们测试这个机器人已经持续多久。
We've been testing the robot for *two weeks*. The final check is tomorrow.|我们测试这个机器人已经两周了。明天做最后的检查。
到现在已经测试了多久？|two weeks|two days|one week|2 weeks~for two weeks~for 2 weeks|for 后面是持续的时长。明天指的是下一次检查的时间。
We've been testing the robot for two weeks.|我们测试这个机器人已经两周了。|We've been testing it for two weeks.~We have been testing the robot for 2 weeks.~We have been testing it for 2 weeks.|用 have been testing 表示一直在做测试。时长放在 for 后面。

s01|8|采访时被打断|校报记者|编辑|说明电话铃响的那一刻，记者们正在做什么。
We had just finished setting up. We were *interviewing the coach* when the phone rang.|我们刚布置完。电话响起时，我们正在采访教练。
电话铃响起时，采访的对象是谁？|the coach|the principal|a player|coach~our coach|were interviewing 指铃响时正在进行的活动。布置现场已经完成。
They were interviewing the coach when the phone rang.|电话响起时，他们正在采访教练。|When the phone rang, they were interviewing the coach.~The reporters were interviewing the coach when the phone rang.~They were interviewing the coach.|过去进行时说明背景。用 when 和一般过去时点出突发事件。

s02|11|志愿者集合点|场馆协调员|志愿者|说明大家集合的那栋建筑原先是做什么用的。
Please meet in the old workshop, not the main hall. It's the building *where they used to make clocks*.|请在旧车间集合，别去大厅。那是他们过去做钟的建筑。
这栋建筑以前生产什么？|clocks|watches|bicycles|clock~they made clocks~make clocks|where 引出过去在这栋建筑里做的事。clock 通常指钟，watch 可以指手表。
We'll meet in the building where they used to make clocks.|我们要在他们过去做钟的那栋建筑里集合。|We're meeting in the building where they used to make clocks.~We'll meet in the old clock workshop.~We'll meet where they used to make clocks.~Meet in the building where they used to make clocks.|说清楚这是哪栋楼，可以在 building 后用 where 接过去在里面做的事。

s03|140|户外活动延期|志愿者协调员|报名同学|转告活动延期，并带上真正的原因。
The rain has stopped. The cleanup has been postponed because of *strong winds* near the river.|雨停了。清理活动推迟是因为河边风很大。
活动延期的直接原因是什么？|strong winds|heavy rain|high water|the wind~wind~strong wind~the strong winds~high winds|第一句排除了雨。because of 后面给出真正的原因。
The cleanup has been postponed because of strong winds.|清理活动因大风延期了。|The cleanup was postponed because of strong winds.~The cleanup has been postponed because it's too windy.~They postponed the cleanup because of strong winds.~The cleanup was postponed due to strong winds.|because of 后面放 strong winds 这样的名词短语。用 because 时，后面可以说 it's too windy。

s04|109|采访顺序确认|采访组长|校报编辑|说明在客人到达前我们已经做完了什么。
By the time the guest arrived, we had already *tested the microphones*. We took photos afterwards.|客人到达时，我们已经试过麦克风了。后来才拍照。
客人到达前检查了什么？|microphones|cameras|lights|the microphones~the mics~mics~tested the microphones|had already tested 指到达之前已经完成的动作。afterwards 把拍照放在更后面。
We had tested the microphones before the guest arrived.|客人到达前我们已经试过麦克风了。|We had already tested the microphones when the guest arrived.~By the time the guest arrived, we had tested the microphones.~We tested the microphones before the guest arrived.~We'd tested the microphones before the guest arrived.|把客人到达当作过去的参照点。更早的动作可以用 had tested，先后已经很明确时也能用一般过去时。

s05|131|画框交给谁处理|展览负责人|布展同伴|说明明天需要请人处理画框，具体要怎么处理。
We can hang the pictures ourselves, but we need to have the frames *repainted* tomorrow.|照片我们自己可以挂，但明天得请人重新给画框上漆。
画框明天要做哪项处理？|repainted|replaced|removed|repaint~painted again~repaint the frames~paint again|听 have the frames 后面的过去分词。repaint 是重新涂漆，replace 是换掉。
We need to have the frames repainted tomorrow.|明天我们得请人重新给画框上漆。|We need to get the frames repainted tomorrow.~We have to have the frames repainted tomorrow.~We need someone to repaint the frames tomorrow.~Tomorrow we need to have the frames repainted.|have 加物品再加过去分词，表示安排别人来做。frames 是接受处理的东西。

s06|129|观测室少了什么|社团负责人|观测组|保留猜测的语气，告诉大家谁可能拿走了相机。
The telescope is still here. The *photography club* might have borrowed our camera, but I'm not sure.|望远镜还在。摄影社可能借走了我们的相机，不过我不确定。
留言里猜测可能借走相机的是谁？|the photography club|the science club|the coach|photography club~photo club~the photo club|might 和 I'm not sure 都在提醒你别把猜测当作事实。
The photography club might have borrowed our camera.|摄影社可能借走了我们的相机。|The photography club may have borrowed our camera.~The photography club might have borrowed the camera.~The photo club might have borrowed our camera.~Maybe the photography club borrowed our camera.|猜测过去发生的事情，可以用 might have 加过去分词。must have 把握更大，会改变原来的语气。

s07|130|接力赛之后|队友|教练|转述艾米赛后遗憾没做的事。
Amy said she wished she had *started earlier*. She had plenty of energy at the finish.|艾米说她真希望自己当时早点起跑。到终点时她还有很多体力。
艾米觉得当时怎样做更好？|start earlier|finish later|run less|started earlier~had started earlier~starting earlier~start sooner|wished she had 引出对过去的遗憾。终点还有体力解释了她的想法。
Amy wishes she had started earlier.|艾米希望自己当时早点起跑。|Amy wished she had started earlier.~Amy said she wished she had started earlier.~She wishes she had started earlier.~Amy regrets not starting earlier.|wish 后面用 had started 表示对过去的遗憾。这里说的是没有发生的情况。

s08|154|问卷里的优先项|调查员|学生会|用一句话说出学生最想要的设施。
More seats came second. What students want most is a *quiet study room*, especially during exams.|增加座位排第二。学生最想要的是安静的自习室，尤其是考试期间。
哪项需求排在第一位？|a quiet study room|more seats|longer breaks|quiet study room~a quiet room to study in~quiet space to study|came second 说明座位不是第一项。want most 后面才是最优先的需求。
What students want most is a quiet study room.|学生最想要的是一间安静的自习室。|Students want a quiet study room most.~The students want a quiet study room most.~What the students want most is a quiet study room.~Their top priority is a quiet study room.|What students want most 整体作主语，is 后面放最想要的东西。

s09|135|开放日的提议|学生代表|校长|转达学生对图书馆开放时间的建议。
We suggest that the library open *an hour earlier* on Saturdays. We're not asking it to close later.|我们建议图书馆周六早开一小时。我们没有要求推迟闭馆。
建议把开馆时间怎么调整？|an hour earlier|an hour later|two hours earlier|one hour earlier~1 hour earlier~sixty minutes earlier~open an hour earlier|earlier 指更早，later 指更晚。建议只涉及开馆。
Students suggest that the library open an hour earlier on Saturdays.|学生建议图书馆周六早开一小时。|They suggest that the library open an hour earlier on Saturdays.~The students suggest that the library open an hour earlier on Saturdays.~Students suggest that the library should open an hour earlier on Saturdays.~We suggest opening the library an hour earlier on Saturdays.|suggest 在这里表示提出建议。that 从句里可以直接用 open，也可以用 should open。

a01|145|展会签到处换人|接待同事|来访客户|介绍今天在前台接待的同事。
Alex is on his way to the airport. *Nina* is your contact at the front desk today.|亚历克斯正在去机场的路上。今天前台的联系人是妮娜。
客户今天该在前台找谁？|Nina|Alex|Emma|it's Nina~Nina is|第一句提到的人已经离开。your contact 前面的名字才是新的联系人。
Nina is your contact at the front desk today.|妮娜是您今天在前台的联系人。|Your contact at the front desk today is Nina.~Nina is at the front desk today.~Please ask for Nina at the front desk.~Nina is your contact today.|介绍一个人时，名字后面可以直接接 is 和她负责的工作。

a02|152|酒店换楼层|酒店前台|同行的朋友|告诉朋友新房间在几楼。
We've moved you from the fourth floor to the *sixth* floor. Please collect your new key downstairs.|我们已经把您的房间从四楼换到六楼。请在楼下领取新钥匙。
新房间在几楼？|sixth|fourth|second|six~6~6th~the sixth floor~sixth floor~floor six|from 后是原来的楼层，to 后才是新楼层。
Our new room is on the sixth floor.|我们的新房间在六楼。|We're on the sixth floor now.~Our room is on the sixth floor.~The new room is on the sixth floor.~Our new room is on the 6th floor.~We're now on the sixth floor.|表示在第几层，用 on the 加序数词和 floor。

a03|118|班车周五改站|办公室同事|班车司机|向司机确认周五是否在留言里的新地点停车。
On Fridays the shuttle skips the library. Please check whether it stops outside the *museum* instead.|每周五班车不经过图书馆。请确认它是不是改在博物馆外停靠。
需要向司机核实哪个地点？|the museum|the library|the station|museum~outside the museum|skips 说明不停。whether 引出的新地点仍待确认，不能直接说成确定站点。
Does the shuttle stop outside the museum on Fridays?|班车周五在博物馆外停吗？|Does it stop outside the museum on Fridays?~Do you stop outside the museum on Fridays?~On Fridays, does the shuttle stop outside the museum?~Does the bus stop outside the museum on Fridays?|问固定安排时，单数主语 the shuttle 前面用 does，后面用原形 stop。

a04|117|机场换乘|接机人|刚落地的朋友|告诉朋友从哪个出口出去，以及去哪里等。
Exit B is closed. Take *Exit D* and wait by the taxi stand.|B 出口关闭了。从 D 出口出去，在出租车候车处等。
哪一个出口仍然可以走？|Exit D|Exit B|Exit A|D~the D exit|前一个出口已经关闭。听 Take 后面的出口编号，别忘了等候地点。
Take Exit D and wait by the taxi stand.|从 D 出口出去，在出租车候车处等。|Please take Exit D and wait by the taxi stand.~Use Exit D and wait at the taxi stand.~Take Exit D and wait at the taxi stand.~Go out through Exit D and wait by the taxi stand.|用 take 和 wait 两个原形说出动作顺序，中间用 and 连接。

a05|1|同事现在方便吗？|接线员|来电的客户|解释同事正在做什么，说明他稍后会回电。
Mark is *helping a customer* right now. He'll call back in ten minutes.|马克此刻正在接待一位顾客。他十分钟后会回电。
马克正在做什么？|helping a customer|calling a supplier|writing a report|helping a client~he is helping a customer~help a customer|right now 说的是正在发生的事。in ten minutes 说的是接下来的安排。
Mark is helping a customer. He'll call you back in ten minutes.|马克正在接待顾客，十分钟后给您回电。|He's helping a customer and will call you back in ten minutes.~Mark is helping a customer and will call you back in ten minutes.~He's helping a customer. He'll call you back in ten minutes.~Mark is helping a customer. He'll call back in ten minutes.|先用 is helping 解释当下，再用 will call back 说明接下来会做什么。

a06|148|套餐能换配菜吗？|同行的同事|餐厅服务员|替同事问一问，套餐能不能把薯条换成他说的配菜。
The lunch comes with fries. Could you ask if I can have *some salad* instead?|午餐配薯条。能不能帮我问问是否能换成一些沙拉？
同事想把薯条换成什么？|salad|soup|rice|a salad~some salad~the salad|comes with 介绍原配的东西。instead 前面说出想替换成的配菜。
Could we have some salad instead of fries?|可以把薯条换成沙拉吗？|Can we have salad instead of fries?~Could he have some salad instead of fries?~Could we get salad instead of fries?~Could we have salad instead of fries?~Can we swap the fries for salad?|提出希望对方答应的请求时，疑问句也可以用 some。instead of 后面放要换掉的东西。

a07|103|跨时区会议|项目经理|另一位参会人|告诉同事新日期和开始时间，记得交代时区。
Thursday won't work. Let's meet on *Friday* at three in the afternoon, London time.|周四不行。我们改在伦敦时间周五下午三点见。
会议改到星期几？|Friday|Thursday|Tuesday|on Friday~this Friday|won't work 在这里说时间不合适。新安排里还有 London time 这个重要限定。
Let's meet on Friday at three in the afternoon, London time.|我们伦敦时间周五下午三点见。|Let's meet on Friday at 3 pm London time.~The meeting is on Friday at 3 pm London time.~We're meeting on Friday at three in the afternoon, London time.~Let's meet at 3 pm London time on Friday.~The meeting is on Friday at three in the afternoon, London time.|具体星期几用 on，时刻用 at。跨时区约时间，还应说明用的是哪座城市的时间。

a08|3|火车又换站台了|车站广播|来送站的朋友|朋友还在旧站台等。把最终发车时刻和站台一起告诉他。
One last change. Your train will now leave at *a quarter past ten* from Platform Four. Please keep your ticket.|最后一次调整。您的列车现在改到十点一刻从四号站台发车。请保留车票。
最终发车时刻是几点？|10:15|9:50|10:45|ten fifteen~quarter past ten~10.15~at ten fifteen~at a quarter past ten|a quarter past ten 是十点一刻。把新时间和广播最后的站台号一起记住。
The train will leave at ten fifteen from Platform Four.|列车十点一刻从四号站台发车。|The train will leave at 10:15 from Platform 4.~The train leaves at 10:15 from Platform 4.~The train will leave from Platform 4 at 10:15.~The train will leave from Platform Four at ten fifteen.~The train leaves from Platform Four at ten fifteen.~The train will leave at a quarter past ten from Platform Four.~It leaves at 10:15 from Platform 4.~It will leave at 10:15 from Platform 4.|will 后面用原形 leave。at 引出时间，from 引出发车地点。这两个信息的位置可以互换。

a09|143|租金里包什么？|房东|合租室友|告诉室友哪项不必另外付费，哪项需要付费。
Water is included in the rent. You'll have to pay for *electricity* separately.|房租里包含水费，但电费要另付。
哪一项要另外付？|electricity|water|internet|the electricity~electricity bill~the electricity bill|included 表示已经算在内。separately 表示另外计算。
We don't have to pay extra for water, but we do for electricity.|水费不用另付，但电费要另付。|Water is included, but electricity is extra.~Water is included in the rent, but electricity isn't.~We have to pay extra for electricity, but not for water.~Water is included, but we have to pay for electricity separately.~Water is included in the rent, but electricity is extra.|don't have to 表示不必做。后半句用 do 代替 pay extra，避免重复。

a10|4|推荐一位候选人|招聘同事|面试官|介绍这位候选人有多少年的带队经验。
Eva joined our company five years ago. She has managed a team for *three years*.|伊娃五年前加入我们公司。她带团队已有三年。
她的管理经验有多久？|three years|five years|two years|3~three~3 years~for three years~for 3 years|five years ago 说的是入职时间。has managed 后面的时长才是她的带队经验。
Eva has managed a team for three years.|伊娃带团队已有三年。|She's managed a team for three years.~She has three years of management experience.~Eva has been managing a team for three years.~Eva has managed a team for 3 years.~She has managed a team for 3 years.|现在仍在带队，用 has managed 或 has been managing。时长前用 for。

a11|9|行李最后去了哪里？|酒店门童|同行旅客|告诉同行旅客行李最终被送到了哪里。
Your bags were first taken to reception. They've now been delivered to the *conference room*.|行李一开始送到了前台，现在已经送往会议室。
行李最终送到了哪里？|the conference room|reception|the bedroom|conference room~to the conference room~the meeting room|first 说的是原来的地点。now 标出了更新后的去向。
The bags have been delivered to the conference room.|行李已经被送到了会议室。|The bags were delivered to the conference room.~They've been delivered to the conference room.~Our bags have been taken to the conference room.~The bags are in the conference room now.~Our bags are in the conference room.|行李接受他人的动作。用 have been delivered 可以突出已经送达的结果。

a12|140|样品运费有变|供应商|采购同事|说明订购数量和免运费之间的关系。
For five boxes or more, we cover delivery. Your order is for *six boxes*, so there's no shipping charge.|至少五箱我们就包邮。你们订了六箱，所以这笔订单不收运费。
我们实际订了几箱？|six boxes|five boxes|four boxes|6~six~6 boxes~six boxes of samples|five 是免运费门槛，your order 后面的数字才是实际数量。
We ordered six boxes, so shipping is free.|我们订了六箱，所以免运费。|We ordered 6 boxes, so shipping is free.~Shipping is free because we ordered six boxes.~We ordered six boxes, so delivery is free.~We ordered six boxes, so there's no shipping charge.~We get free shipping because we ordered six boxes.|先说原因，用 so 接结果。改成 because 时，可以把免运费放到前面。

a13|144|客户在等确认|客户|负责发货的同事|把客户的问题转述出来，别把询问说成承诺。
I got the invoice. Could you check whether the samples can go out *tomorrow*?|我收到了发票。能帮我确认一下样品明天能否发出吗？
客户想确认哪一天能不能发货？|tomorrow|today|next week|the next day~the following day|whether 表明客户在询问可能性。发票已经收到了，待确认的是发货时间。
The customer asked if we could ship the samples tomorrow.|客户问我们明天能不能发出样品。|The customer asked whether we could ship the samples tomorrow.~They asked if we could ship the samples tomorrow.~The customer asked if the samples could go out tomorrow.~The customer wants to know if we can ship the samples tomorrow.|用 asked if 或 asked whether 转述问题。这里是当天转述，tomorrow 仍然指明天。

e01|501|给交换生做名牌|新同学|制作名牌的同学|把新同学的名字写对，保留重音。
Hola, soy *Inés*. Mi nombre lleva tilde en la última sílaba.|你好，我是伊内斯。我的名字最后一个音节上有重音符号。
她的名字怎么写？|Inés|Ines|Iñes|soy Inés~me llamo Inés|tilde 指书写的重音符号。这个名字的重音符号写在 e 上。
Se llama Inés.|她叫伊内斯。|Ella se llama Inés.~Su nombre es Inés.~Es Inés.|介绍她用 se llama。写成 Inés，名字开头大写，é 上有重音。

e02|503|补文具|同桌|文具店员|帮同桌向店员要指定数量的铅笔。
Ya tengo un cuaderno. Necesito *dos lápices* para la clase de dibujo.|我已经有一本笔记本。美术课还需要两支铅笔。
还要买什么？|dos lápices|dos cuadernos|un lápiz|2 lápices~necesito dos lápices|ya tengo 说的是已经有的东西。necesito 后面才是还需要买的。
Dos lápices, por favor.|请给我两支铅笔。|Necesito dos lápices, por favor.~Quiero dos lápices.~Necesito dos lápices.~Me da dos lápices, por favor.~2 lápices, por favor.|一支铅笔是 un lápiz，两支变成 dos lápices。z 在这个复数形式里变成 c。

e03|506|介绍室友的家乡|室友|新朋友|告诉朋友这位室友来自哪里。
Soy Ana. Vivo en Madrid, pero soy de *Lima*.|我是安娜。我住在马德里，但我来自利马。
她来自哪座城市？|Lima|Madrid|Lisboa|de Lima~soy de Lima|vivo en 表示现在住在哪里。soy de 后才是家乡。
Ana es de Lima.|安娜来自利马。|Ella es de Lima.~Mi compañera de piso es de Lima.~Es de Lima.~Ana viene de Lima.|soy 是我，换成 Ana 就用 es。说来自哪里时保留 de。

e04|509|广场附近等人|两位朋友|还在路上的同学|转告同学那两位朋友现在在哪里。
Ya no estamos en la plaza. Estamos *delante del teatro*.|我们已经不在广场了。我们在剧院前面。
两人现在在哪里？|delante del teatro|en la plaza|detrás del teatro|frente al teatro~estamos delante del teatro~enfrente del teatro|ya no 表示已经不再。delante 是前面，detrás 是后面。
Están delante del teatro.|他们在剧院前面。|Ellos están delante del teatro.~Mis amigos están delante del teatro.~Están frente al teatro.~Están enfrente del teatro.|他们说自己时用 estamos。转述他们的位置用 están，保留 á 上的重音。

e05|514|面包店什么时候开？|室友|面包店员|代室友询问留言里指定的那一天几点开门。
Sé que hoy abren a las ocho. Pregunta a qué hora abren *el domingo*, por favor.|我知道今天八点开门。请替我问问周日几点开。
还需要问哪天的营业时间？|el domingo|hoy|el sábado|domingo~los domingos|八点说的是今天。pregunta 后面才是还要问的日期。
¿A qué hora abren el domingo?|你们周日几点开门？|¿A qué hora abrís el domingo?~¿A qué hora abre la panadería el domingo?~¿Cuándo abren el domingo?~¿El domingo a qué hora abren?|a qué hora 直接问几点。对 ustedes 用 abren，对 vosotros 用 abrís。

e06|517|下午改去公园|活动领队|队里的朋友|告诉朋友这次集合后，大家要去哪里。
Primero nos vemos en la estación. Después vamos *al parque* a pie.|我们先在车站见面。之后步行去公园。
见面以后步行去哪里？|al parque|a la estación|al cine|parque~el parque~vamos al parque|primero 表示第一步。después 说明接下来的去向。
Después vamos al parque.|之后我们去公园。|Vamos al parque.~Luego vamos al parque.~Vamos al parque a pie.~Después vamos al parque a pie.|去某个地方用 ir a。parque 前的 el 和 a 合成 al。

e07|521|长途车几点到？|长途车司机|接站的人|告诉接站的人长途车的到达时间。
Salimos a las nueve y cuarto. Llegamos a las *once y media*.|我们九点一刻出发，十一点半到达。
几点到达？|11:30|9:15|11:15|once y media~a las once y media~las once y media~a las 11:30~once treinta|salimos 是出发，llegamos 才是到达。media 在这里表示半小时。
El autobús llega a las once y media.|长途车十一点半到达。|Llegamos a las once y media.~El bus llega a las once y media.~Llega a las once y media.~El autobús llega a las 11:30.~Llegamos a las 11:30.|直接报时用 son las once y media。说几点到达时用 llega a las once y media。

e08|524|朋友点了一份汤|同行的朋友|餐厅服务员|按朋友的要求点汤，说清楚不要放什么。
Quiero una sopa *sin queso*, por favor. Con pan, sí.|我想要一份不加奶酪的汤。面包可以要。
汤里不要放什么？|queso|pan|sal|sin queso~el queso|sin 表示不加。末尾的 sí 是在肯定要面包。
Una sopa sin queso, por favor.|请来一份不加奶酪的汤。|Quiero una sopa sin queso, por favor.~Quisiera una sopa sin queso.~Una sopa sin queso y con pan, por favor.~Para mi amigo, una sopa sin queso, por favor.|sin 后面直接跟不要的配料。需要搭配某样东西时用 con。

e09|526|电影临时换场|影院工作人员|一起看电影的朋友|告诉朋友你们改看什么类型的电影。
No quedan entradas para la película de terror. Podemos ver *una comedia* a las ocho.|恐怖片没票了。我们八点可以看一部喜剧。
现在能看什么类型的电影？|una comedia|una película de terror|un documental|comedia~la comedia|no quedan entradas 表示票已卖完。podemos ver 后面是还能看的电影。
Vamos a ver una comedia.|我们打算看一部喜剧。|Vamos a ver una comedia a las ocho.~Podemos ver una comedia.~Veremos una comedia.~Vamos a ver la comedia.|说我们接下来的计划，用 vamos a 加原形 ver。这里说的是这群人的安排。

e10|529|帮忙备餐|朋友|来接你的同学|告诉同学安娜现在正在做什么。
Hola, soy Ana. No estoy estudiando. Estoy *preparando la cena*.|你好，我是安娜。我没在学习。我正在准备晚饭。
安娜正在做什么？|preparando la cena|estudiando|comiendo|preparar la cena~estoy preparando la cena~cocinando la cena|前一句有 no。最后一句用 estoy 加副动词说明正在做的事。
Ana está preparando la cena.|安娜正在准备晚饭。|Está preparando la cena.~Ella está preparando la cena.~Ana está cocinando la cena.~Ana prepara la cena.|把 estoy 换成和 Ana 搭配的 está，preparando 保持不变。

e11|533|接到朋友了吗？|接站的同伴|一起找人的朋友|你也看到了她。用代词告诉朋友你在哪里看到她。
¿Ves a Clara? Está *junto a la salida*, con una mochila roja.|你看见克拉拉了吗？她在出口旁边，背着一个红色背包。
克拉拉在哪里？|junto a la salida|en la entrada|en el tren|al lado de la salida~cerca de la salida~la salida|junto a 表示紧挨着。mochila roja 说明辨认她的另一个特征。
La veo junto a la salida.|我在出口旁边看到她了。|La veo al lado de la salida.~Sí, la veo junto a la salida.~La veo cerca de la salida.~La veo en la salida.|Clara 是这句话里看到的人。用 la 代替她，放在变位动词 veo 前面。

e12|534|全家一起挑礼物|姐姐|店员|说明我们想给爷爷奶奶两个人送什么。
Para mamá ya tenemos un libro. A los abuelos les vamos a regalar *una foto*.|给妈妈的书已经准备好了。我们要送给爷爷奶奶一张照片。
给爷爷奶奶的礼物是什么？|una foto|un libro|dos libros|foto~una fotografía~una foto para los abuelos|a los abuelos 放在前面，后面用 les 指收礼物的两个人。
Les vamos a regalar una foto a los abuelos.|我们要送给爷爷奶奶一张照片。|Vamos a regalarles una foto a los abuelos.~A los abuelos les vamos a regalar una foto.~Queremos regalarles una foto a los abuelos.~Vamos a regalar una foto a los abuelos.|收礼人是复数，用 les。它可以放在 vamos 前，也可以连写到 regalar 后。

e13|538|已经交了哪份作业？|同学|老师|转告老师，巴勃罗已经交了哪份作业。
Soy Pablo. Ya he entregado *el informe*, pero todavía no he enviado las fotos.|我是巴勃罗。我已经交了报告，但还没发照片。
哪样已经交了？|el informe|las fotos|el vídeo|informe~he entregado el informe~ya he entregado el informe|ya 表示已经。todavía no 表示还没有。
Pablo ya ha entregado el informe.|巴勃罗已经交了报告。|Ya ha entregado el informe.~Pablo ha entregado el informe.~Él ya ha entregado el informe.~Pablo ya entregó el informe.|留言中本人用 he entregado。说 Pablo 时换成 ha entregado，也可以用简单过去时表达已完成的动作。

e14|541|旧街区的回忆|老同学|采访者|说明她小时候住在哪里。
Ahora vivo en el centro. De niña *vivía cerca del puerto*.|我现在住在市中心。小时候住在港口附近。
小时候她住在什么地方？|cerca del puerto|en el centro|junto al colegio|el puerto~puerto~cerca de un puerto~junto al puerto|ahora 引出现状，de niña 引出童年的生活背景。
De niña vivía cerca del puerto.|她小时候住在港口附近。|Ella vivía cerca del puerto de niña.~Cuando era niña, vivía cerca del puerto.~De pequeña vivía cerca del puerto.~Vivía cerca del puerto.|描述童年一段时期的居住情况，使用过去未完成时 vivía，保留 í 的重音。

e15|543|展厅里还有人吗？|展馆管理员|准备锁门的同事|告诉同事蓝色展厅里现在还有没有人。
Hay dos visitantes en la sala roja. En la sala azul *no hay nadie*.|红色展厅里有两位访客，蓝色展厅里没有人。
蓝色展厅里有谁？|nadie|dos visitantes|una guía|no hay nadie~ninguna persona|dos visitantes 说的是红色展厅。听清 azul 后面的否定信息。
No hay nadie en la sala azul.|蓝色展厅里没有人。|En la sala azul no hay nadie.~La sala azul está vacía.~No queda nadie en la sala azul.~Nadie está en la sala azul.|nadie 放在 hay 后时保留前面的 no。若 nadie 已经在动词前，就不再加 no。

e16|547|乐队招新|报名者|乐队负责人|向负责人介绍报名者弹吉他多久了。
Canto desde enero, pero toco la guitarra desde hace *cuatro años*.|我从一月开始唱歌，但我弹吉他已经四年了。
弹吉他有多久了？|cuatro años|cuatro meses|un año|4 años~desde hace cuatro años~desde hace 4 años~cuatro|desde enero 是唱歌的起点。desde hace 后面是已经持续的时长。
Toca la guitarra desde hace cuatro años.|这位报名者弹吉他已经四年了。|Lleva cuatro años tocando la guitarra.~Toca la guitarra desde hace 4 años.~Hace cuatro años que toca la guitarra.~Lleva 4 años tocando la guitarra.|从报名者的 toco 转成第三人称 toca。持续了多久可以用 desde hace 加时长。

e17|551|周日出行建议|当地朋友|旅伴|把朋友的建议转达给旅伴，保留商量的语气。
El autobús es más barato, pero en tu lugar yo iría *en tren*. Es más rápido.|公交车更便宜，但换作你我会坐火车。火车更快。
朋友实际推荐哪种出行方式？|en tren|en autobús|en coche|el tren~tren~ir en tren|pero 之后才是个人建议。iría 是 ir 的条件式。
En tu lugar, yo iría en tren.|换作你，我会坐火车。|Yo iría en tren.~Iría en tren.~En tu lugar iría en tren.~Yo que tú, iría en tren.~Podríamos ir en tren.|用 iría 提建议，语气比直接说 iré 更有商量的余地。

e18|552|同事代收包裹|前台同事|等包裹的朋友|说明你到达前，谁已经取走了包裹。
Cuando llegaste, *Carlos* ya había recogido el paquete. Se lo llevó a la oficina.|你到达时，卡洛斯已经取走包裹，带去办公室了。
先取走包裹的是谁？|Carlos|Laura|Pablo|fue Carlos~lo recogió Carlos|ya había recogido 说明取件早于到达。后一句交代了包裹的去向。
Cuando llegué, Carlos ya había recogido el paquete.|我到时，卡洛斯已经取走了包裹。|Carlos ya había recogido el paquete cuando llegué.~Carlos había recogido el paquete antes de que yo llegara.~Antes de que llegara, Carlos ya había recogido el paquete.~Cuando llegué, Carlos ya lo había recogido.|别人对你说 llegaste。改成你自己讲述，用 llegué，之前已完成的动作仍用 había recogido。

e19|556|排练提前了|剧团负责人|一起排练的朋友|你也想约朋友一起去。说说希望朋友明天几点来。
La sala abre a las seis. Espero que vengas mañana a las *seis y cuarto* para ensayar.|排练厅六点开门。我希望你明天六点一刻来排练。
希望对方几点来？|6:15|6:00|6:45|seis y cuarto~las seis y cuarto~a las seis y cuarto~a las 6:15~seis quince|六点是开门时间。希望对方到场的时间多了一刻钟。
Espero que vengas mañana a las seis y cuarto.|我希望你明天六点一刻来。|Espero que mañana vengas a las seis y cuarto.~El director espera que vengas mañana a las seis y cuarto.~Espero que vengas mañana a las 6:15.~Espero que vengas a las seis y cuarto mañana.|希望对方来，用 espero que 加虚拟式 vengas。说确定的安排时，才用 sé que vienes 一类的表达。

e20|558|别碰那扇门|剧场引导员|同来的朋友|提醒朋友不要打开哪一扇门，并指出可以走的门。
No abras la *puerta roja*. Entra por la puerta verde, por favor.|不要开红门。请从绿门进去。
不能打开的是哪扇门？|la puerta roja|la puerta verde|la puerta azul|puerta roja~roja~la roja|no abras 是否定指令。entra 则告诉对方可以从哪里进入。
No abras la puerta roja. Entra por la verde.|不要打开红门。从绿门进去。|No abras la puerta roja, entra por la puerta verde.~No abras la puerta roja. Usa la puerta verde.~Entra por la puerta verde y no abras la roja.~No abras la roja, entra por la verde.|给熟人提要求时，肯定指令用 entra。禁止打开用 no abras，后面提到的门可以省掉 puerta。`.split('\n\n').map(parse)
  const byID=new Map(items.map(m=>[m.id,m]))
  const list=units=>units.map(u=>byID.get(u.id)).filter(Boolean)
  const tasks=()=>{
    const out={}
    for (const m of items) {
      const [voice,reply,rate,lang]=cast[m.id[0]]
      out[m.prompt.src]=[m.prompt.text,voice,rate,lang]
      out[m.reply.src]=[m.reply.text,reply,rate,lang]
    }
    return out
  }
  return {items,byID,list,tasks}
})()
if(typeof module!=='undefined')module.exports=VoiceBook
