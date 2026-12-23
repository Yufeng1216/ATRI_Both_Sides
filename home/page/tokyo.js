/* global THREE, Shapes */
// Tokyo: houses and hardware of the old wooden quarters (also for tokyo_far.js), what moves on the near side,
// and the ground of both sides. The near side's plan is tokyo_plan.js, its sights tokyo_sights.js.
'use strict'
// Timber framing, hardware and planting shared by the two charts.
const Shitamachi = (() => {
  const { sin, cos, PI } = Math, H = PI / 2, pm = [-1, 1]
  const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i - (n - 1) / 2, i * PI * 2 / n))
  const oak = 0x985e41, beam = 0x573734, dark = 0x302f39, tile = 0x46576b, edge = 0x718799, plaster = 0xffe8bc, copper = 0x4da39a
  const verm = 0xe84a32, sun = 0xffbb48, bulb = [0xffb446, 0xfff5c2], leaves = [0x286855, 0x96be58], pane = [0x385064, 0x95c6c3]
  const shadow = (f, w, d = w) => f.at(0, 0, 0, 0, [w, 1, d], () => f.shade(.96))
  const cut = (f, path, d, c, x, y, z, a = 0) => f.plate(path, d, c, x, y, z, 0, a, 0, 0)
  // Low-sided turned parts and drawn cable
  const pin = (f, r, h, c, x, y, z, a = 0, b = 0, r2 = r) => f.add(new THREE.CylinderGeometry(r, r2, h, 9), c, x, y, z, a, 0, b)
  const oval = (f, c, x, y, z, w, h = w, d = w, a = 0) => f.add(new THREE.SphereGeometry(1, 8, 5), c, x, y, z, 0, 0, a, { scale: [w, h, d] })
  function wire (f, path, r, c = dark, n = 8) {
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)))
    f.add(new THREE.TubeGeometry(curve, n, r, 5), c)
  }
  // Chochin, dark end rings and ribs
  function lantern (f, x, y, z, s = 1, c = verm) {
    f.at(x, y, z, 0, s, () => {
      pin(f, .136, .7, dark, 0, 0, 0)
      f.as('glow', () => f.add(new THREE.LatheGeometry([[.12, -.29], [.21, -.21], [.23, 0], [.21, .21], [.12, .29]].map(p => new THREE.Vector2(...p)), 10),
        c === verm ? [0xe33824, 0xff8150] : bulb))
      for (const k of pm) pin(f, .216, .025, c === verm ? 0xb22e24 : sun, 0, k * .18, 0)
    })
  }
  // Slit shop curtain
  function noren (f, x, y, z, w, c, n = 5) {
    f.box(w + .23, .054, .05, beam, x, y, z)
    row(n, (j, a) => {
      const dx = x + a * w / n
      f.box(w / n - .032, .69, .049, c, dx, y - .34, z, .048 * sin(j * 4), 0, .026 * cos(j))
      if (j % 2 === 0) pin(f, .123, .023, plaster, dx, y - .35, z + .049, H)
    })
  }
  // Flower pots by the threshold
  function pot (f, x, z, s = 1, c = verm) {
    f.at(x, 0, z, 0, s, () => {
      pin(f, .265, .42, oak, 0, .115, 0, 0, 0, .173)
      pin(f, .29, .086, 0xc37650, 0, .33, 0)
      row(5, (j, m, a) => {
        f.rock(.18, .27, .16, leaves, .19 * sin(a), .53 + m * .05, .19 * cos(a), { fine: 0, seed: j })
        if (j > 1) f.rock(.091, .09, .1, c, .2 * sin(a), .8 + m * .04, .23 * cos(a), { fine: 0 })
      })
    })
  }
  // Slatted boxes, painted milk crates and bottles
  function crate (f, x, y, z, milk = false) {
    f.box(.78, .44, .57, milk ? copper : oak, x, y + .19, z)
    for (const k of pm) f.box(.82, .08, .62, milk ? 0x317674 : 0xd39956, x, y + .2 + k * .15, z)
    f.box(.27, .066, .02, beam, x, y + .25, z + .29)
    if (milk) row(6, j => {
      const a = x + (j % 3 - 1) * .22, b = z - .12 + Math.floor(j / 3) * .24
      pin(f, .065, .25, plaster, a, y + .5, b, 0, 0, .094)
      pin(f, .067, .035, verm, a, y + .64, b)
    })
  }
  // Step-through bicycle and front basket
  function bike (f, x, z, c = copper) {
    f.at(x, 0, z, .06, () => {
      for (const k of pm) {
        f.ring(.317, .04, dark, k * .54, .35, 0)
        row(4, j => f.box(.014, .61, .019, edge, k * .54, .35, 0, 0, 0, j * PI / 4))
      }
      wire(f, [[-.54, .35, 0], [-.2, .69, 0], [0, .34, 0], [.4, .8, 0], [.54, .35, 0]], .036, c)
      f.box(.58, .044, .048, c, -.26, .33, 0).box(.05, .68, .05, c, -.11, .6, 0, 0, 0, .31)
      f.box(.29, .09, .2, beam, -.2, .91, 0).box(.05, .76, .05, edge, .42, .73, 0, 0, 0, .29)
      f.box(.05, .048, .56, dark, .31, 1.09, 0).box(.32, .28, .39, [edge, plaster], .64, .94, 0)
      f.box(.35, .048, .42, edge, .64, 1.08, 0)
    })
  }
  // Kirizuma roof, ridge running along x
  function roof (f, w, d, y, h = 1, c = tile) {
    const a = Math.atan2(h, d / 2), l = Math.hypot(d / 2, h)
    cut(f, [[-d * .43, 0], [0, h], [d * .43, 0]], w - .45, plaster, 0, y, 0, H)
    for (const k of pm) {
      f.box(w, .17, l + .1, c, 0, y + h / 2, k * d / 4, k * a)
      f.box(w, .15, .14, beam, 0, y - .12, k * (d / 2 - .08))
      row(Math.floor(w / .36), (i, u) => f.box(.068, .079, l + .17, edge, u * .36, y + h / 2 + .097, k * d / 4, k * a))
      for (const m of pm) f.box(.13, .21, l + .18, edge, m * (w / 2 - .055), y + h / 2, k * d / 4, k * a)
    }
    f.box(w + .13, .23, .28, edge, 0, y + h, 0)
  }
  // Sliding sash
  function sash (f, x, y, z, w, h, c = pane) {
    f.box(w + .15, h + .15, .1, beam, x, y, z).box(w, h, .06, c, x, y, z + .06)
    row(3, (i, a) => f.box(.055, h, .05, beam, x + w * a / 4, y, z + .11))
    f.box(w, .055, .05, beam, x, y + h * .1, z + .11)
  }
  // Common house bay
  function frame (f, w, d, h, c) {
    shadow(f, w * .65, d * .65)
    f.box(w, h + .09, d, c, 0, h / 2 - .05, 0).box(w + .07, .45, d + .08, tile, 0, .13, 0)
    for (const k of pm) for (const m of pm) f.box(.14, h, .14, beam, k * (w / 2 - .04), h / 2, m * (d / 2 - .04))
    if (h > 4) {
      f.box(w + .1, .18, d + .1, beam, 0, 2.75, 0)
      f.at(0, 0, -d / 2, PI, () => {
        sash(f, 0, 3.84, .01, w * .68, 1.17)
        sash(f, w * .17, 1.49, .01, w * .39, .93)
        f.box(w * .76, .1, .49, tile, 0, 4.61, .21, .16)
      })
      for (const k of pm) f.at(k * w / 2, 0, 0, k * H, () => {
        sash(f, 0, 3.86, .02, d * .55, 1.03)
        row(6, (j, a) => f.box(.07, 2.49, .05, beam, a * d / 6, 1.45, .027))
        f.box(d * .68, .12, .33, tile, 0, 4.55, .14, .26)
      })
    }
  }
  // Street trees
  function tree (f, i, willow = false) {
    const h = 3 + i % 3 * .4
    shadow(f, 1.2)
    f.rod(.16, .3, h + .3, beam, 0, h / 2, 0)
    row(5, (j, m, a) => f.rock(1.33, 1.15, 1.32, leaves, cos(a), h + .18 * m, sin(a), { fine: 1, seed: i + j }))
    if (willow) row(23, (j, m, a) => {
      const end = .37 + (j % 5) * .32
      f.at(0, 0, 0, a, () => wire(f, [[0, h + .22, .3], [0, h + .45, 1.74], [0, h - .55, 2.07], [0, end, 2.25]], .092, j % 2 ? 0x549054 : 0x83a651))
    })
    f.rock(1.62, 1.34, 1.5, leaves, 0, h + 1, 0, { fine: 1 })
  }
  return { sin, cos, PI, H, pm, row, oak, beam, dark, tile, edge, plaster, copper, verm, sun, bulb, leaves, pane,
    shadow, cut, roof, sash, frame, tree, pin, oval, wire, lantern, noren, pot, crate, bike }
})()

window.Tokyo = (() => {
  const { pm, row, oak, beam, dark, tile, edge, plaster, copper, verm, sun, bulb, leaves, pane,
    shadow, cut, roof, sash, frame, tree, pin, oval, wire, lantern, noren, pot, crate, bike } = Shitamachi
  const { sin, cos, PI } = Math, H = PI / 2, sides = [-1, 1]
  const milk = [0xd9ae81, 0xfff5d6], red = [0xa93635, 0xff7152], sky = [0x28838e, 0x94e3df], ink = [0x243447, 0x507081]
  const gold = [0xb76a28, 0xffda67], penny = [0x793e38, 0xe69459], wood = [0x925445, 0xe6ac70], leaf = [0x237568, 0x93ca72], light = [0xffac48, 0xfff7bd]
  const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i * PI * 2 / n))
  const bead = (f, c, x, y, z, w, h = w, d = w, a = 0) => f.add(new THREE.SphereGeometry(1, 10, 7), c, x, y, z, 0, 0, a, { scale: [w, h, d] })
  const disc = (f, c, x, y, z, r, d = .08) => f.rod(r, r, d, c, x, y, z, H)
  const lamp = (f, x, y, z, r) => f.as('glow', () => bead(f, light, x, y, z, r, r * 1.3, r))
  const live = (S, x, z, make) => S.mover(g => { g.position.set(x, 0, z); return make(g) })
  function key (f, x, y, z, s) {
    f.at(x, y, z, 0, s, () => {
      disc(f, gold, 0, 0, .21, .066, .46)
      for (const k of sides) f.ring(.14, .039, gold, k*.14, 0, .42)
    })
  }
  function port (f, x, y, z, r) {
    disc(f, ink, x, y, z, r); f.ring(r, r*.14, gold, x, y, z+.05); f.as('glass', () => bead(f, sky, x, y, z+.05, r, r, r*.26))
    bead(f, milk, x-r*.32, y+r*.38, z+.05+r*.24, r*.17, r*.08, .02, .6)
  }
  // Bean's bellows, mismatched optics and furled umbrella.
  const arm=k=>({x:k*.29,y:.72,z:0,draw:f=>{
    each(6,i=>f.rod(.093,.066,.061,i%2?penny:ink,k*i*.017,-i*.053,0))
    bead(f,gold,k*.1,-.35,0,.108)
  }})
  const friend=make=>make(1.35,f=>{
    f.egg(.326,.455,.28,penny,0,.599,0); f.egg(.26,.374,.135,milk,0,.59,-.17)
    each(3,(i,a)=>f.rod(.115,.115,.1,ink,.18*sin(a),.115,.16*cos(a),0,0,H))
    disc(f,gold,0,.53,-.31,.076)
  },{
    arm1:arm(1),'arm-1':arm(-1),tail:{x:0,y:.67,z:.25,draw:f=>key(f,0,0,0,1.14)},
    head:{x:0,y:.91,z:0,draw:f=>{
      f.egg(.316,.22,.259,penny,0,0,0)
      for(const k of sides) f.at(k*.129,0,-.226,PI,k===1?1:.64,()=>port(f,0,0,0,.137))
      f.cone(.25,.265,leaf,0,.261,0); each(7,(i,a)=>f.at(0,0,0,a,()=>bead(f,leaf,.112,.231,0,.053,.166,.07,.71))); bead(f,gold,0,.399,0,.041)
    }}
  })
  const road = x => 2.2 + 1.6 * sin(x * .16)
  // Stamped tin automaton. Wind-up bow at one ear, pressed grille, mitten hands.
  function robot (f, x, y, z, s, c, stage = 2) {
    f.at(x, y, z, 0, s, () => {
      f.box(.57, .53, .38, c, 0, .49, 0).box(.38, .24, .04, plaster, 0, .51, .2)
      row(3, (j, a) => f.box(.26, .027, .02, beam, 0, .51 + .063 * a, .23))
      if (stage) {
        f.box(.67, .42, .44, c, 0, 1, 0).box(.52, .21, .05, dark, 0, 1.02, .23)
        pin(f, .044, .2, oak, 0, 1.29, 0)
        oval(f, sun, 0, 1.4, 0, .088)
      }
      for (const k of pm) {
        f.box(.2, .27, .37, dark, k * .165, .13, .04)
        if (stage) pin(f, .073, .04, bulb, k * .145, 1.02, .27, H)
        if (stage === 2) {
          f.box(.15, .42, .19, tile, k * .385, .52, 0, 0, 0, k * .26)
          oval(f, verm, k * .44, .34, 0, .11)
          f.ring(.098, .029, sun, .52, 1 + k * .097, 0, 0, H)
        }
      }
      if (stage === 2) pin(f, .034, .25, sun, .43, 1, 0, 0, H)
    })
  }
  // Shop counters, from west to east. Small displays repeat on the other side.
  function goods (f, i) {
    const kind = i % 7, z = 2.13
    if (i === 12) {
      f.box(3, .88, .72, oak, 0, .4, z)
      row(3, (j, a) => {
        const x = a * .87
        f.box(.62, .12, .5, sun, x, .93, z)
        row(4, (m, b) => f.box(.026, .02, .48, oak, x + b * .15, 1, z).box(.6, .02, .026, oak, x, 1, z + b * .12))
        pin(f, .107, .21, plaster, x + .22, .96, z + .29)
        pin(f, .084, .013, beam, x + .22, 1.07, z + .29)
      })
      pin(f, .39, .67, plaster, 0, 3.51, 2)
      f.ring(.2, .062, plaster, .44, 3.51, 2)
      pin(f, .345, .025, beam, 0, 3.85, 2)
    } else if (kind === 0) {
      bike(f, -.46, 2.18)
      f.ring(.36, .047, dark, 1.31, 1.34, 1.95)
    } else if (kind === 1) {
      f.box(2.27, .67, .72, copper, .45, .26, z)
      row(6, j => f.box(.59, .24, .28, plaster, j % 3 * .68 - .22, .68, z - .17 + .34 * Math.floor(j / 3)))
      crate(f, -1.25, 0, z, true)
    } else if (kind === 2) {
      row(4, (j, a) => {
        const x = a * .825
        crate(f, x, 0, z)
        crate(f, x, .425, z)
        row(8, m => oval(f, [leaves, verm, sun, leaves][j], x + m % 4 * .18 - .27, .92, z + (m < 4 ? -.13 : .13), .109, j === 3 ? .2 : .114, .11))
      })
    } else if (kind === 3) {
      f.box(2.49, .71, .56, oak, -.41, .3, z)
      row(4, (j, a) => robot(f, a * .61 - .4, .66, z, .47, [verm, copper, edge, sun][j]))
      robot(f, 1.37, 0, z, 1.26, copper)
    } else if (kind === 4) {
      f.box(2.32, .89, .54, oak, .39, .39, z)
      row(5, (j, a) => {
        const x = .4 + a * .44
        f.as('glass', () => pin(f, .17, .5, pane, x, 1.09, z))
        pin(f, .174, .055, verm, x, 1.35, z)
        row(7, m => oval(f, [verm, copper, sun, plaster][(m + j) % 4], x + sin(m * 2) * .075, .93 + m * .045, z + cos(m * 2) * .065, .078))
      })
      crate(f, -1.31, 0, z)
    } else if (kind === 5) {
      row(3, (j, a) => {
        const x = a * 1.08
        f.box(1, .78, .55, [oak, beam, oak][j], x, .58, z).box(.65, .58, .12, pane, x - .09, .58, z + .27)
        for (const k of pm) {
          pin(f, .065, .04, plaster, x + .355, .6 + k * .13, z + .28, H)
          f.box(.054, .39, .06, beam, x + k * .37, .096, z, 0, 0, -k * .19)
          f.box(.019, .52, .02, dark, x + k * .14, 1.13, z, 0, 0, -k * .58)
        }
      })
      f.box(.94, .52, .33, oak, .43, 1.25, 1.9).box(.69, .27, .06, plaster, .34, 1.28, 2.08)
      row(6, (j, a) => f.box(.046, .27, .03, beam, .31 + a * .1, 1.28, 2.13))
    } else {
      f.box(1.4, .69, .57, verm, .59, .31, z).box(1.4, .58, .18, verm, .59, .89, z - .22)
      for (const k of pm) f.box(.11, .85, .6, oak, .59 + k * .69, .38, z)
    }
  }
  // Copper-clad kanban fronts alternate with dark timber and projecting eaves.
  function shop (f, i) {
    const w = 4, h = i === 12 ? 3.04 : 5.32 + (i % 3) * .28, high = [1, 3, 5, 7, 11].includes(i)
    const c = [tile, copper, verm, verm, copper, tile, copper][i % 7]
    frame(f, w, 3.2, h, i % 2 ? plaster : oak)
    if (high) {
      const top = h + (i === 3 ? 2.53 : 1.23)
      f.box(w, top, .25, [0x316464, copper], 0, top / 2, 1.65)
      for (const k of pm) f.box(.17, top, .21, copper, k * 1.86, top / 2, 1.78)
      row(7, (j, a) => f.box(.037, top - 5.1, .1, 0x44857f, a * .52, (top + 5.1) / 2, 1.75))
      for (const y of [top, top - .29, 5.11, 3.15]) f.box(4.12, .12, .32, y === top ? tile : copper, 0, y, 1.8)
      f.box(2.64, .32, .28, copper, 0, top + .15, 1.67)
      if (i === 3) robot(f, 0, 5.29, 2.08, 1.56, verm)
      else row(3, (j, a) => f.box(.36, .36, .07, plaster, a * .63, top - .88, 1.86, 0, 0, .785))
    }
    roof(f, w + .23, high ? 3.25 : 4.3, h, .93)
    if (i !== 12) {
      for (const k of pm) f.at(k * 2.03, 0, .65, k * H, () => sash(f, 0, 1.41, 0, 1.31, 1.19, bulb))
      sash(f, 0, 4.1, high ? 1.79 : 1.62, 3.38, 1.48, i % 4 === 2 ? bulb : pane)
      row(9, (j, a) => f.box(.048, high ? 1.47 : .63, .056, beam, a * .367, high ? 4.1 : 3.52, high ? 1.92 : 2.02))
      if (!high) for (const y of [3.21, 3.82]) f.box(3.57, .085, .12, beam, 0, y, 2)
    }
    sash(f, 0, 1.16, 1.8, 3.62, 2.1, i % 3 ? bulb : pane)
    row(9, (j, a) => {
      const band = j % 2 && i % 4 !== 1 ? plaster : c
      f.box(.445, .1, 1.02, band, a * .445, 2.68, 2.2, .34)
      f.box(.445, .19, .07, band, a * .445, 2.43, 2.66)
    })
    noren(f, -.17, 2.33, 2.01, 2.57, c === verm ? tile : verm)
    for (const k of pm) lantern(f, k * 1.67, 2.08, 2.36, 1.02, k < 0 ? verm : sun)
    goods(f, i)
    pot(f, -1.77, 2.29, .8, sun)
  }
  // blossoms over the park; everything that stands still is in tokyo_plan.js
  function build (S) {
    live(S, 14.6, 11.6, g => {
      const petals = Shapes.form(f => f.as('glass', () => each(60, j => f.box(.09, .012, .06, j % 3 ? 0xffc4d4 : 0xffe9ef, 4.4 * sin(j * 2.4) * ((j * 7 % 13) / 13), (j * 5 % 17) * .24, 4.4 * cos(j * 2.4) * ((j * 7 % 13) / 13), j, j * 2))))
      g.add(petals)
      const second = petals.clone(); second.position.y = 4.08; g.add(second)
      return t => { const y = -(t * .33 % 4.08); petals.position.y = y; second.position.y = y + 4.08; petals.rotation.y = second.rotation.y = sin(t * .3) * .3; petals.visible = second.visible = true }
    })
  }
  // the near side: the avenue and the smaller streets of the plan, zebra crossings, temple slabs, park and pond
  const n1 = v => v.toFixed(2)
  const CITY = () => `
float avenue(vec2 p){ float d=9.; ${Town.glsl(Tabby.line.filter((_, i) => i % 8 === 0).concat([Tabby.line[0]]))} return d; }
float lanes(vec2 p){ float d=9.; ${TokyoPlan.STREETS.slice(1, -1).map(([l]) => Town.glsl(l)).join('')} return d; }
vec3 slabs(vec2 p,float s){ vec2 uv=p*s; uv.x+=mod(floor(uv.y),2.)*.5; vec2 j=abs(fract(uv)-.5); return mix(c(0xbfb8b2),c(0xe6dfd6),hash(floor(uv)))*(.84+.16*on(max(j.x,j.y)-.46,.03)); }
vec3 city(vec2 p, vec3 col){
  col=slabs(p,1.3)*vec3(.97,.98,1.02); float a=avenue(p), b=lanes(p);
  float side=min(a-2.55,b-1.2); col=mix(col,slabs(p*1.7,1.5)*vec3(1.,.97,.93),on(side-.35,.05));
  float yellow=min(abs(a-2.62)-.1,9.); col=mix(col,c(0xf2c53a)*(.85+.15*step(.5,fract((p.x+p.y)*4.))),on(yellow,.02));
  col=mix(col,mix(c(0x6a6f7e),c(0x7c8191),noise(p*6.)),on(b-1.05,.04));
  col=mix(col,c(0xd9d6d0),on(abs(a-2.)-.09,.02)); col=mix(col,mix(c(0x565c6d),c(0x666c7e),noise(p*7.)),on(a-1.9,.03));
  col=mix(col,c(0xf4f1e6),on(abs(a-1.6)-.045,.015)); float dash=step(.45,fract(atan(p.x,p.y)*9.)); col=mix(col,c(0xf4f1e6),on(a-.055,.015)*dash);
  // the scramble: asphalt, four crossings round it and one through the middle
  vec2 s=p-vec2(-11.,2.); float r=length(s); col=mix(col,mix(c(0x4f5566),c(0x5f6577),noise(p*7.)),on(r-4.,.05));
  float bars=9.; for(int i=0;i<4;i++){ float w=float(i)*1.5708+.4; vec2 u=vec2(cos(w)*s.x+sin(w)*s.y,-sin(w)*s.x+cos(w)*s.y); bars=min(bars,max(max(abs(u.y-2.75)-.62,abs(u.x)-2.3),abs(fract(u.x*1.65)-.5)/1.65-.16)); }
  vec2 m=vec2(.707*(s.x+s.y),.707*(s.y-s.x)); bars=min(bars,max(max(abs(m.y)-.62,abs(m.x)-2.7),abs(fract(m.x*1.65)-.5)/1.65-.16)); col=mix(col,c(0xfaf7ee),on(bars,.02)*step(r,3.95));
  // zebra crossings over the avenue where people cross it
  float z=9.; ${[[1.2, 7.6, 1.1], [-19, 0.6, 1.4], [8.4, 2.2, 0.55], [-5.6, 13.1, 1.35], [12.9, -14, -0.8]].map(([x, y, w]) => `{ vec2 e=p-vec2(${n1(x)},${n1(y)}); vec2 u=vec2(${n1(Math.cos(w))}*e.x+${n1(Math.sin(w))}*e.y,${n1(-Math.sin(w))}*e.x+${n1(Math.cos(w))}*e.y); z=min(z,max(length(e)-2.4,max(abs(u.x)-.7,abs(fract(u.y*1.9)-.5)/1.9-.14))); }`).join('')} col=mix(col,c(0xfaf7ee),on(z,.02)*on(a-1.85,.02));
  // where one arrives, and the long slabs up to the temple
  float court=length(p-vec2(-1.,10.4)); if(court<4.3){ vec3 k=slabs(p*1.2,1.2)*vec3(1.05,.97,.9); k=mix(k,c(0xc8543c),on(abs(court-3.9)-.09,.02)); k=mix(k,c(0xd9a24a),on(abs(court-3.6)-.03,.01)); col=mix(col,k,on(court-4.2,.05)*(1.-on(a-1.9,.03)*step(1.2,p.x))); }
  float temple=min(rect(p,vec2(0.,-6.),vec2(1.75,8.4)),rect(p,vec2(0.,-14.6),vec2(5.6,3.6))); col=mix(col,slabs(p,.85)*vec3(1.02,.99,.93),on(temple,.04)); col=mix(col,c(0xb7483a),on(abs(abs(p.x)-1.42)-.05,.015)*step(-12.,p.y)*step(p.y,1.8));
  // the park: grass strewn with petals, a pond with lotus
  float park=length(p-vec2(14.6,11.6))-5.5+.5*noise(p*.9); vec3 g=mix(c(0x6ba85a),c(0x9ccb6c),fbm(p*1.2)); vec2 q=dots(p,.34,.05,.7); g=mix(g,mix(c(0xffb7cc),c(0xffeaf0),q.y),q.x); col=mix(col,g,on(park,.06)*(1.-on(a-2.75,.04)));
  float pond=length((p-vec2(16.3,11.1))*vec2(1.,.8))-1.9+.35*noise(p*1.3); col=mix(col,c(0xb9b2a4),on(pond-.22,.04)*on(park,.1)); if(pond<0.){ col=water(p,pond,c(0x6fc3c0),c(0x2f7f92)); vec2 l=dots(p+3.,.62,.2,.45); col=mix(col,mix(c(0x4f9a56),c(0x9cd06a),l.y),l.x*step(pond,-.25)); }
  // covers in the asphalt
  vec2 h=dots(p,5.1,.26,.6); col=mix(col,c(0x3f4454)*(.8+.4*step(.5,fract(length(p)*9.))),h.x*on(a-1.4,.05));
  return col;
}
`
  const LAND = () => `
float rect(vec2 p, vec2 centre, vec2 halfSize){
  vec2 d = abs(p-centre)-halfSize;
  return max(d.x,d.y);
}
vec3 paving(vec2 p){
  vec2 uv = p*vec2(1.55,2.45);
  uv.x += mod(floor(uv.y),2.)*.5;
  vec2 joint = abs(fract(uv)-.5);
  return mix(c(0xdebc92),c(0xffe3b7),hash(floor(uv))*.66)*(.87+.13*on(max(joint.x,joint.y)-.465,.026));
}
${CITY()}
vec3 town(vec2 p, bool rear){
  float x=p.x,z=p.y,r=length(p);
  float lane=abs(r-26.7);
  vec3 col=mix(c(0xb49e87),c(0xdfc5a5),fbm(.67*p));
  if(!rear){
  }else{
    lane=min(lane,min(abs(x),abs(z)));
    lane=min(lane,abs(r-19.75));
    if(x< -3. && r<15.8) col=c(0xe7c186);
    if(z< -3. && r<15.8) col=mix(c(0x9eae60),c(0x608963),fbm(p));
    lane=min(lane,min(line(p,vec2(-10.7,-11.),vec2(-11.1,8.)),line(p,vec2(11.8,1.7),vec2(12.,10.))));
    lane=min(lane,min(abs(r-15.82),line(p,vec2(-9.,8.4),vec2(10.,8.4))));
    lane=min(lane,min(line(p,vec2(-4.34,-14.2),vec2(-4.58,-7.9)),line(p,vec2(4.5,-14.2),vec2(4.5,-8.))));
    if(r<4.) col=paving(p);
  }
  col=mix(col,c(0x7b7168),on(lane-1.32,.04));
  col=mix(col,mix(c(0xc5bcb0),c(0xe1cfc0),noise(p*2.)*.5),on(lane-1.21,.04));
  if(rear && r<3.38) col=mix(paving(p),c(0x926b59),on(abs(r-3.21)-.059,.02));
  if(!rear) col=city(p,col); else{
    col=mix(col,c(0x7a716a),on(abs(r-17.6)-1.25,.09));
    if(abs(r-17.6)<1.2 && abs(z)<1.48 && x>0.) col=c(0xad8662);
    if(z< -3. && z> -9. && abs(x)<1.15) col=mix(c(0x9d9690),c(0xe1dbcc),on(abs(fract(z*1.3)-.5)-.46,.02));
  }
  return col*(.955+.078*noise(p*11.));
}
vec3 ground(vec2 p){
  float r=length(p);
  if(r>26.7) return town(p*(53.407075-r)/r,true);
  return town(p,false);
}
vec3 back(vec2 q){return town(q,true);}
`
  return { build, friend, shop, get LAND () { return LAND() } }
})()
