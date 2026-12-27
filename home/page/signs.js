// Written and painted boards for the planets: shop signs, menus, posters, always in the script of the place (Japanese in
// Tokyo, Chinese in the valley, English under the sea and on the desert, French at the prince's). A Form collects them with
// `f.sign(board)`, at the spot it is drawing; here they become one picture for a whole planet and a mesh or two.
// A board looks to +z: { t: the words ('\n': a new line), at: [x, y, z], w, h, ry, rx, rz, bg (none: only the
// letters), fg, rim, down (one letter under another), dim (takes the light of the hour), img: a picture of folk/, from: how
// much of that picture is cut off at its foot (0...1), rays, halo, dots: how fine, points to a block }
// or one of the `kind`s below, with more on it: sub (a second line), icon, band, rows
/* global THREE */
'use strict'
const Signs = (() => {
  const WIDE = 2048; const TALL = 4096; const EDGE = 4; const HAND = 'Hand, "Yu Gothic UI", "Microsoft YaHei UI", sans-serif'
  const G = {}

  function paint (c, b, [x, y, w, h]) {
    const line = Math.max(2, Math.min(w, h) * 0.035); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.clearRect(x, y, w, h); if (b.bg !== null) { c.fillStyle = b.bg || '#fff8e8'; c.fillRect(x, y, w, h) }
    if (b.rays) { c.fillStyle = b.rays; const [mx, my] = [x + w / 2, y + h * 0.6]; const l = 2 * (w + h); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + l * Math.cos(a), my + l * Math.sin(a)); c.lineTo(mx + l * Math.cos(a + 0.26), my + l * Math.sin(a + 0.26)); c.fill() } }
    if (b.kind) { KIND[b.kind](c, b, x, y, w, h); if (b.rim) { c.lineWidth = line * 2; c.strokeStyle = b.rim; c.strokeRect(x, y, w, h) } c.restore(); return }
    const wide = b.img && w > h * 1.5 // the picture on the left, the words beside it
    if (b.pic) { const k = h * 0.98 / (b.pic.height * (1 - (b.from || 0))); const pw = b.pic.width * k; c.drawImage(b.pic, x + (w - pw) * (wide ? 0.06 : 0.5), y + h * 0.03, pw, b.pic.height * k) }
    if (b.t) {
      const rows = b.down ? [...b.t] : b.t.split('\n'); const room = wide ? h * 0.6 : b.img ? h * 0.24 : h * 0.86; const broad = wide ? w * 0.56 : w * 0.9; let size = b.down ? Math.min(w * 0.82, h * 0.94 / rows.length) : room / rows.length * 0.86
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = `${size}px ${HAND}`; const long = Math.max(...rows.map((r) => c.measureText(r).width)); if (!b.down && long > broad) { size *= broad / long; c.font = `${size}px ${HAND}` }
      const step = b.down ? h * 0.94 / rows.length : Math.min(size * 1.45, room / rows.length); const top = b.img && !wide ? y + h * 0.97 - room : y + (h - step * rows.length) / 2
      rows.forEach((r, i) => { const at = [x + w * (wide ? 0.66 : 0.5), top + step * (i + 0.5) + size * 0.04]; if (b.down && r === 'ー') { c.save(); c.translate(...at); c.rotate(Math.PI / 2); at[0] = at[1] = 0 } c.lineWidth = size * (b.img ? 0.22 : 0.06); c.strokeStyle = b.img ? (b.halo || '#ffffff') : (b.fg || '#2a2440'); c.strokeText(r, ...at); c.fillStyle = b.fg || '#2a2440'; c.fillText(r, ...at); if (b.down && r === 'ー') c.restore() })
    }
    if (b.rim) { c.lineWidth = line * 2; c.strokeStyle = b.rim; c.strokeRect(x, y, w, h) } c.restore()
  }

  // ----- the busier ones -----
  // text as large as fits into w x h round (x, y); edge: a line round the letters
  function write (c, t, x, y, w, h, colour, edge = null) {
    let size = h; c.font = `${size}px ${HAND}`; const long = c.measureText(t).width; if (long > w) { size *= w / long; c.font = `${size}px ${HAND}` }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * (edge ? 0.2 : 0.06); c.strokeStyle = edge || colour; c.strokeText(t, x, y + size * 0.04); c.fillStyle = colour; c.fillText(t, x, y + size * 0.04)
  }
  function picture (c, b, x, y, w, h) { // in the middle of there
    if (b.icon) { c.font = `${Math.min(w, h) * 0.86}px "Segoe UI Emoji"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(b.icon, x + w / 2, y + h * 0.54) }
    if (b.pic) { const k = Math.max(h / (b.pic.height * 0.62), w * 0.7 / b.pic.width); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.drawImage(b.pic, x + (w - b.pic.width * k) / 2, y + h * 0.02, b.pic.width * k, b.pic.height * k); c.restore() }
  }
  const KIND = {
    ad (c, b, x, y, w, h) { // wide: the picture at the left, the name, what they offer on a band below
      const p = Math.min(h * 0.9, w * 0.3); const band = h * 0.3; c.fillStyle = b.fg; c.fillRect(x, y + h - band, w, band); picture(c, b, x + h * 0.03, y + h * 0.02, p, h * 0.94)
      write(c, b.t, x + p + (w - p) * 0.49, y + (h - band) * 0.53, (w - p) * 0.92, (h - band) * 0.8, b.fg); write(c, b.sub, x + p + (w - p) * 0.49, y + h - band * 0.5, (w - p) * 0.92, band * 0.78, b.bg)
    },
    poster (c, b, x, y, w, h) { // tall: headline, picture, band
      const band = h * 0.17; picture(c, b, x, y + h * 0.23, w, h * 0.6); c.fillStyle = b.band; c.fillRect(x, y + h - band, w, band)
      write(c, b.t, x + w / 2, y + h * 0.125, w * 0.92, h * 0.19, b.fg, b.fg === '#ffffff' ? '#231c3a' : '#ffffff'); write(c, b.sub, x + w / 2, y + h - band * 0.5, w * 0.92, band * 0.62, b.band === '#ffe14a' ? '#d8231c' : '#ffffff')
    },
    box (c, b, x, y, w, h) { // on the fin: which floor, a picture, the name in two lines at most
      c.fillStyle = b.fg; c.fillRect(x, y, w, h * 0.2); write(c, b.sub, x + w / 2, y + h * 0.1, w * 0.8, h * 0.17, b.bg); picture(c, b, x + w * 0.2, y + h * 0.21, w * 0.6, h * 0.38)
      const cut = b.t.split(' '); const rows = cut.length > 1 ? [cut[0], cut.slice(1).join(' ')] : [b.t]; rows.forEach((r, i) => write(c, r, x + w / 2, y + h * (0.8 + (i - (rows.length - 1) / 2) * 0.19), w * 0.92, h * (rows.length > 1 ? 0.18 : 0.26), b.fg))
    },
    list (c, b, x, y, w, h) { // a head and a line for each
      const n = b.rows.length + 1.4; const step = h / n; write(c, b.t, x + w / 2, y + step * 0.7, w * 0.86, step * 0.9, b.fg); c.fillStyle = b.fg; c.fillRect(x + w * 0.08, y + step * 1.3, w * 0.84, Math.max(1, h * 0.012)); b.rows.forEach((r, i) => write(c, r, x + w / 2, y + step * (1.9 + i), w * 0.88, step * 0.72, b.fg))
    }
  }

  // boards on shelves, the highest first; when a picture is full (graphics cards take no more than 16384 dots, and small ones go up
  // quicker) the next one begins: Map of look → [which picture, x, y, w, h], and how tall each picture is
  function lay (looks, height) {
    const at = new Map(); let x = 0; let y = 0; let high = 0; const tall = [0]
    for (const [key, w, h] of looks.map(([key, b]) => { const d = b.dots || 90; return [key, Math.min(WIDE - EDGE, Math.max(8, Math.round(b.w * d))), Math.min(TALL, Math.max(8, Math.round(b.h * d)))] }).sort((a, b) => b[2] - a[2])) {
      if (x + w + EDGE > WIDE) { x = 0; y += high + EDGE; high = 0 } if (y && y + h > height) { tall.push(0); x = y = high = 0 }
      at.set(key, [tall.length - 1, x, y, w, h]); x += w + EDGE; high = Math.max(high, h); tall[tall.length - 1] = Math.max(4, y + high)
    }
    return [at, tall]
  }
  const look = ({ at, ry, rx, rz, dim, pic, ...b }) => JSON.stringify(b) // alike ones are painted once

  // where a board's corners are, under the matrix it was hung up with
  const turn = new THREE.Matrix4(); const angle = new THREE.Euler(); const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]
  G.quad = (b, m) => {
    turn.makeRotationFromEuler(angle.set(b.rx || 0, b.ry || 0, b.rz || 0, 'YXZ')).setPosition(...b.at).premultiply(m); const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(CORNERS.flatMap(([i, j]) => [(i - 0.5) * b.w, (j - 0.5) * b.h, 0]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(CORNERS.flatMap(() => [0, 0, 1]), 3)); return g.applyMatrix4(turn)
  }

  // all: [[board, its corners], ...] → meshes. straight: they lie on the ball already (shapes.js); a planet's many boards are
  // painted once, when the letters and pictures are there, one picture a frame (busy: how many are still to come)
  G.busy = 0
  G.sheet = (all, straight = false) => G.pages(all, straight).next().value
  // What has been painted once is kept by Edge as a picture, and is simply hung up the next time; for as long as the city is made the same way (built.js)
  const Sheets = (() => {
    const made = () => (window.caches && window.Built && Built.made ? 'signs-' + Built.made : ''); let store = null
    const open = () => store || (store = caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('signs-') && k !== made()).map((k) => caches.delete(k)))).then(() => caches.open(made())))
    const name = (jobs) => { let a = 5381; let b = 52711; const s = JSON.stringify(jobs.map(([q, box]) => [look(q), box])); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 37) + c | 0 } return `/sheet/${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}` }
    return {
      get: (jobs) => made() ? open().then((c) => c.match(name(jobs))).then((r) => r && r.blob()).then((b) => b && createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).catch(() => null) : null,
      put: (jobs, canvas, then) => { if (!made()) { then(); return } canvas.toBlob((b) => { then(); if (b) open().then((c) => c.put(name(jobs), new Response(b))).catch(() => {}) }, 'image/webp', 1) }
    }
  })()
  // (willReadFrequently: painted beside the graphics card, else each sheet has to be fetched back from it before it can go up as a texture)
  G.pages = function * (all, straight, stop = null) {
    const keys = new Map(); const looks = new Map(); for (const [b] of all) { if (stop && keys.size % 48 === 0) yield; const key = look(b); keys.set(b, key); if (!looks.has(key)) looks.set(key, { ...b }) }
    const [at, tall] = lay([...looks], stop ? 1024 : TALL); const sheets = tall.map((t) => {
      const canvas = document.createElement('canvas'); canvas.width = WIDE; canvas.height = Math.max(4, t); const map = new THREE.CanvasTexture(canvas); map.encoding = THREE.sRGBEncoding; map.anisotropy = 4; map.pending = true; return { canvas, map, c: canvas.getContext('2d', { willReadFrequently: true }), jobs: [], mine: [[], []] }
    })
    for (const [key, b] of looks) { const [n, ...box] = at.get(key); sheets[n].jobs.push([b, box]) }
    let grouped = 0
    for (const pair of all) { if (stop && ++grouped % 256 === 0) yield; const b = pair[0]; sheets[at.get(keys.get(b))[0]].mine[+!!b.dim].push(pair) }
    if (stop) for (const q of sheets) q.kept = Sheets.get(q.jobs)
    const again = (n) => { const { c, map } = sheets[n]; for (const [b, box] of sheets[n].jobs) paint(c, b, box); map.needsUpdate = true }
    const wait = straight && sheets.length > 1; if (!stop && wait) G.busy += sheets.length; else if (!stop) sheets.forEach((q, n) => again(n))
    // the letters and the pictures come a little later; with all of them there the canvas itself is let go
    const pictures = [...looks.values()].filter((b) => b.img).map((b) => new Promise((resolve) => { const img = new Image(); img.onload = () => { b.pic = img; resolve() }; img.onerror = resolve; img.src = `folk/${b.img}.webp` }))
    Promise.all([document.fonts ? document.fonts.load('40px Hand', '店').catch(() => {}) : 0, ...pictures]).then(() => {
      if (stop) {
        for (const { canvas, c, map, jobs, kept } of sheets) {
          let i = 0; if (kept) { kept.then((done) => { if (!done) { map.paint = start; return } map.image = done; map.flipY = false; map.pending = false; map.needsUpdate = true; map.onUpdate = () => done.close(); canvas.width = canvas.height = 1 }) }
          const start = () => {
            const [b, box] = jobs[i++]; paint(c, b, box)
            if (i === jobs.length) { map.paint = null; map.pending = false; map.needsUpdate = true; map.onUpdate = () => { Sheets.put(jobs, canvas, () => { canvas.width = canvas.height = 1 }) } }
          }
          if (!kept) map.paint = start
        }
        return
      }
      let n = 0; const next = () => { const { canvas, map } = sheets[n]; again(n); map.pending = false; map.onUpdate = () => { canvas.width = canvas.height = 1 }; if (wait) G.busy--; if (++n < sheets.length) setTimeout(next, 30) }; next()
    })
    const meshes = []
    for (const [n, { map }] of sheets.entries()) for (const dim of [false, true]) {
      const mine = sheets[n].mine[+dim]; if (!mine.length) continue
      const xyz = new Float32Array(mine.length * 18); const way = new Float32Array(mine.length * 18); const uv = []
      mine.forEach(([b, g], k) => { const [, x, y, w, h] = at.get(keys.get(b)); xyz.set(g.attributes.position.array, k * 18); way.set(g.attributes.normal.array, k * 18); for (const [i, j] of CORNERS) uv.push((x + 0.5 + i * (w - 1)) / WIDE, 1 - (y + 0.5 + (1 - j) * (h - 1)) / tall[n]) })
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(xyz, 3)); g.setAttribute('normal', new THREE.BufferAttribute(way, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      const m = new THREE.Mesh(g, new THREE[dim ? 'MeshLambertMaterial' : 'MeshBasicMaterial']({ map, alphaTest: 0.5, opacity: dim ? 1 : 0.98 })); if (straight) m.material.defines = { ...m.material.defines, STRAIGHT: '' }
      if (stop) {
        const v = new THREE.Vector3(); let near = Infinity
        for (let k = 0; k < xyz.length; k += 18) near = Math.min(near, v.fromArray(xyz, k).distanceToSquared(stop))
        m.userData.stopDistance = near / 3600; yield
      }
      meshes.push(m)
    }
    return meshes
  }
  return G
})()
if (typeof window !== 'undefined') window.Signs = Signs
