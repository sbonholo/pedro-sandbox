import {H,CL} from './data.js';
import {clamp,lerp,sat,ss,damp,angd,qmul,qinvmul,nlerp,qrot,qaxis,qfromto,qbasis} from './math.js';
export const NB=29,TW=96,ROWS=208;
export const PAR=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,15,0,17,18,19];
const HPAR=[-1,0,1,2,22,4,0,6,7,8,0,10,11,12,22,14,15,16,22,18,19,20,0];
export const tex=new Float32Array(TW*ROWS*4);
let P,OFF,HP,HO,gR,gL,qSw=new Float32Array(4),qGL=new Float32Array(4);
const T=new Float32Array(64),t3=new Float32Array(3),tq=new Float32Array(16);
export function initRig(){P=H.P;OFF=P.map((p,i)=>i?p.map((v,k)=>v-P[PAR[i]][k]):p);HP=H.HP;HO=HP.map((p,i)=>i?p.map((v,k)=>v-HP[HPAR[i]][k]):p);gR=H.gR;gL=H.gL;
 // blade direction in the closed fist: thumb side, leaning toward the knuckles
 const b=[0,1,2].map(k=>gR.t[k]*.86+gR.d[k]*.5);qbasis(qSw,0,b[0],b[1],b[2],gR.n[0],gR.n[1],gR.n[2])}
const pose=()=>({q:new Float32Array(84),h:new Float32Array(3)});
const A=pose(),B=pose(),C=pose();
function sample(o,c,f){const n=c.n;let i,j,t;
 if(c.pp){const L=2*(n-1);f=((f%L)+L)%L;if(f>n-1)f=L-f;i=Math.min(f|0,n-1);j=Math.min(i+1,n-1);t=f-i}
 else if(c.loop){f=((f%n)+n)%n;i=f|0;j=(i+1)%n;t=f-i}else{f=clamp(f,0,n-1);i=f|0;j=Math.min(i+1,n-1);t=f-i}
 const q=c.q,a=i*84,b=j*84;for(let k=0;k<84;k+=4)nlerp(o.q,k,q,a+k,q,b+k,t);for(let k=0;k<3;k++)o.h[k]=lerp(c.h[i*3+k],c.h[j*3+k],t)}
function mix(o,b,t){for(let k=0;k<84;k+=4)nlerp(o.q,k,o.q,k,b.q,k,t);for(let k=0;k<3;k++)o.h[k]=lerp(o.h[k],b.h[k],t)}
const cw=(o,i,p)=>{qmul(T,0,p.q,0,p.q,4);qmul(o,i,T,0,p.q,8)}; // chest rotation in character space
// overlay action b on o: legs by wl, upper body by w, keeping the action's true chest direction
function overlay(o,b,w,wl){cw(tq,0,o);cw(tq,4,b);nlerp(tq,8,tq,0,tq,4,w);for(let k=0;k<3;k++)o.h[k]=lerp(o.h[k],b.h[k],wl);
 nlerp(o.q,0,o.q,0,b.q,0,wl);nlerp(o.q,4,o.q,4,b.q,4,w);qmul(T,0,o.q,0,o.q,4);qinvmul(o.q,8,T,0,tq,8);
 for(let k=12;k<52;k+=4)nlerp(o.q,k,o.q,k,b.q,k,w);if(wl>0)for(let k=52;k<84;k+=4)nlerp(o.q,k,o.q,k,b.q,k,wl)}
export function newAnim(){return{ph:Math.random()*60,wq:new Float32Array(NB*4),wp:new Float32Array(NB*3),sc:new Float32Array(NB).fill(1),clip:null,ct:0,cr:1,cw:0,out:null,ot:0,ow:0,lower:0,block:0,draw:0,flT:0,flx:0,flz:0,legYaw:0,sway:new Float32Array(3),jolt:0,idle:'ready',arrow:0,pitch:0,ride:0,hs:null,lance:0,cheer:0}}
export function play(a,name,rate=1,from=0){if(a.clip){a.out=a.clip;a.ot=a.ct;a.ow=a.cw}a.clip=name;a.ct=from;a.cr=rate;a.cw=0}
export function stop(a){if(a.clip){a.out=a.clip;a.ot=a.ct;a.ow=a.cw;a.clip=null}}
function fk(a,x,y,z){const q=a.wq,p=a.wp;p[0]=x;p[1]=y;p[2]=z;for(let i=1;i<21;i++){const r=PAR[i],o=OFF[i];qrot(t3,0,q,r*4,o[0],o[1],o[2]);p[i*3]=p[r*3]+t3[0];p[i*3+1]=p[r*3+1]+t3[1];p[i*3+2]=p[r*3+2]+t3[2]}}
function fkFrom(a,l){const q=a.wq,p=a.wp;for(const i of l){const r=PAR[i],o=OFF[i];qrot(t3,0,q,r*4,o[0],o[1],o[2]);p[i*3]=p[r*3]+t3[0];p[i*3+1]=p[r*3+1]+t3[1];p[i*3+2]=p[r*3+2]+t3[2]}}
// two-bone reach: s=first bone index (upper arm / thigh). pole = bend direction
function ik(a,s,tx,ty,tz,px,py,pz,w){if(w<.01)return;const p=a.wp,q=a.wq,S=s*3,E=S+3,F=S+6;let L1=Math.hypot(p[E]-p[S],p[E+1]-p[S+1],p[E+2]-p[S+2]),L2=Math.hypot(p[F]-p[E],p[F+1]-p[E+1],p[F+2]-p[E+2]);
 tx=lerp(p[F],tx,w);ty=lerp(p[F+1],ty,w);tz=lerp(p[F+2],tz,w);let dx=tx-p[S],dy=ty-p[S+1],dz=tz-p[S+2],d=Math.hypot(dx,dy,dz);const m=(L1+L2)*.995;if(d>m){const k=m/d;dx*=k;dy*=k;dz*=k;d=m}
 const u=1/d;dx*=u;dy*=u;dz*=u;const c=(L1*L1+d*d-L2*L2)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-c*c));let k=px*dx+py*dy+pz*dz;px-=dx*k;py-=dy*k;pz-=dz*k;k=1/(Math.hypot(px,py,pz)||1);
 const ex=dx*c+px*k*h,ey=dy*c+py*k*h,ez=dz*c+pz*k*h,fx=dx*d,fy=dy*d,fz=dz*d;
 const ox=p[E]-p[S],oy=p[E+1]-p[S+1],oz=p[E+2]-p[S+2],o2x=p[F]-p[E],o2y=p[F+1]-p[E+1],o2z=p[F+2]-p[E+2];
 qfromto(T,8,ox,oy,oz,ex,ey,ez);qmul(T,12,T,8,q,s*4);for(let i=0;i<4;i++)q[s*4+i]=T[12+i];
 qfromto(T,8,o2x,o2y,o2z,fx-ex,fy-ey,fz-ez);qmul(T,12,T,8,q,s*4+4);for(let i=0;i<4;i++)q[s*4+4+i]=T[12+i];
 p[E]=p[S]+ex;p[E+1]=p[S+1]+ey;p[E+2]=p[S+2]+ez;p[F]=p[S]+fx;p[F+1]=p[S+1]+fy;p[F+2]=p[S+2]+fz}
const setq=(q,i,s,j=0)=>{q[i]=s[j];q[i+1]=s[j+1];q[i+2]=s[j+2];q[i+3]=s[j+3]};
const TX=new Float32Array(3);const loc=(a,yaw,x,y,z)=>{const c=Math.cos(yaw),s=Math.sin(yaw);TX[0]=x*c+z*s;TX[1]=y;TX[2]=-x*s+z*c};
// u: {x,y,z,yaw,vx,vz,a:anim,wep:'sword'|'spear'|'lance'|'bow',shield,alert}
export function evalMan(u,dt,time){const a=u.a,q=a.wq,p=a.wp;const c=Math.cos(u.yaw),s=Math.sin(u.yaw),mounted=a.hs!==null;
 let vf=u.vx*s+u.vz*c,vr=u.vx*c-u.vz*s,sp=Math.hypot(vf,vr);if(mounted)sp=0;
 // clip bookkeeping
 if(a.clip){const cl=CL[a.clip];a.ct+=dt*a.cr;if(!a.hold)a.cw=Math.min(1,a.cw+dt*8*Math.max(1,a.cr*.8));else a.cw=Math.min(1,a.cw+dt*7);if(a.ct>cl.dur-.22&&!a.hold)stop(a)}
 if(a.out){a.ow-=dt*4.5;a.ot+=dt*a.cr*.6;if(a.ow<=0)a.out=null}
 a.lower=damp(a.lower,u.alert?1:0,5,dt);a.block=damp(a.block,u.blocking?1:0,14,dt);a.jolt=damp(a.jolt,0,9,dt);a.cheer=damp(a.cheer,u.cheer?1:0,4,dt);
 // legs
 const idle=CL[u.crouch?'crouch':u.alert?(u.wep==='sword'?'guard':'ready'):'stand'];
 sample(A,idle,a.ph*11);
 if(sp>.15){let dir=Math.atan2(vr,vf),rev=1;if(Math.abs(dir)>1.9){dir=angd(Math.PI,dir);rev=-1}a.legYaw+=angd(a.legYaw,clamp(dir,-1.25,1.25))*(1-Math.exp(-9*dt));
  const w1=CL.walk.speed,w2=CL.jog.speed,w3=CL.run.speed;let c1,c2,t;if(sp<w2){c1=CL.walk;c2=CL.jog;t=sat((sp-w1)/(w2-w1))}else{c1=CL.jog;c2=CL.run;t=sat((sp-w2)/(w3-w2))}
  // phase in cycles
  const cyc=lerp(c1.speed*c1.dur,c2.speed*c2.dur,t),k=c1===CL.walk?2:1;a.lp=(a.lp||0)+rev*dt*sp/cyc;
  sample(B,c1,a.lp*c1.n);sample(C,c2,a.lp*c2.n+(c1===CL.walk?u.id%3:0));mix(B,C,t);const w=ss(.15,.9,sp);
  // turn the hips toward travel
  qaxis(T,0,0,1,0,a.legYaw);qmul(T,4,T,0,B.q,0);setq(B.q,0,T,4);
  cw(tq,0,A);mix(A,B,w);
  // keep chest facing the enemy while the legs run
  qmul(T,0,A.q,0,A.q,4);qinvmul(T,4,T,0,tq,0);const up=(u.alert?.85:.35)*w;nlerp(A.q,8,A.q,8,T,4,up);
  if(u.alert){sample(C,CL.guard,a.ph*11);for(let i=20;i<52;i+=4)nlerp(A.q,i,A.q,i,C.q,i,.75*w)}
 }else a.legYaw=damp(a.legYaw,0,8,dt);
 a.ph+=dt;
 const wl=mounted?0:sat(1-sp*.55);
 if(a.out){sample(B,CL[a.out],a.ot*30);const e=ss(0,1,a.ow);overlay(A,B,e,e*wl)}
 if(a.clip){sample(B,CL[a.clip],a.ct*30);const e=ss(0,1,a.cw);overlay(A,B,e,e*wl)}
 // world rotations
 qaxis(T,16,0,1,0,u.yaw);let bx=u.x,by=u.y,bz=u.z;
 if(mounted){const h=a.hs;qmul(q,0,h.wq,0,T,20);// horse body
  qaxis(T,24,0,1,0,u.yaw-h.yaw);qmul(T,28,h.wq,0,T,24);qaxis(T,24,1,0,0,-(h.pit||0)*.7+.02+Math.max(0,h.spd)*.018*(u.wep==='lance'?1:.6));qmul(q,0,T,28,T,24);
  qrot(t3,0,h.wq,0,0,1.735-HP[0][1]+(h.bounce||0),-.03-HP[0][2]);bx=h.wp[0]+t3[0];by=h.wp[1]+t3[1];bz=h.wp[2]+t3[2]}
 else{qmul(q,0,T,16,A.q,0);const hx=A.h[0]*wl,hz=A.h[2]*wl;bx+=hx*c+hz*s;by+=A.h[1];bz+=-hx*s+hz*c}
 for(let i=1;i<21;i++)qmul(q,i*4,q,PAR[i]*4,A.q,i*4);
 // flinch + lean, applied to chest and above in world space
 const lean=(mounted?0:clamp(sp*.03,0,.13)),fl=a.flT>0?Math.sin(sat(a.flT)*Math.PI)*.55:0;if(a.flT>0)a.flT-=dt*2.6;
 const ex=(vf>0?1:-1)*lean,rx=a.flz*fl+c*ex-c*a.pitch*.62,rz=-a.flx*fl-s*ex+s*a.pitch*.62,ra=Math.hypot(rx,rz);
 if(ra>.004){qaxis(T,0,rx/ra,0,rz/ra,ra);for(let i=1;i<13;i++){qmul(T,4,T,0,q,i*4);setq(q,i*4,T,4)}}
 fk(a,bx,by,bz);
 if(mounted){const h=a.hs,leg=(o,sx)=>{// straddle the horse
   for(const[i,x,y,z]of[[o,.24*sx,-.33,.20],[o+1,.045*sx,-.44,-.03],[o+2,.02*sx,-.05,.16],[o+3,.02*sx,-.05,.16]]){const b=i===o+3?OFF[o+3]:OFF[i+1]||OFF[i];qrot(t3,0,h.wq,0,x,y,z);qrot(T,40,h.wq,0,b[0],b[1],b[2]);if(i>=o+2){setq(q,i*4,h.wq,0);continue}qfromto(T,0,T[40],T[41],T[42],t3[0],t3[1],t3[2]);qmul(q,i*4,T,0,h.wq,0)}};leg(13,1);leg(17,-1);fkFrom(a,[13,14,15,16,17,18,19,20])}
 const cx=p[6],cy=p[7],cz=p[8]; // chest
 const act=a.clip?a.cw:0,melee=a.clip&&a.clip!=='bow';
 // left arm: shield, reins or bow
 if(u.shield){const bl=a.block,jo=a.jolt;loc(a,u.yaw,lerp(.27,.10,bl),lerp(-.13,.10,bl)+(u.crouch?.05:0)+(u.wall?.03:0),lerp(.27,.42,bl)-jo*.16);let w=.55+.45*bl;if(!u.alert&&!mounted)w=.25;ik(a,6,cx+TX[0],cy+TX[1],cz+TX[2],c*.6,-.9,-s*.6,w)}
 else if(mounted&&u.wep!=='bow'){loc(a,u.yaw,.09,-.17,.40);ik(a,6,cx+TX[0],cy+TX[1],cz+TX[2],c,-.8,-s,.95)}
 else if(mounted&&u.wep==='bow'&&!a.clip){loc(a,u.yaw,.12,-.17,.40);ik(a,6,cx+TX[0],cy+TX[1],cz+TX[2],c,-.8,-s,.95)}
 // right arm
 const spear=u.wep==='spear'||u.wep==='lance';let sd=0;
 if(spear){if(mounted){const L=a.lance=damp(a.lance,u.couch?1:0,5,dt),th=a.thr||0;loc(a,u.yaw,lerp(-.30,-.25,L),lerp(-.10,-.16,L)+th*.10,lerp(.18,.10,L)+th*.42);ik(a,10,cx+TX[0],cy+TX[1],cz+TX[2],-c*.8,-.4,s*.8,.95)}
  else if(!melee&&sp<.4&&!u.alert){loc(a,u.yaw,-.34,-.20,.20);ik(a,10,cx+TX[0],cy+TX[1],cz+TX[2],-c,-.6,s,.9)}
  else if(!melee&&u.brace){loc(a,u.yaw,-.20,-.24,.14);ik(a,10,cx+TX[0],cy+TX[1],cz+TX[2],-c,-.3,s,.9)}}
 if(a.cheer>.01&&!mounted||a.cheer>.01&&!spear){const k=a.cheer,w=Math.sin(time*7+u.id*1.7)*.10;loc(a,u.yaw,-.26,.52+w,.12);ik(a,10,cx+TX[0],cy+TX[1],cz+TX[2],-c,.2,s,k)}
 // ---- extra bones: weapon in the right hand
 for(let i=21;i<29;i++)a.sc[i]=0;
 qrot(t3,0,q,48,gR.c[0]-P[12][0],gR.c[1]-P[12][1],gR.c[2]-P[12][2]);const wx=p[36]+t3[0],wy=p[37]+t3[1],wz=p[38]+t3[2];
 const hasR=u.wep!=='bow';
 if(hasR){a.sc[21]=1;p[63]=wx;p[64]=wy;p[65]=wz;
  if(spear){let lo=a.lower;if(u.wep==='lance')lo=a.lance;const thr=melee?act:0;lo=Math.max(lo*(mounted?1:(sp>2.4&&!u.charge?.35:1)),thr);if(a.cheer>.3)lo=0;
   const pit=mounted?lerp(1.30,-.10-(u.aimP||0)*0,lo):lerp(1.5,u.brace?.32:(thr>.2?-.06:.10),lo)+Math.sin(time*2+u.id)*.02*(1-thr),yy=u.yaw+(mounted?lerp(.12,.05,lo):lerp(0,.10,lo));
   const cp=Math.cos(pit);qbasis(T,0,Math.sin(yy)*cp,Math.sin(pit),Math.cos(yy)*cp,c,0,-s);nlerp(q,84,q,84,T,0,mounted||dt===0?1:Math.min(1,dt*16+ (a.fresh?1:0)))}
  else qmul(q,84,q,48,qSw,0)}
 // left hand
 qrot(t3,0,q,32,gL.c[0]-P[8][0],gL.c[1]-P[8][1],gL.c[2]-P[8][2]);const lx=p[24]+t3[0],ly=p[25]+t3[1],lz=p[26]+t3[2];
 if(u.shield){a.sc[22]=1;const bl=a.block,k=lerp(u.alert?.55:1.25,.02,bl),yy=u.yaw+k,cp=Math.cos(.12-bl*.08);let ux=Math.sin(yy)*-.10,uy=1,uz=Math.cos(yy)*-.10;
  qbasis(q,88,ux+c*.06*(1-bl),uy,uz-s*.06*(1-bl),Math.sin(yy)*cp,Math.sin(.12),Math.cos(yy)*cp);p[66]=lx;p[67]=ly;p[68]=lz}
 if(u.wep==='bow'){a.sc[22]=a.sc[23]=a.sc[24]=a.sc[27]=a.sc[28]=1;const rx_=p[36]+t3[0]*0+gripRx(a),aiming=a.clip==='bow'?a.cw:0;
  // aim direction: from the drawing hand to the bow hand
  let ax=Math.sin(u.yaw),ay=a.pitch*.9,az=Math.cos(u.yaw);const k=aiming;let dx=lx-wx,dy=ly-wy,dz=lz-wz,l=Math.hypot(dx,dy,dz)||1;const real=ss(.32,.6,l)*k;
  let fx=lerp(ax*.5+(-s*0),dx/l,real),fy=lerp(-.75+k*.6,dy/l,real),fz=lerp(az*.5,dz/l,real);qbasis(T,0,0+ax*.35*(1-k)+ax*-fy*k,1*(.35+.65*k),az*.35*(1-k)+az*-fy*k,fx,fy,fz);
  // qbasis keeps Y exact; we need Z exact while drawing
  const zl=Math.hypot(fx,fy,fz)||1,zx=fx/zl,zy=fy/zl,zz=fz/zl;let yx=-zx*zy,yy=1-zy*zy,yz=-zz*zy;if(yy<.05){yx=ax;yy=.2;yz=az}qbasis(q,88,yx,yy,yz,zx,zy,zz);
  p[66]=lx;p[67]=ly;p[68]=lz;const cl=a.clip==='bow',t=cl?a.ct:9,nocked=cl&&t>1.12&&t<CL.bow.hit&&!a.shot;let dr=nocked?ss(1.7,2.35,t):0;a.draw=nocked?dr:damp(a.draw,0,40,dt);
  // limbs flex
  for(const[b,sg]of[[23,1],[24,-1]]){qrot(t3,0,q,88,0,.09*sg,0);p[b*3]=lx+t3[0];p[b*3+1]=ly+t3[1];p[b*3+2]=lz+t3[2];qaxis(T,0,1,0,0,-sg*(.16+a.draw*.34));qmul(q,b*4,q,88,T,0)}
  const tip=(b,sg)=>{qrot(t3,0,q,b*4,0,.66*sg,-.17);return[p[b*3]+t3[0],p[b*3+1]+t3[1],p[b*3+2]+t3[2]]},t1=tip(23,1),t2=tip(24,-1);
  let nx=(t1[0]+t2[0])/2,ny=(t1[1]+t2[1])/2,nz=(t1[2]+t2[2])/2;if(nocked){nx=lerp(nx,wx,dr);ny=lerp(ny,wy,dr);nz=lerp(nz,wz,dr)}
  for(const[b,t,sg]of[[27,t1,1],[28,t2,-1]]){const X=(t[0]-nx)*sg,Y=(t[1]-ny)*sg,Z=(t[2]-nz)*sg,L=Math.hypot(X,Y,Z);qbasis(q,b*4,X,Y,Z,zx,zy,zz);p[b*3]=nx;p[b*3+1]=ny;p[b*3+2]=nz;a.sc[b]=L/.5}
  a.nx=nx;a.ny=ny;a.nz=nz;a.zx=zx;a.zy=zy;a.zz=zz;
  if(nocked||(cl&&t>.75&&t<1.13)){a.sc[26]=1;if(!nocked){qbasis(q,104,zx*.6,-.5,zz*.6,c,0,-s);p[78]=wx;p[79]=wy;p[80]=wz}else{const X=lx-nx,Y=ly+.025-ny,Z=lz-nz;qbasis(q,104,X,Y,Z,0,1,0);p[78]=nx;p[79]=ny;p[80]=nz}}}
 a.fresh=0}
const gripRx=()=>0;
export function writeMan(row,a){const q=a.wq,p=a.wp;let o=row*TW*4;for(let i=0;i<NB;i++,o+=12){const k=i*4,x=q[k],y=q[k+1],z=q[k+2],w=q[k+3],m=a.sc[i],b=i<21?P[i]:Z3,px=p[i*3],py=p[i*3+1],pz=p[i*3+2];
  const r0=(1-2*(y*y+z*z)),r1=2*(x*y-z*w),r2=2*(x*z+y*w),r3=2*(x*y+z*w),r4=(1-2*(x*x+z*z)),r5=2*(y*z-x*w),r6=2*(x*z-y*w),r7=2*(y*z+x*w),r8=(1-2*(x*x+y*y));
  // strings stretch on Y only
  const sy=m,sx=i>=27?(m?1:0):m;tex[o]=r0*sx;tex[o+1]=r1*sy;tex[o+2]=r2*sx;tex[o+3]=px-(r0*b[0]+r1*b[1]+r2*b[2]);tex[o+4]=r3*sx;tex[o+5]=r4*sy;tex[o+6]=r5*sx;tex[o+7]=py-(r3*b[0]+r4*b[1]+r5*b[2]);tex[o+8]=r6*sx;tex[o+9]=r7*sy;tex[o+10]=r8*sx;tex[o+11]=pz-(r6*b[0]+r7*b[1]+r8*b[2])}}
const Z3=[0,0,0];
export function writeMeta(row,sway,ph,team,emb,hue,dirt){const o=(row*TW+87)*4;tex[o]=sway[0];tex[o+1]=sway[1];tex[o+2]=sway[2];tex[o+3]=ph;tex[o+4]=team[0];tex[o+5]=team[1];tex[o+6]=team[2];tex[o+7]=emb;tex[o+8]=hue[0];tex[o+9]=hue[1];tex[o+10]=hue[2];tex[o+11]=dirt}
// -------------------------------------------------- horses
export function newHorse(){return{wq:new Float32Array(NB*4),wp:new Float32Array(NB*3),sc:new Float32Array(NB).fill(1),ph:Math.random(),spd:0,off:[0,.5,.25,.75],rear:0,roll:0,pit:0,bounce:0,gal:0,t:Math.random()*9,sway:new Float32Array(3),head:0}}
const GA={walk:[.25,.75,0,.5,.62,1.75,.11],trot:[0,.5,.5,0,.44,2.7,.20],gal:[.38,.55,.0,.13,.25,5.0,.36]}; // FL FR HL HR duty stride lift
const HL_=[[6,1],[10,1],[14,0],[18,0]];
const wrap=x=>x-Math.floor(x);
export function evalHorse(h,dt){const q=h.wq,p=h.wp,sp=Math.abs(h.spd);h.t+=dt;const g=sp<2.3?GA.walk:sp<5.2?GA.trot:GA.gal;h.gal=damp(h.gal,g===GA.gal?1:0,5,dt);const tr=g===GA.trot?1:0;h.tr=damp(h.tr||0,tr,5,dt);
 h.duty=damp(h.duty||.6,g[4],6,dt);h.str=damp(h.str||1.7,g[5],5,dt);h.lift=damp(h.lift||.1,g[6],6,dt);for(let i=0;i<4;i++){let d=g[i]-h.off[i];d-=Math.round(d);h.off[i]+=d*(1-Math.exp(-5*dt))}
 const mv=ss(.05,.6,sp);h.ph=wrap(h.ph+dt*h.spd/h.str);const w=h.ph*Math.PI*2,R=h.rear;
 const pit=h.gal*Math.sin(w+.6)*.085+Math.sin(h.t*.7)*.004,bob=h.gal*(Math.sin(w-1.1)*.07-.03)+h.tr*Math.cos(w*2)*.035+mv*(1-h.gal)*(1-h.tr)*Math.cos(w*2)*.012;h.bounce=h.gal*Math.sin(w-1.9)*.045+h.tr*Math.max(0,Math.sin(w*2))*.05;
 h.pit=-R*.95+pit;const cy=Math.cos(h.yaw),sy=Math.sin(h.yaw);
 // body quaternion yaw * pitch * roll
 qaxis(T,0,0,1,0,h.yaw);qaxis(T,4,1,0,0,h.pit+(h.slope||0));qmul(T,8,T,0,T,4);qaxis(T,4,0,0,1,h.roll);qmul(q,0,T,8,T,4);
 // rear pivots about the hind hips
 let ox=0,oy=HP[0][1]+bob,oz=HP[0][2];if(R>.001){const c=Math.cos(R*.95),s=Math.sin(R*.95),dy=HP[0][1]-HP[14][1],dz=HP[0][2]-HP[14][2];oy=HP[14][1]-R*.10+dy*c+dz*s;oz=HP[14][2]+dz*c-dy*s}
 p[0]=h.x+oz*sy;p[1]=h.y+oy;p[2]=h.z+oz*cy;
 const child=(i,ax,ay,az,an)=>{const r=HPAR[i],o=HO[i];qrot(t3,0,q,r*4,o[0],o[1],o[2]);p[i*3]=p[r*3]+t3[0];p[i*3+1]=p[r*3+1]+t3[1];p[i*3+2]=p[r*3+2]+t3[2];qaxis(T,0,ax,ay,az,an);qmul(q,i*4,q,r*4,T,0)};
 const nod=h.gal*Math.sin(w+2.6)*.13+mv*(1-h.gal)*Math.sin(w*2)*.05,reach=h.gal*.30+h.tr*.08,idl=(1-mv);
 child(22,1,0,0,h.gal*Math.sin(w+2.4)*.16-R*.05);
 child(1,1,0,0,reach*.7+nod+R*.45+idl*Math.sin(h.t*.6)*.05+h.head*.3);qaxis(T,0,0,1,0,clamp(h.turn||0,-.6,.6)*.35);qmul(T,4,q,4,T,0);setq(q,4,T,4);
 child(2,1,0,0,reach*.25-nod*.4+R*.25+h.head*.3);child(3,1,0,0,-reach*.75-nod*.6-R*.25+idl*Math.sin(h.t*.9+1)*.06);
 child(4,1,0,0,.15+h.gal*.55+h.tr*.2+Math.sin(w*2)*.05*mv);child(5,1,0,0,-h.gal*.25+Math.sin(h.t*1.3)*.08);
 for(let k=0;k<4;k++){const[b,fr]=HL_[k],par=HPAR[b],o=HO[b];qrot(t3,0,q,par*4,o[0],o[1],o[2]);let sx=p[b*3]=p[par*3]+t3[0],s_y=p[b*3+1]=p[par*3+1]+t3[1],sz=p[b*3+2]=p[par*3+2]+t3[2];
  const f=wrap(h.ph+h.off[k]),A=h.str*h.duty/2*mv;let z,y=0,hoof=0;
  if(f<h.duty){const s=f/h.duty;z=lerp(A,-A,s);hoof=Math.max(0,s-.75)*2.4*mv}else{const s=(f-h.duty)/(1-h.duty),e=s*s*(3-2*s);z=lerp(-A,A,e);const l=Math.sin(Math.PI*Math.pow(s,.8));y=h.lift*l*mv*(fr?1.05:.85);hoof=Math.sin(Math.PI*Math.pow(s,.62))*(.5+h.gal*.75)*mv-ss(.7,1,s)*.12*mv}
  // hoof target in yaw space around its rest spot
  const home=HP[b+3],lx=home[0]*(1-h.gal*.25),lz=home[2]+z+(fr?0:.06*h.gal),wx=h.x+lx*cy+lz*sy,wz=h.z-lx*sy+lz*cy;let tx=wx,ty=h.y+home[1]+y,tz=wz;
  const zr=clamp(z/.6,-1.2,1.2);let ua=-zr*(fr?.42:.46)-(y>0?y*(fr?1.1:.9):0);
  if(fr&&R>.01){const paw=Math.sin(h.t*9+k*2)*.12;qrot(t3,0,q,0,home[0],.72-HP[0][1]+paw+k*.08,home[2]+.42-HP[0][2]);tx=lerp(tx,p[0]+t3[0],R);ty=lerp(ty,p[1]+t3[1],R);tz=lerp(tz,p[2]+t3[2],R);ua=lerp(ua,-.7,R);hoof=lerp(hoof,1.3,R)}
  qaxis(T,0,1,0,0,ua);qmul(q,b*4,q,par*4,T,0);
  let e=HO[b+1];qrot(t3,0,q,b*4,e[0],e[1],e[2]);const ex=p[b*3+3]=sx+t3[0],ey=p[b*3+4]=s_y+t3[1],ez=p[b*3+5]=sz+t3[2];
  const o1=HO[b+2],o2=HO[b+3],L1=Math.hypot(o1[0],o1[1],o1[2]),L2=Math.hypot(o2[0],o2[1],o2[2]);let dx=tx-ex,dy=ty-ey,dz=tz-ez,d=Math.hypot(dx,dy,dz);const m=(L1+L2)*.998;if(d>m){const r=m/d;dx*=r;dy*=r;dz*=r;d=m}if(d<.12)d=.12;
  const c=(L1*L1+d*d-L2*L2)/(2*d),hh=Math.sqrt(Math.max(0,L1*L1-c*c)),pf=fr?1:-1;let px=sy*pf,py=.0,pz=cy*pf;const ux=dx/d,uy=dy/d,uz=dz/d,dt_=px*ux+py*uy+pz*uz;px-=ux*dt_;py-=uy*dt_;pz-=uz*dt_;const pl=1/(Math.hypot(px,py,pz)||1);
  const kx=ux*c+px*pl*hh,ky=uy*c+py*pl*hh,kz=uz*c+pz*pl*hh;
  qrot(T,40,q,0,o1[0],o1[1],o1[2]);qfromto(T,0,T[40],T[41],T[42],kx,ky,kz);qmul(q,b*4+4,T,0,q,0);p[b*3+6]=ex+kx;p[b*3+7]=ey+ky;p[b*3+8]=ez+kz;
  qrot(T,40,q,0,o2[0],o2[1],o2[2]);qfromto(T,0,T[40],T[41],T[42],ux*d-kx,uy*d-ky,uz*d-kz);qmul(q,b*4+8,T,0,q,0);p[b*3+9]=ex+ux*d;p[b*3+10]=ey+uy*d;p[b*3+11]=ez+uz*d;
  qaxis(T,0,0,1,0,h.yaw);qaxis(T,4,1,0,0,hoof);qmul(q,b*4+12,T,0,T,4)}}
export function writeHorse(row,h){const q=h.wq,p=h.wp;let o=row*TW*4;for(let i=0;i<23;i++,o+=12){const k=i*4,x=q[k],y=q[k+1],z=q[k+2],w=q[k+3],b=HP[i],px=p[i*3],py=p[i*3+1],pz=p[i*3+2];
  const r0=(1-2*(y*y+z*z)),r1=2*(x*y-z*w),r2=2*(x*z+y*w),r3=2*(x*y+z*w),r4=(1-2*(x*x+z*z)),r5=2*(y*z-x*w),r6=2*(x*z-y*w),r7=2*(y*z+x*w),r8=(1-2*(x*x+y*y));
  tex[o]=r0;tex[o+1]=r1;tex[o+2]=r2;tex[o+3]=px-(r0*b[0]+r1*b[1]+r2*b[2]);tex[o+4]=r3;tex[o+5]=r4;tex[o+6]=r5;tex[o+7]=py-(r3*b[0]+r4*b[1]+r5*b[2]);tex[o+8]=r6;tex[o+9]=r7;tex[o+10]=r8;tex[o+11]=pz-(r6*b[0]+r7*b[1]+r8*b[2])}}
// -------------------------------------------------- falling bodies: verlet joints driven from the last animated pose
// joints: 0 hips 1 chest 2 head 3 shL 4 elL 5 haL 6 shR 7 elR 8 haR 9 hpL 10 knL 11 ftL 12 hpR 13 knR 14 ftR 15 grip 16 tip
const JB=[0,2,4,6,7,8,10,11,12,13,14,15,17,18,19],RAD=[.13,.15,.11,.09,.06,.05,.09,.06,.05,.11,.075,.07,.11,.075,.07,.03,.03];
const LK=[[0,1],[1,2],[1,3],[1,6],[3,6],[3,4],[4,5],[6,7],[7,8],[0,9],[0,12],[9,12],[9,10],[10,11],[12,13],[13,14],[1,9],[1,12],[3,12],[6,9],[3,9],[6,12],[2,3],[2,6],[0,3],[0,6]];
export function startFall(u,ix,iy,iz,at,hgt){const a=u.a,p=a.wp,n=17,f={x:new Float32Array(n*3),o:new Float32Array(n*3),L:[],q0:a.wq.slice(),t:0,d0:null,hgt,still:0};
 for(let j=0;j<15;j++){const b=JB[j]*3;for(let k=0;k<3;k++)f.x[j*3+k]=p[b+k]}
 f.x[7]+=.10; // head centre
 for(let k=0;k<3;k++){f.x[45+k]=p[63+k];qrot(t3,0,a.wq,84,0,.8,0);f.x[48+k]=p[63+k]+t3[k]}
 const dt=1/60;for(let j=0;j<17;j++){const up=sat((f.x[j*3+1]-u.y)/1.7),k=lerp(.25,1.15,up)*(j>14?.6:1);f.o[j*3]=f.x[j*3]-(u.vx*.8+ix*k)*dt;f.o[j*3+1]=f.x[j*3+1]-(iy*k)*dt;f.o[j*3+2]=f.x[j*3+2]-(u.vz*.8+iz*k)*dt}
 for(const[i,j]of LK)f.L.push([i,j,dist(f.x,i,j)]);f.L.push([15,16,.8]);f.d0=f.x.slice();f.kn=(Math.random()<.5?1:-1);f.bend=Math.random()<.35;f.has=u.wep!=='bow';return f}
const dist=(x,i,j)=>Math.hypot(x[i*3]-x[j*3],x[i*3+1]-x[j*3+1],x[i*3+2]-x[j*3+2]);
export function stepFall(u,f,dt,hAt){f.t+=dt;const x=f.x,o=f.o,a=u.a;let n=Math.min(2,Math.max(1,Math.round(dt*60)));let mv=0;
 for(let s=0;s<n;s++){const g=9.8/3600;for(let j=0;j<17;j++){const i=j*3;for(let k=0;k<3;k++){const v=(x[i+k]-o[i+k])*.992;o[i+k]=x[i+k];x[i+k]+=v-(k===1?g:0);mv+=Math.abs(v)}}
  // knees give way first
  if(f.t<.28){x[1]-=.0032;x[31]+=0;const fx=Math.sin(u.yaw)*.003,fz=Math.cos(u.yaw)*.003;x[30]+=fx;x[32]+=fz;x[39]+=fx;x[41]+=fz}
  for(let it=0;it<7;it++){for(const[i,j,L]of f.L){const A=i*3,B=j*3,dx=x[B]-x[A],dy=x[B+1]-x[A+1],dz=x[B+2]-x[A+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-4,k=(d-L)/d*.5;x[A]+=dx*k;x[A+1]+=dy*k;x[A+2]+=dz*k;x[B]-=dx*k;x[B+1]-=dy*k;x[B+2]-=dz*k}
   minD(x,2,0,.62);minD(x,10,13,.13);minD(x,11,14,.14);minD(x,2,10,.5);minD(x,2,13,.5);minD(x,11,9,.35);minD(x,14,12,.35);minD(x,4,0,.24);minD(x,7,0,.24);
   for(let j=0;j<17;j++){const i=j*3,hy=hAt(x[i],x[i+2])+RAD[j];if(x[i+1]<hy){x[i+1]=hy;const fr=.45;o[i]=lerp(o[i],x[i],fr*.35);o[i+2]=lerp(o[i+2],x[i+2],fr*.35);if(o[i+1]<hy-.02||x[i+1]-o[i+1]>0)o[i+1]=x[i+1]}}}}
 f.still=mv/n<.10?f.still+dt:0;f.done=f.t>4||(f.t>1&&f.still>.35);
 // back to bones
 const q=a.wq,p=a.wp,q0=f.q0,d=f.d0;const V=(s,i,j,k)=>s[j*3+k]-s[i*3+k];
 const frame=(b,l,r,lo,hi)=>{const Y0=[0,1,2].map(k=>V(d,lo,hi,k)),X0=[0,1,2].map(k=>V(d,r,l,k)),Y1=[0,1,2].map(k=>V(x,lo,hi,k)),X1=[0,1,2].map(k=>V(x,r,l,k));const cr=(X,Y)=>[X[1]*Y[2]-X[2]*Y[1],X[2]*Y[0]-X[0]*Y[2],X[0]*Y[1]-X[1]*Y[0]],Z0=cr(X0,Y0),Z1=cr(X1,Y1);qbasis(T,0,...Y0,...Z0);qbasis(T,4,...Y1,...Z1);T[0]*=-1;T[1]*=-1;T[2]*=-1;qmul(T,8,T,4,T,0);qmul(q,b*4,T,8,q0,b*4)};
 frame(0,9,12,0,1);frame(2,3,6,0,1);nlerp(q,4,q,0,q,8,.5);
 const lim=(b,i,j)=>{qfromto(T,0,V(d,i,j,0),V(d,i,j,1),V(d,i,j,2),V(x,i,j,0),V(x,i,j,1),V(x,i,j,2));qmul(q,b*4,T,0,q0,b*4)};
 lim(4,1,2);nlerp(q,12,q,8,q,16,.6);for(let i=0;i<4;i++){q[20+i]=q[8+i];q[36+i]=q[8+i]}
 // clavicles keep their offset from the chest
 for(const c of[5,9]){qinvmul(T,0,q0,8,q0,c*4);qmul(q,c*4,q,8,T,0)}
 lim(6,3,4);lim(7,4,5);lim(10,6,7);lim(11,7,8);lim(13,9,10);lim(14,10,11);lim(17,12,13);lim(18,13,14);
 const rel=(b,r)=>{qinvmul(T,0,q0,r*4,q0,b*4);qmul(q,b*4,q,r*4,T,0)};rel(8,7);rel(12,11);rel(15,14);rel(16,15);rel(19,18);rel(20,19);
 fk(a,x[0],x[1],x[2]);
 if(f.has){a.sc[21]=1;for(let k=0;k<3;k++)p[63+k]=x[45+k];qbasis(q,84,V(x,15,16,0),V(x,15,16,1),V(x,15,16,2),0,1,0)}
 if(a.sc[22]&&u.shield){f.sy=(f.sy===undefined?p[67]:f.sy);f.sv=(f.sv||0)-9.8*dt;f.sy+=f.sv*dt;const gy=hAt(p[66],p[68])+.02;if(f.sy<gy){f.sy=gy;f.sv=0}p[67]=f.sy;p[66]+=u.vx*.3*dt*sat(1-f.t);const k=sat(f.t*1.6);qbasis(T,0,Math.sin(u.yaw+1),0,Math.cos(u.yaw+1),0,f.kn,.05);nlerp(q,88,q,88,T,0,k*.18+(k>=1?.5:0));if(f.kn<0&&k>.5)p[67]=f.sy+.12}
 for(let i=23;i<29;i++)a.sc[i]=0}
function minD(x,i,j,m){const A=i*3,B=j*3,dx=x[B]-x[A],dy=x[B+1]-x[A+1],dz=x[B+2]-x[A+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-4;if(d<m){const k=(d-m)/d*.5;x[A]+=dx*k;x[A+1]+=dy*k;x[A+2]+=dz*k;x[B]-=dx*k;x[B+1]-=dy*k;x[B+2]-=dz*k}}
