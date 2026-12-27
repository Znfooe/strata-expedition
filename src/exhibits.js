import {clamp,follow} from './motion.js'
import {print} from './prints.js'
import {exhibits,finale} from './catalog.js'
import {phenomena,mountPhenomena} from './phenomena.js'
import {createSculpture} from './sculpture.js'
import {selection} from './selection.js'
import {mountReel} from './reels.js'
import './exhibits.css'

const two=n=>String(n).padStart(2,'0')
const artwork={
  mail:'<div class="parcel"><span class="frank"></span><strong></strong><p></p><span class="pmark">18 OCT / ORBITAL POST</span></div>',
  manifest:'<div class="flaps" aria-hidden="true"></div>',
  shutter:'<div class="blades" aria-hidden="true"></div>',
  echoes:'<canvas id="sculpture" aria-label="Drag to spin. Hold to scatter the fibres."></canvas><button id="burst" aria-pressed="false">Disperse</button>'
}
function station(parent,info,no){
  const {id,name,items,code,tone}=info
  const section=document.createElement('section')
  section.id=id
  section.tabIndex=-1
  section.className='station print '+tone
  section.setAttribute('aria-labelledby',id+'-title')
  const options=items.map(([label],i)=>'<button><span>'+two(i+1)+'</span>'+label+'</button>').join('')
  const choices='<div class="choices" role="group" aria-label="'+name+'">'+options+'</div>'
  const staged=id==='alloy'||id==='echoes'
  section.innerHTML='<div class="imprint"><span>'+two(no)+' / '+code+'</span><h2 id="'+id+'-title">'+name+'</h2></div>'+
    (artwork[id]||'<canvas aria-hidden="true"></canvas>')+
    (staged?'<div class="reel-panel"><small class="reel-guide"></small>'+choices+'</div>':choices)+
    '<p class="detail" aria-live="polite"></p>'
  if(id==='echoes')section.querySelector('.choices').id='forms'
  parent.append(section)
  return section
}

// A different printing process for each of the three paper/type installations.
function kinetic(section,info){
  const {id,items}=info
  const sheet=section.querySelector('.parcel')
  if(sheet) return (i,reduced)=>{
    sheet.querySelector('strong').textContent=items[i][0]+','
    sheet.querySelector('p').textContent=items[i][1]
    sheet.querySelector('.frank').textContent=['A','N','U','H'][i]
    sheet.style.setProperty('--angle',String([-6,5,-3,3][i])+'deg')
    if(!reduced)sheet.animate({translate:['18% 15%','0 0'],rotate:['14deg','0deg']},{duration:390,easing:'ease-out'})
  }
  if(id==='manifest'){
    const board=section.querySelector('.flaps')
    const letters=Array.from({length:60},()=>{
      const el=document.createElement('span')
      board.append(el)
      return el
    })
    return (i,reduced)=>{
      const stamp=['03:17  EAST ','04:05  NORTH','07:18  WEST ','00:00  SOUTH'][i]
      const route=['ASCENT','ICE SEA','ECLIPSE','RETURN'][i]
      const status=['DELAYED','BOARDING','LAST CALL','MISSING'][i]
      const rows=[stamp,'FLIGHT   '+[401,702,919,100][i],items[i][0].toUpperCase(),route,status]
      const text=rows.map(row=>row.padEnd(12)).join('')
      letters.forEach((el,j)=>{
        el.textContent=text[j]
        if(!reduced)el.animate({transform:['rotateX(88deg)','rotateX(0)']},
          {duration:260,delay:(j%12)*17+Math.floor(j/12)*30,fill:'backwards',easing:'ease-out'})
      })
    }
  }
  if(id==='shutter'){
    const walls=section.querySelector('.blades')
    for(let j=0;j<28;j++){
      const blade=document.createElement('i')
      blade.style.setProperty('--j',String(j))
      walls.append(blade)
    }
    return i=>{for(const v of walls.children)v.dataset.print=items[i][0]}
  }
  return null
}

// A canvas that already obtained a GL context cannot switch to 2D, even
// if the driver then rejected its program. Retry on an unclaimed surface.
function boot(canvas,create,replace){
  try {
    return create(canvas,false)
  } catch {
    const next=canvas.cloneNode(false)
    canvas.replaceWith(next)
    replace(next)
    return create(next,true)
  }
}

// The finale has its own physical model. Tilt is spring-loaded, azimuth
// coasts after release, and the explosion has a latched keyboard equivalent.
function sculpture(root,canvas,state){
  const burst=root.querySelector('#burst')
  let spin=0,tilt=0,kick=0,speed=0,held=false,last,latched=false,renderer
  const resize=new ResizeObserver(()=>{renderer?.resize();dirty=true})
  let dirty=true
  resize.observe(canvas)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=null})
  canvas.addEventListener('webglcontextrestored',()=>{renderer=undefined;dirty=true})
  function scatter(){
    dirty=true
    burst.setAttribute('aria-pressed',String(latched))
    burst.textContent=latched?'Reassemble':'Disperse'
  }
  burst.onclick=()=>{latched=!latched;scatter()}
  canvas.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    held=true
    speed=0
    last=e
    canvas.setPointerCapture(e.pointerId)
    dirty=true
  }
  canvas.onpointermove=e=>{
    if(!held||last.pointerId!==e.pointerId)return
    const dx=(e.clientX-last.clientX)*.011
    spin+=dx
    speed=clamp(1000*dx/Math.max(12,e.timeStamp-last.timeStamp),-5,5)
    tilt=clamp(tilt+(e.clientY-last.clientY)*.007,-1.1,1.1)
    last=e
    dirty=true
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{held=false;dirty=true}
  return (time,dt,form,update)=>{
    if(renderer===undefined)renderer=boot(canvas,createSculpture,next=>{
      for(const event of ['onpointerdown','onpointermove','onpointerup','onpointercancel','onlostpointercapture']){
        next[event]=canvas[event]
      }
      resize.disconnect()
      canvas=next
      resize.observe(canvas)
      held=false
    })
    if(update)renderer?.resize()
    if(state.reduced&&!dirty&&!update)return
    if(!held&&!state.reduced){
      spin+=speed*dt
      speed=follow(speed,0,3.3,dt)
      tilt=follow(tilt,0,3,dt)
    }
    const expanded=Number(held||latched)
    kick=state.reduced?expanded:follow(kick,expanded,held?6:4.5,dt)
    renderer?.draw(time,form,spin,tilt,kick)
    dirty=false
  }
}

function instrument(section,info,state){
  const {items,id}=info
  const buttons=[...section.querySelectorAll('.choices button')]
  const detail=section.querySelector('.detail')
  const layout=kinetic(section,info)
  let canvas=section.querySelector('canvas')
  const echo=id==='echoes'?sculpture(section,canvas,state):null
  const vanes=section.querySelectorAll('.blades i')
  let x=0,y=0,dx=0,dy=0,index=0,dirty=true,draw,last=-100,clock=0
  function choose(n){
    reel?.choose(n)
    index=n
    dirty=true
    section.dataset.option=String(n)
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(n===i)))
    detail.textContent=items[n][1]
    layout?.(n,state.reduced)
  }
  const select=selection(section,state,choose)
  const reel=mountReel(section,select,buttons.length)
  buttons.forEach((b,i)=>{b.onclick=()=>select(i)})
  choose(0)
  section.onpointermove=e=>{
    if(state.reduced)return
    const r=section.getBoundingClientRect()
    dx=2*(e.clientX-r.left)/r.width-1
    dy=2*(e.clientY-r.top)/r.height-1
  }
  section.onpointerleave=()=>{dx=dy=0}
  if(canvas&&!echo){
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();draw=null})
    canvas.addEventListener('webglcontextrestored',()=>{draw=undefined;dirty=true})
    new ResizeObserver(()=>{dirty=true}).observe(canvas)
  }
  return (now,dt,progress,force)=>{
    if(!force && !dirty && (now-last<32 || (state.reduced&&!echo)))return
    const delta=clamp((now-last)*.001,0,.055)
    last=now
    const animate=!state.reduced
    if(animate)clock+=delta
    const t=animate?clock:0
    x=animate?follow(x,dx,7,delta):0
    y=animate?follow(y,dy,7,delta):0
    // Share a single eased position with the exit guard. A second filter
    // in the GPU or CPU renderer would still be moving after hand-off.
    const phase=reel?.frame(delta,state.reduced)??index
    if(echo)echo(t,Math.max(dt,delta),phase,dirty||force)
    else if(canvas){
      if(draw===undefined)draw=boot(canvas,(c,cpu)=>print(c,id,cpu),next=>{
        canvas=next
        new ResizeObserver(()=>{dirty=true}).observe(canvas)
      })
      draw?.(t,phase,x,y)
    }
    if(vanes.length){
      const wave=animate?1:0
      vanes.forEach((v,i)=>{
        const a=i/27
        const phase=a*(5+index*5)+t*1.4+progress*9
        const tilt=Math.cos(phase)*53+26*Math.exp(-25*(a-.5-x*.5)**2)
        v.style.transform='rotateY('+wave*tilt+'deg)'
      })
    }
    if(id==='mail')section.style.setProperty('--lean',x*9+'deg')
    dirty=false
  }
}

export function gallery(state){
  const parent=document.getElementById('exhibits')
  const menu=document.getElementById('directory')
  const observatory=mountPhenomena(parent,state)
  const rooms=[],players=new Map()
  const works=new Map([...exhibits,...phenomena,finale].map(work=>[work.id,work]))
  const order=['signals','relief','alloy','deflection','mail','syzygy','corridor',
    'culture','manifest','prism','horizon','shutter','echoes']
  const roster=order.map(id=>works.get(id))
  for(const el of document.querySelectorAll('[data-exhibit-count]'))el.textContent=String(roster.length)
  for(const [i,info] of roster.entries()){
    const n=i+1
    const {id,name,tone}=info
    let root=document.getElementById(id)
    if(!root) {
      root=station(parent,info,n)
      players.set(id,instrument(root,info,state))
    }
    root.dataset.tone=tone
    parent.append(root)
    rooms.push(root)
    const button=document.createElement('button')
    button.dataset.to=id
    button.innerHTML='<span>'+two(n)+'</span>'+name
    menu.append(button)
  }
  function frame(now,dt,room,progress,force){
    const id=room.id
    if(players.has(id))players.get(id)(now,dt,progress,force)
    else observatory(now,dt,id,progress)
  }
  function prime(){
    // Pay the two remaining driver setup costs once behind the loading
    // shutter. Do not keep a render loop running for hidden stations.
    for(const id of ['alloy','echoes'])players.get(id)(0,0,0,true)
  }
  return {rooms,frame,prime}
}
