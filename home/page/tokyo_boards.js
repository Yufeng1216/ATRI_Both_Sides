// Street hoardings and the illustrated campaigns printed on them.
/* global Ads */
'use strict'
const Boards = (() => {
  const ink = 0x20283c, steel = [0x506179, 0xc6d5df], pm = [-1, 1], Q = Math.PI / 2
  const titles = [
    '星環のリコ 蒼の航路 雷光少女 夜明けの翼 銀河急行 空色の鍵 月影戦線 天球航海',
    '桜色予報 夢の音色 花と魔法 春風日記 虹の郵便屋 風待ち通り 星降る庭 秘密の放課後',
    '鋼鉄の雨 零時都市 砂塵の騎士 深紅の軌道 蒸気の街 極光機兵 黒翼の空 彗星部隊',
    '雲の探偵 海底劇場 水晶奇譚 魔法図書館 天空の手紙 琥珀の森 時の迷宮 竜の約束',
    '閃光リズム 音速革命 電脳遊戯 未来交響曲 流星競走 疾風回路 光の鼓動 電波の彼方',
    '朝凪ソーダ 花蜜水 夏雲ラムネ 青空果汁',
    '光彩七型 星撮一眼 瞬光レンズ 夕映光学',
    '月刊飛翔 漫画星団 週刊流線 漫画風船',
    '白夜音楽祭 星屑公演 虹色舞台 真夏の旋律',
    '夜を渡る 海鳴りの駅 金色の雪 最後の飛行船',
    '春の余白 絹の波 街の織物 雨の装い',
    '苺の雲 蜜の雪 桃の花束 砂糖の月'
  ].map(s => s.split(' '))
  const labels = ['新作ゲーム', 'アニメ放送開始', 'フィギュア予約開始', '劇場版', '音楽ゲーム', '果汁入り', '新発売', '特大号', '東京公演', '全国公開', '新作入荷', '季節限定']
  const palettes = [
    '162679 007aff 64f6ff ffee45', '790650 ff3180 ffbada fff251', '342263 7638e9 b6a6ff 52ffdc',
    '8e102a ff332b ff9756 ffef93', '063457 00bdaa 86ffe1 ffe332', '392250 f67aaa ffeac1 87f7ff',
    '182347 2c4480 8eafff ff4761', '671441 d32b64 ff7251 67ffff'
  ].map(row => row.split(' ').map(s => '#' + s))
  // Each series has its own queue. Ads.reset rewinds all queues at once.
  function take (group) {
    const n = Ads.turn('boards/' + group), list = titles[group]
    return n < list.length * 3 ? group * 10 + n % list.length : null
  }
  function art (id, ratio) {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d')
    const g = Math.floor(id / 10), i = id % 10, k = g * 7 + i * 3
    const [dark, base, light, pop] = palettes[(i + g * 3) % 8]
    const black = '#191633', white = '#fffdf6', skin = '#ffe6d6'
    const H = 800, W = H * ratio
    canvas.width = Math.round(W); canvas.height = H
    c.lineJoin = c.lineCap = 'round'
    function path (p, fill, line = black, width = 5) {
      const a = new Path2D(p)
      if (fill) { c.fillStyle = fill; c.fill(a) }
      if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(a) }
    }
    function dot (x, y, r, col, sy = r) {
      c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, sy, 0, 0, 7); c.fill()
    }
    function type (t, x, y, size, width, col, edge) {
      c.font = '900 ' + size + 'px "Yu Gothic","Meiryo",sans-serif'
      c.textAlign = 'center'; c.textBaseline = 'middle'
      if (edge) { c.lineWidth = size * .13; c.strokeStyle = edge; c.strokeText(t, x, y, width) }
      c.fillStyle = col; c.fillText(t, x, y, width)
    }
    function local (x, y, a, scale, fn) {
      c.save(); c.translate(x, y); c.rotate(a); c.scale(scale, scale); fn(); c.restore()
    }
    const grad = c.createLinearGradient(0, 0, W * .45, H)
    grad.addColorStop(0, dark); grad.addColorStop(.47, base); grad.addColorStop(1, dark)
    c.fillStyle = grad; c.fillRect(0, 0, W, H)
    const wide = ratio > 1.18, cx = W * (wide ? .26 : .5)
    local(cx, 320, -.27, 1, () => {
      dot(0, 0, 253, pop); dot(0, 0, 238, base); dot(0, 0, 222, light)
      for (let j = 0; j < 18; j++) {
        c.fillStyle = j % 3 ? '#ffffff55' : pop
        c.fillRect((j * 97 % 580) - 360, j * 53 - 400, W * .7, 3 + j % 4 * 4)
        for (let l = 0; l < 7; l++) dot(220 - 32 * l, j * 21 - 310, 7 - l, '#ffffff88')
      }
    })
    function actor () {
      const hair = [light, base, '#343254', '#fda248', '#f9e7ed'][(i + g) % 5]
      const suit = [dark, white, black, base, light][g % 5]
      const long = (k % 4) * 48
      for (const s of pm) {
        c.save(); c.scale(s, 1)
        if (k % 3 === 1) path('M80 -90 Q250 -220 230 12 Q212 130 355 150 Q210 198 171 66 L183 170 Q88 84 80 -90', hair)
        path('M0 -157 Q172 -181 155 45 Q157 138 244 ' + (162 + long) + ' L140 147 L164 ' + (202 + long) + ' L66 138 L0 128', hair)
        c.restore()
      }
      path('M-55 84 L-64 150 L-158 195 L-193 410 H212 L169 188 L56 148 L47 81Z', skin)
      path('M-53 101 L41 112 L-51 162Z', '#e89695', null)
      for (const s of pm) {
        c.save(); c.scale(s, 1)
        path('M0 254 L58 144 Q171 151 201 226 L280 404 H0', suit)
        path('M0 251 L79 121 L157 170 L104 181 L125 202 L0 300Z', g % 2 ? base : white)
        path('M20 252 L95 196 L84 222Z M162 212 L198 273 L162 252Z', pop, null)
        if (g === 2 || g === 0) path('M130 165 L226 120 L204 206 L151 222Z M173 171 L204 150 L189 185Z', light)
        c.restore()
      }
      path('M0 222 L27 251 L0 293 L-27 251Z', pop)
      path('M-125 -46 Q-134 60 -94 95 Q-30 151 4 151 Q55 140 109 78 Q138 20 121 -66Z', skin)
      path('M-122 -4 L-114 70 L-94 -4 L-63 5 L-29 -29 L-36 6 L51 -29 L107 3 L121 53 L127 -87 L-119 -90Z', '#f6b6aa', null)
      for (const s of pm) {
        c.save(); c.scale(s, 1)
        path('M24 14 Q58 -16 98 7 Q87 64 46 58 Q28 53 24 14', white, null)
        dot(55, 30, 24, black, 30); dot(55, 34, 20, base, 23); dot(55, 42, 16, light, 13)
        dot(55, 25, 12, dark, 19); dot(63, 15, 9, white); dot(45, 42, 4, white)
        path('M20 20 Q41 -15 92 0 L109 -6 L99 7 L105 8 L90 21 Q70 -3 20 20', black, black, 2)
        path('M34 55 Q54 65 77 53 M24 -15 Q62 -40 89 -23', null, black, 3)
        for (let l = 0; l < 3; l++) path('M' + (71 + l * 9) + ' 68 l-6 10', null, '#ff8184', 3)
        c.restore()
      }
      path('M2 71 l-5 6', null, '#ab5967', 3)
      path(i % 2 ? 'M-22 100 Q0 112 24 96' : 'M-19 98 Q4 102 24 93 Q7 132 -19 98Z', i % 2 ? null : '#ff7e89', black, 3)
      path('M-108 97 Q-203 -7 -132 -125 Q-82 -206 24 -163 Q143 -167 158 -44 L179 21 L142 -5 L119 103 L97 -18 Q51 -39 29 -99 Q7 -30 -46 -9 L-27 -66 Q-60 -9 -94 4 L-90 -37Z', hair)
      path('M-143 -21 Q-113 -162 0 -149 Q-100 -122 -143 -21 M58 -139 Q115 -128 141 -44 L116 -61Z', '#27135a66', null)
      path('M-117 -74 L-86 -110 L-88 -95 L-50 -117 L-73 -85Z M48 -110 L78 -92 L83 -102 L112 -66Z', '#ffffffad', null)
      if (i === 1 || i === 5 || g === 10) {
        path('M-157 -61 Q-142 -229 22 -205 Q145 -192 164 -77 Q39 -129 -157 -61Z', dark)
        path('M-174 -42 Q-20 -146 171 -81 Q90 -41 -174 -42Z', base)
        path('M-18 -151 l15 -31 l15 31 l-15 26Z', pop)
      } else if (g === 1 || g === 3) path('M-108 -108 L-175 -189 L-89 -165 L-65 -114 L-30 -162 L-42 -86Z', pop)
      else if (g === 2) path('M-156 -27 L-188 -205 L-111 -87 L-103 -25Z M130 -60 L196 -190 L159 12Z', pop)
      else {
        path('M-144 7 Q-155 -188 8 -185 Q157 -176 154 12', null, black, 15)
        for (const s of pm) { dot(143 * s, 21, 32, black, 53); dot(146 * s, 20, 24, pop, 41); dot(147 * s, 21, 14, base, 29) }
      }
      if (i === 3 || i === 6 || g === 7) {
        path('M-106 9 Q-56 -3 -12 12 Q-14 75 -63 68 Q-103 66 -106 9Z M106 9 Q56 -3 12 12 Q14 75 63 68 Q103 66 106 9Z M-12 22 Q0 16 12 22', '#a7edff33', dark, 7)
      }
      if (g === 8 || g === 4) {
        path('M-107 48 Q-94 105 -47 94', null, black, 7)
        dot(-44,94,14,black,9)
      }
      path('M71 -68 l39 26 M83 -82 l36 26', null, pop, 8)
    }
    function product () {
      if (g === 5) {
        path('M-92 -195 H92 L110 -164 V184 L90 202 H-90 L-110 184 V-164Z', white)
        path('M-107 -91 L107 -153 V108 L-107 167Z', base, null)
        dot(0, 6, 85, pop); dot(0, 6, 75, white); dot(0, 6, 68, base)
        for (let a = 0; a < 8; a++) local(0, 6, a * Math.PI / 4, 1, () => path('M0 0 V70', null, white, 5))
        path('M-81 -176 V170', null, '#ffffff77', 19)
        type('炭酸', 0, 8, 52, 136, white, dark)
      } else if (g === 6) {
        path('M-214 -107 H-69 L-40 -158 H63 L88 -107 H212 V138 H-214Z', black)
        path('M-204 -92 H198 V-51 H-204Z M-166 -124 V-145 H-102 V-124Z', light)
        for (const [j, color] of [white, black, base, black, dark, base, black].entries()) dot(30, 24, 122 - j * 13, color)
        dot(1, -9, 21, '#ffffff99'); dot(69, 53, 13, light); dot(-151, -2, 18, pop)
      } else if (g === 11) {
        path('M-119 6 H120 L0 227Z', '#f8ae52')
        for (let j = 0; j < 3; j++) { dot(0, -j * 74, 143 - j * 27, [white, '#ff829a', white][j], 68); dot(-45, -j * 74 - 21, 23, pop, 9) }
        dot(0, -217, 47, '#ee2942'); dot(-12, -233, 12, white)
      }
    }
    local(cx, 315 + (i % 3 - 1) * 29, ((k + g * 3) % 7 - 3) * .126, Math.min(1.33, (wide ? W * .54 : W) / (g === 6 ? 510 : 337)), () => {
      if (g === 5 || g === 6 || g === 11) product()
      else { if (k % 2) c.scale(-1, 1); actor() }
    })
    for (let n = 0; n < 8; n++) local(cx + (n % 2 ? 1 : -1) * (150 + n * 9), 50 + n * 66, .18, 1 + n % 3, () => path('M0 -18 L4 -3 L13 0 L3 3 L0 18 L-3 3 L-13 0 L-4 -3Z', white, null))
    const tx = wide ? W * .73 : W / 2, tw = W * (wide ? .49 : .94)
    local(tx, wide ? 385 : 590, -.09, 1, () => {
      const t = titles[g][i], size = Math.min(wide ? 188 : 121, tw / t.length * 1.35)
      c.fillStyle = dark; c.fillRect(-tw / 2, -size * .48, tw, size * 1.12)
      type(t, 0, 6, size, tw * .94, pop, black)
      type(t, 0, -3, size, tw * .94, white)
      c.fillStyle = pop; c.fillRect(-tw * .47, -size * .55 - 52, tw * .72, 54)
      type(labels[g], -tw * .11, -size * .55 - 23, 43, tw * .68, black)
    })
    c.fillStyle = black; c.fillRect(0, 693, W, 107)
    type((3 + k % 9) + '.' + (11 + k % 17) + '   ' + (g === 8 ? '開演' : g === 9 || g === 3 ? '公開' : g === 2 ? '予約開始' : g === 1 ? '放送' : '発売'), W / 2, 742, 76, W * .86, pop)
    return canvas
  }

  // Signs.sheet copies pic once per atlas entry. Keep the serialisable key on the board.
  function print (f, id, x, y, z, w, h, dim = false) {
    const b = { art: id, at: [x, y, z], w, h, dim, dots: Math.min(155, 465 / Math.max(w, h)), bg: '#191633' }
    f.sign(picture(b))
  }
  const picture = (b) => { if (typeof document !== 'undefined') Object.defineProperty(b, 'pic', { enumerable: true, get: () => art(b.art, b.w / b.h) }); return b } // (built.js too)
  function panel (f, x, y, w, h, face, frame = ink, depth = .24) {
    if (face == null || (face.t && !face.kind && Ads.turn('copy/' + face.t) >= 3)) return
    for (const s of pm) f.box(.064, h * .86, depth, steel, x + s * w * .37, y, depth / 2)
    f.box(w, h, .1, frame, x, y, depth + .05)
    const z = depth + .123
    if (typeof face === 'number') print(f, face, x, y, z, w - .076, h - .076)
    else f.sign({ at: [x, y, z], w: w - .076, h: h - .076, dots: Math.min(138, 310 / Math.max(w, h)), ...face })
  }
  const words = (t, bg, fg = '#ffffff', down = false) => ({ t, bg, fg, down })
  function electric (f, w, h, v, east, ground) {
    const top = Math.min(h - .15, 12.4), low = 3.53, a = top - low
    const n = w > 1.42 && a < 6.8 && v % 3 !== 2 ? 2 : 1, width = (2 * w - .56) / n
    for (let j = 0; j < n; j++) panel(f, -.235 + (j - (n - 1) / 2) * width, low + a / 2, width - .038, a, take(east ? [9, 7, 6, 3][(v + j) % 4] : (v + j) % 5))
    panel(f, w - .235, (top + 2.94) / 2, .41, top - 2.94, words(east ? '映像・音響' : ['電子部品','フィギュア','メイド喫茶','ゲーム'][v % 4], v % 2 ? '#ff2165' : '#003bec', '#ffea3d', true))
    panel(f, -.235, 3.21, 2 * w - .58, .53, words(east ? '家電・カメラ' : ['ゲーム館','パーツ売場','新作入荷','模型売場'][v % 4], '#ffdf12', '#c51936'))
    if (ground) for (let j = 0; j < 3; j++) panel(f, -w + .23 + j * .35, 1.45, .33, .49, take((v + j + 2) % 5), steel, .065)
    const roof = v % 2 ? null : Ads.shop(east ? 7 : 5)
    if (roof && roof.t) {
      for (const s of pm) f.box(.08, 1.55, .09, steel, s * w * .64, h + .38, .14).box(.09, .08, .18, steel, s * w * .64, h - .25, .09)
      f.box(w * 1.64, .86, .12, ink, 0, h + .82, .245)
      f.sign({ ...roof, kind: 'ad', icon: east ? '📚' : '🎮', at: [0, h + .82, .328], w: w * 1.61, h: .8 })
    }
  }
  // Two-sided blades read along the street as well as from across it.
  function nightlife (f, w, h, v, ground, feature) {
    const n = Math.min(6, Math.floor((h - 2.85) / 1.5)), rows = []
    for (const s of pm) {
      const x = s * (w - .14)
      for (let j = 0; j < n; j++) {
        const y = 3.58 + j * 1.5, a = Ads.tenant()
        if (!j && s === 1 && Ads.turn('singing') < 3) Object.assign(a, { t: 'カラオケ', icon: '🎤', bg: '#ed1763', fg: '#fffbd3' })
        if (!a.t) continue
        if (s < 0) rows.unshift((j + 2) + 'F ' + a.t)
        f.box(.09, .1, .47, steel, x, y, .235).box(.19, 1.45, .67, ink, x, y, .785)
        for (const side of pm) f.sign({ ...a, kind: 'box', sub: (j + 2) + 'F', w: .605, h: 1.39, at: [x + side * .116, y, .785], ry: side * Q, dots: 108 })
        f.sign({ t: (j + 2) + 'F', bg: a.bg, fg: a.fg, at: [x, y, 1.14], w: .164, h: 1.38, down: true })
      }
    }
    if (ground && rows.length) panel(f, -w + .36, 1.38, .66, 1.16, { kind: 'list', t: '館内案内', rows, bg: '#181628', fg: '#fff9d8' }, steel, .08)
    if (feature === 'station') return curve(f, w, h, true)
    if (feature === 'cinema') {
      panel(f, 0, h - 2.15, w * 2 - .64, 3.3, take(9))
      return beast(f, h)
    }
    const mid = w * 2 - .64
    for (let j = 0; j < n; j++) {
      const a = j % 3 === 0 ? Ads.shop(10) : Ads.tenant()
      if (a && a.t) panel(f, 0, 3.69 + j * 1.5, mid, j === 0 ? .68 : .94, { kind: 'ad', icon: '🏮', ...a })
    }
    if (ground && w > 1.45) {
      const r = w - .84
      f.at(.35, 0, 0, () => {
        for (const s of pm) f.box(.14, 2.48, .19, ink, s * r, 1.24, .095)
        const points = [[-r,.08,.217],[-r,2.22,.217],[-r*.85,2.66,.217],[0,2.94,.217],[r*.85,2.66,.217],[r,2.22,.217],[r,.08,.217]]
        f.tube(points, .07, 0x990e25)
        f.as('glow', () => f.tube(points.map(([x,y,z]) => [x,y,z+.05]), .042, 0xff203d))
      })
    }
  }
  // A sea otter leaning out of the display. The end strips turn the corner.
  function curve (f, w, h, animal) {
    const y = Math.min(h - 1.6, 5.65), r = Math.min(w - (animal ? .37 : .14), 1.68)
    f.box(2 * r, 2.94, .34, ink, 0, y, .17)
    for (let j = -6; j <= 6; j++) {
      const a = j * .17, R = r / Math.sin(1.105)
      f.at(R * Math.sin(a), y, .36 + R * (Math.cos(a) - .45), a, () => {
        f.box(.171 * R, 2.94, .09, ink, 0, 0, 0)
        f.as('glow', () => f.box(.167 * R, 2.75, .025, animal ? [0x1098ef,0x11265d] : [0xff3891,0x551bc1], 0, 0, .057))
        for (const s of pm) f.box(.03, .09, R * (Math.cos(a) - .45) + .03, steel, 0, s * 1.32, -(R * (Math.cos(a) - .45) + .03) / 2)
      })
    }
    const z = .36 + r * .62
    if (!animal) {
      panel(f, 0, y, 1.39, 2.58, take(8), ink, z + .09)
      return
    }
    f.at(0, y, z, 0, Math.min(1, w / 1.6), () => {
      const fur = [0x854632,0xf7b666], cream = 0xffebbb
      f.egg(.68,.87,.43,fur,0,-.4,.05).egg(.53,.61,.24,cream,0,-.56,.31)
      f.egg(.86,.66,.55,fur,0,.42,.19)
      for (const s of pm) {
        f.egg(.21,.21,.14,fur,s*.68,.82,.2).egg(.13,.13,.08,0x692e36,s*.68,.82,.29)
        f.egg(.09,.12,.066,ink,s*.33,.52,.695).ball(.032,0xffffff,s*.33-.02,.56,.754)
        f.egg(.25,.165,.12,cream,s*.19,.27,.71)
        f.egg(.17,.37,.18,fur,s*.57,-.38,.47,0,0,s*.8)
        for (let k = 0; k < 2; k++) f.box(.35,.021,.024,ink,s*.48,.26-k*.09,.783,0,0,s*(.15-k*.27))
      }
      f.egg(.132,.088,.07,ink,0,.365,.825)
      for (let j = -2; j <= 2; j++) f.egg(.11,.25,.075,0xff8398,j*.116,-.54-Math.abs(j)*.044,.61,0,0,-j*.29)
    })
  }
  function beast (f, h) {
    const scales = [0x143046,0x40ccad]
    f.box(1.65,.58,.42,ink,0,h-.14,.21)
    f.egg(1.1,.81,.56,scales,0,h+.56,.21)
    f.egg(.81,.36,.36,0x40213d,0,h+.26,.58)
    f.egg(.86,.35,.39,scales,0,h+.55,.62)
    for (const s of pm) {
      f.cone(.23,.84,0xffdc85,s*.69,h+1.41,.23,0,0,-s*.36)
      f.egg(.29,.16,.09,0xffda53,s*.51,h+.86,.69,0,0,s*.32)
      f.egg(.048,.12,.04,ink,s*.51,h+.86,.777)
      f.egg(.09,.06,.032,ink,s*.21,h+.58,.997)
      for (let j = 0; j < 3; j++) f.cone(.073,.18,0xfff8da,s*(.102+j*.192),h+.22,.935-j*.026,Math.PI)
    }
  }
  function market (f, w, v) {
    const wood = [0x522c26,0xac6943], dye = v % 2 ? 0x942b29 : 0x253962
    const t = Ads.word([1,2,3,7,10][v % 5])
    if (t) panel(f, 0, 3.35, w * 1.39, .66, { ...words(t, '#70351e', '#fff3cf'), dim: true }, wood, .12)
    f.box(2 * w, .054, .06, wood, 0, 2.86, .32)
    for (const s of pm) f.box(.052, .08, .32, wood, s * (w - .09), 2.86, .16)
    for (let j = -2; j <= 2; j++) f.box(w * .26 - .025, .59, .036, dye, j * w * .26, 2.55, .32)
    for (const s of pm) {
      const x = s * w * .82
      f.rod(.086,.086,.74,ink,x,2.46,.32)
      f.as('glow', () => f.egg(.16,.303,.16,[0xd3211c,0xffae50],x,2.47,.32))
      for (const a of pm) f.rod(.126,.126,.035,ink,x,2.47+a*.205,.32)
    }
  }
  function dress (f, { ward, v, w, d, h, storeys, ground = true, feature }) {
    if (h < 3.8 || w < 1 || storeys < 2) return
    f.at(0, 0, d, () => {
      if (ward === 'ueno' || ward === 'asakusa') return market(f, w, v)
      if (h < 5.4) return
      if (ward === 'akihabara' || ward === 'ikebukuro') return electric(f, w, h, v, ward === 'ikebukuro', ground)
      if (ward === 'shinjuku' || ward === 'kabukicho') {
        if (!feature && v % 5 < 2) feature = ['station','cinema'][v % 5]
        if (feature && Ads.turn('landmark/' + feature)) feature = null
        return nightlife(f, w, h, v, ground, feature)
      }
      if (ward === 'shibuya') {
        if ((feature === 'corner' || v % 4 === 0) && !Ads.turn('landmark/corner')) return curve(f, w, h, false)
        const a = Math.min(h - 3.3, v % 3 ? 5.3 : w * 1.22)
        panel(f, 0, 3 + a / 2, w * 2 - .18, a, take([8,10,5][v % 3]))
      }
      if (ward === 'harajuku') {
        const a = Math.min(3.6, h - 3.15)
        panel(f, -.26, 2.98 + a / 2, w * 1.56 - .34, a, take(10 + v % 2), 0xffdae8, .12)
        const x = w - .36
        f.box(.08,.08,.42,ink,x,2.97,.21).rod(.046,.046,.85,0xfff4e0,x,3.37,.4)
        for (let j = 0; j < 5; j++) {
          const r = .353 - j * .069
          f.as('glow', () => f.rod(r,r,.042,j % 2 ? 0xffefb0 : 0xff4287,x,3.91,.4+j*.042,Q))
        }
      }
      if ((ward === 'ginza' || ward === 'roppongi') && v % 5 === 0) {
        const id = take(10)
        if (id != null) {
          f.box(1.24,2.04,.09,[0x644532,0xcfa06a],0,4.12,.045)
          print(f,id,0,4.12,.113,1.17,1.97,true)
        }
      }
    })
  }
  return { dress, picture }
})()
if (typeof window !== 'undefined') window.Boards = Boards
if (typeof module !== 'undefined') module.exports = Boards
