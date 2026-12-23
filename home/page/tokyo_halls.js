;(function () {
  'use strict'
  window.Piece = window.Piece || {}
  const ink = 0x16344d, steel = 0xabcddd, white = 0xf1f9ff, ice = 0x67ffff, gold = 0xffda89
  const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

  function towers (f) {
    const b = f.box.bind(f)
    const light = (...a) => f.as('glow', () => b(...a))
    function board (t, x, y, z, w, h, down = false) {
      b(w + .05, h + .05, .08, ink, x, y, z)
      f.sign({ t, at: [x, y, z + .06], w, h, down, bg: '#102d44', fg: '#ffffff', dots: 144 })
    }
    function garden (x, y, z, n, tree = false) {
      b(n * .2, .15, .34, white, x, y + .075, z)
      times(n, i => f.rock(.15, .125 + i % 3 * .025, .16, i % 2 ? 0x4abe69 : 0x9ee547, x + (i - n / 2 + .5) * .2, y + .2, z, { fine: 0 }))
      if (tree) {
        f.rod(.042, .07, .92, 0x76503b, x, y + .55, z)
        f.rock(.34, .48, .32, [0x198963, 0xb7ef55], x, y + 1.1, z, { fine: 1 })
      }
    }

    // Build adjacent panes on shared edges, including the changes in slope.
    const batches = new Map()
    function face (color, a, d, c, e) {
      if (!batches.has(color)) batches.set(color, [])
      const p = batches.get(color)
      p.push(...a, ...d, ...c)
      if (e) p.push(...a, ...c, ...e)
    }
    function skin (lo, hi, floor, trim) {
      lo.forEach((a, i) => {
        const j = (i + 1) % lo.length
        const d = lo[j], c = hi[j], e = hi[i]
        if (trim) return face(trim, a, d, c, e)
        const u = mix(a, e, .83), v = mix(d, c, .83)
        const k = (i * 13 + floor * 7 + i * floor * 3) % 31
        const glass = k < 4 ? gold : k < 8 ? 0x71cee2 : [0x14617a, 0x205376, 0x237e92, 0x176985][i % 4]
        face(glass, a, d, v, u)
        face(floor % 5 === 4 ? steel : ink, u, v, c, e)
      })
    }
    function lid (ring, center) {
      ring.forEach((p, i) => face(steel, center, p, ring[(i + 1) % ring.length]))
    }

    // Station Tower — successive folds in the two broad elevations.
    function slab ([x, y, z, w, d]) {
      const corners = [[x - w, y, z + d], [x + w, y, z + d], [x + w, y, z - d], [x - w, y, z - d]]
      return corners.flatMap((p, i) => {
        const n = i % 2 ? 5 : 9
        return times(n, j => mix(p, corners[(i + 1) % 4], j / n))
      })
    }
    const sections = [
      [-1.04, 2.74, -.59, 1.34, 1.21], [-1.16, 4.82, -.35, 1.29, 1.35],
      [-1.26, 8.24, -.83, 1.06, .92], [-.87, 12.23, -.88, 1.52, 1.33], [-.74, 14.51, -.81, 1.34, 1.15]
    ]
    sections.slice(1).forEach((end, i) => {
      const start = sections[i], n = Math.round((end[1] - start[1]) / .57)
      times(n, j => skin(slab(mix(start, end, j / n)), slab(mix(start, end, (j + 1) / n)), j + i * 4))
      const a = slab(start), c = slab(end)
      a.forEach((p, k) => {
        const next = (k + 1) % a.length
        const dx = Math.sign(a[next][0] - p[0]), dz = Math.sign(a[next][2] - p[2])
        const tip = ([x, y, z], t) => [x + dx * t - dz * .055, y, z + dz * t + dx * .055]
        const q = c[k], w = k % 14 === 0 || k % 14 === 9 ? .077 : .039
        face(white, tip(p, 0), tip(p, w), tip(q, w), tip(q, 0))
        face(steel, p, tip(p, 0), tip(q, 0), q)
        const back = ([x, y, z]) => [x + dx * w, y, z + dz * w]
        face(steel, tip(p, w), back(p), back(q), tip(q, w))
      })
    })
    b(.39, 3.78, .61, ink, -1.92, 11.9, .25)
    board('TOKYO NODE', -1.92, 11.9, .59, .4, 3.7, true)
    b(2.79, .14, 2.43, white, -.74, 14.55, -.81)
    light(2.8, .055, 2.44, ice, -.74, 14.57, -.81)
    b(2.27, .055, 1.09, ink, -.74, 14.645, -.39)
    light(2.15, .025, .97, 0x29ddea, -.74, 14.68, -.39)
    garden(-.74, 14.62, -1.59, 12)
    for (const s of [-1, 1]) {
      b(.052, .17, 2.34, steel, -.74 + s * 1.35, 14.7, -.81)
      light(2.72, .045, .045, ice, -.74, 14.77, -.81 + s * 1.15)
      b(2.69, .14, .033, 0x429ab3, -.74, 14.68, -.81 + s * 1.15)
    }

    // Mori Tower — elliptical curtain wall rising into a swept crown.
    const oval = (y, slope = 0, r = 1) => times(20, i => {
      const a = i * Math.PI / 10
      return [1.63 + .86 * r * Math.sin(a), y + slope * Math.sin(a), .22 + 1.47 * r * Math.cos(a)]
    })
    times(13, i => skin(oval(2.74 + i * .515), oval(3.255 + i * .53), i))
    skin(oval(9.435), oval(10.39, .77), 0, 0x50acc6)
    skin(oval(10.39, .77), oval(10.62, .77), 0, white)
    lid(oval(10.62, .77), [1.63, 10.62, .22])
    oval(2.74).forEach(([x, y, z], i) => {
      const h = 7.85 + .77 * Math.sin(i * Math.PI / 10)
      b(.037, h, .037, steel, x, y + h / 2, z)
    })
    for (const [color, p] of batches) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
      g.computeVertexNormals()
      f.add(g, color)
    }

    // T-Deck and its planted overlook
    b(2.87, .23, 2.15, white, .56, 4.73, .39)
    b(2.83, .29, .055, 0x439bb4, .56, 4.98, 1.42)
    light(2.88, .05, .065, gold, .56, 5.14, 1.42)
    b(2.78, .31, .05, steel, .56, 4.99, -.65)
    garden(-.31, 4.845, 1.19, 5)
  }

  const pi = Math.PI, H = pi / 2, pm = [-1, 1]
  const red = 0xf33949, sun = 0xffba24, blue = 0x2463cb, mint = 0x20c2ac
  const pink = 0xff559b, wood = 0xc76e40, cream = 0xffebc7, violet = 0x6942ae
  function kit (f) {
    const b = f.box.bind(f), r = f.rod.bind(f), at = f.at.bind(f)
    const lit = (...a) => f.as('glow', () => b(...a))
    const glass = (...a) => f.as('glass', () => b(...a))
    function tag (t,x,y,z,w,h,bg = '#12324b',fg = '#ffffff') {
      b(w+.05,h+.05,.18,ink,x,y,z-.06)
      f.sign({t,at:[x,y,z+.05],w,h,bg,fg,dots:160})
    }
    function shell (w,d,z,c,wall,front = true) {
      const m = (z-d)/2
      b(2*w,.1,z+d,c,0,.05,m)
      b(2*w,.22,z+d,white,0,4.11,m)
      b(2*w,3.9,.14,wall,0,2.05,-d+.07)
      pm.forEach(s => {
        b(.14,3.9,z+d-.14,wall,s*(w-.07),2.05,m+.07)
        if (front) {
          glass(w-1.2,3.86,.05,0x61cdec,s*(w+.9)/2,2.05,z-.12)
          times(4,i=>b(.085,3.9,.14,steel,s*(1+(w-1.2)*i/3),2.05,z-.12))
          b(w-1.2,.16,.15,ink,s*(w+.9)/2,.18,z-.12)
        }
        lit(.18,.06,z+d-.6,0xfff4cb,s*w*.48,3.97,m)
      })
      if (front) b(w*2-.28,.9,.16,ink,0,3.55,z-.12)
    }
    function stool (x,z,c) {
      r(.2,.22,.06,ink,x,.13,z)
      r(.055,.055,.32,steel,x,.32,z)
      r(.25,.23,.1,c,x,.53,z)
    }
    function mug (x,y,z) {
      r(.068,.05,.15,cream,x,y+.075,z)
      r(.059,.059,.008,0x562430,x,y+.151,z)
      b(.065,.06,.033,cream,x+.07,y+.08,z)
    }
    function counter (x,z,w,c) {
      b(w-.1,.87,.59,c,x,.535,z)
      b(w,.1,.7,cream,x,1.02,z)
      b(w-.09,.07,.6,ink,x,.2,z)
    }
    function mirror (w) {
      b(w,2,.1,ink,0,1.36,0)
      b(w-.12,1.87,.035,[0x70b6dc,white],0,1.36,.06)
      pm.forEach(s=>b(.062,1.16,.012,white,s*.1,1.36,.084,0,0,-.46))
    }
    return {b,r,at,lit,glass,tag,shell,stool,mug,counter,mirror}
  }

  // The folded towers above a tree-lined market concourse.
  Piece.toranomon = (f) => {
    const {b,r,at,lit,glass,tag,shell,stool,mug,counter} = kit(f)
    at(0,0,0,0,[1.5,1.465,1.5],towers)
    shell(3.9,3.78,4,0xffe7bc,0x94d7e5)
    b(7.88,.14,.46,white,0,3.12,3.94)
    tag('TORANOMON HILLS',0,3.59,4,4.5,.57)
    times(12,i=>b(.54,3.44,.04,[ink,0x6ce2ed],(i-5.5)*.63,2.04,-3.777))
    times(9,i=>b(.045,.012,7.6,0xe5b981,(i-4)*.83,.101,.1))
    pm.forEach(s=>{
      times(9,i=>{
        b(.08,3.9,.08,white,s*3.86,2.05,-3.64+i*.91)
        b(.03,2.86,.81,[0x166488,0x64cde9],s*3.89,1.74,-3.2+i*.84)
      })
      const x = s*3.12
      r(.45,.32,.55,white,x,.375,3.02)
      r(.065,.11,2.4,wood,x,1.8,3.02)
      times(5,i=>f.rock(.48,.59,.49,[0x11885a,i%2?0xd6f84c:0x5ae974],x+.32*Math.sin(i*2),2.76+.13*i,3.02+.32*Math.cos(i*2),{fine:0}))
    })
    times(18,i=>{
      const h = .18+i*.195
      b(.295,h,1.12,[0x7f9db4,0xa9c4d6],-2.5+i*.295,.1+h/2,-2.94)
      b(.286,.032,1.13,steel,-2.5+i*.295,.11+h,-2.94)
    })
    pm.forEach(s=>{
      glass(6.24,.8,.06,ice,0,2.17,-2.94+s*.59,0,0,.584)
      b(6.29,.09,.1,ink,0,2.61,-2.94+s*.59,0,0,.584)
    })
    at(-3.16,0,.07,H,()=>{
      counter(0,0,3.86,wood)
      times(17,i=>b(.075,.72,.04,0xffaf53,-1.76+i*.22,.61,.3))
      tag('T-MARKET',0,2.68,-.53,2.98,.48)
      tag('COFFEE',-.92,1.99,-.53,1.32,.33)
      tag('パン工房',.92,1.99,-.53,1.32,.33)
      b(.88,.6,.43,ink,-1,1.37,-.08)
      b(.94,.16,.52,red,-1,1.6,-.04)
      times(3,i=>mug(-1.32+i*.32,1.07,.22))
      times(2,j=>{
        b(1.55,.045,.56,white,.88,1.1+j*.29,0)
        times(5,i=>{
          const x = .28+i*.3
          b(.235,.135,.34,j?sun:0xcf7226,x,1.19+j*.29,0)
          b(.04,.016,.28,cream,x,1.26+j*.29,0,1.1)
        })
      })
      pm.forEach(s=>b(.036,.65,.59,ink,.88+s*.76,1.395,0))
      glass(1.5,.64,.03,ice,.88,1.4,.3)
      b(1.57,.05,.64,wood,.88,1.72,0)
    })
    for (const z of [-1.44,.09]) {
      r(.06,.17,.7,ink,2.78,.45,z)
      r(.42,.42,.08,wood,2.78,.84,z)
      mug(2.78,.88,z)
      stool(1.95,z,sun)
    }
    at(2.24,0,1.58,-.59,()=>{
      counter(0,0,1.67,mint)
      tag('INFO',0,.61,.32,.94,.31)
      b(.45,.48,.36,white,0,1.31,0)
      b(.7,.55,.51,white,0,1.8,0)
      b(.58,.36,.05,ink,0,1.79,.26)
      pm.forEach(s=>{
        b(.18,.2,.22,white,s*.23,2.08,0,0,0,.54*s)
        lit(.065,.14,.02,ice,.13*s,1.81,.29)
        b(.15,.35,.16,white,.29*s,1.37+.14*s,0,0,0,-.38)
      })
      b(.36,.08,.39,red,0,1.51,0)
      b(.1,.1,.08,sun,0,1.48,.2)
    })
  }

  // Six small absurdities under the pleated glass curtain.
  Piece.museum = (f) => {
    const {b,r,at,glass,lit,tag,shell,mug} = kit(f)
    shell(4.48,2.67,3.32,cream,white,false)
    b(8.8,3.6,4.36,steel,0,6,-.46)
    b(8.99,.18,5.99,white,0,7.89,.3)
    pm.forEach(s=>{
      times(9,i=>b(.07,3.48,.28,i%3?ink:mint,s*4.41,6,-2.26+i*.45))
      b(.14,.37,.51,ink,s*.65,.285,.56)
    })
    times(10,i=>b(.73,2.76,.06,[steel,white],(i-4.5)*.86,2.12,-2.668))
    times(15,i=>b(.42,2.88,.08,i%4?white:mint,(i-7)*.57,6,-2.65))
    const wave = x=>2.69+.5*Math.sin(1.62*x+.48)
    times(24,i=>{
      const x = (i-12)*.37, z = wave(x), dz = wave(x+.37)-z
      const w = Math.hypot(.37,dz)
      at(x+.185,0,z+dz/2,-Math.atan2(dz,.37),()=>{
        const low = i>=9 && i<15?3.02:.1
        b(.045,7.8-low,.09,steel,-w/2,(7.8+low)/2,0)
        times(8,j=>{
          if (j<3 && low>1) return
          const y = .58+j*.96
          if (j<4) glass(w,.95,.04,0x58cbe6,0,y,0)
          else b(w,.92,.046,(i+j*3)%11?[0x328fa1,0xb9f8ee]:gold,0,y,0)
          b(w+.018,.046,.12,white,0,y+.46,0)
        })
      })
    })
    b(3.3,.12,1.45,ink,0,3.04,2.6)
    b(3.05,.82,.14,ink,0,3.51,3.22)
    tag('六本木美術館',0,3.51,3.325,2.99,.65,'#fff6da','#172d42')
    function picture (k) {
      const c = [sun,pink,mint,blue,red,violet][k]
      b(1.68,1.68,.09,ink,0,1.83,0)
      b(1.57,1.57,.03,cream,0,1.83,.05)
      b(1.4,1.4,.02,c,0,1.83,.075)
      tag(['月の卵','空飛ぶ寿司','富士の湯','夜の猫','食パン王','雨のち魚'][k],0,.8,0,.78,.19)
      let z = .087
      const p = (x,y,w,h,col,a=0)=>b(w,h,.014,col,x,1.83+y,z+=.012,0,0,a)
      const dot = (x,y,d,col)=>r(d,d,.013,col,x,1.83+y,z+=.012,H)
      dot(.39,.39,.19,k===0?red:sun)
      if (!k) {
        dot(-.1,-.08,.48,white)
        dot(.02,-.07,.27,sun)
        p(-.38,.34,.37,.09,ink,.45)
      } else if (k===1) {
        pm.forEach(s=>times(3,i=>p(s*(.4+i*.038),i*.09,.26,.07,white,s*.49)))
        p(0,-.16,.7,.34,white)
        p(0,.04,.88,.18,red)
        p(0,-.07,.17,.45,ink)
      } else if (k===2) {
        p(0,-.28,.78,.78,blue,.785)
        p(0,.15,.32,.32,white,.785)
        p(0,-.46,1.38,.46,0x54cffa)
        dot(.37,-.23,.11,sun)
        p(.25,-.24,.1,.04,red)
      } else if (k===3) {
        pm.forEach(s=>p(.29*s,.13,.29,.29,ink,.785))
        dot(0,-.14,.45,ink)
        pm.forEach(s=>dot(.18*s,-.1,.098,gold))
        p(0,-.24,.12,.08,pink)
      } else if (k===4) {
        p(0,-.14,.78,.78,wood)
        p(0,-.14,.67,.67,cream)
        times(3,i=>p((i-1)*.19,.32,.25,.25,sun,.785))
        pm.forEach(s=>dot(s*.15,-.08,.05,ink))
        p(0,-.26,.15,.055,red)
      } else {
        times(5,i=>p(-.5+i*.17,.39,.04,.18,ice,-.38))
        p(.35,-.15,.33,.33,sun,.785)
        p(-.13,-.15,.67,.39,red)
        dot(-.32,-.11,.087,white)
        dot(-.34,-.11,.046,ink)
      }
      b(.06,.42,.06,ink,0,3.79,.6)
      lit(.52,.11,.19,gold,0,3.55,.6)
    }
    times(4,i=>at((i-1.5)*2.09,0,-2.52,()=>picture(i)))
    pm.forEach(s=>at(s*4.3,0,-.5,-s*H,()=>picture(s<0?4:5)))
    b(1.65,.12,.55,wood,0,.52,.56)
    at(-3.08,0,1.26,()=>{
      b(.86,.72,.86,white,0,.46,0)
      f.ring(.52,.122,red,0,1.42,0,.16,.48)
      f.ring(.44,.096,blue,0,2.11,0,0,-.8)
      f.ball(.23,sun,0,2.69,0)
    })
    at(3.13,0,1.14,()=>{
      r(1.08,.24,2.71,[0x647892,steel],0,1.455,0)
      r(1.19,1.19,.15,wood,0,2.89,0)
      r(1.16,1.16,.48,0x234352,0,3.2,0)
      times(12,i=>at(0,0,0,i*pi/6,()=>b(.11,.59,.08,gold,0,3.24,1.15)))
      tag('CAFE',0,3.21,1.22,.92,.32)
      r(.79,.76,.1,wood,0,1.05,0)
      mug(-.56,1.1,.35)
    })
  }

  // A silver spiral of shop windows and a candy-coloured fitting floor.
  Piece.drum = (f) => {
    const {b,r,at,lit,glass,tag,counter,mirror,stool} = kit(f)
    at(0,0,-.15,()=>{
      const disk = (radius,h,c,y)=>f.add(new THREE.CylinderGeometry(radius,radius,h,36),c,0,y,0)
      disk(3.13,.1,cream,.05)
      disk(3.14,.26,ink,4)
      disk(3,10.76,[0x8197ad,white],9.49)
      disk(3.09,.16,red,14.92)
      times(8,j=>{
        disk(3.036,.11,steel,4.47+j*1.22)
        disk(3.02,.28,j===7?red:ink,4.75+j*1.22)
      })
      times(36,i=>at(0,0,0,(i+.5)*pi/18,()=>{
        b(.044,10.61,.07,white,0,9.51,3)
        times(6,j=>{
          if ((i+3*j)%5<2) b(.41,.21,.06,(i+j)%3?mint:gold,0,4.75+j*1.22,3.012)
        })
        if (i<2 || i>33) return
        if (i<6 || i>29) glass(.54,3.77,.045,ice,0,1.985,3.05)
        else b(.54,3.77,.11,i%2?0xffdae6:0xffe9ed,0,1.985,3.05)
        b(.05,3.77,.13,ink,.264,1.985,3.05)
        b(.54,.17,.15,pink,0,.185,3.05)
      }))
      for (const a of [0,pi]) at(0,0,0,a,()=>{
        b(2.95,1.22,.48,ink,0,13.43,2.82)
        b(2.74,.65,.46,ink,0,3.41,2.87)
        tag('渋谷 104',0,13.43,3.07,3.89,1.46,'#e91a39')
        tag('POP CLOSET',0,3.41,3.16,3.42,.72,'#fa3076')
      })
      times(12,i=>at(0,0,0,i*pi/6,()=>{
        lit(.83,.07,.1,i%2?pink:gold,0,3.84,1.65)
      }))
      at(0,0,-2.41,()=>{
        counter(0,0,1.64,pink)
        tag('CASH',0,.61,.33,.98,.34)
        b(.48,.24,.34,ink,.28,1.19,0)
        b(.39,.13,.035,ice,.28,1.21,.17)
        times(3,i=>b(.36,.06,.35,[mint,red,sun][i],-.43,1.1+i*.06,0))
        tag('NEW DROP',0,2.51,-.52,1.54,.4,'#733bbb')
      })
      at(-1.79,0,-1.79,pi/4,()=>{
        b(1.18,2.27,.73,violet,0,1.235,0)
        tag('プリクラ',0,2.14,.39,1.03,.32,'#f42493')
        b(.86,1.23,.06,pink,0,1.23,.39)
        b(.74,.58,.04,ice,0,1.26,.44)
        r(.11,.11,.08,ink,0,1.72,.46,H)
        b(.67,.11,.24,cream,0,.82,.51)
        times(4,i=>b(.13,.15,.04,i%2?sun:mint,-.26+.17*i,.49,.39))
      })
      at(1.83,0,-1.83,-pi/4,()=>{
        b(1.42,2.31,.38,blue,0,1.255,-.13)
        times(4,j=>{
          b(1.39,.055,.39,white,0,.51+j*.48,.24)
          times(3,i=>{
            const x = (i-1)*.44, y = .57+j*.48
            b(.36,.07,.18,white,x,y,.26)
            b(.32,.11,.17,[red,sun,mint,pink][(i+j)%4],x,y+.08,.26)
            b(.15,.11,.17,ink,x-.085,y+.15,.26)
            b(.12,.03,.018,cream,x+.04,y+.09,.35,0,0,.42)
          })
        })
        tag('KICKS',0,2.33,.12,1.12,.26)
      })
      at(2.94,0,0,-H,()=>{
        b(1.48,2.54,.15,violet,0,1.37,-.08)
        mirror(1.32)
      })
      at(-2.46,0,0,H,()=>{
        pm.forEach(s=>{
          b(.055,1.72,.06,ink,s*.73,.96,0)
          b(.15,.08,.63,ink,s*.73,.14,0)
        })
        b(1.52,.065,.065,sun,0,1.82,0)
        times(8,i=>at((i-3.5)*.18,0,0,-.93,()=>{
          const c = [pink,red,cream,blue,mint,sun,violet,white][i]
          b(.035,.22,.035,ink,0,1.72,0)
          b(.41,.71,.1,c,0,1.27,0)
          pm.forEach(s=>b(.15,.31,.085,c,s*.22,1.47,0,0,0,s*.39))
          b(.39,.07,.012,white,0,1.25,.053)
        }))
      })
      pm.forEach(s=>{
        stool(s*1.98,.84,violet)
        at(s*1.63,0,1.94,s*.49,()=>{
          r(.36,.36,.1,ink,0,.15,0)
          pm.forEach(q=>{
            b(.116,.78,.15,white,q*.11,.59,0)
            b(.14,.16,.24,ink,q*.11,.28,.04)
            b(.105,.61,.12,white,q*.268,1.2,0,0,0,q*.14)
          })
          b(.42,.62,.24,s>0?pink:mint,0,1.22,0)
          b(.44,.13,.26,ink,0,1.05,0)
          r(.075,.075,.19,white,0,1.57,0)
          f.egg(.155,.205,.154,white,0,1.77,0)
          r(.2,.23,.1,s>0?sun:violet,0,1.93,0)
          if (s>0) r(.22,.35,.36,violet,0,.86,0)
          else pm.forEach(q=>b(.18,.35,.23,blue,q*.11,.85,0))
        })
      })
    })
  }

  // Twin broadcast blocks, sky bridges and the live evening bulletin.
  Piece.studio = (f) => {
    const {b,r,at,tag,shell,lit,stool,mirror,mug} = kit(f)
    shell(4.48,2.17,2.12,0x52658b,ink)
    tag('台場テレビ',0,3.53,2.12,3.48,.63,'#f23833')
    pm.forEach(s=>{
      const x = s*3.29
      b(2.02,6.76,3.48,[0x829cb8,white],x,7.6,-.12)
      b(2.2,.23,3.68,white,x,11,-.12)
      times(9,i=>{
        const y = 4.57+i*.72
        pm.forEach(q=>{
          b(2.06,.48,.085,i%4?0x266799:0x42b6da,x,y,-.12+q*1.75)
          b(.085,.48,3.52,0x3377a5,x+q*1.015,y,-.12)
          b(.08,.51,.47,i%3?ice:sun,x+q*1.045,y,-.87+i%4*.47)
        })
      })
      times(5,i=>{
        b(.09,6.71,3.69,steel,x+(i-2)*.48,7.56,-.12)
        b(2.19,6.71,.09,white,x,7.56,-1.7+i*.79)
      })
      times(8,i=>b(.06,3.65,.11,steel,s*4.46,2.04,-1.86+i*.52))
      b(.92,2.94,.13,blue,s*3.75,1.65,1.96)
      times(4,i=>b(.56,.22,.07,[red,gold,mint,white][i],s*3.75,.75+i*.54,2.04))
    })
    times(5,i=>{
      const y = 4.75+1.48*i
      b(4.66,.47,2.07,steel,0,y,-.33)
      b(4.62,.21,2.11,ink,0,y,-.33)
      times(6,j=>b(.082,1.06,.09,white,(j-2.5)*.82,y-.72,-1.29))
      if (i<2) times(6,j=>b(.082,1.06,.09,white,(j-2.5)*.82,y-.72,.66))
    })
    f.ball(1.66,[0x708696,white],.45,8.51,.47)
    f.ring(1.66,.046,ink,.45,8.51,.47,H)
    times(16,i=>at(.45,8.51,.47,i*pi/8,()=>lit(.29,.18,.07,i%3?ice:gold,0,-.21,1.64)))
    b(.08,.88,.08,ink,-3.45,11.55,0)
    lit(.12,.12,.12,red,-3.45,11.94,0)
    times(13,i=>b(.55,2.8,.04,[blue,ice],(i-6)*.66,2.04,-2.178))
    b(3.36,2.86,.11,blue,0,1.88,-1.99)
    times(14,i=>{
      const h = .43+(i*7%9)*.138
      b(.218,h,.08,i%2?ink:0x328dd2,(i-6.5)*.23,.52+h/2,-1.92)
      times(3,j=>lit(.108,.053,.018,j===1?gold:ice,(i-6.5)*.23,.66+j*.115,-1.87))
    })
    tag('BAY NEWS',0,2.58,-1.87,2.66,.56)
    b(2.36,.8,.59,ink,0,.5,-.26)
    b(2.7,.116,.82,steel,0,.958,-.26)
    b(2.44,.094,.64,red,0,.79,-.26)
    tag('LIVE',0,.48,.058,1.23,.35,'#f12b44')
    pm.forEach(s=>{
      stool(s*.69,-1.38,blue)
      b(.49,.48,.1,blue,s*.69,.74,-1.62)
      b(.41,.018,.32,white,s*.69,1.025,-.3,0,.14*s)
      b(.025,.025,.27,red,s*.6,1.046,-.29,0,.23)
      mug(s*1.07,1.016,-.32)
      at(3.46*s,0,1.32,pi+s*1.02,()=>{
        times(3,i=>at(0,0,0,i*2*pi/3,()=>{
          b(.069,1.17,.069,steel,0,.67,.181,.31*-1)
          b(.13,.09,.13,ink,0,.145,.353)
        }))
        r(.135,.13,.22,ink,0,1.27,0)
        b(.46,.41,.63,ink,0,1.55,0)
        b(.49,.23,.39,steel,0,1.55,-.09)
        r(.14,.17,.25,ink,0,1.56,.4,H)
        r(.106,.106,.03,blue,0,1.56,.53,H)
        b(.34,.21,.045,ice,0,1.56,-.32)
        lit(.104,.08,.11,red,0,1.79,.2)
      })
      b(7.85,.08,.08,steel,0,3.53,s*.96)
      pm.forEach(q=>b(.065,.48,.065,steel,q*3.82,3.76,s*.96))
      times(5,i=>{
        b(.08,.33,.08,ink,(i-2)*1.62,3.38,s*.96)
        at((i-2)*1.62,3.11,s*.96,s>0?pi:0,()=>{
          b(.47,.34,.34,ink,0,0,0,.51)
          lit(.38,.27,.05,i%2?gold:white,0,-.086,.16,.51)
        })
      })
    })
    b(2.47,2.88,.1,0x119bee,-3.02,1.88,-1.99)
    tag('あすの天気',-3.02,2.99,-1.91,1.88,.34)
    times(9,i=>b(.28,.24,.055,mint,-3.83+i*.194,1.02+i*.157+.12*Math.cos(i*.86),-1.9,0,0,.46))
    b(.46,.39,.07,mint,-2.23,2.43,-1.9,0,0,.39)
    r(.25,.25,.058,sun,-3.68,2.33,-1.87,H)
    times(3,i=>r(.143,.143,.068,white,-2.72+i*.18,1.13+(i%2)*.095,-1.86,H))
    times(3,i=>b(.044,.17,.041,ice,-2.7+i*.17,.85,-1.86,0,0,-.32))
    b(2.58,3.36,.1,0x23df70,3.02,1.78,-1.99)
    b(.1,3.36,2.37,0x23df70,4.29,1.78,-.72)
    b(2.54,.014,2.39,0x23df70,3.04,.107,-.72)
    at(-4.295,0,.02,H,()=>{
      mirror(1.6)
      pm.forEach(s=>times(6,i=>lit(.112,.112,.09,gold,s*.74,.78+i*.29,.099)))
      b(1.8,.09,.47,white,0,.94,.23)
      times(6,i=>{
        const x = -.56+.21*i
        b(.12,.15,.12,[red,pink,blue][i%3],x,1.06,.28)
        b(.08,.065,.08,ink,x,1.165,.28)
      })
    })
  }
})()
