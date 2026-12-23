// Ten shopfronts on the uphill lane
(() => {
  'use strict'
  window.Piece = window.Piece || {}
  const NAMES = ['konbini', 'ramen', 'arcade', 'manga', 'cats', 'records', 'karaoke', 'clothes', 'bakery', 'footbath']
  const titles = ['街マート', '麺処 あかね', 'ゲーム宇宙', 'まんが横丁', '猫カフェ ひなた', '月光レコード', 'カラオケ 星', '古着 つばめ', '小麦の丘', '足湯 月の湯']
  const icons = [...'🍙🍜🚀📚🐱🎵🎤👕🥐♨']
  const ink = 0x292340, milk = 0xfff6df, sun = 0xffca46, red = 0xf44247, mint = 0x46dcbb, sky = 0x54baff, rose = 0xff7da1
  const oak = 0xd48848, tea = 0x713f39, steel = 0x889ab1, q = Math.PI / 2
  const colors = [red, sun, sky, milk, mint, rose, 0x9863ee]
  const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
  function room (f, name) {
    const i = NAMES.indexOf(name)
    const a = [0x00a686, 0xb7212d, 0x4240bd, 0xec503b, 0xe88548, 0x216877, 0x952ca7, 0x288a83, 0xd7553b, 0x224677][i]
    const bg = '#' + a.toString(16).padStart(6, '0')
    const wall = [0xedfff7, 0xffd696, 0x353472, 0xffe5ad, 0xffedd4, 0x426478, 0x492563, 0xffd7ce, 0xffe3a1, 0xe8b57b][i]
    const old = [1, 3, 4, 8, 9].includes(i), dark = [2, 5, 6].includes(i)
    const beam = old ? tea : dark ? ink : a
    const b = f.box.bind(f), rod = f.rod.bind(f)
    const glow = (...v) => f.as('glow', () => b(...v))
    const glass = (...v) => f.as('glass', () => b(...v))
    const side = (s, fn) => f.at(2.15 * s, 0, .54, -s * q, fn)
    const left = fn => side(-1, fn), right = fn => side(1, fn)
    function sign (x, y, z, w, h, t, extra = {}) {
      b(w + .045, h + .045, .06, beam, x, y, z)
      f.sign({ t, w, h, at: [x, y, z + .05], bg, fg: '#ffffff', dots: 175, ...extra })
    }
    function print (x, y, z, w, h, t, icon, sub) {
      sign(x, y, z, w, h, t, { kind: 'poster', icon, sub, bg: '#ffcf48', rays: '#ff9d55', band: bg, fg: '#292340' })
    }
    function plant (x, y, z) {
      rod(.117, .08, .19, milk, x, y + .095, z)
      each(5, j => f.rock(.062, .135, .062, j % 2 ? 0x428f55 : 0x98db48, x + .09 * Math.cos(j * 5), y + .26 + j % 2 * .07, z + .09 * Math.sin(j * 5), { fine: 0 }))
    }
    function stool (x, z) {
      rod(.17, .19, .05, ink, x, .125, z)
      rod(.05, .05, .36, steel, x, .32, z)
      rod(.214, .2, .1, a, x, .55, z)
    }
    function sofa (n, c) {
      b(.68 * n + .218, .32, .69, beam, 0, .26, .36)
      b(.68 * n + .22, .76, .16, c, 0, .63, .09)
      each(n, j => {
        const x = (j - (n - 1) / 2) * .68
        b(.673, .16, .55, c, x, .49, .44)
        b(.67, .45, .14, c, x, .82, .196, -.11)
        b(.038, .038, .02, milk, x, .82, .27)
      })
      for (const s of [-1, 1]) b(.115, .36, .7, c, s * (.34 * n + .06), .56, .36)
    }
    function desk (x, z, w, d, y = .91, c = oak) {
      b(w - .06, y - .16, d - .055, [beam, c], x, (y + .04) / 2, z)
      b(w, .06, d, c, x, y - .03, z)
      const bays = Math.max(1, Math.round(w / .57))
      each(bays, j => {
        const u = x + (j - (bays - 1) / 2) * (w - .1) / bays
        b((w - .1) / bays - .024, y - .36, .035, dark ? ink : old ? oak : milk, u, y / 2 + .02, z + d / 2 - .017)
        b(.133, .028, .039, beam, u, y - .274, z + d / 2 + .012)
      })
      b(w - .04, .045, d - .035, sun, x, y - .13, z)
    }
    function till (x, z) {
      b(.4, .1, .31, ink, x, .96, z)
      b(.31, .21, .072, steel, x, 1.09, z, -.18)
      glow(.25, .14, .016, mint, x, 1.1, z + .04, -.18)
    }
    // Clear centre from the pavement to the back counter
    b(4.46, .1, 4.4, dark ? 0x463958 : old || i === 7 ? 0xd89c65 : 0xd6f1ed, 0, .05, -.05)
    each(13, j => b(4.23, .002, .009, dark ? a : old ? 0xaf7246 : steel, 0, .1, j * .32 - 1.98))
    b(4.46, 2.9, .1, wall, 0, 1.55, -2.2)
    b(4.46, .14, 4.4, milk, 0, 3.07, -.05)
    b(4.459, .58, .101, beam, 0, 2.71, 2.1)
    for (const s of [-1, 1]) {
      b(.1, 2.9, 4.21, wall, s * 2.18, 1.55, -.045)
      b(1.45, .49, .098, beam, s * 1.505, .345, 2.1)
      glass(1.34, 2.12, .045, sky, s * 1.505, 1.63, 2.1)
      for (const x of [.81, 2.17]) b(.09, 2.61, .15, beam, x * s, 1.405, 2.1)
      for (const y of [.61, 2.45]) b(1.37, .055, .12, beam, 1.49 * s, y, 2.1)
      b(.11, 2.9, .09, beam, 2.08 * s, 1.55, -2.11)
      b(.075, .17, 4.16, beam, 2.1 * s, .185, -.05)
      b(.08, .13, 4.16, beam, 2.1 * s, 2.93, -.05)
      for (const z of [-1.13, 1.04]) {
        const x = 1.02 * s
        rod(.03, .03, .125, ink, x, 2.94, z)
        rod(.09, .176, .112, a, x, 2.85, z)
        f.as('glow', () => rod(.14, .105, .065, 0xffed99, x, 2.77, z))
      }
    }
    b(4.22, .16, .075, beam, 0, .18, -2.1)

    f.at(0, 3.14 - 2.74 * 1.22, 0, 0, [1.27, 1.22, 1.26], () => {
      const floors = [2, 6, 7].includes(i) ? 3 : 2
      const pitch = 1.36 + i % 3 * .098, top = 3.23 + pitch * floors
      b(3.14, top - 2.74, 3.08, [wall, dark ? a : milk], 0, (top + 2.74) / 2, -.104)
      each(4, j => f.at(0, 0, -.104, j * q, () => {
        const z = j % 2 ? 1.57 : 1.54
        each(floors, k => {
          const y = 3.23 + (k + .5) * pitch
          b(3.16, .075, .1, beam, 0, y - pitch / 2, z)
          for (const s of [-1, 1]) {
            const x = .73 * s
            b(1.26, 1.03, .08, beam, x, y, z)
            b(1.15, .91, .035, (j + k + s + i) % 4 === 0 ? [sun, milk] : [0x235079, 0x8cdafb], x, y, z + .05)
            b(.045, .96, .04, beam, x, y, z + .08)
            if (old) b(1.34, .07, .124, tea, x, y + .53, z + .014)
          }
          if (!j && k === ([2, 3, 5].includes(i) ? 0 : i % floors)) {
            b(3.15, .095, .46, beam, 0, y - .51, z + .17)
            each(13, l => b(.035, .43, .04, beam, l * .24 - 1.44, y - .3, z + .365))
            b(3, .054, .06, beam, 0, y - .08, z + .365)
            plant(-.88, y - .46, z + .21)
          }
        })
      }))
      b(3.37, .14, 3.23, beam, 0, top + .07, -.12)
      b(1.1, .45, .77, steel, -.65, top + .365, -.57)
      each(5, k => b(.86, .035, .04, ink, -.65, top + .22 + k * .069, -.18))
      if (old) {
        rod(.35, .35, .64, milk, .71, top + .46, .1)
        for (const y of [.25, .69]) rod(.363, .363, .04, tea, .71, top + y, .1)
      } else plant(.64, top + .14, .31)
      sign(0, 2.963, 1.69, 3.27, .56, titles[i], { kind: 'ad', icon: icons[i], sub: ['24時間営業', '自家製麺', 'PLAY', '新刊・古本', '営業中', 'VINYL', '個室', 'VINTAGE', '焼きたて', '営業中'][i] })
      b(3.31, .54, .34, beam, 0, 2.96, 1.51)
      sign(1.45, 4.46, 1.997, .41, 1.89, ['便利', '中華そば', 'ゲーム', 'まんが', '猫カフェ', 'レコード', 'カラオケ', '古着', 'パン', '足湯'][i], { down: true })
      for (const y of [3.65, 5.22]) b(.09, .09, .53, beam, 1.45, y, 1.725)
      if (i === 1 || i === 9) {
        rod(.035, .035, 3.3, tea, 0, 2.49, 1.76, 0, 0, q)
        for (const s of [-1, 1]) {
          each(3, k => b(.303, .62, .045, a, s * (.84 + .319 * k), 2.19, 1.76))
          f.sign({ t: i === 9 ? 'ゆ' : '麺', w: .27, h: .32, bg: null, fg: '#ffffff', at: [1.16 * s, 2.22, 1.806] })
          b(.07, .066, .37, tea, 1.47 * s, 2.493, 1.79)
          rod(.025, .025, .86, ink, 1.47 * s, 2.06, 1.91)
          f.egg(.19, .272, .19, i === 9 ? sun : red, 1.47 * s, 1.62, 1.91)
          for (const y of [1.36, 1.88]) rod(.105, .105, .072, ink, 1.47 * s, y, 1.91)
        }
      } else each(11, j => {
        const c = j % 2 && (old || i === 7) ? milk : a
        b(.299, .07, .53, c, (j - 5) * .3, 2.58, 1.81, .26)
        b(.299, .12, .05, dark || !i ? sun : c, (j - 5) * .3, 2.46, 2.05)
      })

      // Each tenant dresses the upper facade and the window facing the lane
      if (!i) {
        for (const y of [2.69, 3.246, top - .08]) {
          b(3.36, .084, .33, a, 0, y, 1.541)
          glow(3.348, .034, .03, sun, 0, y, 1.717)
        }
      }
      if (i === 2 || i === 6) {
        for (const s of [-1, 1]) {
          b(.126, top - 3.16, .21, ink, s * 1.536, (top + 3.16) / 2, 1.488)
          glow(.064, top - 3.24, .03, s < 0 ? mint : rose, s * 1.536, (top + 3.24) / 2, 1.601)
        }
        each(13, k => f.as('glow', () => rod(.046, .046, .038, k % 2 ? rose : milk, (k - 6) * .242, 2.47, 2.083, q)))
        if (i === 2) b(1.74, 1.67, .183, ink, -.326, 6.944, 1.553)
        if (i === 2) print(-.326, 6.944, 1.66, 1.87, 1.822, '宇宙', '👾', 'GAME')
        else {
          each(9, k => {
            const h = .24 + Math.abs(Math.sin(k * 4)) * .68
            glow(.175, h, .133, colors[k % 7], k * .26 - 1.11, top - h / 2, 1.5)
          })
          each(5, j => f.as('glow', () => f.star(.078 + .02 * (j % 2), j % 2 ? sun : mint, -1.62, 2.939 + .32 * (j % 2), (j - 2) * .419, 0, q)))
        }
      }
      if (i === 5) {
        rod(.692, .692, .155, ink, -.667, 5.406, 1.61, q)
        rod(.273, .273, .04, sun, -.667, 5.406, 1.703, q)
        rod(.063, .063, .04, ink, -.667, 5.406, 1.736, q)
        f.ring(.525, .013, steel, -.667, 5.406, 1.69)
      }
      if (i === 1 || i === 9) {
        each(16, k => b(.185, .097, .57, i === 9 ? 0x364867 : tea, (k - 7.5) * .208, top + .04, 1.436, .292))
      }
      if (i === 8 || i === 4 || i === 7) {
        for (const x of [-.72, .72]) {
          b(1.18, .152, .207, a, x, top - pitch / 2 - .47, 1.585)
          each(6, j => {
            const u = x + (j - 2.5) * .17, y = top - pitch / 2
            f.rock(.104, .124, .085, 0x64bd50, u, y - .346, 1.604, { fine: 0 })
            f.rock(.062, .061, .061, j % 2 ? sun : rose, u, y - .265, 1.654, { fine: 0 })
          })
        }
      }
      if (i === 3) {
        b(1.79, .91, .185, tea, -.172, 5.271, 1.553)
        each(3, j => print(-.795 + .623 * j, 5.271, 1.66, .55, .941, ['冒険', '青春', '宇宙'][j], ['🐉', '🌸', '🚀'][j], '新刊'))
      }
    })
    for (const s of [-1, 1]) f.at(2.23 * s, 0, 0, s * q, () => {
      f.sign({ t: titles[i], at: [0, 2, .02], bg, fg: '#ffffff', w: 2.1, h: .52 })
    })
    print(-1.5, 1.55, 2.135, .66, .84, ['新発売', '人気', '新登場', '新刊', 'ようこそ', '試聴', '新曲', '入荷', '人気', '温泉'][i], icons[i], titles[i])
    f.at(0, 0, -.54, () => {
      // All-night grocer with a chilled drinks wall and onigiri
      if (!i) {
        desk(0, -1.31, 2.46, .65, .91, milk)
        till(.49, -1.29)
        sign(0, 2, -1.62, 2.35, .51, 'お会計')
        each(4, j => {
          const x = -.97 + j * .25
          f.plate([[-.104, 0], [0, .19], [.104, 0]], .112, milk, x, .922, -1.2, 0, 0, 0, .009)
          b(.075, .1, .12, ink, x, .96, -1.2)
        })
        for (const s of [-1, 1]) side(s, () => {
          b(1.99, 1.94, .105, s < 0 ? ink : milk, 0, 1.07, .095)
          each(4, k => {
            const y = .31 + k * .392
            b(2, .06, .425, milk, 0, y, .247)
            b(2, .034, .03, s < 0 ? sky : a, 0, y, .463)
            each(10, j => {
              const x = j * .19 - .855, c = colors[(k + Math.floor(j / 2)) % 7]
              b(.15, .246, .175, c, x, y + .152, .318)
              if (s < 0) b(.09, .055, .1, milk, x, y + .301, .318)
              b(.115, .062, .01, s < 0 ? milk : sun, x, y + .166, .408)
            })
          })
          b(2, .22, .16, a, 0, 1.996, .173)
          sign(0, 1.996, .24, 1.98, .22, s < 0 ? '冷たい飲み物' : 'お菓子')
          if (s < 0) {
            glass(1.98, 1.58, .02, sky, 0, 1.08, .49)
            for (const x of [-.98, 0, .98]) b(.04, 1.7, .055, steel, x, 1.07, .496)
          }
        })
      }
      // Three bowls at the red lacquer counter
      if (i === 1) {
        desk(0, -1.33, 3.02, .62)
        each(3, j => {
          const x = (j - 1) * .82
          stool(x, -.555)
          rod(.194, .102, .137, milk, x, .98, -1.287)
          rod(.176, .176, .01, 0xd36626, x, 1.05, -1.287)
          for (const r of [.066, .104, .138]) f.ring(r, .009, sun, x, 1.06, -1.29, q)
          rod(.06, .06, .022, milk, x + .06, 1.076, -1.23)
          rod(.034, .034, .016, sun, x + .06, 1.09, -1.23)
          for (const d of [.22, .25]) b(.016, .018, .38, red, x + d, .918, -1.29)
          sign(x, 1.92, -1.62, .66, .74, ['醤油\n七百円', '味噌\n八百円', '塩\n七百円'][j], { bg: '#fff5db', fg: '#562327' })
          rod(.062, .074, .18, tea, x - .263, 1, -1.49)
          rod(.047, .047, .05, red, x - .263, 1.11, -1.49)
        })
        left(() => print(-.04, 2.084, .06, 1.09, .853, '自慢の一杯', '🍜', '大盛り無料'))
        right(() => {
          desk(0, .25, 1.51, .46)
          each(4, j => {
            rod(.079, .066, .147, mint, -.52 + j * .2, .984, .24)
            rod(.071, .071, .01, ink, -.52 + j * .2, 1.057, .24)
          })
          b(.42, .56, .35, steel, .46, 1.19, .25)
          b(.34, .31, .07, ink, .46, 1.14, .429)
          sign(.46, 1.417, .43, .35, .123, 'お水')
          sign(-.24, 1.93, .06, 1.55, .33, '替え玉 百円')
        })
      }
      // Prize catcher and paired joystick cabinets
      if (i === 2) {
        desk(0, -1.27, 1.47, .74, .74, rose)
        glass(1.36, 1.16, .66, sky, 0, 1.32, -1.27)
        for (const x of [-.68, .68]) for (const z of [-1.59, -.95]) glow(.056, 1.2, .06, mint, x, 1.33, z)
        b(1.47, .29, .73, rose, 0, 2, -1.27)
        sign(0, 2, -.9, 1.33, .223, 'キャッチ！')
        b(.58, .26, .04, ink, 0, .407, -.854)
        b(.52, .08, .2, sun, .418, .755, -.85)
        rod(.06, .06, .043, red, .47, .811, -.825)
        rod(.024, .024, .42, steel, .1, 1.65, -1.24)
        for (const s of [-1, 1]) {
          b(.043, .25, .052, milk, .1 + s * .09, 1.382, -1.24, 0, 0, s * .74)
          b(.042, .14, .056, steel, .1 + s * .145, 1.233, -1.24, 0, 0, -s * .4)
          side(s, () => {
            for (const x of [-.434, .434]) {
              const c = x < 0 ? sky : rose
              desk(x, .35, .81, .634, .94, ink)
              b(.79, 1.01, .46, c, x, 1.43, .259)
              f.sign({ t: 'PLAY', at: [x + Math.sign(x) * .415, 1.45, .26], ry: Math.sign(x) * q, w: .34, h: .78, down: true, bg, fg: '#ffea50' })
              print(x, 1.374, .51, .66, .68, 'PLAY', x < 0 ? '👾' : '🏎️', 'START')
              sign(x, 1.868, .516, .76, .17, x < 0 ? '銀河' : '高速')
              rod(.018, .018, .159, steel, x - .2, 1, .601)
              f.ball(.053, red, x - .2, 1.08, .601)
              each(3, j => rod(.037, .037, .034, colors[j], x + j * .098, .954, .593))
              glow(.66, .05, .02, c, x, .31, .646)
            }
          })
        }
        each(8, j => {
          const x = (j % 4 - 1.5) * .315, z = -1.44 + .32 * Math.floor(j / 4)
          f.rock(.145, .155, .14, colors[j % 7], x, .882, z, { fine: 1 })
          for (const s of [-1, 1]) {
            f.rock(.048, .048, .048, colors[j % 7], x + .09 * s, 1, z, { fine: 0 })
            b(.024, .035, .028, ink, x + .053 * s, .903, z + .124)
          }
        })
      }
      // Floor-to-ceiling pocket editions and a table of new arrivals
      if (i === 3) {
        for (const s of [-1, 1]) side(s, () => f.at(0, 0, 0, 0, [.94, 1, 1], () => {
          b(2.4, 2.39, .11, tea, 0, 1.3, .09)
          for (const x of [-1.2, 0, 1.2]) b(.052, 2.39, .37, oak, x, 1.3, .23)
          each(7, k => {
            const y = .199 + k * .322
            b(2.39, .04, .39, oak, 0, y, .24)
            each(18, j => {
              const x = (j - 8.5) * .126 + (j < 9 ? -.03 : .03)
              const h = .228 + .017 * ((k + Math.floor(j / 4)) % 4)
              b(.119, h, .221, colors[(k * 4 + Math.floor(j / 3)) % 7], x, y + .02 + h / 2, .278)
            })
            for (const x of [-.6, .6]) b(1.134, .035, .013, milk, x, y + .079, .39)
          })
        }))
        desk(0, -1.362, 2.2, .55)
        each(3, j => {
          const x = (j - 1) * .653
          print(x, 1.71, -1.62, .55, .83, ['冒険', '青春', '宇宙'][j], ['🐉', '🌸', '🚀'][j], '新刊')
          each(4, k => b(.4, .063, .3, k % 2 ? milk : colors[j], x, .942 + k * .064, -1.365))
        })
      }

      // Sunlit cat lounge with a sisal climbing tree
      if (i === 4) {
        function cat (x, y, z, j) {
          const c = [0xffaa4d, milk, steel, 0xe49965, 0x454055][j]
          f.rock(.16, .143, .175, c, x, y + .131, z, { fine: 1 })
          f.rock(.153, .138, .133, c, x, y + .313, z + .035, { fine: 1 })
          for (const s of [-1, 1]) {
            f.cone(.064, .127, c, x + s * .095, y + .441, z + .037)
            b(.023, .033, .024, j === 4 ? sun : ink, x + s * .054, y + .328, z + .154)
            b(.074, .054, .086, milk, x + s * .069, y + .033, z + .142)
          }
          b(.03, .022, .02, rose, x, y + .294, z + .167)
          f.tube([[x + .09, y + .09, z], [x + .21, y + .063, z], [x + .223, y + .19, z - .05]], .031, c)
        }
        left(() => {
          sofa(3, mint)
          print(0, 1.737, .06, .9, 1.02, 'お昼寝', '🐾', 'お静かに')
        })
        desk(0, -1.36, 2.63, .55, .64)
        cat(-.91, .64, -1.336, 0)
        cat(.84, .64, -1.336, 1)
        plant(0, .64, -1.38)
        sign(0, 1.834, -1.62, 2.1, .42, 'ひなたぼっこ')
        right(() => {
          b(1.8, .09, .71, tea, 0, .145, .4)
          each(3, j => {
            const x = (j - 1) * .594, h = [1.24, 1.78, .69][j]
            rod(.09, .09, h - .19, oak, x, (h + .19) / 2, .396)
            each(4, k => rod(.098, .098, .026, milk, x, .29 + k * .075, .396))
            b(.57, .086, .591, sun, x, h, .396)
            cat(x, h + .043, .396, j + 2)
          })
        })
      }
      // Listening booth with a turntable and wall of singles
      if (i === 5) {
        const disc = (x, y, z, r, c, rx = q) => f.turn(x, y, z, rx, 0, 0, () => {
          rod(r, r, .031, 0x17172b, 0, 0, 0)
          rod(r * .39, r * .39, .016, c, 0, .021, 0)
          rod(.014, .014, .012, milk, 0, .033, 0)
        })
        desk(0, -1.324, 2.29, .648)
        stool(0, -.564)
        b(.91, .091, .546, steel, 0, .956, -1.327)
        disc(-.108, 1.016, -1.327, .233, red, 0)
        rod(.043, .043, .076, ink, .329, 1.034, -1.476)
        b(.035, .038, .37, milk, .249, 1.07, -1.349, 0, -.53)
        sign(0, 1.989, -1.62, 1.91, .396, '試聴コーナー')
        for (const s of [-1, 1]) {
          b(.414, .696, .386, tea, s * .812, 1.258, -1.36)
          for (const y of [1.134, 1.443]) disc(.812 * s, y, -1.16, y < 1.2 ? .166 : .095, steel)
          side(s, () => {
            desk(0, .271, 1.952, .47, .792)
            each(4, j => {
              const x = (j - 1.5) * .46
              each(6, k => b(.394, .39, .048, colors[(j + k) % 7], x, .985, .112 + .058 * k, -.11))
              disc(x, 1, .438, .156, sun)
              b(.399, .405, .033, colors[(j + 3) % 7], x, 1.68, .045)
              disc(x, 1.68, .076, .174, rose)
            })
            sign(0, 2.158, .048, 1.47, .218, s < 0 ? 'ジャズ' : 'ロック')
          })
        }
      }
      // Private singing room with a mirror ball and two microphones
      if (i === 6) {
        left(() => sofa(3, rose))
        right(() => {
          b(2.21, 1.328, .134, ink, 0, 1.52, .096)
          sign(0, 1.52, .19, 2.072, 1.211, '星の夜', { kind: 'ad', sub: '一緒に歌おう', icon: '🌠', rays: '#4144c2' })
          each(19, j => {
            const h = .15 + .376 * Math.abs(Math.sin(j * 1.914))
            glow(.071, h, .05, colors[j % 7], (j - 9) * .1, .213 + h / 2, .056)
          })
        })
        desk(0, -1.399, 1.815, .489, .78, ink)
        for (const s of [-1, 1]) {
          const x = .254 * s
          rod(.117, .139, .112, steel, x, .836, -1.348)
          rod(.041, .072, .348, ink, x, 1.028, -1.348)
          rod(.052, .052, .054, s < 0 ? sky : red, x, 1.142, -1.348)
          f.ball(.093, steel, x, 1.262, -1.348)
          glow(.048, 2.21, .043, mint, s * 1.23, 1.344, -1.614)
          glow(.06, .06, 4.15, rose, s * 2.084, 2.928, .48)
        }
        sign(0, 1.794, -1.62, 1.673, .48, '熱唱中')
        rod(.021, .021, .34, ink, 0, 2.83, -.39)
        f.rock(.158, .156, .158, sky, 0, 2.625, -.39, { fine: 2, rough: 0 })
        each(12, j => f.at(0, 2.625, -.39, j * Math.PI / 6, () => {
          glow(.064, .064, .019, colors[j % 7], 0, 0, .154)
          glow(.054, .054, .02, milk, 0, -.084, .129, .54)
        }))
      }
      // Vintage shirts, brass rail and scalloped fitting curtain
      if (i === 7) {
        for (const s of [-1, 1]) side(s, () => {
          for (const x of [-.94, .94]) {
            rod(.034, .034, 1.69, ink, x, .945, .39)
            b(.13, .048, .58, tea, x, .124, .39)
          }
          rod(.032, .032, 2, sun, 0, 1.78, .39, 0, 0, q)
          each(9, j => f.at((j - 4) * .202, 0, .39, 1.274, () => {
            const c = colors[(j + (s < 0 ? 1 : 3)) % 7]
            rod(.015, .015, .16, oak, 0, 1.713, 0)
            b(.428, .047, .03, oak, 0, 1.638, 0)
            b(.374, .65, .096, c, 0, 1.299, 0)
            b(.14, .063, .103, milk, 0, 1.611, 0)
            for (const d of [-1, 1]) b(.15, .235, .095, c, d * .219, 1.488, 0, 0, 0, d * .39)
          }))
          sign(0, 2.155, .059, 1.42, .236, s < 0 ? 'シャツ' : '新入荷')
        })
        b(.924, 1.928, .087, sun, -.567, 1.108, -1.59)
        b(.822, 1.813, .044, [0x749abf, 0xd0ffff], -.567, 1.108, -1.531)
        for (const y of [1.32, 1.54]) b(.62, .066, .022, milk, -.567, y, -1.503, 0, 0, .64)
        b(1.27, .082, .607, tea, .667, 2.079, -1.343)
        each(10, j => rod(.081, .081, 1.838, j % 2 ? rose : 0xc53b72, .115 + j * .123, 1.129, -1.119 + j % 2 * .041))
        sign(.65, 2.211, -1.064, .891, .26, '試着室')
      }

      // Morning bakery with a glazed pastry case and deck oven
      if (i === 8) {
        function loaf (x, y, z, n) {
          f.rock(.118, .083, .088, n % 2 ? 0xf7af45 : 0xdf8032, x, y + .068, z, { fine: 1 })
          for (const s of [-1, 1]) b(.021, .018, .105, 0xffdc88, x + s * .034, y + .139, z, 0, .263)
        }
        desk(0, -1.32, 2.236, .623, .68)
        glass(2.19, .631, .57, sky, 0, 1, -1.32)
        for (const x of [-1.072, 1.072]) b(.049, .652, .57, sun, x, 1, -1.32)
        each(2, k => {
          const y = .69 + k * .305
          b(2.167, .035, .531, milk, 0, y, -1.32)
          each(7, j => loaf((j - 3) * .284, y + .019, -1.265, j + k))
        })
        b(2.22, .057, .591, oak, 0, 1.33, -1.32)
        sign(0, 1.936, -1.62, 1.96, .396, '毎朝焼きたて')
        left(() => {
          desk(0, .314, 1.625, .55)
          each(2, j => {
            const x = j * .797 - .394
            b(.743, .104, .496, tea, x, .96, .314)
            for (const z of [.081, .55]) b(.756, .096, .042, oak, x, 1.037, z)
            each(4, k => f.rock(.076, .329, .074, 0xe59a44, x + (k - 1.5) * .163, 1.289, .33, { fine: 1 }))
          })
          sign(0, 1.99, .06, 1.36, .279, 'バゲット')
        })
        right(() => {
          b(.916, 1.502, .548, steel, -.596, .851, .318)
          for (const y of [.577, 1.18]) {
            b(.788, .463, .061, ink, -.596, y, .608)
            glow(.666, .271, .033, [red, sun], -.596, y, .639)
            b(.72, .054, .104, milk, -.596, y + .157, .672)
          }
          desk(.65, .231, .958, .396, .837)
          plant(.941, .837, .238)
          print(.585, 1.604, .048, .661, .891, '朝食', '☕', '珈琲')
        })
        stool(1.04, .69)
      }
      // Cedar foot spa with a tiled mountain mural
      if (i === 9) {
        b(2.794, .402, .501, tea, 0, .2995, -1.369)
        each(13, j => b(.206, .08, .511, oak, (j - 6) * .212, .54, -1.369))
        b(2.748, .135, .707, 0x287e98, 0, .168, -.761)
        glass(2.738, .092, .711, mint, 0, .278, -.761)
        for (const s of [-1, 1]) {
          b(.1, .267, .823, oak, 1.365 * s, .2335, -.761)
          side(s, () => {
            desk(.013, .235, 1.35, .42, .721)
            each(3, k => {
              b(.513, .092, .303, k % 2 ? mint : milk, -.211, .767 + .092 * k, .223)
            })
            plant(.463, .721, .245)
            sign(0, 1.721, .06, 1.127, .368, s < 0 ? '手ぬぐい' : 'ごゆっくり')
          })
        }
        b(2.761, .26, .099, oak, 0, .23, -.389)
        sign(0, 1.729, -1.62, 2.398, 1.149, '富士の湯', { kind: 'ad', bg: '#358cc4', icon: '🗻', sub: '足湯', rays: '#59c4dc' })
        each(5, j => f.as('glass', () => {
          const x = (j - 2) * .517
          f.tube([[x, .318, -.644], [x + .068, .442, -.644], [x - .043, .601, -.637], [x + .021, .777, -.638]], .044, milk, .009)
        }))
      }
    })
    // A street-facing perch, with space under the writing ledge
    function ledge (s) {
      const x = 1.43 * s
      b(1.25, .075, .48, oak, x, .855, 1.79)
      for (const d of [-1, 1]) b(.063, .72, .39, beam, x + d * .55, .46, 1.81)
      stool(1.14 * s, 1.063)
    }
    function drink (x, y, z, c) {
      rod(.078, .058, .15, c, x, y + .075, z)
      rod(.069, .069, .008, tea, x, y + .151, z)
      b(.025, .19, .025, milk, x + .034, y + .19, z, -.21)
    }
    function bottle (x, y, z, c) {
      b(.105, .176, .105, milk, x, y + .088, z)
      b(.076, .055, .076, c, x, y + .201, z)
      b(.091, .061, .014, c, x, y + .091, z + .053)
    }
    if (![2, 4, 6, 8, 9].includes(i)) ledge(-1)
    if ([0, 1, 5].includes(i)) drink(-1.04, .893, 1.74, rose)
    if (!i) {
      desk(1.45, 1.74, 1.23, .54)
      f.at(1.45, .91, 1.74, Math.PI, () => {
        b(.5, .63, .36, ink, -.29, .315, 0)
        sign(-.29, .5, .19, .44, .18, '珈琲')
        b(.38, .05, .2, steel, -.29, .026, .26)
        b(.08, .09, .1, steel, -.29, .319, .219)
        drink(-.29, .051, .24, milk)
        b(.55, .13, .44, steel, .282, .065, 0)
        b(.51, .015, .4, 0xb76023, .282, .133, 0)
        each(6, j => rod(.068, .068, .07, j % 2 ? milk : sun, .12 + j % 3 * .16, .159, j < 3 ? -.09 : .09))
        sign(.28, .075, .225, .46, .12, 'おでん')
      })
    }
    if (i === 1) {
      f.at(-1.87, 0, -.24, q, () => {
        desk(0, 0, 1.12, .52, .91, red)
        b(1.04, .32, .42, steel, 0, 1.07, 0)
        for (const x of [-.24, .24]) {
          rod(.193, .17, .26, milk, x, 1.36, 0)
          rod(.204, .204, .04, steel, x, 1.51, 0)
          b(.1, .06, .04, ink, x, 1.55, 0)
          rod(.044, .044, .051, red, x, 1.06, .222, q)
        }
      })
      each(5, j => b(.022, .31, .022, oak, -1.8 + j * .019, 1.08, 1.83, 0, 0, .2 - j * .1))
      rod(.092, .075, .18, red, -1.76, .983, 1.83)
      sign(0, 2.679, -2.13, 2.62, .29, '本日もスープ完売まで')
    }
    if (i === 2) {
      stool(-1.04, -.43)
      stool(1.04, -.43)
      f.at(1.5, 0, 1.66, Math.PI, () => {
        desk(0, 0, 1.19, .69, .79, red)
        b(1.16, .98, .15, ink, 0, 1.28, -.26)
        print(0, 1.468, -.167, 1, .49, '太鼓', '🥁', 'RHYTHM')
        for (const x of [-.271, .271]) {
          rod(.236, .236, .38, x < 0 ? sky : red, x, .98, .105, .91)
          rod(.224, .224, .044, milk, x, 1.104, .266, .91)
          b(.42, .03, .028, sun, x, .62, .35)
        }
      })
    }
    if (i === 3) {
      b(.54, .014, .38, milk, -1.22, .9, 1.8, 0, .08)
      for (const x of [-1.34, -1.1]) b(.194, .005, .267, sky, x, .909, 1.8)
      b(.017, .017, .31, ink, -1.55, .902, 1.8, 0, -.26)
      rod(.08, .074, .16, red, -1.82, .973, 1.81)
      each(4, j => b(.024, .249, .024, colors[j], -1.865 + j * .03, 1.083, 1.81, 0, 0, .3 - j * .2))
      f.at(1.47, 0, 1.77, Math.PI, () => {
        desk(0, 0, 1.1, .5)
        each(3, j => print((j - 1) * .34, 1.14, 0, .282, .42, '旅', ['🗼','🚃','🌙'][j], '東京'))
      })
    }
    if (i === 4) {
      desk(1.49, 1.72, 1.12, .49, .69)
      rod(.115, .096, .25, rose, 1.65, .815, 1.76)
      for (const d of [-1, 1]) {
        b(.022, .61, .021, tea, 1.65 + d * .096, 1.086, 1.76, 0, 0, -d * .33)
        f.rock(.075, .111, .072, d < 0 ? mint : sun, 1.65 + d * .2, 1.39, 1.76, { fine: 1 })
      }
      rod(.171, .128, .091, mint, 1.19, .735, 1.65)
      each(6, j => b(.051, .045, .042, tea, 1.12 + j % 3 * .068, .79, j < 3 ? 1.61 : 1.69))
    }
    if (i === 5) {
      b(.31, .03, .24, steel, -1.55, .908, 1.8)
      b(.047, .39, .046, ink, -1.55, 1.11, 1.8)
      f.ring(.181, .025, sun, -1.55, 1.177, 1.79, 0, 0, 0, Math.PI)
      for (const x of [-1.73, -1.37]) b(.1, .18, .151, ink, x, 1.122, 1.79)
      print(1.62, 1.72, -2.13, .74, 1.13, '夜風', '🌙', 'LIVE')
    }
    if (i === 6) {
      f.at(1.55, 0, 1.7, Math.PI, () => {
        desk(0, 0, 1.03, .58, .77, ink)
        rod(.202, .202, .075, sun, -.19, .811, 0)
        rod(.179, .179, .016, milk, -.19, .85, 0)
        each(8, j => rod(.038, .038, .026, steel, -.19 + .198 * Math.sin(j * q / 2), .817, .198 * Math.cos(j * q / 2)))
        drink(.25, .77, 0, sky)
      })
      b(.61, .39, .064, steel, .62, 1.006, -1.84, -.18)
      each(3, j => glow(.49, .068, .02, colors[j], .62, .9 + .101 * j, -1.77 - j * .018, -.18))
      each(7, j => f.star(.06 + .03 * (j % 2), colors[j], -2.117, 1.71 + .27 * Math.sin(j * 2), j * .4 - 1.21, 0, q))
    }
    if (i === 7) {
      desk(-1.47, -1.81, .77, .58, .85)
      rod(.05, .081, .35, tea, -1.46, 1.025, -1.78)
      rod(.291, .291, .038, sun, -1.46, 1.21, -1.78)
      rod(.15, .178, .184, sun, -1.46, 1.32, -1.78)
      rod(.178, .181, .051, red, -1.46, 1.26, -1.78)
      each(4, j => {
        b(.46, .074, .32, colors[j], -1.63, .93 + j * .074, 1.8)
        b(.1, .033, .024, milk, -1.63, .93 + j * .074, 1.638)
      })
      b(.41, .105, .26, tea, -1.09, .945, 1.8)
      each(5, j => rod(.043, .043, .021, colors[j], -1.24 + j % 3 * .121, 1.006, 1.74 + .104 * Math.floor(j / 3)))
    }
    if (i === 8) {
      drink(1.87, .837, .421, mint)
      b(.86, .041, .462, ink, 1.851, 1.626, -.59, 0, q)
      each(3, j => {
        const z = -.86 + .27 * j
        f.rock(.12, .103, .12, sun, 1.85, 1.723, z, { fine: 1 })
        for (const d of [-.033, .033]) {
          b(.164, .017, .014, milk, 1.85, 1.81, z + d)
          b(.014, .017, .165, milk, 1.85 + d, 1.811, z)
        }
      })
      f.at(-1.52, 0, 1.72, Math.PI, () => {
        desk(0, 0, 1.08, .49)
        plant(-.313, .91, 0)
        each(4, j => b(.45, .038, .36, j % 2 ? oak : tea, .17, .929 + j * .038, 0))
        b(.04, .023, .34, steel, .12, 1.074, 0, 0, .26)
      })
    }
    if (i === 9) {
      f.at(1.56, 0, 1.53, Math.PI, () => {
        desk(0, 0, .88, .57, .64, milk)
        b(.87, 1.03, .081, sky, 0, 1.15, -.231)
        each(3, j => {
          b(.87, .043, .455, steel, 0, .667 + j * .294, .013)
          each(5, k => bottle((k - 2) * .153, .689 + j * .294, .09, [red, mint, sky][j]))
        })
        for (const x of [-.42, .42]) b(.045, 1, .5, milk, x, 1.14, 0)
        glass(.813, .892, .018, sky, 0, 1.103, .233)
        b(.89, .2, .54, a, 0, 1.651, 0)
        sign(0, 1.65, .272, .78, .168, '牛乳')
      })
      for (const x of [-1.75, 1.75]) {
        rod(.18, .14, .236, oak, x, .218, -1.83)
        each(5, j => b(.054, .103, .074, mint, x + (j - 2) * .052, .346, -1.83))
        b(.065, .496, .064, oak, x, .527, -1.994)
        b(.065, .065, .24, oak, x, .76, -1.89)
        glass(.041, .42, .041, sky, x, .548, -1.785)
      }
    }
    // Back lane service door, louvres, meter and rainwater pipe
    f.at(0, 0, -2.25, Math.PI, () => {
      b(1.12, 2.23, .031, beam, -.96, 1.115, .011)
      b(.96, 2.09, .014, steel, -.96, 1.065, .028)
      b(.73, .55, .012, [ink, sky], -.96, 1.674, .037)
      each(4, j => b(.017, .555, .01, beam, -1.2 + .16 * j, 1.674, .044))
      b(.16, .045, .013, sun, -.65, .907, .041)
      b(1.35, .38, .025, ink, .88, 2.29, .012)
      each(4, j => b(1.29, .039, .021, steel, .88, 2.17 + j * .081, .031))
      b(.38, .51, .034, steel, .53, 1.22, .016)
      b(.24, .114, .012, ink, .53, 1.3, .037)
      for (const x of [.47, .59, 1.91]) {
        const h = x > 1 ? 3.1 : .97
        b(.048, h, .038, beam, x, h / 2, .017)
      }
      b(4.45, .116, .041, beam, 0, 2.94, .018)
    })
    // A clerestory in each rear corner and matching timber trim
    for (const s of [-1, 1]) {
      const x = 1.65 * s
      b(.764, .476, .066, beam, x, 2.45, -2.126)
      b(.675, .38, .03, dark ? [sky, rose] : [sky, milk], x, 2.45, -2.088)
      for (const d of [-1, 1]) b(.026, .4, .027, beam, x + d * .117, 2.45, -2.069)
      b(.81, .05, .163, beam, x, 2.208, -2.076)
      b(.057, .072, 4.16, beam, s * 2.104, 2.58, -.055)
      b(.069, 2.85, .074, beam, s * 2.094, 2.9 / 2 + .1, 1.99)
      if (!old) {
        b(.029, 2.86, .08, beam, 2.232 * s, 1.44, -1.94)
        b(.03, .119, 4.32, beam, 2.232 * s, 2.938, -.05)
      }
    }
    f.at(-1.5, 0, 2.049, Math.PI, () => {
      b(.695, .878, .069, beam, 0, 1.55, -.032)
      sign(0, 1.552, .018, .56, .28, ['24H', '営業中', '100円', '新刊', '禁煙', 'VINYL', '予約', '古着', 'OPEN', '足湯'][i])
    })
    if (i === 1 || i === 9) {
      // Slatted cedar wainscot
      for (const s of [-1, 1]) {
        b(.046, .684, 4.04, oak, 2.111 * s, .452, -.041)
        each(23, j => b(.047, .635, .043, tea, 2.085 * s, .447, j * .177 - 1.99))
        b(.089, .063, 4.05, tea, 2.097 * s, .799, -.041)
      }
    }
    if (i === 2 || i === 6) {
      for (const s of [-1, 1]) {
        glow(.045, .054, 4.1, s < 0 ? mint : rose, 2.062 * s, 2.58, -.05)
        const x = s * 1.38
        if (i === 2) print(x, 1.43, -2.127, .72, 1.12, s < 0 ? '挑戦' : '景品', s < 0 ? '🏆' : '🧸', 'PLAY')
        else {
          b(.431, .89, .306, ink, s * 1.66, 1.57, -2.016)
          for (const y of [1.414, 1.802]) {
            rod(.17, .17, .048, steel, s * 1.66, y, -1.855, q)
            rod(.103, .103, .044, a, s * 1.66, y, -1.819, q)
          }
        }
      }
    }
    if (i === 4) {
      for (const s of [-1, 1]) {
        b(.82, .068, .32, oak, s * 1.42, 1.38, -2.003)
        plant(s * 1.56, 1.414, -1.988)
        each(4, j => {
          const x = s * (.32 + j * .235)
          b(.14, .096, .028, tea, x, 1.087 + j * .07, -2.14)
          each(3, k => b(.032, .048, .03, tea, x + (k - 1) * .061, 1.188 + j * .07, -2.141))
        })
      }
    }
    if (i === 3 || i === 8 || !i) {
      for (const s of [-1, 1]) {
        const x = 1.64 * s
        b(.7, 1.72, .299, beam, x, .96, -2.009)
        each(4, j => {
          const y = .263 + j * .387
          b(.713, .043, .404, old ? oak : milk, x, y, -1.945)
          each(5, k => {
            const u = x + .122 * (k - 2)
            if (!i) bottle(u, y + .022, -1.812, colors[(j + 2) % 7])
            else {
              const h = .229 + ((k + j) % 3) * .03
              b(.109, h, .152, i === 8 ? [oak, sun] : colors[(j + k) % 7], u, y + .021 + h / 2, -1.813)
              b(.083, .061, .012, milk, u, y + .15, -1.734)
            }
          })
        })
      }
    }
  }

  // Midnight groceries and a hot snack bar
  Piece.konbini = (f) => room(f, 'konbini')

  // Scarlet noodle bar with twin stockpots
  Piece.ramen = (f) => room(f, 'ramen')

  // Prize bears and a rhythm corner
  Piece.arcade = (f) => room(f, 'arcade')

  // Pocket comics and a window drawing desk
  Piece.manga = (f) => room(f, 'manga')

  // Five cats and a sunny climbing tree
  Piece.cats = (f) => room(f, 'cats')

  // Listening counter and secondhand vinyl
  Piece.records = (f) => room(f, 'records')

  // Starlight singalong with a percussion tray
  Piece.karaoke = (f) => room(f, 'karaoke')

  // Vintage shirts and a hat fitting mirror
  Piece.clothes = (f) => room(f, 'clothes')

  // Breakfast counter and double deck oven
  Piece.bakery = (f) => room(f, 'bakery')

  // Cedar bath and chilled milk stand
  Piece.footbath = (f) => room(f, 'footbath')
})()
