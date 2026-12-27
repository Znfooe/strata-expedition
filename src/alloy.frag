precision highp float;
varying vec2 vUv;
uniform vec2 pointer;
uniform vec3 data;

// Orthographic signed-distance cast of a deforming droplet. The reflected
// light boxes are analytic too: no cubemap, bitmaps or environment HDR.
float dist(vec3 p) {
  float t=data.x;
  float i=data.y;
  float c=cos(t*.34),s=sin(t*.34);
  p.xz=mat2(c,s,-s,c)*p.xz;
  float k=.31+.17*sin(t*.62);
  float x=sin(3.2*p.y+t)*cos(3.6*p.x+i)*sin(3.1*p.z-t);
  vec3 q=abs(p);
  float outer=mix(length(p),length(q*q)*1.1,.75*max(0.,1.-abs(i-1.)));
  float d=outer-.79+x*(.24+.068*i);
  vec3 moon=vec3(pointer.x*.71,pointer.y*.68,.24)+vec3(cos(t*.98),sin(t*.81),.1)*.61;
  float b=length(p-moon)-k;
  float a=length(p+moon*1.22)-.24;
  float h=clamp(.5+.5*(d-b)/.55,0.,1.);
  d=mix(d,b,h)-.55*h*(1.-h);
  h=clamp(.5+.5*(d-a)/.33,0.,1.);
  return mix(d,a,h)-.33*h*(1.-h);
}

void main(){
  float t=data.x;
  float form=data.y;
  vec2 uv=(vUv-.5)*vec2(data.z,1.)*2.82;
  vec3 pos=vec3(uv,2.1);
  vec3 ray=vec3(0.,0.,-1.);
  for(int i=0;i<36;i++){
    float d=dist(pos);
    if(d<.002 || pos.z< -1.52) break;
    pos+=ray*max(.006,.68*d);
  }
  vec3 back=vec3(.046,.061,.071);
  vec3 col=back;
  if(pos.z> -1.5 && dist(pos)<.028){
    vec2 h=vec2(.004,0.);
    vec3 n=normalize(vec3(dist(pos+h.xyy)-dist(pos-h.xyy),dist(pos+h.yxy)-dist(pos-h.yxy),dist(pos+h.yyx)-dist(pos-h.yyx)));
    vec3 r=reflect(ray,n);
    float band=sin(9.*r.y+2.7*r.x+.62*sin(t)+r.z);
    float soft=exp(-6.*abs(r.y+.27));
    float white=smoothstep(.77,.82,band);
    float edge=1.-smoothstep(.01,.095,abs(r.y+.24));
    vec3 dye=mix(vec3(.42,.61,.97),vec3(1.,.38,.11),smoothstep(.03,1.75,form));
    dye=mix(dye,vec3(.09,.87,.46),smoothstep(2.,3.,form));
    float gloss=pow(1.-abs(n.z),2.);
    col=vec3(.009,.018,.03)+dye*(.18+.25*band+.52*soft)+
        white*(.62+.46*r.x)+.6*edge+gloss*(dye+.24);
    col+=vec3(.93,.97,1.)*pow(max(0.,dot(r,normalize(vec3(-.41,-.82,.29)))),15.);
  }
  gl_FragColor=vec4(col,1.);
}
