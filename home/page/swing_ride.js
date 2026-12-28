// Whoever sits on the swing under the cherry (garden.js hangs it, props.js moves it) goes with it and holds on to its ropes: the hands
// go to the ropes at the height of the shoulders, wherever the swing is just then.
/* global Embrace, THREE */
'use strict'
window.SwingRide = (() => {
  const { sin, cos } = Math; const TOP = [-3.5, 67.45, -5.6]; const SEAT = 2.96; const ROPE = 0.46 // where it hangs, how far down one sits, a rope from the middle
  const from = new WeakMap(); const at = new THREE.Vector3(); const out = new THREE.Vector3(); const soft = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }
  const angle = (t) => sin(t * 2) * 0.5
  function tick (who, t) {
    if (!who.pose.includes('swing')) { from.delete(who); return }
    if (!from.has(who)) from.set(who, t)
    const a = angle(t); const g = who.group; g.position.set(TOP[0], TOP[1] - cos(a) * SEAT, TOP[2] - sin(a) * SEAT); g.rotation.x = a; /* as the board tilts */ g.updateMatrixWorld(true)
    if (/hugged|patted/.test(who.pose)) return // her arms are round you, or folded
    const k = soft((t - from.get(who)) / 0.4)
    for (const [n, side] of [['r', 1], ['l', -1]]) { // she looks the other way than the swing was built: her right is at -x
      const down = at.copy(who[n + 'arm'].getWorldPosition(at)).sub(out.set(...TOP)).length() - 0.02; at.set(TOP[0] - side * ROPE, TOP[1] - cos(a) * down, TOP[2] - sin(a) * down)
      Embrace.reach(who, n, at, out.set(side * 0.5, -1, 0.3), k)
    }
    g.updateMatrixWorld(true)
  }
  return { tick, angle }
})()
