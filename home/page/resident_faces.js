// The residents on the map (globe.js): each a small comic panel in a colour of its own, the head much too big for it and out over its edge,
// a corner of the panel pointing at the very place. Drawn after what they look like. of(id): the panel; head(id): the head alone, for the small globe.
'use strict'
window.ResidentFaces = (() => {
  const INK = '#1d1b2a'; const CROWN = 'M16 56C13 26 31 11 50 11S87 26 84 56'; const HEAD = 'M20 46C19 63 28 73 40 78.500Q50 82.500 60 78.500C72 73 81 63 80 46Q78 26 50 26T20 46Z'
  const p = (d, fill, w = 2.4) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
  const line = (d, w = 1.4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`; const flat = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
  const bow = (x, y, k, c, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${p('M0 0C-5-9-13-9-13-6S-13 7-12 7-4 4 0 0ZM0 0C5-9 13-9 13-6S13 7 12 7 4 4 0 0Z', c, 2 / k)}${line('M-9-1L-4 0M9-1L4 0', 1.200 / k)}<rect x="-3" y="-3.500" width="6" height="7" rx="2" fill="${c}" stroke="${INK}" stroke-width="${1.800 / k}"/></g>`
  // an eye, seen from its own outer side: s -1 left, 1 right
  const eye = (s, id, soft) => `<g transform="translate(${50 + s * 15.500} 60) scale(${s} 1)"><ellipse rx="6.600" ry="8.600" fill="${INK}"/><ellipse cy=".8" rx="5.300" ry="7" fill="url(#rf-${id}-e)"/><ellipse cy="-.5" rx="2.300" ry="3.200" fill="${INK}"/><path d="M-8-5.500C-5-11.500 5-11.500 8.500-4L11${soft ? '-1.500' : '-5.500'}Q10.500 0 7.500-.5C5-6.500-4-7.500-8-5.500Z" fill="${INK}"/></g><ellipse cx="${47.500 + s * 15.500}" cy="56" rx="2.500" ry="3" fill="#fff"/><circle cx="${53 + s * 15.500}" cy="64.500" r="1.400" fill="#fff"/>`
  const MOUTH = { smile: line('M46 72.500Q50 76 54 72.500', 1.800), calm: line('M47.500 73.500Q50 72.800 52.500 73.500', 1.800), open: p('M44.500 71Q50 72.500 55.500 71Q55 78 50 78T44.500 71Z', '#c8453f', 1.700) + flat('M47 76.300Q50 74.300 53 76.300Q50 78.500 47 76.300Z', '#ff9d92'), cat: line('M44.500 72Q47.500 75.500 50 72.300Q52.500 75.500 55.500 72', 1.800) }
  const SAILOR = (c, tie) => p('M38 82L50 92L62 82L69 88L56 99H44L31 88Z', c, 1.800) + bow(50, 93, 0.5, tie)
  // mine: the panel; hair: from the crown down to the tips; back: behind the face; front: from the right end of the crown back to the left one; on: over all of it
  const WHO = {
    maya: { mine: '#ffc83a', hair: ['#2d2356', '#6a52b8'], skin: '#c48f6d', shade: '#96603f', eyes: ['#a3610a', '#ffd84a'], mouth: 'calm', wear: '#2b2837', collar: line('M42 85L50 93L58 85', 2.200, '#e8485c'),
      back: ['M20 34C4 30-3 48 1 64C2 74-2 80 2 88C12 84 19 72 19 58Z', 'M80 34C96 30 103 48 99 64C98 74 102 80 98 88C88 84 81 72 81 58Z', 'M27 20C17 14 13 6 14-1C22 1 32 6 36 14ZM73 20C83 14 87 6 86-1C78 1 68 6 64 14Z'], dark: [2],
      front: 'Q83 66 77 71Q78 60 75 50Q70 45 68 35Q66 47 57 52Q59 43 56 35Q52 47 42 52Q45 43 42 35Q39 46 28 51Q25 56 24 62Q23 67 24 71Q17 66 16 56Z',
      on: line('M22 57Q21 40 30 27', 3.400, '#45c3ea') + line('M27 30l9 5M36 28l-9 9', 2.800, '#f04c62') + line('M64 28l9 9M73 30l-9 5', 2.800, '#5b8cf0') + flat('M71 67l1.500 3 3.300.4-2.400 2.300.6 3.300-3-1.600-3 1.600.6-3.300-2.400-2.300 3.300-.4Z', '#ff5f97', `stroke="${INK}" stroke-width=".9"`) },
    shibu: { mine: '#ff5b45', hair: ['#1f1e2b', '#474660'], skin: '#ffe6d4', shade: '#eeb39d', eyes: ['#7d1f16', '#f7694a'], mouth: 'open', wear: '#f7f4ee', collar: bow(50, 90, 0.72, '#e23b32'),
      back: ['M16 46C10 62 8 74 15 83Q26 85 31 76H69Q74 85 85 83C92 74 90 62 84 46Z'],
      front: 'Q86 68 80 78Q74 74 76 54Q74 46 71 41Q69 49 63 52Q63 45 60 39Q56 49 48 52Q49 44 46 38Q41 49 33 52Q34 45 31 40Q26 45 24 54Q26 74 20 78Q14 68 16 56Z',
      on: p('M63 26l14 7-2.500 5-14-7Z', '#ff4a38', 1.700) + p('M69 37.500l12 5.500-2.200 4.600-12-5.500Z', '#ff4a38', 1.700) },
    victoria: { mine: '#55bdf0', hair: ['#ffe58a', '#ff9fb4'], skin: '#ffeadf', shade: '#f3b8a8', eyes: ['#1d4fa0', '#7fd0ff'], mouth: 'smile', wear: '#ffb3cb', collar: p('M40 83Q50 95 60 83L64 90Q50 101 36 90Z', '#fff', 1.700),
      back: ['M66 17C84-2 104 14 99 38C97 50 106 58 97 74C90 72 92 62 86 56C78 44 78 28 70 24Z', 'M16 46C12 62 12 76 7 86Q22 90 29 76H71Q78 90 91 86C86 76 88 62 84 46Z'],
      front: 'Q87 70 81 80Q76 72 77 56Q74 46 66 36Q62 46 53 51Q56 42 53 33Q42 47 28 50Q24 56 23 62Q24 72 19 80Q13 70 16 56Z', on: bow(74, 20, 0.95, '#25a86d', 32) },
    vivi: { mine: '#6fcf8a', hair: ['#6b3b24', '#a8653c'], skin: '#ffe6d4', shade: '#eeb39d', eyes: ['#0f5f5a', '#5fe0cc'], mouth: 'cat', wear: '#f6efd8', collar: p('M39 83L50 91L61 83L63 89L50 98L37 89Z', '#3f9a62', 1.700),
      back: ['M49 13C44 0 30-3 28 5C35 3 43 6 49 13ZM50 13C51-3 66-9 71 1C62-1 54 4 50 13Z', 'M18 52C2 46-6 62 1 73C7 82 20 79 22 68ZM82 52C98 46 106 62 99 73C93 82 80 79 78 68Z', 'M16 48C13 62 16 74 24 78H76C84 74 87 62 84 48Z'],
      front: 'Q83 65 78 69Q79 58 74 47Q71 50 66 51Q68 45 65 40Q59 51 49 52Q52 45 49 40Q42 51 32 51Q34 46 32 41Q24 48 22 69Q17 65 16 56Z', on: line('M3 64Q8 56 15 60Q18 66 12 69M97 64Q92 56 85 60Q82 66 88 69', 1.500) },
    chiffon: { mine: '#ff9fc4', hair: ['#ffecb8', '#ffa9a4'], skin: '#ffeae0', shade: '#f5b9b0', eyes: ['#8c1b5c', '#ff7ab8'], mouth: 'cat', wear: '#fff', collar: SAILOR('#ff9ab5', '#e63c5c'),
      back: ['M21 34C15 20 13 8 17-2C28 1 38 8 43 15ZM79 34C85 20 87 8 83-2C72 1 62 8 57 15Z', 'M19 62C5 62-4 74 1 90C7 96 15 94 16 88C22 82 24 74 24 66ZM81 62C95 62 104 74 99 90C93 96 85 94 84 88C78 82 76 74 76 66Z', 'M16 46C13 62 15 72 22 78H78C85 72 87 62 84 46Z'],
      front: 'Q84 66 78 72Q79 60 75 50Q71 45 69 38Q65 49 57 51Q58 44 55 37Q49 48 40 51Q42 44 40 37Q35 47 27 51Q22 60 22 72Q16 66 16 56Z',
      on: flat('M22 20C20 12 20 6 21 3C27 6 32 9 35 13Q27 15 22 20ZM78 20C80 12 80 6 79 3C73 6 68 9 65 13Q73 15 78 20Z', '#ff8fa6') + bow(17, 66, 0.55, '#e63c5c', 18) + bow(83, 66, 0.55, '#e63c5c', -18) + p('M63 34C65 24 76 20 86 24Q85 28 81 29Q83 32 77 33Q78 37 71 37Q66 38 63 34Z', '#fff', 1.700) + line('M69 32Q73 28 80 27', 1.100, '#8fa3c4') },
    eku: { mine: '#b79af0', hair: ['#3f2720', '#94624a'], skin: '#ffe9dc', shade: '#efb7a4', eyes: ['#7a3410', '#f5a65a'], mouth: 'smile', wear: '#f7f0e4', collar: p('M41 80H59L61 90Q50 95 39 90Z', '#2b2430', 1.700) + p('M39 88L50 104L30 108ZM61 88L50 104L70 108Z', '#cbb8a4', 1.500),
      back: ['M22 32C15 20 13 8 17-1C28 1 38 8 43 15ZM78 32C85 20 87 8 83-1C72 1 62 8 57 15Z', 'M80 30C95 24 106 38 102 56C100 66 96 72 91 76C92 64 87 56 79 50Z', 'M16 44C10 66 10 86 3 106Q20 110 29 80H71Q80 110 97 106C90 86 90 66 84 44Z'],
      front: 'Q85 68 79 77Q80 62 76 50Q70 47 66 38Q63 49 54 53Q57 45 54 36Q48 47 37 52Q41 44 39 37Q33 46 25 51Q21 62 21 77Q15 68 16 56Z',
      on: flat('M23 20C20 12 20 6 21 3C27 6 32 9 35 13Q27 15 23 20ZM77 20C80 12 80 6 79 3C73 6 68 9 65 13Q73 15 77 20Z', '#f3d2c4') + line('M19 38C24 18 40 13.500 50 13.500S76 18 81 38', 6.400) + line('M19.500 37C25 19 40 14 50 14S75 19 80.500 37', 3.600, '#7a4a34') + line('M31 20l3 4M42 14.500l1 4.500M58 14.500l-1 4.500M69 20l-3 4', 1.300) + bow(22, 40, 0.62, '#2b2430', -24) + bow(84, 31, 0.5, '#c9a06a', 28) + line('M50 11C46 3 52-4 60-3C55 1 54 6 55 11', 2.600) },
    shino: { mine: '#5b7df0', hair: ['#191a2c', '#3c4270'], skin: '#ffe9dc', shade: '#efb7a4', eyes: ['#8a4a08', '#ffc24d'], mouth: 'calm', wear: '#eef2fb', collar: bow(50, 90, 0.72, '#3f7ee8'),
      back: ['M16 46C11 66 10 84 9 104H91C90 84 89 66 84 46Z'],
      front: 'Q85 72 83 86H75Q77 68 75 52L70 50.500Q69 44 68.500 40Q67.500 47 67 51.500Q59 53 51 53Q50 46 49.500 41Q48.500 48 48 53Q40 53 32 51.500Q31.500 45 31 40Q30 46 29.500 51L25 52Q23 68 25 86H17Q15 72 16 56Z', on: line('M23 33l13 9M35 31l-11 13', 4.600, INK) + line('M23 33l13 9M35 31l-11 13', 2.600, '#4fa4ff') },
    a: { mine: '#f2a65e', hair: ['#4a2a28', '#c0604a'], skin: '#ffe6d6', shade: '#eeb39d', eyes: ['#4e2413', '#c98052'], mouth: 'smile', wear: '#f7ecd6', collar: p('M41 83L50 93L59 83', '#fff', 1.700) + bow(50, 93, 0.5, '#33508f'),
      back: ['M16 46C10 58 13 66 7 74C5 82 0 84-1 86Q10 93 20 88Q28 86 31 76H69Q72 86 80 88Q90 93 101 86C100 84 95 82 93 74C87 66 90 58 84 46Z'],
      front: 'Q88 68 82 77Q77 70 77 57Q75 47 65 38Q63 47 55 51Q57 42 52 33Q46 47 30 51Q34 45 34 39Q24 46 23 58Q24 70 18 77Q12 68 16 56Z', on: bow(76, 34, 0.72, '#3b5fa8', 38) }
  }
  const NEW = { mine: '#a9b8cc', hair: ['#5d6d86', '#93a5c0'], skin: '#ffe6d4', shade: '#eeb39d', eyes: ['#33425c', '#8fb0dd'], mouth: 'smile', wear: '#eef2fb', collar: '', back: ['M16 46C13 62 16 74 24 78H76C84 74 87 62 84 46Z'], front: 'Q83 65 78 69Q78 56 72 44Q50 54 28 44Q22 56 22 69Q17 65 16 56Z', on: '' }
  const PANEL = 'M7 33L94 25L91 92L60 95L50 112L43 97L10 100Z'; const INSIDE = 'M-30-30H130V89.600L91 92L10 100L-30 104Z'
  const draw = (id) => {
    const w = WHO[id] || NEW; const hair = `url(#rf-${id}-h)`; const front = CROWN + w.front; const all = [...w.back, HEAD, front]
    const defs = `<defs><linearGradient id="rf-${id}-h" gradientUnits="userSpaceOnUse" x1="50" y1="22" x2="50" y2="88"><stop offset=".25" stop-color="${w.hair[0]}"/><stop offset="1" stop-color="${w.hair[1]}"/></linearGradient><linearGradient id="rf-${id}-e" x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stop-color="${w.eyes[0]}"/><stop offset=".95" stop-color="${w.eyes[1]}"/></linearGradient><clipPath id="rf-${id}-f"><path d="${HEAD}"/></clipPath><clipPath id="rf-${id}-c"><path d="${front}"/></clipPath><clipPath id="rf-${id}-p"><path d="${INSIDE}"/></clipPath><clipPath id="rf-${id}-q"><path d="${PANEL}"/></clipPath></defs>`
    const edge = `<g fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round">${all.map((d) => `<path d="${d}"/>`).join('')}</g>`
    const face = p(HEAD, w.skin) + `<g clip-path="url(#rf-${id}-f)"><path d="${front}" fill="${w.shade}" transform="translate(0 4.500)"/></g>` + [-1, 1].map((s) => `<ellipse cx="${50 + s * 23}" cy="70" rx="5.500" ry="3.200" fill="#ff7f7a" opacity=".45"/>` + line([-3, 0, 3].map((x) => `M${50 + s * 23 + x + 1} 68.500l-2 3.200`).join(''), 1.100, '#e0525a')).join('') + eye(-1, id, w.mouth !== 'calm') + eye(1, id, w.mouth !== 'calm') + MOUTH[w.mouth]
    const shine = `<g clip-path="url(#rf-${id}-c)">${flat('M20 37L25 27L28 31L34 22L37 27L44 19.500L47 24.500L54 19L57 24L64 21L62 27L55 27.500L52 31L46 28.500L42 33.500L37 31.500L33 37L29 35.500L24 42Z', '#fff', 'opacity=".5"')}${flat('M84 58Q86 34 66 18Q78 36 76 52Z', INK, 'opacity=".16"')}</g>`
    const head = w.back.map((d, k) => p(d, (w.dark || []).includes(k) ? '#1d1b2a' : hair)).join('') + '@' + face + p(front, hair) + shine + w.on
    const body = p('M27 108C27 90 38 82 50 82S73 90 73 108Z', w.wear) + p('M44 76H56V84Q50 88 44 84Z', w.skin, 1.600) + w.collar
    const dots = Array.from({ length: 60 }, (_, k) => { const row = Math.floor(k / 10); return `<circle cx="${6 + (k % 10) * 9.500 + (row % 2) * 4.750}" cy="${100 - row * 8}" r="${(3.500 - row * 0.550).toFixed(2)}"/>` }).join('')
    const panel = `<path d="${PANEL}" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/><path d="${PANEL}" fill="${w.mine}"/><g clip-path="url(#rf-${id}-q)" fill="#fff" opacity=".42">${dots}</g>${p(PANEL, 'none', 3.200)}`
    return { panel: `<svg viewBox="-12 -12 124 130">${defs}${panel}<g clip-path="url(#rf-${id}-p)">${edge}${head.replace('@', body)}</g>${line('M10 100L43 97M60 95L91 92', 3.200)}</svg>`, head: `<svg viewBox="-12 -12 124 112">${defs}${edge}${head.replace('@', '')}</svg>`.replace(/rf-/g, 'rh-') } // names of its own: what is hidden lends no colours
  }
  const kept = {}; const get = (id) => kept[id] = kept[id] || draw(id)
  return { of: (id) => get(id).panel, head: (id) => get(id).head, KNOWN: Object.keys(WHO) }
})()
