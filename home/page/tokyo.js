/* global Ads, Season, Sites, THREE, Shapes, Tabby, TokyoGround */
// Tokyo: joinery and hardware of its wooden quarters (Shitamachi, for all the tokyo_*.js), a shop, what moves by itself.
// Where things are: tokyo_map.js, tokyo_sites.js, tokyo_plan.js; what one walks on: tokyo_ground.js.
'use strict'
// Timber framing, hardware and planting shared by the two charts.
const Shitamachi = (() => {
  const { sin, cos, PI } = Math, H = PI / 2, pm = [-1, 1]
  const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i - (n - 1) / 2, i * PI * 2 / n))
  const oak = 0x985e41, beam = 0x573734, dark = 0x302f39, tile = 0x46576b, edge = 0x718799, plaster = 0xffe8bc, copper = 0x4da39a
  const verm = 0xe84a32, sun = 0xffbb48, bulb = [0xffb446, 0xfff5c2], LEAVES = [0x286855, 0x96be58], leaves = LEAVES, pane = [0x385064, 0x95c6c3]
  const shadow = (f, w, d = w) => f.at(0, 0, 0, 0, [w, 1, d], () => f.shade(.96))
  const cut = (f, path, d, c, x, y, z, a = 0) => f.plate(path, d, c, x, y, z, 0, a, 0, 0)
  // Low-sided turned parts and drawn cable
  const pin = (f, r, h, c, x, y, z, a = 0, b = 0, r2 = r) => f.add(new THREE.CylinderGeometry(r, r2, h, r < .04 ? 5 : r < .1 ? 7 : 9), c, x, y, z, a, 0, b)
  const oval = (f, c, x, y, z, w, h = w, d = w, a = 0) => f.add(new THREE.SphereGeometry(1, ...(r => r < .05 ? [5, 3] : r < .12 ? [6, 4] : [8, 5])(Math.max(w, h, d))), c, x, y, z, 0, 0, a, { scale: [w, h, d] })
  function wire (f, path, r, c = dark, n = 8) {
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)))
    f.add(new THREE.TubeGeometry(curve, n, r, 5), c)
  }
  // Chochin, dark end rings and ribs
  function lantern (f, x, y, z, s = 1, c = verm) {
    f.at(x, y, z, 0, s, () => {
      pin(f, .136, .7, dark, 0, 0, 0)
      f.as('glow', () => f.add(new THREE.LatheGeometry([[.12, -.29], [.21, -.21], [.23, 0], [.21, .21], [.12, .29]].map(p => new THREE.Vector2(...p)), 10),
        c === verm ? [0xe33824, 0xff8150] : bulb))
      for (const k of pm) pin(f, .216, .025, c === verm ? 0xb22e24 : sun, 0, k * .18, 0)
    })
  }
  // Slit shop curtain
  function noren (f, x, y, z, w, c, n = 5) {
    f.box(w + .23, .054, .05, beam, x, y, z)
    row(n, (j, a) => {
      const dx = x + a * w / n
      f.box(w / n - .032, .69, .049, c, dx, y - .34, z, .048 * sin(j * 4), 0, .026 * cos(j))
      if (j % 2 === 0) pin(f, .123, .023, plaster, dx, y - .35, z + .049, H)
    })
  }
  // Flower pots by the threshold
  const pot = (f, x, z, s = 1, c = verm) => Crafts.plant(f, x, z, s * 1.3, c, Math.abs(Math.round(x * 5 + z * 3)))
  // Slatted boxes, painted milk crates and bottles
  function crate (f, x, y, z, milk = false) {
    f.box(.78, .44, .57, milk ? copper : oak, x, y + .19, z)
    for (const k of pm) f.box(.82, .08, .62, milk ? 0x317674 : 0xd39956, x, y + .2 + k * .15, z)
    f.box(.27, .066, .02, beam, x, y + .25, z + .29)
    if (milk) row(6, j => {
      const a = x + (j % 3 - 1) * .22, b = z - .12 + Math.floor(j / 3) * .24
      pin(f, .065, .25, plaster, a, y + .5, b, 0, 0, .094)
      pin(f, .067, .035, verm, a, y + .64, b)
    })
  }
  // Step-through bicycle and front basket
  const bike = (f, x, z, c = [0x1f8f86, 0x5fd0bd]) => f.at(x, 0, z, .06, () => Crafts.bike(f, c, Math.abs(Math.round(x * 3 + z))))
  // Kirizuma roof, ridge running along x
  function roof (f, w, d, y, h = 1, c = tile) {
    const a = Math.atan2(h, d / 2), l = Math.hypot(d / 2, h)
    cut(f, [[-d * .43, 0], [0, h], [d * .43, 0]], w - .45, plaster, 0, y, 0, H)
    for (const k of pm) {
      f.box(w, .17, l + .1, c, 0, y + h / 2, k * d / 4, k * a)
      f.box(w, .15, .14, beam, 0, y - .12, k * (d / 2 - .08))
      row(Math.floor(w / .36), (i, u) => f.box(.068, .079, l + .17, edge, u * .36, y + h / 2 + .097, k * d / 4, k * a))
      for (const m of pm) f.box(.13, .21, l + .18, edge, m * (w / 2 - .055), y + h / 2, k * d / 4, k * a)
    }
    f.box(w + .13, .23, .28, edge, 0, y + h, 0)
  }
  // Sliding sash
  function sash (f, x, y, z, w, h, c = pane) {
    f.box(w + .15, h + .15, .1, beam, x, y, z).box(w, h, .06, c, x, y, z + .06)
    row(3, (i, a) => slab(f, i === 1 ? .1 : .055, h, .05, beam, x + w * a / 4, y, z + .11))
    slab(f, w, .055, .045, beam, x, y + h * .1, z + .108)
    f.as('small', () => { for (const k of pm) slab(f, w, .022, .025, beam, x, y + h * (.1 + k * .24), z + .1) })
    slab(f, w + .26, .055, .17, oak, x, y - h / 2 - .09, z + .06); slab(f, w + .26, .055, .15, oak, x, y + h / 2 + .09, z + .05)
  }
  // Common house bay
  function frame (f, w, d, h, c) {
    shadow(f, w * .65, d * .65)
    f.box(w, h + .09, d, c, 0, h / 2 - .05, 0).box(w + .07, .45, d + .08, tile, 0, .13, 0)
    for (const k of pm) for (const m of pm) f.box(.14, h, .14, beam, k * (w / 2 - .04), h / 2, m * (d / 2 - .04))
    if (h > 4) {
      f.box(w + .1, .18, d + .1, beam, 0, 2.75, 0)
      f.at(0, 0, -d / 2, PI, () => {
        sash(f, 0, 3.84, .01, w * .68, 1.17)
        sash(f, w * .17, 1.49, .01, w * .39, .93)
        f.box(w * .76, .1, .49, tile, 0, 4.61, .21, .16)
      })
      for (const k of pm) f.at(k * w / 2, 0, 0, k * H, () => {
        sash(f, 0, 3.86, .02, d * .55, 1.03)
        row(6, (j, a) => f.box(.07, 2.49, .05, beam, a * d / 6, 1.45, .027))
        f.box(d * .68, .12, .33, tile, 0, 4.55, .14, .26)
      })
    }
  }
  // Street trees
  // In winter the main streets hang lights in their trees: champagne where it is grand, blue by the scramble (season.js: lit)
  const LAMPS = { harajuku: [0xffd9a0, 0xfff3d2], ginza: [0xffd9a0, 0xfff3d2], roppongi: [0xcfe4ff, 0xffffff], shibuya: [0x4a86ff, 0xa8ccff], shinjuku: [0xffd9a0, 0xfff3d2], odaiba: [0xffc4dc, 0xffffff], ueno: [0xffb8d4, 0xffe6f0], asakusa: [0xffc890, 0xfff0d0], ikebukuro: [0xffd9a0, 0xfff3d2], akihabara: [0x8fb8ff, 0xffffff], ryogoku: [0xffc890, 0xfff0d0], beika: [0xffd9a0, 0xfff3d2] }
  const lights = (f, i, r, low, high) => { const c = Season.lit && LAMPS[f.ward]; if (c) f.as('glow', () => { for (let k = 0; k < 44; k++) { const u = (k + .5) / 44; const a = k * 2.4 + i; const w = r * (1.02 - .55 * u); f.box(.045, .045, .045, c[k % 2], w * cos(a), low + u * (high - low), w * sin(a), a, a) } }) }
  // a tree without its leaves, h high to where it forks; its boughs wound with lights in winter
  function bare (f, i, h, tint = 0) {
    const bark = [0x4a3a38, 0x7e6a60]; const c = Season.lit && (tint ? [tint, 0xffffff] : LAMPS[f.ward]); const tips = []
    row(6, (j, m, a) => { const w = a + i; const p = [[0, h * .7, 0], [.5 * cos(w), h + .25, .5 * sin(w)], [(1 + .15 * (j % 2)) * cos(w), h + .95 + .2 * (j % 3), (1 + .15 * (j % 2)) * sin(w)]]; f.tube(p, .075, bark, .02); tips.push(p); for (const s of pm) f.tube([p[1], [.85 * cos(w + s * .45), h + .75, .85 * sin(w + s * .45)], [1.1 * cos(w + s * .7), h + 1.2 + .1 * j, 1.1 * sin(w + s * .7)]], .035, bark, .012) })
    f.tube([[0, h * .7, 0], [.06, h + .8, .04], [-.05, h + 1.7, 0]], .08, bark, .02)
    if (c) f.as('glow', () => { for (const [a, b, d] of tips) for (let k = 0; k < 8; k++) { const u = k / 7; const q = u < .5 ? [a, b, u * 2] : [b, d, u * 2 - 1]; f.box(.045, .045, .045, c[k % 2], ...[0, 1, 2].map(n => q[0][n] + (q[1][n] - q[0][n]) * q[2] + (n === 1 ? .06 : .05 * sin(k * 4)))) } for (let k = 0; k < 16; k++) f.box(.045, .045, .045, c[k % 2], .17 * cos(k * 1.1), .3 + k * h * .045, .17 * sin(k * 1.1)) })
    return f
  }
  function tree (f, i, willow = false) {
    const h = 3 + i % 3 * .4; const leaves = willow ? LEAVES : Season.leaves('wood') || LEAVES; lights(f, i, 1.9, h - .5, h + 2)
    shadow(f, 1.2)
    f.rod(.16, .3, h + .3, beam, 0, h / 2, 0)
    row(5, (j, m, a) => f.rock(1.33, 1.15, 1.32, leaves, cos(a), h + .18 * m, sin(a), { fine: 1, seed: i + j }))
    if (willow) row(23, (j, m, a) => {
      const end = .37 + (j % 5) * .32
      f.at(0, 0, 0, a, () => wire(f, [[0, h + .22, .3], [0, h + .45, 1.74], [0, h - .55, 2.07], [0, end, 2.25]], .092, j % 2 ? 0x549054 : 0x83a651))
    })
    f.rock(1.62, 1.34, 1.5, leaves, 0, h + 1, 0, { fine: 1 })
  }
  // ----- fittings for the houses of today; the wall they hang on is z = 0 or `z`, looking to +z -----
  const slab = (f, w, h, d, c, ...at) => { const g = new THREE.BoxGeometry(w, h, d); g.setIndex([...g.index.array].slice(0, 30)); return f.add(g, c, ...at) } // a box against a wall: without the side nobody sees
  // four bars round an opening w x h, t wide, d deep, in one piece; z: their back
  function rim (f, x, y, z, w, h, t, d, c) {
    const p = [], q = (...four) => { for (const i of [0, 1, 2, 0, 2, 3]) p.push(...four[i]) }, at = (r, i, front) => [(i === 1 || i === 2 ? 1 : -1) * (w / 2 + r), (i > 1 ? 1 : -1) * (h / 2 + r), front ? d : 0]
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q(at(t, i, 1), at(t, j, 1), at(0, j, 1), at(0, i, 1)); q(at(0, i, 1), at(0, j, 1), at(0, j), at(0, i)); q(at(t, i), at(t, j), at(t, j, 1), at(t, i, 1)) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return f.add(g, c, x, y, z)
  }
  const quad = (f, x, y, z, w, h, c) => f.add(new THREE.PlaneGeometry(w, h), c, x, y, z)
  // the colour of a wall H high that is built of several pieces: tone(c, H)(y, y2) is what a piece from y to y2 needs
  const tone = (c, H) => { const [a, b] = (Array.isArray(c) ? c : [c, c]).map(k => new THREE.Color(k)); const at = y => a.clone().lerp(b, Math.max(0, Math.min(1, y / H))).getHex(); return (y, y2) => [at(y), at(y2)] }
  // A window lying `deep` behind the face of the wall, z: its glass. n: panes side by side, cloth: 0 none, 1 curtains, 2 a blind, 3 half a curtain
  function casement (f, x, y, z, w, h, { n = 2, lit = false, trim = 0xf4f1ea, deep = .14, cloth = 0, bar = 0, sill = true, tint = 0xfff6e4 } = {}) {
    const glass = () => quad(f, x, y, z + .012, w, h, lit ? bulb : pane)
    if (lit) f.as('glow', glass); else glass()
    if (cloth === 1) for (const k of pm) quad(f, x + k * w * .39, y, z + .026, w * .2, h, tint)
    if (cloth === 2) row(5, j => quad(f, x, y + h / 2 - .06 - j * .085, z + .028, w - .04, .045, tint))
    if (cloth === 3) quad(f, x, y - h * .27, z + .026, w, h * .44, tint)
    rim(f, x, y, z + .01, w - .015, h - .015, .06, .08, trim)
    for (let j = 1; j < n; j++) slab(f, .04, h, .055, trim, x - w / 2 + w * j / n, y, z + .055)
    if (bar) slab(f, w, .035, .05, trim, x, y - h / 2 + h * bar, z + .054)
    if (sill) slab(f, w + .2, .055, deep + .1, trim, x, y - h / 2 - .075, z + (deep + .1) / 2)
  }
  // Balustrade from x to x2 standing on y: posts, a hand rail, bars between
  function balustrade (f, x, x2, y, z, h = .62, c = edge, step = .14) {
    const w = x2 - x, m = (x + x2) / 2, n = Math.max(1, Math.round(w / step) - 1)
    f.box(w, .05, .075, c, m, y + h, z).box(w, .035, .04, c, m, y + .08, z)
    for (const q of [x + .025, x2 - .025]) f.box(.05, h, .05, c, q, y + h / 2, z)
    f.as('small', () => { for (let k = 1; k <= n; k++) quad(f, x + w * k / (n + 1), y + h / 2 + .02, z, .026, h - .12, c) })
  }
  // The box of an air conditioner on its two brackets, y: its middle, z: the wall behind it
  function cooler (f, x, y, z) {
    f.box(.56, .4, .22, [0xdfe3ea, 0xffffff], x, y, z + .17)
    f.add(new THREE.CircleGeometry(.15, 11), dark, x + .08, y, z + .293)
    for (const a of [0, H]) f.add(new THREE.PlaneGeometry(.29, .02), 0xdfe3ea, x + .08, y, z + .306, 0, 0, a + .78)
    for (const k of pm) f.box(.045, .045, .3, dark, x + k * .19, y - .225, z + .15)
    f.box(.045, .34, .045, 0xf4f1ea, x - .24, y - .37, z + .03)
  }
  // Rain water down the wall, from its hopper at h to the shoe at the foot
  function downpipe (f, x, h, z, c = edge) {
    pin(f, .045, h - .35, c, x, h / 2 + .06, z + .07)
    f.box(.17, .18, .14, c, x, h - .13, z + .075).box(.09, .09, .17, c, x, .2, z + .12)
    for (let y = 1; y < h - .5; y += 1.55) f.box(.15, .05, .12, dark, x, y, z + .06)
  }
  return { bare, lights, sin, cos, PI, H, pm, row, oak, beam, dark, tile, edge, plaster, copper, verm, sun, bulb, leaves, pane,
    slab, rim, quad, tone, casement, balustrade, cooler, downpipe, shadow, cut, roof, sash, frame, tree, pin, oval, wire, lantern, noren, pot, crate, bike }
})()

window.Tokyo = (() => {
  const { pm, row, oak, beam, dark, tile, edge, plaster, copper, verm, sun, bulb, leaves, pane,
    shadow, cut, roof, sash, frame, tree, pin, oval, wire, lantern, noren, pot, crate, bike, slab, rim, quad, cooler, downpipe } = Shitamachi
  const { sin, cos, PI } = Math, H = PI / 2, sides = [-1, 1]
  const milk = [0xd9ae81, 0xfff5d6], red = [0xa93635, 0xff7152], sky = [0x28838e, 0x94e3df], ink = [0x243447, 0x507081]
  const light = [0xffac48, 0xfff7bd]
  const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i * PI * 2 / n))
  const live = (S, x, z, a, s, make) => S.mover(g => { g.position.set(x, 0, z); return make(g) })
  // Bean's bellows, mismatched optics and furled umbrella.
  // Stamped tin automaton. Wind-up bow at one ear, pressed grille, mitten hands.
  function robot (f, x, y, z, s, c, stage = 2) {
    f.at(x, y, z, 0, s, () => {
      f.box(.57, .53, .38, c, 0, .49, 0).box(.38, .24, .04, plaster, 0, .51, .2)
      row(3, (j, a) => f.box(.26, .027, .02, beam, 0, .51 + .063 * a, .23))
      if (stage) {
        f.box(.67, .42, .44, c, 0, 1, 0).box(.52, .21, .05, dark, 0, 1.02, .23)
        pin(f, .044, .2, oak, 0, 1.29, 0)
        oval(f, sun, 0, 1.4, 0, .088)
      }
      for (const k of pm) {
        f.box(.2, .27, .37, dark, k * .165, .13, .04)
        if (stage) pin(f, .073, .04, bulb, k * .145, 1.02, .27, H)
        if (stage === 2) {
          f.box(.15, .42, .19, tile, k * .385, .52, 0, 0, 0, k * .26)
          oval(f, verm, k * .44, .34, 0, .11)
          f.ring(.098, .029, sun, .52, 1 + k * .097, 0, 0, H)
        }
      }
      if (stage === 2) pin(f, .034, .25, sun, .43, 1, 0, 0, H)
    })
  }
  // Shop counters, from west to east. Small displays repeat on the other side.
  function goods (f, i) {
    const kind = i % 7, z = 2.13
    if (i === 12) {
      f.box(3, .88, .72, oak, 0, .4, z).box(3.1, .06, .82, beam, 0, .85, z).box(3.04, .1, .76, beam, 0, .05, z); row(12, (j, a) => slab(f, .03, .7, .03, beam, a * .25, .46, z + .37))
      row(3, (j, a) => {
        const x = a * .87
        f.box(.62, .12, .5, sun, x, .94, z)
        row(4, (m, b) => f.box(.026, .02, .48, oak, x + b * .15, 1, z).box(.6, .02, .026, oak, x, 1, z + b * .12))
        pin(f, .107, .21, plaster, x + .22, .96, z + .29)
        pin(f, .084, .013, beam, x + .22, 1.07, z + .29)
      })
    } else if (kind === 0) {
      bike(f, -.46, 2.18)
      f.ring(.36, .047, dark, 1.31, 1.34, 1.95)
    } else if (kind === 1) {
      f.box(2.27, .67, .72, copper, .45, .26, z)
      row(6, j => f.box(.59, .24, .28, plaster, j % 3 * .68 - .22, .68, z - .17 + .34 * Math.floor(j / 3)))
      crate(f, -1.25, 0, z, true)
    } else if (kind === 2) {
      row(4, (j, a) => {
        const x = a * .825
        crate(f, x, 0, z)
        crate(f, x, .425, z)
        row(8, m => oval(f, [leaves, verm, sun, leaves][j], x + m % 4 * .18 - .27, .92, z + (m < 4 ? -.13 : .13), .109, j === 3 ? .2 : .114, .11))
      })
    } else if (kind === 3) {
      f.box(2.49, .71, .56, oak, -.41, .3, z)
      row(4, (j, a) => robot(f, a * .61 - .4, .66, z, .47, [verm, copper, edge, sun][j]))
      robot(f, 1.37, 0, z, 1.26, copper)
    } else if (kind === 4) {
      f.box(2.32, .89, .54, oak, .39, .39, z)
      row(5, (j, a) => {
        const x = .4 + a * .44
        f.as('glass', () => pin(f, .17, .5, pane, x, 1.09, z))
        pin(f, .174, .055, verm, x, 1.35, z)
        row(7, m => oval(f, [verm, copper, sun, plaster][(m + j) % 4], x + sin(m * 2) * .075, .93 + m * .045, z + cos(m * 2) * .065, .078))
      })
      crate(f, -1.31, 0, z)
    } else if (kind === 5) {
      row(3, (j, a) => {
        const x = a * 1.08
        f.box(1, .78, .55, [oak, beam, oak][j], x, .58, z).box(.65, .58, .12, pane, x - .09, .58, z + .27)
        for (const k of pm) {
          pin(f, .065, .04, plaster, x + .355, .6 + k * .13, z + .28, H)
          f.box(.054, .39, .06, beam, x + k * .37, .096, z, 0, 0, -k * .19)
          f.box(.019, .52, .02, dark, x + k * .14, 1.13, z, 0, 0, -k * .58)
        }
      })
      f.box(.94, .52, .33, oak, .43, 1.25, 1.9).box(.69, .27, .06, plaster, .34, 1.28, 2.08)
      row(6, (j, a) => f.box(.046, .27, .03, beam, .31 + a * .1, 1.28, 2.13))
    } else {
      f.box(1.4, .69, .57, verm, .59, .31, z).box(1.4, .58, .18, verm, .59, .89, z - .22)
      for (const k of pm) f.box(.11, .85, .6, oak, .59 + k * .69, .38, z)
    }
  }
  // a flower pot with few corners: there are many
  const tub = (f, x, y, z, s, c, n) => f.at(x, y, z, n, s, () => {
    f.rod(.15, .11, .22, c, 0, .12, 0).rod(.17, .17, .05, c, 0, .23, 0); row(4, (j, m, a) => f.rock(.13, .15 + j % 2 * .04, .13, leaves, sin(a) * .09, .36 + j % 2 * .06, cos(a) * .09, { fine: 0, seed: n + j }))
    row(5, (j, m, a) => { const p = [sin(a) * .13, .46 + j % 3 * .05, cos(a) * .13]; f.rock(.05, .04, .05, [verm, 0xff9ac0, 0xffffff, sun][(n + j) % 4], ...p, { fine: 0, seed: j }) })
  })
  // Copper-clad kanban fronts alternate with dark timber and projecting eaves.
  function shop (f, i) {
    const w = 4, low = i === 12, h = low ? 3.04 : 5.32 + (i % 3) * .28, high = [1, 3, 5, 7, 11].includes(i)
    const c = [tile, copper, verm, verm, copper, tile, copper][i % 7]
    frame(f, w, 3.2, h, i % 2 ? plaster : oak)
    if (high) {
      const top = h + (i === 3 ? 2.53 : 1.23)
      f.box(w, top, .25, [0x316464, copper], 0, top / 2, 1.65)
      for (const k of pm) f.box(.17, top, .21, copper, k * 1.86, top / 2, 1.78).box(.27, .14, .3, 0x44857f, k * 1.86, top - .36, 1.8).box(.23, .3, .27, tile, k * 1.86, .17, 1.8)
      // sheets of copper laid like tortoise shell, a seam to each
      f.as('small', () => { for (let r = 0; r * .27 < top - 5.35; r++) { const y = 5.2 + r * .27; quad(f, 0, y, 1.79, 3.54, .02, 0x44857f); row(6, (j, a) => quad(f, a * .59 + (r % 2 ? .15 : -.15), y + .135, 1.79, .02, .27, 0x44857f)) } })
      for (const y of [top, top - .29, 5.11, 3.15]) f.box(4.12, .12, .32, y === top ? tile : copper, 0, y, 1.8)
      row(15, (j, a) => slab(f, .1, .1, .1, copper, a * .26, top - .16, 1.86))
      f.box(2.64, .32, .28, copper, 0, top + .15, 1.67).box(2.8, .07, .36, tile, 0, top + .34, 1.67)
      if (i === 3) robot(f, 0, 5.29, 2.08, 1.56, verm)
      else { const y = top - .84; f.box(1.7, .62, .06, 0x44857f, 0, y, 1.82).box(1.58, .5, .05, plaster, 0, y, 1.845); row(3, (j, a) => { slab(f, .24, .24, .04, copper, a * .48, y, 1.88, 0, 0, .785); slab(f, .1, .1, .03, plaster, a * .48, y, 1.91, 0, 0, .785) }); for (const k of pm) rim(f, k * 1.32, y, 1.79, .42, .42, .05, .06, copper) }
      for (const k of pm) f.box(.06, 1.15, .06, beam, k * 1.5, h + .6, 1.18, .62) // stays that hold the front up from behind
    }
    roof(f, w + .23, high ? 3.25 : 4.3, h, .93)
    if (!low) {
      for (const k of pm) f.at(k * 2.03, 0, .65, k * H, () => sash(f, 0, 1.41, 0, 1.31, 1.19, bulb))
      sash(f, 0, 4.1, high ? 1.79 : 1.62, 3.38, 1.48, i % 4 === 2 ? bulb : pane)
      if (high) { const y = 3.6; f.box(3.5, .07, .1, beam, 0, y + .28, 2.03).box(3.5, .06, .3, beam, 0, y - .26, 1.96); row(11, (j, a) => slab(f, .045, .5, .045, beam, a * .325, y, 2.03)) } // a rail before the windows
      else {
        f.box(3.72, .07, .42, beam, 0, 3.17, 1.84); for (const y of [3.42, 3.82]) f.box(3.57, .07, .1, beam, 0, y, 2); row(12, (j, a) => slab(f, .045, .62, .05, beam, a * .3, 3.5, 2)); for (const k of pm) f.box(.1, .78, .1, beam, k * 1.8, 3.55, 2).box(.16, .05, .16, oak, k * 1.8, 3.96, 2)
        row(9, (j, a) => f.box(.075, .075, .62, oak, a * .48, h - .13, 1.86)) // the ends of the rafters
        if (i % 2 === 0) { f.box(1.1, .44, .05, [0xe8a0a8, 0xffe2e2], -.95, 3.72, 2.08).box(1.14, .05, .14, [0xe8a0a8, 0xffe2e2], -.95, 3.94, 2.03); tub(f, 1.35, 3.2, 1.86, .62, copper, i) } // bedding out to air
      }
    }
    // the shop front: two lattice doors that slide, the shop window beside them, small panes over all
    const lit = i % 3 ? bulb : pane, s = i % 2 ? -1 : 1, lamp = lit === bulb || low
    f.box(3.77, 2.3, .1, beam, 0, 1.17, 1.8); const face = () => { quad(f, 0, 2.03, 1.862, 3.6, .38, lamp ? bulb : pane); quad(f, -s * .85, .95, 1.862, 1.9, 1.62, lamp ? bulb : pane) }; if (lamp) f.as('glow', face); else face()
    slab(f, 3.66, .07, .09, beam, 0, 1.8, 1.89); row(11, (j, a) => slab(f, .035, .38, .04, beam, a * .33, 2.03, 1.88)); rim(f, -s * .85, .97, 1.85, 1.84, 1.54, .05, .08, oak); slab(f, .045, 1.54, .06, beam, -s * .85, .97, 1.89); slab(f, 1.84, .04, .05, beam, -s * .85, 1.3, 1.885); slab(f, 2, .06, .16, oak, -s * .85, .16, 1.92)
    for (const k of [0, 1]) f.at(s * (.52 + k * .8), 0, 1.86 + k * .04, 0, () => {
      if (lamp) f.as('glow', () => quad(f, 0, 1.12, .012, .72, 1.26, [0xffdca0, 0xfff8e4])); else quad(f, 0, 1.12, .012, .72, 1.26, pane)
      rim(f, 0, .94, 0, .68, 1.62, .05, .05, oak); slab(f, .72, .34, .04, oak, 0, .3, .02); slab(f, .72, .05, .05, oak, 0, .5, .025); row(6, (j, a) => slab(f, .022, 1.24, .03, oak, a * .105, 1.12, .025)); slab(f, .05, .22, .03, dark, (k ? -1 : 1) * .29, .98, .05)
    })
    f.box(4.06, .1, 1.3, [0x9a9aa0, 0xcfcfd2], 0, .04, 2.05).box(1.7, .1, .42, [0xb8b4ac, 0xdcd8d0], s * .95, .13, 2.14); f.box(1.1, .02, .3, i % 2 ? 0x7a5a3a : 0xa8443a, s * .95, .19, 2.14)
    f.as('small', () => row(12, (j, a) => f.add(new THREE.PlaneGeometry(.2, .05), dark, a * .33, .096, 2.62, -H))) // the gutter
    row(9, (j, a) => {
      const band = j % 2 && i % 4 !== 1 ? plaster : c
      f.box(.445, .06, 1.02, band, a * .445, 2.68, 2.2, .34)
      f.box(.445, .17, .05, band, a * .445, 2.42, 2.67)
    })
    for (const k of pm) { f.box(.04, .04, 1.02, dark, k * 1.94, 2.62, 2.2, .34); f.box(.04, .04, .96, dark, k * 1.94, 2.3, 2.14, -.3) } // arms of the awning
    noren(f, s * .88, 2.33, 2.01, 1.72, c === verm ? tile : verm)
    for (const k of pm) lantern(f, k * 1.67, 2.08, 2.36, 1.02, k < 0 ? verm : sun)
    { const k = low ? .75 : .7; f.at(-s * .86 - (i === 6 ? .41 : 0), .09, 2.2 - 2.13 * k, 0, k, () => goods(f, i)) } // before the window, so that the doors stay free
    if (low) { Ads.old(f, i, { w: 2.9, y: 3.66, z: 1.98, side: 2.03, deep: .65 }); for (const k of pm) f.box(.09, .72, .09, beam, k * 1.2, 3.42, 1.88) } else Ads.old(f, i, { w: 2.9, y: 3.02, z: 2.1, side: 2.03, deep: .65 })
    tub(f, s * 1.8, .09, 2.36, 1, sun, i); if (i % 2) tub(f, s * 1.84, .09, 1.98, .8, tile, i + 1)
    // what hangs on the other walls: rain pipes, the meter, a machine for the heat; behind: the kitchen door, crates, a broom
    for (const k of pm) f.at(k * 2, 0, -.55, k * H, () => { if (!low) downpipe(f, k * .84, h, .01, 0x8a7a6a); f.box(.26, .36, .12, [0xc4c9d0, 0xeceff2], -k * .3, 1.75, .08); f.add(new THREE.CircleGeometry(.08, 9), dark, -k * .3, 1.8, .145); f.box(.025, 1.0, .025, dark, -k * .3, 2.4, .04) })
    f.at(0, 0, -1.6, PI, () => {
      f.box(1.0, 2.06, .1, beam, -1.2, 1.08, .02); slab(f, .84, 1.9, .06, oak, -1.2, 1.05, .1); quad(f, -1.2, 1.5, .135, .56, .62, lamp ? bulb : pane); for (const k of pm) slab(f, .03, .62, .03, beam, -1.2 + k * .1, 1.5, .14); slab(f, .05, .18, .05, sun, -.88, 1.02, .15); f.box(1.14, .11, .46, [0x9a9aa0, 0xcfcfd2], -1.2, .08, .25); f.turn(-1.2, 2.26, .24, .3, 0, 0, () => f.box(1.3, .05, .56, tile, 0, 0, 0))
      crate(f, 1.15, .08, .32); f.box(.5, .56, .34, [0x4a86a0, 0x8cc0d0], 0.45, .36, .26).box(.56, .06, .4, dark, 0.45, .67, .26); f.box(.035, 1.3, .035, oak, -.42, .74, .12, -.08); f.cone(.13, .3, [0xc8a050, 0xeccf88], -.42, .2, .18)
      if (!low) { cooler(f, -.12, 2.42, .02); f.box(2.9, .05, .08, oak, 0, 3.02, .1) }
    })
  }
  // what moves by itself: the tabby bus, blossoms over the park. All that stands still is in tokyo_plan.js
  function build (S) {
    Tabby.build(S); Bustle.build(S); if (window.StreetGlow) S.later(() => window.StreetGlow.fill(window.TokyoPlan.plan.things))
    live(S, ...Sites.spot('ueno', -5.6, -1.6), g => {
      const petals = Shapes.form(f => f.as('glass', () => each(60, j => f.box(.09, .012, .06, j % 3 ? 0xffc4d4 : 0xffe9ef, 4.4 * sin(j * 2.4) * ((j * 7 % 13) / 13), (j * 5 % 17) * .24, 4.4 * cos(j * 2.4) * ((j * 7 % 13) / 13), j, j * 2))))
      g.add(petals)
      const second = petals.clone(); second.position.y = 4.08; g.add(second)
      return t => { const y = -(t * .33 % 4.08); petals.position.y = y; second.position.y = y + 4.08; petals.rotation.y = second.rotation.y = sin(t * .3) * .3; petals.visible = second.visible = true }
    })
  }
  return { build, shop, get LAND () { return TokyoGround.LAND } }
})()
