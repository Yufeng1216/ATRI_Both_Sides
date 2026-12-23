// Her body on the island (a mineflayer player): walking, digging, putting blocks, sitting down.
// What she does with it is in life.js: do(what, more) runs one of those outings.
const mineflayer = require('mineflayer')
const { pathfinder, Movements, goals } = require('mineflayer-pathfinder')
const { Vec3 } = require('vec3')
const { sleep } = require('./sleep')
const { DO, WHERE } = require('./life')
const Planet = require('./page/planet')
const Walk = require('./page/walk')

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
    this.item = ''     // what the window shows in her hand ('' = what she really holds)
    this.at = null     // where the window shows her when she sits on something: [x, y, z], yaw
    this.outfit = 'sailor'
    this.master = () => null // where you are, when you are on the island
    this.onRide = () => {} // you are taken along to this planet
    this.bus = null    // the whale (bus.js)
    this.riding = false
    this.listening = 0 // until when she turns to you, because you are talking
    this.turn = 0 // the outing going on; an older one stops at its next step
  }

  async join () {
    const bot = this.bot = mineflayer.createBot({ host: '127.0.0.1', port: this.port, username: this.name, version: '1.19', auth: 'offline', viewDistance: 6, checkTimeoutInterval: 60000 })
    bot.loadPlugin(pathfinder)
    this.view.show(bot)
    await new Promise((resolve, reject) => { bot.once('spawn', resolve); bot.once('error', reject); bot.once('kicked', (why) => reject(new Error(String(why)))) })
    const m = new Movements(bot)
    m.canDig = false; m.liquidCost = 6; m.allow1by1towers = false; m.scafoldingBlocks = []; m.allowParkour = false; m.maxDropDown = 2
    bot.pathfinder.setMovements(m)
    bot.pathfinder.thinkTimeout = 4000
    this.server.run(`gamemode survival ${this.name}`, `tp ${this.name} ${Planet.LIST[0].spawn.join(' ')}`)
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
    const wet = this.at ? !!this.at.pos.wet : this.bot.blockAt(e.position)?.name === 'water'
    const held = this.bot.heldItem
    let pos = this.at ? this.at.pos : e.position; let yaw = this.at ? this.at.yaw : e.yaw; let pitch = this.at ? 0 : e.pitch
    const you = this.master()
    if (!this.at && you && Date.now() < this.listening && !this.bot.pathfinder.isMoving() && you.distanceTo(e.position) < 16) {
      yaw = Math.atan2(-(you.x - e.position.x), -(you.z - e.position.z)); pitch = Math.max(-0.5, Math.min(0.5, Math.atan2(you.y - e.position.y, Math.hypot(you.x - e.position.x, you.z - e.position.z))))
    }
    this.view.tell('her', { pos, yaw, pitch, pose: wet ? 'swim' : this.pose, outfit: wet ? 'swimsuit' : this.outfit,
      item: this.item || (this.pose || this.at || !held ? (held && this.pose === 'fish' ? held.name : '') : held.name) })
  }

  planet () { const e = this.bot.entity; return Planet.of(e && e.position ? e.position.x : 0) }
  place () { const e = this.bot && this.bot.entity; return this.strolls && this.at ? new Vec3(this.at.pos.x, this.at.pos.y, this.at.pos.z) : (e && e.position) || null }

  // To you and along with you, over the ball itself (page/walk.js), as you walk: the ground of her
  // own world ends long before the far side. She stays where that leaves her until go().
  async beside (turn, near, secs, stay = false) {
    const o = this.planet(); const e = this.bot.entity; const from = this.at ? this.at.pos : e.position; const me = { x: from.x, y: from.y, z: from.z, yaw: this.at ? this.at.yaw : e.yaw, fall: 0 }
    this.bot.pathfinder.setGoal(null); this.pose = ''; this.item = ''; this.strolls = true; this.at = { pos: me, yaw: me.yaw }
    let last = Date.now(); let walks = true; let best = 1e9; let since = last
    for (const until = last + secs * 1000; Date.now() < until;) {
      this.check(turn); const you = this.master(); if (!you || Planet.of(you.x) !== o) break
      const gap = Walk.apart(o, me, you); walks = gap > (walks ? near : near + 1.2); const now = Date.now(); if (!walks && !stay) break
      if (!walks || gap < best - 0.4) { best = gap; since = now } else if (gap > best + 4) best = gap
      if (now - since > 4000) { Object.assign(me, Walk.open(o, you, 8)); me.y = you.y; best = 1e9; since = now } // something is in between
      me.yaw = Walk.towards(o, me, you); Walk.step(o, me, walks ? { forward: true, sprint: gap > 6 } : {}, Math.min(0.1, (now - last) / 1000)); last = now; this.at.yaw = me.yaw; if (!walks) this.listen(2000)
      await sleep(45)
    }
    this.check(turn)
  }

  // Back into her own world after beside(): walks to where that has ground, then goes on by its ways.
  async _land (turn) {
    const o = this.planet(); const me = this.at.pos; const goal = { x: o.spawn[0] + 0.5, z: o.spawn[2] + 0.5 }; const open = (q) => this.bot.blockAt(q)?.boundingBox === 'empty'
    const ground = () => { for (const y of [0, 1, -1]) for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]) { const q = new Vec3(me.x, me.y + 0.3, me.z).floored().offset(x, y, z); if (open(q) && open(q.offset(0, 1, 0)) && !open(q.offset(0, -1, 0)) && this.bot.blockAt(q)?.name !== 'water') return q } return null }
    let last = Date.now(); const until = last + 25000
    while (Date.now() < until && (Math.hypot(me.x - o.mid[0], me.z - o.mid[1]) > o.r * 2 || !ground())) { this.check(turn); const now = Date.now(); me.yaw = Walk.towards(o, me, goal); Walk.step(o, me, { forward: true, sprint: true }, Math.min(0.1, (now - last) / 1000)); last = now; this.at.yaw = me.yaw; await sleep(45) }
    const q = ground() || v(o.spawn); this.server.run(`tp ${this.name} ${q.x + 0.5} ${q.y} ${q.z + 0.5}`); await sleep(250); this.strolls = false; this.at = null
  }

  // The whale bus to planet `o`, from the stop here. together: you come along, if you are on this planet too.
  async ride (turn, o, together = false) {
    const from = this.planet(); const you = this.master(); const along = !!(together && you && Planet.of(you.x) === from); const stop = v(from.stop)
    if (along && you.distanceTo(stop) < 6) { // you are waiting there
      if (this.strolls) { if (this.place().distanceTo(stop) < 14) { this.server.run(`tp ${this.name} ${stop.x + 0.5} ${stop.y} ${stop.z + 0.5}`); await sleep(250) } this.strolls = false; this.at = null }
      if (this.bot.entity.position.distanceTo(stop) > 14) { this.server.run(`tp ${this.name} ${from.stop.join(' ')}`); await sleep(400) }
    }
    await this.go(turn, from.stop, 1); await this.emptyHand()
    await this.bot.lookAt(v(from.berth), true); this.pose = 'wave'
    while (this.bus.busy) { this.check(turn); await sleep(200) }
    this.check(turn); this.riding = true
    try { await this.bus.fly(from, o, { her: true, you: along }, () => { this.pose = ''; this.server.run(`tp ${this.name} ${o.stop.join(' ')}`); if (along) this.onRide(o) }) } finally { this.riding = false }
    this.check(turn)
  }

  // Up steps and over hills, which her own world does not know: walks over the ball itself to each [x, z] on this planet.
  async climb (turn, points) {
    const o = this.planet(); const from = this.at ? this.at.pos : this.bot.entity.position; const me = { x: from.x, y: from.y, z: from.z, yaw: this.bot.entity.yaw, fall: 0 }
    this.bot.pathfinder.setGoal(null); this.pose = ''; this.item = ''; this.strolls = true; this.at = { pos: me, yaw: me.yaw }
    for (const [x, z] of points) {
      const goal = { x: o.mid[0] + x, z: o.mid[1] + z }; let last = Date.now()
      for (const until = last + 15000; Date.now() < until && Walk.apart(o, me, goal) > 0.4;) { this.check(turn); const now = Date.now(); me.yaw = this.at.yaw = Walk.towards(o, me, goal); Walk.step(o, me, { forward: true }, Math.min(0.1, (now - last) / 1000)); last = now; await sleep(45) }
    }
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

  // Wedged against a corner she would walk on the spot for ever: put her in the middle of a free cell.
  _loosen () {
    let last = null; let still = 0
    return setInterval(() => {
      const e = this.bot.entity; if (!e || !this.bot.pathfinder.isMoving()) { still = 0; return }
      const p = e.position; still = last && p.distanceTo(last) < 0.06 ? still + 1 : 0; last = p.clone()
      if (still < 3) return
      still = 0; let best = null; const open = (q) => this.bot.blockAt(q)?.boundingBox === 'empty'
      for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) { const q = p.floored().offset(x, 0, z); const far = q.offset(0.5, 0, 0.5).distanceTo(p); if (far > 0.15 && open(q) && open(q.offset(0, 1, 0)) && !open(q.offset(0, -1, 0)) && (!best || far < best.far)) best = { q, far } }
      if (best) { this.freed = (this.freed || 0) + 1; this.server.run(`tp ${this.name} ${best.q.x + 0.5} ${best.q.y} ${best.q.z + 0.5}`) }
    }, 500)
  }

  async go (turn, place, range = 1) {
    this.check(turn); this.pose = ''; this.item = ''; if (this.strolls && this.at) await this._land(turn); this.at = null; this.strolls = false
    const p = Array.isArray(place) ? v(place) : place
    let late; const loose = this._loosen()
    try {
      await Promise.race([this.bot.pathfinder.goto(new goals.GoalNear(p.x, p.y, p.z, range)),
        new Promise((resolve, reject) => { late = setTimeout(() => reject(new Error('no way')), 45000) })])
    } catch (e) {
      this.check(turn)
      this.bot.pathfinder.setGoal(null)
      if (this.bot.entity.position.distanceTo(p) > range + 2) { // stuck: rather there than not at all
        this.lost = (this.lost || 0) + 1
        this.server.run(`tp ${this.name} ${p.x + 0.5} ${p.y} ${p.z + 0.5}`); await sleep(500)
      }
    } finally { clearTimeout(late); clearInterval(loose) }
    this.check(turn)
  }

  // Stand exactly on a spot, looking at something, in a pose.
  async settle (turn, place, look, pose) {
    await this.go(turn, place, 1)
    this.server.run(`tp ${this.name} ${place[0] + 0.5} ${place[1]} ${place[2] + 0.5}`)
    await sleep(250)
    await this.bot.lookAt(v(look), true)
    this.pose = pose
  }

  // Sit or lie down where the world knows no seat: she walks up to `near`, the window shows the rest.
  async seat (turn, near, pos, yaw, pose, item = '') {
    await this.go(turn, near, 1)
    await this.emptyHand()
    this.at = { pos: { x: pos[0], y: pos[1], z: pos[2] }, yaw }; this.pose = pose; this.item = item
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
    await this.bot.lookAt(pos.offset(0.5, 0.5, 0.5), true)
    const t = setInterval(() => this.view.tell('swing', 'her'), 300)
    try { this.swing(); await this.bot.dig(b, true); return true } catch (e) { return false } finally { clearInterval(t) }
  }

  async put (turn, item, pos) { // a block onto what is below it
    this.check(turn)
    await this.take(item)
    const below = this.bot.blockAt(pos.offset(0, -1, 0))
    if (!below || below.name === 'air' || !this.has(item)) return false
    await this.bot.lookAt(pos.offset(0.5, 0, 0.5), true)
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
    const turn = ++this.turn
    this.bot.pathfinder.setGoal(null)
    if (!Object.prototype.hasOwnProperty.call(DO, what)) return { ok: false, text: `不会做：${what}` }
    try {
      while (this.riding) await sleep(200) // still in the air from before
      this.check(turn)
      const there = WHERE[what] && Planet.get(WHERE[what]); let trip = ''
      if (there && there !== this.planet()) { await this.ride(turn, there, more.together); trip = `坐鲸鱼巴士去了${there.name}，` }
      this.what = what; const text = await DO[what].call(this, turn, more)
      this.check(turn)
      return { ok: true, text: trip + text }
    } catch (e) {
      if (e instanceof Stopped || turn !== this.turn) return { stopped: true }
      process.stderr.write(`[life] ${what}: ${e.stack}\n`)
      return { ok: false, text: '' }
    } finally { // she stays sitting till she thinks of something else; everything else ends
      if (turn === this.turn) this.what = ''
      if (turn === this.turn && !/^(sit|floor|swing|sleep)/.test(this.pose)) { this.pose = ''; this.item = '' }
    }
  }

  listen (ms = 30000) { this.listening = Date.now() + ms }
  stop () { this.turn++; this.what = ''; this.pose = ''; this.item = ''; if (!this.strolls) this.at = null; if (this.bot) this.bot.pathfinder.setGoal(null) }
}

module.exports = { Body }
