// The same for her (residents_senses.js): on whatever planet she is, what is new around her comes in all the time, and goes along
// with the next question to the model (app/features/home.py): what to do next grows out of what she has just seen. How tired, hungry,
// bored or lonely she is goes up and down as theirs does (residents_feel.js), by what she really does; her.json says what does her good.
// When a lot strikes her while she stands about, she thinks sooner; she turns to what is new. She says nothing of it by herself.
const { Vec3 } = require('vec3')
const Walk = require('./page/walk')
const Planet = require('./page/planet')
const Clock = require('./world_clock')
const { SEATS } = require('./seats')
const { USES } = require('./uses')
const { Senses, LIGHT, BODY } = require('./residents_senses')
const HER = require('./her.json')

const DAY = [{ from: 7, name: '醒着', go: [1] }, { from: 23, name: '睡觉', go: [] }]; const OF = Object.fromEntries(Object.entries(HER.kinds).map(([k, r]) => [k, new RegExp(`^(${r})$`)]))
const SIGHT = 8; const LOVES = /海|蟹|鱼|花|兔|猫|星|草莓|蛋糕|烟花|贝壳|鲸|水母/
class HerSenses {
  constructor (body, guest, residents, say) { Object.assign(this, { body, guest, residents, say, seen: new Map(), last: [], told: '', stir: 0, glanced: 0, strange: Date.now(), body_: {}, p: { id: 'atri', who: HER, day: DAY, did: [], state: {} } }); residents.feel.start(this.p) }
  start () { this.timer = setInterval(() => { try { this.tick(Date.now()) } catch (e) { console.log('senses', e.message) } }, 1500); this.timer.unref() }
  _around (at) {
    const o = Planet.of(at.x); const out = []; const near = (q, far) => q && Planet.of(q.x) === o && Walk.apart(o, at, q) < far
    for (const s of SEATS[o.key] || []) if (s.does && !s.home && Math.abs(s.at[1] - at.y) < 2 && near({ x: s.at[0], z: s.at[2] }, SIGHT)) out.push([s.does, 0.3, `旁边可以${s.does}`, { x: s.at[0], y: s.at[1] + 1, z: s.at[2] }])
    for (const u of USES[o.key] || []) if (u.does && !u.map && !u.home && !u.roof && near({ x: o.mid[0] + u.at[0], z: o.mid[1] + u.at[1] }, SIGHT)) out.push([u.does, 0.3, `旁边可以${u.does}`])
    for (const p of this.residents.all) if (p.key === o.key && p.state.kind !== 'in' && near(this.residents.where(p), 9)) { const q = this.residents.where(p); out.push(['who ' + p.id, 0.7, `看见${p.who.looks}${p.state.kind === 'walk' ? '走过去' : '在附近'}`, { x: q.x, y: q.y + 1.3, z: q.z }]) }
    const g = this.guest; if (g.pos && near(g.pos, 10)) out.push(['you', 0.8, g.inCab === g.car ? '主人开着小黑车在旁边' : g.sat ? '主人就坐在附近' : '主人就在附近'])
    const h = Clock.real(); const l = LIGHT.filter(([from]) => h >= from && h < from + 0.6).pop(); if (l && o.key === 'tokyo') out.push(['light ' + l[0], 0.6, l[1]])
    for (const k in BODY) { if (k === 'strain') continue; const over = this.p.feel[k] > BODY[k][0]; if (over && !this.body_[k]) out.push(['body ' + k, 0.8, BODY[k][1]]); this.body_[k] = over || (this.body_[k] && this.p.feel[k] > BODY[k][0] - 0.15) }
    return out
  }
  _feels (now, at) {
    const { body, p } = this; const f = p.feel; const dt = (now - f.at) / 3600000; if (dt < 0.004) return; f.at = now; const { feel } = this.residents; if (dt > 1.5) { feel.start(p, now); return }
    const g = this.guest; const asleep = /sleep/.test(body.pose || ''); const by = !!(at && g.pos && Planet.of(g.pos.x) === Planet.of(at.x) && Walk.apart(Planet.of(at.x), at, g.pos) < 14)
    feel._drift(p, dt, { asleep, work: false, run: false, walk: !!body.what && !body.seated && !asleep, kinds: body.what ? Object.keys(OF).filter((k) => OF[k].test(body.what)) : ['rest'], company: by || OF.company.test(body.what || '') })
  }
  // what would do her good now: { activity: how much }
  pulls () { const w = { ...this.residents.feel.wants(this.p), company: 0.9 * this.p.feel.lonely }; const out = {}; for (const k in OF) for (const name of HER.kinds[k].split('|')) if (!/\W/.test(name)) out[name] = +Math.max(out[name] || 0, w[k]).toFixed(2); return out }
  tick (now) {
    const at = this.body.at && !this.body.riding && this.body.place(); this._feels(now, at); if (!at || /sleep/.test(this.body.pose || '')) return; this.stir *= 0.985; let best = null
    for (const [key, pull, text, spot] of this._around(at)) {
      const had = this.seen.get(key); const strikes = (pull + (LOVES.test(text) ? 0.35 : 0)) * Senses.fresh(had, now); if (!had || now - had.at > 20000) this.seen.set(key, { at: now, n: (had ? had.n : 0) + 1 }); else had.at = now
      if (strikes > 0.25 && key !== 'you') { this.stir += strikes * 0.35; if (!best || strikes > best.strikes) best = { strikes, spot, text } }
      if (strikes > 0.25) this.last = [...this.last.filter((x) => x.text !== text), { text, at: now, strikes }].slice(-12)
    }
    if (this.seen.size > 400) this.seen.clear()
    const idle = !this.body.what && !this.body.seated && !(this.body.hush && this.body.hush.on())
    if (idle && best && best.spot && best.strikes > 0.45 && now - this.glanced > 25000) { this.glanced = now; Promise.resolve(this.body.look(new Vec3(best.spot.x, best.spot.y, best.spot.z))).catch(() => {}) }
    if (idle && this.stir > 1.6 && now - this.strange > 8 * 60000) { this.stir = 0; this.strange = now; this.say({ event: 'stirred' }) }
    this.last = this.last.filter((x) => now - x.at < 8 * 60000); const text = [...this.last].sort((a, b) => b.strikes - a.strikes).slice(0, 4).map((x) => x.text).join('；')
    const feel = this.residents.feel.words(this.p); const all = text + feel; if ((all !== this.told && now - (this.saidAt || 0) > 10000) || now - (this.saidAt || 0) > 5 * 60000) { this.told = all; this.saidAt = now; this.say({ event: 'sensed', text, feel, pulls: this.pulls() }) }
  }
}
module.exports = { HerSenses }
