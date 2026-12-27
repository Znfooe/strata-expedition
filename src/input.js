import { follow } from './motion.js'

export function pointerInput(world, cursor, m, state) {
  let pointer, x, y, tx = 0, ty = 0
  const root = document.documentElement
  const fine = matchMedia('(hover:hover) and (pointer:fine)')
  function hide() {
    root.classList.remove('custom')
    m.px = m.py = 0
    m.stamp = -1
    x = y = undefined
  }
  function move(e) {
    const touch = e.pointerType === 'touch'
    if (!e.isPrimary || state.reduced) return
    const w = innerWidth, h = innerHeight
    tx = e.clientX
    ty = e.clientY
    const dragging = pointer === e.pointerId && m.drag !== null
    if (!state.menu && !state.below) {
      if (dragging) m.pull(tx,e.timeStamp,w)
      if (!touch || dragging) m.point(tx/w*2-1,ty/h*2-1,e.timeStamp)
    }
    if (touch || !fine.matches) return
    if (x === undefined) { x = tx; y = ty }
    root.classList.add('custom')
    const over = e.target.closest?.('button, input')
    const inGlobe = !over && !state.menu && (e.target.closest?.('#orbit,#sculpture') ||
      (!state.below && tx > .52*w && ty > h*.16 && ty < h*.65))
    cursor.className = dragging ? 'down' : over ? 'over' : inGlobe ? 'grab' : ''
  }
  function up(e) {
    if (e.pointerId !== pointer) return
    pointer = undefined
    m.release(e.timeStamp)
    cursor.className = ''
    if (e.pointerType === 'touch') hide()
  }
  world.addEventListener('pointerdown',e => {
    if (!e.isPrimary || e.button !== 0 || state.reduced) return
    pointer = e.pointerId
    world.setPointerCapture(pointer)
    m.start(e.clientX,e.timeStamp)
    cursor.className = 'down'
  })
  window.addEventListener('pointermove',move,{passive:true})
  window.addEventListener('pointerup',up)
  window.addEventListener('pointercancel',up)
  root.addEventListener('pointerleave',hide)
  window.addEventListener('blur',hide)
  window.addEventListener('keydown',hide)
  return (dt) => {
    if (x === undefined) return
    x = follow(x,tx,28,dt)
    y = follow(y,ty,28,dt)
    cursor.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
  }
}
