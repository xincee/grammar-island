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
      seen: 'seen 不能直接跟在 We 后面。只说昨晚看了，用 saw。',
    },
  },
  'Mia ___ a letter yesterday.': {
    answer: 'wrote',
    reasons: {
      writes: 'writes 说的是平常写。yesterday 把时间放到了昨天。',
      written: 'written 不能直接跟在 Mia 后面。只说昨天写了，用 wrote。',
    },
  },
  'I think she will ___ tomorrow.': {
    answer: 'come',
    reasons: {
      comes: '前面没有 will，才说 She comes。这里有 will，用 come。',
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
      ate: '只说昨天吃了，用 ate。这里前面有 has，要用 eaten。',
      eat: 'eat 是原来的样子。前面有 has，要变成 eaten。',
    },
  },
  'We have just ___ the game.': {
    answer: 'won',
    reasons: {
      win: 'win 是原来的样子。前面有 have，要变成 won。',
      winning: 'winning 前面得有 been，那是说一直在赢。这里说刚刚赢了，用 won。',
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
      two: 'two 是两把，后面要写 umbrellas。',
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
      'is sleeping': 'arrived 是过去到的，前面也要用过去的写法。they 又不止一个人，所以用 were，不用 is。',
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
      builds: 'builds 说谁去造东西。这里桥是被人造的，时间也在过去。',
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
  'If he ___ early tomorrow, we will leave together.': {
    answer: 'arrives',
    reasons: {
      'will arrive': 'if 是“如果”，后面说明天的事也不用 will。will 放在说结果的那一半。',
      arrived: '有 tomorrow，说的是明天。arrived 说的是过去，这里用 arrives。',
    },
  },
  'If she ___ tonight, I will tell her.': {
    answer: 'calls',
    reasons: {
      'will call': 'will tell 已说明将来的结果，表示条件的 if 后用 calls。',
      called: 'called 说过去，或者想象不太可能的事。这里说今晚可能打来，if 后面用 calls。',
    },
  },
  'The man ___ lives here is a doctor.': {
    answer: 'who',
    reasons: {
      which: 'which 指东西，the man 是人。',
      where: 'where 说地点。lives 前面缺的是人，不是地点。',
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
      He: 'He 是“他”，如 He runs。后面有 sister，要说“他的”，用 His。',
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
      am: 'am 只和 I 一起用。这里说桌上有两个杯子，用 are。',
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
      on: 'on 后面跟某一天，如 on Monday。六点是几点，用 at。',
      in: 'in 后面跟月、季节、年。六点是几点，用 at。',
    },
  },
  'She can ___ English.': {
    answer: 'speak',
    reasons: {
      speaks: '没有 can 时可以说 She speaks。加上 can 后不用再加 s。',
      speaking: '前面有了 can，speak 就不变样，后面不加 ing。',
    },
  },
  'My sister can ___ very well.': {
    answer: 'skate',
    reasons: {
      skates: '平时说 My sister skates。前面有了 can，就去掉 s。',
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
      sailing: 'had 后面直接用 sailed。要用 sailing，中间得有 been，那是说一直在开。',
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
      'Because of': 'Because of 说原因，后面跟 the rain 这样的名词。这里是一句完整的话，意思是“虽然累”，用 Although。',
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
      'I have seen': '平时说 I have seen。Rarely 放到最前面以后，have 要移到 I 前面。',
      'I saw': '平时说 I saw。Rarely 放到最前面以后，不能还是这个顺序，要说 did I see 或 have I seen。',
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
      catch: 'catch 说平时赶上。这里是当时本来能赶上，其实没赶上，用 would have caught。',
    },
  },
  'If he had called, I would have ___ him.': {
    answer: 'helped',
    reasons: {
      help: '前面已经有 have，help 要加 ed，写成 helped。',
      helping: 'would have 后面不直接跟 helping。这里说本来会帮，用 helped。',
    },
  },
  'He walked home, ___ a tune.': {
    answer: 'singing',
    reasons: {
      sang: 'sang 前面要加 and，说 and sang a tune。这里没有 and，用 singing。',
      'to sang': '即使表达目的，to 后也应写 sing。这里表示边走边哼。',
    },
  },
  '___ the map, she found a shortcut.': {
    answer: 'Studying',
    reasons: {
      Studied: 'Studied 放在最前面，意思成了她被人研究。看地图的是她自己，要加 ing。',
      Studies: 'Studies 前面得有 she。没有 she，放在最前面要用 Studying。',
    },
  },
  'It was last night ___ the lights went out.': {
    answer: 'that',
    reasons: {
      which: 'which 可指代某个东西，但这里突出的是昨晚这个时间。',
      what: 'what 后面的话要缺“什么”。the lights went out 什么都不缺，用 that。',
    },
  },
  'It was the old key ___ unlocked the box.': {
    answer: 'that',
    reasons: {
      what: 'what 的意思是“……的东西”。前面已经说出那把旧钥匙，不用 what。',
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
      This: 'This 说近处的一个。岛在远处，又不止一个，用 Those。',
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
      Are: '用 Are 提问，后面要说 playing，如 Are they playing。这里是 play，用 Do。',
    },
  },
  'Lily owns a kite. It is ___ kite.': {
    answer: 'Lily’s',
    reasons: {
      Lily: 'Lily 只是名字。说“莉莉的风筝”，名字后面要加 ’s。',
      Lilys: '只加 s 漏了撇号。一个人的名字后用 ’s。',
    },
  },
  'The two girls share a room. It is the ___ room.': {
    answer: 'girls’',
    reasons: {
      'girl’s': 'girl’s 指一个女孩的。这里是两个女孩共用房间。',
      'girls’s': 'girls 后面已经有 s，不再加一个 s，只加一撇。',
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
      heavier: 'heavier 是“更重”，常和 than 一起用。两个 as 中间用原来的写法 heavy。',
      heaviest: 'heaviest 表示最重。这里问的是两个包是否一样重。',
    },
  },
  'The path is not as ___ as it looks.': {
    answer: 'long',
    reasons: {
      longer: 'longer 是“更长”，常和 than 一起用。前面有 not，两个 as 中间也用 long。',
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
      'don’t': '前半句有 can，后面照着 can 来，用 can’t，不用 don’t。',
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
      went: '只说他们走了，用 went。这里前面有 have，要用 gone。',
      go: 'go 是原来的样子。前面有 have，要变成 gone。',
    },
  },
  'I missed the boat. I wish I ___ earlier yesterday.': {
    answer: 'had left',
    reasons: {
      leave: 'leave 是原形。这里后悔的是昨天没有早点走。',
      'will leave': 'will leave 说以后的事。后悔昨天没早点走，用 had left。',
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
      that: '有逗号时不用 that。',
      what: '前面已经说了 the bridge，不用 what。',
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
      complete: '前面已经有 have，complete 要加 d，写成 completed。',
      completing: 'will have 后面直接用 completed。要用 completing，中间得有 been。',
    },
  },
  'By next June, he will have ___ here for ten years.': {
    answer: 'worked',
    reasons: {
      work: '前面已经有 have，work 要加 ed，写成 worked。',
      working: 'will have 后面直接用 worked。要用 working，中间得有 been。',
    },
  },
  'Tired ___ he was, he kept rowing.': {
    answer: 'as',
    reasons: {
      despite: 'despite 后可以接名词，不能在 Tired 和 he was 之间这样连接。',
      but: 'but 要放在两句完整的话中间，不能放在 Tired 和 he was 中间。',
    },
  },
  'Small ___ the boat was, it carried six people.': {
    answer: 'as',
    reasons: {
      but: 'but 要放在两句完整的话中间，不能放在 Small 和 the boat was 中间。',
      despite: 'despite 可接 its small size，不能这样接 the boat was。',
    },
  },
  'The rules require that every guest ___ present.': {
    answer: 'be',
    reasons: {
      being: 'being 不能直接跟在 every guest 后面。说要求别人做到，用 be。',
      'to be': '前面没有 that，才说 require every guest to be。这里有 that，直接用 be。',
    },
  },
  'The coach suggested that Leo ___ a break.': {
    answer: 'take',
    reasons: {
      taking: 'suggested taking 可以不说谁做。这里有 that Leo，后面用原形。',
      'to take': '在 that Leo 后表达建议，直接用 take，前面不加 to。',
    },
  },
  "A: ___ do you usually go to school? B: By bike.": {
    "answer": "How",
    "reasons": {
      "What": "What 问的是什么东西或事情，不能问方式。",
      "Where": "Where 问地点，回答应该是一个地方。"
    }
  },
  "A: ___ is your birthday? B: It’s on 5 May.": {
    "answer": "When",
    "reasons": {
      "Where": "Where 问地点，这里回答的是日期。",
      "Who": "Who 问人，生日不是人。"
    }
  },
  "Look at the sky. ___ blue it is!": {
    "answer": "How",
    "reasons": {
      "What": "What 后面要有名词，这里只有 blue。",
      "What a": "What a 后面要有一个能数的东西，这里只有 blue。"
    }
  },
  "I like your new room. ___ nice room it is!": {
    "answer": "What a",
    "reasons": {
      "What": "room 能数，又只有一个，前面不能少 a。",
      "How": "盖住 it is，剩下的还有名词 room，不能用 How。"
    }
  },
  "We ___ going to visit the museum tomorrow.": {
    "answer": "are",
    "reasons": {
      "is": "is 配一个人，we 要用 are。",
      "will": "will 后面直接跟动词原形，不能跟 going to。"
    }
  },
  "My sister is going to ___ a cake this evening.": {
    "answer": "make",
    "reasons": {
      "makes": "is 已经跟着 My sister 变过了，to 后面的 make 不再加 s。",
      "making": "going 已经带了 ing，to 后面的 make 不变样，不再加 ing。"
    }
  },
  "We ___ to the new cinema last Saturday.": {
    "answer": "went",
    "reasons": {
      "have gone": "have gone 不能和 last Saturday 这样的过去时间一起用。",
      "have been": "have been 说去过，不能和 last Saturday 一起用。"
    }
  },
  "I ___ Lily since we were six.": {
    "answer": "have known",
    "reasons": {
      "knew": "knew 只说过去认识，不能表示一直到现在。",
      "know": "know 只说现在认识。有 since，说的是从六岁到现在，用 have known。"
    }
  },
  "I was late for school ___ the bus broke down.": {
    "answer": "because",
    "reasons": {
      "so": "so 后面说结果，公交车坏了是原因。",
      "although": "although 是“虽然”，这里说的是原因。"
    }
  },
  "It was raining hard, ___ we stayed at home.": {
    "answer": "so",
    "reasons": {
      "because": "because 后面说原因，待在家里是结果。",
      "until": "until 是“直到”，这里没有说到什么时候为止。"
    }
  },
  "Your glass of milk is ___ the table.": {
    "answer": "on",
    "reasons": {
      "in": "in 是在里面，杯子不在桌子里面。",
      "at": "at 把地方看成一个点，这里说的是放在桌面上。"
    }
  },
  "How many students are there ___ your classroom?": {
    "answer": "in",
    "reasons": {
      "on": "on 是在表面上，学生在教室里面。",
      "between": "between 要说两个东西的中间，这里只有一间教室。"
    }
  },
  "There is a book on my desk. ___ book is about animals.": {
    "answer": "The",
    "reasons": {
      "A": "A 用在第一次提到时。这里说的就是桌上那本。",
      "An": "An 也用在第一次提到时，而且 book 的读音不是以元音开头。"
    }
  },
  "My brother plays ___ with his friends every Sunday.": {
    "answer": "football",
    "reasons": {
      "the football": "弹琴说 play the piano，要加 the。踢球、打球不加 the。",
      "a football": "说踢足球这项运动，前面不加 a。"
    }
  },
  "Tom is only five, but he ___ swim very well.": {
    "answer": "can",
    "reasons": {
      "must": "must 是必须，这里说的是会不会。",
      "should": "should 是应该，这里说的是会不会。"
    }
  },
  "You look very tired. You ___ go to bed early tonight.": {
    "answer": "should",
    "reasons": {
      "shouldn’t": "shouldn’t 是不应该，累了就该早睡。",
      "can’t": "can’t 是不能，这里是在提建议。"
    }
  },
  "I think ___ English is very useful.": {
    "answer": "that",
    "reasons": {
      "if": "if 是“是否”。我已经觉得它有用，不是在问。",
      "what": "what 是“什么”，后面的句子不缺东西，不能用 what。"
    }
  },
  "Please ask Tom ___ he wants some tea.": {
    "answer": "if",
    "reasons": {
      "that": "that 后面跟一句普通的话。这里要去问，是“是否”。",
      "what": "what 是“什么”，后面已经说了 some tea，不缺东西。"
    }
  },
  "Hello! I ___ Amy.": {
    "answer": "am",
    "reasons": {
      "is": "is 说别的一个人或一样东西，不跟在 I 后面。",
      "are": "are 说“你”，也说两个或更多的人，不跟在 I 后面。"
    }
  },
  "My new schoolbag ___ red and blue.": {
    "answer": "is",
    "reasons": {
      "are": "are 说两个或更多，这里只有一个书包。",
      "am": "am 和 I 一起用。书包是一样东西，用 is。"
    }
  },
  "I ___ a new pencil box.": {
    "answer": "have",
    "reasons": {
      "has": "has 说他、她或别的一个人，不跟在 I 后面。",
      "am": "am 是“是”。这里说的是“有”。"
    }
  },
  "An elephant ___ a long nose.": {
    "answer": "has",
    "reasons": {
      "have": "have 跟在 I、you、we、they 后面。这里只有一头大象，用 has。",
      "is": "is 是“是”。这里说的是“有”。"
    }
  },
  "Fish ___ swim, but they can’t walk.": {
    "answer": "can",
    "reasons": {
      "can’t": "can’t 是“不会”，可是鱼会游泳。",
      "are": "are 是“是”。这里说“会”，用 can。"
    }
  },
  "A: Can you play the piano? B: No, I ___. I want to learn.": {
    "answer": "can’t",
    "reasons": {
      "can": "前面说了 No，后面不能再用 can。",
      "don’t": "用 Can 问，就用 can 或 can’t 答，不用 don’t。"
    }
  },
  "I’m hungry. I want ___ bread.": {
    "answer": "some",
    "reasons": {
      "any": "any 用在说“没有”和提问的句子里。这句是“我想要”。",
      "a": "bread 不能一个一个数，前面不用 a。"
    }
  },
  "It’s a nice robot, but I don’t have ___ money.": {
    "answer": "any",
    "reasons": {
      "some": "前面有 don’t，要把 some 换成 any。",
      "a": "money 不能一个一个数，前面不用 a。"
    }
  },
  "How ___ kites can you see in the sky?": {
    "answer": "many",
    "reasons": {
      "much": "much 用在不能一个一个数的东西前面。风筝能数。",
      "any": "问有几个，说 how many。How 后面不跟 any。"
    }
  },
  "A: How ___ is this pencil? B: It’s two yuan.": {
    "answer": "much",
    "reasons": {
      "many": "many 问有几个，这里只问一支铅笔多少钱。",
      "old": "How old 问几岁。回答说的是两元，是价钱。"
    }
  },
  "I like ___. They are so cute.": {
    "answer": "pandas",
    "reasons": {
      "panda": "panda 能一个一个数，要加 s。",
      "a panda": "后面用了 They，说的不止一只，不用 a。"
    }
  },
  "Tom ___ to go home now. He is tired.": {
    "answer": "wants",
    "reasons": {
      "want": "汤姆是一个人，want 少了 s。",
      "wanting": "wanting 不能这样单独用。想要，用 wants。"
    }
  },
  "I have two hands ___ two feet.": {
    "answer": "and",
    "reasons": {
      "but": "but 是“但是”，这里没有不一样的意思。",
      "or": "or 是“还是”，这里不用选。"
    }
  },
  "I want to buy this toy, ___ I don’t have any money.": {
    "answer": "but",
    "reasons": {
      "and": "and 是“还有”。想买和没有钱，意思是反着的，用 but。",
      "or": "or 让人选一个，这里不用选。"
    }
  },
  "A cat has ___ legs.": {
    "answer": "four",
    "reasons": {
      "fourth": "fourth 是“第四”，这里说有几条。",
      "the fourth": "the fourth 是“第四个”，这里说有几条。"
    }
  },
  "January is the ___ month of the year.": {
    "answer": "first",
    "reasons": {
      "one": "one 是“一个”。说第一个月，用 first。",
      "two": "two 是“两个”。一月是第一个月。"
    }
  },
  "I have a friend ___ mother is a doctor.": {"answer":"whose","reasons":{"who":"who 后面跟“做什么”。这里后面是 mother，说的是“他的妈妈”。","which":"which 指东西，也没有“他的”的意思。"}},
  "This is the house in ___ my grandparents lived.": {"answer":"which","reasons":{"where":"where 已经有“在那里”的意思，前面不能再有 in。","that":"in 放到最前面时，后面指东西用 which。这种句子里，in 后面不用 that。"}},
  "___ you said made me very happy.": {"answer":"What","reasons":{"That":"That 后面的小句子不能缺内容，这里 said 后面缺了。","Whether":"Whether 是“是否”，这里说的是“你说的话”。"}},
  "___ he won the race surprised everyone.": {"answer":"That","reasons":{"What":"What 后面的小句子要缺一块，这里不缺。","It":"用 It 开头，后面要说 It surprised everyone that he won。"}},
  "The problem is ___ we don’t have enough money.": {"answer":"that","reasons":{"what":"we don’t have enough money 不缺内容，不用 what。","which":"which 是“哪一个”，这里不用选。"}},
  "This is ___ I want for my birthday.": {"answer":"what","reasons":{"that":"that 后面的小句子不能缺内容，这里 want 后面缺了。","which":"which 前面没有给出几样东西让人选，这里用 what。"}},
  "The news ___ our team won made us happy.": {"answer":"that","reasons":{"which":"which 后面的小句子要缺一块，这里不缺。","what":"what 不能跟在 the news 后面。"}},
  "I had no idea ___ he was so ill.": {"answer":"that","reasons":{"which":"he was so ill 不缺内容，不用 which。","what":"he was so ill 不缺内容，不用 what。"}},
  "My sister sings very ___.": {"answer":"beautifully","reasons":{"beautiful":"beautiful 说人或东西。这里说的是“唱”。","beauty":"beauty 是“美”，是名词。"}},
  "He is a ___ driver. He never drives too fast.": {"answer":"careful","reasons":{"carefully":"carefully 说动作。这里后面是 driver，说的是人。","care":"care 不能这样放在 driver 前面。"}},
  "This cup is dirty. Can I have ___ one?": {"answer":"another","reasons":{"other":"other 后面跟一个东西时，前面还要有 the、any 这样的词。","others":"others 后面不再跟别的词，这里有 one。"}},
  "I have two brothers. One is a doctor, and ___ is a teacher.": {"answer":"the other","reasons":{"another":"another 是三个或更多里的另一个。这里只有两个。","other":"剩下的那一个，other 前面要有 the。"}},
  "The girl ___ by the window is my sister.": {"answer":"sitting","reasons":{"sits":"后面已经有 is，这里不能再放一个 sits。","is sitting":"后面已经有 is my sister，这里不能再放 is sitting。"}},
  "This is a story ___ by a famous writer.": {"answer":"written","reasons":{"writing":"故事不会自己写，不用 writing。","wrote":"wrote 只说谁写了。前面已经有 is，这里说的是“被写的故事”，用 written。"}},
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
