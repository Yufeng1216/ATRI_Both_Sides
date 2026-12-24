// The small corners of Tokyo that make it Tokyo: police boxes, coin parking, a building site behind barriers shaped like animals, the
// window where a shrine writes its red seals, a kiosk of station lunches at every station (each ward its own), what a season puts up in
// a square, and one spot in most wards that changes with the hour: rubbish under its net and crows, deliveries, a lunch stand, a
// sweet-potato or shaved-ice cart, an oden stall till late. Where they stand: tokyo_sites.js. The numbers and words are for node too.
/* global Crowd, Season, Shapes, Shitamachi, Sites, WeatherShow */
'use strict'
const Corners = (() => {
  const C = {}
  // the hours of the spot that changes: [what, from, till]
  C.HOURS = [['crows', 5, 9], ['goods', 9, 11], ['lunch', 11, 14.5], ['cart', 14.5, 18], ['oden', 18, 29]]
  C.at = (h) => (C.HOURS.find(([, a, b]) => (h >= a && h < b) || (h + 24 >= a && h + 24 < b)))[0]
  // station lunches, one for each ward: its name, what is in it, two colours of its wrapper
  C.LUNCH = {
    asakusa: ['雷門すき焼き弁当', '牛肉、豆腐和半颗溏心蛋', 0xd8352a, 0xffd27a], ueno: ['パンダいなり弁当', '两只用海苔贴出眼睛的熊猫稻荷寿司', 0x2a2d36, 0xffffff], akihabara: ['電気街カツサンド', '切得方方正正的炸猪排三明治', 0x1c5fc4, 0xffe14a], ikebukuro: ['ふくろう鶏めし', '酱油鸡肉饭，海苔拼成一只猫头鹰', 0x8a5a2e, 0xf6d9a0],
    shinjuku: ['大江戸のり弁', '炸鱼、竹轮和铺满整盒的海苔', 0x1d2b4c, 0xff6a9a], harajuku: ['花いろ手まり寿司', '六颗颜色都不一样的手鞠寿司', 0xe87aa8, 0xfff0f5], shibuya: ['ハチ公おむすび', '三个饭团，其中一个长着耳朵', 0xe8b23a, 0x6a4a32], odaiba: ['東京湾あさりめし', '蛤蜊饭，还附一小包海苔', 0x2a86b8, 0xd9f2fa],
    roppongi: ['夜景ローストビーフ', '码得像屋顶一样的烤牛肉', 0x1c2030, 0xd2a860], ginza: ['銀座幕の内', '九宫格，每格都像一道小菜', 0x24324e, 0xe6c988], beika: ['探偵のカツ丼', '炸猪排盖饭，盒底写着谜题', 0x3a6ea8, 0xf2f2ee], ryogoku: ['横綱ちゃんこ弁当', '加热绳一拉就冒热气的力士锅', 0x5a3a7a, 0xf4e2b8]
  }
  const say = (at, from, what, does, pose, item, secs, told, when) => ({ at, from, say: what, does, pose, item, secs, told, ...(when ? { when } : {}) })
  const slot = (name) => (h) => C.at(h) === name
  // what one does at each, in its own measure; {ward}: where that is. Those with `when` only at their hours
  const USES = {
    koban: [say([0, 1.25], 1.35, '问路', '在{ward}的派出所问路', 'think', '', 7, ['巡警在地图上画了一条线，又画了一只猫当路标。', '“直走，第二个红绿灯左转。”他说完自己也数了一遍。', '桌上那盆仙人掌也戴着一顶小警帽。']), say([0.95, 1.15], 1.0, '交失物', '在{ward}的派出所交一只捡到的手套', 'write', 'letter', 7, ['表格上要写在哪里捡的、几点几分。你写得很认真。', '抽屉里已经有七只手套，全是左手的。', '“谢谢您特意送来。”巡警敬了个礼。'])],
    parking: [say([-1.5, 1.2], 1.2, '看收费牌', '在{ward}的投币停车场研究收费牌', 'peer', '', 6, ['二十分钟三百円，夜里封顶五百。字比车还多。', '空位还有一个，“空”字亮着绿光。', '算了半天，还是电车便宜。'])],
    works: [say([0, 1.15], 1.4, '和围栏动物打招呼', '在{ward}的工地前和动物围栏打招呼', 'wave', '', 5, ['猴子、青蛙、兔子，一只接一只抱着横杆。', '最右边那只的笑脸被贴了一片创可贴。', '牌子上的工人在鞠躬：给您添麻烦了。']), say([1.2, 1.15], 1.0, '从小窗看工地', '在{ward}的工地围挡小窗前往里看', 'peer', '', 6, ['挖掘机的铲斗里停着一只麻雀。', '完工日期是明年春天，正好赶上樱花。'])],
    goshuin: [say([0, 1.15], 1.35, '求御朱印', '在{ward}的御朱印所求一枚御朱印', 'write', 'book', 9, ['毛笔写到最后一笔，轻轻往上一挑。', '先是墨香，再是红印泥，盖下去的声音闷闷的。', '写字的人把本子转过来，夹了一张吸墨纸。', '今天的日期写在左边，以后翻到就记得了。'])],
    feast: [say([0, 1.75], 1.5, '看应季布置', '在{ward}的广场上看这个季节的布置', 'think', '', 8, []), say([-1.3, 1.2], 1.0, '写心愿卡', '在{ward}的广场上写了一张心愿卡挂上去', 'write', 'letter', 8, ['挂在最高够得着的地方，字朝里。', '旁边那张写着：想养一只不掉毛的狗。', '写了三行，划掉两行，剩下的那行最重要。'])],
    ekiben: [say([0, 0.95], 1.2, '买铁路便当', '在{ward}站的小卖部买铁路便当', 'hug', 'letter', 7, []), say([0.62, 0.85], 0.8, '盖车站纪念章', '在{ward}站的小卖部旁盖车站纪念章', 'write', 'book', 6, ['印台有点干，用力压了三秒。', '章上刻着这一站最得意的风景。', '集齐十二站，封底会拼成一整圈铁路。'])],
    timely: [
      say([0, 1.05], 1.3, '帮忙盖好垃圾网', '清早在{ward}的街角把垃圾网盖好', 'pick', '', 6, ['乌鸦退了两步，假装在看别处。', '网角压上两只水瓶，乌鸦歪着头想办法。', '今天是可燃垃圾日，牌子上画得清清楚楚。'], slot('crows')),
      say([0, 1.05], 1.3, '帮忙搬一箱货', '上午在{ward}的街角帮送货的人搬一箱', 'hug', '', 6, ['箱子上写着“易碎”，两个人都屏住了气。', '送货的人小跑着来，又小跑着走了。', '签收单上按了一枚圆圆的小印章。'], slot('goods')),
      say([0, 1.05], 1.3, '买份午间便当', '中午在{ward}的街角摊位买便当', 'hug', 'letter', 7, ['五百円，味噌汤免费，队伍走得很快。', '炸鸡块还烫着，盖子上全是水汽。', '最后一份姜烧猪肉，刚刚好。'], slot('lunch')),
      say([0, 1.05], 1.3, '买个应季小吃', '下午在{ward}的街角小车买应季小吃', 'tea', 'taiyaki', 8, ['小车一边走一边唱自己的叫卖歌。', '捧在两只手里，先暖一暖，再咬一口。', '老板说，等太阳落到那栋楼后面就收摊。'], slot('cart')),
      say([0, 1.05], 1.3, '吃碗关东煮', '夜里在{ward}的屋台前吃关东煮', 'tea', 'cup', 10, ['萝卜煮了一整天，筷子一碰就分开了。', '掀开布帘，眼镜先起了一层雾。', '旁边的人让了半个凳子，没说话，点了点头。', '汤又添了一勺，不收钱。'], slot('oden'))
    ]
  }
  // what the season's things have to say (season.js: feast)
  C.FEAST = { christmas: ['圣诞树', ['灯从树脚一圈圈亮到树顶，再从头来一遍。', '最低的那根枝上挂着一只写错字的铃铛。', '有人在树前等人，等到了，两个人都笑了。']], newyear: ['门松', ['三根竹子斜斜地削好，切口像在笑。', '新年还没拆封，空气已经是新的了。', '绳子打了七个结，一个都没歪。']], plum: ['梅花', ['比樱花早来的客人，香味先到。', '枝头开了五朵，其余的还在商量。']], sakura: ['樱花', ['灯笼的粉色把花照得更粉了。', '一片落在鞋尖上，没舍得抖掉。']], tanabata: ['七夕竹', ['短册在风里沙沙响，像很多人小声说话。', '最短的愿望只有两个字：晴天。']], matsuri: ['夏祭高台', ['鼓敲三下，圈子就转一步。', '浴衣的袖子一起抬起来，又一起落下。']], autumn: ['红叶与芒草', ['团子堆成小山，最上面那颗对着月亮。', '芒草弯着腰，红叶落在它肩上。']] }
  C.uses = (Sites, Season, of) => {
    const now = new Date(); const all = []
    for (const [name, list] of Object.entries(USES)) for (const ward of Object.keys(Sites.WARDS)) {
      const q = Sites.WARDS[ward].places[name]; const spots = name === 'ekiben' ? [C.kiosk(Sites, ward)] : !q ? [] : (Array.isArray(q[0]) ? q : [q]).map((_, i) => Sites.at(name, i, ward))
      for (const place of spots) for (const u of list) {
        const told = u.say === '买铁路便当' ? [`“${C.LUNCH[ward][0]}”：${C.LUNCH[ward][1]}。`, '一拿到手就想在车上打开。', `包装纸舍不得撕，沿着折痕慢慢拆。里面是${C.LUNCH[ward][1]}。`] : u.say === '看应季布置' ? C.FEAST[Season.feast(now)][1] : u.told
        all.push({ ...u, told, at: of(place, ...u.at), does: u.does.replace('{ward}', Sites.ward(ward)) })
      }
    }
    return all
  }
  // beside each station's building, its counter to the town
  const node = typeof module !== 'undefined'
  C.kiosk = (Sites, ward) => { const P = node ? require('./planet') : window.Planet; const M = node ? require('./tokyo_map') : window.TokyoMap; const K = node ? require('./walk') : window.Walk; const o = P.get('tokyo'); const s = Sites.station(M.no[ward]); const p = K.on(o, s, [2.92, 0, 0.12]); return [p.x - o.mid[0], p.z - o.mid[1], s[2] + Math.PI, 1] }
  if (typeof window === 'undefined') return C

  // ----- what they look like; each stands at the origin, its front to +z -----
  const { sin, cos, PI } = Math; const { H, pm, row, oval, pin, wire, lantern, noren, shadow } = Shitamachi
  const WHITE = [0xdde3ea, 0xffffff]; const STEEL = [0x7f8fa3, 0xdbe4ec]; const DARK = [0x222738, 0x454d63]; const OAK = [0x7a4a30, 0xb88256]; const STONE = [0x8f959e, 0xc9ced4]; const LIT = [0xffd98a, 0xfff6d6]; const GREEN = [0x2f7d4f, 0x9cc76a]; const RED = 0xd8352a; const GOLD = [0xb07a2c, 0xffdc82]
  const glow = (f, fn) => f.as('glow', () => fn(f)); const small = (f, fn) => f.as('small', () => fn(f)); const glass = (f, fn) => f.as('glass', () => fn(f)); const room = (f, fn) => f.as('room', () => fn(f))
  const sign = (f, t, x, y, z, w, h, bg, fg = '#ffffff', more = {}) => f.sign({ t, at: [x, y, z], w, h, bg, fg, dots: 170, ...more })

  C.koban = (f, i) => { // tiles, a red lamp, a desk, the map of the block, today's numbers of accidents
    const blue = [0x101d32, 0x284263]; const wall = [0x47586e, 0x877565, 0x627084][i % 3]
    shadow(f, 1.5, 1.2)
    f.box(2.7, 0.1, 2.2, STONE, 0, 0.05, 0).box(2.66, 2.5, 0.12, wall, 0, 1.32, -0.96)
    for (const s of pm) {
      f.box(0.14, 2.5, 2, wall, s * 1.26, 1.32, -0.04).box(0.48, 2.5, 0.14, wall, s * 1.09, 1.32, 0.9)
      f.box(0.51, 0.26, 0.2, blue, s * 1.09, 0.23, 0.9).box(0.18, 0.26, 2, blue, s * 1.25, 0.23, -0.04)
      small(f, () => row(12, j => {
        const y = 0.37 + j * 0.145
        f.box(0.49, 0.009, 0.008, 0xaeb7bd, s * 1.09, y, 0.971).box(0.008, 0.009, 2, 0xaeb7bd, s * 1.331, y, -0.04)
        f.box(0.009, 0.145, 0.008, 0xaeb7bd, s * (1.02 + j % 2 * 0.14), y + 0.072, 0.971)
        row(5, (k,a) => f.box(0.008, 0.145, 0.009, 0xaeb7bd, s * 1.331, y + 0.072, a * 0.37 - 0.14 + j % 2 * 0.18))
      }))
      for (const x of [0.55, 0.83]) f.box(0.033, 2, 0.06, blue, s * x, 1.11, 0.9)
      for (const y of [0.16, 0.94, 2.06]) f.box(0.3, 0.044, 0.06, STEEL, s * 0.69, y, 0.9)
      glass(f, () => f.box(0.26, 1.9, 0.012, 0xa8dcf0, s * 0.69, 1.11, 0.9))
      f.box(0.028, 0.29, 0.046, STEEL, s * 0.58, 1.16, 0.95)
    }
    // Folded metal canopy, with a raised centre for the red beacon
    f.box(2.72, 0.48, 0.2, blue, 0, 2.34, 0.94).box(2.9, 0.08, 2.4, blue, 0, 2.57, 0.02)
    f.box(2.88, 0.035, 2.38, STEEL, 0, 2.625, 0.02).box(2.84, 0.09, 2.34, blue, 0, 2.68, 0.02)
    f.box(0.54, 0.09, 0.44, blue, 0, 2.76, 0.97).rod(0.14, 0.18, 0.06, DARK, 0, 2.81, 0.98)
    glow(f, () => {
      f.egg(0.135, 0.115, 0.135, [0xdc1016, 0xff7960], 0, 2.93, 0.98)
      f.box(2.62, 0.017, 0.02, LIT, 0, 2.14, 1.045).box(1.5, 0.05, 0.15, LIT, 0, 2.09, 0.73)
      f.box(1.2, 0.04, 0.32, LIT, 0, 2.39, -0.14)
    })
    for (const s of pm) {
      f.star(0.114, GOLD, s * 1.08, 2.34, 1.066)
      for (const y of [2.32, 2.36]) f.box(0.37, 0.013, 0.012, GOLD, s * 0.72, y, 1.05)
    }
    sign(f, '交 番', 0, 2.405, 1.055, 0.89, 0.26, null, '#fff6d9')
    sign(f, 'K O B A N', 0, 2.215, 1.055, 0.57, 0.088, null, '#f9da96')
    f.box(0.26, 1.06, 0.06, blue, 1.09, 1.43, 1)
    f.sign({ t:'交番', down:true, at:[1.09,1.43,1.035], w:0.2, h:0.63, bg:null, fg:'#fff6dc', dots:180 })
    room(f, () => {
      f.box(2.44, 0.03, 1.9, 0xb4bfc4, 0, 0.115, 0).box(2.4, 2.3, 0.06, 0xf2e7ce, 0, 1.27, -0.84)
      f.box(1.15, 0.68, 0.42, blue, 0.29, 0.48, -0.04).box(1.24, 0.06, 0.54, OAK, 0.29, 0.85, -0.04)
      row(3, j => f.box(0.32, 0.185, 0.02, STEEL, 0.04, 0.27 + j * 0.21, 0.18).box(0.1, 0.022, 0.024, DARK, 0.04, 0.31 + j * 0.21, 0.2))
      f.box(0.34, 0.24, 0.03, DARK, 0.55, 1.09, -0.14).box(0.06, 0.13, 0.05, DARK, 0.55, 0.94, -0.14)
      f.box(0.26, 0.02, 0.19, 0xffffff, 0.26, 0.895, 0.08)
      f.rod(0.045, 0.035, 0.08, 0xb76645, -0.14, 0.93, 0.03).egg(0.04, 0.075, 0.04, GREEN, -0.14, 1.03, 0.03).box(0.09, 0.03, 0.08, blue, -0.14, 1.11, 0.03)
      f.tube([[-0.22,0.88,-0.17],[-0.21,1.28,-0.17],[0,1.34,-0.12]],0.018,DARK)
      f.rod(0.046,0.105,0.09,blue,0,1.3,-0.12)
      glow(f,()=>f.rod(0.096,0.096,0.024,LIT,0,1.25,-0.12))
      f.at(-0.54,0,-0.31,0.55,()=>{
        f.rod(0.04,0.05,0.39,DARK,0,0.33,0).soft(0.4,0.09,0.4,0.04,blue,0,0.56,0)
        f.box(0.06,0.44,0.04,STEEL,0,0.74,-0.2).soft(0.39,0.33,0.08,0.035,blue,0,0.96,-0.2)
        for(const s of pm) f.box(0.45,0.04,0.05,DARK,0,0.16,0,0,s*0.78)
      })
      f.box(1.09,0.78,0.035,blue,-0.4,1.63,-0.785).box(1.03,0.72,0.01,0xfff9df,-0.4,1.63,-0.76)
      sign(f,'管内案内図',-0.4,1.92,-0.745,1,0.13,'#23507a')
      row(6,(j,a)=>row(4,(k,b)=>f.box(0.137,0.108,0.008,[0xc5ced2,0xdcd0b5,0x98c9a0][(j+3*k)%7===0?2:(j+k)%2],-0.4+a*0.165,1.56+b*0.136,-0.749)))
      f.box(1,0.038,0.008,0xf7b045,-0.4,1.56,-0.74).box(0.06,0.56,0.008,0x6ab0d8,-0.28,1.56,-0.734,0,0,-0.35)
      f.rod(0.035,0.035,0.014,RED,-0.42,1.56,-0.724,H)
      f.at(0.41,1.76,-0.75,()=>{
        f.rod(0.202,0.202,0.05,blue,0,0,0,H).rod(0.18,0.18,0.01,0xffffff,0,0,0.03,H)
        row(12,(j,a,w)=>f.box(0.012,0.028,0.01,DARK,0.15*sin(w),0.15*cos(w),0.04,0,0,-w))
        f.box(0.018,0.1,0.01,blue,-0.04,0.03,0.05,0,0,0.96).box(0.012,0.14,0.01,blue,0.06,0.035,0.05,0,0,-1.04)
      })
    })
    f.box(0.5, 0.74, 0.05, WHITE, -1.06, 1.4, 1.005); sign(f, 'きのうの交通事故', -1.06, 1.68, 1.034, 0.44, 0.1, '#1f4f86', '#ffffff', { dim: true }); sign(f, '死亡 0', -1.06, 1.5, 1.034, 0.42, 0.13, null, '#c8261c', { dim: true }); sign(f, '負傷 ' + (12 + i * 7), -1.06, 1.32, 1.034, 0.42, 0.13, null, '#20304e', { dim: true })
    f.at(1.62, 0, 0.7, -0.3, () => { f.rod(0.03, 0.03, 0.95, STEEL, 0, 0.48, 0); for (const s of pm) f.ring(0.26, 0.025, DARK, s * 0.36, 0.28, 0.12); wire(f, [[-0.36, 0.28, 0.12], [-0.1, 0.62, 0.12], [0.3, 0.66, 0.12], [0.36, 0.28, 0.12]], 0.025, 0xffffff, 3); f.box(0.24, 0.2, 0.16, 0xffffff, -0.42, 0.74, 0.12); f.box(0.18, 0.05, 0.1, DARK, -0.06, 0.74, 0.12) }); for (const s of pm) f.at(s * 0.98, 0.1, 1.22, () => { f.box(0.42, 0.24, 0.22, STONE, 0, 0.12, 0); row(4, (j, a) => { f.rock(0.07, 0.07, 0.07, GREEN, a * 0.1, 0.27, 0, { fine: 0, seed: j }); oval(f, [0xf49ab2, 0xffd34a][j % 2], a * 0.1, 0.35, 0.03, 0.035) }) })
  }

  function car (f, c, x, z, ry) { // a little box of a car, as they fit in
    f.at(x, 0.02, z, ry, () => {
      f.box(0.51,0.128,0.021,DARK,0,0.527,1)
      row(3,(j,a)=>f.box(0.48,0.012,0.012,STEEL,0,0.53+a*0.038,1.016))
      for(const s of pm){
        f.rod(0.101,0.101,0.035,STEEL,s*0.34,0.5,0.986,H)
        f.box(0.072,0.033,0.023,0xff9e33,s*0.355,0.374,0.994)
        f.box(0.021,0.021,1.67,STEEL,s*0.485,0.59,0)
        for(const k of pm) f.box(0.027,0.026,0.103,DARK,s*0.479,0.693,k*0.31)
        f.box(0.31,0.016,0.024,DARK,s*0.189,0.811,0.642,0,0,-0.07)
      }
      sign(f,'12-08',0,0.34,1.024,0.29,0.09,null,'#262e36',{dim:true})
      f.soft(0.98, 0.52, 2.0, 0.12, c, 0, 0.44, 0).soft(0.92, 0.5, 1.42, 0.12, c, 0, 0.88, -0.1); f.as('pane', () => { f.box(0.8, 0.3, 0.02, 0x9ab4c4, 0, 0.92, 0.61, -0.2).box(0.8, 0.28, 0.02, 0x9ab4c4, 0, 0.94, -0.81); for (const s of pm) f.box(0.02, 0.29, 0.5, 0x9ab4c4, s * 0.462, 0.93, 0.2).box(0.02, 0.29, 0.5, 0x9ab4c4, s * 0.462, 0.93, -0.38) }); for (const s of pm) { for (const k of pm) { f.rod(0.2, 0.2, 0.12, DARK, s * 0.44, 0.2, k * 0.62, 0, 0, H); f.rod(0.1, 0.1, 0.13, STEEL, s * 0.445, 0.2, k * 0.62, 0, 0, H) } f.ball(0.085, 0xfff7d8, s * 0.34, 0.5, 0.985).box(0.1, 0.14, 0.03, 0xe0402e, s * 0.38, 0.56, -1.0).box(0.12, 0.08, 0.05, c, s * 0.53, 0.86, 0.52) } f.box(0.34, 0.13, 0.02, 0xffe14a, 0, 0.34, 1.01).box(0.7, 0.05, 0.05, DARK, 0, 0.26, 0.99) })
  }
  C.parking = (f, i) => { // two bays, one taken; the flap, the machine that takes the money, the board with more small print than cars
    f.box(3.3, 0.03, 2.3, [0x474c58, 0x565c69], 0, 0.02, 0); for (const x of [-1.5, 0, 1.5]) f.box(0.05, 0.012, 2.0, 0xffffff, x, 0.04, -0.05); f.box(3.05, 0.012, 0.05, 0xffffff, 0, 0.04, -1.05)
    for (const [k, x] of [-0.75, 0.75].entries()) { sign(f, String(i * 2 + k + 1), x, 0.046, 0.86, 0.36, 0.36, null, '#ffffff', { rx: -H, dim: true }); f.box(0.9, 0.09, 0.14, STONE, x, 0.08, -0.86); f.box(0.62, 0.05, 0.5, [0xd9a53a, 0xffd968], x, 0.06, 0.12, k ? -0.0 : 0.35); small(f, () => row(4, (j, a) => f.box(0.07, 0.008, 0.5, 0x2a2d36, x + a * 0.15, 0.09, 0.12))) }
    car(f, [[0x5fa8c8, 0xaad8e8], [0xe8c23a, 0xffe58a]][i % 2], -0.75, -0.04, 0)
    f.at(1.42, 0, -0.98, () => { f.box(0.1, 2.9, 0.1, STEEL, 0, 1.45, 0); f.box(1.0, 1.5, 0.12, [0xe8b400, 0xffd83a], -0.3, 2.3, 0.06); sign(f, 'P', -0.62, 2.82, 0.13, 0.3, 0.36, '#1f5fc0'); sign(f, 'コイン駐車場', -0.12, 2.86, 0.13, 0.6, 0.18, null, '#1d2433'); sign(f, '20分 300円', -0.3, 2.56, 0.13, 0.92, 0.2, '#ffffff', '#d8231c'); sign(f, '夜間最大 500円', -0.3, 2.32, 0.13, 0.92, 0.17, '#1d2433', '#ffe14a'); sign(f, '駐車後はロック板をご確認ください', -0.3, 2.13, 0.13, 0.92, 0.1, null, '#1d2433', { dim: true }); glow(f, () => f.box(0.42, 0.28, 0.03, 0x1b3a2c, -0.3, 1.8, 0.13)); f.as('glow', () => sign(f, '空', -0.3, 1.8, 0.15, 0.24, 0.24, null, '#7dffb0')) })
    f.box(1.04,0.042,0.23,DARK,1.12,3.04,-0.88)
    glow(f,()=>f.box(0.94,0.023,0.044,LIT,1.12,3.01,-0.79))
    for(const s of pm){
      f.box(0.024,1.48,0.13,DARK,1.12+s*0.491,2.29,-0.92)
      f.box(0.086,0.065,0.55,STEEL,0.75+s*0.344,0.073,0.12)
      f.box(0.15,0.012,0.07,0xffe26f,0.75+s*0.298,0.13,-0.86)
    }
    f.box(0.14,1.24,0.14,DARK,1.42,0.66,-0.98)
    row(5,j=>f.box(0.145,0.09,0.145,0xffc222,1.42,0.21+j*0.215,-0.98))
    f.at(-1.5,0,0.72,0.2,()=>{
      f.box(0.318,0.58,0.022,0x263651,0,1.002,0.144)
      f.box(0.268,0.047,0.083,DARK,0,0.787,0.164)
      f.box(0.21,0.029,0.082,STEEL,0,0.461,0.174)
      sign(f,'車室番号',0,1.16,0.169,0.196,0.062,null,'#20394a',{dim:true})
      sign(f,'おつり',0,0.62,0.154,0.153,0.062,'#ffde6d','#162237',{dim:true})
      row(4,(j,a)=>f.box(0.18,0.012,0.012,0x667580,0,0.266+a*0.036,0.15))
    })
    f.at(-1.5, 0, 0.72, 0.2, () => { f.box(0.4, 0.12, 0.34, STONE, 0, 0.06, 0).box(0.36, 1.2, 0.3, WHITE, 0, 0.72, 0).box(0.38, 0.14, 0.32, 0xe8b400, 0, 1.36, 0).box(0.44, 0.05, 0.42, STEEL, 0, 1.48, 0.03); glow(f, () => f.box(0.22, 0.12, 0.02, 0x9ff0d8, 0, 1.16, 0.155)); small(f, () => { for (let k = 0; k < 9; k++) f.box(0.04, 0.03, 0.02, k === 8 ? 0x3ab06a : 0x5a6474, -0.06 + k % 3 * 0.06, 0.98 - Math.floor(k / 3) * 0.05, 0.155) }); f.box(0.14, 0.02, 0.02, DARK, 0, 0.76, 0.155).box(0.16, 0.09, 0.04, DARK, 0, 0.52, 0.155); sign(f, '精算機', 0, 1.36, 0.165, 0.3, 0.1, null, '#1d2433', { dim: true }) })
    f.at(1.62, 0, 0.2, () => { for (const z of [-0.8, 0, 0.8]) f.rod(0.035, 0.035, 0.7, 0xffc83a, 0, 0.35, z); f.box(0.03, 0.06, 1.7, 0xffc83a, 0, 0.62, 0); row(5, (j, a) => f.rock(0.11, 0.13, 0.13, GREEN, 0.0, 0.13, a * 0.34, { fine: 1, seed: i + j })) })
  }

  // the animals that hold the bars: monkey, frog, rabbit, panda
  function animal (f, kind, x) {
    const ink = 0x242337; const pink = 0xf08585
    const skin = [0xcb732b,0x42b768,0xf3a5bc,0xfffcf1][kind]
    const paw = kind === 3 ? ink : skin
    f.at(x,0,0,()=>{
      const disc = (r,c,x,y,z) => f.rod(r,r,0.014,c,x,y,z,H)
      f.at(0,0.35,0,0,[1.76,2.35,0.93],()=>f.egg(0.1,0.1,0.1,skin,0,0,0))
      f.at(0,0.328,0.074,0,[1.19,1.42,0.29],()=>f.egg(0.1,0.1,0.1,0xffedcf,0,0,0))
      f.egg(0.233,0.191,0.121,skin,0,0.764,0)
      if(kind===1) f.egg(0.188,0.088,0.026,0xe4f6a9,0,0.709,0.118)
      for(const s of pm){
        f.box(0.104,0.157,0.11,paw,s*0.094,0.135,0)
        f.egg(0.099,0.062,0.1,paw,s*0.108,0.065,0.032)
        f.box(0.18,0.025,0.22,ink,s*0.108,0.016,0.015)
        f.tube([[s*0.12,0.43,0],[s*0.211,0.55,0.085]],0.052,paw)
        f.egg(0.069,0.056,0.049,paw,s*0.211,0.568,0.133)
        for(const d of [-1,1]) f.box(0.006,0.026,0.005,kind===3?0x665d65:0xa16657,s*0.211+d*0.017,0.555,0.18)
        if(kind===0){
          disc(0.084,skin,s*0.218,0.8,0.006); disc(0.052,0xffb184,s*0.218,0.8,0.022)
          disc(0.107,0xffda9d,s*0.075,0.767,0.116)
        } else if(kind===1){
          disc(0.089,skin,s*0.124,0.902,0.053); disc(0.059,0xffffe6,s*0.124,0.902,0.074)
        } else if(kind===2){
          f.egg(0.059,0.143,0.048,skin,s*0.09,1,0,0,0,-s*0.24)
          f.egg(0.03,0.106,0.016,0xffe9df,s*0.09,1,0.039,0,0,-s*0.24)
        } else {
          disc(0.077,ink,s*0.164,0.898,0)
          f.egg(0.056,0.075,0.024,ink,s*0.094,0.786,0.115,0,0,s*0.48)
        }
        const ex = s*(kind===1?0.124:0.085); const ey = kind===1?0.905:0.796; const ez = kind===1?0.091:0.143
        disc(0.025,ink,ex,ey,ez); disc(0.01,0xffffff,ex-0.007,ey+0.008,ez+0.012)
        disc(0.022,pink,s*0.139,0.722,0.135)
      }
      if(kind===0) f.egg(0.117,0.073,0.02,0xffda9d,0,0.707,0.124)
      if(kind!==1) disc(0.017,kind===2?0xc45368:ink,0,0.743,0.151)
      const w=kind===1?0.102:0.053
      f.plate([[-w,0.714],[0,0.693],[w,0.714],[w*0.69,0.691],[0,0.678],[-w*0.69,0.691]],0.006,ink,0,0,0.153,0,0,0,0)
      if(x>1) f.box(0.084,0.035,0.012,0xf3c88a,0.123,0.719,0.15,0,0,0.31).box(0.023,0.03,0.014,0xffefc6,0.123,0.719,0.152,0,0,0.31)
    })
  }
  C.works = (f, i) => {
    f.at(0, 0, -0.62, () => { f.box(3.3, 2.3, 0.06, WHITE, 0, 1.2, 0); small(f, () => row(23, (j, a) => f.box(0.014, 2.26, 0.07, 0xb4bdc8, a * 0.143, 1.2, 0))); f.box(3.36, 0.08, 0.1, STEEL, 0, 2.38, 0); f.box(3.3, 0.3, 0.07, [0x2a7a52, 0x3f9a6a], 0, 0.25, 0); f.box(0.62, 0.42, 0.09, DARK, 1.2, 1.36, 0); glass(f, () => f.box(0.54, 0.34, 0.1, 0xbfe4f2, 1.2, 1.36, 0)); sign(f, 'のぞき窓', 1.2, 1.64, 0.05, 0.5, 0.11, null, '#2a7a52', { dim: true })
      sign(f, 'ご迷惑をおかけします', -0.42, 1.98, 0.04, 1.5, 0.22, '#2a7a52'); sign(f, i % 2 ? '新しい広場をつくっています' : 'ビル改修工事中', -0.42, 1.72, 0.04, 1.5, 0.15, null, '#1d2433', { dim: true }); sign(f, '工期　来年 3月 31日まで', -0.42, 1.52, 0.04, 1.5, 0.11, null, '#1d2433', { dim: true })
      f.at(-0.98, 1.08, 0.05, () => { f.box(0.5, 0.62, 0.02, 0xffffff, 0, 0, 0); f.ball(0.085, 0xffe0c4, 0, 0.05, 0.02).dome(0.1, 0xffd23a, 0, 0.09, 0.02); f.soft(0.2, 0.2, 0.05, 0.03, 0x3a6ea8, 0, -0.12, 0.02); f.box(0.2, 0.03, 0.02, 0x3a6ea8, 0, -0.2, 0.03)
        for(const s of pm) f.box(0.033,0.008,0.01,DARK,s*0.034,0.046,0.102,0,0,-s*0.25).box(0.038,0.14,0.02,0xe4f1bc,s*0.054,-0.117,0.053,0,0,-s*0.4)
        f.box(0.23,0.024,0.08,0xffc123,0,0.092,0.081)
      }) // the workman who bows
      row(2, (j, a) => glow(f, () => { f.ball(0.06, [0xff5a3a, 0xffb48a], a * 2.6, 2.5, 0.02) })) })
    f.box(1.62,0.84,0.014,0xf8f8f5,-0.42,1.76,-0.588)
    for(const y of [1.35,2.17]) f.box(1.62,0.023,0.018,0x287953,-0.42,y,-0.58)
    row(4, (j, a) => { animal(f, (j + i) % 4, a * 0.86) }); for (const y of [0.42, 0.56]) row(3, (j, a) => { f.rod(0.025, 0.025, a ? 1.16 : 0.86, 0xffd23a, a * 1.01, y, 0.1, 0, 0, H); small(f, () => { for (const k of [-0.24, 0, 0.24]) f.rod(0.027, 0.027, 0.1, 0x22252e, a * 0.86 + k, y, 0.1, 0, 0, H) }) })
    for (const s of pm) f.at(s * 1.68, 0, 0.16, () => { f.cone(0.13, 0.5, [0xe8502a, 0xff9a5a], 0, 0.28, 0); f.rod(0.056, 0.078, 0.08, 0xffffff, 0, 0.28, 0); f.box(0.32, 0.04, 0.32, 0xe8502a, 0, 0.03, 0) }); f.at(1.28, 0, -0.24, 0.2, () => { row(3, (j, a) => f.box(0.5, 0.1, 0.14, STONE, 0, 0.07 + j * 0.11, 0)); f.dome(0.13, 0xffd23a, 0.05, 0.36, 0) })
  }

  C.goshuin = (f, i) => { // a wooden window under a small tiled roof: brushes, ink, open books drying, charms on their hooks
    shadow(f, 1.4, 1); f.box(2.5, 0.14, 1.7, STONE, 0, 0.07, 0); for (const s of pm) for (const z of [-0.7, 0.6]) f.box(0.1, 2.2, 0.1, OAK, s * 1.1, 1.2, z); f.box(2.2, 2.0, 0.06, [0xe6dcc4, 0xfff8e6], 0, 1.15, -0.72); for (const s of pm) f.box(0.05, 2.0, 1.3, [0xe6dcc4, 0xfff8e6], s * 1.1, 1.15, -0.05); f.box(2.2, 0.84, 0.08, OAK, 0, 0.56, 0.58); small(f, () => row(15, (j, a) => f.box(0.02, 0.8, 0.1, 0x5a3826, a * 0.15, 0.56, 0.58)))
    f.box(2.36, 0.07, 0.62, [0x8a5636, 0xc99468], 0, 1.0, 0.5); f.box(2.3, 0.12, 0.1, OAK, 0, 2.02, 0.62)
    for (const s of pm) f.turn(0, 2.46, s * 0.52, s * 0.52, 0, 0, () => { f.box(2.9, 0.08, 1.24, [0x35424f, 0x5c6d7e], 0, 0, 0); small(f, () => row(17, (j, a) => f.rod(0.035, 0.035, 1.24, 0x4a5a6a, a * 0.17, 0.05, 0, H))) }); f.box(2.96, 0.14, 0.16, 0x35424f, 0, 2.76, 0); f.at(0,2,0,0,[1,0.5,1],()=>noren(f,0,0,0.7,1.9,i%2?0x253b62:0x842537,5))
    const cedar=[0x432619,0x815031]
    for(const s of pm){
      for(const y of [0.22,0.84,1.98]) f.box(0.082,0.082,1.38,cedar,s*1.12,y,-0.04)
      row(8,(j,a)=>f.box(0.04,1.71,0.027,OAK,s*1.137,1.11,a*0.151-0.045))
      f.box(0.15,0.13,0.14,cedar,s*1.1,0.23,0.6).box(0.22,0.1,0.31,cedar,s*1.1,2.065,0.67)
      f.box(0.13,0.07,0.36,OAK,s*1.1,2.143,0.68)
      f.box(0.13,0.05,0.48,cedar,s*0.87,0.861,0.603,0.57)
    }
    row(17,(j,a)=>f.rod(0.047,0.047,0.04,0x293849,a*0.17,2.186,1.085,H))
    for(const y of [0.218,0.856]) f.box(2.23,0.064,0.062,cedar,0,y,0.644)
    row(7,(j,a)=>f.box(0.047,0.59,0.038,cedar,a*0.31,0.537,0.653))
    f.box(2.34,0.024,0.023,0xf2c587,0,0.994,0.811)
    glow(f,()=>f.box(1.86,0.032,0.08,LIT,0,1.94,0.42))
    row(3,(j,a)=>f.box(1.98,0.025,0.055,cedar,0,1.56+a*0.287,-0.627))
    room(f, () => { f.box(0.5, 0.03, 0.36, 0x2a3a5a, -0.55, 1.05, 0.5).box(0.46, 0.012, 0.32, 0xffffff, -0.55, 1.07, 0.5); small(f, () => { f.box(0.02, 0.004, 0.24, 0x16181f, -0.44, 1.079, 0.5).box(0.02, 0.004, 0.16, 0x16181f, -0.38, 1.079, 0.52).box(0.09, 0.004, 0.09, RED, -0.62, 1.079, 0.5).box(0.05, 0.004, 0.05, RED, -0.62, 1.079, 0.6) }); f.box(0.2, 0.04, 0.14, 0x22252e, -0.14, 1.06, 0.42).rod(0.045, 0.04, 0.04, RED, 0.06, 1.06, 0.42); f.rod(0.05, 0.04, 0.14, [0x2f5f8a, 0x8ab4d4], 0.2, 1.1, 0.36); for (let k = 0; k < 4; k++) f.rod(0.008, 0.006, 0.26, k % 2 ? 0xc99468 : 0x5a3826, 0.18 + k * 0.014, 1.27, 0.36, 0.1 * (k - 1.5), 0, 0.12 * (k - 1.5)); row(3, (j, a) => f.box(0.2, 0.05, 0.27, [0x8a2f3a, 0x3a6a5a, 0xb0863a][j], 0.72 + (j % 2) * 0.03, 1.06 + j * 0.05, 0.48, 0, j * 0.12)) })
    f.box(1.9, 0.62, 0.03, OAK, 0, 1.56, -0.66); row(2, (k) => row(8, (j, a) => { const x = a * 0.22; const y = 1.68 - k * 0.28; f.box(0.1, 0.13, 0.03, [RED, 0x3a6ea8, 0xf0b94a, 0x5a9a5a, 0xe87aa8][(j + k * 3) % 5], x, y, -0.62); small(f, () => f.box(0.03, 0.06, 0.004, 0xffe9b0, x, y, -0.603).ring(0.03, 0.006, 0xffffff, x, y + 0.09, -0.62)) }))
    f.sign({ t: '御朱印', down: true, at: [-1.24, 1.4, 0.68], w: 0.3, h: 1.0, bg: '#fff6e0', fg: '#b8241c', dots: 160 }); sign(f, '御守', 0.74, 1.84, 0.743, 0.31, 0.136, '#fff6e0', '#3a2a22', { dim: true }); f.box(0.34, 1.08, 0.04, cedar, -1.24, 1.4, 0.65); lantern(f, 1.22, 1.75, 0.8, 0.52, 0xffbb48)
  }

  C.ekiben = (f, i) => { // a kiosk of station lunches: shelves of wrapped boxes, today's own in front, hot tea, a table with the station's stamp
    const ward = window.TokyoMap.WARDS[i].key; const [name, , a, b] = C.LUNCH[ward]; const hex = (n) => '#' + n.toString(16).padStart(6, '0'); shadow(f, 0.95, 0.7)
    f.box(1.36, 0.08, 0.92, STONE, 0, 0.05, -0.02).box(1.3, 2.1, 0.06, OAK, 0, 1.1, -0.42); for (const s of pm) f.box(0.05, 2.1, 0.8, [0xb68b63,0xffe6bd], s * 0.64, 1.1, -0.04); f.box(1.46, 0.08, 1.12, a, 0, 2.18, 0.06).box(1.46, 0.3, 0.05, 0x202f44, 0, 2.0, 0.6); sign(f, '駅弁', -0.42, 2.0, 0.63, 0.44, 0.24, hex(b), hex(a) === '#1d2b4c' ? '#1d2b4c' : '#231c3a'); sign(f, 'EKIBEN  お茶', 0.24, 2.0, 0.63, 0.74, 0.15, null, '#ffffff'); row(9, (j, u) => f.box(0.15, 0.13, 0.02, j % 2 ? 0xffffff : b, u * 0.16, 1.8, 0.6))
    for(const s of pm){
      f.box(0.067,2.05,0.062,OAK,s*0.633,1.09,0.373)
      for(const y of [0.15,0.91,1.78,2.13]) f.box(0.05,0.052,0.86,0x5d3721,s*0.654,y,-0.03)
      row(6,(j,v)=>f.box(0.025,1.62,0.026,OAK,s*0.67,0.96,v*0.123))
      f.box(0.06,0.05,0.39,OAK,s*0.63,1.98,0.446,0.64)
    }
    f.box(1.44,0.019,0.02,GOLD,0,2.142,0.627).box(1.44,0.019,0.02,GOLD,0,1.864,0.627)
    f.box(1.27,0.81,0.022,0x523729,0,0.5,0.446)
    row(15,(j,v)=>f.box(0.065,0.75,0.022,OAK,v*0.082,0.5,0.462))
    f.box(1.12,0.42,0.028,0xffefd1,0,0.53,0.481)
    f.box(0.36,0.04,0.31,DARK,0.98,0.032,0.2)
    for(const s of pm) f.box(0.024,0.49,0.024,OAK,0.98+s*0.161,1.03,0.047)
    glow(f,()=>f.box(1.15,0.023,0.035,LIT,0,1.686,-0.14))
    room(f, () => { glow(f, () => f.box(1.1, 0.03, 0.06, LIT, 0, 1.84, 0.3)); for (const y of [1.1, 1.4, 1.7]) f.box(1.22, 0.03, 0.26, STEEL, 0, y - 0.02, -0.26)
      for (const [k, y] of [1.1, 1.4].entries()) row(4, (j, u) => { for (let n = 0; n < 2; n++) { const c = [[a, b], [0x8a2f3a, 0xf6d9a0], [0x2f6a58, 0xffffff], [b, a]][(j + k) % 4]; f.box(0.24, 0.07, 0.17, c[0], u * 0.29, y + 0.035 + n * 0.075, -0.25); small(f, () => f.box(0.07, 0.074, 0.174, c[1], u * 0.29 + 0.03, y + 0.035 + n * 0.075, -0.25)) } })
      f.box(1.24, 0.82, 0.36, WHITE, 0, 0.5, 0.26).box(1.3, 0.05, 0.44, OAK, 0, 0.93, 0.28); f.turn(-0.3, 1.04, 0.3, 0.5, 0, 0, () => { f.box(0.42, 0.06, 0.3, a, 0, 0, 0).box(0.12, 0.065, 0.305, b, 0.08, 0, 0); f.star(0.046, b, -0.1, 0.035, 0, -H) }); row(3, (j, u) => { f.rod(0.032, 0.036, 0.15, [0x3f8a5a, 0xc88a3a, 0x3f8a5a][j], 0.1 + j * 0.09, 1.03, 0.26); f.rod(0.02, 0.02, 0.03, 0xffffff, 0.1 + j * 0.09, 1.12, 0.26) }); f.box(0.22, 0.16, 0.2, DARK, 0.48, 1.03, 0.26); glow(f, () => f.box(0.15, 0.06, 0.01, 0x88f9df, 0.48, 1.06, 0.365)) })
    sign(f, name, 0, 0.62, 0.499, 1.04, 0.17, '#20314a', '#fff2d4'); sign(f, '当駅限定　1,180円', 0, 0.43, 0.499, 0.8, 0.12, '#fff6e0', '#b8241c', { dim: true })
    f.at(0.98, 0, 0.2, () => { f.rod(0.03, 0.03, 0.8, STEEL, 0, 0.4, 0); f.box(0.36, 0.05, 0.34, OAK, 0, 0.83, 0); f.box(0.12, 0.03, 0.1, 0x2f3d8a, 0.08, 0.87, 0.04).rod(0.045, 0.045, 0.05, OAK, -0.08, 0.88, 0.02).ball(0.03, OAK, -0.08, 0.95, 0.02); f.box(0.36, 0.3, 0.03, a, 0, 1.12, -0.15); sign(f, '駅スタンプ', 0, 1.18, -0.13, 0.32, 0.1, '#ffffff', '#231c3a', { dim: true }) })
  }

  // what a season puts up; at its foot a stand for cards with wishes. Two of them: before the red station, and by the temple
  C.feast = (f, i) => {
    const up = Season.up; shadow(f, 1.5); f.rod(1.2, 1.28, 0.14, STONE, 0, 0.08, 0)
    if (up === 'christmas') {
      const pine = [[0x0c3839,0x317364],[0x0b4140,0x48967b],[0x154b49,0x65aa8d]]
      f.rod(0.09,0.16,0.82,OAK,0,0.55,0)
      for(let k=0;k<9;k++){
        const r=1.04-k*0.104; const y=0.5+k*0.384
        f.cone(r*0.81,0.97-k*0.052,pine[0],0,y+0.51-k*0.026,0)
        row(12-k%2,(j,a,w)=>f.at(0,y,0,w+k*0.32,()=>{
          const reach=r*(0.97+0.04*sin(j*4+k))
          f.at(0,0,0,0,[r,0.8,reach],()=>{
            f.cone(0.303,0.87,pine[(j+k)%3],0,0.32,0.67,2.36)
          })
          if(j%2===0 || k<6) glow(f,()=>f.rock(0.06,0.06,0.06,LIT,0,0.04+0.068*(j%2),reach*0.99,{fine:0,rough:0}))
          if(j%3===1 && k<8) f.rock(0.078,0.093,0.078,[GOLD,[0x941632,0xff6861],WHITE][(j+k)%3],0,0.15,reach*0.91,{fine:0,rough:0.04})
        }))
      }
      f.rod(0.018,0.032,0.4,GOLD,0,4.18,0)
      glow(f,()=>f.star(0.214,LIT,0,4.42,0))
      f.star(0.126,GOLD,0,4.42,0.048)
      f.rod(0.04,0.086,0.104,GOLD,0,0.478,1.015).ball(0.023,GOLD,0,0.414,1.015)
      row(6, (j, m, w) => f.at(0.92 * cos(w), 0.15, 0.92 * sin(w), w, () => { const c = [0x2a4f8a, 0xd9dfe8, 0x8a2f3a][j % 3]; f.box(0.3, 0.24, 0.26, c, 0, 0.12, 0).box(0.05, 0.245, 0.265, 0xffe9b0, 0, 0.12, 0).box(0.305, 0.245, 0.05, 0xffe9b0, 0, 0.12, 0) }))
    } else if (up === 'newyear') {
      f.box(1.39,0.4,0.045,0x942220,0,2.77,0)
      for(const s of pm) f.at(s*0.55,0.14,0,()=>{
        row(18,(j,a,w)=>f.box(0.024,0.41,0.024,0xe6be7a,0.33*cos(w),0.22,0.33*sin(w)))
        row(9,(j,a,w)=>f.cone(0.079,0.54+0.19*cos(j*3),[0x153c31,0x508849],0.29*cos(w),0.79,0.29*sin(w),0.39*sin(w),0,-0.39*cos(w)))
        for(const w of [0,2.1,4.2]) for(const y of [0.96,1.29,1.61]) f.rod(0.106,0.106,0.025,0x558534,0.12*cos(w),y,0.12*sin(w))
        for(const t of pm) f.box(0.06,0.23,0.023,0xc43226,t*0.058,0.36,0.344,0,0,t*0.48)
        f.rod(0.062,0.062,0.032,GOLD,0,0.451,0.36,H)
      })
       for (const s of pm) f.at(s * 0.55, 0.14, 0, () => { f.rod(0.32, 0.34, 0.44, [0xb08a4a, 0xe0c080], 0, 0.22, 0); for (const y of [0.1, 0.34]) f.ring(0.335, 0.03, 0x8a6a34, 0, y, 0, H); for (const [k, h, w] of [[0, 1.9, 0], [1, 1.6, 2.1], [2, 1.35, 4.2]]) { f.rod(0.1, 0.1, h, [0x3f8a4a, 0x9ccf6a], 0.12 * cos(w), 0.4 + h / 2, 0.12 * sin(w)); f.turn(0.12 * cos(w), 0.4 + h, 0.12 * sin(w) + 0.02, 0.9, 0, 0, () => f.rod(0.105, 0.105, 0.02, 0xf4f8dc, 0, 0, 0)) } for (let k = 0; k < 9; k++) f.cone(0.12, 0.5, GREEN, 0.24 * cos(k * 0.7), 0.66, 0.24 * sin(k * 0.7), 0.3 * sin(k * 0.7), 0, -0.3 * cos(k * 0.7)); for (let k = 0; k < 7; k++) f.ball(0.04, k % 2 ? 0xffffff : 0xf4a0b4, 0.26 * cos(k * 0.9 + 0.4), 0.86, 0.26 * sin(k * 0.9 + 0.4)) }); f.box(2.3, 0.05, 0.05, OAK, 0, 2.55, 0); f.tube([[-1.1, 2.5, 0], [-0.4, 2.4, 0], [0.4, 2.4, 0], [1.1, 2.5, 0]], 0.06, [0xc8a45a, 0xf0dc9a]); for (const s of pm) f.box(0.07, 2.5, 0.07, OAK, s * 1.12, 1.3, 0); row(5, (j, a) => f.plate([[-0.06,0.15],[0.03,0.15],[0.03,0.05],[0.08,0.05],[0.08,-0.05],[0.13,-0.05],[0.13,-0.15],[0.04,-0.15],[0.04,-0.07],[-0.01,-0.07],[-0.01,0.02],[-0.06,0.02]],0.01,WHITE,a*0.42,2.27+0.019*a*a,0.06,0,0,0,0)); sign(f, '謹賀新年', 0, 2.78, 0.04, 1.3, 0.34, '#fff6e0', '#b8241c')
    } else if (up === 'matsuri' || up === 'tanabata') {
      if (up === 'matsuri') {
        for(let k=0;k<4;k++) f.at(0,0,0,k*H,()=>{
          for(const y of [0.23,1.42,1.72,3.21]) f.box(1.85,0.063,0.074,0x623425,0,y,0.854)
          row(7,(j,a)=>f.box(0.038,0.44,0.038,OAK,a*0.217,1.77,0.78))
          f.box(1.94,0.15,0.068,RED,0,3.15,0.88)
          glow(f,()=>f.box(1.79,0.026,0.045,LIT,0,3.064,0.88))
          f.box(0.085,1.76,0.07,OAK,0,0.86,0.829,0,0,0.84)
          f.box(0.7,0.074,0.055,OAK,0,1.68,0.23)
        })
        f.rod(1.455,1.49,0.07,0x722635,0,3.3,0)
        f.rod(1.3,1.355,0.032,0xffe5b6,0,3.37,0)
        for (const s of pm) for (const z of pm) f.box(0.12, 3.3, 0.12, OAK, s * 0.75, 1.7, z * 0.75); f.box(1.8, 0.1, 1.8, OAK, 0, 1.5, 0); for (let k = 0; k < 4; k++) f.at(0, 0, 0, k * H, () => { row(5, (j, a) => f.box(0.34, 1.2, 0.02, j % 2 ? 0xffffff : RED, a * 0.35, 0.86, 0.86)); f.box(1.7, 0.06, 0.06, OAK, 0, 2.0, 0.78) }); f.rod(0.36,0.36,0.62,[0x6a3422,0xa8603a],0,2.18,0,H); for(const s of pm) f.rod(0.34,0.34,0.02,0xfff0d0,0,2.18,s*0.32,H); row(18,(j,a,w)=>f.rod(0.015,0.015,0.012,DARK,0.31*cos(w),2.18+0.31*sin(w),0.336,H)); f.rod(0.145,0.145,0.012,RED,0,2.18,0.334,H); f.cone(1.5, 0.6, [0x8a2f3a, 0xd8605a], 0, 3.6, 0) } else for (const s of pm) {
        f.rod(0.22,0.19,0.44,OAK,s*0.5,0.36,0)
        for(const y of [0.21,0.5]) f.rod(0.22,0.22,0.034,GOLD,s*0.5,y,0)
        row(17,(j)=>{
          const u=j/17; const y=1.29+2.36*u; const x=s*(0.52+0.45*u*u)
          const dx=(j%2?1:-1)*0.47; const z=0.27*cos(j*2.4)
          f.tube([[s*(0.53+0.16*u*u),y,0],[x+dx,y+0.26,z]],0.016,GREEN,0.006)
          small(f,()=>row(7,(k,a)=>f.plate([[0,0],[0.054,-0.085],[0,-0.39],[-0.057,-0.14]],0.005,k%2?0x397750:0x78ad56,x+dx*(0.7+0.15*a),y+0.21+a*0.023,z,0.22*a,j*0.44,dx*2+a*0.32,0)))
          f.box(0.009,0.15,0.009,0xf5e4b5,x+dx,y+0.2,z)
          f.box(0.084,0.284,0.008,[0xe2596a,0xffda76,0x63bde6,0xfff9e2,0x9aca83][j%5],x+dx,y,z,0,j*0.65,0.07)
        })
        f.tube([[s * 0.5, 0.1, 0], [s * 0.55, 1.8, 0], [s * 0.65, 3.4, 0], [s * 0.98, 3.9, 0.1]], 0.05, GREEN,0.018) }
      for (let k = 0; k < 4; k++) { const w = k * H + PI / 4; const p = (u) => [2.1 * u * cos(w), 3.3 - 0.9 * u + 0.5 * u * u, 2.1 * u * sin(w)]; if (up === 'matsuri') { small(f, () => wire(f, [0.3, 0.6, 1].map(p), 0.012, 0x302f39, 4)); for (const u of [0.45, 0.7, 0.95]) { const [x, y, z] = p(u); lantern(f, x, y - 0.2, z, 0.5, u === 0.7 ? 0xffbb48 : 0xe84a32) } } }
    } else {
      const autumn=up==='autumn'; const plum=up==='plum'
      const bark=[0x342330,0x805040]
      const colors=autumn?[[0x86202a,0xdb3520],[0xbc3818,0xff8729],[0xda5d1a,0xffc046]]:plum?[[0x9c1c45,0xe25975],[0xce3151,0xff94a1],[0xf19694,0xffdfd6]]:[[0xca708d,0xffbace],[0xea92b3,0xffdee4],[0xf6b8cb,0xfff3eb]]
      f.tube([[0,0,0],[0.14,0.84,0],[-0.14,1.66,0],[0.06,2.54,0]],0.14,bark,0.056)
      row(11,(k)=>{
        const w=k*2.4; const r=0.96-k*0.057; const y=1.96+0.119*k+0.1*sin(k)
        f.at(0,0,0,w,()=>{
          f.tube([[0.05,1.04+k*0.13,0],[0,y-0.36,r*0.72],[0,y+0.12,r]],0.069,bark,0.019)
          for(const s of pm){
            f.tube([[0,y-0.36,r*0.72],[s*0.27,y+0.095,r*0.89]],0.033,bark,0.009)
            row(4,(j,a)=>{
              const size=plum?0.14:0.241
              f.rock(size,size*0.79,size*1.08,colors[(j+k)%3],s*(0.16+a*0.099),y+0.1+0.15*cos(j*1.9+k),r*0.89+0.16*sin(j*2.4),{seed:k*4+j,fine:0,rough:0.37})
            })
            if(plum) row(4,(j,a)=>f.rock(0.042,0.05,0.04,colors[j%3],s*(0.13+a*0.06),y-0.16+a*0.1,r*0.816,{fine:0}))
          }
        })
      })
      row(24,(j,a,w)=>f.rock(0.047,0.013,0.032,colors[j%3],(0.54+0.49*sin(j*5))*cos(w),0.167,(0.54+0.49*sin(j*5))*sin(w),{fine:0}))
      if(autumn){
        f.box(0.33,0.31,0.29,OAK,0.39,0.304,0.73).box(0.46,0.04,0.38,0xf4d6a2,0.39,0.473,0.73)
        for(let k=0;k<3;k++) row(3-k,(j,a)=>row(3-k,(l,b)=>f.ball(0.05,WHITE,0.39+a*0.103,0.542+k*0.084,0.73+b*0.103)))
        row(13,(k,a,w)=>{
          const h=0.94+0.21*sin(k*4)
          f.at(0,0,0,w,()=>{
            f.tube([[0,0.14,0.78],[0,h*0.79,0.86],[0,h,1]],0.012,0xb8a05a)
            f.turn(0,h+0.08,1.09,0.74,0,0,[1,1.7,1],()=>f.egg(0.035,0.1,0.035,[0xd8c89a,0xfff4d8],0,0,0))
          })
        })
        glow(f,()=>f.rod(0.42,0.42,0.06,LIT,0.1,3.7,-0.3,H))
      } else for(const s of pm){
        f.box(0.038,0.65,0.038,bark,s*0.95,2.24,0.4)
        f.tube([[s*0.95,2.54,0.4],[s*0.42,2.32,0.2]],0.021,bark)
        lantern(f,s*0.95,1.7,0.4,0.6,plum?0xffbc70:0xe84a53)
      }
    }
    f.at(-1.3, 0, 0.85, 0.3, () => { for (const s of pm) f.box(0.05, 1.3, 0.05, OAK, s * 0.36, 0.65, 0); for (const y of [0.75, 1.02, 1.28]) f.box(0.8, 0.04, 0.04, OAK, 0, y, 0); row(2, (k) => row(5, (j, a) => { if ((j + k * 2) % 6) { f.box(0.12, 0.18, 0.012, [0xfff0c8, 0xf6c0d0, 0xc8e4f6, 0xffffff][(j + k) % 4], a * 0.145, 0.62 + k * 0.27, 0.035, 0, 0, 0.08 * sin(j * 3)); f.box(0.009,0.064,0.009,GOLD,a*0.145,0.725+k*0.27,0.035) } })) })
  }

  // ----- the spot that changes with the hour -----
  const crow = () => Shapes.form((f) => { const c = [0x14161e, 0x343b50]; f.egg(0.085, 0.08, 0.16, c, 0, 0.17, 0, -0.35); f.ball(0.062, c, 0, 0.29, 0.1); f.cone(0.024, 0.1, 0x22252e, 0, 0.28, 0.2, H); f.box(0.07, 0.015, 0.14, c, 0, 0.14, -0.2, 0.2); for (const s of pm) { f.rod(0.007, 0.007, 0.1, 0x22252e, s * 0.035, 0.05, 0.02); oval(f, 0xffffff, s * 0.045, 0.31, 0.135, 0.012); f.box(0.013,0.012,0.067,0x252539,s*0.036,0.008,0.032)
      f.rod(0.007,0.007,0.009,0x171925,s*0.045,0.31,0.145,H)
      f.egg(0.02, 0.06, 0.13, [0x121425,0x404967], s * 0.085, 0.18, -0.03, -0.3) } })
  const SHOW = {
    crows: (f) => { for (const [x, z, r, c] of [[-0.35, 0, 0.26, 0xf4f6f8], [0.1, -0.1, 0.3, 0xe4ebf2], [0.45, 0.06, 0.24, 0xf4f6f8], [-0.08, 0.2, 0.2, 0xffe9a8]]) { f.rock(r, r * 0.85, r, c, x, r * 0.75, z, { fine: 1, seed: x * 9 }); f.cone(0.05, 0.12, c, x, r * 1.6, z) } small(f, () => { for (let k = 0; k < 15; k++) { const u = k / 14 - 0.5; const arch = (v) => 0.62 * (1 - 3.6 * v * v) * (1 - 2.2 * u * u) + 0.05; wire(f, [-0.5, -0.25, 0, 0.25, 0.5].map((v) => [u * 1.7, Math.max(0.03, arch(v)), v * 1.0]), 0.007, 0x2f8a7a, 6); wire(f, [-0.5, -0.25, 0, 0.25, 0.5].map((v) => [v * 1.7, Math.max(0.03, 0.62 * (1 - 2.2 * v * v) * (1 - 3.6 * u * u) + 0.05), u * 1.0]), 0.007, 0x2f8a7a, 6) } }); for(const s of pm){
        f.rod(0.025,0.049,0.045,0xa6c8d9,s*0.8,0.27,0.45)
        f.rod(0.024,0.024,0.022,0x3266a0,s*0.8,0.303,0.45)
        f.rod(0.051,0.051,0.061,0xd0ebed,s*0.8,0.14,0.45)
      }
      for (const s of pm) f.as('glass', () => f.rod(0.05, 0.05, 0.26, 0xbfe4f2, s * 0.8, 0.13, 0.45)); f.at(0.95, 0, -0.35, () => { f.box(0.04, 1.2, 0.04, STEEL, 0, 0.6, 0); f.box(0.44, 0.5, 0.03, WHITE, 0, 1.1, 0.03); sign(f, 'ごみ置き場', 0, 1.27, 0.05, 0.4, 0.1, '#2a7a52'); sign(f, '可燃ごみ　水・土', 0, 1.12, 0.05, 0.4, 0.09, null, '#1d2433', { dim: true }); sign(f, 'ネットをかけてください', 0, 0.97, 0.05, 0.4, 0.09, null, '#c8261c', { dim: true }) }) },
    goods: (f, i) => {
      for(const s of pm) for(const z of pm){
        f.box(0.058,0.07,0.086,STEEL,s*0.5,0.152,z*0.28)
        f.rod(0.031,0.031,0.06,STEEL,s*0.5,0.08,z*0.28,0,0,H)
      }
      f.box(1.13,0.084,0.024,0x1c4077,0,0.145,0.359)
      f.rod(0.031,0.031,0.46,DARK,-0.72,1,0,H)
      sign(f,'ワレモノ',-0.387,0.47,0.305,0.165,0.071,'#c53829')
      sign(f,'天地無用',0.857,0.225,0.384,0.158,0.067,'#f7e5c6','#c13727',{dim:true})
      shadow(f, 0.9, 0.6); f.box(1.2, 0.06, 0.72, [0x2a5fa8, 0x5a94d8], 0, 0.2, 0); for (const s of pm) for (const z of pm) f.rod(0.07, 0.07, 0.05, DARK, s * 0.5, 0.08, z * 0.28, 0, 0, H); wire(f, [[-0.62, 0.2, -0.3], [-0.72, 1.0, -0.3], [-0.72, 1.0, 0.3], [-0.62, 0.2, 0.3]], 0.02, STEEL[1], 6); const box = (w, h, d, x, y, z, c = [0xb07a44, 0xe0b27a]) => { small(f,()=>{row(6,(j,a)=>f.box(j%2?0.006:0.012,0.038,0.004,0x484751,x+w*0.24+a*0.016,y+h*0.6,z+d/2+0.007)); f.box(w,0.008,d+0.003,0x90643c,x,y+h-0.021,z) }); f.box(w, h, d, c, x, y + h / 2, z).box(0.06, h + 0.004, d + 0.004, 0xf0dcb0, x, y + h / 2, z); small(f, () => f.box(0.14, 0.09, 0.004, 0xffffff, x + w * 0.24, y + h * 0.6, z + d / 2 + 0.003)) }; box(0.5, 0.34, 0.6, -0.28, 0.23, 0); box(0.46, 0.28, 0.56, 0.24, 0.23, 0); box(0.42, 0.3, 0.44, -0.24, 0.57, 0); box(0.36, 0.24, 0.4, 0.24, 0.51, 0.02, [0x5a94c8, 0xb4dcf0]); box(0.3, 0.2, 0.3, -0.2, 0.87, 0.03); box(0.4, 0.3, 0.36, 0.95, 0.02, 0.2); sign(f, ['宵星運送', '風鈴小包便', '青葉坂運送'][i % 3], 0, 0.14, 0.374, 0.9, 0.1, null, '#ffffff', { dim: true }) },
    lunch: (f, i) => {
      for(const y of [0.292,0.711]) f.box(1.7,0.015,0.012,0xffefd2,0,y,0.332)
      for(const s of pm) f.box(0.04,0.47,0.03,OAK,s*0.823,0.496,0.313)
      sign(f,'唐揚げ・豚の生姜焼き　みそ汁付き',0,0.354,0.345,1.23,0.091,'#fff3db','#553125',{dim:true})
      f.rod(0.147,0.15,0.022,STEEL,0.66,1.023,-0.16).rod(0.032,0.028,0.033,DARK,0.66,1.052,-0.16)
      row(12,(j,a,w)=>f.tube([[-0.1,2.331,-0.1],[-0.1+1.145*cos(w),1.974,-0.1+1.145*sin(w)]],0.012,0xffefcd))
      f.tube([[-0.7,1.82,-0.36],[-0.1,2.23,-0.1]],0.022,STEEL)
      row(5,(j,a)=>{
        const y=0.868+((j*2+i)%3)*0.065
        glass(f,()=>f.box(0.277,0.05,0.227,0xe6f7ff,a*0.32,y-0.022,0.06))
        f.box(0.022,0.009,0.23,0xffe4a3,a*0.32,y+0.007,0.06)
      })
      shadow(f, 1.1, 0.7); f.box(1.7, 0.05, 0.62, OAK, 0, 0.74, 0); for (const s of pm) for (const z of pm) f.box(0.05, 0.72, 0.05, OAK, s * 0.78, 0.37, z * 0.24); f.box(1.72, 0.5, 0.02, [0x2f6a58, 0xc8453a, 0x2a5fa8][i % 3], 0, 0.5, 0.32); sign(f, 'お弁当 500円', 0, 0.52, 0.335, 1.2, 0.26, null, '#fff6e0'); row(5, (j, a) => { for (let n = 0; n < 1 + (j * 2 + i) % 3; n++) { f.box(0.27, 0.06, 0.22, DARK, a * 0.32, 0.8 + n * 0.065, 0.06); if (!n || n === (j * 2 + i) % 3) { const y = 0.835 + n * 0.065; f.box(0.11, 0.02, 0.18, 0xffffff, a * 0.32 - 0.065, y, 0.06); oval(f, RED, a * 0.32 - 0.065, y + 0.012, 0.06, 0.014); f.box(0.1, 0.03, 0.08, [0xb8692a, 0xd8803a, 0xe8c04a][j % 3], a * 0.32 + 0.06, y, 0.1); f.box(0.1, 0.025, 0.07, [0x5a9a4a, 0xe8705a][j % 2], a * 0.32 + 0.06, y, 0.01) } } }); f.rod(0.14, 0.12, 0.24, STEEL, 0.66, 0.9, -0.16); f.rod(0.03, 0.03, 2.1, WHITE, -0.7, 1.05, -0.36); f.cone(1.15, 0.36, [0x2f6a58, 0xf0f4ee], -0.1, 2.15, -0.1); f.at(-0.98, 0, 0.3, () => { f.rod(0.02, 0.02, 1.7, STEEL, 0, 0.85, 0); f.box(0.34, 1.2, 0.01, RED, 0.18, 1.05, 0); f.sign({ t: 'できたて弁当', down: true, at: [0.18, 1.05, 0.008], w: 0.3, h: 1.15, bg: null, fg: '#ffffff', dim: true }) }) },
    cart: (f, i) => { const hot = /winter|autumn/.test(Season.now); const c = hot ? [0x8a3a24, 0xc8603a] : [0x2a86b8, 0x9cdcf0]; shadow(f, 1.0, 0.7)
      for(const y of [0.356,0.884]) f.box(1.32,0.046,0.04,OAK,0,y,0.352)
      f.box(1.086,0.37,0.036,0x502f26,0,0.642,0.363)
      for(const s of pm){
        f.box(0.055,0.56,0.048,OAK,s*0.603,0.62,0.35)
        f.rod(0.066,0.066,0.056,STEEL,s*0.678,0.3,0,0,0,H)
        f.box(0.064,0.057,0.41,OAK,s*0.599,1.824,0.185,0.69)
      }
      f.box(1.47,0.046,0.052,OAK,0,1.989,0.529)
      glow(f,()=>f.box(1.09,0.023,0.04,LIT,0,1.978,0.19))
      if(hot){
        row(13,(j,a)=>f.rock(0.036,0.03,0.035,DARK,-0.1+a*0.065,1.11,0.19,{fine:0,seed:j}))
        f.rod(0.084,0.068,0.047,STEEL,0.48,1.483,-0.2)
      } else {
        f.box(0.24,0.046,0.23,STEEL,-0.35,1.31,0).rod(0.027,0.027,0.129,DARK,-0.128,1.402,0,0,0,H)
        row(4,(j,a)=>f.rod(0.016,0.027,0.05,WHITE,0.3+a*0.1,1.201,-0.14))
      }
      f.box(1.3, 0.62, 0.7, c, 0, 0.62, 0).box(1.36, 0.05, 0.78, OAK, 0, 0.95, 0); for (const s of pm) { f.ring(0.28, 0.03, DARK, s * 0.68, 0.3, 0, 0, H); f.as('small', () => row(6, (j, m, a) => wire(f, [[s * 0.68, 0.3, 0], [s * 0.68, 0.3 + 0.28 * cos(a), 0.28 * sin(a)]], 0.01, STEEL[1], 1))); for (const z of pm) f.box(0.05, 1.1, 0.05, OAK, s * 0.6, 1.5, z * 0.32) } f.box(1.6, 0.07, 1.0, c, 0, 2.06, 0.06, 0.08); row(8, (j, a) => f.box(0.19, 0.16, 0.02, j % 2 ? 0xffffff : c[0], a * 0.19, 1.93, 0.56)); sign(f, hot ? '石焼きいも' : 'かき氷', 0, 0.64, 0.386, 1.0, 0.3, '#fff6e0', hot ? '#8a2f1c' : '#1f6fa8')
      if (hot) { f.box(0.9, 0.14, 0.5, DARK, -0.1, 1.03, 0); row(7, (j, a) => { f.egg(0.13, 0.05, 0.055, [0x7a2f4a, 0xb0567a], -0.1 + a * 0.11, 1.12, 0.06 * sin(j * 2), 0, 1.2 + 0.3 * j); if (j === 3) f.egg(0.05, 0.02, 0.05, 0xffd23a, -0.1, 1.17, 0.02) }); f.rod(0.05, 0.05, 0.5, DARK, 0.48, 1.25, -0.2) } else { f.rod(0.1, 0.12, 0.1, STEEL, -0.35, 1.02, 0).box(0.05, 0.5, 0.05, STEEL, -0.35, 1.25, -0.1); f.as('glass', () => f.box(0.18, 0.18, 0.18, 0xd8f2ff, -0.35, 1.2, 0.02)); f.ring(0.12, 0.015, STEEL[1], -0.18, 1.3, 0, 0, H); row(4, (j, a) => { f.rod(0.03, 0.03, 0.2, [0xe8404a, 0x4ab86a, 0xffd23a, 0x4a94e8][j], 0.3 + a * 0.1, 1.08, -0.14) }); row(2, (j, a) => { f.lathe([[0.03, 0], [0.09, 0.08]], 0xbfe4f2, 0.22 + j * 0.26, 0.98, 0.16); f.cone(0.09, 0.16, [[0xffffff, 0xff8a9a], [0xffffff, 0x8ad89a]][j], 0.22 + j * 0.26, 1.13, 0.16) }) } lantern(f, 0.74, 1.75, 0.5, 0.5, hot ? 0xe84a32 : 0xffbb48) },
    oden: (f, i) => {
      const cedar=[0x47251e,0x79432c]
      row(15,(j,a)=>f.box(0.02,0.66,0.03,cedar,a*0.11,0.51,0.213))
      for(const y of [0.194,0.793]) f.box(1.7,0.054,0.05,cedar,0,y,0.219)
      for(const s of pm){
        f.box(0.07,0.09,1.12,cedar,s*0.89,2.138,0)
        f.box(0.068,0.39,0.068,OAK,s*0.9,0.536,-0.1)
        f.rod(0.083,0.083,0.09,STEEL,s*0.9,0.2,-0.1,0,0,H)
      }
      f.box(2.14,0.055,0.068,cedar,0,2.098,0.503)
      row(3,(j,a)=>f.box(0.011,0.06,0.39,STEEL,-0.302+a*0.185,1.027,-0.08))
      for(const z of [-0.14,-0.02]) f.box(0.77,0.06,0.012,STEEL,-0.3,1.029,z)
      row(3,(j,a)=>{
        f.ring(0.093,0.008,STEEL,a*0.56,0.18,0.72,H)
        f.box(0.158,0.316,0.022,0xffe5b1,0.33+a*0.184,1.53,-0.42)
        f.sign({t:['大根','玉子','ちくわ'][j],down:true,at:[0.33+a*0.184,1.53,-0.404],w:0.108,h:0.27,bg:null,fg:'#49271b',dots:160})
      })
      f.box(0.69,0.035,0.046,cedar,0.33,1.707,-0.42)
      f.rod(0.052,0.043,0.12,0x26365a,0.736,0.991,0.16)
      row(7,(j,a)=>f.rod(0.006,0.005,0.195,0xf1c888,0.736+a*0.012,1.091,0.16,0,0,-a*0.07))
      shadow(f, 1.2, 0.9); f.box(1.7, 0.72, 0.62, OAK, 0, 0.5, -0.1).box(1.9, 0.06, 0.86, [0x9a6440, 0xd8a878], 0, 0.9, 0.0); for (const s of pm) { for (const z of [-0.42, 0.42]) f.box(0.06, 1.4, 0.06, OAK, s * 0.88, 1.5, z); f.rod(0.2, 0.2, 0.07, DARK, s * 0.9, 0.2, -0.1, 0, 0, H) } for (const s of pm) f.turn(0, 2.34, s * 0.32, s * 0.42, 0, 0, () => f.box(2.2, 0.06, 0.78, [0x3a2a26, 0x6a4a3a], 0, 0, 0)); f.box(2.24, 0.08, 0.1, OAK, 0, 2.5, 0); noren(f, 0, 2.05, 0.52, 1.5, [0x8a2f3a, 0x2a3f6a, 0x2f5a4a][i % 3], 5); sign(f, 'おでん', 0, 1.72, 0.555, 0.8, 0.26, null, '#fff6e0'); f.box(0.8, 0.1, 0.42, STEEL, -0.3, 0.97, -0.08); f.box(0.74, 0.02, 0.36, 0xc8904a, -0.3, 1.01, -0.08); const at = (k) => [-0.58 + k % 4 * 0.185, 1.04, -0.2 + Math.floor(k / 4) * 0.12]; for (let k = 0; k < 12; k++) { const [x, y, z] = at(k); if (k % 4 === 0) f.rod(0.05, 0.05, 0.05, [0xe8d8b0, 0xfff6dc], x, y, z); else if (k % 4 === 1) f.egg(0.045, 0.035, 0.035, 0xc88a4a, x, y, z); else if (k % 4 === 2) f.cone(0.05, 0.05, 0x8a8a80, x, y, z); else f.rod(0.028, 0.028, 0.12, 0xe0a860, x, y, z, H) } glow(f, () => { f.box(1.3, 0.03, 0.05, LIT, 0, 2.02, -0.1) }); for (const s of pm) lantern(f, s * 1.02, 1.72, 0.5, 0.72, s > 0 ? 0xe84a32 : 0xffbb48); row(3, (j, a) => { f.rod(0.16, 0.14, 0.05, RED, a * 0.56, 0.44, 0.72); for (let k = 0; k < 3; k++) f.rod(0.014, 0.014, 0.42, STEEL, a * 0.56 + 0.1 * cos(k * 2.1), 0.22, 0.72 + 0.1 * sin(k * 2.1)) }); f.rod(0.03, 0.05, 0.2, 0xf4f6f8, 0.44, 1.03, 0.1); f.rod(0.03, 0.03, 0.12, RED, 0.62, 0.99, 0.12); row(2, (j, a) => f.lathe([[0.03, 0], [0.08, 0.06]], [0x2a3f6a, 0xe8eef4], 0.2 + a * 0.5, 0.93, 0.28)) }
  }
  C.timely = (g, random, i) => { // drawn when its hour comes, thrown away when it is over
    g.userData.passes = true; if (typeof document === 'undefined') return () => {}
    let shown = ''; let group = null; let extra = null
    const show = (name) => {
      if (group) { g.remove(group); group.traverse((o) => { if (o.geometry) o.geometry.dispose() }) } shown = name; extra = null; group = Shapes.form((f) => SHOW[name](f, i)); const who = { goods: [{ x: -1.05, z: 0.1, yaw: H, kind: 'trolley', figure: 'hood' }], lunch: [{ x: 0.2, z: -0.62, yaw: 0, kind: 'clerk' }, { x: 0.75, z: 1.05, yaw: PI, kind: 'phone' }], cart: [{ x: 0.1, z: -0.72, yaw: 0, kind: 'clerk' }], oden: [{ x: 0.1, z: -0.72, yaw: 0, kind: 'cook' }, { x: 0.56, z: 0.7, yaw: PI, kind: 'eat' }] }[name]
      if (who) { extra = Crowd.indoors(who); group.add(extra) }
      if (name === 'crows') { extra = [crow(), crow(), crow()]; group.add(...extra) } g.add(group); let a = g; while (a && !a.userData.carry) a = a.parent; if (a) Shapes.carry(a)
    }
    return (t) => {
      const now = C.at(WeatherShow.hour); if (now !== shown) show(now); if (!extra) return
      if (Array.isArray(extra)) extra.forEach((c, k) => { const s = t * 0.35 + k * 2.1; const hop = Math.max(0, sin(s * 5)) * (sin(s * 0.7) > 0.2 ? 1 : 0); c.position.set([1.0, -0.95, 0.35][k] + 0.18 * sin(s), hop * 0.09 + (k === 2 ? 0.55 : 0), [0.5, 0.35, -0.05][k] + 0.14 * cos(s * 0.8)); c.rotation.set(sin(s * 2.7) > 0.75 ? 0.5 : 0, [-1.9, 1.7, 0.4][k] + 0.5 * sin(s * 0.6), 0) }); else extra.updateTime()
    }
  }
  // the shutters of the market stalls: down from ten at night till half past seven, a picture on each
  C.shutter = (g, random, i) => {
    g.userData.passes = true; const at = Shapes.form((f) => {
      const [ink,sun] = [[0x264d79,0xdc5544],[0x713448,0xfbb447],[0x235c57,0xe09c65]][i%3]
      f.box(1.94,2.1,0.03,[0x9aa9b8,0xe5e8e6],0,1.34,0)
      f.box(1.94,0.06,0.06,DARK,0,0.28,0)
      for(const s of pm){
        f.box(0.055,2.1,0.052,ink,s*0.941,1.34,0)
        f.box(0.182,0.057,0.03,DARK,s*0.58,0.426,0.02).box(0.151,0.018,0.015,STEEL,s*0.58,0.417,0.038)
      }
      f.rod(0.361,0.361,0.009,sun,0.19,1.741,0.023,H)
      f.plate([[-0.84,1.19],[-0.47,1.43],[-0.23,1.78],[-0.05,1.78],[0.24,1.42],[0.72,1.19]],0.006,ink,0,0,0.032,0,0,0,0)
      f.plate([[-0.387,1.551],[-0.23,1.78],[-0.05,1.78],[0.14,1.544],[-0.024,1.619],[-0.089,1.537],[-0.19,1.65],[-0.28,1.556],[-0.314,1.618]],0.005,0xfff3db,0,0,0.039,0,0,0,0)
      small(f,()=>{
        for(const s of pm) row(3,(j,a)=>f.box(0.31-0.065*j,0.025,0.009,0xfff7de,s*(0.58+0.063*a),1.63+s*0.18+a*0.054,0.043))
        row(7,(j,a)=>{ for(const r of [0.054,0.088,0.122]) f.ring(r,0.009,ink,a*0.244,1.036,0.042,0,0,0,PI) })
        row(20,j=>f.box(1.84,0.009,0.006,0x8592a0,0,0.36+j*0.105,0.049))
      })
      sign(f,['またあした','おやすみなさい','本日は閉店しました'][i%3],0,0.726,0.055,1.38,0.216,'#f8efdb','#24324e',{dim:true})
    }); g.add(at); let down = -1
    return (t, dt) => { const h = typeof window.WeatherShow === 'undefined' ? 12 : WeatherShow.hour; const want = h >= 22 || h < 7.5 ? 1 : 0; down = down < 0 ? want : down + Math.max(-dt / 5, Math.min(dt / 5, want - down)); at.visible = down > 0.01; at.scale.y = Math.max(0.02, down); at.position.set(0, 2.4 * (1 - down), 1.26) }
  }
  C.KINDS = ['koban', 'parking', 'works', 'goshuin', 'feast']
  return C
})()
if (typeof module !== 'undefined') module.exports = Corners; else window.Corners = Corners
