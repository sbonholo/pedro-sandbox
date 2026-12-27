// All the pictures are drawn by these little GPU programs. No image files are used.
const NOISE3 = `
float hash3(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=0.5,s=0.0; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
`;
const NOISE2 = `
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 x){ vec2 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float a=0.5,s=0.0; for(int i=0;i<5;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(3.1,1.7); a*=0.5; } return s; }
`;

export const PLANET_V = `
varying vec3 vObj; varying vec3 vN; varying vec3 vV;
void main(){ vObj=position; vec4 wp=modelMatrix*vec4(position,1.0); vN=normalize(mat3(modelMatrix)*normal); vV=cameraPosition-wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`;
export const PLANET_F = `
uniform vec3 cA; uniform vec3 cB; uniform vec3 cC; uniform vec3 atmo; uniform vec3 lightDir;
uniform float seed; uniform float kind; uniform float time;
varying vec3 vObj; varying vec3 vN; varying vec3 vV;
${NOISE3}
void main(){
  vec3 p=normalize(vObj); vec3 n=normalize(vN); vec3 v=normalize(vV);
  vec3 q=p+seed; vec3 col; vec3 em=vec3(0.0); float spec=0.0;
  if(kind<0.5){
    float h=fbm(q*2.1); float d=fbm(q*6.0+3.0);
    float land=smoothstep(0.47,0.54,h+(d-0.5)*0.12);
    vec3 sea=mix(cA*0.5,cA,smoothstep(0.3,0.5,h));
    vec3 ground=mix(cB,cC,smoothstep(0.5,0.72,d+(h-0.5)));
    col=mix(sea,ground,land);
    float cap=smoothstep(0.74,0.86,abs(p.y)+(d-0.5)*0.25); col=mix(col,vec3(0.82,0.88,0.94),cap);
    float cl=smoothstep(0.52,0.74,fbm(q*3.2+vec3(time*0.03,0.0,7.0))); col=mix(col,vec3(0.88,0.9,0.93),cl*0.55);
    spec=(1.0-land)*(1.0-cl);
  } else if(kind<1.5){
    float w=fbm(q*vec3(1.4,5.0,1.4));
    float b=sin(p.y*10.0+w*6.0+seed)*0.5+0.5;
    float b2=fbm(vec3(q.x*2.5,p.y*18.0+w*3.0,q.z*2.5));
    col=mix(cA,cB,smoothstep(0.15,0.85,b)); col=mix(col,cC,smoothstep(0.5,0.8,b2)*0.75);
    spec=0.15;
  } else if(kind<2.5){
    float h=fbm(q*2.6); float r=1.0-abs(2.0*fbm(q*3.4+5.0)-1.0);
    float crack=pow(clamp(r,0.0,1.0),9.0);
    col=mix(cA,cB,smoothstep(0.3,0.7,h));
    float pulse=0.75+0.25*sin(time*1.7+seed);
    em=cC*(crack*3.4*pulse+smoothstep(0.6,0.8,h)*0.9);
  } else {
    float h=fbm(q*3.0); float f=1.0-abs(2.0*fbm(q*5.0+2.0)-1.0);
    col=mix(cA,cB*0.86,smoothstep(0.4,0.72,h)); col=mix(col,cC,pow(clamp(f,0.0,1.0),4.0)*0.9); col=mix(col,cC*0.7,smoothstep(0.45,0.3,h)*0.6);
    spec=0.8;
  }
  float ndl=dot(n,lightDir);
  float day=smoothstep(-0.2,0.55,ndl);
  vec3 lit=col*(0.03+0.9*day);
  vec3 hv=normalize(lightDir+v); lit+=vec3(1.0,0.96,0.9)*pow(max(dot(n,hv),0.0),60.0)*spec*day*0.7;
  float fr=pow(1.0-max(dot(n,v),0.0),2.6);
  lit+=atmo*fr*(0.16+0.75*day);
  gl_FragColor=vec4(lit+em,1.0);

#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export const RING_V = `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
export const RING_F = `
uniform vec3 color; uniform float alpha; uniform float dashes; uniform float spin; uniform float time; varying vec2 vP;
void main(){ float m=1.0; if(dashes>0.5){ float a=atan(vP.y,vP.x)/6.2831853; float f=fract(a*dashes+time*spin); m=smoothstep(0.0,0.1,f)*smoothstep(0.62,0.5,f); } gl_FragColor=vec4(color*alpha*m,1.0); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export const BAND_F = `
uniform vec3 color; uniform float seed; varying vec2 vP;
void main(){ float t=(length(vP)-1.26)/0.30; float b=0.6+0.4*sin(t*7.0+seed*5.0); float gap=smoothstep(0.02,0.07,abs(t-0.58)); float e=smoothstep(0.0,0.1,t)*smoothstep(1.0,0.86,t)*gap; gl_FragColor=vec4(color*b*0.6,e*(0.45+0.3*b)); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export const BG_V = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.999,1.0); }`;
export const BG_F = `
varying vec2 vUv; uniform vec2 off; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform float time; uniform float aspect;
${NOISE2}
void main(){
  vec2 p=(vUv-0.5)*vec2(aspect,1.0)*1.7+off;
  float a=fb(p*1.1+vec2(0.0,time*0.008));
  float b=fb(p*2.3+vec2(a*1.8,-a*1.2)+4.0);
  float m=smoothstep(0.36,0.78,b);
  vec3 col=c1*(0.3+0.45*a);
  col=mix(col,c2*0.55,m*0.78);
  col+=c3*pow(smoothstep(0.5,0.9,a*b*2.5),2.0)*0.3;
  float vg=1.0-dot(vUv-0.5,vUv-0.5)*1.5;
  gl_FragColor=vec4(col*clamp(vg,0.0,1.0),1.0);

#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export const STAR_V = `
attribute float sz; attribute float ph; uniform float camY; uniform float time; uniform float pr; varying float vA;
void main(){ vec3 p=position; p.y=camY+mod(p.y-camY+110.0,220.0)-110.0; gl_PointSize=sz*pr; vA=(0.55+0.45*sin(time*ph+ph*40.0))*(sz>3.0?1.5:0.7); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0); }`;
export const STAR_F = `varying float vA; void main(){ float a=smoothstep(0.5,0.05,length(gl_PointCoord-0.5)); gl_FragColor=vec4(vec3(0.8,0.9,1.0)*vA*a,1.0); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export const WAVE_V = `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const WAVE_F = `
varying vec3 vW; uniform float waveY; uniform float time;
${NOISE2}
void main(){
  float wob=sin(vW.x*0.9+time*2.0)*0.22+sin(vW.x*2.3-time*3.1)*0.1+(n2(vec2(vW.x*1.3,time*0.9))-0.5)*0.6;
  float d=(waveY+wob)-vW.y;
  vec3 hot=vec3(1.9,0.36,0.95);
  if(d<0.0){ float g=exp(d*2.4); gl_FragColor=vec4(hot*0.5*g,g*0.6); }
  else {
    vec2 w=vW.xy*0.34+vec2(0.0,-time*0.22);
    float s1=fb(w+vec2(time*0.05,0.0)); float s2=fb(w*1.9+vec2(s1*2.2,-s1*1.6)+vec2(0.0,time*0.12));
    vec3 deep=mix(vec3(0.015,0.0,0.04),vec3(0.3,0.03,0.4),smoothstep(0.3,0.75,s2));
    deep+=vec3(1.3,0.25,0.9)*pow(smoothstep(0.55,0.85,s2),3.0)*smoothstep(7.0,0.6,d)*0.55;
    gl_FragColor=vec4(mix(hot,deep,smoothstep(0.0,0.7,d)),1.0);
  }

#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export const WALL_V = `varying vec2 vUv; varying float vY; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vY=w.y; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const WALL_F = `
uniform vec3 color; uniform float flash; uniform float time; varying vec2 vUv; varying float vY;
void main(){ float core=smoothstep(1.0,0.0,abs(vUv.x-0.5)*2.0); float ends=smoothstep(0.0,0.2,vUv.y)*smoothstep(1.0,0.8,vUv.y); float run=0.55+0.45*sin(vY*0.9-time*3.0); gl_FragColor=vec4(color*(0.55*run+flash*3.0)*core*ends,1.0); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export const TRAIL_V = `attribute float a; varying float vA; void main(){ vA=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
export const TRAIL_F = `uniform vec3 color; uniform float power; varying float vA; void main(){ gl_FragColor=vec4(color*vA*vA*vA*power,1.0); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export const AIM_V = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
export const AIM_F = `
uniform vec3 color; uniform float alpha; uniform float len; uniform float fade; uniform float time; varying vec2 vUv;
void main(){ float f=fract(vUv.x*len*1.25-time*2.6); float d=smoothstep(0.0,0.12,f)*smoothstep(0.62,0.5,f); float e=smoothstep(0.0,0.7,1.0-abs(vUv.y-0.5)*2.0); float fd=mix(1.0,1.0-vUv.x,fade); gl_FragColor=vec4(color*alpha*d*e*fd,1.0); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export const PART_V = `
attribute float size; attribute vec3 pc; uniform float scale; varying vec3 vC;
void main(){ vC=pc; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*scale/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }`;
export const PART_F = `varying vec3 vC; void main(){ float a=smoothstep(0.5,0.0,length(gl_PointCoord-0.5)); gl_FragColor=vec4(vC*a*a,1.0); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
