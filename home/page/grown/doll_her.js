// The grown-up ATRI with her own clothes: a spare, not loaded (user, 2026-12-23). To have her, let index.html load
// grown/doll_her.js, grown/doll_dresses.js and grown/doll_seasons.js, in this order, instead of doll_her.js and doll_seasons.js.
/* global THREE */
'use strict'

// ATRI. Measurements in the patterns below are thousandths of a world unit.
// The face looks down -Z. Y on the head starts at the underside of the chin.
window.DollHer = (() => {
  const { sin, cos, abs, PI, exp } = Math
  const tau = 2 * PI
  const sides = [-1, 1]
  const skin = 0xfff6e9
  const size = {
    hip: .807, knee: .445, shoulder: 1.196, elbow: .926, hand: .28,
    neck: 1.325, side: .133, legs: .071, face: [.1824, .1944, .1104, .0836, .1154, .096]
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

  // Horizontal slices: height, cheek/temple radius, front, back, fullness.
  // The lower rings travel forwards from the ear to round off under the chin.
  const cranium = [
    [285,0,-8,-8,0], [283,22,17,35,0], [274,50,46,63,0],
    [254,80,76,93,.02], [226,100,95,114,.05], [193,110,107,125,.1],
    [159,110,112,128,.16], [133,106,111,126,.18],
    [111,102,106,122,.16], [94,101,105,113,.19],
    [80,99,107,94,.22], [66,92,108,64,.21],
    [52,80,105,31,.17], [39,66,101,1,.13],
    [27,49,98,-29,.08], [17,32,97,-54,.05],
    [12,17,94,-73,.03], [9,0,86,-86,0]
  ]
  function skull () {
    const g = grid(64, 54, true, (u, t) => {
      const [y, w, front, back, fill] = spline(cranium, t)
      const a = u * tau, h = cos(a), x = w * sin(a)
      const r = (front + back) / 2
      let z = back - r * (1 + h)
      if (h > 0 && t > 0 && t < 1) {
        z -= fill * r * h * sin(a) ** 2
        z += 3 * bell((abs(x) - 50) / 34) * bell((y - 106) / 16)
        z -= 4 * bell((abs(x) - 56) / 29) * bell((y - 79) / 18)
        z -= (9 * bell((y - 65) / 7) + 5 * bell((y - 79) / 22)) * bell(x / 10)
        z -= (3 * bell((y - 35) / 4) + 2 * bell((y - 28) / 4)) * bell(x / 21)
      }
      const px = h < 0 ? 120 * Math.sign(x) : x
      const jaw = step(64,15,y) * (1-h) * r * .28
      return [x, y - 6 + jaw, z, null, .5 - px / 240, h < -.5 ? 0 : (y + 5) / 240]
    })
    // Merge the normals at the two poles of the parametric surface.
    for (let i = 0; i < 64; i++) {
      g.attributes.normal.setXYZ(i, 0, 1, 0)
      g.attributes.normal.setXYZ(54 * 64 + i, 0, -1, 0)
    }
    return g.scale(.00076, .00081, .0008)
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
    const ink = '#492339'
    function iris (k) {
      c.save()
      c.translate(-4, -3)
      oval(0, 0, 44, 48, gradient(-50, 54, [[0,'#150e20'],[.6,'#2d0920'],[1,'#5f1028']]))
      oval(0, 0, 39, 44, gradient(-44, 51, [
        [0,'#2a1b32'],[.32,'#551731'],[.56,'#ae1543'],[.8,'#cb2748'],[1,'#ff9186']
      ]))
      fill('M-32 -5 Q0 2 32 -5 Q24 35 0 40 Q-26 33 -32 -5', '#9b325570')
      stroke('M-27 5 Q-26 22 -16 29 M27 5 Q26 22 16 29', '#762444bb', 2.6)
      oval(0, 0, 12.5, 19, gradient(-15, 21, [[0,'#411933'],[.56,'#681738'],[1,'#b1465a']]))
      wash(0, 26, 36, 31, '#ff796fa0')
      fill('M-24 32 Q-17 17 -10 22 Q-6 16 0 21 Q8 15 11 22 Q18 18 25 32 Q1 57 -24 32', '#ff77758a')
      stroke('M-14 43 Q-3 48 9 45', '#ffd6ac', 2.7)
      c.scale(k, 1) // light falls from the same side on both eyes
      wash(-22, -22, 20, 19, '#fffaffac')
      oval(-19, -17, 12, 12, '#fffeff')
      oval(21, 15, 5, 5, '#fff7eb')
      oval(9, -30, 2.6, 2.6, '#aeedff')
      oval(-12, -20, 4.4, 3, '#fffaff')
      c.restore()
    }
    function eye (k) {
      wash(12, 52, 87, 58, happy ? '#ff9889b5' : '#ff867471')
      wash(14, 54, 65, 38, '#ffb79d43')
      stroke('M15 51 l-4 8 M26 51 l-4 8', '#ec898181', 2.3)
      wash(4, -43, 74, 25, '#dc7f7560')
      fill('M-52 -95 Q-6 -107 49 -74 Q-4 -99 -52 -90Z', '#94625c')
      if (happy) {
        stroke('M-49 12 Q-2 -38 51 16', ink, 7)
        stroke('M-36 18 Q1 -8 33 17', '#d98d82', 2)
      } else if (mood === 'shut') {
        stroke('M-50 6 Q-6 34 53 15', ink, 6)
        stroke('M-34 -3 Q-5 10 35 6', '#d79185', 2)
      } else {
        stroke('M-45 -29 Q-3 -75 41 -31', '#cb8d88', 2.5)
        const opening = new Path2D('M-57 6 C-42 -53 40 -54 57 17 C35 47 -34 51 -57 6')
        c.save()
        c.clip(opening)
        c.fillStyle = gradient(-41, 16, [[0,'#c8afc7'],[.51,'#fffbff'],[1,'#ffffff']])
        c.fillRect(-65,-65,130,130)
        iris(k)
        c.restore()
        fill('M-58 9 C-46 -61 50 -61 60 21 L53 15 C36 -48 -40 -49 -58 9', ink)
        stroke('M52 6 Q57 15 63 17 M46 -6 Q52 3 59 6', ink, 3)
        stroke('M-16 37 Q32 47 56 17', '#964556', 2.8)
      }
    }
    c.save()
    const shade = gradient(98, 234, [[0,'#cf857850'],[1,'#ed9b8600']])
    c.fillStyle = shade
    c.fillRect(20, 0, 472, 235)
    c.translate(256, 276)
    for (const k of sides) {
      c.save()
      c.scale(k, 1)
      c.translate(100, 0)
      c.scale(.96, .865)
      eye(k)
      c.restore()
    }
    wash(0, 86, 12, 9, '#ffb393aa')
    stroke('M-1 55 Q-3 70 -7 80 L0 88', '#cd795582', 3)
    oval(-1, 86, 3.4, 3.7, '#ac5a4d')
    oval(-3, 80, 3, 2, '#fffefa')
    c.translate(0, 145)
    wash(0, 3, 42, 14, '#ffb4a056')
    if (happy || mood === 'talk') {
      c.scale(happy ? .91 : .62, happy ? .9 : .81)
      const mouth = happy ? 'M-31 -11 C-30 -19 30 -19 31 -11 C32 33 -31 33 -31 -11Z'
        : 'M-29 1 C-29 -26 29 -27 29 1 C29 32 -29 32 -29 1Z'
      fill(mouth, gradient(-16, 20, [[0,'#ae4c57'],[.5,'#f7837f'],[1,'#ffb097']]))
      stroke(mouth, '#995457', 2.5)
    } else {
      stroke('M-26 -5 Q-2 8 26 -5', '#702b34', 4.5)
      stroke('M-27 -6 l3 1 M27 -6 l-3 1', '#c17070', 2)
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
    color.lerp(new THREE.Color(0x714054), .26 * root + edge * (.49 + .08 * s))
    return color.lerp(new THREE.Color(0xfff7df), (.80 * band + .095 * (1 - abs(s))) * (1 - .65 * edge))
  }
  // Each control section specifies centre, half-width and the angle its edge
  // makes with X. The ridge follows the path normal, even across the crown.
  function lock (f, base, path, k = 1, depth = .26, rows = 22) {
    fabric(f, 6, rows, false, (u, t) => {
      const [x,y,z,r,a] = spline(path, t)
      const s = [-1, -.9, -.48, -.12, .39, .90, 1][Math.round(6 * u)], w = Math.max(0, r)
      const next = spline(path, t + .002), last = spline(path, t - .002)
      const dy = next[1] - last[1]
      const side = (next[0] - last[0]) * sin(a) - (next[2] - last[2]) * cos(a)
      const bump = w * depth * (1 - abs(s) ** 1.6) / (Math.hypot(side, dy) || 1)
      return [
        k * (x + w * s * cos(a) - sin(a) * dy * bump),
        y + side * bump + .23*Math.min(y,0), z + 35*step(0,-180,y) + w * s * sin(a) + cos(a) * dy * bump,
        hairColor(base, y, s, t, a + k)
      ]
    })
  }

  function crown (f, hat) {
    // Overlapping fans run off the whorl to different depths at the temples and nape.
    for (let j = 0; j < 18; j++) {
      const angle = j * tau / 18
      const variation = sin(13 * j + .4)
      const base = tint(ash, fawn, .3 + .25 * variation)
      fabric(f, 6, 19, false, (u, t) => {
        const s = 2 * u - 1
        const a = angle + s * .207 + .34 * (1 - t) ** 3
        const back = step(.7, -.35, cos(angle))
        const end = 1.05 + 1.00 * back + .08 * variation
        const b = t * end
        const rise = (1 - s * s) * 3 + variation * 1.8
        const x = (124 + rise) * sin(b) * sin(a) + 7 * (1 - t) ** 2
        const y = 150 + (149 + rise) * cos(b)
        const z = 6 - (135 + rise) * sin(b) * cos(a)
        return [x, y, z, hairColor(base,y,s,t,angle)]
      })
    }
    lock(f, flax, [[5,299,10,2,0],[7,294,-43,15,.05],[6,267,-92,25,.1],
      [4,218,-125,26,.06],[-2,164,-121,24,.03],[-10,126,-115,12,0],[-15,88,-110,0,0]])
    lock(f, ash, [[6,301,2,2,0],[20,292,-52,10,.34],[26,250,-102,15,.3],
      [22,201,-123,14,.22],[13,137,-118,14,.1],[-6,102,-116,0,.04]])
    for (const k of sides) {
      const left = k === 1
      lock(f, ash, [[5*k,299,9,3,.1],[37,287,-53,16,.52],[58,245,-94,24,.6],
        [65,195,-111,26,.52],[66,161,-113,20,.46],[left ? 74 : 80,left ? 122 : 111,-98,0,.44]], k)
      lock(f, flax, [[6*k,299,12,2,.05],[46,286,-37,12,.64],[83,245,-68,23,.94],
        [100,182,-82,25,.96],[107,117,-78,20,.93],[102,80,-84,14,.81],[80,58,-79,0,.56]], k)
      lock(f, ash, [[7*k,300,9,1,.4],[61,282,-15,18,1.08],[102,240,-43,28,1.2],
        [122,175,-49,29,1.24],[119,106,-55,34,1.12],[116,58,-42,21,1.21],[94,14,-24,0,.85]], k)
      lock(f, fawn, [[49,280,9,3,.7],[102,230,-18,23,1.3],[126,173,-13,30,1.53],
        [128,93,-12,32,1.6],[123,45,-11,17,1.45],[108,16,-8,0,1.2]], k)
    }
    lock(f, flax, [[3,301,5,2,0],[15,290,-64,11,.32],[31,249,-112,17,.25],
      [34,186,-122,21,.24],[34,161,-119,14,.12],[38,127,-116,0,0]], -1)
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

  // A single swinging mantle. The return surface meets the outer one
  // along both temples and the scalloped tips, even during a stride.
  function lengths (f) {
    const path = [
      // height, width, depth at edge and centre, thickness
      [275,62,18,78,12],[231,112,5,132,22],[167,137,1,157,31],
      [82,144,3,163,36],[-13,157,30,193,38],[-155,184,92,228,42],
      [-315,201,142,251,47],[-485,199,180,270,41],[-621,174,215,282,32]
    ]
    const ends = [28,69,33,83,54,66,27,61,31]
    fabric(f,144,30,true,(u,t)=>{
      const outer = u<=.5, v = outer ? u*2 : 2-2*u
      const a = (v-.5)*PI, s = sin(a), c = cos(a)
      const j = Math.min(8,Math.floor(v*9)), q = 2*(v*9-j)-1
      const ridge = 1-q*q, tip = step(.76,1,t)
      const [y,w,z,back,d] = spline(path,t)
      const depth = (outer ? 1 : -1)*d*.5*step(0,.24,c)*step(1,.92,t)*step(0,.1,t)
      const roll = mix(s,2*v-1,.74*step(.27,.82,t))
      const base = tint([ash,flax,ash][j%3],fawn,outer ? .08 : .58)
      return [w*roll+tip*(8*sin(a*4)-q*4*ridge)+7*sin(8*t)*t,
        y+tip*(88*s*s-ends[j]*(1-Math.abs(q)**1.32)),
        mix(z,back,c)+depth+ridge*(7+6*t)+12*sin(a*3)*t*t,
        hairColor(base,y,q,t,a)]
    })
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
  const swing = [{
    on: 'head', at: [0,.121,.074],
    draw (f) {
      const y = .121
      f.at(0,-.005-y,-.074,0,[.00076,.00081,.0008], () => lengths(f))
      let seat = 0, rest
      motion(f, (joint, mesh) => {
        const head = joint.parent, root = head.parent.parent
        const level = seatHeight(root)
        const pose = level < .16 ? 2 : level < .38 ? 1 : 0
        if (pose !== seat) {
          seat = pose
          const p = mesh.geometry.attributes.position
          if (!rest) rest = p.array.slice()
          for (let i = 0; i < rest.length; i += 3) {
            const length = -rest[i+1] - y
            const floor = pose === 2 ? Math.max(0,length-.595) : 0
            p.array[i+1] = rest[i+1] + floor*.89
            p.array[i+2] = rest[i+2] + floor*.89 + (pose === 1 ? .083 * step(.09,.47,length) : 0)
          }
          p.needsUpdate = true
        }
        const stride = Math.max(0, joint.rotation.x + .6 * head.rotation.x - .03)
        mesh.rotation.x = -1.39 * stride - .28 * head.rotation.x
        if (root.rotation.x > 1.4) {
          mesh.rotation.x += .14
        }
      })
    }
  }]

  const milk = 0xfffcf5, ice = 0xbecfe0, ocean = 0x26799a
  const red = 0xd94959, gold = 0xf7c76a, sole = 0x392834
  const navy = 0x284265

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
    const x = k*6
    loft(f,skin,[[longSleeve ? -181 : -202,17,20,0,x],[-226,16,19,0,x],
      [-249,16,26,-2,x],[-269,12,28,0,x],[-279,9,24,1,x],[-284,0,0,1,x]],14)
    for (let i = 0; i < 4; i++) {
      const z = i*13-19, l = [53,59,54,43][i]
      loft(f,skin,[[-268,7,7,z,x],[-284,6.6,6.3,z*1.08,x],
        [-270-l*.63,5.8,5.5,z*1.19,x-k*3],[-269-l,4.7,4.6,z*1.28,x-k*11],
        [-274-l,0,0,z*1.29,x-k*13]],8)
    }
    loft(f,skin,[[-232,5,6,-12,x],[-246,10,10,-20,x-k*4],[-263,8,8,-32,x-k*10],
      [-277,6,6,-38,x-k*18],[-282,0,0,-38,x-k*21]],10)
  }
  // Sleeve cap overlaps the torso even when the upper arm rotates overhead.
  function sleeve (f,k,color,rows,radius=40) {
    loft(f,color,[[39,0],[34,radius*.59,radius*.63,0,-8*k],
      [20,radius*.91,radius,0,-7*k],[0,radius,radius+3,0,-5*k],...rows],24,5)
  }
  function lower (f,k,dress,pattern) {
    if (pattern) pattern(f,k)
    else loft(f,skin,[[26,0],[19,20,21],[0,25,26],[-39,27,29,1,k*2],
      [-82,25,27,0,k*4],[-136,21,23,0,k*6],[-182,17,20,0,k*6],[-222,16,19,0,k*6]])
    // Leave the seat edge clear when both hands rest beside the lap.
    motion(f, (joint,mesh) => {
      const arm = joint.parent.parent, root = arm.parent.parent
      const level = seatHeight(root)
      if (level < .16) {
        // Open the forearms to rest the fingertips beside the hips.
        mesh.rotation.x = -.35
        mesh.rotation.z = k*.48
        return
      }
      const seated = abs(level-.235) < .02
      const resting = arm.rotation.x < .4 && joint.parent.rotation.x < .44
      const free = !seated && k < 0 ? step(.42,0,abs(arm.rotation.x)) : 0
      mesh.rotation.x = seated && resting ? .29 : .09 * free
      const clearance = !seated
        ? step(.52,0,abs(arm.rotation.x))*clamp(.27-k*arm.rotation.z*1.8) : 0
      mesh.rotation.z = k*clearance - .03 * free
    })
    f.turn(0,-220,0,.07,k*.65,k*.09, () => {
      f.at(0,220,0, () => hand(f,k,!!pattern))
    })
  }

  function thigh (f, k, dress, color = skin) {
    loft(f,color,[[48,0],[30,50,60],[0,64,73,6],[-64,66,74,4],[-126,62,68,-2,-3*k],
      [-208,53,57,-8,-6*k],[-286,40,43,-10,-9*k],[-337,34,38,-9,-10*k],
      [-360,32,36,-6,-10*k],[-382,29,31,-4,-10*k],[-398,0,0,-3,-10*k]])
  }
  function shin (f, k, dress, color = skin, shoe = footwear) {
    const delta = k > 0 ? -10 : 13
    if (typeof dress === 'function') dress(f,k)
    else {
      stocking(f,k,color)
      // The seasonal bare-leg pattern uses short socks under its shoes.
      if (dress === 'sundress') loft(f,milk,[[-257,24,29,6,delta*.5],[-261,26,31,6,delta*.5],
        [-275,25,29,5,delta*.64],[-305,21,25,4,delta*.84],[-341,19,23,3,delta],[-386,25,28,1,delta]])
    }
    f.at(delta,-1000*size.knee,0,k > 0 ? .045 : -.22, () => shoe(f, dress))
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
        const t = clamp(-p.getY(i)/.39)
        p.setX(i,p.getX(i)+offset[0]*t)
        p.setZ(i,p.getZ(i)+offset[1]*t)
      }
    }
  }
  function stocking (f,k,color,line) {
    const delta = k > 0 ? -10 : 13, x = -k*10
    loft(f,color,[[35,0,0,0,x],[22,30,33,-4,x],[0,32,36,-6,x],
      [-32,32,35,-1,x],[-61,33,38,6,x],[-106,35,41,12,x],[-143,35,42,15,x],
      [-181,32,39,14,x],[-230,26,32,12,x],[-284,20,25,8,x],
      [-334,17,21,4,delta],[-372,18,22,1,delta],[-393,23,26,0,delta],[-414,0,0,0,delta]])
    if (line) fabric(f,1,8,false,(u,t)=>{
      const [y,w,z,cx] = spline([[0,36,-6,x],[-32,35,-1,x],[-61,38,6,x],[-106,41,12,x],
        [-143,42,15,x],[-181,39,14,x],[-230,32,12,x],[-284,25,8,x],
        [-334,21,4,delta]],t)
      return [cx+7*(u-.5),y,z+w+1.1,line]
    })
  }
  function shoe (f,color,heel=15,width=30) {
    const rings = [[74,20,25,2],[67,25,30,1],[51,28,42,-9],[39,30,63,-27],
      [31,31,79,-42],[22,31,87,-48],[13,31,88,-49],[5,30,87,-49],[4,0,0,-49]]
    fabric(f,28,rings.length-1,true,(u,t,j)=>{
      const [y,w,r,z] = rings[j], a = tau*u, depth = z-r*cos(a)
      return [width*w/30*sin(a)*(1-.27*step(-76,-134,depth)),
        y+heel*step(-92,-4,depth)*step(70,13,y),depth,j>=6 ? sole : color]
    })
    loft(f,sole,[[heel+10,22,25,9],[2,19,21,10],[2,0,0,10]],16)
  }
  function footwear (f) { shoe(f,navy) }
  function neck (f) {
    const rows = [[587,33,36,3,skin],[544,31,34,0,0xe69481],
      [506,30,32,-3,0xd97b72],[505,30,32,-3,0xffdcc9],
      [467,34,36,-2,skin],[449,45,42,0,skin],[429,74,53,0,skin],[399,85,57,0,skin],[374,0,0,0,skin]]
    fabric(f,28,rows.length-1,true,(u,t,j) => {
      const [y,w,d,z,col] = rows[j], a = u*tau
      return [w*sin(a),y-(j===2 || j===3 ? 17*cos(a) : 0),z-d*cos(a),col]
    })
  }
  // Ease in millimetres at the ribs and waist. Return the same surface for seams.
  function bodice (f,color,ease=0,waist=91,loose=false) {
    neck(f)
    const path = [[463,38,40,-2],[449,52,47,-1],[434,89,58,0],[413,121,68,1],
      [390,134,73,0],[354,126+ease,81,-6],[311,119+ease,91+ease,-11],
      [279,114+ease,89+ease,-10],[240,waist+10,78+ease,-5],[205,waist,70+ease,3],
      [177,waist+1,72+ease,6],[146,waist+10,80+ease,7],[118,waist+24,89+ease,6]]
    if (loose) path.splice(4,9,[390,134,78,-2],[354,133,88,-5],
      [311,131,96,-7],[279,129,99,-6],[240,127,100,-5],[205,126,101,-3],
      [177,126,102,-2],[146,129,103,-1],[118,134,105,0])
    function point(a,t,out=0,col=color) {
      const [y,w,d,z]=spline(path,t)
      return [(w+out)*sin(a),y,z-(d+out)*cos(a),col]
    }
    fabric(f,32,24,true,(u,t)=>point(tau*u,t))
    return point
  }
  function sash (f,color,w=96,d=76,top=206,height=83,flare=25) {
    loft(f,color,[[top,w,d,3],[top-height*.34,w+1,d+2,6],
      [top-height*.7,w+flare*.52,d+flare*.5,6],[top-height,w+flare,d+flare*.85,6]],36)
  }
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
    if (typeof dress === 'function') return dress(f,lap,floor)
    const cut = dress
    const { color, length, flare, drop=0, kimono=false, waist=141, depth=106 } = cut
    function cloth (u,t,out = 0,ink = color) {
      const a = u*tau, c = cos(a), s = sin(a)
      const fold = (cut.fold || pleat)(a,t)
      const amp = (cut.amp ?? 10)*t
      const hue = tint(ink,0x685584, .22*step(.6,-.95,fold) + .095*step(.76,1,t))
      if (lap) {
        const [w,fy,fz,by,bz] = spline(floor ? floorSit : seated,t)
        const h = c * (1 + (floor ? .47 : .36)*s*s*step(.08,.5,t))
        const extra = drop*step(.76,1,t)
        const r = fold*amp*(1-.46*t) + out - (141-waist)*(1-step(0,.24,t))
        return [(w+r)*s, mix(by,fy,.5+.5*h)+r*c*sin(t*PI) - (floor ? 0 : extra),
          mix(bz,fz,.5+.5*h)+(106-depth-141+waist)*c*(1-step(0,.24,t))-r*c*cos(t*1.43) - (floor ? extra : 0), hue]
      }
      const r = fold * amp + out
      const w = waist + (141-waist)*step(0,.26,t) + flare * (.48*t+.52*t*t)
      const d = depth + (106-depth)*step(0,.26,t) + (.72*flare+12)*t
      return [(w+r)*s+5*t*t, 157-length*t+t*t*(4*sin(5*a)+5*c), -(d+r)*c+6*t, hue]
    }
    if (cut.surface) cut.surface(f,cloth,lap,border)
    else fabric(f,80,18,true,(u,t) => cloth(u,t))
    function border (start,end,depth,ink) {
      fabric(f,80,2,true,(u,t) => cloth(u,mix(start,end,t),depth,ink))
    }

    // Turn the hem under and close the underside in one continuous panel.
    fabric(f,80,3,true,(u,t) => {
      const [x,y,z] = cloth(u,1)
      const r = [1,.976,.83,0][Math.round(t*3)]
      const midY = floor ? -43 : lap ? (-81-drop) : 207-length
      const midZ = floor ? (-406-drop) : lap ? -365 : 0
      return [r*x, mix(midY,y+8*t,r),mix(midZ,z,r),tint(color,0x594656,.14 + .59*t)]
    })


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
    let rest, previous
    motion(f, (joint,mesh) => {
      const root = joint.parent.parent
      // Project both shin axes into the skirt. Forward and rear folds need
      // different amounts of ease when just one knee bends during a step.
      const legs = root.children.filter(o=>o.position.x && o.children.length)
      const axes = legs.map(leg=>{
        const a=leg.rotation.x, b=a+leg.children[0].rotation.x
        return [sin(a),cos(a),sin(b),cos(b)]
      })
      const key=axes.flat().join(',')
      if (previous===key) return
      previous=key
      const stride=Math.max(0,...axes.map(q=>abs(q[0])))
      const p=mesh.geometry.attributes.position
      if (!rest) rest=p.array.slice()
      const thigh=size.hip-size.knee
      for(let i=0;i<rest.length;i+=3) {
        const y=rest[i+1], z=rest[i+2]
        const t=clamp((.157-y)*1000/length)
        const depth=.106+(.00072*flare+.012)*t
        const lift=Math.max(0,-y)*(1-Math.sqrt(1-stride*stride))*.83
        const drop=Math.max(0,-y-lift)
        let extra=0
        for(const [s,c,v,w] of axes) {
          const upper=Math.min(thigh,drop/Math.max(.1,c))
          const lower=Math.min(.39,Math.max(0,drop-thigh*c)/Math.max(.1,w))
          const travel=-(s*upper+v*lower)*Math.sign(z)
          const reach=(travel+.052)*(kimono ? 1.36 : 1.19)
          extra=Math.max(extra,reach-depth+.018)
        }
        p.array[i+1]=y+lift
        p.array[i+2]=z*(1+extra/depth)
      }
      p.needsUpdate=true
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
  const local = (draw,name) => (f,k) => f.at(0,0,0,0,.001, () => draw(f,k,name))
  const head = (hat, keepCurl=false) => f => f.at(0,-.005,0,0,[.00076,.00081,.0008], () => {
    f.at(0,0,0,0,[-1,1,1], () => crown(f, !!hat && !keepCurl))
    if (hat) hat(f)
    for (const k of sides) {
      ties(f,k)
      bead(f,skin,107*k,80,-2,12,22,12)
    }
  })
  const dresses = {}
  const kit = { sides, tau, step, tint, mix, fabric, loft, band, bead, bow, daisy, button,
    neck, collar, thigh, shin, lower, hand, drape, lapPanel, swing, motion, milk, navy, red, gold, sole,
    head, local, spline, bell, bodice, sash, sleeve, shoe, stocking, skirt: drape, seated, floorSit, followSkirt }
  return { size, tall: 1.17, skin, skull, face, dresses, spread: .165, kit }
})()
