// Soft sculpting. A body is a list of fat lines and blobs that melt into each other;
// this file turns that list into a smooth skin with bone weights.
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}
// o: {a,b,ra:[rx,ry,(rz)],rb,bn,tag,k,rot,m}. a==b makes a blob whose long axis is tilted by rot.
export function shape(o){const a=o.a,b=o.b||o.a;let u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const L=Math.hypot(u[0],u[1],u[2]);
 if(L<1e-6){const r=o.rot||0;u=[0,Math.sin(r),Math.cos(r)]}else u=[u[0]/L,u[1]/L,u[2]/L];
 const e1=unit(Math.abs(u[0])<.9?[1-u[0]*u[0],-u[0]*u[1],-u[0]*u[2]]:[-u[1]*u[0],1-u[1]*u[1],-u[1]*u[2]]),e2=cross(u,e1),ra=o.ra,rb=o.rb||o.ra;
 return{a,b,u,e1,e2,L,ra,rb,ca:ra[2]??Math.min(ra[0],ra[1]),cb:rb[2]??Math.min(rb[0],rb[1]),bn:o.bn??0,tag:o.tag||'',k:o.k||1}}
let TT=0 // how far along the line the nearest point was
export function dist(s,x,y,z){const a=s.a,u=s.u,dx=x-a[0],dy=y-a[1],dz=z-a[2];let t=s.L>0?(dx*u[0]+dy*u[1]+dz*u[2])/s.L:0;t=t<0?0:t>1?1:t;TT=t;
 const m=t*s.L,cx=dx-u[0]*m,cy=dy-u[1]*m,cz=dz-u[2]*m,e1=s.e1,e2=s.e2,qx=cx*e1[0]+cy*e1[1]+cz*e1[2],qy=cx*e2[0]+cy*e2[1]+cz*e2[2],qa=cx*u[0]+cy*u[1]+cz*u[2];
 const rx=s.ra[0]+(s.rb[0]-s.ra[0])*t,ry=s.ra[1]+(s.rb[1]-s.ra[1])*t,rc=s.ca+(s.cb-s.ca)*t;
 return(Math.sqrt(qx*qx/(rx*rx)+qy*qy/(ry*ry)+qa*qa/(rc*rc))-1)*Math.min(rx,ry,rc)}
// box=[x0,y0,z0,x1,y1,z1], h=cell size, k=how tightly shapes melt together (bigger is tighter)
export function* skinGen(P,box,h,k){let ct=0;const[x0,y0,z0,x1,y1,z1]=box,nx=Math.ceil((x1-x0)/h),ny=Math.ceil((y1-y0)/h),nz=Math.ceil((z1-z0)/h),sx=nx+1,sy=ny+1,sxy=sx*sy,g=new Float32Array(sxy*(nz+1));
 for(const p of P){const kk=k*p.k,rm=Math.min(p.ra[0],p.ra[1],p.ca,p.rb[0],p.rb[1],p.cb),rM=Math.max(p.ra[0],p.ra[1],p.ca,p.rb[0],p.rb[1],p.cb),e=rM*(1+Math.min(4.5/(kk*rm),3.5)),a=p.a,b=p.b;
  const i0=Math.max(0,Math.floor((Math.min(a[0],b[0])-e-x0)/h)),i1=Math.min(nx,Math.ceil((Math.max(a[0],b[0])+e-x0)/h)),j0=Math.max(0,Math.floor((Math.min(a[1],b[1])-e-y0)/h)),j1=Math.min(ny,Math.ceil((Math.max(a[1],b[1])+e-y0)/h)),k0=Math.max(0,Math.floor((Math.min(a[2],b[2])-e-z0)/h)),k1=Math.min(nz,Math.ceil((Math.max(a[2],b[2])+e-z0)/h));
  for(let c=k0;c<=k1;c++)for(let j=j0;j<=j1;j++){if((ct+=i1-i0)>2500){ct=0;yield}let q=i0+j*sx+c*sxy;const y=y0+j*h,z=z0+c*h;for(let i=i0;i<=i1;i++,q++){const d=dist(p,x0+i*h,y,z)*kk;if(d<5)g[q]+=Math.exp(-d)}}}
 for(let i=0;i<g.length;i++){g[i]=g[i]>1e-7?-Math.log(g[i])/k:.6;if(i%20000==0)yield}
 // one point in every cell the skin passes through
 const vi=new Int32Array(nx*ny*nz).fill(-1),pos=[],off=[0,1,sx,sx+1,sxy,sxy+1,sxy+sx,sxy+sx+1],ED=[0,1,2,3,4,5,6,7,0,2,1,3,4,6,5,7,0,4,1,5,2,6,3,7],v=new Float32Array(8);
 for(let c=0;c<nz;c++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(++ct>6000){ct=0;yield}const q=i+j*sx+c*sxy;let m=0;for(let n=0;n<8;n++){v[n]=g[q+off[n]];if(v[n]<0)m|=1<<n}if(m==0||m==255)continue;let px=0,py=0,pz=0,cn=0;
  for(let e=0;e<24;e+=2){const A=ED[e],B=ED[e+1],fa=v[A],fb=v[B];if((fa<0)==(fb<0))continue;const t=fa/(fa-fb);px+=(A&1)+((B&1)-(A&1))*t;py+=((A>>1)&1)+(((B>>1)&1)-((A>>1)&1))*t;pz+=((A>>2)&1)+(((B>>2)&1)-((A>>2)&1))*t;cn++}
  vi[i+j*nx+c*nx*ny]=pos.length/3;pos.push(x0+(i+px/cn)*h,y0+(j+py/cn)*h,z0+(c+pz/cn)*h)}
 // smooth normals straight from the soft shapes
 const sm=(x,y,z)=>{let fx=(x-x0)/h,fy=(y-y0)/h,fz=(z-z0)/h;fx=fx<0?0:fx>nx-.001?nx-.001:fx;fy=fy<0?0:fy>ny-.001?ny-.001:fy;fz=fz<0?0:fz>nz-.001?nz-.001:fz;const i=fx|0,j=fy|0,c=fz|0,q=i+j*sx+c*sxy;fx-=i;fy-=j;fz-=c;
  const a=g[q]+(g[q+1]-g[q])*fx,b=g[q+sx]+(g[q+sx+1]-g[q+sx])*fx,d=g[q+sxy]+(g[q+sxy+1]-g[q+sxy])*fx,e=g[q+sxy+sx]+(g[q+sxy+sx+1]-g[q+sxy+sx])*fx;return(a+(b-a)*fy)*(1-fz)+(d+(e-d)*fy)*fz};
 const n=pos.length/3,nor=new Float32Array(n*3);for(let i=0;i<n;i++){if(i%1200==0)yield;const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],e=h*.9,ax=sm(x+e,y,z)-sm(x-e,y,z),ay=sm(x,y+e,z)-sm(x,y-e,z),az=sm(x,y,z+e)-sm(x,y,z-e),l=Math.hypot(ax,ay,az)||1;nor[i*3]=ax/l;nor[i*3+1]=ay/l;nor[i*3+2]=az/l}
 const idx=[],quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;if(flip)idx.push(a,c,b,a,d,c);else idx.push(a,b,c,a,c,d)},C=(i,j,c)=>vi[i+j*nx+c*nx*ny];
 for(let c=0;c<=nz;c++)for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){if(++ct>9000){ct=0;yield}const q=i+j*sx+c*sxy,s=g[q]<0;
  if(i<nx&&j>0&&c>0&&j<ny&&c<nz&&s!=(g[q+1]<0))quad(C(i,j-1,c-1),C(i,j,c-1),C(i,j,c),C(i,j-1,c),s);
  if(j<ny&&i>0&&c>0&&i<nx&&c<nz&&s!=(g[q+sx]<0))quad(C(i-1,j,c-1),C(i-1,j,c),C(i,j,c),C(i,j,c-1),s);
  if(c<nz&&i>0&&j>0&&i<nx&&j<ny&&s!=(g[q+sxy]<0))quad(C(i-1,j-1,c),C(i,j-1,c),C(i,j,c),C(i-1,j,c),s)}
 // relax the skin a little so no grid steps show, then take normals from the finished surface
 yield;const Q=new Float32Array(pos),acc=new Float32Array(n*4);for(let t=0;t<idx.length;t+=3)for(let e=0;e<3;e++){const a=idx[t+e],b=idx[t+(e+1)%3];acc[a*4]+=Q[b*3];acc[a*4+1]+=Q[b*3+1];acc[a*4+2]+=Q[b*3+2];acc[a*4+3]++;acc[b*4]+=Q[a*3];acc[b*4+1]+=Q[a*3+1];acc[b*4+2]+=Q[a*3+2];acc[b*4+3]++}
 for(let i=0;i<n;i++){const c=acc[i*4+3];if(c)for(let e=0;e<3;e++)Q[i*3+e]=Q[i*3+e]*.45+acc[i*4+e]/c*.55}
 yield;const gn=new Float32Array(n*3);for(let t=0;t<idx.length;t+=3){const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3,ux=Q[b]-Q[a],uy=Q[b+1]-Q[a+1],uz=Q[b+2]-Q[a+2],vx=Q[c]-Q[a],vy=Q[c+1]-Q[a+1],vz=Q[c+2]-Q[a+2];let fx=uy*vz-uz*vy,fy=uz*vx-ux*vz,fz=ux*vy-uy*vx;
  if(fx*(nor[a]+nor[b]+nor[c])+fy*(nor[a+1]+nor[b+1]+nor[c+1])+fz*(nor[a+2]+nor[b+2]+nor[c+2])<0){const q=idx[t+1];idx[t+1]=idx[t+2];idx[t+2]=q;fx=-fx;fy=-fy;fz=-fz}for(const q of[a,b,c]){gn[q]+=fx;gn[q+1]+=fy;gn[q+2]+=fz}}
 for(let i=0;i<n;i++){const x=gn[i*3]+nor[i*3]*1e-6,y=gn[i*3+1]+nor[i*3+1]*1e-6,z=gn[i*3+2]+nor[i*3+2]*1e-6,l=Math.hypot(x,y,z)||1;nor[i*3]=x/l;nor[i*3+1]=y/l;nor[i*3+2]=z/l}
 return{pos:Q,nor,idx,n}}
// which bones move each point, and which named parts it belongs to
export function* weighGen(P,M,k,each){const{pos,n}=M,si=new Uint16Array(n*4),sw=new Float32Array(n*4),bw=new Float32Array(32),tg={};
 for(let i=0;i<n;i++){if(i%250==0)yield;const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];bw.fill(0);for(const t in tg)tg[t]=0;let tot=0;
  for(const p of P){const d=dist(p,x,y,z)*k*p.k;if(d>6)continue;const w=Math.exp(-d),b=p.bn;tot+=w;if(p.tag)tg[p.tag]=(tg[p.tag]||0)+w;
   if(typeof b=='number')bw[b]+=w;else if(Array.isArray(b))for(const[q,f]of b)bw[q]+=w*f;else{let f=(TT-b.t0)/(b.t1-b.t0);f=f<0?0:f>1?1:f;f=f*f*(3-2*f);bw[b.a]+=w*(1-f);bw[b.b]+=w*f}}
  let s=0;for(let c=0;c<4;c++){let m=0;for(let q=1;q<32;q++)if(bw[q]>bw[m])m=q;si[i*4+c]=m;sw[i*4+c]=bw[m];s+=bw[m];bw[m]=-1}for(let c=0;c<4;c++)sw[i*4+c]=Math.max(0,sw[i*4+c])/(s||1);
  if(each){for(const t in tg)tg[t]/=tot||1;each(i,x,y,z,tg)}}
 return{si,sw}}

// big models are carved a few milliseconds at a time, so the game never stops to wait for one
export const fin=g=>{let r;do r=g.next();while(!r.done);return r.value}
export const skinOf=(...a)=>fin(skinGen(...a)),weigh=(...a)=>fin(weighGen(...a))
const Qj=[],asked=new Set();export const later=(key,gen)=>{if(asked.has(key))return;asked.add(key);Qj.push(gen)}
let cur=null;export function pump(ms){if(!cur&&!Qj.length)return;const t=performance.now();while(performance.now()-t<ms){if(!cur){const g=Qj.shift();if(!g)return;cur=g()}try{if(cur.next().done)cur=null}catch(e){cur=null;console.error(e)}}}
export const busy=()=>Qj.length+(cur?1:0)
