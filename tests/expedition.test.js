import {readFileSync} from 'node:fs'
import {expect, test, vi, beforeEach, afterEach} from 'vitest'
import {createReceiver,terrain,signalAt,drawStudy} from '../src/instruments.js'
import {createAtlas,volume} from '../src/atlas.js'
import {logbook} from '../src/logbook.js'
import {notes} from '../src/archive.js'
import {expedition} from '../src/expedition.js'

vi.mock('../src/render.js',()=>({fullScreen:()=>name=>name,warmScreen:async()=>name=>name}))
const get=id=>document.getElementById(id)
const html=readFileSync('index.html','utf8').split('<body>')[1].split('</body>')[0]
const ctx={
  clearRect:vi.fn(),stroke:vi.fn(),fill:vi.fn(),lineTo:vi.fn(),moveTo:vi.fn(),ellipse:vi.fn(),closePath:vi.fn(),save:vi.fn(),restore:vi.fn(),fillRect:vi.fn(),arc:vi.fn(),beginPath:vi.fn(),rotate:vi.fn(),scale:vi.fn(),translate:vi.fn()
}
const gl={
  bindTexture:vi.fn(),createTexture:vi.fn(),texImage2D:vi.fn(),texParameteri:vi.fn(),
  uniform1i:vi.fn(),uniform1f:vi.fn(),uniform2f:vi.fn(),viewport:vi.fn(),drawArrays:vi.fn()
}
beforeEach(()=>{
  document.body.innerHTML=html
  get('expedition').inert=false
  HTMLElement.prototype.animate=vi.fn(()=>({finished:Promise.resolve()}))
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockImplementation(type=>type==='2d'?ctx:gl)
})
afterEach(()=>{
  vi.restoreAllMocks()
  vi.clearAllMocks()
})
test('noise packing is deterministic and the adjacent z slice is periodic',()=>{
  const a=volume(), b=volume()
  expect(a.byteLength).toBe(262144)
  for(const [x,y] of [[0,0],[250,244],[3,55]]) {
    const idx=(y*256+x)*4
    expect(a[idx]).toBe(b[idx])
    expect(a[idx+1]).toBe(a[(((y+17)%256)*256+((x+37)%256))*4])
    expect(a[idx+3]).toBe(255)
  }
})
test('three procedural studies have distinct, time-dependent traces',()=>{
  const canvas=get('terrain')
  drawStudy(canvas,0,.5)
  expect(ctx.ellipse).toHaveBeenCalledTimes(121)
  drawStudy(canvas,1,1.2)
  const a=ctx.lineTo.mock.lastCall
  drawStudy(canvas,1,1.4)
  expect(ctx.lineTo.mock.lastCall).not.toEqual(a)
  drawStudy(canvas,2,2)
  expect(ctx.rotate).toHaveBeenLastCalledWith(.1)
  expect(ctx.restore).toHaveBeenCalledTimes(4)
})
test('phase responds to dial even with the clock stopped',()=>{
  const canvas=get('terrain')
  terrain(canvas,91.4,0)
  const peak=ctx.lineTo.mock.calls[5800]
  ctx.lineTo.mockClear()
  terrain(canvas,108,0)
  expect(ctx.lineTo.mock.calls[5800]).not.toEqual(peak)
  expect(ctx.fill).toHaveBeenCalledTimes(2*78)
})
test('receiver tuning has a narrow capture band; revisits do not double count',()=>{
  const receiver=createReceiver(get('receiver'))
  expect(signalAt(91.5).index).toBe(0)
  expect(signalAt(91.6).index).toBe(-1)
  expect(receiver.frequency).toBeCloseTo(89.2)
  for(const f of ['108','88','91.4','91.5']){
    get('tune').value=f
    get('tune').oninput()
    expect(get('mhz').textContent).toContain(f)
  }
  expect(get('count').textContent).toBe('Recovered 1 / 3')
  get('seek').click()
  expect(receiver.frequency).toBe(97.8)
  get('seek').click()
  expect(get('count').textContent).toBe('Recovered 3 / 3')
  expect(get('epilogue').textContent).toContain('Day 14')
  get('seek').click()
  expect(receiver.frequency).toBe(91.4)
  get('channels').lastElementChild.click()
  expect(receiver.frequency).toBe(104.6)
})
test('the globe swaps data and draw uniforms, then coasts after dragging', async()=>{
  const state={reduced:false}
  const frame=createAtlas(get('atlas'),state)
  const orbit=get('orbit')
  frame(80,.016,1)
  expect(gl.uniform1f).toHaveBeenCalledWith('uBody',0)
  for(const button of document.querySelectorAll('.bodies button')) {
    await button.onclick()
    expect(get('record').querySelector('h3').textContent).toBe(button.textContent)
    expect(button.getAttribute('aria-pressed')).toBe('true')
  }
  expect(gl.uniform1f).toHaveBeenCalledWith('uBody',2)
  orbit.setPointerCapture=vi.fn()
  const point={pointerId:8,button:0,isPrimary:true,clientX:60,clientY:60,timeStamp:10}
  orbit.onpointerdown(point)
  orbit.onpointermove({...point,clientX:120,clientY:500,timeStamp:30})
  orbit.onpointerup({...point,timeStamp:40})
  frame(160,.04,1)
  expect(gl.uniform1f).toHaveBeenCalledWith('uTilt',.5)
  const angle=gl.uniform1f.mock.calls.filter(([u])=>u==='uSpin').at(-1)[1]
  expect(angle).toBeGreaterThan(.54)
  state.reduced=true
  for(const key of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','=']) {
    orbit.onkeydown(new KeyboardEvent('keydown',{key}))
  }
  get('in').click()
  expect(get('in').disabled).toBe(true)
  frame(260,.01,1)
  expect(gl.uniform1f).toHaveBeenCalledWith('uZoom',1.4)
  for(let i=0;i<7;i++)get('out').click()
  expect(get('out').disabled).toBe(true)
  const c=orbit.querySelector('canvas')
  c.dispatchEvent(new Event('webglcontextlost'))
  frame(400,.05,1)
  expect(c.hidden).toBe(true)
  c.dispatchEvent(new Event('webglcontextrestored'))
  frame(500,.01,1)
  expect(c.hidden).toBe(false)
})
test('without WebGL, rotating and switching the chart still works',async()=>{
  HTMLCanvasElement.prototype.getContext.mockReturnValue(null)
  const frame=createAtlas(get('atlas'),{reduced:true})
  await frame.warm()
  frame(80,.016,1)
  const el=get('orbit').querySelector('.orb-alt')
  expect(el.hidden).toBe(false)
  get('orbit').onkeydown(new KeyboardEvent('keydown',{key:'ArrowRight'}))
  frame(90,.01,1)
  expect(el.style.transform).toContain('rotate(5deg)')
  await document.querySelector('.bodies').lastElementChild.onclick()
  expect(get('orbit').dataset.body).toBe('2')
})
test('the book lends the actual photograph to the reader and returns it without a screen wipe',async()=>{
  const mask=vi.fn()
  const book=logbook({reduced:false,menu:false},mask)
  const card=document.querySelector('.exhibit')
  const mount=card.querySelector('.mount')
  const photo=mount.querySelector('img')
  mount.getBoundingClientRect=()=>({left:54,top:-20,width:420,height:420})
  get('mast').getBoundingClientRect=()=>({bottom:60})
  get('plate').getBoundingClientRect=()=>({left:0,top:0,width:640,height:740})
  await card.onclick()
  expect(get('folio').firstElementChild).toBe(photo)
  const anim=HTMLElement.prototype.animate.mock
  const [start,end]=anim.calls[anim.contexts.indexOf(get('folio'))][0]
  expect(start).toMatchObject({width:'420px',height:'420px',translate:'54px -20px',clipPath:'inset(80px 0 0)'})
  expect(end).toMatchObject({width:'100%',height:'100%'})
  expect(mask).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(get('return'))
  await book.close()
  expect(mount.firstElementChild).toBe(photo)
  expect(document.activeElement).toBe(card)
  expect(mask).not.toHaveBeenCalled()
})
test('paging never leaves a hole in the adjacent card while the original drawing returns',async()=>{
  const book=logbook({reduced:false,menu:false},vi.fn())
  const [left,right]=document.querySelectorAll('.exhibit')
  const drawing=right.querySelector('canvas')
  right.firstElementChild.getBoundingClientRect=()=>({left:570,top:430,width:320,height:250})
  get('plate').getBoundingClientRect=()=>({left:480,top:0,width:500,height:620})
  await right.onclick()
  expect(get('reader').classList.contains('from-right')).toBe(true)
  expect(get('folio').firstElementChild).toBe(drawing)
  await get('earlier').onclick()
  const closing=book.close()
  expect(!!left.querySelector('img')).toBe(true)
  expect(get('folio').lastElementChild===drawing).toBe(true)
  book.frame(100,true)
  await closing
  expect(document.activeElement).toBe(right)
  expect(right.querySelector('canvas')).toBe(drawing)
})
test('reduced motion keeps the grid in place and dissolves instead of borrowing a photo',async()=>{
  const mask=vi.fn()
  const book=logbook({menu:false,reduced:true},mask)
  const button=document.querySelector('.exhibit')
  const image=button.querySelector('img')
  await button.onclick()
  expect(button.querySelector('img')).toBe(image)
  expect(HTMLElement.prototype.animate).toHaveBeenCalledWith({opacity:[0,1]},expect.objectContaining({duration:160}))
  await book.close()
  expect(mask).not.toHaveBeenCalled()
  expect(get('folio').childElementCount).toBe(0)
})
test('closing during flight reverses the live animation and discards a queued page turn',async()=>{
  const state={menu:false,reduced:false}
  const book=logbook(state,vi.fn())
  const button=document.querySelector('.exhibit')
  const media=button.querySelector('img')
  const tracks=[]
  HTMLElement.prototype.animate=vi.fn(()=>{
    let resolve
    const finished=new Promise(done=>{resolve=done})
    const animation={finished,playbackRate:1,finish:vi.fn(resolve),cancel:vi.fn()}
    tracks.push(animation)
    return animation
  })
  const opened=button.onclick()
  const turn=get('later').onclick()
  const escape=()=>{
    const key=new KeyboardEvent('keydown',{key:'Escape',cancelable:true})
    get('reader').dispatchEvent(key)
    expect(key.defaultPrevented).toBe(true)
  }
  escape()
  const close=book.close()
  escape()
  expect(book.close()).toBe(close)
  expect(get('reader').open).toBe(true)
  expect(tracks[0].playbackRate).toBe(-1)
  book.refresh()
  await Promise.all([opened,close,turn])
  expect(tracks[0].cancel).toHaveBeenCalledOnce()
  expect(get('reading-title').textContent).toBe(notes[0].title)
  expect(button.querySelector('img')===media).toBe(true)
  expect(media.style.scale).toBe('')
  expect(get('reader').classList.contains('unfolding')).toBe(false)
  expect(state.menu).toBe(false)
})
test('leaving during an article change awaits it and restores the first focus once',async()=>{
  const book=logbook({menu:false,reduced:false},vi.fn())
  const card=document.querySelector('.exhibit')
  await card.onclick()
  get('later').click()
  await book.close()
  expect(get('reader').open).toBe(false)
  expect(document.activeElement).toBe(card)
})
test('six entries have original text and the reader wraps both directions',async()=>{
  const state={menu:false,reduced:false}
  const book=logbook(state,vi.fn())
  const buttons=document.querySelectorAll('.exhibit')
  expect(buttons).toHaveLength(6)
  book.frame(65,true)
  await buttons[0].onclick()
  expect(get('reader').open).toBe(true)
  await get('earlier').onclick()
  expect(get('reading-title').textContent).toBe('Return window')
  book.frame(180,true)
  expect(ctx.stroke).toHaveBeenCalled()
  const titles=new Set()
  for (const note of notes) {
    await get('later').onclick()
    titles.add(get('reading-title').textContent)
    expect(get('prose').textContent).toContain(note.paragraphs[1])
  }
  expect(titles.size).toBe(6)
  const advance=new KeyboardEvent('keydown',{key:'ArrowRight',cancelable:true})
  get('reader').dispatchEvent(advance)
  await Promise.resolve()
  await Promise.resolve()
  expect(advance.defaultPrevented).toBe(true)
  expect(get('reading-title').textContent).toBe(notes[0].title)
  await get('return').onclick()
  expect(document.activeElement).toBe(buttons[0])
  state.reduced=true
  book.refresh()
  book.frame(200,true)
  expect(state.menu).toBe(false)
})
test('the loader warms the orbit once, without animating it off screen or recompiling on entry',async()=>{
  const feature=expedition({menu:false,reduced:false},vi.fn(),{end:1600,stop:vi.fn()},()=>0)
  for(const id of ['receiver','notes','atlas'])get(id).getBoundingClientRect=()=>({top:1100,bottom:2000})
  await feature.warm()
  expect(gl.drawArrays).toHaveBeenCalledOnce()
  feature.frame(500,.016)
  expect(gl.drawArrays).toHaveBeenCalledOnce()
  get('atlas').getBoundingClientRect=()=>({top:300,bottom:1100})
  feature.refresh()
  feature.frame(530,.016)
  expect(gl.drawArrays).toHaveBeenCalledTimes(2)
  expect(gl.texImage2D).toHaveBeenCalledOnce()
})
test('section clock only paints instruments when visible',()=>{
  const state={menu:false,reduced:true}
  const feature=expedition(state,vi.fn(),{end:1600,stop:vi.fn()},()=>0)
  for(const id of ['receiver','notes','atlas'])get(id).getBoundingClientRect=()=>({top:1100,bottom:2000})
  feature.frame(110,.04)
  expect(ctx.stroke).not.toHaveBeenCalled()
  get('receiver').getBoundingClientRect=()=>({top:0,bottom:900})
  feature.refresh()
  feature.frame(250,.016)
  expect(state.radio.frequency).toBe(89.2)
  expect(ctx.stroke).toHaveBeenCalledTimes(78)
  feature.frame(520,.02)
  expect(ctx.stroke).toHaveBeenCalledTimes(78)
})
test('Index can prime both canvases behind its exit mask with input still locked',()=>{
  const state={menu:true,reduced:false}
  const feature=expedition(state,vi.fn(),{end:1600,stop:vi.fn()},()=>0)
  get('notes').getBoundingClientRect=()=>({top:1000,bottom:1200})
  get('receiver').getBoundingClientRect=()=>({top:1900,bottom:2700})
  get('atlas').getBoundingClientRect=()=>({top:0,bottom:800})
  feature.frame(150,.016)
  expect(gl.drawArrays).not.toHaveBeenCalled()
  feature.prepare()
  expect(gl.drawArrays).toHaveBeenCalledOnce()
  get('receiver').getBoundingClientRect=()=>({top:0,bottom:800})
  feature.prepare()
  expect(ctx.stroke).toHaveBeenCalledTimes(78)
  expect(state.menu).toBe(true)
})
