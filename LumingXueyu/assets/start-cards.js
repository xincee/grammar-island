// Dedicated examples. None are drawn by or fed into the graded course pool.
// Paired forms address the same lesson. Column order: Chinese scene, sentence,
// answer, two alternatives, teaching explanation.
const StartCards=(()=>{
  const book={}
  let place,station
  const path=(id,title,notes)=>{place=book[id]={title,notes,groups:[]}}
  const group=(name,teacher,prop)=>{station={name,teacher,prop,cards:[]};place.groups.push(station)}
  function pair(topic,goal,...samples){
    const forms=samples.map(s=>{
      const [cue,prompt,answer,b,c,why]=s.split('|')
      return {cue,prompt,choices:[answer,b,c],why}
    })
    station.cards.push({topic,goal,forms})
  }
  path('primary','小海豹的出海日','和俊毅一起准备野餐，走到码头，再给朋友写张明信片。')
  group('和谁一起去','梦颖','map')
  pair(100,'找出谁在做这件事',
    '俊毅和我一起带篮子。|Junyi and I are ready. ___ carry the basket.|We|Us|Our|带篮子的是“俊毅和我”。把两个人合起来做动作，就用 We。Us 放在 help us 里，Our 后面跟东西的名字。',
    '米娅和我一起看海鸥。|Mia and I sit down. ___ watch the gulls.|We|Us|Our|先问“谁在看？”答案是“我们”。说我们做什么用 We，别人看见我们才说 see us。')
  pair(145,'介绍自己和朋友',
    '我在船上。|I ___ on the blue boat.|am|is|are|先找 I。它和 am 是一对。说俊毅在船上才用 Junyi is，说大家在船上用 We are。',
    '俊毅在我旁边。|Junyi ___ next to me.|is|am|are|Junyi 是一个名字，说的是他自己。把名字换成 he，读成 He is next to me。')
  pair(101,'说清东西是谁的',
    '这是她的帽子。|Mia has a red hat. This is ___ hat.|her|she|hers|空格后面还有 hat，就说 her hat。说 She has a hat 时 she 在做事。帽子已经说过，才可以说 It is hers。',
    '我们要带上自己的地图。|We need ___ map for the trip.|our|we|ours|map 还在后面，前面用 our 说明是我们的。说 The map is ours 时，ours 才可以自己站在句尾。')
  group('每天的小任务','丹妮','ticket')
  pair(0,'讲一个人平常做的事',
    '每天早上，俊毅先检查船。|Junyi ___ the boat every morning.|checks|check|checking|every morning 说平常的习惯。做事的只有俊毅，check 后加 s。说 We check the boat 才用 check。',
    '米娅每周都在这儿画画。|Mia ___ here every week.|paints|paint|painting|画画的是 Mia 一个人。说她平常做什么用 paints。painting 要和 is 一起才能说她正在画。')
  pair(146,'说一个人有什么',
    '他有一只黄色水壶。|He ___ a yellow bottle.|has|have|having|看到 He，就把 have 变成 has。把 He 换成 I 或 We，再用 have。',
    '两个孩子带着一张地图。|The two children ___ one map.|have|has|having|看人数时，要数前面拿地图的人。两个孩子就是 they，所以用 have，和后面有几张地图无关。')
  pair(118,'问平常做不做一件事',
    '想问米娅是否常来这里。|___ Mia come here often?|Does|Do|Is|come 是动作。问 Mia 一个人的习惯，把 Does 放在前面，后面的 come 不再加 s。',
    '你想问小伙伴们平时走路去不去码头。|___ they walk to the pier every day?|Do|Does|Are|问 they 平常做什么，先说 Do they，再接 walk。Are they walking 问的是正在走吗。')
  group('看，海边有动静','章意','shell')
  pair(1,'描述眼前的动作',
    '看，海豹正在挥手！|Look! The seal ___ at us right now.|is waving|wave|waving|只有一只海豹，正在挥手要一起说 is waving。单独写 waving 会缺一个 is。',
    '快看，两只小鸟正飞过我们头顶。|Look! Two birds ___ over us right now.|are flying|is flying|flying|two birds 是两只鸟。描述眼前动作，把 are 和 flying 一起说出来。')
  pair(117,'告诉同伴下一步做什么',
    '请把门关好。|Please ___ the little gate.|close|closes|closing|直接请别人做事，please 后面放原来的动作词 close。这里不用说是谁在关门。',
    '请把雨伞带上。|Please ___ your umbrella.|take|takes|taking|直接请同伴带东西，说 Please take。takes 适合说 He takes，而这里是对同伴说话。')
  pair(136,'问清地点或时间',
    '你想知道野餐篮在哪儿。|“___ is our basket?” “Under the tree.”|Where|When|Who|Under the tree 说的是位置，所以用 Where 问在哪儿。When 问时间，Who 问人。',
    '你想知道船几点走。|“___ does the boat leave?” “At nine.”|When|Where|Who|At nine 说九点。问什么时候用 When，问地点才用 Where。')
  group('昨天与明天','成斌','book')
  pair(2,'写下已经发生的事',
    '昨天我们捡了六个贝壳。|Yesterday we ___ six shells.|found|find|finding|Yesterday 把事情放在昨天。find 的过去式是 found。试着连起来读 We found six shells。',
    '上周日他们骑车到了海滩。|Last Sunday they ___ to the beach.|rode|ride|riding|Last Sunday 已经过了。骑车的 ride 讲过去要换成 rode。')
  pair(103,'说清出发时间',
    '六点在桥边碰头。|Meet me by the bridge ___ six o’clock.|at|on|in|六点是钟面上的一个点，用 at。周日用 on Sunday，六月用 in June。',
    '我们星期五再来。|We come back ___ Friday.|on|at|in|Friday 是一整天，前面用 on。说具体几点才用 at。')
  pair(3,'说接下来会做什么',
    '我答应明天把照片带来。|I will ___ the photos tomorrow.|bring|brings|brought|will 已经说了接下来会做什么，后面直接用 bring。brought 是讲过去带来了。',
    '他们下周会再来看俊毅。|They will ___ Junyi again next week.|visit|visits|visited|will 后面放原来的动作词 visit，不按时间或人数变。')
  path('middle','一张失物招领单','社团的相机不见了。读留言、问同学，找回今天拍的照片。')
  group('谁的相机','梦颖','ticket')
  pair(101,'把人和物品连起来',
    '我们借了她的相机。|Nora let us use ___ camera.|her|hers|she|camera 已经写出来了，把 her 放在它前面。要是换成 The camera is hers，就不用重复 camera 了。',
    '他们把自己的三脚架放在走廊里。|They left ___ tripod in the hall.|their|theirs|them|名词 tripod 前要说明是谁的，用 their。theirs 能单独代替 their tripod。them 指人，常放在动作后面。')
  pair(100,'区分做事的人和动作指向的人',
    '他在值班，我请他帮忙。|Leo was on duty. I asked ___ for help.|him|he|his|I 是发出请求的人。ask 后面接被请求的那个人，所以用 him。换成他来问，就是 He asked me。',
    '我们到时，老师正在等我们。|Our teacher was waiting for ___ at the gate.|us|we|our|for 后面是被等的人，所以用 us。换成我们等别人时才说 We are waiting。')
  pair(119,'看懂名字后面的所属关系',
    '一个男孩的书包里有一张收据。|The receipt was in the ___ backpack.|boy’s|boys’|boys|一个男孩是 boy，在后面加 ’s 表示他的。boys’ 表示多个男孩的，和线索不符。',
    '这是一间几位老师共用的办公室。|The posters were in the ___ shared office.|teachers’|teacher’s|teachers|多位老师是 teachers，末尾已有 s，只在 s 后面加撇号。teacher’s 只表示一位老师的。')
  group('采访值班同学','丹妮','book')
  pair(118,'向一个人询问习惯',
    '问值班同学阿里是否经常用这间屋子。|___ Ali usually use this room?|Does|Do|Has|use 是动作，问 Ali 平常做不做，用 Does Ali use。Has 后面若表示做过，要把 use 换成 used。',
    '问摄影室每天下午是否开门。|___ the photography room open every afternoon?|Does|Do|Have|这里把 open 当作开门这个动作，the photography room 是一个房间，问句开头用 Does。')
  pair(0,'看主语决定动作词的形式',
    '阿里每晚都锁柜子。|Ali ___ the cabinet every evening.|locks|lock|locking|Ali 是一个人，every evening 表示习惯，所以用 locks。换成 We 就用 lock。',
    '社团成员每周五归还钥匙。|The members ___ the keys every Friday.|return|returns|returning|members 是多位成员，可以换成 they。平常做的事说 They return，不加 s。')
  pair(121,'把频率词放到合适的位置',
    '相机通常放在架子上。|The camera ___ on this shelf.|is usually|usually be|is usual|usually 表示通常，放在 is 后面。usual 是形容词，不能在这里表示出现的频率。',
    '管理员从来没有迟到过。|The librarian ___ late for work.|is never|never be|is no|never 表示从不，放在 is 后面。no 通常放在名词前面，不能直接跟 late。')
  group('还原昨天的行动','章意','map')
  pair(2,'把动作放回过去',
    '昨天下午四点，琳带走了箱子。|Lin ___ the case at four yesterday.|took|takes|take|at four yesterday 指过去的时间点。take 要换成过去式 took，不用现在时 takes。',
    '昨晚我在长椅下看见一个镜头盖。|I ___ a lens cap under the bench last night.|saw|see|seen|last night 已经结束。see 的过去式是 saw，seen 要和 have 或 had 等一起用。')
  pair(1,'区分习惯和正在发生的动作',
    '听，米娅正在楼下打电话。|Listen! Mia ___ someone downstairs now.|is calling|calling|are calling|Mia 是一个人，正在打电话要把 is 放在 calling 前面。只有 calling 还不成句。',
    '你看，两个人正在查看照片。|Look! They ___ the photos right now.|are checking|is checking|checks|They 指两人，正在查看是 are checking。is 只配一个人。')
  pair(138,'说出已经做好的打算',
    '他们已经约好，午饭后去找门卫。|They are going to ___ the guard after lunch.|ask|asked|asking|are going to 表示打算，to 后面接 ask。前面已有 going，不用再把 ask 变成 asking。',
    '我计划课后看看录像。|I am going to ___ the video after class.|watch|watched|watching|计划要看，am going to 后跟 watch。watched 会把动作写成过去式。')
  group('把线索交给老师','成斌','shell')
  pair(10,'说清条件和可能的结果',
    '如果找到相机，我们就打电话。|If we ___ the camera, we will call you.|find|found|finding|说将来可能实现的条件，if 这半句用一般现在时 find。结果那半句再用 will。',
    '如果他认出这个包，就会告诉我们。|If he ___ the bag, he will tell us.|recognizes|recognize|recognized|if 里的事还可能发生，用现在时。主语是 he，recognize 末尾加 s。')
  pair(104,'在 can 后面接动作',
    '你能在名单上找到她吗？|Can you ___ her name on the list?|find|found|finding|Can 提到开头，后面的动作仍用原形 find。把它还原成 You can find 就很清楚。',
    '我们应该先查借用记录。|We should ___ the loan record first.|check|checks|checked|should 说应该，后面的 check 不随人或时间变化。')
  pair(11,'给人和事物补充线索',
    '需要找到借走箱子的学生。|We need the student ___ borrowed the case.|who|where|whose|空格指 the student，而且这个人做了 borrowed 这个动作，用 who。whose 后面通常要带东西的名字。',
    '找到了能打开这个柜子的钥匙。|Here is the key ___ opens the cabinet.|which|who|where|线索说的是 the key，钥匙自己充当 opens 的主语，所以用 which。where 只能说明地点。')
  path('senior','灯塔观测站的报告','和同学核对观测日志，解释一次停电，再给展览写说明。')
  group('把时间排清楚','梦颖','book')
  pair(139,'区分具体的过去和延续到现在',
    '日志给出了准确的过去日期。|We ___ the first sample on 3 May last year.|collected|have collected|have been collecting|on 3 May last year 把采样放在已经结束的时间里，用 collected。现在完成时不和这种明确结束的过去时间连用。',
    '观测站至今仍归学校所有。|The school ___ this station since 2018.|has owned|owned|is owning|since 2018 给出起点，拥有的状态一直持续到现在，用 has owned。own 表示拥有，通常不说 is owning。')
  pair(4,'看出 have 后缺少哪种形式',
    '我们已经写好了两份摘要。|We have already ___ two summaries.|written|wrote|write|have already 后面的 write 要变成过去分词 written。wrote 是没有 have 时用的一般过去式。',
    '设备已被他们带到岸边。|They have ___ the equipment to shore.|taken|took|taking|have 后用过去分词 taken。比较 They took it yesterday 和 They have taken it。')
  pair(109,'找出两个过去动作中更早的一个',
    '九点到站，八点雨就停了。|By the time we arrived at nine, the rain ___ already stopped.|had|has|will have|参照点 arrived 已在过去。雨停得更早，用 had stopped。has stopped 的参照点是现在。',
    '风暴来时，最后一条船早已离开。|When the storm began, the last boat ___ already left.|had|has|will have|began 把参照点放在过去。离开在那之前已经完成，写 had left。')
  group('把记录连成段','章意','map')
  pair(11,'补出修饰名词的那句话里缺少的成分',
    '找出装有电池的箱子。|Please mark the box ___ contains the batteries.|that|where|whose|contains 前面缺做动作的东西，正是 the box。that 在从句中作主语，where 只能补地点，whose 后要带名词。',
    '找到设计传感器的人。|We interviewed the engineer ___ designed the sensor.|who|whom|where|设计传感器的人是 engineer。空格在 designed 前做主语，用 who。whom 用于宾语，不能在这里做主语。')
  pair(140,'读懂两个事实之间的关系',
    '由于照明不足，他们推迟了测量。|They postponed the survey ___ there was too little light.|because|despite|because of|后面是完整的 there was 句子，说明原因，用 because。because of 后应改成名词短语，如 because of the poor light。',
    '尽管浪高，码头还是开着的。|___ the waves were high, the pier stayed open.|Although|Despite|Because of|“尽管”后面是完整的 the waves were high，选 Although。用 Despite 要改成 Despite the high waves。')
  pair(132,'理解逗号后的补充说明',
    '两道逗号之间补充说明望远镜的来历。|Our telescope, ___ arrived last week, is already in use.|which|that|what|逗号隔开的是补充信息。指前面的 telescope 用 which，这种非限定性定语从句不能用 that。what 本身不需要前面的名词。',
    '后半句评价了前面整件事。|The signal returned at dawn, ___ surprised us all.|which|that|what|令大家意外的是“信号在黎明恢复”整件事。逗号后用 which 接住这个事实。that 不能在这里引出补充说明。')
  group('要是当时……','成斌','shell')
  pair(110,'描述和当前事实不同的情况',
    '目前没有备用电池，假设现在有。|If we ___ a spare battery now, we could run the test.|had|will have|would have|could run 和 now 一起说明这是对现在的假设。if 里用 had 表示与现实有距离，不代表真的过去拥有过。',
    '站里没有备用灯，想象如果配备了。|If the station ___ a backup light, we would feel safer now.|had|would have|has had|这里不是汇报实际设备，而是假设现在有一盏灯。结果用 would feel，条件一边用 had。')
  pair(10,'给未来可能发生的事加条件',
    '明天气象条件可能改善。|If the weather ___ tomorrow, we will go out.|improves|improve|will improve|will go 表示将来的结果。if 里通常用一般现在时说这个条件，weather 按单数处理，选 improves。',
    '如果电量降到一半，就关闭屏幕。|If the battery level ___ below 50%, we will turn off the screen.|falls|fall|will fall|决定动词形式的是 level，不是百分数。未来的条件用现在时，单数 level 配 falls。')
  pair(113,'回看过去没能实现的条件',
    '昨晚没有检查接线，事后回想。|If we ___ the cable last night, we would have noticed the fault.|had checked|would check|will check|结果是 would have noticed，表示过去本来能发现。条件写成 if we had checked，说明当时其实没有检查。',
    '昨天没有及时收到预警。|If we had received the warning, we ___ the equipment before the storm.|would have moved|will move|would move|暴风雨已经过去，设备也没来得及搬。if 里是 had received，结果用 would have moved 指过去没有实现的动作。')
  group('写好展览说明','丹妮','book')
  pair(159,'判断名词和后面的动作是谁做谁受',
    '照片是志愿者拍的。|The photos ___ by volunteers are on the wall.|taken|taking|took|照片是被拍下的。photos taken by volunteers 相当于 photos that were taken by volunteers。句子已有 are，不能再直接塞进一个 took。',
    '正在检查仪器的是学生。|The students ___ the instruments are in our class.|checking|checked|are checking|学生主动检查仪器，用 checking 缩短 who are checking。句子的主要动词已经是 are，不能再直接插入 are checking。')
  pair(9,'把做事的对象放到前面',
    '海图是去年由团队绘制的。|The chart ___ by our team last year.|was drawn|was drawing|drew|chart 是被画出来的。时间在去年，用 was 加 draw 的过去分词 drawn。',
    '这些样本每天都有人检查。|These samples ___ every day.|are inspected|is inspected|inspect|samples 是复数，也是被检查的对象，用 are inspected。inspect 会让样本变成检查者。')
  pair(114,'让句首的分词和后面的主语对得上',
    '从山顶望去，灯塔很小。|___ from the hill, the lighthouse looks tiny.|Seen|Seeing|To see|后面主语是 lighthouse。灯塔是被看见的，用 Seen。用 Seeing，主语就得是站在山上看的人。',
    '技术员先完成测试，然后提交报告。|___ the tests, the technician submitted the report.|Having completed|Having been completed|Completed|完成测试的是 technician 本人，而且先测试再提交。用 Having completed 表示主动且先完成。')
  path('adult','在海岛安排一次会面','接待来访的同事，约时间、问路，再发一条简短的确认消息。')
  group('介绍来访的人','梦颖','ticket')
  pair(145,'选对介绍人的 be 动词',
    '介绍两位来访的工程师。|These visitors ___ engineers from our Shanghai office.|are|is|am|先把 these visitors 换成 they。They are engineers 里用 are。一个人用 is，介绍自己用 I am。',
    '介绍负责翻译的同事。|My colleague Lin ___ our interpreter today.|is|are|am|前面有好几个词，但说的是 Lin 一个人。换成 She is our interpreter 就能看出要用 is。')
  pair(100,'弄清谁联系谁',
    '客户昨天给我打了电话。|The client called ___ yesterday.|me|I|my|打电话的是客户，接电话的是我。动词 called 后面用 me。我主动打电话才说 I called the client。',
    '访客正在等我们。|The visitors are waiting for ___.|us|we|our|for 后面放被等的人，用 us。把我们换到前面做事，才说 We are waiting。')
  pair(101,'把出行信息说清楚',
    '把你们的预订号发来。|Please send me ___ booking number.|your|yours|you|后面已经有 booking number，用 your 表示谁的。直接说 The number is yours 时才用 yours。',
    '他们需要打印自己的车票。|They need to print ___ tickets.|their|theirs|them|tickets 前面用 their，组成“他们的票”。theirs 已经包括票这个意思，后面不再接 tickets。')
  group('问清班次和路线','丹妮','map')
  pair(118,'把陈述变成一个问题',
    '问摆渡车是否在酒店停靠。|___ the shuttle stop at the hotel?|Does|Do|Is|stop 表示停靠，主语 shuttle 是单数。问平常的路线，用 Does the shuttle stop。Is 后面不能直接接动作原形 stop。',
    '问几位同事是否需要收据。|___ your colleagues need a receipt?|Do|Does|Are|colleagues 指多人，用 Do 开头。need 表示需要，在这里是动作词，不能直接写 Are your colleagues need。')
  pair(0,'读懂固定班次',
    '按时刻表，每天六点有一班船。|The last ferry ___ at six every day.|leaves|leave|leaving|时刻表中的固定安排用一般现在时。the last ferry 是单数，leave 变成 leaves。',
    '前台每天早晨开门。|The front desk ___ at seven each morning.|opens|open|opening|说每天重复的安排，the front desk 可以换成 it，后面用 opens。')
  pair(136,'让问题和需要的信息对上',
    '想知道要去哪个入口。|“___ entrance should we use?” “The north one.”|Which|When|How long|对方给出了北入口，问题在几个入口中做选择。用 Which 加 entrance。When 问时间，How long 问多久。',
    '问接驳车多久一班。|“___ does the shuttle run?” “Every fifteen minutes.”|How often|How far|How long|Every fifteen minutes 表示频率。How often 问多久一次，How far 问距离，How long 问持续时间。')
  group('临时调整行程','成斌','shell')
  pair(3,'说明接下来要做的事',
    '我现在决定把新地址发给你。|I’ll ___ you the new address now.|send|sent|sending|I’ll 是 I will。will 后面直接接动词原形 send。sent 说的是已经发出去了。',
    '我们会在车站接大家。|We will ___ you at the station.|meet|met|meeting|将来的安排用 will meet。will 已经说明时间，meet 不再变形。')
  pair(103,'按时间的精确程度选介词',
    '会面定在周二。|Let’s meet ___ Tuesday.|on|in|at|Tuesday 指具体的一天，用 on。月份用 in，时刻用 at。',
    '请在八点半到达。|Please arrive ___ 8:30.|at|in|on|8:30 是具体时刻，用 at。若写明星期，用 on Tuesday at 8:30。')
  pair(104,'提出礼貌请求',
    '请对方确认会议室。|Could you ___ the room number, please?|confirm|confirmed|confirming|Could 在这里让请求更客气，后面还原成 you could confirm，就能看出要用 confirm。',
    '问能不能把箱子放在前台。|May I ___ my bag here until noon?|leave|left|leaving|May I 后直接接 leave。left 是讲已经留下了东西，不是询问能否寄存。')
  group('发一条确认消息','章意','book')
  pair(4,'汇报到现在为止的进展',
    '到目前为止，我们已经收到两份回复。|So far, we have ___ two replies.|received|receive|receiving|so far 把起点连到现在。have 后面接过去分词 received，表示截至目前已收到。',
    '报告说，团队已经预订了两间房。|Our team has already ___ two rooms.|booked|book|booking|has already 后面接 book 的过去分词 booked，重点是房间现在已经订好了。')
  pair(2,'确认过去完成的事',
    '昨天我付了定金。|I ___ the deposit yesterday.|paid|pay|paying|yesterday 表示过去，pay 的过去式是 paid。哪怕现在还保留收据，付款动作也发生在昨天。',
    '昨天早上她改了预订。|She ___ the booking yesterday morning.|changed|changes|change|yesterday morning 是结束了的时间。change 以 e 结尾，加 d 变成 changed。')
  pair(108,'把问句放进委婉的请求里',
    '到前台后，礼貌地问会场在哪一层。|Could you tell me which floor ___ on?|the meeting room is|is the meeting room|does the meeting room|外层的 Could you tell me 已经在提问了。里面顺着说 the meeting room is on …，把哪一层 which floor 提到前面，其余顺序不变。',
    '想知道最后一班车什么时候走。|Do you know when ___?|the last bus leaves|does the last bus leave|leaves the last bus|Do you know 已经承担了提问。when 后面用陈述顺序，先说 the last bus，再说 leaves。')
  path('spanish','小镇集市的一天','帮小摊主整理招牌、介绍商品，再约朋友逛集市。')
  group('认读集市招牌','梦颖','book')
  pair(502,'按名词的阴阳性搭配冠词',
    '招牌上写着“这张桌子是白色的”。|___ mesa es blanca.|La|El|Los|mesa 是阴性单数，前面用 La。El 用在阳性单数名词前，Los 是阳性复数。',
    '告诉客人，蓝色的书只要两欧元。|___ libro azul cuesta dos euros.|El|La|Las|先找要卖的东西 libro。这是阳性单数，前面用 El。La 和 Las 分别配阴性单数和阴性复数。')
  pair(500,'认出不单独发音的 h',
    '向摊主罗莎打招呼，填入首字母。|¡___ola, Rosa!|H|J|G|打招呼是 ¡Hola!。最前面的 h 通常不发音，拼写时仍要写上。j 会发出不同的声音。',
    '把“今天”写成西班牙语，填入首字母。|___oy es viernes.|H|J|F|hoy 是今天。h 在这里不发音，实际听到的是后面的 oy，写的时候仍有 H。')
  pair(503,'表示不止一件商品',
    '摊位上有四个苹果。|Hay cuatro ___ en el puesto.|manzanas|manzana|manzanes|manzana 以普通元音结尾，表示多个时在末尾加 s，保留原来的 a。',
    '我要买两张海报。|Quiero comprar dos ___.|carteles|cartel|cartels|cartel 以辅音 l 结尾，复数加 es，变成 carteles。dos 提醒这里不止一张。')
  group('找人和摊位','丹妮','map')
  pair(510,'区分身份和位置',
    '卢西亚是我的邻居。|Lucía ___ mi vecina.|es|está|están|vecina 说的是身份，用 ser。Lucía 是一个人，所以说 es。está 常用来说明她在哪儿。',
    '摊主现在在广场。|El vendedor ___ en la plaza ahora.|está|es|están|en la plaza 说这个人现在的位置。用 estar，主语是单数的 el vendedor，所以选 está。')
  pair(508,'把肯定句变成否定句',
    '我不卖花。|Yo ___ vendo flores.|no|sin|ningún|把 no 放在动作词 vendo 前面，表示不卖。sin 后面可以跟名词，如 sin flores，表示没有花。',
    '摊主不住在这里。|La vendedora ___ vive aquí.|no|sin|nada|说“不住”，把 no 放在 vive 前面。nada 表示什么东西也没有，不能直接代替这里的 no。')
  pair(511,'区分有没有和在哪里',
    '广场上有一家咖啡馆。|En la plaza ___ una cafetería.|hay|están|son|第一次介绍某处有一家咖啡馆，用 hay。想说那家咖啡馆在哪里，可以说 La cafetería está en la plaza。',
    '说出指定的两个摊位在什么位置。|Los dos puestos ___ junto al banco.|están|hay|está|Los dos puestos 已经指明是哪两个摊位。说明位置用 estar，复数变成 están。')
  group('摊主的日常','章意','ticket')
  pair(512,'按人称改变 -ar 动词',
    '我每天在市场工作。|Yo ___ en el mercado todos los días.|trabajo|trabaja|trabajan|trabajar 去掉 ar，主语 yo 时加 o。trabaja 配 él 或 ella，trabajan 配 ellos。',
    '我们用现金买面包。|Nosotros ___ pan en efectivo.|compramos|compro|compra|comprar 去掉 ar，nosotros 加 amos。compro 只有我一个人，compra 是他或她买。')
  pair(507,'让颜色和商品搭配',
    '我要那条红裙子。|Quiero la falda ___.|roja|rojo|rojas|falda 是阴性单数，颜色也要用阴性单数 roja。rojo 是阳性，rojas 是复数。',
    '这些黄色柠檬很香。|Los limones ___ huelen muy bien.|amarillos|amarillo|amarillas|los limones 是阳性复数，所以颜色用 amarillos。看 los 也能帮你找到词尾 os。')
  pair(518,'用好常见的不规则动词',
    '我每天步行去市场。|Yo ___ al mercado a pie cada día.|voy|va|vamos|ir 表示去，yo 对应 voy。va 表示他或她去，vamos 表示我们去。',
    '我亲手做这些篮子。|Yo ___ estas cestas a mano.|hago|hace|hacemos|hacer 在 yo 后面有特殊形式 hago。hace 配 él 或 ella，hacemos 配 nosotros。')
  group('约朋友再来','成斌','shell')
  pair(526,'用 ir a 表达接下来的安排',
    '明天我们要去参观市场。|Mañana vamos ___ visitar el mercado.|a|de|por|说“打算做”，用 ir 的变位加 a，再接动词原形。这里是 vamos a visitar。',
    '今晚我要做饭。|Esta noche voy a ___ para mis amigos.|cocinar|cocino|cocinando|voy 已经变成适合 yo 的形式，a 后面保留原形 cocinar。')
  pair(520,'表达饥饿或需要',
    '逛了一上午，我饿了。|Después del paseo, yo ___ hambre.|tengo|soy|estoy|西班牙语说饿用 tener hambre。说我饿了用 tengo hambre，不能直接用 soy 或 estoy 接 hambre。',
    '孩子们渴了。|Los niños ___ sed.|tienen|tiene|están|渴了用 tener sed。los niños 是好几个孩子，tener 用复数 tienen。')
  pair(527,'留意喜欢的东西有几样',
    '我喜欢这些橙子。|Me ___ estas naranjas.|gustan|gusta|gusto|看后面的 estas naranjas，是多个橙子，所以动词用 gustan。Me 说明喜欢的人是我。',
    '我们的朋友们喜欢这家咖啡馆。|A nuestros amigos les ___ esta cafetería.|gusta|gustan|gustamos|喜欢的人虽然有好几个，但吸引人的是一家咖啡馆，所以选 gusta。les 已经说明是谁喜欢。')
  return book
})()
if(typeof module!=='undefined')module.exports=StartCards
