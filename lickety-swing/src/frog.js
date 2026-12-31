import * as THREE from 'three';
import {FU,HASH,hull} from './gfx.js';
const V=THREE.Vector3, UP=new V(0,1,0);
const sph=(r,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,w=28,h=20)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,w+8,h+6),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;return o};
export function makeHat(k){const g=new THREE.Group(),M=(c,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:.45,...o});
 if(k==='leaf'){const s=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,.5,8),M(0x3a8f3a));s.position.y=.2;g.add(s);[-1,1].forEach(d=>{const l=sph(.26,M(0x74e05a),d*.24,.48,0,1,.22,.6);l.rotation.z=d*.45;g.add(l)})}
 if(k==='shades'){const m=M(0x14141c,{roughness:.1,clearcoat:1});[-1,1].forEach(d=>g.add(sph(.37,m,d*.49,-.01,.6,1,.78,.4)));const b=new THREE.Mesh(new THREE.BoxGeometry(.4,.08,.08),m);b.position.set(0,.06,.7);g.add(b)}
 if(k==='bow'){const m=M(0xff3f7f,{clearcoat:.6});[-1,1].forEach(d=>{const l=sph(.27,m,d*.27,.2,.05,1,.75,.5);l.rotation.z=d*.3;g.add(l)});g.add(sph(.13,m,0,.2,.1))}
 if(k==='phones'){const m=M(0x1c1f38),a=M(0x3fe0c0,{emissive:0x3fe0c0,emissiveIntensity:.7});const t=new THREE.Mesh(new THREE.TorusGeometry(.86,.07,10,30,Math.PI),m);t.position.y=-.25;g.add(t);[-1,1].forEach(d=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.2,20),m);c.rotation.z=Math.PI/2;c.position.set(d*.88,-.3,0);const r=new THREE.Mesh(new THREE.TorusGeometry(.17,.045,8,20),a);r.rotation.y=Math.PI/2;r.position.set(d*.99,-.3,0);g.add(c,r)})}
 if(k==='wizard'){const m=M(0x4b2fae);const c=new THREE.Mesh(new THREE.ConeGeometry(.42,1.15,22),m);c.position.y=.62;c.rotation.z=-.14;const b=new THREE.Mesh(new THREE.CylinderGeometry(.72,.76,.08,28),m);b.position.y=.08;const s=new THREE.Mesh(new THREE.TorusGeometry(.4,.06,8,24),M(0xffc928,{metalness:.6}));s.rotation.x=Math.PI/2;s.position.y=.17;g.add(c,b,s)}
 if(k==='astro'){const o=new THREE.Mesh(new THREE.SphereGeometry(1.18,32,24),new THREE.MeshPhysicalMaterial({color:0xbfe6ff,transparent:true,opacity:.2,roughness:.03,clearcoat:1,depthWrite:false}));o.position.set(0,-.35,.08);const r=new THREE.Mesh(new THREE.TorusGeometry(.85,.11,10,34),M(0xf2f4fa));r.rotation.x=Math.PI/2;r.position.y=-1.15;g.add(o,r)}
 if(k==='crown'){const m=M(0xffc21a,{metalness:.85,roughness:.22,emissive:0x7a4a00,emissiveIntensity:.35});const c=new THREE.Mesh(new THREE.CylinderGeometry(.42,.36,.26,24,1,true),m);m.side=2;c.position.y=.2;g.add(c);for(let i=0;i<6;i++){const a=i/6*6.283,p=new THREE.Mesh(new THREE.ConeGeometry(.11,.28,10),m);p.position.set(Math.cos(a)*.4,.45,Math.sin(a)*.4);g.add(p,sph(.06,M(i%2?0xff3f6f:0x3fc8ff,{clearcoat:1}),Math.cos(a)*.4,.62,Math.sin(a)*.4))}}
 if(k==='wizard'||k==='crown'){g.position.y=k==='crown'?.08:.24;g.position.z=-.12;g.scale.setScalar(k==='crown'?1.15:1)}
 return g}
export class Frog{
 constructor(def){
  this.root=new THREE.Group();this.tilt=new THREE.Group();this.yaw=new THREE.Group();this.sq=new THREE.Group();
  this.root.add(this.tilt);this.tilt.add(this.yaw);this.yaw.add(this.sq);this.yaw.rotation.y=.95;
  const P=o=>new THREE.MeshPhysicalMaterial({roughness:.34,clearcoat:.75,clearcoatRoughness:.25,...o});
  this.m={body:P({}),belly:P({roughness:.5}),spot:P({}),tongue:P({roughness:.2,clearcoat:1,emissive:0,emissiveIntensity:0}),white:P({color:0xffffff,roughness:.15}),black:P({color:0x0d0f18,roughness:.08,clearcoat:1}),mouth:new THREE.MeshStandardMaterial({color:0x7a1230,roughness:.7}),cheek:P({color:0xff8a90,roughness:.6}),glint:new THREE.MeshBasicMaterial({color:0xffffff})};
  const m=this.m,b=this.sq;
  // fresnel rim so the frog pops from the background
  for(const k of['body','belly','spot']){const amt=k==='belly'?.25:1;m[k].onBeforeCompile=s=>{Object.assign(s.uniforms,FU);s.uniforms.ba={value:amt};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;attribute float ao;varying float vAO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vAO=ao;');
   // damp, bumpy skin: tiny warts, colour mottling and a wet shine that follows them
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;varying float vAO;uniform float ba;\n'+HASH).replace('#include <map_fragment>',`float w1=n3(vOP*9.),w2=n3(vOP*21.+5.);float wart=smoothstep(.6,.82,w1)*ba;diffuseColor.rgb*=1.+(w1-.5)*.2*ba+(w2-.5)*.06;diffuseColor.rgb*=1.-wart*.12;diffuseColor.rgb*=mix(vec3(.3,.4,.66),vec3(1.),vAO);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness+(w2-.5)*.16-wart*.08,.08,1.);')
    .replace('#include <normal_fragment_maps>',`{float hb=(wart*.009+w2*.003*ba);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(hb)*r1+dFdy(hb)*r2);normal=normalize(abs(dt)*normal-gr);}`)
    .replace('#include <opaque_fragment>','float rm=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);outgoingLight+=rm*mix(vec3(.45,.5,.4),uSunC,.5)*.9;\n#include <opaque_fragment>').replace('#include <fog_pars_fragment>','').replace('#include <common>','#include <common>\n#include <fog_pars_fragment>')};m[k].customProgramCacheKey=()=>'frog'}
  b.add(sph(.86,m.body,0,-.28,-.12,1,.92,1.02)); b.add(sph(.76,m.belly,0,-.36,.12,.92,.86,.98));
  const hd=this.head=new THREE.Group();b.add(hd);
  hd.add(sph(.84,m.body,0,.3,.14,1.12,.76,.98)); hd.add(sph(.72,m.belly,0,.1,.32,1.08,.56,.9));
  this.eyes=[-1,1].map(d=>{const e=new THREE.Group();e.position.set(d*.46,.86,.28);e.add(sph(.37,m.body));e.add(sph(.31,m.white,d*.03,.03,.13));
    const p=new THREE.Group();p.position.set(d*.03,.03,.13);const pu=sph(.2,m.black,0,0,.235,1.05,1.15,.5);const g1=sph(.06,m.glint,.07,.09,.31),g2=sph(.032,m.glint,-.07,-.07,.32);g1.castShadow=g2.castShadow=false;p.add(pu,g1,g2);e.add(p);
    const lid=new THREE.Mesh(new THREE.SphereGeometry(.385,24,14,0,6.283,0,1.57),m.body);lid.position.set(d*.02,.02,.06);e.add(lid);e.userData={p,lid};hd.add(e);return e});
  [-1,1].forEach(d=>{hd.add(sph(.15,m.cheek,d*.68,.2,.72,1,.7,.35));hd.add(sph(.03,m.black,d*.11,.5,.99))});
  const sz=(x,y)=>{const f=(cy,cz,a,b,c)=>{const q=1-(x/a)**2-((y-cy)/b)**2;return q>0?cz+c*Math.sqrt(q):0};return Math.max(f(.3,.14,.94,.64,.82),f(.1,.32,.78,.4,.65))};
  const smile=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:13},(_,i)=>{const x=(i/6-1)*.56,y=.17+.2*(x/.56)**2;return new V(x,y,sz(x,y)+.005)})),30,.032,8),m.mouth);hd.add(smile);this.smile=smile;
  this.mouth=sph(.3,m.mouth,0,.2,.86,1.15,.7,.5);hd.add(this.mouth);
  [[-.45,.12,-.75,.2],[.35,.3,-.72,.15],[.05,-.1,-1.02,.22],[-.72,-.3,-.3,.15],[.74,-.2,-.35,.17],[0,.86,-.3,.16]].forEach(a=>b.add(sph(a[3],m.spot,a[0],a[1],a[2],1,1,.7,14,10)));
  this.hat=new THREE.Group();this.hat.position.set(0,.93,.08);hd.add(this.hat);
  const cap=(r,l)=>{const g=new THREE.CapsuleGeometry(r,1,6,12);g.translate(0,.5,0);const o=new THREE.Mesh(g,m.body);o.castShadow=true;o.userData.l=l;return o};
  const mk=(hip,rest,l1,l2,r,bend,ft)=>{const A=cap(r,l1),B=cap(r*.72,l2),F=new THREE.Group();F.add(sph(ft*.62,m.body,0,0,0,1,.55,1.25,14,10));for(let i=-1;i<=1;i++){F.add(sph(ft*.3,m.spot,i*ft*.62,-.01,ft*(1.05-Math.abs(i)*.18),1,.7,1,10,8))}b.add(A,B,F);
    return{A,B,F,hip:new V(...hip),rest:new V(...rest),p:new V(...rest),v:new V(),l1,l2,bend:new V(...bend)}};
  this.legs=[-1,1].map(d=>mk([d*.55,-.6,-.25],[d*.95,-.98,.25],.78,.85,.21,[d*.9,.35,.9],.46));
  this.arms=[-1,1].map(d=>mk([d*.6,-.25,.35],[d*.72,-.95,.75],.45,.5,.13,[d,.1,-.4],.3));
  // soft shade baked where the parts meet (under the chin, around the eyes, at the hips), then an ink outline around every solid part
  const limb=new Set();for(const l of[...this.legs,...this.arms]){limb.add(l.A).add(l.B);l.F.children.forEach(c=>limb.add(c))}
  bakeAO(b,limb,[m.body,m.belly,m.spot],[[.55,-.62,-.2,.3],[-.55,-.62,-.2,.3],[.62,-.3,.38,.2],[-.62,-.3,.38,.2],[.9,-.95,.3,.28],[-.9,-.95,.3,.28]]);
  const hs=[];b.traverse(o=>{if(o.isMesh&&(limb.has(o)||o.material===m.body)&&!(o.geometry.parameters?.thetaLength<3))hs.push(o)});hs.forEach(o=>hull(o));
  this.t=0;this.blink=2;this.s=1;this.sv=0;this.ang=0;this.spin=0;this.yawT=.95;this.setSkin(def);
 }
 setSkin(d){this.def=d;const m=this.m;m.body.color.set(d.body);m.belly.color.set(d.belly);m.spot.color.set(d.spot);m.tongue.color.set(d.tongue);this.hat.clear();if(d.hat){const h=makeHat(d.hat),a=[];h.traverse(o=>{if(o.isMesh&&!o.material.transparent)a.push(o)});a.forEach(o=>hull(o,.8));this.hat.add(h)}}
 squash(v){this.sv+=v}
 flip(n=1){this.spin=-Math.PI*2*n}
 mouthPos(o){this.mouth.updateWorldMatrix(true,false);return o.setFromMatrixPosition(this.mouth.matrixWorld)}
 limb(l,tx,ty,tz,dt,stiff){
  const n=Math.min(4,Math.ceil(dt/.012)),h=dt/n;for(let i=0;i<n;i++){l.v.x+=((tx-l.p.x)*stiff-l.v.x*11)*h;l.v.y+=((ty-l.p.y)*stiff-l.v.y*11)*h;l.v.z+=((tz-l.p.z)*stiff-l.v.z*11)*h;l.p.addScaledVector(l.v,h)}
  const d=_a.copy(l.p).sub(l.hip);let L=d.length();const mx=(l.l1+l.l2)*.985;if(L>mx){d.multiplyScalar(mx/L);l.p.copy(l.hip).add(d);L=mx}d.normalize();
  const c=Math.max(-1,Math.min(1,(l.l1*l.l1+L*L-l.l2*l.l2)/(2*l.l1*L))),s=Math.sqrt(1-c*c);
  const bn=_b.copy(l.bend).addScaledVector(d,-l.bend.dot(d)).normalize();
  const k=_c.copy(l.hip).addScaledVector(d,l.l1*c).addScaledVector(bn,l.l1*s);
  seg(l.A,l.hip,k);seg(l.B,k,l.p);l.F.position.copy(l.p);
 }
 // st: {mode,vx,vy,ax,ay(anchor dir),gold,scared}
 update(dt,st){
  this.t+=dt;const T=this.t;
  let want=0; if(st.mode==='swing')want=Math.atan2(-(st.ax),st.ay)*.85; else if(st.mode==='air')want=Math.max(-.7,Math.min(.75,st.vy*.03));
  let da=want-this.ang;da=Math.atan2(Math.sin(da),Math.cos(da));this.ang+=da*(1-Math.exp(-dt*(st.mode==='swing'?14:9)));
  this.spin*=Math.exp(-dt*4.2);if(Math.abs(this.spin)<.01)this.spin=0;
  this.tilt.rotation.z=this.ang+this.spin;
  this.yaw.rotation.y+=(this.yawT-this.yaw.rotation.y)*(1-Math.exp(-dt*7));
  // body spring
  const tgt=st.mode==='swing'?1.13:st.mode==='air'?1+Math.min(.14,Math.abs(st.vy)*.007):1+Math.sin(T*2.6)*.02;
  this.sv+=((tgt-this.s)*260-this.sv*13)*dt;this.s=Math.max(.55,Math.min(1.5,this.s+this.sv*dt));
  const w=1/Math.sqrt(this.s);this.sq.scale.set(w,this.s,w);
  // limbs
  const legs=this.legs,ar=this.arms,sw=st.mode==='swing',air=st.mode==='air',ph=Math.sin(T*9);
  legs.forEach((l,i)=>{const d=i?1:-1;if(sw)this.limb(l,d*.55,-1.75-(i?.12:0),-.45-Math.min(.9,Math.max(-.9,st.vx*.04))+ph*.05*d,dt,120);
    else if(air){const up=st.vy>2;this.limb(l,d*(up?.6:1.15),up?-1.7:-.85,up?-.9:.55+ph*.1*d,dt,130)}else this.limb(l,l.rest.x,l.rest.y+(1-this.s)*.5,l.rest.z,dt,240)});
  ar.forEach((l,i)=>{const d=i?1:-1;if(sw)this.limb(l,d*.75,-.05+(i?.55:.1),.95,dt,130);else if(air){const f=st.vy<-6?Math.sin(T*26+i)*.35:0;this.limb(l,d*1.2,.35+f,.4,dt,150)}else this.limb(l,l.rest.x,l.rest.y,l.rest.z,dt,240)});
  // face
  this.blink-=dt;if(this.blink<-.13)this.blink=1.5+Math.random()*3;const cl=this.blink<0||st.hurt?1:st.scared?-.25:.18;
  this.eyes.forEach((e,i)=>{const u=e.userData;u.lid.rotation.x+=((cl===1?.75:cl*1.2-1.05)-u.lid.rotation.x)*(1-Math.exp(-dt*30));
    const lx=st.lookY||0,ly=st.lookX||0;u.p.rotation.x+=(-lx*.5-u.p.rotation.x)*(1-Math.exp(-dt*12));u.p.rotation.y+=(ly*.5-u.p.rotation.y)*(1-Math.exp(-dt*12));
    const es=st.scared?1.14:1;e.scale.setScalar(e.scale.x+(es-e.scale.x)*(1-Math.exp(-dt*12)))});
  const op=sw||st.scared||st.open?1:0;this.op=(this.op||0)+(op-(this.op||0))*(1-Math.exp(-dt*22));this.mouth.scale.set(1.15*this.op+.001,.8*this.op+.001,.5);this.smile.visible=this.op<.4;
  const e=st.gold?1:0;this.m.tongue.emissive.set(0xffb000);this.m.tongue.emissiveIntensity+=(e*1.5-this.m.tongue.emissiveIntensity)*(1-Math.exp(-dt*25));
 }
}
const _a=new V(),_b=new V(),_c=new V(),_d=new V();
// For every vertex of the still parts: step out along a few directions and count how often we land inside another part. More hits, more shade.
function bakeAO(root,limb,mats,extra){root.updateWorldMatrix(true,true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),M=new THREE.Matrix4(),N=new THREE.Matrix3(),p=new V(),n=new V(),q=new V(),t1=new V(),t2=new V(),E=extra.map(e=>({c:new V(e[0],e[1],e[2]),s:new V(e[3],e[3],e[3])})),L=[];
 root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,P=g.parameters||{};if(mats.includes(o.material))L.push(o);if(limb.has(o)||g.type!=='SphereGeometry'||P.radius<.25||P.thetaLength<3)return;M.multiplyMatrices(inv,o.matrixWorld);E.push({o,c:new V().setFromMatrixPosition(M),s:new V().setFromMatrixScale(M).multiplyScalar(P.radius)})});
 const D=[.07,.16,.3,.5],W=D.map(d=>1/(1+d*3));
 for(const o of L){const g=o.geometry,P=g.attributes.position,Nn=g.attributes.normal,a=new Float32Array(P.count);
  if(limb.has(o)){const cap=g.type==='CapsuleGeometry';for(let i=0;i<P.count;i++)a[i]=cap?.72+.28*Math.min(1,Math.max(0,P.getY(i)/.5)):.78+.22*Math.min(1,Math.max(0,Nn.getY(i)+.8))}
  else{M.multiplyMatrices(inv,o.matrixWorld);N.getNormalMatrix(M);for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(M);n.fromBufferAttribute(Nn,i).applyMatrix3(N).normalize();t1.set(Math.abs(n.y)<.9?0:1,Math.abs(n.y)<.9?1:0,0).cross(n).normalize();t2.crossVectors(n,t1);let oc=0,tt=0;
    for(let k=0;k<5;k++){q.copy(n);if(k){q.multiplyScalar(.6).addScaledVector(k<3?t1:t2,k%2?.8:-.8)}const dx=q.x,dy=q.y,dz=q.z;for(let j=0;j<4;j++){const d=D[j],x=p.x+dx*d,y=p.y+dy*d,z=p.z+dz*d;tt+=W[j];for(const e of E){if(e.o===o)continue;const ex=(x-e.c.x)/e.s.x,ey=(y-e.c.y)/e.s.y,ez=(z-e.c.z)/e.s.z;if(ex*ex+ey*ey+ez*ez<1){oc+=W[j];break}}}}
    a[i]=Math.pow(1-oc/tt,1.25)*(.84+.16*Math.min(1,Math.max(0,n.y+.9)))}}
  g.setAttribute('ao',new THREE.BufferAttribute(a,1))}}
function seg(o,a,b){o.position.copy(a);_d.copy(b).sub(a);const L=_d.length()||.001;o.quaternion.setFromUnitVectors(UP,_d.multiplyScalar(1/L));o.scale.set(1,L,1)}
