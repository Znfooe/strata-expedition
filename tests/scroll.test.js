import {test,expect,vi} from 'vitest'
import {createScroll} from '../src/scroll.js'

const api = vi.hoisted(() => ({
  create:vi.fn(()=>({start:0,end:1600})), config:vi.fn(), update:vi.fn(), kill:vi.fn(),
  to:vi.fn(()=>({kill:api.kill}))
}))
vi.mock('gsap',()=>({gsap:{ registerPlugin:vi.fn(),to:api.to }}))
vi.mock('gsap/ScrollTrigger',()=>({ScrollTrigger:api}))

test('scroll adapter pins, scrubs and snaps with cancelable navigation', () => {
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
  vi.advanceTimersByTime(245)
  const [proxy, tween] = api.to.mock.calls[0]
  expect(tween.value).toBe(1)
  proxy.value = .75
  tween.onUpdate()
  expect(scrollTo).toHaveBeenCalledWith(0,600)
  tween.onComplete()
  scroll.go(2)
  window.dispatchEvent(new WheelEvent('wheel'))
  expect(api.kill).toHaveBeenCalledOnce()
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
