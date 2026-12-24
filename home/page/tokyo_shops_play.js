// Shop fittings shared by the three streets, the convenience store and the amusement shops.
'use strict'
;(() => {
  const P = window.Piece = window.Piece || {}
  const ink = 0x20293d, milk = 0xfff7e5, gold = 0xffbc45, red = 0xe83748, blue = 0x367bcc, jade = 0x17b899, rose = 0xff88aa
  const oak = [0x884534, 0xd39459], metal = [0x748499, 0xe5edf2], q = Math.PI / 2
  const both = [-1, 1], row = (n, step, fn) => { for (let i = 0; i < n; i++) fn((i - (n - 1) / 2) * step, i) }
  function shop (id, title, a, kind, inside) {
    P[id] = (f, v = 0) => {
      const room = Rooms[id], bar = room.plan === 'bar', rear = room.plan === 'rear', chain = id === 'konbini'
      const fine = ['fins', 'glass'].includes(kind), old = kind === 'lattice', dark = id === 'listening' || id === 'kissaten'
      const beam = fine ? 0xb89059 : old ? 0x633b30 : ink, wood = old || dark ? oak : metal
      const wall = dark ? [0x392437, 0x965742] : old ? [0xc47c48, 0xffe4ae] : [0x99aabb, 0xfafaff]
      const bg = '#' + a.toString(16).padStart(6, '0')
      const b = f.box.bind(f), r = f.rod.bind(f), at = f.at.bind(f)
      const lit = (...p) => f.as('glow', () => b(...p)), glass = (...p) => f.as('glass', () => b(...p))
      const small = fn => f.as('small', fn)
      const col = i => [a, gold, jade, rose, blue, milk, red, 0x986aca][(i + v) % 8]
      const tag = (t, x, y, z, w, h, paper = bg, fg = '#ffffff', extra = {}) => f.sign({ t, at: [x, y, z], w, h, bg: paper, fg, dots: 240, ...extra })
      const price = (t, x, y, z, w = .42) => tag(t, x, y, z, w, .13, '#fff3b2', '#931828', { dim: true })
      const side = (s, z, fn) => at(s * 2.306, 0, z, -s * q, fn)
      const back = fn => at(0, 0, -2.244, fn)
      const counter = fn => at(...(rear ? [-1.36, 1, -1.1, 0] : [-1.25, 1, .23, q]), fn)
      function desk (x, z, w, d, y = 1) {
        b(w - .12, y - .15, d - .12, beam, x, (y - .03) / 2, z)
        b(w - .06, y - .32, d - .06, wood, x, y / 2, z)
        b(w, .08, d, old ? 0xf9bc77 : milk, x, y - .04, z)
        b(w - .04, .048, d - .04, a, x, y - .105, z)
      }
      function till (x) {
        b(.36, .09, .33, ink, x, .045, 0).box(.07, .19, .07, metal, x, .18, 0)
        b(.39, .25, .065, ink, x, .316, 0, -.14)
        lit(.337, .19, .025, 0x88f9df, x, .32, .038, -.14)
        tag('レジ', x, .315, .09, .26, .125, '#164754')
        b(.17, .03, .22, metal, x + .3, .015, .08).box(.13, .018, .15, ink, x + .3, .039, .08)
      }
      function plant (x, y, z, h = .28) {
        r(.14, .095, h, wood, x, y + h / 2, z)
        r(.146, .146, .045, beam, x, y + h - .02, z)
        row(7, 1, (_, i) => {
          const t = i * 2.4
          f.rock(.065, .15 + .04 * (i % 3), .065, i % 2 ? 0x599342 : 0x98c658, x + .115 * Math.cos(t), y + h + .11, z + .115 * Math.sin(t), { fine: 0 })
        })
      }
      function rack (w, levels, load, d = .43, start = .3, step = .4) {
        const top = start + levels * step
        b(w, top, .065, beam, 0, top / 2 + .06, .04)
        b(w - .04, start - .06, d - .05, wood, 0, start / 2 + .03, d / 2)
        for (const s of both) b(.055, top, d, wood, s * (w / 2 - .03), top / 2 + .06, d / 2)
        for (let j = 0; j <= levels; j++) {
          const y = start + step * j
          b(w - .1, .05, d - .04, milk, 0, y - .025, d / 2 + .04)
          b(w - .07, .078, .025, j === levels ? a : beam, 0, y - .04, d + .023)
          if (j < levels) at(0, y, d - .147, () => load(j))
        }
        lit(w - .16, .025, .08, 0xffe9b3, 0, top - .065, d - .067)
      }
      function cup (x, y, z, c = milk) {
        r(.09, .064, .148, c, x, y + .074, z)
        r(.074, .074, .015, 0x623227, x, y + .15, z)
        f.ring(.045, .011, c, x + .085, y + .083, z)
      }
      function bottle (x, y, z, c, h = .25) {
        r(.054, .054, h * .75, c, x, y + h * .375, z)
        r(.027, .052, h * .14, c, x, y + h * .82, z)
        b(.057, h * .13, .057, milk, x, y + h * .94, z)
        b(.076, h * .32, .018, milk, x, y + h * .38, z + .047)
      }
      function boxset (w, n, j, h = .27) {
        small(() => row(n, w / n, (x, i) => {
          const high = h - .035 * (Math.floor(i / 3) % 3), wide = w / n - .014
          b(wide, high, .18, col(j * 3 + Math.floor(i / 2)), x, high / 2, 0)
          b(wide * .72, high * .35, .021, i % 4 ? milk : ink, x, high * .57, .096)
        }))
      }

      // The entrance is a pair of fully retracted leaves. The fascia hides the track.
      b(4.78, .1, 4.48, dark ? 0x553c34 : old ? 0xe6ad72 : 0xe2e2dc, 0, .01, -.08)
      small(() => {
        row(7, .56, x => b(.014, .014, 4.21, wood, x, .067, -.07))
        if (id === 'sento') {
          b(4.532, .042, 2.331, 0xb5dce6, 0, .062, -1.037)
          row(13, .324, x => b(.016, .019, 2.282, milk, x, .086, -1.026))
          row(7, .324, z => b(4.491, .015, .016, milk, 0, .104, -1.028 + z))
        }
        if (!old) row(7, .56, z => b(4.54, .012, .014, 0x9ea4aa, 0, .082, z - .07))
      })
      b(4.72, 2.88, .16, wall, 0, 1.44, -2.3)
      b(4.81, .21, 4.62, wall, 0, 2.875, -.075)
      for (const s of both) {
        b(.12, 2.8, 4.42, wall, s * 2.35, 1.4, -.04)
        b(.07, .18, 4.26, beam, s * 2.28, .15, -.075)
        for (const z of [-2.13, 2.065]) b(.16, 2.77, .16, beam, s * 2.335, 1.385, z)
        b(.094, 2.34, .2, beam, s * .79, 1.21, 2.11)
        b(1.44, .255, .16, wood, s * 1.55, .172, 2.1)
        b(1.49, .062, .24, beam, s * 1.55, .322, 2.1)
        glass(1.48, 2.04, .03, 0x9fe6ff, s * 1.55, 1.36, 2.09)
        b(.044, 2.08, .081, wood, s * 1.56, 1.36, 2.09)
        b(1.44, .049, .068, a, s * 1.55, 1.1, 2.106)
        if (old) {
          row(5, .241, x => b(.028, .667, .078, beam, s * 1.55 + x, .694, 2.139))
          b(1.419, .046, .109, beam, s * 1.55, 1.035, 2.128)
        }
        b(.046, .4, .05, metal, s * .81, 1.09, 2.252)
        for (const y of [.92, 1.26]) b(.04, .042, .09, beam, s * .81, y, 2.21)
        side(s, 0, () => b(4.1, .14, .12, beam, 0, 2.63, .02))
        at(s * 2.41, 0, 0, s * q, () => {
          b(4.24, .23, .05, beam, 0, .15, .012)
          row(4, .94, x => b(.027, 2.51, .025, metal, x, 1.5, .009))
          b(4.42, .11, .06, beam, 0, 2.72, .013)
        })
        row(3, 1.37, z => {
          b(.37, .09, .92, beam, s * .98, 2.73, z)
          lit(.29, .045, .84, old || dark ? 0xffdf99 : 0xfffffb, s * .98, 2.67, z)
        })
      }
      at(0, 0, -2.36, Math.PI, () => {
        b(4.72, .22, .06, beam, 0, .15, 0)
        for (const s of both) {
          b(.81, .56, .044, metal, s * 1.22, 1.76, .008)
          row(6, .075, y => b(.72, .036, .057, ink, s * 1.22, 1.76 + y, .042))
        }
      })
      b(4.85, .58, .41, beam, 0, 2.625, 2.17)
      b(1.75, .11, .23, metal, 0, 2.31, 2.1)
      b(.29, .075, .12, ink, 0, 2.273, 2.24)
      lit(.055, .026, .028, jade, 0, 2.27, 2.304)
      b(1.53, .038, .69, ink, 0, .08, 1.81)
      row(6, .092, z => b(1.43, .016, .029, 0x515667, 0, .104, 1.81 + z))
      b(1.78, .06, .4, metal, 0, .03, 2.36)
      b(4.86, .09, .48, beam, 0, 2.93, 2.185)
      if (chain) {
        lit(4.76, .49, .05, milk, 0, 2.625, 2.386)
        const [name, ...bands] = [['ほしぞらマート', 0x3045aa, gold, jade], ['コトリストア', 0xe8502e, 0xffffff, 0x2f9a58], ['ミナミ24', 0x1c8fc4, 0xffffff, 0x1c8fc4]][v % 3] // three chains of our own
        ;bands.forEach((c, i) => lit(4.71, .097, .028, c, 0, 2.48 + i * .145, 2.426))
        tag('24時間営業', 1.916, 1.6, 2.151, .59, .297, '#12396c')
        tag('店内飲食可', 1.916, 1.346, 2.151, .59, .166, '#047e75')
        for (const x of [-1.132, 1.132]) {
          glass(.628, 1.916, .022, 0x9adef7, x, 1.326, 2.158)
          b(.031, 1.939, .05, metal, Math.sign(x) * 1.449, 1.327, 2.171)
          b(.654, .053, .051, metal, x, .377, 2.171)
          b(.654, .053, .051, metal, x, 2.265, 2.171)
          b(.654, .138, .038, a, x, 1.1, 2.191)
          tag('自動', x, 1.104, 2.24, .266, .133, '#23467b')
        }
        b(2.61, .53, .056, milk, 0, 2.624, 2.47)
        tag(name, 0, 2.62, 2.517, 2.51, .47, '#fffdf4', '#163b75')
      } else {
        tag(title, 0, 2.625, 2.398, fine ? 2.45 : 4.72, .48, fine ? null : bg, fine ? '#fff2cf' : '#ffffff')
        if (old) {
          row(9, .49, x => {
            b(.477, .22, .046, a, x, 2.238, 2.334)
            b(.42, .023, .018, milk, x, 2.172, 2.363)
          })
        } else if (!fine) {
          row(11, .418, (x, i) => b(.414, .06, .44, i % 2 ? milk : a, x, 2.349, 2.367, .21))
        }
        plant(v % 2 ? 2.05 : -2.05, 0, 2.38)
      }
      if (!chain) {
        const x = v % 2 ? -1.355 : 1.355
        b(.624, .934, .084, beam, x, .605, 2.405)
        for (const s of both) {
          b(.048, .392, .049, beam, x + .242 * s, .196, 2.4)
          b(.092, .055, .36, beam, x + .242 * s, .028, 2.395)
        }
        tag(old ? '本日のご案内' : 'いらっしゃいませ', x, .903, 2.467, .556, .195)
        tag(old ? '営業中' : '入口', x, .36, 2.467, .49, .19, null)
        if (fine) {
          b(.411, .025, .023, 0xe5ba7d, x, .661, 2.45)
        } else {
          tag(v % 2 ? '▶' : '◀', x, .635, 2.47, .395, .216, '#fff7d3', '#392736')
        }
      }
      const poster = fine ? null : Ads.picture()
      if (poster) tag(poster.t, old ? -1.18 : -1.915, 1.58, 2.158, .58, .8, poster.bg, poster.fg, { ...poster, kind: 'poster' })
      room.counters.forEach(bounds => desk(...bounds))
      if (rear && id !== 'pachinko') side(1, .915, () => {
        b(1.65, .566, .067, beam, 0, 1.647, .057)
        tag('休憩スペース', 0, 1.65, .109, 1.565, .46)
        lit(1.414, .021, .071, 0xffeaad, 0, 1.957, .101)
      })
      if (rear) counter(() => till(-.2))
      room.seats.forEach(({ at: [x, y, z] }) => {
        r(.18, .19, .045, beam, x, .081, z)
        r(.046, .061, .4, metal, x, .31, z)
        r(.219, .2, .085, a, x, y - .043, z)
        if (!bar && !chain) {
          b(.07, .49, .07, beam, x + .206, .73, z)
          b(.097, .28, .46, wood, x + .206, .88, z)
        }
      })
      inside({ f, v, a, b, r, at, tag, price, lit, glass, small, col, side, back, desk, rack, counter, till, plant, bottle, cup, boxset, beam, wood })
      const boards = kind === 'punched' ? [Ads.tenant()] : []
      const upper = ({ izakaya: 'punched', soba: 'ribbon', kissaten: 'balcony', matsuri: 'block', kosho: 'punched', listening: 'screen', kimono: 'fins', sento: 'balcony' })[id] || kind
      Uppers.on({ kind: upper, n: old ? 2 : 3, w: 4.38, z0: -2.06, z1: 1.72, green: fine, wall: v % 2 ? 0xa6b4c5 : 0xd2d7dc, trim: fine ? 0xb39a72 : 0x536277 }, 2.98)(f, v, boards)
    }
  }
  window.ShopFit = { shop, ink, milk, gold, red, blue, jade, rose, oak, metal, q, both, row }

  shop('konbini', '', 0x047e75, 'ribbon', ({ f, v, b, r, tag, price, lit, glass, small, col, side, back, rack, counter, till, bottle, boxset }) => {
    // Heated food and the register face the same queue.
    counter(() => {
      till(-.217)
      b(.52, .69, .42, metal, .977, .345, -.03)
      b(.41, .36, .13, ink, .977, .252, .17)
      r(.077, .054, .16, milk, .977, .08, .194)
      tag('挽きたて', .977, .566, .203, .43, .16, '#5a3928')
      b(.394, .135, .46, metal, .457, .068, 0)
      b(.374, .025, .4, 0xb4692b, .457, .14, 0)
      row(2, .177, x => row(2, .18, z => r(.075, .073, .066, x > 0 ? milk : gold, .457 + x, .173, z)))
      price('おでん 90円', .457, .045, .25)
      b(.7, .066, .45, red, -.843, .033, 0)
      for (const x of [-1.16, -.526]) b(.04, .595, .41, metal, x, .322, 0)
      glass(.64, .52, .025, 0xffd69e, -.843, .32, .21)
      for (const y of [.1, .35]) {
        b(.62, .034, .39, gold, -.843, y, 0)
        row(3, .193, x => {
          if (y > .2) f.dome(.09, milk, x - .843, y + .018, .04)
          else f.rock(.091, .07, .09, 0xc36122, x - .843, y + .08, .04, { fine: 1 })
        })
      }
      lit(.69, .105, .46, gold, -.843, .612, 0)
      tag('肉まん・チキン', -.843, .613, .25, .67, .12, '#ba2724')
    })
    side(-1, .3, () => {
      b(1.79, .98, .113, ink, 0, 1.72, .068)
      row(4, .217, (y, j) => row(7, .237, (x, i) => {
        b(.218, .193, .065, i % 2 ? milk : metal, x, 1.72 + y, .149)
        b(.195, .05, .02, col(j + i), x, 1.78 + y, .185)
      }))
      row(4, .217, (y, j) => tag(Array.from({ length: 7 }, (_, i) => j * 7 + i + 11).join('　'), 0, 1.686 + y, .205, 1.64, .11, null, '#172442'))
      tag('たばこ', 0, 2.14, .206, .59, .15)
    })
    back(() => {
      row(3, .77, (x, i) => f.at(x + .2, 0, 0, () => {
        rack(.755, 5, j => small(() => row(4, .151, (u, k) => bottle(u, 0, 0, col(j + i * 2 + (k >> 1))))), .46, .31, .35)
        lit(.647, 1.691, .023, [0x83bfd3, 0xd1fbff], 0, 1.159, .095)
        for (const s of both) lit(.021, 1.681, .022, 0xc5ffff, s * .317, 1.14, .417)
        glass(.67, 1.74, .024, 0x85e0ff, 0, 1.14, .524)
        b(.036, .52, .045, ink, .276, 1.12, .556)
        lit(.75, .177, .51, milk, 0, 2.17, .28)
        tag(['お茶', '炭酸', '果汁'][i], 0, 2.17, .56, .68, .14)
      }))
      b(.85, .87, .54, metal, -1.58, .495, .29)
      b(.79, .15, .57, ink, -1.58, .95, .31)
      b(.68, .12, .49, milk, -1.6, 1.082, .28)
      tag('コピー', -1.58, .746, .58, .56, .2, '#233d72')
      b(.64, 1.66, .53, red, 1.78, .89, .29)
      b(.55, .77, .053, milk, 1.78, 1.1, .567)
      lit(.42, .33, .024, 0x4667cb, 1.78, 1.229, .608)
      b(.35, .048, .048, ink, 1.78, .857, .61)
      tag('ATM', 1.78, 1.605, .58, .53, .17, '#d72633')
    })
    side(1, -.68, () => {
      lit(1.462, 1.922, .023, [0xffd8ac, 0xfff6d6], 0, 1.276, .095)
      rack(1.63, 5, j => {
        if (j === 0 || j === 4) boxset(1.4, 8, j)
        else if (j === 1) row(4, .361, x => {
          b(.325, .082, .24, ink, x, .041, 0)
          b(.15, .044, .197, milk, x - .07, .102, 0)
          b(.117, .05, .145, red, x + .071, .104, .018)
          glass(.328, .09, .245, 0xf0faff, x, .13, 0)
        })
        else if (j === 2) row(6, .234, (x, i) => {
          f.plate([[-.103, 0], [.103, 0], [0, .206]], .106, milk, x, 0, 0, 0, 0, 0, 0)
          b(.086, .097, .128, ink, x, .05, 0)
          b(.065, .051, .02, col(i), x, .087, .07)
        })
        else row(5, .28, x => f.plate([[-.11, 0], [.11, 0], [-.11, .21]], .13, 0xffdc88, x, 0, 0, 0, 0, 0, 0))
        price(['菓子 98円', '弁当 480円', 'おにぎり 138円', 'サンド 260円', 'チョコ 160円'][j], 0, -.036, .219, .9)
      })
    })
    side(-1, 1.799, () => {
      b(.38, .82, 1.23, metal, 0, .47, .64)
      row(5, .222, (z, i) => {
        b(.088, .411, .19, col(i), 0, 1.06, z + .64, 0, 0, -.15)
        tag(['旅', '週刊', '料理', '鉄道', '花'][i], .089, 1.18, z + .64, .18, .115, '#faf5e5', '#173858', { ry: q })
        tag(['旅', '週刊', '料理', '鉄道', '花'][i], -.085, 1.161, z + .64, .176, .133, '#fff5ce', '#174078', { ry: -q })
      })
    })
    side(1, .423, () => {
      b(.536, .736, .52, milk, 0, .428, .273)
      b(.55, .055, .546, blue, 0, .807, .278)
      glass(.493, .042, .48, 0x79ebff, 0, .853, .279)
      price('カップ麺 168円', 0, .784, .59, .521)
      tag('氷', 0, .56, .555, .32, .325, '#1782d3')
      row(3, .154, (x, i) => {
        r(.069, .054, .16, col(i), x, .955, .2)
        r(.073, .073, .019, milk, x, 1.04, .2)
      })
    })
    // Printed queue marks lead to the till without closing off the centre aisle.
    small(() => {
      for (const z of [.189, .978]) {
        b(.4, .018, .093, jade, -.441, .103, z)
        for (const s of both) b(.149, .018, .064, jade, -.596, .103, z + .112 * s, 0, -.67 * s)
      }
    })
    // Paper cups, napkins and charging sockets at the window.
    r(.065, .043, .152, milk, 1.884, 1.076, 1.805)
    r(.074, .074, .023, ink, 1.884, 1.162, 1.805)
    b(.206, .122, .16, metal, 1.505, 1.061, 1.861)
    b(.133, .068, .024, milk, 1.505, 1.15, 1.861)
    for (const x of [1.166, 1.88]) {
      b(.217, .12, .049, milk, x, .785, 1.659)
      for (const s of both) b(.024, .049, .026, ink, x + s * .032, .784, 1.632)
    }
    row(2, .43, (x, i) => {
      b(.39, .711, .356, metal, 1.794 + x, .356, 2.398)
      b(.404, .127, .369, i ? blue : jade, 1.794 + x, .767, 2.395)
      b(.28, .093, .021, ink, 1.794 + x, .731, 2.58)
      tag(i ? '缶・びん' : '燃えるごみ', 1.794 + x, .514, 2.596, .37, .12)
    })
    b(.59, .35, .27, metal, -1.64, .175, 2.415)
    row(4, .139, (x, i) => {
      r(.058, .02, .62, col(i + v), x - 1.64, .624, 2.415)
      f.tube([[x - 1.64, .922, 2.415], [x - 1.64, 1.038, 2.415], [x - 1.64, 1.045, 2.49], [x - 1.64, .99, 2.49]], .015, ink)
    })
  })

  // Left aisle, right return and back display, with the service desk in the fourth corner.
  function gallery (id, title, a, kind, fit) {
    shop(id, title, a, kind, k => {
      const { side, back, tag, at, b, lit, plant } = k
      side(-1, .63, () => fit(k, 0))
      side(1, -.82, () => fit(k, 1))
      back(() => {
        at(.84, 0, 0, () => fit(k, 2))
        b(1.64, .451, .09, ink, -1.37, 2.422, .045)
        tag('お会計', -1.37, 2.422, .117, 1.48, .363)
        lit(1.55, .034, .08, gold, -1.37, 2.183, .083)
      })
      plant(-.794, 1, -1.09)
    })
  }
  window.ShopFit.gallery = gallery
  gallery('gacha', 'カプセルトイ', 0xe42957, 'cubes', ({ f, b, r, at, col, lit, glass, tag, small }, j) => {
    const n = [4, 3, 4][j]
    b(n * .552 - .02, .067, .436, ink, 0, .092, .228)
    b(n * .552 - .02, .259, .192, ink, 0, 2.258, .107)
    row(n, .552, (x, i) => row(3, .686, (y, k) => at(x, y + 1.118, 0, () => {
      const c = col(i + k * 2 + j)
      b(.535, .686, .38, milk, 0, 0, .21)
      b(.493, .259, .069, c, 0, -.176, .42)
      b(.458, .315, .033, ink, 0, .13, .41)
      small(() => row(3, .128, (u, l) => {
        const h = l === 1 ? .21 : .075
        f.add(new THREE.IcosahedronGeometry(.075), col(i + k + l), u, h, .478)
        b(.137, .019, .082, milk, u, h, .485)
      }))
      glass(.475, .33, .024, 0xacebff, 0, .135, .57)
      r(.084, .084, .056, milk, -.103, -.167, .479, q)
      b(.126, .03, .035, ink, -.103, -.167, .524, 0, 0, .46)
      b(.128, .093, .025, ink, .127, -.207, .466)
      lit(.087, .017, .021, gold, .125, -.092, .468)
    })))
    tag(['動物図鑑　300円', 'ミニチュア　400円', '新入荷　200円'][j], 0, 2.285, .224, n * .52, .209)
  })
  gallery('models', '模型・フィギュア', 0x2449ae, 'ribbon', ({ f, b, col, glass, rack, boxset, price, small }, j) => {
    const w = [2.35, 1.51, 2.49][j]
    rack(w, 3, k => {
      if (j === 2 || !k) boxset(w - .18, j === 1 ? 4 : 7, k + j, .357)
      else row(j ? 2 : 4, .51, (x, i) => {
        const c = col(i + k + 2 * j)
        b(.38, .044, .24, ink, x, .022, 0)
        for (const s of both) {
          b(.086, .152, .113, milk, x + .059 * s, .12, 0)
          b(.095, .102, .144, c, x + .156 * s, .259, 0, 0, 0, s * .32)
          b(.061, .109, .078, ink, x + .18 * s, .185, 0)
          small(() => b(.024, .163, .04, gold, x + .084 * s, .423, 0, 0, 0, -.65 * s))
        }
        b(.184, .13, .134, c, x, .24, 0)
        b(.136, .12, .12, milk, x, .368, 0)
        b(.109, .034, .03, ink, x, .379, .064)
      })
      price((k + 1) * 1200 + '円', 0, -.032, .216)
    }, .44, .33, .563)
    glass(w - .13, 1.65, .021, 0xaceeff, 0, 1.14, .527)
  })
  gallery('purikura', 'プリントシール・クレーン', 0xbc387e, 'cubes', ({ f, b, r, col, lit, tag, glass, rack, boxset }, j) => {
    if (j === 2) return rack(2.49, 4, i => boxset(2.28, 7, i, .29))
    if (!j) {
      b(2.15, 2.18, .39, rose, 0, 1.15, .225)
      lit(1.45, 1.22, .043, 0xffe8fb, 0, 1.414, .433)
      for (const s of both) {
        b(.25, 2.19, .88, 0x9863bd, s * .927, 1.155, .467)
        row(6, .276, y => r(.056, .056, .05, milk, s * .925, 1.18 + y, .917, q))
      }
      r(.13, .13, .12, ink, 0, 1.74, .474, q)
      r(.085, .085, .05, blue, 0, 1.74, .549, q)
      tag('ここを見てね', 0, 1.32, .48, 1.14, .22)
      b(.75, .115, .32, milk, 0, .755, .562)
      tag('撮影　400円', 0, .522, .44, .9, .21)
    } else {
      b(1.5, .79, .785, rose, 0, .455, .397)
      b(.57, .296, .05, ink, 0, .36, .803)
      b(1.47, .173, .736, milk, 0, 2.098, .394)
      for (const s of both) b(.071, 1.18, .74, blue, s * .705, 1.43, .406)
      glass(1.36, 1.16, .023, 0xa9f2ff, 0, 1.43, .771)
      row(4, .31, (x, i) => {
        f.ball(.135, col(i), x, .984, .51)
        for (const s of both) {
          f.ball(.05, col(i), x + s * .084, 1.088, .51)
          b(.026, .038, .032, ink, x + .05 * s, .99, .636)
        }
      })
      r(.034, .034, .49, metal, .12, 1.805, .505)
      for (const s of both) f.tube([[.12, 1.58, .505], [.12 + s * .175, 1.414, .505], [.12 + s * .102, 1.284, .505]], .023, metal)
      b(.84, .1, .24, milk, 0, .782, .862)
      for (const s of both) r(.059, .056, .052, red, s * .185, .855, .889)
      tag('一回 100円', 0, 2.09, .807, 1.1, .16)
    }
  })

  // Only a light show. The balls ride a separate, passable mover on the same frame.
  const games = fn => {
    for (const s of both) for (let i = 0; i < 2; i++) fn(s, (s < 0 ? .251 : -.841) + i * .987)
  }
  shop('pachinko', 'パチンコ', 0xbe2459, 'screen', ({ f, b, r, side, back, glass, lit, tag, col, small, rack, boxset }) => {
    games((s, z) => side(s, z, () => {
      b(.952, 2.158, .412, ink, 0, 1.143, .224)
      b(.891, 1.116, .132, metal, 0, 1.418, .478)
      r(.411, .411, .072, ink, 0, 1.404, .557, q)
      f.as('glow', () => {
        f.ring(.384, .019, z > 0 ? rose : jade, 0, 1.404, .607)
        row(15, 1, (_, i) => b(.041, .041, .03, col(i), .335 * Math.cos(i * .419), 1.404 + .335 * Math.sin(i * .419), .608))
      })
      small(() => row(4, .112, y => row(5, .105, x => r(.015, .015, .041, gold, x, 1.397 + y, .611, q))))
      glass(.82, .853, .016, 0xcffffd, 0, 1.405, .716)
      for (const u of both) b(.051, .909, .208, ink, u * .43, 1.406, .626)
      for (const u of both) lit(.036, 1.183, .039, red, u * .427, 1.416, .742)
      b(.79, .115, .211, metal, 0, .887, .579)
      r(.083, .079, .091, red, .283, .871, .698, q)
      tag('体験専用', 0, 2.084, .463, .719, .169)
    }))
    back(() => {
      b(1.621, .583, .086, ink, -1.37, 1.932, .067)
      tag('ご案内', -1.37, 1.942, .147, 1.493, .435)
      f.at(.858, 0, 0, () => {
        rack(2.293, 3, i => boxset(2.047, 6, i, .299), .376, .329, .466)
        tag('遊び方ガイド', 0, 2.039, .094, 1.882, .316)
      })
    })
  })
  window.ShopFit.balls = g => {
    const balls = []
    g.userData.passes = true
    games((s, z) => {
      row(3, 1, (_, i) => {
        const ball = Shapes.form(f => f.as('glow', () => f.ball(.032, 0xfff9cb, 0, 0, 0)))
        g.add(ball)
        balls.push(t => {
          const u = (t * .547 + i / 3 + z + 2) % 1
          const h = 1 - 2 * u
          const x = (.167 + (i - 1) * .041) * Math.sin(5 * Math.PI * u)
          ball.position.set(s * 1.636, 1.404 + .312 * h + .024 * Math.abs(Math.sin(7 * Math.PI * u)), z + s * x)
        })
      })
    })
    return t => balls.forEach(move => move(t))
  }
})()
