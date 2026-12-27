import {test,expect,vi} from 'vitest'
import {readFileSync} from 'node:fs'
import {flight} from '../src/flight.js'

test('the flight passes through both optical events, coasts back, and yields on any manual input',()=>{
  document.body.innerHTML=readFileSync('index.html','utf8').split('<body>')[1].split('</body>')[0]
  const get=id=>document.getElementById(id)
  const state={position:0,target:0,reduced:false}
  const scroll={stop:vi.fn(),set:p=>{state.target=p}}
  const camera=flight(state,scroll)
  get('fly').click()
  expect(get('fly').getAttribute('aria-pressed')).toBe('true')
  for(let i=0;i<1400;i++){
    const p=state.target
    camera.drive(.016)
    expect(state.target-p).toBeLessThan(.01)
    state.position=state.target
  }
  expect(state.target).toBe(2)
  get('fly').click()
  camera.drive(.02)
  expect(state.target).toBeLessThan(2)
  window.dispatchEvent(new WheelEvent('wheel'))
  expect(get('fly').getAttribute('aria-pressed')).toBe('false')
  get('fly').click()
  get('pause').click()
  expect(get('pause').textContent).toBe('Resume flight')
  get('pause').click()
  expect(get('pause').textContent).toBe('Pause flight')
  window.dispatchEvent(new WheelEvent('wheel'))
  get('fly').click()
  get('fly').click()
  expect(get('fly').textContent.trim()).toBe('Play flight')
  camera.word('Ascent')
  for(const p of [0,.25,.5,1.5,1.95,2])camera.paint(p,false)
  expect(get('mast').classList.contains('flight')).toBe(false)
  expect(document.querySelector('h1').textContent).toBe('Ascent')
  camera.paint(.5,true)
  expect(get('crossing').style.opacity).toBe('0')
  get('fly').click()
  get('fly').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))
  expect(get('fly').getAttribute('aria-pressed')).toBe('false')
  state.reduced=true
  get('fly').click()
  expect(get('pause').hidden).toBe(true)
})
