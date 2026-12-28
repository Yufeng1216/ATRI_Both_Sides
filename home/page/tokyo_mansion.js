// The tower of flats at the bay in Odaiba: a white frame with glass from floor to ceiling, after those that stand along the real
// shore. Three of its storeys are open: the lobby, the residents' lounge with bar, piano and running machines, and flat 3505, which
// is yours to sleep in; over it, 3605, somebody else lives (tokyo_family.js: chiffon). The lift stands in a core of its own behind the house: on
// every storey one steps out into a small hall, and from there through a door. The lift and the walking are in storeys.js; HIGH, IN, SOLID, SEATS, USES and LIFT are plain numbers, for node too.
/* global Depths */
'use strict'
const Mansion = (() => {
  const Q = Math.PI / 2; const pm = [-1, 1]; const STEP = 2.7; const LEVELS = 7; const LOUNGE = 3; const HOME = 5; const HERS = 6 // which of the levels one sees outside they are
  const HIGH = [0.1, 0.1 + LOUNGE * STEP, 0.1 + HOME * STEP, 0.1 + HERS * STEP]; const IN = [-3.05, 3.05, -4.88, 2.75]; const TALL = 2.46 // under the ceiling
  const LIFT = { x: -2.45, z: -3.85 }; const NAMES = ['1楼 大堂', '20楼 天空会所', '35楼 3505室', '36楼 3605室']
  const BACK = -2.78; const WAY = [-2.03, -1.07] // the wall between the hall and the house, and the way through it
  const CORE = [[-2.54, BACK, 0.51, 0.07], [0.99, BACK, 2.06, 0.07], [1.56, -3.85, 1.52, 1.1]] // that wall on both sides of it, and where there is no hall
  const SHAFT = [-2.47, -3.87, 0.52, 0.53]
  // what one cannot walk through: [x, z, half x, half z]
  const SOLID = [[
    SHAFT, ...CORE, [0.3, -2.02, 1.3, 0.2], [0.3, -2.62, 1.3, 0.14], [2.2, -1.5, 0.6, 0.55], [1.2, 0.95, 1.12, 0.36], [1.2, 1.95, 0.5, 0.24], [-2.45, 0.1, 0.32, 0.66], [-2.45, 1.75, 0.32, 0.66], [2.76, 2.48, 0.2, 0.2], [-1.2, 2.55, 0.62, 0.14]
  ], [
    SHAFT, ...CORE, [-2.62, -2.5, 0.4, 0.22], [-1.7, -1.68, 0.36, 0.05], [-1.36, -1.15, 0.05, 0.5], [-1.36, 0.1, 0.05, 0.12], [-2.2, 0.17, 0.86, 0.05], [-2.68, -0.8, 0.36, 0.76], [-1.72, -1.46, 0.3, 0.18], // the bathroom
    [-2.76, 1.55, 0.3, 1.2], [-1.62, 1.6, 0.27, 0.66], // kitchen
    [1.95, -1.75, 0.82, 1], [0.92, -2.52, 0.2, 0.2], [2.92, -2.52, 0.12, 0.2], [2.22, -0.4, 0.84, 0.05], [-0.25, -2.5, 0.72, 0.25], // bed, wardrobe, screen
    [0.4, 1.35, 0.36, 1], [1.5, 1.35, 0.27, 0.48], [2.62, 2.36, 0.16, 0.16], [2.3, -0.1, 0.62, 0.24], [0.3, 2.56, 0.14, 0.14]
  ], [
    SHAFT, ...CORE, [-2.7, -2.5, 0.32, 0.2], [2.0, -1.72, 0.99, 1.02], [-0.06, -2.5, 0.72, 0.24], [0.83, -2.55, 0.17, 0.17], // shoes, the bed for two, wardrobe, night table
    [-2.78, -1.0, 0.26, 0.52], [-2.24, -1.0, 0.17, 0.17], [-2.74, 1.3, 0.3, 1.12], [-0.6, 1.25, 0.4, 0.4], [1.95, 1.45, 0.4, 0.4], [2.62, 2.3, 0.38, 0.38], [0.75, 2.52, 0.42, 0.2], [2.82, 0.34, 0.2, 0.5], [2.3, 0.34, 0.16, 0.16] // mirror and stool, oven, table, swing, bears, the little piano, her sister's desk and stool
  ]]
  const [L, Y] = [HIGH[1], HIGH[2]]; const T = '台场塔楼公寓'
  const seat = (at, look, say, does, pose = 'sit', item = '') => ({ at, look, say, does, pose, ...(item ? { item } : {}) })
  const SEATS = [
    seat([-2.32, 0.62, 0.9], [1, 0], '坐会儿', `坐在${T}大堂的沙发上`), seat([-2.32, 0.62, 1.7], [1, 0], '坐会儿', `坐在${T}大堂的沙发上`),
    ...[0.55, 1.2, 1.85].map((x) => seat([x, L + 0.6, 1.0], [0, 1], '坐下看海湾', `坐在${T}20楼会所的沙发上看海湾`)),
    seat([1.42, L + 0.66, -1.2], [1, -0.35], '弹钢琴', `在${T}20楼会所弹钢琴`, 'sit+piano'),
    seat([1.62, Y + 0.72, -1.02], [0, 1], '躺下睡觉', `躺在${T}3505室的大床上`, 'sleep'), seat([2.3, Y + 0.72, -1.02], [0, 1], '躺下睡觉', `躺在${T}3505室的大床上`, 'sleep'),
    ...[0.75, 1.35, 1.95].map((z) => seat([0.46, Y + 0.6, z], [1, 0], '坐下看夜景', `坐在${T}3505室的沙发上看整片海湾`)),
    ...[1.3, 1.9].map((z) => seat([-1.14, Y + 0.84, z], [-1, 0], '坐到中岛边', `坐在${T}3505室的厨房中岛边喝茶`, 'sit+tea', 'cup')),
    seat([-2.66, Y + 0.42, -0.62], [0, -1], '坐进浴缸看夜景', `穿着睡衣坐在${T}3505室的空浴缸里看夜景`), seat([2.3, Y + 0.6, 0.42], [0, -1], '坐到电脑前', `坐在${T}3505室的电脑前`, 'sit+write')
  ]
  const use = (floor, at, from, say, does, pose, item, secs, ...told) => ({ floor, at, from, say, does: `在${T}${does}`, pose, item, secs, told })
  const USES = [
    use(0, [1.4, -1.62], 1.3, '和前台打招呼', '大堂和前台打招呼', 'wave', '', 5, '“欢迎回来。”伞已经替你收进伞架了。', '前台递来一张字条：今晚海湾有薄雾。', '他记得你住 3505，也记得你总忘带钥匙。'),
    use(0, [2.86, 0.3], 1.3, '开信箱', '大堂开信箱', 'pick', '', 5, '一张披萨传单，一张明信片。明信片上画着一颗萝卜。', '空的。灰尘排成了一个笑脸。', '水费单。上面的数字小得可爱。'),
    use(0, [2.86, 1.6], 1.3, '取快递', '大堂的快递柜取包裹', 'hug', 'capsule', 6, '咔哒，最下面那格弹开了，正好不用踮脚。', '箱子很大，里面是一只很小的杯子。', '寄件人写的是上个月的你。'),
    use(1, [0.3, -1.75], 1.3, '点一杯苏打', '20楼会所的吧台喝柠檬苏打', 'tea', 'cup', 7, '柠檬片贴在杯壁上，像一轮很小的月亮。', '气泡往上跑，楼也在往上跑。', '吸管一转，冰块把整条海岸线搅碎了。'),
    use(1, [-2.05, 0.1], 1.1, '跑步', '20楼会所的跑步机上跑步', 'kungfu', '', 9, '跑了三公里，窗外的船一步也没动。', '屏幕上说消耗了一个饭团。', '跑着跑着和电车并排了，然后输了。'),
    use(1, [-1.2, 2.4], 1.2, '看海湾', '20楼会所的落地窗前看海湾', 'think', '', 7, '摩天轮在脚下慢慢转，像一枚发光的硬币。', '玻璃上叠着两层灯：城里的，和屋里的。', '有只海鸥从下面飞过去。从下面。'),
    use(1, [-1.15, -2.45], 1.1, '挑本书', '20楼会所的书架前挑书', 'read', 'book', 7, '翻开第一页就夹着别人的书签，上面写着“别剧透”。', '讲灯塔的书，读到第三页，远处真有一座亮了。'),
    use(2, [2.62, 2.36], 1.25, '看望远镜', '3505室用望远镜看夜景', 'peer', '', 8, '找到了向日葵庄，窗台上还晾着那件星星睡衣。', '对准月亮，它也正对准这边。', '晴空塔的灯换成紫色了，数到七又变蓝。', '看见电车拐弯，车厢里有人在打瞌睡。'),
    use(2, [-2.5, 0.9], 1.25, '煮泡面', '3505室的厨房煮泡面', 'tea', 'noodles', 9, '三分钟，刚好够看完一趟电车。', '三十五楼的泡面，好像也没有比较高级。', '打了个蛋，蛋黄圆得像落日。'),
    use(2, [-2.5, 2.1], 1.25, '开冰箱', '3505室打开冰箱找吃的', 'peer', '', 5, '半个布丁，盖子上写着“我的”。', '灯一亮，里面比客厅还像高级餐厅。', '只剩一根黄瓜和一瓶很贵的水。'),
    use(2, [-1.7, -1.25], 1.0, '刷牙', '3505室的洗手台前刷牙', 'tea', 'cup', 6, '镜子起雾了，先画一只猫。', '漱口的时候，海也哗了一声。'),
    use(2, [-0.25, -2.2], 1.2, '挑睡衣', '3505室的衣柜前挑睡衣', 'think', '', 6, '星星的，还是星星的。', '最里面挂着一件西装，跟它点了点头。'),
    use(2, [2.75, 1.3], 1.2, '拉窗帘', '3505室拉开窗帘', 'pick', '', 5, '按一下，窗帘自己走开，东京一点一点漏进来。', '云比床低。', '拉上一半，留一半给月亮。')
  ]

  // ----- drawing -----
  const WHITE = [0xd5dbe2, 0xf5f8fb]; const SLATE = [0x2b3444, 0x465266]; const STEEL = 0x9aa8b6; const OAK = [0x9a7350, 0xc79c70]; const WALNUT = [0x4c3527, 0x7a563c]; const STONE = [0x8d949f, 0xc9ced6]; const LINEN = [0xcfd2d8, 0xf1f1ee]; const BRASS = 0xc9a468; const WARM = 0xffe3b0; const COOL = 0xe8f4ff; const LEAF = [0x3f6f55, 0x86b08a]
  const row = (n, fn) => { for (let i = 0; i < n; i++) fn(i - (n - 1) / 2, i) }
  const room = (f, fn) => f.as('room', fn); const lit = (f, ...b) => f.as('glow', () => f.box(...b)); const small = (f, fn) => f.as('small', fn)
  const cushion = (f, w, h, d, c, x, y, z, ...t) => f.soft(w, h, d, Math.min(w, h, d) * 0.4, c, x, y, z, ...t)
  function plant (f, x, y, z, s = 1, k = 0) { f.rod(0.17 * s, 0.12 * s, 0.34 * s, STONE, x, y + 0.17 * s, z); for (let i = 0; i < 9; i++) f.at(x, y + 0.34 * s, z, i * 2.4 + k, () => f.turn(0, 0, 0, 0.35 + (i % 3) * 0.24, 0, 0, () => f.egg(0.075 * s, 0.34 * s, 0.02 * s, LEAF, 0, 0.32 * s, 0))) }
  function books (f, w, y, x, z, seed) { let a = -w / 2 + 0.04; for (let i = 0; a < w / 2 - 0.05; i++) { const t = 0.03 + ((i * 7 + seed) % 4) * 0.009; const h = 0.19 + ((i * 5 + seed) % 5) * 0.016; if ((i + seed) % 9 !== 7) f.box(t, h, 0.15, [0x2f4257, 0xb9a98c, 0x7c8b9c, 0xe6e2d8, 0x8a4a3c, 0x4d6a63][(i * 3 + seed) % 6], x + a + t / 2, y + h / 2, z); a += t + 0.006 } }
  function pendant (f, x, top, z, long, r = 0.11) { small(f, () => f.rod(0.008, 0.008, long, STEEL, x, top - long / 2, z)); f.rod(r * 0.35, r, r * 0.9, SLATE, x, top - long - r * 0.4, z); f.as('glow', () => f.ball(r * 0.55, WARM, x, top - long - r * 0.85, z)) }
  const label = (f, t, x, y, z, w, h, fg = '#f4f7fa', bg = null, more = {}) => f.sign({ t, at: [x, y, z], w, h, bg, fg, dim: true, ...more })

  function lift (f, n, y, shaft = LIFT) { // a cabin in brushed steel; it opens to +x, and its doors and the number over them are alive (lift_ride.js)
    f.at(shaft.x, y, shaft.z, () => room(f, () => {
      f.box(0.05, TALL, 1.0, SLATE, -0.47, TALL / 2, 0); for (const s of pm) f.box(0.94, TALL, 0.05, SLATE, 0, TALL / 2, s * 0.49).box(0.06, TALL, 0.18, STONE, 0.47, TALL / 2, s * 0.41); f.box(0.06, TALL - 2.05, 0.64, STONE, 0.47, (TALL + 2.05) / 2, 0)
      f.box(0.88, 0.02, 0.94, 0x59616e, 0, 0.012, 0).box(0.88, 0.03, 0.94, LINEN, 0, 2.3, 0); lit(f, 0.6, 0.02, 0.6, COOL, 0, 2.28, 0)
      for (const [a, w] of [[0, 0.88], [Q, 0.94], [2 * Q, 0.88]]) f.at(0, 0, 0, a, () => { f.box(w, 1.3, 0.012, [0xb9c6d2, 0xf0f6fa], 0, 1.55, -0.435).box(w, 0.8, 0.014, WALNUT, 0, 0.42, -0.435); f.box(w - 0.1, 0.03, 0.03, STEEL, 0, 0.88, -0.41) })
      f.at(0.505, 0, 0, Q, () => { f.box(0.76, 0.05, 0.03, BRASS, 0, 2.08, 0); for (const s of pm) f.box(0.05, 2.08, 0.03, BRASS, s * 0.355, 1.04, 0); f.box(0.09, 0.2, 0.02, STEEL, 0.46, 1.1, -0.01); lit(f, 0.035, 0.035, 0.02, WARM, 0.46, 1.13, 0.004) })
    }))
  }

  // a wall across the back with the way through it, from -w to w
  const way = (y) => (y < 1 ? [-2.36, -0.74] : WAY) // (down in the lobby it is an open archway)
  const behind = (f, y, h, deep, c, z, w) => { const WAY = way(y); if (w) f.box(WAY[0] + w, h, deep, c, (WAY[0] - w) / 2, y + h / 2, z).box(w - WAY[1], h, deep, c, (WAY[1] + w) / 2, y + h / 2, z); f.box(WAY[1] - WAY[0], h - 2.12, deep, c, (WAY[0] + WAY[1]) / 2, y + (h + 2.12) / 2, z) }

  // The hall before the lift, x from -3.0 to 0.04, z from -4.88 to -2.86. Each storey has one of its own kind.
  const HALL = [[STONE, [0xb9bec7, 0xdde1e6], BRASS], [WALNUT, OAK, BRASS], [[0x24344c, 0x46608a], [0x5a6472, 0x8a96a6], BRASS], [[0xa87888, 0xc898a4], [0xa88488, 0xc09ca0], 0xb87890]]
  function hall (f, n) {
    const y = HIGH[n]; const WAY = way(y); const [wall, floor, trim] = HALL[n]; const [x0, x1, z0, z1] = [-3.0, 0.04, -4.88, -2.86]; const [w, d, x, z] = [x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2]
    room(f, () => {
      f.box(w + 0.1, 0.08, d + 0.24, floor, x, y - 0.04, z + 0.05).box(w + 0.1, 0.06, d + 0.1, LINEN, x, y + TALL + 0.03, z); f.box(w, TALL, 0.06, wall, x, y + TALL / 2, z0 - 0.02); for (const [u, k] of [[x0, -1], [x1, 1]]) f.box(0.06, TALL, d, wall, u + k * 0.02, y + TALL / 2, z); behind(f, y, TALL, 0.05, wall, z1 + 0.015, 0); f.box(WAY[0] - x0, TALL, 0.05, wall, (WAY[0] + x0) / 2, y + TALL / 2, z1 + 0.015).box(x1 - WAY[1], TALL, 0.05, wall, (WAY[1] + x1) / 2, y + TALL / 2, z1 + 0.015)
      for (const s of [WAY[0] - 0.03, WAY[1] + 0.03]) f.box(0.07, 2.16, 0.2, trim, s, y + 1.08, BACK); f.box(WAY[1] - WAY[0] + 0.2, 0.08, 0.2, trim, (WAY[0] + WAY[1]) / 2, y + 2.16, BACK); lit(f, 0.7, 0.02, 0.05, WARM, (WAY[0] + WAY[1]) / 2, y + 2.24, BACK - 0.1); lit(f, 1.5, 0.02, 0.08, n === 3 ? 0xffe0ea : COOL, -1.0, y + TALL - 0.01, z); small(f, () => row(7, (a) => f.box(w, 0.004, 0.006, 0x8a929c, x, y + 0.002, z + a * 0.3)))
      f.box(0.02, 0.09, d, trim, x1 - 0.02, y + 0.05, z); f.box(w, 0.09, 0.02, trim, x, y + 0.05, z0 + 0.02)
      if (n === 0) { f.sign({ t: 'BAY TERRACE', at: [-0.9, y + 1.6, z0 + 0.03], w: 1.3, h: 0.17, bg: null, fg: '#5b4a30', dim: true, dots: 150 }); plant(f, -0.28, y, z0 + 0.32, 1.05, 2) }
      if (n === 1) { f.at(-0.95, y, z0 + 0.04, () => { f.box(1.2, 0.72, 0.03, BRASS, 0, 1.5, 0).box(1.12, 0.64, 0.02, [0x1f3f66, 0xf0a878], 0, 1.5, 0.012); f.ball(0.07, 0xfff0c8, 0.25, 1.55, 0.02); for (let i = 0; i < 9; i++) f.box(0.07, 0.1 + 0.07 * (i * 5 % 4), 0.01, 0x16243c, -0.48 + i * 0.12, 1.24, 0.03) }); plant(f, -0.28, y, z0 + 0.32, 1.1, 1) }
      if (n === 2) { // before yours: the sea at night; a chart, a lamp off a ship, an umbrella stand
        f.at(-0.95, y, z0 + 0.03, () => { f.box(1.16, 0.8, 0.03, BRASS, 0, 1.5, 0).box(1.08, 0.72, 0.02, [0x16305a, 0x3a6a9a], 0, 1.5, 0.012); small(f, () => { for (let i = 0; i < 6; i++) f.box(1.04, 0.004, 0.004, 0x8ab4d8, 0, 1.2 + i * 0.12, 0.026).box(0.004, 0.7, 0.004, 0x8ab4d8, -0.45 + i * 0.18, 1.5, 0.026) }); f.egg(0.2, 0.08, 0.012, 0xe8d8a8, -0.2, 1.42, 0.03).egg(0.12, 0.05, 0.012, 0xe8d8a8, 0.26, 1.62, 0.03); f.star(0.06, 0xf2c83a, 0.36, 1.3, 0.035) })
        f.at(-0.3, y, z0 + 0.3, () => { f.rod(0.13, 0.11, 0.5, SLATE, 0, 0.25, 0); for (const [a, c] of [[-0.04, 0x3f7ac0], [0.05, 0xf2c83a]]) { f.rod(0.03, 0.05, 0.62, c, a, 0.52, 0, 0, 0, a * 2); f.tube([[a, 0.84, 0], [a, 0.92, 0], [a + 0.06, 0.92, 0]], 0.012, WALNUT) } }); f.box(1.0, 0.012, 0.56, [0x2a3f60, 0x4a688f], -1.55, y + 0.008, z1 - 0.34); f.sign({ t: 'WELCOME', at: [-1.55, y + 0.016, z1 - 0.34], rx: -Q, ry: 0, w: 0.72, h: 0.2, bg: null, fg: '#f2dca0', dim: true, dots: 150 })
      }
      if (n === 3) { // before hers: rose stripes, a shelf with a cake that nobody may eat, a mat like a slice of strawberry
        for (let i = 0; i < 9; i++) f.box(0.16, TALL - 0.1, 0.012, [0xb87c90, 0xd8a0b0], x0 + 1.25 + i * 0.32 - 0.6, y + TALL / 2, z0 + 0.02); f.at(-0.95, y, z0 + 0.14, () => { f.box(0.9, 0.04, 0.24, 0xffffff, 0, 1.12, 0); for (const s of pm) f.tube([[s * 0.36, 1.1, 0.08], [s * 0.36, 1.0, 0], [s * 0.3, 0.98, -0.06]], 0.014, 0xe8a0b8); f.rod(0.14, 0.14, 0.02, 0xffffff, 0, 1.16, 0); f.rod(0.11, 0.11, 0.1, [0xf0c070, 0xffe4a8], 0, 1.22, 0); f.rod(0.115, 0.115, 0.03, 0xffffff, 0, 1.28, 0); f.ball(0.032, [0xd8263c, 0xff6a70], 0, 1.32, 0); for (const s of pm) { f.rod(0.05, 0.04, 0.1, [0xa8d8c8, 0xe0f8ec], s * 0.3, 1.19, 0); for (let i = 0; i < 4; i++) f.ball(0.028, i % 2 ? 0xffb8cc : 0xffffff, s * 0.3 + 0.03 * Math.cos(i * 1.6), 1.27, 0.03 * Math.sin(i * 1.6)) } })
        f.egg(0.46, 0.008, 0.3, [0xe84a62, 0xff8a98], -1.55, y + 0.012, z1 - 0.36); small(f, () => { for (let i = 0; i < 14; i++) f.egg(0.018, 0.006, 0.028, 0xffe9a0, -1.55 + 0.34 * Math.cos(i * 2.4) * Math.sqrt(i / 14), y + 0.02, z1 - 0.36 + 0.21 * Math.sin(i * 2.4) * Math.sqrt(i / 14)) }); plant(f, -0.28, y, z0 + 0.32, 0.9, 1); for (let i = 0; i < 7; i++) f.ball(0.035, i % 2 ? 0xffa8c0 : 0xffffff, -0.28 + 0.13 * Math.cos(i * 0.9), y + 0.55 + 0.05 * (i % 3), z0 + 0.32 + 0.13 * Math.sin(i * 0.9))
      }
    }); lift(f, n, y)
  }

  // the shell of an open storey: floor, ceiling, back wall; the other sides are glass
  function shell (f, y, floor, wall, planks = 0) {
    room(f, () => {
      f.box(6.12, 0.08, 5.52, floor, 0, y - 0.04, 0); f.box(6.12, 0.06, 5.52, LINEN, 0, y + TALL + 0.03, 0); behind(f, y, TALL, 0.08, wall, -2.76, 3.05)
      small(f, () => { if (planks) row(planks, (a) => f.box(6.08, 0.004, 0.008, 0x7d5a3c, 0, y + 0.002, a * 5.5 / planks)); else { row(6, (a) => f.box(0.008, 0.004, 5.5, 0x9aa1ab, a * 1.02, y + 0.002, 0)); row(5, (a) => f.box(6.08, 0.004, 0.008, 0x9aa1ab, 0, y + 0.002, a * 1.02)) } })
      f.box(0.96, 0.1, 0.02, SLATE, -2.54, y + 0.05, -2.71).box(4.08, 0.1, 0.02, SLATE, 0.99, y + 0.05, -2.71); for (const s of pm) lit(f, 0.05, 0.02, 5.2, WARM, s * 2.86, y + TALL - 0.02, 0)
      row(3, (a) => row(2, (b) => { f.as('glow', () => f.rod(0.07, 0.07, 0.015, COOL, a * 1.7 + 0.4, y + TALL - 0.008, b * 2.4)); f.ring(0.08, 0.012, STEEL, a * 1.7 + 0.4, y + TALL - 0.01, b * 2.4, Q) }))
    })
  }

  function lobby (f) {
    const y = HIGH[0]; shell(f, y, [0xb9bec7, 0xdde1e6], STONE); hall(f, 0)
    room(f, () => {
      f.at(0.9, y, -2.7, () => { // the wall of stone with water running down it, and the desk before it
        row(7, (a, i) => f.box(0.42, 2.1, 0.06 + (i % 3) * 0.02, i % 2 ? SLATE : [0x3a4557, 0x5b6779], a * 0.44, 1.2, 0.04)); f.as('glass', () => row(14, (a, i) => f.box(0.03, 2.05, 0.01, 0xbfe4ff, a * 0.22, 1.2, 0.13 + (i % 2) * 0.006))); lit(f, 3.1, 0.03, 0.05, 0xbfe4ff, 0, 0.12, 0.14); lit(f, 3.1, 0.03, 0.05, WARM, 0, 2.28, 0.14)
        f.sign({ t: 'BAY TERRACE TOKYO', at: [0, 1.62, 0.16], w: 1.9, h: 0.22, bg: null, fg: '#ffe9c4', dots: 200 })
      })
      f.at(1.1, y, -1.95, () => { f.box(2.1, 0.92, 0.42, WALNUT, 0, 0.46, 0).box(2.24, 0.06, 0.54, [0x3a4557, 0x5b6779], 0, 0.95, 0); small(f, () => row(20, (a) => f.box(0.03, 0.84, 0.02, 0x5a3f2d, a * 0.105, 0.45, 0.22))); lit(f, 2, 0.02, 0.03, WARM, 0, 0.9, 0.24); f.box(0.3, 0.2, 0.02, SLATE, -0.5, 1.09, -0.05, -0.2); lit(f, 0.27, 0.17, 0.008, 0x9fd8f4, -0.5, 1.09, -0.065, -0.2); f.rod(0.05, 0.05, 0.03, BRASS, 0.3, 1.0, 0.12); f.dome(0.045, BRASS, 0.3, 1.012, 0.12); f.rod(0.05, 0.08, 0.26, [0x9fb6c6, 0xe8f2f8], 0.8, 1.11, 0); for (let i = 0; i < 7; i++) f.at(0.8, 1.22, 0, i * 0.9, () => f.turn(0, 0, 0, 0.4, 0, 0, () => { f.box(0.01, 0.34, 0.01, LEAF, 0, 0.16, 0); f.ball(0.035, i % 2 ? 0xffffff : 0xf3cfd8, 0, 0.33, 0) })) })
      f.at(3.0, y, 0.3, -Q, () => { // letter boxes, and lockers for parcels
        f.box(1.5, 1.5, 0.12, STEEL, 0, 1.05, 0); row(6, (a, i) => row(8, (b, j) => { f.box(0.228, 0.165, 0.02, [0xc3ced8, 0xf0f5f9], a * 0.243, 1.05 + b * 0.18, 0.068); small(f, () => f.box(0.13, 0.014, 0.008, SLATE, a * 0.243, 1.075 + b * 0.18, 0.082).box(0.03, 0.03, 0.008, BRASS, a * 0.243, 1.01 + b * 0.18, 0.082)) })); label(f, '郵便受け', 0, 1.95, 0.07, 0.6, 0.16, '#2b3444'); lit(f, 1.5, 0.02, 0.06, WARM, 0, 1.85, 0.06)
      })
      f.at(3.0, y, 1.62, -Q, () => { f.box(0.96, 1.7, 0.16, SLATE, 0, 0.9, 0); row(3, (a, i) => { let h = 0.1; for (const k of [[0.5, 0.3, 0.3, 0.5], [0.3, 0.4, 0.6, 0.3], [0.6, 0.3, 0.3, 0.4]][i]) { if (!(i === 1 && h > 0.7 && h < 1.2)) f.box(0.29, k - 0.02, 0.02, [0xaebccb, 0xdfe7ee], a * 0.31, h + k / 2, 0.09); else { f.box(0.29, k - 0.02, 0.02, 0x2b3444, 0, h + k / 2, 0.09); lit(f, 0.2, 0.16, 0.008, 0x8fe0c8, 0, h + k / 2 + 0.05, 0.104) } h += k } }); label(f, '宅配ボックス', 0, 1.86, 0.09, 0.7, 0.14, '#f4f7fa', '#2b3444') })
      f.at(-2.55, y, 1.3, Q, () => { cushion(f, 1.9, 0.34, 0.76, LINEN, 0, 0.3, 0); cushion(f, 1.9, 0.5, 0.2, LINEN, 0, 0.56, -0.32); for (const s of pm) { cushion(f, 0.16, 0.46, 0.76, LINEN, s * 0.95, 0.36, 0); cushion(f, 0.38, 0.36, 0.13, [0x3f5b78, 0x6d8dab], s * 0.62, 0.62, -0.18, -0.2) } f.box(1.8, 0.1, 0.66, SLATE, 0, 0.08, 0) })
      f.at(-1.5, y, 1.3, () => { f.rod(0.36, 0.36, 0.04, [0x3a4557, 0x5b6779], 0, 0.36, 0); f.rod(0.03, 0.03, 0.34, BRASS, 0, 0.18, 0); f.rod(0.2, 0.2, 0.02, BRASS, 0, 0.012, 0); f.box(0.26, 0.03, 0.19, 0x8a4a3c, -0.06, 0.395, 0.03, 0, 0.3); f.box(0.24, 0.025, 0.18, 0xe6e2d8, -0.05, 0.42, 0.02, 0, 0.1) })
      plant(f, -2.7, y, 2.42, 1.15); plant(f, 2.68, y, 2.42, 1.15, 1); f.box(2.6, 0.012, 1.7, [0x4a5a70, 0x64768e], -1.75, y + 0.006, 1.3)
      row(9, (a, i) => { const x = 0.35 + 0.5 * Math.sin(i * 2.4); const z = 0.55 + 0.42 * Math.cos(i * 2.4); const l = 0.4 + (i * 5 % 7) * 0.09; small(f, () => f.box(0.006, l, 0.006, STEEL, x, y + TALL - l / 2, z)); f.as('glow', () => f.egg(0.045, 0.1, 0.045, i % 3 ? COOL : WARM, x, y + TALL - l - 0.08, z)) })
    })
  }

  function lounge (f) {
    const y = L; shell(f, y, OAK, WALNUT, 22); hall(f, 1)
    room(f, () => {
      f.at(0.3, y, -2.62, () => { // books above, glasses and bottles between them
        f.box(2.6, 2.2, 0.04, WALNUT, 0, 1.15, -0.08); for (const x of [-1.29, -0.43, 0.43, 1.29]) f.box(0.035, 2.2, 0.26, WALNUT, x, 1.15, 0.04); for (const h of [0.62, 1.02, 1.42, 1.82, 2.24]) f.box(2.6, 0.03, 0.26, WALNUT, 0, h, 0.04)
        for (const [i, h] of [0.64, 1.04, 1.44, 1.84].entries()) { for (const s of pm) books(f, 0.8, h, s * 0.86, 0.05, i * 3 + s); lit(f, 0.8, 0.012, 0.02, WARM, 0, h + 0.36, -0.03); row(7, (a, k) => { const c = [0x86b3c9, 0xd9b26a, 0x5e8f78, 0xe9eef2][(k + i) % 4]; f.rod(0.03, 0.03, 0.17, c, a * 0.11, h + 0.085, 0.04); f.rod(0.011, 0.02, 0.07, c, a * 0.11, h + 0.2, 0.04) }) }
        f.box(2.6, 0.6, 0.26, WALNUT, 0, 0.3, 0.04)
      })
      f.at(0.3, y, -2.02, () => { f.box(2.44, 0.98, 0.3, [0x3a4557, 0x5b6779], 0, 0.49, 0).box(2.62, 0.05, 0.42, [0xdfe3e8, 0xffffff], 0, 1.0, 0); lit(f, 2.4, 0.02, 0.02, WARM, 0, 0.93, 0.17); f.box(0.34, 0.32, 0.26, STEEL, -0.85, 1.19, 0); f.box(0.26, 0.05, 0.2, SLATE, -0.85, 1.05, 0.06); row(4, (a) => { f.rod(0.035, 0.028, 0.1, 0xffffff, 0.5 + a * 0.12, 1.08, 0.02) }); f.rod(0.1, 0.06, 0.09, 0xffffff, 0.02, 1.07, 0); for (let i = 0; i < 5; i++) f.ball(0.04, [0xf2d24a, 0xe89a3c][i % 2], 0.02 + 0.045 * Math.cos(i * 1.3), 1.13, 0.045 * Math.sin(i * 1.3)); row(3, (a) => pendant(f, a * 0.8, TALL, 0, 0.7)) })
      f.at(2.25, y, -1.5, -0.35, () => { // a grand piano in black
        const s = [[-0.72, 0.42], [0.72, 0.42], [0.72, 0.1], [0.5, -0.16], [0.36, -0.62], [0.05, -0.86], [-0.42, -0.86], [-0.72, -0.62]].map(([a, b]) => [a * 0.82, -b * 0.82]); const K = [0x10131b, 0x2c3444]
        f.turn(-0.05, 0.72, 0, -Q, 0, 0, () => f.plate(s, 0.24, K, 0, 0, 0)); f.turn(-0.05, 1.12, -0.05, -Q, 0, 0, () => f.turn(-0.6, 0, 0, 0, -0.55, 0, () => f.plate(s.map(([a, b]) => [a + 0.6, b]), 0.02, K, 0, 0, 0.0))); f.rod(0.01, 0.01, 0.5, BRASS, 0.4, 1.02, 0.1, 0, 0, 0.3)
        f.box(1.12, 0.05, 0.16, 0xffffff, -0.05, 0.8, -0.42); small(f, () => row(16, (a, i) => { if (![2, 6, 9, 13].includes(i)) f.box(0.028, 0.03, 0.09, 0x141821, -0.05 + a * 0.07, 0.835, -0.39) })); for (const [a, b] of [[-0.5, -0.25], [0.42, -0.25], [-0.2, 0.55]]) { f.rod(0.045, 0.03, 0.6, K, a, 0.3, b); f.ball(0.035, BRASS, a, 0.03, b) }
      })
      f.at(1.42, y, -1.2, () => { cushion(f, 0.46, 0.09, 0.32, [0x10131b, 0x2c3444], 0, 0.52, 0); for (const a of pm) for (const b of pm) f.rod(0.02, 0.02, 0.48, 0x10131b, a * 0.18, 0.24, b * 0.11) })
      f.at(1.2, y, 0.95, () => { cushion(f, 2.24, 0.32, 0.72, [0x6d7f92, 0x9fb0c1], 0, 0.3, 0.02); cushion(f, 2.24, 0.5, 0.18, [0x6d7f92, 0x9fb0c1], 0, 0.56, -0.28); for (const s of pm) cushion(f, 0.16, 0.44, 0.72, [0x6d7f92, 0x9fb0c1], s * 1.08, 0.36, 0.02); row(3, (a, i) => cushion(f, 0.36, 0.34, 0.12, [[0xc9a468, 0xe7cf9f], LINEN, [0x3f5b78, 0x6d8dab]][i], a * 0.7, 0.62, -0.13, -0.22)); f.box(2.1, 0.1, 0.6, SLATE, 0, 0.08, 0) })
      f.at(1.2, y, 1.95, () => { f.as('glass', () => f.box(1.0, 0.03, 0.5, 0xcfe6f2, 0, 0.4, 0)); f.box(0.9, 0.03, 0.4, OAK, 0, 0.16, 0); for (const a of pm) for (const b of pm) f.box(0.03, 0.38, 0.03, BRASS, a * 0.45, 0.2, b * 0.2); f.box(0.3, 0.03, 0.22, 0x2f4257, -0.2, 0.43, 0, 0, 0.2); f.rod(0.05, 0.04, 0.08, 0xffffff, 0.25, 0.455, 0.05) }); f.box(2.9, 0.014, 2.0, [0xb9bfc7, 0xd9dde2], 1.2, y + 0.007, 1.6)
      for (const z of [0.1, 1.75]) f.at(-2.45, y, z, -Q, () => { // running machines before the window
        f.box(0.5, 0.12, 1.3, SLATE, 0, 0.1, 0.0).box(0.4, 0.01, 1.2, 0x151a24, 0, 0.166, 0); for (const s of pm) { f.box(0.05, 1.0, 0.06, STEEL, s * 0.24, 0.62, -0.5, 0.12); f.box(0.04, 0.05, 0.5, SLATE, s * 0.24, 0.98, -0.3) } f.box(0.52, 0.3, 0.06, SLATE, 0, 1.18, -0.56, -0.3); lit(f, 0.4, 0.2, 0.01, 0x8fe0f0, 0, 1.185, -0.524, -0.3)
      })
      plant(f, 2.76, y, 2.48, 1.2); f.at(-1.2, y, 2.55, () => { f.box(1.24, 0.42, 0.26, WALNUT, 0, 0.21, 0); row(5, (a, i) => plant(f, a * 0.23, 0.4, 0, 0.42, i)) })
    })
  }

  function flat (f) {
    const y = Y; const wall = LINEN; shell(f, y, OAK, wall, 24); hall(f, 2)
    room(f, () => {
      f.at(-2.62, y, -2.5, () => { f.box(0.78, 0.86, 0.4, WALNUT, 0, 0.43, 0).box(0.82, 0.04, 0.44, [0xdfe3e8, 0xffffff], 0, 0.88, 0); small(f, () => row(3, (a) => f.box(0.7, 0.008, 0.01, 0x2c1e16, 0, 0.44 + a * 0.24, 0.204))); f.rod(0.07, 0.05, 0.05, BRASS, -0.2, 0.925, 0); f.box(0.07, 0.012, 0.03, 0xf2c83a, -0.2, 0.95, 0); f.box(0.5, 0.7, 0.02, [0xb9d2e2, 0xeef7fc], 0.04, 1.5, -0.2); f.box(0.56, 0.04, 0.03, BRASS, 0.04, 1.87, -0.2) }); f.box(0.9, 0.012, 0.62, [0x4a6583, 0x7d9bb8], -1.55, y + 0.007, -2.36) // where one takes one's shoes off
      // the bathroom behind glass and tiles
      f.box(0.72, TALL, 0.08, STONE, -1.7, y + TALL / 2, -1.68).box(0.08, TALL, 1.02, STONE, -1.36, y + TALL / 2, -1.15).box(0.08, TALL, 0.24, STONE, -1.36, y + TALL / 2, 0.1).box(0.08, TALL - 2.05, 0.7, STONE, -1.36, y + (TALL + 2.05) / 2, -0.3).box(1.72, TALL, 0.08, STONE, -2.2, y + TALL / 2, 0.17)
      f.box(1.66, 0.014, 1.78, [0x7f8894, 0xaab2bd], -2.2, y + 0.008, -0.76); small(f, () => { row(7, (a) => f.box(1.64, 0.004, 0.008, 0x69727e, -2.2, y + 0.017, -0.76 + a * 0.25)); row(7, (a) => f.box(1.62, 0.006, 0.006, 0xaab2bd, -2.2, y + 1.23 + a * 0.33, 0.128)) })
      f.at(-2.68, y, -0.8, () => { f.soft(0.72, 0.56, 1.5, 0.12, [0xdde3e9, 0xffffff], 0, 0.28, 0); f.soft(0.56, 0.06, 1.32, 0.03, [0xb9c6d2, 0xdfe8ef], 0, 0.545, 0); f.rod(0.02, 0.02, 0.4, STEEL, 0.26, 0.76, -0.66); f.box(0.16, 0.03, 0.03, STEEL, 0.19, 0.95, -0.66); f.box(0.74, 0.02, 0.2, OAK, 0, 0.575, 0.2); f.rod(0.03, 0.03, 0.08, 0xffffff, -0.1, 0.63, 0.2); f.as('glow', () => f.ball(0.018, WARM, -0.1, 0.685, 0.2)); f.egg(0.05, 0.045, 0.06, 0xf2c83a, 0.16, 0.62, 0.2); f.ball(0.03, 0xf2c83a, 0.16, 0.67, 0.225); f.box(0.02, 0.012, 0.03, 0xe8803c, 0.16, 0.668, 0.262) })
      f.at(-1.72, y, -1.5, () => { f.box(0.58, 0.5, 0.32, WALNUT, 0, 0.55, 0).box(0.62, 0.05, 0.36, [0xdfe3e8, 0xffffff], 0, 0.83, 0); f.rod(0.15, 0.1, 0.07, 0xffffff, 0, 0.88, 0.02); f.box(0.03, 0.18, 0.03, STEEL, 0, 0.94, -0.13).box(0.03, 0.03, 0.14, STEEL, 0, 1.03, -0.08); f.box(0.6, 0.8, 0.02, [0xb9d2e2, 0xeef7fc], 0, 1.52, -0.13); lit(f, 0.62, 0.03, 0.03, WARM, 0, 1.95, -0.11); f.rod(0.03, 0.026, 0.08, 0x6d8dab, 0.2, 0.9, 0.05); small(f, () => { f.box(0.008, 0.12, 0.008, 0xe5533d, 0.19, 0.97, 0.05, 0, 0, 0.2).box(0.008, 0.12, 0.008, 0x3a8fd0, 0.21, 0.97, 0.05, 0, 0, -0.2) }) })
      f.at(-1.42, y, -1.05, -Q, () => { f.box(0.44, 0.62, 0.03, [0x3f5b78, 0x6d8dab], 0, 1.2, 0.02); f.box(0.52, 0.025, 0.025, BRASS, 0, 1.52, 0.03) }) // a towel
      // the kitchen along the wall, and its island
      f.at(-3.03, y, 1.55, Q, () => {
        f.box(2.36, 0.86, 0.54, [0x3a4557, 0x5b6779], 0, 0.45, 0.3).box(2.4, 0.04, 0.58, [0xdfe3e8, 0xffffff], 0, 0.9, 0.3); small(f, () => row(5, (a) => { f.box(0.008, 0.8, 0.01, 0x1c2330, a * 0.47, 0.45, 0.572); f.box(0.16, 0.014, 0.02, BRASS, a * 0.47 + 0.2, 0.8, 0.58) })); f.box(0.62, 1.96, 0.58, [0xaebccb, 0xe6edf3], -0.86, 0.98, 0.31); small(f, () => { f.box(0.6, 0.01, 0.01, SLATE, -0.86, 0.72, 0.605); f.box(0.02, 0.5, 0.03, STEEL, -0.62, 1.2, 0.615).box(0.02, 0.3, 0.03, STEEL, -0.62, 0.5, 0.615) })
        f.box(0.5, 0.012, 0.42, 0x12161f, 0.62, 0.925, 0.3); f.as('glow', () => f.ring(0.08, 0.008, 0xff6a3a, 0.52, 0.934, 0.3, Q)); f.rod(0.11, 0.1, 0.12, [0xb54a3a, 0xe0705c], 0.52, 0.99, 0.3); f.rod(0.115, 0.115, 0.02, 0xe0705c, 0.52, 1.06, 0.3); f.ball(0.018, BRASS, 0.52, 1.08, 0.3); f.box(0.44, 0.02, 0.32, 0x7c8b9c, -0.12, 0.915, 0.3); f.rod(0.014, 0.014, 0.28, STEEL, -0.12, 1.05, 0.08); f.box(0.025, 0.025, 0.16, STEEL, -0.12, 1.18, 0.15)
        f.box(1.6, 0.03, 0.2, WALNUT, 0.32, 1.42, 0.14); lit(f, 1.6, 0.012, 0.03, WARM, 0.32, 1.4, 0.2); row(8, (a, i) => i % 3 === 2 ? f.rod(0.05, 0.05, 0.13, [0xdfe3e8, 0xffffff], 0.32 + a * 0.19, 1.5, 0.14) : f.rod(0.035, 0.028, 0.09, [0x6d8dab, 0xe6e2d8, 0xb9a98c][i % 3], 0.32 + a * 0.19, 1.48, 0.14)); f.box(0.5, 0.6, 0.42, [0xaebccb, 0xe6edf3], 0.62, 2.1, 0.24)
      })
      f.at(-1.62, y, 1.6, () => { f.box(0.44, 0.86, 1.24, WALNUT, 0, 0.45, 0).box(0.56, 0.05, 1.36, [0xdfe3e8, 0xffffff], 0, 0.905, 0); f.rod(0.14, 0.07, 0.08, OAK, 0.02, 0.97, -0.3); for (let i = 0; i < 4; i++) f.ball(0.05, [0xe89a3c, 0xf2b04a][i % 2], 0.02 + 0.055 * Math.cos(i * 1.6), 1.02, -0.3 + 0.055 * Math.sin(i * 1.6)); for (const z of [-0.3, 0.3]) { f.rod(0.035, 0.028, 0.08, 0xffffff, 0.14, 0.97, z + 0.05); pendant(f, 0, TALL, z, 0.86, 0.1) } })
      for (const z of [1.3, 1.9]) f.at(-1.14, y, z, () => { f.rod(0.17, 0.17, 0.05, [0x6d7f92, 0x9fb0c1], 0, 0.68, 0); f.rod(0.02, 0.02, 0.64, STEEL, 0, 0.34, 0); f.rod(0.14, 0.15, 0.02, STEEL, 0, 0.012, 0); f.ring(0.12, 0.01, BRASS, 0, 0.26, 0, Q) })
      // the bed, behind a screen of thin slats
      f.at(1.95, y, -1.75, () => {
        f.box(1.72, 0.22, 2.0, WALNUT, 0, 0.17, 0); cushion(f, 1.62, 0.26, 1.9, LINEN, 0, 0.38, 0.02); cushion(f, 1.68, 0.13, 1.3, [0x4a6583, 0x7d9bb8], 0, 0.5, 0.36); cushion(f, 1.68, 0.05, 0.24, [0xdfe3e8, 0xffffff], 0, 0.56, -0.26); for (const s of pm) { cushion(f, 0.66, 0.17, 0.4, [0xdfe3e8, 0xffffff], s * 0.4, 0.58, -0.68, 0.25); cushion(f, 0.4, 0.3, 0.12, [0xc9a468, 0xe7cf9f], s * 0.38, 0.68, -0.5, -0.45) } cushion(f, 1.7, 0.04, 0.42, [0xb9a98c, 0xd8cbb0], 0, 0.575, 0.72)
        f.box(2.1, 1.0, 0.08, [0x59687a, 0x8294a7], 0, 0.72, -0.95); small(f, () => row(6, (a) => f.box(0.012, 0.98, 0.02, 0x3c4858, a * 0.34, 0.72, -0.905))); lit(f, 2.06, 0.02, 0.04, WARM, 0, 1.24, -0.97)
      })
      for (const [x, w] of [[0.92, 0.36], [2.93, 0.2]]) f.at(x, y, -2.52, () => { f.box(w, 0.42, 0.34, WALNUT, 0, 0.21, 0); f.rod(0.012, 0.012, 0.2, BRASS, 0, 0.52, 0); f.rod(0.05, 0.09, 0.14, LINEN, 0, 0.68, 0); f.as('glow', () => f.ball(0.035, WARM, 0, 0.62, 0)) })
      f.at(0.92, y + 0.43, -2.4, () => { f.box(0.16, 0.07, 0.07, SLATE, 0, 0.035, 0); label(f, '23:45', 0, 0.036, 0.037, 0.14, 0.05, '#8fe0f0', null, { dim: false }) })
      f.box(1.7, 0.05, 0.06, WALNUT, 2.2, y + TALL - 0.04, -0.4).box(1.7, 0.05, 0.06, WALNUT, 2.2, y + 0.03, -0.4); small(f, () => row(19, (a) => f.box(0.03, TALL - 0.06, 0.05, WALNUT, 2.2 + a * 0.088, y + TALL / 2, -0.4)))
      f.at(-0.25, y, -2.5, () => { f.box(1.44, 2.2, 0.46, [0xc9ced6, 0xeef1f4], 0, 1.1, 0); small(f, () => { for (const x of [-0.36, 0, 0.36]) f.box(0.01, 2.1, 0.01, STEEL, x, 1.1, 0.235); for (const x of [-0.42, -0.06, 0.3, 0.42]) f.box(0.02, 0.3, 0.03, BRASS, x, 1.1, 0.25) }) }); f.at(0.72, y, -2.68, () => { f.box(0.04, 1.6, 0.06, BRASS, 0, 1.0, 0) })
      // the sofa, looking out
      f.at(0.4, y, 1.35, Q, () => { cushion(f, 2.0, 0.32, 0.74, [0xb3a892, 0xddd4c2], 0, 0.29, 0.02); cushion(f, 2.0, 0.48, 0.18, [0xb3a892, 0xddd4c2], 0, 0.54, -0.28); for (const s of pm) { cushion(f, 0.15, 0.42, 0.74, [0xb3a892, 0xddd4c2], s * 0.98, 0.35, 0.02); cushion(f, 0.38, 0.34, 0.12, s > 0 ? [0x3f5b78, 0x6d8dab] : [0x9a5a48, 0xc48671], s * 0.62, 0.6, -0.14, -0.22) } f.box(1.9, 0.1, 0.62, SLATE, 0, 0.08, 0); cushion(f, 0.42, 0.03, 0.8, [0x4a6583, 0x7d9bb8], 0.3, 0.465, 0.06) })
      f.box(2.3, 0.014, 2.5, [0x9db0c0, 0xc6d3dd], 1.4, y + 0.007, 1.32); small(f, () => row(5, (a) => f.box(2.26, 0.004, 0.02, 0x8397a8, 1.4, y + 0.016, 1.32 + a * 0.48)))
      f.at(1.5, y, 1.35, () => { f.soft(0.54, 0.06, 0.96, 0.03, WALNUT, 0, 0.36, 0); for (const a of pm) for (const b of pm) f.rod(0.018, 0.012, 0.34, BRASS, a * 0.2, 0.17, b * 0.38); f.box(0.18, 0.03, 0.26, 0x8a4a3c, 0.02, 0.405, 0.2, 0, 0.3); f.rod(0.04, 0.032, 0.08, 0xffffff, -0.08, 0.43, -0.12); f.box(0.07, 0.02, 0.17, SLATE, 0.12, 0.4, -0.28, 0, 0.2) })
      f.at(2.62, y, 2.36, 0.75, () => { for (let i = 0; i < 3; i++) f.at(0, 0, 0, i * 2.09, () => f.turn(0, 1.0, 0, 0.3, 0, 0, () => f.rod(0.014, 0.018, 1.06, WALNUT, 0, -0.5, 0))); f.turn(0, 1.12, 0, -0.18, 0, 0, () => { f.turn(0, 0, 0, Q, 0, 0, () => { f.rod(0.07, 0.055, 0.7, LINEN, 0, 0.05, 0); f.rod(0.078, 0.078, 0.07, BRASS, 0, 0.4, 0); f.rod(0.035, 0.03, 0.16, SLATE, 0, -0.38, 0) }) }) })
      f.at(2.3, y, -0.1, () => { f.box(1.24, 0.04, 0.46, OAK, 0, 0.72, 0); for (const s of pm) f.box(0.04, 0.72, 0.42, SLATE, s * 0.58, 0.36, 0); f.soft(0.4, 0.014, 0.13, 0.005, [0x1c2028, 0x3a404c], -0.03, 0.75, 0.13); small(f, () => { for (let k = 0; k < 4; k++) for (let i = 0; i < 14; i++) f.box(0.021, 0.006, 0.021, 0x59616f, -0.205 + i * 0.027, 0.759, 0.09 + k * 0.027) }); f.box(0.62, 0.004, 0.26, [0x3a4557, 0x5b6779], 0.03, 0.742, 0.1); f.soft(0.05, 0.026, 0.085, 0.011, [0x1c2028, 0x3a404c], 0.27, 0.756, 0.13); f.rod(0.03, 0.03, 0.09, 0x6d8dab, -0.5, 0.785, 0.05); for (const [i, c] of [0x2f4257, 0xb9a98c, 0x8a4a3c].entries()) f.box(0.13 - i * 0.012, 0.022, 0.18, c, 0.52, 0.752 + i * 0.023, -0.08, 0, 0.1 * i) })
      f.at(2.3, y, 0.46, () => { cushion(f, 0.42, 0.07, 0.4, SLATE, 0, 0.45, 0); f.box(0.4, 0.42, 0.04, SLATE, 0, 0.74, 0.19, 0.1); f.rod(0.02, 0.02, 0.4, STEEL, 0, 0.22, 0); for (let i = 0; i < 5; i++) f.at(0, 0.03, 0, i * 1.257, () => f.box(0.03, 0.03, 0.24, STEEL, 0, 0, 0.12)) })
      f.at(0.3, y, 2.56, () => { f.rod(0.13, 0.14, 0.02, BRASS, 0, 0.01, 0); f.rod(0.012, 0.012, 1.5, BRASS, 0, 0.76, 0); f.rod(0.1, 0.17, 0.24, LINEN, 0, 1.56, 0); f.as('glow', () => f.ball(0.06, WARM, 0, 1.47, 0)) }); plant(f, -0.6, y, 2.5, 1.05); plant(f, 2.78, y, 0.6, 0.8, 2)
      f.at(-1.3, y, -0.9, Q, () => { f.box(0.7, 0.5, 0.03, WALNUT, 0, 1.5, 0.02).box(0.62, 0.42, 0.012, [0x2f4f78, 0xf0b98c], 0, 1.5, 0.04); f.ball(0.05, 0xfff0c8, 0.1, 1.52, 0.03); f.box(0.62, 0.1, 0.014, 0x1f3553, 0, 1.34, 0.042) }) // the bay in the evening, painted
      for (const s of [0]) { small(f, () => row(7, (a) => f.box(0.05, TALL - 0.12, 0.05, [0xb9c0c9, 0xe9edf1], 2.98, y + TALL / 2, -2.45 + (a + 3) * 0.085 + s))) } // the curtain by the bed
    })
  }

  // ----- outside -----
  // one storey: walls: true for real glass one looks through, else panes with a lit room behind (tokyo_depths.js)
  function storey (f, k, open) {
    const y = HIGH[0] + k * STEP; const h = STEP - 0.24
    f.box(6.62, 0.16, 5.94, WHITE, 0, y - 0.13 + (k ? 0 : 0.02), 0)
    if (k) for (const [a, w, d] of [[0, 6.5, 2.92], [Q, 5.8, 3.26], [-Q, 5.8, 3.26]]) f.at(0, y, 0, a, () => { f.box(w, 0.1, 0.36, WHITE, 0, -0.08, d + 0.16); f.as('glass', () => f.box(w, open ? 0.5 : 0.78, 0.02, 0xbfe0ee, 0, open ? 0.3 : 0.42, d + 0.32)); f.box(w + 0.02, 0.035, 0.05, STEEL, 0, open ? 0.56 : 0.82, d + 0.32); small(f, () => row(8, (b) => f.box(0.03, open ? 0.5 : 0.8, 0.03, STEEL, b * w / 8, open ? 0.3 : 0.41, d + 0.3))); lit(f, w - 0.3, 0.02, 0.03, k % 2 ? WARM : COOL, 0, -0.14, d + 0.3) })
    for (const s of pm) for (const t of pm) { f.box(0.34, STEP, 0.34, WHITE, s * 3.12, y - 0.05 + STEP / 2, t * 2.78); f.box(0.02, STEP, 0.36, SLATE, s * 3.12, y - 0.05 + STEP / 2, t * 2.785) }
    const side = (a, w, d, many, gap) => f.at(0, y, 0, a, () => row(many, (b, i) => {
      const u = w / many; const x = b * u; if (gap && gap(i)) return
      if (open) f.as('glass', () => f.box(u - 0.03, h, 0.02, 0xd4ecf6, x, h / 2, d)); else f.as('pane', () => f.box(u - 0.04, h, 0.03, [0x8ab0cc, 0xf2f8fc], x, h / 2, d)); f.box(0.045, h, 0.09, SLATE, x - u / 2, h / 2, d + 0.01)
    }))
    if (!open) f.box(5.9, h, 5.3, SLATE, 0, y + h / 2, 0); core(f, y, h, k); side(0, 5.92, 2.8, 6, k ? null : (i) => i === 2 || i === 3); side(Q, 5.24, 3.1, 5); side(-Q, 5.24, 3.1, 5)
    if (open) behind(f, y, h, 0.06, WHITE, -2.83, 2.96); f.at(0, y, 0, 2 * Q, () => { if (!open) f.box(5.92, h, 0.06, WHITE, 0, h / 2, 2.83); row(4, (b) => { if (b > 0) return; f.box(0.7, 0.9, 0.05, SLATE, b * 1.4, 1.35, 2.87); f.as('pane', () => f.box(0.62, 0.82, 0.03, [0x86aac8, 0xf4faff], b * 1.4, 1.35, 2.89)) }); f.box(0.5, h, 0.26, WHITE, -0.7, h / 2, 2.98) })
  }
  // the core at the back with the lift in it: a slender white slab, a slit of light from top to bottom
  function core (f, y, h, k) { const H1 = STEP + 0.02; for (const x of [-3.14, 0.18]) f.box(0.14, H1, 2.2, WHITE, x, y - 0.05 + H1 / 2, -3.98); f.box(3.44, H1, 0.12, WHITE, -1.48, y - 0.05 + H1 / 2, -5.03); f.box(3.5, 0.16, 2.3, WHITE, -1.48, y - 0.13 + (k ? 0 : 0.02), -3.98); lit(f, 0.07, H1, 0.03, COOL, -1.1, y - 0.05 + H1 / 2, -5.1); f.box(0.3, H1, 0.05, SLATE, -1.1, y - 0.05 + H1 / 2, -5.09); void h }

  function build (f) {
    const was = f.deep; f.deep = typeof window !== 'undefined' && window.Depths ? 905 : 0
    for (let k = 0; k < LEVELS; k++) storey(f, k, k === 0 || k === LOUNGE || k === HOME || k === HERS)
    // the way in: a deep canopy of timber, glass doors drawn back, a hedge, the name
    f.box(3.2, 0.14, 1.1, WALNUT, 0, 2.5, 3.3).box(3.3, 0.06, 1.16, SLATE, 0, 2.6, 3.3); row(14, (a) => lit(f, 0.05, 0.02, 0.9, a % 2 ? WARM : COOL, a * 0.22, 2.42, 3.3)); for (const s of pm) { f.box(0.12, 2.42, 0.12, SLATE, s * 1.5, 1.21, 3.74); f.box(0.05, 2.1, 0.05, STEEL, s * 0.98, 1.15, 2.86); f.as('glass', () => f.box(0.9, 2.1, 0.02, 0xd4ecf6, s * 1.42, 1.15, 2.88)) }
    f.box(2.1, 0.04, 1.2, [0x59616e, 0x7a8390], 0, 0.06, 3.3); for (const s of pm) f.at(s * 2.45, 0, 3.4, () => { f.box(1.3, 0.34, 0.42, [0x59687a, 0x8294a7], 0, 0.17, 0); row(7, (a, i) => f.rock(0.2, 0.2 + (i % 3) * 0.04, 0.18, LEAF, a * 0.18, 0.46, 0, { fine: 1, seed: i + 3 })); lit(f, 1.2, 0.02, 0.02, WARM, 0, 0.05, 0.22) })
    f.sign({ t: 'BAY TERRACE', at: [0, 2.51, 3.87], w: 1.7, h: 0.13, bg: null, fg: '#fff2d8', dots: 160 })
    // the crown: tall fins, a line of light all round, the pad for helicopters, red lamps
    const top = HIGH[0] + LEVELS * STEP - 0.05; f.box(6.7, 0.2, 6.0, WHITE, 0, top, 0); for (const [a, w, d] of [[0, 6.6, 2.96], [Q, 5.9, 3.3], [2 * Q, 6.6, 2.96], [-Q, 5.9, 3.3]]) f.at(0, top, 0, a, () => { row(24, (b) => f.box(0.07, 1.3, 0.16, WHITE, b * w / 24, 0.72, d - 0.05)); f.box(w, 0.09, 0.22, WHITE, 0, 1.4, d - 0.05); lit(f, w, 0.05, 0.05, COOL, 0, 0.14, d + 0.05); lit(f, w, 0.04, 0.05, COOL, 0, 1.33, d + 0.06) })
    f.box(5.4, 0.7, 4.7, SLATE, 0, top + 0.4, 0).box(4.2, 0.12, 4.0, [0x59616e, 0x7a8390], 0, top + 0.98, 0); f.ring(1.5, 0.06, 0xf2c83a, 0, top + 1.05, 0, Q); f.box(0.18, 0.02, 1.2, 0xffffff, -0.42, top + 1.05, 0).box(0.18, 0.02, 1.2, 0xffffff, 0.42, top + 1.05, 0).box(0.84, 0.02, 0.18, 0xffffff, 0, top + 1.05, 0)
    for (const s of pm) for (const t of pm) { f.box(0.07, 0.3, 0.07, SLATE, s * 3.1, top + 1.6, t * 2.76); lit(f, 0.13, 0.13, 0.13, 0xff4a3c, s * 3.1, top + 1.8, t * 2.76) }
    f.box(3.5, 1.5, 2.3, WHITE, -1.48, top + 0.7, -3.98); lit(f, 0.07, 1.4, 0.03, COOL, -1.1, top + 0.7, -5.14)
    lobby(f); lounge(f); flat(f); shell(f, HIGH[3], [0xa8807a, 0xc09a92], [0xa87484, 0xc4909e], 24); hall(f, 3); if (typeof window !== 'undefined' && window.ChiffonHome) window.ChiffonHome.draw(f, HIGH[3], { room, lit, small, cushion, plant, row }); f.deep = was
  }
  // the two doors of the halls, seen from outside: from the hinge to -x, outside to +z (doors.js)
  const DOOR = { hinge: [WAY[0], BACK], wide: WAY[1] - WAY[0], face: Math.PI, turn: 1.6 }
  const yours = (f) => { // the door of a cabin: deep blue, a porthole, a wheel to open it
    room(f, () => { const W = DOOR.wide; f.box(W, 2.1, 0.05, [0x1f3a66, 0x3f6aa8], -W / 2, 1.07, 0); for (const s of pm) { f.box(W - 0.1, 0.05, 0.02, BRASS, -W / 2, 0.3, s * 0.03).box(W - 0.1, 0.05, 0.02, BRASS, -W / 2, 1.0, s * 0.03); f.ring(0.2, 0.035, BRASS, -W / 2, 1.5, s * 0.03); f.as('pane', () => f.rod(0.185, 0.185, 0.012, [0x8ab0cc, 0xfff0c8], -W / 2, 1.5, s * 0.026, Q)); for (let i = 0; i < 8; i++) f.ball(0.014, BRASS, -W / 2 + 0.2 * Math.cos(i * Q / 2), 1.5 + 0.2 * Math.sin(i * Q / 2), s * 0.062); f.at(-W + 0.16, 0.76, s * 0.07, () => { f.ring(0.085, 0.014, WALNUT, 0, 0, 0); for (let i = 0; i < 6; i++) f.turn(0, 0, 0, 0, 0, i * Math.PI / 3, () => f.box(0.012, 0.13, 0.012, BRASS, 0, 0.075, 0)); f.ball(0.025, BRASS, 0, 0, 0) }) } f.sign({ t: '3 5 0 5', at: [-W / 2, 1.18, 0.028], w: 0.5, h: 0.13, bg: null, fg: '#f2dca0', dim: true, dots: 170 }); f.star(0.05, 0xf2c83a, -W / 2, 1.86, 0.03) }) }
  return { HIGH, IN, SOLID, LIFT, NAMES, SEATS, USES, DOOR, yours, build, STEP, lift }
})()
if (typeof module !== 'undefined') module.exports = Mansion; else window.Mansion = Mansion
