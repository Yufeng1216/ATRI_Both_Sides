// The people of Tokyo, drawn flat like in a comic (folk/*.webp) on cards that always face you.
// Folk.group([...names]) / Folk.alone([...]) / Folk.seated() → what a THINGS entry's `move` wants.
// Everybody is there only once. Where they stand: tokyo_sites.js.
/* global THREE, Shapes, Sites */
'use strict'
const Folk = (() => {
  const { sin, cos } = Math
  const TALL = 1.32 // grown-ups are a little taller than you (1.6 m, which is 1.9 blocks with the hair)
  // name: [the picture's width, height, how many blocks tall, times TALL]
  const WHO = {
    detective: [179, 522, 1.14], foxboy: [268, 777, 1.6], pirate: [349, 844, 1.72], moon: [381, 793, 1.62], fighter: [340, 901, 1.86], slayer: [284, 773, 1.66], singer: [355, 757, 1.6], knight: [408, 788, 1.64], sorcerer: [305, 849, 1.86], pilot: [188, 756, 1.56],
    hokusai: [276, 723, 1.6], nobunaga: [347, 776, 1.78], soseki: [215, 736, 1.68], murasaki: [400, 708, 1.6], musashi: [320, 778, 1.8], basho: [273, 715, 1.6], sumo: [300, 757, 1.84], miko: [232, 704, 1.58], kimono: [339, 788, 1.72], happi: [316, 751, 1.72],
    student: [266, 784, 1.58], office: [298, 840, 1.78], lady: [311, 814, 1.7], pupil: [237, 665, 1.26], station: [254, 845, 1.78], maid: [310, 714, 1.58], idol: [279, 708, 1.56], chef: [301, 738, 1.7], harajuku: [293, 716, 1.6], shiba: [353, 737, 1.72],
    ran: [242, 843, 1.62], kogoro: [271, 887, 1.78], barista: [241, 884, 1.76], hunter: [363, 962, 1.94], silver: [359, 894, 1.78], yato: [307, 815, 1.56], shin: [251, 436, 0.86], hoops: [368, 962, 1.94], sakura: [371, 827, 1.42], telepath: [213, 584, 1.0],
    yukata: [224, 727, 1.2], ryoma: [277, 760, 1.82], swordsman: [238, 760, 1.78], painter: [240, 760, 1.62], keeper: [283, 760, 1.98], otaku: [283, 760, 1.74], cosplay: [312, 760, 1.86], gamer: [234, 752, 1.48], butler: [275, 760, 1.75], cellist: [322, 760, 1.66],
    guitarist: [272, 760, 1.78], secretary: [195, 760, 1.67], genius: [193, 760, 1.66], frill: [346, 760, 1.44], skater: [270, 760, 1.59], gal: [249, 760, 1.7], dj: [265, 711, 1.81], tourist: [333, 712, 1.84], witch: [273, 686, 1.53], engineer: [336, 760, 1.62],
    surfer: [324, 677, 1.84], runner: [239, 640, 1.62], patissier: [287, 760, 1.72], gent: [243, 671, 1.86], kabuki: [489, 692, 2.22], professor: [300, 760, 1.64], phantom: [333, 760, 2], littlelady: [243, 627, 1.05], postman: [290, 760, 1.84], carpenter: [323, 760, 1.8],
    alchemist: [292, 777, 1.5], captain: [334, 744, 1.6], karuta: [379, 855, 1.68], cowboy: [272, 900, 1.86], elfmage: [339, 722, 1.48], bocchi: [296, 702, 1.54], spy: [280, 878, 1.84], threeswords: [351, 875, 1.84], bamboo: [284, 756, 1.5],
    volley: [304, 883, 1.93], ieyasu: [362, 871, 1.86], hideyoshi: [382, 750, 1.56], seisho: [437, 790, 1.58], seimei: [322, 900, 1.95], okita: [330, 890, 1.72], ichiyo: [253, 852, 1.54], akiko: [288, 826, 1.6], kenji: [284, 834, 1.68],
    dazai: [270, 900, 1.76], inoh: [340, 811, 1.62], rikyu: [299, 879, 1.7], utamaro: [307, 815, 1.68], tofu: [355, 866, 1.72], papergirl: [341, 781, 1.6], florist: [306, 806, 1.66], nurse: [326, 900, 1.81], fireman: [349, 801, 1.86],
    police: [337, 870, 1.74], crossing: [277, 774, 1.87], shopper: [288, 852, 1.6], bonsai: [260, 747, 1.56], courier: [346, 891, 1.78], builder: [299, 765, 1.66], catman: [303, 846, 1.74], magician: [363, 790, 1.9], mangaka: [222, 847, 1.6],
    bookseller: [258, 845, 1.7], tealady: [262, 847, 1.6], curry: [267, 783, 1.72], taiko: [367, 900, 1.91], windchime: [383, 761, 1.7], fishmonger: [390, 834, 1.68], umbrella: [370, 891, 1.78], icecream: [187, 566, 1.02], wheelchair: [385, 673, 1.44],
    dango: [250, 486, 0.98], bento: [334, 509, 1.0], granny: [227, 484, 0.94], party: [421, 537, 1.1], toddler: [277, 430, 0.74], // these sit on the ground
    idolblue: [279, 708, 1.5], idolgold: [279, 708, 1.44], idolmint: [279, 708, 1.52], // the three on the little stage underground (tokyo_livehouse.js)
    commuter: [299, 962, 1.8], laughing: [285, 908, 1.54], bubbletea: [291, 959, 1.62], baseball: [346, 1004, 1.84], satchel: [221, 682, 1.2], // on the train: with a strap in the hand, going home from school
    asleep: [288, 850, 1.24], reader: [268, 900, 1.26], cards: [308, 911, 1.3], briefcase: [326, 890, 1.3], furoshiki: [257, 865, 1.18] // and on its benches
  }
  const made = new Map(); const F = { eye: null, WHO } // eye: where one looks from, out in the sky's numbers (stories.js)
  function paper (who) {
    if (made.has(who)) return made.get(who)
    const done = () => { t.pending = false }
    const t = new THREE.TextureLoader().load(`folk/${who}.webp`, done, undefined, done); t.pending = true; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; const m = new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }); made.set(who, m); return m
  }
  F.close = () => made.clear() // the planet has been given back (worlds.js), its pictures with it

  const eye = new THREE.Vector3(); const back = new THREE.Matrix4()
  // One card at (x, z) of the mover's own; it is turned on its foot, never tipped.
  F.card = (root, who, x, z) => {
    const [w, h, size] = WHO[who]; const tall = size * TALL; const m = new THREE.Mesh(new THREE.PlaneGeometry(tall * w / h, tall), paper(who)); m.geometry.translate(0, tall / 2 - 0.02, 0); m.position.set(x, 0.03, z); root.add(m); root.add(Shapes.form((f) => f.shade(size < 1.12 && w > 240 ? 0.55 : 0.38, x, z, 0.24))); return m
  }
  // They breathe and sway a little. i: so that they do not do it together
  F.face = (root, cards, i = 0) => {
    const lamp = new THREE.Color()
    return (t, dt, night) => {
      root.updateMatrix(); back.copy(root.matrix); let top = root.parent; while (top && !top.userData.carry) { top.updateMatrix(); back.premultiply(top.matrix); top = top.parent } // (on the little stage the cards stand deeper within their mover)
      if (!F.eye || !top) return; back.premultiply(top.userData.carry).invert(); eye.copy(F.eye).applyMatrix4(back); lamp.setScalar(1 - 0.3 * night)
      cards.forEach((c, j) => { c.rotation.y = Math.atan2(eye.x - c.position.x, eye.z - c.position.z); const p = i * 2.3 + j * 1.9; c.scale.y = 1 + 0.008 * sin(t * 2.1 + p); c.rotation.z = 0.012 * sin(t * 0.9 + p); c.material.color.copy(lamp) })
    }
  }
  const move = (list) => (root, random, i) => typeof document === 'undefined' ? () => {} : F.face(root, list(i).map((q) => F.card(root, ...q)), i)
  F.group = (sets) => move((i) => sets[i].map((who, j, all) => [who, (j - (all.length - 1) / 2) * 1.2, 0.22 * cos(j * 2.6 + i)]))
  F.alone = (all) => move((i) => [[all[i], 0, 0]])
  // On the train: cards inside its car. all: [who, along, across, high]. The ones on the benches turn only so far; no shade of theirs falls on the street.
  F.riders = (car, all, i) => {
    if (typeof document === 'undefined') return () => {}
    const cards = all.map(([who, x, z, y]) => { const [w, h, size] = WHO[who]; const tall = size * (size < 1.35 && who !== 'satchel' ? 1.14 : 1.08); const m = new THREE.Mesh(new THREE.PlaneGeometry(tall * w / h, tall), paper(who)); m.geometry.translate(0, tall / 2, 0); m.position.set(x, y, z); car.add(m); return m })
    return F.face(car, cards, i)
  }
  F.seated = () => move((i) => Sites.PICNIC[i])
  return F
})()
if (typeof window !== 'undefined') window.Folk = Folk
