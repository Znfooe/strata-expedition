import { expect, test } from 'vitest'
import { Motion, compose, framing, advance } from '../src/motion.js'

test('optical response scales with actual speed and comes to rest', () => {
  const m = new Motion()
  m.point(0,0,10)
  expect(m.dispersion).toBe(0)
  m.point(.05,0,60)
  const slow = m.dispersion
  m.point(.5,-.5,80)
  expect(m.dispersion).toBeGreaterThan(slow)
  for (let i = 0; i < 75; i++) m.step(1/60, false)
  expect(m.dispersion).toBe(0)
  expect(m.x).toBeCloseTo(.5)
  expect(m.y).toBeCloseTo(-.5)
})
test('momentum carries the camera past the release angle and the spring recenters it', () => {
  const m = new Motion()
  m.start(40, 0)
  m.pull(260, 60, 1000)
  const angle = m.yaw
  expect(angle).toBeGreaterThan(0)
  m.step(.016, false)
  expect(m.yaw).toBe(angle)
  m.release(61)
  m.step(.016, false)
  expect(m.yaw).toBeGreaterThan(angle)
  for (let i=0;i<150;i++) m.step(.016,false)
  expect(m.yaw).toBe(0)
  m.start(250, 100)
  m.pull(-999, 120, 300)
  expect(m.yaw).toBeGreaterThanOrEqual(-.55)
  m.release(600)
  expect(m.velocity).toBe(0)
  m.step(1, true)
  expect(m.yaw).toBe(0)
})
test('frame is continuous and pins the focus of each composition inside the viewport', () => {
  for (const ratio of [.42,.55,.78,.91,1,1.25,1.6,1.8,2.3,3]) {
    const [x,y,w,h] = framing(ratio)
    expect(x).toBeLessThan(0)
    expect(x+w).toBeGreaterThan(1)
    expect(x+w*.828).toBeLessThan(.97)
    expect(x+w*.708).toBeGreaterThan(.2)
    expect(y+h*.16).toBeGreaterThan(.09)
    expect(y+h*.8).toBeLessThan(.95)
  }
  expect(compose(0).index).toBe(0)
  expect(compose(1).visible).toBe(1)
  expect(compose(.5).visible).toBe(0)
  expect(compose(2).first).toBe(1)
  expect(compose(2).index).toBe(2)
  expect(compose(2).t).toBe(1)
})
test('frames stay continuous through spikes, stop without snapping and reverse immediately', () => {
  let p=0
  for (const destination of [2,.28,1.6,0]) {
    for (let i=0;i<150;i++) {
      const next=advance(p,destination,i%2 ? .016 : .18)
      expect(Math.abs(next-p)).toBeLessThan(.036)
      expect(Math.abs(next-destination)).toBeLessThanOrEqual(Math.abs(p-destination))
      p=next
    }
    expect(p).toBe(destination)
  }
  const a=advance(.78,1.9,.016)
  expect(advance(a,.1,.016)).toBeLessThan(a)
})
test('enabling reduced motion while dragging clears pending input and inertia', () => {
  const m = new Motion()
  m.point(-.8,.5,100)
  m.start(300,110)
  m.pull(350,125,400)
  m.step(.016,true)
  expect(m.drag).toBeNull()
  expect([m.px,m.py,m.x,m.y,m.velocity,m.yaw]).toEqual([0,0,0,0,0,0])
  m.step(.016,false)
  expect(m.yaw).toBe(0)
})
