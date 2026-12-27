export function volume() {
  let seed=71441
  const byte=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>24)
  const buf=new Uint8Array(256*256*4)
  for(let i=0;i<buf.length;i+=4){
    buf[i]=byte()
    buf[i+2]=byte()
    buf[i+3]=255
  }
  for(let y=0;y<256;y++) for(let x=0;x<256;x++) {
    buf[(y*256+x)*4+1]=buf[(((y+17)&255)*256+((x+37)&255))*4]
  }
  return buf
}
