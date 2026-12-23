// What stands where in Tokyo: for each of the twelve wards (tokyo_map.js) its streets, its squares, parks and ponds, and
// the places one comes for, all on the ward's own sheet: x, z from its middle, +z to its station, drawn for a ball of 34 and
// pulled wider with the planet (at the end: grow). The houses between are
// set by tokyo_plan.js, the ground is painted by tokyo_ground.js; seats.js, uses.js, life.js and globe.js find their places here.
'use strict'
const Sites = (() => {
  const node = typeof module !== 'undefined'; const Map = node ? require('./tokyo_map') : window.TokyoMap; const Town = node ? require('./town') : window.Town; const Inside = node ? require('./tokyo_inside') : window.Inside
  const { sin, cos, PI, hypot } = Math; const H = PI / 2; const K = Map.K; const E = Map.EDGE / K; const side = (deg) => [E * sin(deg * PI / 180), E * cos(deg * PI / 180)]
  const W1 = side(-72); const W2 = side(-144); const E1 = side(72); const E2 = side(144) // the middles of the four sides without a station
  // streets: [points, half the width, what: street | paved | gravel]. squares: [what, x, z, half sizes]: slabs, temple, grass, water, gravel, pink, boards, pad, scramble.
  // places: name: [x, z, turned, size] or several of them. people: [who, x, z]
  const Z = E - 6.2 / K // in front of a station's doors
  const WARDS = {
    asakusa: {
      streets: [[[W1, [-8.5, 7.4], [-2.8, 7.9], [4.4, 7.7]], 1.3, 'street'], [[[0, 7.9], [0, Z]], 1.4, 'paved'], [[[9.4, 5], E1], 1.3, 'street'], [[[-12, 7], [-12.4, -2], [-10.8, -10]], 1.1, 'street'], [[[-2.8, 7], [-2.8, -4]], 1.9, 'temple']],
      squares: [['temple', -2.8, -5, 5, 2]],
      places: { ramen: [5.5, 11.5, -2.86], gate: [-2.8, 4.6], hall: [-2.8, -8.6], pagoda: [3.7, -9.4], censer: [-2.8, -3.4, 0, 0.72], stall: [[-5.5, 2.2, H], [-5.5, 0.55, H], [-5.5, -1.1, H], [-0.1, 2.2, -H], [-0.1, -2.75, -H], [-5.5, -2.75, H], [-0.1, -1.1, -H]], taiyaki: [-0.35, 0.55, -H], rickshaw: [[1.9, 5.4, 0.5], [3.6, 5.5, 0.3]], board: [-7.4, 5.2, 0.4], cherry: [[-7.6, -2.9, 0, 0.62], [2.1, -5.2, 0, 0.7]] },
      people: [[['yukata'], 11.4, 4.2], [['ryoma'], -12.8, 0.8], [['swordsman'], -11.4, -9.7], [['slayer'], -1.9, 0.6], [['basho'], 1.4, -6.8], [['musashi'], -4.3, -4.2], [['happi'], 2.7, 7.2], [['shiba'], -3.6, 0.6], [['murasaki'], -5.6, 7], [['bamboo'], -11.0, -4.6], [['seimei'], -10.4, 7.4], [['tofu'], 7.0, 5.0], [['catman'], -2.6, 4.4]]
    },
    ueno: {
      streets: [[[W1, [-8, 7.2], [0, 7.9], [8, 7.2], E1], 1.3, 'street'], [[[0, 7.9], [0, Z]], 1.4, 'paved'], [[[7.6, 7.2], [9, 0], [9, -8], E2], 1.3, 'paved'], [[[-11.8, 6.8], [-12.6, -3], W2], 1.15, 'street']],
      squares: [['grass', -4, -1.8, 6.7, 6.6], ['water', -6, -2.4, 2.7, 2.3]],
      places: { bakery: [5.75, 11.33, -3.05], zoo: [-1.2, -12.4], market: [12.2, 1.6, -H], cherry: [[-8.8, 1.8], [-4.8, 3.2], [-0.6, 2.7], [1.6, -0.8], [0.2, -4.8], [-9.2, -4.8], [-4.6, -7, 0, 0.8]], picnic: [[-2.8, 0.9, 0.4], [-0.5, 0.4, 2.2], [-1.8, -2.9, -0.8]], swan: [[-6.7, -1.8, 0.7], [-5.3, -3.2, 2.6]], stall: [[4.4, 4.2, PI / 4]] },
      people: [[['painter'], 8.4, -2], [['keeper'], -11.7, -6.1], [['hokusai'], -2.8, -9.4], [['sakura'], -7.2, 1.9], [['shin'], -0.7, -1.2], [['hoops'], 2.6, 4.9], [['pupil'], 1.6, -9.6], [['karuta'], 8.2, -8.8], [['elfmage'], -9.8, 6.5], [['seisho'], -4.4, 8.0], [['ichiyo'], -10.9, -0.5]]
    },
    akihabara: {
      streets: [[[[0, 8], [6.5, 7.5], E1], 1.3, 'street'], [[[0, Z], [0.4, 0.4]], 1.4, 'paved'], [[[8.6, 7], [9.8, 0.6], [7.4, -3.4]], 1.1, 'street'], [[[0, 8], [-7.6, 7.9], [-11.6, 6]], 1.2, 'street'], [[[-2.5, -1.2], [-6, -7], [-3.4, -12.6]], 1.15, 'street'], [[[-6, -7], [-11.6, -5.4]], 1.05, 'paved']],
      squares: [], places: { manga: [5.72, 11.49, -3.06], sushi: [-2.5, -7.3, -H], capsules: [3.8, 5.5, PI], radio: [-2.6, 4.9, 2.7], games: [5.9, 2.5, 1.75], robot: [6.7, 5.4, 2.9], sign: [1.2, -8.6, 0.6] },
      people: [[['otaku'], 8, -3.3], [['cosplay'], -6.8, 7.3], [['gamer'], 10.3, 7.4], [['singer'], 1.8, 3.0], [['pilot'], -4.0, -5.7], [['mangaka'], -11.0, -5.8], [['bookseller'], -7.4, -7.6]]
    },
    ikebukuro: {
      streets: [[[W1, [-7, 7.6], [0, 8.2], [6.4, 7.4]], 1.3, 'street'], [[[0, Z], [1, 0.6]], 1.4, 'paved'], [[[2.4, -2.2], [6, -8], E2], 1.25, 'street'], [[[-7.8, 7.4], [-10.2, 0], [-7.4, -5.4]], 1.1, 'street'], [[[5.4, -7], [11, -4.4], [15, -1]], 1.05, 'paved']],
      squares: [], places: { cats: [5.82, 11.42, -3.02], arcade: [-8.06, 11.4, 2.98], owl: [4.45, 4.7, 0], sunshine: [-4.3, 3.6, 0] },
      people: [[['butler'], -7.5, -3.3], [['cellist'], -10, 6.5], [['sorcerer'], -1, 6.2], [['knight'], 4.2, -6.6], [['alchemist'], 10.0, -4.3], [['fireman'], -11.0, 0.2], [['crossing'], 7.6, -10.0], [['magician'], 0.4, 9.8]]
    },
    shinjuku: {
      streets: [[[W1, [-7, 5.3], [0, 4.9], [7, 5.3], [14.4, 4.7]], 1.5, 'street'], [[[0, Z], [0, 4.9]], 1.6, 'paved'], [[[-3.8, 4.9], [-4.4, -3], [-6.6, -9.4], W2], 1.35, 'paved'], [[[4.4, 4.9], [4.8, -3], [6.6, -9.4], E2], 1.3, 'street'], [[[-4.4, -3.6], [4.8, -3.6]], 1.15, 'paved'], [[[-12.2, 5.2], [-12.6, -2.4], [-7.2, -9.8]], 1.05, 'paved'], [[[-6, -8.4], [0, -11.4], [6.2, -8.6]], 1.05, 'paved']],
      squares: [], places: { karaoke: [0.24, 0.79, -0.06], ramen: [8.64, 9.3, -3.06], neon: [-3.95, 2.4], hall: [11.8, -0.9, -0.12], screens: [-4.2, 9.1, PI], alley: [-8.3, -0.95, -H], cafe: [0.2, -7.4], terrace: [0.2, -5.05], screens2: [4.2, 9.1, PI] },
      people: [[['guitarist'], 4.8, -5.4], [['secretary'], -2.7, -10.6], [['genius'], -10.5, 4.8], [['hunter'], 0.6, 3.7], [['office'], -1.2, 7.6], [['nobunaga'], 6.7, 2.9], [['silver', 'yato'], -3.9, -1.6], [['captain'], 8.2, -10.0], [['nurse'], -7.4, -8.2], [['curry'], 2.8, -10.0], [['wheelchair'], 5.2, -1.0]]
    },
    harajuku: {
      streets: [[[W1, [-7, 5.6], [0, 5.2], [7, 5.6], E1], 1.6, 'street'], [[[0, Z], [0, 5.2]], 1.5, 'paved'], [[[2.6, 5.2], [3.5, -2], [6.6, -9], E2], 1.2, 'pink'], [[[-6.8, 4.4], [-6.8, -4]], 1.05, 'gravel']],
      squares: [['grass', -7, -4.6, 5.4, 7.2]],
      places: { clothes: [3.92, 9.65, 3.08], shrine: [-6.8, -7.8], lane: [7.05, -0.1, -1.75] },
      woods: [[-9.4, 0.8], [-4.2, 1.2], [-11.3, -1.8], [-11.4, -5.6], [-3.2, -2.2], [-9.2, -2.6], [-4.6, -3.4], [-2, -6]],
      people: [[['frill'], 4.3, -6.2], [['skater'], -7.8, 6.4], [['miko'], -5.9, -3.1], [['harajuku'], 4.4, 2.9], [['idol'], 1.3, 8.4], [['akiko'], -7.4, 1.4], [['utamaro'], 9.4, 4.4], [['taiko'], -3.8, 4.4], [['umbrella'], 7.0, -10.0]]
    },
    shibuya: { // the scramble: its heart
      streets: [[[[0, Z], [0, 2]], 2.4, 'street'], [[[-3, 0], [-10.4, 3.4], W1], 1.8, 'street'], [[[3, 0], [10.4, 3.4], E1], 1.8, 'street'], [[[-2.4, -5], [-6.6, -11.6], [-7.8, -15]], 1.4, 'paved'], [[[2.4, -5], [6.6, -11.6], [7.8, -15]], 1.4, 'street']],
      squares: [['scramble', 0, -1, 7.5, 7.5]], round: [0, -1, 7.5],
      places: { records: [12.59, 8.75, 2.83], konbini: [-13.42, -0.27, 0.31], hotel: [-11.9, 10.35, -2.83], hotelway: [-5.6, 3.6, 2.2], drum: [0, -11.2], sky: [7.4, 10.3, PI], dog: [-3.7, 10, 0.5], light: [[5.5, -6.7, -2.3], [-5.5, -6.7, 2.3], [7.5, 0, -0.9], [-7.5, 0, 0.9], [3.1, 6.2, -0.4], [-3.1, 6.2, 0.4]] },
      people: [[['gal'], 5.1, -7.9], [['dj'], -9, 3.7], [['tourist'], 11, 2.7], [['witch'], -7.2, -11.4], [['foxboy'], -3, -3.4], [['lady'], 2.2, 0.8], [['student'], -2.2, 9.6], [['telepath'], 3.8, 8.0], [['bocchi'], 2.2, -4.0], [['police'], 6.4, 2.6], [['courier'], -6.2, -0.4]]
    },
    odaiba: { // where the whale comes down (planet.js)
      streets: [[[W1, [-8, 7.6], [0, 8.2], [8, 7.6], E1], 1.3, 'street'], [[[0, 8.2], [0, Z]], 1.4, 'paved'], [[[-12, 7.2], [-13.2, -2.5], W2], 1.15, 'street']],
      squares: [['boards', -1, 0.2, 10, 5.4], ['pad', -2.8, 1.1, 3.9, 3.9], ['water', 5, -9, 7.2, 5.4]],
      places: { footbath: [-6.35, 11.65, 3.07], wheel: [7, 2], studio: [-6, -8.6, 0.12], lady: [4.8, -9.2, -0.35] }, quay: true,
      stop: [-6.4, -0.6], shelter: [-9.1, -0.5, H], berth: [-2.8, 1.1, 0], spawn: [1.4, 5.2],
      people: [[['engineer'], -0.7, 7.1], [['surfer'], 8.6, 6.5], [['pirate'], 0.6, -2.4], [['kimono'], -4.8, -5.6], [['volley'], -11.0, 6.5], [['kenji'], -5.6, 5.6], [['inoh'], -11.0, -4.3], [['builder'], 5.8, 8.6], [['icecream'], -3.8, 8.0]]
    },
    roppongi: {
      streets: [[[[0, 8.2], [7, 7.6], E1], 1.3, 'street'], [[[0, Z], [-0.4, 0], [-5.2, -8.6], W2], 1.3, 'street'], [[[-0.2, 1], [5.8, -6.6], E2], 1.3, 'street'], [[[0, 8.2], [-8, 7.8], [-12, 1], [-6.2, -9]], 1.15, 'paved']],
      squares: [['slabs', 4.7, 2.6, 3, 3]],
      places: { konbini: [5.8, 11.64, -3.06], toranomon: [-11.1, 10.2, 2.28], tower: [0.4, -11.5, 0], hills: [-5.7, 2.3, H], spider: [4.5, 2.6, -0.5], museum: [11.4, -0.4, -H] },
      people: [[['runner'], -0.8, 6.7], [['patissier'], -7.8, -4.4], [['moon'], 1.7, -1.9], [['soseki'], 7.2, 0.2], [['cowboy'], -11.0, 0.8], [['okita'], 8.2, -8.8], [['florist'], -6.8, -9.4]]
    },
    ginza: {
      streets: [[[W1, [-7, 4], [0, 3.6], [7, 4], E1], 1.8, 'street'], [[[0, Z], [0, -4]], 1.5, 'paved'], [[[-11.8, 4.4], [-12.4, -5], W2], 1.15, 'street'], [[[11.8, 4.4], [12.4, -5], [9.4, -12.4]], 1.15, 'street'], [[[-11, -13.4], [0, -14.4], [9, -12.6]], 1.05, 'paved']],
      squares: [['slabs', 0, -5.2, 8.6, 2]],
      places: { bakery: [8.84, 8.79, 2.98], capital: [0, -9.4], clock: [4.5, 8.2, PI], brand: [[-4.1, 8.2, PI], [4.1, -0.7, 0], [-4.1, -0.7, 0]], taxi: [[-2.6, -5.2, 0], [7.4, 3.1, 0.05], [-7.2, 4.9, PI]], parasol: [[0.9, -2.5], [-0.8, 7.7]] },
      people: [[['gent'], 6.8, 5.4], [['kabuki'], -1.2, 9.9], [['station'], 2.4, -5.2], [['fighter'], -0.8, 0.2], [['spy'], -9.8, 3.2], [['ieyasu'], 10.0, -10.0], [['dazai'], 1.0, 4.4], [['tealady'], -5.0, 3.2], [['fishmonger'], 10.6, -2.2]]
    },
    beika: {
      streets: [[[[0, 8.4], [7, 7.4], [8.4, 0], [8, -7], E2], 1.15, 'street'], [[[0, Z], [0, 8.4], [-3, 5]], 1.2, 'street'], [[[0.2, -0.6], [8.2, -0.6]], 1.05, 'street'], [[[-4.2, -2], [-5.8, -7], [-3, -13.2], [3.2, -13.2], [7.9, -8]], 1.05, 'street'], [[W1, [-13.4, 7.4], [-6, 8.6], [0, 8.4]], 1.05, 'street']],
      squares: [['gravel', 1.4, -6.4, 3.8, 4]],
      places: { konbini: [5.62, 11.4, -3], flat: [12.75, -1.4, -H], office: [4, 3.7, PI], inari: [1.4, -7.6, 0, 0.92], torii: [[1.4, -2.95, 0, 0.62]], fox: [[-0.9, -3.4, 0.5], [3.7, -3.4, -0.5]] },
      people: [[['professor'], -4.6, -5.8], [['phantom'], -4.5, 8.1], [['littlelady'], 6.2, -9.1], [['kogoro'], 6.6, 1.2], [['detective', 'ran'], 3, -0.6], [['barista'], 1.8, 0.7], [['rikyu'], -2.6, 3.8], [['papergirl'], 7.6, 5.6], [['shopper'], -2.6, -9.7], [['windchime'], -0.2, 9.2]]
    },
    ryogoku: {
      streets: [[[W1, [-7, 7.4], [0, 8.1], [7, 7.4], E1], 1.25, 'street'], [[[0, 8.1], [0, Z]], 1.4, 'paved'], [[[7.3, 7.4], [8.6, 0], [8, -7], E2], 1.15, 'street'], [[[-8.4, 7.2], [-10, 0], [-7.8, -8], [0, -11.2], [8, -8]], 1.15, 'street']],
      squares: [['slabs', -1, 4.4, 5.2, 2.2]],
      places: { footbath: [5.85, 11.4, -3.04], sumo: [-1, 2.3], skytree: [0.6, -5.4, 0, 1.2], ticket: [0.4, -14.6], nobori: [-5.2, -3.8, -2.4, 0.4, 1.8, 3.2].map((x) => [x, 6.35]) },
      people: [[['postman'], 8.1, -0.7], [['carpenter'], -8.3, -2.8], [['sumo'], 1.4, 6], [['threeswords'], -8.6, 8.0], [['hideyoshi'], -3.8, -8.8], [['bonsai'], 1.3, -10.1]]
    }
  }
  // how much of the ground each takes: [half its width, back, front], and how high it stops one (0: by its own shape only)
  const SIZE = { gate: [3, 1.3, 1.3, 0], hall: [3.6, 2.8, 3.7, 8], pagoda: [2, 2, 2, 9], censer: [1, 1, 1, 2], stall: [1.05, 0.95, 1.5, 4], taiyaki: [1.15, 0.45, 1, 3], rickshaw: [0.6, 0.9, 1.7, 1], board: [0.9, 0.2, 0.4, 2], cherry: [0.4, 0.4, 0.4, 3],
    zoo: [5.3, 3.5, 1.8, 0], market: [2.9, 1.4, 1.1, 0], picnic: [0.9, 0.8, 0.8, 0], swan: [0.7, 0.6, 1.2, 1], owl: [2.3, 1, 1, 2], neon: [2.4, 0.3, 0.3, 0], office: [2.2, 1.6, 2.7, 8], screens: [2.4, 1.6, 1.8, 8], screens2: [2.4, 1.6, 1.8, 8], alley: [3, 2.5, 2.5, 0], cafe: [1.7, 1.3, 1.8, 8], terrace: [1, 0.5, 0.5, 1],
    shrine: [4.7, 3.5, 1.8, 0], lane: [3.5, 2.3, 1.9, 0], hotel: [3.5, 3, 2.8, 0], hotelway: [0.9, 0.2, 0.2, 2.5], dog: [0.8, 0.8, 0.8, 2], light: [0.15, 0.15, 0.3, 5], wheel: [4.6, 1.2, 1.4, 0], lady: [1.35, 1.35, 1.35, 7], hills: [2.7, 2.7, 3.4, 0], spider: [2.1, 2.1, 2.6, 0],
    clock: [2.4, 1.7, 1.9, 8], brand: [1.9, 1.75, 1.8, 7], taxi: [1.4, 0.7, 0.7, 1], parasol: [0.9, 0.9, 0.9, 0], flat: [3.35, 2.3, 2.9, 0], inari: [2.9, 2.6, 3.7, 7], torii: [1.8, 0.3, 0.3, 0], fox: [0.4, 0.5, 0.5, 1.8], skytree: [2.2, 2.2, 2.2, 14], ticket: [2.9, 1.8, 2.7, 4], nobori: [0.1, 0.1, 0.1, 0],
    house: [1.75, 1.3, 2.05, 9], games: [1.7, 1.25, 1.7, 9], sushi: [1.8, 1.3, 1.4, 0], radio: [0.9, 0.4, 0.7, 2.5], robot: [0.8, 0.6, 0.6, 2.5], sign: [1, 0.15, 0.15, 2.5], capsules: [1.95, 0.6, 0.9, 3] }

  // the houses one can go into (tokyo_inside.js) say themselves how large they are; SHOPS: those that stand in the row of a street
  for (const name in Inside) SIZE[name] = [...Inside[name].size, 0]
  const SHOPS = ['konbini', 'ramen', 'arcade', 'manga', 'cats', 'records', 'karaoke', 'clothes', 'bakery', 'footbath']
  // From the drawing to the planet as large as it is now. The buildings grow with it, the small things of the street, made for
  // people, only a little; and what is of one's own height (a shop's inside) stays as it is.
  const GROW = { stall: 1.1, taiyaki: 1.1, rickshaw: 1, board: 1.1, cherry: 1.4, picnic: 1, swan: 1.1, taxi: 1, parasol: 1, capsules: 1.1, radio: 1.1, robot: 1, sign: 1.3, terrace: 1, dog: 1.25, light: 1.15, fox: 1.2, censer: 1.25, nobori: 1.3, flat: 1.25, office: 1.4, alley: 1.25, market: 1.3, cafe: 1.35, sushi: 1.25, games: 1.4, owl: 1.4, hotel: 1.3, hotelway: 1.15, wheel: 1.4, skytree: 1.6 }
  for (const name in Inside) GROW[name] = 1
  const near = ([x, z], streets) => Math.min(...streets.map(([l, wide]) => Town.away(x, z, l)[0] - wide))
  for (const key in WARDS) {
    const t = WARDS[key]; const pull = (p) => [p[0] * K, p[1] * K, ...p.slice(2)]
    t.streets = t.streets.map(([l, wide, what]) => [l.map(pull), wide * (key === 'shibuya' ? K : 1.25), what]); t.squares = t.squares.map(([what, ...q]) => [what, ...q.map((v) => v * K)]); t.people = t.people.map(([who, ...p]) => [who, ...pull(p)])
    for (const k of ['stop', 'shelter', 'berth', 'spawn']) if (t[k]) t[k] = pull(t[k]); if (t.woods) t.woods = t.woods.map(pull); if (t.round) t.round = t.round.map((v) => v * K)
    for (const name in t.places) {
      const big = (p) => { const [x, z, a = 0, s = 1] = pull(p); return [x, z, a, s * (GROW[name] || K)] }; const q = t.places[name]; const all = Array.isArray(q[0]) ? q.map(big) : [big(q)]; t.places[name] = Array.isArray(q[0]) ? all : all[0]
      if (SHOPS.includes(name) || name === 'hotel' || name === 'office') for (const p of all) { const front = SIZE[name][2] * p[3]; for (let k = 0; k < 90 && near([p[0] + front * sin(p[2]), p[1] + front * cos(p[2])], t.streets) > 0.9; k++) { p[0] += 0.05 * sin(p[2]); p[1] += 0.05 * cos(p[2]) } } // up to the pavement
    }
  }
  // who sits on the three blankets in the park, and who serves in a shop: [who, x, z] in the measure of the place
  const PICNIC = [[['dango', -0.62, -0.3], ['granny', 0.62, -0.2]], [['bento', -0.7, -0.2], ['party', 0.7, 0.1]], [['toddler', 0, 0.1]]]
  const STAFF = { sushi: ['chef', -0.3, -0.05], cafe: ['maid', 1.1, 2.3] }
  const S = { WARDS, SIZE, SHOPS, PICNIC, STAFF, E: Map.EDGE, K }
  // a spot `s` blocks along a line and `off` blocks to its right, looking at it
  S.beside = (line, s, off) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = line[i]; const [c, d] = line[i + 1]; const l = hypot(c - a, d - b); if (s <= l || i + 2 === line.length) { const [u, v] = [(c - a) / l, (d - b) / l]; return [a + u * s - v * off, b + v * s + u * off, Math.atan2(v * off, -u * off)] } s -= l } }
  // the tabby bus's avenue and its turning rings, on every sheet they touch
  const local = (i, v) => { const w = Map.WARDS[i]; const dot = (a) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2]; const [x, y, z] = [dot(w.x), dot(w.y), dot(w.z)]; const far = Math.acos(Math.max(-1, Math.min(1, y))) * Map.R; const l = hypot(x, z) || 1; return [x / l * far, z / l * far] }
  S.local = local; S.AVENUE = 2.9
  Map.WARDS.forEach((w, i) => {
    const t = WARDS[w.key]; t.places = t.places || {}
    const own = Map.avenue.map((v) => local(i, v)).filter(([x, z]) => hypot(x, z) < S.E + 4); t.avenue = own.length > 8 ? own.filter((_, k) => k % 4 === 0 || k === own.length - 1) : null
    t.rings = Map.rings.map((v) => local(i, v)).filter(([x, z]) => hypot(x, z) < 12 * K)
    // the rails round it, on the same sheet: pieces that follow one another
    t.rails = []; let run = null; const n = Math.round(Map.rail.LONG / 2); for (let k = 0; k <= n; k++) { const p = local(i, Map.rail.at(k * Map.rail.LONG / n).v); if (hypot(p[0], p[1]) < S.E + 5.6) { if (!run) t.rails.push(run = []); run.push(p) } else run = null }
  })
  const list = (q) => !q ? [] : Array.isArray(q[0]) ? q : [q]
  S.each = (key) => Object.entries(WARDS[key].places).flatMap(([name, q]) => list(q).map((p, i) => ({ name, i, p }))) // everything of a ward
  const where = {}; for (const key in WARDS) for (const name in WARDS[key].places) where[name] = where[name] || key
  S.at = (name, i = 0, key = where[name]) => Map.put(Map.no[key], list(WARDS[key].places[name])[i]) // on the planet's map
  S.all = (name) => Object.keys(WARDS).flatMap((key) => list(WARDS[key].places[name]).map((p, i) => S.at(name, i, key))) // every one of that name
  // what one is at in one of the houses of tokyo_inside.js, with where that is: '坐在窗边看街景' → '坐在浅草的拉面馆窗边看街景'
  const NAME = { sky: '涩谷 SHIBUYA SKY 的', toranomon: '虎之门之丘的', museum: '六本木美术馆的', drum: '涩谷 104 的', studio: '台场电视台的', konbini: '便利店', ramen: '拉面馆', arcade: '游戏厅', manga: '漫画店', cats: '猫咖', records: '唱片店', karaoke: '卡拉OK', clothes: '古着店', bakery: '面包店', footbath: '足汤', sunshine: '池袋水族馆的', sumo: '两国国技馆的', capital: '东京站的', tower: '东京塔的' }
  S.ward = (key) => Map.WARDS[Map.no[key]].name
  S.told = (name, key, does) => { const label = NAME[name]; const where = SHOPS.includes(name) ? Map.WARDS[Map.no[key]].name + '的' + (does.includes(label.slice(0, 2)) ? '' : label) : label; return does.includes('SHIBUYA') ? does : does.replace(/在(池袋的)?/, '在' + where) }
  S.houses = () => Object.keys(Inside).flatMap((name) => Object.keys(WARDS).flatMap((key) => list(WARDS[key].places[name]).map((p, i) => ({ name, key, place: S.at(name, i, key), ...Inside[name] }))))
  S.spot = (key, x, z, a = 0) => Map.put(Map.no[key], [x * K, z * K, a]) // a spot as drawn
  S.station = (i) => { const s = Map.WARDS[i]; const p = Map.rail.at(s.s, s.side * 4.06); return [p.x, p.z, p.yaw + (s.side > 0 ? PI : 0)] } // the building, looking at the rails
  Map.CAT = [7.6 * K - 1.5, 0.3]; Map.SIGN = [7.6 * K - 3.3, 0.6] // where the tabby bus stops in Asakusa, and its sign
  return S
})()
if (typeof module !== 'undefined') module.exports = Sites; else window.Sites = Sites
