import {wheelGain} from './wheel.js'

// An exhibit can borrow vertical navigation. Only a *new* gesture, after
// the final frame has landed, may hand control back to the gallery.
const reels=new WeakMap()
const prompts={
  culture:'Scroll through stages',
  alloy:'Scroll through materials',
  echoes:'Scroll through forms'
}
export function advanceReel(room,dir,pixels=120,continuation=false,gain=1){
  // Apply gain after the cap so large wheel events also travel half as far.
  return reels.get(room)?.(dir,Math.min(160,pixels)*gain,continuation) ?? false
}

// Only a continuous reel consumes distance before a discrete step is due.
export function scrubReel(room,dir,pixels,continuation=false){
  return room.id==='prism' && advanceReel(room,dir,pixels,continuation,wheelGain)
}

export function mountReel(room,select,count=4){
  const prompt=prompts[room.id]
  const stepped=!!prompt
  if(!stepped && room.id!=='prism')return undefined
  const guide=room.querySelector('.ph-guide,.reel-guide')
  let value=0, start=0, target=0, elapsed=0, shown=-1
  const end=stepped?count-1:1
  let input
  guide.innerHTML='<span></span><output></output>'
  const hint=guide.firstElementChild
  const output=guide.querySelector('output')
  if(!stepped){
    input=document.createElement('input')
    Object.assign(input,{id:'assembly',type:'range',min:'0',max:'100',value:'0'})
    input.setAttribute('aria-label','Assemble the portrait')
    input.addEventListener('input',()=>seek(Number(input.value)/100))
    guide.append(input)
    output.setAttribute('aria-live','off')
    drawGauge()
  }

  function drawGauge(){
    const pct=value===0||value===1?value*100:Math.max(1,Math.min(99,Math.round(value*100)))
    if(shown===pct)return
    shown=pct
    room.dataset.assembled=String(pct)
    hint.textContent=pct===100?'Scroll back to scatter':'Scroll to assemble'
    output.textContent=pct+'%'
    guide.style.setProperty('--filled',pct+'%')
  }
  function seek(next){
    if(next===target)return
    start=value
    elapsed=0
    target=next
    if(!stepped)input.value=String(Math.round(target*100))
  }
  function choose(i){
    if(!stepped)return
    seek(i)
    room.dataset.stage=String(i+1)
    room.style.setProperty('--stage',String(i))
    output.textContent='0'+(i+1)+' / 0'+count
    hint.textContent=i===end?'Scroll up to reverse':prompt
    guide.classList.toggle('reverse',i===end)
  }

  reels.set(room,(dir,pixels,continuation)=>{
    if(stepped && continuation)return true
    const next=stepped?Math.max(0,Math.min(end,target+dir)):
      Math.max(0,Math.min(480,target*480+dir*pixels))/480
    if(next===target)return continuation || value!==target
    if(stepped)select(next)
    else seek(next)
    return true
  })
  function frame(dt,reduced){
    if(value!==target){
      elapsed+=dt
      const p=reduced?1:Math.min(1,elapsed/(stepped ? .38 : .32))
      const ease=stepped?p*p*(3-2*p):1-(1-p)**3
      value=p===1?target:start+(target-start)*ease
      if(!stepped)drawGauge()
    }
    return value
  }
  return {choose,frame}
}
