// Where things stand that one can sit in, use or ride, as [x, z, turned] from the middle of their planet: for the scenery
// (tokyo_sites.js, bikini_city.js, bamboo_shops.js, bamboo_town.js) as well as for the world (seats.js, uses.js).
'use strict'
const Spots = (() => {
  const { PI } = Math; const H = PI / 2
  const tokyo = {}; { const S = typeof module !== 'undefined' ? require('./tokyo_sites') : window.Sites; for (const key in S.WARDS) for (const name in S.WARDS[key].places) if (!tokyo[name]) tokyo[name] = S.at(name) } // the wards' places by name, the first of several
  const bamboo = { bao: [4.05, 0.05, -H], sugar: [-3.35, 0.2, H], hall: [15.7, -7.75, -1.4], tea: [4.1, -4.3, -H] }
  const prince = { throne: [0, 30.4, 0.5] } // right on the other side of the small prince's planet
  // the city of Bikini Bottom (bikini_city.js), counted from the point furthest from the pineapple, a along the street: name → [[a, b, turned], ...]
  const city = {
    // looking to the street from the north side (b larger)
    cinema: [[-7.4, 6.6, PI]], goober: [[7.6, 5.9, PI]], hotel: [[14.2, 5.4, PI]],
    // from the south side
    mart: [[-4, -3.6, 0]], spitoon: [[3.7, -1.3, 0]], tailor: [[9.4, -3.6, 0]], store: [[-10.4, -1.9, 0]], glove: [[-16.6, -2.4, 0.3]],
    // the square before the town hall
    statue: [[0, 4.5, PI]],
    // high ones behind
    tins: [[-6.4, -9.2, 0.2], [13.6, -9.2, -0.4], [6.4, 11.8, PI]], pipes: [[0.4, -8.6, 0], [-13.4, 13.2, 2.6], [12.6, 11.6, PI]], barrel: [[6.8, -9.4, 0], [-6.6, 13, PI], [18.8, -3.4, -0.5]]
  }
  const fair = { council: [[0, 9.4, PI]], school: [[-15, 7.6, PI]], wheel: [[-20.5, -8.6, 0.6]], carousel: [[-12.6, -9, 0.3]] }
  return { city, fair, prince, tokyo, bamboo }
})()
if (typeof module !== 'undefined') module.exports = Spots; else window.Spots = Spots
