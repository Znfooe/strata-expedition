import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { land, clamp } from './motion.js'

gsap.registerPlugin(ScrollTrigger)

// The browser scroll offset is the single source of truth for wheel, touch,
// keys, the scrubber, and the chapter index. Only the visual playhead lags.
export function createScroll(stage, state) {
  ScrollTrigger.config({ignoreMobileResize:false})
  let tween, timer, lock = false
  const trigger = ScrollTrigger.create({
    trigger: stage, start:'top top', end: () => '+=' + clamp(innerHeight,520,1050)*2, pin:true,
    onUpdate(self) {
      state.target = self.progress*2
      clearTimeout(timer)
      if (lock || tween || state.seeking || state.menu || self.progress === 1 || !self.progress) return
      timer = setTimeout(() => go(land(state.target,self.direction)),235)
    }
  })

  function stop() {
    clearTimeout(timer)
    tween?.kill()
    tween = null
  }

  function set(position, instant = false) {
    lock = true
    const y = trigger.start + (trigger.end-trigger.start) * position / 2
    window.scrollTo(0, y)
    ScrollTrigger.update()
    state.target = position
    if (instant) state.position = position
    lock = false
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

  window.addEventListener('wheel',stop,{passive:true})
  window.addEventListener('touchstart',stop,{passive:true})
  return { go, stop, set }
}
