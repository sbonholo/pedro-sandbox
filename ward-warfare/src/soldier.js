// The people: real human bodies, faces, hair and clothes (gen/people.bin, made by bake-people.py from MakeHuman, CC0),
// and how they move: feet that plant on the floor and roll from heel to toe, walking, running, strafing, crouching, sliding,
// stepping round when they turn on the spot, leaning into a start, a stop and a turn, breathing, looking around,
// both hands round the weapon, reloading from the belt, flinching when hit, and going down in a heap when it is over.
import * as THREE from 'three';
import {gunzipSync} from 'three/examples/jsm/libs/fflate.module.js';
import {lit} from './level.js';
import {BONES} from './srig.js';
import {WALK,RUN} from './gait.js';
import packed from '../gen/people.bin';import cloth from '../gen/cloth.webp';import clothN from '../gen/cloth-n.webp';
import s0 from '../gen/skin-m1.webp';import s1 from '../gen/skin-m2.webp';import s2 from '../gen/skin-m3.webp';import s3 from '../gen/skin-m4.webp';import s4 from '../gen/skin-m5.webp';import s5 from '../gen/skin-f1.webp';import s6 from '../gen/skin-f2.webp';import s7 from '../gen/skin-f3.webp';
import h0 from '../gen/hair-m1.webp';import h1 from '../gen/hair-m2.webp';import h2 from '../gen/hair-m3.webp';import h3 from '../gen/hair-m4.webp';import h4 from '../gen/hair-m5.webp';import h5 from '../gen/hair-f1.webp';import h6 from '../gen/hair-f2.webp';import h7 from '../gen/hair-f3.webp';
const SKIN=[s0,s1,s2,s3,s4,s5,s6,s7],HAIR=[h0,h1,h2,h3,h4,h5,h6,h7];
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),fr=x=>x-Math.floor(x),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},TAU=Math.PI*2;
// The two looks. Each number is a colour that the picture is multiplied by: 4 shirt, 5 trousers, 6 boots, 7 vest, belt and pads, 8 patch and bands
// (they glow a little, so you can tell the sides apart in the dark), 9 pack, 10 cap or helmet, 11 hood.
// Look 0 is you and your side: rust shirt, sand hood, orange bands. Look 1 is the other side: dark, with red bands.
export const TEAMS=[{n:'Blue',css:'#58a6e6',c:{4:[.62,.25,.085],5:[.46,.40,.30],6:[1,.92,.8],7:[1.05,.94,.72],8:[1,.40,.05],9:[.95,.9,.62],10:[.62,.5,.32],11:[.42,.33,.22]}},
 {n:'Red',css:'#e2503a',c:{4:[.05,.055,.068],5:[.13,.135,.155],6:[.5,.5,.52],7:[.34,.34,.37],8:[.95,.05,.04],9:[.34,.32,.35],10:[.09,.094,.108],11:[.036,.039,.048]}}];
let PEOPLE=null;const geos={},mats={};
function unpack(){const b=gunzipSync(packed),dv=new DataView(b.buffer,b.byteOffset,b.byteLength),nj=dv.getUint32(0,true),k=dv.getUint32(4,true),meta=JSON.parse(new TextDecoder().decode(b.subarray(8,8+nj)));let o=8+nj;
 return meta.map(m=>{const len=dv.getUint32(o,true);let q=o+4;o=q+len;const n=dv.getUint32(q,true),G=[1,2,3].map(i=>dv.getUint32(q+i*4,true)),ni=G[0]+G[1]+G[2];q+=20;const cut=(T,c)=>{const l=c*T.BYTES_PER_ELEMENT,a=new T(b.slice(q,q+l).buffer);q+=l;return a};
  const p=cut(Int16Array,n*3),u=cut(Uint16Array,n*2),idx=cut(Uint16Array,ni),nr=cut(Int8Array,n*3),c=cut(Uint8Array,n*3),kd=cut(Uint8Array,n),si=cut(Uint8Array,n*4),sw=cut(Uint8Array,n*4),P=new Float32Array(n*3);for(let i=0;i<n*3;i++)P[i]=p[i]/8000;return{...m,n,G,P,u,idx,nr,c,kd,si,sw}})}
// get the pictures ready (called once, while the game loads)
export async function loadPeople(aniso=4,phone=false){PEOPLE=unpack();const ld=new THREE.TextureLoader(),get=async(u,srgb)=>{const t=await ld.loadAsync(u);if(phone){const w=t.image.width,k=w>1500?.5:w>800?.75:.5,c=document.createElement('canvas');c.width=w*k;c.height=t.image.height*k;c.getContext('2d').drawImage(t.image,0,0,c.width,c.height);t.image=c}t.flipY=false;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;return t};
 const[c,cn,...r]=await Promise.all([get(cloth,1),get(clothN),...SKIN.map(u=>get(u,1)),...HAIR.map(u=>get(u,1))]);mats.cloth=clothMat(c,cn);PEOPLE.forEach((p,i)=>{p.skin=skinMat(r[i]);p.hair=hairMat(r[i+8])})}
export const cast=()=>PEOPLE;
const lin=x=>(x/255)**2.2;
function geo(who,team){const id=who+'/'+team;if(geos[id])return geos[id];const B=PEOPLE[who],c=new Float32Array(B.n*3),pal=TEAMS[team].c;for(let i=0;i<B.n;i++){const q=pal[B.kd[i]]||[1,1,1];for(let k=0;k<3;k++)c[i*3+k]=lin(B.c[i*3+k])*q[k]}
 const g=new THREE.BufferGeometry(),A=(n,a,s,z)=>g.setAttribute(n,new THREE.BufferAttribute(a,s,z)),o=geos[who+'/'+(1-team)];if(o)for(const n of['position','normal','uv','mt','skinIndex','skinWeight'])g.setAttribute(n,o.getAttribute(n));else{A('position',B.P,3);A('normal',B.nr,3,true);A('uv',B.u,2,true);A('mt',B.kd,1);A('skinIndex',B.si,4);A('skinWeight',B.sw,4,true)}
 g.setIndex(o?o.index:new THREE.BufferAttribute(B.idx,1));A('color',c,3);let s=0;B.G.forEach((l,i)=>{g.addGroup(s,l,i);s+=l});g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),2.2);return geos[id]=g}
const hook=(m,key,f)=>{const b0=m.onBeforeCompile;m.onBeforeCompile=s=>{b0(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float mt;varying float vMt;varying vec3 vRP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRP=position;vMt=mt;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vMt;varying vec3 vRP;');f(s)};m.customProgramCacheKey=()=>key;return m};
const at=(s,n,code)=>s.fragmentShader=s.fragmentShader.replace(`#include <${n}>`,`#include <${n}>\n${code}`);
// skin: pores and a little shine, wet eyes, and light that bleeds through as a warm red where it falls away
function skinMat(map){return hook(lit(new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.58}),{grime:0,ao:0}),'skin',s=>{
 at(s,'color_fragment','if(vMt<1.5){float l=dot(diffuseColor.rgb,vec3(.34));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,1.18)*mix(1.12,.5,smoothstep(.06,.62,l));float p=texture2D(uNoise,vRP.xy*52.+vRP.z*47.).b,d=texture2D(uNoise,vRP.xy*3.1+vRP.z*2.3).r;diffuseColor.rgb*=.9+.2*p;diffuseColor.rgb*=mix(vec3(.8,.76,.72),vec3(1.),smoothstep(.34,.6,d));}');
 at(s,'roughnessmap_fragment','if(vMt>1.5)roughnessFactor=.12;else roughnessFactor*=.82+.4*texture2D(uNoise,vRP.xy*31.+vRP.z*23.).g;');
 at(s,'normal_fragment_maps','if(vMt<1.5){float h=texture2D(uNoise,vRP.xy*60.+vRP.z*50.).b;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),A=cross(py,normal),B=cross(normal,px);float dt=dot(px,A);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(h)*A+dFdy(h)*B)*.0011);}');
 at(s,'lights_fragment_end','if(vMt<1.5){float L=dot(reflectedLight.directDiffuse,vec3(.33));reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.30,.07,.03)*sqrt(max(L,0.))*.35;}')})}
function hairMat(map){return hook(lit(new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.7,side:THREE.DoubleSide,alphaTest:.42}),{grime:0,ao:0}),'hair',()=>{})}
// cloth: folds from the picture, camouflage on the trousers, dust, and rough canvas on the gear
function clothMat(map,normalMap){return hook(lit(new THREE.MeshStandardMaterial({map,normalMap,normalScale:new THREE.Vector2(1.25,1.25),vertexColors:true,roughness:.94}),{grime:0,ao:0}),'cloth',s=>{
 at(s,'color_fragment',`{float c1=texture2D(uNoise,vRP.xy*1.7+vRP.z*1.2).r,c2=texture2D(uNoise,vRP.zy*2.3+vRP.x*1.1+.37).g,fab=texture2D(uNoise,vRP.xy*41.+vRP.z*37.).b,dirt=texture2D(uNoise,vRP.xy*2.7+vRP.z*3.3+.61).r;
  if(vMt>4.5&&vMt<5.5)diffuseColor.rgb*=mix(.58,1.,smoothstep(.465,.485,c1))*mix(1.,1.42,smoothstep(.55,.57,c2));if(vMt>6.5)diffuseColor.rgb*=.8+.4*fab;if(vMt<7.5||vMt>8.5)diffuseColor.rgb*=mix(.72,1.08,smoothstep(.3,.66,dirt));
  if(vMt<6.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.085,.065),(1.-smoothstep(.02,.42,vRP.y))*.5);}`);
 at(s,'emissivemap_fragment','if(vMt>7.5&&vMt<8.5)totalEmissiveRadiance+=diffuseColor.rgb*.3;');at(s,'roughnessmap_fragment','if(vMt>5.5&&vMt<6.5)roughnessFactor=.6;else if(vMt>6.5&&vMt<7.5)roughnessFactor=.8;');
 at(s,'normal_fragment_maps','if(vMt>6.5&&(vMt<7.5||vMt>8.5)){float h=texture2D(uNoise,vRP.xy*7.+vRP.z*6.).g*.8+texture2D(uNoise,vRP.xy*40.+vRP.z*37.).b*.10;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),A=cross(py,normal),B=cross(normal,px);float dt=dot(px,A);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(h)*A+dFdy(h)*B)*.012);}')})}
function tag(name,color){const c=document.createElement('canvas');c.width=320;c.height=72;const g=c.getContext('2d');g.font='700 46px "Barlow Condensed",sans-serif';g.textBaseline='middle';const w=Math.min(290,g.measureText(name).width),x=160-(w+34)/2;g.shadowColor='#000';g.shadowBlur=10;g.fillStyle=color;g.beginPath();g.arc(x+10,37,10,0,7);g.fill();g.fillStyle=color;g.fillText(name,x+34,38,290);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false,opacity:.95}));s.scale.set(.98,.22,1);return s}
const v2=new THREE.Vector3(),v3=new THREE.Vector3(),v4=new THREE.Vector3(),v5=new THREE.Vector3(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),m1=new THREE.Matrix4(),e1=new THREE.Euler(),XA=new THREE.Vector3(1,0,0),YA=new THREE.Vector3(0,1,0),W=[0,0,0,0,0,0];
// Bend a two-part limb (arm or leg) so its end lands on T. Everything is in the space of the limb's parent bone. T is changed.
// Read a step cycle at a moment (0..1), blended between the walk and the run. c: which column of how many.
const cyc=(k,ph,run,c=0,w=1)=>{const t=fr(ph)*24,i=t|0,j=(i+1)%24,f=t-i,g=T=>{const a=T[k];return a[i*w+c]*(1-f)+a[j*w+c]*f};return lerp(g(WALK),g(RUN),run)};
function ik(up,lo,l1,l2,r1,r2,T,pole){const t=T.sub(up.position);let d=t.length();const mx=l1+l2-.004;if(d>mx){t.multiplyScalar(mx/d);d=mx}if(d<.06){t.set(0,-.06,0);d=.06}const dir=v2.copy(t).divideScalar(d),A=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));
 const perp=v3.copy(pole);perp.addScaledVector(dir,-perp.dot(dir)).normalize();const th=perp.multiplyScalar(Math.sin(A)).addScaledVector(dir,Math.cos(A));up.quaternion.setFromUnitVectors(r1,th);
 lo.quaternion.setFromUnitVectors(r2,t.addScaledVector(th,-l1).normalize().applyQuaternion(q1.copy(up.quaternion).invert()))}
// Put a hand round something: the palm goes to T, wrist to knuckles points along d, and the first finger is on the u side. Half of the twist goes into the forearm.
const M3=new THREE.Matrix4(),D3=new THREE.Vector3(),U3=new THREE.Vector3(),C3=new THREE.Vector3(),q3=new THREE.Quaternion(),q4=new THREE.Quaternion();
function grab(A,T,d,u,frame,pole){D3.set(...d).normalize();U3.set(...u);U3.addScaledVector(D3,-U3.dot(D3)).normalize();M3.makeBasis(D3,U3,C3.crossVectors(D3,U3)).multiply(A.rest);q3.setFromRotationMatrix(M3).premultiply(frame);A.q.copy(q3);
 T.sub(C3.copy(A.palm).applyQuaternion(q3));ik(A.up,A.lo,A.l1,A.l2,A.r1,A.r2,T,pole);q4.copy(A.up.quaternion).multiply(A.lo.quaternion).invert().multiply(q3);const s=q4.w<0?-1:1,t=clamp(2*Math.atan2(s*(q4.x*A.r2.x+q4.y*A.r2.y+q4.z*A.r2.z),s*q4.w),-2.4,2.4);A.lo.quaternion.multiply(q1.setFromAxisAngle(A.r2,t*.55));
 A.ft.quaternion.copy(q4.copy(A.up.quaternion).multiply(A.lo.quaternion).invert().multiply(q3))}
// Where the weapon sits in front of the chest: x, y, z, then tilt up, turn left, roll. For walking, aiming, sprinting.
const POSE={long:{ready:[.1,.16,-.21,-.16,.16,0],aim:[.085,.335,-.235,0,0,0],sprint:[.03,.15,-.19,.7,.95,0]},short:{ready:[.05,.2,-.33,-.2,.1,0],aim:[.03,.385,-.43,0,0,0],sprint:[.19,.0,-.07,-1.1,0,0]}};
export class Soldier{
 constructor(scene,team,name,glow,who=0){this.scene=scene;const me=PEOPLE[who];const r=this.root=new THREE.Group();r.rotation.order='YXZ';const B=this.b={};const list=BONES.map(([n,p,x,y,z])=>{const b=new THREE.Bone();b.name=n;const q=p<0?[0,0,0]:BONES[p].slice(2);b.position.set(x-q[0],y-q[1],z-q[2]);B[n]=b;return b});BONES.forEach(([,p],i)=>{if(p>=0)list[p].add(list[i])});
  const m=this.mesh=new THREE.SkinnedMesh(geo(who,team),[me.skin,me.hair,mats.cloth]);m.add(list[0]);m.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),2.2);r.add(m);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(list));
  const limb=(s,o,up,lo,ft)=>({s,o,up,lo,ft,l1:lo.position.length(),l2:ft.position.length(),r1:lo.position.clone().normalize(),r2:ft.position.clone().normalize(),was:false});
  this.legs=[limb(-1,0,B.legL,B.shinL,B.footL),limb(1,.5,B.legR,B.shinR,B.footR)];this.aL=limb(-1,0,B.armL,B.foreL,B.handL);this.aR=limb(1,0,B.armR,B.foreR,B.handR);this.arms=[this.aL,this.aR];const fm=(d,u)=>new THREE.Matrix4().makeBasis(d,u,new THREE.Vector3().crossVectors(d,u));this.arms.forEach((A,i)=>{const[d,u,c]=me.hands[i].map(v=>new THREE.Vector3(...v));A.rest=fm(d,u).transpose();A.palm=c;A.q=new THREE.Quaternion()});r.scale.setScalar(me.h);this.magP=new THREE.Vector3();
  this.wg=new THREE.Group();this.wg.rotation.order='YXZ';B.chest.add(this.wg);this.held=null;this.fore=new THREE.Vector3();this.short=false;
  this.tag=tag(name,TEAMS[team].css);this.tag.position.y=1.99;r.add(this.tag);
  this.sh=new THREE.Mesh(new THREE.CircleGeometry(.55,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:glow,color:'#000',transparent:true,opacity:.62,depthWrite:false}));this.sh.renderOrder=2;
  Object.assign(this,{x:null,z:null,yaw:0,pt:0,vf:0,vs:0,ph:0,cr:0,sl:0,am:0,sr:0,tw:0,t:0,seed:Math.random()*6.28,fy:0,ts:0,af:0,as:0,yr:0,rev:1});scene.add(r,this.sh)}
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
  const cr=this.cr,sl=this.sl,mv=clamp(sp/1.5,0,1)*(1-dd),run=ss(1.9,3.7,sp),fl=(q.fl||0)*live,fs=q.fs||1,br=Math.sin(this.t*1.9+this.seed),idle=(1-mv)*live*(1-cr*.6),sway=Math.sin(this.t*.62+this.seed*2);
  // going down: thrown a little (a long way by a blast), knees give way, over it goes, and it ends up lying a bit on one side
  const push=D?D.push*(1-Math.exp(-4.5*T)):0,hop=D&&D.push>1?Math.sin(Math.PI*clamp(T/.55,0,1))*.4:0;
  r.position.set(this.x+(D?D.dx*push:0),(q.h||0)+dd*.13+hop,this.z+(D?D.dz*push:0));r.rotation.set((D&&D.back?1:-1)*1.5*dd,this.yaw+(D?D.tw*dd:0),0);this.sh.position.set(r.position.x,.014,r.position.z);this.sh.scale.setScalar(1+dd*.8);
  // steps: each foot stands still on the floor while the body passes over it, then swings forward
  // (the steps are recordings of a real person: see gait.js). Going backwards plays them backwards.
  const S=lerp(1.25,RUN.stride,clamp((sp-1.1)/3.2,0,1))*(1-.25*cr);if(sp>.15){if(this.vf<-.35*sp)this.rev=-1;else if(this.vf>-.15*sp)this.rev=1;this.ph+=this.rev*sp*dt/S}const f=this.ph,rv=this.rev,mx=sp>.15?this.vs/sp*rv:0,mz=sp>.15?-this.vf/sp*rv:-1,A=mv*(1-sl),big=clamp(S/lerp(WALK.stride,RUN.stride,run),.75,1.15)*A,H=c=>cyc('hip',f,run,c,3)*A,C=c=>cyc('chest',f,run,c,3)*A,cs=-(C(1)-H(1))*3.2;
  let tw=Math.atan2(mx,-mz);if(tw>1.75)tw-=Math.PI;else if(tw<-1.75)tw+=Math.PI;this.tw+=(clamp(tw,-.75,.75)*mv*.85-this.tw)*Math.min(1,dt*8);   // hips turn toward where the legs are going
  // standing and turning: the feet stay where they are until the body has turned far enough, then they step round one after the other
  if(sp>.3||D||sl>.3){this.fy=this.yaw;this.ts=0}else{if(this.ts<=0&&Math.abs(wrap(this.fy-this.yaw))>.55)this.ts=1e-4;if(this.ts>0&&(this.ts+=dt/.34)>=1){this.ts=0;this.fy=this.yaw}}const off=wrap(this.fy-this.yaw);
  const hp=b.hips,drop=D?(D.back?.36*buck*(1-rest*.6):.24*buck*(1-dd)):0;
  hp.position.set(-cyc('sway',f,run)*big+sway*.014*idle,.98-(lerp(.022,lerp(.04,.062,run),A)+.3*cr*(1-sl)+.52*sl+drop+fl*.03)+cyc('bob',f,run)*big,sl*.1);
  hp.rotation.set(sl*.6-.1*cr-H(0)*.7,-this.tw+H(1)+(D?D.spin*dd:0),-H(2)*.8+sway*.02*idle+this.yr*.035*run*live);hp.updateMatrix();m1.copy(hp.matrix).invert();
  let landed=false;for(const L of this.legs){const ph=f+L.o,o=S*cyc('foot',ph,run),y=Math.max(0,cyc('lift',ph,run))*clamp(S/lerp(WALK.stride,RUN.stride,run),.7,1.1),pt=cyc('toe',ph,run)*lerp(.8,.62,run),st=y<.012;let fo=0;
   if(st&&!L.was&&mv>.4)landed=true;L.was=st;let tx=L.s*(lerp(.105,.07,run*A)+.03*cr)+mx*o*mv,ty=.125+y*mv+air*.14,tz=mz*o*mv+cr*(1-sl)*(L.s<0?-.17:.15)*(1-mv*.6);
   if(sl>.01){tx=lerp(tx,L.s*.11,sl);ty=lerp(ty,L.s<0?.14:.18,sl);tz=lerp(tz,L.s<0?-.62:-.28,sl)}
   if(D){tx+=L.s*.07*dd;tz+=L.s*(D.back?.05:.13)*dd*(D.back?-1:1)+(D.back?.15*dd:0)}
   if(off){const u=this.ts>0?clamp(this.ts*2-(L.o?1:0),0,1):0,c=Math.cos(fo=off*(1-u*u*(3-2*u))),s=Math.sin(fo),x=tx;ty+=.07*Math.sin(Math.PI*u);tx=x*c+tz*s;tz=tz*c-x*s}
   ik(L.up,L.lo,L.l1,L.l2,L.r1,L.r2,v4.set(tx,ty,tz).applyMatrix4(m1),v5.set(L.s*.12,0,-1));
   L.ft.quaternion.copy(q1.copy(hp.quaternion).multiply(L.up.quaternion).multiply(L.lo.quaternion).invert()).multiply(q2.setFromAxisAngle(YA,fo)).multiply(q2.setFromAxisAngle(XA,pt*A+sl*.5+dd*.6))}
  // back, chest and head: lean into a run, a start and a stop, bend for a crouch, follow the aim up and down, breathe, look around, jerk when hit
  const pt=this.pt,kick=q.kick||0,sw=(q.sw||0)*live,lean=-(.03+.17*run*(1-this.am*.7))-.22*cr*(1-sl)-sl*.35,al=clamp(this.af*.011,-.11,.11)*live,sd=clamp(this.as*.011,-.1,.1)*live,rl=q.reload&&live?clamp(q.reload,0,1):0,rk=rl?Math.sin(Math.PI*rl):0,curl=D?(D.back?-.22*buck*(1-dd)+.08*rest:-.5*buck*(1-rest*.75)):0;
  b.spine.rotation.set(lean+pt*.3-al+curl,this.tw*.5,sway*.01*idle-sd+H(2)*.4);b.chest.rotation.set(pt*.35+kick*.05+br*.012*live+fl*.2+curl*.5,this.tw*.5+(C(1)-H(1))*(1-this.am*.55)+sw*.55,-(C(2)-H(2))*.8+fl*fs*.12);b.neck.rotation.x=pt*.15-lean*.4-rk*.12;
  b.head.rotation.set(pt*.2-lean*.4+fl*.14-rk*.16+buck*.25,(1-this.am)*live*(1-rk)*(Math.sin(this.t*.5+this.seed*3)*.26*(1-run*.6)+this.yr*.05)-C(1)*.7,D?D.hz*dd*1.2:-this.am*(this.short?.03:.2));
  if(this.held&&!D){const Pz=POSE[this.short?'short':'long'],a=this.am,s=this.sr*(1-a),cw=hp.rotation.x+b.spine.rotation.x+b.chest.rotation.x,wb=cyc('bob',f,run)*28*A*(1-a*.7);for(let i=0;i<6;i++)W[i]=lerp(lerp(Pz.ready[i],Pz.aim[i],a),Pz.sprint[i],s);
   const g=this.wg;g.visible=true;g.position.set(W[0]+cs*.012*s-sw*.08,W[1]-rk*.06+wb*.008+br*.002,W[2]+kick*.035-sw*.2);g.rotation.set(W[3]+(pt-cw)*(1-s)-rk*.35+kick*.04,W[4]+cs*.08*s,W[5]+rk*.55+cs*.035*(1-a));g.updateMatrix();
   grab(this.aR,v4.set(0,-.012,.006).applyMatrix4(g.matrix),[-.12,.1,-1],[0,1,.12],g.quaternion,v5.set(.75,-1,.3));
   // reloading: the left hand lets go, takes the old magazine out, goes down to the belt for a new one and comes back up
   const k1=rl?ss(.06,.2,rl)-ss(.78,.94,rl):0,k2=rl?ss(.24,.4,rl)-ss(.5,.68,rl):0;v4.copy(this.fore).add(v2.set(0,this.short?-.012:-.022,0));if(k1>0)v4.lerp(this.magP,k1);v4.applyMatrix4(g.matrix);if(k2>0)v4.lerp(v2.set(-.17,-.34,-.1),k2);
   grab(this.aL,v4,this.short?[.45,.05,-1]:[.62,.3,-.72],this.short?[0,1,.1]:[-.72,.1,-.62],g.quaternion,v5.set(-.8,-1,.2))}
  else{this.wg.visible=false;const kk=Math.min(1,dt*(D?5:7));this.arms.forEach((A,i)=>{A.up.quaternion.slerp(q1.setFromEuler(e1.set(D?D.arm[i*2]:.3,0,A.s*(D?D.arm[i*2+1]:-.35))),kk);A.lo.quaternion.slerp(q1.setFromEuler(e1.set(D?D.el[i]:-.5,0,0)),kk);A.ft.quaternion.slerp(q1.identity(),kk)})}   // no weapon: the arms hang loose, or lie where they fell
  if(cam){const d=Math.hypot(cam.position.x-this.x,cam.position.z-this.z),ts=clamp(d/4.5,.8,3);this.tag.scale.set(.98*ts,.22*ts,1);this.tag.position.y=1.97+ts*.03;this.tag.visible=!!q.tag&&!D&&d>.8}
  return landed}
 dispose(){this.scene.remove(this.root,this.sh);this.tag.material.map.dispose();this.tag.material.dispose();this.sh.material.dispose()}}
