/* global THREE, Shapes, Planet */
'use strict'
window.Shore = (() => {
  const P = Math.PI, H = P / 2, { sin, cos } = Math, sides = [-1, 1]
  const W = [0xc1e5f5, 0xfffaf2], B = [0x5b8fd6, 0x78bce8], N = [0x24466b, 0x517ca5], G = [0xc4884d, 0xeac477]
  const L = [0x4f9a78, 0xa9dca0], R = [0xdb7997, 0xf6b3c1], D = [0xc9a57c, 0xefdcbc], A = [0xffba73, 0xfff7cc], stone = [0x536986, 0xabbecb]
  const each = (n, fn) => { for (let i = 0; i < n; i++) fn(i, i * 2 * P / n) }
  // Small turned parts and eased boards
  const bead = (f, c, x, y, z, w, h = w, d = w, r = 0, n = 6) => f.add(new THREE.SphereGeometry(1, n, n===6?3:n/2+1), c, x, y, z, 0, 0, r, { scale:[w, h, d] })
  const pin = (f, c, x, y, z, r, h, a = 0, b = 0) => f.add(new THREE.CylinderGeometry(r, r, h, 6, 1, true), c, x, y, z, a, 0, b)
  function board (f, c, x, y, z, w, h, d, a = 0, r = 0) {
    const u = w/2, v = h/2, k = Math.min(u, v, .026)
    f.plate([[-u+k, -v], [u-k, -v], [u, k-v], [u, v-k], [u-k, v], [k-u, v], [-u, v-k], [-u, k-v]], d, c, x, y, z, a, 0, r, 0)
  }
  // Ruled surfaces for canvas, lapstrakes and trim
  function strip (f, c, n, at) {
    const p = [], ix = [], geo = new THREE.BufferGeometry()
    for (let i = 0; i<=n; i++) {
      const j = i*2; p.push(...at(i/n, 0), ...at(i/n, 1))
      if (i) ix.push(j-2, j-1, j, j, j-1, j+1)
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(ix); geo.computeVertexNormals(); f.add(geo, c)
  }
  function rose (f, x, y, z, i, s = 1) {
    f.at(x, y, z, 0, s, () => {
      for (const k of sides) bead(f, L, k*.128, -.045, 0, .073, .18, .052, -k*.94)
      each(5, (j, a) => bead(f, [B, W, R][i%3], cos(a)*.068, sin(a)*.068, .06, .099, .079, .09, a+.6))
      bead(f, [N, D, R][i%3], 0, 0, .14, .065, .055, .041, .5)
    })
  }
  // Brass-crowned lantern
  function lamp (f, x, y, z, s = 1) {
    f.at(x, y, z, 0, s, () => {
      f.rod(.18, .11, .09, N, 0, -.19, 0); f.as('glow', () => bead(f, A, 0, 0, 0, .16, .23, .16, 0, 10))
      each(4, (_, a) => pin(f, G, .145*cos(a), 0, .145*sin(a), .013, .35))
      f.rod(.06, .215, .14, B, 0, .23, 0); bead(f, G, 0, .33, 0, .055)
    })
  }
  function crossings (S) {
    // Birch pier, reaching over the sand to the grass so that one can walk onto it, and the bridge with a curved apron
    for (const bridge of [false, true]) each(bridge?9:12, n => { const i = bridge?n:n-2; S.put(bridge?20.5+i:2.5, bridge?5:11.5+i, bridge?H:0, f => {
      const w = bridge?1:1.5, rise = t => bridge ? .37*sin(P*(i+t)/9):0
      each(4, j => {
        const z = j*.25-.375
        board(f, bridge?W:j%2?D:[0xb88f6c, 0xe6ccab], 0, -.073, z, 2*w, .146, .242)
        for (const k of sides) bead(f, G, k*(w-.14), 0, z, .021, .009, .021)
      })
      for (const k of sides) {
        const x = k*(bridge?1.5:1.6), h = .78+rise(.5)
        board(f, bridge?W:D, k*(w-.12), -.29, 0, .16, .32, 1.02)
        if (bridge) {
          board(f, W, k*1.23, -.16, 0, .65, .14, .21)
          board(f, W, x, -.83+rise(.5)*1.6, 0, .19, .32, 1.04, -1.6*(rise(1)-rise(0)))
          for (const y of [.32, .76]) pin(f, W, x, y+rise(.5), 0, .053, 1.04, H-rise(1)+rise(0))
        } else if (i<0) { if (i===-1) f.rod(.08, .1, 1.5, D, k*1.3, -.85, 0); continue } else if (i%2 && i!==9) continue
        const base = bridge?-1:-3; f.rod(.08, .115, h-base, bridge?W:D, x, (h+base)/2, 0); bead(f, bridge?W:B, x, h+.045, 0, .105)
        f.rod(.1, .1, .062, G, x, h-.06, 0)
        if (!bridge && i<9) {
          const d = i===8?1:2
          f.tube([[x, .68, 0], [x, .44, d/2], [x, .68, d]], .032, D)
        }
      }
    }, i<0?{y:.001}:{}) })
    for (const x of [.5, 4.5, 23.5, 27.5]) for (const z of x<5?[13.5, 20.5]:[3.5, 6.5]) S.put(x, z, 0, f => {
      f.rod(.062, .11, 4.14, N, 0, -.93, 0); lamp(f, 0, 1.22, 0, .74); f.rod(.13, .13, .11, G, 0, .12, 0); pin(f, G, 0, 1.53, 0, .012, .16)
    })
    // Diamond trellis and climbing roses
    S.put(2.5, 10.6, 0, f => {
      for (const k of sides) {
        f.shade(.32, k*1.78)
        for (const z of [-.21, .21]) f.rod(.057, .075, 2.15, W, k*1.79, 1.075, z)
        each(6, i => {
          for (const a of sides) pin(f, W, k*1.79, .18+i*.35, 0, .026, .55, a*.875)
          rose(f, k*1.78, .33+i*.34, .19*cos(i*3), i, 1.16)
        })
      }
      for (const z of [-.21, .21]) f.ring(1.79, .063, W, 0, 2.14, z, 0, 0, 0, P)
      each(17, i => {
        const a = i*P/16, x = 1.79*cos(a), y = 2.14+1.79*sin(a)
        pin(f, W, x, y, 0, .03, .45, H); rose(f, x, y, .17, i, 1.34); rose(f, x, y, -.22, i+1, .92)
      })
      f.star(.23, G, 0, 4.06, .28)
    })
    // Strings of lights, each hung in one piece between what holds it: the lamps of the pier, the arch, posts on the lawn, the parasol, the eaves
    for (const [x, z] of [[.1, 3.7], [6.1, 5]]) S.put(x, z, 0, f => { f.shade(.2); f.rod(.04, .062, 3.3, N, 0, 1.6, 0); f.rod(.1, .1, .05, G, 0, 3.2, 0); bead(f, B, 0, 3.32, 0, .1) })
    const land = (x, z) => S.ground ? S.ground(x, z)-64 : 0
    for (const [x,z,h,X,Z,Y,n] of [[.5,13.5,1.58,.5,20.5,1.58,10],[4.5,13.5,1.58,4.5,20.5,1.58,10],[3.77,10.6,3.4,6.1,5,3.2,9],[6.1,5,3.2,8.2,-1.2,2.95,9],[1.23,10.6,3.4,.1,3.7,3.2,10],[.1,3.7,3.2,.5,-3.5,2.5,10]]) {
      const pier = z > 13, mx = (x+X)/2, mz = (z+Z)/2, at = (a, b, y) => Planet.bend(new THREE.Vector3(a, 64+y+(pier ? 0 : land(a, b)), b)), one = at(x, z, h), other = at(X, Z, Y)
      S.put(mx, mz, 0, f => {
        const back = new THREE.Matrix4(); Planet.frame(mx, 64.001, mz, back); back.invert()
        const p = Array.from({ length: n+1 }, (_, i) => { const q = one.clone().lerp(other, i/n).applyMatrix4(back); return [q.x-mx, q.y-64.001-.3*4*i/n*(1-i/n), q.z-mz] })
        f.tube(p, .014, N); p.slice(1, -1).forEach(([a, b, c], i) => { pin(f, G, a, b-.04, c, .025, .09); f.as('glow', () => bead(f, [A, W, R][i%3], a, b-.119, c, .057, .076, .057)) })
      }, {y: .001})
    }
  }
  function beach (S, rnd) {
    const sand = {y:-1}
    // Scalloped parasol
    S.put(-7, 11.6, 0, f => {
      f.shade(1.85); pin(f, D, 0, 1.4, 0, .05, 2.8); bead(f, G, 0, 2.81, 0, .09)
      each(12, (i, a) => {
        const c = i%2?W:B, pt = (u, r, y) => [r*cos(a+u*P/6), y, r*sin(a+u*P/6)]
        each(4, j => strip(f, c, 5, (u, k) => { const v = (j+k)/4; return pt(u, .01+1.89*v, 2.8-.61*v*v+.04*sin(P*u)) }))
        strip(f, c, 6, (u, k) => pt(u, 1.9, 2.19+.04*sin(P*u)-k*(.08+.18*sin(P*u))))
        bead(f, G, ...pt(0, 1.9, 2.1), .045)
      })
    }, sand)
    // Sling chair with folded towel
    S.put(-8.6, 12.6, .15, f => {
      f.shade(.57, 0, 0, 1.14)
      for (const x of [-.42, .42]) for (const k of sides) pin(f, D, x, .2, .22, .043, 1.46, k*1.29)
      for (const [y, z, d, a] of [[.39, .35, 1.3, 0], [.71, -.625, .92, .78]]) {
        f.soft(.95, .14, d, .067, W, 0, y, z, a)
        f.turn(0, y, z, a, 0, 0, 1, () => each(5, i => board(f, B, i*.18-.36, .07, 0, .088, .006, d-.06)))
      }
      f.soft(.73, .17, .29, .08, W, 0, 1, -.7, .78); f.soft(.72, .04, .38, .02, R, 0, .484, .8)
      each(9, i => pin(f, W, i*.077-.31, .416, 1, .012, .16))
    }, sand)
    // Life ring and its grab line
    S.put(-5.2, 12.8, 0, f => {
      f.shade(.69); f.ring(.635, .015, D, 0, .16, 0, H)
      each(12, (i, a) => { f.ring(.46, .169, i%2?W:R, 0, .17, 0, H, 0, a, P/6); bead(f, G, .62*cos(a), .17, .62*sin(a), .035) })
    }, sand)
    // Surfboard and fan shell marker
    S.put(-11.4, 11.6, .5, f => {
      f.shade(.47); bead(f, B, 0, .85, 0, .39, 1.34, .096, -.12, 20); each(9, i => bead(f, G, .14, .36+i*.1, .09, .019))
      f.turn(0, .85, 0, 0, 0, -.12, 1, () => { bead(f, W, 0, 0, .04, .13, 1.32, .06, 0, 16); f.star(.145, G, 0, .69, .1) })
    }, sand)
    const shell = f => { each(9, i => { const a = (i-4)*.25; bead(f, i%2?R:W, -.21*sin(a), .21*cos(a), 0, .079, .29, .075, a) }); bead(f, G, 0, 0, .06, .084) }
    S.put(-6, 10.6, 0, f => { f.shade(.26); pin(f, D, 0, .52, 0, .055, 1.04); f.at(0, .87, .071, 0, 1, shell) }, sand)
    // Pails, fishing tackle and picnic
    for (const fish of [false, true]) S.put(fish?1.5:-9.8, fish?19.6:11.4, 0, f => {
      f.shade(.47); f.rod(.158, .119, .29, fish?B:R, 0, .15, 0); f.rod(.166, .166, .036, W, 0, .29, 0)
      f.tube([[-.15, .26, 0], [0, .46, -.12], [.15, .26, 0]], .012, G)
      f.at(0, 0, -.43, 0, 1, () => {
        f.shade(.33); f.soft(.53, .32, .29, .055, fish?N:D, 0, .16, 0); board(f, fish?B:R, 0, .29, 0, .55, .074, .31)
        f.tube([[-.15, .3, 0], [-.1, .49, 0], [.1, .49, 0], [.15, .3, 0]], .021, D); f.star(.055, G, 0, .19, .16)
      })
      if (fish) {
        for (const k of sides) bead(f, B, k*.072, .44, 0, .056, .163, .035, -k*.56)
        bead(f, W, .28, .081, .08, .07, .09, .07); bead(f, R, .28, .144, .08, .064); pin(f, N, .28, .2, .08, .009, .13)
      } else {
        pin(f, D, .23, .24, 0, .022, .48, 0, -.31); board(f, B, .17, .08, 0, .14, .16, .04, 0, -.31); f.ring(.055, .014, B, .31, .5, 0)
        f.rod(.083, .067, .21, A, -.31, .11, 0); f.as('glass', () => f.rod(.095, .075, .24, W, -.31, .12, 0)); pin(f, R, -.32, .26, 0, .011, .29, 0, .32)
        each(3, i => board(f, W, -.35+i*.04, .23, 0, .04, .054, .045, 0, i))
      }
    }, fish?{}:sand)
    // Tide line
    each(24, i => {
      const a = (i+.25+rnd()*.5)/24*(P-.36)+(i>=12?.36:0), x = 3+15.6*cos(a), z = 18-8.4*sin(a)
      if (Math.hypot(x+8.6, z-12.6) > 1.5) S.put(x, z, rnd()*6, f => { // (not under the sling chair)
        f.shade(.23)
        if (i%4===0) f.turn(0, .05, 0, H, 0, 0, .47, shell)
        if (i%4===1) { f.star(.18, R, 0, .045, 0, H); each(5, (_, b) => bead(f, D, .09*sin(b), .09, .09*cos(b), .022)) }
        if (i%4===2) {
          bead(f, L, 0, .05, 0, .19, .06, .079); bead(f, D, 0, .14, 0, .12, .12, .085)
          each(14, j => bead(f, G, .007*j*cos(j*.67), .14+.007*j*sin(j*.67), .083-j*.002, .015))
        }
        if (i%4===3) { pin(f, D, 0, .05, 0, .058, .56, H); pin(f, D, .06, .07, .05, .03, .22, 0, -1); bead(f, G, 0, .05, .28, .053, .053, .01) }
      }, {y:-1, s:.74+rnd()*.55})
    })
    // Corked letter
    S.put(-9.8, 15.5, .7, f => {
      f.shade(.18, 0, 0, .37); f.turn(0, .11, 0, H, 0, 0, 1, () => {
        f.as('glass', () => f.lathe([[0, -.24], [.106, -.22], [.11, .1], [.05, .17], [.05, .27]], L, 0, 0, 0))
        f.rod(.045, .045, .11, D, 0, .29, 0); f.rod(.063, .063, .29, W, 0, -.052, 0); f.rod(.067, .067, .04, R, 0, -.05, 0)
      })
    }, sand)
  }
  function bay (S) {
    // Seal and the two gull perches
    for (const [x, z, h] of [[13, 20.5, .6], [-16, 20, 3], [22, 17, 2.3]]) S.put(x, z, 0, f => {
      f.shade(1.3); f.rock(1.34, h, 1, stone, 0, 0, 0, {edged:false, rough:.14})
      each(5, (_, a) => f.rock(.46, .42, .44, stone, 1.15*cos(a), .09, .88*sin(a), {edged:false, seed:a}))
      if (x===13) sleeper(f, h, false)
      else {
        bead(f, L, 0, h-.12, 0, .91, .24, .74, 0, 12)
        each(11, (_, a) => bead(f, L, .62*cos(a), h+.07, .46*sin(a), .043, .175, .054, cos(a)))
        for (const k of sides) f.at(k*.32, h+.1, 0, k*.91, 1, () => {
          bead(f, W, 0, .12, 0, .13, .14, .29); bead(f, W, 0, .27, .18, .121); bead(f, G, 0, .26, .309, .045, .04, .108)
          for (const b of sides) { bead(f, N, b*.085, .29, .26, .019); bead(f, stone, b*.11, .15, -.06, .048, .093, .24) }
        })
      }
    }, {y:-1.1})
    // Drifting bells and luminous skirts
    each(3, (i, a) => S.mover(g => {
      g.visible = false; g.add(Shapes.form(f => f.as('glow', () => each(3, (j, b) => f.at(cos(b), .35*j, sin(b), 0, .86+j*.1, () => {
        const c = [R, W, B][(i+j)%3]
        bead(f, c, 0, 0, 0, .225, .178, .225, 0, 10)
        each(6, (_, u) => { const x = .147*cos(u), z = .147*sin(u); bead(f, W, x, -.084, z, .077); pin(f, c, x, -.233, z, .012, .31+.09*sin(u), .21) })
      })))))
      return (t, dt, night) => { g.visible = night>=.1; g.position.set(4+4*cos(a+t*.05), .45+.106*sin(t+a), 17+4*sin(a+t*.05)); g.rotation.y = t*.13 }
    }))
    // Lapstrake dinghy, fine forward and broad aft
    return S.mover(g => {
      g.position.set(9, -1.05, 16.6); g.add(Shapes.form(f => {
        const width = u => .625*Math.max(0, sin(P*u))**.63*(.815+.35*u)
        for (const k of sides) {
          each(5, j => strip(f, [N, B, W, B, G][j], 32, (u, b) => [k*width(u)*(.55+j*.093+.078*b), -.18+.11*(j+b)+.12*(2*u-1)**4, 3*u-1.5]))
          strip(f, D, 32, (u, b) => [k*width(u)*b, .26, 3*u-1.5])
          for (const z of [-.48, .42]) { pin(f, D, k*.59, .24, z, .016, .22); bead(f, W, k*.61, .134, z, .072, .145, .074) }
        }
        f.soft(1.19, .075, .29, .036, D, 0, .305, 0); pin(f, D, 0, 1.62, -.45, .041, 2.76); bead(f, G, 0, 3, -.45, .063)
        f.at(0, 0, -.45, -H, 1, () => {
          f.plate([[.06, .64], [1.59, .64], [.06, 2.74]], .026, W); f.plate([[-.08, .57], [-.91, .47], [-.08, 2.39]], .022, W)
          for (const k of sides) { f.star(.21, B, .49, 1.46, k*.034); for (const y of [.77, .954]) board(f, B, .7, y, k*.038, 1.24, .088, .008) }
          pin(f, D, .8, .58, 0, .029, 1.65, 0, H); f.plate([[0, 3], [.54, 2.91], [.02, 2.79]], .014, R)
        })
      }))
    })
  }
  // Closed eyes, little paws
  function sleeper (f, y, cat) {
    f.at(0, y, 0, 0, cat ? .72:1, () => {
      const c = cat?D:W
      bead(f, c, -.14, .19, 0, .65, .276, .34, 0, 12); bead(f, c, .32, .32, .11, .326, .29, .29, 0, 12)
      for (const k of sides) {
        bead(f, c, k*.31, .074, .28, .185, .08, .126); bead(f, N, .32+k*.13, .33, .369, .054, .014, .016, k*.13)
        bead(f, R, .32+k*.166, .278, .345, .048, .023, .015)
        if (cat) f.cone(.108, .23, G, .32+k*.174, .59, .11, 0, 0, -k*.29)
        else bead(f, W, -.78, .18, k*.124, .23, .075, .127, .34)
      }
      bead(f, N, .32, .278, .406, .042, .029, .025)
      if (cat) f.tube([[-.54, .2, 0], [-.75, .1, .22], [-.51, .08, .42], [.01, .09, .41]], .09, G, .05)
    })
  }
  function street (S) {
    // Barrel roof, timetable and soda cooler
    S.put(36.5, 9.4, P, f => {
      f.shade(2, 0, 0, .96); f.as('glass', () => board(f, W, 0, 1.23, -.9, 4, 2.39, .04))
      for (const k of sides) {
        for (const z of [-.91, .91]) pin(f, W, k*1.98, 1.18, z, .066, 2.36)
        pin(f, N, k-.3, .244, -.35, .074, .486); f.as('glass', () => board(f, B, k*1.98, 1.21, -.3, .04, 2.24, 1.19))
      }
      const roof = (u, x) => [x, 2.7-.38*(2*u-1)**2, 2*u-1]
      f.as('glass', () => strip(f, W, 18, (u, b) => roof(u, b*4.1-2.05)))
      each(6, i => f.tube(Array.from({length:5}, (_, j) => roof(j/4, i*.8-2)), .046, W))
      for (const k of sides) board(f, W, 0, 2.32, k, 4.1, .132, .1)
      f.soft(2.6, .11, .55, .052, D, -.3, .475, -.35); board(f, D, -.3, .83, -.65, 2.6, .38, .08)
      board(f, W, -.52, 1.61, -.84, .78, .87, .046); each(6, i => board(f, i?B:N, -.52, 1.91-i*.116, -.806, .62, .043, .02))
      f.soft(.76, 1.83, .78, .08, B, 1.49, .915, -.36); f.as('glow', () => board(f, A, 1.49, 1.22, .04, .637, .92, .04))
      each(12, i => f.rod(.044, .057, .196, [R, L, B][i%3], 1.26+i%4*.15, .94+.28*Math.floor(i/4), .088))
      board(f, N, 1.49, .35, .043, .48, .18, .053); bead(f, G, 1.72, .62, .052, .055)
      each(15, i => rose(f, i*.267-1.89, 2.38+.07*cos(i), 1, i)); each(7, i => rose(f, 1.91-.08*sin(i), 2.24-.17*i, .99, i, .76))
    })
    // Round bus marker and silvered mirror
    for (const [x, z, c] of [[38.9, 7.4, B], [31.5, 7.5, [0x894d42, 0xd09663]]]) S.put(x, z, P, f => {
      f.shade(.32); f.rod(.045, .083, 2.38, c, 0, 1.19, 0); f.rod(.36, .36, .12, c, 0, 2.22, 0, H); bead(f, W, 0, 2.22, .06, .31, .31, .071, 0, 12)
      if (c===B) f.star(.181, B, 0, 2.22, .13); else for (const y of [2.24, 2.36]) bead(f, B, .02, y, .13, .21, .023, .012, .57)
    })
    // Twin lanterns and bunting
    for (const x of [33.5, 40.5]) S.put(x, 3.5, 0, f => {
      f.shade(.44); f.lathe([[.24, 0], [.22, .26], [.106, .52], [.069, 5.72], [0, 6]], N, 0, 0, 0)
      for (const k of sides) { f.tube([[0, 5, 0], [k*.48, 5.69, 0], [k*.91, 5.62, 0], [k, 5.46, 0]], .047, G); lamp(f, k, 5, 0, 1.34) }
      if (x<35) f.at(-.59, 0, .21, 0, 1, () => { f.shade(.62); sleeper(f, 0, true) })
    })
    each(14, i => S.put(33.75+i*.5, 3.5, 0, f => {
      pin(f, N, 0, 0, 0, .013, .53, 0, H+.32*cos(P*i/14)); f.plate([[-.18, 0], [.18, 0], [0, -.47]], .012, [B, R, G, W][i%4], 0, 0, 0, .17)
    }, {y:5-.7*sin(P*(i+.5)/14)}))
    // Hydrangeas and step-through bicycle
    for (const [x, z] of [[31, 8.4], [33.2, 10.2], [41.4, 8], [40, 1.4], [35, .4], [31.6, 1.8]]) S.put(x, z, x, f => {
      f.shade(.73); f.rock(.78, .57, .64, L, 0, .09, 0, {edged:false}); each(7, (i, a) => f.at(.52*sin(a), .48+.1*sin(i*4), .46*cos(a), a, 1, () => rose(f, 0, 0, 0, i)))
    })
    S.put(32.95, 8.55, .12, f => {
      f.shade(.97, 0, 0, .24)
      for (const x of [-.59, .59]) { f.ring(.326, .038, N, x, .36, 0); each(8, (_, a) => pin(f, W, x, .36, 0, .007, .64, 0, a/2)); bead(f, G, x, .36, 0, .057) }
      f.tube([[-.59, .36, 0], [0, .32, 0], [.43, .81, 0], [.59, .36, 0]], .033, B); f.tube([[-.59, .36, 0], [-.15, .76, 0], [0, .32, 0]], .034, B)
      bead(f, D, -.17, .83, 0, .17, .058, .087); pin(f, N, .42, .91, 0, .031, .34); pin(f, N, .42, 1.07, 0, .031, .48, H)
      f.rod(.21, .14, .25, D, .65, .9, 0); each(4, (_, a) => rose(f, .65+.12*cos(a), 1.09, .1*sin(a), 2, .64))
    })
  }
  function beacon (S) {
    // Helical paint follows the taper
    S.put(-12.5, -9.5, 0, f => {
      f.shade(1.65); f.rod(.94, 1.5, 9.66, W, 0, 4.83, 0); f.rod(1.52, 1.56, .29, N, 0, .145, 0)
      strip(f, B, 128, (u, b) => { const y = .35+u*7.42+b*1.69, r = 1.515-.058*y; return [r*sin(u*13), y, r*cos(u*13)] })
      board(f, N, 0, .81, 1.48, 1, 1.62, .14); f.rod(.5, .5, .14, N, 0, 1.62, 1.48, H); bead(f, G, .32, .94, 1.57, .073)
      each(5, i => pin(f, B, i*.17-.34, .85, 1.557, .017, 1.54)); f.star(.17, G, 0, 1.64, 1.57)
      each(7, i => f.at(0, 2.72+i, 0, i*1.48, 1, () => f.at(0, 0, 1.36-i*.058, 0, 1, () => {
        f.as('glow', () => board(f, A, 0, 0, 0, .39, .61, .082)); for (const k of sides) board(f, N, k*.29, 0, 0, .16, .66, .096)
        pin(f, W, 0, 0, .05, .023, .61); pin(f, W, 0, 0, .05, .023, .4, 0, H)
      })))
      // Gallery, Fresnel lamp and whale
      f.rod(1.46, 1, .34, N, 0, 9.61, 0); each(20, (_, a) => pin(f, W, 1.39*sin(a), 10.14, 1.39*cos(a), .032, .76))
      for (const y of [10.06, 10.51]) f.ring(1.39, .038, G, 0, y, 0, H)
      f.as('glass', () => f.rod(.89, .89, 1.48, W, 0, 10.52, 0)); f.as('glow', () => f.egg(.45, .71, .45, A, 0, 10.53, 0))
      each(8, (_, a) => pin(f, N, .89*sin(a), 10.52, .89*cos(a), .045, 1.52)); f.dome(1.04, B, 0, 11.26, 0); pin(f, G, 0, 12.53, 0, .04, .71)
      bead(f, G, .09, 12.78, 0, .43, .214, .083, 0, 14); bead(f, N, .31, 12.81, .058, .026)
      for (const k of sides) bead(f, G, -.396, 12.82+k*.067, 0, .17, .06, .05, -k*.59)
    }, {y:3})
    // Opposing night beams
    S.mover(g => {
      g.position.set(-12.5, 13.53, -9.5); g.visible = false
      g.add(Shapes.form(f => f.as('glass', () => { for (const k of sides) f.cone(1.62, 17, A, 0, 0, k*8.5, -k*H) })))
      g.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.opacity = .064 } })
      return (t, dt, night) => { g.visible = night>.25; g.rotation.y = t*.19 }
    })
  }
  return { build (S) { crossings(S); beach(S, Shapes.random(912)); street(S); beacon(S); const boat = bay(S); return { boat } } }
})()
