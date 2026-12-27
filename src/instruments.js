import { channels } from './archive.js'
import { clamp } from './motion.js'

// Each trace is a projection of a moving orbit, an ice pressure front or
// a phase-space return. All curves are drawn in a unit square, not sprites.
export function drawStudy(canvas,id,time) {
  const ctx=canvas.getContext('2d')
  const w=canvas.width, h=canvas.height, size=Math.min(w,h)
  ctx.fillStyle=['#d2d6d6','#0b252b','#140f0c'][id]
  ctx.fillRect(0,0,w,h)
  ctx.save()
  ctx.translate(w/2,h/2)
  ctx.scale(size,size)
  ctx.lineWidth=.00125
  if (id===0) {
    ctx.rotate(-.54)
    for(let i=0;i<121;i++) {
      const f=i/120, tilt=.21*Math.cos(2*f+time*.35)
      ctx.beginPath()
      ctx.ellipse(0,0,.21+.52*f,.045+.27*f,tilt,0,2*Math.PI)
      ctx.strokeStyle=i%18===0?'#f54e0b':'rgba(11,26,45,.66)'
      ctx.stroke()
    }
    ctx.fillStyle='#fa5811'
    ctx.beginPath()
    ctx.arc(.4*Math.cos(time*.37),.19*Math.sin(time*.37),.028,0,Math.PI*2)
    ctx.fill()
  } else if(id===1) {
    for(let n=0;n<108;n++) {
      const f=n/108
      ctx.beginPath()
      for(let i=-160;i<=160;i++) {
        const x=i/150
        const y=.17*Math.sin(x*5+time*.55+f*2)+.117*Math.cos(x*11-f*3+time*.21)+.55*(f-.5)
        ctx.lineTo(x,y)
      }
      ctx.strokeStyle='rgba(142,255,234,'+(.28+f*.63)+')'
      ctx.stroke()
    }
  } else {
    ctx.rotate(time*.05)
    for(let n=0;n<95;n++) {
      const f=n/95
      ctx.beginPath()
      for(let i=0;i<=240;i++) {
        const a=i*Math.PI/120
        const r=.27+.12*f+.12*Math.cos(3*a+2*Math.PI*f+time*.31)
        ctx.lineTo(r*Math.cos(a),r*Math.sin(a))
      }
      ctx.strokeStyle='rgba(255,'+Math.round(90+120*f)+',62,.85)'
      ctx.stroke()
    }
  }
  ctx.restore()
}

export function fit(canvas, max = 1200) {
  const scale=Math.min(devicePixelRatio,1.6,max/Math.max(canvas.clientWidth,1))
  const w=Math.max(1,Math.round(canvas.clientWidth*scale))
  const h=Math.max(1,Math.round(canvas.clientHeight*scale))
  if (w!==canvas.width || h!==canvas.height) {
    canvas.width=w
    canvas.height=h
  }
}

export function signalAt(freq) {
  const distance = channels.map(c=>Math.abs(c.mhz-freq))
  const d = Math.min(...distance)
  return { index:d<.16?distance.indexOf(d):-1, power:Math.exp(-d*1.85) }
}

// Depth-sorted oscillograms. Phase, sharpness and amplitude derive from
// the dial, so finding a station physically rebuilds the ridgeline.
export function terrain(canvas,freq,time) {
  const ctx=canvas.getContext('2d')
  const width=canvas.width,height=canvas.height
  const {power}=signalAt(freq)
  const phase=time*.4+(freq-88)*.74
  ctx.clearRect(0,0,width,height)
  const rows=78, samples=200
  ctx.lineWidth=Math.max(.8,width/1500)
  for(let n=0;n<rows;n++) {
    const z=n/(rows-1)
    const falloff=Math.sin(Math.PI*z)
    ctx.beginPath()
    ctx.moveTo(-1,height)
    for(let i=0;i<=samples;i++) {
      const x=i/samples
      const center=.72+.14*Math.cos(phase*.25+z*4)
      const dx=x-center
      const peak=Math.exp(-dx*dx*18)*Math.exp(-Math.pow((z-.36)*4,2))
      const fold=Math.sin(x*13+2*z+phase)+.52*Math.cos(31*x-6*z+phase*.8)
      const radio=Math.sin(x*(freq-76)*4+z*30+phase)*Math.sin(x*40-z*12)
      const rise=peak*(.21+.19*power)+.045*fold + (.025+.039*peak)*radio*(1-.77*power)
      const y=.40+z*.63-rise*falloff-.065*Math.sin(x*8+phase*.4+z*6)
      ctx.lineTo(x*width,y*height)
    }
    ctx.lineTo(width+1,height)
    ctx.closePath()
    ctx.fillStyle='#070b10'
    ctx.fill()
    ctx.strokeStyle='rgba(255,'+Math.round(80+106*power+55*falloff)+',64,'+(.16+.75*falloff)+')'
    ctx.stroke()
  }
}

export function createReceiver(section) {
  const query=selector=>section.querySelector(selector)
  const dial=query('#tune'), scale=query('.scale'), recovered=new Set()
  let frequency=0
  const bars=Array.from({length:101},(_,i)=>{
    const bar=document.createElement('i')
    const freq=88+i*.2
    bar.style.height=(10+signalAt(freq).power*45+(i%10===0?10:0))+'px'
    scale.append(bar)
    return bar
  })
  const presets=channels.map(({mhz},i)=>{
    const b=document.createElement('button')
    b.textContent='0'+(i+1)
    b.setAttribute('aria-label','Tune to '+mhz+' MHz')
    b.onclick=()=>tune(mhz)
    query('#channels').append(b)
    return b
  })
  function tune(f) {
    frequency=clamp(f,88,108)
    dial.value=frequency.toFixed(1)
    const {index}=signalAt(frequency)
    const value=frequency.toFixed(1)+' MHz'
    dial.setAttribute('aria-valuetext',value)
    query('#mhz').textContent=value
    query('.pointer').style.left=(frequency-88)*5+'%'
    bars.forEach((bar,i)=>bar.classList.toggle('lit',Math.abs(88+i*.2-frequency)<.5))
    if(index>=0) recovered.add(index)
    presets.forEach((button,i)=>{
      button.classList.toggle('heard',recovered.has(i))
      button.setAttribute('aria-pressed',String(i===index))
    })
    query('#count').textContent='Recovered '+recovered.size+' / 3'
    query('#transcript').textContent=index<0?'Drag the dial to a peak to recover a transmission.':channels[index].message
    if(recovered.size===3) document.getElementById('epilogue').textContent=
      'Day 14. Two sets of tracks came down the ridge. This time, they were side by side.'
  }
  dial.oninput=()=>tune(Number(dial.value))
  query('#seek').onclick=()=>{
    const unplayed=channels.filter((_,i)=>!recovered.has(i))
    const list=unplayed.length?unplayed:channels
    tune((list.find(c=>c.mhz>frequency+.16) || list[0]).mhz)
  }
  tune(Number(dial.value))
  return { get frequency(){return frequency} }
}
