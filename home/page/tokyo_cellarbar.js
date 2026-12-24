// A bar under Ginza, of the kind with eight seats and no menu: black stone, brass, one long board of oak, bottles lit from behind, a
// ball of ice cut by hand, a record turning. Where one sits and what one does there are plain numbers, for node too.
/* global CellarWay, Crowd, THREE */
'use strict'
const CellarBar = (() => {
  const half = 2.6; const long = 3.4
  const SOLID = [[-2.42, -0.4, 0.2, 3.0], [-1.2, -0.5, 0.28, 2.32], [-1.85, 1.74, 0.75, 0.09], [-1.85, -2.76, 0.75, 0.09], [2.2, -1.75, 0.4, 0.86], [2.2, 0.55, 0.4, 0.86], [1.42, -1.75, 0.24, 0.24], [1.42, 0.55, 0.24, 0.24], [0.75, -3.14, 0.78, 0.24], [2.3, 2.75, 0.26, 0.4]] // bottles, the board, its two ends, sofas and their tables, the records, a vase
  const say = (at, from, what, does, pose, item, secs, ...told) => ({ at, from, say: what, does: '在银座的地下酒吧' + does, pose, item, secs, told })
  const seat = (x, z, look, what, does, more) => ({ at: [x, more.y, z], look, say: what, does: '坐在银座地下酒吧' + does, pose: more.pose || 'sit', ...(more.item ? { item: more.item } : {}) })
  const SEATS = [...[-2.1, -1.2, -0.3, 0.6].map((z) => seat(-0.68, z, [-1, 0], '坐到吧台前', '的吧台前，看酒保凿冰', { y: 0.72, pose: 'sit+tea', item: 'soda' })), ...[-2.1, -1.4, 0.2, 0.9].map((z) => seat(2.06, z, [-1, 0], '坐进沙发', '的丝绒沙发里听唱片', { y: 0.44 }))]
  const USES = [
    say([-1.0, 1.1], 1.3, '点一杯特调', '点了一杯特调', 'tea', 'soda', 8, '没有菜单。他问了句“今天过得怎么样”，端来一杯蓝色的。', '冰球里冻着一片紫苏叶。', '杯子很薄，薄得能听见碰杯声停在空气里。', '柚子皮在火苗上一拧，香味先到了。'),
    say([-1.0, -0.8], 1.25, '看凿冰', '看酒保凿冰球', 'think', '', 8, '方的，八角的，圆的。三分钟，一颗月亮。', '冰屑落在黄铜槽里，声音像很远的风铃。'),
    say([0.75, -2.95], 1.25, '换一张唱片', '换了一张爵士唱片', 'read', 'book', 7, '针落下去，先是沙沙的雨，然后才是贝斯。', '封套上写着 1958，比这里所有人都年长。', '小号吹到一半，没有人说话。'),
    say([2.3, 2.75], 1.2, '看插花', '看门口的插花', 'peer', '', 5, '一枝白梅，一块石头，剩下的都是留白。', '花瓶底下压着今天的日期。')
  ]
  const B = { key: 'bar', half, long, SOLID, SEATS, USES, song: 'tokyo.bar' }
  if (typeof window === 'undefined') return B

  const pm = [-1, 1]; const Q = Math.PI / 2; const row = (n, fn) => { for (let i = 0; i < n; i++) fn(i - (n - 1) / 2, i) }
  const STONE = [0x14171e, 0x2b313c]; const SLAB = [0x1d222c, 0x39424f]; const BRASS = [0x9a7436, 0xe2bd76]; const OAK = [0x4a2f20, 0x80553a]; const NIGHT = [0x1b2a44, 0x32496e]; const PEARL = [0xb9c2cc, 0xf0f3f6]; const HONEY = 0xffd58a; const MOON = 0xdfeaff
  const lit = (f, ...b) => f.as('glow', () => f.box(...b)); const small = (f, fn) => f.as('small', fn)
  const soft = (f, w, h, d, c, x, y, z, ...t) => f.soft(w, h, d, Math.min(w, h, d) * 0.4, c, x, y, z, ...t)
  const style = {
    wall: STONE, trim: 0xb58f52, step: [0x232933, 0x3c4553], nose: HONEY, rail: 0xc9a468, upper: { kind: 'fins', n: 3, wall: 0xc4ccd4, trim: 0xb39a72 },
    lintel: (f) => { f.at(0, 0.6, -1.66, () => { f.box(1.5, 0.02, 0.02, 0xc9a468, 0, 0.13, 0.02).box(1.5, 0.02, 0.02, 0xc9a468, 0, -0.13, 0.02); f.sign({ t: '月 の 裏', at: [0, 0, 0.03], w: 0.8, h: 0.2, bg: null, fg: '#ffe4b0', dots: 220 }) }); lit(f, 1.7, 0.02, 0.03, HONEY, 0, -0.52, -1.84) },
    side: (f, s) => f.at(s * 0.95, 0, 0, -s * Q, () => { // slabs of black stone with a thin line of brass, lamps set in low by the steps
      row(6, (a) => { const x = s * a * 0.62 * -1; f.box(0.012, 3.0, 0.012, 0xb58f52, x, -0.1, 0.006) })
      row(6, (a, i) => { const z = 1.0 - i * 0.62; const y = 0.05 - (1.3 - z) * 0.795 + 0.42; const x = -s * z * -1; f.box(0.2, 0.1, 0.03, 0xc9a468, x, y, 0.012); lit(f, 0.16, 0.06, 0.012, HONEY, x, y, 0.032) })
    }),
    front: (f) => { // hardly a sign at all: a stone front, a slit of light, a round brass plate
      f.box(2.62, 0.62, 0.08, SLAB, 0, 2.42, 2.31); row(5, (a) => f.box(0.008, 2.7, 0.01, 0xb58f52, a * 0.6, 2.42, 2.36, 0, 0, Q)); lit(f, 1.86, 0.03, 0.03, HONEY, 0, 2.1, 2.27)
      for (const s of pm) { f.box(0.3, 2.7, 0.05, SLAB, s * 1.14, 1.36, 2.24); f.box(0.03, 2.1, 0.05, BRASS, s * 0.985, 1.05, 2.25) }
      f.as('glow', () => f.sign({ t: '月の裏', at: [0, 2.44, 2.37], w: 0.95, h: 0.3, bg: null, fg: '#ffe9c4', dots: 240 }))
      f.at(1.14, 1.5, 2.28, () => { f.rod(0.12, 0.12, 0.02, BRASS, 0, 0, 0, Q); f.sign({ t: 'BAR', at: [0, 0, 0.016], w: 0.17, h: 0.09, bg: null, fg: '#2b313c', dim: true }); f.box(0.05, 0.03, 0.12, BRASS, 0, 0.3, 0.05); f.as('glow', () => f.ball(0.045, HONEY, 0, 0.24, 0.1)) })
      f.sign({ t: 'B1', at: [-1.14, 1.5, 2.275], w: 0.2, h: 0.14, bg: null, fg: '#e2bd76', dim: true })
      f.at(-1.02, 0, 2.62, () => { f.box(0.26, 0.4, 0.26, SLAB, 0, 0.2, 0); for (let i = 0; i < 6; i++) f.at(0, 0.4, 0, i * 1.05, () => f.turn(0, 0, 0, 0.22, 0, 0, () => f.egg(0.045, 0.32, 0.015, [0x3f6f55, 0x86b08a], 0, 0.28, 0))) })
      f.box(1.8, 0.02, 0.5, [0x2b313c, 0x39424f], 0, 0.052, 2.05)
    }
  }
  B.house = (f, v) => CellarWay.house(f, v, style)
  const glassware = (f, x, y, z, k) => f.as('glass', () => { if (k % 3 === 0) { f.rod(0.045, 0.012, 0.06, 0xe4f2f8, x, y + 0.14, z); f.rod(0.005, 0.005, 0.1, 0xe4f2f8, x, y + 0.06, z); f.rod(0.03, 0.03, 0.006, 0xe4f2f8, x, y + 0.004, z) } else f.rod(0.036, 0.032, k % 3 === 1 ? 0.09 : 0.14, 0xe4f2f8, x, y + (k % 3 === 1 ? 0.045 : 0.07), z) })

  B.build = (f) => {
    CellarWay.shell(f, B, { floor: [0x1d222c, 0x2d3440], wall: STONE, ceil: [0x171b23, 0x232935], trim: 0x8a6a3a })
    f.as('room', () => {
      small(f, () => { row(5, (a) => row(7, (b) => { f.turn(a * 1.0, 0.003, b * 0.98, 0, Q / 2, 0, () => f.box(0.1, 0.004, 0.1, 0xb58f52, 0, 0, 0)) })); row(6, (a) => f.box(0.008, 0.004, 6.7, 0x3c4553, a * 1.0, 0.002, 0)); row(8, (a) => f.box(5.1, 0.004, 0.008, 0x3c4553, 0, 0.002, a * 0.98)) })
      for (const s of pm) lit(f, 0.03, 0.02, 6.5, HONEY, s * 2.5, 2.7, 0); row(6, (a) => f.box(5.1, 0.09, 0.1, OAK, 0, 2.69, a * 1.06))
      // the wall of bottles, lit from behind, a brass ladder on its rail
      f.at(-2.56, 0, -0.5, Q, () => {
        f.box(5.0, 0.86, 0.36, OAK, 0, 0.43, 0.2).box(5.0, 0.04, 0.42, SLAB, 0, 0.88, 0.2); lit(f, 4.9, 1.52, 0.02, [0xc98f45, 0xffe2a8], 0, 1.68, 0.02)
        for (const x of [-2.5, -1.25, 0, 1.25, 2.5]) f.box(0.05, 1.7, 0.28, OAK, x, 1.72, 0.15); for (const y of [0.92, 1.3, 1.68, 2.06, 2.5]) f.box(5.0, 0.03, 0.28, y > 2.4 ? OAK : BRASS, 0, y, 0.15)
        const GLASS = [0x8a4a22, 0xd9a24a, 0x2f6a58, 0xe8eef2, 0x3f6aa0, 0xb03a3a, 0x5a3a6a, 0xc9d6a0]
        for (const [j, y] of [0.94, 1.32, 1.7, 2.08].entries()) row(38, (a, i) => { const x = a * 0.128; if (Math.abs((x + 6.25) % 1.25) < 0.06 || Math.abs((x + 6.25) % 1.25) > 1.19) return; const c = GLASS[(i * 5 + j * 3 + (i >> 2)) % 8]; const h = 0.15 + ((i * 7 + j) % 4) * 0.018; const r = 0.03 + ((i + j) % 3) * 0.006; if ((i + j) % 5 === 0) f.box(r * 1.9, h, r * 1.5, c, x, y + h / 2, 0.16); else f.rod(r, r, h, c, x, y + h / 2, 0.16); f.rod(0.011, r * 0.7, 0.07, c, x, y + h + 0.034, 0.16); f.rod(0.013, 0.013, 0.02, 0x1d222c, x, y + h + 0.078, 0.16); small(f, () => f.box(r * 1.5, h * 0.4, 0.004, PEARL, x, y + h * 0.42, 0.16 + r + 0.001)) })
        f.box(4.9, 0.025, 0.025, BRASS, 0, 2.32, 0.34); f.turn(1.5, 1.2, 0.44, -0.12, 0, 0, () => { for (const s of pm) f.rod(0.014, 0.014, 2.3, BRASS, s * 0.18, 0, 0); row(7, (a) => f.box(0.36, 0.02, 0.05, OAK, 0, a * 0.3, 0)) })
      })
      // one board of oak four metres long on black stone, a brass rail for the feet, a trough of ice
      f.at(-1.2, 0, -0.5, () => {
        f.box(0.42, 1.0, 4.62, STONE, 0, 0.5, 0); small(f, () => row(23, (a) => f.box(0.012, 0.9, 0.03, 0x9a7436, 0.215, 0.5, a * 0.2))); f.box(0.6, 0.075, 4.72, [0x6a4329, 0xa9744a], 0.02, 1.03, 0); small(f, () => { for (const x of [-0.16, 0, 0.17]) f.box(0.006, 0.002, 4.6, 0x5a3822, x, 1.069, 0) }); f.box(0.62, 0.014, 4.74, BRASS, 0.02, 0.985, 0); lit(f, 0.02, 0.02, 4.5, HONEY, 0.23, 0.96, 0)
        f.rod(0.02, 0.02, 4.5, BRASS, 0.34, 0.18, 0, Q); row(6, (a) => f.box(0.14, 0.02, 0.02, BRASS, 0.28, 0.18, a * 0.8))
        for (const [k, z] of [-1.6, -0.7, 0.2, 1.1].entries()) { f.box(0.13, 0.006, 0.13, STONE, 0.12, 1.071, z); f.as('glass', () => f.rod(0.045, 0.04, 0.1, 0xe4f2f8, 0.12, 1.124, z)); f.rod(0.038, 0.035, 0.05, [0x5fa8d8, 0xe0a040, 0xd8708a, 0xbfe0c8][k], 0.12, 1.102, z); f.ball(0.03, 0xf4fbff, 0.12, 1.135, z) }
        f.at(-0.14, 1.07, -0.3, () => { f.box(0.26, 0.03, 0.4, BRASS, 0, 0.01, 0); f.ball(0.075, [0xcfe6f4, 0xffffff], 0, 0.1, 0.08); f.rock(0.11, 0.1, 0.11, 0xe4f4fc, 0.02, 0.06, -0.1, { fine: 0, seed: 3 }); f.box(0.02, 0.012, 0.2, 0xb9c2cc, 0.1, 0.03, 0.0, 0, 0.4) })
        for (const [i, z] of [0.7, 0.82, 0.95].entries()) f.rod(0.036, 0.05, 0.2 - i * 0.02, [0xb9c2cc, 0xf4f7fa], -0.14, 1.17 - i * 0.01, z); f.rod(0.05, 0.05, 0.12, BRASS, -0.14, 1.13, 1.5); for (let i = 0; i < 5; i++) f.box(0.006, 0.2, 0.006, 0xc9a468, -0.14 + 0.02 * Math.cos(i * 1.3), 1.24, 1.5 + 0.02 * Math.sin(i * 1.3), 0.06, 0, 0.05 * (i - 2))
        row(8, (a, i) => glassware(f, -0.16, 1.07, -1.9 + i * 0.12, i))
        f.box(1.5, 1.0, 0.16, STONE, -0.65, 0.5, 2.24).box(1.5, 0.06, 0.2, [0x6a4329, 0xa9744a], -0.65, 1.03, 2.24).box(1.5, 1.0, 0.16, STONE, -0.65, 0.5, -2.26).box(1.5, 0.06, 0.2, [0x6a4329, 0xa9744a], -0.65, 1.03, -2.26)
      })
      // glasses hung over the board, three small lamps of alabaster
      f.at(-1.2, 2.3, -0.5, () => { f.box(0.36, 0.03, 4.2, BRASS, 0, 0.1, 0); for (const s of pm) f.rod(0.008, 0.008, 0.34, 0xc9a468, 0, 0.28, s * 1.9); f.as('glass', () => row(24, (a) => { f.rod(0.03, 0.03, 0.006, 0xe4f2f8, 0.08, 0.08, a * 0.17); f.rod(0.005, 0.005, 0.09, 0xe4f2f8, 0.08, 0.04, a * 0.17); f.rod(0.02, 0.045, 0.09, 0xe4f2f8, 0.08, -0.05, a * 0.17) })) })
      for (const z of [-2, -0.5, 1]) { small(f, () => f.rod(0.006, 0.006, 0.7, 0xc9a468, -0.85, 2.35, z)); f.rod(0.02, 0.05, 0.05, BRASS, -0.85, 1.99, z); f.as('glow', () => f.egg(0.07, 0.09, 0.07, 0xfff0cf, -0.85, 1.9, z)) }
      for (const z of [-2.1, -1.2, -0.3, 0.6]) f.at(-0.68, 0, z, () => { soft(f, 0.38, 0.1, 0.38, NIGHT, 0, 0.69, 0); f.rod(0.19, 0.19, 0.02, BRASS, 0, 0.635, 0); f.rod(0.022, 0.022, 0.62, BRASS, 0, 0.32, 0); f.ring(0.13, 0.01, 0xc9a468, 0, 0.24, 0, Q); f.rod(0.16, 0.17, 0.02, BRASS, 0, 0.012, 0) })
      // sofas of midnight velvet in niches of ribbed stone
      for (const z of [-1.75, 0.55]) {
        f.at(2.54, 0, z, -Q, () => { small(f, () => row(24, (a) => f.rod(0.036, 0.036, 2.3, SLAB, a * 0.08, 1.2, 0.02))); f.box(2.0, 0.03, 0.08, BRASS, 0, 2.36, 0.04); lit(f, 1.9, 0.02, 0.03, HONEY, 0, 2.33, 0.06); f.at(0, 1.62, 0.07, () => { f.box(0.86, 0.6, 0.03, BRASS, 0, 0, 0); f.box(0.8, 0.54, 0.02, z < 0 ? [0x101a30, 0x2c4672] : [0x2c3c58, 0x8fa6c4], 0, 0, 0.012); f.as('glow', () => f.ball(0.1, MOON, z < 0 ? 0.16 : -0.14, 0.07, -0.04)); f.box(0.8, 0.14, 0.012, 0x0c1424, 0, -0.2, 0.022) }) })
        f.at(2.2, 0, z, -Q, () => { f.box(1.7, 0.12, 0.66, 0x14171e, 0, 0.08, 0); soft(f, 1.72, 0.3, 0.72, NIGHT, 0, 0.29, 0.02); soft(f, 1.72, 0.6, 0.2, NIGHT, 0, 0.62, -0.27); small(f, () => row(9, (a) => f.ball(0.014, 0xc9a468, a * 0.18, 0.72, -0.165))); for (const s of pm) soft(f, 0.16, 0.5, 0.74, NIGHT, s * 0.85, 0.4, 0.02) })
        f.at(1.42, 0, z, () => { f.rod(0.24, 0.24, 0.03, SLAB, 0, 0.52, 0); f.ring(0.24, 0.012, 0xc9a468, 0, 0.52, 0, Q); f.rod(0.02, 0.02, 0.5, BRASS, 0, 0.26, 0); f.rod(0.15, 0.16, 0.02, BRASS, 0, 0.012, 0); f.as('glass', () => f.rod(0.05, 0.04, 0.09, 0xffe2b0, 0.06, 0.58, 0.04)); f.as('glow', () => f.egg(0.012, 0.028, 0.012, 0xffc668, 0.06, 0.58, 0.04)); glassware(f, -0.09, 0.535, -0.05, 0); f.rod(0.05, 0.03, 0.03, BRASS, -0.06, 0.55, 0.12); for (let i = 0; i < 4; i++) f.ball(0.016, 0x9a6a3a, -0.06 + 0.02 * Math.cos(i * 1.6), 0.572, 0.12 + 0.02 * Math.sin(i * 1.6)) })
      }
      // records and the machine that plays them; behind it a moon of alabaster, lit
      f.at(0.75, 0, -3.14, () => {
        f.box(1.54, 0.72, 0.44, OAK, 0, 0.36, 0).box(1.6, 0.04, 0.5, SLAB, 0, 0.74, 0); for (const x of [-0.5, 0, 0.5]) { f.box(0.46, 0.4, 0.02, 0x14171e, x, 0.42, 0.215); small(f, () => row(15, (a, i) => f.box(0.02, 0.34 + (i % 3) * 0.012, 0.02, [0x9aa8b6, 0x32496e, 0xb58f52, 0x7a3a3a, 0xe6e2d8][(i * 3 + Math.round(x * 4) + 8) % 5], x + a * 0.028, 0.41, 0.23))) }
        f.box(0.5, 0.09, 0.38, OAK, -0.36, 0.805, 0.0); f.rod(0.16, 0.16, 0.02, BRASS, -0.4, 0.86, 0); f.rod(0.012, 0.012, 0.06, BRASS, -0.17, 0.88, -0.12); f.box(0.012, 0.012, 0.22, 0xe2bd76, -0.22, 0.9, -0.02, 0, 0.4); f.rod(0.016, 0.016, 0.02, BRASS, -0.17, 0.86, 0.14)
        for (const s of [0.18, 0.62]) { f.box(0.26, 0.42, 0.26, OAK, s, 0.97, -0.02); f.rod(0.085, 0.085, 0.01, 0x14171e, s, 0.9, 0.112, Q); f.ring(0.088, 0.008, 0xc9a468, s, 0.9, 0.114); f.rod(0.04, 0.04, 0.01, 0x14171e, s, 1.09, 0.112, Q) }
        f.at(0, 1.78, -0.18, () => { f.ring(0.52, 0.02, 0xc9a468, 0, 0, 0.02); f.as('glow', () => f.rod(0.5, 0.5, 0.02, [0xcfdcf0, 0xffffff], 0, 0, 0, Q)); small(f, () => { for (const [x, y, r] of [[-0.18, 0.14, 0.1], [0.14, 0.2, 0.06], [0.1, -0.12, 0.13], [-0.2, -0.2, 0.05], [0.3, 0.04, 0.04]]) f.rod(r, r, 0.004, [0xb4c4dc, 0xd4e0f0], x, y, 0.013, Q) }) })
      })
      f.at(-1.5, 0, -3.3, () => { small(f, () => row(20, (a) => f.box(0.04, 2.6, 0.05, OAK, a * 0.1, 1.3, 0))) }); f.at(2.0, 0, -3.3, () => { small(f, () => row(10, (a) => f.box(0.04, 2.6, 0.05, OAK, a * 0.1, 1.3, 0))) })
      // by the way in: a branch of plum in a stone vase, a stand for coats
      f.at(2.3, 0, 2.75, () => { f.box(0.44, 0.62, 0.72, SLAB, 0, 0.31, 0); lit(f, 0.02, 0.02, 0.7, HONEY, -0.23, 0.6, 0); f.lathe([[0.05, 0], [0.12, 0.08], [0.13, 0.18], [0.06, 0.28], [0.07, 0.33]], PEARL, 0, 0.62, 0); f.tube([[0, 0.9, 0], [-0.06, 1.15, 0.05], [-0.18, 1.36, 0.02], [-0.14, 1.66, -0.14]], 0.014, 0x4a2f20); f.tube([[-0.1, 1.24, 0.04], [-0.05, 1.42, 0.2], [-0.12, 1.54, 0.34]], 0.01, 0x4a2f20); for (const [x, y, z] of [[-0.06, 1.18, 0.07], [-0.18, 1.36, 0.04], [-0.16, 1.5, -0.05], [-0.14, 1.64, -0.13], [-0.06, 1.42, 0.2], [-0.12, 1.54, 0.33], [-0.09, 1.48, 0.27]]) f.ball(0.032, 0xffffff, x, y, z) })
      f.at(-2.2, 0, 2.7, () => { f.rod(0.16, 0.17, 0.02, BRASS, 0, 0.012, 0); f.rod(0.016, 0.016, 1.7, BRASS, 0, 0.86, 0); for (let i = 0; i < 5; i++) f.at(0, 1.62, 0, i * 1.257, () => f.box(0.012, 0.012, 0.18, 0xc9a468, 0, 0.03, 0.09, -0.4)); soft(f, 0.36, 0.8, 0.2, [0x32496e, 0x52709c], 0.05, 1.16, 0.14); f.rod(0.14, 0.14, 0.02, 0x232933, -0.02, 1.72, 0); f.rod(0.08, 0.085, 0.1, 0x232933, -0.02, 1.77, 0) })
      f.sign({ t: '静かに、ゆっくり。', at: [1.7, 1.7, long - 0.05], w: 1.0, h: 0.16, bg: null, fg: '#e2bd76', dim: true, ry: 2 * Q })
    })
  }
  B.move = (g) => { // the record turns, the flames tremble, somebody shakes a drink
    if (typeof document === 'undefined') return () => {}
    g.userData.passes = true; const people = Crowd.indoors([{ x: -1.8, z: -0.9, kind: 'clerk', y: 0, yaw: Q, figure: 'clerk' }, { x: 0.15, z: -2.62, kind: 'phone', y: 0, yaw: Math.PI, scale: 0.95 }, { x: 0.5, z: 1.7, kind: 'phone', y: 0, yaw: -2.2, scale: 0.92 }]); g.add(people)
    const disc = window.Shapes.form((f) => { f.rod(0.15, 0.15, 0.008, 0x0c0f15, 0, 0, 0); f.rod(0.05, 0.05, 0.01, 0xb03a3a, 0, 0.001, 0); small(f, () => { for (const r of [0.08, 0.105, 0.13]) f.ring(r, 0.002, 0x39424f, 0, 0.005, 0, Q); f.box(0.02, 0.004, 0.012, PEARL, 0.03, 0.007, 0) }) }); disc.position.set(0.35, 0.876, -3.14); g.add(disc)
    const halo = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb75a).convertSRGBToLinear(), transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }); const flames = [-1.75, 0.55].map((z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), halo); m.position.set(1.48, 0.6, z + 0.04); m.renderOrder = 7; g.add(m); return m })
    return (t, dt) => { if (!g.parent || !g.parent.visible) return; people.updateTime(); disc.rotation.y -= dt * 3.49; flames.forEach((m, i) => m.scale.setScalar(1 + 0.08 * Math.sin(t * 9 + i * 2) + 0.05 * Math.sin(t * 23 + i))) }
  }
  return B
})()
if (typeof module !== 'undefined') module.exports = CellarBar; else window.CellarBar = CellarBar
