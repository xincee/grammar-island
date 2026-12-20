const choiceGuide = {
  'She ___ to school every day.': {
    answer: 'goes',
    reasons: {
      go: '换成 I 或 they，可以说 go。这里是她每天去，go 要变成 goes。',
      going: 'going 前面加 is 才能说她正在去。这里要讲每天的习惯。',
    },
  },
  'Every Sunday, Leo ___ his bike.': {
    answer: 'rides',
    reasons: {
      ride: '说 They ride 时用原形。Leo 是一个人，习惯动作要用 rides。',
      riding: 'riding 表示正在骑时还需要 is。每周日的习惯用 rides。',
    },
  },
  'Look! Tom ___ now.': {
    answer: 'is swimming',
    reasons: {
      swims: 'swims 可以讲平时的习惯。Look 和 now 让你看此刻正在发生的事。',
      swim: 'Tom 一个人平时游泳要说 swims，此刻正在游则用 is swimming。',
    },
  },
  'Listen! The birds ___.': {
    answer: 'are singing',
    reasons: {
      'is singing': 'is 配一只鸟。birds 指不止一只，正在唱要用 are singing。',
      sings: 'sings 可以跟一只鸟说习惯。这里要听多只鸟此刻正在唱。',
    },
  },
  'We ___ a movie last night.': {
    answer: 'saw',
    reasons: {
      see: 'see 可以说现在看见。昨晚已经过去，see 要换成 saw。',
      seen: 'seen 通常跟在 have、has 或 had 后，不能单独表示昨晚看了。',
    },
  },
  'Mia ___ a letter yesterday.': {
    answer: 'wrote',
    reasons: {
      writes: 'writes 说的是平常写。yesterday 把时间放到了昨天。',
      written: 'written 要和 has、had 等搭配，单独讲昨天写了要用 wrote。',
    },
  },
  'I think she will ___ tomorrow.': {
    answer: 'come',
    reasons: {
      comes: 'she 直接接一般现在时动词才用 comes。已有 will，后面保留原形。',
      came: 'came 讲过去来了。明天要来，用 will 加原形。',
    },
  },
  'We will ___ at six tomorrow.': {
    answer: 'meet',
    reasons: {
      meeting: '想说到时正在见面要用 will be meeting。这里只有 will。',
      met: 'met 是过去的写法，不能直接放在 will 后面。',
    },
  },
  'He has already ___ lunch.': {
    answer: 'eaten',
    reasons: {
      ate: 'ate 可以单独说吃过了。前面有 has，eat 要换成 eaten。',
      eat: 'eat 是原形。has already 后要用 eat 的过去分词。',
    },
  },
  'We have just ___ the game.': {
    answer: 'won',
    reasons: {
      win: 'win 是原形，have just 后用过去分词 won。',
      winning: 'winning 表示正在赢时还需 be 的形式，have just 后这里要表达已经赢了。',
    },
  },
  'I have three ___.': {
    answer: 'books',
    reasons: {
      book: 'book 只表示一本，three 告诉我们有三本。',
      'a book': 'a book 已经表示一本，不能再在前面放 three。',
    },
  },
  'There are two ___ on the desk.': {
    answer: 'boxes',
    reasons: {
      box: 'box 表示一个盒子。两个盒子要在 x 后加 es。',
      'a box': 'a box 是一个盒子，和前面的 two 数量冲突。',
    },
  },
  'He waited for ___ hour.': {
    answer: 'an',
    reasons: {
      a: '看发音。hour 的 h 不发音，第一个音是元音。',
      two: 'two 表示两小时，后面就得写 hours。',
    },
  },
  'She bought ___ umbrella.': {
    answer: 'an',
    reasons: {
      a: 'umbrella 开头读元音，读起来要用 an 衔接。',
      some: 'some 有时能表示某个不确定的对象。这里是普通地介绍一把伞，用 an 更自然。',
    },
  },
  'My bag is ___ than yours.': {
    answer: 'smaller',
    reasons: {
      small: 'small 只说小。后面有 than，要表示更小。',
      smallest: 'smallest 表示一组里最小。这里在比较两个包。',
    },
  },
  'A plane is ___ than a bike.': {
    answer: 'faster',
    reasons: {
      fast: 'fast 只说快，than 前要表示更快。',
      fastest: 'fastest 表示最快。这里只有飞机和自行车作比较。',
    },
  },
  'They ___ when I arrived.': {
    answer: 'were sleeping',
    reasons: {
      'is sleeping': 'is 和过去的 arrived 时间不合，也不能搭配 they。',
      sleep: 'sleep 可以说他们平时睡觉。这里问我到达那一刻他们正在做什么。',
    },
  },
  'I ___ dinner when the phone rang.': {
    answer: 'was cooking',
    reasons: {
      'am cooking': 'am cooking 表示现在做饭。电话响了是过去的事。',
      'were cooking': 'were cooking 可以配 they。这里是过去当时的 I，用 was。',
    },
  },
  'The bridge ___ in 1990.': {
    answer: 'was built',
    reasons: {
      builds: 'builds 表示主动建造，桥是被人建造的。',
      'is building': 'is building 表示现在正在建造，既不符合 1990 年，也没表达被建造。',
    },
  },
  'These letters ___ yesterday.': {
    answer: 'were sent',
    reasons: {
      'was sent': 'was sent 用于一封信。letters 有多封。',
      'are sent': 'are sent 可以表示经常被寄出，yesterday 要求过去的写法。',
    },
  },
  'If he ___ early, we will leave together.': {
    answer: 'arrives',
    reasons: {
      'will arrive': '这里是普通的未来条件，will 放在结果部分，if 后用现在时。',
      arrived: 'arrived 常用来谈过去或假想条件。这里说早到就会一起走。',
    },
  },
  'If she ___ tonight, I will tell her.': {
    answer: 'calls',
    reasons: {
      'will call': 'will tell 已说明将来的结果，表示条件的 if 后用 calls。',
      called: 'called 常配 would 说假设。这里有 will tell，表达现实可能。',
    },
  },
  'The man ___ lives here is a doctor.': {
    answer: 'who',
    reasons: {
      which: 'which 通常指物。这里要接着说那个人住在哪里。',
      where: 'where 表示地点。lives 前需要补出住在这里的人。',
    },
  },
  'We need a teacher ___ speaks French.': {
    answer: 'who',
    reasons: {
      which: 'teacher 指人，which 通常用来指物。',
      where: 'where 表示在哪里。这里缺的是会说法语的人。',
    },
  },
  'Mia and I are friends. ___ study together.': {
    answer: 'We',
    reasons: {
      Us: 'Us 可以放在 They help us 里，表示别人帮助我们。这里是我们一起学习，做这件事用 We。',
      Our: 'Our 表示我们的，后面通常跟东西的名字，如 our books。这里要说谁学习。',
    },
  },
  'Leo and Dan are here. ___ brought lunch.': {
    answer: 'They',
    reasons: {
      Them: 'Them 用在 I see them 里。这里是他们带来了午饭，做这件事用 They。',
      Their: 'Their 表示他们的，如 their lunch。这里要填带来午饭的人。',
    },
  },
  'Tom has a sister. ___ sister is ten.': {
    answer: 'His',
    reasons: {
      He: 'He 表示他，如 He runs。sister 前需要表示他的。',
      Him: 'Him 可以说 I see him。这里要说明是谁的妹妹。',
    },
  },
  'We packed ___ bags at dawn.': {
    answer: 'our',
    reasons: {
      us: 'us 表示我们是动作的对象。bags 前要说明这些包是谁的。',
      ours: 'ours 可以单独说 The bags are ours。后面已经写出 bags，就用 our。',
    },
  },
  'There ___ two cups on the desk.': {
    answer: 'are',
    reasons: {
      is: 'is 能配 one cup。two cups 表示两个，要换成 are。',
      am: 'am 和 I 搭配。这里是在介绍桌上有两个杯子。',
    },
  },
  'There ___ a red boat near the pier.': {
    answer: 'is',
    reasons: {
      are: 'are 用于多条船。a red boat 只是一条。',
      be: 'be 还没表示时间和数量。说现在有一条船要用 is。',
    },
  },
  'My class starts ___ 8:30.': {
    answer: 'at',
    reasons: {
      in: 'in 常接一段时间，如 in June。8:30 是具体时刻。',
      on: 'on 可以放在 Monday 前。这里给的是几点几分。',
    },
  },
  'The show starts ___ six o’clock.': {
    answer: 'at',
    reasons: {
      on: 'on 后常接星期或日期，六点是具体时刻。',
      in: 'in the morning 表示在早上，具体到六点用 at。',
    },
  },
  'She can ___ English.': {
    answer: 'speak',
    reasons: {
      speaks: '没有 can 时可以说 She speaks。加上 can 后不用再加 s。',
      speaking: 'can 后直接说会做什么，用原形。speaking 不能紧跟 can。',
    },
  },
  'My sister can ___ very well.': {
    answer: 'skate',
    reasons: {
      skates: 'My sister skates 可以单独成句，放在 can 后要去掉 s。',
      skating: 'skating 可用在 is skating 里。说会滑冰用 can skate。',
    },
  },
  'Leo enjoys ___ stories.': {
    answer: 'writing',
    reasons: {
      write: 'enjoy 后说喜欢做什么时，要把动作变成 ing 形式。',
      'to write': 'want 后可接 to write，enjoy 后的写作要用 writing。',
    },
  },
  'They enjoy ___ by the lake.': {
    answer: 'walking',
    reasons: {
      walk: 'walk 是原形，enjoy 后把散步当作一件事来讲。',
      'to walk': '可以说 want to walk，换成 enjoy 就接 walking。',
    },
  },
  'I want ___ a ticket.': {
    answer: 'to buy',
    reasons: {
      buying: '表示我想买票时，want 后接 to 加动作。',
      bought: 'bought 表示买了。这里说想做的事，还没有说已经买了。',
    },
  },
  'He decided ___ the island.': {
    answer: 'to explore',
    reasons: {
      exploring: 'decide 表示决定做某事时，动作前要有 to。',
      explore: 'explore 本身表示探索，decided 和它之间还缺 to。',
    },
  },
  'Of the three boxes, this is the ___.': {
    answer: 'largest',
    reasons: {
      larger: 'larger 表示两者中更大的。这里要找三个中最大的。',
      large: 'large 只说明大，没指出三个中哪一个最大。',
    },
  },
  'Of all the towers, this one is the ___.': {
    answer: 'tallest',
    reasons: {
      taller: 'taller 用来比谁更高。of all 要挑出全部中最高的。',
      tall: 'tall 是高。这里要选所有塔中最高的那一座。',
    },
  },
  'Could you tell me where ___?': {
    answer: 'he lives',
    reasons: {
      'does he live': 'Where does he live 可以独立提问。放进 tell me 后，改回 he lives。',
      'lives he': '平时说他住在某处，顺序是 he lives。嵌进去仍按这个顺序。',
    },
  },
  'Do you know where ___?': {
    answer: 'the library is',
    reasons: {
      'is the library': 'Where is the library 可以直接问。接在 Do you know 后把 is 放到 library 后。',
      'does the library': 'does 要配具体动作。问图书馆在哪里，要用 is 表示位置。',
    },
  },
  'By the time I arrived yesterday, the show ___.': {
    answer: 'had ended',
    reasons: {
      'has ended': 'has ended 是从现在回看。这里从昨天我到达的时刻往前看。',
      'will end': 'will end 指将来结束，这里演出在我到达前就结束了。',
    },
  },
  'By the time I arrived, the ship had already ___.': {
    answer: 'sailed',
    reasons: {
      sail: 'had already 后要写过去分词，规则动词 sail 加 ed。',
      sailing: '想强调一直在航行可以说 had been sailing。这里只有 had already。',
    },
  },
  'If I ___ more time now, I would join you.': {
    answer: 'had',
    reasons: {
      have: 'have 可以说现实情况。would join 提示这是在想象现在有更多时间。',
      'will have': 'will have 表示将来会有。这里有 now，说的是与现在不同的愿望。',
    },
  },
  'If I were a bird, I ___ across the bay.': {
    answer: 'would fly',
    reasons: {
      'will fly': 'will fly 像是在计划真实行程。变成鸟是假想，用 would。',
      flew: 'flew 可以叙述过去飞过。这里要说假如是鸟会怎样。',
    },
  },
  '___ she was tired, she kept running.': {
    answer: 'Although',
    reasons: {
      Despite: 'Despite 后可以说 being tired。这里后面已有 she was tired 整句话。',
      'Because of': 'Because of 后接原因，如 fatigue。这里要表达虽然累却还在跑。',
    },
  },
  '___ it was raining, we went out.': {
    answer: 'Although',
    reasons: {
      Despite: 'Despite 后可接 the rain，不能直接接 it was raining。',
      'In spite of': 'In spite of 后可接 the rain。保留完整的 it was raining 时用 Although。',
    },
  },
  'Rarely ___ such kindness.': {
    answer: 'have I seen',
    reasons: {
      'I have seen': 'I have seen 是平时的语序。Rarely 提到最前面，要把 have 移到 I 前面。',
      'I saw': 'I saw 单独可以说我见过。Rarely 在句首时，过去时也需要 did I see。',
    },
  },
  'Rarely ___ such a calm sea.': {
    answer: 'have I seen',
    reasons: {
      'I have seen': '把 Rarely 放在句首时，have 要从 I 后移到 I 前。',
      'I seen': 'seen 前缺 have，Rarely 放在句首时还要把 have 放在 I 前。',
    },
  },
  'If we had left earlier, we ___ the train.': {
    answer: 'would have caught',
    reasons: {
      'will catch': 'will catch 说将来赶得上。had left 表明在反想已经错过的事。',
      catch: 'catch 是原形，没表达当时本来可以赶上。',
    },
  },
  'If he had called, I would have ___ him.': {
    answer: 'helped',
    reasons: {
      help: 'would have 后需要过去分词。help 是规则动词，加 ed。',
      helping: 'helping 前若要表达当时一直在帮，还需要 been。这里说本来会帮。',
    },
  },
  'He walked home, ___ a tune.': {
    answer: 'singing',
    reasons: {
      sang: 'sang 是另一个完整动作，要加 and 才能和 walked 并列。',
      'to sang': '即使表达目的，to 后也应写 sing。这里表示边走边哼。',
    },
  },
  '___ the map, she found a shortcut.': {
    answer: 'Studying',
    reasons: {
      Studied: '是她主动研究地图。Studied 放句首容易表示主语被研究。',
      Studies: 'Studies 可以跟在 she 后单独说她研究。这里要先补充发现捷径的背景。',
    },
  },
  'It was last night ___ the lights went out.': {
    answer: 'that',
    reasons: {
      which: 'which 可指代某个东西，但这里突出的是昨晚这个时间。',
      what: 'what 常表示所做的事。这里后面的灯灭了本身已完整。',
    },
  },
  'It was the old key ___ unlocked the box.': {
    answer: 'that',
    reasons: {
      what: 'what 自带什么东西的意思。这里已说出那把旧钥匙。',
      where: 'where 说明地点。这里要突出打开盒子的是钥匙。',
    },
  },
  'Look at ___ shells here in my hand.': {
    answer: 'these',
    reasons: {
      this: 'this 指近处一个，shells 指多个。',
      that: 'that 指远处一个。手里有好几个贝壳，既近又多。',
    },
  },
  '___ islands in the distance are tiny.': {
    answer: 'Those',
    reasons: {
      That: 'That 指远处一个。islands 和 are 都表明不止一个。',
      This: 'This 表示近处一个，与远处的多个岛都不符。',
    },
  },
  'Please ___ the map to me.': {
    answer: 'pass',
    reasons: {
      passes: 'passes 用来描述某个人的动作。这里是在请对方做事。',
      passing: 'passing 常表示正在传。发出请求时直接说 pass。',
    },
  },
  'Do not ___ on the wet floor.': {
    answer: 'run',
    reasons: {
      runs: 'Do not 已经表示禁止，后面的动作不再加 s。',
      running: '可以在 No running 的告示里见到 running。Do not 后用原形。',
    },
  },
  '___ Mia like apples?': {
    answer: 'Does',
    reasons: {
      Do: 'Do 可配 you 或 they。Mia 是一个人，一般现在时提问用 Does。',
      Is: 'like 在这里表示喜欢，不能在它前面直接加 Is 来提问。',
    },
  },
  '___ your friends play tennis?': {
    answer: 'Do',
    reasons: {
      Does: 'Does 配一个朋友。friends 表示不止一个。',
      Are: 'Are 前置常见于 Are they playing。这里用的是 play 原形。',
    },
  },
  'Lily owns a kite. It is ___ kite.': {
    answer: 'Lily’s',
    reasons: {
      Lily: 'Lily 是名字。说明风筝属于她，要给名字加上所有格标记。',
      Lilys: '只加 s 漏了撇号。一个人的名字后用 ’s。',
    },
  },
  'The two girls share a room. It is the ___ room.': {
    answer: 'girls’',
    reasons: {
      'girl’s': 'girl’s 指一个女孩的。这里是两个女孩共用房间。',
      'girls’s': 'girls 已经以复数 s 结尾，后面只添撇号。',
    },
  },
  'How ___ water do we need?': {
    answer: 'much',
    reasons: {
      many: 'many 问能逐个数的数量。要用它可以说 how many cups of water。',
      few: 'few 表示很少几个，用于能逐个数的东西。水通常按量来问。',
    },
  },
  'How ___ rice is in the bowl?': {
    answer: 'much',
    reasons: {
      many: 'many 需要能数的单位，如 bowls。这里直接问米饭的量。',
      'a few': 'a few 是几个，不能直接接 rice 问多少。',
    },
  },
  'She ___ walks to school.': {
    answer: 'usually',
    reasons: {
      usual: 'usual 描述人或事物，如 the usual route。这里要说明多常走路。',
      'more usual': 'more usual 是更常见的，不能直接放在 walks 前表示频率。',
    },
  },
  'Our guide is ___ on time.': {
    answer: 'always',
    reasons: {
      every: 'every 后面通常要接时间单位，如 every day。',
      each: 'each 表示每一个，如 each week。这里需要说明多常准时。',
    },
  },
  'This bag is as ___ as that one.': {
    answer: 'heavy',
    reasons: {
      heavier: 'heavier 表示更重，通常配 than。两个 as 中间放原形。',
      heaviest: 'heaviest 表示最重。这里问的是两个包是否一样重。',
    },
  },
  'The path is not as ___ as it looks.': {
    answer: 'long',
    reasons: {
      longer: 'longer 表示更长。即使前面有 not，两个 as 之间仍用原形。',
      longest: 'longest 表示最长。这里说小路没有看起来那么长。',
    },
  },
  'We made the raft by ___.': {
    answer: 'ourselves',
    reasons: {
      themselves: 'themselves 是他们自己。造木筏的是我们。',
      myself: 'myself 是我自己。We 表示不止我一个人。',
    },
  },
  'Ben taught ___ to play chess.': {
    answer: 'himself',
    reasons: {
      myself: 'myself 指说话的我。这里是 Ben 自己教自己。',
      themselves: 'themselves 通常对应 they。这里用 he 指代 Ben。',
    },
  },
  'We used to ___ here every summer.': {
    answer: 'camp',
    reasons: {
      camped: 'used to 已表明过去的习惯，camp 不再用过去式。',
      camping: 'be used to camping 表示习惯露营。这里没有 be，说的是以前常做。',
    },
  },
  'She used to ___ in a small town.': {
    answer: 'live',
    reasons: {
      living: 'be used to living 表示习惯居住。这里说以前住过。',
      lived: 'used 已经说明过去，to 后不再写 lived。',
    },
  },
  'She has been ___ since sunrise.': {
    answer: 'rowing',
    reasons: {
      row: 'has been 后要用 ing 形式表达一直在划船。',
      'to row': 'to row 可以表示为了划船。这里要说明从日出持续到现在的动作。',
    },
  },
  'They have been ___ for the ferry for an hour.': {
    answer: 'waiting',
    reasons: {
      wait: 'have been 后要写一直在等，wait 加 ing。',
      waits: 'waits 可配 he 或 she。这里是 they 一直在等。',
    },
  },
  'The wind was ___ strong that we stayed inside.': {
    answer: 'so',
    reasons: {
      such: 'such 常带名词，如 such a strong wind。空后直接是 strong。',
      too: 'too strong 常配 to 加动作。这里用 that 引出结果。',
    },
  },
  'It was ___ a quiet night that we could hear the waves.': {
    answer: 'such',
    reasons: {
      so: 'so 可以说 so quiet。后面有 a quiet night 整组词时，通常用 such。',
      too: 'too 不能这样直接接 a quiet night 来引出结果。',
    },
  },
  'He arrived early, ___ he?': {
    answer: 'didn’t',
    reasons: {
      'doesn’t': 'doesn’t 用于现在。arrived 的 ed 告诉你这件事在过去。',
      'wasn’t': 'wasn’t 可接在 He was early 后。这里的动词是 arrived。',
    },
  },
  'You can swim, ___ you?': {
    answer: 'can’t',
    reasons: {
      'don’t': '前面已经用了 can，末尾仍要用 can 的否定形式来确认。',
      'aren’t': 'aren’t 对应前面的 are。这里说的是会不会游泳。',
    },
  },
  'If we had taken the earlier ferry, we ___ there now.': {
    answer: 'would be',
    reasons: {
      'would being': 'would 后需要原形 be，不能直接接 being。',
      'will have been': 'will have been 站在未来回看。这里在假设现在可能在哪里。',
    },
  },
  'If I had saved the map, I ___ lost now.': {
    answer: 'would not be',
    reasons: {
      'will not be': 'will not be 是对未来的判断。这里假设过去不同，想象此刻的结果。',
      'had not been': 'had not been 指更早的过去，和 now 指出的现在不符。',
    },
  },
  'The sand is wet. It must ___ last night.': {
    answer: 'have rained',
    reasons: {
      'has rained': 'must 后的第一个动词用原形，所以写 have 而不是 has。',
      rains: 'rains 可说平时下雨。这里根据湿沙推测昨晚下过雨。',
    },
  },
  'The lights are off. They must have ___ home.': {
    answer: 'gone',
    reasons: {
      went: 'went 可以单独表示过去走了。have 后要用 gone。',
      go: 'go 是原形。前面已经有 have，要换成过去分词。',
    },
  },
  'I missed the boat. I wish I ___ earlier yesterday.': {
    answer: 'had left',
    reasons: {
      leave: 'leave 是原形。这里后悔的是昨天没有早点走。',
      'will leave': 'will leave 说未来，不能表示对昨天的遗憾。',
    },
  },
  'I wish I ___ that photo before I deleted it.': {
    answer: 'had saved',
    reasons: {
      save: 'save 是原形。删除照片已发生，愿望是此前就保存好。',
      'will save': 'will save 是将来会保存，照片已经删掉了。',
    },
  },
  'I had my camera ___ by a technician.': {
    answer: 'repaired',
    reasons: {
      repair: 'repair 可放在修理者后，如 had him repair it。相机是被修的。',
      repairing: 'repairing 容易表示相机在修东西。实际是技术人员修相机。',
    },
  },
  'She had her portrait ___ by an artist.': {
    answer: 'painted',
    reasons: {
      paint: 'paint 可接在画画的人后。portrait 是被画的对象。',
      painting: 'painting 表示正在画。画像本身不会作画。',
    },
  },
  'The bridge, ___ opened in May, is popular.': {
    answer: 'which',
    reasons: {
      that: 'that 可用于限定是哪座桥。逗号隔开的补充说明中不用 that。',
      what: 'what 自带所指的东西，前面已经有 the bridge。',
    },
  },
  'My phone, ___ I bought last week, is broken.': {
    answer: 'which',
    reasons: {
      that: '逗号中间是额外补充，指物用 which，不能用 that。',
      what: '前面已有 my phone，不需要再用 what 表示所买的东西。',
    },
  },
  'By Friday, we will have ___ the project.': {
    answer: 'completed',
    reasons: {
      complete: 'will 后的 have 已经是原形，紧跟 have 的动作需要过去分词。',
      completing: '若要表达一直在完成，需要 been。这里强调到周五已经做完。',
    },
  },
  'By next June, he will have ___ here for ten years.': {
    answer: 'worked',
    reasons: {
      work: 'will have 后要用过去分词。work 是规则动词，加 ed。',
      working: '强调持续可以说 will have been working。这里缺少 been。',
    },
  },
  'Tired ___ he was, he kept rowing.': {
    answer: 'as',
    reasons: {
      despite: 'despite 后可以接名词，不能在 Tired 和 he was 之间这样连接。',
      although: '用 although 要说 Although he was tired。现在 tired 已提前。',
    },
  },
  'Small ___ the boat was, it carried six people.': {
    answer: 'as',
    reasons: {
      although: '用 although 应说 Although the boat was small。此处 small 已提前。',
      despite: 'despite 可接 its small size，不能这样接 the boat was。',
    },
  },
  'The rules require that every guest ___ present.': {
    answer: 'be',
    reasons: {
      being: 'being 不能单独作这句话里的动词。require that 表示要求时可以用原形。',
      'to be': 'require every guest to be 可以成立。这里有 that，从句里直接用 be。',
    },
  },
  'The coach suggested that Leo ___ a break.': {
    answer: 'take',
    reasons: {
      taking: 'suggested taking 可以不说谁做。这里有 that Leo，后面用原形。',
      'to take': '在 that Leo 后表达建议，直接用 take，前面不加 to。',
    },
  },
}
function explainChoice(question, answer, choice) {
  const entry = choiceGuide[question]
  if (!entry || entry.answer !== answer || !Object.prototype.hasOwnProperty.call(entry.reasons, choice))
    return ''
  return (
    '<aside class="choice-feedback"><strong>为什么不选 ' +
    esc(choice) +
    '？</strong><p>' +
    esc(entry.reasons[choice]) +
    '</p></aside>'
  )
}
function choiceHelp(v, i) {
  return i === 6 || i === 7 ? explainChoice(v[4], v[5], v[i]) : ''
}
function fullReason(text,hasGuide){
  const body='<p>'+esc(text)+'</p>'
  return hasGuide?'<details class="term"><summary>查看完整解析</summary>'+body+'</details>':body
}
