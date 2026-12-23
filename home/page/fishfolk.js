'use strict'
Object.assign(window.Friends, (() => {
  const {actor,mesh,group,oval,loft,sweep,dot,line,mirror,eye,grin,foot,ink,milk,gold,red,coal,sides,pi}=window.Sculpt
  const jade='#55c796',rose='#ff8899',tangerine='#ff932e',lilac='#b188e4',blue='#244f77',wine='#893c60',mint='#0a897f'
  const box=(p,c,x,y,z,w,h,d)=>mesh(p,new THREE.BoxGeometry(w,h,d),c,x,y,z)
  function bloom(p,x,y,z,r,c){
    for(let i=0;i<5;i++){
      const a=2*pi*i/5
      oval(p,c,x-r*.62*Math.sin(a),y+r*.62*Math.cos(a),z,r*.38,r*.54,r*.23,a)
    }
    oval(p,gold,x,y,z-r*.2,r*.4,r*.4,r*.25)
  }
  // A painted cheek follows the gill line. Side fins fold behind it.
  function face(h,c,fin,w,d,iris,style,smile){
    const q=group(h,0,0,0)
    q.scale.set(w/34,1,d/28)
    loft(q,c,[[-8,0],[-6,18,16,-3],[0,29,23,-3],[9,34,28,-2],[21,33,28],[31,30,25],[40,22,19],[45,12,12],[47,0]],32,ctx=>{
      line(ctx,'#ffdfac','M-34 6 Q-18 12 0 11 Q18 12 34 6 L34 -9 H-34Z')
      mirror(ctx,()=>{
        eye(ctx,12,23,10.1,iris,.06,style,1.12)
        dot(ctx,'#ee6967',22,9,5.5,2.6)
        dot(ctx,milk,25,15,1.2)
        dot(ctx,milk,28,17,.84)
      })
      if(smile)grin(ctx,7,12,smile)
      else line(ctx,ink,'M-11 7 Q-3 0 11 8',1.55)
    })
    for(const k of sides){
      for(let j=0;j<3;j++)sweep(q,fin,[[26*k,12+j*6,6,5,3],[34*k,11+j*7,9,5,2],[k*(40-j),11+j*9,13,0]])
      oval(q,c,k*29,15,3,4,11,8,k*.21)
    }
  }
  function legs(b,c,x,h,r,shoe){
    const z=x===16?31:x===12?21:15, y=x===16?37:x===12?47:h+4
    for(const k of sides)sweep(b,c===blue?jade:c,[[0,y,z-8,5,6],[0,y,z+4,4,5],[0,y+k*6,z+12,3,8],[0,y+k*12,z+17,2,5],[0,y+k*15,z+19,0]])

    for(const k of sides){
      sweep(b,c,[[k*x,6,0,r*.6],[k*x,16,1,r*.54],[k*x,h,0,r]])
      foot(b,shoe,k*x,0,r)
    }
  }
  function flipper(joint,k,x,y,c,fin,sleeve,a,b,z){
    const arm=joint('arm'+k,k*x,y,0)
    sweep(arm,c,[[0,0,0,6],[9*k,-8,-3,5],[12*k,-17,-7,4],[k*a,b,z,4]])
    sweep(arm,sleeve,[[-3*k,3,0,5],[3*k,0,0,9],[10*k,-9,-3,7],[11*k,-11,-4,6],[11*k,-11,-4,0]])
    const palm=group(arm,k*a,b,z,-k*.2)
    for(const j of [-1,0,1])sweep(palm,fin,[[0,2,0,3],[j*3,-4,-2,3.4,2],[j*5,-9+Math.abs(j),-3,2.3,1],[j*5,-11+Math.abs(j),-3,0]])
    return palm
  }
  // Finn carries the morning accounts.
  const finn=actor(185,29,(b,joint)=>{
    legs(b,blue,10,54,9,coal)
    loft(b,blue,[[38,0],[41,17,13],[57,19,14],[61,0]])
    loft(b,milk,[[56,18,14],[65,20,15],[87,18,13],[103,23,15],[110,16,12],[113,0]])
    loft(b,coal,[[55,19,15],[60,20,15]])
    box(b,gold,0,57,-15,7,4,2)
    sweep(b,red,[[0,66,-17,0],[0,73,-17,6,2],[0,99,-16,2,1],[0,105,-16,5,3],[0,110,-14,2]])
    for(const k of sides){
      sweep(b,'#bedce0',[[k*4,98,-18,0],[k*8,106,-15,6,3],[k*9,111,-8,5,3]])
      const p=flipper(joint,k,19,102,jade,mint,milk,13,-33,-9)
      if(k>0){
        p.rotation.z=0
        sweep(p,coal,[[-6,-15,0,1.6],[-6,-7,0,1.6],[0,-6,0,1.6],[6,-7,0,1.6],[6,-15,0,1.6]])
        box(p,'#804436',0,-26,0,17,24,32)
        box(p,'#ad6641',0,-20,-1,18,11,32)
        box(p,gold,0,-25,-18,5,5,2)
      }
    }
    const h=joint('head',0,111,0,-.035)
    face(h,jade,mint,26,24,'#327877','',0)
    const hat=group(h,0,42,0,.12)
    oval(hat,blue,0,0,0,30,3,26)
    loft(hat,blue,[[0,21,18],[13,18,16],[16,16,14],[16,0]])
    loft(hat,'#c57c43',[[1,21.5,19],[6,21,18]])
  })
  // Coral, in a hibiscus print.
  const coral=actor(170,34,(b,joint)=>{
    legs(b,rose,12,43,8,wine)
    loft(b,mint,[[29,0],[30,38,29],[34,38,29],[52,28,22],[70,18,15],[88,24,19],[99,20,17],[103,0]],32,ctx=>{
      for(const [x,y] of [[0,45],[-22,39],[22,39],[-12,58],[12,58],[0,85]]) {
        for(let j=0;j<5;j++)dot(ctx,milk,x+4*Math.sin(j*1.257),y+4*Math.cos(j*1.257),2.8)
        dot(ctx,gold,x,y,2.7)
      }
    })
    loft(b,gold,[[32,39,30],[35,38.6,29.7],[36,38,29.4]])
    loft(b,wine,[[66,21,17],[72,20,16]])
    for(const k of sides){
      const p=flipper(joint,k,21,93,rose,'#d95072',mint,22,-23,-15)
      if(k<0){
        p.rotation.z=0
        sweep(p,wine,[[-8,-20,0,1],[-6,-9,0,1],[0,-6,0,1],[6,-9,0,1],[8,-20,0,1]])
        loft(p,gold,[[-46,0],[-46,13,10],[-18,16,11],[-18,0]],8)
        bloom(p,0,-31,-11,7,milk)
      }
    }
    const h=joint('head',0,103,0,.09)
    face(h,rose,'#d95072',33,26,'#297688','lash',8)
    for(let i=0;i<3;i++)oval(h,wine,-13+i*11,43,6,10,14-i*2,12,.55)
    bloom(h,21,39,-13,11,milk)
    for(let i=-4;i<=4;i++)oval(b,milk,i*4.4,92+i*i*.39,-19+i*i*.49,2.5,2.5,2.5)
  })
  // Pip's pinwheel and striped candy.
  const pip=actor(105,28,(b,joint)=>{
    legs(b,tangerine,10,23,7,blue)
    loft(b,blue,[[14,0],[16,19,14],[28,22,16],[30,0]])
    loft(b,[milk,red,milk,red,milk],[[25,22,17],[31,23,18],[36,23,18],[41,22,17],[46,20,16],[51,15,13]])
    flipper(joint,-1,18,44,tangerine,'#ed632b',red,13,-14,-12)
    const p=flipper(joint,1,18,44,tangerine,'#ed632b',red,30,-9,-35)
    sweep(p,milk,[[0,-12,0,1.3],[12,19,0,1.3]])
    oval(p,red,12,20,0,10,10,4)
    sweep(p,milk,Array.from({length:30},(_,j)=>[12+.27*j*Math.cos(j*.45),20+.27*j*Math.sin(j*.45),-4+.05*j,1.06]))
    const h=joint('head',0,53,0,-.09)
    face(h,tangerine,'#ee5927',36,30,'#3298b9','',11)
    oval(h,blue,0,42,-14,27,3,23)
    loft(h,red,[[41,26,23],[49,21,17],[54,12,10],[56,0]])
    sweep(h,coal,[[0,54,0,1.4],[0,63,0,1.4]])
    for(const k of sides)oval(h,gold,k*11,63+k*2,0,13,2.5,5,.18)
    oval(h,blue,0,63,0,4,4,4)
  })
  // Mabel's half moons, knitted wrap and crook.
  const mabel=actor(145,41,(b,joint)=>{
    legs(b,lilac,16,29,10,wine)
    loft(b,wine,[[14,0],[15,36,27],[21,39,30],[41,44,34],[62,41,31],[78,30,21],[80,0]],32)
    loft(b,'#ef9168',[[49,45,35],[58,44,34],[72,38,29],[83,22,17],[85,0]],32,ctx=>{
      for(const y of [52,56,60])line(ctx,milk,'M-45 '+y+' Q0 '+(y+6)+' 45 '+y,1.8)
    })
    bloom(b,0,65,-32,8,gold)
    for(const k of sides){
      const p=flipper(joint,k,39,69,lilac,'#7951a4','#ef9168',15,-18,-25)
      if(k>0){
        p.rotation.z=0
        sweep(p,'#66333a',[[0,-51,0,2.5],[0,-8,0,2],[2,-3,0,2.4],[7,-3,0,2.5],[9,-8,0,2]])
      }
    }
    const h=joint('head',0,82,-4,-.045)
    face(h,lilac,'#7951a4',39,31,'#824375','sad',0)
    for(const k of sides){
      mesh(h,new THREE.TorusGeometry(13,1.35,8,28),wine,k*15,20,-30).rotation.y=-k*.35
      sweep(h,wine,[[k*27,20,-26,1.2],[k*37,21,-15,1.2],[k*38,20,1,1.2]])
      oval(h,'#ede3fd',k*17,40,3,16,10,18,-k*.27)
    }
    sweep(h,wine,[[-4,20,-33,1.4],[0,22,-34,1.4],[4,20,-33,1.4]])
    oval(h,'#ede3fd',0,48,10,18,14,17)
    oval(h,gold,0,45,-7,12,3,4)
  })
  return { finn, coral, pip, mabel }
})())

