import * as THREE from 'three';
import {clamp,lerp,ss,smin,ell,cap,nets,rng,noise3,NOISE_GLSL,TAU} from './lib.js';
// One shared rig for every insect: sculpted body + inverse-kinematic legs, all animated on the graphics card.
class B{constructor(){this.p=[];this.n=[];this.c=[];this.hip=[];this.foot=[];this.leg=[];this.b=[];this.i=[]}
 v(p,n,c,hip,foot,leg,b){this.p.push(...p);this.n.push(...n);this.c.push(...c);this.hip.push(...hip);this.foot.push(...foot);this.leg.push(...leg);this.b.push(...b);return this.p.length/3-1}
 geo(){const g=new THREE.BufferGeometry(),A=(k,a,s)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));A('position',this.p,3);A('normal',this.n,3);A('color',this.c,3);A('aHip',this.hip,3);A('aFoot',this.foot,3);A('aLeg',this.leg,4);A('aBody',this.b,4);g.setIndex(this.i);return g}
 sdf(f,lo,hi,h,col,w){const m=nets(f,lo,hi,h),o=this.p.length/3;for(let i=0;i<m.P.length;i+=3){const p=[m.P[i],m.P[i+1],m.P[i+2]],n=[m.N[i],m.N[i+1],m.N[i+2]];this.v(p,n,col(p,n),[0,0,0],[0,0,0],[-1,0,0,0],w(p))}for(const k of m.I)this.i.push(k+o);return[o,this.p.length/3]}
 hairs(r,range,n,len,col,filt){const[a,b]=range;for(let k=0;k<n;k++){const i=a+(r()*(b-a)|0);const p=this.p.slice(i*3,i*3+3),N=this.n.slice(i*3,i*3+3);if(filt&&!filt(p))continue;const w=this.b.slice(i*4,i*4+4);
   let d=[N[0]*.8+(r()-.5)*.35,N[1]*.8+(r()-.5)*.35+.1,N[2]*.6-.55+(r()-.5)*.3];const dl=Math.hypot(...d);d=d.map(x=>x/dl);let s=[d[1]*N[2]-d[2]*N[1],d[2]*N[0]-d[0]*N[2],d[0]*N[1]-d[1]*N[0]];const sl=Math.hypot(...s)||1;const L=len*(.6+r()*.8),q=.0027;s=s.map(x=>x/sl*q);
   const o=this.p.length/3,L0=[-1,0,0,1];this.v([p[0]-s[0],p[1]-s[1],p[2]-s[2]],N,col,[0,0,0],[0,0,0],L0,w);this.v([p[0]+s[0],p[1]+s[1],p[2]+s[2]],N,col,[0,0,0],[0,0,0],L0,w);this.v([p[0]+d[0]*L,p[1]+d[1]*L,p[2]+d[2]*L],N,col,[0,0,0],[0,0,0],L0,w);this.i.push(o,o+1,o+2)}}
 tube(seg,prof,rings,sides,hip,foot,ph,b,col,r,hair=0){const o=this.p.length/3;for(let i=0;i<=rings;i++){const t=i/rings,R=prof(t);for(let j=0;j<sides;j++){const a=j/sides*TAU,x=Math.cos(a),y=Math.sin(a);this.v([x*R,y*R,0],[x,y,0],col(t,seg),hip,foot,[seg,t,ph,0],b)}}
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){const a=o+i*sides+j,q=o+i*sides+(j+1)%sides,c=a+sides,d=q+sides;this.i.push(a,q,c,q,d,c)}
  for(let k=0;k<hair;k++){const t=.05+r()*.9,a=r()*TAU,R=prof(t),x=Math.cos(a),y=Math.sin(a),L=.035+r()*.04,q=this.p.length/3,c=[.55,.4,.25];this.v([x*R,y*R,0],[x,y,0],c,hip,foot,[seg,t,ph,1],b);this.v([x*R,y*R,0],[x,y,0],c,hip,foot,[seg,t+.02,ph,1],b);this.v([x*(R+L),y*(R+L),0],[x,y,0],c,hip,foot,[seg,Math.min(t+.12,1.1),ph,1],b);this.i.push(q,q+1,q+2)}}
}
const legCol=(a,b)=>(t,s)=>{const k=s===0?ss(.75,1,t)*.5:s===1?.35+ss(.8,1,t)*.3:.6;return a.map((x,i)=>lerp(x,b[i],k))};
function legs(g,L,q,r){for(const l of L)for(const s of[-1,1]){const hip=[l.h[0]*s,l.h[1],l.h[2]],foot=[l.f[0]*s,0,l.f[1]],ph=(l.p+(s>0?.5:0))%1,b=[l.l1,l.l2,0,0],R=l.r;const S=q.s,K=q.r;
  g.tube(0,t=>R*(.75+.6*Math.sin(Math.PI*Math.pow(t,.7))**1.2-.25*t)*(t<.02||t>.98?.6:1),K,S,hip,foot,ph,b,l.c,r,q.h?q.h*(l.hh||1):0);
  g.tube(1,t=>R*(.62+.12*Math.sin(t*9)*.3+.18*ss(.6,1,t)-.12*ss(0,.4,t)),K,S,hip,foot,ph,b,l.c,r,q.h?q.h*1.4*(l.hh||1):0);
  g.tube(2,t=>R*(.40-.12*t)*(1+.22*Math.sin(t*TAU*4.5)),K+2,Math.max(3,S-2),hip,foot,ph,b,l.c,r,q.h?q.h*.5:0)}}
function antennae(g,base,l1,l2,rad,q,c,fan){for(const s of[-1,1]){const hip=[base[0]*s,base[1],base[2]],f=[s,0,0],b=[l1,l2,0,0];g.tube(3,t=>rad*(.8+.35*t),Math.max(2,q.r-1),Math.max(3,q.s-1),hip,f,0,b,c);g.tube(4,t=>rad*(.85+.55*t*t+(fan||0)*ss(.7,1,t))*(1+.13*Math.sin(t*TAU*10))*(t>.97?.5:1),q.r*2+2,Math.max(3,q.s-1),hip,f,0,b,c)}}
function mandible(g,pts,h,flat,piv,col,sgn){const f=(x,y,z)=>{let d=9;for(let i=0;i<pts.length-1;i++)d=smin(d,cap(x*sgn,y*flat,z,[pts[i][0],pts[i][1]*flat,pts[i][2]],[pts[i+1][0],pts[i+1][1]*flat,pts[i+1][2]],pts[i][3],pts[i+1][3]),.02);return d};
 let lo=[9,9,9],hi=[-9,-9,-9];for(const p of pts)for(let k=0;k<3;k++){const v=k?p[k]:p[0]*sgn;lo[k]=Math.min(lo[k],v-p[3]-h*2.5);hi[k]=Math.max(hi[k],v+p[3]+h*2.5)}return g.sdf(f,lo,hi,h,col,()=>[1,0,sgn,0])}
const Q={hi:{h:.03,m:.016,s:7,r:5,h0:1},lo:{h:.072,m:.032,s:4,r:2,h0:0},sh:{h:.12,m:.05,s:3,r:1,h0:0}};
// ---------- ant ----------
export function antGeo(lod,soldier=0){const q=Q[lod],g=new B(),r=rng(5),H=.46,k=soldier?1.42:1,hz=.70+(soldier?.05:0);
 const f=(x,y,z)=>{y-=H;const ax=Math.abs(x);let d=9;
  if(z<-.1){const t=(z+.66)/.44;let G=ell(x,y,z,0,.03-.03*t*t,-.66,.30,.285,.45);const s=(z+1.1)/.86;const gr=[.24,.44,.62,.79];for(const e of gr)G+=.016*Math.exp(-(((s-e)/.022)**2));d=G}
  d=smin(d,cap(x,y,z,[0,-.05,-.28],[0,-.05,-.02],.045,.05),.05);d=smin(d,ell(x,y,z,0,.03,-.165,.075,.125,.052),.05);
  let T=cap(x,y,z,[0,.0,-.02],[0,.055,.12],.105,.12);T=smin(T,ell(x,y,z,0,.075,.17,.125,.13,.14),.05);T=smin(T,ell(x,y,z,0,.085,.33,.15,.145,.17),.045);T=smin(T,ell(ax,y,z,.085,-.045,.33,.075,.08,.1),.04);T=smin(T,ell(ax,y,z,.085,-.05,.14,.07,.075,.08),.04);T=smin(T,ell(ax,y,z,.08,-.05,-.03,.065,.07,.08),.04);
  d=smin(d,T,.03);d=smin(d,cap(x,y,z,[0,.05,.42],[0,.05,.56],.07,.075),.05);
  let h=ell(x,y,z,0,.05,hz,.19*k,.155*(k*.5+.5),.225*k);h=smin(h,ell(ax,y,z,.10*k,.065,hz-.09*k,.125*k,.13*(k*.5+.5),.13*k),.09);h=smin(h,ell(x,y,z,0,-.01,hz+.17*k,.115*k,.075,.08*k),.06);h+=.012*Math.exp(-((ax/.02)**2))*ss(.1,.2,z-hz)*-1;
  d=smin(d,h,.02);const e=ell(ax,y,z,.172*k,.095,hz+.03,.045,.062,.066);return Math.min(d,e)};
 const isEye=p=>ell(Math.abs(p[0]),p[1]-H,p[2],.172*k,.095,hz+.03,.045,.062,.066)<.012;
 const col=(p,n)=>{const z=p[2];if(isEye(p))return[.012,.01,.012];let c;if(z<-.24){const s=(z+1.1)/.86;let b=0;for(const e of[.24,.44,.62,.79])b=Math.max(b,Math.exp(-(((s-e-.02)/.05)**2)));c=[lerp(.075,.42,b*.75),lerp(.034,.2,b*.75),lerp(.02,.07,b*.75)]}else if(z>.52)c=[.36,.125,.045];else c=[.47,.175,.06];
  const a=.6+.4*ss(-.8,.3,n[1]);const v=1+.18*noise3(p[0]*9,p[1]*9,z*9);return c.map(x=>x*a*v)};
 const w=p=>[ss(.45,.55,p[2]),ss(-.2,-.3,p[2]),0,isEye(p)?1:0];
 const w4=.33*k+.03;const body=g.sdf(f,[-Math.max(.4,w4),H-.36,-1.2],[Math.max(.4,w4),H+.38,hz+.42*k],q.h,col,w);
 const mc=p=>{const t=ss(.0,.22*k,p[2]-hz-.2*k);return[lerp(.3,.05,t),lerp(.09,.02,t),lerp(.03,.012,t)]};const mz=hz+.2*k;
 for(const s of[-1,1]){mandible(g,[[.085*k,H-.02,mz-.02,.04*k],[.125*k,H-.03,mz+.1*k,.04*k],[.085*k,H-.035,mz+.2*k,.03*k],[.01,H-.04,mz+.25*k,.012]],q.m*k,1.9,0,mc,s);if(q.h0)for(let t=0;t<4;t++){const u=t/3;g.sdf((x,y,z)=>cap(x,y,z,[s*lerp(.1,.05,u)*k,H-.035,mz+lerp(.1,.21,u)*k],[s*lerp(.045,.015,u)*k,H-.038,mz+lerp(.115,.225,u)*k],.016*k,.005),[-.14*k*(s<0?1:0)-.01,H-.07,mz],[.14*k*(s>0?1:0)+.01,H,mz+.3*k],.02,mc,()=>[1,0,s,0])}}
 const A=[.40,.15,.055],D=[.12,.045,.022],lc=legCol(A,D);
 legs(g,[{h:[.1,H-.08,.34],f:[.62,.98],p:0,l1:.5,l2:.5,r:.036,c:lc},{h:[.1,H-.09,.14],f:[.86,.12],p:.5,l1:.54,l2:.56,r:.036,c:lc},{h:[.09,H-.09,-.03],f:[.72,-.86],p:0,l1:.64,l2:.68,r:.038,c:lc}],{s:q.s,r:q.r,h:q.h0?14:0},r);
 antennae(g,[.075*k,H+.09,hz+.15*k],.34,.44,.02,q,t=>[lerp(.36,.16,t),lerp(.13,.06,t),.04]);
 if(q.h0){g.hairs(r,body,700,.075,[.75,.55,.32],p=>!isEye(p)&&p[2]<-.24);g.hairs(r,body,420,.07,[.6,.4,.22],p=>!isEye(p)&&p[2]>-.2)}
 const G=g.geo();G.userData={neck:[0,H+.05,.5],waist:[0,H-.03,-.22],mand:[.085*k,H,mz-.02]};return G}
// ---------- wolf spider ----------
export function spiderGeo(lod){const q=Q[lod],g=new B(),r=rng(9),H=.42;const eyes=[[.05,.17,.62,.045],[.13,.17,.52,.04],[.045,.10,.66,.024],[.105,.095,.635,.022]];
 const f=(x,y,z)=>{y-=H;const ax=Math.abs(x);let d=ell(x,y,z,0,.09,-.62,.36,.32,.5);d=smin(d,cap(x,y,z,[0,0,-.2],[0,0,0],.05,.06),.05);let T=ell(x,y,z,0,.02,.26,.29,.17,.36);T=smin(T,ell(x,y,z,0,.1,.46,.17,.13,.18),.1);T+=.02*Math.exp(-((x/.03)**2))*(z<.2?1:0);d=smin(d,T,.04);d=smin(d,ell(ax,y,z,.07,-.03,.64,.065,.12,.075),.03);for(const e of eyes)d=Math.min(d,Math.hypot(ax-e[0],y-e[1],z-e[2])-e[3]);return d};
 const isEye=p=>eyes.some(e=>Math.hypot(Math.abs(p[0])-e[0],p[1]-H-e[1],p[2]-e[2])<e[3]*1.12);
 const col=(p,n)=>{if(isEye(p))return[.01,.01,.012];const z=p[2],ax=Math.abs(p[0]);let k;if(z<-.12){const chev=Math.abs(((z*5.5+ax*3)%1+1)%1-.5)*2;k=lerp(.25,.8,ss(.5,.9,chev)*ss(.26,.05,ax));if(ax<.05&&z>-.6)k=.12}else k=ax<.07?.95:ax<.2?.25:.7;const v=.8+.4*noise3(p[0]*14,p[1]*14,z*14);const c=[lerp(.10,.55,k),lerp(.062,.38,k),lerp(.035,.22,k)];return c.map(x=>x*v*(.55+.45*ss(-.8,.3,n[1])))};
 const body=g.sdf(f,[-.45,H-.36,-1.22],[.45,H+.5,.82],q.h,col,p=>[0,ss(-.1,-.2,p[2]),0,isEye(p)?1:0]);
 for(const s of[-1,1])mandible(g,[[.07,H-.1,.66,.03],[.06,H-.2,.68,.022],[.015,H-.25,.66,.008]],q.m,1,0,()=>[.05,.02,.015],s);
 const lc=(t,s)=>{const b=Math.sin(t*TAU*1.5+s)>.2?.85:.3;return[lerp(.10,.48,b),lerp(.06,.32,b),lerp(.035,.18,b)]};
 legs(g,[{h:[.18,H-.02,.48],f:[.95,1.55],p:0,l1:.95,l2:.95,r:.062,c:lc,hh:3},{h:[.23,H-.02,.34],f:[1.5,.72],p:.5,l1:.9,l2:.9,r:.06,c:lc,hh:3},{h:[.23,H-.02,.18],f:[1.45,-.3],p:0,l1:.82,l2:.84,r:.056,c:lc,hh:3},{h:[.18,H-.02,.04],f:[1.15,-1.45],p:.5,l1:1,l2:1.02,r:.06,c:lc,hh:3}],{s:q.s,r:q.r,h:q.h0?26:0},r);
 antennae(g,[.12,H,.62],.24,.26,.034,q,()=>[.3,.2,.11],.6);
 if(q.h0)g.hairs(r,body,2600,.085,[.5,.37,.22],p=>!isEye(p));
 const G=g.geo();G.userData={neck:[0,H,.5],waist:[0,H,-.15],mand:[.07,H-.1,.66]};return G}
// ---------- beetles ----------
export function beetleGeo(lod,stag){const q=Q[lod],g=new B(),r=rng(3),H=.40;
 const f=(x,y,z)=>{y-=H;const ax=Math.abs(x);let e=ell(x,y,z,0,-.02,-.42,.42,.36,.70);e=Math.max(e,-(y+.16));e+=.018*Math.exp(-((x/.014)**2))*(y>0?1:0);if(!stag)e+=.007*Math.sin(ax*46)*ss(.0,.12,y);let d=e;d=smin(d,ell(x,y,z,0,-.12,-.35,.33,.13,.62),.05);
  let p=ell(x,y,z,0,-.01,.34,stag?.40:.31,.24,.23);p=Math.max(p,-(y+.17));p+=.012*Math.exp(-((x/.02)**2))*(y>.1?1:0);d=smin(d,p,.018);const w=stag?.29:.19;d=smin(d,ell(x,y,z,0,-.03,.62,w,.14,.17),.02);d=Math.min(d,ell(ax,y,z,w*.93,.0,.66,.05,.055,.06));return d};
 const w=stag?.29:.19,isEye=p=>ell(Math.abs(p[0]),p[1]-H,p[2],w*.93,0,.66,.05,.055,.06)<.01;
 const col=(p,n)=>{if(isEye(p))return[.01,.01,.01];const v=1+.25*noise3(p[0]*12,p[1]*12,p[2]*12);const under=p[1]<H-.13;let c=stag?(p[2]<.12?[.17,.045,.018]:[.05,.02,.013]):(p[2]<.12?[.035,.20,.075]:[.13,.16,.03]);if(under)c=[.03,.02,.015];return c.map(x=>x*v)};
 const body=g.sdf(f,[-.52,H-.32,-1.2],[.52,H+.42,.9],q.h,col,p=>[ss(.47,.53,p[2]),0,0,isEye(p)?1:0]);
 const mc=()=>stag?[.13,.035,.015]:[.05,.03,.015];
 for(const s of[-1,1]){if(stag){mandible(g,[[.15,H-.03,.74,.06],[.33,H-.01,.98,.055],[.33,H+.03,1.3,.042],[.14,H+.05,1.52,.02]],q.m,1.3,0,mc,s);mandible(g,[[.33,H+.02,1.2,.04],[.17,H+.03,1.24,.012]],q.m,1.2,0,mc,s);mandible(g,[[.27,H,.9,.04],[.16,H,.95,.012]],q.m,1.2,0,mc,s)}else mandible(g,[[.08,H-.05,.74,.035],[.12,H-.05,.86,.03],[.02,H-.05,.95,.01]],q.m,1.5,0,mc,s)}
 const lc=legCol(stag?[.07,.025,.015]:[.10,.055,.02],[.03,.015,.01]);
 legs(g,[{h:[.22,H-.13,.36],f:[.84,.92],p:0,l1:.46,l2:.48,r:.055,c:lc},{h:[.26,H-.13,.05],f:[1.02,.02],p:.5,l1:.48,l2:.5,r:.055,c:lc},{h:[.24,H-.13,-.22],f:[.9,-.95],p:0,l1:.56,l2:.6,r:.058,c:lc}],{s:q.s,r:q.r,h:q.h0?10:0},r);
 antennae(g,[.14,H,.74],.26,.34,.018,q,()=>[.1,.05,.03],stag?1.4:0);
 const G=g.geo();G.userData={neck:[0,H,.5],waist:[0,H,-9],mand:[stag?.15:.08,H,.74]};return G}

// ---------- praying mantis ----------
export function mantisGeo(lod){const q=Q[lod],g=new B(),r=rng(13),H=.62,hy=H+.93,hz=.88;
 const eye=(x,y,z)=>ell(Math.abs(x),y,z,.165,hy+.035,hz,.075,.09,.07);
 const f=(x,y,z)=>{let d=ell(x,y,z,0,H,-.82,.19,.16,.86);d=smin(d,ell(x,y,z,0,H+.12,-.86,.16,.06,.8),.05);d=smin(d,ell(x,y,z,0,H,0,.14,.13,.26),.08);d=smin(d,cap(x,y,z,[0,H+.02,.14],[0,H+.76,.74],.085,.068),.07);
  let h=ell(x,y,z,0,hy,hz,.16,.1,.095);h=smin(h,ell(x,y,z,0,hy-.1,hz+.05,.07,.085,.065),.06);d=smin(d,h,.035);return Math.min(d,eye(x,y,z))};
 const isEye=p=>eye(p[0],p[1],p[2])<.012;
 const col=p=>{if(isEye(p))return[.20,.30,.05];const v=.85+.3*noise3(p[0]*10,p[1]*10,p[2]*10),wing=p[2]<-.1&&p[1]>H+.09,belly=ss(H-.02,H-.12,p[1]);if(wing){const s=.8+.2*Math.sin(p[0]*90);return[.24*v*s,.48*v*s,.09*v*s]}return[lerp(.15,.40,belly)*v,lerp(.39,.52,belly)*v,lerp(.06,.2,belly)*v]};
 g.sdf(f,[-.3,H-.22,-1.75],[.3,hy+.2,hz+.2],Math.min(q.h,.055),col,p=>[ss(H+.6,H+.8,p[1]),ss(-.3,-.45,p[2]),0,isEye(p)?1:0]);
 const ac=p=>{const v=.85+.3*noise3(p[0]*12,p[1]*12,p[2]*12);return[.19*v,.43*v,.07*v]};
 for(const s of[-1,1])mandible(g,[[.1,H+.68,.72,.05],[.17,H+.3,.96,.046],[.18,H+.74,1.24,.064],[.15,H+.4,1.33,.03],[.13,H+.3,1.28,.014]],Math.min(q.m*1.4,.035),1,0,ac,s);
 const lc=legCol([.20,.42,.08],[.10,.22,.04]);
 legs(g,[{h:[.12,H-.05,.06],f:[1.05,.42],p:0,l1:.72,l2:.78,r:.032,c:lc},{h:[.11,H-.05,-.2],f:[.98,-1.0],p:.5,l1:.82,l2:.9,r:.032,c:lc}],{s:q.s,r:q.r,h:0},r);
 antennae(g,[.06,hy+.09,hz+.05],.28,.5,.011,q,()=>[.16,.3,.06]);
 const G=g.geo();G.userData={neck:[0,H+.72,.7],waist:[0,H,-.3],mand:[.1,H+.68,.72]};return G}

const VDECL=`
attribute vec3 aHip,aFoot;attribute vec4 aLeg,aBody,iAnim;attribute vec3 iTint;
uniform float uTime,uStride,uLift,uTar;uniform vec3 uNeck,uWaist,uMand;
varying vec3 vRest,vTint;varying vec4 vBug;
vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
void bug(out vec3 P,out vec3 N){
 float ph=iAnim.x,amp=iAnim.y,act=iAnim.z,sd=iAnim.w,T=uTime+sd*40.;
 float bite=smoothstep(1.,2.,act),carry=clamp(act,0.,1.)*(1.-bite),curl=smoothstep(2.,3.,act),live=1.-curl,idle=(1.-amp)*live;bite*=live;
 vec3 off=vec3(amp*.022*sin(ph*6.2832),amp*.02*sin(ph*12.566)+idle*.010*sin(T*2.1)-curl*.0,0.);
 float hy=(idle*.22*sin(T*.83)*sin(T*.37)+amp*.09*sin(ph*6.2832+1.)),hp=carry*-.42+idle*.10*sin(T*1.3)+bite*.22*sin(T*17.);
 vec3 neck=uNeck;
 if(aLeg.x<-.5){
  P=position;N=normal;
  if(abs(aBody.z)>.5){float s=aBody.z;float o=.10+.09*sin(T*1.9)*live+carry*.22+bite*(.32+.34*sin(T*21.));vec3 pv=vec3(uMand.x*s,uMand.y,uMand.z);P=ry(P-pv,s*o)+pv;N=ry(N,s*o);}
  float h=aBody.x;if(h>0.){P=ry(rx(P-neck,hp*h),hy*h)+neck;N=ry(rx(N,hp*h),hy*h);}
  float g=aBody.y;if(g>0.){float gp=-g*(.05*sin(T*1.1)*live+.05*amp*sin(ph*12.566+1.)+bite*.25),gy=-g*(amp*.10*sin(ph*6.2832)+idle*.05*sin(T*.7));P-=uWaist;P*=1.+g*.018*sin(T*2.4)*live;P=ry(rx(P,gp),gy)+uWaist;N=ry(rx(N,gp),gy);}
  P+=off;
 }else{
  vec3 A,C,up;float t=aLeg.y;vec3 side;
  if(aLeg.x<2.5){
   float lp=fract(ph+aLeg.z),z,l=0.;const float S=.56;
   if(lp<S)z=mix(.5,-.5,lp/S);else{float k=(lp-S)/(1.-S);k=k*k*(3.-2.*k);z=mix(-.5,.5,k);l=sin(3.14159*k);}
   float fid=max(0.,sin(T*.9+aLeg.z*9.+aHip.z*13.)-.93)*idle*9.;
   vec3 foot=aFoot+vec3(0.,l*uLift*amp+fid*.10,z*uStride*amp);
   foot=mix(foot,vec3(aHip.x*1.9,.10+.12*sin(aHip.z*9.),aHip.z*1.25),curl*.88);
   vec3 hip=aHip+off;vec3 o=foot-hip;o.y=0.;o=normalize(o);
   vec3 ank=foot-o*uTar*.86+vec3(0.,uTar*.42,0.);
   vec3 d=ank-hip;float L=length(d);vec3 dn=d/L;float l1=aBody.x,l2=aBody.y;L=min(L,(l1+l2)*.998);ank=hip+dn*L;
   float a=(l1*l1-l2*l2+L*L)/(2.*L),h=sqrt(max(1e-4,l1*l1-a*a));
   up=normalize(vec3(0.,1.,0.)-dn*dn.y);vec3 kn=hip+dn*a+up*h;side=normalize(cross(dn,up));
   if(aLeg.x<.5){A=hip;C=kn;}else if(aLeg.x<1.5){A=kn;C=ank;}else{A=ank;C=foot+vec3(0.,.012,0.);}
   vec3 dir=normalize(C-A),v=cross(side,dir);P=mix(A,C,t)+side*position.x+v*position.y;if(aLeg.x>.5&&aLeg.x<1.5)P-=v*sin(t*3.14159)*l2*.05*sign(dot(v,vec3(0.,1.,0.)));N=side*normal.x+v*normal.y;
  }else{
   float s=aFoot.x,w1=.16*sin(T*3.1+s*1.7)+.1*sin(T*7.3+s),w2=.24*sin(T*4.3+s*2.6);
   vec3 d1=normalize(vec3(s*(.62+w1*.5),.34+w1-carry*.1,.62)),d2=normalize(vec3(s*(.16-w2*.4),-.42+w2-bite*.3,.86));
   vec3 e=aHip+d1*aBody.x;if(aLeg.x<3.5){A=aHip;C=e;}else{A=e;C=e+d2*aBody.y;}
   vec3 dir=normalize(C-A);side=normalize(cross(dir,vec3(0.,1.,0.)));vec3 v=cross(side,dir);P=mix(A,C,t)+side*position.x+v*position.y;if(aLeg.x>3.5)P.y+=sin(t*3.14)*.05;N=side*normal.x+v*normal.y;
   P=ry(rx(P-neck,hp),hy)+neck+off;N=ry(rx(N,hp),hy);
  }
 }
}`;
export const bugTime={value:0};
export const bugDay={value:1};
export function bugMaterial(geo,o={}){const ud=geo.userData,U={uDay:bugDay,uTime:bugTime,uStride:{value:o.stride??.85},uLift:{value:o.lift??.2},uTar:{value:o.tar??.26},uNeck:{value:new THREE.Vector3(...ud.neck)},uWaist:{value:new THREE.Vector3(...ud.waist)},uMand:{value:new THREE.Vector3(...ud.mand)}};
 const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:o.rough??.34,metalness:0,envMapIntensity:o.env??1.15,side:THREE.DoubleSide});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VDECL)
  .replace('#include <beginnormal_vertex>','vec3 bP,bN;bug(bP,bN);vec3 objectNormal=bN;').replace('#include <begin_vertex>','vec3 transformed=bP;vTint=iTint;vBug=vec4(aLeg.x,aLeg.y,aLeg.w,aBody.w*step(aLeg.x,-.5));vRest=aLeg.x<-.5?position:vec3(position.xy*3.,aLeg.y*.6+aLeg.x);');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uDay;varying vec3 vRest,vTint;varying vec4 vBug;'+NOISE_GLSL)
  .replace('#include <color_fragment>',`#include <color_fragment>
   float eye=vBug.w,hair=vBug.z;float mot=vn3(vRest*26.);
   diffuseColor.rgb*=mix(vTint,vec3(1.),eye);diffuseColor.rgb*=(.78+.44*mot)*(1.-.4*hair);`)
  .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;roughnessFactor=mix(roughnessFactor+.16*(vn3(vRest*60.)-.4),.06,eye);roughnessFactor=mix(roughnessFactor,.62,step(-.5,vBug.x));roughnessFactor=mix(roughnessFactor,.8,hair);`)
  .replace('#include <normal_fragment_maps>',`
   {float fd=length(vViewPosition);float k=clamp(1.-fd/22.,0.,1.)*(1.-hair);
    if(k>.01){vec3 q=vRest*mix(${(o.pit??95).toFixed(1)},150.,eye);float e=.6;float n0=vn3(q);vec3 g=vec3(vn3(q+vec3(e,0,0)),vn3(q+vec3(0,e,0)),vn3(q+vec3(0,0,e)))-n0;normal=normalize(normal-k*mix(${(o.bump??.42).toFixed(2)},.5,eye)*(normalMatrix_f*g));}}`.replace('normalMatrix_f*g','mat3(viewMatrix)*g'))
  .replace('#include <emissivemap_fragment>',`
   {vec3 V=normalize(vViewPosition);float fr=pow(1.-abs(dot(V,normal)),3.);vec3 sd=(viewMatrix*vec4(${[-.5,.7,-.52].join(',')},0.)).xyz;float bk=pow(clamp(dot(-V,normalize(sd)),0.,1.),4.);
    float thin=step(-.5,vBug.x)*.9+hair*.2+.12;
    totalEmissiveRadiance+=diffuseColor.rgb*uDay*(bk*thin*2.4+fr*.35*(1.-eye))${o.irid?`+step(vBug.x,-.5)*(fr*vec3(.10,.22,.30)*(1.-eye)*.6+pow(1.-abs(dot(V,normal)),1.5)*vec3(.05,.0,.06))`:''};}`)};
 m.customProgramCacheKey=()=>'bug'+JSON.stringify(o);
 const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});d.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VDECL).replace('#include <begin_vertex>','vec3 bP,bN;bug(bP,bN);vec3 transformed=bP;')};d.customProgramCacheKey=()=>'bugd';
 return[m,d]}
// A herd draws many insects of one kind: detailed up close, lighter far away, one cheap shadow mesh.
export class Herd{constructor(scene,mk,max,maxHi,o={}){this.max=max;this.maxHi=maxHi;const gh=mk('hi'),gl=mk('lo'),gs=mk('sh');this.L=[];
  const add=(g,n,sh)=>{const[m,d]=bugMaterial(g,o);if(sh){m.colorWrite=false;m.depthWrite=false}const G=g;const a=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4),t=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);a.setUsage(35048);t.setUsage(35048);G.setAttribute('iAnim',a);G.setAttribute('iTint',t);const I=new THREE.InstancedMesh(G,m,n);I.instanceMatrix.setUsage(35048);I.frustumCulled=false;I.castShadow=!!sh;I.receiveShadow=!sh;I.customDepthMaterial=d;I.count=0;scene.add(I);return{I,a,t}};
  this.hi=add(gh,maxHi);this.lo=add(gl,max);this.sh=add(gs,max,1);this.all=[this.hi,this.lo,this.sh]}
 begin(){for(const l of this.all)l.I.count=0}
 put(l,M,x,y,z,w,T){const n=l.I.count;if(n>=l.I.instanceMatrix.count)return;l.I.count=n+1;M.toArray(l.I.instanceMatrix.array,n*16);const a=l.a.array;a[n*4]=x;a[n*4+1]=y;a[n*4+2]=z;a[n*4+3]=w;const t=l.t.array;t[n*3]=T[0];t[n*3+1]=T[1];t[n*3+2]=T[2]}
 add(M,ph,amp,act,seed,tint,near){this.put(near&&this.hi.I.count<this.maxHi?this.hi:this.lo,M,ph,amp,act,seed,tint);this.put(this.sh,M,ph,amp,act,seed,tint)}
 end(){for(const l of this.all){l.I.instanceMatrix.needsUpdate=l.a.needsUpdate=l.t.needsUpdate=true}}}
