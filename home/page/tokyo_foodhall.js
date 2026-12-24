// The food hall under Ginza, as department stores have them, in the manner of that ward: white marble, pale brass, midnight blue, each
// thing in its own glass and its own light. Cakes like small buildings, sweets of the season, a melon on a cushion, lunches in
// lacquer that cost half from half past six, a counter for two. Where one sits and what one does there are plain numbers, for node too.
/* global CellarWay, Crowd, Season */
'use strict'
const FoodHall = (() => {
  const half = 3.2; const long = 3.9
  const SOLID = [[0, -0.55, 0.72, 1.5], [-2.72, -0.7, 0.5, 2.5], [2.72, -1.3, 0.5, 1.9], [0, -3.5, 1.9, 0.42], [2.62, 2.55, 0.46, 0.95], [-2.62, 3.05, 0.42, 0.42]] // the island of cakes, sweets, lunches, the back wall of fruit, the small counter, flowers
  const say = (at, from, what, does, pose, item, secs, ...told) => ({ at, from, say: what, does: '在银座的地下食品街' + does, pose, item, secs, told })
  const SEATS = [2.15, 2.95].map((z) => ({ at: [1.9, 0.62, z], look: [1, 0], say: '坐到小吧台前', does: '坐在银座地下食品街的小吧台前喝茶', pose: 'sit+tea', item: 'cup' }))
  const USES = [
    say([-0.95, -0.4], 1.25, '挑一块蛋糕', '隔着玻璃挑蛋糕', 'think', '', 8, '像一栋小楼：四层海绵，三层奶油，屋顶是一颗草莓。', '每块旁边立着一张小卡，字比蛋糕还精致。', '店员戴着白手套，盒子系了两圈蓝丝带，又放进一小包冰。'),
    say([-1.95, -1.7], 1.1, '试吃和果子', '试吃这个季节的和果子', 'tea', 'cup', 8, '捏成了雪落在松枝上的样子，舍不得咬。', '甜味很轻，像有人小声说了句话。', '竹签上只有指甲盖大的一块，刚好够想一想。'),
    say([-1.95, 0.7], 1.1, '看匠人包点心', '看匠人包和果子', 'peer', '', 8, '五根手指，转三下，一朵菊花就开了。', '他抬头笑了一下，手没有停。'),
    say([0.6, -2.85], 1.2, '看蜜瓜', '看一只放在垫子上的蜜瓜', 'peer', '', 7, '网纹像手绘的，价签上的零数了两遍。', '听说一根藤上只留一只。它坐得很端正。', '店员说，今天下午四点，正好是它最甜的时候。'),
    say([1.95, -1.9], 1.1, '挑漆盒便当', '挑一份漆盒便当', 'hug', 'letter', 7, '九个格子，九种颜色，一格一个季节。', '玉子烧切口平得像尺子量过。', '包袱布打的结，拎起来正好不歪。'),
    { ...say([1.95, -0.4], 1.1, '等半价贴纸', '等店员贴半价贴纸', 'think', '', 9, '六点半，店员推着小车出来，大家装作只是路过。', '贴纸“啪”地一声贴上，三只手同时伸过来。', '抢到最后一盒，走路都轻了。'), when: (h) => h >= 18.5 && h < 21 }
  ]
  const B = { key: 'food', half, long, SOLID, SEATS, USES, song: 'tokyo.food' }
  if (typeof window === 'undefined') return B

  const pm = [-1, 1]; const Q = Math.PI / 2; const { sin, cos } = Math; const row = (n, fn) => { for (let i = 0; i < n; i++) fn(i - (n - 1) / 2, i) }
  const MARBLE = [0xc6ced6, 0xf6f8fa]; const PALE = [0xb4bec8, 0xe6ebf0]; const BRASS = [0xa8854a, 0xeed39a]; const NAVY = [0x18243e, 0x2f456c]; const COOL = 0xeaf4ff; const HONEY = 0xffe6b4; const WOOD = [0x8a6a4c, 0xc8a47e]
  const lit = (f, ...b) => f.as('glow', () => f.box(...b)); const small = (f, fn) => f.as('small', fn); const glass = (f, fn) => f.as('glass', fn)
  const sign = (f, t, x, y, z, w, h, bg, fg, more = {}) => f.sign({ t, at: [x, y, z], w, h, bg, fg, dots: 200, ...more })
  const style = {
    wall: MARBLE, trim: 0xc9a468, step: [0xaab4be, 0xdde4ea], nose: COOL, rail: 0xc9a468, upper: { kind: 'fins', n: 3, wall: 0xdfe6ec, trim: 0xc2a878 },
    lintel: (f) => { f.at(0, 0.6, -1.66, () => { f.box(1.6, 0.4, 0.03, NAVY, 0, 0, 0); sign(f, '食 品 街', 0, 0.03, 0.025, 1.1, 0.22, null, '#f3e2bc'); sign(f, 'B1  DEPACHIKA', 0, -0.13, 0.025, 0.7, 0.07, null, '#c9d6e6', { dim: true }) }); lit(f, 1.7, 0.02, 0.03, HONEY, 0, -0.52, -1.84) },
    side: (f, s) => f.at(s * 0.95, 0, 0, -s * Q, () => { row(7, (a) => f.box(0.01, 3.0, 0.012, 0xc9a468, -s * a * 0.55, -0.1, 0.006)); row(4, (a, i) => { const x = s * (0.75 - i * 0.8); const y = 0.95 - (1.3 - (0.75 - i * 0.8)) * 0.795; f.box(0.42, 0.56, 0.03, 0xc9a468, x, y, 0.01); f.box(0.38, 0.52, 0.02, NAVY, x, y, 0.02); sign(f, ['菓', '茶', '果', '膳'][i], x, y + 0.03, 0.034, 0.26, 0.28, null, '#f3e2bc'); lit(f, 0.3, 0.012, 0.03, HONEY, x, y + 0.31, 0.03) }) }),
    front: (f) => {
      f.box(2.62, 0.62, 0.08, NAVY, 0, 2.42, 2.31); f.box(2.62, 0.03, 0.1, BRASS, 0, 2.72, 2.32).box(2.62, 0.03, 0.1, BRASS, 0, 2.12, 2.32); f.as('glow', () => sign(f, '銀座 白雪屋', 0, 2.47, 2.37, 1.5, 0.26, null, '#edcf91')); sign(f, 'FOOD HALL　地下食品街', 0, 2.25, 2.36, 1.3, 0.1, null, '#fff0ca', { dim: true })
      for (const s of pm) { f.box(0.3, 2.7, 0.05, MARBLE, s * 1.14, 1.36, 2.24); f.box(0.03, 2.1, 0.05, BRASS, s * 0.985, 1.05, 2.25); f.at(s * 1.14, 1.15, 2.28, () => { f.box(0.22, 0.6, 0.02, 0xc9a468, 0, 0, 0); f.as('glow', () => f.box(0.19, 0.57, 0.02, [0xdce8f4, 0xffffff], 0, 0, 0.008)); sign(f,s>0?'膳':'菓',0,0,0.022,0.155,0.175,null,'#705331'); for(const y of [-0.202,0.202]) f.box(0.128,0.012,0.01,BRASS,0,y,0.022) }); f.at(s * 1.05, 0, 2.62, () => { f.box(0.24, 0.42, 0.24, NAVY, 0, 0.21, 0).box(0.25, 0.02, 0.25, BRASS, 0, 0.41, 0); f.ball(0.17, [0x27373b,0x748788], 0, 0.58, 0); f.ball(0.13, [0x27373b,0x748788], 0, 0.8, 0) }) }
      f.box(1.8, 0.02, 0.5, NAVY, 0, 0.052, 2.05); lit(f, 1.86, 0.03, 0.03, HONEY, 0, 2.08, 2.27)
    }
  }
  B.house = (f, v) => CellarWay.house(f, v, style)

  // a case of glass, w long, open to those who serve behind it; its inside is drawn by put(x, shelf height, i)
  function show (f, w, d, put, front = MARBLE) {
    const edge = [0x73969f, 0xcce3e6]; const lip = d / 2
    f.box(w - 0.09, 0.1, d - 0.09, NAVY, 0, 0.05, 0).box(w, 0.43, d, front, 0, 0.31, 0)
    f.box(w, 0.022, d, BRASS, 0, 0.105, 0).box(w + 0.02, 0.03, d + 0.02, BRASS, 0, 0.55, 0)
    small(f, () => {
      const flute = front === NAVY ? 0x40526a : 0xabb7c3
      row(Math.floor(w / 0.082), a => f.box(0.026, 0.39, 0.022, flute, a * 0.082, 0.32, lip - 0.002, 0, 0.63))
      for (const s of pm) row(6, a => f.box(0.022, 0.39, 0.024, flute, s * w / 2, 0.32, a * 0.073, 0, 0.63))
    })
    for (const s of pm) {
      for (const t of pm) {
        const x = s * (w / 2 - 0.022); const z = t * (lip - 0.019)
        f.box(0.062, 0.125, 0.06, BRASS, x, 0.063, z).box(0.024, 0.64, 0.023, BRASS, x, 0.89, z)
        for (const y of [0.605,1.17]) f.box(0.041, 0.075, 0.039, BRASS, x, y, z)
      }
      f.box(0.022, 0.038, d, BRASS, s * (w / 2 - 0.011), 1.215, 0)
      f.box(w, 0.04, 0.04, BRASS, 0, 1.215, s * (lip - 0.02))
      lit(f, w - 0.08, 0.015, 0.024, HONEY, 0, 1.188, s * (lip - 0.034))
    }
    f.box(w - 0.04, 0.02, d - 0.06, 0xffecd0, 0, 0.575, 0)
    f.box(w - 0.04, 0.016, 0.014, edge, 0, 0.9, d * 0.19)
    lit(f, w - 0.07, 0.01, 0.018, HONEY, 0, 0.887, d * 0.18)
    lit(f, w - 0.09, 0.014, 0.016, HONEY, 0, 0.082, lip - 0.04)
    glass(f, () => {
      f.box(w - 0.04, 0.014, d - 0.04, 0xc9e1ec, 0, 1.22, 0)
      f.box(w - 0.04, 0.012, d * 0.62, 0xe4f2fa, 0, 0.9, -d * 0.12)
      f.box(w, 0.62, 0.014, 0xdaeefa, 0, 0.89, lip)
      for (const s of pm) f.box(0.014, 0.62, d, 0xdaeefa, s * w / 2, 0.89, 0)
    })
    const n = Math.floor(w / 0.295)
    row(n, (a,i) => {
      const x = a * (w - 0.1) / n
      for (const k of [0,1]) {
        const y = k ? 0.91 : 0.587; const z = k ? -0.09 : 0.06
        f.box(0.205,0.009,0.18, k ? BRASS : NAVY, x,y,z)
        put(x, y + 0.005, i + k * 3, z)
      }
      small(f, () => f.box(0.1,0.05,0.006,0xfff9ec,x,0.61,lip-0.036,-0.3).box(0.06,0.008,0.007,0x6a7a90,x,0.615,lip-0.032,-0.3))
    })
  }
  const cake = (f, x, y, i, z) => { const k = i % 5; const CREAM = [0xeadfca, 0xfffaf0]
    if (k === 0) { f.box(0.11, 0.03, 0.09, [0xd9a860, 0xf2cf90], x, y + 0.016, z).box(0.11, 0.022, 0.09, CREAM, x, y + 0.042, z).box(0.11, 0.03, 0.09, [0xd9a860, 0xf2cf90], x, y + 0.068, z).box(0.112, 0.024, 0.092, CREAM, x, y + 0.095, z); f.rod(0.012,0.024,0.041,0xe03648,x,y+0.128,z); f.box(0.031,0.006,0.017,0x668948,x,y+0.15,z,0,0.56) } else if (k === 1) { f.rod(0.05, 0.05, 0.07, [0x3a2218, 0x7a4e36], x, y + 0.036, z); f.box(0.052,0.038,0.006,0x462821,x,y+0.085,z,0,0.28,0.44); f.rod(0.012,0.012,0.01,BRASS,x,y+0.076,z+0.022) } else if (k === 2) { f.dome(0.055, [0x3a6ea8, 0xa8d0f2], x, y + 0.012, z); f.rod(0.06, 0.06, 0.012, WOOD, x, y + 0.007, z); f.ball(0.012, 0xffffff, x, y + 0.072, z) } else if (k === 3) { f.rod(0.058, 0.046, 0.03, [0xc88a44, 0xeebc74], x, y + 0.016, z); for (let j = 0; j < 6; j++) f.rock(0.019,0.018,0.019, [0xe03648, 0x4a3a8a][j % 2], x + 0.03 * cos(j * 1.05), y + 0.043, z + 0.03 * sin(j * 1.05),{fine:0,rough:0.04}) } else { f.lathe([[0.042, 0], [0.05, 0.03], [0.03, 0.06], [0.036, 0.075], [0.012, 0.11], [0, 0.12]], [0xb08a4a, 0xf0dcb0], x, y, z); f.box(0.02, 0.006, 0.02, 0x5a8a5a, x, y + 0.122, z) } }
  const sweet = (f, x, y, i, z) => { const S = { winter: [0xffffff, 0xe03a4a, 0x4a7a5a], sakura: [0xf6b0c4, 0xffffff, 0x9cc76a], green: [0x9cc76a, 0xc8b0e4, 0xffffff], summer: [0x8ad0ec, 0xffffff, 0x5a94d0], autumn: [0xe88a3a, 0xc8402a, 0xf0c860] }[Season.now]; const c = S[i % 3]; f.box(0.13, 0.012, 0.13, NAVY, x, y + 0.006, z); if (i % 4 === 3) { for (const [k, t] of [0xf4a0b4, 0xffffff, 0x9cc76a].entries()) f.ball(0.024, t, x, y + 0.03, z + (k - 1) * 0.042); f.box(0.008, 0.008, 0.17, WOOD, x, y + 0.03, z) } else if (i % 4 === 2) f.box(0.08, 0.05, 0.06, [0x5a2a2a, 0x9a5a4a], x, y + 0.036, z).box(0.08, 0.012, 0.06, c, x, y + 0.066, z); else { f.egg(0.048, 0.034, 0.048, c, x, y + 0.038, z); for (let k = 0; k < 7; k++) f.rock(0.015, 0.014, 0.029, c, x + 0.03 * cos(k * 0.9), y + 0.05, z + 0.03 * sin(k * 0.9), {fine:0,rough:0.04,ry:Q-k*0.9}); f.ball(0.011, 0xffd84a, x, y + 0.072, z) } }
  const lunch = (f, x, y, i, z) => { const c = [0x14161e, 0x8a2430][i % 2]; f.box(0.18, 0.045, 0.16, c, x, y + 0.023, z); const F = [0xffffff, 0xf0b84a, 0xe8705a, 0x7aa85a, 0xc88a4a, 0xf4a8b8, 0x6a3a2a, 0xffe9b0, 0xd8503a]; for (let k = 0; k < 9; k++) f.box(0.046, 0.012, 0.04, F[(k * 2 + i * 5) % 9], x + (k % 3 - 1) * 0.055, y + 0.048, z + (Math.floor(k / 3) - 1) * 0.048) }

  B.build = (f) => {
    CellarWay.shell(f, B, { floor: MARBLE, wall: PALE, ceil: [0xccd4dc, 0xf4f7fa], trim: 0xc9a468 })
    f.as('room', () => {
      // a floor of pale stone with a star of blue in it, laid with lines of brass; light in coves
      small(f, () => { for (const s of pm) { f.box(0.012, 0.004, 7.6, 0xc9a468, s * 1.62, 0.002, 0).box(0.012, 0.004, 7.6, 0xc9a468, s * 1.56, 0.002, 0) } row(9, (a) => f.box(6.3, 0.003, 0.006, 0xb0bac4, 0, 0.0015, a * 0.9)) }); f.at(0, 0.006, 2.25, () => { const rose = Array.from({length:16},(_,i)=>{
        const r=i%2?0.115:i%4?0.324:0.508
        return [r*cos(i*Q/4),r*sin(i*Q/4)]
      })
      f.plate(rose,0.004,NAVY,0,0,0,-Q,0,0,0)
      f.rod(0.072,0.072,0.004,BRASS,0,0.003,0)
       f.ring(0.62, 0.012, 0xc9a468, 0, 0, 0, Q) })
      // Split veins run through the stone. Keep them fine enough to escape the ink pass.
      const vein = (x,z,r,scale) => f.at(x,0.004,z,r,scale,()=>{
        f.plate([[-0.63,0.18],[-0.28,0.06],[-0.17,0.075],[0.14,-0.04],[0.27,-0.04],[0.66,-0.24],[0.26,-0.057],[0.13,-0.053],[-0.03,-0.006],[-0.12,-0.05],[-0.35,-0.07],[-0.13,-0.041],[-0.05,0.002],[-0.18,0.057],[-0.29,0.05]],0.001,0xb0bfcc,0,0,0,-Q,0,0,0)
      })
      f.as('room',()=>row(8,(a,i)=>{
        for(const s of pm) {
          vein(s*(1.25+0.3*sin(i*3.4)),a*0.89,0.16+0.31*sin(i),0.92)
          vein(s*2.12,a*0.89+0.23,-0.15,0.49)
        }
        if(i>4) vein(0,a*0.89,0.29,1.1)
      }))
      // Recessed luminous reveals between longitudinal beams and transverse ribs.
      f.box(6.24,0.036,7.7,0x8c9cab,0,2.702,0)
      for(const s of pm) {
        f.box(0.32,0.12,7.6,MARBLE,s*2.98,2.56,0)
        lit(f,0.074,0.026,7.55,COOL,s*2.786,2.599,0)
        f.box(0.022,0.018,7.6,BRASS,s*2.83,2.5,0)
      }
      row(5,a=>{
        const z=a*1.5
        row(3,b=>{
          const x=b*1.86
          f.box(1.71,0.033,1.34,[0xbac6d2,0xe6ecf2],x,2.663,z)
          for(const s of pm){
            lit(f,1.72,0.014,0.036,COOL,x,2.659,z+s*0.688)
            lit(f,0.036,0.014,1.41,COOL,x+s*0.873,2.659,z)
          }
        })
      })
      row(6,a=>f.box(5.58,0.093,0.093,PALE,0,2.631,a*1.5))
      row(4,a=>{
        f.box(0.098,0.11,7.59,PALE,a*1.86,2.624,0)
        f.box(0.024,0.014,7.59,BRASS,a*1.86,2.567,0)
      })
      // the island of cakes, a case on each side, a ring of brass and small lamps over it
      for (const s of pm) f.at(s * 0.42, 0, -0.55, s * Q, () => show(f, 2.9, 0.6, (x, y, i, z) => cake(f, x, y, i + (s > 0 ? 2 : 0), z))); f.box(0.26, 1.22, 2.9, NAVY, 0, 0.61, -0.55).box(0.34, 0.03, 2.94, MARBLE, 0, 1.24, -0.55); f.at(0, 1.26, -0.55, () => { row(3, (a, i) => { f.rod(0.1, 0.03, 0.02, BRASS, 0, 0.13, a * 0.95); f.rod(0.02, 0.05, 0.12, BRASS, 0, 0.06, a * 0.95); for (let k = 0; k < 7 - i % 2; k++) f.ball(0.03, [[0xf0c0cc, 0xfff0f4], [0xc8dcc0, 0xf0f8e8], [0xc0cce8, 0xf0f4ff]][(k + i) % 3], 0.06 * cos(k) * (k < 5 ? 1 : 0.4), 0.17 + (k > 4 ? 0.045 : 0), a * 0.95 + 0.06 * sin(k)) }); for (const z of pm) { f.at(0, 0, z * 1.32, () => { f.box(0.2, 0.14, 0.16, NAVY, 0, 0.08, 0).box(0.022, 0.145, 0.165, 0xeed39a, 0, 0.08, 0).box(0.205, 0.145, 0.022, 0xeed39a, 0, 0.08, 0) }) } })
      f.at(0, 2.3, -0.55, () => { f.at(0, 0, 0, 0, [0.55, 1, 1.5], () => { f.ring(1, 0.02, 0xd9b878, 0, 0, 0, Q); f.as('glow', () => f.ring(0.97, 0.012, HONEY, 0, -0.015, 0, Q)) }); small(f, () => { for (let k = 0; k < 6; k++) f.rod(0.005, 0.005, 0.42, 0xc9a468, 0.55 * cos(k * 1.047), 0.2, 1.5 * sin(k * 1.047)) }); row(5, (a) => { small(f, () => f.rod(0.004, 0.004, 0.55, 0xc9a468, 0, 0.12, a * 0.55)); f.as('glow', () => f.egg(0.045, 0.06, 0.045, HONEY, 0, -0.2, a * 0.55)) }) })
      for(const s of pm) f.at(0,0,-0.55+s*1.45,s<0?2*Q:0,()=>{
        f.box(1.36,0.29,0.024,NAVY,0,0.317,0.01)
        for(const y of [0.184,0.45]) f.box(1.34,0.012,0.01,BRASS,0,y,0.027)
        sign(f,'銀 座　白 雪 屋',0,0.316,0.03,0.96,0.156,null,'#f3d59c')
        for(const x of pm) f.box(0.014,0.65,0.012,BRASS,x*0.102,0.888,0.013)
      })
      // the wall of sweets: a run of cases, a board of cypress for the one who makes them, drawers with the names of tea
      f.at(-2.72, 0, -0.7, Q, () => { f.at(0.6, 0, 0.2, () => show(f, 3.6, 0.5, (x, y, i, z) => sweet(f, x, y, i, z))); f.at(-1.86, 0, 0.2, () => { f.box(1.2, 0.86, 0.5, NAVY, 0, 0.44, 0).box(1.26, 0.05, 0.56, [0xc8a47e, 0xf0dcb8], 0, 0.9, 0); row(14,a=>f.box(0.024,0.79,0.023,0x3a4a62,a*0.081,0.44,0.25,0,0.65)); f.rod(0.09, 0.09, 0.025, NAVY, -0.36, 0.94, 0.06); for (let k = 0; k < 4; k++) f.ball(0.026, [0xffffff, 0xf4b0c0][k % 2], -0.36 + 0.045 * cos(k * 1.57), 0.97, 0.06 + 0.045 * sin(k * 1.57)); f.box(0.26, 0.02, 0.2, 0xffffff, 0.06, 0.935, 0.04); f.egg(0.035, 0.03, 0.035, 0xf4b0c0, 0.06, 0.965, 0.04); row(3, (a) => f.rod(0.007, 0.009, 0.16, WOOD, 0.34 + a * 0.04, 0.935, 0.05, Q)) })
        f.at(0, 0, -0.44, () => { f.box(5.0, 2.5, 0.05, NAVY, 0, 1.25, 0); row(12, (a, i) => row(3, (b, j) => { f.box(0.37, 0.25, 0.05, [0x24324a,0x45546b], a * 0.41, 1.72 + b * 0.29, 0.03); f.rod(0.014, 0.014, 0.03, 0xeed39a, a * 0.41, 1.66 + b * 0.29, 0.065, Q); if ((i + j) % 2) sign(f, ['煎茶', '玉露', '玄米茶', '番茶', '抹茶', '茎茶'][(i + j * 2) % 6], a * 0.41, 1.77 + b * 0.29, 0.057, 0.28, 0.09, null, '#f4d595') })); f.box(5.0, 0.03, 0.2, BRASS, 0, 2.2, 0.08); lit(f, 4.8, 0.02, 0.03, HONEY, 0, 2.18, 0.12); sign(f, '季 の 菓 子', 0.6, 2.36, 0.04, 1.3, 0.2, null, '#f3e2bc') }) })
      // the back: fruit, each on its own cushion, the melon in the middle under a small light
      f.at(0, 0, -3.5, () => { f.box(3.8, 0.9, 0.8, PALE, 0, 0.45, 0).box(3.86, 0.03, 0.84, BRASS, 0, 0.91, 0); row(43,a=>f.box(0.022,0.77,0.025,0xa5b3bf,a*0.087,0.46,0.4,0,0.65)); lit(f, 3.7, 0.012, 0.012, COOL, 0, 0.05, 0.41); f.box(3.9, 1.5, 0.05, NAVY, 0, 1.75, -0.36); row(25, (a) => f.box(0.012, 1.5, 0.02, 0x42516a, a * 0.155, 1.75, -0.325)); sign(f, '果 実', 0, 2.26, -0.3, 0.8, 0.24, null, '#f3e2bc')
        f.box(0.5, 0.16, 0.4, NAVY, 0, 1.0, 0.02); f.soft(0.38, 0.06, 0.32, 0.03, NAVY, 0, 1.11, 0.02); f.ball(0.135, [0x8aa85a, 0xd6e4a8], 0, 1.26, 0.02); small(f, () => { for (let k = 0; k < 4; k++) { f.ring(0.137, 0.003, 0xf0f6dc, 0, 1.26, 0.02, 0.79 * k, k * 0.8, 0) } }); f.rod(0.008, 0.008, 0.07, 0x5a7a3a, 0, 1.42, 0.02).rod(0.007, 0.007, 0.12, 0x5a7a3a, 0, 1.45, 0.02, 0, 0, Q); sign(f, '一玉 32,400円', 0, 0.985, 0.225, 0.42, 0.09, '#ffffff', '#22345a', { dim: true })
        for (const s of pm) { for (const [k, x] of [0.62, 0.98, 1.34, 1.68].entries()) { f.box(0.26, 0.05, 0.3, k % 2 ? WOOD : 0xffffff, s * x, 0.95, 0.05); const c = [[0xb8283a, 0xf07a6a], [0xe8a82a, 0xffe08a], [0x5a3a7a, 0x9a78c0], [0xe89a7a, 0xffd8c0]][(k + (s > 0 ? 2 : 0)) % 4]; if (c[0] === 0x5a3a7a) { for (let j = 0; j < 14; j++) f.ball(0.026, c, s * x + 0.05 * cos(j * 2.4) * (1 - j / 20), 1.08 - j * 0.004, 0.05 + 0.07 * sin(j * 2.4)) } else for (let j = 0; j < 4; j++) { f.ball(0.055, c, s * x + (j % 2 - 0.5) * 0.12, 1.02, 0.05 + (Math.floor(j / 2) - 0.5) * 0.13); f.rod(0.004, 0.004, 0.03, 0x4a3a2a, s * x + (j % 2 - 0.5) * 0.12, 1.08, 0.05 + (Math.floor(j / 2) - 0.5) * 0.13) } } f.at(s * 1.2, 1.5, -0.2, () => { f.box(1.2, 0.03, 0.22, BRASS, 0, 0, 0); lit(f, 1.1, 0.012, 0.02, HONEY, 0, -0.022, 0.08); row(6, (a, i) => { f.rod(0.04, 0.045, 0.16, [[0xc8702a, 0xf4b86a], [0xa83048, 0xe88a98], [0x7a9a4a, 0xc8dc90]][i % 3], a * 0.18, 0.1, 0); f.rod(0.042, 0.042, 0.02, 0xeed39a, a * 0.18, 0.19, 0) }) }) } })
      // lunches in lacquer, tea in tins behind them
      f.at(2.72, 0, -1.3, -Q, () => { f.at(0, 0, 0.2, () => show(f, 3.7, 0.5, (x, y, i, z) => { if (i % 1 === 0) lunch(f, x, y, i, z) }, NAVY)); f.at(0, 0, -0.44, () => { f.box(3.8, 2.5, 0.05, NAVY, 0, 1.25, 0); for (const y of [1.5, 1.86]) { f.box(3.6, 0.03, 0.2, BRASS, 0, y, 0.1); lit(f, 3.5, 0.012, 0.02, COOL, 0, y - 0.022, 0.18); row(17, (a, i) => { if ((i + Math.round(y * 3)) % 6 === 5) return; const c = [NAVY, [0x9aa8b8, 0xe4ebf2], [0x8a6a34, 0xe2c284], NAVY][(i * 3 + Math.round(y * 5)) % 4]; f.rod(0.062, 0.062, 0.17, c, a * 0.2, y + 0.1, 0.1); f.box(0.07, 0.06, 0.004, 0xffffff, a * 0.2, y + 0.1, 0.162) }) } sign(f, '御 膳', 0, 2.3, 0.04, 0.8, 0.24, null, '#f3d59c') }) })
      // a small counter where one drinks a cup, two stools; flowers by the way in
      f.at(2.62, 0, 2.55, -Q, () => { f.box(1.86, 0.98, 0.4, NAVY, 0, 0.5, 0).box(1.94, 0.05, 0.62, MARBLE, 0, 1.01, 0.06).box(1.94, 0.015, 0.63, BRASS, 0, 0.98, 0.06); lit(f, 1.8, 0.014, 0.014, HONEY, 0, 0.95, 0.24); f.box(0.36, 0.3, 0.26, BRASS, 0.62, 1.19, -0.04).rod(0.04, 0.04, 0.05, 0x22345a, 0.62, 1.37, -0.04); for (const s of [-0.4, 0.18]) { f.rod(0.07, 0.06, 0.012, 0xffffff, s, 1.045, 0.16); f.lathe([[0.02, 0], [0.036, 0.03], [0.04, 0.05]], 0xffffff, s, 1.05, 0.16); f.rod(0.034, 0.034, 0.004, 0x9ab84a, s, 1.092, 0.16) } sign(f, '茶 と 菓子', 0, 1.9, -0.52, 1.0, 0.2, null, '#22345a') }); for (const z of [2.15, 2.95]) f.at(1.9, 0, z, () => { f.soft(0.34, 0.08, 0.34, 0.03, NAVY, 0, 0.6, 0); f.rod(0.02, 0.02, 0.54, BRASS, 0, 0.29, 0); f.rod(0.15, 0.16, 0.02, BRASS, 0, 0.012, 0); f.ring(0.12, 0.009, 0xc9a468, 0, 0.22, 0, Q) })
      f.at(-2.62, 0, 3.05, () => { f.box(0.7, 0.5, 0.7, PALE, 0, 0.25, 0).box(0.72, 0.02, 0.72, BRASS, 0, 0.51, 0); f.lathe([[0.08, 0], [0.16, 0.12], [0.15, 0.24], [0.07, 0.34], [0.1, 0.4]], [0xb8c8d8, 0xffffff], 0, 0.52, 0); for (let k = 0; k < 5; k++) { const a = k * 2.4; const h = 1.2 + (k * 5 % 4) * 0.13; f.tube([[0, 0.9, 0], [0.08 * cos(a), 1.08, 0.08 * sin(a)], [0.24 * cos(a), h, 0.24 * sin(a)]], 0.008, 0x60707a); for (let j = 0; j < 5; j++) f.egg(0.045, 0.018, 0.03, [[0xd4dff0, 0xffffff], [0xc4ccd2, 0xf3f4f6]][k % 2], 0.24 * cos(a) + 0.045 * cos(j * 1.257), h, 0.24 * sin(a) + 0.045 * sin(j * 1.257), 0.3, -j * 1.257) } })
      sign(f, '本日もご来店ありがとうございます', 1.75, 1.75, long - 0.05, 1.3, 0.12, null, '#22345a', { dim: true, ry: 2 * Q })
    })
  }
  B.move = (g) => { // those who serve, those who choose
    if (typeof document === 'undefined') return () => {}
    g.userData.passes = true; const people = Crowd.indoors([{ x: -2.95, z: 0.95, kind: 'cook', y: 0, yaw: Q }, { x: -2.95, z: -1.9, kind: 'clerk', y: 0, yaw: Q }, { x: 2.95, z: -1.5, kind: 'clerk', y: 0, yaw: -Q }, { x: 1.35, z: -2.1, kind: 'phone', y: 0, yaw: Q, scale: 0.95 }, { x: -1.35, z: 0.5, kind: 'phone', y: 0, yaw: Q, scale: 0.92 }, { x: -0.8, z: -2.75, kind: 'phone', y: 0, yaw: Math.PI, scale: 0.97 }]); g.add(people)
    return () => { if (g.parent && g.parent.visible) people.updateTime() }
  }
  return B
})()
if (typeof module !== 'undefined') module.exports = FoodHall; else window.FoodHall = FoodHall
