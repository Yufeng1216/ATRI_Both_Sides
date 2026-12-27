// The four homes of Tokyo's residents, as they look: here the house itself (floor, walls, door, windows, the storeys of the
// neighbours above) and the small things all of them have; what makes each room somebody's own is in tokyo_home_<id>.js, which
// put themselves into FamilyHomes.rooms. Where they stand and what one does in there: tokyo_family.js.
// The walls stand with the street; what is in the room is put together only when somebody comes near, a piece a frame, and is
// not drawn again until one is near once more.
/* global THREE, Family, Planet, Shapes, Mansion */
'use strict'
const FamilyHomes = (() => {
  const LIVE = typeof document !== 'undefined'; const H = Math.PI / 2; const PI = Math.PI; const pm = [-1, 1]
  const IN = 2.3; const BACK = -2.2; const FRONT = 2.1; const FL = 0.14; const TOP = 2.72; const CUT = 2.98 // the inner faces of the walls, the floor, the ceiling, the next storey
  const NEAR = 24 // blocks: from here on one sees what is in the room
  const row = (n, step, fn) => { for (let i = 0; i < n; i++) fn((i - (n - 1) / 2) * step, i) }
  const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex()
  const STEEL = [0x7f8c9c, 0xdfe6ee]; const DARK = [0x232938, 0x3c4558]; const WHITE = [0xe4e2dc, 0xffffff]; const LEAF = [0x2f7d4f, 0x9cc76a]; const CLAY = [0xa8482c, 0xe88a5c]; const LAMP = [0xffe2a4, 0xfff8e0]

  // ----- small things, in a room's own hands: K(f).cup(x, y, z) … (y: what it stands on) -----
  const K = (f, [left = -IN, right = IN, back = BACK, front = FRONT] = []) => {
    const k = {}; const b = f.box.bind(f); const s = f.soft.bind(f); const r = f.rod.bind(f)
    k.glow = (fn) => f.as('glow', fn); k.glass = (fn) => f.as('glass', fn); k.fine = (fn) => f.as('small', fn)
    // the four walls, seen from the room: x to the right of who looks at it, z out of the wall. On the left wall x is -z of the room, on the right one z
    k.left = (z, fn) => f.at(left, 0, z, H, fn); k.right = (z, fn) => f.at(right, 0, z, -H, fn); k.back = (x, fn) => f.at(x, 0, back, 0, fn); k.front = (x, fn) => f.at(x, 0, front, PI, fn)
    k.solid = (w, h, d, x, y, z) => { if (!LIVE) b(w, h, d, 0x808080, x, y, z) } // in the way without being seen: over what is too low to stop one (../bake.js)
    k.flat = (points, deep, c, x, y, z, rx = 0) => f.plate(points, deep, c, x, y, z, rx, 0, 0, 0) // cut out of paper
    k.cup = (x, y, z, c = WHITE, r1 = 0.04) => { r(r1, r1 * 0.78, r1 * 2.1, c, x, y + r1 * 1.05, z); r(r1 * 0.84, r1 * 0.84, 0.006, 0x8a5a3a, x, y + r1 * 2.1, z); f.ring(r1 * 0.55, 0.008, c, x + r1 * 1.25, y + r1 * 1.05, z) }
    k.bowl = (x, y, z, c, r1 = 0.08) => f.lathe([[r1 * 0.4, 0], [r1 * 0.5, r1 * 0.1], [r1 * 0.92, r1 * 0.5], [r1, r1 * 0.75], [r1 * 0.9, r1 * 0.72], [r1 * 0.3, r1 * 0.2]], c, x, y, z)
    k.plate = (x, y, z, c = WHITE, r1 = 0.11) => r(r1, r1 * 0.7, 0.018, c, x, y + 0.009, z)
    k.jar = (x, y, z, c, r1 = 0.06, h = 0.16, lid = STEEL) => { r(r1 * 0.88, r1 * 0.88, h * 0.72, c, x, y + h * 0.38, z); k.glass(() => r(r1, r1, h, 0xe4f8ff, x, y + h / 2, z)); r(r1 * 1.04, r1 * 1.04, 0.025, lid, x, y + h + 0.012, z) }
    k.books = (n, x, y, z, cs, { h = 0.2, w = 0.032, d = 0.15 } = {}) => k.fine(() => row(n, w + 0.003, (a, i) => { const t = h * (0.84 + (i * 7 % 5) * 0.04); b(w, t, d, cs[(i * 3 + (i >> 2) + n) % cs.length], x + a, y + t / 2, z); b(w * 0.7, 0.012, 0.004, 0xfff6e0, x + a, y + t * 0.72, z + d / 2 + 0.002) }))
    k.cushion = (x, y, z, c, w = 0.46, ry = 0) => { s(w, 0.09, w, 0.04, c, x, y + 0.045, z, 0, ry); r(0.018, 0.018, 0.012, 0xffffff, x, y + 0.093, z) }
    k.pot = (x, y, z, c = CLAY, r1 = 0.09, h = 0.13) => { r(r1, r1 * 0.72, h, c, x, y + h / 2, z); r(r1 * 1.1, r1 * 1.1, h * 0.2, c, x, y + h * 0.92, z); r(r1 * 0.9, r1 * 0.9, 0.01, 0x5a4030, x, y + h * 1.01, z) }
    k.leaves = (x, y, z, n, long, c = LEAF, seed = 1) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + seed; const t = 0.5 + (i % 3) * 0.22; f.turn(x, y, z, 0, a, 0, () => f.turn(0, 0, 0, t, 0, 0, () => f.egg(long * 0.2, long * 0.5, 0.012, c, 0, long * 0.5, 0))) } }
    k.frame = (x, y, w, h, c, paper = 0xfffaf0, z = 0.012) => { b(w, h, 0.024, c, x, y, z); b(w - 0.05, h - 0.05, 0.01, paper, x, y, z + 0.012) } // on a wall
    k.face = (x, y, z, r1, hair, { skin = 0xffe0c8, c = 0x5a7ac8, long = 0 } = {}) => { // somebody in a photograph
      s(r1 * 2.3, r1 * 1.9, 0.008, 0.004, c, x, y - r1 * 1.9, z); r(r1, r1, 0.008, skin, x, y, z + 0.004, H); r(r1 * 1.12, r1 * 1.12, 0.006, hair, x, y + r1 * 0.16, z + 0.001, H); b(r1 * 1.8, r1 * 0.55, 0.004, hair, x, y + r1 * 0.72, z + 0.009); if (long) for (const q of pm) b(r1 * 0.45, r1 * 1.9, 0.004, hair, x + q * r1 * 0.95, y - r1 * 0.5, z + 0.007)
      for (const q of pm) r(r1 * 0.12, r1 * 0.12, 0.004, 0x3a2a30, x + q * r1 * 0.38, y - r1 * 0.02, z + 0.01, H); b(r1 * 0.4, r1 * 0.09, 0.004, 0xd8606a, x, y - r1 * 0.46, z + 0.01)
    }
    k.shoes = (x, y, z, ry, c, { sole = 0xffffff, size = 1, gap = 0.12, lace = 0xffffff } = {}) => f.at(x, y, z, ry, size, () => { for (const q of pm) { const u = q * gap / 2; s(0.092, 0.03, 0.25, 0.014, sole, u, 0.015, 0); s(0.084, 0.06, 0.24, 0.028, c, u, 0.05, 0.002); s(0.08, 0.075, 0.12, 0.025, c, u, 0.092, -0.052); b(0.048, 0.008, 0.07, DARK, u, 0.131, -0.06); k.fine(() => { for (const v of [0.012, 0.036, 0.06]) b(0.05, 0.006, 0.01, lace, u, 0.09 - v * 0.22, v, 0.2) }) } }) // toes to +z
    k.lamp = (x, y, z, c, r1 = 0.1) => { r(0.055, 0.065, 0.02, c, x, y + 0.01, z); r(0.008, 0.008, 0.22, c, x, y + 0.12, z); k.glow(() => r(r1 * 0.62, r1, r1 * 1.1, LAMP, x, y + 0.27, z)) }
    k.pendant = (x, z, c, drop = 0.32, r1 = 0.2) => { r(0.008, 0.008, drop, DARK, x, TOP - drop / 2, z); f.lathe([[0.03, 0.12], [r1 * 0.5, 0.1], [r1, 0], [r1 * 0.94, 0], [r1 * 0.45, 0.085]], c, x, TOP - drop - 0.1, z); k.glow(() => f.ball(0.055, LAMP, x, TOP - drop - 0.06, z)) }
    k.round = (x, z, c, r1 = 0.32) => { r(r1 + 0.03, r1 + 0.03, 0.04, c, x, TOP - 0.02, z); k.glow(() => r(r1, r1 * 0.96, 0.06, LAMP, x, TOP - 0.06, z)) } // flat under the ceiling
    k.chair = (x, z, ry, c, leg, high = 0.45) => f.at(x, FL, z, ry, () => { s(0.4, 0.05, 0.38, 0.02, c, 0, high - 0.025, 0); for (const q of pm) for (const v of pm) r(0.014, 0.017, high - 0.04, leg, q * 0.16, (high - 0.04) / 2, v * 0.15); for (const q of pm) r(0.013, 0.013, 0.4, leg, q * 0.16, high + 0.18, -0.17, -0.1); s(0.38, 0.16, 0.03, 0.014, c, 0, high + 0.32, -0.185, -0.1) }) // its back to -z
    k.clip = (x, y, z, w, h, t, { bg = '#fffaf0', fg = '#4a3a34', c = 0xe8607a, lean = 0, rows = null } = {}) => { f.sign({ t, at: [x, y - h / 2 - 0.02, z], w, h, rz: lean, bg, fg, dim: true, dots: 300, ...(rows ? { kind: 'list', rows } : {}) }); b(0.018, 0.05, 0.02, c, x, y - 0.012, z) } // a paper hung up by a peg
    k.air = (x) => { s(0.78, 0.26, 0.2, 0.04, WHITE, x, 2.42, 0.1); b(0.7, 0.03, 0.02, [0x9aa8b8, 0xc4d0dc], x, 2.33, 0.196); k.glow(() => b(0.03, 0.012, 0.01, 0x6af0a0, x + 0.3, 2.4, 0.202)) } // on a wall
    k.bed = (x0, x1, z0, z1, { high = 0.3, wood, sheet = WHITE, quilt, fold = null, pillow = WHITE, head = 0.75 }) => { // its head at the back wall
      const x = (x0 + x1) / 2; const w = x1 - x0; const long = z1 - z0; const z = (z0 + z1) / 2; s(w, high - 0.08, long, 0.03, wood, x, FL + (high - 0.08) / 2 + 0.03, z); if (head) s(w, head, 0.06, 0.03, wood, x, FL + head / 2, z0 + 0.03)
      s(w - 0.06, 0.17, long - 0.1, 0.07, sheet, x, FL + high + 0.03, z + 0.02); s(w - 0.22, 0.13, 0.36, 0.06, pillow, x, FL + high + 0.17, z0 + 0.28)
      s(w + 0.02, 0.15, long * 0.67, 0.07, quilt, x, FL + high + 0.12, z1 - long * 0.335 - 0.01); s(w + 0.03, 0.08, 0.2, 0.035, fold || sheet, x, FL + high + 0.17, z1 - long * 0.67 + 0.06); k.solid(w - 0.1, 0.12, long - 0.1, x, FL + 0.62, z)
    }
    return k
  }

  // Lamps hang in there: a side turned away from the sun is not as dark as one in the street. (its normals lean upwards)
  const soft = (g, much) => { const n = g.attributes.normal; if (!n) return; const v = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); v.y = v.y * (v.y < 0 ? 0.3 : 1) + much; v.normalize(); n.setXYZ(i, v.x, v.y, v.z) } }

  // The things themselves: a little light of the room by day, that of the lamps by night (what is written on them too).
  const mine = new Map(); const lamps = (s) => { s.uniforms.night = Shapes.night; s.fragmentShader = 'uniform float night;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(.17, .16, .15), vec3(.74, .66, .54), night);') }
  function indoors (g) {
    g.traverse((q) => { const m = q.material; if (!m || !m.isMeshLambertMaterial || m.transparent || m.userData.lamplit) return; if (!mine.has(m)) { const c = m.map ? m : m.clone(); c.defines = { ...m.defines, INDOORS: '' }; c.userData.lamplit = true; c.onBeforeCompile = lamps; c.customProgramCacheKey = () => 'indoors'; if (m.map) { q.material = c; return } mine.set(m, c) } q.material = mine.get(m) })
    return g
  }

  // ----- the house -----
  // a wall seen from the front, from x0 to x1 and y0 to y1, its middle at z = 0, with openings [x0, x1, y0, y1]
  function wall (f, x0, x1, y0, y1, holes, deep, c, z = 0) {
    const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b)
    const tone = (y) => mix(c[0], c[1], (y - y0) / (y1 - y0))
    for (let j = 0; j + 1 < ys.length; j++) { let x = x0; const mine = holes.filter((h) => h[2] < ys[j + 1] - 1e-4 && h[3] > ys[j] + 1e-4).sort((a, b) => a[0] - b[0]); for (const [a, b] of [...mine, [x1, x1]]) { if (a > x + 1e-3) f.box(a - x, ys[j + 1] - ys[j] + 0.012, deep, [tone(ys[j]), tone(ys[j + 1])], (x + a) / 2, (ys[j] + ys[j + 1]) / 2, z); x = Math.max(x, b) } }
  }
  // a window in its opening, frame through the whole wall; bars: panes across, cross: a bar half way up; z: +1 looks to the street
  function window_ (f, [x0, x1, y0, y1], { c, bars = 2, cross = 0, sill = true } = {}) {
    const [x, y, w, h] = [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0]
    for (const q of pm) f.box(0.06, h + 0.06, 0.17, c, x + q * w / 2, y, 0).box(w + 0.06, 0.06, 0.17, c, x, y + q * h / 2, 0)
    for (let j = 1; j < bars; j++) f.box(0.04, h, 0.06, c, x0 + j * w / bars, y, 0); if (cross) f.box(w, 0.035, 0.05, c, x, y0 + h * cross, 0)
    f.as('glass', () => f.box(w, h, 0.012, 0xcdf1ff, x, y, 0)); if (sill) f.box(w + 0.16, 0.04, 0.12, c, x, y0 - 0.04, 0.1)
  }
  // House coordinates, including the landing. Only the flat's furniture turns around.
  function shell (f, id, o) {
    const k = K(f); const b = f.box.bind(f); const trim = o.trim
    const { door, room, up, tower } = Family.ALL[id]
    const opening = (d) => [d.hinge[0] - d.wide, d.hinge[0], 0, up ? 2.22 : 2.12]
    const lining = (fn) => {
      const start = f.parts.room.length; const m = f.m; f.m = new THREE.Matrix4()
      f.as('room', fn)
      for (const g of f.parts.room.slice(start)) { soft(g, 5); g.applyMatrix4(m) }
      f.m = m
    }
    function floor (l, r, back, front, tile = false) {
      const w = r - l; const d = front - back; const x = (l + r) / 2; const z = (front + back) / 2
      const n = Math.ceil(w / (tile ? 0.58 : 0.24)); const m = Math.ceil(d / 0.72)
      lining(() => {
        b(w, 0.05, d, o.gap || 0x695648, x, o.step ? 0.03 : 0.065, z)
        b(w + 0.12, 0.08, d + 0.12, [0xf4f0e8, 0xfffdf6], x, TOP + 0.04, z)
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
          const a = l + (i + 0.5) * w / n; const u = back + (j + 0.5) * d / m
          if (o.step && a > o.step[0] && u > o.step[2]) continue
          b(w / n - 0.005, 0.08, d / m - 0.004, tile ? [0xa4a3aa, 0xd8d5cf] : o.floor[(i + j * 5 + i * j) % o.floor.length], a, FL - 0.04, u)
        }
      })
    }
    // Outside is +z. Partition walls have a lit finish on both faces.
    function panel (l, r, z, gap, windows = [], partition = false) {
      f.at(0, 0, z, () => {
        const holes = gap ? [gap, ...windows] : windows
        lining(() => wall(f, l, r, 0, TOP + 0.04, holes, partition ? 0.1 : 0.04, partition ? o.side || o.walls : o.walls, partition ? 0 : -0.03))
        if (!partition) wall(f, l, r, 0, CUT, holes, 0.06, o.outer, 0.02)
        for (const q of windows) window_(f, q, { c: trim, ...q[4] })
        if (gap) {
          const [a, u, , h] = gap
          for (const x of [a - 0.03, u + 0.03]) b(0.06, h, 0.16, trim, x, h / 2, 0)
          b(u - a + 0.16, 0.07, 0.16, trim, (a + u) / 2, h + 0.035, 0)
        }
        for (const [a, u] of gap ? [[l, gap[0]], [gap[1], r]] : [[l, r]]) if (u > a) b(u - a, 0.09, 0.03, o.skirt || trim, (a + u) / 2, FL + 0.045, -0.055)
      })
    }
    function sides (l, r, back, front) {
      f.at(l - 0.05, 0, 0, -H, () => panel(back, front, 0))
      f.at(r + 0.05, 0, 0, H, () => panel(-front, -back, 0))
    }
    const plate = (t, x, y, z, w = 0.33, h = 0.13) => f.sign({ t, at: [x, y, z], w, h, bg: '#fff1d4', fg: '#393345', dim: true, dots: 250 })
    const shut = (x, z, t, c = trim) => {
      b(1.09, 2.15, 0.05, DARK, x, 1.08, z); b(1, 2.09, 0.045, c, x, 1.06, z + 0.04)
      b(0.17, 0.04, 0.09, STEEL, x - 0.35, 1.04, z + 0.09)
      b(0.32, 0.055, 0.035, DARK, x, 0.72, z + 0.07); plate(t, x, 1.68, z + 0.065)
    }
    const boxes = (x, z, n, m) => {
      b(n * 0.34 + 0.04, m * 0.24 + 0.05, 0.19, DARK, x, 1.22, z)
      row(n, 0.34, (a) => row(m, 0.24, (u) => {
        b(0.325, 0.225, 0.03, STEEL, x + a, 1.22 + u, z + 0.1)
        b(0.25, 0.035, 0.01, DARK, x + a, 1.27 + u, z + 0.12)
        b(0.13, 0.045, 0.01, WHITE, x + a - 0.06, 1.17 + u, z + 0.12)
        f.rod(0.02, 0.02, 0.02, DARK, x + a + 0.1, 1.17 + u, z + 0.12, H)
      }))
    }
    // Recessed sliding windows, projecting sills and occasional warm panes.
    const bay = (x, y, z, w, seed, h = 1.44) => {
      b(w + 0.1, h + 0.1, 0.07, trim, x, y, z)
      for (const q of pm) f.as('pane', () => b(w / 2 - 0.04, h, 0.025, seed % 3 ? [0x253145, 0x617486] : [0xffb56c, 0xffefd0], x + q * w / 4, y, z + 0.04))
      b(w + 0.24, 0.07, 0.21, STEEL, x, y - h / 2 - 0.05, z + 0.04)
      b(w, 0.035, 0.04, trim, x, y + h * 0.28, z + 0.06)
    }
    const rail = (x, y, z, w) => {
      b(w, 0.065, 0.09, trim, x, y + 0.98, z); b(w, 0.15, 0.12, trim, x, y + 0.08, z)
      row(Math.floor(w / 0.2), 0.2, (a) => b(0.035, 0.86, 0.04, STEEL, x + a, y + 0.55, z))
    }
    const light = (x, y, z) => { b(0.48, 0.09, 0.16, DARK, x, y, z); k.glow(() => b(0.41, 0.06, 0.14, LAMP, x, y - 0.04, z + 0.03)) }
    const { l, r, front = FRONT } = o
    f.shade((r - l) / 2 + 0.2, (l + r) / 2, 0, 2.45)
    if (!up) {
      floor(l, r, BACK, front); sides(l, r, BACK, front)
      f.at(0, 0, BACK - 0.05, PI, () => panel(-r - 0.1, -l + 0.1, 0, null, o.back))
      panel(l - 0.1, r + 0.1, front + 0.05, opening(door), o.windows)
      if (room) f.at(room.hinge[0], 0, 0, H, () => panel(-front, -BACK, 0, [-room.hinge[1] - room.wide, -room.hinge[1], 0, 2.12], [], true))
    } else {
      for (const y of [0, up.y]) f.at(0, y, 0, () => {
        const back = y ? -7.05 : BACK
        sides(l, r, back, FRONT); floor(l, r, back, y ? -2.7 : FRONT, !y)
        if (y) {
          floor(l, r, -2.7, FRONT, true)
          panel(l, r, -2.7, opening(door), [], true)
          b(1.62, TOP, 4.8, o.outer, 1.49, TOP / 2, -0.3)
          f.at(0.67, 0, 0, -H, () => shut(0.94, 0, '702'))
          plate('701', -0.26, 1.52, -2.64)
        } else boxes(1.15, -2.08, 5, 4)
        panel(-2.4, 2.4, 2.15, y ? null : [-0.85, 0.85, 0, 2.38], y ? [[-2, 0.3, 0.8, 2.3]] : [[-2.18, -1, 0.3, 2.3], [1, 2.18, 0.3, 2.3]])
        f.at(0, 0, back - 0.05, PI, () => panel(-2.4, 2.4, 0, null, y ? o.windows : []))
        Mansion.lift(f, y ? 1 : 0, FL, tower.LIFT, y ? 7 : 1)
        light(-0.5, 2.62, 0.76)
      })
    }
    o.outside(f, k, { b, bay, rail, plate, shut, boxes, light, panel })
  }

  const R = { rooms: {}, K, shell, IN, BACK, FRONT, FL, TOP, H, PI, pm, row, mix, STEEL, DARK, WHITE, LEAF, CLAY, LAMP }
  R.house = (id) => (f) => shell(f, id, R.rooms[id].house)
  R.leaf = (id) => (f) => R.rooms[id].leaf(f, K(f))
  // the room: `parts` one after the other into one form, then what moves in there (`stir(group) → tick`)
  R.room = (id) => (g) => {
    const { parts, stir, house } = R.rooms[id]; const { up } = Family.ALL[id]
    const build = (part) => {
      const draw = () => part(form, K(form, [house.l, house.r, BACK, house.front]))
      if (up) form.at(0, up.y, up.z, PI, draw); else draw()
    }
    let form = new Shapes.Form(); let n = 0; let all = null; let moves = null; let count = 0; const here = new THREE.Vector3()
    const done = () => {
      all = new THREE.Group(); all.add(...form.group().children); form = null; moves = stir && stir(all, K); indoors(all); g.add(all)
      if (LIVE) Shapes.Scene.prototype.settle.call({ o: Planet.get('tokyo') }, g) // down with the ground at its edges, as the walls (without a window shapes.js does it, all being there at once)
    }
    if (!LIVE) { for (const part of parts) build(part); done(); return null }
    return (t, dt, night) => {
      if (count++ % 12 === 0 || (form && g.near)) { here.copy(g.position).applyMatrix4(g.parent.userData.carry); g.near = here.distanceTo(window.Sight.eye) < NEAR + (all ? 4 : 0) }
      if (all) all.visible = g.near
      if (!g.near) return
      if (form) { if (n < parts.length) build(parts[n++]); else { done(); Shapes.carry(g.parent) } return }
      if (moves) moves(t, dt, night)
    }
  }
  R.lit = (make) => (g) => { const tick = make(g); indoors(g); return tick } // what hangs in a room whose lamps are on
  R.add = (put, live) => {
    for (const id of Family.IDS) {
      if (Family.ALL[id].site) { live(0.5, R.lit(window.Doors.leaf(id, (f) => window.ChiffonHome.leaf(f))), [Family.place(id)]); continue } // a storey of a house drawn elsewhere (tokyo_mansion.js)
      live(1.5, R.room(id), [Family.place(id)])
      const leaves = [window.Doors.leaf(id, R.leaf(id))]
      if (Family.ALL[id].room) leaves.push(window.Doors.leaf(id + '.room', (f) => {
        const c = R.rooms[id].house.trim
        f.box(1.09, 2.08, 0.05, c, -0.55, 1.08, 0)
        for (const q of pm) {
          f.box(0.88, 1.76, 0.02, R.rooms[id].house.outer, -0.55, 1.14, q * 0.03)
          f.ball(0.045, STEEL, -0.97, 1.06, q * 0.07)
        }
      }))
      live(0.5, (g) => {
        const ticks = leaves.map((leaf) => leaf(g)); indoors(g)
        return (t, dt) => { for (const tick of ticks) tick(t, dt) }
      }, [Family.place(id)])
    }
  }
  return R
})()
window.FamilyHomes = FamilyHomes
