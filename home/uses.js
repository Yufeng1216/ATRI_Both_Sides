// Small things to do on the planets that are over in a few seconds: E, and you do it, with something in your hand perhaps, and a
// line tells what came of it. `at`: what it is done with, [x, z] from the middle of the planet; `from`: how close you must be;
// `y`: how high, when not on the ground; `told`: what came of it, one of these; `secs`: how long you stand there with it. Walking on ends it. guest.js does them.
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Sites = require('./page/tokyo_sites')
const Lookout = require('./page/lookout')
const { tokyo: Wards, bamboo: Valley, city: City, fair: Fair } = require('./page/spots')
const Mascots = require('./mascot_uses')
const Storeys = require('./page/storeys')
const Hotel = require('./page/tokyo_hotel_up')
const Mansion = require('./page/tokyo_mansion')
const Cellars = require('./page/cellars')
const Family = require('./page/tokyo_family')
const Street = require('./page/tokyo_street')
const Corners = require('./page/tokyo_corners')
const Season = require('./page/season')
const Wayfind = require('./page/tokyo_wayfind')
const Clock = require('./world_clock') // some are there only at their hours

const tokyo = Planet.get('tokyo'); const bamboo = Planet.get('bamboo'); const sponge = Planet.get('sponge'); const ward = (key, x, z) => Sites.spot(key, x, z).slice(0, 2)
// a spot in the measure of a thing that stands at [x, z, turned] (Walk.on)
const of = (o, place, x, z) => { const p = Walk.on(o, place, [x, 0, z]); return [p.x - o.mid[0], p.z - o.mid[1]] }
const far = (list) => (key, x, z) => of(sponge, Walk.far(sponge, list[key][0]), x, z); const town = far(City); const fair = far(Fair)
// what one does there: how it is told, where, from how near, how one stands, what is in the hand, how long, what came of it
const act = (say, does, at, from, pose, item, secs, told) => ({ say, does, at, from, pose, item, secs, told })
const eat = (say, does, at, from, item, told) => ({ say, does, at, from, item, told, pose: 'tea', secs: 9 })
// in the houses of Tokyo one can go into, and on the roof over Shibuya (page/tokyo_inside.js)
const houses = Sites.houses().flatMap(({ name, key, place, uses, top }) => [...uses, ...(top ? top.uses.map((q) => ({ ...q, roof: true })) : [])].map((q) => ({ ...q, from: Math.max(q.from, q.roof ? 1.8 : 2), at: of(tokyo, place, ...q.at), does: Sites.told(name, key, q.does) })))
// on the upper storeys of the theme hotel
// the landmarks of the university
const campus = [
  ...[1, 6].map((i) => act('捡银杏叶', '在东大的银杏道上捡银杏叶', of(tokyo, Sites.at('goldtree', i), 0, 0.5), 1.3, 'pick', '', 7, ['挑了一片边缘最整齐的，夹进书里。', '风一来，刚扫好的一堆又散了。', '有一片是心形的，其实每一片都差不多是心形的。'])),
  act('赤门前合影', '在东大的赤门前合影', of(tokyo, Sites.at('akamon'), 0, 1.5), 1.6, 'wave', '', 6, ['门钉排得整整齐齐，像在点名。', '有个考生对着门鞠了一躬。', '据说这扇门是为一位公主建的。']),
  act('等整点钟声', '在东大的安田讲堂前等钟声', of(tokyo, Sites.at('yasuda'), 0, 3.4), 1.7, 'think', '', 8, ['当——。鸽子全飞起来，又全落回来。', '砖墙被太阳晒了一整天，摸着是暖的。', '钟面底下的影子慢慢挪了一格。']),
  act('看看校名', '在东大的正门前看校名', of(tokyo, Sites.at('seimon'), -1.3, 0.7), 1.3, 'peer', '', 5, ['四个字写得端端正正，自己也站直了一点。', '铁门上的花纹像刚升起来的太阳。'])
]
// before the great dome (page/tokyo_dome.js)
const dome = [
  act('买一桶爆米花', '在东京巨蛋前的小车旁买爆米花', of(tokyo, Sites.at('dome'), 4.5, 11.1), 1.5, 'tea', 'popcorn', 8, ['黄油味追着你走了半个广场。', '最上面那颗最大，先吃掉。', '桶底剩下的全是没开花的，摇一摇像沙锤。']),
  act('挥一棒试试', '在东京巨蛋前的大棒球旁空挥一棒', of(tokyo, Sites.at('dome'), -1.9, 11.7), 1.5, 'wave', '', 6, ['空挥，风声倒是很标准。', '想象中的球飞过了屋顶。', '保安大叔小声说：“好球。”']),
  act('听里面的欢呼', '在东京巨蛋的正门口听里面的欢呼', of(tokyo, Sites.at('dome'), 0, 9), 1.6, 'listenIn', '', 8, ['整座屋顶嗡地响了一下，大概是全垒打。', '助威的小号吹到一半，忽然全场都安静了。', '白色的屋顶轻轻鼓着，像在跟着呼吸。']),
  act('看今天的比分', '在东京巨蛋前的计分牌下看比分', of(tokyo, Sites.at('dome'), 5.8, 10.7), 1.3, 'peer', '', 5, ['九回裏，满垒，谁都不肯眨眼。', '星组领先一分，月组的休息区全站起来了。'])
]
const upstairs = [...Storeys.uses(Storeys.hotel, Hotel.USES), ...Storeys.uses(Storeys.mansion, Mansion.USES), ...Cellars.uses()] // and in the tower of flats, and under the ground
// the drink machines, letter boxes, cats ... on the pavements: street.json says where (far.js writes it)
const SIT = { bench: [-0.1, 0.47, 0.06], toolbox: [-0.4, 0.55, -0.04] } // where one sits on them, on their own ground: one looks the way they face
const pavement = require('./street.json').filter(([key]) => Street.USES[key]).map(([key, ward, x, z, yaw]) => { const u = Street.USES[key]; const s = SIT[key]; const c = Math.cos(yaw); const n = Math.sin(yaw); const seat = s && { x: x + s[0] * c + s[2] * n, y: 64 + s[1], z: z - s[0] * n + s[2] * c, to: [n, c] }; return { ...u, ...(seat ? { seat } : {}), does: `在${Sites.ward(ward)}${u.does.replace(/^在/, '的')}`, at: [x + 0.5 * Math.sin(yaw), z + 0.5 * Math.cos(yaw)], from: 1.3 } })
const USES = {
  tokyo: [
    ...houses, ...Mascots, ...pavement, ...campus, ...dome, ...upstairs, ...Family.uses(), ...require('./page/tokyo_park').uses(), ...require('./page/tokyo_hanabi_time').site(Sites.at('hanabi')).uses.map((u) => ({ ...u, from: 1.9 })),
    act('按按铃', '在涩谷的城堡酒店大厅', of(tokyo, Sites.at('hotel'), -2.3, 1.9), 1.3, 'pick', '', 4, ['叮——。没有人出来，墙上的房间照片亮着。', '“空房有三间，请随意参观。”声音是从喇叭里传来的。']),
    act('挑个房间', '在涩谷城堡酒店的大堂按选房面板', of(tokyo, Wards.hotel, -1.82, 2.136), 1.4, 'paint', '', 6, ['101看星星，睡衣就是入场券。', '按了102，图上那张粉贝壳居然是床。', '103有座富士山，行李不用背上去。']),
    act('看星星', '在涩谷城堡酒店101房用望远镜找星星', of(tokyo, Wards.hotel, -1.62, -2.4), 1.2, 'peer', '', 7, ['对准了最亮的那颗，看清了墙漆的纹路。', '六颗星连起来，像把歪歪的小勺。', '镜头往下一低，袖口又送来三颗。']),
    act('调床头灯', '在涩谷城堡酒店102房给贝壳床调灯', of(tokyo, Wards.hotel, -.8, -.48), 1.15, 'pick', '', 5, ['灯光落在枕头上，贝壳里有了珍珠。', '调到最暗，床头那几道金线还亮着。', '手掌罩上去，指缝里漏出五道晚霞。']),
    act('数小鱼', '在涩谷城堡酒店102房数墙上画的小鱼', of(tokyo, Wards.hotel, 1.039, -1.25), 1.1, 'paint', '', 6, ['数重了一条。它一直没动，是你绕回来了。', '橙色的往左，黄色的偏要往右。', '跟着鱼群游了半面墙，到了枕头边。']),
    act('赏灯', '在涩谷城堡酒店103房看灯笼和圆窗', of(tokyo, Wards.hotel, 2.87, -2.37), 1.25, 'think', '', 6, ['歪一歪头，灯笼就挨着月亮了。', '一边是月光，一边是橘子色的光。', '圆窗、圆灯、圆眼镜，凑够两对了。']),
    act('摆拖鞋', '在涩谷城堡酒店101房把拖鞋摆整齐', of(tokyo, Wards.hotel, -2.64, -.19), 1.1, 'pick', '', 4, ['鞋尖齐了，左边那只还想往外走。', '紫拖鞋排好队，准备登月。', '把鞋口朝着床，明早脚一伸就行。']),
    act('转一圈', '在涩谷路口中央转一圈看大屏', ward('shibuya', 0, -1.8), 1.6, 'turnAround', '', 6, ['转回来，广告里的蛋糕只剩一口了。', '数了五个方向，哪边来着？', '镜片一会儿蓝一会儿粉，最后全绿了。']),
    act('盖站章', '在浅草站门前盖纪念章', ward('asakusa', 0.5, Sites.E - 6.6), 1.5, 'write', 'book', 5, ['雷门的大灯笼，刚好盖在第一页。', '按得太认真，背面也有个浅浅的浅草。', '印泥没干，先举着走一会儿。']),
    act('听海', '在台场湾边听浪', ward('odaiba', 8.8, -5.7), 1.6, 'listenIn', '', 8, ['浪花在木板底下拍了两下手。', '闭上眼，船开得比睁眼时远。', '风停了一小会儿，听见水在咕嘟咕嘟。']),
    act('扭胶囊旅馆', '在秋叶原的扭蛋机前拼迷你胶囊旅馆', of(tokyo, Wards.capsules, -1.45, .6), 1.35, 'hug', 'capsule', 8, ['上下两铺，下铺住进了一粒米。', '半个蛋壳做屋顶，另半个做澡堂。', '枕头比指甲还小，居然也有枕套。']),
    act('招出租车', '在银座路边招呼出租车', of(tokyo, Wards.taxi, .48, .69), 1.4, 'wave', '', 5, ['后门自己开了，伸出去的手改成了打招呼。', '司机问去哪儿，你指了指对面的面包店。', '车窗降下来，先听到半句棒球解说。']),
    { say: '抽一支签', does: '在浅草寺抽签', at: ward('asakusa', -4.4, -10.7), from: 1.7, pose: 'read', item: 'letter', secs: 7, told: ['大吉：想做的事，今天就开始。', '中吉：慢一点走，会遇到好事。', '小吉：丢了的东西在外套口袋里。', '吉：有人正在惦记你。', '末吉：多喝水，早点睡。', '凶：把签系在架子上，坏运气就留在这里了。'] },
    { say: '上炷香', does: '在浅草寺的香炉前上香', at: ward('asakusa', 0.7, -9.2), from: 1.6, pose: 'pray', secs: 6, told: ['把烟往头上拨一拨，听说会变聪明。', '香味绕着袖子转了一圈。'] },
    eat('买鲷鱼烧', '在仲见世吃鲷鱼烧', of(tokyo, Wards.taiyaki, 0, 1.25), 1.2, 'taiyaki', ['红豆馅的，尾巴也塞满了！', '奶油馅，烫嘴！', '店主多送了一片脆边。']),
    { say: '扭一个扭蛋', does: '在秋叶原扭扭蛋', at: of(tokyo, Wards.capsules, 0, 0.4), from: 2, pose: 'hug', item: 'capsule', secs: 6, told: ['扭到了一只戴帽子的柴犬！', '扭到了迷你雷门灯笼！', '扭到了会发光的寿司！', '又是柴犬……不过是坐着的那款。', '隐藏款！金色的招财猫！', '扭到了一把小小的椅子，坐不下去。'] },
    { say: '摸摸八公', does: '在涩谷摸忠犬八公的头', at: Wards.dog.slice(0, 2), from: 1.9, pose: 'pick', secs: 5, told: ['铜做的鼻子被大家摸得亮亮的。', '它还在等。你陪它等了一会儿。'] },
    { say: '抓娃娃', does: '在秋叶原的游戏厅抓娃娃', at: of(tokyo, Wards.games, 0.5, 1.5), from: 1.5, pose: 'write', secs: 6, told: ['差一点点！爪子松开了。', '抓到了！一只圆滚滚的海豹。', '勾住了标签……掉了。', '抓到了！抱枕那么大的猫。', '店员悄悄帮你把娃娃挪近了一点。'] },
    eat('买可丽饼', '在竹下通吃可丽饼', of(tokyo, Wards.lane, 2.35, 1.6), 1.7, 'crepe', ['草莓加卡仕达，奶油沾到鼻子上了。', '薄薄的饼皮，还是热的。']),
    eat('买棉花糖', '在竹下通吃彩虹棉花糖', of(tokyo, Wards.lane, -2.35, 1.6), 1.7, 'floss', ['比脸还大，一口就化了。', '粉的是草莓味，蓝的……也是草莓味。']),
    { say: '拍手许愿', does: '在明治神宫许愿', at: of(tokyo, Wards.shrine, 0, 1.2), from: 2, pose: 'pray', secs: 6, told: ['两拜，两拍手，一拜。愿望不能说出来。', '风从林子里吹过来，像是听见了。'] },
    { say: '和熊猫打招呼', does: '在上野动物园门口和熊猫打招呼', at: of(tokyo, Wards.zoo, 1.7, 1.15), from: 1.7, pose: 'wave', secs: 5, told: ['熊猫看了你一眼，继续啃竹子。', '它好像挥了挥手，也可能是挠痒。'] },
    eat('试吃', '在阿美横丁试吃坚果', of(tokyo, Wards.market, 0.71, 0.6), 1.2, 'nuts', ['老板抓了一大把塞给你：“吃嘛吃嘛！”', '焦糖核桃，停不下来。']),
    { say: '敲敲侦探社的门', does: '在毛利侦探事务所门口', at: of(tokyo, Wards.office, 1.35, 1.6), from: 1.2, pose: 'wave', secs: 4, told: ['楼上传来呼噜声……名侦探又睡着了。', '“委托请上二楼！咖啡请在一楼！”', '有个戴眼镜的小孩从窗口探头看了看你。'] },
    { say: '在镜头前挥手', does: '在台场电视台的直播镜头前挥手', at: of(tokyo, Wards.studio, 0, 3), from: 1.8, pose: 'wave', secs: 5, told: ['大屏幕上出现了一个圆圆的爆炸头！', '主持人念道：“今天的观众睡衣很好看。”'] }
  ],
  kyoto: require('./page/kyoto_spots').uses(),
  bamboo: [
    eat('买个包子', '在包子铺门口吃热包子', of(bamboo, Valley.bao, 0, 1.2), 1.7, 'baozi', ['猪肉大葱，一口汤汁。', '豆沙的！甜的。', '笼屉一掀，眼镜全白了。']),
    eat('买糖画', '在糖画摊前吃糖画', of(bamboo, Valley.sugar, 0, 0.6), 1.6, 'sugar', ['转盘停在了龙上！最大的那个！', '转到了小兔子，耳朵先咬哪只？', '转到了蝴蝶，薄得能透光。']),
    { say: '练功', does: '在武馆的院子里练功夫', at: of(bamboo, Valley.hall, -2.95, 1.75), from: 1.7, pose: 'kungfu', secs: 9, told: ['嘿！哈！木人桩转回来打了你一下。', '师父点了点头。大概是在打瞌睡。', '今天的份练完了，可以吃包子了。'] },
    { say: '练功', does: '在武馆的院子里练功夫', at: of(bamboo, Valley.hall, 2.6, 1.5), from: 1.5, pose: 'kungfu', secs: 9, told: ['站稳，出拳，收！', '木桩纹丝不动，手有点疼。'] },
    act('敲大鼓', '在武馆敲大鼓', of(bamboo, Valley.hall, 2.35, -2.1), 2.2, 'hang', '', 5, ['咚——！整个山谷都回了一声。', '咚、咚、咚。屋檐上的鸟全飞了。']),
    act('喂熊猫', '在竹林里喂大胖熊猫', [-9.1, -5.2], 2.4, 'pick', '', 7, ['它接过竹子，看都没看你一眼。', '咔嚓。咔嚓。它往旁边挪了挪，给你让了个位置。', '它把啃剩的那半根递给了你。']),
    act('上炷香', '在山顶的道观前上香', [0, -15.9], 1.9, 'pray', '', 7, ['青烟直直地往上走。', '钟声从很远的地方传来。', '风停了一下，什么也没说。']),
    act('喝口山泉', '在水车旁边喝山泉水', [13.9, 1.6], 2.4, 'tea', 'cup', 6, ['冰得牙疼，甜。', '水车转一圈，刚好喝一口。'])
  ],
  sponge: [
    eat('买冰淇淋', '在冰淇淋车旁边吃冰淇淋', [8.4, 17.9], 2, 'cone', ['海盐味的，当然了。', '三个球！第三个有点歪。', '在海底居然不会化。']),
    act('抓水母', '在水母田里抓水母', [2, -17], 3.4, 'net', 'net', 9, ['抓到一只！嗡——它放了一点点电。', '挥空了，水母还转过身看了你一眼。', '抓到又放走，它绕着你转了三圈。']),
    act('敲菠萝屋的门', '在菠萝屋门口敲门', [9, -3.2], 1.5, 'wave', '', 4, ['里面传来：“我准备好了！我准备好了！”', '“喵。”……是蜗牛应的门。', '没人。门口贴着“上班去了”。']),
    act('敲石像屋的门', '在章鱼哥的石像屋门口敲门', [0, -5.2], 1.6, 'wave', '', 4, ['单簧管停了一下，又接着吹。', '“不在！”声音听着就很不耐烦。', '窗户开了，又关上了。']),
    act('敲敲大石头', '在派大星的石头旁边', [-9.5, -4], 2, 'pick', '', 4, ['石头底下传来呼噜声。', '石头掀开一条缝：“是晚饭吗？”', '敲了三下，里面也回了三下。']),
    act('看看海之霸的菜单', '在海之霸门口看菜单', [-11.5, 8.2], 1.7, 'think', '', 5, ['今日特价：昨天的特价。', '老板在猫眼后面激动地看着你。', '闻起来……还是去对面吃汉堡吧。']),
    act('堆沙堡', '在海边堆沙堡', [3, 14.9], 1.8, 'pick', 'shell', 8, ['又加高了一层塔！', '插上一片贝壳当大门。', '城墙塌了一角，补好了。']),
    // the city
    eat('来一杯圣代', '在比奇堡市的花生派对船吃大圣代', town('goober', 0, 1.7), 1.9, 'parfait', ['三倍花生酱，双倍樱桃！', '船长花生人向你敬了个礼。', '吃到第三口，脑袋冻得嗡嗡响。']),
    act('买电影票', '在比奇堡市的珊瑚礁影院买票', town('cinema', 0, 2.1), 1.8, 'peer', '', 6, ['今晚放《美人鱼战士大战脏泡泡》，坐第一排！', '票卖完了。前面那条鱼一个人买了八张。', '爆米花是海带味的。']),
    act('逛超市', '在比奇堡市的超市挑东西', town('mart', 0.9, 2.0), 1.9, 'pick', '', 6, ['海带罐头买二送三。', '推车的一个轮子总往左拐。', '拿了一罐没有标签的，是个惊喜。']),
    act('试试方裤子', '在比奇堡市的裁缝店试方裤子', town('tailor', 0, 1.9), 1.8, 'hug', '', 6, ['很方。非常方。', '镜子里的人看起来准备好上班了。', '裁缝说这条在本店卖得最好，已经卖了一条。']),
    act('推开硬汉酒馆的门', '在比奇堡市的硬汉酒馆门口', town('spitoon', 0, 2.0), 1.8, 'wave', '', 6, ['“你有多硬？”——“我早饭吃了一碗钉子。”——“没加牛奶？……请进。”', '门口的大块头看了看你的星星睡衣，笑到让开了路。', '里面在比赛掰手腕，赢的是一只海马。']),
    act('往水池里扔硬币', '在比奇堡市政厅前的海马铜像边许愿', town('statue', 0, 1.1), 1.8, 'pray', '', 5, ['扑通。愿望收到了。', '蟹老板的眼睛在池子里眨了一下。', '硬币弹了三下，正好落在海马头上。']),
    act('考驾照', '在比奇堡驾校考船车驾照', fair('school', 0, 2.9), 2.4, 'write', '', 8, ['口试满分！路考……我们改天再说。', '泡芙老师鼓起来了，这应该不是好兆头。', '第一题：红灯要做什么？答：停。对了！']),
    act('敲敲市政厅的门', '在比奇堡市政厅门口', fair('council', 0, 2.9), 1.9, 'wave', '', 5, ['市长正在剪彩，剪的是昨天剪过的那条。', '门上写着：本市人口 538，请勿喂食。']),
    act('走进手套乐园', '在比奇堡的手套乐园门口', town('glove', 0, 1.4), 2.0, 'wave', '', 6, ['大手套也朝你挥了挥手！', '门票是一只左手手套。', '远处的过山车在尖叫，大概是上面的人在尖叫。'])
  ],
  prince: [
    act('给玫瑰浇水', '给小王子的玫瑰浇水', [0, -0.6], 2, 'pour', 'can', 7, ['“慢一点，水珠要挂得好看。”', '她抖了抖叶子，假装没有很高兴。', '“我只有四根刺，你要小心我哦。”']),
    act('通火山', '帮小王子通火山', [-5, -4.8], 2, 'pick', '', 6, ['灰扫干净了，火苗又匀又小。', '顺便可以热一热早饭。']),
    act('通火山', '帮小王子通火山', [-8.2, -5.8], 2, 'pick', '', 6, ['这座是死火山。不过谁说得准呢。', '扫出来一颗亮晶晶的小石子。']),
    act('帮忙点灯', '在B-612帮点灯人点灯', [-5.4, 5.4], 1.6, 'hang', '', 5, ['晚安。', '早安。……晚安。这里一分钟就是一天。', '灯亮了，像又多了一颗星星。']),
    act('往箱子里看', '从洞里看箱子里的绵羊', [5.4, 5.6], 1.6, 'peer', '', 5, ['它睡着了。', '不太大，正好是你想要的那一只。', '好像在嚼什么……希望不是玫瑰。']),
    act('看望远镜', '用小王子的望远镜看星星', [-3.1, 3.9], 1.5, 'peer', '', 7, ['看见一颗星球，上面全是帽子。', '那边有一颗亮着小灯的，是萝卜星。', '数到第四十四颗，忘了从哪颗开始的。']),
    act('打一桶水', '在沙漠的井边打水', [8.8, 8.6], 1.9, 'pour', 'can', 6, ['辘轳吱呀吱呀地唱歌。', '水是甜的，像过节一样。']),
    act('帮忙修飞机', '在沙地上帮飞行员修飞机', [13.4, 12.6], 2.9, 'write', '', 7, ['拧紧了一颗螺丝，又多出来一颗。', '机翼上落满了细沙，擦出一颗星星。'])
  ],
  wars: [
    act('喝一杯蓝牛奶', '在双日星的小酒馆门口喝蓝牛奶', [-5.7, 0.5], 1.6, 'tea', 'cup', 9, ['冰冰的，喝完嘴唇是蓝的。', '乐队又从头吹起了那一首。', '角落里的人把兜帽拉低了一点。']),
    act('挑零件', '在双日星的集市上挑零件', [5, -5], 2.1, 'think', '', 5, ['“这个？这个能飞！大概。”', '买到一颗不知道是什么的螺母。', '摊主非要送你一串干果子。']),
    act('接水', '在双日星的水塔边接水', [-1.5, -2], 2.1, 'pour', 'cup', 5, ['凉的！沙漠里最好的味道。', '水滴了一下，又滴了一下。']),
    act('检查飞船', '在停机坪上检查飞船', [9, 4.5], 4.4, 'write', '', 7, ['引擎咳嗽了两声，安静了。', '擦掉一层沙子，漆还挺新。', '仪表都是绿的，除了那盏红的。']),
    act('摘一颗果子', '在双日星的水汽农场', [-9.5, 9], 3.4, 'pick', 'shell', 5, ['集水器嗡嗡地转，叶子上全是水珠。', '第三排的先熟了。']),
    act('挥一挥光剑', '在双日星的沙地上练光剑', [-1, 7.2], 1.3, 'saber', 'saber', 9, ['嗡——嗡——', '差点削到自己的头发。', '夕阳下的影子特别帅。'])
  ],
  home: [
    act('看书', '在小屋的书架前看书', [9.45, -7.9], 1.4, 'read', 'book', 9, ['夹着一片压干的绣球花。', '是她做过笔记的那本，字圆圆的。', '讲鲸鱼为什么会飞的那一章。']),
    act('画画', '在小山坡的画架前画画', [-8.5, 4.4], 1.8, 'paint', 'brush', 9, ['画了海，蓝色用掉半管。', '画了一只兔子，像土豆。', '添了一笔云。']),
    act('喂兔子', '在兔子窝旁边喂兔子', [-13.4, -2.4], 1.9, 'pick', 'carrot', 7, ['咔嚓咔嚓，三口就没了。', '最小的那只在你鞋上坐下了。']),
    act('浇花', '在院子里浇绣球花', [3.4, -1.4], 1.6, 'pour', 'can', 7, ['水珠滚到叶子边上，停住了。', '绣球花好像更蓝了一点。']),
    act('浇花', '在院子里浇绣球花', [18.3, -0.5], 1.7, 'pour', 'can', 7, ['泥土的味道，真好闻。', '有只蝴蝶被吓飞了，又回来了。']),
    act('帮忙晾衣服', '在院子里帮忙晾衣服', [17, -6], 2, 'hang', 'dress', 6, ['夹子夹歪了，风帮忙扯平了。', '裙子鼓起来，像只水母。']),
    act('钓鱼', '在栈桥尽头钓鱼', [2.5, 21.4], 1.1, 'fish', 'fishing_rod', 14, ['钓上来一条小鳕鱼，放回去了。', '浮标动了一下……是海草。', '什么也没上钩，可是海真好看。']),
    act('捡贝壳', '在沙滩上捡贝壳', [-9.8, 11.6], 1.6, 'pick', 'shell', 5, ['粉色的，贴在耳朵上有海的声音。', '底下住着一只寄居蟹，赶紧放回去。']),
    act('摸摸小猫', '在旧巴士站摸睡着的小猫', [32.9, 3.7], 1.6, 'pick', '', 5, ['呼噜呼噜。', '它翻了个身，把肚皮给你了。'])
  ]
}

{ const A = require('./page/arches'); for (const [key, o, at] of [['tokyo', tokyo, A.tokyo()], ['kyoto', Planet.get('kyoto'), A.kyoto()]]) USES[key].push(...A.USES[key].map(([say, does, x, z, pose, item, secs, told]) => act(say, does, of(o, at, x, z), 1.3, pose, item, secs, told))) } // the bars under the arches, the covered market street
USES.tokyo.push(...require('./page/tokyo_stair').uses(), ...require('./page/tokyo_nooks').uses(Sites, (place, x, z) => of(tokyo, place, x, z)))
USES.tokyo.push(...Corners.uses(Sites, Season, (place, x, z) => of(tokyo, place, x, z))) // the small corners, and what the hour brings to them

USES.tokyo.push(...Wayfind.boards().map((b) => ({ say: '看周边地图', does: `在${Sites.ward(b.ward)}的地图板前看路`, at: of(tokyo, [b.x, b.z, b.yaw], 0, 1.1), from: 1.3, map: true }))) // the town maps: the globe comes up large

for (const u of USES.home) u.at = [u.at[0] - Planet.get('home').mid[0], u.at[1] - Planet.get('home').mid[1]] // (her home's middle is not at the world's own 0, 0)

// The nearest of them within reach, as [how far, which], or null.
function near (o, p, hour = Clock.hour()) { // y: high up in Tokyo only what is there
  let best = null; const high = o.key === 'tokyo' ? p.y : 64
  for (const u of USES[o.key] || []) if (!u.own && (!u.when || u.when(hour)) && Math.abs(high - (u.y || (u.roof ? Lookout.Y : 64))) < 1.7) { const d = Walk.apart(o, p, { x: o.mid[0] + u.at[0], z: o.mid[1] + u.at[1] }); if (d < u.from && (!best || d < best[0])) best = [d, u] }
  return best
}
module.exports = { USES, near }
