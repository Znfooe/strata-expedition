import { chapters, preload } from './chapters.js'
import { createAir } from './audio.js'
import { compose, Motion, follow, advance } from './motion.js'
import { expedition } from './expedition.js'
import { createView } from './render.js'
import { createScroll } from './scroll.js'
import { pointerInput } from './input.js'
import { flight } from './flight.js'
import { routeDeck } from './routes.js'

const get = id => document.getElementById(id)
const media = matchMedia('(prefers-reduced-motion: reduce)')
const state = { target:0, position:0, exit:0, reduced:media.matches, menu:false, seeking:false, radio:null, below:false, route:'stage' }
history.scrollRestoration='manual'
const ease = 'cubic-bezier(.2,.8,.2,1)'
const format = i => '0' + (i+1)
const stage = get('stage')
const world = get('world')
const canvas = world.querySelector('canvas')
const plates = chapters.map(() => {
  const image = new Image()
  image.alt = ''
  image.draggable = false
  document.querySelector('.plates').append(image)
  return image
})
const menu = /** @type {HTMLDialogElement} */ (get('index'))
const scrub = /** @type {HTMLInputElement} */ (get('scrub'))
const loader = document.querySelector('.loader')
const cursor = get('cursor')
const chapter = /** @type {HTMLElement} */ (document.querySelector('.chapter'))
const arrow = document.querySelector('#next svg')
const sound = get('sound')
const motion = new Motion()
const air = createAir()
let active = -1, busy = false, audible = false, scroll, view, updateCursor, opening, sections
let spectral=false, camera, deck

const entries = chapters.map(({ image, name },i) => {
  const entry = document.createElement('button')
  entry.className = 'entry'
  entry.innerHTML = '<span>'+format(i)+'</span><img alt="" src="'+image+'"><strong>'+name+'</strong>'
  entry.append(arrow.cloneNode(true))
  entry.onclick = () => closeMenu(i)
  menu.querySelector('.entries').append(entry)
  return entry
})
document.querySelector('.ticks').innerHTML = '<i></i>'.repeat(51)

function label(i) {
  const data = chapters[i]
  active = i
  stage.dataset.scene=String(i)
  get('number').textContent = format(i)
  camera.word(data.name)
  get('story').textContent = data.story
  world.setAttribute('aria-label',data.alt)
  entries.forEach((el,j) => el.toggleAttribute('aria-current',j===i))
  entries[i].setAttribute('aria-current','step')
  get('explore').querySelector('span').textContent = i===2 ? 'Explore the atlas' : 'Scroll to explore'
  scrub.setAttribute('aria-valuetext','Chapter '+(i+1)+': '+data.name)
}

const needle = /** @type {HTMLElement} */ (document.querySelector('.needle'))
let changed = true, paintedExit = 0
function paint(time) {
  const { position, reduced } = state
  const {index,offset,visible} = compose(position)
  if (active !== index) label(index)
  if (changed) {
    camera.paint(position,reduced)
    chapter.style.opacity = String(visible)
    chapter.style.visibility = visible===0?'hidden':''
    world.style.setProperty('--dusk',String(Math.max(0, position-1)*visible))
    chapter.style.translate = reduced ? 'none' : '0 '+(-offset*13)+'vh'
    chapter.style.setProperty('--reveal',String(visible))
    chapter.inert=visible<.25
    needle.style.left = position*50+'%'
    if (!state.seeking) scrub.value = String(position)
    changed = false
  }
  paintedExit = state.exit
  view.paint(position,motion,time,reduced,paintedExit)
}

let last = 0, lastDraw = -100
function frame(now) {
  const dt = Math.max(0,Math.min(.08,(now-last)/1000))
  last = now
  camera.drive(dt)
  if(!state.menu) scroll.drive(dt)
  const inView=sections.frame(now,dt)
  const old = state.position, oldScan=motion.spectrum
  state.position = advance(old,state.target,dt)
  motion.spectrum = follow(oldScan,Number(spectral),9,dt)
  changed ||= state.position !== old || oldScan!==motion.spectrum
  motion.step(dt,state.reduced)
  updateCursor(dt)
  const moving = changed || (!state.reduced && paintedExit!==state.exit) ||
    motion.drag || motion.yaw || motion.dispersion || motion.x !== motion.px || motion.y !== motion.py
  if (inView && (moving || (!state.menu && !state.reduced && now-lastDraw >= 40))) {
    paint(now/1000)
    lastDraw = now
  }
  if (audible) air.update(state.position,now/1000,motion.dispersion,state.radio)
  requestAnimationFrame(frame)
}

async function mask(el, entering) {
  const [start,end] = entering ? ['100% 0 0','0% 0 0'] : ['0 0 0%','0 0 100%']
  const keyframes = state.reduced
    ? {opacity:entering?[0,1]:[1,0]}
    : {clipPath:['inset('+start+')','inset('+end+')']}
  await el.animate(keyframes,{duration:state.reduced?145:370,easing:ease}).finished
}

function jump(index) {
  scroll.go(index,true)
  state.exit=0
  changed = true
  paint(performance.now()/1000)
}

function place(id,push=true,index=0) {
  deck.show(id,push)
  if(id==='stage') {
    view.resize()
    jump(index)
  }
  sections.prepare()
}

async function visit(id,push=true) {
  if(busy) return
  if(menu.open) return closeMenu(id,push)
  if(state.menu) return
  if(id===state.route) {
    get(id).focus({preventScroll:true})
    if(id==='stage')return navigate(0)
    return
  }
  scroll.stop()
  camera.stop()
  busy=true
  if(deck.isRoom(state.route)&&deck.isRoom(id)){
    try { await deck.reveal(id,push) }
    finally { busy=false }
    return
  }
  const curtain=getCurtain()
  const target=get(id).querySelector('h2')
  curtain.querySelector('span').textContent=id==='stage'?'Journey':id==='notes'?'Field notes':target.textContent
  try {
    await mask(curtain,true)
    place(id,push)
    get(id).focus({preventScroll:true})
    await mask(curtain,false)
  } finally {
    curtain.removeAttribute('style')
    busy=false
  }
}

function getCurtain(){
  const curtain = document.querySelector('.curtain')
  curtain.querySelector('span').textContent=''
  curtain.setAttribute('style','visibility:visible')
  return curtain
}

async function navigate(index) {
  if (busy || state.menu) return
  if (index >= 0 && index <= 2 && Math.abs(index-state.position) < 1.8) {
    scroll.go(index)
  } else {
    busy = true
    const curtain = getCurtain()
    await mask(curtain,true)
    jump((index+3)%3)
    await mask(curtain,false)
    curtain.removeAttribute('style')
    busy = false
  }
}

function openMenu() {
  if (busy || state.menu) return
  state.menu = true
  scroll.stop()
  menu.showModal()
  get('menu-cursor').append(cursor)
  opening = mask(menu,true)
  return opening
}

async function closeMenu(index = null,push=true) {
  if (busy || !state.menu) return
  busy = true
  await opening
  if(typeof index==='string') place(index,push)
  else if(index!==null) place('stage',push,index)
  await mask(menu,false)
  menu.close()
  document.body.append(cursor)
  get(typeof index==='string'?index:'open').focus({preventScroll:true})
  busy = state.menu = false
}

function bindNavigation() {
  let pending
  async function historyChange(){
    cancelAnimationFrame(pending)
    if(busy) { pending=requestAnimationFrame(historyChange);return }
    const id=deck.parse(location.hash)
    if(deck.url(id)!==location.hash)history.replaceState(null,'',deck.url(id))
    if(id===state.route)return
    if(state.menu&&!menu.open)await sections.closeReader()
    await visit(id,false)
  }
  window.addEventListener('popstate',historyChange)
  window.addEventListener('hashchange',historyChange)
  get('open').onclick = openMenu
  get('close').onclick = () => closeMenu()
  menu.oncancel = e => { e.preventDefault(); closeMenu() }
  document.querySelector('button.brand').addEventListener('click',() => visit('stage'))
  document.querySelectorAll('[data-to]').forEach(button=>{
    button.addEventListener('click',()=>visit(button.matches('.routes [data-to=signals]')?deck.current:button.getAttribute('data-to')))
  })
  get('explore').onclick = () => active===2?visit('atlas'):navigate(active+1)
  get('next').onclick = () => navigate(active+1)
  get('scan').onclick=()=>{
    spectral=!spectral
    stage.classList.toggle('spectral',spectral)
    get('mast').classList.toggle('spectral',spectral)
    get('scan').setAttribute('aria-pressed',String(spectral))
  }
  get('prev').onclick = () => navigate(active-1)
  scrub.onpointerdown = () => { scroll.stop(); state.seeking = true }
  scrub.oninput = () => scroll.set(Number(scrub.value))
  const settle = () => {
    state.seeking = false
    scroll.set(Number(scrub.value))
  }
  scrub.onchange = scrub.onpointercancel = settle
  scrub.onpointerup = settle
  window.addEventListener('keydown',e => {
    if (state.menu || busy || state.below || e.target===get('tune') || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key==='ArrowDown' && active===2) return
    const destinations = {
      ArrowRight:active+1, ArrowLeft:active-1, Home:0, End:2,
      ArrowUp:Math.max(0,active-1), ArrowDown:Math.min(2,active+1)
    }
    if (Object.hasOwn(destinations,e.key)) {
      e.preventDefault()
      navigate(destinations[e.key])
    }
  })
  sound.onclick = async () => {
    if (sound.hasAttribute('aria-busy')) return
    sound.setAttribute('aria-busy','true')
    try {
      await air.enable(!audible)
      audible = !audible
      sound.setAttribute('aria-pressed',String(audible))
      get('sound-label').textContent = audible ? 'Sound on' : 'Sound off'
    } catch {
      get('sound-label').textContent = 'Sound unavailable'
      sound.setAttribute('disabled','')
    } finally {
      sound.removeAttribute('aria-busy')
    }
  }
}

async function start() {
  let progress = 0
  const started = performance.now()
  const show = () => {
    const elapsed = performance.now()-started
    const value = Math.floor(100 * Math.min(progress,state.reduced ? 1 : elapsed/560))
    loader.setAttribute('aria-valuenow',String(value))
    loader.querySelector('span').textContent = value+'%'
    loader.querySelector('.track').setAttribute('style','--progress:'+value/100)
    if (value < 100) requestAnimationFrame(show)
  }
  show()
  await preload(plates,p => { progress = Math.max(progress,p*.75) })
  view = createView(canvas,plates)
  for (const event of ['webglcontextlost','webglcontextrestored']) {
    canvas.addEventListener(event, () => { changed = true })
  }
  updateCursor = pointerInput(world,cursor,motion,state)
  scroll = createScroll(stage,state)
  camera=flight(state,scroll)
  sections = expedition(state,mask,scroll,()=>active)
  await sections.warm()
  sections.prime()
  deck=routeDeck(sections.rooms,state,scroll,visit,sections.prepare,()=>busy)
  const initial=deck.parse(location.hash)
  deck.show(initial,false)
  sections.prepare()
  media.addEventListener('change', () => {
    state.reduced = media.matches
    sections.refresh()
    scroll.stop()
    document.documentElement.classList.remove('custom')
    changed = true
  })
  new ResizeObserver(() => { view.resize(); changed = true }).observe(stage)
  bindNavigation()
  frame(performance.now())
  progress = 1
  while (loader.getAttribute('aria-valuenow') !== '100') {
    await new Promise(resolve => requestAnimationFrame(resolve))
  }
  stage.inert = false
  get('mast').inert=false
  get('expedition').inert=false
  await mask(loader,false)
  loader.remove()
}

start()
