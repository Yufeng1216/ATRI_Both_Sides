// Fills Tokyo's wards (tokyo_sites.js): houses wall to wall along every street, with their boards, then what is left of the
// ground, then lamps, trees and the like along the kerbs, the stations, the crossings and the people. Worked out only when
// somebody goes there. Everything is planned on the wards' own sheets; TokyoMap.put says where that is on the planet.
/* global Gado, Feast, FeastTown, BulletStop, Shuto, ShutoArt, Dome, Facades, Ads, Akihabara, Family, FamilyHomes, Bustle, CellarBar, Cellars, Corners, Crafts, Crowd, Dress, Extras, Flank, Folk, FoodHall, Hanabi, HanabiTime, Homes, Hotel, Icons, Inside, LiveHouse, Lookout, Luxe, Mansion, Modern, NooksArt, Old, Piece, Planet, Rail, Season, Shapes, Shitamachi, Sights, Sites, Street, Todai, Tokyo, TokyoMap, Town, Train */
'use strict'
const TokyoPlan = (() => {
  const { sin, cos, PI, pm, row, oval, tile, sun, edge, bulb, shadow, pin, wire } = Shitamachi; const H = PI / 2; const { hypot } = Math
  const M = TokyoMap; const { WARDS, SIZE, AVENUE } = Sites; const BIG = 1.4; const HOUSE = [1.79, 1.75, 2.32].map((v) => v * BIG); const WIDE = 1.2 // how large the houses of a street are, and the things before them
  // What the houses of a ward are: its own designs (tokyo_blocks_*.js) and some of the common ones: today's (sights.js), shops with
  // a tiled roof, old wooden ones, the electric town's towers, modern glass ones.
  const COMMON = { asakusa: ['old', 'shop'], ueno: ['today', 'shop'], akihabara: ['house', 'today'], ikebukuro: ['today', 'modern'], shinjuku: ['today', 'modern'], harajuku: ['today'], shibuya: ['modern', 'today'], odaiba: ['modern'], roppongi: ['modern'], ginza: [], beika: ['old', 'shop'], ryogoku: ['old', 'shop'] }
  const FINE = { ginza: Luxe.houses.map((_, n) => 'luxe.' + n), roppongi: [0, 3, 4, 6, 7, 8, 9, 10, 11].map((n) => 'luxe.' + n) } // the great names' houses (tokyo_luxe.js)
  const own = (key) => (window.Blocks[key] || []).map((_, n) => `${key}.${n}`)
  // Each house of a ward gets the design whose nearest twin is farthest away, so that none stands beside its like.
  const choose = (pool, spots, may) => { const had = []; return spots.map(([x, z], k) => { let best = null; pool.forEach((kind, n) => { if (!may(kind, k)) return; const same = had.filter((h) => h[0] === kind); const v = Math.min(60, ...same.map((h) => hypot(h[1] - x, h[2] - z))) - same.length * 1.5 - (n * 5 + k * 3) % 7 * 0.2; if (!best || v > best[0]) best = [v, kind] }); had.push([best[1], x, z]); return best[1] }) }
  const POLES = { asakusa: ['L', 'B'], beika: ['M', 'I', 'R'], ryogoku: ['L', 'R'] } // the streets with poles and cables, by name (tokyo_sites.js)
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  let made = null
  const FRONT = ['games', 'rearlane', 'redstair', 'pipelot', 'arbor', 'tubeshop', 'roofshrine', 'redbike', 'mangobox', 'sumo', 'koban', 'parking', 'works', 'goshuin', 'feast', 'timely'] // one steps up to these, or in
  const SMALL = /^(street|flat)\.|^(bush|chain|cycle|lamp|ginkgo|tree)$/ // what makes room for a ramp of the expressway
  function plan () {
    const all = []; const things = {}; const lines = []; const edge = []; const add = (kind, i, p) => { const at = M.way(i, p[0], p[1]); if (BulletStop.taken(at) || (SMALL.test(kind) && Shuto.taken(at))) return; (things[kind] = things[kind] || []).push([M.put(i, p), i, p]) }
    M.WARDS.forEach((w, i) => {
      const t = WARDS[w.key]; const streets = t.streets.map(([l, wide, what, name]) => [l, wide, what === 'gravel' || what === 'temple' || name === 'T' ? 0 : HOUSE[2] + Sites.pave(wide, what)]); if (t.avenue) streets.unshift([t.avenue, AVENUE, HOUSE[2] + 1.5])
      const boxes = Sites.each(w.key).map(({ name, p }) => { const s = p[3] || 1; const [a, b, c] = SIZE[name]; return [p[0], p[1], p[2] || 0, a * s, b * s, c * s + (c > 1.2 ? 0.5 : 0.1)] }); boxes.push([0, M.EDGE - 4.06, 0, 4.1, 1.6, 2.7], ...Gado.boxes(w.key))
      if (t.shelter) boxes.push([...t.shelter, 2, 1, 1.4], [t.stop[0], t.stop[1], 0, 0.6, 0.6, 0.6]); for (const [n, z, x] of t.woods ? t.woods.map((q) => [0, q[1], q[0]]) : []) boxes.push([x, z, n, 0.8, 0.8, 0.8])
      const free = t.squares.map(([what, x, z, a, b]) => [what, x, z, a, b]).filter((q) => q[0] !== 'slabs' || w.key !== 'none'); for (const [x, z] of t.rings) free.push(['ring', x, z, 4.3, 4.3])
      const others = w.sides.map((s) => { const n = M.WARDS[s.to].y; const l = hypot(...w.y.map((q, k) => q - n[k])); return w.y.map((q, k) => (q - n[k]) / l) })
      const seat = (x, z) => { const v = M.way(i, x, z); return others.every((n) => Math.asin(dot(v, n)) * (M.R + 1) > 0.12) && Math.abs(M.rail.near(v)[1]) > 1.85 } // on its own ground, clear of the rails
      const open = (x, z, more) => free.every(([, a, b, u, v]) => hypot((x - a) / (u + more), (z - b) / (v + more)) > 1)
      const inside = (x, z, a) => { if (a === undefined) return hypot(x, z) < M.EDGE + 3; const c = Town.corners([x, z, a, ...HOUSE], 0).map(([p, , q]) => [x + p, z + q]); return c.concat([[(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2], [(c[2][0] + c[3][0]) / 2, (c[2][1] + c[3][1]) / 2]]).every(([p, q]) => seat(p, q) && open(p, q, 0.1) && t.streets.every(([l, wide]) => Town.away(p, q, l)[0] > wide + 0.25)) }
      // round the scramble first: tall ones, shoulder to shoulder
      const first = []; if (t.round) { const [x, z, r] = t.round; for (let k = 0; k < 720; k++) { const a = PI + (k % 2 ? 1 : -1) * k * PI / 720; const own = [x + (r + HOUSE[2] + 0.5) * sin(a), z + (r + HOUSE[2] + 0.5) * cos(a), a + PI]; if (inside(...own) && !boxes.some((b) => Town.touch([...own, ...HOUSE], b, 0.05, M.R)) && first.every((h) => !Town.touch([...own, ...HOUSE], [...h, ...HOUSE], 0.04, M.R))) first.push(own) } }
      const { rows, yards } = Town.plan({ streets: streets.filter((q) => q[2]), free: [], first, size: HOUSE, boxes, ball: M.R, inside, reach: M.EDGE + 3, wide: Math.ceil(M.EDGE + 1), gap: 3.58 * BIG, half: 1.62 * BIG, square: true }); const houses = [...first, ...rows, ...yards]
      const stand = boxes.concat(houses.map((h) => [...h, ...HOUSE]), Family.feet(w.key)); all.push({ w, t, houses, streets, boxes })
      for (const { name, p } of Sites.each(w.key)) add(name, i, p)
      const behind = ([x, z, a]) => { const [u, v] = [x - 3.1 * BIG * sin(a), z - 3.1 * BIG * cos(a)]; return houses.every(([p, q]) => hypot(p - u, q - v) > 2.7 * BIG) && streets.some(([l, wide]) => Town.away(u, v, l)[0] < wide + 2.4 * BIG) } // a street runs behind it: a front there as well
      const pool = [...own(w.key), ...(FINE[w.key] || []), ...COMMON[w.key]]; const looks = choose(pool, houses, (kind, k) => k >= first.length || !/^(today|shop|old)$/.test(kind))
      const lived = houses.map((h) => Family.is(w.key, h)); for (const id of Family.IDS) if (Family.ALL[id].ward === w.key && !Family.ALL[id].site && !lived.includes(id)) throw new Error(`the house of ${id} has moved: tokyo_family.js`)
      houses.forEach((h, k) => Family.gone(w.key, h) ? null : lived[k] ? add('family.' + lived[k], i, [...Family.ALL[lived[k]].at, 1]) : add(looks[k] === 'today' && behind(h) ? 'both' : looks[k], i, [...h, k < houses.length - yards.length ? BIG : BIG * 0.96])) // (some are somebody's home)
      for (const [x, z, a] of houses) stand.push([x + 3.65 * sin(a), z + 3.65 * cos(a), a, 1.5, 0.35, 1, 'd']) // nothing stands before a door
      // along the kerbs
      const mix = Street.WARDS[w.key]; let n = 0; let m = i; const kerbs = [...t.streets, ...(t.avenue ? [[t.avenue, AVENUE, 'avenue']] : [])]
      const far = (l) => l.slice(1).reduce((s, p, k) => s + hypot(p[0] - l[k][0], p[1] - l[k][1]), 0); const crowd = [...(t.people || []).map(([, x, z]) => [x, z]), ...(t.keep || []), ...FRONT.flatMap((name) => Sites.each(w.key).filter((q) => q.name === name).map(({ p: [x, z, a = 0, s = 1] }) => { const d = SIZE[name][2] * s + (name === 'sumo' ? 1 : 0.6); return [x + d * sin(a), z + d * cos(a)] }))] // and nothing in front of these
      const over = (x, z, r) => { const v = M.way(i, x, z); return edge.some(([n, w, q]) => n !== i && Math.acos(Math.min(1, dot(v, w))) * (M.R + 1) < q + r) } // what the ward next to it has there
      const near = (x, z, r) => edge.push([i, M.way(i, x, z), r]); for (const [x, z] of houses) near(x, z, 1.7)
      const fits = (x, z, turn, [a, b], gap) => !over(x, z, Math.max(a, b)) && seat(x, z) && Math.abs(M.rail.near(M.way(i, x, z))[1]) > 2.9 && open(x, z, 0.2) && streets.every(([q, u]) => Town.away(x, z, q)[0] > u + 0.2) && crowd.every(([u, v]) => hypot(u - x, v - z) > 1.4) && !stand.some((q) => Town.touch([x, z, turn, a, b, b], q, gap, M.R))
      for (const [l, wide, what] of kerbs) {
        if (what === 'temple') continue
        for (let s = 0.9; s < far(l) - 0.6; s += 0.45) { // lamps and green, and every other time what the ward has on its pavements (tokyo_street.js)
          const p = Sites.beside(l, s, (n % 2 ? 1 : -1) * (wide + 0.32)); if (!fits(...p, [0.34, 0.4], 0.02)) continue
          const kinds = ['lamp', '', 'bush', '', w.key === 'harajuku' || w.key === 'ginza' ? 'ginkgo' : 'lamp', '', n % 16 > 7 ? 'cycle' : 'chain', '']; const kind = what === 'gravel' ? 'tree' : kinds[(n + (n >> 3)) % 8]; n++ // (>> 3: so that both sides get some of each)
          const free = (key) => { const [u, v] = Street.THINGS[key].size.map((q) => q * WIDE); const q = Sites.beside(l, s, (n % 2 ? -1 : 1) * (wide + 0.24 + v)); return seat(q[0], q[1]) && !over(q[0], q[1], u) && crowd.every(([x, z]) => hypot(x - q[0], z - q[1]) > 1.1 + u / 2) && !stand.some((o) => Town.touch([...q, u, v, v], [o[0], o[1], o[2], o[6] === 'k' ? o[7] || 0.75 : o[3], o[8] || o[4], o[8] || o[5]], 0.06, M.R)) && [q, u, v] }
          if (kind === 'cycle' || kind === 'chain') { if (!fits(...p, [0.8, 0.4], 0.02)) { stand.push([...p, 1.5, 0.5, 1.2, 'k', 0.4]); near(p[0], p[1], 0.4); add('bush', i, p); continue } }
          let is = null; for (let k = 0; !kind && mix && k < 6 && !is; k++) { const key = mix.things[m++ % mix.things.length]; const got = free(key); if (got) is = [key, ...got] } // the next that has room here
          if (!is) { stand.push([...p, 1.5, 0.5, 1.2, 'k']); near(p[0], p[1], 0.6); add(kind || 'bush', i, p); continue }
          const [key, q, u, v] = is; stand.push([...q, Math.max(1.3, u + 0.4), v, 1.2, 'k', u, v]); near(q[0], q[1], u); add('street.' + key, i, [...q, WIDE])
        }
      }
      for (const q of stand) if (q[6] === 'd') q[3] = 0.9; else if (q[6]) { q[3] = q[7] || 0.8; q[4] = q[8] || 0.45; q[5] = q[8] || 0.5 } // and more of that where there is room left
      for (const [l, wide, what] of kerbs) for (const side of what === 'temple' || !mix ? [] : pm) for (let s = 0.7; s < far(l) - 0.5; s += 0.4) {
        const key = mix.things[m % mix.things.length]; const [a, b] = Street.THINGS[key].size.map((q) => q * WIDE); const p = Sites.beside(l, s, side * (wide + 0.24 + b)); if (!fits(...p, [a, b], 0.1)) continue
        stand.push([...p, a, b, b]); near(p[0], p[1], a); add('street.' + key, i, [...p, WIDE]); m += 1 + (m % 5 === 4 ? 1 : 0)
      }
      // and what lies on the ground: lids, puddles and signs on the street, clear of the crossings; the rest on the pavement; a grate round each tree
      const zebras = window.TokyoGround.zebras(t); const down = (key, [x, z, turn], size, half) => { if (seat(x, z) && Math.abs(M.rail.near(M.way(i, x, z))[1]) > 2.6 && open(x, z, 0.3) && !boxes.some((q) => Town.touch([x, z, turn, half, half, half], q, 0.1, M.R))) add('flat.' + key, i, [x, z, turn, size]) }
      const ROAD = ['manhole', 'puddle', 'arrow', 'drain']; const road = mix ? mix.flat.filter((key) => ROAD.includes(key)) : []; const path = mix ? mix.flat.filter((key) => !ROAD.includes(key) && !/^(grate|mat)$/.test(key)) : []; let k = i
      for (const [l, wide, what] of kerbs) if (what !== 'temple' && what !== 'gravel') {
        for (let s = 2.2; road.length && s < far(l) - 1; s += 4.6 + k % 3) { const key = road[k % road.length]; const p = Sites.beside(l, s, key === 'drain' ? (k % 2 ? 1 : -1) * (wide - 0.3) : [0.45, -0.5, 0.3, -0.38][k % 4] * wide); k++; if (zebras.every(([x, z]) => hypot(x - p[0], z - p[1]) > 2.4)) down(key, p, key === 'manhole' ? 0.78 : 0.9, 0.4) }
        for (const side of pm) for (let s = 1.4; path.length && s < far(l) - 1; s += 3.1 + k % 2) { const p = Sites.beside(l, s, side * (wide + 0.85)); const key = path[k % path.length]; k++; if (!stand.some((q) => q[4] < 1 && Town.touch([...p, 0.3, 0.3, 0.3], q, 0.05, M.R)) && streets.every(([q, u]) => Town.away(p[0], p[1], q)[0] > u + 0.5)) down(key, p, 0.9, 0.35) }
      }
      for (const [, j, p] of things.ginkgo || []) if (j === i) add('flat.grate', i, [p[0], p[1], p[2], 1])
      if (POLES[w.key]) for (const name of POLES[w.key]) { const [l, wide] = t.streets.find((q) => q[3] === name) || [t.avenue, AVENUE]; let run = []; const end = () => { if (run.length > 1) lines.push(run); run = [] }; for (const q of [1, -1]) { for (let s = 1.6; s < 40; s += 5.1) { const p = Sites.beside(l, s, q * (wide + 0.16)); if (run.length && hypot(p[0] - run.last[0], p[1] - run.last[1]) < 3) break; const ok = seat(p[0], p[1]) && Math.abs(M.rail.near(M.way(i, p[0], p[1]))[1]) > 2.3 && !stand.some((b) => Town.touch([...p, 0.18, 0.18, 0.18], b, 0, M.R)) && streets.every(([m, u]) => Town.away(p[0], p[1], m)[0] > u + 0.05); if (ok) { run.push(M.put(i, p)); run.last = p } else end() } end() } }
      for (const [x, z] of t.woods || []) add('tree', i, [x, z, x * 7 + z, 0.62])
      for (const [who, x, z] of t.people || []) add('folk', i, [x, z]) && who
    })
    return { all, things, lines }
  }
  // In the window it need not be worked out again, which would hold everything up for seconds: far.js has written it down.
  let written = null; if (typeof document !== 'undefined') fetch('tokyo_plan.json').then((r) => r.ok ? r.json() : null).then((j) => { written = j && { ...j, all: j.all.map(([houses, boxes], i) => ({ w: M.WARDS[i], t: WARDS[M.WARDS[i].key], houses, boxes })) } }).catch(() => {})
  const P = { get plan () { return made || (made = written || plan()) }, HOUSE, get deals () { return written && written.deals }, close () { made = null } }

  // ----- what they look like -----
  const swan = (f, i) => { const c = [0xe88aa6, 0x7cc4e8, 0xffd45a][i % 3]; f.egg(0.62, 0.34, 0.9, [0xe8edf4, 0xffffff], 0, 0.22, 0); f.tube([[0, 0.3, 0.7], [0, 0.85, 1.02], [0, 1.35, 0.86], [0, 1.5, 1.04]], 0.13, 0xffffff, 0.12); f.egg(0.15, 0.14, 0.19, 0xffffff, 0, 1.52, 1.08); f.cone(0.06, 0.2, 0xff8a3a, 0, 1.49, 1.32, H); for (const s of pm) { oval(f, 0x2a2a34, s * 0.12, 1.57, 1.16, 0.025); f.egg(0.13, 0.34, 0.56, 0xffffff, s * 0.58, 0.5, -0.1) } f.box(0.7, 0.1, 0.5, c, 0, 0.52, -0.1).box(0.7, 0.4, 0.08, c, 0, 0.72, -0.36) }
  const bush = (f, i) => { shadow(f, 0.35); f.box(1.1, 0.3, 0.5, [0x8c8f98, 0xc6c7ca], 0, 0.1, 0); row(4, (j, a) => f.rock(0.27, 0.26, 0.22, [0x2f7d4f, 0x9cc76a], a * 0.27, 0.42, 0, { fine: 1, seed: i + j })); row(5, (j, a) => oval(f, [0xffd34a, 0xf49ab2][i % 2], a * 0.2, 0.62, 0.14, 0.05)) }
  const chain = (f) => { shadow(f, 0.35); for (const s of pm) { pin(f, 0.055, 0.75, edge, s * 0.42, 0.35, 0); oval(f, sun, s * 0.42, 0.74, 0, 0.07) } wire(f, [[-0.42, 0.62, 0], [0, 0.42, 0], [0.42, 0.62, 0]], 0.022, edge, 5) }
  const DRAW = {
    ...Object.fromEntries(['gate', 'hall', 'pagoda', 'censer', 'stall', 'taiyaki', 'rickshaw', 'board', 'cherry', 'picnic', 'neon', 'dog', 'taxi', 'skytree', 'capsules'].map((k) => [k, (f, i) => Sights[k](f, i)])),
    ...Object.fromEntries(['zoo', 'market', 'owl', 'screens', 'alley', 'shrine', 'lane', 'hills', 'spider', 'clock', 'brand', 'parasol', 'nobori'].map((k) => [k, (f, i) => Icons[k](f, i)])),
    lady: (f) => Extras.lady(f), light: (f, i) => Sights.light(f, i), swan, cafe: (f) => Akihabara.cafe(f), terrace: (f) => Akihabara.terrace(f), screens2: (f) => Sights.block(f, 10, false, 44),
    flat: (f) => Homes.flat(f), office: (f) => Homes.office(f), inari: (f) => Old.shrine(f), torii: (f, i) => Old.gate(f, i + 1), fox: (f, i) => Crafts.fox(f, i), ticket: (f) => Old.ticket(f),
    sushi: (f) => Akihabara.small(f, 'sushi'), radio: (f) => Akihabara.small(f, 'radio'), robot: (f) => Akihabara.small(f, 'robot'), sign: (f) => Akihabara.small(f, 'sign'),
    modern: (f, i) => Modern.tower(f, i), hotel: (f) => Hotel.build(f), hotelway: (f) => Hotel.way(f), ...Object.fromEntries(Object.keys(Inside).map((k) => [k, Sites.SHOPS.includes(k) && k !== 'footbath' ? Flank.on((f, i) => Piece[k](f, i)) : (f, i) => Piece[k](f, i)])),
    today: (f, i) => Sights.block(f, i, false, i), both: (f, i) => Sights.block(f, i, true, 72 + i), shop: (f, i) => Tokyo.shop(f, [2, 5, 12, 6, 1][i % 5]), old: (f, i) => Old.home(f, i), house: (f, i) => Akihabara.tower(f, [0, 3, 1][i % 3]), games: (f) => Akihabara.tower(f, 2),
    ...Object.fromEntries(Corners.KINDS.map((k) => [k, (f, i) => Corners[k](f, i)])), mansion: (f) => Mansion.build(f), dome: (f) => Dome.draw(f), ...NooksArt.DRAW, live: (f, i) => LiveHouse.house(f, i), bar: (f, i) => CellarBar.house(f, i), food: (f, i) => FoodHall.house(f, i), ...Object.fromEntries(Object.entries({ yasuda: 'yasuda', akamon: 'akamon', seimon: 'seimon', goldtree: 'ginkgo', campuswall: 'wall', campusbench: 'bench' }).map(([k, name]) => [k, (f, i) => Todai[name](f, i)])),
    park: (f) => f.at(0, 0.05, 0, 0, () => Luxe.park(f)), bush, chain, cycle: (f, i) => { shadow(f, 0.6, 0.3); Shitamachi.bike(f, 0, 0, [0x3a8fd0, 0xe5533d, 0x4aa66a][i % 3]) }, ginkgo: (f, i) => Icons.ginkgo(f, i), tree: (f, i) => Shitamachi.tree(f, i)
  }
  const HIGH = { modern: 9, today: 8, both: 8, shop: 6, old: 6, house: 9, ginkgo: 0, tree: 3, bush: 0, chain: 0, cycle: 0, lamp: 0 }
  // the hall of the city stands in Shinjuku, the temple in Asakusa: both are called hall
  const drawn = (kind) => { const [a, b] = kind.split('.'); return !b ? DRAW[kind] : a === 'street' ? Street.THINGS[b].draw : a === 'flat' ? Street.FLAT[b].draw : a === 'family' ? FamilyHomes.house(b) : a === 'luxe' ? (f, i) => f.at(0, 0, 0, 0, 1 / BIG * 1.06, () => Luxe.houses[b](f, i)) : window.Blocks[a][b] }
  P.things = () => {
    Ads.reset()
    const { things } = P.plan; const list = []; const put = (r, solid, draw, front) => list.push({ r, solid, draw: (f, random, i) => draw(f, i), front, n: 0 }); const live = (r, move, front) => list.push({ r, n: 0, move, front })
    for (const kind in things) {
      const mine = things[kind]; if (kind === 'folk' || kind === 'wheel' || kind === 'hanabi' || kind === 'timely') continue
      const size = /^family/.test(kind) ? [7.6, 0, 0, 0] : SIZE[kind]; const r = size ? Math.max(size[0], size[2]) * 0.8 : { bush: 0.5, chain: 0.4, cycle: 0.5, lamp: 0.5, ginkgo: 0.9, tree: 1 }[kind] || (/^(street|flat)/.test(kind) ? 0.7 : 2.3)
      const draw = kind === 'lamp' ? (f, i) => Icons.lamp(f, i, M.WARDS[mine[i][1]].sign) : kind === 'hall' ? (f, i) => (mine[i][1] === M.no.shinjuku ? Icons : Sights).hall(f, i) : drawn(kind); if (!draw) throw new Error('nobody draws ' + kind); const worn = (f, i) => { const ward = f.ward = M.WARDS[mine[i][1]].key; f.deep = window.Depths && window.Depths.WARDS.has(ward) ? i + 1 + mine[i][1] * 100 : 0; const coat = /^family/.test(kind) ? draw : Facades.coat(kind, ward, draw); const own = Dress.on(kind, ward, coat, mine[i][2]); (FeastTown.HOUSE.test(kind) ? FeastTown.wear(kind, ward, own) : Sites.SHOPS.includes(kind) && kind !== 'footbath' ? FeastTown.shop(ward, SIZE[kind][0], own) : own)(f, i) }
      put(r, size ? size[3] : kind in HIGH ? HIGH[kind] : /^street/.test(kind) ? 0 : /^flat/.test(kind) ? 0 : 8, worn, mine.map(([p]) => p))
    }
    for (const run of P.plan.lines) list.push(Old.poles(run))
    // the railway: its bed and wire, its posts, stations and level crossings (train.js, tokyo_rail.js)
    const L = M.rail.LONG; const n = Math.round(L / 2.4); const on = (s, off = 0, a = 0) => { const p = M.rail.at(s, off); return [p.x, p.z, p.yaw + a] }
    const cross = crossings(); const apart = (a, b) => { const d = Math.abs(a - b) % L; return Math.min(d, L - d) }
    put(1.4, 0, (f, i) => Rail.track(f, i, (i + 0.5) * L / n, L / n), row(n, (i) => on((i + 0.5) * L / n)))
    const posts = row(Math.round(L / 6.7), (i) => (i + 0.5) * L / Math.round(L / 6.7)).map((s) => { const near = M.WARDS.find((w) => apart(w.s, s) < 5.2); return cross.some((c) => apart(c, s) < 2.2) ? null : [s, near ? -near.side : 1] }).filter(Boolean)
    put(0.5, 0, Rail.pole, posts.map(([s, k]) => on(s, k * 1.86, k > 0 ? PI : 0)))
    put(3.4, 0, (f, i) => FeastTown.shop(M.WARDS[i].key, 2.6, (g) => Rail.station(g, Train.STOPS[i], i), 9)(f, i), M.WARDS.map((_, i) => Sites.station(i)))
    put(2.4, 5, (f, i) => Gado.draw(f, i), Gado.BAYS.map((_, i) => Gado.at(i))) // the bars under the expressway, in Ueno (gado.js)
    BulletStop.add(put) // the bullet train's, beside the loop
    Wayfind.add(put, live); ShutoArt.add(put, live) // the expressway over the roofs
    const gates = cross.flatMap((s) => pm.map((k) => ({ s, k }))); put(0.3, 2, (f) => Extras.crossing(f), gates.map(({ s, k }) => on(s - k * 1.75, k * 1.95, k > 0 ? 0 : PI)))
    live(0.4, (g, random, i) => { const arm = Shapes.form((f) => Extras.arm(f)); arm.position.set(...Extras.HINGE); g.add(arm); let down = 0; return (t, dt) => { const now = Date.now(); const { v } = M.rail.at(gates[i].s); const near = Train.soon(now, v); down += Math.sign((near ? 1 : 0) - down) * Math.min(Math.abs((near ? 1 : 0) - down), dt / 1.6); arm.rotation.z = (1 - down) * 1.36 } }, gates.map(({ s, k }) => on(s - k * 1.75, k * 1.95, k > 0 ? 0 : PI)))
    live(1.2, (g) => { const car = Shapes.form((f) => Piece.cabin(f)); g.add(car); g.userData.passes = true; return () => car.position.set(Lookout.LIFT[0], Lookout.at(Date.now()).h, Lookout.LIFT[1]) }, [Lookout.PLACE])
    live(1, window.Doors.leaf('yours', Homes.leaf), [Sites.at('flat')]); live(7, Dome.beams, [Sites.at('dome')]); FamilyHomes.add(put, live)
    live(1, FamilyHomes.lit(window.Doors.leaf('bay', (f) => window.Mansion.yours(f))), [Sites.at('mansion')]); if (window.LiftRide) window.LiftRide.add(live); if (window.Computer) window.Computer.add(live) // the door of the flat over the bay; the lifts (lift_ride.js)
    live(2.89, Train.move, row(Train.TRAINS * 2, (i) => on(i * L / (Train.TRAINS * 2))))
    // the quay of the bay
    const bay = WARDS.odaiba.squares.find((q) => q[0] === 'water'); const [, bx, bz, ba, bb] = bay; const rim = []; for (let k = 0; k < 400; k++) { const a = k * PI / 200; rim.push([bx + (ba + 0.25) * sin(a), bz + (bb + 0.25) * cos(a)]) } let far = 0; const steps = rim.map((p, k) => { const q = rim[(k + 1) % 400]; far += hypot(q[0] - p[0], q[1] - p[1]); return far }); const pieces = Math.round(far / 1.98)
    put(1, 0, (f) => Extras.railing(f), row(pieces, (k) => { const j = steps.findIndex((s) => s >= (k + 0.5) * far / pieces); const p = rim[j]; const q = rim[(j + 1) % 400]; return M.put(M.no.odaiba, [p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1]) - H]) }))
    // who is about, each in the ward that suits them (tokyo_people.js)
    const about = M.WARDS.flatMap((w) => (WARDS[w.key].people || []).filter(([who]) => !who.every((k) => Crowd.ordinary.has(k))).map(([who, x, z]) => [who, M.put(M.no[w.key], [x, z])])).filter(([who]) => who.every((k) => Folk.WHO[k])); live(0.6, Folk.group(about.map((q) => q[0])), about.map((q) => q[1]))
    live(0.6, Folk.seated(), things.picnic.map(([p]) => p)); live(0.6, Folk.alone(Object.values(Sites.STAFF).map((q) => q[0])), Object.entries(Sites.STAFF).map(([name, [, x, z]]) => there(name, x, z)))
    put(3.3, 9, Icons.stand, [Sites.at('wheel')]); live(1, (g) => Icons.wheel(g), [Sites.at('wheel')])
    Hanabi.add(put, live, HanabiTime.site(Sites.at('hanabi'))) // the fireworks over the Sumida
    for (const { room, place, floor } of Cellars.list) { put(5, 0, (f) => f.at(0, floor, 0, 0, () => room.build(f)), [place()]); live(5, (g) => { const at = new window.THREE.Group(); at.position.y = floor; g.add(at); g.userData.passes = true; const move = room.move(at); return (t, dt, night) => move(t, dt, night) }, [place()]) } // the rooms under the streets
    put(1, 0, (f, i) => Corners.ekiben(f, i), M.WARDS.map((w) => Corners.kiosk(Sites, w.key))); live(1.3, Corners.timely, Sites.all('timely')); live(1, Corners.shutter, Sites.all('stall')) // the small corners, and what the hour brings
    NooksArt.add(put, live); Bustle.indoors(live); live(1, window.ShopFit.balls, Sites.all('pachinko'))
    return list.concat(P.finery())
  }
  // What stands and hangs in the streets for the festival of these days alone. Asked for once more when another one is picked (redress.js): what is left over from the last one then draws nothing.
  P.finery = () => {
    const list = []; const fest = Season.fest; const put = (r, solid, draw, front) => list.push({ r, solid, draw: (f, random, i) => { if (Season.fest === fest) draw(f, i) }, front, n: 0, apart: true })
    Feast.add(put, (P.plan.things.lamp || []).map(([p]) => p)) // what it hangs up (tokyo_feast.js)
    FeastTown.add(put, P.plan.things); return list // and what the whole city wears for it (tokyo_feast_town.js)
  }
  const there = (name, x, z) => { const at = Sites.at(name); const o = Planet.get('tokyo'); const p = window.Walk.on(o, at, [x, 0, z]); return [p.x - o.mid[0], p.z - o.mid[1], at[2]] }
  const crossings = () => { const list = []; M.WARDS.forEach((w, i) => w.sides.forEach((s) => { if (!s.rail || s.deg === 0 || s.to < i) return; if (M.WARDS[s.to].sides.find((q) => q.to === i).deg === 0) return; const a = s.deg * PI / 180; list.push(M.rail.near(M.way(i, M.EDGE * sin(a), M.EDGE * cos(a)))[0]) })); return list } // where a street goes over the rails
  P.crossings = crossings
  return P
})()
window.TokyoPlan = TokyoPlan
