import {readFileSync} from 'node:fs'
import {beforeEach,afterEach,expect,test,vi} from 'vitest'
import {routeDeck,shutter} from '../src/routes.js'
import {mountReel} from '../src/reels.js'
const get=id=>document.getElementById(id)
function setup(busy=()=>false){
  const rooms=['signals','prism','echoes'].map(id=>{
    const s=document.createElement('section')
    s.className='station'
    s.tabIndex=-1
    s.id=id
    s.dataset.tone=id==='signals'?'light':'dark'
    s.innerHTML='<h2>Example '+id+'</h2>'
    get('exhibits').append(s)
    return s
  })
  const state={reduced:false,menu:false}
  const scroll={pin:vi.fn(),stop:vi.fn()}
  const visit=vi.fn()
  const prepare=vi.fn()
  const deck=routeDeck(rooms,state,scroll,visit,prepare,busy)
  return {rooms,state,scroll,visit,deck,prepare}
}
let listeners
beforeEach(()=>{
  document.body.innerHTML=readFileSync('index.html','utf8').split('<body>')[1].split('</body>')[0]
  get('expedition').inert=false
  const a=HTMLElement.prototype.animate=vi.fn(()=>({finished:Promise.resolve(),cancel:vi.fn()}))
  a.mockClear()
  vi.spyOn(window,'scrollTo').mockImplementation(()=>{})
  listeners=vi.spyOn(window,'addEventListener')
})
afterEach(()=>{
  for(const args of listeners.mock.calls)window.removeEventListener(...args)
  vi.restoreAllMocks()
})

function wheel(deltaY,timeStamp,deltaMode=0){
  const event=new WheelEvent('wheel',{deltaY,deltaMode,cancelable:true})
  Object.defineProperty(event,'timeStamp',{value:timeStamp})
  window.dispatchEvent(event)
  return event.defaultPrevented
}

test('hash IDs are allowlisted and exactly one module is available',()=>{
  const {deck,scroll,state}=setup()
  expect([...document.querySelectorAll('.routes button')].map(b=>b.dataset.to))
    .toEqual(['stage','signals','atlas','notes','receiver'])
  expect(get('directory').nextElementSibling.className).toBe('destinations')
  expect(deck.parse('#/exhibits')).toBe('signals')
  expect(deck.parse('#/exhibits/prism')).toBe('prism')
  expect(deck.parse('#/exhibits/../')).toBe('stage')
  for(const id of ['drift','chart','moire'])expect(deck.parse('#/exhibits/'+id)).toBe('stage')
  expect(deck.parse('#/field-notes')).toBe('notes')
  for(const id of ['stage','atlas','notes','receiver','echoes','stage']){
    deck.show(id,false)
    const shown=[...get('expedition').children].filter(s=>!s.hidden)
    expect(shown).toHaveLength(1)
    expect(shown[0].contains(get(id))).toBe(true)
    expect(state.below).toBe(id!=='stage')
    expect(document.querySelectorAll('.routes [aria-current]')).toHaveLength(1)
    expect(document.querySelector('.routes [aria-current]').dataset.to).toBe(id==='echoes'?'signals':id)
  }
  expect(scroll.pin.mock.calls).toEqual([[false],[true]])
})

test('a single notch cannot skip a room, even for big mouse deltas or slow ticks',()=>{
  const {deck,visit}=setup()
  deck.show('signals',false)
  expect(wheel(120,0)).toBe(true)
  expect(visit).not.toHaveBeenCalled()
  wheel(120,360)
  expect(visit.mock.calls).toEqual([['prism']])
  wheel(120,380)
  wheel(120,400)
  expect(visit).toHaveBeenCalledTimes(1)
  wheel(1,700,2)
  expect(visit).toHaveBeenCalledTimes(1)
  wheel(1,1020,2)
  expect(visit).toHaveBeenCalledTimes(2)
})

test('fine ticks accumulate at the edge; stale input cannot follow the user into another view',()=>{
  const {deck,visit,state}=setup()
  deck.show('signals',false)
  wheel(44,0)
  wheel(43,50)
  expect(visit).not.toHaveBeenCalled()
  wheel(1,70)
  expect(visit).toHaveBeenCalledTimes(1)
  visit.mockClear()
  wheel(120,500)
  wheel(120,1800)
  state.menu=true
  expect(wheel(120,1850)).toBe(false)
  state.menu=false
  wheel(120,1900)
  window.dispatchEvent(new Event('pointerdown'))
  wheel(120,2000)
  deck.show('notes',false)
  deck.show('signals',false)
  wheel(120,2200)
  expect(visit).not.toHaveBeenCalled()
  wheel(120,2250)
  expect(visit).toHaveBeenCalledOnce()
})

test('inertia during a reveal cannot trigger another step in the destination',()=>{
  let busy=false
  const {deck,visit}=setup(()=>busy)
  deck.show('signals',false)
  wheel(120,0)
  wheel(120,50)
  busy=true
  for(const t of [160,260,360,460,550])wheel(120,t)
  deck.show('prism',false)
  busy=false
  wheel(120,620)
  wheel(120,670)
  expect(visit.mock.calls).toEqual([['prism']])
  wheel(120,1000)
  wheel(120,1050)
  expect(visit).toHaveBeenLastCalledWith('echoes')
})

test('an arrow handled inside an exhibit canvas cancels a half step without navigating',()=>{
  const {deck,visit}=setup()
  deck.show('signals',false)
  const canvas=document.createElement('canvas')
  get('signals').append(canvas)
  canvas.addEventListener('keydown',event=>{
    event.preventDefault()
    event.stopPropagation()
  })
  wheel(120,0)
  canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}))
  wheel(120,300)
  expect(visit).not.toHaveBeenCalled()
  wheel(120,540)
  expect(visit.mock.calls).toEqual([['prism']])
})

test('staged exhibits use two notches, reject the tail, and never bank a reversed notch',()=>{
  const {deck,visit}=setup()
  const room=get('echoes')
  room.insertAdjacentHTML('beforeend','<small class="reel-guide"></small>')
  const reel=mountReel(room,i=>reel.choose(i),3)
  reel.choose(0)
  deck.show('echoes',false)
  wheel(3,0,1)
  expect(room.dataset.stage).toBe('1')
  wheel(3,250,1)
  wheel(3,275,1)
  wheel(3,300,1)
  expect(reel.frame(.5,false)).toBe(1)
  wheel(100,600)
  wheel(-100,625)
  expect(room.dataset.stage).toBe('2')
  wheel(-100,655)
  expect(reel.frame(.5,false)).toBe(0)
  expect(visit).not.toHaveBeenCalled()
})

test('an assembly consumes the complete wheel burst; only a new one may leave it',()=>{
  const {deck,visit}=setup()
  const room=get('prism')
  room.insertAdjacentHTML('beforeend','<small class="ph-guide"></small>')
  const reel=mountReel(room,vi.fn())
  deck.show('prism',true)
  const roll=(dy,ts)=>{
    wheel(dy,ts)
    return reel.frame(.4,false)
  }
  expect(roll(43,0)).toBe(0)
  expect(roll(77,20)).toBe(.125)
  for(const t of [40,65,90])roll(120,t)
  expect(room.dataset.assembled).toBe('50')
  for(const t of [110,130,150,170,190])roll(120,t)
  expect(room.dataset.assembled).toBe('100')
  expect(visit).not.toHaveBeenCalled()
  roll(60,500)
  expect(visit).not.toHaveBeenCalled()
  roll(60,800)
  expect(visit).toHaveBeenCalledWith('echoes')
  window.dispatchEvent(new KeyboardEvent('keydown',{key:'PageUp',cancelable:true}))
  expect(reel.frame(.4,false)).toBe(.75)
  room.querySelector('input').dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true}))
  expect(visit).toHaveBeenCalledTimes(1)
  const swipe=el=>{
    const start=new Event('touchstart',{bubbles:true}),end=new Event('touchend',{bubbles:true})
    Object.assign(start,{touches:[{clientX:100,clientY:380}]})
    Object.assign(end,{touches:[],changedTouches:[{clientX:101,clientY:120}]})
    el.dispatchEvent(start)
    el.dispatchEvent(end)
  }
  swipe(room.querySelector('input'))
  expect(reel.frame(.4,false)).toBe(.75)
  const canvas=document.createElement('canvas')
  room.append(canvas)
  swipe(canvas)
  expect(reel.frame(.4,false)).toBe(1)
  deck.show('notes',true)
})

test('Fracture lab halves even capped deltas; opposite wheel motion immediately reverses',()=>{
  const {deck}=setup()
  const room=get('prism')
  room.insertAdjacentHTML('beforeend','<small class="ph-guide"></small>')
  const reel=mountReel(room,vi.fn())
  deck.show('prism',false)
  wheel(1000,0)
  expect(reel.frame(.4,false)).toBeCloseTo(1/6)
  wheel(800,30)
  expect(reel.frame(.4,false)).toBeCloseTo(1/3)
  wheel(-160,60)
  expect(reel.frame(.4,false)).toBeCloseTo(1/6)
})
test('a reveal starts with the destination painted; leaving exhibits hides every work',async()=>{
  const {deck,rooms,state,visit,prepare}=setup()
  deck.show('signals',true)
  expect(location.hash).toBe('#/exhibits/signals')
  get('room-next').click()
  expect(visit).toHaveBeenCalledWith('prism')
  const entering=deck.reveal('prism',true)
  expect(prepare).toHaveBeenCalled()
  expect(rooms[1].hidden).toBe(false)
  await entering
  expect(rooms.map(r=>r.hidden)).toEqual([true,false,true])
  expect(get('ordinal').textContent).toBe('02')
  expect(document.activeElement.id).toBe('prism')
  window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))
  expect(visit).toHaveBeenCalledWith('echoes')
  get('room-prev').click()
  expect(visit).toHaveBeenCalledWith('signals')
  state.reduced=true
  history.replaceState(null,'','#/exhibits/signals')
  await deck.reveal('signals',false)
  expect(rooms.map(r=>r.hidden)).toEqual([false,true,true])
  deck.show('notes',true)
  expect(location.hash).toBe('#/field-notes')
  expect(rooms.every(r=>r.hidden)).toBe(true)
})
test('each cutout has corresponding vertex counts and can be traced backwards',()=>{
  for(let i=0;i<16;i++){
    const pair=shutter(i,1)
    expect(pair).toHaveLength(2)
    expect(pair[0]).not.toBe(pair[1])
    expect(pair[0].split(',').length).toBe(pair[1].split(',').length)
    expect(shutter(i,-1)).not.toEqual(pair)
  }
})

test('pending transitions never overwrite a newer browser history entry',async()=>{
  const {deck}=setup()
  deck.show('signals',true)
  const change=deck.reveal('prism',true)
  history.replaceState(null,'','#/field-notes')
  await change
  expect(location.hash).toBe('#/field-notes')
  deck.show('atlas',false)
  expect(location.hash).toBe('#/field-notes')
})

test('native scrolling keeps priority until an exhibit boundary; swipes respect interactive targets',()=>{
  const {deck,state,visit}=setup()
  deck.show('prism',false)
  const wheel=dy=>window.dispatchEvent(new WheelEvent('wheel',{deltaY:dy,cancelable:true}))
  const key=key=>window.dispatchEvent(new KeyboardEvent('keydown',{key,cancelable:true}))
  Object.defineProperty(document.documentElement,'scrollHeight',{value:innerHeight+50,configurable:true})
  wheel(120)
  key('PageDown')
  expect(visit).not.toHaveBeenCalled()
  Object.defineProperty(document.documentElement,'scrollHeight',{value:innerHeight,configurable:true})
  wheel(24)
  wheel(25)
  wheel(80)
  expect(visit.mock.calls).toEqual([['echoes']])
  wheel(-70)
  expect(visit).toHaveBeenCalledTimes(1)
  wheel(-70)
  expect(visit).toHaveBeenLastCalledWith('signals')
  key('End')
  expect(visit).toHaveBeenLastCalledWith('echoes')
  key('Home')
  expect(visit).toHaveBeenLastCalledWith('signals')
  get('meter').lastChild.click()
  expect(visit).toHaveBeenLastCalledWith('echoes')
  const touch=(type,target,x,y)=>{
    const e=new Event('touch'+type,{bubbles:true})
    Object.assign(e,{touches:type==='start'?[{clientX:x,clientY:y}]:[],changedTouches:[{clientX:x,clientY:y}]})
    target.dispatchEvent(e)
  }
  visit.mockClear()
  touch('start',get('room-next'),300,90)
  touch('end',get('room-next'),90,90)
  expect(visit).not.toHaveBeenCalled()
  touch('start',get('prism'),300,90)
  touch('end',get('prism'),90,90)
  expect(visit).toHaveBeenLastCalledWith('echoes')
  touch('start',get('prism'),200,90)
  touch('end',get('prism'),205,410)
  expect(visit).toHaveBeenLastCalledWith('signals')
  state.menu=true
  touch('cancel',get('prism'),0,0)
  key('ArrowRight')
  expect(visit).toHaveBeenCalledTimes(2)
})
