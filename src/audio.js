// Two bands of air noise. Their balance follows the height of the terrain;
// no audio file, autoplay, persistent storage or third-party audio service.
export function createAir() {
  let context, main, wind, surf
  function band(source, frequency, q) {
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = q
    const gain = context.createGain()
    source.connect(filter).connect(gain).connect(main)
    return gain.gain
  }

  async function enable(on) {
    if (!context) {
      context = new AudioContext()
      main = context.createGain()
      main.gain.value = 0
      main.connect(context.destination)
      const noise = context.createBuffer(1,context.sampleRate*6,context.sampleRate)
      const data = noise.getChannelData(0)
      for (let i=0;i<data.length;i++) data[i] = Math.random()*2-1
      const source = context.createBufferSource()
      source.buffer = noise
      source.loop = true
      wind = band(source,130,.68)
      surf = band(source,970,.9)
      source.start()
    }
    if (on) await context.resume()
    main.gain.setTargetAtTime(on ? .48 : 0, context.currentTime,.065)
  }

  function update(position,time,speed,radio=null) {
    const coast = 1 - Math.abs(1-position)
    const swell = .65+.32*Math.sin(time*1.04)+.16*Math.cos(time*2.3)
    if (radio) {
      const {strength,frequency}=radio
      const pulse=Math.pow(Math.max(0,Math.cos(time*frequency*.11)),4)
      wind.setTargetAtTime(.2+strength*pulse,context.currentTime,.035)
      surf.setTargetAtTime(.03+.22*(1-strength),context.currentTime,.04)
    } else {
      wind.setTargetAtTime(.6+swell*.26+speed*.6,context.currentTime,.14)
      surf.setTargetAtTime(.034+.015*speed+swell*(.10+.24*coast-.043*position),context.currentTime,.16)
    }
  }
  return {enable,update}
}
