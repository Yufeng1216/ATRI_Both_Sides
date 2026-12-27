// What stands where in Tokyo: for each of the twelve wards (tokyo_map.js) its streets, its squares, parks and ponds, and
// the places one comes for, all on the ward's own sheet: x, z in blocks from its middle, +z to its station.
// Every ward is laid out by what is really there (which street is which: beside each), but all are cut the same way, so that
// houses stand in line and the roads of neighbours meet: a road all round (M before the station, L and R down the sides, B
// behind), which goes on into the next ward wherever that is open, and lanes at right angles within. Only Shibuya is a star.
// The houses between are set by tokyo_plan.js, the ground is painted by tokyo_ground.js; seats.js, uses.js, life.js and globe.js find their places here.
'use strict'
const Sites = (() => {
  const node = typeof module !== 'undefined'; const Map = node ? require('./tokyo_map') : window.TokyoMap; const Town = node ? require('./town') : window.Town; const Inside = node ? require('./tokyo_inside') : window.Inside; const Rooms = node ? require('./tokyo_rooms') : window.Rooms; const Nooks = node ? require('./tokyo_nooks') : window.Nooks
  const { sin, cos, PI, hypot } = Math; const H = PI / 2; const E = Map.EDGE; const side = (deg) => [E * sin(deg * PI / 180), E * cos(deg * PI / 180)]
  const local = (i, v) => { const w = Map.WARDS[i]; const dot = (a) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2]; const [x, y, z] = [dot(w.x), dot(w.y), dot(w.z)]; const far = Math.acos(Math.max(-1, Math.min(1, y))) * Map.R; const l = hypot(x, z) || 1; return [x / l * far, z / l * far] } // a direction from the ball's middle, on a ward's sheet
  const SIDE = { W1: -72, W2: -144, E1: 72, E2: 144 }; const { W1, E1, W2 } = Object.fromEntries(Object.entries(SIDE).map(([k, deg]) => [k, side(deg)])) // the middles of the four sides without a station
  const Z = E - 6.2 // in front of a station's doors
  const MZ = 8.3; const X = 16; const LZ = -9.2; const BZ = -25.3; const TZ = E - 7.6 // where M, R and L, the lane inside, B, and the lane before the station run
  const open = (key, name) => { const i = Map.no[key]; const { to } = Map.WARDS[i].sides.find((q) => q.deg === SIDE[name]); return Map.WARDS[to].sides.find((q) => q.to === i).deg !== 0 } // no way out where the neighbour has its station
  // The roads round a ward. bus: the sides the tabby bus takes instead (its avenue, tokyo_map.js); wide: half widths; from, till: where M begins and ends
  function round (key, { bus = '', M = 2.5, L = 2.1, R = 2.1, B = 2, x = X, b = BZ, from, till } = {}) {
    const out = (name, p) => open(key, name) ? [...p, side(SIDE[name])] : p; const all = []; const left = out('W1', [[-x, MZ], [-x - 7, MZ]]).slice(0, open(key, 'W1') ? 3 : 1).reverse(); const right = out('E1', [[x, MZ], [x + 7, MZ]]).slice(0, open(key, 'E1') ? 3 : 1)
    if (from !== undefined) left.splice(0, 9, [from, MZ]); if (till !== undefined) right.splice(0, 9, [till, MZ])
    if (M) all.push([[...left, ...right], M, 'street', 'M']); if (!bus.includes('L') && L) all.push([out('W2', [[-x, MZ], [-x, b]]), L, 'street', 'L']); if (!bus.includes('R') && R) all.push([out('E2', [[x, MZ], [x, b]]), R, 'street', 'R']); if (B) all.push([[[-x, b], [x, b]], B, 'street', 'B'])
    return all
  }
  const station = (wide = 1.6) => [[[[0, MZ], [0, Z]], wide, 'paved', 'S'], [[[-14, TZ], [14, TZ]], 1.3, 'paved', 'T']] // from its doors to M, and the lane along it
  const lane = (points, wide, what, name) => [points, wide, what || 'paved', name]
  // streets: [points, half the width, what: street | paved | gravel | temple | pink, name]. squares: [what, x, z, half sizes]: slabs, temple, grass, water, gravel, boards, pad, scramble.
  // places: name: [x, z, turned, size] or several of them. row: [name, street, side of it, from how far along]: these stand in the row of a street, in the first gap that is wide enough.
  // Several streets by name: the first that has room, side 0: on whichever.
  // people: [who, about where: x, z]; they stand on the pavement nearest to that
  const WARDS = {
    asakusa: { // M: Kaminarimon street. The gate of thunder, straight behind it the lane of stalls, the hall at its end, the pagoda beside it
      streets: [...round('asakusa', { bus: 'R' }), ...station(), lane([[-1, 5.4], [-1, -10.5]], 2.4, 'temple', 'N')],
      squares: [['temple', -1, -13.8, 11, 6.6]],
      places: { gate: [-1, 3.2], hall: [-1, -17.2], pagoda: [8.2, -16.6], censer: [-1, -10, 0, 0.72], stall: [[-5.1, -0.4, H], [-5.1, -2.9, H], [-5.1, -5.4, H], [3.1, -0.4, -H], [3.1, -5.4, -H], [-5.1, -7.9, H], [3.1, -7.9, -H]], taiyaki: [3.1, -2.9, -H], rickshaw: [[-7.2, 4.6, 1.2], [5.4, 4.6, -1.2]], board: [-8.6, -10.4, 0.4], cherry: [[-9.4, -14.2, 0, 0.62], [4.7, -11.6, 0, 0.7]] },
      row: [['ramen', 'S', 1, 0], ['matsuri', 'M L I', 0, 8], ['wagashi', 'M S L', 0, 3], ['takoyaki', 'S L avenue', 0, 5], ['kimono', 'L B avenue', 0, 4], ['koban', 'M S', 0, 0], ['goshuin', 'L I M', 0, 0], ['timely', 'M L I', 0, 0]],
      people: [[['yukata'], 11, 11], [['ryoma'], -13, -4], [['swordsman'], -13, -16], [['slayer'], 0.2, 1.2], [['basho'], 6, -12], [['musashi'], -5, -11.4], [['happi'], 4, 11.4], [['shiba'], -2.4, -1.6], [['murasaki'], -8, 11.4], [['bamboo'], -19, -8], [['seimei'], -19, 5], [['tofu'], 9, 5], [['catman'], -1.8, 5.2]]
    },
    ueno: { // the park with its pond on the left, Ameyoko a straight market lane beside it
      streets: [...round('ueno'), ...station(), lane([[4.6, MZ], [4.6, BZ]], 1.3, 'paved', 'A'), lane([[25.2, MZ + 0.5], [25.2, -8]], 1.5, 'temple', 'U')], // U: over R the university: its red gate on R, its main gate on M, the ginkgo avenue up to the clock tower
      squares: [['grass', 25.4, -4.4, 6.2, 9.6], ['grass', -6.4, -8.4, 6.4, 12.6], ['water', -8.6, -9.8, 3.7, 3.1]],
      places: { zoo: [-12.5, -1.2, -H, 0.8], market: [[1.75, -3.4, H], [1.75, -12, H]], cherry: [[-9.2, 2.6], [-5.6, 2.4], [-2, 0.6], [-1.6, -5.2], [-4.4, -12.4, 0, 0.8], [-9.6, -5.2]], picnic: [[-4.6, -1.4, 0.4], [-7.6, -1.6, 2.2], [-3.6, -4.2, -0.8]], swan: [[-9.6, -8.9, 0.7], [-7.4, -9, 2.6]], stall: [[1.2, 3, PI / 4]],
        yasuda: [25.2, -11.2], seimon: [25.2, 4.2], akamon: [20.9, -4, -H], goldtree: [2.2, -0.2, -2.6, -5].flatMap((z) => [[23.1, z], [27.3, z]]), campusbench: [[22.9, 1, H], [27.5, -1.4, -H], [22.9, -6.4, H]], campuswall: [0.2, 2.2].map((z) => [20.1, z, -H]).concat([-8.2, -10.2, -12.2].map((z) => [20.1, z, -H]), [[21.2, 4.2, 0], [29.2, 4.2, 0], [31.2, 4.2, 0]], [3.1, 1.1, -0.9, -2.9, -4.9, -6.9, -8.9, -10.9, -12.6].map((z) => [31.9, z, H]), [[21.2, -13.5, 2 * H], [28.9, -13.5, 2 * H], [30.8, -13.5, 2 * H]]) },
      row: [['bakery', 'S', 1, 0], ['konbini', 'S M', 0, 0], ['soba', 'A M', 0, 2], ['kissaten', 'M R', 0, 6], ['kosho', 'R L B', 0, 6], ['timely', 'M R L', 0, 0]],
      people: [[['painter'], 7, -2], [['keeper'], -13, -12], [['hokusai'], 5, -16], [['sakura'], -9, 5], [['shin'], 3, -7], [['hoops'], 8, 5], [['pupil'], 13, -14], [['karuta'], 13, -4], [['elfmage'], -19, 5], [['seisho'], -5, 11.5], [['ichiyo'], -19, -8]]
    },
    akihabara: { // R and M: Chuo street, the broad one, adverts all the way up; the lanes of parts and maids behind
      streets: [...round('akihabara', { bus: 'R', from: X }), ...station(1.8), lane([[0, 5.4], [0, BZ]], 1.4, 'paved', 'C'), lane([[-X, LZ], [13, LZ]], 1.3, 'paved', 'I')],
      squares: [['slabs', -6.3, 17.2, 2.6, 6.4]], places: { dome: [-16.7, 17.2, H] }, // the great dome towards Ikebukuro, its square on the way to the station
      row: [['games', 'R', 1, 8], ['manga', 'S C', 0, 0], ['sushi', 'I', 1, 3], ['capsules', 'C', -1, 2], ['radio', 'C', 1, 2], ['robot', 'S', -1, 8], ['sign', 'I', -1, 20], ['gacha', 'C S', 0, 0], ['maidroom', 'C I', 0, 6], ['models', 'I L M', 0, 5], ['live', 'I C L', 0, 1], ['works', 'M L R', 0, 0], ['timely', 'I L M', 0, 0]],
      people: [[['otaku'], 12, -3], [['cosplay'], -8, 5], [['gamer'], 13, 11], [['singer'], 2, 3], [['pilot'], -4, -8], [['mangaka'], -13, -5], [['bookseller'], -8, -10.6]]
    },
    ikebukuro: { // M: the street before the east exit; C: Sunshine 60 street, straight down to the aquarium
      streets: [...round('ikebukuro', { bus: 'L', till: -X }), ...station(1.8), lane([[0, 5.4], [0, BZ]], 1.8, 'paved', 'C'), lane([[-13, LZ], [X, LZ]], 1.3, 'paved', 'I')],
      squares: [], places: {},
      row: [['owl', 'S', 1, 11], ['sunshine', 'C', -1, 16], ['cats', 'I', -1, 20], ['arcade', 'C', 1, 0], ['konbini', 'S M', 0, 0], ['gacha', 'C I', 0, 0], ['kaiten', 'M I C', 0, 4], ['stationery', 'I R B', 0, 4], ['parking', 'I R B L', 0, 0], ['timely', 'I M R', 0, 0]],
      people: [[['butler'], 8, -8], [['cellist'], -10, 11.6], [['sorcerer'], -2, 6], [['knight'], 4, -8], [['alchemist'], 13, -4], [['fireman'], -12, -12], [['crossing'], 9, -11], [['magician'], 2, 14]]
    },
    shinjuku: { // M: Yasukuni street under its screens; C: Central Road through the red arch to the square of the cinema; behind L the lane of skewers, over R the city hall
      streets: [...round('shinjuku', { M: 2.9 }), ...station(1.8), lane([[0, 5], [0, -11]], 1.6, 'paved', 'C'), lane([[-X, LZ], [X, LZ]], 1.3, 'paved', 'I'), lane([[0, -11], [0, BZ]], 1.3, 'paved', 'D')],
      squares: [['slabs', 0, -12.4, 6.2, 3.4]],
      places: { neon: [0, 3.4], hall: [24.6, -4.5, -H], terrace: [3.2, -13.2, -0.5] },
      row: [['screens', 'M', 1, 30], ['screens2', 'M', 1, 22], ['cafe', 'I', 1, 19], ['alley', 'L', -1, 9], ['karaoke', 'C', 1, 0], ['ramen', 'I', -1, 3], ['konbini', 'S M', 0, 0], ['pachinko', 'C I M', 0, 0], ['izakaya', 'D I', 0, 0], ['drugstore', 'M R', 0, 6], ['soba', 'S L I', 0, 6], ['tanuki', 'M I R L', 0, 2], ['works', 'L R I M', 0, 0], ['timely', 'I L R M', 0, 0]],
      people: [[['guitarist'], 2.4, -14], [['secretary'], -6, -10.8], [['genius'], -13, 0], [['hunter'], 2, 2], [['office'], -5, 11.8], [['nobunaga'], 9, 4.6], [['silver', 'yato'], -3, -13.6], [['captain'], 13, -16], [['nurse'], -13, -18], [['curry'], 8, -10.8], [['wheelchair'], 13, -3]]
    },
    harajuku: { // M: Omotesando under its trees; P: Takeshita street, narrow and pink; the wood of the shrine on the left
      streets: [...round('harajuku', { M: 2.9 }), ...station(), lane([[4.6, 5], [4.6, BZ]], 1.4, 'pink', 'P'), lane([[-7, 5], [-7, -10.6]], 1.3, 'gravel', 'G')],
      squares: [['grass', -6.4, -9.6, 6.4, 12.4]],
      places: { shrine: [-6.4, -15.6, 0, 0.84], lane: [4.6, 1.6, 0] },
      woods: [[-10.6, 0.4], [-3.4, 1.2], [-11.2, -3.6], [-3, -3], [-10.4, -7.4], [-3.4, -7.2], [-1.6, -11], [-11.6, -11]],
      row: [['clothes', 'S', 1, 0], ['crepes', 'P', 0, 3], ['purikura', 'P', 0, 8], ['florist', 'M R', 0, 6], ['goshuin', 'G M', 0, 0], ['timely', 'M R S', 0, 0]],
      people: [[['frill'], 6.4, -8], [['skater'], -13, 11.8], [['miko'], -5, -9], [['harajuku'], 6.4, -3], [['idol'], 2, 13], [['akiko'], -8.6, 2], [['utamaro'], 13, 4.6], [['taiko'], -3, 4.6], [['umbrella'], 3, -17]]
    },
    shibuya: { // the scramble and its five streets, tall ones round it
      star: true,
      streets: [[[[0, Z], [0, 3.6]], 4, 'street', 'S'], [[[-5.3, 0], [-18.4, 6], W1], 3, 'street', 'L'], [[[5.3, 0], [18.4, 6], E1], 3, 'street', 'R'], [[[-4.2, -8.8], [-11.6, -20.5], [-13.8, -25]], 2.1, 'paved', 'G'], [[[4.2, -8.8], [11.6, -20.5], [13.8, -25]], 2.4, 'street', 'D'], [[[13.8, -25], [8, -27.4], [-8, -27.4], [-13.8, -25], [-22.6, -15], [-24, -8], [-24, 7.6]], 2, 'street', 'B']],
      squares: [['scramble', 0, -1.8, 13.2, 13.2]], round: [0, -1.8, 13.2],
      places: { hotelway: [-9.9, 6.6, 2.2], dog: [-6.8, 17, 0.5], drum: [0, -19.6], sky: [12.4, 17.4, PI], light: [[9.7, -11.8, -2.3], [-9.7, -11.8, 2.3], [13.2, 0, -0.9], [-13.2, 0, 0.9], [5.4, 11, -0.4], [-5.4, 11, 0.4]] },
      row: [['hotel', 'L B', 0, 4], ['records', 'R', -1, 12], ['konbini', 'L', -1, 10], ['drugstore', 'G D', 0, 11], ['purikura', 'R B', 0, 12], ['listening', 'B R L', 0, 6], ['koban', 'S L R', 0, 0], ['works', 'B R L D', 0, 0], ['timely', 'B L R', 0, 0]],
      people: [[['gal'], 9, -13], [['dj'], -16, 6.5], [['tourist'], 19, 5], [['witch'], -12.6, -19], [['foxboy'], -5.3, -6], [['lady'], 3.9, 1.4], [['student'], -4.4, 17], [['telepath'], 6.7, 14.1], [['bocchi'], 3.9, -7], [['police'], 11.3, 4.6], [['courier'], -11, -0.7]]
    },
    odaiba: { // where the whale comes down (planet.js): the deck by the bay, the big wheel, broad and open
      streets: [[[W1, [-24, 14.2], [24, 14.2], E1], 2.5, 'street', 'M'], [[[0, 14.2], [0, Z]], 1.7, 'paved', 'S'], [[[-22.9, 14.2], [-22.9, -21], W2], 2.1, 'street', 'L']],
      squares: [['boards', -1.8, 0.4, 17.6, 9.5], ['pad', -4.9, 1.9, 6.4, 6.4], ['water', 8.8, -15.9, 12.7, 9.5]],
      places: { wheel: [11.6, 2.4], studio: [-11.4, -14.8, 0.12], lady: [8.5, -16.2, -0.35], mansion: [15.2, 21.3, PI] }, quay: true,
      stop: [-11.3, -1], shelter: [-16, -0.9, H], berth: [-4.9, 1.9, 0], spawn: [2.5, 9.2],
      row: [['footbath', 'S', 1, 0], ['kaiten', 'S M', 0, 0], ['takoyaki', 'M S', 0, 24]],
      people: [[['engineer'], -1.2, 11], [['surfer'], 15, 11], [['pirate'], 1, -4.2], [['kimono'], -8.5, -9.9], [['volley'], -19.4, 11], [['kenji'], -9.9, 11], [['inoh'], -19.4, -7.6], [['builder'], 10, 18], [['icecream'], -6.7, 18]]
    },
    roppongi: { // M: Roppongi street; the hill's round plaza with the spider in the middle, the museum opposite, the red tower behind
      streets: [...round('roppongi'), ...station(), lane([[-X, -8.2], [X, -8.2]], 1.4, 'paved', 'I')],
      squares: [['slabs', 1.2, -1, 4.6, 4.8], ['slabs', 0, -16.4, 7.4, 6.2]],
      places: { hills: [-8.4, -1, H], spider: [1.2, -1, -0.5], museum: [9.9, -1, -H], tower: [0, -16.4], toranomon: [-9.4, 16.6, PI] },
      row: [['konbini', 'S', -1, 0], ['parfum', 'M I R', 0, 4], ['listening', 'I R L', 0, 4]],
      people: [[['runner'], 3, 11.5], [['patissier'], -8, -9.8], [['moon'], 4.6, -6.4], [['soseki'], 13, 1], [['cowboy'], -19.4, 0], [['okita'], 13, -15], [['florist'], -13, -14]]
    },
    ginza: { // M: Chuo street, crossing Harumi street at the clock house; the old station of red brick at the end of its square
      streets: [...round('ginza', { M: 2.9, x: 17.4, b: -23.8 }), ...station(2), [[[0, MZ], [0, -8]], 2.3, 'street', 'C'], [[[-17.4, -8], [17.4, -8]], 2, 'street', 'I']],
      squares: [['slabs', 0, -12.6, 13, 2.5]],
      places: { capital: [0, -17.3], clock: [6.2, 15.6, PI], brand: [[-6, 15.4, PI]], taxi: [[-7, -11.2, H], [8.4, 5.9, 0], [-7.2, 10.7, PI]], parasol: [[6.4, -11.8], [9, -12.4]], feast: [0, -12.3] },
      row: [['park', 'M', 0, 27], ['bakery', 'S', 1, 6], ['flagship', 'M C', 0, 5], ['wagashi', 'C I', 0, 0], ['kimono', 'I M L', 0, 4], ['stationery', 'I R L', 0, 4], ['bar', 'I L R', 0, 3], ['food', 'M C I R L B', 0, 0], ['koban', 'I M L R', 0, 0]],
      people: [[['gent'], 9, 12], [['kabuki'], -2.6, 13], [['station'], 4, -13], [['fighter'], 3, 0], [['spy'], -14, 4.6], [['ieyasu'], 14, -14], [['dazai'], -3, 4.6], [['tealady'], -10, 4.6], [['fishmonger'], 14, -4]]
    },
    beika: { // homes: a grid of small lanes, the detective's office on M, a shrine for the fox behind, your flat over R
      streets: [...round('beika', { from: -5.4, B: 1.7, R: 1.9, L: 1.9 }), ...station(1.4), lane([[0, 5.8], [0, BZ]], 1.1, 'paved', 'C'), lane([[-X, LZ], [X, LZ]], 1.1, 'paved', 'I')],
      squares: [['gravel', 7.4, -16.4, 4.7, 5.7]],
      places: { flat: [22.4, -2.4, -H], inari: [7.4, -17, 0, 0.92], torii: [[7.4, -11.2, 0, 0.62]], fox: [[4.9, -12.2, 0.5], [9.9, -12.2, -0.5]] },
      row: [['office', 'M', 1, 6], ['konbini', 'S', 1, 0], ['kissaten', 'C M', 0, 0], ['florist', 'M I', 0, 4], ['laundry', 'I R', 0, 4], ['sento', 'L I B', 0, 5], ['parking', 'R B L I', 0, 0], ['timely', 'M I L', 0, 0]],
      people: [[['professor'], -8, -10.4], [['phantom'], -10, 11.6], [['littlelady'], 12, -14], [['kogoro'], 11, 5], [['detective', 'ran'], 5, -8], [['barista'], 3, 5], [['rikyu'], -4, 5], [['papergirl'], 13, 11], [['shopper'], -5, -22.8], [['windchime'], -2, 16]]
    },
    ryogoku: { // M: before the hall of the wrestlers; the tall tower beside it; behind I the bank of the Sumida, where the fireworks are
      streets: [...round('ryogoku', { B: 0, L: 0 }), [[[-X, MZ], [-X, -7.6]], 2.1, 'street', 'L'], ...station(), [[[-X, -7.6], [X, -7.6]], 2, 'street', 'I']],
      squares: [['slabs', 0, -15.6, 13.4, 6.2], ['water', 0, -29, 16, 8]],
      places: { hanabi: [0, -16, PI], sumo: [-6.4, -0.4], skytree: [7.2, -0.2, 0, 1.2], nobori: [-11.6, -9.4, -7.2, -5.4, -3.2, -1].map((x) => [x, 4.7]) },
      row: [['footbath', 'S', 1, 0], ['ticket', 'M', -1, 30], ['izakaya', 'S M', 0, 0], ['sento', 'L I', 0, 3], ['matsuri', 'M I', 0, 4], ['laundry', 'R I', 0, 4], ['timely', 'M I R', 0, 0]],
      people: [[['postman'], 13, 0], [['carpenter'], -13, -4], [['sumo'], 1, 5], [['threeswords'], -12, 11.4], [['hideyoshi'], -8, -10.4], [['bonsai'], 6, -10.4]]
    }
  }
  // how much of the ground each takes: [half its width, back, front], and how high it stops one (0: by its own shape only)
  const SIZE = { gate: [3, 1.3, 1.3, 0], hall: [3.6, 2.8, 3.7, 8], pagoda: [2, 2, 2, 9], censer: [1, 1, 1, 2], stall: [1.05, 0.95, 1.5, 4], taiyaki: [1.15, 0.45, 1, 3], rickshaw: [0.6, 0.9, 1.7, 1], board: [0.9, 0.2, 0.4, 2], cherry: [0.4, 0.4, 0.4, 3],
    zoo: [5.3, 3.5, 1.8, 0], market: [2.9, 1.4, 1.1, 0], picnic: [0.9, 0.8, 0.8, 0], swan: [0.7, 0.6, 1.2, 1], owl: [2.3, 1, 1, 2], neon: [2.4, 0.3, 0.3, 0], office: [2.2, 1.6, 2.7, 8], screens: [2.4, 1.6, 1.8, 8], screens2: [2.4, 1.6, 1.8, 8], alley: [3, 2.5, 2.5, 0], cafe: [1.7, 1.3, 1.8, 8], terrace: [1, 0.5, 0.5, 1],
    shrine: [4.7, 3.5, 1.8, 0], lane: [3.5, 2.3, 1.9, 0], hotel: [3.5, 3, 2.8, 0], hotelway: [0.9, 0.2, 0.2, 2.5], dog: [0.8, 0.8, 0.8, 2], light: [0.15, 0.15, 0.3, 5], wheel: [5.4, 1.2, 1.4, 0], lady: [1.35, 1.35, 1.35, 7], hills: [2.7, 2.7, 3.4, 0], spider: [2.1, 2.1, 2.6, 0],
    clock: [2.4, 1.7, 1.9, 8], brand: [1.9, 1.75, 1.8, 7], taxi: [1.4, 0.7, 0.7, 1], parasol: [0.9, 0.9, 0.9, 0], flat: [3.35, 2.3, 2.9, 0], inari: [2.9, 2.6, 3.7, 7], torii: [1.8, 0.3, 0.3, 0], fox: [0.4, 0.5, 0.5, 1.8], skytree: [2.2, 2.2, 2.2, 14], hanabi: [11.2, 5.8, 5.6, 0], park: [3.6, 3, 3, 0], ticket: [2.9, 1.8, 2.7, 4], nobori: [0.1, 0.1, 0.1, 0],
    koban: [1.5, 1.1, 1.5, 0], parking: [1.8, 1.2, 1.2, 0], works: [1.9, 0.75, 0.4, 0], goshuin: [1.5, 1.2, 1.1, 0], feast: [1.4, 1.4, 1.4, 0], timely: [1.25, 0.85, 1.0, 0], // the small corners (tokyo_corners.js)
    dome: [7.35, 7.35, 11.2, 0], mansion: [3.5, 3.15, 3.95, 0], live: [1.36, 2.8, 2.45, 0], bar: [1.36, 2.8, 2.45, 0], food: [1.36, 2.8, 2.45, 0], // the tower of flats, and the ways down (cellars.js)
    yasuda: [3.35, 3.3, 2.95, 0], akamon: [3.2, 1.2, 1.3, 0], seimon: [2.8, 0.4, 0.4, 0], goldtree: [0.35, 0.35, 0.35, 0], campuswall: [1, 0.18, 0.18, 0], campusbench: [0.75, 0.25, 0.25, 0],
    house: [1.75, 1.3, 2.05, 9], games: [1.7, 1.25, 1.7, 9], sushi: [1.8, 1.3, 1.4, 0], radio: [0.9, 0.4, 0.7, 2.5], robot: [0.8, 0.6, 0.6, 2.5], sign: [1, 0.15, 0.15, 2.5], capsules: [1.95, 0.6, 0.9, 3] }

  // the houses one can go into (tokyo_inside.js) say themselves how large they are; SHOPS: those that stand in the row of a street
  for (const name in Inside) SIZE[name] = [...Inside[name].size, 0]
  const SHOPS = ['konbini', 'ramen', 'arcade', 'manga', 'cats', 'records', 'karaoke', 'clothes', 'bakery', 'footbath', ...Object.keys(Rooms).filter((name) => name !== 'konbini')]
  // The buildings are drawn small and made larger here, the small things of the street, made for people, only a little; and what
  // is of one's own height (a shop's inside) stays as it is.
  const GROW = { stall: 1.1, taiyaki: 1.1, rickshaw: 1, board: 1.1, cherry: 1.4, picnic: 1, swan: 1.1, taxi: 1, parasol: 1, capsules: 1.1, radio: 1.1, robot: 1, sign: 1.3, terrace: 1, dog: 1.25, light: 1.15, fox: 1.2, censer: 1.25, nobori: 1.3, flat: 1.25, office: 1.4, alley: 1.25, market: 1.3, cafe: 1.35, sushi: 1.25, games: 1.4, owl: 1.4, hotel: 1.3, hotelway: 1.15, wheel: 1.4, skytree: 1.6, hanabi: 1, park: 1, dome: 1, mansion: 1, live: 1, bar: 1, food: 1, koban: 1, parking: 1, works: 1, goshuin: 1, feast: 1, timely: 1, yasuda: 1, akamon: 1, seimon: 1, goldtree: 1, campuswall: 1, campusbench: 1 }
  for (const name in Inside) GROW[name] = 1
  for (const name in Nooks.SIZE) { SIZE[name] = Nooks.SIZE[name]; GROW[name] = 1 } for (const key in Nooks.ROW) WARDS[key].row.push(...Nooks.ROW[key]) // what no map tells of (tokyo_nooks.js)
  const PAVE = { street: 1.5, paved: 0.62, pink: 0.62 } // from the edge of a street to the fronts of its houses
  const pave = (wide, what) => what === 'street' && wide < 2.2 ? 1 : PAVE[what] || 0.62
  const beside = (line, s, off) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = line[i]; const [c, d] = line[i + 1]; const l = hypot(c - a, d - b); if (s <= l || i + 2 === line.length) { const [u, v] = [(c - a) / l, (d - b) / l]; return [a + u * s - v * off, b + v * s + u * off, Math.atan2(v * off, -u * off)] } s -= l } }
  const long = (line) => line.slice(1).reduce((n, p, i) => n + hypot(p[0] - line[i][0], p[1] - line[i][1]), 0)
  const list = (q) => !q ? [] : Array.isArray(q[0]) ? q : [q]; const box = (name, p) => { const s = p[3] || 1; const [w, back, front] = SIZE[name]; return [p[0], p[1], p[2] || 0, w * s, back * s, front * s] }
  const round1 = (box) => { const c = Town.corners(box, 0).map(([p, , q]) => [box[0] + p, box[1] + q]); return c.concat(c.map((p, i) => [(p[0] + c[(i + 1) % 4][0]) / 2, (p[1] + c[(i + 1) % 4][1]) / 2])) }
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const laid = node ? process.env.LAID !== 'no' && require('./laid').tokyo : window.Laid && window.Laid.tokyo
  Map.WARDS.forEach((w, i) => {
    const t = WARDS[w.key]; const had = laid && laid[w.key]; const where = (p, name) => [p[0], p[1], p[2] || 0, (p[3] || 1) * (GROW[name] || 1.5)]
    if (!had) for (const name in t.places) { const q = t.places[name]; t.places[name] = Array.isArray(q[0]) ? q.map((p) => where(p, name)) : where(q, name) }
    t.avenue = null; const own = Map.avenue.map((v) => local(i, v)).filter(([x, z]) => hypot(x, z) < E + 4); if (own.length > 8) t.avenue = own.filter((_, k) => k % 4 === 0 || k === own.length - 1)
    t.rings = Map.rings.map((v) => local(i, v)).filter(([x, z]) => hypot(x, z) < 26)
    const lines = [...t.streets, ...(t.avenue ? [[t.avenue, 2.9, 'street', 'avenue']] : [])]
    const over = w.sides.map((q) => { const n = Map.WARDS[q.to].y; const l = hypot(...w.y.map((v, k) => v - n[k])); return w.y.map((v, k) => (v - n[k]) / l) })
    const ground = (x, z) => { const v = Map.way(i, x, z); return over.every((n) => Math.asin(dot3(v, n)) * (Map.R + 1) > 0.12) && Math.abs(Map.rail.near(v)[1]) > 1.9 } // on its own ground, clear of the rails
    const clear = (x, z, more) => t.squares.every(([, a, b, u, v]) => hypot((x - a) / (u + more), (z - b) / (v + more)) > 1) && t.rings.every(([a, b]) => hypot(x - a, z - b) > 4.3 + more)
    const all = Object.entries(t.places).flatMap(([name, q]) => list(q).map((p) => box(name, p))); all.push([0, E - 4.06, 0, 4.1, 1.6, 2.7]); if (t.shelter) all.push([...t.shelter, 2, 1, 1.4])
    t.ground = ground; t.clear = clear; if (had) { [t.places, t.people] = had; return } // worked out before (../laid.js)
    for (const [name, street, side, from] of t.row || []) { // into the row of its street
      const size = GROW[name] || 1.5; let put = null
      for (const road of street.split(' ').map((id) => lines.find((q) => q[3] === id) || lines.find((q) => q[3] === 'avenue')).filter(Boolean)) for (const s of side ? [side] : [1, -1]) for (let n = 0; n < 2 && !put; n++) for (let [line, wide, what] = road, deep = wide + pave(wide, what) + SIZE[name][2] * size, k = n ? 0.5 : from + SIZE[name][0] * size; k < long(line) && !put; k += 0.2) {
        const [x, z, a] = beside(line, k, s * deep); const b = box(name, [x, z, a, size]); const c = round1(b)
        if (c.every(([p, q]) => ground(p, q) && clear(p, q, 0.1) && lines.every(([l, half, , id]) => Town.away(p, q, l)[0] > half + (id === road[3] ? 0.2 : 0.55))) && !all.some((q) => Town.touch(b, q, 0.05, Map.R))) { put = [x, z, a, size]; all.push(b) }
      }
      if (!put) throw new Error(`no room for ${name} in ${w.key}`)
      t.places[name] = t.places[name] ? [...list(t.places[name]), put] : put
    }
    const stand = []; t.people = t.people.map(([who, x, z]) => { // on the pavement, or by the side of a lane
      let best = null; for (const [l, wide, what] of lines) for (const s of [-1, 1]) for (let k = 0.6; k < long(l) - 0.6; k += 0.4) { const off = what === 'street' ? wide + 0.75 : wide - 0.35; const [a, b] = beside(l, k, s * off); const far = hypot(a - x, b - z); if ((best && far >= best[0]) || stand.some(([p, q]) => hypot(p - a, q - b) < 1.7) || !ground(a, b) || !lines.every(([m, half, kind]) => m === l || Town.away(a, b, m)[0] > half + (kind === 'street' ? 0.3 : -0.8)) || all.some((q) => Town.touch([a, b, 0, 0.45, 0.45, 0.45], q, 0.1, Map.R)) || t.squares.some(([kind, p, q, u, v]) => kind === 'water' && hypot((a - p) / (u + 0.5), (b - q) / (v + 0.5)) < 1)) continue; best = [far, a, b] }
      stand.push([best[1], best[2]]); return [who, best[1], best[2]]
    })
  })
  // who sits on the three blankets in the park, and who serves in a shop: [who, x, z] in the measure of the place
  const PICNIC = [[['dango', -0.62, -0.3], ['granny', 0.62, -0.2]], [['bento', -0.7, -0.2], ['party', 0.7, 0.1]], [['toddler', 0, 0.1]]]
  const STAFF = { sushi: ['chef', -0.3, -0.05], cafe: ['maid', 1.1, 2.3] }
  const S = { WARDS, SIZE, SHOPS, PICNIC, STAFF, E, pave, beside, long }
  S.local = local; S.AVENUE = 2.9
  Map.WARDS.forEach((w, i) => {
    const t = WARDS[w.key]; t.places = t.places || {}
    // the rails round it, on the same sheet: pieces that follow one another
    t.rails = []; let run = null; const n = Math.round(Map.rail.LONG / 2); for (let k = 0; k <= n; k++) { const p = local(i, Map.rail.at(k * Map.rail.LONG / n).v); if (hypot(p[0], p[1]) < S.E + 5.6) { if (!run) t.rails.push(run = []); run.push(p) } else run = null }
  })
  S.each = (key) => Object.entries(WARDS[key].places).flatMap(([name, q]) => list(q).map((p, i) => ({ name, i, p }))) // everything of a ward
  const where = {}; for (const key in WARDS) for (const name in WARDS[key].places) where[name] = where[name] || key
  S.at = (name, i = 0, key = where[name]) => Map.put(Map.no[key], list(WARDS[key].places[name])[i]) // on the planet's map
  S.all = (name) => Object.keys(WARDS).flatMap((key) => list(WARDS[key].places[name]).map((p, i) => S.at(name, i, key))) // every one of that name
  // what one is at in one of the houses of tokyo_inside.js, with where that is: '坐在窗边看街景' → '坐在浅草的拉面馆窗边看街景'
  const NAME = { sky: '涩谷 SHIBUYA SKY 的', toranomon: '虎之门之丘的', museum: '六本木美术馆的', drum: '涩谷 104 的', studio: '台场电视台的', konbini: '便利店', ramen: '拉面馆', arcade: '游戏厅', manga: '漫画店', cats: '猫咖', records: '唱片店', karaoke: '卡拉OK', clothes: '古着店', bakery: '面包店', footbath: '足汤', sunshine: '池袋水族馆的', sumo: '两国国技馆的', capital: '东京站的', tower: '东京塔的' }; for (const name in Rooms) NAME[name] = Rooms[name].label
  S.ward = (key) => Map.WARDS[Map.no[key]].name
  S.told = (name, key, does) => { const label = NAME[name]; const where = SHOPS.includes(name) ? Map.WARDS[Map.no[key]].name + '的' + (does.includes(label.slice(0, 2)) ? '' : label) : label; return does.includes('SHIBUYA') ? does : does.replace(/在(池袋的)?/, '在' + where) }
  S.houses = () => Object.keys(Inside).flatMap((name) => Object.keys(WARDS).flatMap((key) => list(WARDS[key].places[name]).map((p, i) => ({ name, key, place: S.at(name, i, key), ...Inside[name] }))))
  S.spot = (key, x, z, a = 0) => Map.put(Map.no[key], [x, z, a])
  S.station = (i) => { const s = Map.WARDS[i]; const p = Map.rail.at(s.s, s.side * 4.06); return [p.x, p.z, p.yaw + (s.side > 0 ? PI : 0)] } // the building, looking at the rails
  Map.CAT = [X - 1.5, -0.6]; Map.SIGN = [X - 3.4, -0.3] // where the tabby bus stops in Asakusa, and its sign
  return S
})()
if (typeof module !== 'undefined') module.exports = Sites; else window.Sites = Sites
