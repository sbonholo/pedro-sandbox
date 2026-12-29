// the giant neighbours of the lakes: a painted turtle you can ride and frogs that throw you into the sky
import * as THREE from 'three';
import {clamp,lerp,ss,noise3,TAU,nets,geoFrom,smin,ell,cap,NOISE_GLSL} from './lib.js';
import {SH,LAKE,DYN,focusP,time} from './world.js';
export const skin=(o,frag,bump,extra={})=>{const m=new THREE.MeshPhysicalMaterial({vertexColors:true,...o});m.onBeforeCompile=s=>{s.uniforms.uT=time;s.uniforms.uP=extra.uP||{value:0};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;uniform float uP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;'+(extra.vs||''));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;uniform float uT;float gH=0.;'+NOISE_GLSL+(extra.pre||'')).replace('#include <color_fragment>','#include <color_fragment>\n'+frag)
   .replace('#include <normal_fragment_maps>',`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hx=dFdx(gH),hy=dFdy(gH);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(hx*r1+hy*r2)*${bump.toFixed(2)};normal=normalize(abs(dt)*normal-g);}`)};m.customProgramCacheKey=()=>'pond'+frag.length+bump;return m};
// ---- turtle ----
const TW=5.7,TL=7.1,TH=3.7,LOOP={x:221,z:97,r:9.5};
const outl=a=>1+.05*Math.cos(a*2)+.035*Math.cos(a*12)*0;
export const shellH=(x,z)=>{const u=Math.hypot(x/TW,z/TL);return u>=1?-1e9:.15+TH*(1-u**2.5)**.72+.10*Math.exp(-((x/.5)**2))*(1-u)};
export function setupPond(scene){
 const out={frogs:[]};
 {const N=40,M=96,P=[],I=[],C=[];const g=new THREE.BufferGeometry();
  const put=(x,y,z,c)=>{P.push(x,y,z);C.push(...c)};put(0,shellH(0,0),0,[1,1,1]);
  for(let i=1;i<=N+4;i++)for(let j=0;j<M;j++){const a=j/M*TAU,u=Math.min(i/N,1)*.9995;let x=Math.cos(a)*u*TW,z=Math.sin(a)*u*TL,y=shellH(x,z);if(i>N){const k=(i-N)/4,f=[.03,.02,-.12,-.4][i-N-1];x*=1+f;z*=1+f;y=.15-k*1.1}else if(u>.9){const f=1+.03*ss(.9,1,u);x*=f;z*=f}put(x,y,z,[1,1,1])}
  for(let j=0;j<M;j++){const k=(j+1)%M;I.push(0,1+k,1+j);for(let i=0;i<N+3;i++){const a=1+i*M+j,b=1+i*M+k,c=a+M,d=b+M;I.push(a,b,c,b,d,c)}}
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
  const SC=[[0,-5.1],[0,-2.65],[0,0],[0,2.65],[0,5.1],[2.9,-3.6],[3.35,-1.2],[3.35,1.3],[2.9,3.7],[-2.9,-3.6],[-3.35,-1.2],[-3.35,1.3],[-2.9,3.7]];
  const sm=skin({roughness:.34,clearcoat:.5,clearcoatRoughness:.25,envMapIntensity:1.1},`
   vec2 q=vOP.xz;float u=length(q/vec2(${TW.toFixed(2)},${TL.toFixed(2)})),d1=9.,d2=9.;vec2 cc=vec2(0.);for(int i=0;i<13;i++){vec2 w=(q-SC[i])*vec2(1.,.92);float d=length(w);if(d<d1){d2=d1;d1=d;cc=SC[i];}else if(d<d2)d2=d;}
   float seam=smoothstep(.0,.26,d2-d1),nz=vn3(vOP*2.3),nf=vn3(vOP*11.);float ring=.5+.5*sin(d1*15.+nz*3.);
   float rim=smoothstep(.835,.85,u);float a=atan(q.y,q.x),ms=abs(fract(a*24./6.2832)-.5)*2.;float mseam=smoothstep(1.,.86,ms);
   vec3 sc=mix(vec3(.050,.062,.030),vec3(.105,.115,.045),nz*.8+ring*.25);sc+=vec3(.12,.085,.02)*smoothstep(.55,.0,abs(length((q-cc)*vec2(.9,1.))-.95))*nz*.7;
   sc=mix(vec3(.55,.36,.10),sc,seam);
   vec3 mc=mix(vec3(.05,.06,.03),vec3(.62,.09,.03),smoothstep(.35,.0,abs(ms-.35))*smoothstep(.86,.93,u));mc=mix(vec3(.6,.42,.12),mc,mseam);
   vec3 cl=mix(sc,mc,rim);cl=mix(cl,vec3(.5,.34,.1),smoothstep(.02,.0,abs(u-.842)));float ms2=smoothstep(.62,.8,vn3(vOP*.9+5.))*smoothstep(1.2,3.2,vOP.y);cl=mix(cl,vec3(.09,.16,.03)*(.6+.8*nf),ms2*.55);
   diffuseColor.rgb=cl*(.8+.4*nf);gH=mix(seam*.11+ring*.018,mseam*.08,rim)+nf*.012+ms2*nf*.05;`,1,{pre:'const vec2 SC[13]=vec2[13]('+SC.map(s=>`vec2(${s[0].toFixed(2)},${s[1].toFixed(2)})`).join(',')+');'});
  const T=new THREE.Group(),sh=new THREE.Mesh(g,sm);sh.castShadow=sh.receiveShadow=true;T.add(sh);
  const stripe=`float nz=vn3(vOP*3.),nf=vn3(vOP*14.);diffuseColor.rgb*=.75+.5*nf;gH=nf*.03+nz*.03;`,km=skin({roughness:.42,clearcoat:.6,clearcoatRoughness:.3},stripe,1);
  const hf=(x,y,z)=>{const ax=Math.abs(x);let d=cap(x,y,z,[0,-.35,4.6],[0,.75,8.2],1.25,.92);d=smin(d,ell(x,y,z,0,1.0,9.1,1.12,.92,1.5),.35);d=smin(d,ell(x,y,z,0,.86,10.25,.72,.6,.75),.45);d=smin(d,ell(ax,y,z,.68,1.35,9.75,.38,.36,.42),.2);d+=.05*Math.exp(-(((y-.62+.12*Math.max(0,z-9.6))/.06)**2))*ss(9,9.6,z);return d};
  const hc=(x,y,z)=>{const an=Math.atan2(x,y-.75),b=Math.abs(((an*2.55+100.5)%1)-.5),st=b<.13+.05*Math.sin(z*1.3)?1:0,sp=Math.hypot(Math.abs(x)-.95,(y-1.05)*1.2,(z-8.6)*.8)<.42;const k=y<.1?.6:0;if(Math.abs(y-.62+.12*Math.max(0,z-9.6))<.05&&z>9.3)return[.02,.025,.012];return st||sp?[.72,.52,.06]:[lerp(.055,.32,k),lerp(.085,.30,k),lerp(.03,.09,k)]};
  const head=new THREE.Group(),hm=new THREE.Mesh(geoFrom(nets(hf,[-1.7,-1.9,3.2],[1.7,2.3,11.4],.13),hc),km);hm.castShadow=true;head.add(hm);
  const eg=new THREE.SphereGeometry(.27,18,14),em=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.05,clearcoat:1});{const p=eg.attributes.position,c=[];for(let i=0;i<p.count;i++){const x=p.getX(i)/.27,y=p.getY(i)/.27,z=p.getZ(i)/.27,r=Math.hypot(y,z-.25);c.push(...(x>0&&r<.42||x>0&&Math.abs(y)<.13?[.01,.01,.01]:[.62,.55,.08]))}eg.setAttribute('color',new THREE.Float32BufferAttribute(c,3))}
  for(const s of[-1,1]){const e=new THREE.Mesh(eg,em);e.position.set(s*.9,1.43,9.85);if(s<0)e.rotation.y=Math.PI;head.add(e)}T.add(head);
  const lg=(L,W)=>geoFrom(nets((x,y,z)=>{let d=cap(x,y,z,[0,0,0],[L*.45,-.1,0],.85,.7);d=smin(d,ell(x,y,z,L*.72,-.15,0,L*.42,.28,W),.45);for(const k of[-2,-1,0,1,2])d=smin(d,cap(x,y,z,[L*.95,-.15,k*W*.38],[L*1.14,-.22,k*W*.5],.17,.05),.14);return d},[-1.1,-1.1,-W-.5],[L*1.25,1.1,W+.5],.17),(x,y,z)=>{const b=Math.abs(((z*.9+x*.12+50)%1)-.5);return b<.12?[.70,.40,.05]:y<-.25?[.3,.28,.09]:[.055,.08,.03]});
  const L=[];for(const[x,z,l,w,s]of[[3.9,4.5,3.4,1.25,1],[-3.9,4.5,3.4,1.25,-1],[3.9,-4.6,2.9,1.35,1],[-3.9,-4.6,2.9,1.35,-1]]){const gr=new THREE.Group(),me=new THREE.Mesh(L[z>0?0:1]?.geo||lg(l,w),km);gr.position.set(x,-.35,z);if(s<0)gr.rotation.y=Math.PI;gr.add(me);me.castShadow=true;T.add(gr);L.push({gr,me,s,f:z>0?1:0,geo:me.geometry})}
  const tail=new THREE.Mesh(new THREE.ConeGeometry(.42,2.6,10),new THREE.MeshStandardMaterial({color:0x2c3515,roughness:.5}));tail.rotation.x=-Math.PI/2-.1;tail.position.set(0,-.2,-7.7);T.add(tail);scene.add(T);
  const D={x:0,z:0,a:0,r:TL,on:1,px:0,pz:0,pa:0,y:LAKE.wy-.35,h(dx,dz){const c=Math.cos(this.a),s=Math.sin(this.a);const v=shellH(dx*c-dz*s,dx*s+dz*c);return v<-9?v:this.y+v}};DYN.push(D);out.turtle=D;let u=0,sp=2;
  out.updTurtle=(dt,ride)=>{D.px=D.x;D.pz=D.z;D.pa=D.a;sp+=((ride?3.1:1.9)-sp)*(1-Math.exp(-dt));u+=sp*dt/LOOP.r;const t=time.value;D.x=LOOP.x+Math.cos(u)*LOOP.r;D.z=LOOP.z+Math.sin(u)*LOOP.r;D.a=Math.atan2(-Math.sin(u),Math.cos(u));D.y=LAKE.wy-.35+.10*Math.sin(t*.9);T.position.set(D.x,D.y,D.z);T.visible=Math.hypot(D.x-focusP.value.x,D.z-focusP.value.z)<150;T.rotation.y=D.a;T.rotation.z=.02*Math.sin(t*.8);
   const st=t*2.1*(ride?1.35:1);for(const l of L){const w=Math.sin(st+(l.f?0:Math.PI)+(l.s>0?0:.6));l.me.rotation.y=.55*w*l.s;l.me.rotation.z=-.12+.16*Math.cos(st+(l.f?0:Math.PI))}head.position.y=.18*Math.sin(t*.7)+.1;head.rotation.y=.12*Math.sin(t*.43);head.rotation.x=.03*Math.sin(t*.6)};out.updTurtle(0,0)}
 // ---- frogs ----
 {const uP={value:0};const pr=.34,cp=Math.cos(pr),sp=Math.sin(pr);
  const f=(x,y,z)=>{const ax=Math.abs(x);const by=y-1.75,bz=z+.2,yy=by*cp-bz*sp*1,zz=by*sp+bz*cp;let d=ell(x,yy,zz,0,0,0,1.62,1.18,2.25);d=smin(d,ell(x,y,z,0,2.75,1.75,1.52,.92,1.35),.6);d=smin(d,ell(x,y,z,0,2.1,2.0,1.15,.8,.95),.5);d=smin(d,ell(ax,y,z,.98,3.42,1.55,.56,.52,.6),.28);
   let l=cap(ax,y,z,[1.15,1.15,-1.5],[2.35,1.3,.55],.82,.55);l=smin(l,cap(ax,y,z,[2.35,1.2,.55],[2.0,.42,-1.55],.5,.3),.18);l=smin(l,cap(ax,y,z,[2.0,.3,-1.55],[2.75,.2,.9],.27,.2),.12);for(const[tx,tz]of[[2.35,2.0],[2.95,2.2],[3.5,1.75]]){l=smin(l,cap(ax,y,z,[2.75,.18,.9],[tx,.14,tz],.13,.10),.08);l=smin(l,ell(ax,y,z,tx,.15,tz,.24,.13,.24),.06)}
   let r=cap(ax,y,z,[1.05,1.8,1.55],[1.7,1.05,2.05],.46,.36);r=smin(r,cap(ax,y,z,[1.7,1.05,2.05],[1.35,.25,2.6],.33,.2),.12);for(const[tx,tz]of[[.85,3.15],[1.4,3.4],[2.0,3.1]]){r=smin(r,cap(ax,y,z,[1.35,.2,2.6],[tx,.14,tz],.12,.09),.08);r=smin(r,ell(ax,y,z,tx,.15,tz,.22,.12,.22),.06)}
   d=smin(d,l,.22);d=smin(d,r,.2);const my=2.62+.10*Math.cos(x*1.4);d+=.07*Math.exp(-(((y-my)/.05)**2))*ss(1.7,2.3,z);return d};
  const col=(x,y,z,nx,ny)=>{const my=2.62+.10*Math.cos(x*1.4);if(Math.abs(y-my)<.055&&z>2)return[.05,.07,.02];const n=noise3(x*1.1+3,y*1.1,z*1.1),b=ss(.15,-.55,ny+.35*noise3(x*2,y*2,z*2)-(y<my&&z>1.6?.6:0));const sp=n>.3?.42:1,strp=Math.abs(Math.abs(x)-1.05-.1*Math.sin(z*2))<.10&&y>1.9&&z<1.2&&ny>.1;const g=strp?[.72,.62,.16]:[.13*sp+.02,.36*sp+.02,.045*sp+.01];return[lerp(g[0],.80,b),lerp(g[1],.76,b),lerp(g[2],.50,b)]};
  const g=geoFrom(nets(f,[-4,-.2,-2.9],[4,4.3,3.9],.115),col),m=skin({roughness:.3,clearcoat:.9,clearcoatRoughness:.16,envMapIntensity:1.15},'float nz=vn3(vOP*4.),nf=vn3(vOP*15.);diffuseColor.rgb*=.78+.44*nz;gH=smoothstep(.62,.95,nf)*.011+nz*.022;',1,{uP,vs:'{float q=smoothstep(1.35,.0,length(position-vec3(0.,1.95,2.35)));transformed+=normal*q*uP;float br=smoothstep(2.,.3,length(position.xz))*smoothstep(3.,1.6,position.y);transformed.xz*=1.+.02*br*sin(uP*9.);}'});
  const eg=new THREE.SphereGeometry(.5,26,20);{const p=eg.attributes.position,c=[];for(let i=0;i<p.count;i++){const x=p.getX(i)/.5,y=p.getY(i)/.5,z=p.getZ(i)/.5;const pu=Math.hypot(z/.62,y/.24)<1&&x>0,ri=Math.hypot(z/.82,y/.6)<1&&x>0,v=.8+.4*noise3(x*9,y*9,z*9);c.push(...(pu?[.004,.004,.004]:ri?[.80*v,.50*v,.05]:x>0&&Math.hypot(z,y)<.9?[.35,.2,.03]:[.13,.33,.05]))}eg.setAttribute('color',new THREE.Float32BufferAttribute(c,3))}
  const em=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.03,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.6});
  for(const[x,z,ry,s]of[[119,89,2.6,1],[164,82,-.4,1.15],[250,170,-2.2,1.25],[72,96,.9,1.05]]){const G=new THREE.Group(),b=new THREE.Mesh(g,m);b.castShadow=b.receiveShadow=true;G.add(b);for(const k of[-1,1]){const e=new THREE.Mesh(eg,em);e.position.set(k*1.12,3.5,1.62);e.rotation.y=k>0?-.35:Math.PI+.35;G.add(e)}const y=SH(x,z)-.12;G.position.set(x,y,z);G.rotation.y=ry;G.scale.setScalar(s);scene.add(G);out.frogs.push({x,z,y,s,ry,G,t:0,cd:0,cr:3+Math.random()*8})}
  out.updFrogs=dt=>{const t=time.value;uP.value=.10+.10*Math.sin(t*3.4);for(const q of out.frogs){q.G.visible=Math.hypot(q.x-focusP.value.x,q.z-focusP.value.z)<130;q.cd-=dt;q.cr-=dt;if(q.t>0){q.t-=dt;const k=1-q.t/.9,hop=k<.18?-.22*Math.sin(k/.18*Math.PI):Math.sin(clamp((k-.18)/.82)*Math.PI);q.G.position.y=q.y+Math.max(0,hop)*4.2;q.G.scale.set(q.s*(1-.10*hop),q.s*(1+.22*hop),q.s*(1-.10*hop));if(q.t<=0){q.G.position.y=q.y;q.G.scale.setScalar(q.s)}}else if(q.cr<.5)q.G.scale.set(q.s,q.s*(1+.03*Math.sin(q.cr*40)),q.s)}}}
 return out}
