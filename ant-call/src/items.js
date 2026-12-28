import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {clamp,lerp,ss,rng,noise3,fbm,TAU,NOISE_GLSL,nets,geoFrom,smin,ell,cap} from './lib.js';
import {T,triMat,canvasTex,rockGeo,leafGeo,leafTex,windMat} from './world.js';
const sub=(m,vs,fs,key)=>{m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;'+vs);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;'+NOISE_GLSL);for(const k in fs)s.fragmentShader=s.fragmentShader.replace(k,k==='#include <roughnessmap_fragment>'?fs[k]:k+'\n'+fs[k])};m.customProgramCacheKey=()=>'i'+key;return m};
const sss=(c,k)=>({'#include <emissivemap_fragment>':`{vec3 V=normalize(vViewPosition);float f=1.-abs(dot(V,normal));vec3 sd=normalize((viewMatrix*vec4(-.5,.7,-.52,0.)).xyz);totalEmissiveRadiance+=vec3(${c})*(pow(clamp(dot(-V,sd)*.5+.5,0.,1.),2.)*.55+f*f*.4)*${k}*dapple(wpos(vViewPosition));}`});
export let KIND;
export function makeItems(){const r=rng(12);const K={};const def=(k,o)=>K[k]=o;
 // sunflower seed
 {const g=new THREE.SphereGeometry(1,36,24);const p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),t=(z+1)/2;const w=Math.pow(Math.sin(Math.PI*clamp(Math.pow(t,.72))),.75)/Math.max(.2,Math.sqrt(Math.max(.02,1-z*z)));p.setXYZ(i,p.getX(i)*.62*w,p.getY(i)*.4*w,z*1.25)}g.computeVertexNormals();
  def('seed',{n:'Sunflower seed',g,m:sub(new THREE.MeshStandardMaterial({roughness:.45}),'',{'#include <color_fragment>':'float a=vOP.x/(.62*max(.12,sin(3.1416*pow((vOP.z/1.25+1.)*.5,.72))));float st=smoothstep(.25,.6,sin(a*13.+vn3(vOP*vec3(8.,8.,2.))*1.6));vec3 c=mix(vec3(.028,.024,.024),vec3(.62,.56,.47),st);diffuseColor.rgb=c*(.7+.6*vn3(vOP*vec3(30.,30.,4.)));'},'seed'),r:1.0,h:.38,need:2,max:4,food:4,ants:2})}
 // bread crumb
 {const f=(x,y,z)=>{let d=ell(x,y,z,0,0,0,1.15,.85,1);d+=.26*noise3(x*1.6,y*1.6,z*1.6)+.10*noise3(x*4,y*4,z*4);const c=[[.5,.5,.4,.3],[-.5,.45,.3,.36],[.1,.6,-.5,.32],[-.7,-.1,.5,.28],[.8,0,-.4,.3],[0,.2,.95,.33],[-.3,.6,-.7,.22],[.9,.3,.3,.2]];for(const q of c)d=Math.max(d,-(Math.hypot(x-q[0],y-q[1],z-q[2])-q[3]));return d*.8};
  def('crumb',{n:'Bread crumb',g:geoFrom(nets(f,[-1.7,-1.4,-1.6],[1.7,1.4,1.6],.1)),m:triMat(T.crust,.45,{color:0xfff0d2,bump:.5,rough:.95}),r:1.25,h:.75,need:3,max:6,food:6,ants:3})}
 // blueberry
 {const f=(x,y,z)=>{let d=ell(x,y,z,0,0,0,1.6,1.42,1.6);const a=Math.atan2(z,x),q=Math.hypot(x,z);const cr=Math.hypot(q-.58-.08*Math.cos(a*5),(y-1.42)*.75)-(.1+.07*Math.cos(a*5));d=smin(d,cr,.12);d=Math.max(d,-(Math.hypot(x,(y-1.62)*1.2,z)-.46));return d};
  def('berry',{n:'Blueberry',g:geoFrom(nets(f,[-1.8,-1.6,-1.8],[1.8,1.85,1.8],.1)),m:sub(new THREE.MeshStandardMaterial({roughness:.4}),'',{'#include <color_fragment>':'float b=smoothstep(.25,.75,vn3(vOP*1.7)*.6+vn3(vOP*6.)*.4);vec3 c=mix(vec3(.018,.02,.075),vec3(.17,.24,.46),b*.8);if(vOP.y>1.3)c*=.6;diffuseColor.rgb=c;','#include <roughnessmap_fragment>':'float roughnessFactor=mix(.22,.75,smoothstep(.25,.75,vn3(vOP*1.7)));',...sss('.10,.05,.28','.6')},'bb'),r:1.7,h:1.42,need:7,max:14,food:16,ants:6})}
 // raspberry
 {const f=(()=>{const D=[];for(let k=0;k<7;k++){const t=k/6,y=lerp(-1.25,1.6,t),R=1.35*Math.sin(Math.PI*(.28+.62*t))**.8,n=Math.max(1,Math.round(R*8.5));for(let i=0;i<n;i++){const a=(i+(k&1)*.5)/n*TAU;D.push([Math.cos(a)*R,y,Math.sin(a)*R,.46-.06*t])}}D.push([0,1.9,0,.38]);return(x,y,z)=>{let d=ell(x,y,z,0,.1,0,1.1,1.5,1.1);for(const q of D){const e=Math.hypot(x-q[0],y-q[1],z-q[2])-q[3];if(e<d+.1)d=smin(d,e,.05)}return d}})();
  const g=geoFrom(nets(f,[-2,-2,-2],[2,2.5,2],.105));g.rotateX(1.25);def('raspberry',{n:'Raspberry',g,m:sub(new THREE.MeshPhysicalMaterial({color:0x9c0a24,roughness:.24,clearcoat:.6,clearcoatRoughness:.2}),'',{'#include <color_fragment>':'diffuseColor.rgb*=.75+.5*vn3(vOP*3.);',...sss('.85,.03,.08','.95')},'rb'),r:2.0,h:1.65,need:10,max:18,food:26,ants:8})}
 // sugar cube
 {const f=(x,y,z)=>{const q=[Math.abs(x)-1.45,Math.abs(y)-1.2,Math.abs(z)-1.45];const o=Math.hypot(Math.max(q[0],0),Math.max(q[1],0),Math.max(q[2],0))+Math.min(Math.max(...q),0)-.14;return o+.055*noise3(x*9,y*9,z*9)+.12*Math.max(0,noise3(x*1.4+3,y*1.4,z*1.4))};
  def('sugar',{n:'Sugar cube',g:geoFrom(nets(f,[-1.8,-1.5,-1.8],[1.8,1.5,1.8],.1)),m:sub(new THREE.MeshPhysicalMaterial({color:0xf6f1e8,roughness:.4,envMapIntensity:1.1}),'',{'#include <normal_fragment_maps>':'{vec3 q=floor(vOP*9.);vec3 n=vec3(h31(q),h31(q+7.),h31(q+13.))-.5;normal=normalize(normal+mat3(viewMatrix)*n*.9);}','#include <roughnessmap_fragment>':'float roughnessFactor=mix(.12,.75,h31(floor(vOP*9.)));',...sss('.5,.45,.36','.7')},'su'),r:1.95,h:1.25,need:14,max:22,food:36,ants:10})}
 // acorn
 {const nut=new THREE.LatheGeometry([...Array(26)].map((_,i)=>{const t=i/25;return new THREE.Vector2(i===25?0:t<.02?.02:1.5*Math.pow(Math.sin(Math.PI*clamp(.06+.56*t)),.6)*(t>.9?Math.sqrt(Math.max(0,1-((t-.9)/.1)**2))*.9+.02:1)*(1-.25*t*t),-1.0+t*3.6)}).reverse(),36);
  const col=(g,f)=>{const p=g.attributes.position,C=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)C.set(f(p.getX(i),p.getY(i),p.getZ(i)),i*3);g.setAttribute('color',new THREE.BufferAttribute(C,3));return g};
  col(nut,(x,y,z)=>{const s=.8+.35*Math.sin(Math.atan2(z,x)*24+noise3(x*3,y,z*3)*3);const t=ss(-1,2.5,y);return[lerp(.42,.26,t)*s,lerp(.22,.12,t)*s,lerp(.07,.035,t)*s]});
  const ca=geoFrom(nets((x,y,z)=>{const d=Math.max(ell(x,y,z,0,-.75,0,1.82,1.2,1.82),-ell(x,y,z,0,.35,0,1.55,1.5,1.55),y+.35);const a=Math.atan2(z,x),q=Math.hypot(x,z);return smin(d*.8-.10*Math.abs(Math.sin(a*9+y*5)*Math.sin(a*9-y*5)),cap(x,y,z,[0,-1.8,0],[.2,-2.7,.1],.16,.2),.2)},[-2.1,-3,-2.1],[2.1,.2,2.1],.12));col(ca,(x,y,z)=>{const v=.7+.5*noise3(x*5,y*5,z*5);return[.26*v,.17*v,.085*v]});ca.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(ca.attributes.position.count*2),2));
  const g=mergeGeometries([nut,ca]);g.rotateX(1.35);def('acorn',{n:'Acorn',g,m:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.36,side:THREE.DoubleSide}),r:2.1,h:1.62,need:18,max:28,food:46,ants:12})}
 // grape
 {const g=new THREE.SphereGeometry(1,40,28);g.scale(2.1,2.0,2.5);def('grape',{n:'Grape',g,m:sub(new THREE.MeshPhysicalMaterial({color:0x5c7f1e,roughness:.2,clearcoat:.5,clearcoatRoughness:.15}),'',{'#include <color_fragment>':'diffuseColor.rgb*=.75+.5*vn3(vOP*vec3(2.5,2.5,.7));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.6,.4),.28*vn3(vOP*4.));',...sss('.42,.6,.10','1.')},'gr'),r:2.4,h:1.95,need:22,max:32,food:60,ants:14})}
 // strawberry
 {const S=[];for(let k=0;k<13;k++){const t=(k+.6)/13,n=Math.round(4+15*Math.sin(Math.PI*Math.pow(t,.8)));for(let i=0;i<n;i++)S.push([t,(i+(k&1)*.5)/n*TAU])}
  const R=t=>4.3*Math.pow(Math.sin(Math.PI*clamp(.5*Math.pow(t,.62)+.0)),1)*(t>.8?Math.sqrt(Math.max(0,1-((t-.8)/.23)**2)):1);const pt=S.map(([t,a])=>[R(t)*Math.cos(a),-4.6+t*9.6,R(t)*Math.sin(a)]);
  const g=new THREE.SphereGeometry(1,150,110);const p=g.attributes.position,C=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const y0=p.getY(i),t=clamp(Math.acos(clamp(-y0,-1,1))/Math.PI),a=Math.atan2(p.getZ(i),p.getX(i));const rr=R(t)*(1+.05*noise3(Math.cos(a)*1.5,t*4,Math.sin(a)*1.5));let x=rr*Math.cos(a),y=-4.6+t*9.6,z=rr*Math.sin(a),m=9;for(const q of pt){const e=Math.hypot(x-q[0],(y-q[1])*.75,z-q[2]);if(e<m)m=e}const dim=ss(.62,.12,m)*.26*ss(.04,.12,t);const sd=ss(.17,.10,m);const k=1-dim/Math.max(rr,.5)+sd*.045;p.setXYZ(i,x*k,y,z*k);const top=ss(.86,1,t);const base=[lerp(.66,.75,top),lerp(.018,.34,top),lerp(.02,.16,top)];C.set(sd>.35?[.78,.52,.16]:base.map(v=>v*(1-.35*ss(.5,.18,m))),i*3)}g.setAttribute('color',new THREE.BufferAttribute(C,3));g.computeVertexNormals();
  const ls=[g];for(let i=0;i<9;i++){const l=leafGeo(4.6,.85,.5,i);l.rotateX(.25+.3*(i%2));l.translate(0,0,2.2);l.rotateY(i*TAU/9);l.translate(0,4.75,0);const n=l.attributes.position.count,c=new Float32Array(n*3);for(let j=0;j<n;j++)c.set([.11,.27,.04],j*3);l.setAttribute('color',new THREE.BufferAttribute(c,3));ls.push(l)}const G=mergeGeometries(ls);G.rotateX(1.42);
  def('strawberry',{n:'Strawberry',g:G,m:sub(new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.28,clearcoat:.7,clearcoatRoughness:.18,side:THREE.DoubleSide}),'',sss('.55,.02,.02','.55'),'sb'),r:4.6,h:3.9,need:40,max:56,food:150,ants:24,big:1})}
 // chocolate chip cookie
 {const rr=rng(31),ch=[];for(let i=0;i<30;i++){const a=rr()*TAU,d=Math.sqrt(rr())*6.6;ch.push([Math.cos(a)*d,.55+rr()*.35,Math.sin(a)*d,.55+rr()*.5])}
  const cd=(x,y,z)=>{let e=9;for(const c of ch)e=Math.min(e,Math.hypot(x-c[0],(y-c[1])*1.25,z-c[2])-c[3]*(1+.12*noise3(x*3,y*3,z*3)));return e};
  const f=(x,y,z)=>{const q=Math.hypot(x,z),R=7.6+.35*noise3(x*.35,1,z*.35);let d=Math.hypot(Math.max(q-R+.9,0),Math.max(Math.abs(y+.05)-.35,0)*1)-.9+ss(4,7.5,q)*.2;d=d*.9+.30*noise3(x*.8,y*.8,z*.8)*.6+.13*Math.abs(noise3(x*2.1,y*2.1,z*2.1));const k=noise3(x*.55+9,0,z*.55);d+=.22*Math.exp(-((k/.06)**2))*(y>0?1:0);return smin(d,cd(x,y,z),.08)};
  const g=geoFrom(nets(f,[-8.9,-1.8,-8.9],[8.9,2.3,8.9],.17),(x,y,z,nx,ny)=>{if(cd(x,y,z)<.1)return[.055,.022,.012];const q=Math.hypot(x,z);const v=.85+.3*noise3(x*3,y*3,z*3);const e=ss(5.5,8,q);const b=y<-.6?.7:1;return[lerp(1.0,.72,e)*v*b,lerp(.70,.42,e)*v*b,lerp(.40,.2,e)*v*b]});
  def('cookie',{n:'Giant cookie',g,m:triMat(T.crust,.16,{vc:1,bump:.55,rough:.82,color:0xffe9cc}),r:8.0,h:1.25,need:70,max:90,food:320,ants:36,big:1})}
 // watermelon slice
 {const R=10,th=2.1;const f=(x,y,z)=>{const q=Math.hypot(x,y-R*.52);const bite=Math.hypot(x-5.2,y-5.9,z*.6)-2.1,b2=Math.hypot(x-3.2,y-6.6,z*.6)-1.7;let d=Math.max(q-R,y-R*.52+.05*0,Math.abs(z)-th*(.55+.45*clamp((R*.52-y)/R+.25)));d=Math.max(d,-bite,-b2);return d+.05*noise3(x*2,y*2,z*2)};
  const sd=[];const rr=rng(8);for(let i=0;i<26;i++){const a=Math.PI+rr()*Math.PI,d=3+rr()*4.6;sd.push([Math.cos(a)*d,R*.52+Math.sin(a)*d,(rr()<.5?-1:1),a])}
  const g=geoFrom(nets(f,[-10.6,-5.6,-2.7],[10.6,5.9,2.7],.2),(x,y,z)=>{const q=Math.hypot(x,y-R*.52);if(q>R-.35){const s=Math.sin(Math.atan2(y-R*.52,x)*16+noise3(x,y,z)*2)>.1;return s?[.035,.13,.03]:[.16,.36,.08]}if(q>R-1.0)return[.62,.74,.42];if(q>R-1.5)return[.82,.55,.42];for(const s of sd){const dx=x-s[0],dy=y-s[1],c=Math.cos(s[3]),w=Math.sin(s[3]),u=dx*c+dy*w,v=-dx*w+dy*c;if((u/.42)**2+(v/.24)**2<1&&z*s[2]>0)return[.02,.012,.01]}const v=.85+.3*noise3(x*1.6,y*1.6,z*1.6);return[.80*v,.075*v,.06*v]});g.rotateX(.0);
  def('melon',{n:'Watermelon slice',g,m:sub(new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.3,clearcoat:.55,clearcoatRoughness:.25}),'',{'#include <normal_fragment_maps>':'{float e=.5;vec3 q=vOP*6.;float n0=vn3(q);normal=normalize(normal-.35*mat3(viewMatrix)*(vec3(vn3(q+vec3(e,0,0)),vn3(q+vec3(0,e,0)),vn3(q+vec3(0,0,e)))-n0));}',...sss('.4,.03,.02','.5')},'wm'),r:7.4,h:5.0,need:100,max:120,food:700,ants:50,big:1})}
 // honey drop: currency-rich treat
 {const g=new THREE.SphereGeometry(1.3,36,24);g.scale(1,.78,1);def('honey',{n:'Honey drop',g,m:sub(new THREE.MeshPhysicalMaterial({color:0xd98a10,roughness:.05,clearcoat:1,envMapIntensity:1.6}),'',sss('1.,.48,.04','1.2'),'ho'),r:1.35,h:.85,need:5,max:9,food:34,ants:2})}

 // cherries
 {const A=[-.9,0,0],Bc=[.9,0,.2],top=[0,2.7,.5],sph=(x,y,z,c)=>Math.max(Math.hypot(x-c[0],y-c[1],z-c[2])-.98,-(Math.hypot(x-c[0],y-c[1]-1.06,z-c[2])-.3));
  const st=(x,y,z)=>Math.min(cap(x,y,z,[A[0],.85,A[2]],top,.1,.11),cap(x,y,z,[Bc[0],.85,Bc[2]],top,.1,.11),Math.hypot(x-top[0],y-top[1],z-top[2])-.17);
  const g=geoFrom(nets((x,y,z)=>Math.min(sph(x,y,z,A),sph(x,y,z,Bc),st(x,y,z)),[-2.1,-1.2,-1.2],[2.1,3.1,1.4],.08),(x,y,z)=>st(x,y,z)<.04?[.24,.26,.07]:[.40,.01,.03]);
  def('cherry',{n:'Cherries',g,m:sub(new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.1,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.5}),'',sss('.6,.02,.04','.55'),'ch'),r:2,h:1.0,need:8,max:14,food:22,ants:7})}
 // peanut
 {const f=(x,y,z)=>{const d=smin(ell(x,y,z,0,0,-.75,.78,.72,.95),ell(x,y,z,0,0,.8,.72,.68,.9),.5),a=Math.atan2(y,x);return d-.035*Math.abs(Math.sin(a*7))-.03*Math.abs(Math.sin(z*7+Math.sin(a*7)))};
  def('peanut',{n:'Peanut',g:geoFrom(nets(f,[-1.15,-1.05,-2],[1.15,1.05,2.05],.085)),m:triMat(T.crust,.5,{color:0xe9c896,bump:.6,rough:.9}),r:1.5,h:.75,need:6,max:10,food:15,ants:5})}
 // cheese
 {const hs=[[.35,.6,.7,.42],[-.45,.9,-.3,.32],[.75,-.35,1.3,.36],[-.1,.85,-1.1,.26],[1.25,.3,1.0,.32],[-.95,-.55,1.55,.3],[.15,-.9,.2,.3],[-.2,.2,1.75,.34]];
  const f=(x,y,z)=>{let d=Math.max(Math.abs(y)-.85,(Math.abs(x)-(z+1.9)*.44)/1.09,z-1.6)-.1;for(const h of hs)d=Math.max(d,-(Math.hypot(x-h[0],y-h[1],z-h[2])-h[3]));return d};
  def('cheese',{n:'Cheese',g:geoFrom(nets(f,[-1.9,-1.1,-2.1],[1.9,1.1,1.9],.085)),m:sub(new THREE.MeshPhysicalMaterial({color:0xf0ae2a,roughness:.42,clearcoat:.25,clearcoatRoughness:.5}),'',{'#include <color_fragment>':'diffuseColor.rgb*=.85+.3*vn3(vOP*3.);',...sss('.6,.36,.04','.7')},'cz'),r:1.9,h:.95,need:12,max:20,food:32,ants:9})}
 // popcorn
 {const Bl=[[0,0,0,.7],[.6,.4,.1,.55],[-.5,.5,.3,.5],[.1,.6,-.6,.5],[-.3,-.2,.7,.48],[.5,-.3,-.5,.45],[-.6,.1,-.5,.42],[.2,.9,.3,.4]],f=(x,y,z)=>{let d=9;for(const b of Bl)d=smin(d,Math.hypot(x-b[0],y-b[1],z-b[2])-b[3],.18);return d+.06*noise3(x*3,y*3,z*3)};
  def('popcorn',{n:'Popcorn',g:geoFrom(nets(f,[-1.4,-1.1,-1.4],[1.4,1.6,1.4],.085),(x,y,z)=>{const k=ss(.2,-.5,y)*ss(.9,.3,Math.hypot(x,z)),v=.9+.2*noise3(x*4,y*4,z*4);return[lerp(.96,.75,k)*v,lerp(.93,.5,k)*v,lerp(.82,.15,k)*v]}),m:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),r:1.3,h:.8,need:4,max:8,food:10,ants:3})}
 // aphid: carry these home to start a farm
 {const f=(x,y,z)=>{const ax=Math.abs(x);let d=ell(x,y,z,0,0,-.1,.5,.42,.68);d=smin(d,ell(x,y,z,0,-.05,.62,.22,.2,.22),.12);d=smin(d,cap(ax,y,z,[.2,.25,-.5],[.3,.52,-.85],.06,.05),.05);for(const lz of[-.35,.05,.4])d=smin(d,cap(ax,y,z,[.3,-.15,lz],[.62,-.42,lz*1.3],.06,.05),.05);d=smin(d,cap(ax,y,z,[.1,.1,.8],[.34,.36,1.15],.05,.045),.04);return Math.min(d,Math.hypot(ax-.17,y-.05,z-.74)-.065)};
  const g=geoFrom(nets(f,[-.8,-.6,-1.05],[.8,.7,1.35],.04),(x,y,z)=>{if(Math.hypot(Math.abs(x)-.17,y-.05,z-.74)<.085)return[.02,.02,.02];const v=.85+.3*noise3(x*6,y*6,z*6);return[.36*v,.62*v,.16*v]});g.scale(1.35,1.35,1.35);
  def('aphid',{n:'Aphid',g,m:sub(new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.3,clearcoat:.4}),'',sss('.3,.65,.1','1.'),'ap'),r:.95,h:.6,need:1,max:2,food:3,ants:0})}
 // honeycomb
 {const W2=4.4,D2=3.5,TH=1.05,sp=1.3,cell=(x,z)=>{const rw=Math.round(z/(sp*.866)),o=(rw&1)*.5,cx=(Math.round(x/sp-o)+o)*sp,cz=rw*sp*.866;return[Math.hypot(x-cx,z-cz),cx,cz]},full=(cx,cz)=>noise3(cx*.9+3,7,cz*.9)>.08;
  const f=(x,y,z)=>{const e=.5*noise3(x*.35,2,z*.35),qx=Math.abs(x)-W2-e,qy=Math.abs(y)-TH,qz=Math.abs(z)-D2+e;let d=Math.hypot(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0))+Math.min(Math.max(qx,qy,qz),0)-.12;const c=cell(x,z);if(!full(c[1],c[2]))d=Math.max(d,-Math.max(c[0]-.47,TH-.62-Math.abs(y)));else d-=.05*ss(.5,.15,c[0]);return d};
  const g=geoFrom(nets(f,[-5.3,-1.45,-4.5],[5.3,1.45,4.5],.13),(x,y,z)=>{const c=cell(x,z),fl=full(c[1],c[2]),v=.9+.2*noise3(x*3,y*3,z*3);if(!fl&&c[0]<.5&&Math.abs(y)<TH+.02)return[.42*v,.17*v,.012];if(fl&&c[0]<.44)return[.80*v,.40*v,.03];return[.95*v,.66*v,.16*v]});
  def('honeycomb',{n:'Honeycomb',g,m:sub(new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.2,clearcoat:.9,clearcoatRoughness:.15,envMapIntensity:1.3}),'',sss('1.,.5,.05','.9'),'hc'),r:4.7,h:1.1,need:30,max:44,food:220,ants:20,big:1})}
 // red apple with a bite out of it
 {const g=new THREE.SphereGeometry(1,96,64),p=g.attributes.position,C=new Float32Array(p.count*3),b=[.72,.22,.66],bl=Math.hypot(...b);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),q=Math.hypot(x,z),ca=Math.cos(a),sa=Math.sin(a);
   let R=5.2*(1+.05*y)*(1+.03*Math.cos(a*5)*ss(.3,-1,y));R*=1-(y>0?.34*Math.exp(-((q/.3)**2)):.2*Math.exp(-((q/.24)**2)));
   const bk=ss(.78,.9,(x*b[0]+y*b[1]+z*b[2])/bl+.012*Math.sin(a*13+y*11));R*=1-.3*bk;p.setXYZ(i,x*R,y*R*.93,z*R);
   const st=ss(-.25,.45,noise3(ca*1.6,y*1.5,sa*1.6)+.5*noise3(ca*4.5,y*2,sa*4.5)+y*.35),v=.9+.2*noise3(x*9,y*9,z*9);
   C.set(bk>.45?[.93,.88,.66]:bk>.1?[.75,.5,.3]:[lerp(.78,.52,st)*v,lerp(.62,.02,st)*v,lerp(.14,.03,st)*v],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(C,3));g.computeVertexNormals();
  const tc=(q,c)=>{const n=q.attributes.position.count,A=new Float32Array(n*3);for(let i=0;i<n;i++)A.set(c,i*3);q.setAttribute('color',new THREE.BufferAttribute(A,3));return q};
  const stem=new THREE.CylinderGeometry(.16,.24,2.6,8);stem.rotateZ(.25);stem.translate(-.2,4.1,0);const lf=leafGeo(4,1.3,.5,3);lf.rotateX(-.5);lf.translate(0,0,2.2);lf.rotateY(1.2);lf.translate(0,4.3,0);
  const G=mergeGeometries([g,tc(stem,[.2,.12,.05]),tc(lf,[.13,.32,.05])]);G.rotateZ(.45);G.rotateY(.8);
  def('apple',{n:'Red apple',g:G,m:sub(new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.2,clearcoat:.6,clearcoatRoughness:.2,side:THREE.DoubleSide}),'',{'#include <color_fragment>':'diffuseColor.rgb+=vec3(.2,.16,.06)*smoothstep(.74,.82,vn3(vOP*4.))*step(.3,diffuseColor.r-diffuseColor.b);',...sss('.5,.05,.03','.35')},'apl'),r:5.3,h:4.6,need:60,max:80,food:420,ants:34,big:1})}
 // mystery nut: carry it home to crack it open
 {const f=(x,y,z)=>{const d=ell(x,y,z,0,0,0,1.5,1.35,1.7),a=Math.atan2(z,x);return d-.07*Math.abs(Math.sin(a*3+y*2.5))*Math.abs(Math.cos(y*3+a))-.08*Math.exp(-((x/.09)**2))+.05*noise3(x*3,y*3,z*3)};
  def('walnut',{n:'Mystery nut',g:geoFrom(nets(f,[-1.8,-1.6,-2],[1.8,1.6,2],.09)),m:triMat(T.bark,.35,{color:0xe0a868,bump:.7,rough:.7}),r:1.8,h:1.3,need:9,max:14,food:10,ants:0})}
 for(const k in K){K[k].k=k}KIND=K;return K}
