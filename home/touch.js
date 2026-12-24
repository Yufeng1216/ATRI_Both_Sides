// You pat her head or hug her (Q, F in the window), or she comes and hugs you: whatever she is at,
// she stops for it, turns to you and answers with her face, her arms and a word. What she says
// about it beyond that is the model's (app/features/home.py hears of it as "touch").
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Measure = require('./page/measure')

const FAR = 1.6 // as far as you reach
const SECS = { pat: 3.4, hug: 4.2 }
const WORDS = {
  pat: ['诶嘿嘿……', '唔……再摸一下嘛', '头、头发会乱掉的啦', '嗯……暖暖的', '哼哼，萝卜子很乖吧'],
  hug: ['哇……抱住了', '嗯……好暖和', '再抱一小会儿', '嘿嘿，主人', '抓到你啦'],
  asleep: ['嗯……唔……', '（睡着了，嘴角弯了一下）']
}

class Touch {
  constructor (body, guest, view, told) { Object.assign(this, { body, guest, view, told, last: '' }) }

  // Whether you can reach her now: 'asleep', 'yes' or ''.
  can () {
    const { body, guest } = this; const you = guest.pos; const her = body.at && body.at.pos
    if (!you || !her || guest.sat || guest.inCab || guest.wet || her.wet || body.riding || body.gliding || body.touched) return ''
    if (body.seated ? /cab/.test(body.pose) : /swim/.test(body.pose)) return ''
    const o = Planet.of(you.x); if (Planet.of(her.x) !== o || Math.abs(you.y - her.y) > 1.2 || Walk.apart(o, you, her) > FAR) return ''
    return /sleep/.test(body.pose) ? 'asleep' : 'yes'
  }

  hint () { const c = this.can(); return c === 'yes' ? 'Q  摸摸头   F  抱抱' : c ? 'Q  摸摸头' : '' }

  // hers: it is she who hugs you
  start (kind, hers = false) {
    const c = this.can(); if (!c || !SECS[kind] || (c === 'asleep' && kind === 'hug')) return false
    const { body, guest } = this; const o = guest.planet(); const her = body.at.pos; const you = guest.pos; const until = Date.now() + SECS[kind] * 1000
    body.touched = { kind, until }; body.stepped = 0
    if (!body.seated && c === 'yes') { const yaw = Walk.toward(o, her, you); body.at.yaw = her.yaw = yaw; body.at.pitch = 0; this._close(o, her, you, (kind === 'hug' ? 0.4 : 0.62) * Measure.of(o.key)) }
    guest.yaw = guest.face = Walk.toward(o, you, her)
    guest.sit({ at: [you.x, you.y, you.z], yaw: guest.face, pose: kind === 'hug' ? 'embrace' : 'stroke', does: kind === 'hug' ? '抱着你' : '摸你的头', until })
    const list = WORDS[c === 'asleep' ? c : kind].filter((w) => w !== this.last); this.last = list[Math.floor(Math.random() * list.length)]
    setTimeout(() => this.view.tell('say', this.last), 500)
    if (!hers) this.told({ event: 'touch', kind, asleep: c === 'asleep' })
    return true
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

module.exports = { Touch }
