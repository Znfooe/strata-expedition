precision highp float;
varying vec2 vUv;
uniform vec2 uSize;
uniform float uTime, uSpin, uTilt, uBody, uZoom;
uniform sampler2D uNoise;

const vec3 space = vec3(7.,11.,16.) / 255.;
const vec3 sun = vec3(-.724,-.665,.184);

mat2 turn(float t) {
  float c = cos(t), s = sin(t);
  return mat2(c,s,-s,c);
}

float sat(float x) { return clamp(x,0.,1.); }
float sq(float x) { return x*x; }

// Adjacent volume slices are packed in R and G, so the surface rotates
// without a longitude seam. The blue channel carries independent grit.
float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  vec2 uv = i.xy + i.z*vec2(37.,17.) + f.xy;
  vec2 n = texture2D(uNoise,(uv+.5)/256.).rg;
  return mix(n.x,n.y,f.z)*2.-1.;
}

// Rotate successive octaves to hide the axes of the noise lattice.
const mat3 basis = mat3(.0,.8,.6, -.8,.36,-.48, -.6,-.48,.64);
float clouds(vec3 p) {
  float n = noise3(p);
  p = basis*p*2.07 + 12.3;
  n += .53*noise3(p);
  p = basis*p*2.11 + 4.7;
  n += .28*noise3(p);
  p = basis*p*2.04 + 32.;
  return n + .145*noise3(p);
}

// Vortices use local tangent planes. Rotate only the gas coordinates;
// the specular reflection, terminator and ring shadows stay in world space.
float cyclone(inout vec3 p, vec3 center, float size, float speed) {
  vec3 right = normalize(vec3(center.z,0.,-center.x));
  vec3 down = cross(center,right);
  vec2 v = vec2(dot(p,right),dot(p,down)*1.52);
  float d = dot(v,v)/sq(size);
  float core = exp(-d)*smoothstep(.5,.8,dot(center,p));
  vec2 shift = turn(speed*core)*v-v;
  p += right*shift.x + down*(shift.y/1.52);
  return core;
}

vec3 atmosphere(vec3 p) {
  float t = uTime*.026;
  // Small wrinkles in the incoming flow break up the spiral's contour.
  p.y += .005*clouds(p*36.);
  float eye = cyclone(p,normalize(vec3(-.39,-.49,.78)),.265,4.85);
  cyclone(p,normalize(vec3(.26,-.22,.94)),.135,-4.1);
  cyclone(p,normalize(vec3(.67,.34,.66)),.215,4.9);
  cyclone(p,normalize(vec3(-.3,.52,-.8)),.29,-5.1);
  vec3 q = p*vec3(3.6,9.3,3.6) + vec3(.0,12.,t);
  float eddy = clouds(q);
  q += vec3(.45,.53,-.3)*eddy;
  float lace = clouds(q*2.68+25.);
  float h = p.y + .052*eddy + .016*lace + .003*clouds(p*68.);
  float belt = noise3(vec3(h*8.,5.,8.)) + .48*noise3(vec3(6.,h*29.,2.));
  float bands = noise3(vec3(h*77.,3.,9.)) + .5*noise3(vec3(4.,7.,h*154.));
  float ice = .36 + .29*belt + .185*bands + .2*lace + .155*eddy;
  ice += .29*smoothstep(.6,.88,eye)-.5*smoothstep(.91,.996,eye);
  vec3 c = mix(vec3(.019,.068,.174),vec3(.106,.344,.78),smoothstep(-.2,.46,ice));
  c = mix(c,vec3(.53,.77,.97),smoothstep(.37,.69,ice));
  c = mix(c,vec3(1.,.995,.94),smoothstep(.56,.91,ice));
  return c * (1.+.084*lace+.072*noise3(p*221.));
}

float strip(float r, float a, float b, float feather) {
  return smoothstep(a-feather,a+feather,r)*(1.-smoothstep(b-feather,b+feather,r));
}

float rings(float r, float feather) {
  float mass = .28*strip(r,1.11,1.35,.065+feather);
  mass += .91*strip(r,1.32,1.58,.009+feather);
  mass += .69*strip(r,1.61,1.79,.007+feather);
  mass += .36*strip(r,1.82,1.845,.006+feather);
  mass *= 1.-.64*strip(r,1.446,1.462,.003+feather);
  mass *= 1.-.57*strip(r,1.712,1.735,.004+feather);
  return mass;
}

vec3 gasGiant(vec2 p, float r, float aa, vec3 sky) {
  mat2 axis = turn(.39);
  vec2 q = axis*p;
  float pitch = .255 + .34*uTilt;
  float s = sin(pitch), c = cos(pitch);
  vec3 light = vec3(axis*sun.xy,sun.z);
  vec3 color = sky;
  if (r < 1.+aa) {
    vec3 n = vec3(q,sqrt(max(0.,1.-r*r)));
    vec3 local = n;
    local.yz = turn(pitch)*n.yz;
    local.xz = turn(uSpin)*local.xz;
    vec3 gas = atmosphere(local);
    float nl = dot(n,light);
    float day = smoothstep(-.19,.46,nl);
    float limb = 1.-n.z;
    float shadow = 0.;
    if (local.y > .0) {
      vec3 hit = n - light*(local.y/(light.y*c-light.z*s));
      shadow = rings(length(hit),.025);
    }
    float lightness = (.15+.9*sqrt(max(.0,nl+.07)))*day*(1.-.59*shadow);
    vec3 lit = gas * (vec3(.048,.075,.13) + lightness);
    lit += vec3(.023,.084,.24)*day*(.21+limb);
    lit += vec3(.34,.65,1.)*sq(sq(limb))*(.095+.98*day);
    lit += vec3(.48,.67,.88)*exp(-16.*n.z)*day;
    color = mix(sky,lit,1.-smoothstep(1.-aa,1.+aa,r));
  }

  // Intersect the equatorial plane analytically, with eclipses in both
  // directions: rings shadow the clouds and the planet eclipses the dust.
  float z = q.y/s;
  float rad = length(vec2(q.x,z));
  if (rad < 1.91 && rad > 1.02 && (q.y > 0. || r > 1.-aa)) {
    float filterWidth = aa*max(1.,abs(z)/(s*rad))*.5;
    float density = rings(rad,filterWidth);
    float grain = texture2D(uNoise,vec2(rad*.39, .69)).b;
    float fine = texture2D(uNoise,vec2(rad*.13, .17)).b;
    float speck = texture2D(uNoise,gl_FragCoord.xy/256.).b;
    density *= .41+.36*fine+.32*grain+.22*speck;
    vec3 hit = vec3(q,z*c);
    float along = min(.0,dot(light,hit));
    float eclipse = smoothstep(.93,1.05,length(hit-along*light));
    float sheen = .79-.24*hit.x+.14*grain;
    vec3 dust = mix(vec3(.44,.61,.8),vec3(1.,.96,.86),fine*.7);
    dust *= sheen*(.075+.925*eclipse);
    dust += vec3(.13,.2,.31)*sat(z*.52);
    float cover = q.y > 0. ? 1. : smoothstep(1.-aa,1.+aa,r);
    color = mix(color,dust,cover*sat(density));
  }
  return color;
}

// F2-F1 is small at the contact between two independent ice plates.
// Evaluate in 3D so a fracture wraps all the way around the moon.
vec2 fissure(vec3 p) {
  vec3 base = floor(p), f = fract(p);
  vec2 best = vec2(9.);
  for (int z=-1;z<=1;z++) {
    for (int y=-1;y<=1;y++) {
      for (int x=-1;x<=1;x++) {
        vec3 cell = vec3(float(x),float(y),float(z));
        vec3 i = base+cell;
        vec3 seed = texture2D(uNoise,(i.xy + i.z*vec2(21.,57.)+.5)/256.).rgb;
        vec3 diff = cell-f+.09+.82*seed;
        float d = dot(diff,diff);
        best = vec2(min(d,best.x),min(max(d,best.x),best.y));
      }
    }
  }
  return vec2(best.y-best.x,best.x);
}

vec3 glacier(vec2 p, float r, float aa, vec3 sky) {
  if (r > 1.+aa) return sky;
  vec3 n = vec3(p,sqrt(max(0.,1.-r*r)));
  vec3 v = n;
  v.xy = turn(-.51)*v.xy;
  v.yz = turn(uTilt)*v.yz;
  v.xz = turn(uSpin)*v.xz;
  vec3 q = basis*v + .6;
  float rock = clouds(q*4.);
  float ridges = clouds(q*29.);
  float grit = clouds(v*117.);
  vec2 fault = fissure(v*4.1 + .17*rock + .069*ridges + .028*grit);
  float d = fault.x;
  float heat = smoothstep(-.5,.65,clouds(v*5.8+11.));
  float lead = exp(-d*36.) + .28*exp(-d*6.);
  float fiber = abs(clouds(q*12.+.27*rock));
  float slab = .54 + .38*rock + .29*ridges + .27*grit - .38*fault.y;
  slab += .18*exp(-fiber*23.) - .2*exp(-fiber*8.);
  vec3 ice = mix(vec3(.023,.087,.115),vec3(.27,.59,.60),smoothstep(-.26,.75,slab));
  ice = mix(ice,vec3(.88,.978,.97),smoothstep(.45,1.02,slab));
  float nl = dot(sun,n);
  float day = smoothstep(-.23,.53,nl);
  vec3 surface = ice*(.075+day*(.43+.72*nl));
  surface *= 1.-.73*exp(-d*8.);
  surface += vec3(.06,.45,.34)*exp(-d*5.)*heat;
  surface += vec3(.38,1.12,.97)*lead*(.084+heat)*(1.+.32*grit);
  surface += vec3(.85,.95,1.)*day*sq(sq(1.-n.z))*.58;
  return mix(sky,surface,1.-smoothstep(1.-aa,1.+aa,r));
}

// Invert a first-order light-bending approximation to find the radius
// at which the ray meets the disc. The receding side arches over the pole.
float bentRadius(float impact, float mu) {
  float shift = (.044+.104*sq(min(0.,mu)))*sq(1.-mu);
  return 2.*impact*impact/(shift + sqrt(shift*shift + 4.*(1.-mu*mu)*impact*impact));
}

vec3 filament(float r, vec2 az, float speed, float doppler) {
  if (r < .56 || r > 3.65) return vec3(0.);
  vec2 orbit = turn(uSpin+speed + 2.8*r)*az;
  float wave = noise3(vec3(orbit*3.,r*16.));
  float h = r + .028*wave + .019*noise3(vec3(orbit*11.,r*29.));
  float stripe = clouds(vec3(orbit*3.2,h*22.));
  float thread = noise3(vec3(orbit*6.,h*54.));
  float falloff = smoothstep(.677,.816,h) * exp(-2.8*max(h-.81,0.));
  float plasma = max(.045, .61 + .5*stripe + .36*thread + .38*wave);
  float hot = falloff*plasma*doppler;
  vec3 gold = mix(vec3(1.,.36,.092),vec3(1.,.79,.46),smoothstep(.07,1.2,hot));
  gold = mix(gold,vec3(1.,.98,.88),smoothstep(.78,1.75,hot));
  return gold*hot;
}

vec3 singularity(vec2 p, float radius, float aa) {
  vec2 q = turn(.205)*p;
  float s = sin(.202+.24*uTilt), c = sqrt(1.-s*s);
  float b = max(radius,.0001);
  vec2 disc = vec2(q.x,q.y/s);
  vec2 az = disc/max(length(disc),.0001);
  float mu = c*az.y;
  float r = bentRadius(b,mu);
  float boost = 1.32-.69*az.x+.48*max(.0,mu);
  float clock = uTime*.23;
  vec3 light = filament(r,az,clock,boost);
  float horizon = .627;
  float d = b-horizon;
  float glow = exp(-abs(d)*9.);
  if (d > 0. && d < .23) {
    float image = horizon+.0065/(d+.001);
    float fold = .52*(1.-smoothstep(.035,.23,d));
    light += fold*filament(bentRadius(image,-mu),-az,clock,boost);
  }
  light += vec3(1.3,.68,.21)*exp(-abs(d)*1.3/max(aa,.004))*(.8-.52*az.x);
  light += vec3(.86,.33,.06)*(.34*glow+.52*exp(-38.*abs(d)))*smoothstep(-.064,.03,d);
  float plane = abs(q.y-s*sqrt(max(.0,.76-q.x*q.x)));
  light += vec3(.64,.29,.069)*exp(-plane*16.-abs(q.x)*.83);
  light += vec3(.3,.13,.031)*exp(-abs(r-.97)*3.7)*boost;
  vec3 sky = mix(vec3(.003,.005,.008),space,smoothstep(.0,.1,d));
  return sky + 1.-exp(-light*1.72);
}

void main() {
  float scale = .31 * min(uSize.x,uSize.y);
  if (uBody < .5) scale = min(scale,.267*uSize.x);
  scale *= uZoom;
  vec2 p = (vUv-.5)*uSize/scale;
  float r = length(p);
  float aa = .72/scale;
  vec3 color;
  if (uBody < 1.5) {
    float outwards = max(0.,r-1.);
    float glow = (.19*exp(-outwards*7.) + .45*exp(-outwards*45.));
    glow *= .045 + .955*sat(dot(p,sun.xy)/max(1.,r));
    vec3 sky = space + (uBody < .5 ? vec3(.29,.58,1.) : vec3(.38,.95,.86))*glow;
    if (uBody < .5) color = gasGiant(p,r,aa,sky);
    else color = glacier(p,r,aa,sky);
  } else {
    color = singularity(p,r,aa);
  }
  vec2 edge = min(vUv,1.-vUv);
  float fade = smoothstep(.0,.058,min(edge.x,edge.y));
  gl_FragColor = vec4(mix(space,color,fade),1.);
}
