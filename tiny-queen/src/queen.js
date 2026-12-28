import * as T from 'three';
import {part,merge,M,rim,patch} from './world.js';import {height} from './land.js';
import {Spring,damp,clamp,angDamp,R,smooth} from './util.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const BH=.66;
export class Queen{
 constructor(scene){this.pos=V();this.vel=V();this.yaw=0;this.pitch=0;this.air=false;this.vy=0;this.free=false;this.look=V();this.root=new T.Group();this.root.rotation.order='YXZ';scene.add(this.root);
  const S=new T.SphereGeometry(1,32,24),skin=(c,k)=>patch(new T.MeshPhysicalMaterial({color:c,roughness:.38,clearcoat:.7,clearcoatRoughness:.25,envMapIntensity:.9}),'skin'+k,{fo:rim('.55,.22,.2',2.6)});
  const pink=skin('#ee4f6b',1),deep=skin('#c9304f',1),gold=new T.MeshPhysicalMaterial({color:'#ffc02e',metalness:.55,roughness:.2,envMapIntensity:1.7,emissive:'#e08a00',emissiveIntensity:.6}),black=new T.MeshPhysicalMaterial({color:'#1d0f1c',roughness:.08,clearcoat:1}),white=new T.MeshBasicMaterial({color:'#fff'}),fluff=new T.MeshStandardMaterial({color:'#fffaf2',roughness:.95});
  const mk=(g,m,p,x=0,y=0,z=0,sx=1,sy=sx,sz=sx)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;p.add(o);return o};
  const G=(p,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);p.add(o);return o};
  this.body=G(this.root);mk(S,pink,this.body,0,0,0,.36,.33,.4);
  // fluffy royal collar
  const fl=[];for(let i=0;i<13;i++){const a=i/13*6.283;fl.push(part(new T.SphereGeometry(1,10,8),'#fff',M(Math.cos(a)*.33,.06+Math.sin(a)*.3,.24,.125)))}mk(merge(fl),fluff,this.body,0,0,0).rotation.x=-.25;
  // abdomen with gold bands
  this.abd=G(this.body,0,.02,-.3);const ab=mk(S,pink,this.abd,0,.1,-.55,.52,.48,.68);for(const [z,r] of [[-.28,.475],[-.58,.522],[-.86,.462]]){const t=mk(new T.TorusGeometry(1,.075,10,40),gold,this.abd,0,.1,z,r,r*.925,r)}mk(S,deep,this.abd,0,.1,-1.17,.17,.16,.15);
  // head
  this.neck=G(this.body,0,.2,.32);this.head=G(this.neck,0,.26,.24);mk(S,pink,this.head,0,0,0,.56,.5,.5);
  this.eyes=[];for(const s of [-1,1]){const e=G(this.head,s*.25,.03,.375);e.rotation.y=s*.42;const w=mk(S,white,e,0,0,0,.185,.225,.1);w.material=new T.MeshPhysicalMaterial({color:'#fff',roughness:.15,clearcoat:1});w.castShadow=false;const p=G(e,0,0,.045);mk(S,black,p,0,-.005,.02,.135,.17,.07);mk(S,white,p,-.045,.065,.082,.045,.05,.02);mk(S,white,p,.04,-.06,.082,.02);this.eyes.push({e,p});
   const lash=mk(new T.TorusGeometry(.2,.022,6,14,1.9),black,e,0,.03,.03);lash.rotation.z=.62;
   const ch=mk(S,new T.MeshStandardMaterial({color:'#ff9bb0',roughness:.8}),this.head,s*.4,-.16,.265,.1,.065,.04);ch.rotation.y=s*.9;ch.castShadow=false}
  const sm=mk(new T.TorusGeometry(.1,.022,8,16,Math.PI),black,this.head,0,-.13,.462);sm.rotation.z=Math.PI;sm.rotation.x=.25;sm.castShadow=false;
  // antennae
  this.ant=[];for(const s of [-1,1]){const a=G(this.head,s*.2,.4,.12);a.rotation.set(-.15,0,-s*.42);mk(new T.CapsuleGeometry(.032,.34,4,8),deep,a,0,.17,0);const b=G(a,0,.36,0);mk(new T.CapsuleGeometry(.027,.26,4,8),deep,b,0,.14,0);mk(S,gold,b,0,.32,0,.075);this.ant.push({a,b,s,sx:new Spring(0,90,7),sz:new Spring(0,90,7),s2:new Spring(0,60,5)})}
  // crown
  this.top=G(this.head,0,.44,-.06);this.crown=G(this.top,0,0,0);this.mats=[pink,deep];this.crown.rotation.x=-.14;const pts=[];for(let i=0;i<=40;i++)pts.push(i);const cg=new T.CylinderGeometry(.3,.245,.2,40,3,true),cp=cg.attributes.position;for(let i=0;i<cp.count;i++){const y=cp.getY(i);if(y>.02){const a=Math.atan2(cp.getZ(i),cp.getX(i)),k=Math.abs(Math.sin(a*2.5+.785));cp.setY(i,y+k**1.6*.2*(y/.1))}}cg.computeVertexNormals();const cm=gold.clone();cm.side=T.DoubleSide;mk(cg,cm,this.crown,0,.08,0);mk(new T.TorusGeometry(.25,.032,8,36),gold,this.crown,0,-.01,0).rotation.x=Math.PI/2;
  for(let i=0;i<5;i++){const a=(i+.5)*6.283/5+.314-.628;mk(S,gold,this.crown,Math.cos(a)*.305,.4,Math.sin(a)*.305,.04)}
  const gem=['#3fd0ff','#ff5fa8','#7dff8a','#ffe45f'];for(let i=0;i<8;i++){const a=i*.785;mk(new T.OctahedronGeometry(1,1),new T.MeshPhysicalMaterial({color:gem[i%4],roughness:.05,clearcoat:1,emissive:gem[i%4],emissiveIntensity:.35}),this.crown,Math.cos(a)*.268,.06,Math.sin(a)*.268,.04)}
  // wings
  this.wings=[];const wm=new T.MeshPhysicalMaterial({color:'#dff6ff',transparent:true,opacity:.5,roughness:.1,iridescence:1,iridescenceIOR:1.6,side:T.DoubleSide,depthWrite:false});for(const s of [-1,1]){const w=G(this.body,s*.12,.3,-.06);const m=mk(S,wm,w,s*.24,.02,-.42,.2,.012,.5);m.rotation.y=-s*.35;m.castShadow=false;this.wings.push({w,s})}
  // legs
  this.legs=[];const lg=new T.CylinderGeometry(.06,.085,1,10),l2=new T.CylinderGeometry(.036,.062,1,10);for(let i=0;i<6;i++){const s=i%2?1:-1,r=i>>1;const L={s,r,g:(r+(s>0?1:0))%2,hip:V(s*.25,-.08,[.24,.0,-.22][r]),rest:V(s*[.72,.92,.78][r],0,[.72,.02,-.66][r]),foot:V(),from:V(),to:V(),t:1,a:mk(lg,deep,scene),b:mk(l2,deep,scene),k:mk(S,deep,scene,0,0,0,.078),f:mk(S,black,scene,0,0,0,.075,.055,.075)};this.legs.push(L)}
  this.sq=new Spring(1,190,13);this.lean=new Spring(0,70,11);this.nod=new Spring(0,80,10);this.aY=new Spring(0,45,7);this.aP=new Spring(0,55,7);this.blink=2;this.phase=0;this.idle=0;this.m=new T.Matrix4();this.pv=V();this.wave=0;this.spin=0;this.size=1;this.sz=new Spring(1,60,9);this.hats={crown:this.crown};this.ty=0}
 dress(h,c1,c2,make){for(const k in this.hats)this.hats[k].visible=false;if(!this.hats[h]){this.hats[h]=make(h);this.top.add(this.hats[h])}this.hats[h].visible=true;this.mats[0].color.set(c1);this.mats[1].color.set(c2)}
 show(v){if(this.on===v)return;this.on=v;this.root.visible=v;for(const l of this.legs)for(const k of ['a','b','k','f'])l[k].visible=v}
 slim(){this.root.traverse(o=>{if(o.isMesh&&Math.max(o.scale.x,o.scale.y,o.scale.z)*(o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere)).radius<.13)o.castShadow=false})}
 reset(x,y,z,yaw=0){this.pos.set(x,y,z);this.vel.set(0,0,0);this.yaw=yaw;this.pitch=0;this.vy=0;this.air=false;this.free=false;this.updateMat();for(const l of this.legs){this.restPt(l,l.foot);l.t=1}}
 updateMat(){this.root.position.copy(this.pos);this.root.scale.setScalar(this.size);this.root.rotation.set(-this.pitch,this.yaw+this.spin,0);this.root.updateMatrix()}
 restPt(l,o){o.copy(l.rest).applyMatrix4(this.root.matrix);if(!this.free&&!this.air)o.y=height(o.x,o.z)+.04;else o.y+=.04;return o}
 update(dt,t){const sp=Math.hypot(this.vel.x,this.vel.z)+(this.climbSp||0);this.size=clamp(this.sz.step(this.big?2.1:1,dt),.6,2.6);const Z=this.size;this.updateMat();
  // body dynamics
  this.phase+=sp*dt*2.5;const mv=clamp(sp/6,0,1),bob=Math.sin(this.phase*2)*.05*mv+Math.sin(t*2.2)*.022*(1-mv);
  const sq=clamp(this.sq.step(1+(this.air?clamp(this.vy*.018,-.12,.2):0),dt),.5,1.5);const w=1/Math.sqrt(sq);this.body.scale.set(w,sq,w);
  this.body.position.y=BH+bob+(sq-1)*.35;
  const acc=(sp-(this.psp||0))/Math.max(dt,.001);this.psp=sp;let dy=(this.yaw-(this.pyaw??this.yaw))/Math.max(dt,.001);this.pyaw=this.yaw;dy=clamp(dy,-9,9);
  this.body.rotation.z=this.lean.step(clamp(-dy*.035*mv,-.3,.3),dt);this.body.rotation.x=this.nod.step(clamp(acc*.006,-.16,.16)+mv*.07+(this.air?-this.vy*.03:0),dt);
  // abdomen lag + head
  this.abd.rotation.y=clamp(this.aY.step(dy*.05,dt),-.6,.6)+Math.sin(this.phase)*.1*mv;this.abd.rotation.x=clamp(this.aP.step((this.air?this.vy*.05:0)+.06,dt),-.6,.6)+Math.sin(t*2.2+.5)*.03;
  const hy=clamp(this.headYaw||0,-.8,.8);this.neck.rotation.y=damp(this.neck.rotation.y,hy,7,dt);this.neck.rotation.z=damp(this.neck.rotation.z,this.wave?Math.sin(t*5)*.14:Math.sin(t*.9)*.05*(1-mv),7,dt);this.neck.rotation.x=damp(this.neck.rotation.x,(this.headPitch||0)-Math.sin(this.phase*2+.7)*.05*mv,10,dt);
  this.top.rotation.z=-this.body.rotation.z*.4;this.top.position.y=.44+clamp((1-sq)*.35,-.05,.16);
  for(const a of this.ant){a.a.rotation.x=-.15+a.sx.step(-acc*.012-mv*.22+(this.air?-this.vy*.05:0),dt)+Math.sin(t*2.4+a.s)*.07;a.a.rotation.z=-a.s*.42+a.sz.step(dy*.04,dt)+Math.sin(t*1.9+a.s*2)*.05;a.b.rotation.x=.5+a.s2.step(-a.sx.v*.05,dt)+Math.sin(t*3+a.s)*.1}
  this.blink-=dt;if(this.blink<-.13)this.blink=R(1.6,4.2);const bl=this.happy&&this.blink>0?1.08:this.blink<0?.12:1;for(const e of this.eyes){e.e.scale.y=damp(e.e.scale.y,bl,this.happy?12:45,dt);e.p.position.x=damp(e.p.position.x,hy*.035,8,dt)}
  const fl=this.air||this.flap;for(const g of this.wings){const f=fl?Math.sin(t*62)*.75+.35:Math.sin(t*2+1)*.05+.08+(mv*Math.sin(this.phase*4)*.06);g.w.rotation.z=g.s*f;g.w.rotation.y=damp(g.w.rotation.y,fl?g.s*.55:0,12,dt)}
  // legs: planted feet + two-bone IK
  const busy=[0,0];for(const l of this.legs)if(l.t<1)busy[l.g]++;const tmp=V(),H=V(),D=V(),P=V(),K=V(),up=V(0,1,0);const mb=new T.Matrix4().compose(V(0,this.body.position.y,0),new T.Quaternion().setFromEuler(this.body.rotation),V(1,1,1)).premultiply(this.root.matrix);
  const stepT=clamp(.17-sp*.009,.075,.17);
  for(const l of this.legs){this.restPt(l,tmp);
   if(this.kick>0&&l.r===0&&l.s===1&&!this.air){const k=1-this.kick/.22;tmp.set(.62-.25*k,1.5-.9*k*k,.1+1.25*k).applyMatrix4(this.root.matrix);l.foot.lerp(tmp,1-Math.exp(-38*dt));l.t=1}
   else if(this.air||this.carry){tmp.copy(l.rest);tmp.x*=.8;tmp.y=.12+Math.sin(t*14+l.r*2+l.s)*.06-(this.carry?.15:0);tmp.z*=.85;if(this.wave&&l.r===0){tmp.y=.9+Math.sin(t*12)*.18;tmp.x*=1.35}tmp.applyMatrix4(this.root.matrix);l.foot.lerp(tmp,1-Math.exp(-26*dt));l.foot.add(D.copy(this.pos).sub(this.pv).multiplyScalar(.6));l.t=1}
   else if(this.wave&&l.r===0&&l.s===1){tmp.set(.75+Math.sin(t*11)*.2,1.35,.55).applyMatrix4(this.root.matrix);l.foot.lerp(tmp,1-Math.exp(-14*dt));l.t=1}
   else{const lead=D.copy(this.vel).multiplyScalar(stepT*.75);if(this.climbDir)lead.addScaledVector(this.climbDir,(this.climbSp||0)*stepT*.75);tmp.add(lead);
    if(l.t>=1){const d=l.foot.distanceTo(tmp);if((d>(.3+mv*.12)*Z&&!busy[1-l.g])||d>1.25*Z||(sp<.4&&d>.12*Z&&!busy[1-l.g])){l.from.copy(l.foot);l.t=0;busy[l.g]++}}
    if(l.t<1){l.t=Math.min(1,l.t+dt/stepT);const e=l.t*l.t*(3-2*l.t);l.foot.lerpVectors(l.from,tmp,e);l.foot.y+=Math.sin(l.t*Math.PI)*(.2+.1*mv)*Z}}
   H.copy(l.hip).applyMatrix4(mb);D.copy(l.foot).sub(H);const A=.58*Z,B=.74*Z;let d=clamp(D.length(),.25*Z,A+B-.01);D.normalize();const f=K.copy(H).addScaledVector(D,d);l.f.position.copy(f);const al=(A*A-B*B+d*d)/(2*d),h=Math.sqrt(Math.max(0,A*A-al*al));
   P.set(l.s*.55,1,(1-l.r)*.12).transformDirection(this.root.matrix);P.addScaledVector(D,-P.dot(D)).normalize();const kn=tmp.copy(H).addScaledVector(D,al).addScaledVector(P,h);l.k.position.copy(kn);l.k.scale.setScalar(.078*Z);l.f.scale.set(.075*Z,.055*Z,.075*Z);
   const seg=(m,a,b)=>{m.position.copy(a).add(b).multiplyScalar(.5);const q=V().copy(a).sub(b),n=q.length();m.scale.set(Z,n,Z);m.quaternion.setFromUnitVectors(up,q.multiplyScalar(-1/n))};seg(l.a,H,kn);seg(l.b,kn,l.f.position)}
  this.pv.copy(this.pos);this.kick=Math.max(0,(this.kick||0)-dt)}
}
