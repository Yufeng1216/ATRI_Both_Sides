// The people on the planets: how they stand, walk, sit and hold things. What they look like is
// doll.js (her) and blocky.js (you), which give them their joints.
/* global THREE, Planet, Shapes, Walk */
'use strict'
const PX = 1 / 16 * 0.94

const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

function block (w, h, d, color) {
  return new THREE.Mesh(new THREE.BoxGeometry(w * PX, h * PX, d * PX), new THREE.MeshLambertMaterial({ color }))
}

const HELD = { // what is in the hand: a few plain boxes [w, h, d, x, y, z, color]
  fishing_rod: [[1, 22, 1, 0, 8, -5, 0x8a6238]],
  iron_shovel: [[1, 14, 1, 0, -3, -2, 0xe9d8bd], [3, 4, 1, 0, -11, -2, 0x78bce8]],
  book: [[1, 7, 5, 0, 0, -4, 0x397eb8], [2, 6, 4, 0.2, 0, -4, 0xfff9ef]],
  smooth_sandstone: [[4, 4, 4, 0, -1, -3, 0xf8e6c4]],
  comb: [[1, 5, 1, 0, 1, -2, 0xeac477], [0.6, 5, 1.6, 0, 1, -3, 0xeac477]],
  pen: [[0.6, 5, 0.6, 0, 1, -1.5, 0x397eb8], [0.7, 1.2, 0.7, 0, -2, -1.5, 0xeac477]],
  brush: [[0.7, 7, 0.7, 0, 1, -2.5, 0xe9d8bd], [1, 1.6, 1, 0, 5, -2.5, 0x78bce8]],
  letter: [[4.6, 3.2, 0.4, 0, -0.5, -3, 0xfff9ef], [1, 1, 0.6, 0, -0.5, -3.1, 0xf3a9ae]],
  bottle: [[2, 4.5, 2, 0, 0, -3, 0x83c9c3], [1, 1.4, 1, 0, 3, -3, 0xe9d8bd]],
  can: [[4, 4, 3, 0, -2, -4, 0x78bce8], [0.8, 0.8, 5, 0, -0.5, -7.5, 0x78bce8], [2, 2, 0.8, 0, -0.5, -10, 0xfff9ef], [0.8, 3, 3, 0, 1, -3.5, 0xfff9ef]],
  cup: [[2.2, 2, 2.2, 0, -0.5, -2.5, 0xc1e5f5], [2.4, 0.4, 2.4, 0, 0.6, -2.5, 0xfff9ef]],
  noodles: [[2, 0.6, 2, 0, -1.9, -3, 0xffffff], [3.4, 1.4, 3.4, 0, -1, -3, 0xffffff], [3.5, 0.4, 3.5, 0, -0.3, -3, 0x3f7fae], [3, 0.4, 3, 0, 0, -3, 0xffe9a8], [1, 0.4, 1, 0.7, 0.3, -3.4, 0xf2a23a], [0.25, 0.25, 5, -0.5, 0.4, -3.6, 0x7a2f22]],
  cake: [[2.6, 1.6, 2.6, 0, -0.5, -3, 0xf9d5da], [2.6, 0.5, 2.6, 0, 0.6, -3, 0xffffff], [0.8, 0.8, 0.8, 0, 1.2, -3, 0xe2525f]],
  shell: [[2.4, 1, 2, 0, -0.5, -2.5, 0xf9d5da], [1.2, 1.1, 1, 0, -0.5, -1.4, 0xfff9ef]],
  wand: [[0.5, 6, 0.5, 0, 1, -2, 0xfff9ef], [2.2, 2.2, 0.5, 0, 5, -2, 0x78bce8]],
  dress: [[5, 6, 1, 0, -2, -3, 0x9ccdf0], [5.2, 1, 1.2, 0, 0.5, -3, 0xfff9ef]],
  flowers: [[0.6, 4, 0.6, 0, -1, -2.5, 0x8fc4a0], [2, 2, 2, 0, 2, -2.5, 0x78bce8], [1.6, 1.6, 1.6, 1.3, 1.4, -2.2, 0xfff9ef], [1.6, 1.6, 1.6, -1.2, 1.2, -2.6, 0xf3a9ae]],
  carrot: [[1, 5, 1, 0, 0, -2.5, 0xf0a765], [1.4, 1.6, 1.4, 0, 3, -2.5, 0x8fc4a0]],
  whale: [[5, 4, 7, -3.5, 0.5, -4.5, 0x397eb8], [4.6, 2, 6.6, -3.5, -1.2, -4.5, 0xfff9ef], [4, 0.8, 2, -3.5, 2, -0.5, 0x397eb8]],
  net: [[0.6, 13, 0.6, 0, 5, -2, 0xc9a27a], [4.6, 0.5, 0.5, 0, 12, -2, 0xfff9ef], [3.6, 4, 0.6, 0, 14, -2, 0xdff3fb]],
  saber: [[0.9, 3.4, 0.9, 0, 0.5, -1.5, 0x9aa0a8], [0.8, 13, 0.8, 0, 8.5, -1.5, 0x7fd8ff]],
  burger: [[3.4, 1.2, 3.4, 0, 0.6, -3, 0xe6a95a], [3.6, 0.5, 3.6, 0, -0.2, -3, 0x7bc06a], [3.3, 0.7, 3.3, 0, -0.8, -3, 0x7a4a2c], [3.4, 0.8, 3.4, 0, -1.5, -3, 0xe6a95a]],
  cod: [[1, 3, 7, 0, -1, -3, 0x9cc7e0]],
  taiyaki: [[1.6, 2.6, 4.2, 0, 0, -3.4, 0xd9954a], [1.4, 3.4, 1.4, 0, 0, -5.9, 0xc47c36], [1.7, 1, 1.6, 0, -0.2, -2.6, 0xeab368]],
  popcorn: [[2.6, 3.2, 2.6, 0, 0, -3.4, 0xe04a5e], [0.7, 3.3, 2.7, 0, 0, -3.4, 0xfff4e6], [2.7, 3.3, 0.7, 0, 0, -3.4, 0xfff4e6], [2.3, 0.9, 2.3, 0, 2, -3.4, 0xffe9a8], [1.2, 0.8, 1.2, 0.4, 2.7, -3.6, 0xfff3cc]],
  crepe: [[1.6, 2.2, 1.6, 0, -1, -3, 0xe8b070], [2.4, 1.6, 2.4, 0, 0.8, -3, 0xf3cf94], [2.2, 1.2, 2.2, 0, 2, -3, 0xffffff], [0.9, 0.9, 0.9, 0.5, 2.9, -3.2, 0xe2525f]],
  floss: [[0.4, 5, 0.4, 0, 0, -3, 0xffffff], [4.4, 3, 4.4, 0, 3.4, -3, 0xffb3d4], [3.6, 2.2, 3.6, 0, 5.8, -3, 0xb8dcff], [2, 1.2, 2, 0, 7.3, -3, 0xd9c4ff]],
  capsule: [[2.6, 1.3, 2.6, 0, -0.4, -3.4, 0xe0508a], [2.4, 1.3, 2.4, 0, 0.9, -3.4, 0xe8fbff]],
  nuts: [[2.2, 1.8, 2.2, 0, -0.6, -3, 0xf1e2c2], [1.8, 0.7, 1.8, 0, 0.5, -3, 0xa86a34]],
  stick: [[1, 3, 1, 0, -1, -3, 0xf2f2f6], [0.9, 7, 0.9, 0, 4, -3, 0x8ff0ff]], // a light stick
  soda: [[1.7, 3.4, 1.7, 0, 0, -3, 0xbfe6f0], [1.4, 1, 1.4, 0, 1.6, -3, 0xffffff], [0.3, 3, 0.3, 0.4, 2.6, -3, 0xe5533d], [1.2, 1.2, 0.4, -0.7, 2, -3, 0xf2d24a]],
  yakitori: [[0.3, 7, 0.3, 0, 1, -3, 0xe0c08a], [1.3, 1.2, 1.3, 0, 1.4, -3, 0x9a5226], [1, 0.9, 1, 0, 2.6, -3, 0x8fbf62], [1.3, 1.2, 1.3, 0, 3.7, -3, 0xb36a30]],
  sushi: [[1.6, 1, 3, 0, -0.4, -3, 0xffffff], [1.8, 0.6, 3.4, 0, 0.4, -3, 0xff8a5a]],
  parfait: [[1.4, 1, 1.4, 0, -1.6, -3, 0xe4f6fb], [2.2, 2.8, 2.2, 0, 0.2, -3, 0xffc4d2], [2.4, 1, 2.4, 0, 2, -3, 0xffffff], [0.9, 0.9, 0.9, 0, 3, -3, 0xe2525f]],
  orange: [[2, 1.8, 2, 0, -0.4, -3, 0xf59a2c], [0.6, 0.5, 0.6, 0, 0.7, -3, 0x5f9a4a]],
  pad: [[1.4, 1, 1.6, -2.2, 0, -3.4, 0x3a8fd0], [4.4, 1, 1.4, -4.6, 0, -3.4, 0x2b2e38], [1.4, 1, 1.6, -7, 0, -3.4, 0xe0503a]],
  baozi: [[2.8, 1.4, 2.8, 0, -0.6, -3, 0xfff6e6], [2, 0.8, 2, 0, 0.5, -3, 0xfffaf0], [0.7, 0.5, 0.7, 0, 1.1, -3, 0xf0dcc0]],
  sugar: [[0.35, 6, 0.35, 0, 0, -3, 0xe0c08a], [3.4, 0.7, 0.4, 0, 3, -3, 0xe8a02c], [0.7, 3, 0.4, -1.4, 4.4, -3, 0xf2b84a], [2.4, 0.7, 0.4, 0.4, 5.6, -3, 0xe8a02c], [0.7, 1.6, 0.4, 1.4, 4.4, -3, 0xf2b84a]],
  // for the things to do in Tokyo's houses (page/tokyo_inside.js)
  phone: [[2.3,4,.4,0,1,-2,0x263650],[2,3.5,.45,0,1,-2,0x97dcff],[.45,.45,.5,0,2.52,-2,0x263650]],
  melon: [[3.6,1.6,3.6,0,-.5,-3,0xe59b48],[3.2,.8,3.2,0,.69,-3,0xffdf86],...[-.65,.65].flatMap(x => [[.13,.1,3,x,1.1,-3,0xc78138],[3,.1,.13,0,1.1,x-3,0xc78138]])],
  bellRing: [[4,.5,1,0,0,-3,0xd54152],[4,.5,1,0,3,-3,0xd54152],...[-1.8,1.8].flatMap(x => [[.5,3,1,x,1.5,-3,0xd54152],[1,.6,1.4,x,1.5,-3,0xffd366]])],
  teaser: [[.35,9,.35,0,3,-2,0xba854b],[1.1,2,1.1,0,8,-2,0xffb397],[.6,1,.6,0,9.4,-2,0xfff4db]],
  cone: [[1.4, 2, 1.4, 0, -1, -3, 0xd9a35c], [2, 1, 2, 0, 0.4, -3, 0xe8bd7c], [2.4, 1.6, 2.4, 0, 1.6, -3, 0xbfe8f7], [2, 1.4, 2, 0, 2.9, -3, 0xffd0de], [1.5, 1.2, 1.5, 0, 4, -3, 0xfff4c4]]
}

// How she holds herself; "sit+write" is both. Arms: x lifts them forward, z out to the side.
const legs = (h, a) => { h.rleg.rotation.x = h.lleg.rotation.x = a }
const knees = (h, a) => { h.rknee.rotation.x = h.lknee.rotation.x = a }
const arms = (h, a) => { h.rarm.rotation.x = h.larm.rotation.x = a }
const POSES = {
  selfie (h, t) {
    h.rarm.rotation.x = 1.92
    h.larm.rotation.z = -2.5 + .16 * Math.sin(6 * t)
    h.head.rotation.z = .16
  },
  turnAround (h, t) {
    h.root.rotation.y = Math.PI * t / 3
    h.head.rotation.x = .26
    h.lleg.rotation.x = .21 * Math.sin(8 * t)
    h.rleg.rotation.x = -h.lleg.rotation.x
  },
  listenIn (h, t) {
    h.rarm.rotation.set(.2, 0, 2.75)
    h.larm.rotation.set(.2, 0, -2.75)
    h.head.rotation.x = .12 * Math.sin(5 * t)
    h.root.rotation.z = .05 * Math.cos(2.5 * t)
  },
  jingle (h, t) {
    h.rarm.rotation.x = 1.48 + .24 * Math.sin(12 * t)
    h.larm.rotation.x = .9 + .45 * Math.sin(6 * t)
    h.root.rotation.z = .08 * Math.sin(3 * t)
  },
  sit (h, t) { h.root.position.y = 0.235 - h.hip; legs(h, 1.4); knees(h, -1.3); h.rleg.rotation.x += Math.sin(t * 2) * 0.08; h.lleg.rotation.x -= Math.sin(t * 2) * 0.08; arms(h, 0.5) },
  floor (h) { h.root.position.y = 0.11 - h.hip; legs(h, 1.5); knees(h, -0.12); h.rleg.rotation.z = 0.12; h.lleg.rotation.z = -0.12; arms(h, -0.25) },
  read (h) { arms(h, 1.1); h.head.rotation.x = -0.45 },
  write (h, t) { arms(h, 0.95); h.rarm.rotation.x += Math.sin(t * 9) * 0.05; h.rarm.rotation.z = -0.25 + Math.sin(t * 5) * 0.06; h.head.rotation.x = -0.42 },
  piano (h, t) { h.rarm.rotation.x = 1.05 + Math.sin(t * 7) * 0.09; h.larm.rotation.x = 1.05 + Math.sin(t * 5.3 + 1) * 0.09; h.rarm.rotation.z = Math.sin(t * 1.3) * 0.22; h.larm.rotation.z = Math.sin(t * 1.1) * 0.2; h.head.rotation.set(-0.25, 0, Math.sin(t * 1.3) * 0.1); h.root.rotation.z = Math.sin(t * 1.3) * 0.03 },
  comb (h, t) { h.larm.rotation.x = 0.6; h.rarm.rotation.x = 2.35 + Math.sin(t * 2.4) * 0.38; h.rarm.rotation.z = -0.15; h.head.rotation.set(0.02, 0, -0.1) },
  tea (h, t) { const up = Math.max(0, Math.sin(t * 0.8)); h.rarm.rotation.x = 1 + up * 0.95; h.rarm.rotation.z = -up * 0.4; h.head.rotation.x = up * 0.12 },
  hang (h, t) { arms(h, 2.45); h.rarm.rotation.x += Math.sin(t * 3) * 0.14; h.larm.rotation.x -= Math.sin(t * 3) * 0.1; h.head.rotation.x = 0.35 },
  pour (h, t) { h.rarm.rotation.x = 0.95 + Math.sin(t * 1.5) * 0.08; h.rarm.rotation.z = Math.sin(t * 0.9) * 0.25; h.head.rotation.x = -0.4 },
  paint (h, t) { h.rarm.rotation.x = 1.45 + Math.sin(t * 2.6) * 0.18; h.rarm.rotation.z = Math.sin(t * 1.9) * 0.2; h.larm.rotation.x = 0.7; h.head.rotation.set(0, 0, Math.sin(t * 0.7) * 0.12) },
  swing (h, t) { h.root.position.y = 0.235 - h.hip; legs(h, 1.4); knees(h, -1 - Math.cos(t * 2) * 0.5); h.rarm.rotation.set(1.9, 0, 0.55); h.larm.rotation.set(1.9, 0, -0.55) },
  dance (h, t) { h.root.rotation.y = t * 2.1; h.root.position.y = Math.abs(Math.sin(t * 4.2)) * 0.13; h.rarm.rotation.set(0.2, 0, 1.5 + Math.sin(t * 2.1) * 0.6); h.larm.rotation.set(0.2, 0, -1.5 + Math.sin(t * 2.1) * 0.6); h.rleg.rotation.x = Math.sin(t * 4.2) * 0.5; h.lleg.rotation.x = -h.rleg.rotation.x },
  wave (h, t) { h.rarm.rotation.set(0, 0, 2.6 + Math.sin(t * 9) * 0.32); h.root.position.y = Math.abs(Math.sin(t * 4.5)) * 0.05 },
  pick (h, t) { h.root.rotation.x = -0.42; h.root.position.set(0, 0, -0.12); legs(h, 0.42); h.rarm.rotation.x = 1 + Math.sin(t * 4) * 0.2; h.head.rotation.x = -0.2 },
  stretch (h, t) { const k = 1 + Math.sin(t * 2.2) * 0.04; h.rarm.rotation.set(0.1, 0, 2.95 * k); h.larm.rotation.set(0.1, 0, -2.95 * k); h.root.rotation.x = 0.07; h.head.rotation.x = 0.22 },
  think (h, t) { h.rarm.rotation.set(1.95, 0, -0.42); h.larm.rotation.set(0.95, 0, 0.55); h.head.rotation.set(-0.05, 0, 0.14 + Math.sin(t * 0.9) * 0.05) },
  peer (h) { h.root.rotation.x = -0.12; legs(h, 0.12); arms(h, 1.5); h.head.rotation.x = 0.2 },
  hug (h, t) { arms(h, 1.15); h.rarm.rotation.z = -0.55; h.larm.rotation.z = 0.55; h.root.rotation.z = Math.sin(t * 1.4) * 0.06; h.head.rotation.x = -0.2 },
  // you and she (touch.js): your hand on her head (on tiptoe: she is as tall as you), how she takes it (bowing a little), and a hug from both sides
  stroke (h, t) { h.root.position.y = 0.12; h.rarm.rotation.set(2.62 + Math.sin(t * 5) * 0.05, 0, -0.1 + Math.sin(t * 5) * 0.14); h.head.rotation.x = -0.12 },
  patted (h, t) { const s = Math.sin(t * 5); if (!/sit|floor|swing|sleep/.test(h.pose)) { h.root.position.y = -0.09 - 0.008 * s; h.root.rotation.x = -0.26; legs(h, 0.62); knees(h, -0.75); h.head.rotation.x = -0.3 } else h.head.rotation.x = -0.1; h.head.rotation.set(h.head.rotation.x, 0, 0.07 * s); if (!/sleep/.test(h.pose)) { h.rarm.rotation.set(1.15, 0, -0.4); h.larm.rotation.set(1.15, 0, 0.4) } },
  embrace (h, t) { h.rarm.rotation.set(1.3, 0, -0.5); h.larm.rotation.set(1.15, 0, 0.5); h.head.rotation.set(-0.1, 0, 0.18); h.root.rotation.z = Math.sin(t * 1.6) * 0.03 },
  hugged (h, t) { h.rarm.rotation.set(1.35, 0, -0.42); h.larm.rotation.set(1.2, 0, 0.42); h.head.rotation.set(0.05, 0, -0.2); h.root.rotation.z = Math.sin(t * 1.6) * 0.03 },
  blow (h, t) { h.rarm.rotation.set(2 + Math.sin(t) * 0.08, 0, -0.35); h.head.rotation.x = 0.2 },
  sleep (h, t) { h.root.rotation.x = Math.PI / 2; h.root.position.set(0, 0.2 + Math.sin(t * 1.4) * 0.01, 0); h.head.rotation.x = 0; arms(h, 0) },
  swim (h, t) { h.root.rotation.x = -1.15; h.root.position.y = 5 * PX; h.rarm.rotation.x = 2.6 + Math.sin(t * 4) * 0.5; h.larm.rotation.x = 2.6 - Math.sin(t * 4) * 0.5; h.rleg.rotation.x = Math.sin(t * 8) * 0.35; h.lleg.rotation.x = -h.rleg.rotation.x },
  kite (h, t) { arms(h, 1.7); h.rarm.rotation.x += Math.sin(t * 2) * 0.15; h.rarm.rotation.z = -0.25; h.larm.rotation.z = 0.25; h.head.rotation.x = 0.45 },
  net (h, t) { h.rarm.rotation.x = 1.5 + Math.sin(t * 2.6) * 0.9; h.larm.rotation.x = 0.5; h.head.rotation.x = 0.25 },
  saber (h, t) { h.rarm.rotation.set(1.3 + Math.sin(t * 3.1) * 0.7, 0, Math.sin(t * 2.3) * 0.8); h.larm.rotation.x = 0.6; h.root.rotation.y = Math.sin(t * 1.2) * 0.5; h.rleg.rotation.x = 0.25; h.lleg.rotation.x = -0.25 },
  talk (h, t) { h.rarm.rotation.x = 0.55 + Math.sin(t * 3) * 0.25; h.rarm.rotation.z = 0.2; h.head.rotation.z = Math.sin(t * 1.5) * 0.06 },
  pray (h, t) { arms(h, 1.35); h.rarm.rotation.z = -0.5; h.larm.rotation.z = 0.5; h.root.rotation.x = -0.12 - Math.max(0, Math.sin(t * 1.3)) * 0.3; h.head.rotation.x = -0.25 },
  stomp (h, t) { const s = Math.sin(t * 1.6); const up = Math.max(0, Math.abs(s) - 0.35) * 1.6; h.root.position.y = -0.1; h.rleg.rotation.z = 0.45 + (s > 0 ? up : 0); h.lleg.rotation.z = -0.45 - (s < 0 ? up : 0); h.root.rotation.z = (s > 0 ? 1 : -1) * up * -0.22; h.rarm.rotation.set(0.5, 0, 0.45); h.larm.rotation.set(0.5, 0, -0.45) },
  kungfu (h, t) { // stances one after the other: guard, two punches, the crane, a kick
    const n = Math.floor(t / 1.1) % 5; const k = Math.min(1, (t / 1.1 % 1) * 5); h.root.position.y = -0.06; h.rleg.rotation.set(0.35, 0, 0.18); h.lleg.rotation.set(-0.4, 0, -0.18); h.rarm.rotation.set(1.1, 0, -0.35); h.larm.rotation.set(1.3, 0, 0.35)
    if (n === 1) { h.rarm.rotation.set(1.1 + 0.5 * k, 0, 0); h.larm.rotation.x = 0.5; h.root.rotation.y = 0.35 * k } else if (n === 2) { h.larm.rotation.set(1.1 + 0.5 * k, 0, 0); h.rarm.rotation.x = 0.5; h.root.rotation.y = -0.35 * k } else if (n === 3) { h.root.position.y = 0; h.rarm.rotation.set(0.2, 0, 2.1 * k); h.larm.rotation.set(0.2, 0, -2.1 * k); h.lleg.rotation.set(0, 0, 0); h.rleg.rotation.set(1.3 * k, 0, 0); h.rknee.rotation.x = -1.6 * k } else if (n === 4) { h.root.rotation.x = 0.22 * k; h.root.position.y = 0; h.lleg.rotation.set(-0.2 * k, 0, 0); h.rleg.rotation.set(1.55 * k, 0, 0); h.rknee.rotation.x = 0 }
  },
  fish (h, t) { h.rarm.rotation.x = 1 + Math.sin(t * 1.8) * 0.03 }
}

class Person {
  constructor () {
    this.group = new THREE.Group(); this.group.userData.carry = new THREE.Matrix4(); this.root = new THREE.Group(); this.group.add(this.root)
    this.hand = new THREE.Group(); this.outfit = ''; this.finish = () => {}; this.wear = (outfit) => { this.outfit = outfit }
    this.pos = new THREE.Vector3(); this.to = new THREE.Vector3(); this.yaw = 0; this.toYaw = 0; this.pitch = 0
    this.pose = ''; this.item = ''; this.swing = 0; this.walk = 0; this.speed = 0; this.placed = false
  }

  hold (item) {
    if (item === this.item) return
    this.item = item
    this.hand.clear()
    for (const [w, h, d, x, y, z, color] of HELD[item] || []) { const b = block(w, h, d, color); b.position.set(x * PX, y * PX, z * PX); this.hand.add(b) }
    if (window.Hanabi) window.Hanabi.hold(this.hand, item)
    Shapes.carry(this.group)
  }

  set (s) { // what the body says about itself
    this.to.set(s.pos.x, s.pos.y, s.pos.z); this.toYaw = s.face === undefined ? s.yaw : s.face; this.pitch = s.pitch
    if (!this.placed || this.pos.distanceTo(this.to) > 6 || Math.abs(this.pos.y - this.to.y) > 2.5) { this.pos.copy(this.to); this.yaw = s.yaw; this.placed = true }
    if (this.riding && this.riding.rail && !/shin/.test(s.pose || '')) this.riding = null // out of the bullet train: else the seat would put its own pose back, frame after frame, and nobody ever got off
    this.pose = s.pose || ''; this.hold(s.item || ''); if (s.outfit && s.outfit !== this.outfit) this.wear(s.outfit)
  }

  lead (at, face, pace, pitch, pose) { // you, in your own window: exactly where the keys have brought you
    this.pos.set(at.x, at.y, at.z); this.to.copy(this.pos); this.yaw = this.toYaw = face; this.pitch = pitch; this.pose = pose; this.pace = pace; this.placed = true; this.hold('')
  }

  update (dt, t) {
    const ride = this.riding
    if (ride) { this.to.copy(ride.pos); this.pos.copy(ride.pos); this.pose = ride.pose || 'sit'; this.hold(''); this.placed = true } else if (this.rode) this.placed = false // set down: wait for where she really is
    this.rode = !!ride
    const k = 1 - Math.exp(-dt * 14)
    const before = this.pos.clone()
    this.pos.lerp(this.to, k)
    const v = this.pace !== undefined ? this.pace : this.pos.x < Planet.SKY / 2 ? Walk.apart(Planet.of(before.x), before, this.pos) / Math.max(dt, 0.001) : 0; this.pace = undefined
    this.speed += (Math.min(v / 4.3 / (this.size || 1), 1.3) - this.speed) * Math.min(1, dt * 10)
    const dy = Math.atan2(Math.sin(this.toYaw - this.yaw), Math.cos(this.toYaw - this.yaw))
    this.yaw += dy * (1 - Math.exp(-dt * 10))
    this.walk += dt * 9 * Math.min(1, this.speed * 1.2)
    const g = this.group; g.position.copy(this.pos); g.rotation.set(0, this.yaw, 0); this.root.position.set(0, 0, 0); this.root.rotation.set(0, 0, 0)
    const w = Math.sin(this.walk) * 0.75 * this.speed; const breathe = Math.sin(t * 1.8) * 0.03
    this.rleg.rotation.set(w, 0, 0); this.lleg.rotation.set(-w, 0, 0)
    this.rarm.rotation.set(-w * 0.8, 0, 0.04 + breathe); this.larm.rotation.set(w * 0.8, 0, -0.04 - breathe)
    this.head.rotation.set(this.pitch, 0, 0)
    if (this.item) this.rarm.rotation.x += 0.35
    this.rknee.rotation.x = -Math.max(0, Math.cos(this.walk)) * 0.9 * this.speed; this.lknee.rotation.x = -Math.max(0, -Math.cos(this.walk)) * 0.9 * this.speed
    for (const p of this.pose ? this.pose.split('+') : []) if (POSES[p]) POSES[p](this, t)
    if (this.swing > 0) { this.swing = Math.max(0, this.swing - dt * 3.4); this.rarm.rotation.x += Math.sin(Math.max(0, this.swing) * Math.PI) * 1.5 }
    for (const k of ['r', 'l']) { const arm = this[k + 'arm'].rotation; const a = arm.x; const bent = a * (0.15 + 0.4 * ease(0.2, 0.7, a) * (1 - ease(1.3, 2.2, a))); arm.x = a - bent; this[k + 'elbow'].rotation.x = bent + 0.12 } // an arm lifted halfway bends at the elbow
    this.finish(t)
    if (ride) g.quaternion.copy(ride.turn)
    g.updateMatrixWorld(true)
  }

  settle () { const p = this.group.position; Shapes.move(this.group, p.x, p.y, p.z) } // onto the ball, once all has moved
}
window.Person = Person
