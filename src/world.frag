precision highp float;
varying vec2 vUv;
uniform sampler2D uA, uB;
uniform vec4 uFrame;
uniform vec2 uPointer;
uniform float uChapter, uTravel, uYaw, uClock, uDispersion, uMotion;
uniform float uScan;

const vec2 film = vec2(1.77778,1.);
vec2 focus(float id) {
  return id < .5 ? vec2(.75,.46) : (id < 1.5 ? vec2(.735,.43) : vec2(.71,.445));
}

// Inverse map a pinhole ray onto a relief plate. The foreground passes
// the camera faster than the sky. Rotate the ray itself on a drag.
vec2 project(vec2 uv, float id, float forward) {
  vec2 pole = focus(id);
  float depth = smoothstep(.36, 1.04, uv.y + (uv.x - .55) * .28);
  vec3 ray = vec3((uv - pole) * film, 1.65);
  float a = uYaw * (.105 + .12 * depth);
  ray.xz = mat2(cos(a),sin(a),-sin(a),cos(a)) * ray.xz;
  vec2 st = pole + ray.xy / ray.z / film * (1.65 - forward * (.87 + .31 * depth));
  st -= uPointer * mix(vec2(.008,.006),vec2(.023,.021),depth);
  // Do not freeze the border while dollying: pull the fast-moving corners
  // inside a soft safety margin only during an outward drag.
  vec2 over = max(st-.965,0.);
  st -= over - .035*over/(over+.035);
  st.x = max(st.x,.001);

  vec2 q = (st - pole) * film;
  if (id < 1.5) {
    // Reconstruct a sphere normal in camera space. Rotate its surface
    // coordinates about a tilted axis, holding the rim and rocky skyline.
    float radius = .335;
    float r2 = dot(q,q) / (radius*radius);
    float mask = 1. - smoothstep(.53, .99, r2);
    vec2 axis = vec2(.92,-.392);
    float h = dot(q,vec2(-axis.y,axis.x));
    if (id < .5) {
      mask *= 1. - smoothstep(.41,.54, st.y + .94*(st.x-.75));
      mask *= smoothstep(.02,.076,abs(h+.025));
    } else {
      mask *= 1. - smoothstep(.35,.47, st.y+.84*(st.x-.735));
    }
    float theta = .52*uYaw + .10*sin(.48*uClock)*uMotion;
    float z = radius * sqrt(max(0.,1.-r2));
    st += axis * (dot(q,axis)*(cos(theta)-1.) - z*sin(theta))*mask/film;
  } else {
    float weight = (1. - smoothstep(.15,.46,length(q))) * (1. - smoothstep(.49,.58,st.y));
    float orbit = weight*(.23*uYaw + .08*sin(uClock*.7)*uMotion);
    st += vec2(-q.y, q.x*.28)*orbit/film;
  }
  // The portrait sky is mirrored in a narrow clear strip above the horizon.
  if (st.y < 0.) st.y = abs(mod(-st.y+.055,.11)-.055);
  return st;
}

vec3 plate(sampler2D tex, vec2 p, float spread) {
  vec3 rgb = texture2D(tex,p).rgb;
  if (spread > .000001) {
    vec2 shift = (vUv - .5 + vec2(.32,-.08)) * spread;
    rgb.r = texture2D(tex,p+shift).r;
    rgb.b = texture2D(tex,p-shift).b;
  }
  return rgb;
}

float hash(vec2 p) {
  vec3 p3 = fract(p.xyx * vec3(.1031,.103,.0973));
  p3 += dot(p3,p3.yzx + 33.33);
  return fract((p3.x+p3.y)*p3.z);
}

// False-colour elevation contours and calibration marks. The moving
// wavefront is locked to the physical switch, not to a wall-clock timer.
vec3 spectral(vec3 col) {
  float l = dot(col,vec3(.27,.63,.10));
  float heat = clamp((1.-l)*.54 + max(col.b-col.r,0.)*1.9 + max(col.r-col.g,0.)*1.7,0.,1.);
  vec3 field = mix(vec3(.012,.046,.101), vec3(.06,.31,.59),smoothstep(.07,.45,heat));
  field = mix(field,vec3(.27,.79,1.),smoothstep(.43,.65,heat));
  field = mix(field,vec3(1.,.32,.066),smoothstep(.67,.78,heat));
  field = mix(field,vec3(1.,.91,.59),smoothstep(.8,1.,heat));
  float line = abs(fract(heat*14.)-.5);
  field += .18*(1.-smoothstep(.0,.06,line))*smoothstep(.17,.33,heat);
  vec2 gr = abs(fract(gl_FragCoord.xy/55.)-.5);
  float marks = (1.-step(.018,min(gr.x,gr.y)))*(1.-step(.085,max(gr.x,gr.y)));
  field *= .94+.06*sin(gl_FragCoord.y*2.1);
  field += vec3(.42,.71,.9)*marks*.55;
  float edge = uScan*1.4 - vUv.x - .2*(1.-vUv.y)-.10;
  return mix(col,field,mix(uScan,smoothstep(-.09,.09,edge),uMotion)) + vec3(.15,.42,.64)*exp(-abs(edge)*95.)*uMotion;
}

void main() {
  vec2 ray = (vUv - uPointer*.5 - .5) / uFrame.zw;
  vec2 radius = ray * film;
  float r = length(radius);
  float pull = (.11 * uDispersion + .22*abs(uYaw))*exp(-26.*r*r);
  vec2 uv = (vUv - uFrame.xy) / uFrame.zw - pull*ray;
  float t = uTravel;
  vec2 q = (uv - focus(uChapter)) * film;
  float d = length(q);
  // A curved wavefront wipes outward from the planet. A small refraction
  // at the front of the wave hides the seam rather than cutting frames.
  float filament = sin(12.*q.x+sin(q.y*17.))*sin(12.*q.y-t*7.);
  float wave = .37 + .25*smoothstep(0.,1.42,d) + .034*filament;
  float mixAmount = mix(smoothstep(.12,.88,t),smoothstep(wave-.21,wave+.21,t),uMotion);
  float lens = mixAmount*(1.-mixAmount)*uMotion;
  vec2 bend = (q/film) * lens * .39 + vec2(-q.y,q.x) * lens*.052;
  float spread = uDispersion * .008;
  vec3 col = vec3(0.);
  if (mixAmount < 1.) {
    vec2 a = project(uv,uChapter,smoothstep(0.,.86,t)*uMotion);
    col = plate(uA,a-bend,spread);
  }
  if (mixAmount > 0.) {
    vec2 b = project(uv,uChapter+1.,.6*(1.-smoothstep(.10,1.,t))*uMotion);
    col = mix(col,plate(uB,b-bend*.4,spread),mixAmount);
  }
  if (lens > .0) {
    float ridge = d*131. + filament*3. - t*32.;
    float trace = pow(.5+.5*sin(ridge),7.);
    float front = 1.-smoothstep(.01,.15,abs(wave-t));
    col += vec3(.55,.69,.85) * lens * front * (trace*.63+.32);
  }
  if (uMotion > .0 && uv.y>.35) {
    // Wind over the ridge, spray at the waterline, sand on the last dune.
    float current = uChapter + t;
    vec2 drift = (uv+uPointer*.035)*vec2(41.,31.) - uClock*vec2(1.25,-.58);
    float seed = hash(floor(drift));
    vec2 flake = fract(drift)-.5+.25*cos(vec2(7.,13.)*seed+uClock);
    float dust = (1.-smoothstep(.005,.047,length(flake*vec2(.64,1.35))))*step(.81,seed);
    vec3 tint = mix(vec3(.8,.93,1.),vec3(1.,.59,.2),smoothstep(1.,2.,current));
    col += dust*tint*smoothstep(.35,.78,uv.y)*.6;
  }
  if (uScan > .0) col = spectral(col);
  gl_FragColor = vec4(col,1.);
}
