// 玛雅's home in Shibuya: a floor to dance on with a wall of records beside it. What she needs is low and could be carried off
// in one evening; the box she has never opened says how often that has happened.
/* global FamilyHomes, Shapes */
'use strict'
;(() => {
  const { H, PI, pm, row, FL, STEEL, DARK, LAMP, LEAF } = FamilyHomes
  const PLUM = [0x5a3a7a, 0x9a72c4]; const AMBER = [0xc8741c, 0xffbc54]; const TEAL = [0x1a6a72, 0x4ab4b4]; const WOOD = [0x8a5a34, 0xc8925c]; const CARD = [0xb08850, 0xe0bc84]; const RED = [0xa82c3a, 0xec6470]; const BLACK = [0x16171e, 0x34363f]; const CREAM = [0xe0d4bc, 0xfff6e0]; const PINK = [0xc84a8a, 0xff94c0]; const TAPE = 0xf4e04a
  const parts = []; const SPINES = [0xd84a4a, 0xf0e4c8, 0x2a6a7a, 0xe8a43a, 0x3a3444, 0x7a52a8, 0xf4f0e4, 0x4a9a6a, 0xe86a9a, 0x2a4a8a, 0xc87a3a, 0x8ac4c8]

  parts.push((f, k) => { // the wall of records: by the hour they are for
    k.right(-0.78, () => {
      const b = f.box.bind(f); const d = 0.36; const w = 2.8; for (let j = 0; j < 8; j++) b(0.03, 2.02, d, WOOD, -1.4 + j * 0.4, FL + 1.01, d / 2); for (const y of [0.02, 0.41, 0.81, 1.21, 1.61, 2.01]) b(w + 0.03, 0.03, d, WOOD, 0, FL + y, d / 2); b(w, 2.0, 0.014, [0x5a3a24, 0x7a5236], 0, FL + 1.01, 0.007)
      k.fine(() => { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const n = r * 7 + c; const x0 = -1.38 + c * 0.4; const y = FL + 0.035 + r * 0.4; if (n === 17) continue; const many = n % 6 === 4 ? 9 : 14; for (let j = 0; j < many; j++) { const h = 0.31 + (j * 7 + n) % 4 * 0.008; f.box(0.0215, h, 0.3, SPINES[(j * j * 3 + j * 7 + n * 5) % 12], x0 + 0.016 + j * 0.0245, y + h / 2, 0.18, 0, 0, many < 14 && j === many - 1 ? 0.18 : 0) } } })
      f.sign({ t: '貸出中', at: [-0.0, FL + 1.0, 0.36], w: 0.2, h: 0.09, bg: '#f4e04a', fg: '#3a2a4a', dim: true, dots: 280 }); [['朝', 1.61], ['昼', 1.21], ['夕方', 0.81], ['夜', 0.41], ['午前三時', 0.02]].forEach(([t, y]) => f.sign({ t, at: [1.2, FL + y, 0.364], w: t.length > 2 ? 0.2 : 0.1, h: 0.045, bg: '#fff6e0', fg: '#5a3a7a', dim: true, dots: 420 }))
      const cover = (x, y, c, fn, z = 0.375) => f.turn(x, y, z, -0.08, 0, 0, () => { b(0.31, 0.31, 0.012, c, 0, 0, 0); fn() }); cover(-0.8, FL + 1.38, TEAL, () => { f.rod(0.1, 0.1, 0.006, AMBER, 0, 0.03, 0.008, H); for (let j = 0; j < 3; j++) b(0.29, 0.014, 0.004, CREAM, 0, -0.06 - j * 0.035, 0.008) }); cover(0.4, FL + 0.98, RED, () => { for (let j = 0; j < 5; j++) b(0.03, 0.08 + (j * 3 % 4) * 0.04, 0.004, CREAM, -0.1 + j * 0.05, -0.02, 0.008) })
      f.at(-0.95, FL + 2.03, 0.18, 0, () => { f.soft(0.42, 0.24, 0.2, 0.04, DARK, 0, 0.12, 0); for (const q of pm) { f.rod(0.075, 0.075, 0.012, BLACK, q * 0.11, 0.11, 0.102, H); f.ring(0.075, 0.008, STEEL, q * 0.11, 0.11, 0.106) } f.tube([[-0.18, 0.23, 0], [-0.17, 0.31, 0], [0.17, 0.31, 0], [0.18, 0.23, 0]], 0.012, STEEL) }); f.at(0.5, FL + 2.03, 0.17, 0, () => { k.pot(0, 0, 0, PLUM, 0.09, 0.14); k.leaves(0, 0.14, 0, 12, 0.26, LEAF, 3) }); f.at(1.1, FL + 2.03, 0.17, 0, () => { b(0.34, 0.2, 0.28, CARD, 0, 0.1, 0); b(0.05, 0.004, 0.285, 0xd8c08a, 0, 0.201, 0) })
    })
  })

  parts.push((f, k) => { // where they are played
    const b = f.box.bind(f); const s = f.soft.bind(f); const [x, z] = [0.45, -1.95]; const y = FL + 0.62
    s(1.16, 0.04, 0.44, 0.012, WOOD, x, y - 0.02, z); for (const q of [-1, 0, 1]) b(0.035, 0.5, 0.42, WOOD, x + q * 0.56, FL + 0.35, z); b(1.14, 0.035, 0.42, WOOD, x, FL + 0.12, z); for (const q of pm) b(0.04, 0.1, 0.36, WOOD, x + q * 0.46, FL + 0.05, z); k.solid(1.1, 0.3, 0.4, x, 0.75, z)
    f.at(x - 0.28, y, z, 0, () => { s(0.46, 0.08, 0.36, 0.02, WOOD, 0, 0.055, 0); b(0.44, 0.012, 0.34, BLACK, 0, 0.098, 0); f.rod(0.155, 0.155, 0.02, STEEL, -0.05, 0.112, 0); for (const u of pm) for (const v of pm) f.rod(0.02, 0.024, 0.02, BLACK, u * 0.19, 0.008, v * 0.14); f.rod(0.03, 0.03, 0.05, STEEL, 0.17, 0.125, -0.12); f.rod(0.008, 0.008, 0.02, AMBER, 0.17, 0.11, 0.12) })
    f.at(x + 0.28, y, z, 0, () => { s(0.42, 0.13, 0.32, 0.015, [0xa8b0ba, 0xe8ecf0], 0, 0.075, 0); for (const [u, r] of [[-0.14, 0.03], [-0.05, 0.02], [0.02, 0.02], [0.14, 0.036]]) f.rod(r, r, 0.022, STEEL, u, 0.06, 0.168, H); k.glow(() => { for (const q of pm) b(0.085, 0.035, 0.006, 0xffd890, q * 0.055 - 0.02, 0.112, 0.162) }) }); k.books(8, x - 0.28, FL + 0.14, z + 0.02, SPINES, { h: 0.31, d: 0.3, w: 0.03 }); s(0.4, 0.2, 0.3, 0.02, CARD, x + 0.28, FL + 0.24, z)
    for (const q of pm) f.at(x + q * 0.84, FL, z, 0, () => { // the good ones: she ate noodles for a year
      s(0.42, 1.02, 0.42, 0.02, WOOD, 0, 0.55, 0); b(0.38, 0.98, 0.014, BLACK, 0, 0.55, 0.212); for (const [u, r] of [[0.32, 0.155], [0.68, 0.11], [0.92, 0.05]]) { f.ring(r, 0.016, STEEL, 0, u, 0.222); f.rod(r * 0.95, r * 0.95, 0.012, [0x2a2c36, 0x4a4d5a], 0, u, 0.22, H); f.add(new THREE.CylinderGeometry(r * 0.32, r * 0.88, 0.02, 20), r > 0.12 ? AMBER : [0x54586a, 0x7a8094], 0, u, 0.23, H, 0, 0); f.dome(r * 0.32, BLACK, 0, u, 0.236, H) } for (const u of pm) b(0.05, 0.04, 0.36, BLACK, u * 0.15, 0.02, 0)
    }); f.at(x - 0.84, FL + 1.07, z, 0.2, () => { f.lathe([[0.03, 0], [0.05, 0.02], [0.045, 0.14], [0.02, 0.17], [0.018, 0.2]], TEAL, 0, 0, 0); f.tube([[0, 0.2, 0], [0.02, 0.36, 0], [0.06, 0.46, 0.02]], 0.005, LEAF[0]); for (let j = 0; j < 7; j++) f.ball(0.016, PLUM, 0.02 + j * 0.006, 0.34 + j * 0.02, (j % 2 - 0.5) * 0.03) })
    k.back(0.45, () => { // nights that were, on the wall

      f.rod(0.17, 0.17, 0.012, BLACK, 0.2, 1.9, 0.02, H); for (const r of [0.08, 0.11, 0.14]) f.ring(r, 0.002, 0x4a4d5a, 0.2, 1.9, 0.027); f.rod(0.055, 0.055, 0.014, RED, 0.2, 1.9, 0.021, H); f.rod(0.008, 0.008, 0.016, CREAM, 0.2, 1.9, 0.022, H)
    })
  })

  parts.push((f, k) => f.at(0.4, 0, 0, () => { // the bed: two pallets, and a mattress that rolls up
    const b = f.box.bind(f); const s = f.soft.bind(f); const [x, z] = [-1.75, -1.2]; for (const u of [-0.4, 0, 0.4]) b(0.1, 0.09, 1.9, CARD, x + u, FL + 0.045, z); for (let j = 0; j < 11; j++) b(1.0, 0.025, 0.12, WOOD, x, FL + 0.1, -2.1 + j * 0.18)
    s(0.96, 0.16, 1.86, 0.07, [0xc8c0d0, 0xf4f0f8], x, FL + 0.19, z); s(0.6, 0.12, 0.36, 0.055, AMBER, x - 0.08, FL + 0.32, -1.92, 0.05, 0.1); s(0.98, 0.14, 1.2, 0.065, PLUM, x, FL + 0.255, -0.87); s(0.99, 0.08, 0.2, 0.035, [0xb898d8, 0xdcc8f0], x, FL + 0.3, -1.44); for (const u of [-0.25, 0.0, 0.25]) b(0.03, 0.006, 1.0, [0x7a52a8, 0xb890e0], x + u, FL + 0.327, -0.82); k.solid(0.9, 0.15, 1.8, x, 0.62, z)
    k.fine(() => { f.at(x + 0.28, FL + 0.33, -0.5, 0.4, () => { f.tube([[-0.09, 0, 0], [-0.08, 0.02, -0.08], [0.08, 0.02, -0.08], [0.09, 0, 0]], 0.012, BLACK) }) }); for (const q of pm) f.rod(0.045, 0.045, 0.035, RED, x + 0.28 + q * 0.085, FL + 0.345, -0.5 + q * -0.035, 0, 0, H) // headphones


  }))

  parts.push((f, k) => f.at(0.4, 0, 0, () => { // the third move; she knows what is in it
    const b = f.box.bind(f); f.at(-0.97, FL, -0.87, H, () => {
      b(0.6, 0.44, 0.46, CARD, 0, 0.22, 0); b(0.09, 0.004, 0.47, 0xdcc48c, 0, 0.442, 0); for (const q of pm) b(0.09, 0.1, 0.004, 0xdcc48c, 0, 0.39, q * 0.232); f.sign({ t: '重要', at: [-0.13, 0.2, 0.232], w: 0.22, h: 0.13, bg: '#dcb880', fg: '#b02c3a', dim: true, dots: 230 }).sign({ t: '引っ越し③', at: [0.12, 0.1, 0.233], w: 0.28, h: 0.075, bg: '#dcb880', fg: '#3a2a24', dim: true, dots: 280 })
      f.at(-0.301, 0, 0, -H, () => { f.sign({ t: '横浜\n下北沢\n渋谷', at: [0, 0.22, 0.002], w: 0.24, h: 0.2, bg: '#fff6e0', fg: '#4a4454', dim: true, dots: 280 }); for (const u of [0.285, 0.222]) b(0.17, 0.007, 0.004, RED, 0, u, 0.006, 0, 0, 0.03) }); k.glass(() => f.rod(0.036, 0.03, 0.1, 0xd8f0ff, 0.16, 0.495, 0.08)); f.rod(0.03, 0.028, 0.05, 0x9ad0f0, 0.16, 0.472, 0.08); k.lamp(-0.15, 0.444, -0.05, AMBER, 0.1); b(0.13, 0.02, 0.18, TEAL, 0.05, 0.456, -0.1, 0, 0.3); k.solid(0.5, 0.2, 0.36, 0, 0.55, 0)
    })
  }))

  parts.push((f, k) => { // the floor: tape where the feet go, the glass to see them in
    const b = f.box.bind(f); const cross = (x, z, a) => { for (const q of pm) b(0.2, 0.004, 0.035, TAPE, x, FL + 0.004, z, 0, a + q * 0.785) }; cross(-0.15, 0.05, 0); cross(-0.45, 0.4, 0.2); k.fine(() => { for (const [x, z, a] of [[0.72, 0.62, 0.3], [-0.1, 0.8, -0.2], [0.05, -0.05, 0.1]]) b(0.16, 0.004, 0.03, PINK, x, FL + 0.004, z, 0, a) })
    k.front(0.28, () => { b(1.02, 1.86, 0.03, BLACK, 0, FL + 1.08, 0.015); b(0.95, 1.79, 0.008, [0x8aa4bc, 0xdcecf4], 0, FL + 1.08, 0.032); b(0.012, 1.79, 0.006, BLACK, 0, FL + 1.08, 0.036); for (const [u, w] of [[-0.22, 0.05], [-0.12, 0.02], [0.27, 0.035]]) b(w, 1.2, 0.003, [0xb0c4d4, 0xeaf6fa], u, FL + 1.1, 0.038, 0, 0, -0.2); for (const [u, v, c] of [[-0.4, 1.9, PINK], [0.41, 0.42, TAPE], [0.4, 1.86, TEAL]]) b(0.1, 0.03, 0.004, c, u, v, 0.04, 0, 0, 0.3); f.sign({ t: '五・六・七・八！', at: [-0.24, 1.72, 0.04], w: 0.34, h: 0.08, rz: 0.04, bg: '#f4e04a', fg: '#3a2458', dim: true, dots: 300 }) })
    k.cushion(0.2, FL, -0.85, AMBER, 0.52, 0.15)
  })

  parts.push((f, k) => f.at(-0.17, 0, -1.32, () => { // the pad: rubber, so that the neighbours sleep
    const b = f.box.bind(f); f.at(1.42, FL, 0.92, 0, () => { f.rod(0.19, 0.18, 0.08, RED, 0, 0.42, 0); f.rod(0.02, 0.02, 0.38, STEEL, 0, 0.2, 0); for (let j = 0; j < 3; j++) f.turn(0, 0.2, 0, 0, j * 2.1, 0, () => f.tube([[0, 0.02, 0], [0, -0.18, 0.19]], 0.012, STEEL)) })
    f.at(1.42, FL, 1.42, 0, () => { f.rod(0.018, 0.018, 0.6, STEEL, 0, 0.32, 0); for (let j = 0; j < 3; j++) f.turn(0, 0.2, 0, 0, j * 2.1 + 1, 0, () => f.tube([[0, 0.06, 0], [0, -0.18, 0.21]], 0.012, STEEL)); f.turn(0, 0.66, 0, -0.14, 0, 0, () => { f.rod(0.19, 0.19, 0.04, WOOD, 0, 0, 0); f.rod(0.17, 0.17, 0.02, [0x3a4a5a, 0x64788c], 0, 0.028, 0); f.ring(0.18, 0.01, BLACK, 0, 0.03, 0, H); f.rod(0.03, 0.03, 0.004, AMBER, 0, 0.04, 0); for (const q of pm) { f.rod(0.009, 0.013, 0.38, CREAM, q * 0.05, 0.05, -0.05, H, q * 0.22) } }) })


  }))

  parts.push((f, k) => { // shoes in a row, oldest first; what hangs by the door
    for (const [i, c] of [RED, BLACK, PLUM].entries()) k.shoes(0.94 + i * 0.31, FL, 0.74, PI, c)


    k.pendant(0.2, 0.1, BLACK, 0.3, 0.19)
  })

  FamilyHomes.rooms.maya = {
    parts,
    stir (g) { // the record goes round, thirty-three times and a third a minute
      const f = new Shapes.Form(); f.rod(0.15, 0.15, 0.008, BLACK, 0, 0, 0); for (const r of [0.07, 0.095, 0.12]) f.ring(r, 0.0015, 0x565a68, 0, 0.005, 0, H); f.rod(0.05, 0.05, 0.01, PLUM, 0, 0.0005, 0); f.box(0.05, 0.003, 0.012, CREAM[1], 0.018, 0.006, 0.0); f.rod(0.006, 0.006, 0.03, STEEL, 0, 0.012, 0); const disc = f.group(); disc.position.set(0.12, FL + 0.746, -1.95); g.add(disc)
      const a = new Shapes.Form(); a.tube([[0, 0, 0], [-0.02, 0, 0.12], [-0.09, -0.012, 0.21]], 0.006, STEEL); a.box(0.025, 0.018, 0.04, AMBER, -0.1, -0.016, 0.22, 0, 0.5); const arm = a.group(); arm.position.set(0.34, FL + 0.78, -2.07); g.add(arm); return (t) => { disc.rotation.y = -t * 3.49; arm.rotation.y = Math.sin(t * 0.05) * 0.05 }
    },
    house: {
      walls: [0xb0a8b8, 0xdcd4e0], side: [0x8a74a4, 0xc0acd4], outer: [0x4a4654, 0x787484], trim: [0x2a2c36, 0x50545f], skirt: [0x3a3444, 0x5a5268], floor: [[0xb08058, 0xd8a878], [0xa67650, 0xcc9c6c], [0xba8a62, 0xe4b486]], ceiling: [0xd8d0dc, 0xf0eaf4],
      l: -1.9, r: 2.3, front: 0.95, windows: [[0.87, 1.86, 1.04, 2.13]],
      outside (f, k, { b, bay, rail, plate, shut, light, boxes }) {
        const concrete = [0x958e8b, 0xddd8ca]
        b(4, 2.98, 3.35, concrete, -4, 1.49, -0.625)
        b(8.4, 5.4, 3.35, concrete, -1.8, 5.68, -0.625)
        for (let i = 0; i < 3; i++) {
          const y = 2.7 * i
          f.at(0, y, 0, () => {
            b(8.45, 0.14, 1.38, concrete, -1.8, 0.07, 1.67)
            for (const [j, x] of [-5.17, -3.23, -0.86].entries()) {
              if (i || j !== 2) shut(x, 1.06, String(101 + i * 100 + j), [0x52596b, 0x9098a6])
              else plate('103', -1.62, 1.53, 1.06)
              light(x, 2.54, 1.37)
              if (j < 2) { b(0.3, 0.44, 0.12, STEEL, x + 0.84, 1.6, 1.12); b(0.21, 0.08, 0.03, DARK, x + 0.84, 1.67, 1.19) }
              f.at(x + 0.37, 1.61, -2.31, PI, () => bay(0, 0, 0, 1.16, i + j))
            }
            if (i) { rail(-1.8, 0.12, 2.28, 8.38); bay(1.2, 1.59, 1.06, 1.3, i, 1.09) }
            else { rail(-4.43, 0.12, 2.28, 3.05); rail(1.11, 0.12, 2.28, 2.33); boxes(1.25, 2.29, 3, 3) }
          })
        }
        for (const x of [-5.93, -2.86, 2.31]) b(0.13, 8.35, 0.14, this.trim, x, 4.18, 2.27)
        b(8.54, 0.21, 4.83, this.trim, -1.8, 8.37, 0.02)
        row(3, 1.31, (x) => { b(0.87, 0.48, 0.46, STEEL, x - 2, 8.7, -0.56); f.rod(0.17, 0.17, 0.04, DARK, x - 2.13, 8.7, -0.32, H) })
      }
    },
    leaf (f) { // steel, and what was stuck on it by whoever came by
      const b = f.box.bind(f); const x = -0.55; f.soft(1.08, 2.06, 0.05, 0.012, [0x54586a, 0x8a90a4], x, 1.08, 0); for (const q of pm) { b(0.03, 0.22, 0.05, STEEL, x - 0.4, 1.08, q * 0.06); b(0.9, 0.24, 0.006, [0x6a7084, 0xa4aabc], x, 0.2, q * 0.027) } f.rod(0.02, 0.02, 0.008, DARK, x, 1.64, 0.027, H); f.ring(0.022, 0.006, STEEL, x, 1.64, 0.03); b(0.3, 0.05, 0.01, BLACK, x + 0.1, 0.9, 0.028)

    }
  }
})()
