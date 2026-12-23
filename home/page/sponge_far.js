/* global THREE, Shapes */
'use strict'
window.SpongeFar = (() => {
  const { PI, sin, cos } = Math, H = PI / 2, sides = [-1, 1]
  const gold = [0xc67834, 0xffe382], cream = [0xe4ae81, 0xfff6da], red = [0xae3656, 0xff8064], rose = [0xc84888, 0xffb7ae]
  const teal = [0x186678, 0x68d8c4], ink = [0x21263f, 0x475375], iron = [0x465477, 0xaacbce], plum = [0x653985, 0xcf9ae9]
  const wood = [0x64384a, 0xb97850], cane = [0xab683f, 0xf0c37b], leaf = [0x146c68, 0x9bd768], light = [0xffab51, 0xfffbd4]
  const paint = [red, teal, gold, plum, rose], seq = (n, fn) => Array.from({ length: n }, (_, j) => fn(j, j * 2 * PI / n))
  const oval = (f, c, x, y, z, w, h = w, d = w, tilt = 0, n = 6) =>
    f.add(new THREE.SphereGeometry(1, n, Math.floor(n / 2) + 1), c, x, y, z, 0, 0, tilt, { scale: [w, h, d] })
  const hoop = (f, c, r, w, x, y, z, flat = false) => f.add(new THREE.TorusGeometry(r, w, 5, r > 1 ? 36 : 18), c, x, y, z, flat ? H : 0)
  const wire = (f, c, w, pts, steps = 8) => f.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), steps, w, 5), c)
  const glow = (f, ...args) => f.as('glow', () => oval(f, ...args))
  const piece = (g, fn) => { const m = Shapes.form(fn); g.add(m); return m }
  function port (f, x, y, z, a = 0, s = 1) {
    f.at(x, y, z, a, s, () => {
      f.rod(.39, .4, .17, iron, 0, 0, 0, H); hoop(f, gold, .32, .055, 0, 0, .1)
      f.as('glow', () => f.rod(.29, .29, .02, [0x4493bc, 0xcaffff], 0, 0, .094, H)); oval(f, cream, -.11, .12, .113, .045, .11, .013, -.65)
      seq(4, (_, b) => f.rod(.026, .026, .04, cream, .32 * sin(b), .32 * cos(b), .15, H))
    })
  }
  function door (f, x, y, z, c = teal) {
    f.at(x, y, z, 0, 1, () => {
      for (const r of [.67, .54]) f.plate([[-r, -.1], [r, -.1], ...seq(18, (_, a) => [r * cos(a), 1.25 + r * sin(a)]).slice(0, 10)], .32, r > .6 ? cane : c, 0, 0, .67 - r)
      port(f, 0, 1.29, .31, 0, .63); oval(f, gold, .36, .72, .33, .085)
      for (const h of [.4, 1]) f.rod(.05, .05, .32, iron, -.46, h, .32, 0, 0, H)
    })
  }
  function anchor (f, c) {
    hoop(f, c, .17, .05, 0, 1.7, 0); f.rod(.07, .1, 1.46, c, 0, .84, 0); f.rod(.065, .065, 1, c, 0, 1.26, 0, 0, 0, H)
    wire(f, c, .09, [[-.65, .63, 0], [-.4, .24, 0], [0, .12, 0], [.4, .24, 0], [.65, .63, 0]])
    for (const k of sides) f.cone(.2, .4, c, k * .65, .64, 0, 0, 0, k * .28)
  }
  const THINGS = [
    // The split planks leave daylight between the ribs.
    { r: 4.5, n: 1, solid: 2, draw (f) {
      f.shade(3.7, 0, 0, 1.68); f.turn(0, .04, 0, .19, 0, -.14, 1, () => {
        for (const k of sides) {
          for (let j = 0; j < 6; j++) {
            const y = j * .32, w = 2.49 + j * .245, z = k * (.84 + j * .106)
            const board = (l, r) => f.plate([[l, 0], [r, 0], [r + .13, .3], [l - .12, .3]], .17, j % 2 ? wood : [0x744047, 0xd18b55], 0, y, z, .31 * k)
            if (j === 2 || j === 3) { board(-w, -1.55 + j * .14); board(-.17 - j * .12, .87); board(1.86 - j * .12, w) } else board(-w, w)
          }
          wire(f, cane, .1, [[-3.9, 2.2, k * 1.3], [-2, 1.92, k * 1.4], [2, 1.92, k * 1.4], [3.83, 2.26, k * 1.32]])
          f.turn(k * 3.09, .98, 0, 0, 0, -k * .62, 1, () => f.plate([[-1, -1.35], [1, -1.35], [1.4, 1.4], [-1.4, 1.4]], .18, wood, 0, 0, 0, 0, H))
          for (const x of [-2.25, -1.74, .26, 2, 2.5]) f.rod(.086, .1, 2.16, wood, x, .94, k * 1.19, k * .32)
          f.star(.26, rose, k * 2.05, 1.48, 1.44, .32); hoop(f, iron, .24, .046, k * 2.85, 1.53, 1.43)
        }
        for (let j = -4; j <= 4; j++) f.rod(.17, .17, 6.33, cane, 0, 1.48, j * .29, 0, 0, H)
        for (const k of sides) f.turn(k * 1.35, 1.5, 0, 0, 0, k * .29, k < 0 ? 1 : .74, () => {
          f.rod(.11, .18, 3.65, wood, 0, 1.8, 0); f.rod(.07, .09, 2.72, cane, 0, 3, .11, 0, 0, H)
          for (const x of [-.07, .06]) f.cone(.06, .54 + x * 2, cane, x, 3.77, 0, 0, 0, x * 3)
          f.plate([[-1.2, 0], [1.2, 0], [.96, -.83], [.48, -.68], [.92, -1], [1, -1.65], [.2, -1.4], [-.1, -.9], [-.23, -1.47],
            [-.77, -1.26], [-1.2, -1.78], [-1, -.53]], .035, cream, 0, 3, .22, -.13)
          for (const x of sides) wire(f, wood, .023, [[x * 1.21, 3, .11], [x, 1.4, -.31], [x * 1.46, .14, -1.17]])
        })
        f.soft(1, .52, .67, .07, wood, 2.26, 1.87, .64); f.soft(1, .25, .69, .11, red, 2.26, 2.29, .38, -.8)
        for (const x of [1.96, 2.56]) f.rod(.037, .037, .51, gold, x, 1.9, .99)
        seq(13, (j, a) => oval(f, j % 4 ? gold : teal, 2.26 + .34 * cos(a), 2.16 + .09 * sin(j * 4), .69 + .19 * sin(a), .1))
      })
    } },
    // Pilot school and its practice jetty
    { r: 4, n: 1, solid: 3, draw (f) {
      f.shade(2.39, 0, -.74); f.shade(1, 0, 2.13, 1.42); f.shade(.48, 1.69, 2.55); f.at(0, 0, -.74, 0, 1, () => {
        f.rod(2, 2.15, 2.76, cream, 0, 1.24, 0); f.rod(2.12, 2.2, .55, teal, 0, .15, 0)
        f.lathe([[2.32, 2.5], [2.35, 2.68], [1.6, 3.04], [0, 3.38]], teal, 0, 0, 0); hoop(f, gold, 2.3, .065, 0, 2.56, 0, true)
        door(f, 0, .25, 2.11, red); for (const a of [-2, -1, 1, 2, PI]) port(f, 2.08 * sin(a), 1.55, 2.08 * cos(a), a); f.at(-.59, 2.94, 0, 0, 1, () => {
          for (let j = 0; j < 4; j++) f.rod(.89 - j * .1, .99 - j * .1, .66, j % 2 ? cream : red, 0, j * .66 + .33, 0)
          f.rod(.96, .72, .18, ink, 0, 2.64, 0); hoop(f, iron, .9, .033, 0, 3.08, 0, true)
          seq(10, (_, a) => f.rod(.026, .026, .41, iron, .9 * cos(a), 2.9, .9 * sin(a)))
          glow(f, light, 0, 3.14, 0, .42); f.as('glass', () => f.rod(.57, .59, .89, teal, 0, 3.16, 0))
          f.cone(.79, .58, red, 0, 3.87, 0); f.rod(.035, .05, 1.16, gold, 0, 4.52, 0)
          f.plate([[0, 0], [1.1, .14], [.77, .31], [1.23, .57], [.44, .49], [0, .59]], .03, red, 0, 4.5, 0)
        })
      })
      seq(8, j => f.soft(1.55, .15, .285, .035, j % 2 ? cane : wood, 0, .25, 1.34 + j * .3, 0, .025 * sin(j)))
      for (const x of [-.79, .79]) for (const z of [1.6, 3.4]) f.rod(.1, .14, 1.29, wood, x, .36, z)
      oval(f, red, 1.69, .37, 2.55, .4, .51, .4, 0, 16); f.rod(.41, .41, .18, cream, 1.69, .37, 2.55)
      hoop(f, iron, .13, .04, 1.69, .94, 2.55); wire(f, cane, .03, [[.79, .85, 3.4], [1.3, .56, 3], [1.69, .94, 2.55]])
    } },
    // Scallop gondolas swing from pins on the outer rim.
    { r: 3.6, n: 1, solid: 3, move (g) {
      piece(g, f => {
        f.shade(2.7, 0, 0, 1.18)
        for (const k of sides) for (const z of [-.56, .23]) {
          f.rod(.11, .18, 4.24, teal, k * .99, 1.76, z, 0, 0, k * .5); f.rod(.28, .38, .52, gold, k * 2, .09, z)
        }
        f.rod(.26, .26, 1.35, gold, 0, 3.6, -.15, H); f.star(.36, red, 0, 3.6, .55)
      })
      const wheel = piece(g, f => {
        for (const r of [2.51, 2.93]) hoop(f, r > 2.6 ? red : gold, r, .087, 0, 0, 0)
        seq(16, (j, a) => {
          f.rod(.05, .085, 2.91, j % 2 ? cane : teal, 1.46 * cos(a), 1.46 * sin(a), 0, 0, 0, a - H)
          if (j % 2) glow(f, light, 2.93 * cos(a), 2.93 * sin(a), .08, .096)
        })
      })
      wheel.position.y = 3.6
      const seats = seq(8, j => piece(g, f => {
        f.rod(.065, .065, .84, iron, 0, 0, -.36, H)
        for (const k of sides) f.rod(.031, .031, .52, gold, k * .21, -.16, 0, 0, 0, k * .92)
        oval(f, paint[j % 5], 0, -.39, 0, .56, .23, .37, 0, 12)
        for (let k = -2; k <= 2; k++) oval(f, k % 2 ? cream : paint[j % 5], k * .172, -.14 - k * k * .043, .23, .145, .35, .105, -k * .36)
        oval(f, gold, 0, -.46, .36, .1)
      }))
      return t => {
        wheel.rotation.z = t * .18
        for (let j = 0; j < 8; j++) {
          const a = t * .18 + j * PI / 4
          seats[j].position.set(2.93 * cos(a), 3.6 + 2.93 * sin(a), .66); seats[j].rotation.z = .045 * sin(t + j)
        }
      }
    } },
    // Conch council chamber with branching coral capitals
    { r: 3, n: 1, solid: 5, draw (f) { f.shade(2.58); f.rod(2.39, 2.58, .55, cream, 0, .13, 0); f.rod(1.88, 2, 2.5, teal, 0, 1.53, 0); door(f, 0, .4, 2)
      seq(8, (_, a) => f.at(2.19 * sin(a + .39), .39, 2.19 * cos(a + .39), a + .39, 1, () => {
        f.rod(.135, .22, 2.24, red, 0, 1.1, 0); f.rod(.26, .31, .2, gold, 0, .1, 0)
        for (const k of sides) wire(f, rose, .1, [[0, 1.37, 0], [k * .31, 1.7, 0], [k * .38, 2.2, 0]])
      }))
      for (let j = 0; j < 4; j++) f.turn(j * .24, 2.49 + j * .73, 0, 0, j * .2, -.085, 1 - j * .21, () => {
        f.lathe([[0, 0], [2.34, 0], [2.57, .25], [2.31, .69], [1.5, 1.18], [0, 1.39]], j % 2 ? rose : cream, 0, 0, 0)
        seq(12, (_, a) => f.cone(.31, .69, cream, 2.31 * sin(a), .55, 2.31 * cos(a), 0, a, -.35))
      })
      f.at(.76, 5.09, 0, 0, .9, () => anchor(f, gold))
    } },
    // Shelf corals, branching fans, maze ridges and a crown of streaming tentacles
    { r: 3, n: 3, solid: 2, draw (f, random, i) {
      const c = paint[i + 1], h = 1.3 + i * .34, fan = [rose, gold, red][i]
      f.shade(2.51); f.rock(2.35, h, 2.12, [0x424572, 0x65b9af], 0, 0, 0, { seed: i, rough: .16, edged: false })
      f.at(.38 - i * .37, h * .68, -.58, random() - .5, 1.15 - i * .13, () => {
        for (let j = -3; j <= 3; j++) {
          const x = j * .43, y = 2 - j * j * .071 + random() * .24; wire(f, fan, .073, [[0, 0, 0], [x * .38, .64, 0], [x, y, .1]])
          for (const k of sides) wire(f, fan, .042, [[x * .69, y * .71, .05], [x + k * .2, y - .16, .1], [x + k * .19, y + .14, .12]])
        }
      })
      seq(4, j => f.lathe([[.1, -.51], [.14, .05], [.73, .24], [.75, .31], [0, .35]], c, -1.32 + sin(j * 3.6) * .43, h * .49 + j * .32, .23))
      oval(f, gold, .93, h * .72, .7, .76, .71, .76, 0, 16)
      for (let j = -3; j <= 3; j++) wire(f, cream, .046, seq(15, k => {
        const a = k * .19 - .52, b = j * .34 + .11 * sin(2 * k + j)
        return [.93 + .76 * sin(b), h * .72 + .71 * cos(b) * sin(a), .7 + .76 * cos(b) * cos(a)]
      }), 23)
      seq(6, (j, a) => {
        const x = 1.67 + .39 * cos(a), z = -.6 + .37 * sin(a), y = 1.24 + random() * .66; f.rod(.19, .125, y, fan, x, y / 2, z); f.rod(.137, .137, .014, ink, x, y, z)
      })
      f.rod(.36, .2, .81, plum, -.36, .92, 1.61)
      seq(10, (j, a) => {
        const x = .47 * cos(a), z = 1.61 + .44 * sin(a), y = 1.88 + .31 * random()
        wire(f, c, .05, [[-.36, 1.24, 1.61], [x - .49, 1.5, z], [x - .2, 1.78, z], [x - .28, y, z]]); oval(f, rose, x - .28, y, z, .079)
      })
    } },
    // Candy-striped canopy and curly-tailed mounts
    { r: 2.8, n: 1, solid: 3, move (g) {
      piece(g, f => { f.shade(2.48); f.rod(2.46, 2.55, .47, teal, 0, .1, 0); hoop(f, gold, 2.44, .075, 0, .3, 0, true) })
      const ride = piece(g, f => {
        f.rod(.24, .45, 3, red, 0, 1.79, 0); f.star(.42, gold, 0, 4.49, 0)
        seq(16, (j, a) => {
          f.add(new THREE.ConeGeometry(2.57, 1.24, 4, 1, false, a, PI / 8), j % 2 ? cream : red, 0, 3.62, 0)
          f.at(0, 3, 0, a + PI / 16, 1, () => { oval(f, j % 2 ? cream : red, 0, 0, 2.48, .52, .27, .14); glow(f, light, 0, -.13, 2.61, .07) })
        })
        seq(5, (_, a) => f.rod(.048, .048, 3.05, gold, 1.75 * sin(a), 1.83, 1.75 * cos(a)))
      })
      const horses = seq(5, (j, a) => piece(ride, f => f.at(0, 0, 0, a, 1, () => {
        const c = paint[j]; oval(f, c, 0, 0, 1.75, .31, .47, .21, -.23, 12); oval(f, c, .13, .55, 1.75, .29, .27, .21)
        f.rod(.1, .08, .39, c, .48, .5, 1.75, 0, 0, -1.75); oval(f, cream, -.32, .11, 1.75, .22, .14, .08, -.64)
        wire(f, c, .085, [[0, -.29, 1.75], [-.21, -.62, 1.75], [-.48, -.59, 1.75], [-.5, -.35, 1.75], [-.35, -.4, 1.75]], 14)
        for (const k of sides) oval(f, ink, .22, .62, 1.75 + k * .19, .053)
        for (let k = 0; k < 3; k++) f.cone(.09, .27, gold, -.11 + k * .12, .77 + k * .037, 1.75, 0, 0, .34)
      })))
      return t => { ride.rotation.y = .35 * t; for (let j = 0; j < 5; j++) horses[j].position.y = 1.61 + .26 * sin(t * 1.8 + j * 2.51) }
    } },
    // A boiler in a copper corset
    { r: 2.6, n: 1, solid: 4, draw (f) { f.shade(2); f.lathe([[1.55, -.18], [1.87, .33], [1.91, 2.96], [1.68, 3.54], [.84, 3.9], [0, 3.95]], iron, 0, 0, 0)
      for (const y of [.37, 2.89]) {
        hoop(f, wood, 1.89, .097, 0, y, 0, true); seq(20, (_, a) => oval(f, gold, 1.98 * sin(a), y, 1.98 * cos(a), .059))
      }
      door(f, 0, 0, 1.97, red); for (const a of [-2.4, -1, 1, 2.4]) port(f, 1.92 * sin(a), 1.86, 1.92 * cos(a), a, 1.23)
      f.tube([[-.4, 3.53, 0], [-.62, 4.29, 0], [-1, 4.56, 0], [-1, 5.21, 0]], .33, wood)
      for (const y of [4.84, 5.23]) f.rod(.43, .42, .14, gold, -1, y, 0)
      f.rod(.32, .32, .02, ink, -1, 5.31, 0); f.rod(.2, .27, .63, teal, .78, 3.92, 0); hoop(f, red, .36, .07, .78, 4.24, 0, true)
    } },
    // The boathouse wears its dinghy upside down.
    { r: 2.6, n: 1, solid: 4, draw (f) { f.shade(2.15, 0, 0, 1.65)
      for (const x of [-1.45, 0, 1.45]) for (const z of [-.92, .92]) {
        f.rod(.11, .17, 1.64, wood, x, .54, z, 0, 0, x * .075); for (const y of [.56, .72]) hoop(f, cane, .15, .037, x, y, z, true)
      }
      f.soft(3.83, 1.94, 2.48, .34, teal, 0, 1.85, 0); door(f, 0, .86, 1.28)
      for (const k of sides) { port(f, 1.25 * k, 1.89, 1.25); port(f, k * 1.93, 1.85, 0, k * H) }
      for (let j = 0; j < 5; j++) {
        f.rod(.08, .08, 1.19, cane, 0, .15 + j * .18, 1.98 - j * .095, 0, 0, H)
        f.rod(1, 1, .26, j % 2 ? cream : red, 0, 2.88 + j * .23, 0, 0, 0, 0, { scale: [2.48 - j * .19, 1, 1.69 - j * .32] })
      }
      for (const k of sides) f.rod(.065, .065, 1.5, wood, k * .51, .42, 1.83, -.51)
      f.soft(3.45, .19, .21, .08, wood, 0, 3.98, 0)
    } },
    // Spiral cottage with a necklace of pink freckles
    { r: 2.6, n: 1, solid: 4, draw (f) { f.shade(2.22); oval(f, rose, -.15, 1.81, 0, 2.15, 2.15, 1.54, 0, 26)
      const curl = seq(34, j => {
        const a = j * .365 - 1.16, r = 1.98 - j * .056
        return [r * cos(a) - .15, 1.81 + r * sin(a), 1.54 * Math.sqrt(1 - (r / 2.15) ** 2)]
      })
      for (const k of sides) wire(f, cream, .143, curl.map(([x, y, z]) => [x, y, k * z]), 72)
      seq(23, (j, a) => oval(f, plum, 2.04 * cos(a) - .15, 1.81 + 2.04 * sin(a), .57, .08 + .05 * sin(j * 4)))
      oval(f, cream, .97, .93, .86, 1.1, 1.34, .92, -.22, 18); door(f, .95, 0, 1.65, plum); port(f, -1, 2.32, 1.45)
    } },
    // A basalt grotto and its shy tenants
    { r: 2.6, n: 1, solid: 3, draw (f) {
      f.shade(2.24); f.rock(2.09, 2.74, 1.63, ink, 0, 0, -.23, { rough: .12 }); oval(f, [0x080e28, 0x251946], 0, .07, 1.23, 1.25, 1.76, .33, 0, 18)
      seq(11, j => f.rock(.54, .51, .64, iron, 1.46 * cos(j * .314), 1.98 * sin(j * .314), 1, { seed: j, fine: 1 }))
      for (const x of [-.56, .37]) for (const k of sides) {
        glow(f, light, x + k * .147, .82 + x * .42, 1.58, .115, .157, .05, k * .17); oval(f, ink, x + k * .147, .82 + x * .42, 1.63, .044, .095, .03)
      }
      for (const k of sides) seq(5, j => {
        const x = k * (.83 + j * .21), z = 1.91 - j * .19, h = .48 + .23 * sin(j * 4 + k)
        f.rod(.045, .088, h + .18, cream, x, h / 2 - .08, z); glow(f, j % 2 ? plum : teal, x, h, z, .2, .125, .2, .19 * j)
      })
    } },
    // Driftwood seat under a bamboo shelter, bus pictogram on a round sign
    { r: 1.9, n: 1, solid: 2, draw (f) { f.shade(1.62, 0, 0, .89)
      for (const x of [-1.18, 1.18]) {
        f.rod(.08, .107, 2.65, cane, x, 1.19, -.41); f.rod(.16, .2, .68, wood, .73 * x, .19, .07)
        seq(5, j => f.rod(.114, .11, .048, wood, x, .36 + j * .46, -.41))
      }
      for (const z of [-.14, .12, .37]) wire(f, cane, .13, [[-1.12, .57, z], [0, .52, z], [1.13, .61, z]])
      for (const y of [.93, 1.21]) f.rod(.13, .116, 2.5, wood, 0, y, -.33, 0, 0, H + .04)
      seq(9, j => f.rod(.19, .19, 1.68, j % 2 ? cream : teal, (j - 4) * .333, 2.43 - .014 * (j - 4) ** 2, 0, H))
      f.rod(.41, .41, .1, red, 1.16, 1.85, -.28, H); f.soft(.5, .32, .07, .035, cream, 1.16, 1.88, -.2)
      seq(5, j => oval(f, gold, (j - 2) * .41, 1.22 + j * .017, -.2, .042))
      for (const x of [1.03, 1.29]) { oval(f, ink, x, 1.71, -.16, .067); f.rod(.076, .076, .02, teal, x, 1.94, -.16, H) }
    } },
    // Ribbed valves pivot together at the back.
    { r: 1.4, n: 2, solid: 1, move (g, random, i) {
      const c = i ? plum : rose, phase = random() * 6
      const shell = (f, k) => seq(9, j => f.at(0, 0, 0, (j - 4) * .258, 1, () => {
        const l = .92 - .012 * (j - 4) ** 2; oval(f, j % 2 ? c : cream, 0, k * .135, l, .264, .31, l, 0, 12)
      }))
      piece(g, f => {
        f.shade(1.1); f.at(0, .39, -.77, 0, 1, () => shell(f, -1)); oval(f, [0x96c4e8, 0xfff8fe], 0, .42, .22, .29, .29, .29, 0, 18); glow(f, cream, -.12, .59, .42, .068)
      })
      const lid = piece(g, f => shell(f, 1)); lid.position.set(0, .39, -.77)
      return t => { lid.rotation.x = -.44 - .44 * sin(t * (.67 + i * .17) + phase) }
    } },
    // Kelp fronds with little gas floats
    { r: 1.2, n: 9, draw (f, random, i) {
      const h = 3 + random() * 2.93, c = [leaf, teal, [0x40714b, 0xd6da63]][i % 3]
      f.shade(.6); f.rock(.46, .29, .38, iron, 0, 0, 0, { fine: 1 }); wire(f, c, .057, seq(13, j => [.23 * sin(j + i), h * j / 12, .14 * cos(j)]), 24)
      seq(10, j => {
        const k = j % 2 ? 1 : -1, x = .23 * sin(j + 1 + i), y = h * (j + 1) / 12, z = .14 * cos(j + 1)
        oval(f, c, x + k * .28, y + .23, z, .123, .43, .054, -k * (.79 + .14 * random()))
        if (j % 3 === 1) oval(f, gold, x + .065, y, z, .098, .145)
      })
    } },
    // Warm mineral vents
    { r: 1, n: 2, move (g, random, i) {
      const phase = random(), c = i ? plum : teal
      piece(g, f => {
        f.shade(.86); glow(f, c, 0, .14, 0, .69, .13, .69)
        seq(9, (j, a) => f.rock(.23, .22 + random() * .27, .23, iron, .69 * sin(a), 0, .69 * cos(a), { seed: j, fine: 1 }))
      })
      const bubbles = seq(6, j => piece(g, f => {
        f.as('glass', () => oval(f, c, 0, 0, 0, .14)); glow(f, cream, -.055, .071, .09, .032)
      }))
      return t => {
        for (let j = 0; j < 6; j++) {
          const u = (phase + t * .36 + j / 6) % 1
          bubbles[j].position.set(.37 * sin(j * 5 + u * 4), .19 + u * 2.36, .33 * cos(j * 7 + u * 3)); bubbles[j].scale.setScalar((.6 + j * .14) * sin(PI * u))
        }
      }
    } },
    // Salvage from the old mooring
    { r: 1, n: 1, draw (f) { f.shade(.85); f.turn(.27, -.13, 0, .13, 0, .54, .94, () => anchor(f, iron)) } },
    // Three salt-glazed pots
    { r: .94, n: 1, draw (f) { f.shade(.82, 0, 0, .34)
      seq(3, j => f.lathe([[.16, -.08], [.29, .24], [.18, .4 + j * .08], [.22, .46 + j * .08], [.15, .46 + j * .08], [0, .2]], [wood, red, cane][j], (j - 1) * .57, 0, 0))
    } },
    // Tyre nursery
    { r: .81, n: 1, draw (f) { f.shade(.71); hoop(f, ink, .48, .21, 0, .12, 0, true); hoop(f, iron, .44, .023, 0, .32, 0, true)
      seq(6, j => oval(f, leaf, .06 * j - .15, .31, .09 * cos(j), .064, .49, .04, .52 - j * .22))
    } },
    // Bubble coral
    { r: .7, n: 12, draw (f, random, i) { f.shade(.56); f.rock(.49, .25, .46, plum, 0, 0, 0, { fine: 1 })
      seq(9, (j, a) => oval(f, paint[i % 5], .36 * cos(a), .18 + random() * .26, .36 * sin(a), .14 + random() * .1))
      oval(f, cream, 0, .41, 0, .26)
    } },
    // Starfish basking on pebbles
    { r: .6, n: 14, draw (f, random, i) { f.shade(.51); f.rock(.42, .28, .37, i % 2 ? iron : cane, 0, 0, 0, { seed: i, fine: 1, rough: .13 })
      f.star(.24 + .098 * random(), [red, rose, gold][i % 3], 0, .271, .046, -1.37, 0, i)
      for (const x of [-.32, .32]) oval(f, cream, x, .044, .26, .11, .09)
    } },
    // Angler fish lanterns
    { r: .5, n: 5, draw (f, random, i) {
      const h = 2.29 + random() * .48, c = paint[i]; f.shade(.32); f.rod(.057, .09, h + .13, iron, 0, h / 2 - .065, 0); f.rod(.12, .23, .43, ink, 0, .12, 0)
      oval(f, c, -.06, h, 0, .247, .21, .154); f.cone(.145, .19, c, -.34, h, 0, 0, 0, -H)
      for (const z of [-.127, .127]) oval(f, ink, .041, h + .041, z, .049)
      wire(f, iron, .024, [[0, h + .15, 0], [.13, h + .43, 0], [.33, h + .33, 0], [.33, h + .14, 0]]); glow(f, light, .33, h + .05, 0, .124)
    } },
    // Clumps of sea flowers
    { r: .5, n: 26, draw (f, random, i) { f.shade(.38)
      seq(3, (j, a) => {
        const h = .21 + random() * .33, x = .19 * cos(a), z = .19 * sin(a)
        f.add(new THREE.CylinderGeometry(.021, .033, h + .1, 5, 1, true), leaf, x, h / 2 - .05, z); f.rod(.12, .038, .142, paint[i % 5], x, h, z)
        oval(f, light, x, h + .074, z, .065)
      })
    } },
    // Corked chart bottle
    { r: .48, n: 1, draw (f) {
      f.shade(.38); f.turn(-.11, .15, 0, 0, 0, -1.21, 1, () => {
        f.as('glass', () => f.lathe([[0, -.24], [.16, -.23], [.16, .21], [.072, .3], [.083, .44]], teal, 0, 0, 0))
        f.rod(.092, .092, .34, cream, 0, 0, 0); f.rod(.097, .097, .05, red, 0, 0, 0); f.rod(.07, .06, .12, cane, 0, .46, 0)
      })
    } },
    // Abandoned sardine tins
    { r: .32, n: 4, draw (f, random, i) { f.shade(.23); f.rod(.16, .16, .38, iron, 0, .14, 0); f.rod(.164, .164, .19 + .1 * random(), paint[i], 0, .14, 0)
      f.rod(.14, .14, .01, ink, 0, .336, 0); f.rod(.145, .145, .018, iron, 0, .44, -.08, -.86)
    } }
  ]
  return { THINGS }
})()
