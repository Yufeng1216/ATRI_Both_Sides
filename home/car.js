// Your car, as the world knows it: where it stands. It is there from the moment Home opens, in the street by the house of your flat,
// and after that always where it was left, till Home is closed. Whoever sits in it drives it in the window (page/car.js); here it is
// believed within reason, told to the other windows, and is something in the way for everybody on foot.
const Walk = require('./page/walk')
const Planet = require('./page/planet')
const Doors = require('./page/doors')
const Drive = require('./page/car_drive')
const Shuto = require('./page/shuto')

const SEAT = [0.27, 0.06, 0.2].map((k) => k * Drive.SIZE) // to the right, up, back: as in page/car_model.js

class Car {
  constructor (view) { this.view = view; this.at = null; this.self = false; this.by = ''; this.when = 0 }

  // where it stands first, once the ground is there
  start () { if (!this.at) { this.at = Drive.parked(Doors.before('yours', 1.7)); this.block() } return this.at }
  block () { Walk.block = this.at ? Drive.block(Planet.get('tokyo'), this.at) : null }

  now () { return this.at && { ...this.at, self: this.self, by: this.by } }
  tell () { if (this.at) this.view.tell('car', this.now()) }

  // for guest.js: what one is in
  seat () { const o = Planet.get('tokyo'); const p = Drive.beside(o, this.at, 1, SEAT[0], -SEAT[2]); return { pos: { x: p.x, y: this.at.y + SEAT[1], z: p.z } } }
  // on the expressway, or on a ramp of it: nobody gets out there
  up () { return !!this.at && !!Shuto.on(Walk.way(Planet.get('tokyo'), this.at.x, this.at.z), this.at.y) }
  riding () { if (this.up()) return this.self ? '坐在自己的黑色小车里，车自己沿着首都高开' : '开着自己的黑色小车在首都高上兜风，楼顶都在下面'; return this.self ? '坐在自己的黑色小车里，车自己开着' : Math.abs(this.at.v) > 0.3 ? '开着自己的黑色小车在东京兜风' : '坐在自己的黑色小车里' }
  near (o, p) { return !!this.at && o.key === 'tokyo' && Math.abs(p.y - this.at.y) < 1.2 && Math.abs(this.at.v) < 0.6 ? Drive.gap(o, this.at, p) : 99 }
  hers () { const p = Drive.beside(Planet.get('tokyo'), this.at, -1, SEAT[0], -SEAT[2]); return { x: p.x, y: this.at.y + SEAT[1], z: p.z } } // the seat beside yours (passenger.js)
  out () { this.at.v = 0; this.self = false; this.tell(); return this.beside(1) } // on the driver's side if there is room
  beside (first) { // where one can stand next to a door of it
    const o = Planet.get('tokyo')
    for (const [way, ahead] of [[1, -0.1], [-1, -0.1], [1, -1], [-1, -1], [1, 1], [-1, 1]]) { const side = way * first; const p = Drive.beside(o, this.at, side, 1.2, ahead); if (Walk.free(o, p.x, p.z)) return { ...p, yaw: this.at.yaw } }
    return { ...Drive.beside(o, this.at, 0, 0, -2.4), yaw: this.at.yaw }
  }

  // from the window of whoever drives, or whose call it follows; nothing in it is trusted
  heard (d, page, aboard) {
    if (!this.at || !d || !['x', 'y', 'z', 'yaw', 'v', 'steer', 'tilt'].every((k) => Number.isFinite(d[k]))) return
    const o = Planet.get('tokyo'); if (Planet.of(d.x) !== o || Math.hypot(d.x - o.mid[0], d.z - o.mid[1]) > Math.PI * o.r + 1 || d.y < 60 || d.y > 73 || Math.abs(d.v) > 28) return
    if (!aboard && !d.self && !(this.self && page === this.by)) return // nobody in it and nobody called it
    const now = Date.now(); if (this.by && this.by !== page && now - this.when < 400) return // one window at a time
    const far = Walk.apart(o, this.at, d); if (far > 3 + 36 * Math.min(2, (now - this.when) / 1000)) { this.tell(); return }
    this.by = page; this.when = now; this.self = !!d.self; this.at = { x: d.x, y: d.y, z: d.z, yaw: d.yaw, v: d.v, steer: d.steer, tilt: d.tilt }; this.block(); this.tell()
  }
}
module.exports = { Car }
