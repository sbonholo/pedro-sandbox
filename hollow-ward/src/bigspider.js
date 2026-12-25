// The big spider. It waits round a corner. When you come round it, it rears up on its back legs, shrieks,
// and jumps at your face. It never hurts you. Every leg is placed each frame: hip, knee, ankle, foot.
import * as THREE from 'three';
import {lit} from './level.js';
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,D=Math.PI/180;
const Y=new THREE.Vector3(0,1,0),XA=new THREE.Vector3(1,0,0),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const FEM=.66,LOW=.98;                                   // leg bones: hip to knee, knee to foot
const HIPA=[36,70,106,142].map(a=>a*D),hip=(i,s)=>V(s*Math.sin(HIPA[i])*.2,-.005,.25+Math.cos(HIPA[i])*.23);
const DARK=[.021,.017,.015],RUST=[.17,.036,.013],hairCol=()=>Math.random()<.25?[.12,.05,.022]:[.042,.032,.027];

// a small kit that builds one mesh out of balls, limbs and hairs, coloured per corner
function kit(){const P=[],N=[],C=[],v=V(),nm=new THREE.Matrix3(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),one=V(1,1,1);
 const push=(geo,col)=>{const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,n=g.attributes.normal;nm.getNormalMatrix(M);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(M);P.push(v.x,v.y,v.z);const c=typeof col=='function'?col(v.x,v.y,v.z):col;C.push(c[0],c[1],c[2]);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z)}
  g.dispose();if(g!==geo)geo.dispose()};
 const k={
  ball(c,r,col,seg=16,rx=0){Q.setFromAxisAngle(XA,rx);M.compose(c,Q,r);push(new THREE.SphereGeometry(1,seg,Math.max(6,seg*.7|0)),col);return k},
  limb(a,b,r1,r2,col,seg=8){const d=b.clone().sub(a),l=d.length();Q.setFromUnitVectors(Y,d.clone().normalize());M.compose(a.clone().addScaledVector(d,.5),Q,one);push(new THREE.CylinderGeometry(r2,r1,l,seg,1),col);return k},
  hair(p,dir,len,r,col){Q.setFromUnitVectors(Y,dir);M.compose(p.clone().addScaledVector(dir,len*.5),Q,one);push(new THREE.ConeGeometry(r,len,3,1,true),col);return k},
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g}};return k}
// stiff hairs standing out of a limb
const fur=(k,a,b,r,n,len)=>{const ax=b.clone().sub(a),l=ax.length();ax.normalize();const u=(Math.abs(ax.y)<.9?V(0,1,0):V(1,0,0)).cross(ax).normalize(),w=ax.clone().cross(u);
 for(let i=0;i<n;i++){const an=rand(0,6.283),rad=u.clone().multiplyScalar(Math.cos(an)).addScaledVector(w,Math.sin(an));k.hair(a.clone().addScaledVector(ax,l*rand(.04,.96)).addScaledVector(rad,r*.8),rad.clone().addScaledVector(ax,rand(.3,1)).normalize(),len*rand(.6,1.4),rand(.004,.0075),hairCol())}};
// hairs all over a (tilted) egg shape
const pelt=(k,c,r,rx,n,lo,len,lean)=>{for(let i=0;i<n;i++){const th=rand(0,6.283),ph=Math.acos(rand(lo,1)),u=V(Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th)),p=V(u.x*r.x,u.y*r.y,u.z*r.z).multiplyScalar(.97).applyAxisAngle(XA,rx).add(c),nr=V(u.x/r.x,u.y/r.y,u.z/r.z).normalize().applyAxisAngle(XA,rx);
  k.hair(p,nr.addScaledVector(lean,.5).normalize(),len*rand(.5,1.5),rand(.005,.009),hairCol())}};

const AC=V(0,.1,-.4),AR=V(.3,.27,.42);
// the abdomen: fat, tilted up at the back, bone-pale marks on top and a red hourglass underneath. It hinges at the waist.
function abdoGeo(){const k=kit(),ac=AC,ar=AR;
 k.ball(ac,ar,(x,y,z)=>{const u=z-ac.z;if(y<ac.y-.13&&Math.abs(u)<.21&&Math.abs(x)<.03+Math.abs(u)*.6)return[.62,.03,.02];if(y>ac.y+.09&&Math.abs(x)<.2&&Math.sin(u*33+Math.abs(x)*27)>.5)return[.42,.34,.25];return DARK},24,.16);
 k.limb(V(0,.02,.06),V(0,.06,-.08),.08,.1,DARK,10);for(const s of[1,-1])k.limb(V(s*.045,.1,-.79),V(s*.07,.06,-.9),.03,.008,DARK,6); // waist, spinnerets
 pelt(k,ac,ar,.16,620,-.7,.11,V(0,.15,-1));return k.geo()}
function bodyGeo(){const k=kit();
 // the front half, with grooves that run out from the middle like spokes
 k.ball(V(0,.03,.25),V(.22,.13,.27),(x,y,z)=>{const a=Math.atan2(x,z-.2),r=Math.hypot(x,z-.2);return y>.06&&r>.06&&Math.sin(a*9)>.8?[.014,.011,.01]:y>.11?[.075,.048,.036]:DARK},22);
 k.ball(V(0,.085,.41),V(.145,.105,.13),DARK,18);                                    // the bump the eyes sit on
 k.ball(V(0,-.05,.22),V(.15,.05,.2),[.045,.016,.012],12);                               // chest plate
 k.ball(V(0,-.05,.435),V(.07,.05,.055),[.2,.012,.012],10);                            // mouth
 for(let i=0;i<4;i++)for(const s of[1,-1])k.ball(hip(i,s),V(.064,.056,.064),[.05,.018,.013],10);
 pelt(k,V(0,.03,.25),V(.22,.13,.27),0,150,-.1,.055,V(0,.3,-.6));pelt(k,V(0,.085,.41),V(.145,.105,.13),0,50,.2,.05,V(0,.6,-.4));return k.geo()}
function eyeGeo(){const k=kit(),c=[1,1,1];for(const s of[1,-1])for(const[x,y,z,r]of[[.047,.105,.518,.037],[.108,.088,.48,.027],[.04,.158,.468,.019],[.096,.14,.44,.017]])k.ball(V(s*x,y,z),V(r,r,r),c,12);return k.geo()}
function femurGeo(){const k=kit();k.limb(V(),V(0,.1,0),.046,.052,[.06,.02,.014]).limb(V(0,.1,0),V(0,FEM-.09,0),.052,.038,DARK).limb(V(0,FEM-.09,0),V(0,FEM,0),.04,.044,RUST).ball(V(0,FEM,0),V(.047,.047,.047),RUST,10);fur(k,V(0,.05,0),V(0,FEM-.03,0),.044,64,.11);return k.geo()}
// knee to foot, with the ankle bent out to one side so the leg has three parts
function lowGeo(){const k=kit(),A=V(.17,.5,0),F=V(0,LOW,0),m=t=>A.clone().lerp(F,t);k.limb(V(),V(.03,.09,0),.042,.037,RUST).limb(V(.03,.09,0),A,.037,.027,DARK).ball(A,V(.032,.032,.032),RUST,10).limb(A,m(.14),.03,.026,RUST).limb(m(.14),m(.8),.026,.014,DARK,7).limb(m(.8),F,.014,.002,[.012,.011,.011],6);
 fur(k,V(.02,.06,0),A,.034,50,.1);fur(k,A,m(.88),.022,46,.08);return k.geo()}
function chelGeo(){const k=kit(),b=V(0,-.2,.07);k.ball(V(0,-.02,.01),V(.064,.06,.064),[.04,.014,.011],10).limb(V(),b,.064,.052,(x,y)=>y<-.13?[.1,.018,.012]:[.04,.014,.011],9).ball(b,V(.052,.046,.052),[.1,.016,.012],9);fur(k,V(0,-.02,.03),b,.058,54,.085);return k.geo()}
function fangGeo(s){const k=kit(),p=[V(),V(-s*.012,-.075,.03),V(-s*.045,-.15,.036),V(-s*.092,-.215,.012)],r=[.031,.023,.013,.002];for(let i=0;i<3;i++){k.limb(p[i],p[i+1],r[i],r[i+1],i==2?[.34,.012,.01]:[.022,.018,.018],10);k.ball(p[i],V(r[i],r[i],r[i]),[.022,.018,.018],12)}return k.geo()}
function palpGeo(s){const k=kit(),a=V(s*.02,.04,.17),b=V(0,-.1,.31);k.limb(V(),a,.034,.028,DARK,7).ball(a,V(.03,.03,.03),RUST,8).limb(a,b,.028,.016,DARK,7).ball(b,V(.021,.021,.021),DARK,7);fur(k,V(),a,.03,12,.06);fur(k,a,b,.022,14,.055);return k.geo()}

// where the feet go. Standing over you on its back legs; and wrapped round your head.
const REAR=[[.5,1.98,.7],[1.06,1.56,.42],[1.02,0,-.2],[.62,0,-.86]],FACE=[[.36,.44,1.1],[.62,.17,1.1],[.62,-.15,1.1],[.38,-.42,1.05]],START=[[.7,0,1.0],[1.15,0,.5],[1.2,0,-.3],[.7,0,-1.1]];
const v1=V(),v2=V(),v3=V(),v4=V(),v5=V(),v6=V(),cf=V(),cu=V(),cr=V(),mb=new THREE.Matrix4(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion();
const aim=(m,from,to,pole)=>{v4.subVectors(to,from).normalize();v5.copy(pole).addScaledVector(v4,-pole.dot(v4)).normalize();v6.crossVectors(v5,v4);mb.makeBasis(v5,v4,v6);m.quaternion.setFromRotationMatrix(mb);m.position.copy(from)};

export class BigSpider{
 constructor(scene,glow){const self=this.uSelf={value:0};
  const mk=(o,key)=>{const m=lit(new THREE.MeshStandardMaterial(o),{grime:0,ao:0}),base=m.onBeforeCompile;m.onBeforeCompile=s=>{base(s);s.uniforms.uSelf=self;
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uSelf;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{float rim=pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),2.);reflectedLight.directDiffuse*=.62*(1.+rim*.6);reflectedLight.indirectDiffuse+=diffuseColor.rgb*uSelf*(1.+rim*2.);totalEmissiveRadiance*=pow(clamp(dot(geometryNormal,geometryViewDir),0.,1.),2.2);}')};m.customProgramCacheKey=()=>key;return m};
  const hairy=mk({vertexColors:true,roughness:.8},'bsp1'),gloss=mk({vertexColors:true,roughness:.16,metalness:.1},'bsp2'),eye=this.eyeM=mk({color:'#1a0000',roughness:.08,emissive:'#ff2a0c',emissiveIntensity:1},'bsp3');
  const root=this.root=new THREE.Group(),body=this.body=new THREE.Group();root.add(body);const add=(g,m,p=body)=>{const x=new THREE.Mesh(g,m);x.castShadow=true;x.frustumCulled=false;p.add(x);return x};
  add(bodyGeo(),hairy);add(eyeGeo(),eye);const ab=this.ab=new THREE.Group();ab.position.set(0,.04,-.03);body.add(ab);add(abdoGeo(),hairy,ab);const cg=chelGeo();
  this.ch=[1,-1].map(s=>{const g=new THREE.Group();g.position.set(s*.072,-.01,.44);body.add(g);add(cg,hairy,g);const f=new THREE.Group();f.position.set(0,-.2,.07);g.add(f);add(fangGeo(s),gloss,f);return{g,f,s}});
  this.pp=[1,-1].map(s=>{const g=new THREE.Group();g.position.set(s*.145,-.01,.42);body.add(g);add(palpGeo(s),hairy,g);return{g,s}});
  const fg=femurGeo(),lg=lowGeo();this.legs=[];for(let i=0;i<4;i++)for(const s of[1,-1])this.legs.push({i,s,hip:hip(i,s),a:add(fg,hairy,root),b:add(lg,hairy,root),ph:rand(0,6.28),H:V(),E:V()});
  this.glow=[1,-1].map(s=>{const q=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:'#ff3a14',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));q.scale.setScalar(.11);q.position.set(s*.047,.105,.565);body.add(q);return q});
  root.visible=false;scene.add(root);this.st='off';this.t=0;this.from=V()}
 // it drops from the ceiling (top) to the floor at x,z, looking at px,pz
 start(x,z,px,pz,top=2.9){this.top=top-.75;this.from.set(x,0,z);this.yaw=Math.atan2(px-x,pz-z);this.t=0;this.st='rear';this.root.visible=true;this.update(0,null)}
 hide(){this.root.visible=false;this.st='off'}
 // you walked right up to it: it jumps now
 jump(){if(this.st=='rear'&&this.t>.3)this.t=Math.max(this.t,.17+.48)}
 // one leg: hip H, foot F, and the side the knee sticks out to
 leg(L,F,pole){const H=L.H,d=v1.subVectors(F,H),len=clamp(d.length(),Math.abs(FEM-LOW)+.04,FEM+LOW-.02);d.normalize();const ca=(FEM*FEM+len*len-LOW*LOW)/(2*FEM*len),sa=Math.sqrt(Math.max(0,1-ca*ca));
  v2.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();const K=v3.copy(H).addScaledVector(d,FEM*ca).addScaledVector(v2,FEM*sa),E=L.E.copy(H).addScaledVector(d,len);aim(L.a,H,K,v2);aim(L.b,K,E,v2)}
 // returns 'drop', 'rear' (standing over you), 'leap', 'face' (on you), then 'done'
 update(dt,cam){if(this.st=='off')return'done';const T=this.t+=dt,TD=.17,TR=.48,TL=.2,TF=1.05,t=Math.max(0,T-TD),fall=T<TD?1-(T/TD)**2:0;let u=0;this.st=T<TD?'drop':t<TR?'rear':t<TR+TL?'leap':t<TR+TL+TF?'face':'done';if(this.st=='done')return'done';if(t>=TR)u=Math.min(1,(t-TR)/TL);
  const e=u*u,up=Math.min(1,t/.13),k=up+.13*Math.sin(Math.min(1,t/.34)*Math.PI),bite=Math.max(0,Math.sin(t*19));
  const h=lerp(lerp(.4,.92,k)-(T<TD?0:.14*Math.exp(-t*18)),-.03,e),pitch=lerp(lerp(.1,1.05,k)+.035*Math.sin(t*41),.34+.12*bite,e),open=clamp(k*1.2,0,1)*(u<1?1:.35+.65*bite);
  // where the whole animal is, and which way it faces
  const R=this.root;if(cam){cam.getWorldDirection(cf);cu.set(0,1,0).applyQuaternion(cam.quaternion);cr.crossVectors(cf,cu);if(u==0)this.yaw=Math.atan2(cam.position.x-this.from.x,cam.position.z-this.from.z)}
  q1.setFromAxisAngle(Y,this.yaw);R.position.copy(this.from);R.position.y+=fall*this.top;R.quaternion.copy(q1);
  if(u>0&&cam){const dist=1.12-.08*bite*(u==1?1:0);v1.copy(cam.position).addScaledVector(cf,dist).addScaledVector(cu,-.05+.012*Math.sin(t*33)).addScaledVector(cr,.014*Math.sin(t*27));
   R.position.lerp(v1,e);R.position.y+=Math.sin(Math.PI*e)*.2;v2.copy(cf).negate();mb.makeBasis(v3.crossVectors(cu,v2),cu,v2);q2.setFromRotationMatrix(mb);R.quaternion.slerp(q2,e)}
  const B=this.body;B.position.set(0,h,0);B.rotation.x=-pitch;this.ab.rotation.x=pitch*.72+.05*Math.sin(t*23);const ca=Math.cos(pitch),sa=Math.sin(pitch);
  for(const L of this.legs){const a=L.hip,s=L.s,r=REAR[L.i],f=FACE[L.i],o=START[L.i],q=L.i<2?1:.25;L.H.set(a.x,h+a.y*ca+a.z*sa,-a.y*sa+a.z*ca);
   const wx=Math.sin(t*37+L.ph)*.045*q,wy=Math.sin(t*43+L.ph*2)*.05*q,fl=Math.sin(Math.PI*e)*.3;
   v4.set(s*(lerp(lerp(o[0],r[0],up),f[0],e)+wx+fl),lerp(lerp(o[1],r[1],up),f[1],e)+(L.i<2||e>0?wy:0)+fall*.75,lerp(lerp(o[2],r[2],up),f[2],e));
   v5.set(s*lerp(.45,Math.abs(f[0]),e),lerp(1,f[1]*1.2,e),lerp(L.i<2?-.35:0,-.25,e));this.leg(L,v4.clone(),v5.clone())}
  for(const c of this.ch){c.g.rotation.set(-.15-.4*open,0,c.s*(.06+.34*open));c.f.rotation.set(-.5*open,0,c.s*(.5*open-.1))}
  for(const p of this.pp)p.g.rotation.set(-.25-.75*open+.12*Math.sin(t*29+p.s),p.s*.3*open,0);
  const pulse=.75+.25*Math.sin(t*31);this.eyeM.emissiveIntensity=1.3+1.5*pulse*up;for(const g of this.glow)g.material.opacity=.3*pulse*up;this.uSelf.value=lerp(.03,.1,e);return this.st}}
