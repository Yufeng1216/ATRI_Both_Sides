// What she does with the seats and small uses of the planets (seats.js, uses.js), the same ones you have: walk up to it,
// sit or stand there a while with what one gets there, and tell of it. life.js takes them in; app/home_plan.py says what they are.
const { get } = require('./page/planet')
const Walk = require('./page/walk')
const Wheel = require('./page/wheel')
const Lookout = require('./page/lookout')
const Roof = require('./roof')
const Levels = require('./levels')
const { sleep } = require('./sleep')
const { SEATS } = require('./seats')
const { USES } = require('./uses')

const PI = Math.PI; const pick = (list) => list[Math.floor(Math.random() * list.length)]
const seats = (key, say) => SEATS[key].filter((s) => s.say === say && !s.home) // (not in other people's homes)
const uses = (key, say) => USES[key].filter((u) => u.say === say && !u.home)

// sit: on any free one of these seats
const sit = (key, say, secs, told, pose = '') => [key, async function (turn) {
  const s = pick(seats(key, say)); await this.walk(turn, { x: s.at[0], z: s.at[2] }); await this.emptyHand()
  await this.onto(turn, s.at, s.yaw, pose || s.pose, s.item); await this.wait(turn, secs); return told
}]
// use: stand before it as you would
const use = (key, say, secs, told) => [key, async function (turn) {
  const u = pick(uses(key, say)); const o = get(key); const at = { x: o.mid[0] + u.at[0], z: o.mid[1] + u.at[1] }
  await this.walk(turn, at); await this.emptyHand(); this.at.yaw = Walk.toward(o, this.at.pos, at); this.at.pitch = 0; this.pose = u.pose; this.item = u.item || ''; await this.wait(turn, secs)
  const what = pick(u.told); return /[“”]/.test(what) || !what ? told : `${told}（${what.replace(/。$/, '')}）`
}]

// the same on a floor that is not the street (levels.js)
const upSit = (level, does, secs, told) => ['tokyo', async function (turn) {
  const s = pick(SEATS.tokyo.filter((q) => q.does.includes(does))); await Levels.go(this, turn, level, { x: s.at[0], z: s.at[2] }); await this.emptyHand()
  await this.onto(turn, s.at, s.yaw, s.pose, s.item); await this.wait(turn, secs); return told
}]
const upUse = (level, say, secs, told) => ['tokyo', async function (turn) {
  const u = pick(uses('tokyo', say)); const o = get('tokyo'); const at = { x: o.mid[0] + u.at[0], z: o.mid[1] + u.at[1] }
  await Levels.go(this, turn, level, at); await this.emptyHand(); this.at.yaw = Walk.toward(o, this.at.pos, at); this.at.pitch = 0; this.pose = u.pose; this.item = u.item || ''; await this.wait(turn, secs); return `${told}（${pick(u.told).replace(/。$/, '')}）`
}]

const TRIPS = {
  // under the street, and high over the bay
  liveshow: upUse('live', '挥荧光棒', 44, '在秋叶原的地下小剧场挥着荧光棒看了演出'), skypiano: upSit('mansion1', '20楼会所弹钢琴', 40, '在台场塔楼公寓20楼的会所弹了钢琴'), bayview: upUse('mansion2', '看望远镜', 26, '在主人的塔楼公寓用望远镜看了夜景'),
  treasure: use('tokyo', '淘宝', 26, '在新宿的深夜大卖场淘了半天宝'), ginkgo: use('tokyo', '捡银杏叶', 18, '在东大的银杏道上捡了一把银杏叶'),
  // the small corners (page/tokyo_corners.js) and the food hall under Ginza
  ekiben: use('tokyo', '买铁路便当', 20, '在车站的小卖部买了一盒铁路便当'), stamps: use('tokyo', '盖车站纪念章', 18, '在车站盖了一枚纪念章'), goshuin: use('tokyo', '求御朱印', 24, '在神社求了一枚御朱印'), wishcard: use('tokyo', '写心愿卡', 24, '在广场的应季布置前写了一张心愿卡挂上去'), foodhall: upUse('food', '试吃和果子', 26, '在银座的地下食品街试吃了和果子'),
  // in your flat in Tokyo
  visit: sit('tokyo', '坐进暖桌', 40, '去主人在东京的公寓，坐进暖桌剥橘子吃'),
  games: sit('tokyo', '坐进暖桌打游戏', 40, '在主人公寓的暖桌里打了会儿游戏'),
  // about Tokyo
  sushi: sit('tokyo', '坐下吃寿司', 36, '在回转寿司店吃了好几盘'), skewers: sit('tokyo', '坐下吃烤串', 36, '在横丁的小摊上吃了烤鸡肉串'), parfait: sit('tokyo', '坐下吃芭菲', 36, '在原宿的露台吃了一杯草莓芭菲'),
  fortune: use('tokyo', '抽一支签', 14, '在浅草寺抽了签'), crane: use('tokyo', '抓娃娃', 18, '在秋叶原抓娃娃'), crepe: use('tokyo', '买可丽饼', 20, '在竹下通吃了可丽饼'), zoo: use('tokyo', '和熊猫打招呼', 14, '在上野和熊猫打了招呼'), hachiko: use('tokyo', '摸摸八公', 14, '在涩谷陪八公等了一会儿'),
  wheel: ['tokyo', async function (turn) {
    const o = get('tokyo'); const d = Wheel.door(); await this.walk(turn, Walk.open(o, d)); await this.emptyHand(); const k = Wheel.lowest(Date.now()); const at = () => Wheel.seat(Date.now(), 0, k)
    const s = at(); await this.onto(turn, [s.pos.x, s.pos.y, s.pos.z], s.yaw, `sit+cab0+wheel${k}`); const until = Date.now() + Wheel.ROUND * 1000
    while (Date.now() < until) { const n = at(); const p = this.at.pos; const far = Math.hypot(n.pos.x - p.x, n.pos.y - p.y, n.pos.z - p.z); const k = Math.min(1, 0.4 / (far || 1)); Object.assign(p, { x: p.x + (n.pos.x - p.x) * k, y: p.y + (n.pos.y - p.y) * k, z: p.z + (n.pos.z - p.z) * k }); this.at.yaw = n.yaw; this.check(turn); await sleep(100) } // the cabin went on while she stepped in: she catches up with it
    await this._rise(turn); return '在台场坐了一圈摩天轮，看到了整个东京'
  }],
  sky: ['tokyo', async function (turn) { // up to the roof over Shibuya, about there, and down again
    const o = get('tokyo'); if (!Roof.aloft(this.at.pos)) await Roof.up(this, turn)
    for (const [x, z, look, secs] of [[0, 2.6, PI, 14], [-2.7, 2.7, PI * 0.75, 16], [0, 0.4, 0, 5]]) { const p = Walk.on(o, Lookout.PLACE, [x, Lookout.HIGH, z], look); await this.glide(turn, p.x, Lookout.Y, p.z, 1.6); this.at.yaw = p.yaw; if (secs > 9) this.pose = 'peer'; await this.wait(turn, secs); this.pose = '' }
    await Roof.down(this, turn); return '坐玻璃电梯上了涩谷的 SHIBUYA SKY，在天台上看了整个东京'
  }],
  ramen: sit('tokyo', '坐下吃拉面', 36, '在拉面馆的吧台吃了一碗拉面'), cats: sit('tokyo', '坐下陪猫', 40, '在猫咖和五只猫坐了好一会儿'), karaoke: use('tokyo', '唱一首', 40, '在卡拉OK包间唱了好几首歌'), records: sit('tokyo', '坐下试听', 36, '在唱片店的试听角听了一张唱片'),
  manga: use('tokyo', '翻翻漫画', 34, '在秋叶原的漫画店看了漫画'), vintage: use('tokyo', '试件外套', 20, '在原宿的古着店试了外套'), bakery: use('tokyo', '买个红豆包', 22, '在面包店吃了刚出炉的红豆包'), footbath: sit('tokyo', '泡泡脚', 44, '在足汤泡了脚'),
  fireworks: sit('tokyo', '坐看烟花', 60, '坐在隅田川边看了烟花'), goldfish: use('tokyo', '捞金鱼', 24, '在花火大会捞了金鱼'), oden: use('tokyo', '挑关东煮', 26, '在便利店吃了关东煮'),
  aquarium: sit('tokyo', '坐下看企鹅', 40, '在池袋的水族馆坐着数企鹅'), glowtank: use('tokyo', '数水母', 26, '在池袋的水族馆看了会儿发光的水母'), gallery: sit('tokyo', '坐下赏画', 36, '在六本木的美术馆坐着看画'),
  weather: use('tokyo', '报天气', 24, '在台场的电视台站到天气图前，假装播了一次天气预报'), photobooth: use('tokyo', '拍大头贴', 18, '在涩谷 104 拍了大头贴'), latte: use('tokyo', '喝拿铁', 26, '在虎之门之丘的咖啡吧喝了拿铁'),
  bento: use('tokyo', '挑份便当', 20, '在东京站挑了一份便当'), towers: use('tokyo', '投币望远', 22, '在东京塔用望远镜看了东京'), arena: sit('tokyo', '坐下观战', 36, '在两国国技馆看了一场相扑'),
  // in Kyoto (page/kyoto_spots.js)
  matcha: sit('kyoto', '坐下吃和果子', 40, '在京都的月见庵吃了和果子、喝了抹茶'), yudofu: sit('kyoto', '坐下吃汤豆腐', 40, '在京都的冬庵围着小砂锅吃了汤豆腐'), rockgarden: sit('kyoto', '坐下看石庭', 40, '在京都的龙雪院檐廊上看了石庭'),
  raking: use('kyoto', '耙沙', 26, '在京都的龙雪院给石庭耙了水纹'), koi: use('kyoto', '喂锦鲤', 20, '在京都的金阁寺池边喂了锦鲤'), torii: use('kyoto', '数鸟居', 24, '在京都的千本鸟居里数了鸟居'), stagelook: use('kyoto', '从舞台上往下看', 26, '在京都的清水舞台上看了整座小城'),
  bamboowind: use('kyoto', '听竹子', 26, '在京都岚山的竹林里听了竹子响'), maplebridge: use('kyoto', '在桥上看红叶', 26, '在京都的渡月桥上看了红叶'), steppingstones: use('kyoto', '蹲在飞石上看水', 24, '在京都鸭川的乌龟飞石上看了水'), greatbell: use('kyoto', '敲钟', 16, '在京都的四季之树背后敲了大梵钟'),
  poemcards: sit('kyoto', '坐下玩歌牌', 40, '在京都的红叶亭玩了一局歌牌'), maplefall: use('kyoto', '看瀑布', 26, '在京都的红叶亭外廊上看了瀑布和红叶'),
  kimono: use('kyoto', '试和服', 26, '在京都的花衣试穿了和服'), umbrellashop: sit('kyoto', '画一把伞', 40, '在京都的和伞铺画了一把油纸伞'), incensepaper: use('kyoto', '闻香', 24, '在京都的香与纸小店闻了香'), teabooks: sit('kyoto', '坐下翻旧书', 40, '在京都的茶与旧书铺里翻了旧书'), hotfoot: sit('kyoto', '坐到池边泡脚', 40, '在京都的山茶汤泡了脚'),
  // in the valley
  buns: use('bamboo', '买个包子', 20, '在包子铺吃了热包子'), candy: use('bamboo', '买糖画', 20, '买了一支糖画'), incense: use('bamboo', '上炷香', 14, '在山顶的道观前上了一炷香'), drum: use('bamboo', '敲大鼓', 10, '在武馆敲了大鼓'),
  kungfu: use('bamboo', '练功', 26, '在武馆的院子里跟着练了一套功夫'),
  // under the sea
  icecream: use('sponge', '买冰淇淋', 20, '在比奇堡的沙滩吃了冰淇淋'), sundae: use('sponge', '来一杯圣代', 24, '在比奇堡市的花生派对船吃了一杯大圣代'), movie: use('sponge', '买电影票', 30, '在比奇堡市的影院看了一场《美人鱼战士》'), license: use('sponge', '考驾照', 24, '去比奇堡驾校考了船车驾照'), coin: use('sponge', '往水池里扔硬币', 14, '在市政厅前的海马铜像边许了愿'),
  rockdoor: use('sponge', '敲敲大石头', 12, '去敲了敲派大星的石头'),
  // the small planet, the two suns
  throne: sit('prince', '坐上国王的宝座', 30, '坐到国王的宝座上，假装下了一道命令'), lamp: use('prince', '帮忙点灯', 14, '帮点灯人点了灯'), sheep: use('prince', '往箱子里看', 12, '从洞里看了看箱子里的绵羊'),
  bluemilk: use('wars', '喝一杯蓝牛奶', 22, '在双日星的小酒馆喝了蓝牛奶'), parts: use('wars', '挑零件', 14, '在双日星的集市上挑了零件')
}
module.exports = { DO: Object.fromEntries(Object.entries(TRIPS).map(([k, [, f]]) => [k, f])), WHERE: Object.fromEntries(Object.entries(TRIPS).map(([k, [key]]) => [k, key])) }
