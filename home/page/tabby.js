// The tabby bus of Tokyo: a fat ginger cat that walks round its planet with a small
// parlour in its belly, waits a little at its stop and goes on. Where it is depends on the time only, so the world
// (node) and the window work it out alike and nobody has to tell the other.
/* global THREE, Lookout, Shapes, Train, Wheel */
'use strict'
const Tabby = (() => {
  const WAIT = 14; const PACE = 2.6; const HIGH = 1.33 // seconds at the stop, blocks a second, where one sits
  const bob = (p) => p.waits ? 0 : Math.abs(Math.sin(p.s * 1.7)) * 0.06
  const Map = typeof module !== 'undefined' ? require('./tokyo_map') : window.TokyoMap; const W = typeof module !== 'undefined' ? require('./walk') : window.Walk; const o = (typeof module !== 'undefined' ? require('./planet') : window.Planet).get('tokyo')
  if (typeof module !== 'undefined') require('./tokyo_sites'); const Line = Map.cat; const from = Line.near(Map.way(Map.no.asakusa, ...Map.CAT))[0] // its stop: before the gate of thunder
  const SIGN = Map.put(Map.no.asakusa, Map.SIGN); const R = { SIGN, MID: o.mid, ROUND: Line.LONG / PACE + WAIT, WAIT }
  // now: milliseconds. → x, z from the middle, yaw, how far it has walked, and how long it still waits
  R.at = (now) => {
    const t = now / 1000 % R.ROUND; const going = Math.max(0, t - WAIT); const s = going * PACE; const { x, z, yaw } = Line.at(from + s)
    return { x, z, yaw: yaw - Math.PI / 2, s, waits: Math.max(0, WAIT - t), left: R.ROUND - t }
  }
  // where one sits in there, face to face; 0: in front, looking back; 1: behind, looking ahead
  R.seat = (now, n) => { const p = R.at(now); const back = n ? 0.92 : -0.92; const q = W.on(o, [p.x, p.z, p.yaw], [0, HIGH + bob(p), back], n ? 0 : Math.PI); return { pos: { x: q.x, y: q.y, z: q.z }, yaw: q.yaw } }

  // ----- in the window -----
  const fur = [0xe67a26, 0xffb257]; const dark = [0x33262b, 0x4d3734]; const cream = [0xf3dcb8, 0xfff8e6]
  const pink = [0xf08a92, 0xffbdb8]; const wood = [0x9a5a3e, 0xe6ae77]; const blue = [0x2f5f9e, 0x74b9e8]
  const gold = [0xc98a3c, 0xffe19a]; const red = [0xc73d4a, 0xff8a66]; const light = [0xffb04f, 0xfff4b4]
  const sides = [-1, 1]; const half = Math.PI / 2
  const MIDY = 2.06; const WIDE = 1.31; const TALL = 1.22; const LONG = 2.05
  // Round out the hips and let the cream bib hang lower between the paws.
  function skin (a, k, z, thin = 0) {
    const m = Math.max(0, 1 - (Math.abs(z) / (LONG - thin)) ** 3.2) ** (1 / 2.4)
    const low = Math.max(0, Math.cos(a))
    const sag = 0.14 * low ** 3 * Math.exp(-2 * z * z)
    const hip = 0.16 * Math.exp(-7 * (Math.abs(z) - 1.32) ** 2 - 5 * (a - 1.02) ** 2)
    return [k * Math.sin(a) * (WIDE + hip - thin) * m, MIDY - (Math.cos(a) * (TALL - thin) + sag) * m, z]
  }
  // openings [middle a, middle z, half height, half length]: a door on the left, round windows
  const HOLES = { '-1': [[1.58, 0, 0.86, 0.46], [1.85, -1.06, 0.36, 0.36], [1.85, 1.06, 0.36, 0.36]], 1: [[1.85, -1.0, 0.36, 0.38], [1.85, 0, 0.4, 0.42], [1.85, 1.0, 0.36, 0.38]] }
  const inside = ([a, z, h, w], b, y) => { const n = h > 0.6 ? 4 : 2; return Math.pow(Math.abs(b - a) / h, n) + Math.pow(Math.abs(y - z) / w, n) < 1 }
  // Sample a curved panel once per vertex. Reverse winding for the lining and the port side.
  function panel (f, rows, cols, point, color, reverse = false, omit) {
    const p = []; const faces = []; const stride = cols + 1
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
      p.push(...point(i / rows, j / cols))
      if (i === rows || j === cols || (omit && omit((i + 0.5) / rows, (j + 0.5) / cols))) continue
      const a = i * stride + j; const b = a + stride; const c = a + 1; const d = b + 1
      if (reverse) faces.push(a, c, b, c, d, b)
      else faces.push(a, b, c, c, b, d)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setIndex(faces); g.computeVertexNormals(); f.add(g, color)
  }

  function shell (f, k, thin) {
    const zAt = v => -(LONG - thin) * Math.cos(v * Math.PI)
    const cut = (u, v) => HOLES[k].some(o => inside(o, u * Math.PI, zAt(v)))
    const point = (u, v) => skin(u * Math.PI, k, zAt(v), thin)
    panel(f, 44, 80, point, thin ? [0xe9a467, 0xffebca] : fur, thin ? k > 0 : k < 0, cut)
    if (thin) return
    panel(f, 10, 64, (u, v) => {
      const z = zAt(v)
      const edge = 0.69 + 0.18 * Math.min(1, Math.abs(z)) + 0.035 * Math.cos(7 * z)
      return skin(u * edge, k, z, -0.012 * Math.sin(v * Math.PI) ** 2)
    }, cream, k < 0)

    // Broad at the spine, swept towards the gaps between the portholes.
    for (const [z, tip, width] of [[-1.65, 1.18, 0.12], [-1.08, 2.33, 0.14], [-0.54, 1.39, 0.105],
      [0, 2.55, 0.15], [0.54, 1.39, 0.105], [1.08, 2.33, 0.14], [1.65, 1.13, 0.12]]) {
      const end = k < 0 && Math.abs(z) === 0.54 ? 2.24 : tip
      panel(f, 24, 4, (u, v) => {
        const a = end + (Math.PI - end) * u
        const sweep = Math.sign(z) * 0.055 * Math.sin(Math.PI * u) ** 2
        return skin(a, k, z + sweep + width * (2 * v - 1) * Math.sin(u * half), -0.012)
      }, dark, k < 0)
    }
  }

  function windows (f, k) {
    for (const [a, z, h, w] of HOLES[k]) {
      const door = h > 0.6
      const q = v => door ? Math.sign(v) * Math.sqrt(Math.abs(v)) : v
      const rim = Array.from({ length: 25 }, (_, i) => {
        const t = Math.PI * i / 12
        return skin(a + h * q(Math.sin(t)), k, z + w * q(Math.cos(t)), 0.034)
      })
      f.tube(rim, door ? 0.094 : 0.087, door ? wood : cream)
      if (door) continue
      // Tied curtains follow the inside of the round reveal.
      for (const s of sides) {
        const drape = (u, v) => {
          const fold = 0.085 * Math.sin(Math.PI * u)
          const b = a + h * (1.73 * u - 0.86)
          const side = w * Math.sqrt(1 - ((b - a) / h) ** 2)
          const dz = side + 0.045 - v * (0.15 - fold)
          return skin(b, k, z + s * dz, 0.13 + 0.024 * Math.sin(3 * Math.PI * v))
        }
        panel(f, 12, 8, drape, red, k === s)
        f.egg(0.046, 0.034, 0.07, gold, ...drape(0.5, 0.5))
      }
    }
  }

  function door (f) {
    // Curved, panelled half door with an open lookout above the brass rail.
    for (let i = -2; i <= 2; i++) {
      panel(f, 12, 2, (u, v) => skin(0.79 + 0.76 * u, -1, 0.17 * (i + v - 0.5)), i % 2 ? wood : [0xa56543, 0xf1bd82], true)
    }
    for (const a of [0.91, 1.52]) {
      const [x, y] = skin(a, -1, 0)
      f.soft(0.105, 0.11, 0.86, 0.025, wood, x, y, 0)
      if (a > 1) f.rod(0.032, 0.032, 0.84, gold, x, y + 0.06, 0, half)
    }
    for (const a of [1.05, 1.41]) {
      const [x, y] = skin(a, -1, 0.42)
      f.soft(0.06, 0.075, 0.27, 0.015, gold, x - 0.035, y, 0.33)
      f.rod(0.045, 0.045, 0.145, gold, x - 0.07, y, 0.44, 0, 0, half - a)
    }
    f.rod(0.074, 0.074, 0.09, dark, -1.31, 1.82, -0.29, 0, 0, half)
    f.soft(0.075, 0.065, 0.25, 0.025, gold, -1.38, 1.82, -0.36)
    for (const [x, y] of [[-1.26, 0.96], [-1.46, 0.55]]) {
      f.soft(0.39, 0.085, 0.72, 0.035, wood, x, y, 0)
      f.rod(0.025, 0.025, 0.68, gold, x - 0.19, y, 0, half)
    }
    for (const z of [-0.28, 0.28]) f.tube([[-0.96, 1.28, z], [-1.24, 0.92, z], [-1.46, 0.51, z]], 0.036, gold)
  }

  const bell = (f, x, y, z, s) => f.at(x, y, z, 0, s, () => {
    f.rod(0.012, 0.012, 0.16, cream, 0, -0.08, 0)
    f.lathe([[0.13, -0.38], [0.12, -0.25], [0.08, -0.18], [0, -0.16]], blue, 0, 0, 0)
    f.soft(0.1, 0.24, 0.012, 0.004, red, 0, -0.52, 0)
  })
  const paw = (f, x, y, z, s, c, ry = 0) => f.turn(x, y, z, 0, ry, 0, s, () => {
    f.egg(0.1, 0.08, 0.02, c, 0, -0.03, 0)
    for (const [a, b] of [[-0.11, 0.06], [-0.04, 0.115], [0.04, 0.115], [0.11, 0.06]]) f.egg(0.034, 0.042, 0.018, c, a, b, 0)
  })
  function parlour (f) {
    for (let i = -4; i <= 4; i++) {
      const z = i * 0.35
      const width = 2 * skin(0.84, 1, Math.abs(z) + 0.17, 0.12)[0] - 0.04
      f.box(width, 0.08, 0.344, wood, 0, 1.28, z)
    }
    // A woven sunburst, with the same little paw as the driver's badge.
    f.rod(0.58, 0.58, 0.018, blue, 0, 1.329, 0)
    f.ring(0.515, 0.014, gold, 0, 1.34, 0, half)
    f.rod(0.29, 0.29, 0.012, cream, 0, 1.34, 0)
    f.turn(0, 1.352, 0, -half, 0, 0, [1.25, 1.25, 0.25], () => paw(f, 0, 0, 0, 1, red))
    for (let i = 0; i < 12; i++) f.at(0, 0, 0, i * Math.PI / 6, () => {
      f.plate([[-0.052, 0], [0, 0.082], [0.052, 0], [0, -0.082]], 0.008, i % 2 ? gold : cream, 0, 1.341, 0.4, half, 0, 0, 0)
    })
    for (const k of sides) {
      f.soft(1.34, 0.26, 0.5, 0.05, wood, 0, 1.45, k * 1.16)
      f.soft(1.38, 0.13, 0.54, 0.06, red, 0, 1.63, k * 1.16)
      f.rod(0.014, 0.014, 1.28, cream, 0, 1.63, k * 0.89, 0, 0, half)
      for (let i = -2; i <= 2; i++) {
        const z = k * (1.58 - 0.035 * i * i)
        f.soft(0.29, 0.69, 0.19, 0.084, red, i * 0.282, 2.015, z, k * 0.14, -k * i * 0.2)
        f.ball(0.028, gold, i * 0.282, 2.06, z - k * 0.096)
      }
      for (const x of sides) f.soft(0.32, 0.3, 0.14, 0.065, x < 0 ? cream : blue, x * 0.51, 1.86, k * 1.27, k * 0.2, -k * x * 0.3, x * 0.22)
    }
    // Reading light on the rear bulkhead, high above the seat.
    f.tube([[0, 2.6, 1.8], [0, 2.7, 1.54], [0, 2.59, 1.41]], 0.023, gold)
    f.rod(0.084, 0.165, 0.16, gold, 0, 2.53, 1.41)
    f.as('glow', () => f.ball(0.085, light, 0, 2.45, 1.41))
    f.soft(0.37, 0.058, 0.89, 0.02, wood, 1.015, 1.68, 0)
    for (const z of [-0.32, 0.32]) f.tube([[0.86, 1.66, z], [1.04, 1.59, z], [1.1, 1.48, z]], 0.025, gold)
    f.egg(0.105, 0.095, 0.116, blue, 0.976, 1.796, -0.135)
    f.rod(0.045, 0.078, 0.034, cream, 0.976, 1.884, -0.135)
    f.ball(0.026, gold, 0.976, 1.912, -0.135)
    f.ring(0.06, 0.016, blue, 0.976, 1.81, -0.25, 0, half)
    f.tube([[0.976, 1.77, -0.07], [0.976, 1.8, 0.008], [0.976, 1.863, 0.056]], 0.042, blue, 0.021)
    for (const z of [0.16, 0.31]) {
      f.rod(0.058, 0.036, 0.079, cream, 0.97, 1.749, z)
      f.rod(0.048, 0.048, 0.005, wood, 0.97, 1.79, z)
      f.ring(0.023, 0.009, gold, 0.913, 1.754, z)
    }
  }

  function luggage (f) {
    for (const x of [-0.5, 0.5]) f.tube([[x, 3.1, -0.7], [x, 3.4, -0.6], [x, 3.4, 0.6], [x, 3.1, 0.7]], 0.029, gold)
    for (const z of [-0.54, 0, 0.54]) f.rod(0.027, 0.027, 1, gold, 0, 3.34, z, 0, 0, half)
    f.soft(0.8, 0.36, 0.47, 0.064, blue, 0, 3.55, -0.27)
    f.tube([[-0.116, 3.72, -0.27], [-0.09, 3.81, -0.27], [0.09, 3.81, -0.27], [0.116, 3.72, -0.27]], 0.024, wood)
    f.rod(0.174, 0.174, 0.86, cream, 0, 3.54, 0.29, 0, 0, half)
    for (const k of sides) {
      f.soft(0.078, 0.378, 0.486, 0.025, wood, k * 0.25, 3.55, -0.27)
      f.rod(0.184, 0.184, 0.067, red, k * 0.25, 3.54, 0.29, 0, 0, half)
      f.ring(0.096, 0.016, wood, k * 0.43, 3.54, 0.29, 0, half)
      f.turn(k * 0.412, 3.564, -0.27, k * 0.25, k * half, 0, () => {
        f.plate([[-0.074, -0.105], [0.074, -0.105], [0.074, 0.059], [0, 0.125], [-0.074, 0.059]], 0.016, cream, 0, 0, 0, 0, 0, 0, 0.006)
        f.ball(0.022, gold, 0, 0.071, 0.013)
        f.plate([[0, 0.04], [0.04, 0], [0, -0.04], [-0.04, 0]], 0.01, red, 0, -0.031, 0.016, 0, 0, 0, 0)
      })
    }
  }

  function body (f) {
    for (const k of sides) {
      shell(f, k, 0); shell(f, k, 0.08); windows(f, k)
    }
    door(f); parlour(f); luggage(f)
  }

  // A single pear-shaped head, full across the whisker pads. All the markings
  // use the same surface so they stay on the cheeks as the driver nods.
  function face (lat, lon, lift = 0) {
    const y = Math.sin(lat); const r = Math.cos(lat)
    const cheek = 0.115 * Math.exp(-7 * (y + 0.32) ** 2)
    return [(1.025 + cheek + lift) * r * Math.sin(lon), (0.87 + lift) * y, -(0.8 + lift) * r * Math.cos(lon)]
  }

  function head (f) {
    panel(f, 30, 48, (u, v) => face((u - 0.5) * Math.PI, (v - 0.5) * Math.PI * 2), fur)
    for (const k of [-1, 0, 1]) {
      panel(f, 14, 4, (u, v) => {
        const lat = 0.21 + Math.abs(k) * 0.1 + u * (0.98 - Math.abs(k) * 0.25)
        return face(lat, k * (0.235 + u * 0.28) + (2 * v - 1) * 0.126 * Math.sin(Math.PI * u) ** 0.7, 0.013)
      }, dark)
    }
    for (const k of sides) {
      f.turn(k * 0.586, 0.535, 0, 0, 0, -k * 0.36, () => {
        const ear = [[-0.33, -0.1], [0.33, -0.1], [0.235, 0.29], [0.072, 0.626], [0, 0.67], [-0.072, 0.626], [-0.235, 0.29]]
        f.plate(ear, 0.18, fur, 0, 0, 0, 0, 0, 0, 0.06)
        f.plate([[-0.205, 0.08], [0.205, 0.08], [0.052, 0.5], [0, 0.55], [-0.052, 0.5]], 0.036, pink, 0, 0, -0.16, 0, 0, 0, 0.025)
        f.plate([[-0.165, 0], [0.15, 0], [0.136, 0.174], [0.05, 0.114], [-0.01, 0.239], [-0.08, 0.12], [-0.163, 0.147]],
          0.04, cream, 0, 0.056, -0.208, 0, 0, 0, 0.012)
      })
      for (const n of [0, 1]) {
        panel(f, 16, 4, (u, v) => {
          const lat = 0.036 - n * 0.224 + u * (0.26 - 0.11 * n) + (2 * v - 1) * 0.105 * Math.sin(Math.PI * u) ** 0.75
          return face(lat, k * (0.76 + n * 0.13 + u * 1.61), 0.014)
        }, dark, k > 0)
      }
      const eye = Array.from({ length: 5 }, (_, i) => face(0.015 + 0.027 * (i - 2) ** 2, k * (0.216 + i * 0.094), 0.024))
      f.tube(eye, 0.036, dark[0], 0.029)
      for (const i of [0, 4]) f.ball(i ? 0.029 : 0.036, dark[0], ...eye[i])
      f.egg(0.12, 0.057, 0.026, pink, ...face(-0.113, k * 0.6, 0.014), 0, -k * 0.49)
      f.egg(0.303, 0.217, 0.192, cream, k * 0.195, -0.256, -0.723)
      f.tube([[0, -0.255, -0.885], [k * 0.078, -0.316, -0.9], [k * 0.158, -0.282, -0.922]], 0.018, dark[0], 0.012)
      for (const n of [-1, 0, 1]) {
        f.tube([[k * 0.396, -0.249 - n * 0.055, -0.846], [k * 0.85, -0.233 - n * 0.11, -0.817],
          [k * (1.31 - 0.07 * n * n), -0.271 - n * 0.2, -0.619]], 0.016, 0xfffaf0, 0.006)
      }
    }
    f.plate([[-0.078, 0.025], [0.078, 0.025], [0, -0.052]], 0.052, pink, 0, -0.187, -0.886, 0, 0, 0, 0.022)
    f.tube([[0, -0.204, -0.89], [0, -0.258, -0.885]], 0.017, dark[0])
    f.turn(0.097, 0.819, -0.14, -0.12, 0, -0.15, () => {
      f.egg(0.414, 0.182, 0.39, blue, 0, 0.138, 0)
      f.rod(0.36, 0.322, 0.126, blue, 0, 0.052, 0)
      f.rod(0.35, 0.34, 0.043, gold, 0, 0.034, 0)
      f.egg(0.338, 0.039, 0.237, blue, 0, -0.011, -0.3)
      paw(f, 0, 0.161, -0.391, 0.68, gold)
    })
  }

  function collar (f) {
    f.egg(0.91, 0.84, 0.63, fur, 0, 0, 0)
    for (const k of sides) {
      f.egg(0.418, 0.485, 0.31, cream, k * 0.409, -0.57, -0.234, -0.36, 0, -k * 0.49)
    }
    f.egg(0.455, 0.51, 0.316, cream, 0, -0.754, -0.323)
    f.turn(0, 0.017, -0.075, 0.56, 0, 0, [1, 1, 1.22], () => f.ring(0.94, 0.108, blue, 0, 0, 0))
    f.ring(0.079, 0.024, gold, 0, -0.846, -0.663)
    f.ball(0.209, gold, 0, -1.043, -0.704)
    f.ring(0.206, 0.018, gold, 0, -1.032, -0.704, half)
    f.ball(0.042, dark[0], 0, -1.108, -0.89)
    f.tube([[0, -1.114, -0.904], [0, -1.18, -0.864], [0, -1.234, -0.786]], 0.013, dark[0])
  }

  function leg (f) {
    f.egg(0.386, 0.552, 0.415, fur, 0, -0.102, 0)
    f.turn(0, -0.296, 0, 0, 0, 0, [1, 1, 1.08], () => f.ring(0.333, 0.048, dark, 0, 0, 0, half))
    f.egg(0.32, 0.253, 0.345, cream, 0, -0.627, -0.01)
    f.egg(0.344, 0.218, 0.41, cream, 0, -0.75, -0.085)
    for (const x of [-1, 0, 1]) {
      f.egg(0.134, 0.136, 0.176, cream, x * 0.174, -0.805, -0.365 + 0.058 * x * x)
      f.egg(0.085, 0.045, 0.094, pink, x * 0.174, -0.928, -0.37 + 0.058 * x * x)
    }
    f.egg(0.172, 0.048, 0.138, pink, 0, -0.937, -0.068)
  }

  function tail (f) {
    const way = [[0, 0, 0], [0, 0.1, 0.55], [0.05, 0.75, 0.96], [0, 1.45, 0.84], [0, 1.86, 0.42], [0, 1.8, 0.12]]
    f.tube(way, 0.208, fur, 0.148)
    const curve = new THREE.CatmullRomCurve3(way.map(p => new THREE.Vector3(...p)))
    for (const u of [0.18, 0.34, 0.5, 0.66, 0.82]) {
      const p = curve.getPointAt(u); const d = curve.getTangentAt(u)
      const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d))
      f.rod(0.217 - u * 0.06, 0.223 - u * 0.06, 0.149, dark, p.x, p.y, p.z, q.x, q.y, q.z)
    }
    f.ball(0.15, cream, 0, 1.8, 0.12)
    f.ring(0.103, 0.019, gold, 0, 1.578, 0.12, 0, half)
    f.as('glow', () => f.egg(0.172, 0.216, 0.172, light, 0, 1.251, 0.12))
    f.rod(0.057, 0.193, 0.102, blue, 0, 1.467, 0.12)
    f.rod(0.147, 0.084, 0.071, blue, 0, 1.046, 0.12)
    f.ring(0.169, 0.013, gold, 0, 1.251, 0.12, half)
    f.ball(0.043, gold, 0, 0.99, 0.12)
  }
  R.build = (S) => {
    S.put(...SIGN.slice(0, 3), (f) => { // its stop
      f.shade(0.35); f.rod(0.05, 0.07, 2, wood, 0, 1, 0); f.soft(0.8, 0.56, 0.07, 0.03, cream, 0, 1.75, 0.06); f.soft(0.8, 0.24, 0.06, 0.02, fur, 0, 1.32, 0.06).sign({ t: '橘猫バス', at: [0, 1.32, 0.0925], w: 0.72, h: 0.2, bg: '#fff3dc', fg: '#b5501c', dim: true, dots: 220 }); f.egg(0.2, 0.16, 0.03, fur, 0, 1.73, 0.11)
      for (const k of [-1, 1]) {
        f.plate([[-0.07, 0], [0.07, 0], [0, 0.13]], 0.03, fur, k * 0.12, 1.83, 0.11, 0, 0, -k * 0.3, 0.008)
        f.tube([[k * 0.04, 1.75, 0.145], [k * 0.075, 1.725, 0.145], [k * 0.11, 1.75, 0.145]], 0.009, 0x33262b)
      }
      f.tube([[0, 2, 0], [0.2, 2.2, 0], [0.42, 2.1, 0]], 0.025, wood); bell(f, 0.42, 2.1, 0, 0.9)
    })
    S.mover((g) => {
      g.userData.walks = true // by the clock: nothing of it is part of the ground (bake.js)
      const all = new THREE.Group(); const add = (draw, x, y, z) => { const m = Shapes.form(draw); m.position.set(x, y, z); all.add(m); return m }
      add(body, 0, 0, 0)
      const h = add(head, 0, 2.62, -2.18); const back = add(tail, 0, 2.3, 1.9)
      const legs = [[-0.735, -1.2], [0.735, -1.2], [-0.735, 1.2], [0.735, 1.2]].map(([x, z]) => add(leg, x, 0.98, z))
      const ring = add(collar, 0, 2.34, -1.815)
      const shade = Shapes.form((f) => f.shade(1.35, 0, 0, 2.3)); g.add(Shapes.lamplit(all), shade)
      return (t) => {
        const p = R.at(Date.now()); g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw; const go = p.waits ? 0 : 1; const w = p.s * 1.7
        all.position.y = bob(p); legs.forEach((l, i) => { l.rotation.x = Math.sin(w + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.5 * go })
        h.rotation.set(Math.sin(w * 2) * 0.03 * go + Math.sin(t * 1.3) * 0.03, Math.sin(t * 0.5) * 0.16, Math.sin(t * 0.7) * 0.05)
        back.rotation.set(0, Math.sin(t * 0.8) * 0.12, Math.sin(t * 1.1) * 0.16); ring.rotation.z = Math.sin(w) * 0.05 * go
      }
    })
  }
  // Whoever rides (pose cab0, cab1; with rail1: in that train, train.js; with wheel7: in cabin 7 of the big wheel, wheel.js; with lift: lookout.js) sits exactly where the seat is in this picture. look: which way
  // you look; it turns with the cat, and at first is straight ahead.
  const seats = new WeakMap()
  R.hold = (who, look) => {
    const m = who.pose.match(/cab(\d)/); if (!m || /shin/.test(who.pose)) { seats.delete(who); return look } // (the bullet train takes its own along: shinkansen_car.js)
    const up = who.pose.match(/wheel(\d+)/); const rail = who.pose.match(/rail(\d)/); const s = /lift/.test(who.pose) ? Lookout.seat(Date.now(), +m[1]) : up ? Wheel.seat(Date.now(), +m[1], +up[1]) : rail ? Train.seat(Date.now(), +m[1], +rail[1]) : R.seat(Date.now(), +m[1]); who.pos.set(s.pos.x, s.pos.y, s.pos.z); who.to.copy(who.pos); who.group.position.copy(who.pos)
    const was = seats.get(who); seats.set(who, s.yaw)
    const turn = was === undefined ? 0 : Math.atan2(Math.sin(s.yaw - was), Math.cos(s.yaw - was))
    if (look !== undefined) look = was === undefined ? s.yaw : look + turn
    who.yaw = who.toYaw = look === undefined ? s.yaw : look; who.group.rotation.y = s.yaw; who.group.updateMatrixWorld(true); return look === undefined ? turn : look
  }
  return R
})()
if (typeof module !== 'undefined') module.exports = Tabby; else window.Tabby = Tabby
