// "Aftervoice" — original negative-space sculpture. The point list is a set of cut lines,
// not an image texture. Each triangle has one resting place and one orbit.
const {sin,cos,min,max,hypot}=Math
const palettes=[
  '06132b 0a2344 103d6a 145ab0 138dd4 17b6cf 72e6eb c9f6fb f6fcff',
  '261411 472013 803822 b65614 d98510 ffad31 ffd675 ffe8b2 fffbf1',
  '031d1d 0a3537 10504b 117467 239768 5aba7f 8fe6bf cafcdf f2fff9',
  '0a0f18 191f29 333c49 465a67 687985 91a0ac b0c2cb dae4eb ffffff'
].map(p=>(p+' ffffff')
  .split(' ').map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16))))
const facets=[]
let seed=503
function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
}

// Cut a plane into triangles of the same winding. Assemble the head first,
// then the outside blades of the shell and the last flying specks.
function face(tone,...v){
  const [ax,ay]=v
  for(let i=2;i<v.length-2;i+=2){
    let [bx,by,cx,cy]=v.slice(i,i+4)
    if((bx-ax)*(cy-ay)<(by-ay)*(cx-ax)){
      ;[bx,by,cx,cy]=[cx,cy,bx,by]
    }
    const x=(ax+bx+cx)/3,y=(ay+by+cy)/3
    const depth=random()
    const length=17+100*depth**2
    const offset=length*(.12+.36*random())
    const light=Math.floor(random()*9)
    facets.push({
      tone,x,y,depth,light,
      points:[ax-x,ay-y,bx-x,by-y,cx-x,cy-y],
      split:[-length,0,length*.83,-offset*.4,length*(random()-.7),offset],
      spin:random()*6.28,orbit:random()*6.28,radius:25+random()*185,
      ring:min(1,hypot(x-245,y-245)/360+.14*random())
    })
  }
}

function glint(x,y,r){
  face(9,x-r,y,x,y-2,x+r,y,x,y+2)
  face(9,x,y-r*1.5,x+2,y,x,y+r*1.5,x-2,y)
}

// A ruled strip folds around a sequence of pairs of cut lines. Adjacent
// triangular faces exchange highlights across each fold.
function strip(inks,...pairs){
  for(let i=4;i<pairs.length;i+=4){
    const [ax,ay,bx,by,cx,cy,dx,dy]=pairs.slice(i-4,i+4)
    const j=(i/2-2)%inks.length
    face(Number(inks[j]),ax,ay,bx,by,cx,cy)
    face(Number(inks[j+1]),bx,by,dx,dy,cx,cy)
  }
}

// Broken arcs of the chamber: each is a thin ribbon with two independently
// tapered edges. These shards are part of the mesh even when it disperses.
function arc(a,b,rx,ry,thickness,count){
  const n=count*2
  for(let j=0;j<n;j++){
    const angle=a+(b-a)*j/n
    const end=angle+(b-a)/n
    const r=thickness*sin(Math.PI*j/n)
    const m=thickness*sin(Math.PI*(j+1)/n)
    const left=318+rx*cos(angle),top=300+ry*sin(angle)
    const right=318+rx*cos(end),bottom=300+ry*sin(end)
    const tone=j%4===0?6:j%4===2?3:5
    if(j>0)face(tone,left,top,right,bottom,left-r*cos(angle),top-r*sin(angle))
    if(j<n-1)face(tone+1,right,bottom,right-m*cos(end),bottom-m*sin(end),left-r*cos(angle),top-r*sin(angle))
  }
}

function refraction(){
  arc(2.02,4.83,264,268,4,12)
  arc(2.65,3.86,247,253,13,7)
  arc(-1.34,.96,253,253,2.7,10)

  // The front edge of the shell describes a profile in empty paper.
  // The only marks inside the cutout are two very narrow floating shards.
  strip('64231035',
    335,70,315,98, 262,67,269,118, 204,105,232,147,
    156,147,205,173, 145,192,213,190, 161,213,177,216)
  strip('32657814',
    162,213,177,216, 156,215,181,223, 131,226,199,228,
    135,234,190,239, 133,246,208,242, 122,248,149,250)
  strip('65231604',
    122,260,191,255, 144,278,203,261, 152,313,217,290,
    169,331,230,295, 220,366,273,287, 194,392,293,332,
    115,457,242,391)
  face(2,203,261,217,290,204,268)
  face(1,167,324,230,295,269,287)
  face(8,172,299,201,284,126,326)
  face(1,146,157,204,105,159,176)
  face(4,119,199,168,160,135,210)
  face(5,94,231,163,217,139,227)
  face(7,153,246,213,246,141,251)
  face(2,147,261,187,254,160,272)
  face(1,100,291,137,271,127,287)
  face(6,149,345,184,338,106,386)

  // One fractured crest bends into the wake. Negative space between
  // this edge and the crescent above forms a single uninterrupted throat.
  strip('02356134',
    256,175,262,114, 298,128,281,70, 328,165,353,83,
    343,225,435,128, 357,257,396,218, 318,282,401,304,
    342,320,444,350)
  face(0,312,120,338,167,343,227)
  face(1,299,178,343,227,329,253)
  face(3,296,216,310,202,332,263)
  face(6,285,212,302,225,301,253)
  face(7,318,275,356,239,360,256)
  face(2,342,226,422,168,395,246)
  face(5,379,182,450,193,510,262)
  face(7,310,123,398,168,428,211)
  face(8,333,137,370,150,395,176)
  face(1,279,70,391,46,520,82)
  face(3,281,71,432,92,544,156)
  face(6,213,111,310,45,393,46)
  face(4,172,101,287,82,383,79)
  face(8,242,89,335,60,321,73)
  face(5,196,127,270,105,295,93)
  face(2,179,156,249,127,298,102)
  face(0,205,157,248,140,229,158)
  face(5,262,143,232,163,222,180)
  face(4,211,181,246,141,283,132)
  face(1,218,191,242,197,278,179)
  face(3,240,197,255,193,274,180)
  face(8,231,207,263,192,249,205)
  face(6,306,232,323,217,317,280)
  face(7,311,289,323,258,315,317)

  // Broad asymmetric blades: the crystal starts to turn to air at the tips.
  strip('20643175',
    320,84,310,103, 405,103,364,147, 463,160,425,166,
    548,185,490,203, 612,171,591,183)
  face(2,451,173,525,180,605,159)
  face(5,477,206,565,187,531,203)
  face(3,415,198,524,259,615,242)
  face(1,423,213,534,290,602,295)
  face(6,423,213,534,290,460,259)
  face(2,388,222,445,293,568,341)
  face(0,383,235,445,294,490,364)
  face(6,395,253,470,335,427,307)
  face(4,391,277,444,350,511,383)
  face(5,380,254,455,264,507,308)
  face(7,479,251,564,252,536,269)
  face(8,397,150,484,212,451,212)
  face(1,412,153,480,181,502,222)
  face(7,409,135,467,139,565,171)

  // A folded collar and a long diagonal cut across the shoulder.
  strip('01032531',
    245,392,192,477, 306,321,312,423, 380,331,384,468,
    461,360,444,480, 525,431,494,510, 560,533,509,575)
  face(1,207,421,269,377,172,516)
  face(4,172,516,290,380,188,533)
  face(0,175,526,251,450,228,537)
  face(5,107,535,265,376,152,468)
  face(7,85,513,237,428,145,457)
  face(4,131,435,208,372,197,398)
  face(2,140,506,167,535,91,562)
  face(8,126,523,239,418,174,494)
  face(6,239,485,273,381,304,334)
  face(4,234,538,352,347,286,584)
  face(1,229,555,314,438,283,537)
  face(2,257,562,330,485,337,574)
  face(7,275,509,311,408,335,398)
  face(0,313,445,444,362,340,509)
  face(6,308,497,360,413,397,423)
  face(4,302,591,373,443,414,435)
  face(1,326,588,417,422,471,461)
  face(6,379,574,436,455,457,565)
  face(4,368,605,438,477,458,486)
  face(7,441,447,501,401,553,484)
  face(3,382,487,459,383,503,401)
  face(2,441,447,529,449,504,519)
  face(0,457,565,494,514,481,486)
  face(5,476,432,541,450,574,526)
  face(8,482,431,464,454,556,470)
  face(5,498,568,528,543,551,483)
  face(6,384,355,471,342,382,388)
  face(8,279,428,390,354,315,395)
  face(7,296,385,317,284,326,324)
  face(5,241,394,290,326,280,359)
  face(0,279,339,306,322,280,372)

  // Shavings along the outside, never across the central cutout.
  for(let i=0;i<42;i++){
    const a=random()*6.28,r=219+random()*70
    const x=318+r*cos(a),y=300+r*sin(a)
    const l=random()*36+5,b=random()*6+.8
    face(1+i%8,x,y,x+l*sin(a),y-l*cos(a),x+b*cos(a),y+b*sin(a))
  }
  glint(446,158,18)
  glint(183,299,9)
  glint(383,442,15)
}

refraction()

const mix=(a,b,p)=>a*(1-p)+b*p
function color(a,b,p){
  const channel=i=>Math.round(mix(a[i],b[i],p))
  return 'rgb('+channel(0)+','+channel(1)+','+channel(2)+')'
}

export function prism(c,{w,h,k,t,x,y,phase=0}){
  const palette=palettes[k]
  const scale=min(w/640,h/620)
  c.translate(w/2,h/2)
  c.scale(scale,scale)
  c.rotate(phase*(x-.5)*.055)
  c.lineWidth=.7
  c.lineJoin='round'
  for(const f of facets){
    // The inner edges settle before the outer ring is halfway home.
    // Late shards keep moving even when the face is already legible.
    const u=min(1,max(0,(phase-.32*f.ring)/(.4+.28*f.ring)))
    const p=u*u*(3-2*u)
    const loose=1-p
    const a=f.orbit+k*.53+t*.136+.46*(y-.5)+loose*phase*2.8
    const radius=f.radius*(.83+x*.32)+sin(phase*Math.PI)*63
    const dx=mix(radius*cos(a),f.x-320,p)
    const dy=mix(radius*sin(a),f.y-308,p)
    const angle=loose*(f.spin+sin(t*.55+f.orbit)*.55+phase*2.3)
    const cs=cos(angle),sn=sin(angle)
    c.beginPath()
    for(let i=0;i<6;i+=2){
      const X=mix(f.split[i],f.points[i],p),Y=mix(f.split[i+1],f.points[i+1],p)
      const px=dx+X*cs-Y*sn,py=dy+X*sn+Y*cs
      if(i===0)c.moveTo(px,py)
      else c.lineTo(px,py)
    }
    c.closePath()
    const base=color(palette[f.light],palette[f.tone],p)
    if(f.depth>.62 && p<1){
      const q=30+f.depth*50
      const g=c.createLinearGradient(dx-q,dy-q/2,dx+q,dy+q/2)
      g.addColorStop(0,base)
      g.addColorStop(.36,color(palette[5],palette[f.tone],p))
      g.addColorStop(.51,color(palette[8],palette[f.tone],p))
      g.addColorStop(1,color(palette[2],palette[f.tone],p))
      c.fillStyle=g
    } else c.fillStyle=base
    c.globalAlpha=1-.26*loose*(1-f.depth)
    c.fill()
    c.strokeStyle=p>.94?base:'rgba(255,255,255,'+loose*.58+')'
    c.stroke()
  }
}
