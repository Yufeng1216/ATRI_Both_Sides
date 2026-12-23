// The mascots of Tokyo's wards, one for each that had none: made like their elders in neighbours.js,
// out of Sculpt's lofts and painted skins. They face -z, measures are centimetres. Lines and places: ../npcs.json.
/* global THREE, Sculpt */
'use strict'
Object.assign(window.Friends, (() => {
  const { actor, mesh, group, oval, loft, sweep, dot, line, mirror, eye, grin, paw, foot, ink, milk, gold, red, coal, sides, pi, block, ring, stroke, cheeks, starMark, ear, muzzle } = Sculpt
  const white = '#fffaf0', sun = '#ffce38', leather = '#85412b', orange = '#ff9a2e', navy = '#2b3f86', steel = '#9aa6bc'
  const seq = (n, fn) => { for (let i = 0; i < n; i++) fn(i) }

  // ----- what they share -----
  function legs (b, shoe, leg, x, top, r = 9) {
    for (const k of sides) { foot(b, shoe, k * x, k * 3, r); sweep(b, leg, [[k * x, r * 0.7, k * 3, r * 0.8], [k * x, r * 1.8, k * 2, r * 0.85], [k * x * 0.95, top - 6, 0, r], [k * x * 0.9, top, 0, r * 0.6]], 14) }
  }
  // bend: how far it stands off; to: where the hand is, seen from the shoulder (x outwards)
  function arm (joint, k, x, y, c, hand, bend = 0.25, to = [6, -28, -13], r = 9) {
    const a = joint('arm' + k, k * x, y, 0, k * bend); const [u, v, w] = to
    sweep(a, c, [[0, r * 0.7, 0, 0], [0, r * 0.35, 0, r * 0.85], [k * (u * 0.5 + 2), v * 0.32, w * 0.15, r], [k * u, v * 0.68, w * 0.55, r * 0.95], [k * u, v * 0.9, w * 0.9, r * 0.75]], 14)
    paw(a, hand, k * u, v, w, r); return a
  }
  function flower (p, c, x, y, z, r, turn = 0) { // five petals, to the front
    const q = group(p, x, y, z); q.rotation.y = turn
    seq(5, (i) => { const a = i * 2 * pi / 5; oval(q, c, Math.sin(a) * r * 0.72, Math.cos(a) * r * 0.72, 0, r * 0.46, r * 0.6, r * 0.2, -a) }); oval(q, sun, 0, 0, -r * 0.16, r * 0.3, r * 0.3, r * 0.16); return q
  }
  const bow = (p, c, x, y, z, s) => { const q = group(p, x, y, z); for (const k of sides) oval(q, c, k * s * 0.8, 0, 0, s * 0.8, s * 0.55, s * 0.4, k * 0.25); oval(q, c, 0, 0, -s * 0.2, s * 0.34, s * 0.4, s * 0.34) }

  // ----- Ueno: a rice cake in a cherry leaf -----
  const sakura = actor(118, 40, (b, joint) => {
    const pink = '#ffb0cb', leaf = '#6fb04f'
    legs(b, '#d9577f', milk, 14, 26, 8)
    const h = joint('head', 0, 60, 0, 0.05)
    loft(h, pink, [[-40, 0], [-38, 30, 27], [-26, 43, 38], [-6, 48, 42], [14, 44, 39], [30, 31, 28], [38, 15, 14], [40, 0]], 36, (c) => {
      for (const [x, y, a] of [[-30, 22, 0.6], [-12, 33, 0.2], [9, 30, -0.4], [34, 17, -0.7], [22, 27, 0.9], [-41, 4, 0.3], [41, 0, -0.2], [-22, 29, -0.8]]) dot(c, '#ffd3e2', x, y, 3.4, 1.7, a)
      mirror(c, () => { eye(c, 16, 6, 9.6, '#b8416c', -0.08, 'lash', 1.08); dot(c, '#ff7da4', 31, -6, 7, 3.4) }); grin(c, -8, 11, 10)
    })
    // the leaf comes up behind and is folded over in front
    loft(h, leaf, [[-42, 0], [-40, 33, 30], [-28, 46.5, 41.5], [-13, 50.5, 44.5], [-11, 49, 43]], 36, (c) => { line(c, '#3f7a3b', 'M0 -42 L0 0', 1.6); mirror(c, () => { for (let i = 0; i < 3; i++) line(c, '#3f7a3b', `M0 ${-38 + i * 7} L${26 + i * 6} ${-28 + i * 8}`, 1.1) }) }, (v, s, t) => { if (v[1] > -20) { v[1] += -t * 17 - 3 + 9 * s * s } })
    flower(h, '#fff0f6', -21, 33, -17, 11, 0.5); flower(h, '#ff8fb5', -9, 39, -10, 8, 0.2)
    for (const k of sides) arm(joint, k, 45, 58, pink, pink, k > 0 ? 1.15 : 0.35, [5, -22, -8], 8)
  })

  // ----- Ikebukuro: an owl with a scarf and a book -----
  const owl = actor(132, 38, (b, joint) => {
    const brown = '#a8683c', dark = '#6d3f2c', cream = '#ffe9c6'
    for (const k of sides) for (let i = -1; i <= 1; i++) sweep(b, orange, [[k * 13, 9, 2, 5], [k * 13 + i * 5, 5, -8, 4.4], [k * 13 + i * 8, 3, -17, 3], [k * 13 + i * 8, 2, -21, 0]], 8)
    loft(b, brown, [[6, 0], [8, 22, 19], [20, 35, 30], [38, 40, 34], [56, 37, 31], [70, 30, 26], [78, 0]], 32, (c) => {
      dot(c, cream, 0, 36, 25, 31); for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r % 2; i++) line(c, '#d99a5c', `M${(i - (3 - r % 2) / 2) * 12 - 4} ${54 - r * 11} q4 -7 8 0`, 2)
    })
    const t = joint('tail', 0, 20, 28); for (let i = -1; i <= 1; i++) sweep(t, dark, [[i * 6, 0, 0, 6, 3], [i * 9, -6, 9, 7, 3], [i * 11, -13, 15, 0]], 8)
    loft(b, red, [[66, 31, 27], [69, 35, 31], [75, 35, 31], [79, 29, 25]], 28); sweep(b, red, [[-14, 72, -29, 6, 3], [-17, 60, -37, 8, 3], [-18, 46, -40, 8.5, 3], [-18, 43, -40, 0]], 10); for (const i of [-1, 0, 1]) sweep(b, sun, [[-18 + i * 5, 45, -40, 1.6], [-18 + i * 5.4, 38, -40, 1.4], [-18 + i * 5.4, 37, -40, 0]], 6)
    const h = joint('head', 0, 76, 0, -0.07)
    loft(h, brown, [[-4, 0], [-2, 27, 24], [8, 40, 33], [22, 43, 35], [36, 38, 31], [46, 24, 20], [50, 0]], 36, (c) => {
      mirror(c, () => { dot(c, cream, 17, 21, 20, 21); eye(c, 16, 21, 12.6, '#f2a51e', 0, '', 1.02); dot(c, '#ff9a7c', 31, 6, 5, 2.4) }); line(c, dark, 'M-26 47 Q0 34 26 47 L18 50 Q0 42 -18 50Z')
    })
    sweep(h, orange, [[0, 20, -33, 0], [0, 17, -36, 5, 5], [0, 11, -39, 4, 4], [0, 5, -39, 0]], 10)
    for (const k of sides) sweep(h, [brown, dark, dark], [[k * 26, 36, -2, 10], [k * 34, 48, -3, 7], [k * 39, 57, -2, 3], [k * 41, 61, -1, 0]], 10)
    for (const k of sides) { // wings; one holds a small book
      const a = joint('arm' + k, k * 36, 62, 0, k * 0.24); sweep(a, [brown, brown, dark, dark], [[0, 6, 0, 0], [0, 2, 0, 5, 11], [k * 5, -14, -3, 6, 15], [k * 6, -30, -9, 5, 12], [k * 4, -43, -15, 0]], 14)
      if (k < 0) { const q = group(a, -3, -33, -25, 0.18); q.rotation.x = -0.35; block(q, '#2f7f8c', 0, 0, 0, 12, 15, 2.6); block(q, milk, 0.6, 0, 0.4, 11, 13.6, 2); block(q, sun, 0, 5, -2.7, 7, 2.2, 0.8) }
    }
  })

  // ----- Shinjuku: a tanuki from the alley of grills, hat on his back, a lemonade in the paw -----
  const tanuki = actor(142, 44, (b, joint) => {
    const fur = '#9b6a45', dark = '#4b3330', cream = '#ffe8c4'
    legs(b, dark, dark, 18, 30, 11)
    loft(b, fur, [[20, 0], [22, 26, 24], [32, 42, 38, -2], [48, 47, 43, -3], [64, 41, 37, -2], [78, 30, 26], [86, 22, 19], [90, 0]], 36, (c) => { dot(c, cream, 0, 46, 33, 31); dot(c, '#f0cfa0', 0, 40, 2.4, 3); line(c, '#f0cfa0', 'M-16 26 Q0 17 16 26', 1.6) })
    const t = joint('tail', 0, 34, 34); sweep(t, [fur, fur, dark, fur, dark, dark], [[0, 0, 0, 9], [10, 0, 12, 14], [22, 6, 20, 17], [32, 16, 22, 17], [38, 28, 20, 14], [40, 38, 16, 8], [40, 43, 14, 0]], 16)
    const hat = group(b, 0, 82, 25); hat.rotation.x = 1.15; loft(hat, '#e2b65a', [[0, 0], [0, 44], [3, 44], [10, 24], [20, 7], [22, 0]], 28); for (const r of [36, 28, 20]) ring(hat, '#b98a35', 0, 3 + (40 - r) * 0.46, 0, r, 0.8).rotation.x = pi / 2
    stroke(b, red, [[-20, 86, 12], [-14, 80, -18], [0, 75, -25], [14, 80, -18], [20, 86, 12]], 2); bow(b, red, 0, 75, -27, 6)
    const h = joint('head', 0, 86, -3, 0.1)
    loft(h, fur, [[-5, 0], [-3, 20, 18], [5, 35, 27], [14, 41, 31], [24, 40, 31], [34, 34, 28], [43, 24, 20], [48, 0]], 36, (c) => {
      dot(c, cream, 0, 33, 13, 12); mirror(c, () => { dot(c, dark, 18, 19, 14, 10, -0.42); eye(c, 15, 21, 8.8, '#8a5a24', -0.05, '', 1.05); dot(c, cream, 15, 36, 6, 3, 0.3); cheeks(c, 29, 9, 5) }); dot(c, cream, 0, 8, 17, 11); grin(c, 7, 10, 10)
    }, (v, s, t) => { if (t > 0) v[2] -= 7 * Math.exp(-s * s * 9 - (v[1] - 11) ** 2 / 90) })
    muzzle(h, ink, 14, -38, 4.6); for (const k of sides) ear(h, dark, cream, k * 27, 36, 1, 11, 17, -k * 0.5)
    sweep(h, '#6fae45', [[2, 47, 0, 1], [8, 51, -3, 5, 1.4], [17, 53, -7, 5, 1.4], [24, 50, -11, 0]], 8) // a leaf, for changing shape
    for (const k of sides) {
      const a = arm(joint, k, 34, 74, [fur, fur, dark, dark], dark, 0.2, k > 0 ? [10, -20, -26] : [2, -22, -24], 10)
      if (k > 0) { const q = group(a, 10, -20, -38, -0.12); loft(q, ['#7fd0e8', '#a9e4f2', '#7fd0e8', '#a9e4f2', '#5fb4dc', '#5fb4dc'], [[-14, 0], [-14, 6.5], [2, 6.5], [6, 4], [9, 5.6], [17, 3.4], [17, 0]], 16); loft(q, white, [[-9, 6.8], [-1, 6.8]], 16); oval(q, '#2f7fd0', 0, 8, -2.6, 2.6, 2.6, 2.6); loft(q, '#ff5f7e', [[17, 0], [17, 3.8], [21, 3.8], [21, 0]], 12) }
    }
  })

  // ----- Harajuku: a rabbit in a crepe -----
  const crepe = actor(158, 32, (b, joint) => {
    const paper = '#ff8fb8', skin = '#f7c46c'
    legs(b, '#7a4fd0', white, 11, 24, 8)
    loft(b, paper, [[14, 0], [15, 14, 13], [34, 21, 19], [56, 30, 27], [62, 32, 29], [62, 0]], 32, (c) => { for (let i = -5; i < 9; i++) line(c, i % 2 ? '#ffd6e6' : '#fff4f8', `M${i * 11 - 14} 12 L${i * 11 + 22} 64`, 3.6); dot(c, white, 0, 38, 12, 12); line(c, '#f0457e', 'M0 30 C-13 39 -8 48 0 42 C8 48 13 39 0 30') })
    loft(b, [skin, '#ffe2a4', skin], [[57, 31, 28], [70, 37, 33], [72, 36, 32], [60, 26, 23]], 32, null, (v, s, t) => { if (v[1] > 65) v[1] += 4.5 * Math.sin(Math.atan2(s, t) * 3) + 4 })
    seq(9, (i) => { const a = i * 2 * pi / 9 + 0.2; oval(b, white, Math.sin(a) * 25, 74 + (i % 3) * 2, -Math.cos(a) * 21, 10, 8.5, 9) })
    for (const [x, z, a] of [[-25, -19, 0.35], [27, -13, -0.4], [-29, 8, 0.5]]) { const q = group(b, x, 84, z, a); loft(q, '#f03a4e', [[-10, 0], [-7, 5], [0, 8.6], [5, 7.6], [7, 0]], 16); for (let i = 0; i < 5; i++) { const w = i * 2 * pi / 5; oval(q, '#4fa84a', Math.sin(w) * 5, 7, Math.cos(w) * 5, 3.4, 1.3, 2, 0) } }
    sweep(b, ['#c97a3a', '#f0b05c', '#c97a3a'], [[24, 74, 14, 4], [30, 90, 17, 4], [35, 104, 19, 4], [35, 104, 19, 0]], 10)
    const h = joint('head', 0, 80, -1, 0.07)
    loft(h, white, [[-4, 0], [-2, 18, 16], [6, 31, 25], [16, 36, 28], [26, 34, 27], [36, 26, 22], [43, 13, 11], [45, 0]], 36, (c) => { mirror(c, () => { eye(c, 14, 19, 9.6, '#e0508c', -0.06, 'lash', 1.1); dot(c, '#ffa3bd', 26, 8, 6, 3) }); line(c, ink, 'M0 9 Q-5 3 -9 7 M0 9 Q5 3 9 7', 1.6); dot(c, '#f0708f', 0, 11, 3, 2.1) })
    for (const k of sides) { const q = group(h, k * 13, 38, 0, -k * 0.16); sweep(q, white, k > 0 ? [[0, -4, 0, 7, 5], [1, 14, 0, 10, 5], [2, 34, 0, 9.5, 4.5], [2, 46, 0, 0]] : [[0, -4, 0, 7, 5], [-1, 14, 0, 10, 5], [-3, 28, 0, 10, 4.5], [-14, 32, -5, 9, 4], [-25, 24, -9, 0]], 14); if (k > 0) sweep(q, '#ff9fbf', [[0.6, 4, -3, 0], [1, 14, -4, 5.6, 2], [1.6, 31, -3.4, 5, 2], [1.8, 40, -2, 0]], 10) }
    bow(h, '#7a4fd0', -17, 37, -17, 7)
    for (const k of sides) arm(joint, k, 28, 66, white, white, k > 0 ? 1.5 : 0.5, [4, -23, -14], 7)
  })

  // ----- Shibuya: a zebra who looks after the crossing, lights on the head -----
  const zebra = actor(178, 36, (b, joint) => {
    const vest = '#ff7a2e', lime = '#e6f24a'
    for (const k of sides) { foot(b, coal, k * 14, k * 3, 9); sweep(b, [white, coal, white, coal, white, white], [[k * 14, 7, k * 3, 7], [k * 14, 16, k * 2, 7.4], [k * 14, 22, k * 2, 7.8], [k * 14, 30, 0, 8.4], [k * 13, 36, 0, 9], [k * 12, 46, 0, 10], [k * 11, 54, 0, 5]], 14) }
    loft(b, white, [[40, 0], [42, 20, 18], [50, 28, 24], [64, 29, 25], [80, 25, 21], [94, 20, 17], [100, 0]], 32)
    loft(b, vest, [[52, 29.5, 25.5], [54, 31, 27], [66, 31, 27], [82, 27, 23], [93, 22, 19], [95, 20, 17]], 32, (c) => { c.fillStyle = lime; c.fillRect(-40, 58, 80, 5); c.fillStyle = white; c.fillRect(-40, 59.6, 80, 1.8); mirror(c, () => { line(c, lime, 'M9 52 L17 98', 4.6) }); line(c, '#c94f16', 'M0 50 V98', 1.4); dot(c, sun, -9, 76, 4.4); starMark(c, -9, 76, 3, white) })
    const t = joint('tail', 0, 56, 24); sweep(t, [white, white, coal, coal], [[0, 0, 0, 3], [3, -5, 10, 3], [6, -16, 16, 3], [7, -26, 17, 6], [7, -36, 17, 0]], 10)
    // its neck is striped all round, so are the arms
    sweep(b, [white, coal, white, coal, white], [[0, 88, 0, 15], [0, 95, -1, 13], [0, 99, -2, 12.4], [0, 104, -3, 12], [0, 108, -4, 12], [0, 114, -5, 12]], 20)
    const h = joint('head', 0, 108, -4, -0.06)
    loft(h, white, [[-3, 0], [-1, 15, 15, -4], [6, 25, 23, -4], [16, 29, 25, -2], [28, 28, 24], [38, 21, 19], [44, 0]], 34, (c) => {
      mirror(c, () => { for (const p of ['M4 44 L7 32 L10 44Z', 'M13 43 L13 32 L18 41Z', 'M30 32 L21 32 L30 27Z', 'M31 22 L25 20 L31 15Z', 'M29 10 L21 11 L28 4Z']) line(c, coal, p); eye(c, 13, 22, 8.4, '#3f8fd8', 0, 'lash', 1.1); cheeks(c, 21, 11, 4) })
    })
    loft(h, '#5c5a70', [[-5, 0, 0, -26], [-3, 13, 11, -28], [4, 17, 14, -29], [11, 14, 11, -27], [15, 0, 0, -25]], 24, (c) => { mirror(c, () => { dot(c, ink, 6, 7, 2.1, 2.8, 0.3) }); line(c, '#ffb8c4', 'M-7 0 Q0 -5 7 0 Q0 -2 -7 0Z'); line(c, ink, 'M-9 1 Q0 -6 9 1', 1.3) })
    for (const k of sides) { ear(h, white, '#ffb8c4', k * 22, 36, 2, 8, 17, -k * 0.62) }
    seq(5, (i) => sweep(h, coal, [[0, 38 - i * 9, 12 + i * 3, 6, 4], [0, 44 - i * 9, 19 + i * 3, 5, 3.4], [0, 46 - i * 9, 26 + i * 3, 0]], 8))
    const q = group(h, 0, 52, -1); block(q, coal, 0, 0, 0, 23, 9, 7); block(q, '#1c1c28', 0, -9.6, 0, 9, 2, 6); for (const [i, c] of ['#38d06a', sun, '#ff4a4a'].entries()) { oval(q, c, (i - 1) * 14, 0, -6.6, 5.8, 5.8, 2.6); sweep(q, coal, [[(i - 1) * 14 - 6.4, 2, -8, 1], [(i - 1) * 14, 7.4, -13, 1.6], [(i - 1) * 14 + 6.4, 2, -8, 1]], 6) }
    for (const k of sides) { // one hoof up: wait, now walk
      const a = joint('arm' + k, k * 23, 86, 0, k * (k > 0 ? 0.3 : 0.25)); sweep(a, [white, coal, white, coal, white, coal], [[0, 6, 0, 0], [0, 2, 0, 8], [k * 5, -8, -2, 8.6], [k * 7, -14, -4, 8.4], [k * 8, -20, -8, 8], [k * 8, -25, -13, 8], [k * 8, -30, -17, 9]], 14); oval(a, coal, k * 8, -32, -18, 9.4, 8, 9)
      if (k < 0) { const f = group(a, -8, -30, -26, 0.12); stroke(f, steel, [[0, -16, 0], [0, 44, 0]], 1.5); sweep(f, '#38d06a', [[1, 34, 0, 0.9, 9], [12, 33, -2, 0.9, 9], [23, 35, 1, 0.9, 9], [30, 34, -1, 0.9, 8]], 10) }
    }
  })


  // ----- Tokyo station: the banana everybody takes home -----
  const banana = actor(160, 32, (b, joint) => {
    const peel = '#ffd83c', dark = '#e0a81e', pulp = '#fff3c4'
    legs(b, '#c9343c', white, 11, 30, 9)
    const h = joint('head', 0, 62, 0, 0.03)
    // a soft bend to one side; peeled above, a collar of peel hangs over
    loft(h, peel, [[-40, 0], [-38, 13, 12, 0, 4], [-28, 24, 21, 0, 2], [-8, 30, 26], [14, 31, 27, 0, -1], [30, 29, 25, 0, -1], [36, 28, 24, 0, 0]], 32, (c) => { for (const x of [-20, 21]) line(c, dark, `M${x * 0.5 + 3} -38 Q${x * 1.5} -8 ${x} 36`, 1.8) })
    loft(h, pulp, [[28, 27, 23], [40, 28, 24, 0, 1], [56, 27, 23, 0, 4], [70, 22, 19, 0, 9], [80, 13, 11, 0, 13], [84, 0, 0, 0, 15]], 32, (c) => { c.translate(3, 0); mirror(c, () => { eye(c, 11, 54, 8.6, '#7a4a2a', 0, '', 1.12); dot(c, '#ffb27a', 21, 44, 5, 2.6) }); grin(c, 42, 10, 9) })
    for (let i = 0; i < 5; i++) { const a = (i + 0.5) * 2 * pi / 5; const [s, t] = [Math.sin(a), -Math.cos(a)]; const q = i === 2 ? 1.25 : 1; sweep(h, [peel, peel, pulp, peel], [[s * 25, 30, t * 21, 14, 3], [s * 34, 38, t * 30, 13, 3], [s * 45 * q, 32, t * 40 * q, 10, 2.6], [s * 50 * q, 20, t * 45 * q, 5, 2], [s * 50 * q, 12, t * 45 * q, 0]], 12) }
    bow(h, '#c9343c', 0, 20, -29, 9); for (const y of [6, -6]) oval(h, '#c9343c', 0, y, -27, 2.4, 2.4, 1.6)
    for (const k of sides) { const a = arm(joint, k, 28, 72, peel, white, k > 0 ? 0.95 : 0.3, [6, -25, -13], 7.5); if (k < 0) { const q = group(a, -7, -40, -17); block(q, '#fff6dc', 0, -6, 0, 14, 11, 8); block(q, peel, 0, -6, -8.4, 9, 5, 0.8); stroke(q, leather, [[-8, 5, 0], [-5, 12, 0], [5, 12, 0], [8, 5, 0]], 1.2) } }
  })

  // ----- Odaiba: a gull in a sailor's cap -----
  const gull = actor(128, 36, (b, joint) => {
    const grey = '#9fb4cc'
    for (const k of sides) { sweep(b, orange, [[k * 11, 28, 0, 3], [k * 11, 5, 0, 2.8]], 8); for (let i = -1; i <= 1; i++) sweep(b, orange, [[k * 11, 4, 1, 3], [k * 11 + i * 6, 2.4, -9, 3.4, 1.6], [k * 11 + i * 9, 1.6, -17, 0]], 8) }
    loft(b, white, [[20, 0], [22, 20, 20, 4], [32, 33, 32, 3], [46, 37, 34, 0], [60, 33, 29], [72, 25, 22], [80, 0]], 32)
    const t = joint('tail', 0, 34, 30); for (let i = -1; i <= 1; i++) sweep(t, i ? grey : white, [[i * 6, 0, 0, 7, 3], [i * 10, 1, 13, 7, 2.4], [i * 13, 3, 24, 0]], 8)
    // the collar: broad behind, a knot in front
    loft(b, navy, [[62, 34, 30], [64, 35, 31], [74, 26, 23], [76, 24, 21]], 32, (c) => { line(c, white, 'M-36 66 H36', 1.5) }, (v, s, t) => { if (v[1] < 68) v[1] -= 6 * Math.max(0, -t) + 3 * Math.max(0, t) }); bow(b, red, 0, 60, -32, 8)
    const h = joint('head', 0, 74, -2, -0.1)
    loft(h, white, [[-5, 0], [-3, 19, 18], [6, 30, 26], [18, 34, 28], [30, 30, 26], [40, 20, 18], [45, 0]], 36, (c) => { mirror(c, () => { eye(c, 15, 21, 8.8, '#2f8fd0', 0.05, '', 1.08); cheeks(c, 25, 11, 5) }) })
    sweep(h, [sun, sun, orange, orange], [[0, 14, -22, 8, 6], [0, 13, -32, 7, 5], [0, 11, -42, 5, 4.4], [0, 8, -48, 3, 3], [0, 5, -49, 0]], 12); sweep(h, '#e07a1e', [[0, 8, -24, 5, 2.6], [0, 6.4, -34, 4, 2], [0, 6, -40, 0]], 10)
    const cap = group(h, 5, 38, 0, -0.2); loft(cap, [white, white, navy, white, white, white], [[-2, 0], [-2, 19], [1, 20], [6, 20], [9, 26], [15, 23], [18, 0]], 26); for (const k of sides) sweep(cap, navy, [[k * 3, 2, 20, 3, 1], [k * 7, -8, 25, 3, 1], [k * 9, -18, 27, 0]], 6); oval(cap, gold, 0, 3.6, -20, 3.6, 3.6, 1.4)
    for (const k of sides) { const a = joint('arm' + k, k * 31, 62, 2, k * (k > 0 ? 1.0 : 0.22)); sweep(a, [grey, grey, grey, coal], [[0, 6, 0, 0], [k * 2, 1, 0, 6, 12], [k * 6, -14, -2, 6, 15], [k * 7, -31, -4, 4.6, 10], [k * 6, -46, -5, 0]], 14); if (k < 0) { const q = group(a, -10, -30, -16, 0.25); sweep(q, ['#4a6fd0', '#4a6fd0', '#7fb2f0', '#7fb2f0'], [[-19, 0, 0, 0], [-11, 0, 0, 3.4, 6.4], [3, 0, 0, 4, 7.4], [12, 0, 0, 1.6, 2.4], [21, 0, 0, 1.2, 8]], 10); oval(q, white, -9, 1.4, -3, 1.4, 1.4, 0.8) } }
  })

  // ----- Ryogoku: a hippo of the ring -----
  const hippo = actor(158, 54, (b, joint) => {
    const skin = '#93a6de', pale = '#d5dcf8', belt = '#2f3f9a'
    for (const k of sides) { foot(b, skin, k * 25, k * 4, 14).scale.y = 0.6; sweep(b, skin, [[k * 25, 8, k * 4, 13], [k * 25, 18, k * 3, 15], [k * 22, 32, 0, 19], [k * 18, 42, 0, 12]], 16); for (let i = -1; i <= 1; i++) oval(b, white, k * 25 + i * 8, 4, -26 + Math.abs(i) * 2, 3.4, 3, 2.4) }
    loft(b, skin, [[24, 0], [26, 30, 27], [36, 48, 42, -2], [54, 55, 48, -4], [72, 51, 44, -3], [88, 39, 33], [96, 26, 23], [100, 0]], 36, (c) => { dot(c, pale, 0, 60, 36, 30); dot(c, '#a8b2e4', 0, 54, 2.6, 3.2) })
    loft(b, belt, [[30, 41, 37], [33, 50, 44, -2], [43, 54, 47, -3], [45, 53, 46, -3]], 36, (c) => { line(c, gold, 'M-60 34 H60 M-60 42 H60', 1.5) }); block(b, belt, 0, 27, -40, 13, 15, 4, 0, null); starMark3(b, 0, 28, -45, 8)
    for (let i = -3; i <= 3; i++) if (i) sweep(b, sun, [[i * 7.4, 33, -47 + Math.abs(i) * 1.4, 1.2], [i * 8.6, 17, -47 + Math.abs(i), 1.2], [i * 8.6, 15, -47 + Math.abs(i), 0]], 6)
    oval(joint('tail', 0, 44, 44), skin, 0, 0, 4, 4, 4, 8)
    const h = joint('head', 0, 94, -4, 0.05)
    loft(h, skin, [[-5, 0], [-3, 23, 21], [5, 35, 29], [16, 38, 31], [28, 35, 29], [38, 26, 22], [44, 0]], 36, (c) => { mirror(c, () => { eye(c, 16, 27, 7.6, '#5a4ac0', 0.05, '', 1.08); line(c, '#e85a78', 'M22 37 Q29 38 33 32 L31 30 Q27 35 22 37Z') }) })
    loft(h, '#a9b8ea', [[-7, 0, 0, -24], [-5, 22, 15, -26], [3, 31, 21, -27], [11, 29, 19, -26], [17, 18, 12, -24], [19, 0, 0, -22]], 28, (c) => { mirror(c, () => { dot(c, '#5f6cb0', 11, 11, 3, 3.8, 0.3); dot(c, '#ff9fb4', 24, 5, 5, 2.6) }); line(c, ink, 'M-19 1 Q0 -8 19 1', 1.7); mirror(c, () => { c.fillStyle = white; c.fillRect(6, -6.4, 5, 5) }) })
    for (const k of sides) ear(h, skin, '#ffb0c0', k * 27, 34, 2, 8, 11, -k * 0.6)
    loft(h, ink, [[37, 0], [37, 25, 21, 3], [43, 17, 14, 3], [48, 6, 6, 4], [49, 0, 0, 4]], 22); sweep(h, ink, [[0, 47, 8, 4], [0, 54, 6, 5], [0, 55, -4, 6, 4], [0, 52, -13, 7, 3], [0, 51, -16, 0]], 10); ring(h, white, 0, 49, 5, 4.6, 1.4).rotation.x = pi / 2
    for (const k of sides) arm(joint, k, 44, 82, skin, skin, k > 0 ? 0.7 : 0.35, [10, -30, -20], 13)
  })
  function starMark3 (p, x, y, z, r) { const q = group(p, x, y, z); seq(5, (i) => { const a = i * 2 * pi / 5; sweep(q, sun, [[0, 0, 0, r * 0.5], [Math.sin(a) * r, Math.cos(a) * r, 0, 0]], 6) }) }

  // ----- Beika: a shiba who has read every detective story -----
  const shiba = actor(138, 36, (b, joint) => {
    const fur = '#e8913f', plaid = '#8a5f3c', cape = '#a87a4c'
    legs(b, white, fur, 14, 32, 9)
    loft(b, fur, [[22, 0], [24, 22, 20], [34, 29, 26], [50, 28, 25], [64, 24, 21], [74, 0]], 30, (c) => dot(c, white, 0, 44, 18, 24))
    const t = joint('tail', 0, 38, 24); sweep(t, [fur, fur, fur, fur, white, white], [[0, 0, 0, 7], [4, 8, 9, 9], [6, 22, 12, 10], [2, 32, 6, 9], [-6, 32, -1, 8], [-11, 25, -1, 6], [-10, 20, 0, 0]], 14)
    const checks = (c) => { c.globalAlpha = 0.5; for (let i = -6; i < 7; i++) { line(c, plaid, `M${i * 9} -20 V130`, 2.4); line(c, '#e6c48e', `M${i * 9 + 4.5} -20 V130`, 1) } for (let y = -2; y < 14; y++) line(c, plaid, `M-60 ${y * 9} H60`, 2.4); c.globalAlpha = 1 }
    loft(b, cape, [[44, 36, 33], [46, 37, 34], [58, 32, 29], [70, 24, 21], [76, 19, 17], [77, 17, 15]], 32, (c) => { checks(c); line(c, '#5c3a22', 'M0 40 V80', 1.6); dot(c, sun, 4, 66, 2.6); dot(c, sun, 4, 55, 2.6) })
    const h = joint('head', 0, 76, -2, 0.09)
    loft(h, fur, [[-4, 0], [-2, 20, 18], [5, 33, 26], [15, 38, 29], [25, 35, 28], [35, 27, 23], [41, 0]], 36, (c) => { mirror(c, () => { dot(c, white, 22, 8, 17, 13, 0.4); dot(c, white, 13, 32, 5, 3, 0.2); eye(c, 14, 20, 8.6, '#6a4426', 0.03, '', 1.06); cheeks(c, 27, 9, 5) }); dot(c, white, 0, 8, 15, 11); grin(c, 6, 9, 9) }, (v, s, t) => { if (t > 0) v[2] -= 8 * Math.exp(-s * s * 10 - (v[1] - 10) ** 2 / 80) })
    muzzle(h, ink, 13, -37, 4.4); for (const k of sides) ear(h, fur, '#ffd9b0', k * 27, 30, 2, 10, 20, -k * 0.42)
    const hat = group(h, 0, 32, 1, 0); loft(hat, cape, [[-1, 0], [-1, 28, 25], [4, 28, 25], [14, 22, 20], [21, 10, 9], [23, 0]], 30, checks); for (const k of sides) { loft(group(hat, 0, 0, k * 22), cape, [[-1, 0, 0, k * 3], [-1.4, 20, 12, k * 3], [1, 19, 11, k * 2], [2, 0, 0, 0]], 20) } bow(hat, red, 0, 24, 0, 6)
    for (const k of sides) {
      const a = arm(joint, k, 27, 62, [cape, cape, fur, fur], white, k > 0 ? 0.3 : 0.2, k > 0 ? [8, -12, -26] : [4, -26, -12], 8)
      if (k > 0) { const q = group(a, 8, -4, -36, -0.15); stroke(q, leather, [[0, -14, 0], [0, 3, 0]], 2.4); ring(q, gold, 0, 15, 0, 12, 2); mesh(q, new THREE.CircleGeometry(11.4, 24), '#cfeefa', 0, 15, 0).rotation.y = pi; mesh(q, new THREE.CircleGeometry(11.4, 24), '#cfeefa', 0, 15, 0.4); sweep(q, white, [[-5, 19, -0.8, 0.6], [-1, 22, -0.8, 1.2], [3, 22.6, -0.8, 0.4]], 6) }
    }
  })

  // ----- Roppongi: a penguin who paints -----
  const penguin = actor(126, 38, (b, joint) => {
    const blue = '#34467e'
    for (const k of sides) foot(b, orange, k * 14, k * 3, 10).scale.y = 0.55
    loft(b, blue, [[4, 0], [6, 24, 21], [18, 36, 32], [38, 40, 35], [58, 35, 30], [72, 26, 23], [80, 0]], 34, (c) => { line(c, white, 'M0 4 C-34 6 -36 60 -17 74 L17 74 C36 60 34 6 0 4'); for (const [x, y, q, s] of [[-12, 30, '#ff5f7e', 4], [6, 22, '#35b8e0', 3], [15, 40, sun, 3.6], [-3, 46, '#58c46a', 2.4]]) dot(c, q, x, y, s, s * 0.8, 0.4) })
    sweep(joint('tail', 0, 14, 28), blue, [[0, 4, 0, 9, 4], [0, 0, 10, 7, 3], [0, -4, 17, 0]], 10)
    sweep(b, sun, [[-25, 74, 6, 4], [-16, 72, -20, 5], [0, 70, -28, 5.4], [16, 72, -20, 5], [25, 74, 6, 4], [14, 75, 22, 4], [-14, 75, 22, 4], [-25, 74, 6, 4]], 10); sweep(b, sun, [[8, 69, -27, 5, 2.6], [12, 58, -36, 6, 2.6], [13, 46, -38, 6.4, 2.6], [13, 44, -38, 0]], 10)
    const h = joint('head', 0, 76, -1, -0.08)
    loft(h, blue, [[-5, 0], [-3, 20, 19], [6, 32, 27], [18, 35, 29], [30, 31, 26], [40, 20, 17], [45, 0]], 36, (c) => { mirror(c, () => { dot(c, white, 13, 17, 16, 17, 0.12); eye(c, 14, 20, 8.6, '#4a7fd8', 0, '', 1.1); cheeks(c, 24, 9, 5) }) })
    sweep(h, [sun, orange, orange], [[0, 13, -25, 8, 5], [0, 12, -33, 6.4, 4.4], [0, 9, -40, 3, 2.4], [0, 7, -42, 0]], 12)
    const beret = group(h, -5, 38, 0, 0.24); loft(beret, '#d8344a', [[-3, 0], [-3, 21, 19], [0, 23, 21], [3, 33, 30, -1, -3], [9, 32, 29, -1, -4], [14, 20, 18, 0, -3], [16, 0, 0, 0, -2]], 28); sweep(beret, '#d8344a', [[-2, 14, 0, 2], [-1, 21, 1, 1.6], [0, 23, 1, 0]], 8)
    for (const k of sides) {
      const a = joint('arm' + k, k * 33, 64, 0, k * (k > 0 ? 0.35 : 0.3)); sweep(a, blue, [[0, 6, 0, 0], [0, 2, 0, 6, 11], [k * 5, -14, -8, 6, 11], [k * 6, -26, -19, 5, 8], [k * 5, -31, -27, 0]], 14)
      if (k > 0) { const q = group(a, 8, -27, -25, -0.5); q.rotation.x = -0.3; stroke(q, leather, [[0, -14, 0], [0, 18, 0]], 1.7); loft(q, [steel, '#ff5f7e', '#ff5f7e'], [[17, 2.4], [22, 2.6], [27, 3], [33, 0]], 12) } else {
        const q = group(a, -2, -26, -27, 0.2); q.rotation.x = 0.25; loft(q, '#d99a58', [[-15, 0, 0], [-13, 9, 2], [-4, 18, 2.4], [6, 19, 2.4], [14, 11, 2], [16, 0, 0]], 24); for (const [x, y, c] of [[-10, 4, '#ff5f7e'], [-3, 9, sun], [6, 9, '#58c46a'], [12, 3, '#35b8e0'], [9, -5, '#8a5fd8']]) oval(q, c, x, y, -2.6, 3.4, 3, 1.4)
      }
    }
  })

  return { sakura, owl, tanuki, crepe, zebra, banana, gull, hippo, shiba, penguin }
})())
