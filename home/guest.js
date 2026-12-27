// You, on the island: a visitor, moved over the ball by the keys in the window (page/steer.js,
// page/walk.js). You can walk, sit down (seats.js), talk, ride and read her letters; there is
// nothing you could break. What E would do where you are is told all the while you are there.
const { Vec3 } = require('vec3')
const { PLACES } = require('./island')
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Tabby = require('./page/tabby')
const Train = require('./page/train')
const NPCS = require('./npcs.json')
const { near } = require('./seats')
const Uses = require('./uses')
const Folk = require('./folk')
const Wheel = require('./page/wheel')
const Lookout = require('./page/lookout')
const Family = require('./page/tokyo_family')
const Doors = require('./page/doors')
const Storeys = require('./page/storeys')
const Bullet = require('./bullet_ride')
const { Car } = require('./car')
const { Deeds } = require('./deeds')

class Guest {
  constructor (view) { this.view = view; this.pos = null; this.yaw = this.face = 0; this.pitch = 0; this.wet = false; this.puts = 0; this.by = ''; this.letters = []; this.her = () => null; this.onRide = () => {}; this.onBullet = () => {}; this.onCar = () => {}; this.onHeard = () => {}; this.close = () => ''; this.onTouch = () => {}; this.lines = {}; this.goal = 0; this.sat = null; this.residents = null; this.hint = ''; this.car = new Car(view); this.deeds = new Deeds() }

  planet () { return Planet.of(this.pos ? this.pos.x : 0) }
  asleep () { return !!this.sat && /sleep/.test(this.sat.pose || '') }
  taken (o) { this.inCab = false; this.sat = null; this.put(o, o.stop[0] + 1.5, o.stop[2] + 0.5) } // along on the whale
  put (o, x, z, yaw = this.yaw) { const p = Walk.open(o, { x, z }); const k = Walk.at(o, Walk.way(o, p.x, p.z)); this.pos = new Vec3(p.x, k && k !== 255 ? Walk.high(k) : 64, p.z); this.yaw = this.face = yaw; this.puts++; this.by = '' } // the window does as it is told here

  enter () {
    if (this.pos) return
    const p = Doors.before('yours', 1.7); const o = Planet.get(Doors.ALL.yours.key); this.put(o, p.x, p.z); this.yaw = this.face = Walk.toward(o, this.pos, Doors.middle('yours')); this.car.start(); this.car.tell() // you always come in before the door of your own flat
    this.timer = setInterval(() => this._tell(), 50)
    this.view.play(true)
  }

  leave () {
    this.inCab = false; this.pos = this.sat = null; this._hint('')
    clearInterval(this.timer)
    this.view.play(false); this.view.tell('you', null)
  }

  _tell () {
    if (!this.pos) return
    if (this.sat && this.sat.turn && this.sat.turn.when < Date.now()) { this.pos = this.sat.turn.at; this.sat.turn = null } // half way: the cabin is the same on every storey
    if (this.sat && this.sat.until < Date.now()) this.up()
    const at = this.inCab ? this.inCab.seat(Date.now(), 1, this.cabin).pos : this.pos
    if (this.inCab === Bullet.S || this.inCab === this.car) this.pos = new Vec3(at.x, at.y, at.z) // from one planet to the other
    const s = this.sat; if (!s || !s.until) this.deeds.sat(s ? s.pose || '' : '')
    this.view.tell('you', { pos: at, yaw: this.yaw, face: s ? s.yaw : this.inCab === this.car ? this.car.at.yaw : this.face, pitch: this.pitch, pose: this.inCab === this.car ? 'sit+drive' : this.inCab === Lookout ? 'cab1+lift' : this.inCab ? 'sit+cab1' + (this.inCab === Train ? `+rail${this.cabin}` : this.inCab === Wheel ? `+wheel${this.cabin}` : this.inCab === Bullet.S ? `+shin${this.cabin}` : '') : s ? s.pose : this.wet ? 'swim' : '', item: s && s.item ? s.item : '', sat: !!s, tilt: s ? s.tilt : undefined, put: this.puts, by: this.by })
    if (this.inCab === Bullet.S) Bullet.arrives(this)
    if (this.inCab !== Bullet.S && this.inCab !== this.car) this._greet(at); this._hint([this.offer()[0], this.close()].filter(Boolean).join('   '))
  }

  // ----- sitting down (seats.js) and getting up again, where you came from -----
  say (text, id) {
    if (!id || !text) return text
    const resident = this.residents && this.residents.get(id)
    return resident && resident.bond.named ? text : Family.shy(text)
  }
  sit (s) {
    if (s.home) s = { ...s, does: this.say(s.does, s.home), say: this.say(s.say, s.home) }
    this.from = this.pos; this.sat = s; this.pos = new Vec3(...s.at); this.wet = false; if (this.onSeat) this.onSeat(s); if (!s.until) { this.yaw = s.look === undefined ? s.yaw : s.look; this.puts++; this.by = '' } }
  up () { if (!this.sat) return; if (this.onSeat) this.onSeat(null); const { until } = this.sat; this.sat = null; if (until) { this.pos = this.from; this.puts++; this.by = '' } else if (Walk.roof(this.planet(), this.from)) { this.pos = this.from; this.puts++; this.by = '' } else this.put(this.planet(), this.from.x, this.from.z) }
  // ----- something small (uses.js): you stand there with it for a few seconds; what came of it is told -----
  use (u) {
    if (u.map) { this.view.tell('map'); return }
    const p = this.pos; const o = this.planet(); const told = u.told.filter((t) => t !== this.last); this.last = told[Math.floor(Math.random() * told.length)]
    const s = u.seat && { x: o.mid[0] + u.seat.x, y: u.seat.y, z: o.mid[1] + u.seat.z } // on it, not before it
    this.yaw = this.face = s ? Walk.toward(o, s, { x: s.x + u.seat.to[0], z: s.z + u.seat.to[1] }) : Walk.toward(o, p, { x: o.mid[0] + u.at[0], z: o.mid[1] + u.at[1] }); const at = s || p; this.sit({ at: [at.x, at.y, at.z], yaw: this.yaw, pose: u.pose, item: u.item, does: this.say(u.does, u.home), until: Date.now() + u.secs * 1000 }); this.view.tell('held', this.last)
  }

  // ----- the tabby bus (page/tabby.js) and the train (page/train.js): on and off wherever they are; inCab: which of them; the big wheel (page/wheel.js) too -----
  _train (p) { const o = this.planet(); if (o.key !== 'tokyo') return null; const c = Train.near(Date.now(), p.x - Train.MID[0], p.z - Train.MID[1]); return c.waits && Walk.apart(o, p, { x: Train.MID[0] + c.x, z: Train.MID[1] + c.z }) < 3.2 ? c : null } // the one that stands here
  _cat (p) { const r = Tabby.at(Date.now()); return Walk.apart(Planet.get('tokyo'), p, { x: Tabby.MID[0] + r.x, z: Tabby.MID[1] + r.z }) < 3.8 }
  riding () { return this.inCab === this.car ? this.car.riding() : this.inCab === Bullet.S ? Bullet.riding(this.cabin) : this.inCab === Lookout ? `坐在涩谷 SHIBUYA SKY 的观光电梯里${Lookout.at(Date.now()).top ? '往上升' : '往下降'}` : this.inCab === Wheel ? '坐在台场的摩天轮上看东京' : this.inCab === Train ? ((c) => c.waits ? `坐在东京的电车上，停在${Train.STOPS[c.stop].name}站` : `坐在东京的电车上，下一站${Train.STOPS[c.stop].name}`)(Train.at(Date.now(), this.cabin)) : '坐在橘猫巴士的肚子里' }
  _board (into, cabin = 0) {
    const was = this.inCab; if (into === this.car && !was) setTimeout(() => this.inCab === this.car && this.onCar(), 300); if (into) this.cabin = into === Wheel ? Wheel.lowest(Date.now()) : cabin; if (was === Bullet.S) { const p = Bullet.out(this.cabin); if (p) { this.inCab = false; this.put(p.o, p.x, p.z, p.yaw) } return } this.inCab = was ? false : into; if (was === this.car) { const p = this.car.out(); this.put(Planet.get('tokyo'), p.x, p.z, p.yaw); return } if (into === Bullet.S) { this.alight = false; this.onBullet() } if (!was) return; if (was === Lookout) { const up = Lookout.at(Date.now()).h > 9; const p = Lookout.door(up); if (up) { this.pos = new Vec3(p.x, Lookout.Y, p.z); this.yaw = this.face = p.yaw; this.puts++; this.by = '' } else this.put(Planet.get('tokyo'), p.x, p.z, p.yaw); return } if (was === Wheel) { const p = Wheel.door(); this.put(Planet.get('tokyo'), p.x, p.z, p.yaw); return } if (was === Train) { const o = Planet.get('tokyo'); const p = Train.door(Date.now(), this.cabin); const k = Math.hypot(p.x - o.mid[0], p.z - o.mid[1]); const by = (Train.STOPS[Train.at(Date.now(), this.cabin).stop].side < 0 ? 30.5 : 38.6) / k; this.put(o, p.x, p.z, Walk.toward(o, p, { x: o.mid[0] + (p.x - o.mid[0]) * by, z: o.mid[1] + (p.z - o.mid[1]) * by })); return } // the face to the station
    const { x, z, yaw } = Tabby.at(Date.now()); const o = Planet.get('tokyo'); const q = Walk.on(o, [x, z, yaw], [-2.3, 0, 0]); this.put(o, q.x, q.z)
  }

  // ----- who lives on the planets: they only have their lines, and only for ears close by -----
  _near (p, far) { // the nearest of them
    const o = Planet.of(p.x); const away = ([, n]) => Walk.apart(o, p, { x: n.at[0] + 0.5, z: n.at[2] + 0.5 }); return Object.entries(NPCS).filter((e) => e[1].planet === o.key && away(e) < far).sort((a, b) => away(a) - away(b))[0]
  }
  _say (who) {
    const n = NPCS[who]; if (!(this.lines[who] || []).length) this.lines[who] = n.lines.map((l) => [Math.random(), l]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
    const text = this.lines[who].pop(); this.view.tell('npc', { who, text })
    const her = this.her(); if (her && Planet.of(her.x).key === n.planet && Walk.apart(Planet.of(her.x), her, { x: n.at[0], z: n.at[2] }) < 10) this.onHeard(n.name, text)
  }

  chat (who, at) { // somebody drawn (folk.js): their word is told, and she hears it when she is by
    const { name, text } = Folk.talk(who); if (at) this.yaw = this.face = Walk.toward(this.planet(), this.pos, at); this.view.tell('held', `${name}：“${text}”`)
    const her = this.her(); if (her && at && Planet.of(her.x).key === 'tokyo' && Walk.apart(Planet.of(her.x), her, at) < 10) this.onHeard(name, text)
  }

  _greet (p) { // the first time you come near, they speak by themselves
    if (Walk.roof(Planet.of(p.x), p)) return
    const found = this._near(p, 4); const who = found ? found[0] : ''
    if (who && who !== this.met) { this._say(who) }
    if (who || !this._near(p, 8)) this.met = who
    const o = this.planet(); const stop = Math.hypot(p.x - o.stop[0], p.z - o.stop[2]) < 2.6
    if (stop && !this.atStop) { this.goal = Planet.LIST.indexOf(o); this._next() }
    this.atStop = stop && !this.inCab
  }

  _next () { const o = this.planet(); do this.goal = (this.goal + 1) % Planet.LIST.length; while (Planet.LIST[this.goal] === o) }

  aloft () { return !!this.pos && !this.inCab && Lookout.up(this.pos) } // on the roof over Shibuya (page/lookout.js)
  // ----- the lifts of the hotel and of the tower of flats (page/storeys.js): you stand in it, shut in, till it opens at the storey you chose; the right button chooses another -----
  _storey (p) {
    const on = Storeys.of(p); const far = on ? Walk.apart(this.planet(), p, on[0].door(on[1])) : 9; if (far > 0.95) return this.floor = null
    const [house, n] = on; if (!this.floor || this.floor.from !== n || this.floor.house !== house) this.floor = { house, from: n, to: (n + 1) % house.NAMES.length }
    const { to } = this.floor; return [Math.max(0.25, far - 0.15), `电梯 → ${house.NAMES[to]}   E ${to > n ? '上去' : '下去'} · 右键换一层`, () => this._lifted(house, n, to)]
  }

  _lifted (house, n, to) { const a = house.cabin(n); const b = house.cabin(to); this.view.tell('lift', { house: house.name, from: n, to, secs: Storeys.SECS, turn: a.yaw });  const d = house.door(to); const now = Date.now(); this.sit({ at: [a.x, a.y, a.z], yaw: a.yaw, pose: '', does: house.does, until: now + Storeys.SECS * 1000 }); this.yaw = this.face = a.yaw; this.sat.turn = { when: now + Storeys.SECS * 500, at: new Vec3(b.x, b.y, b.z) }; this.from = new Vec3(d.x, d.y, d.z); this.floor = null }
  _lift (p, top) { const d = Lookout.door(top); if (Walk.apart(this.planet(), p, d) > (top ? 1.1 : 1.3)) return null; const left = Math.ceil(Lookout.until(Date.now(), top)); return left ? [0.3, `SHIBUYA SKY 电梯   还有 ${left} 秒`] : [0.3, `E  坐电梯${top ? '下去' : '上 SHIBUYA SKY'}`, () => this._board(Lookout)] }

  // What E does where you are: [how it is told, doing it].
  offer () {
    const p = this.pos; if (!p) return ['']
    if (this.inCab === Bullet.S) return Bullet.aboard(this)
    if (this.inCab === this.car && this.car.up()) return Math.abs(this.car.at.v) > 0.6 ? [''] : ['E  从下一个出口下去'] // the window does that (page/car.js)
    if (this.inCab === this.car) return Math.abs(this.car.at.v) > 0.6 ? [''] : ['E  下车', () => this._board()]
    if (this.inCab === Train) { const c = Train.at(Date.now(), this.cabin); if (c.waits) return [`${Train.STOPS[c.stop].name}到了   E  下车`, () => this._board()]; const who = this.residents && this.residents.offer(p); return [`下一站 ${Train.STOPS[c.stop].name}   ${who ? who[1] : 'E  和旁边的人搭话'}`, who ? who[2] : () => this.chat(Folk.aboard())] }
    if (this.inCab === Lookout) { const c = Lookout.at(Date.now()); return c.waits ? ['E  出电梯', () => this._board()] : [''] }
    if (this.inCab) return [this.inCab === Wheel ? 'E  下来' : 'E  下车', () => this._board()]
    if (this.sat) return this.sat.until ? [''] : [/电脑前/.test(this.sat.does) ? 'E  起来   左键 用电脑 · 右键 换屏幕 · 滚轮 凑近' : 'E  起来', () => this.up()]
    const who = this.residents && this.residents.offer(p); if (who) return who.slice(1) // somebody one may talk to comes before things
    const all = []; const far = (x, z) => Walk.apart(this.planet(), p, { x, z }) // of several things in reach, the nearest
    const seat = near(this.planet().key, p, this.her()); if (seat && !(this.residents && this.residents.on(seat))) all.push([far(seat.at[0], seat.at[2]), `E  ${this.say(seat.say, seat.home)}`, () => this.sit(seat)])
    if (this.planet().key === 'tokyo') { const lift = this._lift(p, this.aloft()); if (lift) all.push(lift) }
    const door = Doors.near(this.planet(), p, 1.25); if (door) { const open = Doors.open[door[1]]; const mid = Doors.middle(door[1]); const her = this.her(); if (!open || (door[0] > 0.55 && !(her && this.planet() === Planet.of(her.x) && Walk.apart(this.planet(), her, mid) < 0.55))) all.push([door[0], (open ? 'E  关门' : 'E  开门'), () => this.door(door[1], !open)]) }
    const use = Uses.near(this.planet(), p); if (use) all.push([use[0], `E  ${this.say(use[1].say, use[1].home)}`, () => this.use(use[1])]); if (this.planet().key === 'tokyo') { const lift = this._storey(p); if (lift) all.push(lift) } if (Walk.roof(this.planet(), p)) return all.length ? all.sort((a, b) => a[0] - b[0])[0].slice(1) : ['']
    const car = this.car.near(this.planet(), p); if (car < 0.75) all.push([car, 'E  上车', () => this._board(this.car)])
    if (this._cat(p)) all.push([0, 'E  坐上橘猫巴士', () => this._board(Tabby)])
    if (this.planet().key === 'tokyo') { const one = Folk.near(p); if (one) all.push([one[0], `E  和${one[2]}搭话`, () => this.chat(one[1], one[3])]) }
    if (this.planet().key === 'tokyo' && far(Wheel.door().x, Wheel.door().z) < 2) all.push([0.4, 'E  坐摩天轮', () => this._board(Wheel)])
    const bullet = Bullet.offer(this, p); if (bullet && bullet[1]) all.push([0.5, ...bullet])
    const train = this._train(p); if (train) all.push([0.5, `E  坐上电车   下一站 ${Train.STOPS[(train.stop + 1) % Train.STOPS.length].name}`, () => this._board(Train, train.train)])
    const found = this._near(p, 4.5); if (found) { const [who, n] = found; all.push([far(n.at[0] + 0.5, n.at[2] + 0.5), `E  和${n.name}说话`, () => this._say(who)]) }
    if (this.atStop) { const { stop } = this.planet(); all.push([far(stop[0], stop[2]), Date.now() < (this.called || 0) ? '' : `大肥鱼巴士 → ${Planet.LIST[this.goal].name}   E 出发 · 右键换一颗`, () => this._call()]) }
    if (all.length) return all.sort((a, b) => a[0] - b[0])[0].slice(1)
    if (bullet) return bullet
    if (this.planet().key === 'tokyo' && Walk.apart(this.planet(), p, { x: Tabby.MID[0] + Tabby.SIGN[0], z: Tabby.MID[1] + Tabby.SIGN[1] }) < 3) return [`橘猫巴士 还有 ${Math.ceil(Tabby.at(Date.now()).left)} 秒到站`]
    if (this.planet().key === 'tokyo') { const i = Train.STOPS.findIndex((_, k) => [-2.6, 2.6].some((a) => Walk.apart(this.planet(), p, Train.platform(k, a)) < 3)); if (i >= 0) { const left = Math.ceil(Train.left(Date.now(), i)); return [left ? `${Train.STOPS[i].name}站   电车还有 ${left} 秒进站` : `${Train.STOPS[i].name}站`] } }
    if (this.planet().key === 'home' && Math.hypot(p.x - PLACES.mailbox[0] - 0.5, p.z - PLACES.mailbox[2] - 0.5) < 3) return ['E  看她写的信', () => this.letter()]
    return ['']
  }

  _hint (text) { if (text !== this.hint) this.view.tell('hint', this.hint = text) }
  act () { const [, run] = this.offer(); if (run) run() }

  door (name, open) { Doors.set({ [name]: open }); this.view.tell('doors', Doors.open) }

  _call () { // the whale is on its way: pressing again changes nothing
    if (Date.now() < (this.called || 0)) return
    this.called = Date.now() + 27500; this.view.tell('held', `大肥鱼巴士马上就来，去${Planet.LIST[this.goal].name}`); this.onRide(Planet.LIST[this.goal])
  }

  letter () { this.view.tell('letter', this.letters.length ? this.letters[this.letters.length - 1] : '（信箱是空的，她还没写过信）') }

  on (kind, d, page) { // from the window; nothing in it is trusted to be well formed
    if (!this.pos) return
    if (kind === 'car') this.car.heard(d, page, this.inCab === this.car)
    else if (kind === 'me') {
      if (!d || !Number.isFinite(d.yaw) || !Number.isFinite(d.pitch)) return
      this.deeds.moved({ x: this.pos.x, z: this.pos.z, ...(this.inCab || this.sat ? {} : { x: Number(d.x) || this.pos.x, z: Number(d.z) || this.pos.z }), y: this.inCab || this.sat || !Number.isFinite(d.y) ? this.pos.y : d.y, yaw: d.yaw, pitch: d.pitch }); this.yaw = d.yaw; this.pitch = d.pitch; this.face = Number.isFinite(d.face) ? d.face : d.yaw; if (this.inCab || this.sat) return
      if (d.put !== this.puts || ![d.x, d.y, d.z].every(Number.isFinite) || d.y < 55 || d.y > 96) return // from before the world put you elsewhere
      const o = this.planet(); if (Planet.of(d.x) !== o || Math.hypot(d.x - o.mid[0], d.z - o.mid[1]) > Math.PI * o.r + 1) return
      this.pos = new Vec3(d.x, d.y, d.z); this.wet = !!d.wet; this.by = page
    } else if (kind === 'act') this.act()
    else if (kind === 'up') this.up()
    else if (kind === 'pat' || kind === 'hug') this.onTouch(kind)
    else if (kind === 'use' && this.floor) { const f = this.floor; do f.to = (f.to + 1) % f.house.NAMES.length; while (f.to === f.from) } else if (kind === 'use' && this.atStop) this._next()
    else if ((kind === 'use' || kind === 'hit') && this.inCab !== this.car) { this.view.tell('swing', 'you'); this.deeds.add('wave') } // a wave of the hand
  }
}

module.exports = { Guest }
