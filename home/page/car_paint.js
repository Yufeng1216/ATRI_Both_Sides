// What your car is made of, for the graphics card: one lacquer for everything on it. How much of the town it mirrors is told point by
// point (`coat`: 0 cloth, 0.3 plastic, 1 paint, 2 chrome), and the town is a sum: a sky, a row of houses with lit windows at night, a
// street. The houses stand still while the car turns and stream past while it drives. No lines of ink inside it (its alpha, ink.js).
/* global Planet, Shapes, THREE */
'use strict'
const CarPaint = (() => {
  const NONE = { value: 0 }; const C = { way: { value: 0 }, yaw: { value: 0 }, lamp: { value: 0 } } // how far it has gone, where it looks, whether its lamps inside are on
  const VERTEX = `attribute float coat; varying float vCoat; varying vec3 vUp1, vAt1, vRight1, vAhead1, vSkin1;
void main() {`
  const MOVED = `#include <project_vertex>
	#ifdef CARRIED
	mat3 whole = mat3( viewMatrix * carry * modelMatrix );
	#else
	mat3 whole = mat3( viewMatrix * modelMatrix );
	#endif
	vCoat = coat; vSkin1 = whole * objectNormal; vUp1 = whole * vec3( 0., 1., 0. ); vRight1 = whole * vec3( 1., 0., 0. ); vAhead1 = whole * vec3( 0., 0., -1. ); vAt1 = - mvPosition.xyz;`
  const TOWN = `
uniform float night, way, yaw, lamp, empty; varying float vCoat; varying vec3 vUp1, vAt1, vRight1, vAhead1, vSkin1;
float one( float n ) { return fract( sin( n * 91.7 ) * 4375.5 ); }
vec3 town( vec3 d ) { // d: right, up, ahead of the car
	float a = atan( d.x, d.z ) - yaw; float side = way * .16 * sign( d.x ) * smoothstep( .25, .9, abs( d.x ) ); float x = ( a * 3.2 + side ) * 2.4; float n = floor( x ); float high = .07 + .27 * one( n ) * one( n + 7. );
	vec3 sky = mix( mix( vec3( .9, .95, 1. ), vec3( .42, .56, .78 ), smoothstep( .05, .85, d.y ) ), mix( vec3( .3, .26, .42 ), vec3( .035, .05, .12 ), smoothstep( .02, .5, d.y ) ), night );
	vec3 wall = mix( vec3( .2, .24, .31 ) * ( .7 + .6 * one( n + 3. ) ), vec3( .05, .06, .1 ), night );
	float f = fract( x ); vec2 w = vec2( f * 4., d.y * 34. ); float open = step( .22, fract( w.x ) ) * step( .35, fract( w.y ) ) * step( .45, one( n * 5. + floor( w.x ) * 3. + floor( w.y ) * 11. ) ); vec3 tint = mix( vec3( 1., .8, .46 ), mix( vec3( .4, .8, 1. ), vec3( 1., .45, .62 ), step( .5, one( n + 2. ) ) ), step( .72, one( n + 9. ) ) );
	float over = smoothstep( .07, 0., abs( d.y - .5 - .06 * sin( a * 3. ) ) ) * smoothstep( .1, .5, abs( d.x ) + abs( d.z ) ); sky += over * mix( vec3( .25 ), vec3( .95, .82, .62 ), night ); // a long soft light overhead, for the lines of the body
	float fine = fwidth( w.x ) + fwidth( w.y ); open = mix( open, .23, smoothstep( .35, 1.1, fine ) ); wall += open * tint * mix( .06, 1.3, night );
	vec3 k = mix( wall, sky, smoothstep( high - .008 - fwidth( d.y ), high + .008 + fwidth( d.y ), d.y ) ); vec3 road = mix( vec3( .33, .35, .4 ), vec3( .06, .07, .11 ), night );
	return mix( mix( road, k, smoothstep( -.03, .015, d.y ) ), mix( vec3( .1, .13, .26 ), vec3( .3, .36, .58 ), smoothstep( -.2, 1., d.y ) ), empty ); // empty: out among the stars there is no town
}
void main() {`
  const END = `
	vec3 skin = normalize( vSkin1 ); vec3 look = normalize( vAt1 ); if ( dot( skin, look ) < 0. ) skin = - skin; vec3 r = reflect( - look, skin ); vec3 d = vec3( dot( r, normalize( vRight1 ) ), dot( r, normalize( vUp1 ) ), dot( r, normalize( vAhead1 ) ) );
	float up = dot( skin, normalize( vUp1 ) ); float light = mix( .62 + .38 * up, .3 + .16 * up, night ); vec3 own = diffuseColor.rgb;
	#ifdef BRIGHT
	light = mix( .76 + .2 * up, .36 + .16 * up, night );
	#endif
	#ifdef CABIN
	light = mix( .66 + .26 * up, mix( .2, .74, lamp ) + .12 * up, night );
	#endif
	float edge = pow( 1. - max( 0., dot( skin, look ) ), 4. ); float much = min( 1., vCoat ) * ( .085 + .78 * edge ) + max( 0., vCoat - 1. ) * .62; vec3 seen = vCoat > .02 ? town( d ) : vec3( 0. );
	vec3 sun = normalize( vec3( .45, .8, .4 ) ); float spark = pow( max( 0., dot( d, sun ) ), 90. ) * min( 1., vCoat ) * ( 1. - night ) * .35;
	outgoingLight = own * light * mix( 1.12, 1., min( 1., vCoat ) ) * ( 1. - .5 * much ) + seen * much + spark;
	#ifdef PANE
	diffuseColor.a = min( .98, diffuseColor.a + much * .6 );
	#endif
	gl_FragColor = vec4( outgoingLight, diffuseColor.a );`
  // kind: '' the outside, 'PANE' glass, 'CABIN' what is inside
  C.make = (kind = '', more = {}, feel = C) => { // 'BRIGHT': the outside of something white; feel: other uniforms than the car's own (bullet_model.js)
    const m = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, opacity: 0.92, ...more }); m.defines = { ...m.defines, LACQUER: '' }; if (kind) m.defines[kind] = ''
    m.userData.lamplit = true // so that its own sums go along when it is carried (planet.js)
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { night: Shapes.night, way: feel.way, yaw: feel.yaw, lamp: feel.lamp, empty: feel.open || NONE })
      s.vertexShader = s.vertexShader.replace('void main() {', VERTEX).replace('#include <project_vertex>', MOVED); s.fragmentShader = s.fragmentShader.replace('void main() {', TOWN).replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', END)
    }
    return m
  }
  // Several pieces to one mesh. draw(f, coat): f is a Form (shapes.js); coat(k, fn): all that fn adds mirrors that much.
  C.mesh = (material, draw) => {
    const f = new Shapes.Form(); const list = f.parts.body; let now = 0; let from = 0; const mark = () => { for (; from < list.length; from++) list[from].coat = now }
    draw(f, (k, fn) => { mark(); const was = now; now = k; fn(); mark(); now = was }); mark()
    const n = list.reduce((s, g) => s + g.attributes.position.count, 0); const g = new THREE.BufferGeometry(); const coat = new Float32Array(n)
    for (const name of ['position', 'normal', 'color']) { const all = new Float32Array(n * 3); let i = 0; for (const p of list) { all.set(p.attributes[name].array, i); i += p.attributes[name].array.length } g.setAttribute(name, new THREE.BufferAttribute(all, 3)) }
    let i = 0; for (const p of list) { coat.fill(p.coat, i, i += p.attributes.position.count) } g.setAttribute('coat', new THREE.BufferAttribute(coat, 1)); const m = new THREE.Mesh(g, material); m.userData.kind = 'body'; return m
  }
  return C
})()
window.CarPaint = CarPaint
