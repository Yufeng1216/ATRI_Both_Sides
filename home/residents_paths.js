// So few people in so large a town, and most of the day at a table somewhere: by chance alone you would never meet one. So now
// and then, when you have been about for a while and seen none of them, the one who is nearest (and has not done so lately) picks
// as the next thing to do one that is a few houses from where you are: a drink from the machine, a look at a stall. They walk
// there like anywhere else and know nothing of you; nobody comes up to you for it, and nothing tells you.
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Clock = require('./world_clock')
const { places } = require('./places')

const MIN = 60000; const SEEN = 16; const FROM = 6; const TO = 24 // blocks: near enough to have seen each other; how far from you their errand is
class Paths {
  constructor (all) { this.all = all; this.last = this.since = 0; this.sent = []; this.next = 0 }

  // you, on foot in the streets of a town where somebody lives
  _you () { const g = this.all.guest; if (!g.pos || g.inCab || this.all.talking) return null; const o = g.planet(); return this.all.all.some((p) => p.key === o.key) && !Walk.roof(o, g.pos) ? { o, pos: g.pos } : null }

  tick (now) {
    if (now < this.next) return; this.next = now + 5000; const { all } = this; const you = this._you(); if (!you) { if (!all.guest.pos) this.since = 0; return }
    if (you.o.key !== this.key) { this.key = you.o.key; this.since = now } else this.since = this.since || now
    if (all.all.some((p) => p.key === you.o.key && all.about(p, you.pos) && Walk.apart(you.o, you.pos, all.where(p)) < SEEN)) { this.last = now; return }
    const every = (all.set.cross_every_minutes === undefined ? 5 : all.set.cross_every_minutes) * MIN; if (!every || now - this.since < 0.75 * MIN || now - this.last < every) return
    if (this.sent.some(([p, trip]) => trip && p.trip === trip)) return // one is on the way
    const free = all.all.filter((p) => p.key === you.o.key && p.state.kind === 'at' && all.free(p) && !p.wait && !p.extra && now - (p.since || 0) > 1.5 * MIN && all._block(p).go.length && !all.meets.has(p.id) && !all.will.holds(p))
      .map((p) => [Walk.apart(you.o, you.pos, all.where(p)) + (this.sent.some(([q, , t]) => q === p && now - t < 20 * MIN) ? 400 : 0), p]).sort((a, b) => a[0] - b[0])[0]
    if (!free) return; const p = free[1]; const h = Clock.real()
    const near = places(p.key).filter((q) => !q.home && !p.did.includes(q.does) && all._open(q, h, p)).map((q) => [Math.min(...q.spots.map((s) => Walk.apart(you.o, you.pos, s))), q]).filter(([d]) => d > FROM && d < TO); if (!near.length) return
    const q = near[Math.floor(now / 7919) % near.length][1]; p.extra = { place: q, begun: true, stay: 5, until: now + 15 * MIN }; all.leave(p); all.go(p, q, 5, false); this.sent = [[p, p.trip, now], ...this.sent.filter(([r]) => r !== p)]; this.last = Math.max(this.last, now - every + 1.5 * MIN) // (if they do not get here, another may)
  }
}
module.exports = { Paths }
