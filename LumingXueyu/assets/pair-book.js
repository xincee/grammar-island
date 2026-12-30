// Two original, contextual utterances for every unit/lesson combination.
// The same grammar point can be a different conversation in another route.
const PairBook=(()=>{
  const cast={k:['af_heart',.86,'en-us'],j:['af_bella',.92,'en-us'],
    s:['bf_emma',.95,'en-gb'],a:['am_michael',.96,'en-us'],e:['ef_dora',.91,'es']}
  const alternatives={
    'j14.11':[['that'],['that']],
    'j15.144':[[],['if']],
    's02.11':[[],['which']],
    's04.144':[['if'],[]],
    's05.110':[['was'],[]],
    's05.153':[[],['who','that']],
    'a12.11':[['which'],[]],
    'a13.144':[['whether'],[]],
    'e01.500':[['coche','auto'],[]]
  }
  const key=(unit,lesson)=>unit+'.'+lesson
  function parse(row) {
    const [id,a,az,b,bz,why]=row.split('|')
    const [unit,number]=id.split('.')
    const lang=unit[0]==='e'?'es':'en'
    const line=(str,zh,i)=>{
      const [before,word,after]=str.split('*')
      return {src:'pair-'+unit+'-'+number+'-'+i+'.m4a',lang,zh,before,word,after,
        accept:[word,...(alternatives[id]?.[i]||[])],text:before+word+after}
    }
    return {id,unit,lesson:Number(number),why,lang,lines:[line(a,az,0),line(b,bz,1)]}
  }
  const items=`k01.100|*He* is my brother.|他是我哥哥。|*She* is my sister.|她是我姐姐。|介绍哥哥用 he，介绍姐姐用 she。放在句首时首字母要大写。
k01.145|I *am* Max.|我是马克斯。|You *are* Lily.|你是莉莉。|I 只和 am 搭配。对面的小伙伴是 you，后面用 are。
k01.116|*This* is my cat.|这是我的猫。|*That* is my cat.|那是我的猫。|小猫在你身边时用 this，指远处的那只时用 that。
k01.6|I have *a* dog.|我有一只狗。|I have *an* orange cat.|我有一只橘猫。|听开头的声音。dog 开头是辅音，orange 开头是元音，所以用 an。
k02.5|I see one *box*.|我看到一个盒子。|I see two *boxes*.|我看到两个盒子。|从一个变成两个，box 要用复数。结尾是 x，这里加 es。
k02.152|I have *three* books.|我有三本书。|This is my *third* book.|这是我的第三本书。|数量用 three，排在第几用 third。my 和 third 之间不用加 the。
k02.101|This is *my* hat.|这是我的帽子。|This is *your* hat.|这是你的帽子。|帽子的主人换了，hat 前面的词也跟着换。my 指我的，your 指你的。
k02.119|This is *Ben's* bag.|这是本的包。|This is *Anna's* bag.|这是安娜的包。|先找到主人的名字，再在名字后加 's。读的时候和名字连起来。
k03.0|I *play* outside every day.|我每天在外面玩。|Sam *plays* outside every day.|萨姆每天在外面玩。|说平常做的事，主语从 I 换成一个人的名字，play 后面要加 s。
k03.146|We *have* a rabbit.|我们有一只兔子。|She *has* a rabbit.|她有一只兔子。|we 后面用 have，换成 she 就用 has。
k03.118|*Do* you like apples?|你喜欢苹果吗？|*Does* he like apples?|他喜欢苹果吗？|问一个男孩的喜好时用 Does he，后面的 like 保持原形。
k03.150|I *like* bananas.|我喜欢香蕉。|I *want* a banana now.|我现在想要一根香蕉。|介绍喜好用 like，说明眼下想要什么用 want。
k04.147|I *can* draw a cat.|我会画猫。|I *can't* draw a horse.|我不会画马。|can 表示会，can't 表示不会。留心后面的 draw 一直不变。
k04.117|*Open* your book.|打开你的书。|*Don't open* your book yet.|先别打开你的书。|请人做事可以直接说动作。让人别做时，在动作前加 Don't。
k04.102|There *is* a desk here.|这里有一张课桌。|There *are* two desks here.|这里有两张课桌。|一张桌子用 there is，两张桌子用 there are。别漏掉 desks 末尾的 s。
k04.141|The ball is *under* the chair.|球在椅子下面。|The ball is *on* the chair.|球在椅子上面。|想象把球从椅子下面拿到椅面上。位置从 under 变成 on。
k05.1|The boy *is running*.|那个男孩正在跑步。|The boys *are running*.|那些男孩正在跑步。|一个人正在跑用 is running。换成几个人，running 不变，is 变成 are。
k05.136|*Who* is drawing?|谁正在画画？|*Where* is Mia drawing?|米娅正在哪里画画？|要知道是哪一个人就问 who，已经知道是米娅，想知道在哪儿就问 where。
k05.151|I can sing *and* dance.|我会唱歌也会跳舞。|I can sing *but* I can't dance.|我会唱歌，但我不会跳舞。|把两样都会的本领连起来用 and。后一句转了个弯，用 but。
k06.120|I'd like a *glass of milk*.|我想要一杯牛奶。|I'd like a *bottle of water*.|我想要一瓶水。|说一杯、一瓶时，用 glass 或 bottle 来数，of 后接饮料名称。
k06.148|We have *some* eggs.|我们有一些鸡蛋。|We don't have *any* eggs.|我们一个鸡蛋也没有。|普通肯定句里说「有一些」常用 some。和 don't 搭配，any 在这里表示一个也没有。
k06.149|How *many* apples do we need?|我们需要多少个苹果？|How *much* milk do we need?|我们需要多少牛奶？|苹果可以一个个数，用 many。问牛奶的量，用 much。
k07.103|We played a game *on* Friday.|我们周五玩了游戏。|We played a game *at* five.|我们五点玩了游戏。|说星期几用 on，说具体几点用 at。
k07.121|I *always* walk to school.|我总是走路上学。|I *never* walk to school.|我从不走路上学。|always 是每次都这样，never 是一次也没有。它们放在 walk 前面。
k07.2|We *go* to the park every week.|我们每周都去公园。|We *went* to the park yesterday.|我们昨天去了公园。|yesterday 把动作放到昨天。go 的过去式是 went。
k08.3|It *will* rain tomorrow.|明天会下雨。|It *won't* rain tomorrow.|明天不会下雨。|won't 是 will not 的缩写，后面仍然接 rain。
k08.138|I *am going to* swim.|我打算游泳。|We *are going to* swim.|我们打算游泳。|说打算做的事，going to 前面的词随人称变。I 用 am，we 用 are。
k08.104|We *should* take turns.|我们应该轮流来。|We *shouldn't* push.|我们不应该推人。|提建议可以说 should。劝对方别这么做时用 shouldn't。
k08.7|My kite is *big*.|我的风筝很大。|Your kite is *bigger* than mine.|你的风筝比我的大。|把两个风筝放在一起比，big 要双写 g 再加 er。
j01.100|*We* are in Class Two.|我们在二班。|Our teacher knows *us*.|老师认识我们。|说「我们在几班」时 we 是主语。老师认识谁，谁就在 knows 后面，用 us。
j01.145|My new classmate *is* tall.|我的新同学个子很高。|My new classmates *are* tall.|我的新同学们个子都很高。|看清 classmate 还是 classmates。前者说一人，后者说多人。
j01.116|*This* is my new classmate.|这是我的新同学。|*These* are my new classmates.|这些是我的新同学。|人就在身旁，一个用 this，多位用 these。后面的 is 和 are 也要配合。
j01.6|My sister is *a* student.|我姐姐是学生。|My brother is *an* artist.|我哥哥是画家。|介绍一个人的身份时，student 前用 a，artist 以元音开头，用 an。
j02.5|I found one *watch*.|我找到了一块手表。|I found two *watches*.|我找到了两块手表。|watch 以 ch 结尾，这里的复数要加 es。注意多读出一个音节。
j02.152|There are *four* lockers.|有四个柜子。|Mine is the *fourth* locker.|我的是第四个柜子。|说总数用 four，指出顺序用 fourth。序数词前面这里有 the。
j02.101|Is this *her* jacket?|这是她的外套吗？|Is this *his* jacket?|这是他的外套吗？|jacket 前面需要说明主人。她的用 her，他的用 his。
j02.119|That is my *friend's* desk.|那是我一位朋友的桌子。|That is my *friends'* room.|那是我的朋友们共用的房间。|一位朋友用 friend's。多位朋友的复数是 friends，后面只加一个撇号。两者听起来相同。
j03.0|I *study* after dinner.|我晚饭后学习。|My brother *studies* after dinner.|我哥哥晚饭后学习。|说一个人的习惯，study 末尾的 y 前面是辅音字母，改成 ies。
j03.146|My friends *have* lunch at school.|我的朋友们在学校吃午饭。|My best friend *has* lunch at home.|我最好的朋友在家吃午饭。|have lunch 表示吃午饭。friends 用 have，单数 friend 用 has。
j03.118|*Are* you on the team?|你是队员吗？|*Do* you play every day?|你每天都打球吗？|原句有 are，直接把它提到前面。原句是 You play ...，要借助 Do 来问。
j03.150|I *like playing* tennis.|我喜欢打网球。|I *want to play* tennis today.|我今天想打网球。|like playing 说平时的喜好。want 后面用 to 加动词，表达眼下的愿望。
j04.147|You *can* use this computer.|你可以用这台电脑。|You *can't* use it during the test.|考试时你不可以用它。|这里的 can 和 can't 说的是是否允许。during the test 限定了禁止使用的时间。
j04.117|*Turn* left at the gate.|到校门口左转。|*Don't turn* left at the gate.|到了校门口不要左转。|指路可以直接用动词。禁止做同一个动作时，在前面加 Don't。
j04.102|There *is* a lab upstairs.|楼上有一个实验室。|There *are* three labs upstairs.|楼上有三个实验室。|a lab 是单数，three labs 是复数。先看数量，再决定 is 还是 are。
j04.141|The gym is *next to* the hall.|体育馆紧挨着礼堂。|The gym is *opposite* the hall.|体育馆在礼堂对面。|next to 是挨着，opposite 指在对面。opposite 后可以直接接地点。
j05.1|Mia *is writing* a report now.|米娅现在正在写一份报告。|Mia and Dan *are writing* a report now.|米娅和丹现在正在合写一份报告。|用 and 连起两个不同的人时，进行时用 are 加 writing。write 末尾的 e 去掉再加 ing。
j05.136|*What* are you looking for?|你在找什么？|*Why* are you looking for it?|你为什么在找它？|问寻找的对象时用 what。问原因时用 why，it 仍放在 for 后。
j05.151|We need pens *and* paper.|我们需要笔和纸。|Do you want a pen *or* a pencil?|你想要钢笔还是铅笔？|两样都需要用 and。把两个选项交给对方选，用 or。
j06.120|One *piece* of cake is enough.|一块蛋糕就够了。|Two *pieces* of cake are enough.|两块蛋糕就够了。|在这组表达里，数量变了，piece 变复数。of 后面依然是 cake。
j06.148|We don't have *any* oranges.|我们一个橙子也没有。|Would you like *some* orange juice?|你想来点橙汁吗？|否定里说一个也没有用 any。主动请别人喝点东西，期望对方接受，常用 some。
j06.149|How *many* bottles did you buy?|你买了多少瓶？|How *much* did you pay?|你付了多少钱？|问瓶子数目用 many。直接问花了多少钱，用 How much did you pay?
j07.103|The match starts *at* noon.|比赛在中午开始。|The match starts *in* the afternoon.|比赛在下午开始。|noon 指一个时间点，用 at。泛指下午这个时段，用 in the afternoon。
j07.121|We *often* meet on Fridays.|我们经常在周五碰面。|We *hardly ever* meet on Fridays.|我们几乎从不在周五碰面。|often 表示频率高，hardly ever 表示频率极低，都是放在 meet 前。
j07.142|Let's pick *a* day for the game.|我们选一天比赛吧。|Is Friday *the* day we chose?|周五是我们选定的那一天吗？|还没有指定哪一天时用 a。后面有 we chose 限定是哪一天，改用 the。
j08.2|We *visited* the farm last week.|我们上周参观了农场。|We *didn't visit* the museum.|我们没去参观博物馆。|过去时否定句里，didn't 已经表示过去，后面把 visited 换回 visit。
j08.3|Our class *will go* by bus.|我们班将乘公交车去。|Our class *won't go* by train.|我们班不会乘火车去。|will 后用原形 go。否定时在 will 后加 not，常缩写成 won't。
j08.138|She *is going to* visit the zoo.|她打算去动物园。|They *are going to* visit the zoo.|他们打算去动物园。|打算做的事相同，变化的是主语。she 搭配 is，they 搭配 are。
j09.104|You *should* ask the coach.|你应该问问教练。|You *shouldn't* leave without asking.|你不应该不问一声就离开。|给出建议用 should，劝人避免某件事用 shouldn't。两者后面都接原形。
j09.143|You *mustn't* take the camera outside.|你不准把相机带出去。|You *don't have to* pay today.|你今天不必付款。|mustn't 表示规定禁止。don't have to 表示没有这个必要，愿意做仍然可以做。
j09.137|*What a* lovely photo!|多漂亮的一张照片啊！|*How* lovely the photo is!|这张照片多漂亮啊！|what a 后面是形容词加可数名词单数。how 后面直接说形容词，再交代谁怎么样。
j10.7|These shoes are *cheap*.|这双鞋很便宜。|Those shoes are *cheaper* than these.|那双鞋比这双便宜。|看见 than，先找正在比较的两样东西。cheap 的比较级直接加 er。
j10.107|This is *the best* bag in the shop.|这是店里最好的包。|This bag is *better* than that one.|这个包比那个好。|两只包比较用 better。从店里所有包中选出最好的那个，用 the best。
j10.122|The two shirts are *the same* size.|这两件衬衫的尺码相同。|This shirt is *as large as* that one.|这件衬衫和那件一样大。|size 是名词，前面用 the same。比较形容词 large 时，把它放在两个 as 中间。
j11.105|I enjoy *drawing* cartoons.|我喜欢画漫画。|I hope *to draw* a comic book.|我希望画一本漫画书。|enjoy 后面接动词的 -ing 形式。hope 后面接 to 加动词原形。
j11.106|We decided *to join* the music club.|我们决定加入音乐社。|We talked about *joining* the music club.|我们讨论了加入音乐社的事。|decide 后接 to join。about 是介词，后面把 join 变成 joining。
j11.123|I made the poster *myself*.|我自己做了海报。|We made the poster *ourselves*.|我们自己做了海报。|强调亲自动手时，让反身代词和主语对应。I 对应 myself，we 对应 ourselves。
j12.157|She is a *careful* writer.|她是一位细心的作者。|She writes *carefully*.|她写得很仔细。|说明 writer 是怎样的人用形容词。说明 writes 这个动作做得怎样用副词。
j12.158|Can I have *another* copy?|我能再拿一份吗？|Where are the *other* copies?|其余那些副本在哪里？|another 在这里是再拿一份，接单数 copy。the other copies 指已知范围内其余的几份。
j12.4|I *have finished* my part.|我已经完成了我的部分。|Ben *has finished* his part.|本已经完成了他的部分。|强调现在已经完成，用 have 或 has 加过去分词。Ben 是单数第三人称。
j12.139|We *sent* the report yesterday.|我们昨天交了报告。|We *have sent* the report twice so far.|到目前为止我们已经交过两次报告了。|yesterday 属于结束的时间段。so far 统计到现在为止的经历，这里用现在完成时。
j13.8|I *was waiting* when you called.|你来电话时，我正在等。|We *were waiting* when you called.|你来电话时，我们正在等。|来电话是那一刻发生的事。说当时正在等，主语 I 用 was，we 用 were。
j13.10|If the game *stops*, we will leave.|如果比赛暂停，我们就走。|The game *will stop* if it rains.|如果下雨，比赛就会暂停。|if 后面讲可能发生的条件，用一般现在时。结果用 will 加动词原形，调换顺序也一样。
j13.124|I *used to walk* to school.|我以前常走路上学。|I *am used to walking* to school now.|我现在习惯走路上学了。|used to walk 表示过去经常这样做。am used to 后的 to 是介词，接 walking 表示现在已经习惯。
j13.127|You saw the box, *didn't you*?|你看见盒子了，对吗？|You didn't see the box, *did you*?|你没看见盒子，对吗？|前面肯定，后面用否定来求证。前面已经有 didn't，后面用 did you。
j14.9|Students *made* the model.|学生们做了这个模型。|The model *was made* by students.|这个模型是学生们做的。|把模型放在句首先说时，它是被制作的对象。这里用 was 加过去分词 made。
j14.11|This is the girl *who* designed the bridge.|这就是设计这座桥的女孩。|This is the bridge *which* won the prize.|这就是获奖的桥。|先看关系词前面指人还是物。这里 girl 对应 who，bridge 对应 which。两处也可以用 that。
j14.111|*Although* it was old, it worked well.|尽管它旧了，它依然很好用。|*Because* it was old, we handled it with care.|因为它旧了，我们小心地拿着它。|although 表示后面的结果和预期不同。because 说明这么做的原因。
j15.140|We moved inside *because* it was cold.|我们因为天冷搬进了室内。|It was cold, *so* we moved inside.|天气冷，所以我们搬进了室内。|because 引出原因，so 引出结果。这里选其中一个就能连接两部分。
j15.126|It was *so* cold that we went inside.|太冷了，我们就进屋了。|It was *such a* cold day that we went inside.|那天实在太冷，我们就进屋了。|so 直接修饰 cold。加上可数名词 day 后，这里要说 such a cold day。
j15.108|Where *is the office*?|办公室在哪里？|Could you tell me where *the office is*?|能告诉我办公室在哪里吗？|直接问时 is 在主语前。放进 Could you tell me 后，先说 the office，再说 is。
j15.144|I know *that* the talk is free.|我知道讲座免费。|I wonder *whether* the talk is free.|我想知道讲座是否免费。|确定的内容可以用 that 引出。如果问的是「是否」，可以用 whether 或 if。
j16.125|She *has been working* on the robot all week.|她整个星期一直在研究机器人。|They *have been working* on it all week.|他们整个星期一直在研究它。|强调一段时间内持续做某事，用 have 或 has 接 been 和动词的 -ing 形式。
j16.109|When I arrived, they *had left*.|我到的时候，他们已经走了。|When I arrived, they *left*.|我到的时候，他们才离开。|had left 把离开推到到达之前。两个动词都用一般过去时，第二句表示我到时他们才走。
j16.110|If I *had* more time, I would build a robot.|要是现在有更多时间，我就会做个机器人。|If I *have* more time tomorrow, I will build a robot.|如果明天有更多时间，我就会做个机器人。|设想眼下不符合现实的情形，用过去式搭配 would。明天仍有可能，用现在时搭配 will。
s01.4|Our club *has held* three reunions so far.|到目前为止，我们社团已经举办了三次聚会。|Our clubs *have held* three reunions so far.|到目前为止，我们几个社团已经举办了三次聚会。|留意主语是单数 club 还是复数 clubs。hold 的过去分词是 held。
s01.139|I *met* her at the reunion last year.|我去年在聚会上见过她。|I *have met* her twice since then.|从那以后我又见过她两次。|last year 把会面定位在过去。since then 把一段时间从那时连到现在。
s01.8|The guests *were talking* when the lights went out.|灯灭时客人们正在聊天。|The guests *started talking* when the lights went out.|灯灭时，客人们才开始聊天。|过去进行时把聊天当作背景。started talking 把开始聊天放在灯灭的那一刻。
s02.10|If the museum *opens* early, we'll go first.|如果博物馆提早开门，我们就先去。|The museum *will open* early if the guide arrives on time.|如果讲解员准时到达，博物馆就会提早开门。|博物馆开门在前一句里是条件，在后一句里是结果。看清 if 管到哪里。
s02.9|The hall *was built* in spring.|礼堂建于春天。|The towers *were built* in winter.|这些塔楼建于冬天。|讲已经建成的东西时，用 was 或 were 加过去分词 built。看接受动作的名词是单数还是复数。
s02.11|This is the house *where* we met.|这就是我们当时见面的房子。|This is the house *that* we restored.|这就是我们修复的房子。|we met 本身完整，需要地点，用 where。restored 缺少被修复的对象，可以用 that 或 which。
s03.111|*Although* it rained, we kept going.|虽然下雨了，我们还是继续前进。|*Despite* the rain, we kept going.|尽管下着雨，我们还是继续前进。|although 后面可直接接 it rained 这个句子。despite 后面这里接名词短语 the rain。
s03.140|We stayed inside *because* the path was wet.|我们留在屋里，因为小路很湿。|We stayed inside *because of* the wet path.|因为小路湿滑，我们留在屋里。|because 后接完整的原因从句。改成名词短语时，用 because of 来连接。
s03.126|The river rose *so* quickly that we turned back.|河水涨得太快，我们只好折返。|It was *such a* sudden rise that we turned back.|水位涨得太突然，我们只好折返。|quickly 是副词，所以用 so。rise 在第二句中是一个可数名词，所以用 such a。
s04.108|When *will the interview start*?|采访什么时候开始？|Do you know when *the interview will start*?|你知道采访什么时候开始吗？|外层问题已经有 Do you know，里面用主语加 will 和动词的顺序。
s04.144|She asked *whether* the editor had called.|她问编辑是否打过电话。|She asked *why* the editor had called.|她问编辑为什么打来电话。|whether 问事情有没有发生。why 问的是原因，同时默认已经打过电话。
s04.125|The reporter *has been interviewing* students all morning.|记者整个上午都在采访学生。|The reporter *has interviewed* six students so far.|记者到目前为止已经采访了六名学生。|强调还在持续的过程，可用完成进行时。数一数已完成的采访人数，用完成时更合适。
s04.109|She said the paper *had printed* her story.|她说报纸此前已经刊登了她的故事。|She said the paper *would print* her story.|她说报纸随后会刊登她的故事。|把说话的时刻当作参照。刊登更早发生用 had printed，当时还在将来用 would print。
s05.110|If I *were* the curator, I would move this painting.|假如我是策展人，我会移动这幅画。|If I *am* chosen tomorrow, I will move this painting.|如果我明天被选中，我就会移动这幅画。|设想自己是策展人，正式表达常用 were。明天是否选中仍有可能，用 am chosen。
s05.132|Mia, *who* designed the poster, is here.|设计海报的米娅来了。|The poster, *which* Mia designed, is here.|米娅设计的那张海报就在这里。|逗号里的内容是补充说明。补充说明人用 who，指物用 which，这里不用 that。
s05.153|The artist *whose* work we saw is here.|我们看过其作品的那位艺术家来了。|The artist *whom* we invited is here.|我们邀请的那位艺术家来了。|whose work 表示「这位艺术家的作品」。invited 后缺宾语，正式语体可用 whom。
s05.131|We had the artist *sign* the prints.|我们请艺术家给版画签名。|We had the prints *signed*.|我们请人给版画签了名。|have 后如果先提做事的人，就接动词原形。如果先提接受动作的东西，就接过去分词。
s06.133|By Friday, we *will have finished* the tests.|到周五，我们将已经完成测试。|At noon on Friday, we *will be running* the tests.|周五中午，我们将正在做测试。|by 指向一个截止点，关注到时完成了什么。at noon 指向一个时刻，关注到时正在做什么。
s06.129|They *must have taken* the earlier train.|他们肯定坐了更早那班火车。|They *might have taken* the earlier train.|他们可能坐了更早那班火车。|两句都在推测过去。must 表示根据线索非常有把握，might 留下其他可能。
s06.113|If they *had checked* the map, they would have found us.|要是他们当时查过地图，就能找到我们了。|They *would have checked* the map if we had asked.|如果我们当时提出要求，他们就会查地图了。|与实际过去相反的设想，if 条件里用 had 加过去分词，设想的结果用 would have 加过去分词。
s07.130|I wish I *could play* today.|我真希望今天能上场。|I wish I *had played* yesterday.|我真希望昨天上过场。|could play 指现在缺少机会或能力。回头遗憾昨天没有上场，用 had played。
s07.128|If I had rested, I *would have played* better yesterday.|如果当时休息过，我昨天就会打得更好。|If I had rested, I *would feel* better now.|如果当时休息过，我现在就会好受些。|两个条件都指过去。结果如果落在昨天，用 would have 加过去分词。结果在现在，用 would 加原形。
s07.159|The player *holding* the cup is our captain.|捧着奖杯的队员是我们的队长。|The cup *held by* our captain is silver.|我们队长捧着的奖杯是银色的。|队员主动拿着奖杯，用 holding。奖杯是被拿着的，用过去分词 held，by 引出队长。
s07.114|*Watching* the replay, I spotted the mistake.|看回放时，我发现了那个错误。|*Having watched* the replay, I wrote the report.|看完回放后，我写了报告。|watching 可以表示两个动作同时进行。having watched 突出看回放先完成，随后才动笔。
s08.155|The question is *whether* we need more seats.|问题是我们是否需要更多座位。|The question is *where* we can put more seats.|问题是我们能把更多座位放在哪里。|is 后面的句子说明问题的内容。whether 要的是肯定或否定，where 要的是位置。
s08.154|*What* we need is more time.|我们需要的是更多时间。|*That* we need more time is clear.|我们需要更多时间，这一点很清楚。|第一句 need 后缺少宾语，what 兼任该成分。第二句 we need more time 已完整，用 that 引出这件事。
s08.156|The news *that* the library would reopen spread fast.|图书馆将重新开放的消息传得很快。|The question *whether* it would reopen remained unanswered.|它是否会重新开放这个问题仍然没有答案。|news 后是已给出的消息内容，使用 that。question 后是尚未确定的两种可能，用 whether。
s09.115|It was *the coach* who suggested the change.|提出这项改动的正是教练。|It was *on Friday* that the coach suggested the change.|教练正是在周五提出了这项改动。|把想突出的成分放在 It was 后面。突出人可以接 who，突出时间接 that。
s09.112|We *had never seen* such a long line.|我们从没有见过这么长的队。|Never *had we seen* such a long line.|我们从未见过这么长的队。|把否定副词 Never 移到开头，助动词 had 也要移到主语 we 的前面。
s09.134|Although *he was young*, he led the team.|用 although 说「虽然他很年轻，他却领导了团队」。|Young as *he was*, he led the team.|用 as 倒装表达「尽管他很年轻，他仍领导了团队」。|用 although 时保留正常语序。换成让步结构 as 时，把强调的形容词 young 放到句首。
s09.135|The editor suggested that he *check* the figures.|编辑建议他核对数据。|The report shows that he *checks* the figures daily.|报告显示他每天都核对数据。|suggest 在这里提出建议，从句可用原形 check。shows 引出日常事实，he 后用 checks。
a01.100|*They* run our sales team.|他们负责我们的销售团队。|I work with *them*.|我和他们共事。|放在 run 前做主语用 they。介词 with 后要用宾格 them。
a01.145|I *am* your contact here.|我是您在这里的联系人。|My colleague *is* your contact here.|我的同事是您在这里的联系人。|自我介绍时 I 配 am。介绍一位同事时，单数名词后配 is。
a01.116|*This* is our latest sample.|这是我们的最新样品。|*These* are our latest samples.|这些是我们的最新样品。|递上一件样品可以说 This is。展示多件就换成 These are，名词也要用复数。
a01.6|I'm *a* sales manager.|我是一名销售经理。|I'm *an* engineer.|我是一名工程师。|介绍职业时看紧跟在冠词后的第一个音。sales 开头是辅音，engineer 开头是元音。
a02.5|I need one *key card*.|我需要一张房卡。|I need two *key cards*.|我需要两张房卡。|key card 作为一组表示房卡。变复数时在最后的 card 上加 s。
a02.152|We booked *two* rooms.|我们订了两间房。|Our room is on the *second* floor.|我们的房间在二楼。|房间数量用 two。楼层的顺序用 second，表示在几楼可以说 on the second floor。
a02.101|Is this *your* suitcase?|这是您的行李箱吗？|Is this suitcase *yours*?|这个行李箱是您的吗？|your 后面紧跟名词。句末不再重复 suitcase，用可以独立出现的 yours。
a02.119|This is *my guest's* passport.|这是我那位客人的护照。|These are *my guests'* passports.|这些是我几位客人的护照。|看一位还是多位客人。单数 guest 后面加 's，复数 guests 后面只加撇号。
a03.0|I *take* the train to work.|我坐火车上班。|My colleague *takes* the train to work.|我的同事坐火车上班。|说固定的通勤方式，用一般现在时。一位同事作主语时，take 末尾加 s。
a03.146|They *have* a flexible schedule.|他们的工作时间灵活。|Our driver *has* a flexible schedule.|我们的司机工作时间灵活。|主语是 they 时用 have。改成一位司机时，用 has。
a03.118|*Do* you work from home?|你在家办公吗？|*Does* your partner work from home?|你的伴侣在家办公吗？|把一般现在时的陈述改成问题。you 用 do，your partner 用 does，后面都保留 work。
a03.150|I *like working* from home.|我喜欢在家办公。|I *want to work* from home tomorrow.|我明天想在家办公。|介绍日常偏好可以说 like working。说这次具体的意愿用 want to work。
a04.147|You *can* walk to the terminal.|你可以走到航站楼。|You *can't* walk through this gate.|你不能步行穿过这道门。|can 表示有这样的选择。can't 表示这条路行不通，听时留心后半句的限制。
a04.117|*Take* the first exit.|从第一个出口出去。|*Don't take* the first exit.|不要从第一个出口出去。|简短指路用原形 take。提醒对方避开某个出口，用 Don't take。
a04.102|There *is* a bus stop nearby.|附近有一个公交车站。|There *are* two bus stops nearby.|附近有两个公交车站。|介绍附近有什么，可以用 there is 或 there are。先数清站点数量。
a04.141|The bank is *between* two hotels.|银行在两家酒店之间。|The bank is *behind* the hotel.|银行在酒店后面。|between 将地点放在两者之间，behind 将地点放在某个参照物的后面。
a05.1|I'm *calling* about an order.|我这次来电是想问一笔订单。|I *call* this number every week.|我每周都拨打这个号码。|正在通话时可用 I'm calling about 加来意。说每周的习惯，直接说 I call。
a05.136|*Who* is calling, please?|请问是哪位来电？|*What* is the call about, please?|请问来电是为了什么事？|who 问来电人身份。问来电事由可用 What ... about，别漏掉句尾的 about。
a05.151|I can call now *or* send an email later.|我可以现在打电话，或者稍后发邮件。|I can call now *and* send an email later.|我可以现在打电话，稍后再发邮件。|or 提供两个可选方案。and 表示两件事都会做，向客户确认时注意这一处差别。
a06.120|I'd like two *cups of coffee*.|我想要两杯咖啡。|I'd like two *bottles of water*.|我想要两瓶水。|按容器点饮料，two 后把容器名改成复数。of 后用 coffee 或 water。
a06.148|Could we have *some* water?|能给我们来点水吗？|We don't need *any* ice.|我们一点冰都不需要。|希望对方提供一点东西，礼貌请求中常用 some。否定里的 any 表示一点也不。
a06.149|How *much* is the lunch set?|午餐套餐多少钱？|How *many* lunch sets do we need?|我们需要几份午餐套餐？|问价钱用 How much。问套餐份数用 How many，后面接复数 lunch sets。
a07.103|Let's meet *on* Monday.|我们周一见吧。|Let's meet *at* noon.|我们中午十二点见吧。|星期几前用 on，具体时刻前用 at。连起来可以说 at noon on Monday。
a07.121|We *usually* meet online.|我们通常在线开会。|We *rarely* meet online.|我们很少在线开会。|usually 和 rarely 可以放在 meet 前。一个指通常如此，一个指很少如此。
a07.142|Can we book *a* meeting room?|我们能订一间会议室吗？|Is *the* meeting room we booked upstairs?|我们订的那间会议室在楼上吗？|还没指定哪一间时用 a。we booked 指明了是我们订过的那间，所以用 the。
a08.2|I *flew* to Madrid yesterday.|我昨天飞到了马德里。|I didn't *fly* to Madrid yesterday.|我昨天没有飞到马德里。|fly 的过去式是 flew。否定句里有 didn't 表示过去，后面的动词要变回 fly。
a08.3|The train *will leave* on time.|火车将准点发车。|The train *won't leave* until noon.|火车到中午才会发车。|won't 是 will not 的缩写。won't leave until noon 的意思是中午之前不会开车。
a08.138|We *are going to* stay overnight.|我们打算住一晚。|Our guide *is going to* stay overnight.|我们的向导打算住一晚。|同样是打算住一晚，we 和 our guide 分别搭配 are 和 is。
a09.104|You *should* check the lease.|你应该看一下租约。|You *must* sign the lease before moving in.|入住前你必须签租约。|should 给出建议。must 说的是一定要做的事，确认租房要求时要分清。
a09.143|You *mustn't* park here.|这里禁止停车。|You *don't have to* pay for parking.|你不必支付停车费。|禁止停车用 mustn't。无需付费则用 don't have to，含义是没有这项义务。
a09.7|The studio is *smaller* than the loft.|单间比阁楼公寓小。|The loft is *larger* than the studio.|阁楼公寓比单间大。|small 直接加 er。large 已经以 e 结尾，只需加 r。比较方向也会随主语改变。
a09.107|This apartment is *cheaper* than that one.|这套公寓比那套便宜。|This is *the cheapest* apartment in the building.|这是整栋楼里最便宜的公寓。|比较两套用 cheaper。选出整栋楼里最便宜的一套，用 the cheapest。
a10.105|I enjoy *solving* problems.|我喜欢解决问题。|I plan *to solve* this problem today.|我打算今天解决这个问题。|面试中说喜欢做的事可用 enjoy 加 -ing。说计划时用 plan to 加原形。
a10.106|I decided *to apply* for the role.|我决定申请这个职位。|I thought about *applying* for the role.|我考虑过申请这个职位。|decide 后面接不定式。think about 里的 about 是介词，后面用 applying。
a10.157|I'm a *quick* learner.|我学东西很快。|I learn *quickly*.|我学得很快。|第一句描述 learner 这个人，用形容词 quick。第二句修饰动作 learn，用副词 quickly。
a10.4|I *have managed* a small team before.|我以前管理过一个小团队。|She *has managed* a small team before.|她以前管理过一个小团队。|说截至现在的工作经历，可以用现在完成时。I 用 have，she 用 has。
a11.139|The bag *arrived* last night.|包昨晚到了。|The bag *has just arrived*.|包刚刚送到。|last night 是明确结束的过去时间。has just arrived 强调眼下的新情况。
a11.8|We *were checking* the boxes when the driver called.|司机打来电话时，我们正在检查箱子。|We *started checking* the boxes when the driver called.|司机打来电话时，我们才开始检查箱子。|were checking 说明接电话时检查已在进行。started checking 说明那时才开始。
a11.10|If the driver *calls*, I'll explain.|如果司机来电，我会解释。|The driver *will call* if the address is unclear.|如果地址不清楚，司机会来电。|在 if 引导的条件里用 calls。如果司机来电是将发生的结果，就用 will call。
a11.9|The hotel *sent* my bag upstairs.|酒店把我的包送上了楼。|My bag *was sent* upstairs.|我的包被送上了楼。|第一句先说酒店做了什么。第二句先说包发生了什么，用 was 加过去分词 sent。
a12.11|This is the model *that* we recommend.|这就是我们推荐的型号。|This is the factory *where* we test it.|这就是我们测试它的工厂。|recommend 缺少宾语，that 代替型号。we test it 已经完整，where 补充测试地点。
a12.111|*Although* the price rose, sales grew.|虽然价格上涨了，销量还是增长了。|*Despite* the price increase, sales grew.|尽管涨价，销量还是增长了。|although 后面接完整的 the price rose。despite 后面可以直接跟名词短语 the price increase。
a12.140|The price rose *because* costs increased.|价格上涨是因为成本增加了。|Costs increased, *so* the price rose.|成本增加，所以价格上涨了。|客户问原因时可以先讲结果，再用 because 解释。先讲原因时，用 so 引出结果。
a13.108|When *can you ship* the samples?|你们什么时候能发出样品？|Could you tell me when *you can ship* the samples?|能告诉我你们什么时候能发出样品吗？|直接提问把 can 放在 you 前。改成礼貌的间接问句，里面用 you can ship。
a13.144|She asked *if* the order was ready.|她问订单是否已备好。|She confirmed *that* the order was ready.|她确认订单已备好。|asked if 转达尚未确定的问题。confirmed that 转达已经给出的确认。
a13.109|He said he *had sent* the invoice.|他说他已经把发票发出了。|He said he *would send* the invoice.|他说他会把发票发出去。|had sent 说明在他开口之前就发了。would send 表示他当时说的是之后的安排。
e01.500|Es un *carro*.|这是一辆车。|Es *caro*.|它很贵。|在两个元音之间，carro 的 rr 是多次颤动的音，caro 的单写 r 通常轻弹一次。先对照拼写，再连听两句。
e01.501|Yo *hablo* español.|我说西班牙语。|Ella *habló* ayer.|她昨天发言了。|hablo 重音在第一个音节，habló 重音在最后一个音节。一个重音符号会改变人称和时态。
e01.502|Tengo *un* libro.|我有一本书。|Tengo *una* mesa.|我有一张桌子。|libro 是阳性名词，用 un。mesa 是阴性名词，用 una。
e02.503|Tengo un *lápiz*.|我有一支铅笔。|Tengo dos *lápices*.|我有两支铅笔。|以 z 结尾的 lápiz 变复数时，将 z 改成 c，再加 es。重音符号保留。
e02.504|Hay *un* libro en la mochila.|书包里有一本书。|*El* libro de mi mochila es azul.|我书包里的那本书是蓝色的。|第一次引入一本书用 un。指出特定的那本时用 el，这里位于句首。
e02.505|*Yo* llevo la mochila.|我来背书包。|*Tú* llevas los libros.|你来拿书。|强调分工时可以保留主语代词。平常只说 llevo 或 llevas，动词结尾也能提示是谁。
e03.506|Yo *soy* de Perú.|我来自秘鲁。|Nosotros *somos* de Perú.|我们来自秘鲁。|介绍来自哪里用 ser 加 de。yo 对应 soy，nosotros 对应 somos。
e03.507|Pablo es *alto*.|巴勃罗个子高。|Laura es *alta*.|劳拉个子高。|形容词要和描述的人配合。这里用 alto 描述 Pablo，用 alta 描述 Laura。
e03.508|*Soy* de aquí.|我是本地人。|*No soy* de aquí.|我不是本地人。|把 no 放在变位动词 soy 前，整句就变成了否定。
e04.509|Yo *estoy* en la plaza.|我在广场上。|Mis amigos *están* en la plaza.|我的朋友们在广场上。|说人在哪里用 estar。第一人称单数用 estoy，第三人称复数用 están。
e04.510|El café *es* de Colombia.|咖啡来自哥伦比亚。|El café *está* frío.|咖啡现在凉了。|说来源用 ser de。说咖啡此刻的温度用 estar。
e04.511|*Hay* una farmacia aquí.|这里有一家药店。|La farmacia *está* aquí.|那家药店就在这里。|先说明有没有，用 hay。已经知道是哪一家，再说具体位置，用 está。
e05.512|Yo *trabajo* en casa.|我在家工作。|Mi padre *trabaja* en casa.|我父亲在家工作。|trabajar 去掉 ar。主语是 yo 加 o，说一个人的时候加 a。
e05.513|Nosotros *comemos* a las dos.|我们两点吃饭。|Nosotros *vivimos* cerca de aquí.|我们住在这附近。|看原形结尾。comer 的我们形式用 emos，vivir 的我们形式用 imos。
e05.514|¿*Dónde* trabajas?|你在哪里工作？|¿*Cuándo* trabajas?|你什么时候工作？|dónde 问地点，cuándo 问时间。作疑问词时，两者都要写重音符号。
e06.515|Esta es *mi* hermana.|这是我的姐姐。|Estas son *mis* hermanas.|这些是我的姐妹。|西语的 mi 和 mis 要配合后面的人或物。妹妹或姐姐有多位时用 mis。
e06.516|*Esta* casa es nueva.|这栋房子是新的。|*Esa* casa es nueva.|那栋房子是新的。|casa 是阴性单数。说靠近自己的这栋用 esta，指对方那边的那栋用 esa。
e06.517|Voy *al* mercado.|我去市场。|Vengo *del* mercado.|我从市场回来。|去某处用 a，来自某处用 de。遇到 el，分别合成 al 和 del。
e06.518|Yo *voy* a casa.|我回家去。|Mis padres *van* a casa.|我父母回家去。|ir 的现在时变化不规则。说自己去用 voy，说他们去用 van。
e07.519|Hay *quince* plazas.|有十五个座位。|Hay *cincuenta* plazas.|有五十个座位。|quince 是十五，cincuenta 是五十。听清音节，尤其注意较长的 cincuenta。
e07.520|Tengo *hambre*.|我饿了。|Tengo *sed*.|我渴了。|这两种感觉都可以用 tener 加名词表达。hambre 是饥饿，sed 是口渴。
e07.521|*Es* la una.|现在一点。|*Son* las dos.|现在两点。|一点钟用单数 es la una，说两点、三点等一般用复数 son las 加数字。
e08.522|Yo *quiero* una sopa.|我想要一份汤。|Nosotros *queremos* una sopa.|我们想要一份汤。|querer 在 quiero 里词根的 e 变成 ie。说 nosotros queremos 时，词根仍然是 e。
e08.523|El café está *muy* caliente.|咖啡非常烫。|Hay *mucho* café.|咖啡很多。|修饰形容词 caliente 用 muy。表示咖啡的量大，用 mucho 配合阳性名词 café。
e08.524|Quiero café *con* leche.|我想喝加奶的咖啡。|Quiero café *sin* leche.|我想喝不加奶的咖啡。|点餐时用 con 表示加上什么，sin 表示不加什么。注意听这两个短词。
e09.525|No veo *nada*.|我什么也看不见。|No veo a *nadie*.|我谁也看不见。|nada 指没有东西，nadie 指没有人。看见的对象是人时，注意这里多了 a。
e09.526|Yo *voy a ver* una película.|我打算看一部电影。|Mis amigos *van a ver* una película.|朋友们打算看一部电影。|说将要进行的安排，ir 根据人称变成 voy 或 van，a 后面的 ver 保持原形。
e09.527|Me *gusta* esta película.|我喜欢这部电影。|Me *gustan* estas películas.|我喜欢这些电影。|说喜欢时，动词跟着被喜欢的东西变。一部 película 用 gusta，多部 películas 用 gustan。
e10.528|Yo *me* levanto a las siete.|我七点起床。|Tú *te* levantas a las siete.|你七点起床。|levantarse 表示起床。主语从 yo 变成 tú 时，前面的 me 也变成 te。
e10.529|Estoy *comiendo* ahora.|我现在正在吃饭。|Estoy *trabajando* ahora.|我现在正在工作。|estar 后加副动词表示正在进行。comer 变成 comiendo，trabajar 变成 trabajando。
e10.530|Camino *por* el parque.|我在公园里走。|Este café es *para* mi hermana.|这杯咖啡是给我姐姐的。|por 可以标出经过的地方。para 在这里标出接受东西的人。
e11.531|*Sé* hablar español.|我会说西班牙语。|*Conozco* a la profesora.|我认识那位女老师。|学会某种技能用 saber 加原形。认识某个人用 conocer，具体的人前面用 a。
e11.532|Veo *el* autobús.|我看见那辆公交车。|Veo *al* conductor.|我看见那位司机。|看见具体的人，前面通常用 a。a 和 el 合成 al，普通物品这里不用 a。
e11.533|¿El billete? *Lo* tengo aquí.|票吗？我把它带在这儿了。|¿La llave? *La* tengo aquí.|钥匙吗？我把它带在这儿了。|billete 是阳性，用 lo 代替。llave 是阴性，用 la。把代词放在 tengo 前。
e12.534|*Le* doy un regalo a mi abuelo.|我送外公一份礼物。|*Les* doy un regalo a mis abuelos.|我送外公外婆一份礼物。|le 表示给一个人，les 表示给多个人。礼物仍然只有一份。
e12.535|¿El libro? Se *lo* doy a Ana.|那本书吗？我把它给安娜。|¿La carta? Se *la* doy a Ana.|那封信吗？我把它给安娜。|le 遇到 lo 或 la 要变成 se。后一个代词配合被送出的东西，分别指 libro 和 carta。
e12.536|Esta tienda es *más barata que* la otra.|这家店比另一家便宜。|Esta tienda es *la más barata* del barrio.|这家店是街区里最便宜的。|比较两家用 más ... que。从一片区域里选最便宜的一家，用 la más barata。
e13.537|*Abre* la puerta, por favor.|请把门打开。|*Cierra* la puerta, por favor.|请把门关上。|向熟人发出肯定指令时，abrir 对应 abre，cerrar 对应 cierra。别忘了词根里的 ie。
e13.538|Ya *he terminado* el libro.|我已经读完这本书了。|¿Ya *has terminado* el libro?|你已经读完这本书了吗？|完成时前面的 haber 要随人称变化。说自己是 he，问你用 has，terminado 不变。
e13.539|Ayer *compré* un libro.|昨天我买了一本书。|Ayer Ana *compró* un libro.|昨天安娜买了一本书。|简单过去时里，规则的 ar 动词第一人称单数以 é 结尾，第三人称单数以 ó 结尾。
e14.540|El sábado *fui* al puerto.|周六我去了港口。|El sábado *fuimos* al puerto.|周六我们去了港口。|说过去去过某地，ir 的形式会发生变化。我去了用 fui，我们去了用 fuimos。
e14.541|De niño *vivía* cerca del mar.|小时候我住在海边。|De niños *vivíamos* cerca del mar.|小时候我们住在海边。|描述当时持续的生活背景，可以用过去未完成时。注意 vivíamos 中 í 上的重音。
e14.542|Cuando llegué, Ana *cocinaba*.|我到时安娜正在做饭。|Cuando llegué, Ana *empezó a cocinar*.|我到时安娜才开始做饭。|cocinaba 把做饭当成当时的背景。empezó 说的是我到达时新发生的动作。
e15.543|¿Hay *alguien* en la tienda?|商店里有人吗？|No hay *nadie* en la tienda.|商店里一个人都没有。|询问是否有人时通常用 alguien。否定句中说没有人，用 no hay nadie。
e15.544|Es una guía *clara*.|她是个讲解清楚的导游。|La guía explica todo *claramente*.|导游把一切都解释得很清楚。|clara 修饰阴性名词 guía。修饰解释这个动作时，用阴性形式 clara 加 mente。
e15.545|Este es el barrio *donde* vivo.|这是我居住的街区。|Este es el barrio *que* conozco bien.|这是我很熟悉的街区。|描述居住地点可以用 donde。conozco 缺少认识的对象，用 que 代替前面提到的街区。
e16.546|*Acabo de* tocar la guitarra.|我刚刚弹完吉他。|*Vuelvo a* tocar la guitarra.|我又开始弹吉他了。|acabar de 加动词原形说刚刚做完。volver a 加动词原形说再次做。
e16.547|Estudio español *desde* enero.|我从一月开始学西班牙语。|Estudio español *desde hace* dos meses.|我学西班牙语已经两个月了。|desde 后面可接起点。说到现在为止持续了多久，时长前用 desde hace。
e16.548|Aquí se *vende* pan.|这里卖面包。|Aquí se *venden* libros.|这里卖书。|这种用 se 的表达里，pan 是单数，用 vende。libros 是复数，动词也要变成 venden。
e17.549|Mañana *saldré* temprano.|明天我会早点出发。|Mañana *saldremos* temprano.|明天我们会早点出发。|salir 的简单将来时用词干 saldr，第一人称单数加 é，复数加 emos。
e17.550|Si *hace* sol, iremos al parque.|如果天气晴朗，我们就去公园。|Mañana *hará* sol.|明天将会天晴。|说未来可能成立的条件，si 后用现在时 hace。直接预报将来的天气，用 hará。
e17.551|Yo *iré* en tren mañana.|我明天将坐火车去。|En tu lugar, yo *iría* en tren.|要是我处在你的情况，我会坐火车去。|iré 是将来安排。用 En tu lugar 提建议时，可以搭配条件式 iría。
e18.552|Cuando llegué, ella ya *había salido*.|我到时她已经出去了。|Cuando llegué, ellos ya *habían salido*.|我到时他们已经出去了。|离开比到达更早发生，用过去完成时。ella 用 había，ellos 用 habían，salido 不变。
e18.553|Ana dice *que* viene mañana.|安娜说她明天来。|Ana pregunta *si* vienes mañana.|安娜问你明天来不来。|转述一件事可以用 dice que。转述需要回答是或否的问题用 pregunta si。
e18.554|*Como* llovía, no salimos.|因为当时下雨，我们没有出门。|*Aunque* llovía, salimos.|虽然当时下雨，我们还是出门了。|句首的 como 在这里交代理由。aunque 表示结果出乎预料，意思是「虽然」。
e19.555|Mi amigo *habla* con Ana.|我的朋友在和安娜说话。|Quiero que mi amigo *hable* con Ana.|我希望我的朋友和安娜谈谈。|陈述事实用 habla。希望另一个人去做某件事，quiero que 后面用虚拟式 hable。
e19.556|Sé que *vienes* mañana.|我知道你明天来。|Espero que *vengas* mañana.|我希望你明天来。|sé que 引出确信的事。希望对方来用 espero que，venir 的 tú 形式在这里变成 vengas。
e19.557|Es cierto que Ana *estudia*.|安娜在学习，这是事实。|Es importante que Ana *estudie*.|安娜学习这件事很重要。|es cierto que 陈述事实，es importante que 表示评价，后者在这里搭配虚拟式。
e20.558|*Entra* por aquí.|从这里进来。|*No entres* por aquí.|不要从这里进来。|对 tú 说肯定指令时用 entra，否定指令用 no 加现在虚拟式 entres。
e20.559|Cuando *llegas*, siempre llamas.|你每次到了总会打电话。|Cuando *llegues*, llámame.|等你到了，给我打电话。|说反复发生的习惯用 llegas。说未来还没发生的那次到达，cuando 后用 llegues。
e20.560|Creo que *es* posible.|我认为这有可能。|No creo que *sea* posible.|我觉得这不太可能。|这组例子里，肯定的 creo que 接陈述式 es，否定的 no creo que 接虚拟式 sea。`.split('\n').map(parse)
  const byKey=new Map(items.map(m=>[m.id,m]))
  const list=units=>units.flatMap(u=>u.lessons.map(n=>byKey.get(key(u.id,n))).filter(Boolean))
  function tasks() {
    const out={}
    for (const {unit,lines} of items)
      for (const t of lines) out[t.src]=[t.text,...cast[unit[0]]]
    return out
  }
  return {key,items,byKey,list,tasks}
})()
if (typeof module!=='undefined') module.exports=PairBook
