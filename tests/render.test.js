import { expect, test, vi } from 'vitest'
import { createView, warmScreen } from '../src/render.js'
import { Motion } from '../src/motion.js'

function fixture() {
  const canvas = document.createElement('canvas')
  const root = document.createElement('div')
  root.append(canvas)
  Object.defineProperties(root,{ clientWidth:{value:2000}, clientHeight:{value:1250} })
  const plates = [0,1,2].map(() => ({ naturalWidth:1672, style:{} }))
  const gl = {
    createFramebuffer:vi.fn(()=>({})),bindFramebuffer:vi.fn(),framebufferTexture2D:vi.fn(),
    FRAMEBUFFER_COMPLETE:1,checkFramebufferStatus:vi.fn(()=>1),
    drawingBufferWidth:1800,drawingBufferHeight:1000,
    getProgramParameter:vi.fn(()=>true), getShaderParameter:vi.fn(()=>true),
    getUniformLocation:(_,name)=>name, createShader:vi.fn(), shaderSource:vi.fn(), compileShader:vi.fn(),
    createProgram:vi.fn(), linkProgram:vi.fn(), attachShader:vi.fn(), deleteShader:vi.fn(),
    getAttribLocation:()=>0, useProgram:vi.fn(),createBuffer:vi.fn(), bindBuffer:vi.fn(),
    bufferData:vi.fn(), enableVertexAttribArray:vi.fn(), vertexAttribPointer:vi.fn(),
    createTexture:vi.fn(), bindTexture:vi.fn(), texParameteri:vi.fn(), texImage2D:vi.fn(),
    uniform1i:vi.fn(), uniform1f:vi.fn(), uniform4fv:vi.fn(), uniform2f:vi.fn(),
    activeTexture:vi.fn(), drawArrays:vi.fn(), viewport:vi.fn(),
    getShaderInfoLog:()=> 'bad shader', getProgramInfoLog:()=> 'link failure'
  }
  canvas.getContext = () => gl
  return {canvas,plates,gl}
}

test('parallel compilation yields without a blocking status read; slow or absent extensions can fall back', async()=>{
  const {gl}=fixture()
  gl.getExtension=vi.fn(()=>({COMPLETION_STATUS_KHR:42}))
  gl.getProgramParameter.mockReturnValueOnce(false)
  gl.isContextLost=()=>false
  const ready=warmScreen(gl,'fragment')
  expect(gl.linkProgram).toHaveBeenCalledOnce()
  expect(gl.getShaderParameter).not.toHaveBeenCalled()
  expect(typeof await ready).toBe('function')
  expect(gl.useProgram).toHaveBeenCalledOnce()
  gl.getExtension.mockReturnValue(null)
  expect(typeof await warmScreen(gl,'fragment')).toBe('function')
  expect(gl.useProgram).toHaveBeenCalledTimes(2)
})

test('the landscape pass uses only procedural noise and three empty GPU render targets, never image uploads', () => {
  const {canvas,plates,gl} = fixture()
  const view = createView(canvas,plates)
  expect(gl.texImage2D.mock.calls.map(args=>args.at(-1))).toEqual([expect.any(Uint8Array),null,null,null])
  expect(canvas.width*canvas.height).toBeLessThanOrEqual(2500000)
  const m = new Motion()
  Object.assign(m,{x:.7,y:-.38,dispersion:.86,yaw:.4})
  view.paint(1.25,m,8,false)
  expect(gl.uniform2f).toHaveBeenCalledWith('uPointer',.7,-.38)
  expect(gl.uniform1f).toHaveBeenCalledWith('uDispersion',.86)
  expect(gl.uniform1f).toHaveBeenCalledWith('uTravel',.25)
  expect(gl.uniform1f).toHaveBeenCalledWith('uChapter',1)
  expect(gl.uniform1f).toHaveBeenCalledWith('uYaw',.4)
  expect(gl.drawArrays).toHaveBeenCalledTimes(2)
  expect(gl.uniform1f).toHaveBeenCalledWith('uBody',1)
  view.paint(0,m,10,true)
  expect(gl.uniform1f).toHaveBeenCalledWith('uMotion',0)
  expect(gl.texImage2D).toHaveBeenCalledTimes(4)
})

test('the final push is a reversible WebGL crop, not a scaled compositor surface',()=>{
  const {canvas,plates,gl}=fixture()
  const view=createView(canvas,plates)
  const motion=new Motion()
  function crop(exit,reduced=false) {
    view.paint(2,motion,10,reduced,exit)
    return gl.uniform4fv.mock.calls.at(-1)[1]
  }
  const original=crop(0)
  const [x,y,w,h]=crop(.5)
  expect(w/original[2]).toBeCloseTo(1.175)
  expect(h/original[3]).toBeCloseTo(1.175)
  expect((.72-x)/w).toBeCloseTo((.72-original[0])/original[2])
  expect((.46-y)/h).toBeCloseTo((.46-original[1])/original[3])
  expect(crop(1,true)).toEqual(original)
  expect(crop(0)).toEqual(original)
})

test('lost context uses blended still plates, restoration creates fresh textures', () => {
  const {canvas,plates,gl} = fixture()
  const view = createView(canvas,plates)
  const ev = new Event('webglcontextlost',{cancelable:true})
  canvas.dispatchEvent(ev)
  expect(ev.defaultPrevented).toBe(true)
  view.paint(1.4,new Motion(),4,false)
  expect(canvas.hidden).toBe(true)
  expect(plates.map(img => Number(img.style.opacity)).slice(0,2)).toEqual([0,1])
  expect(Number(plates[2].style.opacity)).toBeCloseTo(.4)
  canvas.dispatchEvent(new Event('webglcontextrestored'))
  expect(canvas.hidden).toBe(false)
  expect(gl.texImage2D).toHaveBeenCalledTimes(8)
})

test.each(['unsupported','compile','link','incomplete target'])('fallback: %s', reason => {
  const {canvas,plates,gl} = fixture()
  if (reason==='unsupported') canvas.getContext = () => null
  if (reason==='compile') gl.getShaderParameter.mockReturnValue(false)
  if (reason==='link') gl.getProgramParameter.mockReturnValue(false)
  if (reason==='incomplete target') gl.checkFramebufferStatus.mockReturnValue(0)
  const warn = vi.spyOn(console,'warn').mockImplementation(()=>{})
  createView(canvas,plates).paint(2,new Motion(),0,false)
  expect(canvas.hidden).toBe(true)
  expect(plates[2].style.opacity).toBe('1')
  expect(gl.drawArrays).not.toHaveBeenCalled()
  warn.mockRestore()
})
