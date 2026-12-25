// Sculpts the soldier from soft shapes (body, helmet, goggles, vest with pouches, pads, gloves, boots), turns it
// into one smooth skin, and works out which bone moves each point and what each point is made of.
// Output: gen/soldier.bin. Materials: 1 uniform, 2 gear, 3 helmet, 4 gloves and boots, 5 goggle lens, 6 face mask.
import fs from 'fs';
import {BONES} from './src/srig.js';
export function bake(out,h=.0116){const NB=BONES.length,bi=n=>BONES.findIndex(b=>b[0]==n),P=[];
const cap=(b,a,c,r1,r2=r1,k=.03,m=1)=>P.push({t:0,b,a,c,r1,r2,k,m}),ell=(b,c,r,k=.02,m=1)=>P.push({t:1,b,c,r,k,m}),box=(b,c,r,rad,k=.01,m=2)=>P.push({t:2,b,c,r,rad,k,m});
// body
cap(0,[-.075,.985,.005],[.075,.985,.005],.098,.098,.04);cap(1,[0,1.03,0],[0,1.17,-.005],.118,.112,.05);cap(2,[-.055,1.3,0],[.055,1.3,0],.128,.128,.05);cap(2,[-.12,1.425,.01],[.12,1.425,.01],.07,.07,.05);
// vest: plates front and back, side band, shoulder straps, three magazine pouches, a flat pouch, radio with antenna, pack
box(2,[0,1.3,-.122],[.112,.135,.012],.03,.02);box(2,[0,1.3,.12],[.112,.14,.012],.03,.02);ell(2,[0,1.21,0],[.168,.062,.138],.015,2);
for(const s of[-1,1])cap(2,[s*.085,1.42,-.1],[s*.085,1.475,.02],.026,.026,.012,2),cap(2,[s*.085,1.475,.02],[s*.085,1.42,.11],.026,.026,.012,2);
for(const x of[-.085,0,.085])box(2,[x,1.17,-.152],[.03,.056,.02],.01,.006);box(2,[0,1.365,-.142],[.062,.034,.01],.008,.006);
box(2,[-.152,1.31,-.05],[.02,.06,.03],.008,.008);cap(2,[-.152,1.37,-.05],[-.158,1.52,-.03],.006,.004,.004,2);box(2,[0,1.3,.165],[.088,.12,.03],.025,.014);
// belt, belt pouches, holster on the right thigh with its strap
ell(0,[0,1.045,0],[.142,.028,.12],.012,2);for(const s of[-1,1])box(0,[s*.138,1.02,.03],[.018,.04,.034],.01,.008);
box(14,[.168,.84,-.01],[.02,.072,.045],.012,.01);ell(14,[.1,.8,0],[.094,.014,.092],.006,2);
// neck and head: mask, jaw, nose, goggles and strap, helmet with a mount, ear cups, microphone
cap(3,[0,1.46,.012],[0,1.6,.004],.054,.05,.03,6);ell(4,[0,1.685,0],[.077,.1,.09],.02,6);ell(4,[0,1.625,-.04],[.052,.045,.058],.02,6);cap(4,[0,1.685,-.082],[0,1.652,-.1],.012,.015,.012,6);
box(4,[0,1.698,-.08],[.058,.02,.014],.014,.006,5);ell(4,[0,1.698,-.008],[.085,.02,.095],.006,2);ell(4,[0,1.748,.012],[.1,.082,.113],.012,3);box(4,[0,1.798,-.1],[.018,.014,.012],.006,.006);
for(const s of[-1,1])ell(4,[s*.095,1.685,.012],[.022,.042,.036],.008,2);cap(4,[.095,1.69,-.01],[.05,1.632,-.088],.006,.006,.004,2);
for(const s of[-1,1]){const A=bi(s<0?'armL':'armR'),L=bi(s<0?'legL':'legR');
 // arm: shoulder, upper arm, elbow pad, forearm, glove with fingers and thumb
 cap(A,[s*.195,1.44,0],[s*.195,1.44,0],.064,.064,.04);cap(A,[s*.2,1.43,0],[s*.325,1.215,0],.054,.045,.035);cap(A+1,[s*.33,1.2,0],[s*.45,1,0],.044,.036,.02);ell(A+1,[s*.337,1.193,.03],[.04,.05,.03],.01,2);
 cap(A+2,[s*.465,.975,0],[s*.505,.905,-.005],.035,.034,.015,4);cap(A+2,[s*.505,.905,-.005],[s*.535,.85,-.012],.03,.02,.012,4);cap(A+2,[s*.48,.94,-.03],[s*.5,.885,-.05],.013,.011,.008,4);
 // leg: thigh with a cargo pocket, knee pad, shin, trouser tucked into the boot, boot with a sole
 cap(L,[s*.095,.94,0],[s*.105,.53,-.005],.084,.062,.02);box(L,[s*.178,.7,0],[.01,.06,.045],.012,.01,1);box(L+1,[s*.105,.5,-.056],[.036,.05,.014],.016,.01);cap(L+1,[s*.105,.5,0],[s*.11,.13,.008],.06,.044,.02);ell(L+1,[s*.11,.2,.005],[.063,.035,.063],.012,1);
 cap(L+2,[s*.11,.16,.008],[s*.11,.06,0],.052,.052,.015,4);cap(L+2,[s*.11,.05,.03],[s*.113,.044,-.14],.046,.04,.015,4);box(L+2,[s*.112,.014,-.05],[.04,.012,.112],.01,.006,4)}
const N=P.length,D=new Float64Array(N);
const dist=(p,x,y,z)=>{if(p.t==0){const bx=p.c[0]-p.a[0],by=p.c[1]-p.a[1],bz=p.c[2]-p.a[2],ax=x-p.a[0],ay=y-p.a[1],az=z-p.a[2],bb=bx*bx+by*by+bz*bz;let h=bb?(ax*bx+ay*by+az*bz)/bb:0;h=h<0?0:h>1?1:h;return Math.hypot(ax-bx*h,ay-by*h,az-bz*h)-(p.r1+(p.r2-p.r1)*h)}
 if(p.t==1)return(Math.hypot((x-p.c[0])/p.r[0],(y-p.c[1])/p.r[1],(z-p.c[2])/p.r[2])-1)*Math.min(p.r[0],p.r[1],p.r[2]);
 const qx=Math.abs(x-p.c[0])-p.r[0],qy=Math.abs(y-p.c[1])-p.r[1],qz=Math.abs(z-p.c[2])-p.r[2];return Math.hypot(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0))+Math.min(Math.max(qx,qy,qz),0)-p.rad};
function sdf(x,y,z,fill){let d=9;for(let i=0;i<N;i++){const e=dist(P[i],x,y,z);if(fill)D[i]=e;const k=P[i].k,h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}return d}
const X2=[],x0=-.62,y0=-.03,z0=-.27,nx=Math.ceil(1.24/h),ny=Math.ceil(1.92/h),nz=Math.ceil(.54/h),C=4,G=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
// coarse pass first, so the fine pass only works near the surface
const cx=Math.ceil((nx-1)/C)+1,cy=Math.ceil((ny-1)/C)+1,cz=Math.ceil((nz-1)/C)+1,Q=new Float32Array(cx*cy*cz),qi=(i,j,k)=>i+cx*(j+cy*k);
for(let k=0;k<cz;k++)for(let j=0;j<cy;j++)for(let i=0;i<cx;i++)Q[qi(i,j,k)]=sdf(x0+i*C*h,y0+j*C*h,z0+k*C*h);
const band=C*h*1.8+.03;
for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=i/C|0,b=j/C|0,c=k/C|0;let m=9,v=0;for(let q=0;q<8;q++){const e=Q[qi(Math.min(cx-1,a+(q&1)),Math.min(cy-1,b+(q>>1&1)),Math.min(cz-1,c+(q>>2)))];if(Math.abs(e)<m){m=Math.abs(e);v=e}}G[id(i,j,k)]=m>band?v:sdf(x0+i*h,y0+j*h,z0+k*h)}
const vi=new Int32Array(nx*ny*nz).fill(-1),V=[],T=[];
const E=[[0,0,0,1,0,0],[0,1,0,1,1,0],[0,0,1,1,0,1],[0,1,1,1,1,1],[0,0,0,0,1,0],[1,0,0,1,1,0],[0,0,1,0,1,1],[1,0,1,1,1,1],[0,0,0,0,0,1],[1,0,0,1,0,1],[0,1,0,0,1,1],[1,1,0,1,1,1]];
for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let n=0,X=0,Y=0,Z=0;for(const[a,b,c,d,e,f]of E){const p=G[id(i+a,j+b,k+c)],q=G[id(i+d,j+e,k+f)];if((p<0)!==(q<0)){const t=p/(p-q);X+=a+(d-a)*t;Y+=b+(e-b)*t;Z+=c+(f-c)*t;n++}}if(n){vi[id(i,j,k)]=V.length;V.push([x0+(i+X/n)*h,y0+(j+Y/n)*h,z0+(k+Z/n)*h])}}
const q=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?T.push(a,b,c,a,c,d):T.push(a,c,b,a,d,c)};
for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=G[id(i,j,k)]<0;
 if(s!==(G[id(i+1,j,k)]<0))q(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],s);
 if(s!==(G[id(i,j+1,k)]<0))q(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],s);
 if(s!==(G[id(i,j,k+1)]<0))q(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],s)}
const n=V.length;if(n>65535)throw new Error('too many points: '+n);const B=Buffer.alloc(8+n*13+T.length*2+1);B.writeUInt32LE(n,0);B.writeUInt32LE(T.length,4);let o=8;
for(const v of V){B.writeInt16LE(Math.round(v[0]*8000),o);B.writeInt16LE(Math.round(v[1]*8000),o+2);B.writeInt16LE(Math.round(v[2]*8000),o+4);o+=6}
for(const[x,y,z]of V){const e=.003;let a=sdf(x+e,y,z)-sdf(x-e,y,z),b=sdf(x,y+e,z)-sdf(x,y-e,z),c=sdf(x,y,z+e)-sdf(x,y,z-e);const l=Math.hypot(a,b,c)||1;a/=l;b/=l;c/=l;
 let ao=0;for(const s of[.012,.03,.07])ao+=Math.max(0,s-sdf(x+a*s,y+b*s,z+c*s))/s;ao=1-Math.min(1,ao/2.1);
 B.writeInt8(Math.round(a*127),o);B.writeInt8(Math.round(b*127),o+1);B.writeInt8(Math.round(c*127),o+2);B[o+3]=Math.round(255*ao);
 sdf(x,y,z,1);let mi=0;const W=new Float64Array(NB);for(let i=0;i<N;i++){if(D[i]<D[mi])mi=i;W[P[i].b]=Math.max(W[P[i].b],Math.exp(-Math.max(0,D[i])*46))}B[o+4]=P[mi].m;
 let i1=0;for(let i=1;i<NB;i++)if(W[i]>W[i1])i1=i;let i2=i1?0:1;for(let i=0;i<NB;i++)if(i!==i1&&W[i]>W[i2])i2=i;
 let w=W[i1]/(W[i1]+W[i2]);w=Math.min(1,.5+(w-.5)*1.15);B[o+5]=i1;B[o+6]=Math.min(254,Math.round(w*255));X2.push(i2);o+=7}
if(o&1)o++;for(const t of T){B.writeUInt16LE(t,o);o+=2}
fs.writeFileSync(out,Buffer.concat([B.subarray(0,o),Buffer.from(X2)]));console.log('soldier',n,'points',T.length/3,'triangles')}
if(process.argv[1].endsWith('bake-soldier.mjs')){fs.mkdirSync('gen',{recursive:true});bake('gen/soldier.bin');bake('gen/soldier-lo.bin',.0148)}
