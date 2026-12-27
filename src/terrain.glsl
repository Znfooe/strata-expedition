// Off-screen panoramic film. The lighting and terrain are built from the
// volume used by the Atlas. Coordinates here are y-down, exactly like the
// subsequent refractive camera pass and the WebGL-free fallback.
float crags(float x,float level) {
  float f=0.;
  float amplitude=.064;
  for(int j=0;j<8;j++){
    f+=amplitude*abs(noise3(vec3(x,level,15.1)));
    x=x*2.11+19.6;
    amplitude*=.54;
  }
  return f;
}

float ridge(float x,float layer) {
  float shoulder=smoothstep(.3,.95,x);
  return .82+.067*layer-.084*shoulder-.034*sin(14.*x+layer*3.)
       -crags(x*(8.+layer*1.3),layer*7.4);
}

vec3 alpine(vec2 p,vec3 haze) {
  float dy=p.y-.64;
  vec3 col=haze;
  for(int k=0;k<4;k++){
    float layer=float(k);
    float apex=ridge(p.x,layer);
    float depth=p.y-apex;
    if(depth>0.){
      float shift=sin(26.*p.x+layer)*depth;
      vec3 q=vec3((p.x-.21*depth-.36*shift)*89.,p.y*28.,layer*23.);
      float f=clouds(q)+.57*noise3(q*9.)+.29*noise3(q*21.);
      float slope=(ridge(p.x+.0018+depth*.05,layer)-apex)*93.;
      float snow=smoothstep(.36,.65,.22*f+.24*slope+.74-3.55*depth-.115*layer);
      vec3 ice=mix(vec3(.18,.24,.32),vec3(.95,.98,1.),sat(.45+.71*slope+.35*f));
      vec3 rock=vec3(.025,.05,.09)+vec3(.05,.075,.094)*f;
      col=mix(rock,ice,snow);
      float mist=(3.-layer)*(.133+.08*sat(depth*8.));
      col=mix(col,vec3(.8,.88,.97),mist);
    }
  }
  return col;
}

vec3 water(vec2 p,vec3 sky) {
  float v=p.y-.639;
  if(v<0.)return sky;
  float z=1./(.055+v);
  float x=(p.x-.735)*z*2.;
  vec3 f=vec3(x,2.7*z,uTime*.37);
  float ripple=clouds(f*vec3(2.,1.7,1.));
  float crest=noise3(f*vec3(19.,9.,2.));
  float beam=exp(-abs(x+.31*ripple)*2.);
  vec3 c=mix(vec3(.03,.46,.52),vec3(.002,.054,.115),sat(v*2.75+.28*ripple));
  c+=vec3(.47,.89,.88)*sat((.8-1.75*v)*beam+.24*ripple+.17*crest);
  c+=vec3(.79,1.,.97)*pow(sat(beam*1.09+.42*ripple+.26*crest),7.);
  float wake=sin(p.x*19.+uTime*.43)*.029+cos(p.x*7.-uTime*.36)*.054;
  float foam=v+.04*ripple+.016*crest-wake;
  c+=vec3(.29,.57,.63)*exp(-abs(foam-.21)*112.)*(.64+.77*crest);
  return mix(vec3(.71,.96,.9),c,smoothstep(0.,.049,v));
}

vec3 desert(vec2 p,vec3 sky){
  vec3 col=sky;
  for(int i=0;i<5;i++){
    float n=float(i);
    float dune=.746+.065*n-.024*sin(11.*p.x+3.*n)-.067*cos(7.*p.x-2.*n);
    float h=p.y-dune;
    if(h>.0){
      float sunlit=pow(sat(.49+.52*cos(8.*p.x+n*2.-h*8.)),1.4);
      float ribs=sin(730.*h+48.*p.x+7.*sin(11.*p.x+41.*h));
      col=mix(vec3(.071,.033,.036),vec3(.84,.45,.13),sunlit)*(.91+.09*ribs);
      col+=vec3(.84,.55,.27)*(exp(-h*156.)*.52+.1*(4.-n));
    }
  }
  return col;
}

float box(vec2 p,vec2 size){
  vec2 d=abs(p)-size;
  return max(d.x,d.y);
}

vec3 traveller(vec2 p,vec3 scene) {
  // A scale figure in the immediate foreground. Hips, legs, pack, helmet.
  vec2 q=(p-vec2(.76,.805))*vec2(1.7778,1.)*16.;
  float rock=q.y-.4*abs(q.x)-.04*noise3(vec3(q.x*4.,11.,0.))-.018*noise3(vec3(q.x*17.,.1,1.));
  if(rock>0.)scene=mix(vec3(.011,.016,.023),vec3(.17,.2,.24),exp(-rock*5.)*sat(.41+clouds(vec3(q*7.,12.))));
  if(abs(q.x)<.46&&q.y<.17&&q.y> -1.2){
    float legs=box(vec2(abs(q.x)-.09+.14*(q.y+.26),q.y+.2),vec2(.047,.255));
    float head=length(q+vec2(0.,.879))-.133;
    float coat=box(q+vec2(0.,.582),vec2(.132,.195))-.02;
    float arms=box(vec2(abs(q.x)-.152+.16*(q.y+.55),q.y+.58),vec2(.028,.16))-.026;
    float pack=box(q+vec2(-.02,.623),vec2(.076,.117))-.014;
    float suit=min(min(arms,head),coat);
    vec3 amber=mix(vec3(.78,.135,.009),vec3(1.,.61,.17),sat(.46-q.x*4.-.33*q.y));
    if(legs<0.)scene=vec3(.016,.021,.035);
    if(suit<.019)scene=suit<0.?amber:vec3(.1,.045,.018);
    if(pack<0.)scene=vec3(.049,.051,.064)+.065*step(.25,cos(q.y*57.));
    if(abs(q.x)<.088 && abs(q.y+.60)<.013)scene=vec3(.93,.39,.06);
    if(head<0.&&q.x<-.072&&q.y>-.94)scene=vec3(.09,.10,.12);
  }
  return scene;
}

void main(){
  vec2 p=vec2(vUv.x,1.-vUv.y);
  vec2 centre=uBody<.5?vec2(.75,.46):(uBody<1.5?vec2(.735,.403):vec2(.71,.42));
  vec2 q=(p-centre)*vec2(1.77778,1.);
  float r=length(q);
  vec3 fog=uBody<.5 ? vec3(.74,.825,.93) : (uBody<1.5?vec3(.63,.883,.844):vec3(.93,.76,.57));
  vec3 sky=mix(fog*.81,vec3(1.),.26+.72*smoothstep(.21,.75,p.y));
  float high=clouds(vec3(p*vec2(4.,9.),uTime*.024));
  sky+=.052*high+.024*clouds(vec3(p*vec2(14.,51.),uTime*.048));
  vec3 c=sky;
  if(uBody<.5) {
    float R=.338;
    c=gasGiant(q/R,r/R,.002,sky);
    float glint=smoothstep(.08,.43,p.x)*exp(-abs(r-R)*126.);
    c+=vec3(.28,.65,1.)*glint;
    float wisps=clouds(vec3(p*vec2(5.,32.),uTime*.028));
    c=mix(c,sky,smoothstep(.48,.825,p.y+.056*wisps)*.77);
    if(p.y>.51)c=alpine(p,c);
  } else if(uBody<1.5){
    float R=.232;
    c=glacier(q/R,r/R,.0025,sky);
    c+=vec3(.27,.57,.45)*exp(-abs(r-R)*49.);
    c=water(p,c);
  } else {
    vec3 horizon=singularity(q/.37,r/.37,.0021);
    float e=smoothstep(.0,.28,max(.0,r-.23));
    c=mix(horizon,sky,e);
    c+=horizon*.73*e;
    c=desert(p,c);
  }
  c=traveller(p,c);
  c=mix(.84*fog+.048,c,smoothstep(.002,.135,p.y));
  c+=(texture2D(uNoise,p*vec2(7.,3.94)).b-.5)*.045*smoothstep(.003,.08,p.y);
  gl_FragColor=vec4(c,1.);
}
