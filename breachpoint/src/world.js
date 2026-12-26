// Draws OLD DISTRICT from the numbers in shared/map.js: streets, the plaza, every house front (windows set into the
// wall, shutters, balconies, shop fronts, cornices, tiled roofs), the sky, the low evening sun and the haze.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {FLOOR0,FLOOR} from './shared/map.js';
import {buildProps} from './props.js';

export const U={uNoise:{value:null},uTime:{value:0}};
export const SUN=new THREE.Vector3(-.58,.57,.42).normalize();          // where the sun is (it is low, in the west-south-west)
export const FOG=new THREE.Color(.74,.58,.44);
const lin=(hex,k=1)=>{const c=new THREE.Color(hex);return[c.r*k,c.g*k,c.b*k]},mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
// metres of surface covered by one copy of each picture
const TILE={plaster:4,stone:2.4,cobble:2.3,pavers:3.2,roof:2,wood:1.6,metal:1.2,iron:1.2,paint:1.2,cloth:1.2,louver:.5,rubber:1};

// Adds to a standard material: dirt and rain streaks that follow the place in the world, puddles on the ground, cloth that moves in the wind.
export function enhance(m,{grime=0,wet=0,wave=0}={}){m.onBeforeCompile=s=>{s.uniforms.uNoise=U.uNoise;s.uniforms.uTime=U.uTime;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform float uTime;')
  .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(wave?`transformed+=normal*sin(uTime*2.1+position.x*1.7+position.z*1.3+position.y)*${wave.toFixed(3)}*uv.y;transformed.y+=cos(uTime*1.3+position.x*.9)*${(wave*.4).toFixed(3)}*uv.y;`:''))
  .replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform sampler2D uNoise;float bpWet=0.;')
  .replace('#include <color_fragment>',`#include <color_fragment>
 {${grime?`vec4 g1=texture2D(uNoise,vWP.xz*.05+vWP.y*.08),g2=texture2D(uNoise,vec2((vWP.x+vWP.z)*.085,vWP.y*.02));float gr=smoothstep(.4,.7,g1.r*.6+g2.g*.4),st=smoothstep(.45,.75,g2.r);diffuseColor.rgb*=mix(1.,mix(1.04,.8,gr)*(1.-st*.06),${grime.toFixed(2)});`:''}
 #ifdef USE_MAP
 {vec4 dt=texture2D(uNoise,vMapUv*6.3);diffuseColor.rgb*=.89+.22*(dt.b*.55+dt.a*.45);}   // fine grain that stays sharp when you stand right next to a wall
 #endif
 ${wet?`bpWet=smoothstep(.54,.66,texture2D(uNoise,vWP.xz*.031).r*.62+texture2D(uNoise,vWP.xz*.097).g*.38)*${wet.toFixed(2)};diffuseColor.rgb*=mix(1.,.5,bpWet);`:''}}`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,bpWet);')
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,bpWet));')};
 m.customProgramCacheKey=()=>'bp'+grime+wet+wave;return m}

/* ---------- collecting triangles: everything that never moves is merged into a few big meshes ---------- */
export class Builder{constructor(){this.acc={};this.chunk='0';this.v=new THREE.Vector3();this.nm=new THREE.Matrix3();this.m4=new THREE.Matrix4();this.e=new THREE.Euler();this.qt=new THREE.Quaternion()}
 a(mat){const k=mat+'|'+this.chunk;return this.acc[k]||(this.acc[k]={p:[],n:[],u:[],c:[],mat})}
 // a flat four-cornered piece. Corners go anticlockwise seen from outside. col: one colour, or four. uv: four pairs, or nothing (then the picture follows the world).
 q(mat,p0,p1,p2,p3,col,uv){const a=this.a(mat),ax=p1[0]-p0[0],ay=p1[1]-p0[1],az=p1[2]-p0[2],bx=p3[0]-p0[0],by=p3[1]-p0[1],bz=p3[2]-p0[2];let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  const P=[p0,p1,p2,p3],s=1/(TILE[mat]||1),ux=Math.abs(nx),uy=Math.abs(ny),uz=Math.abs(nz),four=col&&col[0].length;
  for(const i of[0,1,2,0,2,3]){const p=P[i];a.p.push(p[0],p[1],p[2]);a.n.push(nx,ny,nz);if(uv)a.u.push(uv[i][0],uv[i][1]);else if(ux>uy&&ux>uz)a.u.push(p[2]*s,p[1]*s);else if(uy>uz)a.u.push(p[0]*s,p[2]*s);else a.u.push(p[0]*s,p[1]*s);const c=four?col[i]:col||[1,1,1];a.c.push(c[0],c[1],c[2])}}
 tri(mat,p0,p1,p2,col){this.q(mat,p0,p1,p2,p2,col)}
 // any three.js shape, placed with a matrix. keepUV: use the shape's own picture coordinates.
 geo(mat,g,mtx,col=[1,1,1],keepUV){const a=this.a(mat),s=1/(TILE[mat]||1);if(g.index)g=g.toNonIndexed();const gp=g.attributes.position,gn=g.attributes.normal,gu=g.attributes.uv,v=this.v;this.nm.getNormalMatrix(mtx);
  for(let i=0;i<gp.count;i++){v.fromBufferAttribute(gn,i).applyMatrix3(this.nm).normalize();const nx=v.x,ny=v.y,nz=v.z;a.n.push(nx,ny,nz);v.fromBufferAttribute(gp,i).applyMatrix4(mtx);a.p.push(v.x,v.y,v.z);
   if(keepUV)a.u.push(gu.getX(i),gu.getY(i));else{const ux=Math.abs(nx),uy=Math.abs(ny),uz=Math.abs(nz);if(ux>uy&&ux>uz)a.u.push(v.z*s,v.y*s);else if(uy>uz)a.u.push(v.x*s,v.z*s);else a.u.push(v.x*s,v.y*s)}a.c.push(col[0],col[1],col[2])}}
 mat(x,y,z,ry=0,rx=0,rz=0,sx=1,sy=1,sz=1){return this.m4.compose(new THREE.Vector3(x,y,z),this.qt.setFromEuler(this.e.set(rx,ry,rz,'YXZ')),new THREE.Vector3(sx,sy,sz))}
 // a box standing on y (y is its bottom), turned by ry. round: soften the edges.
 box(mat,x,y,z,w,h,d,col,ry=0,round=0,rx=0,rz=0){this.geo(mat,round?new RoundedBoxGeometry(w,h,d,2,Math.min(round,Math.min(w,h,d)*.3)):new THREE.BoxGeometry(w,h,d),this.mat(x,y+h/2,z,ry,rx,rz),col)}
 cyl(mat,x,y,z,r1,r2,h,col,n=12,ry=0,rx=0,rz=0,open=false){this.geo(mat,new THREE.CylinderGeometry(r1,r2,h,n,1,open),this.mat(x,y+h/2,z,ry,rx,rz),col)}
 // a shape made by spinning an outline (list of [radius, height]) round the y axis
 lathe(mat,x,y,z,pts,col,n=24,sx=1,sz=1,ry=0){this.geo(mat,new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),n),this.mat(x,y,z,ry,0,0,sx,1,sz),col)}
 // turn everything collected into meshes
 finish(scene,M){const out=[];for(const k in this.acc){const a=this.acc[k];if(!a.p.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(a.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(a.c,3));
   const m=new THREE.Mesh(g,M[a.mat]);const d=M[a.mat].userData;m.castShadow=!d.noCast;m.receiveShadow=!d.noRecv;if(d.order)m.renderOrder=d.order;m.matrixAutoUpdate=false;scene.add(m);out.push(m)}this.acc={};return out}}

/* ---------- materials ---------- */
export function makeMaterials(T){const S=(t,o={},e)=>{const m=new THREE.MeshStandardMaterial({map:t?.map,normalMap:t?.normalMap,roughnessMap:t?.roughnessMap,vertexColors:true,metalness:0,roughness:1,...o});return e?enhance(m,e):m};
 const M={plaster:S(T.plaster,{normalScale:new THREE.Vector2(.8,.8)},{grime:.3}),stone:S(T.stone,{},{grime:.3}),cobble:S(T.cobble,{normalScale:new THREE.Vector2(1.1,1.1),envMapIntensity:.55},{grime:.22,wet:.42}),pavers:S(T.pavers,{envMapIntensity:.6},{grime:.2,wet:.35}),
  roof:S(T.roof,{normalScale:new THREE.Vector2(1.6,1.6)}),wood:S(T.wood,{},{grime:.2}),paint:S(T.metal,{metalness:.35,roughness:.9,envMapIntensity:.8}),metal:S(T.metal,{metalness:.6}),
  iron:S(T.metal,{metalness:.55,roughness:.85,color:new THREE.Color(.5,.5,.5)}),cloth:S(T.cloth,{side:THREE.DoubleSide},{grime:.12}),flag:S(T.cloth,{side:THREE.DoubleSide},{wave:.07}),louver:S(T.louver,{normalScale:new THREE.Vector2(1.5,1.5)},{grime:.12}),
  rubber:S(null,{roughness:.9,color:new THREE.Color(.5,.5,.5)}),
  glass:S({map:T.glass,roughnessMap:T.glassR},{envMapIntensity:1.5}),carGlass:S(null,{side:THREE.DoubleSide,roughness:.13,color:new THREE.Color(.04,.05,.06),envMapIntensity:1.4}),
  water:S(null,{roughness:.11,metalness:.2,color:new THREE.Color(.05,.07,.07),envMapIntensity:1.6}),
  leaf:S({map:T.leaf},{alphaTest:.45,alphaToCoverage:true,side:THREE.DoubleSide,roughness:.85}),
  sign:S({map:T.signs},{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,roughness:.9}),
  ao:new THREE.MeshBasicMaterial({map:T.edge,color:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexColors:false}),
  blob:new THREE.MeshBasicMaterial({map:T.blob,color:0,transparent:true,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),
  line:new THREE.MeshBasicMaterial({color:new THREE.Color(.9,.5,.2),transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexColors:true})};
 for(const k of['glass','sign','ao','blob','line','water','carGlass'])M[k].userData.noCast=1;for(const k of['ao','blob','line'])M[k].userData={noCast:1,noRecv:1,order:2};M.sign.userData.order=3;return M}

/* ---------- house fronts ---------- */
const PLASTER=['#d8b078','#cf9a6a','#e3cfa3','#d9bf82','#c98f72','#b9b79a','#d6a98c','#e6d9bd','#c8a070','#b7a58c','#d48e5e','#cdbb9b'];
const SHUT=['#2e4a3b','#2c5361','#59392a','#46607a','#6a2b27','#6c695f','#3c4a2c','#7a5a34'];
const AWN=['#8c2f2a','#2f5b47','#c9b27a','#31506a','#b4592e'];
let rs=1;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296},pick=a=>a[rnd()*a.length|0];
let signN=0;

function houseStyle(h){rs=h.seed;return{tint:lin(pick(PLASTER),.92),trim:lin(pick(['#e4dccb','#d8cdb6','#cfc6b4']),.95),shut:lin(pick(SHUT)),frame:lin(rnd()<.65?'#e8e2d2':'#3a2e24'),door:lin(pick(['#4a3222','#2e4636','#5c2c26','#33465a','#6b5a40'])),
 bay:2.5+rnd()*.6,shutters:rnd()<.8,trimmed:rnd()<.55,quoin:rnd()<.3,balc:rnd()<.6?1+(rnd()<.25?1:0):0,balcAll:rnd()<.3,gf:rnd()<.5?'shop':rnd()<.6?'door':'plain',awn:rnd()<.55?lin(pick(AWN)):null,arch:rnd()<.3}}

// One side of one house. F: where the wall starts (ox, oz), which way it runs (dx, dz) and which way it faces (nx, nz). w: width. H: height.
function facade(B,F,w,H,floors,st,main){const P=(u,v,d=0)=>[F.ox+F.dx*u+F.nx*d,v,F.oz+F.dz*u+F.nz*d];
 const fq=(mat,u0,v0,u1,v1,d,col,uv)=>B.q(mat,P(u0,v0,d),P(u1,v0,d),P(u1,v1,d),P(u0,v1,d),col,uv);
 // a block sticking out of the wall from depth d0 to d1
 const fb=(mat,u0,v0,u1,v1,d0,d1,col)=>{fq(mat,u0,v0,u1,v1,d1,col);B.q(mat,P(u0,v1,d1),P(u1,v1,d1),P(u1,v1,d0),P(u0,v1,d0),col);B.q(mat,P(u0,v0,d0),P(u1,v0,d0),P(u1,v0,d1),P(u0,v0,d1),mul(col,.7));B.q(mat,P(u0,v0,d0),P(u0,v0,d1),P(u0,v1,d1),P(u0,v1,d0),col);B.q(mat,P(u1,v0,d1),P(u1,v0,d0),P(u1,v1,d0),P(u1,v1,d1),col)};
 const glassUV=i=>{const u=(i%2)*.5,v=1-(i>>1)*.5;return[[u+.01,v-.49],[u+.49,v-.49],[u+.49,v-.01],[u+.01,v-.01]]};
 const signUV=i=>{const x=(i%2)*.5,y=1-(i>>1)*100/1024;return[[x,y-100/1024],[x+.5,y-100/1024],[x+.5,y],[x,y]]},sqUV=i=>{const x=(i%4)*.25,y=.5-(i>>2)*.25;return[[x,y-.25],[x+.25,y-.25],[x+.25,y],[x,y]]};
 const holes=[],nb=Math.max(1,Math.floor((w-.9)/st.bay)),m0=(w-nb*st.bay)/2,bc=i=>m0+(i+.5)*st.bay,dark=mul(st.tint,.62);
 // ground floor
 const gf=main?st.gf:'plain',doorBay=rnd()*nb|0;
 for(let i=0;i<nb;i++){const c=bc(i);if(gf=='shop'){if(i==doorBay&&nb>1)holes.push({u0:c-.6,u1:c+.6,v0:0,v1:2.65,k:'door'});else holes.push({u0:c-Math.min(1.15,st.bay/2-.22),u1:c+Math.min(1.15,st.bay/2-.22),v0:.62,v1:2.7,k:'shop'})}
  else if(gf=='door'&&i==doorBay)holes.push({u0:c-.68,u1:c+.68,v0:0,v1:2.75,k:'door'});else if(rnd()<.8)holes.push({u0:c-.5,u1:c+.5,v0:1.15,v1:2.7,k:'gwin'})}
 // floors above
 for(let f=1;f<floors;f++){const y=FLOOR0+(f-1)*FLOOR,top=f==floors-1&&floors>2;for(let i=0;i<nb;i++){const c=bc(i),bal=main&&st.balc==f&&(st.balcAll||i==(nb>>1));
   if(bal)holes.push({u0:c-.6,u1:c+.6,v0:y+.1,v1:y+2.5,k:'bal'});else holes.push({u0:c-.54,u1:c+.54,v0:y+(top?1.1:.95),v1:y+(top?2.35:2.65),k:'win'})}}
 // the wall itself, with the openings left out. Darker near the ground and under the cornice.
 const us=[...new Set([0,w,...holes.flatMap(h=>[h.u0,h.u1])])].sort((a,b)=>a-b),vs=[...new Set([0,1.5,H,...holes.flatMap(h=>[h.v0,h.v1])])].sort((a,b)=>a-b);
 const sh=v=>mul(st.tint,(.74+.26*Math.min(1,v/1.5))*(1-.16*Math.max(0,(v-(H-1.3))/1.3)));
 for(let i=0;i<us.length-1;i++)for(let j=0;j<vs.length-1;j++){const uc=(us[i]+us[i+1])/2,vc=(vs[j]+vs[j+1])/2;if(holes.some(h=>uc>h.u0&&uc<h.u1&&vc>h.v0&&vc<h.v1))continue;const a=sh(vs[j]),b=sh(vs[j+1]);fq('plaster',us[i],vs[j],us[i+1],vs[j+1],0,[a,a,b,b])}
 // stone base between the doors, band above the ground floor, cornice at the top
 {let u=0;const cuts=holes.filter(h=>h.v0<.9).sort((a,b)=>a.u0-b.u0);for(const h of cuts){if(h.u0-u>.05)fb('stone',u,0,h.u0,.95,0,.06,mul(st.trim,.8));u=h.u1}if(w-u>.05)fb('stone',u,0,w,.95,0,.06,mul(st.trim,.8));
  for(const h of cuts)if(h.k!='door')fb('stone',h.u0,0,h.u1,h.v0,0,.06,mul(st.trim,.8))}
 fb('stone',0,FLOOR0-.2,w,FLOOR0,0,.1,st.trim);fb('stone',0,H-.42,w,H,0,.36,st.trim);fb('stone',0,H-.68,w,H-.42,0,.16,mul(st.trim,.9));
 if(st.quoin&&main)for(let v=1;v<H-1;v+=.42){const l=(Math.round(v/.42)&1)?.52:.34;fb('stone',0,v,l,v+.36,0,.045,st.trim);fb('stone',w-l,v,w,v+.36,0,.045,st.trim)}
 // each opening
 for(const h of holes){const{u0,u1,v0,v1,k}=h,R=k=='door'?.26:.2,ww=u1-u0;
  B.q('plaster',P(u0,v0,0),P(u0,v0,-R),P(u0,v1,-R),P(u0,v1,0),dark);B.q('plaster',P(u1,v0,-R),P(u1,v0,0),P(u1,v1,0),P(u1,v1,-R),dark);B.q('plaster',P(u0,v1,-R),P(u1,v1,-R),P(u1,v1,0),P(u0,v1,0),mul(dark,.8));if(v0>0)B.q('stone',P(u0,v0,0),P(u1,v0,0),P(u1,v0,-R),P(u0,v0,-R),st.trim);
  if(k=='door'){fq('wood',u0,v0,u1,v1-.5,-R,st.door);fq('glass',u0,v1-.5,u1,v1,-R,[1,1,1],glassUV(rnd()<.5?0:3));const f=mul(st.door,.6),d=-R+.025;for(const[a,b,c,e]of[[u0,v0,u0+.09,v1],[u1-.09,v0,u1,v1],[u0,v1-.56,u1,v1-.47],[u0,v1-.07,u1,v1],[(u0+u1)/2-.03,v0,(u0+u1)/2+.03,v1-.5],[u0+.09,v0+1.05,u1-.09,v0+1.13],[u0+.09,v0,u1-.09,v0+.16]])fq('wood',a,b,c,e,d,f);
   fb('metal',(u0+u1)/2+.07,v0+1.02,(u0+u1)/2+.1,v0+1.16,-R,-R+.07,[.5,.42,.25]);fb('stone',u0-.14,v0,u0,v1+.14,0,.07,st.trim);fb('stone',u1,v0,u1+.14,v1+.14,0,.07,st.trim);fb('stone',u0-.2,v1,u1+.2,v1+.22,0,.1,st.trim);continue}
  const r=rnd(),shop=k=='shop',gv=shop?(r<.35?3:r<.6?2:0):(r<.42?0:r<.68?1:r<.84?2:3);fq('glass',u0,v0,u1,v1,-R,[1,1,1],glassUV(gv));
  // frame: two sides, top, bottom, bar down the middle, bar across
  {const f=shop?mul(st.door,.75):st.frame,d=-R+.03,t=shop?.09:.06,mid=(u0+u1)/2;fq('wood',u0,v0,u0+t,v1,d,f);fq('wood',u1-t,v0,u1,v1,d,f);fq('wood',u0,v1-t,u1,v1,d,f);fq('wood',u0,v0,u1,v0+t,d,f);if(gv!=3){fq('wood',mid-.025,v0,mid+.025,v1,d,f);fq('wood',u0,v0+(v1-v0)*.68,u1,v0+(v1-v0)*.68+.045,d,f)}}
  if(shop)continue;
  if(k=='bal'){const a=u0-.38,b=u1+.38,D=.86,ir=[.1,.1,.11];fb('stone',a,v0-.26,b,v0-.1,0,D,st.trim);for(const x of[a+.12,b-.3])fb('stone',x,v0-.62,x+.18,v0-.26,0,.5,mul(st.trim,.9));
   fb('iron',a,v0+.9,b,v0+.95,D-.07,D-.02,ir);fb('iron',a,v0-.06,b,v0-.02,D-.07,D-.02,ir);for(let u=a+.02;u<b-.02;u+=.135)fb('iron',u,v0-.04,u+.022,v0+.9,D-.055,D-.033,ir);
   for(const x of[a,b-.05]){fb('iron',x,v0+.9,x+.05,v0+.95,0,D-.02,ir);for(let d=.1;d<D-.1;d+=.135)fb('iron',x+.014,v0-.04,x+.036,v0+.9,d,d+.022,ir)}}
  else{fb('stone',u0-.1,v0-.09,u1+.1,v0,-.02,.11,st.trim);if(k=='gwin'){for(let u=u0+.12;u<u1-.05;u+=.16)fb('iron',u,v0,u+.02,v1,-.07,-.05,[.09,.09,.1]);fb('iron',u0,(v0+v1)/2,u1,(v0+v1)/2+.03,-.075,-.045,[.09,.09,.1])}}
  if(st.trimmed){fb('stone',u0-.15,v0,u0,v1,0,.045,st.trim);fb('stone',u1,v0,u1+.15,v1,0,.045,st.trim);fb('stone',u0-.2,v1,u1+.2,v1+.2,0,.08,st.trim);if(st.arch&&k=='win')fb('stone',u0-.26,v1+.2,u1+.26,v1+.26,0,.13,st.trim)}
  if(st.shutters&&k!='gwin'){const sw=ww/2,o=st.trimmed?.16:.01,s=rnd(),c=st.shut;
   const leaf=(side)=>{const t=rnd();if(s<.14){side<0?fb('louver',u0,v0,u0+sw,v1,-.06,-.02,c):fb('louver',u1-sw,v0,u1,v1,-.06,-.02,c)}       // closed
    else if(t<.62){side<0?fb('louver',u0-o-sw,v0,u0-o,v1,0,.045,c):fb('louver',u1+o,v0,u1+o+sw,v1,0,.045,c)}                                    // open, flat on the wall
    else if(t<.92){const an=.35+rnd()*.9,hx=side<0?u0:u1,ex=hx+side*sw*Math.cos(an),ed=sw*Math.sin(an);B.q('louver',P(hx,v0,0),P(ex,v0,ed),P(ex,v1,ed),P(hx,v1,0),c);B.q('louver',P(ex,v0,ed),P(hx,v0,0),P(hx,v1,0),P(ex,v1,ed),mul(c,.8))}};  // half open
   leaf(-1);leaf(1)}
  if(k=='win'&&rnd()<.12){fb('wood',u0-.05,v0-.3,u1+.05,v0-.09,.02,.26,lin('#5b4532'));for(let i=0;i<4;i++){const u=u0+.1+rnd()*(ww-.2),s=.22+rnd()*.14;B.q('leaf',P(u-s,v0-.1,.14),P(u+s,v0-.1,.14),P(u+s,v0-.1+s*2,.2),P(u-s,v0-.1+s*2,.2),[.5,.42,.3],[[0,0],[1,0],[1,1],[0,1]])}}}
 // shop sign and awning
 if(gf=='shop'&&w>4.5){const a=Math.max(.3,m0-.1),b=w-a,len=b-a;fb('wood',a,2.92,b,3.44,0,.07,mul(st.door,.8));const sl=Math.min(len-.3,4.4),c=(a+b)/2;fq('sign',c-sl/2,2.96,c+sl/2,2.96+sl*100/512*.92,.076,[1,1,1],signUV(signN++%10));
  if(st.awn){const D=1.25,y0=2.9,y1=2.42,col=st.awn,c2=mul(col,1.25);for(let u=a,i=0;u<b-.01;u+=.5,i++){const u2=Math.min(b,u+.5),k=i&1?col:c2;B.q('cloth',P(u,y0,.08),P(u2,y0,.08),P(u2,y1,D),P(u,y1,D),k);B.q('cloth',P(u,y1,D),P(u2,y1,D),P(u2,y1-.2,D),P(u,y1-.2,D),k)}
   B.tri('cloth',P(a,y0,.08),P(a,y1,D),P(a,y1,.08),col);B.tri('cloth',P(b,y0,.08),P(b,y1,.08),P(b,y1,D),col);for(const u of[a,b])fb('iron',u-.015,y1-.02,u+.015,y1+.01,.08,D,[.12,.12,.13])}}
 // drain pipe, a poster or two, old paint
 if(main){B.cyl('iron',...P(w-.16,.1,.08),.05,.05,H-.6,[.2,.17,.15],8);const free=u=>!holes.some(h=>h.v0<2.4&&u+.9>h.u0&&u<h.u1);for(let i=0;i<2;i++){const u=.2+rnd()*(w-1.3);if(rnd()<.6&&free(u)){const t=2+(rnd()*6|0),s=t>5?1.6:.8,v=t>5?.2+rnd():1.05+rnd()*.3;fq('sign',u,v,u+s,v+s,.012,[1,1,1],sqUV(t))}}}
 // dark strip on the ground along the wall
 B.q('ao',P(0,.012,0),P(w,.012,0),P(w,.012,1.3),P(0,.012,1.3),null,[[0,1],[1,1],[1,0],[0,0]])}

function house(B,h){const st=houseStyle(h),{x0,x1,z0,z1,H,floors}=h,sides=[['N',x1,z0,-1,0,0,-1,x1-x0],['S',x0,z1,1,0,0,1,x1-x0],['W',x0,z0,0,1,-1,0,z1-z0],['E',x1,z1,0,-1,1,0,z1-z0]];
 for(const[k,ox,oz,dx,dz,nx,nz,w]of sides){if(h.face[k]){rs=h.seed+k.charCodeAt(0)*977;facade(B,{ox,oz,dx,dz,nx,nz},w,H,floors,st,true)}
  else{const c=mul(st.tint,.7);B.q('plaster',[ox,0,oz],[ox+dx*w,0,oz+dz*w],[ox+dx*w,H,oz+dz*w],[ox,H,oz],c)}}
 // tiled roof: ridge along the row of houses, eaves hanging over the street
 rs=h.seed+5;const ov=.55,T=[1,1,1];
 if(h.alongX){const zc=(z0+z1)/2,D=zc-z0,r=Math.min(3.3,D*.55),ye=H-ov*r/D+.03,yr=H+r,s=Math.hypot(D+ov,r+ov*r/D)/2;
  B.q('roof',[x1,ye,z0-ov],[x0,ye,z0-ov],[x0,yr,zc],[x1,yr,zc],T,[[x1/2,0],[x0/2,0],[x0/2,s],[x1/2,s]]);B.q('roof',[x0,ye,z1+ov],[x1,ye,z1+ov],[x1,yr,zc],[x0,yr,zc],T,[[x0/2,0],[x1/2,0],[x1/2,s],[x0/2,s]]);
  B.tri('plaster',[x0,H,z0],[x0,H,z1],[x0,yr,zc],mul(st.tint,.75));B.tri('plaster',[x1,H,z1],[x1,H,z0],[x1,yr,zc],mul(st.tint,.75));
  for(let i=0;i<1+(rnd()<.5);i++){const cx=x0+1+rnd()*(x1-x0-2),cz=zc+(rnd()-.5)*D*.8,y=yr-Math.abs(cz-zc)/D*r-.3;B.box('plaster',cx,y,cz,.75,1.7,.6,mul(st.tint,.8));B.box('stone',cx,y+1.7,cz,.95,.14,.8,st.trim);B.cyl('roof',cx,y+1.84,cz,.13,.16,.4,[.9,.8,.7],8)}}
 else{const xc=(x0+x1)/2,D=xc-x0,r=Math.min(3.3,D*.55),ye=H-ov*r/D+.03,yr=H+r,s=Math.hypot(D+ov,r+ov*r/D)/2;
  B.q('roof',[x0-ov,ye,z0],[x0-ov,ye,z1],[xc,yr,z1],[xc,yr,z0],T,[[z0/2,0],[z1/2,0],[z1/2,s],[z0/2,s]]);B.q('roof',[x1+ov,ye,z1],[x1+ov,ye,z0],[xc,yr,z0],[xc,yr,z1],T,[[z1/2,0],[z0/2,0],[z0/2,s],[z1/2,s]]);
  B.tri('plaster',[x1,H,z0],[x0,H,z0],[xc,yr,z0],mul(st.tint,.75));B.tri('plaster',[x0,H,z1],[x1,H,z1],[xc,yr,z1],mul(st.tint,.75));
  for(let i=0;i<1+(rnd()<.5);i++){const cz=z0+1+rnd()*(z1-z0-2),cx=xc+(rnd()-.5)*D*.8,y=yr-Math.abs(cx-xc)/D*r-.3;B.box('plaster',cx,y,cz,.6,1.7,.75,mul(st.tint,.8));B.box('stone',cx,y+1.7,cz,.8,.14,.95,st.trim);B.cyl('roof',cx,y+1.84,cz,.13,.16,.4,[.9,.8,.7],8)}}}

/* ---------- arches ---------- */
// a wall with an arched opening, from a to b (2D points on the ground), thick t, opening w wide and h high, wall H high
function archWall(B,mat,ax,az,bx,bz,t,w,h,H,col){const L=Math.hypot(bx-ax,bz-az),s=new THREE.Shape(),c=L/2,r=w/2;s.moveTo(0,0);s.lineTo(c-r,0);s.lineTo(c-r,h-r);s.absarc(c,h-r,r,Math.PI,0,true);s.lineTo(c+r,0);s.lineTo(L,0);s.lineTo(L,H);s.lineTo(0,H);s.closePath();
 const g=new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:false,curveSegments:14});g.translate(0,0,-t/2);B.geo(mat,g,B.mat(ax,0,az,Math.atan2(-(bz-az),bx-ax)),col)}

/* ---------- the whole map ---------- */
export function buildWorld(scene,T,MAP,hi){U.uNoise.value=T.noise;const M=makeMaterials(T),B=new Builder(),W={M,meshes:[],tick:[]};signN=0;
 // ground: cobbles everywhere, big slabs on the plaza
 const pz=MAP.plaza,gq=(mat,x0,z0,x1,z1,y=0,c=[1,1,1])=>B.q(mat,[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],c);B.chunk='g';
 gq('cobble',-30,-30,130,pz.z0);gq('cobble',-30,pz.z1,130,114);gq('cobble',-30,pz.z0,pz.x0,pz.z1);gq('cobble',pz.x1,pz.z0,130,pz.z1);gq('pavers',pz.x0,pz.z0,pz.x1,pz.z1);
 for(const w of MAP.walks){B.box('pavers',(w[0]+w[2])/2,0,(w[1]+w[3])/2,w[2]-w[0],.14,w[3]-w[1],[.92,.9,.86])}
 // a ring of darker stone round the fountain, and painted outlines where the charge can be planted
 B.geo('stone',new THREE.RingGeometry(3.5,4.6,48).rotateX(-Math.PI/2),B.mat(50,.006,42),[.6,.56,.5]);B.geo('stone',new THREE.RingGeometry(8.4,8.9,48).rotateX(-Math.PI/2),B.mat(50,.006,42),[.62,.58,.52]);
 for(const k of['A','B']){const s=MAP.sites[k],c=[1,.55,.2],t=.14,y=.02;for(const[a,b,cc,d]of[[s.x0,s.z0,s.x1,s.z0+t],[s.x0,s.z1-t,s.x1,s.z1],[s.x0,s.z0,s.x0+t,s.z1],[s.x1-t,s.z0,s.x1,s.z1]])gq('line',a,b,cc,d,y,c);
  const i=k=='A'?0:1,u=i*.25;B.q('sign',[s.cx-1.6,.022,s.cz+1.6],[s.cx+1.6,.022,s.cz+1.6],[s.cx+1.6,.022,s.cz-1.6],[s.cx-1.6,.022,s.cz-1.6],[1,1,1],[[u,.25],[u+.25,.25],[u+.25,.5],[u,.5]])}
 // houses
 for(const h of MAP.houses){B.chunk='b'+h.bi;house(B,h)}
 // big letters on the walls by each point
 B.chunk='g';{const u=i=>[[i*.25,.25],[i*.25+.25,.25],[i*.25+.25,.5],[i*.25,.5]];B.q('sign',[93.97,2.2,15.2],[93.97,2.2,17.6],[93.97,4.6,17.6],[93.97,4.6,15.2],[1,1,1],u(0));B.q('sign',[70.03,2.2,28.9],[70.03,2.2,26.5],[70.03,4.6,26.5],[70.03,4.6,28.9],[1,1,1],u(0));
  B.q('sign',[6.03,2.2,27.4],[6.03,2.2,25],[6.03,4.6,25],[6.03,4.6,27.4],[1,1,1],u(1));B.q('sign',[29.97,2.2,19.8],[29.97,2.2,22.2],[29.97,4.6,22.2],[29.97,4.6,19.8],[1,1,1],u(1))}
 // gateways and arches over the lanes
 for(const[x0,z0,x1,z1,ax]of MAP.gates){const st=lin('#d9cdb4',.9);if(ax){const zc=(z0+z1)/2,w=x1-x0,o=w-2*Math.min(.9,w*.15);archWall(B,'stone',x0,zc,x1,zc,z1-z0,o,5.1,7.2,st);B.box('stone',(x0+x1)/2,7.2,zc,w,.3,z1-z0+.3,st);B.box('roof',(x0+x1)/2,7.5,zc,w,.12,z1-z0+.5,[1,1,1])}
  else{const xc=(x0+x1)/2,w=z1-z0,o=w-2*Math.min(.9,w*.15);archWall(B,'stone',xc,z0,xc,z1,x1-x0,o,4.3,6,st);B.box('stone',xc,6,(z0+z1)/2,x1-x0+.3,.3,w,st);B.box('roof',xc,6.3,(z0+z1)/2,x1-x0+.5,.12,w,[1,1,1])}}
 // the arcade: columns with arches between them and a lean-to roof
 {const A=MAP.arcade,st=lin('#dccfb6');B.chunk='b6';for(let i=0;i<A.cols.length;i++){const c=A.cols[i];B.box('stone',c.x,0,c.z,.78,.5,.78,st);B.lathe('stone',c.x,.5,c.z,[[.3,0],[.3,.1],[.25,.2],[.23,2.6],[.26,2.7],[.33,2.82],[.33,2.95]],st,16);B.box('stone',c.x,3.45,c.z,.72,.2,.72,st)}
  const zs=[A.z0,...A.cols.map(c=>c.z),A.z1];for(let i=0;i<zs.length-1;i++){const a=zs[i],b=zs[i+1];if(b-a<1)continue;const s=new THREE.Shape(),L=b-a,r=Math.min(L/2-.2,1.15);s.moveTo(0,3.6);s.lineTo(L/2-r,3.6);s.absarc(L/2,3.6,r,Math.PI,0,true);s.lineTo(L,3.6);s.lineTo(L,5.1);s.lineTo(0,5.1);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.5,bevelEnabled:false,curveSegments:10});g.translate(0,0,-.25);B.geo('plaster',g,B.mat(39.25,0,a,-Math.PI/2),lin('#d8b888'))}
  B.q('roof',[39.9,4.95,A.z1],[39.9,4.95,A.z0],[36,6.1,A.z0],[36,6.1,A.z1],[1,1,1],[[A.z1/2,0],[A.z0/2,0],[A.z0/2,2],[A.z1/2,2]]);B.q('wood',[36,4.6,A.z0],[36,4.6,A.z1],[39.5,4.6,A.z1],[39.5,4.6,A.z0],[.35,.28,.2])}
 // lines of little flags over the plaza, washing over the alleys, wires between houses
 B.chunk='g';const line=(x0,y0,z0,x1,y1,z1,sag,fn)=>{const n=Math.max(6,Math.hypot(x1-x0,z1-z0)/.9|0);let px=x0,py=y0,pz_=z0;for(let i=1;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t-sag*4*t*(1-t);
   const g=new THREE.CylinderGeometry(.012,.012,1,4,1,true).rotateX(Math.PI/2),m=new THREE.Matrix4().lookAt(new THREE.Vector3(px,py,pz_),new THREE.Vector3(x,y,z),new THREE.Vector3(0,1,0)).setPosition((px+x)/2,(py+y)/2,(pz_+z)/2).scale(new THREE.Vector3(1,1,Math.hypot(x-px,y-py,z-pz_)));B.geo('iron',g,m,[.1,.1,.1]);fn&&fn(px,py,pz_,x,y,z,i);px=x;py=y;pz_=z}};
 const FL=['#b33a2e','#d9b54a','#2f6a57','#e6dcc4','#2f5f8a'].map(c=>lin(c));
 const pennant=(a,b,c,d,e,f,i)=>{const mx=(a+d)/2,my=(b+e)/2,mz=(c+f)/2;B.q('flag',[a,b,c],[d,e,f],[mx,my-.42,mz],[mx,my-.42,mz],FL[i%5],[[0,0],[1,0],[.5,1],[.5,1]])};
 line(36,9,30,64,9.5,54,1.3,pennant);line(64,9,30,36,9.5,54,1.3,pennant);line(36,8.4,42,45.5,5.2,42,.6,pennant);line(64,8.4,42,54.5,5.2,42,.6,pennant);
 rs=77;const wash=(a,b,c,d,e,f,i)=>{if(i%2)return;const col=lin(pick(['#d9d4c4','#8fa3b5','#c9b79a','#a3564a','#e3dfd2','#6e7f6a'])),h=.5+rnd()*.5,w=.7;B.q('flag',[a,b,c],[a+(d-a)*w,b+(e-b)*w,c+(f-c)*w],[a+(d-a)*w,b+(e-b)*w-h,c+(f-c)*w],[a,b-h,c],col,[[0,0],[1,0],[1,1],[0,1]])};
 for(const[a,b,c,d,e,f,ws]of[[14,6.2,45,20,6.4,45,1],[14,9.4,57,20,9.2,57,1],[14,6.6,67,20,6.8,67,1],[80,6.4,43,86,6.2,43,1],[80,9.2,56,86,9.4,56,1],[80,6.5,67,86,6.3,67,1],[25,6.6,44,25,6.4,47,1],[31,9.2,44,31,9.4,47,1],[70,6.4,50,70,6.6,53,1],[47,7,20,53,7.2,20,1],[47,10,26,53,9.8,26,0],[47,7.4,60,53,7.2,60,1],[47,10.2,66,53,10,66,0]])line(a,b,c,d,e,f,.35,ws?wash:null);
 buildProps(B,MAP,T);
 // far away: a bell tower to the north and a church dome to the east, so you always know which way you face
 {B.chunk='far';const st=lin('#cdb592'),t=lin('#d9c7a2');B.box('plaster',50,0,-17,7.4,31,7.4,st);B.box('stone',50,31,-17,8,.6,8,t);for(const[dx,dz,ry]of[[0,3.75,0],[0,-3.75,0],[3.75,0,1],[-3.75,0,1]])archWall(B,'plaster',50+dx-(ry?0:3.7),-17+dz-(ry?3.7:0),50+dx+(ry?0:3.7),-17+dz+(ry?3.7:0),.5,3,5.4,6.6,st);
  B.box('stone',50,38.2,-17,8.2,.6,8.2,t);B.geo('roof',new THREE.ConeGeometry(5.7,7,4).rotateY(Math.PI/4),B.mat(50,42.3,-17),[1,1,1]);B.cyl('iron',50,45.8,-17,.05,.05,2.2,[.1,.1,.1],6);B.box('plaster',50,31.6,-17,6.2,6.6,6.2,[.05,.045,.04]);
  B.cyl('plaster',121,0,31,9,9,19,lin('#d5c2a0'),24);B.geo('roof',new THREE.SphereGeometry(9.2,28,12,0,Math.PI*2,0,Math.PI/2),B.mat(121,19,31),[1,.95,.9]);B.cyl('stone',121,28,31,1.1,1.3,2.6,t,10);B.geo('roof',new THREE.ConeGeometry(1.4,2,10),B.mat(121,31.6,31),[1,1,1]);
  rs=5;for(let i=0;i<26;i++){const a=i/26*6.283,R=78+rnd()*30,x=50+Math.cos(a)*R*1.25,z=42+Math.sin(a)*R,w=9+rnd()*9,hh=10+rnd()*9;if(x>-12&&x<112&&z>-12&&z<96)continue;B.box('plaster',x,0,z,w,hh,w,mul(lin(pick(PLASTER)),.8));B.geo('roof',new THREE.ConeGeometry(w*.76,3.2,4).rotateY(Math.PI/4),B.mat(x,hh+1.6,z),[1,1,1])}}
 W.meshes=B.finish(scene,M);return W}

/* ---------- sky, sun and haze ---------- */
export function buildSky(scene,renderer,T,hi){const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{sun:{value:SUN},uNoise:U.uNoise,uTime:U.uTime,fogC:{value:FOG}},
  vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;uniform vec3 sun,fogC;uniform sampler2D uNoise;uniform float uTime;
  void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sun),0.);float sd=pow(max(dot(normalize(v.xz+1e-4),normalize(sun.xz)),0.),2.);vec3 zen=vec3(.16,.33,.66),hor=mix(vec3(.74,.72,.78),vec3(1.3,.8,.42),sd);
   vec3 c=mix(hor,zen,pow(y,.42));c+=vec3(1.,.55,.22)*pow(s,6.)*.55+vec3(1.,.8,.5)*pow(s,60.)*1.2;
   vec2 q=v.xz/(v.y+.18)*.07+uTime*.0006;float cl=texture2D(uNoise,q).r*.6+texture2D(uNoise,q*2.3+.3).g*.3+texture2D(uNoise,q*5.1).a*.14;cl=smoothstep(.44,.7,cl)*smoothstep(.0,.16,v.y);
   vec3 cc=mix(vec3(.5,.4,.42),vec3(1.5,1.05,.7),clamp(.3+s*.9+texture2D(uNoise,q*3.+.1).r*.3,0.,1.));c=mix(c,cc,cl*.82);
   c+=vec3(1.,.9,.7)*smoothstep(.99945,.99975,dot(v,sun))*40.;
   float hl=.012+.03*texture2D(uNoise,vec2(atan(v.z,v.x)*.22,.3)).r;c=mix(c,mix(fogC*.62,fogC,smoothstep(hl-.03,hl,v.y)),smoothstep(hl+.012,hl-.004,v.y));
   if(v.y<0.)c=mix(fogC*.6,vec3(.2,.17,.14),smoothstep(0.,-.4,v.y));gl_FragColor=vec4(c,1.);}`}));
 sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
 // what shiny things mirror: a small picture of the sky all round
 const crt=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType}),cc=new THREE.CubeCamera(1,2000,crt),tmp=new THREE.Scene();tmp.add(sky);cc.position.set(50,3,42);cc.update(renderer,tmp);scene.add(sky);
 const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromCubemap(crt.texture).texture;scene.environmentIntensity=.5;pm.dispose();crt.dispose();
 scene.fog=new THREE.FogExp2(FOG,.0034);scene.background=null;
 const sun=new THREE.DirectionalLight(new THREE.Color(1,.82,.6),3.3);sun.castShadow=true;sun.shadow.bias=-.00035;sun.shadow.normalBias=.035;scene.add(sun,sun.target);
 const hemi=new THREE.HemisphereLight(new THREE.Color(.66,.7,.84),new THREE.Color(.5,.4,.3),.95);scene.add(hemi);
 // the shadow picture follows you, moving in whole steps so the shadows do not shimmer
 const setShadow=(size,range)=>{sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null;const c=sun.shadow.camera;c.left=c.bottom=-range;c.right=c.top=range;c.near=1;c.far=260;c.updateProjectionMatrix();sun.userData.range=range;sun.userData.size=size};
 const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),SUN).normalize(),up=new THREE.Vector3().crossVectors(SUN,right).normalize(),v=new THREE.Vector3();
 const follow=(x,z)=>{const st=sun.userData.range*2/sun.userData.size*4;v.set(x,0,z);const a=Math.round(v.dot(right)/st)*st,b=Math.round(v.dot(up)/st)*st,d=v.dot(SUN);v.copy(right).multiplyScalar(a).addScaledVector(up,b).addScaledVector(SUN,d);sun.target.position.copy(v);sun.position.copy(v).addScaledVector(SUN,120);sun.target.updateMatrixWorld()};
 return{sky,sun,hemi,setShadow,follow}}
