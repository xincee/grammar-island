// Phrases below are short, verbatim passages of the existing learner dialogues.
// Their translations describe the sense in that scene. Keep alternate contexts separate.
const WordCards = (() => {
  const supplements = {
    k01:'Is this your ball|这是你的球吗;Thank you|谢谢你;Is he your friend|他是你的朋友吗;We all like him|我们都喜欢他;It’s sunny today|今天是晴天',
    k02:'Is this hat yours|这顶帽子是你的吗;Look at|看一看;big teeth|大牙齿',
    k03:'I love bananas|我爱吃香蕉;I don’t like them|我不喜欢它们;I want to eat|我想吃',
    k04:'Where is my eraser|我的橡皮在哪里;pencil box|铅笔盒;There are two pencils|有两支铅笔',
    k05:'Can you see me|你能看见我吗;Where are you|你在哪里;in the kitchen|在厨房里;Not now|现在不行',
    k06:'Can I help you|需要帮忙吗;I want some apples|我想要一些苹果;How many apples|多少个苹果;Here you are|给你',
    k07:'on Saturday|在星期六;What did you do there|你在那里做了什么;Can I go with you|我可以和你一起去吗',
    k08:'next Friday|下周五;faster than me|比我快;after school|放学后',
    j01:'the new student|新同学;Nice to meet you|很高兴认识你;Is that your camera|那是你的相机吗',
    j02:'a small star|一颗小星星;on the shelf|在架子上;the same size|相同的尺寸',
    j03:'classroom wall|教室的墙;I don’t think so|我不这么认为;I want to try|我想试试',
    j04:'Excuse me|打扰一下;I can’t find|我找不到;No problem|没问题',
    j05:'in the next room|在隔壁房间;Are you free now|你现在有空吗;our English project|我们的英语项目',
    j06:'How many eggs|多少个鸡蛋;over there|在那边;next to the bread|在面包旁边',
    j07:'play badminton|打羽毛球;this week|这周;How about Tuesday|星期二怎么样',
    j08:'Where did you go|你去哪儿了;for three nights|一共三个晚上;pack my bag|收拾我的包',
    j09:'May I borrow|我可以借用吗;What do you want it for|你要它做什么;the school show|学校演出',
    j10:'the school race|校内赛跑;Try these|试试这些;much better than|比……好多了',
    j11:'join a club|加入一个社团;I’m not sure|我不确定;on stage|在台上',
    j12:'Have you ever been to|你曾经去过……吗;twice last year|去年两次;don’t be late|别迟到',
    j13:'your cousin|你的堂表兄弟姐妹;small children|小孩子;I’ll keep this one|我要留下这个',
    j14:'draw faces|画人脸;Back soon|很快回来;They look like plastic|它们看上去像塑料',
    j15:'Could you tell me|能请你告诉我吗;the last day|最后一天;half past four|四点半',
    j16:'since lunch|从午饭时起;I only have one sentence|我只有一句话;Read it to me|读给我听',
    s01:'Welcome back|欢迎回来;Two months later|两个月以后;as a photographer|以摄影师的身份',
    s02:'Am I too late|我来得太晚了吗;just in time|刚好赶上;Better not|最好别这样',
    s03:'One more rule|还有一条规定;such a good time|如此愉快的时光;get lost|迷路',
    s04:'in five minutes|五分钟以后;how it happened|事情是怎么发生的;By the time|到……的时候',
    s05:'have them printed|请人把它们印出来;somewhere else|别的地方;What else|还有什么',
    s06:'half an hour|半小时;still flat|还是瘪的;can’t have forgotten|不可能忘了',
    s07:'lost by one point|以一分之差落败;my water bottle|我的水瓶;kept coughing|一直咳嗽',
    s08:'almost full|几乎是满的;Most of them|他们中的大多数;The problem is that|问题在于',
    s09:'student council|学生会;We suggest that|我们建议;at noon|在中午',
    a01:'Good morning|早上好;Nice to meet you|很高兴见到您;Here is your badge|这是您的胸牌;this isn’t my name|这不是我的名字;Thank you for your help|谢谢您的帮助',
    a02:'here is my passport|这是我的护照;on my list|在我的名单上;a double room|双人房;for three nights|住三个晚上;Is that right|是这样吗',
    a03:'You look tired|你看起来很累;far from here|离这里远;ninety minutes|九十分钟;by the big park|在大公园旁边',
    a04:'I have a headache|我头疼;Can you tell me|能告诉我吗;the way to a pharmacy|去药店的路;next to the bank|在银行旁边;Is it far from here|离这里远吗',
    a05:'This is Han Lei|我是韩磊（电话用语）;Can I speak to|能请……接电话吗;come to the phone|过来接电话;in a meeting|在开会',
    a06:'Here is the menu|这是菜单;Do you have|你们有……吗;with no meat|不含肉的;tofu with mushrooms|蘑菇豆腐;That, please|请给我那个',
    a07:'can we change our meeting|能改一下开会时间吗;Is tomorrow OK|明天可以吗;I’m free in the afternoon|我下午有空;Let’s meet at two|我们两点见吧',
    a08:'last week|上周;travel form|出差表格;Do you have your tickets|你带票了吗;train tickets|火车票',
    a09:'Please come in|请进;smaller than|比……小;the rent is lower|租金更低;Can I keep a cat here|我能在这里养猫吗',
    a10:'Please sit down|请坐;Have you worked in a gym before|你以前在健身房工作过吗;for three years|为期三年;What did you do there|你在那里做什么工作',
    a11:'How can I help you|有什么可以帮您;air conditioner|空调;isn’t working|不能正常运转;What happened|发生了什么事;having a meeting|在开会',
    a12:'I got your email|我收到你的邮件了;more expensive|更贵;too much rain|雨水过多;for three weeks|持续三周',
    a13:'Did anyone phone me|有人给我打过电话吗;He asked if|他问是否;next week|下周;Do you know where it is|你知道它在哪儿吗',
    e01:'Y tú|你呢;Y el apellido|那姓什么;la lista de la clase|班级名单',
    e02:'Qué necesitas|你需要什么;por favor|请;todo para él|全都是给他的',
    e03:'Me llamo Elsa|我叫埃尔莎;Perdón|对不起;de Berlín|来自柏林',
    e04:'dónde estás|你在哪里;Yo también|我也是;Cómo es el café|咖啡馆是什么样的',
    e05:'dónde está el comedor|餐厅在哪里;en el patio|在院子里;A veces|有时候',
    e06:'Adónde vas|你往哪儿去;A casa de mi primo|去我表弟家;voy al centro|我去市中心',
    e07:'Buenos días|早上好;Dos billetes|两张票;no hay sitio|没有空位了',
    e08:'Qué quiere comer|您想吃什么;Tengo mucha hambre|我很饿;Lo siento|很抱歉',
    e09:'esta noche|今晚;No me gustan|我不喜欢（复数事物）;una película de miedo|一部恐怖片',
    e10:'estás trabajando|你在工作吗;estoy preparando la cena|我在准备晚饭;Qué bien|太好了',
    e11:'por aquí|在这附近;no tiene luz|没有车灯;detrás del mercado|在市场后面',
    e12:'Buscas algo|你在找什么东西吗;para la fiesta|为聚会准备的;más bonita que|比……更好看',
    e13:'has hecho la cama|你整理好床了吗;abre la ventana|把窗户打开;Ya está|好了',
    e14:'cómo era tu escuela|你的学校以前是什么样的;Solo había|以前只有;Iba a pie|我以前走路去',
    e15:'No sé cómo se llama|我不知道它叫什么;De una película|出自一部电影;Hay muchas|有很多',
    e16:'desde hace tres años|从三年前开始;he dejado de nadar|我已经不游泳了;algo nuevo|新鲜事物',
    e17:'tengo que hablar|我得发言;se me olvida todo|我会把一切都忘了;Yo que tú|我要是你',
    e18:'llamó alguien|有人打电话来过吗;Dice que|她说;pensé en comprar otra|我考虑过再买一件',
    e19:'examen de conducir|驾照考试;Qué nervios|真紧张;Es mejor que|最好……',
    e20:'me voy cuatro días|我要离开四天;Qué hago|我要做什么;No abras|别打开'
  }

  // One reusable expression from each follow-up and each voice message.
  // The card borrows the complete, recorded line and its own translation.
  const asides = new Map(`k01|your guide|给你带路的人|at the gate|在大门口
k02|the green pencil|那支绿色铅笔|is mine|是我的
k03|bring her some water|给她带点水|a carrot|一根胡萝卜
k04|in the box|到盒子里|under it|在它下面
k05|washing his hands|正在洗手|open the door for me|帮我开门
k06|two pears|两个梨|four oranges|四个橙子
k07|use your ticket|使用你的票|went to the zoo|去了动物园
k08|in the yard|在院子里|on Friday|在星期五
j01|I'm here to help|我是来帮忙的|are from Spain|来自西班牙
j02|in my locker|在我的储物柜里|the third locker|第三个储物柜
j03|check the sound|检查音响|one more person|再来一个人
j04|come in through|从……进来|by the door|在门边
j05|taking pictures of|正在拍摄……|still waiting for|还在等……
j06|a free cup of juice|一杯免费果汁|three loaves of bread|三条面包
j07|later than planned|比计划晚|a quarter past five|五点一刻
j08|visit the aquarium|参观水族馆|after the rain|下雨之后
j09|must return it|必须归还它|don't have to|不必
j10|on sale|在打折|tried both pairs|两双都试过了
j11|too cold to plant flowers|冷得没法种花|remember to bring|记得带来
j12|I've just sent|我刚刚发出了|working on the slides|正在制作幻灯片
j13|while you were playing|在你玩的时候|picked it up|把它捡了起来
j14|made of paper|用纸做的|was made in Paris|是在巴黎制作的
j15|sign up|报名|what time registration opens|什么时候开始登记
j16|If we had another week|如果再给我们一周|the final check|最后一次检查
s01|the live broadcast|那次直播|had just finished|当时刚完成了
s02|join a guided tour|参加有向导带领的参观|used to make clocks|过去制作钟表
s03|an indoor workshop|一次室内实践活动|has been postponed|已被推迟
s04|wants to know when|想知道何时……|By the time the guest arrived|到客人到达时
s05|by Friday|最晚到星期五|have the frames repainted|请人把画框重新上漆
s06|would have told you earlier|本来能早点告诉你|might have borrowed|可能借走了
s07|a better chance|更好的机会|plenty of energy|充沛的精力
s08|longer opening hours|更长的开放时间|came second|排在第二位
s09|online booking|网上预约|an hour earlier|提前一小时
a01|in a meeting|在开会|on his way to|在他去……的路上
a02|at reception|在前台|collect your new key|领取你的新钥匙
a03|across the street|在街对面|check whether|确认是否……
a04|one more stop|再坐一站|by the taxi stand|在出租车候车点旁边
a05|email me the details|把详情电邮给我|call back in ten minutes|十分钟后回电话
a06|at no extra charge|不另外收费|comes with fries|配有薯条
a07|at the same time|仍在原来那个时间|Thursday won't work|星期四不方便
a08|twenty minutes late|晚二十分钟|a quarter past ten|十点一刻
a09|sixty dollars a month|每月六十美元|included in the rent|包含在租金里
a10|short on time|时间紧张|managed a team|管理团队
a11|checking the records|正在核对记录|been delivered to|已被送到……
a12|cover shipping|承担运费|no shipping charge|免运费
a13|a copy of the invoice|一份发票副本|the samples can go out|样品可以发出
e01|lleva tilde|带有重音符号|la última sílaba|最后一个音节
e02|son para ella|是给她的|la clase de dibujo|绘画课
e03|también vive en Madrid|也住在马德里|soy de Lima|我来自利马
e04|al lado del hotel|在酒店旁边|delante del teatro|在剧院前面
e05|una hora más tarde|晚一个小时|a qué hora abren|几点开门
e06|a nuestra casa|到我们家|a pie|步行
e07|la hora de llegada|到达时间|a las nueve y cuarto|九点一刻
e08|sin carne|不加肉|sin queso|不加奶酪
e09|una película de aventuras|一部冒险片|No quedan entradas|没有余票了
e10|cuando puedas|等你方便时|estoy preparando la cena|我正在准备晚饭
e11|cerca de la salida|在出口附近|junto a la salida|紧挨着出口
e12|cuestan lo mismo|价格一样|les vamos a regalar|我们打算送给他们
e13|Ya he devuelto|我已经归还了|todavía no he enviado|我还没发送
e14|el mes pasado|上个月|De niña|小时候（女孩自述）
e15|acaba de salir|刚刚离开|no hay nadie|一个人也没有
e16|volvemos a practicar juntos|我们又一起练习|desde hace cuatro años|从四年前到现在
e17|aún no hemos decidido nada|我们还没做任何决定|en tu lugar|换作是我
e18|me explicaron que|他们向我解释说|ya había recogido el paquete|此前已经取走了包裹
e19|en lugar del texto|代替剧本|Espero que vengas|我希望你来
e20|la puerta lateral|侧门|No abras|不要打开`.split('\n').map(row=>{
    const [id,word,zh,other,meaning]=row.split('|')
    return [id,[[word,zh],[other,meaning]]]
  }))
  const labels={talk:'对话', read:'短文', field:'生活阅读', voicebox:'听完转告'}
  function additions(id) {
    if (!asides.has(id)) return []
    const field=(typeof FieldBook==='undefined'?require('./field-book.js'):FieldBook).byID.get(id)
    const voice=(typeof VoiceBook==='undefined'?require('./voice-book.js'):VoiceBook).byID.get(id)
    return [['field',field.title,field.update],['voicebox',voice.title,voice.prompt]].map(([part,title,line],i)=>{
      const [word,meaning]=asides.get(id)[i]
      const {lang,src,text,zh}=line
      const matches=spans(text,word)
      if (!matches.length) throw Error('Missing word in '+src)
      return {key:id+'.'+part+'.'+norm(word),unit:id,part,title,word,meaning,lang,src,text,zh,matches}
    })
  }

  const norm = s => s.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").trim()
  const searchable = s => norm(s).normalize('NFD').replace(/\p{M}/gu,'')
  const boundary = c => !c || !/[\p{L}\p{N}]/u.test(c)
  function spans(line,word) {
    // Preserve source offsets. NFKC expands a single ellipsis into three dots.
    const text = line.toLowerCase().replace(/[’‘]/g,"'"), target = norm(word), out = []
    if (!target) return out
    let at = text.indexOf(target)
    while (at !== -1) {
      const end = at + target.length
      if (boundary(text[at-1]) && boundary(text[end])) out.push([at,end])
      at = text.indexOf(target,end)
    }
    return out
  }
  const examples = (unit,book,read) => ({
    talk:book.turns.map(({text,zh,src})=>({text,zh,src})),
    read:read.items(unit).map(([text,zh],i)=>({text,zh,src:read.file(unit.id,i)}))
  })
  function collect(unit,book,read) {
    const lines = examples(unit,book,read), terms = new Map()
    const extra = (supplements[unit.id]||'').split(';').filter(Boolean).map(s=>s.split('|'))
    for (const [part,source] of [['talk',extra],['talk',unit.talk.words],['read',unit.read.words]]) {
      for (const [word,meaning] of source) {
        const key = unit.id + '.' + part + '.' + norm(word)
        const line = lines[part].find(l=>spans(l.text,word).length)
        if (!line || !meaning) continue
        const matches = spans(line.text,word)
        terms.set(key,{key,word,meaning,unit:unit.id,lang:book.lang,part,title:unit[part].title,...line,matches})
      }
    }
    return [...terms.values(),...additions(unit.id)]
  }
  const written = text => norm(text).replace(/[¿?¡!.,;:…“”«»"]/g,' ').replace(/\s+/g,' ').trim()
  function spell(card,text) {
    const a = written(text), b = written(card.word)
    if (!a) return {empty:true,note:'先写下听到的词或短语。'}
    if (a === b) return {ok:true,note:'和原句一致。'}
    if (card.lang === 'es' && searchable(a) === searchable(b))
      return {note:(a.includes('ñ') !== b.includes('ñ') ? 'ñ 和 n 是两个字母。' : '留意重音和分音符号。')}
    const aWords = a.split(' '), bWords = b.split(' ')
    if (aWords.length !== bWords.length) return {note:'原句这里有 '+bWords.length+' 个词。'}
    const mismatch = bWords.findIndex((v,i)=>v !== aWords[i])
    const target = bWords[mismatch], got = aWords[mismatch]
    let at = 0
    while (target[at] === got[at]) at++
    return {note:(bWords.length>1?'第 '+(mismatch+1)+' 个词':'这个词')+
      (at === target.length ? '的末尾多写了。' : at === got.length ? '的末尾还没写完。' : '从第 '+(at+1)+' 个字符开始不同。')}
  }
  function parse(raw, list, day, scheduler) {
    let source
    const out = {v:1, stars:[], cards:{}, round:null, warmups:{}}
    if (!raw || raw.length > 140000) return out
    try { source = JSON.parse(raw) } catch { return out }
    if (source?.v !== 1) return out
    const known = new Set(list.map(c=>c.key))
    if (Array.isArray(source.stars)) out.stars = [...new Set(source.stars.filter(key=>known.has(key)))]
    for (const key of known) {
      const c = source.cards?.[key]
      if (scheduler.validCard(c)) out.cards[key] = {day:c.day,stage:c.stage}
    }
    const restore = (r,unit) => {
      if (r?.day === day && ['mix','spell','meaning'].includes(r.mode) && Array.isArray(r.keys) &&
        r.keys.length > 0 && r.keys.length <= (unit?3:5) && r.keys.every(k=>known.has(k) && (!unit || k.startsWith(unit+'.talk.'))) &&
        new Set(r.keys).size === r.keys.length && Array.isArray(r.marks) && r.marks.length < r.keys.length &&
        r.marks.every(x=>['meaning','spell','retry'].includes(x)))
        return {day,keys:r.keys,mode:r.mode,marks:r.marks,helped:r.helped===true}
      return null
    }
    out.round = restore(source.round)
    for (const id of new Set(list.map(t=>t.unit))) {
      const round = restore(source.warmups?.[id],id)
      if (round) out.warmups[id] = round
    }
    return out
  }
  // The short warm-up previews dialogue phrases. Spread them over different
  // recordings where possible. Keep the selection stable across review dates.
  function preview(cards) {
    const lines = cards.filter(c=>c.part==='talk')
    const keys = new Set(), result = []
    for (const c of lines) {
      if (!keys.has(c.src)) result.push(c)
      keys.add(c.src)
    }
    return [...result,...lines.filter(c=>!result.includes(c))].slice(0,3)
  }
  // Prioritise overdue cards, then unseen expressions from this unit. Avoid two
  // questions about the same phrase or recording unless the selection is small.
  function pick(list, data, day, unit, scheduler) {
    const weight = card => {
      const prior = data.cards[card.key]
      if (prior && scheduler.due(prior) <= day) return 0
      if (!prior) return data.stars.includes(card.key) ? 1 : card.unit===unit ? 2 : 3
      return 4
    }
    const byDate = c => data.cards[c.key] ? scheduler.due(data.cards[c.key]) : ''
    const sorted = [...list].sort((a,b) => weight(a)-weight(b) || byDate(a).localeCompare(byDate(b)))
    const chosen = []
    for (const tier of [0,1,2,3,4]) {
      const group = sorted.filter(c=>weight(c)===tier)
      for (const repeat of [false,true]) for (const c of group) {
        if (chosen.length===5) return chosen
        if (chosen.includes(c)) continue
        if (repeat || !chosen.some(p=>norm(p.word)===norm(c.word)||p.src===c.src)) chosen.push(c)
      }
    }
    return chosen
  }
  // Distractors are meanings of other words, never another sense of this one.
  function options(card,list) {
    const used = new Set(list.filter(t=>norm(t.word)===norm(card.word)||t.src===card.src).map(t=>t.meaning))
    const answers = [card.meaning]
    const start = list.indexOf(card)
    for (let offset=1; offset<list.length && answers.length<3; offset++) {
      const other = list[(start+offset)%list.length]
      if (used.has(other.meaning) || answers.some(a=>a.includes(other.meaning)||other.meaning.includes(a))) continue
      used.add(other.meaning)
      answers.push(other.meaning)
    }
    return answers
  }
  return {norm,searchable,spans,collect,spell,parse,pick,options,preview,labels}
})()
if(typeof module !== 'undefined') module.exports = WordCards
