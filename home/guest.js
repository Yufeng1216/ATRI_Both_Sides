// You, on the island: a visitor, moved over the ball by the keys in the window (page/steer.js,
// page/walk.js). You can walk, talk, ride and read her letters; there is nothing you could break.
const { Vec3 } = require('vec3')
const { PLACES } = require('./island')
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Tabby = require('./page/tabby')
const NPCS = require('./npcs.json')

class Guest {
  constructor (view) { this.view = view; this.pos = null; this.yaw = this.face = 0; this.pitch = 0; this.wet = false; this.puts = 0; this.by = ''; this.letters = []; this.her = () => null; this.onRide = () => {}; this.onHeard = () => {}; this.lines = {}; this.goal = 0 }

  planet () { return Planet.of(this.pos ? this.pos.x : 0) }
  taken (o) { this.inCab = false; this.put(o, o.stop[0] + 1.5, o.stop[2] + 0.5) } // along on the whale
  put (o, x, z, yaw = this.yaw) { const p = Walk.open(o, { x, z }); this.pos = new Vec3(p.x, 64, p.z); this.yaw = this.face = yaw; this.puts++; this.by = '' } // the window does as it is told here

  enter () {
    if (this.pos) return
    const her = this.her(); const o = her ? Planet.of(her.x) : Planet.LIST[0]; this.put(o, o.spawn[0] + 0.5, o.spawn[2] + 0.5, 0)
    this.timer = setInterval(() => this._tell(), 50)
    this.view.play(true)
  }

  leave () {
    this.inCab = false; this.pos = null
    clearInterval(this.timer)
    this.view.play(false); this.view.tell('you', null)
  }

  _tell () {
    if (!this.pos) return
    const at = this.inCab ? Tabby.seat(Date.now(), 1).pos : this.pos
    this.view.tell('you', { pos: at, yaw: this.yaw, face: this.face, pitch: this.pitch, pose: this.inCab ? 'sit+cab1' : this.wet ? 'swim' : '', item: '', put: this.puts, by: this.by })
    this._greet(at)
  }

  // ----- the tabby bus (page/tabby.js): on and off wherever it walks -----
  _cat (p) { const r = Tabby.at(Date.now()); return Math.hypot(Tabby.MID[0] + r.x - p.x, Tabby.MID[1] + r.z - p.z) < 3.8 }
  _board () { this.inCab = !this.inCab; if (this.inCab) { this.view.tell('held', 'E  下车'); return } const { x, z, yaw } = Tabby.at(Date.now()); this.put(Planet.get('tokyo'), Tabby.MID[0] + x - Math.cos(yaw) * 2.3, Tabby.MID[1] + z + Math.sin(yaw) * 2.3) }

  // ----- who lives on the planets: they only have their lines, and only for ears close by -----
  _near (p, far) { return Object.entries(NPCS).find(([, n]) => Math.hypot(n.at[0] + 0.5 - p.x, n.at[2] + 0.5 - p.z) < far) }
  _say (who) {
    const n = NPCS[who]; if (!(this.lines[who] || []).length) this.lines[who] = n.lines.map((l) => [Math.random(), l]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
    const text = this.lines[who].pop(); this.view.tell('npc', { who, text })
    const her = this.her(); if (her && Math.hypot(n.at[0] - her.x, n.at[2] - her.z) < 10) this.onHeard(n.name, text)
  }

  _greet (p) { // the first time you come near, they speak by themselves
    const found = this._near(p, 4); const who = found ? found[0] : ''
    if (who && who !== this.met) { this._say(who); this.view.tell('held', `E  和${found[1].name}说话`) }
    if (who || !this._near(p, 8)) this.met = who
    const o = this.planet(); const stop = Math.hypot(p.x - o.stop[0], p.z - o.stop[2]) < 2.6
    if (stop && !this.atStop) { this.goal = Planet.LIST.indexOf(o); this._next() }
    this.atStop = stop && !this.inCab
    const cat = !this.inCab && !who && !stop && this._cat(p); if (cat && !this.byCat) this.view.tell('held', 'E  坐上橘猫巴士'); this.byCat = cat
  }

  _next () { const o = this.planet(); do this.goal = (this.goal + 1) % Planet.LIST.length; while (Planet.LIST[this.goal] === o); this.view.tell('held', `鲸鱼巴士 → ${Planet.LIST[this.goal].name}   E 出发 · 右键换一颗`) }

  act () {
    const p = this.pos; if (!p) return
    if (this.inCab) { this._board(); return }
    const found = this._near(p, 4.5)
    if (found) this._say(found[0]); else if (this.atStop) this._call(); else if (this._cat(p)) this._board(); else if (Math.hypot(p.x - PLACES.mailbox[0] - 0.5, p.z - PLACES.mailbox[2] - 0.5) < 3) this.letter()
  }

  _call () { // the whale is on its way: pressing again changes nothing
    if (Date.now() < (this.called || 0)) return
    this.called = Date.now() + 12000; this.view.tell('held', `鲸鱼巴士马上就来，去${Planet.LIST[this.goal].name}`); this.onRide(Planet.LIST[this.goal])
  }

  letter () { this.view.tell('letter', this.letters.length ? this.letters[this.letters.length - 1] : '（信箱是空的，她还没写过信）') }

  on (kind, d, page) { // from the window; nothing in it is trusted to be well formed
    if (!this.pos) return
    if (kind === 'me') {
      if (!d || !Number.isFinite(d.yaw) || !Number.isFinite(d.pitch)) return
      this.yaw = d.yaw; this.pitch = d.pitch; this.face = Number.isFinite(d.face) ? d.face : d.yaw; if (this.inCab) return
      if (d.put !== this.puts || ![d.x, d.y, d.z].every(Number.isFinite) || d.y < 55 || d.y > 90) return // from before the world put you elsewhere
      const o = this.planet(); if (Planet.of(d.x) !== o || Math.hypot(d.x - o.mid[0], d.z - o.mid[1]) > Math.PI * o.r + 1) return
      this.pos = new Vec3(d.x, d.y, d.z); this.wet = !!d.wet; this.by = page
    } else if (kind === 'act') this.act()
    else if (kind === 'use' && this.atStop) this._next()
    else if (kind === 'use' || kind === 'hit') this.view.tell('swing', 'you') // a wave of the hand, nothing more
  }
}

module.exports = { Guest }
