const {sin,cos,PI,min,max,sqrt}=Math
const tau=2*PI
const mix=(a,b,p)=>a+(b-a)*p
function progress(p,a,b) {
  const u=max(0,min(1,(p-a)/(b-a)))
  return u*u*(3-2*u)
}

// Fixed addresses for every grain and every bud. Nothing is spawned on a
// scroll event, so reversing time retraces even very small surface details.
let seed=133
function random() {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
}
const dust=Array.from({length:580},()=>({
  orbit:sqrt(random()),angle:random()*tau,size:random()**4*2.9+.32
}))
const cells=Array.from({length:23},(_,id)=>{
  const count=id===0||id===3 ? 180 : id<7 ? 80 : 32
  const hairs=Array.from({length:count},(_,i)=>({
    angle:tau*(i+random()*.45)/count,length:random(),drop:random(),depth:random(),size:random(),tx:0,ty:0
  }))
  return {hairs,phase:random()*tau,weight:random(),speed:random()}
})

function bead(c,x,y,r) {
  c.moveTo(x+r,y)
  c.arc(x,y,r,0,tau)
}
function wash(c,r,colors) {
  const g=c.createRadialGradient(0,0,0,0,0,r)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}
function disk(c,r,fill) {
  c.beginPath()
  c.arc(0,0,r,0,tau)
  c.fillStyle=fill
  c.fill()
}

function field(c,R,t) {
  c.strokeStyle='#a3ea609e'
  c.beginPath()
  c.arc(0,0,R+6,0,tau)
  c.stroke()
  disk(c,R,wash(c,R,['#183512','#091e0b','#041809','#0c2e0c']))
  c.clip()
  // Ten batches instead of 580 independent compositing operations.
  c.fillStyle='#beff6f62'
  for(let i=0;i<10;i++) {
    c.beginPath()
    for(let j=0;j<58;j++) {
      const grain=dust[i*58+j]
      const a=grain.angle+t*(.016+.0012*i),r=grain.orbit*R
      bead(c,r*cos(a),r*sin(a),grain.size)
    }
    c.fill()
  }
}

// Retain the two pulses between the nuclei while the new ring is budding.
function bridge(c,R,halfSpan,t,alpha) {
  c.save()
  c.globalAlpha=alpha
  c.strokeStyle='#a2ee566e'
  c.beginPath()
  for(let j=-8;j<=8;j++) {
    const y=R*j*.011
    c.moveTo(-halfSpan,y)
    c.quadraticCurveTo(0,R*.08*sin(t*2+j*.23)-y*.46,halfSpan,y)
  }
  c.stroke()
  for(const dir of [-1,1]) {
    const u=cos(t*2.2)*dir
    c.beginPath()
    bead(c,u*halfSpan,R*(dir*.021+.034*sin(t*2)*(1-u*u)),R*(dir>0?.024:.014))
    c.fillStyle=dir>0?'#edff84':'#bff257'
    c.fill()
  }
  c.restore()
}

function membrane(c,r,clock) {
  c.beginPath()
  for(let j=0;j<80;j++) {
    const a=j*tau/80
    const w=r*(1+.061*cos(3*a-clock)+.033*sin(7*a+clock*.87)+.014*cos(14*a-clock))
    c.lineTo(w*cos(a),w*sin(a))
  }
  c.closePath()
  c.fillStyle=wash(c,r*1.13,['#d9fe72ca','#829f1845','#36651236','#20431529','#80c42071','#b9ff7326'])
  c.fill()
  c.lineWidth=min(1.6,r*.017)
  c.strokeStyle='#d2ff6280'
  c.stroke()
}

function filaments(c,cell,r,t,spread,contract) {
  const clock=t+cell.phase
  c.lineWidth=min(.99,r*.044)
  c.strokeStyle='#bbf13c57'
  // Save the endpoints for the second pass to avoid evaluating the wave
  // and the trigonometric projection separately for each luminous tip.
  c.beginPath()
  for(const hair of cell.hairs) {
    const a=hair.angle,x=cos(a),y=sin(a)
    const v=a+.18*cos(4*a+clock)+.065*sin(7*a-clock*.7)
    const pulse=1+.096*sin(7*a+clock)+.12*cos(3*a+clock*.6)
    const length=r*pulse*(1.11+hair.length*.51*contract)
    const wake=spread*r*hair.length**2
    hair.tx=length*cos(v)-wake*2.38
    hair.ty=length*sin(v)+wake*.59*sin(t+2*a)
    c.moveTo(x*r*.32,y*r*.32)
    c.quadraticCurveTo(x*r*1.28-wake*.67,y*r*1.28+wake*.45,hair.tx,hair.ty)
  }
  c.stroke()
  c.beginPath()
  for(const hair of cell.hairs) {
    bead(c,hair.tx,hair.ty,min(1.86,r*.036)*(.23+hair.drop*.77))
  }
  c.fillStyle='#caff5ecb'
  c.fill()
  c.beginPath()
  for(const hair of cell.hairs) {
    const d=(.19+.74*hair.depth)*r,a=hair.angle+.15*sin(clock+hair.depth*5)
    bead(c,d*cos(a),d*sin(a),r*(.006+.035*hair.size**2))
  }
  c.fillStyle='#e1ff52a6'
  c.fill()
}

function body(c,id,x,y,r,angle,stretch,t,spread,contract) {
  if (r<.1) return
  const cell=cells[id]
  const clock=t*.85+cell.phase
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(stretch,1)
  c.globalAlpha=progress(r,0,4)
  c.globalCompositeOperation='screen'
  membrane(c,r,clock)
  filaments(c,cell,r,t,spread,contract)
  c.translate(.047*r*cos(clock),.052*r*sin(clock))
  const nucleus=r*(.205+.022*sin(2*clock))
  disk(c,nucleus,wash(c,nucleus,['#fcffbc','#d8f76c95','#9fd62e22','#b7ee45bd']))
  c.restore()
}

export function culture(c,{w,h,x=.5,y=.5,k=0,t=0,phase}) {
  const p=phase??k
  const split=progress(p,0,1),bloom=progress(p,1,2),drift=progress(p,2,3)
  const R=min(w,h)*.47
  c.save()
  c.translate(w/2,h/2)
  field(c,R,t)
  c.save()
  c.translate(0,R*(y-.5)*.54)
  c.rotate(-.34+t*.116)
  const zoom=.71+.58*x
  const span=R*.356*split
  if (split>0 && bloom<1) bridge(c,R,span,t,split*(1-bloom))
  for(let i=0;i<cells.length;i++) {
    // The first two cells become opposite petals. Each later generation
    // starts at the position of its parent rather than fading in at random.
    const cell=cells[i],petal=i%7
    const initial=i===0||i===3
    const release=progress(p,2+.19*cell.speed,2.82+.18*cell.speed)
    const grow=initial ? (i===0 ? 1:progress(p,.1,.89))
      : i<7 ? progress(p,1+.16*cell.weight,1.86+.14*cell.weight) : release
    if (!grow) continue
    const a=petal*tau/6
    const d=petal===6 ? 0:mix(initial ? span:0,R*.447,bloom)
    // Buds detach in a loose, counter-curving wake. Interpolate in polar
    // coordinates: they orbit their parent instead of crossing the centre.
    const generation=Math.floor(i/7)
    const flow=sin(t*(.3+.3*cell.speed)+cell.phase)
    const twist=petal===6 ? i*.39 : .43*generation+.29*flow+.36*cell.speed
    const angle=a+release*twist
    const layer=petal===6 ? .14+.26*generation:[.48,.765,.27,.64][generation]
    const orbit=R*(layer+.132*cell.speed+.04*sin(t+cell.phase))
    const distance=mix(d,orbit,release)
    const px=distance*cos(angle),py=distance*sin(angle)
    const first=i===0 ? mix(.49,.285,split):.285
    const petalSize=petal===6 ? .152 : .178
    const size=mix(mix(first,petalSize,bloom),.067+cell.weight*.052,release)
    const stretch=petal===6 ? 1:1+bloom*(1-drift)*.46
    body(c,i,px,py,R*size*grow*zoom,angle+release*1.35,stretch,t,drift,1-.82*split*(1-split))
  }
  c.restore()
  c.strokeStyle='#dfffac79'
  c.beginPath()
  c.moveTo(-R,0)
  c.lineTo(R,0)
  c.moveTo(0,-R)
  c.lineTo(0,R)
  c.moveTo(.7*R,0)
  c.arc(0,0,.7*R,0,tau)
  c.stroke()
  c.restore()
}
