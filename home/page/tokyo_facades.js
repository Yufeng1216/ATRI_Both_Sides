// Which house of Tokyo's twelve wards wears what: the coat of an old one (tokyo_tone.js), or the square house that stands on its ground
// floor (tokyo_uppers.js) and the real one it is modelled on. Cold tones are the rule; about one in five keeps a colour of its own:
// dwellings of wood, brick and plaster, and what architects built in the busy wards. The rich wards are cold down to the street.
/* global Tone, Uppers */
'use strict'
const Facades = (() => {
  const FOOT = { ginza: 0.8, roppongi: 0.8, odaiba: 0.4 } // how cold the street is; nothing: as colourful as ever
  const keep = (k, wall, more) => ({ k, wall, ...more }) // the old house in a coat
  const on = (kind, n, wall, trim, more) => ({ k: 0.9, spec: { kind, n, wall, trim, ...more }, ...more }) // another one on its ground floor
  const cap = (k, top, o) => ({ k, wall: o.wall, cut: top, upper: Uppers.cap(top, o) }) // the old house, with a plain roof in place of what stood there
  const F = {}
  F.STYLE = {
    ginza: [
      keep(0.9, 0xd9dcdc), // stone shop front of the twenties
      on('lattice', 6, 0xb9c1c8, 0xe1e5e7), // the pierced silver skin in Matsuya-dori
      keep(0.9, 0xd0d3d2), // Wako
      on('block', 7, 0xdce6e7, 0xaebbc4), // the lantern of glass blocks on Harumi-dori
      keep(0.92, 0xc8cdd0), // Kojunsha
      on('fins', 6, 0x929fa9, 0xd1d7da), // Mitsukoshi's new wing
      on('glass', 7, 0xd6dce0, 0x9a968c, { green: true }) // Ginza Six
    ],
    harajuku: [
      keep(0.85), // the white trees of concrete in Omotesando
      on('cubes', 3, 0xaeb5bc, 0x69747f), // flats in Jingumae
      keep(0.9), // the glass net of Aoyama
      on('block', 4, 0xebe8e6, 0xb9bec4), // milk glass
      on('balcony', 3, 0xb9b1a3, 0x655e56, { green: true }), // the old Dojunkai flats
      on('ribbon', 3, 0xe0e4e8, 0x9eabb8), // Takeshita-dori
      on('lattice', 5, 0x909da7, 0xced4d8, { green: true }) // Harakado
    ],
    odaiba: [
      on('ribbon', 3, 0xe1e6e8, 0x9cafb9), on('balcony', 5, 0xa6b2bc, 0xe1e6e8), // along the seaside park
      cap(0.75, (v) => 2.82 + [11, 12, 10][v % 3] * 0.76, { w: 3.2, z1: 1 }), // the hotel on the bay
      on('cubes', 3, 0x929fa9, 0x536171),
      cap(0.45, (v) => 2.72 + (v % 3 === 2 ? 4 : 5) * 1.5, { z1: 0.5, wall: undefined, trim: 0xe8e4da }), // a hotel the colour of sand
      on('glass', 7, 0x8496a6, 0xbac6cf), // the trade centre
      on('fins', 4, 0xd9e1e5, 0xafbdc5) // the mall by the beach
    ],
    roppongi: [
      keep(0.75), // Keyakizaka
      on('lattice', 5, 0x59646f, 0xa3adb5), // dark titanium, light through small holes
      on('cubes', 4, 0xb8bec2, 0x747f87, { green: true }), // concrete in Moto-Azabu
      keep(0.85), // a slim office tower
      on('glass', 5, 0xe0e0dc, 0xb7a98f, { green: true }), // serviced flats in pale stone, all windows
      keep(0.9, 0xa3adb5), // the hotel in Midtown
      on('fins', 5, 0x475460, 0x969fa7) // Midtown's galleria
    ],
    shinjuku: [
      on('glass', 5, 0x6d7885, 0x98a5b2), // a house of many tenants in Sanchome
      on('stairs', 5, 0xb8bfc5, 0x4c5866), // Kabukicho
      on('screen', 6, 0x364351, 0x748391), // the great screen at the east exit
      on('punched', 4, 0x947568, 0x514b4a, { bare: true }), // brick in Nichome
      on('ribbon', 6, 0xd5dbe0, 0x909eaa, { sign: true }), // east exit
      on('glass', 8, 0x515f70, 0x8493a0), // the towers of the west side
      keep(0.95, 0xd0d3d4) // a business hotel
    ],
    shibuya: [
      on('ribbon', 5, 0xdce1e5, 0xa4afba, { sign: true }), // Center-gai
      on('glass', 5, 0xb4bbc3, 0xdfe5ea), // Koen-dori
      on('screen', 6, 0x374554, 0x7c8b99), // the screen over the crossing
      on('punched', 4, 0xa28373, 0x514b4b), // brown tile in Udagawacho
      on('lattice', 6, 0xd0d6dc, 0x9ba8b4), // the pierced store
      keep(0.9, 0xc1cdd5), // glass and escalators at the station
      on('balcony', 4, 0xe1e2df, 0x636f79, { green: true }) // cafes in Jinnan
    ],
    ikebukuro: [
      on('stairs', 5, 0x858f9c, 0x3e4b5c), // the street of cinemas, west exit
      on('ribbon', 7, 0xd6dce1, 0x9ba7b1, { sign: true }), // the store at the east exit
      on('ribbon', 4, 0xa17e6c, 0x634f48), // brick in the south
      on('fins', 6, 0xa9b4c0, 0xd7dde2), // Sunshine City
      on('wood', 1, 0x62534b, 0x383c42), // an alley at the west exit
      on('screen', 5, 0x394556, 0x788695), // Sunshine-dori
      cap(0.85, (v) => 3.3 + 3 * (1.62 + v % 2 * 0.16), { w: 3.36, z0: -1.4, z1: 0.76, wall: 0xd8dedf }) // the clock
    ],
    akihabara: [
      cap(0.8, (v) => 7.3 + v % 2 * 0.5, { w: 3.38, z0: -1.4, z1: 0.86, wall: 0xbac2ca }), // parts, floor upon floor
      on('screen', 6, 0x354151, 0x78899c), // Chuo-dori
      keep(0.7), // boxes of electric shops
      on('glass', 8, 0x75899a, 0xb1c0ca), // the glass office at the station
      on('stairs', 5, 0xa28a76, 0x4b5058), // Sotokanda, brown tile
      on('ribbon', 6, 0xdce0e3, 0x939fa9, { sign: true }), // Showa-dori, white tile
      on('lattice', 7, 0x637382, 0xa4b1bc)
    ],
    asakusa: [
      keep(0.3), on('punched', 3, 0xd3d4cf, 0x737c82), on('wood', 1, 0x735647, 0x363e48), keep(0.35), // Denboin-dori, a storehouse of white plaster
      on('ribbon', 3, 0x929da6, 0xbcc5cb), // Kaminarimon-dori
      on('punched', 2, 0xc2ccc9, 0x697e7a), // a signboard house
      keep(0.3)
    ],
    ueno: [
      keep(0.6), on('ribbon', 4, 0xa1adb7, 0x60707d), // Ameyoko
      on('stairs', 5, 0xd4dade, 0x6a7886), // Okachimachi
      on('wood', 1, 0x8b6d57, 0x41474d), // Sakuragi
      on('punched', 4, 0xc5cbd0, 0x7c8995), // an inn at the station
      keep(0.6), on('glass', 5, 0xdde2e5, 0xa2b0bc) // by the museums
    ],
    beika: [
      on('wood', 1, 0xb79a7d, 0x5a5048), keep(0.75, 0xa4aeb7), // a wooden house; flats with a gallery
      on('punched', 2, 0xe0e0db, 0x929da5), keep(0.3), on('balcony', 3, 0xb9c3cb, 0x73818e), // the corner; the bath house; new flats
      on('cubes', 2, 0xd6d8d7, 0x555f69), keep(0.45)
    ],
    ryogoku: [
      on('punched', 2, 0xd5d7d5, 0x697581), // a sumo stable
      on('wood', 1, 0x886650, 0x434950), keep(0.5), on('ribbon', 4, 0x929ea9, 0xcdd3d7), // Kiyosumi-dori
      on('punched', 2, 0xd9dad6, 0x4f637a), on('wood', 1, 0x785b48, 0x373f47), keep(0.35)
    ]
  }
  // the houses that several wards share, and the things in the street
  const COMMON = { today: 0.88, both: 0.88, modern: 0.8, house: 0.8, games: 0.7, shop: 0.4, old: 0.3 }
  const PLAIN = [undefined, 0x7b8794, 0xdfe3e4, 0xa58a76, 0x9aa6b2, undefined, 0xc9ced2, 0x596573, 0xcfc8ba]; const WALLS = { today: PLAIN, both: PLAIN } // their walls: white, grey, charcoal, now and then brown tile or cream
  F.coat = (kind, ward, draw) => {
    const foot = FOOT[ward] || 0; if (WALLS[kind]) return (f, i) => Tone.wear({ k: COMMON[kind], foot, seed: i, wall: WALLS[kind][i % WALLS[kind].length] }, draw)(f, i); if (kind in COMMON) return Tone.wear({ k: COMMON[kind], foot }, draw)
    if (!/^(street\.|flat\.|lamp$|bush$|chain$|cycle$|tree$|ginkgo$|cherry$|picnic$|taxi$|lady$|light$|swan$|fox$|ticket$|rickshaw$|censer$|neon$|dog$|spider$|clock$|parasol$|nobori$|board$|stall$|sushi$|radio$|robot$|sign$)/.test(kind)) return Tone.wear({ k: 0, wide: 14, plain: /^(gate|hall|pagoda|market|shrine|lane|alley|torii|inari|zoo|skytree|swan)$/.test(kind) }, draw) // a sight keeps its colours, only its windows are lit from within
    return foot && /^(street\.|flat\.|lamp$|bush$|chain$|cycle$)/.test(kind) ? Tone.wear({ k: foot, foot, plain: true }, draw) : draw
  }
  for (const ward in F.STYLE) {
    const all = window.Blocks[ward]
    window.Blocks[ward] = all.map((draw, i) => { const { spec, cut = 2.75, ...style } = F.STYLE[ward][i]; return Tone.wear({ upper: spec && Uppers.on(spec, cut), ...style, foot: FOOT[ward] || 0, seed: i * 3, cut }, draw) })
  }
  return F
})()
window.Facades = Facades
