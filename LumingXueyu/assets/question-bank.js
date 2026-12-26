// 分龄题库、听力近似干扰项和各岛拼句。结构由 content-test.cjs 检查，语义仍需人工复核。
// 每个知识点 6 题，依次为儿童 2 题、青少年 2 题、成人 2 题。
// 每题写法为「题干|正确答案|干扰项一|干扰项二|解析」。
const questionBank = {
  0: [
    'My cat ___ milk every morning.|drinks|drink|drinking|my cat 是一只猫，every morning 表示习惯，drink 加 s。',
    'We ___ to school by bus every day.|go|goes|going|we 是“我们”，不止一个人，go 不用变。',
    'My brother ___ his homework before dinner every day.|does|do|doing|看 every day，说的是每天做的事。my brother 是一个人，do 要变成 does。',
    'The students in my class ___ English every morning.|read|reads|reading|看谁在读。是 the students，不止一个人，read 不加 s。',
    'Our office ___ at nine every weekday.|opens|open|opening|看 every weekday，说的是每个工作日。our office 是一个地方，open 要加 s。',
    'My colleague rarely ___ coffee after lunch.|drinks|drink|drinking|rarely 是“很少”，说的还是平时。my colleague 是一个人，drink 要加 s。',
  ],
  1: [
    'Look! The baby ___ right now.|is sleeping|sleeps|sleep|Look 和 right now 表示正在发生，用 is 加 sleeping。',
    'I ___ a picture right now.|am drawing|draws|drawing|right now 是“此刻”，用 be 加 ing。前面是 I，be 用 am，所以是 am drawing。',
    'Be quiet, please. My classmates ___ a test now.|are taking|is taking|takes|now 说明此刻正在考。classmates 有 s，不止一个人，用 are taking。',
    'Where is Lily? She ___ the piano at the moment.|is practising|practises|practise|at the moment 是“此刻”。she 是一个人，用 is practising。',
    'Please hold the line. The manager ___ with a customer right now.|is talking|talk|are talking|right now 表示正在进行，the manager 是一个人，用 is talking。',
    'Sorry, we cannot use the lift. Two workers ___ it at the moment.|are repairing|is repairing|repairs|at the moment 是“此刻”，正在修。two workers 是两个人，用 are repairing。',
  ],
  2: [
    'I ___ a big dog yesterday.|saw|see|seeing|yesterday 表示过去，see 的过去式是 saw。',
    'We ___ football last Sunday.|played|play|playing|last Sunday 是过去的时间，play 加 ed。',
    'Our teacher ___ us a funny story last Friday.|told|tells|telling|last Friday 表示过去，tell 的过去式是 told。',
    'I did not ___ my bike to school yesterday.|ride|rode|ridden|did not 已经表示过去，后面的动词用原形 ride。',
    'The delivery ___ two hours ago.|arrived|arrives|arriving|two hours ago 表示过去，用 arrived。delivery 是送来的货。',
    'When ___ you send the invoice last week?|did|do|have|问题指向 last week，一般过去时的疑问句用 did。invoice 是发票。',
  ],
  3: [
    'I will ___ you tomorrow.|help|helps|helping|will 后面的词不变样，用 help。',
    'It will ___ cold tonight.|be|is|being|平时说 It is cold。前面加了 will，is 就变回 be，所以是 will be cold。',
    'Our class will ___ the museum next week.|visit|visits|visiting|will 后面的词不变样，用 visit。',
    'I am sure you ___ the exam next month.|will pass|passed|passing|next month 是将来时间，用 will pass。',
    'I ___ you the figures first thing tomorrow.|will send|sent|sending|tomorrow 是将来时间，承诺做某事用 will send。figures 在这里是数据。',
    'The supplier will not ___ the goods until next Monday.|ship|ships|shipped|will not 后面仍用动词原形 ship。supplier 是供应商，goods 是货物，ship 是发货。',
  ],
  4: [
    'I have ___ my milk. The cup is empty.|finished|finish|finishing|have 后面的 finish 要加 ed。牛奶已经喝完，所以杯子现在是空的。',
    'She has ___ a red flower. Look at it!|drawn|drew|draw|has 后面的 draw 要变成 drawn。花已经画好了，所以现在能看。',
    'Have you ever ___ a panda?|seen|saw|see|Have you ever 是问“你有没有……过”。前面有 Have，see 要变成 seen。',
    'My sister ___ in this school since 2020.|has studied|studies|is studying|since 2020 表示从那时持续到现在，用 has studied。',
    'We ___ three orders from this client so far this month.|have received|receives|receiving|so far this month 表示到目前为止，用 have received。client 是客户，order 是订单。',
    'She has not ___ to my email yet.|replied|reply|replying|has not 后面的 reply 要变成 replied。yet 是“还没”，说到现在为止没回信。',
  ],
  5: [
    'I see five ___ in the pond.|ducks|duck|a duck|five 是“五”，不止一只，duck 后面要加 s。',
    'The dog has two ___.|bones|bone|a bone|two 是“两”，不止一根，bone 后面要加 s。',
    'There are thirty ___ in our class.|children|child|childs|thirty 说明不止一个。child 不加 s，要变成 children，单独记。',
    'We read several ___ this term.|stories|story|storys|several 是“好几个”。story 结尾是 y，前面的 r 不是元音字母，y 变成 ies。',
    'Please print two ___ of the contract.|copies|copy|copys|two 说明不止一份。copy 结尾是 y，前面的 p 不是元音字母，y 变成 ies。contract 是合同。',
    'Several ___ are waiting at the front desk.|people|person|a person|several 和 are 都说明是多个人，用 people。',
  ],
  6: [
    'I have ___ orange.|an|a|two|说一个橙子，前面要有“一个”。orange 开头读元音，用 an。',
    'She has ___ kite.|a|an|two|说一个风筝，前面要有“一个”。kite 开头读的不是元音，用 a。',
    'He wants to be ___ engineer.|an|a|two|说一个人做什么工作，前面要有“一个”。engineer 开头读元音，用 an。',
    'My father works at ___ university.|a|an|two|university 的 u 读成字母 U 的名字，开头听到的不是元音，用 a。',
    'The meeting will last about ___ hour.|an|a|two|hour 的 h 不读出来，开头听到的是元音，用 an。',
    'She is ___ European sales manager.|a|an|two|European 开头也读成字母 U 的名字那样，不是元音，用 a。',
  ],
  7: [
    'An elephant is ___ than a cat.|bigger|big|biggest|后面有 than，是大象和猫在比。big 先多写一个 g，再加 er。',
    'My pencil is ___ than your pencil.|longer|long|longest|后面有 than，是两支铅笔在比，用 longer，意思是“更长”。',
    'This question is ___ than the last one.|more difficult|difficult|most difficult|后面有 than，是两道题在比。difficult 是长词，不加 er，前面加 more。',
    'My score is ___ than it was last term.|better|good|best|后面有 than，是这学期和上学期在比。good 不加 er，要变成 better，单独记。',
    'The new system is ___ than the old one.|more reliable|reliable|most reliable|后面有 than，是新旧两套系统在比。reliable 是长词，前面加 more。',
    'Delivery by air is ___ than delivery by sea.|more expensive|expensive|most expensive|后面有 than，是空运和海运在比。expensive 是长词，不加 er，前面加 more。',
  ],
  8: [
    'I ___ TV when Mum came home.|was watching|am watching|watches|妈妈到家的那一刻，电视正看到一半。说过去，前面是 I，用 was watching。',
    'They ___ in the park at five yesterday.|were playing|are playing|plays|昨天五点那一刻正在玩。they 不止一个人，用 were playing。',
    'While we ___ lunch, the bell rang.|were having|are having|have|铃响的那一刻，午饭正吃到一半。前面是 we，用 were having。',
    'What ___ you doing at eight last night?|were|are|was|问昨晚八点那一刻正在做什么。you 不管说一个人还是几个人，都用 were。',
    'I ___ the report when the power went off.|was writing|am writing|writes|停电时正在写报告，用 was writing。',
    'The team ___ the budget at this time yesterday.|was reviewing|is reviewing|review|at this time yesterday 是“昨天这个时候”，那时正在做。这里把团队当成一个整体，用 was reviewing。budget 是预算，review 是审核。',
  ],
  9: [
    'The window ___ by the ball yesterday.|was broken|breaks|is breaking|窗户是被打破的，时间是昨天，用 was broken。',
    'These cakes ___ by my grandma this morning.|were made|made|was made|蛋糕自己不会做，是被奶奶做出来的，用 be 加 made。cakes 有 s，用 were。',
    'English ___ in many countries.|is spoken|speaks|is speaking|英语自己不会说话，是被人说的，用 is 加 spoken。',
    'The sports meeting ___ because of the rain last week.|was cancelled|cancelled|is cancelled|运动会是被取消的，时间是 last week，用 was cancelled。',
    'All invoices must ___ before Friday.|be paid|pay|be paying|发票自己不会付钱，是被人付的。must 后面先用 be，再用 paid。',
    'Your order ___ tomorrow morning.|will be delivered|will deliver|delivered|订单是被送达的，时间是明天，用 will be delivered。',
  ],
  10: [
    'If it is sunny, we ___ to the park.|will go|went|going|if 后面已经用了 is。说结果的这一半，用 will 加 go。',
    'If you ___ the button now, the light will come on.|press|pressing|pressed|if 后面说以后的事，不加 will，用平时的写法。you 后面的 press 不用变。',
    'If I ___ my homework early, I will play basketball.|finish|finishing|finished|if 后面说以后的事，不加 will，用平时的写法 finish。前面是 I，不加 s。',
    'You will miss the bus if you ___ now.|do not leave|not leave|did not leave|if 后面说以后的事，不加 will，用平时的写法。说“不离开”，用 do not leave。',
    'If the client ___ the price tomorrow, we will sign at once.|accepts|accepting|accepted|if 后面说以后的事，不加 will，用平时的写法。the client 是一个人，accept 加 s。',
    'Unless the payment arrives today, we ___ the order.|will not ship|did not ship|not shipping|unless 是“除非”。它后面用平时的写法 arrives，说结果的这一半用 will not 加 ship。',
  ],
  11: [
    'I have a friend ___ can swim very fast.|who|which|where|friend 是人，can swim 前面缺“谁”，用 who。',
    'This is the box ___ holds my toys.|which|who|where|box 是东西，holds 前面缺“什么”，用 which。',
    'This is the classroom ___ we have music lessons.|where|which|who|we have music lessons 前后都不缺东西，说的是在那里上课，用 where。',
    'The girl ___ sits next to me is good at maths.|who|which|where|The girl 是人，sits 前面缺“谁”，用 who。',
    'We are looking for a driver ___ can deliver within a week.|who|which one|where|前面是 a driver，后面 can deliver 缺的是“谁能送到”，说人用 who。',
    'The hotel ___ we stayed last month has closed.|where|which|who|we stayed 前后都不缺东西，说的是住在那里，用 where。',
  ],
  100: [
    'My dad is a cook. ___ makes nice soup.|He|Him|His|爸爸是“他”，放在 makes 前面，说谁在做，用 He。',
    'I have a sister. ___ likes drawing.|She|Her|Hers|sister 是“她”，放在 likes 前面，说谁喜欢，用 She。',
    'Tom and I are in the same team. ___ practise on Fridays.|We|Us|Our|Tom 和我就是“我们”，放在 practise 前面，用 We。',
    'The new students are shy. Please help ___.|them|they|their|The new students 不止一个人，跟在 help 后面，用 them。',
    'Ms Chen leads our team. You can send the file to ___.|her|she|hers|Ms Chen 是“她”，跟在 to 后面，用 her。',
    'Mr Li and ___ will attend the meeting.|I|me|my|和 Mr Li 一起放在 will 前面，说谁参加，用 I。',
  ],
  101: [
    'I have a new bag. ___ bag is blue.|My|I|Me|空格后面有 bag，说的是“我的”包，用 My。',
    'The bird is hurt. ___ wing is broken.|Its|It|It’s|表示“它的”用 Its。It’s 是 it is 的缩写。',
    'Lucy and Kate love ___ school.|their|they|them|名词前表示“她们的”用 their。',
    'Excuse me, is this ___ dictionary?|your|you|yours|后面还有名词 dictionary，用 your。',
    'Each of the women has ___ own desk.|her|she|hers|each 是“每一个”，说的是每位女士自己的桌子。一位女士，“她的”用 her。',
    'We value ___ feedback on the new service.|your|you|yours|空格后面有 feedback，说的是“您的”意见，用 your。value 是重视，feedback 是意见。',
  ],
  102: [
    'There ___ a cat under the bed.|is|are|be|看 there 后面紧跟着什么。a cat 是一只猫，用 is。',
    'There ___ many fish in the river.|are|is|be|many fish 这里指很多条鱼，用 are。',
    'There ___ some water in the bottle.|is|are|be|水不能一个一个数，再多也当成一个，用 is。',
    'There ___ a school play last Friday.|was|were|is|last Friday 是过去，a school play 是一场演出，用 was。',
    'There ___ several errors in the first draft yesterday.|were|was|are|several errors 是好几处错误。yesterday 又是过去，用 were。draft 是草稿。',
    'There will ___ a short break after the first session.|be|is|are|there will 后面用原形 be。session 是一场会。',
  ],
  103: [
    'I get up ___ seven o’clock.|at|on|in|seven o’clock 说的是几点，用 at。',
    'We have art class ___ Monday.|on|at|in|Monday 是星期一，说的是某一天，用 on。',
    'Our summer holiday starts ___ July.|in|on|at|July 是一个月，不是某一天，用 in。',
    'The exam is ___ 15 June.|on|in|at|15 June 有几月，也有几日，说的是某一天，用 on。',
    'The company was founded ___ 2012.|in|on|at|2012 是一年，比一天长得多，用 in。was founded 是成立。',
    'Our call is ___ Thursday afternoon.|on|in|at|afternoon 前面有 Thursday，说清了是哪一天的下午，用 on。',
  ],
  104: [
    'A fish can ___.|swim|swims|swimming|前面有 can，后面的 swim 就用原来的样子。虽然是一条鱼，也不加 s。',
    'You must ___ your hands before lunch.|wash|washes|washing|must 后面的词不变样，用 wash。',
    'Students should ___ quiet in the library.|keep|keeps|keeping|should 后面的词不变样，用 keep。',
    'May I ___ your ruler for a minute?|borrow|to borrow|borrowing|may 后面的词不变样，用 borrow。',
    'Visitors must ___ a badge at all times.|wear|to wear|wearing|must 后面不加 to，直接用 wear。badge 是胸牌，at all times 是随时。',
    'The shipment might ___ late because of the storm.|be|is|being|平时说 It is late。前面有了 might，is 就变回 be。shipment 是一批货。',
  ],
  105: [
    'I enjoy ___ kites.|flying|fly|flew|enjoy 是“喜欢做”。它后面再跟一个动作，动作要加 ing，fly 变成 flying。',
    'My little brother likes to finish ___ before bed.|reading|read|to read|finish 是“做完”。它后面再跟一个动作，动作要加 ing，read 变成 reading。',
    'Do you mind ___ the window?|opening|open|to open|mind 是“介意”。它后面再跟一个动作，动作要加 ing，open 变成 opening。',
    'She practises ___ English every morning.|speaking|speak|to speak|practise 是“练习”。它后面再跟一个动作，动作要加 ing，speak 变成 speaking。',
    'We should avoid ___ large files by email.|sending|send|to send|avoid 是“避免”。它后面再跟一个动作，动作要加 ing，send 变成 sending。',
    'He suggested ___ the launch until May.|delaying|delay|to delay|suggest 是“建议”。它后面直接跟一个动作，动作要加 ing，delay 变成 delaying。launch 是新产品发布。',
  ],
  106: [
    'I want ___ a robot.|to make|making|made|want 后面用 to 加动词原形。',
    'She hopes ___ a panda one day.|to see|seeing|saw|hope 是“希望”。它后面再跟一个动作，前面要加 to，所以是 to see。',
    'We decided ___ the science club.|to join|joining|joined|decide 后面用 to join。',
    'He promised ___ late again.|not to be|not being|to not being|承诺不做某事，用 not to 加动词原形。',
    'The landlord agreed ___ the rent.|to lower|lowering|lowered|agree 后面用 to lower。landlord 是房东，rent 是房租，lower 是降低。',
    'We cannot afford ___ this customer.|to lose|losing|lost|afford 后面用 to lose。',
  ],
  107: [
    'This is the ___ tree in the garden.|tallest|more tall|most tall|和花园里所有的树一起比，这棵最高，tall 加 est。',
    'He is the ___ runner of the three boys.|fastest|faster|fast|三个男孩中最快，用 fastest。',
    'This is the ___ book I have ever read.|most interesting|more interesting|interesting|在读过的所有书里最有趣，用 most interesting。',
    'Today is the ___ day of my school life.|happiest|happier|happy|前面有 the 且范围是整个校园生活，用 happiest。',
    'This was the ___ quarter in the company’s history.|best|better|good|和公司历史上所有的季度一起比，这一季最好。good 要变成 best，单独记。',
    'Of all the options, the train is the ___ expensive.|least|less|little|所有选择中最不贵的，用 least。',
  ],
  108: [
    'Do you remember where ___?|my hat is|is my hat|does my hat|放进 Do you remember 后面，先说 my hat，再说 is。',
    'Tell me what ___.|she wants|does she want|wants she|放进 Tell me 后面，先说 she，再说 wants，不用 does。',
    'I don’t know when ___.|the test starts|does the test start|starts the test|放进 I don’t know 后面，先说 the test，再说 starts，不用 does。',
    'Can you tell me why ___ yesterday?|he was late|was he late|did he late|放进大句子里，why 后面先说 he，再说 was。',
    'Could you let me know how much ___?|the upgrade costs|does the upgrade cost|costs the upgrade|放进 let me know 后面，先说 the upgrade，再说 costs，不用 does。upgrade 是升级。',
    'I am not sure whether ___ the contract.|they have signed|have they signed|signed they have|whether 后面像平常说话那样，先说 they，再说 have signed。',
  ],
  109: [
    'When I got home, Dad ___ dinner already.|had cooked|has cooked|will cook|我到家是过去的事，做饭更早完成，用 had cooked。',
    'The party ___ before we arrived last night.|had started|has started|will start|开始早于过去的到达时间，用 had started。',
    'By the time the teacher came in, we ___ our books away.|had put|have put|will put|老师进来之前就完成了，用 had put。',
    'She was upset because she ___ her ticket the day before.|had lost|has lost|will lose|丢票发生在难过之前，用 had lost。',
    'By the time I joined the call last Monday, they ___ the decision.|had already made|have already made|will already make|决定在我加入之前已经做出，用 had already made。',
    'The client cancelled because we ___ the deadline twice.|had missed|are missing|will miss|错过期限发生在取消之前，用 had missed。',
  ],
  110: [
    'If I ___ a bird, I would fly home.|were|being|will be|我其实不是鸟，只是想象。说这种不是真的事，if 后面用 were。',
    'If I had a robot, it ___ my room.|would clean|cleans|cleaned|假想的结果用 would 加动词原形。',
    'If I ___ the answer now, I would tell you.|knew|knowing|will know|现在并不知道，假设时用过去式 knew。',
    'What would you do if you ___ invisible for a day?|were|being|will be|人不会真的隐身，这是想象。if 后面用 were，说结果的一半有 would。',
    'If we had a bigger budget, we ___ two more designers.|would hire|will hire|hired|现在预算不够，假想的结果用 would hire。budget 是预算，hire 是雇用。',
    'I would take the job if it ___ closer to my home.|were|be|will be|其实那份工作离家不近，这是和现在相反的假设。前半句有 would，if 后面用 were。',
  ],
  111: [
    '___ the box is small, it is heavy.|Although|Despite|Because of|后面是完整句子，表示“虽然”，用 Although。',
    'We went out ___ the rain.|despite|although|because|the rain 只是“雨”，不是一句完整的话，用 despite。',
    '___ he studied hard, he did not win the prize.|Although|Despite|In spite of|后面 he studied hard 是完整的小句子，用 Although。努力了却没得奖，让人没想到。',
    '___ her bad cold, Amy came to school.|In spite of|Although|Even though|her bad cold 只是“重感冒”，不是一句完整的话，用 In spite of。',
    '___ the delay, the project finished within budget.|Despite|Although|Even though|the delay 只是“延误”，不是一句完整的话，用 Despite。delay 是延误，within budget 是没有超出预算。',
    '___ sales fell last quarter, we kept all our staff.|Although|Despite|In spite of|后面 sales fell 是完整的小句子，用 Although。Despite 后面跟东西的名字或加 ing 的词。quarter 是季度，staff 是员工。',
  ],
  112: [
    'Never ___ I seen such a big cake.|have|am|did|Never 放到了最前面，后面像问句那样先说 have，再说 I。seen 前面也正好需要 have。',
    'Never have ___ so happy.|I felt|felt I|I feel|Never have 后面先说人，再说 felt，和问句 Have I felt 的顺序一样。',
    'Seldom ___ such a beautiful sunset.|have we seen|we have seen|we seen|Seldom 是“很少”，放到了最前面。后面像问句那样，先说 have，再说 we。',
    'Not only ___ English, but she also speaks French.|does she speak|she speaks|speaks she|Not only 放到了最前面，前半句要像问句那样说。问句是 Does she speak，所以用 does she speak。',
    'No sooner ___ than the phone rang.|had I sat down|I had sat down|I sat down|No sooner 放到了最前面，后面像问句那样先说 had，再说 I，然后是 sat down。',
    'Only after the audit ___ the problem.|did we notice|we noticed|we did notice|Only after the audit 放到了最前面，后面像问句那样说。问句是 Did we notice，所以用 did we notice。audit 是查账。',
  ],
  113: [
    'If I had seen you, I would have ___ hello.|said|say|saying|其实没看见，也没打招呼。would have 后面的 say 要变成 said。',
    'If she had ___ her coat, she would have felt warm.|worn|wear|wearing|had 后面的 wear 要变成 worn。其实她当时没穿外套，这是想象过去的另一种结果。',
    'If I had studied harder, I ___ the test last week.|would have passed|will pass|pass|上周的事已经过去，用 would have passed。',
    'If we ___ earlier, we would not have missed the film.|had left|leave|will leave|其实出发晚了，错过了电影。说和过去相反的事，if 后面用 had left。',
    'If you had told me sooner, I ___ the flight.|would have changed|will change|change|其实你说晚了，我没有改航班。说过去本来会有的结果，用 would have changed。',
    'The deal would not have failed if we ___ the contract carefully.|had checked|check|will check|条件部分是过去没做到的事，用 had checked。deal 是交易，contract 是合同。',
  ],
  114: [
    'She ran to me, ___ a flag.|waving|wave|to waving|先找谁在挥旗。是她自己一边跑一边挥，wave 加 ing，写成 waving。',
    'The boy sat on the grass, ___ a book.|reading|reads|to reading|先找谁在看书。是男孩自己一边坐着一边看，read 加 ing。',
    '___ from the hill, our school looks tiny.|Seen|Seeing|See|先找谁在看。学校自己不会看，是从山上被人看的，用 Seen。',
    '___ tired, Jack went to bed early.|Feeling|Feel|Feels|先找谁觉得累。是 Jack 自己觉得累，feel 加 ing，写成 Feeling。',
    '___ in simple English, the manual is easy to follow.|Written|Writing|Write|先找谁在写。手册自己不会写，是被人用简单英语写出来的，用 Written。',
    '___ the figures twice, she sent the report.|Having checked|Have checked|Checks|她自己核对，用 ing。核对在前，发报告在后，先做完的用 Having checked。figures 在这里是数据。',
  ],
  115: [
    'It was my dog ___ found the ball.|that|what|where|这句强调的是我的狗，不是别人的。把 my dog 放在 It was 和 that 中间。',
    'It was in the garden ___ I lost my key.|that|what|which|这句强调的是在花园里。去掉 It was 和 that，剩下 I lost my key in the garden，拼得成一句话，所以用 that。',
    'It is practice ___ makes you better.|that|what|where|这句强调的是练习。去掉 It is 和 that，剩下 Practice makes you better，拼得成一句话，所以用 that。',
    'It was after school ___ we heard the news.|that|what|which|这句强调的是放学后。去掉 It was 和 that，剩下 We heard the news after school，拼得成一句话，所以用 that。',
    'It was not until Friday ___ the parcel arrived.|that|what|which|这句强调的是直到星期五才到。It was 开头，后面用 that 接“包裹到了”。',
    'It is the price ___ worries our customers most.|that|what|where|这句强调的是价格。去掉 It is 和 that，剩下 The price worries our customers most，拼得成一句话，所以用 that。',
  ],
  116: [
    'I am holding a shell. ___ shell is pink.|This|These|Those|贝壳就拿在手里，离得近。只有一个，用 This。',
    'Look at ___ stars far up in the sky.|those|this|that|星星在很远的天上。stars 有 s，不止一颗，用 those。',
    'I love ___ shoes I am wearing today.|these|this|that|鞋就穿在脚上，离得近。shoes 有 s，不止一只，用 these。',
    'Can you see ___ building across the river?|that|these|those|building 没有 s，只有一座。它在河对岸，离得远，用 that。',
    '___ documents here on my desk need a signature.|These|This|That|文件就在我桌上，离得近。documents 有 s，不止一份，用 These。document 是文件，signature 是签名。',
    'In ___ days, long before the internet, we wrote letters.|those|this|that|说的是很久以前，离现在远。days 有 s，不止一天，用 those。',
  ],
  117: [
    '___ your book, please.|Open|Opens|Opening|叫别人打开书，不说 you，直接用 Open 开头，不变样。',
    'Don’t ___ in the classroom.|run|runs|running|Don’t 后面的词不变样，用 run。',
    '___ quiet during the exam.|Be|Is|Are|quiet 是“安静的”，不是一个动作。叫人安静，前面要用 Be。',
    'Please do not ___ your phones in class.|use|using|used|do not 后面的词不变样，用 use。',
    'Please ___ the attached form by Friday.|return|returns|returning|please 后面用动词原形 return。return 在这里是交回，attached form 是附上的表格。',
    'Never ___ your password with anyone.|share|shares|sharing|Never 是“千万别”。后面的 share 用原来的样子，不加 s，也不加 ing。',
  ],
  118: [
    '___ you like ice cream?|Do|Does|Are|like 是一个动作，提问要请 do 或 does 帮忙。前面是 you，用 Do。',
    '___ your dad cook?|Does|Do|Is|cook 是一个动作，提问要请 do 或 does 帮忙。your dad 是一个人，用 Does。',
    '___ your school have a library?|Does|Do|Is|这里 have 是“有”，提问要请 do 或 does 帮忙。your school 是一所学校，用 Does。',
    '___ you finish your project yesterday?|Did|Do|Are|yesterday 表示过去，用 Did 提问。',
    '___ the price include breakfast?|Does|Do|Is|include 是“包括”，提问要请 do 或 does 帮忙。the price 是一样东西，用 Does。',
    '___ your colleagues usually work from home?|Do|Does|Are|work 是一个动作，提问要请 do 或 does 帮忙。colleagues 有 s，不止一个人，用 Do。colleague 是同事。',
  ],
  119: [
    'This is my ___ bike.|sister’s|sister|sisters|说“我姐姐的自行车”。姐姐是一个人，在 sister 后面加 ’s。',
    'The ___ name is Tom. He is my best friend.|boy’s|boy|boys|说“这个男孩的名字”。后面有 He is，只有一个男孩，在 boy 后面加 ’s。',
    'The ___ office is on the second floor. All of them share it.|teachers’|teacher’s|teachers|All of them 说明有好几位老师，先写成 teachers。后面已经有 s，说“的”就只加一撇。',
    'We celebrate ___ Day on 1 June.|Children’s|Childrens’|Childrens|children 已经是“孩子们”，但不以 s 结尾，所以还要加 ’s，写成 Children’s。',
    'Please send it to the ___ assistant. We have only one manager.|manager’s|managers’|managers|后面说了只有一位经理，在 manager 后面加 ’s。有好几位才写 managers’。',
    'Both of my ___ cars are parked outside. I mean my mother and my father.|parents’|parent’s|parents|后一句说是妈妈和爸爸，两个人，先写成 parents。后面已经有 s，说“的”就只加一撇。',
  ],
  120: [
    'How ___ juice do you want?|much|many|few|果汁不能一个一个数，问要多少用 much。many 后面的词要能一个一个数，如 many apples。',
    'There is only a little ___ in the bowl.|rice|rices|a rice|a little 是“一点点”，说不能一个一个数的东西。米饭不能数，rice 后面不加 s。',
    'Our teacher gave us some good ___.|advice|advices|an advice|advice 是“建议”，英语里不能一个一个数，用 some advice。',
    'We do not have ___ homework today.|much|many|a few|homework 是“作业”，英语里不能一个一个数。说“没有很多”，用 much。',
    'Could you give me more ___ about the schedule?|information|informations|an information|information 是“信息”，英语里不能一个一个数，后面不加 s，前面也不加 an。schedule 是日程安排。',
    'We need to buy some new ___ for the office.|furniture|furnitures|a furniture|furniture 是“家具”的总称，英语里不能一个一个数，后面不加 s，前面也不加 a。',
  ],
  121: [
    'I ___ brush my teeth at night.|always|am always|always am|brush 是一个动作，always 直接放在它前面，中间不加 am。',
    'My mum is ___ busy in the morning.|usually|usual|more usual|前面是 is，后面是 busy，说多久一次的 usually 放在 is 后面。',
    'He ___ late for class.|is never|never|never does|late 是“迟到的”，不是一个动作，前面要有 is。never 放在 is 后面。',
    'We ___ have a quiz on Fridays.|sometimes|are sometimes|sometimes are|have a quiz 是“有小测验”，have 是这句话的动作，sometimes 放在它前面。',
    'Our system ___ goes down during working hours.|seldom|is seldom|seldom is|goes down 是“出故障停下”，是这句话的动作，seldom 放在它前面。',
    'The finance team is ___ open to new ideas.|generally|general|more general|前面是 is，后面是 open，说“通常”的 generally 放在 is 后面。finance 是财务。',
  ],
  122: [
    'I am as ___ as my brother.|tall|taller|tallest|两个 as 中间用原来的写法 tall，意思是“和哥哥一样高”。',
    'A cat is not as ___ as a tiger.|big|bigger|biggest|前面有 not，两个 as 中间也用原来的写法 big，意思是“没有老虎那么大”。',
    'This test was not as ___ as the last one.|hard|harder|hardest|前面有 not，两个 as 中间也用原来的写法 hard，意思是“没有上次那么难”。',
    'He runs as ___ as anyone in our class.|fast|faster|fastest|两个 as 中间用原来的写法。fast 既能说人快，也能说跑得快，不加 ly。',
    'The new supplier is just as ___ as the old one.|reliable|more reliable|most reliable|两个 as 中间用原来的写法 reliable，不加 more。加上 just，意思是“正好一样可靠”。supplier 是供应商。',
    'Sales this month are not as ___ as we expected.|high|higher|highest|前面有 not，两个 as 中间也用原来的写法 high，意思是“没有预想的那么高”。',
  ],
  123: [
    'I can dress ___.|myself|me|my|动作回到 I 自己身上，用 myself。',
    'The baby can feed ___. She is so clever!|herself|himself|themselves|She 说明宝宝是女孩，用 herself。',
    'The boys enjoyed ___ at the party.|themselves|himself|ourselves|前面是 the boys，“他们自己”用 themselves。enjoy themselves 是“玩得开心”。',
    'Did you hurt ___, Ben?|yourself|himself|you|直接问 Ben，用 yourself。',
    'We organised the whole event ___.|ourselves|themselves|myself|前面是 We，“我们自己”用 ourselves，不用 myself。organise 是组织，event 是活动。',
    'The director signed the letter ___. Nobody did it for him.|himself|herself|themselves|后一句说没有人替他签，就是他亲自签的。him 说明是一位男士，用 himself。',
  ],
  124: [
    'I used to ___ a teddy bear.|have|has|having|used to 后面用动词原形 have。',
    'Grandpa used to ___ a driver.|be|is|being|used to 后面用原来的样子。is 原来的样子是 be，所以填 be。',
    'My family used to ___ near the sea.|live|lived|living|used to 后面用原形 live。',
    'I did not use to ___ vegetables, but now I do.|like|liked|liking|use to 后面用动词原形 like。',
    'We used to ___ all our records on paper.|keep|kept|keeping|used to 后面用原形 keep。',
    'Did you use to ___ in sales?|work|worked|working|Did you use to 后面用原形 work。',
  ],
  125: [
    'I have been ___ for ten minutes.|waiting|wait|waits|已经等了十分钟，现在还在等。have been 后面的 wait 加 ing。',
    'It has been ___ all morning.|raining|rain|rains|has been 后面用 raining，表示一直在下。',
    'She has been ___ the violin since she was six.|playing|play|plays|从六岁拉到现在，还在拉。has been 后面的 play 加 ing。',
    'How long have you been ___ English?|learning|learn|learned|学到现在，还在学。have you been 后面的 learn 加 ing。',
    'We have been ___ this issue since Monday.|investigating|investigate|investigates|从周一持续到现在，用 have been investigating。investigate 是调查，issue 是问题。',
    'He has been ___ from home for two years.|working|work|works|两年了，现在还在家办公。has been 后面的 work 加 ing。',
  ],
  126: [
    'The soup is ___ hot that I cannot drink it.|so|such|too|空格后面只有 hot，没有东西的名字，用 so。后面的 that 说结果。',
    'It was ___ a funny film that we laughed a lot.|such|so|too|a funny film 里有 film 这个名词，用 such。',
    'He ran ___ fast that nobody could catch him.|so|such|too|空格后面只有 fast，没有东西的名字，用 so。',
    'They are ___ good friends that they share everything.|such|so|too|good friends 里有 friends 这个名词，用 such。',
    'The demand was ___ high that we ran out of stock.|so|such|too|形容词 high 后接 that，用 so。demand 是需求，run out of stock 是卖断货。',
    'It was ___ useful advice that we changed our plan.|such|so|too|advice 是名词，又不能一个一个数，用 such，不加 a。',
  ],
  127: [
    'You are Tom, ___ you?|aren’t|don’t|isn’t|前半句用 you are，附加问句用 aren’t you。',
    'She likes cats, ___ she?|doesn’t|don’t|isn’t|前半句是 likes，没有 is 也没有 can，要请 does 帮忙。前面肯定，后面就用 doesn’t。',
    'They didn’t go to the zoo, ___ they?|did|do|were|前半句是 didn’t，说的是过去。前面否定，后面就用 did。',
    'We have finished the lesson, ___ we?|haven’t|don’t|aren’t|前半句是 have finished，后面照着 have 来。前面肯定，后面就用 haven’t。',
    'You will join us on Friday, ___ you?|won’t|don’t|aren’t|前半句有 will，后面照着 will 来。前面肯定，后面就用 won’t。',
    'The report isn’t ready, ___ it?|is|does|has|前半句是 isn’t，后面照着 is 来。前面否定，后面就用 is。',
  ],
  128: [
    'If I had eaten breakfast, I ___ hungry now.|would not be|will not be|was not|没吃早饭是过去的事，结果在现在，用 would not be。',
    'If we had brought an umbrella, we ___ dry now.|would be|will be|had been|过去没带伞影响现在，用 would be。',
    'If she had gone to bed early, she ___ so sleepy this morning.|would not be|will not be|had not been|昨晚的原因，今早的结果，用 would not be。',
    'If I ___ Spanish as a child, I could read this sign now.|had learned|learn|will learn|小时候没学是过去的事，用 had learned。',
    'If we had signed the lease last year, we ___ less rent today.|would be paying|will be paying|had paid|过去的决定影响今天，用 would be paying。lease 是租约，rent 是租金。',
    'If he ___ that course last year, he would be a manager now.|had taken|takes|will take|条件指向过去，用 had taken。',
  ],
  129: [
    'The cake is gone. The dog must have ___ it.|eaten|ate|eat|看到蛋糕没了，推断狗已经吃了。must have 后面的 eat 要变成 eaten。',
    'Your shoes are very muddy. You must have ___ in the garden.|been|was|be|看到鞋上有泥，推断去过花园。must have 后面的 be 要变成 been。',
    'He knows all the answers. He must have ___ the book.|read|reading|to read|看到他什么都会，推断他读过。must have 后面用 read，写法不变，读音和 red 一样。',
    'The ground is white. It must have ___ last night.|snowed|snow|snows|last night 指过去，must have 后面用 snowed。',
    'The file has a new date. Someone must have ___ it.|changed|change|changing|根据现有证据推测过去，用 must have changed。',
    'She is not answering. She must have ___ the office.|left|leave|leaving|看到没人接，推断她已经走了。must have 后面的 leave 要变成 left。',
  ],
  130: [
    'I wish I had ___ my drink. Now I am thirsty.|brought|bring|bringing|现在口渴，后悔当时没带水。had 后面的 bring 要变成 brought。',
    'I broke my toy. I wish I had ___ careful.|been|was|be|玩具已经坏了，后悔当时不小心。had 后面的 be 要变成 been。',
    'I failed the quiz. I wish I ___ harder last night.|had studied|study|will study|昨晚没有用功，表示遗憾用 had studied。',
    'She wishes she ___ that message yesterday. Now her friend is upset.|had not sent|does not send|will not send|后悔昨天发了消息，用 had not sent。',
    'The hotel is full. I wish we ___ a room last week.|had booked|book|will book|上周没订房，表示遗憾用 had booked。',
    'We lost the data. I wish we ___ a backup the day before.|had made|make|will make|对过去没做的事感到遗憾，用 had made。',
  ],
  131: [
    'I had my hair ___ yesterday.|cut|cutting|to cut|头发自己不会剪，是别人剪的。had my hair 后面用 cut，写法不变。',
    'Dad had his bike ___.|fixed|fix|fixing|自行车自己不会修，是被别人修的，用 fixed。',
    'We had our class photo ___ last week.|taken|took|taking|照片自己不会拍，是被别人拍的，take 要变成 taken。',
    'She had her glasses ___ at the shop.|repaired|repair|repairing|眼镜自己不会修，是被店里的人修的，用 repaired。',
    'We are having the office ___ next week.|painted|paint|painting|办公室是被别人粉刷的，paint 加 ed，写成 painted。',
    'You should have the contract ___ by a lawyer.|checked|check|checking|合同是被律师检查的，check 加 ed，写成 checked。',
  ],
  132: [
    'My kite, ___ is red, flies high.|which|what|where|逗号里补充说明风筝，用 which。',
    'My grandma, ___ is seventy, can ride a bike.|who|which|what|逗号中间补充说明奶奶，奶奶是人，用 who。',
    'Beijing, ___ I was born, is very big.|where|which|what|I was born 前后都不缺东西，说的是在那里出生，用 where。',
    'Our school library, ___ opens at eight, has many comics.|which|what|where|opens 前面缺“什么”，图书馆是东西，用 which。',
    'Mr Zhao, ___ joined us in May, now leads the project.|who|which|what|赵先生是人，用 who。前面有逗号，不能用 that。',
    'The annual report, ___ was published today, shows strong growth.|which|that|what|前面是报告，是东西，用 which。中间有逗号，不能用 that。',
  ],
  133: [
    'By bedtime I will have ___ my drawing.|finished|finish|finishing|到睡觉那时，画已经画完了。will have 后面的 finish 要加 ed。',
    'By six o’clock Mum will have ___ dinner.|made|make|making|到六点那时，晚饭已经做好了。will have 后面的 make 要变成 made。',
    'By the end of term, we will have ___ twenty books.|read|reading|to read|到学期末那时，已经读完二十本。will have 后面用 read，写法不变，读音和 red 一样。',
    'By next year, I ___ this school.|will have left|have left|had left|by next year 指到将来某时已完成，用 will have left。',
    'By the time you land, the meeting ___.|will have ended|has ended|had ended|你落地还没到，到那时会议已经结束了。将来某个时间之前做完的事，用 will have ended。',
    'By December, she will have ___ here for five years.|been|be|being|到十二月，她就在这里满五年了。will have 后面的 be 要变成 been。',
  ],
  134: [
    'Small ___ he is, he is very strong.|as|despite|but|平时说 Although he is small。想强调 small，把它放到最前面，后面接 as。',
    'Hungry ___ she was, she shared her cake.|as|despite|but|平时说 Although she was hungry。想强调 hungry，把它放到最前面，后面接 as。',
    'Difficult ___ the task was, we did not give up.|as|despite|but|平时说 Although the task was difficult。把 Difficult 放到最前面，后面就用 as。',
    'Much ___ I like music, I must study now.|as|despite|in spite|平时说 Although I like music very much。把 Much 放到最前面，后面就用 as。',
    'Strange ___ it may seem, the cheaper model sells less.|as|despite|but|平时说 Although it may seem strange。把 Strange 放到最前面，后面就用 as，意思是“虽然看起来奇怪”。',
    'Hard ___ we tried, we could not reach the client.|as|despite|but|平时说 Although we tried hard。想强调 hard，把它放到最前面，后面接 as。client 是客户，reach 在这里是联系上。',
  ],
  135: [
    'Mum asks that I ___ home before six.|be|being|to be|妈妈要求我六点前到家。说要求，that 后面用原来的样子 be，不用 am。',
    'The doctor suggested that he ___ more water.|drink|to drink|drinking|suggest 是“建议”。建议别人做的事，that 后面用 drink，不加 s。',
    'The teacher insisted that every student ___ on time.|be|being|to be|insist 在这里是“坚决要求”。要求别人做到的事，that 后面用 be，不用 is。',
    'It is important that she ___ the rules.|follow|to follow|following|It is important that 后面说应该怎么做，用原形 follow。she 是一个人，也不加 s。',
    'The board recommended that the company ___ a new supplier.|find|to find|finding|表示建议，that 后面用原形 find，不加 s。board 是董事会，supplier 是供应商。',
    'The contract requires that the buyer ___ within thirty days.|pay|to pay|paying|require 是“要求”。要求做的事，that 后面用 pay，不加 s。contract 是合同，within thirty days 是三十天内。',
  ],
  136: [
    "A: ___ is your English teacher? B: Mr Green.|Who|Whose|How|回答是 Mr Green，是一个人，所以问“是谁”，用 Who。",
    "A: ___ bag is this? B: It’s Amy’s.|Whose|Who|Who’s|回答是 Amy 的，问“谁的包”用 Whose。",
    "A: ___ do you play basketball? B: Twice a week.|How often|How long|How many|Twice a week 说的是一周两次，问多久一次用 How often。",
    "A: How long ___ it take you to get to school? B: About ten minutes.|does|is|do|句子里的动词是 take，说的是 it，提问加 does。",
    "A: Who ___ the window just now? B: Peter did. It was hot in here.|opened|did opened|opens|窗户是谁开的？Who 就站在“谁”的位置上，后面直接用 opened，不加 did。",
    "A: ___ have you been in the school band? B: For two years. We practise every Friday.|How long|How often|How many|For two years 是一段时间，用 How long。"
  ],
  137: [
    "The park is full of roses. ___ beautiful flowers they are!|What|How|What a|flowers 是东西的名字，用 What。flowers 有 s，不止一朵，前面不加 a。",
    "Listen to Amy. ___ beautifully she sings!|How|What|What a|beautifully 说唱得怎么样，后面没有东西的名字，用 How。What 后面要有东西或人的名字。",
    "I could not stop reading last night. ___ interesting book it was!|What an|What a|How|book 是一个能数的东西，interesting 的读音以元音开头，用 What an。",
    "It has rained for three days. ___ bad weather we are having!|What|What a|How|weather 是名词，但不能数，用 What，不加 a。",
    "Your little brother is only four, and he can read this book. How clever ___!|he is|is he|he|这是在夸他，不是提问。感叹句后面先说 he，再说 is，像平常说话那样。",
    "A: I want to buy a coat for your brother. How tall ___? B: He is about 1.7 metres.|is he|he is|he|句末是问号，在问身高，is 放到 he 前面。"
  ],
  138: [
    "Look at those black clouds. It ___ soon.|is going to rain|rains|rained|看到黑云，知道马上要下雨，用 is going to rain。",
    "___ you going to join the music club this term?|Are|Do|Will|be going to 提问，把 be 放到最前面，you 配 Are。",
    "A: Oh no, I forgot my pen. B: Did you? Don’t worry. I ___ you one of mine.|will lend|am going to lend|lent|Did you 说明刚刚才知道他没带笔。当场决定借给他，用 will lend。",
    "A: Why are you buying a tent? B: We ___ this weekend. We planned it last month.|are going to camp|will to camp|are going camp|上个月就计划好了，用 are going to camp。camp 是露营。",
    "My parents ___ going to buy a new car this year because the old one still works well.|aren’t|don’t|won’t|be going to 的否定在 be 后加 not，parents 是复数，用 aren’t。",
    "A: What ___ your cousin going to do after the exam? B: She is going to learn to swim.|is|are|does|后面有 going to，your cousin 是一个人，用 is。"
  ],
  139: [
    "When ___ you buy that bike?|did|have|were|用 when 问过去什么时候买的，用 did，后面的 buy 是原形。",
    "My cousin is good at chess. He ___ five prizes so far.|has won|won|wins|so far 表示到目前为止，用 has won。chess 是国际象棋。",
    "A: Where is Ben? B: He ___ the library. He will be back at five.|has gone to|has been to|goes to|Ben 五点才回来，说明去了还没回，用 has gone to。",
    "I ___ Beijing twice, so I can tell you some good places to visit.|have been to|have gone to|go to|去过两次，现在能给你介绍，用 have been to。",
    "My grandfather ___ in that village for ten years, and then he moved to the city in 1998.|lived|has lived|lives|1998 年就搬走了，住在村里的事早已结束，用 lived。",
    "I like this watch very much. I ___ it for three years, and it still works well.|have had|have bought|had|到现在有三年了，现在还在用，用 have had。"
  ],
  140: [
    "I got full marks. My mum was very happy ___ she saw my test score.|when|until|so|看到满分的时候很高兴，用 when。",
    "Please wait here ___ I come back.|until|because|although|意思是“一直等到我回来”。等待到那时为止，用 until。",
    "___ the maths problem was hard, Lily worked it out in five minutes.|Although|Because|Until|题难，她却很快做出来，用 Although。work out 是算出来。",
    "___ I got home and opened the door, the cat ran out.|When|While|Until|到家、开门都是一下子就完成的动作，用 When。",
    "Although the test was difficult, ___ well.|most of us did|but most of us did|so most of us did|前面有 Although，后半句直接说 most of us did，不再加 but。",
    "The film was very long, and Dad fell asleep ___ he was watching it.|while|until|so|看电影是持续的动作，在看的时候睡着了，用 while。"
  ],
  141: [
    "The ball is on the floor ___ the bed. I can’t see it from here.|under|in|between|球在地上，被床挡住了，是在床下面，用 under。",
    "We have a map of China ___ the wall of our classroom.|on|in|at|地图贴着墙面，用 on，不管墙是不是立着的。",
    "I’ll wait for you ___ the bus stop.|at|on|between|公交站在这里只是一个碰头的点，用 at。in 说的是在里面。",
    "In this photo, Dad is on my left and Mum is on my right. I am ___ them.|between|behind|under|左边是爸爸，右边是妈妈，我在他们中间，用 between。",
    "Look up. There is a little bird singing ___ that tall tree.|in|on|between|鸟不长在树上，停在枝叶中间，用 in。",
    "I couldn’t see the film well because a very tall man was sitting ___ me.|in front of|behind|under|高个子挡住了我，说明他坐在我前面，用 in front of。"
  ],
  142: [
    "___ moon looks very big and round tonight.|The|A|An|moon 只有一个，大家都知道说的是哪一个，用 The。",
    "Amy has music lessons on Fridays. She is learning to play ___.|the piano|an piano|pianos|说会弹哪种乐器，前面加 the，所以是 play the piano。踢球、打球才不加。",
    "We usually have ___ at seven in the morning.|breakfast|the breakfast|a breakfast|breakfast 是三餐里的一餐，说平时吃饭，前面什么都不加。",
    "A: What is that by the door? B: It is ___ old umbrella. I don’t know whose it is.|an|the|a|第一次提到，又不知道是谁的，old 的读音以元音开头，用 an。",
    "It is so cold! This is ___ time I have seen snow in my life.|the first|first|a first|first 表示“第一”，前面用 the。",
    "___ are clever animals, so many families like to keep one as a pet.|Dogs|The dogs|The dog|说所有的狗，用复数 Dogs，什么都不加。"
  ],
  143: [
    "It’s very dangerous here. You ___ swim in this river.|mustn’t|needn’t|may|很危险，禁止游泳，用 mustn’t。",
    "A: ___ I use your ruler, please? B: Sure. Here you are.|May|Must|Should|对方说 Sure，把尺子递过来，说明是在问“可以吗”，用 May I。",
    "A: Must I finish the work now? B: No, you ___. You can do it tomorrow.|needn’t|mustn’t|can’t|明天做也行，说明现在不必做完，用 needn’t。",
    "That boy ___ be Jack. Jack went to Beijing this morning and is still there.|can’t|must|may|Jack 在北京，那个男孩不可能是他，用 can’t be。",
    "I’m not sure where Lucy is. She ___ be in the library. She sometimes reads there after class.|may|must|can’t|前面说不确定，只是猜可能在，用 may。",
    "The traffic light is red now, so all the drivers ___ stop and wait.|must|may|needn’t|红灯时停车不是可做可不做的，一定要做，用 must。"
  ],
  144: [
    "Yesterday Amy said that she ___ tired and wanted to sleep.|was|is|were|前面是 said，后面用过去的形式 was。",
    "The baby looks sad. Do you know ___ he is crying?|why|what|who|宝宝看着很难过，想知道的是“为什么哭”，用 why。",
    "Our teacher told us that the earth ___ around the sun.|goes|go|going|地球绕太阳转是永远不变的事实，仍用一般现在时。",
    "He promised that he ___ me the next day, but he forgot.|would call|will call|calls|前面是 promised，后面 will 要变成 would。promise 是答应。",
    "Excuse me, can you tell me ___? I don’t want to miss it.|what time the train leaves|what time does the train leave|what time leaves the train|放进大句子里，先说主语 the train，再说 leaves。",
    "I’m not sure if my aunt ___ tomorrow. If she comes, I will be very happy.|will come|comes|came|第一个 if 是“是否”，tomorrow 是将来，用 will come。"
  ],
  145: [
    "Look at the ducks. They ___ yellow.|are|is|am|they 说的是好几只鸭子，用 are。",
    "A: ___ you a new student? B: Yes, I am.|Are|Am|Is|空格后面是 you，用 Are。回答 Yes, I am 说的是“我”，才用 am。",
    "Tom and his dog ___ in the park now.|are|is|am|汤姆加上狗，一共两个，用 are。别只看挨着空格的 dog。",
    "It’s Sunday. Our teacher ___ at school today.|isn’t|aren’t|don’t|老师是一个人，说“不在”，用 isn’t。",
    "A: Are your shoes new? B: No, ___. They are very old.|they aren’t|it isn’t|they don’t|鞋子是两只，用 they。问句用 Are，回答用 aren’t。",
    "My little brother ___ ice cream very much.|likes|is like|is likes|likes 已经是“喜欢”，前面不用加 is。"
  ],
  146: [
    "My parents ___ a small shop.|have|has|are|parents 是爸爸和妈妈，两个人，用 have。",
    "We don’t ___ any milk at home.|have|has|having|前面有 don’t，后面用 have。",
    "Lily ___ a brother, but she has two sisters.|doesn’t have|doesn’t has|don’t have|莉莉是一个人，说“没有”，用 doesn’t have。",
    "A: ___ she have a pet? B: Yes. It is a white rabbit.|Does|Do|Is|问“她有没有”，用 Does 开头。",
    "A: Do Tom and Ben have bikes? B: Yes, they ___.|do|have|are|用 Do 问，回答就用 do：Yes, they do. 这里不重复 have。",
    "Look! ___ a baby panda under the tree.|There is|There has|There have|说哪里有一只熊猫，用 There is。"
  ],
  147: [
    "A: What can your robot do? B: It can ___.|dance|dances|dancing|can 后面的词不变样，用 dance。",
    "___ you help me, please?|Can|Are|Am|这是请别人帮忙，“你能帮我吗”说 Can you help me?，用 Can 开头。",
    "The box is too heavy. I ___ move it.|can’t|can|not|too heavy 是“太重”，所以搬不动。说做不到，用 can’t。",
    "A: Can your dad cook? B: ___. His noodles are great.|Yes, he can|Yes, he does|No, he can’t|用 Can 问，就用 can 答。面条做得好，说明会做饭。",
    "A: ___ swim? B: No, he can’t. He is only two.|Can he|Does he can|He can|提问时，把 Can 放到 he 前面。",
    "A: ___ like football? B: Yes, we play it every Sunday.|Do you|Can you|Are you|回答说 we play it，问的是喜不喜欢，不是会不会，用 Do you。"
  ],
  148: [
    "Do you have ___ brothers or sisters?|any|a|one|这是在问“有没有”兄弟姐妹，用 any。请人吃东西、向人要东西时，常用 some。",
    "Look! There are ___ cows on the hill.|some|any|a|山上有一些牛。没有 not，也不是问有没有，用 some。",
    "A: Would you like ___? B: Yes, please. I love rice.|some rice|a rice|some rices|请别人吃，用 some。rice 不加 s。",
    "There isn’t ___ in my cup. Can I have some?|any water|some water|a water|看前面的 isn’t，说的是杯子里没有水，用 any。",
    "I can see some birds in the tree, but I can’t see ___.|any monkeys|some monkeys|a monkeys|前面有 can’t，用 any。monkeys 要加 s。",
    "A: Can I have ___, please? B: OK. Here is one for you.|an egg|some eggs|any eggs|回答说 one，只要了一个，用 an egg。"
  ],
  149: [
    "A: How many ___ do you have? B: Two.|pens|pen|a pen|how many 后面的词要加 s。",
    "A: How many cows are there on the farm? B: ___.|Ten|Ten yuan|Yes, there are|How many 问有几头，回答说数字。",
    "How much ___ do you want in your cup?|milk|milks|eggs|how much 后面跟不能一个一个数的东西，用 milk。",
    "A: How much ___ these shoes? B: They are ninety yuan.|are|is|do|shoes 有 s，说的是一双鞋，用 are。回答里的 They are 也能帮你看出来。",
    "A: ___ do we have? B: Only one bag. Let’s buy some more.|How much rice|How many rice|How much rices|英语里 rice 不一个一个数，用 how much，后面不加 s。",
    "A: ___ do you want? B: Two, please. I’m very hungry.|How many eggs|How much eggs|How many egg|鸡蛋能一个一个数，用 how many，egg 加 s。回答 Two 也说明是几个。"
  ],
  150: [
    "My sister likes ___ pictures.|drawing|draws|draw|喜欢做什么，like 后面的词加 ing。",
    "We want ___ in the snow.|to play|playing|play|想做什么，用 want to，后面的词不变样。",
    "A: Does your brother like vegetables? B: No, he ___.|doesn’t|don’t|isn’t|用 Does 问，就用 doesn’t 答。",
    "A: ___ you like a glass of water now? B: Yes, please.|Would|Do|Are|请别人喝水，问现在想不想要，用 Would you like。",
    "I ___ ice cream, but I don’t want any now. It is too cold today.|like|want|am like|平时喜欢，用 like。只是今天不想吃。",
    "Lily likes ___, but today she wants to play ping-pong.|playing football|plays football|play football|喜欢做什么，like 后面的词加 ing。"
  ],
  151: [
    "Is your baby cousin a boy ___ a girl?|or|and|but|宝宝不是男孩就是女孩，从两个里面选一个，用 or。",
    "Monday, Tuesday ___ Wednesday are school days.|and|or|but|三天都要上学，加在一起，用 and。",
    "The sun is out, ___ it isn’t warm today.|but|or|so|出太阳了，但是不暖和，让人想不到，用 but。",
    "A: Would you like rice ___ noodles? B: Noodles, please.|or|and|but|回答只选了面条，说明是二选一，用 or。",
    "My baby brother is only three months old. He can’t walk ___ talk.|or|and|but|两样都不会，前面有 can’t，用 or。",
    "A: Is your new pet a cat or a dog? B: ___.|It’s a cat|Yes, it is|No, it isn’t|问是猫还是狗，要说出是哪一个，不能只答 Yes 或 No。"
  ],
  152: [
    "There are seven ___ in a week.|days|day|the day|前面有 seven，不止一天，day 后面加 s，写成 days。",
    "We have two art lessons today. This morning we had one. Now it’s time for the ___ one.|second|two|first|早上上过一节，现在是第二节，用 second。",
    "Mum is making me a big cake. Today is my ___ birthday.|tenth|ten|the tenth|过生日要说“第几个”，十岁生日就是第十个，用 tenth，不用 ten。",
    "Nine boys are waiting for the bus. Tom is the last one, so he is the ___ boy.|ninth|nineth|nine|一共九个，汤姆是最后一个，就是第九个，写成 ninth。",
    "A: Which class are you in? B: I’m in ___. Our classroom is near the library.|Class Three|Three Class|Class Third|说三班，数字放在 Class 后面，用 Three。",
    "We stayed on the farm for ___. It was great to see the cows and sheep every day.|three days|third days|the third day|说一共住了几天，用 three days。"
  ],
  153: [
    "The boy to ___ you talked just now is my cousin.|whom|who|which|to 放在前面，后面指人，用 whom。",
    "The girl ___ bike was stolen had to walk home.|whose|who|her|说“女孩的自行车”，用 whose。",
    "The pen with ___ he wrote the letter was a birthday gift.|which|that|what|with 放在前面，后面指钢笔，用 which。",
    "The village ___ my father was born in is very small.|which|where|what|句子后面已经有 in，这里用 which。",
    "The day on ___ we first met was very cold.|which|when|that|on 放在前面，后面指日子，用 which。",
    "Do you know the woman ___ is standing by the door?|who|whom|whose|后面是 is standing，缺主语，用 who。",
  ],
  154: [
    "___ he will come is not known yet.|Whether|If|What|意思是“他来不来”，放在开头用 Whether。",
    "It is a pity ___ you can’t stay longer.|that|what|whether|小句子 you can’t stay longer 意思已经完整，只要用 that 连起来。",
    "What the old man needs ___ a warm coat for the winter.|is|are|be|What the old man needs 整个说的是一样东西，当成一个，用 is。",
    "Where ___ the gold is still a secret.|he hid|did he hide|he hide|这不是在提问，where 后面先说 he，再说 hid。藏的事在过去，用 hid。",
    "___ makes this book special is its ending.|What|That|Whether|后面 makes this book special 缺的是“什么”，用 What。整句说：让这本书特别的，是它的结尾。",
    "___ doesn’t matter whether we win or lose.|It|That|What|真正在说的是 whether 后面那件事，它太长，放到了后面，前面用 It 占位置。",
  ],
  155: [
    "He was ill last week. That was ___ he didn’t come to school.|why|because|what|前一句说他病了，是原因。没来上学是结果，结果前面用 why。because 后面说的是原因。",
    "It looks ___ it is going to rain. Take an umbrella.|as if|that|what|“看起来好像要下雨”，用 looks as if。后面跟完整的小句子。",
    "Nobody knows yet. The question is ___ we can finish it today.|whether|that|what|还没人知道，意思是“能不能”，用 whether。",
    "Tom didn’t come to school yesterday. That was ___ he was ill.|because|why|what|“病了”是没来的原因，用 because。",
    "My hometown is no longer ___ it used to be. Everything has changed.|what|that|which|it used to be 后面缺内容，意思是“以前的样子”，用 what。",
    "The reason why he was late is ___ he missed the bus.|that|why|what|小句子说清原因是什么，它自己不缺内容，用 that。",
  ],
  156: [
    "I have no idea ___ he lives now.|where|what|which|不知道的是“他住在哪里”。he lives now 没说住在哪里，缺的是地方，用 where。",
    "The question ___ we should go or stay has not been answered.|whether|what|which|去还是留，意思是“是否”，用 whether。",
    "The hope that ___ his son again gave him strength.|he would see|would he see|seeing|小句子里先说 he，再说 would see。strength 是力量。",
    "There is no doubt ___ she will win the match.|that|what|which|“毫无疑问”是 There is no doubt that。",
    "The news ___ he told me was not true.|that|what|who|told me 后面缺内容，that 代替消息，说明是哪条消息。",
    "The news that the two schools will become one ___ true.|is|are|be|主语是 The news，当一件事，用 is。",
  ],
  157: [
    "The soup smells ___. What’s in it?|good|well|nicely|说汤闻起来怎么样，用形容词 good。",
    "It rained ___ last night, so the road is still wet.|heavily|heavy|hardly|rained 是动作，说雨下得怎么样，用 heavily。heavy 说人或东西重。",
    "She looked ___ when she heard the bad news.|sad|sadly|sadness|说她看起来怎么样，用形容词 sad。",
    "He worked so ___ that he passed the exam.|hard|hardly|harder|努力学习是 work hard，hard 不变。",
    "___, nobody was hurt in the accident.|Luckily|Lucky|Luck|不是说哪个人，是说整件事“幸好”，用 Luckily 放在最前面。",
    "The boy looked ___ at the broken toy and began to cry.|sadly|sad|sadness|looked at 是“看”这个动作，说他难过地看，用 sadly。looked 后面没有 at，说“看起来”，才用 sad。",
  ],
  158: [
    "Some students like music. ___ like sports.|Others|Other|Another|意思是“另外一些学生”，后面没有名词，用 Others。",
    "Do you have any ___ questions?|other|another|others|后面有 questions，用 other。",
    "There are ten apples. Two are green, and ___ are red.|the others|another|the other|剩下的八个全是红的，用 the others。",
    "We need ___ two chairs. Only eight people have a seat.|another|other|others|“再来两把”，数字前面用 another。",
    "She held a bag in one hand and a cup in ___.|the other|another|others|人有两只手，剩下的那只用 the other。",
    "Tom is taller than any ___ boy in his class.|other|another|others|汤姆自己也在班里，要说比“别的”男孩高。any 说的是任何一个，后面跟 boy，用 other。",
  ],
  159: [
    "Be careful. There is ___ glass on the floor.|broken|breaking|broke|玻璃已经被打破了，用 broken。",
    "The language ___ in that country is Spanish.|spoken|speaking|speaks|先看语言是自己说，还是被人说。语言是被人说的，用 spoken。",
    "The film was so ___ that I almost fell asleep.|boring|bored|bore|电影让人觉得没意思，用 boring。",
    "Anyone ___ to join the club can write their name here.|wanting|wants|wanted|先看是自己想，还是被人想。人自己想参加，want 加 ing。",
    "The bridge ___ now will open next year.|being built|built|building|now 说现在正在被建，用 being built。",
    "The number of people ___ English online is growing.|learning|learned|learn|先看是自己学，还是被人学。人自己在学，learn 加 ing。",
  ],
}

// 听力屋的近似句：只播放原句录音，近似句只作文字选项，因此不需要新录音。
// 顺序与三种学习模式的例句一致。
const listenTraps = {
  0: [['My puppy loved milk.', 'My puppies love milk.'], ['He studies after school.', 'She studied after school.'], ['The store opens at five.', 'The stores open at nine.']],
  1: [['The rabbits are jumping.', 'The rabbit was jumping.'], ['They were playing basketball.', 'We are playing basketball.'], ['We are boarding the train.', 'They are boarding the plane.']],
  2: [['I found a shell today.', 'He found a shell yesterday.'], ['Our team wins every day.', 'Your team won yesterday.'], ['I send the report every day.', 'I sent the reports yesterday.']],
  3: [['We will visit the farm.', 'He will visit the zoo.'], ['I will join the team.', 'She will join the club.'], ['We will call you tonight.', 'He will call you tomorrow.']],
  4: [['I have eaten my cakes.', 'He has eaten his cake.'], ['He has finished his project.', 'She has finished her projects.'], ['I have booked a car.', 'He has booked a room.']],
  5: [['I see ten ducks.', 'I see two dogs.'], ['I need three pans.', 'I need four pens.'], ['We need ten tickets.', 'We need two buckets.']],
  6: [['It is an ant.', 'It was an egg.'], ['She has an idea.', 'He had an idea.'], ['I need an envelope.', 'He needs an invoice.']],
  7: [['My dog is bigger than his.', 'My frog is bigger than yours.'], ['This exam is easier than the next one.', 'That exam is easier than the last one.'], ['The train is faster than the car.', 'The bus is faster than the train.']],
  8: [['We were drawing at night.', 'We are drawing at noon.'], ['He was reading at eight.', 'She was reading at nine.'], ['I was driving when he called.', 'He was driving when you called.']],
  9: [['The cake was made by Mum.', 'The cakes were made by Dad.'], ['The matches were cancelled.', 'The match will be cancelled.'], ['The prices were reduced.', 'The price will be reduced.']],
  10: [['If it rains, we will play outside.', 'If it snows, we will play inside.'], ['If I pass, he will celebrate.', 'If he passes, I will celebrate.'], ['If we hurry, we will catch the plane.', 'If they hurry, they will catch the train.']],
  11: [['I see a boy who can fry.', 'I see a girl who can fly.'], ['He is the student who won.', 'She is the student who ran.'], ['I know a guide who speaks Spanish.', 'I know a guard who speaks English.']],
  100: [['They are my hats.', 'They are my caps.'], ['We were friends.', 'They are friends.'], ['They need our team.', 'They lead your team.']],
  101: [['This is his doll.', 'This is her ball.'], ['This is your bag.', 'That is my bag.'], ['We checked your tickets.', 'We checked our pockets.']],
  102: [['There is a frog on the pond.', 'There are frogs in the pond.'], ['There is a bee.', 'There is a key.'], ['There are two exits on this door.', 'There are ten exits on this floor.']],
  103: [['I get up at eleven.', 'He gets up at seven.'], ['We met at six.', 'We meet at ten.'], ['The workshop starts on Sunday.', 'The workshop started on Monday.']],
  104: [['I can jump far.', 'He can jump high.'], ['I can drive.', 'He can draw.'], ['You must wear a life vest.', 'They must wear a life jacket.']],
  105: [['I like drawing ships.', 'He likes drawing fish.'], ['I enjoy biking.', 'He enjoys hiking.'], ['We enjoy exploring old cities.', 'They enjoy exploring new cities.']],
  106: [['I want to pay.', 'He wants to play.'], ['We want to trade.', 'They want to travel.'], ['They plan to leave early.', 'We plan to live nearby.']],
  107: [['This is my biggest boat.', 'This is his biggest toy.'], ['Amy is the tallest in his class.', 'Amy is the tallest in our class.'], ['It is the busiest road in the region.', 'It was the busiest port in the region.']],
  108: [['Do you know where my pear is?', 'Do you know where your bear is?'], ['I wonder where he is.', 'I wonder where she was.'], ['Could you tell me where the meeting starts?', 'Could you tell me when the meeting ends?']],
  109: [['The birds had gone before I arrived.', 'The bird had gone before he arrived.'], ['The bus had left before he arrived.', 'The boat had left before I arrived.'], ['The train had already left when he got there.', 'The plane had already left when we got there.']],
  110: [['If I had wings, he would fly.', 'If I had wings, I would cry.'], ['If I had time, he would go.', 'If he had time, I would go.'], ['If I lived closer, I would drive to work.', 'If he lived closer, he would walk to work.']],
  111: [['Although it was cold, we stayed inside.', 'Although it was hot, we played outside.'], ['Although it rained, we stayed.', 'Although it snowed, we played.'], ['Although the price fell, demand remained strong.', 'Although the price rose, demand remained weak.']],
  112: [['Never have I seen such a big snail.', 'Never have we seen such a big whale.'], ['Never have I seen such a zoo.', 'Never has he seen such a view.'], ['Rarely do we receive such clear requests.', 'Rarely do they receive such clear feedback.']],
  113: [['If I had run faster, he would have won.', 'If he had run faster, he would have won.'], ['If I had known, I would have hoped.', 'If he had known, he would have helped.'], ['If we had booked earlier, we would have paid more.', 'If they had booked earlier, they would have paid less.']],
  114: [['Holding my kite, I ran to the bench.', 'Holding my kite, he ran to the beach.'], ['He sat by the window, reading.', 'She sat by the window, eating.'], ['Reviewing the report, I noticed two errors.', 'Reviewing the record, he noticed an error.']],
  115: [['It was my puppy that took the clock.', 'It was your puppy that took the sock.'], ['It was yesterday that we met.', 'It was on Tuesday that they met.'], ['It was in June that we closed the office.', 'It was in July that we opened the office.']],
  116: [['These shells are big.', 'These bells are pink.'], ['Those boats are far apart.', 'These boats are not far away.'], ['Those horses face the sea.', 'Those houses face the street.']],
  117: [['Please feed the bird.', 'Please find the fish.'], ['Please close the case.', 'Please open the gate.'], ['Please send the form.', 'Please sign the forms.']],
  118: [['Do you like mangoes?', 'Does he like bananas?'], ['Does he live here?', 'Do they leave here?'], ['Does the hostel offer breakfast?', 'Does the hotel offer parking?']],
  119: [['This is Amy’s doll.', 'This is Andy’s ball.'], ['This is Ben’s bat.', 'This is Jen’s hat.'], ['The manager’s office is downstairs.', 'The doctor’s office is upstairs.']],
  120: [['How much juice do we need?', 'How much rice is left?'], ['How much meat is left?', 'How much milk is lost?'], ['How much information do they need?', 'How much information did we need?']],
  121: [['I always brush my shoes.', 'He always brushes his teeth.'], ['He is often here.', 'She is often late.'], ['We usually travel by plane.', 'They usually travel by train.']],
  122: [['I am as tall as my brother.', 'He is as tall as his sister.'], ['Her boat is as fast as his.', 'His boat is as fast as mine.'], ['The new road is as fast as the old one.', 'The new route is not as fast as the old one.']],
  123: [['He dressed himself.', 'She dresses herself.'], ['I taught myself to swing.', 'He taught himself to swim.'], ['They completed the work by the weekend.', 'We completed the work by ourselves.']],
  124: [['I used to sleep with a toy car.', 'He used to sleep with a teddy bear.'], ['I used to collect stones.', 'He used to collect stamps.'], ['I used to work in a small bakery.', 'I used to walk to a small office.']],
  125: [['I have been building a snowman.', 'He has been building a sandcastle.'], ['We have been painting all week.', 'They have been painting all day.'], ['We have been waiting for half an hour.', 'We have been working for an hour.']],
  126: [['The puppy was so small that it fit in my bag.', 'The kitten was so small that it fit in my hat.'], ['It was so cold that the river froze.', 'It was so hot that the cake melted.'], ['The room was so quiet that I could hear the crowd.', 'The room was so quiet that I could see the clock.']],
  127: [['You liked ice cream, didn’t you?', 'You like iced tea, don’t you?'], ['You liked tea, didn’t you?', 'You like tennis, don’t you?'], ['The flight leaves at nine, doesn’t it?', 'The flight left at noon, didn’t it?']],
  128: [['If I had slept earlier, I would have felt better.', 'If he had slept earlier, he would feel better now.'], ['If I had slept well, I would feel fine now.', 'If I had eaten well, I would feel better now.'], ['If we had invested earlier, we would own the business now.', 'If they had invested earlier, they would own the building now.']],
  129: [['The rabbit must have eaten the apple.', 'The rabbits must have eaten the carrots.'], ['He must have slept already.', 'She must have left already.'], ['The courier must have taken the wrong bag.', 'The doctor must have taken the wrong road.']],
  130: [['I wish I had saved my money.', 'I wish he had saved my drawing.'], ['I wish I had brought a hat.', 'I wish he had bought a coat.'], ['I wish I had accepted the order.', 'I wish we had accepted the offer.']],
  131: [['We had our bike fixed.', 'We had our kite painted.'], ['We had our roof painted.', 'We had our room repaired.'], ['I had my car serviced last week.', 'He had his car serviced yesterday.']],
  132: [['My dog, which loves water, cannot swim.', 'My frog, which loves water, can swim.'], ['Our boat, which is blue, is old.', 'Our coat, which is blue, is new.'], ['Our office, which overlooks the park, is bright.', 'Our office, which overlooks the bay, is quiet.']],
  133: [['By bedtime I will have read three stories.', 'By bedtime he will have read two stories.'], ['By noon I will have left.', 'By nine I will have finished.'], ['By May we will have finished the survey.', 'By March they will have finished the survey.']],
  134: [['Little as he was, he could sing.', 'Little as she was, she could swim.'], ['Young as he is, he leads the team.', 'Young as she was, she led the team.'], ['Busy as he was, he returned my call.', 'Busy as she was, she returned my car.']],
  135: [['The teacher suggested that Tom read.', 'The teacher suggested that Tom stay.'], ['They requested that she attend.', 'We requested that he attend.'], ['The board requested that the director resign.', 'The bank requested that the director attend.']],
  136: [
    [
      "Where is your hat?",
      "Where is my cat?"
    ],
    [
      "What time does he get up?",
      "What time did you get up?"
    ],
    [
      "How often does he play tennis?",
      "How often did you play tennis?"
    ]
  ],
  137: [
    ["What a cute hat it is!","What a cute cat it was!"],
    ["How tall your mother is!","How old your brother is!"],
    ["What lovely flowers those are!","What lovely colours these are!"],
  ],
  138: [
    [
      "I am going to buy a kite.",
      "He is going to fly a kite."
    ],
    [
      "We are going to see a friend tonight.",
      "They are going to see a film tonight."
    ],
    [
      "They are going to move to a new flat this month.",
      "We are going to move to a new flat next month."
    ]
  ],
  139: [
    ["I lost my bag yesterday.","I lost my ball today."],
    ["He has been to Shanghai twice.","She has gone to Shanghai."],
    ["I have seen the report. I saw it today.","I have sent the report. I sent it yesterday."],
  ],
  140: [
    ["He was happy because he won.","I was happy because we won."],
    ["I was tired, so I went to bed late.","He was tired, so he went to bed early."],
    ["The flight was late because it rained.","The train was late because it snowed."],
  ],
  141: [
    [
      "My shoes are on the box.",
      "My shoes were in the box."
    ],
    [
      "The clock was on the wall.",
      "The clocks are on the wall."
    ],
    [
      "We were waiting at the gate.",
      "We are waiting at the gym."
    ]
  ],
  142: [
    [
      "I saw a bird. The bird was blue.",
      "I see a bird. The bird is black."
    ],
    [
      "I bought a book. The book is about sport.",
      "I brought a book. The book is about space."
    ],
    [
      "We saw a film. The film was very loud.",
      "We saw a film. The film wasn’t very long."
    ]
  ],
  143: [
    [
      "You may hold my hand.",
      "You must hold her hand."
    ],
    [
      "You should drink some water.",
      "We should drink more water."
    ],
    [
      "It may rain this evening.",
      "It may snow this afternoon."
    ]
  ],
  144: [
    [
      "I think we are right.",
      "I thought you were right."
    ],
    [
      "I don’t know if she likes music.",
      "I don’t know why he likes music."
    ],
    [
      "He said that he was busy.",
      "She said that she was hungry."
    ]
  ],
  145: [
    [
      "I am nine years old.",
      "He is ten years old."
    ],
    [
      "The cat is on the table.",
      "The cap is under the table."
    ],
    [
      "Those pears are very big.",
      "Those bears are not big."
    ]
  ],
  146: [
    ["I have a red bike.","I have a green kite."],
    ["My dog has a long tail.","Your dog has a short tail."],
    ["My sister has a new dog.","My brother has a new job."],
  ],
  147: [
    ["My bird can say goodbye.","Your bird can say hello."],
    ["A rabbit can jump very fast.","A horse can run very fast."],
    ["I can drive, but I can’t sing.","I can’t drive, but I can swim."],
  ],
  148: [
    [
      "I have some new shoes.",
      "I have some old toys."
    ],
    [
      "There is some juice in the cup.",
      "There is some milk in the glass."
    ],
    [
      "There are some apples on the tree.",
      "There aren’t any birds in the tree."
    ]
  ],
  149: [
    ["How many animals can you see?","How many apples do you see?"],
    ["How many legs does a bird have?","How many eyes does a bee have?"],
    ["How much water do they drink every day?","How much milk do you drink every day?"],
  ],
  150: [
    ["I like swimming with my friends.","I like singing with my sister."],
    ["My cat wants some milk.","My dog wants some fish."],
    ["I like this coat. I want to try it.","I like that coat. I want to buy it."],
  ],
  151: [
    [
      "I have a brother but no sister.",
      "I have a brother and two sisters."
    ],
    [
      "The box is small, but it is heavy.",
      "The bag is big, but it is heavy."
    ],
    [
      "Is your cat black and white?",
      "Is your cap black or white?"
    ]
  ],
  152: [
    [
      "Today is her ninth birthday.",
      "Today is my fifth birthday."
    ],
    [
      "The third question is easy.",
      "The first question is not easy."
    ],
    [
      "This is our fifth lesson today.",
      "This is their sixth lesson today."
    ]
  ],
  153: [
    ["I know a boy whose cat can dance.","I know a girl whose dog can dance."],
    ["The girl whose bag was lost is my cousin.","The girl whose bike was lost is my classmate."],
    ["The woman whose car was stolen called her son.","The woman whose cat was stolen called the police."],
  ],
  154: [
    ["What he wants is a kitten.","What she wants is a kitchen."],
    ["What she said made everyone happy.","What he did made everyone happy."],
    ["What we need is more tea.","What they need is more time."],
  ],
  155: [
    ["This is where the rabbit leaves.","This is when the rabbit lives."],
    ["The trouble is that I lost my notebook.","The trouble is that I left my notes."],
    ["The question is whether we can play for it.","The question is whether he can pay for it."],
  ],
  156: [
    ["I like the idea that everyone can choose a boat.","I like the idea that anyone can choose a book."],
    ["The news that school will start late is new.","The news that school will stop late is true."],
    ["There is a chance that the flight will be late tonight.","There is a chance that the fight will be late."],
  ],
  157: [
    ["My turtle is small. It walks slowly.","My turtle was slow. It walked slowly."],
    ["The question was easy. I answered it easily.","The question is easy. He answered it easily."],
    ["The answer was clear. She explained it clearly.","The answer is clear. She explains it clearly."],
  ],
  158: [
    ["Can I have the other apple?","Can I have another apple pie?"],
    ["One of my two brothers is here. The other is at the school.","One of my two brothers is here. The other is too cool."],
    ["We have two offices. One is in Nanjing. The other is in Shanghai.","We have two offices. One is in Beijing. The other is in Hangzhou."],
  ],
  159: [
    ["Look at the bird singing on the tree.","Look at the birds singing in the tree."],
    ["The boy sitting next to me is my cousins’.","The boy standing next to me is my cousin."],
    ["We buy cards made in Germany.","We buy cars made in Japan."],
  ],
}

// 各岛追加拼句，每岛依次为儿童 2 句、青少年 2 句、成人 2 句：中文|英文|提示
// 句首大写和句末标点固定首尾，避免可前后移动的副词和可互换的并列成分。
const islandSentences = [
  [
    '我的狗每天喝水。|My dog drinks water every day.|一般现在时，单数主语的动词加 s。',
    '看！那只猫正在睡觉。|Look! The cat is sleeping.|正在发生用 is 加 ing。',
    '我姐姐放学后弹钢琴。|My sister plays the piano after school.|习惯动作，单数主语用 plays。',
    '他们现在正在教室里唱歌。|They are singing in the classroom now.|are 加 ing 放在主语后，now 放句末。',
    '我们的经理每周一查看报告。|Our manager checks the report every Monday.|固定安排用一般现在时。',
    '她昨天发送了那份合同。|She sent the contract yesterday.|过去的事用 sent。',
  ],
  [
    '我明天会帮妈妈。|I will help my mum tomorrow.|will 后接动词原形。',
    '我有三个红气球。|I have three red balloons.|three 后用复数。',
    '我们已经完成了作业。|We have finished our homework.|have 后接过去分词。',
    '下周我们班将参观那个博物馆。|Our class will visit the museum next week.|will visit 放在主语后。',
    '我已经订好了两张机票。|I have booked two plane tickets.|have booked 表示已经订好。',
    '供应商明天会寄出样品。|The supplier will send the samples tomorrow.|will send 后接要寄的东西。',
  ],
  [
    '她有一个橙子。|She has an orange.|元音音素开头用 an。',
    '大象比马大。|An elephant is bigger than a horse.|bigger than 表示比……大。',
    '铃响时我正在读书。|I was reading when the bell rang.|正在进行的动作用 was 加 ing。',
    '这道题比上一道更难。|This question is harder than the last one.|harder than 表示比……难。',
    '电话响起时我正在开会。|I was having a meeting when the phone rang.|先说正在进行的事，再接 when。',
    '新办公室比旧的安静得多。|The new office is much quieter than the old one.|much 放在比较级前。',
  ],
  [
    '如果下雨，我们就待在家里。|If it rains, we will stay at home.|逗号前是 if 从句，逗号后用 will。',
    '我有一个会游泳的朋友。|I have a friend who can swim.|who 从句跟在 a friend 后。',
    '这扇窗户昨天被打破了。|The window was broken yesterday.|被动语态用 was broken。',
    '住在隔壁的那个女孩是我的同学。|The girl who lives next door is my classmate.|who lives next door 修饰 The girl。',
    '这份报告是由我们的团队写的。|The report was written by our team.|was written by 引出执行者。',
    '如果价格合适，我们就签合同。|If the price is right, we will sign the contract.|先排条件，再排结果。',
  ],
]

if (typeof module !== 'undefined') module.exports = { questionBank, listenTraps, islandSentences }
