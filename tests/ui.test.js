import {readFileSync} from 'node:fs'
import {test,expect,vi} from 'vitest'

const mocks = vi.hoisted(()=>({
  paint:vi.fn(), enable:vi.fn(), update:vi.fn(), stop:vi.fn()
}))
vi.mock('../src/scroll.js',()=>({
  createScroll:(_,state)=>({
    end:1600, drive:vi.fn(),stop:mocks.stop, go:i=>{ state.target = state.position = i }, set:n=>{state.target = n}
  })
}))
vi.mock('../src/audio.js',()=>({createAir:()=>mocks}))
vi.mock('../src/render.js',()=>({createView:()=>mocks}))
vi.mock('../src/input.js',()=>({pointerInput:()=>vi.fn()}))
vi.mock('../src/chapters.js',async load=>({
  ...await load(),preload:async (_,report)=>report(1)
}))

test('controller wires the loading mask, dialog, key navigation, scrubber and sound states', async()=>{
  const html = readFileSync('index.html','utf8')
  document.body.innerHTML = html.split('<body>')[1].split('</body>')[0]
  const get = id=>document.getElementById(id)
  for (const id of ['atlas','notes','receiver']) {
    get(id).getBoundingClientRect=()=>({top:3000,bottom:4000})
  }
  const frames = []
  const media = {matches:true,addEventListener:vi.fn()}
  vi.stubGlobal('matchMedia',()=>media)
  vi.stubGlobal('requestAnimationFrame',fn=>frames.push(fn))
  const animate = vi.fn(()=>({finished:Promise.resolve()}))
  HTMLElement.prototype.animate = animate
  const started=performance.now()
  const frame = async (now=1000) => {
    frames.splice(0).forEach(fn=>fn(started+now))
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
  }
  await import('../src/main.js')
  await frame()
  await frame()
  expect(document.querySelector('.loader')).toBeNull()
  expect(get('number').textContent).toBe('01')
  expect(mocks.paint).toHaveBeenCalled()
  const idleCalls = mocks.paint.mock.calls.length
  await frame(1600)
  expect(mocks.paint).toHaveBeenCalledTimes(idleCalls)
  document.querySelector('canvas').dispatchEvent(new Event('webglcontextrestored'))
  await frame(1650)
  expect(mocks.paint).toHaveBeenCalledTimes(idleCalls+1)
  media.matches = false
  media.addEventListener.mock.calls[0][1]()
  const opening = get('open').onclick()
  expect(get('index').open).toBe(true)
  await document.querySelectorAll('.entry')[1].onclick()
  await opening
  expect(get('index').open).toBe(false)
  expect(document.querySelector('h1').textContent).toBe('Surge')
  expect(document.activeElement).toBe(get('open'))
  await get('open').onclick()
  await get('close').onclick()
  expect(document.querySelector('h1').textContent).toBe('Surge')
  await get('next').onclick()
  await frame(2000)
  expect(get('number').textContent).toBe('03')
  expect(get('explore').textContent).toContain('Explore the atlas')
  await get('next').onclick()
  expect(get('number').textContent).toBe('01')
  await get('prev').onclick()
  expect(get('number').textContent).toBe('03')
  window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}))
  await frame(3000)
  expect(get('number').textContent).toBe('02')
  const scrub = get('scrub')
  scrub.onpointerdown()
  scrub.value='0.1'
  scrub.oninput()
  scrub.onchange()
  for(let i=1;i<70;i++) await frame(3000+16*i)
  expect(get('number').textContent).toBe('01')
  get('scan').onclick()
  await frame(4180)
  expect(get('stage').classList.contains('spectral')).toBe(true)
  expect(get('scan').getAttribute('aria-pressed')).toBe('true')
  await get('read').onclick()
  expect(get('reader').open).toBe(true)
  await get('return').onclick()
  expect(get('reader').open).toBe(false)
  await get('open').onclick()
  document.querySelector('#index [data-to="atlas"]').click()
  await frame(4200)
  await frame(4300)
  expect(document.activeElement.id).toBe('atlas')
  await get('sound').onclick()
  expect(get('sound').getAttribute('aria-pressed')).toBe('true')
  await frame(4400)
  expect(mocks.update).toHaveBeenCalled()
  await get('sound').onclick()
  expect(get('sound-label').textContent).toBe('Sound off')
  mocks.enable.mockRejectedValueOnce(new Error('audio unavailable'))
  await get('sound').onclick()
  expect(get('sound').disabled).toBe(true)
  vi.unstubAllGlobals()
})
