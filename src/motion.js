export const clamp = (value, min, max) => Math.max(min, Math.min(max, value))
export const follow = (current, target, speed, dt) => {
  const diff = (current - target) * Math.exp(-speed * dt)
  return Math.abs(diff) < .0001 ? target : target + diff
}

// A delayed frame must not consume the rest of a transition. No queued
// motion: the newest target always wins, even mid-flight on a direction flip.
export function advance(current, target, dt) {
  const limit = Math.min(.035,2.1*dt)
  const desired = follow(current,target,15,dt)
  return current+clamp(desired-current,-limit,limit)
}

export function compose(position) {
  const first = Math.min(1, Math.floor(position))
  const t = position - first
  const index = Math.round(position)
  const offset = position - index
  const alpha = clamp((.281 - Math.abs(offset)) / .205, 0, 1)
  return { first, t, index, offset, visible: alpha * alpha * (3 - 2 * alpha) }
}

// A normalized matte [left, top, width, height]. On phones extend only the empty sky.
export function framing(aspect) {
  if (aspect <= .9) {
    const w = clamp(1.16 / aspect, 1.45, 2.62)
    const h = Math.min(.65, w * aspect * .5625)
    return [1.04 - w, 1.02 - h, w, h]
  }
  const w = clamp(1.8 / aspect, 1.05, 1.31)
  const h = Math.min(1.23, w * aspect * .5625)
  return [(1 - w) * .675, Math.max(-.06, 1.035 - h), w, h]
}

export class Motion {
  spectrum = 0
  x = 0
  y = 0
  px = 0
  py = 0
  stamp = -1
  dispersion = 0
  yaw = 0
  velocity = 0
  drag = null

  point(x, y, now) {
    if (this.stamp >= 0) {
      const distance = Math.hypot(this.px - x, this.py - y)
      const speed = distance / Math.max(8, now - this.stamp)
      this.dispersion = Math.max(this.dispersion, Math.min(1, speed * 60))
    }
    this.px = x
    this.py = y
    this.stamp = now
  }

  start(x, now) {
    this.drag = { x, yaw: this.yaw, last: now }
    this.velocity = 0
  }

  pull(x, now, width) {
    const {x: start, yaw, last} = this.drag
    const next = .46 * Math.tanh((yaw + (x - start) / width * 1.9) / .46)
    this.velocity = clamp(1000 * (next - this.yaw) / Math.max(8, now - last), -3, 3)
    this.yaw = next
    this.drag.last = now
  }

  release(now) {
    if (this.drag && now - this.drag.last > 90) this.velocity = 0
    this.drag = null
  }

  step(dt, reduced) {
    if (reduced) {
      this.px = this.py = 0
      this.stamp = -1
      this.drag = null
      this.x = this.y = this.dispersion = this.yaw = this.velocity = 0
      return
    }
    this.x = follow(this.x, this.px, 6.8, dt)
    this.y = follow(this.y, this.py, 6.8, dt)
    this.dispersion = follow(this.dispersion, 0, 11, dt)
    // Substeps keep the underdamped angular spring stable on slow devices.
    if (!this.drag) {
      for (let left = Math.min(.08, dt); left > 0; left -= .008) {
        const step = Math.min(.008, left)
        this.velocity += (-72 * this.yaw - 10 * this.velocity) * step
        this.yaw += this.velocity * step
      }
      if (Math.abs(this.yaw) < .0001 && Math.abs(this.velocity) < .001) {
        this.yaw = this.velocity = 0
      }
    }
  }
}
