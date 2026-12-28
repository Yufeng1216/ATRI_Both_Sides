// The homes of the people who live in Tokyo (../residents/<id>.json), each of its own kind: a flat high in a tower, a room in a
// dormitory, a flat on the ground floor of a block, a house shared with a father. Which house of which ward it is, what ground it
// covers, its doors, where one lies, sits and what there is to do in there. All in the measure of the house: x to the right, z to
// the street, seen from before it (upstairs in the tower: of the flat, whose window looks away from the street: `up`).
// (`uses` lie before the thing, on its front: whoever looks for the way takes the nearest free spot, which must not be behind the house)
// What they look like: tokyo_family_homes.js and tokyo_home_<id>.js; who may in and out: ../homes.js.
// `own`: only for whoever lives there; `who`: only for that one of them; the rest is for guests too. ATRI and the other residents do nothing in there.
// `name` is for the lists the residents choose from; on a prompt it stands only once they have told you what they are called.
'use strict'
const Family = (() => {
  const node = typeof module !== 'undefined'; const Walk = node ? require('./walk') : window.Walk; const Planet = node ? require('./planet') : window.Planet; const M = node ? require('./tokyo_map') : window.TokyoMap
  const Mansion = node ? require('./tokyo_mansion') : window.Mansion; const UP = Mansion.HIGH[3] - 0.14
  const own = (q) => ({ ...q, own: true })
  const sleep = (at) => own({ at, look: [0, 1], say: '躺下睡觉', does: '的床上睡觉', on: '躺在', pose: 'sleep' })
  const seat = (at, look, say, does, pose, item) => ({ at, look, say, does, on: '坐在', pose, item })
  const use = (at, say, does, pose, item, secs, told) => ({ at, from: 1.35, say, does, on: '在', pose, item, secs, told: told.split('|') })
  // foot: the ground it covers, [x0, x1, z0, z1]; takes: the house beside it that made room; door: the way in (room: the one of the room); hinge, wide,
  // turn or slide as in doors.js, face: across the house, y: how high; inside: the first place behind it; holds: what is home, [x0, x1, z0, z1]
  const ALL = {
    shibu: { // a house of two storeys with her father's workshop beside it
      ward: 'harajuku', name: '小涩的家', at: [-25.9059, 1.3755, 0.2248], foot: [[-2.45, 4.75, -2.35, 3.35], [4.75, 6.25, -1.2, 2.3]], holds: [[-2.35, 4.65, -2.3, 2.15]],
      door: { hinge: [4.31, 2.27], wide: 1.12, slide: -1.08 }, room: { hinge: [0.6, -1.55], wide: 1.1, face: Math.PI / 2, turn: -1.57 }, inside: [3.6, 0.75],
      seats: [
        sleep([-1.7, 1.77, -0.4]),
        own(seat([-1.4, 0.45, -1.2], [-1, 0], '坐到书桌前', '的书桌前把数学卷子折小', 'sit+write', 'pen')),
        own(seat([-1.7, 0.2, 0.5], [0, 1], '坐下打游戏', '的电视前打格斗游戏', 'floor+write', 'pad')),
        own(seat([3.1, 0.2, -0.1], [-1, 0], '坐下吃饭', '的矮桌旁吃晚饭', 'floor+tea', 'noodles')),
        seat([-1.0, 0.2, 0.5], [0, 1], '拿起二号手柄', '的电视前拿着二号手柄', 'floor+write', 'pad'),
        seat([2.3, 0.2, 0.68], [0, -1], '坐到矮桌边', '的矮桌边喝麦茶', 'floor+tea', 'cup')
      ],
      uses: [
        own(use([1.5, -1.45], '煎玉子烧', '的灶台前煎甜玉子烧', 'paint', '', 20, '甜的，卷了四层。')),
        own(use([-0.3, 0.1], '拉伸', '的地板上做睡前拉伸', 'stretch', '', 18, '脚尖碰到了。')),
        own(use([-0.1, 1.3], '打电话', '里给京都的姐姐打电话', 'think', 'phone', 20, '姐姐那边也下雪了。')),
        use([-1.95, 0.95], '看看奖牌', '的墙边看一排奖牌', 'peer', '', 6, '最旧的那块是小学运动会的，纸做的。|第二名比第一名多一块。旁边写着：“下次。”|挂钩上还空着一个位置。'),
        use([1.25, 0.95], '看看相机', '的架子前看爸爸的旧相机', 'peer', '', 6, '皮套磨得发亮，胶卷还剩三张。|镜头里倒着映出整个屋子。|相机旁边夹着一张照片：姐妹俩，在外婆家门口。'),
        use([3.55, -1.3], '看看修理台', '的修理台前看拆开的相机', 'peer', '', 6, '螺丝按大小排在磁盘里，一颗都没少。|镜头座空着，零件摊在白布上，旁边画了一张图。|台灯还是热的，椅子转开了一半。')
      ]
    },
    vivi: { // a room in the dormitory of a bakery
      ward: 'beika', name: '薇薇的家', at: [-30.9508, 2.3198, 0.2536], foot: [[-2.45, 7.25, -2.35, 2.5]], takes: [5.4, 0.2], holds: [[-2.35, 7.15, 0.35, 2.15], [-2.35, 0.55, -2.3, 0.36], [4.15, 7.15, -2.3, 0.36]],
      door: { hinge: [2.9, 2.18], wide: 1.1, turn: 1.6 }, room: { hinge: [0.55, 0.75], wide: 1.1, face: Math.PI / 2, turn: 1.57 }, inside: [2.35, 1.0],
      seats: [
        sleep([-1.68, 0.42, -0.43]),
        own(seat([-0.91, 0.45, 0.98], [-1, 0], '坐下写配方', '的小圆桌旁改配方', 'sit+write', 'pen')),
        seat([-1.64, 0.45, 0.25], [0, 1], '尝一块草莓蛋糕', '的小圆桌旁吃草莓蛋糕', 'sit+tea', 'cake'),
        seat([5.35, 0.45, 1.16], [0, 1], '坐下喝杯茶', '的公用厨房里喝茶', 'sit+tea', 'cup')
      ],
      uses: [
        own(use([6.5, -1.15], '看火候', '的大烤箱前等面包出炉', 'pick', '', 20, '还差两分钟。')),
        own(use([6.35, -0.45], '揉面', '的操作台前揉面', 'piano', '', 24, '面团像耳垂一样软了。')),
        own(use([-0.6, 1.5], '浇草莓', '的窗边给草莓浇水', 'pour', 'can', 14, '又红了一颗。')),
        use([-1.05, -1.1], '看全家福', '的床头看全家福', 'peer', '', 6, '五个孩子从高到矮，最小的那个举着打蛋器。|相框边上写着：第一次离开家的那天。|哥哥姐姐都在笑，她一个人在哭。'),
        use([6.35, 0.15], '看配方', '的配方绳前看夹着的配方', 'peer', '', 6, '“砂糖90克”划掉，“80克”划掉，“85克！！”|第七版的角上画了一只哭脸的猫。|有一张只写了一行：要让人吃完还想笑。'),
        use([-0.45, -1.6], '数猫', '的窗台前数猫', 'think', '', 6, '杯子、钟、罐子、靠垫……数到第九只，它眨了眨眼。|招财猫举的是打蛋器。|尾巴在走，原来是钟。'),
        use([2.35, 0.75], '看留言板', '的走廊里看留言板', 'peer', '', 6, '“三号房的伞，谁拿错了？”底下画了一把哭着的伞。|本周值日：浴室、走廊、垃圾。最后一栏画着一只猫。|“烤箱今晚七点到九点有人用，闻到香味的请来吃。”')
      ]
    },
    victoria: { // a flat up in a tower; the lift is one of storeys.js
      ward: 'roppongi', name: '维多利亚的家', at: [-22.348, -7.5118, 1.5708], foot: [[-2.5, 2.5, -7.6, 2.5]], takes: [0.1, -5], holds: [[-2.35, 2.35, -7.1, -2.7], [-2.35, 0.7, -2.71, 2.15]],
      up: { y: 18, z: -4.95 }, door: { hinge: [-0.5, -2.7], wide: 1.1, turn: 1.57, y: 18 }, inside: [1.05, -1.2], step: [0, 3.5],
      seats: [
        sleep([1.82, 0.44, 1.05]),
        own(seat([-0.9, 0.46, 1.08], [0, 1], '坐到缝纫机前', '的窗边踩缝纫机', 'sit+write')),
        seat([0.1, 0.42, 0], [-0.25, 0.97], '坐到丝绒凳上', '的丝绒凳上喝红茶', 'sit+tea', 'cup')
      ],
      uses: [
        own(use([0.3, 0.72], '别珠针', '的人台前给裙子别珠针', 'paint', '', 20, '腰线再收半指。')),
        own(use([-1.65, -0.7], '选布料', '的布料墙前挑布', 'pick', '', 14, '这一卷，像雨后的叶子。')),
        own(use([-0.4, -1.3], '画纸样', '的裁剪台前画纸样', 'write', 'pen', 22, '一条很长的弧线，一笔画完。')),
        own(use([1.05, 1.5], '读家里的信', '的木箱旁读家里寄来的信', 'read', 'letter', 18, '妈妈说，院子里的苹果收了。')),
        use([0.55, 0.72], '看没做完的裙子', '的人台前看没做完的裙子', 'peer', '', 6, '左边是绸缎，右边还是白坯布，粉笔线画到一半。|珠针排得比尺子还直。|裙摆里侧绣着很小的一行字，看不清，也没有问。'),
        use([-1.7, 0.95], '看纽扣', '的纽扣罐前看纽扣', 'peer', '', 6, '贝壳的、木头的、玻璃的，按颜色排成一道虹。|有一罐只装着一颗，标签写着“第一颗”。|晃一晃，像下小雨。'),
        use([-0.1, 1.6], '看看窗外', '的北窗前看城市', 'think', '', 8, '车灯沿着高架一点一点挪。|远处有一栋楼，每扇窗亮的颜色都不一样。|玻璃凉凉的，楼下的声音传不上来。')
      ]
    },
    maya: { // a flat on the ground floor of a block, off an open gallery
      ward: 'shibuya', name: '玛雅的家', at: [-29.6446, 1.4925, 0.3127], foot: [[-6.05, 2.45, -2.35, 2.5]], holds: [[-1.95, 2.35, -2.3, 1.05], [-6, 2.35, 1, 2.3]], step: [-0.86, 3.28],
      door: { hinge: [-0.31, 1.03], wide: 1.1, turn: 1.6 }, inside: [-0.62, 0.33],
      seats: [
        sleep([-1.34, 0.28, -0.44]),
        own(seat([1.25, 0.46, -0.4], [0, 1], '坐下练鼓', '的窗边敲哑鼓垫', 'sit+piano')),
        seat([0.2, 0.22, -0.85], [0, -1], '坐下听唱片', '的音箱前听唱片', 'floor')
      ],
      uses: [
        own(use([0.2, -1.5], '放唱片', '的唱机前放下唱针', 'pick', '', 12, '沙——然后是鼓。')),
        own(use([-0.15, 0.05], '练舞', '的镜子前练舞', 'dance', '', 24, '第三个八拍，终于对上了。')),
        own(use([0.94, 0.4], '擦球鞋', '的窗下擦旧球鞋', 'pick', '', 16, '鞋底磨平了，舍不得扔。')),
        use([1.7, -1.05], '看唱片墙', '的唱片墙前看封套', 'peer', '', 6, '不按字母排，按“几点听”排。最下面一格是凌晨三点。|抽出一张，里面夹着一张旧船票。|有一格空着，标签写着：借出去的。'),
        use([-0.45, -0.29], '看没拆的纸箱', '的床尾看没拆的搬家纸箱', 'think', '', 6, '胶带上叠着三个地址，都划掉了。|箱子上写着“重要”，上面摆着一杯水。|轻轻一推，里面叮的一声。'),
        use([0.27, 0.45], '照照镜子', '的镜子前跟自己招手', 'wave', '', 5, '镜子里的人慢半拍。|镜框上贴着胶条，记着脚的位置。')
      ]
    },
    chiffon: { // the storey over your flat in the tower by the bay (tokyo_mansion.js), behind a door of her own; her elder sister lives with her (WITH)
      ward: 'odaiba', name: '雪纺的家', at: [15.2, 21.3, Math.PI], foot: [], holds: [[-3.05, 3.05, -2.7, 2.75]], site: 'mansion',
      up: { y: UP, same: true }, door: { ...Mansion.DOOR, y: UP }, inside: [-1.55, -2.1], step: [0, 5],
      seats: [
        { ...sleep([2.44, 0.66, -1.05]), who: 'chiffon' }, { ...sleep([1.5, 0.66, -0.84]), who: 'eku', does: '的大床外侧睡觉' }, // a bed for two
        { ...own(seat([2.3, 0.46, 0.34], [1, 0], '坐到修书桌前', '的修书桌前补一本旧书', 'sit+write', 'pen')), who: 'eku' },
        own(seat([-2.24, 0.46, -1.0], [-1, 0], '坐到梳妆台前', '的梳妆台前梳头发', 'sit')),
        own(seat([0.75, 0.2, 2.06], [0, 1], '坐到小钢琴前', '的玩具钢琴前弹练习曲', 'floor+piano')),
        seat([-1.28, 0.2, 1.25], [1, 0], '坐到软垫上', '的圆桌边吃戚风蛋糕', 'floor+tea', 'cake'), seat([0.08, 0.2, 1.25], [-1, 0], '坐到软垫上', '的圆桌边喝草莓牛奶', 'floor+tea', 'cup'),
        seat([1.95, 0.5, 1.45], [-0.3, 0.95], '坐进蛋壳吊椅', '的蛋壳吊椅里看海', 'sit')
      ],
      uses: [
        own(use([-2.2, 1.55], '看烤箱', '的小烤箱前等戚风蛋糕长高', 'peer', '', 20, '长高了！长高了！')),
        own(use([-2.2, 0.75], '打发蛋白', '的料理台前打发蛋白', 'paint', '', 22, '盆倒过来也不会掉，就成功了。')),
        own(use([-2.2, 2.15], '煮热可可', '的料理台边煮热可可', 'pour', '', 16, '两杯，小的那杯多放一颗棉花糖。')),
        use([2.15, 0.34], '看看修书桌', '的修书桌前看一本拆开的旧书', 'peer', '', 6, '线拆了一半，每一帖都夹着编号的小纸条。|糨糊碗旁边放着半块巧克力，包装纸折得很整齐。|薄得像雾的纸，补在一个虫洞上，几乎看不出来。'),
        own(use([-0.06, -1.95], '挑衣服', '的衣柜前挑今天穿什么', 'think', '', 16, '蝴蝶结要左边还是右边？')),
        own(use([0.75, -0.6], '练跳舞', '的地毯中间学跳舞', 'dance', '', 22, '转圈的地方又多转了一圈。')),
        use([-0.06, -1.95], '看看衣柜', '的衣柜前看一排小裙子', 'peer', '', 6, '按颜色排的：草莓、奶油、薄荷、天空。|最里面那件大毛衣的袖子特别长。|柜门上贴着一张纸：明天穿这件！（划掉）这件！'),
        use([-2.2, 1.3], '闻闻烤箱', '的小烤箱前闻香味', 'think', '', 6, '是香草和鸡蛋的味道。|计时器是一只小鸡，它还没有叫。|玻璃后面，蛋糕正在一点一点长高。'),
        use([2.15, 2.15], '抱抱玩偶', '的玩偶堆前抱起一只熊', 'hug', '', 6, '最大的那只熊叫“店长”。|每一只都系着蝴蝶结，每一个结都有点歪。|软得整条胳膊都陷进去了。'),
        use([-0.4, 2.35], '看看窗外', '的落地窗前看海湾', 'peer', '', 7, '摩天轮正好在窗户正中间。|往下数一层，就是我的窗户。|窗上贴着一朵云，外面也有一朵。')
      ]
    }
  }
  // the tower's lift, and what stands on her storey, as storeys.js wants it: in the measure of the house
  const { y: Y, z: Z } = ALL.victoria.up; const flat = (x, z, w, d) => [-x, Z - z, w, d]
  ALL.victoria.tower = {
    NAMES: ['1楼 大堂', '7楼'], HIGH: [0.14, Y + 0.14], IN: [-2.3, 2.3, -7.05, 2.1], LIFT: { x: -1.8, z: -0.3 }, SOLID: [[
      [-1.8, -0.3, 0.52, 0.53], [1.53, -0.27, 0.83, 2.5], // the lift; the neighbours
      flat(-0.9, -2.25, 1.4, 0.06), flat(1.95, -2.25, 0.35, 0.06), // the wall her door is in
      flat(-2.1, -0.8, 0.21, 1.38), flat(-2.2, 1.05, 0.12, 0.38), flat(-2.1, 1.05, 0.16, 0.29), flat(-0.4, -1.91, 0.68, 0.29), flat(2.17, -1.55, 0.13, 0.44), // cloth, buttons, the cutting table, shoes
      flat(1.82, 0.23, 0.46, 0.95), flat(1.83, 1.55, 0.41, 0.22), flat(-0.9, 1.8, 0.71, 0.27), flat(-0.9, 1.08, 0.2, 0.2), flat(0.4, 1.3, 0.24, 0.24), flat(0.1, 0, 0.29, 0.29), flat(-0.41, 0.07, 0.17, 0.17) // bed, trunk, machine, chair, the dress, ottoman and its table
    ]]
  }
  const WITH = { eku: 'chiffon' } // who lives in whose home
  const F = { ALL, IDS: Object.keys(ALL), DOORS: {}, home: (id) => WITH[id] || id }
  for (const id in ALL) { const { door, room } = ALL[id]; F.DOORS[id] = { home: id, ...door }; if (room) F.DOORS[id + '.room'] = { home: id, ...room } } // as in doors.js
  const o = () => Planet.get('tokyo'); const yaw = ([u, v]) => Math.atan2(-u, -v)
  F.place = (id) => { const q = ALL[id]; return q.place || (q.place = M.put(M.no[q.ward], q.at)) } // on the planet's map
  const by = (at, [x, z]) => Math.hypot(at[0] - x, at[1] - z) < 0.5; const sheet = (id, x, z) => { const [u, v, a] = ALL[id].at; const c = Math.cos(a); const s = Math.sin(a); return [u + x * c + z * s, v - x * s + z * c] }
  F.is = (ward, p) => F.IDS.find((id) => ALL[id].ward === ward && !ALL[id].site && by(ALL[id].at, p)) // whose house that is, if it is one of these
  F.gone = (ward, p) => F.IDS.some((id) => ALL[id].ward === ward && ALL[id].takes && by(sheet(id, ...ALL[id].takes), p)) // whether it made room for one of these
  F.feet = (ward) => F.IDS.filter((id) => ALL[id].ward === ward).flatMap((id) => ALL[id].foot.map(([x0, x1, z0, z1]) => [...sheet(id, (x0 + x1) / 2, 0), ALL[id].at[2], (x1 - x0) / 2, -z0, z1])) // as tokyo_sites.js has the measure of a house: [x, z, turned, to the side, back, front]
  // what stands low goes down with the ground (shapes.js, bed): so do they who sit on it
  const drop = (x, y, z) => { const k = Math.max(0, Math.min(1, y - 0.3)); const R = o().r + 1; return (R - Math.sqrt(R * R - x * x - z * z)) * (1 - k * k * (3 - 2 * k)) }
  F.on = (id, [x, y, z], look = [0, -1]) => { const { up } = ALL[id]; const p = up && up.same ? Walk.on(o(), F.place(id), [x, up.y + y, z], yaw(look)) : up ? Walk.on(o(), F.place(id), [-x, up.y + y, up.z - z], yaw(look) + Math.PI) : Walk.on(o(), F.place(id), [x, y, z], yaw(look)); return { x: p.x, y: p.y - (up ? 0 : drop(x, y, z)), z: p.z, yaw: p.yaw } }
  // where on the floor of the house p is: [x, z]
  F.local = (id, p) => { const [px, pz, a = 0] = F.place(id); const v = Walk.way(o(), o().mid[0] + px, o().mid[1] + pz); const w = Walk.way(o(), p.x, p.z); const d = v[0] * w[0] + v[1] * w[1] + v[2] * w[2]; if (d < 0.9) return [99, 99]; const R = o().r + 1 + (ALL[id].up ? ALL[id].up.y : 0); const t = Walk.turned(v, w.map((q, i) => (q / d - v[i]) * R), true); const c = Math.cos(a); const s = Math.sin(a); return [t[0] * c - t[2] * s, t[0] * s + t[2] * c] }
  F.holds = (id, p) => { const { holds, up } = ALL[id]; if (p.y !== undefined && Math.abs(p.y - 64 - (up ? up.y : 0)) > (up && up.same ? 1.3 : 4)) return false; const [x, z] = F.local(id, p); return holds.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1) } // within its walls (a tower stands on what nobody walks on: it can do without the height)
  const told = (id, q) => ({ home: id, ...(q.own ? { own: true } : {}), ...(q.who ? { who: q.who } : {}), say: q.say, does: `${q.on}${ALL[id].name}${q.does}`, pose: q.pose || '', item: q.item || '' })
  F.seats = () => F.IDS.flatMap((id) => ALL[id].seats.map((q) => { const p = F.on(id, q.at, q.look); const [mx, mz] = o().mid; return { ...told(id, q), ...(q.pose === 'sleep' ? { look: p.yaw } : {}), at: [p.x - mx, p.y, p.z - mz], yaw: p.yaw } })) // as in ../seats.js
  F.uses = () => F.IDS.flatMap((id) => ALL[id].uses.map((q) => { const { up } = ALL[id]; const p = F.on(id, [q.at[0], up ? 0.14 : 0, q.at[1]]); const [mx, mz] = o().mid; return { ...told(id, q), at: [p.x - mx, p.z - mz], ...(up ? { y: p.y } : {}), from: q.from, secs: q.secs, told: q.told } })) // as in ../uses.js
  F.shy = (does) => F.IDS.reduce((s, id) => s.replace(ALL[id].name, '一户人家'), does) // without saying whose
  return F
})()
if (typeof module !== 'undefined') module.exports = Family; else window.Family = Family
