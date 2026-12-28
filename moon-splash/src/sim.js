import {G,FLOOR,PLACES} from './data.js';
const TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v, wrap=a=>{a=(a+Math.PI)%TAU;return(a<0?a+TAU:a)-Math.PI};
export {wrap,cl};
export const vmax=up=>98+up.tail*15;
export function newRun(up,demo){
  const s=30+up.tail*2.5;
  return {up,demo,x:0,y:-14,a:-.3,s,vx:s,vy:0,air:false,t:0,rot:0,spin:0,lock:0,combo:0,bestCombo:0,kx:-75,stars:0,items:[],nextX:70,id:1,
    peak:0,jumpPeak:0,maxFlips:0,bounces:0,kicks:0,place:0,over:false,stun:0,safe:4,hold:false,airT:0,touched:{},hits:0};
}
const add=(r,o)=>{o.id=r.id++;r.items.push(o);return o};
export const super_=r=>r.combo>=4;
export const airLeft=r=>(r.vy+Math.sqrt(Math.max(0,r.vy*r.vy+2*G*Math.max(0,r.y))))/G;
// Put things on the exact path of this jump, so the sky always has something to do.
export function planSky(r,rnd){
  r.items=r.items.filter(i=>!i.sky);
  const T=airLeft(r),at=t=>[r.x+r.vx*t,r.y+r.vy*t-G*t*t/2]; if(T<1.1)return;
  const star=t=>{const p=at(t);if(p[1]>4)add(r,{k:'star',sky:1,x:p[0],y:p[1]})};
  if(T<2){for(let i=-2;i<=2;i++)star(T/2+i*.11);return}
  let t=r.kicks?.75:.85,last='',n=0;
  while(t<T-1){
    const p=at(t),q=rnd(); let k='stars';
    if(p[1]>9&&last!=='bounce'&&q<.5&&r.kicks+n<2+(r.jumps>7)+(r.jumps>14)){k='bounce';n++}
    else if(p[1]>30&&r.t>25&&q>.72&&last!=='storm')k='storm';
    if(k==='stars')for(let i=0;i<3;i++)star(t+i*.13); else add(r,{k,sky:1,x:p[0],y:p[1]});
    last=k; t+=(k==='stars'?.95:1.15)+rnd()*.35;
  }
}
function spawnSea(r,rnd){
  while(r.nextX<r.x+230){
    const x=r.nextX,q=rnd(),hard=cl(r.t/110,0,1);
    if(q<.42){const y=-12-rnd()*34,h=(rnd()-.5)*16,n=5+(rnd()*4|0);for(let i=0;i<n;i++)add(r,{k:'star',x:x+i*4,y:cl(y+Math.sin(i/n*Math.PI)*h,-60,-5)})}
    else if(q<.42+.18+hard*.2&&r.t>5)add(r,{k:'jelly',x,y:-14-rnd()*38,p:rnd()*6});
    else if(q<.86)add(r,{k:'ring',x,y:-16-rnd()*26});
    r.nextX+=34-hard*8+rnd()*22;
  }
}
export function step(r,hold,dt,ev,rnd=Math.random){
  if(r.over)return; r.t+=dt; r.hold=hold; const up=r.up,vm=vmax(up);
  if(r.stun>0)r.stun-=dt; if(r.lock>0)r.lock-=dt;
  if(!r.air){
    let tg=hold?-1.35:1.28; const deep=(FLOOR+16)-r.y; if(deep>0)tg=Math.max(tg,-1.35+deep*.2);
    const rate=2.7+r.s*.021; r.a+=cl((tg-r.a)*6,-rate,rate)*dt;
    const sn=Math.sin(r.a); r.s-=sn*(sn<0?17:6)*dt;
    const cr=26+up.tail*1.2; r.s+=r.s>cr?-(r.s-cr)*.07*dt:(cr-r.s)*1.2*dt; r.s=cl(r.s,9,vm);
    r.vx=Math.cos(r.a)*r.s; r.vy=sn*r.s; r.x+=r.vx*dt; r.y+=r.vy*dt;
    if(r.y<FLOOR+4)r.y=FLOOR+4;
    if(r.y>0){r.air=true;r.airT=0;r.rot=0;r.kicks=0;r.jumpPeak=0;r.jumps=(r.jumps||0)+1;r.spin=0;planSky(r,rnd);ev('launch',r.s)}
  }else{
    r.airT+=dt; r.vy-=G*dt; r.x+=r.vx*dt; r.y+=r.vy*dt;
    const dir=Math.atan2(r.vy,r.vx),sp=hold&&r.lock<=0?8.2:0;
    r.spin+=(sp-r.spin)*Math.min(1,dt*18);
    if(sp){const f=Math.floor(r.rot/TAU);r.a+=r.spin*dt;r.rot+=r.spin*dt;if(Math.floor(r.rot/TAU)>f)ev('flip',f+1)}
    else{r.a+=r.spin*dt;r.rot+=r.spin*dt;const d=wrap(dir-r.a);r.a+=cl(d*7,-4.2,4.2)*dt}
    if(r.y>r.peak)r.peak=r.y; if(r.y>r.jumpPeak)r.jumpPeak=r.y;
    const pl=PLACES[r.place]; if(pl&&r.y>=pl.h){r.place++;ev('place',pl);
      if(pl.body){r.vy=Math.min(r.vy*.35,40);r.stars+=pl.h/6|0;r.touched[pl.body]=1;planSky(r,rnd)}else r.stars+=5+r.place*5}
    if(r.y<0&&r.vy<0){
      const d=Math.abs(wrap(dir-r.a)),flips=Math.floor((r.rot+.9)/TAU),sp0=Math.hypot(r.vx,r.vy); r.air=false; r.maxFlips=Math.max(r.maxFlips,flips);
      r.items=r.items.filter(i=>!i.sky); let g;
      if(d<.34){g=2;r.combo++;r.s=sp0+5+up.splash*1.1+Math.min(flips,10)*(1.9+up.splash*.12)}
      else if(d<.95){g=1;r.s=sp0+2+Math.min(flips,6)}
      else{g=0;r.combo=0;r.s=sp0*.5;r.stun=.5}
      r.bestCombo=Math.max(r.bestCombo,r.combo); r.s=Math.min(r.s,vm); r.a=dir; if(g&&flips)r.stars+=Math.min(flips,20);
      ev('land',{g,flips,sp:sp0,peak:r.jumpPeak});
    }
  }
  spawnSea(r,rnd);
  // things to touch
  const mg=3.4+up.magnet*1.6;
  for(const i of r.items){ if(i.dead)continue; const dx=i.x-r.x,dy=i.y-r.y,d=Math.hypot(dx,dy);
    if(i.k==='star'){ if(d<mg+(r.air?1.5:0)||i.pull){i.pull=(i.pull||0)+dt;const f=Math.min(1,i.pull*7);i.x+=(r.x-i.x)*f;i.y+=(r.y-i.y)*f;if(d<2.6||i.pull>.3){i.dead=1;r.stars++;ev('star',i)}} }
    else if(i.k==='jelly'){ i.y+=Math.sin(r.t*1.6+i.p)*2.2*dt; if(d<3.7&&!r.air){i.dead=1; if(super_(r)){r.stars+=3;ev('smash',i)}else{r.combo=0;r.s*=.45;r.stun=.7;r.hits++;ev('hit',i)}} }
    else if(i.k==='ring'){ if(Math.abs(dx)<2.4&&Math.abs(dy)<5&&!r.air){i.dead=1;r.s=Math.min(vm,r.s+9);ev('ring',i)} }
    else if(i.k==='bounce'){ if(d<5.2){i.dead=1; if(hold){r.kicks++;r.bounces++;r.vy=Math.max(r.vy,6)+20+up.kick*2.2;r.stars+=2;planSky(r,rnd);ev('bounce',i)}else ev('pop',i)} }
    else if(i.k==='storm'){ if(d<5.4){i.dead=1; if(hold){r.combo=0;r.lock=.7;r.spin=0;r.vy=Math.min(r.vy*.4,8);r.vx*=.85;planSky(r,rnd);ev('zap',i)}else{r.stars+=4;ev('calm',i)}} }
  }
  r.items=r.items.filter(i=>!i.dead&&(i.sky?i.x>r.x-60:i.x>r.x-90));
  // the kraken only chases while you are in the water
  if(r.safe>0)r.safe-=dt;
  const ks=(15+r.t*.3+Math.max(0,r.t-110)*.35)*(r.air?.3:1); r.kx+=ks*dt; r.kx=Math.max(r.kx,r.x-130);
  if(!r.demo&&!r.air&&r.safe<=0&&r.x-r.kx<9){r.over=true;ev('caught')}
}
export function revive(r){r.over=false;r.kx=r.x-120;r.s=60;r.a=.9;r.safe=4;r.combo=0;r.stun=0}
export function bot(r,skill=1){
  if(!r.air){ if(r.botDive===undefined)r.botDive=true; const depth=Math.min(46,16+r.s*.32);
    if(r.y<-depth)r.botDive=false; let h=r.botDive;
    for(const i of r.items)if(i.k==='jelly'&&!super_(r)&&i.x>r.x&&i.x-r.x<r.s*.45&&Math.abs(i.y-(r.y+Math.tan(cl(r.a,-1.2,1.2))*(i.x-r.x)))<6)h=i.y>r.y; return h }
  r.botDive=true; const T=airLeft(r); if(T<.62/skill)return false;
  for(const i of r.items)if(i.k==='storm'){const t=(i.x-r.x)/r.vx;if(t>-.15&&t<.3)return false}
  return true;
}
