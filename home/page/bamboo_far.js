/* global THREE, Shapes, TimberKit, Bamboo, BambooTown */
'use strict'
window.BambooFar = (() => {
  const { PI,sin,cos,atan2 } = Math, H = PI/2, both = [-1,1]
  const { dou,tile,beam,lacquer,lime,brass,stone,leaf,pine:deep,red,each,shade,pole,bulb,sheet,roof,lantern,lattice,door } = TimberKit
  // Red sandstone escarpment carrying a hanging gallery
  function cliff (f,i) {
    const y = i?4.1:5.98
    shade(f,3.38,2.42)
    each(6,j => {
      const h = 10.8+.92*sin(j+4*i)
      f.box(1.32,h,2.9+cos(j),[0x5a4650,0xbc9872],(j-2.5)*1.02,h/2-.12,-1.16)
    })
    each(11,j => {
      const x = (j-5)*.56, h = 9.75+.9*cos(i+j*4)
      f.add(new THREE.CylinderGeometry(.67,.48,h,5),[0x645258,0xd3a775],x,h*.5-.15,-1.87+cos(j)*.34,0,j,0,{edged:true})
      f.rock(.59,.57,.68,leaf,x,h-.09,-1.74+cos(j)*.34,{fine:0})
    })
    pine(f,i===1?1.19:-.88,10.41,-1,.56)
    each(6,j => {
      const x = (j-2.5)*1.02, h = 10.66+.92*sin(j+4*i)
      f.rock(.83,.47,1.42,j%2?leaf:[0x786052,0xb79969],x,h,-1.01,{fine:1,seed:i+j})
      f.rock(.84,.38,.6,stone,x,y-2.86+sin(j*4),.09,{fine:1,seed:i+j})
    })
    for (const k of both) {
      f.rock(.96,.53,.72,leaf,k*2.12,10.46,-1.31,{fine:1})
      each(3,l => {
        const h = 1.35+.34*sin(l)
        f.rock(.73,h,.83,stone,k*(1.36+.6*l),.55,.84,{fine:1,seed:l})
        f.rock(.76,.41,.73,leaf,k*(1.36+.6*l),h+.32,.87,{fine:1,seed:l})
      })
    }
    f.box(6.84,.27,2.83,beam,0,y,1.32)
    // A narrow plank walk beneath the upper gallery
    for (const b of [y,y-1.98]) {
      f.box(6.89,.18,.84,beam,0,b,2.19)
      for (const h of [.41,.86]) f.box(6.76,.079,.089,lacquer,0,b+h,2.64)
      each(13,j => f.box(.069,.93,.081,lacquer,(j-6)*.545,b+.46,2.64))
      for (const k of both) {
        f.box(.15,.16,2.91,beam,2.86*k,b-.16,1.38)
        f.box(.11,1.73,.137,beam,k*2.86,b-.76,1.92,.82)
      }
    }
    for (const k of both) {
      f.box(.13,2.63,.14,lacquer,k*2.46,y+1.21,2.42)
      dou(f,k*2.46,y+2.47,2.44,.8)
      lantern(f,k*2.02,y+1.82,2.55)
    }
    each(7,j => pole(f,j-3,2.41,y,.078,0x94402c))
    each(5,j => lantern(f,(j-2)*1.38,y-.64,2.81,.81))
    f.box(4.94,2.45,1.68,lime,0,y+1.27,1.12)
    for (const k of both) lattice(f,k*1.42,y+1.4,1.98,1.52)
    door(f,0,y+.08,1.98)
    f.at(0,0,1.12,() => roof(f,y+2.5,3,1.91,1.42))
  }
  // Level links from the side halls to the lower walk, each based halfway across the gap
  function gallery (f,i) {
    each(13,j => f.box(.287,.145,.94,beam,(j-6)*.28,4.31,0))
    for (const k of both) {
      f.box(3.67,.096,.093,lacquer,0,5.09,.43*k)
      each(7,j => f.box(.072,.77,.078,brass,(j-3)*.52,4.73,.43*k))
      pole(f,1.22*k,.27,4.33,.069,beam)
      lantern(f,.75*k,3.74+i*.044,.28,.74)
    }
  }
  // Quartzite spires
  function peak (f,i) {
    const h = [9.42,9.42,9.1,9,9.05,9.14,9.4,9.42,9.12][i]
    shade(f,2.56)
    each(7,(j,a) => {
      const r = j?1.18:0, y = h-(j?1.3+sin(a*4+i):0)
      f.add(new THREE.CylinderGeometry(j?.85:1.47,j?1.08:1.6,y+.2,6),[0x445463,0xc9b992],sin(a)*r,y/2-.1,r*cos(a),0,a,0,{edged:true})
      f.rock(1.03,.37,1.02,leaf,sin(a)*r,y,r*cos(a),{fine:1})
    })
    if (i===4) {
      f.at(0,h,0,0,.71,() => {
        f.box(1.98,1.93,1.84,lacquer,0,.83,0)
        lattice(f,0,1,.95)
        roof(f,1.79,1.61,1.65,1.35,brass,.21)
        f.cone(.27,1,brass,0,3.46,0)
      })
    } else pine(f,0,h,0,.81+i%3*.16)
    each(6,(j,a) => {
      const z = 1.59*cos(a), x = 1.56*sin(a)
      f.add(new THREE.CylinderGeometry(.42,.55,h*.76,5),[0x655f6b,0xc09c76],x,h*.36,z,0,a,0,{edged:true})
      bulb(f,[0xa3c9c1,0xfff7e7],x,.7+.14*j,z,1.19,.53+.21*sin(a),1.25)
    })
  }
  // Flat, wind-cut pine boughs on gnarled trunks
  function pine (f,x,y,z,s) {
    f.at(x,y,z,0,s,() => {
      f.tube([[0,-.33,0],[-.3,.58,0],[.26,1.18,0],[.12,1.84,0]],.17,beam,.057)
      each(5,(j,a) => {
        const h = j*.25+.84
        f.box(.91,.084,.105,beam,cos(a)*.39,h-.16,sin(a)*.39,0,-a,.28)
        f.rock(.84,.31,.72,[0x153f41,0x71b45a],cos(a)*.71,h,sin(a)*.71,{fine:1,seed:j})
      })
      f.rock(.91,.37,.74,leaf,0,2.08,0,{fine:1})
    })
  }
  // Chain walks
  function span (f) {
    const y = z => 8.04+.048*z*z
    each(29,j => {
      const z = (j-14)*.31
      f.box(1.21,.125,.296,j%2?beam:0x8a4e33,0,y(z),z,-.09*z)
      if (!(j%4)) for (const k of both) f.box(.082,1.12,.1,lacquer,k*.58,y(z)+.5,z)
    })
    for (const k of both) {
      f.tube(each(9,j => [k*.59,y(j-4)+.55,j-4]),.033,tile)
      each(29,j => {
        const z = (j-14)*.302
        f.add(new THREE.TorusGeometry(.115,.026,4,6),tile,k*.59,y(z)+1.04,z,H,.47*(j%2),0,{scale:[.68,1.55,1]})
      })
    }
  }
  // The old opera stage on its stone foot: open to three sides, carved beams, painted back wall, benches before it
  function stage (f) {
    shade(f,3.6,3)
    f.box(5.6,1.5,3.8,stone,0,.62,-.6)
    f.box(5.8,.16,4,lacquer,0,1.43,-.6)
    each(5,j => f.box(.9,.24+j*.25,.3,stone,3.2,.1+j*.12,.9-j*.3))
    for (const x of [-2.5,2.5]) for (const z of [-2.2,1]) pole(f,x,z,5.1,.16,lacquer)
    f.box(5,3.3,.16,lime,0,3.1,-2.2)
    each(3,j => { // hills, a crane, a moon on the back wall
      f.plate([[-1.2,0],[-.5,1.1],[0,.6],[.5,1.4],[1.3,0]],.03,[[0x4f7f74,0x9cc4a8],[0x3f6a6a,0x7fae9c],[0x6f9a86,0xbfdcc0]][j],(j-1)*1.3,1.7,-2.08+j*.04)
    })
    f.rod(.42,.42,.05,[0xe9c98a,0xfff3cf],1.4,3.9,-2.08,H)
    for (const k of both) {
      f.box(.7,2.1,.08,deep,k*1.95,2.6,-1.6)
      f.plate([[0,0],[.95,0],[.8,-1.1],[.35,-1.9],[0,-2.9]],.05,red,k*2.38,4.75,.85,0,k<0?0:PI)
      lantern(f,k*1.7,4.1,1.25,1.25)
      lantern(f,k*.6,4.25,1.3,.9)
      f.box(.32,.62,.32,stone,k*2.2,1.7,1.1)
    }
    f.box(5.6,.4,.26,deep,0,4.9,1.05)
    each(13,j => f.box(.24,.16,.32,j%2?0xe9c98a:0x9fc8a8,(j-6)*.42,4.9,1.08))
    each(17,j => f.box(.08,.4,.07,lacquer,(j-8)*.32,4.52,1.02))
    f.at(0,0,-.6,0,() => { roof(f,5.2,3.7,2.9,1.5,tile,.6); roof(f,6.5,2.2,1.6,1.4,tile,.5) })
    for (const z of [2.7,3.6]) for (const k of both) { f.box(1.9,.1,.3,lacquer,k*1.2,.42,z); for (const m of both) f.box(.1,.42,.26,beam,k*1.2+m*.8,.2,z) }
    f.lathe([[.3,0],[.42,.2],[.42,.5],[.3,.7]],lacquer,-1.5,1.52,.2)
    f.rod(.32,.32,.04,lime,-1.5,2.24,.2)
  }
  // Dong wind-and-rain bridge
  function bridge (f) {
    each(23,i => f.box(2.9,.25,.31,beam,0,.06,(i-11)*.31))
    for (const k of both) {
      each(5,j => pole(f,k*1.32,(j-2)*1.65,3.34,.099))
      f.box(.12,.14,6.7,lacquer,k*1.33,1.16,0)
    }
    f.at(0,0,0,H,() => roof(f,3.33,3.86,1.81,1.21))
    for (const y of [4.1,5.24,6.31]) {
      f.box(2.78,1.21,2.78,beam,0,y-.51,0)
      roof(f,y,2.07,2.07,1.63,tile,.17)
    }
    f.cone(.21,.78,brass,0,8.23,0)
    each(4,(j,a) => f.at(0,0,0,a,() => {
      for (const y of [4.68,5.79]) {
        f.box(2.81,.14,.14,brass,0,y,1.38)
        each(6,k => f.box(.103,.8,.116,lacquer,(k-2.5)*.44,y+.12,1.424))
      }
    }))
    for (const k of both) {
      f.box(.33,.16,6.77,beam,k*1.29,.58,0)
      each(15,j => f.box(.066,.59,.082,beam,k*1.3,.84,(j-7)*.463))
      f.box(.28,.21,6.88,beam,k*1.29,3.23,0)
      for (const j of both) {
        lantern(f,k*1.11,2.56,j*3.29,1.04)
        dou(f,k*1.31,3.26,j*3.19,.78)
        f.box(2.76,.22,.18,lacquer,0,3.23,j*3.2)
      }
    }
  }
  // Stepped rice fields
  function terrace (f,i) {
    shade(f,2.62,2.42)
    each(4,j => {
      const h = .31+j*.36, z = (1.5-j)*1.09, w = 2.25+.18*sin(i+j)
      const p = (u,v,y) => [w*u,y,z+.56*v+.19*sin(3*u+i)]
      sheet(f,[0x605840,0xa3b842],16,2,(s,v) => p(2*s-1,1,(h+.08)*v-.044))
      for (const k of both) sheet(f,leaf,3,1,(s,v) => p(k,2*s-1,(h+.08)*v-.044))
      sheet(f,0x90b943,16,3,(s,v) => p(2*s-1,2*v-1,h+.02))
      sheet(f,j%2?0x72cabc:0x9de2cb,16,3,(s,v) => p(1.91*s-.955,1.62*v-.81,h+.035))
      each(9,l => {
        const [x,y,b] = p((l-4)*.202,.56,h+.14)
        for (const k of both) f.box(.027,.26,.052,leaf,x,y,b,0,0,.39*k)
      })
      f.box(1.16,.012,.061,0xfffcd9,.62*sin(i+j),h+.056,z-.16)
      if (j===3) sheet(f,leaf,16,1,(s,v) => p(2*s-1,-1,(h+.08)*v-.044))
    })
  }
  // Ferns and stones at the forest floor
  function shrub (f,i) {
    each(5,(j,a) => f.rock(.37,.35+.19*sin(j+i),.42,j%2?leaf:[0x205f4a,0x81bd4d],sin(a)*.35,.22,cos(a)*.34,{fine:0,seed:j+i}))
  }
  // A clump of bamboo: arching stems with pale nodes, sprays of small leaves in light and dark layers
  function bamboo (f,i) {
    shade(f,1)
    const n = 4+i%2
    each(n,(j,a) => f.at(0,0,0,a+.7*i,() => {
      const h = 6.1+1.5*Math.abs(sin(13*i+4*j)), bend = .5+.55*Math.abs(sin(j*2+3*i)), at = v => [0,h*v-.12,.3+bend*v**2.6]
      sheet(f,j%2?[0x4f8a45,0xa9d468]:[0x3f7a4a,0x8cc466],5,4,(s,v) => { const [,y,z] = at(v), r = .085-.045*v; return [r*sin(s*PI*2),y,z+r*cos(s*PI*2)] })
      f.as('small',() => {
        each(6,l => { const [,y,z] = at(.1+l*.14); f.add(new THREE.CylinderGeometry(.092-.006*l,.092-.006*l,.05,6),0xd2e68c,0,y,z) })
        each(6,l => { // one spray: a twig's worth of leaves hanging out and down
          const [,y,z] = at(.45+l*.1), b = l*2.4+j, c = [[0x3d8a4a,0x86c85e],[0x5ba84c,0xc4e476],[0x2f7a52,0x6fb56a]][(l+j)%3]
          each(6,k => { const q = b+(k-2.5)*.4, r = .5+.34*sin(k*3+l), d = .24+.16*sin(k*2+l); sheet(f,c,1,2,(s,v) => { const w = (s-.5)*.2*sin(PI*Math.min(.96,v+.08)); return [r*v*sin(q)*1.25+w*cos(q),y+.16*sin(v*PI)-d*v*v*1.6,z+r*v*cos(q)*1.25-w*sin(q)] }) })
        })
      })
      const [,y,z] = at(.95)
      f.as('small',() => { f.rock(.5,.3,.5,[0x4d9a4c,0xb6dc6c],0,y-.1,z+.1,{fine:1,rough:.5,seed:i+j})
      f.rock(.42,.24,.42,[0x3a8450,0x8cc862],.2*sin(j),y-1.1,z-.05,{fine:1,rough:.5,seed:i*2+j}) })
    }))
    each(3,(j,a) => f.cone(.07,.5+.2*j,[0x8a6a45,0xbfd07a],.55*sin(a+i),.2,.55*cos(a+i)))
  }
  // Fan-shaped ginkgo leaves drift down through the ribbon branches
  function autumn (g) {
    const fans = each(19,() => Shapes.form(f => {
      f.plate([[0,0],[-.117,.116],[-.062,.164],[0,.142],[.072,.166],[.122,.091]],.009,[0xe78b1b,0xffed68],0,0,0,0,0,0,0)
    }))
    g.add(...fans)
    return t => fans.forEach((fan,j) => {
      const u = (t*.171+j*.618)%1, a = j*2.4+.58*sin(t+j), r = 1.59+.65*sin(j)+.47*u
      fan.position.set(r*sin(a),.08+5.87*(1-u),r*cos(a))
      fan.rotation.set(t+j,2*t+.48*j,.49*cos(t*4+j))
      fan.scale.setScalar(Math.min(1,10*(1-u),u*10))
    })
  }
  // Low drifting wisps between the sandstone columns
  function vapour (g,random,i) {
    const bank = Shapes.form(f => f.as('glass',() => each(6,j => {
      bulb(f,0xf1ffeb,(j-2.5)*.57,.21*sin(i+j),0,.89,.29+.11*cos(j*4),.56)
    })))
    g.add(bank)
    return t => bank.position.set(.81*sin(.46*t+i),1.74+.33*cos(.53*t+i),.34*cos(.33*t))
  }
  // Free-standing pavilion gate on the east road and the stone pass
  function pass (f,i) {
    const h = i===1?5.27:4.38
    shade(f,2.56,.63)
    for (const k of both) {
      pole(f,k*1.66,0,h,.19,lacquer)
      f.box(.67,.94,.82,stone,k*1.66,.37,0)
      f.box(.75,.16,.87,lime,k*1.66,.88,0)
      dou(f,k*1.66,h,0,1.04)
      lantern(f,k*1.33,h-1.32,0,1.18)
      f.at(k*2.36,0,0,k<0?PI:0,() => pennant(f,i))
    }
    f.box(4.91,.72,.51,beam,0,h-.35,0)
    f.box(4.34,.44,.54,i?lacquer:leaf,0,h-.37,0)
    f.box(5.13,.13,.64,brass,0,h-.77,0)
    each(7,j => f.box(.18,.18,.59,brass,(j-3)*.44,h-.36,0,0,0,.78))
    roof(f,h,2.86,1.13,1.24)
  }
  // Plain silk swallowtails on weighted stands
  function pennant (f,i) {
    const h = 3.48+.39*sin(i*7)
    f.box(.43,.42,.51,stone,0,.11,0)
    pole(f,0,0,h,.057,beam)
    f.rod(.09,.096,.19,brass,0,h,0)
    f.box(1.13,.074,.092,brass,.37,h-.21,0)
    f.plate([[0,0],[.69,0],[.69,-1.94],[.36,-1.67],[0,-1.94]],.039,i%3?lacquer:leaf,.11,h-.25,0,.12,0,.02,0)
    for (const x of [.15,.77]) f.box(.053,1.74,.054,brass,x,h-1.11,-.107,.12)
  }
  // Paired lantern standards with stone plinths
  function lanternPost (f,i) {
    const h = i%3===0?2.95:2.59
    shade(f,.72)
    pole(f,0,0,h,.088)
    f.box(.4,.49,.41,stone,0,.16,0)
    f.box(.98,.12,.18,beam,0,h,0)
    lantern(f,.33,h-.53,0,.97)
    f.at(-.27,0,0,0,.86,() => shrub(f,i))
  }
  // The woodland walk follows the meridian, one short deck per tangent plane
  function walk (f,i) {
    each(13,j => {
      const z = (j-6)*.341
      f.box(2.21,.143,.335,(j+i)%3?0xb47442:0xce9458,0,.039,z)
    })
    for (const k of both) {
      f.box(.119,.18,4.44,beam,k*1.13,.08,0)
      if (i===0||i===1) continue
      for (const z of [-1.95,0,1.95]) pole(f,k*1.13,z,.74,.066)
      f.box(.12,.1,4.44,beam,k*1.13,.74,0)
    }
  }
  // Garden screens with pierced roundels and swept tile caps
  function screen (f,i) {
    shade(f,1.66,.55)
    const h = 2.17+.19*(i%2)
    f.box(3.08,h+.1,.34,i%3?lime:lacquer,0,h/2-.05,0)
    f.box(3.17,.54,.47,stone,0,.17,0)
    f.box(3.34,.136,.68,beam,0,h,0)
    for (const k of both) {
      f.box(.16,h,.46,beam,k*1.41,h*.5,0)
      sheet(f,tile,8,2,(s,v) => [(s-.5)*3.56,h+.24*(2*s-1)**6+.31*(1-v)**2,.56*k*v])
      f.rod(.53,.53,.082,beam,0,h*.56,.186*k,H)
      f.rod(.43,.43,.067,0xddbd74,0,h*.56,.21*k,H)
      for (const r of [0,.785,1.571,2.356]) f.box(.055,.88,.043,beam,0,h*.56,.25*k,0,0,r)
    }
  }
  // Layered understory on the banks and beside the plank walk
  function copse (f,i) {
    shade(f,.59)
    const h = 3.61+.26*sin(i*3.7)
    pole(f,0,0,h,.13)
    each(6,(j,a) => {
      const w = .68+.18*sin(i+j)
      f.rock(w,.66,w,j%2?leaf:[0x356e45,0xa9cf4a],.62*cos(a),h-.82+.22*j,.58*sin(a),{fine:0,seed:j+i})
    })
    f.at(0,0,0,0,.36,() => shrub(f,i))
    for (const k of both) f.rock(.68,.95,.75,leaf,.28*k,1.48,.06*k,{fine:0,seed:i+2})
  }
  // A stone shrine at the foot of the pass
  function votive (f,i) {
    shade(f,1.35)
    f.box(2.66,.49,1.84,stone,0,.16,0)
    f.box(2.17,1.94,1.39,lacquer,0,1.37,0)
    lattice(f,0,1.39,.71,1.17,1.23)
    roof(f,2.34,1.75,1.3,1.09)
    for (const k of both) {
      pole(f,1.17*k,.89,2.35,.088)
      lantern(f,.91*k,1.93,1.05,.62)
      f.at(1.18*k,0,1.02,0,.62,() => shrub(f,i))
    }
  }
  // A compass bearing in the antipodal chart is reflected in its radial direction by Planet.lay.
  const B = sites => sites.map(([x,z,a = 0,s = 1]) => [x,z,2*atan2(x,z)+PI-a,s])
  const lot = (r,solid,fn,front,back) => ({ r, solid, n: 0, draw: (f,random,i) => fn(f,i), front, back: B(back) })
  const THINGS = [
    lot(4.16,11,(f,i) => f.at(0,0,0,0,[.924,1,.924],() => cliff(f,i)),[],[[0,-11],[6.84,-11.4,-.18],[-6.84,-11.4,.18]]),
    lot(2.92,10,peak,[],[[-15,-4.1],[-15,4.1],[-18,9.9],[-18.5,-10.3],[-12.87,-13.08],[-12.45,9.35],[-18.31,17.4],[-23,5.23],[-23,-5.23]]),
    lot(4.58,0,span,[],[[-15,0],[-23,0]]),
    lot(4.1,6,stage,[],[[12.05,8.9,PI]]),
    lot(4.48,0,bridge,[],[[0,10]]),
    lot(3.21,1,terrace,[],[[5.45,13,PI],[-5.45,13,PI],[11.31,16.12,-2.88],[-11.31,16.12,2.88],[-4.8,18,PI],[4.8,18,PI]]),
    lot(3.06,6,(f,i) => BambooTown.house(f,i+1),[],[
      [-4.4,-3.55,.45],[4.4,-3.55,-.45],[4.4,3.65,-2.7],[-4.4,3.65,2.7],[10.4,-4.16],[15.22,-3.79],[20.19,-4.06],
      [17,4,PI],[22.29,4.62,PI],[18.7,10,-2.8],[13,-9,-1.25],[5.43,-17.58,-1.6],[-5.43,-17.58,1.6],[5.9,22.98,-H],[-5.9,22.98,H]
    ]),
    lot(2.95,0,bamboo,[],[
      [-9.45,-5.4],[3.44,7.72],[-4.12,7.79],[-5.83,7.18],[5.49,7.16],[10.47,-11.59],[-10,-16],[-13,-18],[-15,-20],[-18,-16],[-21,-13],[-23.66,-10.51],[-8,-21],[-5,-24],[-3,-20],
      [3,-21],[5,-24],[9,-22],[12,-19],[15,-17],[18,-14],[21,-12],[23,-9],[18,-8],[14,-14],[10,-14],
      [25,-4],[25,4],[22,9],[21,12],[17,15],[15.33,18],[10.6,22.18],[8.9,24.5],[13,21],[17.09,19],[10,19.81],[-9.9,19.88],[-12,21],
      [-14.32,19.28],[-15,13.8],[-12,5.9],[-8.35,8.2],[-22,11],[-23.7,10.23],[-9.76,23],[-2.93,25.89],[2.81,25.65]
    ]),
    lot(3.33,0,pass,[],[[8.25,0,-H,.85],[-9.93,0,H],[0,-16.7,0,.71]]),
    lot(1.18,0,lanternPost,[],[[2.21,-5.94],[-2.21,-5.94],[1.98,5.94],[-1.98,5.94],[14.04,2.08],[-11.26,-6.82],[1.69,15.36],[-1.99,15.1,H]]),
    lot(2.65,0,walk,[],[[0,26.44],[0,22.26],[0,18.08]]),
    lot(1.82,0,(f,i) => f.at(0,0,0,0,[1,1,.56],() => walk(f,i+3)),[],[[0,14.8]]),
    lot(2.04,0,gallery,[],[[-3.43,-9.53,.07],[3.43,-9.53,-.07]]),
    lot(2.38,3,votive,[],[[8.76,4.62,-1.86,.84],[-11.92,-8.63,.12,.88],[-8.87,4.48,H]]),
    lot(1.91,0,screen,[],[[6.87,25.85,PI,.79],[-6.87,25.85,PI,.79]]),
    lot(1.83,0,copse,[],[[2.22,7.51],[-2.38,7.23],[2.14,12.69],[-2.12,12.42],[2.34,22.59],[-2.34,22.59],[-8.23,-2.82]]),
    { r: 3.03, n: 0, move: autumn, front: [[-3.6,11.6,0,.7]] },
    { r: 3.38, n: 0, move: vapour, back: B([[-15,-3.9],[-16,4.2],[-22,4.5],[-22,-5.4]]) }
  ]
  return { get THINGS () { return THINGS.concat(BambooTown.THINGS) }, bamboo }
})()
