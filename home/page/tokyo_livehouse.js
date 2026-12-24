// A tiny live house under Akihabara, after the ones where idols sing five nights a week: a low black room, a stage a knee high, coloured
// beams, a wall of light, a rail one leans on, a table with towels and instant photos. The three on the stage are our own: ほしくず☆トリオ.
/* global Ads, CellarWay, Crowd, Folk, Shapes, THREE */
'use strict'
const LiveHouse = (() => {
  const half = 3.6; const long = 4.4; const STAGE = 0.56; const BPM = 152
  const SOLID = [[0, -3.35, 3.6, 1.15], [0, -2.0, 2.9, 0.06], [2.5, 3.5, 0.85, 0.24], [-2.62, 3.0, 0.26, 0.95], [3.0, 1.2, 0.46, 0.62], [-3.36, -1.5, 0.24, 0.3], [3.36, -1.5, 0.24, 0.3], [-3.34, 0.6, 0.24, 0.9]] // stage, rail, goods, drinks, the desk of the sound man, loudspeakers, lockers
  const say = (at, from, what, does, pose, item, secs, ...told) => ({ at, from, say: what, does: '在秋叶原的地下小剧场' + does, pose, item, secs, told })
  const SEATS = [2.6, 3.3].map((z) => ({ at: [-2.02, 0.6, z], look: [-1, 0], say: '坐到饮料台前', does: '坐在秋叶原地下小剧场的饮料台前听歌', pose: 'sit+tea', item: 'soda' }))
  const USES = [
    say([0, -1.9], 1.5, '挥荧光棒', '第一排挥荧光棒', 'wave', 'stick', 12, '副歌一到，整个地下室变成了一片蓝色的海。', '挥反了方向，旁边的人也跟着反了。', '她朝这边比了个星星。是朝这边吧？', '手酸了，换一只手，歌还没完。'),
    say([-1.6, -0.6], 1.3, '打 call', '跟着大家打 call', 'kungfu', '', 10, '“超——绝——可爱——！”喊完发现只剩自己在喊。', '节拍踩准了，地板在脚底下跳。', '学会了一整套手势，睡一觉大概就忘了。'),
    say([2.4, 3.2], 1.4, '拍立得合影', '和偶像拍了一张拍立得', 'wave', '', 7, '数到三，她比耶，圆眼镜反光了。', '照片慢慢显出来：三个人笑，一个人闭眼。', '她在白边上写了日期，还画了一颗萝卜。'),
    say([3.0, 3.2], 1.2, '买应援毛巾', '周边桌前买毛巾', 'hug', '', 6, '蓝色的，绣着“ほしくず”。', '最后一条，桌子后面的人比我还高兴。'),
    say([-2.62, 2.2], 1.35, '换一杯饮料', '用票根换了一杯汽水', 'tea', 'soda', 7, '一枚代币，一杯橘子汽水，冰块跟着鼓点跳。', '杯底粘着一张手写的“今天也谢谢你来”。'),
    say([-3.2, 0.6], 1.3, '存包', '储物柜前存包', 'pick', '', 5, '四位密码，设成了首演那天。', '柜子里有上一个人忘下的一片亮片。'),
    say([2.6, 1.2], 1.2, '看调音台', '调音台旁边看推子', 'peer', '', 6, '推子上贴着小纸条：“吉他↑ 笑声↑↑”。', '红灯跳一下，心也跳一下。')
  ]
  const L = { key: 'live', half, long, SOLID, SEATS, USES, song: 'tokyo.live', STAGE, BPM }
  if (typeof document === 'undefined' && typeof window === 'undefined') return L

  const BLUE = 0x4fc8ff; const GOLD = 0xffd84a; const MINT = 0x55f0c0; const ROSE = 0xff5aa8; const BLACK = [0x120f1e, 0x231d38]; const INK = 0x0c0a16; const STEEL = 0x6d7890; const TEAM = [BLUE, GOLD, MINT]
  const pm = [-1, 1]; const Q = Math.PI / 2; const row = (n, fn) => { for (let i = 0; i < n; i++) fn(i - (n - 1) / 2, i) }
  const lit = (f, ...b) => f.as('glow', () => f.box(...b)); const small = (f, fn) => f.as('small', fn)
  const poster = (f, x, y, z, w, h, bg, big, line, fg = '#ffffff') => { f.box(w + 0.03, h + 0.03, 0.012, INK, x, y, z - 0.004); f.sign({ t: big, at: [x, y, z + 0.006], w, h, bg, fg, kind: 'poster', sub: line, dots: 220 }) }
  const star = (f, r, c, ...at) => f.as('glow', () => f.star(r, c, ...at))
  const style = {
    wall: [0x1b1630, 0x2e2750], trim: 0x8a5cff, step: [0x2a2440, 0x3b3358], nose: ROSE, rail: STEEL, upper: { kind: 'punched', n: 3, wall: 0x9aa6b8, trim: 0x46506a },
    boards: (v) => (window.Ads ? [Ads.tenant()] : []),
    lintel: (f) => { f.at(0, 0.62, -1.66, () => { f.box(1.7, 0.46, 0.05, INK, 0, 0, 0); f.sign({ t: 'B1F LIVE STAGE', at: [0, 0.03, 0.035], w: 1.56, h: 0.3, bg: null, fg: '#8feaff', dots: 180 }); lit(f, 1.6, 0.025, 0.03, ROSE, 0, -0.19, 0.03) }); lit(f, 0.05, 0.05, 0.6, BLUE, -0.8, -0.52, -2.2); lit(f, 0.05, 0.05, 0.6, ROSE, 0.8, -0.52, -2.2) },
    side: (f, s) => f.at(s * 0.95, 0, 0, -s * Q, () => { // bills pasted down the stair, one lower than the other, and a line of light above them
      const own = [['ほしくず☆トリオ', '毎週金曜 19:00', '#2b6fd8'], ['生誕祭', 'ひかり 二十歳', '#e0489a'], ['新曲発売', '「夜明けのソーダ」', '#16a88a'], ['対バン', '全六組 出演', '#e8a21c'], ['物販あり', '終演後 すぐ', '#6a48d8'], ['初めての方', 'ドリンク代のみ', '#d8433c']]
      row(6, (a, i) => { const z = a * 0.6; const y = 0.55 - (i + 0.5) * 0.53; const k = own[(i + (s > 0 ? 3 : 0)) % 6]; const x = -s * z * -1; if (z > 1.2) return; poster(f, x, (0.05 - (1.3 + z * 1) * 0 + (z - 1.3) * 0.795) + 1.35, 0.02, 0.44, 0.62, k[2], k[0], k[1]) })
      f.turn(s * -0.65, 1.02, 0.03, 0, 0, s * 0.672, () => lit(f, 4.4, 0.035, 0.03, s > 0 ? BLUE : ROSE, 0, 0, 0))
    }),
    front: (f, v) => {
      f.box(2.5, 0.64, 0.1, INK, 0, 2.42, 2.32); f.sign({ t: '地下劇場 ほしくず座', at: [0, 2.47, 2.39], w: 2.3, h: 0.36, bg: null, fg: '#ffffff', dots: 200 }); lit(f, 2.44, 0.035, 0.04, ROSE, 0, 2.72, 2.36); lit(f, 2.44, 0.035, 0.04, BLUE, 0, 2.13, 2.36)
      row(12, (a, i) => f.as('glow', () => f.ball(0.032, TEAM[i % 3], a * 0.2, 2.2, 2.4))); star(f, 0.16, GOLD, -1.0, 2.86, 2.36, 0, 0, 0.2); star(f, 0.12, ROSE, 1.05, 2.8, 2.36, 0, 0, -0.3)
      f.at(1.14, 0, 2.23, () => { f.box(0.3, 1.3, 0.05, INK, 0, 1.3, 0.02); f.sign({ t: '本日公演', at: [0, 1.3, 0.05], w: 0.25, h: 1.2, bg: '#e0489a', fg: '#ffffff', down: true }) })
      f.at(-1.14, 0, 2.23, () => { f.box(0.3, 1.3, 0.05, INK, 0, 1.3, 0.02); f.sign({ t: '当日券あり', at: [0, 1.3, 0.05], w: 0.25, h: 1.2, bg: '#2b6fd8', fg: '#ffffff', down: true }) })
      f.at(1.0, 0, 2.75, -0.35, () => { f.box(0.46, 0.78, 0.04, [0x5a3a26, 0x8a5c3c], 0, 0.45, 0, -0.16); f.sign({ t: '開場 18:30', at: [0, 0.6, 0.05], w: 0.38, h: 0.16, bg: '#20303a', fg: '#ffffff', dim: true }); f.sign({ t: '地下へどうぞ', at: [0, 0.38, 0.09], w: 0.38, h: 0.14, bg: '#20303a', fg: '#ffd84a', dim: true }) })
      f.box(1.7, 0.02, 0.5, [0x3a2f66, 0x4c3f86], 0, 0.052, 2.05)
    }
  }
  L.house = (f, v) => CellarWay.house(f, v, style)

  L.build = (f) => { // the room, in its own measure: the stage at -z
    CellarWay.shell(f, L, { floor: [0x191428, 0x241e38], wall: BLACK, ceil: 0x0e0b18, trim: 0x3a2f66 })
    f.as('room', () => {
      small(f, () => { row(9, (a) => f.box(0.012, 0.004, 6.6, 0x352c52, a * 0.8, 0.003, 1.1)); row(8, (a) => f.box(7.1, 0.004, 0.012, 0x352c52, 0, 0.003, 1.0 + a * 0.84)) })
      // the stage: black boards, a lip of lights, two steps beside it, monitors
      f.box(7.2, STAGE, 2.3, [0x16122a, 0x2a2348], 0, STAGE / 2, -3.35).box(7.2, 0.03, 2.34, [0x3b325c, 0x4a4072], 0, STAGE, -3.35); small(f, () => row(9, (a) => f.box(7.1, 0.004, 0.01, 0x2a2348, 0, STAGE + 0.017, -3.35 + a * 0.25)))
      row(24, (a, i) => lit(f, 0.22, 0.07, 0.03, TEAM[i % 3], a * 0.29, STAGE - 0.1, -2.18)); lit(f, 7.1, 0.02, 0.03, 0xffffff, 0, STAGE + 0.01, -2.18)
      for (const x of [-1.7, 0, 1.7]) f.at(x, STAGE, -2.42, () => { f.box(0.52, 0.2, 0.26, INK, 0, 0.12, 0, 0.5); small(f, () => row(5, (a) => f.box(0.46, 0.012, 0.012, STEEL, 0, 0.13 + a * 0.03, -0.1 + a * 0.016, 0.5))) })
      f.sign({ t: '★', at: [0, STAGE + 0.03, -3.0], w: 0.12, h: 0.12, bg: null, fg: '#ffffff', dim: true })
      // the wall of light behind them: frames, the name, stars; its bars dance (move, below)
      f.at(0, STAGE, -4.32, () => { f.box(6.6, 2.0, 0.08, INK, 0, 1.06, 0); for (const s of pm) lit(f, 0.05, 2.0, 0.05, ROSE, s * 3.3, 1.06, 0.04); lit(f, 6.6, 0.05, 0.05, BLUE, 0, 2.05, 0.04); f.sign({ t: 'ほしくず☆トリオ', at: [0, 1.56, 0.07], w: 3.9, h: 0.62, bg: null, fg: '#ffffff', dots: 240 }); star(f, 0.3, GOLD, -2.5, 1.55, 0.08, 0, 0, 0.2); star(f, 0.3, MINT, 2.5, 1.55, 0.08, 0, 0, -0.2); row(16, (a, i) => star(f, 0.05 + (i % 3) * 0.02, [0xffffff, BLUE, ROSE][i % 3], a * 0.4, 1.95 - ((i * 7) % 5) * 0.03, 0.07, 0, 0, i)) })
      // towers of loudspeakers, the rig under the ceiling
      for (const s of pm) f.at(s * 3.36, 0, -1.5, -s * 0.35, () => { f.box(0.5, 2.3, 0.52, INK, 0, 1.15, 0); for (const [y, r] of [[0.36, 0.19], [0.82, 0.19], [1.3, 0.13], [1.64, 0.13], [1.98, 0.08]]) { f.ring(r, 0.022, STEEL, 0, y, 0.27); f.rod(r * 0.88, r * 0.88, 0.02, [0x1c1830, 0x2f2a48], 0, y, 0.265, Q); f.ball(r * 0.34, 0x2f2a48, 0, y, 0.265) } })
      for (const z of [-2.5, -0.4]) { for (const d of [0, 0.18]) f.box(6.9, 0.035, 0.035, STEEL, 0, 2.58 - d, z); small(f, () => row(30, (a, i) => f.box(0.012, 0.25, 0.012, STEEL, a * 0.23, 2.49, z, 0, 0, i % 2 ? 0.8 : -0.8))) }
      row(8, (a, i) => { const c = [ROSE, BLUE, GOLD, MINT][i % 4]; f.at(a * 0.84, 2.36, -2.5, () => { f.rod(0.085, 0.1, 0.2, INK, 0, 0, 0, 0.5); f.as('glow', () => f.rod(0.075, 0.075, 0.02, c, 0, -0.09, 0.05, 0.5)) }) })
      // the rail before the stage, with a pad to lean on
      f.box(5.8, 0.09, 0.1, [0x3b325c, 0x57498a], 0, 1.02, -2.0); row(9, (a) => f.rod(0.022, 0.022, 1.0, STEEL, a * 0.7, 0.5, -2.0)); f.box(5.8, 0.03, 0.03, STEEL, 0, 0.5, -2.0)
      // goods: a table with towels, fans, light sticks, photos on a line
      f.at(2.5, 0, 3.5, () => {
        f.box(1.68, 0.72, 0.46, [0x5a3fb0, 0x7a5ce0], 0, 0.36, 0).box(1.74, 0.04, 0.52, 0xffffff, 0, 0.74, 0); f.sign({ t: '物販 GOODS', at: [0, 0.42, -0.24], w: 1.2, h: 0.24, bg: null, fg: '#ffffff', ry: 2 * Q })
        row(3, (a, i) => { f.box(0.26, 0.05, 0.18, TEAM[i], -0.56 + i * 0.29, 0.785, -0.08).box(0.26, 0.05, 0.18, TEAM[(i + 1) % 3], -0.56 + i * 0.29, 0.835, -0.08) }); row(6, (a, i) => { f.rod(0.016, 0.016, 0.1, 0xffffff, 0.32 + i * 0.07, 0.81, -0.1); f.as('glow', () => f.rod(0.014, 0.014, 0.2, TEAM[i % 3], 0.32 + i * 0.07, 0.95, -0.1)) })
        f.at(0, 0, 0.72, 2 * Q, () => { f.box(2.0, 0.012, 0.012, STEEL, 0, 1.92, 0.03); row(9, (a, i) => { f.box(0.17, 0.21, 0.008, 0xffffff, a * 0.21, 1.79, 0.03, 0, 0, (i % 3 - 1) * 0.06); f.box(0.14, 0.14, 0.004, [TEAM[i % 3], 0xffe6d8], a * 0.21, 1.81, 0.036, 0, 0, (i % 3 - 1) * 0.06) }); f.sign({ t: 'チェキ 一枚 千円', at: [0, 1.5, 0.03], w: 1.2, h: 0.2, bg: '#ffffff', fg: '#e0489a', dim: true }); lit(f, 2.0, 0.03, 0.04, GOLD, 0, 2.06, 0.03) })
      })
      // drinks for a token
      f.at(-2.62, 0, 3.0, Q, () => {
        f.box(1.86, 0.98, 0.46, [0x2a2348, 0x3b325c], 0, 0.49, 0).box(1.96, 0.05, 0.56, [0x8a5cff, 0xb79aff], 0, 1.0, 0); lit(f, 1.8, 0.03, 0.02, BLUE, 0, 0.9, 0.25); f.sign({ t: 'DRINK', at: [0, 0.5, 0.24], w: 1.0, h: 0.34, bg: null, fg: '#8feaff' })
        f.at(0, 0, -0.86, () => { f.box(1.9, 1.5, 0.12, INK, 0, 1.4, 0); for (const y of [1.0, 1.42, 1.84]) { f.box(1.86, 0.03, 0.2, STEEL, 0, y, 0.12); lit(f, 1.8, 0.02, 0.02, [ROSE, BLUE, MINT][Math.round((y - 1) / 0.42)], 0, y + 0.03, 0.03); row(11, (a, i) => { const c = [0xe5533d, 0x3a8fd0, 0xf2a32c, 0x4aa66a, 0xb48ae0][(i + Math.round(y * 5)) % 5]; f.rod(0.036, 0.036, 0.2, c, a * 0.165, y + 0.12, 0.14); f.rod(0.014, 0.028, 0.07, 0xffffff, a * 0.165, y + 0.255, 0.14) }) } })
        row(3, (a, i) => { f.as('glass', () => f.rod(0.05, 0.04, 0.15, 0xd4ecf6, 0.35 + a * 0.18, 1.1, 0.08)); f.rod(0.042, 0.034, 0.1, [0xf2a32c, 0x55c890, 0xe0609a][i], 0.35 + a * 0.18, 1.08, 0.08); f.box(0.008, 0.2, 0.008, 0xffffff, 0.37 + a * 0.18, 1.16, 0.08, 0, 0, -0.2) }); f.box(0.24, 0.16, 0.16, 0xffd84a, -0.6, 1.1, 0); f.sign({ t: 'ドリンク券', at: [-0.6, 1.1, 0.085], w: 0.22, h: 0.09, bg: null, fg: '#5a3fb0', dim: true })
      })
      for (const z of [2.6, 3.3]) f.at(-2.02, 0, z, () => { f.rod(0.16, 0.16, 0.05, ROSE, 0, 0.6, 0); f.rod(0.02, 0.02, 0.56, STEEL, 0, 0.3, 0); f.rod(0.14, 0.15, 0.02, STEEL, 0, 0.012, 0) })
      // the sound man's desk, lockers, bills on the walls
      f.at(3.0, 0, 1.2, -Q, () => { f.box(1.2, 0.86, 0.7, INK, 0, 0.43, 0).box(1.24, 0.06, 0.78, [0x2a2348, 0x3b325c], 0, 0.9, 0, 0.14); small(f, () => row(14, (a, i) => { f.box(0.012, 0.012, 0.36, INK, a * 0.078, 0.94, -0.02, 0.14); f.box(0.04, 0.03, 0.05, 0xffffff, a * 0.078, 0.95, -0.12 + (i * 5 % 7) * 0.035, 0.14); lit(f, 0.02, 0.012, 0.02, [MINT, MINT, GOLD, ROSE][(i * 3) % 4], a * 0.078, 0.975, -0.24, 0.14) })); f.box(0.5, 0.32, 0.03, INK, 0.3, 1.2, -0.3); lit(f, 0.46, 0.28, 0.01, 0x3fd0e8, 0.3, 1.2, -0.28) })
      f.at(-3.55, 0, 0.6, Q, () => { f.box(1.76, 1.84, 0.4, [0x3a3560, 0x57508a], 0, 0.92, 0.22); row(5, (a, i) => row(4, (b, j) => { f.box(0.32, 0.42, 0.02, (i + j) % 4 ? [0x6a62a0, 0x8a82c4] : [ROSE, 0xff9acb], a * 0.345, 0.94 + b * 0.45, 0.43); small(f, () => f.box(0.04, 0.05, 0.02, GOLD, a * 0.345 + 0.11, 0.94 + b * 0.45, 0.445)) })) })
      for (const [x, z, a, w, h, bg, t, u] of [[-3.58, -0.75, Q, 0.7, 1.0, '#2b6fd8', '夜明けのソーダ', '新曲'], [3.58, -0.4, -Q, 0.7, 1.0, '#e0489a', '生誕祭', '八月十日'], [3.58, 2.4, -Q, 0.6, 0.86, '#16a88a', 'ワンマン公演', '満員御礼'], [3.58, 3.1, -Q, 0.5, 0.7, '#e8a21c', '撮影禁止', '目に焼きつけて']]) f.at(x, 0, z, a, () => poster(f, 0, 1.55, 0.02, w, h, bg, t, u))
      for (const s of pm) lit(f, 0.04, 0.04, 6.2, s > 0 ? BLUE : ROSE, s * 3.55, 2.62, 1.1)
      f.at(-1.5, 0, long - 0.06, 2 * Q, () => { f.box(0.8, 1.0, 0.03, 0xffffff, 0, 1.55, 0.01); f.sign({ t: '本日のセットリスト', at: [0, 1.94, 0.03], w: 0.72, h: 0.13, bg: null, fg: '#e0489a', dim: true }); ['夜明けのソーダ', '三等星', '改札で待ってて', '雨のちペンライト', 'ほしくずマーチ'].forEach((t, i) => f.sign({ t: `${i + 1} ${t}`, at: [0, 1.77 - i * 0.14, 0.03], w: 0.7, h: 0.11, bg: null, fg: '#2a2348', dim: true })) })
    })
  }

  // ----- what moves: the three, the beams, the bars on the wall, the crowd with its light sticks -----
  const CROWD = Array.from({ length: 16 }, (_, i) => { const back = Math.floor(i / 6); const x = ((i % 6) - 2.5) * 0.92 + Math.sin(i * 5.3) * 0.16; return { x, z: -1.46 + back * 0.74 + Math.sin(i * 3.7) * 0.12, kind: 'phone', y: 0, yaw: Math.PI, scale: 0.74 + (i % 4) * 0.025 } }).filter(({ x }) => Math.abs(x) > 0.62) // a way left free in the middle, so that one sees the stage
  L.move = (g) => {
    if (typeof document === 'undefined') return () => {}
    g.userData.passes = true; const people = Crowd.indoors([...CROWD, { x: 2.5, z: 3.95, kind: 'clerk', y: 0, yaw: Math.PI }, { x: -3.12, z: 3.0, kind: 'clerk', y: 0, yaw: Q, figure: 'clerk' }]); g.add(people)
    const stage = new THREE.Group(); g.add(stage); const face = Folk.riders(stage, [['idolblue', -1.25, -3.15, STAGE], ['idolgold', 0, -2.95, STAGE], ['idolmint', 1.25, -3.15, STAGE]], 3); const girls = stage.children.slice()
    const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), transparent: o < 1, opacity: o, depthWrite: o === 1, blending: o < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide })
    const beams = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.42, 3.1, 14, 1, true).translate(0, -1.55, 0), glow([ROSE, BLUE, GOLD, MINT][i % 4], 0.1)); m.position.set((i - 3.5) * 0.84, 2.3, -2.46); m.renderOrder = 7; g.add(m); return m })
    const bars = Array.from({ length: 30 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1, 0.03).translate(0, 0.5, 0), glow([BLUE, 0x7a8cff, ROSE, GOLD, MINT][Math.floor(i / 6)])); m.position.set((i - 14.5) * 0.21, STAGE + 0.12, -4.24); g.add(m); return m })
    const sticks = CROWD.map((p, i) => { const h = new THREE.Group(); h.position.set(p.x + 0.17, 1.72 * p.scale, p.z - 0.1); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.42, 6).translate(0, 0.2, 0), glow(TEAM[i % 5 < 3 ? 0 : i % 3])); h.add(m); g.add(h); return h })
    let last = 0
    return (t, dt, night) => {
      if (!g.parent || !g.parent.visible) return; const now = Date.now() / 1000; const beat = now * BPM / 60; people.updateTime(); face(t, dt, 0); if (now - last < 0.02) return; last = now
      const hop = Math.abs(Math.sin(beat * Math.PI)); const turn = Math.floor(beat / 32) % 3
      girls.forEach((c, i) => { const u = beat * Math.PI / 4; c.position.x = (i - 1) * 1.25 + 0.16 * Math.sin(u + i * 0.5); c.position.y = STAGE + 0.07 * hop; c.position.z = (i === turn ? -2.75 : -3.2) * 0.12 + c.position.z * 0.88; c.rotation.z = 0.07 * Math.sin(u * 2 + i * 0.6); c.scale.y = 1 - 0.03 * (1 - hop) })
      beams.forEach((m, i) => { m.rotation.z = 0.5 * Math.sin(now * 0.9 + i * 0.7); m.rotation.x = -0.12 + 0.42 * Math.sin(now * 0.6 + i * 1.3); m.material.opacity = 0.07 + 0.09 * Math.max(0, Math.cos(beat * Math.PI + (i % 2) * Math.PI)) })
      bars.forEach((m, i) => { m.scale.y = 0.08 + 0.5 * Math.abs(Math.sin(beat * Math.PI * 0.5 + i * 1.7) * Math.sin(now * 2.3 + i * 0.9)) })
      sticks.forEach((h, i) => { h.rotation.z = 0.62 * Math.sin(beat * Math.PI / 2 + (i % 4) * 0.12); h.rotation.x = -0.25 })
    }
  }
  return L
})()
if (typeof module !== 'undefined') module.exports = LiveHouse; else window.LiveHouse = LiveHouse
