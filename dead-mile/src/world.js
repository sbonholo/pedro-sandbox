// The kit the five places are built from: roads, cars, buildings, fences, trees, lamps, fires, sky and weather.
// Also everything solid (what you bump into, what stops a bullet) and the map the walkers use to find their way round things.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {facade,signTex,rnd,setSeed} from './tex.js';
import {CHAPTERS} from './levels.js';
const TAU=Math.PI*2,C3=c=>new THREE.Color(c);
// a paint that wraps any shape without stretching: the picture is laid on from whichever side the surface faces
export function wmat(tex,o={}){const m=new THREE.MeshStandardMaterial({...tex,color:o.color??0xffffff,roughness:o.rough??1,metalness:o.metal??0,vertexColors:true,side:o.side??THREE.FrontSide}),sc=(o.scale||.4).toFixed(3);
 m.onBeforeCompile=s=>{const K=THREE.ShaderChunk,f=k=>K[k].replace(/v(Map|NormalMap|RoughnessMap)Uv/g,'tuv');
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;').replace('#include <project_vertex>',`#include <project_vertex>\n{vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;\n#endif\nvWP=(modelMatrix*wp).xyz;vWN=normalize(mat3(modelMatrix)*wn);}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;').replace('void main() {',`void main() {\nvec3 an=abs(vWN);vec2 tuv=(an.y>.5?vWP.xz:an.x>an.z?vWP.zy:vWP.xy)*${sc};`)
   .replace('#include <map_fragment>',f('map_fragment')).replace('#include <roughnessmap_fragment>',f('roughnessmap_fragment')).replace('#include <normal_fragment_begin>',f('normal_fragment_begin')).replace('#include <normal_fragment_maps>',f('normal_fragment_maps'))};
 m.customProgramCacheKey=()=>'w'+sc;return m}
const CARS={sedan:{L:4.4,W:1.74,wb:1.36,r:.33,h:1.4,body:[[-2.2,.38],[-2.2,.78],[-2.12,.92],[-1.45,.98],[-.95,1.4],[.35,1.4],[1,.98],[2,.9],[2.2,.72],[2.2,.38]],glass:[[-1.34,1],[-.93,1.35],[.31,1.35],[.92,1]]},
 pickup:{L:5.2,W:1.9,wb:1.62,r:.39,h:1.75,body:[[-2.6,.5],[-2.6,1.05],[-.5,1.05],[-.5,1.76],[.55,1.76],[1.08,1.14],[2.45,1.06],[2.6,.86],[2.6,.5]],glass:[[-.44,1.14],[-.44,1.7],[.5,1.7],[.98,1.16]]},
 van:{L:4.9,W:1.9,wb:1.5,r:.36,h:1.9,body:[[-2.45,.44],[-2.45,1.92],[1.2,1.92],[1.92,1.26],[2.45,1.1],[2.45,.44]],glass:[[.2,1.28],[.2,1.82],[1.16,1.82],[1.8,1.3]]},
 bus:{L:10.5,W:2.4,wb:3.6,r:.48,h:2.9,body:[[-5.25,.6],[-5.25,2.9],[4.9,2.9],[5.25,2.2],[5.25,.6]],glass:[[-4.9,1.6],[-4.9,2.5],[4.75,2.5],[5,1.6]]},
 tow:{L:5.6,W:1.95,wb:1.75,r:.42,h:1.9,body:[[-2.8,.55],[-2.8,1],[.1,1],[.1,1.9],[1.15,1.9],[1.6,1.2],[2.65,1.12],[2.8,.9],[2.8,.55]],glass:[[.18,1.24],[.18,1.84],[1.1,1.84],[1.5,1.26]]}};
const PAINT=['#6f1d17','#1d2c45','#c8c6bd','#2b2b2c','#5a6a4a','#7a6a3c','#394a52','#8d8d86','#54251a'];

export class World{constructor(scene,T,q){this.scene=scene;this.T=T;this.q=q;this.time={value:0};const M=this.M={};
 M.asphalt=wmat(T.asphalt,{scale:.2});M.walk=wmat(T.concrete,{scale:.42});M.brick=wmat(T.brick,{scale:.5});M.planks=wmat(T.planks,{scale:.5});M.siding=wmat(T.siding,{scale:.55});M.rust=wmat(T.rust,{scale:.6,metal:.35});M.steel=wmat(T.metal,{scale:.5,metal:.55});
 M.dirt=wmat(T.dirt,{scale:.16});M.gravel=wmat(T.gravel,{scale:.3});M.bark=wmat(T.bark,{scale:.9});M.conc=wmat(T.concrete,{scale:.2});
 M.paint=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.45});M.flat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9});
 M.glass=new THREE.MeshStandardMaterial({color:'#06090c',roughness:.08,metalness:.7});M.rubber=new THREE.MeshStandardMaterial({color:'#0c0c0c',roughness:.92,vertexColors:true});
 M.chain=new THREE.MeshStandardMaterial({map:T.chain,alphaTest:.4,side:THREE.DoubleSide,roughness:.5,metalness:.6,vertexColors:true});
 const sway=(m,k)=>{m.onBeforeCompile=s=>{s.uniforms.uT=this.time;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>',`#include <begin_vertex>\n{vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float w=sin(uT*1.6+ip.x*.7+ip.z*.9)+.5*sin(uT*3.1+ip.x*1.3);transformed.x+=w*${k}*uv.y*uv.y;}`)};return m};
 M.grass=sway(new THREE.MeshStandardMaterial({map:T.grass,alphaTest:.45,side:THREE.DoubleSide,roughness:1}),'.07');M.corn=sway(new THREE.MeshStandardMaterial({map:T.corn,alphaTest:.45,side:THREE.DoubleSide,roughness:1}),'.12');
 this.sun=new THREE.DirectionalLight('#9db4e0',1);this.sun.castShadow=q.shadow>0;const sh=this.sun.shadow;sh.mapSize.set(q.shadow||512,q.shadow||512);sh.camera.left=sh.camera.bottom=-26;sh.camera.right=sh.camera.top=26;sh.camera.near=1;sh.camera.far=120;sh.bias=-.0006;sh.normalBias=.04;scene.add(this.sun,this.sun.target);
 this.hemi=new THREE.HemisphereLight('#3a4a6a','#15120e',1);scene.add(this.hemi);this.pool=[];for(let i=0;i<q.lights;i++){const p=new THREE.PointLight('#fff',0,20,1.6);scene.add(p);this.pool.push(p)}
 this.sky=new THREE.Mesh(new THREE.SphereGeometry(400,24,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:C3(0)},hor:{value:C3(0)},glow:{value:C3(0)},gd:{value:new THREE.Vector3(0,.2,1)},stars:{value:0},nz:{value:T.noise},t:this.time,flash:{value:0}},
  vertexShader:'varying vec3 d;void main(){d=position;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_Position.z=gl_Position.w;}',
  fragmentShader:`varying vec3 d;uniform vec3 top,hor,glow,gd;uniform float stars,t,flash;uniform sampler2D nz;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(hor,top,pow(h,.45));float g=max(dot(n,normalize(gd)),0.);c+=glow*(pow(g,6.)*.6+pow(g,90.)*2.);
   vec2 uv=n.xz/(n.y+.35);float cl=texture2D(nz,uv*.05+t*.002).r*.6+texture2D(nz,uv*.13-t*.003).g*.4;cl=smoothstep(.42,.75,cl);c=mix(c,hor*.55+top*.5+glow*pow(g,4.)*.3,cl*.8*smoothstep(0.,.25,h));
   float s=texture2D(nz,n.xz*3.+n.y).b;c+=stars*pow(smoothstep(.93,1.,s),3.)*(1.-cl)*smoothstep(.05,.4,h)*2.;c+=flash*vec3(.5,.55,.7)*(.4+cl);gl_FragColor=vec4(c,1.);}`}));this.sky.frustumCulled=false;this.sky.renderOrder=-10;scene.add(this.sky);
 this.root=null;this.flash=0;this.car3={}}
 // ---------- build one chapter ----------
 load(i){if(this.root){this.scene.remove(this.root);this.root.traverse(o=>{if(o.geometry&&!o.userData.keep)o.geometry.dispose()})}const root=this.root=new THREE.Group();this.scene.add(root);setSeed(100+i*31);
  const L=this.L={col:[],lights:[],picks:[],zs:[],dyn:{},fires:[],spin:[],blink:[],acts:{},batch:new Map(),inst:{},W:[-30,30],Z:[0,100],dirt:[]},K=this.K=this.kit(L,root),ch=CHAPTERS[i];Object.assign(L,ch.build(K,L));const m=L.mood;
  // the edges of the world
  const[x0,x1]=L.W,[z0,z1]=L.Z;K.wall(x0,z0,x1,z0);K.wall(x0,z1,x1,z1);K.wall(x0,z0,x0,z1);K.wall(x1,z0,x1,z1);
  for(const[mat,list]of L.batch){const g=mergeGeometries(list);const me=new THREE.Mesh(g,mat);me.castShadow=mat!=this.M.chain;me.receiveShadow=true;root.add(me);for(const x of list)x.dispose()}L.batch=null;
  for(const k in L.inst){const{geo,mat,list}=L.inst[k],im=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((mx,j)=>im.setMatrixAt(j,mx));im.castShadow=k!='grass'&&k!='corn';im.receiveShadow=true;im.frustumCulled=false;root.add(im)}
  if(!L.noTreeline){const tl=new THREE.MeshBasicMaterial({map:this.T.treeline,transparent:true,color:m.tree||'#04060a',fog:true,depthWrite:false}),far=60;for(const[x,z,w,ry]of[[(x0+x1)/2,z1+far,x1-x0+far*4,Math.PI],[(x0+x1)/2,z0-far,x1-x0+far*4,0],[x0-far,(z0+z1)/2,z1-z0+far*4,Math.PI/2],[x1+far,(z0+z1)/2,z1-z0+far*4,-Math.PI/2]]){const p=new THREE.Mesh(new THREE.PlaneGeometry(w,22),tl);p.material.map.repeat?.set(1,1);p.position.set(x,10,z);p.rotation.y=ry;root.add(p)}}
  // mood: sky, fog, moon or sun, weather
  const S=this.sky.material.uniforms;S.top.value.set(m.top);S.hor.value.set(m.hor);S.glow.value.set(m.glow||'#000');S.stars.value=m.stars||0;const sd=new THREE.Vector3(...m.sunDir).normalize();S.gd.value.copy(sd);this.sunDir=sd;
  this.scene.fog=new THREE.FogExp2(m.fog,m.dens);this.scene.background=null;this.sun.color.set(m.sun);this.sun.intensity=this.sun0=m.sunI;this.hemi.color.set(m.amb);this.hemi.groundColor.set(m.gnd||'#15120e');this.hemi.intensity=this.hemi0=m.ambI;this.fog0=m.dens;
  if(this.rain){this.scene.remove(this.rain);this.rain=null}if(m.rain){const n=this.q.rain,p=new Float32Array(n*6);this.rp=[];for(let k=0;k<n;k++)this.rp.push([(rnd()-.5)*30,rnd()*14,(rnd()-.5)*30,14+rnd()*8]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));this.rain=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#9fb0c8',transparent:true,opacity:.28}));this.rain.frustumCulled=false;this.scene.add(this.rain)}
  // the walking map: one square a metre, blocked where something solid stands
  const nw=Math.ceil(x1-x0),nh=Math.ceil(z1-z0),blk=new Uint8Array(nw*nh);for(let j=0;j<nh;j++)for(let k=0;k<nw;k++){const px=x0+k+.5,pz=z0+j+.5;for(const c of L.col)if(!c.off&&!c.nonav&&this.inside(c,px,pz,.32)){blk[j*nw+k]=1;break}}
  L.nav={w:nw,h:nh,x0,z0,blk,dist:new Uint16Array(nw*nh).fill(65535),q:new Int32Array(nw*nh)};L.name=ch.name;L.mile=ch.mile;L.i=i;this.lt=0;return L}
 inside(c,x,z,r){if(c.r!==undefined)return Math.hypot(x-c.x,z-c.z)<c.r+r;const dx=x-c.x,dz=z-c.z,lx=dx*c.c+dz*c.s,lz=-dx*c.s+dz*c.c;return Math.abs(lx)<c.hx+r&&Math.abs(lz)<c.hz+r}
 // flood out from where the hero stands, so every square knows how many steps away he is
 flood(px,pz){const n=this.L.nav,{w,h,blk,dist,q}=n;dist.fill(65535);let cx=Math.floor(px-n.x0),cz=Math.floor(pz-n.z0);if(cx<0||cz<0||cx>=w||cz>=h)return;let s=cz*w+cx;if(blk[s]){let f=0;for(let r=1;r<4&&!f;r++)for(let a=-r;a<=r&&!f;a++)for(let b=-r;b<=r&&!f;b++){const x=cx+a,z=cz+b;if(x>=0&&z>=0&&x<w&&z<h&&!blk[z*w+x]){s=z*w+x;f=1}}}
  let a=0,b=0;q[b++]=s;dist[s]=0;while(a<b){const c=q[a++],d=dist[c]+1,x=c%w,z=c/w|0;if(d>70)continue;if(x>0&&!blk[c-1]&&dist[c-1]>d){dist[c-1]=d;q[b++]=c-1}if(x<w-1&&!blk[c+1]&&dist[c+1]>d){dist[c+1]=d;q[b++]=c+1}if(z>0&&!blk[c-w]&&dist[c-w]>d){dist[c-w]=d;q[b++]=c-w}if(z<h-1&&!blk[c+w]&&dist[c+w]>d){dist[c+w]=d;q[b++]=c+w}}}
 // which way a walker at x,z should step to get nearer. Returns false if there is no way through.
 steer(x,z,out){const n=this.L.nav,cx=Math.floor(x-n.x0),cz=Math.floor(z-n.z0);if(cx<0||cz<0||cx>=n.w||cz>=n.h)return false;let best=n.dist[cz*n.w+cx],bx=0,bz=0;if(best==65535)best=65534;
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const X=cx+a,Zz=cz+b;if(X<0||Zz<0||X>=n.w||Zz>=n.h)continue;const d=n.dist[Zz*n.w+X];if(d<best&&(!a||!b||(!n.blk[cz*n.w+X]&&!n.blk[Zz*n.w+cx]))){best=d;bx=a;bz=b}}
  if(!bx&&!bz)return false;out.x=n.x0+cx+bx+.5-x;out.z=n.z0+cz+bz+.5-z;const l=Math.hypot(out.x,out.z)||1;out.x/=l;out.z/=l;return true}
 // push a circle out of everything solid
 collide(p,r){for(const c of this.L.col){if(c.off)continue;if(c.r!==undefined){const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),m=c.r+r;if(d<m&&d>1e-4){p.x=c.x+dx/d*m;p.z=c.z+dz/d*m}continue}
   const dx=p.x-c.x,dz=p.z-c.z;let lx=dx*c.c+dz*c.s,lz=-dx*c.s+dz*c.c;if(Math.abs(lx)>=c.hx+r||Math.abs(lz)>=c.hz+r)continue;const qx=Math.max(-c.hx,Math.min(c.hx,lx)),qz=Math.max(-c.hz,Math.min(c.hz,lz));let ex=lx-qx,ez=lz-qz,d=Math.hypot(ex,ez);
   if(d>1e-4){if(d>=r)continue;ex=ex/d*r;ez=ez/d*r;lx=qx+ex;lz=qz+ez}else{const ox=c.hx+r-Math.abs(lx),oz=c.hz+r-Math.abs(lz);if(ox<oz)lx=Math.sign(lx||1)*(c.hx+r);else lz=Math.sign(lz||1)*(c.hz+r)}
   p.x=c.x+lx*c.c-lz*c.s;p.z=c.z+lx*c.s+lz*c.c}}
 // how far a ray gets before it hits something solid (bullets and the camera). Fences and thin things let it through.
 ray(ox,oy,oz,dx,dy,dz,max,cam){let best=max;if(dy<-1e-4){const t=-oy/dy;if(t>0&&t<best)best=t}
  for(const c of this.L.col){if(c.off||c.thin||c.h<.3||(cam&&c.h<1.2))continue;if(c.r!==undefined){const fx=ox-c.x,fz=oz-c.z,a=dx*dx+dz*dz,b=fx*dx+fz*dz,cc=fx*fx+fz*fz-c.r*c.r,di=b*b-a*cc;if(a<1e-6||di<0)continue;const t=(-b-Math.sqrt(di))/a;if(t>0&&t<best&&oy+dy*t<c.h&&oy+dy*t>0)best=t;continue}
   const fx=ox-c.x,fz=oz-c.z,lx=fx*c.c+fz*c.s,lz=-fx*c.s+fz*c.c,ldx=dx*c.c+dz*c.s,ldz=-dx*c.s+dz*c.c;let t0=0,t1=best;
   if(Math.abs(ldx)<1e-6){if(Math.abs(lx)>c.hx)continue}else{let a=(-c.hx-lx)/ldx,b=(c.hx-lx)/ldx;if(a>b){const q=a;a=b;b=q}t0=Math.max(t0,a);t1=Math.min(t1,b)}
   if(Math.abs(ldz)<1e-6){if(Math.abs(lz)>c.hz)continue}else{let a=(-c.hz-lz)/ldz,b=(c.hz-lz)/ldz;if(a>b){const q=a;a=b;b=q}t0=Math.max(t0,a);t1=Math.min(t1,b)}
   const y0=c.y0||0;if(Math.abs(dy)>1e-6){let a=(y0-oy)/dy,b=(c.h-oy)/dy;if(a>b){const q=a;a=b;b=q}t0=Math.max(t0,a);t1=Math.min(t1,b)}else if(oy>c.h||oy<y0)continue;if(t0<t1&&t0<best)best=t0}return best}
 act(name,...a){const f=this.L.acts[name];if(f)f(...a)}
 // ---------- every frame ----------
 update(dt,t,cam,danger){this.time.value=t;const L=this.L;if(!L)return;this.sky.position.copy(cam.position);
  this.sun.target.position.set(cam.position.x,0,cam.position.z);this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir,60);
  if(L.mood.storm){this.nextFl=(this.nextFl??6)-dt;if(this.nextFl<0){this.nextFl=5+Math.random()*11;this.flash=1;this.onThunder?.()}}this.flash=Math.max(0,this.flash-dt*(this.flash>.6?6:1.6));const fl=this.flash>.6?1:this.flash*(.5+.5*Math.sin(t*50));
  this.sun.intensity=this.sun0+fl*9;this.hemi.intensity=this.hemi0+fl*4;this.sky.material.uniforms.flash.value=fl;
  for(const f of L.fires){const k=.75+.25*Math.sin(t*13+f.p)*Math.sin(t*7.3+f.p*2);f.l.k=k;f.s.forEach((s,i)=>{const u=(t*1.3+i/3+f.p)%1;s.position.y=f.y+.15+u*.9;s.scale.setScalar(.55*(1-u*.6));s.material.opacity=.8*(1-u)*Math.min(1,u*6)})}
  for(const s of L.spin)s.rotation.z+=dt*s.userData.w;for(const b of L.blink){const on=((t*b.rate+b.ph)%1)<b.duty&&b.on!==0;b.mesh.visible=on;if(b.l)b.l.k=on?1:0}
  for(const l of L.lights){if(l.flick==1)l.k=((Math.sin(t*31+l.p)+Math.sin(t*17.7+l.p*3))>.2||Math.sin(t*1.7+l.p)>.5)?1:.08;else if(l.flick==2)l.k=.6+.4*Math.sin(t*3+l.p);if(l.g){l.g.material.opacity=(l.on?l.k:0)*.85;if(l.head)l.head.material.color.copy(l.c).multiplyScalar((l.on?l.k:0)*2.5+.03)}}
  // only the nearest lamps really shine; the rest are just their glow
  this.lt-=dt;if(this.lt<0){this.lt=.3;const cx=cam.position.x,cz=cam.position.z;for(const l of L.lights)l.d=l.on?(l.x-cx)**2+(l.z-cz)**2-(l.pri||0):1e9;this.near=L.lights.slice().sort((a,b)=>a.d-b.d).slice(0,this.pool.length)}
  this.pool.forEach((p,i)=>{const l=this.near&&this.near[i];if(!l||!l.on){p.intensity=0;return}p.position.set(l.x,l.y,l.z);p.color.copy(l.c);p.distance=l.dist;p.intensity=l.int*l.k});
  if(this.rain){const a=this.rain.geometry.attributes.position,cx=cam.position.x,cz=cam.position.z;this.rp.forEach((r,i)=>{r[1]-=r[3]*dt;if(r[1]<0){r[1]=12+Math.random()*3;r[0]=(Math.random()-.5)*30;r[2]=(Math.random()-.5)*30}a.setXYZ(i*2,cx+r[0],r[1],cz+r[2]);a.setXYZ(i*2+1,cx+r[0]+.05,r[1]+.55,cz+r[2])});a.needsUpdate=true}}
 // ---------- the kit ----------
 kit(L,root){const M=this.M,T=this.T,W=this,mx=new THREE.Matrix4,qq=new THREE.Quaternion,ee=new THREE.Euler,one=new THREE.Vector3(1,1,1),pp=new THREE.Vector3,K={M};
  const put=(geo,mat,x,y,z,ry=0,col,rx=0,rz=0)=>{let g=geo.index?geo.toNonIndexed():geo.clone();mx.compose(pp.set(x,y,z),qq.setFromEuler(ee.set(rx,ry,rz,'YXZ')),one);g.applyMatrix4(mx);const n=g.attributes.position.count,c=new Float32Array(n*3),k=C3(col??0xffffff);for(let i=0;i<n;i++){c[i*3]=k.r;c[i*3+1]=k.g;c[i*3+2]=k.b}g.setAttribute('color',new THREE.BufferAttribute(c,3));if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));for(const a in g.attributes)if(!['position','normal','uv','color'].includes(a))g.deleteAttribute(a);
   if(!L.batch.has(mat))L.batch.set(mat,[]);L.batch.get(mat).push(g)};K.put=put;
  const solid=(x,z,hx,hz,ry,h,o={})=>{const c={x,z,hx,hz,c:Math.cos(-ry),s:Math.sin(-ry),h,...o};L.col.push(c);return c};K.solid=solid;
  K.circle=(x,z,r,h=3,o={})=>{const c={x,z,r,h,...o};L.col.push(c);return c};
  K.wall=(x1,z1,x2,z2,o={})=>solid((x1+x2)/2,(z1+z2)/2,Math.abs(x2-x1)/2+.1,Math.abs(z2-z1)/2+.1,0,o.h??6,{thin:1,nonav:o.nonav,...o});
  // box sitting on y. s: 1 = solid, 0 = you walk through it
  K.box=(mat,x,y,z,w,h,d,o={})=>{put(new THREE.BoxGeometry(w,h,d),mat,x,y+h/2,z,o.ry||0,o.col,o.rx||0,o.rz||0);if(o.s!==0&&y<1.2)return solid(x,z,w/2,d/2,o.ry||0,y+h,o.c)};
  K.cyl=(mat,x,y,z,r,h,o={})=>{put(new THREE.CylinderGeometry(o.rt??r,r,h,o.seg||12),mat,x,y+h/2,z,0,o.col,o.rx||0,o.rz||0);if(o.s!==0&&y<1.2)return K.circle(x,z,r,y+h)};
  K.ground=(mat,x0,z0,x1,z1,y=0,col)=>{const g=new THREE.PlaneGeometry(x1-x0,z1-z0);g.rotateX(-Math.PI/2);put(g,mat,(x0+x1)/2,y,(z0+z1)/2,0,col);if(mat==M.dirt||mat==M.gravel)L.dirt.push([x0,z0,x1,z1])};
  // a road running north along x, with a centre line and edge lines
  K.road=(x,z0,z1,w,o={})=>{K.ground(M.asphalt,x-w/2,z0,x+w/2,z1,.02);if(o.lines!==0){for(let z=z0+2;z<z1-3;z+=7){const g=new THREE.PlaneGeometry(.14,3);g.rotateX(-Math.PI/2);put(g,M.flat,x,.035,z+1.5,0,o.lineCol||'#8f8a54')}for(const s of[-1,1]){const g=new THREE.PlaneGeometry(.12,z1-z0);g.rotateX(-Math.PI/2);put(g,M.flat,x+s*(w/2-.35),.035,(z0+z1)/2,0,'#77776f')}}
   if(o.walk){for(const s of[-1,1])K.box(M.walk,x+s*(w/2+o.walk/2),0,(z0+z1)/2,o.walk,.16,z1-z0,{s:0})}};
  const light=(x,y,z,col,int,dist,o={})=>{const l={x,y,z,c:C3(col),int,dist,on:o.on??1,k:1,flick:o.flick||0,p:rnd()*9,pri:o.pri||0};if(o.glow!==0){l.g=new THREE.Sprite(new THREE.SpriteMaterial({map:T.glow,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:true}));l.g.scale.setScalar(o.glow||1.6);l.g.position.set(x,y,z);root.add(l.g)}L.lights.push(l);return l};K.light=light;
  K.lamp=(x,z,o={})=>{const s=o.side||1,col=o.col||'#ffb35a';K.cyl(M.steel,x,0,z,.09,6.2,{col:'#3a3d3c',seg:8});put(new THREE.BoxGeometry(1.5,.09,.09),M.steel,x+s*.7,6.15,z,0,'#3a3d3c');
   const head=new THREE.Mesh(new THREE.BoxGeometry(.6,.1,.26),new THREE.MeshBasicMaterial({color:col}));head.position.set(x+s*1.3,6.08,z);root.add(head);const l=light(x+s*1.3,5.9,z,col,o.int??95,o.dist??24,{on:o.on,flick:o.flick});l.head=head;l.g.position.y=6;return l};
  K.flood=(x,y,z,o={})=>{const head=new THREE.Mesh(new THREE.BoxGeometry(.5,.35,.2),new THREE.MeshBasicMaterial({color:'#dfe9ff'}));head.position.set(x,y,z);root.add(head);const l=light(x,y-.3,z,'#cfe0ff',o.int??160,o.dist??34,{on:o.on??0,glow:2.6,pri:200});l.head=head;return l};
  K.fire=(x,z,y=.95)=>{K.cyl(M.rust,x,0,z,.33,.9,{col:'#6a5a50',seg:10});const s=[0,1,2].map(()=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:T.puff,color:'#ff8a2a',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));sp.position.set(x,y,z);root.add(sp);return sp});const l=light(x,y+.4,z,'#ff7a26',60,16,{glow:1.3,pri:60});L.fires.push({s,l,y,p:rnd()*9,x,z})};
  // cars: the side shape is cut out and given thickness, then glass, wheels and lamps are added
  const carGeo=k=>{if(W.car3[k])return W.car3[k];const c=CARS[k],sh=p=>{const s=new THREE.Shape();p.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));return s},ex=(p,d,bev)=>{const g=new THREE.ExtrudeGeometry(sh(p),{depth:d,bevelEnabled:bev>0,bevelSize:bev,bevelThickness:bev,bevelSegments:2,curveSegments:1});g.rotateY(-Math.PI/2);g.translate(d/2,0,0);return g};
   const body=ex(c.body,c.W-.14,.07),cx=c.glass.reduce((a,p)=>a+p[0],0)/c.glass.length,g1=ex(c.glass,c.W+.012,0),g2=ex(c.glass.map(([x,y])=>[cx+(x-cx)*1.035,y+.012]),c.W-.34,0);return W.car3[k]={body,glass:mergeGeometries([g1,g2])}};
  K.car=(x,z,ry=0,kind='sedan',col,o={})=>{const c=CARS[kind],g=carGeo(kind),tilt=o.tilt||0,y=o.y||0;col=col||PAINT[rnd()*PAINT.length|0];if(o.burnt)col=['#1b1614','#2a1c14','#221f1d'][rnd()*3|0];put(g.body,o.burnt?M.flat:M.paint,x,y,z,ry,col,0,tilt);if(!o.burnt)put(g.glass,M.glass,x,y,z,ry,0xffffff,0,tilt);
   const cs=Math.cos(ry),sn=Math.sin(ry),at=(lx,ly,lz)=>[x+lx*cs+lz*sn,y+ly,z-lx*sn+lz*cs];
   for(const sx of[-1,1])for(const sz of[-1,1]){if(o.burnt&&rnd()<.4)continue;const[wx,wy,wz]=at(sx*(c.W/2-.1),c.r,sz*c.wb);put(new THREE.CylinderGeometry(c.r,c.r,.22,12),M.rubber,wx,wy,wz,ry,'#ffffff',0,Math.PI/2);put(new THREE.CylinderGeometry(c.r*.55,c.r*.55,.235,10),M.paint,wx,wy,wz,ry,'#77777a',0,Math.PI/2)}
   for(const sx of[-1,1]){const[hx,hy,hz]=at(sx*(c.W/2-.3),c.body[c.body.length-2][1]-.1,c.L/2+.01);if(o.lights){const m=new THREE.Mesh(new THREE.BoxGeometry(.3,.13,.06),new THREE.MeshBasicMaterial({color:'#fff3d0'}));m.position.set(hx,hy,hz);m.rotation.y=ry;root.add(m);const[lx,ly,lz]=at(sx*.5,.8,c.L/2+2.5);const l=light(lx,ly,lz,'#ffe6b0',40,14,{glow:0,pri:30});if(o.blink){L.blink.push({mesh:m,l,rate:1.6,ph:0,duty:.5,name:o.blink})}}
    else put(new THREE.BoxGeometry(.3,.13,.06),M.paint,hx,hy,hz,ry,'#8d8d80');const[tx,ty,tz]=at(sx*(c.W/2-.3),c.body[1][1]-.12,-c.L/2-.01);put(new THREE.BoxGeometry(.28,.11,.05),M.flat,tx,ty,tz,ry,'#4a0a08')}
   if(kind=='tow'){for(const[lx,ly,lz,w,h,d,rx]of[[0,1.0,-1.3,1.7,.12,2.9,0],[0,1.5,-.9,.16,.16,2.2,-.5],[.5,1.5,-.9,.1,.1,2.2,-.5],[-.5,1.5,-.9,.1,.1,2.2,-.5],[0,1.95,.62,1.2,.14,.3,0]]){const[bx,by,bz]=at(lx,ly,lz);put(new THREE.BoxGeometry(w,h,d),ly>1.9?M.flat:M.steel,bx,by+y,bz,ry,ly>1.9?'#3a2a08':'#2a2b2c',rx)}
    if(o.beacon)for(const sx of[-1,1]){const[bx,by,bz]=at(sx*.4,2.06,.62),m=new THREE.Mesh(new THREE.BoxGeometry(.3,.1,.2),new THREE.MeshBasicMaterial({color:'#ffae1a'}));m.position.set(bx,by,bz);m.rotation.y=ry;root.add(m);const l=light(bx,by+.3,bz,'#ff9d14',26,13,{glow:1.1,pri:20});L.blink.push({mesh:m,l,rate:1.5,ph:sx>0?0:.5,duty:.45})}}
   if(o.solid!==0)solid(x,z,c.W/2,c.L/2,ry,y+c.h,{car:1});return{x,z,ry,kind}};
  // a building: four walls, a painted front, and a flat or pitched roof. face: which way the front looks (N S E W)
  K.building=(x,z,w,d,h,o={})=>{const wall=o.mat||M.brick;K.box(wall,x,0,z,w,h,d,{col:o.col});const f=o.face||'S',fz=f=='S'?[x,z-d/2-.02,0,w]:f=='N'?[x,z+d/2+.02,Math.PI,w]:f=='E'?[x+w/2+.02,z,-Math.PI/2,d]:[x-w/2-.02,z,Math.PI/2,d];
   if(o.front!==0){const tx=facade({wall:o.wallRGB||[92,60,50],brick:wall==M.brick,floors:o.floors||Math.max(1,Math.round(h/3.4)),cols:o.cols||Math.max(2,Math.round(fz[3]/3.2)),sign:o.sign,signBg:o.signBg,seed:(x*7+z*13)|0,lit:o.lit,door:o.door}),p=new THREE.Mesh(new THREE.PlaneGeometry(fz[3],h),new THREE.MeshStandardMaterial({map:tx,roughness:.9,emissiveMap:o.lit?tx:null,emissive:o.lit?'#ffffff':'#000000',emissiveIntensity:o.lit?.0:0}));p.position.set(fz[0],h/2,fz[1]);p.rotation.y=f=='S'?Math.PI:f=='N'?0:f=='E'?Math.PI/2:-Math.PI/2;p.receiveShadow=true;root.add(p)}
   if(o.roof=='gable'){const s=new THREE.Shape(),rh=o.rh||w*.32,a=o.along=='x';const hw=(a?d:w)/2+.4;s.moveTo(-hw,0);s.lineTo(0,rh);s.lineTo(hw,0);s.lineTo(-hw,0);const len=(a?w:d)+.8,g=new THREE.ExtrudeGeometry(s,{depth:len,bevelEnabled:false});g.translate(0,0,-len/2);put(g,o.roofMat||M.rust,x,h,z,a?Math.PI/2:0,o.roofCol||'#4a4038')}
   else{K.box(M.conc,x,h,z,w+.4,.3,d+.4,{s:0,col:'#3a3835'})}
   if(o.awning){const a=o.awning;put(new THREE.BoxGeometry(f=='E'||f=='W'?1.6:w*.9,.1,f=='E'||f=='W'?d*.9:1.6),M.flat,x+(f=='E'?w/2+.8:f=='W'?-w/2-.8:0),3,z+(f=='S'?-d/2-.8:f=='N'?d/2+.8:0),0,a,f=='E'?0:f=='W'?0:f=='S'?-.2:.2,f=='E'?-.2:f=='W'?.2:0)}};
  K.fence=(x1,z1,x2,z2,kind='chain',o={})=>{const len=Math.hypot(x2-x1,z2-z1),ry=Math.atan2(-(z2-z1),x2-x1),cxm=(x1+x2)/2,czm=(z1+z2)/2,h=kind=='chain'?2.4:1.25;
   if(kind=='chain'){const g=new THREE.PlaneGeometry(len,h);g.attributes.uv.array.forEach((v,i,a)=>a[i]=v*(i&1?h*2.2:len*2.2));put(g,M.chain,cxm,h/2,czm,ry,'#aab0b0');for(let d=0;d<=len+.01;d+=Math.min(3,len)){const t=d/len;put(new THREE.CylinderGeometry(.04,.04,h+.1,6),M.steel,x1+(x2-x1)*t,h/2,z1+(z2-z1)*t,0,'#5a5f5e')}put(new THREE.BoxGeometry(len,.05,.05),M.steel,cxm,h,czm,ry,'#5a5f5e')}
   else{for(let d=0;d<=len+.01;d+=2.4){const t=d/len;put(new THREE.BoxGeometry(.12,h+(rnd()*.1),.12),M.planks,x1+(x2-x1)*t,h/2,z1+(z2-z1)*t,ry,'#8a7a66')}for(const y of[.45,.95])put(new THREE.BoxGeometry(len,.12,.05),M.planks,cxm,y,czm,ry,'#8a7a66',0,(rnd()-.5)*.02)}
   return solid(cxm,czm,len/2,.08,ry,h,{thin:kind=='chain',low:kind!='chain',...o.c})};
  const inst=(k,geo,mat,m4)=>{(L.inst[k]||(L.inst[k]={geo,mat,list:[]})).list.push(m4.clone())};
  // trees: bare ones grown branch by branch, and dark pines
  if(!W.treeG){const grow=sd=>{setSeed(sd);const parts=[],br=(p,dir,len,r,dep)=>{const e=p.clone().addScaledVector(dir,len),g=new THREE.CylinderGeometry(r*.68,r,len,dep?5:7,1,true);g.translate(0,len/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir));g.translate(p.x,p.y,p.z);parts.push(g);if(dep<4){const n=dep<1?3:2;for(let i=0;i<n;i++){const d2=dir.clone().add(new THREE.Vector3(rnd()-.5,rnd()*.5+.05,rnd()-.5).multiplyScalar(1.1)).normalize();br(e,d2,len*(.62+rnd()*.2),r*.62,dep+1)}}};
    br(new THREE.Vector3(0,0,0),new THREE.Vector3((rnd()-.5)*.15,1,(rnd()-.5)*.15).normalize(),2.6+rnd()*1.2,.2,0);return mergeGeometries(parts)};W.treeG=[grow(5),grow(17),grow(29)];W.treeG.forEach(g=>g.userData={keep:1});
   const pg=[new THREE.CylinderGeometry(.12,.2,2.4,6)];pg[0].translate(0,1.2,0);for(let i=0;i<5;i++){const c=new THREE.ConeGeometry(1.7-i*.3,2.2,7);c.translate(0,2.6+i*1.35,0);pg.push(c)}W.pineG=mergeGeometries(pg);W.pineM=new THREE.MeshStandardMaterial({color:'#0e1a14',roughness:1,flatShading:true});const q=new THREE.PlaneGeometry(1,1);q.translate(0,.5,0);const q2=q.clone();q2.rotateY(Math.PI/2);W.tuftG=mergeGeometries([q,q2])}
  K.tree=(x,z,s=1,pine)=>{mx.compose(pp.set(x,0,z),qq.setFromEuler(ee.set(0,rnd()*TAU,0)),new THREE.Vector3(s,s*(.85+rnd()*.3),s));if(pine)inst('pine',W.pineG,W.pineM,mx);else inst('tree'+(rnd()*3|0),W.treeG[rnd()*3|0],M.bark,mx);if(pine!=2)K.circle(x,z,pine?.22*s:.2*s,6)};
  K.tufts=(k,x0,z0,x1,z1,n,h=.55,skip)=>{for(let i=0;i<n;i++){const x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0);if(skip&&skip(x,z))continue;const s=h*(.7+rnd()*.7);mx.compose(pp.set(x,0,z),qq.setFromEuler(ee.set(0,rnd()*TAU,0)),new THREE.Vector3(k=='corn'?1.1:s*1.9,k=='corn'?s:s,k=='corn'?1.1:s*1.9));inst(k,W.tuftG,k=='corn'?M.corn:M.grass,mx)}};
  K.sign=(x,z,ry,text,o={})=>{const w=o.w||2.4,h=o.h||.7,y=o.y||2.3;if(o.post!==0){for(const s of[-1,1])put(new THREE.CylinderGeometry(.04,.04,y+h/2,6),M.steel,x+Math.cos(ry)*s*w*.4,(y+h/2)/2,z-Math.sin(ry)*s*w*.4,0,'#55595a');K.circle(x,z,.15,3,{nonav:1})}const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:signTex(text,o.bg,o.fg,512,Math.round(512*h/w)),roughness:.6,side:THREE.DoubleSide}));p.position.set(x,y,z);p.rotation.y=ry;root.add(p)};
  // small things
  K.crate=(x,z,s=1,ry=rnd())=>K.box(M.planks,x,0,z,s,s,s,{ry,col:'#9a8468'});K.barrel=(x,z,col='#3d5a66')=>K.cyl(M.rust,x,0,z,.3,.9,{col,seg:10});
  K.tires=(x,z,n=4)=>{for(let i=0;i<n;i++)put(new THREE.CylinderGeometry(.36,.36,.22,12),M.rubber,x+(rnd()-.5)*.08,.11+i*.22,z+(rnd()-.5)*.08,0,'#ffffff');K.circle(x,z,.38,n*.22)};
  K.container=(x,z,ry,col)=>{K.box(M.rust,x,0,z,2.45,2.6,6.1,{ry,col:col||['#7a3a2a','#2f4a5a','#55603a'][rnd()*3|0]})};
  K.dumpster=(x,z,ry=0)=>K.box(M.rust,x,0,z,1.9,1.3,1.1,{ry,col:'#2f4a3a'});
  K.cone=(x,z)=>{put(new THREE.ConeGeometry(.16,.55,8),M.flat,x,.3,z,0,'#c8501a');put(new THREE.BoxGeometry(.36,.04,.36),M.flat,x,.02,z,0,'#1a1a1a')};
  K.barricade=(x,z,ry=0)=>{put(new THREE.BoxGeometry(2.2,.3,.06),M.flat,x,.95,z,ry,'#c8a21a');put(new THREE.BoxGeometry(2.2,.3,.06),M.flat,x,.5,z,ry,'#d8d4c8');for(const s of[-1,1])put(new THREE.BoxGeometry(.08,1.1,.5),M.steel,x+Math.cos(ry)*s,.55,z-Math.sin(ry)*s,ry,'#444');solid(x,z,1.1,.2,ry,1.1,{low:1})};
  K.hay=(x,z,ry=0)=>{put(new THREE.CylinderGeometry(.75,.75,1.3,14),M.dirt,x,.75,z,ry,'#b89a4a',0,Math.PI/2);solid(x,z,.65,.75,ry,1.5)};
  K.pole=(x,z)=>{K.cyl(M.planks,x,0,z,.13,8,{col:'#5a4a3c',seg:7});put(new THREE.BoxGeometry(2.2,.12,.12),M.planks,x,7.4,z,0,'#5a4a3c')};
  K.stain=(x,z,s=1.6)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(s,s),W.stainM||(W.stainM=new THREE.MeshBasicMaterial({map:T.spatter,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,color:'#553'})));m.rotation.x=-Math.PI/2;m.rotation.z=rnd()*6;m.position.set(x,.045,z);m.geometry.attributes.uv.array.forEach((v,i,a)=>a[i]=v*.5+(i&1?(rnd()<.5?0:0):0));root.add(m)};
  // things you pick up: they sit on the ground with a small light on them so you can find them
  K.pick=(kind,x,z,o={})=>{const g=new THREE.Group(),col={ammo:'#c9a13a',shells:'#b0442a',rounds:'#7a8a4a',med:'#d8d8d0',key:'#e0c860',fuel:'#a02a1a',battery:'#2a2a2e',pistol:'#222',shotgun:'#3a2a1c',rifle:'#3a2a1c'}[kind]||'#ccc';
   const b=(w,h,d,c,x=0,y=0,z=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:c,roughness:.6}));m.position.set(x,y,z);m.castShadow=true;g.add(m)};
   if(kind=='med'){b(.3,.2,.2,col);b(.14,.21,.05,'#b01818',0,0,.08);b(.05,.21,.14,'#b01818',0,0,.08)}else if(kind=='fuel'){b(.34,.42,.18,col,0,.1);b(.08,.1,.08,'#111',.1,.36)}else if(kind=='battery'){b(.3,.2,.18,col);b(.04,.05,.04,'#b01818',-.09,.12);b(.04,.05,.04,'#222',.09,.12)}
   else if(kind=='shotgun'||kind=='rifle'){b(.06,.07,1,'#1a1a1c',0,0,.1);b(.06,.11,.4,col,0,-.02,-.45)}else if(kind=='pistol'){b(.04,.05,.2,col);b(.04,.12,.05,col,0,-.07,-.06)}else if(kind=='key'){b(.05,.02,.16,col);b(.1,.02,.08,col,0,0,-.1)}else{b(.22,.12,.14,col);b(.2,.03,.12,'#2a2418',0,.07)}
   g.position.set(x,o.y??.18,z);g.rotation.y=rnd()*6;root.add(g);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T.glow,color:o.story?'#ffd27a':'#9fd0ff',transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}));s.scale.setScalar(o.story?1.3:.8);s.position.y=.15;g.add(s);
   const p={kind,x,z,g,n:o.n,id:o.id,story:o.story,step:o.step};L.picks.push(p);return p};
  // a walker waiting in the level. mode: idle | wander | eat | sleep (lying down until you come close) | crawl
  K.z=(type,x,z,mode='idle',o={})=>L.zs.push({type,x,z,mode,ry:o.ry??rnd()*TAU,s:o.s||0,tag:o.tag,wake:o.wake??7,wave:o.wave,delay:o.delay||0,hp:o.hp,size:o.size,deaf:o.deaf});
  K.rnd=rnd;K.root=root;K.T=T;return K}}
