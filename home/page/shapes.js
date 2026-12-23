// The kit the story planets are made with. A Form collects shapes with smooth or edged corners
// and a colour that runs from low to high; at the end they become a few merged meshes. Everything
// in one Form stands straight and undistorted on the ball, at the spot it was made for
// (planet.js frame); what moves about is carried whole instead (`Shapes.mover`).
/* global THREE, Planet */
'use strict'
const Shapes = (() => {
  const S = {}
  const white = { vertexColors: true, side: THREE.DoubleSide }
  const MATS = {
    body: new THREE.MeshLambertMaterial(white),
    small: new THREE.MeshLambertMaterial({ ...white, opacity: 0.15 }), // little plants and pebbles: hardly any ink (ink.js goes by the opacity), or they would be black blots
    glow: new THREE.MeshBasicMaterial(white),
    glass: new THREE.MeshLambertMaterial({ ...white, transparent: true, opacity: 0.3, depthWrite: false }),
    shade: new THREE.MeshBasicMaterial({ color: 0x2a2440, transparent: true, opacity: 0.075, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  }
  const col = new THREE.Color(); const col2 = new THREE.Color()
  S.random = (seed) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647 }

  class Form {
    constructor () { this.parts = { body: [], small: [], glow: [], glass: [], shade: [] }; this.m = new THREE.Matrix4(); this.kind = 'body' }

    // Everything fn adds is moved there first.
    at (x, y, z, ry = 0, s = 1, fn) { if (typeof ry === 'function') { fn = ry; ry = 0 } else if (typeof s === 'function') { fn = s; s = 1 } return this.turn(x, y, z, 0, ry, 0, s, fn) }
    turn (x, y, z, rx, ry, rz, s, fn) {
      if (typeof s === 'function') { fn = s; s = 1 }
      const before = this.m; const size = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)
      this.m = before.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), size))
      fn(this); this.m = before; return this
    }

    as (kind, fn) { const k = this.kind; this.kind = kind; fn(this); this.kind = k; return this } // 'glow' | 'glass' | 'shade' | 'small': hardly any ink, for nets of thin bars

    // color: one, or [low, high]. edged: flat faces with sharp corners.
    add (geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, { edged = false, scale = null } = {}) {
      let g = geo.index ? geo.toNonIndexed() : geo
      if (edged) g.computeVertexNormals()
      const n = g.attributes.position.count; const c = new Float32Array(n * 3)
      if (Array.isArray(color)) {
        g.computeBoundingBox(); const { min, max } = g.boundingBox; const p = g.attributes.position
        for (let i = 0; i < n; i++) { col.set(color[0]).lerp(col2.set(color[1]), (p.getY(i) - min.y) / (max.y - min.y || 1)); col.toArray(c, i * 3) }
      } else { col.set(color); for (let i = 0; i < n; i++) col.toArray(c, i * 3) }
      if (g === geo) g = geo.clone()
      g.setAttribute('color', new THREE.BufferAttribute(c, 3))
      const s = scale ? new THREE.Vector3(...scale) : new THREE.Vector3(1, 1, 1)
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), s)); g.applyMatrix4(this.m)
      this.parts[this.kind].push(g); return this
    }

    // ----- shapes: size, colour, x, y, z of the middle, turns, {edged, scale} -----
    box (w, h, d, c, ...at) { return this.add(new THREE.BoxGeometry(w, h, d), c, ...at) }
    soft (w, h, d, r, c, ...at) { return this.add(rounded(w, h, d, Math.min(r, w / 2, h / 2, d / 2)), c, ...at) } // a box with round corners
rod (top, bottom, h, c, ...at) {
      const wide = Math.max(top, bottom); if (wide <= 1) return this.add(new THREE.CylinderGeometry(top, bottom, h, wide > 0.5 ? 28 : wide > 0.12 ? 16 : 8), c, ...at)
      const cap = (r, y, up) => { const all = []; for (let i = 0; i <= 5; i++) all.push(new THREE.Vector2(r * i / 5, y)); return up ? all.reverse() : all } // its flat ends in rings, to follow the ground
      return this.add(new THREE.LatheGeometry([...cap(bottom, -h / 2), new THREE.Vector2(bottom, -h / 2), new THREE.Vector2(top, h / 2), ...cap(top, h / 2, true)], 36), c, ...at)
    }
    cone (r, h, c, ...at) { return this.add(new THREE.ConeGeometry(r, h, r > 0.5 ? 24 : 12), c, ...at) }
    ball (r, c, ...at) { return this.add(new THREE.SphereGeometry(r, r > 0.8 ? 32 : r > 0.15 ? 18 : r > 0.05 ? 10 : 7, r > 0.8 ? 22 : r > 0.15 ? 12 : r > 0.05 ? 7 : 5), c, ...at) }
    egg (rx, ry, rz, c, x, y, z, a = 0, b = 0, d = 0) { const r = Math.max(rx, ry, rz); return this.add(new THREE.SphereGeometry(1, r > 0.8 ? 30 : r > 0.3 ? 20 : r > 0.1 ? 12 : 8, r > 0.8 ? 20 : r > 0.3 ? 13 : r > 0.1 ? 8 : 5), c, x, y, z, a, b, d, { scale: [rx, ry, rz] }) }
    dome (r, c, ...at) { return this.add(new THREE.SphereGeometry(r, r > 0.25 ? 30 : 14, r > 0.25 ? 12 : 6, 0, Math.PI * 2, 0, Math.PI / 2), c, ...at) }
    ring (r, thick, c, x, y, z, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(r, thick, thick > 0.05 ? 8 : 5, Math.max(6, Math.round(arc * (r > 0.8 ? 6 : r > 0.2 ? 4 : 2.6))), arc), c, x, y, z, rx, ry, rz) }
    lathe (points, c, x, y, z, rx, ry, rz, more) { return this.add(new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), ((r) => r > 0.6 ? 32 : r > 0.2 ? 18 : 10)(Math.max(...points.map(([r]) => r)))), c, x, y, z, rx, ry, rz, more) } // [[radius, height], ...] turned round y
    // a pipe along [[x, y, z], ...], from thick to thin
    tube (points, thick, c, thin = thick) {
      const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))); const long = points.length * 5; const g = new THREE.TubeGeometry(curve, long, 1, thick > 0.12 ? 10 : 6)
      const p = g.attributes.position; const round = (thick > 0.12 ? 10 : 6) + 1; const mid = new THREE.Vector3(); const v = new THREE.Vector3()
      for (let i = 0; i <= long; i++) { curve.getPointAt(i / long, mid); const r = thick + (thin - thick) * i / long; for (let k = 0; k < round; k++) { v.fromBufferAttribute(p, i * round + k).sub(mid).multiplyScalar(r).add(mid); p.setXYZ(i * round + k, v.x, v.y, v.z) } }
      return this.add(g, c)
    }

    // a flat shape from its outline [[x, y], ...], `deep` thick, with a soft edge
    plate (points, deep, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, edge = 0.02) {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map((p) => new THREE.Vector2(...p))), { depth: deep, bevelEnabled: edge > 0, bevelSize: edge, bevelThickness: edge, bevelSegments: 2 }); g.translate(0, 0, -deep / 2)
      return this.add(g, c, x, y, z, rx, ry, rz)
    }

    star (r, c, ...at) { return this.plate(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 + Math.PI / 2; const k = i % 2 ? r * 0.5 : r; return [Math.cos(a) * k, Math.sin(a) * k] }), r * 0.25, c, ...at) }
    // a lumpy stone, a cliff, a cloud of leaves: a ball pushed in and out
    rock (rx, ry, rz, c, x, y, z, { seed = 1, rough = 0.25, edged = true, fine = 2, ry: turn = 0 } = {}) {
      const g = new THREE.IcosahedronGeometry(1, fine); const p = g.attributes.position; const v = new THREE.Vector3()
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + rough * (Math.sin(v.x * 3.1 + seed * 1.7) * Math.cos(v.y * 2.7 + seed) + Math.sin(v.z * 4.3 + seed * 2.3 + v.x * 2) * 0.6) * 0.7; p.setXYZ(i, v.x * k * rx, v.y * k * ry, v.z * k * rz) }
      if (!edged) { const q = new THREE.SphereGeometry(1, 18, 12); const w = q.attributes.position; for (let i = 0; i < w.count; i++) { v.fromBufferAttribute(w, i); const k = 1 + rough * (Math.sin(v.x * 3.1 + seed * 1.7) * Math.cos(v.y * 2.7 + seed) + Math.sin(v.z * 4.3 + seed * 2.3 + v.x * 2) * 0.6) * 0.7; w.setXYZ(i, v.x * k * rx, v.y * k * ry, v.z * k * rz) } q.computeVertexNormals(); return this.add(q, c, x, y, z, 0, turn, 0) }
      return this.add(g, c, x, y, z, 0, turn, 0, { edged: true })
    }

    shade (r, x = 0, z = 0, rz = r) { return this.as('shade', () => { for (const k of [1.12, 0.96, 0.8, 0.6]) this.add(new THREE.RingGeometry(0, 1, r > 1 ? 28 : 18, r > 1 ? 6 : 1), 0xffffff, x, 0.02, z, -Math.PI / 2, 0, 0, { scale: [r * k, rz * k, 1] }) }) } // the soft shadow a thing stands in

    meshes () {
      const all = []
      for (const kind in this.parts) {
        const parts = this.parts[kind]; if (!parts.length) continue
        const g = join(parts); const m = new THREE.Mesh(g, MATS[kind]); m.userData.kind = kind; if (kind === 'glass') m.renderOrder = 6; all.push(m)
      }
      return all
    }

    group () { const g = new THREE.Group(); g.add(...this.meshes()); return g }
  }

  const made = new Map() // the same box is asked for again and again
  function rounded (w, h, d, r) {
    const big = Math.max(w, h, d); if (big < 0.1) return new THREE.BoxGeometry(w, h, d)
    const key = [w, h, d, r].map((x) => x.toFixed(3)).join(); if (made.has(key)) return made.get(key).clone()
    const n1 = big < 0.7 ? 3 : 6; const g = new THREE.BoxGeometry(w, h, d, n1, n1, n1); const p = g.attributes.position; const n = g.attributes.normal; const v = new THREE.Vector3(); const i = new THREE.Vector3()
    const squeeze = (x, half) => { const t = Math.max(-1, Math.min(1, x / half)); const k = half - r; const a = Math.abs(t); return Math.sign(t) * (a > 2 / 3 ? k + r * Math.min(1, (a - 2 / 3) * 3) : k * a * 1.5) }
    for (let k = 0; k < p.count; k++) {
      v.set(squeeze(p.getX(k), w / 2), squeeze(p.getY(k), h / 2), squeeze(p.getZ(k), d / 2))
      i.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z)))
      v.sub(i); if (v.lengthSq() < 1e-9) v.fromBufferAttribute(n, k); v.normalize(); n.setXYZ(k, v.x, v.y, v.z); v.multiplyScalar(r).add(i); p.setXYZ(k, v.x, v.y, v.z)
    }
    const flat = g.toNonIndexed(); if (made.size < 3000) made.set(key, flat); return flat.clone()
  }

  function join (parts) {
    const count = parts.reduce((n, p) => n + p.attributes.position.count, 0); const g = new THREE.BufferGeometry()
    for (const name of ['position', 'normal', 'color']) { const all = new Float32Array(count * 3); let i = 0; for (const p of parts) { all.set(p.attributes[name].array, i); i += p.attributes[name].array.length } g.setAttribute(name, new THREE.BufferAttribute(all, 3)) }
    return g
  }
  S.Form = Form
  S.form = (fn) => { const f = new Form(); fn(f); return f.group() } // a loose piece, to be moved by hand

  const LOW = 1.3; const follow = (h) => { const k = Math.max(0, Math.min(1, (h - 0.3) / (LOW - 0.3))); return 1 - k * k * (3 - 2 * k) }
  const spot = new THREE.Matrix4(); const LAID = {} // the same materials for what is on the ball already
  for (const k in MATS) { LAID[k] = MATS[k].clone(); LAID[k].defines = { ...LAID[k].defines, STRAIGHT: '' } }

  // One planet's scenery. put(dx, dz, ry, fn, {y, s}): fn(form) draws a thing standing there.
  // mover(fn(group) → tick(t, dt, night)): something alive; place it with group.position (dx, height, dz).
  class Scene {
    // mid: what dx, dz are counted from (her home counts from the world's own 0, 0). ground(x, z): how
    // high it is there, where it is not even; then y only says so when it is no whole number.
    constructor (key, mid = Planet.get(key).mid) { this.o = Planet.get(key); this.mid = mid; this.taken = []; this.list = { body: [], small: [], glow: [], glass: [], shade: [] }; this.fine = { body: [], small: [], glow: [], glass: [], shade: [] } // fine: too small to be seen from another planet
     ; this.movers = []; this.root = new THREE.Group() }
    put (dx, dz, ry, fn, { y = 0, s = 1 } = {}) {
      const x = this.mid[0] + dx; const z = this.mid[1] + dz; const f = new Form(); let wide = 0; let tall = 0; const done = []
      const lies = this.ground && Number.isInteger(y) ? this.ground(x, z) : 0; if (lies) y = lies - 64 // on a planet with hills and a shore: wherever the ground really is
      f.at(x, 64 + y, z, ry, s, fn); Planet.frame(x, 64 + y, z, spot)
      for (const m of f.meshes()) { // laid on the ball here and now; the light goes on falling as if it stood on top
        const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 7) { wide = Math.max(wide, Math.hypot(p.getX(i) - x, p.getZ(i) - z)); if (m.userData.kind !== 'shade') tall = Math.max(tall, p.getY(i) - 64 - y) }
        this.bed(p, x, y, z, lies); p.applyMatrix4(spot); done.push(m)
      }
      const list = wide < 1.3 ? this.fine : this.list; for (const m of done) list[m.userData.kind === 'body' && wide < 0.5 && tall < 0.75 ? 'small' : m.userData.kind].push(m.geometry)
      this.taken.push({ v: this.way(dx, dz), r: Math.min(wide, 6) }); return this
    }

    // The ground falls away from under whatever is flat below: what is near the ground follows it
    // down, more the lower it is, so that nothing hovers at its edges and all above stands straight.
    bed (p, x, y, z, lies = 0) {
      const R = this.o.r + 1 + y; const flat = this.o.upright.some(([x0, z0, x1, z1]) => x > x0 - 3 && x < x1 + 3 && z > z0 - 3 && z < z1 + 3) // near these the ground is not round
      const a = p.array; const top = 64 + y; let back = null; const v = new THREE.Vector3(); if (flat) back = new THREE.Matrix4().copy(spot).invert()
      for (let i = 0; i < a.length; i += 3) {
        const h = a[i + 1] - top; if (h > LOW) continue
        const dx = a[i] - x; const dz = a[i + 2] - z; const drop = flat ? top - Planet.bend(v.set(a[i], top, a[i + 2])).applyMatrix4(back).y : R - Math.sqrt(Math.max(0, R * R - dx * dx - dz * dz))
        a[i + 1] -= (drop + (lies ? lies - this.ground(a[i], a[i + 2]) : 0)) * follow(h)
      }
    }

    // Which way a spot lies from the middle of the ball, and back.
    way (dx, dz) { const x = this.mid[0] + dx - this.o.mid[0]; const z = this.mid[1] + dz - this.o.mid[1]; const far = Math.hypot(x, z); const a = far / this.o.r; const k = far > 1e-6 ? Math.sin(a) / far : 0; return new THREE.Vector3(x * k, Math.cos(a), z * k) }
    spot (v) { const a = Math.acos(Math.max(-1, Math.min(1, v.y))) * this.o.r; const k = a / (Math.hypot(v.x, v.z) || 1); return [v.x * k + this.o.mid[0] - this.mid[0], v.z * k + this.o.mid[1] - this.mid[1]] }

    settle (g) { // the same for the still parts of something alive
      const R = this.o.r + 1
      for (const c of g.children) if (c.position.lengthSq() + Math.abs(c.rotation.x) + Math.abs(c.rotation.y) + Math.abs(c.rotation.z) < 1e-9) for (const m of [c, ...c.children]) {
        if (!m.geometry || m.position.lengthSq() > 0) continue
        const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const h = p.getY(i); if (h < LOW) p.setY(i, h - (R - Math.sqrt(Math.max(0, R * R - p.getX(i) ** 2 - p.getZ(i) ** 2))) * follow(h)) }
      }
    }

    // Fills what is still empty, all round the ball: each thing goes where it is furthest from the
    // others. things: [{ r: how wide, n: how many, draw: (f, random, i) | move: (g, random, i) → tick,
    // s: [smallest, largest], y, solid: how high it stops people, where: (dx, dz, far) → may it be there }]
    // front: [[x, z, ry, s], ...] puts copies exactly there (from the planet's middle), back: the same, counted from the
    // point furthest away. These come first; n is then how many more are strewn (0 when it is left out).
    scatter (things, { seed = 1, free = () => true } = {}) {
      const random = S.random(seed); const R = this.o.r; const big = this.taken.filter((q) => q.r > 1.4); this.solids = this.solids || []
      const set = (thing, i, v, dx, dz, r, s, ry) => {
        const mark = this.taken.length
        if (thing.move) this.mover((g) => { g.position.set(dx, thing.y || 0, dz); g.rotation.y = ry; g.scale.setScalar(s); const tick = thing.move(g, random, i); this.settle(g); return tick }); else this.put(dx, dz, ry, (f) => thing.draw(f, random, i), { y: thing.y || 0, s })
        this.taken.length = mark; const own = { v, r, thing }; this.taken.push(own); if (r > 1.4) big.push(own)
        if (thing.solid) this.solids.push([Math.round(dx * 10) / 10, Math.round(dz * 10) / 10, Math.round(r * 8) / 10, Math.ceil(thing.solid * s)])
      }
      const fixed = (thing) => (thing.front || []).map((q) => [q, q[0], q[1]]).concat((thing.back || []).map((q) => { const l = Math.hypot(q[0], q[1]) || 1e-3; const k = (Math.PI * R - l) / l; return [q, q[0] * k, q[1] * k] }))
      for (const thing of things) fixed(thing).forEach(([q, dx, dz], i) => set(thing, i, this.way(dx, dz), dx, dz, thing.r * (q[3] || 1), q[3] || 1, q[2] || 0))
      for (const thing of things) for (let j = 0, had = fixed(thing).length; j < (thing.n === undefined ? (had ? 0 : 1) : thing.n); j++) {
        const i = had + j
        const s = thing.s ? thing.s[0] + (thing.s[1] - thing.s[0]) * random() : 1; const r = thing.r * s; let best = null; let most = -1; const same = big.concat(this.taken.filter((q) => q.thing === thing))
        for (let n = 0; n < (r > 1.4 ? 260 : 50); n++) {
          const y = 1 - 2 * random(); const a = random() * Math.PI * 2; const v = new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)); const [dx, dz] = this.spot(v); const far = Math.acos(y) * R
          if (!free(dx, dz, far, r) || (thing.where && !thing.where(dx, dz, far)) || this.taken.some((q) => v.angleTo(q.v) * R < q.r + r + 0.15)) continue
          const room = same.reduce((k, q) => Math.min(k, v.angleTo(q.v) * R - q.r), 99); if (room > most) { most = room; best = { v, dx, dz } }
        }
        if (!best) continue
        const ry = thing.face === undefined ? random() * Math.PI * 2 : thing.face; set(thing, i, best.v, best.dx, best.dz, r, s, ry)
      }
      return this
    }

    mover (make) { const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const tick = make(inner); S.carry(g); this.root.add(g); this.movers.push({ g, inner, tick }); return inner }
    finish () { // everything that stands still becomes one mesh a kind
      this.small = new THREE.Group(); this.root.add(this.small)
      for (const [lists, to] of [[this.list, this.root], [this.fine, this.small]]) for (const kind in lists) {
        const parts = lists[kind]; if (!parts.length) continue
        const m = new THREE.Mesh(join(parts), LAID[kind]); if (kind === 'glass') m.renderOrder = 6; to.add(m)
      }
      this.list = this.fine = null; return this.root
    }

    seen (camera, near) { // draws only what can be seen from there
      const [x, y, z] = this.o.space; const v = Scene.v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const r = this.o.r + 13; const wide = Math.tan(camera.fov * Math.PI / 360) * Math.max(1, camera.aspect); const deep = Math.max(0, -v.z)
      this.root.visible = v.z < r && Math.abs(v.x) < deep * wide * 1.05 + r * Math.sqrt(1 + wide * wide) && Math.abs(v.y) < deep * wide * 1.05 + r * Math.sqrt(1 + wide * wide); this.small.visible = near || v.length() < r + 40
    }

    tick (t, dt, night) {
      for (const m of this.movers) { if (m.tick) m.tick(t, dt, night); const p = m.inner.position; S.move(m.g, this.mid[0] + p.x, 64, this.mid[1] + p.z, this.mid) }
    }
  }
  Scene.v = new THREE.Vector3(); S.Scene = Scene

  // ----- carried whole: people, animals, whatever moves -----
  // carry(object): from now on its place on the ball is what move() says, for all of it at once.
  S.carry = (o) => {
    const m = o.userData.carry = o.userData.carry || new THREE.Matrix4()
    const own = new Map() // what shares a material goes on sharing one
    o.traverse((c) => {
      if (!c.material || (c.material.defines && 'CARRIED' in c.material.defines)) return
      if (!own.has(c.material)) own.set(c.material, Planet.carried(c.material, m)); c.material = own.get(c.material)
    })
    return o
  }
  const inner = new THREE.Matrix4()
  // mid: its children are at dx, dy, dz from there, as a Scene's movers are.
  S.move = (o, x, y, z, mid = null) => {
    Planet.frame(x, y, z, o.userData.carry)
    if (mid) { o.userData.carry.multiply(inner.makeTranslation(mid[0], 64, mid[1])) }
  }
  return S
})()
window.Shapes = Shapes
