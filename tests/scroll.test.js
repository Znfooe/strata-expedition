import {afterEach,beforeEach,test,expect,vi} from 'vitest'
import {createScroll} from '../src/scroll.js'

const api = vi.hoisted(() => ({
  create:vi.fn(()=>({start:0,end:1600,enable:api.enable,disable:api.disable})), config:vi.fn(), update:vi.fn(), kill:vi.fn(),
  enable:vi.fn(),disable:vi.fn(),
  to:vi.fn(()=>({kill:api.kill}))
}))
vi.mock('gsap',()=>({gsap:{ registerPlugin:vi.fn(),to:api.to }}))
vi.mock('gsap/ScrollTrigger',()=>({ScrollTrigger:api}))

let listeners
beforeEach(()=>{
  vi.clearAllMocks()
  listeners=vi.spyOn(window,'addEventListener')
})
afterEach(()=>{
  for(const args of listeners.mock.calls)window.removeEventListener(...args)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function journey(){
  let offset=0
  vi.stubGlobal('innerHeight',800)
  vi.spyOn(window,'scrollY','get').mockImplementation(()=>offset)
  vi.spyOn(window,'scrollTo').mockImplementation((_,y)=>{offset=Math.round(y)})
  const state={target:0,position:0,reduced:false,below:false,menu:false}
  const scroll=createScroll(document.body,state)
  const wheel=(deltaY,options={})=>{
    const e=new WheelEvent('wheel',{cancelable:true,deltaY,...options})
    // happy-dom's WheelEvent omits the inherited mouse modifiers.
    if(options.ctrlKey)Object.defineProperty(e,'ctrlKey',{value:true})
    window.dispatchEvent(e)
    return e.defaultPrevented
  }
  const settle=()=>{
    for(let i=0;i<120;i++)scroll.drive(.016)
    return offset
  }
  return {state,scroll,wheel,settle}
}

test('Journey needs twice the wheel travel without changing the pin or direct seeks',()=>{
  const {scroll,wheel,settle}=journey()
  expect(scroll.end).toBe(1600)
  wheel(800)
  wheel(800)
  expect(settle()).toBe(800)
  wheel(1600)
  expect(settle()).toBe(1600)
  wheel(-120)
  expect(settle()).toBe(1540)
  scroll.go(1,true)
  expect(settle()).toBe(800)
})

test('isolated fine wheel ticks survive browser rounding; external scrolling takes priority',()=>{
  const {wheel,settle}=journey()
  for(let i=0;i<8;i++){
    wheel(.5)
    settle()
  }
  expect(window.scrollY).toBe(2)
  for(let i=0;i<8;i++){
    wheel(1)
    settle()
  }
  expect(window.scrollY).toBe(6)
  window.scrollTo(0,400)
  wheel(-3,{deltaMode:1})
  expect(settle()).toBe(376)
  wheel(1,{deltaMode:2})
  expect(settle()).toBe(776)
})

test('reduced motion travels the same half distance without adding wheel inertia',()=>{
  const {state,scroll,wheel,settle}=journey()
  state.reduced=true
  expect(wheel(120)).toBe(true)
  scroll.drive(1/60)
  expect(window.scrollY).toBe(60)
  expect(settle()).toBe(60)
  wheel(-120)
  scroll.drive(1/60)
  expect(window.scrollY).toBe(0)
})

test('wheel handling leaves zoom, horizontal motion, menus and other pages alone',()=>{
  const {state,wheel,settle}=journey()
  expect(wheel(120,{ctrlKey:true})).toBe(false)
  expect(wheel(0,{deltaX:80})).toBe(false)
  expect(wheel(120,{cancelable:false})).toBe(false)
  state.menu=true
  expect(wheel(120)).toBe(false)
  state.menu=false
  state.below=true
  expect(wheel(120)).toBe(false)
  expect(settle()).toBe(0)
})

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
