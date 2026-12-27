import { test, expect, vi } from 'vitest'
import { createAir } from '../src/audio.js'
import { preload, chapters } from '../src/chapters.js'
import { pointerInput } from '../src/input.js'
import { Motion } from '../src/motion.js'

test('audio remains lazy and the sea has more surf than the mountain', async () => {
  const params = []
  const node = () => ({connect:target => target})
  const resume = vi.fn()
  const start = vi.fn()
  class Context {
    sampleRate = 50
    currentTime = 0
    resume = resume
    createGain() {
      const gain = {setTargetAtTime:vi.fn()}
      params.push(gain)
      return {...node(),gain}
    }
    createBiquadFilter() { return {...node(),frequency:{},Q:{}} }
    createBuffer() { return {getChannelData:()=>new Float32Array(300)} }
    createBufferSource() { return {...node(),start} }
  }
  vi.stubGlobal('AudioContext',Context)
  const air = createAir()
  expect(params).toHaveLength(0)
  await air.enable(true)
  air.update(0,2,.5)
  air.update(1,2,.5)
  const [low,high] = params[2].setTargetAtTime.mock.calls
  expect(high[0]).toBeGreaterThan(low[0])
  air.update(2,1,0,{strength:1,frequency:91.4})
  expect(params[2].setTargetAtTime.mock.lastCall[0]).toBeCloseTo(.03)
  await air.enable(false)
  expect(params[0].setTargetAtTime.mock.lastCall[0]).toBe(0)
  await air.enable(true)
  expect(start).toHaveBeenCalledTimes(1)
  expect(resume).toHaveBeenCalledTimes(2)
  vi.unstubAllGlobals()
})

test('failed image decodes do not block the progress bar',async () => {
  const images = chapters.map((_,i)=>({decode:async()=>{ if (i===1) throw Error('bad decode') }}))
  const values = []
  await preload(images, n => values.push(n))
  expect(images[0].src).toBe('/ascent.webp')
  expect(values).toContain(.25)
  expect(values.at(-1)).toBe(1)
})
test('a stalled decode times out', async () => {
  vi.useFakeTimers()
  const report = vi.fn()
  const loading = preload([{decode:()=>new Promise(()=>{})}],report)
  await vi.advanceTimersByTimeAsync(9010)
  await loading
  expect(report).toHaveBeenLastCalledWith(1)
  vi.useRealTimers()
})

test('mouse cursor follows, changes shape on hover and yields to touch or keyboard', () => {
  const world = document.createElement('div'), cursor = document.createElement('div')
  const action = document.createElement('button')
  document.body.append(world,action)
  world.setPointerCapture = vi.fn()
  const media = vi.spyOn(window,'matchMedia').mockReturnValue({matches:true})
  const m = new Motion(), state = {menu:false,reduced:false}
  const tick = pointerInput(world,cursor,m,state)
  const event = (el,name,x,type='mouse') => el.dispatchEvent(
    new PointerEvent(name,{isPrimary:true,clientX:x,clientY:innerHeight*.36,pointerId:3,pointerType:type,bubbles:true}))
  tick(.016)
  event(world,'pointermove',100)
  event(action,'pointermove',300)
  expect(cursor.className).toBe('over')
  tick(.016)
  const x = Number(cursor.style.transform.match(/\(([\d.]+)/)[1])
  expect(x).toBeGreaterThan(100)
  expect(x).toBeLessThan(300)
  event(world,'pointermove',innerWidth*.7)
  expect(cursor.className).toBe('grab')
  event(world,'pointerdown',300,'touch')
  event(world,'pointermove',90,'touch')
  expect(m.yaw).toBeLessThan(0)
  event(world,'pointercancel',90,'touch')
  expect(m.drag).toBe(null)
  expect(document.documentElement.classList.contains('custom')).toBe(false)
  event(world,'pointermove',150)
  window.dispatchEvent(new KeyboardEvent('keydown'))
  expect(document.documentElement.classList.contains('custom')).toBe(false)
  state.reduced = true
  event(world,'pointerdown',50)
  expect(m.drag).toBe(null)
  media.mockRestore()
})
