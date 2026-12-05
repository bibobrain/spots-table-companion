/* Settlement, moments and current-game reading. Authored text stays in its registry;
 * selective player notes and the requested clock styling are a presentation layer. */
(function(root){
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const $=id=>document.getElementById(id);
  let api,selectedFrom=null,selectedTo=null,howlFaces=[];
  let glossSerial=0,activeGloss=null,glossTimer=null;
  let journalReturn=null,journalObserver=null;
  /* BEGIN GENERATED PLAYER NOTES */
  // Generated from convergence/runtime-player-notes.json; the author registry is unchanged.
  const playerNotes=Object.freeze({
    "approved-dice-or-die": "Do or die：拼死一搏。",
    "approved-live-from-death": null,
    "approved-next-time": null,
    "anchor-cliff-dogwalk": null,
    "EN-013": "兔子太多，帽子不够。",
    "EN-009": "正面我赢，反面你输。",
    "EN-005": "直译为“著名的遗言”，常接在某句笃定的断言之后。",
    "EN-014": "韩·索罗驾驶千年隼躲避帝国战机，打算进入小行星带。C-3PO 正向他报告穿越的成功几率，韩打断它：“别告诉我几率。”",
    "EN-011": "黑暗中的一笔贷款。原作成就条件为拥有 100 家银行。",
    "EN-025": "薛定谔设想把一只猫与放射性原子、探测器和毒药封在箱中。原子若衰变，装置就会释放毒药；猫的生死由这一微观事件决定。",
    "EN-022": "原作成就条件：通关时只持有一件遗物。",
    "ZH-014": "旧识来投靠卫江州，他不加招待，只送来一斤名叫“王不留行”的药。客人收到后便备车离开。李弘范听说，叹他刻薄，竟连草木也拿来使唤。",
    "ZH-024": "插入正闰秒时，UTC 在 23:59:59 之后记作 23:59:60，再进入次日 00:00:00。",
    "ZH-009": "词中人醉倒在松树旁，问松树自己醉得怎样。他以为松树动了，要来搀扶，便伸手推开：“去！”",
    "ZH-010": "惠子种出能容五石的大葫芦，盛水时不够坚固，剖开作瓢又太大，便把它打碎了。庄子问他：何不用它作浮具，浮游江湖？",
    "ZH-007": "陶渊明不懂音律，却存着一张无弦琴。每逢酒兴适意，便取来抚弄。",
    "ZH-011": "宋人一家靠防止手皲裂的药方漂洗丝絮。客人用百金买下药方，后来将它用于吴、越两军的冬日水战，助吴军获胜，得到封地。",
    "ZH-016": "行军途中找不到水，曹操对士卒说，前面有大片梅林，梅子又甜又酸。士卒听后口中生津，继续前行，终于找到水源。",
    "R3-003": "原谚 Beggars can’t be choosers：乞求的人无从挑选。",
    "R3-006": "原语 Too big to fail：大而不能倒，指规模或影响大到不能轻易放任其破产。",
    "R3-007": "老师教孩子“大”字，次日写“太”，解释说多了一点，是太公的太。再写“犬”，孩子仍认作太。老师问，点都在外面了，怎么还是太？孩子答：“那便是外太公了。”",
    "R3-008": "鹰停在高处等着捕兔，却被藏在暗处的弓箭手射中。它看见箭尾装着自己翅膀上的羽毛。",
    "R3-011": "《Baba Is You》中，关卡规则由可以推动的文字组成。把文字重新排成句子，规则就随之改变。",
    "R3-012": "主人极吝啬，从不请客。仆人提着一篮碗去河边洗，有人问是不是家里要宴客。仆人答：要等主人请客，除非下辈子。主人知道后骂道：“谁让你轻易许下日子！”",
    "R3-013": "顾恺之请假东归，几番请求才获准使用布帆。行至破冢，遇大风受挫。他写信回报：“地名破冢，真破冢而出。行人安稳，布帆无恙。”",
    "R3-014": "有人卖“上好跳蚤药”。买者问怎样使用，他答：先捉住跳蚤，再把药涂进它嘴里，跳蚤便会死。",
    "R3-016": "孙楚想说“枕石漱流”，误说成“漱石枕流”。王济问：水怎么枕，石头怎么漱？孙楚答：枕水是为了洗耳，漱石是为了磨牙。",
    "R3-017": "达摩克利斯羡慕狄奥尼修斯的富贵，被请去享用王者的宴席。席间，一把利剑用一根马鬃悬在他头顶；他再也无心吃喝，求主人放他离开。",
    "R3-018": "原指送达时已死亡，也用来形容刚提出便无法实行的计划。",
    "R3-019": "劫彼得的钱，偿保罗的债。",
    "R3-020": "福斯塔夫在战场上装死，躲过道格拉斯。哈尔离开后，他爬起来说，勇敢中更可取的部分是审慎，自己正是靠它保住了性命。",
    "R3-021": "狼被骨头卡住，许诺重酬，请鹤把头伸进它嘴里取骨。事成后鹤索要报酬，狼却说：你的头伸进狼嘴，还能完整抽回，报酬已经够了。",
    "R3-022": "大山震动呻吟，众人从各处赶来，担心将有灾难发生。等到最后，只跑出一只老鼠。",
    "R3-023": "守财奴把金子埋在墙边，每天去看，从不使用。金子被偷后，他放声痛哭。邻人劝他放块石头回去：既然从来不用，石头也能派上同样的用场。",
    "R3-024": "动物们争论谁一胎生的孩子多，来问母狮。母狮回答：只生一个，但那是一头狮子。",
    "R3-025": "小羊站在屋顶上，辱骂路过的狼。狼抬头说：骂我的不是你，是你站着的屋顶。",
    "R3-026": "老人背着柴走了很远，疲惫地放下担子，召唤死神。死神现身问他有什么事，他连忙说：帮我把这捆柴放回肩上。",
    "R3-027": "饿狐狸钻进橡树洞，吃了牧人留下的面包和肉，肚子胀得出不来了。另一只狐狸听见它哀叫，说：等你瘦回钻进去时的样子，就能出来了。",
    "R3-028": "骑马人假装买兔子，接过猎人的兔子便策马跑了。猎人追不上，朝他喊：走吧，这只兔子算我送你的。",
    "R3-029": "比尔斯把“退位”定义为：君主借此表示，自己已经觉察到宝座的高温。",
    "R3-030": "一个有收入的人，早有先见之明，离开了会向他征敛的地方。",
    "R3-031": "在危急关头用双腿思考的人。",
    "R3-033": "MORE：“太多”的比较级。",
    "R3-035": "有人送曹操一杯酪，曹操吃了一点，在杯盖上写“合”给众人看。众人不解，杨修便吃起来，说：曹公让每人吃一口，还有什么疑问？",
    "R3-036": "冥王派鬼卒寻找名医，要找门前没有冤鬼的。鬼卒见各家医馆门前都有许多鬼，终于找到一家只有一个。上前一问，原来昨天才挂出药牌。",
    "R3-037": "妻子倒掉酒、砸了酒器，劝刘伶戒酒。刘伶说自己管不住，须向神明立誓，请她备好酒肉。祭品摆齐，他跪下祝道，自己天生以酒为名，妇人的话不可听，随即吃肉喝酒，又醉了。",
    "R3-038": "有人听说佛曾舍身喂鹰、喂虎，想要效仿，便不挂蚊帐，用血喂蚊。佛化作老虎来试他，他大叫：零星吃些还可以，这样的大宴，实在请不起。",
    "R3-039": "当铺本钱用尽，在“当”字上加一个“停”。后来有人赎当，本钱回来，又在“停”上加一个“不”。旁人见了说：我看这当铺，实在有些“不停当”。",
    "R3-040": "王子猷暂借别人的空宅居住，也叫人种竹。有人问，暂住何必如此？他吟啸良久，指着竹子说：“何可一日无此君？”",
    "R3-041": "王孝伯说，名士不必有奇才，只须常得无事、痛饮酒、熟读《离骚》，便可称为名士。",
    "R3-042": "父亲被老虎衔走，儿子持弓追赶，拉满弓正要射。父亲从虎口喊道：“我儿须是兜脚射来，不要伤坏了虎皮，没人肯出价钱。”",
    "R3-043": "王导枕着周顗的膝，指着他的肚子问：“卿此中何所有？”周顗答：“此中空洞无物，然容卿辈数百人。”",
    "R3-044": "晋武帝刚登位，抽签占王朝传世的数目，只抽到“一”，君臣都变了脸色。裴楷上前引《老子》：“天得一以清，地得一以宁，侯王得一以为天下贞。”武帝才高兴起来。",
    "R3-045": "有人问张翰：“卿乃可纵适一时，独不为身后名邪？”他答：“使我有身后名，不如即时一桮酒！”",
    "R3-046": "羊祜向客人夸自己的鹤善舞，客人叫来一看，鹤却不肯舞。后来庾亮听人称赞刘遵祖，召来交谈却很失望，便称他为“羊公鹤”。",
    "R3-047": "温峤与商人赌樗蒲，输得无钱脱身，便在船中向好友庾亮大喊：“卿可赎我！”庾亮送钱来，他才得以回去。这样的事发生过数次。",
    "R3-048": "两个儿子问父亲拿什么下饭。父亲让他们每吃一口饭，就看一眼墙上的腌鱼。弟弟告状，说哥哥多看了一眼，父亲说：“咸杀了他。”",
    "R3-049": null,
    "R3-050": "先生初到东家授课，东家杀鹅设宴。饮酒将毕，先生说自己还要叨扰许多日子，往后的饭菜不必罗列，指着盘中的鹅说：“日日只此一味足矣。”",
    "R3-051-a": "殷洪乔赴任豫章，别人托他捎带一百多封信。他到了石头城，把信全部扔进水里，说：“沉者自沉，浮者自浮，殷洪乔不能作致书邮。”",
    "R3-051-b": "殷洪乔赴任豫章，别人托他捎带一百多封信。他到了石头城，把信全部扔进水里，说：“沉者自沉，浮者自浮，殷洪乔不能作致书邮。”",
    "R3-052": "桓温欠下赌债，请袁耽解围。袁耽换了衣服前来，债主没认出他，开局还说：“你难道能有袁彦道的本事？”袁耽接连掷胜，取出布帽扔向对方，大叫：“汝竟识袁彦道不？”袁彦道正是袁耽。",
    "R3-053": "范玄平在简文帝座前谈论，快要被驳倒，拉住王长史说：“卿助我。”王长史答：“此非拔山力所能助！”“拔山”出自项羽的“力拔山兮气盖世”。",
    "R3-054": "卖壶人挑着瓷壶过山，遇虎扑来，忙把壶接连扔过去，虎仍不退。只剩最后一壶时，他喊：“畜生，畜生！你若去，也只是这一壶。你就不去，也只是这一壶了！”",
    "R3-057": "凯撒遭众人围刺，看见布鲁图也动手，问道：“连你也是，布鲁图？”随后说：“那么倒下吧，凯撒。”",
    "R3-058": "原句 Veni, vidi, vici，意为“我来，我见，我征服”。普鲁塔克记载，凯撒迅速击败法尔纳克斯后，以这三个词向友人报捷。",
    "R3-059": "“世间荣华如此消逝。”",
    "R3-060": "师父外出，学徒念咒让扫帚提水，却忘了让它停下的咒语。水漫出来，他把扫帚劈成两半，两截又都开始提水。师父回来，才让它们停下。",
    "R3-061": "“一切都是最好的安排。”庞格罗斯教导老实人：他们生活在一切可能世界中最好的一个，事物都是为最好的目的而造的；鼻子为戴眼镜而生，腿为穿袜子而生。",
    "R3-062": "庭审中宣布休庭的用语。",
    "R3-063": "破产保护。",
    "R3-064": "合同中的可分割条款：某一条款无效时，其余条款仍可继续有效。",
    "R3-065": "常做成小猪形状的储钱罐。",
    "R3-066": "商品说明：不附电池。",
    "R3-068": "庖丁解牛后：“提刀而立，为之四顾，为之踌躇满志，善刀而藏之。”",
    "R3-069": "大鹏将飞往南海，斥鴳笑它：“彼且奚适也？”它说自己跳起来飞，不过数丈便落下，盘旋于蓬蒿之间，“此亦飞之至也”。",
    "R3-070": "朱泙漫向支离益学屠龙，耗尽家财，花了三年学成，却没有地方施展这门本领。",
    "R3-071": "楚人到郑国卖珍珠，把匣子做得精美，又用香料熏香、珠玉装饰。郑人买走匣子，把珍珠还给了他。",
    "R3-072": "郗愔积财数千万，儿子郗超常与他谈起财货。郗愔说他无非想要自己的钱，便开库一天，任他取用，本以为不过少掉几百万。郗超一天里把钱散给亲友，几乎散尽，父亲听说后惊愕不已。",
    "R3-073": "“芝麻开门”是藏宝洞的口令。卡西姆进洞后忘了“芝麻”，接连喊出大麦等谷物的名字，石门始终没有打开。",
    "R3-074": "《Portal》片尾曲。主角击败人工智能 GLaDOS 后，片尾仍响起它的歌声，唱着自己还活着。",
    "R3-075": "《Undertale》中，同一区域的普通遭遇被清空后，再次进入战斗画面，怪物不再出现，屏幕显示：“But nobody came.”",
    "R3-076": "《Balatro》中的小丑牌名。原卡效果是让列明的概率翻倍，例如把六分之一变为三分之一。",
    "R3-077": "流传的报错图片写着：“Task failed successfully.”——任务成功地失败了。",
    "R3-078": "出自“压垮骆驼的最后一根稻草”的说法。",
    "R3-079": "契约或告示中用较小字体印出的条款。",
    "R3-080": "维持运转所需的最少人手。",
    "R3-081": "白皇后想雇爱丽丝做女仆，答应每周两便士、隔天给果酱。她又说，昨天有果酱，明天有，今天没有。爱丽丝说总有一天轮到今天吧。皇后坚持：“果酱隔天才有；今天可不是别的那一天。”原文用的是 every other day。",
    "R3-082": "白皇后说自己一百零一岁零五个月又一天。爱丽丝不信，说不可能的事无法相信。皇后回答她只是练习太少，自己小时候每天练半个钟头，有时早餐前便相信了六件不可能的事。",
    "R3-083": "红皇后拉着爱丽丝不停地跑。停下时，两人仍在原来那棵树下。爱丽丝问为什么没有前进；红皇后说，在这里得用尽全力奔跑才能留在原地，若要去别处，还得跑得快一倍。",
    "R3-084": "安东尼奥未能按期偿债，夏洛克依借据要求割取他的一磅肉。鲍西娅准许割肉，却指出契约没有准许流一滴血，也不能多割或少割分毫。",
    "R3-085": "理查三世的马已战死。部下劝他撤退，他拒绝，仍要寻找里士满继续作战，喊道：“一匹马！用我的王国换一匹马！”",
    "R3-086": "安提戈努斯把婴儿留在荒野，风暴中遇到一头熊。剧本随即写道：“退场，被熊追逐。”后面的对话交代，他被熊吃掉了。",
    "R3-087": "达林顿勋爵称温夫人为“迷人的清教徒”。她说，“迷人”这个形容词是多余的。他答，自己忍不住：“我能抵抗一切，除了诱惑。”",
    "R3-088": "西西弗斯在冥界受罚，用双手把巨石推向山顶。每当石头快要越过山顶，它便滚回平地，他又下去重新推。",
    "R3-089": "达那伊得斯在冥界受罚，不断往有孔的水罐里注水，始终无法把罐子装满。",
    "R3-090": "弥达斯求得点金的能力，手碰到的东西都会变成黄金。坐下用餐时，面包和肉也变成了黄金。他无法进食，请求收回这个愿望。",
    "R3-091": "俄耳甫斯获准带欧律狄刻离开冥界，条件是到地面以前不能回头看她。走出去之前，他回头望向她，欧律狄刻随即又被带回冥界。",
    "R3-092": "赫拉克勒斯毁去勒耳那水蛇的一颗头，伤口处便长出两颗。他请伊俄拉俄斯用火烧灼颈部，阻止新的头长出来。",
    "R3-093": "普罗克鲁斯忒斯让过路人躺上床，把比床长的身体截短，比床短的拉长，直到与床一样长。",
    "R3-094": "喀耳刻警告奥德修斯，塞壬的歌声会迷住靠近的人，使他们无法归家。他仍想听歌，便用蜡塞住同伴的耳朵，让他们把自己绑在桅杆上，并嘱咐：若他要求松绑，就绑得更紧。",
    "R3-095": "埃俄罗斯把妨碍返航的风封在袋里，只留顺风送奥德修斯回家。同伴以为袋中藏着金银，趁他睡着时打开袋口，风便把船吹回了远处。",
    "R3-096": "丈夫奥德修斯多年未归，佩涅洛佩以给公公织裹尸布为由，请求求婚者等布织完再谈婚事。她白天织，夜里拆，拖延了三年；第四年被侍女揭露，才不得不织完。",
    "R3-097": "麦克斯韦设想，在两边温度相同的气体之间设一道隔板，由一个能辨认分子速度的存在控制小门，把快分子放往一边、慢分子放往另一边，使两边逐渐分出冷热。",
    "R3-098": "筌（quán）是捕鱼的器具。原文说：“筌者所以在鱼，得鱼而忘筌。”随后又说：“言者所以在意，得意而忘言。”",
    "R3-099": "庾冰逃难，船卒把他藏在小船上。搜捕正紧，船卒喝醉回来，挥桨大喊庾冰就在船里，搜捕者却当作醉话。事后庾冰要报答他，船卒不求官爵，只愿余生有足够的酒喝。庾冰便为他置办房屋，使家中常备百斛酒。",
    "R4-002": "麦克白夫人梦游时反复搓手，试图洗掉她以为还留在手上的血迹，口中喊着：“出去，可恶的血迹！我叫你出去！”",
    "R4-003": "两只青蛙被蛇吞下。一只说这里至少不再潮湿，还包食宿；另一只问，住处是有了，伙食在哪里？它回答：“我们自己就是伙食。”board 在这里指伙食。",
    "R4-004": "钟馗的妹妹送来一坛酒、两只鬼，礼帖写着：“哥哥若嫌礼物少，连挑担的是三个。”钟馗便把三只鬼一起送去下锅。担上的鬼问挑担的鬼：“我们死是本等，你却何苦来挑这担子？”",
    "R4-005": "侦探追查一名死者的凶手，跟着一条线索走了整整一年，最后来到停尸房。线索指向登记册，他读到官方记载：死者已经死了。侦探随即赶回警局报告进展。",
    "R4-006": "遗产官司已经结案，律师却申请重审。法官问理由，律师说：付清诉讼费和各项费用后，遗产居然还有剩余。法官想了想，认为法院或许低估了遗产价值，决定考虑这项申请。",
    "R4-020": "列车相撞，一位老酒客身受重伤。旁人把酒倒在他唇上，想使他苏醒。他低声说：“波亚克，1873年。”随后死去。",
    "R4-032": "比尔斯将“大洪水”释为：一次著名的初次洗礼实验，洗去了世上的罪孽——以及罪人。",
    "R4-034": "两个饥饿的诗人争一只苹果和一根骨头。阿波罗把苹果分给擅长艺术的，把骨头分给擅长想象的。前者咬坏了牙：苹果是件艺术品。后者正笑他，自己咬向骨头时，牙齿却穿了过去：那是想象中的骨头。",
    "R4-035": "鸟儿生病，猫自称医生，要它们开门让自己进去。鸟儿问它属于哪个医学流派，猫说是“喵疗派”。鸟儿再问：试过“回家疗法”吗？猫听懂后便离开了。Gohomoeopathy 将 go home 与 homoeopathy（顺势疗法）拼在一起。",
    "R4-040": "两条狗为一根骨头争执不下，请羊裁决。羊听完双方陈述，把骨头扔进池塘。狗问为什么，羊回答：“我吃素。”",
    "R4-041": "狮子看见一只贵宾犬，笑它个头太小。贵宾犬郑重答道：“我确实小，不过，先生，我全都是狗。”",
    "R4-044": "狱长给牢房装锁，工匠提醒他：这些锁都能从里面打开。狱长没有停下手里的活，回答说，这正是为日后时运变迁预作的安排。",
    "R4-046": "民兵向州长申请木枪操练，说这样比真枪便宜。州长坚持给真枪，不能为了省钱牺牲战斗力。众人连声道谢，保证妥善保管，一旦打仗，就把枪送回军械库。",
    "R4-048": "路人把山鸡错当凤凰，加倍出钱买下，准备献给楚王。鸟当夜死了，他只遗憾未能献上。楚王听说他的心意，召来厚赏，赏赐超过买鸟价钱的十倍。",
    "R4-049": "有人捡到一支“鱼号”，便吹了一整天，想把鱼引进网里。到晚上，网里没有鱼，连那片海岸也不见鱼了。朋友问收获怎样，他说：“天气不适合捕鱼，不过，今天可是音乐的大日子。”",
    "R4-053": "车轮陷进车辙，车夫只向赫拉克勒斯祈祷。神责备他求助却不肯自助。车夫便拿走车上商人最值钱的货物，马很容易就拉走了剩下的。help oneself 既可指自助，也可指自行取用。",
    "R4-055": "哈姆雷特在母亲房中误杀了波洛涅斯，随后劝母亲悔改、远离克劳狄斯。告别时他说：“我必须残忍，只为仁慈。”紧接着的一句是：“坏事才刚开始，更坏的还在后头。”",
    "R4-056": "约翰王再次加冕。索尔兹伯里劝谏说，这好比给纯金镀金、给百合上色、给紫罗兰添香，是浪费而可笑的过度。",
    "R4-057": "士人耕地得剑，胡商出价百万，约好次日取剑。当夜士人与妻子赏剑，用剑指向庭中捣衣石，石头应声断开。次日胡商发现剑光已尽，才说明这是只能用一次的破山剑，原想拿它劈开宝山。最后，他只出一万买下。",
    "R4-058": "墨丘西奥被提伯尔特刺伤。罗密欧安慰他说伤势不会太重，他答道：“不，没有井那么深，也没有教堂门那么宽，不过已经够了，够用了。”不久，班伏里奥回来报信：墨丘西奥死了。",
    "R4-059": "原诗写道：“以帝国为游戏，以王位为赌注，以大地为赌桌，以人的骨头为骰子。”",
    "R4-063": "杨生醉卧荒草，犬反复浸湿身体、润湿周围的草，使他避过野火。后来杨生落井，犬又引来路人。路人要犬作酬，杨生不肯；犬伸颈望向井中，他明白后才答应。获救后犬被带走，五天后趁夜跑了回来。",
    "R4-064": "堂吉诃德把理发匠的铜盆认作曼布里诺的头盔，对桑丘坚持说：“我告诉你，那就是曼布里诺的头盔。”",
    "R4-065": "诗中作家的头上没有桂冠，只有一顶睡帽：夜里当帽子，白天又作长袜。",
    "R4-067": "原诗先写出身与地位的荣光只是影子，随后说：“没有盔甲挡得住命运；死亡把冰冷的手放在国王身上。”",
    "R4-068": "谚语原句为 After death the doctor：人已死去，医生才到。",
    "R4-069": "一只会说话的猩猩和一壶酒被当作礼物送给县令，外面盖着帕子。县令问是什么，猩猩从笼中回答：“只有我和一壶酒。”县令喜欢它，留下饲养，让它传送言语。",
    "R4-074": "原句说：“胃口随着进食而来。”",
    "R4-075": "富人不辨古董真假，花光家财买下所谓舜的碗、周公的杖、孔子的席。后来他左手拿碗、右手持杖、身披席子，在街上乞讨，仍说：“求赐太公九府钱一文。”",
    "R4-076": "比尔斯的词条释义：把概率放在欲望的天平上称量。",
    "R4-078": "主人夜饮，仆人提灯来接。他说天快亮了，不必用灯，让仆人回去。天亮后仆人再来，他又责怪没带灯：“再过一会儿就是黄昏，叫我怎么回去？”",
    "R4-079": "原句写水蛭有两个女儿，都喊着：“给我，给我。”",
    "R4-080": "玛丽亚讲起独自远行：身无分文穿过伦巴第，没鞋穿便赤脚走过萨伏依的石路。她说不清自己怎样熬了过来，只说：“上帝为刚剪过毛的羊羔放缓了风。”",
    "R4-086": "“过度”词条中的酒徒因纵酒而头痛，坐着忏悔，说自己已经完全改过，因为根本站不起来。诗末又说，日后若不再向这座祭坛献祭，就是忘恩负义。",
    "R4-088": "“蜥蛇”词条说，这种怪物从公鸡蛋中孵出，目光可以致人死命；又称它的存在有古人充分作证。末句却是：“不过，公鸡已经不下蛋了。”",
    "R4-089": "词条把下士列在军阶梯子的最低一级。所附诗中，下士英勇倒下，名声女神从高处俯看战场，说：“他本来也没多高可跌。”",
    "R4-091": "比尔斯将“金钱”释为：一种福分，只有当我们与它分离时，才会给我们带来好处。",
    "R4-092": "《战争游戏》中，少年为寻找电子游戏连上军用计算机。计算机问：“Shall we play a game?”他从菜单中选了“全球热核战争”，随后启动的模拟使军事指挥系统进入警戒。",
    "R4-094": "年轻政客看见一条通往“政治显达之宫”的小路，想离开脚下尘土飞扬的大道。老政客说，寻访那座宫殿有一个巨大的危险。年轻人问是什么，他答：“找到它。”说完继续往前走。"
  });
  const playerSources=Object.freeze({
    "approved-dice-or-die": "英语惯用语改写",
    "EN-013": "《Cookie Clicker》巫师塔成就",
    "EN-009": "英语熟语",
    "EN-005": "英语惯用语",
    "EN-014": "《星球大战：帝国反击战》",
    "EN-011": "《Cookie Clicker》",
    "EN-025": "薛定谔《量子力学的现状》（1935），第 5 节",
    "EN-022": "《杀戮尖塔》",
    "ZH-014": "《世说新语·俭啬》",
    "ZH-024": "NIST《Leap Seconds FAQs》",
    "ZH-009": "辛弃疾《西江月·遣兴》",
    "ZH-010": "《庄子·逍遥游》",
    "ZH-007": "萧统《陶渊明传》",
    "ZH-011": "《庄子·逍遥游》",
    "ZH-016": "《世说新语·假谲》",
    "R3-003": "英语谚语改写",
    "R3-006": "英语用语改写",
    "R3-007": "《笑林广记·谬误部·外太公》",
    "R3-008": "《伊索寓言·鹰与箭》",
    "R3-011": "仿《Baba Is You》的规则句式",
    "R3-012": "《笑林广记·贪吝部·许日子》",
    "R3-013": "《世说新语·排调》",
    "R3-014": "化用《笑林广记·术业部·跳蚤药》",
    "R3-016": "《世说新语·排调》",
    "R3-017": "化用西塞罗《图斯库卢姆论辩》5.61",
    "R3-018": "英语惯用语 Dead on arrival",
    "R3-019": "英语熟语",
    "R3-020": "莎士比亚《亨利四世》上篇，第五幕第四场",
    "R3-021": "《伊索寓言·狼与鹤》",
    "R3-022": "《伊索寓言·生产的大山》",
    "R3-023": "《伊索寓言·守财奴》",
    "R3-024": "《伊索寓言·母狮》",
    "R3-025": "《伊索寓言·小羊与狼》",
    "R3-026": "《伊索寓言·老人与死神》",
    "R3-027": "《伊索寓言·肚胀的狐狸》",
    "R3-028": "《伊索寓言·猎人与骑马人》",
    "R3-029": "安布罗斯·比尔斯《魔鬼辞典》，ABDICATION 条",
    "R3-030": "安布罗斯·比尔斯《魔鬼辞典》，ABSENTEE 条",
    "R3-031": "安布罗斯·比尔斯《魔鬼辞典》，COWARD 条",
    "R3-033": "安布罗斯·比尔斯《魔鬼辞典》，MORE 条",
    "R3-035": "《世说新语·捷悟》",
    "R3-036": "《笑林广记·术业部·冥王访名医》",
    "R3-037": "《世说新语·任诞》",
    "R3-038": "《笑林广记·贪吝部·大东道》",
    "R3-039": "《笑林广记·讥刺部·不停当》",
    "R3-040": "《世说新语·任诞》",
    "R3-041": "《世说新语·任诞》",
    "R3-042": "《笑林广记·贪吝部·射虎》",
    "R3-043": "《世说新语·排调》",
    "R3-044": "《世说新语·言语》",
    "R3-045": "《世说新语·任诞》",
    "R3-046": "《世说新语·排调》",
    "R3-047": "《世说新语·任诞》",
    "R3-048": "《笑林广记·贪吝部·下饭》",
    "R3-050": "《笑林广记·贪吝部·一味足矣》",
    "R3-051-a": "《世说新语·任诞》",
    "R3-051-b": "《世说新语·任诞》",
    "R3-052": "《世说新语·任诞》",
    "R3-053": "《世说新语·排调》",
    "R3-054": "《笑林广记·贪吝部·恋酒》",
    "R3-057": "莎士比亚《裘力斯·凯撒》第三幕第一场",
    "R3-058": "普鲁塔克《凯撒传》50.2",
    "R3-059": "拉丁格言；旧教宗加冕礼用语",
    "R3-060": "歌德《魔法师的学徒》",
    "R3-061": "伏尔泰《老实人》第一章",
    "R3-068": "《庄子·养生主》",
    "R3-069": "《庄子·逍遥游》",
    "R3-070": "《庄子·列御寇》",
    "R3-071": "《韩非子·外储说左上》",
    "R3-072": "《世说新语·俭啬》",
    "R3-073": "《阿里巴巴与四十大盗》",
    "R3-074": "Jonathan Coulton《Still Alive》",
    "R3-075": "《Undertale》游戏文字",
    "R3-076": "《Balatro》卡牌 Oops! All 6s",
    "R3-077": "网络用语 Task failed successfully",
    "R3-078": "英语谚语",
    "R3-081": "刘易斯·卡罗尔《镜中奇遇》第五章",
    "R3-082": "刘易斯·卡罗尔《镜中奇遇》第五章",
    "R3-083": "刘易斯·卡罗尔《镜中奇遇》第二章",
    "R3-084": "莎士比亚《威尼斯商人》第四幕第一场",
    "R3-085": "莎士比亚《理查三世》第五幕第四场",
    "R3-086": "莎士比亚《冬天的故事》第三幕第三场",
    "R3-087": "王尔德《温夫人的扇子》第一幕",
    "R3-088": "荷马《奥德赛》第十一卷",
    "R3-089": "《苏达辞书》漏罐条；达那伊得斯神话",
    "R3-090": "奥维德《变形记》第十一卷",
    "R3-091": "据奥维德《变形记》第十卷改写",
    "R3-092": "伪阿波罗多洛斯《书库》2.5.2",
    "R3-093": "狄奥多罗斯《历史文库》4.59.5",
    "R3-094": "荷马《奥德赛》第十二卷",
    "R3-095": "荷马《奥德赛》第十卷",
    "R3-096": "荷马《奥德赛》第二卷",
    "R3-097": "麦克斯韦《热理论》中的思想实验",
    "R3-098": "《庄子·外物》",
    "R3-099": "《世说新语·任诞》",
    "R4-002": "莎士比亚《麦克白》第五幕第一场",
    "R4-003": "比尔斯《奇异寓言》An Optimist",
    "R4-004": "《笑林广记·讥刺部·担鬼人》",
    "R4-005": "比尔斯《奇异寓言》The Circular Clew",
    "R4-006": "比尔斯《奇异寓言》A Hasty Settlement",
    "R4-020": "比尔斯《魔鬼辞典》CONNOISSEUR",
    "R4-032": "比尔斯《魔鬼辞典》DELUGE",
    "R4-034": "比尔斯《奇异寓言》The Two Poets",
    "R4-035": "比尔斯《奇异寓言》The Cat and the Birds",
    "R4-040": "比尔斯《奇异寓言》The Disinterested Arbiter",
    "R4-041": "比尔斯《奇异寓言》The All Dog",
    "R4-044": "比尔斯《奇异寓言》The Thoughtful Warden",
    "R4-046": "比尔斯《奇异寓言》The Wooden Guns",
    "R4-048": "《太平广记》卷四百六十一《楚鸡》，引《笑林》",
    "R4-049": "比尔斯《奇异寓言》The Man and the Fish-horn",
    "R4-053": "比尔斯《奇异寓言》Hercules and the Carter",
    "R4-055": "莎士比亚《哈姆雷特》第三幕第四场",
    "R4-056": "莎士比亚《约翰王》第四幕第二场",
    "R4-057": "《太平广记》卷二百三十二《破山剑》，引《广异记》",
    "R4-058": "莎士比亚《罗密欧与朱丽叶》第三幕第一场",
    "R4-059": "拜伦《青铜时代》第三节",
    "R4-063": "《太平广记》卷四百三十七《杨生》，引《记闻》",
    "R4-064": "塞万提斯《堂吉诃德》第一部",
    "R4-065": "戈德史密斯《作家的卧室》",
    "R4-067": "詹姆斯·雪利《埃阿斯与尤利西斯的争执》第三场",
    "R4-068": "乔治·赫伯特《Jacula Prudentum》",
    "R4-069": "《太平广记》卷四百四十六《能言》，引《朝野佥载》",
    "R4-074": "拉伯雷《巨人传》第一部第五章",
    "R4-075": "《笑林广记·贫窭部·好古董》",
    "R4-076": "比尔斯《魔鬼辞典》REASON",
    "R4-078": "《笑林广记·贪吝部·携灯》",
    "R4-079": "《圣经·箴言》30:15",
    "R4-080": "斯特恩《感伤旅行》Maria 一节",
    "R4-086": "比尔斯《魔鬼辞典》EXCESS",
    "R4-088": "比尔斯《魔鬼辞典》BASILISK",
    "R4-089": "比尔斯《魔鬼辞典》CORPORAL",
    "R4-091": "比尔斯《魔鬼辞典》MONEY",
    "R4-092": "电影《战争游戏》（1983）",
    "R4-094": "比尔斯《奇异寓言》The Politicians"
  });
  const displayNames=Object.freeze({"ZH-024":"23H59M60S"});
  /* END GENERATED PLAYER NOTES */
  function caption(item,size=''){
    if(!item)return '';
    const note=playerNotes[item.id]||null,label=displayNames[item.id]||item.caption;
    const source=typeof playerSources==='undefined'?'':playerSources[item.id]||'';
    const glossId='caption-gloss-'+(++glossSerial);
    const text=note?'<button type="button" class="caption-trigger" data-caption-gloss="'+glossId+'" aria-describedby="'+glossId+'" aria-expanded="false">'+esc(label)+'</button>':esc(label);
    const paragraphs=note?note.split(/\n\s*\n/).map(part=>'<p>'+esc(part.trim())+'</p>').join(''):'';
    return '<div class="caption-copy '+size+'" data-caption-id="'+esc(item.id)+'"><h3 class="caption-text">'+text+'</h3>'+(note?'<div id="'+glossId+'" class="caption-gloss" role="tooltip" tabindex="0" popover="manual" hidden><div class="caption-gloss-content">'+paragraphs+(source?'<p class="caption-source">'+esc(source)+'</p>':'')+'</div></div>':'')+'</div>';
  }
  function closeGloss(){
    clearTimeout(glossTimer);
    if(!activeGloss)return;
    const {trigger,tip}=activeGloss;activeGloss=null;
    if(typeof tip.hidePopover==='function'&&tip.matches(':popover-open'))tip.hidePopover();
    tip.hidden=true;trigger.classList.remove('is-gloss-open');trigger.setAttribute('aria-expanded','false');
  }
  function positionGloss(){
    if(!activeGloss)return;
    const {trigger,tip}=activeGloss;
    if(!trigger.isConnected){closeGloss();return;}
    const rect=trigger.getBoundingClientRect(),width=document.documentElement.clientWidth,height=root.innerHeight;
    if(rect.bottom<0||rect.top>height){closeGloss();return;}
    tip.style.left='12px';tip.style.top='12px';
    tip.style.setProperty('--caption-viewport-width',Math.max(0,width-24)+'px');
    const box=tip.getBoundingClientRect(),gap=9;
    const left=Math.max(12,Math.min(rect.left+(rect.width-box.width)/2,width-box.width-12));
    const above=rect.top-box.height-gap;
    const top=above>=12?above:Math.min(rect.bottom+gap,height-box.height-12);
    tip.style.left=left+'px';tip.style.top=Math.max(12,top)+'px';
    tip.dataset.side=above>=12?'above':'below';
    tip.style.setProperty('--caption-pointer-x',Math.max(14,Math.min(rect.left+rect.width/2-left,box.width-14))+'px');
  }
  function showGloss(trigger,pinned=false){
    const tip=$(trigger.dataset.captionGloss);if(!tip)return;
    clearTimeout(glossTimer);
    if(activeGloss?.trigger!==trigger)closeGloss();
    activeGloss={trigger,tip,pinned:pinned||activeGloss?.pinned||false};
    tip.hidden=false;trigger.classList.add('is-gloss-open');trigger.setAttribute('aria-expanded','true');
    if(typeof tip.showPopover==='function'){
      if(!tip.matches(':popover-open'))tip.showPopover();
    }else{
      // Keep the fixed tooltip in the active dialog when popovers are unavailable.
      const host=trigger.closest('dialog')||document.body;if(tip.parentElement!==host)host.appendChild(tip);
    }
    positionGloss();
  }
  function scheduleGlossClose(){
    clearTimeout(glossTimer);glossTimer=setTimeout(()=>{
      if(activeGloss&&!activeGloss.pinned&&!activeGloss.trigger.matches(':hover')&&!activeGloss.tip.matches(':hover')&&document.activeElement!==activeGloss.trigger&&!activeGloss.tip.contains(document.activeElement))closeGloss();
    },180);
  }
  function initGlosses(){
    document.addEventListener('pointerover',e=>{
      if(e.pointerType==='touch')return;
      const trigger=e.target.closest('.caption-trigger');
      if(trigger&&!trigger.contains(e.relatedTarget))showGloss(trigger);
      else if(e.target.closest('.caption-gloss'))clearTimeout(glossTimer);
    });
    document.addEventListener('pointerout',e=>{if(e.pointerType!=='touch'&&e.target.closest('.caption-trigger,.caption-gloss'))scheduleGlossClose();});
    document.addEventListener('focusin',e=>{const trigger=e.target.closest('.caption-trigger');if(trigger)showGloss(trigger);else if(activeGloss?.tip.contains(e.target))clearTimeout(glossTimer);});
    document.addEventListener('focusout',e=>{
      if(!activeGloss)return;
      const {trigger,tip}=activeGloss;
      if((e.target===trigger||tip.contains(e.target))&&e.relatedTarget!==trigger&&!tip.contains(e.relatedTarget))closeGloss();
    });
    document.addEventListener('click',e=>{
      const trigger=e.target.closest('.caption-trigger');if(!trigger)return;
      if(activeGloss?.trigger===trigger&&activeGloss.pinned)closeGloss();else showGloss(trigger,true);
    });
    document.addEventListener('pointerdown',e=>{if(activeGloss&&!activeGloss.trigger.contains(e.target)&&!activeGloss.tip.contains(e.target))closeGloss();},true);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeGloss){e.preventDefault();e.stopPropagation();closeGloss();}},true);
    document.addEventListener('close',closeGloss,true);
    document.addEventListener('scroll',positionGloss,true);root.addEventListener('resize',positionGloss);
  }
  const stopSources=Object.freeze({walk:'Walk',run:'Run',chase:'Chase',rollover:'Roll Over',bolt:'Bolt'});
  function outcome(r){
    if(r.kind==='stop')return outcomeDetail(r);
    if(r.kind==='score')return '计分 '+(r.details?.autoScoredDogIds?.length||r.details?.dogIds?.length||0)+' 只狗';
    if(r.kind==='move')return 'Trot · '+r.details.from.face+' 点 → '+r.details.to.face+' 点';
    if(r.kind==='draw')return r.mode==='refill'?'补狗牌':'Howl · 添了一只狗';
    if(r.kind==='skip')return r.mode==='howl'?'Howl · 六只狗，直接投骰':'Trot · 不移动';
    if(r.kind==='bust')return 'BUST';
    if(r.kind==='resource')return '骨头 '+(r.rewardBones>=0?'+':'')+r.rewardBones;
    if(r.kind==='reward')return '获得 '+r.rewardBones+' 根骨头';
    if(r.kind==='unknown'&&r.calculationSnapshot?.costPlan?.costPolicy!=='pre-roll-score')return '补新牌，接着来';
    return '填上 '+r.actualFilled+' 颗';
  }
  function metrics(r){
    if(!r.beforeBoard||!r.afterBoard)return '';
    const b=r.beforeBoard,a=r.afterBoard,rows=[];
    if(b.yard!==a.yard)rows.push('<div><dt>Yard</dt><dd>'+b.yard+' <span>→</span> '+a.yard+'</dd></div>');
    const splitBones=Number.isSafeInteger(r.bonesSpent)&&r.bonesSpent>0&&Number.isSafeInteger(r.rewardBones)&&r.rewardBones>0&&
      b.bones-r.bonesSpent+r.rewardBones===a.bones;
    if(splitBones){
      rows.push('<div><dt>用骨</dt><dd>−'+r.bonesSpent+' <small>根</small></dd></div>');
      rows.push('<div><dt>奖励</dt><dd>+'+r.rewardBones+' <small>根</small></dd></div>');
      rows.push('<div><dt>库存</dt><dd>'+b.bones+' <span>→</span> '+a.bones+'</dd></div>');
    }else if(b.bones!==a.bones)rows.push('<div><dt>骨头</dt><dd>'+b.bones+' <span>→</span> '+a.bones+'</dd></div>');
    const beforeScore=b.cards.filter(c=>c.scored).length,afterScore=a.cards.filter(c=>c.scored).length;
    if(beforeScore!==afterScore)rows.push('<div><dt>已计分</dt><dd>'+afterScore+' <small>／6</small></dd></div>');
    return rows.length?'<dl class="receipt-numbers">'+rows.join('')+'</dl>':'';
  }
  const tierKeys=new Set(['ordinary','notable','uncommon','rare','diamond','exclusive']);
  function tierKey(tier){return tierKeys.has(tier?.key)?tier.key:null;}
  function rarityAttribute(tier){const key=tierKey(tier);return key?' data-rarity="'+key+'"':'';}
  function rarityBadge(tier){
    if(!tierKey(tier))return '';
    return '<span class="rarity-badge"'+rarityAttribute(tier)+'>'+esc(tier.label)+'</span>';
  }
  function describe(record,records){
    return root.PipSessionInsights?.describe(record,records)||{status:'unrated',tier:null,frequency:null};
  }
  function countMark(info){
    const count=info?.frequency?.count;
    return Number.isSafeInteger(count)&&count>0?'<span class="result-count" aria-label="'+esc(info.frequency.ariaLabel||'同类结果 '+count+' 次')+'">×'+count+'</span>':'';
  }
  function outcomeDetail(r,omitOutcome=false){
    if(!r)return '';
    if(r.kind==='bust'){
      const lost=root.PipCaptions.facts(r)?.exposed||0;
      return [omitOutcome?'':'BUST',lost?'−'+lost+' 颗':''].filter(Boolean).join(' · ');
    }
    if(omitOutcome)return '';
    if(r.kind==='score')return '计分 '+(r.details?.autoScoredDogIds?.length||r.details?.dogIds?.length||0)+' 只';
    if(r.kind==='move')return r.details.from.face+' → '+r.details.to.face+' 点';
    if(r.kind==='draw')return '+1 只';
    if(r.kind==='skip')return '跳过';
    if(r.kind==='stop')return '停手'+(Number.isSafeInteger(r.details?.end)&&r.details.end>0?' · 第 '+r.details.end+' 批后':'');
    if(r.kind==='resource'||r.kind==='reward')return '骨头 '+(r.rewardBones>=0?'+':'')+r.rewardBones;
    return '+'+r.actualFilled+' 颗';
  }
  function resultReading(r,item,info,{size='',compact=false,overview=false,omitOutcome=false}={}){
    const qualified=info?.status==='qualified'&&tierKey(info.tier),detail=outcomeDetail(r,omitOutcome);
    if(!item&&!qualified&&!detail)return '';
    const bucket=r.bucket==='5+'?'<span class="odds-bucket">5+ '+(r.kind==='reward'?'根':'颗')+'</span>':'';
    const odds=qualified?'<div class="result-odds"><div class="result-probability">'+bucket+'<span class="odds-probability">'+esc(info.probabilityLabel)+'</span></div><div class="odds-reciprocal">'+esc(info.reciprocal||'')+'</div>'+rarityBadge(info.tier)+'</div>':'';
    const copy=item||detail?'<div class="result-copy">'+caption(item,size)+(detail?'<p class="result-detail">'+esc(detail)+'</p>':'')+'</div>':'';
    return '<div class="result-reading'+(compact?' is-compact':'')+(overview?' is-overview':'')+(r.kind==='bust'?' is-bust':'')+(!qualified?' is-unrated':'')+(!copy?' is-odds-only':'')+'"'+(qualified?rarityAttribute(info.tier):'')+'>'+countMark(info)+copy+odds+'</div>';
  }
  function receiptNext(record,table){
    const waiting=api.game?.pendingAction?.(table);
    if(!waiting)return '';
    const checkpoint=table.records?.find(item=>item.id===waiting.recordId),lastMoment=table.moments?.at(-1);
    const currentRefill=lastMoment?.id===record.id&&lastMoment.kind==='draw'&&lastMoment.mode==='refill'&&lastMoment.revision>checkpoint?.revision;
    if(waiting.recordId!==record.id&&!currentRefill)return '';
    const left=waiting.refillRemaining,end=waiting.end,dice=waiting.stages?.[end];
    if(!Number.isSafeInteger(left)||left<0||!Number.isSafeInteger(end)||end<0||!Number.isSafeInteger(dice)||dice<1)return '';
    const next=waiting.mode==='retrieve'?'续掷 '+dice+' 颗骰子':waiting.kind==='preparation'?'投 '+dice+' 颗骰子':'继续第 '+(end+1)+' 批（'+dice+' 颗）';
    const text=(left?'还需补 '+left+' 只狗。补齐后':'')+(waiting.canStop?'可':'')+next+(waiting.canStop?'，或停手。':'。');
    return '<p class="receipt-next" role="status">'+esc(text)+'</p>';
  }
  function receipt(record,table){
    closeGloss();
    const isMoment=['score','move','draw','skip','stop'].includes(record.kind);
    const review=record.kind==='stop'?{primary:null}:isMoment?root.PipCaptions.forMoment(record,{history:table.moments||[]}):root.PipCaptions.forRecord(record,{history:table.records,moments:table.moments||[]});
    const odds=describe(record,table.records||[]),key=tierKey(odds.tier);
    $('receiptDialog').dataset.kind=record.kind;
    if(odds.status==='qualified'&&key)$('receiptDialog').dataset.rarity=key;else delete $('receiptDialog').dataset.rarity;
    $('receiptTitle').textContent=outcome(record);
    $('receiptSource').textContent=record.source||({score:'Score',trot:'Trot',howl:'Howl'})[record.mode]||stopSources[record.mode]||'';
    const autoScored=record.scoringPolicy==='all-dogs-automatic'?record.autoScoredDogIds:record.details?.scoringPolicy==='all-dogs-automatic'?record.details.autoScoredDogIds:null;
    const scoreNotice=autoScored?.length?'<div class="receipt-scored" role="status"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="m9 17 5 5L25 9M7 5v6M4 8h6M26 23v5M23.5 25.5h5"/></svg><span>全部狗狗已记分</span></div>':'';
    $('receiptBody').innerHTML=resultReading(record,review.primary,odds,{size:'caption-large',omitOutcome:true})+(record.kind==='draw'&&record.mode==='refill'?momentDetail(record):'')+scoreNotice+metrics(record)+receiptNext(record,table);
    $('receiptContinue').textContent='继续';
    $('receiptContinue').onclick=()=>api.close($('receiptDialog'));
    api.open($('receiptDialog'));
  }
  function recordFactRows(rows){
    return rows.length?'<dl class="record-facts">'+rows.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>':'';
  }
  function recordPlace(board,ref){
    if(!ref||!Number.isSafeInteger(ref.slot)||ref.slot<0)return '';
    const cards=board?.cards||[],index=cards.findIndex(card=>card.id===ref.dogId),card=cards[index];
    if(!card||!Number.isSafeInteger(card.faces?.[ref.slot]))return '';
    const name=api.dogName?api.dogName(card):'Dog '+String(index+1).padStart(2,'0');
    return name+' · 第 '+(ref.slot+1)+' 格 · '+card.faces[ref.slot]+' 点';
  }
  function riskProbability(value){
    if(typeof value!=='number'||!Number.isFinite(value))return '';
    // Suppress numerical residue at decision thresholds in before-roll risk text.
    const boundary=[.2,.25,.5,.75,.9].find(limit=>Math.abs(value-limit)<=1e-10);
    return root.PipSessionInsights?.percent(boundary??value);
  }
  function recordPlan(r){
    const snapshot=r.calculationSnapshot;if(!snapshot)return '';
    const rows=[],isInt=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
    const chain=snapshot.chain,hasChain=chain&&chain.version===1&&['walk','run','chase','rollover','bolt'].includes(snapshot.mode)&&
      Array.isArray(chain.stages)&&isInt(chain.stages.length,1,12)&&chain.stages.every(n=>isInt(n,1,12))&&
      isInt(chain.start,0,chain.stages.length-1)&&(isInt(chain.end,chain.start+1,chain.stages.length)||r.kind==='bust'&&chain.end===null)&&
      chain.choice&&typeof chain.choice==='object'&&!Array.isArray(chain.choice);
    if(chain!==undefined&&!hasChain)return '';
    const p=hasChain?chain.choice:snapshot.params||{};
    if(hasChain&&(chain.start>0||chain.end!==chain.stages.length)){
      const span=chain.end===null?'第 '+(chain.start+1)+' 批起':
        '第 '+(chain.start+1)+(chain.end>chain.start+1?'–'+chain.end:'')+' 批 · '+chain.stages.slice(chain.start,chain.end).join(' → ')+' 颗';
      rows.push(['本段',span]);
    }
    let plan='';
    switch(snapshot.mode){
      case 'normal':if(isInt(snapshot.dice,1,12))plan=snapshot.dice+' 颗';break;
      case 'guard':if(isInt(p.threshold,0,6))plan=p.threshold?'报 '+p.threshold+' 点':isInt(p.resolvedThreshold,1,6)?'自动报 '+p.resolvedThreshold+' 点':'自动报数';break;
      case 'fetch':if(isInt(p.fetch,0,6))plan=p.fetch?'优先 '+p.fetch+' 点':'自动选点';break;
      case 'run':if(isInt(p.rounds,0,5))plan='3 颗'+(p.rounds?'，逐颗追加 '+p.rounds+' 颗':'');break;
      case 'chase':if(isInt(p.rounds,1,4))plan=Array.from({length:p.rounds},(_,i)=>i+1).join(' → ')+' 颗';break;
      case 'walk':if(p.walkExtra===0||p.walkExtra===1)plan=p.walkExtra?'2 → 1 颗':'2 颗';break;
      case 'rollover':{
        const count=hasChain?(chain.stages.length>(p.rolloverExtra?1:0)?chain.stages[0]:0):r.beforeBoard?.yardDice?.length;
        if(isInt(count,0,7)&&(p.rolloverExtra===0||p.rolloverExtra===1))plan=count?'Yard '+count+' 颗'+(p.rolloverExtra?' → 1 颗':''):p.rolloverExtra?'追加 1 颗':'';
        break;
      }
      case 'bolt':if(isInt(p.boltSet,3,12)&&isInt(p.boltRolls,1,12))plan='留出 '+p.boltSet+' 颗，预设投 '+p.boltRolls+' 颗';break;
      case 'retrieve':
        if(p.retrieveStage==='roll')plan='续掷 · 2 颗';
        else if(isInt(p.top,1,6))plan='固定 '+p.top+' 点'+(['pre-roll-score','pre-roll-terminal','pre-roll-bust'].includes(snapshot.costPlan?.costPolicy)?'':' → 2 颗');
        break;
      case 'playdead':if(['bury','place'].includes(p.playdead))plan=p.playdead==='bury'?'埋入 Yard':'填狗牌';break;
      case 'stay':if(isInt(p.facedown,0,5))plan=p.facedown+' 张已翻面的行动牌';break;
      case 'scavenge':if(isInt(snapshot.yard,0,7))plan='Yard · '+snapshot.yard+' 点';break;
      case 'track':if(isInt(snapshot.bones,0,Number.MAX_SAFE_INTEGER))plan='3 颗 · 最多 '+snapshot.bones+' 根骨头';break;
      case 'hunt':if(isInt(p.paws,0,12))plan='掷 '+(2+p.paws)+' 颗，留 2 颗';break;
      case 'dig':
        if(Array.isArray(p.digSteps)&&p.digSteps.length&&p.digSteps.every(step=>isInt(step.index,0,6)&&[-1,1].includes(step.delta)))rows.push(['调整',p.digSteps.map(step=>'第 '+(step.index+1)+' 颗 '+(step.delta>0?'+1':'−1')).join(' → ')]);
        break;
      case 'dogpile':{
        const place=recordPlace(r.beforeBoard,r.sourceRef);
        if(place)rows.push(['取回',place]);
        else if(p.source==='yard'&&isInt(p.sourceIndex,0,6)&&isInt(r.beforeBoard?.yardDice?.[p.sourceIndex],1,6))rows.push(['取回','Yard · 第 '+(p.sourceIndex+1)+' 颗 · '+r.beforeBoard.yardDice[p.sourceIndex]+' 点']);
        else if(p.source==='none')plan='2 颗新骰';
        break;
      }
    }
    if(plan)rows.unshift(['方案',plan]);
    const facts=(!hasChain||root.PipJournalStrategy?.chainShape(r))?root.PipCaptions?.facts(r):null;
    const continuation=hasChain&&chain.start>0||snapshot.mode==='retrieve'&&p.retrieveStage==='roll';
    const risk=facts?.plan&&facts.boneOK?riskProbability(facts.risk):'';
    if(risk)rows.push(['BUST',(continuation?'本段投掷前 ':'投掷前 ')+risk]);
    if(['sequence-checkpoint','sequence-terminal'].includes(snapshot.costPlan?.costPolicy)&&
        facts?.boneOK&&facts.budget!==null&&facts.spent!==facts.budget)
      rows.push(['用骨',(continuation?'本段预设 ':'预设 ')+facts.budget+' 根 · 实际 '+facts.spent+' 根']);
    return recordFactRows(rows);
  }
  function momentDetail(r){
    if(r.kind==='move'){
      const from=recordPlace(r.beforeBoard,r.details?.from),to=recordPlace(r.afterBoard,r.details?.to);
      return recordFactRows([...(from?[['移出',from]]:[]),...(to?[['移入',to]]:[])]);
    }
    if(r.kind==='draw'){
      const faces=r.details?.faces,card=r.afterBoard?.cards?.find(item=>item.id===r.details?.dogId);
      if(!card||!Array.isArray(faces)||!faces.length||faces.length>4||!Array.isArray(card.faces)||faces.length!==card.faces.length||!faces.every((face,index)=>Number.isInteger(face)&&face>=1&&face<=6&&face===card.faces[index]))return '';
      const name=api.dogName?api.dogName(card):'Dog';
      return '<dl class="record-facts"><div><dt>新牌</dt><dd>'+esc(name)+'<span class="record-faces" aria-label="'+esc(faces.map(face=>face+' 点').join('、'))+'">'+faces.map(face=>api.die(face)).join('')+'</span></dd></div></dl>';
    }
    return '';
  }
  function orderedEvents(events){
    // Choose one policy for the whole collection; pairwise legacy fallbacks
    // could make a mixed collection's comparison non-transitive.
    const modern=events.every(event=>Number.isSafeInteger(event.revision)&&event.revision>0);
    const compare=modern?(a,b)=>a.revision-b.revision:
      (a,b)=>a.createdAt-b.createdAt||(a.revision??a.sequence)-(b.revision??b.sequence);
    return events.slice().sort(compare);
  }
  function timeline(table,report,order){
    const history=table.records||[];
    const records=report.rows.map(x=>({r:x.record,comment:x.primary}));
    const moments=(table.moments||[]).map(r=>({r,comment:r.kind==='stop'?null:root.PipCaptions.forMoment(r,{history:table.moments||[]}).primary}));
    const events=[...records,...moments].sort((a,b)=>order.get(a.r.id)-order.get(b.r.id));
    if(!events.length)return '<div class="journal-empty-new">—</div>';
    return '<ol class="game-timeline">'+events.map(({r,comment},i)=>{
      if(r.kind==='stop')return '<li id="moment-'+esc(r.id)+'" tabindex="-1" class="game-event is-stop"><div class="event-mark">'+String(i+1).padStart(2,'0')+'</div><div class="event-content"><div class="event-source">'+esc(stopSources[r.mode]||r.mode||'')+' · '+esc(outcomeDetail(r))+'</div></div></li>';
      const odds=describe(r,history);
      const detail=recordPlan(r)+momentDetail(r)+metrics(r)+api.faces(r)+api.yardDice(r);
      return '<li id="moment-'+esc(r.id)+'" tabindex="-1" class="game-event '+(r.kind==='bust'?'is-bust':'')+'"'+(odds.status==='qualified'?rarityAttribute(odds.tier):'')+'><div class="event-mark">'+String(i+1).padStart(2,'0')+'</div><div class="event-content"><div class="event-source">'+esc(r.source||({score:'Score',trot:'Trot',howl:'Howl',refill:'补狗牌'})[r.mode]||stopSources[r.mode]||r.mode||'')+'</div>'+resultReading(r,comment,odds,{compact:true})+(detail?'<details class="event-details"><summary>详情</summary>'+detail+'</details>':'')+'</div></li>';
    }).join('')+'</ol>';
  }
  function recordLink(id,label='查看这一步',visibleLabel=''){
    return id?'<button type="button" class="insight-record-link'+(visibleLabel?' strategy-record-link':'')+'" data-see-record="'+esc(id)+'" aria-label="'+esc(label)+'">'+(visibleLabel?'<span>'+esc(visibleLabel)+'</span>':'')+'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>':'';
  }
  function strategyFrequency(reading){
    return reading.occurrences+' / '+reading.eligibleCount+' 次';
  }
  function strategyMatches(reading,recordMap){
    if(!Array.isArray(reading.supportingRecordIds))return '';
    const ids=[...new Set(reading.supportingRecordIds)].filter(id=>recordMap.has(id));
    if(!ids.length)return '';
    return '<div class="strategy-matches"><p class="strategy-matches-title">命中记录</p><div class="strategy-match-links">'+ids.map(id=>{
      const label=recordMap.get(id);return recordLink(id,'查看命中记录 '+label,label);
    }).join('')+'</div></div>';
  }
  function frequencyHint(reading,recordMap){
    const label=strategyFrequency(reading),note=typeof reading.frequencyHint==='string'?reading.frequencyHint.trim():'',matches=strategyMatches(reading,recordMap);
    if(!note&&!matches)return '<span class="strategy-frequency">'+esc(label)+'</span>';
    return '<details class="strategy-evidence"><summary><span class="strategy-frequency">'+esc(label)+'</span><span class="strategy-evidence-label">判定依据</span></summary><div class="strategy-evidence-body">'+(note?'<p>'+esc(note)+'</p>':'')+matches+'</div></details>';
  }
  function strategyDetails(strategy,recordMap){
    const seen=new Set((strategy.highlights||[]).map(item=>item.caption.id));
    const readings=(strategy.readings||[]).filter(item=>{if(seen.has(item.caption.id))return false;seen.add(item.caption.id);return true;});
    if(!readings.length)return '';
    return '<details class="strategy-details"><summary>更多策略 · '+readings.length+' 项</summary><div class="strategy-patterns">'+readings.map(item=>{
      return '<article class="strategy-pattern">'+caption(item.caption)+'<div class="pattern-foot strategy-evidence-foot">'+frequencyHint(item,recordMap)+recordLink(item.recordId,'查看最近一次','最近一次')+'</div></article>';
    }).join('')+'</div></details>';
  }
  function overviewHeading(kind){
    const symbol=kind==='Strategy'?'<path d="M9 33c8 0 8-18 16-18s8 18 16 18M9 33l7-2M9 33l3-7"/><circle cx="9" cy="33" r="3"/><circle cx="25" cy="15" r="3"/><circle cx="41" cy="33" r="3"/>':'<path d="M12 8h24l9 12-21 22L3 20zM3 20h42M12 8l6 12 6 22 6-22 6-12M18 20l6-12 6 12"/>';
    return '<div class="overview-heading"><div class="overview-symbol" aria-hidden="true"><svg viewBox="0 0 48 48">'+symbol+'</svg></div><span>'+kind+'</span></div>';
  }
  function strategyCard(strategy,recordMap){
    const main=strategy.highlights?.[0],hasCaption=!!main,group=main?.pattern.group||'unread';
    const foot=main?'<div class="overview-foot strategy-evidence-foot">'+frequencyHint(main,recordMap)+recordLink(main.recordId,'查看最近一次','最近一次')+'</div>':'';
    const others=(strategy.highlights||[]).slice(1);
    const highlights=others.length?'<div class="strategy-highlights">'+others.map(item=>'<article class="strategy-highlight">'+caption(item.caption)+'<div class="strategy-highlight-foot strategy-evidence-foot">'+frequencyHint(item,recordMap)+recordLink(item.recordId,'查看最近一次','最近一次')+'</div></article>').join('')+'</div>':'';
    return '<section class="session-strategy overview-card'+(hasCaption?'':' is-empty')+'" data-strategy="'+esc(group)+'" aria-label="整局策略评价">'+overviewHeading('Strategy')+'<div class="overview-reading">'+(main?caption(main.caption,'caption-hero'):'<p class="overview-placeholder" aria-label="尚无整体评语">—</p>')+'</div>'+foot+highlights+(hasCaption?strategyDetails(strategy,recordMap):'')+'</section>';
  }
  function rarityLegend(){
    const tiers=root.PipSessionInsights?.tiers;if(!tiers)return '';
    return '<details class="rarity-legend"><summary>概率</summary><ul>'+[...tiers].reverse().map(t=>'<li>'+rarityBadge(t)+'<span>'+esc(t.range||'')+'</span></li>').join('')+'</ul></details>';
  }
  function rarestCard(analysis,records,moments=[]){
    const rarest=analysis.rarest;
    if(!rarest)return '<section class="rarest-card overview-card is-empty" aria-label="本局最罕见的结果">'+overviewHeading('Rarest')+'<div class="overview-reading"><p class="overview-placeholder" aria-label="尚无有概率依据的结果">—</p></div>'+rarityLegend()+'</section>';
    const r=rarest.record,odds=rarest.odds,reading=root.PipCaptions.forRecord(r,{history:records,moments}).primary;
    return '<section class="rarest-card overview-card'+(r.kind==='bust'?' is-bust':'')+'"'+rarityAttribute(odds.tier)+' aria-label="本局最罕见的结果">'+overviewHeading('Rarest')+resultReading(r,reading,odds,{size:'caption-hero',overview:true})+'<div class="overview-foot">'+recordLink(r.id)+'</div>'+rarityLegend()+'</section>';
  }
  function achievements(items){
    if(!items?.length)return '';
    return '<section class="session-achievements" aria-labelledby="achievementsTitle"><div class="section-heading"><h3 id="achievementsTitle">Achievement</h3></div><div class="achievement-grid">'+items.map(item=>{
      const text=item.caption?.condition;
      const earnedOdds=item.tier?.key==='exclusive'&&item.probability>0&&item.probability<.001?'<p class="achievement-probability"><strong>'+esc(item.probabilityLabel)+'</strong></p>':'';
      return '<article class="achievement-card"'+rarityAttribute(item.tier)+'>'+rarityBadge(item.tier)+(item.caption?caption(item.caption):'')+earnedOdds+(text?'<p class="achievement-detail">'+esc(text)+'</p>':'')+'<div class="achievement-footer"><span>'+item.count+' 次记录</span>'+recordLink(item.recordId)+'</div></article>';
    }).join('')+'</div></section>';
  }
  function renderJournal(table){
    closeGloss();clearJournalReturn();
    const report=root.PipCaptions.review(table),summary=api.game.summarize(table),ended=!!table.endedAt,records=table.records||[];
    const analysis=root.PipSessionInsights?.analyze(table)||{rarest:null,qualifiedCount:0,strategy:{patterns:[],facets:[]},achievements:[]};
    const order=new Map(orderedEvents([...records,...(table.moments||[])]).map((record,index)=>[record.id,index+1]));
    const recordMap=new Map(records.map(record=>[record.id,String(order.get(record.id)).padStart(2,'0')+' · '+(record.source||'Action')]));
    $('journalTitle').textContent=ended?'这一局':'本局';
    $('journalDate').textContent=new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Shanghai'}).format(new Date(table.startedAt));
    $('journalContent').innerHTML='<div class="session-overview">'+strategyCard(analysis.strategy,recordMap)+rarestCard(analysis,records,table.moments||[])+'</div><dl class="game-totals"><div><dt>Score</dt><dd>'+summary.scored+'<small>／6</small></dd></div><div><dt>Bones</dt><dd>'+table.bones+'</dd></div><div><dt>BUST</dt><dd>'+summary.busts+'</dd></div></dl>'+achievements(analysis.achievements)+'<section class="session-actions" aria-labelledby="actionsTitle"><div class="section-heading"><h3 id="actionsTitle">Action</h3><span>'+((table.records||[]).length+(table.moments||[]).length)+' 次记录</span></div>'+timeline(table,report,order)+'</section>';
    $('journalFinish').hidden=ended;$('resumeSession').hidden=!ended;$('newSession').hidden=!ended;$('journalBack').textContent=ended?'返回桌面':'继续游玩';
    updateJournalOffsets();
  }
  function clearJournalReturn(){
    journalReturn=null;
    const button=$('journalReturn');if(button)button.hidden=true;
  }
  function updateJournalOffsets(){
    const journal=$('journalDialog');if(!journal?.style)return;
    for(const [selector,variable] of [['.dialog-header','--journal-header-offset'],['.journal-footer','--journal-footer-offset']]){
      const height=journal.querySelector(selector)?.getBoundingClientRect?.().height;
      if(Number.isFinite(height))journal.style.setProperty(variable,height+'px');
    }
  }
  function returnToJournalSource(){
    const previous=journalReturn;clearJournalReturn();
    if(!previous?.source.isConnected)return;
    closeGloss();
    for(let node=previous.source.parentElement;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
    $('journalContent').querySelectorAll('.is-highlighted').forEach(item=>item.classList.remove('is-highlighted'));
    updateJournalOffsets();
    previous.source.focus({preventScroll:true});
    const journal=$('journalDialog');
    if(journal.scrollTo)journal.scrollTo({top:previous.scrollTop,behavior:'instant'});
    else journal.scrollTop=previous.scrollTop;
  }
  function jumpToRecord(event){
    const source=event.target.closest('button[data-see-record]');if(!source)return;
    const target=$('moment-'+source.dataset.seeRecord);if(!target)return;
    journalReturn={source,scrollTop:$('journalDialog').scrollTop};
    const back=$('journalReturn');if(back)back.hidden=false;
    closeGloss();const details=target.querySelector('details');if(details)details.open=true;
    $('journalContent').querySelectorAll('.is-highlighted').forEach(item=>item.classList.remove('is-highlighted'));
    target.classList.add('is-highlighted');
    updateJournalOffsets();
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start',behavior:root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'});
  }
  function initJournalNavigation(){
    const journal=$('journalDialog'),back=$('journalReturn');
    if(back)back.onclick=returnToJournalSource;
    journal.addEventListener('close',clearJournalReturn);
    $('journalContent').addEventListener('click',jumpToRecord);
    journalObserver?.disconnect();
    if(typeof root.ResizeObserver==='function'){
      journalObserver=new root.ResizeObserver(updateJournalOffsets);
      for(const selector of ['.dialog-header','.journal-footer']){
        const element=journal.querySelector(selector);if(element)journalObserver.observe(element);
      }
    }
    root.addEventListener('resize',updateJournalOffsets);
    updateJournalOffsets();
  }
  function renderPlan(mode,distribution){
    const target=$(mode==='normal'?'rollChoice':'actionChoice');if(!target)return;
    if(api.table().endedAt||!distribution||distribution.invalid||distribution.resource!==null){target.hidden=true;return;}
    const table=api.table(),params=api.params();
    const continuation=mode==='retrieve'?root.PipSettlement?.retrieveContinuation(table):null;
    const planParams=continuation?{...params,retrieveStage:'roll',retrieveFrom:continuation.recordId}:params;
    const result=root.PipCaptions.forPlan(table,mode,planParams,distribution,table.records,table.moments||[]);
    target.hidden=!result.primary;
    if(!result.primary)return;
    const open=target.open;
    target.innerHTML='<summary>投掷前</summary>'+caption(result.primary);
    target.open=open;
  }
  function preludeReady(mode){const p=api.table().preparedAction;return p?.mode===mode;}
  function focusPreparedAction(){
    api.refresh();
    const next=$('actionOutcomes')?.querySelector('button[data-outcome]:not([hidden]):not(:disabled)')||$('detailName');
    next?.focus({preventScroll:true});
  }
  function renderPreparation(){
    const mode=api.active(),target=$('actionPreparation');if(!target)return;
    const table=api.table();
    target.hidden=!!table.endedAt||!['trot','howl'].includes(mode)||table.cards.length===6&&api.game.isComplete(table);if(target.hidden)return;
    const ready=preludeReady(mode);
    if(ready){const p=table.preparedAction;target.innerHTML='<div class="prepared-fact">'+esc(outcome(p))+'</div>';return;}
    const label=mode==='trot'?'先选要移动的骰子':table.cards.length<6?'先录入抽到的狗牌':'已有六只狗，直接投骰';
    target.innerHTML='<button type="button" class="prelude-button" id="beginPreparation">'+label+'</button>'+(mode==='trot'?'<button type="button" class="text-button" id="skipTrot">这次不移动</button>':'');
    $('beginPreparation').onclick=()=>openPreparation(mode);
    if($('skipTrot'))$('skipTrot').onclick=()=>{if(api.ensureAction?.('trot')===false)return;if(api.change('Trot 不移动',s=>api.game.prepareTrot(s)))focusPreparedAction();};
  }
  function dogChoices(filled){const table=api.table();return table.cards.filter(c=>!c.scored).map(c=>'<div class="move-dog"><span>'+esc(api.dogName(c))+'</span><div>'+c.faces.map((face,slot)=>'<button type="button" data-move-dog="'+esc(c.id)+'" data-move-slot="'+slot+'" data-phase="'+(filled?'from':'to')+'" '+(c.filled[slot]!==filled?'disabled':'')+' aria-label="'+esc(api.dogName(c))+'第'+(slot+1)+'格，'+face+'点" aria-pressed="'+(filled?selectedFrom?.dogId===c.id&&selectedFrom.slot===slot:selectedTo?.dogId===c.id&&selectedTo.slot===slot)+'">'+api.die(face)+'</button>').join('')+'</div></div>').join('');}
  function preparationSummary(mode){
    if(mode==='trot'){
      const table=api.table(),from=recordPlace(table,selectedFrom),to=recordPlace(table,selectedTo);
      if(!from&&!to)return '先选择要取出的骰子，再选择放入的位置。';
      if(!from)return '已选放入：'+to+'。请选择要取出的骰子。';
      if(!to)return '已选取出：'+from+'。请选择放入的位置。';
      return '取出：'+from+' → 放入：'+to;
    }
    return howlFaces.length?'已录入 '+howlFaces.length+' 个点数：'+howlFaces.join('、')+'。点已选骰子可移除。':'请按实体狗牌录入 1–4 个点数。';
  }
  function renderPreparationDialog(mode,activated=null){
    const keep=activated?.dataset;
    $('preludeTitle').textContent=mode==='trot'?'Trot · 移动一颗骰子':'Howl · 新来的狗牌';
    if(mode==='trot')$('preludeBody').innerHTML='<section class="move-section"><h3>从这里取出</h3>'+dogChoices(true)+'</section><section class="move-section"><h3>放到这里，改成这个点数</h3>'+dogChoices(false)+'</section>';
    else $('preludeBody').innerHTML='<p class="prelude-help">按实体狗牌录入全部点数，允许重复。</p><div class="howl-faces">'+(howlFaces.length?howlFaces.map((face,i)=>'<button type="button" data-remove-howl="'+i+'" aria-label="移除第'+(i+1)+'个点数">'+api.die(face)+'</button>').join(''):'<span>1–4 个点数</span>')+'</div><div class="howl-palette">'+[1,2,3,4,5,6].map(face=>'<button type="button" data-howl-face="'+face+'" '+(howlFaces.length>=4?'disabled':'')+' aria-label="添加'+face+'点">'+api.die(face)+'</button>').join('')+'</div>';
    $('confirmPrelude').disabled=mode==='trot'?!(selectedFrom&&selectedTo):!howlFaces.length;
    $('preludeStatus').textContent=preparationSummary(mode);
    if(keep){
      const buttons=[...$('preludeBody').querySelectorAll('button:not(:disabled)')];
      let next;
      if(keep.phase)next=buttons.find(button=>button.dataset.phase===keep.phase&&button.dataset.moveDog===keep.moveDog&&button.dataset.moveSlot===keep.moveSlot);
      else if(keep.howlFace)next=buttons.find(button=>button.dataset.howlFace===keep.howlFace);
      else if(keep.removeHowl!==undefined){
        const index=String(Math.min(Number(keep.removeHowl),howlFaces.length-1));
        next=buttons.find(button=>button.dataset.removeHowl===index)||buttons.find(button=>button.dataset.howlFace);
      }
      (next||(!$('confirmPrelude').disabled?$('confirmPrelude'):buttons[0]))?.focus({preventScroll:true});
    }
  }
  function openPreparation(mode){
    const table=api.table();
    if(table.endedAt||table.cards.length===6&&api.game.isComplete(table))return;
    if(api.ensureAction?.(mode)===false)return;
    if(preludeReady(mode)){focusPreparedAction();return;}
    if(mode==='howl'&&table.cards.length===6){if(api.change('Howl 六张不补牌',s=>api.game.prepareHowl(s)))focusPreparedAction();return;}
    selectedFrom=null;selectedTo=null;howlFaces=[];$('preludeDialog').dataset.mode=mode;renderPreparationDialog(mode);api.open($('preludeDialog'));
  }
  function optionalFacts(p){
    const target=$('observedDetails');if(!target)return;
    const track=p.mode==='track'&&p.spent>=1;
    const single=p.type==='bust'&&p.mode==='normal'&&p.before.dice===1&&p.policyBudget===0;
    const returned=p.type!=='bust'&&p.mode==='dogpile'&&p.sourcePick&&p.selected.some(x=>x.dogId===p.sourcePick.dogId&&x.slot===p.sourcePick.slot);
    target.hidden=!(track||single||returned);if(target.hidden){target.innerHTML='';return;}
    const open=target.open;
    target.innerHTML='<summary>还记得这些细节吗？<span>可不填</span></summary>'+(track?'<label>其中一次重掷，保留了几颗？<select id="observedTrack"><option value="">未记录</option value="1">保留 1 颗，重掷 2 颗</option><option value="2">保留 2 颗，重掷 1 颗</option></select></label>':'')+(single?'<label>这颗骰子实际是几点？<select id="observedSingle"><option value="">未记录</option>'+[1,2,3,4,5,6].filter(f=>api.game.needs(p.before)[f-1]===0&&p.before.yard+f>7).map(f=>'<option value="'+f+'">'+f+' 点</option>').join('')+'</select></label>':'')+(returned?'<label class="observed-check"><input id="observedReturn" type="checkbox">回到原格的，确实是刚才取出的同一颗骰子</label>':'');
    if($('observedTrack'))$('observedTrack').value=p.observedTrack||'';
    if($('observedSingle'))$('observedSingle').value=p.observedSingle||'';
    if($('observedReturn'))$('observedReturn').checked=!!p.observedReturn;
    target.open=open;
  }
  function observations(p){const out={};if(p.mode==='track'&&p.spent>=1&&[1,2].includes(Number(p.observedTrack)))out.trackPartial={confirmed:true,kept:Number(p.observedTrack),rerolled:3-Number(p.observedTrack),paidBones:1};if(p.type==='bust'&&p.mode==='normal'&&p.before.dice===1&&p.policyBudget===0&&p.observedSingle)out.singleBustFace=Number(p.observedSingle);if(p.mode==='dogpile'&&p.type!=='bust'&&p.observedReturn&&p.sourcePick&&p.selected.some(x=>x.dogId===p.sourcePick.dogId&&x.slot===p.sourcePick.slot))out.returnedDie={samePhysicalDie:true,sourceRef:{...p.sourcePick},placementRef:{...p.sourcePick}};return out;}
  function init(options){
    api=options;
    initGlosses();
    initJournalNavigation();
    document.body.insertAdjacentHTML('beforeend','<dialog id="receiptDialog" class="game-dialog receipt-dialog" aria-labelledby="receiptTitle"><div class="dialog-header"><div><small id="receiptSource"></small><h2 id="receiptTitle"></h2></div><button type="button" class="icon-button" id="receiptClose" aria-label="返回桌面">×</button></div><div id="receiptBody" class="dialog-body"></div><div class="dialog-footer"><button type="button" class="secondary-button" id="receiptJournal">查看本局</button><button type="button" class="primary-button" id="receiptContinue">继续</button></div></dialog><dialog id="preludeDialog" class="game-dialog" aria-labelledby="preludeTitle"><div class="dialog-header"><h2 id="preludeTitle"></h2><button type="button" class="icon-button" id="preludeClose" aria-label="取消准备">×</button></div><div class="dialog-body" id="preludeBody"></div><div class="dialog-footer"><p id="preludeStatus" class="prelude-status" role="status" aria-live="polite" aria-atomic="true"></p><button type="button" class="secondary-button" id="cancelPrelude">取消</button><button type="button" class="primary-button" id="confirmPrelude" aria-describedby="preludeStatus">记下，准备投骰</button></div></dialog>');
    $('receiptClose').onclick=$('receiptContinue').onclick=()=>api.close($('receiptDialog'));
    $('receiptDialog').addEventListener('cancel',event=>{event.preventDefault();api.close($('receiptDialog'));});
    $('receiptJournal').textContent='查看本局';
    $('receiptJournal').onclick=()=>{api.close($('receiptDialog'));api.journal();};
    $('preludeClose').onclick=$('cancelPrelude').onclick=()=>api.close($('preludeDialog'));
    $('preludeDialog').addEventListener('cancel',event=>{event.preventDefault();api.close($('preludeDialog'));});
    $('confirmPrelude').onclick=()=>{const mode=$('preludeDialog').dataset.mode;if(api.ensureAction?.(mode)===false){api.close($('preludeDialog'));return;}const ok=mode==='trot'?api.change('Trot 移动骰子',s=>api.game.prepareTrot(s,selectedFrom,selectedTo)):api.change('Howl 添狗牌',s=>api.game.prepareHowl(s,howlFaces,api.pose(howlFaces)));if(ok){api.close($('preludeDialog'));focusPreparedAction();}};
    $('preludeBody').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const mode=$('preludeDialog').dataset.mode;if(b.dataset.phase){const ref={dogId:b.dataset.moveDog,slot:Number(b.dataset.moveSlot)};if(b.dataset.phase==='from')selectedFrom=ref;else selectedTo=ref;}if(b.dataset.howlFace)howlFaces.push(Number(b.dataset.howlFace));if(b.dataset.removeHowl!==undefined)howlFaces.splice(Number(b.dataset.removeHowl),1);renderPreparationDialog(mode,b);});
    $('observedDetails').addEventListener('change',e=>{const p=api.pending();if(!p)return;if(e.target.id==='observedTrack')p.observedTrack=e.target.value;if(e.target.id==='observedSingle')p.observedSingle=e.target.value;if(e.target.id==='observedReturn')p.observedReturn=e.target.checked;});
    $('fullRecording').onclick=()=>{if(api.change('从开局开始记录',s=>api.game.beginFullRecording(s),'已开始从开局完整记录'))renderRecording();};
  }
  function renderRecording(){const t=api.table(),b=$('fullRecording');if(!b)return;b.hidden=!!t.recordingFromStart||!!t.records.length||!!t.moments?.length||t.cards.some(c=>c.scored||c.filled.some(Boolean))||t.yard>0||t.bones>0;b.textContent='从开局开始记录';$('recordingStatus').hidden=!t.recordingFromStart;}
  root.PipCaptionUI=Object.freeze({init,receipt,renderJournal,renderPlan,renderPreparation,preludeReady,openPreparation,optionalFacts,observations,renderRecording,caption,outcome});
})(globalThis);
