// Lickety Swing: rules and physics only (no graphics), so a robot can test it.
export const T = {
  reach: 18, gAir: 24, gSwing: 34, vMax: 31, pump: 9, zone: 350,
  feverNeed: 25, feverTime: 6.5,
};
export function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

export function newRun(seed=1){
  const s={r:rng(seed),t:0,x:0,y:1.15,vx:0,vy:0,mode:'sit',a:null,L:0,last:null,target:null,
    anchors:[],flies:[],pads:[{x:0,r:2.6,id:0}],bees:[],ev:[],id:1,genX:0,prevY:13,
    dist:0,score:0,coins:0,flow:0,bestFlow:0,perfects:0,loops:0,bees_hit:0,smashed:0,grabs:0,pops:0,
    hp:3,fever:0,meter:0,feverN:0,stun:0,swingAng:0,gold:false,revived:false,air:0,held:false,holdT:0};
  gen(s); return s;
}
export const mult=s=>Math.min(8,1+Math.floor(s.flow/3))*(s.fever>0?2:1);

function gen(s){
  const r=s.r;
  while(s.genX<s.x+75){
    const n=s.anchors.length?s.n=(s.n||0)+1:0, d=s.genX, hard=clamp(d/1800,0,1), far=clamp((d-1500)/3500,0,1);
    const x=n===0?9:s.genX+11+r()*(1.8+2.6*hard)+hard*1.2+far*2.2;
    const y=n===0?12.5:clamp(s.prevY+(r()-.5)*(3+4*hard),10.5,17);
    let kind='bloom';
    if(d>120){const k=r(); if(k<.12+.1*hard)kind='moth'; else if(k<.2+.22*hard)kind='brittle'; else if(k>.93)kind='boost';}
    const a={id:s.id++,x,y,bx:x,by:y,kind,hold:0,dead:false,ph:r()*6.28,used:false};
    s.anchors.push(a);
    if(n>0){
      const px=s.genX, mid=(px+x)/2, top=(s.prevY+y)/2-2.6+r()*1.6;
      const c=3+Math.floor(r()*3), w=5.2;
      if(r()<.82) for(let i=0;i<c;i++){const u=c>1?i/(c-1)*2-1:0; s.flies.push({id:s.id++,x:mid+u*w*.5,y:top-u*u*1.5,ph:r()*6.28,big:false});}
      if(r()<.25) for(let i=-1;i<=1;i++) s.flies.push({id:s.id++,x:x+i*1.7,y:y-8.2+i*i*.5,ph:r()*6.28,big:false});
      if(r()<.05+.03*hard) s.flies.push({id:s.id++,x:mid,y:top+3.2,ph:0,big:true});
      const beeP=d<160?0:.13+.25*hard+.2*far;
      if(r()<beeP){const low=r()<.5; s.bees.push({id:s.id++,x:mid+(r()-.5)*2,by:low?4.2:top+3.4,y:0,amp:1+r()*1.6,ph:r()*6.28,sp:1.4+r()*1.2,dead:false});}
      const padP=d<220?1:clamp(.8-hard*.5-far*.2,.1,1);
      if(r()<padP) s.pads.push({id:s.id++,x:mid+(r()-.5)*3,r:2.5-hard*.7});
    }
    s.prevY=y; s.genX=x;
  }
  const cut=s.x-45;
  for(const k of['anchors','flies','pads','bees']) if(s[k].length&&s[k][0].x<cut) s[k]=s[k].filter(o=>o.x>=cut);
}

function pick(s){
  let best=null,bc=1e9;
  for(const a of s.anchors){
    if(a.dead)continue; const dx=a.x-s.x,dy=a.y-s.y;
    if(dy<1.5||dx<-4||dx*dx+dy*dy>T.reach*T.reach)continue;
    let c=Math.abs(dx-7.5)+Math.abs(dy-8)*.25; if(dx<0)c+=9; if(a===s.last)c+=12;
    if(c<bc){bc=c;best=a}
  }
  return best;
}
const say=(s,k,o)=>s.ev.push({k,x:s.x,y:s.y,...o});
function add(s,p){s.score+=Math.round(p)}

export function release(s,forced){
  const a=s.a; if(!a)return; s.a=null; s.mode='air'; s.last=a; s.air=0;
  if(forced)return say(s,'drop',{});
  let v=Math.hypot(s.vx,s.vy)||1;
  if(s.gold){
    const nv=Math.min(T.vMax,Math.max(v+2.5,19)); s.vx*=nv/v; s.vy*=nv/v; s.flow++; s.perfects++;
    s.bestFlow=Math.max(s.bestFlow,s.flow); add(s,10*mult(s)); say(s,'perfect',{n:s.flow,p:10*mult(s)});
  } else { s.vy+=1.5; say(s,'release',{}); }
  s.gold=false;
}

export function step(s,dt,hold){
  if(s.mode==='dead')return;
  s.t+=dt; const press=hold&&!s.held; s.held=hold;
  for(const a of s.anchors) if(a.kind==='moth'){a.x=a.bx+Math.sin(s.t*1.1+a.ph)*1.8;a.y=a.by+Math.sin(s.t*1.9+a.ph)*.9}
  for(const b of s.bees)b.y=b.by+Math.sin(s.t*b.sp+b.ph)*b.amp;
  if(s.mode==='sit'){ s.target=pick(s); if(press){s.mode='air';s.vx=12;s.vy=13;say(s,'jump',{})} return; }
  if(s.stun>0)s.stun-=dt;
  if(s.fever>0){s.fever-=dt;if(s.fever<=0){s.fever=0;say(s,'feverEnd',{})}}
  s.target=pick(s);
  if(s.mode==='air'){
    s.air+=dt;
    s.vy-=T.gAir*dt; s.x+=s.vx*dt; s.y+=s.vy*dt;
    if(hold&&s.stun<=0&&s.target&&(press||s.air>.12)){
      const a=s.target; s.a=a; s.mode='swing'; s.swingAng=0;
      const dx=s.x-a.x,dy=s.y-a.y; s.L=Math.hypot(dx,dy);
      const sp=Math.hypot(s.vx,s.vy), tx=-dy/s.L, ty=dx/s.L; let vt=s.vx*tx+s.vy*ty;
      const dir=vt>=-2?1:-1; vt=dir*Math.max(Math.abs(vt),sp*.88,11); s.vx=tx*vt; s.vy=ty*vt;
      s.grabs++; if(!a.used){a.used=true; add(s,2*mult(s))}
      if(a.kind==='boost'){s.vx*=1.35;s.vy*=1.35;say(s,'boost',{})}
      say(s,'grab',{a});
    } else if(press&&!s.target) say(s,'miss',{});
  } else {
    const a=s.a; a.hold+=dt;
    s.L=Math.max(3.2,s.L-1.1*dt); const maxL=a.y-2.6; if(s.L>maxL)s.L=Math.max(maxL,s.L-13*dt);
    s.vy-=T.gSwing*dt;
    const sp0=Math.hypot(s.vx,s.vy)||1;
    if(s.vx>0&&s.y<a.y){s.vx+=s.vx/sp0*T.pump*dt;s.vy+=s.vy/sp0*T.pump*dt}
    const ox=s.x-a.x,oy=s.y-a.y;
    s.x+=s.vx*dt; s.y+=s.vy*dt;
    let dx=s.x-a.x,dy=s.y-a.y,d=Math.hypot(dx,dy)||1;
    s.x=a.x+dx/d*s.L; s.y=a.y+dy/d*s.L;
    const vr=(s.vx*dx+s.vy*dy)/d; s.vx-=vr*dx/d; s.vy-=vr*dy/d;
    let v=Math.hypot(s.vx,s.vy)||1; if(v>T.vMax){s.vx*=T.vMax/v;s.vy*=T.vMax/v;v=T.vMax}
    s.swingAng+=Math.atan2(ox*dy-oy*dx,ox*dx+oy*dy);
    if(Math.abs(s.swingAng)>6.28){s.swingAng=0;s.loops++;s.flow++;s.bestFlow=Math.max(s.bestFlow,s.flow);add(s,40*mult(s));say(s,'loop',{p:40*mult(s)})}
    const ang=Math.atan2(s.vy,s.vx); s.gold=s.vx>0&&ang>.33&&ang<1.02&&v>10&&s.x>a.x;
    if(a.kind==='brittle'&&a.hold>1.15){a.dead=true;say(s,'snap',{a});release(s,true)}
    else if(!hold)release(s);
  }
  // snacks
  const mag=s.fever>0?4.2:1.9;
  for(let i=s.flies.length;i--;){const f=s.flies[i]; const dx=f.x-s.x,dy=f.y-s.y;
    if(dx*dx+dy*dy<mag*mag){s.flies.splice(i,1); const n=f.big?10:1; s.coins+=n; s.pops++; if(f.big&&s.hp<3){s.hp++;say(s,'heal',{})} add(s,3*n*mult(s)); say(s,'eat',{f,n});
      if(s.fever<=0){s.meter+=f.big?6:1; if(s.meter>=T.feverNeed){s.meter=0;s.fever=T.feverTime;s.feverN++;say(s,'fever',{})}}}}
  for(const b of s.bees){ if(b.dead)continue; const dx=b.x-s.x,dy=b.y-s.y;
    if(dx*dx+dy*dy<2.4){b.dead=true;
      if(s.fever>0){s.smashed++;add(s,25*mult(s));say(s,'smash',{b,p:25*mult(s)})}
      else{ if(s.a)release(s,true); s.stun=.35; s.flow=0; s.vx=Math.max(6,s.vx*.55); s.vy=9; s.bees_hit++; s.hp--; say(s,'ouch',{b}); if(s.hp<=0){s.mode='dead';s.a=null;say(s,'dead',{bee:true});return} }}}
  if(s.y<1.1&&s.vy<0){
    const p=s.pads.find(p=>Math.abs(p.x-s.x)<p.r+.7);
    if(p||s.fever>0){ if(s.a)release(s,true); s.y=1.1; s.vy=16.5; s.vx=Math.max(s.vx*.92,11); if(s.fever<=0)s.flow=0; s.last=null; say(s,'bounce',{p}) }
    else if(s.y<.1){ s.mode='dead'; say(s,'dead',{}) }
  }
  if(s.x>s.dist){const d0=Math.floor(s.dist);s.dist=s.x;s.score+=Math.floor(s.dist)-d0; if(Math.floor(d0/T.zone)<Math.floor(s.dist/T.zone))say(s,'zone',{z:Math.floor(s.dist/T.zone)})}
  gen(s);
}
export function revive(s){ s.mode='air';s.hp=Math.max(s.hp,2);s.y=2;s.vy=19;s.vx=12;s.a=null;s.last=null;s.fever=3.5;s.stun=0;s.revived=true;s.flow=0; say(s,'revive',{}) }

// Robot player: title screen demo and automatic tests. skill 0..1
export function bot(s,skill=1,rnd=Math.random){
  if(s.mode==='sit')return true;
  if(s.mode==='swing'){ const ang=Math.atan2(s.vy,s.vx); const want=.62+(1-skill)*(rnd()-.5)*1.6;
    return !(s.x>s.a.x&&s.vx>0&&ang>want); }
  if(s.held)return false; // finger must lift first
  const t=s.target; if(!t||t===s.last)return s.y<4&&!!t;
  return t.x-s.x>1&&(s.vy<3||s.y<6);
}
