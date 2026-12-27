// What there is to do in Kyoto and where: seats, small things to do, and the two homes there (their doors, their beds). Plain
// data for ../seats.js, ../uses.js, ../kyoto_homes.js and doors.js; what it all looks like: kyoto_*.js. A place is told in a
// building's own measure (x to the right, z to its front) or on a district's sheet (kyoto_map.js), and how high above the
// ground there. `own`: only for whoever lives there. Nobody's name is said: whose home it is one learns from them.
'use strict'
const KyotoSpots = (() => {
  const node = typeof module !== 'undefined'; const M = node ? require('./kyoto_map') : window.KyotoMap; const L = node ? require('./kyoto_land') : window.KyotoLand
  const { PI } = Math; const UP = 0.42 // straw mats
  // → { v, f, y }: where on the ball, which way [lx, lz] looks there, how high (absolute)
  const at = (key, x, z, [lx, lz] = [0, 1], y = 0) => {
    const s = M.SITES[key] || { ...M.spot(key, 0, 0, 0), sheet: true }; let v, f
    if (s.sheet) ({ v, f } = M.spot(key, x, z, Math.atan2(lx, lz) * 180 / PI)); else { const l = Math.hypot(x, z); v = l < 1e-6 ? s.v : M.go(s.v, [0, 1, 2].map((i) => (s.right[i] * x + s.f[i] * z) / l), l); f = [0, 1, 2].map((i) => s.right[i] * lx + s.f[i] * lz) }
    return { v, f, y: 64 + (s.h !== undefined && key !== 'eki' ? s.h : L.stand(v)) + y }
  }
  const flat = (q) => { const [x, z] = M.flat(q.v); return { x, z, y: q.y, yaw: M.turn(q.v, q.f) + PI } }
  const place = (key, x, z, look, y) => flat(at(key, x, z, look, y))

  const seat = (key, x, z, look, y, say, does, pose = 'sit', item = '', more = {}) => ({ key, x, z, look, y, say, does, pose, ...(item ? { item } : {}), ...more })
  const use = (key, x, z, from, say, does, pose, item, secs, told, more = {}) => ({ key, x, z, from, say, does, pose, item, secs, told: told.split('|'), ...more })
  const both = [-1, 1]; const all = (list, fn) => list.flatMap(fn)
  const mat = UP + 0.05 // on a cushion on the mats
  const dark = (h) => h >= 17.5 || h < 5

  // ----- the homes -----
  const T = 1.45 // the tea house is drawn so far to the front (kyoto_inside.js)
  const HOMES = {
    shino: { site: 'shino', name: '老町屋', door: { hinge: [3.2, 4.47], wide: 1.32, slide: -1.26 }, inside: [2.5, 3.6], holds: (x, z) => Math.abs(x) < 3.7 && z > -6.1 && z < 4.6, bed: '躺在老町屋后屋的被褥上睡觉' },
    a: { site: 'satsuki', name: '茶铺后面的家', door: { hinge: [2.72, 0.93], wide: 1.12, slide: -1.1 }, inside: [2.1, 0.1], holds: (x, z) => Math.abs(x) < 3.3 && z > -5.1 && z < 0.9, bed: '躺在茶铺后面小房间的被褥上睡觉' }
  }
  const own = (home) => ({ home, own: true }); const guest = (home) => ({ home })

  const SEATS = () => [
    // 月見庵, 冬庵: on cushions at the low tables
    ...all([-1.25, 1.2], (x) => both.map((k) => seat('tsukimi', x, -1.65 + k * 0.62, [0, -k], mat, '坐下吃和果子', '坐在月见庵的榻榻米上吃和果子、喝抹茶', 'floor+tea', 'cup'))),
    ...all([[-1.55, -1.95], [1.35, -2.05], [1.35, -0.85]], ([x, z]) => both.map((k) => seat('toan', x + k * 0.92, z, [-k, 0], mat, '坐下吃汤豆腐', '在冬庵围着小砂锅吃汤豆腐', 'floor+tea', 'noodles'))),
    // 紅葉亭: at the cards laid out between two cushions
    ...both.map((k) => seat('momiji', 0, 0.02 + k * 1.02, [0, -k], 0.14, '坐下玩歌牌', '坐在红叶亭的榻榻米上玩歌牌', 'floor')),
    // the river platforms, the veranda before the garden of stones
    ...all([0, 1, 2, 3], (i) => all(both, (a) => both.map((b) => seat('kamo', -6.12 + 0.45 + b * 0.78, -6.9 + i * 4.6 - a * 0.5, [-b, 0], 0.04, '坐到川床上', '坐在鸭川的川床上听着水声吃晚饭', 'floor+tea', 'cup')))),
    ...[-4.2, -2.9, -1.6, 1.6, 2.9, 4.2].map((x) => seat('hojo', x, 2.5, [0, 1], UP - 0.2, '坐下看石庭', '坐在龙雪院的檐廊上看石庭', 'sit')),
    ...[-3.6, -2.7].map((x) => seat('hojo', x, -0.4, [0, 1], mat, '打坐', '在龙雪院的方丈里打坐', 'floor')),
    // red benches under umbrellas, plain ones
    ...all([['eki', -4.4, 7.6, 60, '站前'], ['kin', 1.6, 12, 180, '金阁寺的池边'], ['kiyo', -12.4, 9.8, 60, '清水寺'], ['ogura', -3.2, 6.9, 180, '岚山'], ['ogura', 5.3, 8.7, -30, '红叶亭的池边']], ([on, x, z, a, name]) => both.map((k) => { const r = a * PI / 180; return seat(on, x + k * 0.45 * Math.cos(r), z - k * 0.45 * Math.sin(r), [Math.sin(r), Math.cos(r)], 0.24, '喝杯抹茶', `坐在${name}的红伞下喝抹茶`, 'sit+tea', 'cup') })),
    ...all([['yuki', -1.95, 4.4, [1, 0], '坐在雪町的长椅上看雪'], ['kamo', 6.2, -6.3, [-1, 0], '坐在鸭川边的长椅上看水'], ['kamo', 6.2, 0, [-1, 0], '坐在鸭川边的长椅上看水'], ['minami', -2.2, 7.4, [0, -1], '坐在四季之树旁边的长椅上']], ([on, x, z, look, does]) => both.map((k) => seat(on, x + k * 0.42 * look[1], z - k * 0.42 * look[0], look, 0.22, '坐到长椅上', does))),
    ...all([-6.2, 6.2], (x) => both.map((k) => ({ ...seat('eki', x + k * 0.42, -3, [0, -1], 0.24, '坐下等车', '坐在京都站的星之新干线站台上') }))), ...all([4.6, 6.4], (x) => [seat('eki', x, 3.35, [0, -1], 0.24, '坐下歇会儿', '坐在京都站的大厅里')]),
    // the shops
    seat('akane', -1.2, -2.25, [0, 1], mat, '画一把伞', '坐在和伞铺的工作台前给油纸伞画花', 'floor+write', 'brush'), seat('shizuku', 1.65, 0.42, [0, 1], 0.24, '写一封信', '坐在香与纸的小店里用毛笔写信', 'sit+write', 'brush'),
    ...[-2.6, -1.3, 1.3].map((x) => seat('tsubaki', x, -1.5, [0, -1], 0.36, '坐到池边泡脚', '坐在山茶汤的池边泡着脚看墙上的山', 'sit')), seat('tsubaki', 1.35, 1.4, [0, -1], 0.24, '泡完歇会儿', '坐在山茶汤的长凳上吹风', 'sit'),
    ...all([[-1.72, 1.05], [-1.55, 2.35]], ([x, z]) => both.map((k) => seat('satsuki', x + k * 0.62, z + T, [-k, 0], 0.33, '坐下翻旧书', '坐在茶与旧书的铺子里喝焙茶、翻旧书', 'sit+read', 'book'))),
    ...both.map((k) => seat('mise4', 0.72 + k * 0.28, 2.1, [0, 1], 0.22, '坐下歇会儿', '坐在つきみ通り钱汤门口的长凳上看人来人往', 'sit')),
    // ----- at home -----
    seat('shino', -0.3, -3.72, [0, 1], UP + 0.09, '躺下睡觉', HOMES.shino.bed, 'sleep', '', own('shino')),
    seat('shino', -2.15, -4.1, [-1, 0], mat, '写作业', '在老町屋后屋的书桌前写作业', 'floor+write', 'pen', own('shino')),
    seat('shino', -1.95, 3.98, [0, -1], UP + 0.24, '织布', '坐在老町屋的织机前织一段腰带', 'sit+piano', '', own('shino')),
    seat('shino', 0.2, 2.02, [0, 1], mat, '坐进被炉', '坐在老町屋的被炉边吃橘子', 'floor+tea', 'orange', guest('shino')), seat('shino', 1, 2.75, [-1, 0], mat, '坐进被炉', '坐在老町屋的被炉边吃橘子', 'floor+tea', 'orange', guest('shino')),
    ...[-1.7, -0.9].map((x) => seat('shino', x, -1.5, [0, 1], UP - 0.2, '坐到檐廊上', '坐在老町屋的檐廊上看小庭院', 'sit', '', guest('shino'))),
    seat('satsuki', -2.35, -4.38 + T, [0, 1], UP + 0.09, '躺下睡觉', HOMES.a.bed, 'sleep', '', own('a')),
    seat('satsuki', -0.25, -5.37 + T, [0, -1], mat, '坐到矮桌前', '在茶铺后面小房间的矮桌前记账、写信', 'floor+write', 'pen', own('a')),
    seat('satsuki', -0.9, -2.8 + T, [0, 1], mat, '坐下吃晚饭', '在茶铺后面的客厅里吃晚饭', 'floor+tea', 'noodles', own('a')),
    seat('satsuki', 0, -2.1 + T, [-1, 0], mat, '坐下看电视', '在茶铺后面的客厅里看电视', 'floor', '', guest('a')), seat('satsuki', -0.9, -1.4 + T, [0, -1], mat, '坐到矮桌边', '在茶铺后面客厅的矮桌边喝茶', 'floor+tea', 'cup', guest('a'))
  ]

  const USES = () => [
    // the temple on the slope and its spring
    use('kiyo', -3.9, 2.9, 1.5, '抽一支签', '在清水寺抽签', 'jingle', '', 6, '大吉。“失物会自己走回来。”|末吉。“走慢一点，风景正好。”|小吉。“想说的话，春天说最合适。”|凶。……系在架子上就算还给风了。|中吉。“同行的人很好。”'),
    use('kiyo', -5, 4.2, 1.5, '把签系上', '在清水寺把签纸系到架子上', 'hang', '', 6, '系了一个蝴蝶结，在一排里最好认。|风一吹，整架的签都在小声说话。|凶签留在这里，人往前走。'),
    use('inari', 3.3, -5.4, 1.5, '抽狐狸签', '在稻荷大社抽狐狸签', 'jingle', '', 6, '签文卷在小白狐嘴里：吉。|“油豆腐分一半给别人，运气加倍。”|大吉！狐狸看起来有点得意。'),
    use('kiyo', -5.4, 7.4, 1.5, '写绘马', '在清水寺写绘马', 'write', 'pen', 9, '写好了，挂在别人的愿望旁边。|隔壁那块写着：“希望猫长命百岁。”|想了很久，只写了四个字：平安就好。'),
    use('inari', -3.2, -6.4, 1.5, '画狐狸绘马', '在稻荷大社给狐狸绘马画脸', 'paint', 'pen', 9, '画了一只笑眯眯的，和旁边那只瞪眼的挂在一起。|眉毛画高了，看起来很吃惊。|这里的绘马只有一张空白的狐狸脸，每个人都画得不一样。'),
    use('kiyo', -11.2, 5.3, 1.5, '闭眼走过去', '在清水寺闭着眼睛从一块石头走向另一块', 'think', '', 7, '睁开眼，石头就在脚尖前。|走歪了三步，撞到了告示牌。|旁边有人小声说“左边一点”，这也算数的。'),
    use('kiyo', 11.6, -1.5, 1.9, '接一口泉水', '在音羽瀑布接泉水喝', 'fish', 'can', 7, '三道水，只能选一道。选了中间的。|凉得牙齿一跳。|听说三道都喝就太贪心了，所以只喝了两口。'),
    use('kiyo', -5.2, 1, 1.5, '上一炷香', '在清水寺上了一炷香', 'pray', '', 6, '烟往舞台那边飘过去了。|香灰里插满了别人的愿望。|闭上眼，只听见底下的樱花林在响。'),
    use('kiyo', 3, -4.2, 2.2, '从舞台上往下看', '在清水舞台上望整座京都', 'peer', '', 8, '樱花从脚底下一直铺到塔那边。|四个季节在一个球上，边界那里花瓣和雪混着飘。|风从舞台底下吹上来，带着一点香火味。'),
    // the shrine of the foxes
    use('inari', 0, -6.6, 1.6, '摇铃参拜', '在稻荷大社摇铃参拜', 'pray', '', 7, '当啷啷。两拜，两拍手，一拜。|铃绳上的结被很多双手磨得发亮。|石狐狸叼着钥匙，好像眨了一下眼。'),
    ...both.map((k) => use('inari', -4.8 + k * 1.1, 14.45, 1.1, '抱一抱石头', '在稻荷大社的深处抱起那块占卜轻重的石头', 'hug', '', 7, '比想的轻！愿望会实现的。|比想的重……再练练。|先想好它有多重，再抱。猜得刚刚好。')),
    use('inari', 6.6, 4, 1.8, '数鸟居', '在千本鸟居里数鸟居', 'peer', '', 7, '数到四十七，忘了，重新数。|从背面看，每一根柱子上都有字。|朱红色一扇接一扇，像翻一本很长的书。'),
    // stones, gold, bamboo
    use('hojo', 4.6, 3.35, 1.5, '耙沙', '在龙雪院拿木耙给石庭耙出水纹', 'pour', 'iron_shovel', 12, '一圈一圈，绕着石头画水纹。|直线最难。走到头才知道歪没歪。|耙完回头看，自己的脚印也得耙掉。'),
    use('hojo', -0.2, 2.9, 1.4, '数石头', '在龙雪院数石庭的石头', 'think', '', 7, '数到十四。换个地方数，还是十四。|第十五块总藏在别的石头后面。|白沙是海，石头是岛，苔藓是岛上的森林。'),
    use('kin', 0.6, 8.6, 1.8, '喂锦鲤', '在金阁寺的池边喂锦鲤', 'pour', '', 8, '一把撒下去，水面开出一朵红白的花。|最大的那条金色的，不慌不忙最后才来。|池子里的金阁被鱼尾巴搅碎，又慢慢拼回去。'),
    use('kin', 1.8, 9.4, 1.4, '拍金阁', '在金阁寺的池边和金阁合影', 'selfie', 'phone', 6, '上下两座金阁，中间是我们。|顶上的凤凰也在看镜头。|红叶刚好落在肩膀上，这张最好。'),
    use('take', 3, 1.2, 1.8, '听竹子', '在岚山的竹林小径听竹子响', 'listenIn', '', 8, '风从最高的地方开始，慢慢走下来。|竹竿碰竹竿，咚，像很远的木鱼。|光是绿的，衣服也是绿的。'),
    use('momiji', 0, 3.6, 1.7, '看瀑布', '在红叶亭的外廊上看瀑布和红叶', 'peer', '', 8, '水声把说话声都盖住了，刚好可以什么都不说。|一片红叶从崖顶出发，绕了三圈才落到水面。|脚下的木架吱呀了一声，听说它这样站了很多年。'),
    use('ogura', 0, -1, 1.6, '在桥上看红叶', '在渡月桥上看红叶', 'peer', '', 8, '山是红的，水里那座山也是红的。|月亮过桥的时候，大概也是这么慢。|一片叶子跟着水漂到桥那头去了。'),
    // the river
    use('kamo', 0.2, 9.8, 1.2, '蹲在飞石上看水', '在鸭川的乌龟飞石上看水', 'pick', '', 8, '水从脚边绕过去，凉凉的。|一只白鹭站在下游，谁也不理。|乌龟、千鸟、小船——下一块踩哪只？'),
    use('kamo', 5, -2.2, 1.6, '放一盏灯', '在鸭川边放了一盏河灯', 'pray', '', 9, '灯晃了两下，稳住了，慢慢往下游去。|纸上写了名字，字被烛光照得透亮。|和别人的灯挤在一起，后来就分不清了。', { when: dark }),
    // the tree of the four seasons and the bell on the far side
    use('minami', 0, -8, 1.6, '敲钟', '在四季之树背后敲响大梵钟', 'hang', '', 7, '咚——……余音绕着整个小星球走了一圈。|撞木比想的重，声音比想的软。|钟声停下来以后，雪才接着落。'),
    use('minami', 0, 4.6, 1.8, '绕着四季之树走', '在四季之树下走了一圈', 'turnAround', '', 7, '一圈四步：花，叶，红叶，雪。|左手接到花瓣，右手接到雪。|树干摸起来，一面暖一面凉。'),
    // the shops
    use('kimono', 0.9, -1.3, 1.4, '试和服', '在花衣试穿和服', 'turnAround', '', 9, '袖子好长，转一圈会飞起来。|镜子里的人站得比平时直。|挑了藏青底、白樱花的那件。'),
    use('akane', 1.45, -1.2, 1.3, '挑一把扇子', '在和伞铺挑扇子', 'wave', '', 7, '啪地一声打开，是一条金鱼。|扇了扇，有一点竹子的香味。|这把画的是没有画完的月亮，故意的。'),
    use('shizuku', 0.1, -0.1, 1.3, '闻香', '在香与纸的小店闻香', 'tea', '', 8, '第一炉是雨后的松树。|第二炉像很旧的书。|闻香不叫闻，叫“听”。于是听了一会儿。'),
    use('tsubaki', -2.8, 0.75, 1.3, '喝瓶牛奶', '在山茶汤泡完喝冰牛奶', 'tea', 'soda', 8, '一只手叉腰，一口气喝完。|咖啡味的卖完了，水果味的也好。|玻璃瓶外面都是水珠。'),
    use('toan', 1.5, 1.7, 1.3, '看豆腐出锅', '在冬庵看豆腐出锅', 'peer', '', 6, '豆腐在昆布汤里轻轻晃。|“不能让它滚，它会生气。”|热气一下子糊了眼睛。'),
    use('eki', -7.2, 3.25, 1.6, '买驿弁', '在京都站买了一盒驿弁', 'tea', 'sushi', 9, '盖子一掀，四格四个季节。|樱花饭团、鮎鱼、栗子、白萝卜。|绳子绑得太好看，舍不得拆。'),
    use('gion', 2.6, 4.6, 1.6, '看灯笼', '在花见小路看红灯笼', 'think', '', 7, '木屐声从格子窗后面过去了。|一盏一盏亮起来，像有人在数数。|石板路洒了水，灯笼在地上也有一盏。'),
    use('haru', -7.4, 12.6, 1.6, '看酒瓶葫芦', '在二年坂买了一个小葫芦', 'jingle', '', 6, '听说在坡上摔一跤，有它就没事。|葫芦里有一粒小石子，摇起来沙沙的。|店里的人说：“坡要慢慢走，葫芦只是陪你。”'),
    // the covered market street
    use('mise0', 0, 2.4, 1.3, '买年糕', '在つきみ通り的うさぎや挑年糕', 'tea', 'sushi', 9, '豆大福，咬开里面还是温的。|老板娘说粉的是樱花味，绿的是艾草。|一不小心吃了三个。'),
    use('mise1', 0, 2.4, 1.3, '吃可乐饼', '在つきみ通り的肉铺门口吃刚炸好的可乐饼', 'tea', 'burger', 8, '咔嚓。烫，但是停不下来。|“小心烫！”老板已经喊了一百遍。|再要一个，路上吃。'),
    use('mise2', 0, 2.5, 1.3, '看鱼', '在つきみ通り的鱼店看今天的鱼', 'peer', '', 7, '头顶那条大青花鱼好像在笑。|“今天的樱鲷，漂亮吧！”|冰块在灯下亮晶晶的。'),
    use('mise5', 0, 2.4, 1.3, '挑一束花', '在つきみ通り的花店挑花', 'pick', '', 7, '挑了郁金香，店主又塞了一枝满天星。|这一桶刚到，花瓣上还有水。'),
    use('mise8', 0, 2.4, 1.3, '翻旧书', '在つきみ通り的旧书店翻书', 'read', 'book', 9, '书里夹着一张三十年前的电车票。|扉页上写着“送给健太”。不知道健太后来看了没有。'),
    use('mise9', 0, 2.4, 1.3, '玩一会儿玩具', '在つきみ通り的玩具店门口玩剑玉', 'jingle', '', 7, '差一点点！|旁边的小朋友示范了一次，一下就中。|风车一起转起来了。'),
    // ----- the tea house, and at home -----
    use('satsuki', 0.65, 1.75 + T, 1.3, '要一杯焙茶', '在茶与旧书的铺子喝了一杯焙茶', 'tea', 'cup', 8, '茶是刚焙的，满屋子都是香味。|杯子每只都不一样，今天是蓝的。|附赠一张书签，上面写着：不急。'),
    use('satsuki', 0.65, 0.4 + T, 0.9, '泡茶', '在茶与旧书的柜台后面泡茶', 'pour', 'can', 14, '水等到八十度。', own('a')), use('satsuki', -0.6, 0.12 + T, 0.9, '理书架', '在茶与旧书的铺子里整理书架', 'hang', 'book', 16, '把放反的一本转了过来。', own('a')),
    use('satsuki', 2.35, -2 + T, 0.9, '洗杯子', '在茶铺后面的厨房里洗杯子', 'paint', '', 14, '一只一只擦干，倒扣在布上。', own('a')), use('satsuki', 0.75, -1.25 + T, 0.9, '看杯子', '在茶铺后面的客厅看柜子里的杯子', 'peer', '', 6, '三只最旧的排在最前面，用得最多。|有一只缺了口，用金漆补好了。|杯底写着年份，每年一只。', guest('a')),
    use('shino', 2.55, -0.3, 0.9, '看着饭锅', '在老町屋的灶台前看着饭锅', 'pour', '', 18, '盖子轻轻跳，快好了。', own('shino')), use('shino', -1.6, 0.9, 1, '给山茶浇水', '在老町屋的小庭院给山茶浇水', 'pour', 'can', 14, '又落了一朵，整朵整朵地落。', own('shino')),
    use('shino', 0.55, -3, 0.9, '玩剑玉', '在老町屋的后屋练剑玉', 'jingle', '', 16, '连中七下，第八下掉了。', own('shino')), use('shino', -0.1, 0.35, 1, '洗洗手', '在老町屋小庭院的石盆边洗手', 'pick', '', 6, '竹管里的水一滴一滴，像在数时间。|水面上漂着一朵山茶。|勺子放回去的时候，要口朝下。', guest('shino'))
  ]
  let seats, uses; const more = ({ home, own }) => (home ? { home, ...(own ? { own } : {}) } : {})
  // from the planet's middle, as seats.js and uses.js have them
  const S = {
    HOMES, at, place, dark,
    seats: () => (seats || (seats = SEATS().map((q) => { const p = place(q.key, q.x, q.z, q.look, q.y); return { say: q.say, does: q.does, pose: q.pose, ...(q.item ? { item: q.item } : {}), at: [p.x, p.y, p.z], yaw: p.yaw, ...(q.pose === 'sleep' ? { look: p.yaw } : {}), ...more(q) } }))).map((q) => ({ ...q, at: [...q.at] })), // (whoever asks may move them)
    uses: () => (uses || (uses = USES().map((q) => { const p = place(q.key, q.x, q.z); return { say: q.say, does: q.does, at: [p.x, p.z], from: q.from, pose: q.pose, item: q.item, secs: q.secs, told: q.told, ...(q.when ? { when: q.when } : {}), ...more(q) } }))).map((q) => ({ ...q, at: [...q.at] })),
    // of a home: where its house stands [x, z, turned] and a spot in it, for doors.js and ../kyoto_homes.js
    house: (id) => { const s = M.SITES[HOMES[id].site]; const [x, z] = M.flat(s.v); return [x, z, M.turn(s.v, s.f)] },
    on: (id, x, z, look) => place(HOMES[id].site, x, z, look),
    within: (id, v) => { const h = HOMES[id]; const s = M.SITES[h.site]; if (M.dot(v, s.v) < 0.9) return false; const a = Math.acos(Math.min(1, M.dot(v, s.v))); const k = a < 1e-6 ? 0 : a / Math.sin(a) * M.R; return h.holds(M.dot(v, s.right) * k, M.dot(v, s.f) * k) }
  }
  return S
})()
if (typeof module !== 'undefined') module.exports = KyotoSpots; else window.KyotoSpots = KyotoSpots
