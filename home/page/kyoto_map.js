// The setting out of Kyoto: its districts, lanes, water, hills and every building's place, in metres on the ball itself.
// A district is a sheet laid on the ball round its middle `c`: x runs with the sun (spring, summer, autumn, winter),
// z away from the station at the top. Used by whatever draws it, by the ground, by ../far.js and by the seats and uses.
'use strict'
const KyotoMap = (() => {
  const r = 32; const R = r + 1; const RAD = Math.PI / 180; const M = { r, R }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((q) => q / l) }
  const mix = (a, b, k) => a.map((q, i) => q + (b[i] - q) * k)
  Object.assign(M, { dot, cross, unit })
  M.way = (th, ph) => [Math.sin(th * RAD) * Math.sin(ph * RAD), Math.cos(th * RAD), Math.sin(th * RAD) * Math.cos(ph * RAD)]
  // from v along the tangent t for l metres: where one is, and what the direction d has become on the way
  const go = (v, t, l, d) => { const a = l / R; const c = Math.cos(a); const s = Math.sin(a); const w = v.map((q, i) => q * c + t[i] * s); if (!d) return w; const k = dot(d, t); const u = t.map((q, i) => q * c - v[i] * s); return [w, d.map((q, i) => q + (u[i] - t[i]) * k)] }
  M.go = go; M.apart = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) * R

  // ----- districts -----
  const sheet = (th, ph) => { const c = M.way(th, ph); return { c, x: [Math.cos(ph * RAD), 0, -Math.sin(ph * RAD)], z: [Math.cos(th * RAD) * Math.sin(ph * RAD), -Math.sin(th * RAD), Math.cos(th * RAD) * Math.cos(ph * RAD)] } }
  M.SHEETS = {
    eki: { c: [0, 1, 0], x: [1, 0, 0], z: [0, 0, 1] }, haru: sheet(62, 0), kiyo: sheet(118, 0), gion: sheet(60, 46), kamo: sheet(64, 97), take: sheet(118, 92),
    ogura: sheet(118, 172), kin: sheet(64, 180), yuki: sheet(62, 270), kado: sheet(64, 318), inari: sheet(118, 270), minami: { c: [0, -1, 0], x: [1, 0, 0], z: [0, 0, 1] }
  }
  // a spot of a sheet; a: which way something there looks, in degrees from z towards x
  M.spot = (key, x, z, a = 0) => {
    const s = M.SHEETS[key]; const l = Math.hypot(x, z); const f0 = [0, 1, 2].map((i) => s.z[i] * Math.cos(a * RAD) + s.x[i] * Math.sin(a * RAD)); if (l < 1e-6) return { v: s.c, f: f0 }
    const [v, f] = go(s.c, [0, 1, 2].map((i) => (s.x[i] * x + s.z[i] * z) / l), l, f0); return { v, f }
  }
  // the ball → the flat map the world is kept on, from the planet's middle; which way f looks there
  M.flat = (v) => { const s = Math.hypot(v[0], v[2]); const a = Math.atan2(s, v[1]); const k = s < 1e-9 ? 0 : a * r / s; return [v[0] * k, v[2] * k] }
  M.turn = (v, f) => { const s = Math.hypot(v[0], v[2]); if (s < 1e-9) return Math.atan2(f[0], f[2]); const t = [v[0] / s, 0, v[2] / s]; const u = [t[0] * v[1], -s, t[2] * v[1]]; const k = dot(f, u); return Math.atan2(f[0] + (t[0] - u[0]) * k, f[2] + (t[2] - u[2]) * k) }
  M.from = (x, z) => { const l = Math.hypot(x, z); const a = l / r; const k = l < 1e-9 ? 0 : Math.sin(a) / l; return [x * k, Math.cos(a), z * k] }
  M.put = (key, x, z, a) => { const { v, f } = M.spot(key, x, z, a); return [...M.flat(v), M.turn(v, f)] }
  // where v lies on a sheet
  M.on = (key, v) => { const s = M.SHEETS[key]; const c = dot(v, s.c); const x = dot(v, s.x); const z = dot(v, s.z); const l = Math.hypot(x, z); const k = l < 1e-9 ? 0 : Math.atan2(l, c) * R / l; return [x * k, z * k] }

  // ----- buildings: [district, x, z, looks to (degrees), half width, back, front, more] -----
  // The door is in front. h: how high its floor is above the ball; left out, it is as the ground lies there.
  const machiya = (n, ...at) => [`m${n}`, at]
  const S = M.SITES = {}
  const site = (key, [on, x, z, a, w, back, front = back, more = {}]) => { const { v, f } = M.spot(on, x, z, a); S[key] = { key, on, x, z, a, v, f, right: cross(v, f), w, back, front, ...more } }
  site('eki', ['eki', 0, 0, 0, 10.2, 8.9, 5, { h: 0 }])
  site('tsukimi', ['haru', 5.25, -13.6, -90, 2.7, 3.1, 3.1, { kind: 'shop' }]) // 月見庵
  site('kimono', ['haru', -5.25, -13.6, 90, 2.7, 3.1, 3.1, { kind: 'shop' }]) // 花ごろも
  site('pagoda', ['haru', 0, 0, 180, 4.4, 4.6, 4.8])
  site('satsuki', ['haru', -13.9, 0.1, 90, 3.3, 5.15, 5.15, { kind: 'home' }]) // 茶と古書 こもれび堂; the family lives behind it
  site('akane', ['gion', 5.3, -1.2, -90, 2.7, 3.1, 3.1, { kind: 'shop' }]) // 和傘 あかね
  site('shizuku', ['kin', -14.2, -9.5, 90, 2.7, 3, 3, { kind: 'shop' }]) // しずく堂
  site('toan', ['yuki', 5.2, 1.6, -90, 2.9, 3.2, 3.2, { kind: 'shop' }]) // 冬庵
  site('tsubaki', ['yuki', 5.6, -9.7, -90, 3.8, 3.6, 3.6, { kind: 'bath' }]) // つばき湯
  site('hojo', ['yuki', -10.4, -7.6, 0, 5.6, 2.9, 2.9, { kind: 'temple' }]) // the abbot's house over the garden of stones
  site('shino', ['kado', -1.6, 1.1, 180, 3.7, 6.2, 5.2, { kind: 'home' }])
  site('hondo', ['kiyo', 3, 5.4, 180, 6.4, 4.2, 4.4, { h: 6.6 }]) // the main hall behind the stage
  site('niomon', ['kiyo', -9, -6, 180, 2.5, 1.5, 1.5, { h: 5.9 }])
  site('kinkaku', ['kin', -1, -6.3, 0, 2.7, 2.4, 2.2, { h: 0 }])
  site('romon', ['inari', 0, -10.6, 180, 2.9, 1.7, 1.7])
  site('honden', ['inari', 0, -3.8, 180, 2.7, 2.5, 2.7])
  site('momiji', ['ogura', 1, 16.4, 180, 2.6, 1.9, 2, { h: 3.4 }]) // 紅葉亭, on stilts against its cliff (kyoto_maple.js)
  site('shoro', ['minami', 0, -10.6, 0, 2.3, 2.3, 2.3, { h: 0.15 }])
  site('okusha', ['inari', -2.6, 16, 180, 1.2, 1, 1.2, { h: 6.4 }])
  // the rows: town houses nobody goes into, wall to wall. [name, ...]: k chooses the front (kyoto_houses.js)
  const ROWS = [
    ['haru', 5.15, -9.3, -90, 1.5, 3], ['haru', -5.15, -9.3, 90, 1.5, 3],
    ['haru', -12.2, 5.9, 90, 2.1, 3], ['haru', -12.6, 10.6, 90, 2.2, 3], ['haru', -13.1, 15.4, 87, 2.1, 3], ['haru', -3.8, 15.4, -90, 2, 2.4], ['haru', -3.8, 10.6, -90, 2.2, 2.4],
    ['haru', -10.7, -10.4, 0, 2.1, 2.5], ['haru', -15.1, -10.4, 0, 2.1, 2.5],
    ['haru', 10.7, -2.2, -90, 2.1, 2.7], ['haru', 10.7, 2.5, -90, 2.3, 2.7], null, null, // (where the market street is now)
    ['gion', -5.2, -10.2, 90, 2.2, 3], ['gion', -5.2, -2.8, 90, 2.2, 3], ['gion', -5.2, 1.7, 90, 2.2, 3], ['gion', -5.2, 6.2, 90, 2.2, 3], ['gion', -5.2, 10.8, 90, 2.3, 3],
    ['gion', 5.2, -13, -90, 2.1, 3], ['gion', 5.2, -8.5, -90, 2.1, 3], ['gion', 5.2, 3.8, -90, 2.1, 3], ['gion', 5.2, 8.2, -90, 2.1, 3], ['gion', 5.2, 12.5, -90, 2.2, 3.05, 3.05, 'corner'],
    ['kamo', -10.8, -6.6, 90, 2.3, 2], ['kamo', -10.8, 0, 90, 2.3, 2.7], ['kamo', -10.8, 6.6, 90, 2.3, 2.7],
    ['kamo', 10.85, -5.4, -90, 2.2, 2.6], ['kamo', 10.8, -0.7, -90, 2.2, 2.6], ['kamo', 10.8, 4, -90, 2.2, 2.6], ['kamo', 10.9, 11.4, -90, 2.2, 2.6],
    ['ogura', -7.6, -11.5, 0, 2.2, 2.6], ['ogura', 7.2, -11.5, 0, 2.2, 2.6], ['ogura', 11.9, -11.4, 0, 2.2, 2.6],
    ['yuki', 5.2, 7, -90, 2.1, 3], ['yuki', 5.2, 11.4, -90, 2, 3], ['yuki', -5.2, 8.6, 90, 2.2, 3],
    ['kado', -7.5, -1.2, 180, 2, 2.9], ['kado', -6.3, -10.8, 0, 2.2, 2.6]
  ]
  ROWS.forEach((q, i) => { if (!q) return; const [k, at] = machiya(i, ...q.slice(0, 7)); site(k, at); S[k].kind = 'row'; S[k].n = i; S[k].corner = q[7] === 'corner' })

  // the covered market street over a stretch of 音羽 lane (kyoto_market.js): from z on, n shops to a side, `step` wide each
  const Q = M.SHOTEN = { on: 'haru', x: 6.5, z: 5, n: 5, step: 2.9 }
  for (let i = 0; i < 2 * Q.n; i++) { const west = i < Q.n; const k = 'mise' + i; site(k, [Q.on, Q.x + (west ? -3.35 : 3.35), Q.z + (i % Q.n + 0.5) * Q.step, west ? 90 : -90, Q.step / 2, 1.6, 2.1]); S[k].kind = 'mise'; S[k].n = i }
  M.arcade = (v, more = 0) => { if (dot(v, M.SHEETS[Q.on].c) < 0.7) return false; const [x, z] = M.on(Q.on, v); return Math.abs(x - Q.x) < 1.75 + more && z > Q.z - more && z < Q.z + Q.n * Q.step + more } // whether v is under its roof

  // ----- lanes: [half the width, what it is laid with, how high at each point (or null: as it comes), points] -----
  const at = (on, x, z) => M.spot(on, x, z).v
  const L = (name, w, laid, points) => ({ name, w, laid, v: points.map(([on, x, z]) => at(on, x, z)), h: points.map((p) => p[3]) })
  const around = (on, x, z, rx, rz, n = 20) => Array.from({ length: n + 1 }, (_, i) => [on, x + rx * Math.sin(i * 2 * Math.PI / n), z + rz * Math.cos(i * 2 * Math.PI / n)])
  M.LANES = [
    L('駅前', 1.5, 'stone', around('eki', 0, 0, 14.2, 14.2, 40)),
    L('八坂通', 1.9, 'stone', [['haru', 0, -22], ['haru', 0, -6.3]]),
    L('下河原', 1.35, 'stone', [['kado', 9, -6.4], ['haru', -18, -6.5], ['haru', -7, -6.3], ['haru', 0, -6.3], ['haru', 6.6, -6.3], ['gion', -11, -7], ['gion', 0, -6.4]]),
    L('二年坂', 1.45, 'stone', [['haru', -7, -5.6, 0], ['haru', -7, 2, 0.35], ['haru', -7.4, 8, 1.2], ['haru', -8.2, 15, 3.1], ['kiyo', -8.6, -14, 3.6], ['kiyo', -9, -8.4, 5.7], ['kiyo', -9, -3.6, 6.15], ['kiyo', -8, 1.5, 6.6]]),
    L('音羽', 1.1, 'stone', [['haru', 6.6, -5.9], ['haru', 6.6, 7], ['haru', 6.3, 15], ['kiyo', 7, -11.5], ['kiyo', 12.2, -5.6], ['kiyo', 12.4, -3.4]]),
    L('花見小路', 1.9, 'stone', [['gion', 0, -20.5], ['gion', 0, 17.4]]),
    L('先斗町', 0.75, 'stone', [['gion', 9.2, -5.15], ['kamo', -14.9, 0], ['kamo', -14.9, 15]]),
    L('路地', 0.62, 'stone', [['kamo', -14.9, -3.3], ['kamo', -7.7, -3.3]]), L('路地', 0.62, 'stone', [['kamo', -14.9, 3.3], ['kamo', -7.7, 3.3]]),
    L('路地', 0.6, 'stone', [['gion', 0, -5.15], ['gion', 9.2, -5.15]]),
    L('川端', 1.1, 'earth', [['eki', 14, 2], ['kamo', 6.9, -13], ['kamo', 6.8, 0], ['kamo', 6.9, 12], ['kamo', 8, 17]]),
    L('四条', 1.5, 'stone', [['gion', 0, 17.4], ['kamo', -14.9, 15], ['kamo', -5, 15.6], ['kamo', 6, 15.6], ['kamo', 15, 15.4], ['take', 14, -14]]),
    L('竹の道', 1.15, 'earth', [['kamo', -9, 15.4], ['take', -8.4, -13], ['take', -9, -6], ['take', -5, -0.6], ['take', 3, 1.4], ['take', 11, 1.2], ['take', 17, 1.6], ['ogura', -17, 5.6], ['ogura', -8, 5.4], ['ogura', 0, 5.4], ['ogura', 8, 5.6]]),
    L('嵐山', 1.3, 'stone', [['take', 14, -14], ['ogura', -14, -7.2], ['ogura', 0, -7], ['ogura', 14, -8.6], ['inari', -14, -15], ['inari', 0, -16]]),
    L('渡月橋', 1.35, 'stone', [['ogura', 0, -7], ['ogura', 0, 5.4]]),
    L('きぬかけの路', 1.4, 'stone', [['eki', 0, -14.2], ['kin', 5.4, -16.8]]),
    L('金閣の池', 0.95, 'earth', [['kin', 5.4, -16.8], ['kin', 6, -9], ['kin', 10.8, -3.6], ['kin', 11.4, 2], ['kin', 8, 8.2], ['kin', 0, 10.4], ['kin', -8, 8.2], ['kin', -10.6, 0], ['kin', -9.8, -9.2], ['kin', -6, -14], ['kin', 5.4, -15]]),
    L('紅葉坂', 0.95, 'stone', [['ogura', 0, 5.4, 0], ['ogura', -0.3, 8.6, 0.1], ['ogura', -2.2, 10.4, 0.45], ['ogura', -4.5, 12.2, 1.35], ['ogura', -4.9, 14.4, 2.4], ['ogura', -3.6, 15.9, 3.25], ['ogura', -1.9, 15.9, 3.4]]), L('紅葉坂', 0.7, 'earth', [['ogura', -0.3, 8.8, 0.12], ['ogura', 0.5, 9.5, 0.3], ['ogura', 3.6, 9.5, 0.35], ['ogura', 5.2, 9.9, 0.55]]),
    L('嵯峨', 1.2, 'stone', [['kin', 0, 10.4], ['kin', 0.6, 16], ['ogura', 0, -7]]),
    L('雪見通', 1.5, 'stone', [['yuki', 0, -21.6], ['yuki', 0, 16], ['inari', 0, -16]]),
    L('下河原', 1.3, 'stone', [['yuki', 0, -4.4], ['yuki', 10.6, -4.6], ['kado', -9, -6.4], ['kado', 9, -6.4]]),
    L('稲荷', 1.5, 'stone', [['inari', 0, -16, 0], ['inari', 0, -8, 0]]),
    L('千本鳥居', 0.95, 'stone', [['inari', 0, -9.2, 0], ['inari', 4.4, -8.6, 0.05], ['inari', 5.6, -3.4, 0.2], ['inari', 7, 0.8, 0.9], ['inari', 6.4, 5, 2], ['inari', 2.6, 7.4, 3.1], ['inari', -2, 7.6, 4.2], ['inari', -5.8, 9.6, 5.2], ['inari', -5.8, 13, 6.1], ['inari', -2.6, 13.6, 6.4]]),
    L('奥の道', 0.95, 'earth', [['inari', -2.6, 13.6, 6.4], ['inari', 1.6, 15.4, 6], ['inari', 3, 20, 3.4], ['inari', 1, 25, 0.6], ['minami', -12, 0, 0], ['minami', -5.4, 0, 0]]),
    L('清水裏', 0.95, 'earth', [['kiyo', -8, 1.5, 6.6], ['kiyo', -8.4, 8, 6.6], ['kiyo', -7, 14, 5.6], ['kiyo', -4, 20, 2.6], ['kiyo', -1, 25, 0.4], ['minami', 0, 8, 0], ['minami', 0, 5.4, 0]]),
    L('南', 0.95, 'earth', [['take', 0, 1], ['take', 1, 10], ['minami', 16, 0], ['minami', 5.4, 0]]), L('南', 0.95, 'earth', [['minami', 0, -5.4], ['minami', 0, -8.2]]),
    L('四季の輪', 1.2, 'earth', around('minami', 0, 0, 5.4, 5.4, 24))
  ]

  // ----- water: a band along points (half its width), or a pond of some circles -----
  const band = (...points) => ({ v: points.map(([on, x, z]) => at(on, x, z)), w: points.map((p) => p[3]) })
  M.RIVER = band(['kamo', 0, -17.5, 2.4], ['kamo', -0.3, -13, 3.6], ['kamo', 0, -6, 4], ['kamo', 0, 6, 4], ['kamo', 0.4, 15, 3.8], ['take', 4, -10, 3.7], ['take', 11, -6.4, 3.7], ['take', 20, -4, 3.8], ['ogura', -14, -1.4, 4], ['ogura', -6, -1, 4], ['ogura', 0, -1, 4], ['ogura', 8, -1.2, 4.2], ['ogura', 15, -1.6, 5.4])
  const pond = (on, ...circles) => circles.map(([x, z, w]) => [at(on, x, z), w])
  M.PONDS = { kyoko: pond('kin', [-5, 0.4, 4.4], [-1, -1, 4.6], [3.6, 0.4, 5.2], [6.6, 1, 3.6], [0, 3.4, 4.6], [-4, 3, 4]), momiji: pond('ogura', [1.7, 11, 1.65], [0.2, 12.5, 1.5], [3.1, 12.6, 1.7], [1.6, 13.4, 1.6]), otowa: pond('kiyo', [11.2, -1.6, 0.95]), kamoike: pond('kamo', [0, -17.6, 3]) }
  M.ISLES = [...pond('kin', [-3.4, 2.4, 1.25], [3.9, 1.4, 1.5], [0.6, 4.4, 0.6], [6.4, -1.2, 0.5])]
  M.STONES = Array.from({ length: 10 }, (_, i) => ({ on: 'kamo', x: -3.9 + i * 0.86, z: 9.8 + 0.22 * Math.sin(i * 1.9), k: ['square', 'turtle', 'square', 'plover', 'turtle', 'square', 'boat', 'turtle', 'square', 'square'][i] })) // across the river

  // ----- raised by hand: floors over a drop, which are no ground: a deck one walks on. [district, x0, z0, x1, z1, height] -----
  const level = (more) => (v) => Math.sqrt(R * R + (v[0] / v[1] * R) ** 2 + (v[2] / v[1] * R) ** 2) - R + more // the station stands level
  M.DECKS = [
    { key: 'home', on: 'eki', box: [-9.6, -5.75, 9.6, -2.35], h: level(0.6) }, { key: 'dan', on: 'eki', box: [-9.6, -2.35, 9.6, -1.85], h: level(0.3) }, // the platform and the step up to it
    { key: 'butai', on: 'kiyo', box: [-1.6, -5, 7.6, 1.3], h: 6.9 }, // the stage
    { key: 'yuka', on: 'kamo', box: [-7.9, -9.2, -4.35, 9.2], h: 0.3 }, // platforms over the river's edge
    { key: 'togetsu', on: 'ogura', box: [-1.4, -6.2, 1.4, 4.2], h: 0.5 }, { key: 'shijo', on: 'kamo', box: [-5.4, 14.1, 6.4, 17.1], h: 0.45 },
    { key: 'momiji', on: 'ogura', box: [-1.75, 12.3, 3.75, 15.7], h: 3.4 }, { key: 'beni', on: 'ogura', box: [0.35, 8.85, 3.7, 10.15], h: 0.42 }, // the veranda of 紅葉亭 and the red bridge below it
    { key: 'takebashi', on: 'kamo', box: [-5.2, -14.6, 5.2, -12.4], h: 0.35 }
  ]
  M.GRAVEL = { on: 'yuki', box: [-15.6, -3.7, -5.4, 3.3] } // the garden of stones
  M.YARDS = [{ on: 'inari', x: 0, z: -6, w: 4.2, d: 6.4 }, { on: 'kiyo', x: -2, z: 5, w: 10, d: 5 }, { on: 'haru', x: 0, z: 0, w: 4.9, d: 5 }] // strewn with fine pale gravel

  // ----- hills: [district, x, z, half wide, half long, height, how flat the top] -----
  M.HILLS = [['kiyo', -1.5, 8.5, 21, 15.5, 6.6, 0.56], ['kiyo', -9.4, -5, 10, 10, 5.6, 0.32], ['inari', -1.8, 13, 14, 12, 6.4, 0.24], ['ogura', -9, 15.5, 12, 9, 5.6, 0.1], ['ogura', 8, 16, 13, 9.5, 6.8, 0.1], ['ogura', 0, 22, 12, 8, 4.6, 0.1], ['take', -9, 9, 9, 7, 1.6, 0.2], ['kamo', 19.5, -2, 6.5, 14, 4.2, 0.1], ['yuki', -20.5, -4, 4.6, 11, 3, 0.1]]
  M.HOLLOW = ['kiyo', 4.4, -6.4, 9, 7.6] // the drop before the stage
  // ----- the places on the little map, the best known first: [name, x, z] from the planet's middle, where one stands before each -----
  const door = (key, more = 0.9) => { const s = S[key]; return M.flat(go(s.v, s.f, s.front + more)) }; const mark = (name, on, x, z) => [name, ...M.flat(at(on, x, z))]
  M.door = door
  M.MARKS = [mark('清水寺', 'kiyo', 3, -0.4), mark('八坂塔', 'haru', 0, -6.3), ['京都站', 0, 6.6], mark('伏见稻荷', 'inari', 0, -13.2), mark('金阁寺', 'kin', 0, 10.4), mark('渡月桥', 'ogura', 0, -7.2), mark('花见小路', 'gion', 0, 0), mark('鸭川飞石', 'kamo', 5.6, 9.8), mark('石庭', 'yuki', -10.4, -4.8), mark('红叶亭', 'ogura', -0.2, 7), mark('竹林小径', 'take', 3, 1.4), mark('二年坂', 'haru', -7.4, 8), // (where people live is on no map)
    ['月见庵', ...door('tsukimi')], ['和服店', ...door('kimono')], ['和伞铺', ...door('akane')], ['香与纸', ...door('shizuku')], ['汤豆腐', ...door('toan')], ['山茶汤', ...door('tsubaki')], mark('千本鸟居', 'inari', 6.6, 4), mark('川床', 'kamo', -8.6, 3.3), mark('音羽瀑布', 'kiyo', 12.4, -2.6), mark('四季之树', 'minami', 0, 5.4), mark('大梵钟', 'minami', 0, -7.6), mark('月见通商店街', 'haru', 6.5, 3.8)]
  return M
})()
if (typeof module !== 'undefined') module.exports = KyotoMap; else window.KyotoMap = KyotoMap
