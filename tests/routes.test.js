import {readFileSync} from 'node:fs'
import {beforeEach,afterEach,expect,test,vi} from 'vitest'
import {routeDeck,shutter} from '../src/routes.js'
import {mountReel} from '../src/reels.js'
const get=id=>document.getElementById(id)
function setup(){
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
  const deck=routeDeck(rooms,state,scroll,visit,prepare,()=>false)
  return {rooms,state,scroll,visit,deck,prepare}
}
beforeEach(()=>{
  document.body.innerHTML=readFileSync('index.html','utf8').split('<body>')[1].split('</body>')[0]
  get('expedition').inert=false
  const a=HTMLElement.prototype.animate=vi.fn(()=>({finished:Promise.resolve(),cancel:vi.fn()}))
  a.mockClear()
  vi.spyOn(window,'scrollTo').mockImplementation(()=>{})
})
afterEach(()=>vi.restoreAllMocks())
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

test('an assembly consumes the complete wheel burst; only a new one may leave it',()=>{
  const {deck,visit}=setup()
  const room=get('prism')
  room.insertAdjacentHTML('beforeend','<small class="ph-guide"></small>')
  const reel=mountReel(room,vi.fn())
  deck.show('prism',true)
  const wheel=(dy,ts)=>{
    const e=new WheelEvent('wheel',{deltaY:dy,cancelable:true})
    Object.defineProperty(e,'timeStamp',{value:ts})
    window.dispatchEvent(e)
    return reel.frame(.4,false)
  }
  expect(wheel(43,0)).toBe(0)
  expect(wheel(77,20)).toBe(.25)
  for(const t of [40,65,90,130,170])wheel(120,t)
  expect(room.dataset.assembled).toBe('100')
  expect(visit).not.toHaveBeenCalled()
  wheel(60,500)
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
