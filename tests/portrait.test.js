import {expect,test} from 'vitest'
import {prism} from '../src/portrait.js'

function render(phase,k=0,t=1){
  const points=[],paints=[]
  const record=(x,y)=>points.push([x,y])
  const surface={
    translate(){},rotate(){},scale(){},beginPath(){},closePath(){},
    moveTo:record,lineTo:record,
    createLinearGradient:()=>({addColorStop(){}}),
    fill(){paints.push(this.fillStyle)},stroke(){}
  }
  prism(surface,{w:640,h:620,t,x:.5,y:.5,k,phase})
  return {points,paints}
}

test('one mesh from shards to portrait: stable cardinality, no replacement frame',()=>{
  const first=render(0),last=render(1)
  expect(first.paints.length).toBeGreaterThan(240)
  expect(last.points.length).toBe(first.paints.length*3)
  for(const phase of [0,.25,.5,.75,.99999,1]){
    const {points}=render(phase)
    expect(points.length).toBe(first.points.length)
    expect(points.flat().every(Number.isFinite)).toBe(true)
    if(phase>0)expect(points).not.toEqual(first.points)
    if(phase<1)expect(points).not.toEqual(last.points)
  }
  const near=render(.99999).points
  expect(near.every(([x,y],i)=>Math.hypot(last.points[i][0]-x,last.points[i][1]-y)<.01)).toBe(true)
  expect(last.points.every(([x,y])=>Math.abs(x)<320 && Math.abs(y)<310)).toBe(true)
})

test('each material preserves the same final silhouette and the resting face holds still',()=>{
  const final=render(1)
  for(let i=1;i<4;i++){
    const tint=render(1,i,500)
    expect(tint.points).toEqual(final.points)
    expect(tint.paints).not.toEqual(final.paints)
  }
  expect(render(.6).points).toEqual(render(.6).points)
})
