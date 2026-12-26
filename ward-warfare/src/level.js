// The hospital: map, walls, doors, furniture, and the lighting that knows which room every lamp is in.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {FLOORS} from './floors.js';
import {rnd,setSeed,signTexture,decalTexture,windowTexture,moonTexture,glowTexture} from './textures.js';
export const C=3,W=15,H=11,CEIL=2.9;
export let MAP=[],FLOOR=null;
// What kind of room each letter is. Where it sits and what it is called changes from floor to floor.
export const ROOMS={A:{type:'patient',doors:'S',tint:[.92,1,.96]},B:{type:'patient',doors:'S',tint:[.9,.97,1]},C:{type:'lobby',doors:'S',tint:[1,.95,.84]},D:{type:'patient',doors:'S',tint:[.92,1,.96]},E:{type:'security',doors:'S',tint:[.86,.92,1]},
F:{type:'nurse',doors:'NS',tint:[.95,1,.92]},G:{type:'patient',doors:'N',tint:[1,.96,.88]},H:{type:'pharmacy',doors:'NS',tint:[.88,1,.93]},I:{type:'bath',doors:'S',tint:[.86,.98,1]},
J:{type:'surgery',doors:'N',tint:[.84,1,.97]},K:{type:'patient',doors:'NS',tint:[1,.95,.9]},L:{type:'kitchen',doors:'NS',tint:[1,.97,.86]},M:{type:'patient',doors:'S',tint:[.92,1,.96]},
N:{type:'storage',doors:'N',tint:[.93,.93,.9]},O:{type:'cold',doors:'N',tint:[.8,.93,1]},P:{type:'play',doors:'N',tint:[1,.92,.84]},Q:{type:'workshop',doors:'N',tint:[.95,.92,.86]},R:{type:'generator',doors:'N',tint:[.92,.9,.86]}};
export const zoneAt=(cx,cy)=>cx<0||cy<0||cx>=W||cy>=H?' ':MAP[cy][cx];
export const zoneXZ=(x,z)=>zoneAt(Math.floor(x/C),Math.floor(z/C));
export function setFloor(n){FLOOR=FLOORS[n];const m=FLOOR.map,e='.'.repeat(W);MAP=[m[0],m[0],e,m[1],m[1],e,m[2],m[2],e,m[3],m[3]];
 for(const id in ROOMS){const r=ROOMS[id];r.id=id;r.name=FLOOR.names[id];r.locked=id=='R'&&!!FLOOR.locked;let x0=99,y0=99,x1=0,y1=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(MAP[y][x]==id){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}Object.assign(r,{x0,y0,x1,y1,X:x0*C,Z:y0*C,w:(x1-x0+1)*C,d:(y1-y0+1)*C,cx:(x0+x1+1)*C/2,cz:(y0+y1+1)*C/2})}}
setFloor(1);
const NF=96,cellTex=new THREE.DataTexture(new Float32Array(W*H*3*4),W,H*3,THREE.RGBAFormat,THREE.FloatType),fixTex=new THREE.DataTexture(new Float32Array(NF*3*4),NF,3,THREE.RGBAFormat,THREE.FloatType);
export const U={uCells:{value:cellTex},uFix:{value:fixTex},uNoise:{value:null},uTime:{value:0},uAmb:{value:new THREE.Color(.010,.013,.017)},uFlash:{value:0},uTp:{value:[0,1,2].map(()=>new THREE.Vector4())},uTd:{value:[0,1,2].map(()=>new THREE.Vector4())}}; // uTp, uTd: friends' flashlights (place + reach, direction + brightness)
const GL=`uniform sampler2D uCells,uFix,uNoise;uniform vec3 uAmb;uniform vec4 uTp[3],uTd[3];varying vec3 vWP;`;
// Teach a normal three.js material about our room lights.
export function lit(m,{grime=1,ao=1}={}){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+GL).replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 gn=texture2D(uNoise,vWP.xz*.045+vWP.y*.07).rgb;vec3 g2=texture2D(uNoise,vec2(vWP.x+vWP.z,vWP.y)*.11).rgb;float gr=smoothstep(.42,.66,gn.r*.6+g2.g*.4);diffuseColor.rgb*=mix(1.,mix(1.08,.6,gr),${grime.toFixed(2)})${grime>0?'*(.9+.2*texture2D(uNoise,vWP.xz*1.9+vWP.y*2.3).b)*(.9+.2*texture2D(uNoise,vWP.xz*5.3+vWP.y*6.1).g)':''};}`)
 .replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
 {vec3 Nw=inverseTransformDirection(nonPerturbedNormal,viewMatrix);vec3 P=vWP;vec3 Q=P+Nw*.12;ivec2 c=ivec2(floor(Q.xz/3.));
 if(c.x>=0&&c.y>=0&&c.x<${W}&&c.y<${H}){vec4 a=texelFetch(uCells,ivec2(c.x,c.y*3),0),b=texelFetch(uCells,ivec2(c.x,c.y*3+1),0),w=texelFetch(uCells,ivec2(c.x,c.y*3+2),0);
 vec2 f=P.xz-vec2(c)*3.;int wm=int(w.x+.5);vec3 an=abs(Nw);float o=1.;
 if((wm&1)>0)o*=1.-.5*exp(-max(f.y-.08,0.)*4.)*(1.-an.z);if((wm&4)>0)o*=1.-.5*exp(-max(2.92-f.y,0.)*4.)*(1.-an.z);
 if((wm&8)>0)o*=1.-.5*exp(-max(f.x-.08,0.)*4.)*(1.-an.x);if((wm&2)>0)o*=1.-.5*exp(-max(2.92-f.x,0.)*4.)*(1.-an.x);
 o*=1.-.5*exp(-P.y*4.5)*(1.-an.y);o*=1.-.4*exp(-max(${CEIL}-P.y,0.)*4.)*(1.-an.y);o=mix(1.,o,${ao.toFixed(2)});
 IncidentLight dl;dl.visible=true;vec3 bounce=vec3(0.);
 for(int i=0;i<4;i++){int id=int(a[i]);if(id<0)continue;vec3 e=texelFetch(uFix,ivec2(id,1),0).rgb;if(e.r+e.g+e.b<.002)continue;vec4 l=texelFetch(uFix,ivec2(id,0),0);vec3 d=l.xyz-P;float r2=dot(d,d),r=sqrt(r2);
  float win=clamp(1.-pow(r/8.2,4.),0.,1.);float down=l.w>.5?1.:clamp(.35+.8*d.y/r,0.,1.);bounce+=e*win*.055/(1.+r*.35);dl.direction=normalize((viewMatrix*vec4(d,0.)).xyz);dl.color=e*win*win*down/(r2+.35)*mix(1.,o,.6);RE_Direct(dl,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
 for(int i=0;i<2;i++){int di=int(b[i*2]),id=int(b[i*2+1]);if(di<0||id<0)continue;vec4 D=texelFetch(uFix,ivec2(di,2),0);if(D.w<.02)continue;vec3 e=texelFetch(uFix,ivec2(id,1),0).rgb;if(e.r+e.g+e.b<.002)continue;vec3 L=texelFetch(uFix,ivec2(id,0),0).xyz;vec3 d=L-P;float r2=dot(d,d),r=sqrt(r2);
  float t=D.z<.5?(D.y-P.z)/(d.z+1e-5):(D.x-P.x)/(d.x+1e-5);if(t<0.||t>1.)continue;vec3 h=P+d*t;float off=D.z<.5?abs(h.x-D.x):abs(h.z-D.y);float so=.05+.12*t;
  float v=smoothstep(.6*D.w+so,.6*D.w-so,off)*smoothstep(2.15+so,2.15-so,h.y);if(v<.002)continue;float win=clamp(1.-pow(r/11.,4.),0.,1.);dl.direction=normalize((viewMatrix*vec4(d,0.)).xyz);dl.color=e*win*v*1.25/(r2+.35)*o;RE_Direct(dl,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
 for(int i=0;i<3;i++){if(uTd[i].w<.01)continue;vec3 d=uTp[i].xyz-P;float r=length(d);if(r>16.)continue;vec3 q=d/r;float cc=dot(-q,uTd[i].xyz),ax=cc*r;float v=(smoothstep(.8,.91,cc)*.5+smoothstep(.89,.99,cc)*.65)*smoothstep(uTp[i].w+.75,uTp[i].w+.35,ax)*smoothstep(16.,9.,r)*smoothstep(.12,.5,r);if(v<.004)continue;
  dl.direction=normalize((viewMatrix*vec4(q,0.)).xyz);dl.color=vec3(1.,.93,.82)*uTd[i].w*v/pow(r,1.3);RE_Direct(dl,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
 reflectedLight.indirectDiffuse+=(uAmb+bounce)*o*diffuseColor.rgb*(.75+.25*Nw.y);reflectedLight.directDiffuse*=mix(1.,o,.35);
 }}`)};m.customProgramCacheKey=()=>'lit'+grime+ao;return m}
const pointAt=(id,x,y,z,w)=>fixTex.image.data.set([x,y,z,w],id*4);
let keepGlow=null;
export function buildLevel(scene,T,hi){
 setSeed(FLOOR.seed);const LK=FLOOR.look,own=[];U.uNoise.value=T.noise;
 const L={doors:[],fixtures:[],boxes:[],walls:[],hides:[],spots:[],windows:[],chunks:{},anchors:{},tick:[],group:new THREE.Group()};scene.add(L.group);
 const mk=(t,o,g)=>lit(new THREE.MeshStandardMaterial({...t,vertexColors:true,metalness:0,...o}),g);
 const M=L.mats={wall:mk(T.wall),floor:mk(T.floor,{normalScale:new THREE.Vector2(.7,.7)}),ceil:mk(T.ceil),metal:mk(T.metal,{metalness:.25},{grime:.6}),steel:mk(T.metal,{metalness:.85,roughness:.8},{grime:.5}),wood:mk(T.wood,{},{grime:.5}),cloth:mk(T.cloth,{},{grime:.7}),plastic:mk({},{roughness:.5},{grime:.4}),
  glass:lit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.08,metalness:0,transparent:true,opacity:.35,depthWrite:false}))};M.wall.color.set(LK.wall);M.floor.color.set(LK.floor);M.ceil.color.set(LK.ceil);
 const acc={};const v=new THREE.Vector3(),col=new THREE.Color();
 const put=(mat,zone,geo,mtx,color,uvs)=>{const k=zone+'|'+mat,a=acc[k]||(acc[k]={p:[],n:[],u:[],c:[]});const g=geo.index?geo.toNonIndexed():geo;const gp=g.attributes.position,gn=g.attributes.normal,gu=g.attributes.uv;const nm=new THREE.Matrix3().getNormalMatrix(mtx);col.set(color);const s=uvs||1,ox=rnd(),oy=rnd();
  for(let i=0;i<gp.count;i++){v.fromBufferAttribute(gn,i);const lx=Math.abs(v.x),ly=Math.abs(v.y),lz=Math.abs(v.z);const px=gp.getX(i),py=gp.getY(i),pz=gp.getZ(i);let uu,vv;if(uvs===0){uu=gu.getX(i);vv=gu.getY(i)}else if(lx>ly&&lx>lz){uu=pz;vv=py}else if(ly>lz){uu=px;vv=pz}else{uu=px;vv=py}a.u.push(uu*s+ox,vv*s+oy);
   v.applyMatrix3(nm).normalize();a.n.push(v.x,v.y,v.z);v.set(px,py,pz).applyMatrix4(mtx);a.p.push(v.x,v.y,v.z);a.c.push(col.r,col.g,col.b)}};
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=new THREE.Vector3(1,1,1);
 const mat4=(x,y,z,rx=0,ry=0,rz=0)=>m4.compose(new THREE.Vector3(x,y,z),q.setFromEuler(e.set(rx,ry,rz,'YXZ')),one);
 // Furniture is built in a small local frame F={zone,x,z,r} so any piece can be turned.
 let F={zone:'.',x:0,z:0,r:0};
 const loc=(x,z)=>{const c=Math.cos(F.r),s=Math.sin(F.r);return[F.x+x*c+z*s,F.z-x*s+z*c]};
 const box=(mt,c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{const[X,Z]=loc(x,z);const big=Math.min(w,h,d)>.03&&Math.max(w,h,d)>.25;put(mt,F.zone,big?new RoundedBoxGeometry(w,h,d,1,Math.min(.022,Math.min(w,h,d)*.24)):new THREE.BoxGeometry(w,h,d),mat4(X,y,Z,rx,F.r+ry,rz),c)};
 const cyl=(mt,c,x,y,z,r1,r2,h,rx=0,rz=0,n=12)=>{const[X,Z]=loc(x,z);put(mt,F.zone,new THREE.CylinderGeometry(r1,r2,h,n,1),mat4(X,y,Z,rx,F.r,rz),c)};
 const ball=(mt,c,x,y,z,r,sy=1)=>{const[X,Z]=loc(x,z);put(mt,F.zone,new THREE.SphereGeometry(r,14,10).scale(1,sy,1),mat4(X,y,Z,0,F.r),c)};
 const tor=(mt,c,x,y,z,R,r,rx=0,ry=0)=>{const[X,Z]=loc(x,z);put(mt,F.zone,new THREE.TorusGeometry(R,r,8,22),mat4(X,y,Z,rx,F.r+ry),c)};
 const lathe=(mt,c,x,y,z,pts)=>{const[X,Z]=loc(x,z);put(mt,F.zone,new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),16),mat4(X,y,Z,0,F.r),c)};
 const solid=(w,d,h=1,x=0,z=0)=>{const[X,Z]=loc(x,z);const t=Math.abs(Math.sin(F.r))>.5;const a=(t?d:w)/2,b=(t?w:d)/2;L.boxes.push({x0:X-a,x1:X+a,z0:Z-b,z1:Z+b,h})};
 // blob shadows and decals
 const flat={sh:{p:[],u:[],n:[]},de:{p:[],u:[],n:[]},si:{p:[],u:[],n:[]}};
 const quad=(k,c,ux,vx,uv,n)=>{const[a,b,d,f]=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[c[0]+ux[0]*i+vx[0]*j,c[1]+ux[1]*i+vx[1]*j,c[2]+ux[2]*i+vx[2]*j]);const[u0,v0,u1,v1]=uv;flat[k].p.push(...a,...b,...d,...a,...d,...f);flat[k].u.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);for(let i=0;i<6;i++)flat[k].n.push(...n)};
 const shadow=(w,d,x=0,z=0)=>{const[X,Z]=loc(x,z);const c=Math.cos(F.r),s=Math.sin(F.r);quad('sh',[X,.006+rnd()*.003,Z],[c*w*.68,0,-s*w*.68],[-s*d*.68,0,-c*d*.68],[0,0,1,1],[0,1,0])};
 const cellUV=i=>{const x=(i%4)/4,y=1-((i>>2)+1)/4;return[x+.004,y+.004,x+.246,y+.246]};
 const floorDecal=(i,x,z,s,r)=>quad('de',[x,.012+rnd()*.004,z],[Math.cos(r)*s,0,-Math.sin(r)*s],[-Math.sin(r)*s,0,-Math.cos(r)*s],cellUV(i),[0,1,0]);
 // face: direction the wall looks toward
 const wallDecal=(i,x,y,z,s,nx,nz)=>quad('de',[x+nx*.012,y,z+nz*.012],[nz*s,0,-nx*s],[0,s,0],cellUV(i),[nx,0,nz]);

 // ---- walls, floors, ceilings ----
 const wallQuad=(zone,x0,z0,x1,z1,y0,y1,nx,nz,c)=>{const k=zone+'|wall',a=acc[k]||(acc[k]={p:[],n:[],u:[],c:[]});col.setRGB(...c);const along=nz?x0:z0,len=Math.hypot(x1-x0,z1-z0),s=nz?Math.sign(x1-x0):Math.sign(z1-z0),off=(nx+nz>0?0:.35);const u0=along/6+off,u1=(along+len*s)/6+off;
  const A=[x0,y0,z0],B=[x1,y0,z1],D=[x1,y1,z1],E=[x0,y1,z0];const tri=[[A,u0,y0],[B,u1,y0],[D,u1,y1],[A,u0,y0],[D,u1,y1],[E,u0,y1]];for(const[p,u,y]of tri){a.p.push(...p);a.n.push(nx,0,nz);a.u.push(u,y/CEIL*.998+.001);a.c.push(col.r,col.g,col.b)}};
 const tintOf=z=>z=='.'?[.95,1,.93]:ROOMS[z].tint;const masks=new Uint8Array(W*H),hasWall=new Set();const T2=.08,DW=.6,DH=2.18;
 const doorOf=(cx,cy,n)=>{const r=ROOMS[zoneAt(cx,cy)];return r&&r.doors.includes(n)&&cx==r.x0+1&&(n=='N'?cy==r.y0:cy==r.y1)};
 const isDoor=(ax,ay,bx,by)=>ax==bx&&(by>ay?doorOf(ax,ay,'S')||doorOf(bx,by,'N'):doorOf(ax,ay,'N')||doorOf(bx,by,'S'));
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const z=zoneAt(x,y),t=tintOf(z),X=x*C,Z=y*C;
  [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]].forEach(([dx,dy,bit])=>{const nb=zoneAt(x+dx,y+dy);if(nb==z)return;masks[y*W+x]|=bit;
   // corners in order so the quad faces into the cell
   const cx=X+1.5,cz=Z+1.5,ex=cx+dx*(1.5-T2),ez=cz+dy*(1.5-T2),ax=-dy,az=dx; // along vector
   const p=(s)=>[ex+ax*s*-1,ez+az*s*-1];const seg=(s0,s1,y0,y1)=>{const a=p(s0),b=p(s1);wallQuad(z,a[0],a[1],b[0],b[1],y0,y1,-dx,-dy,t)};
   const door=nb!=' '&&dy&&isDoor(x,y,x+dx,y+dy);
   if(door){seg(1.5,DW,0,CEIL);seg(-DW,-1.5,0,CEIL);seg(DW,-DW,DH,CEIL)}else seg(1.5,-1.5,0,CEIL);
   const wx=X+(dx>0?C:0),wz=Z+(dy>0?C:0);if(dx){hasWall.add(wx+','+Z);hasWall.add(wx+','+(Z+C))}else{hasWall.add(X+','+wz);hasWall.add((X+C)+','+wz)}
   F={zone:z,x:0,z:0,r:0};const trim=z=='.'?'#5b6a64':'#6d6f66';const bx=(a,b)=>{const m=(a+b)/2,l=Math.abs(a-b),q0=p(m);box('wood',trim,q0[0]-dx*.012,.06,q0[1]-dy*.012,dx?.024:l,.12,dx?l:.024);if(z=='.'&&l>1)box('wood','#8a7452',q0[0]-dx*.05,.98,q0[1]-dy*.05,dx?.045:l-.1,.13,dx?l-.1:.045)};
   if(door){bx(1.5,DW+.06);bx(-DW-.06,-1.5)}else bx(1.5,-1.5);
   if(nb==' '||dx>0||dy>0){if(door){for(const s of[-1,1]){const m=s*1.05;L.walls.push({x0:cx+m-.45,x1:cx+m+.45,z0:wz-T2,z1:wz+T2})}}else if(dx)L.walls.push({x0:wx-T2,x1:wx+T2,z0:Z-T2,z1:Z+C+T2});else L.walls.push({x0:X-T2,x1:X+C+T2,z0:wz-T2,z1:wz+T2})}
  });
  for(const[yy,n,mt]of[[0,1,'floor'],[CEIL,-1,'ceil']]){const k=z+'|'+mt,a=acc[k]||(acc[k]={p:[],n:[],u:[],c:[]});const tc=mt=='floor'?(z=='.'?[.92,1,.95]:t):[1,1,1];col.setRGB(...tc);const q=[[X,Z],[X+C,Z],[X+C,Z+C],[X,Z+C]];for(const i of n>0?[0,2,1,0,3,2]:[0,1,2,0,2,3]){a.p.push(q[i][0],yy,q[i][1]);a.n.push(0,n,0);a.u.push(q[i][0]/(mt=='floor'?3:2),q[i][1]/(mt=='floor'?3:2));a.c.push(col.r,col.g,col.b)}}}
 for(const k of hasWall){const[x,z]=k.split(',').map(Number);F={zone:'.',x:0,z:0,r:0};box('wood','#6a756c',x,CEIL/2,z,.2,CEIL,.2)}

 // ---- doors ----
 const leafMat=M.metal;
 const addDoor=(room,side,o={})=>{const r=ROOMS[room],x=r.X+4.5,z=side=='N'?r.Z:r.Z+r.d,into=side=='N'?1:-1,id=L.doors.length;
  F={zone:'.',x,z,r:0};const fc=o.exit?'#6b2f28':'#4a5a58';box('metal',fc,-DW-.035,DH/2,0,.07,DH,.2);box('metal',fc,DW+.035,DH/2,0,.07,DH,.2);box('metal',fc,0,DH+.03,0,DW*2+.14,.08,.2);
  delete acc['L|metal'];delete acc['L|steel'];delete acc['L|plastic'];
  const dc=room=='R'?'#8f7a2f':room=='E'?'#4c6078':'#6f8578';F={zone:'L',x:0,z:0,r:0};
  box('metal',dc,DW,.55,0,1.16,1.08,.05);box('metal',dc,DW,2.0,0,1.16,.32,.05);box('metal',dc,.19,1.46,0,.34,.8,.05);box('metal',dc,1.02,1.46,0,.32,.8,.05);box('steel','#9aa19e',DW,.18,0,1.06,.24,.056);
  for(const s of[-1,1]){box('steel','#b9beb9',1.06,1.02,s*.05,.05,.16,.05);cyl('steel','#c9cec9',1.0,1.02,s*.075,.012,.012,.13,0,Math.PI/2)}
  for(let i=0;i<4;i++)box('plastic','#20282a',.43+i*.115,1.46,0,.006,.8,.012);
  const g=new THREE.Group();for(const k of['metal','steel','plastic']){const a=acc['L|'+k];delete acc['L|'+k];if(!a)continue;const m=new THREE.Mesh(toGeo(a),M[k]);m.castShadow=true;m.receiveShadow=true;g.add(m)}
  g.position.set(x-DW,0.01,z);L.group.add(g);
  const d={id,room,side,x,z,into,g,open:0,target:0,locked:!!r.locked,box:{x0:x-DW,x1:x+DW,z0:z-.06,z1:z+.06}};L.doors.push(d);
  // sign above the door on the hallway side
  L.signs.push(d);const si=Object.keys(ROOMS).indexOf(room),u=(si%2)/2,vv=1-((si>>1)+1)*80/1024;quad('si',[x,2.46,z-into*.1],[-into*.5,0,0],[0,.078,0],[u,vv,u+.5,vv+80/1024],[0,0,-into]);return d};
 L.signs=[];
 for(const id in ROOMS)for(const s of ROOMS[id].doors)addDoor(id,s);
 L.setDoor=(d,o)=>{d.open=o;d.g.rotation.y=(d.into>0?-1:1)*o*o*(3-2*o)*1.72;fixTex.image.data.set([d.x,d.z,0,Math.min(1,o*1.15)],(NF*2+d.id)*4);fixTex.needsUpdate=true};

 // ---- lights ----
 const lamps={p:[],n:[],f:[],k:[]};
 const fixture=(x,z,o={})=>{const id=L.fixtures.length,f={id,x,y:o.y??CEIL-.16,z,zone:zoneXZ(x,z),type:o.type||'tube',color:new THREE.Color(o.color||LK.lamp),I:o.I??15,mode:'off',cur:0,rot:o.rot||0,seed:rnd()*99};L.fixtures.push(f);pointAt(id,x,f.y,z,f.type=='tube'?0:1);
  if(f.type=='tube'){F={zone:f.zone,x,z,r:f.rot};box('metal','#b9beb4',0,CEIL-.04,0,1.36,.07,.3);box('metal','#8e948c',0,CEIL-.1,.125,1.34,.07,.02);box('metal','#8e948c',0,CEIL-.1,-.125,1.34,.07,.02);
   for(const s of[-.055,.055]){const[X,Z]=loc(0,s);const g=new THREE.CylinderGeometry(.018,.018,1.22,8).toNonIndexed();mat4(X,CEIL-.105,Z,0,f.rot,Math.PI/2);g.applyMatrix4(m4);lamps.p.push(...g.attributes.position.array);for(let i=0;i<g.attributes.position.count;i++){lamps.f.push(id);lamps.k.push(0)}}
   // haze under the lamp: crossed soft planes
   for(const a of[0,Math.PI/2]){const c=Math.cos(f.rot+a),s=Math.sin(f.rot+a),w0=a?.13:.62,w1=a?.95:1.35,h=2.2,y=CEIL-.13;const q=[[-w0,0],[w0,0],[w1,h],[-w1,h]];for(const i of[0,1,2,0,2,3]){lamps.p.push(x+q[i][0]*c,y-q[i][1],z-q[i][0]*s);lamps.f.push(id);lamps.k.push(1+(i>1?1:0)+(i==1||i==2?.5:0))}}}
  return f};
 for(const cy of[2,5,8])for(const cx of[0,2,5,7,9,12,14])fixture(cx*C+1.5,cy*C+1.5,{rot:cx%7?0:Math.PI/2,I:12.5});
 for(const id in ROOMS){const r=ROOMS[id];fixture(r.X+2.4,r.cz,{rot:Math.PI/2,I:10.5});fixture(r.X+6.6,r.cz,{rot:Math.PI/2,I:10.5})}
 // windows with moonlight on the outside walls
 for(const id in ROOMS){const r=ROOMS[id],n=r.y0==0;if(!n&&r.y1!=H-1)continue;for(const lx of id=='C'?[1.6,7.4]:[2.6,6.6]){const x=r.X+lx,z=n?T2:33-T2,nz=n?1:-1;L.windows.push({x,z,nz});F={zone:id,x,z:z+nz*.02,r:0};for(const s of[-1,1])box('wood','#7c8278',s*.55,1.75,0,.09,1.32,.1);box('wood','#7c8278',0,2.4,0,1.2,.09,.1);box('wood','#8a9086',0,1.08,nz*.03,1.3,.07,.18)}
  fixture(r.X+4.5,n?.7:32.3,{type:'moon',color:'#7fa4e0',I:id=='C'?1.6:1.15,y:1.9})}
 const exitL=fixture(ROOMS.C.cx,.6,{type:'exit',color:'#ff4a34',I:1.3,y:2.35});L.exitLight=exitL;
 const genL=fixture(ROOMS.R.X+4.5,31.2,{type:'gen',color:'#ff7a2a',I:.9,y:1.6});L.genLight=genL;
 // Which lamps can light which cell
 const cd=cellTex.image.data,near=(z,x,zz)=>{let b=-1,bd=1e9;for(const f of L.fixtures)if(f.zone==z&&f.type=='tube'){const d=(f.x-x)**2+(f.z-zz)**2;if(d<bd){bd=d;b=f.id}}return b};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const z=zoneAt(x,y),X=x*C+1.5,Z=y*C+1.5;let l=L.fixtures.filter(f=>f.zone==z&&(z!='.'||((Math.abs(f.x-X)<.1&&(x%7==0)&&Math.abs(f.z-Z)<8)||(Math.abs(f.z-Z)<.1&&(y%3==2)&&Math.abs(f.x-X)<8))));l.sort((a,b)=>(a.x-X)**2+(a.z-Z)**2-(b.x-X)**2-(b.z-Z)**2);
  const sp=[];for(const d of L.doors){const hz=d.side=='N'?d.z-1.5:d.z+1.5;const rz=d.side=='N'?d.z+1.5:d.z-1.5;if(z=='.'&&Math.abs(Z-hz)<.1&&Math.abs(X-d.x)<6.1)sp.push([Math.abs(X-d.x),d.id,near(d.room,d.x,d.z)]);if(z==d.room)sp.push([Math.hypot(X-d.x,Z-rz),d.id,near('.',d.x,d.z)])}
  sp.sort((a,b)=>a[0]-b[0]);const i=y*3*W+x;for(let k=0;k<4;k++)cd[i*4+k]=l[k]?l[k].id:-1;for(let k=0;k<2;k++){cd[(i+W)*4+k*2]=sp[k]?sp[k][1]:-1;cd[(i+W)*4+k*2+1]=sp[k]?sp[k][2]:-1}cd[(i+2*W)*4]=masks[y*W+x]}
 cellTex.needsUpdate=true;fixTex.needsUpdate=true;

 // ---- furniture ----
 const at=(r,lx,lz,rot=0)=>{F={zone:r.id,x:r.X+lx,z:r.Z+lz,r:rot*Math.PI/2}};
 const J=(a,b)=>a+rnd()*(b-a),pick=a=>a[rnd()*a.length|0];
 const wheel=(x,z,y=.05)=>{cyl('plastic','#1c1f20',x,y,z,.05,.05,.03,0,Math.PI/2,10);cyl('steel','#8a8f8c',x,y+.06,z,.012,.012,.08)};
 // bed: head at -x. Real gap underneath so you can hide.
 const bed=(r,lx,lz,rot,{gurney=false,small=false}={})=>{at(r,lx,lz,rot);const l=small?1.6:2.05,w=gurney?.72:.96,y=.5,fr=gurney?'#a7adaa':'#c4c8bd';shadow(l,w);
  for(const s of[-1,1]){box('metal',fr,0,y,s*(w/2-.025),l,.06,.05);for(const t of[-1,1]){box('metal',fr,t*(l/2-.06),y/2+.04,s*(w/2-.05),.05,y-.1,.05);wheel(t*(l/2-.06),s*(w/2-.05))}}
  for(let i=0;i<6;i++)box('metal','#777c77',-l/2+.2+i*(l-.4)/5,y,0,.05,.025,w-.06);
  box('cloth','#b9b9a4',0,y+.12,0,l-.08,.17,w-.04);box('cloth','#e9e6d8',-l/2+.27,y+.25,J(-.05,.05),.36,.12,w*.62,0,J(-.2,.2),.1);
  if(!gurney){const bc=pick(['#5f7d78','#7a6a5a','#6c7590','#8b8f7a']);box('cloth',bc,.28,y+.22,.0,l*.62,.05,w+.03);box('cloth',bc,.28,y+.1,w/2+.012,l*.6,.26,.02,0,0,J(-.05,.05));box('cloth',bc,-.32+J(-.05,.05),y+.255,0,.2,.05,w,0,J(-.12,.12));
   for(const t of[-1,1]){const h=t<0?.62:.38;for(const s of[-1,1])cyl('metal',fr,t*(l/2),y+h/2,s*(w/2-.03),.02,.02,h);cyl('metal',fr,t*(l/2),y+h,0,.02,.02,w-.06,Math.PI/2);for(let i=-2;i<=2;i++)cyl('metal',fr,t*(l/2),y+h/2,i*w/6,.009,.009,h)}}
  else{for(const s of[-1,1])cyl('steel','#aab',0,y+.36,s*(w/2),.012,.012,l*.6,0,Math.PI/2);box('cloth','#aeb2a0',.1,y+.215,0,l*.7,.03,w*.98)}
  solid(l,w,.8);const[X,Z]=loc(0,0);L.hides.push({kind:'bed',x:X,z:Z,y:.27,room:r.id,len:l,w,rot:F.r})};
 const locker=(r,lx,lz,rot,c='#6d7f82')=>{at(r,lx,lz,rot);shadow(.8,.6);const w=.78,d=.56,h=1.95;box('metal',c,0,h/2,-d/2+.01,w,h,.02);for(const s of[-1,1])box('metal',c,s*(w/2-.01),h/2,0,.02,h,d);box('metal',c,0,h-.01,0,w,.02,d);box('metal',c,0,.04,0,w,.08,d);
  for(const s of[-1,1]){box('metal',c,s*.195,.68,d/2,.37,1.2,.022);box('metal',c,s*.195,1.84,d/2,.37,.2,.022);for(const t of[-1,1])box('metal',c,s*.195+t*.16,1.52,d/2,.05,.46,.022);for(let i=0;i<7;i++)box('metal',c,s*.195,1.32+i*.066,d/2,.3,.03,.03,.5);box('steel','#c5cac6',s*.05,1.05,d/2+.02,.02,.14,.02)}
  solid(w,d,2);const[X,Z]=loc(0,.02);L.hides.push({kind:'locker',x:X,z:Z,y:1.5,room:r.id,rot:F.r})};
 const cabinet=(r,lx,lz,rot,{w=.6,h=.8,d=.45,c='#9aa7a0',top=1}={})=>{at(r,lx,lz,rot);shadow(w,d);box('metal',c,0,h/2+.03,0,w,h-.06,d);if(top)box('wood','#8d8069',0,h+.01,0,w+.03,.03,d+.03);const n=Math.max(1,Math.round(h/.3));for(let i=0;i<n;i++){const y=.1+(i+.5)*(h-.12)/n;box('metal',c,0,y,d/2+.008,w-.05,(h-.12)/n-.02,.016);box('steel','#c5cac6',0,y,d/2+.026,.12,.015,.02)}solid(w,d,h);return h+.025};
 const desk=(r,lx,lz,rot,{w=1.7,d=.75,c='#8a6f50'}={})=>{at(r,lx,lz,rot);shadow(w,d);box('wood',c,0,.75,0,w,.045,d);for(const s of[-1,1])box('wood',c,s*(w/2-.03),.37,0,.045,.73,d-.06);box('wood',c,0,.45,-d/2+.05,w-.1,.5,.025);box('metal','#7d8782',w/2-.28,.5,.02,.42,.44,d-.12);solid(w,d,.8)};
 const chair=(r,lx,lz,ry,c='#4c5a5c')=>{at(r,lx,lz);F.r=ry;box('plastic',c,0,.45,0,.42,.04,.42);box('plastic',c,0,.75,-.2,.4,.36,.035,-.12);for(const a of[-1,1])for(const b of[-1,1])cyl('steel','#8d9390',a*.18,.22,b*.18,.012,.012,.44);shadow(.4,.4)};
 const table=(r,lx,lz,rot,{w=1.4,d=.7,h=.78,steel=false}={})=>{at(r,lx,lz,rot);shadow(w,d);const m=steel?'steel':'wood',c=steel?'#b4bab6':'#8a7355';box(m,c,0,h,0,w,.04,d);for(const a of[-1,1])for(const b of[-1,1])box(steel?'steel':'wood',steel?'#9aa09c':'#75624a',a*(w/2-.05),h/2,b*(d/2-.05),.05,h,.05);if(steel)box(m,'#9aa09c',0,.2,0,w-.08,.025,d-.08);solid(w,d,h);return h+.02};
 const bottle=(x,y,z)=>{const h=J(.09,.2),rr=J(.025,.045);lathe('plastic',pick(['#5b3b1e','#3c5a4a','#c9c6b4','#7d2f2a','#33506b','#8b8a78']),x,y,z,[[0,0],[rr,0],[rr,h*.68],[rr*.45,h*.8],[rr*.45,h],[0,h]])};
 const carton=(x,y,z,s=.3)=>{const h=s*J(.6,1);box('wood',pick(['#a58058','#96744f','#b08e66']),x,y+h/2,z,s*J(.8,1.2),h,s*J(.8,1.1),0,J(-.3,.3));return h};
 const shelf=(r,lx,lz,rot,{w=1.6,h=1.95,d=.42,fill='mix'}={})=>{at(r,lx,lz,rot);shadow(w,d);for(const a of[-1,1])for(const b of[-1,1])box('metal','#6e7672',a*(w/2-.02),h/2,b*(d/2-.02),.035,h,.035);for(let i=0;i<4;i++){const y=.18+i*(h-.24)/3;box('metal','#858d88',0,y,0,w,.025,d);if(i<4)for(let x=-w/2+.12;x<w/2-.1;){const t=fill=='mix'?rnd():fill=='bottles'?.2:.9;if(rnd()<.2){x+=.16;continue}if(i==3&&fill!='bottles'){x+=.3;continue}if(t<.55){bottle(x,y+.014,J(-.12,.12));if(rnd()<.6)bottle(x+J(-.03,.03),y+.014,J(-.05,.15));x+=J(.08,.13)}else{carton(x+.08,y+.012,0,J(.18,.3));x+=.36}}}solid(w,d,h)};
 const iv=(r,lx,lz)=>{at(r,lx,lz);for(let i=0;i<5;i++)box('metal','#50565a',Math.cos(i*1.257)*.12,.05,Math.sin(i*1.257)*.12,.26,.025,.03,0,-i*1.257);cyl('steel','#c2c7c4',0,.95,0,.012,.012,1.8);cyl('steel','#c2c7c4',0,1.84,0,.008,.008,.3,0,Math.PI/2);box('glass','#cfd8c0',.13,1.66,0,.11,.24,.03);shadow(.35,.35)};
 const wheelchair=(r,lx,lz,ry)=>{at(r,lx,lz);F.r=ry;shadow(.7,.8);box('cloth','#2f3a44',0,.5,0,.44,.04,.42);box('cloth','#2f3a44',0,.78,-.22,.44,.46,.03,-.12);for(const s of[-1,1]){tor('plastic','#17191a',s*.29,.3,-.08,.28,.02,0,Math.PI/2);tor('steel','#a4aaa7',s*.32,.3,-.08,.24,.008,0,Math.PI/2);for(let i=0;i<4;i++)cyl('steel','#8a908d',s*.29,.3,-.08,.004,.004,.54,i*.785);tor('plastic','#17191a',s*.24,.1,.36,.09,.015,0,Math.PI/2);cyl('steel','#a4aaa7',s*.25,.66,.02,.012,.012,.44,Math.PI/2);cyl('steel','#a4aaa7',s*.25,.8,-.25,.012,.012,.6,-.12);cyl('steel','#a4aaa7',s*.25,.4,.2,.012,.012,.5,-.5);box('metal','#555',s*.12,.12,.46,.16,.02,.2,.3)}};
 const curtain=(r,x0,z0,len,rot,c='#8fa39a')=>{at(r,x0,z0,rot);cyl('steel','#9aa09d',0,2.35,0,.012,.012,len,0,Math.PI/2);const n=Math.round(len*.62/.07);for(let i=0;i<n;i++)box('cloth',c,-len/2+i*.07,1.38,Math.sin(i*1.9)*.035,.085,1.92,.012,0,Math.cos(i*1.9)*.8)};
 const trolley=(r,lx,lz,rot)=>{at(r,lx,lz,rot);shadow(.7,.45);for(const y of[.3,.82])box('steel','#aeb4b0',0,y,0,.7,.025,.44);for(const a of[-1,1])for(const b of[-1,1]){cyl('steel','#aeb4b0',a*.32,.46,b*.19,.011,.011,.84);wheel(a*.32,b*.19)}for(let i=0;i<4;i++)bottle(J(-.28,.28),.833,J(-.14,.14));box('steel','#d2d6d3',.1,.845,.02,.24,.02,.16);solid(.7,.45,.9)};
 const plant=(r,lx,lz)=>{at(r,lx,lz);shadow(.4,.4);lathe('wood','#7a5646',0,0,0,[[0,0],[.13,0],[.19,.36],[.17,.36],[.15,.3],[0,.3]]);for(let i=0;i<9;i++){const a=i*.7,l=J(.4,.8);cyl('wood','#574a35',Math.cos(a)*l*.2,.3+l/2,Math.sin(a)*l*.2,.004,.009,l,Math.sin(a)*.45,-Math.cos(a)*.45,5)}solid(.34,.34,.5)};
 const sink=(r,lx,lz,rot)=>{at(r,lx,lz,rot);box('plastic','#d9dbd1',0,.82,0,.52,.12,.42);box('plastic','#8d918a',0,.885,.02,.38,.01,.28);cyl('steel','#c5cac6',0,.95,-.14,.012,.012,.14);cyl('steel','#c5cac6',0,1.02,-.08,.01,.01,.13,Math.PI/2);cyl('plastic','#c9cbc1',0,.4,-.05,.06,.08,.78);solid(.52,.42,.9)};
 const teddy=(x,y,z,s=1,c='#8b6844')=>{ball('cloth',c,x,y+.11*s,z,.1*s,1.1);ball('cloth',c,x,y+.28*s,z+.01,.08*s);for(const a of[-1,1]){ball('cloth',c,x+a*.06*s,y+.35*s,z,.028*s);ball('cloth',c,x+a*.1*s,y+.15*s,z+.04*s,.034*s,1.6);ball('cloth',c,x+a*.06*s,y+.04*s,z+.11*s,.042*s);ball('plastic','#0c0c0c',x+a*.028*s,y+.3*s,z+.083*s,.009*s)}ball('cloth','#c9ab84',x,y+.265*s,z+.075*s,.032*s,.8)};
 const patient=(r,o={})=>{const n=r.doors.includes('N'),s=r.doors.includes('S');bed(r,1.25,1.55,0);bed(r,1.25,4.45,0);bed(r,r.w-1.25,o.e||4.45,2);let t=cabinet(r,.42,2.95,1);at(r,.42,2.95,1);bottle(-.1,t,.05);bottle(.12,t,-.06);cabinet(r,r.w-.42,2.95,3);iv(r,2.55,1.0);iv(r,r.w-2.5,5.0);curtain(r,3.0,1.35,2.2,1);if(rnd()<.8)wheelchair(r,r.w-1.5,1.2,J(-2.6,-1.6));chair(r,2.9,5.35,J(-.5,.5));L.spots.push({room:r.id,x:r.X+.55,z:r.Z+2.95,y:.86})};
 const R=ROOMS;for(const id of'ABDGKM')patient(R[id]);
 {const r=R.C;desk(r,2.4,2.6,1,{w:2.6});desk(r,2.4,.0+4.2,1,{w:.8});at(r,2.4,2.6,1);box('plastic','#d0ccb8',.3,.93,-.05,.42,.32,.36);box('plastic','#101614',.3,.94,.135,.33,.24,.01);box('plastic','#d0ccb8',.3,.785,.27,.42,.025,.15);chair(r,1.5,2.6,1.4);for(let i=0;i<4;i++)chair(r,8.45,2.0+i*.62,-1.57,'#6b4a3a');plant(r,8.4,.6);plant(r,.55,.6);plant(r,8.4,5.4);cabinet(r,.45,4.6,1,{w:1.2,h:1.3});wheelchair(r,6.4,4.6,.6);L.anchors.pages1=[r.X+2.35,.79,r.Z+3.3];
  // front doors
  at(r,4.5,.1);if(FLOOR.exit=='ladder'){for(const q of[-1,1])cyl('steel','#8a8f8c',q*.27,CEIL/2,.16,.024,.024,CEIL);for(let i=0;i<10;i++)cyl('steel','#9aa09c',0,.24+i*.28,.16,.016,.016,.54,0,Math.PI/2);box('metal','#2a2523',0,CEIL-.03,.55,1.3,.06,1.2);for(const q of[-1,1]){box('metal','#5a4a40',q*.68,CEIL-.06,.55,.08,.12,1.3);box('steel','#a55a2a',q*.5,1.5,.02,.5,.34,.02)}}
  else{const dc=FLOOR.exit=='roof'?'#3d4a66':'#7c3a30',fc=FLOOR.exit=='roof'?'#262c3d':'#4b2a25';for(const s of[-1,1]){box('metal',dc,s*.62,1.1,0,1.2,2.2,.07);box('plastic','#0c1216',s*.62,1.45,.036,.7,.9,.01);cyl('steel','#c5cac6',s*.12,1.05,.08,.018,.018,.5);box('steel','#a7ada9',s*.62,.2,.04,1.1,.3,.01)}box('metal',fc,0,2.26,0,2.6,.12,.12);for(const s of[-1,1])box('metal',fc,s*1.27,1.1,0,.1,2.2,.12);box('metal','#2b2f31',1.62,1.32,.02,.22,.34,.07);for(let i=0;i<9;i++)box('plastic','#c9cdc3',1.57+(i%3)*.05,1.36-(i/3|0)*.055,.06,.036,.04,.012);}
  L.keypad={x:r.X+6.12,z:r.Z+.35,y:1.32};L.exit={x:r.X+4.5,z:r.Z+.3}}
 {const r=R.E;desk(r,4.5,.75,0,{w:2.8,d:.8});at(r,4.5,.75);L.screens=[];for(let i=0;i<3;i++){const x=-.85+i*.72;box('plastic','#23282a',x,1.06,-.12,.6,.46,.08);box('plastic','#23282a',x,.8,-.12,.2,.06,.2);L.screens.push({x:r.X+4.5+x,y:1.06,z:r.Z+.75-.075,i})}box('plastic','#2c3234',0,.785,.18,.46,.025,.16);L.anchors.card=[r.X+5.5,.785,r.Z+.95];chair(r,4.6,1.75,3.0);locker(r,.36,1.6,1);locker(r,.36,2.42,1);locker(r,8.64,3.0,3);shelf(r,8.7,1.3,3);cabinet(r,.4,4.4,1,{w:1.1,h:1.35});table(r,2.4,4.9,0);chair(r,2.4,4.1,.2);at(r,2.4,4.9);lathe('plastic','#c9c4b2',.3,.8,0,[[0,0],[.04,0],[.045,.09],[.04,.09],[.036,.01],[0,.01]]);L.computer={x:r.X+4.35,z:r.Z+.8,y:1.05};L.spots.push({room:'E',x:r.X+2.4,z:r.Z+4.9,y:.8})}
 {const r=R.F;desk(r,4.5,3,0,{w:2.2});at(r,4.5,3);box('plastic','#d0ccb8',.4,.93,0,.42,.32,.36);cabinet(r,.42,1.4,1,{w:1.3,h:1.4});shelf(r,.4,4.4,1,{fill:'bottles'});locker(r,8.64,1.6,3,'#7c8f82');locker(r,8.64,2.42,3,'#7c8f82');trolley(r,7.7,4.9,0);chair(r,4.5,2.1,.1);L.spots.push({room:'F',x:r.X+4.1,z:r.Z+3,y:.79})}
 {const r=R.H;for(let i=0;i<2;i++){shelf(r,.4,1.4+i*3,1,{w:2,fill:'bottles'});shelf(r,8.6,1.4+i*3,3,{w:2,fill:'bottles'})}shelf(r,2.5,3,1,{w:2.4,fill:'bottles',d:.5});shelf(r,6.5,3,1,{w:2.4,fill:'bottles',d:.5});cabinet(r,4.5,3,0,{w:1.1,h:.95});locker(r,7.6,.36,0);L.spots.push({room:'H',x:r.X+4.5,z:r.Z+3,y:1})}
 {const r=R.I;for(let i=0;i<4;i++){sink(r,1.3+i*1.0,.3,0);at(r,1.3+i,.1);box('steel','#9fb0b6',0,1.55,0,.6,.8,.02)}for(let i=0;i<3;i++){at(r,7.2,.9+i*1.45);box('metal','#5f7a78',0,1.15,-.72,3.3,1.9,.03);solid(3.3,.06,2,0,-.72);box('metal','#5f7a78',-1.62,1.15,-.45,.03,1.9,.5);at(r,8.4,.9+i*1.45);lathe('plastic','#d9dbd1',0,0,0,[[0,0],[.13,0],[.11,.2],[.19,.38],[.2,.42],[.13,.42],[.1,.3],[0,.25]]);box('plastic','#d9dbd1',.3,.62,0,.18,.4,.42);solid(.7,.45,.8,.1)}at(r,7.2,5.25);box('metal','#5f7a78',0,1.15,-.72,3.3,1.9,.03);solid(3.3,.06,2,0,-.72);locker(r,.36,3.4,1);bed(r,1.7,5.45,0,{gurney:true});L.spots.push({room:'I',x:r.X+2.3,z:r.Z+.34,y:.92})}
 {const r=R.J;at(r,4.5,3.1);shadow(2,.8);box('steel','#8d9490',0,.36,0,.4,.7,.4);box('steel','#a4aaa7',0,.05,0,.9,.08,.6);box('cloth','#4d6b66',0,.82,0,2,.14,.62);box('cloth','#4d6b66',-.85,.93,0,.3,.1,.4);solid(2,.66,.9);cyl('steel','#a7ada9',0,2.62,0,.03,.03,.56);cyl('metal','#c9cec7',0,2.3,0,.1,.5,.16,0,0,24);for(let i=0;i<6;i++)cyl('plastic','#f2f0dd',Math.cos(i*1.047)*.27,2.215,Math.sin(i*1.047)*.27,.075,.075,.01);trolley(r,2.9,2.3,0);trolley(r,6.2,4.1,1);cabinet(r,.4,3,1,{w:1.8,h:1.6,c:'#a9b6b0'});shelf(r,8.65,1.6,3,{fill:'bottles'});bed(r,1.5,5.4,0,{gurney:true});locker(r,8.64,4.6,3);sink(r,7.4,5.72,2);L.spots.push({room:'J',x:r.X+2.9,z:r.Z+2.3,y:.86})}
 {const r=R.L;for(let i=0;i<3;i++)cabinet(r,.42,1.3+i*1.25,1,{w:1.2,h:.9,d:.6,c:'#a4aa9c'});for(let i=0;i<2;i++){at(r,8.55,1.2+i*1.0,3);shadow(.9,.75);box('metal','#c6cabf',0,.98,0,.88,1.94,.74);box('metal','#d0d4c9',0,.62,.38,.84,1.1,.03);box('metal','#d0d4c9',0,1.56,.38,.84,.7,.03);box('steel','#9aa09c',.34,1.3,.41,.03,.3,.03);solid(.9,.75,2)}table(r,4.5,3,0,{w:2.2,d:.9,steel:true});at(r,4.5,3);for(let i=0;i<4;i++){const rr=J(.09,.16);lathe('steel','#a9aeaa',-.8+i*.5,.8,J(-.15,.15),[[0,0],[rr,0],[rr*1.05,rr],[rr*.98,rr],[rr*.95,.01],[0,.01]])}locker(r,8.64,4.7,3,'#8d8a72');carton(-3.6,0,2.3,.5);carton(-3.0,0,2.45,.4);at(r,.42,2.55,1);for(let i=0;i<5;i++)bottle(J(-1.6,1.6),.925,J(-.15,.15));L.spots.push({room:'L',x:r.X+4.9,z:r.Z+3.2,y:.8})}
 {const r=R.N;shelf(r,.4,1.6,1,{w:2.2});shelf(r,.4,4.2,1,{w:2.2});shelf(r,8.6,2,3,{w:2.2});shelf(r,2.6,4.1,1,{w:2.2});shelf(r,6.5,3.7,1,{w:2.4});at(r,4.6,5.2);let h=0;for(let i=0;i<3;i++)h+=carton(0,h,0,.55);carton(.7,0,.1,.5);carton(-.65,0,.15,.42);solid(1.9,.6,1);locker(r,8.64,4.6,3);bed(r,7.3,5.45,0,{gurney:true});L.spots.push({room:'N',x:r.X+5.3,z:r.Z+5.3,y:.42})}
 {const r=R.O;at(r,.35,3,1);for(let i=0;i<4;i++)for(let j=0;j<3;j++){box('steel','#a7b0b2',-1.8+i*1.2,.42+j*.72,0,1.14,.67,.6);box('steel','#c3cbcc',-1.8+i*1.2,.42+j*.72,.31,1.04,.58,.03);box('steel','#6f7678',-1.8+i*1.2+.32,.42+j*.72,.35,.18,.05,.04)}solid(4.9,.65,2.2);table(r,4.5,3.4,0,{w:2,d:.75,h:.85,steel:true});at(r,4.5,3.4);box('cloth','#cfd4cf',0,.94,0,1.9,.14,.6);bed(r,7.3,4.9,0,{gurney:true});bed(r,7.3,1.3,0,{gurney:true});trolley(r,6.0,3.2,1);locker(r,8.64,3.1,3);L.spots.push({room:'O',x:r.X+6,z:r.Z+3.2,y:.86})}
 {const r=R.P;bed(r,1.1,1.4,0,{small:true});bed(r,1.1,3.0,0,{small:true});bed(r,1.1,4.6,0,{small:true});bed(r,7.9,4.6,2,{small:true});at(r,5.6,3.6);box('cloth','#8a4b45',0,.008,0,2.6,.012,2);const cs=['#b0483c','#3e6f94','#c29a3a','#4d8052'];for(let i=0;i<11;i++)box('wood',cs[i%4],J(-1.1,1.1),.075+(i>8?.13:0),J(-.8,.8),.13,.13,.13,0,J(0,2));teddy(.2,.015,-.3,1.5);teddy(-2.2,.72,-.55,1,'#9a8f80');table(r,7.8,1.6,0,{w:1.2,d:.7,h:.55});at(r,7.8,1.6);teddy(-.3,.57,0,.8,'#5f4a3a');box('wood','#7d2f3b',.25,.62,0,.2,.1,.15);chair(r,7.6,2.4,3,'#a3683d');locker(r,8.6,.5,3,'#8c6f8d');L.musicbox={x:r.X+7.8+.25,y:.65,z:r.Z+1.6};L.spots.push({room:'P',x:r.X+6.6,z:r.Z+3.9,y:.06})}
 {const r=R.Q;desk(r,2.3,5.5,2,{w:2.6,c:'#7b6243'});desk(r,.5,2.6,1,{w:2.4,c:'#7b6243'});at(r,2.3,5.5,2);for(let i=0;i<7;i++)box('steel',pick(['#9a9f9b','#6a4a34','#8a3a2c']),J(-1.1,1.1),.79,J(-.2,.2),J(.12,.3),.03,.04,0,J(0,3));at(r,2.3,5.88,2);box('wood','#8f7a58',0,1.6,.02,2.4,.9,.03);for(let i=0;i<8;i++)box('steel','#8c918d',-1+i*.29,1.6+J(-.12,.12),.05,.04,J(.2,.42),.02,0,0,J(-.3,.3));shelf(r,8.6,1.6,3,{w:2});shelf(r,8.6,4.2,3,{w:2});at(r,6.4,5.2);for(let i=0;i<3;i++){const x=-.7+i*.66;cyl('metal',['#5c6f3f','#7d3a2a','#3f5a70'][i],x,.44,0,.28,.28,.86,0,0,20);for(const y of[.15,.44,.73])tor('metal','#3a3a36',x,y,0,.283,.012,Math.PI/2)}solid(2.1,.6,.9);locker(r,.36,.55,1);L.spots.push({room:'Q',x:r.X+2.9,z:r.Z+5.4,y:.8})}
 {const r=R.R;at(r,4.5,4.1);shadow(3.4,1.6);box('metal','#4b5348',0,.12,0,3.4,.22,1.4);box('metal','#8a7a2d',-.5,.78,0,1.9,1.1,1.05);for(let i=0;i<6;i++)box('metal','#2d302c',-1.15+i*.26,.8,-.535,.13,.8,.02);cyl('metal','#6d2f25',1.0,.78,0,.46,.46,.9,0,Math.PI/2,26);cyl('steel','#8c918d',1.5,.78,0,.3,.36,.14,0,Math.PI/2,22);for(let i=0;i<8;i++)cyl('steel','#777c78',1.58,.78+Math.sin(i*.785)*.24,Math.cos(i*.785)*.24,.02,.02,.04,0,Math.PI/2,6);cyl('steel','#6b6f6c',-1.0,2.0,.2,.09,.09,1.5);tor('steel','#6b6f6c',-1.0,1.4,.2,.12,.02,Math.PI/2);solid(3.4,1.4,1.4);
  // control panel in front
  at(r,2.0,3.6,0);box('metal','#5d6a6c',0,.8,0,.75,1.6,.4);box('metal','#3e4749',0,1.15,-.21,.6,.62,.03);solid(.75,.4,1.6);for(let i=0;i<3;i++){box('plastic','#15191a',-.18+i*.18,1.2,-.23,.13,.26,.02)}box('plastic','#a52f22',0,.86,-.235,.12,.12,.04);L.panel={x:r.X+2,z:r.Z+3.3,y:1.1,sx:r.X+2,sz:r.Z+3.6-.25};L.spots.push({room:'R',x:r.X+.6,z:r.Z+1.3,y:1.75});
  at(r,8.3,2.4);cyl('metal','#7a4a34',0,1,0,.5,.5,1.8,0,0,26);solid(1,1,2);cyl('steel','#6b6f6c',0,2.4,0,.05,.05,1);cabinet(r,.42,1.3,1,{w:1.2,h:1.7,c:'#6d746f'});shelf(r,.4,4.6,1,{w:1.6});at(r,4.5,5.85);for(const y of[2.3,2.5])cyl('steel','#7b5a3c',0,y,0,.05,.05,8.8,0,Math.PI/2);locker(r,8.64,5.0,3)}
 // hallway furniture and pipes
 const hall={id:'.',X:0,Z:0};
 for(const[x,z,rt]of[[10.4,8.45,0],[35,6.55,0],[4.2,17.45,0],[33,15.55,0],[17.6,26.45,0],[40.8,24.55,0]])bed(hall,x,z,rt,{gurney:true});
 for(const[x,z,rt]of[[19.6,6.38,0],[.38,12.4,1],[44.62,20,3],[25,17.62,2],[22.88,13.4,1+0],[28.6,26.62,2]])locker(hall,x==22.88?21.38:x,z,rt,'#6a7a70');
 for(const[x,z,a]of[[2.6,8.2,2.4],[34.4,8.3,-2.6],[7.6,24.7,.3],[43.7,12.5,-1.2],[23.6,20.6,-1.9]])wheelchair(hall,x,z,a);
 for(const[x,z,r]of[[25.6,8.6,0],[13,15.4,0],[1.0,19.6,1],[33.4,26.5,0]])trolley(hall,x,z,r);
 // ---- crates to take cover behind: along the hallways, one side then the other, and in the rooms where there is space ----
 // A crate lower than 1.35 m can be vaulted. Crouch behind a tall one and nobody can hit you. L.cover is the list the computer players use.
 L.cover=[];
 const wcrate=(zone,X,Z,y,s,h,ang=0)=>{F={zone,x:X,z:Z,r:ang};const c=pick(['#9a7a52','#8b6c47','#a5855b']),c2=pick(['#6a5133','#77603f']),a=s/2,t=.03,bw=.09;box('wood',c,0,y+h/2,0,s-.02,h-.02,s-.02);
  for(const[fx,fz]of[[0,1],[0,-1],[1,0],[-1,0]]){const ry=fx?Math.PI/2:0,px=fx*(a-.004),pz=fz*(a-.004),hh=h-(fx?.012:0);   // boards on each side: two uprights, top, bottom and a diagonal
   for(const e of[-1,1])box('wood',c2,px+(fx?0:e*(a-bw/2)),y+hh/2,pz+(fz?0:e*(a-bw/2)),bw,hh,t,0,ry);
   for(const yy of[y+bw/2,y+hh-bw/2])box('wood',c2,px,yy,pz,s-.01,bw,t,0,ry);
   box('wood',c2,px,y+h/2,pz,Math.hypot(s-2*bw,h-2*bw),bw,t,0,ry,(fx+fz>0?1:-1)*Math.atan2(h-2*bw,s-2*bw))}
  for(const e of[-1,0,1])box('wood',c2,e*(a-bw/2),y+h-.003,0,bw,t,s-.02)};
 const mcrate=(zone,X,Z,y,w,h,d,ang=0)=>{F={zone,x:X,z:Z,r:ang};const c=pick(['#55633f','#4c5a39','#5d6a45']);box('metal',c,0,y+h/2,0,w,h,d);box('metal','#333c26',0,y+h*.74,0,w+.012,.022,d+.012);
  for(const f of[-1,1]){for(const e of[-1,1])box('steel','#9aa097',e*w*.3,y+h*.74,f*(d/2+.012),.07,.13,.02);box('plastic','#c9b25a',0,y+h*.36,f*(d/2+.003),w*.46,.05,.004);box('metal','#2b3222',f*(w/2+.012),y+h*.5,0,.022,.05,d*.42)}};
 // kind 0: tall crate. 1: low crate. 2: two crates, one on the other. 3: a tall and a low one side by side. 4: two long ammunition boxes, stacked.
 const cover=(zone,X,Z,kind,alongX,room)=>{const half=[[.55,.55],[.5,.5],[.55,.55],[1.06,.55],[.76,.34]][kind],hw=alongX?half[0]:half[1],hd=alongX?half[1]:half[0],m=room?.55:1.15;
  for(const b of L.boxes)if(X+hw+m>b.x0&&X-hw-m<b.x1&&Z+hd+m>b.z0&&Z-hd-m<b.z1&&zoneXZ((b.x0+b.x1)/2,(b.z0+b.z1)/2)==zone)return false;   // not too close to other things in the same room or hallway
  for(const w of L.walls)if(X+hw+.02>w.x0&&X-hw-.02<w.x1&&Z+hd+.02>w.z0&&Z-hd-.02<w.z1)return false;
  for(const d of L.doors)if(Math.abs(d.x-X)<hw+1.25&&Math.abs(d.z-Z)<hd+1.5)return false;
  const sol=(x,z,w,d,h,k)=>{L.boxes.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h,k});L.cover.push({x,z,hw:w/2,hd:d/2,h})},sh=(w,d)=>{F={zone,x:X,z:Z,r:0};shadow(w*1.15,d*1.15)},ang=alongX?0:Math.PI/2;sh(hw*2,hd*2);
  if(kind==0){wcrate(zone,X,Z,0,1.1,1.3);sol(X,Z,1.1,1.1,1.3,4)}
  else if(kind==1){wcrate(zone,X,Z,0,1,.9);sol(X,Z,1,1,.9,4)}
  else if(kind==2){wcrate(zone,X,Z,0,1.1,1.1);wcrate(zone,X+J(-.06,.06),Z+J(-.06,.06),1.1,.9,.9,J(-.3,.3));sol(X,Z,1.1,1.1,2,4)}
  else if(kind==3){const s=rnd()<.5?1:-1,ox=alongX?s:0,oz=alongX?0:s;wcrate(zone,X-ox*.51,Z-oz*.51,0,1.1,1.3);wcrate(zone,X+ox*.58,Z+oz*.58,0,.96,.9);sol(X-ox*.51,Z-oz*.51,1.1,1.1,1.3,4);sol(X+ox*.58,Z+oz*.58,.96,.96,.9,4)}
  else{mcrate(zone,X,Z,0,1.5,.62,.66,ang);mcrate(zone,X,Z,.62,1.5,.62,.66,ang+J(-.05,.05));sol(X,Z,hw*2,hd*2,1.24,5)}
  return true};
 {const kinds=[0,3,1,4,0,2,3,1,0,4,3,0,1,2];let n=0;const k=()=>kinds[n++%kinds.length];
  // walk along a hallway and put a crate against one wall, then the other, wherever there is room and no door
  const run=(alongX,mid,from,to,first)=>{let last=-9,side=first;for(let u=from;u<=to;u+=.6){if(u-last<4.4)continue;const kd=k(),off=1.42-[.55,.5,.55,.55,.34][kd]-.05;for(const sd of[side,-side])if(alongX?cover('.',u,mid+sd*off,kd,true):cover('.',mid+sd*off,u,kd,false)){last=u;side=-sd;break}}};
  run(true,7.5,4.4,19.6,-1);run(true,7.5,25.4,40.6,1);run(true,16.5,4.4,18.4,1);run(true,16.5,28,40.6,-1);run(true,25.5,4.4,19.6,-1);run(true,25.5,25.4,40.6,1);
  [1.5,22.5,43.5].forEach((x,i)=>{run(false,x,10.4,13.8,i%2?1:-1);run(false,x,19.4,22.8,i%2?-1:1)});
  for(const id in ROOMS){const r=ROOMS[id];let got=0;for(const[lx,lz]of[[4.5,3],[2.7,3.3],[6.3,2.7],[4.5,1.9],[4.5,4.2],[2.4,1.8],[6.6,4.2]]){if(got>=(id=='C'?2:1))break;const kd=[0,1,3,4,0,1][(n+got)%6],al=rnd()<.5;if(r.w>lx+1&&r.d>lz+1&&cover(id,r.X+lx,r.Z+lz,kd,al,true)){got++;n++}}}}
 for(const z of[2,5,8]){F={zone:'.',x:22.5,z:z*3+.42,r:0};cyl('steel','#6d5a48',0,2.72,0,.055,.055,44.6,0,Math.PI/2);cyl('steel','#59605c',0,2.76,.16,.03,.03,44.6,0,Math.PI/2);for(let i=0;i<15;i++)box('metal','#4a4f4c',-21+i*3,2.8,.06,.05,.18,.32)}
 for(const x of[0,7,14]){F={zone:'.',x:x*3+.42,z:16.5,r:0};cyl('steel','#6d5a48',0,2.62,0,.05,.05,20.6,Math.PI/2)}
 // loose papers, fallen ceiling tiles, stains, claw marks
 for(let i=0;i<120;i++){const x=J(.5,44.5),z=J(.5,32.5),zo=zoneXZ(x,z);F={zone:zo,x,z,r:J(0,6)};if(rnd()<.75)box('cloth','#d8d3bf',0,.012+rnd()*.004,0,.2,.002,.28);else{box('wood','#8f8a7a',0,.02,0,J(.2,.6),.025,J(.2,.5),J(-.06,.06));for(let k=0;k<4;k++)box('wood','#8f8a7a',J(-.5,.5),.012,J(-.5,.5),J(.03,.1),.02,J(.03,.1),0,J(0,3))}}
 for(let i=0;i<90;i++){floorDecal(rnd()*4|0,J(.8,44.2),J(.8,32.2),J(.4,1.1),J(0,6))}
 {const edge=(zone,cx,cy,dx,dy,i,y,s,o=0)=>{const x=cx*C+1.5+dx*(1.5-T2)+(dy?o:0),z=cy*C+1.5+dy*(1.5-T2)+(dx?o:0);wallDecal(i,x,y,z,s,-dx,-dy)};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(const[dx,dy,b]of[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]])if(masks[y*W+x]&b){const nb=zoneAt(x+dx,y+dy);if(nb!=' '&&dy&&isDoor(x,y,x+dx,y+dy))continue;const z=zoneAt(x,y);if(rnd()<.35)edge(z,x,y,dx,dy,rnd()*4|0,J(.5,2.4),J(.35,.8),J(-.6,.6));if(rnd()<.13)edge(z,x,y,dx,dy,4+(rnd()*2|0),J(1.1,1.7),J(.3,.5),J(-.7,.7));if(rnd()<.08)edge(z,x,y,dx,dy,6+(rnd()*2|0),J(1.2,1.6),.17,J(-.8,.8));if(rnd()<.16)edge(z,x,y,dx,dy,14,J(1.6,2.3),J(.5,.9),J(-.5,.5))}
  edge('.',3,2,0,-1,8,1.65,.62);edge('.',8,2,0,1,10,1.7,.6);edge('.',0,4,-1,0,12,1.7,.6);edge('.',14,6,1,0,9,1.65,.6);edge('.',6,5,0,1,8,1.7,.6);edge('.',9,8,0,-1,13,1.7,.7);edge('.',2,8,0,-1,10,1.7,.6);edge('A',2,0,1,0,9,1.7,.55,.6);edge('P',8,10,1,0,15,1.3,.7);edge('P',6,10,-1,0,15,1.9,.6);edge('P',8,9,1,0,15,1.7,.55)}

 // the patient's wheelchair, facing the wall, with a drip stand next to it. The game puts the patient in it.
 if(FLOOR.patient){const[x,z,a]=FLOOR.patient;wheelchair(hall,x,z,a);solid(.72,1,1.3,0,.08);L.patient={x,z,ry:a};iv(hall,x+Math.cos(a)*.62,z-Math.sin(a)*.62)}

 // ---- turn everything into meshes ----
 function toGeo(a){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));if(a.u)g.setAttribute('uv',new THREE.Float32BufferAttribute(a.u,2));if(a.c)g.setAttribute('color',new THREE.Float32BufferAttribute(a.c,3));return g}
 L.toGeo=toGeo;
 for(const k in acc){const[z,mt]=k.split('|');let a=acc[k];if(z=='.'){ // cut the hallways in blocks so off-screen parts are skipped
   const parts={};for(let i=0;i<a.p.length/3;i+=3){const cx=(a.p[i*3]+a.p[i*3+3]+a.p[i*3+6])/3,cz=(a.p[i*3+2]+a.p[i*3+5]+a.p[i*3+8])/3,id=(cx/11.3|0)+'_'+(cz/11|0),q=parts[id]||(parts[id]={p:[],n:[],u:[],c:[]});for(let j=0;j<3;j++){const t=i+j;q.p.push(a.p[t*3],a.p[t*3+1],a.p[t*3+2]);q.n.push(a.n[t*3],a.n[t*3+1],a.n[t*3+2]);q.c.push(a.c[t*3],a.c[t*3+1],a.c[t*3+2]);q.u.push(a.u[t*2],a.u[t*2+1])}}
   for(const id in parts)add(z,mt,parts[id])}else add(z,mt,a)}
 function add(z,mt,a){const m=new THREE.Mesh(toGeo(a),M[mt]);m.castShadow=mt!='glass'&&mt!='ceil'&&mt!='floor';m.receiveShadow=mt!='glass';const g=L.chunks[z]||(L.chunks[z]=new THREE.Group(),L.group.add(L.chunks[z]),L.chunks[z]);g.add(m)}
 for(const id in ROOMS)if(!L.chunks[id]){L.chunks[id]=new THREE.Group();L.group.add(L.chunks[id])}
 const flatMesh=(f,mat,o=1)=>{const m=new THREE.Mesh(toGeo(f),mat);m.renderOrder=o;m.receiveShadow=true;L.group.add(m);return m};
 const bs=document.createElement('canvas');bs.width=bs.height=64;{const g=bs.getContext('2d'),im=g.createImageData(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const dx=Math.max(0,Math.abs(x-31.5)/32-.42)/.58,dy=Math.max(0,Math.abs(y-31.5)/32-.42)/.58,d=Math.max(0,1-Math.hypot(dx,dy));im.data[(y*64+x)*4+3]=235*d*d*(3-2*d)}g.putImageData(im,0,0)}
 flatMesh(flat.sh,new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(bs),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 flatMesh(flat.de,lit(new THREE.MeshStandardMaterial({map:decalTexture(),transparent:true,depthWrite:false,roughness:.35,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),{grime:0}),2);
 const st=signTexture(Object.values(R).map(r=>r.name));flatMesh(flat.si,lit(new THREE.MeshStandardMaterial({map:st,emissiveMap:st,emissive:'#ffffff',emissiveIntensity:.035,roughness:.5}),{grime:0}));
 // glowing tubes + haze, both read lamp power from the same table as the lighting
 const add2={uniforms:{...U},vertexShader:`attribute float f;attribute float k;uniform highp sampler2D uFix;varying vec3 vE;varying float vT;varying float vA;varying float vD;void main(){vE=texelFetch(uFix,ivec2(int(f+.5),1),0).rgb;vT=floor(k)-1.;vA=fract(k)*4.-1.;vec4 p=modelViewMatrix*vec4(position,1.);vD=-p.z;gl_Position=projectionMatrix*p;}`};
 const tubeG=new THREE.BufferGeometry();const T0={p:[],f:[]},H0={p:[],f:[],k:[]};lamps.k.forEach((k,i)=>{const t=k==0?T0:H0;t.p.push(lamps.p[i*3],lamps.p[i*3+1],lamps.p[i*3+2]);t.f.push(lamps.f[i]);if(k)H0.k.push(k)});
 const mkA=(o,mat)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('f',new THREE.Float32BufferAttribute(o.f,1));g.setAttribute('k',new THREE.Float32BufferAttribute(o.k||new Array(o.f.length).fill(0),1));const m=new THREE.Mesh(g,mat);L.group.add(m);return m};
 mkA(T0,new THREE.ShaderMaterial({...add2,fragmentShader:`varying vec3 vE;varying float vD;void main(){gl_FragColor=vec4((vec3(.03)+vE*.32)*exp(-vD*vD*.0016),1.);}`}));
 const hz=mkA(H0,new THREE.ShaderMaterial({...add2,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fragmentShader:`varying vec3 vE;varying float vT;varying float vA;varying float vD;void main(){float e=1.-vA*vA;gl_FragColor=vec4(vE*.003*pow(clamp(1.-vT,0.,1.),1.7)*max(e,0.)*smoothstep(.5,2.2,vD)*exp(-vD*vD*.002),1.);}`}));hz.renderOrder=5;
 // window panes and moonlight on the floor
 L.pane=new THREE.MeshBasicMaterial({map:windowTexture(),fog:true});L.moonMat=new THREE.MeshBasicMaterial({map:moonTexture(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.1,fog:true});
 for(const w of L.windows){const p=new THREE.Mesh(new THREE.PlaneGeometry(1.04,1.24),L.pane);p.position.set(w.x,1.75,w.z+w.nz*.012);if(w.nz<0)p.rotation.y=Math.PI;L.group.add(p);const m=new THREE.Mesh(new THREE.PlaneGeometry(1.7,2.3),L.moonMat);m.rotation.x=-Math.PI/2;m.position.set(w.x+.3,.02,w.z+w.nz*1.8);m.renderOrder=3;L.group.add(m)}
 L.glow=keepGlow||(keepGlow=glowTexture());
 // throw this floor away before the next one is built
 L.dispose=()=>{scene.remove(L.group);const tx=new Set();L.group.traverse(o=>{if(o.geometry)o.geometry.dispose();const m=o.material;if(m){for(const k of['map','emissiveMap'])if(m[k]&&m[k]!==keepGlow&&!Object.values(T).some(t=>Object.values(t).includes(m[k])))tx.add(m[k]);m.dispose()}});for(const t of tx)t.dispose()};
 L.setLamp=(f,v)=>{const i=(NF+f.id)*4,d=fixTex.image.data;d[i]=f.color.r*v*f.I;d[i+1]=f.color.g*v*f.I;d[i+2]=f.color.b*v*f.I};L.flushLamps=()=>{fixTex.needsUpdate=true};
 for(const d of L.doors)L.setDoor(d,0);
 return L}
