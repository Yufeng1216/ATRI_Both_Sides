// You pat her head or hug her (Q, F in the window), or she comes and hugs you: whatever she is at,
// she stops for it, turns to you and answers with her face, her arms and a word. What she says
// about it beyond that is the model's (app/features/home.py hears of it as "touch").
const Planet = require('./page/planet')
const Walk = require('./page/walk')

const FAR = 1.6 // as far as you reach
const SECS = { pat: 3.4, hug: 4.2 }
const WORDS = {
  pat: ['嘿嘿，好舒服', '唔……再摸一下嘛', '头、头发会乱掉的啦', '嗯……暖暖的', '哼哼，萝卜子很乖吧'],
  hug: ['哇……抱住了', '嗯……好暖和', '再抱一小会儿', '最喜欢主人了', '抓到你啦'],
  asleep: ['嗯……唔……', '（睡着了，嘴角弯了一下）', '……主人……（说梦话）']
}

class Touch {
  constructor (body, guest, view, told) { Object.assign(this, { body, guest, view, told, last: '' }) }

  // Whether you can reach her now: 'asleep', 'yes' or ''.
  can () {
    const { body, guest } = this; const you = guest.pos; const her = body.at && body.at.pos
    if (!you || !her || (guest.sat && guest.sat.until) || guest.inCab || guest.wet || her.wet || body.riding || body.gliding || (body.touched && body.touched.kind !== 'met')) return ''
    if (body.seated ? /cab/.test(body.pose) : /swim/.test(body.pose)) return ''
    const o = Planet.of(you.x); if (Planet.of(her.x) !== o || Math.abs(you.y - her.y) > 1.2 || Math.min(Walk.apart(o, you, her), Walk.apart(o, you, this._heart(o, her))) > FAR) return ''
    return /sleep/.test(body.pose) ? 'asleep' : 'yes'
  }

  // where her shoulders are over the ground: lying down, a good way behind her feet
  _heart (o, her) { if (!/sleep/.test(this.body.pose)) return her; const p = Walk.on(o, [her.x - o.mid[0], her.z - o.mid[1], her.yaw || this.body.at.yaw || 0], [0, 0, 0.95]); return { x: p.x, y: her.y, z: p.z } }

  hint () { return !this.guest.sat && this.can() ? 'Q  摸摸头   F  抱抱' : '' }

  // hers: it is she who hugs you
  start (kind, hers = false) {
    const c = this.can(); if (!c || !SECS[kind] || (hers && c === 'asleep')) return false
    if (this.guest.sat) this.guest.up() // you get up for it
    const { body, guest } = this; const o = guest.planet(); const her = body.at.pos; const you = guest.pos; const until = Date.now() + SECS[kind] * 1000
    body.touched = { kind, until }; body.stepped = 0
    if (!body.seated && c === 'yes') { const yaw = Walk.toward(o, her, you); body.at.yaw = her.yaw = yaw; body.at.pitch = 0; this._close(o, her, you, kind === 'hug' ? 0.25 : 0.44) }
    const heart = this._heart(o, her); guest.yaw = guest.face = Walk.toward(o, you, heart)
    guest.sit({ at: [you.x, you.y, you.z], yaw: guest.face, pose: kind === 'hug' ? 'embrace' : 'stroke', does: kind === 'hug' ? '抱着你' : '摸你的头', until })
    if (body.seated || c === 'asleep') this._bend(o, heart, you, until, c === 'asleep' ? 0.42 : kind === 'pat' ? 0.55 : Math.abs(Math.atan2(Math.sin(Walk.toward(o, her, you) - body.at.yaw), Math.cos(Walk.toward(o, her, you) - body.at.yaw))) < 0.9 ? 0.44 : 0.32)
    const list = WORDS[c === 'asleep' ? c : kind].filter((w) => w !== this.last); this.last = list[Math.floor(Math.random() * list.length)]
    if (hers || Math.random() < 0.5) setTimeout(() => this.told({ event: 'touch_word', kind: c === 'asleep' ? c : kind, text: this.last }), 500) // often her face and arms say it all; the desktop has her voice and says when it is seen (features/home.py)
    if (!hers) this.told({ event: 'touch', kind, asleep: c === 'asleep' })
    return true
  }

  // She sits or lies: it is you who comes close, and goes back to where you stood before it is over.
  _bend (o, to, from, until, near) {
    const gap = Walk.apart(o, from, to); const most = Math.max(0, 1 - near / Math.max(gap, 0.05)); const begun = Date.now(); const { guest } = this; const mine = guest.sat; if (!most) return
    const timer = setInterval(() => {
      const now = Date.now(); if (guest.sat !== mine) { clearInterval(timer); return } const s = Math.min(1, (now - begun) / 550, Math.max(0, until - 60 - now) / 450); const k = most * s * s * (3 - 2 * s)
      guest.pos.x = from.x + (to.x - from.x) * k; guest.pos.z = from.z + (to.z - from.z) * k
    }, 30)
  }

  // She comes up to you, that last step, as far as the ground there lets her.
  _close (o, her, you, near) {
    const timer = setInterval(() => {
      const gap = Walk.apart(o, her, you); const t = this.body.touched; if (!t || Math.abs(gap - near) < 0.04 || Date.now() > t.until - 1500) { clearInterval(timer); return }
      const k = Math.max(-0.06, Math.min(0.06, gap - near)) / Math.max(gap, 0.05); const p = { x: her.x + (you.x - her.x) * k, z: her.z + (you.z - her.z) * k }
      if (Walk.free(o, p.x, p.z)) Object.assign(her, p); else clearInterval(timer)
    }, 30)
  }
}

module.exports = { Touch, WORDS }
