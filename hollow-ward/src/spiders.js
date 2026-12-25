// Spiders that live on the ceilings. They walk in short bursts, run from your flashlight, and now and then one
// jumps down onto your face, hangs there for a second, drops to the floor, runs to a wall and climbs back up.
// They never hurt you. All of them are drawn in one go; the legs are moved by the graphics card.
import * as THREE from 'three';
import {lit,ROOMS,zoneXZ,CEIL} from './level.js';
const N=18,rand=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>x<a?a:x>b?b:x,pick=a=>a[Math.random()*a.length|0];
function model(){const P=[],Nn=[],C=[],G=[],v=new THREE.Vector3(),nm=new THREE.Matrix3(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),one=new THREE.Vector3(1,1,1),NO=[0,0,0,0];
 const push=(geo,col,lg)=>{const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,n=g.attributes.normal;nm.getNormalMatrix(M);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(M);P.push(v.x,v.y,v.z);const c=typeof col=='function'?col(v.x,v.y,v.z):col;v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();Nn.push(v.x,v.y,v.z);C.push(...c);G.push(...lg)}};
 const ball=(x,y,z,rx,ry,rz,col,lg=NO,seg=12)=>{M.compose(new THREE.Vector3(x,y,z),Q.identity(),new THREE.Vector3(rx,ry,rz));push(new THREE.SphereGeometry(1,seg,Math.max(5,seg*.7|0)),col,lg)};
 const limb=(a,b,r1,r2,col,lg=NO)=>{const d=new THREE.Vector3().subVectors(b,a),l=d.length();Q.setFromUnitVectors(Y,d.clone().normalize());M.compose(a.clone().addScaledVector(d,.5),Q,one);push(new THREE.CylinderGeometry(r2,r1,l,5,1),col,lg)};
 const dark=[.05,.036,.028],mid=[.2,.085,.03],V=(x,y,z)=>new THREE.Vector3(x,y,z);
 ball(0,.052,-.076,.05,.042,.066,(x,y,z)=>y>.06&&Math.sin(z*110+Math.abs(x)*60)>.2&&Math.abs(x)<.034?[.17,.08,.035]:dark,NO,16);   // abdomen with pale marks
 ball(0,.043,.012,.036,.026,.042,dark);ball(0,.046,.046,.021,.018,.019,dark);                                      // body and head
 for(const s of[1,-1]){ball(s*.008,.056,.062,.0048,.0048,.0048,[2.4,2.4,2.6],NO,6);ball(s*.017,.053,.057,.003,.003,.003,[2,2,2.2],NO,6);ball(s*.006,.062,.055,.0026,.0026,.0026,[2,2,2.2],NO,6);   // eyes
  limb(V(s*.01,.04,.056),V(s*.008,.012,.074),.0085,.0016,[.2,.035,.02]);limb(V(s*.015,.04,.05),V(s*.021,.03,.086),.005,.003,mid);                // fangs, feelers
  for(let i=0;i<4;i++){const a=[62,22,-18,-58][i]*Math.PI/180,k=[1.15,.95,.9,1.1][i],px=s*.03,pz=[.035,.015,-.005,-.025][i],dx=s*Math.cos(a),dz=Math.sin(a),lg=[px,pz,((i+(s>0?0:1))%2?Math.PI:0)+(s>0?Math.PI:0),1];
   const p0=V(px,.042,pz),p1=V(px+dx*.06*k,.092,pz+dz*.06*k),p2=V(px+dx*.125*k,.04,pz+dz*.125*k),p3=V(px+dx*.168*k,0,pz+dz*.168*k);
   const pm=p1.clone().lerp(p2,.5);limb(p0,p1,.0075,.006,dark,lg);limb(p1,pm,.006,.005,mid,lg);limb(pm,p2,.005,.004,dark,lg);limb(p2,p3,.004,.0012,dark,lg);ball(p1.x,p1.y,p1.z,.0072,.0072,.0072,mid,lg,6);ball(p2.x,p2.y,p2.z,.0052,.0052,.0052,mid,lg,6)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('lg',new THREE.Float32BufferAttribute(G,4));return g}
const roomRect=id=>{const r=ROOMS[id];return{x0:r.X+.08,x1:r.X+r.w-.08,z0:r.Z+.08,z1:r.Z+r.d-.08}},rowRect=cy=>({x0:.08,x1:44.92,z0:cy*3+.08,z1:cy*3+2.92}),colRect=cx=>({x0:cx*3+.08,x1:cx*3+2.92,z0:6.08,z1:26.92});
// the room or the stretch of hallway that a point is in
const rectAt=(x,z)=>{const zo=zoneXZ(x,z);if(ROOMS[zo])return roomRect(zo);const cy=Math.floor(z/3);return cy==2||cy==5||cy==8?rowRect(cy):colRect(clamp(Math.floor(x/3),0,14))};
const m4=new THREE.Matrix4(),q1=new THREE.Quaternion(),vx=new THREE.Vector3(),vu=new THREE.Vector3(),vf=new THREE.Vector3(),vp=new THREE.Vector3(),vs=new THREE.Vector3(),cf=new THREE.Vector3(),cu=new THREE.Vector3(),cr=new THREE.Vector3();
export class Spiders{
 constructor(scene){const m=lit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82}),{grime:0,ao:0}),base=m.onBeforeCompile;
  m.onBeforeCompile=s=>{base(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 lg;attribute vec3 sp;uniform float uTime;varying float vBo;')
    .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nfloat la=0.,ll=0.;if(lg.w>.5){float q=sp.x*6.2832+lg.z;la=.4*sin(q)*sp.y+.05*sin(uTime*1.7+lg.z*3.+sp.x*5.)*(1.-sp.y);ll=max(0.,cos(q)*(lg.x>0.?-1.:1.))*sp.y;}float lc=cos(la),ls=sin(la);mat3 lr=mat3(lc,0.,-ls,0.,1.,0.,ls,0.,lc);objectNormal=lr*objectNormal;vBo=sp.z;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nif(lg.w>.5){vec3 pv=vec3(lg.x,.042,lg.y),d=lr*(transformed-pv);d.y+=ll*length(d.xz)*.22;transformed=pv+d;}')
    .replace('vWP=(modelMatrix*vec4(transformed,1.)).xyz;','vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vBo;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{float rim=pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),2.);reflectedLight.directDiffuse*=1.+rim*1.4;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vBo*(1.+rim);}')};
  m.customProgramCacheKey=()=>'spider';const g=model();this.sp=new THREE.InstancedBufferAttribute(new Float32Array(N*3),3);this.sp.setUsage(THREE.DynamicDrawUsage);g.setAttribute('sp',this.sp);
  const k=this.mesh=new THREE.InstancedMesh(g,m,N);k.frustumCulled=false;k.castShadow=true;k.instanceMatrix.setUsage(THREE.DynamicDrawUsage);k.count=0;scene.add(k);this.list=[];this.cool=30;this.close=false;this.skT=0}
 // put them on the ceilings of this floor: some in every hallway, the rest in rooms
 spawn(){const L=this.list=[],add=rect=>{const s={rect,x:rand(rect.x0+.3,rect.x1-.3),z:rand(rect.z0+.3,rect.z1-.3),y:CEIL,th:rand(0,6.28),i:L.length,st:'ceil',t:0,v:0,ph:rand(0,9),pause:rand(0,4),burst:0,size:rand(.75,1.3),q:new THREE.Quaternion(),bo:0,flee:0};s.tx=s.x;s.tz=s.z;L.push(s)};
  for(const cy of[2,5,8])for(let i=0;i<3;i++)add(rowRect(cy));const ids=Object.keys(ROOMS).sort(()=>Math.random()-.5);for(let i=0;L.length<N;i++)add(roomRect(ids[i%ids.length]));this.mesh.count=N;this.cool=rand(22,40);this.close=false;for(const s of L)this.pose(s,1)}
 // where a spider is and which way it faces, from the surface it stands on
 pose(s,dt){let k=Math.min(1,dt*14);if(s.st=='ceil'){vu.set(0,-1,0);vf.set(Math.sin(s.th),0,Math.cos(s.th))}else if(s.st=='floor'||s.st=='fall'){vu.set(0,1,0);vf.set(Math.sin(s.th),0,Math.cos(s.th))}else if(s.st=='wall'){vu.set(s.nx,0,s.nz);vf.set(0,1,0)}else{k=Math.min(1,dt*22);const a=Math.sin(s.t*23)*.22;vf.copy(cf).negate();vu.copy(cu).multiplyScalar(Math.cos(a)).addScaledVector(cr,Math.sin(a))}
  vx.crossVectors(vu,vf);m4.makeBasis(vx,vu,vf);q1.setFromRotationMatrix(m4);s.q.slerp(q1,k);m4.compose(vp.set(s.x,s.y,s.z),s.q,vs.setScalar(s.size));this.mesh.setMatrixAt(s.i,m4)}
 // e: {P, cam, walls, light, can, skit(x,z,loudness), leap(), land(), face(), off()}
 update(dt,e){const P=e.P,L=this.list,fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),a=this.sp.array;e.cam.getWorldDirection(cf);cu.set(0,1,0).applyQuaternion(e.cam.quaternion);cr.crossVectors(cf,cu);this.skT-=dt;if(e.can)this.cool-=dt;let jump=null,jd=1.3;this.close=false;
  for(let i=0;i<L.length;i++){const s=L[i],r=s.rect;s.i=i;s.t+=dt;const dx=s.x-P.x,dz=s.z-P.z,d=Math.hypot(dx,dz);let mv=0;s.bo+=((s.st=='face'||s.st=='leap'?.5:0)-s.bo)*Math.min(1,dt*10);
   if(s.st=='ceil'){ // walk in short bursts; run away from the flashlight
    if(e.light&&d<7&&d>.3&&(dx*fx+dz*fz)/d>.9&&Math.sin(P.pitch)>-.2&&s.flee<=0){s.flee=rand(.8,1.5);s.tx=clamp(s.x+dx/d*2.5+rand(-1,1),r.x0+.2,r.x1-.2);s.tz=clamp(s.z+dz/d*2.5+rand(-1,1),r.z0+.2,r.z1-.2);s.pause=0;s.burst=s.flee;if(this.skT<0){this.skT=.3;e.skit(s.x,s.z,.9)}}
    s.flee-=dt;if(s.pause>0){s.pause-=dt;s.v+=(0-s.v)*Math.min(1,dt*12);if(s.pause<=0){s.burst=rand(.5,2.2);s.tx=clamp(s.x+rand(-2.5,2.5),r.x0+.2,r.x1-.2);s.tz=clamp(s.z+rand(-2.5,2.5),r.z0+.2,r.z1-.2);if(d<6&&this.skT<0&&Math.random()<.35){this.skT=.8;e.skit(s.x,s.z,.5*(1-d/9))}}}
    else{const ax=s.tx-s.x,az=s.tz-s.z,l=Math.hypot(ax,az),want=s.flee>0?1.5:.42*s.size;let da=Math.atan2(ax,az)-s.th;da=Math.atan2(Math.sin(da),Math.cos(da));s.th+=clamp(da,-dt*9,dt*9);s.v+=(want*Math.max(.2,Math.cos(da))-s.v)*Math.min(1,dt*10);s.x+=Math.sin(s.th)*s.v*dt;s.z+=Math.cos(s.th)*s.v*dt;s.burst-=dt;if(l<.12||s.burst<=0)s.pause=s.flee>0?.1:rand(.4,3.5)}
    s.x=clamp(s.x,r.x0+.14,r.x1-.14);s.z=clamp(s.z,r.z0+.14,r.z1-.14);s.y=CEIL;mv=clamp(s.v/.25,0,1);s.ph+=s.v*dt*5.5/s.size;
    if(e.can&&this.cool<=0&&d<jd&&zoneXZ(s.x,s.z)==zoneXZ(P.x,P.z)){jd=d;jump=s}}
   else{this.close=s.st=='leap'||s.st=='face';vp.copy(e.cam.position).addScaledVector(cf,.33).addScaledVector(cu,-.035+.012*Math.sin(s.t*31)).addScaledVector(cr,.012*Math.sin(s.t*19)); // vp: right in front of your eyes
    if(s.st=='leap'){const k=Math.min(1,s.t/.24),q=k*k;s.x=s.sx+(vp.x-s.sx)*q;s.y=s.sy+(vp.y-s.sy)*q;s.z=s.sz+(vp.z-s.sz)*q;mv=1;s.ph+=dt*7;if(k>=1){s.st='face';s.t=0;e.land()}}
    else if(s.st=='face'){s.x=vp.x;s.y=vp.y;s.z=vp.z;mv=1;s.ph+=dt*9;e.face();if(s.t>.9||!e.can){s.st='fall';s.t=0;s.vy=.6;s.th=Math.atan2(fx,fz)+rand(-.5,.5);e.off()}}
    else if(s.st=='fall'){s.vy-=9.8*dt;s.y+=s.vy*dt;s.x+=Math.sin(s.th)*1.1*dt;s.z+=Math.cos(s.th)*1.1*dt;mv=1;s.ph+=dt*8;if(s.y<=0){s.y=0;s.st='floor';s.t=0;s.rect=rectAt(s.x,s.z);this.wall(s,e.walls);e.skit(s.x,s.z,.9)}}
    else if(s.st=='floor'){const ax=s.wx-s.x,az=s.wz-s.z,l=Math.hypot(ax,az);let da=Math.atan2(ax,az)-s.th;da=Math.atan2(Math.sin(da),Math.cos(da));s.th+=clamp(da,-dt*12,dt*12);const st=Math.min(l,2.4*dt);s.x+=Math.sin(s.th)*st;s.z+=Math.cos(s.th)*st;mv=1;s.ph+=dt*8;if(l<.08||s.t>4){s.x=s.wx;s.z=s.wz;s.st='wall';s.t=0}}
    else if(s.st=='wall'){s.y+=1.9*dt;mv=1;s.ph+=dt*7;if(s.y>=CEIL-.03){s.y=CEIL;s.x+=s.nx*.2;s.z+=s.nz*.2;s.th=Math.atan2(s.nx,s.nz);s.rect=rectAt(s.x,s.z);s.st='ceil';s.pause=0;s.burst=1.5;s.tx=clamp(s.x+s.nx*2,s.rect.x0+.2,s.rect.x1-.2);s.tz=clamp(s.z+s.nz*2,s.rect.z0+.2,s.rect.z1-.2);s.v=0}}}
   a[i*3]=s.ph;a[i*3+1]=mv;a[i*3+2]=s.bo;this.pose(s,dt)}
  if(jump&&!this.close){jump.st='leap';jump.t=0;jump.sx=jump.x;jump.sy=jump.y;jump.sz=jump.z;this.cool=rand(55,110);this.close=true;e.leap()}
  this.sp.needsUpdate=true;this.mesh.instanceMatrix.needsUpdate=true}
 // the nearest bit of real wall to climb (not a doorway, not an open end of a hallway)
 wall(s,walls){const r=s.rect,solid=(x,z)=>walls.some(w=>x>w.x0&&x<w.x1&&z>w.z0&&z<w.z1);let best=null,bd=1e9;
  for(const[nx,nz]of[[1,0],[-1,0],[0,1],[0,-1]])for(let k=0;k<25;k++){const o=(k+1>>1)*.25*(k&1?1:-1),x=nx?(nx>0?r.x0:r.x1):clamp(s.x+o,r.x0+.2,r.x1-.2),z=nz?(nz>0?r.z0:r.z1):clamp(s.z+o,r.z0+.2,r.z1-.2);if(!solid(x-nx*.12,z-nz*.12))continue;const d=Math.hypot(x-s.x,z-s.z);if(d<bd){bd=d;best=[x+nx*.004,z+nz*.004,nx,nz]}break}
  if(!best)best=[r.x0,s.z,1,0];[s.wx,s.wz,s.nx,s.nz]=best}}
