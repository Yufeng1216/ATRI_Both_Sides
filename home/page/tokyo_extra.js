// More of Tokyo: the drum at the scramble, the lady of the bay, the level crossing, the railing of the quay.
/* global Shitamachi */
'use strict'
const Extras = (() => {
  const { sin, cos, PI, H, pm, row, oak, beam, dark, tile, edge, plaster, copper, verm, sun, bulb, pane, shadow, cut, pin, oval, wire } = Shitamachi
  const steel = 0xc3d3e2, pink = 0xff2464, gold = 0xffcc25
  // Shibuya 109, silver skin and a runway dress in the spotlight.
  const drum = (f) => {
    const band = (r, y, h, c) => f.add(new THREE.CylinderGeometry(r, r, h, 48), c, 0, y, 0)
    f.box(3.94, 10.35, 1.78, [edge, steel], 0, 5.175, -1.36)
    row(6, (i) => {
      const y = 1 + i * 1.62
      f.box(4.04, .12, 1.81, tile, 0, y + .65, -1.37)
      row(5, (_, j) => f.box(.59, .86, .04, (i + j) % 4 ? pane : bulb, j * .72, y, -2.26))
      pm.forEach(s => {
        f.box(.08, .94, 1.18, dark, s * 1.97, y, -1.34)
        for (const z of [-1.61, -1.07]) f.box(.04, .82, .48, i % 3 ? pane : bulb, s * 2.01, y, z)
      })
    })
    band(1.78, 1.8, 3.6, dark)
    row(15, (_, j) => f.at(0, 0, 0, j * PI / 12, () => {
      f.box(.457, 3.48, .08, j ? bulb : pane, 0, 1.75, 1.78)
      f.box(.046, 3.51, .13, steel, .232, 1.76, 1.8)
      if (Math.abs(j) > 2) f.box(.41, 1.35, .04, pane, 0, .88, 1.84)
    }))
    f.box(1.95, 2.14, .3, tile, 0, 1.07, 1.76)
    pm.forEach(s => {
      f.box(.86, 1.94, .06, pane, s * .447, 1, 1.93)
      f.box(.045, .49, .08, sun, s * .102, .96, 1.99)
    })
    band(1.96, 2.18, .22, dark)
    band(1.974, 2.21, .075, pink)
    f.box(2.32, .24, .53, pink, 0, 2.17, 1.82)
    row(9, (_, j) => oval(f, bulb, j * .247, 2.16, 2.081, .057, .057, .018))
    band(1.98, 3.55, .23, tile)
    band(1.99, 3.58, .07, bulb)
    band(1.9, 7.18, 7.14, [edge, 0xf5faff])
    row(7, i => band(1.921, 3.81 + i * .91, .042, edge))
    row(24, (_, j, a) => f.at(0, 0, 0, a, () => {
      f.box(.022, 6.86, .024, edge, 0, 7.21, 1.896)
      if (Math.abs(j) > 5 && Math.abs(j) < 10) row(5, i => f.box(.36, .57, .06, pane, 0, 4.25 + i * .91, 1.91))
    }))
    band(1.97, 8.49, .12, tile)
    band(1.98, 10.73, .19, edge)
    band(1.99, 10.7, .055, plaster)
    f.box(2.62, 1.48, .62, steel, 0, 9.6, 1.62)
    f.sign({ t: '109', at: [0, 9.6, 1.95], w: 2.61, h: 1.47, fg: '#fa174b', bg: '#eef5ff' })
    f.box(1.86, 4.3, .32, dark, 0, 6.07, 1.79)
    f.box(1.75, 4.18, .04, 0x78245c, 0, 6.07, 1.96)
    pin(f, .79, .035, sun, 0, 6.63, 1.99, H)
    wire(f, [[-.42, 7.2, 2.012], [0, 7.53, 2.012], [.42, 7.2, 2.012]], .045, plaster)
    f.ring(.112, .036, plaster, 0, 7.64, 2.004, 0, 0, -H, PI * 1.55)
    pm.forEach(s => {
      for (const y of [5.86, 7.65]) f.box(.14, .14, .05, bulb, s * .61, y + s * .11, 1.995, 0, 0, PI / 4)
      f.box(.14, 10.38, .15, tile, s * 1.87, 5.19, -2.21)
      f.box(.66, 1.94, .058, tile, s * .345, .98, -2.26)
      f.box(.05, .36, .03, plaster, s * .078, .95, -2.285)
    })
    f.box(1.54, .12, .21, dark, 0, 2.04, -2.19)
    cut(f, [[-.41, .88], [-.19, 1], [0, .72], [.19, 1], [.41, .88], [.23, .2], [.75, -1.23], [0, -1.4], [-.75, -1.23], [-.23, .2]], .045, pink, 0, 6.34, 2.036)
    f.box(.53, .12, .04, dark, 0, 6.51, 2.067)
    f.sign({ t: '渋谷', w: 1.5, h: .59, at: [0, 4.52, 2], bg: null, fg: '#fffacc' })
    pm.forEach(s => {
      f.box(.81, .51, .88, steel, s * .66, 11, -.45)
      pin(f, .32, .14, tile, s * .66, 11.29, -.45)
      row(4, (_, j) => f.box(.58, .043, .05, dark, s * .66, 11.06 + j * .088, 0))
    })
  }
  // Odaiba Liberty, with fluted drapery swept over the left shoulder.
  const lady = (f) => {
    const mint = 0x8adbc0, deep = 0x226864, jade = 0x459c87, stone = 0xc59e80
    const step = (w, y, h, c) => f.box(w, h, w, c, 0, y + h / 2, 0)
    step(2.66, 0, .21, tile)
    step(2.46, .21, .19, stone)
    step(2.23, .4, .16, plaster)
    step(1.91, .56, 1.06, [stone, plaster])
    step(2.04, 1.62, .12, beam)
    step(2.22, 1.74, .16, plaster)
    step(1.74, 1.9, .14, deep)
    row(4, (i) => f.at(0, 0, 0, i * H, () => {
      pm.forEach(s => f.box(.19, 1.08, .15, stone, .81 * s, 1.09, .95))
      f.box(.98, .66, .072, beam, 0, 1.1, .96)
      f.box(.86, .54, .05, deep, 0, 1.1, 1)
      pin(f, .194, .054, sun, 0, 1.1, 1.035, H)
    }))
    const folds = [
      [2.02, .76, .61, 0, 0], [2.3, .71, .56, -.02, .03], [3.35, .58, .48, -.09, .17],
      [4.13, .5, .38, .03, .45], [4.45, .44, .34, .04, .64], [4.97, .61, .43, 0, .92], [5.19, .56, .32, 0, 1], [5.32, .19, .18, 0, 1]
    ]
    const mesh = new THREE.CylinderGeometry(1, 1, 1, 48, folds.length - 1, true)
    const p = mesh.attributes.position
    folds.forEach(([y, w, d, x, twist], k) => row(49, i => {
      const a = i * PI / 24 + twist
      const r = 1 + .088 * cos(i * H)
      p.setXYZ((folds.length - 1 - k) * 49 + i, x + w * r * sin(a), y, d * r * cos(a))
    }))
    mesh.computeVertexNormals()
    f.add(mesh, [deep, mint])
    row(4, i => {
      const y = 4.08 + i * .22
      wire(f, [[-.48, y + .13, .13], [-.23, y, .36], [.15, y + .13, .42], [.53, y + .48, .24]], .078, i % 2 ? jade : copper)
    })
    pin(f, .185, .54, jade, 0, 5.4, 0)
    oval(f, deep, 0, 5.74, -.13, .43, .55, .38)
    oval(f, mint, 0, 5.77, .1, .35, .466, .337)
    pm.forEach(s => {
      oval(f, jade, s * .325, 5.78, .097, .108, .386, .22, s * .16)
      oval(f, deep, s * .14, 5.79, .407, .066, .028, .021, s * .08)
      oval(f, copper, s * .15, 5.86, .4, .106, .026, .04, -s * .14)
    })
    pin(f, .018, .15, copper, 0, 5.74, .432, 0, 0, .056)
    oval(f, deep, 0, 5.59, .407, .082, .017, .018)
    pin(f, .468, .216, jade, 0, 6.077, 0, 0, 0, .428)
    row(9, (_, j) => f.at(0, 6.08, 0, j * .32, () => f.box(.077, .124, .044, deep, 0, 0, .448)))
    oval(f, jade, 0, 6.139, -.04, .438, .244, .417)
    pin(f, .482, .052, mint, 0, 6.183, 0)
    wire(f, [[-.44, 4.25, -.127], [-.31, 4.44, -.32], [.16, 4.86, -.43], [.43, 5.18, -.206], [.4, 5.2, .2]], .102, jade, 14)
    wire(f, [[-.43, 4.04, -.12], [-.22, 4.24, -.35], [.21, 4.64, -.379], [.56, 5, -.22]], .066, copper)
    row(7, (_, j) => {
      const a = j * .49
      pin(f, .008, .55, mint, .625 * sin(a), 6.02 + .625 * cos(a), -.04, 0, -a, .091)
    })
    oval(f, jade, -.574, 5.12, 0, .295, .47, .316, .47)
    pin(f, .143, 1.27, mint, -.827, 5.92, .033, 0, .246, .203)
    pin(f, .248, .15, deep, -.716, 5.46, .03, 0, .246, .29)
    oval(f, mint, -.99, 6.54, .066, .176, .206, .186)
    f.at(-1, 6.5, .07, () => {
      pin(f, .097, .86, deep, 0, .047, 0)
      pin(f, .274, .244, jade, 0, .378, 0, 0, 0, .12)
      pin(f, .294, .08, gold, 0, .52, 0)
      oval(f, bulb, 0, .741, 0, .19, .261, .179)
      pin(f, 0, .48, 0xff9621, .065, .89, 0, 0, -.4, .142)
    })
    oval(f, jade, .567, 4.63, -.012, .297, .649, .34, .24)
    oval(f, mint, .707, 4.393, .29, .181, .218, .42)
    f.turn(.528, 4.75, .539, -.22, .26, -.28, () => {
      f.box(.568, .89, .148, deep, 0, 0, 0)
      f.box(.48, .799, .04, copper, 0, 0, .067)
      oval(f, mint, .138, -.32, .094, .17, .118, .105)
    })
  }
  const HINGE = [0, .93, .247]
  const red = 0xff1935
  // Fumikiri with twin hooded lenses and a direction indicator.
  const crossing = (f) => {
    f.box(.414, .144, .41, tile, 0, .072, -.104)
    row(15, i => f.rod(.067, .067, .22, i % 2 ? dark : gold, 0, .25 + i * .22, -.105))
    f.box(.45, .65, .39, [0xbf6216, gold], 0, .834, -.043)
    f.box(.34, .41, .055, tile, 0, .811, -.249)
    row(4, (_, j) => f.box(.24, .027, .04, dark, 0, .85 + j * .065, -.271))
    pin(f, .159, .081, dark, 0, .93, .175, H)
    f.box(.52, .229, .155, dark, 0, 1.814, .012)
    f.as('glow', () => {
      f.box(.343, .052, .026, red, 0, 1.814, .09)
      pm.forEach(s => f.box(.143, .044, .03, red, .12, 1.814 + s * .042, .094, 0, 0, -s * .68))
    })
    f.box(.54, .08, .118, tile, 0, 2.238, -.037)
    pm.forEach(s => {
      const x = s * .175
      pin(f, .168, .162, dark, x, 2.238, .082, H)
      pin(f, .124, .033, 0x810e23, x, 2.238, .168, H)
      f.as('glow', () => oval(f, red, x, 2.238, .182, .102, .102, .045))
      f.add(new THREE.CylinderGeometry(.145, .151, .19, 10, 1, true, -H, PI), dark, x, 2.238, .23, -H)
      f.add(new THREE.TorusGeometry(.145, .014, 4, 10, PI), tile, x, 2.238, .323)
      f.turn(0, 2.909, s * .039, 0, 0, s * .93, () => {
        f.box(.947, .136, .063, gold, 0, 0, 0)
        pm.forEach(k => f.box(.168, .14, .071, dark, k * .291, 0, 0))
      })
    })
    pin(f, .064, .176, tile, 0, 2.909, 0, H)
    pin(f, .157, .198, edge, 0, 3.426, .049, H, 0, .059)
    pin(f, .127, .02, dark, 0, 3.426, .149, H)
    pin(f, .052, .072, steel, 0, 3.426, .18, H)
  }
  // Pivot-local boom, balanced by a cast iron heel.
  const arm = (f) => {
    row(12, i => f.box(.25, .089, .062, i % 2 ? dark : gold, .125 + i * .25, 0, 0))
    f.box(.44, .079, .054, tile, -.22, 0, 0)
    f.box(.245, .196, .108, dark, -.364, 0, 0)
    f.box(.047, .201, .112, gold, -.407, 0, 0)
    f.rod(.098, .098, .116, gold, 0, 0, 0, H)
    f.box(.085, .085, .027, tile, 0, 0, .059, 0, 0, PI / 4)
    row(3, i => {
      const x = .69 + i * 1.1
      f.box(.132, .09, .084, tile, x, .055, 0)
      f.as('glow', () => f.box(.098, .083, .098, red, x, .087, 0))
    })
  }
  // Quayside rail, with a caged beacon and a striped lifebuoy.
  const railing = (f) => {
    const navy = 0x214559
    pm.forEach(s => {
      const x = s < 0 ? -.844 : .92
      f.box(.16, .104, .22, tile, x, .052, -.089)
      f.box(.096, 1.02, .096, navy, x, .58, -.089)
      f.box(.136, .06, .136, sun, x, 1.08, -.089)
    })
    for (const y of [.211, .65, 1.01]) f.box(2, .061, .073, navy, 0, y, -.089)
    row(7, (_, j) => f.box(.031, .812, .036, edge, j * .226, .61, -.089))
    f.rod(.146, .11, .09, navy, -.844, 1.148, -.089)
    f.rod(.103, .103, .237, bulb, -.844, 1.305, -.089)
    pm.forEach(s => f.box(.024, .254, .031, navy, -.844 + s * .103, 1.306, -.089))
    f.rod(.036, .152, .119, navy, -.844, 1.478, -.089)
    f.box(.314, .066, .22, tile, .596, .033, .124)
    f.rod(.093, .115, .23, navy, .596, .16, .124)
    f.rod(.123, .123, .064, sun, .596, .292, .124)
    f.box(.18, .13, .152, beam, -.156, .99, -.001)
    f.add(new THREE.TorusGeometry(.278, .078, 5, 20), verm, -.156, .704, .045)
    row(4, (_, j, a) => f.add(new THREE.TorusGeometry(.278, .093, 5, 3, .41), 0xfff6da, -.156, .704, .045, 0, 0, a - .205))
  }
  return { drum, lady, crossing, arm, railing, HINGE }
})()
if (typeof window !== 'undefined') window.Extras = Extras
