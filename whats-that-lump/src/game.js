// The rules. No drawing in here, so robot players can test it.
import {F,H,W,L} from './field.js';
import {TIERS,COUNT,NOISE} from './data.js';
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const nEff=n=>14*(1-Math.exp(-(n-1)/12));
export const EAT=.68, BOSS=3.5, HZ=-L+1.5;
export function newNight(night,up,seed=(Math.random()*1e9)|0){const r=rng(seed),items=[];
  for(let t=7;t>=0;t--)for(let i=0;i<COUNT[t];i++){const rad=TIERS[t]*(.92+r()*.16);for(let k=0;k<40;k++){const x=(r()*2-1)*(W-rad*.9),z=-L+5.2+r()*(2*L-6-rad),dl=Math.hypot(x,z-L+6);if(dl<rad+1.5||(dl<7&&t>3&&dl<rad+4))continue;
    if(items.some(o=>(o.x-x)**2+(o.z-z)**2<(o.r+rad)**2*.86))continue;items.push({t,x,z,r:rad,ry:r()*6.28,vx:0,vz:0,vy:0,y:0,fly:0,hop:0,tint:r(),i:items.length});break}}
  const R0=.56+up.big*.03;
  const g={night,up,rand:r,items,R:R0,R0,mass:0,k:.158-nEff(night)*.0019,time:92-nEff(night)*1+up.time*4,t:0,noise:0,w:'sleep',wt:0,looks:0,hearts:3,coins:0,ate:0,combo:0,ct:0,state:'play',tier:0,sp:0,stop:9,hx:0,hz:-1,ev:[],quiet:4,boss:false,gulp:0,inv:0,close:0};
  Object.assign(F,{x:0,z:L-6,R:R0,amp:1,fx:0,fz:-1});F.tail.forEach((p,i)=>{p.x=0;p.z=L-6+(i+1)*.3});F.rip.a=0;g.tier=tierOf(g);return g}
export const tierOf=g=>{let n=0;while(n<8&&TIERS[n]<=g.R*EAT)n++;return n};
const targetR=g=>Math.sqrt(g.R0*g.R0+g.k*g.mass);
export const prog=g=>Math.min(1,Math.max(0,(g.R-g.R0)/(BOSS-g.R0)));
// ix,iz: which way the finger pulls (length 0..1). hold: finger is down
export function step(g,dt,ix,iz,hold){const ev=(...a)=>g.ev.push(a);g.t+=dt;F.rip.t+=dt;F.rip.a*=Math.exp(-1.6*dt);
  if(g.state==='gulp'){g.gulp+=dt;F.x+=(0-F.x)*Math.min(1,5*dt);F.z+=(-L+2.2-F.z)*Math.min(1,5*dt);F.amp+=(1.15-F.amp)*Math.min(1,8*dt);if(g.gulp>1.5){g.state='won';ev('won')}moveItems(g,dt);tail(g,dt);return}
  if(g.state!=='play'){moveItems(g,dt);return}
  g.time-=dt;g.inv=Math.max(0,g.inv-dt);
  const len=Math.min(1,Math.hypot(ix,iz)),go=hold&&len>.12&&g.inv<1.1,top=(4.6+g.R*1.35)*(1+g.up.fast*.03);
  const want=go?top*(.35+.65*len):0;g.sp+=(want-g.sp)*Math.min(1,(want>g.sp?7:15)*dt);if(!go&&g.sp<.12)g.sp=0;
  if(go){const a=Math.atan2(g.hz,g.hx),b=Math.atan2(iz,ix);let d=b-a;d=Math.atan2(Math.sin(d),Math.cos(d));const n=a+d*Math.min(1,13*dt);g.hx=Math.cos(n);g.hz=Math.sin(n)}
  F.fx=g.hx;F.fz=g.hz;F.x+=g.hx*g.sp*dt;F.z+=g.hz*g.sp*dt;const m=g.R*.72;F.x=Math.min(W-m,Math.max(m-W,F.x));F.z=Math.min(L-m,Math.max(HZ+m*.5,F.z));
  g.stop=g.sp>.6?0:g.stop+dt;F.amp+=((hold||g.sp>1.2?1:.34)-F.amp)*Math.min(1,(hold?9:11)*dt);
  g.R+=(targetR(g)-g.R)*Math.min(1,6*dt);F.R=g.R;tail(g,dt);
  // eating
  g.ct-=dt;if(g.ct<=0)g.combo=0;const tr=tierOf(g);if(tr>g.tier){g.tier=tr;ev('tier',tr);for(const o of g.items)if(o.t===tr-1&&!o.fly)o.vy=4.5}
  for(let i=g.items.length-1;i>=0;i--){const o=g.items[i];if(o.r>g.R*EAT||o.fly>.25)continue;const dx=o.x-F.x,dz=o.z-F.z;if(dx*dx+dz*dz<(g.R*.86)**2&&F.amp>.5){g.items.splice(i,1);g.combo++;g.ct=1.1;g.mass+=o.r*o.r;g.ate++;const c=[1,1,2,4,8,16,30,50][o.t];g.coins+=c;g.noise+=NOISE[o.t]*(1-g.up.soft*.05);ev('eat',o,g.combo,c)}}
  moveItems(g,dt);
  // the sleeper
  g.wt+=dt;const N=nEff(g.night);
  if(g.w==='sleep'){g.quiet-=dt;g.noise=Math.max(0,g.noise+dt*(g.sp>.6?(8+N*.22)*(1-g.up.soft*.05):-9));if(g.quiet>0)g.noise=Math.min(g.noise,60);if(g.noise>=100){g.w='stir';g.wt=0;g.sl=Math.max(.72,1.15-N*.02)*(.9+g.rand()*.25);ev('stir')}}
  else if(g.w==='stir'){if(g.wt>g.sl){g.w='awake';g.wt=0;g.looks++;g.stopAt=g.stop;g.al=1.5+g.rand()*1.1+N*.05;ev('wake')}}
  else if(g.w==='awake'){if(g.wt>.28&&g.sp>.9&&g.inv<=0){caught(g,ev)}else if(g.wt>g.al){const cl=g.stopAt<.32,c=(cl?15:6)+g.night;g.coins+=c;if(cl)g.close++;ev('safe',cl,c);back(g)}}
  if(!g.boss&&g.R>=BOSS){g.boss=true;ev('boss')}
  if(g.boss&&F.z<HZ+g.R*1.25&&Math.abs(F.x)<5.5){g.state='gulp';g.gulp=0;g.coins+=60+g.night*15;F.rip={x:0,z:-L+2,t:0,a:.7};for(const o of g.items)o.vy=5;ev('gulp');return}
  if(g.time<=0){g.state='lost';g.why='time';ev('lost')}}
function back(g){g.w='sleep';g.wt=0;g.noise=0;g.quiet=2.5;}
function caught(g,ev){g.hearts--;g.inv=1.6;g.sp=0;F.rip={x:F.x,z:F.z,t:0,a:.55};ev('slap');
  let lose=g.mass*.22,n=0;g.mass-=lose;while(lose>.02&&n<16){let t=Math.min(g.tier-1,6);while(t>0&&TIERS[t]**2>lose*.5)t--;const r=TIERS[t];lose-=r*r;n++;const a=g.rand()*6.28,s=4+g.rand()*5;g.items.push({t,x:F.x,z:F.z,r,ry:a,vx:Math.cos(a)*s,vz:Math.sin(a)*s,vy:7+g.rand()*4,y:g.R,fly:1.2,hop:0,tint:g.rand(),i:900+n+(g.sid=(g.sid||0)+1)*20})}
  if(g.hearts<=0){g.state='lost';g.why='caught';ev('lost')}back(g);g.w='awake';g.wt=-.6;g.al=1.2;g.stopAt=9}
function tail(g){let px=F.x-F.fx*g.R*.7,pz=F.z-F.fz*g.R*.7;const s=g.R*.27;for(const p of F.tail){const dx=p.x-px,dz=p.z-pz,d=Math.hypot(dx,dz)||1;p.x=px+dx/d*s;p.z=pz+dz/d*s;px=p.x;pz=p.z}}
export function moveItems(g,dt){const R=g.R*2.1,rip=F.rip.a>.05;for(const o of g.items){
  if(o.fly>0||o.vy!==0||o.hop>0){o.vy-=22*dt;o.hop+=o.vy*dt;if(o.hop<=0){o.hop=0;o.vy=o.vy<-3?-o.vy*.35:0;if(o.vy===0)o.fly=0}if(o.fly>0)o.fly=Math.max(.01,o.fly-dt)}
  const dx=o.x-F.x,dz=o.z-F.z,d2=dx*dx+dz*dz,near=d2<(R+o.r)**2;
  if(near&&g.state==='play'&&!o.fly){const e=.12,gx=(H(o.x+e,o.z)-H(o.x-e,o.z))/(2*e),gz=(H(o.x,o.z+e)-H(o.x,o.z-e))/(2*e),k=o.r>g.R*EAT?13/(1+o.r*.8):7;o.vx-=gx*k*dt;o.vz-=gz*k*dt}
  if(o.vx||o.vz){const f=Math.exp(-(o.fly?.6:3.6)*dt);o.vx*=f;o.vz*=f;o.x+=o.vx*dt;o.z+=o.vz*dt;o.ry+=(o.vx-o.vz)*dt*.25;const m=o.r*.8;if(Math.abs(o.x)>W-m){o.x=Math.sign(o.x)*(W-m);o.vx*=-.4}if(o.z>L-m){o.z=L-m;o.vz*=-.4}if(o.z<-L+4.6+m*.5){o.z=-L+4.6+m*.5;o.vz*=-.4}
    if(Math.abs(o.vx)+Math.abs(o.vz)<.02){o.vx=o.vz=0}else if(!o.fly)for(const p of g.items)if(p!==o&&!p.fly){const ax=p.x-o.x,az=p.z-o.z,rr=(p.r+o.r)*.85,q=ax*ax+az*az;if(q<rr*rr&&q>1e-6){const d=Math.sqrt(q),c=(rr-d)/d,mo=o.r*o.r,mp=p.r*p.r,s=mo+mp;p.x+=ax*c*mo/s;p.z+=az*c*mo/s;o.x-=ax*c*mp/s;o.z-=az*c*mp/s}}}
  o.near=near||rip}}
export function bot(g,skill=1){ // a robot player: eats what is near, freezes when the sleeper stirs
  if(g.w==='stir'&&g.wt>(1-skill)*1.1+.2)return[0,0,false];if(g.w==='awake')return[0,0,g.rand()<.0004/skill];
  if(g.boss){const x=-F.x,z=-L-F.z,d=Math.hypot(x,z);return[x/d,z/d,true]}
  let b=null,bs=-1;for(const o of g.items){if(o.r>g.R*EAT*.98)continue;const d=Math.hypot(o.x-F.x,o.z-F.z),s=o.r*o.r/(d*d*.25+d+.6);if(s>bs){bs=s;b=o}}
  if(!b)return[0,-1,true];const x=b.x-F.x,z=b.z-F.z,d=Math.hypot(x,z)||1;return[x/d,z/d,true]}
