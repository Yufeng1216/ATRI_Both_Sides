/* global THREE, Shapes */
'use strict'
window.WarsFar = (() => {
  const P = Math.PI, H = P / 2, sides = [-1, 1], { sin, cos } = Math
  const forest = (x, z) => z < -13, ice = x => x > 15, canyon = x => x < -15, dunes = (x, z) => z > 13
  const lava = (x, z, far) => far > 30
  const iron = [0x303043, 0x687080], tin = [0x687889, 0xcad4d6], pearl = [0xada99e, 0xfff2ce], ink = [0x171326, 0x383548]
  const rust = [0x743734, 0xd37a43], gold = [0xbe632e, 0xffca60], fire = [0xff3325, 0xffbf43], red = [0xc41532, 0xff5731]
  const snow = [0x99beda, 0xffffff], blue = [0x287493, 0x96faff], reef = [0x245858, 0x69bea9], moss = [0x466546, 0xb1cd61]
  const clay = [0x984a40, 0xe69a60], sand = [0xd58550, 0xffda91], bone = [0xb88662, 0xffebba], wood = [0x472b34, 0x996040]
  const repeat = (n, fn) => { for (let j = 0; j < n; j++) fn(j, j * 2 * P / n) }
  const radial = (f, n, fn) => repeat(n, (j, a) => f.at(0, 0, 0, a, 1, () => fn(j)))
  const light = (f, fn) => f.as('glow', fn)
  // Turned pieces, stamped panels and rivets at miniature scale
  function disc (f, c, x, y, z, r, h, top = r, rx = 0, rz = 0, n = 10) {
    f.add(new THREE.CylinderGeometry(top, r, h, n), c, x, y, z, rx, 0, rz, { edged: n < 9 })
  }
  function oval (f, c, x, y, z, w, h, d, a = 0, n = 8) {
    f.add(new THREE.SphereGeometry(1, n, n / 2), c, x, y, z, 0, 0, a, { scale: [w, h, d] })
  }
  function slab (f, c, x, y, z, w, h, d, a = 0, b = 0, tilt = 0) {
    w /= 2; h /= 2; f.plate([[-w, -h], [w, -h], [w, h], [-w, h]], d, c, x, y, z, a, b, tilt, Math.min(.035, h / 4, w / 4))
  }
  const pin = (f, c, x, y, z, r, d) => disc(f, c, x, y, z, r, d, r, H)
  function mast (f, x, y, z, h) {
    disc(f, iron, x, y + h / 2, z, .064, h, .018); repeat(3, j => disc(f, tin, x, y + h * (.1 + j * .18), z, .105 - j * .018, .07))
    light(f, () => f.ball(.069, red, x, y + h, z))
  }
  // Radial impeller behind a stepped guard
  function fan (f, x, y, z, r, rim) {
    f.at(x, y, z, 0, r, () => {
      pin(f, rim, 0, 0, 0, 1, .26)
      pin(f, ink, 0, 0, .14, .85, .08)
      repeat(8, (i, a) => slab(f, iron, .51 * sin(a), .51 * cos(a), .2, .14, .51, .052, 0, 0, .48 - a))
      pin(f, gold, 0, 0, .25, .29, .18)
    })
  }
  // Louvred access cover with a top hinge
  function vent (f, x, y, z, w, h, c) {
    f.box(w, h, .09, ink, x, y, z)
    repeat(4, j => f.box(w * .86, h * .12, .1, c, x, y + (j - 1.5) * h * .23, z + .075, -.28))
  }
  // Weathered hauler with a boiler, service ladder and roof lookout
  function boiler (f) {
    f.at(0, 0, 0, P, () => {
      slab(f, wood, 0, 2.24, 2.48, 2.84, 2.84, .12)
      slab(f, clay, -.35, 2.42, 2.59, 1.89, 2.32, .12)
      fan(f, -.34, 2.72, 2.72, .77, rust)
      vent(f, -.34, 1.57, 2.69, 1.5, .43, tin)
      for (const x of [.79, 1.32]) f.tube([[x, .96, 2.52], [x, 1.12, 2.81], [x, 3.92, 2.81], [x, 4.11, 2.51], [x, 3.95, 2.2]], .054, tin)
      repeat(10, i => f.box(.54, .058, .085, gold, 1.055, 1.23 + i * .28, 2.81))
      for (const s of sides) {
        f.box(.77, .25, .17, iron, s * 1.39, .93, 2.65)
        light(f, () => pin(f, red, s * 1.4, .93, 2.76, .092, .08))
      }
    })
    for (const s of sides) {
      f.at(s * 1.78, 2.53, 0, s * H, () => f.turn(0, 0, 0, .184, 0, 0, 1, () => {
        f.box(4.83, .14, .21, wood, 0, -.94, .083)
        f.box(4.87, .09, .2, gold, 0, .96, .08)
        vent(f, -s * 1.54, -.08, .135, 1.08, .83, rust)
        slab(f, rust, s * .06, -.04, .15, 1.4, 1.23, .09)
        pin(f, wood, 0, .02, .24, .46, .11)
        pin(f, gold, 0, .02, .31, .34, .06)
        pin(f, iron, 0, .02, .36, .21, .06)
        for (const k of sides) {
          f.box(.1, .98, .13, tin, k * .58, -.04, .24)
          f.box(.46, .19, .09, sand, s * 1.55, k * .19, .14, 0, 0, -.3)
          f.box(4.74, .055, .08, rust, 0, -1.05 + k * .07, .1)
        }
      }))
      const height = s < 0 ? .86 : .55
      disc(f, wood, s * 1.27, 3.92 + height / 2, -1.53, .23, height, .19)
      disc(f, iron, s * 1.27, 3.92 + height, -1.53, .25, .14)
      disc(f, ink, s * 1.27, 4 + height, -1.53, .17, .03)
      fan(f, s * 1.32, 2.56, 2.47, .31, wood)
    }
    slab(f, wood, 0, 4.12, 1.59, 2.64, .39, 1.26)
    slab(f, ink, 0, 4.42, 1.59, 2.32, .25, 1.13)
    light(f, () => repeat(4, j => f.box(.46, .14, .045, fire, (j - 1.5) * .54, 4.43, 2.16)))
    slab(f, clay, 0, 4.6, 1.59, 2.76, .13, 1.43)
    mast(f, -.89, 4.67, 1.39, .89)
  }
  // Pressure ribs and observation ports follow the ellipsoid
  function observatory (f) {
    f.at(0, -.12, -.74, 0, [3.47, 3.32, 2.56], () => {
      for (const y of [.16, .55, .83]) {
        const r = Math.sqrt(1 - y * y)
        disc(f, y === .55 ? reef : tin, 0, y, 0, r + .023, .047, r + .023 - .047 * y / r, 0, 0, 40)
      }
      radial(f, 12, j => {
        if (j < 2 || j > 10) return
        f.tube(Array.from({ length: 9 }, (_, k) => [0, sin(k * .17), cos(k * .17)]), .022, tin)
      })
      repeat(8, j => f.at(0, 0, 0, (j + 2.5) * P / 6, () => f.turn(0, .36, .92, -.37, 0, 0, 1, () => {
        pin(f, iron, 0, 0, 0, .153, .09)
        pin(f, snow, 0, 0, .047, .125, .024)
        light(f, () => pin(f, j % 3 ? gold : blue, 0, 0, .064, .099, .019))
        f.box(.205, .015, .014, iron, 0, 0, .076)
      })))
    })
    disc(f, reef, 0, 3.15, -.74, .82, .15, .71)
    disc(f, iron, 0, 3.34, -.74, .61, .24)
    f.at(0, 3.34, -.74, () => light(f, () => radial(f, 10, () => f.box(.26, .11, .055, blue, 0, 0, .61))))
    disc(f, snow, 0, 3.54, -.74, .77, .17, .53)
    vent(f, 0, 2.19, 1.94, 1.52, .44, reef)
    for (const s of sides) {
      slab(f, reef, s * .47, 1, 2.025, .66, .51, .08)
      pin(f, iron, s * .31, 1, 2.11, .15, .09)
      light(f, () => pin(f, gold, s * .31, 1, 2.17, .09, .045))
    }
  }
  // Armoured freighter and swamp scout
  function walker (four) {
    return f => {
      const h = four ? 3.9 : 2.6, z = four ? 2.18 : .35; f.shade(four ? 2.6 : 1.45); for (const s of sides) for (const k of four ? sides : [0]) {
        const x = s * (four ? 1 : .61), u = k * 1.12, bend = k === 1 && s > 0 ? .82 : four ? .16 : -.58; f.at(x, 0, u, 0, 1, () => {
          disc(f, iron, 0, .1, 0, .52, .41, .42); disc(f, tin, 0, .36, 0, .42, .2, .29); for (const j of [0, 1]) {
            const l = (h - .4) / 2; slab(f, tin, 0, .4 + (j + .5) * l, bend / 2, .39, Math.hypot(l, bend), .42, (1 - j * 2) * Math.atan2(bend, l))
            disc(f, iron, 0, .4 + j * l, j * bend, .34, .54, .34, 0, H); disc(f, pearl, 0, .4 + j * l, j * bend, .19, .58, .19, 0, H)
          }
          f.tube([[0, .4, -.26], [0, h / 2 + .2, bend - .31], [0, h, -.25]], .054, iron)
        })
      }
      f.soft(2.18, four ? 1.82 : .65, four ? 3.46 : 1.16, .24, iron, 0, h + .34, 0); if (four) for (const s of sides) repeat(5, j => {
        slab(f, tin, s * 1.1, h + .45, (j - 2) * .63, .1, 1.26, .55); disc(f, iron, s * 1.18, h + .86, (j - 2) * .63, .085, .075, .085, 0, H)
      }); f.soft(1.62, 1.3, 1.46, .22, tin, 0, h + 1, z, .13); slab(f, ink, 0, h + 1.14, z + .74, 1.36, .27, .08); for (const s of sides) {
        light(f, () => slab(f, four ? red : blue, s * .35, h + 1.15, z + .79, .52, .083, .04)); pin(f, iron, s * .49, h + .59, z + .87, .105, .79)
        pin(f, ink, s * .49, h + .59, z + 1.25, .135, .16)
      }
      if (!four) for (const s of sides) {
        disc(f, iron, s * .84, h + 1, z, .29, .15, .29, 0, H); repeat(4, j => slab(f, pearl, s * .93, h + .88 + j * .08, z, .04, .031, .3))
      }
      if (four) {
        f.at(0, h + .35, -1.73, P, () => {
          slab(f, tin, 0, 0, 0, 1.67, 1.37, .13)
          fan(f, 0, .17, .11, .49, iron)
          vent(f, 0, -.46, .11, 1.27, .28, rust)
        })
        for (const s of sides) f.at(s * 1.15, h, 0, s * H, () => {
          vent(f, 0, .46, .04, .49, .97, iron)
          for (const k of sides) {
            slab(f, k < 0 ? rust : pearl, k * .63, .29, .04, .43, .69, .08)
            pin(f, iron, k * 1.26, .29, .05, .21, .12)
            light(f, () => pin(f, blue, k * 1.26, .29, .13, .104, .05))
          }
          f.box(2.86, .11, .14, iron, 0, -.2, .03)
          fan(f, -s * z, 1, -.34, .41, tin)
        })
      }
      mast(f, -.54, h + 1.54, z - .32, .72)
    }
  }
  const THINGS = [
    // Broken stern rising from a bank of ochre sand
    { r: 4.6, n: 1, solid: 5, where: dunes, draw: f => {
      f.shade(3.9); f.turn(0, 3.3, .8, -.94, 0, -.08, 1, () => {
        f.plate([[-3.72, 0], [-2.8, -1], [2.8, -1], [3.72, 0], [1, 1.24], [-1, 1.24]], 1.04, tin)
        // Short hull sections keep the buried end from bending the exposed armour
        repeat(8, j => {
          const a = .46 - j * .9325, b = a - .9325, w = (8 - j) * .45375, v = Math.max(.005, w - .45375)
          f.plate([[-w, a], [-v, b], [v, b], [w, a]], 1.65, iron, 0, 0, 0, H, 0, 0, 0)
        })
        // Sloping gunwales, service bays and underside keel
        for (const s of sides) {
          f.at(s * 1.964, 0, -3, s * (P - 1.118), () => {
            f.box(5.25, 1.36, .095, tin, 0, 0, 0)
            for (const k of sides) f.box(5.32, .1, .14, rust, 0, k * .68, .035)
            repeat(5, i => {
              const x = (i - 2) * 1.02
              if (i % 2) vent(f, x, 0, .084, .91, 1, iron)
              else {
                slab(f, pearl, x, 0, .08, .88, 1.12, .08)
                fan(f, x, 0, .16, .37, iron)
              }
            })
          })
          repeat(5, j => {
            const w = 2.47 - j * .46
            const z = -1.13 - j * .96, x = s * (w / 2 + .16)
            f.box(w, .09, .86, j === 1 ? rust : tin, x, -.85, z)
            f.box(w * .79, .08, .39, iron, x, -.928, z)
            repeat(3, t => f.box(w * .16, .063, .27, j === 1 ? gold : pearl, x + (t - 1) * w * .241, -.983, z))
          })
        }
        f.box(.308, .22, 5.27, ink, 0, -.87, -3.11)
        repeat(6, j => f.box(.14, .07, .48, gold, 0, -.99, -1.08 - j * .74))
        for (const s of sides) repeat(6, j => {
          const w = 2.84 - j * .43
          slab(f, j === (s > 0 ? 1 : 3) ? ink : j % 2 ? tin : pearl, s * w / 2, .85, -.96 - j * .88, w - .08, .1, .75)
          const z = -.96 - j * .88
          if (j < 4) f.at(s * (w - .61), .94, z, () => {
            f.box(.68, .075, .54, iron, 0, 0, 0)
            repeat(4, t => f.box(.076, .067, .39, j === 1 ? gold : tin, (t - 1.5) * .149, .063, 0, 0, -.19))
          })
          if (j < 3) {
            f.box(.23, .067, .68, rust, s * .69, .96, z)
            pin(f, tin, s * .25, 1.014, z, .095, .892)
          } else if (j > 3) slab(f, iron, s * .28, .94, z, .45, .13, .12)
        })
        f.at(0, 1, -3.59, () => {
          disc(f, rust, 0, 0, 0, .53, .19, .44)
          disc(f, tin, 0, .13, 0, .37, .11)
          f.box(.43, .095, .1, iron, 0, .22, 0)
        })
        for (const x of [-2.3, 0, 2.3]) {
          f.lathe([[.72, 0], [.76, .19], [.64, .25], [.59, .57], [.48, .57], [.4, .19], [0, .17]], iron, x, 0, .48, H); pin(f, ink, x, 0, .72, .46, .06)
          pin(f, rust, x, 0, .77, .29, .08)
          pin(f, iron, x, 0, .84, .21, .1)
          repeat(8, (j, a) => f.box(.074, .092, .32, tin, x + .601 * cos(a), .601 * sin(a), .87, 0, 0, a))
          repeat(10, (j, a) => pin(f, tin, x + .68 * cos(a), .68 * sin(a), .72, .046, .07))
        }
        for (const s of sides) for (const y of [-.43, .43]) {
          pin(f, tin, s * 1.14, y, .64, .32, .39); pin(f, ink, s * 1.14, y, .85, .24, .06)
        }
      }); repeat(7, j => f.rock(.81, .45, .72, sand, j - 3, 0, -1.35 + sin(j) * .43, { seed: j, fine: 1 })) } },
    // Rusted caravan with shoes around each track
    { r: 4, n: 1, solid: 4, where: dunes, draw: f => {
      boiler(f)
      f.shade(3.2); f.plate([[-1.42, .72], [1.42, .72], [1.94, 3.52], [1.66, 3.93], [-1.66, 3.93], [-1.94, 3.52]], 4.85, rust); for (const s of sides) {
        f.soft(.86, 1.19, 5.24, .42, ink, s * 1.42, .5, 0); repeat(8, j => {
          const z = j * .62 - 2.17; disc(f, rust, s * 1.86, .49, z, .29, .14, .29, 0, H); disc(f, iron, s * 1.95, .49, z, .14, .1, .14, 0, H)
          slab(f, j % 3 ? clay : wood, s * 1.77, 2.53, z, .18, 1.83, .52, 0, 0, -s * .18); slab(f, wood, s * 1.85, 3.26, z, .2, .24, .46)
        }); repeat(5, j => slab(f, iron, s * 1.42, j * .19 + .11, 2.61, .76, .085, .11))
      }
      slab(f, wood, 0, 1.49, 2.46, 2, 1.59, .08); repeat(6, j => slab(f, rust, 0, .89 + j * .24, 2.54, 1.84, .14, .08)); slab(f, ink, 0, 3.31, 2.46, 3.41, .45, .11)
      light(f, () => repeat(9, j => slab(f, fire, (j - 4) * .36, 3.32, 2.54, .26, .21, .03))); repeat(5, j => slab(f, wood, 0, 3.945, j * .56 - 1.7, 1.84, .05, .23)) } },
    // Glacier shelter and a zigzag parapet
    { r: 4, n: 1, solid: 3, where: ice, draw: f => {
      f.shade(3.4); oval(f, snow, 0, -.12, -.74, 3.47, 3.32, 2.56, 0, 20); for (const [w, c, z] of [[2.12, tin, 1.1], [1.86, ink, 1.38], [1.69, iron, 1.47]]) {
        f.plate([[-w, -.15], [-w, 1.88], [-w + .56, 2.49], [w - .56, 2.49], [w, 1.88], [w, -.15]], .84, c, 0, 0, z)
      }
      for (const s of sides) {
        repeat(6, j => slab(f, tin, s * .82, .17 + j * .34, 1.93, 1.49, .26, .07))
        for (const x of [2.14, 2.39]) f.tube([[s * x, -.14, 1.31], [s * x, 1.86, 1.23], [s * 1.56, 2.65, -.23]], .094, iron); repeat(5, j => {
          const z = j * .55 + .63, x = s * (2.81 - j * .2); slab(f, tin, x, .35, z, .54, 1.01, .56, 0, -s * .34); oval(f, snow, x, .89, z, .43, .21, .41)
        }); light(f, () => pin(f, gold, s * 1.36, 2.06, 1.95, .104, .14))
      }
      observatory(f)
      mast(f, -.92, 2.89, -.72, 1.8); pin(f, reef, -.92, 4.25, -.72, .32, .12) } },
    // Stairway to the rain shrine
    { r: 4, n: 1, solid: 5, where: forest, draw: f => {
      const stone = [0x4b5754, 0xa8aa81]; f.shade(3.4); repeat(5, j => {
        const w = 5.23 - j * .74, y = .3 + j * .72; slab(f, stone, 0, y, -.14, w, .77, w); slab(f, reef, 0, y + .32, -.14, w + .15, .12, w + .15)
        radial(f, 4, k => oval(f, moss, sin(k + j) * w * .28, y + .4, w / 2 - .09, .42, .15, .31))
      }); repeat(14, j => slab(f, stone, 0, .05 + j * .25, 3.45 - j * .194, 1.39, .32, .43)); for (const s of sides) {
        slab(f, stone, s * .83, 4.07, -.12, .45, 1.42, 1.39); repeat(5, j => slab(f, bone, s * .83, 3.63 + j * .21, .62, .26, .09, .08))
        f.tube([[s * 1.12, 4.91, .41], [s * .93, 4.24, .81], [s * 1.24, 3.51, 1], [s * 1.26, 2.7, 1.53]], .091, moss, .02)
      }
      slab(f, stone, 0, 4.87, -.13, 2.6, .32, 1.94); disc(f, gold, 0, 5.24, -.13, .48, .54, .12, 0, 0, 6) } },
    // The split keep and its molten spillways
    { r: 3.6, n: 1, solid: 8, where: lava, draw: f => {
      f.shade(3.1); disc(f, ink, 0, .64, 0, 2.73, 1.58, 1.97, 0, 0, 8); radial(f, 12, j => {
        const h = 1.26 + .47 * sin(j * 4); disc(f, iron, 0, h / 2 - .12, 2.32, .58, h + .24, .46, 0, 0, 6); if (!(j % 3)) light(f, () => {
          f.tube([[0, 1.44, 1.63], [0, h + .09, 2.47], [0, .24, 2.96], [0, 0, 3.32]], .14, fire, .21); oval(f, red, 0, .035, 3.07, .41, .053, .42)
        })
      }); disc(f, ink, 0, 2.76, 0, 1.98, 3.17, 1.13, 0, 0, 8); for (const s of sides) {
        f.plate([[s * .42, 4], [s * 1.7, 2], [s * 1.29, 7.97], [s * .86, 7.34]], 1.29, iron); for (const k of sides) {
          f.plate([[s * .79, 4.12], [s * 1.24, 7.51], [s * 1.28, 4.12]], .1, ink, 0, 0, k * .69)
          light(f, () => repeat(6, j => slab(f, red, s * 1.09, 4.44 + j * .39, k * .76, .16, .24, .04)))
        }
      }
      // Furnace galleries and the two opposing gatehouses
      for (const y of [1.52, 2.89, 4.26]) {
        const r = 2.08 - (y - 1.18) * .268
        disc(f, iron, 0, y, 0, r, .17, r - .05, 0, 0, 8)
        light(f, () => disc(f, fire, 0, y - .12, 0, r - .024, .072, r - .04, 0, 0, 8))
      }
      for (const s of sides) {
        f.at(0, 0, 0, s * H, () => {
          f.turn(0, 5.26, 1.476, -.069, 0, 0, 1, () => {
            slab(f, ink, 0, 0, 0, 1.04, 4.45, .11)
            for (const k of [-1, 0, 1]) {
              const tall = k ? 2.48 : 3.86
              light(f, () => f.box(.107, tall, .055, k ? red : fire, k * .31, 0, .09))
            }
            repeat(4, j => f.box(1.18, .105, .24, iron, 0, j * .68 - 1.94, .091))
          })
        })
        f.at(0, 0, 0, s > 0 ? 0 : P, () => {
          f.plate([[-.68, 1.66], [-.56, 3.28], [0, 3.71], [.56, 3.28], [.68, 1.66]], .24, ink, 0, 0, 2.42, -.26)
          for (const k of sides) {
            slab(f, iron, k * .33, 2.34, 1.99, .47, 1.31, .16, -.26)
            light(f, () => f.box(.08, 1.1, .06, fire, k * .16, 2.34, 2.12, -.26))
          }
          pin(f, rust, 0, 3.24, 1.8, .35, .22)
          light(f, () => pin(f, fire, 0, 3.24, 1.93, .22, .07))
          pin(f, ink, 0, 3.24, 1.98, .11, .04)
        })
      }
      radial(f, 8, () => {
        slab(f, iron, 0, 2.43, 1.51, .23, 2.52, .36, -.26); light(f, () => slab(f, red, 0, 3.84, 1.18, .55, .12, .08))
      }) } },
    // Ice freight walker
    { r: 3.6, n: 1, solid: 5, where: ice, draw: walker(true) },
    // A fossil with a fan of hooked ribs
    { r: 3.5, n: 1, where: dunes, draw: f => {
      f.shade(2.8, 0, 0, 1.18); repeat(12, j => {
        const x = j * .43 - 2.7, z = .31 * sin(x * 1.5), h = .49 + j * .087; disc(f, bone, x, .22, z, .13 + h * .11, .39, .14 + h * .13, 0, H)
        disc(f, pearl, x, .43, z, .12, .44, .013, 0, .41)
        for (const s of sides) f.tube([[x, .21, z], [x, .39, z + s * h * .68], [x - .09, h, z + s * h * .65], [x - .23, h * 1.28, z + s * .23]], .11, bone, .012)
      }); oval(f, bone, 2.55, .38, 0, .76, .6, .73, 0, 12); for (const s of sides) {
        oval(f, ink, 2.79, .6, s * .61, .24, .18, .12); repeat(4, j => disc(f, pearl, 3.13 - j * .14, .24, s * .41, .01, .44, .09))
      } } },
    // Eroded sandstone bridges with a keystone
    { r: 3.4, n: 2, where: canyon, draw: (f, random, i) => {
      const c = i ? rust : clay; for (const s of sides) {
        f.shade(1.04, s * 2.08); repeat(8, j => {
          const w = .93 - .22 * sin(j * .51) + .08 * random(), x = s * (2.1 - Math.max(0, j - 4) * .26); disc(f, j % 3 ? c : sand, x, .22 + j * .64, 0, w, .84, w * .94, 0, 0, 7)
          oval(f, j % 2 ? c : clay, x + random() * .31, .46 + j * .64, w * .72, .32, .23, .24)
        }); repeat(4, j => f.rock(.37, .36, .29, c, s * (1.5 + j * .34), .08, .94, { fine: 1, seed: j }))
      }
      repeat(7, j => f.rock(.71, .68, .91, j === 3 ? sand : c, (j - 3) * .62, 5.29 - .077 * (j - 3) ** 2, 0, { fine: 1, seed: i + j, rough: .13 })) } },
    // Suspended racing skiff and twin turbines
    { r: 3, n: 1, solid: 1.5, where: canyon, draw: f => {
      f.shade(2.23); oval(f, rust, 0, .69, -1.47, .73, .45, 1.14, 0, 14); oval(f, ink, 0, 1, -1.59, .52, .22, .67)
      f.as('glass', () => oval(f, blue, 0, 1.13, -1.42, .54, .38, .68, 0, 12)); for (const s of sides) {
        const x = s * 1.24; for (const y of [.72, .94]) f.tube([[s * .55, y, -1.52], [s * .96, y - .18, -.97], [x, y, -.37]], .046, iron)
        disc(f, gold, x, .93, .79, .36, 2.51, .62, H, 0, 18); for (const z of [-.33, .1, 1.46, 1.93]) pin(f, tin, x, .93, z, .47 + z * .11, .14)
        pin(f, ink, x, .93, 2.06, .52, .12); repeat(9, (j, a) => oval(f, tin, x + .29 * sin(a), .93 + .29 * cos(a), 2.13, .062, .19, .04, -a + .57))
        pin(f, rust, x, .93, 2.16, .16, .2); light(f, () => pin(f, blue, x, .93, -.5, .31, .11))
      }
      light(f, () => f.tube([[-1, .92, .9], [-.29, 1.08, .9], [.18, .83, .9], [1, .92, .9]], .048, blue)) } },
    // Smelter with two hinged ladles
    { r: 3, n: 1, solid: 2, where: lava, draw: f => {
      f.shade(2.41); disc(f, iron, 0, 1.21, 0, 1.69, .36, 1.77, 0, 0, 8); radial(f, 8, j => {
        disc(f, rust, 0, .51, 1.35, .21, 1.34, .13); disc(f, gold, 0, 1.73, 1.57, .048, .75); disc(f, tin, 0, 2.07, 1.46, .038, 1.24, .038, 0, H)
        slab(f, j % 2 ? gold : ink, 0, 1.24, 1.67, .61, .21, .09)
      }); disc(f, rust, 0, 2, 0, .87, 1.42, .51); for (const s of sides) {
        pin(f, iron, s * .65, 2.5, 0, .3, .61); disc(f, gold, s * 1.5, 2.78, 0, .16, 1.89, .13, 0, -s * 1.25); pin(f, rust, s * 2.37, 3.06, 0, .24, .48)
        for (const z of [-.17, .17]) disc(f, tin, s * 2.38, 2.11, z, .043, 1.94); disc(f, iron, s * 2.38, .94, 0, .31, .61, .49)
        light(f, () => disc(f, fire, s * 2.38, 1.26, 0, .42, .07))
      } } },
    // Reed pond and earthen cottage
    { r: 2.6, n: 1, solid: 2.6, where: forest, draw: f => {
      f.shade(2.1); f.lathe([[1.61, -.19], [1.54, 1.31], [1.29, 2.08], [.72, 2.59], [0, 2.68]], clay, -.32, 0, -.45); oval(f, reef, .45, .013, 1.58, 1.39, .045, .71, 0, 16)
      oval(f, wood, -.94, .56, .99, .53, 1.08, .19); repeat(5, j => slab(f, rust, -1.27 + j * .16, .61, 1.17, .11, 1.21 - .09 * Math.abs(j - 2), .06))
      pin(f, wood, .3, 1.34, .93, .43, .32); light(f, () => pin(f, gold, .3, 1.34, 1.11, .32, .04)); slab(f, wood, .3, 1.34, 1.16, .047, .72, .04)
      f.at(-.32, 0, -.45, 0, 1, () => radial(f, 12, j => oval(f, moss, 0, 2.53 + sin(j) * .07, .57, .49, .17, .57))); repeat(9, j => {
        const x = 1.23 + .64 * sin(j * 4), z = 1.43 + .31 * cos(j * 4); disc(f, moss, x, .26, z, .026, .69, .018); oval(f, wood, x, .61, z, .055, .16, .055)
      }); repeat(4, j => oval(f, moss, -.41 + j * .38, .073, 1.7 + .21 * sin(j * 4), .15, .018, .13)) } },
    // Polar gun with a ribbed cooling jacket
    { r: 2.4, n: 1, solid: 3, where: ice, draw: f => {
      f.shade(1.98); disc(f, tin, 0, .53, 0, 1.81, 1.34, 1.34, 0, 0, 20); f.dome(1.32, snow, 0, 1.31, 0); f.rod(1.39, 1.39, .22, iron, 0, 1.25, 0); radial(f, 14, j => {
        slab(f, snow, 0, .57, 1.58, .44, .88, .13, -.34); pin(f, j % 3 ? iron : gold, 0, .75, 1.61, .076, .11)
      }); pin(f, iron, 0, 1.93, 1.38, .21, 1.77); repeat(7, j => pin(f, tin, 0, 1.93, 1.22 + j * .14, .35 - j * .016, .073))
      for (const s of sides) {
        f.at(0, 0, 0, s * H, () => {
          pin(f, iron, 0, 1.83, 1.16, .42, .29)
          pin(f, reef, 0, 1.83, 1.33, .31, .09)
          pin(f, tin, 0, 1.83, 1.4, .19, .07)
          repeat(3, i => f.box(.19, .038, .054, ink, 0, 1.75 + i * .08, 1.446))
        })
        f.box(.106, .14, .87, reef, s * .31, 1.93, 1.62)
      }
      pin(f, iron, 0, 1.93, 2.212, .284, .116)
      pin(f, gold, 0, 1.93, 2.27, .223, .044)
      light(f, () => pin(f, blue, 0, 1.93, 2.29, .139, .061)); mast(f, -.57, 2.42, -.27, .71) } },
    // Sand trap with independently swaying feelers
    { r: 2.4, n: 1, where: dunes, move: g => {
      g.add(Shapes.form(f => {
        f.shade(2.08); f.lathe([[2.24, -.1], [1.83, .36], [1.51, .43], [1.37, .29], [1.21, .1]], sand, 0, 0, 0); disc(f, ink, 0, .03, 0, 1.54, .14, 1.54, 0, 0, 32)
        radial(f, 24, j => disc(f, bone, 0, .33, 1.22, .113, j % 2 ? .54 : .81, .008, -1.22, 0, 7))
      })); const arms = []; repeat(5, (j, a) => {
        const arm = Shapes.form(f => {
          f.tube([[0, 0, 0], [.23, .54, 0], [.07, 1.08, .24], [-.25, 1.38, .15], [-.3, 1.52, 0]], .12, rust, .014)
          repeat(3, k => oval(f, sand, .22, .41 + k * .116, .124 + k * .025, .047, .049, .04))
        }); arm.position.set(.61 * sin(a), .08, .61 * cos(a)); arm.rotation.y = a; arm.scale.setScalar(.74 + .26 * cos(j * 4)); arms.push(arm); g.add(arm)
      }); return t => { for (let j = 0; j < 5; j++) arms[j].rotation.z = .37 * sin(t * 1.6 + j * 4) } } },
    // A broken glider under fresh powder
    { r: 2.2, n: 1, solid: 1, where: ice, draw: f => {
      f.shade(1.83); f.turn(0, .36, 0, .29, 0, .24, 1, () => {
        disc(f, pearl, 0, 0, 0, .47, 3.74, .07, H); oval(f, iron, 0, .28, -.41, .35, .29, .64); f.as('glass', () => oval(f, blue, 0, .34, -.41, .37, .32, .61))
        for (const s of sides) {
          f.plate([[0, -1.21], [s * 1.86, -.81], [s * 1.72, -.12], [0, .95]], .09, pearl, 0, 0, 0, H); slab(f, red, s * 1.34, .075, -.42, .18, .04, .81)
          pin(f, tin, s * .66, .17, -.73, .23, 1.3); pin(f, ink, s * .66, .17, -1.4, .18, .08); repeat(5, j => pin(f, iron, s * .66, .17, -.52 - j * .12, .248, .048))
          repeat(5, j => pin(f, rust, s * (.53 + j * .24), .01, -.92, .038, .33))
        }
      }); repeat(9, j => oval(f, snow, 1.49 * cos(j * .69), .01, 1.38 * sin(j * .69), .62, .27 + .2 * sin(j), .61)) } },
    // Paired awnings with pots of spice
    { r: 2, n: 1, solid: 2, where: canyon, draw: f => {
      f.shade(1.67); for (const s of sides) f.at(s * .79, 0, 0, -s * .12, .9, () => {
        for (const k of sides) {
          disc(f, wood, k * .77, .98, 0, .056, 2.23); slab(f, s > 0 ? rust : reef, k * .41, 2.12, 0, .84, .09, 1.94, 0, 0)
          f.plate([[0, 0], [k * .91, 0], [0, .45]], 1.98, s > 0 ? clay : reef, 0, 2.16, 0)
        }
        slab(f, wood, 0, 1, -.87, 1.49, 2, .076); slab(f, clay, 0, .33, .64, 1.56, .78, .61); repeat(6, j => {
          const x = (j - 2.5) * .28; oval(f, j % 2 ? bone : gold, x, 2.1, 1, .147, .22, .067); disc(f, wood, x, .84, .65, .081, .26, .132)
          oval(f, [moss, gold, red][j % 3], x, .97, .65, .12, .091, .12)
        })
      }) } },
    // Marsh scout
    { r: 2, n: 1, solid: 4, where: forest, draw: walker(false) },
    // High crowns, shelf fungi and trailing lichen
    { r: 2, n: 5, solid: 8, where: forest, draw: (f, random, i) => {
      const h = 6.38 + random() * 1.47, c = i % 2 ? reef : [0x194c49, 0x78ae65]; f.shade(1.67); disc(f, wood, 0, h / 2 - .09, 0, .83, h + .18, .42, 0, 0, 12); radial(f, 6, j => {
        disc(f, wood, 0, .52, .96, .32, 2.07, .14, -.79, 0, 7); disc(f, wood, 0, h - 1.03, .61, .25, 2.28, .13, .55, 0, 7)
        f.rock(.93, .84, .79, c, 0, h - .12 + random() * .53, .87, { seed: i + j, fine: 1, rough: .14 }); for (const k of sides) {
          const l = .82 + random() * 1.74; disc(f, j % 2 ? moss : c, k * .21, h - l / 2, 1.31, .009, l, .082, .074 * k, 0, 5)
        }
      }); f.rock(1.26, 1.08, 1.26, c, 0, h, 0, { seed: i, rough: .15 }); repeat(7, j => f.at(0, .66 + j * .5, 0, j * .84, 1, () => {
        oval(f, bone, 0, 0, .74, .36, .094, .39); oval(f, rust, 0, .064, .74, .34, .104, .37)
      })) } },
    // Listening dishes
    { r: 2, n: 2, solid: 3, move: (g, random, i) => {
      const h = 1.8 + random() * .6, c = i ? rust : reef; g.add(Shapes.form(f => {
        f.shade(1.32); disc(f, iron, 0, .15, 0, 1.15, .55, .84); disc(f, tin, 0, h / 2, 0, .48, h, .24); radial(f, 8, () => disc(f, c, 0, .62, .56, .092, 1.31, .06, -.53))
      })); const dish = Shapes.form(f => f.turn(0, 0, 0, .91, 0, 0, 1, () => {
        f.lathe([[0, -.21], [.67, -.06], [1.38, .37], [1.35, .45], [.66, .04], [0, -.09]], pearl, 0, 0, 0); radial(f, 12, j => {
          disc(f, tin, 0, .09, .74, .038, 1.46, .024, 1.19); if (!(j % 4)) disc(f, iron, 0, .74, .57, .029, 1.38, .026, -.98)
        }); radial(f, 12, () => pin(f, c, 0, .39, 1.36, .055, .09)); disc(f, c, 0, 1.11, 0, .18, .32, .12); light(f, () => f.ball(.084, fire, 0, 1.31, 0))
      })); dish.position.y = h; g.add(dish); return t => { dish.rotation.y = t * (.21 + i * .08) } } },
    // Cooling basalt with incandescent seams
    { r: 1.8, n: 4, solid: 3, where: lava, draw: (f, random, i) => {
      f.shade(1.51); radial(f, 6, j => {
        const h = .78 + random() * 2.06; disc(f, (i + j) % 2 ? iron : ink, 0, h / 2 - .07, 1, .55, h + .18, .49, 0, 0, 6)
        light(f, () => f.plate([[-.14, 0], [.052, h * .44], [-.05, h * .55], [.14, h], [.01, h * .56], [.11, h * .43]], .031, fire, 0, 0, 1.548, -.06 / h, 0, 0, 0))
      }); disc(f, iron, 0, 1.57, 0, .61, 3.45, .54, 0, 0, 6) } },
    // Varved hoodoos
    { r: 1.4, n: 5, solid: 4, where: canyon, draw: (f, random, i) => {
      // Flaked ledges and a fan of scree below each stack
      radial(f, 7, j => {
        const h = .21 + .34 * (1 + sin(i + j * 13))
        f.rock(.31, h, .3, j % 2 ? clay : rust, 0, .13, 1.02, { seed: j, fine: 1 })
      })
      const l = .32 + random() * .27; f.shade(1.21); repeat(9, j => {
        const r = .91 + .21 * cos(j * .74); disc(f, [rust, clay, sand, clay][(i + j) % 4], .11 * sin(j), j * l + l * .31, 0, r, l + .13, r * .93, 0, 0, 7)
        if (j % 3 === 1) f.at(0, j * l + .06, 0, i + j, () => {
          f.rock(.49, .144, .36, sand, 0, 0, r * .87, { seed: i + j, fine: 1 })
        })
      }) } },
    // Rime clusters
    { r: 1, n: 7, where: ice, draw: (f, random, i) => {
      f.shade(.79); radial(f, 5, j => {
        const h = .41 + random() * .81; f.turn(0, -.11, .26, .32, 0, 0, 1, () => {
          disc(f, (j + i) % 2 ? blue : snow, 0, h / 2, 0, .2, h, .17, 0, 0, 5); disc(f, snow, 0, h + .16, 0, .17, .33, 0, 0, 0, 5)
        })
      }) } },
    // Bound freight
    { r: 1, n: 4, solid: 1, s: [.74, 1], draw: (f, random, i) => {
      f.shade(.84); f.soft(1.36, .88 + random() * .14, 1.09, .12, [rust, tin, reef, gold][i], 0, .4, 0); for (const s of sides) {
        slab(f, iron, s * .43, .43, 0, .09, 1.04, 1.15); for (const k of sides) pin(f, bone, s * .43, .74, k * .61, .046, .05)
      }
      slab(f, ink, 0, .56, .56, .43, .16, .07) } },
    // Milk in glazed crocks on a striped rug
    { r: 1, n: 1, draw: f => {
      f.shade(.83); slab(f, rust, 0, .023, 0, 1.46, .04, 1.04); for (const s of sides) slab(f, sand, s * .61, .057, 0, .083, .012, 1)
      repeat(3, j => f.at((j - 1) * .37, .061, j % 2 ? .2 : -.13, 0, .73 + j * .14, () => {
        f.lathe([[.15, 0], [.21, .22], [.18, .39], [.09, .47], [.12, .55]], blue, 0, 0, 0); disc(f, pearl, 0, .55, 0, .13, .04); disc(f, wood, 0, .6, 0, .084, .08)
        f.tube([[0, .45, .1], [0, .38, .29], [0, .24, .18]], .026, bone)
      })) } },
    // Dew harvesters
    { r: .8, n: 3, solid: 2, where: dunes, draw: (f, random, i) => {
      const h = 1.93 + random() * .74; f.shade(.64); disc(f, pearl, 0, h / 2 - .07, 0, .32, h + .2, .14)
      repeat(6, j => disc(f, j % 2 ? tin : [rust, gold, reef][i], 0, h - j * .13, 0, .41 - j * .03, .074))
      radial(f, 3, () => f.tube([[0, 0, .52], [0, 1, .51], [0, h - .51, .14]], .039, tin)); mast(f, 0, h, 0, .61) } },
    // Cinders
    { r: .8, n: 8, where: lava, s: [.69, 1], draw: (f, random, i) => {
      f.shade(.64); f.rock(.56, .31 + random() * .39, .57, i % 2 ? ink : iron, 0, .12, 0, { seed: i, fine: 1 })
      light(f, () => radial(f, 5, j => oval(f, fire, 0, .12 + .09 * sin(j), .54, .076, .11, .071))) } },
    // Suspended surveyor
    { r: .8, n: 1, move: g => {
      g.add(Shapes.form(f => f.shade(.51))); const probe = Shapes.form(f => {
        oval(f, iron, 0, 0, 0, .53, .37, .53, 0, 14); mast(f, .21, .23, 0, .52); radial(f, 5, () => {
          f.tube([[0, -.1, .37], [0, -.4, .59], [0, -.75, .43]], .042, tin, .017); pin(f, ink, 0, .06, .46, .138, .18); light(f, () => pin(f, red, 0, .06, .56, .084, .04))
        })
      }); g.add(probe); probe.position.y = 1.42; return t => { probe.position.y = 1.42 + .19 * sin(t * 2); probe.rotation.y = t * .53 } } },
    // Barrel mechanic, spherical courier and a walking toolbox
    { r: .7, n: 3, move: (g, random, i) => {
      const c = [reef, gold, rust][i], phase = random() * 6; g.add(Shapes.form(f => f.shade(.49))); const bot = Shapes.form(f => {
        if (!i) {
          disc(f, pearl, 0, .49, 0, .33, .81); f.dome(.33, c, 0, .88, 0); repeat(3, j => slab(f, c, 0, .39 + j * .14, .32, .28, .062, .04))
        } else if (i === 1) {
          f.ball(.37, pearl, 0, .34, 0); radial(f, 4, () => pin(f, c, 0, .34, .34, .14, .051)); oval(f, c, 0, .79, 0, .29, .23, .29, 0, 12)
        } else {
          f.soft(.69, .52, .56, .11, rust, 0, .74, 0); mast(f, -.19, .96, 0, .39); for (const s of sides) disc(f, tin, s * .22, .33, 0, .086, .49)
        }
        if (i !== 1) for (const s of sides) disc(f, iron, s * (i ? .22 : .32), .134, 0, .17, .14, .17, 0, H)
        pin(f, ink, 0, i ? .81 : .95, .28, .13, .15); light(f, () => pin(f, blue, 0, i ? .81 : .95, .37, .066, .03))
      }); g.add(bot); return t => {
        const a = t * 1.32 + phase; bot.position.set(.15 * sin(a), .016 * sin(7 * a), .15 * cos(a)); bot.rotation.y = a + H + .41 * sin(a * 3)
      } } },
    // Fern rosettes
    { r: .7, n: 10, where: forest, s: [.68, 1], draw: (f, random, i) => {
      f.shade(.48); radial(f, 9, j => f.plate([[0, 0], [.13, .31], [.07, .36], [.12, .41], [0, .74], [-.11, .42], [-.061, .37], [-.12, .31]],
        .012, (i + j) % 2 ? moss : reef, 0, -.04, 0, .39 + random() * .67, 0, 0, 0)) } },
    // Lantern caps
    { r: .5, n: 6, where: forest, s: [.71, 1], draw: (f, random, i) => {
      f.shade(.41); radial(f, 3, j => {
        const h = .21 + random() * .41; disc(f, bone, 0, h / 2 - .05, .23, .069, h + .1, .04); light(f, () => oval(f, (i + j) % 2 ? blue : fire, 0, h, .23, .19, .13, .19))
        oval(f, pearl, .061, h + .11, .23, .041, .023, .042)
      }) } },
    // Pebble families
    { r: .5, n: 16, s: [.55, 1], draw: (f, random, i) => {
      f.shade(.39); radial(f, 4, j => f.rock(.16, .1 + random() * .18, .17, [iron, clay, bone][(i + j) % 3], 0, .041, .23, { fine: 0, seed: i + j })) } },
    // Wind-dried seed heads
    { r: .5, n: 10, s: [.62, 1], draw: (f, random, i) => {
      f.shade(.31); radial(f, 6, j => {
        const h = .34 + random() * .36; disc(f, wood, 0, h / 2 - .06, .15, .033, Math.hypot(h, .3), .012, Math.atan2(.3, h), 0, 5)
        oval(f, (i + j) % 2 ? gold : sand, 0, h - .06, .3, .046, .084, .043, 0, 6)
      }) } }
  ]
  return { THINGS }
})()
