// Storybook residents face -Z. Keep the original form builder for other visitors.
/* global THREE, Shapes, Sculpt */
'use strict'
window.Friends = (() => {
  // body(form), then parts that move: { x, y, z, draw(form) }
  function make (tall, body, parts) {
    const g = new THREE.Group(); g.add(Shapes.form(body)); g.tall = tall; g.parts = {}
    for (const [name, p] of Object.entries(parts)) { const j = Shapes.form(p.draw); j.position.set(p.x || 0, p.y, p.z || 0); g.add(j); g.parts[name] = j }
    return g
  }
  const {actor,mesh,group,oval,loft,sweep,dot,line,mirror,eye,grin,paw,foot,ink,milk,gold,red,coal,sides,pi}=Sculpt
  const white='#fffaf0', blush='#ff8d7c', sun='#ffce38', leather='#85412b'
  // Rounded rectangular sections, with optional fluting for pleats.
  function boxy(power){
    const f=a=>Math.sign(a)*Math.pow(Math.abs(a)<1e-8?0:Math.abs(a),power)
    return (v,s,t)=>{if(s)v[0]*=f(s)/s;if(t)v[2]*=f(t)/t}
  }
  const panel=new THREE.BoxGeometry(2,2,2)
  function block(p,c,x,y,z,w,h,d,a=0,paint){
    const q=group(p,x,y,z,a), e=Math.min(w,h,d)*.24
    if(!paint && Math.min(w,h,d)<=2){
      mesh(q,panel,c).scale.set(w,h,d)
      return q
    }
    loft(q,c,[[-h,0],[-h,w-e,d-e],[e-h,w,d],[h-e,w,d],[h,w-e,d-e],[h,0]],16,paint,boxy(.28))
    return q
  }
  function ring(p,c,x,y,z,r,t,a=0){
    return mesh(p,new THREE.TorusGeometry(r,t,6,24),c,x,y,z,a)
  }
  function stroke(p,c,points,r,n=8){
    return sweep(p,c,points.map(v=>[...v,r]),n)
  }
  function cheeks(ctx,x,y,w=4){dot(ctx,blush,x,y,w,w*.41)}
  function starMark(ctx,x,y,r,c=sun){
    ctx.beginPath()
    for(let i=0;i<10;i++){
      const a=pi*i/5,d=i%2?r*.51:r
      ctx.lineTo(x+d*Math.sin(a),y+d*Math.cos(a))
    }
    ctx.closePath();ctx.fillStyle=c;ctx.fill()
  }
  function ear(p,c,inner,x,y,z,w,h,a){
    const q=group(p,x,y,z,a)
    q.scale.set(w,h,w)
    loft(q,c,[[-.25,0],[0,1,.6],[.38,.86,.5],[.76,.47,.32],[.97,.18,.14],[1,0]],16)
    loft(q,inner,[[.06,0,0,-.53],[.14,.69,.15,-.48],[.47,.5,.14,-.39],[.82,0,0,-.25]],12)
  }
  function muzzle(p,c,y,z,r){
    loft(p,c,[[y-r*.78,0,0,z],[y,r,r*.66,z],[y+r*.48,r*.9,r*.6,z],[y+r*.67,0,0,z]],12)
  }
  Object.assign(Sculpt,{boxy,block,ring,stroke,cheeks,starMark,ear,muzzle})

  const prince=actor(180,37,(b,joint)=>{
    const green='#298673', skin='#ffdab7', lemon='#ffda45', hair='#ffca44'
    for(const k of sides){
      const x=k*13,z=4*k
      foot(b,leather,x,z,9)
      sweep(b,[leather,leather,leather,gold,gold,milk,milk],[[x,6,z,8],[x,14,z,7],[x,26,z,8],[x,28,z,10],[x,31,z,10],[x,31,z,8],[x,41,z,10],[k*10,63,1,11]],14)
    }
    // Lift the coat at the front and let the back stream away.
    loft(b,green,[[45,0,0,9],[45,39,32,9],[49,39,31,9],[60,33,26,6],[73,25,19,3],[84,20,15],[94,22,16],[104,25,17],[111,20,14],[115,0]],36,c=>{
      c.fillStyle=sun;c.fillRect(-39,45.4,78,3.3)
      line(c,'#15564d','M0 46 L0 106',2)
      mirror(c,()=>{
        line(c,sun,'M3 45 Q1 76 3 107',1.6)
        for(let y of [59,72,94,104])dot(c,sun,7,y,2.2)
      })
    },(v,s,t)=>{
      const m=Math.max(0,(82-v[1])/37)
      v[1]+=m*(8*t+3*s+2*Math.sin(s*8)); v[0]+=m*5
      v[2]+=m*3*Math.cos(s*12)
    })
    loft(b,'#154c48',[[80,22,17],[86,22,17]])
    block(b,gold,0,83,-17,6,4,2)
    for(const k of sides){
      const a=joint('arm'+k,k*21,104,0,k*(k>0?.29:.14))
      sweep(a,[green,green,green,green,green,gold,white,white],[[0,7,0,0],[0,5,0,6],[0,0,0,9],[3*k,-15,0,8],[4*k,-20,-2,8],[5*k,-30,-7,9],[5*k,-32,-8,9],[5*k,-36,-10,8],[5*k,-37,-11,0]],14)
      paw(a,skin,5*k,-39,-12,7)
      oval(a,gold,k,5,0,11,4,10)
      oval(a,lemon,k,7,0,8,3,8)
    }
    loft(b,lemon,[[106,0],[108,20,18],[113,23,20],[118,21,18],[121,22,19],[123,0]],24,null,(v,s)=>v[1]+=3*s)
    oval(b,gold,13,113,-15,7,6,5)
    const t=joint('tail',8,115,11)
    for(const k of sides){
      sweep(t,k>0?lemon:'#ffb520',[[0,0,0,4,7],[9,2+k*2,16,3,7],[24,7+k*4,33,3,8],[38,14+k*6,47,3,9],[49,18+k*10,58,3,10],[59,18+k*13,68,3,10],[70,15+k*15,78,3,9],[80,11+k*17,86,3,8],[89,11+k*19,92,2,9],[98,15+k*19,98,0]],10)
    }
    const h=joint('head',0,117,0,-.09)
    h.rotation.x=.095
    loft(h,skin,[[-2,0,0,-6],[0,12,11,-6],[5,21,19,-5],[12,27,24,-3],[19,28,26],[30,28,25],[41,24,20],[49,13,11],[51,0]],36,c=>{
      mirror(c,()=>{eye(c,11,20,7.2,'#3189a9',-.08,'',1.16);cheeks(c,18,11)})
      line(c,'#883f39','M-6 9 Q-1 4 6 10',1.4)
    })
    oval(h,'#ffbd96',0,14,-27,1.8,1.5,1.6)
    for(const k of sides)oval(h,skin,k*27,16,0,5,7,4,k*.3)
    loft(h,hair,[[5,0,0,13],[8,20,15,12],[17,28,20,10],[30,32,25,6],[41,33,29,2],[50,28,24,2],[56,18,17,2],[58,0]],28)
    // Combed locks share a part above the left brow.
    for(let i=0;i<3;i++){
      const y=40+i*6,z=-21+i*9
      sweep(h,i===0?'#ffdb64':hair,[[-9,y-4,z,1],[-3,y+1,z,8],[9,y+1,z-1,11],[21,y-5,z+1,10],[32,y-9,z+5,7],[40,y-7,z+9,3],[46,y+1,z+10,0]],12)
    }
    sweep(h,hair,[[-5,37,-21,1],[-10,42,-19,8],[-20,40,-16,11],[-28,32,-12,8],[-30,23,-8,4],[-27,19,-6,0]],14)
    for(const k of sides)sweep(h,'#f5aa30',[[k*19,34,11,8],[k*27,23,9,10],[k*33,18,11,5],[k*39,19,14,0]])
    sweep(h,lemon,[[-8,49,0,7],[1,56,-2,7],[14,62,-1,4],[22,63,2,2],[26,60,3,0]])
  })

  const sponge=actor(165,44,(b,joint)=>{
    const yellow='#ffdf37', cocoa='#a15a35'
    for(const k of sides){
      const x=k*18,z=k*4
      foot(b,ink,x,z,9)
      sweep(b,[white,red,white,'#398edf',white,yellow,yellow,cocoa,cocoa],[[x,7,z,4],[x,15,z,5],[x,16,z,5],[x,18,z,5],[x,19,z,5],[x,21,z,5],[x,22,z,3],[x,37,0,3],[x,37,0,9],[x,43,0,11]],12)
    }
    block(b,cocoa,0,50,0,41,11,17,0,c=>{
      for(let i=-3;i<=3;i++) {c.fillStyle=ink;c.fillRect(i*12-4,2,8,4)}
    })
    block(b,white,0,63,0,42,6,18,0,c=>mirror(c,()=>line(c,'#c2afad','M0 5 L10 -3 L17 5',1.5)))
    loft(b,red,[[48,0,0,-20],[53,6,2,-20],[63,3,2,-20],[68,6,2,-20],[70,0,0,-19]],8)
    const h=joint('head',0,68,0)
    for(const k of sides){
      for(const [x,y,r] of [[30,78,6],[19,18,4],[37,37,4],[8,54,3]])
        oval(h,'#e9b824',k*x,y+k*8,17,r,r*1.15,2.6)
    }
    const rings=[[-5,0],[-5,37,14]]
    for(let i=0;i<=24;i++)rings.push([i*4,41+i*.24+1.6*Math.cos(i*pi/3),18+Math.sin(i*pi/3)])
    rings.push([98,44,15],[99,0])
    loft(h,yellow,rings,48,c=>{
      mirror(c,k=>{
        for(const [x,y,r] of [[36,85,5],[27,10,4],[40,55,2.5],[36,22,5],[12,90,2.4],[39,74,2]]){
          dot(c,'#ffe978',x,y+k*3-1,r+.7);dot(c,'#dcae19',x,y+k*3,r)
        }
        for(let i=-1;i<=1;i++)line(c,ink,'M'+(15+i*8)+' 72 l'+i*4+' 11',3)
        dot(c,ink,15,59,16,20);dot(c,white,15,59,15,19)
        dot(c,'#17426b',11,58,9,11);dot(c,'#39bef7',11,58,8,10)
        dot(c,ink,10.5,58,6,8);dot(c,white,8,62,2.7);dot(c,white,14,55,1.3)
        dot(c,'#ffad52',30,38,8,6)
        for(let i=-1;i<=1;i++)dot(c,'#db542a',31+i*3,42-i*i*3,1.2)
      })
      const smile='M-29 38 Q0 26 29 38 C16 1 -15 0 -29 38'
      line(c,'#733126',smile,2);line(c,'#722034',smile)
      c.clip(new Path2D(smile));dot(c,'#ff7986',-1,13,15,8)
      mirror(c,()=>line(c,white,'M1 35 L9 35 L8 24 L1 24Z'))
    },(v,s,t)=>{
      boxy(.29)(v,s,t)
      v[1]+=1.3*Math.cos(v[0]*.33)
      if(t>0)v[2]-=2*t
    })
    sweep(h,'#ffca28',[[0,45,-17,3],[0,46,-24,4],[0,48,-30,4],[0,48,-33,3],[0,48,-34,0]],12)
    for(const k of sides){
      const a=joint('arm'+k,k*43,88,0,k*(k>0?.05:.35))
      loft(a,white,[[-10,0],[-9,10],[-3,9],[4,8],[8,5],[9,0]],16)
      const y=k>0?5:-27
      sweep(a,yellow,[[0,-5,0,3],[8*k,-15,-3,3],[19*k,-18,-6,3],[32*k,y,-14,3]])
      const hand=group(a,32*k,y,-14,k>0?2.8:-.8)
      oval(hand,yellow,0,0,0,6,6,4)
      for(let i=-1;i<=1;i++)oval(hand,yellow,i*5,-6,0,2.2,6-i*i,2.3,i*.4)
      oval(hand,yellow,-6,0,0,5,2.6,2.5,-.6)
    }
  })

  const fox=actor(115,32,(b,joint)=>{
    const fur='#ef7626', sock='#583039'
    loft(b,fur,[[1,0],[2,21,21,5],[11,25,24,5],[26,23,21,1],[41,19,17,-5],[52,17,16,-9],[63,11,11,-10],[65,0]],24,c=>{
      line(c,milk,'M-17 56 Q-15 34 0 18 Q15 34 17 56Z')
    })
    for(const k of sides){
      oval(b,fur,19*k,16,5,13,17,19,-k*.37)
      foot(b,sock,k*20,-8,7)
      sweep(b,[sock,sock,sock,fur,fur,fur,fur],[[9*k,3,-21,6],[9*k,8,-20,5],[10*k,17,-19,6],[10*k,21,-18,7],[12*k,32,-16,8],[12*k,42,-12,9],[11*k,49,-9,7],[10*k,53,-9,0]],14)
      foot(b,sock,k*8,-22,6)
      sweep(b,milk,[[k*6,56,-14,6],[k*9,49,-20,9],[k*13,43,-20,5],[k*18,41,-19,0]])
    }
    sweep(b,milk,[[0,52,-18,10],[0,44,-22,12],[0,36,-23,8],[0,26,-23,0]],14)
    const h=joint('head',0,52,-10,-.14)
    h.rotation.x=.13
    loft(h,fur,[[-2,0,0,-9],[0,13,12,-6],[6,25,20,-3],[11,32,24],[16,30,25],[23,28,25],[31,25,22],[39,18,16],[43,10,9],[44,0]],36,c=>{
      line(c,milk,'M-32 14 Q-24 7 0 14 Q24 7 32 14 L30 -2 H-31Z')
      mirror(c,()=>{eye(c,12,21,7.4,'#bd6a20',-.18,'sad',1.1);cheeks(c,20,11,3)})
      line(c,leather,'M-6 7 Q0 3 6 8',1.25)
    },(v,s,t)=>{if(t>0)v[2]-=11*Math.exp(-s*s*11-(v[1]-11)**2/57)})
    muzzle(h,ink,12,-35,3.5)
    for(const k of sides){
      ear(h,sock,blush,k*22,29,1,13,29,-k*.5)
      sweep(h,fur,[[k*22,20,1,8],[k*28,14,0,7],[k*39,15,2,0]])
      sweep(h,milk,[[k*20,8,-8,6],[k*28,8,-6,4],[k*36,10,-3,0]])
    }
    const t=joint('tail',7,14,17)
    sweep(t,[fur,fur,fur,fur,fur,milk,milk,milk,milk],[[0,0,0,9],[14,1,12,13],[31,8,19,20],[47,19,22,23],[55,34,24,24],[56,49,24,22],[52,64,23,18],[44,74,22,12],[35,80,20,6],[31,88,19,0]],18)
    sweep(t,milk,[[54,54,15,10],[59,46,6,8],[60,32,2,0]])
  })

  const boss=actor(205,45,(b,joint)=>{
    const suit='#36344f',face='#ffceb0',vest='#ae632f', lapel='#534f71'
    for(const k of sides){
      foot(b,ink,16*k,k*4,9)
      sweep(b,suit,[[16*k,8,k*4,7],[16*k,13,k*4,8],[15*k,16,k*4,6],[14*k,38,0,6],[15*k,63,0,9],[16*k,78,0,11]],12)
    }
    loft(b,suit,[[61,0],[62,21,16],[69,27,21],[91,37,29],[116,44,33],[134,52,32],[148,58,27],[154,54,24],[160,34,18],[163,0]],36,c=>{
      line(c,vest,'M-27 143 L0 78 L27 143Z')
      line(c,white,'M-24 161 L0 123 L24 161Z')
      mirror(c,()=>{
        line(c,lapel,'M13 162 L39 149 L29 144 L38 138 L1 81 L23 139Z')
        for(const y of [107,122,137])starMark(c,(y-90)*.24,y,4)
      })
      line(c,gold,'M-31 115 Q-11 87 0 103',1.6)
      starMark(c,0,97,5)
    })
    for(const k of sides){
      oval(b,red,k*8,150,-27,10,6,5,k*.35)
      const a=joint('arm'+k,50*k,142,0,k*.08)
      sweep(a,[suit,suit,suit,suit,suit,white,white],[[0,10,0,0],[0,7,0,9],[0,-3,0,12],[4*k,-27,1,10],[3*k,-35,-4,9],[k,-49,-13,10],[k,-54,-16,9],[k,-54,-16,0]],14)
      paw(a,face,k,-58,-17,10)
      if(k<0){
        const book=group(a,9,-43,-18,-.13)
        block(book,'#842f37',0,0,0,5,24,17)
        block(book,milk,0,0,-2,4,22,16)
        block(book,'#9d343a',-5,0,0,1,24,17)
        const stamp=group(book,-6.1,0,0)
        stamp.rotation.y=pi/2
        block(stamp,'#9d343a',0,0,0,13,20,.5,0,c=>starMark(c,0,0,10))
      }
    }
    oval(b,red,0,150,-30,5,5,4)
    const h=joint('head',0,156,-5,.06)
    loft(h,face,[[-3,0],[-1,13,13,-4],[6,20,18,-5],[16,22,21,-3],[28,20,21],[39,18,17],[46,13,12],[49,7,7],[50,0]],32,c=>{
      mirror(c,()=>{
        eye(c,9,23,6,'#587896',.1)
        line(c,coal,'M2 29 Q10 37 18 34 Q11 34 4 26Z')
        cheeks(c,15,15,4)
      })
      line(c,ink,'M-8 6 Q-3 10 6 7 L9 9',1.5)
    })
    for(const k of sides){
      oval(h,face,21*k,17,0,5,7,4)
      sweep(h,'#877988',[[k*17,31,0,3],[k*20,28,2,5],[k*23,28,6,3],[k*27,31,8,0]])
    }
    sweep(h,'#ffbd95',[[0,24,-19,3],[0,21,-27,4],[0,17,-35,5],[0,12,-41,5],[0,9,-42,3],[0,8,-41,0]],14)
    ring(h,gold,10,23,-24,8,1.4).rotation.y=-.27
    stroke(h,gold,[[17,21,-22],[21,12,-19],[21,3,-14],[17,-1,-11]],.85)
  })

  const squid=actor(195,40,(b,joint)=>{
    const sea='#70c6bd', shirt='#b97232',shade='#377a79'
    for(const k of sides)for(const j of sides){
      const x=k*(j>0?32:14)
      sweep(b,sea,[[9*k,66,7*j,8],[k*12,51,10*j,7],[x*.8,35,13*j,6],[x*.9,26,15*j,5.5],[x*.95,15,17*j,5],[x,9,19*j,5.5],[x+k*3,6,24*j,6,5],[x+k*7,5,31*j,7,5],[x+k*11,6,37*j,5,4],[x+k*13,9,40*j,0]],14)
    }
    loft(b,shirt,[[55,0],[56,25,21],[60,26,21],[65,23,20],[85,17,16],[100,18,15],[109,20,14],[113,10],[114,0]],24,c=>{
      mirror(c,()=>line(c,'#ecaa51','M0 106 L12 113 L15 101 L5 97Z'))
      line(c,leather,'M0 108 V88',2)
    })
    loft(b,sea,[[108,9],[114,10],[124,11,12,-2],[134,14,13,-4]])
    for(const k of sides){
      const a=joint('arm'+k,k*17,103,0)
      loft(a,shirt,[[-14,0],[-13,10],[-10,10],[1,8],[6,6],[8,0]],14)
      if(k>0)sweep(a,sea,[[0,-10,0,5],[8,-22,2,5],[12,-29,2,5],[13,-35,0,5],[11,-41,-3,5],[8,-44,-5,5],[4,-47,-12,6],[1,-45,-16,4],[0,-41,-15,0]])
      else{
        sweep(a,sea,[[0,-10,0,5],[-8,-26,0,5],[-14,-34,-6,5],[-18,-33,-15,5],[-20,-28,-23,6],[-25,-26,-29,6],[-31,-29,-30,4],[-32,-33,-29,0]])
        const clarinet=group(a,-24,-27,-25,-.22)
        loft(clarinet,[coal,coal,ink,gold,ink,ink,gold,ink,ink], [[-39,0],[-39,10],[-36,10],[-29,5],[-26,4],[-15,3],[17,3],[19,3],[30,2],[34,0]],12)
        for(let y of [-20,-13,9,15])oval(clarinet,white,1,y,-3,2.3,1.7,1.5)
      }
    }
    const h=joint('head',0,126,-4,-.045)
    loft(h,sea,[[-5,0],[-4,16,14,-6],[1,23,19,-7],[8,24,21,-7],[14,19,19,-5],[19,20,20],[30,26,24,3],[44,27,25,4],[55,23,23,5],[64,15,16,5],[67,0,0,5]],36,c=>{
      line(c,shade,'M-16 7 Q-2 4 17 7 M-17 5 L-15 9 M-9 46 Q0 44 10 47 M-7 50 Q0 48 7 51',1.5)
      mirror(c,()=>{dot(c,shade,15,54,2);dot(c,shade,20,48,1.3)})
    })
    for(const k of sides){
      const q=group(h,10*k,26,-23)
      loft(q,'#67afa7',[[-14,0],[-12,6,5],[-6,9,8],[0,10,10],[7,9,8],[13,6,4],[14,0]],20,c=>{
        line(c,milk,'M-10 1 H10 V-14 H-10Z')
        dot(c,'#aa3924',-2,-4,4,7);dot(c,ink,-2,-4,2,6);dot(c,white,0,-4,1.2)
        line(c,'#67afa7','M-11 0 L11 -3 V15 H-11Z')
        line(c,shade,'M-11 0 L11 -3',1.5)
      })
    }
    sweep(h,'#80d2c3',[[0,22,-25,4],[0,18,-33,6],[0,10,-39,7],[0,2,-40,8],[0,-3,-39,7],[0,-7,-38,4],[0,-8,-38,0]],16)
  })

  const star=actor(175,46,(b,joint)=>{
    const pink='#ff8891',lime='#a9da3b',berry='#a240a9'
    for(const k of sides){
      sweep(b,[pink,pink,pink,pink,lime,lime],[[28*k,0,3*k,0],[28*k,2,3*k,8],[26*k,10,2*k,11],[23*k,23,0,15],[23*k,28,0,18],[22*k,33,0,20],[19*k,47,0,21]],16)
      const a=joint('arm'+k,34*k,91,0,k*(k>0?.42:1.44))
      sweep(a,pink,[[0,12,0,0],[0,7,0,13],[0,-4,0,17],[3*k,-19,-1,16],[6*k,-37,-6,12],[7*k,-51,-9,7],[7*k,-56,-10,4],[7*k,-58,-11,0]],16)
    }
    loft(b,lime,[[28,0],[32,24,24],[42,41,34],[55,48,39],[63,49,41],[66,48,40],[66,0]],32,c=>{
      for(const [x,y,r] of [[-31,56,10],[7,47,11],[37,40,10],[20,68,9]]){
        for(let i=0;i<5;i++)dot(c,berry,x+r*.6*Math.cos(i*1.257),y+r*.6*Math.sin(i*1.257),r*.53)
        dot(c,'#ed87b7',x,y,r*.3)
      }
    })
    loft(b,pink,[[60,46,39],[68,47,40],[77,45,38],[90,39,32],[102,32,27],[114,26,22],[120,0]],32,c=>{
      line(c,'#c5566a','M-3 76 Q0 73 3 76',1.8)
      mirror(c,()=>{dot(c,'#ed6477',28,82,2);dot(c,'#ed6477',31,78,1.4)})
    })
    for(const k of sides){
      const q=group(b,k*23,50,31.5)
      q.rotation.y=-k*.52
      for(let i=0;i<5;i++)oval(q,berry,6*Math.cos(1.257*i),6*Math.sin(1.257*i),0,5,5,2.4)
      oval(q,'#ed87b7',0,0,2.4,3,3,1)
    }
    const h=joint('head',0,100,0,.035)
    loft(h,pink,[[-9,0],[-7,34,29],[1,33,28],[13,30,25],[27,25,22],[42,18,16,1,-1],[58,12,11,3,-5],[69,9,8,6,-10],[74,6,5,8,-14],[76,3,3,8,-15],[77,0,0,8,-16]],36,c=>{
      mirror(c,()=>{
        dot(c,white,9,24,10,13)
        dot(c,ink,7,22,4,5);dot(c,white,6,24,1.6)
        line(c,'#f57889','M0 26 L19 24 Q17 38 9 37 Q0 36 0 26Z')
        line(c,'#ac475b','M0 26 L18 24',1.4)
        line(c,ink,'M3 33 Q8 37 16 34 L14 38 L7 39Z')
        cheeks(c,20,11,5)
      })
      grin(c,9,14,11);dot(c,'#e06376',-9,50,2)
    })
  })

  return { make, prince, sponge, fox, boss, squid, star }
})()
