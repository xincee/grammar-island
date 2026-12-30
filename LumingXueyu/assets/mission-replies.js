// This is a finite, auditable phrase list. For each of the two branches the
// five rows are: opening, useful reply, misunderstanding, next useful reply,
// next misunderstanding. Never infer a decision from a keyword in a sentence.
const MissionReplies=(()=>{
  const S=typeof SceneStudy==='undefined'?require('./scene-study.js'):SceneStudy
  const extra={
    k01:`What’s your name?|May I ask your name?|Can you tell me your name?
I’m Lucy.|My name is Lucy.|No, my name is Lucy.|No, I’m not. I’m Lucy.
I’m Sam.|Yes, my name is Sam.|Yes, I am.
No, it’s my friend’s ball.|It belongs to my friend.|It’s my friend’s.|It’s my friend’s ball.
It’s mine.|That’s my ball.|Yes, it’s my ball.
Hi, I’m Lucy.|Hello, my name is Lucy.|I’m Lucy. What’s your name?
I want to play ball.|Let’s play with the ball.|Play ball.|Ball.
I want to fly a kite.|Let’s fly a kite.|The kite.
It’s my friend’s.|It belongs to my friend.|It’s not mine. It’s my friend’s.
It’s mine.|That’s my ball.|Yes, it’s my ball.`,
    k02:`What colors are they?|What colour are they?|Can you tell me the colors?
Blue.|The blue hat.|Can I see the blue one?|I’d like the blue one.
Red.|The red hat.|Show me the red one.
No, it belongs to my friend.|No, it’s my friend’s.|It’s my friend’s hat.|It’s my friend’s.
Yes, it’s mine.|That’s my hat.|It’s mine.
Does one have a star?|Which one has a star?|Is there a star on a hat?
The one with the star.|Show me the one with a star.|The one with a star.|The star.
The one with a cat.|Show me the one with the cat.|The cat.
Yes.|Yes, it is.|That’s right.|Yes, that’s the right color.
No.|No, it’s red.|I want a red hat.`,
    k06:`I’d like some apples.|Do you have apples?|Apples.|Some apples.
Two apples.|I want two apples.|I’d like two.|I need two.|2|2 apples
One apple.|I want one apple.|Just one.|1|1 apple
A banana.|I’d like a banana.|One.|I’d like one banana.|1 banana
Two.|Two bananas.|I need two bananas.|2 bananas
Can I have a banana?|One banana.|A banana.|I’d like a banana.
Two apples.|Yes, two.|Yes, I’d like two apples.|I need two apples.|2 apples
No.|Just the banana.|No apples.
No.|No, I have one.|No, I have a bag.|I have my own bag.|No, I don’t.
Yes.|I need a bag.|Yes, I do.`,
    j11:`What time is guitar club?|When is the guitar club?|When can I play guitar?
I’d like to join the beginners.|I’ll come at four.|The beginners at four.|Can I join at four?
I’ll join the band.|I’ll come at five.|The band at five.
Two.|Two seats.|A seat for me and one for my friend.|Two of us.|2 seats
One.|Just one.|One seat.|Only one for me.
What about the singing club?|When does the singing club meet?|I want to sing.
Wednesday.|Wednesday is good for me.|I can come on Wednesday.|Let’s meet on Wednesday.
Friday.|Friday works for me.|I can come on Friday.
No, I’ll bring a friend.|Can I bring a friend?|I’m coming with a classmate.|No, there will be two of us.
Yes.|I’ll come alone.|Just me.|I’ll come by myself.`,
    j09:`Can I borrow it on Friday?|Is it available on Friday?|Could I use it on Friday?
Monday.|I’ll give it back on Monday.|I can bring it back on Monday.|I’ll return the camera on Monday.
Tuesday.|I need it until Tuesday.|Could I return it on Tuesday?
The charger.|Can I borrow the charger?|I need a charger.|Could I have the charger?
The bag.|A spare bag.|Just the bag.
Can I borrow the charger too?|Can I have the charger too?|May I borrow the charger?
Friday.|I need it on Friday.|On Friday.|We need them on Friday.
Thursday.|I need it on Thursday.|On Thursday.
Monday.|On Monday.|I’ll return both on Monday.|I’ll return them on Monday.
Sunday.|On Sunday.|I’ll give them back on Sunday.`,
    j07:`How about playing at school?|What about the school gym?|Can we play in the gym at school?
The gym.|Let’s play in the gym.|The school gym.|Let’s play indoors.
The outdoor court.|Let’s play outside.|Let’s use the outdoor court.
Three.|At three.|Let’s start at three.|Three in the afternoon.|3 pm|At 3
Ten.|At ten.|Let’s start at ten.|Ten in the morning.|10 am
Can we go to the sports center?|How about the sports centre?|Let’s try the sports center.
Saturday.|Saturday at two.|Let’s play on Saturday.|Let’s book Saturday at two.
Sunday.|Sunday at four.|Let’s book the Sunday one.
No, the indoor court.|The indoor court.|Let’s play indoors.|It’s the indoor court.|No, indoors.
Yes, the outdoor court.|The outdoor court.|Yes, let’s play outside.`,
    j10:`Can I try the blue ones?|I’d like to try the blue pair.|How about the blue ones?
The gray ones.|I’ll try the gray ones.|Can I try the grey pair?|I’d like the gray ones instead.|The grey ones.
The blue ones.|I’ll buy the blue pair.|I want the blue ones.
Size forty.|No, size forty.|I need size forty.|Size 40|40|No, I need size 40.
Yes, forty-one.|Forty-one.|Size forty-one.|41
Do you have the black ones in size forty?|Do you have black in size 40?|How about the black pair?
I’ll take the last pair.|I need them today.|I’ll take them now.|Today.
Next week.|I’d like a new pair next week.|Please order a new pair.
Just the shoes.|No.|No socks.|I only need the shoes.|No, just the shoes.
Yes.|I’ll take the socks too.|Add the socks.`,
    j14:`When is the robot tour?|What time is the robot tour?|What time does the robot tour start?
The English tour.|At ten.|The ten o’clock tour.|Ten.|10 am|We’ll take the English tour.
At eleven.|Eleven.|The French tour.|11 am
Three.|For three.|We need three places.|Three tickets.|3|3 places
One.|One place.|Just one.|1
Is there a talk in English about space?|What about the space talk?|Is the space talk in English?
The early one.|The first one.|The ten o’clock talk.|The one at ten.|We’ll take the earlier one.
The later one.|The second talk.|The one at eleven.
Three.|For three.|Three students.|There are three of us.|3
Two.|For two.|Two students.|2`,
    s01:`Can we quote you on why you returned?|Could we quote you about coming back?|Why did you come back?
We’ll just use your job title.|We won’t print your name.|We’ll leave your name out.|We’ll call you a local teacher.
We’ll use your full name.|We’ll print your name and job title.
Of course, we’ll send it to you first.|We’ll let you check it before printing.|You can check it before we publish it.|We’ll send it before publication.
We’ll send it after publication.|You’ll get a copy after we publish it.
What does teaching here mean to you?|How do you feel about teaching here?|Could you tell us about teaching here?
We’ll leave out the school’s name.|We won’t name the school.|We’ll leave the name of the school out.
We’ll include the name of the school.|We’ll print the school’s name.
We’ll send it to you first and use your first name.|We’ll wait for your approval and use your first name.|We’ll use only your first name and send you the quote first.
We’ll publish it right away.|We’ll use your full name and publish it now.`,
    s05:`Can we borrow a stand?|Could we use a different stand?|Is there another stand we could borrow?
Let’s get the small one at eight.|We’ll take the small one.|The smaller one at eight.|Let’s borrow the smaller one.
Let’s wait until ten.|The big one.|Let’s take the large stand.
Against the wall.|By the side wall.|Let’s put it against the side wall.|Against the side wall.
In the doorway.|By the entrance.|Let’s put it in the doorway.
Could we hang the posters on the wall?|Let’s put the posters on the wall.|Can we change the layout?
The back wall.|Let’s put them on the back wall.|We can use the back wall tonight.
The front wall.|Let’s use the front wall.
In the storeroom.|Let’s put them in the storeroom.|The storeroom.|Put them in the storeroom.
In front of the door.|Stack them in the doorway.|Let’s put them in front of the door.`,
    s07:`What was the score?|Can we check the score first?|Let’s start with the score.
We scored fifty points.|We scored 50.|We had fifty.|We had 50 points.|We scored fifty.
We were ahead by one.|We were one point ahead.|We had fifty-two.
No.|No, it didn’t.|The score stayed the same.|No, the shot missed.
Yes.|Yes, we scored.|We took the lead.
Can I see the last play?|Can we watch the video?|Let’s look at the last shot.
She shot first.|The shot came first.|She took the shot first.|The ball left her hand first.
The buzzer came first.|The buzzer sounded first.|She shot after the buzzer.
We lost by one point.|We lost by a point.|Our team lost by one point.|We lost by a single point.
We won.|We won at the buzzer.|Our team won at the last second.`,
    a06:`What’s in the noodles?|What do the noodles come with?|Can you tell me what’s in the noodles?|What kind of noodles do you have?|Do the noodles have meat?|I’m interested in the noodles.|Tell me about the noodles.
Mushrooms instead of beef, no chili.|No beef or chili, just mushrooms.|Could you replace the beef with mushrooms and leave out the chili?|Can I have mushrooms instead of beef and no chili?|No meat, no chili, just mushrooms.|Mushrooms, no beef and no chili.|Please replace the beef with mushrooms and leave out the chili.|Can you replace the beef with mushrooms and leave out the chili?|No beef, no chili, just mushrooms.|Can I get mushrooms instead of beef, with no chili?
Keep the beef and add mushrooms.|I’ll have beef noodles with mushrooms.|Add mushrooms and keep the beef.|Beef noodles with extra mushrooms.|Keep the beef and add some mushrooms.
To go.|Takeaway.|Takeout.|For takeout.|I’ll take it to go.|Can you pack it up?|To go, please. Is that thirty-seven yuan?|To go. That’s 37 yuan, right?|Can I get it to go?|I’d like it to go.|To take away.
For here.|I’ll eat here.|I’d like to eat here.|Dine in.
Do you have a vegetarian rice bowl?|Can I have a vegetarian rice bowl?|Is there a rice bowl without meat?|Can I get the rice bowl without meat?|What’s in the rice bowl?|Can I get a vegetarian rice bowl?|Do you have a meat-free rice bowl?
No sauce.|Without the sauce.|Without sauce.|The tofu bowl without the sauce.|I’ll have the tofu without sauce.|Can I get it without the sauce?|A tofu bowl with no sauce.|Leave out the sauce.|No sauce on the tofu bowl.|I’d like the tofu bowl without sauce.|Can I have the tofu bowl without sauce?
Extra sauce.|Add extra sauce.|With extra sauce.|More sauce.|I’ll have extra sauce.
No, just the rice bowl to go.|No, thanks. To go.|No drink. To go.|Just the rice bowl to go.|No drink, just the bowl to go.|No, thanks. Just the rice bowl.|Just the rice bowl.|No.|No drink.|Just the tofu bowl to go.
Yes.|Yes, a drink.|I’ll have a drink too.|Add the drink.|Yes, add a drink.`,
    a07:`What time is that in London?|What’s the time difference?|What time is it in London when it’s eight pm in Shanghai?
One in the afternoon, London time.|One pm London time.|1 pm London time.|Let’s meet at one London time.|One o’clock in London.|One in the afternoon in London.
Eight pm London time.|8 pm London time.|Let’s meet at eight in the evening in London.
Tuesday, not Thursday.|Tuesday at one.|It should be Tuesday.|I meant Tuesday.|The time is right, but the day is Tuesday.|No, Tuesday.
Yes, Thursday is fine.|Thursday at one.|Yes, that’s right.
What times are available in Shanghai time?|Can you tell me the options in Shanghai time?|Can we use Shanghai time?
Eight in the evening.|Eight pm.|8 pm|At eight in the evening.|Tuesday at eight pm Shanghai time.|Tuesday evening.|Let’s meet at eight in the evening.
Eight in the morning.|Eight am.|8 am|Tuesday morning.
Update the link.|Please update the meeting link.|Send the new link.|Let’s meet online.|Update the link and send the invitation.
Reserve a room.|Let’s meet in person.|Please book a meeting room.`,
    a09:`Can I have a cat in the studio?|Are cats allowed in the studio?|Is the studio pet friendly?|What about the studio?
Eight hundred and fifty a month?|So it’s eight hundred and fifty dollars?|Is that 850 dollars a month?|So 850 a month?|Is it 850 in total?|850 dollars.|850
So it’s eight hundred dollars in total?|800 dollars.|800|Is it 800 a month?
The first.|The first of next month.|I’d like the first.|On the first.|I’d like to move in on the first of next month.
The fifteenth.|On the fifteenth.|The middle of next month.
How much is the one bedroom?|How much does the one-bedroom cost?|What’s the rent for the one-bedroom apartment?
No parking. Can I bring my cat?|No parking. Are cats allowed?|I don’t need parking. Can I have a cat?|Without parking. Is a cat allowed?|I won’t need parking. Can I bring a cat?
I’ll take the parking space.|I need parking.|With parking.
No, the first is perfect.|No, the first works for me.|No, that’s fine.|The first is perfect.|No, I’d like to move in on the first.
Yes, it’s too early.|Can we wait another month?|Yes, let’s wait a month.`,
    a12:`How much is the standard blend?|What’s the price for a hundred bags of the standard blend?|Can you quote the standard blend?
Is that 460 dollars including shipping?|So that’s 460 in total?|Four hundred and sixty dollars in total?|Is that four hundred and sixty dollars including shipping?|460 dollars delivered?|460
Is that four hundred including shipping?|400 in total?|400
Thursday.|Thursday delivery.|Please deliver on Thursday.|We need it on Thursday.|Please deliver the order on Thursday.|Delivery on Thursday.
Ship it on Friday.|Please ship on Friday.|Friday.
How much is the dark roast with delivery?|What’s the delivered price for the dark roast?|How much is the dark roast?
One hundred bags.|A hundred bags.|We’ll take a hundred bags.|We’ll order one hundred bags.|100 bags.|We’ll take 100 bags.|Exactly a hundred.
A hundred and ten bags.|110 bags.|We’ll take a hundred and ten bags.
Wednesday.|Wednesday is fine.|Wednesday works for us.|Please deliver on Wednesday.|We’ll take the free delivery on Wednesday.|Wednesday is fine. Please confirm in writing.
Tomorrow.|Express delivery.|Let’s go with express delivery.|We need it tomorrow.`,
    e04:`Estoy junto a la fuente.|Estoy en la fuente.|Estoy cerca de la fuente.
La del centro.|La fuente de la plaza del centro.|En la plaza del centro.|La primera.
La fuente del parque.|En el parque.|La segunda.
Azul.|Es azul.|Mi chaqueta es azul.|Llevo una chaqueta de color azul.
Roja.|Es roja.|Llevo una chaqueta roja.
¿Ves el café?|¿Puedes ver el café de la plaza?|¿Dónde está el café de la plaza?
Fuera.|Estoy fuera.|Estoy al lado de la fuente.|Fuera, junto a la fuente.|Estoy fuera del café.
Dentro.|Estoy dentro.|Dentro del café.
Te espero aquí.|Te espero en la fuente.|Me quedo aquí.|Aquí te espero con mi chaqueta azul.
Voy a la puerta.|Voy al café.|Voy a la entrada del café.`,
    e07:`¿Cuándo llega el tren?|¿A qué hora llega el tren a la playa?|¿Qué horario tiene el tren?
El primero.|El primero para dos.|Dos para el primero.|Dos billetes para el primer tren.|Dos billetes para el de las diez y media.|Queremos el primer tren.
El segundo.|Dos para el segundo.|Dos billetes para el segundo tren.
Solo ida.|Solo de ida.|De ida.|Dos billetes de ida.|Dos de ida.|Solo quiero la ida.|Únicamente de ida.
Ida y vuelta.|De ida y vuelta.|Dos de ida y vuelta.
¿Hay autobús directo?|¿Hay un autobús directo?|¿Hay un bus directo a la playa?|¿El autobús va directo a la playa?
El directo.|El autobús directo.|Preferimos el directo.|Queremos el directo.|Dos para el directo.|El que llega a las once.
El que hace paradas.|El de las once y cuarto.|Queremos el que hace paradas.
No, dos billetes de ida.|Dos de ida.|Dos personas, solo ida.|No, solo ida para dos personas.|Dos billetes de ida.|Para dos, solo ida.|No, dos de ida.
Sí.|Una persona, ida y vuelta.|Un billete de ida y vuelta.`,
    e09:`¿La comedia es en versión original?|¿Hay una comedia en versión original?|¿A qué hora es la comedia?
La de las seis.|A las seis.|La sesión de las seis.|Vamos a la de las seis.|La de las seis con subtítulos.
La de las ocho.|A las ocho.|La doblada.
Dos.|Compra dos.|Dos entradas.|Una para cada uno.
Una.|Solo una.|Una entrada.
¿Cuánto dura la de aventuras?|¿Y la película de aventuras?|¿A qué hora empieza la película de aventuras?
La de las siete.|A las siete.|Vamos a la de las siete.|La primera.
La de las nueve.|A las nueve.|La segunda.
El sábado.|Para el sábado.|No, el sábado.|No, para el sábado a las siete.|El sábado a las siete.|El sábado, no el domingo.
Sí, el domingo.|El domingo.|El domingo a las siete.`,
    e16:`Antes dibujaba, ahora hago fotos.|Antes dibujaba mucho. Ahora me gusta hacer fotos.|Ahora hago fotos.|Ahora me gusta la fotografía.
El mes pasado.|Empecé el mes pasado a hacer fotos.|Empecé a hacer fotos el mes pasado.|El mes pasado empecé.
El mes que viene.|Voy a empezar el mes que viene.|Empezaré el próximo mes.
¿Y el domingo?|¿Podemos quedar el domingo en el parque?|¿Quedamos el domingo?|¿Mejor el domingo?|Prefiero el domingo.|El domingo en el parque.
Sí, el sábado.|El sábado.|Sí, nos vemos en el parque el sábado.
Empecé a hacer fotos el mes pasado. ¿Y tú?|Empecé con la fotografía el mes pasado.|El mes pasado empecé a hacer fotos.
Dibujaba.|Antes dibujaba.|Dibujaba mucho.|Solía dibujar.|Antes dibujaba mucho.
Mañana voy a dibujar.|Dibujaré mañana.
En el parque.|Vamos al parque.|Quedamos en el parque.|Me gustaría hacer fotos en el parque.
En la estación.|Quedamos en la estación.|En la estación de tren.`,
    e18:`¿De parte de quién?|¿Quién llama?|¿Quién habla?|No está. ¿Quién llama?
Antes de las cinco.|Le diré que la llame antes de las cinco de la tarde.|Le digo que la llame antes de las cinco.|Le diré que llame antes de las cinco.
Después de las cinco.|Le diré que llame después de las cinco.
Ana debe llamar a Lorena de la librería antes de las cinco.|Ana tiene que llamar a Lorena antes de las cinco.|Que Ana llame a Lorena antes de las cinco.|Ana llamará a Lorena antes de las cinco.
Lorena llamará a Ana antes de las cinco.|Lorena volverá a llamar.
¿Quiere dejar un mensaje?|¿Quiere dejar un recado?|¿Puedo tomar un mensaje?|¿Le puedo dar algún recado?
A las cuatro.|Entonces es a las cuatro.|¿A las cuatro?|Empieza a las cuatro.|Mañana a las cuatro.
A las tres.|Sigue siendo a las tres.|Mañana a las tres.
Lorena ha llamado. La reunión es mañana a las cuatro. Hay que llevar el informe.|Lorena llamó. Mañana a las cuatro hay que llevar el informe a la reunión.|Lorena dice que la reunión es mañana a las cuatro y que hay que llevar el informe.|Lorena ha dicho que traigas el informe a la reunión de mañana a las cuatro.
Hoy a las cuatro hay que dejar el informe en casa.|Lorena dice que deje el informe en casa hoy.`
  }

  const simplify=(text,lang)=>{
    const value=text.normalize('NFKC').replace(/[‘’]/gu,"'")
      .replace(/\b(i|we)'d (?=like|prefer|rather)/giu,'$1 would ')
    const words=S.tokens(value,lang)
    const ends=lang==='es'?[['por','favor'],['muchas','gracias'],['gracias']]:
      [['please'],['thank','you'],['thanks']]
    // Courtesy at phrase boundaries is optional. Retain every other word,
    // including negation, quantities, modifiers and the order of a correction.
    for (const end of ends) {
      if (words.length>end.length && end.every((w,i)=>words[i]===w)) words.splice(0,end.length)
      if (words.length>end.length && end.every((w,i)=>words.at(i-end.length)===w)) words.splice(-end.length)
    }
    return words.join(' ')
  }
  function options(m,run) {
    const pairs=extra[m.id].split('\n')
    const make=(line,index)=>({line,forms:[line.text,...pairs[index].split('|')]})
    if (!run) return m.paths.map((path,i)=>make(path.start,i*5))
    const q=m.paths[run.path].steps[run.step], pos=run.path*5+1+run.step*2
    return [make(q.reply,pos),make(q.detour,pos+1)]
  }
  // A clue is a follow-up question, not a semantic verdict. Only offer one
  // when part of a multi-constraint task is visible in the submitted phrase.
  const checks={
    'k01-0-0':[/\bno\b/,/\blucy\b/,'说完 No，还可以告诉米娅你的名字。'],
    'k02-0-1':[/\bhat\b/,/\bfriend/,'还记得是谁的帽子吗？可以用 my friend’s 表明主人。'],
    'k06-1-0':[/\bapples?\b/,/\b(two|2)\b/,'苹果要几个？数量放在 apples 前面。'],
    'j11-0-1':[/\bseats?\b/,/\b(two|2)\b/,'记得把同学也算进去。可以说 two seats。'],
    'j09-1-1':[/\b(return|back)\b/,/\bmonday\b/,'周末过后是哪一天？别忘了说明归还日期。'],
    'j07-1-1':[/\b(court|play)\b/,/\bindoors?\b/,'下雨时应该确认哪种场地？indoor 表示室内。'],
    'j10-0-1':[/\bsize\b/,/\b(forty|40)\b/,'核对尺码。任务需要四十码，留意 forty 的拼写。'],
    'j14-1-0':[/\b(talk|tour)\b/,/\b(earl\w+|ten|10|first)\b/,'中午前要离开展馆，试试明确选择较早的那一场。'],
    's01-0-1':[/\b(send|mail|check|approve)\b/,/\b(before|first)\b/,'对方希望在付印前看引语。可以用 before 说清先后。'],
    's05-0-0':[/\bstand\b/,/\b(small\w*|eight|8)\b/,'要在九点前布置好。哪种展架能在八点拿到？'],
    's07-1-0':[/\b(buzzer|shot)\b/,/\b(before|first)\b/,'哪件事先发生？用 first 或 before 交代先后。'],
    'a06-0-0':[
      [/\b(meat|beef|mushrooms?)\b/,/\b(chil+l?i|spicy|hot|spice)\b/,'别忘了不吃辣。还可以加上 no chili。'],
      [/\b(chil+l?i|spicy|hot|spice)\b/,/\bmushrooms?\b/,'还要把牛肉换成蘑菇。试试 mushrooms instead of beef。'],
      [/\b(mushrooms?|chili)\b/,/\b(beef|meat)\b/,'再把不吃肉说清楚。加蘑菇和用蘑菇换掉牛肉，意思不同。']
    ],
    'a06-0-1':[/\b(37|thirty|yuan|box)\b/,/\b(to go|take\w*)\b/,'除了核对费用，还要说清是打包带走。可以用 to go。'],
    'a06-1-0':[/\b(rice|tofu|bowl)\b/,/\bsauce\b/,'辣味来自酱汁。要说不加酱汁，可以用 without sauce。'],
    'a06-1-1':[/\b(drink|beverage)\b/,/\b(no|not|just|only|skip)\b/,'算算加上饮料的总价。想婉拒，可以说 No, thanks。'],
    'a07-0-0':[/\b(one|1|afternoon)\b/,/\blondon\b/,'两地用的时间不同。再加上 London time 确认时区。'],
    'a07-0-1':[/\b(one|1|right|day)\b/,/\btuesday\b/,'除了时间，还要核对周几。用 Tuesday 更正日期。'],
    'a07-1-0':[/\b(eight|8)\b/,/\b(evening|pm|night)\b/,'早晚都有八点。别忘了说 in the evening。'],
    'a09-1-0':[
      [/\bparking\b/,/\b(cats?|pet)\b/,'车位之外，还得确认可不可以带猫。试试 Is a cat allowed?'],
      [/\b(cats?|pet)\b/,/\bparking\b/,'确认宠物规定的同时，别忘了拒绝可选车位。']
    ],
    'a12-0-0':[/\b(400|four hundred)\b/,/\b(sixty|60|shipping|delivery)\b/,'报价还有每单六十美元的运费，要一起算进来。'],
    'a12-0-1':[/\b(ship|shipping)\b/,/\b(arrive|deliver\w*)\b/,'发货日和到货日不同。试着用 deliver 确认送达时间。'],
    'e04-1-1':[/\b(chaqueta|azul)\b/,/\b(aqui|espero|quedo)\b/,'说明你会留在原处等她。可以用 Te espero aquí。'],
    'e07-0-1':[/\b(billetes?|dos)\b/,/\bida\b/,'需要单程票。用 solo ida 说明票种。'],
    'e07-1-1':[
      [/\b(ida|viaje|vuelta)\b/,/\b(dos|2)\b/,'别忘了说明有两个人。可以说 para dos。'],
      [/\b(dos|2)\b/,/\bida\b/,'两个人都只要单程。加上 solo ida 说明票种。']
    ],
    'e09-1-1':[/\b(siete|7|domingo)\b/,/\bsabado\b/,'时间之外，别忘了纠正日期。周六是 sábado。'],
    'e16-0-1':[/\b(parque|qued\w+|sabado)\b/,/\bdomingo\b/,'想改到周日，可以问 ¿Y el domingo?'],
    'e18-0-1':[
      [/\b(llam\w*|cinco)\b/,/\blorena\b/,'复述时还要提到回电对象。她叫 Lorena。'],
      [/\blorena\b/,/\bantes\b/,'还需要说明期限。antes de las cinco 表示五点之前。']
    ],
    'e18-1-1':[
      [/\b(reunion|manana|cuatro)\b/,/\binforme\b/,'还要转告安娜带报告。可以用 llevar el informe。'],
      [/\binforme\b/,/\bmanana\b/,'别漏掉会议日期。mañana 表示明天。'],
      [/\binforme\b/,/\bcuatro\b/,'别漏掉会议的新时间。用 a las cuatro 确认。']
    ]
  }
  const plain=v=>v.normalize('NFD').replace(/\p{M}/gu,'')
  function clue(m,r,input) {
    if (!r) return
    const rules=checks[m.id+'-'+r.path+'-'+r.step]
    if (!rules) return
    const lower=plain(input)
    for (const [has,missing,note] of (Array.isArray(rules[0])?rules:[rules]))
      if (has.test(lower)&&!missing.test(lower)) return note
  }
  function spelling(a,b) {
    const left=a.split(' '), right=b.split(' ')
    if (left.length!==right.length) return
    const index=left.findIndex((w,i)=>w!==right[i])
    if (index<0 || left.some((w,i)=>i!==index&&w!==right[i])) return
    const x=left[index],y=right[index]
    if (!/^\p{L}{4,}$/u.test(x)||!/^\p{L}{4,}$/u.test(y)||Math.abs(x.length-y.length)>1) return
    let i=0
    while (x[i]===y[i]) i++
    const one=x.slice(i+Number(x.length>=y.length))===y.slice(i+Number(y.length>=x.length))
    const swapped=x[i]===y[i+1]&&x[i+1]===y[i]&&x.slice(i+2)===y.slice(i+2)
    if (one || swapped) return y
  }
  const unknown='这句还没收录。可以换种说法、看提示或改用选项。'
  function match(m,run,draft) {
    const text=String(draft??'').trim().normalize('NFKC')
    if (!text) return {note:'先写一句想说的话。'}
    const money=(m.id==='a09'||m.id==='a12')&&run?.path===0&&run.step===0
    if (text.includes('$')&&(!money||!/^[\x24]\s*\d+[.?!]?$/.test(text))) return {note:unknown}
    if (text.length>320 || /[^\p{L}\p{M}\p{N}\s.,¿¡!?'’‘:…$\-–—]/u.test(text) ||
        /[-−–—]\s*\d|\d[.,:]\d/.test(text)) return {note:unknown}
    const input=simplify(text,m.lang)
    if (!input) return {note:'先写一句想说的话。'}
    const near=new Set()
    const candidates=options(m,run)
    let accent=false
    for (const [index,{line,forms}] of candidates.entries()) {
      for (const form of forms) {
        const target=simplify(form,m.lang)
        if (input===target) return {index,line}
        if (m.lang==='es' && plain(input)===plain(target)) accent=true
        const term=spelling(input,target)
        if (term) near.add(term)
      }
    }
    if (accent) return {helped:true,note:'这句很接近。请检查重音和 ñ，再试一次。'}
    if (near.size===1) return {helped:true,note:'你想写的是「'+[...near][0]+'」吗？核对一下拼写，或换种说法。'}
    const tip=clue(m,run,input)
    return tip ? {helped:true,note:'暂时无法核对这句。'+tip} : {note:unknown}
  }
  function cue(m,run) {
    if (!run) return '可以先说「'+m.paths.map(p=>p.start.zh).join('」或者「')+'」'
    const target=m.paths[run.path].steps[run.step].reply
    const words=S.words(target.text)
    return '想办法表达「'+target.zh+'」'+(words.length>2?' 可以试试用 '+words[0]+' 开头。':'')
  }
  return {options,match,cue,simplify}
})()
if (typeof module!=='undefined') module.exports=MissionReplies
