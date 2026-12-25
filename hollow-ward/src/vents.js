// Vents: a grate in the floor of two rooms, and a tight metal tunnel under the hallway that joins them.
// The tunnel is made of square cells, so it can turn corners. You crawl in it; nothing else fits.
import * as THREE from 'three';
import {ROOMS} from './level.js';
import {kit,V} from './kit.js';
export const VC=.75,VY0=-.98,VY1=-.24,VEYE=-.6;   // cell size; floor and ceiling of the tunnel; eye height when crawling
const ci=v=>Math.floor(v/VC),cc=i=>(i+.5)*VC,key=(i,j)=>i+','+j,rand=(a,b)=>a+Math.random()*(b-a);
// one panel of thin sheet metal: a folded seam round the edge, rivets, rust running down, dirt
function ductTexture(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#7d8683';g.fillRect(0,0,256,256);
 for(let i=0;i<900;i++){g.fillStyle=`rgba(${Math.random()<.5?255:0},${Math.random()<.5?255:0},${Math.random()<.5?250:0},${rand(.01,.05)})`;g.fillRect(rand(0,256),rand(0,256),rand(8,90),1)}
 for(let i=0;i<16;i++){const x=rand(0,256),l=rand(40,220),q=g.createLinearGradient(0,0,0,l);q.addColorStop(0,'rgba(92,48,22,.5)');q.addColorStop(1,'rgba(92,48,22,0)');g.fillStyle=q;g.fillRect(x,0,rand(2,9),l)}
 for(let i=0;i<30;i++){const x=rand(0,256),y=rand(0,256),r=rand(8,40),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(20,24,22,.28)');q.addColorStop(1,'rgba(20,24,22,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
 g.strokeStyle='rgba(18,22,21,.85)';g.lineWidth=7;g.strokeRect(0,0,256,256);g.strokeStyle='rgba(190,200,196,.35)';g.lineWidth=2;g.strokeRect(7,7,242,242);
 for(let i=0;i<6;i++)for(const[x,y]of[[20+i*43,14],[20+i*43,242],[14,20+i*43],[242,20+i*43]]){g.fillStyle='rgba(15,18,17,.7)';g.beginPath();g.arc(x+1,y+1,3.6,0,7);g.fill();g.fillStyle='rgba(170,180,176,.8)';g.beginPath();g.arc(x,y,2.6,0,7);g.fill()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
// what you see when you look up the shaft: the bars of the grate, and the room's light between them
function capTexture(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,128,128);for(let i=0;i<6;i++){const q=g.createLinearGradient(0,0,128,0);q.addColorStop(0,'#1c2421');q.addColorStop(.5,'#6d7f78');q.addColorStop(1,'#1c2421');g.fillStyle=q;g.fillRect(14,15+i*17.5,100,9)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
// pairs: [['A','F'],...] rooms to join. free(x,z): is this spot of floor clear? metal: the level's painted-metal material.
export function buildVents(L,pairs,free,metal){const group=new THREE.Group(),list=[],duct=kit(),caps=kit(),grates=kit(),holes=kit(),h=VC/2,hh=(VY1-VY0)/2,ym=(VY0+VY1)/2;
 // a clear cell in room r, as near to px,pz as it can be, and not in front of a door
 const spot=(r,px,pz)=>{let b=null,bd=1e9;for(let i=ci(r.X+.7);i<=ci(r.X+r.w-.7);i++)for(let j=ci(r.Z+.7);j<=ci(r.Z+r.d-.7);j++){const x=cc(i),z=cc(j);if(x<r.X+.75||x>r.X+r.w-.75||z<r.Z+.75||z>r.Z+r.d-.75||!free(x,z)||L.doors.some(d=>d.room==r.id&&Math.hypot(d.x-x,d.z-z)<1.5))continue;const d=(x-px)**2+(z-pz)**2;if(d<bd){bd=d;b={i,j,x,z,room:r.id}}}return b};
 pairs.forEach(([ra,rb],id)=>{let a=ROOMS[ra],b=ROOMS[rb];if(a.Z>b.Z)[a,b]=[b,a];const x0=Math.max(a.X,b.X),x1=Math.min(a.X+a.w,b.X+b.w),mx=(x0+x1)/2,hz=(a.Z+a.d+b.Z)/2; // hz: the middle of the hallway between them
  const A=spot(a,mx-1.7,a.Z+a.d-1.5),B=spot(b,mx+1.7,b.Z+1.5);if(!A||!B)return;const cells=new Map(),add=(i,j)=>cells.set(key(i,j),[i,j]),jm=ci(hz);
  for(let j=A.j;j<=jm;j++)add(A.i,j);for(let i=Math.min(A.i,B.i);i<=Math.max(A.i,B.i);i++)add(i,jm);for(let j=jm;j<=B.j;j++)add(B.i,j);
  for(const[i,j]of cells.values()){const x=cc(i),z=cc(j),end=(i==A.i&&j==A.j)||(i==B.i&&j==B.j),k=rand(.7,1),col=[k,k,k];
   duct.quad(V(x,VY0,z),V(h,0,0),V(0,0,-h),col);if(!end)duct.quad(V(x,VY1,z),V(h,0,0),V(0,0,h),col);
   for(const[di,dj,ux]of[[1,0,V(0,0,h)],[-1,0,V(0,0,-h)],[0,1,V(-h,0,0)],[0,-1,V(h,0,0)]]){const c=V(x+di*h,ym,z+dj*h);if(!cells.has(key(i+di,j+dj)))duct.quad(c,ux,V(0,hh,0),col);if(end)duct.quad(V(c.x,(VY1-.012)/2,c.z),ux,V(0,(-.012-VY1)/2,0),[.5,.5,.5])} // the short shaft up to the grate
   if(end){caps.quad(V(x,-.012,z),V(h,0,0),V(0,0,h),[1,1,1]);holes.quad(V(x,.007,z),V(h-.03,0,0),V(0,0,-h+.03),[0,0,0]);const m=[.16,.18,.17];
    for(const s of[-1,1]){grates.box(V(x+s*(h-.02),.018,z),V(.05,.03,VC),m).box(V(x,.018,z+s*(h-.02)),V(VC,.03,.05),m)}for(let q=0;q<6;q++)grates.box(V(x,.02,z-h+.11+q*.106),V(VC-.06,.022,.035),[.2,.22,.21])}}
  list.push({id,a:A,b:B,cells,hz,rooms:[a.id,b.id]})});
 const dt=ductTexture(),dm=new THREE.MeshStandardMaterial({map:dt,bumpMap:dt,bumpScale:1.2,vertexColors:true,roughness:.5,metalness:.3}),tunnel=new THREE.Group();
 if(duct.count){const m=new THREE.Mesh(duct.geo(),dm);m.receiveShadow=true;tunnel.add(m);const c=new THREE.Mesh(caps.geo(),new THREE.MeshBasicMaterial({map:capTexture()}));tunnel.add(c);
  const g=new THREE.Mesh(grates.geo(),metal);g.receiveShadow=true;group.add(g);const o=new THREE.Mesh(holes.geo(),new THREE.MeshBasicMaterial({color:'#020303'}));o.renderOrder=1;group.add(o)}
 tunnel.visible=false;group.add(tunnel);L.group.add(group);
 return{list,group,tunnel,
  // is this point (with some room round it) inside tunnel v?
  inside(v,x,z,m=.2){for(const sx of[-m,m])for(const sz of[-m,m])if(!v.cells.has(key(ci(x+sx),ci(z+sz))))return false;return true},
  // the end of tunnel v you are at, if any
  end(v,x,z){for(const e of[v.a,v.b])if(Math.hypot(e.x-x,e.z-z)<.42)return e;return null}}}
