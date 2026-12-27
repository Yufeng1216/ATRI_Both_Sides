// Walking silhouettes. Positions are in sky space outdoors and in the shop's own frame indoors.
/* global Figures, THREE, Planet, Shapes, Sites, TokyoMap, TokyoPlan, TokyoGround, Roads, Town, Manners */
'use strict'
const Crowd = (() => {
  const { sin, cos, PI, hypot, min, max, abs } = Math
  const { kinds, tones } = Figures
  const ordinary = new Set('student office lady pupil station painter keeper otaku gamer secretary skater tourist engineer surfer runner gent postman carpenter papergirl florist nurse fireman police crossing shopper courier builder bookseller fishmonger icecream'.split(' '))
  const player = { value: null }
  const brolly = { value: 0 } // how hard it rains or snows (weather_show.js): the more, the more umbrellas
  const VINYL = [0x2b3350,0x5d6f86,0x8fa9bd,0x7a3340,0x23262e,0xb8c6cf,0x4a6a5c]
  const NAP = 150 // ms: how often those far off are worked out; everybody else every frame
  const clamp = x => min(1,max(0,x))
  const smooth = x => (x = clamp(x), x*x*(3-2*x))
  const busy = key => /^(shibuya|shinjuku|akihabara|ikebukuro)$/.test(key)

  const vertexShader = `
  attribute vec3 base, upAxis, front, accent, gait;
  attribute vec4 stepData;
  attribute float joint, job;
  uniform float night, clockTime, brolly;
  uniform vec3 player;
  uniform mat4 room;
  varying vec3 tint;
  varying float visibility;
  varying vec2 ground;
  mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  void main(){
    float phase=stepData.x, walk=stepData.y, size=stepData.z;
    float j=abs(joint), side=sign(joint);
    float sway=cos(phase)*walk, swing=side*sway;
    float busy=sin(clockTime*2.65+phase);
    float extensionZ=(.25*gait.x-.036)*sway;
    float lean=gait.z*walk, bob=-.008*walk-.54*extensionZ*extensionZ;
    bool seat=job==4. || job==5.;
    if(job==1.) lean+=.32*pow(max(0.,sin(clockTime*1.13+phase)),4.);
    if(job==2.) lean+=.14+.055*busy;
    if(job==5.) lean+=.16+.07*busy;
    vec3 p=position;
    if(seat) bob=-.55;
    if(j<=3.){
      // One cycle per stride. Roll around the heel on arrival and the toe on departure.
      float t=fract(phase/6.2831853+(side<0. ? .5 : 0.));
      float u=smoothstep(.56,1.,t);
      float pitch=walk*(-.18*(1.-smoothstep(0.,.094,t))+.79*smoothstep(.39,.62,t)
                         -.97*smoothstep(.64,.94,t));
      float pivot=pitch<0. ? -.064 : .162;
      float z=(.25-t+u)*gait.x*walk;
      vec2 ankle=rot(pitch)*vec2(.08,-pivot)+vec2(.0,z+pivot);
      ankle.x+=.081*walk*sin(3.14159265*u);
      // Equal .47 links, solved in the sagittal plane. Hip yaw is absorbed here
      // so the planted foot keeps its world position.
      float pelvis=.022*swing;
      vec2 reach=vec2(1.02+bob-ankle.x,ankle.y-pelvis);
      float bend=acos(clamp(length(reach)/.94,0.,1.));
      float hip=-atan(reach.y,reach.x)-bend, knee=2.*bend;
      if(seat){hip=-1.5707963;knee=1.5707963;pitch=0.;pelvis=0.;}
      if(j==3.) p.yz=rot(pitch-hip-knee)*(p.yz-vec2(.08,0.))+vec2(.08,0.);
      if(j>=2.) p.yz=rot(knee)*(p.yz-vec2(.55,0.))+vec2(.55,0.);
      p.yz=rot(hip)*(p.yz-vec2(1.02,0.))+vec2(1.02,pelvis);
      p.x-=side*abs(gait.y)*walk*clamp((1.02-position.y)/.94,0.,1.);
    } else if(j<8.){
      if(j==4. || j==5.){
        float a=(.19+gait.z*2.)*side*cos(phase-.21)*walk;
        if(j==5.) a*=.47;
        if(side<0. && gait.y<0.) a=0.;
        if(side>0. && job>0.) a=0.;
        if(side>0. && (job==1. || job==2.)){
          a=busy*.22;
          p.x-=.15*(1.+cos(clockTime*3.+phase))*clamp(p.z*3.,0.,1.);
        }
        if(seat) a=job==5. ? (side>0. ? -.36-.4*busy : 0.) : -.77;
        if(job==5.) p.x-=side*(side>0. ? .158 : .128)*clamp((p.z+.02)*4.,0.,1.);
        if(job==6. && side>0.) a-=.7+.46*busy;
        p.yz=rot(a)*(p.yz-vec2(1.52,0.))+vec2(1.52,0.);
        if(j==5.){
          vec2 grip=rot(a)*vec2(-.67,.067)+vec2(1.52,0.);
          p.yz=rot(-a)*(p.yz-grip)+grip;
        }
      }
      if(j==6.){
        if(seat && p.y<1.02){
          float lap=1.02-p.y;
          p.y=1.02+p.z*.74-max(0.,lap-.47);
          p.z=min(.47,lap)+.025;
        }
        float hem=max(0.,1.02-p.y);
        // Negative trunk parts are open coat panels. Skirts follow both knees.
        float spread=abs(cos(phase-.15));
        if(joint<0.) p.z+=hem*walk*(.064*sin(phase-.6)-.058+.46*spread*p.z);
        else p.z+=hem*walk*(.096+.042*sin(phase-.6)+1.52*spread*p.z);
        p.xz=rot(mix(.115,-.12,smoothstep(1.02,1.49,p.y))*sway)*p.xz;
      } else if(j<6.) p.xz=rot(-.12*sway)*p.xz;
      if(j==7.){
        p.yz=rot(job==3. ? .35+.04*busy : .016*busy)*(p.yz-vec2(1.49,0.))+vec2(1.49,0.);
        p.z+=max(0.,1.72-p.y)*walk*(.067*sin(phase-.8)-.074);
        p.xz=rot(job==6. ? .52*busy : .06*busy)*p.xz;
      }
      p.yz=rot(lean)*(p.yz-vec2(.91,0.))+vec2(.91,0.);
      p.x+=.012*sin(phase)*walk;
    }
    float up1=1.;
    if(j==10.){ // an umbrella: up when it rains, else rolled up in the hand of whoever always has one
      up1=job>=8. ? smoothstep(fract(job),fract(job)+.12,brolly) : smoothstep(0.,.2,brolly);
      vec3 rolled=job>=8. ? vec3(.17,1.2,.29) : vec3(.17+(p.x-.17)*.09,1.16-(p.y-1.1)*.8,.29+(p.z-.29)*.09);
      p=mix(rolled,p,up1);
    }
    ground=j==9. ? p.xz/vec2(.36,.26) : vec2(0.);
    if(j<8. || j==10.) p.y+=bob;
    if(j==8.) p.z-=.026*sway*clamp(p.y,0.,1.);
    mat3 axes=mat3(cross(upAxis,front),upAxis,front);
    vec3 origin=(room*vec4(base,1.)).xyz;
    vec3 world=origin+mat3(room)*axes*p*size;
    vec3 eye=cameraPosition-origin;
    vec3 up=mat3(room)*upAxis;
    float nearEye=length(eye-up*clamp(dot(eye,up),0.,1.9));
    visibility=stepData.w*(j==10. && job>=8. ? up1 : 1.)*smoothstep(.43,1.31,min(nearEye,length(player-origin)));
    vec3 n=normalize(mat3(room)*axes*normal);
    float rim=1.-smoothstep(.04,.38,abs(dot(n,normalize(cameraPosition-world))));
    float mist=1.12-.12*smoothstep(0.,1.1,p.y);
    if(j==10.){
      tint=accent*(.74+.26*color.r)*mist*(1.-.62*night)+rim*night*vec3(.03,.055,.09);
      if(color.r>.5) tint=vec3(.14,.155,.18)*(1.-.22*night); // the stick, and the sleeve that holds it
    } else {
      // Lift the greys at night, keeping hair, shoes and bags one shade deeper.
      tint=(accent+.026*night)*(.82+.18*color.r)*mist+rim*night*vec3(.009,.011,.014);
      tint=min(tint,vec3(.57))*.86;
    }
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`
  const fragmentShader = `
  uniform float night;
  varying vec3 tint;
  varying float visibility;
  varying vec2 ground;
  void main(){
    float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))));
    float r=dot(ground,ground);
    if(visibility<=grain || r>1.) discard;
    // The alpha is the weight of the outline (ink.js): whoever fades loses it first, else every little hole gets a black edge.
    float line=smoothstep(.96,1.,visibility);
    gl_FragColor=r>0. ? vec4(vec3(.30,.31,.33)+.026*night,.14*line) : vec4(tint,.2*line);
    #include <encodings_fragment>
  }`

  function paths () {
    const blocked = Roads.obstacles(TokyoPlan), ways = [], lanes = new Map(), R = TokyoMap.R+1
    const cell = v => v.map(q => Math.floor(q*R))
    for (const l of Roads.build().loops) if (l.LONG>16) for (const p of l.points) { const k=cell(p).join(); lanes.has(k) ? lanes.get(k).push(p) : lanes.set(k,[p]) }
    // whether a car would brush past there
    const driven = v => { const c=cell(v); for (let x=-1;x<2;x++) for (let y=-1;y<2;y++) for (let z=-1;z<2;z++) if ((lanes.get([c[0]+x,c[1]+y,c[2]+z].join()) || []).some(p => hypot(p[0]-v[0],p[1]-v[1],p[2]-v[2])*R<.95)) return true; return false }
    for (const {w,t} of TokyoPlan.plan.all) {
      const {i,key} = w
      const kerbs = t.streets.filter(l => l[2] === 'street')
      if (t.avenue) kerbs.push([t.avenue,Sites.AVENUE])
      const posts = []
      for (const [kind,list] of Object.entries(TokyoPlan.plan.things)) if (/^(lamp|bush|tree|ginkgo|cycle|chain|street\.)/.test(kind)) {
        for (const [,ward,[x,z]] of list) if (ward === i) posts.push([x,z])
      }
      const rails = t.rails.flat()
      function path (x,z,u,v,length,type,side) {
        const n = Math.ceil(length/.2)
        let run = []
        function finish () {
          if (run.length >= (type ? 12 : 16)) {
            const a = run[0], b = run[run.length-1], len = (run.length-1)*length/n
            ways.push({key,i,type,side,run,len,x:a.x,z:a.z,endX:b.x,endZ:b.z})
          }
          run = []
        }
        for (let j=0;j<=n;j++) {
          const a = x+u*length*j/n, b = z+v*length*j/n
          const p = TokyoMap.way(i,a,b)
          if (blocked(p,.34) || Shuto.stands(p) || TokyoMap.ward(p) !== i || rails.some(([c,d]) => (a-c)**2+(b-d)**2<4.8) ||
              posts.some(([c,d]) => (a-c)**2+(b-d)**2<.235) ||
              (!type && driven(p)) || (!type && kerbs.some(([line,width]) => Town.away(a,b,line)[0] < width+.03))) finish()
          else run.push({x:a,z:b,v:p})
        }
        finish()
      }
      for (const [line,width,kind] of [...kerbs,...t.streets.filter(l => /^(paved|pink|temple)$/.test(l[2]))]) {
        for (let j=1;j<line.length;j++) {
          const from = line[j-1]
          // The avenue is sampled much more finely than the other streets.
          if (line === t.avenue) while (j+1 < line.length) {
            const end = line[j+1]
            if (line.slice(line.indexOf(from)+1,j+1).some(([x,z]) => Town.away(x,z,[from,end])[0]>.075)) break
            j++
          }
          const seg = [from,line[j]], dx = line[j][0]-from[0], dz = line[j][1]-from[1], len = hypot(dx,dz)
          for (const s of [-1,1]) {
            if (len < .01) continue
            const [x,z] = Sites.beside(seg,s>0 ? 0 : len,s*(kind && kind !== 'street' ? width*.42 : width+(line === t.avenue ? .52 : .57)))
            path(x,z,s*dx/len,s*dz/len,len,0,s)
          }
        }
      }
      function cross (x,z,u,v,r,lanes,type) {
        for (let j=0;j<lanes;j++) {
          const off = (j-(lanes-1)/2)*.54, s = j%2 ? 1 : -1
          path(x-u*r*s-v*off,z-v*r*s+u*off,u*s,v*s,2*r,type,s)
        }
      }
      for (const [x,z,u,v,r] of TokyoGround.zebras(t)) cross(x,z,-v,u,r+.83,2,1)
      // Same painted stripes as TokyoGround.land, relative to the scramble's centre.
      for (const [kind,x,z,r] of t.squares) if (kind === 'scramble') {
        for (const g of [0,67,-67,148,-148]) {
          const a = g*PI/180
          cross(x+9.5*sin(a),z+9.5*cos(a),cos(a),-sin(a),min(4,r-1),4,2)
        }
        for (const g of [-33,33]) cross(x,z,sin(g*PI/180),cos(g*PI/180),min(8.35,r-.35),5,3)
      }
    }
    return ways
  }
  function cast (ways) {
    const list = []
    let seed = 3271
    const rand = () => (seed = seed*16807%2147483647)/2147483647
    for (const path of ways) {
      const {key,type,len} = path, rush = busy(key), fine = key === 'ginza'
      const density = type >= 2 ? 2.7 : rush ? 3.8 : key === 'beika' ? 17 : fine ? 8 : 7
      const count = Math.floor(len/density+rand())
      for (let j=0;j<count;j++) {
        const kind = (fine ? ['coat','long','suit','office','bun','coat'] : kinds)[Math.floor(rand()*(fine ? 6 : 12))]
        const pace = (fine ? 1.07 : rush ? 1.87 : 1.49)*(.85+rand()*.28)*(kind === 'trolley' ? .68 : 1)
        const wait = type && j%3 === 0 ? .9+rand()*1.8 : 0
        list.push({kind,path,pace,wait,offset:(j+rand()*.6)/count,scale:(kind === 'trolley' ? .79 : .88)+rand()*.18})
      }
    }
    return list
  }
  function batch (list,indoor,town = 'tokyo') {
    const root = new THREE.Group(), room = new THREE.Matrix4(), groups = new Map()
    if (!player.value) player.value = new THREE.Vector3(1e5,0,0)
    const uniforms = {night:Shapes.night,clockTime:{value:0},brolly,room:{value:room},player}
    const mat = new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,vertexColors:true,side:THREE.DoubleSide,defines:indoor ? {CARRIED:''} : {STRAIGHT:''}})
    const o = Planet.get(town), r = o.r+1, dry = town !== 'tokyo' // Tokyo's weather is its own
    list.forEach((p,j) => {
      const k = p.figure || (kinds.includes(p.kind) ? p.kind : p.kind === 'eat' ? 'pack' : ['suit','office','pack','long','hood'][j%5])
      if (!groups.has(k)) groups.set(k,[])
      const one = {...p,j}; groups.get(k).push(one)
      if (!indoor && p.kind !== 'rain' && j%7 && !dry) { if (!groups.has('brolly')) groups.set('brolly',[]); groups.get('brolly').push({...p,j,twin:one}) }
    })
    const batches = []
    for (const [k,people] of groups) {
      const g = new THREE.InstancedBufferGeometry(), source = Figures.make(k)
      for (const name in source.attributes) g.setAttribute(name,source.attributes[name])
      g.instanceCount = people.length
      function attr (name,n,live = true) {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(n*people.length),n)
        if (live) a.setUsage(THREE.DynamicDrawUsage)
        g.setAttribute(name,a)
        return a
      }
      const base = attr('base',3), up = attr('upAxis',3), front = attr('front',3), step = attr('stepData',4)
      const accent = attr('accent',3), job = attr('job',1), gait = attr('gait',3)
      people.forEach((p,j) => {
        const c = new THREE.Color(k === 'brolly' ? VINYL[p.j*5%VINYL.length] : tones[(p.j*17+3)%tones.length]).convertSRGBToLinear()
        p.ink = c
        p.job = (k === 'brolly' ? 8+p.j*.618%1*.8 : ({clerk:1,maid:1,cook:2,phone:3,sit:4,eat:5,browse:6,rain:7,trolley:7})[p.kind] || 0)
        // Stable across culling and shared with the separate umbrella batch.
        const slim = Figures.feminine(k === 'brolly' ? p.kind : k)
        const pocket = ['hood','coat','phone'].includes(k)
        const stride = (indoor ? 1.16 : slim ? 1.34 : 1.46) + .14*(p.j*.75487766%1)
        p.gait = [stride,(slim ? .023 : .012)*(pocket ? -1 : 1),.019+.029*(p.j*.41421%1)]
        p.rate = 2*PI/(stride*(p.scale || .96))
        if (indoor) {
          const q = p.path || []
          p.route = [[p.x,p.z],...q,[p.x,p.z]]
          p.far = [0]
          for (let i=1;i<p.route.length;i++) p.far.push(p.far[i-1]+hypot(p.route[i][0]-p.route[i-1][0],p.route[i][1]-p.route[i-1][1]))
          p.long = p.far[p.far.length-1]
        }
      })
      const mesh = new THREE.Mesh(g,mat); mesh.userData.casts = true // (cast.js)
      if (!batches.length) g.addEventListener('dispose',() => mat.dispose())
      mesh.frustumCulled = false
      if (indoor) mesh.userData.wide = 3+Math.max(...people.map((p) => Math.max(...p.route.map(([x,z]) => hypot(x,z)))))
      if (indoor) mesh.onBeforeRender = () => {
        let a = root
        while (a && !a.userData.carry) a = a.parent
        if (a) room.multiplyMatrices(a.userData.carry,root.matrixWorld)
        else room.copy(root.matrixWorld)
      }
      root.add(mesh); batches.push({people,base,up,front,step,accent,job,gait,mesh,g,rain:k === 'brolly'})
    }
    const all = ['base','up','front','step','accent','job','gait']
    function update (now = Date.now(), sight = null) { // sight: those one cannot see are left out (sight.js)
      const least = sight && sight.high(3), past = sight && cos(Math.acos(least)+4/r) // well behind the horizon, where no turn of the head shows them
      const time = now*.001
      uniforms.clockTime.value = time% (200*PI)
      for (let b=0;b<batches.length;b++) {
        const {people,base,up,front,step,accent,job,gait,mesh,g,rain} = batches[b]
        mesh.visible = !rain || brolly.value > 0; if (!mesh.visible) continue
        let j = 0
        for (let n=0;n<people.length;n++) {
          const p = people[n]
          if (indoor) {
            let x=p.x,z=p.z,yaw=p.yaw || 0, walk=0, phase=p.j*2.37
            if (p.move) { // somebody else says where (bullet_folk.js)
              const m = p.move(); if (!m) continue
              base.setXYZ(j,m.x,m.y+(m.sit ? .06 : 0),m.z); front.setXYZ(j,sin(m.yaw),0,cos(m.yaw)); up.setXYZ(j,0,1,0); step.setXYZW(j,phase+(m.gone || 0)*p.rate,m.walk,p.scale || .96,m.seen)
              accent.setXYZ(j,p.ink.r,p.ink.g,p.ink.b); job.setX(j,m.sit ? 4 : 0); gait.setXYZ(j,...p.gait); j++; continue
            }
            if (p.long) {
              const s = (time*.84+p.j)% (p.long+2)
              if (s < p.long) {
                let i=1
                while (p.far[i]<=s) i++
                const a=p.route[i-1], c=p.route[i], u=(s-p.far[i-1])/(p.far[i]-p.far[i-1])
                x=a[0]+u*(c[0]-a[0]); z=a[1]+u*(c[1]-a[1])
                yaw=Math.atan2(c[0]-a[0],c[1]-a[1]); walk=smooth(min(s,p.long-s)*4); phase+=s*p.rate
              }
            }
            base.setXYZ(j,x,(p.y || 0)+(/^(sit|eat)$/.test(p.kind) ? .06 : 0),z); front.setXYZ(j,sin(yaw),0,cos(yaw)); up.setXYZ(j,0,1,0)
            step.setXYZW(j,phase,walk,p.scale || .96,1)
          } else {
            if (p.nap>now && p.nap<now+NAP) continue
            const {run,len,lanes} = p.path, crossing=lanes && lanes.length>0 // whoever crosses a street looks first (tokyo_manners.js)
            let s, walk=1, seen
            if (crossing) {
              const q=rain ? p.twin : p
              if (!rain) { Manners.walk(p,now); p.v=null }
              if (!q || !q.seen) continue
              s=q.s; seen=q.seen; walk=q.still ? 0 : 1
            } else {
              const period=len/p.pace+p.wait, elapsed=(time+p.offset*period)%period, stop=min(.85,len*.19)
              s=elapsed*p.pace-min(p.wait,max(0,elapsed-stop/p.pace))*p.pace
              if (p.wait) walk=smooth(abs(s-stop)*3)
              seen=smooth(min(s,len-s)/.85)
            }
            const pos=clamp(s/len)*(run.length-1), i=min(run.length-2,Math.floor(pos)), u=pos-i
            const a=run[i].v,c=run[i+1].v
            const x=a[0]+u*(c[0]-a[0]),y=a[1]+u*(c[1]-a[1]),z=a[2]+u*(c[2]-a[2])
            if (crossing && !rain) p.v=[x,y,z]
            if (!dry) seen*=Manners.beside(x,y,z)
            const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2], l=1/Math.sqrt(dx*dx+dy*dy+dz*dz)
            if (sight && !sight.stands(x,y,z,4,least)) { if (sight.level(x,y,z)<past) p.nap=now+NAP*(.7+.29*(p.j*.618%1)); continue }
            const R=r+(run[i].h || 0)+u*((run[i+1].h || 0)-(run[i].h || 0)); base.setXYZ(j,o.space[0]+x*R,o.space[1]+y*R,o.space[2]+z*R)
            up.setXYZ(j,x,y,z); front.setXYZ(j,dx*l,dy*l,dz*l)
            step.setXYZW(j,s*p.rate+p.j*2.37,walk,p.scale,seen)
          }
          accent.setXYZ(j,p.ink.r,p.ink.g,p.ink.b); job.setX(j,p.job); gait.setXYZ(j,...p.gait); j++
        }
        g.instanceCount = j; mesh.visible = j > 0
        for (const name of all) { const a = batches[b][name]; a.updateRange.count = j*a.itemSize; a.needsUpdate = j > 0 }
      }
    }
    root.updateTime = update
    update()
    return root
  }
  function outdoors () { return batch(cast(paths()),false) }
  const walkers = (list,town) => batch(list,false,town)
  function indoors (list) { return batch(list,true) }
  function follow (pos) {
    if (!player.value) player.value = new THREE.Vector3()
    if (pos) Planet.bend(player.value.copy(pos))
    else player.value.set(1e5,0,0)
  }
  return { brolly, kinds, ordinary, paths, cast, walkers, outdoors, indoors, follow }
})()
if (typeof module !== 'undefined') module.exports = Crowd
else window.Crowd = Crowd
