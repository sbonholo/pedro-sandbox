// Loads one of the sculpted monsters, wraps it in skin, and moves it: feet that plant on the floor,
// loose arms that swing late, one head that tracks you while the other looks around on its own.
import * as THREE from 'three';
import {lit} from './level.js';
import {rig,ORIG,ARMS} from './rig.js';
// monsters with something burning under the skin: fire, ice light, or Hollow's own red
const GLOW={2:'2.6,.5,.06',5:'.16,.75,1.9',7:'2.9,.2,.08'};
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,fr=x=>x-Math.floor(x),TAU=Math.PI*2;
const v1=new THREE.Vector3(),v2=new THREE.Vector3(),v3=new THREE.Vector3(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),q3=new THREE.Quaternion(),m1=new THREE.Matrix4(),e1=new THREE.Euler(),XA=new THREE.Vector3(1,0,0),ZA=new THREE.Vector3(0,0,1),YA=new THREE.Vector3(0,1,0);
// springs: [stiffness, damping]. Arms are loose so they swing late and overshoot.
const SP={head:[170,22],arm:[46,6.5],fore:[34,5],body:[70,14]};
const KIND={headX:'head',headY:'head',headZ:'head',jaw:'head',h2X:'head',h2Y:'head',h2Z:'head',jaw2:'head',aLx:'arm',aRx:'arm',aLz:'arm',aRz:'arm',fL:'fore',fR:'fore',hL:'fore',hR:'fore'};
// blood that ran out of the mouth and down the chest, blood up to the elbows, and black veins under the skin
const BLOOD=[0,1,2,3,4,5,6,7].map(v=>`float gore=0.;{float ax=abs(vRP.x);float wob=texture2D(uNoise,vRP.xy*1.7).g*.05,n=texture2D(uNoise,vec2((vRP.x+wob)*5.3+vRP.z*2.,vRP.y*.45)).r,n2=texture2D(uNoise,vec2((vRP.x-wob)*11.+.4,vRP.y*.8+.2)).g;vec2 q=vRP.xy*2.+vRP.z;float m=texture2D(uNoise,q*2.7+.31).g,w=texture2D(uNoise,vRP.xy*3.1+vRP.z).r;
 float front=smoothstep(-.03,.06,vRP.z)*smoothstep(2.09,2.0,vRP.y),drip=front*smoothstep(1.0,1.95,vRP.y)*smoothstep(.3,.12,ax);float hand=smoothstep(.4,.5,ax)*smoothstep(1.16,.82,vRP.y);
 gore=clamp(smoothstep(-.03,.07,drip*.62-(n*.6+n2*.4)*.95+.08)*step(.01,drip)+front*smoothstep(1.86,1.97,vRP.y)*smoothstep(.55,.4,m*.7+.12)+smoothstep(.6,.45,w*.8+(1.-hand)*.5)*step(.01,hand),0.,1.);
 float ve=abs(texture2D(uNoise,vRP.xy*1.3+vRP.z*.5).r-texture2D(uNoise,vRP.zy*1.2+.37).g),vk=smoothstep(.03,.0,ve)*${GLOW[v]?'0.':'.75'};diffuseColor.rgb*=mix(vec3(1.),vec3(.2,.19,.28),vk);{float f1=texture2D(uNoise,vRP.xy*.9+vRP.z*.7).r,f2=texture2D(uNoise,vRP.zy*2.3+vRP.x).g;diffuseColor.rgb*=mix(vec3(1.),vec3(.3,.31,.25),smoothstep(.42,.68,f1*.6+f2*.4)*.8)*mix(.5,1.,smoothstep(.5,1.9,vRP.y));} // bruises, filth
 
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${v==2||v==7?'.05,.002,.001':'.085,.003,.002'})*(.6+.8*m),gore*${v==6?'.0':v==5?'.6':'.93'});}`);
export class Monster{constructor(bytes,T,glow,v=0,size=1){const{HEADS,BONES}=rig(v);this.heads=HEADS;this.size=size;this.v=v;
 const dv=new DataView(bytes.buffer,bytes.byteOffset),n=dv.getUint32(0,true),ni=dv.getUint32(4,true),p=new Float32Array(n*3),nr=new Float32Array(n*3),c=new Float32Array(n*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4);let o=8;
 for(let i=0;i<n*3;i++,o+=2)p[i]=dv.getInt16(o,true)/8000;const extra=bytes.length-n;
 for(let i=0;i<n;i++,o+=7){for(let k=0;k<3;k++)nr[i*3+k]=dv.getInt8(o+k)/127;const ao=bytes[o+3]/255,d=bytes[o+4]/255,x=Math.abs(p[i*3]),y=p[i*3+1],z=p[i*3+2];
  // colour: pale and grey, bruised dark at the hands, feet and back spikes, red-black inside the mouths and eye sockets
  const dead=Math.max(x>.46?clamp((1.02-y)/.4,0,1):0,clamp((.42-y)/.42,0,1),y<1.9?clamp((-z-.13)/.06,0,1):0),b=(.3+.7*ao)*[.33,.34,.13,.42,.21,.36,.022,.2][v];let r=b,g=b*[.93,.72,.9,1,1.5,1.16,1,.55][v],bl=b*[.9,.66,.9,1.02,1.45,1.5,1.15,.5][v];r=lerp(r,b*.34,dead*.85);g=lerp(g,b*.25,dead*.85);bl=lerp(bl,b*.31,dead*.85);
  c[i*3]=lerp(r,.05,d);c[i*3+1]=lerp(g,.006,d);c[i*3+2]=lerp(bl,.006,d);const w=bytes[o+6]/255;si[i*4]=bytes[o+5];si[i*4+1]=bytes[extra+i];sw[i*4]=w;sw[i*4+1]=1-w}
 if(o&1)o++;const idx=new Uint16Array(ni);for(let i=0;i<ni;i++,o+=2)idx[i]=dv.getUint16(o,true);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nr,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));g.setIndex(new THREE.BufferAttribute(idx,1));
 // skin is painted from three sides so it never stretches or shows seams
 const mat=lit(new THREE.MeshStandardMaterial({...T.skin,vertexColors:true,roughness:1,normalScale:new THREE.Vector2(1.25,1.25)}),{grime:0,ao:.3}),base=mat.onBeforeCompile;
 mat.onBeforeCompile=s=>{base(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRP,vRN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRP=position;vRN=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRP,vRN;')
  .replace('#include <map_fragment>','vec3 tw=pow(abs(normalize(vRN)),vec3(4.));tw/=tw.x+tw.y+tw.z;vec3 tp=vRP*1.7;diffuseColor*=texture2D(map,tp.zy)*tw.x+texture2D(map,tp.xz)*tw.y+texture2D(map,tp.xy)*tw.z;\n'+BLOOD[v])
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*(texture2D(roughnessMap,tp.zy).g*tw.x+texture2D(roughnessMap,tp.xz).g*tw.y+texture2D(roughnessMap,tp.xy).g*tw.z);roughnessFactor=mix(roughnessFactor*.8,.16,gore);')
  .replace('#include <normal_fragment_maps>',`{vec3 na=texture2D(normalMap,tp.zy).xyz*2.-1.,nb=texture2D(normalMap,tp.xz).xyz*2.-1.,nc=texture2D(normalMap,tp.xy).xyz*2.-1.;na.xy*=normalScale;nb.xy*=normalScale;nc.xy*=normalScale;vec3 n0=normal;
   normal=normalize(normalize(getTangentFrame(-vViewPosition,n0,tp.zy)*na)*tw.x+normalize(getTangentFrame(-vViewPosition,n0,tp.xz)*nb)*tw.y+normalize(getTangentFrame(-vViewPosition,n0,tp.xy)*nc)*tw.z+n0*.001);}`)
  // light glances off wet skin at the edges
  .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{float rim=pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),3.);reflectedLight.directSpecular+=reflectedLight.directDiffuse*rim*.55;reflectedLight.directDiffuse*=1.+rim*.25;}'+(GLOW[v]?`
{vec3 cp=vRP*2.3;float a=abs(texture2D(uNoise,cp.xy+cp.z*.4).r-texture2D(uNoise,cp.zy*.9+.37).g),b=smoothstep(.028,.0,a)*smoothstep(.42,.6,texture2D(uNoise,cp.xy*.35+cp.z*.2).b+.08);float pl=.7+.3*sin(uTime*2.3+vRP.y*5.);totalEmissiveRadiance+=vec3(${GLOW[v]})*b*pl;}`:''))};
 if(GLOW[v]){const b2=mat.onBeforeCompile;mat.onBeforeCompile=s=>{b2(s);s.fragmentShader=s.fragmentShader.replace('varying vec3 vRP,vRN;','varying vec3 vRP,vRN;uniform float uTime;')}}
 mat.customProgramCacheKey=()=>'skin'+v;
 const m=this.mesh=new THREE.SkinnedMesh(g,mat);m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;
 const B=this.b={};const list=BONES.map(([name,par,x,y,z])=>{const b=new THREE.Bone();b.name=name;const q=par<0?[0,0,0]:BONES[par].slice(2);b.position.set(x-q[0],y-q[1],z-q[2]);b.userData.r=b.position.clone();B[name]=b;return b});BONES.forEach(([,par],i)=>{if(par>=0)list[par].add(list[i])});m.add(list[0]);
 let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const tm=lit(new THREE.MeshStandardMaterial({color:'#a89a72',roughness:.3}),{grime:.3,ao:0}),wet=lit(new THREE.MeshStandardMaterial({color:'#0b0706',roughness:.06}),{grime:0,ao:0});
 const em=this.eyeMat=new THREE.MeshBasicMaterial({color:new THREE.Color(1,1,1)}),gm=this.glowMat=new THREE.SpriteMaterial({map:glow,color:'#fff1cc',transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false}),red=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,.12,.06)}),hot=new THREE.MeshBasicMaterial({color:new THREE.Color(6,1.7,.25)}),fg=new THREE.SpriteMaterial({map:glow,color:'#ff7a22',transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false});
 // each head carries its own teeth and eyes, in a holder tilted the same way the skull is
 const STR=new THREE.CylinderGeometry(1,1,1,5,1,true),sm=lit(new THREE.MeshStandardMaterial({color:'#6a2a20',roughness:.08,transparent:true,opacity:.75}),{grime:0,ao:0});this.str=[];
 HEADS.forEach((H,hi)=>{const holder=k=>{const o=new THREE.Group();o.rotation.z=H.th;o.scale.setScalar(H.s);B[H[k]].add(o);return o},hh=holder('h'),jj=holder('j'),ah=(x,y,z)=>[x-ORIG.head[0],y-ORIG.head[1],z-ORIG.head[2]],aj=(x,y,z)=>[x-ORIG.jaw[0],y-ORIG.jaw[1],z-ORIG.jaw[2]],M=H.m,dy=(M-1)*.1;
  const tooth=(par,pos,x,y,z,l,up)=>{const t=new THREE.Mesh(new THREE.ConeGeometry(.0058+rn()*.0018,l,6),tm);t.position.set(...pos(x,y+(up?l/2:-l/2)*.6,z));t.rotation.set(up?.14:Math.PI-.14,0,(rn()-.5)*.4);par.add(t)};
  // teeth: long, uneven, stained. The second head's mouth is bigger and has more of them.
  const nt=H.teeth;for(let i=0;i<nt;i++){const a=(i-(nt-1)/2)/((nt-1)/2),x=a*.044*M,z=.17-a*a*.04;if(rn()>.12)tooth(hh,ah,x,2.07+dy*.4-a*a*.012,z,(.036+.05*rn()*rn())*M,false);if(rn()>.15)tooth(jj,aj,x*.94,1.958-dy*2.1+a*a*.014,z-.005,(.032+.052*rn()*rn())*M,true)}
  // wet strings that stretch between the teeth when the jaw opens
  for(let i=0;i<4;i++){const x=(i-1.5)*.021*M+(rn()-.5)*.01,a=new THREE.Object3D(),c=new THREE.Object3D();a.position.set(...ah(x,2.055+dy*.4,.163));c.position.set(...aj(x*.8+(rn()-.5)*.016,1.965-dy*2.1,.158));hh.add(a);jj.add(c);const s=new THREE.Mesh(STR,sm);s.frustumCulled=false;hh.add(s);this.str.push([s,a,c,hh,.0011+rn()*.0012])}
  for(const s of H.eye=='none'?[]:[1,-1]){if(H.eye=='shine'){ // first head: wet, dark eyes with pupils that shine back when your light hits them
    const e=new THREE.Mesh(new THREE.SphereGeometry(.017,14,10),wet);e.position.set(...ah(s*.047,2.168,.137));hh.add(e);const pu=new THREE.Mesh(new THREE.SphereGeometry(.0062,10,8),em);pu.position.set(...ah(s*.046,2.168,.1505));hh.add(pu);const q=new THREE.Sprite(gm);q.scale.setScalar(.03);q.position.set(...ah(s*.046,2.168,.16));hh.add(q)}
   else{const fire=H.eye=='fire',pu=new THREE.Mesh(new THREE.SphereGeometry(fire?.0095:.0055,8,6),fire?hot:red);if(fire){const q=new THREE.Sprite(fg);q.scale.setScalar(.075);q.position.set(...ah(s*.047,2.168,.15));hh.add(q)}pu.position.set(...ah(s*.047,2.168,.128));hh.add(pu)}} // second head: empty sockets with a red point deep inside
  if(H.hair){ // thin wet hair on the first head only. The second is bald.
   const hp=[],hn=[];for(let i=0;i<150;i++){const a=Math.PI*(1.06+.88*rn()),l=.2+rn()*.42,x0=Math.cos(a)*.108,z0=Math.sin(a)*.108,w=.0022+rn()*.0034;let px=x0,py=.26-rn()*.09,pz=z0-.075;const cx=(rn()-.5)*.02,cz=(rn()-.5)*.02;
    for(let k=0;k<5;k++){const nx=px+x0*(k?.03:.16)+cx*k,ny=py-l/5*(k?1.1:.5),nz=pz+z0*(k?.02:.14)+cz*k,wa=w*(1-k/5.5),wb=w*(1-(k+1)/5.5),tx=-z0*9,tz=x0*9;hp.push(px-tx*wa,py,pz-tz*wa,px+tx*wa,py,pz+tz*wa,nx+tx*wb,ny,nz+tz*wb,px-tx*wa,py,pz-tz*wa,nx+tx*wb,ny,nz+tz*wb,nx-tx*wb,ny,nz-tz*wb);for(let q=0;q<6;q++)hn.push(x0*9,.25,z0*9);px=nx;py=ny;pz=nz}}
   const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hp,3));hg.setAttribute('normal',new THREE.Float32BufferAttribute(hn,3));const h=new THREE.Mesh(hg,lit(new THREE.MeshStandardMaterial({color:'#0c0a09',roughness:.3,side:THREE.DoubleSide}),{grime:0,ao:0}));h.castShadow=true;hh.add(h)}});
 for(const s of'LR'){if(v==4)B['fore'+s].scale.set(1,1.3,1);if(v==6){B['arm'+s].scale.set(.9,1.2,.9)}} // arms that are too long
 if(ARMS(v)){this.cj=[];for(const s of[1,-1])for(let i=0;i<11;i++){const t=new THREE.Mesh(new THREE.ConeGeometry(.006+rn()*.003,.05+rn()*.035,6),tm),y=1.52+(i-5)*.029;t.position.set(s*(.038-.0011*(i-5)**2),y-1.58,.105+.03-.0012*(i-5)**2);t.rotation.set(.35,0,s*(Math.PI/2+(rn()-.5)*.3));B.chest.add(t);this.cj.push([t,s,t.position.x])}} // the mouth in its chest
 const r=this.root=new THREE.Group();r.scale.setScalar(size);r.add(m);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(list));
 this.leg={};for(const[k,s]of[['L',1],['R',-1]])this.leg[k]={s,hip:B['leg'+k],shin:B['shin'+k],foot:B['foot'+k],l1:B['shin'+k].position.length(),l2:B['foot'+k].position.length(),r1:B['shin'+k].position.clone().normalize(),r2:B['foot'+k].position.clone().normalize(),was:false};
 Object.assign(this,{phase:0,t:0,cur:{},vel:{},tw:1,tw2:2,rb:0,mw:0,foot:1,l2:0,l2t:0});r.visible=false}
 eyes(k){this.eyeMat.color.setRGB(.42+3*k,.38+2.7*k,.3+2.1*k);this.glowMat.opacity=.04+.3*k}
 // bend one leg so its ankle lands exactly on the target (root space)
 solve(L,tx,ty,tz,pitch,inv){const t=v1.set(tx,ty,tz).applyMatrix4(inv).sub(L.hip.position);let d=t.length();const mx=L.l1+L.l2-.004;if(d>mx){t.multiplyScalar(mx/d);d=mx}const dir=v2.copy(t).divideScalar(d),A=Math.acos(clamp((L.l1*L.l1+d*d-L.l2*L.l2)/(2*L.l1*d),-1,1));
  const perp=v3.set(L.s*.22,0,1);perp.addScaledVector(dir,-perp.dot(dir)).normalize();const th=perp.multiplyScalar(Math.sin(A)).addScaledVector(dir,Math.cos(A));L.hip.quaternion.setFromUnitVectors(L.r1,th);
  const sh=t.addScaledVector(th,-L.l1).normalize().applyQuaternion(q1.copy(L.hip.quaternion).invert());L.shin.quaternion.setFromUnitVectors(L.r2,sh);
  L.foot.quaternion.copy(q1.copy(this.b.hips.quaternion).multiply(L.hip.quaternion).multiply(L.shin.quaternion).invert()).multiply(q2.setFromAxisAngle(XA,pitch))}
 // turn a head or jaw about its own tilted axes
 turn(bone,th,x,y,z){q1.setFromAxisAngle(ZA,th);q2.setFromEuler(e1.set(x,y,z));q3.copy(q1).invert();bone.quaternion.copy(q1).multiply(q2).multiply(q3)}
 // mode: walk | run | stand | lean | grab | hurt. Returns true on the frame a foot lands.
 animate(dt,mode,speed,lookYaw=0,lookPitch=0){dt=Math.min(dt,.05);speed/=this.size;const HEADS=this.heads;this.t+=dt;const t=this.t,b=this.b,run=mode=='run'||mode=='gallop',moving=(mode=='walk'||run)&&speed>.06;
  this.rb+=((run?1:0)-this.rb)*Math.min(1,dt*5);this.mw+=((moving?1:0)-this.mw)*Math.min(1,dt*6);const r=this.rb,mw=this.mw,S=lerp(1.35,2.6,r),duty=lerp(.62,.42,r),lift=lerp(.09,.3,r);if(moving)this.phase+=speed*dt/S;const f=this.phase;
  this.tw-=dt;if(this.tw<-.13)this.tw=.7+Math.random()*(run?.8:3.4);const jerk=this.tw<0;if(jerk&&!this.jx){this.jx=(Math.random()-.5)*1.2;this.jz=(Math.random()-.5)*1.4}if(!jerk)this.jx=0;
  // the second head has a mind of its own: it stares somewhere else, then snaps round to you
  this.l2t-=dt;if(this.l2t<0){this.l2t=.5+Math.random()*2.6;this.onYou=Math.random()<(run?.75:.35);this.l2=(Math.random()-.5)*1.9;this.l2z=(Math.random()-.5)*.9}this.tw2-=dt;if(this.tw2<-.1)this.tw2=.4+Math.random()*2.2;const jerk2=this.tw2<0;
  const br=Math.sin(t*(run?7:1.7)),sw=Math.cos(TAU*f)*mw,A=lerp(.42,.3,r);
  const P={drop:lerp(.07,lerp(.15,.24,r),mw),hz:0,hipX:.04,spineX:.2+br*.03+.08*mw,chestX:.26-br*.03,neckX:-.12,headX:-.2-lookPitch,headY:lookYaw,headZ:.12*Math.sin(t*.7),jaw:.07+.05*Math.sin(t*2.1),
   h2X:-.15-(this.onYou?lookPitch:.1*Math.sin(t*.9)),h2Y:this.onYou?lookYaw:this.l2,h2Z:this.onYou?.25:this.l2z,jaw2:.5+.22*Math.sin(t*1.3)+(jerk2?.35*Math.sin(t*70):0),aLx:.1+A*sw,aRx:.1-A*sw,aLz:-.2,aRz:.2,fL:-.25-.2*Math.max(0,-sw),fR:-.25-.2*Math.max(0,sw),hL:.15,hR:.15};
  if(run)Object.assign(P,{hipX:.16,spineX:.4,chestX:.3,neckX:-.3,headX:-.4-lookPitch,jaw:.5+.12*Math.sin(t*19),h2X:-.45-lookPitch,jaw2:.85+.15*Math.sin(t*23),aLx:-1.2+.4*sw,aRx:-1.2-.4*sw,aLz:-.1,aRz:.1,fL:-.5-.25*sw,fR:-.5+.25*sw,hL:.5,hR:.5,headZ:.24*Math.sin(t*11)+.07*Math.sin(t*47)});
  // on all fours: the back goes flat and the hands slap the floor
  if(mode=='gallop'){const g=Math.sin(TAU*f),g2=Math.sin(TAU*f+2.1);Object.assign(P,{drop:.33+.05*Math.sin(2*TAU*f),hz:-.12,hipX:.75,spineX:.72+.12*g,chestX:.55-.1*g,neckX:-.45,headX:-.85-lookPitch*.6,headZ:.3*Math.sin(t*9)+.07*Math.sin(t*47),jaw:.75+.2*Math.sin(t*17),h2X:-.95,jaw2:1+.2*Math.sin(t*21),aLx:-1.05+.7*g,aRx:-1.05+.7*g2,aLz:.12,aRz:-.12,fL:-.15-.35*Math.max(0,-g),fR:-.15-.35*Math.max(0,-g2),hL:-.5,hR:-.5})}
  // the scream: it opens up, arms thrown wide, and its jaw drops much too far
  if(mode=='howl')Object.assign(P,{drop:.16,hipX:.14,spineX:.2,chestX:.12,neckX:.0,headX:-.02-lookPitch+.05*Math.sin(t*61),headY:lookYaw+.07*Math.sin(t*53),headZ:.22*Math.sin(t*33),jaw:1.2+.08*Math.sin(t*71),h2X:-.05-lookPitch,h2Y:lookYaw+.2*Math.sin(t*37),h2Z:.35*Math.sin(t*29),jaw2:1.25,aLx:-.55+.05*Math.sin(t*43),aRx:-.55+.05*Math.sin(t*49),aLz:.75,aRz:-.75,fL:-.75,fR:-.75,hL:-.4,hR:-.4});
  if(mode=='lean')Object.assign(P,{drop:.36,hz:.1,hipX:.5,spineX:.7,chestX:.55,neckX:.1,headX:-.8,headZ:.5,h2X:-.7,h2Y:.3*Math.sin(t*2.3),h2Z:-.5,aLx:-1.15,aRx:-.95,fL:-.2,fR:-.3,jaw:.28+.08*Math.sin(t*6)});
  if(mode=='grab')Object.assign(P,{hipX:.1,spineX:.3,chestX:.3,neckX:-.15,headX:-.32,jaw:.95,h2X:-.3,h2Y:.35,h2Z:-.2+.25*Math.sin(t*41),jaw2:1.15,aLx:-1.7,aRx:-1.7,aLz:.35,aRz:-.35,fL:-.5,fR:-.5,hL:.6,hR:.6,headZ:.28*Math.sin(t*37),headY:.12*Math.sin(t*43)});
  if(mode=='hurt')Object.assign(P,{drop:.2,hz:-.08,hipX:-.12,spineX:-.2,chestX:-.22,neckX:-.3,headX:-.65,headY:.5*Math.sin(t*17),headZ:.4*Math.sin(t*23),jaw:.95,h2X:-.6,h2Y:.6*Math.sin(t*19),h2Z:.4*Math.sin(t*29),jaw2:1.15,aLx:-1.9,aRx:-1.6,aLz:.5,aRz:-.5,fL:-1.4,fR:-1.2,hL:.4,hR:.4});
  if(jerk&&mode!='grab'&&mode!='howl'){P.headY+=this.jx;P.headZ+=this.jz;P.chestX+=.1}if(jerk2&&mode!='grab'&&mode!='howl'){P.h2Y+=this.jz*.8;P.h2Z-=this.jx}
  const C=this.cur,V=this.vel,ns=Math.ceil(dt/.011),h=dt/ns,fast=mode=='grab'||mode=='hurt'||mode=='howl';for(const i in P){if(C[i]===undefined){C[i]=P[i];V[i]=0}let[k,d]=SP[KIND[i]||'body'];if(fast||(jerk&&KIND[i]=='head')){k=900;d=45}for(let n=0;n<ns;n++){V[i]+=(k*(P[i]-C[i])-d*V[i])*h;C[i]+=V[i]*h}}
  // hips rise over the planted foot and lean toward it
  const hp=b.hips,h0=hp.userData.r,ms=f-duty/2;hp.position.set(.032*Math.cos(TAU*ms)*mw,h0.y-C.drop+(.02*Math.cos(2*TAU*ms)*mw)+.004*br,C.hz);hp.rotation.set(C.hipX,.11*Math.sin(TAU*ms)*mw,-.03*Math.cos(TAU*ms)*mw);hp.updateMatrix();m1.copy(hp.matrix).invert();
  let landed=false;for(const k of['L','R']){const L=this.leg[k],ph=fr(f+(k=='L'?0:.5)),st=ph<duty;let z,y=0,pt=0;
   if(st){const u=ph/duty;z=S*duty*(.5-u);if(u<.14)pt=-.32*(1-u/.14);else if(u>.68){const e=(u-.68)/.32;pt=.75*e**1.4}}else{const u=(ph-duty)/(1-duty),e=u*u*(3-2*u);z=S*duty*(e-.5);y=lift*Math.sin(Math.PI*u)**.85;pt=lerp(.75,-.32,e)}
   pt*=mw;if(st&&!L.was&&moving){landed=true;this.foot=L.s}L.was=st;this.solve(L,L.s*lerp(.17,.125,mw),.09+y*mw+.16*Math.max(0,Math.sin(pt)),z*mw+(mode=='lean'?-.12:mode=='hurt'?.1*L.s:0),pt,m1)}
  b.spine.rotation.set(C.spineX-C.hipX,-.2*Math.sin(TAU*ms)*mw,0);b.chest.rotation.set(C.chestX,-.1*Math.sin(TAU*ms)*mw,0);b.chest.scale.setScalar(1+.012*br);
  b.neck.rotation.x=C.neckX;this.turn(b.head,HEADS[0].th,C.headX,C.headY,C.headZ);this.turn(b.jaw,HEADS[0].th,C.jaw,0,0);if(b.neck2){b.neck2.rotation.x=C.neckX*.8;this.turn(b.head2,HEADS[1].th,C.h2X,C.h2Y,C.h2Z);this.turn(b.jaw2,HEADS[1].th,C.jaw2,0,0)}
  if(b.neck3){b.neck3.rotation.x=C.neckX*.8;this.turn(b.head3,HEADS[2].th,C.h2X*.7-.1,lookYaw*.6-C.h2Y*.6,.2*Math.sin(t*1.9)-C.h2Z*.7);this.turn(b.jaw3,HEADS[2].th,mode=='howl'?1.2:.35+.3*Math.sin(t*(run?21:2.7)),0,0)}
  for(const[k,i]of[[4,3],[5,4]])if(b['neck'+k]){b['neck'+k].rotation.x=C.neckX*.7;const w=i*1.7;this.turn(b['head'+k],HEADS[i].th,-.1+C.h2X*.4+.12*Math.sin(t*1.3+w),.5*Math.sin(t*(run?6:.9)+w),.25*Math.sin(t*1.7+w));this.turn(b['jaw'+k],HEADS[i].th,mode=='howl'?1.15:.3+.3*Math.sin(t*(run?17:2.1)+w),0,0)}
  if(b.arm2L){const g=mode=='grab'?1:run?.75:mode=='lean'?.6:.15;for(const[k,s]of[['L',1],['R',-1]]){const w=Math.sin(t*(run?13:1.9)+s*1.3);b['arm2'+k].rotation.set(-.15-.55*g+.22*w*(.4+g),s*(.25-.2*g),0);b['fore2'+k].rotation.set(.75-1.05*g+.3*w*(.4+g),-s*.25,0);b['hand2'+k].rotation.set(.7-.5*g+.35*Math.sin(t*(run?17:2.6)+s),0,0)}const o=.006+.02*g*(1+Math.sin(t*(run?16:3)))*.5;for(const[m,s,x]of this.cj)m.position.x=x+s*o}
  b.armL.rotation.set(C.aLx-.3,0,C.aLz);b.armR.rotation.set(C.aRx-.3,0,C.aRz);b.foreL.rotation.x=C.fL;b.foreR.rotation.x=C.fR;b.handL.rotation.x=C.hL;b.handR.rotation.x=C.hR;if(this.root.visible)for(const[s,a,c,o,w]of this.str){a.updateWorldMatrix(true,false);c.updateWorldMatrix(true,false);v1.copy(a.position);v2.setFromMatrixPosition(c.matrixWorld);o.worldToLocal(v2);v3.copy(v2).sub(v1);const l=v3.length()||.001;s.position.copy(v1).addScaledVector(v3,.5);s.quaternion.setFromUnitVectors(YA,v3.divideScalar(l));const r=w*Math.min(1,.12/l+.25);s.scale.set(r,l,r)}return landed}}
