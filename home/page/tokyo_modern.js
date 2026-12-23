// The glass houses of Tokyo's modern wards, and the great viewing tower of Shibuya with its terrace. Six kinds of house,
// tower(f, i): kind i % 6, the rest of i for how it looks. Who has moved in: tokyo_ads.js.
/* global THREE, Ads, Shitamachi */
'use strict'
const Modern = (() => {
  const COUNT = 6
  const { slab, rim, quad, cooler } = Shitamachi
  const ink = 0x192940, snow = 0xf2fbff, sea = 0x63ebff, gold = 0xffdd88, pink = 0xff407f
  const steel = [0x7f8fa3, 0xd5dee8], stone = [0xa9a8b0, 0xd9d7db], leaf = [0x2f7d4f, 0x9cc76a]
  const q = Math.PI / 2
  const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
  function kit (f) {
    const b = f.box.bind(f)
    const light = (...a) => f.as('glow', () => b(...a))
    const faces = (r, fn) => times(4, j => f.at(0, 0, 0, j * q, () => f.at(0, 0, r, () => fn(j))))
    function board (x, y, z, w, h, t, bg, extra = {}) {
      b(w + .08, h + .08, .1, ink, x, y, z)
      f.sign({ at: [x, y, z + .07], w, h, t, bg, fg: '#ffffff', dots: 120, ...extra })
    }
    function hedge (x, y, z) {
      b(1.18, .19, .32, snow, x, y + .095, z).box(1.24, .04, .38, steel, x, y + .2, z)
      times(6, k => f.rock(.125, .14 + k % 3 * .045, .14, k % 2 ? 0x54bf68 : 0xadf35d, x + k * .18 - .45, y + .27, z, { fine: 0 }))
    }
    // Finished on top: a coping, a plant room with louvres, two fans, a rail, a mast; r: half as wide as the roof
    function roof (y, r = 1.5) {
      b(2 * r - .1, .05, 2 * r - .1, [0x6f8a7c, 0x8aa596], 0, y + .025, 0)
      for (const s of [-1, 1]) {
        b(2 * r, .3, .1, steel, 0, y + .15, s * (r - .05)).box(.1, .3, 2 * r - .2, steel, s * (r - .05), y + .15, 0)
        b(2 * r + .08, .05, .18, snow, 0, y + .325, s * (r - .05)).box(.18, .05, 2 * r - .28, snow, s * (r - .05), y + .325, 0)
      }
      b(1.35, .78, .98, 0x91aabd, -.3, y + .43, -.48).box(1.44, .07, 1.08, snow, -.3, y + .85, -.48)
      f.at(-.3, y, .01, () => { times(6, k => slab(f, .62, .035, .03, ink, -.3, .24 + k * .09, .02)); slab(f, .4, .62, .04, 0x46607c, .4, .38, .02); slab(f, .04, .04, .05, gold, .53, .38, .05) })
      times(2, j => {
        f.rod(.22, .22, .1, ink, -.61 + j * .62, y + .93, -.5)
        times(3, k => b(.36, .014, .022, snow, -.61 + j * .62, y + .985, -.5, 0, k * Math.PI / 3))
      })
      f.as('small', () => { f.box(.05, 1.5, .05, ink, .72, y + .78, -.7); times(4, k => f.box(.5 - k * .09, .025, .025, ink, .72, y + 1.1 + k * .11, -.7)) })
      light(.1, .1, .1, pink, .72, y + 1.56, -.7)
      hedge(.36, y + .04, .89)
    }
    // The ground floor: columns, tall panes, a revolving light over the door. q: whose house (a lease), goods: what is in the window
    function lobby (r, title, accent, { fg = '#ffffff', goods = 0, mark = null } = {}) {
      b(r * 2 - .3, 2.6, r * 2 - .3, [0x29638a, 0xffedb2], 0, 1.3, 0)
      f.at(0, 0, 0, () => b(2 * r + .06, .1, 2 * r + .3, stone, 0, .05, .1).box(2 * r + .02, .34, 2 * r + .02, steel, 0, 2.43, 0))
      faces(r, j => {
        for (const s of [-1, 1]) b(.16, 2.3, .16, steel, s * (r - .08), 1.2, -.08) // the corners
        if (j) {
          f.as('glow', () => times(4, k => k % 3 !== j % 3 && quad(f, (k - 1.5) * (r - .1) / 2, 1.3, -.138, (r - .1) / 2 - .06, 1.7, [0xffc873, 0xfff6d4])))
          times(5, k => slab(f, .05, 2.2, .1, ink, (r - .16) * (k / 2 - 1), 1.2, -.1)); for (const y of [.42, 2.0]) slab(f, 2 * r - .3, .05, .09, ink, 0, y, -.1)
          slab(f, 2 * r - .32, .3, .1, steel, 0, .25, -.1)
          if (j === 2) { slab(f, .8, 1.98, .07, ink, 0, 1.08, -.06); slab(f, .66, 1.84, .04, [0x46607c, 0x9ab4cc], 0, 1.05, -.01); slab(f, .05, .3, .05, gold, .22, 1.05, .03); b(.96, .05, .4, snow, 0, 2.2, .12); cooler(f, .98, .5, -.04) }
          else { const p = Ads.picture(); if (p) { b(.84, 1.2, .06, ink, .1 - r * .42, 1.22, -.02); f.sign({ kind: 'poster', ...p, at: [.1 - r * .42, 1.22, .025], w: .76, h: 1.12, dim: true, dots: 110 }) } times(3, k => { b(.05, .7, .05, steel, .3 + k * .36, .43, .1); b(.05, .05, .2, steel, .3 + k * .36, .78, .02) }) }
          return
        }
        // the way in: two leaves of glass under a canopy on rods, a mat, box trees left and right
        f.as('glow', () => quad(f, 0, 1.16, -.13, 1.3, 2.1, [0xffc873, 0xfff6d4]))
        rim(f, 0, 1.16, -.12, 1.3, 2.12, .08, .16, ink)
        for (const s of [-1, 1]) {
          rim(f, s * .33, 1.05, -.08, .56, 1.8, .035, .05, snow); f.as('glass', () => quad(f, s * .33, 1.05, -.06, .56, 1.8, sea)); slab(f, .035, .62, .06, gold, s * .1, 1.02, .0); slab(f, .56, .1, .03, snow, s * .33, .2, -.05)
          b(.3, .32, .3, snow, s * .86, .26, .16); b(.33, .05, .33, steel, s * .86, .43, .16); times(3, k => f.rock(.17 - k * .035, .16, .17 - k * .035, leaf, s * .86, .55 + k * .2, .16, { fine: 0, seed: k }))
          // what they sell, behind glass
          f.at(s * (r - .47), 0, -.12, () => { const w = r - .87; f.as('glow', () => quad(f, 0, 1.26, -.02, w, 1.56, [0xffd48a, 0xfffaf0])); slab(f, w, .34, .2, steel, 0, .27, .02); wares(f, goods, w, s, accent); rim(f, 0, 1.24, .02, w, 1.56, .05, .1, ink); f.as('glass', () => quad(f, 0, 1.24, .09, w, 1.56, sea)) })
        }
        b(1.36, .02, .4, 0x46505f, 0, .11, .06); b(1.26, .03, .1, accent, 0, 2.14, -.02)
        b(2 * r + .12, .1, .62, ink, 0, 2.32, .27).box(2 * r + .16, .03, .66, snow, 0, 2.385, .27); light(2 * r, .045, .03, accent, 0, 2.32, .6); f.as('glow', () => times(5, k => b(.12, .02, .12, 0xfff0c0, (k - 2) * r * .4, 2.262, .3)))
        for (const s of [-1, 1]) b(.03, .03, .66, steel, s * r * .93, 2.6, .27, .72)
        if (title) { board(0, 2.63, .12, 2.4, .41, title, '#14243d', { fg }); if (mark) f.sign({ t: mark, at: [r - .22, 1.9, .03], w: .22, h: .22, bg: null, dots: 120 }) }
      })
    }
    // Curtain wall with n storeys: panes between mullions, a panel before each floor, blinds, somebody still at work
    function grid (r, y, h, n, tint, trim, cols = 6, panel = null) {
      b(2 * r, h, 2 * r, tint, 0, y + h / 2, 0); const wide = 2 * r / cols; const F = h / n
      faces(r, j => {
        times(cols + 1, k => slab(f, .045, h, .09, trim, (k / cols * 2 - 1) * (r - .018), y + h / 2, .02))
        times(n, k => {
          const v = y + k * F
          slab(f, r * 2, .06, .11, trim, 0, v + F - .03, .03)
          if (panel) { quad(f, 0, v + .13, .02, 2 * r - .04, .24, panel); slab(f, 2 * r, .035, .07, trim, 0, v + .27, .02) }
          times(cols, l => {
            const a = (k * 17 + j * 7 + l * 13 + k * l) % 19; const x = wide * (l + .5) - r; const m = v + F / 2 + (panel ? .12 : 0); const high = F - (panel ? .34 : .12)
            if (a === 1 || a === 8) f.as('glow', () => quad(f, x, m, .014, wide - .05, high, [gold, snow]))
            else if (a < 5) quad(f, x, m, .014, wide - .05, high, [0x28649a, 0x81dffe])
            if (a === 3 || a === 8 || a === 12) times(3, u => quad(f, x, m + high / 2 - .07 - u * .1, .024, wide - .08, .055, snow))
            if (a === 6 || a === 14) quad(f, x, m - high * .22, .022, wide - .08, high * .5, 0xdcecf4)
            if (a === 10) { rim(f, x, m + high * .2, .012, wide - .14, high * .4, .025, .05, trim); slab(f, .08, .02, .03, gold, x, m + .02, .07) } // one that opens
          })
        })
      })
    }
    return { b, light, faces, board, hedge, roof, lobby, grid }
  }
  // Behind the panes of the ground floor: 0 books 1 plants 2 instruments 3 records 4 clothes 5 cameras and wireless sets
  function wares (f, kind, w, s, accent) {
    const c = [sea, pink, snow, gold, 0x7dcf8a, 0xb18cff]; const shelf = y => slab(f, w - .04, .025, .1, snow, 0, y, .03)
    if (kind === 0) times(4, k => { shelf(.5 + k * .37); times(6, j => slab(f, .05, .22 + (j + k) % 3 * .035, .07, c[(k * 2 + j) % 5], (j - 2.5) * (w - .1) / 6, .63 + k * .37, .03)) })
    if (kind === 1) { shelf(1.2); times(3, j => { const y = j < 2 ? .47 : 1.22; const x = j < 2 ? (j - .5) * .28 : 0; f.rod(.07, .05, .12, 0xc8603a, x, y + .06, .03); f.rock(.12, .2, .06, leaf, x, y + .3, .03, { fine: 0, seed: j }) }) }
    if (kind === 2) f.at(0, .5, .03, 0, () => { f.rock(.15, .2, .04, 0xc87a3a, 0, .24, 0, { fine: 0, rough: .05 }); f.rock(.11, .13, .04, 0xc87a3a, 0, .46, 0, { fine: 0, rough: .05 }); slab(f, .04, .5, .03, 0x4a2a1c, 0, .72, .03); slab(f, .08, .12, .03, 0x4a2a1c, 0, 1, .03); slab(f, .05, .05, .03, snow, 0, .3, .05) })
    if (kind === 3) times(3, k => { shelf(.5 + k * .45); times(2, j => { const x = (j - .5) * .24; slab(f, .2, .2, .02, c[(k + j * 2 + (s > 0 ? 1 : 0)) % 6], x, .63 + k * .45, .03); f.add(new THREE.CircleGeometry(.07, 9), ink, x, .63 + k * .45, .046) }) })
    if (kind === 4) f.at(0, .48, .03, 0, () => { slab(f, .03, .5, .03, steel, 0, .25, 0); f.cone(.18, .66, accent, 0, .62, 0, 0, 0, 0, { scale: [1, 1, .35] }); slab(f, .2, .26, .07, accent, 0, .92, 0); for (const t of [-1, 1]) slab(f, .05, .34, .05, 0xf0d8c0, t * .13, .86, 0, 0, 0, t * .15); f.rock(.075, .1, .05, 0xf0d8c0, 0, 1.17, 0, { fine: 0, rough: 0 }) })
    if (kind === 5) times(3, k => { shelf(.5 + k * .45); slab(f, .24, .15, .07, [ink, 0xc8503a, 0xe8e4dc][(k + (s > 0 ? 1 : 0)) % 3], -.05, .59 + k * .45, .03); f.rod(.05, .05, .05, k % 2 ? sea : steel, -.05, .59 + k * .45, .08, q); slab(f, .1, .1, .06, c[k], .16, .565 + k * .45, .03) })
  }

  function tower (f, n) {
    const i = n % COUNT; const v = Math.floor(n / COUNT)
    const { b, light, faces, board, hedge, roof, lobby, grid } = kit(f)
    const h = [9.4, 11.6, 12.8, 12.3, 9, 10.6][i]
    const accent = [[pink, 0x98ff67, gold, sea, pink, 0xff802c], [sea, gold, 0x98ff67, pink, 0xb18cff, sea], [gold, sea, pink, 0x98ff67, 0xff802c, pink]][v % 3][i]
    const [name, , icon, bg, fg] = Ads.lease() || ['', '', '', '#14243d', '#ffffff']; const short = name.split(' ').pop() // it is on three boards at most: over the door and two more
    const sold = [/書|本|塾|教室|文/, /花|園|茶/, /音|楽|琴/, /カラオケ|盤|劇|映/, /着|服|洋|帽|靴|布/, /撮|写|電|時計|眼/].findIndex(r => r.test(name)) // the windows go with the name
    lobby(1.51, name, accent, { goods: sold < 0 ? (i % 2 ? 1 : 0) : sold })
    const blue = [[0x184578, 0x76dfff], [0x1c5a5e, 0x8fe8d8], [0x3a3f78, 0xa8b8ff]][v % 3]
    // A full-height display before the panes: next month's festival, whatever comes
    if (!i) {
      grid(1.5, 2.6, h - 2.6, 6, blue, ink, 6, steel)
      const p = Ads.picture(); if (p) {
        b(3.02, 5.94, .1, ink, 0, 6.02, 1.68); f.sign({ kind: 'poster', ...p, at: [0, 6.02, 1.745], w: 2.86, h: 5.78, dots: 80 })
        for (const s of [-1, 1]) { light(.05, 5.94, .06, accent, s * 1.52, 6.02, 1.72); times(4, k => b(.06, .06, .16, steel, s * 1.1, 3.6 + k * 1.6, 1.57)) } times(3, k => { b(.03, .03, .3, ink, (k - 1) * .95, 9.06, 1.86); light(.3, .05, .08, 0xfff0c0, (k - 1) * .95, 9.04, 2.0) })
      }
      b(3.2, .1, 3.2, snow, 0, 9.4, 0); b(3.28, .06, 3.28, ink, 0, 9.3, 0)
    }
    // Offset conservatories with planted ledges
    if (i === 1) times(4, k => {
      const y = 2.6 + k * 2.25, s = k % 2 ? 1 : -1
      f.at(s * .22, y, -s * .2, () => grid(1.26, 0, 2.25, 2, [0x146583, 0x94fff3], snow, 4, k % 2 ? [0x2f7a86, 0x7fd0c8] : null))
      b(3.2, .17, 3.2, snow, 0, y + .16, 0).box(3.24, .05, 3.24, steel, 0, y + .06, 0)
      f.as('small', () => faces(1.56, () => { b(3.1, .035, .035, steel, 0, y + .72, 0); times(9, m => quad(f, (m - 4) * .38, y + .48, 0, .025, .48, 0x9fb4c4)) }))
      if (s > 0) for (const x of [-.7, .65]) hedge(x, y + .245, 1.32)
      else { f.at(1.34, y + .245, 0, q, () => hedge(0, 0, 0)); f.at(-.5, y + .245, 1.3, () => { b(.5, .04, .24, 0xc08a58, 0, .24, 0); for (const t of [-1, 1]) b(.04, .24, .22, ink, t * .2, .12, 0); f.rod(.012, .012, .9, snow, .5, .45, 0); f.cone(.36, .16, accent, .5, .92, 0) }) }
    })
    // White ceramic fins cresting above a slim hall, the name let into a slot of its own between them
    if (i === 2) {
      grid(1.27, 2.6, h - 2.6, 7, blue, ink, 6, [0x9fb0c2, 0xdfe8f0])
      faces(1.42, (j) => times(8, k => {
        if (!j && (k === 6)) return; const tall = 9.94 + Math.sin(k * .45) * .86
        b(.1, tall, .3, snow, k * .37 - 1.295, 2.6 + tall / 2, 0).box(.12, .08, .32, accent, k * .37 - 1.295, 2.64 + tall, 0)
      }))
      faces(1.42, () => { for (const y of [5.2, 8.1, 11]) b(2.72, .07, .12, steel, 0, y, -.06) })
      board(.925, 6.6, 1.5, .5, 5.6, short, bg, { down: true, fg })
    }
    // Graphite media offices with light trails
    if (i === 3) {
      grid(1.53, 2.6, h - 2.6, 8, [0x101529, 0x304c72], ink, 7, [0x1c2540, 0x46587c])
      faces(1.6, j => {
        times(7, k => {
          const y = 3 + (k * 7 + j) % 5 * .61; const top = !(j % 2) ? 10.8 : h
          b(.1, top - y + .1, .05, ink, k * .44 - 1.32, (top + y) / 2, .0); light(.05, top - y, .04, k % 3 ? accent : pink, k * .44 - 1.32, (top + y) / 2, .045); times(3, u => b(.14, .06, .08, steel, k * .44 - 1.32, y + (top - y) * (u + .5) / 3, .02))
        })
        if (!(j % 2)) board(0, 11.45, .015, 2.93, .9, short, '#141333', { fg: '#53fffa' })
      })
      b(3.28, .16, 3.28, ink, 0, h, 0)
    }
    // Accordion folds in dichroic glass, with a clear bay for the name
    if (i === 4) {
      grid(1.29, 2.6, 6.4, 5, blue, snow, 5, steel)
      const fold = [[[0x70228c, 0xffabda], [0x243585, 0x97ffff]], [[0x1c6a5a, 0xb8ffd0], [0x3a2f8c, 0xc8b8ff]], [[0x8c4a22, 0xffe0a0], [0x8c2248, 0xffb0c0]]][v % 3]
      faces(1.42, j => {
        times(8, k => {
          const s = k % 2 ? 1 : -1; const cut = !(j % 2) // the folds stop above and below the board
          for (const [y, tall] of cut ? [[3.76, 2.28], [7.92, 2.08]] : [[5.8, 6.32]]) { b(.463, tall, .044, s > 0 ? fold[0] : fold[1], (k - 3.5) * .33, y, 0, 0, s * .77); if (s > 0) light(.038, tall, .04, snow, (k - 4) * .33, y, .16) }
        })
        for (const y of [2.66, 8.94]) b(2.9, .1, .36, snow, 0, y, 0)
        if (!(j % 2)) { b(2.76, .08, .3, snow, 0, 4.94, 0).box(2.76, .08, .3, snow, 0, 6.84, 0); board(0, 5.89, .02, 2.56, 1.66, short, bg, { fg, kind: 'ad', sub: ['全館 営業中', '本日も 営業中', '夜九時まで'][v % 3], icon }) }
      })
    }
    // Flagship with a continuous curved ticker: the name goes round it, a letter to a pane
    if (i === 5) {
      f.add(new THREE.CylinderGeometry(1.5, 1.5, 8, 16), blue, 0, 6.6, 0, 0, Math.PI / 16, 0, { edged: true }); const spelt = [...short, '', icon, '']; while (spelt.length < 16) spelt.push(...spelt.slice(0, 16 - spelt.length))
      times(16, k => f.at(0, 0, 0, k * q / 4, () => {
        slab(f, .05, 8, .09, ink, .298, 6.6, 1.5)
        times(6, j => { const y = 3.6 + j * 1.15; if (y > 4.4 && y < 5.9) return; slab(f, .62, .24, .05, steel, 0, y, 1.49); slab(f, .64, .06, .11, snow, 0, y + .14, 1.5); const a = (k * 5 + j * 7) % 11; if (a === 1 || a === 6) f.as('glow', () => quad(f, 0, y + .62, 1.485, .54, .78, [gold, snow])); if (a === 3 || a === 6) times(3, u => quad(f, 0, y + .92 - u * .1, 1.497, .5, .055, snow)) })
        b(.64, 1.39, .12, ink, 0, 5.1, 1.55)
        for (const y of [4.45, 5.75]) light(.65, .064, .045, accent, 0, y, 1.63)
        const t = spelt[(16 - k) % 16 === 0 ? 0 : k]; if (t) f.sign({ t, w: .56, h: 1.1, at: [0, 5.1, 1.622], bg, fg, dots: 90 }); else f.as('glow', () => quad(f, 0, 5.1, 1.622, .56, 1.1, accent))
      }))
      f.rod(1.58, 1.58, .12, snow, 0, 10.6, 0)
    }
    roof(h + [.05, 0, 0, .08, 0, .06][i], [1.56, 1.1, 1.2, 1.56, 1.24, 1.02][i])
  }




  return { tower, COUNT }
})()
window.Modern = Modern
