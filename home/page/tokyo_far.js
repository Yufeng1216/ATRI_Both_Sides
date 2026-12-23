/* global Shitamachi, THREE, Shapes, Sights, TokyoPlan */
// Tokyo's far side, x, z counted from the furthest point. Four lanes lead from the festival crossroads to the belt road:
// shrine (0,-12.6) with its red gates and stalls; Tokyo Station (-13.6,0) on its square; the gate of lights (0,8) and the
// glowing houses behind it; ticket hall (12.7,-4.6) and level crossing (17.6,0) on the ring line r 17.6; the sky tree
// (11.6,-9.5); wooden houses between them, looking in over the tracks.
'use strict'
window.TokyoFar = (() => {
  const { pm, row, oak, beam, dark, tile, edge, plaster, copper, verm, sun, bulb, leaves, pane,
    shadow, cut, roof, sash, frame, tree, pin, oval, wire, lantern, noren, pot, crate, bike } = Shitamachi
  const { sin, cos, PI, H } = Shitamachi
  const THINGS = []
  const polar = (r, a) => [r * sin(a), r * cos(a)]
  // Reflection of a plan bearing into the renderer's tangent frame at the antipode
  const place = (r, solid, fn, back, front = []) => THINGS.push({
    r, solid, n: 0, front, back: back.map(([x, z, a = 0, s = 1]) => [x, z, 2 * Math.atan2(x, z) + PI - a, s]),
    draw: (f, random, i) => fn(f, i)
  })
  // Nagaya with a recessed entrance
  function home (f, i) {
    const h = i >= lanes.length + rear.length && i % 7 === 0 ? 3.12 : 5.08 + i % 4 * .19, w = 3.68 + i % 3 * .12
    frame(f, w, 3.45, h, [plaster, oak, copper, plaster][i % 4])
    roof(f, w + .36, 4.3, h, 1.06)
    if (h > 4) sash(f, 0, 4, 1.75, w - .64, 1.47)
    sash(f, .75, 1.12, 1.75, 1.24, 2.1)
    sash(f, -.73, 1.38, 1.75, 1.38, 1.16)
    f.box(w + .1, .13, .96, tile, 0, 2.59, 2.13, .19)
    if (h > 4) {
      f.box(w - .31, .13, .86, beam, 0, 2.96, 2.06)
      for (const y of [3.07, 3.85]) f.box(w - .39, .055, .07, dark, 0, y, 2.45)
      row(11, (j, a) => f.box(.041, .83, .05, dark, a * .31, 3.46, 2.45))
      for (const k of pm) f.box(.06, 1.94, .06, tile, k * 1.54, 3.91, 2.41)
      f.box(3.33, .048, .052, dark, 0, 4.82, 2.41)
      if (i % 2) row(3, (j, a) => {
        const x = a * .93, c = [plaster, copper, verm][(i + j) % 3]
        f.box(.54, .77, .067, c, x, 4.39, 2.45, 0, 0, a * .068)
        f.box(.87, .31, .068, c, x, 4.6, 2.45, 0, 0, a * .068)
      })
      else for (const k of pm) {
        f.box(1.29, 1.05, .17, k < 0 ? plaster : i % 4 ? copper : tile, k * .74, 3.42, 2.54)
        f.box(1.31, .18, .21, k < 0 ? copper : plaster, k * .74, 3.88, 2.53)
      }
    }
    f.box(.29, .38, .14, edge, 1.57, 1.04, 1.86)
    pin(f, .087, .04, plaster, 1.57, 1.07, 1.95, H)
    pin(f, .035, 2.44, edge, 1.57, 1.12, 1.83)
    pot(f, -1.47, 2.03, .82, i % 3 ? sun : verm)
    // Roof-mounted television aerials
    if (h > 5 && i % 3 === 1) {
      pin(f, .034, 2.72, edge, .83, h + 2.24, 0)
      f.box(.049, .056, 2.53, tile, .83, h + 3.52, 0)
      row(6, (j, a) => f.box(1.61 - .151 * j, .038, .04, edge, .83, h + 3.55, a * .46))
    }
    // Service entrance to the tenements on the belt road
    if (i >= lanes.length + rear.length) f.at(0, 0, -1.73, PI, () => {
      sash(f, -1, 1.11, .02, 1.13, 2.07)
      f.box(3.3, .14, .59, tile, 0, 2.45, .27, .22)
      pot(f, 1.34, .32, .96)
      if (i % 3) lantern(f, -.15, 1.95, .31, .88)
      else noren(f, -1, 2.29, .27, 1.36, tile, 3)
      for (const k of pm) f.at(k * w / 2, 0, -1.73, k * H, () => {
        sash(f, 0, 1.32, .05, 1.78, 1.2, i % 2 ? pane : bulb)
        f.box(2.39, .12, .47, tile, 0, 2.17, .21, .19)
      })
    })
    if (i % 6 === 1) bike(f, -.21, 2.21, verm)
    if (i % 4 === 0) noren(f, .77, 2.24, 1.96, 1.22, tile, 3)
  }
  const tenements = row(24, (i, m, a) => i % 6 ? [...polar(22.9, a), i % 2 ? a : a + PI] : null).filter(Boolean)
  const lanes = [[-7.8, -10], [-13, -10.45], [-18.5, -10.6, .5], [7.63, -8.55, -.07], [12.25, -8.37], [17.4, -8.6, -.22]]
  for (const k of pm) {
    lanes.push([22.64 * k, -3.8, -k * 1.14], [22.45 * k, 8.57, -k * 1.91, .89], [12.18 * k, 16.96, PI + k * .41], [17.57 * k, 14.32, PI + k * .74])
  }
  lanes.push([-9, 12, PI - .24], [-13.67, 11.93, PI - .15], [5.17, 9.64, -H, .83])
  const rear = [[-3.84, 5.22, PI, .91], [4.85, 5.4, -2.86], [-3.77, 12.24, PI], [3.75, 12.38, PI],
    [-8.94, 10.56, 2.48], [8.7, 10.24, 1.97], [6.88, -10.5, -.41], [-7.2, -10.66, .78]]
  place(3.38, 6, home, rear.slice(4, 6).concat(tenements))
  place(2.4, 8, (f, i) => Sights.block(f, i * 3 + 2), rear.slice(0, 4).concat(rear.slice(6)))
  // Torii, with swept caps
  function gate (f, i) {
    for (const k of pm) f.rod(.148, .206, 4.43, verm, 1.42 * k, 2, 0, 0, 0, k * .057)
    f.box(4.9, .29, .35, verm, 0, 4.12, 0).box(4.32, .18, .19, verm, 0, 3.41, 0)
    const cap = row(9, (j, a) => [a * .615, .026 * a * a])
    cut(f, cap.concat(cap.map(([x, y]) => [x, y + .16]).reverse()), .54, dark, 0, 4.18, 0)
    for (const k of pm) {
      pin(f, .25, .5, tile, k * 1.52, .13, 0)
      pin(f, .24, .105, dark, k * 1.32, 3.92, 0)
    }
    f.box(.46, .77, .27, beam, 0, 3.73, 0)
    pin(f, .167, .31, sun, 0, 3.74, 0, H)
    if (i === 1) {
      wire(f, [[-1.4, 3.15, 0], [0, 2.85, 0], [1.4, 3.15, 0]], .067, sun)
      row(5, (j, a) => f.box(.12, .32, .05, plaster, a * .45, 2.72 + .05 * a * a, 0, 0, 0, -.22))
    }
  }
  place(2.65, 0, gate, [[0, -4], [0, -6.5], [0, -8.57]])
  // Haiden
  function shrine (f) {
    frame(f, 5.1, 4.1, 4.6, beam)
    roof(f, 6.68, 5.6, 4.6, 2)
    sash(f, 0, 2.45, 2.11, 3.19, 2.6, bulb)
    f.at(0, 0, .28, H, () => roof(f, 4.96, 4.58, 6.08, 1.94, 0x345757))
    for (const k of pm) {
      f.box(.16, 3.83, .15, oak, 1.96 * k, 7.45, k * 1.85, -.774 * k)
      f.box(.16, 3.83, .15, oak, 1.96 * k, 7.45, -k * 1.85, .774 * k)
      pin(f, .18, 4.63, verm, k * 2.23, 2.21, 2.51)
      f.box(1.09, .22, .53, verm, k * 2.23, 4.35, 2.52)
      lantern(f, k * 1.78, 3.75, 2.69, 1.51)
    }
    row(6, j => f.box(3.64, .21 + j * .17, .36, edge, 0, .085 * j, 3.62 - .31 * j))
    f.box(5.7, .22, .42, verm, 0, 4.12, 2.43)
    pin(f, .11, 2.66, sun, 0, 2.81, 2.56)
    f.box(1.7, .66, .64, oak, 0, 1.37, 2.93)
    row(7, (j, a) => f.box(.074, .085, .65, beam, a * .22, 1.73, 2.93))
  }
  place(4.5, 7, shrine, [[0, -12.6]])
  // Tokyo Station: the middle hall and its two domed wings, and a square with cars, trees and travellers
  place(3.75, 7, (f, i) => Sights.station(f, i), [[-13.64, 0, H], [-13.08, -5.48, H, .95], [-13.08, 5.48, H, .95]])
  place(1.5, 1, Sights.taxi, [[-9.4, -1.9, 0], [-9.4, 2.1, PI], [-7.6, 4.6, H]])
  place(1.9, 3, Sights.cherry, [[-8.3, -4.6, 0, .8], [-6.6, 7.6, 0, .75]])
  place(1, 0, Sights.crowd, [[-10.4, 0, H], [-7.6, 0.9, 2.1], [3.1, 6.6, -2], [-2.8, 9.4, 1.2]])
  // Summer yatai. Candy apples, goldfish scoops, papier-mache masks.
  function stall (f, i) {
    shadow(f, 1.6, .96)
    const c = [verm, copper, tile][i % 3]
    f.box(2.44, .87, 1.38, c, 0, .34, 0).box(2.57, .1, 1.5, plaster, 0, .82, 0)
    for (const k of pm) {
      for (const m of pm) f.box(.07, 2.54, .07, oak, k * 1.14, 1.2, m * .59)
      f.box(2.71, .11, 1.09, c, 0, 2.57, k * .5, k * .42)
      lantern(f, k * 1.02, 1.97, .86, .88, i % 3 ? verm : sun)
    }
    row(7, (j, a) => f.box(.38, .24, .06, j % 2 ? c : plaster, a * .38, 2.22, .96))
    if (i % 3 === 0) row(10, j => {
      const x = j % 5 * .42 - .84, y = j < 5 ? 1.24 : 1.54, z = j < 5 ? .41 : -.33
      pin(f, .024, y - .83, oak, x, (y + .83) / 2, z)
      oval(f, verm, x, y, z, .152, .172, .16)
      oval(f, plaster, x - .04, y + .073, z + .14, .033)
    })
    if (i % 3 === 1) {
      f.box(2.27, .21, 1.19, copper, 0, .92, 0).box(2.17, .03, 1.13, 0x89dcda, 0, 1.04, 0)
      row(7, (j, a) => {
        const z = sin(j * 4) * .34
        oval(f, verm, .26 * a, 1.05, z, .124, .05, .07)
        f.box(.086, .046, .13, verm, .26 * a + .14, 1.05, z, 0, .61)
      })
      for (const k of pm) f.ring(.17, .022, plaster, k * .66, 1.43, -.5)
    }
    if (i % 3 === 2) {
      f.box(2.29, 1.36, .14, oak, 0, 1.54, -.56)
      row(8, j => {
        const x = j % 4 * .52 - .78, y = j < 4 ? 1.24 : 1.82
        oval(f, [plaster, verm, sun][j % 3], x, y, -.46, .212, .257, .17)
        for (const k of pm) oval(f, dark, x + .083 * k, y, -.3, .039, .034, .023)
      })
    }
  }
  place(1.74, 2, stall, [[-3.87, -3.71, .74], [3.92, -3.74, -.74], [-3.88, -6.95, H], [3.94, -6.96, -H]])
  // Ticket hall
  function station (f) {
    frame(f, 5.38, 3.26, 3.57, oak)
    roof(f, 6.06, 5.08, 3.57, 1.54)
    sash(f, 0, 1.24, 1.7, 4, 1.92, bulb)
    f.box(4.18, .12, .49, oak, 0, 1.09, 1.95)
    for (const k of pm) {
      f.box(.14, 3.48, .14, beam, k * 2.37, 1.64, 2.21)
      lantern(f, k * 1.91, 2.87, 2.2)
      pot(f, k * 2, 2.52, .94)
      f.box(.17, .51, .49, beam, .91 * k, .18, 2.38)
    }
    f.box(2.66, .12, .57, oak, 0, .47, 2.38)
    f.box(2.66, .41, .13, oak, 0, .68, 2.16)
    pin(f, .48, .2, tile, 0, 3.1, 2.13, H)
    pin(f, .39, .26, plaster, 0, 3.1, 2.13, H)
    f.box(.34, .052, .07, dark, -.1, 3.03, 2.26, 0, 0, .48).box(.053, .33, .04, dark, 0, 3.25, 2.26)
  }
  place(4.1, 4, station, [[12.65, -4.61, -1.22]])
  // Ring line. Lay the rails on small circles on the globe. The two cars have independent tangent frames.
  const radius = 17.6, phi = radius / 17, step = PI / 16
  function track (f, i) {
    const chord = (a, h, offset) => {
      const p = phi - offset / 18, b = (18 + h) * sin(p)
      return [b * sin(a), h, (18 + h) * cos(p) * sin(phi) - b * cos(a) * cos(phi)]
    }
    for (const k of pm) {
      wire(f, row(5, (j, a) => chord(a * step / 4, .105, .62 * k)), .066, edge, 6)
    }
    row(6, (j, a) => f.box(.199, .131, 1.92, beam, ...chord(a * step / 6, .008, 0), 0, -a * step / 12))
    // Contact and messenger wires, with alternating supports
    for (const h of [4.25, 4.73]) {
      const pt = a => {
        const [x, y, z] = chord(a, h, 0)
        return [x, y - x * x / (36 + 2 * h) - (h > 4.5 && i % 2 ? .22 : 0), z]
      }
      const end = a => {
        const p = pt(a)
        if (h > 4.5) p[1] += i % 2 ? .11 : -.11
        return p
      }
      wire(f, [end(-step / 2), pt(0), end(step / 2)], .026)
    }
    if (!(i % 2)) {
      f.box(.14, 5.18, .16, beam, 0, 2.48, -1.71)
      f.box(.14, .12, 2.39, tile, 0, 4.75, -.9)
      f.box(.084, .084, 1.28, edge, 0, 4.33, -1.29, -.71)
      pin(f, .042, .5, edge, 0, 4.5, 0)
    }
  }
  place(2.42, 0, track, row(32, (i, m) => [...polar(radius, (i + .5) * step), (i + .5) * step + PI]))
  const angle = t => .41 + .192 * t
  // Silver cars with a light green band and a diamond pantograph
  function train (g, random, i) {
    const green = 0x8fc93a
    g.add(Shapes.form(f => {
      f.soft(4.94, 2.45, 2.05, .17, [0xaab6c4, 0xeef3f7], 0, 1.78, 0)
      f.soft(4.98, .34, 2.09, .1, green, 0, 1.42, 0)
      f.soft(4.98, .2, 2.09, .08, green, 0, 2.86, 0)
      f.soft(5, .35, 2.13, .15, edge, 0, 3.04, 0)
      f.box(4.62, .27, 1.77, dark, 0, .51, 0)
      for (const s of pm) {
        row(6, (j, m) => {
          f.box(.64, .87, .08, dark, m * .76, 2.21, s * 1.036)
          f.box(.56, .78, .06, j % 3 ? pane : bulb, m * .76, 2.21, s * 1.058)
          f.box(.64, .046, .045, tile, m * .76, 2.37, s * 1.083)
        })
        f.box(4.8, .06, .064, plaster, 0, 1.16, s * 1.017)
        for (const u of pm) {
          pin(f, .291, 1.54, dark, u * 1.54 + s * .33, .37, 0, H)
          f.box(.055, 2.06, .042, green, u * 1.53, 1.7, s * 1.04)
        }
        f.at(s * 2.47, 0, 0, s * H, () => {
          row(3, (j, m) => f.box(.51, .87, .08, pane, .61 * m, 2.19, 0))
          for (const u of pm) pin(f, .088, .08, verm, u * .73, 1.11, .025, H)
          f.as('glow', () => pin(f, .153, .13, bulb, 0, 2.9, .035, H))
          f.box(.29, .14, .34, dark, 0, .58, .15)
        })
      }
      for (const s of pm) for (const u of pm) f.box(.073, .94, .073, tile, s * .4, 3.7 + u * .25, 0, 0, 0, s * u * 1.01)
      f.box(.26, .06, 1.31, dark, 0, 4.21, 0)
    }))
    return t => {
      const a = angle(t) - i * .338, [x, z] = polar(PI * 17 - radius, a)
      g.position.set(x, 0, z)
      g.rotation.y = a
    }
  }
  THINGS.push({ r: 2.89, n: 0, move: train, back: [[17.6, 0], [17.5, 1.8]] })
  // Crossing. The arm drops before the first car and stays down through the second.
  function crossing (g, random, i) {
    const k = i ? -1 : 1
    g.add(Shapes.form(f => {
      row(12, j => pin(f, .098, .32, j % 2 ? dark : sun, 0, .05 + j * .32, 0))
      for (const s of pm) {
        f.box(1.87, .18, .14, sun, 0, 3.55, .04, 0, 0, s * .74)
        for (const u of pm) f.box(.26, .19, .16, dark, .43 * u, 3.55 + s * u * .39, .04, 0, 0, s * .74)
        pin(f, .247, .27, dark, .28 * s, 2.69, 0, H)
      }
      f.box(.46, .67, .51, sun, 0, .78, 0)
    }))
    const lamps = pm.map(s => {
      const lens = Shapes.form(f => f.as('glow', () => pin(f, .17, .35, 0xff3021, s * .28, 2.69, 0, H)))
      g.add(lens)
      return lens
    })
    const arm = Shapes.form(f => row(10, j => f.box(.333, .109, .12, j % 2 ? sun : dark, k * (.17 + j * .33), 0, 0)))
    g.add(arm)
    arm.position.set(0, .94, .31)
    return t => {
      const lift = Math.min(1, Math.max(0, (Math.abs(sin((angle(t) - H - .17) / 2)) - .26) * 8))
      arm.rotation.z = k * lift * 1.31
      lamps.forEach((lamp, j) => { lamp.visible = lift < 1 && j === Math.floor(t * 3) % 2 })
    }
  }
  THINGS.push({ r: 3.48, n: 0, move: crossing, back: [[15.42, 1.78, H - .23], [19.68, -2.21, H + .22]] })
  // The sky tree, where the old quarter ends
  place(2.3, 14, Sights.skytree, [[11.6, -9.5]])
  // Convert a point on a pole into planet space. Adjacent poles share the exact same cable midpoint.
  const up = new THREE.Vector3(0, 1, 0)
  function lineRow (points, rear = false, loop = false) {
    const frames = points.map(([x, z]) => {
      const a = Math.atan2(x, z), d = (rear ? PI : 0) + Math.hypot(x, z) / (rear ? -17 : 17)
      const n = new THREE.Vector3(sin(a) * sin(d), cos(d), cos(a) * sin(d))
      const rot = new THREE.Quaternion().setFromUnitVectors(up, n)
      if (rear) rot.multiply(new THREE.Quaternion().setFromAxisAngle(up, 2 * a + PI))
      return new THREE.Matrix4().makeRotationFromQuaternion(rot).setPosition(n.multiplyScalar(18))
    })
    const draw = (f, i) => {
      shadow(f, .42)
      pin(f, .113, 8.43, [beam, oak], 0, 4.1, 0, 0, 0, .173)
      for (const y of [1, 1.23, 1.46]) pin(f, .178, .122, sun, 0, y, 0)
      for (const y of [6.75, 7.93]) f.box(.119, .115, 1.62, beam, 0, y, 0)
      if (!(i % 2)) for (const k of pm) {
        pin(f, .223, .69, edge, 0, 6.29, k * .43)
        pin(f, .249, .074, tile, 0, 6.63, k * .43)
        pin(f, .048, .21, plaster, .12, 6.77, k * .43)
      }
      for (const z of [-.63, -.26, .26, .63]) {
        const y = Math.abs(z) > .5 ? 8.17 : 6.98
        pin(f, .065, .23, plaster, 0, y - .1, z)
        for (const side of pm) {
          const j = loop ? (i + side + frames.length) % frames.length : i + side
          if (!frames[j]) continue
          const join = k => new THREE.Vector3(0, y, z).applyMatrix4(frames[k])
          const mid = join(i).add(join(j)).multiplyScalar(.5)
          mid.setLength(mid.length() - .35).applyMatrix4(frames[i].clone().invert())
          wire(f, [[0, y, z], [mid.x / 2, (mid.y + y) / 2 - .089, (mid.z + z) / 2], mid.toArray()], .019)
        }
      }
    }
    place(4.58, 0, draw, rear ? points : [], rear ? [] : points)
  }
  lineRow([[-10.81, 1.6], [-6.37, 1.62], [-1.78, 1.6], [2.82, 1.66], [7.14, 1.79], [11.74, 1.81]], true)
  lineRow([[-10.65, -11.44], [-10.02, -7.13], [-9.69, -2.47]], true)
  // Continue around the seam, between the tenements and their back doors
  lineRow(row(24, j => polar(25.29, (j + .5) * PI / 12)), true, true)
  // Cast posts, enamel reflectors and summer sprays of plastic flowers
  function lamp (f, i) {
    shadow(f, .39)
    pin(f, .076, 4.38, copper, 0, 2.07, 0)
    pin(f, .14, .88, tile, 0, .36, 0)
    f.tube([[0, 3.58, 0], [0, 4.36, 0], [0, 4.61, .51], [0, 4.32, .8]], .063, copper)
    f.cone(.44, .22, copper, 0, 4.24, .8)
    f.as('glow', () => oval(f, bulb, 0, 4.02, .8, .266, .31, .266))
    row(7, (j, a) => {
      const x = .79 * sin(a * .41), y = 3.21 + .57 * cos(a * .72)
      wire(f, [[0, 2.67, 0], [x * .63, y - .25, .03], [x, y, .16]], .024, 0x387457)
      row(5, (m, b, t) => oval(f, (i + j) % 2 ? verm : plaster, x + .088 * sin(t), y + .088 * cos(t), .18, .083))
      oval(f, sun, x, y, .236, .066)
    })
  }
  place(1.33, 0, lamp, [[-1.88, 8.97], [1.95, 8.64], [8.48, -1.94], [-9.38, -1.83]],
    [[-11.52, 2.65, PI], [-6.19, 2.92, PI], [9.84, 5.75, PI], [14.69, 5.43, PI], [-2, -.26], [2.83, -5.67]])
  // Block walls, ventilation slots, porch gardens and sleeping tabbies
  function wall (f, i) {
    shadow(f, 1.71, .51)
    f.box(3, 1.19, .21, [0x827878, 0xc1b5a1], 0, .48, 0)
    f.box(3.09, .105, .32, tile, 0, 1.12, 0)
    row(4, j => f.box(3, .018, .223, edge, 0, .23 + j * .221, 0))
    row(6, (j, a) => f.box(.22, .095, .23, tile, a * .47, .961, 0))
    for (const k of pm) pot(f, 1.07 * k, .41, k < 0 ? 1.16 : .83, i % 2 ? sun : verm)
    if (i % 2) {
      const c = i % 3 === 0 ? tile : 0xd89144
      oval(f, c, 0, 1.3, 0, .37, .19, .19)
      oval(f, c, -.23, 1.41, .07, .203, .184, .18)
      for (const k of pm) {
        f.cone(.083, .16, c, -.23 + k * .107, 1.57, .099)
        f.box(.068, .015, .019, dark, -.23 + k * .072, 1.422, .243, 0, 0, k * .23)
      }
      wire(f, [[.25, 1.26, 0], [.46, 1.23, .11], [.51, 1.04, .24], [.45, .83, .22]], .046, c)
    }
  }
  place(1.86, 1, wall, [[-6.8, 8.12, PI], [7.88, 7.58, PI, .8], [10.42, 5.53, H], [-9.81, -9.03, -H, .67], [-3.57, 8.41, H, .78], [3.64, 8.9, -H, .83]],
    [[-6.37, 12.74, H], [-8.14, 15.57, PI], [3.56, 14.53, -H, .76], [-10, -6.81], [11.36, -5.18], [-18.41, -14.56, .15, .71], [16.87, -11.68, 0, .8], [8.77, 14.81, PI, .68]])
  // Guardian foxes in red bibs
  place(.84, 1.8, (f, i) => {
    f.box(.91, .54, .88, edge, 0, .19, 0)
    f.box(1, .12, 1, tile, 0, .48, 0)
    oval(f, edge, 0, .91, 0, .26, .47, .32)
    f.cone(.3, .43, verm, 0, 1.27, .03)
    f.rock(.29, .28, .28, edge, 0, 1.54, .07, { fine: 1, rough: .05 })
    oval(f, plaster, 0, 1.49, .28, .138, .094, .165)
    for (const k of pm) {
      f.cone(.123, .34, tile, .161 * k, 1.79, .065, 0, 0, -.17 * k)
      oval(f, dark, .118 * k, 1.58, .31, .036)
      pin(f, .073, .61, edge, .122 * k, .81, .26)
    }
    f.tube([[0, .66, 0], [.27, .84, -.2], [.36, 1.09, -.29], [.34, 1.45, -.4]], .17, tile, .034)
  }, [[-2.39, -5.83, .5], [2.39, -5.83, -.5]])
  // Sacred camphor tree with a rice-straw rope
  place(3.82, 0, f => {
    f.at(0, 0, 0, 0, 1.47, () => tree(f, 2))
    for (const h of [1.61, 1.74]) f.ring(.426, .076, sun, 0, h, 0, H)
    row(8, (j, m, a) => f.at(0, 0, 0, a, () => f.box(.122, .37, .055, plaster, 0, 1.43, .49, -.24, 0, .26)))
  }, [[-4.65, -12.18]])
  // Cherry trees in summer leaf
  place(2.9, 0, tree, [[-7.33, -6.62, 0, .66], [-8.48, 6.74], [9.87, 4.28]])
  // The gate of lights, and glowing houses behind it
  place(2.5, 0, Sights.neon, [[0, 8.07]])
  // Boxed parts on handcarts and two parked cycles
  function cart (f, i) {
    shadow(f, 1.1, .65)
    f.box(1.82, .12, .81, oak, 0, .34, 0)
    for (const k of pm) {
      pin(f, .219, 1, tile, .62 * k, .174, 0, H)
      crate(f, k * .41, .41, 0)
    }
    if (i % 2) crate(f, -.41, .83, 0)
    f.box(.05, 1.12, .91, beam, .88, .79, 0, 0, 0, -.12)
  }
  place(1.26, 1, cart, [[14.31, 5.31, H]], [[-4.41, 16.37, .48], [14.24, 13.05, .13], [3.64, 16.94, -.94, .78]])
  place(1.15, 0, f => bike(f, 0, 0), [[10.12, -1.92, H]], [[-3.7, -8.59, H], [-5.74, 7.74, .72]])
  // Street corner gardens in ceramic planters
  function garden (f, i) {
    shadow(f, 1.25, .51)
    row(3, (j, a) => pot(f, a * .71, 0, .87 + .17 * ((i + j) % 3), [verm, plaster, sun][j]))
    if (i % 2) {
      f.box(1.56, 1.63, .061, oak, 0, .72, -.32)
      row(7, (j, a) => f.box(.095, 1.74, .07, beam, a * .23, .75, -.28))
    }
  }
  place(1.41, 0, garden, [[-5.36, 1.86, 0, .63], [10.31, -7.71, .39, .69], [6.14, -5.53, H], [-7.6, 13.53, .26, .72], [7.69, 13.48, PI, .69]],
    [[-11.9, -13.34], [3.64, -6.04, -.51], [-1.42, -3.3, H, .84], [-6.94, 9.39, H, .72], [-11.1, 14.68, .16, .78], [12.82, -11.76, PI]])
  // Round pillar boxes on the station forecourt and beside the bus stop
  place(.58, 1.5, f => {
    shadow(f, .52)
    f.lathe([[.27, -.1], [.25, .13], [.17, .16], [.16, .36], [.31, .41], [.31, 1.34], [.35, 1.39], [.31, 1.46], [.19, 1.5], [0, 1.52]], verm, 0, 0, 0)
    f.box(.34, .092, .082, dark, 0, 1.21, .296)
    f.box(.44, .061, .193, verm, 0, 1.29, .334, .17)
    f.box(.23, .18, .036, plaster, 0, .83, .309)
  }, [[14.83, -1.64, -1.29]], [[-6.31, 10.44, 1.92]])
  // the near side's streets are not this file's: only what lies on the far side stays here
  for (const thing of THINGS) if (thing.front) thing.front = []
  return { THINGS: THINGS.concat(TokyoPlan.THINGS) }
})()
