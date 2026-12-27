// What the planets, and the way from one to the next, sound like: a tune for the morning (up and about), one for the day and a quiet one for the evening
// each; the little prince has one, it is always night there. Each planet has its own instruments (instruments.js), scale and beat, whatever the hour. Chords bar by bar, a melody, who plays what. music.js plays.
'use strict'
const Songs = (() => {
  const NAME = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
  const note = (s) => 12 * (Number(s.slice(-1)) + 1) + NAME[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' && s.length > 2 ? -1 : 0)
  // 'e5:1 r:.5 g5:.5' → [[beat, pitch, how long]]
  const line = (text) => { let t = 0; const all = []; for (const w of text.trim().split(/\s+/)) { if (w === '|') continue; const [n, l] = w.split(':'); const long = Number(l || 1); if (n !== 'r') all.push([t, note(n), long]); t += long } all.long = t; return all }
  const chord = (text) => text.split(' ').map((bar) => bar.split('.').map(note))
  const thin = (v, beats) => { const all = v.filter(([t]) => t % beats === 0 || (beats === 4 && t % 4 === 2)).map(([t, n], i, a) => [t, n, Math.min(beats, (a[i + 1] ? a[i + 1][0] : v.long) - t)]); all.long = v.long; return all } // a melody of few words, out of a busy one

  // Ways to play a chord: (chord, bar) → [[beat, pitch, how long], …]
  const low = (n, to = 47) => { while (n > to) n -= 12; return n }
  const held = (long, from = 0, up = 0) => (c) => c.slice(from).map((n) => [0, n + up, long])
  const spread = (order, step, long, up = 0) => (c) => order.map((k, i) => [i * step, c[k % c.length] + 12 * Math.floor(k / c.length) + up, long])
  const beats = (...at) => () => at.map((b) => [b, 60, 0.1])
  const strum = (at, long = 0.4) => (c) => at.flatMap((b) => [c[1], c[2], c[1] + 12].map((n, i) => [b + i * 0.025, n, long]))
  const two = (c) => [[0, low(c[0], 48), 0.9], [2, low(c[0], 48) - 5, 0.9]]
  const waltz = (c) => [[0, low(c[0], 50), 2], [1, c[1], 0.9], [2, c[2], 0.9]]
  const every = (n, at, fn) => (c, i) => i % n === at ? fn(c, i) : []
  const OFF = beats(0.5, 1.5, 2.5, 3.5)

  // beats: in a bar; swing: how late the off-beat is; tune: verses, as long as the chords (the second is thinned out of
  // the first where there is none); lead: [who, how loud, who plays the second verse]; back: [who, how loud, how],
  // the most needed first; wet: how much of the hall; open: no thirds in the chords.
  const SONGS = {
    home: {
      // the shutters open, washing in the wind
      am: { bpm: 108, beats: 4, swing: 0.56, wet: 0.3, loud: 1.15,
        chords: 'g3.b3.d4 d3.f#3.a3 e3.g3.b3 c3.e3.g3 g3.b3.d4 d3.f#3.a3 c3.e3.g3 d3.f#3.a3 c3.e3.g3 g3.b3.d4 a2.e3.c4 d3.f#3.a3 c3.e3.g3 g3.b3.d4 d3.f#3.a3 g3.b3.d4',
        tune: ['b5:.5 d6:.5 g5:1 b5:.5 d6:.5 b5:1 | a5:.5 f#5:.5 d5:1 a5:2 | g5:.5 b5:.5 e6:1 d6:.5 b5:.5 g5:1 | e5:1 g5:.5 e5:.5 c6:2 | b5:.5 d6:.5 g5:1 b5:.5 d6:.5 g6:1 | f#6:1 d6:.5 a5:.5 d6:2 | c6:1 b5:.5 a5:.5 g5:1 e5:1 | a5:3 r:1 | e6:1 d6:.5 c6:.5 g5:2 | d6:1 b5:.5 g5:.5 d5:2 | c6:1 b5:.5 a5:.5 e5:2 | a5:1 b5:.5 a5:.5 f#5:2 | e5:.5 g5:.5 c6:1 e6:1 c6:1 | d6:1 b5:1 g5:2 | a5:1 c6:.5 a5:.5 f#5:1 a5:1 | g5:3 r:1'],
        lead: ['box', 0.42, 'whistle'], back: [['piano', 0.2, (c) => [[0, low(c[0], 50), 1], [1, c[1], 0.5], [1, c[2], 0.5], [2, low(c[0], 50) + 7, 1], [3, c[1], 0.5], [3, c[2], 0.5]]], ['uke', 0.13, strum([1.5, 3.5])], ['strings', 0.2, held(4)], ['hat', 0.14, OFF], ['wood', 0.12, beats(1, 3)]] },
      // a music box by the sea, in three
      day: { bpm: 92, beats: 3, wet: 0.5, loud: 0.93,
        chords: 'd3.f#4.a4 b2.d4.f#4 g2.b3.d4 a2.c#4.e4 d3.f#4.a4 g2.b3.d4 e3.g3.b3 a2.c#4.e4 g2.b3.d4 a2.c#4.e4 f#2.a3.c#4 b2.d4.f#4 g2.b3.d4 a2.e4.g4 d3.f#4.a4 d3.f#4.a4',
        tune: ['f#5:1 a5:1 d6:1 | b5:1.5 a5:.5 f#5:1 | b5:2 g5:1 | a5:3 | f#5:1 a5:1 d6:1 | d6:1.5 e6:.5 b5:1 | g5:1 b5:1 d6:1 | c#6:3 | d6:1.5 b5:.5 g5:1 | c#6:1.5 a5:.5 e5:1 | a5:1 f#5:1 c#5:1 | d5:2 f#5:1 | b5:1 a5:1 g5:1 | e5:1 g5:1 c#6:1 | d6:3 | r:3',
          'r:1 d6:1 a5:1 | b5:2 f#5:1 | g5:1 d5:1 b5:1 | a5:2 r:1 | r:1 f#5:1 a5:1 | b5:1 d6:1 g6:1 | g6:1 e6:1 d6:1 | e6:2 r:1 | b5:1 d6:1 b5:1 | a5:1 c#6:1 a5:1 | f#5:1 a5:1 f#5:1 | d5:1 f#5:1 b5:1 | b5:1 d6:1 e6:1 | c#6:1 a5:1 g5:1 | f#5:3 | r:3'],
        lead: ['box', 0.5], back: [['pad', 0.55, held(3)], ['piano', 0.26, waltz], ['box', 0.16, every(4, 3, (c) => [[0, c[1] + 24, 1], [0.5, c[2] + 24, 1], [1, c[1] + 36, 1]])]] },
      // the lamp by the shell bed
      pm: { bpm: 63, beats: 3, wet: 0.75, loud: 1.06,
        chords: 'd3.f#3.a3 b2.d3.f#3 g2.d3.b3 a2.e3.c#4 d3.f#3.a3 b2.d3.f#3 a2.e3.g3 d3.f#3.a3 g2.d3.b3 d3.f#3.a3 e3.g3.b3 a2.e3.c#4 g2.d3.b3 d3.f#3.a3 a2.e3.g3 d3.f#3.a3',
        tune: ['a5:2 f#5:1 | d5:3 | b4:1 d5:1 g5:1 | e5:3 | f#5:2 a5:1 | b5:2 f#5:1 | g5:1 e5:1 c#5:1 | d5:3 | b5:2 d6:1 | a5:3 | g5:1 b5:1 g5:1 | e5:3 | b5:1 a5:1 g5:1 | a5:2 f#5:1 | g5:1 e5:1 c#5:1 | d5:3'],
        lead: ['piano', 0.42, 'box'], back: [['pad', 0.36, held(3)], ['piano', 0.15, spread([0, 1, 2], 1, 2)]] }
    },
    // one small voice among the stars
    prince: { bpm: 58, beats: 4, wet: 0.95, loud: 0.59,
      chords: 'a2.e3.c4 f2.c3.a3 c3.g3.e4 g2.d3.b3 a2.e3.c4 d3.a3.f4 e3.b3.g#4 a2.e3.c4',
      tune: ['e5:1.5 a5:.5 b5:1 c6:1 | a5:3 r:1 | g5:1.5 e5:.5 c5:1 e5:1 | d5:3 r:1 | c5:1 e5:1 a5:1 c6:1 | a5:1 b5:1 f5:2 | e5:1 g#5:1 b5:2 | a5:4',
        'r:2 e6:1 c6:1 | a5:2 r:2 | r:2 g5:1 c6:1 | b5:2 r:2 | r:1 a5:1 c6:1 e6:1 | f6:1.5 e6:.5 d6:2 | b5:2 g#5:2 | a5:3 r:1'],
      lead: ['glass', 0.6, 'squeeze'], back: [['pad', 0.3, held(4)], ['box', 0.22, spread([0, 1, 2, 4, 2, 1], 0.5, 1.4)], ['box', 0.14, (c, i) => [[2.5 + (i % 3) * 0.5, c[(i + 1) % 3] + 24, 2]]]] },
    sponge: { // the islands: steel guitar, small guitar, a sailor's squeeze box
      // a lagoon wide awake
      am: { bpm: 120, beats: 4, swing: 0.62, wet: 0.22, loud: 0.62,
        chords: 'c3.e4.g4 c3.e4.a4 f2.f4.a4 g2.f4.b4 c3.e4.g4 a2.e4.a4 d3.f4.a4 g2.f4.b4 f2.f4.a4 f2.f4.a4 c3.e4.g4 a2.e4.a4 d3.f#4.a4 g2.f4.b4 c3.e4.g4 c3.e4.g4',
        tune: ['g5:.5 e5:.5 g5:1 a5:.5 g5:.5 e5:1 | c6:1 a5:1 g5:2 | f5:.5 a5:.5 c6:1 a5:1 f5:1 | g5:3 r:1 | g5:.5 e5:.5 g5:1 c6:.5 b5:.5 c6:1 | e6:1 c6:1 a5:2 | f5:1 a5:.5 g5:.5 f5:1 d5:1 | g5:3 r:1 | a5:1 c6:1 a5:.5 f5:.5 a5:1 | c6:2 a5:2 | g5:1 e5:.5 g5:.5 c6:2 | a5:2 r:2 | f#5:1 a5:1 d6:1 c6:1 | b5:1 g5:1 a5:1 b5:1 | c6:3 r:1 | r:4',
          'e6:2 d6:1 c6:1 | a5:4 | c6:2 a5:1 f5:1 | g5:4 | e5:1 g5:1 c6:2 | a5:4 | f5:1 g5:1 a5:1 f5:1 | d5:4 | a5:2 f5:2 | c6:2 a5:2 | g5:2 e5:2 | e5:1 a5:1 c6:2 | d6:2 c6:2 | b5:2 g5:2 | c6:4 | r:4'],
        lead: ['steel', 0.46, 'marimba'], back: [['bass', 0.4, two], ['uke', 0.28, strum([1, 2.5, 3])], ['marimba', 0.16, spread([0, 2, 1, 2, 3, 2, 1, 2], 0.5, 0.4, 12)], ['wood', 0.18, beats(1, 3)], ['hat', 0.25, OFF]] },
      // sailors' feet on the planks: a jig, counted in quavers
      day: { bpm: 330, beats: 6, wet: 0.22, loud: 0.62,
        chords: 'g3.b3.d4 d3.f#3.a3 c3.e3.g3 d3.f#3.a3 g3.b3.d4 c3.e3.g3 d3.f#3.a3 g3.b3.d4 g3.b3.d4 d3.f#3.a3 e3.g3.b3 d3.f#3.a3 g3.b3.d4 e3.g3.b3 d3.f#3.a3 g3.b3.d4',
        tune: ['d5:2 g5:1 b5:2 g5:1 | a5:2 f#5:1 d5:3 | e5:2 g5:1 c6:2 b5:1 | a5:5 r:1 | b5:2 g5:1 d5:2 g5:1 | e5:2 g5:1 c6:3 | b5:1 a5:1 g5:1 a5:2 f#5:1 | g5:5 r:1 | d6:2 b5:1 g5:2 b5:1 | c6:2 a5:1 f#5:3 | b5:2 g5:1 e5:2 g5:1 | a5:2 b5:1 a5:3 | d6:2 b5:1 c6:2 a5:1 | b5:2 g5:1 a5:2 e5:1 | d5:1 g5:1 b5:1 a5:2 f#5:1 | g5:5 r:1',
          'r:3 d6:3 | a5:3 f#5:3 | g5:3 e5:3 | f#5:5 r:1 | g5:3 b5:3 | c6:3 e6:3 | d6:3 c6:3 | b5:5 r:1 | g5:3 d6:3 | f#5:3 a5:3 | g5:3 b5:3 | a5:5 r:1 | b5:3 a5:3 | g5:3 e5:3 | f#5:3 a5:3 | g5:5 r:1'],
        lead: ['squeeze', 0.5, 'whistle'], back: [['bass', 0.4, (c) => [[0, low(c[0], 48), 1.6], [3, low(c[0], 48) - 5, 1.6]]], ['squeeze', 0.2, (c) => [2, 5].flatMap((b) => c.map((n) => [b, n + 12, 0.7]))], ['drum', 0.26, beats(0, 3)], ['wood', 0.2, beats(2, 5)]] },
      // lanterns of jellyfish, the tide going out
      pm: { bpm: 70, beats: 4, wet: 0.7, loud: 0.57,
        chords: 'g2.b3.d4 e3.g3.b3 c3.g3.e4 g2.b3.d4 a2.e3.c4 d3.a3.f#4 g2.b3.d4 g2.b3.d4 c3.g3.e4 b2.f#3.d4 a2.e3.c4 d3.a3.f#4 c3.g3.e4 g2.b3.d4 d3.a3.c4 g2.b3.d4',
        tune: ['b5:2 d6:1 b5:1 | g5:3 r:1 | e5:1 g5:1 c6:1.5 b5:.5 | d5:3 r:1 | c6:2 a5:1 e5:1 | f#5:1 a5:1 d6:2 | b5:3 a5:.5 g5:.5 | d5:3 r:1 | e6:2 c6:1 g5:1 | d6:2 b5:2 | c6:1 b5:1 a5:1 e5:1 | a5:3 r:1 | g5:1 c6:1 e6:2 | d6:2 b5:1 g5:1 | a5:2 f#5:2 | g5:4'],
        lead: ['steel', 0.38, 'marimba'], back: [['uke', 0.2, spread([0, 1, 2, 3, 2, 1], 0.5, 0.9, 12)], ['surf', 0.5, every(2, 0, () => [[0, 60, 7]])], ['pad', 0.26, held(4)], ['bass', 0.22, (c) => [[0, low(c[0], 48), 3]]]] }
    },
    wars: { // the desert: lute, reed flute, goblet drum, a scale with a wide step; at noon the band in the bar
      // a caravan sets out, both suns up
      am: { bpm: 100, beats: 4, wet: 0.4, loud: 1.48,
        chords: 'd3.a3.d4 d3.a3.d4 g2.d3.g3 d3.a3.d4 c3.g3.c4 g2.d3.g3 eb3.bb3.eb4 d3.a3.d4 g2.d3.g3 g2.d3.g3 c3.g3.c4 d3.a3.d4 g2.d3.g3 eb3.bb3.eb4 c3.g3.c4 d3.a3.d4',
        tune: ['d5:.5 eb5:.5 f#5:1 g5:.5 f#5:.5 eb5:1 | d5:.5 eb5:.5 d5:.5 c5:.5 d5:2 | f#5:.5 g5:.5 a5:1 bb5:.5 a5:.5 g5:1 | a5:3 r:1 | a5:.5 bb5:.5 c6:1 bb5:.5 a5:.5 g5:1 | bb5:.5 a5:.5 g5:.5 f#5:.5 g5:2 | a5:.5 g5:.5 f#5:.5 eb5:.5 f#5:1 eb5:1 | d5:3 r:1 | d6:1 c6:.5 bb5:.5 a5:1 a5:1 | bb5:.5 c6:.5 d6:.5 c6:.5 bb5:1 a5:1 | g5:.5 a5:.5 bb5:.5 a5:.5 g5:.5 f#5:.5 g5:1 | a5:3 r:1 | d6:.5 eb6:.5 d6:.5 c6:.5 bb5:.5 c6:.5 bb5:.5 a5:.5 | g5:.5 a5:.5 g5:.5 f#5:.5 eb5:1 f#5:1 | g5:.5 f#5:.5 eb5:.5 d5:.5 c5:.5 d5:.5 eb5:.5 f#5:.5 | d5:3 r:1'],
        lead: ['oud', 0.5, 'ney'], back: [['doum', 0.4, beats(0, 2)], ['tek', 0.3, beats(0.5, 1.5, 3)], ['drone', 0.3, every(2, 0, () => [[0, 38, 8]])], ['oud', 0.16, (c) => [[0, c[0], 0.4], [1.5, c[1], 0.4], [2, c[0], 0.4], [3, c[2], 0.4], [3.5, c[1], 0.4]]], ['hat', 0.2, OFF]] },
      // noon in the bar: a small band that has played this a thousand times
      day: { bpm: 168, beats: 4, swing: 0.6, wet: 0.2, loud: 0.59,
        chords: 'd3.f3.a3 d3.f3.a3 a2.c#3.g3 a2.c#3.g3 d3.f3.a3 g2.bb2.d3 a2.c#3.g3 d3.f3.a3 g2.bb2.d3 g2.bb2.d3 c3.e3.bb3 f2.a2.c3 d3.f3.a3 g2.bb2.e3 a2.c#3.g3 d3.f3.a3',
        tune: ['a5:.5 r:.5 a5:.5 g#5:.5 a5:.5 f5:.5 d5:1 | a5:.5 g#5:.5 a5:.5 bb5:.5 a5:2 | g5:.5 r:.5 g5:.5 f#5:.5 g5:.5 e5:.5 c#5:1 | g5:.5 f#5:.5 g5:.5 a5:.5 g5:2 | f5:.5 a5:.5 d6:1 c#6:.5 d6:.5 a5:1 | bb5:.5 a5:.5 g5:.5 f5:.5 e5:2 | a5:.5 g#5:.5 a5:.5 e5:.5 f5:.5 e5:.5 c#5:1 | d5:2 r:2 | d6:1 c6:.5 bb5:.5 a5:1 g5:1 | bb5:.5 a5:.5 g5:.5 a5:.5 bb5:2 | c6:1 bb5:.5 a5:.5 g5:1 f5:1 | a5:.5 g5:.5 f5:.5 g5:.5 a5:2 | f5:.5 r:.5 a5:.5 r:.5 d6:1 a5:1 | bb5:.5 g5:.5 e5:.5 g5:.5 bb5:1 a5:1 | g5:.5 e5:.5 c#5:.5 e5:.5 a5:1 a4:1 | d5:1 a4:1 d5:2'],
        lead: ['clar', 0.5, 'marimba'], back: [['bass', 0.44, two], ['uke', 0.24, strum([1, 3], 0.25)], ['wood', 0.16, beats(0, 1.5, 3)], ['snare', 0.16, beats(1, 3)], ['clar', 0.12, (c) => [[1, c[1] + 12, 0.3], [3, c[2] + 12, 0.3]]]] },
      // two suns going down
      pm: { bpm: 82, beats: 4, wet: 0.6, loud: 0.8,
        chords: 'd2.a3.d4 d2.a3.f4 eb3.g3.bb3 d2.a3.d4 g2.bb3.d4 c3.g3.eb4 a2.e3.c#4 d2.a3.d4',
        tune: ['r:1 d4:1 a4:1.5 g4:.5 | f4:3 r:1 | eb4:1 g4:1 bb4:1.5 a4:.5 | a4:3 r:1 | bb4:1.5 a4:.5 g4:1 d5:1 | c5:2 g4:1 eb4:1 | e4:1 g4:.5 e4:.5 c#4:2 | d4:4',
          'a4:3 bb4:.5 a4:.5 | d5:3 r:1 | eb5:1.5 d5:.5 bb4:2 | a4:3 r:1 | g4:1 bb4:1 d5:1.5 c5:.5 | eb5:2 c5:2 | c#5:1 bb4:.5 a4:.5 g4:1 e4:1 | d4:4'],
        lead: ['ney', 0.46, 'oud'], back: [['oud', 0.26, (c) => [[0, c[0] + 12, 0.5], [0.5, c[1], 0.4], [1.5, c[2], 0.5], [2, c[1], 0.4], [2.5, c[2], 0.4], [3.5, c[1], 0.5]]], ['doum', 0.34, beats(0, 2.5)], ['tek', 0.22, beats(1, 1.5, 3)], ['drone', 0.14, every(2, 0, () => [[0, 38, 8]])]] }
    },
    // among the stars, on the whale bus or in the bullet train: soft, nothing beats, everything has time
    space: { bpm: 66, beats: 4, wet: 0.5, loud: 0.8,
      chords: 'f3.a3.c4.e4 c3.g3.b3.e4 d3.a3.c4.f4 g3.b3.d4.e4 e3.g3.b3.d4 a2.e3.g3.c4 d3.f3.a3.c4 g2.d3.g3.b3 f3.a3.c4.e4 e3.g3.b3.d4 a2.e3.g3.c4 f3.a3.c4.g4 d3.f3.a3.c4 g3.b3.d4.g4 c3.g3.c4.e4 c3.g3.c4.e4',
      tune: ['r:1 e5:1 g5:2 | g5:1.5 e5:.5 d5:2 | c5:1 d5:1 a5:2 | g5:3 r:1 | r:1 d5:1 g5:1 b5:1 | a5:2 g5:1 e5:1 | d5:1 e5:1 a4:2 | d5:3 r:1 | r:1 c5:1 g5:2 | b5:2 g5:1 d5:1 | e5:2 a5:1 g5:1 | c5:3 r:1 | d5:1 e5:1 a5:2 | g5:2 d5:2 | e5:4 | r:4'],
      lead: ['electric', 0.4, 'vibes'], back: [['pad', 0.24, held(4)], ['electric', 0.13, spread([0, 1, 2, 3, 2, 1], 0.66, 1.4)], ['bass', 0.16, (c) => [[0, low(c[0], 48), 3.4]]], ['vibes', 0.09, every(2, 1, (c) => [[1, c[2] + 12, 1], [2, c[3] + 12, 1.6]])]] },
    kyoto: { // a koto over warm chords, five notes and no half steps between them, a stroll by the river
      day: { bpm: 92, beats: 4, swing: 0.56, wet: 0.28, loud: 0.85,
        chords: 'g3.b3.d4.f#4 e3.g3.b3.d4 c3.e3.g3.b3 d3.a3.d4.f#4 g3.b3.d4.g4 e3.g3.b3.d4 a2.e3.g3.c4 d3.a3.d4.f#4 c3.e3.g3.b3 d3.f#3.a3.d4 b2.f#3.a3.d4 e3.g3.b3.d4 c3.e3.g3.b3 a2.e3.g3.c4 d3.a3.d4.f#4 g3.b3.d4.g4',
        tune: ['b4:1 d5:.5 e5:.5 d5:2 | b4:.5 d5:.5 e5:1 g5:1 e5:1 | e5:1.5 d5:.5 b4:1 g4:1 | a4:3 r:1 | b4:1 d5:.5 e5:.5 g5:2 | g5:.5 a5:.5 b5:1 a5:1 g5:1 | e5:1.5 g5:.5 e5:1 d5:1 | d5:3 r:1 | e5:1 g5:1 b5:1.5 a5:.5 | a5:1 g5:.5 e5:.5 d5:2 | d5:1 e5:.5 d5:.5 b4:1 d5:1 | e5:3 r:1 | g5:1 e5:.5 d5:.5 e5:1 g5:1 | a5:1.5 g5:.5 e5:1 d5:1 | b4:.5 d5:.5 e5:1 d5:1 a4:1 | g4:3 r:1',
          'd5:2 b4:2 | e5:3 r:1 | g5:2 e5:2 | d5:3 r:1 | d5:1 e5:1 g5:2 | b5:2 g5:2 | a5:2 g5:1 e5:1 | d5:3 r:1 | e5:2 g5:2 | a5:3 r:1 | d5:2 b4:2 | e5:3 r:1 | e5:1 g5:1 e5:2 | c5:2 e5:2 | d5:1 e5:1 a4:2 | g4:3 r:1'],
        lead: ['koto', 0.5, 'marimba'], back: [['koto', 0.17, spread([0, 1, 2, 3, 2, 1, 2, 3], 0.5, 0.8)], ['bass', 0.26, two], ['electric', 0.12, held(3.6, 1)], ['wood', 0.09, beats(1, 3)], ['vibes', 0.12, every(4, 3, (c) => [[2, c[1] + 12, 0.6], [2.5, c[2] + 12, 0.6], [3, c[3] + 12, 1]])]] },
      // the lanterns are lit, the shops are closing
      pm: { bpm: 72, beats: 4, wet: 0.36, loud: 0.85,
        chords: 'c3.e3.g3.b3 b2.f#3.a3.d4 a2.e3.g3.c4 d3.a3.d4.f#4 g3.b3.d4.g4 e3.g3.b3.d4 a2.e3.g3.c4 d3.f#3.a3.d4 c3.e3.g3.b3 b2.g3.b3.d4 e3.g3.b3.d4 e3.g3.b3.d4 a2.e3.g3.c4 d3.f#3.a3.d4 g3.b3.d4.g4 g3.b3.d4.g4',
        tune: ['e5:2 g5:1 e5:1 | d5:3 b4:1 | e5:1.5 d5:.5 c5:1 g4:1 | a4:3 r:1 | b4:1 d5:1 g5:2 | e5:1 d5:1 b4:2 | g4:1 a4:1 c5:1 e5:1 | d5:3 r:1 | e5:2 g5:1 b5:1 | a5:2 g5:1 d5:1 | e5:2 d5:1 b4:1 | g4:3 r:1 | c5:1 e5:1 g5:2 | a5:1 g5:.5 e5:.5 d5:2 | b4:1 a4:1 g4:2 | g4:3 r:1'],
        lead: ['koto', 0.46, 'vibes'], back: [['electric', 0.17, held(3.8)], ['koto', 0.14, spread([0, 2, 1, 3], 1, 1.6)], ['bass', 0.2, (c) => [[0, low(c[0], 48), 3]]], ['vibes', 0.1, every(4, 3, (c) => [[1, c[2] + 12, 1], [2, c[3] + 12, 1.6]])]] }
    },
    tokyo: { // the festival drums and three strings in the morning, the arcade's machines by day, city pop at night
      // a festival somewhere behind the station
      am: { bpm: 126, beats: 4, wet: 0.24, loud: 0.58,
        chords: 'd3.a3.d4 g2.d3.g3 c3.g3.c4 d3.a3.d4 d3.a3.d4 c3.g3.c4 f3.c4.f4 d3.a3.d4 c3.g3.c4 g2.d3.g3 f3.c4.f4 d3.a3.d4 d3.a3.d4 a2.e3.a3 c3.g3.c4 d3.a3.d4',
        tune: ['a5:.5 c6:.5 d6:1 c6:.5 a5:.5 g5:1 | a5:.5 g5:.5 f5:.5 g5:.5 d5:2 | f5:.5 g5:.5 a5:1 g5:.5 a5:.5 c6:1 | a5:3 r:1 | d6:1 d6:.5 c6:.5 a5:.5 c6:.5 d6:1 | f6:.5 d6:.5 c6:.5 a5:.5 g5:2 | a5:.5 c6:.5 a5:.5 g5:.5 f5:.5 g5:.5 a5:1 | d5:3 r:1 | g5:1 g5:.5 a5:.5 c6:1 a5:1 | d6:.5 c6:.5 a5:.5 g5:.5 a5:2 | f5:.5 g5:.5 a5:.5 c6:.5 d6:1 f6:1 | d6:3 r:1 | a5:.5 c6:.5 d6:1 f6:.5 d6:.5 c6:1 | a5:.5 c6:.5 a5:.5 g5:.5 f5:1 g5:1 | a5:.5 g5:.5 f5:.5 d5:.5 f5:.5 g5:.5 f5:1 | d5:3 r:1'],
        lead: ['bue', 0.46, 'shamisen'], back: [['taiko', 0.42, (c, i) => (i % 2 ? [0, 0.5, 1, 2, 2.5, 3] : [0, 1.5, 2, 3]).map((b) => [b, 40, 0.4])], ['shamisen', 0.3, (c) => [[0, c[0], 0.4], [0.5, c[1], 0.4], [1.5, c[2], 0.4], [2, c[0], 0.4], [2.5, c[1], 0.4], [3.5, c[2], 0.4]]], ['kane', 0.3, () => [0, 0.5, 0.75, 1, 1.5, 1.75, 2, 2.5, 2.75, 3, 3.5].map((b) => [b, 60, 0.1])], ['bass', 0.26, two]] },
      // coins into the machine, crowds at the crossing
      day: { bpm: 128, beats: 4, wet: 0.2, loud: 0.57,
        chords: 'f3.a3.c4.e4 g3.b3.d4.f4 e3.g3.b3.d4 a3.c4.e4.g4 d3.f3.a3.c4 g3.b3.d4.f4 c3.e3.g3.b3 c3.e3.bb3.d4 f3.a3.c4.e4 g3.b3.d4.f4 e3.g#3.b3.d4 a3.c4.e4.g4 d3.f3.a3.c4 e3.g3.b3.d4 f3.a3.c4.e4 g3.b3.c4.f4',
        tune: ['r:.5 e5:.5 g5:.5 a5:1 g5:.5 e5:1 | d5:1.5 b4:.5 d5:2 | r:.5 d5:.5 e5:.5 g5:1 b5:.5 g5:1 | a5:3 r:1 | r:.5 a5:.5 c6:.5 a5:1 g5:.5 f5:1 | g5:1.5 f5:.5 d5:2 | e5:1 g5:.5 e5:.5 d5:1 b4:1 | c5:3 r:1 | r:.5 c6:.5 b5:.5 a5:1 g5:.5 a5:1 | b5:1.5 g5:.5 d5:2 | r:.5 b5:.5 g#5:.5 e5:1 g#5:.5 b5:1 | c6:3 r:1 | a5:1 f5:.5 a5:.5 c6:1 a5:1 | b5:1 g5:1 e5:2 | a5:1 g5:1 e5:1 c5:1 | d5:3 r:1',
          'c5:2 e5:2 | d5:3 r:1 | b4:2 d5:2 | c5:3 r:1 | f5:2 a5:2 | g5:3 r:1 | e5:2 g5:1 b5:1 | bb5:3 r:1 | a5:2 c6:2 | b5:3 r:1 | g#5:2 b5:2 | a5:3 r:1 | f5:1 a5:1 c6:2 | b5:2 g5:2 | a5:4 | g5:3 r:1'],
        lead: ['chip', 0.5, 'koto'], back: [['chip', 0.16, (c) => [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 2, 3].map((k, i) => [i / 4, c[k % c.length] + 12, 0.2])], ['bass', 0.4, (c) => { const n = low(c[0], 45); return [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((b, i) => [b, i % 2 ? n + 12 : n, 0.4]) }], ['kick', 0.32, beats(0, 1, 2, 3)], ['snare', 0.28, beats(1, 3)], ['koto', 0.2, every(4, 3, (c) => [0, 1, 2, 3, 4, 5].map((k) => [2.5 + k / 4, c[k % 4] + 12 * Math.floor(k / 4) + 12, 0.4]))]] },
      // under Akihabara, the third row, everybody knows the calls (tokyo_livehouse.js; its beams keep this beat)
      live: { bpm: 152, beats: 4, wet: 0.3, loud: 0.5,
        chords: 'f3.a3.c4 g3.b3.d4 e3.g3.b3 a3.c4.e4 d3.f3.a3 g3.b3.d4 c3.e3.g3 c3.e3.g3 f3.a3.c4 g3.b3.d4 e3.g3.b3 a3.c4.e4 f3.a3.c4 g3.b3.d4 c3.e3.g3 c3.e3.g3',
        tune: ['a5:.5 a5:.5 g5:.5 a5:.5 c6:1 a5:1 | b5:.5 b5:.5 a5:.5 b5:.5 d6:1 b5:1 | e6:1 d6:.5 b5:.5 g5:1 b5:1 | c6:1.5 b5:.5 a5:2 | a5:.5 f5:.5 a5:.5 c6:.5 d6:1 c6:1 | b5:.5 g5:.5 b5:.5 d6:.5 g6:1 d6:1 | e6:1.5 d6:.5 c6:1 g5:1 | c6:3 r:1 | c6:1 c6:.5 a5:.5 c6:1 f6:1 | d6:1 d6:.5 b5:.5 d6:1 g6:1 | e6:.5 g6:.5 e6:.5 d6:.5 b5:1 e6:1 | e6:1 c6:.5 a5:.5 c6:2 | a5:.5 c6:.5 f6:1 e6:.5 d6:.5 c6:1 | d6:.5 b5:.5 g5:1 b5:.5 d6:.5 g6:1 | e6:1 g6:1 e6:.5 d6:.5 c6:1 | c6:3 r:1'],
        lead: ['chip', 0.44, 'bell'], back: [['bass', 0.42, (c) => { const n = low(c[0], 45); return [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((b) => [b, n, 0.4]) }], ['kick', 0.42, beats(0, 1, 2, 3)], ['snare', 0.42, beats(1, 3)], ['hat', 0.34, OFF], ['cut', 0.26, strum([0, 0.75, 1.5, 2.5, 3.25], 0.3)], ['strings', 0.22, (c, i) => i < 8 ? [] : [[0, c[2] + 24, 1.9], [2, c[1] + 24, 1.9]]], ['cymbal', 0.3, every(8, 0, beats(0))]] },
      // under Ginza, a record from 1958 and ice in a glass (tokyo_cellarbar.js)
      bar: { bpm: 74, beats: 4, swing: 0.64, wet: 0.5, loud: 0.5,
        chords: 'g2.bb3.d4.f4 c3.bb3.e4.a4 f2.a3.c4.e4 d3.c4.f4.a4 g2.bb3.d4.f4 c3.bb3.d4.g4 a2.g3.c4.e4 d3.c4.f#4.a4 bb2.a3.d4.f4 eb3.g3.db4.f4 f2.a3.c4.e4 d3.c4.f4.a4 g2.bb3.d4.f4 c3.bb3.e4.a4 f2.a3.d4.g4 f2.a3.c4.e4',
        tune: ['r:1 d5:.5 f5:.5 a5:1.5 g5:.5 | e5:1 d5:.5 c5:.5 e5:2 | r:1 c5:.5 e5:.5 g5:1 e5:1 | f5:3 r:1 | r:.5 bb5:1 a5:.5 f5:.5 d5:1.5 | g5:1.5 e5:.5 c5:2 | r:1 e5:.5 g5:.5 b5:1 c6:1 | a5:1.5 f#5:.5 d5:2 | d6:1.5 c6:.5 a5:1 f5:1 | db6:1 bb5:.5 g5:.5 f5:2 | e5:.5 g5:.5 c6:1.5 a5:1.5 | f5:1 a5:.5 d5:2.5 | r:1 bb4:.5 d5:.5 f5:1 a5:1 | g5:1 e5:.5 d5:.5 bb4:2 | a4:1 c5:1 g5:1 e5:1 | f5:3 r:1',
          'f5:2 d5:2 | e5:3 r:1 | c5:2 a4:2 | r:2 f5:1 a5:1 | bb5:2 f5:2 | e5:2 r:2 | g5:2 c6:2 | f#5:3 r:1 | a5:2 d6:2 | db6:2 bb5:2 | c6:4 | r:2 a5:1 f5:1 | d5:2 f5:2 | e5:2 bb4:2 | d5:2 g5:2 | f5:4'],
        lead: ['sax', 0.4, 'vibes'], back: [['piano', 0.22, (c, i) => (i % 2 ? [[0.62, 0.5], [2, 1.4]] : [[0, 0.6], [1.62, 1.6]]).flatMap(([b, l]) => c.slice(1).map((n) => [b, n, l]))], ['bass', 0.44, (c, i) => { const n = low(c[0], 46); return [[0, n, 0.9], [1, n + 7, 0.9], [2, n + (i % 2 ? 10 : 12), 0.9], [3, n + (i % 4 === 3 ? 6 : 9), 0.9]] }], ['shush', 0.34, beats(0, 1, 1.62, 2, 3, 3.62)], ['hat', 0.16, beats(1, 3)]] },
      // the food hall under Ginza: a waltz for harp and glass, soft enough to hear a ribbon being tied (tokyo_foodhall.js)
      food: { bpm: 92, beats: 3, wet: 0.5, loud: 0.42,
        chords: 'c3.e3.g3.b3 a2.e3.g3.c4 d3.f3.a3.c4 g2.d3.f3.b3 e3.g3.b3.d4 a2.e3.g3.c4 d3.f#3.a3.c4 g2.d3.f3.a3 f3.a3.c4.e4 e3.g3.b3.d4 d3.f3.a3.c4 c3.e3.g3.b3 f3.a3.c4.e4 b2.d3.f3.a3 g2.d3.f3.b3 c3.e3.g3.b3',
        tune: ['g5:2 e5:1 | c6:2 b5:1 | a5:1 f5:1 a5:1 | g5:3 | b5:2 g5:1 | e6:2 d6:1 | c6:1 a5:1 f#5:1 | a5:3 | c6:2 a5:1 | b5:2 g5:1 | a5:1 g5:1 f5:1 | e5:3 | a5:2 c6:1 | d6:2 b5:1 | b5:1 a5:1 d5:1 | c5:3',
          'e5:3 | r:1 g5:1 c6:1 | f5:3 | r:1 b5:1 d6:1 | g5:3 | r:1 c6:1 e6:1 | d6:2 c6:1 | b5:3 | a5:3 | r:1 g5:1 b5:1 | f5:2 a5:1 | g5:3 | r:1 f5:1 a5:1 | f5:2 d5:1 | g5:2 f5:1 | e5:3'],
        lead: ['bell', 0.3, 'vibes'], back: [['piano', 0.2, (c) => [[0, c[0], 2.6], [1, c[2], 0.8], [1, c[3], 0.8], [2, c[1] + 12, 0.8]]], ['strings', 0.16, (c) => [[0, c[1] + 12, 2.9], [0, c[3], 2.9]]]] },
      // the last train is gone and nobody minds: city pop out of every bar, the way it was in 1980
      pm: { bpm: 108, beats: 4, wet: 0.26, loud: 0.5,
        chords: 'a2.g3.b3.c4.e4 b2.a3.d4.f#4 c3.g3.b3.e4 d3.f#3.c4.e4 a2.g3.b3.c4.e4 b2.a3.d4.f#4 e3.g3.d4.f#4 e3.g3.d4.f#4 c3.g3.b3.e4 b2.a3.d4.f#4 a2.g3.c4.e4 d3.g3.c4.e4 c3.g3.b3.d4 b2.a3.d#4.f#4 e3.g3.d4.f#4 d3.f3.c4.e4 c3.g3.b3.d4 b2.a3.d#4.f#4 e3.g3.d4.f#4 e3.g#3.d4.f#4 a2.g3.b3.e4 d3.f#3.c4.e4 g2.f#3.b3.d4 b2.a3.d#4.f#4',
        tune: ['r:.5 e5:.5 g5:.5 a5:1 b5:.5 a5:1 | g5:.5 f#5:.5 d5:1 r:.5 e5:.5 f#5:1 | g5:1.5 e5:.5 g5:.5 b5:1.5 | a5:2.5 r:.5 g5:.5 f#5:.5 | r:.5 e5:.5 a5:.5 b5:1 c6:.5 b5:1 | a5:.5 f#5:.5 d5:1 r:.5 f#5:.5 a5:1 | b5:1.5 a5:.5 g5:.5 f#5:.5 g5:1 | e5:3 r:1 | e5:1 g5:1 b5:1.5 c6:.5 | b5:1 a5:.5 f#5:1.5 d5:1 | e5:1 a5:1 c6:1.5 d6:.5 | c6:1 b5:.5 a5:2.5 | r:.5 b5:.5 d6:1 e6:1.5 d6:.5 | d#6:1 b5:.5 a5:.5 f#5:2 | r:.5 g5:.5 b5:1 d6:1.5 b5:.5 | c6:1 a5:.5 f5:.5 a5:2 | r:.5 b5:.5 d6:1 e6:1 g6:1 | f#6:1.5 d#6:.5 b5:2 | e6:.5 d6:.5 b5:1 g5:1 a5:1 | b5:1.5 g#5:.5 e5:2 | c6:1 b5:.5 a5:1 e5:.5 g5:1 | f#5:1 a5:.5 c6:1 e6:.5 d6:1 | b5:3 r:1 | r:2 d#6:.5 b5:.5 a5:.5 f#5:.5',
          'c6:.5 b5:.5 a5:1 r:.5 g5:.5 e5:1 | r:1 f#5:.5 a5:.5 d6:2 | e6:.5 d6:.5 b5:1 g5:2 | r:.5 f#5:.5 a5:.5 c6:.5 b5:.5 a5:1.5 | c6:.5 b5:.5 a5:1 r:.5 b5:.5 c6:1 | d6:1.5 b5:.5 a5:.5 f#5:1.5 | g5:.5 a5:.5 b5:.5 d6:.5 b5:2 | r:2 b5:.5 d6:.5 e6:1 | g6:1.5 e6:.5 b5:2 | f#6:1 d6:1 a5:2 | e6:1.5 c6:.5 a5:2 | g5:.5 a5:.5 c6:.5 d6:.5 e6:2 | r:1 e6:.5 d6:.5 b5:2 | r:.5 d#6:.5 f#6:.5 d#6:.5 b5:2 | r:1 d6:.5 b5:.5 g5:2 | f5:.5 a5:.5 c6:.5 e6:.5 d6:2 | r:1 e6:.5 g6:.5 e6:2 | d#6:1.5 b5:.5 f#5:2 | g5:.5 b5:.5 d6:.5 b5:.5 e6:2 | d6:1.5 b5:.5 g#5:2 | c6:1.5 e6:.5 b5:2 | a5:.5 c6:.5 e6:.5 c6:.5 a5:2 | d6:3 b5:1 | a5:1 f#5:1 d#5:1 b4:1'],
        lead: ['sax', 0.5, 'vibes'], back: [
          ['slap', 0.52, (c, i) => { const n = low(c[0], 45); return i % 4 === 3 ? [[0, n, 0.4], [0.75, n, 0.15], [1, n + 12, 0.2], [1.5, n + 7, 0.3], [2, n, 0.3], [2.5, n + 12, 0.2], [2.75, n + 7, 0.15], [3, n + 10, 0.2], [3.5, n + 12, 0.3]] : [[0, n, 0.6], [0.75, n, 0.15], [1, n + 12, 0.2], [1.5, n, 0.4], [2.5, n + 7, 0.3], [3, n + 12, 0.2], [3.5, n + 7, 0.3]] }],
          ['kick', 0.4, beats(0, 1, 2, 3)], ['snare', 0.42, beats(1, 3)], ['hat', 0.34, beats(0, 0.25, 0.75, 1, 1.25, 1.75, 2, 2.25, 2.75, 3, 3.25, 3.75)], ['shush', 0.3, OFF],
          ['cut', 0.3, (c) => [0.5, 0.75, 1.75, 2.25, 2.5, 3.25, 3.75].flatMap((b, k) => c.slice(-3).map((n, j) => [b + j * 0.006, n + 12, k % 3 === 1 ? 0.05 : 0.16]))],
          ['electric', 0.17, (c, i) => (i % 2 ? [[0.5, 0.9], [2, 1.6]] : [[0, 1.3], [1.5, 0.9], [3, 0.8]]).flatMap(([b, l]) => c.slice(1).map((n) => [b, n + 12, l]))],
          ['strings', 0.24, (c, i) => i < 8 ? [] : i < 12 ? [[0, c[3] + 12, 3.8]] : [[0, c[3] + 24, 1.9], [2, c[2] + 24, 1.9]]],
          ['brass', 0.24, (c, i) => i % 4 === 3 || i === 11 ? [2.5, 3, 3.5].flatMap((b) => c.slice(1).map((n) => [b, n + 12, 0.18])) : i >= 12 && i % 2 === 0 ? c.slice(1).map((n) => [0, n + 12, 0.3]) : []]] }
    },
    bamboo: { // bamboo flute, two-stringed fiddle, lute and long zither; five notes, open fifths
      // the training yard wakes up
      am: { bpm: 112, beats: 4, wet: 0.32, loud: 0.85, open: true,
        chords: 'd3.a3.f#4 g2.d3.b3 a2.e3.a3 d3.a3.d4 b2.f#3.d4 e3.b3.e4 a2.e3.a3 d3.a3.f#4 g2.d3.b3 d3.a3.f#4 e3.b3.e4 a2.e3.a3 g2.d3.b3 b2.f#3.d4 a2.e3.a3 d3.a3.d4',
        tune: ['d5:.5 e5:.5 f#5:.5 a5:.5 b5:1 a5:1 | b5:1 d6:.5 b5:.5 a5:1 b5:1 | a5:.5 b5:.5 a5:.5 f#5:.5 e5:2 | d5:.5 f#5:.5 a5:1 d5:1 r:1 | f#5:.5 a5:.5 b5:1 d6:1 b5:1 | e6:1 d6:.5 b5:.5 e5:2 | a5:.5 b5:.5 d6:.5 b5:.5 a5:1 e5:1 | d5:3 r:1 | d6:1 b5:.5 a5:.5 b5:2 | a5:1 f#5:.5 e5:.5 d5:2 | b5:.5 d6:.5 e6:1 d6:.5 b5:.5 e5:1 | a5:3 r:1 | b5:.5 a5:.5 b5:.5 d6:.5 g5:2 | f#5:.5 a5:.5 b5:1 d6:2 | e6:.5 d6:.5 b5:.5 a5:.5 e5:1 a5:1 | d5:3 r:1'],
        lead: ['dizi', 0.46, 'erhu'], back: [['pipa', 0.24, (c) => [[0, c[0], 0.4], [0.5, c[1], 0.2], [0.75, c[2], 0.2], [1, c[1], 0.4], [1.5, c[2], 0.4], [2, c[0], 0.4], [2.5, c[1], 0.2], [2.75, c[2], 0.2], [3, c[2] + 7, 0.4], [3.5, c[2], 0.4]]], ['drum', 0.36, (c, i) => (i % 4 === 3 ? [0, 0.5, 1, 1.5, 2, 2.25, 2.5, 2.75, 3] : [0, 1, 1.5, 2, 3]).map((b) => [b, 40, 0.4])], ['cymbal', 0.24, beats(1, 3)], ['wood', 0.2, beats(0.5, 1.5, 2.5, 3.5)], ['gong', 0.2, every(8, 0, beats(0))]] },
      // tea and noodles, somebody plays by the window
      day: { bpm: 84, beats: 4, wet: 0.42, loud: 1.78, open: true,
        chords: 'c3.g3.e4 a2.e3.c4 f2.c3.a3 g2.d3.g3 c3.g3.e4 a2.e3.c4 g2.d3.g3 c3.g3.e4 f2.c3.a3 c3.g3.e4 d3.a3.d4 g2.d3.g3 f2.c3.a3 e3.g3.c4 g2.d3.g3 c3.g3.e4',
        tune: ['e5:1 g5:.5 a5:.5 g5:1 e5:1 | c5:.5 d5:.5 e5:1 a5:2 | c6:1 a5:.5 g5:.5 a5:2 | g5:1 e5:.5 d5:.5 d5:2 | e5:.5 g5:.5 c6:1 a5:.5 g5:.5 e5:1 | a5:1 c6:.5 d6:.5 c6:2 | d6:1 c6:.5 a5:.5 g5:1 d5:1 | c5:3 r:1 | a5:1 c6:1 a5:.5 g5:.5 a5:1 | g5:2 e5:2 | d5:.5 e5:.5 g5:.5 a5:.5 d6:2 | d6:1 c6:.5 a5:.5 g5:2 | c6:1.5 a5:.5 g5:1 a5:1 | e5:1 g5:1 c6:2 | d6:.5 c6:.5 a5:.5 g5:.5 d5:2 | c5:3 r:1'],
        lead: ['guzheng', 0.46, 'erhu'], back: [['guzheng', 0.17, spread([0, 1, 2, 3, 4, 3, 2, 1], 0.5, 0.4)], ['guzheng', 0.13, every(4, 3, () => [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84].map((n, i) => [2.9 + i * 0.09, n, 0.3]))], ['pipa', 0.13, every(2, 1, (c) => [[2, c[2] + 12, 1.6]])], ['wood', 0.18, beats(0, 2, 2.5)]] },
      // mist, a temple up the hill
      pm: { bpm: 58, beats: 4, wet: 0.8, loud: 0.66, open: true,
        chords: 'g2.d3.b3 e3.b3.g4 c3.g3.e4 d3.a3.d4 g2.d3.b3 e3.b3.g4 a2.e3.c4 d3.a3.d4',
        tune: ['d5:1.5 e5:.5 g5:2 | b5:1 a5:.5 g5:.5 e5:2 | g5:1.5 a5:.5 e5:1 d5:1 | d5:3 r:1 | b4:1 d5:1 g5:1.5 a5:.5 | b5:1.5 d6:.5 b5:2 | a5:1 g5:.5 e5:.5 a5:2 | a5:1 e5:1 d5:2',
          'r:2 b5:1 d6:1 | e6:2 d6:.5 b5:.5 a5:1 | g5:3 e5:1 | a5:4 | r:1 g5:1 a5:1 b5:1 | b5:1.5 d6:.5 g5:2 | e5:1 g5:1 a5:1 e5:1 | d5:4'],
        lead: ['erhu', 0.44, 'shaku'], back: [['guzheng', 0.2, spread([0, 1, 2, 3, 4, 3, 2, 1], 0.5, 0.8)], ['gong', 0.13, every(4, 0, beats(0))], ['pad', 0.18, held(4)]] }
    }
  }
  SONGS.kyoto.am = { ...SONGS.kyoto.day, bpm: 100, lead: ['marimba', 0.5, 'koto'] }
  // The soft piece that is always there, whatever the hour, between those of the time of day (music.js): few notes, long chords, on the planet's own instruments
  const base = (planet, s) => { if (SONGS[planet].bpm) SONGS[planet + '.base'] = s; else SONGS[planet].base = s }
  base('home', { bpm: 58, beats: 3, wet: 0.8, loud: 0.8,
    chords: 'd3.f#3.a3 g2.d3.b3 b2.d3.f#3 a2.e3.c#4 g2.d3.b3 d3.f#3.a3 e3.g3.b3 a2.e3.c#4',
    tune: ['a5:2 f#5:1 | d5:3 | f#5:2 d5:1 | e5:3 | b5:2 g5:1 | a5:3 | g5:1 e5:2 | e5:3', 'r:1 d6:2 | b5:3 | r:1 f#5:2 | a5:3 | r:1 d6:2 | a5:3 | r:1 b5:2 | a5:3'],
    lead: ['box', 0.34, 'piano'], back: [['pad', 0.4, held(3)], ['piano', 0.14, spread([0, 1, 2], 1, 2.4)]] })
  base('prince', { bpm: 50, beats: 4, wet: 0.95, loud: 0.62,
    chords: 'f3.a3.c4 c3.g3.e4 d3.a3.f4 a2.e3.c4 f3.a3.c4 g3.b3.d4 c3.g3.e4 c3.g3.e4',
    tune: ['c6:2 a5:2 | g5:4 | a5:2 f5:2 | e5:4 | r:1 c6:1 e6:2 | d6:3 b5:1 | c6:4 | r:4'],
    lead: ['glass', 0.4, 'box'], back: [['pad', 0.36, held(4)], ['box', 0.12, spread([0, 2, 1, 2], 1, 2)]] })
  base('sponge', { bpm: 62, beats: 4, wet: 0.7, loud: 0.55,
    chords: 'c3.g3.e4 a2.e3.c4 f2.c3.a3 g2.d3.b3 e3.g3.b3 a2.e3.c4 d3.a3.f4 g2.d3.b3',
    tune: ['g5:2 e5:1 g5:1 | c6:3 r:1 | a5:2 c6:1 a5:1 | g5:3 r:1 | b5:2 g5:1 e5:1 | e5:3 r:1 | f5:1 a5:1 c6:2 | b5:3 r:1'],
    lead: ['steel', 0.3, 'marimba'], back: [['pad', 0.34, held(4)], ['surf', 0.42, every(2, 0, () => [[0, 60, 7]])], ['uke', 0.12, spread([0, 1, 2, 3], 1, 1.6, 12)]] })
  base('wars', { bpm: 56, beats: 4, wet: 0.7, loud: 0.85,
    chords: 'd2.a3.d4 g2.bb3.d4 c3.g3.c4 d2.a3.d4 bb2.f3.d4 g2.bb3.d4 a2.e3.a3 d2.a3.d4',
    tune: ['a4:3 g4:1 | bb4:2 a4:2 | g4:3 r:1 | a4:4 | d5:3 c5:1 | bb4:2 g4:2 | a4:4 | r:4'],
    lead: ['ney', 0.3, 'oud'], back: [['drone', 0.16, every(2, 0, () => [[0, 38, 8]])], ['oud', 0.16, spread([0, 1, 2, 1], 1, 1.6)], ['pad', 0.16, held(4)]] })
  base('kyoto', { bpm: 56, beats: 4, wet: 0.5, loud: 0.8,
    chords: 'g3.b3.d4.f#4 c3.e3.g3.b3 e3.g3.b3.d4 d3.a3.d4.f#4 c3.e3.g3.b3 b2.f#3.a3.d4 a2.e3.g3.c4 d3.a3.d4.f#4',
    tune: ['d5:2 b4:2 | e5:3 r:1 | g5:2 e5:1 d5:1 | a4:3 r:1 | e5:1 g5:1 b5:2 | a5:3 r:1 | g5:1 e5:1 d5:2 | d5:3 r:1'],
    lead: ['koto', 0.36, 'vibes'], back: [['pad', 0.24, held(4)], ['electric', 0.1, held(3.8, 1)], ['koto', 0.1, every(2, 1, spread([0, 1, 2, 3], 1, 1.8))]] })
  base('tokyo', { bpm: 60, beats: 4, wet: 0.45, loud: 0.72,
    chords: 'f3.a3.c4.e4 e3.g3.b3.d4 d3.f3.a3.c4 c3.e3.g3.b3 f3.a3.c4.e4 g3.b3.d4.e4 a2.e3.g3.c4 a2.e3.g3.c4',
    tune: ['r:1 e5:1 c5:2 | d5:3 r:1 | r:1 c5:1 a4:1 c5:1 | b4:3 r:1 | r:1 e5:1 a5:2 | g5:2 e5:2 | c5:3 r:1 | r:4', 'g5:2 e5:2 | r:2 d5:2 | f5:2 c5:2 | r:2 e5:2 | a5:2 g5:2 | r:2 d5:2 | e5:4 | r:4'],
    lead: ['electric', 0.32, 'vibes'], back: [['pad', 0.26, held(4)], ['electric', 0.12, spread([0, 1, 2, 3], 1, 2.2)], ['bass', 0.12, (c) => [[0, low(c[0], 48), 3.4]]]] })
  base('bamboo', { bpm: 54, beats: 4, wet: 0.75, loud: 0.72,
    chords: 'd3.a3.d4 g2.d3.b3 e3.b3.e4 a2.e3.a3 g2.d3.b3 d3.a3.d4 a2.e3.b3 d3.a3.d4',
    tune: ['a5:3 f#5:1 | e5:2 d5:2 | e5:1 f#5:1 b5:2 | a5:4 | b5:2 a5:1 f#5:1 | d5:4 | e5:2 f#5:2 | d5:4'],
    lead: ['shaku', 0.3, 'guzheng'], back: [['pad', 0.3, held(4)], ['guzheng', 0.16, spread([0, 1, 2, 4, 2, 1], 0.66, 1.8)]] })
  const all = {}
  for (const [planet, by] of Object.entries(SONGS)) for (const [when, s] of by.bpm ? [['', by]] : Object.entries(by)) {
    s.chords = chord(s.chords); if (s.open) s.chords = s.chords.map(([n]) => [n, n + 7, n + 12]); s.tune = s.tune.map(line); if (s.tune.length < 2) s.tune.push(thin(s.tune[0], s.beats)); all[when ? `${planet}.${when}` : planet] = s
  }
  const part = (hour) => hour >= 5 && hour < 11 ? 'am' : hour >= 11 && hour < 18 ? 'day' : 'pm'
  return { all, get: (key) => all[key], part, base: (planet) => (all[planet + '.base'] ? planet + '.base' : ''), at: (planet, hour) => all[planet] ? planet : all[`${planet}.${part(hour)}`] ? `${planet}.${part(hour)}` : '' }
})()
if (typeof module !== 'undefined') module.exports = Songs; else window.Songs = Songs
