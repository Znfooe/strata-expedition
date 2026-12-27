// The two fly-throughs share a moving vanishing point but not a surface.
// In the rift, signed distance is measured in polar cells on successive
// cylinders. In the whirlpool, light travels along sheared circular orbits.
const float TAU=6.28318530718;
mat2 turn(float a) {
  return mat2(cos(a),sin(a),-sin(a),cos(a));
}

float valueField(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}

vec3 fracture(vec2 p,float t) {
  float radius=length(p)+.0001;
  float angle=atan(p.y,p.x)/TAU;
  float path=t*4.9+uClock*.11;
  float z=log(radius+.016)-path;
  vec3 fog=vec3(.044,.209,.39);
  vec3 result=fog*.18;
  // Project strata of faceted ice. A face moves outward exponentially
  // as the eye approaches, instead of shrinking to a new slide.
  for(int j=0;j<4;j++){
    float layer=float(j);
    float count=12.+layer*7.;
    float x=(angle+sin(z*.82+path*.7+layer)*.039)*count+layer*13.27;
    float sx=floor(x);
    float skew=fract(x);
    float rnd=hash(vec2(mod(sx,count),layer+.44));
    float depth=z*.61+2.5*rnd;
    float b=fract(depth);
    float face=hash(vec2(mod(sx,count),floor(depth)+.1*layer));
    float slope=mix(.18,.81,rnd);
    float split=skew+b*(2.*slope-1.)-slope;
    float h=b-.13-.44*abs(split)-.16*rnd;
    float edge=min(min(skew,1.-skew),min(h,1.-b));
    float outline=1.-smoothstep(.001,.008+radius*.002,min(abs(split),abs(edge)));
    float cut=smoothstep(.0,.012,edge);
    float shine=pow(abs(cos(7.8*face+2.*angle*TAU+layer+path*.5+step(0.,split)*1.63)),9.);
    float highlight=pow(1.-abs(split),12.)*.31;
    float intensity=.12+.8*shine+.42*outline+.54*highlight+.21*b;
    vec3 ice=mix(vec3(.013,.055,.20),vec3(.08,.56,.88),face);
    ice=mix(ice,vec3(.76,.991,1.),shine*.86+outline*.42);
    ice*=intensity*(.44+.9*fract(rnd*36.241));
    result=mix(result,ice,cut*(.55+.31*rnd));
    result+=vec3(.20,.7,.99)*outline*cut*.22;
  }
  float fibers=hash(vec2(floor((angle+.5)*810.),2.));
  float glitter=pow(fibers,18.)*pow(.5+.5*sin(8.*z+fibers*200.),9.);
  vec3 rim=vec3(.08,.48,.83)*(.16+.35*sin(angle*TAU-1.5))*exp(-radius*1.3);
  result+=rim+glitter*vec3(.41,.89,1.)*.58;
  float inner=.085+.025*sin(angle*TAU*5.+path);
  return mix(vec3(.003,.019,.06),result,smoothstep(.024,inner+.11,radius))
        +vec3(.1,.38,.68)*.12*exp(-abs(radius-inner)*27.);
}

vec3 maelstrom(vec2 p,float t) {
  float phase=t*7.8+.30*uClock;
  float r=length(p)+.0001;
  float a=atan(p.y,p.x);
  float b=a+phase+2.7*log(.11+r)+.28*sin(3.*a+phase+6.*r);
  float d=r*(1.+.072*sin(2.*a+.36*phase-r*3.));
  vec2 rot=vec2(cos(b),sin(b));
  float k=d-.139;
  float fold=log(.08+abs(k));
  vec2 disk=rot*(3.2+fold*.88)+.16*phase;
  float turbulence=valueField(disk*3.)+.48*valueField(disk*8.-.12*phase)+.17*valueField(disk*22.);
  float density=fold*64.-turbulence*6.-phase*2.;
  float waves=pow(.5+.5*sin(density),6.);
  float silk=sin(density*2.8+2.*sin(7.*b+fold))*sin(density*1.83);
  float filaments=pow(max(0.,silk),4.);
  float fire=.55+.45*sin(3.*b+fold*2.+turbulence*3.);
  float energy=(.13+.53*fire)*(.47+.57*turbulence+.33*waves+filaments*.68);
  energy*=.45+.78*pow(.5+.5*cos(b+1.1),3.);
  energy*=.26+.99/(1.+abs(k)*3.);
  energy+=1.23*exp(-abs(k)*78.)+.42*exp(-abs(k)*17.);
  vec3 heat=mix(vec3(.12,.019,.013),vec3(1.,.34,.038),smoothstep(.08,.68,energy));
  heat=mix(heat,vec3(1.,.91,.68),smoothstep(.53,1.28,energy));
  vec3 gas=heat*energy*1.28;
  gas+=vec3(.023,.097,.14)*(1.-fire)*turbulence;
  gas=mix(vec3(.005,.009,.016),gas,smoothstep(-.012,.006,k));
  return gas+vec3(1.,.73,.4)*exp(-abs(k)*220.)*.77;
}

// A granular streak layer gives a scale reference and direction of travel.
float streaks(vec2 p,float travel){
  float a=atan(p.y,p.x)/TAU+.5;
  float r=length(p)+.001;
  float strand=floor(a*286.);
  float seed=hash(vec2(strand,4.6));
  float run=fract(log(.02+r)*.63-travel*(.5+seed)+seed*72.);
  float core=1.-smoothstep(0.,.03+.003/r,abs(fract(a*286.)-.5));
  return core*step(.58,seed)*smoothstep(.68,.99,run)*smoothstep(.13,.37,r);
}

// Distort the original relief plates only where air, spray or sand moves.
vec2 flutter(vec2 p,float id) {
  if(uMotion<.5) return p;
  vec2 q=(p-focus(id))*film;
  float r=length(q);
  float w=uClock;
  if(id<.5) {
    vec2 h=q-vec2(-.16,.0);
    float eye=1.-smoothstep(.095,.166,length(h));
    p+=vec2(h.y,-h.x)*eye*.088*sin(w*.49);
  } else if(id<1.5) {
    float tide=smoothstep(.51,.83,p.y)*smoothstep(.024,.14,abs(p.x-.76));
    p+=vec2(.0047*sin(p.y*64.+w*1.4),.008*cos(p.x*27.-w)+.002*sin(p.y*88.+w*3.))*tide;
  } else {
    float orbit=sin(r*70.-w*1.8+atan(q.y,q.x)*3.);
    p+=q*orbit*.022*(1.-smoothstep(.14,.39,r));
  }
  return p;
}
