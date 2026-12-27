// What the map shows of a planet (all but Tokyo, which has a drawn plan): the planet itself. Once somebody has set foot on it, it is
// looked at from its six sides, one after the other, and globe_flat.js makes a flat plan of the views, like Tokyo's. After that the map
// only looks up what lies where, so it is always true to the ground and costs next to nothing.
/* global THREE, Planet, Sky, Worlds */
'use strict'
window.GlobeLand = (() => {
  const L = {}; const N = 512; const FINE = 1024; const REACH = 0.74; const HIGH = 10.5 // points along a side, of the views and of the plan; how much of the half width one side covers; above that it is the clouds'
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

  let hand = null // the thread that draws the plans
  function draw (key, views) {
    if (!hand) { hand = new Worker('globe_flat.js'); hand.onmessage = ({ data }) => Object.assign(kept[data.key], { fine: data.fine, half: data.half, done: true }); hand.onerror = (e) => console.warn('no plan of the planet:', e.message) }
    hand.postMessage({ key, views }, views.map((d) => d.buffer))
  }

  // renderer, scene: those of the window; key: the planet one is on. A view every now and then, till there are six.
  L.tick = (renderer, scene, key, dt) => {
    if (!key || key === 'tokyo' || !Worlds.whole(key) || (kept[key] && kept[key].done)) { wait = 1.5; return } if ((wait -= dt) > 0 || (window.Vr && Vr.making())) return
    const k = kept[key] || (kept[key] = { views: [] }); if (!k.views) return; wait = 0.12
    if (k.views.length < 6) { k.views.push(look(renderer, scene, Planet.get(key), k.views.length)); return }
    draw(key, k.views); k.views = null
  }

  // Lays it on the map: lies: [right, up, towards you] of the ball; K: how large it is, in points; R: the glass
  let sheet = null
  L.paint = (c, key, { R, K, lies, big, dense }) => {
    const { fine, half } = kept[key]; const from = big ? fine : half; const n = big ? FINE : FINE / 4; const scale = big ? Math.min(1, dense) * 0.8 : dense; const w = Math.round(R * 2 * scale)
    if (!sheet || sheet.w !== w) { const canvas = document.createElement('canvas'); canvas.width = canvas.height = w; const at = canvas.getContext('2d'); sheet = { w, canvas, at, image: at.createImageData(w, w) } }
    const out = sheet.image.data; const [A, B, C] = lies; const m = w / 2; let p = 0; const s = n / 2; const f = s / REACH
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++, p += 4) {
      const a = (i + 0.5 - m) / scale / K; const b = -(j + 0.5 - m) / scale / K; const q = 1 - a * a - b * b; if (q <= 0) { out[p + 3] = 0; continue } const e = Math.sqrt(q)
      const x = A[0] * a + B[0] * b + C[0] * e; const y = A[1] * a + B[1] * b + C[1] * e; const z = A[2] * a + B[2] * b + C[2] * e; const ax = x < 0 ? -x : x; const ay = y < 0 ? -y : y; const az = z < 0 ? -z : z
      let g; let u; let v // SIDES, written out
      if (ax >= ay && ax >= az) { g = x > 0 ? 0 : 1; u = x > 0 ? -z : z; v = y } else if (ay >= az) { g = y > 0 ? 2 : 3; u = y > 0 ? -x : x; v = z } else { g = z > 0 ? 4 : 5; u = z > 0 ? x : -x; v = y }
      const t = (((s + v * f) | 0) * n + ((s + u * f) | 0)) * 4; const d = from[g]; out[p] = d[t]; out[p + 1] = d[t + 1]; out[p + 2] = d[t + 2]; out[p + 3] = 255
    }
    sheet.at.putImageData(sheet.image, 0, 0); c.drawImage(sheet.canvas, -R, -R, R * 2, R * 2)
  }
  L.SIDES = SIDES
  return L
})()
