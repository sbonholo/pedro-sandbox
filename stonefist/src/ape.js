import * as THREE from 'three';
import DATA from './apes.js';
const V3=THREE.Vector3,Q=THREE.Quaternion,X=new V3(1,0,0),Y=new V3(0,1,0),Z=new V3(0,0,1);
const dec=(s,T)=>{const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new T(b.buffer)};
const N=DATA.names,PA=DATA.parents,JO=DATA.joints.map(j=>new V3(...j)),BI=Object.fromEntries(N.map((n,i)=>[n,i]));
const OFF=JO.map((j,i)=>PA[i]<0?j.clone():j.clone().sub(JO[PA[i]]));
const geos={};
function geo(k){if(geos[k])return geos[k];const d=DATA[k],g=new THREE.BufferGeometry(),f=(a,s)=>{const o=new Float32Array(a.length);for(let i=0;i<a.length;i++)o[i]=a[i]/32767*s;return o};
 const B=THREE.BufferAttribute;g.setAttribute('position',new B(f(dec(d.pos,Int16Array),2.5),3));g.setAttribute('normal',new B(dec(d.nor,Int8Array),3,true));g.setAttribute('flo',new B(dec(d.flo,Int8Array),3,true));
 g.setAttribute('skinIndex',new B(Uint16Array.from(dec(d.si,Uint8Array)),4));g.setAttribute('skinWeight',new B(dec(d.sw,Uint8Array),4,true));g.setAttribute('am',new B(dec(d.am,Uint8Array),4,true));g.setAttribute('uv',new B(f(dec(d.uv,Int16Array),2.5),2));
 const n=g.attributes.position.count;g.setIndex(new B(dec(d.idx,n>65535?Uint32Array:Uint16Array),1));g.boundingSphere=new THREE.Sphere(new V3(0,1,0),2.2);return geos[k]=g}
let furTex;
function noiseTex(){if(furTex)return furTex;const S=256,d=new Uint8Array(S*S*4),r=()=>Math.random(),lo=[];for(let i=0;i<32*32;i++)lo.push(r());
 const sm=(x,y)=>{x*=32/S;y*=32/S;const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=(p,q)=>lo[(p&31)+(q&31)*32],s=t=>t*t*(3-2*t);return a(i,j)*(1-s(u))*(1-s(v))+a(i+1,j)*s(u)*(1-s(v))+a(i,j+1)*(1-s(u))*s(v)+a(i+1,j+1)*s(u)*s(v)};
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=(x+y*S)*4;d[i]=20+r()*235;d[i+1]=sm(x,y)*255;d[i+2]=r()*255;d[i+3]=255}
 furTex=new THREE.DataTexture(d,S,S);furTex.wrapS=furTex.wrapT=THREE.RepeatWrapping;furTex.magFilter=THREE.LinearFilter;furTex.minFilter=THREE.LinearMipmapLinearFilter;furTex.generateMipmaps=true;furTex.needsUpdate=true;return furTex}
function furMat(U,h){const m=new THREE.MeshStandardMaterial({roughness:.7,metalness:0});const u={...U,uShell:{value:h}};m.userData.u=u;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader='attribute vec4 am;attribute vec3 flo;uniform float uShell,uLen;uniform vec3 uSway;varying vec4 vAm;varying vec2 vFu;varying vec3 vFlow;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vAm=am;vFu=uv;float L=uLen*am.x*(.55+am.y*.7),h=uShell;transformed+=(normal*(1.-.4*h)+flo*h*.85+uSway*h*h)*L*h;
   vec3 fls=flo;
   #ifdef USE_SKINNING
   fls=(skinMatrix*vec4(flo,0.)).xyz;
   #endif
   vFlow=normalMatrix*normalize(objectNormal*.45+fls*.9);`);
  s.fragmentShader='uniform float uShell,uDens,uWet,uTuft;uniform sampler2D uFur;uniform vec3 uFurA,uFurB,uMane,uSkin,uRim,uSheen;varying vec4 vAm;varying vec2 vFu;varying vec3 vFlow;\n'+s.fragmentShader
  .replace('#include <color_fragment>',`float h=uShell,fur=vAm.x,fm=smoothstep(.05,.4,fur);vec2 fu=vFu*uDens;
   float ppx=max(length(dFdx(fu)),length(dFdy(fu)))*256.,lod=max(log2(ppx)+uTuft,0.),l0=floor(lod);
   float n=mix(textureLod(uFur,fu*exp2(-l0),0.).r,textureLod(uFur,fu*exp2(-l0-1.),0.).r,lod-l0),cl=texture2D(uFur,fu*.07).g,c2=texture2D(uFur,vFu*.9).g;
   if(h>0.){if(fur<.07)discard;if(n<h*(1.1-.32*cl)+(1.-smoothstep(.07,.55,fur))*.55)discard;}
   vec3 fc=mix(uFurA,uFurB,pow(h,1.3)*.9+c2*.35)*(.6+.8*cl);fc=mix(fc*.62,uMane*(.3+.55*h),vAm.y*(.6+.4*cl));
   vec3 sk=uSkin*(.7+.6*c2);sk=mix(sk,vec3(.30,.045,.045),vAm.w);
   diffuseColor.rgb=(h>0.?fc*(.28+.72*h*h):mix(sk,fc*.3,fm))*(.25+.75*vAm.z);`)
  .replace('#include <normal_fragment_maps>',`{float bh=(texture2D(uFur,vFu*4.).g*.6+texture2D(uFur,vFu*13.).g*.4)*(1.-fm)*(1.-vAm.w);vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float hx=dFdx(bh),hy=dFdy(bh);vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)*.0035);}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.5,.2,vAm.w),.8,smoothstep(.05,.4,vAm.x))*(1.-.45*uWet);')
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS>0
   {vec3 Tn=normalize(vFlow),Vv=normalize(vViewPosition),Ld=directionalLights[0].direction,Hh=normalize(Ld+Vv);float th=dot(Tn,Hh),sh=sqrt(max(1.-th*th,0.));
   float lit=min(1.,reflectedLight.directDiffuse.g*3.1416/max(material.diffuseColor.g*directionalLights[0].color.g,1e-4)*2.5+.06);
   reflectedLight.directSpecular+=directionalLights[0].color*uSheen*(pow(sh,64.)*.07+pow(sh,12.)*.01)*lit*fm*(.15+.85*h)*vAm.z*(.45+n)*(1.+uWet*1.6);}
   #endif`)
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=uRim*pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.6)*(.12+.88*uShell)*smoothstep(.05,.4,vAm.x)*vAm.z;')};
 return m}
let eyeTex;function eyeMat(col){if(!eyeTex){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#1a0f0a';x.fillRect(0,0,128,128);
  const g=x.createRadialGradient(64,64,6,64,64,30);g.addColorStop(0,'#fff');g.addColorStop(.35,'#ddd');g.addColorStop(1,'#555');x.fillStyle=g;x.beginPath();x.arc(64,64,30,0,7);x.fill();x.fillStyle='#000';x.beginPath();x.arc(64,64,12,0,7);x.fill();eyeTex=new THREE.CanvasTexture(c);eyeTex.colorSpace=THREE.SRGBColorSpace}
 return new THREE.MeshStandardMaterial({map:eyeTex,color:col,roughness:.06,emissive:col,emissiveMap:eyeTex,emissiveIntensity:.24})}
const toothMat=new THREE.MeshStandardMaterial({color:0xd9cfae,roughness:.35});
function teeth(H,up){const gs=[],n=13;for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*3.3,can=i===3||i===n-4,front=Math.abs(i-(n-1)/2)<2.5,len=(can?(up?.04:.034):front?.016:.014)*H,g=new THREE.ConeGeometry((can?.011:.009)*H,len,5);
  g.scale(1,1,front?.6:1);g.translate(0,-len/2,0);if(!up)g.rotateX(Math.PI);g.translate(.043*H*Math.sin(a),0,(.128+.052*Math.cos(a))*H);gs.push(g)}
 let nv=0;gs.forEach(g=>nv+=g.attributes.position.count);const p=new Float32Array(nv*3),nn=new Float32Array(nv*3),ix=[];let o=0;for(const g of gs){p.set(g.attributes.position.array,o*3);nn.set(g.attributes.normal.array,o*3);for(const i of g.index.array)ix.push(i+o);o+=g.attributes.position.count}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nn,3));g.setIndex(ix);return new THREE.Mesh(g,toothMat)}
// ---------- pose ----------
const NUM=['p0','p1','p2','tw','yawP','roll','hp','hy','jaw','twL','twR','cuL','cuR','wrL','wrR','liftL','liftR','plL','plR'],VEC=['pel','hL','hR','fL','fR','eL','eR'];
export const newPose=()=>{const p={};NUM.forEach(k=>p[k]=0);VEC.forEach(k=>p[k]=new V3());return p};
export const lerpPose=(a,b,t,o=a)=>{for(const k of NUM)o[k]=a[k]+(b[k]-a[k])*t;for(const k of VEC)o[k].lerpVectors(a[k],b[k],t);return o};
const setP=(p,o)=>{for(const k in o){if(Array.isArray(o[k]))p[k].fromArray(o[k]);else p[k]=o[k]}return p};
const QUAD={pel:[0,.73,-.30],p0:.66,p1:.24,p2:.18,hp:.05,hL:[.37,.17,.55],hR:[-.37,.17,.55],fL:[.27,.10,-.40],fR:[-.27,.10,-.40],eL:[.9,.2,-1],eR:[-.9,.2,-1],cuL:1,cuR:1,twL:1.2,twR:-1.2,plL:1,plR:1};
const BIP={pel:[0,.79,0],p0:.10,p1:.13,p2:.16,hp:.0,hL:[.40,1.24,.40],hR:[-.40,1.24,.40],fL:[.33,.10,.03],fR:[-.33,.10,-.05],eL:[1,-.5,-.6],eR:[-1,-.5,-.6],cuL:.95,cuR:.95};
const m=o=>{const r={};for(const k in o){const s=k.endsWith('L')?k.slice(0,-1)+'R':k.endsWith('R')?k.slice(0,-1)+'L':k,v=o[k];r[s]=Array.isArray(v)?[-v[0],v[1],v[2]]:/^(tw|hy|yawP|roll)/.test(k)?-v:v}return r};
// keyframed moves: [time, pose changes from fighting stance, ease power]
const hook=[[0,{}],[.22,{tw:.75,hL:[.62,1.30,-.25],eL:[1,.3,-.4],p0:.02,roll:-.08,jaw:.2}],[.42,{tw:-.85,hL:[-.22,1.42,1.18],eL:[1,.5,-.2],p0:.32,p1:.2,pel:[0,.80,.16],jaw:.6,roll:.1},2],[.58,{tw:-1.0,hL:[-.55,1.30,.85],p0:.3,jaw:.5}],[1,{}]];
export const MOVES={
 punchL:hook,punchR:hook.map(([t,o,e])=>[t,m(o),e]),
 smash:[[0,{}],[.30,{hL:[.26,2.42,-.12],hR:[-.26,2.42,-.12],p0:-.22,p1:-.14,p2:-.1,pel:[0,.92,-.05],hp:-.35,jaw:.9,eL:[1,0,.3],eR:[-1,0,.3]}],[.48,{hL:[.2,.24,1.12],hR:[-.2,.24,1.12],p0:.72,p1:.42,p2:.3,pel:[0,.62,.2],hp:.2,jaw:.7,eL:[1,.6,-.2],eR:[-1,.6,-.2]},2.6],[.70,{hL:[.2,.22,1.1],hR:[-.2,.22,1.1],p0:.7,p1:.4,p2:.3,pel:[0,.62,.2],jaw:.3}],[1,{}]],
 upper:[[0,{}],[.34,{pel:[0,.60,-.06],p0:.42,p1:.2,tw:-.7,hR:[-.52,.42,-.12],eR:[-1,.2,-.8],hL:[.34,1.2,.5],jaw:.1}],[.52,{pel:[0,.98,.22],p0:-.12,p1:-.1,p2:-.1,tw:.9,hR:[.05,2.36,.85],eR:[-1,-.6,-.2],hL:[.5,1.0,-.1],hp:-.3,jaw:.85},2.4],[.70,{pel:[0,.94,.2],tw:1.0,hR:[.2,2.2,.6],hp:-.2,jaw:.5}],[1,{}]],
 leap:[[0,{}],[.16,{pel:[0,.56,-.1],p0:.5,p1:.25,hL:[.4,.5,-.3],hR:[-.4,.5,-.3]}],[.5,{pel:[0,.96,0],p0:-.25,p1:-.15,hL:[.3,2.45,-.05],hR:[-.3,2.45,-.05],hp:-.2,jaw:.9,fL:[.3,.36,-.25],fR:[-.3,.36,-.25],eL:[1,0,.3],eR:[-1,0,.3]}],[.74,{pel:[0,.56,.16],p0:.8,p1:.45,p2:.3,hL:[.22,.22,1.1],hR:[-.22,.22,1.1],jaw:.8,hp:.2},2.6],[.88,{pel:[0,.58,.16],p0:.78,p1:.42,p2:.3,hL:[.22,.22,1.1],hR:[-.22,.22,1.1],jaw:.3}],[1,{}]],
 dash:[[0,{}],[.2,{pel:[0,.66,.1],p0:.72,p1:.3,p2:.2,tw:-.55,roll:.12,hL:[.26,1.0,.55],hR:[-.5,.7,-.1],hp:.1,jaw:.4}],[.75,{pel:[0,.64,.14],p0:.78,p1:.32,p2:.2,tw:-.62,roll:.14,hL:[.24,.98,.6],hR:[-.5,.7,-.15],hp:.1,jaw:.6}],[1,{}]],
 roar:[[0,{}],[.10,{hL:[.16,1.42,.36],hR:[-.34,1.2,.5],p0:-.05,jaw:.3}],[.17,{hL:[.34,1.2,.5],hR:[-.16,1.42,.36],p0:-.05,jaw:.3}],[.24,{hL:[.16,1.42,.36],hR:[-.34,1.2,.5],p0:-.05,jaw:.3}],[.31,{hL:[.34,1.2,.5],hR:[-.16,1.42,.36],p0:-.05,jaw:.3}],[.38,{hL:[.16,1.42,.36],hR:[-.34,1.2,.5],p0:-.05,jaw:.4}],[.45,{hL:[.34,1.2,.5],hR:[-.16,1.42,.36],p0:-.08,jaw:.5}],
  [.60,{hL:[.95,1.05,-.25],hR:[-.95,1.05,-.25],cuL:.25,cuR:.25,p0:-.2,p1:-.16,p2:-.14,hp:-.5,jaw:1.15,pel:[0,.9,0],eL:[1,.2,-1],eR:[-1,.2,-1]},2],[.86,{hL:[1.0,.95,-.1],hR:[-1.0,.95,-.1],cuL:.2,cuR:.2,p0:.2,p1:.1,hp:-.1,jaw:1.2,pel:[0,.84,.06]}],[1,{}]],
 rip:[[0,{}],[.26,{pel:[0,.58,.1],p0:.8,p1:.4,p2:.25,hL:[.3,.2,.8],hR:[-.25,.22,.85],cuL:.5,cuR:.5,hp:.2}],[.52,{pel:[0,.92,-.08],p0:-.2,p1:-.12,tw:-.5,hR:[-.42,2.3,-.3],hL:[.3,1.5,.5],cuR:.6,hp:-.2,jaw:.7,eR:[-1,0,.2]}],[.66,{pel:[0,.84,.2],p0:.42,p1:.2,tw:.7,hR:[.1,1.55,1.2],cuR:.2,jaw:.9},2.2],[1,{}]],
 block:[[0,{}],[1,{hL:[.06,1.52,.52],hR:[-.1,1.34,.56],eL:[1,-.8,0],eR:[-1,-.8,0],p0:.2,p1:.16,pel:[0,.78,-.04],hp:.12,twL:.6,twR:-.6}]],
 flinch:[[0,{}],[.25,{p0:-.22,p1:-.14,tw:.5,roll:.14,hp:-.3,jaw:.6,hL:[.7,1.1,.1],pel:[0,.8,-.1]},.6],[1,{}]],
 down:[[0,{}],[.3,{pel:[0,.7,-.3],p0:-.6,p1:-.3,hL:[.8,1.3,.2],hR:[-.8,1.3,.2],hp:-.5,jaw:.8,cuL:.2,cuR:.2}],[.55,{pel:[0,.30,-.7],p0:-1.35,p1:-.12,p2:-.05,hL:[.95,.14,-.75],hR:[-.95,.14,-.75],fL:[.34,.14,.15],fR:[-.34,.14,.2],hp:-1.2,jaw:.5,cuL:.2,cuR:.2,eL:[1,1,0],eR:[-1,1,0]},1.6],[1,{pel:[0,.30,-.7],p0:-1.35,p1:-.12,p2:-.05,hL:[.95,.14,-.75],hR:[-.95,.14,-.75],fL:[.34,.14,.15],fR:[-.34,.14,.2],hp:-1.2,jaw:.3,cuL:.2,cuR:.2,eL:[1,1,0],eR:[-1,1,0]}]],
 rise:[[0,{pel:[0,.30,-.7],p0:-1.35,p1:-.12,hL:[.95,.14,-.75],hR:[-.95,.14,-.75],fL:[.34,.14,.15],fR:[-.34,.14,.2],hp:-1.2,eL:[1,1,0],eR:[-1,1,0]}],[.5,{pel:[0,.5,-.3],p0:.1,p1:.3,hL:[.5,.17,-.2],hR:[-.6,.6,.3],hp:.1}],[1,{}]],
 stun:[[0,{}],[.5,{p0:.34,p1:.25,p2:.2,hp:.35,hL:[.5,.8,.25],hR:[-.5,.8,.25],cuL:.3,cuR:.3,roll:.1,pel:[0,.76,0]}],[1,{p0:.34,p1:.25,p2:.2,hp:.35,hL:[.5,.8,.25],hR:[-.5,.8,.25],cuL:.3,cuR:.3,roll:-.1,pel:[0,.76,0]}]],
};
const tmpA=newPose(),tmpB=newPose();
function evalMove(k,t,base,out){const K=MOVES[k];let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[i],b=K[i+1];let u=THREE.MathUtils.clamp((t-a[0])/(b[0]-a[0]||1),0,1);const e=b[2]||1;u=e>1?Math.pow(u,e):e<1?1-Math.pow(1-u,1/e):u*u*(3-2*u);
 lerpPose(base,base,0,tmpA);setP(tmpA,a[1]);lerpPose(base,base,0,tmpB);setP(tmpB,b[1]);return lerpPose(tmpA,tmpB,u,out)}
const q1=new Q,q2=new Q,q3=new Q,qi=new Q,v1=new V3,v2=new V3,v3=new V3,v4=new V3,mm=new THREE.Matrix4;
const basisQ=(d,n,o)=>{v4.crossVectors(d,n);mm.makeBasis(d,n,v4);return o.setFromRotationMatrix(mm)};
export class Ape{
 constructor(kind,o={}){this.kind=kind;this.o=o;const D=DATA[kind],H=D.head,sh=o.shells||10;this.root=new THREE.Group;this.scale=o.scale||1;
  this.bones=N.map((n,i)=>{const b=new THREE.Bone;b.name=n;b.position.copy(OFF[i]);return b});PA.forEach((p,i)=>p>=0&&this.bones[p].add(this.bones[i]));this.root.add(this.bones[0]);this.root.updateMatrixWorld(true);
  this.skel=new THREE.Skeleton(this.bones);const c=h=>new THREE.Color(h);
  this.U={uLen:{value:o.len||.11},uDens:{value:o.dens||2.6},uTuft:{value:o.tuft||.55},uSheen:{value:c(o.sheen||0x8f9bb0)},uWet:{value:0},uSway:{value:new V3},uFur:{value:noiseTex()},uFurA:{value:c(o.furA||0x0b0a09)},uFurB:{value:c(o.furB||0x232120)},uMane:{value:c(o.mane||0x77746b)},uSkin:{value:c(o.skin||0x2a2623)},uRim:{value:c(0x334455)}};
  this.shells=[];for(let i=0;i<=sh;i++){const me=new THREE.SkinnedMesh(geo(kind),furMat(this.U,i/sh));me.bind(this.skel,new THREE.Matrix4);me.frustumCulled=false;me.castShadow=i===0;me.receiveShadow=true;me.renderOrder=i;this.root.add(me);this.shells.push(me)}
  const hb=this.bones[BI.head],jb=this.bones[BI.jaw],HC=new V3(...D.HC),hl=(x,y,z,b)=>new V3(x,y,z).multiplyScalar(H).add(HC).sub(JO[b]);
  this.eyes=[1,-1].map(s=>{const e=new THREE.Mesh(new THREE.SphereGeometry(.0185*H,14,10),eyeMat(o.eye||0xa85a1a));e.position.copy(hl(s*.047,.019,.157,BI.head));e.rotation.set(-1.45,0,-s*.14);hb.add(e);return e});
  const tu=teeth(H,1);tu.position.copy(hl(0,-.139,0,BI.head));hb.add(tu);const tl=teeth(H*.94,0);tl.position.copy(hl(0,-.153,0,BI.jaw));jb.add(tl);
  this.q0={};for(const s of['L','R']){const f=new V3(0,0,1);for(const[b,c2,fl]of[['uarm','farm',1],['farm','hand',1],['thigh','shin',-1],['shin','foot',-1]]){const d=JO[BI[c2+s]].clone().sub(JO[BI[b+s]]),L=d.length();d.normalize();const n=new V3().crossVectors(d,f.set(0,0,fl)).normalize();this.q0[b+s]={q:basisQ(d,n,new Q).invert(),L}}}
  this.root.scale.setScalar(this.scale);
  this.pose=newPose();this.base=newPose();this.quad=setP(newPose(),QUAD);this.bip=setP(newPose(),BIP);this.gait=0;this.up=0;this.upT=0;this.t=Math.random()*9;this.vel=new V3;this.speed=0;this.move=null;this.moveT=0;this.moveW=0;this.look=new V3(0,1.6,6);this.hasLook=0;this.breath=0;this.foot=[0,0,0,0];this.onStep=null;this.gy=()=>0;this.hold=null;
  this.wp=N.map(()=>new V3);this.wq=N.map(()=>new Q)}
 play(k,dur,loop){this.move=k;this.moveT=0;this.moveDur=dur;this.moveW=k==='rise'?1:0;this.loop=!!loop}
 stop(){this.move=null}
 limb(side,targ,pole,parentQ,a,up,lo,tw){const U=this.q0[up+side],Lo=this.q0[lo+side];v1.subVectors(targ,a);let d=v1.length();const mx=(U.L+Lo.L)*.995;if(d>mx){v1.multiplyScalar(mx/d);d=mx}d=Math.max(d,.12);v1.normalize();
  const ca=THREE.MathUtils.clamp((U.L*U.L+d*d-Lo.L*Lo.L)/(2*U.L*d),-1,1),al=U.L*ca,he=U.L*Math.sqrt(1-ca*ca);v2.copy(pole).addScaledVector(v1,-pole.dot(v1)).normalize();
  const n=v3.crossVectors(v1,v2).negate().normalize();const el=this.wp[BI[lo+side]].copy(a).addScaledVector(v1,al).addScaledVector(v2,he);
  const ud=v2.subVectors(el,a).normalize(),qu=basisQ(ud,n.clone(),this.wq[BI[up+side]]).multiply(U.q);this.bones[BI[up+side]].quaternion.copy(qi.copy(parentQ).invert()).multiply(qu);
  const end=v1.multiplyScalar(d).add(a),ld=v2.subVectors(end,el).normalize(),ql=basisQ(ld,n,this.wq[BI[lo+side]]).multiply(Lo.q);if(tw)ql.premultiply(q3.setFromAxisAngle(ld,tw));
  this.bones[BI[lo+side]].quaternion.copy(qi.copy(qu).invert()).multiply(ql);return end}
 // dt seconds; vel = velocity in root-local model units
 update(dt,lv){const P=this.pose,B=this.base,T=THREE.MathUtils;this.t+=dt;const sp=Math.hypot(lv.x,lv.z);this.speed=sp;
  this.up+=(this.upT-this.up)*Math.min(1,dt*7);const up=this.up,run=T.smoothstep(sp,3.4,5.2)*(1-up),mv=T.smoothstep(sp,.05,.6);
  lerpPose(this.quad,this.bip,up*up*(3-2*up),B);
  const Ls=T.lerp(T.lerp(.55+sp*.22,1.5+sp*.16,run),.4+sp*.2,up),duty=T.lerp(T.lerp(.62,.36,run),.6,up);this.gait+=dt*sp*duty/Math.max(Ls,.2);
  const dx=sp>.01?lv.x/sp:0,dz=sp>.01?lv.z/sp:1,g=this.gait;const offW=[0,.5,.55,.05],offR=[0,.12,.52,.62];
  const limbs=[B.hL,B.hR,B.fL,B.fR];
  for(let i=0;i<4;i++){const cyc=(off,du)=>{const u=((g+off)%1+1)%1;if(u<du)return[.5-u/du,0,u];const s=(u-du)/(1-du),e=s*s*(3-2*s);return[e-.5,Math.sin(Math.PI*s),u]};
   const a=cyc(offW[i],duty),b=cyc(offR[i],duty);let d=T.lerp(a[0],b[0],run)*Ls*mv,li=T.lerp(a[1],b[1],run)*mv;const hand=i<2,pl=hand?1-up:1;
   if(hand&&up>.02){d*=1-up;li*=1-up}
   limbs[i].x+=dx*d*pl;limbs[i].z+=dz*d*pl;limbs[i].y+=li*(hand?.20+.22*run:.13+.2*run);
   if(i>1)B[i===2?'liftL':'liftR']=li*.7;const st=a[2]<duty?1:0;if(st&&!this.foot[i]&&mv>.5&&pl>.5&&this.onStep)this.onStep(i,limbs[i]);this.foot[i]=st}
  // body motion
  const w=g*Math.PI*2;this.breath=Math.sin(this.t*1.55);
  B.pel.y+=mv*(Math.cos(w*2)*.022*(1-run)+Math.sin(w+1)*.09*run)+this.breath*.006;B.p0+=mv*run*Math.sin(w+.6)*.16+up*mv*.12;B.p1+=mv*run*Math.sin(w+2.4)*-.14+this.breath*.012;
  B.roll+=mv*Math.sin(w)*.05*(1-run);B.yawP+=mv*Math.sin(w)*.07*(1-run)*(1-up*.5);B.tw-=mv*Math.sin(w)*.10*(1-run);B.pel.x+=mv*Math.sin(w)*.03;
  if(up>.02){const s=Math.sin(this.t*1.9);B.hL.y+=up*(s*.02+mv*Math.sin(w)*.05);B.hR.y+=up*(-s*.02-mv*Math.sin(w)*.05);B.hL.z+=up*mv*Math.sin(w)*.12;B.hR.z-=up*mv*Math.sin(w)*.12}
  B.hy=Math.sin(this.t*.37)*.25*(1-mv)*(1-up);B.jaw=Math.max(0,this.breath)*.02+run*.2;
  // move overlay
  if(this.move){if(!this.ext)this.moveT+=dt/this.moveDur;const tt=this.loop?this.moveT%1:Math.min(this.moveT,1),o=this.mo||(this.mo=newPose());evalMove(this.move,tt,this.bip,o);
    const K=MOVES[this.move];if(!K.some(k=>'fL'in k[1])){o.fL.copy(B.fL);o.fR.copy(B.fR);o.liftL=B.liftL;o.liftR=B.liftR}
    this.moveW=Math.min(1,this.moveW+dt*(this.blendIn||14));lerpPose(B,o,this.moveW,B)}
  else this.moveW=0;
  lerpPose(B,B,0,P);
  // ---- solve ----
  const bn=this.bones,wq=this.wq,wp=this.wp,set=(i,q)=>{bn[i].quaternion.copy(qi.copy(wq[PA[i]]).invert()).multiply(q)};
  const qp=wq[0].setFromAxisAngle(Y,P.yawP).multiply(q1.setFromAxisAngle(X,P.p0)).multiply(q2.setFromAxisAngle(Z,P.roll));bn[0].quaternion.copy(qp);bn[0].position.copy(P.pel);wp[0].copy(P.pel);
  wq[1].copy(qp).multiply(q1.setFromAxisAngle(X,P.p1)).multiply(q2.setFromAxisAngle(Y,P.tw*.4));set(1,wq[1]);wp[1].copy(OFF[1]).applyQuaternion(qp).add(wp[0]);
  wq[2].copy(wq[1]).multiply(q1.setFromAxisAngle(X,P.p2)).multiply(q2.setFromAxisAngle(Y,P.tw*.6));set(2,wq[2]);wp[2].copy(OFF[2]).applyQuaternion(wq[1]).add(wp[1]);
  const br=1+this.breath*.012;bn[2].scale.set(br,1,br);
  wp[3].copy(OFF[3]).applyQuaternion(wq[2]).add(wp[2]);
  // head look
  let hy=P.hy+P.tw*.3,hp=P.hp-.12*(1-up);if(this.hasLook){v1.copy(this.look).sub(wp[3]);const ty=T.clamp(Math.atan2(v1.x,v1.z),-1,1),tp=T.clamp(-Math.atan2(v1.y-.15,Math.hypot(v1.x,v1.z)),-.6,.5);const k=this.move?.35:.8;hy+=ty*k;hp+=tp*k}
  this.hyS=T.lerp(this.hyS||0,hy,Math.min(1,dt*6));this.hpS=T.lerp(this.hpS||0,hp,Math.min(1,dt*8));
  const qh=q3.setFromAxisAngle(Y,this.hyS).multiply(q1.setFromAxisAngle(X,this.hpS)).multiply(q2.setFromAxisAngle(Z,P.roll*.5));
  wq[3].copy(wq[2]).slerp(qh,.5);set(3,wq[3]);wq[4].copy(qh);set(4,wq[4]);wq[5].copy(qh).multiply(q1.setFromAxisAngle(X,P.jaw*.62-.07));set(5,wq[5]);
  for(const[s,sg]of[['L',1],['R',-1]]){const iu=BI['uarm'+s],ih=BI['hand'+s],sh=wp[iu].copy(OFF[iu]).applyQuaternion(wq[2]).add(wp[2]);
   const tg=v4.copy(P['h'+s]);const pl=P['pl'+s];if(pl>0){tg.y+=this.gy(tg)*pl}
   const end=this.limb(s,tg.clone(),P['e'+s].clone(),wq[2],sh,'uarm','farm',P['tw'+s]);wp[ih].copy(end);
   const cu=P['cu'+s];bn[ih].quaternion.setFromAxisAngle(Z,-sg*(P['wr'+s]+pl*.1));bn[BI['fA'+s]].quaternion.setFromAxisAngle(Z,-sg*cu*1.45);bn[BI['fB'+s]].quaternion.setFromAxisAngle(Z,-sg*cu*1.5);
   const it=BI['thigh'+s],hip=wp[it].copy(OFF[it]).applyQuaternion(qp).add(wp[0]),ft=v4.copy(P['f'+s]);ft.y+=this.gy(ft);
   this.limb(s,ft.clone(),new V3(sg*.45,.1,1),qp,hip,'thigh','shin',0);const qf=q1.setFromAxisAngle(Y,sg*.22+P.yawP*.3).multiply(q2.setFromAxisAngle(X,P['lift'+s]));bn[BI['foot'+s]].quaternion.copy(qi.copy(wq[BI['shin'+s]]).invert()).multiply(qf)}
  this.U.uSway.value.set(-lv.x*.05,-.12-run*.05,-lv.z*.06)}
 handWorld(s,out){return this.bones[BI['fA'+s]].getWorldPosition(out)}
 headWorld(out){return this.bones[BI.head].getWorldPosition(out)}
 dispose(){this.shells.forEach(s=>s.material.dispose())}
}
