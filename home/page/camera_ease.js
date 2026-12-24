'use strict'
const CameraEase = (() => {
  const ease = (a, b, rate, dt) => Math.abs(a - b) < 1e-5 ? b : b + (a - b) * Math.exp(-rate * dt)
  const height = (y, target, dt) => ease(y, target, target > y ? 12 : 9, dt)
  // The current sight line always wins over the speed limit.
  function step (old, far, limit, ahead, dt) {
    const cap = Math.min(far, limit)
    if (!old || old.far !== far) return { far, now: cap, wait: 0 }
    let { now, wait, speed = 0 } = old
    const target = Math.min(far, limit, ahead)
    if (target < now - 0.04 || cap < now) {
      now = Math.max(0.1, target, now - 7.1 * dt); wait = 0.32
    } else if (target < now + 0.36 && target < far) wait = 0.32
    else {
      const free = Math.max(0, dt - wait)
      now = Math.min(now + (speed + 0.08 * free) * free, ease(now, target, 2.4, free))
      speed = Math.min(2, speed + 0.16 * free)
      wait = Math.max(0, wait - dt)
    }
    return { far, now: Math.min(now, cap), wait, speed: wait ? 0 : speed }
  }
  function follow (old, far, third, cab, flying, playing, hit, dt) {
    if (third) {
      if (far > 16 || (old && (old.far > 16 || old.crossing))) {
        const target = far > 16 ? far : Math.min(far, hit.limit)
        const now = old ? ease(old.now, target, 6, dt) : target
        return { far, now, wait: 0, crossing: far <= 16 && now > target }
      }
      const ahead = old && hit.forecast ? hit.forecast(old.hit, dt, old.now) : 99
      const next = step(old, far, hit.limit, ahead, dt)
      next.hit = hit
      if (old && old.riding && old.now > far && old.far === far) {
        next.now = Math.min(hit.limit, ease(old.now, far, 6, dt))
        next.riding = next.now > far
      }
      return next
    }
    const target = flying ? Math.max(far, 13) : cab && playing && far < 6 ? 0.1 : far
    return { far, now: old ? ease(old.now, target, 9, dt) : target, wait: 0, riding: flying || cab }
  }
  function bearing (last, angle) {
    return last == null ? 0 : Math.atan2(Math.sin(angle - last), Math.cos(angle - last))
  }
  return { step, height, follow, bearing }
})()
if (typeof module !== 'undefined') module.exports = CameraEase
