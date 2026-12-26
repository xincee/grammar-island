// Each situation has a small, auditable set of meanings and sentence patterns.
const ReplyPractice = (() => {
  function past(title, prompt, noun, verb, simple, participle, alternate, response) {
    const model = noun + ' ' + simple
    const accepted = []
    accepted.push(model, noun + ' already ' + simple, noun + ' ' + simple + ' already')
    for (const action of alternate) accepted.push(noun + ' ' + action)
    accepted.push(
      noun + ' has ' + participle,
      noun + ' has already ' + participle,
      noun + ' has ' + participle + ' already',
    )
    return {
      title,
      prompt,
      words: noun + ' · ' + verb,
      model,
      accepted,
      response,
      hint: '这件事已经发生了。先说 ' + noun + '，再把 ' + verb + ' 改成过去的说法。',
      why: simple + ' 说明事情已经发生。用 will 加动作词，说的就是接下来要发生的事。',
    }
  }
  function roles(title, prompt, subject, action, object, words, response, alt = []) {
    const obj = { She: 'her', He: 'him', We: 'us', They: 'them', I: 'me' }
    const sub = Object.fromEntries(Object.entries(obj).map(([s, o]) => [o, s]))
    const model = [subject, action, object].join(' ')
    return {
      title,
      prompt,
      model,
      accepted: [model, ...alt],
      words,
      response,
      reversed: sub[object] + ' ' + action + ' ' + obj[subject],
      wrongFirst: obj[subject],
      wrongLast: sub[object],
      hint: '先想谁做这件事，再想对方是谁。把做事的人放在开头，用主格。动作后面的人用宾格。',
      why: subject + ' 是做这件事的人，放在主语位置。' + object + ' 是动作指向的人，所以用宾格。',
    }
  }
  function compare(title, prompt, left, right, term, inverse, words, response, other = []) {
    const model = left + ' is ' + term + ' than ' + right
    const lower = (s) => (s.startsWith('The ') ? 'the ' + s.slice(4) : s)
    const cap = (s) => s[0].toUpperCase() + s.slice(1)
    return {
      title,
      prompt,
      words,
      model,
      response,
      accepted: [model, cap(right) + ' is ' + inverse + ' than ' + lower(left), ...other],
      reversed: right + ' is ' + term + ' than ' + left,
      opposite: left + ' is ' + inverse + ' than ' + right,
      hint: '想想哪一个更符合要求。先写它，再用 is 和表示“更……”的词，最后用 than 接另一个。',
      why: term + ' 表示两者相比的结果。把两样东西交换位置，就要改用 ' + inverse + '。',
    }
  }
  function condition(title, prompt, condition, result, words, response, alternatives = []) {
    const pair = (c, r) => ['If ' + c + ', ' + r, r + ' if ' + c]
    const model = pair(condition, result)[0]
    return {
      title,
      prompt,
      words,
      model,
      response,
      accepted: [...pair(condition, result), ...alternatives.flatMap(([c, r]) => pair(c, r))],
      hint: '先用 if 说还没确定的条件，里面用现在时。再说条件实现后要做的事，可以用 will。',
      why: 'if ' + condition + ' 是条件，' + result + ' 是条件满足之后的打算。把条件放到句末也可以。',
    }
  }
  const sets = [
    [
      past(
        '小猫的脚印',
        '俊毅拿着鱼来喂小猫，可小猫已经跑掉了。告诉他，小猫跑了。',
        'The cat',
        'run away',
        'ran away',
        'run away',
        ['ran off'],
        '俊毅放下小鱼，沿着脚印去找小猫。',
      ),
      past(
        '空空的鸟巢',
        '一只小鸟已经飞走了。告诉俊毅，小鸟飞走了。',
        'The bird',
        'fly away',
        'flew away',
        'flown away',
        ['flew off'],
        '俊毅收起望远镜，向远处的小鸟挥挥手。',
      ),
      past(
        '末班车',
        '俊毅还在找车票，公交车却已经开走了。告诉他这件事。',
        'The bus',
        'leave',
        'left',
        'left',
        [],
        '俊毅坐回长椅，和你一起等下一班车。',
      ),
      past(
        '校车站',
        '同学还在朝车站跑，校车已经开走了。发一句消息告诉他。',
        'The school bus',
        'leave',
        'left',
        'left',
        [],
        '同学停下脚步，回学校找值班老师。',
      ),
      past(
        '操场上的哨声',
        '终场哨刚响。告诉正要进场的俊毅，比赛已经结束了。',
        'The game',
        'end',
        'ended',
        'ended',
        ['finished', 'is over'],
        '俊毅去看记分牌，准备采访获胜的队员。',
      ),
      past(
        '音乐厅门口',
        '门内响起了第一首曲子。告诉同学，音乐会已经开始了。',
        'The concert',
        'start',
        'started',
        'started',
        ['began'],
        '同学轻轻推门，在后排坐下。',
      ),
      past(
        '站台广播',
        '朋友正在赶火车。告诉他，火车已经开走了。',
        'The train',
        'leave',
        'left',
        'left',
        ['departed', 'left five minutes ago'],
        '朋友打消了冲刺的念头，准备改签。',
      ),
      past(
        '登机口',
        '同事问航班的状态。飞机已经起飞了，把情况告诉他。',
        'The plane',
        'take off',
        'took off',
        'taken off',
        ['departed'],
        '同事记录了实际起飞时间。',
      ),
      past(
        '会议室',
        '客户在问还能否加入。告诉对方，会议已经结束了。',
        'The meeting',
        'end',
        'ended',
        'ended',
        ['finished', 'is over'],
        '客户请你稍后发一份会议纪要。',
      ),
    ],
    [
      roles(
        '送来的小伞',
        '丹妮经常帮助俊毅。请用“她”和“他”告诉我，谁帮助谁。',
        'She',
        'helps',
        'him',
        'help · 帮助',
        '俊毅接过丹妮递来的小伞。',
      ),
      roles(
        '沙滩上的朋友',
        '俊毅看见了丹妮。用“他”和“她”说一遍，谁看见谁？',
        'He',
        'saw',
        'her',
        'see · 看见（过去式 saw）',
        '俊毅挥动小鳍，丹妮转身看见了他。',
      ),
      roles(
        '一起搬箱子',
        '那群海鸥常常帮我们。用“它们”和“我们”告诉俊毅，谁帮助谁。',
        'They',
        'help',
        'us',
        'help · 帮助',
        '海鸥们一起把箱子送到了木屋。',
      ),
      roles(
        '班长来电',
        '女班长刚才给我们打了电话。用“她”和“我们”发一句消息。',
        'She',
        'called',
        'us',
        'call · 打电话（过去式 called）',
        '俊毅拿起手机，准备给班长回电。',
        ['She phoned us'],
      ),
      roles(
        '接力赛',
        '队员们在终点发现了俊毅。用“他们”和“他”说，刚才谁看见了谁。',
        'They',
        'saw',
        'him',
        'see · 看见（过去式 saw）',
        '俊毅在终点收到了队员们的欢呼。',
      ),
      roles(
        '社团邀请函',
        '我们邀请了丹妮参加读书会。用“我们”和“她”告诉俊毅，谁邀请了谁。',
        'We',
        'invited',
        'her',
        'invite · 邀请（过去式 invited）',
        '丹妮在读书会名单上找到了自己的名字。',
      ),
      roles(
        '确认邮件',
        '女经理给供应商发了邮件。用“她”和“他们”说明，谁给谁发了邮件。',
        'She',
        'emailed',
        'them',
        'email · 发邮件（过去式 emailed）',
        '供应商收到了确认邮件。',
        ['She sent them an email', 'She sent an email to them'],
      ),
      roles(
        '车站接人',
        '男导游在车站接到了我们。用“他”和“我们”告诉同事，谁见到了谁。',
        'He',
        'met',
        'us',
        'meet · 见到（过去式 met）',
        '同事知道你们已经顺利会合。',
        ['He met us at the station'],
      ),
      roles(
        '新伙伴',
        '几位合伙人聘用了米娅。用“他们”和“她”说，谁聘用了谁。',
        'They',
        'hired',
        'her',
        'hire · 聘用（过去式 hired）',
        '米娅收到了入职安排。',
        ['They employed her'],
      ),
    ],
    [
      compare(
        '两只风筝',
        '红风筝比蓝风筝大。请比较这两只风筝，让俊毅找到大的那只。',
        'The red kite',
        'the blue kite',
        'bigger',
        'smaller',
        'red kite · blue kite · big',
        '俊毅拿起红风筝，迎着海风跑起来。',
        ['The red kite is bigger than the blue one', 'The red kite is larger than the blue kite'],
      ),
      compare(
        '海岛运动会',
        '小兔子比乌龟快。告诉俊毅，谁比谁快？',
        'The rabbit',
        'the turtle',
        'faster',
        'slower',
        'rabbit · turtle · fast',
        '俊毅先为小兔子挂上了奖牌。',
      ),
      compare(
        '打包行李',
        '黄绳比绿绳长。比一比这两根绳子，俊毅要找长的。',
        'The yellow rope',
        'the green rope',
        'longer',
        'shorter',
        'yellow rope · green rope · long',
        '俊毅选了黄绳，把行李牢牢绑好。',
        ['The yellow rope is longer than the green one'],
      ),
      compare(
        '选复习课',
        '对你来说，数学比英语难。把两门课比一比。',
        'Math',
        'English',
        'harder',
        'easier',
        'math · English · hard',
        '俊毅帮你多留了一点时间复习数学。',
        [
          'Maths is harder than English',
          'Math is more difficult than English',
          'Math is harder than English for me',
        ],
      ),
      compare(
        '安静角落',
        '图书馆比教室安静。比较两个地方，让同学选自习地点。',
        'The library',
        'the classroom',
        'quieter',
        'noisier',
        'library · classroom · quiet',
        '同学们带着课本去了图书馆。',
        ['The library is more quiet than the classroom'],
      ),
      compare(
        '登山准备',
        '蓝色背包比黑色背包重。告诉同伴这个比较结果。',
        'The blue bag',
        'the black bag',
        'heavier',
        'lighter',
        'blue bag · black bag · heavy',
        '同伴帮你分担了蓝包里的水。',
        ['The blue bag is heavier than the black one'],
      ),
      compare(
        '出差路线',
        '火车比公交车快。给赶时间的同事写一句比较结果。',
        'The train',
        'the bus',
        'faster',
        'slower',
        'train · bus · fast',
        '同事买好了火车票。',
        ['Trains are faster than buses', 'Taking the train is faster than taking the bus'],
      ),
      compare(
        '客房报价',
        'A 房比 B 房便宜。向客户比较两间房的价格。',
        'Room A',
        'Room B',
        'cheaper',
        'more expensive',
        'Room A · Room B · cheap',
        '客户选择了 A 房。',
        ['Room A is less expensive than Room B'],
      ),
      compare(
        '选航班',
        '直飞航班比转机航班贵。向同事比较两趟航班的价格。',
        'The direct flight',
        'the connecting flight',
        'more expensive',
        'cheaper',
        'direct flight · connecting flight · expensive',
        '同事了解差价后决定转机。',
        ['The direct flight costs more than the connecting flight'],
      ),
    ],
    [
      condition(
        '雨天的约定',
        '告诉俊毅，如果下雨，我们就待在家里。',
        'it rains',
        'we will stay home',
        'rain · stay home',
        '俊毅把桌游放好，留到雨天一起玩。',
        [['it rains', 'we will stay at home']],
      ),
      condition(
        '等太阳出来',
        '告诉丹妮，如果太阳出来，我们就去游泳。',
        'the sun comes out',
        'we will go swimming',
        'sun · come out · go swimming',
        '丹妮把泳镜放进了背包。',
        [['the sun comes out', 'we will swim']],
      ),
      condition(
        '窗外的雪',
        '告诉俊毅，如果下雪，我们就堆雪人。',
        'it snows',
        'we will build a snowman',
        'snow · build a snowman',
        '俊毅找来一根胡萝卜，等雪落下来。',
        [['it snows', 'we will make a snowman']],
      ),
      condition(
        '放学后',
        '告诉同学，如果我完成作业，我就去打篮球。',
        'I finish my homework',
        'I will play basketball',
        'finish my homework · play basketball',
        '同学约好等你完成作业再出发。',
        [['I finish my homework', 'I will go play basketball']],
      ),
      condition(
        '比赛之后',
        '告诉队友，如果我们获胜，我们就庆祝。',
        'we win',
        'we will celebrate',
        'win · celebrate',
        '大家把庆祝计划留到了比赛之后。',
      ),
      condition(
        '周末自习',
        '告诉同桌，如果图书馆开门，我们就在那里学习。',
        'the library is open',
        'we will study there',
        'library · open · study there',
        '同桌正在查询周末开放时间。',
      ),
      condition(
        '机场联络',
        '告诉同事，如果航班延误，我就打电话给你。',
        'the flight is delayed',
        'I will call you',
        'flight · delayed · call you',
        '同事知道了什么情况下需要等你的电话。',
        [
          ['my flight is delayed', 'I will call you'],
          ['the flight is late', 'I will call you'],
        ],
      ),
      condition(
        '开工时间',
        '告诉客户，如果你同意，我们就明天开始。',
        'you agree',
        'we will start tomorrow',
        'agree · start tomorrow',
        '客户准备确认开工日期。',
        [['you agree', 'we will begin tomorrow']],
      ),
      condition(
        '采购决定',
        '告诉同事，如果价格下降，我就买它。',
        'the price drops',
        'I will buy it',
        'price · drop · buy it',
        '同事开始跟踪价格变化。',
        [
          ['the price falls', 'I will buy it'],
          ['the price goes down', 'I will buy it'],
        ],
      ),
    ],
  ]
  const normal = (text) =>
    text
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/\b(i|we|they|he|she|you|it)'ll\b/g, '$1 will')
      .replace(/[.。!]+$/, '')
      .replace(/,/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  function evaluate(k, id, text) {
    const task = sets[k][id]
    const line = normal(text)
    if (!line) return { type: 'empty', note: '先写一句英语，再把信寄出。' }
    if (task.accepted.some((s) => normal(s) === line)) return { type: 'matched', note: task.response }
    const wrong = (note) => ({ type: 'retry', note })
    if (k === 0 && /\bwill\b|\bgoing to\b/.test(line))
      return wrong('听起来事情还没发生，俊毅可能还会继续等。想想怎样说已经发生的事。')
    if (k === 1) {
      if (line === normal(task.reversed))
        return wrong('做事的人和接受动作的人反了。先找做事的人，把这个人放到前面。')
      if (line.split(' ')[0] === normal(task.wrongFirst))
        return wrong('开头这个词适合放在动作后面。想想同一个人做主语时怎么写。')
      if (line.split(' ').at(-1) === normal(task.wrongLast))
        return wrong('最后这个人是动作指向的对象。试着把末尾的词换成宾格。')
    }
    if (k === 2 && [task.reversed, task.opposite].some((s) => normal(s) === line))
      return wrong('你把比较结果说反了。交换两边的位置，或换成意思相反的比较词。')
    if (k === 3 && /^if\s+(it|i|you|we|the sun|the library|the flight|the price) will\b/.test(line))
      return wrong('这里 if 后面说的是可能发生的条件，试试把条件里的 will 去掉，再检查动作词。')
    return { type: 'unknown', note: '这句我还不能可靠判断。可以按信上的关键词换个写法，也可以看提示。' }
  }
  return { sets, evaluate }
})()
if (typeof module !== 'undefined') module.exports = ReplyPractice
