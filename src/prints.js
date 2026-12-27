import alloy from './alloy.frag?raw'
import {fullScreen} from './render.js'
import {fit} from './instruments.js'
const {sin,cos,PI,pow}=Math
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

const metals=[[72,133,175],[189,96,58],[219,72,38],[80,172,114]]
function drops(c,t,m,x,y){
  const a=Math.floor(m),b=Math.ceil(m)
  const rgb=metals[a].map((v,i)=>Math.round(v+(metals[b][i]-v)*(m-a)))
  const dye='rgb('+rgb.join(',')+')'
  for(let i=0;i<9;i++){
    const a=i*2.61+t*.52
    const u=.51*cos(a)+x*.2, v=.51*sin(a)+y*.2
    const r=.125+.17*(1+sin(a+m))*.5
    const g=c.createRadialGradient(u-.4*r,v-.4*r,.02,u,v,r)
    g.addColorStop(0,'white')
    g.addColorStop(.47,dye)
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
  return (t,form,x,y)=>{
    fit(canvas,860)
    gl.viewport(0,0,canvas.width,canvas.height)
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
  const painter={signals:oscillator,corridor:warp,alloy:drops}[id]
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
