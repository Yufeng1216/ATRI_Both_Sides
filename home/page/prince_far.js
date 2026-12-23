/* global THREE, Shapes, Spots */
'use strict'
window.PrinceFar = (() => {
  const { sin, cos, PI } = Math, H = PI / 2, sides = [-1, 1]
  const oak = [0x623e42, 0xc58b60], brass = [0xb36b37, 0xffdf88], ink = [0x242039, 0x526180], milk = [0xe3cdbb, 0xfff8df]
  const red = [0x922e50, 0xf67269], sage = [0x38665f, 0xa6c983], stone = [0x72647b, 0xcdafa0], sun = [0xffae42, 0xfff7bb], sky = [0x437593, 0xb9e4df]
  const each = (n, fn) => { for (let j = 0; j < n; j++) fn(j, j * 2 * PI / n) }
  const oval = (f, c, x, y, z, w, h = w, d = w, a = 0) => f.add(new THREE.SphereGeometry(1, 8, 5), c, x, y, z, 0, 0, a, { scale: [w, h, d] })
  const leaf = (f, c, x, y, z, w, h, a) => f.add(new THREE.OctahedronGeometry(1), c, x, y, z, 0, 0, a, { scale: [w, h, w * .46] })
  const pin = (f, c, x, y, z, h, r = .015, a = 0) => f.rod(r, r, h, c, x, y, z, 0, 0, a)
  const star = (f, r, x, y, z, a = 0, b = 0, c = sun) => f.star(r, c, x, y, z, a, 0, b, 0)
  function board (f, c, x, y, z, w, h, d, a = 0, b = 0, t = 0) {
    const u = w / 2, v = h / 2, k = Math.min(.04, u * .4, v * .4)
    f.plate([[-u+k,-v],[u-k,-v],[u,k-v],[u,v-k],[u-k,v],[k-u,v],[-u,v-k],[-u,k-v]], d, c, x, y, z, a, b, t, 0)
  }
  function desk (f) {
    f.shade(1.1, 0, 0, .71); f.soft(2.16,.14,1.2,.06,oak,0,.94,0)
    for (const x of [-.9,.9]) for (const z of [-.45,.45]) {
      f.rod(.095,.05,1,oak,x,.39,z)
      for (const y of [.1,.66,.82]) pin(f,brass,x,y,z,.045,.1)
      oval(f,oak,x,.12,z,.092)
    }
    for (const z of [-.49,.49]) board(f,oak,0,.77,z,1.91,.2,.09)
    board(f,brass,0,.94,.603,2.04,.025,.012)
  }
  function feather (f,x,y,z,a,c) {
    f.turn(x,y,z,0,0,a,1,() => {
      for (const s of sides) each(5,j => leaf(f,c,s*.043,.24+j*.063,0,.045,.117,-s*.51))
      pin(f,brass,0,.27,0,.6,.009)
    })
  }
  function wall (f,n) {
    each(3,j => each(n-j,k => {
      const x = (k-(n-j-1)/2)*.48
      if (n===4 || j < 2 || k%4 !== 1) board(f,(j+k)%3 ? stone : milk,x,j*.215+.065,.09*x*x,.468,.227,.36,0,-.18*x,.025*sin(k*7))
    }))
  }
  const THINGS = [
    // Clockwork railway, with a warm window in the switchman's hut.
    { r: 2.6, n: 1, move (g) {
      g.add(Shapes.form(f => {
        f.shade(2.26,0,0,1.61)
        for (const s of sides) f.add(new THREE.TorusGeometry(1,.015,5,64),ink,0,.071,0,H,0,0,{ scale: [2.06+s*.14,1.43+s*.14,1.5] })
        each(40,(j,a) => board(f,oak,2.06*sin(a),-.01,1.43*cos(a),.105,.12,.52,0,Math.atan2(1.43*sin(a),2.06*cos(a))))
        f.soft(.85,.78,.7,.06,milk,-.25,.33,0)
        for (const s of sides) {
          board(f,red,-.25+s*.25,.84,0,.62,.08,.94,0,0,-s*.56)
          board(f,oak,-.25,.36,s*.36,.67,.47,.025)
          for (const x of [-.4,-.1]) f.as('glow',() => board(f,sun,x,.39,s*.38,.25,.29,.02))
          pin(f,oak,-.25+s*.39,.34,.35,.79,.04)
        }
        f.rod(.45,.45,.71,milk,-.25,.68,0,H,0,0,{ scale: [1,1,.64] })
        pin(f,ink,-.56,.95,-.18,.52,.078); pin(f,brass,-.56,1.18,-.18,.06,.1)
        pin(f,ink,.83,.5,.29,1.18,.045); board(f,red,.99,.96,.29,.53,.12,.06,0,0,.28)
        board(f,milk,1.14,1,.29,.07,.125,.065,0,0,.28)
        for (const y of [.63,.82]) { oval(f,ink,.83,y,.34,.115); f.as('glow',() => oval(f,y>.7 ? red : sage,.83,y,.43,.064)) }
      }))
      const train = Shapes.form(f => {
        board(f,red,0,.28,0,.43,.09,.92); f.rod(.17,.17,.53,ink,0,.47,.15,H)
        f.soft(.4,.45,.33,.04,red,0,.54,-.26); board(f,ink,0,.79,-.26,.49,.07,.44)
        for (const s of sides) {
          board(f,sky,s*.205,.63,-.26,.02,.18,.2)
          for (const z of [-.28,0,.28]) { f.rod(.12,.12,.066,ink,s*.146,.21,z,0,0,H); oval(f,brass,s*.184,.21,z,.028,.061,.061) }
          f.rod(.18,.18,.03,brass,0,.47,.17+s*.17,H)
        }
        f.rod(.094,.055,.23,ink,0,.73,.29); pin(f,brass,0,.84,.29,.045,.105)
        f.as('glow',() => oval(f,sun,0,.49,.43,.081))
        each(4,j => oval(f,milk,0,.96+j*.12,.28-j*.105,.064+j*.024))
      })
      g.add(train)
      return t => { const a = t*.51; train.position.set(2.06*sin(a),0,1.43*cos(a)); train.rotation.y = Math.atan2(2.06*cos(a),-1.43*sin(a)) }
    } },
    // Thirty cups of pink tucked against the broken wall.
    { r: 2.4, n: 1, draw (f,r) { f.shade(2.02,0,-.12,1.63); wall(f,9)
      each(30,j => {
        const x = (j%6-2.5)*.57+.12*r(), z = [-1.32,-.78,-.34,.58,1.08][Math.floor(j/6)]+.09*x*x
        const h = .34+r()*.4+(z<0?.24:0), c = [0xff98ac,0xffc4bd,0xff7899,0xffdbd2,0xea709b][j%5]
        pin(f,sage,x,h/2-.04,z,h+.08,.022)
        for (const s of sides) leaf(f,sage,x+s*.082,h*.54+s*.06,z,.071,.15,-s*.85)
        f.at(x,h,z,j,.82+r()*.4,() => {
          oval(f,[0x9d224b,c],0,.035,0,.086,.128,.086)
          each(4,(k,a) => f.turn(.074*cos(a),0,-.074*sin(a),0,a,-.46,1,() => oval(f,[0xb63761,c],0,0,0,.055,.115,.112)))
        })
      })
    } },
    // A scarf caught in the fork above the fox's door.
    { r: 2, n: 1, solid: 3.4, draw (f) { f.shade(1.4); f.tube([[0,-.1,0],[-.14,.9,0],[.18,1.86,0],[0,2.76,0]],.38,oak,.13)
      each(7,(j,a) => f.at(0,0,0,a+.43,1,() => {
        f.tube([[0,.67,0],[.57,.14,0],[1.17,-.07,.13]],.18,oak,.035)
        f.tube([[0,1.22,0],[.65,1.68,0],[1,2.28,0]],.139,oak,.061)
        f.rock(.76,.68,.72,sage,.92,2.38,0,{seed:j,edged:false,rough:.14})
        for (const s of sides) {
          oval(f,red,1.51,2.14,s*.29,.125,.14,.125); pin(f,oak,1.51,2.29,s*.29,.12,.014,.28)
          leaf(f,sage,1.56,2.32,s*.29,.043,.092,-1)
        }
      }))
      f.rock(1.07,.68,1.02,[0x538477,0xc5da86],0,2.71,0,{edged:false,rough:.09})
      oval(f,oak,0,.08,.46,.61,.58,.43); oval(f,[0x221b30,0x472f37],0,.1,.77,.34,.39,.19)
      each(5,j => oval(f,stone,.13*sin(4*j),.012,1+j*.16,.17,.045,.105))
      f.tube([[.1,1.36,0],[.73,1.54,.48],[1.31,1.69,.6]],.092,oak,.045)
      for (const s of sides) {
        board(f,sun,1+s*.056,1.21+s*.1,.59+s*.075,.18,.78,.06,0,0,s*.14)
        each(4,j => pin(f,brass,.93+j*.041+s*.11,.79+s*.1,.59+s*.075,.105,.012))
      }
      oval(f,sun,1,1.61,.59,.17,.13,.145)
    } },
    // Migrating geese tethered to a single golden knot.
    { r: 2, n: 1, move (g) {
      const flock = Shapes.form(f => {
        each(7,j => {
          const x = (j-3)*.41, y = .1*sin(4*j), z = .84-Math.abs(x)*1.24
          f.tube([[0,-1.74,0],[x*.56,-1,z*.57],[x,y,z]],.006,brass)
          oval(f,milk,x,y,z,.091,.085,.22); oval(f,milk,x,y+.07,z+.19,.067)
          f.cone(.036,.14,brass,x,y+.07,z+.294,H)
          for (const s of sides) {
            const h = .18+.16*sin(j*2)
            f.plate([[0,0],[s*.19,h],[s*.41,h-.056],[s*.24,h-.09],[s*.13,h-.13]],.047,milk,x,y,z,0,0,0,.008)
            oval(f,ink,x+s*.054,y+.091,z+.214,.013)
          }
        })
        star(f,.095,0,-1.74,0)
      })
      g.add(flock)
      return t => { flock.rotation.y = t*.18; flock.position.y = 3+.13*sin(t*.85); flock.rotation.z = .06*sin(t) }
    } },
    // Three blue ridges, with irregular snow lines.
    { r: 2, n: 1, solid: 2.6, draw (f) { f.shade(1.73,0,0,1.12)
      for (const [x,z,h,w] of [[0,-.34,2.64,1.16],[-.98,.28,1.59,.79],[.91,.35,1.92,.83]]) {
        const p = new THREE.ConeGeometry(w,h,11,4), v = p.attributes.position
        for (let j=0;j<v.count;j++) {
          const u = v.getX(j), b = v.getZ(j), y = v.getY(j)
          if (Math.abs(y-h*.25)<.001) v.setY(j,y+.15*sin(19*u+15*b))
          v.setX(j,u+.095*(y+h*.5))
        }
        p.computeVertexNormals()
        f.add(p,[0x565778,0xc9baca],x,h/2-.1,z,0,0,0,{edged:true})
        const cap = p.clone(); cap.setIndex(Array.from(p.index.array.slice(0,33)))
        f.add(cap,milk,x,h/2-.092,z,0,0,0,{edged:true})
        each(12,(j,a) => f.rock(.134,.09+j%3*.09,.13,stone,x+w*.83*cos(a),.05,z+w*.83*sin(a),{fine:1,seed:j}))
      }
    } },
    // The king's throne on its two round steps, ermine laid over one arm. One can sit on it (seats.js).
    { r: 1.8, n: 0, solid: 0, front: [Spots.prince.throne], draw (f) { f.shade(1.75)
      f.lathe([[0,.36],[1.18,.36],[1.24,.32],[1.24,.2],[1.6,.19],[1.66,.15],[1.66,-.2]],stone,0,0,0); f.ring(1.21,.025,brass,0,.345,0,H); f.ring(1.63,.025,brass,0,.175,0,H)
      f.lathe([[0,.385],[.95,.385],[.97,.36]],red,0,0,0); f.ring(.92,.018,brass,0,.39,0,H)
      const y = .37
      for (const s of sides) for (const z of [-.46,.44]) f.lathe([[.05,0],[.085,.05],[.05,.12],[.075,.22],[.09,.34],[.07,.42]],brass,s*.52,y,z)
      f.soft(1.26,.17,1.1,.05,oak,0,y+.45,0); board(f,brass,0,y+.45,.56,1.1,.05,.03); each(5,j => star(f,.045,(j-2)*.22,y+.45,.585))
      f.soft(1.02,.2,.94,.09,red,0,y+.6,.04) // its cushion
      const arch = (w,low,high,top) => [[-w,low],[w,low],[w,high],[w*.86,high+.1],[w*.6,high+.14],[w*.32,top-.04],[0,top],[-w*.32,top-.04],[-w*.6,high+.14],[-w*.86,high+.1],[-w,high]]
      f.turn(0,0,-.5,-.07,0,0,1,() => {
        f.plate(arch(.62,y+.4,y+1.72,y+2.12),.14,oak,0,0,0,0,0,0,.03); f.plate(arch(.55,y+.5,y+1.68,y+2.05),.05,brass,0,0,.08,0,0,0,.01); f.plate(arch(.48,y+.6,y+1.62,y+1.95),.09,red,0,0,.1,0,0,0,.03)
        for (let r = 0; r < 5; r++) for (let k = 0; k < 4 - r%2; k++) oval(f,brass,(k-(3-r%2)/2)*.25,y+.86+r*.2,.158,.026,.026,.016)
        star(f,.17,0,y+2.26,.02); for (const s of sides) { f.lathe([[.06,0],[.09,.04],[.05,.1],[.1,.2],[.06,.3],[0,.32]],brass,s*.58,y+1.74,0); f.tube([[s*.2,y+2.12,.03],[s*.36,y+2.06,.05],[s*.44,y+1.94,.03],[s*.36,y+1.9,.03]],.028,brass) }
      })
      for (const s of sides) {
        f.lathe([[.06,.5],[.05,.62],[.08,.72],[.05,.84],[.065,.94]],brass,s*.58,y,.42); board(f,red,s*.58,y+.76,-.04,.07,.42,.86)
        f.tube([[s*.58,y+1.22,-.46],[s*.6,y+1.06,-.2],[s*.6,y+1.0,.12],[s*.6,y+.99,.46]],.07,oak); f.soft(.15,.07,.56,.03,red,s*.6,y+1.07,.06); f.ring(.07,.035,brass,s*.6,y+.97,.5); oval(f,brass,s*.6,y+.97,.5,.05,.05,.07)
      }
      f.soft(.27,.05,.52,.025,milk,.6,y+1.12,.04); f.soft(.05,.5,.52,.022,milk,.745,y+.89,.04); each(7,j => leaf(f,ink,.775,y+1.05-(j%3)*.15,-.14+Math.floor(j/3)*.16+(j%3===1?.07:0),.012,.045,0)); each(6,j => oval(f,milk,.745,y+.63,-.18+j*.09,.03,.045,.045))
      f.lathe([[.035,0],[.05,.03],[.022,.06],[.022,.95],[.05,1],[.07,1.06],[0,1.13]],brass,-.86,y,.5); star(f,.09,-.86,y+1.2,.5) // the sceptre stands by
    } },
    // Atlas with gilded page edges and a ribbon bookmark.
    { r: 1.7, n: 1, solid: 1.2, draw (f) { desk(f)
      for (const s of sides) f.turn(-.09,1.06,.13,0,0,s*.13,1,() => {
        board(f,ink,s*.39,0,0,.78,.08,.86)
        each(5,j => board(f,j%2 ? milk : brass,s*.38,.053+.019*j,0,.75,.019,.8))
        each(4,j => oval(f,sage,s*(.19+j*.106),.145,.124*sin(5*j),.092,.012,.129))
      })
      board(f,red,-.09,1.21,.38,.045,.012,.59); pin(f,brass,-.72,1.19,-.3,.37,.07)
      f.ball(.32,sky,-.72,1.58,-.3); f.ring(.356,.017,brass,-.72,1.58,-.3,0,.46)
      each(9,(j,a) => oval(f,sage,-.72+.282*cos(a),1.58+.12*sin(3*a),-.3+.282*sin(a),.062,.101,.066,a))
      pin(f,ink,.77,1.13,-.32,.24,.12); for (const s of sides) feather(f,.77,1.21,-.32,s*.39,s>0 ? milk : red)
    } },
    // The aviator's two wings and flying silk.
    { r: 1.6, n: 1, solid: 1, draw (f) { f.shade(1.22); f.rod(.31,.084,1.94,red,0,.58,-.16,H); oval(f,ink,0,.806,-.12,.163,.082,.24)
      f.soft(.98,.069,.41,.034,red,0,.61,-1.05); oval(f,red,0,.75,-1.04,.05,.31,.184)
      for (const y of [.45,1.07]) {
        f.soft(2.78,.094,.62,.047,red,0,y,.24)
        for (const s of sides) each(5,j => board(f,j===4 ? milk : brass,s*(.42+.2*j),y+.048,.24,j===4?.106:.012,.007,.52))
      }
      for (const s of sides) {
        for (const z of [.05,.42]) for (const x of [.38,1.08]) pin(f,oak,s*x,.76,z,.62,.028)
        pin(f,ink,s*.27,.34,.36,.46,.033,s*.61); f.rod(.17,.17,.094,ink,s*.39,.16,.36,0,0,H); oval(f,brass,s*.44,.16,.36,.054)
        oval(f,oak,s*.146,.58,.91,.077,.35,.041,-.49)
      }
      f.rod(.31,.32,.11,brass,0,.58,.81,H); oval(f,red,0,.58,.96,.117)
      for (const s of sides) f.tube([[0,.84,-.22],[.21,.92,-.61],[.51,1+s*.075,-.81],[.8,.94,-1.09+s*.1]],.052,sun,.033)
    } },
    // Wheat and scattered poppies.
    { r: 1.6, n: 2, draw (f,r,i) { f.shade(1.34)
      each(52,j => {
        const a = j*2.4+r()*.18, x = .18*Math.sqrt(j)*cos(a), z = .18*Math.sqrt(j)*sin(a), h = .48+r()*.41+i*.07
        pin(f,brass,x,h/2-.04,z,h+.08,.014)
        if (j%8) {
          leaf(f,i ? sun : brass,x+.025,h,z,.061,.224,-.19)
          each(5,k => leaf(f,i ? brass : sun,x+.021+.008*k+.027*(-1)**k,h-.125+.048*k,z,.03,.071,-.48*(-1)**k))
        }
        else { oval(f,red,x,h,z,.127,.071,.118); oval(f,ink,x,h+.061,z,.043) }
      })
    } },
    // A drawer spilling the businessman's stars.
    { r: 1.5, n: 1, solid: 1.2, draw (f,r) { desk(f); board(f,oak,0,.588,.65,1.23,.08,.78); board(f,oak,0,.69,1,1.26,.24,.09); oval(f,brass,0,.69,1.065,.063)
      for (const s of sides) board(f,oak,s*.59,.69,.65,.06,.21,.69)
      each(52,j => {
        const a = j*2.4, d = .114*Math.sqrt(j)
        if (j<18) star(f,.106,.46*sin(a),.76+r()*.115,.7+.21*cos(a),-.44,a)
        else star(f,.154,d*cos(a),1.12+(.83-d)*1.1,.53*d*sin(a),-r()*H,a,j%3 ? sun : brass)
      })
      oval(f,brass,0,1.08,0,.69,.328,.38); each(9,j => star(f,.146,.32*cos(j*2.4),1.41+j*.016,.25*sin(j*2.4),-.7,j))
    } },
    // The sleeping boa's hat-shaped middle.
    { r: 1.3, n: 1, solid: .7, draw (f) { f.shade(1.13,0,0,.65); const moss = [0x786744,0xc2bb72]
      f.lathe([[1.15,-.1],[1.12,.07],[.93,.14],[.61,.21],[.5,.55],[.34,.72],[0,.78]],moss,0,0,0,0,0,0,{scale:[1,1,.57]})
      oval(f,moss,.91,.152,.22,.26,.162,.184)
      for (const s of sides) { oval(f,ink,.91+s*.103,.212,.371,.024); oval(f,red,.91+s*.148,.151,.369,.034,.017,.014) }
      f.tube([[.84,.138,.4],[.91,.112,.411],[.98,.138,.4]],.009,ink)
      each(12,(j,a) => oval(f,brass,.512*cos(a),.49,.296*sin(a),.045,.068,.041,a))
      each(23,j => leaf(f,sage,.96*cos(j*2.4),.076,.64*sin(j*2.4),.047,.173,sin(j)*.59))
    } },
    // The desert well, rope wound on a wooden axle.
    { r: 1.2, n: 1, solid: 2, draw (f) { f.shade(1); pin(f,sky,0,.19,0,.13,.64)
      each(3,k => each(12,(j,a) => f.at(0,.074+k*.22,0,a+k*.26,1,() => board(f,k===2 ? milk : stone,0,0,.68,.36,.219,.23))))
      for (const s of sides) {
        pin(f,oak,s*.69,1,0,2.16,.078); oval(f,brass,s*.69,1.54,.074,.056)
        each(4,k => each(6,j => board(f,(k+j)%3 ? red : oak,(j-2.5)*.285,2.24-k*.115,s*(.1+k*.166),.28,.068,.24,s*.58)))
      }
      pin(f,oak,0,1.56,0,1.78,.072,H); f.rod(.19,.19,.165,ink,0,1.56,0,0,0,H)
      each(6,j => f.rod(.14,.14,.036,brass,-.25-j*.042,1.56,0,0,0,H))
      pin(f,brass,0,1.29,.19,.57); f.ring(.17,.016,ink,0,.858,.19,0,0,0,PI)
      f.lathe([[0,.54],[.154,.54],[.193,.86],[.162,.86],[.132,.59]],oak,0,0,.19)
      for (const y of [.613,.815]) pin(f,brass,0,y,.19,.026,y*.12+.097)
    } },
    // Breakfast on a cold crater.
    { r: 1.2, n: 2, solid: 1, draw (f,r,i) { f.shade(1); f.lathe([[1,-.1],[.94,.06],[.59,.39],[.36,.94],[.285,1],[.224,.91],[0,.76]],i ? stone : oak)
      each(12,(j,a) => f.at(0,0,0,a,1,() => {
        f.tube([[.31,.96,0],[.56,.4,.04],[.91,.03,0]],.024,stone,.061)
        each(2,k => f.rock(.06+r()*.064,.09,.091,k ? stone : sage,.96,.018,k*.19,{fine:1,seed:j}))
      }))
      f.lathe([[0,.986],[.31,.986],[.38,1.101],[.35,1.101],[.29,1.026],[0,1.026]],ink)
      pin(f,oak,.68,1.12,0,.67,.047,-1.43); oval(f,milk,0,1.051,0,.26,.036,.23); oval(f,sun,.057,1.091,0,.1,.059,.1)
    } },
    // The little gold snake on a sun-warmed wall.
    { r: 1.2, n: 1, solid: .8, draw (f) { f.shade(.99,0,0,.46); wall(f,4)
      f.tube([[-.89,.18,.32],[-.65,.48,.29],[-.41,.67,.08],[0,.69,-.09],[.31,.73,.12],[.29,1.02,.14],[.46,1.17,.14]],.017,sun,.064)
      oval(f,sun,.49,1.17,.14,.126,.082,.087)
      for (const s of sides) oval(f,ink,.54,1.2,.14+s*.072,.018)
      each(14,j => { oval(f,stone,.82*sin(4*j),.03,.42,.111,.061,.105); leaf(f,sage,.86*sin(4*j),.11,.51,.052,.18,sin(j)) })
    } },
    // An elephant in the rose's bell jar.
    { r: 1, n: 1, solid: 1.8, draw (f) { f.shade(.86); pin(f,oak,0,.03,0,.234,.843); pin(f,brass,0,.168,0,.052,.864)
      f.as('glass',() => f.lathe([[.79,.18],[.78,1],[.71,1.29],[.56,1.49],[.31,1.63],[0,1.69]],sky))
      oval(f,brass,0,1.73,0,.092); each(16,(j,a) => oval(f,brass,.843*sin(a),.067,.843*cos(a),.026))
      f.egg(.42,.41,.48,sky,0,.665,-.12); f.ball(.35,sky,0,.854,.22)
      for (const s of sides) {
        for (const z of [-.29,.16]) { pin(f,sky,s*.212,.39,z,.384,.121); pin(f,milk,s*.212,.23,z,.057,.127) }
        oval(f,sky,s*.35,.863,.24,.216,.278,.1); oval(f,[0xbf8596,0xffccc0],s*.39,.866,.31,.139,.193,.05)
        oval(f,ink,s*.147,.91,.531,.033); oval(f,milk,s*.14,.921,.556,.011); f.cone(.041,.163,milk,s*.15,.71,.548,1.91)
      }
      f.tube([[0,.83,.48],[0,.557,.61],[.128,.452,.63],[.24,.575,.61]],.096,sky,.054)
    } },
    // The lamplighter's last rung.
    { r: .9, n: 1, solid: 3, draw (f) {
      pin(f,brass,0,2.32,.125,.85,.037,H); f.shade(.68); f.lathe([[.31,-.1],[.31,.13],[.19,.2],[.12,.51],[.072,.61],[.065,2.3],[.31,2.41]],ink)
      for (const y of [.19,.56,2.19,2.32]) pin(f,brass,0,y,0,.046,y<.2?.22:.132)
      f.as('glass',() => f.rod(.34,.26,.61,sky,0,2.71,0)); f.as('glow',() => oval(f,sun,0,2.66,0,.154,.247,.154))
      each(8,(j,a) => f.at(0,0,0,a,1,() => { pin(f,ink,.29,2.71,0,.65,.019,-.13); oval(f,brass,.33,3,0,.038) }))
      f.cone(.435,.32,ink,0,3.16,0); oval(f,brass,0,3.36,0,.083)
      for (const s of sides) f.tube([[s*.205,-.08,.714],[s*.205,2.37,.119]],.034,oak)
      each(9,j => pin(f,oak,0,.19+j*.251,.65-j*.061,.47,.025,H))
    } },
    // A plumed top hat facing a gilt looking glass.
    { r: .8, n: 1, solid: 2, draw (f) { f.shade(.672)
      for (const s of sides) { pin(f,oak,s*.301,.74,0,1.68,.047); pin(f,brass,s*.301,.046,0,.112,.23); oval(f,oak,s*.301,.203,0,.098) }
      f.lathe([[0,1.56],[.412,1.56],[.41,1.61],[.256,1.62],[.304,2],[0,2]],ink,-.301,0,0)
      pin(f,red,-.301,1.69,0,.115,.273); feather(f,-.476,1.646,.21,.267,red)
      oval(f,brass,.32,1.27,.18,.326,.526,.069); oval(f,sky,.32,1.27,.212,.29,.481,.056)
      each(16,(j,a) => oval(f,milk,.32+.3*sin(a),1.27+.49*cos(a),.21,.019))
    } },
    // Paper stars.
    { r: .5, n: 5, draw (f,r,i) { const h = .85+r()*.45
      f.shade(.26); f.tube([[-.2,-.08,0],[-.22,h*.84,0],[-.08,h,0],[.17,h-.06,0]],.035,oak,.012)
      pin(f,brass,.17,h-.22,0,.33,.006); star(f,.168,.17,h-.48,0,0,r(),i%2 ? sun : milk); leaf(f,sage,-.26,h*.65,0,.058,.14,.58)
    } },
    // Baobabs before breakfast.
    { r: .4, n: 8, draw (f,r,i) { const h = .32+r()*.33
      f.shade(.29); f.rod(.036,.122,h+.08,oak,0,h/2-.04,0)
      each(7,(j,a) => f.at(0,h,0,a,1,() => leaf(f,(j+i)%3 ? sage : brass,.115,.047,0,.083,.192,-.6-r())))
    } },
    // Daisies with butter centres.
    { r: .35, n: 26, draw (f,r,i) { f.shade(.25); each(3,(j,a) => f.at(.145*cos(a),0,.145*sin(a),-a,1,() => {
        const h = .134+r()*.21
        pin(f,sage,0,h/2-.02,0,h+.04,.008)
        each(7,(k,b) => f.at(0,h,0,b,1,() => leaf(f,i%4 ? milk : [0xf4bfc7,0xffffff],.054,.014,0,.04,.06,-1.24)))
        f.cone(.033,.045,sun,0,h+.023,0)
      }))
    } },
    // Pairs of spotted caps.
    { r: .35, n: 9, draw (f,r,i) { f.shade(.27); for (const s of sides) f.at(.132*s,0,0,0,.78+s*.16+r()*.1,() => {
        f.rod(.047,.079,.289,milk,0,.087,0); oval(f,i%2 ? red : oak,0,.244,0,.163,.108,.163)
        each(4,(j,a) => leaf(f,milk,.093*cos(a),.33,.093*sin(a),.026,.014,0))
      })
    } },
    // River stones.
    { r: .4, n: 12, draw (f,r,i) { f.shade(.31); each(3,(j,a) => oval(f,(j+i)%2 ? stone : sky,.147*sin(a),.02,.147*cos(a),.177-j*.031,.064+r()*.073,.13))
    } },
    // Starlight flowers.
    { r: .3, n: 22, draw (f,r,i) { const h = .29+r()*.22
      f.shade(.18); pin(f,sage,0,h/2-.03,0,h+.06,.011); for (const s of sides) leaf(f,sage,s*.065,.13,0,.041,.126,-s*.69)
      f.as('glow',() => star(f,.122,0,h,0,-.48,r(),i%2 ? sun : milk))
    } },
    // Reed lights.
    { r: .3, n: 6, draw (f,r,i) { const h = .53+r()*.47
      f.shade(.19); pin(f,oak,0,h/2-.05,0,h+.1,.026); pin(f,brass,0,h,0,.046,.133)
      f.as('glow',() => oval(f,sun,0,h+.134,0,.102,.159,.102)); f.cone(.157,.142,i%2 ? red : ink,0,h+.32,0)
    } },
    // Wind-combed grass.
    { r: .3, n: 30, draw (f,r,i) { f.shade(.181); each(6,(j,a) => leaf(f,(i+j)%4 ? sage : brass,.125*cos(a),.107,.112*sin(a),.033,.16+r()*.14,-.22+.31*cos(a)))
    } }
  ]
  return { THINGS }
})()
