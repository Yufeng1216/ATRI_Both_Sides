// Neighbours of the market and temple.
'use strict'
Object.assign(window.Friends, (() => {
  const {actor,mesh,group,oval,loft,sweep,dot,line,mirror,eye,grin,paw,foot,ink,milk,gold,red,coal,sides,pi}=Sculpt
  const white='#fffaf0', blush='#ff8d7c', sun='#ffce38', leather='#85412b'
  const {boxy,block,ring,stroke,cheeks,starMark,ear,muzzle}=Sculpt

  const lucky=actor(135,39,(b,joint)=>{
    const ginger='#f99723', soot='#493646'
    loft(b,white,[[0,0],[1,29,23],[6,36,28],[17,39,30],[32,37,29],[49,31,24],[66,24,20],[72,0]],28,c=>{
      dot(c,soot,30,24,12,12);dot(c,ginger,-25,42,10,14)
    })
    oval(b,ginger,-19,31,20,16,20,10,-.5)
    for(const k of sides){
      const q=group(b,k*23,8,-19)
      oval(q,white,0,0,0,14,9,14)
      for(let i=-1;i<=1;i++)oval(q,white,i*6,-1,-10,5,6,6)
    }
    const t=joint('tail',-14,13,19)
    sweep(t,[white,white,white,ginger,ginger,soot,soot],[[0,0,0,7],[-12,-4,12,8],[-26,0,16,9],[-34,10,15,9],[-36,20,11,9],[-33,28,6,9],[-29,32,3,7],[-26,35,1,0]],14)
    loft(b,red,[[55,26,22],[57,30,25],[64,29,24],[68,25,20]])
    oval(b,sun,0,55,-27,11,11,10)
    oval(b,ink,0,54,-37,2.8,2.8,1)
    stroke(b,leather,[[0,53,-37],[0,46,-33]],1.2)
    oval(b,white,4,60,-35,2.8,1.7,1,.5)
    const h=joint('head',0,65,0,-.08)
    loft(h,white,[[-3,0],[-1,17,14],[4,29,22],[12,37,28],[21,40,30],[29,39,30],[39,34,28],[48,28,23],[54,17,14],[56,0]],36,c=>{
      dot(c,ginger,25,49,18,17);dot(c,soot,-23,54,17,17)
      mirror(c, k=>{
        if(k>0)eye(c,15,28,9.4,'#e58d18',-.1,'lash')
        else line(c,ink,'M7 25 Q15 37 24 26 Q16 30 7 23')
        cheeks(c,25,16,5)
        line(c,soot,'M29 20 L39 23 M30 15 L38 13',1.5)
      })
      grin(c,14,9,8)
    })
    muzzle(h,'#c34b43',20,-31,3)
    for(const k of sides)ear(h,k>0?ginger:soot,blush,24*k,42,0,13,24,-k*.37)
    const coin=group(b,-14,27,-33,-.36)
    oval(coin,'#df8d16',0,0,0,18,29,5)
    oval(coin,sun,0,0,-2,16,27,5)
    for(let i=-1;i<=1;i++)block(coin,'#cb7414',0,i*10,-6.5,9,2,1)
    const a=joint('arm1',30,50,-5,-.24)
    a.rotation.x=-.34
    sweep(a,[white,soot,white,white,white],[[0,0,0,10],[9,4,-8,12],[16,14,-12,12],[18,25,-14,11],[17,34,-16,11],[16,40,-17,0]],16)
    oval(a,white,16,37,-17,13,14,10)
    oval(a,blush,16,34,-27,6,4,1)
    for(let i=-1;i<=1;i++)oval(a,blush,16+i*6,43-2*i*i,-26,2,3,1,-.36*i)
    const l=joint('arm-1',-24,50,-6)
    sweep(l,white,[[0,5,0,0],[-3,1,0,10],[-10,-6,-11,11],[-10,-7,-23,10],[-6,-6,-30,9]])
    paw(l,white,-4,-5,-34,10,-.4)
  })

  const steel='#8796b0', cobalt='#2759ac', porcelain='#f6f7ff', brass='#eaa146'
  function lens(p,x,y,z,r,c=steel){
    const q=group(p,x,y,z)
    q.scale.setScalar(r/10)
    oval(q,coal,0,0,0,12,12,7)
    ring(q,c,0,0,-4,10,1.6)
    oval(q,'#131630',0,0,-4,9,9,5)
    oval(q,'#3683b4',0,-3,-8,6,4,1)
    oval(q,white,3,4,-8,3,3,1.3)
    oval(q,'#90f5fe',-4,-2,-9,1.5,1.5,1)
    return q
  }

  const droid=actor(155,49,(b,joint)=>{
    const ice='#c2cfe1'
    loft(b,[steel,steel,coal,porcelain,porcelain,steel],[[28,0],[28,22],[36,32],[39,33],[101,33],[104,32],[104,0]],28)
    for(const k of sides){
      block(b,cobalt,8*k,92,-32,6,5,1.7)
      block(b,ice,7*k,62,-32,5,14,1.8)
      block(b,steel,7*k,62,-34,3,11,1)
      for(let i=0;i<3;i++){
        const p=group(b,0,0,0)
        p.rotation.y=k*(.83+i*.74)
        block(p,ice,0,69,-32,8,26,1.7)
        block(p,porcelain,0,70,-34,7,23,1.3)
        if(i===0)for(let j=0;j<3;j++)block(p,j===1?steel:cobalt,0,56+j*10,-35,6,2,1)
      }
      const leg=group(b,k*42,0,5)
      loft(leg,porcelain,[[14,7,11],[32,6,9],[63,5,9,-4],[78,8,13,-5],[93,9,13,-5],[99,7,9,-5],[102,0,0,-5]],16,null,(v,s)=>v[0]*=1+.35*(1-Math.abs(s)))
      const hub=group(leg,0,88,-5)
      hub.rotation.y=-k*pi/2
      oval(hub,cobalt,0,0,-7,11,11,4)
      ring(hub,ice,0,0,-10,9,1.7)
      stroke(leg,cobalt,[[6*k,27,1],[6*k,48,-1],[6*k,70,-4]],2.8)
      stroke(leg,coal,[[-4*k,47,4],[-8*k,33,13],[-7*k,21,16],[-2*k,15,12]],2)
    }
    block(b,cobalt,0,82,-33,14,2,2)
    block(b,cobalt,0,44,-33,13,2.3,2)
    block(b,porcelain,0,69,33,15,24,2)
    for(const y of [59,68,77])block(b,steel,0,y,35,11,2,1)
    block(b,steel,0,26,-12,7,11,8)
    for(let i=-1;i<=1;i++){
      const q=group(b,42*i,0,i?6:-19)
      loft(q,[coal,coal,steel,porcelain,porcelain,porcelain],[[0,0],[0,10,20],[4,10,20],[5,12,23],[9,12,22],[22,9,14],[22,0]],16,null,boxy(.29))
      block(q,cobalt,0,10,-21,6,2,1)
    }
    // All rim bands clear the shoulders throughout a full revolution.
    const h=joint('head',0,104,0)
    loft(h,[coal,steel,steel,ice,cobalt,ice,ice,ice,ice,cobalt],[[0,0],[0,32],[2,35],[5,35],[6,34],[10,34],[17,33],[25,29],[32,22],[37,13],[39,0]],32)
    for(let i=1;i<=9;i++){
      const q=group(h,0,0,0)
      q.rotation.y=i*pi/5
      block(q,cobalt,0,16,-32,8,4,1.8).rotation.x=.27
      block(q,i%2?cobalt:porcelain,0,29,-25,5,5,2).rotation.x=.75
    }
    block(h,cobalt,0,21,-29,13,12,5).rotation.x=.36
    lens(h,0,22,-34,10,porcelain).rotation.x=.22
    oval(h,'#fa533f',16,13,-30,4,4,4)
    oval(h,gold,0,38,0,9,3,9)
    stroke(h,coal,[[13,31,8],[13,53,8]],1.3)
    oval(h,red,13,54,8,2.6,2.6,2.6)
  })

  const trader=actor(125,37,(b,joint)=>{
    const rust='#99502d', lining='#632f26',belt='#522b25'
    for(const k of sides)foot(b,belt,15*k,2*k,10)
    loft(b,rust,[[5,0],[5,37,28],[10,37,28],[22,33,25],[40,27,21],[47,30,22],[53,27,21],[67,29,21],[77,23,18],[83,0]],36,c=>{
      line(c,lining,'M-4 6 L3 45 L-8 80',4)
      line(c,'#d48846','M-35 11 H35',3)
      line(c,belt,'M-24 78 L26 40',11)
      for(let i=-2;i<=2;i++){
        c.save();c.translate(i*9,59-i*6.8);c.rotate(-.65)
        c.fillStyle=brass;c.fillRect(-2.8,-6,5.6,12)
        c.fillStyle=milk;c.fillRect(-2.8,2,5.6,2);c.restore()
      }
    },(v,s,t)=>{
      const f=Math.max(0,42-v[1])*.08*Math.sin(8*Math.atan2(s,t))
      v[0]+=s*f;v[2]-=t*f;v[1]+=f*.6
    })
    loft(b,belt,[[37,29,23],[44,29,23]])
    block(b,brass,0,40,-23,6,5,2)
    const pack=group(b,3,48,24,.12)
    block(pack,'#c78843',0,0,0,23,21,12)
    block(pack,leather,0,9,10,23,8,4)
    block(pack,gold,0,4,14,4,4,1)
    ring(pack,steel,-10,23,1,9,3)
    stroke(pack,coal,[[5,14,0],[13,33,0]],4)
    block(pack,steel,14,31,0,8,4,4,-.4)
    for(const k of sides){
      const a=joint('arm'+k,23*k,65,1,k*.18)
      sweep(a,[rust,rust,rust,rust,'#cb793e',lining],[[0,7,0,0],[0,3,0,9],[k*3,-9,0,11],[k*4,-17,-4,12],[k*5,-23,-10,14],[k*5,-26,-13,14],[k*5,-26,-13,0]],14)
      paw(a,coal,k*5,-29,-15,8)
    }
    loft(b,'#c65c31',[[69,23,20],[73,33,27],[79,32,26],[84,27,22],[85,0]],24,null,(v,s)=>v[1]+=s*4)
    sweep(b,'#b54626',[[17,78,0,6],[24,72,12,6],[32,66,17,6,3],[39,51,18,7,3],[43,45,15,0]])
    const h=joint('head',0,80,0,.08)
    loft(h,rust,[[-6,0],[-4,26,22],[5,31,26],[18,30,27],[30,24,23,4],[39,17,18,10],[45,11,11,21],[45,0,0,30]],32,c=>{
      line(c,lining,'M0 38 Q29 24 23 6 Q20 -3 0 -3 Q-20 -3 -23 6 Q-29 24 0 38')
      line(c,'#130f20','M0 34 Q25 23 21 7 Q18 0 0 0 Q-18 0 -21 7 Q-25 23 0 34')
      mirror(c,()=>{
        dot(c,'#9f491d',10,16,6,7)
        dot(c,'#ffaf21',10,16,5,6)
        dot(c,'#fff49a',10,17,3,4)
      })
    },(v,s,t)=>{if(t>0)v[2]-=t*(7*Math.exp(-((Math.hypot(s,(v[1]-16)/26)-.78)**2)/.04)+3*s*s)})
    sweep(h,rust,[[0,36,10,12],[0,43,23,10],[2,44,34,7],[6,35,45,0]])
  })

  const roller=actor(120,35,(b,joint)=>{
    const orange='#ff751d'
    const ball=group(b,0,39,0,-.09)
    loft(ball,porcelain,Array.from({length:21},(_,i)=>[-39*Math.cos(pi*i/20),39*Math.sin(pi*i/20)]),32)
    for(let i=0;i<5;i++){
      const q=group(ball,0,0,0)
      if(i<4)q.rotation.y=i*pi/2
      else q.rotation.x=i===4?pi/2:-pi/2
      ring(q,orange,0,0,-33,18,3.5)
      oval(q,steel,0,0,-37,8,8,3)
      block(q,coal,0,0,-40,1.8,6,.8,.42)
      for(const k of sides)oval(q,orange,11*k,0,-37,2,2,1.5)
    }
    const h=joint('head',0,75,0,.13)
    loft(h,[coal,steel,orange,porcelain,porcelain,porcelain,porcelain,orange], [[-3,0],[-1,23],[2,26],[6,26],[11,25],[19,22],[25,16],[29,10],[30,0]],28)
    lens(h,4,17,-21,10)
    oval(h,coal,-12,11,-21,4,4,3)
    oval(h,'#5aeaff',-12,11,-24,2,2,1)
    stroke(h,coal,[[-10,26,5],[-10,44,5]],1.1)
    oval(h,orange,-10,45,5,2.5,2.5,2.5)
    for(const k of sides){
      const a=joint('arm'+k,k*36,50,0,k>0?.66:.18)
      sweep(a,steel,[[0,0,0,5],[6*k,0,0,5],[12*k,-4,-1,3],[14*k,-14,-4,3],[14*k,-19,-9,3]])
      oval(a,orange,k*14,-20,-10,5,5,5)
      for(const j of sides)sweep(a,coal,[[k*14,-21,-10,2],[14*k+j*5,-24,-12,2],[14*k+j*5,-29,-15,2],[14*k+j*2,-31,-17,0]],7)
    }
  })

  const bean=actor(135,35,(b,joint)=>{
    const copper='#b96136', patina='#32988a'
    for(const k of sides){
      foot(b,'#364258',k*15,3*k,11)
      loft(group(b,15*k,0,3*k),[steel,coal,brass,coal],[[8,8],[16,7],[20,7],[23,8],[33,8]],12)
    }
    loft(b,copper,[[21,0],[24,17,15],[32,27,22],[46,32,26],[61,32,25],[73,28,23],[80,22,19],[82,0]],28,c=>{
      dot(c,'#ffcd80',0,54,20,28)
      line(c,leather,'M-2 27 C-12 48 12 58 1 79',2.4)
    })
    oval(b,brass,1,51,-26,9,9,4)
    block(b,leather,1,51,-30,5,1.3,.8,.8)
    const t=joint('tail',0,58,22)
    stroke(t,gold,[[0,0,0],[0,0,31]],4)
    for(const k of sides)ring(t,sun,k*13,0,30,12,3.7)
    oval(t,brass,0,0,30,7,7,5)
    for(const k of sides){
      const a=joint('arm'+k,k*28,69,0,k*(k>0?.52:.21))
      oval(a,brass,0,0,0,9,9,9)
      const path=[]
      for(let i=0;i<=10;i++)path.push([k*5*Math.sin(i*.28),-i*2.6,-i*i*(k>0?.08:.18),i%2?7:5])
      sweep(a,Array.from({length:10},(_,i)=>i%2?steel:coal),path,12)
      paw(a,gold,2*k,-28,k>0?-9:-20,9)
    }
    const h=joint('head',0,77,0,-.1)
    loft(h,copper,[[-6,0],[-4,21,18],[1,29,23],[11,33,25],[21,32,25],[30,26,22],[36,16,16],[37,0]],28,c=>{
      line(c,ink,'M-6 3 Q-2 5 5 3',1.6)
    })
    for(const k of sides){
      const q=group(h,k*14,16,-23)
      q.rotation.y=-k*.26
      lens(q,0,0,0,11,gold)
      block(q,leather,0,12,-6,10,2,2,k*.12)
      oval(h,brass,31*k,14,0,5,8,8)
    }
    loft(h,[leather,gold,patina,patina,patina],[[28,30,24],[30,32,25],[33,31,25],[40,23,21],[46,13,12],[48,0]],20,null,(v,s,t)=>v[1]+=2*Math.cos(Math.atan2(s,t)*6))
    oval(h,gold,0,51,0,5,6,5)
  })

  const lamp=actor(160,40,(b,joint)=>{
    const paper='#ef392a', lacquer='#372234'
    for(const k of sides){
      const x=16*k
      foot(b,lacquer,x,3*k,9).scale.y=.62
      sweep(b,[gold,milk,milk],[[x,6,3*k,8],[x,10,3*k,8],[x,25,0,6],[x,31,0,7]])
      const a=joint('arm'+k,42*k,76,0,k*(k>0?1.18:.49))
      sweep(a,[paper,paper,paper,gold,lacquer],[[0,6,0,0],[0,1,0,7],[4*k,-12,-2,8],[5*k,-24,-7,10],[5*k,-26,-8,10],[5*k,-28,-9,9]])
      paw(a,white,5*k,-32,-11,9)
    }
    const h=joint('head',0,79,0,-.05)
    const ribs=[29,36,42,46,48,49,49,48,45,40,34,28]
    const rings=[[-54,0]]
    ribs.forEach((r,i)=>{
      const y=i*10-54
      if(i>0&&i<11){
        const back=mesh(h,new THREE.TorusGeometry(r+1.1,.68,5,32,pi),'#c62f24',0,y+1,0)
        back.rotation.x=pi/2
      }
      rings.push([y,r],[y+1,r+1.3],[y+2,r+.8])
    })
    rings.push([59,0])
    loft(h,paper,rings,36,c=>{
      for(let y=-53;y<58;y+=10)line(c,'#d42c23','M-49 '+y+' h98',1.35)
      mirror(c,()=>{
        eye(c,18,12,11,'#ffad29',-.06,'lash',1.08)
        cheeks(c,32,-1,7)
        dot(c,sun,34,26,2.7)
      })
      grin(c,-6,17,15)
      dot(c,milk,0,-36,12);starMark(c,0,-36,10,'#e8481e')
    })
    for(const k of sides){
      const rim=group(h,0,k>0?54:-52,0)
      loft(rim,[lacquer,lacquer,gold,lacquer,lacquer],[[-6,0],[-6,31],[-2,32],[1,32],[6,30],[6,0]],24)
    }
    ring(h,lacquer,0,68,0,10,2.8)
    stroke(h,gold,[[25,57,-8],[34,56,-9],[41,49,-11],[43,41,-12]],1.6)
    loft(group(h,43,40,-12),[gold,gold,red,sun],[[-12,0],[-12,5],[-3,3],[0,4],[4,0]],10)
  })

  const tower=actor(205,36,(b,joint)=>{
    const sky='#428dd5', ice='#b4daef'
    for(const k of sides){
      foot(b,sky,14*k,3*k,9)
      stroke(b,steel,[[14*k,7,3*k],[13*k,38,0]],5)
      const a=joint('arm'+k,k*19,105,0,k*(k>0?.29:.87))
      sweep(a,[porcelain,porcelain,ice,sky,porcelain],[[0,6,0,0],[0,2,0,8],[4*k,-20,0,7],[6*k,-30,-6,10],[6*k,-34,-8,10],[6*k,-36,-9,7]],12)
      paw(a,white,k*6,-41,-10,8)
    }
    const profile=[[27,0],[27,35],[32,35],[55,29],[78,23],[100,21],[115,17],[122,14],[123,0]]
    loft(b,porcelain,profile,24)
    // Two families of spiralling struts follow the flared skirt.
    for(let i=0;i<8;i++)for(const k of sides){
      stroke(b,ice,profile.slice(1,-1).map(([y,r])=>{
        const a=i*pi/4+k*(y-30)*.018
        return [r*Math.sin(a),Math.max(33,y),-r*Math.cos(a)]
      }),1.6,6)
    }
    loft(b,sky,[[26,0],[26,36],[31,37],[33,36],[33,0]],24)
    loft(b,sky,[[74,25],[77,27],[84,25],[86,23]])
    starMark3D(b,0,80,-26,8)
    const h=joint('head',0,120,0,-.12)
    loft(h,porcelain,[[-6,0],[-4,18],[4,33],[8,37],[13,35],[26,34],[36,31],[42,23],[44,0]],32,c=>{
      mirror(c,()=>{
        eye(c,13,23,7.7,'#4195c9',.04,'',1.12)
        cheeks(c,23,13)
      })
      dot(c,ink,0,14,3,3.2);dot(c,blush,0,13,1.8,1.2)
    })
    loft(h,[steel,sky,ice],[[3,33],[5,38],[9,38],[11,35]],28)
    for(let i=0;i<12;i++){
      const q=group(h,0,0,0)
      q.rotation.y=i*pi/6
      block(q,i%2?sun:ice,0,36,-30,5,2,1.5).rotation.x=.4
    }
    loft(h,[steel,sky,porcelain,ice,steel,white],[[41,11],[47,16],[50,17],[55,13],[57,5],[74,3],[84,1]],20)
    oval(h,red,0,83,0,4,4,4)
  })
  function starMark3D(p,x,y,z,r){
    const q=group(p,x,y,z)
    for(let i=0;i<5;i++){
      const a=i*2*pi/5
      sweep(q,sun,[[0,0,0,r*.5],[Math.sin(a)*r,Math.cos(a)*r,0,0]],6)
    }
  }

  const songyan=actor(155,42,(b,joint)=>{
    const slate='#454963', jade='#2d9f80', leaf='#a6cf55', twig='#65372f'
    for(const k of sides){
      oval(b,slate,16*k,11,-3,17,11,20,k*.14)
      const a=joint('arm'+k,k*28,70,0,k*(k>0?.24:.36))
      sweep(a,[jade,jade,jade,jade,gold,coal],[[0,9,0,0],[0,5,0,10],[4*k,-6,-1,13],[6*k,-15,-4,16],[7*k,-22,-9,18],[7*k,-25,-11,18],[7*k,-25,-11,0]],16)
      paw(a,'#a8afbc',7*k,-29,-15,10)
      if(k<0){
        const broom=group(a,-12,-30,-22,.52)
        loft(broom,[leather,leather,leather,leather,brass], [[-17,0],[-16,3],[50,3],[54,4],[58,3],[59,0]],12)
        loft(broom,[gold,'#e49c3c','#f9c455',leather,gold],[[-39,0,0,-4,-6],[-39,17,8,-4,-6],[-34,15,8,-2,-4],[-20,9,6],[-15,8,6],[-12,3]],20,null,(v,s,t)=>v[1]+=Math.sin(6*Math.atan2(s,t))*1.2)
        for(let i=-1;i<=1;i++)sweep(broom,'#ad6429',[[i*4,-20,-5,0],[i*7-2,-31,-9,1],[i*9-6,-39,-11,0]],6)
      }
    }
    loft(b,'#266d62',[[14,0],[17,34,27],[22,40,30],[38,37,30],[56,36,29],[71,31,25],[80,23,19],[82,0]],32,c=>{
      line(c,leaf,'M-23 78 L0 49 L23 78 L20 40 H-20Z')
      line(c,jade,'M-18 78 L8 45 M20 78 L-9 42',5)
      line(c,gold,'M-37 23 H37',2.5)
    })
    loft(b,leaf,[[35,39,31],[43,38,32]])
    oval(b,gold,0,39,-32,8,8,3)
    const t=joint('tail',0,32,22)
    sweep(t,[twig,twig,gold,slate,slate,coal,coal],[[0,0,0,6],[11,-2,16,6],[23,-6,29,8],[26,-7,32,9],[36,-10,40,13],[49,-14,46,10],[60,-20,48,4],[68,-17,47,0]],14)
    const h=joint('head',0,76,0,.05)
    loft(h,slate,[[-5,0],[-2,22,18],[4,35,27],[14,43,33],[24,44,34],[34,40,31],[42,32,25],[47,21,17],[48,0]],36,c=>{
      dot(c,'#aeb9bb',0,18,34,26)
      mirror(c,()=>{
        line(c,ink,'M7 21 Q14 31 22 20 Q15 25 7 19Z')
        line(c,jade,'M9 31 Q16 37 21 31 Q17 33 9 29Z')
        dot(c,jade,21,15,6,2.5,.15)
      })
      line(c,ink,'M-10 16 Q0 7 10 16',1.6)
    })
    sweep(h,twig,[[0,45,0,6],[-6,53,0,5],[3,60,0,4],[7,68,0,3],[0,75,0,1]])
    stroke(h,twig,[[1,60,0],[-15,60,0],[-20,65,0]],2)
    stroke(h,twig,[[0,54,0],[19,51,0],[24,55,0]],2)
    for(const [x,y,r] of [[25,55,11],[-21,65,14],[3,74,20]]){
      loft(group(h,x,y,0),['#235547','#368453','#79b842',leaf],[[-3,0],[-2,r*.9,r*.65],[1,r,r*.7],[6,r*.68,r*.55],[9,0]],14)
    }
  })

  const chestnut=actor(135,40,(b,joint)=>{
    const rust='#c54e20', cocoa='#602f33', apron='#308986'
    for(const k of sides){
      foot(b,cocoa,k*16,k*3,10)
      sweep(b,cocoa,[[16*k,6,k*3,9],[16*k,16,k*3,10],[14*k,29,0,13],[13*k,38,0,11]],14)
    }
    loft(b,cocoa,[[21,0],[24,21,17],[32,30,24],[49,29,24],[63,25,20],[72,22,18],[78,0]],28)
    loft(b,apron,[[24,0],[25,33,27],[29,33,27],[49,30,25],[63,26,22],[71,24,19],[74,0]],28,c=>{
      line(c,milk,'M-26 69 Q0 56 26 69 V75 H-26Z')
      line(c,'#b8d971','M-10 37 Q-9 54 10 54 Q11 36 -10 37')
      line(c,apron,'M-9 38 L5 49',1.5)
      line(c,milk,'M-33 29 H33',2.6)
    })
    loft(b,milk,[[57,29,24],[61,28,24]])
    for(const k of sides)oval(b,milk,k*7,58,24,9,5,4,k*.54)
    const t=joint('tail',0,32,18)
    sweep(t,[rust,rust,'#ffb461',rust,'#ffb461',rust,'#ffb461',rust,milk,milk],[[0,0,0,7],[12,-4,13,10],[24,-6,22,11],[37,-4,26,12],[48,3,26,13],[55,14,25,14],[57,26,23,14],[55,38,21,13],[49,48,20,11],[42,54,19,7],[38,56,18,0]],16)
    const h=joint('head',0,73,0,.1)
    loft(h,rust,[[-4,0],[-2,18,16],[4,32,24],[12,39,29],[19,40,30],[27,36,29],[36,32,26],[44,25,21],[49,14,12],[50,0]],36,c=>{
      mirror(c,()=>{
        dot(c,milk,23,18,8,16,.55)
        dot(c,'#81312a',16,21,10,12,.27)
        dot(c,milk,14,36,6,3,.26)
        eye(c,14,23,8.4,'#71a741',-.09,'',1.05)
        cheeks(c,26,12)
      })
      dot(c,milk,0,8,15,12)
      grin(c,10,8,9)
    },(v,s,t)=>{if(t>0)v[2]-=6*Math.exp(-s*s*9-(v[1]-12)**2/95)})
    muzzle(h,ink,16,-35,4)
    for(const k of sides){
      ear(h,milk,cocoa,k*26,35,1,13,25,-k*.53)
      for(let i=0;i<2;i++)sweep(h,rust,[[k*26,23-i*9,0,9],[k*36,17-i*9,0,7],[k*(46-i*3),18-i*10,1,0]])
      const a=joint('arm'+k,k*24,61,0)
      const z=k>0?-26:-34, reach=k>0?12:-4
      sweep(a,cocoa,[[0,5,0,0],[0,2,0,9],[7*k,-8,-5,10],[10*k,-16,-14,11],[k>0?13:-8,-17,z,9],[reach,-16,z-6,7]],14)
      paw(a,milk,reach,-15,z-6,8)
      if(k<0){
        const cup=group(a,4,-14,-39)
        loft(cup,[milk,milk,brass,white,apron,white,leather],[[0,0],[0,8],[3,8],[6,12],[12,15],[15,15],[16,13],[15,0]],20)
      }
    }
  })

  const crane=actor(195,37,(b,joint)=>{
    const green='#368456', dark='#353348'
    // One straight support and one foot lifted mid-delivery.
    for(const k of sides){
      const x=13*k, y=k>0?0:21,z=k>0?0:-8
      sweep(b,dark,[[x,77,0,4],[x,52,k>0?3:11,2.5],[x,46,k>0?4:14,3.5],[x,43,k>0?4:13,2.7],[x,y+4,z,2.3]],10)
      for(let i=-1;i<=1;i++)sweep(b,coal,[[x,y+5,z,2.4],[x+i*3,y+2,z-6,2],[x+i*6,y+1.5,z-18+i*i*4,1.4],[x+i*7,y+1,z-21+i*i*4,0]],7)
    }
    loft(b,white,[[63,0],[66,15,19,6],[73,25,30,5],[86,31,39,3],[99,29,35,-2],[109,24,26,-10],[117,16,16,-17],[123,10,10,-19],[135,9,9,-15],[147,9,9,-10],[158,10,10,-12],[168,12,12,-19],[175,0,0,-20]],28,c=>{
      line(c,leather,'M-28 81 L20 115',6)
      line(c,gold,'M-28 82 L20 116',1)
    })
    sweep(b,dark,[[0,115,-6,5],[0,128,-7,5],[0,144,-2,5],[0,156,-3,6],[0,171,-9,8]])
    for(const k of sides)oval(b,coal,13*k,66,0,6,10,8)
    const t=joint('tail',0,84,28)
    for(let i=-1;i<=1;i++)sweep(t,coal,[[i*9,0,0,9,7],[i*13,0,13,8,6],[i*16,-3,27,5,4],[i*19,-10,39-i*i*6,0]])
    const h=joint('head',0,161,-19,.095)
    loft(h,white,[[-3,0],[0,14,13],[6,20,21,-1],[14,22,23,-2],[22,20,22,-1],[29,13,16],[32,0]],28,c=>{
      mirror(c,()=>{
        dot(c,dark,17,12,9,8,.4)
        eye(c,11,15,6.5,'#b26a31',-.08,'lash')
      })
    })
    oval(h,red,0,29,0,13,6,16)
    sweep(h,[gold,'#ef9830',coal],[[0,9,-18,9,6],[0,9,-30,6,5],[0,8,-45,3,2.5],[0,7,-61,0]],12)
    for(const k of sides){
      const a=joint('arm'+k,k*24,101,-4,k*(k>0?.66:.43))
      sweep(a,white,[[0,6,1,0],[0,3,0,10,13],[4*k,-7,2,12,19],[6*k,-17,8,11,19],[6*k,-26,15,8,15],[5*k,-33,22,0]],16)
      for(let i=0;i<4;i++)sweep(a,['#aaaec2',dark,coal],[[6*k,-12,-4+i*8,7,8],[8*k,-23+i*2,2+i*8,7,7],[11*k,-35+i*3,11+i*8,6,6],[14*k,-46+i*4,19+i*8,0]],10)
    }
    const bag=group(b,-22,79,-30,-.21)
    bag.rotation.y=.49
    block(bag,green,0,0,0,19,14,7)
    block(bag,milk,0,12,0,15,10,1,.11,c=>line(c,leather,'M-15 10 L0 1 L15 10',1.2))
    block(bag,'#68b769',0,5,-7,19,8,2)
    oval(bag,gold,0,-1,-10,3,3,2)
  })

  const sprout=actor(150,37,(b,joint)=>{
    const lime='#98c738', moss='#568d32', ivory='#fff1b9'
    for(const k of sides){
      foot(b,'#d69145',k*15,k*2,12)
      const a=joint('arm'+k,k*28,60,0,k*(k>0?2.24:1.95))
      sweep(a,[moss,lime,lime,ivory,ivory,ivory],[[0,3,0,9],[0,-5,0,12],[0,-12,0,13],[0,-13,0,9],[1,-27,-4,8],[1,-34,-6,6],[1,-36,-7,0]],14)
    }
    loft(b,ivory,[[7,0],[8,22,18],[15,33,24],[26,36,28],[42,34,27],[66,25,20],[78,0]],24)
    for(let i=0;i<2;i++){
      const q=group(b,0,23+i*14,0)
      loft(q,i?lime:moss,[[0,0],[0,46-i*6,34-i*3],[4,46-i*6,34-i*3],[16,39-i*6,31-i*3],[32,30-i*6,26-i*3],[36,0]],36,c=>{
        line(c,sun,'M-45 4 H45',3)
        mirror(c,()=>line(c,'#cbea63','M20 11 Q31 22 37 11 Q37 6 30 11',2.6))
      },(v,s,t)=>{
        const f=Math.max(0,1-v[1]/36)
        v[1]+=f*(21*Math.max(t,0)**6+4*Math.cos(s*7))
        v[0]+=s*4*f
      })
    }
    const h=joint('head',0,72,0,.07)
    loft(h,ivory,[[-6,0],[-4,19,16],[2,30,24],[10,36,29],[20,35,30],[31,30,26],[43,21,19],[51,10,10],[53,0]],36,c=>{
      mirror(c,()=>{
        eye(c,14,23,9.8,'#81bd36',.12,'',1.18)
        cheeks(c,24,11,5)
      })
      grin(c,10,9,9)
      line(c,lime,'M-35 31 Q0 54 35 31 V55 H-35Z')
    })
    oval(b,gold,0,58,-29,6,6,4)
    for(const k of sides){
      ring(b,gold,9*k,56,-30,6,1.7).scale.y=.62
      stroke(b,gold,[[0,58,-30],[k*8,45,-31]],1.3)
      oval(b,sun,8*k,44,-31,3,4,3)
      sweep(h,k>0?moss:lime,[[0,43,0,5],[k*9,55,0,8,5],[k*18,60,1,8,5],[k*28,62,1,6,4],[k*37,60,1,4,3],[k*47,51,1,0]],12)
    }
    sweep(h,lime,[[0,43,0,6],[0,55,0,11,6],[-3,68,0,8,5],[-10,79,0,0]],14)
  })

  const goose=actor(130,41,(b,joint)=>{
    const coat='#df4330',orange='#ff9a24'
    for(const k of sides){
      const q=group(b,k*14,0,3*k)
      q.rotation.y=-k*.28
      loft(q,orange,[[0,0],[0,11,16,-9],[3,12,17,-10],[6,8,11,-4],[9,4,5],[22,4,4]],14)
    }
    loft(b,coat,[[14,0],[15,30,28,3],[20,36,32,3],[34,37,33,1],[49,33,28],[58,28,24],[65,18,18],[67,0]],32,c=>{
      line(c,milk,'M-24 15 L-20 50 L-14 66 H14 L20 50 L24 15Z')
      line(c,'#e6b976','M-17 34 Q0 29 17 34 M-21 20 H21',2)
      line(c,red,'M-6 29 Q0 24 6 29Z')
    })
    loft(b,gold,[[31,38,34,1],[38,37,33,1]],28,c=>line(c,milk,'M-24 34 H24',10))
    loft(b,milk,[[61,19,19],[65,20,19],[68,15,15],[68,0]])
    loft(b,white,[[64,12],[72,12,12,-3],[79,11,11,-8],[88,15,14,-11],[95,0,0,-10]])
    loft(b,milk,[[14,0,0,-25],[15,24,8,-25],[19,25,9,-25],[33,24,10,-26],[49,18,7,-23],[56,13,4,-19],[57,0,0,-19]],20,c=>{
      line(c,'#e5b270','M-24 19 H24 M-12 35 Q0 29 12 35',2)
      line(c,red,'M-7 32 Q0 21 7 32Z')
    })
    for(const k of sides)sweep(b,milk,[[13*k,64,-12,4],[13*k,57,-20,4],[11*k,46,-26,3]])
    const t=joint('tail',0,32,26)
    for(let i=-1;i<=1;i++)sweep(t,white,[[i*6,0,0,7],[i*8,4,7,8],[i*10,10,14,6],[i*10,20-i*i*5,21,0]])
    const h=joint('head',0,81,-10,.055)
    loft(h,white,[[-3,0],[-1,13,12],[5,20,17],[12,22,20],[21,20,19],[28,14,14],[30,0]],28,c=>{
      mirror(c,()=>{
        eye(c,10,16,6.1,'#78472b',.11)
        cheeks(c,16,9,3.5)
      })
    })
    sweep(h,[orange,leather,orange,orange],[[0,5,-16,11,5],[0,4,-23,13,4],[0,4,-30,12,3],[0,5,-35,9,2],[0,6,-37,0]],14)
    sweep(h,gold,[[0,11,-15,7,6],[0,9,-22,10,5],[0,8,-29,13,4],[0,8,-35,11,3],[0,7,-39,0]],14)
    for(const k of sides)oval(h,leather,4*k,13,-25,1.3,1,2)
    const hat=group(h,0,27,1,-.15)
    loft(hat,[red,red,white,red,gold,milk,milk],[[0,0],[0,12],[4,13],[6,15],[16,22],[18,22],[20,16],[24,0]],24)
    for(let i=-2;i<=2;i++)oval(hat,'#ffda82',i*6,19,0,4,7-i*i,13-i*i,i*-.31)
    for(const k of sides){
      stroke(hat,leather,[[k*4,19,0],[k*8+12,41,4]],1.25)
      const a=joint('arm'+k,26*k,53,0,k*.2)
      sweep(a,[coat,coat,coat,gold,white,white],[[0,7,0,0],[0,4,0,9],[5*k,-8,-3,11],[6*k,-16,-12,12],[6*k,-18,-14,12],[4*k,-20,-21,9],[1*k,-19,-29,0]],14)
      for(let i=-1;i<=1;i++)oval(a,white,4*k+i*4,-18,-23,4,6,7,i*.2)
      if(k<0){
        const ladle=group(a,-6,-17,-28,.56)
        stroke(ladle,leather,[[0,-14,0],[0,44,0]],2)
        loft(ladle,[steel,porcelain,steel],[[40,0],[43,7],[51,12],[48,0]],18)
      }
    }
  })

  return { lucky, droid, trader, roller, bean, lamp, tower, songyan, chestnut, crane, sprout, goose }
})())
