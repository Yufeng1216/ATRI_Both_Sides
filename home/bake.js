// Makes ground.bin (see page/walk.js) and sight.bin (page/eye.js) out of the shapes themselves: every triangle that is drawn
// is laid out on little pieces of its ball. Called by far.js (`npm run far`).
const zlib = require('zlib')
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Eye = require('./page/eye')
const NPCS = require('./npcs.json')

function bake (key, s, { THREE, Bend, skin, rise }) {
  const o = Planet.get(key); const size = Walk.size(o); const [cx, cy, cz] = o.space; const R = o.r + 1; const step = 0.09
  const base = new Float32Array(size); const flat = new Float32Array(size); const heap = Array.from({ length: size }, () => null)
  for (let k = 0; k < size; k++) { const [x, z] = Walk.flat(o, Walk.middle(o, k)); base[k] = Math.max(Walk.SWIM, skin ? skin(x, z) : 64) + (rise ? rise(Walk.middle(o, k)) : 0) }

  // where a corner on the ball is on the map: [which way, how high]
  const v = new THREE.Vector3()
  const place = (x, y, z) => {
    let d = [x - cx, y - cy, z - cz]; let l = Math.hypot(...d); let w = d.map((q) => q / l)
    if (o.upright.length) { // there the ground is straightened: look for the spot that ends up here
      let [fx, fz] = Walk.flat(o, w); let h = l + 63 - o.r
      if (o.upright.some(([a, b, c, e]) => fx > a - 4 && fx < c + 4 && fz > b - 4 && fz < e + 4)) {
        for (let i = 0; i < 5; i++) { Bend(v.set(fx, h, fz)); d = [v.x - cx, v.y - cy, v.z - cz]; const m = Math.hypot(...d); const [gx, gz] = Walk.flat(o, d.map((q) => q / m)); const [tx, tz] = Walk.flat(o, w); fx += tx - gx; fz += tz - gz; h += l - m }
        w = Walk.way(o, fx, fz); l = h - 63 + o.r
      }
    }
    return [w, l + 63 - o.r]
  }
  const sight = Eye.field(o); const middle = new THREE.Vector3(cx, cy, cz)
  const reach = R + (rise ? 9 : skin ? 7 : 2.3); const note = (k, h, lies) => (heap[k] = heap[k] || []).push(h, lies ? 1 : 0) // no higher does it matter for walking
  const triangles = (g, matrix, loose, kind = 'body') => { // one looks through glass; what glows is only looked at
    const p = g.attributes.position; const index = g.index; const n = index ? index.count : p.count; const q = [0, 1, 2].map(() => new THREE.Vector3()); const e1 = new THREE.Vector3(); const e2 = new THREE.Vector3(); const up = new THREE.Vector3()
    const hits = []; const seen = []
    for (let i = 0; i < n; i += 3) {
      for (let j = 0; j < 3; j++) { q[j].fromBufferAttribute(p, index ? index.getX(i + j) : i + j); if (matrix) q[j].applyMatrix4(matrix) }
      const c = q.map((a) => a.clone().sub(middle)); if (loose) seen.push(c); else if (kind !== 'glass') sight.fill(...c); if (kind === 'glow') continue
      const low = Math.min(...q.map((a) => Math.hypot(a.x - cx, a.y - cy, a.z - cz))) - R; if (low > (rise ? 8.5 : skin ? 6 : 1.7)) continue
      e1.subVectors(q[1], q[0]); e2.subVectors(q[2], q[0]); const m = Math.max(1, Math.ceil(Math.max(e1.length(), e2.length(), q[1].distanceTo(q[2])) / step)); up.crossVectors(e1, e2).normalize()
      const lies = Math.abs(up.x * (q[0].x - cx) + up.y * (q[0].y - cy) + up.z * (q[0].z - cz)) / q[0].distanceTo(v.set(cx, cy, cz)) > 0.75
      for (let a = 0; a <= m; a++) for (let b = 0; b <= m - a; b++) { const s = a / m; const t = b / m; const x = q[0].x + e1.x * s + e2.x * t; const y = q[0].y + e1.y * s + e2.y * t; const z = q[0].z + e1.z * s + e2.z * t; if (Math.hypot(x - cx, y - cy, z - cz) > reach) continue; const [w, h] = place(x, y, z); const k = Walk.cell(o, w); if (loose) hits.push([k, h, lies]); else note(k, h, lies) }
    }
    if (loose && !hits.some(([k, h]) => h < base[k] + 0.45)) return // hovers: no more in the way than a bird
    for (const c of seen) sight.fill(...c)
    for (const q of hits) note(...q)
  }

  for (const lists of [s.list, s.fine]) for (const kind of ['body', 'glass', 'glow', 'pane', 'room', 'flood']) for (const g of lists[kind]) triangles(g, null, false, kind)
  const carry = new THREE.Matrix4(); const m = new THREE.Matrix4()
  for (const { g, inner, tick } of s.movers) { // alive, but staying where it is
    if (inner.userData.walks || inner.userData.passes) continue
    if (tick) tick(0, 0.016, 0); const was = inner.position.clone(); if (tick) { for (let t = 1; t < 9; t++) tick(t * 1.7, 0.5, 0) } if (Math.hypot(inner.position.x - was.x, inner.position.z - was.z) > 0.05) continue
    if (tick) tick(0, 0.016, 0); s.frame(s.mid[0] + inner.position.x, 64, s.mid[1] + inner.position.z, carry); carry.multiply(m.makeTranslation(s.mid[0], 64, s.mid[1])); g.updateMatrixWorld(true)
    g.traverse((c) => { if (c.isMesh && c.geometry.attributes.position && !/shade|glow/.test(c.userData.kind || '')) triangles(c.geometry, new THREE.Matrix4().multiplyMatrices(carry, c.matrixWorld), true) })
  }

  // what one can stand on: smooth, and wide enough for both feet
  const side = Math.sqrt(size / 6); flat.fill(-1)
  for (let k = 0; k < size; k++) { const h = heap[k]; if (!h) continue; const most = base[k] <= Walk.SWIM + 0.9 ? Math.max(65, base[k] + 0.6) : base[k] + 0.6; for (let i = 0; i < h.length; i += 2) if (h[i + 1] && h[i] <= most && h[i] > base[k] - 0.05 && h[i] > flat[k]) flat[k] = h[i] }
  const out = new Uint8Array(size)
  for (let k = 0; k < size; k++) {
    let floor = base[k]
    if (flat[k] > 0) { let n = 0; for (const d of [-side - 1, -side, -side + 1, -1, 1, side - 1, side, side + 1]) if (Math.abs((flat[k + d] || -1) - flat[k]) < 0.22) n++; if (n > 6) floor = flat[k] }
    let shut = false; const h = heap[k]
    if (h && base[k] < 63.95) { let top = 0; for (let i = 0; i < h.length; i += 2) if (h[i] < 68) top = Math.max(top, h[i]); if (top < 65.2) floor = Math.max(floor, top) } // the low rim of an islet, of the pier: up one gets
    if (h) for (let i = 0; i < h.length; i += 2) if (h[i] > floor + 0.5 && h[i] < floor + 1.5) { shut = true; break }
    out[k] = shut ? 255 : floor <= Walk.SWIM + 0.02 ? 0 : Walk.level(floor)
  }
  if (key === 'tokyo') { const { shaft } = require('./page/lookout'); for (let k = 0; k < size; k++) if (shaft(Walk.middle(o, k), 0)) out[k] = 255 }
  for (const n of Object.values(NPCS)) if (n.planet === key) for (let k = 0; k < size; k++) { const w = Walk.middle(o, k); const t = Walk.way(o, n.at[0] + 0.5, n.at[2] + 0.5); if ((w[0] - t[0]) ** 2 + (w[1] - t[1]) ** 2 + (w[2] - t[2]) ** 2 < (0.3 / R) ** 2) out[k] = 255 }
  return [out, sight.done()]
}

const pack = (all) => zlib.deflateSync(Buffer.concat(Planet.LIST.map((o) => Buffer.from(all[o.key]))), { level: 9 })
const load = (file) => Walk.load(new Uint8Array(zlib.inflateSync(require('fs').readFileSync(file))))
// planet → its part of such a file; all are as long as walk.js or worlds.js says
function unpack (name) {
  const all = zlib.inflateSync(require('fs').readFileSync(require('path').join(__dirname, name))); let from = 0; const long = (o) => name === 'ground.bin' ? Walk.size(o) : Eye.size(o)
  return Object.fromEntries(Planet.LIST.map((o) => [o.key, all.subarray(from, from += long(o))]))
}
module.exports = { bake, pack, load, unpack }
