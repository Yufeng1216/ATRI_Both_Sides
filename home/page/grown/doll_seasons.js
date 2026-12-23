/* global THREE */
'use strict'

window.DollSeasons = (() => {
  const {kit, dresses, skin} = window.DollHer
  const {sides,tau,mix,tint,fabric,loft,band,bead,bow,button,head,milk,gold,
    bodice,sash,sleeve,shoe,make,pin} = kit
  const {sin,cos,PI,abs} = Math
  const rose=0xea859c, pink=0xffbdc9, cream=0xfff1d6, leaf=0x388977, wine=0x982f49
  const blue=0x1666ab, ink=0x15325c, foam=0x5bcdd7, poppy=0xe24642
  const camel=0xd78b4b, bark=0x502533, russet=0xad3825, honey=0xffba52
  const wool=0x255775, night=0x1b2946, frost=0x9edcea, fur=0xffedd2

  // Polar appliques can sit on the lap, a button or a hat band.
  function badge(f,kind,point,col) {
    const n=kind==='ice'?24:kind==='leaf'?20:30
    fabric(f,n,2,true,(u,t,j)=>{
      const a=tau*u, i=Math.round(n*u)
      const r=t*(kind==='ice'?[1,.26,.42,.26][i%4]:
        kind==='leaf'?[1,.53,.8,.42,.96,.45,.61,.23,.17,.12,.59,.12,.17,.23,.61,.45,.96,.42,.8,.53][i]:
        [.76,1,.85,.46,.85,1][i%6])
      return [...point(r*sin(a),r*cos(a)).slice(0,3),j?col:gold]
    })
  }
  function blossom(f,x,y,z,r) {
    for(const k of sides) bead(f,leaf,x+18*k,y+11,z+4,9,21,5,0,0,-k*.89,8)
    badge(f,'flower',(a,b)=>[x+r*a,y+r*b,z-4],pink)
    bead(f,gold,x,y,z-5,6,6,4)
  }
  function rows(f,p,spec,edge=t=>t) {
    let start=0
    for(const [end,col,n=1] of spec) {
      fabric(f,80,n,true,(u,t)=>p(u,edge(mix(start,end,t),u),0,col))
      start=end
    }
  }
  function belt(f,col,w,d,trim) {
    sash(f,col,w,d,207,83,29)
    band(f,trim,195,8,w+3,d+4,0,5,1)
    band(f,trim,148,8,w+19,d+18,0,6,5)
  }
  // Long set-in sleeves share an overlapping elbow and turned cuff.
  function arms(col,trim,edge,r,fluffy=false) {
    return [
      (f,k)=>sleeve(f,k,col,[[-52,r,r+3,1,0,2],[-143,r-6,r-3,2],
        [-232,r-9,r-6,1],[-269,r-7,r-4],[-288,r-12,r-10],[-304,0]],r),
      (f,k)=>{
        const x=6*k, w=r+(fluffy?6:-3)
        loft(f,col,[[35,0],[21,r-11],[0,r-6,r-3],[-73,r-4,r,1,3*k],
          [-155,r-3,r+1,0,x,3],[-192,r-9,r-7,0,x],[-209,0]])
        loft(f,trim,[[-150,r-5,r,0,x],[-157,w+4,w+6,0,x],[-180,w+3,w+5,0,x],
          [-206,w-3,w,0,x],[-207,19,22,0,x]])
        band(f,edge,-164,9,w+5,w+7,x)
        if(!fluffy) button(f,x,-185,-w-4,8)
      }
    ]
  }
  function boots(hide,trim,winter) {
    return f=>{
      shoe(f,hide,16,31)
      loft(f,hide,[[197,29,35,11],[190,36,40,11],[147,29,34,7],
        [101,25,29,4],[72,26,33,0],[51,29,44,-9]])
      if(winter) loft(f,fur,[[215,33,38,11],[207,45,50,11],[176,45,49,9],[165,33,39,8]])
      band(f,trim,174,12,36,42,0,9,-2)
      band(f,trim,91,13,28,34,0,2)
      for(const y of [115,141]) button(f,0,y,-28,7)
    }
  }

  // Cherry boughs. The little mantle opens in a pair of rounded petals.
  function springTop(f) {
    bodice(f,cream,4,97)
    belt(f,leaf,104,84,gold)
    for(const k of sides) {
      for(const [a,b,col,n] of [[0,.84,pink,12],[.84,.89,cream,1],[.89,1,rose,2]]) {
        fabric(f,36,n,false,(u,t)=>{
          const v=mix(a,b,t), angle=mix(.42*v*v,PI,u)
          const r=sin(v*1.42)
          return [k*(44+151*r)*sin(angle),466-164*v**1.7-12*r+9*cos(7*angle)*v*v,
            -(48+79*r)*cos(angle),col]
        })
      }
    }
    band(f,rose,470,19,44,47,0,-2,12)
    bow(f,leaf,0,402,-111,51)
    blossom(f,0,405,-126,24)
    for(const y of [281,245]) button(f,0,y,y===281?-104:-88,7)
    bow(f,rose,-66,166,-77,39)
  }
  const garden={
    waist:112,depth:89,length:657,drop:130,flare:157,amp:14,color:cream,
    fold:(a,t)=>cos(16*a+.5*t),
    surface(f,p){
      rows(f,p,[[.76,cream,18],[.775,rose],[.79,gold],[.915,pink,4],
        [.931,rose],[.946,leaf],[.982,cream],[1,rose]],(t,u)=>t+.024*sin(8*tau*u)*sin(PI*t))
      for(let i=0;i<16;i++) {
        const u=(i+.04)/16
        badge(f,'flower',(x,y)=>p(u+.014*x,.852-.043*y,5),i%2?milk:wine)
        if(i%2===0) for(const k of sides)
          badge(f,'flower',(x,y)=>p(u+.016*k+.011*x,.64+.046*k-.032*y,5),rose)
      }
    }
  }
  const spring=make(springTop,...arms(pink,rose,cream,42),garden,f=>{
    shoe(f,wine,19,29)
    band(f,wine,95,10,23,27,0,4)
    bow(f,rose,0,50,-76,22)
  },null,0xffebdc)
  spring.head=head(f=>f.at(-111,191,-73,.86,()=>{
    blossom(f,0,0,0,30)
    blossom(f,26,-24,-4,18)
  }),true)

  // Harbour pilot. A peaked cap, square collar and flying gulls.
  function cap(f) {
    loft(f,milk,[[339,0],[335,80,85],[321,129,134],[298,156,159],
      [277,153,159],[257,130,141],[252,115,120]],40)
    band(f,ink,266,30,138,146)
    band(f,gold,247,7,139,147)
    fabric(f,36,5,false,(u,t)=>{
      const a=(u-.5)*2.95, r=139+64*t*cos(a)
      return [r*sin(a),238-14*t*cos(a),-(r+7)*cos(a),t>.81?blue:ink]
    })
    bead(f,gold,0,265,-150,23,23,7)
    bead(f,ink,0,265,-155,18,18,6)
    badge(f,'ice',(x,y)=>[15*x,265+15*y,-162],milk)
  }
  function summerTop(f) {
    const p=bodice(f,milk,6,99)
    for(const k of sides) {
      for(const [a,b,col] of [[0,.68,blue],[.68,.76,milk],[.76,.9,blue],[.9,1,ink]])
        fabric(f,32,3,false,(u,t)=>{
          const v=mix(a,b,t)
          return p(k*PI*u,.023+.25*Math.exp(-9*u)+v*(.29-.16*sin(u*PI)),5,col)
        })
      fabric(f,5,12,false,(u,t)=>p(k*(.045+.24*t+.18*u),.52+.27*t+.035*u,9,poppy))
    }
    band(f,blue,467,15,42,45,0,-2,8)
    button(f,0,301,-122,16)
    belt(f,ink,106,87,foam)
    for(const k of sides) for(const y of [181,154]) button(f,49*k,y,y===181?-77:-85,9)
  }
  const waves={
    waist:114,depth:92,length:562,drop:53,flare:135,amp:9,color:blue,
    surface(f,p) {
      rows(f,p,[[.68,blue,16],[.705,milk],[.81,foam,4],[.836,milk],[.94,ink,3],
        [.956,gold],[.972,milk],[1,ink]],(t,u)=>t+.075*sin(tau*4*u+4*t)*sin(PI*t))
      for(let i=0;i<12;i++) for(const k of sides)
        fabric(f,8,1,false,(u,t)=>p(i/12+.022*k*u,.51+.066*sin(i*4)-.045*sin(2.45*u)+.022*t*(1-u),4,milk))
    }
  }
  const summer=make(summerTop,(f,k)=>{
    sleeve(f,k,milk,[[-42,49,51,0,0,3],[-88,47,48],[-112,36,39],[-116,30],
      [-145,31,34,1,0,0,skin],[-218,26,29,0,0,0,skin],[-268,25,26,0,0,0,skin],[-291,0]],45)
    band(f,ink,-92,25,48,50,0,0,-6)
    band(f,foam,-99,8,48,50,0,0,-2)
  },null,waves,f=>{
    shoe(f,milk,7,30)
    band(f,blue,77,14,26,31,0,2,1)
    for(let i=0;i<3;i++) bead(f,ink,0,63-6*i,-40-15*i,19,4,5)
  },cap)

  // Copper beech. A storm flap and double row of brass buttons over tartan.
  function beret(f) {
    f.turn(0,245,0,0,0,-.14,()=>{
      loft(f,wine,[[92,0],[88,68],[69,121],[48,152],[26,163],[12,158],
        [0,132],[-14,130],[-14,104]],40)
      band(f,bark,2,15,134,136)
      bead(f,bark,0,93,0,11,12,11)
      f.at(-85,25,-137,.56,()=>badge(f,'leaf',(x,y)=>[35*x,36*y,-8],honey))
    })
  }
  function scarf(f,col,trim,wide) {
    const r=wide?88:71
    loft(f,col,[[488,36,39],[487,r-17,r-19],[474,r,r-6],[453,r-6,r-10],
      [438,r+9,r],[412,r+6,r+1],[399,r-16,r-12]])
    band(f,trim,441,9,r+9,r+2)
    bead(f,col,43,417,-r,42,37,38,0,0,-.48)
    const end=wide?211:294
    bead(f,trim,53,end,wide?-72:-96,wide?34:29,8,19,0,.42,.15)
    for(const [a,b,c,n] of [[0,.78,col,12],[.78,.83,trim,1],[.83,.9,col,1],[.9,1,trim,2]]) {
      fabric(f,16,n,true,(u,t)=>{
        const v=mix(a,b,t), q=sin(tau*u), h=cos(tau*u)
        const depth=wide ? 85+15*sin(PI*v)-13*v*v : 70+26*v
        return [41+24*sin(2.6*v)+q*(wide?34:29),mix(415,end,v)+6*q*v,
          -depth+14*q-19*h,c]
      })
    }
  }
  function trench(f) {
    const p=bodice(f,camel,9,104)
    for(const k of sides) {
      fabric(f,18,9,false,(u,t)=>p(k*(.14+1.89*u),.13+t*(.39-.16*u),6,0xf1b86a))
      fabric(f,18,1,false,(u,t)=>p(k*(.14+1.89*u),.51-.16*u+.022*t,8,bark))
      for(const t of [.55,.64,.72]) button(f,...p(.32*k,t,4).slice(0,3),9)
    }
    belt(f,bark,111,89,honey)
    bead(f,gold,0,169,-97,24,18,5)
    bead(f,bark,0,169,-101,15,10,4)
    scarf(f,wine,cream,false)
    badge(f,'leaf',(x,y)=>[43+26*x,417+28*y,-111+10*(x*x+y*y)],honey)
  }
  const tartan={
    waist:118,depth:95,length:631,drop:104,flare:128,amp:9,color:wine,
    surface(f,p) {
      rows(f,p,[[.31,camel,9],[.327,bark],[.35,camel],[.369,honey],[.39,bark],
        [.967,russet,16],[.98,honey],[1,bark]])
      // Warp and weft follow the same pleats, including over the knees.
      for(let i=0;i<16;i++) {
        for(const [a,b,c] of [[0,.018,bark],[.026,.032,honey]]) {
          fabric(f,1,18,false,(u,t)=>p(i/16+mix(a,b,u),mix(.39,.966,t),3,c))
        }
      }
      for(let i=0;i<4;i++) {
        const y=.402+i*.142
        for(const [a,b,c] of [[0,.048,bark],[.072,.086,honey]])
          fabric(f,80,1,true,(u,t)=>p(u,y+mix(a,b,t),5,c))
      }
      for(const k of sides) {
        fabric(f,6,2,false,(u,t)=>p(k*(.074+.116*u),.11+.06*u+.056*t,5,bark))
        badge(f,'leaf',(x,y)=>p(k*.12+.024*x,.242-.043*y,6),wine)
      }
    }
  }
  const autumn=make(trench,...arms(camel,bark,honey,45),tartan,boots(bark,russet,false),beret,0x392436)

  // First snow. Pinned hair leaves room for the two turns of the muffler.
  function winterTop(f) {
    const p=bodice(f,wool,13,111)
    for(const k of sides) {
      fabric(f,24,8,false,(u,t)=>p(k*PI*u,.096+t*(.35-.16*sin(PI*u)),9,fur))
      fabric(f,24,2,false,(u,t)=>p(k*PI*u,.437-.16*sin(PI*u)+t*.034,11,frost))
    }
    fabric(f,4,16,false,(u,t)=>p((u-.5)*.14,.42+t*.58,4,night))
    for(const t of [.51,.62,.73]) {
      const [x,y,z]=p(0,t,8)
      bead(f,night,x,y,z,39,10,5)
      bead(f,gold,x,y,z-6,23,7,6,0,0,.13)
    }
    belt(f,night,118,95,frost)
    bead(f,wool,0,166,-106,29,29,8)
    badge(f,'ice',(x,y)=>[26*x,166+26*y,-116],milk)
    scarf(f,wine,pink,true)
    badge(f,'ice',(x,y)=>[43+27*x,417+27*y,-128+10*(x*x+y*y)],milk)
  }
  const snow={
    waist:125,depth:101,length:746,drop:189,flare:122,amp:7,color:night,
    surface(f,p) {
      rows(f,p,[[.69,wool,18],[.706,frost],[.815,wool,4],[.831,frost],
        [.891,fur,3],[.96,night,3],[.974,frost],[1,night]])
      fabric(f,4,24,false,(u,t)=>p((u-.5)*(.025+.018*(1-t)),.831*t,4,night))
      for(let i=0;i<16;i++) {
        badge(f,'ice',(x,y)=>p((i+.5)/16+.019*x,.76-.042*y,5),milk)
      }
      for(const k of sides) {
        fabric(f,8,5,false,(u,t)=>p(k*(.074+.107*u),.153+.069*u+.055*t,6,fur))
        badge(f,'ice',(x,y)=>p(.127*k+.022*x,.311-.043*y,6),frost)
      }
    }
  }
  const winter=make(winterTop,...arms(wool,fur,frost,48,true),snow,
    boots(night,wool,true),null,night)
  winter.head=head(f=>{
    pin(f,wine)
    badge(f,'ice',(x,y)=>[30*x,135+30*y,238],milk)
  },true)
  winter.swing=[]

  const seasons={spring,summer,autumn,winter}
  Object.assign(dresses,seasons)
  return seasons
})()
