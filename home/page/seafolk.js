// A sunny morning on the pier.
'use strict'
Object.assign(window.Friends, (() => {
  const {actor,mesh,group,oval,loft,sweep,dot,line,mirror,eye,grin,paw,foot,ink,milk,gold,red,coal,sides,pi}=window.Sculpt

  const coral='#ed4031',blue='#54b9ef',navy='#33396a',white='#fffafa'
  const krab=actor(185,46,(b,joint)=>{
    for(const k of sides){
      const x=22*k
      sweep(b,coral,[[x,0,-5,0],[x,7,-2,4],[x,22,0,9],[x,34,0,6]])
      sweep(b,navy,[[x,17,0,11],[x,21,0,12],[x,39,0,10]])
      sweep(b,coral,[[35*k,39,0,5],[47*k,32,1,4],[52*k,23,1,3],[48*k,6,-2,0]])
    }
    loft(b,navy,[[23,0],[25,30,24],[32,44,33],[48,50,39]],24)
    loft(b,blue,[[45,49,38],[55,52,41],[69,51,40],[80,46,36],[86,39,32],[88,0]],28)
    loft(b,ink,[[42,50,40],[45,52,41],[53,53,42],[55,52,41]],28)
    for(const [c,z,r] of [[gold,-42,10],[ink,-45,6]])oval(b,c,0,49,z,r,r*.8,3)
    const h=joint('head',0,86,0)
    loft(h,coral,[[-10,0],[-8,33,26],[-3,45,35],[5,49,37],[15,47,35],[24,40,31],[30,27,23],[32,0]],32,ctx=>{
      grin(ctx,10,22,15)
      mirror(ctx,()=>{dot(ctx,'#ff9171',29,13,6,4);dot(ctx,'#ffcf94',33,19,2)})
    })
    oval(h,coral,0,20,-36,7,6,9)
    for(const k of sides){
      sweep(b,white,[[19*k,84,-29,8,4],[16*k,79,-35,9,3],[21*k,68,-37,0]])
      const stalk=group(h,k*10,23,-7,-k*.09)
      loft(stalk,coral,[[0,6],[11,4],[28,4],[42,7]])
      loft(stalk,'#fff9d9',[[30,0],[32,6],[39,10],[53,11],[64,10],[71,7],[73,0]],24,ctx=>eye(ctx,-k*1.6,51,7,'#309893',0,'',1.65))
      oval(stalk,coral,0,71,0,11,5,11,k*.12)
      const a=joint('arm'+k,k*43,75,0)
      sweep(a,blue,[[-6*k,0,0,11],[5*k,-3,0,12],[12*k,-4,0,10]])
      sweep(a,coral,[[6*k,-3,0,7],[15*k,-5,-3,6],[24*k,-3,-8,5],[29*k,5,-13,6],[29*k,15,-18,7]])
      const claw=group(a,29*k,12,-18,k*.03)
      if(k<0)claw.rotation.z=.48
      loft(claw,coral,[[-3,0],[0,10],[8,16,13],[19,18,15],[28,15,12,0,3*k],[37,11,9,0,7*k],[45,6,6,0,8*k],[52,0,0,0,3*k]])
      sweep(claw,coral,[[-8*k,14,0,9],[-14*k,23,0,9],[-20*k,32,0,7],[-21*k,41,0,4],[-18*k,46,0,0]])
      oval(claw,'#ff9677',7*k,27,-11,3,6,2,-.25*k)
    }
  })

  const plank=actor(115,23,(b,joint)=>{
    const kelp='#259877',deep='#10595c'
    loft(b,'#ac9384',[[0,0],[0,24,20],[4,25,20],[8,19,16],[12,16,14],[29,13,13],[34,18,16],[38,19,17],[39,0]],10)
    loft(b,'#f1ca95',[[33,17,16],[36,21,18],[40,20,17],[41,0]],12)
    for(const k of sides){
      sweep(b,deep,[[k*9,41,-5,2],[k*8,44,-1,2.6],[k*5,54,0,2]])
      oval(b,deep,k*9,42,-4,3,2,5)
      const a=joint('arm'+k,k*11,64,0)
      sweep(a,deep,[[0,0,0,2.2],[k*7,-2,-2,2],[k*12,-6,-4,1.7],[k*10,-10,-6,1.6],[k*3,-13,-7,1.9]])
      oval(a,deep,k*2,-13,-7,3.5,3,3)
    }
    const h=joint('head',0,54,0,-.09)
    loft(h,kelp,[[-7,0],[-6,8,7],[0,12,10],[8,13,11],[19,15,12],[28,14,11],[34,10,9],[37,0]],28,ctx=>{
      dot(ctx,ink,0,18,11,11);dot(ctx,'#ffec94',0,18,10,10)
      dot(ctx,'#db3824',1,18,6,7);dot(ctx,ink,1,18,3,5);dot(ctx,white,-1,21,2)
      line(ctx,ink,'M-14 35 Q-4 30 1 27 Q9 34 14 33 L13 28 L1 22 L-13 29Z')
      grin(ctx,4,8,9)
    })
    for(const k of sides){
      sweep(h,deep,[[k*6,32,0,2],[k*10,44,1,1.7],[k*17,55,1,1.4],[k*25,60,0,1],[k*29,60,0,0]])
      for(let i=0;i<3;i++)sweep(h,ink,[[k*(11+3*i),45+i*4,1,1],[k*(17+3*i),46+i*4,0,0]],6)
    }
  })

  const sandy=actor(195,37,(b,joint)=>{
    const trim='#999cbb',fur='#b9662e'
    const t=joint('tail',0,57,15)
    sweep(t,white,[[0,0,0,10],[-10,1,14,13],[-21,7,27,15],[-31,20,38,18],[-46,40,42,22],[-50,59,40,24],[-47,73,34,20],[-38,82,28,13],[-24,85,26,0]],20)
    for(const k of sides){
      const x=18*k,z=k*9
      const boot=foot(b,trim,x,z,12);boot.scale.y=.33
      sweep(b,white,[[x,4,z-5,12,17],[x,10,z-6,12,17],[x,16,z,10],[x,24,z,9],[x,29,z,11],[x,32,z,10],[x*.85,41,z,12],[x*.75,55,0,14],[x*.7,63,0,10]],16)
      sweep(b,trim,[[x,18,z,11],[x,22,z,11]])
      const a=joint('arm'+k,k*21,97,0)
      const hand=k>0?[31,2,-25]:[-8,-29,-19]
      const elbow=k>0?[[16,-16,-4,9],[24,-15,-10,9],[28,-6,-18,8]]:[[-18,-16,-3,9],[-19,-23,-8,9],[-14,-27,-14,8]]
      sweep(a,white,[[0,10,0,0],[0,8,0,7],[k*3,2,0,11],[k*9,-8,0,9],...elbow,[...hand,6]],14)
      sweep(a,coral,[[k*6,-3,0,10.5],[k*9,-8,0,10]])
      sweep(a,trim,[elbow[2].slice(0,3).concat(9),[...hand,8]])
      paw(a,white,...hand,10,k*1.1)
    }
    loft(b,white,[[43,0],[46,21,18],[55,27,21],[66,24,19],[75,21,18],[88,25,22],[99,26,21],[108,21,19],[112,0]],24)
    loft(b,trim,[[62,26,21],[69,25,20]])
    loft(b,navy,[[104,26,24],[110,26,24],[112,21,20]])
    oval(b,navy,-9,88,-21,9,9,2)
    oval(b,gold,-9,87,-23,4.5,5.5,2)
    oval(b,'#ab4929',-9,90,-24,6,2.5,2)
    const h=joint('head',0,109,0,.09)
    const bubble=new THREE.MeshPhongMaterial({color:0x61cdff,transparent:true,opacity:.24,depthWrite:false,shininess:45})
    bubble.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>',
        'gl_FragColor.a = .075 + .62 * pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.);')
    }
    mesh(h,new THREE.SphereGeometry(45,32,22),bubble,0,36,0).renderOrder=6
    sweep(h,white,[[-37,51,-21,0],[-34,56,-22,1.7],[-30,61,-23,2],[-25,66,-23,0]])
    const flower=group(h,25,69,-16,-.4)
    for(let i=0;i<5;i++){
      const a=i*2*pi/5
      oval(flower,'#ff529b',9*Math.sin(a),9*Math.cos(a),0,6,9,4,-a)
    }
    oval(flower,gold,0,0,-3,6,6,4)
    for(const k of sides){
      oval(h,fur,k*21,55,1,9,12,7,-k*.45)
      oval(h,'#ffac91',k*21,55,-4,5,8,3,-k*.45)
    }
    loft(h,fur,[[-3,0],[0,15,15],[9,25,21],[19,32,26],[25,33,28],[31,29,27],[43,26,24],[51,21,18],[56,13,11],[58,0]],32,ctx=>{
      dot(ctx,milk,0,18,31,13)
      mirror(ctx,()=>{
        eye(ctx,11,34,8.7,'#328290',.06,'lash',1.13)
        dot(ctx,'#fa906f',22,21,5,3)
      })
      grin(ctx,18,13,13)
      line(ctx,white,'M-4 18H4V12H-4Z')
      line(ctx,'#96725f','M0 18V12',.7)
    },(v,s,t)=>{if(t>0)v[2]-=6*Math.exp(-s*s*9-(v[1]-22)**2/65)})
    oval(h,ink,0,24,-34,5,3.5,3)
  })

  function seaLegs(b,skin,shoe){
    for(const k of sides){
      const x=k*15,z=k*5
      foot(b,shoe,x,z,9)
      sweep(b,skin,[[x,9,z,5],[x,18,z,5],[k*14,26,z-3,6],[k*12,41,0,8]])
    }
  }
  const puff=actor(175,40,(b,joint)=>{
    const sun='#ffd16d', blouse='#357ac7'
    seaLegs(b,sun,navy)
    const tail=joint('tail',0,73,24)
    for(const k of sides)sweep(tail,'#f5a547',[[0,0,0,6],[0,4*k,12,6,9],[0,10*k,22,5,11],[0,14*k,29,3,8],[0,16*k,33,0]])
    loft(b,red,[[26,0],[26,40,33],[30,43,35],[40,40,33],[56,35,30],[66,27,24]],32,null,(v,s,t)=>{
      const r=1+.05*Math.cos(Math.atan2(s,t)*10);v[0]*=r;v[2]*=r
    })
    loft(b,blouse,[[55,32,27],[59,36,31],[63,35,30],[78,37,31],[88,33,27],[99,24,19],[104,0]],28,ctx=>{
      line(ctx,white,'M-31 94L0 66L31 94 M-31 87L0 60L31 87',3)
      line(ctx,red,'M-17 84L0 77L17 84L14 66L0 75L-14 66Z')
    })
    loft(b,navy,[[54,37,32],[59,37,32]])
    for(const k of sides){
      const a=joint('arm'+k,k*29,85,0)
      sweep(a,blouse,[[0,9,0,0],[0,6,0,8],[k*6,-2,0,11],[k*13,-14,-4,9],[k*13,-19,-10,8],[k*10,-19,-20,8]])
      sweep(a,sun,[[k*11,-19,-14,5],[k*9,-19,-23,7],[k*7,-16,-30,9,6],[k*5,-10,-36,0]])
      oval(a,white,k*11,-19,-19,9,9,3.5)
      if(k<0){
        const board=group(a,4,-16,-35,.16)
        for(const [w,h,d,c,z] of [[26,35,3,'#985632',0],[22,30,1,milk,-2],[11,5,3,navy,-3]])mesh(board,new THREE.BoxGeometry(w,h,d),c,0,h===5?15:0,z)
        oval(board,sun,-12,-4,-3,5,7,3)
      }
    }
    const h=joint('head',0,93,-3,-.08)
    loft(h,sun,[[-8,0],[-5,22,19],[3,35,29],[15,42,35],[29,43,36],[42,39,33],[52,33,28],[60,23,21],[64,0]],36,ctx=>{
      dot(ctx,'#fff0b5',0,4,40,19)
      mirror(ctx,()=>{
        eye(ctx,14,32,10,'#307491',-.28,'sad',1.18)
        dot(ctx,'#f48a68',26,16,6,4)
        for(let i=0;i<3;i++)dot(ctx,'#bf663b',26+i*3,25+i%2*4,1.3)
      })
      line(ctx,'#c33441','M-9 8 Q0 20 9 8 Q1 1 -9 8')
      line(ctx,ink,'M-7 8 Q0 12 7 8',1.5)
    })
    for(const k of sides){
      oval(h,'#efa54e',k*39,16,0,8,12,6,k*.5)
      for(let i=0;i<4;i++)sweep(h,'#e89b3b',[[k*31,8+i*11,12,6],[k*39,10+i*11,16,5],[k*48,9+i*12,19,0]])
    }
    loft(h,white,[[54,25,22],[58,24,22],[65,30,26],[70,30,26],[74,22,20],[75,0]])
    loft(h,navy,[[56,26,24],[61,27,24]])
    oval(h,gold,0,60,-24,6,6,2)
  })
  const cone=actor(170,31,(b,joint)=>{
    const mint='#40c8b7',fin='#168e94'
    seaLegs(b,navy,white)
    const t=joint('tail',0,48,16)
    for(const k of sides)sweep(t,fin,[[0,0,0,5],[0,3*k,14,7],[0,k*11,23,7,10],[0,k*18,32,4,8],[0,k*23,36,0]])
    loft(b,milk,[[31,0],[32,30,22],[36,32,24],[55,29,23],[71,23,18],[87,26,21],[95,22,18],[102,14,13]],28,ctx=>{
      for(let i=-3;i<=3;i++)line(ctx,'#ee4659','M'+i*8+' 32V97',4)
      line(ctx,white,'M-14 62V46Q0 39 14 46V62Z')
      line(ctx,red,'M-14 60H14',2)
    })
    for(const k of sides){
      const a=joint('arm'+k,21*k,87,0)
      sweep(a,white,[[0,9,0,0],[0,6,0,8],[k*6,0,0,10],[k*11,-11,0,9]])
      const y=k>0?-32:0
      sweep(a,mint,[[k*8,-6,0,6],[k*16,-17,-3,6],[k*19,-21,-10,7],[k*19,(y-20)/2,-17,6],[k*16,y,-25,5]])
      paw(a,mint,k*16,y,-26,8,k)
      if(k<0){
        const scoop=group(a,-18,-1,-31,.14)
        loft(scoop,'#e69a45',[[-9,0],[17,11],[19,11],[19,0]],18,ctx=>{
          for(let i=-3;i<4;i++)for(const s of sides)line(ctx,'#a35e31','M'+(i*6)+' -9l'+(s*17)+' 28',.85)
        })
        oval(scoop,'#ff87ac',0,21,0,13,11,13)
        oval(scoop,milk,0,33,0,10,10,10)
        oval(scoop,red,2,42,0,4,4,4)
      }
    }
    const h=joint('head',0,96,0,.085)
    loft(h,mint,[[-4,0],[0,17,15],[7,28,25],[17,34,31],[25,36,31],[37,33,27],[47,28,22],[54,19,15],[56,0]],32,ctx=>{
      dot(ctx,'#b4f1c9',0,10,31,13)
      mirror(ctx,()=>{
        eye(ctx,12,26,8,'#146da3',.04,'',1.1)
        dot(ctx,'#ff9887',23,17,5,3)
      })
      grin(ctx,14,13,13)
    })
    for(const k of sides)for(let i=0;i<2;i++)sweep(h,fin,[[k*29,20+i*7,1,5],[k*36,19+i*9,6,6],[k*44,16+i*13,14,0]])
    const cap=group(h,0,50,0,-.16)
    loft(cap,white,[[-3,0],[-2,22,18],[0,23,19],[3,26,22],[16,29,15],[19,30,12],[19,0]],20)
    loft(cap,red,[[2,26,22],[5,27,22]])
    oval(cap,blue,0,11,-20,5,5,2)
  })
  return { krab, plank, sandy, puff, cone }
})())

