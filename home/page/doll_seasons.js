/* global THREE */
'use strict'

// All measurements use the doll's millimetre patterns. Front is -Z.
window.DollSeasons = (() => {
  const { kit, skin } = window.DollHer
  const { sides, tau, step, tint, mix, fabric, loft, band, bead, bow, daisy, button, motion,
    neck, collar, thigh, shin, lower, hand, drape, lapPanel, swing, milk, navy, red,
    gold, sole, head, local } = kit
  const { sin, cos, abs, PI } = Math
  const blush = 0xf59caa, berry = 0xbc304a, denim = 0x235780, mist = 0x77afd8
  const oat = 0xf4cf99, toast = 0x994928, cocoa = 0x512e31, fleece = 0xffe6c8

  function beret (f) {
    f.turn(9,252,0,0,0,.18, () => {
      loft(f,blush,[[94,0],[90,61],[76,115],[54,154],[32,174],[13,169],
        [0,143],[-12,139,143,0,0,0,0xd4637c],[-14,118]],40)
      bead(f,berry,0,96,0,12,10,12)
      f.at(-112,28,-137,.69, () => {
        bead(f,0x729980,-23,24,4,11,28,6,0,0,.7)
        daisy(f,0,0,0,36)
        bead(f,berry,0,0,-11,9,9,4)
      })
    })
  }

  function sailorCap (f) {
    loft(f,milk,[[342,0],[338,87],[324,139],[302,165],[275,169],
      [251,145],[250,146,146,0,0,0,navy],[222,151,151,0,0,0,navy],[222,115]],40)
    band(f,gold,234,6,151,151,0,0,1)
    // Enamel anchor badge.
    bead(f,navy,0,273,-168,32,32,7)
    bead(f,gold,0,275,-176,4,20,2)
    bead(f,gold,0,281,-176,14,3,2)
    bead(f,gold,0,292,-176,6,6,2)
    fabric(f,12,1,false,(u,t) => [40*u-20,254+12*(2*u-1)**2+6*t,-177,gold])
  }

  // The star points follow the curve of their host fabric.
  function star (f, project) {
    fabric(f,24,2,true,(u,t) => {
      const a = tau*u, r = t*(.66+.34*cos(6*a))
      return project(r*sin(a),r*cos(a))
    })
  }
  function bobble (f) {
    loft(f,navy,[[359,0],[353,52],[334,95],[307,127],[274,146],[230,151]],40)
    loft(f,denim,[[262,145],[256,157],[213,158],[204,151],[207,128]],40)
    for (let i=0;i<14;i++) star(f,(x,y) => {
      const a = i*tau/14 + x*.116
      return [160*sin(a),232+y*19,-160*cos(a),milk]
    })
    bead(f,fleece,28,373,8,51,47,51,0,0,0,16)
  }

  function cardigan (f) {
    // A curved opening leaves the blouse and the high waistband visible.
    loft(f,milk,[[452,38],[428,95,57],[392,128,76],[312,122,91,-5],
      [232,119,89],[175,130,95],[132,140,103]])
    band(f,denim,196,43,134,99,0,0,10)
    const rows = [[444,49,45,.53],[425,105,68,.56],[394,139,86,.48],
      [333,137,101,.38],[260,132,104,.26],[198,144,112,.29],
      [146,155,124,.37],[108,164,132,.42],[100,159,130,.43]]
    fabric(f,48,rows.length-1,false,(u,t,j) => {
      const [y,w,d,g] = rows[j], a = g+(tau-2*g)*u
      const rib = j>=6 ? .19 : .04
      return [w*sin(a),y,-d*cos(a),tint(blush,berry,rib*(1+cos(24*a)) + (u===0||u===1 ? .4 : 0))]
    })
    for (const k of sides) bead(f,milk,k*41,407,-70,52,33,16,-.39,0,k*.47)
    bow(f,denim,0,373,-106,52)
    for (const [x,y,z] of [[48,270,-99],[55,201,-104],[74,132,-115]]) button(f,x,y,z,10)
  }

  function blouse (f) {
    loft(f,milk,[[448,42],[430,91,57],[396,132,77],[347,130,85,-3,0,3],
      [247,132,95,-3,0,5],[193,144,105,0,0,5],[166,127,94]],32)
    collar(f,false,navy)
    loft(f,denim,[[183,140,108],[176,146,111],[120,151,115],[88,150,110],
      [55,148,103],[8,146,96],[0,120,84]],32)
    for (const k of sides) button(f,k*67,150,-101,11)
  }

  function cape (f) {
    loft(f,oat,[[483,44],[475,56],[442,56],[425,99,58],[389,138,81],
      [236,134,102],[160,150,116],[128,157,119],[122,143,110]],32)
    // Rolled contrasting edge around the split cape.
    const rows = [[451,59,53],[434,146,87],[403,192,114],[331,211,133],
      [253,232,149],[207,250,155],[196,254,157],[182,259,162],[174,245,155]]
    fabric(f,48,8,false,(u,t,j) => {
      const a = mix(.03+.35*t*t,tau-.03-.35*t*t,u)
      const [y,w,d] = rows[j], h = t*6*cos(8*a)
      return [(w+h)*sin(a),y+14*t*cos(2*a),-(d+h)*cos(a),
        j===5||j===6||u===0||u===1 ? oat : j===8 ? cocoa : toast]
    })
    for (const k of sides) {
      bead(f,0x6e3426,k*60,402,-83,76,43,17,-.44,0,k*.32)
      bead(f,0xb96033,k*60,411,-85,75,41,18,-.44,0,k*.32)
    }
    bead(f,0x869439,-34,360,-127,13,31,6,0,0,-.86)
    loft(f,gold,[[376,17,13,-129],[366,24,18,-132],[340,20,16,-136],[322,0,0,-142]],16)
    bead(f,0x67372b,0,375,-135,27,13,21)
    bead(f,gold,0,390,-132,5,10,6,0,0,-.4)
  }

  function toggle (f,x,y,z) {
    for (const k of sides) bead(f,cocoa,x+k*51,y,z+6,19,14,6,0,-k*.36,0,8)
    bead(f,cocoa,x,y,z,52,5,4,0,0,0,8)
    bead(f,0xc17b40,x,y,z-7,10,25,7,0,0,-.89,8)
  }
  function duffel (f) {
    loft(f,milk,[[445,65,48],[421,131,76],[390,148,88],[318,143,106],
      [230,139,105],[157,141,106]],40)
    loft(f,fleece,[[460,64,60],[441,126,92],[406,167,108],[380,172,107],
      [365,151,102],[372,119,89]],36)
    for (const r of [-.13,.12]) bead(f,r<0?berry:red,0,r<0?443:468,-28,128,42,103,0,0,r,20)
    loft(f,berry,[[454,38,16,-103,-59],[383,39,18,-127,-79],
      [305,40,15,-118,-94],[222,42,14,-115,-102],
      [215,42,14,-115,-102,0,gold],[207,42,14,-115,-102,0,berry],[190,41,12,-115,-102]],16)
    toggle(f,0,315,-110)
    toggle(f,0,198,-110)
  }

  // Colour whole cells after the shared normals have been calculated.
  // No extra layers at the plaid intersections or the woven stripes.
  function weave (f,cloth,columns,rows,pattern) {
    fabric(f,columns,rows.length-1,true,(u,t,j) => cloth(u,rows[j],0,0xffffff))
    const parts = f.parts[f.kind], rgb = parts[parts.length-1].attributes.color
    const c = new THREE.Color()
    for (let i=0;i<rgb.count;i+=6) {
      const col = pattern((i/6)%columns,Math.floor(i/6/columns))
      c.setHex(col)
      for (let v=i;v<i+6;v++) rgb.setXYZ(v,c.r*rgb.getX(v),c.g*rgb.getY(v),c.b*rgb.getZ(v))
    }
  }
  const plain = Array.from({length:16},(_,i)=>i*.05)
  const pleats = a => cos(16*a)
  const blossom = {
    color:mist,length:638,flare:158,drop:133,fold:pleats,amp:15,
    surface (f,cloth) {
      weave(f,cloth,80,[...plain,.8,.85,.9,.925,.941,.976,1],
        (i,j) => j===19 ? milk : j===21 ? blush : mist)
      for (let i=0;i<16;i++) {
        const center = i/16, t = i%2 ? .78 : .855
        fabric(f,30,3,true,(u,v) => {
          const a = tau*u, r = v*(.76+.24*cos(5*a))
          return cloth(center+.017*r*sin(a),t+.045*r*cos(a),3,
            v===0 ? berry : i%2 ? milk : 0xffb1bb)
        })
      }
    }
  }
  const tartan = {
    color:navy,length:551,flare:128,drop:46,fold:pleats,amp:10,
    surface (f,cloth) {
      const stripes = [0,.08,.105,.15,.175,.2,.25,.275,.32,.345,.4,.48,.505,.55,.575,
        .6,.65,.675,.72,.745,.8,.88,.905,.95,.975,1]
      weave(f,cloth,80,stripes,(i,j) => {
        const x = i%5===2, y = j%10===2||j%10===7
        if (x&&y) return 0xffd59a
        if (x||y) return 0xb57646
        if (j%10===4||i%10===0) return 0x182946
        return (i%10<5)+(j%10<5)===1 ? 0x365773 : navy
      })
    }
  }
  const snow = {
    color:navy,length:543,flare:91,drop:38,fold:a=>cos(a*8),amp:4,
    surface (f,cloth,lap) {
      weave(f,cloth,80,[...plain.slice(0,14),.69,.705,.73,.78,.83,.88,.91,.935,.95,1],
        (i,j) => j===14||j===21 ? navy : j>=16&&j<=19 ? denim : milk)
      for (let i=0;i<14;i++) star(f,(x,y)=>cloth(i/14+.023*x,.82+y*.064,3,milk))
      for (const t of [.14,.42]) {
        const [x,y,z] = cloth(0,t,5)
        f.turn(x,y,z,lap ? t*2.7 : 0,0,0,()=>toggle(f,0,0,0))
      }
    }
  }

  function culotte (f,k) {
    // Flare mostly to the outside so the two inner seams stay separate.
    const rows = [[83,54,73],[45,73,89],[0,78,95],[-70,80,101],
      [-201,84,106],[-315,90,111],[-329,91,112],[-330,91,112,milk],
      [-341,92,113,milk],[-342,92,113],[-356,93,114],[-357,93,114,milk],
      [-376,94,115,milk],[-377,94,115],[-394,95,116],[-395,91,112,navy],[-371,0,0,navy]]
    fabric(f,32,rows.length-1,true,(u,t,j) => {
      const [y,w,d,color] = rows[j], a = tau*u, h = 4*cos(6*a)*sin(PI*t)
      const x = Math.max(0,w-78)+25*step(-70,-390,y)
      return [k*x+(w+h)*sin(a),y,-(d+h)*cos(a),
        color || tint(denim,navy,.23*(1+cos(6*a)))]
    })
    // Tilt the turn-up partway with the knee, leaving room behind it.
    let rest, last = 0
    motion(f,(group,mesh)=>{
      const knee = group.parent.children.find(o=>o.position.y<-.3)
      const angle = knee ? knee.rotation.x*.51 : 0
      if (angle===last) return
      last = angle
      const p = mesh.geometry.attributes.position
      if (!rest) rest = p.array.slice()
      for (let i=0;i<p.count;i++) {
        const y = rest[3*i+1], z = rest[3*i+2], a = angle*step(-.16,-.33,y)
        p.setY(i,(y+.365)*cos(a)-z*sin(a)-.365)
        p.setZ(i,z*cos(a)+(y+.365)*sin(a))
      }
      p.needsUpdate = true
    })
  }

  function sleeve (f,k,c) {
    const start = [[50,0],[41,32,35,0,-k*5],[15,52,55,0,-k*4],[-31,55,56,0,0,3]]
    if (c===milk) {
      loft(f,skin,[[-65,34],[-155,31],[-243,26,27,0,k*7],[-262,21,22,0,k*7],[-275,0]])
      loft(f,c,start.concat([[-78,65,67,0,0,5],[-121,59,60,0,0,4],[-150,42],[-155,32]]),24)
      band(f,navy,-140,32,51,51,0,0,-9)
      band(f,milk,-151,6,50,50,0,0,-2)
    } else if (c===oat) {
      loft(f,toast,start.concat([[-110,53,55],[-161,56,58],[-172,56,58,0,0,0,oat],
        [-184,56,58,0,0,0,toast],[-193,50,51],[-195,46,46,0,0,0,oat],
        [-250,49,50,0,k*6,0,oat],[-280,36,39,0,0,0,oat],[-298,0,0,0,0,0,oat]]),24)
    } else loft(f,c,start.concat([[-110,54,56,0,0,4],[-209,52,54,0,k*4,3],
      [-250,50,51,0,k*6],[-281,38,40],[-298,0]]),24)
  }
  function forearm (f,k,c) {
    if (c===milk) return lower(f,k,'sundress')
    const winter = c===fleece
    loft(f,c,[[45,0],[31,38],[0,50,52,0,k*6],[-84,59,61,0,k*7,4],
      [-142,61,62,0,k*8,4],[-171,winter?60:44],[-179,33]],24)
    const cuff = winter ? navy : tint(c,cocoa,.16)
    loft(f,cuff,[[-161,44],[-166,winter?65:46],[-211,winter?65:39],[-215,0]])
    if (winter) {
      band(f,milk,-184,8,66)
      bead(f,berry,6*k,-253,0,35,64,42,.15)
      bead(f,red,-15*k,-246,-34,20,30,18,.49)
    } else hand(f,k,true)
  }

  function shoes (name) {
    const boot = name==='winter'||name==='autumn', canvas = name==='summer'
    const hide = canvas ? milk : name==='winter' ? 0x976349 : cocoa
    return f => {
      loft(f,hide,[[74,25,28],[69,35,39],[53,38,55,-15],[42,40,81,-41],
        [30,41,89,-46],[19,41,89,-46],[18,42,90,-46,0,0,canvas?denim:sole],
        [5,41,89,-46,0,0,canvas?denim:sole],[2,0,0,-46,0,0,sole]],24)
      if (boot) {
        loft(f,hide,[[211,34,38,6],[203,46,49,6],[157,42,45,5],[98,34,39],
          [65,36,40],[41,38,51,-13]],20)
        if (name==='winter') loft(f,fleece,[[240,37,43,9],[235,55,58,8],
          [209,59,62,7],[178,54,56,6],[174,38,43,6]],24)
        for (let i=0;i<3;i++) for (const k of sides)
          bead(f,oat,0,82+i*30,-41,26,4,4,0,0,k*.55,7)
      } else if (canvas) {
        for (let i=0;i<3;i++) bead(f,denim,0,63-6*i,-38-15*i,22,4,4)
      } else {
        bead(f,milk,0,60,-46,26,15,42,.36)
        bead(f,cocoa,0,73,-47,34,6,9)
        bead(f,gold,22,75,-51,7,6,5)
      }
    }
  }

  function outfit (name,hat,top,c,cut,hose) {
    const shoe = shoes(name)
    const suit = {
      swing, head:head(hat),
      body:local(f=>{ neck(f,true); top(f) }),
      arm:local((f,k)=>sleeve(f,k,c)), fore:local((f,k)=>forearm(f,k,c)),
      leg:local((f,k)=>cut ? thigh(f,k,name,hose) : culotte(f,k)),
      shin:local((f,k)=>shin(f,k,hose===skin?'sundress':name,hose,shoe))
    }
    if (cut) {
      suit.skirt = local(f=>drape(f,cut,false))
      suit.lap = local(f=>lapPanel(f,cut))
    }
    return suit
  }
  const spring = outfit('spring',beret,cardigan,blush,blossom,skin)
  const summer = outfit('summer',sailorCap,blouse,milk,null,skin)
  const autumn = outfit('autumn',null,cape,oat,tartan,0x48333c)
  const winter = outfit('winter',bobble,duffel,fleece,snow,0x23263f)
  Object.assign(window.DollHer.dresses, { spring, summer, autumn, winter })
  return { spring, summer, autumn, winter }
})()
