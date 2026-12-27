import fragment from './orbits.frag?raw'
import { fullScreen,warmScreen } from './render.js'
import { fit } from './instruments.js'
import { clamp,follow } from './motion.js'
import { systems } from './archive.js'

export function volume() {
  let seed=71441
  const byte=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>24)
  const buf=new Uint8Array(256*256*4)
  for(let i=0;i<buf.length;i+=4){
    buf[i]=byte()
    buf[i+2]=byte()
    buf[i+3]=255
  }
  for(let y=0;y<256;y++) for(let x=0;x<256;x++) {
    buf[(y*256+x)*4+1]=buf[(((y+17)&255)*256+((x+37)&255))*4]
  }
  return buf
}

function globe(canvas,gl,loc) {
  const [size,time,spin,tilt,body,zoom]=['uSize','uTime','uSpin','uTilt','uBody','uZoom'].map(loc)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,volume())
  gl.uniform1i(loc('uNoise'),0)
  return (t,s,v,b,z)=>{
    fit(canvas,1024)
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.uniform2f(size,canvas.width,canvas.height)
    gl.uniform1f(time,t)
    gl.uniform1f(spin,s)
    gl.uniform1f(tilt,v)
    gl.uniform1f(body,b)
    gl.uniform1f(zoom,z)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
}

export function createAtlas(section,state) {
  const find=s=>section.querySelector(s)
  // Project three orbital reference tracks behind the shaded body.
  const grid=document.createElement('i')
  const ticks=[]
  for (let i=0;i<540;i++) {
    const t=i*.035
    const x=69+(25+Math.floor(i/180)*6)*Math.cos(t)
    const y=50+32*Math.sin(t)-.53*(x-69)
    if(x>43 && x<99 && y>12 && y<87) {
      ticks.push(x.toFixed(2)+'vw '+y.toFixed(2)+'vh 0 '+(i%30===0?'1px #c4d0e1':'0 #8098b6'))
    }
  }
  grid.style.boxShadow=ticks.join(',')
  find('#starfield').append(grid)
  const orbit=find('#orbit'), fallback=find('.orb-alt'), canvas=find('canvas')
  const record=find('#record')
  let clock=0, spin=0, tilt=0, index=0, velocity=0, pointer, render
  let dirty=true, last=-100, zoom=1, target=1, switching=false
  const context=()=>canvas.getContext('webgl',{alpha:false,antialias:false,depth:false})
  function install(renderer){
    render=renderer
    canvas.hidden=!render
    fallback.hidden=!!render
    dirty=true
  }
  function restore(){
    try {
      const gl=context()
      install(gl && globe(canvas,gl,fullScreen(gl,fragment)))
    } catch { install(null) }
  }
  async function warm(){
    try {
      const gl=context()
      if(!gl) return install(null)
      const locate=await warmScreen(gl,fragment)
      install(globe(canvas,gl,locate))
      // Some drivers defer optimization until the first actual draw.
      // Pay it under the loader, then sleep until the atlas is in view.
      draw(1)
    } catch { install(null) }
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    canvas.hidden=true
    fallback.hidden=false
    render=null
  })
  canvas.addEventListener('webglcontextrestored',restore)
  const buttons=systems.map(({name},i)=>{
    const b=document.createElement('button')
    b.textContent=name
    b.onclick=()=>select(i)
    find('.bodies').append(b)
    return b
  })
  function label(i) {
    index=i
    const data=systems[i]
    orbit.dataset.body=String(i)
    record.querySelector('h3').textContent=data.name
    record.querySelector('p').textContent=data.copy
    record.querySelector('dl').innerHTML='<div><dt>Class</dt><dd>'+data.kind+'</dd></div><div><dt>'+data.unit+'</dt><dd>'+data.measure+'</dd></div>'
    buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)))
    spin=tilt=velocity=0
    dirty=true
  }
  async function select(i) {
    if (switching || i===index) return
    switching=true
    // Fade down the shader and the associated catalogue text together.
    const layers=[record,orbit]
    const fade=opacity=>Promise.all(layers.map(el=>el.animate({opacity},{duration:170,easing:'ease-out',fill:'forwards'}).finished))
    const first=await fade([1,0])
    label(i)
    draw(1)
    first.forEach(anim=>anim?.cancel())
    const last=await fade([0,1])
    last.forEach(anim=>anim?.cancel())
    switching=false
  }
  function magnify(step) {
    target=clamp(Math.round((target+step)*10)/10,.6,1.4)
    find('#zoom').textContent=target.toFixed(1)+'×'
    find('#in').disabled=target===1.4
    find('#out').disabled=target===.6
    dirty=true
  }
  find('#in').onclick=()=>magnify(.2)
  find('#out').onclick=()=>magnify(-.2)
  orbit.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return
    orbit.setPointerCapture(e.pointerId)
    pointer=e
    velocity=0
  }
  orbit.onpointermove=e=>{
    if (!pointer || e.pointerId!==pointer.pointerId) return
    const dx=(e.clientX-pointer.clientX)*.009
    spin+=dx
    tilt=clamp(tilt+(e.clientY-pointer.clientY)*.006,-.5,.5)
    velocity=clamp(1000*dx/Math.max(10,e.timeStamp-pointer.timeStamp),-4,4)
    pointer=e
    dirty=true
  }
  orbit.onlostpointercapture=orbit.onpointercancel=orbit.onpointerup=e=>{
    if(pointer && pointer.pointerId===e.pointerId) {
      if(e.timeStamp-pointer.timeStamp>90) velocity=0
      pointer=null
    }
  }
  orbit.onkeydown=e=>{
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key)) return
    e.preventDefault()
    e.stopPropagation()
    if(e.key==='ArrowLeft'||e.key==='ArrowRight') spin+=e.key==='ArrowLeft'?-.2:.2
    else if(e.key==='ArrowUp'||e.key==='ArrowDown') tilt=clamp(tilt+(e.key==='ArrowUp'?-.1:.1),-.5,.5)
    else magnify(e.key==='-'?-.2:.2)
    dirty=true
  }
  function draw(progress) {
    if(render===undefined) restore()
    if(render) render(clock,spin+clock*.05,tilt,index,zoom*progress)
    else fallback.style.transform='rotate('+(spin*25)+'deg) scale('+zoom*progress+')'
  }
  label(0)
  new ResizeObserver(()=>{dirty=true}).observe(orbit)
  function frame(now,dt,reveal){
    if (!pointer && !state.reduced) {
      clock+=dt
      spin+=velocity*dt
      velocity=follow(velocity,0,3.6,dt)
    } else if(state.reduced) velocity=0
    zoom=state.reduced?target:follow(zoom,target,13,dt)
    if (dirty || zoom!==target || (!state.reduced && now-last>38)) {
      draw(state.reduced?1:.72+.28*reveal)
      last=now
      dirty=false
    }
  }
  frame.warm=warm
  return frame
}
