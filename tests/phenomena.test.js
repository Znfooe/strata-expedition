import {afterEach,expect,test,vi} from 'vitest'
import {mountPhenomena,phenomena} from '../src/phenomena.js'

// Record the draw commands, not snapshots of a particular font rasterizer.
// Reject non-finite geometry at the boundary with the canvas API.
function trace() {
  let hash=0, frames=0, depth=0
  const record=(...args)=>{
    for(const value of args) {
      if (typeof value !== 'number') continue
      if (!Number.isFinite(value)) throw Error('Non-finite vertex')
      hash=(Math.imul(hash,31)+Math.round(value*100))|0
    }
  }
  const gradient=()=>({addColorStop:record})
  return {
    save(){ depth++ }, restore(){ depth-- },
    clearRect(){ frames++; hash=0 },
    measureText:()=>({width:222}),
    createLinearGradient:gradient,createRadialGradient:gradient,
    scale:record,translate:record,rotate:record,moveTo:record,lineTo:record,
    fill:record,stroke:record,beginPath:record,arc:record,ellipse:record,
    clip:record,rect:record,closePath:record,quadraticCurveTo:record,
    fillRect:record,drawImage:record,fillText:record,strokeText:record,
    get hash(){ return hash },get count(){ return frames },get depth(){ return depth }
  }
}

function setup(reduced=false) {
  const state={reduced}
  const parent=document.createElement('main')
  const contexts=new Map()
  const get=vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockImplementation(function(){
    if (!contexts.has(this)) contexts.set(this,trace())
    return contexts.get(this)
  })
  const render=mountPhenomena(parent,state)
  const panels=[...parent.children]
  for (const section of panels) {
    const canvas=section.querySelector('canvas')
    Object.defineProperties(canvas,{
      clientWidth:{value:360,configurable:true},clientHeight:{value:378}
    })
    canvas.getBoundingClientRect=()=>({left:10,top:5,width:360,height:378})
  }
  return {render,panels,state,contexts,get}
}
afterEach(()=>vi.restoreAllMocks())
test('the gradient-heavy clock and crystal mesh request CPU-friendly surfaces',()=>{
  const {render,get}=setup()
  for(const id of ['syzygy','prism']){
    render(0,.016,id,.5)
    expect(get).toHaveBeenLastCalledWith('2d',{willReadFrequently:true})
  }
})

test('the microscope batches the 580 drifting grains instead of compositing each separately',()=>{
  const {render,get,contexts,panels}=setup()
  render(0,.016,'culture',.5)
  const ctx=contexts.get(panels[3].querySelector('canvas'))
  const fills=vi.spyOn(ctx,'fill')
  const arcs=vi.spyOn(ctx,'arc')
  render(100,.016,'culture',.5)
  expect(arcs.mock.calls.length).toBeGreaterThan(900)
  expect(fills.mock.calls.length).toBeLessThan(360)
  expect(get).toHaveBeenCalledWith('2d',{willReadFrequently:true})
})

test('six addressable plates; each selection updates its own reading and geometry',()=>{
  const {render,panels,contexts}=setup()
  expect(panels.map(p=>p.id)).toEqual(phenomena.map(p=>p.id))
  expect(panels).toHaveLength(6)
  render(2000,.016,'outside',.5)
  expect(contexts.size).toBe(0)
  const titles=new Set(),texts=new Set()
  for (const [index,panel] of panels.entries()) {
    const canvas=panel.querySelector('canvas'),buttons=panel.querySelectorAll('button')
    expect(panel.tabIndex).toBe(-1)
    expect(panel.classList.contains('station')).toBe(true)
    expect(panel.querySelector('h2').textContent).toBe(phenomena[index].name)
    expect(buttons).toHaveLength(4)
    expect(contexts.has(canvas)).toBe(false)
    const signatures=new Set()
    for (const [i,button] of buttons.entries()) {
      button.click()
      expect(panel.querySelectorAll('[aria-pressed=true]')).toHaveLength(1)
      expect(button.getAttribute('aria-pressed')).toBe('true')
      titles.add(panel.querySelector('h3').textContent)
      texts.add(panel.querySelector('p').textContent)
      render(2000,.016,panel.id,.5)
      const ctx=contexts.get(canvas)
      expect(ctx.count).toBe(i+1)
      expect(ctx.depth).toBe(0)
      signatures.add(ctx.hash)
    }
    expect(signatures.size).toBe(4)
  }
  expect(titles.size).toBe(24)
  expect(texts.size).toBe(24)
})

test('probe clamps mouse, touch and keyboard input; reduced motion holds static frames',()=>{
  const {render,panels,contexts,state}=setup(true)
  const panel=panels[5],canvas=panel.querySelector('canvas')
  const frame=()=>render(5300,.02,panel.id,.8)
  frame()
  const ctx=contexts.get(canvas),first=ctx.hash
  frame()
  expect(ctx.count).toBe(1)
  canvas.dispatchEvent(new PointerEvent('pointerdown',{clientX:455,clientY:380}))
  expect(canvas.getAttribute('aria-valuenow')).toBe('100')
  frame()
  expect(ctx.hash).not.toBe(first)
  canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:-50,clientY:6}))
  expect(canvas.getAttribute('aria-valuenow')).toBe('0')
  const key=key=>canvas.dispatchEvent(new KeyboardEvent('keydown',{key,cancelable:true}))
  expect(key('Tab')).toBe(true)
  expect(key('ArrowRight')).toBe(false)
  expect(canvas.getAttribute('aria-valuenow')).toBe('5')
  key('Home')
  expect(canvas.getAttribute('aria-valuenow')).toBe('0')
  key('End')
  expect(canvas.getAttribute('aria-valuenow')).toBe('100')
  frame()
  Object.defineProperty(canvas,'clientWidth',{value:510})
  frame()
  expect(canvas.width).toBe(Math.round(510*devicePixelRatio))
  state.reduced=false
  frame()
  expect(ctx.count).toBe(5)
})

test('hidden and unsupported canvases leave the reading available',()=>{
  const {render,panels,get}=setup()
  const p=panels[0]
  Object.defineProperty(p.querySelector('canvas'),'clientWidth',{value:0})
  render(0,0,p.id,0)
  expect(get).not.toHaveBeenCalled()
  get.mockReturnValue(null)
  const ink=panels[1]
  ink.querySelectorAll('button')[2].click()
  render(500,.1,ink.id,.5)
  expect(ink.querySelector('h3').textContent).toBe('One line, twice')
})

test('a moving lens reuses the type plate; animated probes settle and reset on a new reading',()=>{
  const {render,panels,contexts}=setup()
  const canvas=panels[1].querySelector('canvas')
  render(500,.02,'deflection',.5)
  const first=contexts.get(canvas).hash
  const sheet=[...contexts.keys()].find(c=>c!==canvas)
  expect(sheet).toBeDefined()
  const type=vi.spyOn(contexts.get(sheet),'fillText')
  canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:50,clientY:100}))
  render(550,.02,'deflection',.5)
  expect(contexts.get(canvas).hash).not.toBe(first)
  expect(type).not.toHaveBeenCalled()
  panels[1].querySelector('button:last-child').click()
  render(650,.05,'deflection',.5)
  expect(type).toHaveBeenCalledOnce()
  expect(canvas.getAttribute('aria-valuenow')).toBe('50')
})
