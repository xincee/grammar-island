// A single explanation contract for recall cards and the first misplaced tile.
// Spanish groups are tied to verbatim course text. Show the plain sentence if
// the course changes, never borrow a note from a similar-looking sentence.
const DayPhrases=(()=>{
  const spanish={
    500:[
      ['¡Hola!','你好','打招呼','见面时说什么','开头的 h 不发音。两边的感叹号是一对。'],
      ['¿Cómo','怎么','提问','想问的是什么','问“怎样”时 cómo 上有重音符号。'],
      ['te llamas?','你叫','问名字','接下来问谁的名字','te 和 llamas 放在一起说。回答自己的名字可以用 Me llamo…']
    ],
    501:[
      ['Él','他','主语','谁在喝','带重音符号的 él 表示“他”。没有重音符号的 el 通常用在名词前。'],
      ['toma','喝','动作','他在做什么','说他喝什么，用 toma。换成我喝，就用 tomo。'],
      ['café con leche.','加牛奶的咖啡','饮品','他喝什么','先说 café，再用 con 说里面加了什么。café 的重音落在末尾。']
    ],
    502:[
      ['El libro','这本书','主语','说的是哪样东西','libro 是阳性单数名词，前面可以用 el。'],
      ['está','在','所在位置','哪个词表示“在”','说一本书放在哪里，用 está。说好几本书在哪里，用 están。'],
      ['en la mesa.','在桌子上','地点','书在哪里','en 后面接地点。桌子是 mesa，前面这里用 la。']
    ],
    503:[
      ['Las ciudades','这些城市','主语','说的是哪些地方','ciudad 以辅音结尾，变成多个城市时加 es。前面的 la 也变成 las。'],
      ['son','是','连接','哪个词连接城市和它的特点','说多个城市的特点用 son。一个城市则用 es。'],
      ['grandes.','大的','特点','这些城市怎么样','grande 描述多个城市时，末尾也要加 s。']
    ],
    504:[
      ['Hay','有','表示存在','怎么说某处有东西','用 hay 介绍某处有什么。后面是一只猫还是两只猫，都用 hay。'],
      ['un gato','一只猫','出现的事物','有什么','第一次提到一只猫，用 un gato。'],
      ['en el jardín.','在花园里','地点','猫在哪里','先用 en 引出地点。jardín 的重音在最后一个音节。']
    ],
    505:[
      ['¿Eres de España?','你来自西班牙吗','问来处','先问对方什么','eres 已经表示说的是“你”。de 后面放国家名。'],
      ['No,','不','回应','先怎么回答','这里先用 No 单独回答，再说自己来自哪里。'],
      ['soy de México.','我来自墨西哥','说来处','怎样介绍自己的来处','换成自己回答，eres 就换成 soy。国家名 México 的首字母要大写。']
    ],
    506:[
      ['Mis zapatos','我的鞋','主语','说的是谁的鞋','一只鞋是 mi zapato。说一双鞋时，mi 和 zapato 都加 s。'],
      ['son','是','连接','哪一个词对应多只鞋','zapatos 是复数，所以这里用 son。'],
      ['negros.','黑色的','颜色','鞋是什么颜色','negro 跟着 zapatos 变成复数 negros。']
    ],
    507:[
      ['Tengo','我有','拥有','谁有东西','tengo 是说“我有”的形式。即使省去 yo，也知道说的是我。'],
      ['una mochila','一个书包','物品','我有什么','mochila 是阴性名词，说“一个”用 una。'],
      ['roja.','红色的','颜色','书包是什么颜色','颜色放在书包后面。这里用 roja，与 mochila 搭配。']
    ],
    508:[
      ['¿Eres estudiante?','你是学生吗','问身份','怎样问对方的身份','eres 表示“你是”。问对方是不是学生，可以直接接 estudiante。'],
      ['Sí,','是的','回答','怎么肯定地回答','表示“是的”要写 sí。没有重音符号的 si 可以表示“如果”。'],
      ['soy estudiante.','我是学生','介绍身份','怎样说自己的身份','回答自己是谁，用 soy。这里直接接 estudiante。']
    ],
    509:[
      ['¿Dónde','哪里','问地点','哪一段在问地点','用 dónde 问地点。问句从倒问号开始，dónde 上有重音符号。'],
      ['está','在','所在位置','用什么表示“在”','一个书包用 está。换成几个书包就说 están。'],
      ['mi mochila?','我的书包','主语','问的是什么东西','虽然放在最后，说的还是我的书包。mi 表示“我的”。']
    ],
    510:[
      ['Mi hermano','我哥哥','主语','说的是谁','hermano 可以指哥哥或弟弟。这句话里译作哥哥。'],
      ['es alto,','个子高','特点','他有什么特点','说身高用 es alto。这里用的是 ser 的形式 es。'],
      ['pero hoy','但是今天','转折和时间','什么时候情况有了变化','pero 把话题转到另一面。hoy 把后面的状态限定在今天。'],
      ['está enfermo.','他生病了','状态','他今天怎么样','说现在的身体状况，用 estar 的形式 está。两个分句说的是同一个人。']
    ],
    511:[
      ['En mi calle','在我住的街上','地点','先说什么地方','先说街道，听的人就知道接下来要介绍哪里的情况。'],
      ['hay','有','表示存在','怎么引出街上的事物','即使后面是两家店，这里也用 hay。'],
      ['dos tiendas.','两家商店','数量','街上有多少家商店','dos 表示两个。tienda 也要变成复数 tiendas。']
    ],
    512:[
      ['Mi padre','我爸爸','主语','谁在工作','mi 放在 padre 前面，说明说的是我爸爸。'],
      ['trabaja','工作','动作','他做什么','说他工作，trabajar 的词尾 ar 换成 a。'],
      ['en un hospital.','在一家医院','地点','他在哪里工作','用 en 引出工作地点。hospital 开头的 h 不发音。']
    ],
    513:[
      ['Vivimos','我们住','动作和人称','谁住在这里','词尾 mos 提醒你说的是“我们”。这里不用再写 nosotros。'],
      ['en una casa','在一座房子里','地点','住在哪里','用 en 说住在哪里。casa 前的“一个”是 una。'],
      ['pequeña.','小的','特点','房子怎么样','pequeña 形容 casa。留意 ñ 是一个单独的字母。']
    ],
    514:[
      ['¿Cuántas personas','多少人','问数量','想知道多少什么','personas 是阴性复数，所以用 cuántas，两个词末尾都有 s。'],
      ['hay','有','表示存在','哪个词表示“有”','问有多少人，仍然用 hay。'],
      ['en tu familia?','在你家里','范围','问的是谁家','tu 放在名词前表示“你的”。说“你”本人时写 tú。']
    ],
    515:[
      ['Mis padres','我爸妈','主语','谁在家','padres 在这里指父母两人，所以“我的”也用复数 mis。'],
      ['están','在','所在位置','哪个词和两个人搭配','父母是两个人，说他们在哪儿用 están。'],
      ['en casa.','在家','地点','他们在哪儿','表示“在家”常把 en casa 连起来用，中间不用加 la。']
    ],
    516:[
      ['Esta camisa','这件衬衫','主语','指的是哪件衣服','esta 放在阴性单数名词 camisa 前面，意思是“这件”。'],
      ['es','是','连接','用哪个词介绍特点','这件衬衫是单数，所以这里用 es。'],
      ['muy bonita.','很好看','程度和特点','衬衫怎么样','muy 放在 bonita 前面，把“好看”加强成“很好看”。']
    ],
    517:[
      ['El perro','这只狗','主语中心','说的是哪只动物','抓住 perro 这个词，后面描述的是狗。'],
      ['del vecino','邻居的','所属','它是谁的','de 和 el 在这里合成 del。先说狗，再说它属于谁。'],
      ['es muy grande.','很大','特点','狗怎么样','把表示所属的部分暂时拿掉，就能看到 El perro es muy grande。']
    ],
    518:[
      ['Hago','我做','动作和人称','谁在做','hacer 表示“做”。说自己做，注意特别的形式 hago。'],
      ['los deberes','作业','动作对象','做什么','“做作业”常说 hacer los deberes。把这组词一起记。'],
      ['por la tarde.','在下午','时间','什么时候做','说一天中的某段时间，可以用 por la mañana 或 por la tarde。']
    ],
    519:[
      ['El libro','这本书','主语','问价钱的东西是什么','说的是一本书。留心后面的动词跟书的数量变化。'],
      ['cuesta','价格是','价格','用什么说价格','一本书用 cuesta，两本书用 cuestan。这里看的是书的数量。'],
      ['treinta y cinco euros.','三十五欧元','金额','多少钱','三十是 treinta，五是 cinco，中间用 y 连接。euros 用复数。']
    ],
    520:[
      ['¿Cuántos años','几岁','问年龄','先问多少什么','años 是阳性复数，问多少年用 cuántos。注意 años 里的 ñ。'],
      ['tienes?','你有','问对方','怎样问对方的年龄','西语里问几岁，可以把这句想成“你有多少年”。'],
      ['Tengo','我有','说自己','换成自己回答怎么说','别人问你用 tienes，自己回答用 tengo。'],
      ['trece años.','十三岁','年龄','具体几岁','先说数字 trece，再加 años。']
    ],
    521:[
      ['¿Qué hora es?','几点了','问时间','怎么问现在几点','问时间时把这三个词连起来说。qué 写重音符号。'],
      ['Son las cuatro','四点','整点','先说几点','四点说 Son las cuatro。一点的说法是 Es la una。'],
      ['y media.','又半小时','分钟','整点后再加多少','media 在这里指半小时。把 y media 接在整点后面就是几点半。']
    ],
    522:[
      ['¿Quieres','你想不想','邀请','怎样问对方的意愿','用 quieres 问“你想不想”，后面接想做的事。'],
      ['jugar','玩','想做的事','想做什么','前面已经用 quieres 说清是谁，jugar 保留原形。'],
      ['con nosotros?','和我们一起','同伴','和谁一起玩','con 表示“和……一起”。nosotros 指说话人这一方。']
    ],
    523:[
      ['Mi abuela','我奶奶','主语','谁在做饭','abuela 可以指奶奶或外婆，这里说的是奶奶。'],
      ['cocina','做饭','动作','她在做什么','cocina 在这里说的是做饭这个动作。'],
      ['muy bien.','很棒','表现','做得怎么样','bien 描述事情做得好，muy 让语气更强。']
    ],
    524:[
      ['La farmacia','药店','主语','在找哪家店','farmacia 是阴性单数名词，这里前面用 la。'],
      ['está','在','所在位置','哪个词引出位置','介绍一家药店的位置，用 está。'],
      ['al lado del banco.','在银行旁边','相对位置','在什么地方旁边','al lado de 表示“在……旁边”。后面接 el banco 时，de 和 el 合成 del。']
    ],
    525:[
      ['No hay','没有','否定','怎么说“没有”','把 no 放在 hay 前面，就变成了“没有”。'],
      ['nadie','任何人','人','没有谁','西语里 nadie 放在动词后面，前面仍然要用 no 来表示否定。'],
      ['en la clase.','在教室里','地点','哪里没有人','en 引出地点。这里 la clase 指大家上课的地方。']
    ],
    526:[
      ['Vamos a visitar','我们打算去看望','打算','我们打算做什么','vamos a 加上动词原形，可以说接下来的打算。'],
      ['a los abuelos','爷爷奶奶','看望的对象','去看望谁','这里第二个 a 放在被看望的具体人物前面。'],
      ['el domingo.','星期天','时间','什么时候去','这里单数 el domingo 指这次说到的星期天。每个星期天可以说 los domingos。']
    ],
    527:[
      ['A mis padres','对我爸妈来说','感受者','是谁喜欢','先说是谁有这种感受。注意前面的 A 别漏掉。'],
      ['les gusta','他们喜欢','表达喜好','怎样说他们喜欢','les 对应爸妈两个人。后面说的是散步这件事，所以用单数 gusta。'],
      ['caminar.','散步','喜欢的事','喜欢做什么','西语的说法可以想成“散步让他们喜欢”。这里 caminar 是句子的主语。']
    ],
    528:[
      ['Me levanto','我起床','日常动作','谁在起床','说自己起床，me 放在 levanto 前面。换成你起床就是 te levantas。'],
      ['a las seis','六点钟','时间','几点起床','说事情发生在几点，整点前面要加 a。'],
      ['y media.','半小时','分钟','还要加多久','六点再加半小时就是六点半。把 y media 连起来读。']
    ],
    529:[
      ['¿Qué','什么','提问','想知道什么','这里 qué 问的是正在做的事情。'],
      ['estás haciendo?','你正在做','正在进行','对方正在做什么','estás 与 haciendo 一起表示动作正在进行。'],
      ['Estoy haciendo','我正在做','正在进行','换成自己怎么答','换成我回答，只把 estás 换成 estoy，haciendo 不变。'],
      ['los deberes.','作业','动作对象','具体做什么','los deberes 跟在 haciendo 后面，说明做的是作业。']
    ],
    530:[
      ['Voy','我去','动作和人称','谁要去','voy 来自动词 ir。这里已经看得出说话的是“我”。'],
      ['al mercado','去市场','目的地','去哪里','表示去向的 a 碰到 el mercado，a 和 el 就合成 al。'],
      ['para comprar fruta.','为了买水果','目的','去做什么','para 后面接动词原形 comprar，说明去市场的目的。']
    ],
    531:[
      ['¿Sabes','你会吗','问技能','怎样问对方会不会','saber 后面接做某件事，表示掌握这项技能。'],
      ['tocar','弹奏','技能','问的是哪种动作','tocar 和乐器放在一起时，可以表示弹奏。跟在 sabes 后面保留原形。'],
      ['la guitarra?','吉他','乐器','弹什么','吉他是 guitarra。把 tocar la guitarra 当作一个搭配来读。']
    ],
    532:[
      ['Ayudo','我帮助','动作和人称','谁在帮忙','ayudar 的词尾换成 o，这里表示我帮忙。'],
      ['a mi abuela','我奶奶','帮助的对象','帮助谁','说帮助某个具体的人，别漏掉人前面的 a。'],
      ['los sábados.','每个星期六','时间','多久帮一次','用复数 los sábados 表示每逢星期六。注意 sábado 上的重音符号。']
    ],
    533:[
      ['¿Dónde están','在哪里','问位置','怎么问多件东西在哪里','钥匙有好几把，所以问位置用 están。'],
      ['mis llaves?','我的钥匙','主语','在找什么','llaves 是阴性复数，下一句用 las 代替这几把钥匙。'],
      ['No las veo.','我看不见它们','否定回答','怎么说没有看见','las 指前面说的钥匙。把 las 放在 veo 前面，否定词 no 放在最前面。']
    ],
    534:[
      ['Le','给他','收件人代词','哪个词先指出收件人','le 先说明写给一个人，句尾的 a mi profesor 再把这个人说清楚。'],
      ['escribo','我写','动作和人称','谁在写','escribo 的词尾告诉你写信的是我。'],
      ['un correo','一封邮件','写的东西','写什么','这里 correo 指邮件。它是写的东西。'],
      ['a mi profesor.','给我的老师','收件人','邮件写给谁','a 后面的 mi profesor 点明老师是收件人，和开头的 le 呼应。']
    ],
    535:[
      ['¿Me dejas','你能借给我吗','请求','要借给谁','me 是“给我”。这里 dejar 表示把东西借给别人用。'],
      ['tu lápiz?','你的铅笔','物品','借什么','lápiz 是阳性单数名词。回答时可以用 lo 代替这支铅笔。'],
      ['Sí,','好','回应','先怎样答应','用带重音符号的 sí 表示同意。'],
      ['te lo dejo.','我把它借给你','回应请求','怎样把人和物都换成代词','te 表示“给你”，lo 指铅笔。两个词放在 dejo 前面，先说 te，再说 lo。']
    ],
    536:[
      ['Mi hermana','我姐姐','主语','说的是谁','hermana 可以指姐姐或妹妹。后面说她比我大，就知道是姐姐。'],
      ['es mayor','年龄更大','比较年龄','比的是哪一点','说年龄更大用 mayor。它本身已经有比较的意思。'],
      ['que yo.','比我','比较对象','拿谁来比','que 引出比较对象。这里用表示“我”的 yo。']
    ],
    537:[
      ['Ven','过来','招呼对方','想让对方做什么','招呼熟悉的一个人过来，可以用 venir 的命令形式 ven。'],
      ['aquí,','这里','方向','到哪里来','aquí 指说话人这边，重音落在 í 上。'],
      ['por favor.','请','礼貌用语','怎样说得更客气','把 por favor 接在请求后面，语气更客气。']
    ],
    538:[
      ['¿Has estado','你去过吗','问经历','怎样问对方过去的经历','has 和 estado 一起问到现在为止有没有这样的经历。'],
      ['alguna vez','曾经','时间','有没有过哪怕一次','alguna vez 常用来问“有没有过一次”。'],
      ['en México?','在墨西哥','地点','问的是哪个国家','estar 后面用 en 说人在什么地方。这里问有没有去过墨西哥。']
    ],
    539:[
      ['Ayer','昨天','时间','什么时候','ayer 把这件事放在已经过去的昨天。'],
      ['visité','我看望了','过去的动作','昨天做了什么','visité 末尾的 é 带重音符号，表示我过去做了这件事。'],
      ['a mis abuelos.','爷爷奶奶','看望的对象','看望了谁','在被看望的具体人物 mis abuelos 前加 a。']
    ],
    540:[
      ['¿Qué hiciste','你做了什么','问过去','问对方做了什么','hiciste 是 hacer 的过去形式，这里说的是“你做了”。'],
      ['ayer?','昨天','时间','问的是哪一天','ayer 放在句尾，问昨天已经发生的事。'],
      ['Fui','我去了','回答','怎样说自己去了','fui 在这句来自动词 ir。后面跟目的地，就知道这里表示去了。'],
      ['al cine.','去电影院','目的地','去了哪里','a 和 el 合成 al。ir al cine 可以表示去看电影。']
    ],
    541:[
      ['De pequeña','我小时候','过去的阶段','说的是哪个成长阶段','这里是女性在回忆小时候。男性说自己小时候可以说 de pequeño。'],
      ['vivía','我那时住','过去的背景','那时过着怎样的生活','vivía 描述那段时间持续的生活状态。重音写在 í 上。'],
      ['en un pueblo.','在村子里','地点','那时住在哪里','en 引出住处。这里 pueblo 指一个村子。']
    ],
    542:[
      ['Llovía','当时在下雨','背景','当时天气怎样','llovía 把下雨当作当时正在持续的背景。'],
      ['cuando','当……时','连接时间','用什么把两件事连起来','这里 cuando 连接两段话，告诉你是哪一刻。它没有重音符号。'],
      ['salimos','我们出来了','发生的事','那一刻发生了什么','结合前面下雨的背景，这里的 salimos 说的是我们当时出来了。'],
      ['de la escuela.','从学校','出发地','从哪里出来','de 说明从哪里离开。把 salir de 连起来记。']
    ],
    543:[
      ['Alguien','有人','主语','谁忘了东西','不知道具体是谁，用 alguien 指某个人，后面按一个人来搭配。'],
      ['ha olvidado','忘了','已经发生的事','这个人做了什么','ha 和 olvidado 要放在一起读。东西忘在车上，现在还受影响。'],
      ['su paraguas','自己的雨伞','物品','忘了什么','paraguas 虽然以 s 结尾，这里说的是一把伞。'],
      ['en el autobús.','在公交车上','地点','忘在哪儿了','en 引出所在的位置。autobús 的重音在最后一个音节。']
    ],
    544:[
      ['Mi abuela','我奶奶','主语','谁在走路','mi 说明这里说的是我的奶奶。'],
      ['camina','走路','动作','她在做什么','camina 来自 caminar。接下来可以补上她怎样走。'],
      ['lentamente','慢慢地','方式','她走得怎样','lenta 加上 mente 变成 lentamente，用来说明走路的方式。'],
      ['por el parque.','在公园里','经过的地方','她在哪里走','por 表示走动经过的区域。这里是沿着公园里的路走。']
    ],
    545:[
      ['La chica','那个女孩','主语中心','说的是谁','先抓住 La chica，后面会补充是哪一个女孩。'],
      ['que vive arriba','住在楼上的','补充身份','是哪一个女孩','que 指前面的女孩。这一小段帮我们认出她。'],
      ['es enfermera.','是护士','职业','她做什么工作','先跳过中间的补充，就得到 La chica es enfermera。']
    ],
    546:[
      ['Acabo de','我刚刚','刚发生','哪个搭配表示刚刚','acabar de 后面接动词原形，表示一件事刚刚发生。'],
      ['hablar','说话','动作','刚做了什么','hablar 跟在 de 后面，保持原形。'],
      ['con tu madre.','和你妈妈','交谈对象','跟谁说话','用 con 引出交谈的另一方。tu 表示“你的”。']
    ],
    547:[
      ['Llevo','我已经持续了','持续时间的开头','怎样开始说持续多久','用 llevo 开头，接一段时间，再说一直在做的事。'],
      ['media hora','半小时','时长','等了多久','media 表示一半，和 hora 连在一起就是半小时。'],
      ['esperando','一直在等','持续的动作','一直在做什么','把 esperar 的结尾换成 ando，表示等待还在继续。'],
      ['el autobús.','公交车','等待对象','在等什么','esperar 后面直接接等的东西。']
    ],
    548:[
      ['En México','在墨西哥','地点','先说哪个国家','en 说明接下来谈的是哪个地方的情况。'],
      ['se comen','人们吃','一般情况','怎样说当地的习惯','这里不用指明谁吃。后面说到很多玉米卷饼，所以用复数 comen。'],
      ['muchos tacos.','很多玉米卷饼','食物和数量','吃的是什么','tacos 是复数，表示“很多”的 muchos 也用复数。']
    ],
    549:[
      ['El domingo','星期天','时间','天气预报说的是哪天','说某个星期天，用 el 加上 domingo。'],
      ['hará sol','会出太阳','天气预报','天气会怎样','现在出太阳说 hace sol。预报将来的天气，把 hace 换成 hará。'],
      ['en toda España.','在西班牙全国','范围','哪些地方会出太阳','toda 表示整个。en toda España 说的是全国范围。']
    ],
    550:[
      ['Si hace buen tiempo,','如果天气好','条件','需要什么条件','用 si 引出条件。这里说未来的可能性，条件部分用现在的 hace。'],
      ['comeremos','我们会吃饭','结果','条件满足就做什么','词尾 emos 帮你听出说的是我们。comeremos 表示将来会吃饭。'],
      ['en el jardín.','在花园里','地点','在哪里吃饭','先说要做的事，再用 en 补上吃饭的地点。']
    ],
    551:[
      ['¿Podría','您能不能','礼貌请求','怎样客气地开口','这里用 podría 向对方提出请求，语气比直接用 puede 更委婉。'],
      ['repetirlo,','再说一遍','请求的事','想请对方做什么','repetir 是重复。末尾的 lo 指刚才说过的内容。'],
      ['por favor?','劳驾','礼貌用语','还可以怎样表达客气','把 por favor 放在最后，表示“请”。问号放在整句话的末尾。']
    ],
    552:[
      ['Cuando llamé a Luis,','当我给路易斯打电话时','时间参照','以哪件事为时间参照','先找到我打电话的那一刻，再想他睡下是在这之前还是之后。'],
      ['ya','已经','先后顺序','哪个词表示已经','ya 表示到打电话那一刻，他已经睡下。'],
      ['se había acostado.','他已经睡下了','更早发生的事','哪件事发生得更早','había 和 acostado 一起说更早发生的事。睡下在前，打电话在后。']
    ],
    553:[
      ['Mi madre','我妈妈','主语','谁在说','这里是妈妈说话。后面会出现另一个主语。'],
      ['dice que','说','引出内容','用什么引出她说的话','dice 表示她说，que 引出她所说的完整内容。'],
      ['la cena','晚饭','所说内容的主语','妈妈说的是什么东西','在妈妈说的那句话里，准备好了的是晚饭。'],
      ['está lista.','准备好了','状态','晚饭怎么样了','表示准备就绪用 estar listo。这里搭配阴性的 cena，写成 está lista。']
    ],
    554:[
      ['Como mañana es fiesta,','因为明天放假','原因','为什么不上课','Como 放在这个分句开头引出原因。mañana 在这里指明天。'],
      ['no hay','没有','否定','怎么表示没有','把 no 放在 hay 前面，表达没有。'],
      ['clase.','课','结果中的事物','明天没有什么','no hay clase 合起来表示不上课。']
    ],
    555:[
      ['Quiero','我想','愿望','是谁有什么愿望','quiero 说出我的愿望。要做后面这件事的人是你。'],
      ['que','引出愿望内容','连接','哪一个词把两个人的动作连起来','我想，你来听。两边动作的人不同，在这里用 que 接下去。'],
      ['me escuches.','你听我说','希望对方做的事','希望谁听谁说','me 指我。这里是在表达愿望，所以说 escuches，叫作虚拟式。']
    ],
    556:[
      ['Espero que','我希望','祝愿','怎样开始表达祝愿','用 Espero que 引出对别人美好的祝愿。'],
      ['tengas','你有','愿望中的动作','希望谁有这样的经历','说的是希望你有，tener 在这里用虚拟式 tengas。'],
      ['un buen viaje.','一段愉快的旅程','祝愿内容','希望旅途怎样','bueno 放到阳性单数名词 viaje 前，变成 buen。整句可以译成“祝你旅途愉快”。']
    ],
    557:[
      ['Es normal','很正常','评价','先给出怎样的评价','说话人先表明看法，再说觉得什么事情正常。'],
      ['que estés','你处在','引出被评价的事','用什么引出你的状态','Es normal que 后面是在评价一种情况，这里用 estar 的虚拟式 estés。'],
      ['nervioso.','紧张的','状态','是什么状态','nervioso 形容紧张的状态。对女性说可以用 nerviosa。']
    ],
    558:[
      ['No abras','别打开','劝阻','怎样请对方别做某事','对熟悉的一个人说“别打开”，用 no 加上 abras。'],
      ['la ventana,','窗户','动作对象','别打开什么','ventana 是阴性单数名词，前面这里用 la。'],
      ['que hace frío.','因为天冷','原因','为什么不要开窗','这里 que 用来解释原因。把 hace frío 连在一起理解成“天气冷”。']
    ],
    559:[
      ['Cuando termines','等你完成','将来的时间','等到什么时候','事情还没有发生。用 cuando 说将来的这一刻，terminar 在这里用虚拟式 termines。'],
      ['los deberes,','作业','动作对象','要完成什么','terminar los deberes 连起来就是完成作业。'],
      ['podrás jugar.','你就能玩了','之后的事','之后能做什么','podrás 是 poder 的将来形式。后面的 jugar 仍用原形。']
    ],
    560:[
      ['Creo que','我觉得','看法','怎样引出自己的看法','creo 说出自己的判断，que 后面接判断的内容。'],
      ['tienes','你有','判断中的动作','这句话说的是谁','词尾告诉你说的是你。这里肯定地表达看法，用平常陈述事实的 tienes。'],
      ['razón.','道理','固定搭配','有道理怎么说','tener razón 连起来表示说得对。把 tienes razón 译成“你说得对”。']
    ]
  }
  // One short transfer task, limited to single personal pronouns that have
  // an explicit referent. Expletive "it" in weather and time is excluded.
  function swap(part){
    if(!['S','O'].includes(part.role))return null
    const word=part.en.replace(/[.,?!]$/,'').toLowerCase(),meaning=part.gloss
    const pair=[
      ['I','me',['我']],['We','us',['我们']],['He','him',['他']],
      ['She','her',['她']],['They','them',['他们','她们','它们']],
      ['You','you',['你','你们']],['It','it',['它']]
    ].find(x=>x[2].includes(meaning))
    const subject=part.role==='S'
    if(!pair||pair[subject?0:1].toLowerCase()!==word)return null
    const [s,o]=pair,same=s.toLowerCase()===o
    const who=s==='I'||s==='We'?'She':'I'
    const en=subject?who+' can see ___.':s==='It'?'___ is here.':'___ can see her.'
    const zh=subject?(who==='I'?'我':'她')+'能看见'+meaning+'。':meaning+(s==='It'?'在这里。':'能看见她。')
    const form=subject?o:s
    const distractor=subject?(s==='I'?s:s.toLowerCase()):o[0].toUpperCase()+o.slice(1)
    const options=same?['不变','要变']:subject?[form,distractor]:[distractor,form]
    const answer=same?'不变':form
    const explanation=subject?
      '原句在说谁？“'+meaning+'”。'+s+' 在句中作主语，代词作主语时的写法叫主格。':
      '动作涉及“'+meaning+'”。这个角色叫宾语，代词在这里的写法叫宾格。'
    const why=subject?'“'+meaning+'”是被看见的对象，作宾语，用宾格 '+o+'。':
      '现在说的是“'+meaning+'”，作主语，用主格 '+s+'。'
    const hint=same?'这个词的主格和宾格拼法一样。':subject?
      '想一想，“'+meaning+'”是看的人，还是被看见的对象？':'先找一找，这句在说谁？'
    return {en,zh,answer,options,form,explanation,why,hint,same}
  }
  function read(id) {
    if(lensMatches(id)){
      const data=LensText.parse(LensNotes[id].rows[u.age||0])
      return data.parts.map(part=>{
        const change=swap(part)
        return {text:part.en,gloss:part.gloss,label:LensText.roles[part.role][1],
          prompt:LensText.roles[part.role][0],note:change?.explanation||LensText.explain(part,id,u.age||0),change}
      })
    }
    const parts=spanish[id]
    if(!parts||tongue(id)!=='es'||parts.map(p=>p[0]).join(' ')!==example(id))return null
    return parts.map(([text,gloss,label,prompt,note])=>({text,gloss,label,prompt,note}))
  }
  return {read}
})()
