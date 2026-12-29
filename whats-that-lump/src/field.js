// The blanket's height, once in JS (for the things lying on it) and once in GLSL (for the picture). Keep the two in step.
import * as THREE from 'three';
export const W=13, L=17;
export const F={x:0,z:6,R:.6,amp:1,fx:0,fz:-1,earH:.4,earSep:.4,earW:.2,tail:Array.from({length:6},(_,i)=>({x:0,z:6+i*.3})),rip:{x:0,z:0,t:9,a:0}};
const base=(x,z)=>.08*Math.sin(x*.7+z*.31)*Math.sin(z*.52-x*.2);
export function H(x,z){
  const {R,amp}=F,dx=x-F.x,dz=z-F.z,f=dx*F.fx+dz*F.fz,s=dz*F.fx-dx*F.fz;
  let h=base(x,z);
  if(Math.abs(dx)<R*4.5&&Math.abs(dz)<R*4.5){
    const q=Math.hypot(f/1.14,s)/R,b=Math.exp(-1.3*q*q*q)*R*.92*amp,ew=F.earW*R;
    const g=t=>{const a=(f-.44*R)/ew,c=(s-t)/ew;return Math.exp(-1.6*(a*a+c*c))};
    h+=b+(g(F.earSep*R)+g(-F.earSep*R))*F.earH*R*amp;
    let t=0;for(let i=0;i<6;i++){const p=F.tail[i],w=R*(.3-.025*i),d=((x-p.x)**2+(z-p.z)**2)/(w*w);t=Math.max(t,Math.exp(-1.4*d)*R*(.3-.03*i))}
    h+=t*amp*(1-Math.min(1,b/(.5*R)));
  }
  const r=F.rip;if(r.a>.01){const d=Math.hypot(x-r.x,z-r.z)-r.t*13;h+=r.a*Math.sin(d*1.5)*Math.exp(-d*d/5)}
  return h}
export const U={uL:{value:new THREE.Vector4()},uD:{value:new THREE.Vector4()},uE:{value:new THREE.Vector3()},uT:{value:Array.from({length:6},()=>new THREE.Vector2())},uP:{value:new THREE.Vector4()},uS:{value:.35}};
export function syncField(){U.uL.value.set(F.x,F.z,F.R,F.amp);U.uD.value.set(F.fx,F.fz,0,0);U.uE.value.set(F.earH,F.earSep,F.earW);F.tail.forEach((p,i)=>U.uT.value[i].set(p.x,p.z));U.uP.value.set(F.rip.x,F.rip.z,F.rip.t,F.rip.a);U.uS.value=Math.min(1,.22+F.R*.26)}
export const GLSL=`
uniform vec4 uL,uD,uP;uniform vec3 uE;uniform vec2 uT[6];uniform float uS;
float lumpH(vec2 p){
  float R=uL.z,amp=uL.w;vec2 d=p-uL.xy;float f=dot(d,uD.xy),s=d.y*uD.x-d.x*uD.y;
  float h=.08*sin(p.x*.7+p.y*.31)*sin(p.y*.52-p.x*.2);
  float q=length(vec2(f/1.14,s))/R,b=exp(-1.3*q*q*q)*R*.92*amp,ew=uE.z*R;
  vec2 a=vec2(f-.44*R,s-uE.y*R)/ew,c=vec2(f-.44*R,s+uE.y*R)/ew;
  h+=b+(exp(-1.6*dot(a,a))+exp(-1.6*dot(c,c)))*uE.x*R*amp;
  float t=0.;for(int i=0;i<6;i++){float w=R*(.3-.025*float(i));vec2 e=(p-uT[i])/w;t=max(t,exp(-1.4*dot(e,e))*R*(.3-.03*float(i)));}
  h+=t*amp*(1.-min(1.,b/(.5*R)));
  float an=atan(s,f);h+=.045*R*amp*sin(an*9.+sin(an*4.)*1.6)*exp(-pow((q-1.32)/.34,2.));
  float r=length(p-uP.xy)-uP.z*13.;h+=uP.w*sin(r*1.5)*exp(-r*r/5.);
  return h;}
float warp1(float g,float c,float lim){float d=g-c,D=min(6.,d>0.?lim-c:lim+c),k=smoothstep(0.,1.,abs(d)/max(D,.01));return c+d*mix(uS,1.,k);}
`;
