import { notes } from './archive.js'
import { drawStudy,fit } from './instruments.js'
import { clamp } from './motion.js'
import { unfold } from './unfold.js'

function artwork(note) {
  if (note.image) {
    const img=new Image()
    img.loading='lazy'
    img.src='/'+note.image+'.webp'
    img.alt=note.alt
    return img
  }
  const canvas=document.createElement('canvas')
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',note.alt)
  return canvas
}

export function logbook(state,mask) {
  const journal=document.getElementById('journal')
  const reader=/** @type {HTMLDialogElement} */(document.getElementById('reader'))
  const get=s=>reader.querySelector(s)
  const folio=get('#folio')
  const cursor=document.getElementById('cursor')
  let active=0, origin, source, page, motion, closing, turning, last=-100, dirty=true
  const exhibits=notes.map((note,i)=>{
    const button=document.createElement('button')
    button.className='exhibit'
    button.setAttribute('aria-haspopup','dialog')
    button.innerHTML='<span class="mount"></span><span class="caption"><strong>'+note.title+
      '</strong><span>Day '+note.day+'</span></span>'
    const media=artwork(note)
    const mount=button.firstElementChild
    mount.append(media,document.querySelector('#next svg').cloneNode(true))
    journal.append(button)
    button.onclick=()=>open(i,button)
    return {button,mount,media,note}
  })
  new ResizeObserver(()=>{ dirty=true }).observe(journal)

  function show(i) {
    active=(i+notes.length)%notes.length
    const note=notes[active]
    // Only borrow the clicked print. Neighbouring thumbnails stay visible
    // behind the returning sheet, even after navigating to another entry.
    page=source?.shared && source.note===note ? source.media : artwork(note)
    folio.replaceChildren(page)
    get('#reading-title').textContent=note.title
    get('.eyebrow').textContent='Day '+note.day+'  /  '+note.place
    get('#prose').replaceChildren(...note.paragraphs.map(text=>{
      const p=document.createElement('p')
      p.textContent=text
      return p
    }))
    get('.paging span').textContent='0'+(active+1)+' / 06'
    reader.scrollTop=0
    get('.reading').scrollTop=0
    dirty=true
  }
  async function flip(step) {
    if(motion)await motion.done
    if(closing)return
    const el=get('article')
    const opts={duration:155,easing:'ease-out'}
    await el.animate({opacity:[1,0]},opts).finished
    show(active+step)
    await el.animate({opacity:[0,1]},opts).finished
  }
  function turn(step) {
    if(!turning && !closing)turning=flip(step).finally(()=>{turning=null})
    return turning
  }
  function travel(entering) {
    if(!source)return mask(reader,entering)
    motion=unfold(reader,source,entering,!source.shared || state.reduced)
    return motion.done.then(()=>{motion=null})
  }
  async function open(i,button) {
    if (state.menu) return
    origin=button
    const fromGrid=button===exhibits[i].button
    source=fromGrid?{...exhibits[i],shared:!state.reduced}:null
    reader.classList.toggle('from-right',fromGrid && i%2===1)
    if(source?.shared)source.zoom=getComputedStyle(source.media).scale
    state.menu=true
    show(i)
    reader.showModal()
    reader.scrollTop=get('.reading').scrollTop=0
    reader.append(cursor)
    get('#return').focus({preventScroll:true})
    await travel(true)
  }
  async function leave(){
    // A reversed opening ends at the sampled hover zoom, not the resting
    // crop. Hold it while ownership (and the :hover hit target) changes.
    const held=motion && source.shared && source.media instanceof HTMLImageElement
    if(motion){
      motion.reverse()
      await motion.done
    }else{
      if(turning)await turning
      if(source?.shared && source.media.parentNode!==folio)folio.append(source.media)
      await travel(false)
    }
    if(held)source.media.style.scale=source.zoom
    if(source?.shared)source.mount.prepend(source.media)
    folio.replaceChildren()
    reader.close()
    document.body.append(cursor)
    state.menu=false
    origin.focus({preventScroll:true})
    if(held){
      // Commit the matching first frame before yielding to the CSS transition.
      void source.media.offsetWidth
      source.media.style.removeProperty('scale')
    }
    dirty=true
    closing=null
  }
  function close(){
    if(!reader.open)return
    closing??=leave()
    return closing
  }
  get('#earlier').onclick=()=>turn(-1)
  get('#later').onclick=()=>turn(1)
  get('#return').onclick=close
  reader.oncancel=e=>{ e.preventDefault(); close() }
  reader.onkeydown=e=>{
    // A second native cancel can be non-cancelable; don't let it dismiss
    // the top layer while the print is still returning to the grid.
    if(e.key==='Escape'){
      e.preventDefault()
      close()
    }else if(e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault()
      turn(e.key==='ArrowRight'?1:-1)
    }
  }
  function frame(time,visible) {
    if (!visible && !reader.open) return
    if (!dirty && (state.reduced || (!motion && time-last<45))) return
    const t=state.reduced?0:time/1000
    if (reader.open) {
      if (page instanceof HTMLCanvasElement) {
        fit(page,1050)
        drawStudy(page,notes[active].diagram,t)
      }
      if (folio.childElementCount>1 && source.media instanceof HTMLCanvasElement) {
        fit(source.media,1050)
        drawStudy(source.media,source.note.diagram,t)
      }
    }
    if (visible && (!reader.open || motion)) {
      exhibits.forEach(({button,media},i)=>{
        if(media.parentNode===folio)return
        const rect=button.getBoundingClientRect()
        if(!state.reduced && (rect.top>innerHeight+90 || rect.bottom<0)) return
        const p=state.reduced?1:clamp((innerHeight-rect.top)/(innerHeight*.32),0,1)
        button.style.setProperty('--trim',((1-p)**3*55)+'%')
        if (media instanceof HTMLCanvasElement) {
          fit(media,850)
          drawStudy(media,notes[i].diagram,t)
        } else {
          const y=state.reduced?0:clamp((rect.top+rect.height*.5)/innerHeight-.5,-1,1)*7
          media.style.setProperty('--shift',y+'%')
        }
      })
    }
    dirty=false
    last=time
  }
  return {open,close,frame,refresh:()=>{motion?.finish();dirty=true}}
}
