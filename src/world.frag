precision highp float;
varying vec2 vUv;
uniform sampler2D uA, uB;
uniform vec4 uFrame;
uniform vec2 uPointer;
uniform float uChapter, uTravel, uYaw, uClock, uDispersion, uMotion;
uniform float uScan, uAspect;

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
  // The top of the film is a clear atmospheric band for tall screens.
  st.y=max(0.,st.y);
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

// @passage

void main() {
  vec2 point=vUv-.5-uPointer*.5;
  float cursor=length(point*vec2(uAspect,1.));
  float pull = (.12*uDispersion + .27*abs(uYaw))*exp(-26.*cursor*cursor);
  vec2 uv=(vUv-uFrame.xy-pull*point)/uFrame.zw;
  float t=uTravel;
  float side=step(.5,t);
  float stage=uChapter+side;
  float leg=min(t,1.-t);
  float dive=smoothstep(.0,.49,leg)*uMotion;
  float through=smoothstep(.105,.421,leg)*uMotion;
  vec2 shape=vec2(uAspect,1.);
  vec2 anchor=uFrame.xy+focus(stage)*uFrame.zw;
  vec2 center=mix(anchor,vec2(.5),smoothstep(.025,.45,leg));
  float phase=t-.5;
  center+=dive*(vec2(sin(phase*9.),sin(phase*13.))*.084+uPointer*.036);
  vec2 q=(vUv-center)*shape;
  float distanceFromEye=length(q);
  float angle=atan(q.y,q.x);
  float ripple=sin(angle*8.+dive*8.+distanceFromEye*4.)*.032+.022*sin(5.*angle-t*26.);
  float rim=mix(-.21,length(shape)*.75+.11,through)-distanceFromEye+ripple;
  float portal=smoothstep(-.14,.14,rim);
  float shear=portal*(1.-portal);
  float direction=mix(-1.,1.,step(.5,uChapter));
  float roll=direction*(dive*1.43+.47*shear)*(1.-side*2.);
  vec2 lens=turn(roll)*q;
  lens*=1.-.62*dive-.33*shear;
  vec2 sceneUV=uv+((lens-q)/shape)/uFrame.zw;
  float spread=uDispersion*.010;
  vec3 col=vec3(0.);
  if(portal<1.) {
    if(uMotion<.5) {
      col=mix(plate(uA,project(uv,uChapter,0.),0.),
              plate(uB,project(uv,uChapter+1.,0.),0.),smoothstep(.12,.88,t));
    } else {
      float push=dive*.56;
      vec2 source=flutter(project(sceneUV,stage,push),stage);
      float shift=spread+shear*.044;
      if(side<.5) col=plate(uA,source,shift);
      else col=plate(uB,source,shift);
    }
  }
  if(portal>0.) {
    float spin=direction*(phase*5.7+.13*sin(uClock*.39));
    vec2 tunnel=turn(spin+uYaw*.62)*q;
    tunnel*=.79+.32*through;
    vec3 medium;
    if(uChapter<.5) medium=fracture(tunnel,t);
    else medium=maelstrom(tunnel,t);
    float dust=streaks(tunnel,3.*t+.12*uClock);
    vec3 tint=uChapter<.5 ? vec3(.45,.83,1.) : vec3(1.,.65,.28);
    col=mix(col,medium,portal);
    col+=tint*(dust*portal+shear*(.32+.95*pow(.5+.5*cos(rim*176.),8.)));
  }
  if(uMotion>.5) {
    float current=uChapter+t;
    vec3 tint=mix(vec3(.82,.95,1.),vec3(1.,.57,.21),smoothstep(1.,2.,current));
    vec2 drift=(uv+uPointer*.045)*vec2(45.,34.)-uClock*vec2(1.15,-.65);
    float seed=hash(floor(drift));
    vec2 flake=fract(drift)-.5+.23*cos(vec2(7.,13.)*seed+uClock);
    float dust=(1.-smoothstep(.005,.056,length(flake*vec2(.56,1.35))))*step(.78,seed);
    col+=tint*dust*smoothstep(.32,.74,uv.y)*.64*(1.-portal);
    float wake=exp(-abs(cursor-.077-.073*uDispersion)*82.);
    col+=vec3(.21,.52,.8)*wake*uDispersion*.47;
  }
  if(uScan>0.) col=spectral(col);
  gl_FragColor=vec4(col,1.);
}
