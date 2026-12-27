import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { clamp, follow } from './motion.js'
import { wheelGain, wheelPixels } from './wheel.js'

gsap.registerPlugin(ScrollTrigger)

// The browser scroll offset is the single source of truth for wheel, touch,
// keys, the scrubber, and the chapter index. Only the visual playhead lags.
export function createScroll(stage, state) {
  ScrollTrigger.config({ignoreMobileResize:false})
  let tween, goal = null, y = 0, settledAt = null
  const trigger = ScrollTrigger.create({
    trigger: stage, start:'top top', end: () => '+=' + clamp(innerHeight,520,1050)*2, pin:true,
    onUpdate(self) {
      state.target = self.progress*2
    }
  })

  function stop() {
    goal = null
    settledAt = null
    tween?.kill()
    tween = null
  }

  function set(position, instant = false) {
    const y = trigger.start + (trigger.end-trigger.start) * position / 2
    window.scrollTo(0, y)
    ScrollTrigger.update()
    state.target = position
    if (instant) state.position = position
  }

  function go(index, instant = false) {
    stop()
    if (instant || state.reduced) {
      set(index,instant)
      return
    }
    const proxy = { value:state.target }
    tween = gsap.to(proxy,{
      value:index, duration:.38 + .38 * Math.abs(index - state.target),
      ease:'power2.inOut',
      onUpdate:() => set(proxy.value),
      onComplete:() => { tween = null }
    })
  }

  // Filter large wheel deltas before the pin can release. Let the browser
  // own touch momentum, zoom, dialogs and all other modules.
  function wheel(e) {
    if (state.below || state.menu || e.ctrlKey || e.defaultPrevented || !e.cancelable) return
    const delta = wheelPixels(e) * wheelGain
    if (!delta) return
    e.preventDefault()
    const previous = goal
    // Keep the exact subpixel position across ticks unless another input
    // moved the browser away from our last (possibly rounded) offset.
    if (previous === null && settledAt !== scrollY) y = scrollY
    stop()
    const origin = previous !== null && (previous-y)*delta>0 ? previous : y
    goal = clamp(origin+delta,0,trigger.end)
  }
  function drive(dt) {
    if (goal === null) return
    const stride = (trigger.end-trigger.start) * Math.min(.016,dt)
    y += clamp(follow(y,goal,14,dt)-y,-stride,stride)
    if (state.reduced || Math.abs(y-goal)<.5) { y=goal; goal=null }
    window.scrollTo(0,y)
    ScrollTrigger.update()
    if (goal === null) settledAt = scrollY
  }
  window.addEventListener('wheel',wheel,{passive:false})
  window.addEventListener('pointerdown',stop,{passive:true})
  window.addEventListener('touchstart',stop,{passive:true})
  window.addEventListener('resize',stop)
  function pin(enabled) {
    stop()
    if(enabled)trigger.enable(false,true)
    else trigger.disable(true)
  }
  return { go, stop, set, drive, pin, get end() { return trigger.end } }
}
