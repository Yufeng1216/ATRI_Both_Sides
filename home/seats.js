// Where you can sit or lie down on the planets, and what it is called. `at`: where you are then,
// x and z counted from the middle of the planet (her home: from the world's own 0, 0); `yaw`: which way you
// look (0 is north, -z); `pose`: page/people.js; `look`: where the camera looks then, if not the same way; `tilt`: how far up.
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Spots = require('./page/spots')
const Train = require('./page/train')
const Sites = require('./page/tokyo_sites')
const Hotel = require('./page/tokyo_hotel_up')
const Mansion = require('./page/tokyo_mansion')
const Cellars = require('./page/cellars')
const Arches = require('./page/arches')
const KyotoSpots = require('./page/kyoto_spots')
const Family = require('./page/tokyo_family')
// in the shops: what one does on most of their seats, instead of only sitting there (page/tokyo_inside.js)
const SHOPS = {
  ramen: ['坐下吃拉面', '坐在吧台前吃拉面', 'sit+tea', 'noodles'], cats: ['坐下陪猫', '坐在沙发上陪猫', 'sit'], records: ['坐下试听', '坐在试听角听唱片', 'sit'],
  karaoke: ['坐下点歌', '坐在包间的沙发上点歌', 'sit'], bakery: ['坐下吃面包', '坐在窗边吃红豆面包', 'sit+tea', 'baozi'], footbath: ['泡泡脚', '坐在长凳上泡脚', 'sit']
}
const Shelters = require('./page/shelters')

const PI = Math.PI; const REACH = 1.7
// the same for a seat in something that stands at [x, z, turned] on the ball, in that thing's own measure (Walk.on)
const inside = (key, place, [x, y, z], yaw, seat) => { const o = Planet.get(key); const p = Walk.on(o, place, [x, y, z], yaw); return { ...seat, ...(seat.look === undefined ? {} : { look: p.yaw + seat.look - yaw }), at: [p.x - o.mid[0], p.y, p.z - o.mid[1]], yaw: p.yaw } }
const far = (x, z, a, key) => Walk.far(Planet.get(key), [x, z, a])
const SEATS = {
  home: [
    { say: '弹钢琴', does: '坐在小屋里弹钢琴', at: [10.6, 64.3, -4.9], yaw: -PI / 2, pose: 'sit+piano' },
    { say: '坐到书桌前', does: '坐在小屋的书桌前', at: [8.35, 64.3, -6.8], yaw: 0, pose: 'sit' },
    { say: '坐到梳妆台前', does: '坐在小屋的梳妆台前', at: [10.5, 64.3, -6.65], yaw: 0, pose: 'sit' },
    { say: '躺下睡觉', does: '躺在小屋的贝壳床靠右的那一半', at: [6.54, 64.62, -5.5], yaw: PI, pose: 'sleep' },
    { say: '荡秋千', does: '在花树下荡秋千', at: [-3.5, 64.6, -5.6], yaw: PI, pose: 'swing' },
    { say: '坐下喝茶', does: '坐在院子的茶桌边喝茶', at: [1.7, 64.25, -3.5], yaw: PI / 2, pose: 'sit+tea', item: 'cup' },
    { say: '坐下喝茶', does: '坐在院子的茶桌边喝茶', at: [-0.7, 64.25, -3.5], yaw: -PI / 2, pose: 'sit+tea', item: 'cup' },
    { say: '坐到野餐毯上', does: '坐在草地的野餐毯上', at: [-4.9, 63.98, 7.3], yaw: 0.6, pose: 'floor' },
    { say: '躺椅上坐会儿', does: '坐在沙滩遮阳伞下的躺椅上', at: [-8.6, 63.3, 12.75], yaw: PI + 0.15, pose: 'sit' },
    { say: '坐下看海', does: '坐在栈桥尽头看海', at: [2.5, 63.85, 20.75], yaw: PI, pose: 'sit' },
    { say: '坐到长椅上', does: '坐在旧巴士站的长椅上', at: [36.8, 64.28, 9.7], yaw: 0, pose: 'sit' },
    { say: '看望远镜', does: '在小山上看望远镜', at: [-10.95, 67, -5.75], yaw: -0.54, pose: 'peer' }
  ],
  prince: [{ say: '坐到小王子的椅子上', does: '坐在小王子的椅子上看星星', at: [3.8, 64.32, 1.6], yaw: -1.2, pose: 'sit' },
    inside('prince', Spots.prince.throne, [0, 0.86, 0.1], PI, { say: '坐上国王的宝座', does: '坐在B-612背面国王的宝座上', pose: 'sit' })],
  sponge: [
    { say: '坐下', does: '坐在汉堡店外面的桌边', at: [6.5, 64.1, 12.09], yaw: 1.07, pose: 'sit+tea', item: 'burger' },
    { say: '坐下', does: '坐在汉堡店外面的桌边', at: [5.59, 64.1, 10.58], yaw: PI, pose: 'sit+tea', item: 'burger' },
    // the benches of the city's main street
    ...[[3.94, 5.16, 3.219], [13.24, -1.98, -0.226]].map((q) => inside('sponge', far(...q, 'sponge'), [0, 0.25, 0.02], PI, { say: '坐会儿', does: '坐在比奇堡市大街的长椅上看船车', pose: 'sit' }))
  ],
  wars: [
    { say: '坐到火堆边', does: '坐在双日星的火堆边', at: [-0.72, 64.2, 0.5], yaw: -PI / 2, pose: 'sit' },
    { say: '坐到火堆边', does: '坐在双日星的火堆边', at: [0.49, 64.2, -0.72], yaw: PI, pose: 'sit' }
  ],
  tokyo: [
    ...[0, 1, 2].map((i) => inside('tokyo', Sites.at('picnic', i), [0, -0.02, 0], 0, { say: '坐下赏花', does: '坐在上野公园的蓝垫子上赏花', pose: 'floor' })),
    // your flat, ひまわり荘 101
    inside('tokyo', Spots.tokyo.flat, [-1.86, 0.58, -0.42], PI, { say: '躺下睡觉', does: '躺在东京公寓自己的床上', pose: 'sleep', look: 0.9 }),
    inside('tokyo', Spots.tokyo.flat, [0.05, 0.14, 0.45], 0, { say: '坐进暖桌打游戏', does: '坐在东京公寓的暖桌边打游戏', pose: 'floor+write', item: 'pad' }),
    inside('tokyo', Spots.tokyo.flat, [0.95, 0.14, -0.35], PI / 2, { say: '坐进暖桌', does: '坐在东京公寓的暖桌边吃橘子', pose: 'floor+tea', item: 'orange', look: 0.5 }),
    inside('tokyo', Spots.tokyo.flat, [-1.5, 0.35, 0.98], PI, { say: '坐到书桌前', does: '坐在东京公寓的书桌前', pose: 'sit+write' }),
    // the alley of little bars in Shinjuku: six to a side
    ...[-1, 1].flatMap((s) => [-1.8, -1.2, -0.3, 0.3, 1.2, 1.8].map((x) => inside('tokyo', Spots.tokyo.alley, [s * 2.0 - s * 0.7, 0.31, s * x], s * -PI / 2, { say: '坐下吃烤串', does: '坐在新宿思い出横丁的吧台前吃烤串', pose: 'sit+tea', item: 'yakitori' }))),
    ...[-0.9, 0, 0.9].map((x) => inside('tokyo', Spots.tokyo.sushi, [x, 0.47, 1.0], 0, { say: '坐下吃寿司', does: '坐在秋叶原的寿司吧台前吃寿司', pose: 'sit+tea', item: 'sushi' })),
    ...[-1, 1].map((s) => inside('tokyo', Spots.tokyo.terrace, [s * 0.78, 0.23, 0], s * PI / 2, { say: '坐下吃芭菲', does: '坐在歌舞伎町女仆咖啡厅门口吃草莓芭菲', pose: 'sit+tea', item: 'parfait' })),
    // in the houses one can go into, and up on the roof over Shibuya
    ...Sites.houses().flatMap(({ name, key, place, seats, top }) => [...seats, ...(top ? top.seats : [])].map(({ at: [x, y, z], look: [u, v], say, does, pose }) => {
      const [own, told, how, item] = SHOPS[name] && !does.includes('街景') ? SHOPS[name] : [say, does, pose]; const yaw = Math.atan2(-u, -v)
      return inside('tokyo', place, [x, y - 0.24, z], yaw, { say: own, does: Sites.told(name, key, told), pose: how, ...(item ? { item } : {}), ...(pose === 'sleep' ? { look: yaw } : {}) })
    })),
    // the three rooms of the theme hotel in Shibuya: only yours, she never goes in there (private.js)
    ...[[-2.67, 0.5, -0.85, '在涩谷城堡酒店101星空房的圆床上'], [-0.4, 0.5, -0.9, '在涩谷城堡酒店102海底房的贝壳床上'], [1.83, 0.3, -0.9, '在涩谷城堡酒店103和风房的被褥上']].map(([x, y, z, where]) => inside('tokyo', Sites.at('hotel'), [x, y - 0.16, z], PI, { say: '躺下休息', does: `躺${where}休息`, pose: 'sleep', look: 0.6 })),
    // and its upper storeys (tokyo_hotel_up.js)
    ...Hotel.SEATS.map(({ at: [x, y, z], look: [u, v], say, does, pose }) => { const yaw = Math.atan2(-u, -v); return inside('tokyo', Sites.at('hotel'), [x, y - 0.16, z], yaw, { say, does, pose, ...(pose === 'sleep' ? { look: yaw } : {}) }) }),
    // the tower of flats at the bay, and what lies under the streets
    ...Mansion.SEATS.map(({ at: [x, y, z], look: [u, v], say, does, pose, item }) => { const yaw = Math.atan2(-u, -v); return inside('tokyo', Sites.at('mansion'), [x, y - 0.16, z], yaw, { say, does, pose, ...(item ? { item } : {}), ...(pose === 'sleep' ? { look: yaw } : {}) }) }), ...Cellars.seats(),
    ...Arches.SIT.map(([x, z, s]) => inside('tokyo', Arches.tokyo(), [x, 0.2, z], s * -PI / 2, { say: '坐下喝一杯', does: '坐在れんが横丁的啤酒箱桌边喝汽水、听电车开过', pose: 'sit+tea', item: 'soda' })), ...Arches.STOOL.map(([x, z]) => inside('tokyo', Arches.tokyo(), [x, 0.2, z], 0, { say: '坐到吧台前', does: '坐在れんが横丁拱洞里的吧台前吃烤串', pose: 'sit+tea', item: 'yakitori' })),
    ...Family.seats(), // in the homes of those who live here
    // the benches under the ginkgo trees of the university
    ...[0, 1, 2].flatMap((i) => [-0.35, 0.35].map((x) => inside('tokyo', Sites.at('campusbench', i), [x, 0.44, 0.02], Math.PI, { say: '坐在银杏树下', does: '坐在东大银杏道的长椅上', pose: 'sit' }))),
    ...require('./page/tokyo_nooks').seats(Sites, (place, at, yaw, seat) => inside('tokyo', place, at, yaw, seat)),
    ...require('./page/tokyo_hanabi_time').site(Sites.at('hanabi')).seats, ...require('./page/tokyo_park').seats(), // by the river for the fireworks, and in the open house of Ginza
    // the bench under the roof of every station (tokyo_rail.js)
    ...Train.STOPS.map((s, i) => inside('tokyo', Sites.station(i), [2.6, 0.25, 1.72], PI, { say: '坐下等电车', does: `坐在${s.name}站的长椅上等电车`, pose: 'sit' })),
    ...[-1, 1].map((s) => inside('tokyo', Spots.tokyo.owl, [s * 1.75, 0.32, 0.1], PI - s * 0.25, { say: '坐会儿', does: '坐在池袋猫头鹰像旁边的长椅上', pose: 'sit' }))
  ],
  kyoto: KyotoSpots.seats(),
  bamboo: [
    ...[-5.3, -4.3, -3.3].map((z) => ({ say: '坐下吃面', does: '坐在面馆的柜台前吃汤面', at: [-2.85, 64.42, z], yaw: PI / 2, pose: 'sit+tea', item: 'noodles' })),
    ...[[-1.2, 0.5], [1.25, 0.6], [0, -0.7]].flatMap(([x, z]) => [-1, 1].map((s) => inside('bamboo', Spots.bamboo.tea, [x + s * 0.6, 0.47, z], s * PI / 2, { say: '坐下喝茶', does: '坐在茶馆里喝盖碗茶', pose: 'sit+tea', item: 'cup' }))),
    { say: '坐到银杏树下', does: '坐在银杏树下的石凳上', at: [-2.87, 64, 10.63], yaw: -0.628, pose: 'sit' }
  ]
}
for (const key of Object.keys(Shelters.AT)) for (const q of Shelters.SIT(key)) SEATS[key].push({ say: '坐下等车', does: '坐在大肥鱼巴士的候车亭里', pose: 'sit', at: q.at, yaw: q.yaw, look: q.look, ...(key === 'wars' ? { tilt: 0.14 } : {}) }) // (tilt: under the edge of the tent)
for (const [key, list] of Object.entries(SEATS)) if (key !== 'home') { const [x, z] = Planet.get(key).mid; for (const s of list) s.at = [s.at[0] + x, s.at[1], s.at[2] + z] }

// The free seat closest to you, or null. other: where she is; her seat is hers. (`own`: only for those who live there)
function near (key, p, other) {
  const o = Planet.get(key); let best = null; let least = REACH
  for (const s of SEATS[key] || []) {
    if (s.own) continue; const [x, y, z] = s.at; const far = Walk.apart(o, p, { x, z }); if (far >= least || Math.abs(y - p.y) > 2) continue
    if (other && Walk.apart(o, other, { x, z }) < 0.75) continue
    best = s; least = far
  }
  return best
}
module.exports = { SEATS, near }
