// Between two things: nobody jumps from one straight into the next. She stays where she is for a while, looks round,
// stretches, takes a few steps, and after something you asked for she comes back to you first. Ends with her next turn.
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const { sleep } = require('./sleep')
const Levels = require('./levels')
const Private = require('./private')

const some = (a, b) => a + Math.random() * (b - a)
const pause = async (b, turn, seconds) => { for (let t = 0; t < seconds; t += 0.2) { b.check(turn); await sleep(200) } }

async function idle (b, turn, asked = false) {
  const still = () => b.seated || /sit|floor|swing|sleep/.test(b.pose)
  const you = () => { const p = b.master(); return p && Planet.of(p.x) === b.planet() ? p : null }
  try {
    await pause(b, turn, some(2, 4)); let last = ''
    if (asked && you() && !still()) { const far = Walk.apart(b.planet(), b.at.pos, you()); if (far > 4 && far < 45) await b.beside(turn, 2.4, 40) }
    while (!still()) {
      await pause(b, turn, some(3, 8)); if (Date.now() < b.listening) continue // you are talking with her
      const p = you(); const me = b.at.pos; const near = p && Walk.apart(b.planet(), me, p) < 12
      const all = ['round', 'stroll', 'stretch', 'think', 'pick', ...(near ? ['you', 'you'] : [])].filter((x) => x !== last); const what = last = all[Math.floor(Math.random() * all.length)]
      if (what === 'you') { b.at.yaw = Math.atan2(-(p.x - me.x), -(p.z - me.z)); b.at.pitch = 0 } else if (what === 'round') { b.at.yaw += some(-1.6, 1.6); b.at.pitch = some(-0.15, 0.3) } else if (what === 'stroll') {
        const a = some(0, 2 * Math.PI); const far = some(1.5, 3.5); const to = { x: me.x + Math.sin(a) * far, z: me.z + Math.cos(a) * far }; if (!Levels.of(me) && !Private.inside(to) && Walk.free(b.planet(), to.x, to.z)) await b.walk(turn, to, 0.3)
      } else { b.pose = what; try { await pause(b, turn, some(2.2, 3.6)) } finally { if (b.pose === what && turn === b.turn) b.pose = '' } }
    }
  } catch (e) { if (turn === b.turn) process.stderr.write(`[life] idle: ${e.stack}\n`) }
}
module.exports = { idle }
