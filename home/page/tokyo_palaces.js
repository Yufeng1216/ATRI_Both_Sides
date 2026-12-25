(() => {
  window.Piece = window.Piece || {}
  const P = Math.PI, H = P / 2, sides = [-1, 1]
  const ink = 0x20203e, milk = 0xffefd0, gold = 0xffb535, red = 0xf33428, wood = 0x893b32
  const sea = 0x14869b, mint = 0x60ffe6, pink = 0xff719a, sky = 0x65dafa
  const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i - (n - 1) / 2, i, i * P * 2 / n))
  function kit (f) {
    const b = f.box.bind(f)
    const lit = (...a) => f.as('glow', () => b(...a))
    const glass = (...a) => f.as('glass', () => b(...a))
    const tag = (t,x,y,z,w,h,bg='#202044',fg='#fff3c7',down=false) =>
      f.sign({ t, at:[x,y,z], w,h,bg,fg,down,dots:150 })
    const egg = (x,y,z,w,h,d,c,r=0) => f.add(new THREE.SphereGeometry(1,8,5),c,x,y,z,0,0,r,{scale:[w,h,d]})
    const cyl = (x,y,z,r,h,c,t=r,n=12,a=0) => f.add(new THREE.CylinderGeometry(t,r,h,n),c,x,y,z,a)
    const art = (x,y,z,c,p,r=0) => f.add(new THREE.ShapeGeometry(new THREE.Shape(p.map(([u,v]) => new THREE.Vector2(u,v)))),c,x,y,z,0,0,r)
    const bar = (a,d,w,c) => {
      const v = new THREE.Vector3(...d).sub(new THREE.Vector3(...a))
      const g = new THREE.BoxGeometry(w,v.length()+.005,w)
      g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize())))
      f.add(g,c,...a.map((x,i)=>(x+d[i])/2))
    }
    function room (w,l,r,h,c,floor,ceil) {
      if (floor) b(w*2,.1,r+l,floor,0,.05,(r-l)/2)
      b(w*2,.16,r+l,ceil,0,h+.08,(r-l)/2)
      b(w*2,h-.1,.16,c,0,h/2+.05,.08-l)
      for (const s of sides) {
        b(.16,h-.1,l+r-.32,c,s*(w-.08),h/2+.05,(r-l)/2)
        b(w-1.15,h-.1,.16,c,s*(w+1.15)/2,h/2+.05,r-.08)
        b(.13,3,.22,ink,s*1.22,1.6,r-.11)
      }
      b(2.3,h-3,.16,c,0,(h+3)/2,r-.08)
    }
    function bench (x,z,w,c) {
      for (const s of sides) b(.12,.34,.44,ink,x+s*(w/2-.17),.27,z)
      b(w,.12,.52,c,x,.5,z)
      b(w,.44,.1,c,x,.77,z+.22)
      b(w,.05,.11,gold,x,.96,z+.22)
    }
    function clock (x,y,z,r) {
      f.at(x,y,z,0,r,()=>{
        cyl(0,0,0,1,.22,gold,1,24,H)
        cyl(0,0,.12,.87,.05,milk,.87,24,H)
        row(12,(_,i,a)=>b(.055,.15,.035,ink,.72*Math.sin(a),.72*Math.cos(a),.16,0,0,-a))
        b(.08,.62,.04,ink,.17,.22,.19,0,0,-.67)
        b(.09,.47,.04,ink,-.16,.13,.22,0,0,.9)
      })
    }
    return { b,lit,glass,tag,egg,cyl,art,bar,room,bench,clock }
  }

  // A little ocean under sixty floors of sky
  Piece.sunshine = (f) => {
    const { b,lit,glass,tag,egg,cyl,art,bar,room,bench } = kit(f)
    const blue = 0x163478
    room(3.6,2.7,2.8,3.9,blue,0x306db0,0x144e97)
    b(7.2,.43,5.5,milk,0,4.27,.05)
    b(4.6,17,3.5,0xb4c7db,0,12.95,-.2)
    row(4,(_,i,a)=>f.at(0,0,-.2,a,()=>{
      const w = i%2 ? 3.5 : 4.6, z = i%2 ? 2.3 : 1.75
      row(24,(j,k)=>{
        b(w-.32,.43,.045,[0x334872,0x75bade],0,13+j*.68,z)
        lit(.29,.34,.035,k%4 ? 0x9bdafd : 0xffdc89,(k*7%9-4)*.31,13+j*.68,z+.022)
      })
      row(7,j=>b(.08,16.7,.09,milk,j*(w-.34)/6,13,z+.045))
      b(.24,17,.22,milk,w/2-.08,13,z-.07)
      if (i) b(6.87-(i%2?1.7:0),2.19,.04,[0x114480,0x59ccff],0,1.86,i%2?3.59:2.49)
      if (i) { // fish, bubbles and waves on the wall round the tank
        const w1=6.87-(i%2?1.7:0), z1=(i%2?3.59:2.49)+.022, flat=(g,c,x,y,sx=1,sy=1,r=0)=>f.add(g,c,x,y,z1,0,0,r,{scale:[sx,sy,1]})
        row(Math.round(w1/.62),(j,k)=>{ const u=k===undefined?j:k; const x=j*.62; f.as('small',()=>f.box(.02,2.19,.02,0x2b6fae,x+.31,1.86,z1)) })
        for (let k=0;k<9;k++) { const x=((k*2.37)%1-.5)*(w1-.9), y=1.15+(k*.71)%1.45, e=k%2?1:-1, q=.8+(k%3)*.35, c=[0xe8f8ff,0xffc46a,0x9fe6ff][k%3]
          flat(new THREE.CircleGeometry(.13*q,14),c,x,y,1.55,.8); flat(new THREE.CircleGeometry(.1*q,3),c,x-e*.24*q,y,1,1.1,e>0?0:Math.PI); f.ball(.018,ink,x+e*.11*q,y+.02,z1+.012) }
        for (let k=0;k<14;k++) f.ring(.035+(k%3)*.022,.009,0xd6f4ff,((k*1.618)%1-.5)*(w1-.4),1+(k*.53)%1.7,z1+.01)
        f.box(w1,.07,.06,milk,0,2.94,z1).box(w1,.16,.08,ink,0,.82,z1)
      }
    }))
    b(4.86,.5,3.8,milk,0,21.52,-.2)
    b(2.85,.63,2.3,0xb5ceea,0,22,-.2)
    b(.08,1.1,.08,ink,0,22.75,-.2)
    for (const s of sides) {
      lit(.14,.18,.14,red,s*2,21.85,-.2)
      row(4,j=>lit(.42,1.9,.05,sky,s*2.4+j*.52,1.65,2.8))
      bench(s*2.13,2.26,1.43,sky)
    }
    b(6.96,.8,.14,ink,0,3.46,2.76)
    tag('空の水族館',0,3.46,2.86,4,.69,'#12428c')
    lit(6.8,.07,.13,mint,0,3.02,2.8)
    lit(6.8,3.61,.06,[0x0e278b,0x13eaff],0,2,-2.5)
    glass(6.81,3.5,.04,sky,0,2,-1.83)
    for (const y of [.24,3.75]) b(6.86,.28,.76,ink,0,y,-2.16)
    function fish (x,y,z,s,c) {
      f.at(x,y,z,0,[s,Math.abs(s),Math.abs(s)],()=>{
        art(0,0,0,c,[[-.24,0],[-.46,.18],[-.43,-.15]])
        egg(0,0,0,.31,.16,.1,c)
        b(.07,.29,.206,milk,-.04,0,0)
        b(.05,.055,.16,ink,.18,.045,0)
      })
    }
    row(17,(j,i)=>fish(j*.36,.9+(i*7%9)*.28,-2.17,i%3?.64:-.86,[gold,pink,mint][i%3]))
    f.at(.05,2.1,-2,0,()=>{
      art(0,0,0,ink,[[-1.32,.51],[-.34,.21],[0,.32],[.42,.16],[1.35,.4],[.61,-.17],[0,-.3],[-.62,-.15]])
      egg(0,-.04,.02,.46,.24,.11,0xc1e6ff)
      for (const s of sides) b(.065,.07,.06,ink,s*.21,0,.12)
      art(0,0,.14,ink,[[-.11,-.1],[.11,-.1],[0,-.16]])
      bar([0,-.23,0],[.55,-.93,0],.035,ink)
    })
    row(25,(j,i)=>{
      b(.12,.24+(i%4)*.14,.13,[mint,red,pink][i%3],j*.26,.47,-2.12,0,0,j*.04)
      lit(.049,.05,.04,milk,j*.25,.78+(i*5%13)*.22,-1.93)
    })
    // Open lower sides let visitors circle back under the arch
    f.as('glass',()=>f.add(new THREE.CylinderGeometry(1.15,1.15,1.52,24,1,true,H,P),0x35dfff,0,1.66,.87,H))
    for (const z of [.11,1.63]) {
      f.ring(1.15,.048,mint,0,1.66,z,0,0,0,P)
      for (const s of sides) b(.09,1.56,.09,sea,s*1.15,.88,z)
    }
    for (const s of sides) b(.075,.075,1.56,sea,s*1.15,1.66,.87)
    row(11,j=>b(.08,.008,4.27,0x62c4ec,j*.53,.104,.47))
    for (const x of [-2.22,2.22]) lit(.24,.07,4.32,mint,x,3.89,.39)
    for (const y of [.28,3.7]) cyl(-2.9,y,-.69,.53,.36,sea)
    f.as('glass',()=>cyl(-2.9,1.99,-.69,.49,3.1,sky))
    row(4,(j,i)=>{
      const x=-2.88+.14*Math.sin(i*3.6), y=2.12+j*.73
      f.as('glow',()=>egg(x,y,-.65,.23,.17,.21,i%2?pink:mint))
      row(5,k=>bar([x+k*.075,y,-.65],[x+k*.084+.06,y-.42,-.65],.024,milk))
    })
    f.at(-3,0,1.06,H,()=>{
      b(1.42,.26,.79,milk,0,.23,0)
      glass(1.46,.86,.05,sky,0,.79,.41)
      b(1.47,.05,.07,mint,0,1.21,.41)
      for (const s of sides) f.at(s*.33,.36,0,-s*.38,s<0?.84:1,()=>{
        egg(0,.45,0,.26,.49,.23,ink)
        egg(0,.38,.1,.22,.36,.16,milk)
        for (const q of sides) {
          b(.06,.075,.07,milk,q*.092,.73,.166)
          b(.15,.06,.21,gold,q*.12,.03,.07)
          egg(.24*q,.44,0,.07,.24,.1,ink,q*.4)
        }
        b(.13,.08,.16,gold,0,.62,.22)
      })
    })
    f.at(3.08,0,.06,-H,()=>{
      b(2.22,2.23,.12,sea,0,1.21,-.29)
      tag('うみの店',0,2.1,-.2,1.9,.34)
      for (const y of [.65,1.31]) {
        b(2.21,.09,.63,milk,0,y,0)
        row(4,(j,i)=>{
          egg(j*.51,y+.23,.06,.21,.2,.18,[pink,sky,gold,mint][i])
          for (const s of sides) b(.035,.05,.05,ink,j*.51+s*.08,y+.24,.22)
          b(.12,.04,.05,milk,j*.51,y+.15,.22)
        })
      }
    })
  }

  // Ryogoku, with a miniature shrine canopy over the clay
  Piece.sumo = (f) => {
    const { b,lit,tag,cyl,art,bar,room,egg } = kit(f)
    const green = 0x198575, plum = 0x681d55
    room(5.78,3.08,4.38,4.94,milk,0xe09a59,wood)
    function hip (w,d,y,h,c) {
      const section = (a,t,r) => [[-a,t,-r],[a,t,-r],[a,t,r],[-a,t,r]]
      const rings = [section(w,y,d),section(w-d*.38,y+h*.27,d*.62),section(w-d*.87,y+h,d*.13)]
      for (let i=0;i<2;i++) {
        const v = [...rings[i],...rings[i+1]]
        const g = new THREE.BufferGeometry()
        g.setAttribute('position',new THREE.Float32BufferAttribute(v.flat(),3))
        g.setIndex(row(4,(_,j)=>[j,j+4,(j+1)%4,j+4,(j+1)%4+4,(j+1)%4]).flat())
        const flat = g.toNonIndexed()
        flat.computeVertexNormals()
        f.add(flat,c)
        for (let j=0;j<4;j++) bar(v[j],v[j+4],.055*d,green)
      }
      b(w*2,.06*d,d*2,green,0,y,0)
      b(2*(w-d*.85),.085*d,d*.27,green,0,y+h,0)
      b(2*(w-d*.75),.062*d,.16,ink,0,y+h+.06*d,0)
      for (const s of sides) {
        row(17,j=>{
          const x=j*(w-d*.87)/8
          bar([x,y+h,s*d*.13],[x,y+h*.27,s*d*.62],.025*d,green)
          bar([x,y+h*.27,s*d*.62],[x,y,s*d],.025*d,green)
        })
      }
    }
    f.at(0,0,.65,()=>hip(5.94,3.88,5.19,3.39,[0x25877b,0x8bc791]))
    for (const s of sides) {
      f.at(s*5.78,0,.65,s*H,()=>{
        row(6,(j,i)=>{
          b(.86,1.76,.055,wood,j*1.18,2.55,0)
          lit(.73,1.58,.04,i%2?gold:milk,j*1.18,2.55,.04)
          b(.07,1.71,.07,wood,j*1.18,2.55,.07)
          b(.8,.06,.07,wood,j*1.18,2.5,.07)
          b(.13,4.9,.22,wood,j*1.18,.05+2.45,-.11)
        })
      })
      f.at(0,0,s>0?4.38:-3.08,s>0?0:P,()=>{
        row(11,(j,i)=>{
          if (s>0 && Math.abs(j)<1.5) return
          b(.79,1.8,.045,wood,j,2.45,0)
          lit(.66,1.6,.03,i%2?milk:gold,j,2.45,.03)
          b(.07,1.7,.07,wood,j,2.45,.06)
          b(.76,.07,.07,wood,j,2.5,.06)
          b(.12,4.84,.12,wood,j+.47,2.52,0)
        })
        for (const y of [.48,3.77,4.78]) if (s<0||y>3) b(11.6,.16,.18,wood,0,y,0)
      })
      b(.18,4.8,.21,wood,s*1.28,2.5,4.41)
      egg(s*1.56,2.55,4.37,.24,.44,.21,red)
      for (const y of [2.17,2.95]) cyl(s*1.56,y,4.37,.155,.12,ink)
    }
    b(3.9,.76,.2,wood,0,3.62,4.47)
    tag('両国 国技館',0,3.62,4.59,3.68,.61,'#562538')
    for (const s of sides) {
      row(4,(j,i)=>{
        const x = s*(2+j*.85+1.28)
        b(.76,1.55,.07,wood,x,2.25,4.2)
        lit(.68,1.41,.05,0xffcd72,x,2.25,4.15)
        b(.045,1.5,.06,wood,x,2.25,4.11)
        b(.74,.045,.06,wood,x,2.3,4.11)
      })
      b(4.36,.22,.11,wood,s*3.42,.35,4.18)
    }
    row(7,j=>b(.32,.41,.055,plum,j*.34,3,4.4))
    const names = ['春の海','朝桜','白波','北の月','夕富士','金太山']
    const colors = ['#b02a45','#37347c','#188574','#e55037','#962c69','#22649d']
    row(6,(j,i)=>{
      const x=Math.sign(j)*(2.36+Math.abs(j)*.98)
      b(.73,3.39,.06,ink,x,2.52,4.49)
      tag(names[i],x,2.52,4.55,.69,3.33,colors[i],'#fff4c1',true)
    })
    f.at(0,0,.65,()=>{
      cyl(0,.225,0,2.18,.25,0xc2753e,1.85,48)
      row(40,(_,i,a)=>f.at(0,0,0,a,()=>{
        b(.237,.026,.115,i%2?gold:0xffd584,0,.361,1.56)
        b(.018,.03,.119,wood,.064,.362,1.56)
      }))
      for (const s of sides) b(.85,.008,.055,milk,0,.356,s*.38)
      hip(2.04,1.92,3.91,.76,[0x143a4c,green])
      b(3.77,.32,3.52,plum,0,3.7,0)
      b(3.48,.04,3.23,gold,0,3.52,0)
      b(3.34,.04,3.08,wood,0,3.49,0)
      row(4,(_,i,a)=>f.at(0,0,0,a,()=>{
        b(.055,1.05,.055,ink,1.69,4.43,1.69)
        const c=[red,milk,ink,0x238ecc][i]
        cyl(1.69,3.48,1.69,.044,.61,gold)
        egg(1.69,3.33,1.69,.126,.15,.126,c)
        cyl(1.69,3.04,1.69,.16,.38,c,.065)
        row(5,j=>b(.22,.22,.04,milk,j*.63,3.73,1.76,0,0,P/4))
      }))
    })
    for (const s of sides) {
      for (const z of [-1.35,-.35,.65,1.65,2.65]) {
        for (const x of [3.82,4.86]) {
          b(.83,.16,.82,plum,s*x,.18,z)
          b(.81,.066,.8,x>4?red:0xb32c56,s*x,.285,z)
          b(.055,.01,.055,gold,s*x,.322,z)
        }
      }
      f.at(s*5.61,0,.65,-s*H,()=>{
        row(5,(j,i)=>{
          b(.82,2.72,.07,wood,j*1.31,2.8,0)
          tag(['大波','若竹','千歳川','朱雀','雷丸','玄海山'][i],j*1.31,2.8,.06,.74,2.58,colors[i],undefined,true)
        })
      })
      lit(.48,.08,5.8,0xffe8ae,s*3.68,4.92,.65)
    }
    row(6,(j,i)=>f.at(j*1.48,2.63,-2.86,()=>{
      b(1.31,1.91,.11,wood,0,0,0)
      b(1.22,1.82,.044,gold,0,0,.062)
      b(1.12,1.72,.036,milk,0,0,.094)
      art(0,0,.12,ink,[[-.55,-.82],[-.51,-.28],[-.27,-.12],[.27,-.12],[.51,-.28],[.55,-.82]])
      art(0,0,.13,i%2?plum:sea,[[-.42,-.22],[0,-.78],[.42,-.22],[0,-.11]])
      egg(0,.28,.155,.37,.37,.04,ink)
      b(.21,.15,.05,ink,0,.67,.16,0,0,j*.12)
      egg(0,.113,.2,.31+i*.009,.344,.046,0xffb575)
      for (const s of sides) {
        b(.17,.043,.03,ink,s*.144,.206,.25,0,0,s*(i-2)*.18)
        b(.065,.037,.026,ink,s*.133,.122,.25)
      }
      b(.145,.028,.024,wood,0,-.052,.25,0,0,j*.12)
      tag(names[i],0,-.68,.2,.8,.23)
    }))
    row(19,j=>b(11.18,.006,.018,0xbf7c48,0,.103,.65+j*.377))
    for (const s of sides) b(11.18,.18,.14,wood,0,2.54+s*1.24,-2.86)
    f.at(-4.53,0,3.65,H*1.45,()=>{
      for (const s of sides) b(.13,1,.54,wood,s*.31,.59,0,0,0,s*.22)
      cyl(0,1.2,0,.52,.62,red,.52,20,H)
      for (const s of sides) cyl(0,1.2,s*.32,.49,.053,milk,.49,20,H)
      row(16,(_,i,a)=>b(.052,.05,.04,ink,.43*Math.cos(a),1.2+.43*Math.sin(a),.354))
      b(1.03,.08,.18,wood,0,.8,.37)
      for (const s of sides) b(.07,.83,.07,gold,s*.18,1.17,.41,0,0,s*.48)
    })
  }

  // Marunouchi brickwork and a butter-yellow eagle vault
  Piece.capital = (f) => {
    const { b,lit,glass,tag,egg,cyl,art,bar,room,bench,clock } = kit(f)
    const brick=0xb54131, slate=0x364762, butter=0xffdf91
    room(4.5,2.3,3.4,4.98,brick,milk,butter)
    function windows (n,step,z,levels) {
      row(n,(j,i)=>{
        const x=j*step
        for (const y of levels) {
          b(.69,1.16,.084,milk,x,y,z)
          b(.51,.99,.06,(i+Math.floor(y))%4?slate:butter,x,y,z+.054)
          b(.53,.064,.055,milk,x,y+.14,z+.075)
          b(.75,.09,.15,milk,x,y-.56,z+.043)
        }
      })
    }
    for (const s of sides) {
      f.at(s*8.81,0,.44,()=>{
        b(8.62,5.69,4.64,brick,0,2.845,0)
        b(8.7,.77,4.76,slate,0,6,0)
        for (const y of [.4,2.18,3.93,5.62]) b(8.68,.17,4.77,milk,0,y,0)
        for (const a of [0,P]) f.at(0,0,0,a,()=>{
          f.at(-s*(a?-1:1)*2.14,0,0,()=>windows(4,1,2.32,[1.32,3.06,4.79]))
          row(5,j=>{
            if (j*s*(a?-1:1)>=1) return
            b(.6,.56,.46,milk,j*1.82,6.05,2.3)
            b(.38,.38,.06,slate,j*1.82,6.04,2.54)
            f.plate([[-.4,0],[0,.32],[.4,0]],.55,slate,j*1.82,6.32,2.33,0,0,0,0)
          })
        })
        f.at(s*4.31,0,0,s*H,()=>windows(4,1.08,0,[1.32,3.06,4.79]))
      })
      f.at(s*10.58,0,.58,()=>{
        b(4.46,6.58,5.48,brick,0,3.29,0)
        for (const y of [.45,2.41,4.68,6.49]) b(4.62,.19,5.62,milk,0,y,0)
        for (const a of [0,P]) f.at(0,0,0,a,()=>{
          windows(3,1.03,2.74,[3.52])
          b(2.32,1.96,.09,ink,0,1,2.75)
          row(3,j=>lit(.64,1.68,.05,butter,j*.73,.91,2.81))
          b(3,.16,.55,slate,0,2,2.61)
          clock(0,5.56,2.78,.69)
          for (const q of sides) {
            b(.27,6.34,.19,milk,q*1.98,3.21,2.74)
            cyl(q*1.98,6.94,2.53,.26,1.02,milk)
            cyl(q*1.98,7.77,2.53,.33,.74,slate,.02)
            b(.47,1.1,.08,milk,q*1.25,5.55,2.77)
            b(.31,.86,.06,slate,q*1.25,5.55,2.83)
          }
        })
        const profile=[[2.18,6.58],[2.17,7.04],[1.86,7.91],[1.32,8.57],[.53,9],[.46,9.46],[0,9.94]]
        f.lathe(profile,[ink,0x738ea7])
        row(12,(_,i,a)=>f.at(0,0,0,a,()=>{
          profile.slice(1).forEach(([r,y],k)=>bar([0,profile[k][1],profile[k][0]],[0,y,r],.064,milk))
          b(.47,.52,.14,milk,0,7.45,2.02)
          b(.32,.39,.09,slate,0,7.44,2.13)
        }))
        cyl(0,9.04,0,.64,.1,gold)
      })
    }
    b(9,1.26,5.7,brick,0,5.77,.55)
    b(9.05,.5,5.75,slate,0,6.61,.55)
    for (const a of [0,P]) f.at(0,0,.55,a,()=>{
      for (const y of [3.94,5.08,6.31]) b(9.08,.14,.13,milk,0,y,2.87)
      for (const s of sides) {
        f.at(s*3,0,0,()=>windows(3,.94,2.85,[1.24,3,5.63]))
        for (const x of [1.4,4.31]) b(.23,6.33,.15,milk,s*x,3.2,2.87)
      }
      if (a) windows(3,.85,2.85,[1.24,3])
      windows(3,.81,2.85,[5.62])
      if (!a) f.plate([[-2.5,0],[0,1.86],[2.5,0]],5.7,brick,0,6.39,0,0,0,0,0)
      for (const s of sides) bar([s*2.58,6.39,2.85],[0,8.29,2.85],.17,milk)
      clock(0,7.02,2.9,.49)
      tag('東京駅',0,3.48,2.89,2.17,.65,'#243044')
    })
    cyl(0,8.53,.55,.05,1.29,ink)
    b(.75,.45,.046,milk,.38,8.92,.55)
    cyl(.38,8.92,.55,.14,.06,red,.14,14,H)

    // Octagonal lantern, radiating ribs and gilded birds
    f.at(0,0,.55,()=>{
      const profile=[[2.5,3.55],[2.48,4.04],[1.86,4.55],[.92,4.88],[0,4.91]]
      f.lathe(profile,[0xffc556,0xfff2ba])
      for (const y of [3.54,4.05]) f.add(new THREE.TorusGeometry(2.49,.073,4,32),milk,0,y,0,H)
      cyl(0,4.79,0,.64,.12,gold,.64,24)
      lit(.78,.06,.78,milk,0,4.7,0)
      row(12,(_,i,a)=>f.at(0,0,0,a,()=>{
        bar([0,4,2.44],[0,4.5,1.82],.065,milk)
        bar([0,4.5,1.82],[0,4.82,.56],.065,milk)
        f.at(0,3.79,-2.38,()=>{
          art(0,0,0,wood,[[-.5,.21],[-.21,.17],[0,.04],[.2,.18],[.5,.21],[.34,-.03],[.09,-.1],[.16,-.2],[-.15,-.2],[-.09,-.1],[-.34,-.03]])
          art(0,0,.015,milk,[[-.09,.11],[.05,.16],[.17,.08],[.06,.07],[0,-.09]])
        })
        b(.09,.44,.1,milk,.62,3.8,2.38)
      }))
      row(16,(_,i,a)=>f.at(0,0,0,a,()=>{
        b(.41,.008,.13,brick,0,.104,1.27)
        b(.16,.012,.16,slate,0,.106,.86,0,P/4)
        artFloor(i)
        function artFloor (k) {
          f.turn(0,.11,0,-H,0,0,()=>art(0,0,0,k%2?gold:brick,[[0,0],[.09,.42],[0,.74],[-.09,.42]]))
        }
      }))
    })
    for (const s of sides) {
      bench(s*2.77,2.76,2.26,wood)
      b(.22,4.88,.23,milk,s*1.73,2.54,-2.06)
      b(.13,4.88,.16,milk,s*4.3,2.54,-2.07)
      f.at(s*4.33,0,.55,-s*H,()=>{
        row(4,j=>{
          b(.94,2.69,.09,milk,j*1.24,2.02,0)
          b(.8,2.41,.07,slate,j*1.24,2.02,.05)
          lit(.68,2.29,.05,butter,j*1.24,2.02,.09)
          b(.046,2.3,.05,milk,j*1.24,2.02,.14)
          b(.72,.055,.06,milk,j*1.24,2.55,.14)
        })
      })
    }
    b(3.24,1.33,.15,ink,0,1.87,-2.04)
    tag('新幹線　発車案内',0,2.32,-1.94,2.98,.32,'#153848')
    tag('08:15　新大阪　16番',0,1.92,-1.94,2.98,.33,'#151632','#91ffab')
    tag('08:24　仙台　21番',0,1.52,-1.94,2.98,.33,'#151632','#ffb141')
    clock(0,3,-2.05,.44)
    for (const x of [-3.54,-2.48]) {
      b(.99,1.91,.68,sea,x,1.055,-1.78)
      b(.89,1.31,.13,milk,x,1.14,-1.42)
      lit(.68,.48,.09,sky,x,1.39,-1.31)
      row(3,j=>b(.17,.11,.04,j?milk:gold,x+j*.21,1.31,-1.25))
      b(.49,.1,.1,ink,x,.8,-1.33)
      b(.18,.07,.2,milk,x,.79,-1.23)
      b(.16,.15,.11,red,x+.33,.99,-1.31)
      tag('きっぷ',x,1.87,-1.4,.88,.21,'#156055')
    }
    f.at(2.99,0,-1.56,()=>{
      b(2.22,.85,.95,wood,0,.525,0)
      b(2.29,.095,1,milk,0,.97,0)
      b(2.24,.49,.94,red,0,2.37,0)
      tag('旅の駅弁',0,2.37,.5,2.12,.4,'#bb261e')
      for (const s of sides) b(.08,1.19,.09,gold,s*1.03,1.58,-.28)
      glass(2.17,.51,.03,sky,0,1.29,.45)
      for (const z of [-.2,.19]) row(4,(j,i)=>{
        const x=j*.49
        b(.45,.09,.32,ink,x,1.06,z)
        b(.23,.063,.27,milk,x-.075,1.117,z)
        b(.09,.045,.09,red,x-.07,1.16,z)
        b(.13,.07,.24,i%2?gold:pink,x+.133,1.13,z)
        b(.13,.05,.08,sea,x+.13,1.18,z-.09)
      })
      tag('幕の内　牛めし',0,.64,.51,1.87,.32,'#742a2c')
    })
  }

  // A vermilion truss above the four floors of Foot Town
  Piece.tower = (f) => {
    const { b,lit,glass,tag,egg,cyl,art,bar,room,bench } = kit(f)
    const orange=0xfa3914, white=0xfff9ed, teal=0x127884
    const truss = miniature => {
      const levels = miniature ? [0,2,5,6.45,8,10,12.5] : [0,1.1,2.1,3,3.8,4.5,5.15,5.8,6.45,7.1,7.7,8.3,8.9,9.5,10.1,10.7,11.3,11.9,12.5]
      const radius = y => Math.max(.17+2.35*(1-y/13.2)**2.3,miniature?0:y<=2.1?2.56-y*.13:2.29-(y-2.1)*.45)
      row(4,(_,i,a)=>f.at(0,0,0,a,()=>{
        levels.slice(1).forEach((y,k)=>{
          const u=levels[k], p=radius(u), q=radius(y)
          const c=(u>=6.45&&u<7.7)||(u>=9.5&&u<10.7)||u>=11.9 ? white:orange
          if (miniature && k%2) return
          if (miniature) {
            const v=levels[k+2]
            bar([p,u,p],[radius(v),v,radius(v)],.32,c)
            return
          }
          bar([p,u,p],[q,y,q],k<5?.145:.083,c)
          if (k>=4) b(2*p,.074,.073,c,0,u,p)
          for (const s of sides) {
            if (k>=4) bar([s*p,u,p],[-s*q,y,q],.046,c)
            else {
              const m=k<2?.82:.69
              const n=k<1?.82:k<2?.69:k<3?.52:0
              bar([s*p*m,u,p],[s*q*n,y,q],.078,c)
              bar([s*p,u,p],[s*q*n,y,q],.048,c)
              bar([s*p*m,u,p],[s*q,y,q],.046,c)
              b(p*(1-m),.085,.08,c,s*p*(1+m)/2,u+.044,p)
            }
          }
        })
        if (miniature) return
        b(1.02,.31,.49,ink,2.17,.155,2.54)
        b(2.32,.29,.13,white,0,6.52,1.11)
        row(8,j=>lit(.218,.25,.058,0xffca5d,j*.264,6.86,1.122))
        b(2.36,.13,.18,red,0,7.08,1.11)
        row(3,j=>lit(.13,.17,.06,sky,j*.18,11.4,.37))
      }))
      b(2.21,.64,2.21,miniature?orange:white,0,6.72,0)
      b(.73,.42,.73,white,0,11.38,0)
      b(.19,1.49,.19,orange,0,13.21,0)
      b(.14,1.32,.14,white,0,14.45,0)
      b(.088,.96,.088,orange,0,15.39,0)
      lit(.18,.18,.18,red,0,15.9,0)
    }
    f.at(0,0,0,0,2.025,()=>f.as('flood',()=>truss(false))) // at night it burns orange and white from its feet to its tip
    room(4.4,4.4,4.4,3.74,milk,null,white)
    b(8.69,3.76,8.69,white,0,5.78,0)
    row(4,(_,i,a)=>f.at(0,0,0,a,()=>{
      for (const y of [4.51,5.73,6.95]) {
        b(8.58,.86,.06,teal,0,y,4.35)
        row(10,(j,k)=>lit(.72,.68,.05,k%5?0x62c5e2:0xffd97a,j*.834,y,4.39))
      }
      b(8.8,.19,.19,orange,0,7.62,4.31)
      b(8.8,.31,.17,orange,0,3.78,4.35)
      row(9,j=>{
        if (!i&&Math.abs(j)<2) return
        b(.86,2.23,.055,ink,j*.918,1.81,4.4)
        lit(.73,2.1,.04,j%3?sky:gold,j*.918,1.81,4.44)
        b(.76,.072,.05,milk,j*.918,2.2,4.47)
      })
    }))
    b(5,.66,.22,orange,0,3.32,4.41)
    tag('TOKYO TOWER',0,3.32,4.55,4.66,.56,'#da3012')
    for (const s of sides) {
      bench(s*2.71,3.78,2.1,teal)
      lit(.28,.1,7.94,milk,s*2.24,3.71,0)
      b(.1,3.58,.1,red,s*4.2,1.9,0)
      b(.09,.22,8.42,teal,s*4.21,.28,0)
      b(.11,.17,8.42,orange,s*4.2,3.26,0)
    }
    // Recessed city scene beneath a flush observation window
    for (const s of sides) {
      b(3.28,.1,8.8,0xf4b96e,s*2.76,.05,0)
      b(2.24,.1,3.28,0xf4b96e,0,.05,s*2.76)
      b(.09,.09,2.24,ink,s*1.075,.055,0)
      b(2.06,.09,.09,ink,0,.055,s*1.075)
    }
    b(2.08,.015,2.08,ink,0,.01,0)
    row(7,(j,i)=>row(7,(k,l)=>{
      if (!j||!k) return
      b(.22,.024+((i*l)%3)*.012,.23,[teal,sky,white][(i+l)%3],j*.29,.039,k*.29)
    }))
    row(5,j=>lit(.038,.008,.19,gold,0,.04,j*.41))
    glass(2.05,.02,2.05,sky,0,.09,0)
    f.at(-3.81,0,-.64,H,()=>{
      b(3.94,2.48,.13,teal,0,1.34,-.34)
      tag('東京みやげ',0,2.31,-.25,3.45,.41,'#006874')
      for (const y of [.69,1.4]) {
        b(3.86,.09,.76,orange,0,y,0)
        row(5,(j,i)=>{
          b(.49,.074,.45,ink,j*.71,y+.079,0)
          f.at(j*.71,y+.116,0,.21,i%2?.029:.035,()=>truss(true))
          b(.24,.103,.055,milk,j*.71,y,.39)
        })
      }
      b(3.82,.56,.61,wood,0,.38,-.05)
    })
    // Coin scope faces a scale silhouette on the sunset wall
    f.at(-.71,0,-4.15,()=>{
      lit(5.19,2.92,.1,[pink,0x4759aa],0,1.85,0)
      cyl(1.25,1.97,.069,.75,.03,gold,.75,28,H)
      row(18,(j,i)=>{
        const h=.38+i*7%5*.14
        b(.274,h,.08,ink,j*.28,.4+h/2,.123)
        row(2,k=>lit(.051,.072,.03,milk,j*.28+k*.096,.57,.17))
      })
      f.at(-.54,.42,.28,0,[.166,.166,.09],()=>truss(true))
      tag('TOKYO  1958',1.22,2.88,.1,2.31,.34,'#302352')
      for (const s of sides) b(.16,3.16,.16,orange,s*2.66,1.81,.08)
    })
    f.at(-1.25,0,-1.94,P,()=>{
      cyl(0,.19,0,.38,.18,ink)
      cyl(0,.79,0,.08,1.1,teal)
      b(.34,.4,.27,orange,0,1.16,0)
      b(.04,.18,.044,ink,0,1.15,-.147)
      for (const s of sides) {
        cyl(s*.143,1.49,0,.139,.55,gold,.16,12,H)
        cyl(s*.143,1.49,-.32,.084,.11,ink,.084,12,H)
        cyl(s*.143,1.49,.283,.119,.032,sky,.119,12,H)
      }
    })
    f.at(3.62,0,-2.09,-H,()=>{
      b(3.26,.84,1.12,pink,0,.52,0)
      b(3.33,.1,1.17,milk,0,.99,0)
      b(3.31,.54,.16,red,0,2.44,-.46)
      tag('いちごクレープ',0,2.44,-.35,3.12,.44,'#dc2959')
      row(11,(j,i)=>b(.295,.15,1.16,i%2?milk:pink,j*.30,2.77,0))
      for (const s of sides) b(.09,1.7,.1,teal,s*1.52,1.88,-.41)
      cyl(.88,1.09,0,.41,.1,ink,.41,20)
      cyl(.88,1.15,0,.344,.024,gold,.344,20)
      row(4,(j,i)=>{
        const x=j*.43-.61
        cyl(x,1.27,0,.036,.45,gold,.166)
        egg(x,1.5,0,.15,.12,.14,milk)
        egg(x,1.61,.04,.078,.087,.075,i%2?red:pink)
      })
      tag('CREPES',0,.56,.585,2.16,.45,'#d52958')
    })
    f.at(3.17,0,1.53,-H,()=>{
      b(1.89,.22,.88,red,0,.21,0)
      b(1.67,.1,.79,gold,0,.36,0)
      cyl(0,.56,0,.15,.35,ink)
      egg(0,.88,0,.68,.33,.29,0xc46733)
      egg(-.49,1.16,0,.24,.49,.24,0xc46733,.34)
      egg(-.64,1.48,0,.36,.248,.22,0xc46733)
      egg(-.89,1.41,0,.193,.17,.226,milk)
      b(.45,.115,.61,teal,0,1.19,0)
      b(.13,.44,.46,ink,-.28,1.39,0,0,0,.42)
      b(.07,.07,.83,gold,-.48,1.31,0)
      egg(.69,.78,0,.12,.32,.13,ink,.57)
      for (const s of sides) {
        egg(-.59,1.53,.216*s,.057,.072,.025,ink)
        b(.106,.23,.09,wood,-.45,1.73,.104*s,0,0,-.26)
        for (const t of sides) {
          b(.14,.37,.13,0xc46733,t*.46,.66,s*.17,0,0,t*.46)
          b(.176,.12,.16,ink,t*.535,.51,s*.17)
        }
      }
      tag('RIDE',0,.21,.47,.76,.16,'#a52022')
    })
  }
})()