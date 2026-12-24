// Ginza and the hill streets. All dimensions are local to the lot.
/* global THREE, Ads, Rooftop, Street */
'use strict'
const Luxe = (() => {
  const Q = Math.PI / 2, pm = [-1, 1]
  const row = (n, fn) => { for (let i = 0; i < n; i++) fn(i - (n - 1) / 2, i) }
  const ink = 0x202936, bronze = [0x725039, 0xd4a46d], brass = 0xe3b978, silver = [0x788999, 0xe0ebef]
  const chalk = [0xc2c9ce, 0xf8f7ef], stone = [0x858c97, 0xc6c9c9], lamp = [0xffb867, 0xfff7db]
  const teal = [0x214655, 0x88b9cb], leaf = [0x174744, 0x76a657], wood = [0x744539, 0xcf8e59]
  const lit = (f, ...args) => f.as('glow', () => f.box(...args))
  const thin = (f, ...args) => f.as('small', () => f.box(...args))
  const plane = (f, kind, w, h, c, ...at) => f.as(kind, () => f.add(new THREE.PlaneGeometry(w, h), c, ...at))
  const bush = (f, x, y, z, r, i, c = leaf) => f.rock(r, r * .74, r, c, x, y, z, { fine: 0, seed: i, rough: .14 })
  function maple (f, v) {
    f.tube([[0, 0, 0], [-.1, .84, 0], [.13, 1.56, .03], [0, 2.28, 0]], .097, 0x574538, .024)
    row(8, (_, i) => {
      const x = Math.cos(i * 2.4) * (.65 - i * .07), z = Math.sin(i * 2.4) * (.59 - i * .07), y = 1.42 + i * .13
      f.tube([[i < 3 ? -.07 : .09, y - .55, 0], [x * .85, y - .24, z * .85], [x, y, z]], .041, 0x574538, .016)
      f.rock(.47, .29, .41, v % 5 === 3 ? [0xb43722, 0xffaa42] : i % 2 ? leaf : [0x346047, 0xacce61], x, y, z, { fine: 1, seed: i })
    })
  }
  function art (f, v) {
    f.box(.96, .16, .7, ink, 0, .08, 0).box(.88, .07, .62, chalk, 0, .195, 0)
    if (v % 3 === 0) {
      for (const s of pm) f.ring(.51, .078, s < 0 ? brass : 0xf04428, s * .17, .8, s * .12, 0, s * .32)
    } else if (v % 3 === 1) {
      row(9, (a, i) => f.box(.75, .15, .41, i % 3 ? 0x2367ce : silver, 0, .305 + i * .15, 0, 0, a * .34))
    } else {
      f.plate([[-.32, 0], [.31, 0], [.06, .59], [.46, 1.37], [-.12, 1.04], [-.47, .46]], .29, [0x932242, 0xff6a3a], 0, .25, 0)
      f.rod(.12, .12, .34, brass, -.14, .93, 0, Q)
    }
  }
  // The open wells alternate. The landing at each end connects both flights.
  const floors = [], stairs = []
  for (let k = 0; k <= 3; k++) {
    const y = k * 2.36
    floors.push([-1.65, 1.65, -1.56, 1.56, y - .18, y])
    for (const s of pm) floors.push([-3.24, 3.24, s * 2.16 - .6, s * 2.16 + .6, y - .18, y])
    if (k === 3) break
    const s = k % 2 ? -1 : 1
    row(12, (a, i) => {
      const top = y + (i + 1) * 2.36 / 12
      stairs.push([s * 2.445 - .795, s * 2.445 + .795, -s * a * .26 - .13, -s * a * .26 + .13, top - .34, top])
    })
  }
  function rail (f, x, y, z, w, ry = 0, slope = 0) {
    f.at(x, y, z, ry, () => {
      const angle = Math.atan2(slope, w)
      for (const h of [.43, .85]) thin(f, Math.hypot(w, slope), .042, .05, silver, 0, h, 0, 0, 0, angle)
      const n = Math.ceil(w / .79)
      row(n + 1, a => thin(f, .04, .86, .04, ink, a * w / n, .425 + a * slope / n, 0))
    })
  }
  function park (f) {
    for (const [a, b, c, d, e, h] of floors.concat(stairs)) {
      f.box(b - a, h - e, d - c, stone, (a + b) / 2, (e + h) / 2, (c + d) / 2)
      if (d - c < .3) thin(f, 1.47, .022, .038, ink, (a + b) / 2, h + .01, (c + d) / 2 + Math.sign(a) * .094)
    }
    for (const s of pm) {
      for (const t of pm) f.box(.25, 7.08, .26, stone, s * 1.44, 3.54, t * 1.42)
    }
    for (let k = 0; k <= 3; k++) {
      const y = k * 2.36, dir = k % 2 ? -1 : 1
      if (k < 3) {
        for (const x of [1.72, 3.17]) rail(f, x * dir, y + 1.24, 0, 3.12, Q, 2.36 * dir)
        row(5, (a, i) => {
          const h = .21 + (i * 3 + k + 3) % 5 * .06
          thin(f, .024, h, .024, ink, a * .51, y + 2.18 - h / 2, 1.28)
          f.as('glow', () => f.ball(.094, lamp, a * .51, y + 2.18 - h, 1.28))
        })
      }
      for (const s of pm) {
        rail(f, s * 1.59, y, 0, 3.12, Q)
        rail(f, s * 3.19, y, 2.16, 1.15, Q)
        rail(f, s * 3.19, y, -2.16, 1.15, Q)
        if (k === 3 || k === -1) rail(f, (k === 3 ? dir : -dir) * 2.45, y, 1.61 * s, 1.46)
      }
      if (k !== 0) rail(f, 0, y, 2.71, 6.4)
      rail(f, 0, y, -2.71, 6.4)
      if (k !== 0) f.at(0, y, .45, () => art(f, k + 2))
      else f.at(1.02, 0, .76, 0, .68, () => art(f, 2))
      if (k < 3) {
        f.box(2.38, 2.18, .19, stone, 0, y + 1.09, -1.42)
        row(4, a => row(4, b => plane(f, 'small', .036, .036, 0x636874, a * .59, y + 1.1 + b * .48, -1.305)))
        lit(f, 2.17, .04, .14, lamp, 0, y + 2.16, -.95)
      }
    }
    // Square stainless mesh, with the street bay left open.
    f.as('small', () => {
      for (const s of pm) {
        row(13, a => {
          const low = s > 0 && Math.abs(a) < 5 ? 2.32 : 0
          f.box(.051, 8.12 - low, .06, silver, a * .58, 4.06 + low / 2, s * 2.9)
        })
        row(9, a => f.box(.06, 8.12, .051, silver, s * 3.48, 4.06, a * .58))
        row(14, (_, i) => {
          const y = .58 * (i + 1)
          f.box(.05, .044, 5.85, silver, s * 3.523, y, 0)
          if (s < 0 || i >= 3) f.box(7, .044, .05, silver, 0, y, s * 2.943)
          else for (const t of pm) f.box(.62, .044, .05, silver, t * 3.19, y, 2.943)
        })
        for (const t of pm) row(3, (_, i) => f.box(.1, .09, .35, ink, s * 2.9, 2.28 + i * 2.36, t * 2.76))
      }
    })
    f.at(-2.44, 0, -.7, 0, () => maple(f, 5)); f.at(-2.44, 0, .72, Q, .74, () => THINGS.slabbench.draw(f, 1)) // no way down: a tree and a seat where the well would be
    f.sign({ t: '銀座パーク', at: [-1.73, 2.38, 2.99], w: 1.94, h: .37, bg: '#27323c', fg: '#ffffff', dots: 130 })
    for (const s of pm) f.at(s * .89, 7.08, -.94, () => {
      f.box(1.2, .36, 1, stone, 0, .18, 0).box(1.1, .04, .9, leaf, 0, .38, 0)
      f.at(0, .4, 0, 0, .74, () => maple(f, 0))
    })
    f.box(2.24, .94, .67, wood, 0, .47, -.45).box(2.34, .09, .74, chalk, 0, .985, -.45)
    row(14, a => thin(f, .07, .89, .04, bronze, a * .15, .48, -.1))
    f.box(.72, .43, .41, silver, -.55, 1.245, -.47).box(.61, .23, .04, ink, -.55, 1.2, -.25)
    row(3, a => f.rod(.079, .055, .17, chalk, .49 + a * .22, 1.115, -.34))
    f.sign({ t: '珈琲', at: [0, .6, -.05], w: .62, h: .29, bg: '#253d3d', fg: '#fff6db' })
  }
  // The counter starts at local zero. Keep the glass well clear of the exhibits.
  function exhibit (f, id, c) {
    if (id === 0) {
      f.rod(.34, .36, .06, bronze, 0, .03, 0).rod(.03, .03, 1.69, brass, 0, .9, 0)
      f.lathe([[.54, .34], [.42, .64], [.16, 1.09], [.24, 1.37], [.28, 1.47], [.11, 1.54]], c, 0, 0, 0)
      f.rod(.174, .19, .08, brass, 0, 1.09, 0).rod(.083, .09, .17, chalk, 0, 1.6, 0).ball(.07, brass, 0, 1.735, 0)
      for (const s of pm) f.rod(.115, .144, .31, c, s * .292, 1.335, 0, 0, 0, s * .46)
    } else if (id === 1) {
      f.soft(.86, .51, .32, .068, c, 0, .255, 0).ring(.195, .032, bronze, 0, .51, 0, 0, 0, 0, Math.PI)
      f.plate([[-.393, .46], [.393, .46], [.35, .29], [0, .19], [-.35, .29]], .024, bronze, 0, 0, .17, 0, 0, 0, 0)
      f.box(.124, .104, .05, brass, 0, .224, .21).box(.065, .026, .024, ink, 0, .224, .245)
    } else if (id === 2) {
      f.box(.176, .73, .085, c, 0, .365, 0).rod(.167, .167, .098, brass, 0, .37, .08, Q).rod(.137, .137, .03, ink, 0, .37, .144, Q)
      row(12, (_, i) => f.turn(0, .37, .173, 0, 0, i * Q / 3, () => thin(f, .013, .03, .016, brass, 0, .112, 0)))
      for (const s of pm) thin(f, .016, .11, .02, chalk, s * .039, .404, .195 + s * .011, 0, 0, -s * .88)
    } else if (id === 3) {
      f.soft(.38, .41, .23, .041, c, 0, .205, 0).rod(.067, .067, .082, brass, 0, .45, 0).box(.23, .12, .16, ink, 0, .55, 0)
      f.box(.2, .15, .026, chalk, 0, .206, .12).box(.11, .023, .022, bronze, 0, .206, .144)
    } else if (id === 4) {
      f.rod(.25, .22, .035, brass, 0, .018, 0).rod(.188, .188, .2, c, 0, .135, 0).rod(.194, .18, .05, chalk, 0, .238, 0)
      row(3, (a, i) => f.rod(.024, .071, .12, 0xdf3146, a * .099, .32, i % 2 ? -.054 : .041))
    } else {
      for (const s of pm) {
        f.rod(.067, .045, .73, ink, s * .78, .365, .17).box(.14, .24, .45, ink, s * .83, .806, .24)
        f.rod(.045, .048, .72, ink, s * .61, .36, -.39)
        f.box(.04, .055, .24, brass, s * .07, .12, .24)
      }
      f.box(.22, .54, .1, ink, 0, .413, .13).box(1.78, .31, .66, ink, 0, .84, -.16)
      f.box(1.55, .057, .3, chalk, 0, .778, .313).box(1.62, .09, .34, ink, 0, .71, .312)
      row(28, (a, i) => {
        thin(f, .009, .016, .29, ink, a * .054, .812, .316)
        if (![2, 6].includes(i % 7)) thin(f, .029, .046, .17, ink, a * .054, .835, .265)
      })
      f.box(1.82, .065, .74, 0x26303e, -.026, 1.32, -.14, 0, 0, .36)
      thin(f, .029, .59, .034, brass, .64, 1.29, -.2)
    }
  }
  function pot (f, x, y, z, v) {
    f.rod(.188, .125, .41, bronze, x, y + .205, z).rod(.197, .197, .04, brass, x, y + .406, z)
    f.rod(.022, .031, .32, ink, x, y + .564, z)
    f.rock(.24, .32, .24, leaf, x, y + .81, z, { fine: 1, seed: v, rough: .07 })
  }
  function salon (f, k, v, h, wall, trim) {
    const id = k % 6, c = [[0x931731, 0xff5864], [0x11665f, 0x37ccbc], [0x572843, 0xcb6683], [0xc87122, 0xffc74b]][(v + k) % 4]
    const name = Ads.maison()
    f.box(4.48, h, 3.24, wall, 0, h / 2, -.52)
    f.box(4.62, .105, 1.71, stone, 0, .0525, 1.955).box(4.71, .057, .18, chalk, 0, .0285, 2.9)
    f.box(4.58, .29, 1.32, trim, 0, h - .145, 1.76)
    for (const x of [-2.16, .74, 2.16]) {
      f.box(.18, h - .395, 1.26, wall, x, (h - .185) / 2, 1.73)
      thin(f, .068, h - .395, .046, brass, x, (h - .185) / 2, 2.38)
    }
    const top = h - .29
    f.box(2.72, .174, 1.22, trim, -.71, .192, 1.71)
    plane(f, 'glow', 2.72, top - .28, k % 3 ? [0xb66e4a, 0xffebbb] : [0x46737d, 0xc7eee7], -.71, (top + .28) / 2, 1.124)
    row(9, (a, i) => thin(f, .084, top - .28, .066, k % 2 ? bronze : chalk, -.71 + a * .284, (top + .28) / 2, 1.168, 0, a * .15))
    const n = id === 5 ? 1 : id === 1 ? 1 : id === 0 ? 2 : 3
    row(n, (a, i) => {
      const x = -.71 + a * (2.48 / n), high = [.1, .68, .53, .64, .79, .08][id] + (n === 3 && !a ? .18 : 0)
      const w = id === 5 ? 2.23 : 2.16 / n
      f.box(w, high, 1.03, chalk, x, .279 + high / 2, 1.776)
      lit(f, w - .09, .033, .036, lamp, x, .235 + high, 2.3)
      f.at(x, .279 + high, 1.741, a * -.24, () => exhibit(f, id, i === 1 ? bronze : c))
    })
    if (h > 3) row(5, (a, i) => {
      const d = .36 + Math.abs(a) * .245
      thin(f, .019, d, .019, bronze, -.71 + a * .47, top - d / 2, 1.72)
      f.as('glow', () => f.ring(.205, .032, lamp, -.71 + a * .47, top - d - .2, 1.72, 0, a * .34))
    })
    plane(f, 'glass', 2.72, top - .28, 0xa8deeb, -.71, (top + .28) / 2, 2.293)
    for (const x of [-2.04, .62, .86, 1.45, 2.04]) thin(f, .046, top - .11, .084, trim, x, (top + .11) / 2, 2.317)
    plane(f, 'pane', 1.24, top - .11, lamp, 1.45, (top + .11) / 2, 1.13)
    plane(f, 'glass', 1.24, top - .11, 0x70aebd, 1.45, (top + .11) / 2, 2.29)
    for (const y of [.19, 2.22]) f.box(1.24, .085, .092, trim, 1.45, y, 2.31)
    for (const s of pm) {
      const x = 1.45 + s * .089
      for (const y of [.83, 1.4]) thin(f, .036, .036, .14, bronze, x, y, 2.351)
      thin(f, .037, .69, .037, brass, x, 1.115, 2.43)
    }
    f.box(1.21, .028, .43, ink, 1.45, .119, 2.57)
    row(5, a => thin(f, .024, .02, .29, brass, 1.45 + a * .21, .142, 2.57))
    pot(f, .556, .105, 2.58, v)
    f.box(1.59, .088, .68, bronze, 1.45, 2.34, 2.61)
    lit(f, 1.47, .026, .033, lamp, 1.45, 2.291, 2.85)
    row(4, a => lit(f, .147, .04, .14, lamp, -.71 + a * .63, top - .02, 2.06))
    if (name) f.sign({ t: name, at: [-.71, h - .145, 2.445], w: 2.01, h: .24, bg: null, fg: '#fff2ce', dots: 150 })
    f.box(2.31, .026, .124, ink, -.92, .07, 2.9)
    row(22, a => thin(f, .032, .018, .119, silver, -.92 + a * .1, .092, 2.9))
    for (const s of pm) f.at(s * 2.24, 0, -.52, s * Q, () => {
      plane(f, 'pane', 2.72, h - .68, teal, 0, h / 2, .022)
      row(5, a => thin(f, .057, h - .6, .09, trim, a * .68, h / 2, .049))
      f.box(3.26, .13, .13, trim, 0, .31, .06)
    })
    f.box(1.04, 2.16, .08, ink, 0, 1.08, -2.18).box(.9, 2.01, .04, stone, 0, 1.046, -2.24)
    f.box(.05, .28, .04, brass, .32, 1.06, -2.28)
    lit(f, .42, .08, .09, lamp, 0, 2.24, -2.185)
  }
  const skins = [silver, bronze, chalk, 0xcac8c2, 0xe6eaec, chalk, 0xcdd6cf, 0x303744, 0x62717a, silver, 0x677989, 0xd7dce3]
  function house (f, k, v) {
    const wall = skins[k], trim = [ink, 0x394554, 0x495460][v % 3]
    const base = [5, 9].includes(k) ? 4.18 : 2.66
    const n = [6, 7, 5, 6, 4, 5, 4, 8, 5, 6, 7, 6][k] + v % 2
    const F = 1.58, top = base + n * F
    salon(f, k, v, base, wall, trim)
    f.box(4.4, n * F, 3.9, wall, 0, base + n * F / 2, -.18)
    row(n, (_, j) => {
      const y = base + F * j, m = y + F / 2, odd = j % 2 ? 1 : -1
      const room = i => (v * 7 + i * 3 + j * 5 + i * j) % 11 < (j < 2 ? 6 : 3) ? lamp : [0x142639, 0x486175]
      f.box(4.52, .14, 4.04, trim, 0, y + .07, -.18)
      for (const s of pm) f.at(s * 2.2, y, -.18, s * Q, () => {
        row(3, (a, i) => {
          plane(f, 'pane', .94, 1.07, room(i + s + 5), a * 1.14, .87, .024)
          thin(f, .045, 1.09, .075, trim, a * 1.14, .87, .053)
        })
        thin(f, 3.42, .06, .131, silver, 0, .321, .059)
      })
      row(4, (a, i) => {
        plane(f, 'pane', .79, .93, room(i + 6), a * .95, m, -2.154)
        thin(f, .84, .074, .119, trim, a * .95, m - .49, -2.18)
      })
      if (k === 0) {
        row(8, (a, i) => {
          const r = i % 2 ? .54 : -.54
          plane(f, 'pane', .641, F - .09, i % 2 ? room(i) : [0x50889e, 0xbfe5ef], a * .55, m + .04, 2.035, 0, r)
          thin(f, .645, .09, .06, silver, a * .55, y + .045, 2.035, 0, r)
        })
        return
      }
      const ledge = k === 6 || (k === 10 && j % 3 === 0)
      const depth = ledge ? 2.6 : k === 4 ? 2.21 + odd * .19 : 2.09
      f.box(4.41, .143, depth - 1.74, wall, 0, y + .072, (depth + 1.74) / 2)
      row(4, (a, i) => {
        const x = a * 1.08, tint = room(i)
        plane(f, 'pane', 1.079, F - .14, tint, x, m + .07, 1.806)
        if ((v + i + j) % 4 === 1) row(3, b => plane(f, 'small', 1.01, .041, silver, x, y + 1.36 + b * .088, 1.836))
      })
      row(5, a => thin(f, .058, F - .14, .122, trim, a * 1.08, m + .07, 1.855))
      if (ledge) {
        rail(f, 0, y + .14, 2.54, 4.32)
        for (const s of pm) rail(f, s * 2.16, y + .14, 2.19, .7, Q)
        const x = odd * 1.13
        f.box(1.84, .28, .4, stone, x, y + .28, 2.22)
        row(7, (a, i) => bush(f, x + a * .242, y + .48 + (i % 3) * .066, 2.22, .239, i + j))
      }
      if (k === 2) {
        plane(f, 'glass', 4.32, 1.44, 0xf9ffff, 0, m + .07, 1.965)
        row(10, (_, i) => plane(f, 'small', 4.32, .127 - i * .01, chalk, 0, y + .215 + i * .142, 1.995))
      } else if (k === 3) {
        row(7, a => f.box(.155, 1.44, .36, wall, a * .707, m + .07, 2.014))
        f.box(4.4, .15, .34, wall, 0, y + 1.245, 2.04)
      } else if (k === 4) {
        const x = odd * .21
        for (const s of pm) f.box(.17, 1.44, depth - 1.77, wall, x + s * 2.04, m + .07, (depth + 1.77) / 2)
        f.box(4.22, .19, .25, wall, x, y + 1.485, depth - .11)
        plane(f, 'glass', 3.92, 1.25, teal, x, y + .767, depth - .16)
      } else if (k === 5) {
        row(6, (a, i) => {
          const h = .71 + .43 * Math.cos((j + i * .5) * 1.5)
          f.box(.702, h, .17, (i + j) % 2 ? chalk : silver, a * .72, y + .14 + h / 2, 2.015, 0, .143)
        })
      } else if (k === 6) {
        row(4, (a, i) => thin(f, .095, 1.92, .096, chalk, a * 1.08, m, 2.646, 0, 0, odd * (i % 2 ? .6 : -.6)))
      } else if (k === 7) {
        for (const [x, width] of [[-.745, 2.89], [1.54, 1.3]]) f.box(width, 1.11, .25, [0x1d2631, 0x414858], x, y + .695, 2)
        lit(f, .117, F, .07, lamp, .795, m, 2.111)
      } else if (k === 8) {
        row(17, a => thin(f, .076, 1.44, .134, wood, a * .252, m + .07, 2.003, 0, a * .074))
        plane(f, 'glass', 4.38, 1.44, 0xade3e7, 0, m + .07, 2.118)
      } else if (k === 9) {
        row(3, a => thin(f, .033, 1.44, .23, silver, a * 1.44, m + .07, 1.998))
        plane(f, 'glass', 4.38, 1.44, 0xb2e2ed, 0, m + .07, 2.14)
      } else if (k === 10) {
        if (!ledge) row(3, a => f.box(4.44, .09, .32, silver, 0, y + 1.2 + a * .155, 2.014, .21))
      } else if (k === 11) {
        row(4, (a, i) => {
          const r = (i % 2 ? odd : -odd) * .42
          f.box(.48, 1.44, .095, wall, a * 1.08, m + .07, 2.102, 0, r)
          thin(f, .032, 1.44, .052, brass, a * 1.08 + .215, m + .07, 2.102 - r * .23)
        })
      }
    })
    if (k === 0 || k === 1) row(k ? 16 : 9, (a, i) => {
      const x = a * (k ? .285 : .55)
      thin(f, k ? .074 : .048, n * F, k ? .42 : .21, wall, x, (base + top) / 2, k ? 2.067 : i % 2 ? 2.19 : 1.867, 0, k ? .37 : 0)
      if (k && i % 3 === 1) lit(f, .039, F * 2, .05, lamp, x - .088, base + F, 1.941)
    })
    for (const s of pm) {
      thin(f, .07, top, .075, silver, s * 2.061, top / 2, -2.217)
      row(n, (_, i) => thin(f, .102, .063, .147, ink, s * 2.061, base + i * F, -2.209))
      f.box(.117, n * F, .49, wall, s * 2.239, (base + top) / 2, 1.975)
    }
    f.box(4.6, .16, 4.55, trim, 0, top + .08, .05)
    f.at(0, top + .16, 0, () => {
      for (const s of pm) {
        f.box(.13, .33, 4.48, wall, s * 2.204, .165, .05).box(4.28, .33, .13, wall, 0, .165, .05 + s * 2.175)
        f.box(.178, .066, 4.57, silver, s * 2.204, .363, .05).box(4.23, .066, .186, silver, 0, .363, .05 + s * 2.175)
      }
      const s = v % 2 ? 1 : -1
      Rooftop.shed(f, s * 1.26, 0, -1.16, stone, 1.19, 1.18)
      Rooftop.aerial(f, s * .458, 0, -1.55)
      Rooftop.tank(f, -s * 1.32, 0, -1.15)
      for (const x of [-.57, .57]) Rooftop.aircon(f, x, 0, .47, .94)
      f.box(3.8, .26, .47, stone, 0, .13, 1.65)
      row(13, (a, i) => bush(f, a * .27, .347, 1.65, .245, i + v))
    })
  }
  const houses = skins.map((_, k) => (f, v = 0) => house(f, k, v))
  // ----- what stands on these pavements: stone, brass and clipped green, each with a little light of its own -----
  const sheet = (f, w, d, c, y, kind = 'glass') => f.as(kind, () => f.add(new THREE.PlaneGeometry(w, d), c, 0, y, 0, -Q))
  const THINGS = {
    slabbench: { size: [1.15, .34], high: 1, draw: (f, v) => { // a long block that seems to float on its light
      f.box(2.04, .08, .4, ink, 0, .04, 0); lit(f, 1.96, .05, .46, lamp, 0, .105, 0); f.soft(2.2, .27, .6, .035, v % 2 ? stone : chalk, 0, .27, 0)
      f.box(.82, .06, .52, wood, v % 2 ? -.56 : .56, .435, 0); row(6, a => thin(f, .018, .012, .5, ink, (v % 2 ? -.56 : .56) + a * .136, .468, 0)); row(3, a => thin(f, .012, .27, .61, silver, a * .72, .27, 0))
    } },
    watermirror: { size: [1.05, .5], high: 1, draw: (f, v) => { // black stone brim-full of water, a brass ring over it
      f.box(2.1, .07, 1, stone, 0, .035, 0).box(1.94, .34, .86, [0x161c26, 0x39424f], 0, .22, 0); for (const s of pm) f.box(1.98, .045, .05, silver, 0, .405, s * .41).box(.05, .045, .82, silver, s * .965, .405, 0)
      f.add(new THREE.PlaneGeometry(1.88, .78), [0x35657a, 0xa6dbe6], 0, .398, 0, -Q); sheet(f, 1.88, .78, 0xe8fbff, .412); lit(f, 1.86, .02, .02, lamp, 0, .06, .445)
      f.ring(.4, .034, bronze, v % 2 ? .5 : -.5, .74, 0, 0, .4); f.ring(.2, .008, 0xffffff, v % 2 ? .5 : -.5, .42, 0, Q); f.rock(.13, .08, .1, stone, v % 2 ? -.52 : .52, .42, .1, { fine: 1, seed: v })
    } },
    cloudpine: { size: [.5, .5], high: 3, draw: (f, v) => { // a pine cut into clouds
      f.box(.96, .5, .96, [0x252d39, 0x566170], 0, .27, 0).box(1, .05, 1, bronze, 0, .5, 0).box(.86, .03, .86, [0x4c4038, 0x7a6552], 0, .53, 0); lit(f, .9, .03, .99, lamp, 0, .025, 0)
      const s = v % 2 ? 1 : -1; f.tube([[0, .5, 0], [s * .16, .92, .03], [-s * .13, 1.42, -.03], [s * .1, 1.95, 0]], .066, 0x5f4636, .026)
      for (const [i, [x, y, z, r]] of [[.4, 1.03, .06, .34], [-.42, 1.34, -.05, .37], [.35, 1.62, -.08, .29], [-.12, 1.72, .16, .24], [.1, 2.08, 0, .33]].entries()) {
        f.tube([[s * x * .2, y - .12, 0], [s * x * .6, y - .07, z * .6], [s * x, y - .03, z]], .026, 0x5f4636, .012)
        f.rock(r, r * .36, r * .82, [0x1f5247, 0x5f9a62], s * x, y, z, { fine: 1, seed: v + i, rough: .1 }); f.rock(r * .66, r * .3, r * .56, [0x2f6d50, 0x8fbd70], s * x, y + r * .22, z, { fine: 1, seed: v + i + 9, rough: .1 })
      }
    } },
    lightposts: { size: [.95, .14], high: 1.2, draw: (f) => { // three slim posts of steel with a ring of light
      row(3, a => { const x = a * .84; f.rod(.105, .115, .035, silver, x, .018, 0).rod(.062, .062, .82, ink, x, .43, 0); f.as('glow', () => f.rod(.065, .065, .055, lamp, x, .78, 0)); f.rod(.066, .066, .07, silver, x, .845, 0); thin(f, .1, .012, .1, brass, x, .3, 0) })
    } },
    gaslamp: { size: [.36, .3], high: 4, draw: (f) => { // two gaslights on one post, as Ginza had the first
      f.box(.46, .1, .46, stone, 0, .05, 0); f.lathe([[.2, 0], [.2, .12], [.12, .2], [.1, .5], [.13, .55], [.055, .68], [.045, 2.5], [.08, 2.56], [.05, 2.62]], [0x1f3a3c, 0x4f7a72], 0, .1, 0)
      f.tube([[-.42, 2.74, 0], [-.3, 2.5, 0], [0, 2.62, 0], [.3, 2.5, 0], [.42, 2.74, 0]], .026, 0x3a625c, .026); f.ball(.07, brass, 0, 2.86, 0).cone(.03, .22, brass, 0, 2.99, 0)
      for (const s of pm) { const x = s * .42; f.rod(.075, .05, .06, bronze, x, 2.77, 0); f.as('glow', () => f.lathe([[.075, 0], [.135, .3], [.1, .33]], lamp, x, 2.8, 0)); row(4, a => { const q = a * Q + .78; thin(f, .016, .34, .016, ink, x + Math.cos(q) * .115, 2.965, Math.sin(q) * .115) }); f.cone(.17, .16, [0x1f3a3c, 0x4f7a72], x, 3.21, 0).ball(.03, brass, x, 3.31, 0) }
    } },
    topiary: { size: [1.1, .3], high: 1.6, draw: (f, v) => { // clipped globes in a long bronze trough
      f.box(2.1, .06, .5, ink, 0, .03, 0).box(2.04, .42, .5, bronze, 0, .27, 0).box(2.1, .05, .56, silver, 0, .5, 0); row(9, a => thin(f, .02, .36, .02, brass, a * .235, .27, .256)); lit(f, 1.98, .025, .025, lamp, 0, .075, .262)
      row(5, (a, i) => { const y = i % 2 === v % 2 ? .8 : 1.02; f.rod(.024, .024, y - .5, 0x5f4636, a * .42, (y + .5) / 2, 0); f.rock(.225, .225, .225, i % 2 ? leaf : [0x24584c, 0x86b565], a * .42, y, 0, { fine: 2, seed: v + i, rough: .05 }) })
      row(11, (a, i) => bush(f, a * .185, .55, .13, .09, i + v, [0xc3cbd6, 0xffffff]))
    } },
    vitrine: { size: [.42, .42], high: 2.3, draw: (f, v) => { // one thing under glass, on the pavement
      f.box(.84, .07, .84, ink, 0, .035, 0).box(.74, .84, .74, chalk, 0, .48, 0); lit(f, .77, .02, .77, lamp, 0, .085, 0); thin(f, .3, .1, .012, brass, 0, .66, .376)
      f.at(0, .92, 0, .3, .62, () => exhibit(f, [1, 2, 3, 4][v % 4], [[0x8a2f49, 0xe56b7c], [0x2f4f77, 0x7fb0d9], [0x3a6a5c, 0x9ccbb0]][v % 3])); f.as('glass', () => f.box(.72, .92, .72, 0xd8f3fa, 0, 1.38, 0)); for (const s of pm) for (const t of pm) thin(f, .026, .94, .026, bronze, s * .36, 1.38, t * .36); f.box(.8, .06, .8, bronze, 0, 1.87, 0); lit(f, .5, .02, .5, lamp, 0, 1.832, 0)
    } },
    sculpture: { size: [.6, .5], high: 2, draw: (f, v) => art(f, v) }
  }
  Object.assign(window.Street.THINGS, THINGS)
  window.Street.WARDS.ginza.things = 'gaslamp cloudpine slabbench vitrine topiary lightposts gaslamp watermirror cloudpine sculpture lightposts topiary slabbench clockpost'.split(' ')
  window.Street.WARDS.roppongi.things = 'cloudpine lightposts watermirror slabbench sculpture topiary lightposts cloudpine vitrine slabbench planter'.split(' ')
  return { park, floors, stairs, houses, THINGS }
})()
if (typeof window !== 'undefined') window.Luxe = Luxe
if (typeof module !== 'undefined') module.exports = Luxe
