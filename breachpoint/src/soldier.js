// The operators: loads the sculpted bodies (gen/*.bin), paints them (uniform, vest, helmet or cap, camouflage trousers,
// glossy lenses) and moves them: feet that plant on the ground and roll from heel to toe, walking, running, strafing,
// crouching, stepping round when turning on the spot, leaning into a start and a stop, breathing, looking around,
// both hands on the weapon, reloading from the belt, flinching when hit, and going down in a heap.
import * as THREE from 'three';
import {U} from './world.js';
import {BONES,HANDS} from './srig.js';
import aegisBin from '../gen/aegis.bin';import vanguardBin from '../gen/vanguard.bin';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),fr=x=>x-Math.floor(x),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},TAU=Math.PI*2;
// read a sculpt made by tools/sculpt.mjs
export function loadSculpt(bytes){const dv=new DataView(bytes.buffer,bytes.byteOffset),n=dv.getUint32(0,true),ni=dv.getUint32(4,true),p=new Float32Array(n*3),nr=new Float32Array(n*3),ao=new Float32Array(n),mt=new Float32Array(n),si=new Uint16Array(n*4),sw=new Float32Array(n*4);let o=8;
 for(let i=0;i<n*3;i++,o+=2)p[i]=dv.getInt16(o,true)/8000;
 for(let i=0;i<n;i++,o+=13){for(let k=0;k<3;k++)nr[i*3+k]=dv.getInt8(o+k)/127;ao[i]=bytes[o+3]/255;mt[i]=bytes[o+4];for(let k=0;k<4;k++){si[i*4+k]=bytes[o+5+k];sw[i*4+k]=bytes[o+9+k]/255}}
 if(o&1)o++;const idx=new Uint16Array(ni);for(let i=0;i<ni;i++,o+=2)idx[i]=dv.getUint16(o,true);return{n,p,nr,ao,mt,si,sw,idx}}
// paint a sculpt with a look: pal[what it is made of] = colour
const FIX={11:[.78,.77,.74],12:[.035,.028,.024],14:[.16,.1,.06]};
export function paintSculpt(B,pal,skinned){const c=new Float32Array(B.n*3),sk=pal[10]||[.42,.27,.19],hair=pal[12]||FIX[12];for(let i=0;i<B.n;i++){const m=B.mt[i],q=m==13?[sk[0]*.86,sk[1]*.66,sk[2]*.66]:m==12?hair:m==10?sk:pal[m]||FIX[m]||pal[1],k=m==10||m==13?.04+.96*B.ao[i]:m>10?.7+.3*B.ao[i]:.35+.65*B.ao[i];c[i*3]=q[0]*k;c[i*3+1]=q[1]*k;c[i*3+2]=q[2]*k}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(B.p,3));g.setAttribute('normal',new THREE.BufferAttribute(B.nr,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('mt',new THREE.BufferAttribute(B.mt,1));
 if(skinned){g.setAttribute('skinIndex',new THREE.BufferAttribute(B.si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(B.sw,4))}g.setIndex(new THREE.BufferAttribute(B.idx,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),2.2);return g}
const base=[null,null],geos={};
// kind: 0 Vanguard (attackers), 1 Aegis (defenders)
function geo(kind,pal,key){const k=kind+key;if(geos[k])return geos[k];base[kind]=base[kind]||loadSculpt(kind?aegisBin:vanguardBin);return geos[k]=paintSculpt(base[kind],pal,true)}
// cloth: a camouflage pattern on the trousers, worn patches, fabric grain, folds, a shiny lens. Used for the operators and for your own hands.
let mat=null;
export function clothMaterial(){if(mat)return mat;mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,envMapIntensity:.5});mat.onBeforeCompile=s=>{s.uniforms.uNoise=U.uNoise;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float mt;varying float vMt;varying vec3 vRP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRP=position;vMt=mt;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uNoise;varying float vMt;varying vec3 vRP;')
  .replace('#include <color_fragment>',`#include <color_fragment>
 {float c1=texture2D(uNoise,vRP.xy*1.9+vRP.z*1.4).r,c2=texture2D(uNoise,vRP.zy*2.6+vRP.x*1.1+.37).g,fab=texture2D(uNoise,vRP.xy*36.+vRP.z*29.).b;
  if(vMt>6.5&&vMt<7.5)diffuseColor.rgb*=mix(.55,1.,smoothstep(.47,.5,c1))*mix(1.,1.5,smoothstep(.56,.59,c2));else if(vMt<1.5||(vMt>8.5&&vMt<9.5))diffuseColor.rgb*=mix(.8,1.08,smoothstep(.3,.7,c1));if(vMt<9.5)diffuseColor.rgb*=.86+.28*fab;else if(vMt<10.5)diffuseColor.rgb*=.95+.1*fab;}`)
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(vMt>7.5&&vMt<8.5)totalEmissiveRadiance+=diffuseColor.rgb*.35;')
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(vMt>4.5&&vMt<5.5)roughnessFactor=.14;else if(vMt>10.5&&vMt<11.5||vMt>13.5)roughnessFactor=.18;else if(vMt>9.5&&vMt<10.5||vMt>12.5&&vMt<13.5)roughnessFactor=.58;else if(vMt>3.5&&vMt<4.5)roughnessFactor=.62;else if(vMt>2.5&&vMt<3.5)roughnessFactor=.7;')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float h=texture2D(uNoise,vec2(vRP.x*1.7+vRP.z*1.3,vRP.y*1.9)).r*.7+texture2D(uNoise,vRP.xy*9.+vRP.z*7.).g*.3;float am=(vMt<1.5||(vMt>6.5&&vMt<9.5))?.012:vMt>9.5?0.:.006;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),A=cross(py,normal),B=cross(normal,px);float dt=dot(px,A);vec3 g=sign(dt)*(dFdx(h)*A+dFdy(h)*B)*am,nn=abs(dt)*normal-g;if(dot(nn,nn)>1e-14)normal=normalize(nn);}`)};
 mat.customProgramCacheKey=()=>'cloth';return mat}
function tag(name,color){const c=document.createElement('canvas');c.width=320;c.height=72;const g=c.getContext('2d');g.font='600 44px "Barlow Condensed",sans-serif';g.textBaseline='middle';const w=Math.min(290,g.measureText(name).width),x=160-(w+34)/2;g.shadowColor='#000';g.shadowBlur=10;g.fillStyle=color;g.beginPath();g.arc(x+10,37,10,0,7);g.fill();g.fillStyle=color;g.fillText(name,x+34,38,290);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false,opacity:.95}));s.scale.set(.98,.22,1);return s}
const v2=new THREE.Vector3(),v3=new THREE.Vector3(),v4=new THREE.Vector3(),v5=new THREE.Vector3(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),m1=new THREE.Matrix4(),e1=new THREE.Euler(),XA=new THREE.Vector3(1,0,0),YA=new THREE.Vector3(0,1,0),W=[0,0,0,0,0,0];
// Bend a two-part limb (arm or leg) so its end lands on T. Everything is in the space of the limb's parent bone. T is changed.
function ik(up,lo,l1,l2,r1,r2,T,pole){const t=T.sub(up.position);let d=t.length();const mx=l1+l2-.004;if(d>mx){t.multiplyScalar(mx/d);d=mx}if(d<.06){t.set(0,-.06,0);d=.06}const dir=v2.copy(t).divideScalar(d),A=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));
 const perp=v3.copy(pole);perp.addScaledVector(dir,-perp.dot(dir)).normalize();const th=perp.multiplyScalar(Math.sin(A)).addScaledVector(dir,Math.cos(A));up.quaternion.setFromUnitVectors(r1,th);
 lo.quaternion.setFromUnitVectors(r2,t.addScaledVector(th,-l1).normalize().applyQuaternion(q1.copy(up.quaternion).invert()))}
// Where the weapon sits in front of the chest: x, y, z, then tilt up, turn left, roll. For walking, aiming, sprinting.
const CY=1.27-BONES[2][3],CZ=-BONES[2][4],H0=BONES[0][3],A0=BONES[13][3];
const POSE={long:{ready:[.1,.1+CY,-.235+CZ,-.42,.34,.12],aim:[.07,.262+CY,-.245+CZ,0,0,0],sprint:[.03,.1+CY,-.2+CZ,.75,.95,0]},short:{ready:[.05,.15+CY,-.36+CZ,-.5,.1,0],aim:[.03,.3+CY,-.44+CZ,0,0,0],sprint:[.2,-.04+CY,-.08+CZ,-1.2,0,0]}};
// turning a hand from how it lies at rest to how it should lie on the weapon. f: from wrist to knuckles, n: out of the palm (weapon space: -z forward, +y up)
const basis=(f,n)=>{const F=new THREE.Vector3(...f).normalize(),N=new THREE.Vector3(...n);N.addScaledVector(F,-N.dot(F)).normalize();return new THREE.Matrix4().makeBasis(F,N,new THREE.Vector3().crossVectors(F,N))};
const grip=(S,f,n)=>{const q=new THREE.Quaternion().setFromRotationMatrix(basis(f,n).multiply(basis(HANDS[S].f,HANDS[S].n).transpose())),o=new THREE.Vector3(...HANDS[S].f).multiplyScalar(.082).addScaledVector(new THREE.Vector3(...HANDS[S].n),.03).applyQuaternion(q);return{q,o}};
const GR={R:grip('R',[0,.42,-1],[-1,.05,0]),L:grip('L',[1,.18,-.5],[.25,1,.1]),Ls:grip('L',[.55,.3,-1],[1,-.1,.3])};
export class Soldier{
 constructor(scene,kind,pal,key,name,tagColor,glow){this.scene=scene;const r=this.root=new THREE.Group();r.rotation.order='YXZ';const B=this.b={};const list=BONES.map(([n,p,x,y,z])=>{const b=new THREE.Bone();b.name=n;const q=p<0?[0,0,0]:BONES[p].slice(2);b.position.set(x-q[0],y-q[1],z-q[2]);B[n]=b;return b});BONES.forEach(([,p],i)=>{if(p>=0)list[p].add(list[i])});
  const m=this.mesh=new THREE.SkinnedMesh(geo(kind,pal,key),clothMaterial());m.add(list[0]);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;r.add(m);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(list));
  const limb=(s,o,up,lo,ft)=>({s,o,up,lo,ft,l1:lo.position.length(),l2:ft.position.length(),r1:lo.position.clone().normalize(),r2:ft.position.clone().normalize(),was:false});
  this.legs=[limb(-1,0,B.legL,B.shinL,B.footL),limb(1,.5,B.legR,B.shinR,B.footR)];this.aL=limb(-1,0,B.armL,B.foreL,B.handL);this.aR=limb(1,0,B.armR,B.foreR,B.handR);this.arms=[this.aL,this.aR];this.magP=new THREE.Vector3();
  this.wg=new THREE.Group();this.wg.rotation.order='YXZ';B.chest.add(this.wg);this.held=null;this.fore=new THREE.Vector3();this.short=false;
  this.tag=tag(name,tagColor);this.tag.position.y=1.99;r.add(this.tag);
  this.sh=new THREE.Mesh(new THREE.CircleGeometry(.55,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:glow,color:'#000',transparent:true,opacity:.42,depthWrite:false}));this.sh.renderOrder=2;
  Object.assign(this,{x:null,z:null,yaw:0,pt:0,vf:0,vs:0,ph:0,cr:0,sl:0,am:0,sr:0,tw:0,t:0,seed:Math.random()*6.28,fy:0,ts:0,af:0,as:0,yr:0});scene.add(r,this.sh)}
 // put a weapon in the hands. It lies along +x; userData.grip is where the right hand goes, userData.fore the left.
 hold(w,short){if(w===this.held)return;this.held=w;this.short=!!short;this.wg.clear();if(!w)return;const g=w.userData.grip,f=w.userData.fore;w.rotation.set(0,Math.PI/2,0);w.position.set(-g.z,-g.y,g.x);if(f)this.fore.set(f.z-g.z,f.y-g.y,g.x-f.x);else this.fore.set(-.035,-.015,.0);this.magP.set(-.01,short?-.085:-.1,short?.01:-.1);this.wg.add(w)}
 // q: { x, z, h (height off the floor), yaw, pitch, crouch, slide, sprint, aim, kick (0..1), reload (0..1), sw (a knife swing or a throw, 0..1), fl (flinch 0..1), fs (which side it came from),
 //      dead: {t, back, tw, dx, dz, push, spin, hz, arm, el}, hidden, tag }
 // Returns true when a foot lands.
 update(dt,q,cam){const r=this.root,b=this.b;dt=Math.min(dt,.05);this.t+=dt;if(this.x===null||Math.hypot(q.x-this.x,q.z-this.z)>3){this.x=q.x;this.z=q.z;this.yaw=this.fy=q.yaw;this.vf=this.vs=this.af=this.as=this.yr=0}
  const idt=1/Math.max(dt,.004),vx=(q.x-this.x)*idt,vz=(q.z-this.z)*idt,yw=wrap(q.yaw-this.yaw)*Math.min(1,dt*12);this.x=q.x;this.z=q.z;this.yaw+=yw;this.pt+=((q.pitch||0)-this.pt)*Math.min(1,dt*12);
  const cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),ka=Math.min(1,dt*10),f0=this.vf,s0=this.vs;this.vf+=(clamp(-vx*sy-vz*cy,-7.5,7.5)-this.vf)*ka;this.vs+=(clamp(vx*cy-vz*sy,-7.5,7.5)-this.vs)*ka;const sp=Math.hypot(this.vf,this.vs);
  // how hard the body is speeding up, slowing down and turning: it leans into all three
  const kb=Math.min(1,dt*5);this.af+=(clamp((this.vf-f0)*idt,-12,12)-this.af)*kb;this.as+=(clamp((this.vs-s0)*idt,-12,12)-this.as)*kb;this.yr+=(clamp(yw*idt,-5,5)-this.yr)*kb;
  r.visible=this.sh.visible=!q.hidden;const D=q.dead,T=D?D.t:0,buck=D?ss(0,.26,T):0,dd=D?ss(.1,.72,T):0,rest=D?ss(.55,1.15,T):0,air=clamp((q.h||0)/.3,0,1),live=D?0:1;
  this.cr+=((q.crouch&&!D?1:0)-this.cr)*Math.min(1,dt*9);this.sl+=((q.slide&&!D?1:0)-this.sl)*Math.min(1,dt*12);this.am+=((q.aim?1:0)-this.am)*Math.min(1,dt*11);this.sr+=((q.sprint&&!q.aim?1:0)-this.sr)*Math.min(1,dt*8);
  const cr=this.cr,sl=this.sl,mv=clamp(sp/1.5,0,1)*(1-dd),run=clamp((sp-3)/2.2,0,1),fl=(q.fl||0)*live,fs=q.fs||1,br=Math.sin(this.t*1.9+this.seed),idle=(1-mv)*live*(1-cr*.6),sway=Math.sin(this.t*.62+this.seed*2);
  // going down: thrown a little (a long way by a blast), knees give way, over it goes, and it ends up lying a bit on one side
  const push=D?D.push*(1-Math.exp(-4.5*T)):0,hop=D&&D.push>1?Math.sin(Math.PI*clamp(T/.55,0,1))*.4:0;
  r.position.set(this.x+(D?D.dx*push:0),(q.h||0)+dd*.13+hop,this.z+(D?D.dz*push:0));r.rotation.set((D&&D.back?1:-1)*1.5*dd,this.yaw+(D?D.tw*dd:0),0);this.sh.position.set(r.position.x,.014,r.position.z);this.sh.scale.setScalar(1+dd*.8);
  // steps: each foot stands still on the floor while the body passes over it, then swings forward
  const mx=sp>.15?this.vs/sp:0,mz=sp>.15?-this.vf/sp:-1,S=lerp(1.25,2.35,run)*(1-.25*cr)*(1-.42*Math.abs(mx)),duty=lerp(.6,.4,run),lift=lerp(.06,.2,run);if(sp>.15)this.ph+=sp*dt/S;const f=this.ph,ms=f-duty/2,cs=Math.sin(TAU*ms)*mv;   // sideways: shorter, quicker steps
  let tw=Math.atan2(mx,-mz);if(tw>1.75)tw-=Math.PI;else if(tw<-1.75)tw+=Math.PI;this.tw+=(clamp(tw,-.75,.75)*mv*.85-this.tw)*Math.min(1,dt*8);   // hips turn toward where the legs are going
  // standing and turning: the feet stay where they are until the body has turned far enough, then they step round one after the other
  if(sp>.3||D||sl>.3){this.fy=this.yaw;this.ts=0}else{if(this.ts<=0&&Math.abs(wrap(this.fy-this.yaw))>.55)this.ts=1e-4;if(this.ts>0&&(this.ts+=dt/.34)>=1){this.ts=0;this.fy=this.yaw}}const off=wrap(this.fy-this.yaw);
  const hp=b.hips,drop=D?(D.back?.36*buck*(1-rest*.6):.24*buck*(1-dd)):0;
  hp.position.set(.02*Math.cos(TAU*ms)*mv+sway*.014*idle,H0-(.012+.03*mv+.3*cr*(1-sl)+.52*sl+drop+fl*.03)+.02*Math.cos(2*TAU*ms)*mv,sl*.1);
  hp.rotation.set(sl*.6-.1*cr-.06*run,-this.tw+(D?D.spin*dd:0),-.03*Math.cos(TAU*ms)*mv+sway*.02*idle+this.yr*.035*run*live);hp.updateMatrix();m1.copy(hp.matrix).invert();
  let landed=false;for(const L of this.legs){const ph=fr(f+L.o),st=ph<duty;let o,y=0,pt=0,fo=0;if(st){o=S*duty*(.5-ph/duty);pt=.3*Math.max(0,1-ph/(duty*.16))*(1-run)}                 // the heel lands first, then the foot goes flat
   else{const u=(ph-duty)/(1-duty),e=u*u*(3-2*u);o=S*duty*(e-.5);y=lift*Math.sin(Math.PI*u);pt=lerp(-.5*Math.sin(TAU*u)+.3*u*u*u,-.5*Math.sin(Math.PI*u),run)}                           // toes push off; in a run the foot kicks up behind
   if(st&&!L.was&&mv>.4)landed=true;L.was=st;let tx=L.s*(.105+.035*cr+.02*(1-mv))+mx*o*mv,ty=A0+y*mv+air*.14,tz=mz*o*mv+cr*(1-sl)*(L.s<0?-.17:.15)*(1-mv*.6);tx=L.s<0?Math.min(tx,-.04):Math.max(tx,.04);   // feet never cross
   if(sl>.01){tx=lerp(tx,L.s*.11,sl);ty=lerp(ty,L.s<0?.1:.14,sl);tz=lerp(tz,L.s<0?-.62:-.28,sl)}
   if(D){tx+=L.s*.07*dd;tz+=L.s*.13*dd*(D.back?-1:1)}
   if(off){const u=this.ts>0?clamp(this.ts*2-(L.o?1:0),0,1):0,c=Math.cos(fo=off*(1-u*u*(3-2*u))),s=Math.sin(fo),x=tx;ty+=.07*Math.sin(Math.PI*u);tx=x*c+tz*s;tz=tz*c-x*s}
   ik(L.up,L.lo,L.l1,L.l2,L.r1,L.r2,v4.set(tx,ty,tz).applyMatrix4(m1),v5.set(L.s*.12,0,-1));
   L.ft.quaternion.copy(q1.copy(hp.quaternion).multiply(L.up.quaternion).multiply(L.lo.quaternion).invert()).multiply(q2.setFromAxisAngle(YA,fo)).multiply(q2.setFromAxisAngle(XA,pt*mv+sl*.5+dd*.6))}
  // back, chest and head: lean into a run, a start and a stop, bend for a crouch, follow the aim up and down, breathe, look around, jerk when hit
  const pt=this.pt,kick=q.kick||0,sw=(q.sw||0)*live,lean=-(.03+.13*run*(1-this.am))-.22*cr*(1-sl)-sl*.35,al=clamp(this.af*.011,-.11,.11)*live,sd=clamp(this.as*.011,-.1,.1)*live,rl=q.reload&&live?clamp(q.reload,0,1):0,rk=rl?Math.sin(Math.PI*rl):0,curl=D?(D.back?-.22*buck*(1-dd)+.08*rest:-.5*buck*(1-rest*.75)):0;
  b.spine.rotation.set(lean+pt*.3-al+curl,this.tw*.5,sway*.01*idle-sd);b.chest.rotation.set(pt*.35+kick*.05+br*.012*live+fl*.2+curl*.5,this.tw*.5-cs*.07*(1-this.am*.6)+sw*.55,fl*fs*.12);b.neck.rotation.x=pt*.15-lean*.4-rk*.12;
  b.head.rotation.set(pt*.2-lean*.4+fl*.14-rk*.16+buck*.25+this.am*.06*live,(1-this.am)*live*(1-rk)*(Math.sin(this.t*.5+this.seed*3)*.26*(1-run*.6)+this.yr*.05),D?D.hz*dd*1.2:-this.am*.1*live*(this.short?0:1));
  if(this.held&&!D){const Pz=POSE[this.short?'short':'long'],a=this.am,s=this.sr*(1-a),cw=hp.rotation.x+b.spine.rotation.x+b.chest.rotation.x,wb=Math.cos(2*TAU*ms)*mv*(1-a*.7);for(let i=0;i<6;i++)W[i]=lerp(lerp(Pz.ready[i],Pz.aim[i],a),Pz.sprint[i],s);
   const g=this.wg;g.visible=true;g.position.set(W[0]+cs*.012*s-sw*.08,W[1]-rk*.06+wb*.008+br*.002,W[2]+kick*.035-sw*.2);g.rotation.set(W[3]+(pt-cw)*(1-s)-rk*.35+kick*.04,W[4]+cs*.08*s,W[5]+rk*.55+cs*.035*(1-a));g.updateMatrix();
   const GL=this.short?GR.Ls:GR.L;ik(this.aR.up,this.aR.lo,this.aR.l1,this.aR.l2,this.aR.r1,this.aR.r2,v4.copy(GR.R.o).negate().applyMatrix4(g.matrix),v5.set(.7,-1,.3));
   b.handR.quaternion.copy(this.aR.up.quaternion).multiply(this.aR.lo.quaternion).invert().multiply(g.quaternion).multiply(GR.R.q);
   // reloading: the left hand lets go, takes the old magazine out, goes down to the belt for a new one and comes back up
   const k1=rl?ss(.06,.2,rl)-ss(.78,.94,rl):0,k2=rl?ss(.24,.4,rl)-ss(.5,.68,rl):0;v4.copy(this.fore).sub(GL.o);if(k1>0)v4.lerp(this.magP,k1);v4.applyMatrix4(g.matrix);if(k2>0)v4.lerp(v2.set(-.17,-.3+CY,-.1+CZ),k2);
   ik(this.aL.up,this.aL.lo,this.aL.l1,this.aL.l2,this.aL.r1,this.aL.r2,v4,v5.set(-.7,-1,.25));b.handL.quaternion.copy(this.aL.up.quaternion).multiply(this.aL.lo.quaternion).invert().multiply(g.quaternion).multiply(GL.q)}
  else{this.wg.visible=false;const kk=Math.min(1,dt*(D?5:7));this.arms.forEach((A,i)=>{A.up.quaternion.slerp(q1.setFromEuler(e1.set(D?D.arm[i*2]:.3,0,A.s*(D?D.arm[i*2+1]:-.35))),kk);A.lo.quaternion.slerp(q1.setFromEuler(e1.set(D?D.el[i]:-.5,0,0)),kk);A.ft.quaternion.slerp(q1.identity(),kk)})}   // no weapon: the arms hang loose, or lie where they fell
  if(cam){const d=Math.hypot(cam.position.x-this.x,cam.position.z-this.z),ts=clamp(d/4.5,.8,3);this.tag.scale.set(.98*ts,.22*ts,1);this.tag.position.y=1.97+ts*.03;this.tag.visible=!!q.tag&&!D&&d>.8}
  return landed}
 dispose(){this.scene.remove(this.root,this.sh);this.tag.material.map.dispose();this.tag.material.dispose();this.sh.material.dispose()}}
