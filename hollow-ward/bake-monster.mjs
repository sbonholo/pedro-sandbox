// Sculpts the monster from soft shapes, turns it into one smooth mesh and gives it a skeleton.
import fs from 'fs';
export const BONES=[ // name,parent,x,y,z
['hips',-1,0,1.14,0],['spine',0,0,1.3,-.01],['chest',1,0,1.58,-.03],['neck',2,0,1.9,.0],['head',3,0,2.03,.06],['jaw',4,0,2.06,.07],
['armL',2,.21,1.82,-.02],['foreL',6,.44,1.36,-.04],['handL',7,.6,.88,.02],['armR',2,-.21,1.82,-.02],['foreR',9,-.44,1.36,-.04],['handR',10,-.6,.88,.02],
['legL',0,.11,1.1,0],['shinL',12,.15,.6,.03],['footL',13,.16,.09,-.02],['legR',0,-.11,1.1,0],['shinR',15,-.15,.6,.03],['footR',16,-.16,.09,-.02]];
const P=[];const cap=(b,a,c,r1,r2,k=.05)=>P.push({b,a,c,r1,r2,k});
cap(0,[0,1.1,0],[0,1.2,-.01],.105,.085);cap(0,[-.09,1.12,0],[.09,1.12,0],.075,.075);
cap(1,[0,1.2,-.01],[0,1.42,-.02],.078,.1);cap(2,[0,1.45,-.02],[0,1.72,-.045],.115,.135,.07);cap(2,[-.07,1.6,-.01],[.07,1.6,-.01],.11,.11,.07);
cap(2,[-.19,1.83,-.03],[.19,1.83,-.03],.058,.058,.06);cap(2,[0,1.8,-.08],[0,1.45,-.12],.045,.03,.04);
cap(3,[0,1.84,-.03],[0,2.04,.04],.052,.046,.05);cap(3,[.05,1.84,0],[.02,2.02,.06],.016,.014,.02);cap(3,[-.05,1.84,0],[-.02,2.02,.06],.016,.014,.02);
cap(4,[0,2.12,.05],[0,2.27,-.01],.1,.118,.04);cap(4,[0,2.17,.09],[0,2.09,.12],.08,.062,.04);cap(4,[-.06,2.13,.125],[.06,2.13,.125],.03,.03,.045);cap(4,[-.05,2.205,.122],[.05,2.205,.122],.027,.027,.06);
cap(5,[.066,2.06,.07],[.045,1.93,.125],.026,.026,.025);cap(5,[-.066,2.06,.07],[-.045,1.93,.125],.026,.026,.025);cap(5,[-.04,1.915,.14],[.04,1.915,.14],.029,.029,.025);
for(const s of[1,-1]){const A=s>0?6:9,L=s>0?12:15;
cap(A,[s*.21,1.82,-.02],[s*.33,1.6,-.03],.05,.044);cap(A,[s*.33,1.6,-.03],[s*.44,1.36,-.04],.044,.032);cap(A+1,[s*.44,1.36,-.04],[s*.5,1.18,-.02],.034,.04);cap(A+1,[s*.5,1.18,-.02],[s*.6,.88,.02],.04,.023);
cap(A+2,[s*.6,.88,.02],[s*.635,.77,.035],.03,.036,.03);
[[-.035,.045,.23],[-.012,.055,.29],[.014,.045,.28],[.036,.03,.22]].forEach(([dx,dz,l],i)=>{const x=s*(.635)+s*dx*.4,z=.035+(i-1.5)*.024;const kx=x+s*(.02+dx*.4),ky=.77-l*.5;cap(A+2,[x,.765,z],[kx,ky,z+.02],.0135,.012,.016);cap(A+2,[kx,ky,z+.02],[kx-s*.012,.77-l,z+.008],.012,.005,.01)});
cap(A+2,[s*.61,.83,.05],[s*.585,.72,.085],.014,.007,.016);
cap(L,[s*.1,1.1,0],[s*.14,.8,.025],.078,.056);cap(L,[s*.14,.8,.025],[s*.15,.6,.03],.056,.042);cap(L+1,[s*.15,.6,.035],[s*.155,.42,-.01],.044,.046);cap(L+1,[s*.155,.42,-.01],[s*.16,.09,-.02],.046,.026);
cap(L+2,[s*.16,.06,-.05],[s*.165,.035,.13],.032,.026,.03);for(let i=0;i<4;i++)cap(L+2,[s*(.14+i*.017),.03,.12],[s*(.132+i*.024),.018,.2-Math.abs(i-1)*.012],.015,.008,.012)}
const N=P.length,D=new Float64Array(N);
const seg=(p,x,y,z)=>{const bx=p.c[0]-p.a[0],by=p.c[1]-p.a[1],bz=p.c[2]-p.a[2],ax=x-p.a[0],ay=y-p.a[1],az=z-p.a[2];let h=(ax*bx+ay*by+az*bz)/(bx*bx+by*by+bz*bz);h=h<0?0:h>1?1:h;return Math.hypot(ax-bx*h,ay-by*h,az-bz*h)-(p.r1+(p.r2-p.r1)*h)};
const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{const a=(x-cx)/rx,b=(y-cy)/ry,c=(z-cz)/rz;return (Math.hypot(a,b,c)-1)*Math.min(rx,ry,rz)};
const smax=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25};
function sdf(x,y,z,fill){let d=9;for(let i=0;i<N;i++){const e=seg(P[i],x,y,z);if(fill)D[i]=e;const k=P[i].k,h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}
 // ribs, spine, sinew
 const ax=Math.abs(x);if(y>1.3&&y<1.8&&z>-.09)d+=.0065*Math.sin((y+ax*.55)*118)*Math.min(1,(y-1.3)*8,(1.8-y)*8)*Math.min(1,ax*18);
 if(z<-.06&&y>1.15&&y<1.95&&ax<.05)d-=.012*Math.max(0,Math.sin(y*82))*(1-ax/.05);
 d+=.0028*Math.sin(x*61+y*23)*Math.sin(y*47+z*30)*Math.sin(z*71-x*19);
 let m=ell(x,y,z,0,2.015,.165,.05,.078,.085);d=smax(d,-m,.012);
 for(const s of[1,-1])d=smax(d,-ell(x,y,z,s*.047,2.168,.158,.031,.026,.034),.012);
 for(const s of[1,-1])d=smax(d,-ell(x,y,z,s*.012,2.118,.165,.007,.013,.02),.006);
 return d}
const dark=(x,y,z)=>{const m=ell(x,y,z,0,2.015,.165,.05,.078,.085),e=Math.min(ell(x,y,z,.047,2.168,.158,.031,.026,.034),ell(x,y,z,-.047,2.168,.158,.031,.026,.034));return Math.min(1,Math.max(0,1-Math.min(m,e)/.02))};
export function bake(out){
const h=.0155,x0=-.8,y0=-.03,z0=-.24,nx=104,ny=162,nz=32;const G=new Float32Array(nx*ny*nz);const id=(i,j,k)=>i+nx*(j+ny*k);
for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)G[id(i,j,k)]=sdf(x0+i*h,y0+j*h,z0+k*h);
const vi=new Int32Array(nx*ny*nz).fill(-1),V=[],T=[];
for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let n=0,X=0,Y=0,Z=0;const g=(a,b,c)=>G[id(i+a,j+b,k+c)];
 for(const[a,b,c,d,e,f]of[[0,0,0,1,0,0],[0,1,0,1,1,0],[0,0,1,1,0,1],[0,1,1,1,1,1],[0,0,0,0,1,0],[1,0,0,1,1,0],[0,0,1,0,1,1],[1,0,1,1,1,1],[0,0,0,0,0,1],[1,0,0,1,0,1],[0,1,0,0,1,1],[1,1,0,1,1,1]]){const p=g(a,b,c),q=g(d,e,f);if((p<0)!==(q<0)){const t=p/(p-q);X+=a+(d-a)*t;Y+=b+(e-b)*t;Z+=c+(f-c)*t;n++}}
 if(n){vi[id(i,j,k)]=V.length;V.push([x0+(i+X/n)*h,y0+(j+Y/n)*h,z0+(k+Z/n)*h])}}
const q=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?T.push(a,b,c,a,c,d):T.push(a,c,b,a,d,c)};
for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=G[id(i,j,k)]<0;
 if(s!==(G[id(i+1,j,k)]<0))q(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],s);
 if(s!==(G[id(i,j+1,k)]<0))q(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],s);
 if(s!==(G[id(i,j,k+1)]<0))q(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],s)}
const n=V.length,B=Buffer.alloc(8+n*13+T.length*2+1);B.writeUInt32LE(n,0);B.writeUInt32LE(T.length,4);let o=8;
for(const v of V){B.writeInt16LE(Math.round(v[0]*8000),o);B.writeInt16LE(Math.round(v[1]*8000),o+2);B.writeInt16LE(Math.round(v[2]*8000),o+4);o+=6}
for(const[x,y,z]of V){const e=.004;let a=sdf(x+e,y,z)-sdf(x-e,y,z),b=sdf(x,y+e,z)-sdf(x,y-e,z),c=sdf(x,y,z+e)-sdf(x,y,z-e);const l=Math.hypot(a,b,c)||1;a/=l;b/=l;c/=l;
 let ao=0;for(const s of[.02,.045,.09])ao+=Math.max(0,s-sdf(x+a*s,y+b*s,z+c*s))/s;ao=1-Math.min(1,ao/2.1);
 B.writeInt8(Math.round(a*127),o);B.writeInt8(Math.round(b*127),o+1);B.writeInt8(Math.round(c*127),o+2);B.writeUInt8(Math.round(255*ao),o+3);B.writeUInt8(Math.round(255*dark(x,y,z)),o+4);
 sdf(x,y,z,1);const W=new Float64Array(18);for(let i=0;i<N;i++)W[P[i].b]=Math.max(W[P[i].b],Math.exp(-Math.max(0,D[i])*46));
 let i1=0;for(let i=1;i<18;i++)if(W[i]>W[i1])i1=i;let i2=i1?0:1;for(let i=0;i<18;i++)if(i!==i1&&W[i]>W[i2])i2=i;
 let w=W[i1]/(W[i1]+W[i2]);w=Math.min(1,.5+(w-.5)*1.15);B[o+5]=i1;B[o+6]=Math.round(w*255);o+=7;X2.push(i2)}
if(o&1)o++;const io=o;for(const t of T){B.writeUInt16LE(t,o);o+=2}
fs.writeFileSync(out,Buffer.concat([B.subarray(0,o),Buffer.from(X2)]));console.log('monster',n,'verts',T.length/3,'tris',io)}
const X2=[];
if(process.argv[1].endsWith('bake-monster.mjs')){fs.mkdirSync('gen',{recursive:true});bake('gen/monster.bin')}
