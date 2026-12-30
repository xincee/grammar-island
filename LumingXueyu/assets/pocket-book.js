// Local reference cards. Stable topic and conversation IDs are the only
// data that can be bookmarked. Each line has the same role in both languages.
const PocketBook=(()=>{
  const raw=`@talk|听不懂时
talk1|请说慢一点|太快 没听清 讲慢点 慢一点 说慢点 慢些 跟不上 慢慢讲 慢点说 请说慢点 慢一点说 再慢点 语速慢点 没跟上
您能说慢一点吗？|Could you speak a little more slowly, please?|¿Podría hablar un poco más despacio, por favor?
当然。从这里往左拐。|Of course. Turn left here.|Claro. Gire a la izquierda aquí.
明白了，谢谢您。|I see. Thank you.|Entiendo. Muchas gracias.
talk2|请再说一遍|没听清 重复 再说一次 再讲一次 重说 听漏 说多一次 重复一遍 重说一遍
对不起，您能再说一遍吗？|Sorry, could you say that again?|Perdone, ¿podría repetirlo?
我说我们五点关门。|I said we close at five.|Le decía que cerramos a las cinco.
五点，对吗？|At five, right?|¿A las cinco, verdad?
talk3|请写下来|不会拼 地址 记下来 打字 看不懂
您能帮我写下来吗？|Could you write that down for me?|¿Me lo podría escribir?
好的。写在这里行吗？|Sure. Can I write it here?|Claro. ¿Se lo escribo aquí?
可以，谢谢。|Yes, thank you.|Sí, gracias.
talk4|换个说法|意思 听不懂 解释 简单点 换句话 简单说 我听不懂 我不明白 没听懂 换一种说法 能换个说法
这个词我没听懂。|I didn’t understand that word.|No he entendido esa palabra.
要我举个例子吗？|Would you like an example?|¿Quiere que le ponga un ejemplo?
好，可以换个说法吗？|Yes, please. Could you put it another way?|Sí, por favor. ¿Podría decirlo de otra manera?
talk5|确认刚才听到的时间|时间 确认 核实 几点
我想确认一下，是下午三点吗？|Just to check, is that three in the afternoon?|Para confirmar, ¿es a las tres de la tarde?
差一点，是三点半。|Almost. It’s at half past three.|Casi. Es a las tres y media.
好的，三点半见。|Okay, see you at three thirty.|De acuerdo, nos vemos a las tres y media.
talk6|找中文服务|中文 汉语 中文服务 有人会说中文 中文翻译 Mandarin Chinese chino
请问这里有人会说中文吗？|Does anyone here speak Chinese?|¿Hay alguien aquí que hable chino?
我帮您问一下。|Let me ask around for you.|Voy a preguntar.
谢谢，我可以在这里等。|Thank you. I can wait here.|Gracias. Puedo esperar aquí.
@way|问路找地方
way1|找洗手间|厕所 卫生间 洗手间 公厕 restroom toilet servicios aseos 厕所在哪 洗手间在哪 卫生间在哪 在哪里洗手 去卫生间
请问洗手间在哪里？|Excuse me, where’s the bathroom?|Perdone, ¿dónde está el baño?
走到尽头，然后往右。|Go to the end and turn right.|Siga hasta el final y gire a la derecha.
在这一层吗？|Is it on this floor?|¿Está en esta planta?
way2|请在地图上指路|迷路 找不到 位置 导航 地图
您能在地图上指给我看吗？|Could you show me on the map?|¿Me lo puede señalar en el mapa?
可以，您现在在这里。|Sure. You’re here.|Claro. Está aquí.
我该往哪个方向走？|Which way should I go?|¿Por dónde tengo que ir?
way3|问步行时间|走路 步行 多久 多远 远吗
从这儿走过去要多久？|How long does it take to walk there from here?|¿Cuánto se tarda en llegar a pie desde aquí?
大约十分钟。|About ten minutes.|Unos diez minutos.
我得过马路吗？|Do I need to cross the street?|¿Tengo que cruzar la calle?
way4|找地铁站|地铁 车站 metro subway underground station 找地铁 地铁在哪里 在哪坐地铁
最近的地铁站在哪里？|Where’s the nearest subway station?|¿Dónde está la estación de metro más cercana?
在广场另一边。|It’s on the other side of the square.|Está al otro lado de la plaza.
哪个入口有电梯？|Which entrance has an elevator?|¿Qué entrada tiene ascensor?
way5|找出口|出站 出口 大门 方向
请问出口往哪儿走？|Excuse me, which way is the exit?|Perdone, ¿por dónde se sale?
请跟着绿色的标志走。|Follow the green signs.|Siga las señales verdes.
这扇门可以出去吗？|Can I go out through this door?|¿Puedo salir por esta puerta?
way6|请人叫车去机场|叫车 打车去机场 去机场 帮忙叫车 出租车上车 在哪里上车 哪儿上车 出租 打的 taxi
能帮我叫辆去机场的出租车吗？|Could you call me a taxi to the airport, please?|¿Podría pedirme un taxi al aeropuerto, por favor?
好的，五分钟后车就到。|Sure. It’ll be here in five minutes.|Claro. Llegará en cinco minutos.
我应该在哪里上车？|Where should I get in?|¿Dónde tengo que subir?
@ride|乘车买票
ride1|买两张票|火车 车票 购票 两人 两张 单程 ticket boletos 两张车票 车票怎么买 买车票 买火车票 买两张票
请给我两张去市中心的票。|Two tickets to the city center, please.|Dos billetes al centro, por favor.
单程还是往返？|One way or round trip?|¿Solo ida o ida y vuelta?
单程就好，谢谢。|One way, please.|Solo ida, gracias.
ride2|确认是否到机场|公交 巴士 机场 方向 公共汽车 aeropuerto airport 怎么去机场 到机场吗 巴士去机场 去机场怎么走
这辆公交车到机场吗？|Does this bus go to the airport?|¿Este autobús va al aeropuerto?
到，但需要换一次车。|Yes, but you’ll need to change buses once.|Sí, pero tiene que hacer un transbordo.
我应该在哪里换车？|Where should I change buses?|¿Dónde tengo que hacer el transbordo?
ride3|坐出租车|打车 的士 出租 叫车 司机 地址 taxi
请送我到这个地址。|Could you take me to this address, please?|¿Me puede llevar a esta dirección, por favor?
好的，您赶时间吗？|Sure. Are you in a hurry?|Claro. ¿Tiene prisa?
不赶。大概要多久？|No. About how long will it take?|No. ¿Cuánto tardaremos más o menos?
ride4|问发车时间|发车 列车 班次 火车 站台 下一班
下一班车什么时候开？|When does the next train leave?|¿Cuándo sale el próximo tren?
还有二十分钟。|In twenty minutes.|Dentro de veinte minutos.
从哪个站台出发？|Which platform does it leave from?|¿De qué andén sale?
ride5|提醒到站|下车 坐过站 公交 车站 提醒
到这一站时能提醒我一下吗？|Could you let me know when we get to this stop?|¿Me puede avisar al llegar a esta parada?
没问题，还有两站。|Of course. It’s two stops from here.|Claro. Faltan dos paradas.
谢谢，我就在这儿等。|Thanks. I’ll wait right here.|Gracias. Espero aquí.
ride6|机场转机|转机 中转 换乘 航班 托运行李 飞机 转航班 connection connecting flight transfer
请问在哪里转机？|Excuse me, where do I go for connecting flights?|Perdone, ¿por dónde se va a los vuelos de conexión?
请跟着转机的指示牌走。|Please follow the signs for flight connections.|Siga las indicaciones para vuelos de conexión.
我需要重新托运行李吗？|Do I need to check my bags in again?|¿Tengo que volver a facturar el equipaje?
@food|餐厅点餐
food1|不要辣|不辣 不吃辣 别放辣椒 不放辣 不要放辣椒 免辣 spicy chile picante 不要辣 不要辣椒 不能吃辣 不辣的 没有辣椒 不加辣 免辣 别放辣 可以不加辣吗
这道菜可以做成不辣的吗？|Could you make this dish mild, with no chili, please?|¿Podrían preparar este plato sin picante?
可以，我们把酱汁分开放。|Sure. We can put the sauce on the side.|Sí, podemos poner la salsa aparte.
太好了，酱汁请分开放。|Great. Sauce on the side, please.|Perfecto. La salsa aparte, por favor.
food2|找素食|素菜 不吃肉 不能吃肉 素的 无肉 vegetarian vegetariano 有素食吗 有素食 素食 素食者 不要肉 素食餐厅
你们有什么素菜？|What vegetarian dishes do you have?|¿Qué platos vegetarianos tienen?
有蘑菇饭和沙拉。|We have mushroom rice and a salad.|Tenemos arroz con setas y ensalada.
我要蘑菇饭，谢谢。|I’ll have the mushroom rice, please.|Para mí, el arroz con setas, por favor.
food3|要一杯水|喝水 饮料 冰块 water agua 不要加冰 不加冰 水不加冰 要不要加冰 不要冰块
能给我一杯水吗？|Could I have a glass of water, please?|¿Me trae un vaso de agua, por favor?
要加冰吗？|Would you like ice?|¿Con hielo?
不要冰，谢谢。|No ice, thank you.|Sin hielo, gracias.
food4|打包带走|打包 外带 带走 外卖 takeaway takeout para llevar 能打包吗 帮忙打包 打包带走
可以帮我把这个打包吗？|Could you pack this up for me, please?|¿Me puede poner esto para llevar, por favor?
当然了，您需要袋子吗？|Of course. Do you need a bag?|Claro. ¿Necesita una bolsa?
要一个，谢谢。|Yes, one bag, please.|Sí, una bolsa, por favor.
food5|餐后结账|买单 结帐 埋单 结账 账单 分开付 bill check cuenta 请结账 付账 要买单 结下账 一起付 分单
麻烦结一下账。|Could we have the check, please?|La cuenta, por favor.
一起付还是分开付？|Together or separately?|¿Juntos o por separado?
分开付，谢谢。|Separately, please.|Por separado, gracias.
food6|看菜单|菜单 菜单图片 点单 点菜 menu carta
能让我看一下菜单吗？|Could I see the menu, please?|¿Me trae la carta, por favor?
当然，需要英文版的吗？|Of course. Would you like one in English?|Claro. ¿Quiere la carta en inglés?
有带图片的菜单吗？|Do you have a menu with pictures?|¿Tienen una carta con fotos?
@stay|酒店住宿
stay1|办理入住|入住 登记 住宿 前台 预订 预定 酒店 check in check-in reserva 办入住 订房 预订了房间
我有预订，想办理入住。|I have a reservation. I’d like to check in.|Tengo una reserva. Quisiera registrarme.
请问是用谁的名字预订的？|What name is the reservation under?|¿A nombre de quién está la reserva?
这是我的预订确认单。|Here’s my booking confirmation.|Aquí tiene la confirmación de mi reserva.
stay2|寄存行李|行李 箱子 暂存 存包 luggage equipaje 寄行李 放箱子
我可以把行李寄存在这里吗？|Can I leave my luggage here?|¿Puedo dejar aquí el equipaje?
可以，您什么时候回来取？|Of course. When will you pick it up?|Claro. ¿Cuándo viene a recogerlo?
我下午回来取。|I’ll pick it up this afternoon.|Vengo a recogerlo esta tarde.
stay3|问无线网密码|无线网 网络 上网 无线网络 wifi wi fi 密码 无线网络密码 wifi密码 wi-fi password 上网密码 有wifi吗 有无线网吗
无线网密码是多少？|What’s the Wi-Fi password?|¿Cuál es la contraseña del wifi?
写在房卡背面。|It’s on the back of your key card.|Está en el reverso de la tarjeta de la habitación.
我应该连哪个网络？|Which network should I connect to?|¿A qué red me conecto?
stay4|房间报修|空调 房间 坏了 不工作 报修 修理 空调坏了 空调不制冷 空调开不了 空调有问题
房间的空调不工作了。|The air conditioning in my room isn’t working.|El aire acondicionado de mi habitación no funciona.
我们可以派人过去看看。|We can send someone to take a look.|Podemos enviar a alguien para que lo revise.
可以现在过来吗？|Could someone come now?|¿Podría venir alguien ahora?
stay5|延迟退房|退房 几点 晚退房 续住 check out checkout 几点退房 想晚点退房 延时退房
请问几点退房？|What time is checkout?|¿A qué hora hay que dejar la habitación?
中午十二点以前。|By noon.|Antes de las doce del mediodía.
我可以晚一点退房吗？|Could I check out a little later?|¿Podría dejar la habitación un poco más tarde?
stay6|请对方开发票|发票 公司抬头 开票 我要发票 打印发票 报销 invoice factura 开发票 给我开发票 开张发票 可以开发票吗 给我一张发票 给我开张发票
可以给我开张发票吗？|Could I get an invoice, please?|¿Podría hacerme una factura, por favor?
发票抬头写什么？|Who should I make it out to?|¿A nombre de quién la hago?
请用这个公司名称。|Please use this company name.|Ponga el nombre de esta empresa, por favor.
@shop|购物付款
shop1|问价格|多少钱 价钱 价格 打折 优惠 贵 什么价格 价格多少 打折后多少钱
请问这个多少钱？|How much is this, please?|¿Cuánto cuesta esto, por favor?
这件今天有折扣。|This one is on sale today.|Este artículo está de oferta hoy.
折扣后多少钱？|How much is it after the discount?|¿Cuánto cuesta con el descuento?
shop2|换个尺码|尺码 码数 大一号 大一点 小了 试穿 size talla
这件有大一号的吗？|Do you have this in a larger size?|¿Tiene esto en una talla más grande?
我去查一下。|Let me check.|Voy a comprobarlo.
我可以试穿吗？|Can I try it on?|¿Me lo puedo probar?
shop3|找别的颜色|颜色 黑色 蓝色 款式 换颜色 color colour
这款还有别的颜色吗？|Does this come in any other colors?|¿Lo tienen en otros colores?
还有蓝色和黑色。|It also comes in blue and black.|También lo tenemos en azul y en negro.
我能看看蓝色的吗？|Could I see the blue one?|¿Me enseña el azul?
shop4|刷卡付款|付钱 信用卡 银行卡 刷卡 现金 支付 结账 card tarjeta 刷信用卡 信用卡付款 付费 用信用卡 能用信用卡吗
可以刷卡吗？|Can I pay by card?|¿Puedo pagar con tarjeta?
可以，您需要小票吗？|Yes. Would you like a receipt?|Sí. ¿Quiere el recibo?
要的，请给我一张小票。|Yes, I’d like a receipt, please.|Sí, un recibo, por favor.
shop5|退换商品|退货 换货 退款 不合适 return exchange
我想换一下这个。|I’d like to exchange this, please.|Quisiera cambiar esto, por favor.
您有小票吗？|Do you have the receipt?|¿Tiene el recibo?
有，我昨天买的。|Yes, I bought it yesterday.|Sí, lo compré ayer.
shop6|先随便看看|不买 随便看看 我看看 仅仅看看 只是问问 只想问问 先看看 browsing looking
我先看看，谢谢。|I’m just looking, thanks.|Solo estoy mirando, gracias.
好的，有需要随时叫我。|Of course. Let me know if you need anything.|Claro. Si necesita algo, avíseme.
谢谢。这个可以试一下吗？|Thanks. Could I try this one?|Gracias. ¿Puedo probar este?
@class|在学校
class1|请老师再讲一遍|上课 没听懂 作业 老师 讲解 解释
这部分能再讲一遍吗？|Could you explain this part again?|¿Puede explicar esta parte otra vez?
好，哪一步你觉得难？|Sure. Which step is difficult for you?|Claro. ¿Qué paso te resulta difícil?
我不太懂最后一步。|I don’t quite understand the last step.|No entiendo muy bien el último paso.
class2|借一支笔|文具 同学 铅笔 借东西 pen pencil
能借我一支铅笔吗？|Can I borrow a pencil?|¿Me prestas un lápiz?
可以，给你。|Sure, here you go.|Claro, aquí tienes.
谢谢，下课还你。|Thanks. I’ll give it back after class.|Gracias. Te lo devuelvo después de clase.
class3|问作业什么时候交|截止 提交 日期 作业 上交 homework due
这份作业什么时候交？|When is this assignment due?|¿Para cuándo es esta tarea?
周五上课前。|Before class on Friday.|Para el viernes antes de clase.
要在网上交吗？|Should we turn it in online?|¿Hay que entregarla por internet?
class4|加入小组|组队 小组 一起 分组 合作
我能加入你们组吗？|Can I join your group?|¿Puedo trabajar con ustedes?
可以。你想负责哪一部分？|Sure. Which part would you like to do?|Claro. ¿Qué parte quieres hacer?
我可以做开头介绍。|I can do the introduction.|Puedo hacer la introducción.
class5|问词义|单词 意思 这个词 英文 怎么读 拼写
这个词是什么意思？|What does this word mean?|¿Qué significa esta palabra?
它的意思是“一起”。|It means “together.”|Significa “juntos”.
这个词怎么读？|How do you pronounce it?|¿Cómo se pronuncia?
class6|上课迟到|迟到 晚到 进教室 对不起 late
对不起，我迟到了。我可以进来吗？|Sorry I’m late. May I come in?|Perdón por llegar tarde. ¿Puedo pasar?
可以，我们刚开始上课。|Yes, we’ve just started.|Sí, acabamos de empezar.
我们在看第几页？|What page are we on?|¿En qué página estamos?
@work|工作沟通
work1|改会议时间|会议 开会 改期 会议改期 推迟会议 开会时间改了 推迟 约时间 meeting reschedule reunión 会议时间改一下 改个时间 改期 重新预约
能把会议改到明天吗？|Could we move the meeting to tomorrow?|¿Podríamos pasar la reunión a mañana?
可以。上午十点方便吗？|Sure. Does ten in the morning work for you?|Claro. ¿Le viene bien a las diez de la mañana?
可以，请发一份新的邀请。|Yes, please send me an updated invitation.|Sí, envíeme la invitación actualizada, por favor.
work2|确认时区|时间 几点 时区 伦敦 time zone hora
您指的是哪个时区？|Which time zone do you mean?|¿A qué zona horaria se refiere?
我说的是伦敦时间。|I mean London time.|Me refiero a la hora de Londres.
那就是伦敦时间下午两点，对吗？|So that’s two in the afternoon in London, right?|Entonces son las dos de la tarde en Londres, ¿verdad?
work3|在线会议听不清|断断续续 声音 听不到 网络 卡顿 麦克风
抱歉，您的声音断断续续的。|Sorry, your voice is breaking up.|Disculpe, se oye entrecortado.
现在听得清吗？|Can you hear me clearly now?|¿Me oye bien ahora?
现在清楚了，请再说一下最后一点。|Yes, I can. Could you repeat that last point?|Sí, ahora sí. ¿Podría repetir el último punto?
work4|请对方回电|留言 打电话 回电 回电话 消息 电话号码
能请她给我回个电话吗？|Could you ask her to call me back?|¿Puede pedirle que me devuelva la llamada?
好的，您方便接电话的时间是？|Of course. When’s a good time to call?|Claro. ¿Cuándo le viene bien recibir la llamada?
今天下午都可以。|Any time this afternoon is fine.|A cualquier hora de esta tarde está bien.
work5|邮件确认|邮件 发送 确认 文件 email correo
您能把细节发到我的邮箱吗？|Could you email me the details?|¿Podría enviarme los detalles por correo electrónico?
当然，还需要其他资料吗？|Of course. Do you need anything else?|Claro. ¿Necesita algo más?
请把时间表也附上。|Please attach the schedule as well.|Adjunte también el calendario, por favor.
work6|没收到邮件|邮箱 还没收到 邮件重发 重发 文件 找不到邮件 resend correo email
我还没收到您的邮件。|I haven’t received your email yet.|Todavía no he recibido su correo.
我现在再发一次。|I’ll send it again now.|Se lo vuelvo a enviar ahora.
这次收到了，谢谢。|I’ve got it now, thanks.|Ya lo he recibido, gracias.
@trade|采购与交付
trade1|索取报价|价格 询价 报价单 报价 采购 quote quotation presupuesto 报价单 报个价 采购报价 提供报价 报价多少 价格表
能给我发一份报价单吗？|Could you send me a quote?|¿Podría enviarme un presupuesto?
您需要多少件？|How many units do you need?|¿Cuántas unidades necesita?
请按一百件报价。|Could you quote me a price for a hundred units, please?|Por favor, prepare el presupuesto para cien unidades.
trade2|核对运费|运费 包邮 运输 价格 包含 shipping freight envío 包不包邮 价格含运费 运费多少 含不含运费 运费怎么算
这个价格包含运费吗？|Does this price include shipping?|¿Este precio incluye el envío?
运费另算。|Shipping is charged separately.|El envío se cobra aparte.
请告诉我含运费的总价。|Please tell me the total including shipping.|Dígame el precio total con el envío incluido, por favor.
trade3|问最小起订量|起订量 最少 订货 数量 最低 MOQ minimum order quantity 起订数量 最低订多少 最小订购量 最低起订量 最少买多少件
最少要订多少件？|What’s the minimum order quantity?|¿Cuál es la cantidad mínima de pedido?
每种款式至少五十件。|At least fifty units per model.|Al menos cincuenta unidades por modelo.
同一款式可以混合不同颜色吗？|Can we mix colors within the same model?|¿Se pueden combinar colores del mismo modelo?
trade4|确认交期|到货 发货 出货 交货 交期 物流 delivery ship 发货时间 什么时候能到 什么时候发货 几号发货 多久能到 送达时间 到货时间 何时发货
这批货什么时候能发出？|When can you ship this order?|¿Cuándo pueden enviar este pedido?
我们周五可以发货。|We can ship it on Friday.|Podemos enviarlo el viernes.
预计什么时候能送到？|When do you expect it to arrive?|¿Cuándo está previsto que llegue?
trade5|索取样品|样品 样本 照片 规格 尺寸 sample muestra
下单前能先看个样品吗？|Could we see a sample before placing an order?|¿Podemos ver una muestra antes de hacer el pedido?
可以。您想看哪个型号？|Of course. Which model would you like to see?|Claro. ¿Qué modelo le gustaría ver?
这个型号。也请把规格发给我。|This model, please. Could you also send me the specifications?|Este modelo, por favor. ¿Me puede enviar también las especificaciones?
trade6|跟进物流|追踪 单号 快递 物流 催货 货运 催单 tracking number seguimiento
能把货物的追踪号发给我吗？|Could you send me the tracking number for the shipment?|¿Podría enviarme el número de seguimiento del envío?
我们刚发到您邮箱了。|We just emailed it to you.|Se lo acabamos de enviar por correo electrónico.
也请确认一下预计到货日期。|Please confirm the estimated delivery date as well.|Confirme también la fecha prevista de entrega, por favor.
@help|找人帮忙
help1|请人帮忙|帮我 帮助 麻烦 求助 help ayuda
不好意思，您能帮我一下吗？|Excuse me, could you help me?|Disculpe, ¿podría ayudarme?
当然。您需要什么帮助？|Of course. What do you need?|Claro. ¿Qué necesita?
我在找服务台。|I’m looking for the information desk.|Busco el mostrador de información.
help2|手机丢了|找不到 手机 遗失 丢失 失物招领 lost phone móvil 手机丢了 手机不见了 I lost my phone
我的手机丢了。|I’ve lost my phone.|He perdido el móvil.
您最后一次见到它是在哪里？|Where did you last see it?|¿Dónde lo vio por última vez?
在公交车上。失物招领处在哪里？|On the bus. Where’s the lost and found?|En el autobús. ¿Dónde está la oficina de objetos perdidos?
help3|联系同行的人|走散 朋友 找人 电话 一起 同伴
我和朋友走散了。|I got separated from my friends.|Me he separado de mis amigos.
您记得他们的电话号码吗？|Do you remember their phone number?|¿Recuerda su número de teléfono?
记得，我能借用一下电话吗？|Yes. Could I use a phone, please?|Sí. ¿Podría usar un teléfono, por favor?
help4|给手机充电|没电 充电 电源 插座 电池 手机 charger
我的手机没电了。|My phone battery is dead.|Me he quedado sin batería en el móvil.
那边有一个插座。|There’s an outlet over there.|Hay un enchufe allí.
请问这里可以借到充电器吗？|Could I borrow a charger here?|¿Me pueden prestar un cargador aquí?
help5|把话转达给别人|转告 留言 传话 口信 消息 message
您能帮我捎个口信吗？|Could you pass along a message for me?|¿Podría dar un recado de mi parte?
可以，您想说什么？|Sure. What would you like me to say?|Claro. ¿Qué quiere que diga?
请告诉他们我在正门等。|Please tell them I’m waiting at the main entrance.|Dígales que estoy esperando en la entrada principal, por favor.
help6|把包落在车上了|丢包 背包 包丢了 忘在 公交 寻物 lost bag mochila
我把包忘在公交车上了。|I left my bag on the bus.|Me he dejado la bolsa en el autobús.
包是什么颜色的？|What color is it?|¿De qué color es?
是个黑色的背包。|It’s a black backpack.|Es una mochila negra.`
  const topics=[],cards=[],source=raw.split('\n')
  for (let i=0;i<source.length;) {
    const head=source[i++]
    if (head.startsWith('@')) {
      const [id,name]=head.slice(1).split('|')
      topics.push({id,name})
      continue
    }
    const [id,title,tags]=head.split('|')
    const topic=topics.at(-1)
    const rows=source.slice(i,i+3).map(line=>{
      const [zh,en,es]=line.split('|')
      return {zh,en,es}
    })
    cards.push({id,title,tags,topic,rows})
    i+=3
  }
  const byId=new Map(cards.map(c=>[c.id,c]))
  function lines(card,lang) {
    return card.rows.map((row,i)=>({lang,zh:row.zh,text:row[lang],src:'pocket-'+lang+'-'+card.id+'-'+i+'.m4a'}))
  }
  function tasks() {
    const out={}
    for (const lang of ['en','es']) for (const card of cards) {
      lines(card,lang).forEach(({text,src},i)=>{
        const es=lang==='es'
        const voice=es?(i===1?'em_alex':'ef_dora'):(i===1?'am_michael':'af_heart')
        out[src]=[text,voice,es?.91:.94,es?'es':'en-us']
      })
    }
    return out
  }
  // Accent-insensitive lookup is only for finding a phrase. Spelling
  // exercises continue to distinguish accents, ñ and n in the other modes.
  const fold=text=>text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
    .replace(/['’‘]/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
  const search=cards.map(card=>({
    card,title:fold(card.title),keywords:fold(card.tags),topic:fold(card.topic.name),
    lines:card.rows.map(r=>fold([r.zh,r.en,r.es].join(' ')))
  }))
  function matches(field,term) {
    // Avoid finding "bill" in "billetes", or "bajar" in "trabajar".
    if (!/\p{Script=Han}/u.test(term)) return (' '+field+' ').includes(' '+term+' ')
    for (let i=field.indexOf(term); i!==-1; i=field.indexOf(term,i+1)) {
      if (i===0 || !/[不没别无]/u.test(field[i-1])) return true
    }
    return false
  }
  function core(text) {
    // Only shorten polite phrasing if a full query had no match. Leave
    // negation and any other constraints in the request intact.
    const less=text.replace(/^(?:(?:麻烦|请问一下|请问|请|我想问一下|我想知道|我想问|我想要|我想|我要|我需要|我可以|能不能|能否|能帮我|您能|你能|您|你|帮我|能|这里|这儿|这边|可以|有没有|找一下|找)(?=.{2}))+/, '')
      .replace(/(?:在哪里|在哪儿|在哪|一下|吗|呢|啊|么|可以吗)+$/,'')
    return less.length>=2?less:text
  }
  function find(query='',topic='',stars) {
    const full=fold(query.slice(0,80))
    if (query.trim() && !full) return []
    for (const needle of new Set([full,core(full)])) {
      const terms=needle.split(' ')
      const results=[]
      for (const entry of search) {
        const {card,title,keywords,lines}=entry
        if (topic && card.topic.id!==topic) continue
        if (stars && !stars.includes(card.id)) continue
        const fields=[title,keywords,...lines,entry.topic]
        if (needle && !terms.every(t=>fields.some(f=>matches(f,t)))) continue
        const first=fields.findIndex(f=>matches(f,needle))
        const rank=!needle ? 0 : title===needle ? -1 : first<0 ? fields.length : first
        const hit=needle&&title!==needle&&[0,2,1].find(i=>terms.every(t=>matches(lines[i],t)))
        results.push({card,rank,hit:hit||0})
      }
      if (!needle && stars) return results.sort((a,b)=>stars.indexOf(a.card.id)-stars.indexOf(b.card.id))
      if (results.length) {
        const found=results.some(x=>x.rank<6)?results.filter(x=>x.rank<6):results
        return found.sort((a,b)=>a.rank-b.rank)
      }
    }
    return []
  }
  function read(raw) {
    const empty={v:1,stars:[]}
    if (!raw || raw.length>3000) return empty
    try {
      const x=JSON.parse(raw)
      if (x?.v===1 && Array.isArray(x.stars))
        return {v:1,stars:[...new Set(x.stars.filter(k=>byId.has(k)))]}
    } catch {}
    return empty
  }
  return {topics,cards,byId,lines,tasks,find,read}
})()
if (typeof module!=='undefined') module.exports=PocketBook
