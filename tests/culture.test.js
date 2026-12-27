import {expect,test} from 'vitest'
import {culture} from '../src/culture.js'

// A microscope trace records radial layers and the origins of its cells.
// It uses the same 2D primitives as the host, without a browser paint loop.
function observe(options) {
  let hash=0,depth=0,arcs=0,fills=0,layers=0
  const origins=[]
  function record(...values) {
    for (const value of values) {
      if (!Number.isFinite(value)) throw Error('Non-finite projection')
      hash=(Math.imul(hash,31)+Math.round(value*1000))|0
    }
  }
  const c={
    save(){ depth++ },restore(){ depth-- },
    beginPath:record,moveTo:record,lineTo:record,closePath:record,clip:record,
    quadraticCurveTo:record,stroke:record,rotate:record,scale:record,
    fill(){ fills++ },
    arc(x,y,r){ if (r<0) throw Error('Negative radius'); arcs++;record(x,y,r) },
    translate(x,y){ record(x,y); if(depth===3) origins.push([x,y]) },
    createRadialGradient(...coords){ layers++;record(...coords);return {addColorStop(){}} }
  }
  culture(c,{w:640,h:640,...options})
  expect(depth).toBe(0)
  return {hash,arcs,fills,origins:origins.filter((_,i)=>i%2===0),cells:(layers-1)/2}
}

test('spore, linked pair, six petals with a nucleus, then twenty-three free swimmers',()=>{
  const portraits=[0,1,2,3].map(k=>observe({k}))
  expect(portraits.map(p=>p.cells)).toEqual([1,2,7,23])
  expect(portraits[0].arcs).toBeGreaterThan(900)
  expect(Math.max(...portraits.map(p=>p.fills))).toBeLessThan(360)
  expect(new Set(portraits.map(p=>p.hash)).size).toBe(4)
  expect(portraits[1].origins[0][0]).toBeCloseTo(-portraits[1].origins[1][0])
  expect(portraits[2].origins[6][0]).toBeCloseTo(0)
})

test('a fixed clock makes every subframe reversible regardless of the selected caption',()=>{
  const phases=[0,.101,.53,1.45,2,2.14,2.63,3]
  const forward=phases.map(phase=>observe({k:3,phase,t:0}).hash)
  const reverse=phases.toReversed().map(phase=>observe({k:0,phase,t:0}).hash)
  expect(reverse.reverse()).toEqual(forward)
  expect(observe({phase:-.2}).hash).toBe(forward[0])
  expect(observe({phase:3.2}).hash).toBe(forward.at(-1))
})

test('a phase boundary does not teleport existing nuclei',()=>{
  for(const stage of [1,2]) {
    const a=observe({phase:stage-.001,t:27}).origins
    const b=observe({phase:stage+.001,t:27}).origins
    expect(a.length).toBeGreaterThan(0)
    a.forEach(([x,y],i)=>{
      expect(Math.hypot(b[i][0]-x,b[i][1]-y)).toBeLessThan(.1)
    })
  }
})

test('lens magnification, vertical panning and the clock each affect a narrow view',()=>{
  const sample={w:285,h:492,phase:2.47}
  const views=[{}, {x:0}, {x:1}, {y:0}, {y:1}, {t:74}]
  const outcomes=views.map(params=>observe({...sample,...params}).hash)
  expect(new Set(outcomes).size).toBe(views.length)
})
