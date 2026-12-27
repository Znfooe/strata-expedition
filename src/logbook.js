import { notes } from './archive.js'
import { drawStudy,fit } from './instruments.js'
import { clamp } from './motion.js'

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
  const cursor=document.getElementById('cursor')
  let active=0, origin, page, changing=false, last=-100, dirty=true
  const exhibits=notes.map((note,i)=>{
    const button=document.createElement('button')
    button.className='exhibit'
    button.setAttribute('aria-haspopup','dialog')
    button.innerHTML='<span class="mount"></span><span class="caption"><strong>'+note.title+
      '</strong><span>Day '+note.day+'</span></span>'
    const media=artwork(note)
    button.firstElementChild.append(media,document.querySelector('#next svg').cloneNode(true))
    journal.append(button)
    button.onclick=()=>open(i,button)
    return {button,media}
  })
  new ResizeObserver(()=>{ dirty=true }).observe(journal)

  function show(i) {
    active=(i+notes.length)%notes.length
    const note=notes[active]
    page=artwork(note)
    get('#folio').replaceChildren(page)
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
  async function turn(step) {
    if (changing) return
    changing=true
    const el=get('article')
    const opts={duration:155,easing:'ease-out'}
    await el.animate({opacity:[1,0]},opts).finished
    show(active+step)
    await el.animate({opacity:[0,1]},opts).finished
    changing=false
  }
  async function open(i,button) {
    if (state.menu) return
    origin=button
    state.menu=true
    show(i)
    reader.showModal()
    reader.append(cursor)
    get('#return').focus({preventScroll:true})
    await mask(reader,true)
  }
  async function close(){
    if(!reader.open) return
    await mask(reader,false)
    reader.close()
    document.body.append(cursor)
    state.menu=false
    origin.focus({preventScroll:true})
  }
  get('#earlier').onclick=()=>turn(-1)
  get('#later').onclick=()=>turn(1)
  get('#return').onclick=close
  reader.oncancel=e=>{ e.preventDefault(); close() }
  reader.onkeydown=e=>{
    if(e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault()
      turn(e.key==='ArrowRight'?1:-1)
    }
  }
  function frame(time,visible) {
    if (!visible && !reader.open) return
    if (!dirty && (state.reduced || time-last<45)) return
    const t=state.reduced?0:time/1000
    if (reader.open) {
      if (page instanceof HTMLCanvasElement) {
        fit(page,1050)
        drawStudy(page,notes[active].diagram,t)
      }
    } else {
      exhibits.forEach(({button,media},i)=>{
        const rect=button.getBoundingClientRect()
        if(!state.reduced && (rect.top>innerHeight+90 || rect.bottom<0)) return
        const p=state.reduced?1:clamp((innerHeight-rect.top)/(innerHeight*.32),0,1)
        button.style.setProperty('--trim',((1-p)**3*55)+'%')
        if (media instanceof HTMLCanvasElement) {
          fit(media,850)
          drawStudy(media,notes[i].diagram,t)
        } else {
          const y=state.reduced?0:clamp((rect.top+rect.height*.5)/innerHeight-.5,-1,1)*7
          media.style.translate='0 '+y+'%'
        }
      })
    }
    dirty=false
    last=time
  }
  return {open,close,frame,refresh:()=>{dirty=true}}
}
