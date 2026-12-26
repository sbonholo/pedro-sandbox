// The computer players. Each one only produces the same commands a person does (move, look, fire, use),
// so they obey every rule in sim.js: same speed, same recoil, same line of sight.
// They see what is in front of them, hear shots and running feet, share what they spot with their team,
// take a way to a point, hold angles, plant, defuse, strafe in a fight, fire in bursts and reload behind cover.
import {WEAPONS,ATK,DEF,DEFUSE} from './sim.js';
import {zoneAt} from './map.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// react = seconds before the first shot, err = how far off the aim starts (radians), track = how fast the aim follows,
// burst = shots in a burst, pause = seconds between bursts, comp = how much recoil is corrected, head = how often it goes for the head
export const SKILL=[{n:'Recruit',react:.8,err:.085,track:3.4,burst:[2,4],pause:[.5,.95],comp:.25,head:.05},
 {n:'Regular',react:.55,err:.058,track:5,burst:[3,5],pause:[.35,.7],comp:.5,head:.15},
 {n:'Veteran',react:.38,err:.038,track:7,burst:[3,6],pause:[.25,.5],comp:.7,head:.3},
 {n:'Elite',react:.26,err:.024,track:9.5,burst:[4,7],pause:[.18,.4],comp:.85,head:.45}];

export class Bots{constructor(S){this.S=S;this.say={};for(const p of S.P)if(p.bot&&!p.dummy)p.ai={};}
 r(a,b){return a+this.S.rnd()*(b-a)}
 reset(p){const s=this.S;p.ai={sk:SKILL[clamp(p.skill,0,3)],path:null,pi:0,goal:null,gk:'',repT:0,tgt:null,vis:false,seen:0,lost:9,last:null,ay:p.yaw,ap:0,ex:0,ey:0,tx:0,ty:0,errT:0,errK:0,burst:0,pause:0,semi:0,strafe:s.rnd()<.5?1:-1,strT:0,stuck:0,px:p.x,pz:p.z,thinkT:s.rnd()*.15,rayT:0,blocked:false,
   alert:null,job:p.ai?.job||null,guard:null,roamT:0,nade:null,nadeUsed:false,crouch:false,head:false,wait:this.r(0,.6),rot:0}}
 radio(p,msg){const k=p.team+msg.slice(0,6);if(this.S.t-(this.say[k]||-9)<7)return;this.say[k]=this.S.t;this.S.emit({t:'radio',id:p.id,team:p.team,msg})}
 // start of a round: attackers choose a point and their ways in, defenders share out the two points and the middle
 plan(){const S=this.S,M=S.M;for(const team of[0,1]){const side=S.side[team],bots=S.P.filter(p=>p.team==team&&p.ai);if(!bots.length)continue;
   if(side==ATK){const site=S.rnd()<.5?'A':'B';S.plan[team]={site};bots.forEach((p,i)=>{const r=S.rnd(),way=M.routes[site][r<.6?0:r<.85?1:2],s=M.sites[site];p.ai.job={k:'attack',site,way:way.map(w=>[w[0]+this.r(-1,1),w[1]+this.r(-1,1)]),wi:0,spot:S.L.spot(s.x0+.6,s.z0+.6,s.x1-.6,s.z1-.6,S.rnd),near:S.L.spot(s.x0-4,s.z0-3,s.x1+4,s.z1+4,S.rnd)}});this.radio(bots[0],`Going ${site}.`)}
   else{const order=['A','B','M','A','B'],off=S.rnd()*2|0,used={A:0,B:0,M:0};bots.forEach((p,i)=>{const site=order[(i+off)%5],h=M.holds[site][used[site]++%M.holds[site].length];p.ai.job={k:'hold',site,p:h.p,look:h.look}})}}}
 hurt(q,by){const a=q.ai;if(a&&!a.vis)a.alert={x:by.x,z:by.z,t:this.S.t,hot:1}}
 // a sound: shots carry far, running feet a little
 hear(src,range,shot){const S=this.S;for(const p of S.P){if(!p.ai||!p.alive||!S.foes(p,src))continue;const d=Math.hypot(p.x-src.x,p.z-src.z);if(d>range)continue;const n=shot?3:1.5;if(!p.ai.vis)p.ai.alert={x:src.x+this.r(-n,n),z:src.z+this.r(-n,n),t:S.t};if(shot)S.intel[p.team][src.id]={x:src.x+this.r(-n,n),z:src.z+this.r(-n,n),t:S.t-1.5}}}
 think(dt){const S=this.S;for(const p of S.P){if(!p.alive||p.dummy)continue;if(p.ai)this.run(p,dt);else{p.spotT=(p.spotT||0)-dt;if(p.spotT<=0){p.spotT=.2;this.look(p,p.yaw)}}}}
 // who can p see? Tells the team. Returns the nearest enemy in view.
 look(p,yaw,cur){const S=this.S;let best=null,bd=1e9;for(const q of S.P){if(!q.alive||!S.foes(p,q))continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d>85)continue;if((-Math.sin(yaw)*dx-Math.cos(yaw)*dz)/(d||1)<.25&&d>4&&cur!==q.id)continue;if(!S.sees(p,q))continue;
   const was=S.intel[p.team][q.id];if(p.ai&&(!was||S.t-was.t>6))this.radio(p,`Enemy spotted: ${zoneAt(S.M,q.x,q.z)||'close'}.`);S.intel[p.team][q.id]={x:q.x,z:q.z,t:S.t};const sc=d*(cur===q.id?.7:1);if(sc<bd){bd=sc;best=q}}return best}
 go(p,x,z,key){const a=p.ai;if(a.gk===key&&a.path&&a.repT>0)return;a.gk=key;a.repT=this.r(.9,1.5);a.goal=[x,z];a.path=this.S.L.path(p.x,p.z,x,z);a.pi=0}
 run(p,dt){const S=this.S,a=p.ai,sk=a.sk,L=S.L,R=S.R,c=p.cmd,w=p.w[p.cur],W=WEAPONS[w.id];c.fire=c.use=c.jump=c.reload=c.nade=c.ads=false;c.sprint=false;c.mx=c.mz=0;c.slot=null;a.repT-=dt;a.strT-=dt;a.errT-=dt;a.rayT-=dt;a.wait-=dt;
  // --- seeing ---
  a.thinkT-=dt;if(a.thinkT<=0){a.thinkT=.1+S.rnd()*.06;const q=p.blind>.4?null:this.look(p,a.ay,a.tgt);if(q){if(a.tgt!==q.id){a.tgt=q.id;a.seen=0;a.errK=2.2;a.head=S.rnd()<sk.head;a.crouch=p.skill>0&&S.rnd()<.25}a.vis=true;a.lost=0;a.last={x:q.x,z:q.z,t:S.t}}else a.vis=false}
  let T=a.tgt!=null?S.P[a.tgt]:null;if(T&&!T.alive){T=null;a.tgt=null;a.vis=false;a.last=null}if(!a.vis){a.lost+=dt;if(a.lost>3.5)a.tgt=null}else a.seen+=dt;
  if(S.phase=='freeze'){c.yaw=a.ay;c.pitch=0;return}
  // --- where to go ---
  let hold=null,wantUse=false,quiet=false;const ch=S.charge,side=S.sideOf(p);
  if(R.obj){if(side==ATK){const j=a.job||{};
     if(ch.state=='dropped'){const near=S.P.filter(q=>q.ai&&q.alive&&S.sideOf(q)==ATK).sort((m,n)=>Math.hypot(m.x-ch.x,m.z-ch.z)-Math.hypot(n.x-ch.x,n.z-ch.z))[0];if(near==p)this.go(p,ch.x,ch.z,'chg');else this.attack(p,j)}
     else if(ch.state=='planted'){if(!a.guard)a.guard=this.guardSpot(ch,6,11);this.go(p,a.guard[0],a.guard[1],'grd');if(Math.hypot(p.x-a.guard[0],p.z-a.guard[1])<1)hold={look:[ch.x+(ch.x-p.x)*.2,S.M.sites[ch.site].cz>30?40:8]}}
     else if(ch.by==p.id){const s=j.spot;if(S.siteAt(p.x,p.z)&&Math.hypot(p.x-s[0],p.z-s[1])<1.6){if(!a.vis||S.clock<12){wantUse=true;this.radio(p,'Planting!')}}else{this.attack(p,j,true);if(S.clock<28)a.rush=true}}
     else this.attack(p,j)}
   else{const j=a.job||{};if(ch.state=='planted'){const d=Math.hypot(p.x-ch.x,p.z-ch.z),bots=S.P.filter(q=>q.ai&&q.alive&&S.sideOf(q)==DEF).sort((m,n)=>Math.hypot(m.x-ch.x,m.z-ch.z)-Math.hypot(n.x-ch.x,n.z-ch.z)),mine=bots[0]==p||S.P.some(q=>q.act?.k=='defuse')===false&&bots[1]==p&&ch.t<18;
      if(mine){this.go(p,ch.x,ch.z,'def');if(d<1.5&&(!a.vis||ch.t<DEFUSE+1.5)){wantUse=true;this.radio(p,'Defusing. Cover me!')}}
      else{if(!a.guard)a.guard=this.guardSpot(ch,4,9);this.go(p,a.guard[0],a.guard[1],'grd');if(Math.hypot(p.x-a.guard[0],p.z-a.guard[1])<1)hold={look:[ch.x,ch.z]}}}
     else{ // hold a point. If the team sees the attack coming at the other point, go there.
      a.rot-=dt;if(a.rot<=0){a.rot=1;let nA=0,nB=0,car=null;const it=S.intel[p.team];for(const k in it){if(S.t-it[k].t>5||!S.P[k].alive)continue;const z=zoneAt(S.M,it[k].x,it[k].z);if(/A |EAST/.test(z))nA++;if(/B |WEST|BAKER/.test(z))nB++;if(ch.by==k)car=/A |EAST/.test(z)?'A':/B |WEST|BAKER/.test(z)?'B':null}
       const to=car||(nA>=2&&nA>nB?'A':nB>=2&&nB>nA?'B':null);if(to&&j.site!=to&&(j.site=='M'||S.rnd()<.6)){const hs=S.M.holds[to],h=hs[S.rnd()*hs.length|0];a.job={k:'hold',site:to,p:h.p,look:h.look};this.radio(p,`Rotating to ${to}.`)}}
      const jj=a.job;if(jj.p){this.go(p,jj.p[0],jj.p[1],'hold'+jj.site);if(Math.hypot(p.x-jj.p[0],p.z-jj.p[1])<.9){hold={look:jj.look};quiet=true}}}}}
  else{ // deathmatch: go where an enemy was seen or heard, else wander
   const it=S.intel[p.team];let best=null,bd=1e9;if(!R.ffa)for(const k in it){if(S.t-it[k].t>8||!S.P[k].alive)continue;const d=Math.hypot(it[k].x-p.x,it[k].z-p.z);if(d<bd){bd=d;best=it[k]}}
   if(a.last&&S.t-a.last.t<6)this.go(p,a.last.x,a.last.z,'last');else if(best)this.go(p,best.x,best.z,'int');else{a.roamT-=dt;if(a.roamT<=0||!a.path||a.pi>=(a.path?.length||0)){a.roamT=18;const s=S.M.spawn.any[S.rnd()*S.M.spawn.any.length|0];a.gk='';this.go(p,s[0]+this.r(-1,1),s[1]+this.r(-1,1),'roam'+s[0])}}}
  // --- moving along the way ---
  let mvx=0,mvz=0,far=0;if(a.path&&a.pi<a.path.length&&!wantUse&&!hold){let wp=a.path[a.pi];while(a.pi<a.path.length-1&&Math.hypot(wp[0]-p.x,wp[1]-p.z)<.7)wp=a.path[++a.pi];const dx=wp[0]-p.x,dz=wp[1]-p.z,d=Math.hypot(dx,dz);if(d<.35&&a.pi>=a.path.length-1)a.pi=a.path.length;else{mvx=dx/d;mvz=dz/d;far=d+(a.path.length-1-a.pi)*3}}
  // --- fighting ---
  let lx=null,lz=null,ly=null;
  if(T&&a.vis){const dx=T.x-p.x,dz=T.z-p.z,d=Math.hypot(dx,dz)||1,pref=W.melee?1:W.range[0];lx=T.x;lz=T.z;ly=T.y+(T.cr>.5?.75:a.head?1.62:1.18);
   if(a.rayT<=0){a.rayT=.16;const hw={},oy=S.eye(p),test=y=>{const ex=T.x-p.x,ey=y-oy,ez=T.z-p.z,l=Math.hypot(ex,ey,ez);L.ray(p.x,oy,p.z,ex/l,ey/l,ez/l,l,hw);return!hw.m||hw.t>l-.35};a.blocked=false;if(!test(ly)){if(test(T.y+(T.cr>.5?1.1:1.64)))ly=T.y+(T.cr>.5?1.1:1.64),a.hi=true;else a.blocked=true}else a.hi=false}else if(a.hi)ly=T.y+(T.cr>.5?1.1:1.64);
   // strafe; close in with short-range weapons, back off when too close with a long one
   if(a.strT<=0){a.strT=this.r(.45,1.3);a.strafe=-a.strafe}const sx=-dz/d*a.strafe,sz=dx/d*a.strafe,adv=a.blocked?1:d>pref*1.5?.9:d<4&&!W.melee&&pref>12?-.6:0;
   if(!wantUse||a.blocked){mvx=sx*(a.blocked?.3:.75)+dx/d*adv;mvz=sz*(a.blocked?.3:.75)+dz/d*adv;const l=Math.hypot(mvx,mvz)||1;mvx/=l;mvz/=l;if(!L.free(p.x+mvx*.8,p.z+mvz*.8)){a.strafe=-a.strafe;mvx=mvz=0}
    if(!a.blocked&&d>16&&p.skill>1&&a.burst>0)mvx=mvz=0;if(hold&&!a.blocked){mvx*=.4;mvz*=.4}}
   c.crouch=a.crouch&&d>9&&!a.blocked;c.ads=d>7&&!W.melee;wantUse=wantUse&&(ch.t<DEFUSE+1.5||S.clock<12);
   // fire in bursts once the aim is on
   const want=Math.atan2(-dx,-dz),off=Math.abs(wrap(want-a.ay)),tol=clamp(.5/d,.012,.1)+sk.err*.5;a.pause-=dt;a.semi-=dt;
   if(a.seen>sk.react&&!a.blocked&&off<tol*2.2&&p.blind<.3&&(!W.melee||d<2)){if(W.auto){if(a.burst<=0&&a.pause<=0){a.burst=(sk.burst[0]+S.rnd()*(sk.burst[1]-sk.burst[0]+1)|0)*(d<8?2.5:1)/(W.rpm/60)}if(a.burst>0){c.fire=true;a.burst-=dt;if(a.burst<=0)a.pause=this.r(sk.pause[0],sk.pause[1])*(d<8?.4:1)}}
    else if(a.semi<=0){c.fire=!p.trig;if(c.fire)a.semi=Math.max(60/W.rpm+.04,this.r(sk.pause[0],sk.pause[1])*.55)}}
   // out of bullets: pull the pistol if the enemy is close, otherwise reload
   if(!W.melee&&w.mag==0&&!p.rel){if(p.cur==0&&p.w[1]&&p.w[1].mag>0&&d<22)c.slot=1;else c.reload=true}
   if(p.cur==2&&!R.gun&&d>3)c.slot=p.w[0].mag||p.w[0].res?0:1}
  else{ // nobody in view
   if(p.cur!=0&&p.w[0]&&(p.w[0].mag||p.w[0].res)&&a.lost>1.5)c.slot=0;if(!W.melee&&w.mag<W.mag*.45&&a.lost>1.2&&!p.rel)c.reload=true;
   if(a.alert&&S.t-a.alert.t<2.2){lx=a.alert.x;lz=a.alert.z;if(a.alert.hot&&!hold){mvx*=.5;mvz*=.5}}
   else if(T&&a.last&&a.lost<3){lx=a.last.x;lz=a.last.z;if(!R.obj||side==ATK||a.lost<1)this.go(p,a.last.x,a.last.z,'last')}
   else if(hold){const sw=Math.sin(S.t*.7+p.id*2)*3;lx=hold.look[0]+sw;lz=hold.look[1]+sw*.4}
   else if(mvx||mvz){const n=a.path[Math.min(a.path.length-1,a.pi+1)];lx=n[0]+mvx*3;lz=n[1]+mvz*3;if(Math.hypot(lx-p.x,lz-p.z)<2){lx=p.x+mvx*6;lz=p.z+mvz*6}}
   else{const an=S.t*.35+p.id*1.7;lx=p.x+Math.cos(an)*9;lz=p.z+Math.sin(an)*9}
   // a grenade where the enemy was last seen, or smoke on the way in
   if(!a.nadeUsed&&p.gearN>0&&!a.nade&&S.phase=='live'){if(p.gear=='frag'&&a.last&&a.lost>1&&a.lost<4&&S.t-a.last.t<5){const d=Math.hypot(a.last.x-p.x,a.last.z-p.z);if(d>9&&d<26&&S.rnd()<.02)a.nade={t:.55,x:a.last.x,z:a.last.z,d}}
    else if(p.gear!='frag'&&R.obj&&side==ATK&&a.job?.site&&ch.state=='carried'){const s=S.M.sites[a.job.site],d=Math.hypot(s.cx-p.x,s.cz-p.z);if(d>11&&d<20&&L.los(p.x,p.z,s.cx,s.cz)&&S.rnd()<.05)a.nade={t:.55,x:s.cx,z:s.cz,d}}}}
  if(a.nade){a.nade.t-=dt;lx=a.nade.x;lz=a.nade.z;ly=p.y+1.6+a.nade.d*.2;mvx=mvz=0;if(a.nade.t<=0){c.nade=true;if(a.nade.t<-.1){a.nade=null;a.nadeUsed=true}}}
  // --- turning the aim: it starts off-target and settles, wobbling a little ---
  if(lx!=null){const dx=lx-p.x,dz=lz-p.z,d=Math.hypot(dx,dz)||1,oy=S.eye(p);if(a.errT<=0){a.errT=this.r(.25,.5);const e=sk.err*(.32+a.errK)*(1+(T&&a.vis?Math.hypot(T.vx,T.vz)*.16:0));a.tx=this.r(-e,e);a.ty=this.r(-e,e)*.6}a.errK=Math.max(0,a.errK-dt*1.6);a.ex+=(a.tx-a.ex)*Math.min(1,dt*6);a.ey+=(a.ty-a.ey)*Math.min(1,dt*6);
   const wy=Math.atan2(-dx,-dz)+(T&&a.vis?a.ex:0),wp=(ly!=null?Math.atan2(ly-oy,d):0)+(T&&a.vis?a.ey-p.rcP*sk.comp:0),k=Math.min(1,dt*sk.track*(T&&a.vis?1:.7));a.ay+=wrap(wy-a.ay)*k;a.ap+=(wp-a.ap)*k}
  c.yaw=a.ay;c.pitch=a.ap;c.use=wantUse;if(wantUse){mvx=mvz=0}
  // --- stuck? hop, then find another way ---
  if(mvx||mvz){a.stuck+=dt;if(a.stuck>.7){const m=Math.hypot(p.x-a.px,p.z-a.pz);a.px=p.x;a.pz=p.z;if(m<.25){if(a.hop){a.repT=0;a.gk='';a.hop=false}else{c.jump=true;a.hop=true}}else a.hop=false;a.stuck=0}
   for(const q of S.P)if(q!==p&&q.alive&&Math.abs(q.x-p.x)<.9&&Math.abs(q.z-p.z)<.9){const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz)||.1;mvx+=dx/d*.5;mvz+=dz/d*.5}}
  else{a.stuck=0;a.px=p.x;a.pz=p.z}
  const sy=Math.sin(a.ay),cy=Math.cos(a.ay);c.mz=-sy*mvx-cy*mvz;c.mx=cy*mvx-sy*mvz;
  c.sprint=!a.vis&&far>9&&!quiet&&(!a.alert||S.t-a.alert.t>3)||!!a.rush&&!a.vis}
 attack(p,j,carrier){const a=p.ai;if(!j.way)return;while(j.wi<j.way.length&&Math.hypot(p.x-j.way[j.wi][0],p.z-j.way[j.wi][1])<3.5)j.wi++;if(j.wi<j.way.length)this.go(p,j.way[j.wi][0],j.way[j.wi][1],'way'+j.wi);else{const s=carrier?j.spot:j.near;this.go(p,s[0],s[1],'site')}}
 // somewhere near the charge from which you can see it
 guardSpot(ch,r0,r1){const S=this.S;for(let i=0;i<40;i++){const an=S.rnd()*6.283,r=this.r(r0,r1),x=ch.x+Math.cos(an)*r,z=ch.z+Math.sin(an)*r;if(S.L.free(x,z)&&S.L.los(x,z,ch.x,ch.z))return[x,z]}return[ch.x+1.5,ch.z+1.5]}}
