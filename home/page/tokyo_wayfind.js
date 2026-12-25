// A reader faces local -z. The front of each board, like a shop front, faces +z.
'use strict'
const Wayfind = (() => {
  const node = typeof module !== 'undefined'
  const M = node ? require('./tokyo_map') : window.TokyoMap
  const S = node ? require('./tokyo_sites') : window.Sites
  const { sin, cos, PI, atan2 } = Math
  const H = PI / 2
  // Surveyed against the houses, doors, poles and street furniture in the plan.
  // Two kerbs [street, metres back from its end (negative from start), bank in
  // outward order], then the map on lane T [x, z, facing]. A is the bus avenue.
  const sites = {
    asakusa: [['M', 6.5, 1], ['M', -13, -1], [3.5, 26.45, PI]],
    ueno: [['M', 11, -1], ['M', -13.5, -1], [-4.25, 26.45, PI]],
    akihabara: [['M', 13.25, 1], ['A', 14, -1], [6.75, 24.65, 0]],
    ikebukuro: [['A', -10.75, 1], ['M', -11.5, -1], [7, 24.65, 0]],
    shinjuku: [['M', -7.25, 1], ['L', 13, 1], [-4.25, 26.45, PI]],
    harajuku: [['M', 9.25, 1], ['M', -13.25, -1], [-4.5, 26.45, PI]],
    shibuya: [['L', 15.25, 1], ['R', 10.5, -1], [-5.2, 14.25, H]],
    odaiba: [['M', 21.5, 1], ['M', -17.25, -1], [1.38, 21.75, -H]],
    roppongi: [['M', 6.5, 1], ['L', 13.5, -1], [-4.75, 24.65, 0]],
    ginza: [['M', 14.25, 1], ['M', -11.75, 1], [3.5, 26.45, PI]],
    beika: [['R', 9.25, -1], ['A', -16, 1], [-4.25, 26.45, PI]],
    ryogoku: [['M', 10.5, -1], ['M', -11.25, -1], [3.5, 26.45, PI]]
  }
  function layout (w) {
    const t = S.WARDS[w.key]
    const [one, two, map] = sites[w.key]
    const roads = [one, two].map(([name, back, bank]) => {
      const [path, half] = name === 'A' ? [t.avenue, S.AVENUE] : t.streets.find(q => q[3] === name)
      const line = back < 0 ? path.slice().reverse() : path
      const [x, z, inward] = S.beside(line, S.long(line) - Math.abs(back), bank * (half + 0.52))
      return [x, z, inward + bank * H, -bank]
    })
    // Keep the passage clear. Shibuya's carriageway runs right up to the station.
    const exit = [map[0] > 0 && map[2] === PI ? -2.15 : 2.15, 26.18, 0]
    if (w.key === 'shibuya') return { roads, map, exit: [4.55, 28, -H] }
    if (w.key === 'odaiba') return { roads, map, exit: [1.64, 26.6, 0] }
    return { roads, exit, map }
  }
  const spot = (w, [x, z, a]) => S.spot(w.key, x, z, a)
  function boards () {
    return M.WARDS.map(w => {
      const [x, z, yaw] = spot(w, layout(w).map)
      return { ward: w.key, x, z, yaw }
    })
  }

  // First two are useful coming out of the ticket hall. The last is the
  // landmark on an incoming blue sign, with its reading.
  const guide = {
    asakusa: ['gate 雷門', 'wagashi 和菓子店', 'hall 本堂', 'pagoda 五重塔 Gojūnotō'],
    ueno: ['bakery パン屋', 'market 市場', 'akamon 赤門', 'zoo 動物園 Dōbutsuen'],
    akihabara: ['manga 漫画店', 'robot ロボット像', 'games ゲーム館', 'radio 電気街 Denkigai', 'dome 東京ドーム Tōkyō Dōmu'],
    ikebukuro: ['owl ふくろう像', 'arcade ゲームセンター', 'cats 猫カフェ', 'sunshine 水族館 Suizokukan'],
    shinjuku: ['drugstore 薬局', 'soba そば屋', 'neon 歌舞伎町', 'hall 都庁 Tochō'],
    harajuku: ['clothes 古着店', 'lane 竹下通り', 'shrine 明治神宮 Meiji-jingū'],
    shibuya: ['sky 展望台', 'hotel ホテル', 'records レコード店', 'drum 商業ビル', 'dog ハチ公像 Hachikō-zō'],
    odaiba: ['footbath 足湯', 'takoyaki たこ焼き店', 'studio テレビ局', 'lady 自由の女神', 'wheel 観覧車 Kanransha'],
    roppongi: ['toranomon 虎ノ門', 'parfum 香水店', 'museum 美術館', 'tower 東京タワー Tōkyō Tawā'],
    ginza: ['bakery パン屋', 'clock 時計台', 'park 公園', 'capital 東京駅 Tōkyō-eki'],
    beika: ['konbini コンビニ', 'office 探偵事務所', 'sento 銭湯', 'inari 稲荷神社 Inari-jinja'],
    ryogoku: ['footbath 足湯', 'skytree 電波塔', 'sumo 国技館 Kokugikan']
  }
  const roman = w => ({ beika: 'Beikachō', ryogoku: 'Ryōgoku' }[w.key] || w.key[0].toUpperCase() + w.key.slice(1))
  function places (w) {
    const all = S.each(w.key)
    return guide[w.key].map(entry => {
      const [name, label, ...romaji] = entry.split(' ')
      return { p: all.find(q => q.name === name).p, label, reading: romaji.join(' ') }
    })
  }

  // Parallel transport the reader's right and forward along the radius of
  // the ward sheet, just as M.put does. Project targets onto those two axes.
  const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0)
  function bearing (w, [x, z, a]) {
    const here = M.way(w.i, x, z)
    function axis (angle) {
      const d = w.x.map((v, i) => v * sin(angle) + w.z[i] * cos(angle))
      const k = dot(d, here) / (1 + dot(w.y, here))
      return d.map((v, i) => v - k * (here[i] + w.y[i]))
    }
    const right = axis(a + H); const ahead = axis(a + PI)
    return target => atan2(dot(target, right), dot(target, ahead))
  }
  const ink = '#17132a'; const paper = '#f7edd8'; const red = '#e8472b'
  const blue = '#104ba3'; const yellow = '#ffda39'; const white = '#fffdf5'
  function words (c, t, x, y, size, width, color = white) {
    c.fillStyle = color
    c.font = 'bold ' + size + 'px "Yu Gothic", Meiryo, sans-serif'
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(t, x, y, width)
  }
  function arrow (c, x, y, a, r, color) {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(r, r)
    c.fillStyle = color; c.beginPath()
    for (const p of [[0, -1], [0.78, -0.12], [0.5, 0.12], [0.19, -0.24], [0.19, 1], [-0.19, 1], [-0.19, -0.24], [-0.5, 0.12], [-0.78, -0.12]]) c.lineTo(...p)
    c.fill(); c.restore()
  }
  function direction (c, w, p) {
    const angle = bearing(w, p)
    const sides = w.sides.map(({ deg, to }) => {
      const a = deg * PI / 180
      return { w: M.WARDS[to], a: angle(M.way(w.i, 2 * M.EDGE * sin(a), 2 * M.EDGE * cos(a))) }
    })
    c.strokeStyle = white; c.lineWidth = 3; c.strokeRect(6, 6, 320, 148)
    for (const turn of [0, -1, 1]) {
      const best = sides.sort((u, v) => cos(v.a - turn * H) - cos(u.a - turn * H)).shift()
      const x = 166 + turn * 104
      const y = turn ? 98 : 60
      arrow(c, x, y - 32, turn * H, 16, white)
      words(c, best.w.sign, x, y, 26, 96)
      words(c, roman(best.w), x, y + 23, 16, 96)
      if (!turn) {
        const sight = places(best.w).pop()
        words(c, sight.label, x, 115, 18, 108)
        words(c, sight.reading, x, 135, 13, 108)
      }
    }
  }
  function leaving (c, w, p) {
    const angle = bearing(w, p)
    c.fillStyle = yellow; c.fillRect(0, 0, 86, 96)
    words(c, '出口', 43, 26, 26, 72, ink)
    words(c, '1', 43, 67, 40, 70, ink)
    places(w).slice(0, 2).forEach(({ label, p }, i) => {
      const y = 25 + i * 45
      arrow(c, 110, y, angle(M.way(w.i, p[0], p[1])), 14, yellow)
      words(c, label, 181, y, 21, 107)
    })
  }

  // The wards' colours of globe_art.js, in TokyoMap order, paler: out in the town all colours come out fuller.
  const washes = ['#fae4db', '#e9f0db', '#dfecf4', '#ece6f5', '#e4e3f5', '#fbe7eb',
    '#fdeed4', '#dcf0ed', '#e5e8ef', '#f8f1de', '#f5eadf', '#e0e7f4']
  function neighbourhood (c, w, p) {
    const t = S.WARDS[w.key]; const a = p[2]; const scale = 4.15
    const xy = ([x, z]) => [166 + scale * (x * cos(a) - z * sin(a)), 177 + scale * (x * sin(a) + z * cos(a))]
    const grass = '#bcdba8'; const pond = '#9ed1e1'
    c.fillStyle = ink; c.fillRect(0, 0, 332, 35)
    words(c, w.sign, 76, 18, 22, 136)
    words(c, '周辺案内図', 235, 18, 20, 142, paper)
    c.save(); c.beginPath(); c.rect(0, 35, 332, 285); c.clip()
    function patch (x, z, u, v, color) {
      c.beginPath(); c.ellipse(...xy([x, z]), u * scale, v * scale, a, 0, 2 * PI)
      c.fillStyle = color; c.fill(); c.strokeStyle = '#17132a55'; c.lineWidth = 1; c.stroke()
    }
    for (const [kind, x, z, u, v] of t.squares) patch(x, z, u, v, kind === 'water' ? pond : kind === 'grass' ? grass : paper)
    if (t.places.park) patch(...t.places.park.slice(0, 2), 3.6, 3, grass)
    const streets = t.streets.slice()
    if (t.avenue) streets.push([t.avenue, S.AVENUE, 'avenue'])
    c.lineCap = c.lineJoin = 'round'
    function stroke (line, width, color) {
      let q = line; for (let n = 0; n < 3; n++) q = q.flatMap((p, i) => { const b = q[i + 1]; if (!b) return [p]; const at = (k) => [p[0] + (b[0] - p[0]) * k, p[1] + (b[1] - p[1]) * k]; return [...(i ? [] : [p]), at(0.25), at(0.75)] }) // no corners
      c.beginPath(); for (const pt of q) c.lineTo(...xy(pt))
      c.strokeStyle = color; c.lineWidth = width; c.stroke()
    }
    for (const edge of [true, false]) {
      for (const [line, half, kind] of streets) stroke(line, half * 4 + (edge ? 2 : 0), edge ? '#8a7f92' : kind === 'avenue' ? '#ffdf8c' : white)
    }
    for (const line of t.rails) {
      stroke(line, 5, ink); c.setLineDash([5, 5]); stroke(line, 3, white); c.setLineDash([])
    }
    const walk = node ? require('./walk') : window.Walk
    const [x, z] = S.station(w.i)
    const station = S.local(w.i, walk.way({ r: M.R, mid: [0, 0] }, x, z))
    const points = [{ p, label: '現在地', color: red }, { p: station, label: w.sign + '駅', color: ink }, ...places(w)]
      .map(q => ({ ...q, at: xy(q.p) }))
    // Reserve every dot before trying either side of it for the caption.
    const used = points.map(({ at: [x, y] }) => [x, y, 7, 7])
    for (const { label, color, at: [x, y] } of points) {
      const radius = label.length * 7.5 + 4
      let pos
      for (const dy of [0, -13, 13, -24, 24, -36, 36]) {
        const side = x < 166 ? -1 : 1
        for (const dx of [side * (radius + 9), -side * (radius + 9), 0]) {
          const u = Math.max(radius + 3, Math.min(329 - radius, x + dx))
          const v = y + dy
          if (v > 46 && v < 309 && used.every(([l, m, r, h]) => Math.abs(l - u) > radius + r + 1 || Math.abs(m - v) > h + 11)) {
            pos = [u, v]; break
          }
        }
        if (pos) break
      }
      const [u, v] = pos || [Math.max(radius, Math.min(332 - radius, x)), y < 177 ? y + 24 : y - 24]
      used.push([u, v, radius, 10])
      strokeLabel(c, x, y, u, v, radius, label, color)
    }
    c.restore()
  }
  function strokeLabel (c, x, y, u, v, radius, label, color) {
    c.strokeStyle = color || ink; c.lineWidth = 2; c.beginPath()
    c.moveTo(x, y); c.lineTo(u, v); c.stroke()
    c.fillStyle = color || white; c.fillRect(u - radius, v - 10, 2 * radius, 20)
    words(c, label, u, v, 15, 2 * radius - 5, color ? white : ink)
    c.beginPath(); c.arc(x, y, color === red ? 6 : 4, 0, 2 * PI)
    c.fillStyle = color || ink; c.fill(); c.strokeStyle = white; c.stroke()
  }

  // Signs packs these pictures with the other lettering. Its cache key omits
  // pic, so keep a distinct id on each board. No material or texture per sign.
  function face (f, item, width, height, dots, bg, paint) {
    const { w, p, id } = item
    let pic
    if (typeof document !== 'undefined') {
      pic = document.createElement('canvas')
      pic.width = Math.round(width * dots); pic.height = Math.round(height * dots)
      const c = pic.getContext('2d')
      c.fillStyle = bg; c.fillRect(0, 0, pic.width, pic.height)
      paint(c, w, p)
    }
    f.sign({ at: [0, 0, 0.056], w: width, h: height, dots, bg, pic, wayfind: id })
  }
  const steel = [0x667786, 0xdce5eb]; const dark = 0x283443
  function road (f, item) {
    const s = item.p[3]
    f.rod(0.1, 0.135, 0.28, dark, 0, 0.14, 0)
    f.rod(0.065, 0.079, 3.42, steel, 0, 1.71, 0)
    f.tube([[0, 3.4, 0], [0, 3.63, 0], [0.1 * s, 3.79, 0], [0.3 * s, 3.84, 0], [1.7 * s, 3.84, 0]], 0.065, steel)
    f.at(1.27 * s, 3.84, 0.12, () => {
      f.box(2.43, 1.2, 0.1, dark)
      face(f, item, 332 / 140, 160 / 140, 140, blue, direction)
    })
  }
  function exitSign (f, item) {
    f.box(0.32, 0.08, 0.28, dark, 0, 0.04, 0)
    f.box(0.09, 1.28, 0.09, steel, 0, 0.68, 0)
    f.box(0.1, 0.12, 0.1, 0xffda39, 0, 1.02, 0)
    f.at(0, 1.55, 0, () => {
      f.box(1.24, 0.53, 0.1, dark)
      face(f, item, 1.2, 0.48, 200, ink, leaving)
    })
  }
  function townMap (f, item) {
    for (const x of [-0.69, 0.69]) {
      f.box(0.2, 0.08, 0.32, dark, x, 0.04, 0)
      f.box(0.085, 1.22, 0.09, steel, x, 0.62, -0.03)
    }
    f.turn(0, 1.27, 0, -0.16, 0, 0, () => {
      f.box(1.75, 1.69, 0.1, steel)
      f.box(1.7, 1.64, 0.02, dark, 0, 0, 0.042)
      face(f, item, 1.66, 1.6, 200, washes[item.w.i], neighbourhood)
    })
  }
  function add (put) {
    const roads = []; const exits = []; const maps = []
    for (const w of M.WARDS) {
      const q = layout(w)
      q.roads.forEach((p, i) => roads.push({ w, p, id: w.key + i }))
      exits.push({ w, p: q.exit, id: w.key + 'Exit' })
      maps.push({ w, p: q.map, id: w.key + 'Map' })
    }
    const batch = (items, r, draw) => put(r, 0, (f, i) => draw(f, items[i]), items.map(({ w, p }) => spot(w, p)))
    batch(roads, 2.55, road); batch(exits, 0.7, exitSign); batch(maps, 1, townMap)
  }
  return { boards, add }
})()
if (typeof module !== 'undefined') module.exports = Wayfind; else window.Wayfind = Wayfind
