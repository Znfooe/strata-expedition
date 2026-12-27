import alloy from './alloy.frag?raw'
import {fullScreen} from './render.js'
import {fit} from './instruments.js'
const {sin,cos,PI,pow,hypot,atan2}=Math
const tau=2*PI
const noise=i=>{const x=sin(i*45.271+17.5)*5413;return x-Math.floor(x)}

// All 2D originals are drawn in a normalised square: -1 to 1 on the short axis.
function oscillator(c,t,m,x,y){
  c.strokeStyle='#082725'
  c.lineWidth=.0027
  for(let i=0;i<72;i++){
    const phase=i*.008+t*.62
    c.beginPath()
    for(let n=0;n<=400;n++){
      const a=tau*n/400
      const r=.64+.14*cos(a*3+phase+y)+.08*sin(5*a-t)
      const h=r*cos((2+m)*a+.4*sin(phase*2)+i*.023+x)
      const v=r*sin((3+m%3)*a+phase*1.3+.42*cos(4*a-t*.51))
      c.lineTo(h,v)
    }
    c.stroke()
  }
  c.strokeStyle='#ec4805'
  c.lineWidth=.006
  c.beginPath()
  c.moveTo(-1.11,y*.55)
  c.lineTo(1.11,y*.55)
  c.stroke()
  c.fillStyle='#ec4805'
  c.beginPath()
  c.arc(cos(t)*.95,y*.55,.026,0,tau)
  c.fill()
}

function warp(c,t,m,x,y){
  const edges=[3,4,32,6][m]
  c.globalCompositeOperation='lighter'
  for(let n=0;n<72;n++){
    const travel=t*.54+n/72
    const z=travel%1
    const f=.016+pow(z,3)*3.6
    const a=.21*t+.33*sin(2*z+t)+z*(m+1)+x*.61
    const ox=(.32*sin(2.3*t-z*4)+x*.44)*(1-z)
    const oy=(.14*cos(t-z*3)+y*.41)*(1-z)
    c.strokeStyle=['#95efff','#ff5723','#d5fed1','#4492ff'][m]
    c.globalAlpha=Math.min(1,z*2)*.58
    c.lineWidth=.0009+.0034*z
    c.beginPath()
    for(let i=0;i<=edges;i++){
      const b=a+tau*i/edges
      c.lineTo(ox+f*cos(b),oy+f*sin(b))
    }
    c.stroke()
  }
  c.fillStyle='#b7c8ff'
  for(let i=0;i<550;i++){
    const r=pow((noise(i)+t*.35)%1,2)*2.2
    c.globalAlpha=Math.min(1,r*1.4)
    c.fillRect(r*cos(2.4*i),r*sin(2.4*i),.001+.005*r,.001+.002*r)
  }
}

function ink(c,t,m,x,y){
  // Integrate short streamlines instead of redrawing a long particle history.
  c.lineWidth=.0016
  const wind=t*.22
  c.globalCompositeOperation='lighter'
  const swatch=['#419bff','#60fcbe','#ffbc5b','#f09751']
  for(let i=0;i<1240;i++){
    let u=noise(i)*4.6-2.3,v=noise(i+4201)*2.3-1.15
    c.beginPath()
    c.moveTo(u,v)
    for(let j=0;j<24;j++){
      const r=hypot(u-x,v-y)
      const bend=atan2(v-y,u-x)
      const a=m===0?sin(v*5+wind)+.55*sin(u*2+v*7+t*.23)
        :m===1?bend+1.64+.26*sin(6*r+t*.4)
        :m===2?PI*.5+.9*sin(v*5+t*.25)+1.13*sin(u*4+wind)
        :-1.62+sin(8*u+wind)+.68*sin(4*v-u+t*.52)
      const b=a+.65*cos(r*9-t)*Math.exp(-3*r)
      u+=.017*cos(b)
      v+=.017*sin(b)
      c.lineTo(u,v)
    }
    c.strokeStyle=i%14===0?'#eaf4ff':swatch[m]
    c.globalAlpha=.12+.49*pow(.5+.5*sin(i+wind*8),3)
    c.stroke()
  }
}
const shapes=[
  [[-.72,.4],[-.31,.2],[-.05,-.67],[.02,.12],[.57,.56],[.29,-.25]],
  [[-.86,-.11],[-.43,-.49],[-.21,.02],[.52,-.22],[.74,.11],[.35,.48]],
  [[-.7,-.62],[-.52,.54],[0,.02],[-.7,-.62],[0,.02],[.51,-.46],[.79,.51],[0,.02]],
  [[-.78,.56],[-.46,.4],[-.12,.33],[.36,.15],[.09,-.4],[.46,-.67],[.77,-.37],[.36,.15]]
]
function chart(c,t,m,x,y){
  c.rotate(.08*sin(t*.5)+x*.12)
  c.strokeStyle='#183aaf'
  c.fillStyle='#1438ae'
  c.lineWidth=.0014
  for(let i=1;i<=7;i++){
    c.beginPath()
    c.arc(0,0,i*.135,0,tau)
    c.stroke()
  }
  c.beginPath()
  for(let i=0;i<192;i++){
    const a=i*tau/192
    const r=i%8===0?.87:.92
    c.moveTo(r*cos(a),r*sin(a))
    c.lineTo(.944*cos(a),.944*sin(a))
  }
  c.stroke()
  for(let i=0;i<320;i++){
    const a=noise(i)*tau,r=noise(i+60)*.91
    const d=.001+.004*noise(41*i)
    c.fillRect(r*cos(a),r*sin(a),d,d)
  }
  const nodes=shapes[m]
  c.lineWidth=.005
  c.beginPath()
  nodes.forEach(([u,v])=>c.lineTo(u,v))
  c.stroke()
  nodes.forEach(([u,v],i)=>{
    c.fillStyle=i===2?'#f33a12':'#0b3298'
    c.beginPath()
    c.arc(u,v,.018+.009*sin(i+t*2+y),0,tau)
    c.fill()
    c.fillRect(u-.04,v-.002,.08,.004)
    c.fillRect(u-.002,v-.04,.004,.08)
  })
  c.rotate(t*.44+y*.5)
  c.fillStyle='#ff3219'
  c.fillRect(0,0,.91,.004)
}

function drops(c,t,m,x,y){
  for(let i=0;i<9;i++){
    const a=i*2.61+t*.52
    const u=.51*cos(a)+x*.2, v=.51*sin(a)+y*.2
    const r=.125+.17*(1+sin(a+m))*.5
    const g=c.createRadialGradient(u-.4*r,v-.4*r,.02,u,v,r)
    g.addColorStop(0,'white')
    g.addColorStop(.47,['#4885af','#bd603a','#db4826','#50ac72'][m])
    g.addColorStop(.76,'#0b1014')
    g.addColorStop(1,'white')
    c.fillStyle=g
    c.beginPath()
    c.arc(u,v,r,0,tau)
    c.fill()
  }
}

function metallic(canvas,gl){
  const loc=fullScreen(gl,alloy)
  const pointer=loc('pointer'),data=loc('data')
  let form=0
  return (t,m,x,y,reduced)=>{
    fit(canvas,860)
    gl.viewport(0,0,canvas.width,canvas.height)
    form=reduced?m:form+(m-form)*.18
    gl.uniform3f(data,t,form,canvas.width/canvas.height)
    gl.uniform2f(pointer,x,y)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
}
export function print(canvas,id,cpuOnly=false){
  if(id==='alloy'&&!cpuOnly){
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false})
    if(gl)return metallic(canvas,gl)
  }
  const painter={signals:oscillator,drift:ink,corridor:warp,chart,alloy:drops}[id]
  const c=canvas.getContext('2d')
  if(!c)return null
  return (t,m,x,y)=>{
    fit(canvas,1360)
    const {width:w,height:h}=canvas
    const s=Math.min(w,h)*.5
    c.clearRect(0,0,w,h)
    c.save()
    c.translate(w*.5,h*.5)
    c.scale(s,s)
    painter(c,t,m,x,y)
    c.restore()
  }
}
