import * as T from 'three';
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RAD} from './logic.js';
const PI=Math.PI;
export const flat=g=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);g.clearGroups?.();return g};
export const merge=a=>mergeGeometries(a.map(flat));
export const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);return g};
export const box=(w,h,d,r=.05)=>new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.01,h/2.01,d/2.01));
export const cyl=(r,h,s=16,r2=r)=>new T.CylinderGeometry(r2,r,h,s);
const cache={};
// curved slab hugging the tower, centred on +z, top at y=0
export function arc(hw,r0,r1,h,uvs=.5){const key=[hw.toFixed(2),r0,r1,h,uvs].join();if(cache[key])return cache[key].clone();
 const a=hw/RAD,n=Math.max(4,Math.ceil(hw*4)),s=new T.Shape(),b=.06;for(let i=0;i<=n;i++){const t=-a+2*a*i/n;s[i?'lineTo':'moveTo'](Math.sin(t)*r1,-Math.cos(t)*r1)}for(let i=n;i>=0;i--){const t=-a+2*a*i/n;s.lineTo(Math.sin(t)*r0,-Math.cos(t)*r0)}
 const g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:3,curveSegments:1});g.rotateX(-PI/2);g.translate(0,-(h-b),0);
 const p=g.attributes.position,N=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getZ(i));u.setXY(i,Math.atan2(p.getX(i),p.getZ(i))*RAD*uvs,Math.abs(N.getY(i))>.5?r*uvs:p.getY(i)*uvs)}
 cache[key]=toCreasedNormals(flat(g),.75);return cache[key].clone()}
export function cog(r,teeth,d,hole=.3,spokes=5){const s=new T.Shape(),n=teeth;for(let i=0;i<n;i++){const a=i/n*2*PI,w=2*PI/n;for(const[f,R]of[[0,r*.86],[.22,r*.86],[.34,r],[.62,r],[.76,r*.86]])s[(i||f)?'lineTo':'moveTo'](Math.cos(a+f*w)*R,Math.sin(a+f*w)*R)}s.closePath();
 const h=new T.Path();h.absarc(0,0,r*hole*.4,0,2*PI,true);s.holes.push(h);
 for(let i=0;i<spokes;i++){const a=i/spokes*2*PI,w=PI/spokes*.68,p=new T.Path(),q=r*.36,o=r*.7;p.absarc(0,0,o,a-w,a+w,false);p.absarc(0,0,q,a+w*.75,a-w*.75,true);p.closePath();s.holes.push(p)}
 const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.06,bevelSize:.05,bevelSegments:3,curveSegments:10});g.translate(0,0,-d/2);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.25,u.getY(i)*.25);return toCreasedNormals(flat(g),.75)}
// wrap detail textures around any shape at real size, so nothing looks stretched
const wrapUV=(g,k)=>{const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;if(!U||g.userData.uv)return g;g.userData.uv=1;for(let i=0;i<P.count;i++){const x=Math.abs(N.getX(i)),y=Math.abs(N.getY(i)),z=Math.abs(N.getZ(i)),X=P.getX(i),Y=P.getY(i),Z=P.getZ(i);if(y>x&&y>z)U.setXY(i,X*k,Z*k);else if(x>z)U.setXY(i,Z*k,Y*k);else U.setXY(i,X*k,Y*k)}return g};
export const mesh=(...a)=>M(...a);
const M=(g,m,sh=1)=>{if(m.userData.box)wrapUV(g,m.userData.box);const o=new T.Mesh(g,m);o.castShadow=!!(sh&1);o.receiveShadow=true;return o};
const strut=(x,h=1.1)=>{const s=new T.Shape();s.moveTo(6.5,-.2);s.lineTo(10.4,-.2);s.lineTo(10.4,-.34);s.lineTo(6.5,-h-.25);s.closePath();const k=new T.Path();k.moveTo(6.9,-.4);k.lineTo(9.2,-.4);k.lineTo(6.9,-h+.1);k.closePath();s.holes.push(k);const g=new T.ExtrudeGeometry(s,{depth:.14,bevelEnabled:false});g.rotateY(-PI/2);g.translate(.07,0,0);g.rotateY(x/RAD);return flat(g)};
const R0=7.6,R1=10.8;
const inkM=new T.MeshBasicMaterial({color:0x24161c,side:T.BackSide});
// thick cartoon outline: a slightly fatter dark shell behind the mesh
export const inks=[];
export function ink(mesh,th=.05){const g=mesh.geometry,P=g.attributes.position,N=g.attributes.normal,map=new Map(),key=i=>Math.round(P.getX(i)*300)+','+Math.round(P.getY(i)*300)+','+Math.round(P.getZ(i)*300);
 for(let i=0;i<P.count;i++){const k=key(i);let a=map.get(k);if(!a)map.set(k,a=[0,0,0]);a[0]+=N.getX(i);a[1]+=N.getY(i);a[2]+=N.getZ(i)}
 const o=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){const a=map.get(key(i)),l=Math.hypot(...a)||1;o[i*3]=P.getX(i)+a[0]/l*th;o[i*3+1]=P.getY(i)+a[1]/l*th;o[i*3+2]=P.getZ(i)+a[2]/l*th}
 const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(o,3));if(g.index)q.setIndex(g.index);const s=new T.Mesh(q,inkM);s.raycast=()=>{};mesh.add(s);inks.push(s);return s}
export const inkAll=(root,th,max=9000)=>{const a=[];root.traverse(o=>{if(o.isMesh&&o.castShadow&&o.geometry.attributes.position.count<max)a.push(o)});for(const o of a)ink(o,th);return root};
export function platform(p,m){return plat(p,m)}
function plat(p,m){
 const o=new T.Group(),w=p.w,k=p.k;const add=(g,mt,sh)=>{const q=M(g,mt,sh);o.add(q);return q};
 const deck=(mat=m.deck,front=m.edge)=>{add(arc(w,R0,R1-.14,.4,.62),mat);add(merge([arc(w+.04,R1-.16,R1+.04,.55,.25)]),front);const sx=w>1.5?[-w+.35,w-.35]:[0];add(merge(sx.map(x=>strut(x))),m.paint)};
 const rail=()=>{const a=[];const n=Math.max(1,Math.round(w/1.1));for(let i=-n;i<=n;i++){const t=i/n*(w-.1)/RAD;a.push(at(cyl(.035,.95,8),Math.sin(t)*7.8,.47,Math.cos(t)*7.8))}for(const y of[.5,.95]){const g=new T.TorusGeometry(7.8,.045,8,24,2*(w-.1)/RAD);g.rotateX(PI/2);g.rotateY(-PI/2+(w-.1)/RAD);g.translate(0,y,0);a.push(g)}add(merge(a),m.yellow)};
 switch(k){
 case'plate':case'ledge':deck();if(w>1.35)rail();break;
 case'check':case'finish':{deck(m.go,m.goE);rail();
  const l=add(merge([at(cyl(.09,1.9,10),-w+.45,.95,8.05),at(cyl(.2,.12,14),-w+.45,.06,8.05),at(box(.5,.34,.12),-w+.45,1.6,8.12)]),m.steel);
  o.lamp=add(at(new T.SphereGeometry(.2,18,14),-w+.45,2.02,8.05),m.lampOff.clone(),0);
  if(k==='finish'){add(merge([at(cyl(.62,1.5,26),1.3,.75,8.45),at(new T.SphereGeometry(.62,26,12,0,7,0,PI/2),1.3,1.5,8.45),at(cyl(.16,.6,14),1.3,2.3,8.45),at(cyl(.3,.75,20),1.3,2.85,8.45),at(new T.SphereGeometry(.3,18,10,0,7,0,PI/2),1.3,3.22,8.45)]),m.copper);add(merge([.25,1.25].map(y=>at(new T.TorusGeometry(.64,.06,8,30),1.3,y,8.45,PI/2)).concat(at(cyl(.34,.08,20),1.3,2.62,8.45))),m.brass);o.whistle=new T.Vector3(1.3,3.3,8.45)}break}
 case'belt':{const b=m.belt.clone();b.map=m.belt.map.clone();for(const k of['normalMap','roughnessMap']){b[k]=m.belt[k].clone();b[k].offset=b.map.offset;b[k].repeat=b.map.repeat}o.beltMap=b.map;const g=arc(w-.18,8,R1-.35,.16,.5);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,(u.getY(i)-4)/1.225);add(g,b);
  add(merge([arc(w,R1-.33,R1,.42,.25),arc(w,7.68,7.98,.42,.25)]),m.paint);const r=[];for(let i=0;i<=Math.round(w*2.2);i++){const t=(-w+.15+i*(2*w-.3)/Math.round(w*2.2))/RAD;const g=cyl(.14,2.7,12);g.rotateX(PI/2);g.translate(0,-.3,9.2);g.rotateY(t);r.push(g)}add(merge(r),m.steel);add(merge([strut(-w+.4),strut(w-.4)]),m.dark);
  add(at(box(.62,.4,.3),0,-.3,R1+.1),m.yellow);add(at(new T.SphereGeometry(.07,10,8),.16,-.3,R1+.26),p.belt>0===true?m.green:m.red,0);break}
 case'crate':add(at(new RoundedBoxGeometry(w*2,1.4,1.9,2,.05),0,-.7,9.2),m.wood);add(merge([arc(w+.25,R0,R1-.1,.2).translate(0,-1.4,0)]),m.deck);add(merge([strut(0)]).translate(0,-1.4,0),m.paint);break;
 case'crane':{add(at(new RoundedBoxGeometry(w*2,1.1,1.9,2,.05),0,-.55,9.2),m.wood);const c=[];for(const x of[-w+.1,w-.1]){for(const z of[8.35,10.05]){const g=cyl(.03,2.35,6),a=Math.atan2(x,1.9);g.rotateZ(a);g.rotateX((9.2-z)/2.2*.9);g.translate(x/2,.95,(z+9.2)/2);c.push(g)}}c.push(at(cyl(.045,7,8),0,5.4,9.2));c.push(at(box(.5,.45,.4),0,2.05,9.2));add(merge(c),m.steel);add(at(box(.7,.36,.5),0,2.1,9.2),m.yellow);break}
 case'lift':add(arc(w,R0+.5,R1-.16,.4,.62),m.deckHi);add(arc(w+.04,R1-.16,R1+.04,.55,.25),m.move);add(merge([at(box(1.2,.5,1.1),0,-.55,8.3),at(cyl(.32,.3,18),-.42,-.55,7.65,PI/2),at(cyl(.32,.3,18),.42,-.55,7.65,PI/2)]),m.yellow);break;
 case'piston':add(at(cyl(1.25,.34,34),0,-.17,9.2),m.deckHi);add(at(new T.TorusGeometry(1.25,.1,10,40),0,-.17,9.2,PI/2),m.move);add(at(cyl(.34,4.4,22),0,-2.5,9.2),m.chrome);break;
 case'crumble':{o.bits=[];for(let i=0;i<4;i++){const q=M(arc(w/4-.03,R0+.2,R1,.17).rotateY((-w+w/4+i*w/2)/RAD),m.rust);o.add(q);o.bits.push(q)}break}
 case'spring':{deck();const c=new T.Curve();c.getPoint=t=>new T.Vector3(Math.cos(t*PI*8)*.55,t*.55,Math.sin(t*PI*8)*.55);const s=add(new T.TubeGeometry(c,70,.07,8),m.chrome);s.position.set(0,-.52,9.2);const t=add(at(cyl(.95,.16,30),0,-.06,9.2),m.red2);o.coil=s;o.pad=t;o.remove(o.children[0]);add(arc(w,R0,R1-.16,.2).translate(0,-.52,0),m.deck);o.children[0].position.y=o.children[1].position.y=-.52;break}
 case'fan':{add(merge([at(new T.TorusGeometry(1.2,.13,12,40),0,-.1,9.2,PI/2)]),m.hazard);add(at(new T.CylinderGeometry(1.25,1,.7,30,1,true),0,-.45,9.2),m.paint2);const b=[];for(let i=0;i<5;i++){const g=box(1,.05,.42,.02);g.rotateX(.5);g.translate(.58,0,0);g.rotateY(i/5*2*PI);b.push(g)}b.push(cyl(.2,.24,16));const f=add(merge(b),m.steel);f.position.set(0,-.35,9.2);o.fan=f;const gr=[];for(const r of[.4,.8])gr.push(at(new T.TorusGeometry(r,.022,6,30),0,-.03,9.2,PI/2));for(let i=0;i<3;i++)gr.push(at(cyl(.022,2.4,6),0,-.03,9.2,PI/2,i*PI/3));add(merge(gr),m.dark,0);add(strut(0,1.4),m.paint);break}
 case'press':{deck(m.deck,m.hazard);const hw=1.15;add(merge([at(box(.3,4.7,.5),-hw-.28,2.35,8),at(box(.3,4.7,.5),hw+.28,2.35,8),at(box(2*hw+1.1,.8,2.5,.1),0,4.75,8.9)]),m.yellow);const h=new T.Group();h.add(M(at(box(2*hw,.75,2.3,.08),0,.42,9.15),m.steel));h.add(M(at(box(2*hw+.02,.2,2.32,.03),0,.13,9.15),m.hazard));h.add(M(merge([at(cyl(.26,4,18),-.5,2.6,9.1),at(cyl(.26,4,18),.5,2.6,9.1)]),m.chrome));o.add(h);o.head=h;o.warn=add(at(new T.SphereGeometry(.2,16,12),0,4.75,10.2),m.lampOff.clone(),0);break}
 case'saw':{deck(m.deck,m.hazard);add(arc(w-.45,9.1,9.3,.05).translate(0,.025,0),m.black,0);const s=M(sawGeo(),m.chrome);const g=new T.Group();s.position.set(0,.02,0);g.add(s);g.add(M(at(cyl(.16,.3,14),0,.02,0,PI/2),m.red2));o.add(g);o.saw=g;o.blade=s;break}
 case'wheel':add(at(new RoundedBoxGeometry(1.84,.24,2.1,2,.05),0,-.12,9.7),m.deckHi);add(at(box(1.86,.3,.14,.03),0,-.14,10.8),m.move);add(at(cyl(.13,2.6,14),0,-.32,9,PI/2),m.chrome);
  if(p.q===0){const g=new T.Group();g.add(M(cog(3.05,26,.4,.3,6).translate(0,0,8.1),m.copper));g.add(M(merge([at(cyl(.5,.8,26),0,0,8.1,PI/2),at(cyl(.22,3,16),0,0,7.2,PI/2)]),m.brass));o.cog=g}break}
 return o}
let sg;const sawGeo=()=>{if(sg)return sg;const s=new T.Shape(),n=18;for(let i=0;i<n;i++){const a=i/n*2*PI;s[i?'lineTo':'moveTo'](Math.cos(a)*.6,Math.sin(a)*.6);s.lineTo(Math.cos(a+.26)*.78,Math.sin(a+.26)*.78)}const h=new T.Path();h.absarc(0,0,.1,0,7,true);s.holes.push(h);return sg=flat(new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:true,bevelSize:.01,bevelThickness:.015,bevelSegments:1}))};
export function robot(m){
 const o=new T.Group(),b=new T.Group();o.add(b);const add=(par,g,mt)=>{const q=M(g,mt);par.add(q);return q};
 const body=new T.Group();b.add(body);body.position.y=.62;
 add(body,merge([at(new T.CapsuleGeometry(.27,.16,8,22),0,.12,0)]),m.bot);add(body,at(cyl(.285,.09,24),0,-.02,0),m.dark);add(body,merge([at(cyl(.09,.05,18),0,.17,.26,PI/2)]),m.brass);add(body,at(new T.TorusGeometry(.2,.035,10,26),0,.31,0,PI/2),m.brass);add(body,merge([at(new T.TorusGeometry(.105,.022,8,24),0,.17,.272),...[-1,1].flatMap(x=>[at(new T.SphereGeometry(.02,8,6),x*.15,.05,.24),at(new T.SphereGeometry(.02,8,6),x*.17,.27,.19)])]),m.steel);const heart=add(body,at(new T.SphereGeometry(.055,12,10),0,.17,.285),m.eye);
 add(body,at(box(.36,.36,.2,.07),0,.14,-.28),m.dark);const pack=add(body,cog(.17,9,.05,.3,4),m.brass);pack.position.set(0,.14,-.42);
 const head=new T.Group();head.position.y=.46;body.add(head);add(head,at(box(.6,.44,.5,.17),0,.24,0),m.bot);add(head,at(box(.5,.27,.1,.09),0,.23,.225),m.black);
 const eyes=new T.Group();head.add(eyes);eyes.position.set(0,.235,.278);for(const x of[-.11,.11])add(eyes,at(new T.CapsuleGeometry(.038,.055,6,12),x,0,0),m.eye);
 add(head,merge([at(new T.SphereGeometry(.335,28,12,0,7,0,PI/2),0,.37,-.01),at(cyl(.4,.045,30),0,.38,.035),at(box(.07,.05,.56,.02),0,.69,-.01)]),m.hat);add(head,at(cyl(.075,.07,16),0,.53,.31,PI/2),m.chrome);add(head,at(new T.SphereGeometry(.05,12,8),0,.53,.34),m.lampOn);
 add(head,at(new T.TorusGeometry(.07,.013,6,16,PI*.8),0,.15,.277,0,0,PI*1.1),m.eye);add(head,merge([at(cyl(.022,.24,8),.33,.42,-.02),at(new T.SphereGeometry(.045,12,10),.33,.56,-.02)]),m.red2);add(head,at(new T.TorusGeometry(.336,.026,8,30),0,.41,-.01,PI/2),m.dark);for(const x of[-.32,.32])add(head,at(cyl(.08,.07,16),x,.22,0,0,0,PI/2),m.brass);
 const limb=(x,y,l,foot)=>{const a=new T.Group();a.position.set(x,y,0);b.add(a);add(a,merge([new T.SphereGeometry(.085,12,10),at(cyl(.055,l,12),0,-l/2,0)]),m.steel);const c=new T.Group();c.position.y=-l;a.add(c);if(!foot)add(a,at(new T.SphereGeometry(.125,16,10,0,7,0,PI/2),0,.005,0),m.hat);else add(c,at(new T.SphereGeometry(.085,12,8),0,0,.035),m.brass);add(c,merge([new T.SphereGeometry(.07,12,10),at(cyl(.075,l*.8,12,.06),0,-l*.42,0)]),foot?m.bot:m.steel);add(c,foot?at(box(.2,.14,.32,.06),0,-l-.0,.05):at(new T.SphereGeometry(.105,14,12),0,-l,0),foot?m.dark:m.hat);return[a,c]};
 const L=limb(-.14,.54,.235,1),Rr=limb(.14,.54,.235,1),AL=limb(-.33,.86,.19),AR=limb(.33,.86,.19);
 return Object.assign(o,{b,body,head,eyes,L,R:Rr,AL,AR,pack,heart})}
export function foe(m){
 const o=new T.Group(),b=new T.Group();o.add(b);const add=(g,mt,par=b)=>{const q=M(g,mt);par.add(q);return q};
 add(at(new T.SphereGeometry(.46,26,16,0,7,0,PI/2).scale(1,1.05,1),0,.26,0),m.foe);add(at(cyl(.5,.14,26),0,.24,0),m.dark);
 add(merge([at(cyl(.15,.86,16),-.24,.15,0,PI/2),at(cyl(.15,.86,16),.24,.15,0,PI/2)]),m.dark);
 add(at(box(.66,.24,.12,.06),0,.46,.38,-.2),m.black);const e=add(merge([at(box(.17,.075,.05,.02),-.14,.47,.455,-.2,0,-.35),at(box(.17,.075,.05,.02),.14,.47,.455,-.2,0,.35)]),m.foeEye);e.castShadow=false;
 o.key=add(merge([at(cyl(.04,.3,8),0,.12,0),at(new T.TorusGeometry(.1,.04,8,18),-.1,.32,0),at(new T.TorusGeometry(.1,.04,8,18),.1,.32,0)]),m.brass);o.key.position.set(0,.68,-.05);
 o.b=b;return inkAll(o,.016)}
export function towerChunk(m,H){
 const g=new T.Group(),add=(a,mt)=>{const q=M(a,mt);g.add(q);return q},on=(geo,t,r,y)=>{geo.translate(0,y,r);geo.rotateY(t);return geo};
 const c=new T.CylinderGeometry(6.6,6.6,H,72,1,true);const u=c.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*5,u.getY(i)*1.5);c.translate(0,H/2,0);add(c,m.panel);
 const rings=[];for(const y of[0,6]){rings.push(at(new T.TorusGeometry(6.62,.17,10,90),0,y,0,PI/2));}add(merge(rings),m.paint2);
 const bolts=[];for(let i=0;i<40;i++)for(const y of[0,6])bolts.push(on(at(cyl(.09,.1,6),0,0,0,PI/2),i/40*2*PI,6.82,y));add(merge(bolts),m.steel);
 const cp=[],st=[];[.35,.62,2.1,3.3,3.55,5.1].forEach((t,i)=>{(i%3===1?st:cp).push(on(cyl(i%2?.13:.22,H,16),t,6.98,H/2));for(const y of[2.2,8.4])st.push(on(cyl(i%2?.2:.3,.2,16),t,6.98,y))});
 for(const[t,y]of[[1.2,3],[4.2,8.7]]){const q=new T.TorusGeometry(6.95,.15,12,40,1.2);q.rotateX(PI/2);q.rotateY(t);q.translate(0,y,0);cp.push(q)}add(merge(cp),m.copper);add(merge(st),m.steel);
 const fr=[],gl=[];for(const[t,y]of[[0,3],[1.6,9],[2.75,3.4],[4.4,3],[5.7,9.2]]){fr.push(on(new T.TorusGeometry(.62,.13,12,34),t,6.68,y));for(let i=0;i<8;i++)fr.push(on(at(cyl(.05,.12,6),Math.cos(i*PI/4)*.62,Math.sin(i*PI/4)*.62,0,PI/2),t,6.84,y));gl.push(on(new T.CircleGeometry(.56,26),t,6.7,y))}add(merge(fr),m.brass);const q=add(merge(gl),m.furnace);q.castShadow=false;
 const ga=[],gf=[];for(const[t,y]of[[.95,5],[1.12,5],[3,9],[5.4,4.4]]){ga.push(on(at(cyl(.26,.12,22),0,0,0,PI/2),t,6.75,y));gf.push(on(new T.CircleGeometry(.21,20),t,6.82,y))}add(merge(ga),m.brass);add(merge(gf),m.dial);
 g.cogs=[];for(const[t,y,r,n,s]of[[2.4,8.2,1.35,15,1],[2.7,9.3,.75,9,-1.67],[4.75,5.6,1.2,14,-1],[.0,8.2,1.5,17,.8]]){const h=new T.Group();h.rotation.y=t;const c=M(cog(r,n,.22),n%2?m.copper:m.steel);c.position.set(0,y,7);h.add(c);h.add(M(at(cyl(.2,.7,16),0,y,6.95,PI/2),m.brass));g.add(h);g.cogs.push([c,s])}
 return g}
export function hallChunk(m,H){
 const g=new T.Group(),add=(a,mt)=>{const q=M(a,mt,0);q.receiveShadow=false;g.add(q);return q},on=(geo,t,r,y)=>{geo.translate(0,y,r);geo.rotateY(t);return geo};
 const c=new T.CylinderGeometry(33,33,H,64,1,true);const u=c.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*8,u.getY(i));c.translate(0,H/2,0);add(c,m.wall);
 const A=[],P=[],C=[],Y=[],L=[];for(let i=0;i<8;i++){const t=i*PI/4;for(const x of[-.55,.55])A.push(on(box(.25,H,.9,.02).translate(x,0,0),t,31.6,H/2));A.push(on(box(1.1,H,.2,.02),t,31.6,H/2));for(let k=0;k<4;k++)A.push(on(box(2.6,.7,2.6,.05),t,31.2,k*6));}
 for(const y of[1.2,1.7]){A.push(at(new T.TorusGeometry(29.6,.09,6,96),0,y+1,0,PI/2))}A.push(at(new T.TorusGeometry(30.4,.6,4,96).scale(1,1,.35),0,1,0,PI/2));
 for(let i=0;i<48;i++)A.push(on(cyl(.06,1.7,6),i/48*2*PI,29.6,1.9));
 [.2,.27,1.4,2.2,2.28,3.0,3.9,4.6,4.68,5.6].forEach((t,i)=>P.push(on(cyl(i%2?.35:.55,H,14),t,30.6,H/2)));for(const[y,r]of[[13,.5],[14.3,.3]])P.push(at(new T.TorusGeometry(30.3,r,12,96),0,y,0,PI/2));
 for(let i=0;i<8;i++){const t=i*PI/4+.39;C.push(on(cyl(.03,7,6),t,27.5,H-3.5+i%3));Y.push(on(new T.CylinderGeometry(.25,1.05,.6,22,1,true),t,27.5,H-7.2+i%3));L.push(on(new T.SphereGeometry(.34,14,10),t,27.5,H-7.4+i%3))}
 add(merge(A),m.beam);add(merge(P),m.pipe);add(merge(C),m.dark);add(merge(Y),m.shade);add(merge(L),m.lampOn);
 g.cogs=[];for(const[t,y,r,n,s]of[[.8,8,4,24,.25],[2.4,15,5,30,-.2],[4,6,4.4,26,.22],[5.35,18,3.4,20,-.3]]){const h=new T.Group();h.rotation.y=t;const c=M(cog(r,n,.7,.3,6),m.beam2,0);c.position.set(0,y,29);h.add(c);g.add(h);g.cogs.push([c,s])}
 // hoists carrying crates
 g.hoists=[];for(let i=0;i<4;i++){const h=new T.Group();h.rotation.y=i*PI/2+.75;const r=new T.Mesh(cyl(.05,H,6).translate(0,H/2,28),m.dark);h.add(r);const cr=new T.Mesh(merge([box(2,1.6,2).translate(0,0,28)]),m.wood);h.add(cr);g.add(h);g.hoists.push([cr,i%2?1:-1,i*6])}
 return g}
export const goldGeo=()=>cog(.42,8,.16,.9,0);
export const boltGeo=()=>{const s=new T.Shape();for(let i=0;i<6;i++)s[i?'lineTo':'moveTo'](Math.cos(i*PI/3)*.27,Math.sin(i*PI/3)*.27);s.closePath();const h=new T.Path();h.absarc(0,0,.12,0,7,true);s.holes.push(h);const g=new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:14});g.translate(0,0,-.05);return flat(g)};
