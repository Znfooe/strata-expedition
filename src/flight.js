import {clamp} from './motion.js'

// This is a second input to the same scroll controller, not a second timeline.
// An interruption must leave the viewer on the exact frame they are looking at.
export function flight(state,scroll) {
  const get=id=>document.getElementById(id)
  const play=get('fly'), pause=get('pause'), crossing=get('crossing')
  const title=document.querySelector('h1')
  const mast=get('mast')
  const caption=play.querySelector('span')
  const rift=/** @type {HTMLElement} */(crossing.querySelector('.rift'))
  const fall=/** @type {HTMLElement} */(crossing.querySelector('.fall'))
  let direction=0, head=0, letters=[], suspended=0, tunnel=false
  function sync(){
    pause.hidden=state.reduced||(!direction&&!suspended&&!tunnel)
    const text=direction?'Pause flight':suspended?'Resume flight':'Play flight'
    if(pause.textContent!==text)pause.textContent=text
  }
  function mode(d){
    direction=d
    play.setAttribute('aria-pressed',String(!!d))
    sync()
    caption.textContent=d?'Pause flight':'Play flight'
    get('stage').classList.toggle('autopilot',!!d)
  }
  function stop(){
    suspended=0
    if(direction) mode(0)
    else sync()
  }
  play.onclick=()=>{
    if(state.reduced) return
    if(direction) return stop()
    scroll.stop()
    head=state.position
    suspended=0
    mode(head>1.75?-1:1)
  }
  pause.onclick=()=>{
    if(direction) {
      suspended=direction
      mode(0)
    } else if(suspended){
      mode(suspended)
      suspended=0
    } else play.click()
  }
  for(const type of ['pointerdown','keydown','wheel','touchstart','resize','blur']) {
    window.addEventListener(type,e=>{
      const onControl=e.target instanceof Node && (play.contains(e.target)||pause.contains(e.target))
      const activating=type!=='keydown'||(e instanceof KeyboardEvent && (e.key===' '||e.key==='Enter'))
      if(!onControl || !activating || type==='wheel') stop()
    },{passive:true})
  }
  function drive(dt){
    if(!direction) return
    if(state.menu||state.reduced||state.below) return stop()
    // Let the eye linger in the two tunnels, without snapping to a stop.
    const rate=.096+.096*Math.sin(head*Math.PI*2)**2
    head=clamp(head+direction*rate*Math.min(.05,dt),0,2)
    scroll.set(head)
    if(head===2 || head===0) stop()
  }
  function word(name){
    letters=Array.from(name,c=>{
      const glyph=document.createElement('span')
      glyph.textContent=c
      glyph.setAttribute('aria-hidden','true')
      return glyph
    })
    title.setAttribute('aria-label',name)
    title.replaceChildren(...letters)
  }
  function paint(p,reduced){
    const offset=p-Math.round(p), d=Math.abs(offset)
    tunnel=!reduced && d>.19
    sync()
    const phase=p%1-.5
    const strength=reduced?0:clamp((d-.26)/.14,0,1)
    crossing.style.opacity=String(strength)
    mast.classList.toggle('flight',!reduced && d>.24)
    rift.hidden=p>=1
    fall.hidden=p<1
    if(strength>0) {
      rift.style.transform='rotate('+(-10+phase*85)+'deg) scale('+Math.exp(2.8*phase)+')'
      fall.style.transform='rotate('+(phase*-255)+'deg) scale('+Math.exp(1.45*phase)+')'
    }
    for(const [i,letter] of letters.entries()){
      const k=reduced?0:Math.sign(offset)*Math.min(1,(d*3.9)**2)*(1-i*.085)
      const angle=p<.5 ? 32-i*9 : p<1.5 ? Math.sin(i*1.19)*45 : -38+i*6
      const rise=p<.5 ? i*.166-.4 : p<1.5 ? Math.cos(i*1.3)*.55 : .42-i*.18
      letter.style.transform='translate3d('+(k*(.66+i*.11))+'em,'+(k*rise)+'em,0) rotate('+angle*k+'deg) rotateY('+67*k+'deg)'
    }
  }
  return {drive,paint,word,stop}
}
