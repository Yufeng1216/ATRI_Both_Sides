// The way from one spot of a planet to another, over the ball itself and round what is in the
// way (the same ground you walk on, page/walk.js). For her: she gets nowhere but on foot.
const Walk = require('./page/walk')

const STEP = 0.4
class Heap {
  constructor () { this.a = [] }
  push (k, v) { const a = this.a; let i = a.push([k, v]) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p } }
  pop () {
    const a = this.a; const top = a[0]; const last = a.pop(); if (!a.length) return top[1]
    a[0] = last; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c }
    return top[1]
  }
}
const between = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])))
const lies = (o, v) => Walk.high(Walk.at(o, v))

function straight (o, a, b, y) { // can one walk from a to b without turning, standing at y? How high one ends up, or null
  const far = between(a, b); const n = Math.ceil(far * (o.r + 1) / 0.08); const s = Math.sin(far)
  for (let i = 1; i <= n; i++) {
    const t = i / n; const p = s < 1e-6 ? b : [0, 1, 2].map((k) => (a[k] * Math.sin((1 - t) * far) + b[k] * Math.sin(t * far)) / s)
    const wet = Walk.at(o, p) === 0; if (wet || Walk.shut(o, p, y, false)) return null; y = lies(o, p)
  }
  return y
}

// [{ x, z }, ...] from a ({ x, y, z }) to b ({ x, z }), or as near to b as one gets (then .short is set).
function route (o, a, b) {
  const goal = Walk.free(o, b.x, b.z) ? b : Walk.open(o, b, 4); const end = Walk.way(o, goal.x, goal.z); const to = Walk.way(o, b.x, b.z); const from = Walk.way(o, a.x, a.z); const R = o.r + 1
  const seen = new Map(); const heap = new Heap(); const first = { v: from, y: a.y, g: 0, back: null }; seen.set(Walk.cell(o, from), first); heap.push(0, first)
  let best = first; let least = between(from, to) * R; let done = null
  for (let n = 0; heap.a.length && n < 500000; n++) {
    const p = heap.pop(); if (p.shut) continue; p.shut = true
    const left = between(p.v, end) * R; const off = between(p.v, to) * R; if (off < least) { least = off; best = p } // as near as one gets to b itself, if there is no way to the free spot by it
    if (left < STEP * 1.1) { done = p; break }
    const wet = Walk.at(o, p.v) === 0
    for (let i = 0; i < 8; i++) {
      const on = Walk.turned(p.v, [Math.sin(i * Math.PI / 4), 0, Math.cos(i * Math.PI / 4)]); const q = Walk.along(p.v, on, STEP / R)[0]; const cell = Walk.cell(o, q); const was = seen.get(cell); if (was && was.shut) continue
      const g = p.g + STEP * (Walk.at(o, q) === 0 ? 5 : 1); if (was && was.g <= g) continue
      if (Walk.shut(o, q, p.y, wet) || [0.33, 0.67].some((k) => Walk.shut(o, Walk.along(p.v, on, k * STEP / R)[0], p.y, wet))) continue // nor on the way there
      if (was) was.shut = true
      const next = { v: q, y: lies(o, q), g, back: p }; seen.set(cell, next); heap.push(g + between(q, end) * R * 1.3, next)
    }
  }
  const nodes = []; for (let p = done || best; p; p = p.back) nodes.unshift(p)
  if (done && straight(o, done.v, end, done.y) !== null) nodes.push({ v: end, y: lies(o, end) }) // else what is left, less than half a block, is up a ledge or the like
  const out = []; for (let i = 0; i < nodes.length - 1;) { // the corners only
    let j = i + 1; for (let k = i + 2; k < nodes.length && k < i + 40; k++) if (straight(o, nodes[i].v, nodes[k].v, nodes[i].y) !== null) j = k; else if (k > j + 6) break
    const [x, z] = Walk.flat(o, nodes[j].v); out.push({ x, z }); i = j
  }
  out.short = !done; return out
}

module.exports = { route }
