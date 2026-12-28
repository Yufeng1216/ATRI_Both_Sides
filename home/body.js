// Her body on the island: walking, sitting down, digging, putting blocks. What she does with it is
// in life.js: do(what, more) runs one of those outings.
// Where she is (this.at) moves only as feet do: over the ball itself (page/walk.js), along a way
// round what is in between (route.js). The mineflayer player, which nobody sees, is what digs, builds
// and fishes; it is put where she has walked to (_bring).
const mineflayer = require('mineflayer')
const { Vec3 } = require('vec3')
const { sleep } = require('./sleep')
const { idle } = require('./idle')
const { hold, leave } = require('./passenger')
const { pair, travel } = require('./bullet_ride')
const { DO, WHERE } = require('./life')
const Acts = require('./acts'); Object.assign(DO, Acts.DO)
const Planet = require('./page/planet')
const Wardrobe = require('./her_wardrobe')
const Walk = require('./page/walk')
const Doors = require('./page/doors')
const route = (...a) => Doors.through(() => require('./route').route(...a)) // what is shut she opens
const Levels = require('./levels')
const Lookout = require('./page/lookout')
const Private = require('./private')
const Train = require('./page/train')
const Rail = require('./page/tokyo_map').rail

const v = (a) => new Vec3(a[0], a[1], a[2])
const PACE = Number(process.env.HOME_PACE) || 1 // smaller: everything she does takes less time (for trying things out)
const KIT = ['fishing_rod', 'iron_shovel']

class Stopped extends Error {}

class Body {
  constructor (port, view, server) {
    this.port = port; this.view = view; this.server = server
    this.name = 'ATRI'
    this.pose = ''
    this.what = ''     // the outing going on (life.js)
    this.carry = ''    // what she has picked up and takes along (acts.js)
    this.item = ''     // what the window shows in her hand ('' = what she really holds)
    this.at = null     // where she is: { pos: { x, y, z }, yaw, pitch }
    this.touched = null // you pat or hug her: { kind, until } (touch.js); or she has stopped for somebody (her_meets.js)
    this.hugs = () => false // she hugs you (main.js)
    this.car = null; this.inCar = false; this.driven = () => false // your car (car.js), whether she sits in it (passenger.js), whether you do (main.js)
    this.lifting = null // under way in the lift over Shibuya (roof.js)
    this.seated = false // on a chair and the like; walks: on her way
    this.walks = false
    this.outfit = 'sailor'
    this.master = () => null // where you are, when you are on the island
    this.onRide = () => {} // you are taken along to this planet
    this.bus = null    // the whale (bus.js)
    this.riding = false
    this.asked = false // the outing is your wish
    this.hush = { on: () => false } // you two are talking (hush.js)
    this.listening = 0 // until when she turns to you, because you are talking
    this.turn = 0 // the outing going on; an older one stops at its next step
  }

  async join () {
    const bot = this.bot = mineflayer.createBot({ host: '127.0.0.1', port: this.port, username: this.name, version: '1.19', auth: 'offline', viewDistance: 6, checkTimeoutInterval: 60000, hideErrors: true }) // (what an animal wears is written in a way the library cannot read: it only filled the log)
    this.view.show(bot)
    await new Promise((resolve, reject) => { bot.once('spawn', resolve); bot.once('error', reject); bot.once('kicked', (why) => reject(new Error(String(why)))) })
    this.server.run(`gamemode survival ${this.name}`, `tp ${this.name} ${Planet.LIST[0].spawn.join(' ')}`)
    const o = Planet.LIST[0]; this._set(o.spawn[0] + 0.5, o.spawn[2] + 0.5, Math.PI)
    this.tellTimer = setInterval(() => this._tell(), 50)
    bot.on('error', () => {})
    bot.on('death', () => { this.pose = '' })
    await sleep(300)
    for (const item of KIT) if (!this.has(item)) this.server.run(`give ${this.name} ${item}{Unbreakable:1b}`)
    await sleep(300)
  }

  leave () { clearInterval(this.tellTimer); if (this.bot) this.bot.quit() }

  _tell () {
    const e = this.bot.entity
    if (!e || !e.position) return
    if (e.position.y < 35) { this.server.run(`tp ${this.name} ${this.planet().spawn.join(' ')}`); return } // slipped off
    if (this.inCar) hold(this); this._behind(); const wet = !!this.at.pos.wet; const held = this.bot.heldItem; const { pos } = this.at; let { yaw, pitch = 0 } = this.at
    const you = this.master()
    if (!this.seated && !this.walks && !this.pose && you && Date.now() < this.listening && Math.hypot(you.x - pos.x, you.z - pos.z) < 16) {
      yaw = Math.atan2(-(you.x - pos.x), -(you.z - pos.z)); pitch = Math.max(-0.5, Math.min(0.5, Math.atan2(you.y - pos.y, Math.hypot(you.x - pos.x, you.z - pos.z))))
    }
    const t = this.touched; if (t && Date.now() > t.until) this.touched = null
    const way = this.pose.split('+').filter((p) => /^(sit|floor|sleep|swing|cab|car|lift|rail|wheel)/.test(p)); const pose = t ? t.kind === 'met' ? (this.pose || (Date.now() < t.says ? 'talk' : t.pose || '')) : [...way, t.kind === 'hug' ? 'hugged' : 'patted'].join('+') : this.pose
    this.view.tell('her', { pos, yaw, pitch, pose: wet ? 'swim' : pose, outfit: wet ? 'swimsuit' : Wardrobe.out(this.outfit, this.planet().key),
      item: this.item || (this.pose ? '' : this.carry) || (t && t.kind === 'met' && t.item) || (this.pose || this.seated || !held ? (held && this.pose === 'fish' ? held.name : '') : held.name) })
  }

  // The door she came through she shuts behind her, unless you are coming too.
  _door (open) { Doors.set({ [this.door]: open }); this.view.tell('doors', Doors.open) }
  _behind () {
    if (!this.door) return; const o = Planet.get(Doors.ALL[this.door].key); const mid = Doors.middle(this.door); const you = this.master(); if (this.planet() === o && Walk.apart(o, this.at.pos, mid) < 1.4) return
    if (!(you && Planet.of(you.x) === o && Walk.apart(o, you, mid) < 4)) this._door(false); this.door = ''
  }

  planet () { return Planet.of(this.at ? this.at.pos.x : 0) }
  place () { return this.at ? new Vec3(this.at.pos.x, this.at.pos.y, this.at.pos.z) : null }
  _set (x, z, yaw) { const o = Planet.of(x); const p = Walk.data[o.key] ? Walk.open(o, { x, z }) : { x, z }; this.at = { pos: { x: p.x, y: Walk.data[o.key] ? Walk.high(Walk.at(o, Walk.way(o, p.x, p.z)) || Walk.level(64)) : 64, z: p.z, yaw, fall: 0 }, yaw } } // only where the whale sets her down, and at the start

  // The player nobody sees comes after her: to the block `place`, or whatever it can stand on near her.
  async _bring (place = null) {
    const me = this.at.pos; const open = (q) => this.bot.blockAt(q)?.boundingBox === 'empty'; let q = place && open(place) ? place : null
    for (const y of [0, 1, -1]) for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]) { if (q) break; const p = new Vec3(me.x, me.y + 0.3, me.z).floored().offset(x, y, z); if (open(p) && open(p.offset(0, 1, 0)) && !open(p.offset(0, -1, 0))) q = p }
    if (!q) return
    const to = q.offset(0.5, 0, 0.5); if (this.bot.entity.position.distanceTo(to) > 0.3) { this.server.run(`tp ${this.name} ${to.x} ${to.y} ${to.z}`); await sleep(250) }
  }

  look (p) { // she turns to it, head and all
    const { pos } = this.at; const x = p.x - pos.x; const z = p.z - pos.z; if (Math.hypot(x, z) > 0.05) this.at.yaw = pos.yaw = Math.atan2(-x, -z)
    this.at.pitch = Math.max(-0.7, Math.min(0.7, Math.atan2(p.y - pos.y - 1.5, Math.hypot(x, z)))); return this.bot.lookAt(p, true)
  }

  // A step or two straight on, where the ground knows no way: onto a chair and off it, into the boat.
  async glide (turn, x, y, z, pace = 2.4) {
    const me = this.at.pos; const from = { x: me.x, y: me.y, z: me.z }; const far = Math.hypot(x - me.x, z - me.z); if (far > 0.1) this.at.yaw = Math.atan2(-(x - me.x), -(z - me.z))
    await this.still(turn); this.walks = this.gliding = true; const start = Date.now(); const long = Math.max(far, Math.abs(y - me.y)) / pace * 1000
    try { for (let k = 0; k < 1;) { this.check(turn); k = long ? Math.min(1, (Date.now() - start) / long) : 1; Object.assign(me, { x: from.x + (x - from.x) * k, y: from.y + (y - from.y) * k, z: from.z + (z - from.z) * k, wet: false }); if (k < 1) await sleep(45) } } finally { this.walks = this.gliding = false }
  }

  async _rise (turn) { // off a chair, out of whatever she is in: to the nearest spot one can stand on
    if (this.lifting) await this.lifting
    this.pose = ''; this.item = ''; this.at.pitch = 0; const o = this.planet(); const me = this.at.pos
    const level = Levels.of(me); if (level) { if (this.seated || level !== 'sky') { const p = level === 'sky' ? { x: this.stood.x, y: Lookout.Y, z: this.stood.z } : Levels.stand(level, this.seated ? { ...me, x: this.stood.x, z: this.stood.z } : me); if (p && (this.seated || Walk.apart(o, me, p) > 0.3)) await this.glide(turn, p.x, p.y, p.z) } } else if (this.seated || !Walk.free(o, me.x, me.z)) { const p = this.stood && Walk.apart(o, me, this.stood) < 4 && Walk.free(o, this.stood.x, this.stood.z) ? this.stood : Walk.open(o, me); await this.glide(turn, p.x, Walk.high(Walk.at(o, Walk.way(o, p.x, p.z))), p.z) }
    this.seated = false; me.fall = 0
  }

  // A train is coming, or stands there, and the next step would be onto the rails: she waits, like everybody at the crossing.
  _halt (to) {
    const o = this.planet(); if (o.key !== 'tokyo' || this.at.pos.y > 65.5 || this.at.pos.y < 63.3) return false; const me = this.at.pos; const v = Walk.way(o, me.x, me.z); const now = Math.abs(Rail.near(v)[1]); if (now < 1.34 || now > 2.4) return false
    const far = Walk.apart(o, me, to); const k = Math.min(1, 0.5 / Math.max(far, 0.01)); const next = Walk.way(o, me.x + (to.x - me.x) * k, me.z + (to.z - me.z) * k)
    return Math.abs(Rail.near(next)[1]) < Math.min(1.34, now) && Train.soon(Date.now(), v)
  }

  // One step of her way to `to`, as long as it is since the last one; a small one where it is narrow.
  _step (to, sprint) {
    if (to && this._halt(to)) { this.at.yaw = this.at.pos.yaw = Walk.towards(this.planet(), this.at.pos, to); this.walks = false; this.stepped = Date.now(); return true } // true: she waits
    const me = this.at.pos; const now = Date.now(); const dt = Math.min(0.1, (now - (this.stepped || 0)) / 1000); this.stepped = now
    const level = Levels.of(me); if (to && !level) { const door = Doors.ahead(this.planet(), me, to); if (door) { this.door = door; this._door(true); this.swing() } }
    if (to) me.yaw = Walk.towards(this.planet(), me, to); if (!Walk.step(this.planet(), me, to ? { forward: true, sprint } : {}, dt) && to) { me.yaw = Walk.towards(this.planet(), me, to); Walk.step(this.planet(), me, { forward: true }, dt / 4) } if (this.planet().key === 'tokyo' && !level) Train.aside(Date.now(), me); this.at.yaw = me.yaw
  }

  // Between the posts of the pier and the like one can get caught: a spot a step or two off that leads on.
  _out (goal) {
    const o = this.planet(); const me = this.at.pos
    for (let r = 0.5; r < 2.6; r += 0.5) for (let i = 0; i < 12; i++) { const x = me.x + r * Math.sin(i * Math.PI / 6); const z = me.z + r * Math.cos(i * Math.PI / 6); if (!Walk.free(o, x, z)) continue; const y = Walk.high(Walk.at(o, Walk.way(o, x, z))); if (Math.abs(y - me.y) < 1.3 && !route(o, { x, y, z }, goal).short) return { x, y, z } }
    return null
  }

  // On foot to { x, z }, up to `near` from it. False: there is no way all the way; then she is as close as one gets.
  async walk (turn, goal, near = 0) {
    const o = this.planet(); const me = this.at.pos; await this._rise(turn); await Levels.leave(this, turn); this.walks = true; this.stepped = Date.now()
    try {
      for (let tries = 0; tries < 9; tries++) { // caught once, she goes slowly and close to the line: up a steep bank a step beside it is too high
        this.check(turn); if (Walk.apart(o, me, goal) <= near) return true
        let way = route(o, me, goal); let long = 0;
        if (way.short && !way.length && tries < 5) { const p = this._out(goal); if (p) { await this.glide(turn, p.x, p.y, p.z); this.walks = true; this.stepped = Date.now(); way = route(o, me, goal) } }
        let last = me; for (const p of way) { long += Walk.apart(o, last, p); last = p }
        let stuck = false
        for (const [i, p] of way.entries()) {
          const close = i < way.length - 1 && !tries ? 0.3 : 0.16; let least = 1e9; let since = Date.now()
          while (!stuck) {
            this.check(turn); if (await this.still(turn)) { least = 1e9; since = Date.now() } if (near && Walk.apart(o, me, goal) <= near) return true
            const left = Walk.apart(o, me, p); if (left < close) break
            if (left < least - 0.05) { least = left; since = Date.now() } else if (Date.now() - since > 1500) stuck = true
            if (this._step(p, long > 14 && left > 0.6 && !tries)) since = Date.now(); else this.walks = true; await sleep(45)
          }
          if (stuck) break
        }
        if (!stuck) { if (way.short && Walk.apart(o, me, goal) > 1.7) this.lost = (this.lost || 0) + 1; return !way.short }
        this.slips = (this.slips || 0) + 1
      }
      this.lost = (this.lost || 0) + 1; return false // lost: how often she did not get there
    } finally { this.walks = false }
  }

  // While you pat or hug her she stands still, whatever way she was on.
  async still (turn) { if (!this.touched) return false; const was = this.walks; this.walks = false; while (this.touched) { this.check(turn); await sleep(45) } this.walks = was; this.stepped = Date.now(); return true }

  // To you and along with you, as you walk. She stays where that leaves her.
  async beside (turn, near, secs, stay = false) {
    const o = this.planet(); await this._rise(turn); this.stepped = Date.now(); const me = this.at.pos; let walks = true; let least = 1e9; let since = Date.now(); let way = []; let aim = null
    try {
      for (const until = Date.now() + secs * 1000; Date.now() < until;) {
        this.check(turn); await this.still(turn); const you = this.master() && Private.beside(this.master()); if (!you || Planet.of(you.x) !== o) break
        const gap = Walk.apart(o, me, you); walks = gap > (walks ? near : near + 1.2); this.walks = walks; const now = Date.now(); if (!walks && !stay) break
        if (!walks || gap < least - 0.3) { least = gap; since = now } else if (gap > least + 3) least = gap
        const level = Levels.of(me); const yours = Levels.of(you); if (yours !== level && Levels.hers(yours)) { this.walks = false; await Levels.go(this, turn, yours); way = []; least = 1e9; continue }
        if (walks && level !== 'sky' && (now - since > 900 || (way.length && Walk.apart(o, aim, you) > (level ? 1 : 3)))) { aim = { ...you }; way = level ? Levels.way(level, me, aim) : route(o, me, aim); since = now + 2500; least = gap } // something is in between: round it
        while (way.length && Walk.apart(o, me, way[0]) < 0.35) way.shift()
        if (this._step(walks ? way[0] || you : null, gap > 5)) since = Date.now(); if (!walks) { way = []; this.listen(2000) }
        await sleep(45)
      }
    } finally { this.walks = false }
    this.check(turn)
  }

  // The whale bus to planet `o`, from the stop here. together: you come along, if you are on this planet too.
  async ride (turn, o, together = false) {
    const from = this.planet(); const you = this.master(); const along = !!(together && you && Planet.of(you.x) === from)
    await this.go(turn, from.stop, 1); await this.emptyHand()
    await this.look(v(from.berth)); this.pose = 'wave'
    while (this.bus.busy) { this.check(turn); await sleep(200) }
    this.check(turn); this.riding = o.key; if (o.key !== 'home') this.outfit = Wardrobe.day(this, o.key) // she looks at the weather there before she goes
    try { await this.bus.fly(from, o, { her: true, you: along }, () => { this.pose = ''; this._set(o.stop[0] + 0.5, o.stop[2] + 0.5, this.at.yaw); this.server.run(`tp ${this.name} ${o.stop.join(' ')}`); if (along) this.onRide(o) }) } finally { this.riding = '' }
    this.check(turn)
  }

  // ----- small steps -----
  check (turn) { if (turn !== this.turn) throw new Stopped('stopped') }
  has (name) { return this.bot.inventory.items().find((i) => i.name === name) }
  count (name) { return this.bot.inventory.items().filter((i) => i.name === name).reduce((n, i) => n + i.count, 0) }
  async take (name) { // into her hand; what she runs out of comes from the barrel at home
    if (!this.has(name)) { this.server.run(`give ${this.name} ${name} 16`); await sleep(400) }
    const item = this.has(name)
    if (item) await this.bot.equip(item, 'hand')
  }

  async emptyHand () {
    for (let i = 0; i < 9; i++) if (!this.bot.inventory.slots[36 + i]) { this.bot.setQuickBarSlot(i); return }
    await this.bot.unequip('hand').catch(() => {})
  }

  async go (turn, place, range = 1) { // to a block of her world: onto it, or (range 2 and more) near enough to reach it
    this.check(turn); const p = Array.isArray(place) ? v(place) : place
    await this.walk(turn, { x: p.x + 0.5, z: p.z + 0.5 }, range > 1 ? range - 0.4 : 0)
    await this._bring(range > 1 ? null : p); this.check(turn)
  }

  // Stand on a spot, looking at something, in a pose.
  async settle (turn, place, look, pose) { await this.go(turn, place, 1); await this.look(v(look)); this.pose = pose }

  // Sit or lie down: she walks up to `near`, and from there onto it. Where you sit already she only stands by.
  async seat (turn, near, pos, yaw, pose, item = '') {
    await this.go(turn, near, 1)
    await this.emptyHand()
    const you = this.master(); if (you && Math.hypot(you.x - pos[0], you.z - pos[2]) < 0.75) { await this.look(new Vec3(you.x, you.y + 1.2, you.z)); return }
    await this.onto(turn, pos, yaw, pose, item)
  }

  async onto (turn, pos, yaw, pose, item = '') {
    this.stood = { x: this.at.pos.x, z: this.at.pos.z }; await this.glide(turn, pos[0], pos[1], pos[2]); this.seated = true
    this.at.yaw = yaw; this.at.pitch = 0; this.pose = pose; this.item = item
  }

  // Stand at a spot, busy with something.
  async stand (turn, place, look, pose, item = '') {
    await this.settle(turn, place, look, ''); await this.emptyHand(); this.pose = pose; this.item = item
  }

  async wait (turn, seconds) { // in little pieces, so that she can be called away
    for (let t = 0; t < seconds * PACE; t += 0.25) { this.check(turn); await sleep(250) }
  }

  swing () { this.bot.swingArm(); this.view.tell('swing', 'her') }

  async dig (turn, pos) {
    this.check(turn)
    const b = this.bot.blockAt(pos)
    if (!b || b.name === 'air') return false
    await this.look(pos.offset(0.5, 0.5, 0.5))
    const t = setInterval(() => this.view.tell('swing', 'her'), 300)
    try { this.swing(); await this.bot.dig(b, true); return true } catch (e) { return false } finally { clearInterval(t) }
  }

  async put (turn, item, pos) { // a block onto what is below it
    this.check(turn)
    await this.take(item)
    const below = this.bot.blockAt(pos.offset(0, -1, 0))
    if (!below || below.name === 'air' || !this.has(item)) return false
    await this.look(pos.offset(0.5, 0, 0.5))
    this.swing()
    try { await this.bot.placeBlock(below, new Vec3(0, 1, 0)); return true } catch (e) { return this.bot.blockAt(pos)?.name === item }
  }

  spots (area) {
    const list = []
    for (let x = area.from[0]; x <= area.to[0]; x++) for (let z = area.from[2]; z <= area.to[2]; z++) list.push(new Vec3(x, area.from[1], z))
    return list
  }

  // ----- one outing -----
  async do (what, more = {}) {
    const turn = ++this.turn; await this.idling // whatever she was at in between ends
    if (!Object.prototype.hasOwnProperty.call(DO, what)) return { ok: false, text: `不会做：${what}` }
    try {
      while (this.riding) await sleep(200) // still in the air from before
      this.check(turn)
      if (what === 'sleep') this.carry = ''
      if (this.inCar && !/^(act|wait_here)$/.test(what)) { // beside you already; for anything else she gets out first
        if (/^(car|follow|greet|hug)$/.test(what)) what = 'car'; else if (!await leave(this, turn)) { this.check(turn); return { ok: false, text: '车还在开，没能下车，还坐在副驾驶上' } } else more = { ...more, left: true }
      }
      const there = WHERE[what] && Planet.get(WHERE[what]); let trip = ''
      if (there && there !== this.planet()) {
        const rail = pair(this.planet().key) === there.key && await travel(this, turn); if (!rail) await this.ride(turn, there, more.together); trip = `坐${rail ? '新干线' : '大肥鱼巴士'}去了${there.name}，`
      }
      this.what = what; const came = await DO[what].call(this, turn, more); const { ok, text } = typeof came === 'string' ? { ok: true, text: came } : came
      this.check(turn)
      return { ok, text: trip + text }
    } catch (e) {
      if (e instanceof Stopped || turn !== this.turn) return { stopped: true }
      process.stderr.write(`[life] ${what}: ${e.stack}\n`)
      return { ok: false, text: '' }
    } finally { // she stays sitting till she thinks of something else; everything else ends
      if (turn === this.turn) this.what = ''
      if (turn === this.turn && !/^(sit|floor|swing|sleep)/.test(this.pose)) { this.pose = ''; this.item = '' }
    }
  }

  rest (asked) { this.idling = idle(this, this.turn, asked) } // till her next turn
  listen (ms = 30000) { this.listening = Date.now() + ms }
  stop () { this.turn++; this.what = ''; this.pose = ''; this.item = '' }
}

module.exports = { Body }
