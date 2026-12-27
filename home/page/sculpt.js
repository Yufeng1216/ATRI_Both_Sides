// Centimetre patterns, swept contours and hand-painted skins for the two neighbourhoods.
'use strict'
window.Sculpt = (() => {
  const T = THREE, V = T.Vector3, sides = [-1,1], pi = Math.PI
  const ink='#281c30', milk='#fff2d8', gold='#ffbb42', red='#ce293c', coal='#303044'
  const materials = new Map()
  function material(c){
    if(typeof c==='string'){
      if(!materials.has(c)){
        const m=new T.MeshPhongMaterial({color:new T.Color(c).convertSRGBToLinear(),shininess:0})
        m.defines={DOLL:''}
        materials.set(c,m)
      }
      c=materials.get(c)
    }
    return c
  }
  function mesh(p,geo,c,x=0,y=0,z=0,roll=0) {
    const o=new T.Mesh(geo,material(c))
    p.add(o); o.position.set(x,y,z); o.rotation.z=roll
    return o
  }
  function group(p,x,y,z,roll=0){
    const q=new T.Group()
    p.add(q); q.position.set(x,y,z); q.rotation.z=roll
    return q
  }
  // Keep shared geometry and textures immutable. A visitor gets independent joints.
  function actor(height,shadow,draw){
    let model
    return ()=>{
      if(!model){
        model=new T.Group()
        model.add(Shapes.form(f=>f.shade(shadow/100)))
        const b=group(model,0,0,0)
        b.scale.setScalar(.01)
        const joint=(name,x,y,z,tilt=0)=>{
          const j=group(b,x,y,z); j.name=name
          return group(j,0,0,0,tilt)
        }
        draw(b,joint)
        b.updateMatrixWorld(true)
        let top=0, bottom=Infinity
        const v=new V()
        b.traverse(o=>{
          if(!o.geometry)return
          const pos=o.geometry.attributes.position
          for(let i=0;i<pos.count;i++){
            const y=v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).y
            top=Math.max(top,y); bottom=Math.min(bottom,y)
          }
        })
        const ratio=height*.01/(top-bottom)
        b.scale.multiplyScalar(ratio); b.position.y=-bottom*ratio
      }
      const g=model.clone()
      g.parts={}; g.tall=height/100
      for(const j of g.children[1].children) if(j.name) g.parts[j.name]=j
      return g
    }
  }
  const sphere=new T.SphereGeometry(1,12,8)
  function oval(p,c,x,y,z,w,h,d,a=0){
    const o=mesh(p,sphere,c,x,y,z,a);o.scale.set(w,h,d);return o
  }
  // Connect ordered rings. Front projection keeps the painting registered on moving cheeks.
  function surface(p,c,n,rows,uv){
    const g=new T.BufferGeometry(), idx=[]
    for(let i=n;i<rows.length/3;i++){
      const j=i%n===n-1?i-n+1:i+1
      idx.push(i-n,i,j,j,j-n,i-n)
    }
    // Split the paint boundary without introducing a hard normal edge.
    const seam=new Map()
    if(uv){
      for(let i=0;i<idx.length;i+=3){
        if(uv[2*idx[i]] && uv[2*idx[i+1]] && uv[2*idx[i+2]])continue
        for(let j=i;j<i+3;j++){
          const a=idx[j]
          if(!uv[2*a])continue
          if(!seam.has(a)){
            seam.set(a,rows.length/3)
            rows.push(...rows.slice(3*a,3*a+3));uv.push(0,0)
          }
          idx[j]=seam.get(a)
        }
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(rows,3))
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    const normal=g.attributes.normal
    for(const [a,b] of seam){
      const v=new V().fromBufferAttribute(normal,a).add(new V().fromBufferAttribute(normal,b)).normalize()
      for(const i of [a,b])normal.setXYZ(i,v.x,v.y,v.z)
    }
    if(Array.isArray(c)){
      // Preserve normals across hard colour changes and pass a single material to Shapes.carry.
      const flat=g.toNonIndexed(), rgb=[]
      for(const color of c){
        const tint=material(color).color
        for(let i=0;i<n*6;i++)rgb.push(tint.r,tint.g,tint.b)
      }
      flat.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
      const skin=new T.MeshPhongMaterial({vertexColors:true,shininess:0})
      skin.defines={DOLL:''}
      return mesh(p,flat,skin)
    }
    return mesh(p,g,c)
  }
  // Sections are [height, half width, half depth, centre z, centre x].
  function loft(p,c,rings,n=20,paint=null,warp=null){
    const xyz=[], uv=[], lo=rings[0][0], hi=rings[rings.length-1][0]
    const w=Math.max(...rings.map(r=>r[1]+Math.abs(r[4]||0)))
    if(paint){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=512
      const ctx=canvas.getContext('2d')
      ctx.fillStyle=c;ctx.fillRect(0,0,512,512)
      ctx.setTransform(252/w,0,0,-504/(hi-lo),256,508+lo*504/(hi-lo))
      ctx.lineJoin=ctx.lineCap='round'
      paint(ctx)
      const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;map.anisotropy=4;map.onUpdate=()=>{canvas.width=canvas.height=1} // the card has it now
      c=new T.MeshPhongMaterial({map,shininess:0});c.defines={DOLL:''}
    }
    for(const [y,r,d=r,z=0,x=0] of rings){
      for(let i=0;i<n;i++){
        const a=i*2*pi/n,s=Math.sin(a),t=Math.cos(a)
        const point=[x+r*s,y,z-d*t]
        if(warp)warp(point,s,t)
        xyz.push(...point)
        if(paint)uv.push(t>=-1e-6?.5+point[0]*252/(512*w):0,t>=-1e-6?(4+(y-lo)*504/(hi-lo))/512:0)
      }
    }
    return surface(p,c,n,xyz,paint?uv:null)
  }
  // Transport a local frame down a tapering stroke. The fifth value controls flattening.
  function sweep(p,c,path,n=10){
    const pts=path.map(r=>new V(...r)), xyz=[]
    let u=new V(1,0,0)
    pts.forEach((v,i)=>{
      const axis=pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(0,i-1)]).normalize()
      if(Math.abs(axis.dot(u))>.99)u.set(0,0,1)
      const b=new V().crossVectors(u,axis).normalize()
      u.crossVectors(axis,b)
      const [, , ,r,d=r]=path[i]
      for(let j=0;j<n;j++){
        const a=j*2*pi/n
        xyz.push(...v.clone().addScaledVector(u,r*Math.cos(a)).addScaledVector(b,d*Math.sin(a)).toArray())
      }
    })
    return surface(p,c,n,xyz)
  }
  function dot(ctx,c,x,y,w,h=w,a=0){
    ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,2*pi);ctx.fillStyle=c;ctx.fill()
  }
  function line(ctx,c,path,width=0){
    const shape=new Path2D(path)
    if(width){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke(shape)}
    else {ctx.fillStyle=c;ctx.fill(shape)}
  }
  function mirror(ctx,draw){
    for(const k of sides){ctx.save();ctx.scale(k,1);draw(k);ctx.restore()}
  }
  // Eye coordinates run from -10 to 10, with the inner corner on the left.
  function eye(ctx,x,y,r,iris,tilt=0,style='',h=1){
    ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(r/10,r*h/10)
    const cat=style==='cat', sad=style==='sad'
    const lid=cat?'M-10 -1 Q-1 12 11 6 Q8 -9 -4 -6 Q-9 -5 -10 -1':'M-10 -2 C-11 14 10 14 10 -1 C10 -12 -9 -13 -10 -2'
    line(ctx,ink,lid,2.5);line(ctx,'#fffdf0',lid)
    ctx.save();ctx.clip(new Path2D(lid))
    dot(ctx,ink,-1,-.4,7.6,8.7);dot(ctx,iris,-1,-.6,6.8,8)
    dot(ctx,'#201728',-1,1,5.2,6.7);dot(ctx,'white',-3.6,4,2.6);dot(ctx,'#fffccd',2,-3,1.15)
    ctx.restore()
    if(cat||style==='lash'||sad)line(ctx,ink,'M5 6 Q10 5 14 10 Q13 5 9 3 L14 4 Q12 1 9 0Z')
    ctx.rotate(sad?-.35:cat?.25:0)
    line(ctx,ink,cat?'M-10 9 Q0 18 12 10 Q3 13 -7 6Z':'M-9 12 Q-4 20 9 13 Q-1 15 -6 10Z')
    ctx.restore()
  }
  function grin(ctx,y,w,h){
    ctx.save();ctx.translate(0,y);ctx.scale(w/10,h/10)
    const lip='M-10 3 Q-2 -1 10 4 C7 -11 -5 -14 -10 3'
    line(ctx,ink,lip,1);line(ctx,'#651e34',lip)
    ctx.clip(new Path2D(lip));dot(ctx,'#ff7781',1,-8,6,4)
    line(ctx,'#fffcec','M-9 4 Q0 0 9 5 L7 1 Q0 -2 -7 0Z')
    ctx.restore()
  }
  function paw(p,c,x,y,z,s,a=0){
    const q=group(p,x,y,z,a);q.scale.setScalar(s)
    oval(q,c,0,0,0,1,.95,.78)
    for(let i=-1;i<=1;i++)oval(q,c,i*.52,-.45,-.29,.42,.58-.1*Math.abs(i),.55)
    oval(q,c,-.76,.09,-.45,.4,.58,.43,-.45)
  }
  function foot(p,c,x,z,r){
    const q=group(p,x,0,z);q.rotation.y=-Math.sign(x)*.22
    loft(q,c,[[0,0],[0,r,r*1.54,-r*.45],[.42*r,1.06*r,r*1.55,-.45*r],[.79*r,r,r*1.42,-.45*r],[1.2*r,.76*r,r,-.12*r],[1.39*r,0]],16)
    return q
  }
  return {actor,mesh,group,oval,loft,sweep,dot,line,mirror,eye,grin,paw,foot,ink,milk,gold,red,coal,sides,pi}
})()

