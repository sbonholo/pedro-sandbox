// A trail of blood on the floor: something was dragged along it. It ends in a pool, at a shape under a sheet.
import * as THREE from 'three';
import {lit} from './level.js';
import {kit,V} from './kit.js';
const rand=(a,b)=>a+Math.random()*(b-a);
let smearT=null,poolT=null;
// drag marks: two heels and a wide wet smear between them. It repeats along its length.
function smear(){const c=document.createElement('canvas');c.width=256;c.height=1024;const g=c.getContext('2d');g.lineCap='round';
 const stroke=(x,w,a,len,y0)=>{for(const o of[-1024,0,1024]){g.beginPath();let y=y0+o,xx=x;g.moveTo(xx,y);for(let i=0;i<len;i+=24){xx+=rand(-5,5);y+=24;g.lineTo(xx,y)}g.strokeStyle=`rgba(${rand(105,160)|0},${rand(6,14)|0},${rand(5,12)|0},${a})`;g.lineWidth=w;g.stroke()}};
 for(let i=0;i<44;i++)stroke(128+rand(-56,56),rand(12,50),rand(.14,.34),rand(250,1000),rand(0,1024));       // the wide smear
 for(const hx of[78,178])for(let i=0;i<22;i++)stroke(hx+rand(-10,10),rand(5,17),rand(.45,.9),rand(300,1000),rand(0,1024)); // heels
 for(let i=0;i<70;i++){g.fillStyle=`rgba(${rand(110,150)|0},8,8,${rand(.4,.9)})`;g.beginPath();g.arc(128+rand(-100,100),rand(0,1024),rand(1.5,7),0,7);g.fill()}
 for(const y of[rand(100,300),rand(600,900)]){g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,.75)';g.fillRect(0,y,256,rand(30,70));g.globalCompositeOperation='source-over'}       // where it was lifted for a moment
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
function pool(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');for(let i=0;i<42;i++){const a=rand(0,6.283),r=rand(0,58),s=rand(26,64);const q=g.createRadialGradient(128+Math.cos(a)*r,128+Math.sin(a)*r,0,128+Math.cos(a)*r,128+Math.sin(a)*r,s);q.addColorStop(0,'rgba(120,8,8,.55)');q.addColorStop(.7,'rgba(100,7,7,.4)');q.addColorStop(1,'rgba(100,7,7,0)');g.fillStyle=q;g.fillRect(0,0,256,256)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
// round the corners of a path made of straight steps
const chaikin=p=>{const o=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}o.push(p[p.length-1]);return o};
// pts: [[x,z],...] from where the trail starts to where it ends. cloth: the material for the sheet.
export function buildTrail(pts,cloth,parent){smearT=smearT||smear();poolT=poolT||pool();let p=chaikin(chaikin(pts));const g=new THREE.Group(),P=[],U=[],C=[],N=[];let dist=0;const W=.3,total=p.reduce((s,q,i)=>i?s+Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0,0);
 const side=i=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return[-dz/l,dx/l]};
 for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),[ax,az]=side(i),[bx,bz]=side(i+1),v0=dist/2.6,v1=(dist+l)/2.6,k0=Math.min(1,dist/2.2)*(.75+.25*Math.sin(dist*1.7)),k1=Math.min(1,(dist+l)/2.2)*(.75+.25*Math.sin((dist+l)*1.7));dist+=l;
  const q=[[a[0]-ax*W,a[1]-az*W,0,v0,k0],[a[0]+ax*W,a[1]+az*W,1,v0,k0],[b[0]+bx*W,b[1]+bz*W,1,v1,k1],[b[0]-bx*W,b[1]-bz*W,0,v1,k1]];for(const j of[0,2,1,0,3,2]){const[x,z,u,v,k]=q[j];P.push(x,.019,z);U.push(u,v);C.push(1,1,1,k);N.push(0,1,0)}}
 const e=p[p.length-1],f=p[Math.max(0,p.length-6)],ang=Math.atan2(e[0]-f[0],e[1]-f[1]),dx=Math.sin(ang),dz=Math.cos(ang),bx=e[0]+dx*.75,bz=e[1]+dz*.75;
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(C,4));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
 const wet=o=>lit(new THREE.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.2,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,...o}),{grime:0,ao:0});
 const rib=new THREE.Mesh(geo,wet({map:smearT,vertexColors:true}));rib.renderOrder=2;rib.receiveShadow=true;g.add(rib);
 const pl=new THREE.Mesh(new THREE.PlaneGeometry(2.3,2.3).rotateX(-Math.PI/2),wet({map:poolT}));pl.position.set(bx,.021,bz);pl.rotation.y=rand(0,6);pl.renderOrder=2;pl.receiveShadow=true;g.add(pl);
 // the shape under the sheet: head, chest, hips, legs, feet. Blood has come through over the chest.
 const k=kit(),sheet=(x,y,z)=>{const d=Math.hypot(x*1.2,(z+.3)*.9),n=Math.sin(x*23+z*17)*Math.sin(z*31);return d<.2+.06*n?[.16,.014,.012]:d<.3+.08*n?[.2,.07,.05]:[.27+.02*n,.27+.02*n,.24]};
 k.ball(V(0,.1,-.78),V(.115,.11,.13),sheet,12).ball(V(0,.1,-.4),V(.24,.13,.3),sheet,14).ball(V(0,.085,.02),V(.21,.1,.26),sheet,14);for(const s of[1,-1])k.ball(V(s*.1,.07,.48),V(.1,.075,.42),sheet,12).ball(V(s*.11,.1,.9),V(.055,.1,.07),sheet,8);k.ball(V(0,.02,.05),V(.42,.03,1.08),sheet,16);
 const body=new THREE.Mesh(k.geo(),cloth);body.castShadow=body.receiveShadow=true;body.position.set(bx,0,bz);body.rotation.y=ang+Math.PI/2+rand(-.3,.3);g.add(body);parent.add(g);
 return{group:g,sx:pts[0][0],sz:pts[0][1],x:e[0],z:e[1],bx,bz,ang,len:total,dispose(){parent.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose()});rib.material.dispose();pl.material.dispose()}}}
