// Masks describe the *outgoing* print. Keep the same number of vertices
// at each sample so the compositor can interpolate the moving boundary.
function sweep(phase, vertical, backwards, teeth) {
  const points = []
  const point = (x,y) => {
    const u = backwards ? 100-x : x
    points.push(vertical ? y+'% '+u+'%' : u+'% '+y+'%')
  }
  for(let i=0;i<=24;i++) {
    const crest = teeth ? (i%2 ? 14:-14) : 8*Math.sin(i*.39 + phase*4)
    point(phase*100 + crest*Math.sin(phase*Math.PI),100*i/24)
  }
  point(100,100)
  point(100,0)
  return 'polygon('+points.join(',')+')'
}

// The shutter leaves are joined along the top edge, so the single polygon
// can expose the next image through a dozen independently sized slits.
function blinds(phase,backwards) {
  const points = []
  for(let i=0;i<12;i++) {
    const left=i*100/12, right=(i+1)*100/12
    const wave=Math.max(0,Math.min(1,phase*1.42-.42*(backwards ? 11-i:i)/11))
    const x=backwards ? left : left+wave*(right-left)
    const end=backwards ? right-wave*(right-left) : right
    points.push(x+'% 0%',x+'% 100%',end+'% 100%',end+'% 0%')
  }
  return 'polygon('+points.join(',')+')'
}

// Only these known Canvas 2D renderers may be copied. Alloy and Echoes
// interpolate their own geometry and need their WebGL surfaces untouched.
const masks = {
  signals:(p,b)=>sweep(p,false,b,false),
  relief:(p,b)=>sweep(p,true,b,false),
  deflection:blinds,
  syzygy:(p,b)=>'circle('+((1-p)*145)+'% at '+(b?0:100)+'% 50%)',
  corridor:p=>'circle('+((1-p)*72)+'% at 50% 50%)',
  culture:p=>'ellipse('+((1-p)*80)+'% '+((1-p*p)*80)+'% at 50% 50%)',
  prism:(p,b)=>sweep(p,false,b,true),
  drift:(p,b)=>sweep(p,true,!b,false),
  horizon:p=>'inset(0% '+p*50+'%)',
  chart:(p,b)=>'inset(0% '+(b?p*100:0)+'% 0% '+(b?0:p*100)+'% round 48%)',
  moire:(p,b)=>sweep(p,true,b,true)
}

function capture(section) {
  const source=section.querySelector('canvas')
  if (!source?.clientWidth || !source.width || !source.height) return null
  const plate=document.createElement('canvas')
  plate.width=source.width
  plate.height=source.height
  const ctx=plate.getContext('2d')
  if (!ctx?.drawImage) return null
  try {
    ctx.drawImage(source,0,0)
  } catch {
    // A lost backing store must not prevent the selection itself.
    return null
  }
  // Some renderers only draw fine strokes; cover the new image behind
  // the unpainted pixels with the same paper as the station.
  plate.style.backgroundColor=getComputedStyle(section).backgroundColor
  return plate
}

function play(target,frames,duration,delay=0,fill='backwards') {
  const easing=fill==='both' ? 'cubic-bezier(.3,.2,.18,1)' : 'cubic-bezier(.2,.8,.2,1)'
  return target.animate(frames,{duration,delay,fill,easing})
}

export function selection(section,state,apply) {
  let selected=0
  let stop
  const mask=masks[section.id]
  const shutter=section.querySelector('.blades')
  const caption=section.querySelector('.ph-reading,.detail')
  return i=>{
    if (selected===i) return
    const backwards=i<selected
    selected=i
    stop?.()
    const motion=!state.reduced && !!section.animate
    const cover=motion ? (shutter ? shutter.cloneNode(true) : mask && capture(section)) : null

    // Commit synchronously: focus, pressed states, live text and the next
    // draw must never wait for a previous animation to settle.
    apply(i)
    if (!section.animate) return
    const effects=[]
    if (cover) {
      cover.setAttribute('aria-hidden','true')
      cover.inert=true
      cover.style.pointerEvents='none'
      const original=shutter || section.querySelector('canvas')
      original.after(cover)
      if (shutter) {
        const leaves=cover.children
        for(let j=0;j<leaves.length;j++) {
          const delay=(backwards ? leaves.length-j-1 : j)*4
          leaves[j].style.transformOrigin=backwards?'left':'right'
          effects.push(play(leaves[j],{scale:['1 1','0 1']},198,delay,'both'))
        }
      } else {
        const clipPath=[0,.25,.5,.75,1].map(p=>mask(p,backwards))
        // Keep the old image intact for one paint while the host renders
        // the new reading, even on a throttled canvas.
        effects.push(play(cover,{clipPath},300,16,'both'))
      }
    }
    if (caption && section.id!=='mail') {
      if (motion) {
        effects.push(play(caption,{
          clipPath:['inset(0% 0% 100%)','inset(0% 0% 0%)'],
          translate:['0 .85em','0 0']
        },282,24))
      } else {
        effects.push(play(caption,{opacity:[.68,1]},150))
      }
    }
    // Capture this invocation's own nodes; late cancellation callbacks
    // can never remove the next invocation's overlay.
    const release=()=>cover?.remove()
    const cancel=()=>{
      effects.forEach(effect=>effect?.cancel?.())
      release()
    }
    stop=cancel
    Promise.allSettled(effects.map(effect=>effect?.finished)).then(()=>{
      release()
      if (stop===cancel) stop=undefined
    })
  }
}
