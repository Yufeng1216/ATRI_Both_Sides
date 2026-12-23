// Shibuya Sky
;(() => {
  window.Piece = window.Piece || {}
  const q = Math.PI / 2
  const navy = 0x15294c, blue = 0x315987, ice = 0xe6f8ff, sea = 0x52efff
  const sun = 0xffbe49, rose = 0xff4568, wood = 0xe59952, milk = 0xfff2cd
  const pair = [-1, 1]
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
  function kit (f) {
    const b = f.box.bind(f)
    const glow = (...a) => f.as('glow', () => b(...a))
    const glass = (...a) => f.as('glass', () => b(...a))
    const sign = (t, x, y, z, w, h, bg = null, fg = '#ffffff') =>
      f.sign({ t, at: [x, y, z], w, h, bg, fg, dots: 180 })
    return { b, glow, glass, sign }
  }

  // A glass car with a skylight and brass grab rails.
  Piece.cabin = (f) => {
    const { b, glow, glass } = kit(f)
    b(1.5, .12, 1.5, [navy, 0x94bcd8], 0, .06, 0)
    glass(1.4, .025, 1.4, sea, 0, 2.41, 0)
    for (const s of pair) {
      for (const t of pair) b(.05, 2.25, .05, ice, s * .725, 1.245, t * .725)
      glass(.016, 2.25, 1.4, sea, s * .725, 1.245, 0)
      b(.05, .08, 1.4, navy, s * .725, 2.41, 0)
      b(1.5, .08, .05, navy, 0, 2.41, s * .725)
      glow(1.38, .018, .04, milk, 0, 2.361, s * .725)
      b(.04, .04, 1.36, sun, s * .672, 1, 0)
      for (const t of pair) b(.035, .04, .04, navy, s * .7045, 1, t * .58)
    }
    glass(1.4, 2.25, .016, sea, 0, 1.245, -.725)
    b(.17, .54, .05, navy, -.56, 1.27, -.692)
    glow(.13, .09, .01, sea, -.56, 1.45, -.662)
    for (const y of [1.13, 1.28]) glow(.065, .065, .01, sun, -.56, y, -.662)
  }

  // A twisting lantern with two clear panorama galleries.
  Piece.sky = (f) => {
    const { b, glow, glass, sign } = kit(f)
    const rod = f.rod.bind(f)
    const panel = (w, h, c, x, y, z, a = 0) =>
      f.as('glow', () => f.add(new THREE.PlaneGeometry(w, h), c, x, y, z, 0, 0, a))
    const sides = fn => repeat(4, i => f.at(0, 0, 0, i * q, () => fn(i)))
    function slab (r, y, h, c, edge = false) {
      const fill = (x, X, z, Z, color = c) => b(X - x, h, Z - z, color, (X + x) / 2, y + h / 2, (Z + z) / 2)
      fill(-r, r, -r, -2.75)
      for (const s of pair) fill(s < 0 ? -r : .85, s < 0 ? -.85 : r, -2.75, -1.05)
      fill(-r, r, -1.05, edge ? 2 : r)
      if (edge) {
        fill(-r, -2, 2, r, [blue, 0x102344])
        fill(-2, r, 2, r)
      }
    }
    slab(3.75, 0, .1, 0xffedda)
    slab(3.75, 4.6, .4, navy)
    slab(3.75, 25.6, .2, navy)
    slab(3.75, 25.8, .2, 0xf3e4d3, true)
    const bands = [5, 9, 13, 18, 22, 25.6]
    repeat(5, k => {
      const y = bands[k], h = bands[k + 1] - y
      if (k) slab(3.61, y, .14, blue)
      f.at(0, y, 0, (k - 2) * .052, () => sides(i => {
        const clear = k % 2
        if (clear) {
          b(6.68, .28, .06, blue, 0, h - .14, 3.3)
          b(6.68, .31, .06, blue, 0, .36, 3.3)
          glow(6.66, .043, .025, sun, 0, h - .235, 3.34)
        }
        if (clear) glass(6.64, h, .03, 0x83dfff, 0, h / 2, 3.32)
        else b(6.64, h, .06, [0x15376b, 0x69bde0], 0, h / 2, 3.29)
        b(6.8, .15, .16, ice, 0, .075, 3.32)
        glow(6.74, .045, .04, sea, 0, .19, 3.35)
        repeat(9, j => {
          const x = (j - 4) * .82
          b(clear ? .085 : .054, h - .15, .09, clear ? blue : j % 4 ? 0x98cce6 : ice, x, (h + .15) / 2, 3.38)
          if (j === 8) return
          if (clear) {
            glow(.66, .05, .44, milk, x + .41, h - .025, 2.68)
            if (i && j % 3 === 1) b(.39, .85, .42, blue, x + .41, .565, 2.92)
          } else repeat(3, l => {
            const lit = (j * 7 + l * 3 + i + k) % 11
            panel(.75, h / 3 - .26, lit < 2 ? [0xffdf95, 0x80edff][lit] : [0x275586, 0x397bae, 0x529aca][(j + l + k) % 3], x + .41, (l + .5) * h / 3 + .05, 3.326)
          })
        })
        if (!clear) for (const t of [1, 2]) b(6.64, .065, .04, navy, 0, h * t / 3, 3.33)
        if (k === 2 && !(i % 2)) {
          for (const dy of [1, 4]) b(.7, .18, .1, navy, -2.36, dy, 3.37)
          b(.92, 8.8, .24, navy, -2.36, 2.55, 3.53)
          f.sign({ t: 'SHIBUYA SKY', down: true, at: [-2.36, 2.55, 3.675], w: .85, h: 8.5, bg: null, fg: '#ffffff' })
        }
        if (!k && !i) {
          b(2.9, 3.1, .1, navy, 0, 2, 3.37)
          b(3.1, 3.36, .15, navy, 0, 2, 3.49)
          f.sign({ t: '空の庭', at: [0, 2, 3.59], w: 2.96, h: 3.22, bg: '#167aff', kind: 'poster', icon: '🌇', sub: '展望台', band: '#f03268', rays: '#55dffa' })
        }
      }))
    })
    sides(() => glow(7.5, .06, .03, sea, 0, 25.7, 3.765))

    // The passing stars are flush with the inside lining.
    f.at(0, 0, -1.9, () => {
      const night = 0x0e1945
      for (const s of pair) {
        b(.14, 26, 1.7, night, s * .92, 13, 0)
        glass(.06, 2.52, 1.7, sea, s * .88, 27.26, 0)
      }
      b(1.98, 26, .14, night, 0, 13, -.92)
      glass(1.98, 2.52, .05, sea, 0, 27.26, -.875)
      for (const [lo, hi, open] of [[2.5, 9], [9, 13, true], [13, 18], [18, 22, true], [22, 26]]) {
        const wall = open ? glass : b
        wall(1.98, hi - lo, .1, open ? sea : night, 0, (lo + hi) / 2, .9)
      }
      sides(i => {
        for (let y = 3; y < 26; y += 1.5) panel(1.69, .055, y % 3 ? sea : milk, 0, y, .847)
        for (const y of [...(i === 0 ? [] : [1.53]), 4, 7, 14, 16, 23]) {
          const pts = [-.68, -.38, -.08, .36, .67].map((x, j) => [x, y + Math.sin(j * 4 + i + y) * .49])
          pts.forEach(([x, v], j) => {
            panel(.078, .078, j % 2 ? milk : sea, x, v, .844, .785)
            if (!j) return
            const [u, w] = pts[j - 1]
            panel(Math.hypot(x - u, v - w), .013, 0x6396ff, (x + u) / 2, (v + w) / 2, .846, Math.atan2(v - w, x - u))
          })
        }
      })
      b(1.98, .1, .1, blue, 0, .05, .9)
      b(1.98, 4.5, .72, blue, 0, 2.35, -1.35)
      for (const y of [.1, 26]) {
        for (const s of pair) {
          b(.34, 2.4, .1, blue, s * .82, y + 1.2, .9)
          glow(.045, 2.4, .016, sea, s * .69, y + 1.2, .958)
        }
        b(1.98, .28, .1, navy, 0, y + 2.54, .9)
        sign(y === 26 ? '↓  LOBBY' : '↑  SKY', 0, y + 2.54, .974, 1.14, .23)
        b(.15, .34, .045, navy, .85, y + 1.15, .973)
        glow(.085, .085, .012, sun, .85, y + 1.15, 1.002)
      }
      for (const s of pair) for (const z of [-.95, .78]) b(.1, 2.52, .13, ice, s * .96, 27.26, z)
      b(2.2, .18, 2.05, navy, 0, 28.61, -.075)
      glow(1.63, .02, 1.63, sea, 0, 28.51, 0)
      rod(.09, .2, .36, ice, 0, 28.88, 0)
      rod(.028, .05, .92, navy, 0, 29.52, 0)
      glow(.11, .12, .11, rose, 0, 30.04, 0)
    })

    // Concourse
    sides(i => {
      if (i) b(7.34, 4.5, .12, [blue, 0x14365b], 0, 2.35, 3.67)
      else {
        for (const s of pair) glass(2.58, 3.2, .06, sea, s * 2.36, 1.7, 3.67)
        b(7.3, 1.3, .12, navy, 0, 3.95, 3.67)
      }
      repeat(5, j => {
        if (j === 2 && !(i % 2)) return
        b(.14, 4.5, .21, ice, (j - 2) * 1.78, 2.35, 3.67)
      })
      glow(6.5, .03, .08, milk, 0, 4.585, 3.1)
    })
    for (const s of pair) {
      b(.13, 3.2, .2, navy, s * 1.07, 1.7, 3.67)
      glow(.09, .03, 4.35, sea, s * 1.12, 4.585, 1.12)
      b(.04, .005, 4.5, blue, s * .78, .1025, 1.3)
    }
    b(6, .16, .76, ice, 0, 3.22, 3.8)
    glow(5.92, .05, .02, sea, 0, 3.22, 4.19)
    sign('SHIBUYA SKY', 0, 3.93, 3.81, 5.4, .77)
    function garden (x, y, z, w) {
      b(w, .44, .42, [navy, blue], x, y + .22, z)
      b(w, .06, .44, wood, x, y + .47, z)
      repeat(9, i => {
        const h = .23 + (i * 7 % 5) * .085
        b(.13, h, .14, [0x148676, i % 2 ? 0xa8ed65 : 0x43dfaa], x + (i - 4) * w / 11, y + .46 + h / 2, z + Math.sin(i * 4) * .1, .19, 0, Math.sin(i) * .29)
      })
    }
    garden(-2.52, .1, -3.25, 1.55)
    garden(2.75, .1, 3.19, 1.23)
    f.at(-3.47, .1, -.97, q, () => {
      b(3.75, 2.1, .07, blue, 0, 2.32, -.11)
      b(3.95, 2.23, .16, navy, 0, 2.32, 0)
      panel(3.8, 2.08, [0xff7e73, 0x573cc3], 0, 2.32, .085)
      f.as('glow', () => f.add(new THREE.CircleGeometry(.43, 24), sun, .86, 2.66, .09))
      repeat(18, i => {
        const h = .3 + (i * 13 % 8) * .096
        panel(.22, h, i % 2 ? navy : blue, (i - 8.5) * .208, 1.28 + h / 2, .1 + i * .0004)
        for (const v of [.11, .23]) panel(.12, .04, milk, (i - 8.5) * .208, 1.28 + h - v, .12)
      })
      for (const s of pair) panel(.07, 1.54, rose, -.46 + s * .13, 2.06, .13, s * .17)
      for (const v of [2.15, 2.66]) panel(.36, .085, milk, -.46, v, .14)
      sign('TOKYO', -1.19, 3, .17, 1.05, .34)
      b(2.42, .32, .5, wood, 0, .16, .35)
      b(2.5, .53, .12, 0x16869e, 0, .63, .1)
      for (const s of pair) b(1.23, .14, .57, 0x40dacf, s * .63, .39, .45)
    })
    f.at(-2.36, .1, 1.8, () => {
      b(1.45, .69, 1.24, [navy, blue], 0, .345, 0)
      glow(1.46, .04, 1.25, sea, 0, .71, 0)
      b(1.5, .06, 1.3, ice, 0, .76, 0)
      glass(1.47, .68, 1.27, 0x99edff, 0, 1.13, 0)
      b(.18, .01, 1.21, 0x229ed6, .19, .795, 0, 0, -.14)
      f.as('small', () => repeat(6, i => repeat(5, j => {
        if (i === 3 || (i === 2 && j === 2)) return
        const h = .06 + ((i * 7 + j * 3) % 11) * .023
        b(.145, h, .15, [blue, [ice, sun, sea][(i + j) % 3]], (i - 2.5) * .222, .79 + h / 2, (j - 2) * .217)
      })))
      rod(.015, .104, .54, rose, -.11, 1.06, 0)
      for (const y of [1.06, 1.21]) b(.15, .042, .14, ice, -.11, y, 0)
      sign('東京', 0, .48, .65, .68, .3)
    })
    f.at(2.4, .1, -1.64, () => {
      b(1.83, .91, .6, wood, 0, .455, 0)
      repeat(12, j => b(.055, .86, .034, 0xb96640, (j - 5.5) * .15, .43, .317))
      b(1.96, .09, .74, ice, 0, .955, 0)
      sign('TICKETS', 0, .57, .36, 1.32, .34, '#15335a')
      b(.43, .35, .16, navy, .45, 1.175, 0)
      panel(.35, .22, sea, .45, 1.19, .085)
      b(.3, .08, .19, rose, -.38, 1.04, .1)
      b(.23, .014, .13, milk, -.38, 1.087, .1)
      b(2, .47, .14, navy, 0, 2.85, 0)
      sign('チケット', 0, 2.85, .095, 1.74, .4)
      for (const s of pair) b(.03, 1.415, .03, sun, .8 * s, 3.7925, 0)
    })
    f.at(3.48, .1, .99, -q, () => {
      b(1.98, 2.1, .1, blue, 0, 1.1, -.085)
      b(2.1, 2.24, .08, navy, 0, 1.12, 0)
      sign('空のおみやげ', 0, 2.02, .07, 1.9, .32)
      repeat(3, j => {
        const y = .48 + j * .49
        b(2.14, .06, .44, wood, 0, y, .19)
        repeat(6, i => {
          const x = (i - 2.5) * .324
          const c = [rose, sun, sea, 0xbb98ff][(i + j) % 4]
          b(.24, .3, .18, c, x, y + .18, .21)
          b(.14, .095, .01, milk, x, y + .19, .305)
          b(.04, .1, .04, c, x, y + .38, .21)
        })
      })
    })

    // Roof garden
    f.at(0, 26, 0, () => {
      function rail (a, lo, hi, h = 1.17) {
        f.at(0, 0, 0, a, () => {
          const x = (lo + hi) / 2
          glass(hi - lo, h, .02, 0xbdf7ff, x, h / 2, 3.6)
          b(hi - lo, .034, .04, h > 1.2 ? sea : ice, x, h, 3.6)
          b(hi - lo, .085, .06, blue, x, .0425, 3.6)
        })
      }
      rail(0, -3.6, -2, 1.68)
      rail(0, -2, 3.6)
      rail(-q, 2, 3.59, 1.68)
      rail(-q, -3.59, 2)
      rail(q, -3.59, 3.59)
      rail(2 * q, -3.6, 3.6)
      f.as('small', () => repeat(9, j => {
        const v = (j - 4) * .75
        b(.009, .002, j === 4 ? 4.64 : v < -2 ? 5.6 : 7.2, 0xc2babe, v, 0, j === 4 ? 1.28 : v < -2 ? -.8 : 0)
        if (v >= 0 || v < -2.75) b(v > 2 ? 5.6 : 7.2, .003, .009, 0xc2babe, v > 2 ? .8 : 0, 0, v)
      }))
      f.add(new THREE.RingGeometry(1.15, 1.24, 48), blue, 0, .006, .94, -q)
      f.sign({ t: 'H', at: [0, .009, .94], rx: -q, w: 1.65, h: 1.74, bg: null, fg: '#173765' })
      f.at(-2.8, 0, 2.8, () => sides(() => glow(1.56, .008, .028, sea, 0, .004, .78)))
      f.at(-2.8, 0, 3.48, 2 * q, () => {
        b(1.48, .31, .05, navy, 0, .155, 0)
        sign('SKY EDGE', 0, .155, .05, 1.34, .25)
      })
      function post (x, z, h) {
        rod(.12, .21, .09, navy, x, .045, z)
        rod(.046, .068, h - .09, ice, x, (h + .09) / 2, z)
      }
      post(-1.85, 1.76, 1.29)
      f.at(-1.85, 1.29, 1.76, -.75, () => {
        b(.32, .05, .12, navy, 0, .025, 0)
        for (const s of pair) b(.042, .17, .1, rose, s * .14, .135, 0)
        b(.234, .135, .035, navy, 0, .1175, 0)
        panel(.2, .11, sea, 0, .12, .02)
      })
      post(.85, 3.13, 1.32)
      b(.24, .3, .2, blue, .85, 1.11, 3.09)
      b(.1, .018, .01, sun, .85, 1.16, 2.985)
      f.turn(.85, 1.44, 3.13, -.11, 0, 0, () => {
        rod(.16, .125, .5, sun, 0, 0, 0, q)
        rod(.175, .175, .07, navy, 0, 0, .285, q)
        rod(.14, .14, .01, sea, 0, 0, .325, q)
        rod(.07, .07, .14, navy, 0, 0, -.32, q)
      })
      post(-3.04, 1.03, .94)
      rod(.33, .3, .072, sun, -3.04, .976, 1.03)
      rod(.294, .294, .018, navy, -3.04, 1.021, 1.03)
      f.at(-3.04, 1.03, 1.03, () => {
        repeat(16, j => f.at(0, 0, 0, j * q / 4, () => b(.015, .008, j % 4 ? .035 : .076, milk, 0, .004, .24)))
        for (const s of pair) rod(0, .04, .2, s > 0 ? rose : ice, 0, .04, s * .1, s * q)
      })
      for (const x of [-3.08, -2.06]) f.at(x, 0, -2.05, () => {
        for (const s of pair) {
          b(.82, .065, .06, ice, 0, .56, s * .96)
          for (const t of pair) b(.05, .53, .05, navy, t * .38, .265, s * .96)
        }
        f.as('small', () => {
          for (const s of pair) f.turn(0, .46, s * .48, -s * .203, 0, 0, () => {
            repeat(11, i => b(.022, .016, .98, ice, (i - 5) * .074, 0, 0))
            repeat(10, i => b(.76, .018, .017, sea, 0, .01, i * .096 - .44))
          })
        })
        b(.62, .11, .29, x < -3 ? rose : sun, 0, .59, -.74, .203)
      })
      for (const z of [.84, 1.81]) f.at(2.83, 0, z, -q, () => {
        for (const s of pair) b(.07, .34, 1.04, navy, s * .27, .17, 0)
        b(.68, .1, 1.27, wood, 0, .39, 0)
        b(.62, .07, 1.14, milk, 0, .475, 0)
        b(.66, .73, .1, 0x25bac4, 0, .78, -.44, -.42)
        b(.51, .17, .1, milk, 0, .99, -.418, -.42)
      })
      garden(2.86, 0, 3.17, 1.23)
      garden(-2.53, 0, .04, 1.62)
      f.at(2.36, 0, -2.89, () => {
        b(1.91, .98, .54, [0x963e39, wood], 0, .49, 0)
        b(2.08, .09, .68, navy, 0, 1.025, 0)
        glow(2, .035, .015, sun, 0, .94, .277)
        sign('SORA BAR', 0, .66, .295, 1.32, .26)
        for (const s of pair) {
          post(s * .49, 1.02, .65)
          rod(.242, .232, .11, rose, s * .49, .705, 1.02)
          b(.042, .51, .042, navy, s * .89, 1.325, 0)
          f.as('glow', () => rod(.12, .17, .24, milk, s * .89, 1.7, 0))
          rod(.076, .058, .17, sea, s * .44, 1.155, .13)
          b(.012, .16, .012, rose, s * .45, 1.27, .13, 0, 0, .19)
        }
      })
    })
  }
})()

