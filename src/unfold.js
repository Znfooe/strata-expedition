// The plate holds the column open. Only its media window travels, so text
// wraps at its final width from frame one and a canvas stays undistorted.
export function unfold(reader,source,entering,reduced) {
  const get=s=>reader.querySelector(s)
  const folio=get('#folio')
  const card=source.mount.getBoundingClientRect()
  const plate=get('#plate').getBoundingClientRect()
  const fade=reduced || !card.width || !plate.width
  const duration=fade?160:entering?840:620
  const tracks=[]
  function play(el,frames,easing='cubic-bezier(.4,0,.16,1)'){
    tracks.push(el.animate(frames,{
      duration,fill:'both',direction:entering?'normal':'reverse',easing
    }))
  }
  reader.classList.add('unfolding')
  if(fade){
    play(reader,{opacity:[0,1]})
  }else{
    // A partly visible card can be cropped by the masthead and its own
    // scroll reveal. Never expose pixels that were hidden on pointer down.
    const mast=document.getElementById('mast').getBoundingClientRect()
    const trim=parseFloat(source.button.style.getPropertyValue('--trim'))||0
    const cut=Math.min(card.height,Math.max(mast.bottom-card.top,card.height*trim/100))
    play(folio,[
      {translate:(card.left-plate.left)+'px '+(card.top-plate.top)+'px',
        width:card.width+'px',height:card.height+'px',clipPath:'inset('+cut+'px 0 0)'},
      {translate:'0 0',width:'100%',height:'100%',clipPath:'inset(0px 0 0)'}
    ])
    if(source.media instanceof HTMLImageElement){
      const zoom=entering?source.zoom:'var(--crop)'
      play(source.media,{transform:[
        'translateY(var(--shift, 0%)) scale('+zoom+')','translateY(0%) scale(1.06)'
      ]})
    }
    // The paper clears around the print, then the typesetting settles.
    // Fractional offsets share the same clock, including a mid-flight Esc.
    play(reader,[{backgroundColor:'transparent'},{backgroundColor:'#e8eaeb',offset:.68}])
    function reveal(selector,start,lift) {
      play(get(selector),[
        {opacity:0,translate:'0 '+lift+'px',offset:0},
        {opacity:0,translate:'0 '+lift+'px',offset:start},
        {opacity:1,translate:'0 0',offset:Math.min(1,start+.44)}
      ],'ease-in-out')
    }
    // Keep the close control clear of the outgoing masthead.
    reveal('#return',.38,0)
    reveal('.eyebrow',.35,12)
    reveal('#reading-title',.4,26)
    reveal('#prose',.46,22)
    reveal('.paging',.56,12)
  }
  // After paging, blend back to the original art before it lands. Never
  // shrink the wrong entry into the button that originally had focus.
  if(folio.childElementCount>1){
    play(source.media,[{opacity:1,offset:.65},{opacity:0,offset:1}],'ease-in-out')
  }
  return {
    done:Promise.all(tracks.map(a=>a.finished)).then(()=>{
      for(const track of tracks)track.cancel?.()
      reader.classList.remove('unfolding')
    }),
    reverse(){ for(const track of tracks)track.playbackRate=-1 },
    finish(){ for(const track of tracks)track.finish() }
  }
}
