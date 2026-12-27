// "Coda" — original faceted portrait. The point list is a set of cut lines,
// not an image texture. Each triangle has one resting place and one orbit.
const {sin,cos,min,max,hypot}=Math
const palettes=[
  '06132b 0a2344 0e3771 1555a4 1378dd 38a2f9 80cbff c6e9ff f6fcff',
  '261411 472013 803822 b65614 d98510 ffad31 ffd675 ffe8b2 fffbf1',
  '031d1d 0a3537 10504b 117467 239768 5aba7f 8fe6bf cafcdf f2fff9',
  '0a0f18 191f29 333c49 465a67 687985 91a0ac b0c2cb dae4eb ffffff'
].map(p=>(p+' a05236 f2995d ffcb88 fff5bc fff5e9 ffdec7 f9bfab dc8778 b8594c fffeff')
  .split(' ').map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16))))
const facets=[]
let seed=503
function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
}

// Cut a plane into triangles of the same winding. Assemble the head first,
// then the edges of the jacket, the microphone and the last flyaway locks.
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
  face(18,x-r,y,x,y-2,x+r,y,x,y+2)
  face(18,x,y-r*1.5,x+2,y,x,y+r*1.5,x-2,y)
}

function singer(){
  // Shadow under the bob, with three long, wind-swept ends.
  face(0,221,100,359,45,477,123,514,262,466,370,320,351,230,266)
  face(2,383,254,462,165,541,295,596,324,480,347)
  face(3,422,300,508,260,584,317)
  face(1,393,284,513,304,577,362,448,350)
  face(4,468,338,540,371,491,364)
  face(0,348,282,503,342,535,388,393,356)
  face(2,365,315,450,328,473,391)

  // Long throat and the facets of a tailored, flared collar.
  face(15,251,296,377,234,413,402,302,491,239,461,287,411)
  face(16,250,312,372,252,314,390,287,416)
  face(9,270,353,262,312,360,283)
  face(14,286,421,349,337,359,441,290,486,247,456)
  face(13,286,421,300,440,247,456)
  face(16,349,337,375,290,411,416,359,441)
  face(0,286,456,298,423,384,379,441,392,551,489,585,564,308,601,180,568)
  face(2,318,451,388,384,428,405,382,469)
  face(4,317,443,305,420,399,359,414,399)
  face(0,322,446,399,365,424,398)
  face(6,322,446,417,392,423,406)
  face(1,250,460,284,443,312,488,180,568)
  face(4,250,460,190,531,180,568)
  face(3,180,568,290,491,329,595)
  face(2,180,568,257,523,241,578)
  face(0,310,482,299,420,270,448)
  face(6,270,448,299,420,258,445)
  face(4,280,456,326,441,317,529)
  face(7,280,456,301,465,317,529)
  face(10,317,529,337,463,361,452)
  face(5,349,479,410,431,487,410,561,492,559,566,327,597)
  face(0,327,597,385,499,475,449,500,527)
  face(2,327,597,500,527,559,566)
  face(7,350,526,439,423,502,414)
  face(8,350,526,422,437,439,423)
  face(3,439,443,502,414,536,468)
  face(6,500,527,439,443,536,468)
  face(8,500,527,536,468,586,558)
  face(2,536,468,584,500,586,558)
  face(1,586,558,500,527,559,566)
  face(1,380,427,399,403,536,375,463,445)
  face(3,413,413,536,375,463,425)
  face(5,413,413,483,382,536,375)
  face(11,388,429,463,425,440,432)
  face(6,422,486,521,414,474,434)
  face(5,575,533,612,543,583,510)

  // Profile: forehead, bridge of the nose, cheekbone, jaw.
  face(14,184,156,299,110,364,216,336,300,286,337,216,348,199,339,187,307,173,272,185,218)
  face(13,184,156,259,124,203,210,185,218,177,189)
  face(15,184,156,285,101,335,233,279,194)
  face(16,232,138,297,153,322,244)
  face(14,184,219,237,207,298,259,232,309,172,271)
  face(13,185,218,199,238,177,261,154,255,148,247)
  face(16,148,247,181,249,177,261,154,255)
  face(15,181,249,198,238,192,257,177,261)
  face(9,166,254,176,253,182,256)
  face(13,176,262,226,281,169,278)
  face(13,188,310,219,331,216,348,198,339)
  face(15,195,305,262,280,286,337,216,348)
  face(14,195,305,261,277,230,323,216,344)
  face(16,216,348,282,317,323,279,341,307,287,338)
  face(15,252,255,324,220,339,278,291,318)
  face(13,208,240,266,219,287,242,240,259)
  face(14,238,259,287,242,260,278)
  face(15,221,258,252,250,265,257)
  face(16,275,239,322,220,315,262)
  face(10,210,265,217,261,211,270)

  // A swept brow and long closed lashes.
  face(1,187,190,220,175,251,178,216,182)
  face(2,215,180,249,177,274,189)
  face(15,193,209,224,195,258,204,229,226)
  face(16,196,211,228,205,267,210,230,223)
  face(0,192,215,218,220,251,214,228,226,211,224)
  face(0,224,226,244,215,277,202,253,219)
  face(0,241,217,259,208,280,193,265,211)
  face(2,248,218,278,210,265,216)
  face(1,229,225,245,220,259,221)
  face(9,197,222,211,227,225,228)
  face(18,217,231,244,228,224,234)

  // Singing mouth, lit from the microphone.
  face(17,164,279,175,270,189,273,216,285,188,281)
  face(9,171,280,190,277,216,285,194,302,182,301)
  face(0,176,281,199,280,216,285,197,296,183,297)
  face(18,175,280,194,279,208,284,180,285)
  face(16,182,298,190,291,206,293,193,303)
  face(17,174,302,192,298,212,288,195,307,184,309)
  face(15,175,302,198,300,185,305)
  face(13,182,310,206,306,197,321)

  // Ear and the suspended amber prism.
  face(16,307,240,323,208,350,203,363,226,344,268,318,281)
  face(14,309,244,325,213,348,210,356,227,336,267,317,272)
  face(9,315,237,330,217,348,222,326,229)
  face(16,330,227,342,225,326,263,315,251)

  // Cobalt bob cut in swept planes, from root to bright split tips.
  face(3,149,166,172,102,242,46,338,25,446,69,390,185,309,201,243,126)
  face(4,171,104,242,46,338,25,261,78)
  face(6,170,105,231,45,326,24,250,53)
  face(2,223,102,310,46,392,78,323,160)
  face(4,308,46,339,24,417,41,475,90,420,83)
  face(7,309,46,340,26,421,40)
  face(2,322,84,407,56,493,109,532,213,444,237,355,171)
  face(1,349,125,412,105,488,190,507,302,393,281)
  face(0,334,173,395,180,412,296,481,362,379,333)
  face(2,347,208,421,222,446,305,521,351,417,331)
  face(3,373,251,432,241,477,328)
  face(4,376,261,480,331,407,308)
  face(0,294,104,356,150,355,205,312,223)
  face(1,306,189,327,230,288,300,296,243)
  face(3,274,128,318,155,304,251)
  face(5,249,113,298,155,303,216)
  face(2,224,111,292,142,314,202)
  face(4,220,91,291,80,349,174,313,155)
  face(6,250,100,302,102,331,145)
  face(8,250,100,292,102,304,113)
  face(5,324,54,419,75,498,163,429,123)
  face(7,320,54,400,63,429,89)
  face(6,389,103,464,127,534,211)
  face(8,415,120,464,127,486,152)
  face(4,420,133,493,173,537,252)
  face(3,453,208,496,233,556,299,490,270)
  face(7,501,249,565,277,538,273)
  face(5,436,177,455,250,516,306)
  face(3,332,81,407,144,420,237)
  face(1,384,177,418,238,443,342,394,288)
  face(4,363,167,400,203,395,271)
  face(5,339,155,374,168,397,206)
  face(6,317,158,369,188,399,248)
  face(8,354,193,370,198,395,236)
  face(3,216,79,271,70,210,153,137,189)
  face(6,148,159,213,87,251,82,166,156)
  face(7,151,150,199,102,255,80)
  face(1,211,130,246,110,171,185,123,207)
  face(4,124,199,183,146,230,132)
  face(5,152,194,182,149,203,148)
  face(2,243,101,282,121,203,180)
  face(4,207,174,232,120,266,98)
  face(6,207,170,225,123,258,109)
  face(1,191,133,194,168,151,223)
  face(3,160,191,202,123,176,190)
  face(4,136,126,173,95,238,65)
  face(6,155,90,215,69,188,89)

  face(10,312,267,324,256,339,267,325,288)
  face(12,312,267,324,256,325,288)
  face(11,325,288,342,329,331,385,318,328)
  face(9,325,288,342,329,331,385)
  face(12,325,288,330,331,318,328)
  face(18,326,303,330,331,323,349)
  glint(323,266,11)
  glint(426,122,16)
  glint(471,437,24)

  // Detached glints keep the silhouette open.
  face(5,506,100,561,128,538,132)
  face(8,522,116,561,128,544,140)
  face(4,551,216,598,226,573,207)
  face(2,612,305,586,299,575,283)
  face(3,199,423,224,396,221,414)
  face(5,139,373,173,353,155,379)
}

function microphone(){
  // Polished ribbon microphone, tilted towards the singer.
  const mic=(tone,...points)=>face(tone,...points.map((p,i)=>i%2?
    302+.96*p+.28*points[i-1]:85+.96*p-.28*points[i+1]))
  face(0,46,388,56,390,57,593,46,595)
  face(5,46,388,49,390,50,595,46,595)
  mic(0,-52,-30,-45,-52,-26,-70,21,-70,46,-53,51,-27,46,50,20,68,-27,66,-49,42)
  mic(4,-52,-30,-44,-55,-23,-70,19,-70,45,-52,38,-34)
  mic(7,-42,-51,-20,-70,15,-70,38,-54)
  mic(5,-49,35,-46,-38,-15,-52,-14,57)
  mic(2,14,-51,43,-40,40,41,15,55)
  for(let i=0;i<7;i++){
    const y=-37+12*i
    mic(0,-48,y+4,-10,y,-10,y+7,-47,y+11)
    mic(0,12,y,46,y+5,45,y+12,12,y+7)
    mic(8,12,y+7,45,y+12,12,y+9)
  }
  mic(8,-8,-65,7,-67,7,60,-7,56)
  mic(4,0,-67,7,-67,7,60)
  mic(2,-64,4,-52,12,-48,64,0,80,-7,92,-61,73)
  mic(7,-64,4,-59,8,-56,70,-61,73)
  mic(1,-7,92,0,80,48,65,51,4,62,7,58,71)
  mic(4,51,5,62,7,58,71,50,69)
  mic(11,-14,78,0,74,13,85,0,97,-15,92)
  glint(120,252,13)
}

singer()
microphone()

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
    // The eye and cheek settle before the outer ring is halfway home.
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
