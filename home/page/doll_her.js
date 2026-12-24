/* global THREE */
'use strict'

// ATRI. Measurements in the patterns below are thousandths of a world unit.
// The face looks down -Z. Head patterns use Y = 6 at the neck pivot.
window.DollHer = (() => {
  const { sin, cos, abs, PI, exp } = Math
  const tau = 2 * PI
  const sides = [-1, 1]
  const skin = 0xfff6e9
  const size = {
    hip: .789, knee: .424, shoulder: 1.174, elbow: .924, hand: .258,
    neck: 1.268, side: .133, legs: .066, face: [.24, .24, .1365, .1125, .1425, .119]
  }
  const mix = (a, b, t) => a + (b - a) * t
  const clamp = t => Math.max(0, Math.min(t, 1))
  const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
  const bell = x => exp(-x * x)
  const tint = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t))
  // Catmull-Rom interpolation of a whole section including width, twist, etc.
  function spline (path, t) {
    const u = clamp(t) * (path.length - 1)
    const i = Math.min(path.length - 2, Math.floor(u))
    const a = path[Math.max(0, i - 1)], b = path[i], c = path[i + 1], d = path[Math.min(i + 2, path.length - 1)]
    const s = u - i
    return b.map((v, j) => v + .5 * s * (c[j] - a[j] +
      s * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + s * (3 * (v - c[j]) + d[j] - a[j]))))
  }

  // Join adjacent rings with shared normals, or leave the two edges of a strip free.
  function grid (columns, rows, loop, point) {
    const xyz = [], indices = [], colors = [], uv = []
    const n = loop ? columns : columns + 1
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < n; i++) {
        const [x, y, z, col, u, v] = point(i / columns, j / rows, j)
        xyz.push(x, y, z)
        if (col != null) (typeof col === 'number' ? new THREE.Color(col) : col).toArray(colors, colors.length)
        if (u != null) uv.push(u, v)
        if (j === rows || i === columns) continue
        const a = j * n + i, b = j * n + (i + 1) % n
        indices.push(a, b, a + n, b, b + n, a + n)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
    if (colors.length) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    if (uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  function fabric (f, n, m, loop, point) {
    const g = grid(n, m, loop, point).toNonIndexed()
    g.applyMatrix4(f.m)
    if (f.m.determinant() < 0) {
      // Reflections reverse winding on the double-sided material.
      const normal = g.attributes.normal.array
      for (let i = 0; i < normal.length; i++) normal[i] *= -1
    }
    f.parts[f.kind].push(g)
  }

  // Chin to crown coordinates. Each section gives height at the midline,
  // half width, front and back extents, forward sweep and jaw lift.
  const cranium = [
    [285,0,-8,8,0,0], [282,26,20,36,0,0], [270,55,50,67,1,0],
    [248,82,77,95,4,0], [218,99,96,115,9,0], [184,106,107,125,15,0],
    [151,108,112,128,24,0], [128,108,111,127,32,0],
    [111,107,109,124,36.5,0], [96,106,106.5,120,36,0],
    [82,105,106,115,36,0], [70,102,106.5,109,36.5,1],
    [61,97.5,106.5,103,36,4], [56,94,106.2,98,35,6],
    [52,90.9,105.5,92,34,7.6], [48,87.7,104.2,85,33,9],
    [43,83.7,102.7,76,31,10.5], [37,78.1,101.1,61,28.5,12],
    [29,69,98,40,23.5,13], [21,57.6,92.5,12,18,11.5],
    [15,43.2,89,-17,11,8.5], [10,28,87,-41,5,5.5],
    [7,15,84.5,-58,1.8,2.6], [5.5,6,81,-69,.4,.65], [5,0,77,-77,0,0]
  ]
  function skull () {
    const g = grid(64, 54, true, (u, t) => {
      const [level, w, front, back, sweep, lift] = spline(cranium, t)
      // Spend more of the same ring on the bridge, nose and lips.
      const angle = u * tau, a = angle - .32 * sin(angle) - .16 * sin(2 * angle)
      const h = cos(a), s = sin(a), x = w * s
      const y = level + lift * (1 - h) * (.7 + .3 * h)
      const r = (front + back) / 2
      // Carry the curvature through the temples and around the ear.
      const turn = step(24, 73, level) * step(170, 117, level)
      let z = back - r * (1 + h) - sweep * s * s * (.75 + .25 * h + turn * (.68 * s * s - .36))
      if (h > 0) {
        const mask = step(0, .48, h) * step(0, 13, y)
        const socket = 3.1 * bell((abs(x) - 65) / 40) * bell((y - 92) / 17)
        const cheek = 5.6 * bell((abs(x) - 73) / 30) * bell((y - 58) / 18)
        const bridge = 3.7 * bell(x / 13) * bell((y - 69) / 23)
        const tip = 7.6 * bell(x / 10) * bell((y - 55) / 7.9)
        const lips = (5.1 * bell((y - 35.5) / 4) + 3.2 * bell((y - 29.5) / 3.6)) * bell(x / 16)
        z += mask * (socket - cheek - bridge - tip - lips)
      }
      const px = h < 0 ? 120 * Math.sign(x) : x
      return [x, y - 6, z, null, .5 - px / 240, h < -.5 ? 0 : (y + 5) / 240]
    })
    // Merge the normals at the two poles of the parametric surface.
    for (let i = 0; i < 64; i++) {
      g.attributes.normal.setXYZ(i, 0, 1, 0)
      g.attributes.normal.setXYZ(54 * 64 + i, 0, -1, 0)
    }
    return g.scale(.001, .001, .001)
  }

  // Drawing space is 512 square, with the centre of each iris as a local origin.
  function face (c, mood) {
    const happy = mood === 'happy'
    const fill = (path, color) => { c.fillStyle = color; c.fill(new Path2D(path)) }
    const stroke = (path, color, width) => {
      c.strokeStyle = color
      c.lineWidth = width
      c.stroke(new Path2D(path))
    }
    function oval (x, y, w, h, color) {
      c.beginPath()
      c.ellipse(x, y, w, h, 0, 0, tau)
      c.fillStyle = color
      c.fill()
    }
    function wash (x, y, w, h, color) {
      c.save()
      c.translate(x, y)
      c.scale(w, h)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, color)
      g.addColorStop(1, color.slice(0, 7) + '00')
      oval(0, 0, 1, 1, g)
      c.restore()
    }
    function gradient (y, end, colors) {
      const g = c.createLinearGradient(0, y, 0, end)
      for (const [p, color] of colors) g.addColorStop(p, color)
      return g
    }
    const ink = '#130910'
    function iris (k) {
      c.save()
      c.translate(-4.5, -4)
      oval(0, 0, 40, 52, gradient(-50, 54, [[0,'#150e20'],[.6,'#2d0920'],[1,'#5f1028']]))
      oval(0, 0, 34, 48, gradient(-44, 51, [
        [0,'#2a1b32'],[.32,'#270b22'],[.56,'#791233'],[.8,'#cb2748'],[1,'#ff9186']
      ]))
      fill('M-32 -5 Q0 2 32 -5 Q24 35 0 40 Q-26 33 -32 -5', '#9b325570')
      stroke('M-27 5 Q-26 22 -16 29 M27 5 Q26 22 16 29', '#762444bb', 2.6)
      oval(0, 0, 12.5, 19, gradient(-15, 21, [[0,'#190d1a'],[.56,'#360b25'],[1,'#b1465a']]))
      wash(0, 30, 32, 29, '#ff796fa0')
      fill('M-24 32 Q-17 17 -10 22 Q-6 16 0 21 Q8 15 11 22 Q18 18 25 32 Q1 57 -24 32', '#ff77758a')
      stroke('M-14 43 Q-3 48 9 45', '#ffd6ac', 2.7)
      c.scale(k, 1) // light falls from the same side on both eyes
      wash(-22, -22, 20, 19, '#fffaffac')
      oval(-22, -22, 10.4, 10.7, '#fffeff')
      oval(19, 19, 4, 4, '#fff7eb')
      oval(9, -30, 2.6, 2.6, '#aeedff')
      oval(-12, -20, 4.4, 3, '#fffaff')
      c.restore()
    }
    function eye (k) {
      wash(24, 58, 80, 54, happy ? '#ff9889b5' : '#ff8674ae')
      wash(25, 59, 60, 36, '#ffb79d65')
      stroke('M23 56 l-4 8 M34 56 l-4 8', '#ec898181', 2.3)
      wash(4, -43, 74, 25, '#dc7f7560')
      fill('M-54 -81 Q-41 -93 -5 -89 Q24 -86 46 -74 Q19 -83 -6 -84 Q-39 -87 -54 -81', '#906453')
      if (happy) {
        stroke('M-50 5 Q-3 -38 48 0', '#bc796f', 2.4)
        fill('M-53 21 Q-13 -23 41 3 Q53 8 62 3 Q59 10 52 13 L61 15 Q54 20 45 18 Q1 -5 -53 21', ink)
      } else if (mood === 'shut') {
        stroke('M-51 4 Q-2 23 48 5', '#ca9084', 2.3)
        fill('M-53 13 Q-1 31 45 15 Q53 13 61 9 L55 18 L64 17 Q58 24 45 25 Q-5 44 -53 13', ink)
      } else {
        stroke('M-49 -29 C-29 -58 21 -65 47 -34', '#bb8075', 2.4)
        const opening = new Path2D('M-57 -3 C-46 -52 36 -69 55 -1 C56 27 26 48 -2 47 C-40 47 -56 30 -57 -3')
        c.save()
        c.clip(opening)
        c.fillStyle = gradient(-51, 24, [[0,'#bbaabc'],[.45,'#eee7f1'],[.56,'#fffdfb'],[1,'#fffefe']])
        c.fillRect(-65, -65, 130, 130)
        iris(k)
        c.restore()
        fill('M-58 -4 C-44 -66 39 -79 57 -6 Q58 4 53 13 C46 -42 -30 -51 -58 -4', ink)
        fill('M32 -36 Q46 -25 54 -32 Q54 -26 49 -23 Q58 -19 65 -24 Q64 -16 55 -14 Q62 -12 66 -14 Q63 -7 54 -8Z', ink)
        fill('M-42 -29 Q-13 -52 13 -44 Q-14 -47 -42 -29', '#855463')
        fill('M-14 -43 Q-2 -48 12 -44 Q-6 -44 -14 -40', '#427189')
        fill('M32 38 Q50 24 53 10 Q55 28 32 38', '#9e6159')
        stroke('M-14 48 Q-2 51 13 47', '#c07568', 1.8)
      }
    }
    c.save()
    const shade = gradient(98, 234, [[0,'#cf857850'],[1,'#ed9b8600']])
    c.fillStyle = shade
    c.fillRect(20, 0, 472, 235)
    c.translate(256, 312)
    for (const k of sides) {
      c.save()
      c.scale(k, 1)
      c.translate(110, 0)
      c.scale(1, 1.02)
      eye(k)
      c.restore()
    }
    wash(0, 73, 12, 9, '#ffb393aa')
    oval(-1, 73, 1.9, 3.4, '#c67c68')
    oval(-3, 67, 3, 2, '#fffefa')
    c.translate(0, 118)
    wash(0, 3, 42, 14, '#ffb4a056')
    if (happy || mood === 'talk') {
      c.scale(happy ? .91 : .62, happy ? .9 : .81)
      const mouth = happy ? 'M-31 -11 C-30 -19 30 -19 31 -11 C32 33 -31 33 -31 -11Z'
        : 'M-29 1 C-29 -26 29 -27 29 1 C29 32 -29 32 -29 1Z'
      fill(mouth, gradient(-16, 20, [[0,'#ae4c57'],[.5,'#f7837f'],[1,'#ffb097']]))
      stroke(mouth, '#995457', 2.5)
    } else {
      stroke('M-21 -3 Q-3 7 21 -4', '#823a45', 3.8)
      stroke('M-23 -4 l3 1 M23 -5 l-3 1', '#c17070', 2)
      oval(2, 10, 7, 1.7, '#fffdf2')
    }
    c.restore()
  }

  const ash = 0xe4ccbb, flax = 0xecd6c3, fawn = 0xcbaea3
  const ribbon = 0x312c40
  function bead (f, color, x, y, z, w, h, d, a = 0, b = 0, r = 0, n = 10) {
    f.add(new THREE.SphereGeometry(1, n, Math.ceil(n * .65)), color, x,y,z,a,b,r, { scale: [w,h,d] })
  }

  function hairColor (base, y, s, t, light) {
    const band = bell((y - 221 + 4 * sin(s * 4 + light)) / 19)
    const root = step(260, 304, y)
    const edge = abs(s) ** 7
    const color = tint(base, 0xd89f9e, .34 * step(130, -190, y) + .12 * t)
    color.lerp(new THREE.Color(0x714054), .26 * root + edge * (.73 + .11 * s))
    return color.lerp(new THREE.Color(0xfff7df), (.80 * band + .095 * (1 - abs(s))) * (1 - .65 * edge))
  }
  // Each control section specifies centre, half-width and the angle its edge
  // makes with X. The ridge follows the path normal, even across the crown.
  function lock (f, base, path, k = 1, depth = .26, rows = 22) {
    fabric(f, 6, rows, false, (u, t) => {
      const [x,y,z,r,a] = spline(path, t)
      const s = [-1, -.9, -.48, -.12, .39, .90, 1][Math.round(6 * u)], w = Math.max(.04, r)
      const next = spline(path, t + .002), last = spline(path, t - .002)
      const dy = next[1] - last[1]
      const side = (next[0] - last[0]) * sin(a) - (next[2] - last[2]) * cos(a)
      const bump = w * depth * (1 - abs(s) ** 1.6) / (Math.hypot(side, dy) || 1)
      return [
        k * (x + w * s * cos(a) - sin(a) * dy * bump),
        y + side * bump, z + w * s * sin(a) + cos(a) * dy * bump,
        hairColor(base, y, s, t, a + k)
      ]
    })
  }

  function crown (f, hat) {
    // One continuous shell. Each sector runs from a shared valley to
    // the next, with its own tip height, parting and colour.
    const sectors = [
      [-.81,137,122,.29,ash], [-.45,149,117,.42,flax],
      [-.14,148,78,.69,flax], [.23,149,115,.63,ash],
      [.44,143,120,.34,ash]
    ]
    for (const k of sides) {
      const side = [[.81,137,41,.25,flax],[1.12,54,14,.38,ash],[1.5,37,10,.32,fawn]]
      for (let j = 0; j < 6; j++) {
        const a = 1.86 + (PI - 1.86) * j / 6
        side.push([a,88 + 6 * sin(j * 2),73 + 5 * sin(j),.5,
          tint(ash, fawn, .3 + .25 * sin(13 * j + .4))])
      }
      if (k > 0) sectors.push(...side)
      else {
        const mirrored = side.map(([, ,tip,p,base], j) => {
          const [a,h] = side[j + 1] || [PI,88]
          return [-a,h,tip,1 - p,base]
        })
        sectors.unshift(...mirrored.reverse())
      }
    }
    const n = sectors.length, around = 12, dome = 22, rows = dome + 12
    // Return along the underside after rounding the hem. Both layers
    // meet at the same rim, so even a grazing view sees solid ends.
    fabric(f, n * around, 2 * rows + 2, true, (u, t, row) => {
      const index = Math.round(u * n * around), j = Math.floor(index / around)
      const [a,h,tip,p,base] = sectors[j]
      const [b,end] = sectors[j + 1] || [PI,88]
      const v = index % around / around
      const s = 2 * v - 1
      const angle = mix(a,b,s < 0 ? p * (1 + s) : p + (1 - p) * s)
      const hem = mix(tip,s < 0 ? h : end,abs(s) ** 1.32)
      const i = Math.min(row,2 * rows + 2 - row)
      const lower = clamp((i - dome) / (rows - dome))
      const arc = Math.min(i / dome,1) * PI / 2
      const inset = row <= rows ? 0 : row === rows + 1 ? 1.8 : 3.6
      const y = 150 + (151 - inset) * cos(arc) + (hem - 150) * lower -
        (i > rows ? 1.5 : 0)
      const front = step(1.6,.55,abs(angle))
      const cheek = step(91,5,y)
      const sweep = step(2.25,1.05,abs(angle))
      const theta = angle + .22 * (1 - sin(arc)) ** 2 +
        .065 * sin(3 * angle + .5) * step(115,205,y) -
        Math.sign(angle) * .35 * cheek * sweep - .09 * step(156,78,y) * front
      const relief = step(297,194,y) * (1 - .7 * front * step(148,85,y))
      const ridge = (1 - s * s) * relief * (5 - 3 * front)
      const r = sin(arc)
      const x = (125 + ridge - inset - (21 + 10 * sweep) * cheek) * r * sin(theta) + 7 * (1 - r) ** 2
      const temple = step(.36,.8,abs(angle)) * sweep * step(169,88,y)
      const z = 6 - temple * (6 + 7 * bell((y - 60) / 17)) * step(28,54,y) - (135 - 11 * front + ridge - inset - (4 + 3.4 * front) * step(137,78,y)
        - 26 * cheek) * r * cos(theta) - 7 * cheek * sweep
      return [x,y,z,hairColor(base,y,s,Math.min(i / rows,1),angle)]
    })
    if (!hat) lock(f, ash, [[7,296,1,3,0],[-12,314,3,3,0],[-12,343,7,3,0],[4,367,6,2,0],[42,385,0,0,0]], 1,.65)
  }

  function ties (f, k) {
    bead(f, ribbon, k * 131, 205, 9, 13, 12, 16)
    for (const dir of sides) {
      fabric(f, 5, 9, false, (u,t) => {
        const p = 2 * u - 1, w = mix(4, 13, t)
        const x = 131 + 41 * t - 10 * t * t - dir * p * w * t * .55
        const y = 205 + dir * (4 + 6 * t + 16 * t * t) + p * w * .76
        const z = 4 + (dir > 0 ? 14 : -20) * t - w * p * dir - 4 * sin(u * PI)
        return [k*x,y,z,tint(ribbon,0x655c77,.48 * sin(PI*u))]
      })
    }
  }

  // Attach the free lengths near their roots so the existing swing joints
  // can move independently of the bangs. Keep a second row inside the mantle.
  function lengths (f, k, layer) {
    if (layer === 2) {
      for (let j = 0; j < 3; j++) {
        const d = j * 14, w = [13,10,4][j]
        lock(f, [flax,ash,fawn][j], [
          [126,209,10,6,1],[143 + d*.25,168,14+d,w,.95],[151+d*.4,79,20+d,w,.84],
          [165+d,-12,37+d,w*.89,.57],[209+d,-112,58+d,w,.35],
          [225+d,-234,86+d,w*.95,-.3],[196+d,-320,134+d,w*.77,-.73],
          [170+d*1.7,-399-2*d+13*k,161+d,w*.56,-.52],[143+d*2.4,-462-2*d+26*k,167+d,0,-.1]
        ], k, .53, 32)
      }
      return
    }
    const inner = layer === 0
    for (let j = 0; j < 5; j++) {
      const a = (j + (inner ? .85 : .46)) * .312
      const x = sin(a), z = cos(a), slope = PI - a
      const phase = sin(j * 4 + k + 2 * layer)
      const w = (inner ? 34 : 27) + 4 * phase
      const d = inner ? -22 : 4, b = inner ? -14 : 6
      const drop = 608 - 95*x + 73*phase + 28*layer
      const offset = 9 * sin(j * 17 + k * .6)
      lock(f, inner ? [0xb5928b,0xc4a098,0xd6b6a5][j%3] : [ash,flax,fawn,ash,flax][j], [
        [56*x,267,8+63*z,4,slope],[96*x,238,8+108*z,w*.69,slope],
        [(121+b)*x,175,11+(130+d)*z,w*.94,slope],
        [(128+b)*x,81,16+(134+d)*z,w,slope],
        [(128+b)*x+4*phase,-11,66+(99+d)*z,w*1.08,slope+.16],
        [(137+b)*x+offset,-132,102+(73+d)*z,w,2.99-.73*a],
        [(165+b)*x+offset,-258,123+(78+d)*z,w*.95,3.18-.52*a],
        [(175+b)*x+18*phase,-drop*.68,148+(69+d)*z,w*.91,3.24-.39*a],
        [(163+b)*x-1.3*offset,-drop*.86,162+(58+d)*z+17*phase,w*.63,3.22-.2*a],
        [146*x+52*phase-offset,-drop,183+(47+d)*z+31*phase,0,2.78-.46*a]
      ], k, inner ? .42 : .32, 34)
    }
    if (!inner) {
      lock(f, flax, [[15,276,51,2,2.8],[66,228,110,7,2.43],[90,147,116,9,2.51],
        [83,35,143,10,2.52],[71,-90,188,8,2.71],[78,-203,213,7,2.81],
        [118,-342,216,5,2.95],[118,-453,225,3,3.23],[83,-571,249,0,3.26]],k,.28,34)
      lock(f, ash, [[99,234,57,3,1.7],[124,157,54,15,1.81],[132,52,70,11,1.85],
        [142,-46,104,8,1.95],[171,-154,152,8,2.27],[183,-281,179,7,2.7],
        [201,-418,163,5,3.05],[170,-528,180,0,3.37]],k,.39,30)
    }
  }

  // The kit collects coloured geometry before the doll adds each joint.
  // Hook the resulting mesh, preserving its own local matrix update.
  function motion (f, animate) {
    const build = f.group
    f.group = function () {
      const group = build.call(this), mesh = group.children[0]
      const update = mesh.updateMatrix
      mesh.updateMatrix = function () {
        if (group.parent && group.visible) animate(group, this)
        update.call(this)
      }
      return group
    }
  }
  const swing = []
  for (const k of sides) {
    for (let layer = 0; layer < 3; layer++) {
      const x = k * (layer === 2 ? .131 : .074)
      const y = layer === 2 ? .199 : .149, z = layer === 2 ? .009 : .092
      swing.push({
        on: 'head', at: [x,y,z],
        draw (f) {
          f.at(-x,-.006-y,-z,0,.001, () => lengths(f,k,layer))
          let seat = 0, rest
          motion(f, (joint, mesh) => {
            const head = joint.parent, root = head.parent.parent
            const low = -root.position.y
            const pose = low > .61 ? 2 : low > .44 ? 1 : 0
            if (pose !== seat) {
              seat = pose
              const p = mesh.geometry.attributes.position
              if (!rest) rest = p.array.slice()
              for (let i = 0; i < rest.length; i += 3) {
                const length = -rest[i+1] - y
                const floor = pose === 2 ? Math.max(0,length-.535) : 0
                p.array[i+1] = rest[i+1] + floor*.89
                p.array[i+2] = rest[i+2] + floor*.89 + (pose === 1 ? .169 * step(.09,.47,length) : 0)
              }
              p.needsUpdate = true
            }
            const stride = Math.max(0, joint.rotation.x + .6 * head.rotation.x - .03)
            mesh.rotation.x = -1.39 * stride - .28 * head.rotation.x
            if (root.rotation.x > 1.4) {
              mesh.rotation.x += .14
              mesh.rotation.z = k * .13
            } else {
              mesh.rotation.z = 0
            }
          })
        }
      })
    }
  }

  const milk = 0xfffcf5, pearl = 0xe9ebf1, ice = 0xbecfe0, ocean = 0x26799a
  const red = 0xd94959, gold = 0xf7c76a, leather = 0x644047, sole = 0x392834
  const navy = 0x284265, sky = 0x88c9ec, cloud = 0xafdcf5, coral = 0xf17276
  const colors = { sailor: milk, sundress: sky, pajamas: cloud, swimsuit: navy, yukata: milk }

  // Pattern rings, top to bottom: height, half width/depth, offset Z, X,
  // fold depth and optional local colour. All joints use the same scale.
  function loft (f, color, sections, count = 20, folds = 6) {
    fabric(f, count, sections.length - 1, true, (u,t,j) => {
      const [y,w,d = w,z = 0,x = 0,r = 0,col = color] = sections[j]
      const a = u * tau
      const h = r * cos(folds * a + .62 * sin(3 * a) + t)
      return [x + (w + h) * sin(a), y, z - (d + h) * cos(a),
        r ? tint(col, color === milk ? 0x405c79 : 0x66678a,
          (color === milk ? .42 : .15) * step(.35,-.97,h/r)) : col]
    })
  }
  function band (f, color, y, length, w, d = w, x = 0, z = 0, slope = 0) {
    loft(f,color,[[y,w,d,z,x],[y-length,w+slope,d+slope,z,x]],24)
  }
  function button (f, x, y, z, r = 9) {
    bead(f,0x935840,x,y,z,r,r,4)
    bead(f,[0xb07636,0xffdf82],x,y+1,z-3,r*.85,r*.86,4)
    bead(f,0xfff8c4,x+2,y+r*.41,z-6,r*.3,r*.21,1,0,0,.6,6)
  }
  // people.js lowers the root by the scaled hip height minus the seat height.
  const seatHeight = root => root.position.y + size.hip*root.scale.y
  function hand (f, k, longSleeve) {
    const dx = k * 9
    loft(f,skin,[[longSleeve ? -172 : -202,16,19,0,dx],[-218,15,18,0,dx],[-237,15,25,-2,dx],
      [-252,12,27,-1,dx],[-262,9,24,0,dx],[-267,0,0,0,dx]],14)
    for (let i = 0; i < 4; i++) {
      const z = i*12-18, l = [41,46,42,33][i], tip = z*1.63
      loft(f,skin,[[-252,7,6.7,z,dx],[-265,6.6,6.2,z*1.14,dx],
        [-254-l*.65,5.7,5.4,z*1.4,dx-k*3],[-253-l,4.7,4.6,tip,dx-k*9],
        [-257-l,0,0,tip,dx-k*11]],8)
    }
    loft(f,skin,[[-224,4,5,-12,dx],[-236,10,9,-20,dx-k*4],[-249,8,8,-31,dx-k*10],
      [-261,6,6,-37,dx-k*15],[-265,0,0,-37,dx-k*17]],10)
  }
  function upper (f, k, dress) {
    const color = colors[dress]
    const sleeve = [[39,0,0,0,-k*12],[34,25,26,0,-k*9],[23,39,42,0,-k*5],[5,44,47],[-23,45,48,0,0,2]]
    if (dress === 'sailor') {
      loft(f,color,[[41,0,0,0,-k*10],[34,23,28,0,-k*12],[18,36,40,0,-k*13],
        [-7,41,45,0,-k*13,2],[-48,42,46,0,-k*8,3],[-107,44,48,2,-k*3,4],
        [-177,48,51,5,k*4,5],[-231,52,55,2,k*9,4],[-253,51,54,0,k*10,2],
        [-268,39,39,0,k*10],[-282,0,0,0,k*10]],32,4)
    } else {
      otherSleeve(f,k,dress,sleeve)
    }
  }
  function lower (f, k, dress) {
    if (dress === 'sailor') {
      loft(f,milk,[[32,0,0,0,k*10],[18,44,46,0,k*10],[0,51,54,0,k*10,3],
        [-44,55,58,3,k*11,5],[-94,62,64,3,k*15,6],[-133,70,70,1,k*21,4],
        [-162,76,74,0,k*26,2],[-180,68,68,0,k*28]],32,4)
      // Bias cut, with the pale stripe woven into the turned edge.
      const cuff = [[-143,65,ocean],[-147,84,ocean],[-166,85,ocean],
        [-207,91,0x17597a],[-208,91,milk],[-214,92,milk],[-215,92,ocean],
        [-222,92,0x194860],[-223,86,0x194860],[-204,59,0x194860],[-195,0,0x194860]]
      fabric(f,28,cuff.length-1,true,(u,t,j) => {
        const [y,r,col] = cuff[j], x = r*sin(tau*u)
        return [k*(26+9*t)+x,y+k*x*.19,-r*.95*cos(tau*u),col]
      })
    } else {
      otherFore(f,k,dress)
    }
    // Leave the seat edge clear when both hands rest beside the lap.
    motion(f, (joint,mesh) => {
      const arm = joint.parent.parent, root = arm.parent.parent
      const seated = abs(seatHeight(root)-.235) < .02
      const resting = arm.rotation.x < .4 && joint.parent.rotation.x < .44
      const free = !seated && k < 0 ? step(.42,0,abs(arm.rotation.x)) : 0
      mesh.rotation.x = seated && resting ? .29 : .09 * free
      mesh.rotation.z = -.055 * free
    })
    const loose = dress === 'sailor'
    const wrist = loose ? k*.52 : k*.14
    f.turn(0,-211,0,k > 0 ? .15 : -.04,k*(loose ? .94 : .56),wrist, () => {
      f.at(0,211,0, () => hand(f,k,dress === 'sailor' || dress === 'yukata'))
    })
  }

  function thigh (f, k, dress, color = skin) {
    if (dress === 'pajamas') return trousers(f,k,true)
    loft(f,color,[[35,0],[16,51,61],[-8,62,69],[-64,65,72,-4],[-124,63,68,-6,-3*k],
      [-202,54,59,-7,-5*k],[-286,45,47,-5,-8*k],[-337,39,41,-6,-10*k],
      [-361,38,40,-8,-10*k],[-382,32,33,-7,-10*k],[-398,0,0,-6,-10*k]])
  }
  function shin (f, k, dress, color = skin, shoe = footwear) {
    if (dress === 'pajamas') {
      trousers(f,k,false)
    } else {
      const delta = k > 0 ? -10 : 13, x = -k*10
      loft(f,color,[[32,0,0,0,x],[18,32,34,-3,x],[0,36,39,-7,x],
        [-23,33,36,-4,x],[-55,32,37,2,x],[-99,37,43,9,x*.78],[-139,39,46,13,x*.52],
        [-177,36,42,12,0],[-229,28,33,8,delta*.28],[-278,21,25,5,delta*.65],
        [-323,18,22,3,delta],[-352,20,23,1,delta],[-377,23,26,0,delta],[-397,0,0,0,delta]])
      if (dress === 'sailor' || dress === 'sundress') {
        loft(f,milk,[[-257,25,29,6,delta*.5],[-260,27,31,6,delta*.5],
          [-270,26,30,5,delta*.6,0,pearl],[-295,23,27,4,delta*.8],
          [-325,21,25,3,delta],[-353,22,26,1,delta],[-386,26,29,1,delta]])
      }
    }
    f.at(k > 0 ? -10 : 13,-424,0,k > 0 ? .045 : -.37, () => shoe(f, dress))
    // One foot takes a small step out. The offset fades to zero at the knee,
    // keeping the socks, shoe soles and trouser cuffs aligned through a stride.
    const offset = k < 0 ? [-.052,.038] : [.001,-.012]
    motion(f, (joint,mesh) => {
      const leg = joint.parent.parent, root = leg.parent
      // When seated on the ground the feet rest on their heels. Picking
      // something up lowers the hip while the rig keeps the knees straight.
      mesh.rotation.x = seatHeight(root) < .16 ? (k < 0 ? .191 : .115) : 0
      const bend = root.rotation.x
      const grounded = bend < 0 && abs(bend+leg.rotation.x) < .001
      mesh.scale.y = grounded ? 1 - size.hip*(1-cos(bend))/size.knee : 1
    })
    for (const g of f.parts.body) {
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) {
        const t = step(0,.39,-p.getY(i))
        p.setX(i,p.getX(i)+offset[0]*t)
        p.setZ(i,p.getZ(i)+offset[1]*t)
      }
    }
  }
  function footwear (f, dress) {
    if (dress !== 'sailor' && dress !== 'sundress') return summerFoot(f,dress)
    const hide = dress === 'sailor' ? leather : 0xae6246
    // A single continuous shoe, rounded over the instep and toe.
    loft(f,hide,[[70,21,25,1],[70,29,33,1],[66,32,36,1],[57,33,43,-5],
      [48,34,58,-19],[41,35,75,-36],[35,36,83,-43],[27,37,86,-46],
      [17,37,87,-46,0,0,0x482e36],[15,37,87,-46,0,0,sole],
      [6,36,85,-46,0,0,sole],[2,32,79,-45,0,0,sole],[2,0,0,-45,0,0,sole]],28)
    bead(f,gold,0,49,-75,8,3,5,-.37)
  }

  function neck (f,narrow) {
    // short, a little wider where it runs out into the shoulders
    loft(f, skin, [[512,31,33,-1],[478,narrow ? 30 : 33,narrow ? 31 : 33,-2,0,0,0xf6cdb9],[462,narrow ? 31 : 36,narrow ? 32 : 36,-3,0,0,0xffe6d6],[449,narrow ? 37 : 46,41,-3],
      [434,64,49],[416,80,53],[391,87,56],[375,0]],24)
  }
  function bodice (f,dress) {
    neck(f,dress === 'sailor')
    if (dress === 'sailor') {
      // The final row shares its coordinates and fold phase with the skirt.
      const coat = [[442,42,42,0,0],[433,80,57,0,0],[414,115,69,0,0],[392,128,77,0,0],
        [358,125,87,-3,3],[308,122,94,-5,5],[255,126,96,-5,6],
        [207,134,99,-3,7],[157,141,106,0,8]]
      fabric(f,80,12,true,(u,v) => {
        const [y,w,d,z,amp] = spline(coat,v)
        const a = u*tau, fold = coatFold(a,(157-y)/476), r = fold*amp
        const color = coatShade(milk,fold,(157-y)/476)
        return [(w+r)*sin(a),y,z-(d+r)*cos(a),color]
      })
      collar(f,false)
      button(f,0,173,-116)
      fabric(f,1,8,false,(u,t) => [3*(u-.5),mix(291,156,t),-106-10*t,ice])
    } else {
      otherTop(f, dress)
    }
  }
  // A sailor collar is a single strip around the neck. Its inner and outer
  // edges go through the front V, the slope of the shoulder, then the back flap.
  function collar (f, swim, cloth = swim ? milk : ocean) {
    const line = swim ? ocean : milk
    const outer = [[0,316,-107],[48,333,-98],[96,362,-84],[138,400,-58],
      [155,427,1],[148,400,63],[131,353,79],[115,327,97],[54,326,101],[0,326,103]]
    const inner = [[0,342,-99],[16,368,-93],[30,397,-80],[39,426,-61],
      [41,451,-1],[37,449,24],[32,447,32],[24,447,38],[12,448,42],[0,448,44]]
    if (!swim) for (const p of outer) { p[0] *= .89; p[1] -= 10 * (p[0]/138)**2 }
    for (const k of sides) {
      function strip (a,b,tone,lift) {
        fabric(f,36,5,false,(u,t) => {
          const v = mix(a,b,t)
          const p = spline(inner,u), q = spline(outer,u)
          const h = lift + 6 * sin(v * PI) + 3 * bell((u-.44)/.14)
          return [k * mix(p[0],q[0],v),mix(p[1],q[1],v)+h,
            mix(p[2],q[2],v) + (h+2)*Math.tanh(12*u-5.3),tone]
        })
      }
      strip(0,1,cloth,1)
      strip(.73,.81,line,3)
      strip(.965,1,swim ? ice : 0x235775,2)
      fabric(f,20,3,false,(u,t) => {
        const [x,y,z] = spline(outer, u*.39)
        return [k*x,y-25*(1-u)*t+3,z+3,tint(red,0x9a294a,t*.66)]
      })
    }
    // A folded knot and short, slightly offset silk tails.
    loft(f,red,[[309,15,7,-115],[281,11,7,-116],[254,16,8,-118,1],
      [210,27,8,-122,6,3],[201,21,5,-123,6,1,0xaa3046],[198,0,0,-123,7]],16,3)
    loft(f,red,[[320,12,10,-115],[316,19,13,-117],[308,19,15,-117],
      [289,13,12,-118],[285,10,9,-118,0,0,0x992e47]],16)
  }

  const pleat = (a,t) => .65*cos(10*a + .6*sin(3*a) + .86*t) + .35*cos(15*a - t)
  // Long gathers diverge below the collar. Keep the placket on a ridge.
  function coatFold (a,t) {
    const b = a + .10*sin(3*a + .5)*t + .05*sin(2*a) + .06*sin(4*a+.8)*sin(4*t)
    return .72*cos(8*b) + .28*cos(13*b + .6*sin(a))
  }
  function coatShade (base,fold,t) {
    const trough = step(-.18,-.86,fold)
    return tint(base,0x344e73,step(-.57,-.32,t) *
      (.39*trough*(1-.58*step(.42,1,t)) + .24*step(.52,1,t) + .1*step(.1,-.35,t)))
  }
  const seated = [
    // width, front height/depth, back height/depth
    [141,157,-106,157,106],[150,123,-123,83,115],
    [161,91,-160,13,118],[176,79,-210,-53,104],
    [187,73,-278,-90,70],[193,56,-342,-104,12],
    [195,36,-390,-111,-70],[195,-9,-427,-118,-152],
    [192,-66,-448,-125,-219],[192,-134,-449,-126,-279]
  ]
  const floorSit = [
    [141,157,-106,157,106],[150,134,-118,83,114],
    [158,108,-149,5,117],[169,89,-205,-65,90],
    [176,76,-249,-99,6],[181,66,-305,-103,-90],
    [187,54,-356,-104,-196],[189,44,-401,-104,-296],
    [188,35,-433,-103,-365],[188,27,-461,-103,-426]
  ]
  // A custom cut supplies dimensions, fold profile and a surface painter.
  // Keep the seated and standing projections common to all the skirts.
  function drape (f,dress,lap,floor = false) {
    const cut = typeof dress === 'object' ? dress : null
    const color = cut ? cut.color : colors[dress], kimono = dress === 'yukata'
    const drop = cut ? cut.drop : 0
    const sailor = dress === 'sailor', swim = dress === 'swimsuit', summer = dress === 'sundress'
    const length = cut ? cut.length : sailor ? 476 : summer ? 520 : swim ? 504 : 670
    const flare = cut ? cut.flare : sailor ? 126 : summer ? 153 : swim ? 136 : 39
    function cloth (u,t,out = 0,ink = color) {
      const a = u*tau, c = cos(a), s = sin(a)
      const fold = cut ? cut.fold(a,t) : sailor ? coatFold(a,t) : pleat(a,t)
      const amp = cut ? cut.amp*t : (sailor ? 8 : 3) + t * (summer || swim ? 17 : 7)
      const hue = sailor ? coatShade(ink,fold,t) : tint(ink,0x685584, .22*step(.6,-.95,fold) + .095*step(.76,1,t))
      if (lap) {
        const [w,fy,fz,by,bz] = spline(floor ? floorSit : seated,t)
        const h = c * (1 + (floor ? .47 : .36)*s*s*step(.08,.5,t))
        const extra = (kimono ? 155 : drop)*step(.76,1,t)
        const r = fold*amp*(1-.46*t) + out - (kimono ? 12*(1-step(.06,.17,t)) : 0)
        return [(w+r)*s, mix(by,fy,.5+.5*h)+r*c*sin(t*PI) - (floor ? 0 : extra),
          mix(bz,fz,.5+.5*h)-r*c*cos(t*1.43) - (floor ? extra : 0), hue]
      }
      const relief = sailor ? 1 - .68*s*s*step(.58,1,t) : 1
      const r = fold * amp * relief + out - (kimono ? 10*(1-step(.05,.18,t)) : 0)
      const w = 141 + flare * (sailor ? .59*t+.41*t*t : .48*t+.52*t*t)
      const d = 106 + (sailor ? 84 : .72*flare+12)*t
      const hem = sailor ? 38*s*s + 9*bell(s/.15)*Math.max(0,c) : 0
      return [(w+r)*s+5*t*t, 157-length*t+t*t*(4*sin(5*a)+5*c+hem), -(d+r)*c+6*t, hue]
    }
    if (cut) cut.surface(f,cloth,lap)
    else fabric(f,80,18,true,(u,t) => cloth(u,t))
    function border (start,end,depth,ink) {
      fabric(f,80,2,true,(u,t) => cloth(u,mix(start,end,t),depth,ink))
    }
    if (!cut) border(.983,1,1.8,sailor ? pearl : milk)
    // Turn the hem under and close the underside in one continuous panel.
    fabric(f,80,3,true,(u,t) => {
      const [x,y,z] = cloth(u,1)
      const r = [1,.976,.83,0][Math.round(t*3)]
      const midY = floor ? -43 : lap ? (kimono ? -235 : -81-drop) : 207-length
      const midZ = floor ? (kimono ? -563 : -406-drop) : lap ? -365 : 0
      return [r*x, mix(midY,y+8*t,r),mix(midZ,z,r),tint(color,sailor ? 0x405777 : 0x594656,.14 + .59*t)]
    })
    if (sailor) {
      fabric(f,2,32,false,(u,t) => {
        const [x,y,z] = cloth(0,t,2)
        return [x+3*(u-.5),y+2,z-1,ice]
      })
      for (const t of [.24,.56,.86]) {
        const [x,y,z] = cloth(0,t,4)
        button(f,x,y+(lap ? 5 : 0),z)
      }
    } else if (!cut) {
      accents(f,dress,lap,cloth,border)
    }
    if (!lap) followSkirt(f, length, flare, kimono)
  }

  // Use the same topology for both seated poses. Cache only the alternate
  // vertex attributes, and switch them only when the hip changes level.
  function lapPanel (f,dress) {
    const stack = f.parts.body
    drape(f,dress,true,true)
    const extended = stack.splice(0)
    drape(f,dress,true)
    let onFloor = false
    motion(f, (joint,mesh) => {
      const floor = seatHeight(joint.parent.parent) < .16
      if (floor === onFloor) return
      onFloor = floor
      for (const key of ['position','normal']) {
        const attr = mesh.geometry.attributes[key]
        const source = floor ? extended : stack
        let offset = 0
        for (const g of source) {
          const data = g.attributes[key].array
          attr.array.set(data,offset)
          offset += data.length
        }
        attr.needsUpdate = true
      }
    })
  }
  // Both thighs share one hem. The hem lifts and gains depth with the stride.
  function followSkirt (f, length, flare, kimono) {
    let rest, last = 0
    motion(f, (joint,mesh) => {
      const root = joint.parent.parent
      const stride = Math.max(...root.children.map(l => l.position.x ? abs(l.rotation.x) : 0))
      const amount = clamp((stride-.18)/.78)
      if (last === amount) return
      last = amount
      const lift = (1-cos(stride)) * amount
      const reach = sin(stride) * amount * (kimono ? 1.44 : 1)
      const p = mesh.geometry.attributes.position
      if (!rest) rest = p.array.slice()
      for (let i = 0; i < rest.length; i += 3) {
        const y = rest[i+1], z = rest[i+2]
        const t = clamp((.157-y)*1000/length)
        const depth = .106 + (.00072*flare+.012)*t
        const rise = Math.max(0,-y) * lift
        const spread = Math.max(0,.13-y) * reach
        p.array[i+1] = y + rise
        p.array[i+2] = z * (1 + spread / depth)
      }
      p.needsUpdate = true
    })
  }

  // A rosette, tied cloth loops, and the brim of the summer hat.
  function bow (f,color,x,y,z,w) {
    f.at(x,y,z,0,w, () => {
      for (const k of sides) {
        bead(f,color,.5*k,0,0,.52,.35,.17,0,0,.2*k)
        bead(f,tint(color,0x753748,.24),.42*k,-.03,-.12,.33,.083,.05,0,0,.2*k,8)
        bead(f,color,.36*k,-.4,.03,.19,.52,.1,0,0,.53*k,8)
      }
      bead(f,color,0,0,-.15,.215,.22,.16)
    })
  }
  function daisy (f,x,y,z,r) {
    for (let i=0; i<6; i++) {
      const a = i*PI/3
      bead(f,milk,x+.61*r*sin(a),y+.61*r*cos(a),z,.285*r,.45*r,.14*r,0,0,-a,7)
    }
    bead(f,gold,x,y,z-.14*r,.33*r,.33*r,.19*r,0,0,0,8)
  }
  function strawHat (f) {
    const wheat = 0xf4ce8b, straw = 0xe7ae60
    loft(f,wheat,[[335,0],[332,61,64],[322,96,99],[301,124,125],[283,135,137],
      [252,143,148],[234,148,151]],40)
    band(f,ocean,261,28,144,148,0,0,6)
    band(f,sky,242,3,150,154)
    fabric(f,56,10,true,(u,t,j) => {
      const a=tau*u, r=135+97*t
      const y=240-27*t+12*t*t*sin(3*a+.4)+6*t*t*cos(a)
      return [r*sin(a),y,-(r+9)*cos(a),j===10 ? straw : tint(wheat,straw,j%2*.32)]
    })
    f.at(-117,247,-102,.76, () => {
      bow(f,ocean,0,0,0,44)
      daisy(f,0,0,-9,18)
    })
  }

  // Embroidery is built right on the host surface. The polar radius can
  // follow a five-point star or the flared lobes of a morning glory.
  function motif (f,point,flower,blue = 0x6385dd) {
    fabric(f,flower ? 20 : 10,flower ? 3 : 1,true,(u,t,j) => {
      const a = u*tau
      const w = t * (flower ? .94+.06*cos(5*a) : .72+.28*cos(5*a))
      const p = point(w*sin(a),w*cos(a))
      const color = flower
        ? [gold,milk,tint(blue,milk,.36+.35*cos(5*a)),blue][j]
        : 0xffdd73
      return [...p,color]
    })
  }
  function print (f,flower,x,y,z,width,depth,r,a,blue) {
    motif(f,(h,v) => {
      const u = a+h*r/width
      return [x+(width+3)*sin(u),y+r*v,z-(depth+3)*cos(u)]
    },flower,blue)
  }
  function otherTop (f,dress) {
    const pj = dress === 'pajamas', swim = dress === 'swimsuit'
    const color = colors[dress]
    loft(f,color,[[442,43,44],[433,78,58],[418,121,70],[395,139,78],
      [352,138,86,-3],[308,132,94,-4],[248,124,93,-3],[201,128,97],
      [164,138,105],[135,143,107]],36)
    if (swim) {
      collar(f,true)
      band(f,milk,187,8,138,106,0,0,2)
      band(f,red,171,11,142,109,0,0,2)
    } else if (pj || dress === 'sundress') {
      // Rounded Peter Pan collar and contrasting piping at the placket.
      for (const k of sides) {
        fabric(f,22,6,false,(u,t) => {
          const inner = spline([[0,407,-80],[23,420,-72],[39,441,-48],[44,450,0],
            [35,451,32],[15,449,46],[0,448,46]],u)
          const edge = spline([[3,349,-98],[44,339,-98],[95,362,-77],[119,424,0],
            [99,387,68],[47,379,87],[0,389,92]],u)
          const lift = 8*sin(PI*t)
          return [k*mix(inner[0],edge[0],t),mix(inner[1],edge[1],t)+lift,
            mix(inner[2],edge[2],t)+(3+lift)*Math.tanh(12*u-6),tint(milk,ice,t*.3)]
        })
      }
      if (pj) {
        loft(f,color,[[155,140,105],[90,145,112],[20,149,118],[-63,153,122]],
          30)
        band(f,milk,-48,10,154,124)
        for (const h of [310,243,176,109,42,-25]) bead(f,milk,0,h,-100-(310-h)*.076,7,7,4)
        for (let j=0; j<6; j++) {
          for (let i=0; i<8; i++) {
            print(f,false,0,304-62*j,0,[132,124,132,141,146,149][j],
              [99,96,101,109,115,119][j],11,.31+.785*i+.18*(j%2))
          }
        }
      } else {
        bow(f,ocean,0,343,-98,40)
        band(f,milk,187,37,136,104,0,0,11)
        f.at(0,174,113,PI, () => bow(f,milk,0,0,0,84))
        for (const h of [286,242]) button(f,0,h,-98,6)
      }
    } else {
      // Left front over right, with a narrow indigo facing.
      for (const k of sides) {
        fabric(f,6,22,false,(u,t) => {
          const [x,y,z] = spline([[34,449,-44],[30,404,-81],[0,337,-96],
            [-41,270,-96],[-79,211,-85]],t)
          return [k*(x+29*(u-.5)),y,z-4*k-5, u===0 || u===1 ? ocean : 0xaccfe9]
        })
      }
      for (const [a,h,b] of [[-.8,365,0x6c6dd2],[.86,305,0x559ad9],[2.3,367,0x386ac1],[3.4,295,0x7674d4]]) {
        print(f,true,0,h,-2,136,94,23,a,b)
      }
      loft(f,coral,[[235,126,96],[232,139,107],[207,140,108],[158,147,114],[123,151,116],
        [117,151,116,0,0,0,red]],32)
      band(f,0xffcf82,186,12,147,115)
      daisy(f,0,180,-118,17)
      f.at(0,190,130,PI, () => bow(f,coral,0,0,0,93))
    }
  }

  function otherSleeve (f,k,dress,start) {
    const color=colors[dress]
    if (dress === 'pajamas' || dress === 'yukata') {
      const yukata = dress === 'yukata'
      loft(f,color,start.concat(yukata
        ? [[-67,49,62,7,k*4,3],[-152,58,86,24,k*8,3],[-236,61,95,33,k*13,2],[-262,59,92,33,k*13]]
        : [[-83,44,46],[-173,43,46,3,k*4],[-232,44,46,0,k*6],[-264,42,43,0,k*6],[-276,0]]),28)
      if (yukata) {
        print(f,true,k*8,-153,23,59,87,27,.6*k)
        print(f,true,k*12,-218,31,62,95,16,-.14*k,0x8367bf)
        print(f,true,k*11,-195,31,62,95,33,2.65*k)
      } else {
        for (let i=0;i<4;i++) print(f,false,k*3,-53-51*i,2,44,46,11,(i%2 ? .9 : .25)*k)
      }
    } else {
      loft(f,skin,[[-43,34,38],[-100,34,36],[-161,30,33,5,k*4],
        [-219,26,28,5,k*7],[-251,25,26,0,k*8],[-268,20,20,0,k*8],[-272,0]])
      if (dress === 'sundress') {
        loft(f,sky,[[39,0],[32,36,38,0,-7*k,2],[12,51,55,0,0,4],[-33,64,62,0,0,5],
          [-70,60,61,0,0,5],[-98,42,44,0,0,3],[-101,34,36]],32,8)
        band(f,milk,-95,19,45,46,0,0,-5)
      } else {
        loft(f,navy,start.concat([[-76,42,45],[-109,41,44],[-110,33,36]]))
        band(f,milk,-82,7,43,46)
        band(f,milk,-98,4,42,45)
      }
    }
  }
  function otherFore (f,k,dress) {
    if (dress === 'pajamas') {
      loft(f,cloud,[[17,41,42,0,k*6],[-35,43,44,0,k*6],[-135,40,43,0,k*7],
        [-191,39,42,0,k*8],[-202,29,33,0,k*8],[-220,23,26,0,k*8]])
      band(f,milk,-200,20,30,32,k*8,0,-3)
      for (let i=0;i<3;i++) print(f,false,k*7,-42-51*i,0,42,43,10,k*(i%2 ? .9 : .25))
    } else if (dress === 'yukata') {
      loft(f,milk,[[24,56,87,31,k*13],[0,62,95,33,k*13],[-68,67,101,34,k*13,3],
        [-154,73,108,37,k*15,3],[-197,76,114,39,k*15],[-202,76,114,39,k*15,0,ocean],
        [-200,70,108,39,k*15,0,ice],[-185,0,0,0,k*15,0,ice]],28)
      band(f,0x8bbde0,-179,11,77,114,k*15,39,1)
      for (let i=0;i<6;i++) print(f,true,k*14,-55-(i%2)*78,36,71,108,21+(i%3)*4,
        k*(i+.13),i%2 ? 0x8a78d3 : 0x518ccf)
    } else {
      loft(f,skin,[[15,19,23,0,k*8],[0,25,26,0,k*8],[-40,28,29,0,k*8],
        [-82,27,28,0,k*9],[-136,22,24,0,k*9],[-182,18,21,0,k*9],[-218,17,20,0,k*9]])
    }
  }
  function trousers (f,k,top) {
    if (top) {
      loft(f,cloud,[[39,58,68],[10,79,86],[-71,78,86],[-187,71,77,0,-k*4],
        [-313,62,69,0,-k*9],[-366,60,64,0,-k*10],[-387,54,54,0,-k*10],[-402,0]])
    } else {
      loft(f,cloud,[[26,54,56,0,-k*10],[-2,60,64,0,-k*10],[-90,62,67,4,-k*7],
        [-230,59,62,4,-k*6],[-311,52,56,2,-k*4],[-330,44,50],[-351,34,36],[-360,0]])
      band(f,milk,-325,23,50,54,0,2,-6)
    }
    for (let i=0;i<5;i++) {
      const r = top ? 79-4*i : 61-i
      for (let j=0;j<4;j++) print(f,false,-k*7,-71-i*56,top ? 0 : 3,r,r+6,12,j*PI/2+(i%2 ? .88 : .16))
    }
  }
  function summerFoot (f,dress) {
    if (dress === 'pajamas') {
      loft(f,0x6daed8,[[75,28,34],[73,42,49],[60,48,66,-13],[44,50,88,-33],
        [20,51,93,-42],[5,50,90,-44,0,0,milk],[2,0]])
      bead(f,0x559acd,0,49,-98,55,43,66)
      bead(f,milk,0,27,-99,54,23,64)
      for (const k of sides) {
        bead(f,0x32679e,k*52,43,-90,18,9,16,0,.48*k,.38*k)
        bead(f,0x24364e,k*28,60,-151,6,7,5)
        bead(f,milk,k*28,63,-155,2.6,2.6,1.8,0,0,0,6)
        bead(f,0x72cbeb,k*9,91,-95,5,16,5,0,0,-k*.67)
      }
    } else {
      const sandal = dress === 'yukata', lift = sandal ? 21 : 0
      loft(f,skin,[[68,23,26],[54,26,33,-3],[40+lift*.5,29,53,-17],
        [lift+24,34,78,-42],[lift+12,34,82,-45],[lift+3,30,77,-47],[lift+2,0]])
      if (sandal) {
        loft(f,0xb8774a,[[23,37,86,-44],[20,38,89,-44],[5,38,89,-44],[2,0]])
        for (const k of sides) bead(f,red,15*k,44,-70,8,9,41,-.24,-k*.46)
      } else {
        for (let i=0;i<4;i++) bead(f,skin,-20+13*i,12,-115+i*2,9,10,20-i*1.6,0,0,0,8)
      }
    }
  }
  function accents (f,dress,lap,cloth,border) {
    if (dress === 'swimsuit') {
      border(.76,.78,3,milk)
      border(.805,.815,3,red)
      // A fluted, white-edged tier running all the way round the skirt.
      fabric(f,96,7,true,(u,t) => {
        const wave = sin(18*tau*u)
        const [x,y,z] = cloth(u,.825+t*.182,3+t*(13+12*wave))
        return [x,y+6*wave*t,z,t>.85 ? pearl : tint(0x3a618c,navy,.5+.5*wave)]
      })
    } else if (dress === 'sundress') {
      border(.886,.899,2,milk)
      border(.918,.95,2,milk)
      for (let i=0;i<24;i++) {
        motif(f,(x,y) => cloth((i+x*.24)/24,.832-.021*y,3).slice(0,3),false)
      }
    } else if (dress === 'yukata') {
      border(.95,.963,2,ocean)
      fabric(f,3,21,false,(u,t) => cloth(.09-.067*t+.008*u,t,3,0xaccdec))
      for (let j=0;j<4;j++) {
        for (let i=0;i<7;i++) {
          const u = (i+.58*j)/7, t = .17+.203*j+.05*sin(i*3.6+j)
          const w = .026+.008*sin(5*i-j)
          motif(f,(x,y) => cloth(u+x*w,t-y*w*(lap?1.29:1.54),4).slice(0,3),
            true,[0x507fcb,0x69addb,0x8375c7][(i+j)%3])
          if ((i+j)%2 === 0) {
            fabric(f,2,5,false,(b,p) => {
              const q = .014*(b-.5)*sin(p*PI)
              const leaf = cloth(u+w*.6+.026*p+q,t+.88*w+.031*p-1.6*q,4)
              return [...leaf.slice(0,3),tint(0x559996,0x8dcec1,b)]
            })
          }
        }
      }
    }
  }

  const local = (draw,name) => (f,k) => f.at(0,0,0,0,.001, () => draw(f,k,name))
  const head = hat => f => f.at(0,-.006,0,0,.001, () => {
    f.at(0,0,0,0,[-1,1,1], () => crown(f, !!hat))
    if (hat) hat(f)
    for (const k of sides) {
      ties(f,k)
      bead(f,skin,107*k,80,-2,12,22,12)
    }
  })
  function outfit (name) {
    const suit = {
      swing,
      head: head(name === 'sundress' && strawHat),
      body: local(f => bodice(f,name)),
      arm: local(upper,name), fore: local(lower,name), leg: local(thigh,name), shin: local(shin,name)
    }
    if (name !== 'pajamas') {
      suit.skirt = local(f => drape(f,name,false))
      suit.lap = local(f => lapPanel(f,name))
    }
    return suit
  }
  const dresses = {}
  for (const name of ['sailor','sundress','pajamas','swimsuit','yukata']) dresses[name] = outfit(name)
  const kit = { sides, tau, step, tint, mix, fabric, loft, band, bead, bow, daisy, button,
    neck, collar, thigh, shin, lower, hand, drape, lapPanel, swing, motion, milk, navy, red, gold, sole,
    head, local }
  return { size, tall: 1.17, skin, skull, face, dresses, spread: .135, kit }
})()
