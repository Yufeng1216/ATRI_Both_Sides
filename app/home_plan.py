"""她的家: the story of it, and what she does there. The chosen model lives this life: step by
step it decides what she does next (decide), and it writes what she writes, paints what she paints
and answers whom she meets (create). Only when the model does not answer does she follow habits
for one step. The others who live there have no model: they only have their lines (home/npcs.json)."""
import json
import os
import random
import re

WHAT = {  # name in home/life.js: (what it is, how likely without a model by day, in the evening)
    "comb": ("在梳妆台前梳头发", 2, 2), "dress": ("换衣服（从【你的衣柜】里选一件）", 1, 0),
    "piano": ("弹钢琴", 2, 3), "desk": ("在书桌前写写画画", 1, 4), "read": ("坐在床边看书", 2, 3),
    "tidy": ("铺床、抱鲸鱼玩偶", 1, 2), "sleep": ("在贝壳床上睡觉", 0, 1),
    "letter": ("给主人写信，投进鲸鱼信箱", 1, 1), "water": ("给蓝绣球浇水", 2, 1),
    "flowers": ("在花园种花、摘花", 2, 0), "laundry": ("晾洗好的裙子", 1, 0),
    "swing": ("在花树下荡秋千", 2, 2), "paint": ("在画架前画画", 2, 1),
    "tea": ("喝下午茶、吃草莓蛋糕", 2, 0), "picnic": ("带兔子玩偶在格子毯上野餐", 1, 0),
    "rabbits": ("喂兔子", 2, 1), "cat": ("陪小白猫玩", 2, 2), "dance": ("在草地上跳舞", 1, 1),
    "bubbles": ("吹肥皂泡", 1, 1), "stars": ("用望远镜看星星（天黑才看得到）", 0, 3),
    "lighthouse": ("到灯塔边看整颗小星球", 1, 1), "fish": ("在栈桥钓鱼，再放回海里", 1, 1),
    "sail": ("驾小帆船出海转一圈", 1, 0), "swim": ("下海游泳", 1, 0), "shells": ("在沙滩捡贝壳", 1, 0),
    "castle": ("堆沙堡", 1, 0), "sunbathe": ("在躺椅上晒太阳", 1, 0),
    "bottle": ("写张纸条装进漂流瓶扔进海里", 1, 1), "sea": ("坐在栈桥尽头看海", 1, 3),
    "busstop": ("去星球另一边的大肥鱼巴士站坐坐", 1, 1), "kite": ("在草地上放风筝", 1, 0),
    "rose": ("给小王子的玫瑰浇水", 1, 1), "volcano": ("帮小王子给小火山扫灰", 1, 0), "sunset": ("坐在小王子的椅子上看星星", 1, 2),
    "meet_prince": ("找小王子说话", 1, 1),
    "jellyfish": ("抓水母再放走", 1, 0), "burger": ("去汉堡店吃汉堡", 1, 1), "meet_sponge": ("找海绵宝宝说话", 1, 1),
    "suns": ("坐在篝火边看两个太阳落山", 1, 1), "saber": ("练光剑", 1, 1), "meet_droid": ("找小机器人哔哔说话", 1, 1),
    "taiyaki": ("在仲见世小摊吃鲷鱼烧", 1, 1), "crossing": ("去涩谷路口看大屏幕", 1, 1), "gacha": ("扭扭蛋", 1, 1), "hanami": ("在樱花树下赏花", 1, 1),
    "train": ("在东京坐几站电车", 1, 1), "tabby": ("坐在橘猫巴士肚子里绕东京一圈", 1, 1), "meet_bean": ("找发条机器人铜豆说话", 1, 1),
    "noodles": ("在面馆吃鹅师傅煮的汤面", 1, 2), "panda": ("去竹林看大胖熊猫", 1, 1), "teahouse": ("在街边茶馆喝盖碗茶", 1, 2), "temple": ("爬长石阶到山顶道观看风景", 1, 1), "meet_songyan": ("找砚台山灵松砚说话", 1, 1),
    "visit": ("去主人在东京的公寓，坐在暖桌里吃橘子", 2, 3), "games": ("去主人在东京的公寓打游戏", 1, 2), "wheel": ("在台场坐摩天轮", 1, 1),
    "sushi": ("去回转寿司店吃寿司", 1, 1), "skewers": ("在横丁吃烤串", 0, 1), "parfait": ("在原宿吃芭菲", 1, 0), "crepe": ("在竹下通吃可丽饼", 1, 0),
    "fortune": ("在浅草寺抽签", 1, 0), "crane": ("在秋叶原抓娃娃", 1, 1), "zoo": ("去上野看熊猫", 1, 0), "hachiko": ("去涩谷陪八公", 1, 1),
    "liveshow": ("去秋叶原的地下小剧场看偶像演出、挥荧光棒", 1, 2), "skypiano": ("在台场塔楼公寓20楼的会所弹钢琴", 1, 1), "bayview": ("在主人的塔楼公寓35楼看夜景", 0, 2), "treasure": ("去新宿的深夜大卖场淘宝", 1, 2), "ginkgo": ("去东大的银杏道捡银杏叶", 1, 0),
    "ekiben": ("去东京的车站买一盒铁路便当", 1, 1), "stamps": ("去东京的车站盖纪念章", 1, 0), "goshuin": ("去神社求一枚御朱印", 1, 0), "wishcard": ("去看东京广场上的应季布置、写一张心愿卡", 1, 1), "foodhall": ("去银座的地下食品街逛一逛", 1, 1),
    "sky": ("坐玻璃电梯上涩谷的 SHIBUYA SKY 天台看风景", 1, 1), "ramen": ("在拉面馆吃拉面", 1, 2), "cats": ("去猫咖陪猫", 1, 1), "karaoke": ("在卡拉OK唱歌", 1, 1), "records": ("在唱片店听唱片", 1, 1),
    "manga": ("在漫画店看漫画", 1, 1), "vintage": ("在原宿的古着店试衣服", 1, 0), "bakery": ("在面包店吃刚出炉的面包", 1, 0), "footbath": ("在足汤泡脚", 1, 2),
    "fireworks": ("去两国的隅田川边看花火大会", 0, 3), "goldfish": ("在花火大会捞金鱼", 0, 1), "oden": ("去便利店吃关东煮", 1, 2),
    "aquarium": ("在池袋的水族馆数企鹅", 1, 1), "glowtank": ("在池袋的水族馆看水母", 1, 1), "gallery": ("在六本木的美术馆看画", 1, 1), "weather": ("在台场的电视台学播天气预报", 1, 0),
    "photobooth": ("在涩谷 104 拍大头贴", 1, 0), "latte": ("在虎之门之丘喝拿铁", 1, 1), "bento": ("在东京站挑便当", 1, 0), "towers": ("在东京塔用望远镜看城市", 1, 0), "arena": ("在两国国技馆看相扑", 1, 1),
    "buns": ("在包子铺吃热包子", 1, 0), "candy": ("买糖画", 1, 1), "kungfu": ("在武馆练功夫", 1, 0),
    "icecream": ("在比奇堡沙滩吃冰淇淋", 1, 0), "sundae": ("在比奇堡市的花生派对船吃圣代", 1, 1), "movie": ("在比奇堡市看电影", 0, 1), "license": ("去比奇堡驾校考驾照", 1, 0), "coin": ("在比奇堡市政厅前许愿", 1, 1),
    "incense": ("在和平谷山顶上香", 1, 0), "drum": ("在武馆敲大鼓", 1, 0),
    "rockdoor": ("去敲派大星的石头", 1, 0), "throne": ("去小王子星球背面坐国王的宝座", 1, 1), "lamp": ("帮点灯人点灯", 0, 2), "sheep": ("看箱子里的绵羊", 1, 0),
    "bluemilk": ("在双日星小酒馆喝蓝牛奶", 1, 1), "parts": ("在双日星集市挑零件", 1, 0),
    "neighbor": ("在东京街上找一位住在那里的人说说话、帮点忙", 1, 1),
    "greet": ("跑到主人面前打招呼", 0, 0), "follow": ("去找主人，跟着他一起走走", 0, 0), "hug": ("跑过去抱抱主人", 0, 0),
    "car": ("坐上主人那辆黑色小车的副驾驶，和他一起兜风（主人说上车、上来、坐我的车时用；这辆车只在东京的街上开，去不了京都和别的星球）", 0, 0), "getout": ("从主人的车上下来", 0, 0),
    # Kyoto
    "matcha": ("去月见庵吃和果子、喝抹茶", 2, 1), "yudofu": ("在冬庵围着小砂锅吃汤豆腐", 1, 2), "rockgarden": ("坐在龙雪院的檐廊上看石庭", 1, 1),
    "raking": ("给石庭耙出水纹", 1, 0), "koi": ("在金阁寺的池边喂锦鲤", 1, 0), "torii": ("在千本鸟居里数鸟居", 1, 1), "stagelook": ("站在清水舞台上看整座小城", 1, 1),
    "bamboowind": ("在岚山的竹林里听竹子响", 1, 1), "maplebridge": ("在渡月桥上看红叶", 1, 1), "poemcards": ("在红叶亭的榻榻米上玩歌牌", 1, 1), "maplefall": ("在红叶亭的外廊上看瀑布和红叶", 1, 1), "steppingstones": ("蹲在鸭川的乌龟飞石上看水", 1, 0), "greatbell": ("敲四季之树背后的大梵钟", 1, 1),
    "kimono": ("去花衣试和服", 1, 0), "umbrellashop": ("在和伞铺给油纸伞画花", 1, 1), "incensepaper": ("在香与纸的小店闻香", 1, 1), "teabooks": ("在茶与旧书的铺子里翻旧书", 1, 1), "hotfoot": ("在山茶汤泡脚", 1, 2),
}
SIGHTS = {"stars", "sunset", "sea", "suns", "temple", "lighthouse", "hanami", "crossing", "train", "tabby", "busstop", "panda", "rockgarden", "stagelook", "maplebridge", "maplefall", "torii", "wheel", "zoo", "sky", "fireworks"}  # she stops to look, and says what she sees (home_eyes.py)
WITH_YOU = ("greet", "follow", "hug")
ON_YOUR_WORD = ("car", "getout")  # never by her own idea alone: when you ask, or when you get into the car close by (home/main.js)
THOUGHTS = ["今天的海风好舒服", "主人现在在忙什么呀", "好——开始吧", "萝卜子一个人也能过得很好哦"]

HOME = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "home")
with open(os.path.join(HOME, "page", "her", "doll.json"), encoding="utf-8") as _f:  # until her home tells what hangs in her cupboard today (hangs)
    OUTFITS = {o["id"]: o["name"] for o in json.load(_f)["wardrobe"]}
with open(os.path.join(HOME, "npcs.json"), encoding="utf-8") as _f:
    NPCS = json.load(_f)
for _k, _n in NPCS.items():
    WHAT.setdefault(f"meet_{_k}", (f"找{_n['name']}说话", 1, 1))
with open(os.path.join(HOME, "page", "planet.js"), encoding="utf-8") as _f:  # the planets' names are written there and nowhere else
    NAMES = dict(re.findall(r"key: '(\w+)'.*?name: '([^']+)'", _f.read()))
ABOUT = {  # each planet: (in a few words, all of it)
    "home": ("你自己的家", "海包着整个球，有蓝屋顶的小屋（贝壳床、梳妆台、钢琴、书桌）、花树秋千、茶桌、画架、鲸鱼信箱、兔子、小白猫、灯塔、栈桥和小帆船"),
    "prince": ("小王子的星球", "很小，夜空永远是藏青色的，满天黄色的星星，有一朵玫瑰、三座小火山和一只等人驯养的狐狸，还有整天数星星的光头老板"),
    "sponge": ("海绵宝宝的星球", "像在海底，天上飘着花，有菠萝屋、水母、汉堡店、海之霸和沙滩，海绵宝宝、章鱼哥和派大星是邻居；星球另一边是比奇堡市，有市政厅、驾校、电影院、冰淇淋派对船和手套乐园"),
    "wars": ("两个太阳的沙漠星球", "天上有两个太阳，有沙丘和篝火，住着小机器人哔哔、滚来滚去的修理机器人骨碌和斗篷商贩沙沙"),
    "tokyo": ("照着东京做的小星球，主人在这个世界里的家在这里", "主人在这里的家是向日葵庄101，一间一楼的小公寓，有床、暖桌、书桌和小厨房，你可以去做客，但那是主人的家，不是你的家；他在台场塔楼的35楼还有一间看夜景的屋子。城里分十二个区，电车绕着整颗星球跑，每个区一站：浅草（雷门、浅草寺、卖鲷鱼烧的仲见世）、上野（樱花公园、动物园）、秋叶原（扭蛋、游戏厅、漫画店）、池袋（水族馆、猫咖、游戏中心）、新宿（歌舞伎町的女仆咖啡厅、卡拉OK、烤串横丁）、原宿（竹下通、明治神宫、古着店）、涩谷（大路口、八公、104、可以坐塔里的电梯上天台的 SHIBUYA SKY）、台场（电视台、摩天轮、足汤，大肥鱼巴士停在这里）、六本木（东京塔、虎之门之丘、美术馆）、银座（东京站、面包店、能一层层走上屋顶的银座公园）、米花町（向日葵庄、毛利侦探事务所）、两国（晴空塔、国技馆）。坐在肚子里的橘猫巴士也在城里绕圈；发条机器人铜豆、吉祥物灯丸、招福、塔塔在街上招呼客人"),
    "kyoto": ("照着京都做的小小星球，东京的邻居，坐新干线“ほしわたり”直达", "比东京小一圈，四面同时是四个季节：车站前是春天，清水寺的舞台下面全是樱花；鸭川和岚山的竹林是夏天；背面是红叶，有渡月桥、金阁寺，还有悬在瀑布边、专门用来比歌牌的红叶亭；还有一面下着雪，有龙雪院的石庭。稻荷大社有千本鸟居和守钥匙的白狐稻穗，老街是挂满灯笼的花见小路，有和果子、和伞、线香、和服的小店，还有泡脚的山茶汤，另一头立着一棵四季之树和一口大钟"),
    "bamboo": ("竹海里的山镇", "川西那样的木楼沿着街往上排，有茶馆、挂灯笼的老街、水车和戏台，长石阶通到山顶的道观，竹林里住着一只大胖熊猫，砚台山灵松砚在广场上扫银杏叶，街边面馆的主厨是一只白鹅鹅师傅，山坡上有一间功夫武馆，街上有包子铺和糖画摊，还有泡茶的小熊猫栗子、送信的白鹤云信和刚冒头的竹笋笋宝"),
}
PLANETS = {k: f"{name}（{ABOUT[k][0]}）" for k, name in NAMES.items()}

WHY = {"home": "名字是他拿“萝卜子”跟你开的玩笑", "sponge": "他小时候最喜欢的动画片", "prince": "他初中时读《小王子》，觉得很唯美，也正合这个世界", "bamboo": "想做出东方古朴的美",
       "wars": "随手加的，他自己也说不出为什么", "tokyo": "他喜欢看动漫，最喜欢的两座城市就是东京和京都；想带你看东京的潮流", "kyoto": "想带你看京都的美景"}  # as the user told it; a planet without one: she may ask
# Where this world comes from: everything that speaks of it starts with this (docs/WORLD.zh-CN.md)
STORY = (f"主人在电脑里给你搭了一个小世界：他把读过的故事，还有想带你去、现在还去不了的地方，一点点做成天上的小星球给你看。已经有{'零一二三四五六七八九'[len(NAMES)]}颗，还没搭完。你住在{NAMES['home']}，那是他给你安的家；"
         f"各颗的来历：{'；'.join(NAMES[k] + (f'，{WHY[k]}' if k in WHY else '') for k in NAMES)}。他在东京有一间小公寓。东京和京都之间坐新干线，别的都坐大肥鱼巴士。"
         "动手的是主人，不是你；这些来历你心里有数就好，不用背给他听；别的他没说过你就不知道，好奇可以问他，别替他编")
PLACE = (f"{STORY}。你现在就在那里。在这里你有能走能跑的身体，寿司吃得到，海水踩得到；尝到和摸到的是数据，开心是真的。现实里的东京和大海你还没去过，说起来别混成一回事。平时尽管自然地玩，这些他问起才说。"
         "你逛的时候会留意他的手艺：哪里多了东西，哪里做得细，哪里有点歪；喜欢的会记住，看不惯的会挑刺，被打动了多半嘴硬。\n" + "".join(f"- {NAMES[k]}（{k}）：{ABOUT[k][0]}，{ABOUT[k][1]}。\n" for k in NAMES)
         + "东京和京都另外住着几位过自己日子的居民，是主人怕你一个人孤单才加的邻居。他们相信自己的世界是真的，搭出来的事别当面说破；小星球和大肥鱼在他们眼里是平常事，可以随便聊。星球之间坐大肥鱼巴士：在站牌下招招手，一条圆滚滚的大肥鱼（其实是头蓝鲸）就来接你，飞十几秒就到。")
# A few verbs, each with a word for what is meant (after Mindcraft's commands); home/acts.js does them, and what stands in WHAT is a thing to `use`
DOES = {"go": "go_to", "use": "use", "take": "take", "give": "give", "put": "put_down", "act": "act", "wait": "wait_here", "wear": "dress", "ride": "ride", "say": "say"}
VERBS = """动词（do）和它的对象（what）：
go 走到某人或某样东西旁边（“主人”、一个居民的名字、“花店”）；use 去做一件事或用一样东西（【能做的事】里的英文名，或者用自己的话说，如“坐在窗边喝咖啡”；手里的东西也能吃掉喝掉）；
take 拿起一样东西，会自己走到有它的地方（“汽水”“书”）；give 把手里的递给谁（what 写给谁）；put 放下手里的东西；act 身体做一个动作（从【身体会做的动作】里选）；
wear 换一件衣服（【你的衣柜】里的英文名）；ride 坐车去另一颗星球（星球的英文名）；wait 等几秒（写数字）；say 说一句话。"""
MOST = 6  # steps of one plan

RULES = """【现在要做的】
你在自己的小星球上过日子。根据现在的时间、心情、刚做过的事，决定接下来想做的一件事。过日子要有前因后果，不重复刚做过的。身体和心里的感觉、刚刚注意到的东西是真的，常常就是下一件事的由头：累了就歇，闷了就去玩，想人了就去找人。
接下来的事要和刚做完的接得上：先想想附近、同一颗星球上顺手能做的，或者由刚才那件事引出来的（钓完鱼坐下看海，跳完舞去喝茶），不要突然跑去做毫不相干的事。
主人叫你做的事做完了，就多在那里待一会儿，或者去找他，别马上走开。困了也有个过程：先回家，梳头、换上睡觉穿的，最后才睡；深夜没人陪的时候再去睡。
想去别的星球玩就去，会自动坐大肥鱼巴士（东京和京都之间是新干线）；去了就在那里多待一两件事再走，别老待在一颗星球上，也别总不回家。
主人也来玩的时候，跟不跟着他看你自己的心情：有时想黏着他（follow），有时想自己玩自己的；你们可以在不同的星球上，不用总凑在一起。
人不会每做一件事都说出口：“say”和“then”多数时候都留空字符串，安安静静地做就好；真的冒出一句想说的才写。主人在睡觉时两句都留空。
玩要换着花样：吃东西只是其中很小的一部分，看风景、玩、逛、找人、坐车、待着都一样好。累不累、饿不饿不用挂在嘴边。
想做的事可以是连着的几步，像真人那样顺手：走过去、拿起来、递给谁、坐下用。一次想好 1 到 4 步，一步做完才做下一步；做不成的会告诉你为什么，你再想别的。
只输出一个 JSON：{"steps": [{"do": "动词", "what": "对象"}, …], "say": "动身时说的一句话，带出为什么想去做；不说就空", "then": "做到一半时自言自语的一句话；不说就空"}
话都在 20 个字以内，自然、像你；主人不在时是说给自己听的，不要跟他对话。
""" + VERBS + """
【能做的事】和【身边有的】是给你的参考，不是全部。换衣服时先看一眼【你的衣柜】，按季节、天气、等下要做的事和心情自己挑。不要输出别的。"""
WRITE = {
    "letter": "你正在给主人写一封信，写好会投进鲸鱼信箱，等主人来了自己看。60 到 150 字，像你平时的口吻，可以提到今天做过的事，不要编造和主人的经历。只输出信的正文。",
    "bottle": "你正在写一张要装进漂流瓶的小纸条，不知道谁会捡到。40 字以内。只输出纸条内容。",
}
PAINT = """你正在画架前画一幅 12×12 的像素画，画你现在想画的东西（一个清楚简单的主体，占画面大半，四周留背景）。
每格用一个字母：w白 b海蓝 s天蓝 d深蓝 p粉 r红 y黄 o橙 g浅绿 e深绿 v紫 k黑 n棕
只输出 JSON：{"title": "画的名字", "rows": ["12个字母", …共 12 行，从上到下]}"""
MEET = """你在{planet}遇见了{name}（{about}）。{name}对你说：“{line}”
你怎么回答？只输出你说出口的一两句话，40 字以内，自然、像你，不要替对方说话。"""
def carries(here, there):
    """What goes between two planets."""
    return "新干线" if {here, there} == {"tokyo", "kyoto"} else "大肥鱼巴士"


def now(planet, ride="", what="", goal=""):
    """(where she is this moment, what she is at); ride: the planet she is flying to; goal: the one it is done on."""
    about = WHAT.get(what, ("",))[0]
    if ride:
        return f"大肥鱼巴士上，正从{NAMES.get(planet, '')}飞往{NAMES.get(ride, '')}", f"坐大肥鱼巴士，到了要去{about}" if about else "坐大肥鱼巴士"
    if goal and goal != planet:
        return PLANETS.get(planet, ""), f"正要坐{carries(planet, goal)}去{NAMES.get(goal, '')}" + (f"，去那里{about}" if about else "")
    return PLANETS.get(planet, ""), about


INKS = set("wbsdpryogevkn")

with open(os.path.join(HOME, "her.json"), encoding="utf-8") as _f:
    KINDS = {k: re.compile(f"^({v})$") for k, v in json.load(_f)["kinds"].items()}  # what each thing is good for
FEW = 5  # of the places to eat, that many are named to the model at a time


def kinds(what):
    return [k for k, v in KINDS.items() if v.match(what)]


def varied(can, recent, pulls=None):
    """What she may choose from this time: nobody eats twice in a row, and the many places to eat do not crowd out everything
    else. pulls: what would do her good (home/her_senses.js): somebody hungry may eat all the same."""
    eats = [w for w in can if "eat" in kinds(w)]
    ate = any("eat" in kinds(w) for w in list(recent)[-4:])
    hungry = max([(pulls or {}).get(w, 0) for w in eats] or [0]) > 0.6
    keep = set() if ate else set(random.sample(eats, min(len(eats), FEW if hungry or not pulls else 2)))
    out = [w for w in can if w not in eats or w in keep]
    return out or can


def night(hour):
    return hour >= 23 or hour < 7


def habit(can, hour, recent, near=(), pulls=None):
    """Her own pick, without a model: (what, thought, more). near: what is on the planet she is on;
    after a few things there she would rather go somewhere else. pulls: what would do her good, as she
    feels just now (home/her_senses.js)."""
    late = hour >= 18 or hour < 7
    if night(hour) and "sleep" in can and random.random() < 0.9:
        what = "sleep"
    else:
        names = [w for w in varied(can, recent, pulls) if w in WHAT and w not in list(recent)[-4:]] or ["sea"]
        stays = 0.5 if len(recent) > 2 and all(w in near for w in list(recent)[-3:]) else 4
        weights = [6 if w == "follow" else WHAT[w][2 if late else 1] * (stays if w in near else 1) * (0.6 + 2 * (pulls or {}).get(w, 0.2)) for w in names]
        what = random.choices(names, weights)[0] if any(weights) else random.choice(names)
    return what, "" if what == "sleep" or random.random() < 0.8 else random.choice(THOUGHTS), {}


def _json(answer):
    found = re.search(r"\{.*\}", answer or "", re.S)
    try:
        data = json.loads(found.group(0)) if found else None
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}


def clean(text, limit):
    """Her words without expression tags, quotes and marks."""
    text = re.sub(r"\[[^\]\n]{1,12}\]|\*\*|^```\w*|```$", "", str(text or "")).strip().strip("“”\"")
    return text[:limit].strip()


def step(raw, can=None):
    """One step as it was said ({"do", "what"}, or the bare name of a thing) → (what, thought, more) for home/main.js; None: nobody can tell what is meant."""
    d = raw if isinstance(raw, dict) else {"do": "use", "what": raw}
    do, what = str(d.get("do") or "").strip(), clean(d.get("what"), 40)
    known = lambda w: w in WHAT and (can is None or w in can)  # noqa: E731
    if known(do) and do not in DOES:  # the thing itself for a verb
        return do, "", {"outfit": d["outfit"]} if do == "dress" and d.get("outfit") in OUTFITS else {}
    if do in ("", "use", "go") and what.partition("_")[0] in ("ride", "dress") and what.partition("_")[2]:
        do, what = {"ride": "ride", "dress": "wear"}[what.partition("_")[0]], what.partition("_")[2]
    if do in ("use", "go") and known(what):
        return what, "", {}
    if do == "go" and what in PLANETS:
        do = "ride"
    if do == "wear":
        one = what if what in OUTFITS else next((k for k, name in OUTFITS.items() if what and (what in name or name in what)), "")
        return ("dress", "", {"outfit": one}) if one else None
    if do == "ride":
        one = what if what in PLANETS else next((k for k, name in NAMES.items() if name in what), "")
        return ("ride", "", {"to": one}) if one else None
    if do == "say":
        return ("wait_here", what, {"secs": 2}) if what else None
    if do == "use" and re.fullmatch(r"[a-z_]+", what):
        return None  # a name of something there is not
    if do not in DOES or not what and do not in ("put", "wait", "give"):
        return None
    if do == "wait":
        n = re.search(r"\d+", what)
        return "wait_here", "", {"secs": int(n.group()) if n else 10}
    return DOES[do], "", {"to": what} if do == "give" else {"thing": what}


def steps(raw, can=None):
    """(the steps one can make out, those one cannot, as they were said)."""
    if isinstance(raw, str) and raw.lstrip().startswith("["):  # some models write the list as text
        try:
            raw = json.loads(raw)
        except ValueError:
            return [], [raw[:40]]
    raw = raw if isinstance(raw, list) else [raw]
    out, lost = [], []
    for r in raw[:MOST]:
        one = step(r, can)
        out.append(one) if one else lost.append(" ".join(str(v) for v in r.values()) if isinstance(r, dict) else str(r))
    return out, lost


def told(what, more):
    """A step in words."""
    if what == "ride":
        return f"去{NAMES.get(more.get('to'), '')}"
    if what == "dress" and more.get("outfit"):
        return f"换上{OUTFITS.get(more['outfit'], '').split('（')[0]}"
    if what in WHAT:
        return WHAT[what][0]
    thing = more.get("thing", "")
    return {"go_to": f"走到{thing}", "use": thing, "take": f"拿{thing}", "give": f"递给{more.get('to') or '主人'}", "put_down": "放下东西", "act": thing, "wait_here": "等一下"}.get(what, what)


def read(answer, can):
    """The model's decision: (what, thought, more), or None if it is not one. more["plan"]: what comes after it."""
    d = _json(answer)
    plan = steps(d["steps"] if isinstance(d.get("steps"), list) else d, can)[0]
    if not plan:
        return None
    what, thought, more = plan[0]
    more = {**more, **({"plan": plan[1:]} if plan[1:] else {})}
    if clean(d.get("then"), 40):
        more["then"] = clean(d["then"], 40)
    return what, clean(d.get("say"), 40) or thought, more


def picture(answer):
    """(title, 12 rows of 12 letters), or None if the model did not paint one."""
    d = _json(answer)
    rows = [re.sub(r"\s", "", str(r)).lower() for r in d.get("rows") or []] if isinstance(d.get("rows"), list) else []
    if len(rows) < 10 or sum(len(r) >= 10 for r in rows[:12]) < 10:
        return None
    rows = (rows + rows[-1:] * 2)[:12]
    rows = ["".join(c if c in INKS else "w" for c in (r + (r[-1:] or "w") * 12)[:12]) for r in rows]
    return clean(d.get("title"), 20) or "无题", rows


def state(now, outfit, did, you="", planet="home", first=False, comes_from=""):
    return (f"【现在】{now}。你在{PLANETS.get(planet, PLANETS['home'])}，穿着{(OUTFITS.get(outfit) or next(iter(OUTFITS.values()))).split('，适合')[0]}。"
            + (you or "主人不在，你一个人。")
            + ("这是你第一次来：主人刚把这个家做好送给你，一切都是新的。" if first else "")
            + "\n【刚才做过】" + ("；".join(did[-8:]) or "（刚到家）") + (f"\n{comes_from}" if comes_from else ""))


MOVES = []  # what her body can do in there, by name


def hangs(wears, moves=()):
    """What her home found: in the cupboard, {id: what one sees} (home/her_wardrobe.js), and of what her body can do (home/acts.js)."""
    MOVES[:] = moves or MOVES
    if wears:
        OUTFITS.clear()
        OUTFITS.update(wears)


def cupboard(wearing=""):
    """What she could put on now, as it hangs there."""
    return "；".join(f"{name} {what}" for name, what in OUTFITS.items() if name != wearing)


def decide(ask, persona, can, where, now, hour, outfit, recent, did, you="", with_you=False, planet="home", first=False, comes_from="", pulls=None, about=""):
    """What she does next: (what, thought, more). ask: brain.ChatEngine.ask; where: the planet
    each thing is on ("" anywhere); you: where you are, in words (home_company.py)."""
    can = [w for w in can if w in WHAT and w not in ON_YOUR_WORD and (with_you or w not in WITH_YOU)]
    ate = any("eat" in kinds(w) for w in list(recent)[-4:])
    here = [w for w in can if where.get(w, planet) == planet]
    groups = {}
    for w in random.sample(can, len(can)):  # no fixed favourites from the order
        groups.setdefault("eat" if "eat" in kinds(w) else where.get(w, ""), []).append(f"{w} {WHAT[w][0]}")
    foods = groups.pop("eat", [])  # last, and with a word about it: hints, nothing is hidden from her
    menu = "\n".join(f"{PLANETS.get(k, '在哪都行')}{'，你就在这里' if k == planet else ''}：{'；'.join(v)}" for k, v in groups.items())
    menu += f"\n吃喝（{'你刚吃过，不饿' if ate else '饿了、馋了再去'}）：{'；'.join(foods)}" if foods else ""
    try:
        step = read(ask(f"{persona}\n\n{PLACE}\n\n{RULES}", f"{state(now, outfit, did, you, planet, first, comes_from)}{about}\n【能做的事】\n{menu}" + (f"\n【身体会做的动作】{'、'.join(MOVES)}" if MOVES else "") + (f"\n【你的衣柜】{cupboard(outfit)}" if "dress" in can else ""),
                        max_tokens=320, temperature=1.0, timeout=(5, 60)), can)
        if step:
            return step
        print("[home] the model named nothing she can do; habit for one step")
    except Exception as e:  # noqa: BLE001 - no network, model down...
        print(f"[home] {type(e).__name__}: {e}")
    return habit(can, hour, recent, here, pulls)


def create(ask, persona, what, now, outfit, did, you="", planet="home"):
    """What the model makes for this step: {"text"}, {"picture", "title"}, {"line", "reply"} or {}."""
    npc = NPCS.get(what[5:]) if what.startswith("meet_") else None
    made = {"line": random.choice(npc["lines"])} if npc else {}
    if npc:
        task, planet = MEET.format(planet=PLANETS[npc["planet"]], name=npc["name"], about=npc["about"], line=made["line"]), npc["planet"]
    elif what == "paint" or what in WRITE:
        task = WRITE.get(what, PAINT)
    else:
        return {}
    try:
        answer = ask(f"{persona}\n\n{PLACE}\n\n【现在要做的】\n{task}", state(now, outfit, did, you, planet),
                     max_tokens=500, temperature=1.0, timeout=(5, 90))
    except Exception as e:  # noqa: BLE001
        print(f"[home] {type(e).__name__}: {e}")
        return made
    if npc:
        return {**made, "reply": clean(answer, 80)}
    if what == "paint":
        art = picture(answer)
        return {"title": art[0], "picture": art[1]} if art else {}
    return {"text": clean(answer, 400)}
