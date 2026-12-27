// What you do with your body, put into words: waving, jumping, spinning round, running up to somebody. A single picture cannot show it and a
// model would have to guess; the world knows. Those who stand near and could see it are told with the next question ("他刚才挥了两次手，跳了一下"),
// ATRI and the residents alike, and whoever you wave at waves back at once, without anybody being asked.
const Walk = require('./page/walk')
const Planet = require('./page/planet')

const KEEP = 25000; const SEES = 13; const TIMES = ['', '一', '两', '三', '四', '五']
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); const times = (n) => TIMES[n] || '好多'
const WORDS = { wave: (n) => `挥了${times(n)}${n > 1 ? '次' : '下'}手`, jump: (n) => `跳了${times(n)}下`, spin: (n) => `原地转了${times(n)}圈`, run: () => '跑了过来', away: () => '转身跑开了', nod: (n) => (n > 1 ? '连连点头' : '点了点头'), shake: () => '摇了摇头', circle: () => '绕着走了一圈', lie: () => '躺下了', sit: () => '坐下了', up: () => '站了起来' }

class Deeds {
  constructor () { this.all = []; this.last = null; this.turned = 0; this.ground = null; this.up = false; this.bob = []; this.sway = []; this.sits = ''; this.fast = 0 }
  add (what, now = Date.now()) { const l = this.all[this.all.length - 1]; if (l && l.what === what && now - l.at < 6000) { l.n++; l.at = now } else this.all.push({ what, n: 1, at: now }); this.all = this.all.filter((d) => now - d.at < KEEP).slice(-8); if (this.on) this.on(what) }

  // where you are and how you look, ten times a second or more (guest.js)
  moved (p, now = Date.now()) { // { x, y, z, yaw, pitch }
    const l = this.last; this.last = { ...p, at: now }; if (!l || now - l.at > 1500 || Math.hypot(p.x - l.x, p.z - l.z) > 3) { this.turned = 0; this.ground = p.y; this.bob = []; this.sway = []; return }
    const dt = Math.max(0.001, (now - l.at) / 1000); const pace = Math.hypot(p.x - l.x, p.z - l.z) / dt; const still = pace < 0.4
    if (this.up) { if (p.y - this.ground < 0.12 || now - this.up > 1500) { this.up = false; if (p.y - this.ground < 0.3) this.add('jump', now) } } else if (p.y - this.ground > 0.38 && p.y > l.y) this.up = now; else if (Math.abs(p.y - l.y) < 0.02) this.ground = p.y
    const turn = wrap(p.yaw - l.yaw); if (still && Math.abs(turn) < 1.2) { if (this.turned * turn < 0) this.turned = 0; this.turned += turn; if (Math.abs(this.turned) > 6) { this.add('spin', now); this.turned = 0 } } else this.turned = 0
    if (still) { this._shakes(this.bob, p.pitch - l.pitch, 'nod', now); this._shakes(this.sway, turn, 'shake', now) } else { this.bob = []; this.sway = [] }
    this.fast = pace > 3.6 ? this.fast + dt : 0
  }
  // the head goes to and fro in small strokes: up and down, or from side to side
  _shakes (list, d, what, now) {
    if (Math.abs(d) < 0.012) return; const s = Math.sign(d); const l = list[list.length - 1]; if (!l || l.s !== s) list.push({ s, far: Math.abs(d), at: now }); else l.far += Math.abs(d)
    while (list.length && now - list[0].at > 1800) list.shift(); const strokes = list.slice(0, -1).filter((q) => q.far > 0.09 && q.far < 0.9); if (strokes.length >= 4) { this.add(what, now); list.length = 0 }
  }
  sat (pose, now = Date.now()) { const s = /sleep/.test(pose) ? 'lie' : /sit|floor/.test(pose) ? 'sit' : ''; if (s !== this.sits) { this.add(s || 'up', now); this.sits = s } }

  // for somebody at `at`: what they have seen you do, or ''. towards: only what was meant for them (you looked their way)
  seen (guest, at, now = Date.now()) {
    if (!guest.pos || !at) return ''; const o = Planet.of(at.x); if (Planet.of(guest.pos.x) !== o || Math.abs(guest.pos.y - at.y) > 3 || Walk.apart(o, guest.pos, at) > SEES) return ''
    const list = this.all.filter((d) => now - d.at < KEEP); if (!list.length) return ''; const ago = Math.round((now - list[list.length - 1].at) / 1000)
    return `${ago < 4 ? '刚刚' : `${ago} 秒前`}${this.facing(guest, at) ? '朝着你' : ''}${list.map((d) => WORDS[d.what](d.n)).join('，')}`
  }
  facing (guest, at) { return Math.abs(wrap(Walk.toward(guest.planet(), guest.pos, at) - guest.yaw)) < 0.7 }
}
module.exports = { Deeds, SEES }
