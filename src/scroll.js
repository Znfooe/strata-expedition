import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { clamp, follow } from './motion.js'

gsap.registerPlugin(ScrollTrigger)

// The browser scroll offset is the single source of truth for wheel, touch,
// keys, the scrubber, and the chapter index. Only the visual playhead lags.
export function createScroll(stage, state) {
  ScrollTrigger.config({ignoreMobileResize:false})
  let tween, goal = null, y = 0
  const trigger = ScrollTrigger.create({
    trigger: stage, start:'top top', end: () => '+=' + clamp(innerHeight,520,1050)*2, pin:true,
    onUpdate(self) {
      state.target = self.progress*2
    }
  })

  function stop() {
    goal = null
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
  // own touch momentum, zoom, dialogs and the long-form document below.
  function wheel(e) {
    if (state.menu || state.reduced || e.ctrlKey || !e.deltaY || !e.cancelable) return
    const delta = e.deltaY * (e.deltaMode===1 ? 16 : e.deltaMode===2 ? innerHeight : 1)
    if (scrollY >= trigger.end + innerHeight && scrollY+delta >= trigger.end + innerHeight) {
      stop()
      return
    }
    e.preventDefault()
    const previous = goal
    stop()
    if (previous === null) y = scrollY
    const origin = previous !== null && (previous-y)*delta>0 ? previous : y
    goal = clamp(origin+delta,0,document.documentElement.scrollHeight-innerHeight)
  }
  function drive(dt) {
    if (goal === null) return
    const stride = (trigger.end-trigger.start) * Math.min(.016,dt)
    y += clamp(follow(y,goal,14,dt)-y,-stride,stride)
    if (Math.abs(y-goal)<.5) { y=goal; goal=null }
    window.scrollTo(0,y)
    ScrollTrigger.update()
  }
  window.addEventListener('wheel',wheel,{passive:false})
  window.addEventListener('pointerdown',stop,{passive:true})
  window.addEventListener('touchstart',stop,{passive:true})
  window.addEventListener('resize',stop)
  function approachAtlas() {
    stop()
    y=scrollY
    goal=trigger.end+stage.clientHeight
  }
  return { go, stop, set, drive, approachAtlas, get end() { return trigger.end } }
}
