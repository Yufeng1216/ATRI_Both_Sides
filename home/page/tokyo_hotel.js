// 道玄坂のシャトー
'use strict'
const Hotel = (() => {
  const BEDS = [[-2.67, .5, -1.55, 0, -1], [-.4, .5, -1.55, 0, -1], [1.83, .3, -1.55, 0, -1]]
  function build (f) {
    const b = f.box.bind(f), q = Math.PI / 2, both = [-1, 1]
    const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
    const glow = fn => f.as('glow', fn), lit = (...a) => glow(() => b(...a))
    const milk = 0xffefd1, rose = 0xf28eab, ruby = 0xb33167, hot = 0xff489f
    const gold = 0xefad51, sun = 0xffdf87, navy = 0x252056, wood = 0x833f37, aqua = 0x75fff1
    const oval = (x,y,z,w,h,d,c,r=0) => f.add(new THREE.SphereGeometry(1,7,4),c,x,y,z,0,0,r,{scale:[w,h,d]})
    const cyl = (x,y,z,r,h,c,n=10,t=r) => f.add(new THREE.CylinderGeometry(t,r,h,n),c,x,y,z)
    // Flat inlays on the local XY plane
    function art (x,y,z,c,p) {
      const pts = p.map(([u,v]) => new THREE.Vector2(u,v))
      const g = new THREE.BufferGeometry().setFromPoints(pts)
      g.setIndex(THREE.ShapeUtils.triangulateShape(pts,[]).flat())
      g.computeVertexNormals()
      f.add(g,c,x,y,z)
    }
    const circle = (x,y,z,w,h,c,n=20) => art(x,y,z,c,times(n,i=>[w*Math.cos(i*4*q/n),h*Math.sin(i*4*q/n)]))
    const spark = (x,y,z,r,c) => art(x,y,z,c,times(8,i=>[Math.cos(i*q/2)*r*(i%2?.32:1),Math.sin(i*q/2)*r*(i%2?.32:1)]))
    function line (x,y,u,v,z,w,c) {
      f.add(new THREE.PlaneGeometry(Math.hypot(u-x,v-y),w),c,(x+u)/2,(y+v)/2,z,0,0,Math.atan2(v-y,u-x))
    }
    function sign (x,y,z,w,h,t,bg,fg) {
      b(w+.07,h+.07,.08,gold,x,y,z)
      f.sign({at:[x,y,z+.043],w,h,t,bg,fg,dots:150})
    }
    // Floors and open portals
    b(6.9,.08,5.3,wood,0,.04,-.3)
    times(16,i=>times(4,j=>f.add(new THREE.PlaneGeometry(6.7/16,.4375),(i+j)%2?milk:0x653754,(i-7.5)*6.7/16,.1,.45+(j+.5)*.4375,-q)))
    b(1.3,.02,.15,milk,0,.09,2.275)
    b(6.86,2.52,.08,rose,0,1.34,-2.89)
    both.forEach(s=>{
      b(.08,2.52,5.05,rose,s*3.39,1.34,-.325)
      b(.1,2.53,3.2,milk,s*1.1,1.345,-1.25)
      b(2.8,2.52,.15,rose,s*2.05,1.34,2.275)
      b(.09,2.25,.17,gold,s*.695,1.225,2.275)
    })
    b(1.3,.25,.15,milk,0,2.475,2.275)
    b(6.9,.15,5.3,milk,0,2.685,-.3)
    b(6.7,.01,1.85,milk,0,2.605,1.275)
    b(6.7,.019,1.75,wood,0,.0895,1.325)
    const rooms = [-2.25,0,2.25]
    rooms.forEach((x,i)=>f.at(x,0,0,()=>{
      const a = i? -1.1:-1.15, e = i===2?1.15:1.1
      const o = i?.35:.53 // 101: clear of the lift
      b(o-.525-a,2.52,.1,milk,(a+o-.525)/2,1.34,.4)
      b(e-o-.525,2.52,.1,milk,(e+o+.525)/2,1.34,.4)
      b(1.05,.3,.1,milk,o,2.45,.4)
      b(1.05,.02,.1,gold,o,.09,.4)
      both.forEach(s=>b(.055,2.2,.018,wood,o+s*.553,1.2,.457))
      sign(o,2.45,.48,.49,.185,String(101+i),'#62244a','#ffe098')
      const w = i===1?2.1:2.2, tint = [navy,0x167598,0xffdbad][i]
      b(w,.02,3.2,[0x524186,0x398bb3,0xcebb73][i],0,.09,-1.25)
      b(w,.009,3.2,tint,0,2.6045,-1.25)
      b(w,2.5,.012,tint,0,1.35,-2.845)
      both.forEach(s=>b(.012,2.5,3.2,tint,s*(w/2-.005),1.35,-1.25))
      const bed = BEDS[i][0]-x, top = BEDS[i][1]
      if (!i) {
        cyl(bed,.24,-1.55,.64,.28,ruby,28)
        cyl(bed,.44,-1.55,.65,.12,0xb1a4ff,28)
        glow(()=>cyl(bed,.34,-1.55,.645,.035,sun,28))
        function sky () {
          glow(()=>{
            circle(-.48,1.83,.004,.32,.32,sun,32)
            circle(-.37,1.9,.008,.29,.29,navy,32)
            let last
            times(32,k=>{
              const u = k<6?k*.18-.04:Math.sin(k*41)*.99, v = k<6?1.67+.23*Math.cos(k*2):1.54+.91*Math.sin(k*13)
              if(k && k<6) line(...last,u,v,.007,.009,0x82cdff)
              spark(u,v,.016,k<6?.068:.034,k%3?milk:sun)
              last=[u,v]
            })
          })
        }
        f.at(0,0,-2.839,sky)
        f.turn(0,2.6,-2.7,q,0,0,sky)
        f.at(-1.089,0,-1.25,q,sky)
        f.at(1.089,0,-1.25,-q,()=>glow(()=>times(32,k=>spark(Math.sin(k*41)*1.48,1.4+Math.cos(k*13)*1.1,.008,.045,sun))))
        times(3,k=>f.at(.63,.1,-2.4,k*4*q/3,()=>b(.03,.78,.03,gold,0,.37,.105,-.28)))
        f.turn(.63,.89,-2.4,0,-.55,1.13,()=>{
          cyl(0,0,0,.071,.6,0x707cc2)
          cyl(0,.28,0,.09,.1,gold)
          cyl(0,-.34,0,.036,.1,navy)
        })
      } else if(i===1) {
        function reef () {
          glow(()=>{
            times(4,k=>times(10,j=>{
              const y = l=>2.37-k*.105+.052*Math.sin(l*1.3+k)
              line(j*.206-1.03,y(j),j*.206-.824,y(j+1),.01+k*.002,.019,k%2?aqua:0x47c9ff)
            }))
            times(8,k=>{
              const u = -.82+k%4*.53, v = .94+Math.floor(k/4)*.73+.17*Math.sin(k*4)
              const c = k%2?0xff9660:sun, s=k%3?1:-1
              circle(u,v,.022,.135,.071,c,10)
              art(u,v,.024,c,[[-s*.1,0],[-s*.18,.08],[-s*.18,-.08]])
              circle(u+s*.074,v+.015,.027,.016,.016,navy,7)
              const r=.026+k%3*.012
              circle(u+.13,v+.15,.02,r,r,aqua,12)
              circle(u+.133,v+.146,.024,r*.71,r*.71,0x2688bb,12)
            })
          })
          times(10,k=>oval(-.96+k*.21,.23+.06*Math.sin(k),.04,.055,.17+.06*Math.sin(k),.05,k%2?0x30cf99:0x69dcbd,.19*Math.sin(k)))
        }
        f.at(0,0,-2.839,reef)
        f.at(-1.039,0,-1.25,q,reef)
        f.at(1.039,0,-1.25,-q,reef)

        f.at(bed,0,-1.55,0,[.61,1,.99],()=>{
          cyl(0,.23,0,.94,.26,0xb86093,24)
          cyl(0,.43,0,1,.14,0xffb0c7,24)
        })
        times(9,k=>{
          const r=(k-4)*.118
          oval(bed-.61*Math.sin(r),.49+.63*Math.cos(r),-2.51+.14*Math.abs(r),.133,.665,.126,k%2?0xff9db3:milk,r)
          glow(()=>oval(bed-.61*Math.sin(r),.49+.63*Math.cos(r),-2.395+.14*Math.abs(r),.036,.56,.026,0xffdfb6,r))
        })
      } else {
        times(4,k=>b(2.16,.004,.03,0x546545,0,.101,-2.78+k*.99))
        b(1.17,.12,1.99,wood,bed,.16,-1.53)
        b(1.14,.08,1.95,milk,bed,.26,-1.53)
        b(1.15,.018,.32,ruby,bed,.309,-.87)
        f.at(0,0,-2.839,()=>{
          circle(0,1.58,.004,.82,.82,wood,40)
          circle(0,1.58,.008,.76,.76,0x555183,40)
          glow(()=>circle(.29,1.84,.012,.214,.214,sun))
          both.forEach(s=>{
            b(.028,1.45,.03,wood,s*.26,1.58,.026)
            b(1.45,.028,.034,wood,0,1.58+s*.26,.027)
          })
        })
        f.at(-1.089,0,-1.3,q,()=>{
          art(0,0,.006,0x496697,[[-1.52,.53],[-.51,1.78],[-.2,1.78],[1.5,.53]])
          art(0,0,.01,milk,[[-.85,1.36],[-.51,1.78],[-.2,1.78],[.38,1.36],[-.07,1.5],[-.24,1.34],[-.45,1.51]])
          line(1.55,1.25,.64,2.01,.022,.07,wood)
          line(.65,2.01,-.72,2.25,.023,.035,wood)
          times(35,k=>circle(1.31-k*.06,Math.min(2.17,1.53+k*.038)+.14*Math.sin(k*7),.03+k*.0004,.093,.086,k%2?rose:0xffbdd1,9))
        })
        b(.02,.58,.02,wood,.62,2.32,-2.37)
        glow(()=>oval(.62,1.94,-2.37,.19,.28,.19,0xff864f))
        both.forEach(s=>cyl(.62,1.94+s*.26,-2.37,.1,.055,wood))
      }
      oval(bed,top+.059,-1.55-(i?.66:.38),i?.39:.31,.09,.18,milk)
      const accent=[0x968aff,aqua,ruby][i]
      both.forEach(s=>{
        b(.108,.025,.24,wood,-.39+s*.077,.113,-.19)
        b(.115,.064,.113,accent,-.39+s*.077,.15,-.24)
      })
      b(.42,.45,.39,i===2?wood:milk,-.8,.325,-.47)
      b(.12,.027,.02,gold,-.8,.46,-.269)
      cyl(-.8,.68,-.48,.027,.26,gold)
      glow(()=>cyl(-.8,.84,-.48,.16,.22,sun,12,.09))
      b(.02,.35,.33,accent,-.583,.32,-.47)
      b(.03,.13,.02,gold,-.56,.38,-.37)
    }))
    for(const s of [1]) f.at(s*3.35,0,1.29,-s*q,()=>{
      circle(0,1.53,.004,.64,.64,gold)
      circle(0,1.53,.008,.59,.59,ruby)
      glow(()=>times(7,k=>spark((k-3)*.137,1.53+.17*Math.cos(k*2),.015,k===3?.18:.07,sun)))
    })
    b(.33,2.5,.86,ruby,-3.185,1.35,.95) // between the lift and the wall
    if (window.HotelUp) window.HotelUp.build(f)
    // Reception
    f.at(-1.82,0,2.2,2*q,()=>{
      b(1.67,.86,.45,ruby,0,.53,.32)
      b(1.76,.075,.56,gold,0,.995,.32)
      lit(1.52,.032,.02,sun,0,.83,.55)
      cyl(.52,1.051,.42,.092,.04,navy)
      oval(.52,1.083,.42,.079,.064,.079,gold)
      cyl(.52,1.15,.42,.023,.027,wood)
      b(1.86,.91,.06,wood,0,1.73,.03)
      rooms.forEach((v,i)=>{
        f.at((i-1)*.59,1.81,.064,()=>{
          lit(.55,.48,.014,[navy,0x219db4,0xffad81][i],0,0,0)
          glow(()=>{
            if(!i) times(6,k=>spark(k*.075-.19,.11+.06*Math.sin(k*4),.012,.04,sun))
            if(i===1) times(5,k=>circle((k-2)*.063,.028+.05*Math.sin(k*.8),.012+k*.001,.053,.11,rose))
            if(i===2) art(0,0,.012,navy,[[-.24,-.05],[0,.17],[.22,-.05]])
            art(0,0,.02,milk,[[-.21,-.16],[-.13,0],[.13,0],[.21,-.16]])
            circle(0,-.026,.022,.08,.024,gold)
          })
          sign(0,-.39,0,.31,.118,String(101+i),'#58264a','#ffdd91')
        })
      })
    })
    b(1.82,.35,.57,ruby,1.88,.275,1.9)
    b(1.82,.59,.145,0xc94769,1.88,.69,2.115)
    both.forEach(s=>{
      b(.76,.12,.44,rose,1.88+s*.39,.5,1.825)
      b(.14,.33,.56,gold,1.88+s*.85,.555,1.91)
    })
    function pot (x,z,y) {
      cyl(x,y+.18,z,.115,.36,milk,8,.18)
      times(7,k=>f.at(x,y+.35,z,k*.9,()=>oval(.056,.165,0,.069,.248,.065,k%2?0x289667:0x8ebe45,-.51)))
    }
    pot(-2.89,1.83,.1)
    pot(-1.44,2.51,0)
    cyl(0,2.47,1.25,.04,.26,gold)
    cyl(0,2.376,1.25,.35,.052,gold,16)
    times(9,k=>f.at(0,0,1.25,k*4*q/9,()=>glow(()=>oval(0,2.364,.32,.05,.13,.05,k%2?milk:sun))))
    // Castle
    // hollow where the storeys of tokyo_hotel_up.js are: four walls, hoops for bands, the towers cut off inside the wall
    both.forEach(s=>{
      b(6.28,5.98,.13,[rose,0xffc5bd],0,5.75,s<0?-2.63:2.01)
      b(.14,5.98,4.51,[rose,0xffc5bd],s*3.07,5.75,-.31)
    })
    const hoop=(w,h,d,c,y)=>both.forEach(s=>{
      b(w,h,d/2-2.255,c,0,y,-.31+s*(d/4+1.1275))
      b(w/2-3.01,h,4.51,c,s*(w/4+1.505),y,-.31)
    })
    function windowBay (x,y,z) {
      f.at(x,y,z,()=>{
        const arch=(r,d,c)=>art(0,0,d,c,[[-r,-.42-r*.28],[r,-.42-r*.28],...times(11,k=>[r*Math.cos(k*Math.PI/10),.22+r*Math.sin(k*Math.PI/10)])])
        arch(.406,.004,milk)
        arch(.324,.009,ruby)
        glow(()=>arch(.27,.014,sun))
        line(0,-.51,0,.49,.026,.035,wood)
        line(-.275,.21,.275,.21,.027,.036,wood)
        line(-.425,-.55,.425,-.55,.033,.08,milk)
      })
    }
    times(4,j=>f.at(0,0,-.31,j*q,()=>f.at(0,0,j%2?3.14:2.385,()=>{
      const n=[3,3,5,3][j]
      times(n,k=>{
        const x=(k-(n-1)/2)*1.18
        times(3,l=>windowBay(x,3.81+l*1.96,0))
        b(.76,.37,.24,milk,x,8.99,0)
      })
    })))
    times(4,k=>{
      if(k===3) b(6.5,.16,5,milk,0,8.73,-.31)
      else hoop(6.5,.16,5,milk,2.85+k*1.96)
      glow(()=>k===3?b(6.52,.046,5.02,hot,0,8.75,-.31):hoop(6.52,.046,5.02,hot,2.87+k*1.96))
    })
    both.forEach(s=>f.at(s*2.55,0,1.47,()=>{
      const from=s>0?-.82:-2.426, arc=3.246
      f.add(new THREE.CylinderGeometry(.79,.79,6.4,12,1,true,from,arc),[0xff92b5,milk],0,5.95,0)
      cyl(0,8.96,0,.787,.38,0xffeacd,20)
      const ring=(r,h,c,y)=>f.add(new THREE.LatheGeometry([[.74,-h/2],[r,-h/2],[r,h/2],[.74,h/2]].map(p=>new THREE.Vector2(...p)),12,from,arc),c,0,y,0)
      times(3,k=>{
        ring(.846,.16,rose,3.08+k*1.98)
        glow(()=>ring(.86,.05,sun,3.1+k*1.98))
      })
      cyl(0,9.02,0,.846,.16,rose,20)
      glow(()=>cyl(0,9.04,0,.86,.05,sun,20))
      times(3,l=>[0,s*q].forEach(r=>f.at(0,0,0,r,()=>{
        b(.79,1.16,.122,milk,0,3.96+l*1.98,.729)
        windowBay(0,3.96+l*1.98,.79)
      })))
      f.cone(.876,1.84,[0x57369c,0x75acff],0,10.04,0)
      glow(()=>cyl(0,9.22,0,.85,.06,aqua,24))
      cyl(0,11.11,0,.022,.64,gold)
      art(0,11.38,0,hot,[[0,0],[.53,-.14],[0,-.28]])
    }))
    sign(0,9.57,2.21,3.61,.85,'HOTEL シャトー','#61276e','#ffeca9')
    both.forEach(s=>lit(3.7,.055,.05,hot,0,9.57+s*.433,2.27))
    // A lit pylon on the roof, to be seen from the scramble
    b(1.9,.5,1.9,milk,0,9.1,-.9)
    b(1.5,5.6,1.5,[0x8c2f73,0xff6fb0],0,12.1,-.9)
    both.forEach(s=>both.forEach(k=>lit(.09,5.7,.09,sun,s*.77,12.1,-.9+k*.77)))
    for (const y of [9.36,14.92]) b(1.72,.14,1.72,gold,0,y,-.9)
    times(4,j=>f.at(0,12.1,-.9,j*q,()=>f.sign({at:[0,0,.775],w:1.2,h:5.1,t:'H\nO\nT\nE\nL',bg:'#ff4f9e',fg:'#fff6c8',dots:90})))
    glow(()=>times(2,j=>f.at(0,15.62,-.9,j*q,()=>art(0,0,0,hot,times(24,i=>{ const a=i*4*q/24; return [.045*16*Math.sin(a)**3,.045*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))] })))))
    // Blind arches at street level
    times(4,j=>f.at(0,0,-.3,j*q,()=>f.at(0,0,j%2?3.43:j?2.63:2.65,()=>{
      const n=j%2?3:5
      times(n,k=>{
        if(!j && k===2) return
        f.at((k-(n-1)/2)*1.29,1.36,0,()=>{
          for(const r of [.56,.49]) art(0,0,r>.5?.003:.007,r>.5?milk:0xce628e,
            [[-r,-.99-r*.12],[r,-.99-r*.12],...times(11,l=>[r*Math.cos(l*Math.PI/10),.49+r*Math.sin(l*Math.PI/10)])])
          glow(()=>spark(0,.28,.012,.239,sun))
          if(!j) times(5,l=>b(.22,.08,.35,l%2?milk:ruby,(l-2)*.22,1,.16,.38))
        })
      })
    })))
    times(11,k=>b(.173,.095,.48,k%2?milk:ruby,(k-5)*.173,2.535,2.505,.21))
    lit(1.91,.059,.04,sun,0,2.443,2.725)
    sign(1.33,.85,2.55,.95,.38,'空室あり','#af164d','#ffffbc')
    b(.075,.69,.075,gold,1.33,.345,2.55)
    b(.68,.07,.32,wood,1.33,.035,2.55)
  }
  // At the corner of the scramble: the way there
  function way (f) {
    const b=f.box.bind(f)
    f.shade(.35); b(.5,.08,.4,0x833f37,0,.04,0); b(.09,2.5,.09,0xefad51,0,1.25,0)
    b(1.72,.92,.12,0xefad51,0,2.35,0)
    for (const k of [0,Math.PI]) f.at(0,2.35,0,k,()=>f.sign({at:[0,0,.066],w:1.62,h:.82,t:k?'HOTEL シャトー':'HOTEL シャトー\nこの先 30m',bg:'#ff4f9e',fg:'#fff6c8',dots:150}))
    f.as('glow',()=>{ for (const s of [-1,1]) b(1.8,.05,.14,0xffdf87,0,2.35+s*.485,0) })
  }
  return { build, way, BEDS }
})()
window.Hotel = Hotel
