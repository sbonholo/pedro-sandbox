// What is solid on a map: walking and bumping into things, bullets hitting things, who can see whom, and finding a way
// through the streets. Plain numbers only (no drawing), so the same file can run on a game server.
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const STEP=.32;      // the tallest thing you can walk up without jumping (a kerb)
export class Level{constructor(M){this.M=M;this.col=M.col;const NX=this.NX=Math.ceil((M.bounds.x1-M.bounds.x0)*2)+1,NZ=this.NZ=Math.ceil((M.bounds.z1-M.bounds.z0)*2)+1;
  // half-metre grids: where you cannot walk, what blocks the view of someone standing (hi) and of someone crouching (lo)
  this.blocked=new Uint8Array(NX*NZ);this.hi=new Uint8Array(NX*NZ);this.lo=new Uint8Array(NX*NZ);
  const inside=(c,x,z,g)=>c.r?Math.hypot(x-c.x,z-c.z)<c.r+g:x>c.x0-g&&x<c.x1+g&&z>c.z0-g&&z<c.z1+g;
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=i*.5,z=j*.5,k=j*NX+i;if(x<.5||z<.5||x>M.bounds.x1-.5||z>M.bounds.z1-.5){this.blocked[k]=this.hi[k]=this.lo[k]=1;continue}
   for(const c of this.col){if(c.y0>1.7)continue;if(c.y1>.3&&inside(c,x,z,.36))this.blocked[k]=1;if(c.y1>=1.45&&inside(c,x,z,.05)&&(c.r?c.r>.4:1))this.hi[k]=1;if(c.y1>=.85&&inside(c,x,z,.05)&&(c.r?c.r>.4:1))this.lo[k]=1}}
  this.g=new Float32Array(NX*NZ);this.from=new Int32Array(NX*NZ);this.stamp=new Int32Array(NX*NZ);this.st=0}
 // height of the floor under a point, for somebody whose feet are at height feet
 ground(x,z,feet){let g=0;for(const c of this.col){if(c.y0>.5||c.y1>feet+STEP||c.y1<=g)continue;if(c.r?Math.hypot(x-c.x,z-c.z)<c.r+.12:x>c.x0-.12&&x<c.x1+.12&&z>c.z0-.12&&z<c.z1+.12)g=c.y1}return g}
 // push a round body (radius r, feet at height feet, h tall) out of everything solid. o: {x,z}
 push(o,r,feet,h){for(let k=0;k<2;k++)for(const c of this.col){if(c.y1<=feet+STEP||c.y0>=feet+h)continue;
   if(c.r){const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz),m=c.r+r;if(d<m){if(d>1e-5){o.x=c.x+dx/d*m;o.z=c.z+dz/d*m}else o.x+=m}continue}
   const nx=clamp(o.x,c.x0,c.x1),nz=clamp(o.z,c.z0,c.z1),dx=o.x-nx,dz=o.z-nz,d=dx*dx+dz*dz;if(d>=r*r)continue;
   if(d>1e-8){const l=Math.sqrt(d);o.x=nx+dx/l*r;o.z=nz+dz/l*r}else{const a=[[o.x-c.x0,-1,0],[c.x1-o.x,1,0],[o.z-c.z0,0,-1],[c.z1-o.z,0,1]].sort((p,q)=>p[0]-q[0])[0];o.x+=a[1]*(a[0]+r);o.z+=a[2]*(a[0]+r)}}
  const b=this.M.bounds;o.x=clamp(o.x,b.x0+.5,b.x1-.5);o.z=clamp(o.z,b.z0+.5,b.z1-.5)}
 // a straight line through the world (a bullet): returns how far it gets, what it hit and which way that surface faces
 ray(ox,oy,oz,dx,dy,dz,max,out={}){let t=max,m=null,nx=0,ny=1,nz=0;
  if(dy<-1e-6){const tg=-oy/dy;if(tg<t){t=tg;m='ground';nx=0;ny=1;nz=0}}
  for(const c of this.col){if(c.r){ // an upright cylinder
    const fx=ox-c.x,fz=oz-c.z,a=dx*dx+dz*dz,b=fx*dx+fz*dz,cc=fx*fx+fz*fz-c.r*c.r;if(a>1e-9){const disc=b*b-a*cc;if(disc>0){const tt=(-b-Math.sqrt(disc))/a;if(tt>0&&tt<t){const y=oy+dy*tt;if(y>=c.y0&&y<=c.y1){t=tt;m=c.m;nx=(fx+dx*tt)/c.r;ny=0;nz=(fz+dz*tt)/c.r}}}}
    if(dy<-1e-6&&oy>c.y1){const tt=(c.y1-oy)/dy;if(tt<t&&Math.hypot(fx+dx*tt,fz+dz*tt)<c.r){t=tt;m=c.m;nx=0;ny=1;nz=0}}continue}
   let t0=0,t1=t,ax=-1,sg=0;
   if(Math.abs(dx)<1e-9){if(ox<c.x0||ox>c.x1)continue}else{let a=(c.x0-ox)/dx,b=(c.x1-ox)/dx,s=-1;if(a>b){[a,b]=[b,a];s=1}if(a>t0){t0=a;ax=0;sg=s}if(b<t1)t1=b;if(t0>t1)continue}
   if(Math.abs(dy)<1e-9){if(oy<c.y0||oy>c.y1)continue}else{let a=(c.y0-oy)/dy,b=(c.y1-oy)/dy,s=-1;if(a>b){[a,b]=[b,a];s=1}if(a>t0){t0=a;ax=1;sg=s}if(b<t1)t1=b;if(t0>t1)continue}
   if(Math.abs(dz)<1e-9){if(oz<c.z0||oz>c.z1)continue}else{let a=(c.z0-oz)/dz,b=(c.z1-oz)/dz,s=-1;if(a>b){[a,b]=[b,a];s=1}if(a>t0){t0=a;ax=2;sg=s}if(b<t1)t1=b;if(t0>t1)continue}
   if(ax<0||t0>=t)continue;t=t0;m=c.m;nx=ax==0?sg:0;ny=ax==1?sg:0;nz=ax==2?sg:0}
  out.t=t;out.m=m;out.nx=nx;out.ny=ny;out.nz=nz;return out}
 // can a person at a see a person at b? low: one of them is crouching (lower things then block the view)
 los(ax,az,bx,bz,low){const G=low?this.lo:this.hi,NX=this.NX,d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.24);if(!n)return true;const sx=(bx-ax)/n*2,sz=(bz-az)/n*2;let x=ax*2,z=az*2;
  for(let i=1;i<n;i++){x+=sx;z+=sz;if(i>1&&i<n-1&&G[Math.round(z)*NX+Math.round(x)])return false}return true}
 free(x,z){const i=Math.round(x*2),j=Math.round(z*2);return i>=0&&j>=0&&i<this.NX&&j<this.NZ&&!this.blocked[j*this.NX+i]}
 // can you walk in a straight line from a to b?
 clear(ax,az,bx,bz){const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.22);for(let i=1;i<=n;i++){const t=i/n;if(!this.free(ax+(bx-ax)*t,az+(bz-az)*t))return false}return true}
 snap(x,z){const NX=this.NX,NZ=this.NZ,i=clamp(Math.round(x*2),0,NX-1),j=clamp(Math.round(z*2),0,NZ-1);if(!this.blocked[j*NX+i])return j*NX+i;let b=-1,bd=1e9;for(let r=1;r<8;r++){for(let a=-r;a<=r;a++)for(let c=-r;c<=r;c++){const p=i+a,q=j+c;if(p<0||q<0||p>=NX||q>=NZ||this.blocked[q*NX+p])continue;const d=(p*.5-x)**2+(q*.5-z)**2;if(d<bd){bd=d;b=q*NX+p}}if(b>=0)break}return b}
 // shortest way from a to b as a list of points (A* on the grid, then corners cut where you can walk straight)
 path(ax,az,bx,bz){const NX=this.NX,NZ=this.NZ,s=this.snap(ax,az),e=this.snap(bx,bz);if(s<0||e<0)return null;if(s==e)return[[bx,bz]];const g=this.g,from=this.from,stamp=this.stamp,st=++this.st,bl=this.blocked;g[s]=0;stamp[s]=st;from[s]=-1;const h=[[0,s]],ex=e%NX,ez=e/NX|0;
  const up=v=>{h.push(v);let i=h.length-1;while(i){const p=(i-1)>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p}},pop=()=>{const r=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){let a=i*2+1;if(a>=h.length)break;if(a+1<h.length&&h[a+1][0]<h[a][0])a++;if(h[a][0]>=h[i][0])break;[h[a],h[i]]=[h[i],h[a]];i=a}}return r};
  let found=false;while(h.length){const[,n]=pop();if(n==e){found=true;break}const x=n%NX,z=n/NX|0;for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){if(!dx&&!dz)continue;const X=x+dx,Z=z+dz;if(X<0||Z<0||X>=NX||Z>=NZ)continue;const m=Z*NX+X;if(bl[m])continue;if(dx&&dz&&(bl[z*NX+X]||bl[Z*NX+x]))continue;
    const c=g[n]+(dx&&dz?1.414:1);if(stamp[m]!=st||c<g[m]-1e-4){g[m]=c;stamp[m]=st;from[m]=n;up([c+Math.hypot(X-ex,Z-ez),m])}}}
  if(!found)return null;const raw=[];for(let n=e;n>=0&&n!=s;n=from[n])raw.push([n%NX*.5,(n/NX|0)*.5]);raw.reverse();
  const out=[];let cx=ax,cz=az,i=0;while(i<raw.length){let j=Math.min(raw.length-1,i+14);while(j>i&&!this.clear(cx,cz,raw[j][0],raw[j][1]))j--;out.push(raw[j]);cx=raw[j][0];cz=raw[j][1];i=j+1}
  if(this.free(bx,bz))out[out.length-1]=[bx,bz];return out}
 // a random place you can stand, inside a box
 spot(x0,z0,x1,z1,rnd){for(let i=0;i<30;i++){const x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0);if(this.free(x,z))return[x,z]}return[(x0+x1)/2,(z0+z1)/2]}}
