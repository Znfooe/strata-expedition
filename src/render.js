import world from './world.frag?raw'
import passage from './passage.glsl?raw'
import planets from './orbits.frag?raw'
import terrain from './terrain.glsl?raw'
import {volume} from './noise.js'
import { framing, compose } from './motion.js'

const fragment=world.replace('// @passage',passage)
const panorama=planets.slice(0,planets.indexOf('void main()'))+terrain

const vertex = `
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = position * vec2(.5,-.5) + .5;
    gl_Position = vec4(position,0.,1.);
  }`

function submit(gl,fragment) {
  const program = gl.createProgram()
  const stages=[]
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    stages.push(shader)
    gl.attachShader(program,shader)
  }
  gl.linkProgram(program)
  return {program,stages}
}

export function fullScreen(gl,fragment) {
  return activate(gl,submit(gl,fragment))
}

export async function warmScreen(gl,fragment) {
  const extension=gl.getExtension('KHR_parallel_shader_compile')
  const job=submit(gl,fragment)
  // Both compile and link status reads can block. Poll only completion
  // while the loader is painting, with the regular link check as fallback.
  const deadline=performance.now()+4000
  while(extension && !gl.getProgramParameter(job.program,extension.COMPLETION_STATUS_KHR)
      && !gl.isContextLost() && performance.now()<deadline) {
    await new Promise(resolve=>requestAnimationFrame(resolve))
  }
  return activate(gl,job)
}

function activate(gl,{program,stages}) {
  try {
    for(const shader of stages) {
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    }
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  } finally {
    for(const shader of stages) gl.deleteShader(shader)
  }
  const loc = name => gl.getUniformLocation(program,name)
  const pos = gl.getAttribLocation(program,'position')
  const triangle=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,triangle)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  loc.bindPass=()=>{
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER,triangle)
    gl.enableVertexAttribArray(pos)
    gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
  }
  loc.bindPass()
  return loc
}

// First pass: synthesise a panoramic texture on the GPU. Only the scene
// currently sampled by the lens is refreshed, not all three on every tick.
function landscapes(gl) {
  const loc=fullScreen(gl,panorama)
  const [body,clock,spin,tilt]=['uBody','uTime','uSpin','uTilt'].map(loc)
  gl.activeTexture(gl.TEXTURE2)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,volume())
  gl.uniform1i(loc('uNoise'),2)
  gl.activeTexture(gl.TEXTURE0)
  const w=gl.drawingBufferWidth>1500?1920:1440, h=w*9/16
  const frames=[0,1,2].map(()=>{
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,texture)
    for (const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) {
      gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE)
    }
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    const target=gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER,target)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('No colour attachment')
    return {texture,target,stamp:-1}
  })
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  function capture(i,time,m,reduced){
    const shot=frames[i]
    const now=reduced?0:time
    if(shot.stamp===now || (!reduced && !m.drag && !m.yaw && now-shot.stamp<.031))return
    shot.stamp=now
    loc.bindPass()
    gl.bindFramebuffer(gl.FRAMEBUFFER,shot.target)
    gl.viewport(0,0,w,h)
    gl.uniform1f(body,i)
    gl.uniform1f(clock,now)
    gl.uniform1f(spin,now*.067+m.yaw*.68)
    gl.uniform1f(tilt,m.y*.12)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  }
  return {frames,capture}
}

function pipeline(gl) {
  const {frames,capture}=landscapes(gl)
  const loc = fullScreen(gl,fragment)
  gl.uniform1i(loc('uA'),0)
  gl.uniform1i(loc('uB'),1)
  const aspect=loc('uAspect')
  const [frame,pointer,chapter,travel,yaw,clock,dispersion,motion,scan] =
    ['uFrame','uPointer','uChapter','uTravel','uYaw','uClock','uDispersion','uMotion','uScan'].map(loc)
  return (rect, first, t, m, time, reduced) => {
    if(reduced||t<.5)capture(first,time,m,reduced)
    if(reduced||t>=.5)capture(first+1,time,m,reduced)
    loc.bindPass()
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
    for (const unit of [0,1]) {
      gl.activeTexture(gl.TEXTURE0+unit)
      gl.bindTexture(gl.TEXTURE_2D,frames[first+unit].texture)
    }
    gl.uniform4fv(frame,rect)
    gl.uniform2f(pointer,m.x,m.y)
    gl.uniform1f(chapter,first)
    gl.uniform1f(travel,t)
    gl.uniform1f(yaw,m.yaw)
    gl.uniform1f(clock,time)
    gl.uniform1f(dispersion,m.dispersion)
    gl.uniform1f(motion,reduced ? 0 : 1)
    gl.uniform1f(scan,m.spectrum)
    gl.uniform1f(aspect,gl.drawingBufferWidth/gl.drawingBufferHeight)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
}

export function createView(canvas, plates) {
  let draw, rect, gl
  function init() {
    try {
      gl = canvas.getContext('webgl',{alpha:false,antialias:false,depth:false})
      if (gl) {
        sizeBuffer()
        draw = pipeline(gl)
      }
    } catch (error) {
      console.warn('Using static landscape:',error)
    }
    canvas.hidden = !draw
    resize()
  }

  function resize() {
    const {clientWidth:w,clientHeight:h} = canvas.parentElement
    rect = framing(w / Math.max(1,h))
    const [x,y,width,height] = rect
    for (const img of plates) {
      Object.assign(img.style,{ left:x*100+'%',top:y*100+'%',width:width*100+'%',height:height*100+'%' })
    }
    if (draw) sizeBuffer()
  }
  function sizeBuffer() {
    const {clientWidth:w,clientHeight:h} = canvas.parentElement
    if(!w||!h)return
    const scale = Math.min(devicePixelRatio,2,Math.sqrt(2100000 / (w*h)))
    canvas.width = Math.round(w*scale)
    canvas.height = Math.round(h*scale)
    gl.viewport(0,0,canvas.width,canvas.height)
  }

  function paint(position, m, time, reduced, exit=0) {
    const {first,t} = compose(position)
    if (draw) {
      // Zoom the camera inside uFrame. Changing the CSS transform of the
      // full-screen layer on unpin can stall the compositor on first use.
      let crop=rect
      if (!reduced && exit>0) {
        const [x,y,w,h]=rect
        const dz=.35*exit
        crop=[x+dz*(x-.72),y+dz*(y-.46),w*(1+dz),h*(1+dz)]
      }
      draw(crop,first,t,m,time,reduced)
    } else {
      plates.forEach((img,i) => {
        img.style.opacity = i === first ? '1' : i === first+1 ? String(t) : '0'
      })
    }
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    draw = null
    canvas.hidden = true
  })
  canvas.addEventListener('webglcontextrestored',init)
  init()
  return { resize, paint }
}
