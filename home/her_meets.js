// ATRI as one of those who meet others in the street (meetings.js): when she may be stopped, that she stands and turns to them, and
// what she says to them, which is only a bubble: her voice is for you.
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const { WHERE } = require('./life')

const met = (body, view, hush) => ({
  place: () => (body.at && !body.riding ? body.place() : null),
  free: () => !!body.at && !body.riding && !body.gliding && !body.lifting && !body.touched && !body.at.pos.wet && !/sleep|cab|rail|wheel|lift/.test(body.pose) && !/greet|hug/.test(body.what) && !hush.on(),
  held: () => !!body.touched && body.touched.kind === 'met',
  hold (to) { body.touched = { kind: 'met', until: Date.now() + 180000, says: 0 }; body.stepped = 0; if (!body.seated) { const p = body.at.pos; body.at.yaw = p.yaw = Walk.toward(Planet.of(p.x), p, to); body.at.pitch = 0 } },
  release () { if (body.touched && body.touched.kind === 'met') body.touched = null },
  pose (pose, item) { if (body.touched) Object.assign(body.touched, { pose, item }) },
  say (text) { if (body.touched) body.touched.says = Date.now() + 600 + text.length * 120; view.tell('say', text) },
  doing: () => (body.walks ? '走在路上' : body.pose ? '停下来玩' : WHERE[body.what] ? '四处看看' : '')
})
module.exports = { met }
