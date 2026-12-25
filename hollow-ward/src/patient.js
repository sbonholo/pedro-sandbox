// The patient in the wheelchair. It sits facing the wall and does nothing. One time, it turns its head.
// Only the figure is here; the chair itself is furniture in level.js. Local frame: +z is the way the chair faces.
import * as THREE from 'three';
import {lit} from './level.js';
import {kit,V} from './kit.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,rand=(a,b)=>a+Math.random()*(b-a);
// a thin body in a hospital gown: stained cloth, grey skin
const gown=(x,y,z)=>{const n=Math.sin(x*47+y*13)*Math.sin(y*39+z*29)+.5*Math.sin(x*90+z*70);return n>1.05?[.035,.02,.012]:y<.72&&n>.6?[.05,.05,.04]:Math.sin(x*150)*Math.sin(y*150+z*150)>.8?[.03,.05,.055]:[.05,.082,.085]},SKIN=[.105,.09,.08];
const skin=(x,y,z)=>{const n=Math.sin(x*130+y*70)*Math.sin(z*110+y*50);return n>.72?[.07,.068,.08]:SKIN};
function bodyGeo(){const k=kit();
 k.ball(V(0,.63,-.05),V(.17,.11,.16),gown,14).ball(V(0,.8,-.1),V(.155,.17,.115),gown,14).ball(V(0,.99,-.13),V(.165,.17,.11),gown,16,[.22,0,0]);        // hips, belly, a bent back
 for(const s of[1,-1]){k.ball(V(s*.17,1.09,-.1),V(.062,.055,.06),gown,10).limb(V(s*.19,1.08,-.1),V(s*.245,.86,-.03),.05,.043,gown).limb(V(s*.245,.86,-.03),V(s*.245,.8,.02),.043,.036,gown)   // shoulder, sleeve
   .limb(V(s*.245,.8,.02),V(s*.24,.705,.22),.03,.024,skin,7).ball(V(s*.24,.695,.27),V(.034,.017,.05),skin,8);for(let f=0;f<4;f++)k.limb(V(s*.24+(f-1.5)*.014,.693,.31),V(s*.24+(f-1.5)*.016,.64,.335),.0075,.006,skin,5)   // arm on the armrest, fingers over the end
   k.limb(V(s*.09,.6,-.02),V(s*.1,.585,.34),.08,.062,gown,9).ball(V(s*.1,.575,.37),V(.058,.055,.058),skin,9).limb(V(s*.1,.56,.39),V(s*.1,.17,.435),.043,.03,skin,8).ball(V(s*.1,.135,.5),V(.04,.028,.098),skin,8)} // thigh, knee, shin, foot
 k.box(V(0,.56,.2),V(.36,.02,.36),gown).limb(V(0,1.12,-.105),V(0,1.22,-.08),.05,.043,skin,8);return k.geo()}        // the gown over the knees, the neck
// the head, with its neck joint at 0,0,0. Bald, with a few hairs, pits for eyes and a mouth hanging open.
function headGeo(){const k=kit(),face=(x,y,z)=>{if(z>.02){const e=Math.min(Math.hypot(Math.abs(x)-.031,y-.118),Math.hypot(Math.abs(x)-.031,y-.11));if(e<.02)return[.004,.003,.003];if(e<.031)return[.035,.025,.028];if(Math.hypot(x*1.1,(y-.03)*1.7)<.026)return[.008,.004,.004]}return skin(x,y,z)};
 k.ball(V(0,.115,.015),V(.082,.1,.098),face,20).ball(V(0,.045,.045),V(.062,.062,.068),face,16).ball(V(0,.078,.112),V(.013,.02,.016),skin,8);for(const s of[1,-1])k.ball(V(s*.083,.1,.01),V(.012,.028,.02),skin,7);
 for(let i=0;i<230;i++){const a=rand(-2.55,2.55),h=rand(.1,.2),w=Math.sqrt(Math.max(.05,1-((h-.115)/.1)**2)),p=V(Math.sin(a)*.08*w,h,-Math.cos(a)*.096*w+.015),m=p.clone().add(V(Math.sin(a)*.02,-rand(.05,.1),-Math.cos(a)*.03)),c=Math.random()<.2?[.05,.05,.048]:[.012,.012,.012];k.limb(p,m,.0034,.003,c,3).limb(m,m.clone().add(V(rand(-.012,.012),-rand(.08,.24),rand(-.012,.012))),.003,.001,c,3)}return k.geo()}
export class Patient{
 constructor(parent){const mk=o=>lit(new THREE.MeshStandardMaterial({vertexColors:true,...o}),{grime:.3,ao:0});const root=this.root=new THREE.Group(),up=this.up=new THREE.Group(),head=this.head=new THREE.Group();
  const add=(g,m,p)=>{const x=new THREE.Mesh(g,m);x.castShadow=x.receiveShadow=true;p.add(x);return x};add(bodyGeo(),mk({roughness:.85}),up);head.position.set(0,1.215,-.08);add(headGeo(),mk({roughness:.6}),head);
  // two small wet glints deep in the eye pits. You only see them when it is looking at you.
  const em=new THREE.MeshBasicMaterial({color:'#8f9a94'});this.eyes=[1,-1].map(s=>{const e=new THREE.Mesh(new THREE.SphereGeometry(.0055,6,5),em);e.position.set(s*.031,.114,.098);head.add(e);return e});
  up.add(head);root.add(up);parent.add(root);this.turn=0;this.aim=0;this.set(0,0,0)}
 put(x,z,ry){this.root.position.set(x,0,z);this.root.rotation.y=ry;this.ry=ry;this.x=x;this.z=z}
 // where a point is, seen from the chair: the angle round from straight ahead
 angle(px,pz){const dx=px-this.x,dz=pz-this.z,c=Math.cos(this.ry),s=Math.sin(this.ry);return Math.atan2(dx*c-dz*s,dx*s+dz*c)}
 // k = how far the head has come round (0 = hanging, facing the wall; 1 = looking at you). a = the angle to you. j = a shiver
 set(k,a,j){const e=k*k*(3-2*k),y=clamp(a,-2.75,2.75)*e;this.head.rotation.set(.42*(1-e)-.06*e+j*.05,y*.92,j*.06,'YXZ');this.up.rotation.y=y*.08;for(const q of this.eyes)q.visible=e>.5}
 gone(g){this.up.visible=!g}}
