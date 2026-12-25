// What the map shows of a planet (all but Tokyo, which has a drawn plan): the planet itself. Once somebody has set foot on it, it is
// looked at from its six sides, one after the other, and each view is turned into a page of a comic: five cold tones, a line of ink
// where one thing ends and the next begins, dots in the shade. After that the map only looks up what lies where, so it is always
// true to the ground and costs next to nothing.
/* global THREE, Planet, Sky, Worlds */
'use strict'
window.GlobeLand = (() => {
  const L = {}; const N = 512; const REACH = 0.74; const HIGH = 10.5 // points along a side; how much of the half width one side covers; above that it is the clouds'
  const TONES = [[126, 146, 172], [158, 177, 198], [189, 204, 218], [215, 225, 234], [240, 245, 250]]; const INK = [58, 74, 98]
  const SIDES = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]].map(([at, up]) => ({ at, up, right: [up[1] * at[2] - up[2] * at[1], up[2] * at[0] - up[0] * at[2], up[0] * at[1] - up[1] * at[0]] }))
  const kept = {}; let target = null; let eye = null; let wait = 0
  L.has = (key) => !!kept[key] && kept[key].done

  function look (renderer, scene, o, side) { // one side of it, as it is just now
    if (!target) { target = new THREE.WebGLRenderTarget(N, N); eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 100); Object.assign(eye, { fov: 120, aspect: 1 }) } // (these two for Scene.seen, which is used to the other kind)
    target.texture.encoding = renderer.outputEncoding; const s = SIDES[side]; const half = (o.r + 1) * REACH; const far = o.r + 60; const mid = new THREE.Vector3(...o.space)
    eye.left = eye.bottom = -half; eye.right = eye.top = half; eye.near = 60 - HIGH; eye.far = far; eye.position.copy(mid).addScaledVector(new THREE.Vector3(...s.at), far); eye.up.set(...s.up); eye.lookAt(mid); eye.updateProjectionMatrix(); eye.updateMatrixWorld(true); eye.matrixWorldInverse.copy(eye.matrixWorld).invert()
    const dots = new Uint8Array(N * N * 4); const was = renderer.getRenderTarget(); L.busy = true
    try { Sky.noon(eye.position, () => { Worlds.seen(o.key, eye); renderer.setRenderTarget(target); renderer.clear(); Worlds.draw(scene, eye); renderer.readRenderTargetPixels(target, 0, 0, N, N, dots) }) } finally { renderer.setRenderTarget(was); L.busy = false }
    return dots
  }

  // The six views → tones. All six are weighed together, or their seams would show. One small step a frame, so that nobody feels it.
  function * print (views) {
    const count = new Uint32Array(256); const grey = []; for (const d of views) { grey.push((() => { const g = new Uint8Array(N * N); for (let i = 0; i < g.length; i++) { const v = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8; g[i] = v; count[v]++ } return g })()); yield }
    const cut = [0.1, 0.32, 0.6, 0.86].map((part) => { let n = part * N * N * 6; let v = 0; while (v < 255 && (n -= count[v]) > 0) v++; return v })
    const fine = []; const half = []; for (const [q, d] of views.entries()) {
      const g = grey[q]; const soft = new Uint8Array(N * N); const out = new Uint8ClampedArray(N * N * 4)
      for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; soft[i] = (g[i] * 4 + g[i - 1] * 2 + g[i + 1] * 2 + g[i - N] * 2 + g[i + N] * 2 + g[i - N - 1] + g[i - N + 1] + g[i + N - 1] + g[i + N + 1]) >> 4 }
      for (let y = 0; y < N; y++) { if (y % 128 === 0) yield; for (let x = 0; x < N; x++) {
        const i = y * N + x; const v = soft[Math.min(N - 2, Math.max(1, y)) * N + Math.min(N - 2, Math.max(1, x))]; let t = 0; while (t < 4 && v > cut[t]) t++
        const [r, gr, b] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]; const hue = 0.2; const tone = TONES[t] // a breath of its own colour: grass, sand and sea stay apart
        let line = 0; if (x > 2 && y > 2 && x < N - 3 && y < N - 3) { let e = 0; for (const k of [0, 1, 2]) e += Math.abs(d[(i + 2) * 4 + k] - d[(i - 2) * 4 + k]) + Math.abs(d[(i + 2 * N) * 4 + k] - d[(i - 2 * N) * 4 + k]); line = Math.max(0, Math.min(0.62, (e - 170) / 260)) }
        ;[r, gr, b].forEach((c, k) => { const flat = tone[k] + (c - v) * hue * 2; out[i * 4 + k] = flat + (INK[k] - flat) * line }); out[i * 4 + 3] = t
      } }
      fine.push(out); half.push(less(less(out, N), N / 2)); yield
    }
    return { fine, half }
  }
  function less (d, n) { // half as many points, for the small map
    const m = n / 2; const o = new Uint8ClampedArray(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) for (let k = 0; k < 4; k++) { const i = (y * 2 * n + x * 2) * 4 + k; o[(y * m + x) * 4 + k] = (d[i] + d[i + 4] + d[i + n * 4] + d[i + n * 4 + 4]) / 4 } return o
  }

  // renderer, scene: those of the window; key: the planet one is on. A view every now and then, till there are six.
  L.tick = (renderer, scene, key, dt) => {
    if (!key || key === 'tokyo' || !Worlds.whole(key) || (kept[key] && kept[key].done)) { wait = 1.5; return } if ((wait -= dt) > 0) return
    const k = kept[key] || (kept[key] = { views: [] }); wait = 0.12
    if (k.views.length < 6) { k.views.push(look(renderer, scene, Planet.get(key), k.views.length)); return }
    wait = 0; const { value, done } = (k.work = k.work || print(k.views)).next(); if (done) { Object.assign(k, value); k.views = k.work = null; k.done = true }
  }

  // Lays it on the map: lies: [right, up, towards you] of the ball; K: how large it is, in points; R: the glass
  let sheet = null
  L.paint = (c, key, { R, K, lies, big, dense }) => {
    const { fine, half } = kept[key]; const from = big ? fine : half; const n = big ? N : N / 4; const scale = big ? Math.min(1, dense) * 0.8 : dense; const w = Math.round(R * 2 * scale)
    if (!sheet || sheet.w !== w) { const canvas = document.createElement('canvas'); canvas.width = canvas.height = w; const at = canvas.getContext('2d'); sheet = { w, canvas, at, image: at.createImageData(w, w) } }
    const out = sheet.image.data; const [A, B, C] = lies; const m = w / 2; const every = big ? 5 : 4; let p = 0; const s = n / 2; const f = s / REACH
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++, p += 4) {
      const a = (i + 0.5 - m) / scale / K; const b = -(j + 0.5 - m) / scale / K; const q = 1 - a * a - b * b; if (q <= 0) { out[p + 3] = 0; continue } const e = Math.sqrt(q)
      const x = A[0] * a + B[0] * b + C[0] * e; const y = A[1] * a + B[1] * b + C[1] * e; const z = A[2] * a + B[2] * b + C[2] * e; const ax = x < 0 ? -x : x; const ay = y < 0 ? -y : y; const az = z < 0 ? -z : z
      let g; let u; let v // SIDES, written out
      if (ax >= ay && ax >= az) { g = x > 0 ? 0 : 1; u = x > 0 ? -z : z; v = y } else if (ay >= az) { g = y > 0 ? 2 : 3; u = y > 0 ? -x : x; v = z } else { g = z > 0 ? 4 : 5; u = z > 0 ? x : -x; v = y }
      const t = (((s + v * f) | 0) * n + ((s + u * f) | 0)) * 4; const d = from[g]; let r = d[t]; let h = d[t + 1]; let l = d[t + 2]
      if (d[t + 3] < 1 && (i + (((j / every) | 0) % 2) * (every >> 1)) % every < 2 && j % every < 2) { r -= 34; h -= 32; l -= 26 } // dots in the shade
      out[p] = r; out[p + 1] = h; out[p + 2] = l; out[p + 3] = 255
    }
    sheet.at.putImageData(sheet.image, 0, 0); c.drawImage(sheet.canvas, -R, -R, R * 2, R * 2)
  }
  L.SIDES = SIDES
  return L
})()
