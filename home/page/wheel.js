// The big wheel of Odaiba: sixteen cabins, always turning, one once round in two and a half minutes. Like the tabby bus it is where the
// clock says, so the world (node) and the window agree about it. You step in and out at the bottom.
/* global Planet */
'use strict'
const Wheel = (() => {
  const { sin, cos, PI } = Math; const walk = typeof module !== 'undefined' ? require('./walk') : null; const planet = typeof module !== 'undefined' ? require('./planet') : null
  const R = { BIG: 6.5, HUB: 9.1, N: 16, ROUND: 152, HIGH: 1.9, PLACE: (typeof module !== 'undefined' ? require('./spots') : window.Spots).tokyo.wheel } // HIGH: how far the floor of a cabin hangs below the rim
  const Walk = () => walk || window.Walk; const tokyo = () => (planet || Planet).get('tokyo')
  R.turn = (now) => (now / 1000 / R.ROUND % 1) * 2 * PI
  R.cabin = (now, k) => { const b = R.turn(now) + k * 2 * PI / R.N; return [sin(b) * R.BIG, R.HUB + cos(b) * R.BIG] } // where on the rim it hangs
  // n: 0 or 1, face to face; k: which cabin
  R.seat = (now, n, k) => { const [x, y] = R.cabin(now, k); const s = n ? 1 : -1; const p = Walk().on(tokyo(), R.PLACE, [x + s * 0.4, y - R.HIGH + 0.24, 0], s * PI / 2); return { pos: { x: p.x, y: p.y, z: p.z }, yaw: p.yaw } }
  R.lowest = (now) => { let best = 0; for (let k = 1; k < R.N; k++) if (R.cabin(now, k)[1] < R.cabin(now, best)[1]) best = k; return best }
  R.door = () => Walk().on(tokyo(), R.PLACE, [0, 0, 2.5])
  return R
})()
if (typeof module !== 'undefined') module.exports = Wheel; else window.Wheel = Wheel
