// Those who take ほしわたり: grey like everybody who hurries past. They come up the steps before it is there, wait in line beside the
// doors, let the others out, get on, sit down, ride along and walk away over there. All by the clock alone (shinkansen.js), so a train
// always carries the same people as were seen getting in. The seats of you two, and those the residents like, stay free.
/* global Crowd, Planet, Shinkansen, THREE */
'use strict'
const BulletFolk = (() => {
  const S = Shinkansen; const { max, min, hypot, atan2, sin } = Math; const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  const PACE = 1.15; const BOARD = 11.5; const EVERY = 1.35; const AISLE = -0.23; const UP = 0.62 // the platform's height
  const WAY = S.WAIT + S.RIDE // from standing in one city to standing in the other
  const SEATS = [[0, 2, 3, 5, 7, 8, 10], [9, 11], [1, 2, 4, 6, 8, 9, 11]]; const KINDS = [['suit', 'long'], ['coat', 'office'], ['office', 'pack']]
  const DEEP = { tokyo: 4.12, kyoto: 4.85 } // how far from the middle of the track the platform ends, where the steps are
  const at = (path, d) => { // d blocks along [[along, across, height], ...] → where, which way, whether it is done
    for (let i = 0; i + 1 < path.length; i++) { const a = path[i]; const b = path[i + 1]; const l = hypot(b[0] - a[0], b[1] - a[1]); if (d <= l || i === path.length - 2) { const u = min(1, d / (l || 1)); return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, y: a[2] + (b[2] - a[2]) * u, yaw: atan2(b[0] - a[0], b[1] - a[1]), done: i === path.length - 2 && d >= l, gone: d } } d -= l }
  }
  const long = (path) => path.reduce((s, p, i) => s + (i ? hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0), 0)
  // person n of a car: when it lies on the way to `to`, T seconds after it came to the city it starts from; side: where the doors open there
  function person (car, n, dir, T, turn) {
    const [along, across] = S.SEATS[SEATS[car][n]]; const [from, to] = dir ? ['kyoto', 'tokyo'] : ['tokyo', 'kyoto']; const side = (c) => (c === 'tokyo' ? -1 : 1); const s = side(from); const e = side(to); const door = S.DOOR; const F = S.FLOOR; const deep = DEEP[from]; const lane = door - 0.62
    const come = -26 + (n * 7 + car * 3) % 17 + (n > 4 ? 14 : 0); const row = n // when one comes; the place in the line
    const slot = (k) => [lane - 0.05 * (k % 2), s * (1.95 + 0.46 * k), UP]; const arrive = [[lane - 0.9, s * (deep + 0.75), 0], [lane - 0.75, s * (deep - 0.1), UP], [slot(row)[0], s * (deep - 0.35), UP], slot(row)]
    const board = BOARD + n * EVERY; const seated = [along, across, F]; const inward = [slot(0), [door, s * 1.62, UP], [door, s * 1.12, F], [door, AISLE, F], [along, AISLE, F], [along, across - 0.02, F]]
    const sit = { sit: true, x: along, z: across, y: F - 0.03, yaw: dir ? -Math.PI / 2 : Math.PI / 2, seen: 1, walk: 0 }
    if (T < come) return null
    if (T < board) { // along to the line, then up in it as the others get in
      const a = at(arrive, (T - come) * PACE); const step = min(row, max(0, (T - BOARD + 0.35) / EVERY)); if (!a.done) return { ...a, walk: 1, seen: smooth(0, 1.2, T - come) }
      const p = slot(row - step); const w = step > 0 && step < row; return { x: p[0], z: p[1], y: UP, yaw: s > 0 ? Math.PI : 0, walk: w ? 0.8 : 0, seen: 1, gone: step * 0.46 }
    }
    if (T < WAY + 0.8) { const a = at(inward, (T - board) * PACE); if (!a.done) return { ...a, walk: 1, seen: 1 }; return sit }
    const out = T - WAY - 1.2 - ((n * 5) % 7) * 1.25; const outward = [seated, [along, AISLE, F], [door, AISLE, F], [door, e * 1.12, F], [door + 0.1, e * 1.62, UP], [door + 0.35, e * (DEEP[to] - 0.1), UP], [door + 0.4, e * (DEEP[to] + 0.75), 0], [door + 0.5, e * (DEEP[to] + 1.9), 0]]
    if (out < 0) return sit; const l = long(outward); const d = out * PACE; if (d > l) return null; const a = at(outward, d); return { ...a, walk: 1, seen: smooth(l, l - 1.4, d) }
  }
  const B = { person, SEATS }; let all = null; const Q = new THREE.Quaternion()
  function build (scene) { // (carry: a crowd is drawn where it says, without the sky's own x (planet.js), so that is taken off again)
    all = []; for (const train of [0, 1]) for (const dir of [0, 1]) for (const car of [0, 1, 2]) {
      const box = { train, dir, car, T: 0 }; const list = SEATS[car].map((seat, n) => ({ x: S.SEATS[seat][0], z: S.SEATS[seat][1], y: 0, kind: 'stand', figure: KINDS[(car + dir) % 3][n % 2], scale: 0.9 + 0.017 * ((n * 5 + car) % 5), move: () => person(car, n, dir, box.T) })); box.root = Crowd.indoors(list); box.root.userData.carry = new THREE.Matrix4().makeTranslation(-Planet.SKY, 0, 0); box.root.traverse((m) => { m.userData.far = true }); scene.add(box.root); all.push(box)
    }
  }
  // camera: where one looks from; near: how close it has to be
  B.tick = (scene, now, camera) => {
    if (!all) build(scene)
    for (const b of all) {
      const start = (now / 1000 + (b.train ? S.ROUND / 2 : 0) + (b.dir ? WAY : 0)) % S.ROUND; b.T = start > S.ROUND - 28 ? start - S.ROUND : start; b.root.visible = false; if (b.T > WAY + 24) continue
      const stands = b.T < S.WAIT ? (b.dir ? 'kyoto' : 'tokyo') : b.T >= WAY ? (b.dir ? 'tokyo' : 'kyoto') : ''; const l = S.line(); const q = stands ? S.on((stands === 'tokyo' ? l.from : l.to) + (1 - b.car) * S.STEP) : S.car(now, b.train, b.car); const p = b.root.position.set(q.pos[0], q.pos[1], q.pos[2]); if (p.distanceTo(camera) > 34) continue
      p.x += Planet.SKY; b.root.quaternion.copy(Q.set(...S.quat(q.dir, q.up, q.right))); b.root.visible = true; b.root.updateMatrixWorld(true); b.root.updateTime(now)
    }
  }
  void sin; return B
})()
window.BulletFolk = BulletFolk
