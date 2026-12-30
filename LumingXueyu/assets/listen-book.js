// Two listening decisions per dialogue. The cue is quoted from the actual
// recording so the feedback can highlight and replay exactly the evidence.
const ListenBook = (() => {
  const rows = {
    k01:[
      ['2-3','eight, too','Mia 和 Sam 的年龄有什么关系？','一样大','Sam 大一岁','Mia 大一岁','后一个人说了 too，意思是自己也八岁。'],
      ['6-8','an umbrella','男孩手里拿的是什么？','一把雨伞','一只风筝','一个球','先听到的是猜测。听清 No 后面的回答，晴天也可以带伞。']],
    k02:[
      ['2-3','Max Li and Max Wang','看到帽子里的名字，为什么还找不到主人？','班里有两个人叫 Max','帽子上没写班级','名字被擦掉了','注意 and 连接的两个名字。他们还在同一个班。'],
      ['6-7','the third classroom on the left','去四班，应该找哪一间？','左边第三间','右边第三间','左边第四间','Four 是班号，third 才是教室的位置。']],
    k03:[
      ['0-1','I don’t like them','Nina 对香蕉的感觉是？','她不喜欢','她最爱吃','她从没吃过','先说喜欢的是 Oscar。Nina 手里有香蕉，是因为妈妈每天都给她。'],
      ['7-8','Your orange is for Eric','按照提议，Eric 会收到什么？','橙子','葡萄','香蕉','留意 for 后面的人名。葡萄原来是 Eric 的。']],
    k04:[
      ['0-2','two pencils','文具盒里有什么？','两支铅笔','一块橡皮','两把尺子','橡皮是正在找的东西。听 No 后面实际看到了什么。'],
      ['7-9','my long ruler','手伸不进去，伙伴建议用什么？','一把长尺子','两个大箱子','一支铅笔','箱子是位置线索。Use 后面才是可以借用的工具。']],
    k05:[
      ['2-4','Left, please','为了看见奶奶，手机该往哪边转？','往左','往右','往上','问题里左右都出现了，回答只选了其中一边。'],
      ['5-7','Dad and I','谁正在做蛋糕？','爸爸和孩子','爷爷和奶奶','孩子和奶奶','听清 and 连接的两个人。for you 说的是蛋糕要送给谁。']],
    k06:[
      ['2-4','too hard for her','店员为什么觉得苹果不合适？','妹妹牙不好，苹果太硬','妹妹不喜欢苹果','苹果太贵了','bad tooth 指坏牙，too hard 表示太硬。'],
      ['7-9','Two cups of milk and four bananas','最后顾客要买什么？','两杯奶和四根香蕉','四杯奶和两根香蕉','五杯奶和四根香蕉','five 是价格。点单时听清两个数量分别修饰什么。']],
    k07:[
      ['3-5','starts work at five','爷爷每天几点开始工作？','五点','六点','七点','六点是孩子们起床的时间，爷爷更早就开工了。'],
      ['7-9','The box is empty now','盒子里现在还有草莓吗？','已经空了','还剩半盒','还是满满一盒','一开始带了一大盒。now 后说的是现在的结果。']],
    k08:[
      ['3-5','My old shoes are better','听完提醒，Bob 觉得穿哪双鞋更好？','旧鞋','刚买的大鞋','同学的鞋','新鞋太大，可能伤脚，所以他改了主意。'],
      ['6-9','count for you after school','Bob 答应放学后帮什么忙？','帮忙数跳绳次数','教对方跳远','一起买运动鞋','jump rope 是跳绳，count for you 是帮对方数数。']],
    j01:[
      ['0-1','the new student','谁是新来的同学？','Ben','Lily','Leo','听 Lily 提问后，回答 Yes 的人马上报出了自己的名字。'],
      ['5-7','for our poster','为什么要给那两个男孩拍照？','做海报用','办学生证','测试新相机','for 后面交代照片的用途。帽子是用来演戏的。']],
    j02:[
      ['1-3','a small star','两把伞都是蓝色的，靠什么认出自己的？','小星星图案','伞的大小','黄色月亮','两把伞大小也一样，最后靠图案分辨。'],
      ['9-11','take it to her','Tony 接下来要怎么处理另一把伞？','带给妹妹','还给老师','留在架子上','her 指前面提到的 sister。take it to her 表示带给她。']],
    j03:[
      ['4-5','closes his window','听到 Simon 弹吉他，邻居做了什么？','关上窗户','打开窗户','跟着一起弹','Simon 用邻居的动作解释对方不喜欢这段音乐。'],
      ['6-9','I make the noodles','放学后 Simon 会做什么？','帮妈妈做面条','去买一份面','给同学拍视频','视频是用来展示他做面条的，关键在 make 的宾语。']],
    j04:[
      ['3-5','The floor is wet','同学为什么提醒 Henry 别跑？','地板是湿的','教室里在考试','门太小了','Don’t run 之后马上解释了原因。'],
      ['6-9','behind the gym','看完通知，应该搬着椅子去哪里？','体育馆后面的礼堂','音乐教室门口','体育馆里的教室','通知说今天去 hall，最后才告诉你礼堂和体育馆的相对位置。']],
    j05:[
      ['0-2','playing the drums','电话里的噪音从哪里来？','隔壁房间有人打鼓','有人在播放英语视频','楼下有公交车经过','先问噪音来源，再留意 brother 正在做的事情。'],
      ['7-10','we need three people','最后为什么同意弟弟也来？','他英语好，人手也不够','要请他来打鼓','他能骑车载大家','最后那句 No drums 排除了带鼓来演奏的可能。']],
    j06:[
      ['1-2','next to the bread','要找牛奶，应该去哪里？','面包旁边','鸡蛋下面','收银台旁边','先回答鸡蛋的数量，再用 next to 说明牛奶的位置。'],
      ['8-11','no chocolate','最后他们决定放弃哪件东西？','巧克力','糖','面粉','购物清单上没有巧克力，最后一句作出取舍。']],
    j07:[
      ['0-3','in his shop','星期二为什么不合适？','要去爸爸店里帮忙','要上钢琴课','要去打羽毛球','钢琴课是周一和周四，星期二另有安排。'],
      ['4-6','Half past five','双方最终同意几点打球？','星期五五点半','星期五四点半','星期四五点','四点半还在上课，Fine 表示接受修改后的时间。']],
    j08:[
      ['0-2','for three nights','Kate 上次在山里露营了多久？','三晚','一周','一个月','last week 是发生的时间，for 接的是持续时间。'],
      ['6-7','Take two pairs','为什么建议多带一双鞋？','下雨可能把鞋弄脏','两人鞋码一样','白天太热要换鞋','听建议后面的亲身经历，连续下雨把鞋弄得很脏。']],
    j09:[
      ['0-2','dance in the school show','Nora 借相机想拍什么？','妹妹参加学校演出','爷爷的生日','学校运动会','What do you want it for 问用途，回答交代了要拍的活动。'],
      ['6-9','turn off the flash','礼堂很暗，按学校规定应该怎么做？','关掉闪光灯','打开闪光灯','完全不能拍照','可以使用相机，但 but 后面补充了必须遵守的规则。']],
    j10:[
      ['0-3','not as expensive','如果只看价格，蓝鞋和白鞋应该买哪双？','白鞋','蓝鞋','两双价格一样','lighter 在说重量。not as expensive 表示没那么贵。'],
      ['6-8','only have forty-three','为什么不试刚才问的那双鞋？','只有大得多的尺码','店里只剩小码','价格超出预算','顾客穿 39 码，店里只剩 43 码。']],
    j11:[
      ['1-3','laugh at me','Alan 为什么不敢参加美食社团？','怕别人笑话自己','不喜欢做饭','没时间参加','他说自己喜欢在家做简单的食物，真正担心的是别人的反应。'],
      ['6-8','On stage','明明平时很健谈，为什么还选戏剧社？','想克服当众讲话的紧张','想少说一点话','打算当专业演员','日常聊天和上台说话感觉不同。注意 face turns red。']],
    j12:[
      ['3-5','two buildings','去过博物馆却没见过钟，最可能是什么原因？','钟在另一栋楼里','钟只在晚上展出','博物馆只有陶罐','one 和 the other 分别指两栋楼，展品分开放。'],
      ['6-9','half past ten','要和朋友在门口会合，该几点到？','十点半','十二点','十二点半','十二点是小鸟出来唱歌的时间，见面时间跟在 meet 后面。']],
    j13:[
      ['2-5','carry it everywhere','这个机器人对说话人有什么特别之处？','小时候走到哪都带着它','是五岁时自己做的','从来没有玩过它','used to 表示过去常做的事，everywhere 强调去哪都带。'],
      ['7-10','keep this one','最后决定怎么处理这个机器人？','自己留着','送给表弟','丢掉它','别人劝他送出去，他想了想又改变了主意。']],
    j14:[
      ['2-5','made from corn','这些杯子的原料是什么？','玉米','塑料','纸','look like 只是在说外观，made from 才指原料。'],
      ['6-9','in just one minute','机器人完成画像用了多长时间？','一分钟','十分钟','一小时','Done already 表达惊讶，下一句给出确切用时。']],
    j15:[
      ['0-2','Your mum or dad','要在今天报上名，表格上必须有谁的名字？','父母其中一人','校长','同组同学','or 表示二选一，今天已经是最后一天。'],
      ['4-7','in half an hour','选参赛菜品时，老师特别强调什么？','半小时内能做完','一定要五点开始做','必须请家长帮忙','五点是老师等报名表的截止时间，做菜时限另算。']],
    j16:[
      ['3-6','half of my rice','为什么提议延长午餐时间？','饭只吃了一半铃就响了','想给同学多做一道菜','午饭后要去花园','先提出想法，再用昨天的经历解释原因。'],
      ['8-10','clean up after them','养鸡计划里还有什么没考虑到？','谁负责清理','把花园建在哪里','养哪种动物','them 指鸡。提议者承认自己还没想过清理问题。']],
    s01:[
      ['0-3','Two months later','罗老师是什么时候搬到深圳的？','离校两个月后','离校两年前','当摄影师十二年后','时间线从离校开始算。十二年说的是从事摄影的时长。'],
      ['5-7','with my phone','拍下那张照片时用的是什么？','手机','随身带的相机','借来的相机','问题里提到了相机，但回答先否认，再交代实际用的工具。']],
    s02:[
      ['2-3','you can walk them','对方建议志愿者怎样照顾小狗？','带它们散步','每天早上给它们喂肉','把它们带回家','工作人员负责喂食，but 后面才是志愿者可以做的事。'],
      ['6-9','signed by one of your parents','十五岁的申请人周日需要带什么？','有家长签字的表格','父母的工作证明','工作人员的推荐信','家长不必两人都签，但没带签好的表格就不能参加。']],
    s03:[
      ['2-4','we were all playing games','Leo 明明带了手机，为什么仍然找不到同伴？','同伴都忙着玩游戏','手机没有信号','他忘了带手机','Leo 反复打电话，转折后说明其他人当时在做什么。'],
      ['5-7','one phone for each group','大家最后同意如何带手机？','每组一部，由组长保管','每个人都带一部','全班只带一部','注意 each group 和 group leader。允许联系老师，但回校前不能玩游戏。']],
    s04:[
      ['2-3','had taken him to the hospital','Iris 打电话时，哪件事已经发生了？','爸爸已经送他去医院','他已经回学校上课','医生已经允许他参加比赛','By the time 引出的电话是时间参照，had taken 是更早的动作。'],
      ['7-9','keep the score','老师打算怎样让受伤的 Ryan 继续参与？','坐着帮忙记分','带队参加热身','在家写比赛报告','sit 和 keep the score 连在一起，说明角色不需要上场。']],
    s05:[
      ['0-2','open until ten','学校打印机坏了，为什么可以去 Sunny Copy？','那家店营业到十点','展览改在店里举行','店里可以免费印刷','展览明早九点开始，十点说的是店铺关门时间。'],
      ['6-8','leave a note on his locker','没有对方的电话号码，搭档建议怎么联系他？','在储物柜上留便条','直接打电话给家长','把照片贴到银行门口','If I were you 引出建议，后面交代了方式和地点。']],
    s06:[
      ['6-9','By four','两人预计最晚什么时候能连报告也写完？','四点前','三点前','四点半以后','三点是说话时的时间，by 后面的时间才是预计完成的界限。'],
      ['10-11','safety glasses','重来之前，他们现在要先找什么？','护目镜','报告纸','计时器','先听第一步要戴什么。where are they 里的 they 指刚提到的物品。']],
    s07:[
      ['0-1','made my notes shorter','比赛后，说话人觉得笔记应该怎样改？','写得更精简','补充更多细节','完全不做笔记','wish 后面表达遗憾。原来的笔记很难快速查找。'],
      ['5-7','forgot my last point','对方飞快记笔记，给回答者造成了什么影响？','紧张到忘了最后一点','没能回答最难的问题','完全没注意对方在写字','最后一句是在安慰他，说明最难的问题其实答出来了。']],
    s08:[
      ['2-5','every bowl is the same size','根据调查，米饭剩下很多的主要原因是什么？','给每个人的分量都一样','大多数人不爱米饭的味道','碗的大小太多，学生选错了','先提出味道的猜测，再用调查结果否定。问题在于饭量不同。'],
      ['8-9','ask fifty more','两人准备如何弥补调查的不足？','在报告中说明样本小，再多问五十人','把原来的五十份表格重新抄一遍','删掉报告里的调查人数','先承认样本有限，再听 and 后面的下一步行动。']],
    s09:[
      ['1-3','most students are free','为什么建议图书馆中午开放？','大部分学生中午有空','管理员中午不用休息','学生会只在中午开会','强调句把 at noon 提到前面，后面解释学生的可用时间。'],
      ['6-9','train ten volunteers','管理员午休期间，提案准备怎样解决值守问题？','培训十名志愿者','请管理员放弃午休','让学生会取消会议','Busy as she is 表让步，她虽然忙，还是愿意培训志愿者。']],
    a01:[
      ['1-3','this isn’t my name','David Chen 为什么要更换胸牌？','上面印的是另一位 David 的姓名','所属旅行社写错了','照片看不清楚','注意两个相似的姓氏，来宾姓 Chen，第一张胸牌写着 Chang。'],
      ['5-8','take his badge, too','找到老朋友后，工作人员又拜托 David 做什么？','把朋友的胸牌也带过去','重新在名单上签名','立刻带朋友离开会场','his 指已经在会场里的老朋友，too 表示顺便再带一张。']],
    a02:[
      ['1-3','my wife’s name','前台按孙先生的姓名没找到预订，接下来用什么查到了？','妻子的姓名','护照号码','房间号码','Please try 后面给出新的查询条件，前台随后确认找到了。'],
      ['7-9','on the second floor','住客明早去餐厅吃早餐，应该去哪层？','二楼','十二楼','七楼','十二楼是客房所在楼层，七点是早餐开始时间。']],
    a03:[
      ['0-1','ninety minutes','Rachel 坐公交一趟要多久？','一个半小时','十九分钟','九分钟','ninety 是九十，别和 nineteen 混淆。'],
      ['8-9','Your morning coffee is on me','搭车邀请得到怎样的回应？','她愿意请对方喝早咖啡','她拒绝搭车','她希望对方帮她买咖啡','这里的 on me 表示由说话人来付钱，是接受好意后的答谢。']],
    a04:[
      ['3-5','it’s open now','今天是星期天，现在哪个地方可以买到药？','医院里的药房','街上刚提到的药店','两家都已关门','前一家 closed，后面提到的医院药房 open。注意信息发生了变化。'],
      ['6-7','five minutes on foot','对方建议怎么去？','走五分钟，沿街右转','打车五分钟后左转','先直走再搭车','说想打车的是问路的人。对方用 Don’t 否定了这个打算。']],
    a05:[
      ['1-4','talking with the manager','Zhao Yan 为什么暂时接不了电话？','正在和经理讨论新椅子','已经下班回家','在门口帮忙卸货','她在办公室，但正在开会，讨论的正是新椅子。'],
      ['6-9','the back gate is open','你要把哪条消息转达给送货司机？','改走后门，王先生能帮忙','留在前门等经理','把货送回家具店','前门关着，后门开着。最后一句给出了可以帮忙的人。']],
    a06:[
      ['1-3','tofu with mushrooms','顾客接受了哪道推荐？','蘑菇豆腐','红烧鱼','肉汤','先说明同伴不吃肉。That 指服务员刚推荐的菜。'],
      ['8-10','forty-two yuan','核对账单后，这桌实际应付多少钱？','42 元','100 元','6 元','一百元的账单算进了六号桌的鱼，服务员随后报出正确金额。']],
    a07:[
      ['0-3','meet at two','改期后应该把会议记在什么时候？','明天下午两点','今天下午两点','明天上午十点','先确定明天，再确定下午，最后给出具体钟点。'],
      ['7-10','sit in my office','会议室被销售团队占用后，最后定在哪里见？','Diana 自己的办公室','电梯旁的大会议室','白先生的小办公室','留意最后一个提议。电梯旁的房间已经另有安排。']],
    a08:[
      ['4-7','I didn’t get one','住宿报销现在缺少什么？','酒店发票','每晚的房价','酒店联系电话','房价已经说清楚了，one 指上一句里的 invoice。'],
      ['8-11','before Friday','最晚什么时候要把材料交给同事？','星期五之前','星期五下午','下周一之前','今天下午是打电话给酒店的时间，交材料另有期限。']],
    a09:[
      ['1-2','the rent is lower','和 Hill Road 的房子比，这套有什么取舍？','小一些，但租金更低','更大，租金也更高','面积相同，租金更高','两次 but 分别带出不足和优势，注意 smaller 与 lower。'],
      ['3-5','mustn’t keep a dog','租房规则对宠物有什么要求？','可以养猫，禁止养狗','猫狗都可以养','只能养狗','No problem 回答养猫的问题。mustn’t 明确表示禁止。']],
    a10:[
      ['0-3','for three years','Alex 在上一家健身房工作了多久？','三年','三个月','一年','for 后面给出工作时长，后面又介绍了帮助新人的经验。'],
      ['6-8','come at one','春季星期六有课，面试官最后怎样安排？','星期六下午一点来','星期六上午照常来','等到五月才开始工作','上午有课，所以调整了星期六的到岗时间。']],
    a11:[
      ['0-3','when it suddenly stopped','空调在什么时候坏的？','今天上午开会时','昨天晚上休息时','刚入住之前','were having 交代正在发生的事情，when 后面说突然出现的故障。'],
      ['7-9','two big fans','假如今天修不好，维修人员会怎么办？','带来两台大风扇','安排换到别的房间','取消下午的客户会议','If 引出条件。后面的 two 指风扇数量，不是客户到达的时间。']],
    a12:[
      ['0-3','lost half of his beans','这批咖啡豆涨价的直接背景是什么？','连续下雨，供应商损失了一半豆子','咖啡店扩大了规模','换了更贵的品种','three weeks 说的是雨下了多久，half 说明受损比例。'],
      ['7-10','send you five','小店一次用不了二十袋，卖家提出怎样解决？','先代为保管，按需每次寄五袋','把订单改成五袋，取消折扣','要求今天一次提完二十袋','总订购量和每次发货量不同。keep them here 表示可以先存放在卖家那里。']],
    a13:[
      ['4-5','hadn’t read it yet','十点来电时，文件是什么状态？','已经收到，还没读','还没发出','已经读完并回复','九点是发送时间，but 后面说明了来电时的阅读进度。'],
      ['7-10','the name on the screen','同事没接电话，怎么知道可能是谁打的？','屏幕上显示了联系人名字','来电者留下了语音','银行职员转告了姓名','注意 didn’t answer 后的转折。她看到名字，没有听到来电者说话。']],
    e01:[
      ['2-3','con hache','Hugo 开头的字母是哪一个？','H','U','G','hache 是字母 H 的名称。它在 Hugo 中不发音，拼名字时却要说出来。'],
      ['4-6','Hugo García','名单上应登记哪个姓？','García','Hugo','Ruiz','apellido 问的是姓。Ruiz 是老师的姓。']],
    e02:[
      ['1-3','todo para él','这批文具是为谁买的？','说话人的兄弟','说话人自己','店员的同学','先听到 Para ti，回答用 No 否定。él 回指前面的 hermano。'],
      ['4-7','Goma','店员起先看错了，清单上实际写的是什么？','一块白色橡皮','一顶蓝色帽子','一顶黑色帽子','gorra 是帽子，goma 是橡皮。说话人还用字母 eme 提醒对方。']],
    e03:[
      ['0-3','de Berlín','刚认识的 Elsa 来自哪里？','柏林','伯尔尼','伦敦','先澄清认错了人，de Berna 说的是 Sofía，随后才是 Elsa 自己的回答。'],
      ['8-10','Mateo y Elsa','原来的搭档不在，最后谁和谁一组？','Mateo 和 Elsa','Mateo 和 Sofía','Elsa 和 Martín','Tú y yo 是新的提议，最后一句点出两个人的名字。']],
    e04:[
      ['3-5','Son dos cafés','两个人为什么一直找不到对方？','进了不同的咖啡馆','一家已经关门了','约错了日期','一边的门是绿色，另一边是红色，所以他们不在同一家店。'],
      ['5-7','en la fuente','他们决定改到哪里碰头？','喷泉旁','红门里面','地铁站口','entonces 引出新约定。对方回答那里很近。']],
    e05:[
      ['3-5','en la secretaría','需要办饭卡，应该去哪里？','学校办公室','食堂里面','操场上','先提出在食堂买的猜测，回答用 No 纠正地点。'],
      ['7-11','La mitad es para ti','没法马上办卡，同学提供了什么帮助？','分一半三明治给她','把饭卡借给她','帮她付午餐费','bocadillo 是三明治，la mitad 指它的一半。']],
    e06:[
      ['0-3','A casa de mi primo','去市中心之前，Adrián 要先去哪儿？','表兄弟家','音乐厅','学校','después 指之后要做的事。拿着吉他要去的第一站是亲戚家。'],
      ['8-9','mañana tiene un examen','为什么亲戚不能一起去？','明天要考试','今天要买零食','他不喜欢音乐','No 后面马上给出原因。mañana 表示明天。']],
    e07:[
      ['1-3','a las once y media','第一辆车满了，他们改坐几点发车的车？','十一点半','十一点整','十点零五分','El otro 指另一辆车，y media 表示半点。'],
      ['4-6','el quince y el dieciséis','车票上应该是哪两个座位号？','15 和 16','7 和 15','6 和 7','siete 是妹妹的年龄。asientos 后报出的才是座位号。']],
    e08:[
      ['1-3','una ensalada con huevo','今天没有汤，客人改点什么？','先点鸡蛋沙拉，再要鱼','只要一碗汤','先点鱼，再喝汤','Entonces 引出替代方案。después 表示后一道菜。'],
      ['6-9','Flan','最后追加了什么甜点？','一份布丁','一杯水','一份面包','问的是 postre，uno 对应服务员推荐的 flan。']],
    e09:[
      ['1-4','tampoco','听到建议后，对电影有什么态度？','恐怖片和爱情片都不喜欢','只喜欢爱情片','两种都喜欢','先否定恐怖片，tampoco 表示爱情片也不喜欢。'],
      ['5-8','El ajedrez','最后提议一起做什么？','下国际象棋','再看一部电影','去跑步','Jugamos 是邀请一起玩，另一人说完全不懂这种棋。']],
    e10:[
      ['0-3','para mi madre','Samuel 正在做什么？','给母亲准备惊喜晚餐','替母亲打电话','在办公室加班','No 否定了工作的猜测。estoy preparando 说明正在准备。'],
      ['6-9','Pedimos una pizza','米饭烧糊后，朋友提出什么补救办法？','一起订一份比萨','重新煮米饭','到餐厅找妈妈','先听到米饭已经变黑，朋友接着提出点餐的办法。']],
    e11:[
      ['0-3','detrás del mercado','需要修自行车，应该去哪里？','市场后面的修车铺','广场上只卖车的商店','市场正门对面','tienda 是商店，taller 才是要找的维修点。detrás 表示后面。'],
      ['5-7','es mi tío','指路的人为什么这么熟悉修车铺？','修车师傅是他的亲戚，他周六去帮忙','他每天都去买新车','他的女儿在那里上班','他说每周六帮修车师傅干活，还交代两人的亲属关系。']],
    e12:[
      ['2-4','la negra es menos vieja','两件外套相比，哪件更新些？','黑色的','蓝色的','两件一样新','蓝色更好看，黑色没那么旧。注意两个比较说的是不同方面。'],
      ['7-9','Tiene una mancha','为什么最后改选黑色？','蓝色那件有污渍，也没有替换的','黑色那件有口袋','蓝色不合身','mancha 是污渍，no hay otra azul 说明没有另一件蓝色的。']],
    e13:[
      ['2-3','abre la ventana','闻到不好的气味后，妈妈让 Benito 怎么做？','打开窗户','关上门','清理书架','abre 是打开，ventana 是窗户。Ya está 表示已经照做。'],
      ['7-10','A la basura','床下发现了旧比萨，妈妈让他怎么处理？','扔掉','留到明天再吃','给朋友送去','孩子说还能吃，妈妈用 Ni hablar 明确反对。']],
    e14:[
      ['1-3','Iba a pie','爷爷小时候怎样上学？','和兄弟姐妹步行去','坐校车去','老师开车来接','No 否定了公交车的猜测。a pie 表示步行。'],
      ['7-9','una semana sin recreo','青蛙被发现之后，爷爷受到了什么处罚？','一周不能参加课间活动','一天不许来学校','一周要写两份作业','sin 表示没有，recreo 指课间休息。']],
    e15:[
      ['0-2','en la playa','找歌的人记得影片里女孩在哪里唱歌？','海滩上','电影院门口','学校舞台上','他记不起名字，只能描述电影里的场景。'],
      ['9-11','le mando un mensaje','认出了歌却说不出歌名，下一步准备怎么办？','发消息问家里常放这首歌的人','马上去看电影','把歌名写下来','la conozco 只说明认得这首歌，No lo sé 表明仍不知道名字。']],
    e16:[
      ['0-2','desde hace tres años','Bea 上陶艺课多久了？','三年','三个月','刚上第一节','desde hace 后面接持续的时长。说要找新爱好的是另一人。'],
      ['6-9','se dan los delantales','上陶艺课要自己带围裙吗？','不用，教室会提供','需要自己买一件','必须先借一件再来','先回答 No，再解释这里会发围裙。'],
    ],
    e17:[
      ['2-5','haz dos','担心弄丢发言稿，朋友建议怎么办？','准备两份','请两个人代为发言','把稿子缩成两句话','先建议写在纸上，dos 指准备两份这样的稿子。'],
      ['6-7','solo dos minutos','朋友建议把发言控制在多长时间？','两分钟','十分钟','半小时','solo 强调要简短，因为大家还想跳舞。']],
    e18:[
      ['3-5','hasta las nueve','为什么约八点来不方便？','九点才下课','九点就要出门','八点的车已经开了','hasta 表示持续到某个时间。八点时课还没结束。'],
      ['9-11','Acabo de ducharme','为什么可能找不到写在手上的号码了？','刚刚洗过澡','从来没有记下来','号码写在外套上','先说写在手上，接着发现手很干净。acabo de 表示刚刚做过。']],
    e19:[
      ['0-3','duermas ocho horas','朋友对考试前一晚的建议是什么？','睡够八小时','学到凌晨三点','早上三点起床','复习到三点是考生自己的打算，Es mejor que 才引出朋友的建议。'],
      ['6-7','que me llames','考试结束后，朋友希望对方做什么？','给她打电话','给考官写信','马上预约下一次考试','Quiero que 后面是希望对方做的事。llamar 在这里指打电话。']],
    e20:[
      ['0-2','No abras la puerta del balcón','朋友出门四天，照看乌龟时要注意什么？','别打开阳台门','每天把乌龟放到阳台','睡前打开阳台门','No abras 是对熟人说的否定命令。'],
      ['6-8','No le des pan','乌龟饿了，主人交代怎么喂？','给生菜，别给面包','给面包，别给生菜','生菜和面包都可以','Lechuga 是生菜，后面有明确的否定要求。']]
  }
  function pair(book) {
    return rows[book.id].map(([range,cue,question,answer,b,c,why],i)=>{
      const [first,last] = range.split('-').map(Number)
      const turns = book.turns.slice(first,last+1)
      const proof = turns.find(t=>t.text.includes(cue))
      return {key:book.id+'-'+i, unit:book.id, cue, question, answer, choices:[answer,b,c], why, turns, proof}
    })
  }
  const marks = ['heard','slow','shown','miss']
  const independent = mark=>mark==='heard'||mark==='slow'
  function parse(raw,byKey,scheduler) {
    const out = {v:1,cards:{},runs:{},last:''}
    if (!raw || raw.length>60000) return out
    let data
    try {data=JSON.parse(raw)} catch { return out }
    if (data?.v!==1) return out
    const slots = new Set(['mix','retry'])
    for (const [key,q] of byKey) {
      slots.add(q.unit)
      const c=data.cards?.[key]
      if (scheduler.validCard(c) && marks.includes(c.mark) && independent(c.mark)===(c.stage>0))
        out.cards[key] = {day:c.day,stage:c.stage,mark:c.mark}
    }
    for (const id of slots) {
      const r = data.runs?.[id]
      if (!r || !Array.isArray(r.keys) || !r.keys.length || r.keys.length>3 ||
        new Set(r.keys).size!==r.keys.length || !r.keys.every(k=>byKey.has(k)) ||
        !Array.isArray(r.marks) || r.marks.length>=r.keys.length || !r.marks.every(m=>marks.includes(m)) ||
        !Array.isArray(r.order) || r.order.length!==3 || ![0,1,2].every(n=>r.order.includes(n))) continue
      if (id!=='mix' && id!=='retry' && (r.keys.length!==2 || r.keys[0]!==id+'-0'||r.keys[1]!==id+'-1')) continue
      const run = {keys:r.keys,marks:r.marks,order:r.order,helped:r.helped===true,slow:r.slow===true}
      if (r.order.includes(r.pick)) run.pick = r.pick
      out.runs[id] = run
    }
    if (typeof data.last==='string' && Object.hasOwn(out.runs,data.last)) out.last = data.last
    return out
  }
  function pick(data,all,day,scheduler) {
    const seen = Object.keys(data.cards)
    const overdue = scheduler.queue(data,day)
    const fresh = all.filter(k=>!seen.includes(k))
    const rest = seen.filter(k=>!overdue.includes(k)).sort((a,b)=>
      scheduler.due(data.cards[a]).localeCompare(scheduler.due(data.cards[b])))
    const selected=[]
    for (const group of [overdue,fresh,rest]) {
      for (const repeats of [false,true]) for (const k of group) {
        if (selected.length>=3) return selected
        if (selected.includes(k)) continue
        if (repeats || !selected.some(x=>x.split('-')[0]===k.split('-')[0])) selected.push(k)
      }
    }
    return selected
  }
  function mark(run) {
    return run.pick!==0?'miss':run.helped?'shown':run.slow?'slow':'heard'
  }
  return {pair,parse,pick,independent,mark}
})()
if (typeof module !== 'undefined') module.exports = ListenBook
