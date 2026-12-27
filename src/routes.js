import {advanceReel,scrubReel} from './reels.js'
import {wheelGain,wheelPixels} from './wheel.js'

const paths={stage:'journey',atlas:'atlas',notes:'field-notes',receiver:'receiver'}
const labels={stage:'Journey',atlas:'Atlas',notes:'Field notes',receiver:'Receiver'}
const digits=n=>String(n).padStart(2,'0')
const ease='cubic-bezier(.2,.8,.2,1)'

// Match the vertices throughout the reveal. The aperture is on the
// incoming work itself, not a screenshot, solid flash or intermediate page.
export function shutter(i,direction){
  const forward=direction>0
  const type=i%4
  if(type===0){
    const centre=forward?'72% 36%':'28% 64%'
    return [0,160].map(r=>'circle('+r+'% at '+centre+')')
  }
  const polygon=points=>'polygon('+points.map(([x,y])=>
    (forward?x:100-x)+'% '+(forward?y:100-y)+'%').join(',')+')'
  if(type===1)return [130,0].map(y=>polygon([[0,100],[0,y],[100,y-28],[100,100]]))
  // A jagged horizontal tear or a stepped folding screen.
  return [0,1].map(p=>{
    const pts=[[0,0]]
    const n=type===2?14:7
    for(let i=0;i<n;i++){
      const x=(p?111:-13)+(type===2?(i%2)*12:Math.sin(i*1.1)*10)
      pts.push([x,100*i/n])
      if(type===3)pts.push([x,100*(i+1)/n])
    }
    pts.push([p?110:-10,100],[0,100])
    return polygon(pts)
  })
}

function wheelNavigation(enabled,current,edge,vertical){
  const threshold=44
  let burst
  const reset=()=>{burst=null}
  // Canvas controls consume arrow keys locally, before they can bubble.
  window.addEventListener('keydown',reset,true)
  for(const event of ['pointerdown','touchstart','blur','resize']){
    window.addEventListener(event,reset,{passive:true})
  }
  window.addEventListener('wheel',e=>{
    const delta=wheelPixels(e)
    if(e.ctrlKey||e.defaultPrevented||!delta)return reset()
    const dir=Math.sign(delta), amount=Math.abs(delta), now=e.timeStamp
    // Keep a consumed gesture locked through the reveal, even if inertia
    // continues sending events while the destination is being mounted.
    const tail=burst?.locked&&burst.dir===dir&&now-burst.stamp<=175
    if(tail)burst.stamp=now
    if(!enabled()||!edge(dir)){
      if(!tail)reset()
      return
    }
    if(e.cancelable)e.preventDefault()
    const room=current()
    if(tail){
      if(room===burst.room)scrubReel(room,dir,amount,true)
      return
    }
    if(!burst||burst.locked||burst.room!==room||burst.dir!==dir||now-burst.stamp>1000){
      burst={room,dir,stamp:now,distance:0,effort:0,locked:false}
    }
    burst.stamp=now
    burst.distance+=amount
    // One 100–120px mouse notch used to be enough for a whole step.
    // Cap its contribution before scaling; finer trackpad deltas add up.
    burst.effort+=Math.min(amount,threshold)*wheelGain
    if(burst.distance>=threshold&&scrubReel(room,dir,burst.distance)){
      burst.locked=true
    } else if(burst.effort>=threshold){
      burst.locked=true
      vertical(dir)
    }
  },{passive:false})
  return ()=>{if(!burst?.locked)reset()}
}

function gestures(move,enabled,current){
  const atTop=()=>scrollY<2
  const atBottom=()=>scrollY+innerHeight>=document.documentElement.scrollHeight-2
  const edge=dir=>dir>0?atBottom():atTop()
  let start
  const vertical=dir=>{if(!advanceReel(current(),dir))move(dir)}
  window.addEventListener('keydown',e=>{
    if(!enabled()||e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.repeat||e.target instanceof HTMLInputElement)return
    const step={ArrowLeft:-1,ArrowRight:1,Home:-Infinity,End:Infinity,
      ArrowUp:-1,ArrowDown:1,PageUp:-1,PageDown:1}[e.key]
    if(!step)return
    const axis=/Up|Down/.test(e.key)
    if(axis&&!edge(step))return
    e.preventDefault()
    if(axis)vertical(step)
    else move(step)
  })
  window.addEventListener('touchstart',e=>{
    start=null
    if(!enabled()||e.touches.length!==1)return
    // A range may already have sought at touchstart. Do not count its
    // release as a second adjustment, or a swipe to a different exhibit.
    if(e.target instanceof Element && e.target.closest('input,button'))return
    const touch=e.touches[0]
    start={x:touch.clientX,y:touch.clientY,top:atTop(),end:atBottom(),
      free:!(e.target instanceof Element && e.target.closest('canvas'))}
  },{passive:true})
  window.addEventListener('touchcancel',()=>{start=null},{passive:true})
  window.addEventListener('touchend',e=>{
    const a=start
    start=null
    if(!a||!enabled()||e.touches.length||!e.changedTouches.length)return
    const dx=a.x-e.changedTouches[0].clientX,dy=a.y-e.changedTouches[0].clientY
    if(Math.abs(dx)>Math.abs(dy)){
      if(a.free&&Math.abs(dx)>65)move(Math.sign(dx))
    } else if(Math.abs(dy)>62&&(dy>0?a.end:a.top))vertical(Math.sign(dy))
  },{passive:true})
  return wheelNavigation(enabled,current,edge,vertical)
}

export function routeDeck(rooms,state,scroll,visit,prepare,locked) {
  const get=id=>document.getElementById(id)
  const pages=[get('journey'),get('atlas'),get('notes'),get('radio-page'),get('exhibits')]
  const top=[...document.querySelectorAll('.routes button')]
  const header=get('mast')
  const prev=get('room-prev'), next=get('room-next')
  const names=rooms.map(r=>r.querySelector('h2').textContent)
  const ids=rooms.map(r=>r.id)
  const count=rooms.length
  let selected=0
  const at=i=>(i+count)%count
  const isRoom=id=>ids.includes(id)
  const parse=hash=>{
    const slug=hash.replace(/^#\//,'')
    if(slug==='exhibits')return ids[0]
    const station=ids.find(id=>slug==='exhibits/'+id)
    return station||Object.keys(paths).find(id=>paths[id]===slug)||'stage'
  }
  const url=id=>'#/'+(paths[id]||'exhibits/'+id)
  function resolve(){
    const id=parse(location.hash)
    if(location.hash!==url(id))history.replaceState(null,'',url(id))
    return id
  }
  function record(id,push){
    // Only a click still departing its original history entry may push.
    // Back/Forward may already have moved the URL during the reveal.
    const atOrigin=!state.route || location.hash===url(state.route)
    if(push && atOrigin && location.hash!==url(id))history.pushState(null,'',url(id))
    document.title=(labels[id]||names[ids.indexOf(id)])+' · STRATA'
  }
  const markers=rooms.map((room,i)=>{
    const button=document.createElement('button')
    button.setAttribute('aria-label',digits(i+1)+' '+names[i])
    button.title=names[i]
    button.onclick=()=>visit(room.id)
    get('meter').append(button)
    return button
  })
  function meter(i){
    selected=i
    get('ordinal').textContent=digits(i+1)
    prev.querySelector('span').textContent=names[at(i-1)]
    next.querySelector('span').textContent=names[at(i+1)]
    markers.forEach((b,j)=>{
      if(i===j)b.setAttribute('aria-current','step')
      else b.removeAttribute('aria-current')
      b.classList.toggle('passed',j<i)
    })
  }
  function step(by,wrap=false){
    let i=selected+by
    if(!Number.isFinite(i))i=by<0?0:count-1
    if(wrap)i=at(i)
    if(ids[i]&&i!==selected)visit(ids[i])
  }
  prev.onclick=()=>step(-1,true)
  next.onclick=()=>step(1,true)
  const clearPendingWheel=gestures(step,()=>isRoom(state.route)&&!locked()&&!state.menu,()=>rooms[selected])
  function show(id,push){
    clearPendingWheel()
    const index=isRoom(id)?4:Object.keys(paths).indexOf(id)
    const returning=state.below&&index===0
    if(!state.below&&index>0)scroll.pin(false)
    record(id,push)
    state.route=id
    state.below=index>0
    state.exit=0
    pages.forEach((el,i)=>{el.hidden=i!==index})
    rooms.forEach(el=>{el.hidden=el.id!==id})
    window.scrollTo(0,0)
    if(returning)scroll.pin(true)
    if(index===4)meter(ids.indexOf(id))
    header.dataset.region=id
    header.dataset.tone=get(id).dataset.tone||''
    header.classList.toggle('scrolled',state.below)
    const destination=isRoom(id)?ids[0]:id
    top.forEach(b=>{
      if(b.getAttribute('data-to')===destination)b.setAttribute('aria-current','page')
      else b.removeAttribute('aria-current')
    })
  }

  async function reveal(id,push){
    const to=ids.indexOf(id)
    if(to===selected)return
    const direction=to===at(selected+1)?1:to===at(selected-1)?-1:Math.sign(to-selected)
    const from=rooms[selected], incoming=rooms[to]
    from.inert=true
    incoming.inert=true
    incoming.classList.add('arriving')
    incoming.hidden=false
    const animations=[]
    const animate=(el,frames,duration)=>{
      const a=el.animate(frames,{duration,easing:ease,fill:'both'})
      animations.push(a)
    }
    try {
      // Force both layouts and the new canvas before unveiling a single pixel.
      prepare()
      if(state.reduced)animate(incoming,{opacity:[0,1]},180)
      else {
        animate(incoming,{clipPath:shutter(to,direction)},520)
        animate(incoming.querySelector('h2'),{translate:[direction*8+'vw 0','0 0']},490)
        animate(from.querySelector('h2'),{translate:['0 0',-direction*5+'vw 0']},380)
        animate(get('ordinal'),{translate:[direction*12+'px 0','0 0'],opacity:[.2,1]},310)
      }
      meter(to)
      await Promise.allSettled(animations.map(a=>a.finished))
    } finally {
      show(id,push)
      incoming.classList.remove('arriving')
      from.inert=incoming.inert=false
      animations.forEach(a=>a.cancel?.())
      prepare()
      incoming.focus({preventScroll:true})
    }
  }
  return {parse,resolve,show,reveal,isRoom,url,get current(){return ids[selected]}}
}
