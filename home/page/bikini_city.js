// Downtown Bikini Bottom, on the far side of its planet: along the main street the picture house, the grocer, the ice
// cream boat, the town hall on its square, the boating school; towers of tins and pipes behind; the fun fair at one end.
// PLAN: name → [[a, b, turned, size], ...], counted from the point furthest from the pineapple, a along the street;
// turned: which way its front (+z) looks. DRAW: name → { r, solid, draw (f, i) }. sponge_far.js puts it all down.
/* global THREE, Shapes, Crafts, Boatcar, Spots */
'use strict'
window.BikiniCity = (() => {
  const { PI } = Math
  const road = (a) => { const u = a / 23.6; return 1.75 - 1.27 * u + Math.sin(a * 0.4) * 1.5 * Math.max(0, 1 - u * u) } // its middle, as in ground.js
  const PLAN = { ...Spots.city } // the buildings; the small things of the street follow below
  // what was on this side before and now has its place in town (sponge_far.js draws it)
  const OLD = Spots.fair
  const DRAW = {}
  const { sin, cos } = Math, H = PI / 2, both = [-1, 1], seq = n => Array.from({ length: n }, (_, i) => i)
  const iron = 0x35405a, gold = 0xffbd49, milk = 0xffefd2, red = 0xdc4842, plum = 0x894465, teal = 0x34858a, sea = 0x87dedd, oak = 0xb46a40, pink = 0xff829b
  const brass = [0x99502f, gold], steel = [iron, 0x91b7ba], pane = [0x325576, sea], berry = [0x852b4b, red]
  function make (r, solid, fn) { return { r, solid, draw (f, i = 0, copy) { fn(f, copy ?? i) } } }
  function orb (f, c, x, y, z, a, b = a, d = a, roll = 0, n = 8) { f.add(new THREE.SphereGeometry(1, n, n / 2 + 1), c, x, y, z, 0, 0, roll, { scale: [a, b, d] }) }
  function drum (f, c, x, y, z, r, h, t = r, n = 14, rx = 0) { f.add(new THREE.CylinderGeometry(t, r, h, n), c, x, y, z, rx) }
  function board (f, t, x, y, z, w, h, bg, fg = '#fff2be', c = gold) { f.soft(w + .14, h + .14, .18, .085, c, x, y, z - .12).sign({ t, at: [x, y, z], w, h, bg, fg, dots: 125 }) }
  function port (f, x, y, z, r, c = brass) {
    drum(f, c, x, y, z, r, .19, r, 16, H); drum(f, pane, x, y, z + .103, r * .76, .022, r * .76, 16, H)
    orb(f, milk, x - .25*r, y + .26*r, z + .12, .11*r, .24*r, .012, -.6, 6)
  }
  function door (f, x, z, c = oak) {
    f.soft(1.14, 2.12, .36, .17, iron, x, 1.04, z - .17).soft(.96, 2, .13, .06, c, x, 1, z)
    port(f, x, 1.45, z + .09, .29); orb(f, gold, x + .34, .92, z + .1, .075)
  }
  function stool (f, x, z) {
    f.lathe([[.26,0],[.23,.06],[.055,.13],[.055,.56],[.2,.63]], steel, x, 0, z).rod(.255,.24,.12,berry,x,.68,z).ring(.15,.024,gold,x,.2,z,H).rod(.016,.016,.3,gold,x,.2,z,0,0,H)
  }
  // Art deco picture palace with twin adventure bills.
  DRAW.cinema = make(3.25, 5, f => {
    f.soft(5,3.94,3,.38,[plum,0xf79263],0,1.94,-.36)
    for (const k of both) {
      f.soft(.44,4.32,.52,.21,brass,2.21*k,2.13,.98).box(.71,1.47,.26,iron,1.84*k,1.28,1.11)
      door(f,.98*k,1.16,teal)
      f.at(1.84*k,1.28,1.37, () => {
        f.box(.78,1.45,.16,gold,0,0,-.09).box(.7,1.37,.04,k>0?teal:plum,0,0,0)
        f.plate(k>0?[[-.28,.53],[.03,.49],[.28,.61],[.02,.18]]:[[0,.57],[-.24,.4],[.25,.32]],.024,k>0?sea:red,0,0,.123).star(.285,gold,0,.26,.06)
        f.plate([[-.28,-.54],[-.08,.18],[.26,-.24],[.08,-.16],[.23,-.54]],.04,k>0?red:sea,0,0,.12)
        orb(f,milk,0,.23,.15,.17,.2,.05)
        f.box(.36,.09,.045,iron,0,.25,.2,0,0,k*.2)
        for (const s of both) orb(f,milk,s*.082,.25+s*k*.016,.229,.035)
        f.tube([[-.076,.159,.19],[0,.11,.195],[.067,.163,.19]],.014,iron).star(.073,gold,0,-.081,.17)
        for (const s of both) f.rod(.042,.044,.23,iron,s*.099,-.428,.16,0,0,s*.26)
      })
    }
    f.soft(.86,2.33,.91,.21,berry,0,1.15,1.42).box(.69,.93,.06,pane,0,1.52,1.87).box(.98,.1,.68,gold,0,1.04,1.64).ring(.13,.028,gold,0,1.46,1.91).star(.203,gold,0,.55,1.91)
    for (const k of [-2,-1,0,1,2]) {
      const h = 1.38 - Math.abs(k)*.32
      f.soft(.73,h,.64,.24,k%2?gold:berry,k*.67,3.85+h/2,.66)
    }
    for (const k of both) for (const j of seq(3)) f.at(2.46*k,2.12,j*.79-1.21,k*H,()=>port(f,0,0,0,.29))
    f.star(.52,gold,0,4.53,1.06).soft(5.3,1.02,1.3,.49,berry,0,2.84,1.33)
    board(f,'REEF CINEMA',0,2.86,2,4.04,.54,'#fff1bd','#a71b39')
    for (const k of both) for (const j of seq(19)) f.as('glow',()=>orb(f,j%2?milk:gold,(j-9)*.238,2.84+k*.42,1.83,.07))
  })
  // Banana split schooner and her peanut skipper.
  DRAW.goober = make(2.91, 3, f => {
    f.at(0,0,-.35,0,[2.7,1,1.39],()=> { f.lathe([[.63,0],[.89,.45],[1,.95],[0,.95]],berry,0,0,0).lathe([[.922,.54],[.961,.71]],milk,0,0,0).rod(1,.99,.1,teal,0,.98,0) })
    f.soft(3.9,2.04,.65,.32,pane,0,1.89,-.95).soft(3.9,.13,.72,.065,brass,0,1.08,.93)
    for (const k of both) {
      stool(f,.85*k,1.53)
      f.rod(.083,.09,1.8,brass,1.83*k,1.84,.46)
      port(f,1.58*k,.46,.643,.21)
      for (const j of seq(2)) f.at(k*(.43+j*.54),1.145,1,()=>{
        f.lathe([[.112,0],[.03,.035],[.03,.13],[.16,.26],[.16,.31]],sea,0,0,0)
        orb(f,j?pink:milk,0,.31,0,.14)
        orb(f,red,0,.45,0,.05)
      })
    }
    for (const j of seq(11)) {
      const x = (j-5)*.436, c = j%2?milk:0xf56676
      f.plate([[-1.6,2.81],[-.55,3.25],[.48,2.76],[1.36,2.6],[1.36,2.48],[.42,2.64],[-.55,3.12]],.428,c,x,0,0,0,-H,0,.004)
      orb(f,c,x,2.51,1.35,.217,.19,.084)
    }
    for (const k of both) f.box(.1,.5,.87,oak,k*1.52,2.84,.82)
    for (const j of seq(7)) {
      const x=(j-3)*.39
      f.lathe([[.119,0],[.119,.29],[.053,.35],[.053,.47],[0,.47]],j%2?pink:gold,x,1.62,-.54)
    }
    f.box(3,.095,.34,oak,0,1.58,-.51)
    board(f,'GOOFY GOOBER',0,2.91,1.39,3.54,.56,'#b42964')
    f.lathe([[0,3.1],[.32,3.13],[.48,3.46],[.33,3.85],[.43,4.16],[.32,4.47],[0,4.56]],brass,0,0,-.36)
    for (const k of both) {
      orb(f,milk,k*.153,4.15,.018,.15,.21,.08)
      orb(f,iron,k*.14,4.13,.087,.064,.105,.04)
      f.tube([[k*.38,3.58,-.36],[k*.72,3.6,-.33],[k*.88,3.98,-.25]],.052,oak)
      orb(f,milk,k*.88,4,-.25,.12)
    }
    f.tube([[-.19,3.89,-.049],[0,3.79,.005],[.19,3.89,-.049]],.033,iron).rod(.47,.35,.31,milk,0,4.72,-.36).rod(.37,.38,.14,iron,0,4.53,-.36).star(.108,gold,0,4.71,.059)
  })
  // Crooked drums, torn sardine wrappers and the penthouse neon.
  function stack (f, i, hotel) {
    for (const j of seq(hotel?3:5)) {
      const x = .14*sin(i+2*j), y = j*2.12, r = 1.13+.08*cos(j+i)
      f.at(x,y,0,()=>{
        drum(f, [steel,brass,[teal,sea],[plum,pink]][(j+i)%4],0,1.06,0,r,2.12,r,28)
        for (const h of [.09,2.03]) drum(f,steel,0,h,0,r+.08,.17,r+.08,28)
        for (const a of seq(6)) if (j || a) f.at(0,0,0,a*PI/3,()=>port(f,0,1.18,r,.335))
        for (const a of seq(14)) orb(f,gold,r*sin(a*.449),1.82,r*cos(a*.449),.045,.045,.045,0,6)
        if (!j) door(f,0,r+.052,red)
        if (!hotel && j) {
          const label=new THREE.CylinderGeometry(r+.025,r+.025,.54,40,1,true,.46,5.25), p=label.attributes.position
          for (const k of seq(41)) p.setY(k+41,-.24+.13*sin(k*8+j)+.05*cos(k))
          f.add(label,j%2?milk:red,0,.53,0)
        }
      })
    }
    if (hotel) {
      f.dome(.58,brass,0,6.35,0).box(.18,4,.66,iron,.92,4.18,1.01)
      board(f,'H\nO\nT\nE\nL',.92,4.18,1.43,.66,4,'#b72d48')
    }
  }
  DRAW.hotel = make(1.95, 7, f => stack(f,1,true))
  // Canned apartments.
  DRAW.tins = make(1.55, 11, (f,i) => stack(f,i,false))
  // Sideways cooperage with a twin sliding entrance.
  DRAW.mart = make(3.13, 4, f => {
    f.lathe([[0,-2.46],[1.32,-2.46],[1.58,-1.49],[1.72,0],[1.58,1.49],[1.32,2.46],[0,2.46]],brass,0,1.69,-.055,0,0,H)
    for (const k of both) {
      for (const j of [1.5,2.32]) f.ring(j>2?1.38:1.59,.079,steel,j*k,1.69,-.055,0,H)
      f.box(.9,2.2,.44,iron,k*.46,1.09,1.31).box(.8,2,.16,pane,k*.46,1.04,1.58).box(.06,.48,.09,milk,.14*k,1,1.69).box(.9,.55,.62,oak,k*1.56,.275,1.39)
      for (const h of [.08,.48]) f.box(.94,.09,.67,brass,k*1.56,h,1.39)
    }
    for (const k of both) f.at(k*2.46,1.69,-.055,k*H,()=>{
      f.ring(1.14,.058,oak,0,0,0)
      port(f,0,0,0,.46)
      for (const a of seq(10)) orb(f,iron,.98*sin(a*.628),.98*cos(a*.628),0,.052)
    })
    for (const j of seq(7)) orb(f,j%2?teal:0x82bc48,-1.93+.11*j,.72,1.53,.084,.3+.13*sin(j),.068,.18*(3-j))
    for (const j of seq(3)) for (const l of seq(4-j)) {
      const x=1.23+.22*l+.11*j, y=.67+j*.24
      drum(f,j%2?teal:red,x,y,1.56,.1,.24)
      drum(f,milk,x,y+.085,1.56,.106,.048)
    }
    f.box(1.95,.19,.54,iron,0,2.19,1.42).box(.059,2.1,.1,iron,0,1.05,1.639)
    f.at(2.33,0,1.38,0,.78,()=>{
      for (const k of both) for (const l of both) drum(f,iron,k*.25,.1,l*.34,.1,.09,.1,10,H)
      for (const k of both) {
        f.tube([[k*.25,.18,-.34],[k*.25,.195,.34],[k*.25,.88,.46]],.034,steel)
        for (const j of seq(6)) f.box(.033,.43,.03,steel,k*.25,.51,j*.15-.39)
      }
      for (const y of [.33,.49,.71]) for (const k of both) f.box(.53,.032,.032,steel,0,y,k*.39).box(.032,.032,.8,steel,k*.25,y,0)
      f.box(.51,.03,.82,steel,0,.315,0).box(.59,.065,.07,red,0,.88,.46)
    })
    board(f,"BARG'N-MART",0,2.64,1.65,3.65,.7,'#166858')
  })
  // Barnacle encrusted dive.
  DRAW.spitoon = make(1.94, 3, f => {
    f.at(0,0,-.36,0,[1.6,1,1],()=>f.lathe([[1.14,0],[1.14,.19],[1,.28],[.81,2.59],[1.08,3],[1.08,3.29],[.91,3.34],[.89,3],[0,3]],steel,0,0,0))
    f.soft(1.39,2.17,.44,.21,iron,0,1.07,.51)
    for (const k of both) {
      f.at(k*.33,1.1,.8,k*.24,()=>{
        f.soft(.62,1.32,.16,.072,brass,0,0,0)
        for (const j of seq(6)) f.box(.52,.07,.06,oak,0,j*.14-.35,.109,.28)
      })
      f.rod(.038,.089,1,brass,k*.72,.5,1.28)
      orb(f,gold,k*.72,1,1.28,.092)
    }
    f.tube([[-.72,1,1.28],[0,.59,1.32],[.72,1,1.28]],.054,red)
    stool(f,1.21,.89); f.box(.48,.44,.47,iron,0,2.64,.65)
    f.at(-1.12,1.53,.32,-.62,()=>{
      f.rod(.056,.056,.25,iron,0,.48,-.106,H).ring(.134,.04,gold,0,.38,0).box(.075,.65,.075,gold,0,-.05,0).box(.55,.074,.075,gold,0,.12,0).ring(.34,.052,gold,0,-.03,0,0,0,PI,PI)
    })
    for (const j of seq(8)) f.at(0,0,-.36,.54+.12*j,()=>{
      const y=.46+.23*(j%3)
      f.lathe([[.135,0],[.084,.17],[.049,.19],[.034,.11]],milk,0,y,.96+.25*j/7,H)
    })
    board(f,'SALTY SPITOON',0,2.65,.98,2.98,.6,'#522c36')
  })
  // Pleated scallop boutique.
  DRAW.tailor = make(2.14, 4, f => {
    f.soft(3.34,2.54,2.39,.46,[plum,pink],0,1.25,-.16)
    for (const j of seq(9)) orb(f,j%2?pink:milk,(j-4)*.193,2.57-.036*(j-4)**2,.28,.36,1.39,.69,(4-j)*.165,16)
    door(f,-.92,1.04,plum)
    f.soft(1.86,1.42,.34,.15,pane,.56,1.23,1.07).box(1.75,.026,.03,iron,.56,1.64,1.25)
    for (const j of seq(3)) {
      const x=.02+.54*j
      for (const k of both) f.box(.046,.14,.038,gold,x+k*.15,1.616,1.318)
      f.box(.46,.41,.09,[red,oak,teal][j],x,1.4,1.27).box(.47,.076,.105,iron,x,1.56,1.27)
      for (const k of both) f.box(.18,.14,.08,iron,x+k*.125,1.14,1.27)
    }
    board(f,'SQUARE PANTS',0,2.42,1.21,2.87,.49,'#813869')
  })
  // Triple funnel emporium.
  DRAW.store = make(1.99, 6, f => {
    for (const j of seq(3)) {
      const r=1.51-j*.21, y=j*2.1
      f.at(.16*sin(j*3.8),y,-.12,()=>{
        f.lathe([[r,0],[r-.16,1.51],[r,2.1],[0,2.1]],[berry,brass,steel][j],0,0,0)
        for (const h of [1.67,2.03]) drum(f,h<2?milk:iron,0,h,0,r+.02,.16,r+.02,24)
        if (j) for (const a of seq(7)) f.at(0,0,0,a*.898,()=>port(f,0,.9,r-.06,.29))
      })
    }
    drum(f,iron,0,1,.92,.67,2)
    for (const k of both) f.box(.61,1.93,.05,pane,k*.28,1,1.46,0,-k*.56)
    drum(f,brass,0,2,.95,.73,.13)
    for (const k of both) f.at(0,0,-.12,k*.86,()=>{
      f.soft(.99,1.36,.3,.13,pane,0,.85,1.37).box(.88,.087,.21,brass,0,.47,1.54)
      if (k>0) f.box(.59,.4,.13,pink,0,.72,1.57).box(.099,.42,.16,gold,0,.72,1.57).ring(.137,.032,gold,0,1,1.56)
      else f.rod(.18,.28,.15,berry,0,.59,1.56).star(.23,gold,0,.91,1.56)
    })
    f.box(.52,.39,.36,iron,0,2.36,1.18).box(.1,2,.18,gold,0,1,1.6)
    board(f,'TREASURE',0,2.44,1.49,2.53,.55,'#15507b')
  })
  // Two raised white gloves guarding a clear central aisle.
  DRAW.glove = make(2.6, 0, f => {
    for (const k of both) {
      const x=1.75*k
      drum(f,berry,x,1,0,.73,2,.61,24)
      f.rod(.74,.66,.33,gold,x,2,0)
      orb(f,milk,x,2.92,0,.65,.93,.48,0,16)
      for (const j of seq(4)) orb(f,milk,x+(j-1.5)*.31,3.72,0,.196,.9-.13*Math.abs(j-1.34),.212,(1.5-j)*.089,12)
      orb(f,milk,x-.48*k,3.07,.28,.226,.57,.22,.25*k,12)
      f.ring(.133,.032,gold,x,1.31,.74).box(.72,.04,.05,gold,x,1.58,.735).soft(.94,.92,.29,.14,pane,x,1.33,.58).box(1.12,.1,.45,gold,x,.84,.67)
    }
    f.box(.52,.28,.32,iron,0,4.86,-.072).tube([[-1.51,3.6,-.24],[-.92,4.69,-.24],[0,5,-.24],[.92,4.69,-.24],[1.51,3.6,-.24]],.26,berry)
    board(f,'GLOVE WORLD',0,4.69,.24,2.78,.59,'#633793')
    for (const j of seq(11)) orb(f,milk,(j-5)*.255,5.08-.003*(j-5)**2,.196,.092)
  })
  // Verdigris bugler on a curled seahorse.
  DRAW.statue = make(.7, 3, f => {
    const c=[0x306460,0x85bea0]
    f.lathe([[.69,0],[.69,.16],[.61,.24],[.63,.4],[.53,.4],[.52,.3],[0,.3]],steel,0,0,0).rod(.53,.53,.04,sea,0,.31,0).rod(.23,.31,.42,brass,0,.5,0)
    for (const j of seq(10)) drum(f,gold,.43*sin(j*2),.345,.43*cos(j*2),.045,.021)
    f.tube([[.14,.89,0],[.19,.66,0],[.49,.91,0],[.27,1.15,0],[-.14,1.25,0],[-.32,1.95,0]],.047,c,.18)
    orb(f,c,-.1,1.48,0,.294,.43,.22,-.25,16); orb(f,c,-.33,1.98,0,.223,.234,.183)
    f.ring(.144,.028,gold,.137,2.32,0,H).rod(.096,.068,.25,c,-.54,1.94,0,0,0,H)
    for (const j of seq(4)) f.cone(.076,.21,gold,-.42+j*.067,2.16,0,0,0,.51-j*.23)
    f.tube([[.26,2.63,0],[.39,2.85,0],[.54,2.89,0],[.61,2.76,0]],.094,c,.024)
    orb(f,brass,.15,2.01,0,.19,.37,.17); orb(f,brass,.14,2.49,0,.212,.24,.205)
    f.lathe([[.04,0],[.08,.24],[.21,.47],[.18,.49],[.03,.38]],brass,-.042,2.47,0,0,0,.97)
    for (const k of both) {
      f.tube([[.14,1.82,0],[-.09,1.67,.25*k],[.04,1.39,.28*k]],.09,c).tube([[.14,2.16,.14*k],[-.12,2.27,.23*k],[-.22,2.57,.1*k]],.066,brass)
      orb(f,gold,-.39,2.05,.16*k,.045); orb(f,iron,.034,2.52,.161*k,.031)
    }
  })
  // Bubbly exhaust organ.
  DRAW.pipes = make(1.57, 9, (f,i) => {
    for (const j of seq(5)) f.at(0,0,0,j*1.257,()=>{
      const h=6.87+1.38*sin(4*j+i), c=[steel,brass,[teal,sea]][(j+i)%3]
      drum(f,c,0,h/2,.7,.47,h,.47,20)
      for (const y of [.24,h-.39,h*.56]) drum(f,iron,0,y,.7,.51,.16)
      f.tube([[0,h-.02,.7],[0,h+.36,.76],[0,h+.54,1.03],[0,h+.54,1.36]],.458,c)
      drum(f,iron,0,h+.54,1.36,.47,.086,.47,18,H)
      f.as('glow',()=>orb(f,sea,0,h+.54,1.35,.31,.31,.143))
      for (let y=3;y<h-.6;y+=1.62) port(f,0,y,1.14,.25)
    })
    door(f,0,1.21)
  })
  // Barrel walk-ups.
  DRAW.barrel = make(1.53, 7, (f,i) => {
    for (const j of seq(3)) f.at(0,j*2.31,0,()=>{
      f.lathe([[.93,0],[1.1,1.13],[.93,2.31],[0,2.31]],[oak,[teal,sea],brass][(i+j)%3],0,0,0)
      for (const y of [.16,2.16]) drum(f,iron,0,y,0,1.04,.16,1.04,24)
      for (const a of seq(6)) if ((a || j) && !(j===1 && [1,5].includes(a)) && !(j===0 && a===2)) f.at(0,0,0,a*PI/3,()=>port(f,0,1.23,1.08,.29))
    })
    f.tube([[-.74,5.11,.65],[0,4.89,1.26],[.74,5.11,.65]],.023,iron)
    for (const k of both) f.ring(.225,.078,milk,k*.86,3.22,.65,0,k*.75).box(.45,.54,.054,k>0?red:sea,k*.31,4.67,1.218,0,k*.26)
    door(f,0,1.13)
    for (const j of seq(25)) f.at(0,0,0,.74+j*.212,()=>f.box(.33,.12,.61,brass,0,.06+j*.19,1.18))
  })
  // Face the kerb, following its bends.
  function row (north, south, d = 2.16, along = 0) { return [north,south].flatMap((list,i)=>list.map(a=>[a,road(a)+(i?-d:d),(i?0:PI)-Math.atan(road(a+.5)-road(a-.5))+along])) }
  Object.assign(PLAN, {
    lamp: row([-11.8,-4.14,2.3,11.8],[-2.43,-7.7,1.1,15.4]), hydrant: row([-6],[6.6]), news: row([9.74],[-11.54]),
    bin: row([15.83],[-6.56]), lights: row([],[-1.4]), bench: row([3.94],[13.24]), parked: row([-2.23],[-13.32],2.4,H).map(q=>[...q,.89]),
    planter: row([-10.74,13],[1.99,11.69]), signpost: row([],[17])
  })
  // Bell jelly lamps with trailing filaments.
  DRAW.lamp = make(.93, 0, (f,i)=>{
    const c=[teal,plum,iron][i%3], h=2.83+.13*(i%2)
    f.lathe([[.2,0],[.15,.38],[.067,.49],[.067,h]],c,0,0,0).tube([[0,h,0],[0,h+.3,.17],[0,h+.32,.46],[0,h,.6]],.074,c).lathe([[.31,-.29],[.25,-.11],[.08,0]],i%2?pink:sea,0,h,.6)
    f.as('glow',()=>orb(f,0xffed98,0,h-.29,.6,.218,.22,.21)).as('glass',()=>orb(f,sea,0,h-.29,.6,.267,.26,.267))
    for (const k of both) f.tube([[k*.24,h-.28,.6],[k*.2,h-.52,.62],[k*.25,h-.66,.6]],.021,gold)
  })
  // Standpipes.
  DRAW.hydrant = make(.41,.8,(f,i)=>{
    f.lathe([[.23,0],[.23,.08],[.16,.11],[.16,.65],[.2,.67],[.14,.79],[0,.84]],i?red:brass,0,0,0).rod(.098,.098,.66,steel,0,.47,0,0,0,H).ring(.13,.03,gold,0,.84,0)
  })
  // Newspaper dispensers.
  DRAW.news = make(.52,1,(f,i)=>{
    f.soft(.68,1.13,.51,.07,i?red:teal,0,.56,0).box(.55,.57,.04,iron,0,.7,.26)
    for (const j of seq(4)) f.box(.45,.052,.13,milk,0,.46+.062*j,.3)
    f.sign({t:'NEWS',at:[0,.84,.31],w:.48,h:.19,bg:'#ffedab'})
  })
  // Metal litter cans.
  DRAW.bin = make(.37,.9,(f,i)=>{ f.lathe([[.25,0],[.31,.78],[.35,.8],[.35,.88],[.29,.89],[.24,.31],[0,.31]],i?steel:teal,0,0,0).ring(.29,.027,gold,0,.61,0,H) })
  // Town limit.
  DRAW.signpost = make(1.16,0,f=>{
    f.rod(.07,.095,2.18,oak,0,1.09,0); board(f,'BIKINI BOTTOM\nPOP. 538',0,2,.24,2,.74,'#146269')
  })
  // Port, caution, starboard.
  DRAW.lights = make(.42,0,f=>{
    f.rod(.055,.14,2.46,steel,0,1.23,0).soft(.49,1.32,.34,.14,iron,0,2.45,0)
    for (const j of seq(3)) { drum(f,brass,0,2.05+.4*j,.21,.18,.13,.19,16,H); orb(f,[0x62ee91,gold,red][j],0,2.05+.4*j,.269,.143,.143,.057) }
  })
  // Slatted promenade seats.
  DRAW.bench = make(.97,.45,(f,i)=>{
    for (const k of both) f.box(.096,.91,.1,iron,k*.65,.455,-.23).box(.096,.43,.1,iron,k*.65,.215,.2)
    for (const j of seq(3)) f.box(1.75,.072,.17,brass,0,.414,j*.19-.18).box(1.75,.126,.074,i?teal:oak,0,.59+.15*j,-.18)
  })
  // Low resolution parked version of the same hull sheets.
  DRAW.parked = make(1.71,1,(f,i)=>{
    const p=Object.create(f)
    p.add=function (g,c,...args) {
      if (g.type==='BoxGeometry') return f.add.call(this,g,c,...args)
      if (g.type!=='BufferGeometry' || !g.index) return this
      const stride=g.index.array[1], end=g.attributes.position.count/stride-1, faces=[]
      for (let u=0;u<end;u+=3) for (let v=0;v<stride-1;v+=2) {
        const a=u*stride+v,b=Math.min(u+3,end)*stride+v,h=Math.min(2,stride-1-v)
        faces.push(a,b,a+h,b,b+h,a+h)
      }
      return f.add.call(this,g.setIndex(faces),c,...args)
    }
    p.soft=function(w,h,d,r,...args){ return this.box(w,h,d,...args) }
    Boatcar.build(p,i?[plum,pink]:[teal,sea],false)
    for (const z of [-.78,.62]) f.rod(.061,.061,1.4,steel,0,.29,z,0,0,H)
    for (const x of [-.52,0,.52]) f.rod(.023,.023,.36,steel,x,1.15,.4,-.38)
    f.rod(.024,.024,1.08,steel,0,1.31,.334,0,0,H)
    for (const [x,y,z] of Boatcar.WHEELS) f.rod(.29,.29,.17,iron,x,y,z,0,0,H).rod(.135,.135,.18,gold,x,y,z,0,0,H)
  })
  // Coral gardens in soup tins.
  DRAW.planter = make(.56,.5,(f,i)=>{
    drum(f,steel,0,.24,0,.33,.48,.33,18)
    for (const j of seq(6)) orb(f,j%2?teal:0x99bb44,.16*sin(j),.65,.16*cos(j),.08,.3+.1*sin(i+j),.06,-.48*sin(j))
    f.tube([[0,.42,0],[.12,.86,0],[0,1.16,0]],.088,i%2?red:pink,.038).tube([[.09,.79,0],[.29,.83,0],[.32,1,0]],.056,pink)
  })

  // a place in town as Scene.strew wants it: seen from over there the turn runs the other way round
  const back = (list) => list.map(([a, b, t, s = 1]) => [a, b, 2 * Math.atan2(a, b) + PI - t, s])
  const things = () => Object.entries(DRAW).map(([name, d]) => ({ ...d, n: 0, back: back(PLAN[name] || []) }))
  return { PLAN, OLD, DRAW, road, back, things }
})()
