// The orchard school and its neighbours.
'use strict'
Object.assign(window.Friends, (() => {
  const {actor,mesh,group,oval,loft,sweep,dot,line,mirror,eye,grin,paw,foot,ink,milk,gold,red,coal,sides,pi}=window.Sculpt

  const snow='#fff6e6', ginger='#f58a25', tea='#76402b'
  // Full jowls flowing into a short projected snout.
  function portrait(p,c,w,h,d,paint,snout=5){
    const q=group(p,0,0,0)
    q.scale.set(w/40,h/60,d/32)
    loft(q,c,[[-30,0,0,-4],[-29,12,11,-5],[-25,25,22,-5],[-19,34,27,-4],[-12,39,31,-2],[-6,40,32,-1],[0,39,32],[8,36,31],[16,33,28],[22,28,23],[27,20,17],[29,12,10],[30,0]],36,paint,
      (v,s,t)=>{if(t>0)v[2]-=snout*Math.exp(-s*s*8-((v[1]+8)**2)/92)})
    return q
  }
  function ears(q,c,inside){
    for(const k of sides){
      oval(q,c,k*29,23,0,10,11,7,-k*.5)
      oval(q,inside,k*29,23,-4,7,8,3.8,-k*.5)
    }
  }
  function nose(q,c,y,z,w){
    loft(q,c,[[y-4,0,0,z],[y-2,w*.6,3,z],[y+1,w,4,z],[y+3,w*.82,3,z],[y+4,0,0,z]],14)
  }
  const po=actor(195,56,(b,joint)=>{
    for(const k of sides){
      const x=k*31,z=k*8
      const shoe=foot(b,'#cf8736',x,z,16)
      shoe.scale.y=.29
      sweep(b,coal,[[x,4,z-6,14,22],[x,10,z-7,15,23],[x,15,z-2,14,16],[k*29,23,z,13],[k*27,34,z,17],[k*24,45,z,16]],16)
      for(let i=-1;i<=1;i++)oval(shoe,coal,i*7,30,-23,5,16,6)
      sweep(b,gold,[[x-16,6,z-12,2],[x-13,14,z-15,2.5],[x-7,16,z-20,2.5],[x,16,z-23,2.5],[x+7,16,z-20,2.5],[x+13,14,z-15,2.5],[x+16,6,z-12,2]],7)
      sweep(b,'#955637',[[x,27,z,16],[x,29,z,19],[x,34,z,20],[k*25,51,z,24],[k*21,60,0,23]],16)
    }
    loft(b,'#ad663b',[[32,0],[35,30,29],[42,44,40],[56,52,46,-2],[67,54,48,-3],[76,50,44,-3]],28,ctx=>{
      mirror(ctx,k=>{
        ctx.save();ctx.translate(29,k>0?51:58);ctx.rotate(.32*k)
        ctx.fillStyle=k>0?'#f5be6f':'#577e86';ctx.fillRect(-9,-9,18,18)
        ctx.setLineDash([2,2]);line(ctx,milk,'M-8 -8H8V8H-8Z',1);ctx.restore()
      })
    })
    loft(b,snow,[[66,49,45,-3],[76,55,51,-4],[88,55,52,-4],[103,52,49,-4],[117,46,42,-3],[129,38,34],[137,25,25],[143,0]],32)
    loft(b,coal,[[110,44,36],[119,48,41],[130,48,39],[139,42,34],[145,31,27],[147,0]],28)
    loft(b,red,[[64,53,48,-3],[66,56,51,-3],[72,55,51,-4],[75,56,52,-4],[79,54,51,-4]],32)
    loft(b,gold,[[66,56.3,51.4,-3],[68,56.4,51.6,-3]],32)
    for(let i=0;i<2;i++)sweep(b,red,[[14,74,-53,5,3],[17+i*4,61,-55,6,2],[21+i*14,40+i*7,-48,7,2],[22+i*14,39+i*7,-48,0]])
    oval(b,'#ed4032',15,71,-54,9,8,6,-.35)
    oval(joint('tail',0,47,38),snow,0,0,4,10,9,9)
    for(const k of sides){
      const a=joint('arm'+k,k*39,127,0), up=k>0
      sweep(a,coal,[[0,15,0,0],[0,12,0,10],[2,6,0,15],[k*5,-4,-1,17],[k*13,-15,-6,15],[k*19,-21,-15,14],[k*20,-21,-25,15],[k*22,up?-15:-23,-34,16],[k*22,up?-6:-26,-42,14],[k*22,up?3:-26,-46,10]],16)
      paw(a,coal,k*22,up?3:-26,-46,15,k*.6)
    }
    const h=joint('head',0,135,-9,-.14)
    const q=portrait(group(h,0,24,0),snow,44,58,37,ctx=>{
      mirror(ctx,k=>{
        dot(ctx,coal,17,5,11,15,-.57)
        eye(ctx,14,6,k>0?7.4:8,'#70b941',k*.1)
        dot(ctx,'#ffaf93',25,-10,5,2)
      })
      grin(ctx,-14,13,12)
    })
    ears(q,coal,'#514053');nose(q,ink,-6,-38,7)
    sweep(q,snow,[[-6,26,1,5],[0,30,1,4],[7,32,1,2],[11,35,1,0]])
  })

  const tigress=actor(195,36,(b,joint)=>{
    for(const k of sides){
      const x=k*19,z=k*10
      const shoe=foot(b,milk,x,z,9)
      for(let i=-1;i<=1;i++)oval(shoe,milk,4.6*i,4,-16,3.6,4,5)
      sweep(b,coal,[[x,8,z,7],[x,19,z,8],[x,23,z,7],[x,25,z,11],[x,32,z,12],[k*18,46,z-5,11],[k*13,62,z*.62,13],[k*10,80,0,13],[k*10,87,0,0]],16)
      for(const y of [11,19])sweep(b,gold,[[x,y,z,8],[x,y+2,z,8.4]])
    }
    loft(b,red,[[63,32,27],[69,31,26],[84,25,22],[95,18,16],[105,19,17],[117,26,22],[126,28,20],[134,20,15],[136,13,13],[144,14,14],[144,0]],28,ctx=>{
      line(ctx,gold,'M-30 69H30 M-1 65V120 L12 142',2)
      mirror(ctx,()=>{
        line(ctx,gold,'M3 75 Q21 72 15 83 Q9 89 8 83 Q7 80 11 81 M4 99 Q18 112 12 122 Q8 126 6 121 Q5 118 9 119',1.3)
        for(let i=0;i<3;i++)dot(ctx,gold,7+i*3,105+i*4,1.7,3,.8)
      })
    })
    loft(b,coal,[[90,21,18],[94,21,18],[98,20,17]],24)
    oval(b,gold,0,94,-18,5,5,2)
    for(const k of sides){
      const a=joint('arm'+k,k*24,124,0),y=k>0?-17:-39
      sweep(a,ginger,[[0,10,0,0],[0,8,0,7],[k*2,2,0,10],[k*6,-8,0,9],[k*12,-20,-3,8],[k*14,-27,-9,7],[k*14,-30,-17,8]])
      for(let i=0;i<2;i++)sweep(a,ink,[[k*(11+i*4),-4-i*8,2,2],[k*(10+i*4),-7-i*8,-9,2.5],[k*(1+i*5),-10-i*8,-11,0]])
      sweep(a,milk,[[k*14,-28,-10,8],[k*15,-29,-15,10],[k*15,-29,-20,9],[k*(k>0?19:14),(y-29)/2,-27,8],[k*(k>0?23:13),y,-34,6]])
      paw(a,ginger,k*(k>0?23:13),y,-37,9,k*.55)
    }
    const t=joint('tail',0,78,16)
    const path=[[0,0,0,6],[2,-12,17,5],[7,-28,27,5],[17,-37,36,5],[32,-38,42,5],[45,-30,44,5],[51,-17,43,5],[51,-6,40,4],[47,1,37,0]]
    sweep(t,path.slice(1).map((_,i)=>i%2?ink:ginger),path,14)
    const h=joint('head',0,143,-2,.06)
    const q=portrait(group(h,0,21,0),ginger,36,55,31,ctx=>{
      dot(ctx,milk,0,-18,32,12)
      mirror(ctx,()=>{
        line(ctx,ink,'M2 30 L12 28 L5 13Z M15 26 L28 21 L18 18 L11 14Z M38 13 L35 4 L23 1Z M40 1 L40 -7 L25 -6Z M38 -12 L36 -18 L24 -11Z')
        dot(ctx,milk,15,7,12,9,.35)
        eye(ctx,14,3,9,'#f69711',.23,'cat')
        for(let i=0;i<3;i++)dot(ctx,tea,10+i*2,-11+i%2*2,.8)
      })
      line(ctx,ink,'M0 -8V-12 Q-5 -16 -10 -13 M0 -12 Q6 -17 13 -11',1.5)
    })
    ears(q,ink,'#fdaf65');nose(q,'#7a3032',-5,-37,6)
    for(const k of sides)for(let i=0;i<2;i++)sweep(q,i?milk:ginger,[[25*k,-6-i*7,-8,11],[35*k,-8-i*8,-7,8],[48*k,-5-i*14,-4,0]])
  })

  // Crossed lapels, turned cuffs and wide weighted hems.
  function robe(b,joint,c,trim,fur,wide,staff=false){
    for(const k of sides){
      foot(b,fur,k*14,k*3,9)
      sweep(b,coal,[[k*14,7,k*3,8],[k*14,26,0,11]])
      const a=joint('arm'+k,k*19,69,0,k>0?(wide===36?-.52:wide===35?.38:-.23):0)
      sweep(a,c,[[0,11,0,0],[0,8,0,9],[k*4,0,0,11],[k*10,-12,0,12],[k*13,-18,-6,14],[k*15,-18,-16,15],[k*15,-17,-22,16],[k*15,-17,-23,0]])
      sweep(a,trim,[[k*15,-18,-18,16.3],[k*15,-17,-23,16.6],[k*15,-17,-24,0]])
      paw(a,fur,k*15,-14,-26,7,k*.4)
      if(k<0&&staff){
        sweep(a,tea,[[ -15,-69,-28,2],[-15,-18,-29,2.4],[-21,16,-33,2],[-30,40,-36,3],[-31,58,-36,3],[-39,62,-36,3],[-43,57,-36,2],[-39,52,-36,0]])
        oval(a,gold,-29,36,-36,4,3,4)
      }
    }
    loft(b,c,[[12,0],[12,wide,wide*.85],[17,wide+1,wide*.85],[38,wide-5,wide*.76],[50,22,19],[64,25,20],[74,21,17],[83,12,13],[85,0]],28,ctx=>{
      line(ctx,trim,'M-15 78 L12 48 L14 13 M16 78 L0 62',5)
      line(ctx,milk,'M-14 78 L13 48 L15 13',1.2)
      for(let j=0;j<3;j++)dot(ctx,gold,6,24+j*7,2)
    })
    loft(b,trim,[[13,wide+1,wide*.86],[16,wide+1.3,wide*.87]],28)
    loft(b,'#592e38',[[43,wide-6,wide*.74],[49,25,21],[51,24,20]],28)
    oval(b,gold,3,47,-22,4,4,2)
  }
  const shifu=actor(130,33,(b,joint)=>{
    robe(b,joint,'#92432a','#f2ac52',coal,30,true)
    const t=joint('tail',0,30,14)
    sweep(t,[tea,ginger,milk,ginger,milk,ginger,milk,ginger,milk],[[0,0,0,6],[1,-7,12,8],[6,-11,24,11],[16,-11,31,12],[28,-7,34,13],[39,1,33,13],[46,10,29,12],[49,20,25,10],[48,27,22,7],[44,34,22,0]],16)
    const q=portrait(group(joint('head',0,79,-5),0,17,0),'#c65b2e',33,48,25,ctx=>{
      mirror(ctx,()=>{
        dot(ctx,tea,16,1,10,13,-.4);eye(ctx,14,1,8,'#5caaa4',.29,'cat')
        line(ctx,milk,'M4 5 Q14 19 34 12 Q19 14 6 1Z')
      })
      dot(ctx,milk,0,-16,31,10)
      line(ctx,ink,'M-7 -17 Q0 -13 7 -17',2)
    })
    for(const k of sides){
      const ear=group(q,30*k,15,2,-.63*k)
      for(const [c,s,z] of [[milk,1,0],[tea,.77,-4],['#e69374',.54,-6]]){
        const e=group(ear,0,0,z);e.scale.set(s,s,s)
        loft(e,c,[[-10,0],[0,15,7],[15,18,8],[28,14,6],[38,7,4],[42,0]])
      }
      sweep(q,milk,[[4*k,-10,-37,4],[14*k,-8,-35,6],[28*k,-10,-31,4],[44*k,-23,-24,0]])
      sweep(q,milk,[[5*k,12,-33,3],[17*k,18,-29,4],[32*k,17,-24,3],[41*k,13,-19,0]])
    }
    sweep(q,snow,[[0,-18,-29,9],[0,-27,-31,12],[0,-42,-34,8],[3,-64,-33,0]])
    nose(q,ink,-6,-38,6)
  })
  const monkey=actor(160,35,(b,joint)=>{
    const fur='#e8a135'
    for(const k of sides){
      const x=k*20,z=k*8
      foot(b,tea,x,z,9)
      sweep(b,fur,[[x,8,z,6],[x,18,z,6],[x,27,z-3,8],[x,34,z-7,7],[k*16,44,z-2,11],[k*11,60,0,10]])
      const a=joint('arm'+k,k*18,97,0)
      const arm=k>0?[[18,-14,0,7],[28,-17,-4,7],[36,-8,-10,8],[39,4,-16,6],[38,12,-21,5]]:[[ -12,-18,0,6],[-18,-32,-4,7],[-18,-40,-11,8],[-12,-43,-21,7],[-6,-41,-27,5]]
      sweep(a,fur,[[0,9,0,0],[0,6,0,6],[k*2,0,0,9],[k*9,-9,0,8],...arm],14)
      const [u,v,w]=arm[4]
      paw(a,tea,u,v,w,8,k*1.7)
      if(k>0)for(const s of sides)sweep(a,tea,[[u+s*3,v+2,w,3],[u+s*5,v+11,w,2.6],[u+s*8,v+17,w,2],[u+s*8,v+19,w,0]])
    }
    loft(b,fur,[[50,17,15],[68,15,14],[78,16,14],[92,23,18],[99,22,17],[105,13,12],[114,11,10]],22,ctx=>dot(ctx,milk,0,88,13,22))
    loft(b,gold,[[37,0],[39,23,19],[44,28,22],[55,26,20],[65,19,16]],22)
    loft(b,red,[[59,24,20],[66,20,17],[68,17,16]])
    sweep(b,red,[[8,64,-18,5,3],[13,53,-24,5,2],[21,34,-23,6,2],[22,33,-23,0]])
    const curl=joint('tail',0,49,14)
    const bend=new THREE.CatmullRomCurve3([[0,0,0],[-8,-10,14],[-35,-8,21],[-63,2,18],[-78,30,14],[-74,53,12],[-56,64,10],[-41,57,9],[-42,43,7],[-53,40,6],[-59,47,6],[-56,51,5]].map(v=>new THREE.Vector3(...v)))
    sweep(curl,fur,bend.getPoints(42).map((v,i)=>[v.x,v.y,v.z,Math.min(5.5,(42-i)*2)]),12)
    const q=portrait(group(joint('head',0,105,-5,.15),0,20,0),fur,31,48,25,ctx=>{
      mirror(ctx,()=>{
        dot(ctx,'#633635',13,4,17,18,.3);eye(ctx,13,6,8.7,'#af5c24',.06)
      })
      dot(ctx,'#ffd799',0,-13,24,13);grin(ctx,-10,16,15)
    })
    for(const k of sides){
      oval(q,fur,k*36,1,1,12,14,7);oval(q,'#e78d64',k*37,1,-4,8,10,4)
      sweep(q,fur,[[3*k,23,0,10],[6*k,31,0,8],[14*k,38,0,4],[22*k,37,0,0]])
    }
    nose(q,tea,-5,-37,5)
  })
  const oogway=actor(165,40,(b,joint)=>{
    const moss='#99ac56'
    robe(b,joint,'#277259',gold,moss,36,true)
    const shell=group(b,0,58,17,-.04)
    shell.rotation.x=.27
    oval(shell,'#d69a49',0,0,2,43,51,20)
    oval(shell,'#6b392c',0,0,8,41,48,26)
    for(let i=0;i<6;i++){
      const a=i*pi/3
      oval(shell,'#99522c',24*Math.sin(a),28*Math.cos(a),24,12,16,6,-a)
    }
    oval(shell,'#ae6738',0,0,31,17,20,5)
    sweep(b,moss,[[0,72,-3,16],[0,87,-5,14],[0,101,-7,11],[0,115,-15,10],[0,127,-21,12],[0,138,-29,14]],20)
    for(let i=0;i<3;i++)oval(b,'#859548',0,103+i*6,-9-i*3,11,3,12)
    const q=portrait(group(joint('head',0,129,-26,.08),0,11,-6),moss,29,45,27,ctx=>{
      dot(ctx,'#e2d88a',0,-13,39,13)
      mirror(ctx,()=>{
        eye(ctx,16,4,9,'#a27235',-.17,'',.68)
        line(ctx,'#656538','M8 -2 Q15 -8 26 -1 M8 17 Q15 22 22 17',1.4)
        dot(ctx,tea,5,-5,1,2)
      })
      line(ctx,ink,'M-15 -10 Q1 -19 17 -9',1.8)
    },9)
    for(const k of sides)sweep(q,milk,[[k*5,11,-29,0],[k*13,16,-27,4],[k*21,15,-23,3],[k*33,7,-20,0]])
  })
  const sugar=actor(150,34,(b,joint)=>{
    robe(b,joint,'#88417f','#f8bc77',milk,35)
    oval(joint('tail',0,30,25),snow,0,0,2,9,9,9)
    const q=portrait(group(joint('head',0,78,-3,.09),0,19,0),snow,32,45,26,ctx=>{
      mirror(ctx,()=>{
        eye(ctx,15,4,7.5,'#8e5739',-.04,'lash')
        dot(ctx,'#ffac99',24,-9,6,3)
      })
      grin(ctx,-12,9,10);line(ctx,'white','M-3 -11H3V-16H-3Z')
    })
    oval(q,'#827181',9,27,12,20,16,17)
    sweep(q,tea,[[-17,20,10,2],[39,39,10,2]])
    oval(q,red,38,39,10,5,5,5)
    for(const k of sides){
      const e=group(q,20*k,18,4,k>0?-.22:.56)
      for(const [c,s,z] of [[milk,1,0],['#ffb3ab',.69,-4]]){
        const ear=group(e,0,0,z);ear.scale.setScalar(s)
        loft(ear,c,[[0,6,4],[19,10,6],[36,11,6],[48,8,5,-3],[54,4,3,-6],[56,0,0,-9]])
      }
      const ring=mesh(q,new THREE.TorusGeometry(11,1.15,6,28),tea,15*k,3,-36)
      ring.rotation.y=-k*.35
    }
    sweep(q,tea,[[-5,3,-37,1],[5,3,-37,1]])
    nose(q,'#d86468',-6,-38,4)
    const candy=group(b.children.find(o=>o.name==='arm-1'),-16,-14,-31,.33)
    sweep(candy,tea,[[0,-9,0,1],[0,38,0,1]])
    const shape=new THREE.Shape()
    for(let i=0;i<=10;i++){
      const a=i*pi/5,r=i%2?7:14
      shape[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a))
    }
    mesh(candy,new THREE.ExtrudeGeometry(shape,{depth:2,bevelSegments:2,bevelSize:1,bevelThickness:1}),'#ff990e',0,40,0)
    oval(candy,'#fff289',0,41,-1,5,5,1)
  })

  const jade='#45ae69', lime='#9bd738'
  const viper=actor(125,42,(b,joint)=>{
    const tip=joint('tail',39,10,0)
    sweep(tip,jade,[[15,31,0,0],[18,22,0,3],[16,11,0,5],[10,3,0,7],[0,0,0,8],[-3,0,0,0]],16)
    const coil=[[39,10,-4,0],[39,10,-2,8]]
    for(let i=0;i<=60;i++){
      const a=i*pi/15,r=39-i*.43
      coil.push([r*Math.cos(a),Math.max(10,6+i*.63),r*Math.sin(a),Math.min(11,8+i*.25)])
    }
    sweep(b,coil.slice(1).map((_,i)=>i%6===1?'#75c970':jade),coil,16)
    loft(b,jade,[[38,11,11,0,13],[48,11,11,0,12],[56,10,11,0,7],[65,9,10,0,-2],[74,9,10,0,-9],[83,9,10,-2,-11],[91,10,11,-5,-8],[98,11,11,-8,-3],[106,12,12,-10]],24)
    sweep(b,'#ffe799',[[13,39,-9,6,3],[11,48,-9,6,3],[6,56,-9,6,3],[-2,65,-8,5,3],[-9,74,-8,5,3],[-11,83,-10,5,3],[-8,91,-14,6,3],[-3,98,-17,7,3],[0,103,-20,7,3]])
    const q=portrait(group(joint('head',0,99,-11,.17),0,6,-5),'#82ce54',29,34,24,ctx=>{
      dot(ctx,'#fff1b3',0,-15,40,12)
      mirror(ctx,()=>{
        eye(ctx,17,6,11,'#098a7b',.2,'cat',1.25)
        dot(ctx,'#295333',4,-4,1.2,2)
        dot(ctx,'#f89d76',24,-9,4,2)
      })
      line(ctx,ink,'M-16 -10 Q0 -21 18 -8',2)
    })
    for(const k of sides){
      const flower=group(q,k*24,21,0,-k*.5)
      for(let i=-2;i<=2;i++)oval(flower,i%2?'#fb578e':'#ffa4bb',i*5,5-Math.abs(i)*2,-Math.abs(i)*3,5,12,5,-i*.63)
      oval(flower,gold,0,0,-8,6,5,5)
    }
  })
  const mantis=actor(95,29,(b,joint)=>{
    const green='#358849'
    sweep(b,green,[[0,22,37,0],[0,22,31,8],[0,25,20,12],[0,29,10,11],[0,32,0,8],[0,40,-6,5],[0,48,-10,6],[0,55,-13,9],[0,62,-14,6]],16)
    for(const k of sides){
      oval(b,lime,k*5,34,18,7,5,20,k*.22).rotation.x=.29
      for(let i=0;i<=1;i++){
        const x=k*(22+i*8),z=i*31-12
        sweep(b,green,[[0,30,i*15,4],[x*.64,39,z,3],[x*.85,41,z,2],[x,5,z+2,1.3],[x,1.6,z,1.6],[x,1,z-7,0]],8)
      }
      const a=joint('arm'+k,6*k,53,-12,k*.13)
      sweep(a,green,[[0,0,0,3],[12*k,-10,-4,2],[16*k,-11,-6,2],[24*k,5,-10,3],[27*k,11,-12,3]])
      sweep(a,lime,[[25*k,7,-12,2],[28*k,12,-12,4],[34*k,8,-14,5],[38*k,-1,-15,4],[39*k,-11,-16,0]])
      for(let i=0;i<3;i++)sweep(a,milk,[[k*(31+i*2),5-i*4,-14,2],[k*(26+i*3),3-i*4,-14,0]],6)
    }
    const h=joint('head',0,58,-15,-.11)
    loft(h,lime,[[-3,0],[0,6,7],[6,14,11],[11,21,12],[18,23,12],[24,19,10],[27,10,7],[28,0]],28,ctx=>{
      mirror(ctx,()=>{dot(ctx,'#f0ec68',12,16,10,11);eye(ctx,11,16,7,'#df7214',.32,'cat',1.26)})
      grin(ctx,6,6,6)
    })
    for(const k of sides)sweep(h,ink,[[k*5,25,0,1.4],[k*7,34,1,1],[k*12,41,1,1],[k*19,42,0,.2]],7)
  })
  const hat=actor(195,29,(b,joint)=>{
    for(const k of sides){
      const x=k*12,z=k*7
      sweep(b,coal,[[x,2,z,2],[x,31,z+4,2],[x,35,z+5,3],[x,38,z+4,2],[x,71,0,3]])
      for(let i=-1;i<=1;i++)sweep(b,coal,[[x,3,z,2.5],[x+i*4,2,z-6,2],[x+i*7,1,z-15,1],[x+i*8,.4,z-18,0]],7)
      sweep(b,coal,[[x,54,0,6],[x,60,0,7],[x,63,0,10],[x,75,0,12],[x*.7,87,0,11]])
      const a=joint('arm'+k,k*19,111,0,k>0?.45:.21)
      for(let i=0;i<5;i++){
        const wing=group(a,3*k,-7,0,k*(.32+i*.25))
        sweep(wing,[snow,snow,'#98a6be',coal,coal],[[0,8,0,4],[0,-9,0,10,7],[0,-23,1,9,5],[0,-34,3,8,4],[1,-45-i*2,5,5,3],[k*8,-52-i*2,6,0]],12)
      }
      oval(a,snow,k*10,-10,-2,19,15,9,k*.6)
    }
    loft(b,snow,[[71,0],[78,20,17],[89,24,22],[101,27,23],[113,23,20],[120,16,14],[126,8,8],[129,0]])
    oval(b,coal,0,74,0,20,10,17)
    loft(b,'#364560',[[76,20,17],[82,24,20],[85,24,22]])
    sweep(b,snow,[[0,114,0,13],[0,129,0,8],[0,143,-4,6],[0,152,-10,6],[0,161,-12,8]],16)
    const tail=joint('tail',0,87,13)
    for(let i=-1;i<=1;i++)sweep(tail,coal,[[0,0,0,6],[i*6,-4,12,8,5],[i*10,-9,25,6,4],[i*14,-19,40,0]])
    const h=joint('head',0,155,-10,.07)
    loft(h,snow,[[-2,0],[0,10,12],[6,16,16],[12,18,17],[19,15,15],[26,0]],24,ctx=>mirror(ctx,()=>eye(ctx,8,10,5.8,'#dc881c',.07,'',1.2)))
    sweep(h,gold,[[0,6,-13,7,5],[0,5,-22,6,4],[0,3,-43,0]])
    const brim=group(h,0,23,0,-.13);brim.rotation.x=-.07
    loft(brim,'#d9953d',[[-3,0],[-2,43],[0,47],[3,43],[12,22],[21,6],[23,0]],36)
    loft(brim,'#ffce63',[[-2,45],[0,48],[2,45]],36)
    oval(brim,red,0,21,0,6,4,6)
  })
  const bao=actor(165,45,(b,joint)=>{
    const pink='#ffb199',hoof='#703844'
    for(const k of sides){
      const x=k*20
      foot(b,hoof,x,k*5,10)
      sweep(b,tea,[[x,10,k*5,9],[x,16,k*5,13],[x,29,0,17],[x,39,0,15]])
      const a=joint('arm'+k,k*30,87,0)
      sweep(a,pink,[[0,0,0,11],[k*10,-7,0,11],[k*16,-20,-4,10],[k*(k>0?19:16),-24,-13,10],[k*(k>0?14:11),-23,-25,9],[k*4,-23,-37,8]])
      sweep(a,'#407e85',[[-3*k,11,0,0],[0,7,0,10],[k*5,1,0,13],[k*11,-10,0,12]])
      for(const i of sides)oval(a,hoof,k*4+i*3,-22,-43,5,6,8)
    }
    loft(b,'#418690',[[20,0],[23,30,24],[36,41,35],[52,44,40,-2],[71,40,35],[86,34,30],[97,20,22],[103,0]],28,ctx=>{
      line(ctx,milk,'M-32 23L-24 83L-21 98H-16V84H16V98H21L24 83L32 23Z')
      line(ctx,gold,'M-30 30H30',3)
    })
    // The basket travels with the left mitten.
    const tray=group(b.children.find(o=>o.name==='arm-1'),30,-25,-49)
    loft(tray,'#d18b41',[[0,0],[1,27],[19,27],[19,0]],28)
    for(const y of [2,9,17])loft(tray,'#ffcd78',[[y,28],[y+2,28]],28)
    for(const [x,z] of [[-11,6],[11,6],[0,-10]]){
      loft(group(tray,x,18,z),snow,[[0,9],[4,11],[8,10],[12,5],[14,3],[15,0]],14,null,(v,s,t)=>{v[1]+=Math.cos(6*Math.atan2(s,t))*.85})
    }
    const q=portrait(group(joint('head',0,95,-6,-.08),0,21,0),pink,38,51,32,ctx=>{
      mirror(ctx,()=>{
        eye(ctx,16,6,6.5,'#833e25',-.12);dot(ctx,'#fa736d',26,-7,7,4)
      })
      grin(ctx,-13,13,14)
    })
    oval(q,'#ff7b72',0,-5,-37,12,8,6)
    for(const k of sides){
      oval(q,'#923342',k*5,-5,-42,2.5,4,1.6)
      sweep(q,'#ec7d70',[[22*k,12,0,7],[33*k,21,0,10],[43*k,19,-2,8],[53*k,9,-5,0]])
    }
    loft(q,milk,[[21,27,23],[33,27,24],[35,0]])
    loft(q,snow,[[29,20,20],[34,33,28],[42,37,31],[51,32,26],[56,21,18],[57,0]],36,null,(v,s,t)=>{const r=1+.06*Math.cos(Math.atan2(s,t)*9);v[0]*=r;v[2]*=r})
    sweep(joint('tail',0,41,30),pink,[[0,0,0,3],[5,3,10,2],[6,10,14,2],[0,13,14,2],[-5,9,14,2],[0,4,14,2],[4,8,14,0]])
  })
  return { po, tigress, shifu, monkey, oogway, sugar, viper, mantis, hat, bao }
})())

