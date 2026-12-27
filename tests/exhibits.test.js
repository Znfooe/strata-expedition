import {readFileSync} from 'node:fs'
import {afterEach,beforeEach,expect,test,vi} from 'vitest'
import {exhibits,finale} from '../src/catalog.js'
import {gallery} from '../src/exhibits.js'
import {print} from '../src/prints.js'
import {createSculpture} from '../src/sculpture.js'
import {advanceReel} from '../src/reels.js'

const get=id=>document.getElementById(id)
const context={
  save:vi.fn(),restore:vi.fn(),clearRect:vi.fn(),translate:vi.fn(),scale:vi.fn(),rotate:vi.fn(),
  beginPath:vi.fn(),moveTo:vi.fn(),lineTo(){},arc:vi.fn(),stroke:vi.fn(),fill:vi.fn(),
  fillRect(){},createRadialGradient:vi.fn(()=>({addColorStop(){}}))
}
function hardware(){
  const fns=['createShader','attachShader','shaderSource','compileShader','deleteShader','createProgram',
    'useProgram','linkProgram','bindBuffer','bufferData','createBuffer','enableVertexAttribArray',
    'vertexAttribPointer','enable','blendFunc','clearColor','viewport','clear','uniform2f','uniform3f',
    'uniform4f','uniform1f','drawArrays']
  const gl=Object.fromEntries(fns.map(n=>[n,vi.fn()]))
  return Object.assign(gl,{getAttribLocation:()=>1,getUniformLocation:(_,n)=>n,getProgramParameter:()=>true,getShaderParameter:()=>true})
}
beforeEach(()=>{
  document.body.innerHTML=readFileSync('index.html','utf8').split('<body>')[1].split('</body>')[0]
  get('expedition').inert=false
  HTMLElement.prototype.animate=vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockImplementation(type=>type==='2d'?context:null)
})
afterEach(()=>{vi.restoreAllMocks();vi.clearAllMocks()})

test('the directory follows the thirteen stations and all 51 reading titles change independently',()=>{
  const state={reduced:false}
  const {rooms,frame}=gallery(state)
  expect(rooms.map(r=>r.id)).toEqual([...get('directory').children].map(b=>b.dataset.to))
  expect(rooms.map(r=>r.id)).toEqual('signals relief alloy deflection mail syzygy corridor culture manifest prism horizon shutter echoes'.split(' '))
  for(const count of document.querySelectorAll('[data-exhibit-count]'))expect(count.textContent).toBe('13')
  expect(get('exhibits').querySelectorAll('img,video')).toHaveLength(0)
  const seen=new Set()
  let t=0
  for(const room of rooms){
    const options=room.querySelectorAll('[role=group] button')
    expect(options.length).toBe(room.id==='echoes'?3:4)
    for(const option of options){
      option.click()
      expect(option.getAttribute('aria-pressed')).toBe('true')
      seen.add(room.querySelector('p').textContent)
      if(!room.matches('.print'))continue
      room.getBoundingClientRect=()=>({left:0,top:0,width:500,height:700})
      room.onpointermove({clientX:133,clientY:222})
      frame(t+=80,.016,room,.3,false)
      room.onpointerleave()
      state.reduced=true
      room.onpointermove({clientX:300,clientY:100})
      frame(t+1,.001,room,.38,false)
      frame(t+=80,.016,room,.5,true)
      state.reduced=false
    }
    if(!room.matches('.print'))frame(t,.016,room,.5,true)
  }
  expect(seen.size).toBe(51)
  expect(context.stroke).toHaveBeenCalled()
  expect(get('manifest').querySelector('.flaps').textContent).toContain('MISSING')
  expect(get('shutter').querySelector('.blades i').dataset.print).toBe('Align')
  expect(exhibits.flatMap(e=>e.items).length+finale.items.length).toBe(27)
})
test('echoes uses 63,360 shared vertices, skips strips in a burst, and accepts explicit controls',()=>{
  const gl=hardware()
  HTMLCanvasElement.prototype.getContext.mockReturnValue(gl)
  const state={reduced:false}
  const {frame}=gallery(state)
  const c=get('sculpture')
  c.setPointerCapture=vi.fn()
  let now=100
  const paint=()=>frame(now+=60,.05,get('echoes'),.54,false)
  paint()
  expect(gl.drawArrays).toHaveBeenCalledTimes(3)
  expect(gl.drawArrays.mock.calls[0][2]).toBe(63360)
  const e={button:0,isPrimary:true,pointerId:5,timeStamp:50,clientX:31,clientY:40}
  c.onpointerdown({...e,button:1})
  c.onpointerdown(e)
  c.onpointermove({...e,pointerId:7})
  c.onpointermove({...e,clientX:200,clientY:240,timeStamp:95})
  paint()
  expect(gl.drawArrays).toHaveBeenCalledTimes(5)
  c.onpointerup()
  paint()
  expect(gl.uniform4f.mock.calls.at(-1)[3]).toBeGreaterThan(1.85)
  get('burst').click()
  expect(get('burst').textContent).toBe('Reassemble')
  get('forms').lastElementChild.click()
  state.reduced=true
  paint()
  expect(gl.uniform4f.mock.calls.at(-1)[2]).toBe(2)
  const count=gl.drawArrays.mock.calls.length
  paint()
  expect(gl.drawArrays.mock.calls.length).toBe(count)
  get('burst').click()
  paint()
  c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))
  c.dispatchEvent(new Event('webglcontextrestored'))
  paint()
  expect(gl.createProgram).toHaveBeenCalledTimes(2)
})
test.each([
  ['alloy',['Quicksilver','Bismuth','Magma','Verdigris'],'uniform3f'],
  ['echoes',['Knot','Throat','Iris'],'uniform4f']
])('%s scrolls each stage through the shader before releasing navigation',(id,labels,uniform)=>{
  const gl=hardware()
  HTMLCanvasElement.prototype.getContext.mockReturnValue(gl)
  const state={reduced:false}
  const {frame}=gallery(state)
  const room=get(id)
  const buttons=room.querySelectorAll('.choices button')
  const selected=()=>room.querySelector('.choices [aria-pressed=true]').textContent
  const advance=(dir,tail=false)=>advanceReel(room,dir,600,tail)
  let now=0
  const paint=()=>{
    frame(now+=40,.04,room,.5)
    return gl[uniform].mock.calls.at(-1)[2]
  }
  expect(paint()).toBe(0)
  expect(advance(-1)).toBe(false)
  for(let i=1;i<labels.length;i++){
    const text=room.querySelector('.detail').textContent
    expect(advance(1)).toBe(true)
    expect(advance(1,true)).toBe(true)
    expect(room.dataset.stage).toBe(String(i+1))
    expect(selected()).toContain(labels[i])
    expect(room.querySelector('.detail').textContent).not.toBe(text)
    expect(room.querySelector('.reel-guide output').textContent).toBe('0'+(i+1)+' / 0'+labels.length)
    const halfway=Array.from({length:5},paint).at(-1)
    expect(halfway).toBeGreaterThan(i-1)
    expect(halfway).toBeLessThan(i)
    if(i===labels.length-1)expect(advance(1)).toBe(true)
    expect(Array.from({length:6},paint).at(-1)).toBe(i)
  }
  expect(advance(1,true)).toBe(true)
  expect(advance(1)).toBe(false)
  expect(advance(-1)).toBe(true)
  expect(selected()).toContain(labels.at(-2))
  state.reduced=true
  expect(paint()).toBe(labels.length-2)
  buttons[0].click()
  expect(paint()).toBe(0)
  buttons[1].click()
  expect(advance(1)).toBe(true)
  expect(paint()).toBe(2)
  expect(selected()).toContain(labels[2])
})

test('metallic light boxes receive the cursor and the exact timeline position',()=>{
  const gl=hardware()
  const c=document.createElement('canvas')
  c.getContext=()=>gl
  const draw=print(c,'alloy')
  draw(1,.5,.4,.8)
  expect(gl.uniform2f).toHaveBeenCalledWith('pointer',.4,.8)
  expect(gl.uniform3f.mock.calls[0][2]).toBe(.5)
  draw(1,3,0,0)
  expect(gl.uniform3f.mock.calls[1][2]).toBe(3)
  expect(gl.drawArrays).toHaveBeenCalledTimes(2)
})
test('the 2D fallback interpolates materials rather than indexing with a fraction',()=>{
  const colors=[]
  context.createRadialGradient.mockReturnValueOnce({
    addColorStop(pos,color){if(pos===.47)colors.push(color)}
  })
  print(document.createElement('canvas'),'alloy',true)(1,1.5,.4,.8)
  expect(colors).toEqual(['rgb(204,84,48)'])
})
test('the loader primes the two extra GL contexts and reuses both on first entry',()=>{
  const gl=hardware()
  HTMLCanvasElement.prototype.getContext.mockReturnValue(gl)
  const work=gallery({reduced:false})
  work.prime()
  expect(gl.createProgram).toHaveBeenCalledTimes(2)
  expect(gl.drawArrays).toHaveBeenCalledTimes(4)
  work.frame(2600,.02,get('alloy'),.2,true)
  work.frame(3200,.02,get('echoes'),.3,true)
  expect(gl.createProgram).toHaveBeenCalledTimes(2)
  expect(gl.drawArrays).toHaveBeenCalledTimes(8)
})
test('CPU fallback keeps projecting all three forms in a narrow viewport',()=>{
  const c=document.createElement('canvas')
  Object.defineProperties(c,{clientWidth:{value:326},clientHeight:{value:600}})
  const s=createSculpture(c)
  s.resize()
  for(const v of [0,.5,1,1.5,2])s.draw(1,v,.1,.3,v===2?1:0)
  expect(context.stroke).toHaveBeenCalledTimes(4*96)
})

test.each(['compile','link'])('a %s failure leaves both instruments operable on a fresh 2D canvas',reason=>{
  const gl=hardware()
  gl.getShaderParameter=()=>reason!=='compile'
  gl.getProgramParameter=()=>reason!=='link'
  gl.getProgramInfoLog=gl.getShaderInfoLog=()=>reason
  HTMLCanvasElement.prototype.getContext.mockImplementation(type=>type==='2d'?context:gl)
  const {frame}=gallery({reduced:false})
  for(const id of ['alloy','echoes']){
    const room=get(id)
    const first=room.querySelector('canvas')
    frame(100,.016,room,.5,true)
    expect(room.querySelector('canvas')).not.toBe(first)
    room.querySelector('.choices button:last-child').click()
    frame(170,.016,room,.5,false)
  }
  expect(get('sculpture').onpointerdown).toBeTypeOf('function')
  expect(context.createRadialGradient).toHaveBeenCalled()
  expect(context.stroke).toHaveBeenCalled()
})
