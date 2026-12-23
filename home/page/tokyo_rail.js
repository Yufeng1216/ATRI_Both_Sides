// The railway of Tokyo as one sees it: a piece of track on its curve, the masts, and the station of every ward.
/* global Shitamachi, Ads, TokyoMap, Train */
'use strict'
const Rail = (() => {
  const { cos, sin, PI, H, pm, row, tile, edge, shadow, wire, oval, cut, dark, beam, oak, pane, sun, verm, bulb } = Shitamachi
  const milk = 0xfff4da, steel = [0x889aaa, 0xe2edf4], brass = 0xe9b354, mint = 0x56ffaf
  // `long` blocks of track, their middle `s` blocks along the line (tokyo_map.js): rails that bend with it, and the wire above
  function track (f, i, s, long) {
    const L = TokyoMap.rail; const o = L.at(s); const BALL = TokyoMap.R + 1; const on = (p, d) => p[0] * d[0] + p[1] * d[1] + p[2] * d[2]
    const path = (y, z, n = 5) => row(n, (_, a) => { const p = L.at(s + a * (long + .02) / (n - 1), z).v.map(q => q * (BALL + y)); return [on(p, o.t), y < 1 ? y : on(p, o.v) - BALL, on(p, o.right)] }) // Scene.bed lays what is low on the ball
    for (const k of pm) { wire(f, path(.05, k * .66), .042, steel, 4); wire(f, path(.012, k * .66), .07, edge, 4) }
    wire(f, path(4.3, 0), .022, dark, 4)
    f.as('small', () => row(4, (_, a) => { const [x, , z] = path(.02, 0, 9)[4 + a * 2 | 0]; for (const k of pm) f.box(.09, .05, .2, tile, x, .025, z + k * .66) }))
    void i
  }
  // Riveted mast, tension brace and porcelain skirts
  function pole (f, i) {
    shadow(f, .28)
    f.rod(.057, .096, 5.2, tile, 0, 2.6, 0)
    for (const y of [.14, .43, 4.7, 5.12]) f.rod(y < 1 ? .12 : .084, y < 1 ? .12 : .084, y < .2 ? .28 : .1, edge, 0, y, 0)
    f.box(.085, .08, 1.86, steel, 0, 4.7, .97)
    for (const y of [4.12, 5.12]) wire(f, [[0, y, .06], [0, 4.7, y < 5 ? .79 : 1.65]], .027, tile, 1)
    f.rod(.024, .024, .36, dark, 0, 4.48, 1.86)
    for (const y of [4.43, 4.5, 4.57]) f.rod(.049, .079, .054, milk, 0, y, 1.86)
    if (!(i % 3)) {
      f.box(.22, .56, .27, dark, 0, 3.56, .19)
      for (const k of pm) {
        f.box(.29, .035, .24, tile, 0, 3.69 + k * .13, .19)
        f.as('glow', () => f.rod(.085, .085, .24, k < 0 ? mint : 0x883837, 0, 3.56 + k * .13, .19, 0, 0, H))
      }
    }
    if (i % 2) f.box(.25, .36, .04, dark, 0, 2.38, .1).sign({ t: '徐行', down: true, bg: '#ffd445', at: [0, 2.38, .14], w: .21, h: .33 })
  }
  // House paint, fascia and enamel trim
  const coats = [[steel, tile, 0x29bcca], [0xe8c899, 0x53665a, brass], [0xb45b40, 0x48353b, 0xe8ad68], [milk, beam, 0x298569], [0xe8d9be, 0x203f46, brass],
    [0x273249, 0x171934, 0xbd92ff], [0xf3ffff, 0x1365ac, 0xff6659], [milk, beam, 0x357769], [0xc65642, 0x265e62, 0xffc45b]]
  // which of the nine buildings each ward has, and its own paint where two share one
  const FORM = { shinjuku: 0, ueno: 1, ikebukuro: 2, ryogoku: 3, ginza: 4, roppongi: 5, odaiba: 6, harajuku: 7, beika: 8, asakusa: 7, akihabara: 0, shibuya: 5 }
  const OWN = { asakusa: [0xffe8c4, 0xb8352a, 0x3f7f6a], akihabara: [0xf3f0e6, 0x26356e, 0xffc83a], shibuya: [0x3d4660, 0x1f2738, 0x7ee04a] }
  function station (f, s, no) {
    const i = FORM[s.key], [wall, trim, pop] = OWN[s.key] || coats[i], b = f.box.bind(f), light = (...args) => f.as('glow', () => b(...args))
    const label = (t, x, y, z, w, h, bg = '#fffdf1', fg = '#182539', more = {}) => f.sign({ t, at: [x, y, z], w, h, bg, fg, dots: 150, ...more })
    const disc = (x, y, z, r, d, c) => f.rod(r, r, d, c, x, y, z, H)
    const next = k => Train.STOPS[(no + 12 - s.side * k) % 12].sign
    // Illuminated passage and return walls
    shadow(f, 2.1, 1.54)
    b(3.8, .45, 2.98, wall, 0, 2.775, -.11)
    light(1.45, .07, .32, milk, 0, 2.515, .35)
    for (const k of pm) {
      b(.95, 2.55, 2.46, wall, k * 1.425, 1.275, -.37)
      b(.12, 2.55, .55, trim, k * 1.84, 1.275, 1.135)
      b(.09, 2.55, .49, trim, k * 1.005, 1.275, 1.105)
      // Twin IC readers
      b(.24, .89, .99, steel, k * .68, .445, .72)
      b(.26, .13, 1.03, dark, k * .68, .955, .72)
      b(.23, .14, .025, pop, k * .68, .72, 1.225)
      f.as('glow', () => f.rod(.097, .097, .022, mint, k * .68, 1.031, 1.055))
      label('IC', k * .68, .72, 1.26, .19, .12, '#12685f', '#fff')
      f.at(k * 1.9, 0, -.36, k * H, () => {
        b(2.35, .32, .075, trim, 0, .16, .038)
        b(1.88, 1.16, .04, trim, 0, 1.56, .02)
        for (const x of [-.61, 0, .61]) b(.54, 1, .03, pane, x, 1.56, .055)
        b(2, .09, .13, pop, 0, .94, .065)
      })
    }
    // Tiled skirting and the ticket hall wayfinder
    b(1.86, .32, .07, trim, 0, 2.24, -1.35)
    label('出口　↑', 0, 2.24, -1.29, 1.28, .26, '#ffdc42')
    for (const k of pm) b(.05, .28, 2.26, trim, k * .925, .14, -.33)
    // Fare cabinet, route list and framed local bill
    b(.68, 1.61, .48, steel, -1.41, .805, 1.1)
    b(.6, .72, .06, dark, -1.41, 1.07, 1.37)
    label('きっぷ', -1.41, 1.51, 1.365, .59, .15, '#168564', '#fff')
    light(.48, .28, .025, 0x93efff, -1.41, 1.205, 1.4125)
    for (const k of pm) b(.17, .058, .04, k < 0 ? mint : sun, -1.41 + k * .14, .91, 1.42)
    b(.38, .13, .04, dark, -1.41, .55, 1.36)
    label('運賃', 1.41, 2.04, 1.285, .67, .72, '#fff9df', '#1e3547', { kind: 'list', rows: [next(1) + ' 160円', next(-1) + ' 160円', '小児 半額'] })
    b(.71, .77, .39, trim, 1.41, 2.04, 1.055)
    b(.69, 1.06, .31, trim, 1.41, 1.08, 1.015)
    label('', 1.41, 1.08, 1.2, .62, .99, null, null, { kind: 'poster', ...Ads.poster(3 * no + 2) })
    label('チャージ', -1.41, 1.2, 1.45, .45, .16, '#93efff')
    b(.68, .38, .37, trim, -1.41, 1.8, 1.045)
    label('交通系 IC', -1.41, 1.8, 1.255, .62, .28, '#167558', '#fff')
    // The front to the town: one walks right through to the platform
    f.at(0, 0, -1.6, PI, () => {
      const [low, high] = i === 5 ? ['#1f2738', '#ffffff'] : ['#ffffff', '#1c2b45']
      b(3.96, .12, .82, trim, 0, 2.62, .36)
      b(3.96, .05, .05, pop, 0, 2.7, .77)
      light(1.7, .04, .3, milk, 0, 2.545, .4)
      b(3.1, .74, .12, trim, 0, 3.13, .1)
      label(s.sign + '駅', 0, 3.2, .185, 2.9, .44, low, high)
      label(s.kana, 0, 2.89, .185, 2.9, .15, low, high)
      for (const k of pm) {
        b(.1, 2.5, .1, trim, k * 1.0, 1.25, .04)
        b(.09, 2.56, .09, trim, k * 1.88, 1.28, .68)
        b(.72, 1.04, .06, trim, k * 1.44, 1.36, .03)
        light(.5, .05, .05, bulb, k * 1.44, 2.02, .09)
      }
      label('', 1.44, 1.36, .085, .63, .95, null, null, { kind: 'poster', ...Ads.poster(3 * no + 1) })
      label('路線図', -1.44, 1.36, .085, .63, .95, '#fff9df', '#1e3547', { kind: 'list', rows: [next(-1), '● ' + s.sign, next(1), next(2)] })
      f.box(.5, .34, .4, [0x8c8f98, 0xc6c7ca], 1.5, .16, .34)
      f.rock(.26, .22, .2, [0x2f7d4f, 0x9cc76a], 1.5, .44, .34, { fine: 1, seed: no })
    })
    // Waiting shelter and slatted seat
    const span = [7.5, 7.3, 7.15, 7.2, 7.6, 8, 7.8, 7.25, 6.7][i], thick = i === 5 ? .08 : .17
    const shift = i === 8 ? -.18 : 0 // clear the line mast at Beika
    b(span, thick, 1.10, i === 6 ? wall : trim, shift, 2.87 + thick / 2, 2.10)
    b(span, .06, .04, pop, shift, 2.91, 2.67)
    // Copper ribs, timber rafter tails or a luminous leading edge
    if (i === 5) light(span - .08, .027, .02, mint, 0, 2.866, 2.655)
    else if (i === 4 || i === 6) b(span - .16, .045, .04, trim, 0, 3.012, 2.67)
    else row(i === 3 ? 31 : 17, (j, a) => {
      const x = shift + a * (span - .22) / (i === 3 ? 30 : 16)
      if (i === 3) f.rod(.06, .06, 1.13, pop, x, 3.04, 2.12, H)
      else b(.074, .095, 1.13, i === 7 ? oak : i === 8 ? wall : steel, x, 3.045, 2.13)
    })
    for (const k of pm) {
      const x = i === 8 ? (k > 0 ? 1.77 : -2.54) : shift + k * (span / 2 - .18)
      b(.09, 2.87, .09, trim, x, 1.435, 1.75)
      b(.16, .22, .16, edge, x, .11, 1.75)
      b(.81, .09, .18, trim, x - k * .32, 2.825, 1.75)
      light(1.48, .07, .16, milk, k * 1.31, 2.835, 2.39)
      wire(f, [[x, 2.27, 1.75], [x - k * .51, 2.86, 1.75]], .032, i === 4 ? brass : trim, 1)
      const leg = 2.6 + k * .51
      b(.085, .38, .32, trim, leg, .19, 1.72)
      b(.07, .42, .06, trim, leg, .66, 1.54)
      b(1.4, .07, .19, oak, 2.6, .415, 1.72 + k * .105)
      b(1.4, .13, .06, oak, 2.6, .72 + k * .08, 1.59)
      b(.035, .19, .045, dark, -2 + k * .86, 2.775, 1.86)
    }
    // Line diagram reads in the direction of travel
    b(2.46, .62, .09, dark, -2, 2.37, 1.86)
    label(s.sign, -2, 2.535, 1.93, 2.38, .23)
    label(s.kana, -2, 2.36, 1.93, 2.38, .12)
    label('', -2, 2.255, 1.93, 2.38, .09, '#41ac45')
    label(i === 8 ? 'Beikachō' : i === 3 ? 'Ryōgoku' : s.key[0].toUpperCase() + s.key.slice(1), -2, 2.15, 1.93, .9, .12)
    for (const k of pm) label(next(k), -2 + k * .82, 2.15, 1.93, .74, .12)
    // Beika cycle rack and a step-through bicycle
    if (i === 8) f.turn(-2.32, 0, .97, 0, -1.30, 0, .73, () => {
      for (const k of pm) {
        f.ring(.32, .031, dark, k * .49, .36, 0)
        f.ring(.286, .012, steel, k * .49, .36, 0)
        f.as('small', () => row(5, j => b(.009, .57, .01, steel, .49 * k, .36, 0, 0, 0, j * PI / 5)))
        wire(f, [[.31, 0, k * .09], [.31, .46, k * .09], [.65, .46, k * .09], [.65, 0, k * .09]], .026, edge)
      }
      for (const path of [[[-.49, .36], [-.08, .31], [.32, .74]], [[-.49, .36], [-.19, .72]], [[-.08, .31], [-.23, .96]], [[.49, .36], [.32, 1.08]]]) {
        wire(f, path.map(([x, y]) => [x, y, .04]), .032, verm, 2)
      }
      b(.27, .07, .14, dark, -.23, .96, .04)
      b(.04, .04, .51, steel, .32, 1.08, .04)
      disc(-.08, .31, .08, .094, .04, steel)
    })
    // Enamel dial
    function clock (x, y, z, r) {
      disc(x, y, z + .045, r, .09, trim)
      disc(x, y, z + .1, .86 * r, .02, milk)
      f.as('small', () => row(12, (_, a, t) => b(.024, .13 * r, .018, dark, x - .71 * r * sin(t), y + .71 * r * cos(t), z + .12, 0, 0, t)))
      for (const t of [-1.05, .88]) b(.037, .6 * r, .02, dark, x - .28 * r * sin(t), y + .28 * r * cos(t), z + .135, 0, 0, t)
      disc(x, y, z + .14, .038, .018, verm)
    }
    // Bonded brick accents
    if (i === 8 || i === 2) f.as('small', () => {
      for (const k of pm) row(6, (j, a) => {
        b(.23, .095, .024, j % 2 ? 0xe78055 : 0xa64030, k * (1.72 - j % 2 * .24), 3.14 + j * .14, 1.312)
        row(4, (_, u) => b(.024, .11, .32, j % 2 ? 0xe68053 : 0x9f4536, k * 1.912, 3.1 + j * .15, -.19 + u * .64 + j % 2 * .16))
      })
    })
    const name = (x, y, z, w, bg, fg) => {
      b(w, .62, .09, trim, x, y, z + .045)
      label(s.sign + '駅', x, y, z + .115, w - .09, .54, bg, fg)
    }
    const block = (h, c = wall) => b(3.8, h, 2.8, c, 0, 3 + h / 2, -.1)
    const belt = (y, c = trim, h = .13) => b(4, h, 3, c, 0, y, -.1)
    // Curtain walls, shopping directory and night lights
    if (!i || i === 5) {
      const night = i === 5, h = night ? 3.6 : 2.8
      block(h, s.key === 'shibuya' ? [0x2b4a5e, 0x9fd8d0] : night ? [0x131931, 0x455784] : [0x236182, 0x93e6ee])
      row(7, (_, a) => b(.052, h, .06, night ? trim : steel, a * .61, 3 + h / 2, 1.33))
      for (const y of [4.06, 5, 3 + h]) belt(y, trim, .09)
      if (!i) { // somebody is still up there: lit panes, in front and at the sides
        for (const x of [-1.525, -.915, .305]) light(.52, .72, .02, milk, x, 5.4, 1.312)
        for (const k of pm) for (const [a, y] of [[-.915, 3.5], [.305, 3.5], [.915, 4.53], [-.305, 4.53], [-.915, 5.4], [.305, 5.4]]) light(.02, .7, .5, milk, k * 1.912, y, a - .1)
      }
      name(night ? .34 : -.45, 3.59, 1.36, 2.48, '#172945', '#fff')
      clock(night ? -1.37 : 0, night ? 3.59 : 5.38, 1.36, .337)
      for (const k of pm) f.at(k * 1.9, 3, -.1, k * H, () => {
        row(5, (_, a) => b(.04, h, .064, trim, a * .61, h / 2, .032))
        if (night) light(.045, h, .03, pop, 1.22, h / 2, .079)
      })
      // Plant room and louvred condensers
      if (!night) for (const x of [-1.17, -.26]) {
        b(.83, .36, .95, steel, x, 6.025, -.62)
        row(6, (_, a) => b(.66, .028, .058, tile, x, 6.219, -.62 + a * .126))
      }
      if (night) {
        row(5, (j, a) => {
          const y = 6.85 - j * .32
          b(.19, y - 4.15, .19, trim, a * .61, (y + 4.15) / 2, 1.41)
          light(.064, y - 4.15, .025, j % 2 ? mint : pop, a * .61, (y + 4.15) / 2, 1.517)
        })
      } else {
        b(.9, 3.52, .18, dark, 1.34, 4.91, 1.38)
        row(4, j => label((s.key === 'akihabara' ? ['ゲーム', '模型', 'まんが', '無線'] : ['食品', '本屋', 'カフェ', '百貨店'])[j], 1.34, 3.64 + .86 * j, 1.495, .86, .8, ['#ec3245', '#175cc4', '#fa7933', '#ec268a'][j], '#fff'))
        label('各駅停車　まもなく到着', -.48, 4.52, 1.425, 2.69, .39, '#121728', '#ffae25')
      }
    }
    // Ueno fanlights and patinated panda
    if (i === 1) {
      block(2.56)
      belt(5.6, wall, .22)
      belt(5.77)
      b(2.65, .25, 1.12, trim, -.28, 5.96, -.47)
      row(6, (_, a) => b(.36, .05, .96, pane, -.28 + a * .43, 6.11, -.47))
      for (const x of [-1.23, 0, 1.23]) {
        disc(x, 4.78, 1.34, .47, .08, trim)
        disc(x, 4.78, 1.395, .39, .03, pane)
        b(.94, .79, .09, trim, x, 4.385, 1.345)
        b(.78, .73, .025, pane, x, 4.415, 1.402)
        b(.05, 1.1, .03, trim, x, 4.6, 1.43)
        b(.85, .06, .03, trim, x, 4.78, 1.43)
      }
      for (const k of pm) for (const x of [.615, 1.8]) {
        b(.135, 1.63, .09, 0xffe1ad, k * x, 4.655, 1.345)
        for (const y of [3.89, 5.4]) b(.21, .12, .15, wall, k * x, y, 1.375)
      }
      name(0, 3.55, 1.3, 2.31)
      clock(0, 5.56, 1.4, .53)
      f.at(1.43, 5.835, .76, () => {
        const jade = 0x87b491
        oval(f, trim, 0, .28, 0, .33, .33, .26)
        oval(f, jade, 0, .64, .03, .36, .31, .27)
        for (const k of pm) {
          f.ball(.112, trim, .26 * k, .87, .04)
          oval(f, dark, .14 * k, .65, .265, .082, .105, .04, k * .41)
        }
        for (const k of pm) {
          oval(f, jade, k * .19, .105, .19, .13, .105, .12)
          oval(f, trim, k * .306, .34, .12, .095, .174, .09, .38 * k)
        }
        f.ball(.05, dark, 0, .56, .29)
      })
    }
    // Brick rotunda and the station owl
    if (i === 2) {
      block(.96)
      name(0, 3.53, 1.3, 2.3)
      f.rod(1.39, 1.39, 2, wall, 0, 4.96, -.15)
      for (const y of [4, 5.86]) f.rod(1.5, 1.5, .15, pop, 0, y, -.15)
      row(12, (j, a, t) => j && f.at(0, 0, -.15, t, () => {
        b(.5, 1.25, .06, trim, 0, 4.94, 1.39)
        b(.37, 1.1, .03, pane, 0, 4.94, 1.435)
      }))
      disc(0, 4.98, 1.22, .36, .16, trim)
      clock(0, 4.98, 1.3, .52)
      f.rod(.42, 1.54, .41, trim, 0, 6.165, -.15)
      oval(f, oak, 0, 6.79, -.15, .48, .53, .36)
      for (const k of pm) {
        f.cone(.14, .32, beam, k * .31, 7.19, -.15)
        disc(.185 * k, 6.9, .15, .18, .12, milk)
        disc(.185 * k, 6.9, .224, .091, .04, dark)
      }
      for (const k of pm) oval(f, beam, k * .41, 6.71, -.12, .12, .26, .16, k * .22)
      f.rod(.098, 0, .19, sun, 0, 6.7, .21)
    }
    // Sumida tournament banners and handprint tablets
    if (i === 3) {
      block(1.69)
      name(0, 3.56, 1.3, 1.75)
      clock(0, 4.28, 1.3, .35)
      for (const k of pm) {
        b(.8, 1.24, .09, beam, 1.39 * k, 3.94, 1.345)
        b(.71, 1.14, .035, milk, 1.39 * k, 3.94, 1.407)
        f.as('small', () => {
          const red = 0xb92324, x = 1.39 * k
          oval(f, red, x, 3.89, 1.43, .194, .21, .015)
          oval(f, red, x - k * .197, 3.92, 1.43, .062, .173, .014, k * .73)
          row(4, (j, a) => oval(f, red, x + k * (.02 + a * .102), 4.105, 1.43, .044, [.19, .25, .22, .15][j], .014, -k * .135 * a))
        })
        label(k > 0 ? '東横綱' : '西横綱', 1.39 * k, 3.53, 1.45, .58, .17, '#fff4da')
        b(.6, .04, .04, oak, 2.3 * k, 4.84, 1.72)
        b(.046, 1.84, .05, oak, 2.59 * k, 3.96, 1.72)
        label(k > 0 ? '大相撲' : '満員御礼', 2.3 * k, 4, 1.75, .55, 1.63, k > 0 ? '#bf2733' : '#423184', '#fff', { down: true })
      }
      row(18, (_, a) => f.rod(.05, .05, 1.8, 0x52ab86, .225 * a, 5.26, .71, H + .53))
      belt(4.7)
      f.plate([[-1.57, 0], [1.57, 0], [0, .92]], 4.06, pop, 0, 4.77, -.08, 0, H)
      b(4.09, .18, .21, trim, 0, 5.7, -.08)
    }
    // Ginza brass drum and stepped crown
    if (i === 4) {
      b(2.62, 2.25, 2.8, wall, -.59, 4.125, -.1)
      b(1.18, 2.25, 1.51, wall, 1.31, 4.125, -.745)
      f.rod(.83, .83, 3.3, trim, 1.06, 4.65, .48)
      for (const y of [3.22, 4.12, 5.12, 6.24]) f.rod(.91, .91, .11, brass, 1.06, y, .48)
      for (const k of [0, 1, 2]) b(2.21 - k * .44, .26, 2.34 - k * .38, wall, -.78, 5.38 + k * .26, -.1)
      row(7, (_, a) => b(.089, 1.23 - .15 * Math.abs(a), .11, brass, -.8 + a * .26, 4.63, 1.355))
      row(7, (_, a) => {
        const t = a * .41
        b(.047, .84, .043, brass, 1.06 + .843 * sin(t), 4.62, .48 + .843 * cos(t), 0, t)
      })
      name(-.81, 3.6, 1.3, 2, '#173e45', '#ffda86')
      clock(1.06, 5.67, 1.31, .52)
    }
    // Bay terminal with a barrel vault
    if (i === 6) {
      block(1.77)
      for (const x of [-1.75, -.36]) b(.095, .83, .09, trim, x, 4.54, 1.345)
      cut(f, row(21, j => [2 * cos(j * PI / 20), 1.05 * sin(j * PI / 20)]), 3.11, wall, 0, 4.77, -.11)
      belt(4.77, trim, .21)
      disc(.76, 4.76, 1.4, .73, .18, pop)
      disc(.76, 4.76, 1.5, .62, .05, [0x12396c, 0x76d6f4])
      for (const t of [.61, .9]) b(.057, t === .61 ? .59 : .29, .018, 0xb1f4ff, t, 4.84, 1.535, 0, 0, -.45)
      clock(-1.03, 4.61, 1.39, .4)
      name(0, 3.58, 1.3, 2.68, '#165199', '#fff')
    }
    // Timber gables and the suburban flower ledge
    if (i >= 7) {
      const old = i === 7, rise = old ? 1.49 : .89
      block(1.53)
      cut(f, [[-1.9, 0], [1.9, 0], [0, rise]], 2.8, wall, 0, 4.53, -.1)
      belt(4.53)
      name(0, 3.52, 1.3, 1.92, old ? '#573734' : '#fffadb', old ? '#fff' : '#254448')
      clock(0, 4.57, 1.4, .41)
      for (const k of pm) {
        b(Math.hypot(1.99, rise * 1.05), .16, 3.1, old ? pop : trim, k * .99, 4.6 + rise * .475, -.1, 0, 0, -k * Math.atan(rise / 1.9))
        b(.72, 1.15, .06, trim, k * 1.42, 3.79, 1.33)
        for (const j of pm) b(.27, .97, .03, pane, k * 1.42 + j * .16, 3.79, 1.375)
        if (old) b(.08, 1.18, .095, trim, k * .99, 3.85, 1.35)
        if (old) row(3, j => b(.09, 1.01 - j * .3, .08, trim, k * (.43 + j * .38), 5.09 - j * .15, 1.34))
        else {
          b(.87, .18, .2, oak, 1.42 * k, 3.25, 1.4)
          row(6, (j, a) => f.ball(.081, j % 2 ? sun : 0xff7097, k * 1.42 + a * .14, 3.4, 1.45))
        }
      }
      b(.16, .15, 3.14, old ? trim : 0x4b8585, 0, 4.63 + rise, -.1)
      if (old) {
        b(.78, 1, .8, trim, 0, 6.07, -.16)
        for (const t of [0, H, PI, -H]) f.at(0, 6.31, -.16, t, () => {
          light(.56, .38, .04, 0xffdf9d, 0, 0, .42)
          b(.062, .4, .05, trim, 0, 0, .46)
        })
        f.cone(.75, .8, pop, 0, 6.97, -.16)
      }
    }
  }
  return { track, pole, station, cos }
})()
if (typeof window !== 'undefined') window.Rail = Rail
