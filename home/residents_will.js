// What they do towards you of their own accord: a look when you come into sight, and perhaps they walk over and speak; "come, I'll
// show you", and they go ahead and wait for you; a word more when you are silent. Whether they do any of it, they decide themselves
// (app/home_residents.py, app/resident_will.py); here is only how, on foot, and when it would be too much.
const Walk = require('./page/walk')
const Planet = require('./page/planet')
const { places } = require('./places')

const YOU = 'you'; const SIGHT = 13; const FAR = 34; const MIN = 60000
class Will {
  constructor (all) { this.all = all; this.leading = null; this.sawAt = 0; this.cameAt = -1e9 }

  // you, as one they could go to now: on foot, in their sight or nearly, and not again and again
  you (p, now = Date.now()) {
    const { all } = this; const g = all.guest; if (!g.pos || g.inCab || all.talking || this.leading || !all._here(p) || now - (p.cameTo || -1e9) < (p.bond.stage > 2 ? 12 : 25) * MIN || now - this.cameAt < 5 * MIN) return null
    const d = Walk.apart(Planet.get(p.key), g.pos, all.where(p)); return d < FAR && all.about(p, g.pos) ? { id: YOU, doing: g.sat ? '坐着' : '在附近走走看看', ward: all.ward(p) } : null
  }
  place () { const { x, z } = this.all.guest.pos; return { who: YOU, does: '找他说话', spots: [{ x, z, by: 1.5 }] } }

  tick (now) { this._sees(now); this._after(now); this._leads(now); this._quiet(now) }

  // somebody comes into sight: does it change what they are about to do?
  _sees (now) {
    const { all } = this; const g = all.guest; if (!g.pos || g.inCab || all.talking || this.leading || now - this.sawAt < 90000) return
    const p = all.all.filter((p) => p.state.kind === 'at' && all.free(p) && !p.wait && !all.meets.has(p.id) && now - (p.sawYou || 0) > 20 * MIN && now - p.asked > 3 * MIN && this.you(p, now)).map((p) => [Walk.apart(Planet.get(p.key), g.pos, all.where(p)), p]).filter(([d]) => d < SIGHT).sort((a, b) => a[0] - b[0])[0]
    if (!p) return; this.sawAt = p[1].sawYou = now; p[1].glimpse = p[1].until || now; all._think(p[1], ['看见一个不认识的人在附近', '看见那个见过几次的人在附近'][p[1].bond.stage] || '看见他在附近', true)
  }
  // true: it was only a look, they go on with what they were at
  stays (p, extra) { const until = p.glimpse; p.glimpse = 0; if (!until || extra) return false; p.until = Math.max(until, Date.now() + 20000); p.mutter = ''; return true }

  // on the way to you, who go on meanwhile
  _after (now) {
    const { all } = this; for (const p of all.all) {
      const t = p.trip; if (!t || !t.place || t.place.who !== YOU || p.state.kind !== 'walk') continue; const g = all.guest; if (!g.pos || g.inCab || all.talking || g.planet().key !== p.key) { this._up(p); continue }
      const o = Planet.get(p.key); const at = all.where(p); if (Walk.apart(o, g.pos, at) < 2.2 && Math.abs(at.y - g.pos.y) < 1.8) { all.found(p, YOU); this.came(p); continue }
      if (Walk.apart(o, g.pos, t.spot) > 2.5 && now - (p.turned || 0) > 2500) { p.turned = now; if ((p.tries = (p.tries || 0) + 1) > 6) this._up(p); else all.go(p, this.place(), 0, false) }
    }
  }
  _up (p) { p.tries = 0; this.all.found(p, YOU); this.all.view.tell('resident_act', { id: p.id, act: '叹气' }) } // you are gone
  came (p) {
    const { all } = this; const g = all.guest; const now = Date.now(); p.tries = 0; p.place = null; if (!g.pos || all.talking || g.planet().key !== p.key || Walk.apart(Planet.get(p.key), g.pos, all.where(p)) > 4) { p.until = now + 3000; return }
    p.cameTo = this.cameAt = p.noticed = now; p.at = { ...all.where(p), yaw: Walk.toward(Planet.get(p.key), p.at, g.pos) }; all._stand(p); p.until = now + 32000; all.ask(p, 'notice', '', { came: p.why || '想和他说句话' })
  }

  // ----- "come along" -----
  lead (p, n) { const q = places(p.key).find((q) => q.id === n); if (q && !q.home && !this.leading && this.all._open(q, require('./world_clock').real(), p)) this.leading = { p, place: q, since: Date.now(), step: 'said' } }
  holds (p) { return !!this.leading && this.leading.p === p && !!p.held }
  _leads (now) {
    const l = this.leading; const { all } = this; if (!l) return; const { p, place } = l; const g = all.guest; const o = Planet.get(p.key); const lost = !g.pos || g.planet() !== o
    if (l.step === 'said') { if (now - l.since < 4500) return; if (all.talking && all.talking.p === p) all.bye(); p.extra = null; p.afoot = true; p.until = now + 60000; l.step = 'go'; l.since = now; all.go(p, place, 12, false); return }
    const stop = () => { if (p.held) all.release(p); p.afoot = false; this.leading = null }
    if (all.talking) { if (all.talking.p === p) l.since = now; return }
    if (lost || now - l.since > 8 * MIN) { stop(); return }
    if (!p.trip) { const there = p.place === place; if (!there && now - l.since < 8000) return; stop(); if (there) { p.noticed = now; all.ask(p, 'notice', '', { came: `带他到了这里：${place.does}` }) } return }
    const d = Walk.apart(o, g.pos, all.where(p))
    if (!p.held && d > 7 && p.state.kind === 'walk') { all.hold(p, g.pos); l.waits = now; all.view.tell('resident_act', { id: p.id, act: '挥手' }) } else if (p.held && d < 4.2) all.release(p); else if (p.held && now - l.waits > 50000) stop() // you did not come: they go there alone
  }

  // ----- you say nothing for a while -----
  heard (t, text) { t.spoke = true; t.last = Date.now() + String(text || '').length * 190 } // they have spoken
  yours (t) { t.quiet = 0; t.last = 0 }
  types () { const t = this.all.talking; if (!t) return; t.typed = Date.now(); if (t.last) t.last = t.typed }
  _quiet (now) { const t = this.all.talking; if (!t || t.ends || !t.last || (t.quiet || 0) >= 2 || now - t.last < 15000) return; t.quiet = (t.quiet || 0) + 1; t.last = 0; this.all.ask(t.p, 'quiet') }
}
module.exports = { Will, YOU }
