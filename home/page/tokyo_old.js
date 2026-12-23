// The old wooden Tokyo: houses looking in over the lane, the shrine with its red gate, the old ticket hall, poles with their
// cables. Drawings only; where they stand: tokyo_sites.js, tokyo_plan.js. Joinery comes from Shitamachi (tokyo.js).
/* global Ads, Crafts, Homes, Planet, Shitamachi, THREE */
'use strict'
const Old = (() => {
  const { pm, row, oak, beam, dark, tile, edge, plaster, copper, verm, sun, bulb, pane, shadow, cut, roof, frame, pin, oval, wire, lantern, noren } = Shitamachi
  const { sin, cos, PI, H } = Shitamachi; const BALL = Planet.get('tokyo').r
  // ----- six kinds of town house, all within 3.56 across and from 2.2 behind to 2.5 before -----
  const K = Homes.kit; const { TIMBER, SLATE, STONE, BRASS, LEAF, SHADE, white, steel, glow, glass, fine } = K
  const GREY = [0x6a5a52, 0xa08c80]; const SOOT = [0x453640, 0x6e5560]; const PALE = [0x9c7048, 0xd0a878]
  const LIME = [0xe0d0b0, 0xfff6e0]; const SAND = [0xc8a870, 0xecd4a0]; const ROOFS = [SLATE, [0x4a5264, 0x7c879a], [0x5f7a80, 0x98b4b6], [0x6a5a58, 0x9c8880]]
  const W = 3.36; const BACK = -1.68 // the walls; the eaves stand out 0.09 at the sides
  const some = (list, i) => list[i % list.length]
  const side = (y, c) => ({ x: 0, y, w: .7, h: .7, c, n: 1, sill: false })
  // behind: the kitchen, its door, what it breathes and burns
  function yard (f, i, top) {
    f.at(0, 0, BACK, PI, () => {
      K.pent(f, { w: 1.25, y: 2.55, out: .42, arms: 2, drain: null, tin: true, c: some([[0x5f7a80, 0x98b4b6], [0x8a5a44, 0xc08a68]], i) })
      K.fan(f, .72, 2.1); K.cooler(f, .7, 0, 1.5); K.pipe(f, 1.54, .09, 0, top - .1, [top + .06, .52])
      if (i % 2) K.bottles(f, -1.32, .24); else { K.gas(f, 1.32); f.box(.56, .5, .34, [0x3f6a9a, 0x8ab4d8], -1.3, .25, .24).box(.6, .05, .38, [0x3f6a9a, 0x8ab4d8], -1.3, .52, .24); K.broom(f, -.92, .16) }
      K.lamp(f, .04, 2.12)
    })
  }
  const KITCHEN = [{ x: -.5, y: 1.13, w: .82, h: 2.02, do: K.door, c: [0x7a6a58, 0xb8a488], frame: TIMBER, on: true }, { x: .68, y: 1.45, w: .62, h: .56, on: true, grille: .12 }]
  // shop below, dwelling above: glass doors, a show window one sees into, the board on the tiled lean-to
  function machiya (f, i, n) {
    const c = some([TIMBER, SOOT, PALE], n); const wall = some([LIME, SAND, [0xb9c4b4, 0xe8efdc]], n + (i >> 3)); const tiles = some(ROOFS, n); const front = 1.42, up = 1.02
    const show = (f, q) => { // what is for sale stands on shelves in the light
      const l = q.x - q.w / 2, b = q.y - q.h / 2
      glow(f, () => f.box(q.w, q.h, .03, [0xffc978, 0xfff0c8], q.x, q.y, -.5)); f.box(q.w, .05, .5, c, q.x, b - .025, -.25)
      for (const [y, d] of [[b + .62, .24], [b + 1.12, .2]]) f.box(q.w - .04, .035, d, c, q.x, y, -.36)
      row(7, (j, a) => { const x = q.x + a * .24; const C = some([verm, copper, sun, [0x3f6a9a, 0x8ab4d8], [0xe8b0c0, 0xffdce4]], j + n)
        if (j % 3 === 0) { K.stick(f, .08, .2, C, x, b + .1, -.2, 0, 0, 8); K.stick(f, .05, .05, BRASS, x, b + .225, -.2, 0, 0, 6) } else f.box(.17, .16 + j % 2 * .08, .16, C, x, b + .08 + j % 2 * .04, -.2)
        if ((j + n) % 3) f.box(.15, .22, .13, some([copper, plaster, verm, sun], j * 3 + n), x, b + .75, -.36); else { K.stick(f, .05, .2, plaster, x, b + .74, -.36, 0, 0, 8, .085); K.stick(f, .04, .06, C, x, b + .87, -.36, 0, 0, 6) }
        K.stick(f, .05, .2, some([[0x5a7a5a, 0xa4c49a], [0xa8482c, 0xe88a5c], plaster], j + n), x, b + 1.24, -.36, 0, 0, 6) })
      for (const x of [-.3, .3]) f.box(.14, .08, .012, white, q.x + x, b + .05, -.06)
      glass(f, () => f.box(q.w, q.h, .012, 0xcdf1ff, q.x, q.y, -.035)); for (const s of pm) f.box(.08, q.h + .1, .16, c, q.x + s * q.w / 2, q.y, -.05).box(q.w + .14, .08, .17, c, q.x, q.y + s * q.h / 2, -.045)
      for (const x of [1, 2]) f.box(.045, q.h, .05, c, l + x * q.w / 3, q.y, -.02); f.box(q.w, .045, .045, c, q.x, b + q.h * .76, -.02)
    }
    K.shell(f, { w: W, back: BACK, front, h: 2.72, c: [0x8a5c40, 0xb8845c], side: wall, room: .56, F: [{ x: -.62, y: 1.38, w: 1.74, h: 1.5, do: show }, { x: .98, y: 1.16, w: 1.12, h: 2.08, do: K.doors, on: true, c }], B: KITCHEN, laps: .3 })
    f.box(1.8, .5, .05, c, -.62, .33, front + .02); row(9, (j, a) => f.box(.03, .44, .02, SHADE, -.62 + a * .2, .33, front + .05))
    K.shell(f, { w: W, back: BACK, front: up, y: 2.72, h: 2.02, c: wall, span: [2, 4.8], F: [{ x: -.3, y: 3.95, w: 1.86, h: .92, n: 4, bars: 2, c, on: n % 2 > 0, sill: false }], B: [{ x: 0, y: 3.8, w: 1.5, h: .9, c, hood: .3 }], L: [side(3.8, c)], R: [side(3.8, c)] })
    K.timber(f, { w: W, back: BACK, front, h: 2.72, c, belts: [.1, 2.68] }); K.timber(f, { w: W, back: BACK, front: up, y: 2.72, h: 2.02, c, belts: [4.68] })
    f.at(0, 0, up, () => { K.shutters(f, 1.02, 3.95, .6, 1.02, c); K.rail(f, -.3, 3.42, 1.98, .34, .24, { c, gap: .16, ends: .22 }); f.box(2.06, .06, .3, c, -.3, 3.4, .12); K.pent(f, { w: 3.54, y: 3.1, out: 1.12, s: .34, c: tiles, wood: c }) })
    const ad = Ads.tenant(); const q = ad && ad.t ? ad : null
    if (q) { f.soft(2.5, .5, .09, .02, c, -.18, 3.24, up + .84); for (const s of pm) f.box(.08, .62, .13, c, -.18 + s * 1.24, 3.2, up + .84).box(.05, .05, .5, c, -.18 + s * 1, 3.4, up + .6); f.box(2.66, .05, .2, c, -.18, 3.52, up + .84).sign({ ...q, at: [-.18, 3.24, up + .888], w: 2.36, h: .43, dim: true, dots: 110 })
      f.box(.07, .5, .5, c, 1.5, 2.12, front + .42).box(.05, .05, .5, c, 1.5, 2.42, front + .26); for (const s of pm) f.sign({ kind: 'poster', t: '', sub: '', icon: q.icon, bg: '#fff3d8', band: q.fg === '#ffffff' ? q.bg : q.fg, at: [1.5 + s * .038, 2.12, front + .42], ry: s * H, w: .44, h: .44, dim: true, dots: 150 }) }
    K.roof(f, { w: 3.54, back: BACK, front: up, y: 4.74, s: .5 + n % 2 * .06, over: .48, c: tiles, wood: c }); K.gable(f, { w: W, back: BACK, front: up, y: 4.74, s: .5 + n % 2 * .06 }, wall)
    lantern(f, .2, 2.12, front + .42, .78); f.rod(.012, .012, .2, dark, .2, 2.46, front + .42)
    f.at(-.72, 0, front + .42, () => { // the bench before the window: boxes of what came in today
      f.box(1.5, .05, .42, c, 0, .42, 0); for (const s of pm) f.box(.06, .42, .36, c, s * .64, .2, 0)
      row(3, (j, a) => { f.box(.44, .14, .36, PALE, a * .48, .52, 0).box(.4, .02, .32, SHADE, a * .48, .59, 0); row(6, k => f.rock(.066, .062, .066, some([[0xf08a20, 0xffbe50], [0xd8402c, 0xff8a6a], [0x5a9a4a, 0xb8dc80]], j + n), a * .48 + (k % 3 - 1) * .125, .63, (k > 2 ? 1 : -1) * .075, { fine: 0, seed: k })); f.box(.16, .11, .012, white, a * .48, .68, .185) })
    })
    if (n % 2) noren(f, .98, 2.14, front + .16, 1.0, some([tile, verm, copper], n), 3)
    K.plant(f, 1.5, front + .3, 1 + n % 5, .9); K.pipe(f, -1.6, front + .1, 0, 2.4, [2.7, 2.2]); K.kerb(f, 3.5, 2.22)
    f.at(-W / 2, 0, 0, -H, () => K.meter(f, 1.05, 1.7)); yard(f, i, 4.4)
  }
  // a dwelling: a bay behind bars, the lattice door, blinds and washing above
  function koshi (f, i, n) {
    const c = some([SOOT, TIMBER, GREY], n); const wall = some([SAND, LIME, [0xa8b8b0, 0xdce8dc]], n); const tiles = some(ROOFS, n + 1); const front = 1.4, up = 1.12
    K.shell(f, { w: W, back: BACK, front, h: 2.7, c: wall, span: [0, 4.8], F: [{ x: .98, y: 1.16, w: 1.12, h: 2.06, do: K.doors, on: true, c, low: .4, up: 6, over: 1 }], B: KITCHEN, laps: .26 })
    K.shell(f, { w: W, back: BACK, front: up, y: 2.7, h: 2.04, c: wall, span: [0, 4.8], F: [{ x: -.78, y: 3.86, w: 1.12, h: 1.06, bars: 2, c, on: n % 3 === 0, curtain: n % 3 ? [0xe8dcc0, 0xfff8e4] : null }, { x: .92, y: 3.86, w: 1.12, h: 1.06, bars: 2, c, on: n % 3 === 1 }], B: [{ x: 0, y: 3.8, w: 1.5, h: .9, c, hood: .3, on: n % 2 > 0 }], L: [side(3.8, c)], R: [side(3.8, c)] })
    K.timber(f, { w: W, back: BACK, front, h: 2.7, c, belts: [.1, 2.66] }); K.timber(f, { w: W, back: BACK, front: up, y: 2.7, h: 2.04, c, belts: [4.68, 3.24], posts: [.07] })
    f.at(0, 0, front, () => {
      // the bay
      f.box(1.74, 1.42, .3, SHADE, -.66, 1.42, .13); glow(f, () => f.box(1.6, 1.2, .02, [0xffc068, 0xfff0c0], -.66, 1.45, .29)); f.box(1.86, .09, .42, c, -.66, .7, .19).box(1.86, .08, .42, c, -.66, 2.14, .19); for (const s of pm) f.box(.09, 1.44, .09, c, -.66 + s * .86, 1.42, .34)
      K.lattice(f, -.66, 1.42, 1.66, 1.38, .36, .092, c); for (const s of pm) f.at(-.66 + s * .885, 0, .17, s * H, () => K.lattice(f, 0, 1.42, .26, 1.38, .01, .09, c)); f.turn(-.66, 2.2, 0, .3, 0, 0, () => f.box(1.98, .05, .54, tiles, 0, .05, .25).box(2, .06, .04, tiles, 0, .05, .53))
      for (const s of pm) f.box(.07, .3, .3, c, -.66 + s * .7, .52, .14, .5)
      const split = [0x8a8a42, 0xd8d890]; row(13, (j, a) => { const x = -.66 + a * .134, C = j % 2 ? split : [0x76793a, 0xc2c47c]; f.box(.134, .24, .022, C, x, .13, .42, -.1).box(.134, .22, .022, C, x, .34, .36, -.5).box(.134, .18, .022, C, x, .48, .22, -1.0) }); for (const [y, z] of [[.2, .435], [.43, .325]]) f.box(1.78, .03, .03, split, -.66, y, z) // split bamboo keeps the rain off the foot
      K.lamp(f, .3, 2.3); K.plate(f, .3, 1.76, Ads.family()); K.letters(f, .28, 1.32, some([[0x3f6a5a, 0x7ab09a], [0xb8403a, 0xe87a6a], steel], n)); f.box(1.2, .1, .46, STONE, .98, .05, .26); f.box(.7, .02, .3, [0x7a5a3a, 0xb08a58], .98, .112, .28)
    })
    f.at(0, 0, up, () => {
      K.pent(f, { w: 3.54, y: 3.08, out: 1.0, s: .34, c: tiles, wood: c })
      for (const x of [-.78, .92]) K.rail(f, x, 3.3, 1.26, .36, .2, { c, gap: .14, ends: .16 })
      if (n % 2) { K.blind(f, .92, 4.0, 1.16, .84, .14); K.wash(f, -.78, 4.5, 1.3, .36, n) } else { K.blind(f, -.78, 4.06, 1.16, .72, .14); K.bedding(f, .92, 3.7, .9, .2, some([[0x3f7ab8, 0x8ac0ec], [0xd87a9a, 0xffc0d4], [0x3f9a8a, 0x94d8c4]], n >> 1)) }
      if (n % 2) for (const s of pm) f.box(.03, .03, .36, c, -.78 + s * .56, 4.54, .18)
    })
    K.roof(f, { w: 3.54, back: BACK, front: up, y: 4.74, s: .46, over: .46, c: tiles, wood: c }); K.gable(f, { w: W, back: BACK, front: up, y: 4.74, s: .46 }, wall)
    K.pots(f, -1.36, front + .68, 3, .42, n); K.can(f, .2, front + .62, undefined, 2.4); K.umbrellas(f, 1.6, front + .24); K.kerb(f, 3.5, 2.28); K.pipe(f, -1.6, front + .1, 0, 2.4, [2.7, 2.18])
    f.at(W / 2, 0, 0, H, () => { K.meter(f, -1.0, 1.75) }); if (n % 3 === 0) K.aerial(f, .9, 5.35, -.3); yard(f, i, 4.4)
  }
  // the little window at the corner: counter of tiles, a telephone, a striped awning
  function tobacco (f, i, n) {
    const c = some([PALE, TIMBER, GREY], n); const wall = some([[0xa8c4b8, 0xe0f0e4], LIME, [0xd8a898, 0xf8d8c8]], n); const chip = some([[0x2f7a7a, 0x7cc4b8], [0x8a3a34, 0xd0786a], [0x3a5a90, 0x86a8d8]], n); const tiles = some(ROOFS, n + 2); const front = 1.42
    const ad = Ads.tenant(); const word = some(['たばこ', '切手', '宝くじ', '塩', '新聞', '氷'], n)
    K.shell(f, { w: W, back: BACK, front, h: 4.74, c: wall, F: [{ x: .98, y: 1.16, w: 1.1, h: 2.06, do: K.doors, on: n % 2 > 0, c }, { x: -.82, y: 1.62, w: 1.36, h: .96, n: 3, bars: 0, c, on: true, sill: false }, { x: -.82, y: 3.75, w: 1.26, h: 1.1, bars: 2, c, curtain: [0xf0d8a8, 0xfff4dc] }, { x: .86, y: 3.75, w: 1.26, h: 1.1, bars: 2, c, on: n % 2 === 0 }], B: [...KITCHEN, { x: 0, y: 3.8, w: 1.5, h: .9, c, hood: .3 }], L: [{ x: .95, y: 1.62, w: .8, h: .96, n: 2, bars: 0, c, on: true, sill: false }, side(3.8, c)], R: [side(3.8, c)] })
    K.timber(f, { w: W, back: BACK, front, h: 4.74, c, belts: [4.68] }); f.box(W + .05, .16, front - BACK + .05, STONE, 0, .08, (front + BACK) / 2); f.box(W + .1, .14, front - BACK + .1, c, 0, 2.88, (front + BACK) / 2)
    f.at(0, 0, front, () => {
      // the counter, its little tiles, the case with small boxes in it
      f.box(1.72, .94, .3, chip, -.82, .57, .15); fine(f, () => { for (let y = .24; y < 1; y += .16) f.box(1.725, .014, .012, K.mix(chip, 1), -.82, y, .303); row(10, (j, a) => f.box(.014, .86, .012, K.mix(chip, 1), -.82 + a * .172, .57, .303)) })
      f.box(1.8, .07, .5, [0xd8c8a8, 0xfff4dc], -.82, 1.075, .2); f.box(.72, .24, .2, c, -1.24, 1.23, .18); row(5, (j, a) => { for (const y of [0, 1]) f.box(.1, .085, .03, some([verm, white, [0x3f6a9a, 0x8ab4d8], sun, copper], j + y * 2 + n), -1.24 + a * .13, 1.175 + y * .11, .29) }); f.box(.76, .03, .24, BRASS, -1.24, 1.365, .18)
      f.at(-.42, 1.11, .26, () => { f.soft(.26, .2, .2, .05, [0xc8301f, 0xff6a50], 0, .1, 0); f.box(.3, .055, .08, [0xc8301f, 0xff6a50], 0, .24, 0); for (const s of pm) f.box(.08, .07, .1, [0xc8301f, 0xff6a50], s * .13, .215, 0); f.rod(.06, .06, .02, white, 0, .1, .108, .0 + H); f.rod(.03, .03, .024, dark, 0, .1, .11, H); f.box(.4, .012, .3, white, 0, .004, 0) }) // the telephone
      row(9, (j, a) => { const s = j % 2 ? white : some([verm, copper, [0x3f6a9a, 0x8ab4d8]], n); f.turn(-.82 + a * .206, 2.62, 0, .42, 0, 0, () => f.box(.206, .03, .82, s, 0, 0, .41)); f.box(.2, .13, .02, s, -.82 + a * .206, 2.22, .752) }); for (const s of pm) f.box(.025, .025, .72, steel, -.82 + s * .9, 2.24, .38).box(.025, .36, .025, steel, -.82 + s * .9, 2.4, .02); f.box(1.86, .05, .05, steel, -.82, 2.63, .03)
      // the red plate that swings out, and the board
      f.box(.05, .8, .4, white, -1.66, 1.62, .42).box(.03, .03, .44, dark, -1.66, 2.06, .26); for (const s of pm) f.sign({ t: word, down: true, at: [-1.66 + s * .03, 1.62, .42], ry: s * H, w: .37, h: .77, bg: '#d8231c', fg: '#ffffff', dim: true, dots: 130 })
      if (ad && ad.t) { f.soft(2.0, .46, .1, .02, c, -.62, 2.92, .1); f.sign({ ...ad, at: [-.62, 2.92, .156], w: 1.9, h: .39, dim: true, dots: 115 }) }
      f.at(.98, 0, 0, () => K.pent(f, { w: 1.34, y: 2.7, out: .62, s: .34, c: tiles, wood: c, arms: 2, drain: null }))
      K.lamp(f, .25, 2.12); K.plate(f, .27, 1.62, Ads.family()); f.box(1.2, .1, .44, STONE, .98, .05, .24)
      for (const x of [-.82, .86]) { K.rail(f, x, 3.12, 1.36, .4, .26, { c: steel, gap: .12, ends: .22 }); f.box(1.4, .035, .28, steel, x, 3.12, .13); for (let j = 0; j < 3; j++) { const u = x + (j - 1) * .4; f.rod(.1, .075, .15, [0xa8482c, 0xe88a5c], u, 3.21, .14); f.rock(.12, .1, .1, LEAF, u, 3.36, .14, { fine: 0, seed: j }); f.rock(.045, .045, .045, some([verm, sun, [0xe88aa6, 0xffc4d4]], j + n), u + .04, 3.45, .2, { fine: 0 }) } }
    })
    f.at(-W / 2, 0, 0, -H, () => { f.box(1.1, .94, .1, chip, .92, .57, .05).box(1.14, .06, .16, [0xd8c8a8, 0xfff4dc], .92, 1.075, .07) })
    K.roof(f, { w: 3.54, back: BACK, front, y: 4.74, s: .42, over: .46, c: tiles, wood: c }); K.gable(f, { w: W, back: BACK, front, y: 4.74, s: .42 }, wall)
    f.at(.28, 0, front + .5, () => { f.box(.44, .5, .4, [0x3f6a9a, 0x8ab4d8], 0, .27, 0); f.box(.4, .04, .36, dark, 0, .54, 0); f.box(.3, .2, .012, white, 0, .32, .206); for (const y of [.36, .3]) f.box(.2, .02, .01, verm, 0, y, .216) }) // a stool box for the papers
    row(4, j => f.box(.3, .035, .22, some([white, plaster], j), .28 + (j % 2) * .02, .58 + j * .037, front + .5, 0, j * .1))
    K.pots(f, -1.48, front + .62, 3, .4, n + 2); K.plant(f, 1.6, front + .56, 5); K.kerb(f, 3.5, 2.26); K.pipe(f, 1.6, front + .1, 0, 4.3, [4.52, 1.94])
    f.at(W / 2, 0, 0, H, () => K.meter(f, -1.0, 1.75)); if (n % 2) K.aerial(f, -.9, 5.3, -.3); yard(f, i, 4.4)
  }
  // a storehouse of white plaster with its lattice of tiles, and the low house beside it
  function kura (f, i, n) {
    const c = some([TIMBER, SOOT, GREY], n); const tiles = some(ROOFS, n); const front = 1.46; const kw = 1.44; const kx = -.98; const base = [0x3a4250, 0x646e7e]
    f.at(kx, 0, 0, () => {
      const low = 1.34; f.box(kw - .1, 4.1, front - BACK - .1, white, 0, 2.05, (front + BACK) / 2); f.box(kw, 4.1 - low, front - BACK, [0xe0ddd4, 0xffffff], 0, low + (4.1 - low) / 2, (front + BACK) / 2).box(kw, low, front - BACK, base, 0, low / 2, (front + BACK) / 2)
      for (const y of [.1, low]) f.box(kw + .07, .1, front - BACK + .07, white, 0, y, (front + BACK) / 2); f.box(kw + .06, .1, front - BACK + .06, white, 0, 3.96, (front + BACK) / 2)
      const net = (w) => fine(f, () => { const g = .3; for (const q of pm) for (let u = -w / 2 - 1.2; u < w / 2 + 1.2; u += g * 1.414) { let a = 0, b = low - .2; const x = (t) => u + q * (t - .55); const t0 = q > 0 ? -w / 2 - u + .55 : u - w / 2 + .55; const t1 = q > 0 ? w / 2 - u + .55 : u + w / 2 + .55; a = Math.max(a, t0); b = Math.min(b, t1); if (b - a > .08) f.box(.045, (b - a) * 1.414, .035, white, x((a + b) / 2), .16 + (a + b) / 2, .012, 0, 0, -q * PI / 4) } })
      f.at(0, 0, front, () => { net(kw)
        f.box(.86, 1.86, .1, white, 0, .96, .05).box(.74, 1.76, .1, [0xd0ccc4, 0xf4f0e8], 0, .92, .08).box(.6, 1.66, .06, c, 0, .87, .13); for (const y of [.4, .9, 1.4]) f.box(.6, .05, .02, dark, 0, y, .17); fine(f, () => row(4, (j, a) => { for (const y of [.4, .9, 1.4]) f.rod(.016, .016, .02, BRASS, a * .16, y, .186, H) })); f.rod(.012, .012, .12, dark, .2, .98, .2); f.box(.1, .12, .04, BRASS, .2, .88, .19)
        f.box(1.02, .08, .4, tiles, 0, 1.98, .18, .25); f.box(.92, .1, .4, STONE, 0, .05, .24)
        f.box(.82, .92, .08, white, 0, 2.92, .04).box(.68, .78, .08, [0xd0ccc4, 0xf4f0e8], 0, 2.92, .07).box(.52, .62, .06, SHADE, 0, 2.92, .1); fine(f, () => row(4, (j, a) => f.rod(.018, .018, .62, dark, a * .13, 2.92, .15))); for (const s of pm) f.at(s * .43, 2.92, .12, s * -.75, () => { f.box(.32, .76, .1, white, s * .17, 0, 0).box(.24, .64, .1, [0xd0ccc4, 0xf4f0e8], s * .17, 0, .02) }) // the thick shutters stand open
        for (const s of pm) for (const y of [2.3, 3.6]) { f.rod(.05, .06, .04, white, s * .58, y, .02, H); f.tube([[s * .58, y, .03], [s * .58, y, .12], [s * .58, y + .07, .14]], .016, dark) }
        f.rod(.2, .2, .03, base, 0, 4.36, .02, H); f.ring(.17, .018, white, 0, 4.36, .04); f.sign({ t: '水', at: [0, 4.36, .048], w: .28, h: .28, bg: null, fg: '#ffffff', dim: true, dots: 200 }) }) // 'water', against fire
      f.at(-kw / 2, 0, (front + BACK) / 2, -H, () => { net(front - BACK); f.box(.5, .5, .06, white, 0, 3, .03).box(.38, .38, .06, SHADE, 0, 3, .05) }); f.at(0, 0, BACK, PI, () => { net(kw); f.box(.5, .5, .06, white, 0, 3, .03).box(.38, .38, .06, SHADE, 0, 3, .05) })
      // its own roof, the gable to the street
      f.at(0, 0, (front + BACK) / 2, H, () => { const half = (front - BACK) / 2; K.roof(f, { w: front - BACK + .5, back: -kw / 2, front: kw / 2, y: 4.1, s: .62, over: .03, c: tiles, wood: white, drain: null }); K.gable(f, { w: half * 2, back: -kw / 2, front: kw / 2, y: 4.1, s: .62 }, 0xf6f3ec) })
    })
    const hw = 1.94; const hx = .71; const wall = some([SAND, LIME], n) // the house
    f.at(hx, 0, 0, () => {
      const z = 1.24; K.shell(f, { w: hw, back: BACK, front: z, h: 2.76, c: wall, F: [{ x: .38, y: 1.16, w: 1.0, h: 2.06, do: K.doors, on: true, c, low: .4, up: 5, over: 2 }, { x: -.58, y: 1.62, w: .56, h: .8, n: 1, c, on: true, sill: true }], B: [{ x: .3, y: 1.13, w: .8, h: 2.02, do: K.door, c: [0x7a6a58, 0xb8a488], frame: TIMBER, on: true }, { x: -.5, y: 1.6, w: .6, h: .6, grille: .12, on: true }], laps: .26 }); K.timber(f, { w: hw, back: BACK, front: z, h: 2.76, c, belts: [.1, 2.7] })
      f.at(0, 0, z, () => { K.lattice(f, -.58, 1.62, .66, .9, .1, .1, c); K.lamp(f, -.18, 2.28); K.plate(f, -.2, 1.62, Ads.family()); f.box(1.2, .1, .46, STONE, .36, .05, .26); if (n % 2) noren(f, .38, 2.2, .14, .96, some([tile, verm], n), 3) })
      K.roof(f, { w: hw + .1, back: BACK, front: z, y: 2.76, s: .46, over: .52, c: tiles, wood: c }); K.gable(f, { w: hw, back: BACK, front: z, y: 2.76, s: .46 }, wall)
      K.pots(f, -.86, z + .5, 2, .36, n); K.broom(f, .92, z + .16); K.milk(f, -.1, z + .62); K.pipe(f, .9, z + .09, 0, 2.2, [2.5, z + .58])
      f.at(0, 0, BACK, PI, () => { K.fan(f, -.62, 2.16); K.cooler(f, -.45, 0, 1.2, -1); K.lamp(f, .84, 2.1) })
    })
    f.at(kx, 0, front + .42, () => { row(3, j => { const x = (j === 2 ? 0 : j - .5) * .52, y = j === 2 ? .52 : 0; f.lathe([[0, 0], [.2, 0], [.24, .12], [.24, .36], [.2, .5], [0, .5]], [0xd8c088, 0xfff0c8], x, y, 0); for (const h of [.1, .4]) f.ring(.225, .014, [0x9a7a40, 0xd8b870], x, y + h, 0, H); f.rod(.11, .11, .012, white, x, y + .25, .243, H).rod(.06, .06, .014, verm, x, y + .25, .25, H) }) }) // casks of rice wine
    K.kerb(f, 3.5, 2.24)
  }
  // nineteen-fifties: mortar with a false front, the sides of ribbed tin, iron bars, a place on the roof to dry things
  function mortar (f, i, n) {
    const wall = some([[0x8ab8a8, 0xccece0], [0xd8a09a, 0xf8d0c8], [0xd0b880, 0xf6e8bc], [0x8aa4c4, 0xc8dcf0]], n); const c = some([[0x7a8a90, 0xb8c8cc], PALE, white], n); const tin = some([[0x5f7a88, 0x9cb8c4], [0x8a5444, 0xc88870], [0x5a7a64, 0x98b89c]], n); const front = 1.44; const top = 4.7
    K.shell(f, { w: W, back: BACK, front, h: top, c: wall, side: tin, F: [{ x: -.98, y: 1.13, w: .92, h: 2.06, do: K.door, c: some([[0x8a4a34, 0xc8805c], [0x3f6a5a, 0x7ab09a], [0x3f5a8a, 0x86a4d4]], n), frame: c, on: true }, { x: .72, y: 1.55, w: 1.46, h: .96, n: 3, bars: 1, c, on: n % 2 === 0, grille: .13 }, { x: -.86, y: 3.72, w: 1.0, h: 1.0, c, on: n % 2 > 0, bars: 2 }, { x: .76, y: 3.72, w: 1.4, h: 1.0, n: 4, c, bars: 2, curtain: null }], B: [...KITCHEN, { x: 0, y: 3.8, w: 1.5, h: .9, c, hood: .3 }], L: [side(3.8, c)], R: [side(3.8, c)] })
    for (const s of pm) f.at(s * W / 2, 0, -.05, s * H, () => { const hole = [[-.5, .5, 3.3, 4.3]]; fine(f, () => { for (let x = -1.4; x < 1.45; x += .14) for (const [a, b] of Math.abs(x) < .5 ? [[.2, 3.28], [4.32, top]] : [[.2, top]]) f.box(.05, b - a, .03, tin, x, (a + b) / 2, .006) }); f.box(.5, .7, .02, [0x9a5a3a, 0xc88a60], hole[0][0] - .4, 1.2 + n % 3 * .4, .034); for (const y of [1.65, 3.1]) f.box(2.95, .03, .045, tin, 0, y, .012) })
    f.at(0, 0, front, () => {
      // the false front: bands, a stepped top, a round window
      f.box(W + .06, .2, .1, STONE, 0, .1, .03); for (const y of [2.78, 2.9]) f.box(W + .05, .05, .09, white, 0, y, .03); f.box(W + .04, .62, .16, K.mix(wall, 1), 0, top + .3, -.06).box(W + .12, .07, .26, white, 0, top + .64, -.05).box(1.5, .34, .16, K.mix(wall, 1), 0, top + .84, -.06).box(1.6, .07, .26, white, 0, top + 1.04, -.05); for (const s of pm) f.box(.1, 1.72, .06, K.mix(wall, 1), s * (W / 2 - .05), 3.8, .02)
      for (const x of [-.07, .07, 0]) f.box(.035, 1.6, .035, white, x - .1, 3.72, .01)
      const ad = n % 2 ? Ads.tenant() : null; if (ad && ad.t) { f.box(2.3, .5, .07, c, .34, 2.46, .06); f.sign({ ...ad, at: [.34, 2.46, .1], w: 2.22, h: .43, dim: true, dots: 110 }) } else { f.rod(.26, .26, .05, white, 0, top + .52, .03, H).rod(.2, .2, .03, pane, 0, top + .52, .05, H); f.box(.4, .03, .02, white, 0, top + .52, .072).box(.03, .4, .02, white, 0, top + .52, .072) }
      f.turn(-.98, 2.38, 0, .16, 0, 0, () => { f.box(1.3, .03, .66, tin, 0, 0, .33); fine(f, () => row(10, (j, a) => f.box(.05, .035, .66, tin, a * .13, .025, .33))); f.box(1.32, .06, .03, tin, 0, 0, .67) }); for (const s of pm) f.box(.03, .03, .62, dark, -.98 + s * .5, 2.18, .28, -.42)
      K.lamp(f, -.36, 2.2); K.plate(f, -.36, 1.68, Ads.family(), .14, .34); K.letters(f, -.3, 1.24, sunny(n)); f.box(1.14, .12, .5, STONE, -.98, .05, .27); f.box(.7, .02, .32, [0x4a6a4a, 0x8aac7a], -.98, .12, .28)
      K.rail(f, .76, 3.1, 1.54, .36, .24, { c: steel, gap: .13, ends: .2 }); f.box(1.58, .03, .26, steel, .76, 3.1, .12); K.shutters(f, -1.52, 3.72, .24, 1.1, c)
      K.cooler(f, 1.05, 0, 2.05, .9); K.pipe(f, -1.6, .08, 0, top)
    })
    // tin roof behind, falling to the yard, and the drying deck
    const d = front - BACK - .1; f.turn(0, top + .42, front - .16, 0, PI, 0, () => f.turn(0, 0, 0, .16, 0, 0, () => K.slope(f, 3.5, d + .35, .3, { c: tin, tin: true, gap: .34 }))); for (const q of pm) cut(f, [[-d / 2, 0], [-d / 2, .4], [d / 2, 0]], .12, tin[1], q * (W / 2 - .07), top - .02, (front + BACK) / 2 - .05, H)
    f.at(.35, top + .52, -.35, () => {
      f.box(2.2, .07, 1.5, PALE, 0, .1, 0); fine(f, () => row(10, (j, a) => f.box(.02, .02, 1.5, SHADE, a * .22, .135, 0))); for (const x of [-1, 1]) for (const z of [-.68, .68]) f.box(.07, .7, .07, TIMBER, x, -.2, z).box(.06, 1.5, .06, TIMBER, x, .85, z)
      for (const z of [-.68, .68]) f.at(0, .12, z, () => K.rail(f, 0, 0, 2, .56, 0, { c: TIMBER, gap: .2 })); for (const x of pm) f.box(.05, .05, 1.36, TIMBER, x, .68, 0).box(.05, .05, 1.36, TIMBER, x, 1.56, 0)
      K.wash(f, 0, 1.5, 2.2, .12, n); K.wash(f, 0, 1.5, 2.2, -.4, n + 2)
    })
    if (n % 2 === 0) K.aerial(f, -1.25, top + .3, -.4)
    K.pots(f, .1, front + .68, 3, .36, n + 1); K.can(f, 1.52, front + .62, [0xb8403a, 0xf08a70], -2); K.kerb(f, 3.5, 2.28); f.at(-W / 2, 0, 0, -H, () => { K.meter(f, 1.3, 1.75) }); yard(f, i, top - .2)
  }
  const sunny = (n) => some([[0xb8403a, 0xe87a6a], [0xd89a30, 0xffd884], steel], n)
  // set back behind a fence: a roofed gate, a pine over the wall, stepping stones to the porch
  function gated (f, i, n) {
    const c = some([GREY, TIMBER, SOOT], n); const wall = some([SAND, LIME, [0xb0a890, 0xe4dcc4]], n); const tiles = some(ROOFS, n + 3); const front = .52; const up = .2
    K.shell(f, { w: W, back: BACK, front, h: 2.6, c: wall, span: [0, 4.6], F: [{ x: .92, y: 1.16, w: 1.12, h: 2.0, do: K.doors, on: true, c, low: .35, up: 6, over: 2 }, { x: -.68, y: 1.3, w: 1.66, h: 1.7, do: K.doors, on: true, c, n: 2, low: .3, up: 3, over: 3 }], B: KITCHEN, laps: .26 })
    K.shell(f, { w: W, back: BACK, front: up, y: 2.6, h: 1.9, c: wall, span: [0, 4.6], F: [{ x: -.6, y: 3.66, w: 1.5, h: .96, n: 3, bars: 2, c, on: n % 2 === 0, sill: false }], B: [{ x: 0, y: 3.7, w: 1.4, h: .84, c, hood: .3 }], L: [side(3.7, c)], R: [side(3.7, c)] })
    K.timber(f, { w: W, back: BACK, front, h: 2.6, c, belts: [.1, 2.56] }); K.timber(f, { w: W, back: BACK, front: up, y: 2.6, h: 1.9, c, belts: [4.44], posts: [.44] })
    f.at(0, 0, up, () => { K.rail(f, -.6, 3.12, 1.62, .34, .2, { c, gap: .14, ends: .16 }); f.rod(.36, .36, .06, c, 1.05, 3.68, .02, H); glow(f, () => f.rod(.29, .29, .03, bulb, 1.05, 3.68, .045, H)); fine(f, () => { for (const a of [-.1, .1]) f.box(.025, .56, .025, c, 1.05 + a, 3.68, .068).box(.56, .025, .025, c, 1.05, 3.68 + a, .072) }); K.pent(f, { w: 3.54, y: 2.94, out: .92, s: .34, c: tiles, wood: c }) })
    f.box(1.84, .09, .42, PALE, -.68, .4, front + .24); for (const s of pm) f.box(.08, .36, .08, c, -.68 + s * .8, .18, front + .38); f.box(1.2, .1, .4, STONE, .92, .05, front + .24)
    K.roof(f, { w: 3.54, back: BACK, front: up, y: 4.5, s: .5, over: .46, c: tiles, wood: c }); K.gable(f, { w: W, back: BACK, front: up, y: 4.5, s: .5 }, wall)
    // the garden
    const Z = 2; row(3, j => f.rod(.17, .19, .06, STONE, .92 + (j % 2 - .5) * .16, .03, front + .62 + j * .36)); f.rock(.34, .13, .26, [0x4a8a4a, 0x9cc76a], -.3, .06, 1.35, { fine: 1, seed: i }); f.rock(.2, .2, .18, STONE, -.02, .08, 1.3, { fine: 1, seed: i + 2 })
    f.at(-.32, 0, 1.62, () => { f.rod(.1, .13, .12, STONE, 0, .06, 0); f.rod(.06, .07, .5, STONE, 0, .34, 0); f.box(.26, .06, .26, STONE, 0, .62, 0); f.box(.17, .18, .17, STONE, 0, .74, 0); glow(f, () => f.box(.1, .11, .18, bulb, 0, .74, 0).box(.18, .11, .1, bulb, 0, .74, 0)); f.add(new THREE.ConeGeometry(.25, .17, 6), STONE, 0, .91, 0); oval(f, STONE, 0, 1.03, 0, .045) }) // a lantern of stone
    f.tube([[-1.2, 0, 1.45], [-1.05, .75, 1.55], [-1.32, 1.4, 1.5], [-1.0, 1.95, 1.62], [-1.1, 2.3, 1.55]], .1, TIMBER, .035); for (const [x, y, z, r] of [[-1.38, 1.5, 1.5, .33], [-.72, 1.86, 1.62, .36], [-1.32, 2.12, 1.5, .3], [-1.05, 2.42, 1.55, .33]]) { f.rock(r, r * .36, r * .8, [0x1f5f48, 0x6aa464], x, y, z, { fine: 1, seed: x * 7 }); f.rock(r * .6, r * .28, r * .5, [0x2f7a54, 0x8cc074], x + .04, y + r * .25, z, { fine: 0, seed: y }) }
    // the fence: boards on a foot of stone under a little roof
    f.box(1.84, .26, .16, STONE, -.83, .13, Z); f.box(1.8, 1.06, .07, c, -.83, .78, Z); fine(f, () => row(13, (j, a) => f.box(.022, 1.0, .02, SHADE, -.83 + a * .14, .78, Z + .038))); for (const x of [-1.7, -.83, .02]) f.box(.1, 1.24, .13, c, x, .72, Z); for (const y of [.5, 1.1]) f.box(1.8, .05, .04, c, -.83, y, Z + .05)
    for (const s of pm) f.at(0, 0, Z, s < 0 ? PI : 0, () => f.turn(s * -.83, 1.44, 0, .5, 0, 0, () => { f.box(1.86, .05, .24, tiles, 0, .02, .1); fine(f, () => row(8, (j, a) => f.box(.05, .04, .25, tiles, a * .24, .05, .105))) })); f.rod(.045, .045, 1.88, tiles, -.83, 1.47, Z, 0, 0, H)
    // the gate
    f.at(.92, 0, Z, () => {
      for (const s of pm) { f.box(.15, 2.16, .15, c, s * .7, 1.08, 0); f.box(.24, .12, .24, STONE, s * .7, .05, 0); f.box(.09, 1.7, .09, c, s * .7, .85, -.42) } f.box(1.74, .15, .16, c, 0, 2.1, 0).box(1.4, .1, .1, c, 0, 1.88, 0); f.box(1.26, .04, .3, STONE, 0, .02, 0)
      for (const s of pm) f.at(s * .62, 0, -.02, s * -1.2, () => { const u = -s * .3; f.box(.58, .07, .05, c, u, 1.74, 0).box(.58, .07, .05, c, u, .12, 0).box(.58, .06, .05, c, u, .8, 0); for (const q of pm) f.box(.06, 1.68, .05, c, u + q * .27, .93, 0); f.box(.5, .62, .02, c, u, .46, 0); fine(f, () => row(6, (j, a) => f.box(.022, .9, .03, c, u + a * .085, 1.27, 0))) }) // both leaves stand open
      for (const k of [0, 1]) f.at(0, 0, 0, k * PI, () => f.turn(0, 2.5, 0, .5, 0, 0, () => K.slope(f, 1.62, .56, .25, { c: tiles, wood: c, gap: .2, caps: !k }))); f.box(1.6, .13, .16, tiles, 0, 2.66, 0); f.rod(.055, .055, 1.62, tiles, 0, 2.75, 0, 0, 0, H); for (const s of pm) f.box(.07, .28, .24, tiles, s * .8, 2.7, 0)
      f.at(-.7, 0, .075, () => { K.plate(f, 0, 1.62, Ads.family(), .14, .36); f.box(.09, .14, .03, dark, 0, 1.24, .015).rod(.022, .022, .02, BRASS, 0, 1.22, .035, H) }); f.at(.7, 0, .075, () => K.lamp(f, 0, 1.76))
    })
    f.at(-.6, 0, Z + .06, () => K.letters(f, 0, .92, sunny(n))); K.milk(f, .0, Z + .2); K.pots(f, -1.48, Z + .22, 2, .42, n + 3)
    f.at(-W / 2, 0, 0, -H, () => K.meter(f, .2, 1.75)); K.pipe(f, -1.58, front + .09, 0, 2.36, [2.62, up + .98]); yard(f, i, 4.2); K.kerb(f, 3.5, 1.9)
  }
  const KINDS = [machiya, koshi, mortar, gated, tobacco, kura]
  function home (f, i) { shadow(f, 2.1, 2); KINDS[i % 6](f, i, Math.floor(i / 6)) }
  // Torii, with swept caps
  function gate (f, i) {
    const RED = [0xd23c26, 0xf2664a], INK = [0x2b2a34, 0x4a4856]
    for (const k of pm) f.at(1.42 * k, 0, 0, () => {
      f.lathe([[.4, 0], [.39, .1], [.3, .19], [.2, .22], [0, .22]], STONE, 0, 0, 0)
      f.rod(.148, .206, 4.2, RED, 0, 2.02, 0, 0, 0, k * .057); f.rod(.212, .224, .5, INK, k * .1, .42, 0, 0, 0, k * .057); f.rod(.19, .19, .09, INK, -k * .108, 3.93, 0).rod(.22, .19, .07, RED, -k * .112, 4.01, 0)
      for (const q of pm) f.box(.1, .15, .27, INK, -k * .075 + q * .2, 3.54, 0, 0, 0, q * .12) // wedges
    })
    f.box(4.32, .2, .19, RED, 0, 3.41, 0); for (const k of pm) f.box(.05, .23, .22, INK, k * 2.15, 3.41, 0)
    const cap = row(9, (j, a) => [a * .6, .026 * a * a]), band = (w, lo, hi, d, c) => cut(f, cap.map(([x, y]) => [x * w, y + lo]).concat(cap.map(([x, y]) => [x * w, y + hi]).reverse()), d, c, 0, 4.06, 0)
    band(.93, 0, .19, .32, RED); band(.985, .17, .28, .4, 0xf6ead0); band(1, .26, .42, .54, INK)
    f.box(.5, .52, .1, INK, 0, 3.77, .1).box(.44, .46, .1, BRASS, 0, 3.77, .115); for (const q of pm) f.sign({ t: '稲荷', down: true, at: [0, 3.77, q > 0 ? .172 : -.062], ry: q > 0 ? 0 : PI, w: .36, h: .4, bg: '#a8281c', fg: '#ffe9ae', dim: true, dots: 190 })
    if (i === 1) rope(f, 1.36, 3.2, .3, 0)
  }
  // straw rope between two posts, w to each side, with folded paper and tassels
  function rope (f, w, y, sag, z) {
    const at = (t) => [t * w, y - sag * (1 - t * t), z]; f.tube([-1, -.66, -.33, 0].map(at), .035, [0xb8964a, 0xf0dc98], .075); f.tube([1, .66, .33, 0].map(at), .035, [0xb8964a, 0xf0dc98], .075)
    fine(f, () => row(17, (j, a) => { const [x, h] = at(a / 9); f.box(.02, .16 - Math.abs(a) * .009, .165 - Math.abs(a) * .009, 0x9a7638, x, h, z, 0, 0, .6) }))
    row(4, (j, a) => { const [x, h] = at(a * .44); for (let k = 0; k < 4; k++) f.box(.1, .11, .014, 0xffffff, x + (k % 2 ? .05 : -.02) + k * .012, h - .12 - k * .095, z + .02 + k * .004, 0, 0, k % 2 ? -.25 : .1) }); row(3, (j, a) => { const [x, h] = at(a * .44); K.stick(f, .025, .28, [0xb8964a, 0xf0dc98], x, h - .2, z, 0, 0, 6, .06) })
  }
  // The rice shrine: a red hall on a stone foot, its roof swept far out over the steps
  function shrine (f) {
    const RED = [0xc83a26, 0xf2694c], WHITE = [0xe8e0d0, 0xfffaf0], COPPER = [0x3a7068, 0x86bca8], GOLD = BRASS, FLOOR = .955
    shadow(f, 3.4, 3.4); const back = -2.1, front = .92, w = 3.9, mid = (back + front) / 2
    // foot, veranda, steps
    f.box(5.5, .3, 4.3, STONE, 0, .13, -.35).box(5.6, .07, 4.4, [0xa5a9ab, 0xe0e1dc], 0, .3, -.35); for (const x of [-2.35, -1.2, 0, 1.2, 2.35]) for (const z of [-2.35, -.9, .5, 1.62]) if (Math.abs(x) > 2 || z > 1 || z < -2) f.box(.14, .6, .14, RED, x, .6, z)
    f.box(5.1, .1, 4.36, [0x9c6a42, 0xd8a870], 0, FLOOR - .06, -.32); fine(f, () => row(24, (j, a) => f.box(.02, .012, 4.36, 0x7a4e30, a * .21, FLOOR - .006, -.32))); f.box(5.16, .13, .06, RED, 0, FLOOR - .1, 1.87); for (const k of pm) f.box(.06, .13, 4.4, RED, k * 2.56, FLOOR - .1, -.32)
    row(6, j => { const top = .105 + j * .17, z = 3.62 - .31 * j; f.box(3.64, top + .1, .36, [0x8a8e96, 0xc6c9cc], 0, top / 2 - .05, z).box(3.66, .035, .04, [0xb9bdc4, 0xe4e6e6], 0, top - .015, z + .175) })
    for (const k of pm) { cut(f, [[1.86, 0], [3.8, 0], [3.8, .2], [3.55, .28], [1.98, 1.14], [1.86, 1.14]], .24, STONE, k * 1.96, 0, 0, -H); cutGold(f, k * 1.96) }
    // the hall
    K.shell(f, { w, back, front, y: FLOOR - .02, h: 3.4, c: WHITE, F: [{ x: 0, y: FLOOR + 1.3, w: 2.5, h: 2.5, do: K.doors, n: 4, c: RED, on: true, low: .8, up: 4, over: 5 }], L: [{ x: -.1, y: 2.75, w: 1.3, h: 1.1, c: RED, n: 1, bars: 0, paint: [0x2f6a4c, 0x6aa87c], sill: true }], R: [{ x: .1, y: 2.75, w: 1.3, h: 1.1, c: RED, n: 1, bars: 0, paint: [0x2f6a4c, 0x6aa87c], sill: true }] })
    for (const s of pm) f.at(s * w / 2, 0, mid, s * H, () => { fine(f, () => row(10, (j, a) => f.box(.05, 1.06, .04, [0x3f8a5c, 0x8ac89a], s * .1 + a * .125, 2.75, -.04))); for (const x of [-.78, .82]) f.box(.12, 3.36, .06, RED, x, FLOOR + 1.68, .015) })
    K.timber(f, { w, back, front, y: FLOOR, h: 3.38, c: RED, belts: [FLOOR + .1, 2.02 + .02, 3.62, 4.26], posts: [-1.42, 1.42] }); f.at(0, 0, back, PI, () => f.box(.12, 3.36, .06, RED, 0, FLOOR + 1.68, .015))
    for (const s of pm) for (const y of [2.04, 3.62]) for (const x of [-1.42, 1.42]) K.stick(f, .05, .03, GOLD, x, y, front + s * .0 + .05, H, 0, 8)
    f.box(w - .02, .95, .12, WHITE, 0, 4.76, back + .08).box(w - .02, 1.15, .12, WHITE, 0, 4.86, front - .08)
    // rail of the veranda, open at the steps; onion caps on its posts
    for (const k of pm) { f.at(k * 2.42, FLOOR, -.32, H, () => K.rail(f, 0, 0, 4.1, .5, 0, { c: RED, gap: .3 })); f.at(k * 2.12, FLOOR, 1.73, () => K.rail(f, 0, 0, .6, .5, 0, { c: RED, gap: .3 })); for (const [x, z] of [[2.42, 1.73], [1.82, 1.73], [2.42, -2.37]]) f.lathe([[.05, 0], [.075, .03], [.05, .06], [.08, .12], [.05, .19], [0, .25]], GOLD, k * x, FLOOR + .54, z) }
    // posts of the porch and its beam, arms with a carved nose
    for (const k of pm) { f.box(.44, .2, .44, STONE, k * 2.3, .08, 2.86); f.box(.25, 4.1, .25, RED, k * 2.3, 2.2, 2.86); for (const y of [.36, 3.78]) f.box(.27, .16, .27, GOLD, k * 2.3, y, 2.86); f.box(.9, .15, .2, RED, k * 2.3, 4.2, 2.86).box(.46, .14, .3, RED, k * 2.3, 4.08, 2.86); f.box(.13, .2, 2.0, RED, k * 2.02, 4.02, 1.9, .07); cut(f, [[0, 0], [.42, .03], [.5, .14], [.4, .24], [.24, .19], [.14, .27], [0, .27]], .14, WHITE, k * 2.42, 3.66, 2.86, k > 0 ? 0 : PI) }
    f.box(5.7, .27, .17, RED, 0, 4.41, 2.86).box(5.0, .26, .22, RED, 0, 3.88, 2.86).box(4.4, .1, .24, 0xf6ead0, 0, 3.7, 2.86); for (const x of [-1.1, 0, 1.1]) f.box(.5, .14, .24, RED, x, 4.1, 2.86).box(.2, .12, .26, WHITE, x, 4.1, 2.87); rope(f, 2.12, 3.62, .32, 3.02)
    f.turn(0, 4.05, 3.06, .2, 0, 0, () => f.box(.62, .84, .08, 0x302f39, 0, 0, 0).box(.56, .78, .08, GOLD, 0, 0, .014).sign({ t: '稲荷大明神', down: true, at: [0, 0, .06], w: .46, h: .68, bg: '#a8281c', fg: '#ffe9ae', dim: true, dots: 170 }))
    // the bells on their rope, the box for coins
    f.box(2.9, .12, .14, RED, 0, 3.58, 1.7); for (const x of [-.75, .75]) { for (let k = 0; k < 9; k++) K.stick(f, .05 + k * .003, .19, k % 2 ? 0xf6f0e0 : [0xc83a26, 0xf2694c], x, 3.12 - k * .18, 1.7, 0, 0, 7); f.ball(.17, GOLD, x, 3.36, 1.7); f.ring(.172, .015, 0x9a6a1c, x, 3.36, 1.7, H); f.box(.2, .03, .06, dark, x, 3.24, 1.82); K.stick(f, .11, .1, GOLD, x, 1.52, 1.7, 0, 0, 8, .13) }
    f.at(0, FLOOR, 1.4, () => { f.box(1.6, .1, .56, OAK, 0, .05, 0).box(1.5, .5, .46, OAK, 0, .33, 0).box(1.66, .09, .6, OAK, 0, .6, 0); row(8, (j, a) => f.box(.07, .06, .5, 0x6a4028, a * .19, .66, 0)); for (const s of pm) f.box(.08, .54, .5, 0x6a4028, s * .72, .34, 0).box(.1, .08, .64, GOLD, s * .79, .6, 0); f.sign({ t: '奉納', at: [0, .33, .236], w: .62, h: .3, bg: null, fg: '#ffe9ae', dim: true, dots: 170 }) })
    for (const k of pm) { lantern(f, k * 1.62, 3.1, 2.3, 1.25); K.stick(f, .015, .34, dark, k * 1.62, 3.68, 2.3); f.at(k * 1.95, FLOOR, 1.3, () => { K.stick(f, .09, .26, WHITE, 0, .13, 0, 0, 0, 9, .07); for (let j = 0; j < 5; j++) f.rock(.1, .12, .08, LEAF, .05 * cos(j * 1.3), .36 + j * .07, .05 * sin(j * 1.3), { fine: 0, seed: j }) }) }
    // the roof: one curve from the ridge, long before, short behind
    const FORE = [[-.55, 7.05], [.3, 6.12], [1.3, 5.38], [2.42, 4.84], [3.55, 4.52]], HIND = [[-.55, 7.05], [-1.35, 6.1], [-2.15, 5.35], [-3.02, 4.86]], RW = 6.3
    for (const [line, k] of [[FORE, 1], [HIND, -1]]) for (let j = 0; j + 1 < line.length; j++) {
      const [a, b] = [line[j], line[j + 1]], run = Math.abs(b[0] - a[0]), l = Math.hypot(run, a[1] - b[1]), last = j + 2 === line.length
      f.at(0, a[1], a[0], k < 0 ? PI : 0, () => f.turn(0, 0, 0, Math.atan2(a[1] - b[1], run), 0, 0, () => {
        f.box(RW, .1, l + .06, mix2(COPPER, .15), 0, .05, l / 2).box(RW - .16, .08, l + .02, RED, 0, -.04, l / 2); const n = 17; for (let q = 0; q <= n; q++) f.add(new THREE.CylinderGeometry(.05, .05, l + .03, 6, 1, true), COPPER, (q / n - .5) * (RW - .3), .12, l / 2, H); for (let q = 0; q < 3; q++) f.box(RW - .04, .03, l / 3 + .02, COPPER, 0, .108, (q + .5) * l / 3, -.05)
        for (const s of pm) { f.box(.16, .1, l + .05, COPPER, s * (RW / 2 - .05), .14, l / 2); f.box(.09, .3, l + .05, RED, s * (RW / 2 - .1), -.15, l / 2).box(.095, .05, l + .05, GOLD, s * (RW / 2 - .1), -.3, l / 2) }
        if (last || j + 3 === line.length) fine(f, () => { for (let q = 0; q <= 20; q++) { f.box(.07, .09, l + .02, RED, (q / 20 - .5) * (RW - .5), -.12, l / 2); if (last) f.box(.075, .095, .03, 0xf6ead0, (q / 20 - .5) * (RW - .5), -.12, l + .02) } })
        if (last) { f.box(RW, .16, .08, COPPER, 0, .02, l + .06).box(RW - .1, .06, .05, GOLD, 0, -.07, l + .05); if (k > 0) for (let q = 0; q <= n; q++) K.stick(f, .068, .05, COPPER, (q / n - .5) * (RW - .3), .1, l + .1, H, 0, 7) }
      }))
    }
    // gables: white, a post and beams in red, a gilt fish under the point of the boards
    const under = HIND.slice(0, 3).reverse().concat(FORE.slice(1, 3)).map(([z, y]) => [z, y - .1]); for (const s of pm) { f.plate([[-2.05, 4.25], ...under.filter(([z]) => z > -2.05 && z < .9), [.88, 5.4], [.88, 4.25]].map(([z, y]) => [-z, y]), .1, WHITE, s * (w / 2 - .06), 0, 0, 0, H, 0, 0); f.box(.1, 2.5, .16, RED, s * (w / 2 + .01), 5.5, -.55).box(.1, .15, 2.7, RED, s * (w / 2 + .01), 5.2, -.6).box(.1, .13, 1.5, RED, s * (w / 2 + .01), 5.95, -.55); cut(f, [[0, 0], [.2, -.16], [.13, -.42], [.24, -.6], [0, -.78], [-.24, -.6], [-.13, -.42], [-.2, -.16]], .07, GOLD, s * (RW / 2 - .02), 6.86, -.55, H) }
    // ridge, its logs, the crossed horns
    f.box(RW + .1, .34, .44, COPPER, 0, 7.18, -.55).box(RW + .2, .08, .58, mix2(COPPER, 1), 0, 7.38, -.55); for (const s of pm) { f.box(.08, .5, .58, GOLD, s * (RW / 2 + .06), 7.2, -.55); for (const q of pm) f.at(s * (2.72 + q * .055), 7.12, -.55, () => f.turn(0, 0, 0, q * .62, 0, 0, () => { f.box(.1, 2.5, .2, OAK, 0, .8, 0).box(.12, .16, .22, GOLD, 0, 1.96, 0) })) } row(5, (j, a) => { f.rod(.15, .15, 1.0, OAK, a * .92, 7.55, -.55, H); for (const q of pm) f.rod(.16, .16, .08, GOLD, a * .92, 7.55, -.55 + q * .48, H) })
  }
  const OAK = [0x8a5a38, 0xc89464]; const mix2 = (c, t) => K.mix(c, t); const cutGold = (f, x) => f.box(.26, .05, .3, 0xe0e1dc, x, 1.15, 2.0)
  // The old ticket hall
  function ticket (f) {
    const c = [0x5a3a2a, 0x96664a], wall = [0x9a5f40, 0xc88a5e], tiles = SLATE, w = 5.3, front = 1.63, back = -1.63
    shadow(f, 3.2, 2.2)
    const booth = (f, q) => { const b = q.y - q.h / 2; glow(f, () => f.box(q.w, q.h, .03, bulb, q.x, q.y, -.1)); for (const s of pm) f.box(.09, q.h + .1, .18, c, q.x + s * q.w / 2, q.y, -.02).box(q.w + .18, .09, .19, c, q.x, q.y + s * q.h / 2, -.015); fine(f, () => row(7, (j, a) => K.stick(f, .012, q.h - .3, BRASS, q.x + a * q.w / 7.4, q.y + .14, -.03))); f.box(q.w, .035, .035, BRASS, q.x, b + .3, -.03); f.box(q.w + .2, .07, .42, OAK, q.x, b - .02, .16); for (const s of pm) f.box(.06, .26, .3, c, q.x + s * .34, b - .17, .13); f.box(.2, .02, .12, BRASS, q.x, b + .024, .16) }
    K.shell(f, { w, back, front, h: 3.5, c: wall, lap: .24, F: [{ x: -1.9, y: 1.72, w: .84, h: 1.06, do: booth }, { x: 0, y: 1.72, w: 1.9, h: 1.3, n: 4, bars: 2, c, on: true }, { x: 1.86, y: 1.17, w: 1.06, h: 2.1, do: K.doors, c, on: true }], B: [{ x: -1.2, y: 1.13, w: .84, h: 2.02, do: K.door, c: [0x6a7a6a, 0xa4b4a0], frame: c }, { x: .9, y: 1.75, w: 1.6, h: 1.0, n: 4, c, on: true, hood: .3 }], L: [{ x: 0, y: 1.8, w: 1.3, h: 1.0, bars: 2, c, on: true, hood: .3 }], R: [{ x: 0, y: 1.8, w: 1.3, h: 1.0, bars: 2, c, hood: .3 }] })
    K.timber(f, { w, back, front, h: 3.5, c, belts: [2.52, 3.42], posts: [-1.2, 1.2] }); f.box(w + .06, .32, front - back + .06, STONE, 0, .1, 0)
    K.roof(f, { w: 6.0, back, front, y: 3.5, s: .58, over: .84, c: tiles, wood: c, gap: .36 }); K.gable(f, { w, back, front, y: 3.5, s: .58 }, wall[1]); for (const s of pm) f.at(s * w / 2, 4.05, 0, s * H, () => K.vent(f, 0, -.02))
    // the clock in its own little gable over the entrance
    f.at(0, 0, .95, () => { f.box(1.3, 1.5, 1.7, [0xe0d0b0, 0xfff6e0], 0, 4.05, 0); for (const s of pm) f.box(.12, 1.5, .1, c, s * .62, 4.05, .83); f.box(1.4, .1, .12, c, 0, 4.78, .84); f.at(0, 0, 0, H, () => { K.roof(f, { w: 2.0, back: -.65, front: .65, y: 4.8, s: .62, over: .16, c: tiles, wood: c, drain: null }); K.gable(f, { w: 1.7, back: -.65, front: .65, y: 4.8, s: .62 }, 0xfff6e0) })
      f.at(0, 4.3, .85, () => { K.stick(f, .42, .1, BRASS, 0, 0, .04, H, 0, 20); K.stick(f, .36, .04, plaster, 0, 0, .09, H, 0, 20); for (let k = 0; k < 12; k++) f.box(k % 3 ? .02 : .035, k % 3 ? .05 : .08, .01, dark, .3 * sin(k * PI / 6), .3 * cos(k * PI / 6), .114, 0, 0, -k * PI / 6); f.box(.035, .2, .012, dark, -.07, .05, .118, 0, 0, .95).box(.025, .28, .012, dark, .06, .12, .126, 0, 0, -.45); K.stick(f, .03, .03, BRASS, 0, 0, .125, H, 0, 8) }) })
    // posts and lamps of the eaves, benches, who goes where for how much
    for (const k of pm) { f.box(.14, 2.94, .14, c, k * 2.37, 1.47, 2.24).box(.26, .16, .26, STONE, k * 2.37, .07, 2.24); K.limb(f, [k * 2.37, 2.3, 2.24], [k * 1.95, 2.88, 2.24], .035, c); f.box(.09, .11, .7, c, k * 2.37, 2.9, 1.95); K.stick(f, .012, .26, dark, k * 1.1, 2.72, 2.1); K.stick(f, .05, .1, [0x3f6a5a, 0x7ab09a], k * 1.1, 2.56, 2.1, 0, 0, 10, .19); glow(f, () => f.add(new THREE.SphereGeometry(.075, 8, 6), bulb, k * 1.1, 2.48, 2.1)) } f.box(5.0, .15, .13, c, 0, 2.98, 2.24)
    f.at(0, 0, 2.3, () => { row(3, (j, a) => f.box(1.96, .045, .13, OAK, 0, .47, a * .15)); row(2, (j, a) => f.box(1.96, .13, .04, OAK, 0, .72 + a * .19, -.27, -.12)); for (const x of [-.86, 0, .86]) f.box(.06, .45, .42, c, x, .23, 0).box(.05, .5, .05, c, x, .68, -.29, -.12) })
    f.box(1.06, .3, .06, c, -1.9, 2.36, front + .05).sign({ t: 'きっぷ', at: [-1.9, 2.36, front + .085], w: 1.0, h: .25, bg: '#fff3d8', fg: '#8a2a1c', dim: true, dots: 150 }); f.box(1.7, .3, .06, c, 0, 2.56, front + .06).sign({ t: '待合室', at: [0, 2.56, front + .095], w: 1.62, h: .25, bg: '#2f3f5a', fg: '#ffffff', dim: true, dots: 130 })
    f.box(.66, .9, .04, c, -1.9, .72 - .06, front + .04).sign({ kind: 'list', t: '運賃表', rows: ['浅草 150円', '上野 170円', '銀座 200円', '渋谷 240円'], at: [-1.9, .66, front + .066], w: .6, h: .84, bg: '#fff8e8', fg: '#231c3a', dim: true, dots: 180 })
    K.plant(f, -1.28, 2.42, 5, 1); K.plant(f, 2.62, 1.98, 0, 1); f.box(1.3, .1, .42, STONE, 1.86, .05, front + .3); K.umbrellas(f, 1.14, front + .24); K.pipe(f, 2.52, front + .1, 0, 2.7, [2.98, front + .9]); f.at(0, 0, back, PI, () => { K.cooler(f, 1.95, 0, 1.6, -1); K.meter(f, -2.1, 1.7); K.gas(f, -2.05); K.lamp(f, -.6, 2.0); K.pipe(f, 2.52, .08, 0, 2.86, [2.98, .9]) })
  }
  // Block walls, ventilation slots, porch gardens and sleeping tabbies
  function wall (f, i) {
    shadow(f, 1.71, .51)
    f.box(3, 1.09, .2, [0x827878, 0xc1b5a1], 0, .5, 0).box(3.06, .16, .27, STONE, 0, .06, 0); f.box(3.09, .05, .32, tile, 0, 1.07, 0).box(3.04, .06, .24, edge, 0, 1.12, 0)
    fine(f, () => { row(4, j => { f.box(3.004, .014, .206, 0x7a7070, 0, .23 + j * .2, 0); row(7, (k, a) => f.box(.014, .19, .206, 0x7a7070, (a + (j % 2) / 2 - .25) * .43, .33 + j * .2, 0)) }) })
    row(3, (j, a) => { f.box(.36, .17, .215, dark, a * 1.0, .94, 0); for (const k of [-.09, 0, .09]) f.box(.03, .18, .225, STONE, a + k, .94, 0) })
    Ads.bills(f, i, 3, .115)
    K.plant(f, -1.07, .41, 1 + i % 5, 1.16); K.plant(f, 1.07, .41, i % 6, .95)
    if (i % 2) {
      const c = i % 3 === 0 ? tile : 0xd89144
      oval(f, c, 0, 1.32, 0, .37, .19, .19); oval(f, c, -.23, 1.43, .07, .203, .184, .18)
      for (const k of pm) { f.cone(.083, .16, c, -.23 + k * .107, 1.59, .099); f.box(.068, .015, .019, dark, -.23 + k * .072, 1.442, .243, 0, 0, k * .23) }
      wire(f, [[.25, 1.28, 0], [.46, 1.25, .11], [.51, 1.06, .24], [.45, .85, .22]], .046, c)
    }
  }
  // Street corner gardens in ceramic planters
  function garden (f, i) {
    shadow(f, 1.25, .51); K.pots(f, -.86, 0, 5, .43, i); K.can(f, .6, .36)
    if (i % 2) { f.box(1.56, .08, .1, beam, 0, 1.52, -.32).box(1.5, .05, .05, beam, 0, .4, -.3); row(9, (j, a) => f.box(.13, 1.46, .04, OAK, a * .165, .73, -.32)); for (const k of pm) f.box(.09, 1.6, .09, beam, k * .78, .78, -.32); f.box(.8, .04, .2, OAK, 0, 1.0, -.2); f.at(0, 1.02, -.2, () => { K.plant(f, -.24, 0, 4, .6); K.plant(f, .22, 0, 0, .62) }) }
  }
  // Poles in a row, [x, z, turned] on the planet's map, each looking across the lane: the cables hang from one to the next.
  function poles (points) {
    const up = new THREE.Vector3(0, 1, 0)
    const frames = points.map(([x, z, turned]) => {
      const a = Math.atan2(x, z), d = Math.hypot(x, z) / BALL
      const n = new THREE.Vector3(sin(a) * sin(d), cos(d), cos(a) * sin(d))
      const rot = new THREE.Quaternion().setFromUnitVectors(up, n).multiply(new THREE.Quaternion().setFromAxisAngle(up, turned))
      return new THREE.Matrix4().makeRotationFromQuaternion(rot).setPosition(n.multiplyScalar(BALL + 1))
    })
    const draw = (f, i) => {
      shadow(f, .42)
      pin(f, .113, 8.43, [beam, oak], 0, 4.1, 0, 0, 0, .173)
      Ads.pole(f, i, .165)
      for (const y of [1, 1.23, 1.46]) pin(f, .178, .122, sun, 0, y, 0)
      for (const y of [6.75, 7.93]) { f.box(.119, .115, 1.62, beam, 0, y, 0); K.stick(f, .15, .09, dark, 0, y, 0, 0, 0, 9); for (const k of pm) K.limb(f, [.07, y - .42, k * .1], [.07, y - .04, k * .56], .018, dark) }
      for (let k = 0; k < 9; k++) f.box(.03, .03, .2, edge, 0, 4.6 + k * .24, (k % 2 ? 1 : -1) * .17) // what the linemen climb by
      K.stick(f, .032, 4.2, edge, -.15, 2.2, 0, 0, 0, 6); for (const y of [.5, 1.9, 3.3, 4.2]) K.stick(f, .16, .04, dark, 0, y, 0, 0, 0, 9); f.box(.16, .3, .2, STONE, -.2, 3.7, 0); K.stick(f, .26, .1, STONE, 0, .04, 0, 0, 0, 10)
      if (!(i % 2)) for (const k of pm) {
        pin(f, .223, .69, edge, 0, 6.29, k * .43)
        pin(f, .249, .074, tile, 0, 6.63, k * .43)
        pin(f, .048, .21, plaster, .12, 6.77, k * .43); for (const y of [6.08, 6.42]) pin(f, .232, .03, STONE, 0, y, k * .43); f.box(.1, .06, .34, dark, 0, 5.92, k * .3); f.box(.02, .12, .1, sun, .224, 6.26, k * .43)
      }
      for (const z of [-.63, -.26, .26, .63]) {
        const y = Math.abs(z) > .5 ? 8.17 : 6.98
        pin(f, .065, .23, plaster, 0, y - .1, z)
        for (const side of pm) {
          const j = i + side
          if (!frames[j]) continue
          const join = k => new THREE.Vector3(0, y, z).applyMatrix4(frames[k])
          const mid = join(i).add(join(j)).multiplyScalar(.5)
          mid.setLength(mid.length() - .35).applyMatrix4(frames[i].clone().invert())
          wire(f, [[0, y, z], [mid.x / 2, (mid.y + y) / 2 - .089, (mid.z + z) / 2], mid.toArray()], .019)
        }
      }
    }
    return { r: 0.6, solid: 3, n: 0, draw: (f, random, i) => draw(f, i), front: points }
  }
  return { home, gate, shrine, ticket, wall, garden, poles }
})()
window.Old = Old
