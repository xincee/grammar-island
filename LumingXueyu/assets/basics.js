const plainTerms = {
  主语: [
    '这句话在说谁或什么？在简单句里，回答这个问题常能找到主语。',
    'The boat is blue.',
    '小船是蓝色的。什么是蓝色的？小船。所以 The boat 是主语。',
  ],
  主格: [
    '“我、他、她、我们”这些词在英语里会换写法。它们用来作主语的形式就叫主格。',
    'She sees me.',
    '她看见我。谁看见？她。She 是“她”的主格。换成我看见她，就是 I see her.',
  ],
  宾语: [
    '在“谁喜欢谁”这样的句子里，喜欢的对象就是宾语。',
    'I like her.',
    '我喜欢她。喜欢谁？她。这里 her 是宾语。',
  ],
  宾格: [
    '英语里的人称代词用作宾语时，常要换一种写法，这种形式叫宾格。',
    'She helps me.',
    '她帮助我。“我”是被帮助的人，写 me。换成“我帮她”，就说 I help her.',
  ],
  代词: [
    '不想反复说一个名字，可以用另一个词来代替它。',
    'Mia is here. She smiles.',
    '米娅在这里。她笑了。She 代替 Mia，这样的词叫代词。',
  ],
  名词: ['人、地方、东西或想法的名字。', 'A cat sleeps.', '一只猫在睡觉。cat 是动物的名字，属于名词。'],
  动词: [
    '告诉我们做什么、发生什么，或者处在什么状态的词。',
    'Birds fly.',
    '鸟会飞。fly 表示飞。She is happy. 中的 is 也是动词。',
  ],
  动词原形: [
    '动词最基本的写法，通常就是在词典里查到的形式。',
    'I go. She goes.',
    '我去。她去。go 是原形，goes 是变化后的形式。',
  ],
  第三人称单数: [
    '说话的是“我”，听话的是“你”。聊到一个人或一样东西，比如她、俊毅或一艘船，就是第三人称单数。',
    'He runs.',
    '他跑。一个人用 he。换成“他们跑”，就说 They run.',
  ],
  单数: ['只有一个人或一样东西。', 'one boat', '一艘船。boat 是单数。'],
  复数: [
    '说的是两个或更多。英语里许多表示事物的词会在末尾加 s。',
    'two boats',
    '两艘船。boats 是复数。',
  ],
  形容词: ['用来说明人或东西是什么样的词。', 'a small boat', '一艘小船。small 说的是船有多大。'],
  副词: [
    '可以说明动作怎么做、多久做一次等。',
    'He walks slowly.',
    '他走得慢。slowly 说明他走得怎么样。',
  ],
  助动词: [
    '帮助其他动词提问、否定或表示时间的词。',
    'Do you swim?',
    '你游泳吗？这里 Do 帮忙提问，swim 表示游泳。',
  ],
  过去分词: [
    '英语动词的一种变化形式，常跟在 have、has 或 had 后面，也常用来表示被动。',
    'I have eaten.',
    '我已经吃过了。eat 是原形，ate 表示过去吃了，eaten 是过去分词。',
  ],
  从句: [
    '一个大句子里，有时还藏着一个有自己主语和动词的小句子。',
    'I know that she sings.',
    '我知道她唱歌。that she sings 说明我知道的内容，它是一个从句。',
  ],
}
Object.assign(plainTerms, {
  一般现在时: [
    '讲经常做的事，或通常成立的事实。',
    'She swims every day.',
    '她每天游泳。说的是习惯，主语是她，swim 加 s。',
  ],
  现在进行时: [
    '用 am、is 或 are 加上动词的 ing 形式，说正在发生的事。',
    'She is swimming now.',
    '她现在正在游泳。is swimming 合起来表示正在游。',
  ],
  一般过去时: [
    '讲过去发生的事。动词要换成过去的写法。',
    'We went home yesterday.',
    '我们昨天回家了。go 的过去式是 went。',
  ],
  一般将来时: [
    '讲将来要发生的事，可以用 will 加动词原形。',
    'I will call tomorrow.',
    '我明天会打电话。will 后用 call。',
  ],
  现在完成时: [
    '用 have 或 has 加过去分词，讲与现在有关的过去经历或变化。',
    'I have lost my key.',
    '我把钥匙弄丢了。现在还没找到。',
  ],
  可数名词复数: [
    '能一件件数的东西，超过一个时通常要换写法。',
    'Two boxes are here.',
    '这里有两个盒子。box 变成 boxes。',
  ],
  不定冠词: [
    '用 a 或 an 介绍一个还没指明是哪一个的人或物。',
    'I see an apple.',
    '我看见一个苹果。apple 开头是元音，前面用 an。',
  ],
  形容词比较级: [
    '比较两个对象，说明谁更高、更快或更大。',
    'This boat is bigger than mine.',
    '这艘船比我的大。big 变成 bigger，than 后面是比较对象。',
  ],
  过去进行时: [
    '讲过去某个时刻正在做的事。',
    'I was reading at eight.',
    '八点时我正在看书。was reading 说明当时在读。',
  ],
  被动语态: [
    '把承受动作的人或物放到主语位置，常用 be 加过去分词。',
    'The door was opened by Mia.',
    '门被米娅打开了。门是主语，开门的人是米娅。',
  ],
  第一条件句: [
    '讲未来可能发生的情况和结果。',
    'If it rains, we will stay home.',
    '如果下雨，我们就待在家。if 后用 rains，结果用 will。',
  ],
  定语从句: [
    '用一个小句子说明，说的是哪一个人或东西。',
    'The girl who waved is Mia.',
    '挥手的那个女孩是米娅。who waved 帮我们认出她。',
  ],
  人称代词: [
    '用我、你、他、她等词指人，放在不同位置时可能要换写法。',
    'She sees me. I see her.',
    '她看见我。我看见她。她看别人用 She，别人看她用 her。',
  ],
  物主限定词: [
    '放在名字或事物前面，说明是谁的。',
    'This is her bag.',
    '这是她的包。her 在 bag 前表示她的。',
  ],
  存在句: [
    '用 there is 或 there are 介绍某处有什么。',
    'There are two shells here.',
    '这里有两枚贝壳。两枚用 are，一枚用 is。',
  ],
  时间介词: [
    '放在时间前，帮助说明事情什么时候发生。',
    'We meet at six on Friday.',
    '我们星期五六点见。具体几点用 at，星期几用 on。',
  ],
  情态动词: [
    '用 can、must 等词表示能不能、应不应该，后面常接动词原形。',
    'He can swim.',
    '他会游泳。can 后写 swim。',
  ],
  动名词: [
    '把动作写成 ing 形式，当作一件事来谈。',
    'Swimming is fun.',
    '游泳很有趣。这里谈的是游泳这件事。',
  ],
  不定式: [
    '常把 to 和动词原形放在一起，说明想做什么或为了什么。',
    'I want to swim.',
    '我想游泳。to swim 说明想做的事。',
  ],
  最高级: [
    '在一组对象里说谁最突出。',
    'Mia is the tallest of the three.',
    '米娅是三人中最高的。tallest 表示最高。',
  ],
  间接问句: [
    '把问题放进另一句话里，里面常按平时陈述的顺序说。',
    'Do you know where he lives?',
    '你知道他住在哪里吗？里面用 he lives。',
  ],
  过去完成时: [
    '从过去某一刻往前看，用 had 加过去分词讲更早发生的事。',
    'She had left before I arrived.',
    '我到之前她就走了。先离开，后到达。',
  ],
  第二条件句: [
    '想象现在或将来不太可能发生的事，常用过去的写法表达假设。',
    'If I had wings, I would fly.',
    '如果我有翅膀，我就会飞。这里想象的是现在。',
  ],
  让步从句: [
    '先承认一个情况，再说出乎意料的结果。',
    'Although it rained, we played.',
    '虽然下雨，我们还是玩了。although 表示虽然。',
  ],
  倒装句: [
    '有时为强调某个意思，把助动词等移到主语前面。',
    'Never have I seen such a wave.',
    '我从没见过这样的浪。Never 放句首，have 移到 I 前面。',
  ],
  第三条件句: [
    '想象过去如果做了不同的选择，结果会怎样。',
    'If I had left earlier, I would have caught the bus.',
    '假如早点出发，我就赶上公交车了。实际没赶上。',
  ],
  分词作状语: [
    '用简短的动词形式补充背景，通常和主句说的是同一个人或物。',
    'Walking home, I saw a bird.',
    '走回家时，我看见一只鸟。走路和看见鸟的都是我。',
  ],
  强调句: [
    '用 It is 或 It was 把想突出的内容单独指出来。',
    'It was Mia who found the key.',
    '找到钥匙的人是米娅。这里强调谁找到了钥匙。',
  ],
  指示词: [
    '用 this、that、these、those 指出说的是哪个或哪些。',
    'These are my shoes.',
    '这些是我的鞋。近处多个用 these，远处多个用 those。',
  ],
  祈使句: ['请别人做事时，可以直接用动词原形开头。', 'Please sit down.', '请坐。省去了听话的人 you。'],
  一般疑问句: [
    '通常能用是或否来回答的问题。',
    'Are you ready?',
    '你准备好了吗？把 are 放在 you 前面来提问。',
  ],
  名词所有格: [
    '在人名等后面加 ’s，表示属于谁。',
    'This is Mia’s hat.',
    '这是米娅的帽子。Mia’s 表示米娅的。',
  ],
  不可数名词: [
    '有些东西通常不能直接按一个、两个数，可以先说容器或单位。',
    'I need two cups of water.',
    '我需要两杯水。数的是杯，water 不加 s。',
  ],
  频度副词: [
    '说明一件事多久发生一次。',
    'I often read.',
    '我经常读书。often 表示经常，never 表示从不。',
  ],
  同级比较: [
    '用 as 加描述特点的词再加 as，说两者在某方面一样。',
    'I am as tall as you.',
    '我和你一样高。两个 as 之间放 tall。',
  ],
  反身代词: [
    '做事的人和动作指向的人相同时，可以用表示自己的词。',
    'She saw herself in the mirror.',
    '她在镜子里看见了自己。herself 指她自己。',
  ],
  过去的习惯: [
    '用 used to 加动词原形说以前常做、现在通常不再做的事。',
    'I used to walk to school.',
    '我以前常走路上学。现在上学方式变了。',
  ],
  现在完成进行时: [
    '从过去开始，一直做到现在或刚刚停下，突出过程。',
    'I have been waiting for an hour.',
    '我已经等了一小时。have been waiting 强调一直在等。',
  ],
  结果从句: [
    '用一个小句子说前面的情况造成了什么结果。',
    'I was so tired that I fell asleep.',
    '我太累了，以至于睡着了。that 后面是结果。',
  ],
  附加疑问句: [
    '说完一句话，末尾再加个简短问题请对方确认。',
    'You are ready, aren’t you?',
    '你准备好了，对吧？前面肯定，末尾用否定来确认。',
  ],
  混合条件句: [
    '假设和结果发生在不同时间。',
    'If I had slept well, I would feel better now.',
    '如果之前睡好了，现在就会舒服些。过去的睡眠影响现在。',
  ],
  推测过去: [
    '根据现在的线索，猜测之前可能发生了什么。',
    'She may have missed the bus.',
    '她可能没赶上公交车。may have missed 表示对过去的猜测。',
  ],
  虚拟愿望: [
    '用 wish 加 had 和过去分词，说对过去的事感到遗憾。',
    'I wish I had known the answer.',
    '真希望当时我知道答案。其实当时我不知道。',
  ],
  使役结构: [
    '表达让别人做某件事，或请人把某件事做好。',
    'I had my bike repaired.',
    '我请人修了自行车。修车的是别人。',
  ],
  非限定性定语从句: [
    '用逗号隔开一段补充说明，去掉它仍知道说的是谁或什么。',
    'Mia, who lives nearby, is here.',
    '米娅来了。逗号中间补充说她住在附近。',
  ],
  将来完成时: [
    '站在未来某个时间点看，某件事到那时已经做完。',
    'By Friday, I will have finished the book.',
    '到星期五我就读完这本书了。will have finished 表示届时已完成。',
  ],
  让步倒装: [
    '表达虽然时，可把要强调的特点放在 as 前。',
    'Tired as he was, he kept walking.',
    '虽然他很累，仍继续走。Tired 放在最前面。',
  ],
  建议型虚拟语气: [
    '在表示建议或要求的从句里，动词可以直接用原形。',
    'I suggest that he go home.',
    '我建议他回家。虽然是 he，这里仍可用 go。',
  ],
  谓语: [
    '句子中说明主语做什么或情况怎样的部分，通常包含动词。',
    'The seal eats fish.',
    '小海豹吃鱼。The seal 是主语，eats fish 是谓语。',
  ],
  表语: [
    '跟在 be 等词后，说明主语是谁或是什么样。',
    'The sea is blue.',
    '海是蓝色的。blue 说明海是什么颜色。',
  ],
  定语: ['帮助说明是哪一个或什么样的人或物。', 'I see a red boat.', '我看见一艘红船。red 修饰 boat。'],
  状语: ['补充动作发生的时间、地点或方式等。', 'We swim here.', '我们在这里游泳。here 说明在哪儿游。'],
  介词: [
    '放在名词或代词等前面，说明位置、时间等关系。',
    'The ball is under the chair.',
    '球在椅子下面。under 表示在下面。',
  ],
  过去式: ['动词用来讲过去事情时常用的写法。', 'He ate rice.', '他吃了米饭。eat 的过去式是 ate。'],
  主句: [
    '带有从句的句子中，表达主要意思的部分。',
    'When it rains, I read.',
    '下雨时，我读书。I read 是主句。',
  ],
  "特殊疑问句": [
    "用 what、where、how 等词开头，问具体内容的问句。不能只用“是”或“不是”回答。",
    "Where do you live?",
    "你住在哪里？Where 问地点，do 放在 you 前面。"
  ],
  "感叹句": [
    "表示“真……啊”的句子，常用 What 或 How 开头，用感叹号结尾。",
    "How tall he is!",
    "他真高！tall 是形容词，用 How。"
  ],
  "be going to": [
    "用 am、is、are 加 going to 和动词原形，说打算好的事，或看得出要发生的事。",
    "I am going to learn to swim.",
    "我打算学游泳。这是早就想好的。"
  ],
  "过去时还是完成时": [
    "说清过去什么时候，用一般过去时。说到现在为止的经历或结果，用现在完成时。",
    "I saw it last week. I have seen it twice.",
    "我上周看了。我看过两次。有 last week 用 saw，只说次数用 have seen。"
  ],
  "连词的选择": [
    "把两句话连起来的词，说明它们是时间、原因、结果还是“虽然”的关系。",
    "I was ill, so I stayed at home.",
    "我病了，所以待在家里。so 后面是结果。"
  ],
  "地点介词": [
    "放在地方或东西前面，说明在哪里的词。",
    "The cat is in the box.",
    "猫在盒子里。in 表示在里面。"
  ],
  "定冠词 the": [
    "the 就是定冠词。说话的人和听话的人都知道是哪一个时，放在名词前面。",
    "Please close the door.",
    "请关上门。你我都知道是哪扇门，用 the。"
  ],
  "情态动词的意思": [
    "can、must、should、may 各有自己的意思，放在动词原形前面。",
    "You should rest.",
    "你应该休息。should 用来提建议。"
  ],
  "宾语从句": [
    "跟在 think、know、say 这类动词后面的小句子，说明想的、知道的或说的内容。",
    "I know that she sings.",
    "我知道她唱歌。that she sings 是我知道的内容。"
  ],
  "am、is、are": [
    "表示“是”的三个词，也用来说怎么样、在哪里。跟着“谁”来变：I am，you are，he is。",
    "I am happy. She is happy.",
    "我很高兴。她很高兴。说“我”用 am，说“她”用 is。"
  ],
  "have 和 has": [
    "两个词都可以表示“有”。I、you、we、they 用 have，he、she、it 用 has。",
    "I have a dog. She has a cat.",
    "我有一只狗。她有一只猫。"
  ],
  "can 和 can’t": [
    "can 表示“会、能”，can’t 表示“不会、不能”。后面的词不变样。",
    "I can swim, but I can’t fly.",
    "我会游泳，但是不会飞。"
  ],
  "some 和 any": [
    "两个词都表示“一些”。说“有”多用 some，说“没有”和提问多用 any。",
    "I have some eggs. I don’t have any milk.",
    "我有一些鸡蛋。我没有牛奶。"
  ],
  "how many 和 how much": [
    "问“有多少”。能一个一个数的用 how many，不能的用 how much。问价钱也用 how much。",
    "How many eggs? How much milk?",
    "几个鸡蛋？多少牛奶？"
  ],
  "like 和 want": [
    "like 是“喜欢”，want 是“想要”。",
    "I like cats. I want a cat.",
    "我喜欢猫。我想要一只猫。"
  ],
  "and、but、or": [
    "把词或句子连起来的三个小词。and 是“和”，but 是“但是”，or 是“还是”。",
    "I like tea, but I don’t like milk.",
    "我喜欢茶，但是不喜欢牛奶。"
  ],
  "数字和第几": [
    "one、two、three 说有几个。first、second、third 说第几个。",
    "I have two books. This is the second book.",
    "我有两本书。这是第二本书。"
  ],
  "定语从句进阶": ["用 whose、whom，或介词加 which，说清楚是哪一个人或东西。","I know a boy whose father is a cook.","我认识一个男孩，他爸爸是厨师。whose father 就是“他的爸爸”。"],
  "主语从句": ["主语的位置放了一个小句子。","What he said is true.","他说的是真的。什么是真的？What he said，这个小句子就是主语。"],
  "表语从句": ["跟在 is、was、seems 后面的小句子，说明主语是什么、怎么样。","The problem is that I am late.","问题是我迟到了。问题是什么？that I am late。"],
  "同位语从句": ["跟在 fact、news、idea 后面的小句子，说清它的内容是什么。","The news that he won is true.","他赢了，这个消息是真的。消息的内容就是 he won。"],
  "形容词和副词": ["形容词说人或东西怎么样，副词说动作做得怎么样。","She is a careful girl. She writes carefully.","她是个细心的女孩，她写得很细心。careful 说女孩，carefully 说写。"],
  "另一个和其他": ["another 是“再来一个”，the other 是“两个里剩下的那个”，others 是“别的人或东西”。","One is red. The other is blue.","一个红，一个蓝。一共两个，剩下的那个就是 the other。"],
  "分词作定语": ["用 ing 形式或过去分词说明前面或后面的名词是哪一个。","the boy playing outside, a broken cup","在外面玩的那个男孩，一只打破的杯子。男孩自己玩，用 playing。杯子被打破，用 broken。"],
})
function termCards(context = '') {
  const words = Object.keys(plainTerms)
  const relevant = words
    .filter((w) => context.includes(w))
    .sort((a, b) => context.indexOf(a) - context.indexOf(b) || b.length - a.length)
  return (
    '<section class="lookup"><input type="search" aria-label="搜索语法词典" placeholder="搜术语或例句，如主格、swim" oninput="filterTerms(this)"><small aria-live="polite"></small>' +
    [...new Set([...relevant, ...words])]
      .map((word) => {
        const [meaning, en, zh] = plainTerms[word]
        return (
          '<details class="term"><summary>' +
          '<span>' +
          esc(word) +
          '</span>' +
          (relevant.includes(word) ? '<small>本课相关</small>' : '') +
          '</summary><p>' +
          esc(meaning) +
          '</p><blockquote lang="en">' +
          esc(en) +
          '</blockquote><p>' +
          esc(zh) +
          '</p></details>'
        )
      })
      .join('') +
    '</section>'
  )
}
function filterTerms(input) {
  const key = input.value.trim().toLowerCase()
  let count = 0
  for (const card of input.parentNode.querySelectorAll('.term')) {
    card.hidden = !card.textContent.toLowerCase().includes(key)
    if (!card.hidden) count++
  }
  input.nextElementSibling.textContent = key
    ? count
      ? '找到 ' + count + ' 个词条'
      : '没找到，试试更短的词'
    : ''
}
// asking：还没作答。这时看词典等于看提示，这道题不算过关。
function inlineTerms(v, asking = false) {
  // 词典讲的是英语语法，西语课不放。
  if (nowLang() === 'es') return ''
  return (
    '<details class="lookupHelp"' +
    (asking ? ' ontoggle="if(this.open)peek(this)"' : '') +
    '><summary>看不懂？原地查词</summary>' +
    (asking ? '<small>看了词典再答对，这道题不算过关。</small>' : '') +
    termCards([v[0], v[2], v[8]].join(' ')) +
    '</details>'
  )
}
function glossary(back = -1) {
  const v = get(back)?.v
  box(
    '语法词典',
    guide(0) +
      info('点开一个词，看看它在句子里做什么。') +
      btn(back < 0 ? '返回全部课程' : '返回课程', back < 0 ? 'go(1)' : 'learn(' + back + ')', 'soft') +
      termCards(v ? [v[0], v[2], v[8]].join(' ') : ''),
  )
}
const firstSteps = [
  [
    'She likes apples.',
    '她喜欢苹果。',
    '谁喜欢苹果？',
    ['She · 她', 'apples · 苹果'],
    0,
    '这句话说的是她，所以 She 是主语。',
    '苹果是她喜欢的东西。再想一想，谁喜欢苹果？',
  ],
  [
    'The boat is blue.',
    '小船是蓝色的。',
    '什么是蓝色的？',
    ['blue · 蓝色的', 'The boat · 小船'],
    1,
    '没有人做动作也可以有主语。这里说的是小船，主语是 The boat。',
    '蓝色说的是小船的样子。什么东西是蓝色的呢？',
  ],
  [
    'I like her.',
    '我喜欢她。',
    '这次，谁喜欢谁？先找主语。',
    ['I · 我', 'her · 她'],
    0,
    '“我”喜欢她，所以 I 是主语。her 是我喜欢的人，叫宾语。',
    '这一次“她”是被喜欢的人。把句子读一遍，是谁喜欢她？',
  ],
  [
    '___ likes apples.',
    '她喜欢苹果。',
    '“她”是主语，该选哪个词？',
    ['Her', 'She'],
    1,
    'She 是“她”作主语时的写法。这种写法叫主格。',
    '在 I like her. 里，“她”是被喜欢的人。现在换成她喜欢苹果，要用 She。',
  ],
  [
    'I like ___.',
    '我喜欢她。',
    '“她”是被喜欢的人，该选哪个词？',
    ['her', 'she'],
    0,
    '这里“她”是宾语，用 her。这种写法叫宾格。',
    'she 用来作主语。这里主语已经是 I，要填的是我喜欢的人。',
  ],
  [
    '___ study together.',
    '米娅和我一起学习。',
    '谁一起学习？米娅和我，也就是“我们”。',
    ['Us', 'We', 'Our'],
    1,
    '“我们”作主语，用 We。We study together. 我们一起学习。',
    'Us 用在 They help us.（他们帮我们。）Our 表示“我们的”。这里要用“我们”的主格。',
  ],
]
function basics(step = 0, back = -1) {
  const [en, zh, prompt, answers] = firstSteps[step]
  box(
    '零基础 · 从一句话开始',
    guide(0) +
      '<div class="start-track">' +
      firstSteps.map((_, i) => '<i class="' + (i <= step ? 'on' : '') + '"></i>').join('') +
      '</div><small>第 ' +
      (step + 1) +
      ' 步，共 6 步</small><div class="sentence"><b>' +
      en +
      '</b><p>' +
      zh +
      '</p></div><h3>' +
      prompt +
      '</h3>' +
      answers
        .map((a, i) => btn(a, 'pickBasic(' + step + ',' + i + ',' + back + ')', 'option'))
        .join('') +
      '<div id="basicNote" aria-live="polite"></div>' +
      btn(subjectLabel(), 'subjectLab(' + step + ',' + back + ')', 'soft lab-open') +
      btn('看俊毅演一遍 · 谁帮谁？', 'roleStage(' + step + ',' + back + ')', 'soft') +
      (step ? btn('上一步', 'basics(' + (step - 1) + ',' + back + ')', 'link') : '') +
      (back >= 0 ? btn('返回课程', 'learn(' + back + ')', 'link') : ''),
  )
  dlg.scrollTop = 0
}
function pickBasic(step, i, back) {
  const [en, , , answers, right, why, hint] = firstSteps[step]
  const note = $('#basicNote')
  recordIntro(step, i === right)
  if (i !== right) {
    note.innerHTML = info(hint)
    note.scrollIntoView({ block: 'nearest' })
    return
  }
  dlg.querySelectorAll('.option').forEach((button, index) => {
    button.disabled = true
    button.classList.toggle('correct-basic', index === right)
  })
  const sentence = dlg.querySelector('.sentence b')
  sentence.textContent = en.replace('___', answers[right])
  note.innerHTML =
    info(why) +
    btn(
      step === 5 ? '查看主格和宾格对照' : '下一步',
      step === 5 ? 'pronouns(' + back + ')' : 'basics(' + (step + 1) + ',' + back + ')',
      'primary',
    )
  note.scrollIntoView({ block: 'nearest' })
}
function pronouns(back) {
  box(
    '一句话记住区别',
    info('主语是句子里的角色。主格是代词担任这个角色时的写法。') +
      btn(subjectLabel(), 'subjectLab(6,' + back + ')', 'soft lab-open') +
      btn(subjectLabel(true),'subjectLab(6,'+back+',false,true)','soft object-open') +
      btn('看俊毅演一遍 · 谁帮谁？', 'roleStage(6,' + back + ')', 'soft') +
      '<div class="sentence"><b>She likes apples.</b><p>她喜欢苹果。谁喜欢？她 → She</p><b>I like her.</b><p>我喜欢她。喜欢谁？她 → her</p></div>' +
      '<table class="pronouns"><thead><tr><th>意思</th><th>主格</th><th>宾格</th></tr></thead><tbody>' +
      [
        ['我', 'I', 'me'],
        ['你 / 你们', 'you', 'you'],
        ['他', 'he', 'him'],
        ['她', 'she', 'her'],
        ['它', 'it', 'it'],
        ['我们', 'we', 'us'],
        ['他们 / 她们 / 它们', 'they', 'them'],
      ]
        .map((row) => '<tr>' + row.map((cell) => '<td>' + cell + '</td>').join('') + '</tr>')
        .join('') +
      '</tbody></table>' +
      btn(
        back >= 0 ? '回到刚才的课' : '学习人称代词',
        'learn(' + (back >= 0 ? back : 100) + ')',
        'primary',
      ) +
      (basicProgress().pending.length
        ? btn(
            '换个句子巩固 · ' + basicProgress().pending.length + ' 题',
            'practiceIntro(' + back + ')',
            'soft',
          )
        : info('六步已完成。可以随时从全部课程回来复习。')) +
      btn('再练一次', 'basics(0,' + back + ')', 'soft'),
  )
  dlg.scrollTop = 0
}

// One new context per introductory question, so learners transfer the idea.
const basicChecks = [
  [
    'Leo feeds the seal.',
    '里奥给海豹喂食。谁在喂食？',
    ['the seal · 海豹', 'Leo · 里奥'],
    1,
    '海豹吃东西，里奥在喂它。这里的主语是 Leo。',
  ],
  [
    'My shoes are wet.',
    '我的鞋湿了。主语是哪一部分？',
    ['My shoes · 我的鞋', 'wet · 湿的'],
    0,
    'wet 描述鞋的样子。什么湿了？我的鞋。My shoes 是主语。',
  ],
  [
    'He helps us.',
    '他帮助我们。哪一个词是主语？',
    ['us · 我们', 'He · 他'],
    1,
    '谁帮忙？他。He 是主语，us 是被帮助的人。',
  ],
  [
    '___ is my brother.',
    '他是我哥哥。开头要用哪种写法？',
    ['He', 'Him'],
    0,
    '说的是“他”，作主语要用主格 He。',
  ],
  [
    'Mia sees ___.',
    '米娅看见他了。看见谁？',
    ['he', 'him'],
    1,
    'Mia 是主语，被看见的“他”要用宾格 him。',
  ],
  [
    '___ play together.',
    '俊毅和小伙伴们一起玩。用一个词表示“他们”。',
    ['Their', 'Them', 'They'],
    2,
    '谁一起玩？他们。They 作主语，them 表示动作指向他们，their 表示他们的。',
  ],
]
function basicProgress() {
  const steps = firstSteps.map((_, i) => i)
  return {
    next: steps.find((i) => !u.intro?.[i]?.passed),
    pending: steps.filter((i) => u.intro?.[i]?.miss),
  }
}
function basicHome() {
  const { next, pending } = basicProgress()
  const lab=activeLab()
  if(lab) return btn(subjectLabel(lab.object),'subjectLab('+(next??6)+',-1,false,'+lab.object+')','soft')
  if (!u.intro && done().length) return ''
  if (next === undefined)
    return pending.length ? btn('入门巩固 · ' + pending.length + ' 题', 'practiceIntro()', 'soft') : ''
  return btn(
    next ? '继续零基础 · 第 ' + (next + 1) + ' 步' : '零基础入门 · 什么是主语和主格？',
    'resumeIntro()',
    'soft',
  )
}
function resumeIntro(back = -1) {
  const { next } = basicProgress()
  if (next === undefined) return pronouns(back)
  basics(next, back)
}
function recordIntro(step, passed) {
  u.intro ??= {}
  const data = (u.intro[step] ??= { passed: false, miss: '' })
  if (passed) data.passed = true
  else data.miss = keygen()
  save()
  if (page === 0 || page === 6) goBehind()
}
function practiceIntro(back = -1) {
  const step = basicProgress().pending[0]
  if (step === undefined) return pronouns(back)
  const [line, question, answers] = basicChecks[step]
  const token = u.intro[step].miss
  box(
    '入门巩固',
    guide(2) +
      info('换一句话试试。还剩 ' + basicProgress().pending.length + ' 题。') +
      '<div class="sentence"><b>' +
      line +
      '</b><p>' +
      question +
      '</p></div>' +
      answers
        .map((a, i) => btn(a, 'checkIntro(' + step + ',' + i + ',' + back + ')', 'option'))
        .join('') +
      '<div id="retryNote" aria-live="polite"></div>',
  )
  $('#retryNote').dataset.miss = token
  dlg.scrollTop = 0
}
function checkIntro(step, i, back) {
  const [line, , answers, right, why] = basicChecks[step]
  const el = $('#retryNote')
  if (i !== right) {
    el.innerHTML = info(why + ' 再试一次吧。')
    return
  }
  if (u.intro?.[step]?.miss === el.dataset.miss) {
    u.intro[step].miss = ''
    save()
  }
  if (page === 0 || page === 6) goBehind()
  const more = basicProgress().pending.length > 0
  box(
    '这次用对了',
    guide(2) +
      '<blockquote>' +
      line.replace('___', answers[i]) +
      '</blockquote>' +
      info(why) +
      btn(more ? '下一道巩固题' : '完成巩固', 'practiceIntro(' + back + ')', 'primary'),
  )
}
