import * as THREE from 'three';
import {EXRLoader} from 'three/examples/jsm/loaders/EXRLoader.js';
import {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {clamp,lerp,ss,rng,noise3,fbm,TAU,NOISE_GLSL,SUN,nets,geoFrom,smin} from './lib.js';
import * as A from './assets.js';
export const time={value:0},focusP={value:new THREE.Vector3()};
export const sky={n:{value:0},beam:{value:new THREE.Color(1,.86,.55)},bf:{value:1},sun:{value:new THREE.Color(1.5,1.3,1)}};
// ---------- layout ----------
export const ZONES=[{x:0,z:0,r:40,n:'Home Clearing'},{x:0,z:-94,r:36,n:'Mushroom Hollow'},{x:-94,z:-8,r:36,n:'Fern Creek'},{x:98,z:-10,r:45,n:'The Picnic'},{x:0,z:94,r:38,n:'Flower Garden'},{x:-84,z:-88,r:24,n:'Red Ant Hill'}];
export const GATES=[{x:0,z:-49,yaw:0,need:12,hp:70,kind:'twigs',zone:1,n:'Twig wall'},{x:-49,z:-4,yaw:Math.PI/2,need:28,hp:220,kind:'stone',zone:2,n:'Boulder pile'},{x:47,z:-5,yaw:Math.PI/2,need:50,hp:480,kind:'root',zone:3,n:'Old root'},{x:0,z:49,yaw:0,need:40,hp:330,kind:'thorn',zone:4,n:'Thorn branch'},{x:-89,z:-51,yaw:.2,need:50,hp:520,kind:'stone',zone:5,n:'Red wall'}];
const HALL=[[0,-30,0,-68,8],[-30,-3,-68,-6,8],[30,-4,64,-7,8.5],[0,30,0,66,8],[-92,-36,-86,-64,8]];
const seg=(x,z,a)=>{const bx=a[2]-a[0],bz=a[3]-a[1],t=clamp(((x-a[0])*bx+(z-a[1])*bz)/(bx*bx+bz*bz));return Math.hypot(x-a[0]-bx*t,z-a[1]-bz*t)-a[4]};
export function edge(x,z){let d=1e9;for(const c of ZONES)d=Math.min(d,Math.hypot(x-c.x,z-c.z)-c.r);for(const h of HALL)d=smin(d,seg(x,z,h),6);return d+2.5*noise3(x*.09,3,z*.09)}
export const NEST={x:0,z:0},POND={x:-104,z:-20,r:11},CLOTH={x:104,z:-12,w:52,d:46,a:.16};
export function onCloth(x,z){const dx=x-CLOTH.x,dz=z-CLOTH.z,c=Math.cos(CLOTH.a),s=Math.sin(CLOTH.a),u=dx*c-dz*s,v=dx*s+dz*c;return[u,v,Math.max(Math.abs(u)-CLOTH.w/2,Math.abs(v)-CLOTH.d/2)]}
function rawH(x,z){const e=edge(x,z);let h=1.1*fbm(x*.045,1,z*.045,3)*2+.22*fbm(x*.3,5,z*.3,2);
 h+=ss(0,22,e)*11+ss(18,60,e)*10+ss(-2,14,e)*2.2*(noise3(x*.12,9,z*.12)+.4);
 const d=Math.hypot(x,z);const fl=ss(24,9,d);h=lerp(h,.0,fl*.8);h+=3.3*Math.exp(-((d/6.4)**2))-3.6*Math.exp(-((d/1.75)**2));
 const pd=Math.hypot((x-POND.x)*.85,z-POND.z)/POND.r;h=lerp(h,-1.6,ss(1.25,.55,pd));
 const c=onCloth(x,z);if(c[2]<6){const f=ss(5,-1,c[2]);h=lerp(h,h*.35+.45+.35*Math.sin(c[0]*.21+Math.sin(c[1]*.17)*1.4)*Math.sin(c[1]*.13+1)+.22*noise3(c[0]*.35,2,c[1]*.12),f)}
 return h}
const GX=-160,GZ=-156,GW=330,GD=304,GS=.75,NX=Math.ceil(GW/GS)+1,NZ=Math.ceil(GD/GS)+1;let HG;
export function H(x,z){let u=(x-GX)/GS,v=(z-GZ)/GS;u=clamp(u,0,NX-1.01);v=clamp(v,0,NZ-1.01);const i=u|0,j=v|0,f=u-i,g=v-j,o=i+j*NX;return lerp(lerp(HG[o],HG[o+1],f),lerp(HG[o+NX],HG[o+NX+1],f),g)}
export function norm(x,z,o){const e=.7,a=H(x-e,z)-H(x+e,z),b=H(x,z-e)-H(x,z+e),l=Math.hypot(a,2*e,b);o.set(a/l,2*e/l,b/l);return o}
// ---------- textures ----------
const tl=new THREE.TextureLoader();
export const T={};
async function tex(k,srgb=1){const t=await tl.loadAsync(A[k]);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;T[k]=t}
export function canvasTex(w,h,draw,srgb=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
export async function loadTex(renderer,scene,prog){let n=0;const L=['ground','moss','bark','rock','stone','crust'];const N=['groundN','barkN','crustN'];
 await Promise.all([...L.map(k=>tex(k).then(()=>prog(++n/11))),...N.map(k=>tex(k,0).then(()=>prog(++n/11)))]);
 const bin=Uint8Array.from(atob(A.forest.split(',')[1]),c=>c.charCodeAt(0));const d=new EXRLoader().parse(bin.buffer);const e=new THREE.DataTexture(d.data,d.width,d.height,d.format,d.type);e.colorSpace=THREE.LinearSRGBColorSpace;e.mapping=THREE.EquirectangularReflectionMapping;e.minFilter=e.magFilter=THREE.LinearFilter;e.generateMipmaps=false;e.flipY=false;e.needsUpdate=true;
 const pm=new THREE.PMREMGenerator(renderer);const env=pm.fromEquirectangular(e).texture;scene.environment=env;scene.background=env;scene.backgroundBlurriness=.42;prog(1)}
// ---------- material helpers ----------
export function windMat(p,o={}){const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.55,...p});const bend=o.bend??1,tr=o.tr??1;
 const V=s=>{s.uniforms.uT=time;s.uniforms.uF=focusP;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;uniform vec3 uF;varying vec3 vW;varying float vHt;').replace('#include <begin_vertex>',`vec3 transformed=position;
  #ifdef USE_INSTANCING
  vec3 ip=vec3(instanceMatrix[3]);vec4 w0=instanceMatrix*vec4(transformed,1.);
  #else
  vec3 ip=vec3(0.);vec4 w0=vec4(transformed,1.);
  #endif
  float hh=max(0.,w0.y-ip.y);vHt=hh;float q=hh*hh*.006*${bend.toFixed(2)};float ws=sin(uT*1.1+ip.x*.09+ip.z*.07)+.45*sin(uT*2.7+ip.x*.31+ip.z*.2);
  vec2 dv=vec2(ws*.32,ws*.2+.12*sin(uT*1.9+ip.z))*q;vec2 aw=ip.xz-uF.xz;float ad=length(aw);dv+=aw/max(ad,.3)*max(0.,1.-ad/2.6)*min(hh,2.5)*.45;
  w0.xz+=dv;w0.y-=dot(dv,dv)*.05;vW=w0.xyz;`).replace('#include <project_vertex>',`vec4 mvPosition=viewMatrix*w0;gl_Position=projectionMatrix*mvPosition;`).replace('#include <worldpos_vertex>',`vec4 worldPosition=w0;`)};
 m.onBeforeCompile=s=>{V(s);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying float vHt;uniform vec3 uF;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   {vec3 c=cameraPosition,ab=uF-c;float L=length(ab);vec3 n=ab/L;float t=dot(vW-c,n);float r=length(vW-c-n*t);float a=1.;if(t<L-1.)a=smoothstep(1.2,4.2,r+max(0.,-t)*.5);a=mix(1.,a,smoothstep(${(o.fh??1.2).toFixed(1)},${((o.fh??1.2)+1.4).toFixed(1)},vHt));a*=smoothstep(2.,5.,length(vW-c));if(a<.99&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>a)discard;}`)
  .replace('#include <emissivemap_fragment>',`{vec3 V=normalize(vW-cameraPosition);float b=clamp(dot(V,normalize(vec3(${SUN.toArray().join(',')})))*.6+.4,0.,1.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.15,1.2,.55)*b*b*dapple(vW)*${(1.25*tr).toFixed(2)};${o.ao<.1?'':`diffuseColor.rgb*=mix(.35,1.,smoothstep(0.,${(o.ao??4).toFixed(1)},vHt));`}}`);
  if(o.frag)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+o.frag)};
 m.customProgramCacheKey=()=>'w'+JSON.stringify(o)+!!p.map;
 const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});d.onBeforeCompile=V;d.customProgramCacheKey=()=>'wd'+bend;m.userData.depth=d;return m}
export function triMat(t,scale,o={}){const m=new THREE.MeshStandardMaterial({roughness:o.rough??.85,color:o.color??0xffffff,envMapIntensity:o.env??.8,vertexColors:!!o.vc});
 m.onBeforeCompile=s=>{s.uniforms.tA={value:t};s.uniforms.tB={value:o.top||t};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP,vON,vWN;').replace('#include <begin_vertex>',`#include <begin_vertex>
  vOP=position;vON=normal;vWN=normal;
  #ifdef USE_INSTANCING
  vOP=(instanceMatrix*vec4(position,1.)).xyz;vON=normalize(mat3(instanceMatrix)*normal);vWN=vON;
  #endif
  `+(o.world?'vWN=normalize(mat3(modelMatrix)*vWN);':''));
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
  uniform sampler2D tA,tB;varying vec3 vOP,vON,vWN;`+NOISE_GLSL+`vec3 tri(sampler2D t,vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z;}float gLum;`)
  .replace('#include <color_fragment>',`#include <color_fragment>
  vec3 tc=tri(tA,vOP*${scale.toFixed(4)},vON);vec3 td=tri(tA,vOP*${(scale*3.7).toFixed(4)}+.37,vON);tc=mix(tc,tc*td*2.6,.55);${o.moss?`float ms=smoothstep(.35,.75,vWN.y+(vn3(vOP*1.1)-.5)*.9);tc=mix(tc,tri(tB,vOP*.09,vON)*vec3(.62,.72,.3)*(.6+.8*vn3(vOP*9.)),ms*${o.moss.toFixed(2)});`:''}
  gLum=dot(tc,vec3(.33));diffuseColor.rgb*=tc;${o.frag||''}`)
  .replace('#include <normal_fragment_maps>',`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hx=dFdx(gLum),hy=dFdy(gLum);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(hx*r1+hy*r2)*${(o.bump??.5).toFixed(2)};normal=normalize(abs(dt)*normal-g);}`)};
 m.customProgramCacheKey=()=>'t'+scale+JSON.stringify({...o,top:0});return m}
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
export function rockGeo(seed,det=4,flat=.7){let g=mergeVertices(new THREE.IcosahedronGeometry(1,det).deleteAttribute('uv').deleteAttribute('normal'));const p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const n=1+.42*noise3(x*1.1+seed,y*1.1,z*1.1)+.16*noise3(x*2.7,y*2.7+seed,z*2.7)+.05*noise3(x*7,y*7,z*7+seed);p.setXYZ(i,x*n,y*n*flat,z*n)}g.computeVertexNormals();return g}
function ribbon(segs,fn){const P=[],U=[],I=[];for(let i=0;i<=segs;i++){const t=i/segs;for(let s=0;s<3;s++){P.push(...fn(t,s-1));U.push(s/2,t)}}for(let i=0;i<segs;i++)for(let s=0;s<2;s++){const a=i*3+s;I.push(a,a+1,a+3,a+1,a+4,a+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
const roundN=g=>{const n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<n.count;i++){const x=n.getX(i)+(u.getX(i)-.5)*1.8,y=n.getY(i),z=n.getZ(i),l=Math.hypot(x,y,z);n.setXYZ(i,x/l,y/l,z/l)}return g};
const blade=(h,w,b,sg)=>roundN(ribbon(sg,(t,s)=>{const W=w*(1-t**2.2)*(.7+.3*Math.min(1,t*5));return[s*W,h*Math.sin(t*1.45)/Math.sin(1.45)*(1-.10*b*t*t),b*h*.42*t*t+Math.abs(s)*W*.35]}));
export function leafGeo(L,W,curl,seed){const nx=8,ny=22,P=[],U=[],I=[];for(let j=0;j<=ny;j++){const t=j/ny;let w=Math.sin(Math.PI*Math.pow(t,.72))**.8*W*(1+.07*Math.sin(t*40+seed));if(j===0)w=.05;for(let i=0;i<=nx;i++){const s=i/nx*2-1;const x=s*w,z=(t-.5)*L+Math.abs(s)*w*.18;let y=curl*(s*s)*W*.55+curl*((t-.5)**2)*L*.75+.16*W*noise3(x*.5+seed,t*4,seed)+.05*W*Math.sin(t*34-Math.abs(s)*5)*Math.abs(s);P.push(x,y,z);U.push(i/nx,t)}}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=i+j*(nx+1),b=a+nx+1;I.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
export const leafTex=dry=>canvasTex(512,512,(c,w,h)=>{const r=rng(dry?4:8);const g=c.createLinearGradient(0,0,w,0);const a=dry?['#6d3d19','#a5672c','#6d3d19']:['#3f6b1f','#5d9230','#3f6b1f'];g.addColorStop(0,a[0]);g.addColorStop(.5,a[1]);g.addColorStop(1,a[2]);c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let i=0;i<2600;i++){c.globalAlpha=.05+.1*r();c.fillStyle=r()<.5?(dry?'#2d1608':'#1c3a0c'):(dry?'#d79a4e':'#a8cf5c');const s=2+r()*16;c.beginPath();c.ellipse(r()*w,r()*h,s,s*.6,r()*3,0,7);c.fill()}
 c.globalAlpha=.9;c.strokeStyle=dry?'#d9a868':'#b9d987';c.lineCap='round';c.lineWidth=7;c.beginPath();c.moveTo(w/2,0);c.lineTo(w/2,h);c.stroke();
 for(let k=0;k<15;k++)for(const s of[-1,1]){const y=k*h/15+10;c.globalAlpha=.7;c.lineWidth=2.6;c.beginPath();c.moveTo(w/2,y);c.quadraticCurveTo(w/2+s*w*.25,y+22,w/2+s*w*.5,y+80);c.stroke();c.globalAlpha=.3;c.lineWidth=1;for(let j=1;j<9;j++){const x=w/2+s*w*.055*j,yy=y+j*j*.8+6;c.beginPath();c.moveTo(x,yy);c.lineTo(x+s*8,yy+30);c.stroke()}}
 if(dry){c.globalAlpha=.55;for(let i=0;i<26;i++){c.fillStyle='#24120699';const s=4+r()*20;c.beginPath();c.ellipse(r()*w,r()*h,s,s*.7,r()*3,0,7);c.fill()}}});
export function twigGeo(len,rad,seed,bend=1){const r=rng(seed),pts=[];for(let i=0;i<=7;i++){const t=i/7-.5;pts.push(V3(t*len,bend*len*.05*noise3(t*3+seed,1,2)*2,bend*len*.09*noise3(t*3,seed,4)*2))}const cv=new THREE.CatmullRomCurve3(pts);const gs=[];const mk=(c,L,R,ts,rs)=>{const g=new THREE.TubeGeometry(c,ts,R,rs,false);const p=g.attributes.position,u=g.attributes.uv,q=V3();for(let i=0;i<p.count;i++){const t=u.getX(i);c.getPointAt(t,q);const k=(1-.45*t)*(1+.12*noise3(p.getX(i)*.9/rad,p.getY(i)*.9/rad+seed,p.getZ(i)*.9/rad))*(t<.004||t>.996?.55:1);p.setXYZ(i,q.x+(p.getX(i)-q.x)*k,q.y+(p.getY(i)-q.y)*k,q.z+(p.getZ(i)-q.z)*k);u.setXY(i,u.getY(i)*Math.max(1,Math.round(R*.5)),t*L/(R*9))}g.computeVertexNormals();return g};
 gs.push(mk(cv,len,rad,Math.max(14,len*1.2|0),12));for(let k=0;k<3;k++){const t=.25+.2*k+r()*.12,p=cv.getPointAt(t),a=r()*TAU,l=len*(.12+.12*r());gs.push(mk(new THREE.CatmullRomCurve3([p,p.clone().add(V3(l*.5,Math.abs(Math.sin(a))*l*.5,Math.cos(a)*l*.5)),p.clone().add(V3(l*.8,Math.abs(Math.sin(a))*l*.9,Math.cos(a)*l*1.05))]),l,rad*.4,8,7))}return mergeGeometries(gs)}
export const colliders=[];const HB=new Map(),hk=(x,z)=>Math.floor(x/8)*4096+Math.floor(z/8);
export function addCol(x,z,r,tag){const c={x,z,r,tag,on:true};colliders.push(c);const n=Math.ceil(r/8)+1;for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const k=hk(x+i*8,z+j*8);if(!HB.has(k))HB.set(k,[]);HB.get(k).push(c)}return c}
export const nearCols=(x,z)=>HB.get(hk(x,z))||[];
const hallD=(x,z)=>Math.min(...HALL.map(h=>seg(x,z,[...h.slice(0,4),0])));
export async function build(scene,q){const r=rng(77),step=()=>new Promise(f=>setTimeout(f));
 HG=new Float32Array(NX*NZ);for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)HG[i+j*NX]=rawH(GX+i*GS,GZ+j*GS);await step();
 // terrain, tiled so off-screen parts are skipped
 const gm=new THREE.MeshStandardMaterial({roughness:.95,envMapIntensity:.7});
 gm.onBeforeCompile=s=>{Object.assign(s.uniforms,{tG:{value:T.ground},tN:{value:T.groundN},tM:{value:T.moss},tS:{value:T.stone}});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aE;varying float vE;varying vec3 vW,vN2;').replace('#include <begin_vertex>','#include <begin_vertex>\nvE=aE;vW=position;vN2=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
  uniform sampler2D tG,tN,tM,tS;varying float vE;varying vec3 vW,vN2;float gH,gWet;mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}`+NOISE_GLSL)
  .replace('#include <color_fragment>',`
  vec2 p=vW.xz,pa=p*.047,pb=rt(1.1)*p*.143;float n1=vn3(vec3(p*.06,1.)),n2=vn3(vec3(p*.35,4.)),n3=vn3(vec3(p*2.2,7.));
  vec3 g1=texture2D(tG,pa).rgb,g2=texture2D(tG,pb).rgb;vec3 so=mix(g1,g2,.5);so=so*(g2/max(dot(g2,vec3(.33)),.05)*.55+.35);so=pow(so,vec3(1.15));so=mix(vec3(dot(so,vec3(.33))),so,.62)*vec3(.80,.68,.55);
  float gr=vn3(vec3(p*1.3,2.));so*=.62+.62*gr*mix(.8,1.,n3);so=mix(so,so*vec3(.62,.6,.58),smoothstep(.45,.75,vn3(vec3(p*.16,5.))));
  vec3 mo=texture2D(tM,p*.052).rgb;vec3 mo2=texture2D(tM,rt(.7)*p*.31).rgb;mo=mix(mo,mo2,.5)*vec3(.62,.80,.36)*(.42+.95*n3);
  float mk=smoothstep(.50,.72,n1*.72+n2*.34+smoothstep(-9.,5.,vE)*.42-smoothstep(22.,8.,length(p))*.8);
  vec3 c=mix(so,mo,mk);
  float mnd=smoothstep(10.5,4.,length(p)+n2*3.);vec3 md=so*vec3(1.14,.93,.72)*(.6+.75*vn3(vec3(p*3.1,vW.y*3.)));c=mix(c,md,mnd);
  float hole=smoothstep(2.3,.9,length(p));c*=1.-.96*hole;c=mix(c,c*vec3(1.4,.74,.6),smoothstep(34.,16.,length(p-vec2(-84.,-88.))));
  float pd=length((p-vec2(${POND.x}.,${POND.z}.))*vec2(.85,1.))/${POND.r}.;gWet=smoothstep(1.35,.9,pd+n2*.15);c*=mix(1.,.42,gWet);
  gWet=max(gWet,.35*smoothstep(.62,.8,vn3(vec3(p*.11,9.))));
  gH=dot(c,vec3(.4))+n3*.10*mk;diffuseColor.rgb=c;`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.95,.32,gWet);')
  .replace('#include <normal_fragment_maps>',`{vec3 t=texture2D(tN,vW.xz*.047).xyz*2.-1.,t2=texture2D(tN,rt(1.1)*vW.xz*.143).xyz*2.-1.,t3=texture2D(tN,rt(2.3)*vW.xz*.41).xyz*2.-1.;t2.xy=t2.xy*rt(1.1);t3.xy=t3.xy*rt(2.3);float fd=smoothstep(34.,8.,length(vViewPosition));vec2 k=t.xy*1.2+t2.xy*1.5+t3.xy*1.1*fd;normal=normalize(mat3(viewMatrix)*normalize(vN2+vec3(k.x,0.,-k.y)*.8));}`)};
 const TN=5,cw=GW/TN,cd=GD/5;for(let a=0;a<TN;a++)for(let b=0;b<5;b++){const n=Math.round(cw/(q?1.05:1.5)),m=Math.round(cd/(q?1.05:1.5));const g=new THREE.PlaneGeometry(cw,cd,n,m);g.rotateX(-Math.PI/2);g.translate(GX+(a+.5)*cw,0,GZ+(b+.5)*cd);const p=g.attributes.position,E=new Float32Array(p.count),N=g.attributes.normal,o=V3();for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),c=onCloth(x,z)[2];p.setY(i,H(x,z)-ss(2,-2,c)*.5);E[i]=edge(x,z);norm(x,z,o);N.setXYZ(i,o.x,o.y,o.z)}g.setAttribute('aE',new THREE.BufferAttribute(E,1));const me=new THREE.Mesh(g,gm);me.receiveShadow=true;scene.add(me)}
 // fine disc for the nest crater
 {const g=new THREE.RingGeometry(.02,11.8,72,40);g.rotateX(-Math.PI/2);const p=g.attributes.position,E=new Float32Array(p.count).fill(-30);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.hypot(x,z);p.setY(i,rawH(x,z)+.16*noise3(x*1.7,1,z*1.7)*ss(1,3,d)*ss(11.8,8,d)+.05*ss(11.8,10,d)-.12*ss(10.8,11.8,d)-ss(1.3,.4,d)*4)}g.computeVertexNormals();g.setAttribute('aE',new THREE.BufferAttribute(E,1));const me=new THREE.Mesh(g,gm);me.receiveShadow=true;scene.add(me)}
 await step();
 // scatter into culled chunks
 const chunks=[];const M=new THREE.Matrix4(),Qt=new THREE.Quaternion(),Eu=new THREE.Euler(),S=V3(),P=V3(),CZ=52;
 function scatter(geo,mat,list,far=110,shadow=0){const by=new Map();for(const l of list){const k=Math.floor(l.x/CZ)+','+Math.floor(l.z/CZ);if(!by.has(k))by.set(k,[]);by.get(k).push(l)}
  for(const L of by.values()){const I=new THREE.InstancedMesh(geo,mat,L.length);const col=L[0].c?new Float32Array(L.length*3):null;L.forEach((l,i)=>{Eu.set(l.rx||0,l.ry||0,l.rz||0,'YXZ');Qt.setFromEuler(Eu);const s=l.s||1;S.set(s*(l.sx||1),s*(l.sy||1),s*(l.sz||1));P.set(l.x,l.y??H(l.x,l.z),l.z);M.compose(P,Qt,S);I.setMatrixAt(i,M);if(col)col.set(l.c,i*3)});if(col)I.instanceColor=new THREE.InstancedBufferAttribute(col,3);I.castShadow=!!shadow;I.receiveShadow=true;if(mat.userData.depth)I.customDepthMaterial=mat.userData.depth;I.computeBoundingSphere();I.boundingSphere.radius+=3;chunks.push({I,c:I.boundingSphere.center.clone(),r:I.boundingSphere.radius,far});scene.add(I)}}
 const rp=()=>[GX+12+r()*(GW-24),GZ+12+r()*(GD-24)];const zoneOf=(x,z)=>ZONES.findIndex(c=>Math.hypot(x-c.x,z-c.z)<c.r+4);
 const free=(x,z,pad)=>Math.hypot(x,z)>15+pad&&hallD(x,z)>8.5+pad&&onCloth(x,z)[2]>pad+1&&Math.hypot(x-POND.x,z-POND.z)>POND.r+2+pad;
 // grass
 const gfrag='float mr=abs(vMapUv.x-.5);diffuseColor.rgb*=.80+.30*sin(vMapUv.x*42.)*.5+.25*smoothstep(.10,.0,mr);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.5,1.25,.6),smoothstep(.72,1.,vMapUv.y));';
 const white=canvasTex(4,4,(c)=>{c.fillStyle='#fff';c.fillRect(0,0,4,4)});
 const grM=windMat({map:white,roughness:.42,color:0xffffff},{ao:5,frag:gfrag});
 const gs=[blade(17,.42,.55,6),blade(12,.36,.95,6),blade(22,.5,.3,6)];const gl=[[],[],[]],D=[.5,.72,1][q];
 for(let i=0;i<12000*D;i++){const[x,z]=rp(),e=edge(x,z);if(onCloth(x,z)[2]<1||Math.hypot(x-POND.x,z-POND.z)<POND.r)continue;const cl=noise3(x*.09,4,z*.09);let p=e>1?(e<26?.8:.32)*(cl>-.25?1:.35):(cl>.42&&e>-16&&free(x,z,1)?.10:0);if(r()>p)continue;const k=r()*3|0,g=.75+r()*.5,y=r();gl[k].push({x,z,ry:r()*TAU,rx:(r()-.5)*.25,rz:(r()-.5)*.25,s:.55+r()*.75,c:[lerp(.13,.30,y)*g,lerp(.27,.40,y)*g,lerp(.045,.07,y)*g]})}
 gs.forEach((g,i)=>scatter(g,grM,gl[i],q?105:80,1));await step();
 // moss cushions and little sprouts
 {const parts=[];const rr=rng(2);for(let i=0;i<24;i++){const b=blade(.55+rr()*.6,.062,.4+rr()*.6,1);const a=rr()*TAU,d=Math.sqrt(rr())*.85;b.rotateY(rr()*TAU);b.rotateX((rr()-.5)*.6);b.translate(Math.cos(a)*d,-.05,Math.sin(a)*d);parts.push(b)}const mg=mergeGeometries(parts);const l=[];for(let i=0;i<44000*D;i++){const[x,z]=rp(),e=edge(x,z);if(e>14||Math.hypot(x,z)<13||onCloth(x,z)[2]<.5||Math.hypot(x-POND.x,z-POND.z)<POND.r*.9)continue;const n=noise3(x*.06*1.6,1,z*.06*1.6)+.5*noise3(x*.3,2,z*.3)+ss(-10,4,e)*.6;if(n<.22+r()*.35)continue;const g=.7+r()*.6;l.push({x,z,ry:r()*TAU,s:.7+r()*.8,sy:.8+r()*.8,c:[.17*g*(1+.5*noise3(x*.2,7,z*.2)),.255*g,.05*g]})}scatter(mg,windMat({map:white,roughness:.7},{ao:.9,bend:3,tr:.8}),l,q?62:44)}
 // clover
 {const lf=ribbon(5,(t,s)=>{const w=.95*Math.sin(Math.PI*Math.min(1,t*.93+.03))**.7*(t>.85?1-(t-.85)*2.2*(1-Math.abs(s)):1);return[s*w,Math.abs(s)*w*.32-.22*t*t,t*1.7]});const pa=[];for(let k=0;k<3;k++){const g=lf.clone();g.rotateY(k*TAU/3);g.translate(0,7,0);pa.push(g)}const st=ribbon(5,(t,s)=>[s*.07,t*7,.5*Math.sin(t*3)*0]);const st2=st.clone();st2.rotateY(1.57);pa.push(st,st2);const cg=mergeGeometries(pa);const l=[];for(let k=0;k<70;k++){let[x,z]=rp();const e=edge(x,z);if(e>7||e<-9||!free(x,z,4))continue;for(let i=0;i<10+r()*12;i++){const a=r()*TAU,d=Math.sqrt(r())*7,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;if(!free(X,Z,1))continue;const g=.8+r()*.4;l.push({x:X,z:Z,ry:r()*TAU,rx:(r()-.5)*.3,rz:(r()-.5)*.3,s:.6+r()*.8,c:[.13*g,.27*g,.045*g]})}}scatter(cg,windMat({map:white,roughness:.78,envMapIntensity:.55},{ao:6,bend:.7,tr:.8,frag:'if(vHt>3.){float b=smoothstep(.10,.0,abs(vMapUv.y-.55-abs(vMapUv.x-.5)*.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.55,.32),b*.5);}'}),l,90,1)}
 // ferns on the banks
 {const pa=[];const N=22;for(let i=0;i<N;i++){const t=(i+1)/N,y=26*Math.sin(t*1.7)/1.0*.72,z=15*t*t+4*t;for(const s of[-1,1]){const L=6.4*Math.sin(Math.PI*Math.pow(t*.94+.04,.75));const g=ribbon(2,(u,e)=>[s*u*L,-u*u*L*.22,e*(1-u)*.95+u*L*.25]);g.translate(0,y,z);pa.push(g)}}const st=ribbon(10,(t,s)=>[s*.22*(1-t*.7),26*Math.sin(t*1.7)*.72,15*t*t+4*t]);pa.push(st);const fg=mergeGeometries(pa);const l=[];for(let i=0;i<1200;i++){const[x,z]=rp(),e=edge(x,z);if(e<4||e>30)continue;const k=zoneOf(x,z);if(r()>(Math.hypot(x-ZONES[2].x,z-ZONES[2].z)<62?.75:.2))continue;const n=2+r()*3|0;for(let j=0;j<n;j++){const g=.75+r()*.5;l.push({x,z,ry:r()*TAU,s:.6+r()*.7,c:[.09*g,.25*g,.045*g]})}}scatter(fg,windMat({map:white,roughness:.5},{ao:8,bend:.35}),l,120,1)}
 await step();
 // stones
 {const rm=triMat(T.rock,.11,{moss:.85,top:T.moss,bump:.9}),pm=triMat(T.stone,.3,{bump:.35,rough:.6,vc:0});const G=[rockGeo(1,q?5:4,.75),rockGeo(5,q?5:4,.6),rockGeo(9,q?5:4,.9)];const L=[[],[],[]];
  for(let i=0;i<200;i++){const[x,z]=rp(),e=edge(x,z);const s=2.4+r()*r()*6;if(e>3&&e<30&&r()<.8)L[i%3].push({x,z,y:H(x,z)-s*.2,s:s*1.4,ry:r()*TAU});else if(e<-6&&free(x,z,s+3)&&r()<.42){L[i%3].push({x,z,y:H(x,z)-s*.25,s:s*.8,ry:r()*TAU});addCol(x,z,s*.92)}}
  G.forEach((g,i)=>scatter(g,rm,L[i],140,1));
  const pb=[rockGeo(21,2,.62),rockGeo(31,2,.7)],PL=[[],[]];for(let i=0;i<3400*D;i++){const[x,z]=rp(),e=edge(x,z);if(e>6||Math.hypot(x,z)<5||onCloth(x,z)[2]<.5)continue;const s=.10+r()*r()*r()*.95;const t=r(),g=.7+r()*.7;PL[i&1].push({x,z,y:H(x,z)-s*.15,s,ry:r()*TAU,rx:r(),c:t<.2?[1.5*g,1.4*g,1.25*g]:t<.5?[1.2*g,.85*g,.6*g]:[.9*g,.88*g,.86*g]})}pb.forEach((g,i)=>scatter(g,pm,PL[i],60,1));
  // soil pellets the ants dug out
  const so=[];for(let i=0;i<1500*D;i++){const a=r()*TAU,d=1.9+Math.abs(r()+r()+r()-1.5)*7,x=Math.cos(a)*d,z=Math.sin(a)*d,s=.09+r()*r()*.26,g=.55+r()*.7;so.push({x,z,y:rawH(x,z)+s*.3,s,ry:r()*9,rx:r()*9,c:[1.15*g,.78*g,.5*g]})}scatter(rockGeo(41,1,.85),pm,so,70,1)}
 // fallen leaves
 {const gg=[leafGeo(11,3.1,.55,1),leafGeo(9,2.7,.9,5),leafGeo(13,3.7,.35,9)],m=windMat({map:leafTex(1),roughness:.5},{bend:0,ao:.01,tr:.45});const L=[[],[],[]];for(let i=0;i<820;i++){const[x,z]=rp(),e=edge(x,z);const inn=e<0;if(inn&&(r()<.72||!free(x,z,5)||e<-34))continue;if(!inn&&e>34)continue;const t=r(),g=.7+r()*.6,n=norm(x,z,V3());L[i%3].push({x,z,y:H(x,z)+.55,s:.6+r()*.7,ry:r()*TAU,rx:n.z*.9+(r()-.5)*.3,rz:-n.x*.8+(r()-.5)*.3,c:t<.25?[1.5*g,.75*g,.35*g]:t<.5?[1.5*g,1.25*g,.5*g]:[g,.85*g,.7*g]})}gg.forEach((g,i)=>scatter(g,m,L[i],110,1))}
 // twigs, logs, giant trunks
 const bark=new THREE.MeshStandardMaterial({map:T.bark,normalMap:T.barkN,normalScale:new THREE.Vector2(1.3,1.3),roughness:.92,envMapIntensity:.8});
 {const G=[twigGeo(26,.62,3),twigGeo(18,.42,8),twigGeo(34,.95,14)],L=[[],[],[]];for(let i=0;i<225;i++){const[x,z]=rp(),e=edge(x,z),k=i%3,ry=r()*TAU,len=[26,18,34][k];if(e>28)continue;if(e<2){if(r()<.55)continue;let ok=1;for(let t=-.5;t<=.5;t+=.1)if(!free(x+Math.cos(ry)*len*t,z-Math.sin(ry)*len*t,1.5))ok=0;if(!ok||e>-8)continue;for(let t=-.48;t<=.48;t+=1.1/len)addCol(x+Math.cos(ry)*len*t,z-Math.sin(ry)*len*t,[.8,.6,1.15][k])}L[k].push({x,z,y:H(x,z)+[.35,.25,.6][k],ry,rz:(H(x+Math.cos(ry)*6,z-Math.sin(ry)*6)-H(x-Math.cos(ry)*6,z+Math.sin(ry)*6))/14})}G.forEach((g,i)=>scatter(g,bark,L[i],130,1));
  const lg=twigGeo(80,6.5,20,.5);const lo=[{x:-34,z:-52,ry:.75,y:H(-34,-52)+2},{x:46,z:-58,ry:-.5,y:H(46,-58)+3},{x:-60,z:42,ry:.4,y:H(-60,42)+2},{x:66,z:46,ry:-.7,y:H(66,46)+2}];scatter(lg,bark,lo,230,1);
  const tg=new THREE.CylinderGeometry(9,15,170,40,24,true);{const p=tg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),fl=Math.max(0,(-y-45)/40);const k=1+.10*Math.sin(a*5)+.35*fl*(1+.8*Math.sin(a*5+1))+.05*noise3(Math.cos(a)*3,y*.05,Math.sin(a)*3);p.setX(i,x*k);p.setZ(i,z*k)}const u=tg.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*3,u.getY(i)*6);tg.computeVertexNormals()}
  const tm=bark.clone();const tl2=[];for(const[x,z,s]of[[-58,-52,1],[58,-92,1.3],[-140,38,1.2],[52,62,1.1],[-54,60,.9],[-62,120,1.2],[64,124,1.1],[-8,146,1.3],[-140,-86,1.3],[-6,-150,1.4],[148,46,1.2],[160,-80,1.4],[62,36,.8],[-150,-20,1.1],[90,-86,1]])tl2.push({x,z,y:75+Math.max(0,H(clamp(x,GX,GX+GW),clamp(z,GZ,GZ+GD)))*.4,ry:r()*9,s});scatter(tg,tm,tl2,400)}
 await step();

 // flowers
 {const tint=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
  const flower=(h,n,L,Wd,pc,cc,cr,cup,sd)=>{const rr=rng(sd),ps=[],sw=Math.max(h*.009,.06),bend=t=>[Math.sin(t*2.2)*h*.04,t*h,h*.12*t*t];
   for(const a of[0,1.57])ps.push(tint(ribbon(8,(t,e)=>{const b=bend(t),w=e*sw*(1.3-t*.5);return[b[0]+Math.cos(a)*w,b[1],b[2]+Math.sin(a)*w]}),[.15,.33,.07]));
   const top=bend(1),head=[];
   for(let i=0;i<n;i++){const l=L*(.85+rr()*.3),p=ribbon(6,(t,e)=>{const w=Wd*Math.sin(Math.PI*clamp(.12+.8*t))**.6;return[e*w,cup*l*t-(.55*cup+.25)*l*t*t+Math.abs(e)*w*.25,cr*.7+t*l]});p.rotateY(i/n*TAU+rr()*.2);tint(p,pc.map(v=>v*(.86+rr()*.28)));const u=p.attributes.uv,cl=p.attributes.color;for(let j=0;j<u.count;j++){const k=.5+.5*Math.min(1,u.getY(j)*2.2);cl.setXYZ(j,cl.getX(j)*k,cl.getY(j)*k,cl.getZ(j)*k)}head.push(p)}
   const c=new THREE.SphereGeometry(cr,8,5);c.scale(1,.55,1);head.push(tint(c,cc));
   for(const g of head){g.rotateX(.55);g.translate(top[0],top[1],top[2]);ps.push(g)}
   for(let i=0;i<2;i++){const lf=ribbon(4,(t,e)=>{const w=h*.03*Math.sin(Math.PI*clamp(.08+.9*t));return[e*w,h*.13*t-h*.12*t*t,t*h*.2]});lf.rotateY(i*2.6+rr()*2);const b=bend(.1+.16*i);lf.translate(b[0],b[1],b[2]);ps.push(tint(lf,[.13,.31,.06]))}
   return mergeGeometries(ps)};
  const fmT=windMat({map:white,vertexColors:true,roughness:.6},{ao:7,bend:.55,tr:.5}),fmS=windMat({map:white,vertexColors:true,roughness:.6},{ao:1.6,bend:2,tr:.3,fh:9});
  const TALL=[flower(30,14,4.4,.9,[.96,.96,.93],[.95,.68,.06],1.5,.25,1),flower(25,9,4.8,1.45,[.93,.32,.6],[.92,.74,.1],1.15,.35,2),flower(20,22,2.6,.42,[.98,.78,.06],[.9,.6,.05],1.1,.6,3)],SM=[flower(4.4,5,1.3,.66,[.45,.26,.88],[.96,.8,.2],.36,.5,4),flower(3.5,5,1.05,.62,[.98,.83,.08],[.8,.58,.08],.3,.9,5),flower(5.2,5,1.15,.58,[.36,.6,.98],[.98,.9,.3],.3,.3,6)];
  const TL=[[],[],[]],SL=[[],[],[]],gz=ZONES[4];
  for(let i=0;i<50;i++){const a=r()*TAU,d=Math.sqrt(r())*(gz.r+12),x=gz.x+Math.cos(a)*d,z=gz.z+Math.sin(a)*d;if(hallD(x,z)<10||z<54||d<15)continue;TL[i%3].push({x,z,ry:r()*TAU,s:.7+r()*.6})}
  for(let i=0;i<420;i++){const[x,z]=rp(),e=edge(x,z);if(e<1.5||e>22)continue;TL[i%3].push({x,z,ry:r()*TAU,s:.7+r()*.6})}
  for(let i=0;i<2300*D;i++){const[x,z]=rp(),e=edge(x,z);if(e>4||Math.hypot(x,z)<12||onCloth(x,z)[2]<1||noise3(x*.07,11,z*.07)+.35*noise3(x*.3,2,z*.3)<.1)continue;const k=(noise3(x*.03,5,z*.03)>0?0:1)+(r()<.3?1:0);SL[k%3].push({x,z,ry:r()*TAU,s:.5+r()*.5})}
  TALL.forEach((g,i)=>scatter(g,fmT,TL[i],140,1));SM.forEach((g,i)=>scatter(g,fmS,SL[i],75,0))}
 // butterflies
 {const N=36,g=new THREE.PlaneGeometry(3,2.2,2,1);g.rotateX(-Math.PI/2);const ap=new Float32Array(N*2),bm=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uT:time,uS:sky.bf,uL:sky.sun},
   vertexShader:`attribute vec2 aP;uniform float uT,uS;varying vec2 vU;varying float vH;
void main(){vU=vec2(abs(uv.x-.5)*2.,1.-uv.y);vH=aP.y;vec3 b=instanceMatrix[3].xyz;float t=uT*.5+aP.x*40.;
vec3 o=vec3(sin(t)*7.+sin(t*.37)*5.,sin(t*2.3)*.7+sin(t*.71)*1.,cos(t*.83)*7.+cos(t*.29)*5.);
vec2 v=vec2(cos(t)*7.+cos(t*.37)*1.85,-sin(t*.83)*5.81-sin(t*.29)*1.45);float ya=atan(v.x,v.y);
float fl=sin(uT*16.+aP.x*90.),ang=.2+fl,ax=abs(position.x);
vec3 p=vec3(sign(position.x)*ax*cos(ang),ax*sin(ang),position.z)*uS*smoothstep(5.,10.,distance(cameraPosition,b+o));float c=cos(ya),s=sin(ya);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
gl_Position=projectionMatrix*viewMatrix*vec4(b+o+p-vec3(0.,fl*.3,0.),1.);}`,
   fragmentShader:`uniform vec3 uL;varying vec2 vU;varying float vH;
void main(){vec2 p=vU;float f=length((p-vec2(.45,.68))/vec2(.55,.30)),h=length((p-vec2(.36,.28))/vec2(.46,.27)),d=min(f,h);if(d>1.)discard;
vec3 a=vH<.34?vec3(1.,.42,.03):vH<.67?vec3(.16,.42,1.):vec3(1.,.9,.35);float e=smoothstep(.6,.88,d);
vec3 c=mix(a*(.82+.18*sin(atan(p.y-.48,p.x+.1)*30.)),vec3(.02),max(e,smoothstep(.06,.03,p.x)));
c=mix(c,vec3(1.),e*smoothstep(.12,.06,length(fract(p*vec2(6.,7.))-.5))*.9);gl_FragColor=vec4(c*uL,1.);}`}),N);
  for(let i=0;i<N;i++){const c=ZONES[i%5],a=r()*TAU,d=Math.sqrt(r())*(c.r-9),x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d;M.makeTranslation(x,H(x,z)+3.4,z);bm.setMatrixAt(i,M);ap[i*2]=r();ap[i*2+1]=r()}
  g.setAttribute('aP',new THREE.InstancedBufferAttribute(ap,2));bm.frustumCulled=false;scene.add(bm)}
 // mushrooms
 {const mk=(cr,ch,sh,red)=>{const pr=[];for(let i=0;i<=18;i++){const t=i/18;pr.push(new THREE.Vector2(cr*Math.sin(t*1.62),ch*Math.cos(t*1.62)))}pr.push(new THREE.Vector2(cr*.97,-ch*.12),new THREE.Vector2(cr*.55,ch*.10),new THREE.Vector2(.9,ch*.22));const cap=new THREE.LatheGeometry(pr,44);cap.translate(0,sh,0);const cc=(g,f)=>{const p=g.attributes.position,n=g.attributes.normal,C=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)C.set(f(p.getX(i),p.getY(i),p.getZ(i),n.getY(i)),i*3);g.setAttribute('color',new THREE.BufferAttribute(C,3));return g};
   cc(cap,(x,y,z)=>{const d=Math.hypot(x,z)/cr;if(y<sh+ch*.23&&!(y>sh-ch*.06&&d>.97)&&(y<sh+ch*.02?d<.98:d<.6)){const a=Math.atan2(z,x);const k=.72+.28*Math.sin(a*44);return[.82*k,.74*k,.6*k]}const v=1+.2*noise3(x*.6,y*.6,z*.6);return red?[.62*v,.045*v,.02*v]:[lerp(.32,.55,d)*v,lerp(.15,.32,d)*v,lerp(.06,.16,d)*v]});
   const sp=[];for(let i=0;i<=14;i++){const t=i/14;sp.push(new THREE.Vector2(lerp(1.7,.95,ss(0,.6,t))+(red&&t>.7&&t<.78?.5:0),t*(sh+ch*.2)))}const st=cc(new THREE.LatheGeometry(sp,24),(x,y)=>{const v=.85+.15*noise3(x*3,y*.4,1);return[.80*v,.74*v,.60*v]});const ps=[cap,st];
   if(red){const rr=rng(6);for(let i=0;i<46;i++){const t=Math.sqrt(rr())*1.4,a=rr()*TAU,w=rockGeo(i,1,.5);const s=.22+rr()*.32;w.scale(s,s,s);w.rotateZ(-t);w.translate(cr*Math.sin(t),ch*Math.cos(t)+sh,0);w.rotateY(a);w.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(w.attributes.position.count*2),2));ps.push(cc(w,()=>[.85,.78,.62]))}}
   return mergeGeometries(ps.map(g=>g.index?g:mergeVertices(g)))};
  const mm=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.36,clearcoat:.35,clearcoatRoughness:.35,envMapIntensity:1});mm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;uniform float uN;'+NOISE_GLSL).replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.8+.4*vn3(vOP*vec3(5.,1.2,5.));').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uN*vec3(.08,.85,.5)*(.1+.8*smoothstep(.45,.75,vColor.g))*(.12+.88*smoothstep(1.5,8.,vOP.y));');s.uniforms.uN=sky.n};
  const G=[mk(6.2,4.2,11,1),mk(4.2,2.7,8,0),mk(2.4,2.2,5,0)],L=[[],[],[]];const put=(k,x,z,s)=>{L[k].push({x,z,y:H(x,z)-.3,s,ry:r()*TAU,rx:(r()-.5)*.2,rz:(r()-.5)*.2});addCol(x,z,1.9*s)};
  for(const[x,z,k,s]of[[-22,-84,0,1.15],[-27,-90,0,.7],[24,-108,0,1.25],[19,-114,1,.9],[25,-80,1,1.2],[-15,-119,1,1.3],[-10,-122,2,1],[-26,20,1,1],[-29,24,2,1.1],[27,22,0,.75],[-112,14,1,1.1],[-72,-30,2,1.4]])put(k,x,z,s);for(let i=0;i<70;i++){const a=r()*TAU,d=30+r()*24,x=ZONES[1].x+Math.cos(a)*d,z=ZONES[1].z+Math.sin(a)*d,e=edge(x,z);if(e<-9&&e>-3||hallD(x,z)<11||e>16||e<-12)continue;put(r()*3|0,x,z,.6+r()*.7)}G.forEach((g,i)=>scatter(g,mm,L[i],150,1))}
 // creek pool
 const water=new THREE.Mesh(new THREE.CircleGeometry(POND.r*1.6,48).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x1c2a18,roughness:.04,metalness:.0,envMapIntensity:2.2,transparent:true,opacity:.86}));water.position.set(POND.x,-.75,POND.z);water.material.onBeforeCompile=s=>{s.uniforms.uT=time;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position.xz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uT;varying vec2 vP;').replace('#include <normal_fragment_maps>','vec2 q=vP*1.3;normal=normalize(mat3(viewMatrix)*normalize(vec3(.035*sin(q.x*1.7+uT*1.3+sin(q.y))+.02*sin(q.y*3.1-uT*2.),1.,.035*cos(q.y*1.9+uT+sin(q.x*1.3)))));')};scene.add(water);addCol(POND.x,POND.z,POND.r*.92);
 // picnic cloth
 {const n=q?120:80;const g=new THREE.PlaneGeometry(CLOTH.w,CLOTH.d,n,n);g.rotateX(-Math.PI/2);const p=g.attributes.position;const c=Math.cos(CLOTH.a),s=Math.sin(CLOTH.a);for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getZ(i),x=CLOTH.x+u*c+v*s,z=CLOTH.z-u*s+v*c;p.setXYZ(i,x,H(x,z)+.05,z)}g.computeVertexNormals();
  const t=canvasTex(1024,1024,(c,w)=>{c.fillStyle='#efe6d6';c.fillRect(0,0,w,w);c.fillStyle='rgba(176,22,28,.62)';for(let i=0;i<4;i++){c.fillRect(i*256,0,128,w);c.fillRect(0,i*256,w,128)}c.globalAlpha=.16;for(let i=0;i<w;i+=4){c.fillStyle='#fff';c.fillRect(i,0,1.6,w);c.fillStyle='#000';c.fillRect(0,i,w,1.5)}});t.repeat.set(3.2,2.8);
  const wv=canvasTex(64,64,(c)=>{for(let y=0;y<8;y++)for(let x=0;x<8;x++){const a=(x+y)&1;const g=a?c.createLinearGradient(x*8,0,x*8+8,0):c.createLinearGradient(0,y*8,0,y*8+8);g.addColorStop(0,'#333');g.addColorStop(.5,'#fff');g.addColorStop(1,'#333');c.fillStyle=g;c.fillRect(x*8,y*8,8,8)}},0);wv.repeat.set(26,23);
  const m=new THREE.MeshStandardMaterial({map:t,bumpMap:wv,bumpScale:2.2,roughness:.9,side:THREE.DoubleSide,envMapIntensity:.75});const me=new THREE.Mesh(g,m);me.receiveShadow=true;me.castShadow=true;scene.add(me)}
 // dew
 {const l=[];for(let i=0;i<560;i++){const[x,z]=rp(),e=edge(x,z);if(e>4||!free(x,z,1))continue;const s=.12+r()*r()*.45;l.push({x,z,y:H(x,z)+s*.75,s})}const m=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.02,metalness:0,transparent:true,opacity:.34,envMapIntensity:2.6,clearcoat:1,specularIntensity:1});scatter(new THREE.SphereGeometry(1,20,14).scale(1,.86,1),m,l,60)}
 // sunbeams + floating dust
 const beams=[];{const g=new THREE.CylinderGeometry(3.4,8.5,95,20,1,true);const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uT:time,uC:sky.beam},vertexShader:'varying vec3 vN,vV;varying float vY;varying vec2 vI;void main(){vec4 w=modelMatrix*vec4(position,1.);vI=modelMatrix[3].xz;vY=uv.y;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'uniform float uT;uniform vec3 uC;varying vec3 vN,vV;varying float vY;varying vec2 vI;void main(){float f=pow(abs(dot(normalize(vN),vV)),2.2);float a=f*smoothstep(0.,.35,vY)*smoothstep(1.,.5,vY)*(.6+.4*sin(uT*.23+vI.x));gl_FragColor=vec4(uC*a*.085,1.);}'});
  for(let i=0;i<15;i++){const c=ZONES[i%4],a=i*2.4,d=8+((i*37)%26);const b=new THREE.Mesh(g,m);b.position.set(c.x+Math.cos(a)*d+SUN.x*44,34,c.z+Math.sin(a)*d+SUN.z*44);b.quaternion.setFromUnitVectors(V3(0,1,0),SUN);b.scale.setScalar(.7+(i%3)*.3);b.renderOrder=5;scene.add(b);beams.push(b)}}
 {const n=q?420:200,p=new Float32Array(n*3),g=new THREE.BufferGeometry();for(let i=0;i<n*3;i++)p[i]=r()*60;g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:time,uF:focusP,uN:sky.n},vertexShader:'uniform float uT,uN;uniform vec3 uF;varying float a;void main(){vec3 p=position;p.x+=uT*.5+sin(uT*.4+p.z)*1.2;p.y+=sin(uT*.3+p.x*.3)*1.4-uT*.12;p.z+=cos(uT*.35+p.y)*1.2;vec3 o=uF-vec3(30.,4.,30.);p=mod(p-o,60.)+o;p.y=mod(position.y+sin(uT*.3+position.x)*1.4,24.)+uF.y;vec4 v=viewMatrix*vec4(p,1.);a=(.35+.65*sin(position.x*9.+uT*1.3)*.5)*smoothstep(60.,20.,-v.z)*smoothstep(3.,7.,-v.z);gl_PointSize=clamp(95./-v.z,1.,14.)*(1.+uN*.7);gl_Position=projectionMatrix*v;}',fragmentShader:'uniform float uN;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.,.9,.62),vec3(.65,1.,.18)*8.,uN)*smoothstep(.5,.0,d)*a*.55,1.);}'});const pt=new THREE.Points(g,m);pt.frustumCulled=false;scene.add(pt)}
 return{bark,cull(c){for(const k of chunks)k.I.visible=Math.hypot(k.c.x-c.x,k.c.z-c.z)-k.r<k.far}}}
// ---------- walking map: shortest way home for carried food ----------
const FS=1.5,FX=Math.ceil(GW/FS),FZ=Math.ceil(GD/FS);let clear,flow=new Float32Array(FX*FZ);
export function buildFlow(){clear=new Float32Array(FX*FZ);for(let j=0;j<FZ;j++)for(let i=0;i<FX;i++){const x=GX+(i+.5)*FS,z=GZ+(j+.5)*FS;let c=-edge(x,z);for(const k of nearCols(x,z))if(k.on)c=Math.min(c,Math.hypot(x-k.x,z-k.z)-k.r);clear[i+j*FX]=c}
 flow.fill(1e9);const heap=[];const push=(k,d)=>{let i=heap.length;heap.push([d,k]);while(i){const p=i-1>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};const pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){let a=2*i+1;if(a>=heap.length)break;if(a+1<heap.length&&heap[a+1][0]<heap[a][0])a++;if(heap[i][0]<=heap[a][0])break;[heap[a],heap[i]]=[heap[i],heap[a]];i=a}}return t};
 const s=((0-GX)/FS|0)+((0-GZ)/FS|0)*FX;flow[s]=0;push(s,0);while(heap.length){const[d,k]=pop();if(d>flow[k])continue;const i=k%FX,j=k/FX|0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const u=i+a,v=j+b;if(u<0||v<0||u>=FX||v>=FZ)continue;const o=u+v*FX,c=clear[o];if(c<.9)continue;const nd=d+Math.hypot(a,b)*(1+7/Math.max(.7,c)**1.3);if(nd<flow[o]){flow[o]=nd;push(o,nd)}}}}
export function homeDir(x,z,o){const i=(x-GX)/FS|0,j=(z-GZ)/FS|0;let bx=0,bz=0,here=flow[i+j*FX];if(here>1e8)here=1e9;let w=0;for(let a=-2;a<3;a++)for(let b=-2;b<3;b++){const k=i+a+(j+b)*FX,f=flow[k];if(f===undefined||f>=here)continue;const g=(here>1e8?1e6-f:(here-f))/Math.hypot(a,b);const q=g*g*g;bx+=a*q;bz+=b*q;w+=q}const l=Math.hypot(bx,bz);if(l<1e-9){const d=Math.hypot(x,z)||1;o.x=-x/d;o.z=-z/d}else{o.x=bx/l;o.z=bz/l}return o}
export const reach=(x,z)=>flow[((x-GX)/FS|0)+((z-GZ)/FS|0)*FX]<1e8;
export const clearAt=(x,z)=>clear[((x-GX)/FS|0)+((z-GZ)/FS|0)*FX];
export function pushOut(p,r){for(const c of nearCols(p.x,p.z)){if(!c.on)continue;const dx=p.x-c.x,dz=p.z-c.z,m=c.r+r,d2=dx*dx+dz*dz;if(d2<m*m&&d2>1e-6){const d=Math.sqrt(d2);p.x=c.x+dx/d*m;p.z=c.z+dz/d*m}}
 const e=edge(p.x,p.z)+r;if(e>0){const h=.6,gx=edge(p.x+h,p.z)-edge(p.x-h,p.z),gz=edge(p.x,p.z+h)-edge(p.x,p.z-h),l=Math.hypot(gx,gz)||1;p.x-=gx/l*e;p.z-=gz/l*e}}
