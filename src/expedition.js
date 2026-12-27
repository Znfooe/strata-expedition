import { createAtlas } from './atlas.js'
import { logbook } from './logbook.js'
import { fit,terrain,createReceiver,signalAt } from './instruments.js'
import { clamp } from './motion.js'
import { gallery } from './exhibits.js'

export function expedition(state,mask,scroll,active) {
  const get=id=>document.getElementById(id)
  const stage=get('stage')
  const atlas=get('atlas'), receiver=get('receiver'), notes=get('notes')
  const book=logbook(state,mask)
  const orbit=createAtlas(atlas,state)
  const radio=createReceiver(receiver)
  const mesh=get('terrain')
  const read=get('read')
  let lastDraw=-100, prevFreq, prevY, regions, update=true
  read.onclick=()=>{
    scroll.stop()
    book.open(active()*2,read)
  }

  const works=gallery(state)
  const routes=[stage,atlas,notes,receiver,...works.rooms]
  function layout(){
    const pos=scrollY
    const h=innerHeight
    const measure=el=>{
      const r=el.getBoundingClientRect()
      return {visible:r.top<h && r.bottom>0,top:r.bottom>r.top?r.top:Infinity,progress:clamp((h-r.top)/(h+r.height),0,1)}
    }
    const areas=routes.map(measure)
    regions={areas}
    prevY=pos
    update=false
  }
  function refresh(){
    book.refresh()
    prevFreq=null
    update=true
  }
  window.addEventListener('resize',refresh)
  function frame(now,dt,preparing=false) {
    const refreshAll=update || preparing
    if (update || prevY!==scrollY) layout()
    const {areas}=regions
    if (areas[1].visible && (!state.menu || preparing)) orbit(now,dt,1)
    book.frame(now,areas[2].visible)
    if(!state.menu||preparing) {
      for(let i=4;i<areas.length;i++){
        const a=areas[i]
        if(a.visible)works.frame(now,dt,routes[i],a.progress,refreshAll)
      }
    }
    state.radio=null
    if (areas[3].visible && (!state.menu || preparing)) {
      const f=radio.frequency
      state.radio={frequency:f,strength:signalAt(f).power}
      if (prevFreq!==f || (!state.reduced && now-lastDraw>48)) {
        fit(mesh,1400)
        terrain(mesh,f,state.reduced?0:now/1000)
        lastDraw=now
        prevFreq=f
      }
    }
    return !state.below
  }
  function prepare() {
    // Paint the newly laid out page before the compositor uncovers it.
    refresh()
    frame(performance.now(),0,true)
  }
  return {frame,refresh,prepare,warm:orbit.warm,prime:works.prime,rooms:works.rooms,closeReader:book.close}
}
