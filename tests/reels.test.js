import {expect,test,vi} from 'vitest'
import {mountReel,advanceReel} from '../src/reels.js'

function setup(id){
  const room=document.createElement('section')
  room.id=id
  room.innerHTML='<small class="ph-guide"></small>'
  const select=vi.fn(i=>reel.choose(i))
  const reel=mountReel(room,select)
  reel.choose(0)
  const go=(...args)=>advanceReel(room,...args)
  return {room,reel,go,select}
}

test('spores: one action per wheel burst, playback both ways, outer scroll only after settling',()=>{
  const {room,reel,go,select}=setup('culture')
  expect(room.dataset.stage).toBe('1')
  expect(go(-1)).toBe(false)
  for(const i of [1,2,3]){
    expect(go(1,720)).toBe(true)
    go(1,350,true)
    expect(select).toHaveBeenCalledTimes(i)
    expect(reel.frame(.08,false)).toBeGreaterThan(i-1)
    expect(reel.frame(.08,false)).toBeLessThan(i)
    expect(room.dataset.stage).toBe(String(i+1))
    if(i===3)expect(go(1)).toBe(true)
    expect(reel.frame(.5,false)).toBe(i)
  }
  expect(go(1)).toBe(false)
  go(-1)
  expect(reel.frame(0,true)).toBe(2)
  reel.choose(0)
  expect(reel.frame(.5,false)).toBe(0)
  expect(room.textContent).toContain('01 / 04')
})

test('assembly accumulates fractional wheel movements, ignores palette changes and is reversible',()=>{
  const {room,reel,go}=setup('prism')
  const input=room.querySelector('input')
  expect(go(-1)).toBe(false)
  go(1,48)
  expect(reel.frame(.08,false)).toBeGreaterThan(0)
  expect(reel.frame(.08,false)).toBeLessThan(.1)
  go(1,72,true)
  reel.choose(2)
  expect(reel.frame(.6,false)).toBe(.25)
  expect(input.value).toBe('25')
  go(1,900)
  expect(reel.frame(.6,false)).toBeCloseTo(.25+1/3)
  go(1)
  go(1)
  expect(go(1)).toBe(true)
  expect(reel.frame(.6,false)).toBe(1)
  expect(room.dataset.assembled).toBe('100')
  expect(go(1,40,true)).toBe(true)
  expect(go(1)).toBe(false)
  go(-1)
  expect(reel.frame(.6,false)).toBe(.75)
  input.value='13'
  input.dispatchEvent(new Event('input'))
  expect(reel.frame(0,true)).toBe(.13)
  expect(room.querySelector('output').textContent).toBe('13%')
  go(-1)
  expect(reel.frame(.6,false)).toBe(0)
  expect(go(-1)).toBe(false)
})

test('regular pages have no local scroll controller',()=>{
  const room=document.createElement('section')
  expect(mountReel(room,vi.fn())).toBeUndefined()
  expect(advanceReel(room,1)).toBe(false)
})
