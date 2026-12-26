// Sculpting: soft shapes (capsules, ellipsoids, rounded boxes) are blended into one smooth skin, then turned into
// triangles. Each point remembers what it is made of, how shaded it is, and which two bones move it.
// Used for the operators and for the first-person hands. Format of the output is read by src/soldier.js (loadSculpt).
export function shapes(){const P=[];return{P,
 cap:(b,a,c,r1,r2=r1,k=.03,m=1)=>P.push({t:0,b,a,c,r1,r2,k,m}),
 ell:(b,c,r,k=.02,m=1)=>P.push({t:1,b,c,r,k,m}),
 box:(b,c,r,rad,k=.01,m=2)=>P.push({t:2,b,c,r,rad,k,m})}}
// P: shapes. bounds: [x0,y0,z0,x1,y1,z1]. h: size of one grid step (smaller = finer). NB: number of bones (1 = not skinned).
export function sculpt(P,[x0,y0,z0,x1,y1,z1],h,NB=1){const N=P.length,D=new Float64Array(N);
const dist=(p,x,y,z)=>{if(p.t==0){const bx=p.c[0]-p.a[0],by=p.c[1]-p.a[1],bz=p.c[2]-p.a[2],ax=x-p.a[0],ay=y-p.a[1],az=z-p.a[2],bb=bx*bx+by*by+bz*bz;let t=bb?(ax*bx+ay*by+az*bz)/bb:0;t=t<0?0:t>1?1:t;return Math.hypot(ax-bx*t,ay-by*t,az-bz*t)-(p.r1+(p.r2-p.r1)*t)}
 if(p.t==1)return(Math.hypot((x-p.c[0])/p.r[0],(y-p.c[1])/p.r[1],(z-p.c[2])/p.r[2])-1)*Math.min(p.r[0],p.r[1],p.r[2]);
 const qx=Math.abs(x-p.c[0])-p.r[0],qy=Math.abs(y-p.c[1])-p.r[1],qz=Math.abs(z-p.c[2])-p.r[2];return Math.hypot(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0))+Math.min(Math.max(qx,qy,qz),0)-p.rad};
function sdf(x,y,z,fill){let d=9;for(let i=0;i<N;i++){const e=dist(P[i],x,y,z);if(fill)D[i]=e;const k=P[i].k,t=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-t*t*k*.25}return d}
const X2=[],nx=Math.ceil((x1-x0)/h),ny=Math.ceil((y1-y0)/h),nz=Math.ceil((z1-z0)/h),C=4,G=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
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
const sc=Math.max(1,h/.0116);
for(const[x,y,z]of V){const e=.003*Math.min(1,sc);let a=sdf(x+e,y,z)-sdf(x-e,y,z),b=sdf(x,y+e,z)-sdf(x,y-e,z),c=sdf(x,y,z+e)-sdf(x,y,z-e);const l=Math.hypot(a,b,c)||1;a/=l;b/=l;c/=l;
 const R=NB>1?[.012,.03,.07]:[.004,.01,.022];let ao=0;for(const s of R)ao+=Math.max(0,s-sdf(x+a*s,y+b*s,z+c*s))/s;ao=1-Math.min(1,ao/2.1);
 B.writeInt8(Math.round(a*127),o);B.writeInt8(Math.round(b*127),o+1);B.writeInt8(Math.round(c*127),o+2);B[o+3]=Math.round(255*ao);
 sdf(x,y,z,1);let mi=0;const W=new Float64Array(Math.max(NB,2));for(let i=0;i<N;i++){if(D[i]<D[mi])mi=i;W[P[i].b]=Math.max(W[P[i].b],Math.exp(-Math.max(0,D[i])*46))}B[o+4]=P[mi].m;
 let i1=0;for(let i=1;i<NB;i++)if(W[i]>W[i1])i1=i;let i2=i1?0:1;for(let i=0;i<NB;i++)if(i!==i1&&W[i]>W[i2])i2=i;
 let w=NB>1?W[i1]/(W[i1]+W[i2]):1;w=Math.min(1,.5+(w-.5)*1.15);B[o+5]=i1;B[o+6]=Math.min(254,Math.round(w*255));X2.push(NB>1?i2:0);o+=7}
if(o&1)o++;for(const t of T){B.writeUInt16LE(t,o);o+=2}
return{buf:Buffer.concat([B.subarray(0,o),Buffer.from(X2)]),points:n,tris:T.length/3}}
