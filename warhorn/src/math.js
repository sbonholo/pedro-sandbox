// tiny allocation-free math on flat arrays
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sat=x=>x<0?0:x>1?1:x;
export const ss=(a,b,x)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)};
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const angd=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
export const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const pick=a=>a[Math.random()*a.length|0];
export function qmul(o,oi,a,ai,b,bi){const ax=a[ai],ay=a[ai+1],az=a[ai+2],aw=a[ai+3],bx=b[bi],by=b[bi+1],bz=b[bi+2],bw=b[bi+3];
 o[oi]=ax*bw+aw*bx+ay*bz-az*by;o[oi+1]=ay*bw+aw*by+az*bx-ax*bz;o[oi+2]=az*bw+aw*bz+ax*by-ay*bx;o[oi+3]=aw*bw-ax*bx-ay*by-az*bz}
export function qinvmul(o,oi,a,ai,b,bi){const ax=-a[ai],ay=-a[ai+1],az=-a[ai+2],aw=a[ai+3],bx=b[bi],by=b[bi+1],bz=b[bi+2],bw=b[bi+3];
 o[oi]=ax*bw+aw*bx+ay*bz-az*by;o[oi+1]=ay*bw+aw*by+az*bx-ax*bz;o[oi+2]=az*bw+aw*bz+ax*by-ay*bx;o[oi+3]=aw*bw-ax*bx-ay*by-az*bz}
export function nlerp(o,oi,a,ai,b,bi,t){const d=a[ai]*b[bi]+a[ai+1]*b[bi+1]+a[ai+2]*b[bi+2]+a[ai+3]*b[bi+3],s=d<0?-t:t,u=1-t;
 const x=a[ai]*u+b[bi]*s,y=a[ai+1]*u+b[bi+1]*s,z=a[ai+2]*u+b[bi+2]*s,w=a[ai+3]*u+b[bi+3]*s,l=1/(Math.sqrt(x*x+y*y+z*z+w*w)||1);o[oi]=x*l;o[oi+1]=y*l;o[oi+2]=z*l;o[oi+3]=w*l}
export function qrot(o,oi,q,qi,x,y,z){const a=q[qi],b=q[qi+1],c=q[qi+2],w=q[qi+3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);
 o[oi]=x+w*tx+b*tz-c*ty;o[oi+1]=y+w*ty+c*tx-a*tz;o[oi+2]=z+w*tz+a*ty-b*tx}
export function qaxis(o,oi,x,y,z,a){const s=Math.sin(a/2);o[oi]=x*s;o[oi+1]=y*s;o[oi+2]=z*s;o[oi+3]=Math.cos(a/2)}
// shortest rotation taking (unnormalised) a to b
export function qfromto(o,oi,ax,ay,az,bx,by,bz){let l=1/(Math.hypot(ax,ay,az)||1);ax*=l;ay*=l;az*=l;l=1/(Math.hypot(bx,by,bz)||1);bx*=l;by*=l;bz*=l;
 let w=1+ax*bx+ay*by+az*bz,x,y,z;if(w<1e-4){w=0;if(Math.abs(ax)>.6){x=-ay;y=ax;z=0}else{x=0;y=-az;z=ay}}else{x=ay*bz-az*by;y=az*bx-ax*bz;z=ax*by-ay*bx}
 l=1/Math.sqrt(x*x+y*y+z*z+w*w);o[oi]=x*l;o[oi+1]=y*l;o[oi+2]=z*l;o[oi+3]=w*l}
// rotation whose local Y is (yx..) and local Z is as close as possible to (zx..)
export function qbasis(o,oi,yx,yy,yz,zx,zy,zz){let l=1/(Math.hypot(yx,yy,yz)||1);yx*=l;yy*=l;yz*=l;let xx=yy*zz-yz*zy,xy=yz*zx-yx*zz,xz=yx*zy-yy*zx;l=Math.hypot(xx,xy,xz);
 if(l<1e-4){xx=1;xy=0;xz=0;const d=xx*yx;xx-=yx*d;xy-=yy*d;xz-=yz*d;l=Math.hypot(xx,xy,xz)||1}l=1/l;xx*=l;xy*=l;xz*=l;zx=xy*yz-xz*yy;zy=xz*yx-xx*yz;zz=xx*yy-xy*yx;
 const t=xx+yy+zz;let x,y,z,w,s;if(t>0){s=.5/Math.sqrt(t+1);w=.25/s;x=(yz-zy)*s;y=(zx-xz)*s;z=(xy-yx)*s}
 else if(xx>yy&&xx>zz){s=2*Math.sqrt(1+xx-yy-zz);w=(yz-zy)/s;x=.25*s;y=(yx+xy)/s;z=(zx+xz)/s}
 else if(yy>zz){s=2*Math.sqrt(1+yy-xx-zz);w=(zx-xz)/s;x=(yx+xy)/s;y=.25*s;z=(zy+yz)/s}
 else{s=2*Math.sqrt(1+zz-xx-yy);w=(xy-yx)/s;x=(zx+xz)/s;y=(zy+yz)/s;z=.25*s}
 o[oi]=x;o[oi+1]=y;o[oi+2]=z;o[oi+3]=w}
