// A person: the sculpted skin on a skeleton, and everything that makes it move like a body.
// Feet plant on the ground and the legs bend to reach them. Hands hold the gun, and the arms bend to reach the hands.
import * as THREE from 'three';
import {BONES} from './rig.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,fr=x=>x-Math.floor(x),TAU=Math.PI*2,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const V3=THREE.Vector3,Q4=THREE.Quaternion,v1=new V3,v2=new V3,v3=new V3,v4=new V3,v5=new V3,q1=new Q4,q2=new Q4,q3=new Q4,q4=new Q4,m1=new THREE.Matrix4,m2=new THREE.Matrix4,m3=new THREE.Matrix4,e1=new THREE.Euler;
const XA=new V3(1,0,0),YA=new V3(0,1,0),ZA=new V3(0,0,1),RXM=new Q4().setFromAxisAngle(XA,-Math.PI/2);
const eq=(x,y,z)=>new Q4().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));

export function loadGeo(bytes){const dv=new DataView(bytes.buffer,bytes.byteOffset),n=dv.getUint32(0,true),ni=dv.getUint32(4,true),p=new Float32Array(n*3),nr=new Float32Array(n*3),c=new Float32Array(n*3),am=new Float32Array(n),si=new Uint16Array(n*4),sw=new Float32Array(n*4);let o=8;
 for(let i=0;i<n*3;i++,o+=2)p[i]=dv.getInt16(o,true)/16000;const extra=bytes.length-n;
 for(let i=0;i<n;i++,o+=10){for(let k=0;k<3;k++){nr[i*3+k]=dv.getInt8(o+k)/127;c[i*3+k]=(bytes[o+3+k]/255)**2.2*(.45+.55*bytes[o+6]/255)}am[i]=bytes[o+7];const w=bytes[o+9]/255;si[i*4]=bytes[o+8];si[i*4+1]=bytes[extra+i];sw[i*4]=w;sw[i*4+1]=1-w}
 if(o&1)o++;const idx=new Uint16Array(ni);for(let i=0;i<ni;i++,o+=2)idx[i]=dv.getUint16(o,true);
 const g=new THREE.BufferGeometry(),A=(k,a,s)=>g.setAttribute(k,new THREE.BufferAttribute(a,s));A('position',p,3);A('normal',nr,3);A('color',c,3);A('aM',am,1);A('skinIndex',si,4);A('skinWeight',sw,4);g.setIndex(new THREE.BufferAttribute(idx,1));return g}

// skin and clothes in one material: each point knows what it is made of (0 skin, 1 cloth, 2 leather, 3 wet, 4 reflective band)
export function skinMat(T,zombie,tint=0xffffff){const mat=new THREE.MeshStandardMaterial({vertexColors:true,color:tint,roughness:1,normalMap:T.grain,normalScale:new THREE.Vector2(1,1)});
 mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aM;flat varying float vM;varying vec3 vRP,vRN;varying float vT;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRP=position;vRN=normal;vM=aM;vT=((skinIndex.x==1.||skinIndex.x==2.)?skinWeight.x:0.)+((skinIndex.y==1.||skinIndex.y==2.)?skinWeight.y:0.);');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nflat varying float vM;varying vec3 vRP,vRN;varying float vT;')
  .replace('#include <color_fragment>',`#include <color_fragment>\nfloat heroBand=0.;${zombie?'':`if(vT>.5&&vRP.y>1.045&&vRP.y<1.485){float ao=clamp(vColor.g/.0323,.3,1.3);float bd=step(abs(vRP.y-1.14),.021)+step(abs(vRP.y-1.31),.021)+step(abs(abs(vRP.x)-.075),.019)*step(1.31,vRP.y);heroBand=min(bd,1.);diffuseColor.rgb=mix(vec3(.56,.055,.003),vec3(.5,.5,.42),heroBand)*ao;}`}`)
  .replace('#include <roughnessmap_fragment>',`float roughnessFactor=vM<.5?${zombie?'.46':'.6'}:vM<1.5?.94:vM<2.5?.5:vM<3.5?.16:.3;`)
  .replace('#include <normal_fragment_maps>',`{vec3 tw=pow(abs(normalize(vRN)),vec3(4.));tw/=tw.x+tw.y+tw.z;vec3 tp=vRP*(vM<.5?9.:vM<1.5?16.:7.);float ns=vM<.5?${zombie?'.9':'.3'}:vM<1.5?1.:vM<2.5?.45:.25;
   vec3 na=texture2D(normalMap,tp.zy).xyz*2.-1.,nb=texture2D(normalMap,tp.xz).xyz*2.-1.,nc=texture2D(normalMap,tp.xy).xyz*2.-1.;na.xy*=ns;nb.xy*=ns;nc.xy*=ns;vec3 n0=normal;
   normal=normalize(normalize(getTangentFrame(-vViewPosition,n0,tp.zy)*na)*tw.x+normalize(getTangentFrame(-vViewPosition,n0,tp.xz)*nb)*tw.y+normalize(getTangentFrame(-vViewPosition,n0,tp.xy)*nc)*tw.z+n0*.001);}`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\n{float rim=pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),3.);reflectedLight.directSpecular+=reflectedLight.directDiffuse*rim*${zombie?'.6':'.2'};if(vM>3.5||heroBand>.5)reflectedLight.directDiffuse*=1.6;}`)};
 mat.customProgramCacheKey=()=>'person'+(zombie?'Z':'H');return mat}

const SP={head:[150,20],arm:[60,9],fore:[44,7],body:[80,15]};
const KIND={headX:'head',headY:'head',headZ:'head',jaw:'head',aLx:'arm',aRx:'arm',aLz:'arm',aRz:'arm',fL:'fore',fR:'fore',hL:'fore',hR:'fore'};

export class Char{constructor(geo,cast,M,opt={}){this.cast=cast;this.zombie=cast.id!='hero';let sd=opt.seed||7;const rn=this.rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const m=this.mesh=new THREE.SkinnedMesh(geo,M.skin);m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;
 const B=this.b={},list=BONES.map(([name,par,x,y,z])=>{const b=new THREE.Bone();b.name=name;const q=par<0?[0,0,0]:BONES[par].slice(2);b.position.set(x-q[0],y-q[1],z-q[2]);b.userData.r=b.position.clone();B[name]=b;return b});
 BONES.forEach(([,par],i)=>{if(par>=0)list[par].add(list[i])});m.add(list[0]);
 const r=this.root=new THREE.Group();this.size=cast.scale*(opt.size||1);r.scale.setScalar(this.size);r.add(m);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(list));
 // eyes and teeth
 const hp=(x,y,z)=>[x,y-1.59,z],jp=(x,y,z)=>[x,y-1.628,z-.005];
 for(const s of[1,-1]){const e=new THREE.Mesh(M.eyeGeo,M.eye[cast.eyes]);e.position.set(...hp(s*.032,1.673,cast.eyes=='live'?.0745:.071));e.rotation.y=s*.12;B.head.add(e)}
 if(cast.teeth){const nt=cast.teeth,my=cast.id=='walker'?.02:cast.id=='runner'?.024:.013;for(let i=0;i<nt;i++){const a=(i-(nt-1)/2)/((nt-1)/2),x=a*.027,z=.094-a*a*.02;
   for(const up of[1,0]){if(rn()<.16)continue;const l=.009+.008*rn(),t=new THREE.Mesh(M.toothGeo,M.tooth);t.scale.set(1+rn()*.5,l/.01,1);t.position.set(...(up?hp:jp)(x*(up?1:.93),1.613+(up?my*.75-l/2:-my*.9+l/2),z-(up?0:.004)));t.rotation.set(up?Math.PI:0,0,(rn()-.5)*.5);(up?B.head:B.jaw).add(t)}}}
 if(cast.hair){const hp2=[],hn=[];for(let i=0;i<170;i++){const a=rn()*TAU,l=.22+rn()*.34,x0=Math.cos(a)*.08,z0=Math.sin(a)*.094-.012,w=.003+rn()*.004;let px=x0*.9,py=.185-rn()*.03-(z0>.05?.02:0),pz=z0*.9;const cx=(rn()-.5)*.015,cz=(rn()-.5)*.015;
   for(let k=0;k<6;k++){const out=k<2?.22:.01,nx=px+x0*out+cx*k,ny=py-l/6*(k?1.08:.5),nz=pz+(z0+.012)*out+cz*k+(z0>.03&&k>1?.006:0),wa=w*(1-k/7),wb=w*(1-(k+1)/7),tx=-Math.sin(a)*1,tz=Math.cos(a)*1;
    hp2.push(px-tx*wa,py,pz-tz*wa,px+tx*wa,py,pz+tz*wa,nx+tx*wb,ny,nz+tz*wb,px-tx*wa,py,pz-tz*wa,nx+tx*wb,ny,nz+tz*wb,nx-tx*wb,ny,nz-tz*wb);for(let q=0;q<6;q++)hn.push(Math.cos(a),.3,Math.sin(a));px=nx;py=ny;pz=nz}}
  const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hp2,3));hg.setAttribute('normal',new THREE.Float32BufferAttribute(hn,3));const h=new THREE.Mesh(hg,M.hair);h.castShadow=true;B.head.add(h)}
 this.leg={};this.arm={};for(const[k,s]of[['L',1],['R',-1]]){this.leg[k]={s,hip:B['leg'+k],shin:B['shin'+k],foot:B['foot'+k],l1:B['shin'+k].position.length(),l2:B['foot'+k].position.length(),r1:B['shin'+k].position.clone().normalize(),r2:B['foot'+k].position.clone().normalize(),was:false};
  this.arm[k]={s,up:B['arm'+k],fore:B['fore'+k],hand:B['hand'+k],l1:B['fore'+k].position.length(),l2:B['hand'+k].position.length(),r1:B['fore'+k].position.clone().normalize(),r2:B['hand'+k].position.clone().normalize()}}
 Object.assign(this,{phase:rn(),t:rn()*20,cur:{},vel:{},mw:0,rb:0,dx:0,dz:1,aimW:0,spW:0,rk:0,rkV:0,foot:1,fallT:0,tw:1+rn()*3,jx:0,jz:0,gp:new V3(0,1,.2),gq:new Q4,Mc:new THREE.Matrix4,Mi:new THREE.Matrix4,Qc:new Q4,
  // what makes one walker different from the next
  limp:this.zombie?rn()*.55:0,tilt:(rn()-.5)*.7,droop:rn()<.3?(rn()<.5?1:-1):0,rate:.8+rn()*.5,lurch:.5+rn()})}
 spring(dt,P,fast){const C=this.cur,Vv=this.vel,ns=Math.ceil(dt/.011),h=dt/ns;for(const i in P){if(C[i]===undefined){C[i]=P[i];Vv[i]=0}let[k,d]=SP[KIND[i]||'body'];if(fast){k=700;d=40}for(let n=0;n<ns;n++){Vv[i]+=(k*(P[i]-C[i])-d*Vv[i])*h;C[i]+=Vv[i]*h}}return C}
 // a hit: push the body's springs so it rocks away from the shot. fx,fz are in the body's own space.
 hit(fx,fz,k=1){const Vv=this.vel;Vv.chestX=(Vv.chestX||0)+fz*5*k;Vv.spineX=(Vv.spineX||0)+fz*3*k;Vv.spineZ=(Vv.spineZ||0)-fx*4*k;Vv.headX=(Vv.headX||0)+fz*7*k;Vv.headZ=(Vv.headZ||0)-fx*6*k;Vv.hz=(Vv.hz||0)+fz*.8*k}
 // bend one leg so its ankle lands on the target (body space)
 solveLeg(L,tx,ty,tz,pitch,inv){const t=v1.set(tx,ty,tz).applyMatrix4(inv).sub(L.hip.position);let d=t.length();const mx=L.l1+L.l2-.004;if(d>mx){t.multiplyScalar(mx/d);d=mx}const dir=v2.copy(t).divideScalar(d),A=Math.acos(clamp((L.l1*L.l1+d*d-L.l2*L.l2)/(2*L.l1*d),-1,1));
  const perp=v3.set(L.s*.2,0,1);perp.addScaledVector(dir,-perp.dot(dir)).normalize();const th=perp.multiplyScalar(Math.sin(A)).addScaledVector(dir,Math.cos(A));L.hip.quaternion.setFromUnitVectors(L.r1,th);
  const sh=t.addScaledVector(th,-L.l1).normalize().applyQuaternion(q1.copy(L.hip.quaternion).invert());L.shin.quaternion.setFromUnitVectors(L.r2,sh);
  L.foot.quaternion.copy(q1.copy(this.b.hips.quaternion).multiply(L.hip.quaternion).multiply(L.shin.quaternion).invert()).multiply(q2.setFromAxisAngle(XA,pitch))}
 // bend one arm so its wrist lands on the target and the hand faces the way it should (both in body space)
 solveArm(A,target,handQ,w=1){const t=v1.copy(target).applyMatrix4(this.Mi).sub(A.up.position);let d=t.length();const mx=A.l1+A.l2-.004;if(d>mx){t.multiplyScalar(mx/d);d=mx}const dir=v2.copy(t).divideScalar(d),a=Math.acos(clamp((A.l1*A.l1+d*d-A.l2*A.l2)/(2*A.l1*d),-1,1));
  const perp=v3.set(A.s*.75,-1,-.35);perp.addScaledVector(dir,-perp.dot(dir)).normalize();const th=perp.multiplyScalar(Math.sin(a)).addScaledVector(dir,Math.cos(a));q1.setFromUnitVectors(A.r1,th);
  const fo=t.addScaledVector(th,-A.l1).normalize().applyQuaternion(q2.copy(q1).invert());q2.setFromUnitVectors(A.r2,fo);q3.copy(this.Qc).multiply(q1).multiply(q2).invert().multiply(handQ);
  if(w>=1){A.up.quaternion.copy(q1);A.fore.quaternion.copy(q2);A.hand.quaternion.copy(q3)}else{A.up.quaternion.slerp(q1,w);A.fore.quaternion.slerp(q2,w);A.hand.quaternion.slerp(q3,w)}}
 // hips and both legs for one step of walking. dx,dz: which way the body travels, in its own space.
 gait(dt,spd,dx,dz,o){const b=this.b,hp=b.hips,h0=hp.userData.r,mw=this.mw;if(o.move)this.phase+=spd*dt/o.S;const f=this.phase,ms=f-o.duty/2;
  hp.position.set(.03*Math.cos(TAU*ms)*mw*(o.sway??1)+(o.hx||0),o.hy??(h0.y-o.drop+.022*(o.bob??1)*Math.cos(2*TAU*ms)*mw),o.hz||0);
  hp.rotation.set(o.hipX||0,(o.hipY||0)+.1*Math.sin(TAU*ms)*mw*dz,(o.hipZ||0)-.035*Math.cos(TAU*ms)*mw);hp.updateMatrix();m1.copy(hp.matrix).invert();
  let landed=false;for(const k of['L','R']){const L=this.leg[k],ph=fr(f+(k=='L'?0:.5)),st=ph<o.duty,lim=k=='R'?1-(o.limp||0):1;let z,y=0,pt=0;
   if(st){const u=ph/o.duty;z=.5-u;if(u<.14)pt=-.3*(1-u/.14);else if(u>.66){const e=(u-.66)/.34;pt=.7*e**1.4}}else{const u=(ph-o.duty)/(1-o.duty),e=u*u*(3-2*u);z=e-.5;y=o.lift*Math.sin(Math.PI*u)**.85*lim;pt=lerp(.7,-.3,e)}
   pt*=mw*dz;if(st&&!L.was&&o.move){landed=true;this.foot=L.s}L.was=st;const sl=o.S*o.duty*lim*mw,ox=o.fx?o.fx[k]:0,oz=o.fz?o.fz[k]:0;
   this.solveLeg(L,L.s*(o.width??.11)+dx*z*sl+ox,.085+y*mw+.14*Math.max(0,Math.sin(pt))+(o.fy||0),dz*z*sl+oz,pt+(o.toe||0),m1)}return landed}
 torso(C){const b=this.b;b.spine.rotation.set(C.spineX,C.spineY||0,C.spineZ||0);b.chest.rotation.set(C.chestX,C.chestY||0,C.chestZ||0);b.neck.rotation.set(C.neckX||0,0,0);b.head.rotation.set(C.headX,C.headY,C.headZ);b.jaw.rotation.x=Math.max(0,C.jaw);
  b.spine.updateMatrix();b.chest.updateMatrix();this.Mc.multiplyMatrices(b.hips.matrix,b.spine.matrix).multiply(b.chest.matrix);this.Mi.copy(this.Mc).invert();this.Qc.copy(b.hips.quaternion).multiply(b.spine.quaternion).multiply(b.chest.quaternion)}
 fkArms(C){const b=this.b;b.armL.rotation.set(C.aLx,0,C.aLz);b.armR.rotation.set(C.aRx,0,C.aRz);b.foreL.rotation.set(C.fL,0,0);b.foreR.rotation.set(C.fR,0,0);b.handL.rotation.set(C.hL,0,0);b.handR.rotation.set(C.hR,0,0)}

 // ---------------- the hero ----------------
 // s: {vx,vz local speed, aim 0..1, pitch, twist, sprint, long (two-handed gun), reload 0..1|-1, shove 0..1|-1, dead, hurt}
 hero(dt,s){dt=Math.min(dt,.05);this.t+=dt;const t=this.t,spd=Math.hypot(s.vx,s.vz),moving=spd>.2,k=Math.min(1,dt*9);
  this.mw+=((moving?1:0)-this.mw)*k;this.rb+=(clamp((spd-1.7)/3.2,0,1)-this.rb)*Math.min(1,dt*6);if(moving){this.dx+=(s.vx/spd-this.dx)*k;this.dz+=(s.vz/spd-this.dz)*k}
  this.aimW+=((s.aim?1:0)-this.aimW)*Math.min(1,dt*11);this.spW+=((s.sprint&&moving&&!s.aim?1:0)-this.spW)*Math.min(1,dt*7);
  const rb=this.rb,mw=this.mw,aw=this.aimW,sp=this.spW,dx=this.dx,dz=this.dz,br=Math.sin(t*(1.5+rb*4)),sw=Math.cos(TAU*this.phase)*mw,pit=s.pitch*aw;
  if(s.dead){this.fallT=Math.min(1,this.fallT+dt/1.1);return this.fallen(dt,1,this.fallT)}
  const P={drop:lerp(.03,.08,rb)*mw+.035*aw+.01,hipX:.03+.17*rb*dz*mw+.05*aw,hipZ:-.09*rb*dx*mw,hz:0,spineX:.03+.05*rb*mw-pit*.22+br*.008,spineY:s.twist*.45,spineZ:0,chestX:.04-pit*.26-br*.01,chestY:s.twist*.45,
   neckX:-.05-pit*.2,headX:-.05-.1*rb-s.pitch*.35*(1-aw),headY:s.twist*.1+.06*aw,headZ:-.05*aw,jaw:.02,
   aLx:.06+(.55+.5*rb)*sw-.5*sp,aLz:-.06,fL:-.25-.9*rb*mw-.3*Math.max(0,-sw),hL:.1,aRx:0,aRz:0,fR:0,hR:0};
  if(s.shove>=0){const e=Math.sin(Math.PI*s.shove);P.chestY+=.45*e;P.spineX+=.15*e;P.hipX+=.08*e}
  if(s.hurt>0){P.chestX+=.25*s.hurt;P.headX+=.3*s.hurt;P.drop+=.05*s.hurt}
  const C=this.spring(dt,P),S=lerp(1.25,2.75,rb)*(1-.25*aw);
  const land=this.gait(dt,spd,dx,dz,{move:moving,S,duty:lerp(.62,.4,rb),lift:lerp(.07,.24,rb),drop:C.drop,hipX:C.hipX,hipZ:C.hipZ,hz:C.hz,bob:1+rb*1.3,width:.1+.03*aw,hipY:-.12*aw});
  this.torso(C);this.fkArms(C);
  // where the gun is: low by the leg when relaxed, up at the eye when aiming, tucked in when sprinting. The hands follow it.
  const lg=s.long,R=this.arm.R,Lf=this.arm.L;this.rkV+=(-this.rk*380-this.rkV*24)*dt;this.rk+=this.rkV*dt;const rk=this.rk;
  const pR=v4,pA=v5,qR=q4;
  if(lg){pR.set(-.14,-.2+.015*br,.2).lerp(v1.set(-.08,-.1+.05*sw,.2),sp).applyMatrix4(this.Mc);qR.copy(eq(.55,.6,0)).slerp(eq(-.55,.95,0),sp)}
  else{pR.set(-.275,-.37+.008*br,.1-.14*sw).lerp(v1.set(-.19,-.06,.2-.1*sw),sp).applyMatrix4(this.Mc);qR.copy(eq(1.2-.4*sw,0,.15)).slerp(eq(-1.,0,0),sp)}
  const qA=eq(-s.pitch-rk*(lg?.1:.16),s.twist*.1,0);pA.copy(lg?v1.set(-.13,.2,.1):v1.set(-.035,.24,.08)).applyMatrix4(this.Mc).add(v2.set(0,0,(lg?.17:.4)-rk*(lg?.05:.035)).applyQuaternion(qA));
  let lw=lg?1:aw;const gp=this.gp.copy(pR).lerp(pA,aw),gq=this.gq.copy(qR).slerp(qA,aw);
  let ru=-1;if(s.reload>=0){const u=s.reload;ru=u;const w=Math.min(1,u/.12,(1-u)/.12);gp.lerp(v1.set(-.07,lg?.0:.03,.3).applyMatrix4(this.Mc),w);gq.slerp(eq(-.5,.45,.7),w);lw=Math.max(lw,w)}
  this.gun.position.copy(gp);this.gun.quaternion.copy(gq);
  q1.copy(gq).multiply(RXM);const hq=q4.copy(q1);v4.set(.012,-.072,.012).applyQuaternion(hq);this.solveArm(R,v5.copy(gp).sub(v4),hq);
  // left hand: under the right hand (pistol), on the fore-end (long gun), fetching a magazine (reload) or pushing a walker away (shove)
  let sup=v4.copy(lg?v1.set(0,-.005,.3):v1.set(.022,-.022,.004)).applyQuaternion(gq).add(gp);const lq=q4.copy(gq).multiply(lg?eq(0,0,-1.):eq(0,-.45,0)).multiply(RXM);
  if(ru>=0){const belt=v1.set(.16,-.26,.1).applyMatrix4(this.Mc),mag=v2.set(0,lg?-.1:-.15,lg?.12:-.02).applyQuaternion(gq).add(gp);if(ru<.34)sup.lerp(belt,ss(.1,.32,ru));else if(ru<.62)sup.copy(belt).lerp(mag,ss(.34,.58,ru));else sup.copy(mag).lerp(v3.copy(sup),ss(.7,.88,ru))}
  if(s.shove>=0){const e=Math.sin(Math.PI*Math.min(1,s.shove*1.15))**.7;sup.lerp(v1.set(.1,.1,.62).applyMatrix4(this.Mc),e);lq.slerp(eq(Math.PI,Math.PI/2,0),e);lw=Math.max(lw,Math.min(1,e*3))}
  if(lw>.001){v1.set(-.012,-.072,.012).applyQuaternion(lq);this.solveArm(Lf,v2.copy(sup).sub(v1),lq,lw)}
  return land}
 kick(k=1){this.rkV+=9*k}

 // ---------------- the walkers ----------------
 // mode: idle | walk | chase | run | attack | stagger | eat | crawl | fall | rise. dir: +1 falls on its back, -1 on its face
 walker(dt,mode,spd,look=0,dir=1){dt=Math.min(dt,.05);spd/=this.size;this.t+=dt*this.rate;const t=this.t,b=this.b;
  if(mode=='fall'){this.fallT=Math.min(1,this.fallT+dt/.8);return this.fallen(dt,dir,this.fallT)}
  if(mode=='rise'){this.fallT=Math.max(0,this.fallT-dt/1.7);if(this.fallT>0)return this.fallen(dt,dir,this.fallT,1)}else if(mode!='crawl')this.fallT=0;
  const run=mode=='run',moving=(mode=='walk'||mode=='chase'||run||mode=='attack'||mode=='stagger')&&spd>.05,near=mode=='chase'||mode=='attack'||run;
  this.mw+=((moving?1:0)-this.mw)*Math.min(1,dt*5);this.rb+=((run?1:0)-this.rb)*Math.min(1,dt*4);const mw=this.mw,rb=this.rb,sw=Math.cos(TAU*this.phase)*mw,br=Math.sin(t*1.3),lu=this.lurch;
  this.tw-=dt;if(this.tw<-.14){this.tw=.6+this.rn()*3.2;this.jx=(this.rn()-.5)*1.1;this.jz=(this.rn()-.5)*1.2}const jerk=this.tw<0;
  if(mode=='crawl')return this.crawl(dt,spd,look);
  const P={drop:.05+.05*mw+.1*rb,hipX:.1+.12*rb,hipZ:.05*this.tilt,hz:0,spineX:.16+.05*br+.06*lu*Math.abs(sw),spineY:0,spineZ:.14*this.tilt+.07*lu*sw,chestX:.2+.03*br,chestY:0,chestZ:.1*this.tilt,neckX:-.1,headX:-.12,headY:look*.7,headZ:.32*this.tilt+.1*Math.sin(t*.6),jaw:.25+.12*Math.sin(t*1.7),
   aLx:.1+.3*sw,aRx:.1-.3*sw,aLz:-.08,aRz:.08,fL:-.2,fR:-.2,hL:.25,hR:.25};
  if(near){const d=this.droop;Object.assign(P,{aLx:d>0?.15:-1.35+.14*Math.sin(t*2.3),aRx:d<0?.15:-1.2+.14*Math.sin(t*2.9+1),aLz:.12,aRz:-.12,fL:d>0?-.2:-.35,fR:d<0?-.2:-.5,hL:.5,hR:.4,neckX:-.3,headX:-.3,jaw:.6+.25*Math.sin(t*5)})}
  if(run)Object.assign(P,{spineX:.42,chestX:.3,neckX:-.4,headX:-.45,jaw:.9,aLx:-1.5+.5*sw,aRx:-1.5-.5*sw,fL:-.6,fR:-.6});
  if(mode=='attack'){const c=Math.sin(t*13);Object.assign(P,{hipX:.22,spineX:.4,chestX:.36,neckX:-.2,headX:-.3+.22*c,headZ:.3*Math.sin(t*9),jaw:.55+.5*c,aLx:-1.5,aRx:-1.45,aLz:.34,aRz:-.34,fL:-.75+.2*c,fR:-.75-.2*c,hL:.7,hR:.7})}
  if(mode=='stagger')Object.assign(P,{drop:.12,hipX:-.1,spineX:-.16,chestX:-.2,neckX:-.2,headX:-.5,jaw:.8,aLx:-.7,aRx:-.5,aLz:-.7,aRz:.7,fL:-.9,fR:-.7});
  if(mode=='eat')Object.assign(P,{drop:.5,hipX:.55,hz:-.1,spineX:.6,chestX:.5,neckX:.2,headX:.1+.12*Math.sin(t*9),headZ:.2*Math.sin(t*6),jaw:.4+.4*Math.sin(t*11),aLx:-.9,aRx:-.75+.1*Math.sin(t*5),aLz:.2,aRz:-.2,fL:-.5,fR:-.7});
  if(jerk&&mode!='attack'){P.headY+=this.jx;P.headZ+=this.jz;P.chestX+=.08}
  const C=this.spring(dt,P,mode=='attack'||mode=='stagger');
  const land=this.gait(dt,spd,0,mode=='stagger'?-1:1,{move:moving,S:lerp(.95,2.5,rb),duty:lerp(.68,.42,rb),lift:lerp(.05,.26,rb),drop:C.drop,hipX:C.hipX,hipZ:C.hipZ,hz:C.hz,limp:this.limp*(1-rb),sway:1.6+lu,width:.12,bob:.7+rb,
   fz:mode=='eat'?{L:.22,R:-.3}:null,fy:0});
  this.torso(C);this.fkArms(C);return land}
 // dragging itself along the ground with its arms
 crawl(dt,spd,look){const t=this.t,b=this.b;if(spd>.02)this.phase+=dt*.9;const f=this.phase,a=Math.sin(TAU*f),hp=b.hips;this.fallT=1;
  const C=this.spring(dt,{spineX:-.18,spineY:.12*a,spineZ:0,chestX:-.22,chestY:.16*a,neckX:-.5,headX:-.55,headY:look*.6,headZ:.3*this.tilt,jaw:.5+.3*Math.sin(t*4),
   aLx:-2.15-.65*a,aRx:-2.15+.65*a,aLz:.25,aRz:-.25,fL:-.75+.6*a,fR:-.75-.6*a,hL:.3,hR:.3});
  hp.position.set(.02*a,.17+.015*Math.abs(a),0);hp.rotation.set(1.42,0,.07*a);hp.updateMatrix();m1.copy(hp.matrix).invert();
  for(const k of['L','R']){const L=this.leg[k];this.solveLeg(L,L.s*.13,.07,-.86+.05*(k=='L'?a:-a),1.3,m1)}this.torso(C);this.fkArms(C);return false}
 // going down, lying there, or (back=1) getting up again. e: 0 standing .. 1 flat on the ground
 fallen(dt,dir,e,up){const b=this.b,hp=b.hips,h0=hp.userData.r,g=up?ss(0,1,e):e*e*(3-2*e),g2=clamp(e*1.6-.6,0,1),buck=Math.sin(Math.PI*Math.min(1,e*1.4));
  const C=this.spring(dt,{spineX:-.1*dir*g+.3*buck,spineY:.2*g*this.tilt,spineZ:.25*g*this.tilt,chestX:-.12*dir*g+.2*buck,chestY:0,neckX:-.15*g,headX:(dir>0?-.25:.2)*g,headY:.7*g*(this.tilt>0?1:-1),headZ:0,jaw:.5,
   aLx:lerp(.1,dir>0?-.5:-2.4,g),aRx:lerp(.1,dir>0?-.3:-2.0,g),aLz:lerp(-.1,-1.05,g2),aRz:lerp(.1,.8,g2),fL:-.5*g,fR:-.9*g,hL:.3,hR:.3});
  hp.position.set(0,lerp(h0.y-.08,.13,g)-.12*buck*(1-g),-dir*.55*g);hp.rotation.set(dir>0?-1.5*g:1.5*g,.25*g*this.tilt,0);hp.updateMatrix();m1.copy(hp.matrix).invert();
  for(const k of['L','R']){const L=this.leg[k];this.solveLeg(L,L.s*(.11+.1*g2),.085,(dir>0?.2:-.3)*g+dir*(k=='L'?.35:.2)*g2,dir>0?-.9*g2:1.2*g2,m1)}this.torso(C);this.fkArms(C);return false}}

// the faces: shared shapes and paints for eyes, teeth and hair
export function faceKit(){const eye=c=>new THREE.MeshStandardMaterial(c);
 return{eyeGeo:new THREE.SphereGeometry(.0125,12,9),toothGeo:new THREE.ConeGeometry(.0034,.01,5),tooth:new THREE.MeshStandardMaterial({color:'#9a8a5c',roughness:.35}),hair:new THREE.MeshStandardMaterial({color:'#050404',roughness:.62,side:THREE.DoubleSide}),
  eye:{live:eye({color:'#1a1512',roughness:.15}),dead:eye({color:'#8f927f',roughness:.2,emissive:'#3a3c33',emissiveIntensity:.14}),glint:eye({color:'#c9cbb8',roughness:.2,emissive:'#b9bca4',emissiveIntensity:.4})}}}
