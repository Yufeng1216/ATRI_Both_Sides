// Left-hand traffic. The timetable and each wheel depend only on wall time.
/* global THREE, Shapes, Roads, TokyoMap, TokyoPlan, Train, Planet */
'use strict'
const Traffic = (() => {
  const { PI, sin, cos, min, max, abs, hypot } = Math
  const pm = [-1,1], ink = 0x111728, tyre = 0x090c15, nickel = 0x90a6b9, white = 0xe6f2ff
  const paint = { taxi:0x151c35, kei:0xcde2e7, truck:0x47879e, bus:0x284576, post:0xe42737, scooter:0xefa735, family:0x5492b4, limo:0x101321 }
  const half = { taxi:1.29, kei:1.05, truck:1.45, bus:1.98, post:1.09, scooter:.83, family:1.19, limo:1.54 }
  const wheel = .211, CLOSE = 22 // blocks
  function model (kind) {
    const f = new Shapes.Form(), tags = [], b = f.box.bind(f)
    const taxi = kind === 'taxi', truck = kind === 'truck', bus = kind === 'bus', post = kind === 'post'
    const van = post || kind === 'kei', bike = kind === 'scooter', saloon = kind === 'limo' || kind === 'family'
    const body = paint[kind], l = half[kind], w = bike ? .19 : van ? .476 : .54
    const z = l*(bike ? .687 : .638), roof = bus ? 1.68 : truck || van ? 1.423 : saloon ? 1.06 : 1.277
    let flag = 0
    function mark (n) {
      while (tags.length < f.parts.body.length) tags.push(flag)
      flag = n
    }
    function face (c,...points) {
      const g = new THREE.BufferGeometry()
      const a = [points[0],points[1],points[2]]
      if (points.length === 4) a.push(points[2],points[3],points[0])
      g.setAttribute('position',new THREE.Float32BufferAttribute(a.flat(),3)); g.computeVertexNormals()
      f.add(g,c)
    }
    function disc (x,y,q,r,d,c,n=10) {
      f.add(new THREE.CylinderGeometry(r,r,d,n),c,x,y,q,0,0,PI/2,{edged:true})
    }
    // Octagonal sections keep the shoulders, bonnet and sill crisp.
    function shell (c,rows) {
      const layers = rows.map(([y,a,back,front,s]) => [
        [-a+s,y,front],[a-s,y,front],[a,y,front-s],[a,y,back+s],[a-s,y,back],[-a+s,y,back],[-a,y,back+s],[-a,y,front-s]
      ])
      layers.forEach((p,i) => {
        if (i) for (let j=0;j<8;j++) {
          const q = layers[i-1], k = (j+1)%8
          face(c,q[j],q[k],p[k],p[j])
        }
        if (!i || i === layers.length-1) for (let j=2;j<8;j++) face(c,p[0],p[j-1],p[j])
      })
    }
    for (const e of pm) {
      mark(e)
      for (const s of bike ? [0] : pm) {
        disc(s*(w-.052),wheel,e*z,wheel,.147,tyre,12)
        for (const side of bike ? pm : [s]) {
          disc(s*(w-.052)+side*.086,wheel,e*z,.133,.03,nickel,10)
          for (let j=0;j<5;j++) {
            const a = j*2*PI/5
            const point = (r,d) => [s*(w-.052)+side*.109,wheel+r*sin(a)+d*cos(a),e*z+r*cos(a)-d*sin(a)]
            face(ink,point(.028,-.009),point(.109,-.022),point(.109,.022),point(.028,.009))
          }
        }
      }
    }
    mark(0)
    if (bike) {
      shell(body,[[.259,.138,-.53,.54,.075],[.357,.188,-.684,.51,.081],[.569,.177,-.675,.029,.065]])
      b(.327,.126,.76,ink,0,.593,-.287)
      b(.355,.452,.125,body,0,.55,.44,-.21)
      b(.067,.68,.067,nickel,0,.53,.491,-.22)
      b(.63,.047,.054,ink,0,.856,.343)
      b(.38,.38,.35,white,0,.829,-.552)
      b(.39,.052,.364,body,0,.839,-.552)
      b(.121,.113,.58,ink,0,.27,-.323)
      for (const s of pm) b(.043,.252,.043,nickel,s*.078,.307,z,-.29)
      b(.4,.068,.374,body,0,1.014,-.552)
      b(.341,.52,.25,ink,0,.87,-.067,.17)
      b(.132,.11,.114,ink,0,1.164,0)
      f.add(new THREE.IcosahedronGeometry(.199,0),body,0,1.34,.036,0,0,0,{edged:true})
      b(.285,.125,.132,ink,0,1.336,.156)
      for (const s of pm) {
        b(.113,.133,.379,ink,s*.146,.627,.129)
        b(.111,.338,.126,ink,s*.146,.502,.253,.29)
        b(.12,.095,.207,tyre,s*.146,.36,.268)
        b(.103,.105,.4,ink,s*.186,.939,.169,.477)
        b(.022,.18,.023,nickel,s*.255,.935,.342)
        b(.113,.076,.044,ink,s*.255,1.013,.34)
        mark(4*s); b(.077,.056,.054,0xff9229,s*.139,.612,.55)
        mark(0)
      }
      mark(2); b(.184,.125,.069,white,0,.749,.474)
      mark(3); b(.174,.067,.049,0xf53e49,0,.517,-.695)
      mark(0); b(.216,.1,.035,white,0,.41,-.691)
    } else {
      const sill = bus ? .846 : .705, nose = truck || bus || van ? l-.069 : l-.49
      const rear = truck ? .249 : saloon ? -l+.386 : -l+.043
      const rake = truck || bus ? .077 : van ? .134 : .338, slope = saloon ? .289 : .064
      const a = w-.036, h = roof-sill, top = w-.083
      shell([tyre,body],[[.195,w-.063,-l+.074,l-.078,.064],[.326,w,-l,l,.085],[sill-.077,w,-l,l,.089],[sill,a,-l+.04,l-.048,.075]])
      shell([0x19283c,0x7194ae],[[sill,a,rear,nose,.059],[roof,top,rear+slope,nose-rake,.075]])
      shell(body,[[roof,top+.018,rear+slope-.02,nose-rake+.02,.08],[roof+.068,top-.048,rear+slope+.044,nose-rake-.047,.09]])
      const mid = (rear+nose)/2
      for (const s of pm) {
        b(.029,.055,l*1.79,nickel,s*(w+.006),.482,0)
        b(.034,.061,z*2-.43,ink,s*(w-.008),.258,0)
        b(.071,hypot(h,rake)+.012,.068,body,s*(a-.031),sill+h*.5,nose-.044-rake*.5,-Math.atan(rake/h),0,s*.084)
        b(.071,hypot(h,slope)+.012,.08,body,s*(a-.031),sill+h*.5,rear+.04+slope*.5,Math.atan(slope/h),0,s*.084)
        const count = truck ? 1 : bus ? 6 : van ? 3 : 2
        for (let j=0;j<count;j++) {
          const q = rear+(j+.5)*(nose-rear)/count
          if (j) {
            b(.038,h,.049,ink,s*(a-.009),sill+h*.5,q-(nose-rear)/count*.5,0,0,s*.079)
            if (!bus) b(.02,.264,.014,ink,s*(w+.003),.514,q-(nose-rear)/count*.5)
          }
          if (!bus) b(.046,.036,.145,nickel,s*(w+.021),.593,q-.114)
        }
        b(.158,.032,.057,ink,s*(w+.018),sill+.11,nose-.173)
        b(.139,.094,.099,body,s*(w+.114),sill+.139,nose-.171)
        b(.091,.057,.016,nickel,s*(w+.119),sill+.142,nose-.226)
        b(.43,.025,.026,ink,s*.211,sill+.055,nose-rake*.055/h+.029,0,.09,.123)
        b(.31,.098,.048,ink,s*.309,.536,l-.005)
        mark(2); b(.238,.069,.029,0xfff4c2,s*.296,.541,l+.028)
        mark(3); b(.124,.213,.051,0xff273c,s*(w-.146),.522,-l-.009)
        mark(4*s)
        for (const e of pm) b(.074,.061,.052,0xff981e,s*(w-.119),.425,e*(l+.016))
        mark(0)
        if (bus) {
          b(.041,.181,3.75,0x63d5cc,s*(w+.012),.66,0)
          for (let j=0;j<6;j++) {
            mark(9)
            b(.022,.079,.472,0xffc573,s*(top+.013),roof-.087,(j-2.5)*.619)
            mark(0)
          }
        }
      }
      // The driver and the fare light sit on the inside face of the dark windscreen.
      const tilt = -Math.atan(rake/h)
      f.turn(0,sill+.018,nose+.017,tilt,0,0,() => {
        const shadow = (x,y,r,d,n) => {
          const p = j => [x+r*cos(j*2*PI/n),y+d*sin(j*2*PI/n),0]
          for (let j=2;j<n;j++) face(ink,p(0),p(j-1),p(j))
        }
        shadow(-.204,.088,.153,.078,8)
        shadow(-.204,.208,.076,.094,10)
        b(.145,.019,.021,ink,-.204,.258,0)
        if (taxi) {
          b(.243,.114,.024,tyre,.214,.137,0)
          mark(6)
          face(0xff3341,[.104,.092,.019],[.324,.092,.019],[.324,.182,.019],[.104,.182,.019])
          mark(0)
        }
      })
      b(.44,.136,.037,ink,0,.516,l+.013)
      for (let j=0;j<3;j++) b(.392,.014,.022,nickel,0,.473+j*.044,l+.041)
      for (const s of pm) {
        b(w*1.78,.08,.082,body,0,.29,s*l)
        b(.291,.132,.039,taxi ? 0x096348 : 0xd2dadf,0,.372,s*(l+.046))
        mark(taxi ? 7 : 8)
        const plate = (x,y) => [s*x,y,s*(l+.069)]
        face(white,plate(-.124,.319),plate(.124,.319),plate(.124,.425),plate(-.124,.425))
        mark(0)
      }
      if (taxi) {
        b(.391,.049,.173,ink,0,roof+.084,mid)
        mark(2); shell(0xffe89a,[[roof+.106,.156,mid-.062,mid+.062,.026],[roof+.226,.117,mid-.046,mid+.046,.018]])
        mark(0)
      }
      if (truck) {
        b(1.084,1.199,1.647,white,0,1.234,-.618)
        for (const s of pm) {
          b(.032,1.18,.052,nickel,s*.548,1.237,-1.42)
          b(.036,.148,1.62,body,s*.547,1.219,-.615)
          b(.039,1.09,.045,nickel,s*.261,1.231,-1.458)
          b(.18,.046,.047,ink,s*.303,1.066,-1.485)
        }
      }
      if (post || van) for (const s of pm) {
        b(.062,h+.024,.99,body,s*(a-.018),sill+h*.5,-.416,0,0,s*.079)
        b(.031,.095,.904,white,s*(a+.027),sill+.21,-.416,0,0,s*.079)
      }
      if (taxi || saloon) {
        for (const s of pm) {
          b(.02,.033,nose-rear-.142,nickel,s*(a+.008),sill+.015,mid)
          b(.024,.029,nose-rear-rake-slope-.13,nickel,s*(top+.01),roof-.014,mid-(rake-slope)*.5)
        }
      }
      if (!truck) {
        b(.33,.026,.031,ink,0,sill+.074,rear+slope*.074/h-.017,0,0,-.118)
        b(.257,.034,.028,body,0,sill-.091,-l-.012)
        mark(3); b(.232,.035,.033,0xff2939,0,roof-.021,rear+slope-.021)
        mark(0)
      }
      if (bus) {
        b(.767,.164,1.164,nickel,0,roof+.146,-.453)
        for (let i=0;i<6;i++) b(.53,.016,.044,ink,0,roof+.232,-.834+i*.15)
        b(.68,.162,.068,ink,0,roof-.115,nose-rake+.045)
        mark(2); b(.49,.071,.021,0xffcb60,0,roof-.115,nose-rake+.091)
      }
    }
    mark(0)
    const floor = j => [sin(j*PI/8)*(bike ? .31 : w*1.17),.016,cos(j*PI/8)*l*1.015]
    for (let j=0;j<16;j++) face(0x363348,[0,.016,0],floor(j),floor(j+1))
    const g = f.meshes()[0].geometry, ids = [], uv = []
    f.parts.body.forEach((p,i) => {
      for (let j=0;j<p.attributes.position.count;j++) {
        ids.push(tags[i])
        uv.push(tags[i] >= 6 && tags[i]<=8 ? [0,1,1,1,0,0][j] : 0,tags[i] >= 6 && tags[i]<=8 ? [0,0,1,1,1,0][j] : 0)
      }
    })
    g.setAttribute('part',new THREE.Float32BufferAttribute(ids,1))
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    g.userData.axle = z
    return g
  }

  const vertexShader = `
    attribute vec3 base, upAxis, front, coat;
    attribute vec4 state;
    attribute float part;
    uniform vec2 axles;
    uniform float night;
    varying vec3 paint;
    varying vec2 label;
    varying float fade;
    void main(){
      vec3 p=position;
      if(abs(part)==1.){
        vec2 hub=vec2(.211,part>0. ? axles.y : axles.x);
        float a=state.x;
        p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*(p.yz-hub)+hub;
      }
      mat3 axes=mat3(cross(upAxis,front),upAxis,front);
      vec3 n=axes*normal;
      float tone=.48+.37*step(.03,dot(n,normalize(upAxis+vec3(-.6,.4,.3))))+.15*max(0.,normal.y);
      paint=pow(part==10. ? coat : color,vec3(1.6))*tone*(1.-night*.66);
      if(part==10.) paint+=vec3(.03,.04,.058)*(.35+.65*max(0.,dot(n,upAxis)))*(1.-night*.8); // the sky on the paint
      if(part==2.) paint=mix(color*.79,vec3(1.,.95,.68),night);
      if(part==9.) paint=mix(vec3(.08,.15,.21),vec3(1.,.66,.32),night);
      if(part==3.) paint=vec3(.69+.31*night,.018,.032)*(1.+state.w*.6);
      if(part*state.y==4.) paint=vec3(1.,.47,.018);
      label=part>=6. && part<=8. ? vec2(uv.x,(uv.y+8.-part)/3.) : vec2(-1.);
      fade=state.z;
      gl_Position=projectionMatrix*viewMatrix*vec4(base+axes*p,1.);
    }`
  const fragmentShader = `
    uniform sampler2D fare;
    varying vec3 paint;
    varying vec2 label;
    varying float fade;
    void main(){
      if(fade<=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))))) discard;
      vec3 c=paint;
      if(label.x>=0.) c=texture2D(fare,label).rgb;
      gl_FragColor=vec4(c,1.);
      #include <encodings_fragment>
    }`
  function lettering () {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 256; canvas.height = 384
    const c = canvas.getContext('2d')
    c.fillStyle = 'black'; c.fillRect(0,0,256,128)
    c.fillStyle = '#ff1a08'; c.font = 'bold 116px sans-serif'; c.textAlign = 'center'
    c.fillText('空車',128,104)
    for (let i=1;i<=2;i++) {
      const y=i*128
      c.fillStyle=i===1 ? '#012612' : '#ccd2da'; c.fillRect(0,y,256,128)
      c.fillStyle=i===1 ? '#f5fff8' : '#04190f'
      c.font='bold 36px sans-serif'; c.fillText('品川  500',128,y+39)
      c.font='bold 80px monospace'; c.fillText(i===1 ? '27-16' : '81-39',128,y+113)
    }
    return new THREE.CanvasTexture(canvas)
  }
  // Where two rounds cross, one of two cars that would touch fades away until the other has passed.
  function apart (cars,now) {
    for (const c of cars) locate(c,now)
    const near = 2.6/(TokyoMap.R+1)
    for (let i=1;i<cars.length;i++) for (let j=0;j<i;j++) {
      const a=cars[i],b=cars[j]
      if (b.fade<.05 || abs(a.v[0]-b.v[0])>near || abs(a.v[1]-b.v[1])>near || abs(a.v[2]-b.v[2])>near) continue
      a.fade*=smooth((distance(a.v,b.v)-1.7)/.8)
    }
  }
  // Your own car (car.js): whoever would drive into it fades away, as they do for one another. { v, t } or null
  let mine = null, all = []
  function yours (cars) {
    all=cars
    if (!mine || mine.h>1.2) return // up on the expressway it is in nobody's way here (shuto_cars.js)
    const {v,t,long,wide}=mine, R=TokyoMap.R+1, right=[t[1]*v[2]-t[2]*v[1],t[2]*v[0]-t[0]*v[2],t[0]*v[1]-t[1]*v[0]]
    for (const c of cars) {
      if (c.v[0]*v[0]+c.v[1]*v[1]+c.v[2]*v[2]<.995) continue
      const d=[c.v[0]-v[0],c.v[1]-v[1],c.v[2]-v[2]], on=a => abs(d[0]*a[0]+d[1]*a[1]+d[2]*a[2])*R, along=abs(c.t[0]*t[0]+c.t[1]*t[1]+c.t[2]*t[2])
      c.fade*=smooth((max(on(right)-wide-.6*along-half[c.kind]*(1-along),on(t)-long-half[c.kind]*along-.6*(1-along))+.12)/.5)
    }
  }
  const about = v => all.filter(c => c.fade>.4 && c.v[0]*v[0]+c.v[1]*v[1]+c.v[2]*v[2]>.985)
  function fleet (list) {
    const root = new THREE.Group(), batches = [], fare = lettering()
    for (const kind in half) for (const fine of window.Autos && Autos.has(kind) ? [true,false] : [null]) { // fine: close by; the plain one further off (tokyo_autos.js)
      const cars = list.filter(c => c.kind === kind)
      if (!cars.length) continue
      const g = new THREE.InstancedBufferGeometry(), source = fine === null ? model(kind) : Autos.model(kind,fine)
      g.instanceCount = cars.length
      for (const k in source.attributes) g.setAttribute(k,source.attributes[k])
      const uniforms = {night:Shapes.night,axles:{value:new THREE.Vector2(...(source.userData.axles || [-source.userData.axle,source.userData.axle]))},fare:{value:fare}}
      const mat = new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,vertexColors:true,side:THREE.DoubleSide,defines:{STRAIGHT:''}})
      g.addEventListener('dispose',() => mat.dispose())
      if (!batches.length) g.addEventListener('dispose',() => { if (fare) fare.dispose() })
      function attr (name,n) {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(n*cars.length),n)
        a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name,a)
        return a
      }
      const base = attr('base',3), up = attr('upAxis',3), front = attr('front',3), state = attr('state',4), coat = attr('coat',3)
      for (const [n,c] of cars.entries()) if (!c.coat) c.coat = window.Autos ? Autos.coat(kind,n) : new THREE.Color(0xffffff)
      const mesh = new THREE.Mesh(g,mat); mesh.userData.casts = true // (cast.js)
      mesh.frustumCulled = false
      root.add(mesh); batches.push({cars,base,up,front,state,coat,fine,mesh,g})
    }
    const o = Planet.get('tokyo'), r = o.r+1
    const moving = list.filter(c => c.route && !c.deck), deck = list.some(c => c.deck)
    root.updateTime = (now = Date.now(), sight = null) => { // sight: those one cannot see are left out (sight.js)
      const least = sight && sight.high(5)
      Manners.drive(now); apart(moving,now); yours(moving)
      for (const c of moving) if (c.past>now) c.fade*=Manners.fade(c)
      if (deck) window.ShutoCars.move(now,mine)
      for (let j=0;j<batches.length;j++) {
        const {cars,base,up,front,state,coat,fine,mesh,g} = batches[j]
        let i = 0
        for (let n=0;n<cars.length;n++) {
          const car = cars[n]
          if (car.route) {
            const {v,t} = car, w = car.up || v, l = r+(car.h || 0)
            if (sight && !sight.stands(v[0],v[1],v[2],9,least)) continue
            if (fine !== null && fine !== (!sight || sight.gap(v[0],v[1],v[2]) < CLOSE)) continue
            base.setXYZ(i,o.space[0]+v[0]*l,o.space[1]+v[1]*l,o.space[2]+v[2]*l)
            up.setXYZ(i,w[0],w[1],w[2]); front.setXYZ(i,t[0],t[1],t[2])
          } else {
            if (fine === false) continue
            base.setXYZ(i,car.x,0,car.z)
            up.setXYZ(i,0,1,0); front.setXYZ(i,sin(car.yaw),0,cos(car.yaw))
          }
          state.setXYZW(i,(car.s || 0)/wheel,now%740<375 ? car.signal || 0 : 0,car.fade ?? 1,car.stop ? 1 : 0); coat.setXYZ(i,car.coat.r,car.coat.g,car.coat.b); i++
        }
        g.instanceCount = i; mesh.visible = i > 0
        for (const a of [base,up,front,state,coat]) { a.updateRange.count = i*a.itemSize; a.needsUpdate = i > 0 }
      }
    }
    root.updateTime()
    return root
  }

  const mod = (x,m) => (x%m+m)%m
  const smooth = x => (x=min(1,max(0,x)), x*x*(3-2*x))
  const distance = (a,b) => hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])*(TokyoMap.R+1)

  // All trains run the same timetable. Find each barrier's window just once.
  function barriers () {
    const rail = TokyoMap.rail, period = Train.ROUND/Train.TRAINS
    return TokyoPlan.crossings().map(s => {
      const v = rail.at(s).v
      const stop = Train.STOPS.reduce((best,q) => mod(s-q.s,rail.LONG)<mod(s-best.s,rail.LONG) ? q : best)
      let lo=stop.from+Train.WAIT, hi=lo+stop.run
      for (let i=0;i<16;i++) {
        const t = (lo+hi)*.5
        if (mod(rail.near(Train.at(t*1000).v)[0]-stop.s,rail.LONG) < mod(s-stop.s,rail.LONG)) lo=t
        else hi=t
      }
      const centre = lo+Train.STEP/8.8
      function edge (side) {
        let a=0,b=period*.5
        for (let j=0;j<14;j++) {
          const t=(a+b)*.5
          if (Train.soon((centre+side*t+period)*1000,v)) a=t
          else b=t
        }
        return centre+side*b
      }
      return {v,period,start:edge(-1),end:edge(1)}
    })
  }

  function route (loop,gates,blocked) {
    const { LONG, points, far, turns, tips } = loop
    const stops = [], time = [0], danger = tips.slice()
    const delta = (a,b) => mod(a-b+LONG*.5,LONG)-LONG*.5
    for (const gate of gates) {
      let last=-100, best=Infinity
      for (let j=0;j<points.length;j++) {
        const d=distance(points[j],gate.v)
        if (d>2.7) continue
        if (far[j]-last>8) { stops.push({gate,s:far[j]}); best=Infinity }
        if (d<best) { stops[stops.length-1].s=far[j]; best=d }
        last=far[j]
      }
    }
    const unique = stops.filter((a,i) => !stops.slice(0,i).some(b => abs(delta(a.s,b.s))<8))
    // Oblique approaches need a longer run-in than a perpendicular crossing.
    for (const stop of unique) {
      let lead=4.9
      while (lead<14 && abs(TokyoMap.rail.near(loop.at(stop.s-lead).v)[1])<4.25) lead+=.35
      stop.line=mod(stop.s-lead,LONG)
      stop.early=(lead+6.5)/3.72
    }
    const gaps = new Float32Array(points.length), signal = new Int8Array(points.length)
    for (let j=0;j<points.length;j++) {
      const p = points[j], key = TokyoMap.WARDS[TokyoMap.ward(p)].key
      let speed = /^(shibuya|shinjuku|akihabara|ikebukuro)$/.test(key) ? 2.76 : 3.91
      if (blocked(p,.68)) danger.push(far[j])
      for (const [s,a] of turns) {
        const d=delta(s,far[j])
        if (abs(d)<4.5) speed*=1-.49*min(1,abs(a))*smooth(1-abs(d)/4.5)
        if (d<4.6 && d>-.85 && abs(a)>.49) signal[j]=a<0 ? 1 : -1
      }
      for (const stop of unique) if (delta(far[j],stop.line)>-.65 && delta(far[j],stop.s)<6.2) speed=3.72
      time.push(time[j]+(far[j+1]-far[j])/speed)
    }
    for (let j=0;j<points.length;j++) {
      let d=100
      for (const s of danger) d=min(d,abs(delta(far[j],s)))
      gaps[j]=d
    }
    let duration = time[time.length-1]
    for (const stop of unique) {
      const s = stop.line
      let j=0
      while (far[j+1]<s) j++
      stop.at=time[j]+(time[j+1]-time[j])*(s-far[j])/(far[j+1]-far[j])
    }
    unique.sort((a,b) => a.at-b.at)
    unique.forEach((q,i) => { q.span=mod(unique[(i+1)%unique.length].at-q.at,duration) || duration })
    // At two nearby crossings budget the recovery time on the return bend.
    for (const q of unique) if (q.span<17) {
      const at=q.at, span=q.span, extra=17-span
      const change = t => {
        const age=mod(t-at,duration)
        return smooth((age-3.6)/(span-4.6))
      }
      const zero=change(0)
      const stretch = t => t+extra*(change(t)-zero+(at>0 && t>=at ? 1 : 0))
      for (let j=0;j<time.length-1;j++) time[j]=stretch(time[j])
      for (const p of unique) p.at=stretch(p.at)
      duration+=extra; time[time.length-1]=duration
      q.span+=extra
    }
    return {loop,stops:unique,time,duration,gaps,signal}
  }
  // Time spent waiting is recovered gradually before the following crossing.
  function locate (car,now) {
    const {loop,stops,time,duration,gaps,signal} = car.route
    const clock = now/1000
    let t = mod(clock+car.offset,duration)
    car.stop=false
    for (let i=0;i<stops.length;i++) {
      const {gate,at,span,early} = stops[i], age=mod(t-at+.5,duration)-.5
      if (age>=span-.5) continue
      const arrival=clock-age
      const phase=mod(arrival-gate.start+early,gate.period)
      const delay=gate.end-gate.start+early+.3-phase
      if (delay>0) {
        const ramp=min(.5,delay/2)
        let elapsed=age
        if (age<ramp) elapsed=age < -ramp ? age : -((ramp-age)**2)/(4*ramp)
        else if (age<delay-ramp) elapsed=0
        else if (age<delay+ramp) elapsed=(age-delay+ramp)**2/(4*ramp)
        else elapsed=age-delay+delay*smooth((age-delay-ramp)/min(19,span-.5-delay-ramp))
        car.stop=age<delay
        t=mod(at+elapsed,duration)
      }
      break
    }
    let a=0,b=time.length-1
    while (b-a>1) { const m=(a+b)>>1; if (time[m]<=t) a=m; else b=m }
    const k=(t-time[a])/(time[b]-time[a])
    car.s=loop.far[a]+k*(loop.far[b]-loop.far[a])
    car.signal=signal[a]
    car.fade=smooth((gaps[a]-half[car.kind]-.47)/1.56)
    loop.sample(car.s,car)
    return car
  }
  // Worked out piece by piece, so that the window does not stand still meanwhile.
  function * plan () {
    const graph=Roads.build(); yield
    const gates=barriers(); T.gates=() => gates; T.graph=graph; yield
    const blocked=Roads.obstacles(TokyoPlan), routes=[]; yield
    for (const l of graph.loops) if (l.LONG>16) { routes.push(route(l,gates,blocked)); yield }
    const sum=routes.reduce((n,r) => n+r.duration,0), cars=[]
    const other = ['kei','family','post','truck','scooter','kei','bus','family','truck','scooter']
    routes.forEach((r,i) => {
      const count=max(1,Math.round(r.duration*80/sum))
      for (let j=0;j<count;j++) {
        const id=cars.length
        const kind=id%3 ? 'taxi' : other[(id/3)%other.length]
        cars.push({route:r,kind,offset:r.duration*(j+((i*19+7)%31)/31)/count,v:[0,0,0],t:[0,0,0]})
      }
    })
    for (const key of ['ginza','roppongi']) {
      const car=cars.find(c => c.kind==='taxi' && c.route.loop.edges.some(e => TokyoMap.WARDS[e.s.i].key===key))
      if (car) car.kind='limo'
    }
    return {graph,gates,routes,cars}
  }
  function schedule () { const p=plan(); let r; do r=p.next(); while (!r.done); return r.value }
  function outdoors () { return fleet(schedule().cars) }
  const T = { half, model, fleet, apart, plan, schedule, locate, outdoors, about, yours: m => { mine=m }, mine: () => mine }
  return T
})()
if (typeof module !== 'undefined') module.exports = Traffic
else window.Traffic = Traffic
