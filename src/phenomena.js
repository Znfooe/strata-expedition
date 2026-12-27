import './phenomena.css'
import {mountReel} from './reels.js'
import {culture} from './culture.js'
import {prism} from './portrait.js'
import {selection} from './selection.js'

// Each instrument has its own coordinate system. Only the two probe axes,
// the shelf of four readings and the exhibition clock are shared.
const plates = [
  {
    id:'relief', name:'Tectonic index', tone:'dark', action:'Move the survey line', paint:relief,
    records:[
      ['Uplift','Twin shoulders','Two summits share a root. Beneath the saddle, the survey line crosses a single block of rising crust.'],
      ['Caldera','The hollow crown','An old summit has fallen into its own chamber. A necklace of steep contours marks the broken rim.'],
      ['Rift','Fault valley','The floor drops between two parallel scarps. The youngest rock runs along the lowest part of the valley.'],
      ['Dunes','A moving range','Wind has combed the plain into ridges. Each crest casts a short, sharp shadow on its sheltered side.']
    ]
  },
  {
    id:'deflection', name:'Gravity type', tone:'light', action:'Shift the lens', paint:deflection,
    records:[
      ['Mass','A heavy word','The letters behind the lens stretch toward its edge. Read the gaps between them to locate the mass.'],
      ['Echo','Second arrival','A line returns in two places. Light taking the longer path delivers a slightly older edition of the same message.'],
      ['Fold','One line, twice','Near the fold, two copies meet face to face. Slide across the seam and watch the reading direction reverse.'],
      ['Void','Missing ink','The central disc hides part of every line it crosses. The fringe still carries a compressed trace of the letters.']
    ]
  },
  {
    id:'syzygy', name:'Eclipse clock', tone:'dark', action:'Turn the orbital dial', paint:syzygy,
    records:[
      ['I','First contact','A dark notch appears on the eastern limb. The nearest moon has just caught the star.'],
      ['II','Diamond bead','A single valley lets the last sliver of light through. One bright bead outlives the crescent.'],
      ['III','Totality','The lunar disc covers the star. Fine strands of the outer atmosphere become visible in the sudden dusk.'],
      ['IV','The return','A blade of sunlight opens on the opposite side. The smaller moons have already left the shadow.']
    ]
  },
  {
    id:'culture', name:'Living archive', tone:'dark', action:'Focus the microscope', paint:culture,
    records:[
      ['Spore','Aster minor','A single green body carries a fringe of fine hairs. The fringe contracts before the core changes shape.'],
      ['Colony','Orbis duplex','Two lobes trade a pulse across a narrow bridge. A second, fainter pulse travels back along the edge.'],
      ['Bloom','Helia virens','A fan of translucent chambers opens around the nucleus. The oldest cells form the outermost petals.'],
      ['Drift','Vela noctis','The colony has let go of its centre. Small luminous bodies gather in the current, each with a wake of its own.']
    ]
  },
  {
    id:'prism', name:'Fracture lab', tone:'light', action:'Spread the facets with the pointer', paint:prism,
    records:[
      ['Quartz','Cold cleavage','A voice caught in blue quartz. Scroll to piece together the singer and her silver microphone.'],
      ['Amber','Buried light','Amber holds the last light of the studio. Gold gathers along the singer’s collar as the pieces meet.'],
      ['Jade','The green fault','A fine seam of jade runs from the singer’s fringe to her shoulder. Trace it through the scattered glass.'],
      ['Flint','Black mirror','In flint, the sharpest edges turn silver. One bright plane catches the curve of the microphone.']
    ]
  },
  {
    id:'horizon', name:'Two suns', tone:'dark', action:'Slide the spectral divide', paint:horizon,
    records:[
      ['Dawn','Two first lights','A pale sun rises above the salt flats. Its cooler companion is still hidden in the blue channel.'],
      ['Zenith','White basin','At local noon the valley floor holds more heat than the narrow ridges. Compare the same peaks across both filters.'],
      ['Dusk','The last rim','The larger sun has dropped behind the range. A thin line of heat still traces the upper slopes.'],
      ['Midnight','A borrowed day','The smaller star is now alone. Its low light draws the hills in silhouette while the basin slowly cools.']
    ]
  }
]
export const phenomena = plates.map(({id,name,tone}) => ({id,name,tone}))

const {PI,sin,cos,exp,sqrt,min,max} = Math
const tau = PI*2
const clamp = v => max(0,min(1,v))
const mix = (a,b,t) => a+(b-a)*t
function seed(n) {
  return () => (n = (Math.imul(n,1664525)+1013904223) >>> 0)/4294967296
}
function line(c,x,y,X,Y) {
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(X,Y)
  c.stroke()
}
function circle(c,x,y,r,fill) {
  c.beginPath()
  c.arc(x,y,r,0,tau)
  if (fill) { c.fillStyle = fill; c.fill() }
  else c.stroke()
}
function gradient(g,...colors) {
  colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color))
  return g
}

function relief(c,{w,h,x,y,t,k}) {
  const scale = min(w*.66,h*.88)
  c.translate(w*.5,h*.57)
  c.strokeStyle = '#a6dcff32'
  for(let i=-10;i<=10;i++) {
    line(c,-scale,i*scale*.08,scale,i*scale*.08)
    line(c,i*scale*.08,-h,i*scale*.08,h)
  }
  const angle = -.18 + .1*(x-.5)
  const profile = (u,v) => {
    const d = sqrt(u*u+v*v)
    const ridge = .041*sin(23*u+4*v)*cos(15*v)+.022*cos(34*v+18*u)+.013*sin(63*u-27*v)
    const r = k===0 ? .91*exp(-6*((u+.31)**2+v*v))+.74*exp(-12*((u-.4)**2+(v+.2)**2))
      : k===1 ? .66*exp(-24*(d-.44)**2)
      : k===2 ? .63*exp(-4*v*v)*(1-exp(-78*(u+.26*v)**2))
      : .35+.21*sin(14*u+4*cos(v*4)+t*.12)
    const height = (r+ridge)*max(0,1-u**6)*max(0,1-v**6)
    return [scale*(.49*u+v*angle),scale*(.094*u+.26*v-height*(.32+.21*y))]
  }
  c.lineWidth = 1
  const cut = Math.round(92*x)
  for(let i=0;i<=92;i++) {
    const v = i/46-1
    c.beginPath()
    for(let j=0;j<=166;j++) {
      const [a,b] = profile(j/83-1,v)
      c.lineTo(a,b)
    }
    c.strokeStyle = i%8 ? '#a4d3ffbf':'#fff'
    c.lineWidth = i%8 ? .8:1.5
    c.stroke()
    const [l,L] = profile(-1,v), [r,R] = profile(1,v)
    c.lineTo(r,R+scale*.074)
    c.lineTo(l,L+scale*.074)
    c.fillStyle = '#0939c1'
    c.fill()
    if (i%4===0) {
      c.strokeStyle='#aeedff8f'
      line(c,l,L,l,L+scale*.064)
      line(c,l,L+scale*.064,r,R+scale*.064)
    }
  }
  c.lineWidth=.8
  c.strokeStyle='#c9eeffb8'
  const [right,base]=profile(1,1),[end,last]=profile(1,-1)
  for (let i=0;i<6;i++) {
    const deep=i*scale*.013
    line(c,right,base+deep,end,last+deep)
  }
  for (let i=0;i<=24;i++) {
    const [r,R]=profile(1,i/12-1)
    line(c,r,R,r,R+scale*.064)
  }
  const [a,b]=profile(-1,cut/46-1)
  c.strokeStyle='#fffa61'
  c.lineWidth=2.6
  c.beginPath()
  for(let j=0;j<=166;j++) {
    const [sx,sy]=profile(j/83-1,cut/46-1)
    c.lineTo(sx,sy)
  }
  c.stroke()
  c.fillStyle='#fffa61'
  c.font='500 12px Plex,monospace'
  c.fillText('S.'+String(cut).padStart(2,'0'),max(-w*.5+5,a-36),b-6)
}

// A typeset source is rebuilt only on a resize or plate change. Narrow
// sampling strips bend its baseline continuously without per-pixel readback.
function deflection(c,s) {
  const {w,h,x,y,k,t} = s
  const source = s.source ||= document.createElement('canvas')
  const key = [w,h,k,document.fonts?.status].join(':')
  if (key!==s.key) {
    s.key = key
    source.width = w*2
    source.height = h*2
    const ink = source.getContext('2d')
    ink.scale(2,2)
    ink.font='900 100px Geist,Arial,sans-serif'
    const word = plates[1].records[k][0].toUpperCase()
    ink.textAlign='center'
    ink.textBaseline='middle'
    const width=ink.measureText(word).width
    ink.scale(w*.95/width,h/259)
    for(let i=-1;i<=1;i++) {
      if (i===0) ink.fillText(word,width/1.90,124)
      else ink.strokeText(word,width/1.90,124+i*86)
    }
  }
  const pivot = w*(.14+.72*x)
  const cy = h*(.14+.72*y)
  const reach = min(w*.32,h*.58)
  const band = max(.9,w/1080)
  for(let i=0;i<w;i+=band) {
    const u=(i-pivot)/reach, fall=exp(-3*u*u)
    let lens = 1+fall*(.82+.09*sin(t*.63))
    if (k===1) lens+=.43*cos(13*u)*fall
    if (k===2) lens-=2.54*exp(-18*u*u)
    const sx = clamp((i-reach*.77*u*fall)/w)
    const offset = (1-lens)*cy+.095*h*sin(5*u+t*.24)*fall
    c.drawImage(source,sx*source.width,0,band*2,h*2,i,offset,band+.45,h*lens)
  }
  const r=reach*(k===3?.52:.13)
  circle(c,pivot,cy,r,k===3?'#131312':'#ff491c')
  c.strokeStyle=k===3?'#ff491c':'#161616'
  circle(c,pivot,cy,r*1.21)
}

function syzygy(c,{w,h,x,y,t,k}) {
  const R=min(w,h)*.46
  c.translate(w/2,h/2)
  const gold='#e1b473', pen='#c4904e'
  c.strokeStyle=pen
  for(let i=0;i<180;i++) {
    c.rotate(tau/180)
    const r = i%15===0 ? .86 : i%5===0 ? .92 : .956
    line(c,0,R*r,0,R*.975)
  }
  c.strokeStyle='#b7874990'
  for (const r of [1,.992,.91,.715,.69,.51,.485]) circle(c,0,0,R*r)
  c.font='400 '+max(10,R*.043)+'px Georgia,serif'
  c.fillStyle='#f2d49a'
  c.textAlign='center'
  c.textBaseline='middle'
  for(let i=1;i<=12;i++) {
    const a=i*tau/12
    c.fillText(String(i).padStart(2,'0'),sin(a)*R*.812,-cos(a)*R*.812)
  }
  const light = gradient(c.createRadialGradient(0,0,0,0,0,R*.55),'#fff8bf','#ffbd59','#dd571e42','#cb570100')
  circle(c,0,0,R*.55,light)
  const rand=seed(125)
  for(let i=0;i<300;i++) {
    c.rotate(tau/300)
    c.strokeStyle='rgba(255,214,129,'+rand()*.42+')'
    line(c,0,R*.21,0,R*(.22+.18*rand()**3))
  }
  circle(c,0,0,R*.221,'#fff4bf')
  const dx=([-.37,-.033,0,.26][k]+(x-.5)*.73)*R
  circle(c,dx,0,R*.224,'#17140f')
  c.strokeStyle=gold
  circle(c,dx,0,R*.224)
  for(let j=0;j<4;j++) {
    c.save()
    const a=.37+j*.86+t*.046+(x-.5)*2.4
    const r=R*(.63+j*.082), flatten=.24+j*.091+.2*(y-.5)
    c.rotate(a)
    c.strokeStyle=j%2 ? gold:'#976e3f'
    c.lineWidth=j===2 ? 2.1:.85
    c.beginPath()
    c.ellipse(0,0,r,r*flatten,0,0,tau)
    c.stroke()
    const f=t*(.2+j*.04)+k*1.53+j*2.42+x*5
    const mx=r*cos(f),my=r*sin(f)*flatten, mr=R*(.02+j*.008)
    line(c,mx*.29,my*.29,mx,my)
    const g=c.createRadialGradient(mx-mr*.55,my-mr*.55,0,mx,my,mr)
    circle(c,mx,my,mr,gradient(g,'#fffbea',gold,'#5a320c','#100e09'))
    circle(c,mx,my,mr+1)
    c.restore()
  }
}

function horizon(c,{w,h,x,k,t,y}) {
  const cut=x*w
  for(const day of [true,false]) {
    c.save()
    c.beginPath()
    c.rect(day ? 0:cut,0,day ? cut:w-cut,h)
    c.clip()
    const colors=day ? ['#481816','#ec4511','#ffdf85']:['#020a20','#0c4f97','#9eddec']
    const sky=c.createLinearGradient(0,0,0,h*.68)
    c.fillStyle=gradient(sky,...colors)
    c.fillRect(0,0,w,h)
    const rand=seed(123)
    for(let i=0;i<410;i++) {
      c.fillStyle=day ? '#ffe59c48':'#afdeff99'
      c.fillRect(rand()*w,rand()*h*.63,rand()*2,1)
    }
    const r=min(w,h)*(day?.178:.088), sx=w*(day?.32:.69)
    const sy=h*((day?[.53,.29,.62,.83]:[.62,.44,.3,.4])[k]+(y-.5)*.21)
    circle(c,sx,sy,r,day?'#fff9c7':'#c6f8ff')
    c.strokeStyle='#fffae2ad'
    circle(c,sx,sy,r+7)
    for(let j=0;j<8;j++) {
      c.beginPath()
      c.moveTo(0,h)
      for(let i=0;i<=w+2;i+=2) {
        const u=i/w*5+j*7.7+t*.009*(j+1)+k*.74
        const rock=sin(u*3)+.53*cos(u*7)+.32*sin(u*13)+.14*cos(42*u)+.07*sin(u*91)+.042*sin(u*220)
        c.lineTo(i,h*(.59+.049*j+.054*rock))
      }
      c.lineTo(w,h)
      c.fillStyle=day ? 'hsl(10 79% '+(41-j*5)+'%)':'hsl(216 80% '+(32-j*3.6)+'%)'
      c.fill()
    }
    c.restore()
  }
  c.fillStyle='#00000011'
  for(let i=0;i<h;i+=4) c.fillRect(0,i,w,1)
  c.strokeStyle='#fff'
  line(c,cut,0,cut,h)
  circle(c,cut,h*.48,13,'#fff')
  circle(c,cut,h*.48,7,'#000')
}

function instrument(parent,plate,state) {
  const section = document.createElement('section')
  const {id,name,records,action,paint} = plate
  section.id=id
  section.className='station phenomenon'
  section.tabIndex=-1
  section.setAttribute('aria-labelledby',id+'-heading')
  section.innerHTML = `
    <canvas role="slider" tabindex="0" aria-label="${action}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"></canvas>
    <h2 id="${id}-heading">${name}</h2>
    <div class="ph-reading" aria-live="polite"><h3></h3><p></p></div>
    <div class="ph-options" role="group" aria-label="${name} readings">${records.map(([label,title]) =>
      `<button type="button" aria-label="${label} — ${title}">${label}</button>`).join('')}</div>
    <small class="ph-guide">${action}</small>`
  parent.append(section)
  const canvas=section.querySelector('canvas')
  const buttons=section.querySelectorAll('button')
  const s={k:0,w:0,h:0,x:.5,y:.5,t:0,phase:0}
  let tx=.5,ty=.5,dirty=true
  function choose(i) {
    reel?.choose(i)
    s.k=i
    point(.5,.5)
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    section.querySelector('h3').textContent=records[i][1]
    section.querySelector('p').textContent=records[i][2]
  }
  const select=selection(section,state,choose)
  const reel=mountReel(section,select)
  choose(0)
  buttons.forEach((b,i)=>b.addEventListener('click',()=>select(i)))
  function point(x,y) {
    tx=clamp(x)
    ty=clamp(y)
    dirty=true
    canvas.setAttribute('aria-valuenow',String(Math.round(tx*100)))
  }
  function probe(event) {
    const box=canvas.getBoundingClientRect()
    point((event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height)
  }
  canvas.addEventListener('pointermove',probe)
  canvas.addEventListener('pointerdown',probe)
  canvas.addEventListener('keydown',e=>{
    const next={ArrowLeft:tx-.05,ArrowRight:tx+.05,ArrowUp:tx+.05,ArrowDown:tx-.05,Home:0,End:1}[e.key]
    if (next===undefined) return
    e.preventDefault()
    e.stopPropagation()
    point(next,ty)
  })
  return (now,dt,progress)=>{
    const w=canvas.clientWidth,h=canvas.clientHeight
    const dpr=min(devicePixelRatio,2,sqrt(1700000/(w*h)))
    if (!w || !h) return
    // Navigation must still reach the end stops if painting is unavailable.
    if(reel){
      const phase=reel.frame(dt,state.reduced)
      if(phase!==s.phase)dirty=true
      s.phase=phase
    }
    // Both instruments mix offset radial gradients and hundreds of fine
    // strokes. Avoid a first-use GPU pipeline stall during their reveal.
    const cpu=id==='syzygy'||id==='culture'
    const c=cpu ? canvas.getContext('2d',{willReadFrequently:true}) : canvas.getContext('2d')
    if (!c) return
    if (s.w!==w || s.h!==h || canvas.width!==Math.round(w*dpr)) {
      canvas.width=Math.round(w*dpr)
      canvas.height=Math.round(h*dpr)
      s.w=w
      s.h=h
      dirty=true
    }
    const frozen=state.reduced || (id==='relief' && s.k<3) || (id==='prism' && s.phase===1)
    if (frozen && !dirty && s.t===0 && s.x===tx && s.y===ty) return
    dirty=false
    const settled=Math.abs(s.x-tx)+Math.abs(s.y-ty)<.0005
    const ease=state.reduced || settled ? 1:1-exp(-dt*13)
    s.x=mix(s.x,tx,ease)
    s.y=mix(s.y,ty,ease)
    s.t=frozen ? 0:now*.001+(progress-.5)*1.84
    c.save()
    c.scale(dpr,dpr)
    c.clearRect(0,0,w,h)
    paint(c,s)
    c.restore()
  }
}

export function mountPhenomena(parent,state) {
  const views = new Map(plates.map(p=>[p.id,instrument(parent,p,state)]))
  return (now,dt,visibleId,progress)=>views.get(visibleId)?.(now,dt,progress)
}
