// every plant in the world can be climbed: grass, clover, flowers, cattails, mushrooms and the big trees
import * as THREE from 'three';
import {clamp,lerp,ss,noise3,TAU} from './lib.js';
import {CLB,SH,time,TREES,trunkR} from './world.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),CS=8,GRID=new Map(),R=new THREE.Vector3(),W=[];
export function setupClimb(){CLB.forEach(c=>{const k=Math.floor(c.x/CS)+','+Math.floor(c.z/CS);if(!GRID.has(k))GRID.set(k,[]);GRID.get(k).push(c)})}
// the outline of a mushroom, from the ground up the stem, under the cap and over the top
export function profOf(p,n=80){const cv=new THREE.CatmullRomCurve3(p.map(q=>V(q[0],q[1],0))),pt=cv.getSpacedPoints(n),L=cv.getLength(),q=[];for(let i=0;i<=n;i++){const a=pt[Math.max(0,i-2)],b=pt[Math.min(n,i+2)],l=Math.hypot(b.x-a.x,b.y-a.y);q.push([pt[i].x,pt[i].y,(b.x-a.x)/l,(b.y-a.y)/l])}return{q,n,L}}
const PR={};export function mushProf(cr,ch,sh){const key=cr+','+ch;if(PR[key])return PR[key];const p=[];for(let i=0;i<=8;i++){const t=i/8*.9;p.push([lerp(1.75,1.0,ss(0,.6,t)),t*(sh+ch*.2)])}p.push([1.5,sh+ch*.13],[cr*.55,sh+ch*.07],[cr*.86,sh-ch*.06],[cr*1.01,sh-ch*.02]);for(let i=16;i>=2;i--){const t=i/18;p.push([cr*Math.sin(t*1.62),ch*Math.cos(t*1.62)+sh])}
 return PR[key]=profOf(p)}
// the top of a giant flower: from the petal tips in to the golden heart
export function discOf(t){if(t.dt)return t.dt;const f=t.disc,n=f.n,P=[],Tn=[],Nn=[];for(let i=0;i<=n;i++){P.push(V(t.top.x,t.top.y+f.q[i][1],t.top.z));Tn.push(V(0,1,0));Nn.push(V(1,0,0))}return t.dt={v:1,prof:f,q:new THREE.Quaternion(),sc:1,o:t.top,R:f.r,L:f.L,n,P,Tn,Nn,s0:.2,s1:f.L-.2,sr:f.sr,par:t}}
export function tubeOf(c){if(c.t)return c.t;const cl=c.cl;let t;
 if(cl.prof){const f=cl.prof,n=f.n,P=[],Tn=[],Nn=[],up=V(0,1,0).applyQuaternion(c.q),nx=V(1,0,0).applyQuaternion(c.q);for(let i=0;i<=n;i++){P.push(V(0,f.q[i][1]*c.s,0).applyQuaternion(c.q).add(c));Tn.push(up);Nn.push(nx)}t={v:1,c,prof:f,q:c.q,sc:c.s,o:c,R:1.9*c.s,L:f.L*c.s,n,P,Tn,Nn,s0:0,s1:f.L*c.s-.3}}
 else if(cl.tree){const L=48,n=48,P=[],Tn=[],Nn=[],y0=SH(c.x,c.z)-2;for(let i=0;i<=n;i++){P.push(V(c.x,y0+L*i/n,c.z));Tn.push(V(0,1,0));Nn.push(V(1,0,0))}t={v:1,c,tree:1,R:12*c.s,L,n,P,Tn,Nn,s0:1,s1:L,Rw:(dx,dz,y)=>trunkR(c.l,dx,dz,y)}}
 else{const n=26,B=[],P=[],Tn=[],Nn=[];for(let i=0;i<=n;i++){const p=cl.f(i/n*(cl.e||.94));B.push(V(p[0]*c.s,p[1]*c.s,p[2]*c.s).applyQuaternion(c.q).add(c));P.push(V(0,0,0));Tn.push(V(0,1,0));Nn.push(V(1,0,0))}let L=0;for(let i=1;i<=n;i++)L+=B[i].distanceTo(B[i-1]);t={v:1,c,B,bend:cl.bend,rx:V(1,0,0).applyQuaternion(c.q),R:Math.max(.22,cl.R*c.s),L,n,P,Tn,Nn,s0:0,s1:L}}
 t.use=time.value;t.top=t.P[t.n];sway(t);if(!cl.tree)for(let i=0;i<=t.n;i++)if(t.P[i].y>SH(t.P[i].x,t.P[i].z)+.7){t.s0=i/t.n*t.L;break}if(cl.prof)t.s0=Math.max(t.s0,.8);c.t=t;W.push(t);return t}
// same wind as the plant shader, so your ant rides the stalk as it sways
function sway(t){if(!t.B)return;const u=time.value,c=t.c,ws=Math.sin(u*1.1+c.x*.09+c.z*.07)+.45*Math.sin(u*2.7+c.x*.31+c.z*.2),ax=ws*.32,az=ws*.2+.12*Math.sin(u*1.9+c.z),k=t.bend*.006;
 for(let i=0;i<=t.n;i++){const b=t.B[i],h=Math.max(0,b.y-c.y),q=h*h*k,dx=ax*q,dz=az*q;t.P[i].set(b.x+dx,b.y-(dx*dx+dz*dz)*.05,b.z+dz)}
 for(let i=0;i<=t.n;i++){const T=t.Tn[i].subVectors(t.P[Math.min(t.n,i+1)],t.P[Math.max(0,i-1)]).normalize();t.Nn[i].copy(t.rx).addScaledVector(T,-t.rx.dot(T)).normalize()}}
export function updClimb(){for(let i=W.length;i--;){const t=W[i];if(time.value-t.use>2){t.c.t=null;W.splice(i,1)}else sway(t)}}
export function nearPlant(p){let b=null,bs=1e9;const i0=Math.floor(p.x/CS),j0=Math.floor(p.z/CS);for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){const g=GRID.get(i+','+j);if(g)for(const c of g){const d=Math.hypot(c.x-p.x,c.z-p.z)-(c.cl.prof?1.9*c.s:0);if(d<(c.cl.prof?2.4:2.7)&&d-c.hi*.05<bs){bs=d-c.hi*.05;b=c}}}
 for(const c of TREES){const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz);if(d>30)continue;const r=trunkR(c.l,dx,dz,p.y+1);if(d-r<4.5)return c}return b}
