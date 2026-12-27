precision highp float;
varying vec2 vUv;
uniform sampler2D uA, uB;
uniform vec4 uFrame;
uniform vec2 uPointer;
uniform float uChapter, uTravel, uYaw, uClock, uDispersion, uMotion;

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
  vec2 st = pole + ray.xy / ray.z / film * (1.65 - forward * (.64 + .38 * depth));
  st -= uPointer * mix(vec2(.005,.004),vec2(.019,.019),depth);
  // Attenuate near the plate seams while leaving the center free to move.
  st = mix(uv, st, smoothstep(.0,.048,min(uv.x,1.-uv.x)) * smoothstep(0.,.048,1.-uv.y));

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
    float theta = .52*uYaw + .05*sin(.36*uClock)*uMotion;
    float z = radius * sqrt(max(0.,1.-r2));
    st += axis * (dot(q,axis)*(cos(theta)-1.) - z*sin(theta))*mask/film;
  } else {
    float weight = (1. - smoothstep(.15,.46,length(q))) * (1. - smoothstep(.49,.58,st.y));
    float orbit = weight*(.23*uYaw + .016*sin(uClock*.5)*uMotion);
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

void main() {
  vec2 uv = (vUv - uFrame.xy) / uFrame.zw;
  float t = uTravel;
  vec2 q = (uv - focus(uChapter)) * film;
  float d = length(q);
  // A curved wavefront wipes outward from the planet. A small refraction
  // at the front of the wave hides the seam rather than cutting frames.
  float wave = .31 + .31 * smoothstep(0.,1.52,d);
  float mixAmount = mix(smoothstep(.25,.75,t),smoothstep(wave-.16,wave+.16,t),uMotion);
  float lens = mixAmount*(1.-mixAmount)*uMotion;
  vec2 bend = (q/film) * lens * .31;
  float spread = uDispersion * .008;
  vec3 col = vec3(0.);
  if (mixAmount < 1.) {
    vec2 a = project(uv,uChapter,smoothstep(0.,.86,t)*uMotion);
    col = plate(uA,a-bend,spread);
  }
  if (mixAmount > 0.) {
    vec2 b = project(uv,uChapter+1.,.36*(1.-smoothstep(.18,1.,t))*uMotion);
    col = mix(col,plate(uB,b-bend*.4,spread),mixAmount);
  }
  gl_FragColor = vec4(col,1.);
}
