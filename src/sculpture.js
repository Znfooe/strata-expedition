const { sin, cos, PI, sqrt, max, min } = Math
const tau = PI * 2

// A shared fibre address (strand, distance along it) gives every particle
// three homes. No nearest-neighbour matching or regeneration on a drag.
function fibres(count, steps) {
  const data = new Float32Array(count * steps * 13)
  let seed = 28193, offset = 0
  const random = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296)
  for (let i = 0; i < count; i++) {
    const v = i / count, a = v * tau
    const shell = i % 4 === 0 ? .44 + .74 * random() : .94 + .12 * random()
    const phase = random() * tau
    const power = .34 + random() ** 2 * .93 + (i % 17 === 0 ? .9 : 0)
    for (let j = 0; j < steps; j++) {
      const u = j / (steps - 1), t = tau * u

      // Three-lobed braided knot. Its fluted cross-section twists twice
      // independently of the centreline's three excursions through depth.
      const knot = t + .18*sin(3*a)
      const turn = knot * 2 - .41
      const twist = a + 2*knot + .46 * sin(3*knot + a*2)
      const strand = (.194 + .061 * cos(3*knot + 2*a)) * shell
      const radius = .61 + .285 * cos(3*knot) + strand * cos(twist)
      data[offset++] = 1.14 * radius * cos(turn)
      data[offset++] = radius * sin(turn)
      data[offset++] = .455 * sin(3*knot) + strand * sin(twist)

      // A trumpet with two scalloped, counter-rotating lips. Each line
      // starts at one mouth and threads through the throat to the other.
      const h = cos(t*.5)
      const angle = a + h*2.7 + .61*sin(PI*h) + .1*sin(5*a + t)
      const width = (.165 + .94*h*h + .074*sin(a*6 + t)) * (.67 + .33*shell)
      const depth = width * sin(angle)
      data[offset++] = width * cos(angle) + .18*sin(h*2)
      data[offset++] = h*(.68 + .078*cos(a*4 + h)) + .14*depth
      data[offset++] = depth - .34*h

      // An equatorial vortex with folded waves converging on a dark iris.
      // Broad sails and hairline tracers share this same spiral.
      const arm = a + 1.72*t + .27*sin(a*3 + t)
      const fold = .125*sin(5*a - 1.5*t) + .041*sin(11*a + t)
      const r = (.164 + .95*u + fold * sqrt(u)) * (.71 + .29*shell)
      const z = .34*cos(PI*u) + .27*sin(3*t + 2*a) + .14*cos(a*6)
      data[offset++] = 1.19*r*cos(arm)
      data[offset++] = .71*r*sin(arm) + .46*z + .09
      data[offset++] = z - .44*r*sin(arm)

      data[offset++] = u
      data[offset++] = a + phase*.01
      data[offset++] = random()
      data[offset++] = power
    }
  }
  return data
}

const vertex = `
attribute vec3 knot, throat, iris;
attribute vec4 meta;
uniform vec4 motion;
uniform vec3 frame, view;
uniform mediump float dots;
varying mediump vec3 hue;

mat2 rotate(float t) {
  float c=cos(t), s=sin(t);
  return mat2(c,s,-s,c);
}
void main() {
  float t=motion.x, f=motion.y, spread=frame.z;
  float u=meta.x*6.2831853, a=meta.y, rnd=meta.z;
  vec3 weights=vec3(max(0.,1.-f),1.-abs(f-1.),max(0.,f-1.));
  vec3 p=knot*weights.x + throat*weights.y + iris*weights.z;
  float transition=4.*fract(f)*(1.-fract(f));
  float ripple=sin(t*.74 + u*3. + a*2.);
  p.xy=rotate(.055*ripple + transition*.58*sin(a+t*.2))*p.xy;
  p *= 1.+.035*sin(4.*u-t*.71+a) + .14*transition;
  p.z += .063*cos(3.*a+t*.72+u) + transition*.22*ripple;
  p.xz=rotate(motion.z)*p.xz;
  p.yz=rotate(motion.w)*p.yz;
  p.xy=rotate(.17)*p.xy;

  float kick=spread*(.18+1.92*rnd*rnd);
  p *= 1.+.48*kick;
  p.xy=rotate(.66*kick)*p.xy + kick*.44*vec2(cos(rnd*412.),sin(rnd*412.));
  p.z += kick*.79*sin(rnd*158.);
  float lens=4.6/max(.89,4.6-p.z);
  gl_Position=vec4(p.xy*frame.xy*lens,0.,1.);

  float depth=clamp(.53+.61*p.z,.08,1.);
  float pulse=pow(.5+.5*cos(u*2.-t*1.49+a),9.);
  float edge=smoothstep(0.,.012,min(meta.x,1.-meta.x));
  float energy=(.39+.78*depth*depth+.29*pulse)*meta.w;
  vec3 deep=vec3(.018,.152,.68)*weights.x + vec3(.025,.62,.41)*weights.y + vec3(.87,.205,.021)*weights.z;
  vec3 high=vec3(.57,.89,1.)*weights.x + vec3(.56,1.,.88)*weights.y + vec3(1.,.83,.39)*weights.z;
  vec3 color=mix(deep,high,smoothstep(.4,1.36,depth+.38*pulse));
  energy*=1.+weights.y*.45;
  if (dots<.5) {
    hue=color*energy*edge*.42*view.y*(1.-smoothstep(.0,.075,spread));
    gl_PointSize=1.;
  } else if (dots>1.5) {
    gl_PointSize=min(24.,(9.+5.*rnd)*view.x*lens);
    hue=mix(deep,color,.24)*energy*.052*view.z;
  } else {
    float spark=step(.974,rnd);
    float size=(1.06+1.55*rnd*rnd+spark*1.86 + spread*1.6)*lens;
    gl_PointSize=max(1.4,size*view.x);
    hue=mix(color,high,spark*.74)*energy*(.19+.75*rnd*rnd+spark*.66+.49*spread)*view.z;
  }
}`

const fragment = `
precision mediump float;
varying vec3 hue;
uniform float dots;
void main() {
  float beam=1.;
  if (dots>.5) {
    vec2 d=gl_PointCoord-.5;
    beam=max(0.,1.-4.*dot(d,d));
    beam=beam*beam;
  }
  gl_FragColor=vec4(hue*beam,1.);
}`

function gpu(gl, count, steps) {
  const program = gl.createProgram()
  for (const [kind, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,fibres(count,steps),gl.STATIC_DRAW)
  ;['knot','throat','iris','meta'].forEach((name,i) => {
    const loc = gl.getAttribLocation(program,name)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc,i === 3 ? 4 : 3,gl.FLOAT,false,52,i*12)
  })
  const [frame, motion, dots, view] = ['frame','motion','dots','view'].map(k => gl.getUniformLocation(program,k))
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE_MINUS_DST_COLOR,gl.ONE)
  gl.clearColor(7/255,11/255,16/255,1)
  return (w,h,scale,time,form,spin,tilt,burst) => {
    gl.viewport(0,0,w,h)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform3f(frame,scale*2/w,scale*2/h,burst)
    gl.uniform4f(motion,time,form,spin,tilt)
    gl.uniform3f(view,max(.6,scale/365),min(1.5,scale/325),min(1,scale/165))
    gl.uniform1f(dots,2)
    gl.drawArrays(gl.POINTS,0,count*steps)
    if (burst < .075) {
      gl.uniform1f(dots,0)
      gl.drawArrays(gl.LINE_STRIP,0,count*steps)
    }
    gl.uniform1f(dots,1)
    gl.drawArrays(gl.POINTS,0,count*steps)
  }
}

function cpu(ctx) {
  const steps = 128, data = fibres(96,steps)
  const colors = [[88,166,255],[61,251,201],[255,161,53]]
  return (w,h,scale,time,form,spin,tilt,burst) => {
    if (!ctx) return
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.fillStyle = '#070b10'
    ctx.fillRect(0,0,w,h)
    ctx.globalCompositeOperation = 'screen'
    const a = min(1,Math.floor(form)), b = form-a
    const rgb = colors[a].map((c,i) => Math.round(c+(colors[a+1][i]-c)*b))
    ctx.strokeStyle = ctx.fillStyle = 'rgb('+rgb.join(',')+')'
    const c = cos(spin), s = sin(spin), ct = cos(tilt), st = sin(tilt)
    const size = max(1,scale/196)
    for (let i=0; i<data.length; i+=13) {
      const start = i % (13*steps) === 0, rnd = data[i+11]
      const k = i+a*3
      const x = data[k]*(1-b)+data[k+3]*b
      const y = data[k+1]*(1-b)+data[k+4]*b
      const z = data[k+2]*(1-b)+data[k+5]*b
      const X = x*c-z*s, Z = x*s+z*c, Y = y*ct-Z*st
      const d = Z*ct+y*st
      const phase = data[i+9]*tau*3+data[i+10]*2+.74*time
      const kick = burst*(.18+1.92*rnd*rnd)
      const rot = .17 + .055*sin(phase)+kick*.66
      const lens = scale*4.6/(4.6-d)*(1+.48*kick)
      const px = w/2+lens*(X*cos(rot)-Y*sin(rot)+.3*kick*cos(rnd*412))
      const py = h/2-lens*(Y*cos(rot)+X*sin(rot)+.3*kick*sin(rnd*412))
      if (start) ctx.beginPath()
      ctx.lineTo(px,py)
      ctx.globalAlpha = min(.98,max(.07,.46+.41*d)*(.45+rnd*rnd))
      ctx.fillRect(px,py,size,size)
      if ((i+13) % (13*steps) === 0 && burst < .1) {
        ctx.globalAlpha = .29*data[i+12]*(1-10*burst)
        ctx.stroke()
      }
    }
  }
}

export function createSculpture(canvas,cpuOnly=false) {
  const gl = !cpuOnly && canvas.getContext('webgl',{alpha:false,antialias:false,depth:false})
  const paint = gl ? gpu(gl,240,264) : cpu(canvas.getContext('2d'))
  function resize() {
    const w = max(1,canvas.clientWidth), h = max(1,canvas.clientHeight)
    const factor = min(devicePixelRatio,2,sqrt(2000000/(w*h)))
    canvas.width = Math.round(w*factor)
    canvas.height = Math.round(h*factor)
  }
  function draw(time,form,spin,tilt,burst) {
    const {width:w,height:h} = canvas
    const yaw = spin + .52*sin(time*.154)
    const pitch = tilt + .23*sin(time*.188)
    // Keep the flared mouths in frame through the idle orbit, including
    // the near side of the spiral on a narrow portrait display.
    const flare = 1-Math.abs(form-1)
    const scale = min(w*(.32-.022*min(1,form)-.013*max(0,form-1)),h*(.38-.038*flare))
    paint(w,h,scale,time,form,yaw,pitch,burst)
  }
  resize()
  return {draw, resize}
}
