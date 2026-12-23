'use strict'

// Dress patterns in thousandths, relative to the hip or the relevant joint.
;(() => {
  const { kit, skin } = window.DollHer
  const { sides,tau,tint,mix,step,fabric,loft,band,bead,bow,daisy,button,local,head,
    swing,thigh,shin,lower,lapPanel,drape,milk,navy,red,gold,sole,spline,bell,
    bodice,sash,sleeve,shoe,stocking,seated,floorSit,followSkirt } = kit
  const { sin,cos,PI } = Math
  const deep = 0x102344, sea = 0x087e93, hose = 0x354465
  const sky = 0x458acd, ocean = 0x174081, ice = 0x95d9fa, coral = 0xde3659
  const dusk = 0x49488e, lilac = 0xb0a3ec, jade = 0x056575, indigo = 0x17234b
  function compass (f,y,z,r) {
    bead(f,[0x995422,gold],0,y,z,r,r,8)
    bead(f,deep,0,y,z-5,r*.76,r*.76,6)
    fabric(f,8,1,true,(u,t) => {
      const a = tau*u, w = (Math.round(8*u)%2 ? .31 : .82)*r*t
      return [w*sin(a),y+1.17*w*cos(a),z-15+4*t,gold]
    })
  }
  function marineCollar (f) {
    const outer = [[0,300,-116],[53,328,-106],[105,371,-84],[126,397,-54],
      [138,427,0],[139,408,56],[135,362,69],[110,332,84],[57,329,91],[0,328,92]]
    const inner = [[0,344,-106],[22,375,-94],[33,410,-81],[41,446,-60],
      [47,463,0],[44,450,27],[35,446,39],[26,446,46],[13,444,50],[0,444,51]]
    for (const k of sides) {
      for (const [start,end,col] of [[0,.65,sea],[.65,.75,milk],[.75,.9,sea],[.9,1,deep]]) {
        fabric(f,36,3,false,(u,t) => {
          const v = mix(start,end,t), p = spline(inner,u), q = spline(outer,u)
          const h = 3+7*sin(PI*v)
          return [k*mix(p[0],q[0],v),mix(p[1],q[1],v)+h,
            mix(p[2],q[2],v)+h*Math.tanh(12*u-5.3),col]
        })
      }
      fabric(f,4,9,false,(u,t) => {
        const x = 6+t*(k>0 ? 20 : 29), w = 10+9*t
        return [k*(x+w*(2*u-1)),307-(k>0 ? 99 : 79)*t+14*u*t*t,
          -118+26*t*t-6*sin(u*PI),tint(red,0x831538,u*.6)]
      })
    }
    for (const k of sides) {
      for (const [x,y,z,r] of [[47,372,-108,11],[67,388,-104,7]]) {
        motif(f,(a,b)=>[k*(x+a*r),y+b*r,z+5*a],false)
      }
    }
    compass(f,309,-126,23)
  }

  // Each stripe shares its boundary with the next, including on the lap.
  function tideSkirt (f,lap,floor) {
    const length = 550
    const rings = [[0,.70,16,milk],[.70,.72,1,sea],[.72,.741,1,milk],[.741,.757,1,gold],
      [.757,.84,7,sea],[.84,.859,1,gold],[.859,.958,2,deep],[.958,.977,1,milk],[.977,1,1,deep]]
    function point (u,t,col) {
      const a = tau*u, s = sin(a), c = cos(a)
      // Sweep the white top layer up over one knee like a gathered sail.
      const tuck = bell((sin((a-.84)/2))/.37)
      const edge = .757-.253*tuck
      const top = t <= .757
      const layer = 1-step(.757,.80,t)
      const lip = step(.754,.757,t)*(1-step(.757,.78,t))
      if (top) t *= edge/.757
      else if (t < .84) t = mix(edge,.84,(t-.757)/.083)
      const fold = cos(14*a+.9*t+.42*sin(3*a))
      const r = (2+14*t)*fold+7*lip+layer*2
      const hue = tint(col,0x142d53,(col===milk ? .51 : .36)*step(.5,-1,fold))
      const wave = (-19*sin(a)+7*cos(5*a))*t*t
      if (lap) {
        const [w,fy,fz,by,bz] = spline(floor ? floorSit : seated,t)
        const h = c*(1+(floor ? .47 : .36)*s*s*step(.08,.5,t))
        const waist = 1-step(0,.23,t)
        const extra = 48*step(.72,1,t)
        return [(w-38*waist+r*.58)*s,mix(by,fy,.5+.5*h)-6*waist+r*c*sin(t*PI)
          -(floor ? 0 : extra)+wave*.4,mix(bz,fz,.5+.5*h)+waist*(5+26*c)
          -r*c*cos(t*1.43)-(floor ? extra : 0),hue]
      }
      const w = 103+107*t+73*t*t+8*sin(PI*2*t), d = 80+92*t+26*t*t+11*sin(PI*2*t)
      return [(w+r)*s,151-length*t+wave+8*c*t*t,5+9*sin(t*PI)-(d+r)*c,hue]
    }
    for (const [a,b,n,col] of rings) fabric(f,84,n,true,(u,t) => point(u,mix(a,b,t),col))
    // Compass stars embroidered along the dark hem.
    for (let i = 0; i < 28; i++) {
      fabric(f,8,1,true,(u,t) => {
        const a = u*tau, r = (Math.round(8*u)%2 ? .36 : 1)*t
        const [x,y,z] = point(i/28+.007*r*sin(a),.908+.033*r*cos(a),deep)
        const b = tau*i/28
        return [x+5*sin(b),y+(lap ? 4 : 0),z-5*cos(b),i%2 ? milk : gold]
      })
    }
    fabric(f,84,2,true,(u,t) => {
      const [x,y,z] = point(u,1,deep)
      const r = t===.5 ? .91 : 1-t
      return [x*r,mix(lap ? -65 : -340,y,r),mix(floor ? -449 : lap ? -362 : 0,z,r),deep]
    })
    // An ivory knife-pleated lining peeks out below the chart border.
    fabric(f,84,3,true,(u,t)=>{
      const [x,y,z]=point(u,1,deep)
      const scale=.94+.045*t
      return [x*scale,y+(floor?0:10-31*t),z*scale+(floor?10-47*t:0),t<.5?sea:milk]
    })
    tails(f,red,158,96,floor?190:lap?237:378)
    if (!lap) followSkirt(f,length,134,false)
  }
  function strawHat (f) {
    const wheat = 0xf4ce8b, straw = 0xe7ae60
    loft(f,wheat,[[335,0],[332,61,64],[322,96,99],[301,124,125],[283,135,137],
      [252,143,148],[234,148,151]],40)
    band(f,ocean,261,28,144,148,0,0,6)
    band(f,sky,242,7,152,156)
    fabric(f,56,10,true,(u,t,j) => {
      const a=tau*u, r=135+97*t
      const y=240-27*t+12*t*t*sin(3*a+.4)+6*t*t*cos(a)
      return [r*sin(a),y,-(r+9)*cos(a),j===10 ? straw : tint(wheat,straw,j%2*.32)]
    })
    f.at(-110,258,-118,.76, () => {
      bow(f,ocean,0,0,0,52)
      daisy(f,0,0,-15,26)
    })
  }

  // Embroidery is built right on the host surface. The polar radius can
  // follow a five-point star or the flared lobes of a morning glory.
  function motif (f,point,flower,blue = 0x6385dd) {
    fabric(f,flower ? 20 : 10,flower ? 3 : 1,true,(u,t,j) => {
      const a = u*tau
      const w = t * (flower ? .94+.06*cos(5*a) : .72+.28*cos(5*a))
      const p = point(w*sin(a),w*cos(a))
      const color = flower
        ? [gold,milk,tint(blue,milk,.36+.35*cos(5*a)),blue][j]
        : 0xffdd73
      return [...p,color]
    })
  }
  function print (f,flower,x,y,z,width,depth,r,a,blue) {
    motif(f,(h,v) => {
      const u = a+h*r/width
      return [x+(width+3)*sin(u),y+r*v,z-(depth+3)*cos(u)]
    },flower,blue)
  }

  function tails(f,color,y,z,length) {
    for(const k of sides) fabric(f,5,14,false,(u,t)=>{
      const x = 19+(length<300?53:96)*t+20*sin(t*PI)+(u-.5)*(36+23*t)
      return [k*x,y-length*t+26*t*t*Math.abs(u-.5)+19*k*t,
        z+(length<300?37:55)*sin(t*PI*.69)+14*t+8*sin(u*PI),tint(color,deep,.25*u)]
    })
  }
  function sailorTop(f) {
    const surface=bodice(f,milk)
    for(const k of sides) fabric(f,1,14,false,(u,t)=>
      surface(k*(.61+.17*t+.07*u),.39+.43*t,2,0x90b6cb))
    band(f,deep,466,13,42,44,0,-2,5)
    band(f,gold,454,7,49,50,0,-2,6)
    marineCollar(f)
    sash(f,deep,96,76,204,86,29)
    sash(f,sea,99,79,190,49,17)
    band(f,gold,149,7,116,95,0,6,3)
    compass(f,165,-82,22)

    f.at(0,165,100,PI,()=>bow(f,red,0,0,0,83))
  }
  function fittedArm(f,k,color,r=39) {
    sleeve(f,k,color,[[-29,r,r+3,0,0,1],[-94,r-4,r-1,2,0,2],
      [-164,r-8,r-5,3,0,1],[-227,r-10,r-7,2],[-269,r-8,r-6],
      [-286,r-13,r-11],[-302,0]],r)
  }
  function sailorCuff(f,k) {
    loft(f,milk,[[31,0],[21,23,25],[0,31,34],[-61,34,36,2,k*2,2],
      [-120,39,41,1,k*4,3],[-146,40,42,0,k*5,3],[-169,32,34,0,k*5]],24,5)
    f.at(5*k,0,0,()=>{
      loft(f,deep,[[-157,34],[-163,39],[-215,32],[-217,0]])
      band(f,sea,-168,35,40,40,0,0,-5)
      band(f,milk,-175,7,40,40,0,0,-1)
      band(f,gold,-207,7,35)
      compass(f,-195,-36,10)
      for (const a of [-.65,.65]) print(f,false,0,-194,0,37,37,7,a)
    })
  }
  function boot(f) {
    shoe(f,deep,17,29)
    loft(f,deep,[[116,19,23,4],[115,26,30,4],[75,23,28,2],[53,28,42,-8]])
    band(f,sea,114,16,27,31,0,4,-1)
    band(f,gold,98,7,27,31,0,4)
    button(f,0,53,-53,9)
  }
  function make(top,arm,cuff,cut,foot,hat,color=skin,legs) {
    const suit = {
      swing, head:head(hat), body:local(top), arm:local(arm),
      fore:local((f,k)=>lower(f,k,null,cuff)),
      leg:local((f,k)=>legs ? legs(f,k,true) : thigh(f,k,null,color)),
      shin:local((f,k)=>shin(f,k,legs || (color===hose ? (g,s)=>stocking(g,s,hose,0x849ac2) : null),color,foot))
    }
    if(cut) {
      suit.skirt=local(f=>drape(f,cut,false))
      suit.lap=local(f=>lapPanel(f,cut))
    }
    return suit
  }
  const sailor=make(sailorTop,(f,k)=>fittedArm(f,k,milk),sailorCuff,tideSkirt,boot,null,hose)
  // Cornflowers and white lawn. Scallops are cut into the border itself.
  function petals(f,point,ink,centre=gold) {
    fabric(f,24,3,true,(u,t,j)=>{
      const a=tau*u,r=t*(.81+.19*cos(6*a))
      return [...point(r*sin(a),r*cos(a)).slice(0,3),j<2?centre:ink]
    })
  }
  function stripes(f,cloth,rows) {
    let start=0
    for(const [end,color,n] of rows) {
      fabric(f,80,n,true,(u,t)=>cloth(u,mix(start,end,t),0,color))
      start=end
    }
  }
  const garden={
    waist:106,depth:84,amp:15,flare:156,length:623,drop:110,color:sky,
    fold:(a,t)=>cos(12*a+.4*sin(a*3)+t),
    surface(f,cloth,lap) {
      stripes(f,cloth,[[.81,sky,18],[.825,milk,1],[.937,ocean,4],[.95,gold,1],[1,sky,2]])
      for(let i=0;i<20;i++) {
        petals(f,(x,y)=>cloth((i+.25*x)/20,.882-(lap ? .021 : .038)*y,6),milk)
        for(const k of sides) fabric(f,2,6,false,(u,t)=>
          cloth((i+k*(.23+.27*t))/20,.883+.016*sin(PI*t)*(2*u-1)-.018*t,5,ice))
      }
      fabric(f,120,2,true,(u,t)=>cloth(u,.815-t*(.032+.019*cos(tau*u*20)),4,milk))
    }
  }
  function summerTop(f) {
    const p=bodice(f,sky)
    for(const k of sides) {
      fabric(f,12,9,false,(u,t)=>p(k*1.53*u,.06+.28*t+.09*sin(u*PI)*t,4,milk))
      fabric(f,1,13,false,(u,t)=>p(k*(.51+.22*t+.057*u),.39+.44*t,3,ice))
    }
    band(f,ocean,465,15,42,45,0,-2,12)
    bow(f,ocean,0,359,-95,41)
    daisy(f,0,359,-105,16)
    for(const t of [.51,.61,.71]) button(f,...p(0,t,3).slice(0,3),6)
    sash(f,ocean,96,75,208,92,31)
    sash(f,milk,99,79,195,49,16)
    f.at(0,174,99,PI,()=>bow(f,milk,0,0,0,90))
    daisy(f,-58,174,-72,22)
  }
  function summerArm(f,k) {
    loft(f,skin,[[-58,32,34],[-117,30,32],[-189,26,28,3],[-261,25,26],[-278,23,24],[-294,0]])
    sleeve(f,k,sky,[[-37,52,54,0,0,4],[-69,51,52,0,0,4],[-95,37,40],[-102,31,33]],48)
    band(f,milk,-93,18,41,42,0,0,-5)
    band(f,ocean,-104,7,39,40,0,0,-2)
  }
  const sundress=make(summerTop,summerArm,null,garden,f=>{
    shoe(f,0x90432c,14,29)
    band(f,0x90432c,89,12,22,26,0,3)
    daisy(f,0,42,-77,13)
  },strawHat)

  // Constellations on a short piped bed jacket and relaxed trousers.
  function moon(f,x,y,z,r,slope=0) {
    fabric(f,3,18,false,(u,t)=>{
      const a=PI*t
      return [x+r*(.27-.99*sin(a)+u*.75*sin(a)**.6),y+r*cos(a),z-4*sin(a)+slope*cos(a),gold]
    })
  }
  function nightTop(f) {
    const p=bodice(f,dusk,10,116,true)
    loft(f,dusk,[[140,130,104,-1],[94,142,110,3],[48,150,113,6],[20,155,116,6]])
    band(f,lilac,39,20,157,119,0,6)
    band(f,gold,41,6,157,119,0,6)
    for(const k of sides) {
      fabric(f,16,8,false,(u,t)=>p(k*(.03+u*2.12),.05+t*(.26+.16*sin(PI*u)),5,lilac))
      fabric(f,16,1,false,(u,t)=>p(k*(.03+u*2.12),.30+.16*sin(PI*u)+t*.019,7,milk))
      for(let j=0;j<3;j++) for(let i=0;i<5;i++) {
        const a=k*(.35+.59*i+.16*(j%2))
        motif(f,(x,y)=>p(a+x*.13,.51+j*.18-.037*y,4).slice(0,3),false)
      }
    }
    fabric(f,1,24,false,(u,t)=>p((u-.5)*.09,t,4,lilac))
    for(const t of [.47,.61,.75,.89]) bead(f,milk,...p(0,t,6).slice(0,3),7,7,4)
    moon(f,0,352,-100,24,6)
    band(f,lilac,465,14,43,46,0,-2,11)
  }
  function nightArm(f,k) {
    fittedArm(f,k,dusk,46)
    for(let j=0;j<4;j++) print(f,false,0,-40-j*56,2,46-j*3,48-j*3,12,k*(j%2 ? .83 : .1))
  }
  function nightCuff(f,k) {
    loft(f,dusk,[[38,0],[22,34],[0,40,42],[-85,44,47,0,3*k,3],[-164,47,50,0,6*k,4],[-194,34,37,0,6*k],[-210,0]])
    band(f,lilac,-186,33,41,44,k*6,0,-10)
    band(f,gold,-192,7,41,44,k*6,0,-3)
    for(const a of [-1,0,1,2,3]) print(f,false,k*5,-136,0,47,50,12,a)
  }
  function trousers(f,k,top) {
    const rows=top ? [[51,0],[41,65,74],[12,75,82],[-71,74,82],[-190,66,71,0,-4*k],
      [-306,56,62,0,-8*k],[-362,55,59,0,-10*k],[-395,42,43,0,-10*k],[-416,0]]
      : [[47,0],[24,47,51,0,-10*k],[0,55,59,0,-10*k],[-106,58,63,5,-6*k],
        [-211,55,59,6],[-316,54,58,3,-7*k],[-357,51,54,0,-10*k],[-360,0]]
    loft(f,dusk,rows,28)
    if(!top) {
      band(f,lilac,-327,31,56,59,-9*k,2,-2)
      band(f,gold,-322,7,57,60,-8*k,2)
      loft(f,lilac,[[-351,23,27,0,-10*k],[-399,24,28,0,-10*k]])
    }
    for(let i=0;i<4;i++) for(let j=0;j<5;j++) {
      motif(f,(x,y)=>{
        const r=11+3*(j%2), height=-66-73*i+y*r
        const n=rows.findIndex(q=>q[0]<height)
        const a=rows[n-1], b=rows[n], t=(height-a[0])/(b[0]-a[0])
        const [w,depth,z,cx]=[1,2,3,4].map(m=>mix(a[m]||0,b[m]||0,t))
        const angle=tau*j/5+.58*i+x*r/w
        return [cx+(w+1.5)*sin(angle),height,z-(depth+1.5)*cos(angle)]
      },false)
    }
  }
  const pajamas=make(nightTop,nightArm,nightCuff,null,f=>{
    shoe(f,lilac,2,37)
    bead(f,dusk,0,37,-81,38,25,50)
    moon(f,0,40,-131,15)
    band(f,milk,78,23,32,38,0,1,3)
  },null,skin,trousers)
  // Regatta. A zip-neck sun shirt over a colour-blocked wrap.
  function beachTop(f) {
    const p=bodice(f,milk,9,111,true)
    for(const k of sides) {
      for(const [a,b,col] of [[0,.72,deep],[.72,.83,milk],[.83,1,jade]]) {
        fabric(f,24,5,false,(u,t)=>{
          const v=mix(a,b,t),angle=PI*u
          return p(k*angle,.05+.19*Math.exp(-8*u)+v*(.31-.22*sin(PI*u)),5,col)
        })
      }
      fabric(f,6,14,false,(u,t)=>p(k*(1.16+.84*u-.21*t),.28+.72*t,3,jade))
    }
    band(f,deep,478,24,42,46,0,-2,6)
    band(f,coral,479,7,43,47,0,-2,2)
    fabric(f,1,18,false,(u,t)=>p(.066*(u-.5),t*.56,8,deep))
    compass(f,318,-111,16)
    sash(f,deep,130,111,185,80,20)
    band(f,coral,151,12,139,122,0,4,6)
    bow(f,coral,-88,132,-93,43)
  }
  function guardArm(f,k) {
    fittedArm(f,k,jade,43)
    band(f,milk,-78,13,44,47,0,1,-1)
    band(f,deep,-99,29,42,45,0,2,-2)
    band(f,coral,-134,8,39,42,0,3)
  }
  function guardCuff(f,k) {
    loft(f,jade,[[35,0],[25,26],[0,36,38],[-59,38,40,0,k*2],
      [-144,31,34,0,5*k],[-204,25,28,0,k*6],[-215,0]])
    band(f,deep,-176,44,32,35,k*6,0,-6)
    band(f,milk,-187,9,32,35,k*6,0,-2)
  }
  const wrap={
    waist:124,depth:91,color:deep,amp:7,flare:91,length:555,drop:54,
    surface(f,cloth) {
      stripes(f,cloth,[[.82,deep,17],[.89,jade,2],[.91,milk,1],[1,deep,2]])
      // Curving overlap with a continuous contrasting binding.
      for(const [a,b,col] of [[0,.94,navy],[.94,.97,milk],[.97,1,coral]]) {
        fabric(f,26,24,false,(u,t)=>{
          const v=mix(a,b,u)
          return cloth(.23-v*(.35-.19*t*t),t*(1-.14*v*v),4+v*3,col)
        })
      }
      for(let i=0;i<3;i++) motif(f,(x,y)=>cloth(.113+i*.033+.012*x,.8+.03*i-.031*y,11).slice(0,3),false)
    }
  }
  const swimsuit=make(beachTop,guardArm,guardCuff,wrap,f=>{
    shoe(f,deep,2,31)
    band(f,jade,75,17,26,31,0,2,2)
    band(f,coral,77,7,27,32,0,2)
  })

  // Evening festival. Indigo cotton, climbing vines, a coral butterfly obi.
  const blossoms=[0x6589ff,0xeb5789,0x7b5bdb,0x31b6cf]
  function festivalTop(f) {
    const p=bodice(f,indigo,8,112)
    for(const k of [1,-1]) {
      for(const [a,b,col] of [[-.23,-.14,milk],[-.14,.14,jade],[.14,.21,ice]]) {
        fabric(f,3,24,false,(u,t)=>p(k*(1.15-t*1.95+mix(a,b,u)),.015+.67*t,9-4*k,col))
      }
      for(let j=0;j<3;j++) {
        motif(f,(x,y)=>p(k*(1.07+.26*j+.19*x),.37+.1*j-.054*y,4).slice(0,3),true,blossoms[j])
      }
    }
    band(f,ice,466,19,43,45,0,-2,14)
    loft(f,coral,[[257,116,92],[250,128,104],[217,126,102],[154,132,106],[113,143,113],[104,142,113]])
    band(f,gold,249,9,129,105)
    band(f,gold,123,9,143,114)
    band(f,indigo,199,26,133,108,0,0,2)
    band(f,gold,190,9,136,111)
    for(let j=0;j<24;j++) print(f,false,0,185,0,135,110,8,j*tau/24)
    daisy(f,0,185,-115,20)
    f.at(0,204,145,PI,()=>{
      bow(f,coral,0,0,0,136)
      band(f,gold,29,58,30,43)
      daisy(f,0,0,-44,23)
    })
  }
  function festivalArm(f,k) {
    sleeve(f,k,indigo,[[-65,47,58,11],[-149,53,76,23,k*4],
      [-232,55,88,34,k*7],[-269,56,91,35,k*8],[-290,48,75,30,k*8],[-313,0]],45)
    print(f,true,k*5,-147,23,53,76,25,.58*k,blossoms[1])
    print(f,true,k*7,-215,32,55,88,20,.09*k,blossoms[3])
    print(f,true,k*7,-201,32,55,88,33,2.64*k,blossoms[2])
  }
  function festivalCuff(f,k) {
    loft(f,indigo,[[51,0,0,22,k*7],[35,50,76,30,k*7],[0,57,92,35,k*8],
      [-81,63,111,51,k*10],[-168,68,133,71,k*11],[-202,69,135,73,k*11],
      [-207,68,134,73,k*11,0,jade],[-202,60,126,73,k*11,0,jade],[-186,0,0,0,k*6]],32)
    band(f,ice,-183,9,70,135,k*11,72)
    for(let i=0;i<6;i++) {
      const j=i%2
      print(f,true,k*10,-65-71*j,48+15*j,63+5*j,109+18*j,23+(i%3)*4,k*(i+.23),blossoms[i%4])
    }
  }
  const robe={
    kimono:true,waist:128,depth:99,length:877,drop:289,flare:37,amp:6,color:indigo,
    surface(f,cloth,lap) {
      stripes(f,cloth,[[.958,indigo,28],[.967,ice,1],[1,jade,2]])
      fabric(f,2,26,false,(u,t)=>cloth(.112-.062*t+.009*u,t,4,jade))
      for(let j=0;j<5;j++) {
        const vine=t=>.2*j+.055*sin(6*t+j*2)
        const start=.17+.11*(j%3)
        fabric(f,1,32,false,(u,t)=>{
          const v=mix(start,.94,t)
          return cloth(vine(v)+.005*u,v,4,0x419293)
        })
        for(let i=0;i<5;i++) {
          const t=mix(start,.887,i/4),k=i%2?1:-1
          const u=vine(t)+k*.026,w=.029+.009*cos(i*4+j)
          motif(f,(x,y)=>cloth(u+x*w,t-y*w*(lap && t>.73 ? .65 : 1.27),7).slice(0,3),true,blossoms[(i+j)%4])
          fabric(f,3,8,false,(s,v)=>{
            const r=.017*(2*s-1)*sin(PI*v)
            return cloth(vine(t)-k*(.057*v+r),t+.045*v-r,6,tint(jade,0x83ddaa,s))
          })
        }
      }
    }
  }
  function geta(f) {
    loft(f,milk,[[77,20,24],[64,25,32,-4],[51,32,68,-31],[40,33,82,-44],[32,32,81,-44],[31,0]])
    loft(f,0x823d29,[[35,0],[35,39,90,-44],[21,39,90,-44],[21,0]],24)
    for(const k of sides) {
      f.box(58,21,15,sole,0,11,-40+k*44)
      bead(f,coral,16*k,52,-69,8,8,43,-.18,-k*.42)
    }
  }
  function pin(f,ribbon=coral) {
    bead(f,0xdec1ae,0,146,91,121,124,71,0,0,0,22)
    bead(f,0xe4ccbb,0,140,158,83,74,63,0,0,0,20)
    for(let j=0;j<12;j++) {
      const a=tau*j/12
      fabric(f,5,12,false,(u,t)=>{
        const b=a+.6*(u-.5)+.57*t, r=sin(PI*t)
        return [(84+4*sin(PI*u))*r*sin(b),140+77*r*cos(b),
          158-66*cos(PI*t),tint(0xc59888,0xecd6c3,.3+.7*sin(PI*u))]
      })
    }
    f.at(0,135,222,PI,()=>bow(f,ribbon,0,0,0,49))
    f.at(-122,171,-42,.9,()=>{
      daisy(f,0,0,0,39)
      for(const k of sides) {
        band(f,gold,-15,58+17*k,4,4,13*k)
        bead(f,ribbon,k*13,-73-17*k,0,9,14,9)
      }
    })
  }
  const yukata=make(festivalTop,festivalArm,festivalCuff,robe,geta,pin)
  yukata.swing=[]
  yukata.head=head(pin,true)

  Object.assign(kit,{make,pin})
  Object.assign(window.DollHer.dresses, { sailor, sundress, pajamas, swimsuit, yukata })
})()
