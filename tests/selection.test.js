import {afterEach,expect,test,vi} from 'vitest'
import {selection} from '../src/selection.js'

const nativeAnimate=HTMLElement.prototype.animate
afterEach(()=>{
  HTMLElement.prototype.animate=nativeAnimate
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

function fixture(id) {
  const section=document.createElement('section')
  section.id=id
  section.style.backgroundColor='#121315'
  const shutter='<div class="blades"><i data-print="first"></i><i data-print="first"></i></div>'
  const caption=['culture','relief'].includes(id)?'ph-reading':'detail'
  section.innerHTML=(id==='shutter'?shutter:'<canvas></canvas>')+
    '<button aria-pressed="true">First</button><button>Next</button>'+
    '<p aria-live="polite" class="'+caption+'">First</p>'
  document.body.append(section)
  const source=section.querySelector('canvas')
  if (source) Object.defineProperty(source,'clientWidth',{value:360,configurable:true})
  const buttons=section.querySelectorAll('button')
  const text=section.querySelector('p')
  const calls=[]
  HTMLElement.prototype.animate=function(frames,timing) {
    let finish,reject
    const finished=new Promise((resolve,fail)=>{finish=resolve;reject=fail})
    const cancel=vi.fn(()=>reject(new Error('Interrupted')))
    calls.push({element:this,frames,timing,finish,cancel})
    return {finished,cancel}
  }
  const drawImage=vi.fn()
  const context=vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue({drawImage})
  const state={reduced:false}
  const apply=vi.fn(i=>{
    buttons.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)))
    text.textContent=buttons[i].textContent
    section.querySelector('.blades')?.querySelectorAll('i').forEach(leaf=>leaf.dataset.print=text.textContent)
  })
  const activate=selection(section,state,apply)
  buttons.forEach((button,i)=>button.onclick=()=>activate(i))
  return {section,source,buttons,text,calls,drawImage,context,apply,state,activate}
}

const settle=()=>new Promise(resolve=>queueMicrotask(()=>queueMicrotask(resolve)))

test.each(['signals','relief','deflection','syzygy','corridor','culture','prism','drift','horizon','chart','moire'])(
  '%s: the old 2D frame is inert while the new selection is immediately live',async id=>{
    const {section,source,buttons,calls,drawImage,apply,text}=fixture(id)
    buttons[1].focus()
    buttons[1].click()
    expect(document.activeElement).toBe(buttons[1])
    expect(buttons[1].getAttribute('aria-pressed')).toBe('true')
    expect(text.textContent).toBe('Next')
    expect(text.getAttribute('aria-live')).toBe('polite')
    expect(drawImage).toHaveBeenCalledWith(source,0,0)
    expect(drawImage.mock.invocationCallOrder[0]).toBeLessThan(apply.mock.invocationCallOrder[0])
    const layer=source.nextElementSibling
    expect(layer.inert).toBe(true)
    expect(layer.getAttribute('aria-hidden')).toBe('true')
    expect(layer.style.pointerEvents).toBe('none')
    expect(calls[0].element).toBe(layer)
    const {clipPath}=calls[0].frames
    expect(clipPath.length).toBe(5)
    expect(clipPath[0]).not.toBe(clipPath.at(-1))
    expect(clipPath.join()).not.toMatch(/NaN|undefined/)
    expect(calls[1].frames.translate.at(-1)).toBe('0 0')
    for (const call of calls) {
      expect(call.timing.delay+call.timing.duration).toBeLessThanOrEqual(400)
      call.finish()
    }
    await settle()
    expect(layer.isConnected).toBe(false)
    expect(section.querySelectorAll('canvas')).toHaveLength(1)
    buttons[0].click()
    expect(text.textContent).toBe('First')
    expect(calls[0].cancel).not.toHaveBeenCalled()
    calls.forEach(call=>call.finish())
    await settle()
  })

test('rapid reversals cannot let a cancelled transition dispose of the new overlay',async()=>{
  const {activate,calls,apply,section,source}=fixture('deflection')
  activate(1)
  activate(1)
  expect(apply).toHaveBeenCalledTimes(1)
  const first=source.nextElementSibling
  activate(0)
  const latest=source.nextElementSibling
  expect(first.isConnected).toBe(false)
  expect(calls[0].cancel).toHaveBeenCalledOnce()
  expect(calls[1].cancel).toHaveBeenCalledOnce()
  expect(calls[0].frames.clipPath[2]).not.toBe(calls[2].frames.clipPath[2])
  await settle()
  expect(latest.isConnected).toBe(true)
  expect(section.querySelectorAll('canvas')).toHaveLength(2)
  calls.slice(2).forEach(call=>call.finish())
  await settle()
  expect(latest.isConnected).toBe(false)
})

test.each(['alloy','echoes','mail','manifest'])('%s: no snapshot or interference with native choreography',id=>{
  const {context,activate,calls,text}=fixture(id)
  activate(1)
  expect(context).not.toHaveBeenCalled()
  expect(calls.map(c=>c.element)).toEqual(id==='mail'?[]:[text])
  calls.forEach(call=>call.finish())
})

test('shutter holds the old lettering during a directional stagger without mutating live transforms',async()=>{
  const {section,calls,activate}=fixture('shutter')
  activate(1)
  const [current,previous]=section.querySelectorAll('.blades')
  expect(previous.firstChild.dataset.print).toBe('first')
  expect(current.firstChild.dataset.print).toBe('Next')
  expect(calls[0].timing.delay).toBeLessThan(calls[1].timing.delay)
  expect(calls[0].frames.transform).toBeUndefined()
  activate(0)
  expect(calls[3].timing.delay).toBeGreaterThan(calls[4].timing.delay)
  calls.forEach(c=>c.finish())
  await settle()
  expect(section.querySelectorAll('.blades')).toHaveLength(1)
})

test('reduced motion interrupts an active mask and fades only the live caption',()=>{
  const {section,state,activate,drawImage,calls}=fixture('horizon')
  activate(1)
  state.reduced=true
  activate(0)
  expect(section.querySelectorAll('canvas')).toHaveLength(1)
  expect(drawImage).toHaveBeenCalledOnce()
  expect(calls[2].frames).toEqual({opacity:[.68,1]})
  expect(calls[2].timing.duration).toBe(150)
  calls[2].finish()
})

test('missing animation, lost backing stores and hidden canvases still commit selection',()=>{
  const {activate,source,apply,context,drawImage,calls}=fixture('relief')
  drawImage.mockImplementationOnce(()=>{throw Error('Unavailable')})
  activate(1)
  context.mockReturnValueOnce(null)
  activate(0)
  Object.defineProperty(source,'clientWidth',{value:0})
  activate(1)
  HTMLElement.prototype.animate=undefined
  activate(0)
  expect(drawImage).toHaveBeenCalledOnce()
  expect(apply.mock.calls).toEqual([[1],[0],[1],[0]])
  expect(calls).toHaveLength(3)
})
