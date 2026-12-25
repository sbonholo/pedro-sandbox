// The soldier: loads the sculpted body (gen/soldier.bin), paints it (camouflage uniform, dark gear, glossy goggles)
// and moves it: feet that plant on the floor, walking, running, strafing, crouching, sliding, jumping,
// both hands on the weapon, aiming up and down, and falling when hit.
import * as THREE from 'three';
import {lit} from './level.js';
import {BONES} from './srig.js';
import fine from '../gen/soldier.bin';import light from '../gen/soldier-lo.bin';
const bytes=matchMedia('(pointer:coarse)').matches?light:fine; // phones and tablets get the lighter body
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),fr=x=>x-Math.floor(x),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},TAU=Math.PI*2;
// colours per team, by what the part is made of: 1 uniform, 2 gear, 3 helmet, 4 gloves and boots, 5 lens, 6 face mask
export const TEAMS=[{n:'Blue',css:'#58a6e6',c:{1:[.085,.115,.17],2:[.035,.038,.046],3:[.065,.085,.12],4:[.02,.02,.024],5:[.02,.08,.14],6:[.032,.035,.042]}},
 {n:'Red',css:'#e2503a',c:{1:[.23,.16,.085],2:[.065,.05,.034],3:[.18,.125,.07],4:[.03,.025,.02],5:[.16,.03,.02],6:[.09,.065,.045]}}];
let base=null,mat=null;const geos=[];
function load(){if(base)return base;const dv=new DataView(bytes.buffer,bytes.byteOffset),n=dv.getUint32(0,true),ni=dv.getUint32(4,true),p=new Float32Array(n*3),nr=new Float32Array(n*3),ao=new Float32Array(n),mt=new Float32Array(n),si=new Uint16Array(n*4),sw=new Float32Array(n*4);let o=8;
 for(let i=0;i<n*3;i++,o+=2)p[i]=dv.getInt16(o,true)/8000;const extra=bytes.length-n;
 for(let i=0;i<n;i++,o+=7){for(let k=0;k<3;k++)nr[i*3+k]=dv.getInt8(o+k)/127;ao[i]=bytes[o+3]/255;mt[i]=bytes[o+4];const w=bytes[o+6]/255;si[i*4]=bytes[o+5];si[i*4+1]=bytes[extra+i];sw[i*4]=w;sw[i*4+1]=1-w}
 if(o&1)o++;const idx=new Uint16Array(ni);for(let i=0;i<ni;i++,o+=2)idx[i]=dv.getUint16(o,true);return base={n,p,nr,ao,mt,si,sw,idx}}
function geo(team){if(geos[team])return geos[team];const B=load(),c=new Float32Array(B.n*3),pal=TEAMS[team].c;for(let i=0;i<B.n;i++){const q=pal[B.mt[i]]||pal[1],k=.35+.65*B.ao[i];c[i*3]=q[0]*k;c[i*3+1]=q[1]*k;c[i*3+2]=q[2]*k}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(B.p,3));g.setAttribute('normal',new THREE.BufferAttribute(B.nr,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('mt',new THREE.BufferAttribute(B.mt,1));g.setAttribute('skinIndex',new THREE.BufferAttribute(B.si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(B.sw,4));g.setIndex(new THREE.BufferAttribute(B.idx,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),2.2);return geos[team]=g}
// cloth: a camouflage pattern on the uniform, fabric grain, folds, and a shiny lens
function material(){if(mat)return mat;mat=lit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92}),{grime:0,ao:0});const b0=mat.onBeforeCompile;mat.onBeforeCompile=s=>{b0(s);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float mt;varying float vMt;varying vec3 vRP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRP=position;vMt=mt;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vMt;varying vec3 vRP;')
  .replace('#include <color_fragment>',`#include <color_fragment>
 {float c1=texture2D(uNoise,vRP.xy*1.9+vRP.z*1.4).r,c2=texture2D(uNoise,vRP.zy*2.6+vRP.x*1.1+.37).g,fab=texture2D(uNoise,vRP.xy*36.+vRP.z*29.).b;
  if(vMt>.5&&vMt<1.5)diffuseColor.rgb*=mix(.5,1.,smoothstep(.47,.5,c1))*mix(1.,1.6,smoothstep(.56,.59,c2));diffuseColor.rgb*=.82+.36*fab;}`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(vMt>4.5&&vMt<5.5)roughnessFactor=.1;else if(vMt>2.5&&vMt<4.5)roughnessFactor=.62;')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float h=texture2D(uNoise,vec2(vRP.x*1.3+vRP.z*.9,vRP.y*2.4)).r*.7+texture2D(uNoise,vRP.xy*9.+vRP.z*7.).g*.3;float am=vMt<1.5?.03:.008;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),A=cross(py,normal),B=cross(normal,px);float dt=dot(px,A);vec3 g=sign(dt)*(dFdx(h)*A+dFdy(h)*B)*am;normal=normalize(abs(dt)*normal-g);}`)};
 mat.customProgramCacheKey=()=>'soldier';return mat}
function tag(name,color){const c=document.createElement('canvas');c.width=320;c.height=72;const g=c.getContext('2d');g.font='700 46px "Barlow Condensed",sans-serif';g.textBaseline='middle';const w=Math.min(290,g.measureText(name).width),x=160-(w+34)/2;g.shadowColor='#000';g.shadowBlur=10;g.fillStyle=color;g.beginPath();g.arc(x+10,37,10,0,7);g.fill();g.fillStyle=color;g.fillText(name,x+34,38,290);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false,opacity:.95}));s.scale.set(.98,.22,1);return s}
const v2=new THREE.Vector3(),v3=new THREE.Vector3(),v4=new THREE.Vector3(),v5=new THREE.Vector3(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),m1=new THREE.Matrix4(),e1=new THREE.Euler(),XA=new THREE.Vector3(1,0,0),W=[0,0,0,0,0,0];
// Bend a two-part limb (arm or leg) so its end lands on T. Everything is in the space of the limb's parent bone. T is changed.
function ik(up,lo,l1,l2,r1,r2,T,pole){const t=T.sub(up.position);let d=t.length();const mx=l1+l2-.004;if(d>mx){t.multiplyScalar(mx/d);d=mx}if(d<.06){t.set(0,-.06,0);d=.06}const dir=v2.copy(t).divideScalar(d),A=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));
 const perp=v3.copy(pole);perp.addScaledVector(dir,-perp.dot(dir)).normalize();const th=perp.multiplyScalar(Math.sin(A)).addScaledVector(dir,Math.cos(A));up.quaternion.setFromUnitVectors(r1,th);
 lo.quaternion.setFromUnitVectors(r2,t.addScaledVector(th,-l1).normalize().applyQuaternion(q1.copy(up.quaternion).invert()))}
// Where the weapon sits in front of the chest: x, y, z, then tilt up, turn left, roll. For walking, aiming, sprinting.
const POSE={long:{ready:[.085,.13,-.2,-.14,.14,0],aim:[.062,.262,-.225,0,0,0],sprint:[0,.12,-.17,.8,.9,0]},short:{ready:[.05,.17,-.34,-.2,.1,0],aim:[.03,.3,-.42,0,0,0],sprint:[.19,-.02,-.05,-1.2,0,0]}};
export class Soldier{
 constructor(scene,team,name,glow){this.scene=scene;const r=this.root=new THREE.Group();r.rotation.order='YXZ';const B=this.b={};const list=BONES.map(([n,p,x,y,z])=>{const b=new THREE.Bone();b.name=n;const q=p<0?[0,0,0]:BONES[p].slice(2);b.position.set(x-q[0],y-q[1],z-q[2]);B[n]=b;return b});BONES.forEach(([,p],i)=>{if(p>=0)list[p].add(list[i])});
  const m=this.mesh=new THREE.SkinnedMesh(geo(team),material());m.add(list[0]);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;r.add(m);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(list));
  const limb=(s,o,up,lo,ft)=>({s,o,up,lo,ft,l1:lo.position.length(),l2:ft.position.length(),r1:lo.position.clone().normalize(),r2:ft.position.clone().normalize(),was:false});
  this.legs=[limb(-1,0,B.legL,B.shinL,B.footL),limb(1,.5,B.legR,B.shinR,B.footR)];this.aL=limb(-1,0,B.armL,B.foreL,B.handL);this.aR=limb(1,0,B.armR,B.foreR,B.handR);
  this.wg=new THREE.Group();this.wg.rotation.order='YXZ';B.chest.add(this.wg);this.held=null;this.fore=new THREE.Vector3();this.short=false;
  this.tag=tag(name,TEAMS[team].css);this.tag.position.y=1.99;r.add(this.tag);
  this.sh=new THREE.Mesh(new THREE.CircleGeometry(.55,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:glow,color:'#000',transparent:true,opacity:.62,depthWrite:false}));this.sh.renderOrder=2;
  Object.assign(this,{x:null,z:null,yaw:0,pt:0,vf:0,vs:0,ph:0,cr:0,sl:0,am:0,sr:0,tw:0});scene.add(r,this.sh)}
 // put a weapon in the hands. It lies along +x; userData.grip is where the right hand goes, userData.fore the left.
 hold(w,short){if(w===this.held)return;this.held=w;this.short=!!short;this.wg.clear();if(!w)return;const g=w.userData.grip,f=w.userData.fore;w.rotation.set(0,Math.PI/2,0);w.position.set(-g.z,-g.y,g.x);if(f)this.fore.set(f.z-g.z,f.y-g.y,g.x-f.x);else this.fore.set(-.035,-.015,.0);this.wg.add(w)}
 // q: { x, z, h (height off the floor), yaw, pitch, crouch, slide, sprint, aim, kick (0..1), reload (0..1), dead: {t, back, tw}, hidden, tag }
 // Returns true when a foot lands.
 update(dt,q,cam){const r=this.root,b=this.b;dt=Math.min(dt,.05);if(this.x===null||Math.hypot(q.x-this.x,q.z-this.z)>3){this.x=q.x;this.z=q.z;this.yaw=q.yaw;this.vf=this.vs=0}
  const idt=1/Math.max(dt,.004),vx=(q.x-this.x)*idt,vz=(q.z-this.z)*idt;this.x=q.x;this.z=q.z;this.yaw+=wrap(q.yaw-this.yaw)*Math.min(1,dt*12);this.pt+=((q.pitch||0)-this.pt)*Math.min(1,dt*12);
  const cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),ka=Math.min(1,dt*10);this.vf+=(clamp(-vx*sy-vz*cy,-7,7)-this.vf)*ka;this.vs+=(clamp(vx*cy-vz*sy,-7,7)-this.vs)*ka;const sp=Math.hypot(this.vf,this.vs);
  r.visible=this.sh.visible=!q.hidden;const D=q.dead,dd=D?ss(.1,.75,D.t):0,d1=D?ss(0,.3,D.t):0,air=clamp((q.h||0)/.3,0,1);
  this.cr+=((q.crouch&&!D?1:0)-this.cr)*Math.min(1,dt*9);this.sl+=((q.slide&&!D?1:0)-this.sl)*Math.min(1,dt*12);this.am+=((q.aim?1:0)-this.am)*Math.min(1,dt*11);this.sr+=((q.sprint&&!q.aim?1:0)-this.sr)*Math.min(1,dt*8);
  const cr=this.cr,sl=this.sl,mv=clamp(sp/1.5,0,1)*(1-dd),run=clamp((sp-3)/2.2,0,1);
  r.position.set(this.x,(q.h||0)+dd*.13,this.z);r.rotation.set((D&&D.back?1:-1)*1.48*dd,this.yaw+(D?D.tw*dd:0),0);this.sh.position.set(this.x,.014,this.z);this.sh.scale.setScalar(1+dd*.8);
  // steps: each foot stands still on the floor while the body passes over it, then swings forward
  const S=lerp(1.25,2.35,run)*(1-.25*cr),duty=lerp(.6,.4,run),lift=lerp(.06,.2,run);if(sp>.15)this.ph+=sp*dt/S;const f=this.ph,ms=f-duty/2,mx=sp>.15?this.vs/sp:0,mz=sp>.15?-this.vf/sp:-1;
  let tw=Math.atan2(mx,-mz);if(tw>1.75)tw-=Math.PI;else if(tw<-1.75)tw+=Math.PI;this.tw+=(clamp(tw,-.75,.75)*mv*.85-this.tw)*Math.min(1,dt*8);   // hips turn toward where the legs are going
  const hp=b.hips;hp.position.set(.02*Math.cos(TAU*ms)*mv,.98-(.02+.035*mv+.3*cr*(1-sl)+.52*sl+d1*.2*(1-dd))+.022*Math.cos(2*TAU*ms)*mv,sl*.1);hp.rotation.set(sl*.6-.1*cr-.06*run,-this.tw,-.03*Math.cos(TAU*ms)*mv);hp.updateMatrix();m1.copy(hp.matrix).invert();
  let landed=false;for(const L of this.legs){const ph=fr(f+L.o),st=ph<duty;let o,y=0,pt=0;if(st)o=S*duty*(.5-ph/duty);else{const u=(ph-duty)/(1-duty),e=u*u*(3-2*u);o=S*duty*(e-.5);y=lift*Math.sin(Math.PI*u);pt=-.5*Math.sin(Math.PI*u)*run}
   if(st&&!L.was&&mv>.4)landed=true;L.was=st;let tx=L.s*(.1+.03*cr)+mx*o*mv,ty=.085+y*mv+air*.14,tz=mz*o*mv+cr*(1-sl)*(L.s<0?-.17:.15)*(1-mv*.6);
   if(sl>.01){tx=lerp(tx,L.s*.11,sl);ty=lerp(ty,L.s<0?.1:.14,sl);tz=lerp(tz,L.s<0?-.62:-.28,sl)}
   ik(L.up,L.lo,L.l1,L.l2,L.r1,L.r2,v4.set(tx,ty,tz).applyMatrix4(m1),v5.set(L.s*.12,0,-1));
   L.ft.quaternion.copy(q1.copy(hp.quaternion).multiply(L.up.quaternion).multiply(L.lo.quaternion).invert()).multiply(q2.setFromAxisAngle(XA,pt+sl*.5+dd*.6))}
  // back, chest and head: lean into a run, bend for a crouch, follow the aim up and down
  const pt=this.pt,kick=q.kick||0,lean=-(.03+.13*run*(1-this.am))-.22*cr*(1-sl)-sl*.35;b.spine.rotation.set(lean+pt*.3,this.tw*.5,0);b.chest.rotation.set(pt*.35+kick*.03,this.tw*.5,0);b.neck.rotation.x=pt*.15-lean*.4;b.head.rotation.set(pt*.2-lean*.4,0,dd*.4);
  if(this.held&&!D){const Pz=POSE[this.short?'short':'long'],a=this.am,s=this.sr*(1-a),cw=hp.rotation.x+b.spine.rotation.x+b.chest.rotation.x,rl=q.reload?Math.sin(Math.PI*clamp(q.reload,0,1)):0;for(let i=0;i<6;i++)W[i]=lerp(lerp(Pz.ready[i],Pz.aim[i],a),Pz.sprint[i],s);
   const g=this.wg;g.visible=true;g.position.set(W[0],W[1]-rl*.05,W[2]+kick*.03);g.rotation.set(W[3]+(pt-cw)*(1-s)-rl*.3,W[4],W[5]+rl*.5);g.updateMatrix();
   ik(this.aR.up,this.aR.lo,this.aR.l1,this.aR.l2,this.aR.r1,this.aR.r2,v4.set(.015,-.035,.075).applyMatrix4(g.matrix),v5.set(.6,-1,.35));
   ik(this.aL.up,this.aL.lo,this.aL.l1,this.aL.l2,this.aL.r1,this.aL.r2,v4.copy(this.fore).add(v2.set(-.02,-.045-rl*.1,.05+rl*.09)).applyMatrix4(g.matrix),v5.set(-.7,-1,.25))}
  else{this.wg.visible=false;const kk=Math.min(1,dt*7);for(const A of[this.aL,this.aR]){A.up.quaternion.slerp(q1.setFromEuler(e1.set(.3,0,A.s*(D?.5:-.35))),kk);A.lo.quaternion.slerp(q1.setFromEuler(e1.set(-.5,0,0)),kk)}}   // no weapon: arms hang loose
  if(cam){const d=Math.hypot(cam.position.x-this.x,cam.position.z-this.z),ts=clamp(d/4.5,.8,3);this.tag.scale.set(.98*ts,.22*ts,1);this.tag.position.y=1.97+ts*.03;this.tag.visible=!!q.tag&&!D&&d>.8}
  return landed}
 dispose(){this.scene.remove(this.root,this.sh);this.tag.material.map.dispose();this.tag.material.dispose();this.sh.material.dispose()}}
