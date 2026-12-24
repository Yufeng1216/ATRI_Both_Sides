// 激安の森 ポンポコ堂: the store in Shinjuku that never shuts, after the real sort: stock pressed in up to the ceiling, aisles one squeezes
// through, a price written by hand on everything, a tank of fish by the door, a mascot over it (ours is a tanuki). What one does
// in there is at the end of tokyo_rooms.js.
/* global Ads, Piece, Rooms */
'use strict'
;(() => {
  const Q = Math.PI / 2; const pm = [-1, 1]; const row = (n, fn) => { for (let i = 0; i < n; i++) fn(i - (n - 1) / 2, i) }
  const YELLOW = 0xffd21f; const RED = 0xe52a2a; const INK = 0x1b1a22; const CREAM = 0xfff4d8; const STEEL = [0x8a93a0, 0xc9d0d8]; const STUFF = [0xe5533d, 0x3a8fd0, 0xf2a32c, 0x4aa66a, 0xff8ab4, 0x7a5ac8, 0xfff0c8, 0x2ab8b0, 0xd83a68, 0x9ad04a]
  const lit = (f, ...b) => f.as('glow', () => f.box(...b)); const small = (f, fn) => f.as('small', fn); const rnd = (k) => { const s = Math.sin(k * 127.1 + 11.7) * 43758.5; return s - Math.floor(s) }
  const POP = [['激安!!', '298円'], ['店長おすすめ', '一押し'], ['山積み', '99円'], ['売切御免', '980円'], ['まとめ買い', '三個 500円'], ['深夜特価', '777円'], ['なぜか人気', '450円'], ['見つけた!', '1280円'], ['限界価格', '58円'], ['謎の新商品', '333円'], ['迷ったら これ', '150円'], ['本日入荷', '620円']]
  const PAPER = ['#fff36a', '#ffffff', '#ffd1e0', '#d8ffb0']
  // a price written by hand on a card that hangs askew
  function pop (f, k, x, y, z, w = 0.34, tilt = 0) { const [a, b] = POP[k % POP.length]; f.at(x, y, z, () => f.turn(0, 0, 0, 0, 0, tilt || (rnd(k) - 0.5) * 0.24, () => { f.box(w, w * 0.66, 0.012, 0xffffff, 0, 0, 0); f.sign({ t: a, at: [0, w * 0.16, 0.012], w: w * 0.96, h: w * 0.28, bg: PAPER[k % 4], fg: '#1b1a22', dim: true, dots: 260 }); f.sign({ t: b, at: [0, -w * 0.13, 0.012], w: w * 0.96, h: w * 0.36, bg: PAPER[k % 4], fg: '#e01818', dim: true, dots: 260 }) })) }
  // one board of goods w wide: packets, cartons, bottles, plush balls, never two boards alike
  function goods (f, w, high, k) {
    let x = -w / 2 + 0.03; let i = 0; while (x < w / 2 - 0.05) {
      const kind = Math.floor(rnd(k * 3.3 + Math.floor(i / 3)) * 5); const c = STUFF[Math.floor(rnd(k + Math.floor(i / 3) * 1.7) * 10)]; const c2 = STUFF[Math.floor(rnd(k * 2 + i) * 10)]; const u = [0.1, 0.07, 0.13, 0.12, 0.09][kind]; const m = x + u / 2; if (m + u / 2 > w / 2) break
      if (kind === 0) { f.box(u - 0.008, high * 0.8, 0.16, c, m, high * 0.4, 0); small(f, () => f.box(u * 0.7, high * 0.3, 0.006, CREAM, m, high * 0.46, 0.083)) } else if (kind === 1) { f.rod(0.028, 0.028, high * 0.62, c, m, high * 0.31, 0.03); f.rod(0.012, 0.024, high * 0.16, 0xffffff, m, high * 0.7, 0.03) } else if (kind === 2) { f.box(u - 0.01, high * 0.38, 0.2, c, m, high * 0.19, 0).box(u - 0.014, high * 0.36, 0.2, c2, m, high * 0.57, 0) } else if (kind === 3) { f.ball(0.055, c, m, 0.055, 0.02); for (const s of pm) f.ball(0.02, c, m + s * 0.035, 0.105, 0.02) } else { f.turn(m, high * 0.36, 0, -0.14, 0, 0, () => { f.box(u - 0.01, high * 0.7, 0.05, c, 0, 0, 0.04); small(f, () => { f.box(u * 0.6, high * 0.2, 0.004, c2, 0, 0.02, 0.068) }) }) }
      x += u; i++
    }
  }
  // a wall of boards from the floor to the ceiling, with cartons on top
  function boards (f, w, k, top = 2.5) {
    const n = 6; const step = top / n; f.box(w, top + 0.1, 0.03, INK, 0, top / 2 + 0.05, -0.13); for (const s of pm) f.box(0.03, top + 0.1, 0.27, STEEL, s * (w / 2 - 0.015), top / 2 + 0.05, 0)
    for (let j = 0; j < n; j++) f.at(0, 0.1 + j * step, 0, () => { f.box(w - 0.04, 0.02, 0.27, STEEL, 0, -0.01, 0); small(f, () => { f.box(w - 0.04, 0.045, 0.012, j % 2 ? YELLOW : RED, 0, -0.006, 0.142); row(Math.floor(w / 0.22), (a) => f.box(0.09, 0.034, 0.006, 0xffffff, a * 0.22, -0.006, 0.151)) }); goods(f, w - 0.08, step - 0.05, k * 17 + j * 5) })
    row(Math.floor(w / 0.36), (a, i) => { const h = 0.18 + rnd(k + i) * 0.1; f.box(0.33, h, 0.26, [[0xb98a58, 0xd9ae7c], [0xc99a62, 0xe6c08e]][i % 2], a * 0.36, top + 0.1 + h / 2, -0.01); small(f, () => f.box(0.05, h, 0.264, 0xe8d0a0, a * 0.36, top + 0.1 + h / 2, -0.01)) })
    row(Math.max(2, Math.round(w / 0.62)), (a, i) => pop(f, k * 5 + i, a * 0.6, 0.62 + ((i * 3 + k) % 4) * 0.46, 0.19, 0.3))
  }
  // the tanuki with his straw hat, his leaf and his drum of a belly; s: how large
  function tanuki (f, x, y, z, s) {
    f.at(x, y, z, 0, s, () => {
      const FUR = [0x7a5236, 0xb0805a]; const DARK = 0x3f2a20; const PALE = [0xf0dcb8, 0xfff6e2]
      f.egg(0.5, 0.52, 0.42, FUR, 0, 0.5, 0).egg(0.38, 0.4, 0.2, PALE, 0, 0.47, 0.27); f.ring(0.2, 0.018, 0xe0b07a, 0, 0.45, 0.46)
      f.egg(0.46, 0.38, 0.38, FUR, 0, 1.2, 0.04).egg(0.24, 0.16, 0.16, PALE, 0, 1.1, 0.32); for (const k of pm) { f.egg(0.14, 0.11, 0.08, DARK, k * 0.18, 1.25, 0.34, 0, 0, k * -0.4); f.ball(0.055, 0xffffff, k * 0.17, 1.27, 0.4); f.ball(0.034, INK, k * 0.165, 1.27, 0.435); f.ball(0.012, 0xffffff, k * 0.155, 1.285, 0.465); f.ball(0.1, FUR, k * 0.33, 1.5, 0); f.ball(0.06, DARK, k * 0.33, 1.51, 0.06); f.ball(0.045, 0xff9a8a, k * 0.29, 1.12, 0.33); f.egg(0.13, 0.24, 0.13, FUR, k * 0.5, 0.72, 0.2, -0.8, 0, k * 0.5); f.egg(0.17, 0.1, 0.24, DARK, k * 0.25, 0.06, 0.2) }
      f.ball(0.055, INK, 0, 1.17, 0.48); f.tube([[-0.1, 1.05, 0.46], [-0.05, 1.02, 0.48], [0, 1.05, 0.49], [0.05, 1.02, 0.48], [0.1, 1.05, 0.46]], 0.012, INK); f.cone(0.56, 0.24, [0xc99a4a, 0xf0cc7c], 0, 1.62, -0.02); f.ring(0.5, 0.02, RED, 0, 1.52, -0.02, Q)
      f.turn(0.02, 1.86, 0.02, 0, 0, 0.35, () => f.egg(0.09, 0.17, 0.02, [0x4a9a3a, 0x9ad04a], 0, 0, 0)); f.egg(0.18, 0.18, 0.42, FUR, 0.38, 0.32, -0.42, 0.5, 0.5, 0); f.egg(0.15, 0.15, 0.14, DARK, 0.52, 0.42, -0.72)
      f.box(0.3, 0.2, 0.04, 0xffffff, 0.6, 0.62, 0.5, -0.1, 0.3, 0.1); f.sign({ t: '激安', at: [0.606, 0.622, 0.53], w: 0.28, h: 0.18, bg: '#ffd21f', fg: '#e01818', ry: 0.3, rx: -0.1, dim: true })
    })
  }

  Piece.tanuki = (f, v = 0) => {
    const room = Rooms.tanuki; const [half, back, front] = room.size; const X = half - 0.1; const Z = front - 0.45; const B = back - 0.08; const HIGH = 3.05
    f.as('room', () => {
    f.box(2 * X + 0.1, 0.1, Z + B, [0xc9ccd0, 0xe9ebee], 0, 0.01, (Z - B) / 2); small(f, () => { row(11, (a) => f.box(0.01, 0.006, Z + B, 0xa9aeb6, a * 0.6, 0.062, (Z - B) / 2)); row(9, (a) => f.box(2 * X, 0.006, 0.01, 0xa9aeb6, 0, 0.062, (Z - B) / 2 + a * 0.58)) })
    f.box(2 * X, HIGH, 0.12, [0x9aa0a8, 0xd8dce0], 0, HIGH / 2, -B); for (const s of pm) f.box(0.12, HIGH, Z + B, [0x9aa0a8, 0xd8dce0], s * X, HIGH / 2, (Z - B) / 2); f.box(2 * X + 0.12, 0.12, Z + B + 0.1, INK, 0, HIGH + 0.05, (Z - B) / 2)
    // lamps, pipes and banners under the ceiling
    row(5, (a, i) => { lit(f, 0.1, 0.04, 3.9, 0xffffff, a * 1.35, HIGH - 0.08, -0.1); f.box(0.16, 0.03, 4, STEEL, a * 1.35, HIGH - 0.045, -0.1) }); for (const z of [-1.9, -0.3, 1.2]) row(17, (a, i) => { small(f, () => f.box(0.16, 0.2, 0.008, [YELLOW, RED, 0xffffff, 0x3a8fd0][i % 4], a * 0.38, HIGH - 0.24, z, 0, 0, (i % 3 - 1) * 0.08)) })
    // walls of goods, and two islands of them with aisles one squeezes through
    for (const s of pm) f.at(s * (X - 0.22), 0.06, -0.55, -s * Q, () => { boards(f, 1.9, 3 + s, 2.45) }); f.at(X - 0.22, 0.06, -2.02, -Q, () => boards(f, 0.9, 9, 2.45))
    f.at(-2.78, 0.06, -2.0, Q, () => { // a massage chair to try, and nobody ever gets up from it
      for (const s of pm) f.soft(0.17, 0.5, 0.74, 0.07, INK, s * 0.33, 0.36, 0.02); f.soft(0.54, 0.24, 0.6, 0.09, [0x8a2a2a, 0xc04a40], 0, 0.36, 0.06); f.soft(0.54, 0.86, 0.2, 0.09, [0x8a2a2a, 0xc04a40], 0, 0.82, -0.3, -0.2); f.soft(0.4, 0.2, 0.12, 0.05, INK, 0, 1.2, -0.32, -0.2); f.soft(0.5, 0.34, 0.16, 0.06, INK, 0, 0.2, 0.42, 0.2); pop(f, 13, 0, 1.62, -0.36, 0.56, 0.05); f.sign({ t: 'ご自由に お試しください', at: [0, 1.36, -0.36], w: 0.6, h: 0.1, bg: '#ffffff', fg: '#1b1a22', dim: true, dots: 220 })
    })
    f.at(0, 0.06, -B + 0.24, () => { for (const [i, x] of [-2.25, -0.75, 0.75, 2.25].entries()) f.at(x, 0, 0, () => boards(f, 1.46, 11 + i, 2.45)) })
    for (const [i, x] of [-1.02, 1.02].entries()) f.at(x, 0.06, -0.45, () => { for (const s of pm) f.at(s * 0.13, 0, 0, s * Q, () => boards(f, 2.1, 20 + i * 2 + s, 2.3)); f.at(0, 0, 1.14, () => { f.box(0.54, 1.5, 0.12, RED, 0, 0.75, 0); row(4, (a, j) => f.at(0, 0.12 + j * 0.34, 0.12, () => { f.box(0.52, 0.02, 0.2, YELLOW, 0, 0, 0); goods(f, 0.5, 0.26, 40 + i * 4 + j) })); pop(f, i * 3 + 1, 0, 1.68, 0.08, 0.5, 0.06) }) })
    const HANG = ['お菓子', 'おもちゃ', 'コスプレ', '家電', '日用品', 'ドリンク']; for (const [i, x] of [-2.15, 0, 2.15].entries()) f.at(x, 2.62, 0.75, () => { f.box(0.86, 0.3, 0.03, INK, 0, 0, 0); f.sign({ t: `${i + 1} ${HANG[i]}`, at: [0, 0, 0.02], w: 0.82, h: 0.26, bg: i % 2 ? '#e52a2a' : '#ffd21f', fg: i % 2 ? '#ffffff' : '#1b1a22', dots: 160 }); f.sign({ t: `${i + 1} ${HANG[i]}`, at: [0, 0, -0.02], w: 0.82, h: 0.26, bg: '#ffd21f', fg: '#1b1a22', ry: 2 * Q, dots: 160 }) })
    // the till at the right, a wall of sweets behind it
    f.at(2.3, 0.06, 1.8, () => {
      f.box(1.5, 0.9, 0.5, RED, 0, 0.45, 0).box(1.56, 0.05, 0.56, [0xd8dce0, 0xffffff], 0, 0.92, 0); f.sign({ t: 'レジ', at: [0, 0.5, 0.256], w: 0.7, h: 0.36, bg: '#ffd21f', fg: '#e01818' }); f.sign({ t: 'レジ', at: [0, 0.5, -0.256], w: 0.7, h: 0.36, bg: '#ffd21f', fg: '#e01818', ry: 2 * Q })
      f.box(0.34, 0.09, 0.3, INK, -0.35, 0.99, 0).box(0.36, 0.24, 0.05, INK, -0.35, 1.17, 0.02, 0.14); lit(f, 0.31, 0.19, 0.01, 0x88f9df, -0.35, 1.17, -0.012, 0.14); f.at(0.35, 0.945, 0, () => goods(f, 0.6, 0.2, 77)); f.box(0.12, 0.2, 0.12, 0xffffff, 0.02, 1.04, 0.1)
    })
    // the tank by the door: a reef in the middle of the bargains
    f.at(-2.25, 0.06, 1.8, () => {
      f.box(1.56, 0.62, 0.5, INK, 0, 0.31, 0).box(1.6, 0.08, 0.54, YELLOW, 0, 1.62, 0); f.as('glass', () => f.box(1.5, 0.94, 0.46, 0x7fd8f0, 0, 1.1, 0)); f.box(1.5, 0.94, 0.02, [0x1a4a8a, 0x3aa0d8], 0, 1.1, 0.0); lit(f, 1.4, 0.02, 0.3, 0xd8f8ff, 0, 1.56, 0)
      for (const s of pm) f.at(0, 0, 0, s > 0 ? 0 : 2 * Q, () => { f.box(1.48, 0.06, 0.2, 0xf0e0b8, 0, 0.66, 0.12); row(7, (a, i) => { const c = [0xff7a6a, 0xffb84a, 0xe06ab8, 0x8ae0a0][i % 4]; f.rock(0.08, 0.1 + 0.05 * (i % 3), 0.07, c, a * 0.2, 0.75, 0.1, { fine: 1, seed: i + 2 }); if (i % 2) f.tube([[a * 0.2, 0.68, 0.14], [a * 0.2 + 0.03, 0.9, 0.14], [a * 0.2 - 0.02, 1.08, 0.14]], 0.012, 0x4ab86a) }); row(8, (a, i) => f.at(a * 0.17, 1.0 + ((i * 5) % 7) * 0.065, 0.15, i % 2 ? Q * 2 : 0, () => { const c = [0xff8a1f, 0xffe03a, 0x4a8aff, 0xff5a8a][i % 4]; f.egg(0.06, 0.036, 0.02, c, 0, 0, 0); f.box(0.035, 0.05, 0.008, c, -0.065, 0, 0, 0, 0, Q / 2); f.box(0.012, 0.06, 0.022, 0xffffff, 0.01, 0, 0); f.ball(0.008, INK, 0.035, 0.008, 0.018) })) })
      f.sign({ t: 'さわらないでね', at: [0, 0.36, 0.256], w: 1.2, h: 0.2, bg: '#ffffff', fg: '#1a4a8a' })
    })
    })
    // baskets, heaps in cages and a rack of masks before the door
    f.at(0.98, 0.06, 1.95, () => { for (let i = 0; i < 6; i++) f.box(0.34, 0.03, 0.26, i % 2 ? RED : YELLOW, 0, 0.05 + i * 0.05, 0); f.ring(0.1, 0.012, INK, 0, 0.38, 0) })
    for (const s of pm) f.at(s * 2.45, 0.05, front - 0.12, () => { f.box(1.2, 0.5, 0.44, STEEL, 0, 0.3, 0); small(f, () => row(10, (a) => f.box(0.02, 0.44, 0.02, RED, a * 0.12, 0.3, 0.23))); for (let i = 0; i < 16; i++) f.at((rnd(i + s) - 0.5) * 1.0, 0.56 + rnd(i * 3 + s) * 0.14, (rnd(i * 7) - 0.5) * 0.3, rnd(i) * 3, () => f.box(0.17, 0.1, 0.12, STUFF[i % 10], 0, 0, 0, rnd(i) - 0.5)); pop(f, 5 + s, -0.2, 1.0, 0.05, 0.46, 0.08); pop(f, 9 + s, 0.34, 0.94, 0.1, 0.36, -0.1); f.rod(0.012, 0.012, 0.5, INK, -0.2, 0.75, 0); f.rod(0.012, 0.012, 0.45, INK, 0.34, 0.72, 0.05) })

    // ----- the front: yellow, black and red, bulbs all round, three storeys of boards -----
    const F = Z + 0.06; for (const s of pm) f.box(0.3, HIGH, 0.3, YELLOW, s * (X - 0.09), HIGH / 2, F).box(0.32, 0.3, 0.32, INK, s * (X - 0.09), 0.2, F); f.box(2 * X + 0.2, 0.2, 0.9, INK, 0, 2.62, F + 0.24)
    row(16, (a, i) => { f.box(0.42, 0.3, 0.06, i % 2 ? RED : YELLOW, a * 0.42, 2.44, F + 0.68, 0.16); }); row(4, (a, i) => { f.rod(0.17, 0.17, 0.36, [0xd83a28, 0xff7a4a], a * 1.55, 2.12, F + 0.52); f.as('glow', () => f.rod(0.172, 0.172, 0.2, 0xffd8a0, a * 1.55, 2.12, F + 0.52)); f.sign({ t: '激安', at: [a * 1.55, 2.12, F + 0.71], w: 0.26, h: 0.2, bg: null, fg: '#e01818' }) })
    const UP = 8.4; f.box(2 * X + 0.1, UP - HIGH, Z + B - 0.1, [0xb98f1a, 0xffd84a], 0, (UP + HIGH) / 2, (Z - B) / 2 - 0.05)
    f.at(0, 0, F, () => {
      f.box(2 * X + 0.2, 1.3, 0.24, INK, 0, 3.42, 0.12); f.sign({ t: '激安の森 ポンポコ堂', at: [0.55, 3.42, 0.26], w: 5.3, h: 1.0, bg: '#ffd21f', fg: '#e01818', rim: '#1b1a22', dots: 110 })
      for (const y of [2.84, 4.0]) row(28, (a, i) => f.as('glow', () => f.ball(0.045, i % 2 ? 0xfff2b0 : 0xff6a4a, a * 0.24, y, 0.27)))
      tanuki(f, -2.62, 2.98, 0.5, 0.98)
      f.box(2 * X - 0.1, 4.1, 0.1, [0x2a2830, 0x45424e], 0, 6.15, 0.02)
      const more = [['24時間営業', '#e52a2a', '#ffffff', -1.0, 7.5, 2.9, 0.62], ['免税 TAX FREE', '#1f5fd0', '#ffffff', 1.75, 7.55, 1.9, 0.5], ['なんでもある', '#ffffff', '#e01818', -1.4, 6.72, 2.1, 0.6], ['地下一階から六階まで', '#ffd21f', '#1b1a22', 1.2, 6.8, 2.9, 0.5], ['深夜の宝さがし', '#7a2ad0', '#ffe94a', -1.0, 5.86, 2.9, 0.7], ['酒・食品・菓子', '#19925a', '#ffffff', 1.75, 6.04, 1.9, 0.52], ['コスメ', '#ff6aa8', '#ffffff', 1.26, 5.36, 0.9, 0.5], ['家電', '#ff8a1f', '#ffffff', 2.24, 5.36, 0.9, 0.5], ['見つかるまで帰れない', '#e52a2a', '#ffe94a', -1.0, 4.98, 2.9, 0.6], ['迷子放送 実施中', '#2ab8b0', '#ffffff', 1.75, 4.72, 1.9, 0.5]]
      for (const [t, bg, fg, x, y, w, h] of more) { f.box(w + 0.08, h + 0.08, 0.14, INK, x, y, 0.1); f.sign({ t, at: [x, y, 0.18], w, h, bg, fg, dots: 120 }) }
      f.at(2.98, 5.7, 0.34, () => { f.box(0.46, 4.3, 0.5, INK, 0, 0, 0); for (const s of pm) f.sign({ t: 'ポンポコ堂', at: [s * 0.235, 0, 0], w: 0.44, h: 4.1, bg: '#ffd21f', fg: '#e01818', down: true, ry: s * Q, dots: 90 }); f.sign({ t: '激安の森', at: [0, 0, 0.256], w: 0.4, h: 4.1, bg: '#e52a2a', fg: '#ffffff', down: true, dots: 90 }) })
    })
    for (const s of pm) f.at(s * (X + 0.05), 0, (Z - B) / 2, s * Q, () => { row(3, (a, i) => { f.box(1.2, 0.8, 0.05, INK, a * 1.5, 5.1, 0.0); f.as('pane', () => f.box(1.1, 0.7, 0.03, [0xc8b070, 0xfff2c8], a * 1.5, 5.1, 0.03)) }); f.sign({ t: 'ポンポコ堂', at: [0, 6.9, 0.04], w: 3.6, h: 0.9, bg: '#ffd21f', fg: '#e01818', dots: 70 }); f.box(Z + B, 0.24, 0.06, RED, 0, 3.4, 0.0) })
    f.box(2 * X + 0.3, 0.26, Z + B + 0.1, INK, 0, UP + 0.1, (Z - B) / 2 - 0.05); row(3, (a) => { f.box(0.8, 0.5, 0.6, STEEL, a * 1.7, UP + 0.45, -1.1); f.rod(0.2, 0.2, 0.05, INK, a * 1.7, UP + 0.72, -1.1) }); row(27, (a, i) => f.as('glow', () => f.ball(0.05, i % 2 ? 0xfff2b0 : 0xff6a4a, a * 0.25, UP + 0.26, F - 0.02)))
  }
  Piece.tanuki.mascot = tanuki
})()
