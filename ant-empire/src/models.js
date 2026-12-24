import * as THREE from 'three';
import {TAU,clamp,lerp,rng,fbm,vn} from './core.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// ---- skinned-by-shader critter builder ----
class CB{constructor(){this.p=[];this.n=[];this.a=[];this.v=[];this.m=[];this.i=[]}
 grid(rows,cols,f,o,wrap=true){const b=this.p.length/3,P=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const q=f(j/(rows-1),i/cols,j,i);P.push(q)}
  const at=(j,i)=>P[clamp(j,0,rows-1)*cols+((i%cols)+cols)%cols];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const q=at(j,i);const du=at(j,i+1).clone().sub(at(j,i-1)),dv=at(j+1,i).clone().sub(at(j-1,i));let n=du.cross(dv);if(n.lengthSq()<1e-14)n=(o.pole?o.pole(j<rows/2):V(0,1,0));n.normalize();
   this.p.push(q.x,q.y,q.z);this.n.push(n.x,n.y,n.z);const al=o.along?o.along(j/(rows-1)):0;this.a.push(o.part||0,o.phase||0,al,o.side||0);const pv=o.piv||[0,0,0];this.v.push(...pv);const m=o.mask?o.mask(j/(rows-1),i/cols):[0,0,0];this.m.push(...m)}
  for(let j=0;j<rows-1;j++)for(let i=0;i<cols;i++){const A=b+j*cols+i,B=b+j*cols+(i+1)%cols,C=A+cols,D=B+cols;this.i.push(A,B,C,B,D,C)}return this}
 // rings: [z,y,rx,ry] from front (+z) to back
 loft(R,seg,sub,o){const n=R.length-1;const s=t=>{const k=Math.min(n-1,Math.floor(t*n)),f=t*n-k,q=i=>R[clamp(i,0,n)];const c=(a,b,c,d)=>.5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f*f*f);return[0,1,2,3].map(i=>{const v=c(q(k-1)[i],q(k)[i],q(k+1)[i],q(k+2)[i]);return i>1?Math.max(0,v):v})};
  return this.grid(sub,seg,(t,u)=>{const r=s(t),a=-u*TAU;let x=Math.cos(a)*r[2],y=Math.sin(a)*r[3],z=r[0];if(o.def){const d=o.def(x,y,z,t,u);x=d[0];y=d[1];z=d[2]}return V(x+(o.x||0),y+r[1],z)},{...o,pole:f=>V(0,0,f?1:-1)})}
 ell(x,y,z,a,b,c,s,r,o={}){return this.grid(r,s,(t,u)=>{const p=t*Math.PI,q=-u*TAU;return V(x+Math.cos(q)*Math.sin(p)*a,y+Math.sin(q)*Math.sin(p)*b,z+Math.cos(p)*c)},{...o,pole:f=>V(0,0,f?1:-1)})}
 tube(pts,rad,s,r,o={}){const c=new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal');const L=rad.length-1;return this.grid(r,s,(t,u)=>{const p=c.getPoint(t),g=c.getTangent(t),up=Math.abs(g.y)>.95?V(1,0,0):V(0,1,0),a=g.clone().cross(up).normalize(),b=a.clone().cross(g);const k=Math.min(L-1,Math.floor(t*L)),R=lerp(rad[k],rad[k+1],t*L-k);const q=u*TAU;return p.addScaledVector(a,Math.cos(q)*R*(o.fx||1)).addScaledVector(b,Math.sin(q)*R*(o.fy||1))},{...o,along:o.along,pole:f=>c.getTangent(f?0:1).multiplyScalar(f?-1:1)})}
 hair(p,d,l,w,o){const c=V(...p),n=V(...d).normalize(),a=n.clone().cross(V(.3,.2,1)).normalize().multiplyScalar(w),b=this.p.length/3;const t=c.clone().addScaledVector(n,l);for(const q of[c.clone().add(a),c.clone().sub(a),t]){this.p.push(q.x,q.y,q.z);this.n.push(n.x,n.y,n.z);this.a.push(o.part||0,0,0,0);this.v.push(0,0,0);this.m.push(0,0,.75)}this.i.push(b,b+1,b+2,b+2,b+1,b);return this}
 geo(neck,waist){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('aA',new THREE.Float32BufferAttribute(this.a,4));g.setAttribute('aPiv',new THREE.Float32BufferAttribute(this.v,3));g.setAttribute('aM',new THREE.Float32BufferAttribute(this.m,3));g.setIndex(this.i);g.boundingSphere=new THREE.Sphere(V(0,0,0),2);g.userData={neck,waist};return g}}
const legs=(b,list,hi,R=1)=>{for(const L of list)for(const s of[-1,1]){const ph=(L.t^(s>0?1:0))?Math.PI:0;const h=[s*L.h[0],L.h[1],L.h[2]],k=[s*L.k[0],L.k[1],L.k[2]],f=[s*L.f[0],0.004,L.f[1]];
  const m1=[lerp(h[0],k[0],.5),lerp(h[1],k[1],.55)+.012,lerp(h[2],k[2],.5)],sh=[lerp(k[0],f[0],.58),.085*(L.k[1]/.33),lerp(k[2],f[2],.58)],an=[lerp(k[0],f[0],.82),.02,lerp(k[2],f[2],.82)];
  b.tube([h,m1,k,sh,an,f],[.026,.031,.022,.017,.011,.008,.006].map(v=>v*R),hi?6:4,hi?15:7,{part:3,phase:ph,side:s,piv:h,along:t=>Math.min(1,t*1.15),mask:t=>[0,t>.3&&t<.36?.35:0,t>.75?.25:0]});
  if(hi){for(let i=0;i<7;i++){const t=.42+i*.07,x=lerp(k[0],f[0],(t-.35)*1.4),z=lerp(k[2],f[2],(t-.35)*1.4),y=lerp(k[1],.02,Math.min(1,(t-.35)*1.7));b.hair([x,y,z],[s*.5,.4,(i%2?1:-1)*.8],.035,.0025,{part:3});const q=b.a.length;for(let v=1;v<4;v++){b.a[q-v*4]=3;b.a[q-v*4+1]=ph;b.a[q-v*4+2]=t;b.a[q-v*4+3]=s}const w=b.v.length;for(let v=0;v<3;v++){b.v[w-9+v*3]=h[0];b.v[w-8+v*3]=h[1];b.v[w-7+v*3]=h[2]}}}}};
export function antGeo(hi){const b=new CB(),r=rng(5);const S=hi?18:9;
 // head: heart-shaped, narrowing to the jaws
 b.loft([[.485,.205,.012,.012],[.47,.21,.062,.05],[.42,.222,.1,.078],[.345,.235,.123,.092],[.275,.238,.112,.082],[.232,.232,.06,.05],[.222,.23,.012,.012]],S,hi?18:8,{part:1,def:(x,y,z,t)=>[x,y,z-(t>.62?Math.max(0,.05-Math.abs(x))*.7*(t-.62)*-2.4:0)],mask:(t,u)=>[0,(t<.12?.35:0),0]});
 for(const s of[-1,1]){b.ell(s*.094,.262,.362,.026,.034,.04,hi?10:6,hi?8:5,{part:1,mask:()=>[0,1,0]});
  b.tube([[s*.05,.268,.425],[s*.1,.315,.47],[s*.165,.345,.52]],[.013,.011,.0135],hi?6:4,hi?7:3,{part:4,side:s,piv:[s*.05,.268,.425],along:t=>t*.4});
  b.tube([[s*.165,.345,.52],[s*.172,.31,.6],[s*.15,.235,.7],[s*.125,.165,.775]],[.012,.0125,.0135,.0165,.017,.006],hi?6:4,hi?14:5,{part:4,side:s,piv:[s*.05,.268,.425],along:t=>.4+t*.6,mask:(t)=>[0,(Math.sin(t*62)>.55?.3:0),t*.15]});
  b.tube([[s*.058,.19,.445],[s*.078,.178,.5],[s*.058,.168,.555],[s*.008,.162,.588]],[.027,.032,.026,.006],hi?7:4,hi?9:4,{part:5,side:s,piv:[s*.055,.19,.445],fy:.55,mask:t=>[0,.25+t*.5,0]});
  if(hi)for(let i=0;i<4;i++)b.hair([s*(.052-i*.012),.166,.53+i*.013],[-s,0,.35],.022,.008,{part:5});if(hi){const q=b.a.length;for(let v=0;v<12;v++){b.a[q-1-v*4]=s;const w=b.v.length-3-v*3;b.v[w]=s*.055;b.v[w+1]=.19;b.v[w+2]=.445;b.m[w+2]=0;b.m[w+1]=.7}}}
 // mesosoma with three humps, petiole node
 b.loft([[.235,.228,.022,.022],[.215,.238,.05,.052],[.165,.25,.076,.07],[.105,.245,.07,.07],[.065,.226,.053,.055],[.02,.222,.058,.058],[-.045,.208,.052,.052],[-.09,.188,.03,.032],[-.105,.182,.012,.012]],hi?16:8,hi?22:9,{part:0,mask:t=>[0,Math.max(0,1-Math.abs(t-.46)*22)*.35,0]});
 b.loft([[-.095,.185,.014,.014],[-.12,.19,.02,.02],[-.142,.212,.03,.052],[-.165,.19,.02,.022],[-.185,.188,.013,.014]],hi?9:6,hi?9:5,{part:0});
 // gaster: overlapping tergites
 b.loft([[-.172,.192,.014,.014],[-.19,.2,.06,.058],[-.24,.222,.118,.112],[-.315,.23,.144,.136],[-.4,.222,.132,.124],[-.475,.204,.09,.082],[-.52,.19,.04,.036],[-.538,.184,.006,.006]],hi?20:10,hi?44:10,{part:2,def:(x,y,z,t)=>{const k=(t*5.2)%1,q=t>.12&&t<.9?1+(k-.5)*.055:1;return[x*q,y*q,z]},mask:t=>{const k=(t*5.2)%1;return[1,k>.9&&t<.9?.45:0,k<.09&&t>.15&&t<.92?.55:0]}});
 legs(b,[{t:0,h:[.052,.19,.18],k:[.2,.33,.29],f:[.34,.47]},{t:1,h:[.05,.18,.09],k:[.25,.335,.08],f:[.45,.05]},{t:0,h:[.045,.175,-.01],k:[.215,.34,-.12],f:[.385,-.43]}],hi);
 if(hi)for(let i=0;i<120;i++){const u=r()*TAU,q=r();if(i<70){const a=Math.sin(u)*.9,z=-.23-q*.27,w=Math.sin(Math.acos(clamp((z+.32)/.22,-1,1)));if(a<-.2)continue;b.hair([Math.cos(u)*.14*w,.225+a*.132*w,z],[Math.cos(u),a+.2,-.7],.05,.0022,{part:2})}else if(i<98){const a=Math.abs(Math.sin(u));b.hair([Math.cos(u)*.065,.235+a*.062,.18-q*.2],[Math.cos(u),a+.3,-.3],.04,.002,{part:0})}else{const a=Math.abs(Math.sin(u));b.hair([Math.cos(u)*.1,.235+a*.08,.29+q*.12],[Math.cos(u),a,.5],.035,.002,{part:1})}}
 return b.geo([0,.228,.235],[0,.19,-.178])}
export function beetleGeo(){const b=new CB();
 b.loft([[.6,.2,.02,.02],[.56,.21,.1,.07],[.48,.22,.14,.1],[.4,.23,.12,.1]],14,10,{part:1,mask:()=>[0,.5,0]});
 for(const s of[-1,1]){b.ell(s*.12,.25,.5,.03,.035,.04,8,6,{part:1,mask:()=>[0,1,0]});b.tube([[s*.07,.24,.56],[s*.17,.28,.7],[s*.27,.24,.8]],[.012,.011,.013,.017],5,9,{part:4,side:s,piv:[s*.07,.24,.56],along:t=>t});b.tube([[s*.06,.18,.56],[s*.09,.17,.65],[s*.02,.16,.71]],[.028,.028,.006],6,7,{part:5,side:s,piv:[s*.06,.18,.56],mask:()=>[0,.6,0]})}
 b.loft([[.43,.23,.08,.06],[.39,.25,.2,.13],[.27,.27,.265,.17],[.17,.27,.25,.16],[.15,.25,.1,.08]],20,12,{part:0});
 b.loft([[.18,.26,.1,.08],[.14,.28,.25,.17],[-.05,.31,.33,.235],[-.3,.3,.33,.22],[-.52,.25,.22,.14],[-.62,.2,.05,.04]],28,24,{part:2,def:(x,y,z,t,u)=>{const g=y>0?1-.03*Math.pow(Math.abs(Math.sin(x*38)),6):.78;const seam=y>0&&Math.abs(x)<.012?.93:1;return[x,y*g*seam,z]},mask:(t,u)=>[1,0,0]});
 legs(b,[{t:0,h:[.13,.18,.3],k:[.36,.33,.4],f:[.5,.6]},{t:1,h:[.15,.17,.08],k:[.42,.34,.08],f:[.62,.05]},{t:0,h:[.14,.17,-.12],k:[.4,.35,-.22],f:[.56,-.55]}],true,1.55);return b.geo([0,.23,.4],[0,.26,.18])}
export function spiderGeo(){const b=new CB(),r=rng(8);
 b.loft([[.34,.24,.05,.04],[.3,.26,.11,.09],[.16,.29,.16,.12],[0,.27,.13,.1],[-.06,.25,.03,.03]],16,12,{part:0});
 for(const s of[-1,1]){b.ell(s*.032,.32,.32,.022,.022,.02,7,6,{part:0,mask:()=>[0,1,0]});b.ell(s*.078,.325,.29,.016,.016,.016,6,5,{part:0,mask:()=>[0,1,0]});b.tube([[s*.045,.25,.33],[s*.055,.18,.38],[s*.035,.1,.37]],[.034,.03,.004],7,7,{part:5,side:s,piv:[s*.045,.25,.33],mask:t=>[0,t*.8,0]});b.tube([[s*.08,.22,.31],[s*.14,.26,.42],[s*.13,.1,.52]],[.02,.017,.02,.008],6,8,{part:4,side:s,piv:[s*.08,.22,.31],along:t=>t})}
 b.loft([[-.05,.26,.03,.03],[-.09,.28,.14,.13],[-.27,.33,.235,.22],[-.46,.31,.2,.18],[-.6,.25,.07,.06],[-.63,.24,.01,.01]],22,18,{part:2,mask:(t,u)=>[1,0,Math.sin(t*22)*Math.cos(u*TAU*3)>.35?.5:0]});
 legs(b,[{t:0,h:[.1,.24,.24],k:[.38,.62,.52],f:[.72,.95]},{t:1,h:[.13,.24,.16],k:[.5,.66,.25],f:[.98,.4]},{t:0,h:[.13,.24,.08],k:[.5,.64,-.06],f:[.98,-.2]},{t:1,h:[.1,.24,.01],k:[.4,.64,-.32],f:[.76,-.85]}],true,1.15);
 for(let i=0;i<160;i++){const u=r()*Math.PI,z=-.12-r()*.42,w=Math.sin(Math.acos(clamp((z+.32)/.3,-1,1)));b.hair([Math.cos(u)*.22*w,.31+Math.sin(u)*.2*w,z],[Math.cos(u),Math.sin(u)+.2,-.4],.06,.003,{part:2})}return b.geo([0,.26,.3],[0,.26,-.05])}
export function bugGeo(){const b=new CB();// springtail / aphid-like small prey
 b.loft([[.4,.2,.02,.02],[.34,.21,.1,.09],[.24,.22,.09,.09]],10,8,{part:1});b.loft([[.26,.22,.05,.05],[.15,.25,.15,.14],[-.1,.27,.19,.18],[-.32,.24,.13,.12],[-.45,.2,.03,.03]],14,20,{part:2,def:(x,y,z,t)=>{const q=1+.05*Math.sin(t*34);return[x*q,y*q,z]},mask:()=>[1,0,0]});
 for(const s of[-1,1]){b.ell(s*.075,.25,.33,.022,.025,.025,6,5,{part:1,mask:()=>[0,1,0]});b.tube([[s*.05,.25,.37],[s*.13,.3,.5],[s*.2,.24,.62]],[.011,.01,.01],4,6,{part:4,side:s,piv:[s*.05,.25,.37],along:t=>t})}
 legs(b,[{t:0,h:[.07,.17,.2],k:[.2,.22,.27],f:[.28,.34]},{t:1,h:[.09,.17,.08],k:[.24,.22,.08],f:[.33,.06]},{t:0,h:[.08,.17,-.05],k:[.22,.22,-.12],f:[.3,-.24]}],false,.9);return b.geo([0,.21,.27],[0,.22,.22])}
const ANIM=`
attribute vec4 aA;attribute vec3 aPiv;attribute vec3 aM;attribute vec4 iMeta;attribute vec4 iShape;attribute vec3 iColA;attribute vec3 iColB;uniform float uT;uniform vec3 uNeck;uniform vec3 uWaist;
void rotY(inout vec3 v,float a){float s=sin(a),c=cos(a);v.xz=vec2(c*v.x+s*v.z,-s*v.x+c*v.z);}void rotX(inout vec3 v,float a){float s=sin(a),c=cos(a);v.yz=vec2(c*v.y-s*v.z,s*v.y+c*v.z);}
void critter(inout vec3 p,inout vec3 n){float k=aA.x,sd=iMeta.w,amp=iMeta.y;
 if(k>2.5&&k<3.5){float ph=iMeta.x+aA.y;vec3 q=p-aPiv;q.xz*=iShape.z;float idle=(1.-amp)*sin(uT*1.3+sd*9.+aA.y+aPiv.z*20.)*.03;float yw=-aA.w*(sin(ph)*.36*amp+idle);rotY(q,yw);rotY(n,yw);q.y+=max(0.,cos(ph))*.15*amp*aA.z*aA.z;p=aPiv+q;}
 else{if(k>3.5&&k<4.5){vec3 q=p-aPiv;float w=uT*(3.+amp*4.)+sd*17.+aA.w*1.7;float a=sin(w)*.28*aA.z+sin(w*.37)*.2,b=(sin(w*1.31)*.24+.05)*aA.z;rotY(q,a);rotX(q,b);p=aPiv+q;}
  else if(k>4.5){vec3 q=(p-aPiv)*iShape.w;float a=aA.w*(.12+iMeta.z*(.42+.42*sin(uT*13.+sd*5.)));rotY(q,a);p=aPiv+q;}
  if(k>.5&&k<1.5||k>3.5){vec3 q=(p-uNeck)*iShape.x;float a=sin(uT*1.1+sd*11.)*.09,b=sin(uT*.8+sd*7.)*.05-iMeta.z*.16;rotY(q,a);rotX(q,b);p=uNeck+q;}
  else if(k>1.5&&k<2.5){vec3 q=(p-uWaist)*iShape.y*(1.+.018*sin(uT*2.2+sd*13.));q.y+=(iShape.y-1.)*.05;p=uWaist+q;}
  p.y+=sin(iMeta.x*2.)*.012*amp;}}`;
const timeU={value:0};export const critterTime=timeU;
function patch(m,geo,color){m.onBeforeCompile=s=>{s.uniforms.uT=timeU;s.uniforms.uNeck={value:V(...geo.userData.neck)};s.uniforms.uWaist={value:V(...geo.userData.waist)};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+ANIM+(color?'varying vec4 vC;':''));
  if(color){s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=normal;vec3 cP=position;critter(cP,objectNormal);vC=vec4(mix(iColA,iColB,aM.x),aM.y);vC.rgb=mix(vC.rgb,vC.rgb*.45+vec3(.30,.21,.12),aM.z);vC.rgb*=1.-.5*smoothstep(.2,.02,position.y)*step(aA.x,2.5);').replace('#include <begin_vertex>','vec3 transformed=cP;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vC;').replace('#include <color_fragment>','diffuseColor.rgb*=mix(vC.rgb,vec3(.012,.01,.01),vC.a);').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.12,vC.a*vC.a);')
    .replace('#include <opaque_fragment>','float fr=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),3.);outgoingLight+=fr*(vC.rgb*.9+vec3(.05,.045,.035));\n#include <opaque_fragment>')}
  else s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 cN=vec3(0.,1.,0.);vec3 transformed=position;critter(transformed,cN);')};m.customProgramCacheKey=()=>'cr'+color;return m}
const _v=V(0,0,0),_r=V(0,0,0),_f=V(0,0,0);
export class Herd{constructor(scene,geo,max,rough=.34,shadow=true){this.max=max;this.n=0;const g=this.g=geo;const mk=(n,s)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(max*s),s);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a};this.meta=mk('iMeta',4);this.shape=mk('iShape',4);this.ca=mk('iColA',3);this.cb=mk('iColB',3);
  const m=patch(new THREE.MeshStandardMaterial({roughness:rough,metalness:.05,envMapIntensity:1.25}),g,true);const M=this.mesh=new THREE.InstancedMesh(g,m,max);M.instanceMatrix.setUsage(THREE.DynamicDrawUsage);M.frustumCulled=false;M.castShadow=shadow;M.receiveShadow=true;M.customDepthMaterial=patch(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}),g,false);scene.add(M)}
 begin(){this.n=0}
 // pos, up, fwd vectors; scale
 add(px,py,pz,ux,uy,uz,fx,fy,fz,s,ph,amp,bite,seed,hd,ga,lg,md,A,B){if(this.n>=this.max)return;const i=this.n++;const e=this.mesh.instanceMatrix.array,o=i*16;
  // right = up x fwd ; re-orthogonalise fwd
  let rx=uy*fz-uz*fy,ry=uz*fx-ux*fz,rz=ux*fy-uy*fx;let l=Math.hypot(rx,ry,rz)||1;rx/=l;ry/=l;rz/=l;fx=ry*uz-rz*uy;fy=rz*ux-rx*uz;fz=rx*uy-ry*ux;
  e[o]=rx*s;e[o+1]=ry*s;e[o+2]=rz*s;e[o+3]=0;e[o+4]=ux*s;e[o+5]=uy*s;e[o+6]=uz*s;e[o+7]=0;e[o+8]=fx*s;e[o+9]=fy*s;e[o+10]=fz*s;e[o+11]=0;e[o+12]=px;e[o+13]=py;e[o+14]=pz;e[o+15]=1;
  let a=this.meta.array,q=i*4;a[q]=ph;a[q+1]=amp;a[q+2]=bite;a[q+3]=seed;a=this.shape.array;a[q]=hd;a[q+1]=ga;a[q+2]=lg;a[q+3]=md;q=i*3;a=this.ca.array;a[q]=A[0];a[q+1]=A[1];a[q+2]=A[2];a=this.cb.array;a[q]=B[0];a[q+1]=B[1];a[q+2]=B[2]}
 end(){const M=this.mesh;M.count=this.n;M.visible=this.n>0;if(!this.n)return;for(const[a,s]of[[M.instanceMatrix,16],[this.meta,4],[this.shape,4],[this.ca,3],[this.cb,3]]){a.clearUpdateRanges();a.addUpdateRange(0,this.n*s);a.needsUpdate=true}}}
// ---- items ----
const ico=(r,d,f)=>{const g=new THREE.IcosahedronGeometry(r,d),p=g.attributes.position;for(let i=0;i<p.count;i++){_v.fromBufferAttribute(p,i);f(_v);p.setXYZ(i,_v.x,_v.y,_v.z)}g.computeVertexNormals();return g};
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
const sm=g=>{g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-4);g.computeVertexNormals();return g};
const paint=(g,f)=>{const p=g.attributes.position,c=new Float32Array(p.count*3),k=new THREE.Color();for(let i=0;i<p.count;i++){f(k,p.getX(i),p.getY(i),p.getZ(i),i);c[i*3]=k.r;c[i*3+1]=k.g;c[i*3+2]=k.b}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g};
const lump=(r,a,fr,d=2)=>sm(ico(r,d,v=>{const l=v.length();const n=fbm(v.x*fr/r+9,v.y*fr/r+v.z*fr/r*1.7+9,3);v.multiplyScalar(1+(n-.5)*a)}));
export const ITEMS={
 seed:{g:()=>paint(sm(ico(.2,2,v=>{v.z*=1.55;v.y*=.8;v.x*=.92*(1-.18*v.z)})),(k,x,y,z)=>k.set(Math.sin(Math.atan2(y,x)*7)>.35?'#5c4026':'#c79a58')),r:.5},
 insect:{g:()=>paint(sm(ico(.19,2,v=>{const q=1+.09*Math.sin(v.z*60);v.x*=q*.8;v.y*=q*.75;v.z*=1.5})),(k,x,y,z)=>k.set(z>.16?'#3b2a1a':'#a9b06a')),r:.4},
 fruit:{g:()=>paint(lump(.23,.5,1.6),(k,x,y,z)=>k.set(y>.04?'#c21f3a':'#f0596a')),r:.22},
 meat:{g:()=>paint(lump(.22,.75,1.9),(k,x,y,z)=>k.set(y>.03?'#3a2014':'#d9b48a')),r:.4},
 nectar:{g:()=>paint(sm(ico(.18,2,v=>{v.y*=.88})),k=>k.set('#ffb52e')),r:.05},
 fungus:{g:()=>paint(lump(.22,.5,1.15,3),(k,x,y,z)=>k.set(y>.02?'#b9ac8c':'#8a7856')),r:.95},
 leaf:{g:()=>{const g=new THREE.CircleGeometry(.36,10,0,TAU*.78);g.rotateX(-.35);g.translate(0,.22,0);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+Math.cos(p.getX(i)*5)*.06);g.deleteAttribute('uv');g.computeVertexNormals();return paint(g,(k,x)=>k.set(Math.abs(x)<.05?'#b8d67c':'#5f9a35'))},r:.55,ds:1},
 soil:{g:()=>paint(lump(.2,.7,2.2),(k,x,y)=>k.set(y>.05?'#7d5836':'#553a22')),r:1},
 waste:{g:()=>paint(lump(.19,1,2.4),(k,x,y)=>k.set(y>.05?'#4a4334':'#2b261d')),r:1},
 egg:{g:()=>paint(sm(ico(.105,2,v=>{v.z*=1.55})),k=>k.set('#e6dcc0')),r:.25},
 larva:{g:()=>{const g=new THREE.TorusGeometry(.15,.088,9,18,Math.PI*1.18),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(y,x),t=((a+TAU)%TAU)/(Math.PI*1.18),cx=Math.cos(a)*.15,cy=Math.sin(a)*.15,q=(.55+.62*Math.sin(clamp(t*.92+.08,0,1)*Math.PI))*(1+.07*Math.sin(t*66));p.setXYZ(i,cx+(x-cx)*q,cy+(y-cy)*q,z*q)}g.rotateX(-Math.PI/2);const e=[g];for(const a of[0,Math.PI*1.18]){const s=new THREE.SphereGeometry(.05,8,6);s.translate(Math.cos(a)*.15,0,-Math.sin(a)*.15);e.push(s)}const m=sm(mergeGeometries(e));m.translate(0,.07,0);return paint(m,k=>k.set('#dccaa4'))},r:.32},
 pupa:{g:()=>paint(sm(ico(.17,3,v=>{const t=v.z/.17;v.z*=1.85;const w=.72+.12*Math.cos(t*4.6);v.x*=w;v.y*=w})),(k,x,y,z)=>k.set(z>.26?'#6b4a2a':'#e2c595')),r:.5},
 pearl:{g:()=>paint(sm(ico(.1,1,()=>{})),k=>k.set('#fff')),r:.3}};
export class Bits{constructor(scene,max,shadow=true){this.k={};for(const n in ITEMS){const d=ITEMS[n],m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:d.r,side:d.ds?2:0,envMapIntensity:1.1});if(n==='nectar'){m.emissive.set('#a85a00');m.emissiveIntensity=.45}if(n==='egg'||n==='larva'||n==='pupa'){m.emissive.set('#8a7350');m.emissiveIntensity=.1}
   const M=new THREE.InstancedMesh(d.g(),m,max);M.count=0;M.frustumCulled=false;M.castShadow=shadow;M.receiveShadow=true;M.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(M);this.k[n]={M,n:0}}this.max=max}
 begin(){for(const n in this.k)this.k[n].n=0}
 add(n,px,py,pz,ux,uy,uz,fx,fy,fz,s){const q=this.k[n];if(q.n>=this.max)return;const e=q.M.instanceMatrix.array,o=q.n++*16;let rx=uy*fz-uz*fy,ry=uz*fx-ux*fz,rz=ux*fy-uy*fx;const l=Math.hypot(rx,ry,rz)||1;rx/=l;ry/=l;rz/=l;fx=ry*uz-rz*uy;fy=rz*ux-rx*uz;fz=rx*uy-ry*ux;
  e[o]=rx*s;e[o+1]=ry*s;e[o+2]=rz*s;e[o+3]=0;e[o+4]=ux*s;e[o+5]=uy*s;e[o+6]=uz*s;e[o+7]=0;e[o+8]=fx*s;e[o+9]=fy*s;e[o+10]=fz*s;e[o+11]=0;e[o+12]=px;e[o+13]=py;e[o+14]=pz;e[o+15]=1}
 end(){for(const n in this.k){const q=this.k[n];q.M.count=q.n;q.M.visible=q.n>0;if(q.n){q.M.instanceMatrix.clearUpdateRanges();q.M.instanceMatrix.addUpdateRange(0,q.n*16);q.M.instanceMatrix.needsUpdate=true}}}}
export {sm,ico,paint,lump,mergeGeometries,mergeVertices};
