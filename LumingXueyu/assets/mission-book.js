// A mission is a small authored conversation, not a chatbot. Both opening
// questions are useful. The question you ask determines what you hear, what
// reply will work and how the other speaker reacts to a misunderstanding.
const MissionBook = (() => {
  // Header: title, constraint, other speaker and unit. Each branch has a
  // learner opening, two sets of prompt / reply / detour / consequence / cue,
  // and the partner's closing confirmation. Only known lines become speech.
  const source={
    k01:`一起玩球|你叫露西。找米娅一起玩，别把朋友的球当成自己的。|Mia
Hi! Do you want to play with me?|嗨！想和我一起玩吗？
Yes! What’s your name?|好呀！你叫什么名字？
I’m Mia. Are you Sam?|我是米娅。你是萨姆吗？
No, I’m Lucy.|不，我是露西。
Yes, I’m Sam.|对，我是萨姆。
Hi, Sam!|你好，萨姆！
对方认错了人。先说 No，再介绍自己的名字。
Is this your ball, Lucy?|露西，这是你的球吗？
No, it’s my friend’s.|不，是我朋友的。
Yes, it’s mine.|是的，是我的。
OK. Here’s your ball.|好吧，给你你的球。
mine 是“我的”。球属于朋友，可以说 my friend’s。
Let’s ask your friend to play, too!|也叫上你朋友一起玩吧！
Sure! I’m Lucy. And you?|好呀！我是露西。你呢？
I’m Mia. I have a kite. Do you want to play ball or fly a kite?|我是米娅。我有一只风筝。你想打球还是放风筝？
Let’s play ball.|我们打球吧。
Let’s fly the kite.|我们放风筝吧。
Great! Here’s the kite.|好呀！给你风筝。
想玩球要说 play ball。fly the kite 会让米娅去拿风筝。
Is that your ball over there?|那边那个是你的球吗？
It’s my friend’s ball.|那是我朋友的球。
It’s my ball.|那是我的球。
Can I play with your ball?|我可以玩你的球吗？
my ball 和 my friend’s ball 的主人不同。说清是谁的球。
Let’s get my ball, then!|那我们去拿我的球吧！`,
    k02:`帮同桌找帽子|同桌的帽子是蓝色的，上面有一颗星星。请替他找回来。|Ella
I found two hats. Can you help me?|我找到了两顶帽子。你能帮我吗？
What color are they?|它们是什么颜色的？
One is red and one is blue. Which one do you want to see?|一顶是红的，一顶是蓝的。你想看哪顶？
The blue one, please.|请给我看看蓝色的。
The red one, please.|请给我看看红色的。
Look! This one is red.|看！这顶是红色的。
blue 才是蓝色。选 red 会拿到另一顶。
There’s a star on it. Is this your hat?|上面有颗星。这是你的帽子吗？
No, it’s my friend’s hat.|不，是我朋友的帽子。
Yes, it’s my hat.|对，是我的帽子。
Here you are. Your hat is very nice!|给你。你的帽子真好看！
找到的是同桌的帽子。回答 Is this your hat? 时要说清楚主人。
Please take it to your friend.|请把它带给你的朋友。
Is there a star on one of them?|有一顶上面有星星吗？
Yes. One has a star. The other has a cat.|有。一顶有星星，另一顶有小猫。
Can I see the one with a star?|我可以看看有星星的那顶吗？
Can I see the one with a cat?|我可以看看有猫的那顶吗？
Sure. Look at the little cat!|好呀。看这只小猫！
with a star 是“有一颗星的”。图案也是找东西的线索。
It’s blue. Is that the right color?|它是蓝色的。颜色对吗？
Yes, that’s right. Thank you!|对，没错。谢谢！
No, I need a red hat.|不，我要找一顶红帽子。
Oh, then let’s look again.|哦，那我们再找找。
蓝色和星星都对上了。用 That’s right 确认。
Here’s the blue hat with a star!|给你这顶有星星的蓝帽子！`,
    k06:`买水果带回家|你要买两个苹果和一根香蕉。家里已经有袋子。|Susan
Good morning! We have apples and bananas.|早上好！我们有苹果和香蕉。
Can I have some apples?|我能买些苹果吗？
Sure. How many apples do you want?|当然。你要几个苹果？
Two, please.|两个，谢谢。
One, please.|一个，谢谢。
Here’s one apple.|这是一个苹果。
How many 问数量。只说 one 会少买一个苹果。
Anything else? We have small bananas.|还要别的吗？我们有小香蕉。
One banana, please.|再要一根香蕉。
Two bananas, please.|再要两根香蕉。
Here are two bananas.|给你两根香蕉。
香蕉只有一根。one 后面用单数 banana。
Two apples and one banana. Here you are!|两个苹果和一根香蕉。给你！
I’d like one banana, please.|我要一根香蕉，谢谢。
Here you are. Would you like any apples?|给你。还要苹果吗？
Yes, two apples, please.|要的，请给我两个苹果。
No, thank you.|不要了，谢谢。
Just one banana, then.|那就一根香蕉。
已经拿到香蕉，还差两个苹果。用 Yes 接着说数量。
Do you need a bag?|你需要袋子吗？
No, thanks. I have one.|不用，谢谢。我有袋子。
Yes, please.|是的，请给我一个。
Here’s a bag for you.|给你一个袋子。
已经有袋子就说 No, thanks。I have one 里的 one 指袋子。
All right. Two apples and one banana!|好，两个苹果和一根香蕉！`,
    j11:`约同学去社团|你周三放学后有空。想和新同学一起试试音乐活动，只能待到五点。|Vicky
We have two music clubs. What would you like to know?|我们有两个音乐社团。你想了解什么？
When does the guitar club meet?|吉他社什么时候活动？
We meet on Wednesday. Beginners start at four. The band starts at five.|我们周三活动。入门班四点开始，乐队五点开始。
Can I join the beginners at four?|我可以参加四点的入门班吗？
I’d like to play in the band at five.|我想五点去参加乐队。
The band finishes at six. Is that all right?|乐队六点结束。可以吗？
五点就得走。把 start 和 finish 对应到各自的时间。
Sure! Shall I save one seat or two?|当然！我留一个位置还是两个？
Two, please. My classmate is coming, too.|两个，谢谢。我的同学也会来。
Just one for me, please.|只给我留一个就好。
I’ll put one name on the list.|那我登记一个人。
要带同学一起去，one seat 只够自己坐。
Two seats for Wednesday, from four to five. See you then!|周三四点到五点，两个位置。到时见！
Can you tell me about the singing club?|能跟我讲讲合唱社吗？
We sing on Wednesday and Friday after school. Which day works for you?|我们周三和周五放学后唱歌。你哪天方便？
Wednesday works for me.|周三我可以。
Let’s meet on Friday.|我们周五见吧。
Great, I’ll see you on Friday.|好，那周五见。
Which day works for you? 在问你哪天方便。你只有周三有空。
We finish at five. Will you come alone?|我们五点结束。你一个人来吗？
No. Can I bring a classmate?|不。我能带个同学吗？
Yes, I’ll come by myself.|是的，我自己来。
All right, I’ll save one seat.|好，我留一个位置。
alone 和 by myself 都表示独自一人。用 bring 邀请同学同行。
Of course. See you both on Wednesday!|当然。周三见，你们两个都来！`,
    j09:`借一台相机|班级周五拍合照，要借相机和充电器，并承诺周一还。|Nora
I can lend you a camera for the class photo. What do you need?|班级合影我可以借你相机。你需要什么？
Is the camera free on Friday?|周五相机有人用吗？
Yes. Can you give it back on Monday or do you need it longer?|周五可以借。你周一能还吗，还是要借久一点？
I’ll return it on Monday.|我会在周一还。
Can I keep it until Tuesday?|我能借到周二吗？
I need it on Tuesday morning.|我周二早上要用。
keep it until Tuesday 是借到周二。原来打算周一就还。
Would you like a spare bag or a charger with it?|你还想借一个备用包还是充电器？
A charger, please.|请借我充电器。
Just a spare bag, please.|只要一个备用包。
Okay. I’ll leave the charger at home.|好，我就把充电器放在家里了。
拍照需要充电器，charger 正是你还缺的东西。
I’ll bring both on Friday. Please return them on Monday.|周五两样我都带来。请周一还给我。
Could I borrow the charger, too?|我能把充电器也借走吗？
Yes, it’s in the case. Do you need everything on Thursday or Friday?|可以，就在相机包里。你周四还是周五要这些东西？
Friday, for our class photo.|周五，拍班级合照用。
Thursday, for our class photo.|周四，拍班级合照用。
I’ll bring it a day early, then.|那我就提前一天带来。
合照在周五。听到 Thursday 和 Friday 时核对具体日期。
Please bring both back after the weekend. Which day is that?|请周末过后把两样都还来。那是哪天？
I’ll bring them back on Monday.|我会在周一把它们带回来。
I’ll return them on Sunday.|我会在周日归还。
But the school is closed on Sunday.|可学校周日不开门。
after the weekend 指周末结束之后，用 Monday 确认归还时间。
Perfect. The camera and charger are yours for Friday.|好，周五相机和充电器就借你了。`,
    j07:`雨天也能打球|约朋友周六下午打球。预报有雨，要找一个室内场地。|Lisa
Are we still playing on Saturday? It might rain.|周六还打球吗？可能会下雨。
Can we play at school?|我们可以去学校打吗？
The school gym is free in the afternoon. The outdoor court is free all day.|学校体育馆下午有空。室外球场全天有空。
Let’s use the gym.|我们去体育馆吧。
The outdoor court sounds great.|室外球场听起来很不错。
Are you sure? We might get wet.|你确定吗？我们可能会淋湿。
outdoor court 在室外。下雨时优先选有屋顶的 gym。
Good idea. Shall we start at ten or at three?|好主意。十点开始还是三点开始？
Three in the afternoon, please.|下午三点吧。
Ten in the morning, please.|上午十点吧。
The gym isn’t free in the morning.|体育馆上午没有空。
体育馆下午才有空。用 in the afternoon 明确时段。
See you at the school gym at three on Saturday!|周六三点，学校体育馆见！
How about the sports center?|去体育中心怎么样？
There’s an indoor court at two on Saturday or four on Sunday.|室内场地周六两点或周日四点有空。
Let’s book the Saturday one.|我们订周六的吧。
Let’s take the Sunday one.|我们订周日的吧。
I thought we were playing on Saturday.|我以为我们约的是周六。
两个时间都是下午。比较星期几，别只听到数字就选。
All right. That’s the outdoor court at two, right?|好，是两点的室外球场，对吧？
Actually, we need the indoor court.|其实我们需要的是室内球场。
Yes, outside is fine.|对，在外面可以。
Then we’ll have to cancel if it rains.|那要是下雨，我们就得取消。
朋友把 indoor 听成了 outdoor。用 Actually 礼貌地纠正。
Got it. Saturday at two, indoors.|明白。周六两点，室内见。`,
    j10:`选一双合脚的鞋|你要一双四十码的跑鞋，最多花六十美元，今天就得拿到。|Kelly
These two pairs are both good for running. Which would you like to try?|这两双都适合跑步。你想试哪双？
May I try the blue ones?|我能试试蓝色的吗？
The blue ones are seventy dollars, but the gray ones are fifty.|蓝色的七十美元，灰色的五十美元。
Could I try the gray ones instead?|我可以改试灰色的吗？
I’ll take the blue ones.|我就买蓝色的。
That’s seventy dollars. How would you like to pay?|一共七十美元。你想怎么付？
seventy 超过六十。instead 可以用来换一个选择。
Here’s a pair in size forty-one. Is that your size?|这是一双四十一码的。是你的尺码吗？
Sorry, I need size forty.|不好意思，我需要四十码。
Yes, forty-one is right.|对，四十一码没错。
Here you go. Size forty-one.|给你，四十一码。
forty-one 是四十一，forty 是四十。数字听错时再说一次完整尺码。
Here’s a gray pair in size forty for fifty dollars.|这双灰色四十码，五十美元。
Do the black ones come in size forty?|黑色的有四十码吗？
Yes. You can take the last pair today or order a new pair for next week.|有。最后一双今天就能拿，也可以预订下周的新货。
Can I take the last pair now?|我现在能拿走最后一双吗？
Please order a new pair for next week.|请帮我订一双下周的新货。
I’ll call you when they arrive next week.|下周到货时我给你打电话。
今天要拿到就选 now。order for next week 要等到下周。
They’re sixty dollars. Would you like socks for another five?|鞋六十美元。要再加五美元买袜子吗？
Just the shoes, thanks.|只要鞋，谢谢。
Yes, please add the socks.|好，请加上袜子。
That comes to sixty-five dollars.|一共六十五美元。
鞋子已经用完预算。another five 指还要再加五美元。
Here are your shoes. Size forty, sixty dollars.|你的鞋，四十码，六十美元。`,
    j14:`约一场展品介绍|为三位同学约周日上午的英文讲解。大家十二点前要离开展馆。|Julie
You can book a tour of the robots or a talk about space.|你可以预约机器人导览或太空讲座。
When does the robot tour start?|机器人导览什么时候开始？
We have a tour in English at ten and one in French at eleven.|十点有英语导览，十一点有法语导览。
The ten o’clock tour, please.|请帮我约十点那场。
I’ll take the tour at eleven.|我要十一点那场。
Do you all speak French?|你们都会说法语吗？
两场都在上午，只有十点用英语。要把时间和语言一起听清。
How many places should I reserve for Sunday morning?|周日上午我要留几个名额？
Three places, please.|请留三个名额。
Just one place, please.|只留一个名额。
One ticket for Sunday morning. Anything else?|周日上午一张票。还需要别的吗？
place 在这里指名额。要替三个人预约，不能只留一个名额。
Three places on the English tour. It ends at eleven.|英语导览三个名额，十一点结束。
Is the talk about space in English?|太空讲座用英语吗？
Yes. On Sunday it runs from ten to eleven or from eleven to twelve thirty.|是的。周日有十点到十一点、十一点到十二点半两场。
The earlier talk works for us.|早一点的那场适合我们。
The later talk works for us.|晚一点的那场适合我们。
Then you’ll be here until twelve thirty.|那你们要待到十二点半。
第二场过了中午才结束。earlier 指两场里更早的一场。
Is that for two people or three?|是两个人还是三个人？
For three students, please.|请帮三名同学预约。
Two people will be enough.|两个人就够了。
I’ve held two places for you.|我给你留了两个名额。
two 和 three 对应不同人数。确认时可以加上 students。
You’re booked for three. See you at ten on Sunday!|三位都约好了。周日十点见！`,
    s01:`采访前征得同意|校友同意接受采访。为校刊拿到一段可刊登的引语，并遵守她对署名和审核的要求。|Ms Luo
I’m glad to help with the school magazine. What would you like to ask first?|很高兴为校刊出力。你想先问什么？
May we quote you on why you came back?|关于您为什么回来，我们可以引用您的话吗？
Yes, but please use my job title instead of my name.|可以，但请用我的职位代替我的姓名。
We’ll just call you a local teacher.|我们就称您为当地的一名教师。
We’ll print your full name and title.|我们会刊登您的全名和职称。
I’d rather my name didn’t appear in print.|我不希望自己的姓名见报。
instead of 表示替代。她允许写职位，没同意公开姓名。
Could I check the quote before the issue goes to print?|在这期付印之前，我能核对一下引语吗？
We’ll send it to you for approval before printing.|我们会在印刷前发给您确认。
We’ll mail you a copy once it’s published.|出版后我们会寄您一份。
That would be too late to correct anything.|那时候再修正就太晚了。
before 和 once 指向不同的时间。对方希望在刊登前确认。
Thank you. You can quote me on those terms.|谢谢。按这些条件，你们可以引用我的话。
Could you tell us what teaching here means to you?|您能谈谈在这里教书对您的意义吗？
It gives me a sense of purpose. You may quote that, but please leave out the name of the school.|它让我觉得做的事有意义。这句可以引用，但请不要提校名。
We’ll use the quote without naming the school.|我们引用这句话，不写校名。
We’ll put the school’s name right below the quote.|我们把校名写在引语正下方。
I’d prefer to keep the school out of the article.|我希望文章中不要提到学校。
leave out 是“省去”。听清需要省去的具体内容。
Please send me the final wording first. My first name is fine.|请先把最终措辞发给我。可以写我的名字，不写姓氏。
We’ll use your first name and wait for your reply.|我们只用您的名字，并等候您的回复。
We’ll use your full name and publish it today.|我们会用您的全名，今天就刊登。
I haven’t seen the final version yet.|我还没看过最终版本呢。
first name 指名，full name 包含姓。还要先让对方看过最终版本。
Perfect. I’ll check the wording as soon as it arrives.|很好。收到后我会马上核对措辞。`,
    s05:`展览前的临时变动|明早九点开幕。要在开幕前摆好展品，并确保入口通畅。|Ivy
Our display stand hasn’t arrived. Shall we find another one or change the layout?|展架还没到。我们找个替代的，还是改变布局？
Could we borrow a stand from another room?|能从别的教室借个展架吗？
A small one is available at eight. The larger one won’t be free until ten.|小展架八点能借到。大展架要到十点才空出来。
Let’s pick up the smaller one at eight.|我们八点去拿小的。
Let’s wait for the larger one at ten.|我们等十点的大展架吧。
But the doors open at nine.|可是九点就开门了。
won’t be free until ten 表示要到十点才有空。展览得在九点前准备好。
Should we place it in the doorway or against the side wall?|我们放在门口还是靠侧墙放？
Against the wall, so people can get in.|靠墙放，方便大家进来。
In the doorway, so everyone notices it.|放在门口，让所有人都注意得到。
That might block the entrance.|那样可能会挡住入口。
in the doorway 有堵门风险。against the wall 是靠墙放。
Great. We can set it up by half past eight and keep the entrance clear.|好。八点半前能布置好，入口也可以保持畅通。
What if we put the posters on the wall instead?|我们改把海报贴在墙上怎么样？
We can use the back wall this evening. The front wall is being painted until noon tomorrow.|今晚可以用后墙。前墙要到明天中午才刷完。
Let’s use the back wall tonight.|今晚就用后墙吧。
Let’s use the front wall tomorrow afternoon.|明天下午用前墙吧。
The exhibition will already be open by then.|那时展览早已开始了。
注意 until noon tomorrow。前墙赶不上明早开幕。
Good. Where should we leave the empty boxes? There’s space by the door and in the storeroom.|好。空箱子放哪儿？门旁和储藏室都有空间。
Let’s move them into the storeroom.|我们把它们搬进储藏室吧。
Let’s stack them in front of the door.|把它们堆在门前吧。
People would have to step around them to get in.|大家要绕开箱子才能进来。
任务还要求入口畅通。in front of the door 会占用通道。
That settles it. Everything will be in place tonight.|就这么定了。今晚一切都能就位。`,
    s07:`把赛况写准确|球队最后一球没投进，最终输了一分。核实时间线和比分，再决定校报怎么写。|Tracy
I kept the score and filmed the last minute. Where should we start?|我记了比分，还拍了最后一分钟。我们从哪儿开始核对？
Could we go over the score first?|我们先核对比分好吗？
The other team had fifty-one points. We were one point behind.|对方得了五十一分。我们落后一分。
So we scored fifty points in total.|所以我们总共得了五十分。
So we were ahead by one point.|所以我们领先一分。
No, we were behind when the game ended.|不，比赛结束时我们落后。
behind 是落后，ahead 是领先。五十一减一是五十。
Exactly. We took one more shot before the buzzer, but it missed. Did the score change?|没错。终场响铃前我们又投了一次，但没进。比分变了吗？
No, the final score stayed the same.|没有，最终比分没变。
Yes, the last shot put us in the lead.|变了，最后一投让我们领先了。
The ball never went in.|球根本没进。
took a shot 只是出手。but it missed 表明球没进，不会加分。
Right. We lost by one point, fifty to fifty-one.|对。我们五十比五十一，输了一分。
Can we watch the last play again?|我们可以再看一遍最后一次进攻吗？
The ball had already left her hand when the buzzer sounded. Which happened first?|终场铃响时，球已经离手。哪件事先发生？
She took the shot before the buzzer.|她在铃响之前投了篮。
The buzzer sounded before she took the shot.|铃先响，她才投篮。
Watch again. The ball was already in the air.|再看一遍。球已经在空中了。
had already left 是过去完成时，离手发生在响铃之前。
It hit the rim and bounced out. We were one point down. What should the headline say?|球打到篮筐弹了出来。我们落后一分。标题怎么写？
Our team lost by a single point.|我队一分惜败。
Our team won with a last-second basket.|我队最后一秒投篮绝杀。
But we didn’t score on that play.|可是那次进攻并没有得分。
bounced out 是弹出。one point down 意味着落后一分。
That’s accurate. A close game, but still a loss.|这样写准确。比赛很接近，但我们还是输了。`,
    a06:`点一份合适的晚餐|你不吃肉，也不吃辣。晚餐要打包带走，连同打包费最多四十元。|Ann
Tonight we have noodles and a rice bowl. What would you like to know?|今晚有面和盖饭。您想了解什么？
What’s in the noodles?|面里都有什么？
They come with beef. We can replace it with mushrooms and leave out the chili.|面里有牛肉。可以换成蘑菇，也可以不放辣椒。
Mushrooms instead of beef, and no chili, please.|请把牛肉换成蘑菇，不要辣椒。
Please keep the beef and add mushrooms.|请保留牛肉，再加蘑菇。
All right, beef noodles with extra mushrooms.|好的，牛肉面加蘑菇。
add 是加料，instead of 才是替换。还要说清不放辣椒。
That’s thirty-five yuan. There’s a two-yuan charge for a takeaway box. For here or to go?|面三十五元，打包盒另收两元。在这儿吃还是带走？
To go, please. That makes thirty-seven, right?|打包，谢谢。总共三十七元，对吗？
For here, please. I don’t need a box.|在这儿吃，不用盒子。
Sure. I’ll bring it to your table.|好的，我会端到您桌上。
for here 是堂食，to go 是带走。加上两元的盒子也没超预算。
That’s right. Mushroom noodles, no meat, no chili, to go.|对。蘑菇面，不放肉和辣椒，打包。
Can I get a meat-free rice bowl?|盖饭可以做成不放肉的吗？
Yes. The tofu bowl has no meat, but the sauce is spicy. We can serve it without the sauce.|可以。豆腐饭里没有肉，不过酱汁是辣的。可以不加酱汁。
The tofu bowl without sauce, please.|请给我一份不加酱汁的豆腐饭。
I’ll have the tofu with extra sauce.|我要豆腐饭，多加酱汁。
Of course. That will make it quite spicy.|当然。那样吃起来会很辣。
豆腐本身没肉，辣味来自 sauce。without 表示不要，extra 表示多加。
It’s thirty-eight yuan including the box. Would you like a drink for five more?|含打包盒三十八元。要再加五元买杯饮料吗？
No thanks. Just the rice bowl to go.|不用，谢谢。只要盖饭打包。
Yes, add the drink and pack everything up.|好，配饮料，全部打包。
That’ll be forty-three yuan in total.|那一共四十三元。
including the box 表示已含盒费。再加饮料会超过四十元。
One tofu bowl to go, no sauce. Thirty-eight yuan, please.|一份豆腐饭打包，不加酱汁。请付三十八元。`,
    a07:`跨时区改约|你在上海，想把周二的线上会议改到当地晚上八点。先确认对方的时区，再核对邀请。|Diana
I need to move our Tuesday call. How should we work out a new time?|我得改一下周二的通话时间。我们怎么定新时间？
What time is it in London when it’s eight in the evening in Shanghai?|上海晚上八点时，伦敦是几点？
This Tuesday, eight in the evening for you is one in the afternoon for me.|这个周二，你那边晚上八点是我这边下午一点。
Let’s meet at one in the afternoon, London time.|那就伦敦时间下午一点开会吧。
Let’s use eight in the evening, London time.|那就伦敦时间晚上八点吧。
That would be very late for you in Shanghai.|上海那边就非常晚了。
对方说 for you 是上海时间，for me 是伦敦时间。说出城市可以避免混淆。
All right. I’m changing the invitation to Thursday at one. Is that correct?|好的。我把邀请改到周四一点。对吗？
The time is right, but it should be Tuesday.|时间对，但日期应该是周二。
Yes, Thursday at one is perfect.|对，周四一点很好。
I’ll cancel the Tuesday call, then.|那我就把周二的会议取消了。
注意 Tuesday 和 Thursday 的区别。先确认时间，再更正日期。
Updated. Tuesday at one in London, eight in the evening in Shanghai.|改好了。周二伦敦下午一点，上海晚上八点。
Could you give me the options in Shanghai time?|可以用上海时间告诉我有哪些选择吗？
In your time zone I can do Tuesday at eight in the morning or eight in the evening.|按你的时区，周二早上八点或晚上八点我都行。
Eight in the evening, Shanghai time, please.|请定在上海时间晚上八点。
Eight in the morning would be ideal.|早上八点最好。
Great. I’ll schedule a morning call for you.|好，给你安排早上的通话。
两个选项都是 eight，要听清 in the morning 和 in the evening。
Do you want me to update the online meeting link or reserve a room instead?|要我更新线上会议链接，还是改订会议室？
Please update the link and send us the invitation.|请更新链接，把邀请发给我们。
Let’s meet in person. Please reserve a room.|我们当面开会吧，请订个会议室。
Sure. Which office will you be visiting?|好。你会到哪间办公室来呢？
线上会议要用 link。in person 表示当面见，会改变开会方式。
Done. The new link is in the invitation for Tuesday evening in Shanghai.|好了。上海时间周二晚上的会议邀请里有新链接。`,
    a09:`看房问清费用|你有一只猫，每月房租和固定费用合计不能超过九百美元，想下月一号入住。|Amanda
I have a studio and a one-bedroom apartment. Which one interests you?|有一间单间公寓和一套一居室。您想了解哪套？
Does the studio allow cats?|单间公寓可以养猫吗？
Yes. Rent is eight hundred dollars, plus fifty a month for a pet. Water is included.|可以。月租八百美元，宠物每月加五十，水费已含。
So the fixed monthly cost is eight hundred and fifty dollars?|那每月固定费用是八百五十美元，对吗？
So everything is included in the eight hundred dollars?|那八百美元就全包了，对吗？
No. The pet fee is separate.|不，宠物费要另算。
water is included 只表示含水费。plus fifty a month 是每月另加五十。
Correct. You can move in on the first or the fifteenth of next month.|对。您可以下个月一号或十五号入住。
I’d like to move in on the first.|我想一号入住。
The fifteenth would suit me.|十五号比较合适。
I’ll note the middle of next month, then.|那我就记下个月中旬。
the first 指一号。the fifteenth 是十五号，会推迟入住。
I’ll put you down for the first, with one cat, at eight hundred and fifty a month.|帮您记下一号入住，带一只猫，每月八百五十美元。
How much is the one-bedroom apartment?|一居室的租金是多少？
It’s nine hundred a month. A parking space costs an extra fifty, but it’s optional.|每月九百。停车位另收五十，可以不租。
I’ll skip the parking space. Is a cat allowed?|我不租车位。可以养猫吗？
I’ll take the apartment with parking.|我要公寓和停车位。
That would come to nine hundred and fifty a month.|那每月是九百五十。
optional 表示可以不要。车位会让固定费用超过预算，别忘了问猫能不能住。
One cat is fine at no extra charge. Is the first of next month too early for you?|带一只猫不额外收费。下月一号对您来说太早了吗？
No, that’s exactly when I’d like to move in.|不早，那正是我想入住的日子。
Yes, could we wait another month?|是的，可以再等一个月吗？
We’d have to check availability for the following month.|那要看看再下个月有没有空房。
问的是 too early 吗。回答 No，再说 exactly when，能清楚表达日期合适。
Great. The first of next month, one cat, nine hundred dollars a month.|好的。下月一号，一只猫，每月九百美元。`,
    a12:`把采购报价谈清楚|你要一百袋咖啡豆。含运费总价不能超过五百美元，周五前必须到货。|Eva
We offer a standard blend and a dark roast. Which price should we discuss first?|我们有标准拼配和深烘两款。先谈哪款的价格？
Could you quote the standard blend for a hundred bags?|能给一百袋标准拼配报个价吗？
Four dollars a bag. Shipping is sixty dollars per order, not per bag.|每袋四美元。运费每单六十美元，按整单收取。
So a hundred bags would cost four hundred and sixty dollars delivered?|那么一百袋送到总共四百六十美元，对吗？
So four hundred dollars covers delivery as well?|那四百美元也包含运费了，对吗？
That’s just the price of the beans. Shipping is extra.|那只是咖啡豆的价格，运费另计。
per order 指每单。货款四百，另加一次运费六十。
Exactly. We can deliver on Thursday or ship on Friday. Which do you prefer?|没错。我们可以周四送到，或者周五发货。您选哪种？
We need delivery on Thursday, please.|请周四送到。
Please ship the order on Friday.|请周五发货。
It won’t arrive until next week, then.|那要到下周才会到货。
deliver 是送达，ship 是发货。要在周五前收到，应确认周四送达。
Confirmed. A hundred bags, four hundred and sixty dollars, arriving Thursday.|已确认。一百袋，四百六十美元，周四送达。
What’s your best delivered price for the dark roast?|深烘含运费的最优价格是多少？
Five dollars a bag, including delivery, for orders of a hundred bags or more.|订一百袋或以上，每袋五美元，含运费。
We’ll take exactly a hundred bags.|我们就订一百袋。
Could you send a hundred and ten bags?|能送一百一十袋吗？
That brings the total to five hundred and fifty dollars.|那总价就是五百五十美元。
a hundred or more 包含一百。多订十袋会超出总预算。
We have a free delivery slot on Wednesday and an express slot tomorrow for thirty dollars extra.|周三有免费配送时段。明天可加急，另付三十美元。
Wednesday works. Please confirm the total in writing.|周三可以。请书面确认总价。
Let’s pay extra for express delivery tomorrow.|我们加钱选明天加急配送。
Your total with express delivery will be five hundred and thirty dollars.|加急配送后的总价是五百三十美元。
周三送达已经满足时间要求。extra 会让报价超过五百美元。
I’ll email confirmation of a hundred bags for five hundred dollars, arriving Wednesday.|我会发邮件确认，一百袋共五百美元，周三送到。`,
    e04:`约在广场碰面|你在中心广场的喷泉旁，穿蓝色外套。告诉朋友怎么找到你，不要换地方。|Paula
Ya estoy en la plaza, pero no te veo. ¿Dónde estás?|我已经到广场了，可是没看到你。你在哪儿？
Estoy al lado de la fuente.|我在喷泉旁边。
¿La fuente de la plaza del centro o la del parque?|是中心广场的喷泉，还是公园里的喷泉？
La de la plaza del centro.|中心广场的那座。
La del parque.|公园里的那座。
Entonces voy al parque.|那我去公园了。
la de 表示“……的那座”。只说喷泉还不够，还得确认是中心广场那座。
Ahora veo a dos personas. ¿De qué color es tu chaqueta?|现在我看见两个人。你的外套是什么颜色的？
Llevo una chaqueta azul.|我穿着蓝色外套。
Mi chaqueta es roja.|我的外套是红色的。
La persona de rojo se está alejando.|穿红色衣服的人正越走越远。
azul 是蓝色。roja 是红色，会把朋友引向另一个人。
¡Ya te veo! Voy hacia la fuente.|看到你了！我往喷泉那边走。
¿Ves el café de la plaza del centro?|你看到中心广场的咖啡馆了吗？
Sí. ¿Estás dentro del café o fuera, junto a la fuente?|看到了。你在咖啡馆里面，还是在外面喷泉旁边？
Estoy fuera, junto a la fuente.|我在外面，喷泉旁边。
Estoy dentro del café.|我在咖啡馆里面。
Vale, entro a buscarte.|好，我进去找你。
dentro 表示在里面，fuera 表示在外面。junto a 表示在……旁边。
¿Me esperas allí o vienes a la puerta del café?|你在那儿等我，还是来咖啡馆门口？
Te espero aquí. Llevo una chaqueta azul.|我在这里等你。我穿着蓝色外套。
Voy a la puerta del café.|我到咖啡馆门口去。
Muy bien, me quedo en la puerta.|那好，我留在门口。
要留在原地，用 Te espero aquí。voy 表示自己要过去。
Perfecto. Ya veo tu chaqueta azul. ¡Allá voy!|好极了。看到你的蓝外套了。我这就来！`,
    e07:`买两张去海边的票|买两张今天去海边的单程票，最迟上午十一点到。|Vidal
Hay un tren y un autobús para la playa. ¿Cuál prefieren?|去海边有火车和大巴。你们更想坐哪个？
¿A qué hora llega el tren?|火车几点到？
El primero llega a las diez y media. El segundo llega al mediodía.|第一趟十点半到。第二趟中午到。
Dos billetes para el primero, por favor.|请给我两张第一趟的票。
Dos para el segundo, por favor.|请给我两张第二趟的票。
Llegarán a las doce. ¿Les va bien?|你们十二点到。可以吗？
al mediodía 在这里指中午十二点。十点半到的第一趟才来得及。
¿Solo ida o ida y vuelta?|单程还是往返？
Solo ida, gracias.|单程，谢谢。
Ida y vuelta, por favor.|往返，谢谢。
¿A qué hora quieren volver?|你们想几点回来？
solo ida 是单程。ida y vuelta 包含返程，对方才会接着问回程时间。
Aquí tienen dos billetes de ida para hoy. Llegan a las diez y media.|这是两张今天的单程票，十点半到。
¿Hay un autobús directo a la playa?|有直达海边的大巴吗？
Sí. El directo llega a las once. El que hace paradas llega a las once y cuarto.|有。直达车十一点到，沿途停靠的车十一点一刻到。
Queremos el directo de hoy.|我们要今天的直达车。
Preferimos el que hace paradas.|我们更想坐沿途停靠的车。
Ese llega quince minutos después de las once.|那趟十一点过十五分到。
y cuarto 是一刻钟，慢车晚了十五分钟。直达车正好赶上。
De acuerdo. ¿Un billete de ida y vuelta para una persona?|好的。是一个人的一张往返票吗？
No, dos personas y solo ida.|不，两个人，只买单程。
Sí, una persona, ida y vuelta.|对，一个人，往返。
Entonces solo viaja una persona.|那就只有一位乘客了。
一人往返和两人单程不同。同时更正人数和票种。
Entendido. Dos billetes de ida en el directo de hoy. Llegada a las once.|明白。今天直达车的两张单程票，十一点到达。`,
    e09:`约朋友看原声电影|你们两人想看周六的原声电影，晚上十点前必须离开影院。|Alicia
El sábado ponen una comedia y una película de aventuras. ¿Qué te apetece ver?|周六有喜剧和冒险片。你想看什么？
¿La comedia está en versión original?|喜剧是原声版吗？
A las seis está en versión original con subtítulos. A las ocho está doblada.|六点是带字幕的原声版，八点是配音版。
Vamos a la sesión de las seis.|我们去六点那场吧。
Prefiero la de las ocho.|我更喜欢八点那场。
Pero esa está doblada al español.|可那场是西语配音版。
versión original 是原声版。doblada 表示经过配音。
Termina a las ocho. ¿Compro una entrada o dos?|八点结束。买一张票还是两张？
Compra dos, una para cada uno.|买两张，每人一张。
Compra solo una para los dos.|我们两个人只买一张吧。
Necesitamos una entrada por persona.|每个人都得有一张票。
una para cada uno 是每人一张。两个人需要两张票。
Ya tenemos dos entradas para el sábado a las seis.|我们已经买好周六六点的两张票了。
¿Cuánto dura la película de aventuras?|冒险片有多长？
Dura dos horas. En versión original empieza a las siete o a las nueve.|两个小时。原声版七点或九点开始。
La de las siete termina a las nueve. Vamos a esa.|七点那场九点结束。去那场吧。
La de las nueve es mejor.|九点那场更好。
Entonces no saldremos hasta las once.|那我们十一点才能出来。
dura dos horas 指片长两小时。九点开场就无法在十点前离开。
Bien. ¿Reservo dos entradas para el domingo a las siete?|好。我订周日七点的两张票吗？
Para el sábado, no para el domingo.|是周六，不是周日。
Sí, el domingo a las siete.|对，周日七点。
Voy a cambiar nuestros planes al domingo.|那我把计划改到周日。
domingo 是周日，sábado 是周六。时间没错也要核对日期。
Claro, el sábado. Dos entradas para la versión original de las siete.|对，周六。七点的原声版，两张票。`,
    e16:`聊聊相机和新爱好|你以前常画画，上个月开始学摄影。想约朋友这个周日在公园拍照。|Bea
Hace tiempo que no hablamos. ¿Sigues dibujando?|好久没聊了。你还在画画吗？
Antes dibujaba mucho. Ahora hago fotos.|我以前经常画画。现在我拍照。
¡Qué bien! ¿Cuándo empezaste con la fotografía?|真好！你什么时候开始学摄影的？
Empecé el mes pasado.|我上个月开始的。
Empezaré el mes que viene.|我下个月才开始。
Entonces todavía no has empezado.|那你还没开始呀。
empecé 是已经开始，empezaré 是将要开始。el mes pasado 指上个月。
Yo también hago fotos. ¿Quedamos este sábado en el parque?|我也拍照。我们这周六在公园见吗？
¿Te viene bien el domingo en el parque?|周日在公园你方便吗？
Sí, nos vemos el sábado.|好，我们周六见。
De acuerdo, el sábado por la mañana.|好，周六上午。
要改约到周日，用 ¿Te viene bien el domingo? 询问对方是否方便。
Sí. El domingo llevamos las cámaras al parque.|可以。周日我们带相机去公园。
El mes pasado empecé a hacer fotos. ¿Y tú?|我上个月开始拍照了。你呢？
A mí también me gusta la fotografía. ¿Qué hacías antes?|我也喜欢摄影。你以前常做什么？
Antes solía dibujar.|我以前常画画。
Voy a dibujar mañana.|我明天要画画。
Me refiero a lo que hacías antes.|我想问的是你以前做什么。
hacías 在问过去的习惯。solía 加动词原形可以表达“以前常常……”。
Este domingo tengo tiempo. ¿Dónde quieres hacer fotos?|这周日我有时间。你想在哪里拍照？
¿Nos vemos en el parque?|我们在公园见吗？
Vamos a la estación.|我们去车站吧。
Vale, nos vemos junto a los trenes.|好，那我们在火车旁见。
en el parque 是在公园。la estación 在这里指车站。
¡Genial! Este domingo hacemos fotos en el parque.|太好了！这周日我们在公园拍照。`,
    e18:`替同事捎个口信|同事安娜暂时不在。你要记清来电人、需要她做的事和时间，最后复述确认。|Lorena
Buenos días. ¿Podría hablar con Ana?|早上好。我能和安娜说话吗？
Ahora no está. ¿De parte de quién?|她现在不在。请问您是哪位？
Soy Lorena, de la librería. Necesito que me llame antes de las cinco.|我是书店的洛雷娜。我需要她在五点前给我回电话。
Le diré que la llame antes de las cinco.|我会转告她五点前给您打电话。
Le diré que la llame después de las cinco.|我会转告她五点后给您打电话。
Después de las cinco la librería estará cerrada.|五点之后书店就关门了。
antes de 表示在……之前。después de 会把时间说反。
Gracias. ¿Me puede repetir el recado completo?|谢谢。可以把完整口信复述一下吗？
Ana tiene que llamar a Lorena de la librería antes de las cinco.|安娜要在五点前给书店的洛雷娜回电话。
Lorena volverá a llamar a Ana antes de las cinco.|洛雷娜会在五点前再打给安娜。
No, necesito que me llame ella.|不，我需要她打给我。
时间对了，还要确认谁给谁打电话。Ana tiene que llamar 明确安娜是打电话的人。
Eso es. Muchas gracias por pasarle el recado.|没错。非常感谢您替我转告。
Ha salido. ¿Quiere dejarle un mensaje?|她出去了。您想给她留个口信吗？
Sí, soy Lorena. La reunión de mañana pasa de las tres a las cuatro.|想，我是洛雷娜。明天的会议从三点改到四点。
Entonces empieza a las cuatro, ¿verdad?|那么四点开始，对吗？
Entonces sigue siendo a las tres, ¿no?|那么还是三点，对吧？
No, las tres era la hora anterior.|不，三点是原来的时间。
pasa de las tres a las cuatro 表示从三点改到四点，a 后面是新时间。
Exacto. Dígale que traiga el informe. ¿Qué le va a decir?|正是。请告诉她带上报告。您准备怎么转告她？
Lorena ha llamado. Mañana a las cuatro hay que llevar el informe a la reunión.|洛雷娜来过电话。明天四点要带报告参加会议。
Lorena ha llamado. Hoy a las cuatro hay que dejar el informe en casa.|洛雷娜来过电话。今天四点要把报告留在家里。
Es mañana, y necesitamos el informe en la reunión.|是明天，我们开会需要报告。
mañana 是明天，traer 是带来。转告时别丢掉日期和要带的东西。
Perfecto. Gracias por avisarla.|完全正确。谢谢您通知她。`
  }
  const scripts={}
  for (const [id,rows] of Object.entries(source)) {
    const [head,opening,...body]=rows.split('\n')
    const [title,goal,who]=head.split('|')
    const lang=id.startsWith('e')?'es':'en'
    const line=(raw,index,own=false)=>{
      const [text,zh]=raw.split('|')
      return {text,zh,lang,own,src:'mission-'+id+'-'+index+'.m4a'}
    }
    const paths=[0,1].map(route=>{
      const read=(i,own)=>line(body[route*12+i],route+'-'+i,own)
      const steps=[0,5].map(i=>({
        prompt:read(i+1),reply:read(i+2,true),detour:read(i+3,true),effect:read(i+4),why:body[route*12+i+5]
      }))
      return {start:read(0,true),steps,end:read(11)}
    })
    scripts[id]={id,lang,title,goal,who,opening:line(opening,'start'),paths}
  }
  function list(path) {
    const goals=typeof PracticeGoals==='undefined'?require('./practice-goals.js'):PracticeGoals
    return goals.list(path).map(goal=>forGoal(goal))
  }
  function forGoal(goal) {
    const id=goal.mission
    return id ? {...scripts[id],topic:goal.title,group:goal.id} : undefined
  }
  function lines(script) {
    return [script.opening,...script.paths.flatMap(p=>[p.start,
      ...p.steps.flatMap(q=>[q.prompt,q.reply,q.detour,q.effect]),p.end])]
  }
  function tasks(units) {
    const out={}
    for (const unit of units) {
      const script=scripts[unit.id]
      if (!script) continue
      const es=script.lang==='es'
      const male=script.who==='Vidal'
      const pace={primary:.86,middle:.91,senior:.98,adult:.97,spanish:.90}[unit.path]
      for (const row of lines(script)) {
        const man=male!==row.own
        const voice=es?(man?'em_alex':'ef_dora'):(man?'am_michael':'af_heart')
        out[row.src]=[row.text,voice,pace,es?'es':'en-us']
      }
    }
    return out
  }
  return {list,forGoal,lines,tasks}
})()
if (typeof module!=='undefined') module.exports=MissionBook
