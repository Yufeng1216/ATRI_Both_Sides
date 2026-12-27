// The sums for vr_round.js, on a thread of its own. A shape of the city comes in as corners, the way each of them faces, colours and faces. Where the
// ways at the two ends of an edge differ, the edge stands for a bow: it is cut in two, its middle put out onto the bow, and so on till nobody
// sees a corner from where you stand. A flat face that ends in such an edge (the lid of a post) goes along with it, so no crack opens.
'use strict'
const Round = (() => {
  const R = {}
  // A bow leaves both its ends alike. Where a straight post goes over into its foot the ways are smoothed too, but at one end only: that is no bow
  const even = (a, b) => (a > 0 && b > 0 ? Math.min(a, b) : a < 0 && b < 0 ? Math.max(a, b) : 0)
  // positions: 3 floats a corner, normals and colours: 4 bytes, faces: 3 corners each
  // The ways are those of a thing that stands on flat ground (shapes.js: the light falls on all alike), its corners lie on the ball already. So the ways
  // are turned as the thing was: every loose part by the ground under it, and then a little, till they stand square on its faces. mid: of the ball
  function turned ({ P, N, I }, id, mid) {
    const n = P.length / 3; const W = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 4], N[i * 4 + 1], N[i * 4 + 2]) || 1; for (let q = 0; q < 3; q++) W[i * 3 + q] = N[i * 4 + q] / l } if (!mid) return W
    const root = new Int32Array(n); for (let i = 0; i < n; i++) root[i] = id[i]; const top = (i) => { while (root[i] !== i) { root[i] = root[root[i]]; i = root[i] } return i }
    for (let t = 0; t < I.length; t += 3) { const a = top(id[I[t]]); for (const e of [1, 2]) { const b = top(id[I[t + e]]); if (a !== b) root[b] = a } }
    const sum = new Float64Array(n * 9); for (let i = 0; i < n; i++) { // as THREE.Quaternion.setFromUnitVectors(up there, up here)
      const r = top(id[i]) * 3; let x = P[r] - mid[0]; let y = P[r + 1] - mid[1]; let z = P[r + 2] - mid[2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; if (y < -0.9999) continue; const a = W[i * 3]; const b = W[i * 3 + 1]; const c = W[i * 3 + 2]; const k = (z * a - x * c) / (1 + y)
      W[i * 3] = a * y + x * b + z * k; W[i * 3 + 1] = b * y - x * a - z * c; W[i * 3 + 2] = c * y + z * b - x * k
    }
    for (let go = 0; go < 2; go++) { // the little that is left: least squares over the faces of the part. sum: xx xy xz yy yz zz, right side
      sum.fill(0); for (let t = 0; t < I.length; t += 3) {
        const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3]; const ux = P[b] - P[a]; const uy = P[b + 1] - P[a + 1]; const uz = P[b + 2] - P[a + 2]; const vx = P[c] - P[a]; const vy = P[c + 1] - P[a + 1]; const vz = P[c + 2] - P[a + 2]; let fx = uy * vz - uz * vy; let fy = uz * vx - ux * vz; let fz = ux * vy - uy * vx; const big = Math.hypot(fx, fy, fz); if (big < 1e-9) continue; fx /= big; fy /= big; fz /= big
        let x = W[a] + W[b] + W[c]; let y = W[a + 1] + W[b + 1] + W[c + 1]; let z = W[a + 2] + W[b + 2] + W[c + 2]; const l = Math.hypot(x, y, z); if (l < 1.5) continue; x /= l; y /= l; z /= l; const d = x * fx + y * fy + z * fz; if (Math.abs(d) < 0.8) continue; if (d < 0) { fx = -fx; fy = -fy; fz = -fz }
        const o = top(id[I[t]]) * 9; sum[o] += big * (1 - x * x); sum[o + 1] -= big * x * y; sum[o + 2] -= big * x * z; sum[o + 3] += big * (1 - y * y); sum[o + 4] -= big * y * z; sum[o + 5] += big * (1 - z * z); sum[o + 6] += big * (y * fz - z * fy); sum[o + 7] += big * (z * fx - x * fz); sum[o + 8] += big * (x * fy - y * fx)
      }
      for (let i = 0; i < n; i++) { if (root[i] !== i) continue; const o = i * 9; const e = (sum[o] + sum[o + 3] + sum[o + 5]) * 0.002 + 1e-12; const [a, b, c, d, f, g] = [sum[o] + e, sum[o + 1], sum[o + 2], sum[o + 3] + e, sum[o + 4], sum[o + 5] + e]; const [x, y, z] = [sum[o + 6], sum[o + 7], sum[o + 8]]; const A = d * g - f * f; const B = c * f - b * g; const D = b * f - c * d; const det = a * A + b * B + c * D; sum[o] = (A * x + B * y + D * z) / det; sum[o + 1] = (B * x + (a * g - c * c) * y + (b * c - a * f) * z) / det; sum[o + 2] = (D * x + (b * c - a * f) * y + (a * d - b * b) * z) / det }
      for (let i = 0; i < n; i++) { const o = top(id[i]) * 9; const [x, y, z] = [sum[o], sum[o + 1], sum[o + 2]]; if (!(Math.abs(x) + Math.abs(y) + Math.abs(z) < 0.6)) continue; const j = i * 3; const [a, b, c] = [W[j], W[j + 1], W[j + 2]]; const [p, q, r] = [a + y * c - z * b, b + z * a - x * c, c + x * b - y * a]; const l = Math.hypot(p, q, r) || 1; W[j] = p / l; W[j + 1] = q / l; W[j + 2] = r / l }
    }
    return W
  }

  R.read = ({ position: P, normal: N, color: C, index: I }, mid = null) => {
    const n = P.length / 3; const bits = new Int32Array(P.length); for (let i = 0; i < P.length; i++) bits[i] = Math.round(P[i] * 4096); let size = 2 ** Math.ceil(Math.log2(n * 2 + 2)); let mask = size - 1; let slots = new Int32Array(size).fill(-1); const id = new Int32Array(n) // corners at the same spot, or as good as (where a tube closes its two ends are a hair apart)
    for (let i = 0; i < n; i++) { const j = i * 3; let h = Math.imul(bits[j], 73856093) ^ Math.imul(bits[j + 1], 19349663) ^ Math.imul(bits[j + 2], 83492791); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h &= mask; for (;;) { const k = slots[h]; if (k < 0) { slots[h] = i; id[i] = i; break } const l = k * 3; if (bits[l] === bits[j] && bits[l + 1] === bits[j + 1] && bits[l + 2] === bits[j + 2]) { id[i] = k; break } h = (h + 1) & mask } }
    const W = turned({ P, N, I }, id, mid)
    // the edges that are bows: from spot a to spot b (a < b), the ways there, how far the middle is off
    const from = []; const to = []; const ways = []; const off = []; size = 1 << 12; mask = size - 1; slots = new Int32Array(size).fill(-1)
    const spot = (a, b) => { let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h &= mask; for (;;) { const k = slots[h]; if (k < 0 || (from[k] === a && to[k] === b)) return h; h = (h + 1) & mask } }
    const grow = () => { size *= 2; mask = size - 1; slots = new Int32Array(size).fill(-1); for (let k = 0; k < from.length; k++) slots[spot(from[k], to[k])] = k }
    for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) {
      let i = I[t + e]; let j = I[t + (e + 1) % 3]; if (id[i] > id[j]) { const q = i; i = j; j = q } const a = id[i]; const b = id[j]; if (a === b) continue
      const u = i * 4; const v = j * 4; if (N[u] === N[v] && N[u + 1] === N[v + 1] && N[u + 2] === N[v + 2]) continue
      const [ax, ay, az, bx, by, bz] = [W[i * 3], W[i * 3 + 1], W[i * 3 + 2], W[j * 3], W[j * 3 + 1], W[j * 3 + 2]]; if (ax * bx + ay * by + az * bz < -0.05) continue
      const x = P[j * 3] - P[i * 3]; const y = P[j * 3 + 1] - P[i * 3 + 1]; const z = P[j * 3 + 2] - P[i * 3 + 2]; const long = Math.hypot(x, y, z); const w = even(x * ax + y * ay + z * az, -(x * bx + y * by + z * bz)); const d = Math.abs(w) * Math.hypot(ax + bx, ay + by, az + bz) / 8; if (d < long * 0.008 || d > long * 0.26) continue
      let h = spot(a, b); let k = slots[h]; if (k < 0) { k = from.length; from.push(a); to.push(b); off.push(d); ways.push(ax, ay, az, bx, by, bz); slots[h] = k; if (from.length * 2 > size) grow() } else if (d > off[k]) { off[k] = d; const o = k * 6; ways[o] = ax; ways[o + 1] = ay; ways[o + 2] = az; ways[o + 3] = bx; ways[o + 4] = by; ways[o + 5] = bz }
    }
    const bow = new Int32Array(I.length); const faces = []; for (let t = 0; t < I.length; t += 3) { let any = false; for (let e = 0; e < 3; e++) { const a = id[I[t + e]]; const b = id[I[t + (e + 1) % 3]]; const k = slots[spot(Math.min(a, b), Math.max(a, b))]; bow[t + e] = k; if (k >= 0) any = true } if (any) faces.push(t) }
    return { P, N, W, C, I, id, from, ways: Float32Array.from(ways), off: Float32Array.from(off), bow, faces: Int32Array.from(faces) }
  }

  // eye: [x, y, z] or null (then as from `far` blocks); fine: how large a corner may look, as an angle. → the faces that stay as they are, and the finer ones instead of the others; null: all may stay
  R.cut = (s, eye, far, fine, most = 60000) => {
    const { P, N, W, C, I, id, from, ways, off, bow, faces } = s; const pos = []; const nor = []; const col = []; const gone = new Uint8Array(I.length / 3); let any = 0
    const away = (x, y, z) => (eye ? Math.max(0.35, Math.hypot(x - eye[0], y - eye[1], z - eye[2])) : far)
    const middle = (p, q, w) => { // the middle of an edge, out on its bow, or null: it is straight enough. w: the ways at both ends
      const x = q[0] - p[0]; const y = q[1] - p[1]; const z = q[2] - p[2]; const k = even(x * w[0] + y * w[1] + z * w[2], -(x * w[3] + y * w[4] + z * w[5])) / 8; const dx = k * (w[0] + w[3]); const dy = k * (w[1] + w[4]); const dz = k * (w[2] + w[5])
      const mx = (p[0] + q[0]) / 2; const my = (p[1] + q[1]) / 2; const mz = (p[2] + q[2]) / 2; if (dx * dx + dy * dy + dz * dz < (fine * away(mx, my, mz)) ** 2) return null; return [mx - dx, my - dy, mz - dz]
    }
    const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l] }
    const lay = (c) => { pos.push(c[0], c[1], c[2]); nor.push(c[3], c[4], c[5]); col.push(c[6], c[7], c[8]) }
    // a, b, c: corners [spot, way, colour, the way as it is on the ball]; ab, bc, ca: the ways at the ends of each edge, or null for a straight one
    const split = (a, b, c, ab, bc, ca, deep) => {
      const x = [a, b, c]; const w = [ab, bc, ca]; const m = [0, 1, 2].map((i) => (deep && w[i] ? middle(x[i], x[(i + 1) % 3], w[i]) : null)); const cuts = (m[0] ? 1 : 0) + (m[1] ? 1 : 0) + (m[2] ? 1 : 0); if (!cuts) { lay(a); lay(b); lay(c); return }
      const half = [null, null, null]; const mid = m.map((p, i) => { if (!p) return null; const q = x[i]; const r = x[(i + 1) % 3]; half[i] = unit(w[i][0] + w[i][3], w[i][1] + w[i][4], w[i][2] + w[i][5]); return [...p, ...unit(q[3] + r[3], q[4] + r[4], q[5] + r[5]), (q[6] + r[6]) / 2, (q[7] + r[7]) / 2, (q[8] + r[8]) / 2, ...unit(q[9] + r[9], q[10] + r[10], q[11] + r[11])] })
      const one = (i) => (w[i] ? [w[i][0], w[i][1], w[i][2], ...half[i]] : null); const two = (i) => (w[i] ? [...half[i], w[i][3], w[i][4], w[i][5]] : null) // the two halves of a bow
      const flat = a[3] === b[3] && a[4] === b[4] && a[5] === b[5] && a[3] === c[3] && a[4] === c[4] && a[5] === c[5]; const inner = (p, q) => (flat ? null : [p[9], p[10], p[11], q[9], q[10], q[11]]); const d = deep - 1
      if (cuts === 3) { const [p, q, r] = mid; split(a, p, r, one(0), inner(p, r), two(2), d); split(p, b, q, two(0), one(1), inner(q, p), d); split(r, q, c, inner(r, q), two(1), one(2), d); split(p, q, r, inner(p, q), inner(q, r), inner(r, p), d); return }
      if (cuts === 1) { const i = m[0] ? 0 : m[1] ? 1 : 2; const j = (i + 1) % 3; const k = (i + 2) % 3; const p = mid[i]; split(x[i], p, x[k], one(i), inner(p, x[k]), w[k], d); split(p, x[j], x[k], two(i), w[j], inner(x[k], p), d); return }
      const k = !m[0] ? 0 : !m[1] ? 1 : 2; const i = (k + 1) % 3; const j = (k + 2) % 3; const p = mid[i]; const q = mid[j]; const s0 = x[k]; const s1 = x[i]; const s2 = x[j] // edge k (from x[k] to x[i]) stays whole
      split(p, s2, q, two(i), one(j), inner(q, p), d); split(s0, s1, p, w[k], one(i), inner(p, s0), d); split(s0, p, q, inner(s0, p), inner(p, q), two(j), d)
    }
    const corner = (i) => { const j = i * 3; const k = i * 4; return [P[j], P[j + 1], P[j + 2], ...unit(N[k], N[k + 1], N[k + 2]), C[k], C[k + 1], C[k + 2], W[j], W[j + 1], W[j + 2]] }
    for (let n = 0; n < faces.length; n++) {
      const t = faces[n]; const i0 = I[t]; const x = P[i0 * 3]; const y = P[i0 * 3 + 1]; const z = P[i0 * 3 + 2]; if (eye && Math.hypot(x - eye[0], y - eye[1], z - eye[2]) > far) continue
      let need = false; const w = [null, null, null]
      for (let e = 0; e < 3; e++) { const k = bow[t + e]; if (k < 0) continue; const i = I[t + e]; const j = I[t + (e + 1) % 3]; const o = k * 6; w[e] = id[i] === from[k] ? [ways[o], ways[o + 1], ways[o + 2], ways[o + 3], ways[o + 4], ways[o + 5]] : [ways[o + 3], ways[o + 4], ways[o + 5], ways[o], ways[o + 1], ways[o + 2]]; if (off[k] > fine * away((P[i * 3] + P[j * 3]) / 2, (P[i * 3 + 1] + P[j * 3 + 1]) / 2, (P[i * 3 + 2] + P[j * 3 + 2]) / 2)) need = true }
      if (!need) continue; if (pos.length > most * 9) break; gone[t / 3] = 1; any++; split(corner(i0), corner(I[t + 1]), corner(I[t + 2]), ...w, 3)
    }
    if (!any) return null; const index = new I.constructor(I.length); let k = 0; for (let t = 0; t < I.length; t += 3) if (!gone[t / 3]) { index[k++] = I[t]; index[k++] = I[t + 1]; index[k++] = I[t + 2] }
    const m = pos.length / 3; const normal = new Int8Array(m * 4); const color = new Uint8Array(m * 4); for (let i = 0; i < m; i++) { for (let q = 0; q < 3; q++) { normal[i * 4 + q] = Math.round(nor[i * 3 + q] * 127); color[i * 4 + q] = Math.round(col[i * 3 + q]) } normal[i * 4 + 3] = 127; color[i * 4 + 3] = 255 }
    return { index, count: k, position: new Float32Array(pos), normal, color }
  }
  return R
})()
if (typeof importScripts === 'function') {
  const kept = new Map()
  const load = async ({ own, url, from, wide, ...parts }) => { // a shape: sent along, or lying in a file: { position: [from where, how many], ... }
    if (own) return own; const s = {}
    await Promise.all([['position', Float32Array], ['normal', Int8Array], ['color', Uint8Array], ['index', wide ? Uint32Array : Uint16Array]].map(async ([k, T]) => { const [at, n] = parts[k]; const o = from + at; const r = await fetch(url, { headers: { Range: `bytes=${o}-${o + n * T.BYTES_PER_ELEMENT - 1}` } }); if (r.status !== 206) throw new Error('gone'); s[k] = new T(await r.arrayBuffer()) })); return s
  }
  self.onmessage = async ({ data }) => { // (one is asked for at a time: vr_round.js)
    if (data.drop) { for (const id of data.drop) kept.delete(id); return }
    let cut = null; try { if (data.shape) kept.set(data.id, Round.read(await load(data.shape), data.mid)); const s = kept.get(data.id); if (s) cut = Round.cut(s, data.eye, data.far, data.fine) } catch (e) { console.warn('VR: a shape stays as it is. ' + e.message) }
    self.postMessage({ id: data.id, turn: data.turn, cut }, cut ? [cut.index.buffer, cut.position.buffer, cut.normal.buffer, cut.color.buffer] : [])
  }
} else module.exports = Round
