// How a friend looks in the game: a person with a jacket and a backpack in their own colour, a flashlight in the
// right hand, a weapon in the left, and their name above. One skinned mesh, so it costs one draw call.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {lit} from './level.js';
export const COLORS=['#e8a13a','#58b5e0','#d86a9a','#7cc96a','#b08be6','#e0624e'];
const HAIR=['#2a1c14','#0f0d0c','#5a3a20','#7a5a34','#1c1512','#40281a'],SKIN=['#a87a5c','#70482f','#b98c70','#8a5d3f','#573826','#ad8064'];
// name, parent, where the joint is (standing, arms down, looking toward -z)
const BN=[['hips',-1,0,.92,0],['spine',0,0,1.04,0],['head',1,0,1.52,0],['upL',1,-.2,1.42,0],['foL',3,-.215,1.15,0],['upR',1,.2,1.42,0],['foR',5,.215,1.15,0],['thL',0,-.085,.9,0],['shL',7,-.085,.5,0],['thR',0,.085,.9,0],['shR',9,.085,.5,0]];
const cl=(x,a,b)=>x<a?a:x>b?b:x,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function body(ci){const parts=[],col=new THREE.Color(),jacket='#'+new THREE.Color(COLORS[ci]).multiplyScalar(.27).lerp(new THREE.Color('#20262a'),.12).getHexString(),pants='#242a32',shoe='#17181a',skin=SKIN[ci],hair=HAIR[ci],dark='#22262a';
 const add=(g,c,bone,x=0,y=0,z=0,o={})=>{if(o.s)g.scale(...o.s);if(o.r)g.rotateX(o.r);g.translate(x,y,z);const n=g.attributes.position.count,C=new Float32Array(n*3),I=new Uint16Array(n*4),W=new Float32Array(n*4);col.set(c);const b=BN.findIndex(q=>q[0]==bone);
  for(let i=0;i<n;i++){C[i*3]=col.r;C[i*3+1]=col.g;C[i*3+2]=col.b;let w=1;if(bone=='spine'){w=cl((g.attributes.position.getY(i)-.95)/.16,0,1)}I[i*4]=b;I[i*4+1]=0;W[i*4]=w;W[i*4+1]=1-w}
  g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('skinIndex',new THREE.BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4));parts.push(g)};
 const lathe=p=>new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),20),ball=(r,a=16,b=12)=>new THREE.SphereGeometry(r,a,b),cap=(r,l)=>new THREE.CapsuleGeometry(r,l,5,12);
 add(lathe([[.001,.81],[.12,.82],[.155,.9],[.15,.99]]),pants,'hips',0,0,0,{s:[1,1,.72]});
 add(lathe([[.15,.9],[.17,.905],[.165,.97],[.158,1.06],[.172,1.18],[.19,1.31],[.182,1.39],[.13,1.455],[.07,1.49],[.05,1.49]]),jacket,'spine',0,0,0,{s:[1,1,.68]});
 add(new THREE.TorusGeometry(.085,.036,8,18).rotateX(Math.PI/2),jacket,'spine',0,1.482,.012,{s:[1.05,.8,1]});                       // hood
 add(new THREE.BoxGeometry(.012,.5,.012),dark,'spine',0,1.18,-.126);                                                             // zip
 add(new THREE.BoxGeometry(.27,.34,.13,2,2,2),dark,'spine',0,1.24,.18);add(new THREE.BoxGeometry(.2,.15,.05),jacket,'spine',0,1.18,.262);add(new THREE.BoxGeometry(.275,.03,.135),'#a9b0a0','spine',0,1.33,.18); // backpack
 for(const s of[-1,1])add(new THREE.BoxGeometry(.035,.3,.02),dark,'spine',s*.095,1.29,-.118);
 add(new THREE.CylinderGeometry(.046,.052,.13,12),skin,'head',0,1.53,.004);
 add(ball(.105,20,16),skin,'head',0,1.645,0,{s:[.84,1.12,.96]});add(ball(.066),skin,'head',0,1.578,-.03,{s:[.95,.8,.95]});add(ball(.016,8,6),skin,'head',0,1.632,-.103,{s:[.9,1.3,1.1]});
 add(new THREE.SphereGeometry(.113,20,12,0,Math.PI*2,0,Math.PI*.56),hair,'head',0,1.658,.012,{s:[.88,1.12,1],r:.38});
 for(const s of[-1,1]){add(ball(.02,8,6),skin,'head',s*.09,1.635,.004,{s:[.5,1.2,.9]});add(ball(.0145,10,8),'#e8e6de','head',s*.034,1.653,-.086);add(ball(.0075,8,6),'#15110e','head',s*.034,1.653,-.0965);add(new THREE.BoxGeometry(.032,.006,.01),hair,'head',s*.035,1.677,-.095);
  const L=s<0?'L':'R';add(ball(.062,12,10),jacket,'up'+L,s*.198,1.405,0);add(cap(.05,.2),jacket,'up'+L,s*.21,1.28,0);add(cap(.042,.19),jacket,'fo'+L,s*.215,1.04,0);add(new THREE.CylinderGeometry(.045,.045,.03,12),dark,'fo'+L,s*.215,.925,0);add(ball(.042,12,10),skin,'fo'+L,s*.215,.88,0,{s:[.8,1.15,1]});
  add(cap(.074,.28),pants,'th'+L,s*.085,.69,0);add(cap(.056,.3),pants,'sh'+L,s*.085,.3,.004);add(ball(.06,14,10),shoe,'sh'+L,s*.085,.055,-.045,{s:[.85,.8,2]})}
 const g=mergeGeometries(parts);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),1.9);return g}
function tag(name,color){const c=document.createElement('canvas');c.width=320;c.height=72;const g=c.getContext('2d');g.font='700 46px "Barlow Condensed",sans-serif';g.textBaseline='middle';const w=Math.min(290,g.measureText(name).width),x=160-(w+34)/2;g.shadowColor='#000';g.shadowBlur=10;g.fillStyle=color;g.beginPath();g.arc(x+10,37,10,0,7);g.fill();g.fillStyle='#fff';g.fillText(name,x+34,38,290);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false,opacity:.9}));s.scale.set(.98,.22,1);return s}
const bodies=[];
// folds in the clothes: a bumpy surface that sticks to the body, not to the room
function cloth(m){const base=m.onBeforeCompile;m.onBeforeCompile=s=>{base(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <normal_pars_fragment>','#include <normal_pars_fragment>\nvarying vec3 vO;float fH(){float a=atan(vO.x,vO.z)*.16;return texture2D(uNoise,vec2(a*2.+vO.y*.5,vO.y*.9)).r*.75+texture2D(uNoise,vec2(a*7.,vO.y*5.)).g*.25;}')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float h=fH();float am=vO.y>1.5?.006:.034;diffuseColor.rgb*=vO.y>1.5?1.:.62+.72*h;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),A=cross(py,normal),B=cross(normal,px);float dt=dot(px,A);vec3 g=sign(dt)*(dFdx(h)*A+dFdy(h)*B)*am;normal=normalize(abs(dt)*normal-g);}`)};m.customProgramCacheKey=()=>'friend';return m}
export class Friend{
 constructor(scene,name,ci,glow,weapon){this.scene=scene;this.weapon=weapon;this.root=new THREE.Group();this.root.rotation.order='YXZ';this.b={};const bones=BN.map(([n,p,x,y,z])=>{const b=new THREE.Bone();b.name=n;const q=p<0?[0,0,0]:BN[p].slice(2);b.position.set(x-q[0],y-q[1],z-q[2]);this.b[n]=b;return b});BN.forEach(([,p],i)=>{if(p>=0)bones[p].add(bones[i])});
  this.mat=cloth(lit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86}),{grime:0,ao:0}));const m=this.mesh=new THREE.SkinnedMesh(bodies[ci]||(bodies[ci]=body(ci)),this.mat);m.add(bones[0]);m.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),1.9);m.castShadow=m.receiveShadow=true;this.root.add(m);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(bones));
  const h=this.torch=new THREE.Group();h.position.set(0,-.29,-.01);const tm=lit(new THREE.MeshStandardMaterial({color:'#2b3032',roughness:.4,metalness:.5}),{grime:0,ao:0}),b1=new THREE.Mesh(new THREE.CylinderGeometry(.019,.019,.16,12),tm),b2=new THREE.Mesh(new THREE.CylinderGeometry(.022,.034,.05,14),tm);b1.position.y=-.03;b2.position.y=-.125;this.lens=new THREE.Mesh(new THREE.CircleGeometry(.031,18).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(5,4.6,3.8),side:THREE.DoubleSide}));this.lens.position.y=-.151;h.add(b1,b2,this.lens);this.b.foR.add(h);
  this.glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:'#ffe9c4',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));this.glow.position.y=-.17;h.add(this.glow);
  this.tag=tag(name,COLORS[ci]);this.root.add(this.tag);this.hand=new THREE.Group();this.hand.position.set(0,-.28,0);this.b.foL.add(this.hand);this.wt=0;this.ph=0;this.fall=0;this.sw=0;this.yaw=0;this.pt=0;this.x=this.z=null;scene.add(this.root)}
 hold(t){if(t===this.wt)return;this.wt=t;this.hand.clear();if(t){const w=this.weapon(t);w.rotation.z=-Math.PI/2+.5;w.traverse(o=>o.castShadow=true);this.hand.add(w)}}
 // q: { sx, sz: where they are now (already smoothed), yaw, pitch, hidden, dead, light, swing, run }. Returns true when a foot lands.
 update(dt,q,cam){const r=this.root,b=this.b;if(this.x===null||Math.hypot(q.sx-this.x,q.sz-this.z)>3){this.x=q.sx;this.z=q.sz;this.yaw=q.yaw;this.fall=q.dead?this.fall:0}
  const v=Math.hypot(q.sx-this.x,q.sz-this.z)/Math.max(dt,.004);this.x=q.sx;this.z=q.sz;this.v=(this.v||0)+(Math.min(v,6)-(this.v||0))*Math.min(1,dt*9);const k=Math.min(1,dt*12);this.yaw+=wrap(q.yaw-this.yaw)*k;this.pt+=(q.pitch-this.pt)*k;
  r.visible=!q.hidden;this.fall+=((q.dead?1:0)-this.fall)*Math.min(1,dt*(q.dead?5:20));r.position.set(this.x,this.fall*.16,this.z);r.rotation.set(this.fall*1.45,this.yaw,0);
  const run=cl((this.v-2.6)/1.8,0,1),mv=cl(this.v/1.6,0,1)*(1-this.fall);const op=this.ph;this.ph+=this.v*dt*(4.2-run*1.1);const s=Math.sin(this.ph),c=Math.cos(this.ph),A=(.42+run*.34)*mv;
  b.thL.rotation.x=s*A+run*.12*mv;b.thR.rotation.x=-s*A+run*.12*mv;b.shL.rotation.x=-(Math.max(0,c)*(.7+run*.7)+.06)*mv;b.shR.rotation.x=-(Math.max(0,-c)*(.7+run*.7)+.06)*mv;b.hips.position.y=.92-.025*mv*(1-Math.cos(this.ph*2))*.5;
  b.spine.rotation.set(-(.05+run*.16)*mv+this.pt*.12,s*.09*mv,0);b.head.rotation.set(this.pt*.6,0,0);
  this.sw=q.swing?Math.min(1,this.sw+dt*7):Math.max(0,this.sw-dt*4);const w=this.wt?1:0;
  b.upL.rotation.set((1-w)*-s*A*.9+w*(.25+this.sw*.9),0,-.06);b.foL.rotation.set((1-w)*(.2+run*.9*mv)+w*(.95-this.sw*.35),0,0);
  if(q.light){b.upR.rotation.set(.5+this.pt*.6,0,.04);b.foR.rotation.set(1.02+this.pt*.4,0,-.05)}else{b.upR.rotation.set(s*A*.9,0,.06);b.foR.rotation.set(.25+run*.9*mv,0,0)}
  this.lens.visible=this.glow.visible=q.light&&!q.dead;const dx=cam.position.x-this.x,dz=cam.position.z-this.z,d=Math.hypot(dx,dz)||1,face=(dx*-Math.sin(this.yaw)+dz*-Math.cos(this.yaw))/d;this.glow.scale.setScalar(.12+Math.max(0,face)**6*.75);this.glow.material.opacity=.25+Math.max(0,face)**4*.55;
  const ts=cl(d/4.2,.8,2.8);this.tag.position.set(0,this.fall>.5?.7:1.93+ts*.03,0);this.tag.scale.set(.98*ts,.22*ts,1);this.tag.visible=d>.6;
  return mv>.4&&Math.floor(op/Math.PI)!=Math.floor(this.ph/Math.PI)}
 dispose(){this.scene.remove(this.root);this.tag.material.map.dispose();this.tag.material.dispose();this.glow.material.dispose();this.mat.dispose()}}
