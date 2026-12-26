// The match itself: movement, weapons, hits, grenades, the breach charge, rounds and scores.
// This file decides everything that matters (it is "authoritative"). Players only send what they want to do
// (move, look, fire) through src/net.js; hits, damage, ammunition and speed are worked out here, so a client cannot
// cheat by lying about them. It uses plain numbers only: no drawing, no browser. A game server can run it unchanged.
import {Level,STEP} from './level.js';
import {Bots} from './bots.js';
export const ATK=0,DEF=1,SIDE=['VANGUARD','AEGIS'];
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
export const EYE=1.62,EYE_C=1.08,TALL=1.8,TALL_C=1.25,RAD=.32;

/* ---------- easy things to change ---------- */
// dmg per bullet, head / leg = how much more or less a hit there does, rpm = shots a minute, mag / res = bullets loaded / spare,
// rel = reload seconds, hip / ads = how wide shots spread from the hip / aiming, bloom = spread added by each shot,
// kick = recoil [up, sideways], range = [full damage up to, weakest from, weakest strength], mob = how fast you move with it,
// zoom = how much aiming magnifies, pel = pellets, scope = 1 small scope, 2 big scope.
export const WEAPONS={
 kestrel:{n:'KESTREL AR-7',cls:'Assault rifle',slot:0,model:'ar',dmg:30,head:4,leg:.75,rpm:620,mag:30,res:90,rel:2.3,auto:1,hip:.0035,ads:0,bloom:.0004,kick:[.0028,0],range:[30,70,.72],mob:.95,zoom:1.35,snd:'ar'},
 wasp:{n:'WASP-9',cls:'Submachine gun',slot:0,model:'smg',dmg:23,head:3,leg:.8,rpm:880,mag:30,res:120,rel:1.9,auto:1,hip:.0045,ads:.0006,bloom:.0004,kick:[.0022,0],range:[14,40,.55],mob:1.04,zoom:1.2,snd:'smg'},
 bulwark:{n:'BULWARK 12',cls:'Shotgun',slot:0,model:'shotgun',dmg:14,head:1.5,leg:.8,rpm:68,mag:6,res:24,rel:2.6,auto:0,hip:.045,ads:.038,bloom:0,kick:[.014,0],range:[7,22,.2],mob:.97,zoom:1.15,pel:9,snd:'sg'},
 longbow:{n:'LONGBOW DMR',cls:'Marksman rifle',slot:0,model:'dmr',dmg:52,head:2.2,leg:.8,rpm:240,mag:12,res:48,rel:2.6,auto:0,hip:.004,ads:0,bloom:.0006,kick:[.006,0],range:[60,110,.85],mob:.92,zoom:2.6,scope:1,snd:'dmr'},
 halcyon:{n:'HALCYON .338',cls:'Sniper rifle',slot:0,model:'sniper',dmg:120,head:2,leg:.75,rpm:42,mag:5,res:20,rel:3.3,auto:0,hip:.022,ads:0,bloom:0,kick:[.014,0],range:[200,300,.9],mob:.86,zoom:5,scope:2,snd:'snp'},
 anvil:{n:'ANVIL LMG',cls:'Machine gun',slot:0,model:'lmg',dmg:29,head:3.5,leg:.75,rpm:700,mag:60,res:120,rel:4.2,auto:1,hip:.0055,ads:.0008,bloom:.0004,kick:[.003,0],range:[32,75,.75],mob:.84,zoom:1.3,snd:'lmg'},
 fang:{n:'FANG 9',cls:'Pistol',slot:1,model:'pistol',dmg:27,head:3,leg:.8,rpm:420,mag:13,res:52,rel:1.6,auto:0,hip:.003,ads:0,bloom:.0006,kick:[.0045,0],range:[16,45,.6],mob:1.06,zoom:1.15,snd:'pst'},
 regent:{n:'REGENT .357',cls:'Revolver',slot:1,model:'revolver',dmg:58,head:2.2,leg:.8,rpm:150,mag:6,res:30,rel:2.7,auto:0,hip:.003,ads:0,bloom:.001,kick:[.01,0],range:[24,60,.7],mob:1.04,zoom:1.2,snd:'rev'},
 talon:{n:'TALON',cls:'Knife',slot:2,model:'knife',melee:1,dmg:55,rpm:105,mob:1.1,zoom:1,snd:'knife'}};
export const GEAR={frag:{n:'FRAG GRENADE',d:'Explodes 2.4 seconds after the throw.',fuse:2.4},smoke:{n:'SMOKE GRENADE',d:'A cloud nobody can see through, for 15 seconds.',fuse:1.6},flash:{n:'FLASHBANG',d:'Blinds anyone looking at it.',fuse:1.5}};
export const MODES={
 comp:{n:'COMPETITIVE',d:'Ranked 5v5. Plant the breach charge or stop it. First to 7 rounds; sides swap after round 6.',obj:1,win:7,half:6,time:105,freeze:7,size:5,ranked:1},
 casual:{n:'CASUAL',d:'Unranked 5v5 breach. First to 4 rounds; sides swap after round 3.',obj:1,win:4,half:3,time:105,freeze:5,size:5},
 tdm:{n:'TEAM DEATHMATCH',d:'5v5 with respawns. First team to 40 eliminations wins.',kills:40,time:420,size:5,respawn:3,regen:1},
 ffa:{n:'FREE FOR ALL',d:'Ten operators, no teams. First to 20 eliminations wins.',ffa:1,kills:20,time:420,size:5,respawn:2.5,regen:1},
 gun:{n:'GUN GAME',d:'Each elimination hands you the next weapon. The last one is the knife.',ffa:1,gun:1,time:600,size:5,respawn:2,regen:1},
 train:{n:'TRAINING ARENA',d:'Targets on the plaza. No clock, no end to the ammunition.',train:1,size:1}};
export const LADDER=['wasp','kestrel','bulwark','anvil','longbow','regent','fang','halcyon','talon'];
export const PLANT=3.2,DEFUSE=5,FUSE=40;

export class Sim{
 // cfg: {mode, rules (changes to MODES[mode]), seed, players:[{name,bot,team,skill,op,loadout:{pri,sec,gear}}]}
 constructor(cfg,MAP){this.cfg=cfg;this.M=MAP;this.L=new Level(MAP);this.R={...MODES[cfg.mode],...(cfg.rules||{})};this.modeId=cfg.mode;let s=(cfg.seed||1)>>>0;this.rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
  this.P=[];this.ev=[];this.t=0;this.nades=[];this.smokes=[];this.score=[0,0];this.side=[cfg.side??ATK,1-(cfg.side??ATK)];this.round=0;this.phase='wait';this.phaseT=0;this.clock=this.R.time||0;this.intel=Array.from({length:24},()=>({}));this.charge={state:'none'};this.plan=[{},{}];this.winner=null;this.hist=[];
  for(const d of cfg.players)this.add(d);this.bots=new Bots(this);
  if(this.R.train)this.setupTraining();
  if(this.R.obj)this.startRound();else{this.phase='freeze';this.phaseT=this.R.train?.1:3;this.P.forEach((p,i)=>this.spawn(p,i))}}
 add(d){const p={id:this.P.length,name:d.name,bot:!!d.bot,dummy:!!d.dummy,team:d.team,skill:d.skill??1,op:d.op||0,lo:{pri:'kestrel',sec:'fang',gear:'frag',...(d.loadout||{})},x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,hp:100,alive:false,cr:0,ads:0,spr:false,ground:true,
   w:[],cur:0,swT:0,fireT:0,rel:null,rcP:0,rcY:0,bloom:0,sinceShot:9,trig:false,jumpH:false,nadeH:false,throwT:0,gear:'frag',gearN:0,act:null,blind:0,prot:0,hurtT:9,stepD:0,dead:null,deadT:0,respT:0,lvl:0,
   kills:0,deaths:0,assists:0,score:0,hs:0,dmg:0,shots:0,hits:0,plants:0,defuses:0,from:{},cmd:{mx:0,mz:0,yaw:0,pitch:0},home:d.home||null};this.P.push(p);return p}
 emit(e){this.ev.push(e)}
 drain(){const e=this.ev;this.ev=[];return e}
 sideOf(p){return this.side[p.team]}
 foes(a,b){return a.id!=b.id&&(this.R.ffa||a.team!=b.team)}
 eye(p){return p.y+lerp(EYE,EYE_C,p.cr)}
 give(p){const lo=p.lo,mk=id=>({id,mag:WEAPONS[id].mag||0,res:WEAPONS[id].res||0});if(this.R.gun){const id=LADDER[Math.min(p.lvl,LADDER.length-1)];p.w=[WEAPONS[id].melee?null:mk(id),null,mk('talon')];p.cur=p.w[0]?0:2;p.gearN=0}
  else{p.w=[mk(WEAPONS[lo.pri]?.slot===0?lo.pri:'kestrel'),mk(WEAPONS[lo.sec]?.slot===1?lo.sec:'fang'),mk('talon')];p.cur=0;p.gear=GEAR[lo.gear]?lo.gear:'frag';p.gearN=this.R.train?99:1}p.rel=null;p.swT=.3;p.fireT=0}
 spawn(p,i=0){const M=this.M;let pt;if(p.home)pt=p.home;else if(this.R.obj){const side=this.sideOf(p),n=this.P.filter(q=>q.team==p.team&&q.id<p.id).length;pt=(side==ATK?M.spawn.atk:M.spawn.def)[n%5];p.yaw=Math.atan2(-(50-pt[0]),-((side==ATK?66:18)-pt[1]))}   // face the way into town, not the wall across the street
  else if(this.R.train){pt=M.range;p.yaw=M.range[2]}else if(!this.R.ffa&&this.t<1){const n=this.P.filter(q=>q.team==p.team&&q.id<p.id).length;pt=(p.team?M.spawn.def:M.spawn.atk)[n%5];p.yaw=Math.atan2(-(50-pt[0]),-((p.team?18:66)-pt[1]))}else{ // as far as possible from anyone who would shoot you
   let best=[];for(const s of M.spawn.any){let d=1e9;for(const q of this.P)if(q.alive&&this.foes(p,q))d=Math.min(d,Math.hypot(q.x-s[0],q.z-s[1]));best.push([d+this.rnd()*6,s])}best.sort((a,b)=>b[0]-a[0]);pt=best[this.t<1?(p.id*3)%best.length:Math.floor(this.rnd()*3)][1];p.yaw=Math.atan2(-(50-pt[0]),-(42-pt[1]))}
  p.x=pt[0];p.z=pt[1];p.y=this.L.ground(p.x,p.z,.3);p.vx=p.vy=p.vz=0;p.hp=100;p.alive=true;p.dead=null;p.cr=0;p.ads=0;p.act=null;p.blind=0;p.rcP=p.rcY=p.bloom=0;p.prot=this.R.respawn?1.5:0;p.from={};p.ground=true;p.cmd={mx:0,mz:0,yaw:p.yaw,pitch:0};p.pitch=0;this.give(p);
  if(p.ai)this.bots.reset(p);this.emit({t:'spawn',id:p.id})}
 setupTraining(){this.M.targets.forEach((t,i)=>this.add({name:'TARGET '+(i+1),bot:true,dummy:true,team:1,home:[t[0],t[1]],skill:0}).mover=t[2])}
 /* ----- rounds ----- */
 startRound(){this.round++;this.nades=[];this.smokes=[];this.intel=Array.from({length:24},()=>({}));this.P.forEach(p=>{p.lvl=0;this.spawn(p)});this.phase='freeze';this.phaseT=this.R.freeze;this.clock=this.R.time;
  const atk=this.P.filter(p=>this.sideOf(p)==ATK),bots=atk.filter(p=>p.bot),c=bots.length&&this.rnd()<.7?bots[this.rnd()*bots.length|0]:atk[this.rnd()*atk.length|0];this.charge={state:'carried',by:c.id,x:0,z:0,t:FUSE,site:null};
  this.bots.plan();this.emit({t:'phase',phase:'freeze',round:this.round,carrier:c.id})}
 endRound(side,why){if(this.phase!='live')return;const team=this.side.indexOf(side);this.score[team]++;this.phase='end';this.phaseT=5;this.hist.push({team,side,why});
  // most valuable player of the round: most eliminations on the winning team
  let mvp=null;for(const p of this.P)if(p.team==team&&(!mvp||p.rk>mvp.rk))mvp=p;this.emit({t:'round',team,side,why,mvp:mvp?.id,score:[...this.score]})}
 afterRound(){const R=this.R,[a,b]=this.score;if(a>=R.win||b>=R.win)return this.finish(a>b?0:1);
  if(this.round==R.half){this.side=[this.side[1],this.side[0]];this.phase='half';this.phaseT=6;this.emit({t:'half',side:[...this.side]});return}this.startRound()}
 finish(team){this.phase='over';this.winner=team;this.emit({t:'over',winner:team,score:[...this.score]})}
 /* ----- one step of time ----- */
 step(dt){dt=Math.min(dt,.05);this.t+=dt;const R=this.R;
  if(this.phase=='freeze'){this.phaseT-=dt;if(this.phaseT<=0){this.phase='live';this.P.forEach(p=>p.rk=0);this.emit({t:'phase',phase:'live',round:this.round})}}
  else if(this.phase=='end'){this.phaseT-=dt;if(this.phaseT<=0)this.afterRound()}
  else if(this.phase=='half'){this.phaseT-=dt;if(this.phaseT<=0)this.startRound()}
  if(this.phase!='over'&&this.phase!='wait')this.bots.think(dt);
  for(const p of this.P)this.stepPlayer(p,dt);
  this.stepNades(dt);for(let i=this.smokes.length-1;i>=0;i--){const s=this.smokes[i];s.t-=dt;s.r=Math.min(4.6,s.r+dt*5);if(s.t<=0)this.smokes.splice(i,1)}
  for(const t of this.intel)for(const k in t)if(this.t-t[k].t>14)delete t[k];
  if(this.phase=='live'){if(R.obj)this.stepObjective(dt);else if(!R.train){this.clock-=dt;
    if(R.ffa){const top=[...this.P].sort((a,b)=>b.kills-a.kills)[0];if(R.gun?top.lvl>=LADDER.length:top.kills>=R.kills)this.finish(top.id);else if(this.clock<=0)this.finish(top.id)}
    else if(this.score[0]>=R.kills||this.score[1]>=R.kills||this.clock<=0)this.finish(this.score[0]>=this.score[1]?0:1)}}}
 stepObjective(dt){const c=this.charge,alive=s=>this.P.filter(p=>p.alive&&this.sideOf(p)==s).length,a=alive(ATK),d=alive(DEF);
  if(c.state=='planted'){c.t-=dt;const beep=c.t>20?1:c.t>10?.5:c.t>5?.25:.12;c.beepT=(c.beepT||0)-dt;if(c.beepT<=0){c.beepT=beep;this.emit({t:'charge',k:'beep',x:c.x,z:c.z})}
   if(c.t<=0){c.state='exploded';this.emit({t:'charge',k:'boom',x:c.x,z:c.z});for(const p of this.P)if(p.alive){const dd=Math.hypot(p.x-c.x,p.z-c.z);if(dd<22)this.damage(p,null,dd<9?500:Math.round(140*(1-(dd-9)/13)),'body',null)}this.endRound(ATK,'detonated')}
   else if(!d)this.endRound(ATK,'eliminated')}
  else{this.clock-=dt;if(!a)this.endRound(DEF,'eliminated');else if(!d)this.endRound(ATK,'eliminated');else if(this.clock<=0)this.endRound(DEF,'time');
   if(c.state=='dropped')for(const p of this.P)if(p.alive&&this.sideOf(p)==ATK&&Math.hypot(p.x-c.x,p.z-c.z)<1.3){c.state='carried';c.by=p.id;this.emit({t:'charge',k:'pickup',id:p.id});break}}}
 siteAt(x,z){for(const k of['A','B']){const s=this.M.sites[k];if(x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1)return k}return null}
 /* ----- one player ----- */
 stepPlayer(p,dt){if(!p.alive){p.deadT+=dt;if(this.R.respawn&&this.phase=='live'||p.dummy){p.respT-=dt;if(p.respT<=0)this.spawn(p)}return}
  const c=p.cmd,L=this.L,frozen=this.phase=='freeze'||this.phase=='half'||this.phase=='over'||this.phase=='wait';let w=p.w[p.cur],W=WEAPONS[w.id];
  p.yaw=c.yaw;p.pitch=clamp(c.pitch||0,-1.45,1.45);p.fireT-=dt;p.swT-=dt;p.hurtT+=dt;p.prot-=dt;p.blind=Math.max(0,p.blind-dt);p.sinceShot+=dt;
  const k=Math.exp(-dt*14);p.rcP*=k;p.rcY=0;p.bloom=Math.max(0,p.bloom-dt*.03);   // the sights settle straight back on the target
  p.cr+=((c.crouch?1:0)-p.cr)*Math.min(1,dt*10);
  if(this.R.regen&&p.hurtT>5&&p.hp<100)p.hp=Math.min(100,p.hp+dt*30);
  // planting and defusing: stand still and hold the Use key
  const ch=this.charge;if(this.R.obj&&this.phase=='live'&&c.use&&p.ground){const side=this.sideOf(p);
    if(side==ATK&&ch.state=='carried'&&ch.by==p.id&&this.siteAt(p.x,p.z)){if(!p.act){p.act={k:'plant',t:0};this.emit({t:'charge',k:'planting',id:p.id})}}
    else if(side==DEF&&ch.state=='planted'&&Math.hypot(p.x-ch.x,p.z-ch.z)<1.7){if(!p.act){p.act={k:'defuse',t:0};this.emit({t:'charge',k:'defusing',id:p.id})}}else p.act=null}else p.act=null;
  if(p.act){p.act.t+=dt;if(p.act.k=='plant'&&p.act.t>=PLANT){ch.state='planted';ch.x=p.x;ch.z=p.z;ch.t=FUSE;ch.site=this.siteAt(p.x,p.z);ch.by=null;p.plants++;p.score+=200;p.act=null;this.emit({t:'charge',k:'planted',id:p.id,site:ch.site,x:ch.x,z:ch.z})}
   else if(p.act.k=='defuse'&&p.act.t>=DEFUSE){ch.state='defused';p.defuses++;p.score+=300;p.act=null;this.emit({t:'charge',k:'defused',id:p.id});this.endRound(DEF,'defused')}}
  // moving
  let mx=clamp(c.mx||0,-1,1),mz=clamp(c.mz||0,-1,1);const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}if(frozen||p.act)mx=mz=0;
  const sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),wx=-sy*mz+cy*mx,wz=-cy*mz-sy*mx,ads=!!c.ads&&!p.rel&&p.swT<=0&&!W.melee&&!frozen;p.ads+=((ads?1:0)-p.ads)*Math.min(1,dt*(W.scope?7:11));
  p.spr=!!c.sprint&&mz>.5&&!ads&&p.cr<.3&&p.sinceShot>.25&&p.ground&&!p.rel;
  let sp=(p.spr?6.3:4.7)*W.mob*lerp(1,.5,p.cr)*lerp(1,.6,p.ads);if(mz<-.1)sp*=.85;
  if(p.ground){const a=Math.min(1,dt*11);p.vx+=(wx*sp-p.vx)*a;p.vz+=(wz*sp-p.vz)*a}else{p.vx+=wx*sp*dt*1.4;p.vz+=wz*sp*dt*1.4;const h=Math.hypot(p.vx,p.vz);if(h>6.6){p.vx*=6.6/h;p.vz*=6.6/h}}
  if(c.jump&&!p.jumpH&&p.ground&&!frozen&&!p.act&&p.cr<.5){p.vy=5.4;p.ground=false;this.emit({t:'jump',id:p.id})}p.jumpH=!!c.jump;
  p.vy-=16*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;L.push(p,RAD,p.y,lerp(TALL,TALL_C,p.cr));p.y+=p.vy*dt;const g=L.ground(p.x,p.z,p.y);
  if(p.y<=g){if(!p.ground&&p.vy<-5)this.emit({t:'land',id:p.id,x:p.x,z:p.z});p.y=g;p.vy=0;p.ground=true}else if(p.ground&&p.y-g<=STEP+.05){p.y=g;p.vy=0}else p.ground=false;
  const hs=Math.hypot(p.vx,p.vz);if(p.ground&&hs>1.2){p.stepD+=hs*dt;if(p.stepD>(p.spr?2.5:2.1)){p.stepD=0;const loud=p.cr<.5&&p.ads<.5&&hs>2.9;this.emit({t:'step',id:p.id,x:p.x,z:p.z,loud,spr:p.spr});if(loud)this.bots.hear(p,p.spr?17:10)}}
  if(p.mover&&this.t>0){p.cmd.mx=Math.sin(this.t*.9+p.id)>0?.6:-.6;p.cmd.yaw=Math.PI}
  // weapons: switching, reloading, firing, throwing
  if(frozen&&this.phase!='freeze')return;
  if(c.slot!=null&&c.slot!==p.cur&&p.w[c.slot]&&p.throwT<=0){p.cur=c.slot;p.swT=.42;p.rel=null;w=p.w[p.cur];W=WEAPONS[w.id];this.emit({t:'switch',id:p.id})}
  const inf=this.R.train||this.R.gun;
  if(p.rel){p.rel.t+=dt;if(p.rel.t>=p.rel.dur){const need=W.mag-w.mag,take=inf?need:Math.min(need,w.res);w.mag+=take;if(!inf)w.res-=take;p.rel=null;this.emit({t:'reloaded',id:p.id})}}
  else if((c.reload||w.mag==0&&p.sinceShot>.3)&&!W.melee&&w.mag<W.mag&&(w.res>0||inf)&&p.swT<=0){p.rel={t:0,dur:W.rel};this.emit({t:'reload',id:p.id,w:w.id})}
  const can=!frozen&&!p.act&&p.swT<=0&&!p.rel&&p.throwT<=0;
  if(c.fire&&can&&p.fireT<=0&&(W.auto||!p.trig)){if(W.melee)this.melee(p,W);else if(w.mag>0)this.shoot(p,w,W);else if(!p.trig)this.emit({t:'dry',id:p.id})}p.trig=!!c.fire;
  if(c.nade&&!p.nadeH&&can&&p.gearN>0){p.throwT=.32;this.emit({t:'nade',k:'pull',id:p.id})}p.nadeH=!!c.nade;
  if(p.throwT>0){p.throwT-=dt;if(p.throwT<=0)this.toss(p)}}
 aim(p,sp){const yaw=p.yaw+p.rcY,pt=p.pitch+p.rcP,cp=Math.cos(pt),fx=-Math.sin(yaw)*cp,fy=Math.sin(pt),fz=-Math.cos(yaw)*cp;if(!sp)return[fx,fy,fz];
  const rx=Math.cos(yaw),rz=-Math.sin(yaw),ux=-rz*fy,uy=rz*fx-rx*fz,uz=rx*fy,a=this.rnd()*6.283,r=sp*Math.sqrt(this.rnd()),ca=Math.cos(a)*r,sa=Math.sin(a)*r,dx=fx+rx*ca+ux*sa,dy=fy+uy*sa,dz=fz+rz*ca+uz*sa,l=Math.hypot(dx,dy,dz);return[dx/l,dy/l,dz/l]}
 // where a line hits a player: 0 = miss. Returns distance and sets zone.
 hitPlayer(q,ox,oy,oz,dx,dy,dz,max){const H=lerp(TALL,TALL_C,q.cr);let best=max,zone=null;
  {const cx=q.x-ox,cy=q.y+H-.13-oy,cz=q.z-oz,b=cx*dx+cy*dy+cz*dz,d2=cx*cx+cy*cy+cz*cz-b*b;if(b>0&&d2<.0182){const t=b-Math.sqrt(.0182-d2);if(t>0&&t<best){best=t;zone='head'}}}
  for(const[r,y0,y1,z]of[[.25,q.y+H*.48,q.y+H-.24,'body'],[.2,q.y,q.y+H*.48,'legs']]){const fx=ox-q.x,fz=oz-q.z,a=dx*dx+dz*dz,b=fx*dx+fz*dz,c=fx*fx+fz*fz-r*r;if(a<1e-9)continue;const disc=b*b-a*c;if(disc<=0)continue;const t=(-b-Math.sqrt(disc))/a;if(t<=0||t>=best)continue;const y=oy+dy*t;if(y>=y0&&y<=y1){best=t;zone=z}}
  return zone?{t:best,zone}:null}
 shoot(p,w,W){p.fireT=60/W.rpm;w.mag--;p.sinceShot=0;p.shots++;const mov=Math.hypot(p.vx,p.vz)/4.7,sp=lerp(W.hip,W.ads,p.ads)*(1+mov*1.3)*(p.ground?1:2.6)*lerp(1,.8,p.cr)+p.bloom*lerp(1,.5,p.ads),oy=this.eye(p),hw={};let any=false;
  for(let i=0;i<(W.pel||1);i++){const[dx,dy,dz]=this.aim(p,sp);this.L.ray(p.x,oy,p.z,dx,dy,dz,300,hw);let t=hw.t,vic=null,zone=null;
   for(const q of this.P){if(!q.alive||!this.foes(p,q))continue;const h=this.hitPlayer(q,p.x,oy,p.z,dx,dy,dz,t);if(h){t=h.t;vic=q;zone=h.zone}}
   if(vic){const[r0,r1,m]=W.range,f=t<=r0?1:t>=r1?m:lerp(1,m,(t-r0)/(r1-r0)),d=Math.round(W.dmg*f*(zone=='head'?W.head:zone=='legs'?W.leg:1));if(!any){p.hits++;any=true}this.damage(vic,p,d,zone,w.id,dx,dz)}
   this.emit({t:'shot',id:p.id,w:w.id,first:!i,ox:p.x,oy,oz:p.z,dx,dy,dz,d:t,hit:vic?'p':hw.m,vic:vic?.id,nx:hw.nx,ny:hw.ny,nz:hw.nz})}
  this.bots.hear(p,48,true);p.rcP=Math.min(W.kick[0]*2.2,p.rcP+W.kick[0]*lerp(1,.7,p.ads)*lerp(1,.85,p.cr));p.bloom=Math.min(.004,p.bloom+W.bloom)}
 melee(p,W){p.fireT=60/W.rpm;p.sinceShot=0;const[fx,,fz]=this.aim(p,0);let vic=null,bd=2;for(const q of this.P){if(!q.alive||!this.foes(p,q))continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<bd&&Math.abs(q.y-p.y)<1.4&&(dx*fx+dz*fz)/(d||1)>.55){bd=d;vic=q}}
  this.emit({t:'knife',id:p.id,hit:!!vic});if(vic){const back=-Math.sin(vic.yaw)*fx-Math.cos(vic.yaw)*fz>.4;this.damage(vic,p,back?150:W.dmg,'body','talon',fx,fz)}}
 damage(q,by,dmg,zone,wid,dx=0,dz=0){if(!q.alive||q.prot>0||this.phase=='over')return;q.hp-=dmg;q.hurtT=0;if(by){by.dmg+=Math.min(dmg,q.hp+dmg);q.from[by.id]=(q.from[by.id]||0)+dmg;q.fromT=this.t}
  this.emit({t:'hurt',id:q.id,by:by?.id,dmg,zone,dx,dz,x:q.x,y:q.y,z:q.z,kill:q.hp<=0});if(q.ai&&by)this.bots.hurt(q,by);if(q.hp<=0)this.kill(q,by,wid,zone=='head',dx,dz)}
 kill(q,by,wid,hs,dx,dz){q.alive=false;q.hp=0;q.deaths++;q.deadT=0;q.act=null;q.respT=q.dummy?1.6:this.R.respawn||0;q.dead={t:0,back:this.rnd()<.5,dx,dz};let as=null;
  if(by&&by.id!=q.id){by.kills++;by.rk=(by.rk||0)+1;by.score+=100;if(hs){by.hs++;by.score+=25}for(const k in q.from){const o=this.P[k];if(o.id!=by.id&&o.team==by.team&&q.from[k]>=40){o.assists++;o.score+=40;as=o.id}}
   if(!this.R.obj&&!this.R.ffa&&!this.R.train)this.score[by.team]++;
   if(this.R.gun){by.lvl++;if(by.lvl<LADDER.length){const hp=by.hp;this.give(by);by.hp=hp;this.emit({t:'gg',id:by.id,lvl:by.lvl})}}}
  if(this.charge.state=='carried'&&this.charge.by==q.id){Object.assign(this.charge,{state:'dropped',x:q.x,z:q.z,by:null});this.emit({t:'charge',k:'drop',id:q.id,x:q.x,z:q.z})}
  this.emit({t:'kill',id:q.id,by:by?.id,w:wid,hs,as})}
 /* ----- grenades ----- */
 toss(p){p.gearN--;const[fx,fy,fz]=this.aim(p,0),k=p.gear;this.nades.push({k,by:p.id,x:p.x+fx*.45,y:this.eye(p)-.1,z:p.z+fz*.45,vx:fx*17+p.vx*.5,vy:fy*17+3.2,vz:fz*17+p.vz*.5,t:0,fuse:GEAR[k].fuse,bt:0});this.emit({t:'nade',k:'throw',id:p.id,kind:k})}
 stepNades(dt){const hw={};for(let i=this.nades.length-1;i>=0;i--){const n=this.nades[i];n.t+=dt;n.bt-=dt;let left=dt;while(left>0){const h=Math.min(left,.012);left-=h;n.vy-=15*h;const sp=Math.hypot(n.vx,n.vy,n.vz),st=sp*h;
    if(st>1e-5){this.L.ray(n.x,n.y,n.z,n.vx/sp,n.vy/sp,n.vz/sp,st+.07,hw);if(hw.m){const dot=n.vx*hw.nx+n.vy*hw.ny+n.vz*hw.nz;n.vx-=(1.45)*dot*hw.nx;n.vy-=1.45*dot*hw.ny;n.vz-=1.45*dot*hw.nz;if(hw.ny>.5){n.vx*=.7;n.vz*=.7;if(Math.abs(n.vy)<.9)n.vy=0}
      if(n.bt<=0&&sp>2){n.bt=.12;this.emit({t:'nade',k:'bounce',x:n.x,y:n.y,z:n.z})}}else{n.x+=n.vx*h;n.y+=n.vy*h;n.z+=n.vz*h}}if(n.y<.07){n.y=.07;if(n.vy<0)n.vy=0}}
   if(n.t>=n.fuse){this.nades.splice(i,1);const by=this.P[n.by];
    if(n.k=='frag'){this.emit({t:'nade',k:'boom',x:n.x,y:n.y,z:n.z});for(const q of this.P){if(!q.alive||(!this.foes(by,q)&&q.id!=by.id))continue;const dx=q.x-n.x,dy=q.y+1-n.y-.2,dz=q.z-n.z,d=Math.hypot(dx,dy,dz);if(d>8)continue;this.L.ray(n.x,n.y+.2,n.z,dx/d,dy/d,dz/d,d,hw);if(hw.m&&hw.t<d-.4)continue;this.damage(q,by,Math.round(118*Math.pow(1-d/8,1.25)*(q.id==by.id?.6:1)),'body','frag',dx/d,dz/d)}}
    else if(n.k=='smoke'){this.smokes.push({x:n.x,y:n.y+.8,z:n.z,r:.5,t:15});this.emit({t:'nade',k:'smoke',x:n.x,y:n.y,z:n.z})}
    else{this.emit({t:'nade',k:'flash',x:n.x,y:n.y,z:n.z});for(const q of this.P){if(!q.alive)continue;const dx=n.x-q.x,dy=n.y-this.eye(q),dz=n.z-q.z,d=Math.hypot(dx,dy,dz);if(d>24)continue;this.L.ray(n.x,n.y+.1,n.z,-dx/d,-dy/d,-dz/d,d,hw);if(hw.m&&hw.t<d-.4)continue;
      const[fx,fy,fz]=this.aim(q,0),f=(fx*dx+fy*dy+fz*dz)/d,dur=(3.2-d*.09)*(f>.3?1:f>-.2?.5:.22)*(this.foes(by,q)||q.id==by.id?1:.5);if(dur>.2){q.blind=Math.max(q.blind,dur);this.emit({t:'blind',id:q.id,dur})}}}}}}
 // can a see b? (walls, cover and smoke)
 sees(a,b){const d=Math.hypot(a.x-b.x,a.z-b.z);if(d>90)return false;if(!this.L.los(a.x,a.z,b.x,b.z,a.cr>.6||b.cr>.6))return false;
  for(const s of this.smokes){const ex=b.x-a.x,ez=b.z-a.z,t=clamp(((s.x-a.x)*ex+(s.z-a.z)*ez)/(d*d||1),0,1);if(Math.hypot(a.x+ex*t-s.x,a.z+ez*t-s.z)<s.r*.85)return false}return true}}
