// Corners of Tokyo nobody tells you about: on no map, on no sign, in nobody's way. A back lane with an old coffee house at its
// end, red handrails up a stair, a lot with three pipes in it... Who knows them knows them.
// ROW: where each stands, in the row of a back street (tokyo_sites.js puts it into the first gap from there on). SIZE: half its
// width, back, front. USES and SEATS in each one's own measure (../uses.js, ../seats.js). What they look like: tokyo_nooks_art.js.
'use strict'
const Nooks = (() => {
  const N = {}
  N.ROW = {
    shibuya: [['rearlane', 'B', 0, 6], ['mangobox', 'B R L', 0, 20]], shinjuku: [['redstair', 'L B R', 0, 6], ['arbor', 'R B L', 0, 5]], ikebukuro: [['pipelot', 'B R L', 0, 3]],
    akihabara: [['tubeshop', 'I L B', 0, 4]], harajuku: [['roofshrine', 'R B L', 0, 6]], roppongi: [['redbike', 'B L R', 0, 5]]
  }
  N.SIZE = { rearlane: [3.4, 3.05, 2.9, 0], redstair: [1.75, 2.95, 2.4, 0], arbor: [2.3, 2.0, 1.9, 0], pipelot: [2.7, 2.0, 1.9, 0], tubeshop: [1.65, 1.35, 1.6, 0], roofshrine: [1.7, 1.3, 1.45, 0], redbike: [1.0, 0.45, 0.5, 0], mangobox: [0.42, 0.32, 0.42, 0] }
  const use = (at, from, say, does, pose, item, secs, told) => ({ at, from, say, does, pose, item, secs, told })
  const USES = {
    rearlane: [
      use([0.95, -1.25], 1.2, '点一份咖喱和咖啡', '在涩谷一条后巷的老咖啡馆吃咖喱、喝咖啡', 'tea', 'cup', 12, ['咖喱炖了一整夜，咖啡刚好压住那点辣。', '老板头也没抬：“喝完早点回去，别惹麻烦。”', '虹吸壶里的水升上去，停一停，又落回来。', '杯底压着一张红色的小卡片，背面什么也没写。']),
      use([1.35, 0.35], 1.0, '看那部黄色电话', '在涩谷一条后巷的老咖啡馆里看一部黄色的公用电话', 'think', '', 6, ['听筒还温着，像是刚有人挂断。', '“这里没有你要找的人。”听筒里的人说完就挂了。']),
      use([0.95, -1.75], 1.0, '往阁楼上看', '在涩谷一条后巷的老咖啡馆楼梯口往上看', 'peer', '', 6, ['阁楼的灯亮着。一只黑猫探出头：今天很晚了，该睡了。', '楼上有张旧床、一盆花，窗边贴着几颗会发光的星星。']),
      use([-1.0, 1.9], 0.9, '等衣服洗好', '在涩谷后巷的投币洗衣店里等衣服转完', 'think', '', 8, ['滚筒里的衣服转啊转，掉色了，也变旧了一点。', '最里面那台机器一直亮着红灯，没人去动它。'])],
    redstair: [
      use([0.35, 2.55], 0.9, '看扶手上的绳子', '在新宿的石阶下看一根系在扶手上的红绳', 'peer', '', 6, ['编得很细，红里绕着一点橙和蓝。有人戴过它很久。', '打的是双结，像是怕忘记什么。'])],
    arbor: [
      use([0.9, 1.2], 1.0, '看长椅上的素描本', '在新宿一座小凉亭里看一本画满鞋子的素描本', 'peer', 'book', 8, ['一页一页全是鞋，最后一页是一只还没做完的女鞋。', '页角写着：为了让一个人能自己走下去。', '旁边放着一罐啤酒和一板巧克力，这个搭配很怪。'])],
    pipelot: [
      use([-1.75, -0.55], 0.95, '打开那扇粉色的门', '在池袋一块空地上打开一扇孤零零的粉色的门', 'pick', '', 6, ['门后面还是围墙。也许要先想好去哪里。', '把手转到一半，闻到了海的味道。再转，又没有了。', '门上贴着字条：借用后请归还口袋。']),
      use([1.5, 0.75], 0.9, '捡起棒球', '在池袋的空地上捡起一只棒球', 'pick', '', 5, ['墙那边传来玻璃碎的声音，接着是一声怒吼。快跑。', '球上写着名字，被雨泡花了，只剩一个“の”。'])],
    tubeshop: [
      use([0.35, 1.45], 1.0, '看最旧的那台显像管电视', '在秋叶原一家显像管电视铺前看雪花屏', 'peer', '', 8, ['雪花里闪过一串数字：1.048596。', '屏幕抖了一下。这句话，刚才是不是已经看过一次？', '店主抱着胳膊说：42 英寸那台，不卖。', '楼上有人在大笑，笑完咳嗽了两声。']),
      use([-1.2, 1.5], 0.7, '看凳子上的香蕉', '在秋叶原的电视铺门口看一根发绿的香蕉', 'peer', '', 6, ['半透明的绿色，像果冻。最好不要吃。', '旁边的便签写着：微波炉用完请拔掉电话线。'])],
    roofshrine: [
      use([0.75, 1.35], 1.0, '看门口的晴天娃娃', '在原宿一栋旧楼门口看一只晴天娃娃', 'think', '', 8, ['云开了一道缝，光正好落在这栋楼的楼顶。', '抬头看，楼顶好像有一座小小的红鸟居。', '便签上写着：想要晴天，请在这里许愿。一次一天。'])],
    redbike: [use([0, 1.0], 1.1, '看那台红色摩托', '在六本木的后街看一台红色的大摩托', 'think', '', 7, ['座位低得像要躺着骑。油箱上贴满了贴纸。', '仪表盘自己亮了一下，又暗了。', '地上有一道很长的刹车印，绕了半个圈才停住。'])],
    mangobox: [use([0, 0.95], 0.9, '敲敲纸箱', '在涩谷的路边敲了敲一只芒果纸箱', 'pick', '', 6, ['里面的人屏住了呼吸。', '“……请、请当作没看见。”箱子小声说。', '箱子里传来很轻、很快、弹得非常好的一段吉他。'])],
    wintercherry: [use([0.6, 1.0], 1.3, '看花瓣落下来', '在道口旁的樱花树下看花瓣慢慢落', 'think', '', 10, ['每秒五厘米。要很久，才落得到地上。', '电车开过去了。对面已经没有人，也没关系。', '冬天也开的樱花，开得很小声。'])]
  }
  const sit = (at, look, say, does, pose = 'sit', item = '') => ({ at, look, say, does, pose, item })
  const SEATS = {
    rearlane: [...[-0.35, -1.05, -1.75].map((z) => sit([1.56, 0.56, z], [1, 0], '坐到吧台边', '坐在涩谷后巷老咖啡馆的吧台边'))],
    pipelot: [sit([0.27, 1.6, 0.08], [0, 1], '爬到水管上坐', '坐在池袋空地的水泥管上')],
    arbor: [sit([-0.7, 0.56, -0.62], [0, 1], '坐进凉亭', '坐在新宿一座小凉亭里'), sit([0.35, 0.56, -0.62], [0, 1], '坐进凉亭', '坐在新宿一座小凉亭里')], tubeshop: [sit([-1.12, 0.42, 1.12], [0, 1], '坐到门口的长凳上', '坐在秋叶原电视铺门口的长凳上')]
  }
  // the crossing with the tree that flowers in the cold: on its ward's own sheet
  N.TREE = ['harajuku', 23, -21, 0]
  N.place = (Sites, name) => name === 'wintercherry' ? (Sites.spot(...N.TREE)) : Sites.at(name)
  N.uses = (Sites, of) => Object.entries(USES).flatMap(([name, list]) => { const place = N.place(Sites, name); return list.map((u) => ({ ...u, at: of(place, ...u.at) })) })
  N.seats = (Sites, inside) => Object.entries(SEATS).flatMap(([name, list]) => list.map(({ at: [x, y, z], look: [u, v], ...more }) => inside(Sites.at(name), [x, y - 0.16, z], Math.atan2(-u, -v), more)))
  return N
})()
if (typeof module !== 'undefined') module.exports = Nooks; else window.Nooks = Nooks
