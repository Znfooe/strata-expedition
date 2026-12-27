import {test,expect,vi} from 'vitest'
import {createScroll} from '../src/scroll.js'

const api = vi.hoisted(() => ({
  create:vi.fn(()=>({start:0,end:1600,enable:api.enable,disable:api.disable})), config:vi.fn(), update:vi.fn(), kill:vi.fn(),
  enable:vi.fn(),disable:vi.fn(),
  to:vi.fn(()=>({kill:api.kill}))
}))
vi.mock('gsap',()=>({gsap:{ registerPlugin:vi.fn(),to:api.to }}))
vi.mock('gsap/ScrollTrigger',()=>({ScrollTrigger:api}))

test('scroll adapter keeps fractional stops and only animates requested navigation', () => {
  vi.useFakeTimers()
  const state = {position:0,target:0}
  const scrollTo = vi.spyOn(window,'scrollTo').mockImplementation(()=>{})
  const scroll = createScroll(document.body,state)
  const {pin,end,onUpdate} = api.create.mock.calls[0][0]
  expect(api.config).toHaveBeenCalledWith({ignoreMobileResize:false})
  expect(pin).toBe(true)
  expect(end()).toMatch(/^\+=\d+$/)
  onUpdate({progress:.1,direction:1})
  expect(state.target).toBe(.2)
  vi.advanceTimersByTime(2000)
  expect(api.to).not.toHaveBeenCalled()
  expect(state.target).toBe(.2)
  scroll.go(1)
  const [proxy, tween] = api.to.mock.calls[0]
  expect(tween.value).toBe(1)
  proxy.value = .75
  tween.onUpdate()
  expect(scrollTo).toHaveBeenCalledWith(0,600)
  tween.onComplete()
  scroll.go(2)
  Object.defineProperty(document.documentElement,'scrollHeight',{value:4000})
  window.dispatchEvent(new WheelEvent('wheel',{deltaY:1600,cancelable:true}))
  expect(api.kill).toHaveBeenCalledOnce()
  scroll.drive(.18)
  expect(scrollTo.mock.lastCall[1]).toBeLessThan(27)
  window.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,cancelable:true}))
  for(let n=0;n<90;n++)scroll.drive(.016)
  expect(scrollTo.mock.lastCall[1]).toBe(0)
  expect(scroll.end).toBe(1600)
  window.dispatchEvent(new WheelEvent('wheel',{deltaY:9999,cancelable:true}))
  scroll.drive(.016)
  expect(scrollTo.mock.lastCall[1]).toBeGreaterThan(0)
  state.below=true
  scroll.pin(false)
  expect(api.disable).toHaveBeenCalledWith(true)
  window.dispatchEvent(new WheelEvent('wheel',{deltaY:70,cancelable:true}))
  const count=scrollTo.mock.calls.length
  scroll.drive(.016)
  expect(scrollTo).toHaveBeenCalledTimes(count)
  scroll.pin(true)
  expect(api.enable).toHaveBeenCalledWith(false,true)
  vi.unstubAllGlobals()
  state.reduced = true
  scroll.go(2,true)
  expect(state.position).toBe(2)
  expect(scrollTo).toHaveBeenCalledWith(0,1600)
  onUpdate({progress:1,direction:1})
  vi.runAllTimers()
  expect(api.to).toHaveBeenCalledTimes(2)
  scrollTo.mockRestore()
  vi.useRealTimers()
})
