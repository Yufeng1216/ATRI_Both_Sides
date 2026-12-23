/* global THREE, Shapes */
;(function () {
  'use strict'

  const pi = Math.PI, half = pi / 2, tau = pi * 2
  const chalk = [0xad9988, 0xfff4d9], clay = [0x913f31, 0xe28450], sand = [0xbb7651, 0xffdfaa]
  const iron = [0x253140, 0x637279], ink = 0x182838, jade = [0x116368, 0x56c9ae], brass = 0xd39a55
  const blue = 0x70edff, gold = 0xffcf67, bark = [0x392533, 0x926043], leaf = [0x123f40, 0x529458]
  const ice = [0x5395c6, 0xdbffff], snow = [0xa5cee5, 0xffffff], edge = { edged: true }
  const each = (n, fn) => { for (let i = 0; i < n; i++) fn(i, tau * i / n) }
  const pair = fn => { fn(-1); fn(1) }
  const glow = (f, fn) => f.as('glow', fn)
  const radial = (f, n, r, fn) => each(n, (i, a) => f.at(Math.sin(a) * r, 0, Math.cos(a) * r, a, 1, () => fn(i)))
  // Faceted turnings for repeated small parts
  const drum = (f, top, base, h, c, x, y, z, n = 8) => f.add(new THREE.CylinderGeometry(top, base, h, n), c, x, y, z, 0, 0, 0, edge)
  const gem = (f, x, y, z, w, h, d, c) => f.rock(w, h, d, c, x, y, z, { fine: 0, rough: 0 })
  function lamp (f, x, y, z, drop) {
    f.rod(.025, .025, drop, iron, x, y + drop / 2, z)
    drum(f, .06, .2, .13, brass, x, y, z)
    glow(f, () => drum(f, .13, .08, .26, gold, x, y - .18, z))
    f.box(.17, .05, .17, iron, x, y - .32, z)
  }
  function build (S) {
    const rand = Shapes.random(7142)
    const put = (x, z, a, fn, s = 1) => S.put(x, z, a, fn, { s })
    // Vaulted adobe homes and the broad tavern portal
    function house (f, bar = false) {
      const w = bar ? 1.14 : .66
      f.shade(2.35).rod(1.87, 2, 2.4, sand, 0, 1.2, 0).rod(2.04, 2.1, .32, clay, 0, .16, 0)
      f.rod(2, 2, .17, chalk, 0, 2.38, 0).dome(1.76, bar ? clay : chalk, 0, 2.43, 0)
      f.rod(.18, .28, .3, jade, 0, 4.21, 0)
      pair(k => {
        f.box(w * 2 + .6 - k * .25, .13, .5, chalk, 0, .15 + k * .06, 2.32 - k * .21)
        f.box(.19, 1.38, .44, clay, k * w, .69, 2)
        each(3, i => f.at(0, 0, 0, k * (1 + i * .53), 1, () => {
          f.box(.61, .84, .17, clay, 0, 1.42, 1.92).box(.43, .68, .18, ink, 0, 1.42, 1.93)
          pair(l => f.box(.11, .84, .31, sand, l * .25, 1.42, 2))
          f.box(.71, .09, .33, chalk, 0, 1, 1.98)
        }))
        if (bar) lamp(f, k * 1.31, 2, 2.68, .67)
      })
      f.box(2 * w, 1.38, .18, ink, 0, .69, 2.04).rod(w, w, .18, ink, 0, 1.38, 2.04, half)
      f.ring(w, .11, clay, 0, 1.38, 2.16, 0, 0, 0, pi)
      each(9, i => f.box(.34, .08, 1.39, i % 2 ? chalk : jade, (i - 4) * .34, 2.69, 2.24, .13))
      pair(k => f.rod(.044, .05, 2.62, brass, k * 1.48, 1.31, 2.82))
      f.tube([[-2, .1, .7], [-2, 2.5, .7], [-1.8, 3, .6], [-1, 3, .5]], .106, iron)
      f.rod(.03, .07, 2.9, iron, 1.36, 3.78, -.68).rod(.35, .12, .22, brass, 1.36, 4.65, -.68)
      glow(f, () => f.ball(.08, gold, 1.36, 5.24, -.68))
    }
    put(-5.5, -5.5, .43, house)
    put(1, -8, -.2, house, .71)
    put(-8, .5, half, f => house(f, true))
    // Spice counter, folded valance, amphorae and fruit
    put(5, -5, -.65, f => {
      f.shade(2, 0, 0, 1.2).box(3.4, .88, .75, bark, 0, .44, .34).box(3.6, .1, .89, sand, 0, .93, .34)
      pair(k => {
        pair(l => f.rod(.05, .07, 2.6, bark, k * 1.65, 1.3, l * .83))
        f.box(.82, .72, .75, clay, k * 2, .36, 0)
        pair(l => f.box(.85, .07, .78, brass, k * 2, .36 + l * .25, 0))
        f.lathe([[.2, 0], [.34, .44], [.15, .69], [.2, .8], [.14, .8]], k > 0 ? jade : clay, k * 1.36, 0, 1.13)
        f.rod(.02, .02, .62, bark, k, 2.05, .79)
        each(7, (i, a) => gem(f, k + .13 * Math.sin(a * 3), 2 - i * .09, .79 + .1 * Math.cos(a * 3), .13, .16, .13, i % 2 ? gold : clay))
      })
      each(11, i => {
        const x = (i - 5) * .36, c = i % 2 ? clay : chalk
        f.box(.36, .07, 2.45, c, x, 2.57, 0, .12).box(.36, .23, .06, c, x, 2.32, 1.2)
      })
      each(5, i => drum(f, .21, .16, .19, i % 2 ? jade : brass, i * .59 - 1.18, 1.06, .39))
    })
    // Condenser with copper spillways
    put(-1.5, -2, 0, f => {
      f.shade(1.1).rod(.97, 1, .34, clay, 0, .17, 0).rod(.89, .89, .05, jade, 0, .36, 0).ring(.94, .08, chalk, 0, .39, 0, half)
      f.rod(.18, .32, 1.15, iron, 0, .76, 0).rod(.43, .19, .23, brass, 0, 1.37, 0)
      radial(f, 6, .43, () => {
        f.box(.09, .1, .53, brass, 0, 1.21, 0)
        f.as('glass', () => f.rod(.034, .06, .84, blue, 0, .78, .65))
      })
    })
    // Hearth and curved arrangement of benches
    put(.5, .5, 0, f => {
      f.shade(.79).rod(.67, .36, .47, iron, 0, .24, 0).ring(.67, .055, brass, 0, .48, 0, half)
      radial(f, 9, .37, () => f.box(.13, .17, .54, bark, 0, .47, 0, .16))
      pair(k => f.at(0, 0, 0, k * .78 - 2.35, 1, () => {
        f.shade(.75, 0, 1.22, .32).box(1.35, .14, .51, sand, 0, .46, 1.22)
        pair(l => f.box(.21, .41, .43, clay, l * .49, .21, 1.22))
      }))
    })
    // Banded turbine shared by the three classes of craft
    function jet (f, x, y, z, s) {
      f.at(x, y, z, 0, s, () => {
        f.rod(.36, .31, 1.82, chalk, 0, 0, 0, half).rod(.38, .38, .29, clay, 0, 0, .58, half)
        f.rod(.29, .29, .07, ink, 0, 0, .92, half).rod(.28, .36, .41, iron, 0, 0, -1, half)
        glow(f, () => f.rod(.23, .22, .07, blue, 0, 0, -1.21, half))
      })
    }
    // Inlaid landing apron and split-wing interceptor
    put(9, 4.5, 0, f => {
      f.shade(3.71).rod(3.66, 3.7, .16, iron, 0, .08, 0).rod(3.62, 3.62, .03, 0x958e83, 0, .17, 0)
      radial(f, 20, 3.36, i => f.box(.64, .02, .15, i % 5 ? chalk : clay, 0, .19, 0))
      f.soft(1.2, .96, 2.78, .24, chalk, 0, 1.68, -.64).rod(.13, .57, 2.75, chalk, 0, 1.66, 1.95, half)
      f.rod(.11, .22, .55, clay, 0, 1.66, 3.1, half).soft(.92, .59, 1.45, .24, jade, 0, 2.12, .07)
      f.as('glass', () => f.soft(1.04, .74, 1.59, .32, blue, 0, 2.17, .07))
      pair(k => {
        f.box(.26, 1, .27, iron, k * .46, .75, -.87).box(.44, .13, .79, clay, k * .46, .27, -.87)
        pair(l => f.turn(k * .47, 1.68, -.9, 0, 0, l * .41, 1, () => {
          f.plate([[0, -.81], [2.75 * k, 0], [2.75 * k, .52], [0, .94]], .12, chalk, 0, 0, 0, half)
          f.box(.34, .15, .68, clay, k * 2.32, 0, .24).rod(.049, .09, 2.2, iron, k * 2.71, 0, .83, half)
          jet(f, k * .78, 0, 0, .89)
        }))
      })
      f.box(.19, 1.09, .2, iron, 0, .75, 1.36)
      pair(k => f.box(.06, 1.91, .06, brass, -.98, 1.08, .85 + k * .27, 0, 0, -.39))
      each(6, i => f.box(.08, .06, .58, chalk, -1.3 + i * .13, .32 + i * .31, .85))
      f.tube([[.56, 1.6, .24], [1.26, .29, .57], [1.85, .27, 1.94], [2.36, .75, 1.32]], .068, ink)
      f.box(.94, .62, .62, clay, 2.36, .69, 1.32)
      pair(k => {
        f.box(.59, .06, .07, iron, 2.36, .74 + k * .13, 1.64)
        f.rod(.17, .17, .71, ink, 2.36 + k * .31, .35, 1.32, half)
      })
    })
    // Irrigated furrows and finned dew collectors
    put(-9.5, 9, 0, f => {
      each(4, i => {
        const x = i * 1.1 - 1.41
        f.box(.91, .15, 3.61, bark, x, .07, .54).box(.08, .07, 3.7, jade, x - .39, .16, .54)
        each(8, j => pair(k => f.box(.13, .38 + rand() * .32, .23, leaf, x + k * .14, .37, j * .45 - 1, .21, 0, -k * .62)))
      })
      f.shade(.81, -2.32, 1).soft(.96, 1.13, 1.5, .12, iron, -2.32, .57, 1)
      each(6, i => f.box(1, .09, 1.55, i === 5 ? clay : brass, -2.32, .22 + i * .14, 1))
      glow(f, () => each(3, i => f.box(.12, .08, .06, blue, -2.55 + i * .24, 1, 1.76)))
    })
    each(3, i => put(-11.8 + 2.27 * i, 7.15, .3, f => {
      f.shade(.66).rod(.12, .34, 4.7, chalk, 0, 2.35, 0).rod(.39, .55, .76, iron, 0, .38, 0)
      radial(f, 6, .31, () => f.box(.05, 1.95, .41, chalk, 0, 3.24, 0))
      each(5, j => f.rod(.54, .54, .075, j % 2 ? jade : clay, 0, 2.21 + j * .51, 0))
      f.rod(.41, .15, .32, brass, 0, 4.76, 0).cone(.36, .4, chalk, 0, 5.1, 0)
    }, i === 1 ? 1.07 : .84))
    // Old growth with buttresses and tiered boughs
    ;[[-6, -14], [6, -14], [-11, -21], [0, -21], [11, -22], [-6, -27], [6, -27]].forEach(([x, z], i) => put(x, z, 0, f => {
      const h = 11 + rand() * 4
      f.shade(2.69)
      drum(f, .62, 1.53, h, bark, 0, h / 2, 0, 12)
      radial(f, 8, 1.58, j => {
        f.box(.49, 3.68, .8, bark, 0, .91, .09, -.67)
        f.box(.19, 5 + j * .51, .17, 0x583738, 0, 3.77, -.41, -.07)
      })
      each(3, j => {
        const r = 4.18 - j * .91
        f.rock(r, 2.36, r, j ? leaf : [0x103536, 0x276242], 0, h - 1 + j * 1.86, 0, { seed: i * 3 + j })
      })
      if (i > 1) return
      drum(f, 2.77, 2.52, .36, bark, 0, 4.69, 0, 16)
      drum(f, 1.91, 2, 2.18, sand, 0, 5.92, 0, 12)
      drum(f, .82, 2.61, 2.2, jade, 0, 8, 0, 12)
      radial(f, 8, 2, () => {
        f.box(.18, 2.19, .15, bark, 0, 5.9, 0).box(.84, .94, .16, iron, .64, 5.94, -.14, 0, .34)
        glow(f, () => f.box(.62, .72, .17, gold, .66, 5.94, -.1, 0, .34))
        f.box(.17, 1.94, .22, bark, 0, 3.96, -.24, .87)
      })
      pair(k => lamp(f, k * 1.2, 6.2, 2.14, .78))
    }))
    // Sagging plank bridge
    put(0, -14, 0, f => {
      each(21, i => {
        const x = (i - 10) * .34, y = 4.23 + .051 * x * x
        f.box(.32, .16, 1.32, i % 3 ? bark : 0xa47048, x, y, 0, 0, 0, .1 * x)
        if (!(i % 4)) pair(k => f.box(.07, 1.21, .07, brass, x, y + .46, k * .59))
      })
      pair(k => {
        pair(l => f.tube([-3.6, -2, 0, 2, 3.6].map(x => [x, 4.68 + l * .56 + .051 * x * x, k * .59]), .052, bark))
        lamp(f, k * 2, 3.74, .56, .7)
      })
    })
    // Fern fans, toadstools and a moss-covered windfall
    each(15, i => put(-12 + i % 5 * 6 + rand(), -17 - Math.floor(i / 5) * 5, rand() * tau, f => {
      f.shade(.86)
      radial(f, 9, .36, () => f.box(.19, .06, .92, leaf, 0, .33, 0, -.42 - rand() * .51))
      each(3, j => {
        const h = .2 + rand() * .44
        drum(f, .052, .1, h, chalk, j * .31, h / 2, .69)
        drum(f, .04, .21, .2, clay, j * .31, h, .69)
      })
    }))
    put(-4, -18, .32, f => {
      f.shade(2.46, 0, 0, .71).rod(.57, .65, 4.6, bark, 0, .54, 0, 0, 0, half)
      pair(k => f.rod(.48, .48, .05, sand, k * 2.31, .54, 0, 0, 0, half))
      each(14, i => gem(f, i * .3 - 2, 1.03, rand() * .5 - .25, .45, .23, .39, leaf))
    })
    // Glacial shards among wind-packed banks
    ;[[17, -8], [17, 5], [24, 8], [27, -8], [30, 3], [25, 1]].forEach(([x, z]) => put(x, z, rand(), f => {
      f.shade(1.85).rock(2, .71, 1.58, snow, 0, .08, 0, { edged: false })
      radial(f, 7, .61, () => f.turn(0, .33, 0, rand() * .72, 0, 0, .51 + rand(), () => {
        drum(f, .28, .4, 1.71, ice, 0, .84, 0, 5)
        drum(f, 0, .28, .68, snow, 0, 2.03, 0, 5)
      }))
    }))
    // Ice grotto with pendant teeth
    put(28, -4, -1.12, f => {
      f.shade(3.45, 0, 0, 1.6).rock(2.79, 3.37, 1.23, [0x122448, 0x346296], 0, 0, -1.21)
      each(11, i => {
        const a = i * pi / 10, x = 2.62 * Math.cos(a), y = 3.6 * Math.sin(a)
        f.rock(1.09, 1.29, 1.37, ice, x, y, 0, { seed: i })
        if (y > 2) drum(f, .22, 0, 1 + rand(), snow, x, y - .96, 1)
      })
    })
    // Shield-backed walker with paired knee pistons and a low sensor head
    put(21, -2, -half, f => {
      f.shade(2.23, 0, 0, 3.25)
      pair(k => pair(l => f.at(k * 1.21, 0, l * 1.87, 0, 1, () => {
        f.rod(.52, .71, .58, iron, 0, .29, 0).rod(.46, .58, .22, chalk, 0, .68, 0)
        f.box(.61, 2.04, .72, snow, 0, 1.55, -.19, -.23).rod(.54, .54, .87, iron, 0, 2.54, -.42, 0, 0, half)
        f.rod(.29, .29, .94, clay, 0, 2.54, -.42, 0, 0, half).box(.81, 2.89, .96, chalk, 0, 3.88, -.19, .17)
        f.rod(.12, .12, 1.92, brass, 0, 1.59, .29, -.23)
      })))
      f.soft(3.36, 2.61, 5.47, .46, iron, 0, 6.24, 0).soft(3.71, 1.87, 5.82, .39, snow, 0, 6.94, 0)
      pair(k => each(5, i => {
        f.box(.18, 1.67, .92, i === 1 ? clay : chalk, k * 1.84, 6.65, i - 2, 0, 0, k * .12)
        f.box(.21, .21, .55, iron, k * 1.92, 6.21, i - 2)
      }))
      f.rod(.69, .69, 1.86, iron, 0, 6.16, 3, half).soft(2.32, 1.8, 2.21, .37, chalk, 0, 6, 4.46)
      f.box(2.08, .51, .24, ink, 0, 6.22, 5.51)
      glow(f, () => f.box(1.69, .14, .1, 0xff5830, 0, 6.22, 5.67))
      pair(k => f.rod(.11, .18, 1.92, iron, k * .82, 5.39, 5.52, half))
    })
    // Polar relay
    put(20, 8, -.86, f => {
      f.shade(1.76).soft(2.7, 1.74, 2.1, .23, snow, 0, .87, 0).box(.89, 1.52, .16, iron, 0, .76, 1.06)
      pair(k => each(5, i => f.box(.57, .08, .12, jade, k * .91, .57 + i * .16, 1.05)))
      f.rod(.08, .21, 2.78, iron, 0, 3, 0).rod(1.08, .23, .46, chalk, 0, 3.72, 0, .88)
      f.rod(.09, .11, 1.54, clay, 0, 4.08, .44, .88)
      glow(f, () => f.ball(.14, blue, 0, 4.61, 1.08))
    })
    // Striated sandstone mesas and precarious capstones
    const red = [0x803637, 0xcd6040]
    ;[[-27, -6, 3], [-28, 5, 2.7], [-22, -8, 2], [-24, 2, 1], [-17, 1, .83], [-22, 9, .74]].forEach(([x, z, r]) => put(x, z, rand(), f => {
      f.shade(r * 1.24)
      each(15, i => {
        const w = r * (1.12 - Math.floor(i / 4) * .14 - rand() * .09), h = .22 + r * .12
        f.at(0, h * (i + .39), 0, i * .059, [1, 1, .84], () => drum(f, w * .95, w, h * 1.06, [red, clay, red, sand, clay][i % 5], 0, 0, 0))
      })
      if (r <= 1) f.rock(1.46, .74, 1.04, clay, .22, 15 * (.22 + r * .12) + .46, 0)
    }))
    // Weathered rock gate
    put(-22, -3, 1.22, f => {
      pair(k => {
        f.shade(1.2, k * 2, 0)
        each(7, i => drum(f, .76, 1.02, .7, i % 2 ? red : clay, k * (2 - i ** 2 * .023), .27 + i * .6, 0))
      })
      each(4, i => f.rock(1.45, .84, 1.16, clay, i - 1.5, 4.56, 0, { seed: i }))
    })
    // Bleached ribs, vertebrae and tusked skull
    put(-19, 7, .35, f => {
      f.shade(1.59, 0, 0, 3.46)
      each(8, i => {
        const z = .98 - i * .57, r = 1.46 - i * .083
        f.rock(.36, .29, .32, sand, 0, .17, z, { fine: 1 })
        pair(k => f.tube([[0, -.15, z], [k * r, .53, z], [k * r, r, z], [k * .42, r * 1.54, z + .33]], .13, chalk, .035))
      })
      f.rock(1.06, .91, .97, chalk, 0, .62, 2).rock(.62, .5, .88, sand, 0, .36, 2.85)
      pair(k => {
        gem(f, k * .65, .94, 2.6, .34, .33, .22, ink)
        gem(f, k * .21, .47, 3.59, .13, .19, .13, ink)
        f.tube([[k * .74, .38, 2.44], [k * 1.13, .46, 3.16], [k * 1.27, 1.14, 3.55]], .19, chalk, .02)
      })
    })
    // Twin-jet racer with live coupler
    put(-17, -4, -.12, f => {
      f.shade(.79, 0, -1.89, 1.09).soft(1.24, .64, 1.81, .26, clay, 0, .77, -1.88)
      f.soft(.87, .45, 1.16, .18, ink, 0, 1.02, -1.96)
      pair(k => {
        f.shade(.67, k * 1.19, .87, 1.86)
        jet(f, k * 1.19, 1.21, .91, 1.56)
        f.tube([[k * .44, .96, -1.62], [k * .92, .69, -1.03], [k * 1.19, 1.21, -.72]], .056, iron)
        each(4, i => f.box(.19, .13, 1.29, jade, k * 1.19 + .5 * Math.sin(i * half), 1.21 + .5 * Math.cos(i * half), .81, 0, 0, -i * half))
      })
      glow(f, () => f.tube([[-.8, 1.21, 1], [-.4, 1.35, 1], [0, 1.09, 1], [.26, 1.37, 1], [.81, 1.21, 1]], .066, blue))
    })
    // Low windrows and flowering saltbrush
    ;[[-11, 17], [-6, 22], [1, 20], [10, 19], [6, 25], [-1, 25], [-12, 25]].forEach(([x, z], i) => put(x, z, rand() * .5, f => {
      f.rock(3.82, 1 + rand(), 2.31, sand, 0, -.16, 0, { edged: false, seed: i, rough: .14 })
      f.rock(2.46, .76, 1.68, sand, 1, 0, .97, { edged: false, seed: i + 4 })
      f.shade(.64, -2, 2)
      f.rock(.65, .71, .61, leaf, -2, .36, 2, { edged: false })
      each(7, (j, a) => {
        const u = .47 * Math.sin(a) - 2, v = .47 * Math.cos(a) + 2
        gem(f, u, .83, v, .14, .12, .14, j % 2 ? clay : chalk)
        gem(f, u, .94, v, .07, .06, .07, gold)
      })
    }))
    // Open-seat sand skimmer
    put(5, 17, -1.02, f => {
      f.shade(1.18, 0, 0, 2.3).soft(1.83, .67, 4.24, .31, clay, 0, .81, 0).soft(1.56, .36, 3.87, .17, chalk, 0, 1.08, 0)
      f.soft(1.22, .49, 1.61, .18, iron, 0, 1.23, -.53).box(1.16, .74, .19, bark, 0, 1.54, -1.21, -.21)
      f.as('glass', () => f.box(1.49, .69, .08, blue, 0, 1.51, .45, -.42))
      pair(k => {
        jet(f, k * 1.03, .93, -.91, .94)
        glow(f, () => f.box(.42, .11, .1, gold, k * .44, .85, 2.11))
      })
    })
    // Torn ship stern rising out of the sand
    put(-6, 21, -.46, f => {
      f.shade(2.68)
      f.turn(0, 1.58, 0, .76, 0, .28, 1, () => {
        f.soft(3.88, 1.72, 6.62, .42, iron, 0, 0, 0)
        each(7, i => f.box(.47, .16, 4 + rand() * 2, i % 3 ? chalk : clay, i * .53 - 1.59, .86, rand() * .56))
        pair(k => {
          f.rod(.7, .82, .92, clay, k, 0, -3.42, half).rod(.63, .63, .12, ink, k, 0, -3.86, half)
          each(5, i => f.box(.12, .81, .07, iron, k + i * .19 - .38, 0, -3.94))
          f.box(.17, 2.23, 2, chalk, k * 1.83, 1, -2, 0, 0, -k * .21)
        })
      })
    })
    // Paired approach beacons
    pair(k => {
      const x = 9 + 2.53 * k
      put(x, 7.15, 0, f => {
        f.shade(.37).rod(.18, .3, .31, iron, 0, .16, 0).rod(.09, .12, .64, clay, 0, .59, 0)
        each(3, i => f.rod(.14, .14, .045, chalk, 0, .41 + i * .18, 0))
      })
      S.mover(g => {
        g.position.set(x, .91, 7.15)
        g.add(Shapes.form(f => glow(f, () => f.dome(.19, gold, 0, 0, 0))))
        return t => { g.visible = k * Math.sin(t * 4) > -.24 }
      })
    })
    // Rolling courier with an independently level eye
    S.mover(g => {
      const wheel = Shapes.form(f => {
        f.ball(.41, chalk, 0, 0, 0)
        radial(f, 4, .36, () => f.rod(.17, .21, .07, clay, 0, 0, 0, half).rod(.1, .1, .08, iron, 0, 0, 0, half))
      })
      wheel.position.y = .43
      g.add(wheel, Shapes.form(f => {
        f.shade(.47).dome(.29, chalk, 0, .81, 0).rod(.3, .3, .08, jade, 0, .83, 0)
        f.ball(.102, ink, 0, .96, .22).rod(.018, .018, .33, brass, .16, 1.15, 0)
        glow(f, () => f.ball(.042, blue, 0, .98, .31))
      }))
      return t => {
        const a = .32 * t
        g.position.set(-.68 + 3 * Math.sin(a), 0, -.83 + 3 * Math.cos(a))
        g.rotation.y = a + half
        wheel.rotation.x = 3 * a / .41
      }
    })
    // Floating lamplighter
    S.mover(g => {
      g.add(Shapes.form(f => {
        f.shade(.52).rod(.34, .52, .31, jade, 0, 2.98, 0).dome(.32, clay, 0, 3.13, 0)
        radial(f, 6, .31, () => f.box(.05, .49, .05, iron, 0, 2.64, 0).box(.12, .06, .42, brass, 0, 2.99, .28))
        glow(f, () => f.ball(.29, gold, 0, 2.64, 0))
      }))
      return t => { g.position.set(-4 + Math.cos(t * .5), .18 + .17 * Math.sin(t * 2), 3 + Math.sin(t * .5)); g.rotation.y = t }
    })
    // Recessed projector beside the walking lane
    put(2.63, 1.63, 0, f => {
      f.shade(.39).rod(.29, .37, .57, iron, 0, .29, 0).rod(.35, .28, .12, jade, 0, .62, 0)
      radial(f, 10, .32, () => f.box(.05, .31, .07, brass, 0, .28, 0))
      glow(f, () => f.rod(.23, .22, .06, blue, 0, .69, 0))
      f.as('glass', () => f.rod(.3, .09, .71, blue, 0, 1.05, 0))
    })
    S.mover(g => {
      g.add(Shapes.form(f => {
        f.as('glass', () => f.ball(.34, blue, 0, 0, 0))
        glow(f, () => {
          f.ball(.29, [0x1259be, blue], 0, 0, 0).ring(.391, .012, blue, 0, 0, 0, 1.19)
          radial(f, 9, .28, () => gem(f, 0, rand() * .22 - .11, 0, .08, .1, .04, blue))
        })
      }))
      return t => { g.position.set(2.63, 1.55 + .06 * Math.sin(t * 3), 1.63); g.rotation.y = t * .84 }
    })
    // Flickering coals and rising wisps
    S.mover(g => {
      g.position.set(.5, .53, .5)
      g.add(Shapes.form(f => glow(f, () => radial(f, 9, .24, i => f.cone(.18, .71 + rand() * .5, [0xff5323, gold], 0, .34, 0, -.31, 0, i * .02)))))
      return t => { g.scale.y = .94 + .15 * Math.sin(13 * t) + .1 * Math.cos(21 * t); g.rotation.y = t }
    })
    each(4, i => S.mover(g => {
      g.add(Shapes.form(f => f.as('glass', () => gem(f, 0, 0, 0, .36, .31, .36, 0xd5c8be))))
      return t => {
        const p = (t * .37 + i / 4) % 1
        g.position.set(.5 + p * p, 1.47 + p * 3, .5 + .14 * Math.sin(p * 8))
        g.scale.setScalar(Math.sin(p * pi))
      }
    }))
    // High circling patrol
    pair(k => S.mover(g => {
      g.add(Shapes.form(f => {
        f.rod(.06, .59, 3.84, chalk, 0, 0, 0, half).soft(.56, .51, 1.35, .21, jade, 0, .29, -.42)
        pair(l => {
          f.plate([[0, -1.68], [l * 2.66, -2], [l * 2.26, -1.29], [0, 1]], .12, k > 0 ? clay : jade, 0, 0, 0, half)
          jet(f, l * .74, .1, -1, .82)
        })
      }))
      return t => {
        const a = t * .18 * k + k
        g.position.set(24 * Math.sin(a), 18 + k * 1.45, -4 + 10 * Math.cos(a))
        g.rotation.y = Math.atan2(24 * k * Math.cos(a), -10 * k * Math.sin(a))
      }
    }))
  }
  window.Wars = { build }
})()
