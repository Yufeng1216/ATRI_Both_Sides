// What she can do on her planet. Which of these she does, and when, is up to the model
// (app/home_plan.py has the list it chooses from); `more` is what the model made for it: a
// letter, a picture, an outfit. Each returns a line saying what really
// came of it. `this` is her body (body.js).
const { Vec3 } = require('vec3')
const { PLACES, SEA } = require('./island')
const { sleep } = require('./sleep')
const { get, of } = require('./page/planet')
const Tabby = require('./page/tabby')
const Train = require('./page/train')
const Bullet = require('./bullet_ride')
const Walk = require('./page/walk')
const NPCS = require('./npcs.json')
const Trips = require('./outings')
const Sites = require('./page/tokyo_sites')
const { SEATS } = require('./seats')
const { ride } = require('./passenger')

const PI = Math.PI
const tokyo = (ward, x, z, y = 64) => { const p = Sites.spot(ward, x, z); const { mid } = get('tokyo'); return [mid[0] + p[0], y, mid[1] + p[1]] } // a spot of one of Tokyo's wards
const pick = (list) => list[Math.floor(Math.random() * list.length)]
const mix = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
const FLOWERS = { cornflower: '矢车菊', white_tulip: '白色郁金香', oxeye_daisy: '滨菊', azure_bluet: '茜草花', pink_tulip: '粉色郁金香', lily_of_the_valley: '铃兰', blue_orchid: '蓝兰花' }
const OUTFITS = { sailor: '水手服', sundress: '蓝色连衣裙和草帽', yukata: '牵牛花浴衣', swimsuit: '水手领连体泳装', pajamas: '星星睡衣',
  spring: '春天的樱花野餐裙', summer: '夏天的海风裙裤和船锚帽', autumn: '秋天的橡果斗篷', winter: '冬天的牛角扣大衣和红围巾' }
const SEASON = () => ['winter', 'spring', 'summer', 'autumn'][Math.floor((new Date().getMonth() + 1) % 12 / 3)]
const PLAIN = ['sailor', 'sundress', 'yukata'] // what she picks from by herself, and what the season asks for
const FISH = { cod: '鳕鱼', salmon: '鲑鱼', tropical_fish: '热带鱼', pufferfish: '河豚' }

const DO = {
  // ----- at home -----
  async comb (turn) { await this.seat(turn, [9, 64, -6], [10.5, 64.3, -6.65], 0, 'sit+comb', 'comb'); await this.wait(turn, 24); return '在梳妆台前把长头发梳顺了' },
  async dress (turn, { outfit }) {
    const now = OUTFITS[outfit] ? outfit : pick([...PLAIN, SEASON(), SEASON()].filter((o) => o !== this.outfit))
    await this.go(turn, [9, 64, -6], 1); await this.emptyHand(); await this.look(new Vec3(10.5, 65.5, -7.5)); await this.wait(turn, 1.5)
    this.outfit = now; this.pose = 'dance'; await this.wait(turn, 3.2); this.pose = ''
    await this.seat(turn, [9, 64, -6], [10.5, 64.3, -6.65], 0, 'sit'); await this.wait(turn, 6)
    return `换上了${OUTFITS[now]}，对着镜子转了一圈`
  },
  async piano (turn) { await this.seat(turn, [9, 64, -5], [10.6, 64.3, -4.9], -PI / 2, 'sit+piano'); await this.wait(turn, 45); return '弹了一首钢琴曲' },
  async desk (turn) { await this.seat(turn, [8, 64, -6], [8.35, 64.3, -6.8], 0, 'sit+write', 'pen'); await this.wait(turn, 32); return '趴在书桌上写写画画了一会儿' },
  async read (turn) { await this.go(turn, [9, 64, -7], 1); await this.wait(turn, 1.5); await this.seat(turn, [8, 64, -6], [6.9, 64.45, -6.1], -PI / 2, 'sit+read', 'book'); await this.wait(turn, 50); return '从书架上拿了本书，坐在床边看了一会儿' },
  async tidy (turn) {
    await this.stand(turn, [7, 64, -6], [6, 64.6, -7], 'pick'); await this.wait(turn, 7)
    await this.seat(turn, [7, 64, -6], [6.9, 64.45, -6.1], -PI / 2, 'sit+hug', 'whale'); await this.wait(turn, 16)
    return '铺好了床，抱着鲸鱼玩偶坐了一会儿'
  },
  async sleep (turn) {
    const day = this.outfit; this.outfit = 'pajamas'
    try { await this.seat(turn, [7, 64, -6], [5.66, 64.62, -5.5], PI, 'sleep'); await this.wait(turn, 300) } finally { this.outfit = day }
    return '在贝壳床上睡了一觉'
  },

  // ----- the garden -----
  async letter (turn) {
    await this.seat(turn, [8, 64, -6], [8.35, 64.3, -6.8], 0, 'sit+write', 'pen'); await this.wait(turn, 18)
    await this.stand(turn, [12, 64, 2], [11.6, 65.2, 0.9], '', 'letter'); await this.wait(turn, 2)
    this.swing(); await this.wait(turn, 0.6); this.item = ''; this.pose = 'wave'; await this.wait(turn, 3)
    return '写了一封信，投进了鲸鱼信箱'
  },
  async water (turn) {
    let n = 0
    for (const [x, z, fx, fz] of mix([[3, 0, 3.4, -1.4], [13, 0, 12.6, -1.2], [-2, 4, -1.5, 3.2], [2, 5, 1, 4.4], [10, 7, 10.2, 6], [18, 1, 18.3, -0.5]]).slice(0, 3)) {
      await this.stand(turn, [x, 64, z], [fx, 64.3, fz], 'pour', 'can'); await this.wait(turn, 9); n++
    }
    return `提着水壶浇了 ${n} 处绣球花`
  },
  async flowers (turn) { // the garden slowly fills up; then she picks a bunch from it
    const at = (p) => this.bot.blockAt(p)?.name
    const grown = this.spots(PLACES.garden).filter((p) => FLOWERS[at(p)])
    const free = this.spots(PLACES.garden).filter((p) => at(p) === 'air' && at(p.offset(0, -1, 0)) === 'grass_block')
    if (grown.length < 40 && free.length) {
      let n = 0; const kind = pick(Object.keys(FLOWERS)); const middle = pick(free)
      for (const p of free.sort((a, b) => a.distanceTo(middle) - b.distanceTo(middle)).slice(0, 4)) { await this.go(turn, p, 2); if (await this.put(turn, kind, p)) n++; await this.wait(turn, 0.8) }
      return n ? `在花园里种了 ${n} 株${FLOWERS[kind]}` : '在花园里转了转，没找到想种花的地方'
    }
    let n = 0
    for (const p of mix(grown).slice(0, 4)) { await this.go(turn, p, 1); await this.emptyHand(); if (await this.dig(turn, p)) n++; await this.wait(turn, 0.6) }
    this.item = 'flowers'; await this.wait(turn, 12)
    return `从花园里摘了 ${n} 朵花，扎成一小束`
  },
  async laundry (turn) { await this.stand(turn, [16, 64, -5], [16, 66, -6], 'hang', 'dress'); await this.wait(turn, 16); await this.stand(turn, [18, 64, -5], [18, 66, -6], 'hang'); await this.wait(turn, 12); return '把洗好的裙子和袜子晾到了海风里' },
  async swing (turn) { await this.seat(turn, [-4, 64, -4], [-3.5, 64.6, -5.6], PI, 'swing'); await this.wait(turn, 40); return '在花树下荡了会儿秋千' },
  async paint (turn, { title }) {
    await this.stand(turn, [-10, 64, 3], [-8.5, 65.4, 4.4], 'paint', 'brush'); await this.wait(turn, 14)
    if (this.picture) this.view.tell('picture', this.picture)
    await this.wait(turn, 22); return title ? `画了一幅画，叫《${title}》` : '在画架前画了一幅画'
  },
  async tea (turn) {
    const you = this.master()
    await this.seat(turn, [2, 64, -2], [1.7, 64.25, -3.5], PI / 2, 'sit+tea', 'cup'); await this.wait(turn, 20); this.item = 'cake'; await this.wait(turn, 18)
    return you ? '和主人一起喝了下午茶，吃了草莓蛋糕' : '喝了茶，还吃了一小块草莓蛋糕'
  },
  async picnic (turn) { await this.seat(turn, [-4, 64, 5], [-4.9, 63.98, 7.3], 0.6, 'floor+tea', 'cup'); await this.wait(turn, 38); return '带着兔子玩偶在格子毯上野餐' },
  async rabbits (turn) {
    await this.go(turn, [-12, 64, 1], 1); const all = Object.values(this.bot.entities).filter((e) => e.name === 'rabbit')
    await this.emptyHand(); this.item = 'carrot'
    for (const r of all.slice(0, 4)) { await this.look(r.position.offset(0, 0.3, 0)); this.swing(); await this.wait(turn, 5) }
    return all.length ? `给 ${all.length} 只兔子喂了胡萝卜` : '去看兔子，它们都躲起来了'
  },
  async cat (turn) {
    const look = () => Object.values(this.bot.entities).find((e) => e.name === 'cat'); if (!look()) await this.go(turn, [4, 64, 3], 2) // from far away she cannot see it
    const cat = look()
    if (!cat) return '到处找小白猫，没找到'
    await this.emptyHand()
    for (let i = 0; i < 4; i++) { await this.go(turn, cat.position.floored(), 2); if (cat.position.distanceTo(this.place()) < 3) break }
    const p = this.place()
    await this.look(cat.position.offset(0, 0.3, 0)); this.pose = 'pick'; await this.wait(turn, 5)
    this.seated = true; this.at.pitch = 0; this.pose = 'floor'
    for (let i = 0; i < 24; i++) { const c = cat.position; this.at.yaw = Math.atan2(-(c.x - p.x), -(c.z - p.z)); await this.wait(turn, 1) }
    return '坐在草地上陪小白猫玩了一会儿'
  },
  async dance (turn) { await this.go(turn, this.planet().spawn, 1); await this.emptyHand(); this.pose = 'dance'; await this.wait(turn, 24); this.pose = 'wave'; await this.wait(turn, 3); return '在草地上转着圈跳了支舞' },
  async bubbles (turn) { { const [x, y, z] = this.planet().spawn; await this.stand(turn, [x, y, z], [x, 68, z + 14], 'blow', 'wand') }; await this.wait(turn, 32); return '吹了好多肥皂泡，看它们飘到天上去' },
  async stars (turn) { await this.settle(turn, [-11, 67, -6], [-10, 68.6, -9], ''); await this.emptyHand(); await this.onto(turn, [-10.95, 67, -5.75], -0.54, 'peer'); await this.wait(turn, 34); return '用望远镜看了星星' },
  async lighthouse (turn) { await this.settle(turn, [-13, 67, -7], [10, 62, 30], ''); await this.emptyHand(); await this.wait(turn, 24); return '爬到灯塔边，看了看整颗萝卜星' },

  // ----- the shore -----
  async fish (turn) {
    await this.settle(turn, PLACES.pier, [2.5, SEA, 23.5], 'fish')
    await this.take('fishing_rod')
    const bag = () => { const n = {}; for (const i of this.bot.inventory.items()) n[i.name] = (n[i.name] || 0) + i.count; return n }
    const start = bag()
    for (let tries = 0; tries < 2; tries++) {
      await this.bot.look(PI, -0.35, true); this.swing()
      let done = null; this.bot.fish().then(() => { done = true }, () => { done = false })
      const until = Date.now() + 40000
      while (done === null && Date.now() < until) { if (turn !== this.turn) { this.bot.activateItem(); this.check(turn) } await sleep(200) }
      if (done === null) this.bot.activateItem()
      this.swing(); await this.wait(turn, 1.5)
    }
    const got = Object.entries(bag()).filter(([k, n]) => FISH[k] && n > (start[k] || 0)).map(([k, n]) => { this.server.run(`clear ${this.name} ${k}`); return `${n - (start[k] || 0)} 条${FISH[k]}` })
    return got.length ? `在栈桥上钓到了${got.join('、')}，看了看又放回海里` : '在栈桥上钓了会儿鱼，一条也没上钩'
  },
  async sail (turn) {
    await this.go(turn, [9, 63, 13], 1); await this.emptyHand(); const berth = [9, 63.02, 16.6]; const mid = [3.5, 29]; const shore = this.place()
    await this.onto(turn, berth, 0, 'sail+sit'); const sail = async (x, z) => { // she and the boat (page/props.js) are one
      const me = this.at.pos; const from = [me.x, me.z]; const n = Math.max(1, Math.round(Math.hypot(x - from[0], z - from[1]) / 0.16)); if (n > 1) this.at.yaw = Math.atan2(-(x - from[0]), -(z - from[1]))
      for (let i = 1; i <= n; i++) { this.check(turn); me.x = from[0] + (x - from[0]) * i / n; me.z = from[1] + (z - from[1]) * i / n; await sleep(100) }
    }
    const at = (a) => [mid[0] + Math.cos(a) * 8.6, mid[1] + Math.sin(a) * 6]; await sail(...at(0))
    for (let i = 1; i <= 270; i++) { const a = 2 * PI * i / 270; this.at.yaw = Math.atan2(Math.sin(a) * 8.6, -Math.cos(a) * 6); const [x, z] = at(a); this.check(turn); Object.assign(this.at.pos, { x, z }); await sleep(100) } // once round, out beyond the pier
    await sail(berth[0], berth[2]); this.pose = 'sit'; await this.glide(turn, shore.x, shore.y, shore.z); this.seated = false; this.pose = ''
    return '驾着小帆船在海湾外面绕了一圈'
  },
  async swim (turn) {
    await this.go(turn, [-5, 63, 13], 1); await this.emptyHand()
    for (const p of [[-3, 62, 17], [6, 62, 20], [9, 62, 17]]) { await this.go(turn, p, 2); await this.wait(turn, 1.5) }
    await this.go(turn, [-6, 63, 12], 1); return '换上泳装，在海湾里游了一圈'
  },
  async shells (turn) {
    let n = 0
    for (const [x, z] of mix([[-9, 14], [-10, 12], [-5, 11], [8, 10], [12, 12], [15, 14]]).slice(0, 4)) {
      await this.go(turn, [x, 63, z], 1); await this.emptyHand(); this.pose = 'pick'; await this.wait(turn, 3); this.pose = ''; this.item = 'shell'; n++; await this.wait(turn, 2.5)
    }
    return `沿着沙滩捡了 ${n} 个贝壳`
  },
  async castle (turn) { // the old sandcastle makes room for the next
    const [x, y, z] = PLACES.castle
    const at = (dx, dy, dz) => new Vec3(x + dx, y + dy, z + dz)
    const plan = pick([
      { name: '四个塔的沙堡', blocks: [[0, 0, 0], [2, 0, 0], [0, 0, 2], [2, 0, 2], [1, 0, 0], [1, 0, 2], [0, 0, 1], [0, 1, 0], [2, 1, 0], [0, 1, 2], [2, 1, 2]] },
      { name: '小金字塔', blocks: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 0, 1], [1, 0, 1], [2, 0, 1], [0, 0, 2], [1, 0, 2], [2, 0, 2], [1, 1, 1]] },
      { name: '一只方方的沙猫', blocks: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0], [0, 2, 0], [2, 2, 0]] }])
    const old = []
    for (let dy = 3; dy >= 0; dy--) for (let dx = 0; dx < 3; dx++) for (let dz = 0; dz < 3; dz++) if (this.bot.blockAt(at(dx, dy, dz))?.name === 'cut_sandstone') old.push(at(dx, dy, dz))
    const by = [x + 3, y, z + 1]
    await this.go(turn, by, 1)
    if (old.length) { await this.take('iron_shovel'); for (const p of old) { await this.dig(turn, p); await sleep(80) } }
    let n = 0
    for (const [dx, dy, dz] of plan.blocks) {
      if (this.bot.entity.position.distanceTo(at(dx, dy, dz)) > 4.4) await this.go(turn, by, 1)
      if (await this.put(turn, 'cut_sandstone', at(dx, dy, dz))) n++
      await this.wait(turn, 0.7)
    }
    return n >= plan.blocks.length - 1 ? `${old.length ? '推倒旧的，' : ''}在沙滩上堆了${plan.name}` : `在沙滩上堆${plan.name}，只堆了一半`
  },
  async sunbathe (turn) { await this.seat(turn, [-7, 63, 13], [-8.6, 63.3, 12.75], PI + 0.15, 'sit'); await this.wait(turn, 36); return '在蓝白遮阳伞下的躺椅上晒太阳' },
  async bottle (turn) {
    await this.seat(turn, [2, 64, 19], [2.5, 63.85, 20.75], PI, 'sit+write', 'pen'); await this.wait(turn, 16)
    await this.stand(turn, [2, 64, 20], [2.5, 63, 30], '', 'bottle'); await this.wait(turn, 2); this.swing(); await this.wait(turn, 0.4); this.item = ''; this.pose = 'wave'; await this.wait(turn, 5)
    return '写了张小纸条塞进漂流瓶，从栈桥扔进海里'
  },
  async sea (turn) { await this.seat(turn, [2, 64, 19], [2.5, 63.85, 20.75], PI, 'sit'); await this.wait(turn, 40); return '坐在栈桥尽头晃着腿看海' },
  async busstop (turn) { await this.go(turn, [30, 64, 5], 1); await this.wait(turn, 2); await this.seat(turn, [36, 64, 7], [36.8, 64.28, 9.7], 0, 'sit'); await this.wait(turn, 30); return '过桥走到星球那一边，在旧巴士站坐着吹风，看鲸鱼从天上游过去' },

  // ----- on the other planets (WHERE says which); she takes the whale bus there first -----
  async kite (turn) { await this.stand(turn, [4, 64, 3], [-12, 70, 3], 'kite'); await this.wait(turn, 44); return '在草地上放风筝，放得好高' },
  async rose (turn) { const [x, z] = get('prince').mid; await this.stand(turn, [x, 64, z + 1], [x + 0.5, 64.6, z - 0.6], 'pour', 'can'); await this.wait(turn, 14); await this.stand(turn, [x - 2, 64, z], [x + 0.2, 64.8, z - 0.6], ''); await this.wait(turn, 8); return '给小王子的玫瑰浇了水，还夸她今天很漂亮' },
  async volcano (turn) { const [x, z] = get('prince').mid; await this.stand(turn, [x - 4, 64, z - 4], [x - 5, 64.5, z - 4.8], 'pick'); await this.wait(turn, 12); await this.stand(turn, [x - 7, 64, z - 5], [x - 8.2, 64.5, z - 5.8], 'pick'); await this.wait(turn, 12); return '帮小王子给两座小火山扫了灰' },
  async sunset (turn) { const [x, z] = get('prince').mid; await this.seat(turn, [x + 2, 64, z + 2], [x + 3.8, 64.32, z + 1.6], -1.2, 'sit+dusk'); await this.wait(turn, 44); return '坐在小王子的椅子上，挪一挪椅子，看了好久黄色的星星' },
  async jellyfish (turn) { const [x, z] = get('sponge').mid; await this.stand(turn, [x + 1, 64, z - 14], [x + 4, 67, z - 17], 'net', 'net'); await this.wait(turn, 16); await this.stand(turn, [x - 3, 64, z - 16], [x, 67, z - 19], 'net', 'net'); await this.wait(turn, 12); return '在比奇堡抓到一只水母，又轻轻放走了' },
  async burger (turn) { const [x, z] = get('sponge').mid; await this.stand(turn, [x + 4, 64, z + 11], [x + 5.6, 65, z + 11.6], '', 'burger'); await this.wait(turn, 6); this.pose = 'tea'; await this.wait(turn, 18); return '在比奇堡的汉堡店吃了一个大汉堡' },
  async suns (turn) { const [x, z] = get('wars').mid; await this.seat(turn, [x - 2, 64, z + 7], [x - 1.6, 63.98, z + 7.4], 0, 'floor'); await this.wait(turn, 44); return '坐在双日星的沙地上，看两个太阳慢慢往下落' },
  async saber (turn) { const [x, z] = get('wars').mid; await this.stand(turn, [x - 1, 64, z + 6], [x - 1, 65, z + 12], 'saber', 'saber'); await this.wait(turn, 30); return '挥着会发光的剑练了一套剑法，嗡嗡响' },
  async tabby (turn) { // the bus with a parlour in its belly: wait at its stop, once round
    await this.stand(turn, tokyo('asakusa', 12.4, 0.8), tokyo('asakusa', 16, -0.6, 65), 'wave'); const at = () => Tabby.at(Date.now())
    const late = Date.now() + 1e3 * Tabby.ROUND + 5000; while (at().waits < 3 && Date.now() < late) { this.pose = at().left < 5 ? 'wave' : ''; await this.wait(turn, 0.5) }
    const seat = Tabby.seat(Date.now(), 0); await this.onto(turn, [seat.pos.x, seat.pos.y, seat.pos.z], seat.yaw, 'sit+cab0')
    do { const now = Tabby.seat(Date.now(), 0); Object.assign(this.at.pos, now.pos); this.at.yaw = now.yaw; this.check(turn); await sleep(100) } while (at().waits || at().left > 0.3)
    await this._rise(turn); return '坐在橘猫巴士的肚子里从浅草逛到米花町又逛回来，一路听它打呼噜'
  },
  async train (turn) { // from the station nearest to her: wait on the platform, a few stops along, off again there
    const o = get('tokyo'); const from = Train.STOPS.map((_, i) => [Walk.apart(o, this.at.pos, Train.platform(i)), i]).sort((a, b) => a[0] - b[0])[0][1]
    const spot = Train.platform(from, 1.2); await this.walk(turn, Walk.open(o, spot)); await this.emptyHand(); this.at.yaw = Walk.toward(o, this.at.pos, Train.rails(from))
    const here = () => [...Array(Train.TRAINS).keys()].find((k) => { const c = Train.at(Date.now(), k); return c.stop === from && c.waits > 4 && c.open === 1 }); const late = Date.now() + 1.2e3 * Train.ROUND; let k
    while ((k = here()) === undefined) { if (Date.now() > late) return '在站台上等了一会儿电车'; await this.wait(turn, 0.25) }
    const to = (from + 2 + Math.floor(Math.random() * 3)) % Train.STOPS.length; const seat = Train.seat(Date.now(), 0, k); await this.onto(turn, [seat.pos.x, seat.pos.y, seat.pos.z], seat.yaw, `sit+cab0+rail${k}`)
    for (;;) { const now = Train.seat(Date.now(), 0, k); Object.assign(this.at.pos, now.pos); this.at.yaw = now.yaw; this.check(turn); const c = Train.at(Date.now(), k); if (c.stop === to && c.open === 1) break; await sleep(100) }
    this.stood = Train.door(Date.now(), k); await this._rise(turn); return `坐电车从${Train.STOPS[from].name}坐到${Train.STOPS[to].name}，看着街区一站一站从窗外过去`
  },
  async taiyaki (turn) { await this.stand(turn, tokyo('asakusa', 1.3, -2.9), tokyo('asakusa', 3.1, -2.9, 65.2), '', 'cake'); await this.wait(turn, 5); this.pose = 'tea'; await this.wait(turn, 18); return '在仲见世的小摊吃了一条热乎乎的鲷鱼烧' },
  async crossing (turn) { await this.stand(turn, tokyo('shibuya', 0, -1), tokyo('shibuya', 0, -12, 68), ''); await this.wait(turn, 8); this.pose = 'dance'; await this.wait(turn, 9); this.pose = 'wave'; await this.wait(turn, 5); return '站在涩谷路口中间看大屏幕，还转了个圈' },
  async gacha (turn) { await this.stand(turn, tokyo('akihabara', -1.3, 1.3), tokyo('akihabara', -3, 1.3, 64.7), 'pick'); await this.wait(turn, 12); this.pose = 'dance'; await this.wait(turn, 4); return '在扭蛋墙前扭了好几个扭蛋' },
  async hanami (turn) { const mat = SEATS.tokyo.filter((s) => s.say === '坐下赏花')[2]; await this.seat(turn, tokyo('ueno', -3.2, -2.9), mat.at, mat.yaw, 'floor'); await this.wait(turn, 44); return '坐在樱花树下赏花，花瓣落了一头' },
  async panda (turn) { const [x, z] = get('bamboo').mid; await this.stand(turn, [x - 10, 64, z - 3], [x - 9.1, 65, z - 6.4], 'pick'); await this.wait(turn, 10); this.pose = 'wave'; await this.wait(turn, 4); this.pose = 'floor'; await this.wait(turn, 24); return '去竹林看大胖熊猫，陪它啃了半天竹子' },
  async teahouse (turn) { const [x, z] = get('bamboo').mid; await this.seat(turn, [x, 64, z - 5], [x + 3.6, 64.42, z - 6.1], PI, 'sit+tea', 'cup'); await this.wait(turn, 44); return '坐在竹椅上喝了一碗盖碗茶，看街上人来人往' },
  async noodles (turn) { const [x, z] = get('bamboo').mid; await this.seat(turn, [x - 1, 64, z - 5], [x - 2.85, 64.42, z - 5.3], PI / 2, 'sit+tea', 'noodles'); await this.wait(turn, 40); return '在面馆吃了一碗鹅师傅煮的热汤面，汤都喝光了' },
  async temple (turn) { await this.go(turn, [get('bamboo').mid[0], 64, get('bamboo').mid[1] - 5], 1); await this.emptyHand(); await this.walk(turn, { x: get('bamboo').mid[0], z: get('bamboo').mid[1] - 14.95 }); this.at.yaw = PI; this.pose = 'peer'; await this.wait(turn, 26); return '爬完长长的石阶，到山顶的道观门口看了整个镇子' },

  // ----- with you -----
  async ride (turn, { to, together }) { // there and stay
    const o = get(to); if (!o) return '在大肥鱼巴士站看了看站牌'
    if (o === this.planet()) return `已经在${o.name}了`
    if (Bullet.pair(this.planet().key) === to && await Bullet.travel(this, turn)) return `坐新干线“ほしわたり”到了${o.name}`
    await this.ride(turn, o, together); return `坐大肥鱼巴士到了${o.name}`
  },
  async car (turn) { return ride(this, turn) }, // your car: beside you, as long as you are in it
  async getout (turn, { left }) { return left ? '从主人的车上下来了' : { ok: false, text: '本来就没坐在车上' } }, // she has, by now (body.js)
  async neighbor (turn) { // to one of the people who live here, whoever is closest and has a moment; what they say to each other: meetings.js
    const all = this.residents; const o = this.planet(); const m = all && all.meets; const near = () => (m && all.all || []).filter((p) => p.key === o.key && all.free(p) && Date.now() - (m.last.get(p.id) || 0) > 9e5).map((p) => [Walk.apart(o, this.at.pos, all.where(p)), p]).sort((a, b) => a[0] - b[0])
    const some = near()[0]; if (!some) { await this.wait(turn, 8); return '在街上转了转，没有碰到能说话的人' }
    const p = some[1]; for (let tries = 0; tries < 4; tries++) {
      await this.walk(turn, { ...all.where(p) }, 1.5); await this.emptyHand(); let came; const over = new Promise((resolve) => { came = resolve })
      if (m.start(p.id, 'atri', Date.now(), came)) { const r = await over; this.check(turn); return !r ? '在街上走了走，和人点了点头' : { 点头: '在街上和一位住在这里的人点了点头' }[r.how] || '在街上和一位住在这里的人说了会儿话' }
      if (!all.free(p)) break
    }
    return '想找人说话，没有赶上'
  },
  async greet (turn) {
    const you = this.master(); if (!you) return '四处看了看'
    if (of(you.x) !== this.planet()) await this.ride(turn, of(you.x))
    await this.beside(turn, 1.9, 40); await this.emptyHand(); this.listen(); this.pose = 'wave'; await this.wait(turn, 4); return '跑过去迎接主人'
  },
  async hug (turn) { // she comes and hugs you
    const you = this.master(); if (!you) return '四处看了看'
    if (of(you.x) !== this.planet()) await this.ride(turn, of(you.x))
    await this.emptyHand(); await this.beside(turn, 1.1, 40); if (!this.hugs()) return '跑到主人身边，没抱到'
    await this.still(turn); return '跑过去抱了抱主人'
  },
  async follow (turn) { // on another planet: she comes after you
    const you = this.master(); let trip = ''; if (you && of(you.x) !== this.planet()) { const o = of(you.x); const rail = Bullet.pair(this.planet().key) === o.key && await Bullet.travel(this, turn); if (!rail) await this.ride(turn, o); trip = `${rail ? '坐新干线' : '坐大肥鱼巴士'}追到${o.name}，` }
    if (this.driven()) { const r = await ride(this, turn); return typeof r === 'string' ? trip + r : r }
    await this.emptyHand()
    await this.beside(turn, 2.2, 90, true)
    return trip + '跟着主人在星球上散步'
  }
}

Object.assign(DO, Trips.DO)

// Going to see somebody who lives on another planet: what they say is one of their lines, what
// she says back comes from the model (more.reply).
for (const [key, npc] of Object.entries(NPCS)) {
  DO[`meet_${key}`] = async function (turn, { line, reply }) {
    const [x, y, z] = npc.at; await this.go(turn, npc.from || [x, y, z + 2], 1); await this.look(new Vec3(x + 0.5, y + 1.3, z + 0.5)); await this.emptyHand()
    this.pose = 'wave'; await this.wait(turn, 2.5); this.pose = ''
    const said = line || pick(npc.lines); this.view.tell('npc', { who: key, text: said }); await this.wait(turn, 4 + said.length * 0.12)
    this.pose = 'talk'; if (reply && (this.asked || !this.hush.on())) this.view.tell('say', reply); await this.wait(turn, 4 + (reply || '').length * 0.15)
    return reply ? `去找${npc.name}说话。${npc.name}说：“${said}”，你回答：“${reply}”` : `去看了${npc.name}，${npc.name}说：“${said}”`
  }
}

const TOWN = ['neighbor', 'car']
const HOME = 'comb dress piano desk read tidy sleep letter water flowers laundry swing paint tea picnic rabbits cat stars lighthouse fish sail swim shells castle sunbathe bottle sea busstop kite'.split(' ')
const WHERE = { rose: 'prince', volcano: 'prince', sunset: 'prince', jellyfish: 'sponge', burger: 'sponge', suns: 'wars', saber: 'wars', tabby: 'tokyo', train: 'tokyo', taiyaki: 'tokyo', crossing: 'tokyo', gacha: 'tokyo', hanami: 'tokyo', panda: 'bamboo', teahouse: 'bamboo', noodles: 'bamboo', temple: 'bamboo' }
Object.assign(WHERE, Trips.WHERE)
for (const w of HOME) WHERE[w] = 'home'
for (const w of TOWN) WHERE[w] = 'tokyo'
for (const [key, npc] of Object.entries(NPCS)) WHERE[`meet_${key}`] = npc.planet

module.exports = { DO, WHERE, ACTIVITIES: Object.keys(DO), OUTFITS }
