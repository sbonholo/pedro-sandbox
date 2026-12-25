import {CL} from './data.js';
import {clamp,lerp,sat,ss,damp,angd,rnd,pick,qrot,qbasis,qinvmul,qmul} from './math.js';
import {newAnim,play,stop,evalMan,writeMan,writeMeta,newHorse,evalHorse,writeHorse,startFall,stepFall,ROWS} from './rig.js';
import {W,men,hAt,TEAMC,U} from './world.js';
import {S} from './audio.js';
export const G={units:[],horses:[],arrows:[],army:[{},{}],time:0,player:null,state:'camp',slow:0,shake:0,stats:{},up:{sword:0,armor:0,bow:0,horse:0},on:{},battleT:0,hitstop:0};
let nid=1,free=[];
export function clearAll(){G.units=[];G.horses=[];G.arrows=[];free=[];for(let i=ROWS-1;i>=0;i--)free.push(i);G.player=null;G.battleT=0;G.over=0;G.stats={kills:0,mine:0,arrows:0}}
const ROLE={sword:{hp:135,dmg:34,wep:'sword',sh:1,grp:'inf',spd:3.5},spear:{hp:120,dmg:36,wep:'spear',sh:1,grp:'spr',spd:3.3},archer:{hp:74,dmg:36,wep:'bow',sh:0,grp:'arc',spd:3.4},knight:{hp:175,dmg:60,wep:'lance',sh:1,grp:'cav',spd:10},harcher:{hp:80,dmg:34,wep:'bow',sh:0,grp:'cav',spd:10.5},hero:{hp:340,dmg:62,wep:'sword',sh:1,grp:'cmd',spd:4}};
const HUES=[[.36,.17,.08],[.20,.10,.055],[.055,.045,.042],[.48,.30,.16],[.55,.52,.48],[.28,.12,.06]];
export function mkHorse(x,z,yaw,kind,team,hue){const h=newHorse();Object.assign(h,{x,z,y:hAt(x,z),yaw,kind,team,hue:hue||pick(HUES),row:free.pop(),rider:null,want:0,wyaw:yaw,rearT:0,turn:0,hp:200,seed:rnd(9)});h.t=rnd(50);G.horses.push(h);evalHorse(h,.016);return h}
export function mkUnit(role,team,x,z,yaw,o={}){const R=ROLE[role],m=role==='knight'||role==='harcher',u={id:nid++,role,team,x,z,y:hAt(x,z),yaw,vx:0,vz:0,wep:R.wep,shield:!!R.sh,grp:R.grp,hp:R.hp,max:R.hp,dmg:R.dmg,spd:R.spd*rnd(.94,1.06),a:newAnim(),alert:false,blocking:false,crouch:false,tgt:null,tt:rnd(.4),cd:rnd(.4,1.6),atk:null,slot:{x,z,yaw},dead:false,row:free.pop(),horse:null,side:Math.random()<.5?1:-1,bt:0,skill:1,...o};
 if(team===0&&role!=='hero'){u.hp=u.max=R.hp*(1+.14*G.up.armor);u.dmg*=1+.14*(R.wep==='bow'?G.up.bow:G.up.sword);if(m)u.dmg*=1+.12*G.up.horse}
 if(m)seat(u,mkHorse(x,z,yaw,role==='knight'?'cap':'lite',team));u.a.fresh=1;evalMan(u,.016,0);G.units.push(u);return u}
export function seat(u,h){u.horse=h;h.rider=u;u.a.hs=h;h.flee=0;u.x=h.x;u.z=h.z}
export function unseat(u){const h=u.horse;if(!h)return;h.rider=null;u.horse=null;u.a.hs=null;return h}
// ------- formations: offsets facing +z, front rank first
export function formation(kind,list,small){const by={inf:[],spr:[],arc:[],cav:[],cmd:[]};for(const u of list)by[u.grp].push(u);const out=[];const rows=(l,w,z0,gx,gz,cx=0,cv=0)=>{l.forEach((u,i)=>{const r=i/w|0,n=Math.min(w,l.length-r*w),c=i%w-(n-1)/2;out.push([u,cx+c*gx+(r%2?gx*.3:0),z0-r*gz-cv*c*c])})};
 const I=by.inf,P=by.spr,A=by.arc,C=by.cav,f=[...I,...P],nw=small?7:12;
 if(kind==='wall'){const a=[...P,...I];rows(a,Math.max(6,Math.ceil(a.length/2)),0,.92,1.15);rows(A,nw+2,-5.5,1.5,1.5);const h=C.length>>1;rows(C.slice(0,h),3,-3,2.2,3.4,-15);rows(C.slice(h),3,-3,2.2,3.4,15)}
 else if(kind==='wedge'){const a=[...C];let i=0,r=0;for(const u of a){const n=r+1;out.push([u,(i-(n-1)/2)*2.4,-r*3]);if(++i>=n){i=0;r++}}let z=-r*3-3;let j=0,q=2;for(const u of f){out.push([u,(j-(q-1)/2)*1.35,z]);if(++j>=q){j=0;q+=2;z-=1.4}}rows(A,nw+2,z-3.5,1.6,1.6)}
 else if(kind==='horns'){const h=f.length>>1;rows(f,nw,0,1.45,1.7,0,-.05);rows(A,nw,-5.5,1.7,1.6);const c=C.length+1>>1;rows(C.slice(0,c),2,4,2.4,3.4,-20);rows(C.slice(c),2,4,2.4,3.4,20)}
 else{rows([...I],nw,0,1.4,1.6);rows(P,nw,-Math.ceil(I.length/nw)*1.6-.4,1.4,1.6);rows(A,nw+3,-Math.ceil(I.length/nw)*1.6-Math.ceil(P.length/nw)*1.6-3.5,1.6,1.6);const h=C.length>>1;rows(C.slice(0,h),2,-1,2.3,3.4,-15);rows(C.slice(h),2,-1,2.3,3.4,15)}
 return out}
export function setSlots(team,kind,ax,az,yaw,snap){const L=G.units.filter(u=>u.team===team&&!u.dead&&u.role!=='hero'&&!u.fix),c=Math.cos(yaw),s=Math.sin(yaw);const A=G.army[team];A.kind=kind;A.ax=ax;A.az=az;A.ayaw=yaw;for(const[u,ox,oz]of formation(kind,L,L.length<18)){u.off=[ox,oz];u.slot={x:ax+ox*c+oz*s,z:az-ox*s+oz*c,yaw};if(snap){place(u,u.slot.x+rnd(-.12,.12),u.slot.z+rnd(-.12,.12),yaw)}}}
export function place(u,x,z,yaw){u.x=x;u.z=z;u.y=hAt(x,z);u.yaw=yaw;u.vx=u.vz=0;if(u.horse){Object.assign(u.horse,{x,z,y:u.y,yaw,wyaw:yaw,spd:0,want:0})}}
export const GR=['inf','spr','arc','cav'];
export function order(team,grp,o){const A=G.army[team];A.o=A.o||{};for(const g of grp==='all'?GR:[grp]){A.o[g]=o;const L=G.units.filter(u=>u.team===team&&!u.dead&&u.grp===g&&u.role!=='hero');if(o==='hold'||o==='wall'){// dress the ranks where they stand
   if(!L.length)continue;let cx=0,cz=0;for(const u of L){cx+=u.x;cz+=u.z}cx/=L.length;cz/=L.length;let yaw=team?Math.PI:0;const e=nearest(cx,cz,1-team);if(e)yaw=Math.atan2(e.x-cx,e.z-cz);const w=o==='wall'?Math.ceil(L.length/2):Math.min(12,Math.ceil(L.length/1.6)),gx=o==='wall'?.92:g==='cav'?2.4:1.4,gz=o==='wall'?1.15:g==='cav'?3.4:1.6,c=Math.cos(yaw),s=Math.sin(yaw);
   const sl=L.map((_,i)=>{const r=i/w|0,n=Math.min(w,L.length-r*w),ox=(i%w-(n-1)/2)*gx,oz=-r*gz;return{x:cx+ox*c+oz*s,z:cz-ox*s+oz*c,yaw}});for(const u of L){let b=0,bd=1e9;sl.forEach((q,i)=>{if(!q)return;const d=(q.x-u.x)**2+(q.z-u.z)**2;if(d<bd){bd=d;b=i}});u.slot=sl[b];sl.splice(b,1)}}}
}
export function nearest(x,z,team,max=1e9,f){let b=null,bd=max*max;for(const u of G.units){if(u.dead||u.team!==team||u.gone)continue;const d=(u.x-x)**2+(u.z-z)**2;if(d<bd&&(!f||f(u))){bd=d;b=u}}return b}
// ------- hitting
const ATK={sl1:[.42,1.058],sl2:[.12,.742],sl3:[.12,.742],bh1:[.2,.808],bh2:[.02,.417],bh3:[.05,.583],ovr:[.22,.66],thr:[.08,.485]};
export function swing(u,clip,rate){const[f,h]=ATK[clip];u.a.hold=0;u.a.shot=0;play(u.a,clip,rate,f);u.atk={t:(h-f)/rate,clip,done:false,end:(CL[clip].dur-.25-f)/rate}}
const facing=(u,x,z)=>Math.abs(angd(u.yaw,Math.atan2(x-u.x,z-u.z)));
function spark(u,t,wood){const k=.62,x=lerp(u.x,t.x,k),z=lerp(u.z,t.z,k),y=t.y+(t.horse?1.9:1.22)+rnd(-.12,.18);if(wood){W.fx.chips(x,y,z,4);W.fx.sparks(x,y,z,3)}else W.fx.sparks(x,y,z,10)}
const near=u=>G.player?Math.hypot(u.x-G.player.x,u.z-G.player.z):30;
export function willBlock(t,u){if(t===G.player||!t.shield||t.dead||t.atk&&t.atk.t>.1)return;const w=t.wall||t.crouch;if(facing(t,u.x,u.z)<1.2&&Math.random()<(w?.72:.44)*(u.skill>1.2?.8:1)){t.blocking=true;t.bt=1.0}}
export function strike(u,t,dmg,force=1,kind='cut'){if(!t||t.dead)return 0;const dx=t.x-u.x,dz=t.z-u.z,d=Math.hypot(dx,dz)||1;
 const bl=t.blocking&&t.shield&&facing(t,u.x,u.z)<1.35;
 if(bl&&kind!=='lance'){t.a.jolt=1;t.bt=.55;push(t,dx/d,dz/d,.55*force);spark(u,t,true);S.shield(t.x,t.z,t===G.player||u===G.player?1.3:1);if(t===G.player){G.shake=Math.max(G.shake,.25);G.stats.blk=(G.stats.blk||0)+1}t.a.flT=.4;t.a.flx=dx/d*.4;t.a.flz=dz/d*.4;t.cd=Math.min(t.cd,rnd(.1,.45));return 1}
 if(kind==='cut'&&t.atk&&!t.atk.done&&Math.random()<.4&&t!==G.player&&facing(t,u.x,u.z)<1){spark(u,t);S.clang(t.x,t.z,1.1);t.atk=null;stop(t.a);t.cd=rnd(.3,.8);push(t,dx/d,dz/d,.5);return 1}
 if(bl)dmg*=.45;
 damage(t,dmg,dx/d,dz/d,force,u,kind);return 2}
export function push(t,x,z,v){if(t.horse){t.horse.spd*=.8;return}t.kx=(t.kx||0)+x*v*3;t.kz=(t.kz||0)+z*v*3}
export function damage(t,dmg,dx,dz,force,src,kind){if(t.dead||t.inv>0)return;if(t===G.player)dmg*=G.diff||.55;t.hp-=dmg;t.last=G.time;
 S.hit(t.x,t.z,t===G.player||src===G.player?1.4:.9);if(kind!=='arrow'&&Math.random()<.5)S.clang(t.x,t.z,.45);if(Math.random()<.5)S.shout(t.x,t.z,t===G.player?1.2:.8);
 W.fx.dust(lerp(src?src.x:t.x,t.x,.8),t.y+1.1+(t.horse?.9:0),lerp(src?src.z:t.z,t.z,.8),1,.45);
 if(src===G.player){G.hitstop=.045;G.shake=Math.max(G.shake,.22);G.ui&&G.ui.hit(t.hp<=0)}if(t===G.player){G.shake=Math.max(G.shake,.7);G.ui&&G.ui.hurt(Math.atan2(-dx,-dz))}
 if(t.hp<=0)return kill(t,dx,dz,force,src,kind);
 t.a.flT=1;t.a.flx=dx;t.a.flz=dz;push(t,dx,dz,.7*force);if(t!==G.player&&t.atk&&!t.atk.done&&Math.random()<.45){t.atk=null;stop(t.a)}t.cd=Math.max(t.cd,rnd(.25,.6))}
export function kill(t,dx,dz,force,src,kind){t.dead=true;t.hp=0;t.atk=null;const h=unseat(t);if(h&&h!==G.phorse){h.flee=1;h.want=9;h.wyaw=h.yaw+rnd(-1,1);if(h.spd<3)h.spd=3;if(Math.random()<.5)S.neigh(h.x,h.z)}
 if(h){t.vx=Math.sin(h.yaw)*h.spd*.8;t.vz=Math.cos(h.yaw)*h.spd*.8}const f=1.9*force;t.fall=startFall(t,dx*f,(kind==='lance'?1.7:.35)+(h?.8:0),dz*f);t.shd=t.shield;t.deadT=0;S.fall(t.x,t.z);
 if(src&&src.team===0&&t.team===1){G.stats.mine++;if(src===G.player){G.stats.kills++;G.slow=Math.max(G.slow,kind==='lance'?.32:0)}}}
// ------- arrows
const Q=new Float32Array(16),V=new Float32Array(3);
export function aimPitch(dx,dy,v){const g=9.8,a=v**4-g*(g*dx*dx+2*dy*v*v);if(a<0)return .72;return Math.atan((v*v-Math.sqrt(a))/(g*dx))}
export function loose(u,tx,ty,tz,v,spread,dmg){const a=u.a,x=a.nx+a.zx*.7,y=a.ny+a.zy*.7,z=a.nz+a.zz*.7,d=Math.hypot(tx-x,tz-z)||1,yaw=Math.atan2(tx-x,tz-z)+rnd(-1,1)*spread,p=aimPitch(d,ty-y,v)+rnd(-1,1)*spread*.6;const c=Math.cos(p)*v;const A={x,y,z,vx:Math.sin(yaw)*c,vy:Math.sin(p)*v,vz:Math.cos(yaw)*c,team:u.team,src:u,dmg,fly:true,t:0,i:0};G.arrows.push(A);if(G.arrows.length>W.arrows.N-4){const k=G.arrows.findIndex(q=>!q.fly);G.arrows.splice(k<0?0:k,1)}S.bow(u.x,u.z,u===G.player?1.3:.8);G.stats.arrows++;return A}
function stepArrow(A,dt){A.t+=dt;if(!A.fly){return}const n=2,h=dt/n;for(let s=0;s<n;s++){A.vy-=9.8*h;const ox=A.x,oy=A.y,oz=A.z;A.x+=A.vx*h;A.y+=A.vy*h;A.z+=A.vz*h;
  for(const u of G.units){if(u.dead||u.team===A.team)continue;const by=u.y+(u.horse?1.0:0),r=u.horse?.55:.36;if(A.y>by+1.95||A.y<u.y+.1)continue;const sx=A.x-ox,sz=A.z-oz,l=sx*sx+sz*sz||1e-6,t=clamp(((u.x-ox)*sx+(u.z-oz)*sz)/l,0,1),px=ox+sx*t-u.x,pz=oz+sz*t-u.z;if(px*px+pz*pz>r*r)continue;
   const v=Math.hypot(A.vx,A.vz)||1,dx=A.vx/v,dz=A.vz/v,f=Math.abs(angd(u.yaw,Math.atan2(-dx,-dz)));const cover=u.shield&&f<1.1&&(u===G.player?u.blocking:Math.random()<(u.wall||u.crouch?.78:u.blocking?.7:.30));
   if(cover){stick(A,u,22);u.a.jolt=.7;S.stick(u.x,u.z);W.fx.chips(A.x,A.y,A.z,3)}else{stick(A,u,A.y>by+1.5?4:2);damage(u,A.dmg,dx,dz,.7,A.src,'arrow')}return}
  const g=hAt(A.x,A.z);if(A.y<g+.02){A.fly=false;A.t=0;A.y=g+.05;W.fx.dust(A.x,g,A.z,1,.35);if(near(A)<25)S.stick(A.x,A.z);return}if(Math.abs(A.x)>230||Math.abs(A.z)>230){A.fly=false;A.t=99}}}
function stick(A,u,b){A.fly=false;A.t=0;A.u=u;A.b=b;const l=Math.hypot(A.vx,A.vy,A.vz)||1,dx=A.vx/l,dy=A.vy/l,dz=A.vz/l,p=u.a.wp,q=u.a.wq,i=b*4;const k=.62;qbasis(Q,0,dx,dy,dz,.3,.2,.9);qinvmul(Q,4,q,i,Q,0);A.q=Q.slice(4,8);let ox,oy,oz;if(b===22){ox=rnd(-.13,.13);oy=rnd(-.2,.25);oz=.16;qrot(V,0,q,i,ox,oy,oz);ox=V[0]-dx*k;oy=V[1]-dy*k;oz=V[2]-dz*k}else{ox=rnd(-.08,.08)-dx*k;oy=(b===4?.08:rnd(-.05,.18))-dy*k;oz=rnd(-.05,.05)-dz*k}
 // store in bone space
 Q[8]=-q[i];Q[9]=-q[i+1];Q[10]=-q[i+2];Q[11]=q[i+3];qrot(V,0,Q,8,ox,oy,oz);A.o=[V[0],V[1],V[2]]}
export function drawArrows(M,m4){const m=W.arrows.m,N=W.arrows.N;let i=0;for(const A of G.arrows){if(i>=N)break;let x=A.x,y=A.y,z=A.z;if(A.u){const p=A.u.a.wp,q=A.u.a.wq,b=A.b;if(A.u.gone||!A.u.a.sc[b]&&b===22)continue;qrot(V,0,q,b*4,A.o[0],A.o[1],A.o[2]);x=p[b*3]+V[0];y=p[b*3+1]+V[1];z=p[b*3+2]+V[2];qmul(Q,0,q,b*4,A.q,0)}else{const k=A.fly?0:.60,l=Math.hypot(A.vx,A.vy,A.vz)||1;qbasis(Q,0,A.vx,A.vy,A.vz,.3,.1,.9);const b=A.fly?.4:k;x-=A.vx/l*b;y-=A.vy/l*b;z-=A.vz/l*b}
  M.q.set(Q[0],Q[1],Q[2],Q[3]);M.p.set(x,y,z);m4.compose(M.p,M.q,M.s);m.setMatrixAt(i++,m4)}for(let k=i;k<(m._l||0);k++)m.setMatrixAt(k,M.z);m._l=i;m.count=Math.max(1,i);m.instanceMatrix.needsUpdate=true}
// ------- thinking
function retarget(u){const A=G.army[u.team];let b=null,bs=1e9;for(const t of G.units){if(t.dead||t.team===u.team||t.gone)continue;const d=Math.hypot(t.x-u.x,t.z-u.z);let s=d+(t.press||0)*(u.horse||u.wep==='bow'&&d>9?.2:1.6)-(t===u.tgt?1.2:0);if(t.fix&&u.wep!=='bow')s+=400;
  if(u.role==='spear'&&t.horse)s-=2.5;if(u.role==='knight'){if(t.role==='archer')s-=14;if(t.role==='spear'&&(t.brace||t.crouch))s+=12}if(u.wep==='bow'&&t.horse&&d<30)s-=5;if(s<bs){bs=s;b=t}}u.tgt=b}
function goTo(u,x,z,sp,yaw,dt){const dx=x-u.x,dz=z-u.z,d=Math.hypot(dx,dz);if(d<.22){u.dx=u.dz=0;if(yaw!==undefined)turn(u,yaw,4,dt);return true}const v=Math.min(sp,Math.max(.5,d*1.8));u.dx=dx/d*v;u.dz=dz/d*v;turn(u,Math.atan2(dx,dz),6,dt);return false}
const turn=(u,y,k,dt)=>{u.yaw+=angd(u.yaw,y)*(1-Math.exp(-k*dt))};
function foot(u,dt){const A=G.army[u.team],o=(A.o&&A.o[u.grp])||'hold',t=u.tgt;u.dx=u.dz=0;u.brace=u.crouch=u.wall=u.charge=false;const go=o==='charge';let d=1e9;if(t)d=Math.hypot(t.x-u.x,t.z-u.z);
 u.alert=G.state==='battle'&&(d<34||go);const bowman=u.role==='archer';
 if(bowman){const close=d<4.2&&!u.fix;if(close&&u.wep==='bow'){u.wep='sword';u.atk=null;stop(u.a);u.a.pitch=0;u.cd=.3}else if(!close&&u.wep==='sword'&&d>6.5&&!u.atk){u.wep='bow'}
  if(u.wep==='bow'){u.a.pitch=damp(u.a.pitch,u.atk?u.wp||0:0,6,dt);if(u.atk){u.atk.t-=dt;if(t&&!u.atk.done)turn(u,Math.atan2(t.x-u.x,t.z-u.z),7,dt);if(u.atk.t<=0&&!u.atk.done){u.atk.done=true;u.a.shot=1;if(t&&!t.dead){const T=d/44,sp=lerp(.030,.014,sat((u.skill-1)))*(u.team?1.15:1-.12*G.up.bow);const vx=t.horse?Math.sin(t.horse.yaw)*t.horse.spd:t.vx,vz=t.horse?Math.cos(t.horse.yaw)*t.horse.spd:t.vz;loose(u,t.x+vx*T,t.y+(t.horse?2.1:1.2),t.z+vz*T,44,sp,u.dmg)}}if(u.atk.t<-.35)u.atk=null;return}
   const R=u.fix?95:72;if(o!=='follow'&&t&&d<R&&d>4){if(u.cd<=0){u.a.shot=0;u.a.hold=0;const r=1.55*rnd(.92,1.1);play(u.a,'bow',r,.55);u.atk={t:(CL.bow.hit-.55)/r,done:false};u.wp=clamp(aimPitch(d,t.y-u.y,44),-.3,.7);u.cd=rnd(.35,1.5)}else turn(u,Math.atan2(t.x-u.x,t.z-u.z),5,dt);return}
   if(u.fix)return;if(go&&t){goTo(u,t.x,t.z,u.spd*.8,undefined,dt);return}if(o==='follow')return follow_(u,dt);goTo(u,u.slot.x,u.slot.z,u.spd,u.slot.yaw,dt);return}}
 const wall=o==='wall',R=wall?2.9:o==='hold'?6.5:o==='follow'?6:1e9,sr=Math.hypot(u.slot.x-u.x,u.slot.z-u.z);u.wall=wall;
 if(t&&d<R&&!(wall&&sr>1.6)&&!(o==='hold'&&sr>8&&d>2.6)){fight(u,t,d,dt,wall);return}
 if(o==='follow')return follow_(u,dt);
 const there=goTo(u,u.slot.x,u.slot.z,A.march||u.spd,u.slot.yaw,dt);if(there&&u.alert){if(t&&d<16){turn(u,Math.atan2(t.x-u.x,t.z-u.z),3,dt)}u.crouch=wall;if(wall)u.blocking=true,u.bt=.2;u.brace=u.role==='spear'&&(wall||t&&t.horse&&d<18)}}
function follow_(u,dt){const p=G.army[u.team].cmd;if(!p||p.dead)return goTo(u,u.slot.x,u.slot.z,u.spd,u.slot.yaw,dt);const y=p.yawS??p.yaw,c=Math.cos(y),s=Math.sin(y),o=u.off||[0,0],ox=o[0]*.9,oz=-4.5+o[1]*.9;const x=p.x+ox*c+oz*s,z=p.z-ox*s+oz*c,d=Math.hypot(x-u.x,z-u.z);goTo(u,x,z,Math.min(d>7?5.2:u.spd,1+d),y,dt)}
function fight(u,t,d,dt,wall){const sp=u.wep==='spear',rng=(sp?2.55:1.62)+(t.horse?.55:0),yaw=Math.atan2(t.x-u.x,t.z-u.z);turn(u,yaw,9,dt);t.press=(t.press||0)+1;u.charge=d<9;
 if(sp&&t.horse&&d<13&&!u.atk){u.brace=true;if(d>4)return}
 if(u.atk){u.atk.t-=dt;if(!u.atk.done&&u.atk.t<.22&&d>rng*.8&&!wall){u.dx=Math.sin(yaw)*1.9;u.dz=Math.cos(yaw)*1.9}if(u.atk.t<=0&&!u.atk.done){u.atk.done=true;S.swing(u.x,u.z,.8);if(d<rng+.55)strike(u,t,u.dmg*rnd(.8,1.2)*(sp&&t.horse?2.1:u.role==='sword'&&t.role==='spear'?1.25:1),1,sp?'stab':'cut')}if(-u.atk.t>.42)u.atk=null;return}
 if(d>rng+.25){const far=d>5?u.spd*1.12:d>3?u.spd*.75:1.7,wait=(t.press||0)>3&&d<rng+2;if(wait){const c=Math.cos(yaw),s=Math.sin(yaw);u.dx=c*u.side*.9;u.dz=-s*u.side*.9}else if(!wall||d<rng+1.2){u.dx=Math.sin(yaw)*far;u.dz=Math.cos(yaw)*far}return}
 if(u.cd<=0&&!u.blocking){const c=sp?pick(['thr','thr','ovr']):u.combo?pick(['bh1','bh2','bh3']):pick(['sl1','sl2','sl3','ovr']);u.combo=!sp&&!u.combo&&Math.random()<.65;swing(u,c,rnd(1.05,1.3)*(u.skill>1?1.12:1));u.cd=u.combo?rnd(.15,.5):rnd(.8,2.1)/u.skill;willBlock(t,u);if(Math.random()<.22)S.shout(u.x,u.z,.8);return}
 // footwork between blows
 const c=Math.cos(yaw),s=Math.sin(yaw),b=d<rng*.62?-1.3:0;u.sw=(u.sw||0)-dt;if(u.sw<0){u.sw=rnd(.6,1.8);u.side=pick([-1,0,0,1])}u.dx=c*u.side*.75+s*b;u.dz=-s*u.side*.75+c*b}
function rider(u,dt){const h=u.horse,A=G.army[u.team],o=(A.o&&A.o.cav)||'hold',t=u.tgt;let d=1e9;if(t)d=Math.hypot(t.x-u.x,t.z-u.z);u.alert=G.state==='battle'&&d<45;u.couch=false;const bow=u.role==='harcher';u.a.thr=damp(u.a.thr||0,0,7,dt);u.lc=(u.lc||0)-dt;
 if(h.rearT>0)return;const engage=t&&(o==='charge'||d<(o==='hold'?13:11));
 if(!engage){let x=u.slot.x,z=u.slot.z,y=u.slot.yaw;if(o==='follow'){const p=A.cmd;if(p&&!p.dead){const yw=p.yaw,c=Math.cos(yw),s=Math.sin(yw),of=u.off||[0,0],ox=clamp(of[0]*.55,-10,10)+(of[0]>0?3:-3),oz=-5+of[1]*.7;x=p.x+ox*c+oz*s;z=p.z-ox*s+oz*c;y=yw}}const dd=Math.hypot(x-u.x,z-u.z);if(dd<1.4){h.want=0;h.wyaw=y}else{h.want=clamp(dd*.8,1.2,A.march?Math.max(A.march,dd>12?6:1.6):9.5);h.wyaw=Math.atan2(x-u.x,z-u.z)}u.yaw=h.yaw;if(!bow)return}
 if(bow){if(t){const R=20,ang=Math.atan2(u.x-t.x,u.z-t.z)+u.side*.55;if(engage){const x=t.x+Math.sin(ang)*R,z=t.z+Math.cos(ang)*R;h.wyaw=Math.atan2(x-u.x,z-u.z);h.want=d<9?10.5:7.5}const ay=Math.atan2(t.x-u.x,t.z-u.z);if(u.atk){u.yaw+=angd(u.yaw,ay)*(1-Math.exp(-9*dt));u.a.pitch=damp(u.a.pitch,clamp(aimPitch(d,-1,44),-.3,.6),6,dt);u.atk.t-=dt;if(u.atk.t<=0&&!u.atk.done){u.atk.done=true;u.a.shot=1;const T=d/44;loose(u,t.x+t.vx*T,t.y+(t.horse?2.1:1.2),t.z+t.vz*T,44,.03,u.dmg)}if(u.atk.t<-.35)u.atk=null}else{u.yaw+=angd(u.yaw,h.yaw)*(1-Math.exp(-6*dt));u.a.pitch=damp(u.a.pitch,0,5,dt);if(u.cd<=0&&d<55&&Math.abs(angd(h.yaw,ay))<2.3){u.a.shot=0;u.a.hold=0;const r=1.8;play(u.a,'bow',r,.6);u.atk={t:(CL.bow.hit-.6)/r,done:false};u.cd=rnd(.6,1.8)}}}return}
 // lancers ride through, wheel round, and come again
 u.yaw=h.yaw;if(u.pass>0){u.pass-=dt;h.want=u.spd;h.wyaw=u.py;if(u.pass<=0||Math.hypot(u.x,u.z*.7)>62)u.pass=0}
 else{h.wyaw=Math.atan2(t.x+t.vx*.4-u.x,t.z+t.vz*.4-u.z);const off=Math.abs(angd(h.yaw,h.wyaw));h.want=off>1.2&&d<13?4.2:d<3.4&&h.spd<3.5?1.2:u.spd;u.couch=d<34&&off<.9;if(d<4.2&&h.spd>4.5&&off<.6){u.pass=rnd(1.5,2.2);u.py=h.yaw+rnd(-.25,.25)}}
 if(u.pass>0)u.couch=u.pass>1.2;lance(u,h,t,d);
 if(h.spd<3.4&&d<3.6&&u.lc<=0&&facing(u,t.x,t.z)<1){u.lc=rnd(.9,1.5);u.a.thr=1;u.couch=true;willBlock(t,u);S.swing(u.x,u.z);strike(u,t,u.dmg*.62,.9,'stab')}}
export function lance(u,h,t,d){const me=u===G.player;if(u.lc>0||h.spd<(me?3.8:4.6))return;const c=Math.sin(h.yaw),s=Math.cos(h.yaw);for(const e of G.units){if(e.dead||e.team===u.team||e.fix)continue;const dx=e.x-u.x,dz=e.z-u.z,f=dx*c+dz*s,r=dx*s-dz*c;if(f<.6||f>3.7||Math.abs(r)>(me?1.3:1.05))continue;u.lc=me?.32:.55;u.a.thr=1;
  // a braced spear stops a horse
  if(e.role==='spear'&&(e.brace||e.crouch)&&facing(e,u.x,u.z)<.8&&u!==G.player&&Math.random()<.8){h.rearT=1.5;h.spd=.5;S.neigh(h.x,h.z);S.clang(h.x,h.z);damage(u,115,-c,-s,1.1,e,'stab');swing(e,'thr',1.6);return}
  const v=h.spd/9;if(me)e.blocking=false;strike(u,e,u.dmg*(me?3.9:2.7)*v,1.5+v*1.2,'lance');W.fx.dust(e.x,e.y,e.z,4,1);W.fx.sparks(lerp(u.x,e.x,.8),e.y+1.3,lerp(u.z,e.z,.8),6);S.shield(e.x,e.z,1.4);if(u===G.player)G.shake=1;return}}
function trample(h,dt){if(h.spd<4||!h.rider)return;const x=h.x+Math.sin(h.yaw)*.9,z=h.z+Math.cos(h.yaw)*.9;for(const e of G.units){if(e.dead||e.horse||e.fix||e.team===h.rider.team)continue;const dx=e.x-x,dz=e.z-z;if(dx*dx+dz*dz<.95&&(e.trT||0)<G.time){e.trT=G.time+.9;const l=Math.hypot(dx,dz)||1;damage(e,20+h.spd*2.4,(dx/l+Math.sin(h.yaw))*.7,(dz/l+Math.cos(h.yaw))*.7,1.5,h.rider,'ram');h.spd*=h.rider===G.player?.95:.86}}}
export function stepHorse(h,dt){h.rearT=Math.max(0,h.rearT-dt);h.rear=damp(h.rear,h.rearT>.25?1:0,h.rearT>.25?7:5,dt);
 if(h.flee){h.want=9.5;if(Math.abs(h.x)>96||Math.abs(h.z)>104){h.gone=true}else if(Math.random()<dt*.8)h.wyaw=Math.atan2(h.x,h.z)+rnd(-.5,.5)}
 if(h.rearT>0)h.want=0;const v=h.want-h.spd;h.spd+=clamp(v,-dt*(h.brake?14:8),dt*(h.spd<4?6.5:5.5));const max=lerp(2.7,1.45,sat(h.spd/9)),e=angd(h.yaw,h.wyaw);h.turn=damp(h.turn,clamp(e*2.2,-max,max),6,dt);if(h.rearT<=0)h.yaw+=h.turn*dt;h.roll=damp(h.roll,-h.turn*h.spd*.016,5,dt);
 const nx=h.x+Math.sin(h.yaw)*h.spd*dt,nz=h.z+Math.cos(h.yaw)*h.spd*dt;h.x=nx;h.z=nz;h.y=hAt(h.x,h.z);const f=hAt(h.x+Math.sin(h.yaw)*.8,h.z+Math.cos(h.yaw)*.8),b=hAt(h.x-Math.sin(h.yaw)*.8,h.z-Math.cos(h.yaw)*.8);h.slope=damp(h.slope||0,-Math.atan2(f-b,1.6),6,dt);h.y=(f+b)/2;
 // hoof beats
 const p0=h._p||0;h._p=h.ph;if(h.spd>.8&&!h.lodF)for(let k=0;k<4;k++){const a=((p0+h.off[k])%1+1)%1,c=((h.ph+h.off[k])%1+1)%1;if(c<a){const x=h.wp[(9+k*4)*3],z=h.wp[(9+k*4)*3+2];S.hoof(x,z,sat(.35+h.spd/9)*(h.rider===G.player?.9:.55));const g=h.spd/9;W.fx.dust(x,h.y,z,h.spd>5?2:1,.45+g*.6,Math.sin(h.yaw)*h.spd*.5,Math.cos(h.yaw)*h.spd*.5);if(h.spd>6)W.fx.clods(x,h.y,z,2,Math.sin(h.yaw)*h.spd,Math.cos(h.yaw)*h.spd)}}
 trample(h,dt)}
export function think(dt){for(const u of G.units)u.press=0;
 for(const u of G.units){if(u.dead||u===G.player)continue;u.cd-=dt;u.tt-=dt;if(u.bt>0){u.bt-=dt;if(u.bt<=0)u.blocking=false}if(G.state!=='battle'){u.alert=false;if(u.horse){u.yaw=u.horse.yaw}else if(!u.cheer)goTo(u,u.slot.x,u.slot.z,2.4,u.slot.yaw,dt);else u.dx=u.dz=0;continue}
  if(u.tt<=0||!u.tgt||u.tgt.dead){u.tt=rnd(.4,.8);retarget(u)}if(u.rout){const y=u.team?0:Math.PI;u.alert=false;u.blocking=false;u.atk=null;if(u.horse){u.horse.want=9;u.horse.wyaw=y;u.yaw=u.horse.yaw}else{u.dx=Math.sin(y)*4.6;u.dz=Math.cos(y)*4.6;turn(u,y,5,dt)}if(Math.abs(u.z)>98){u.gone=u.dead=true}continue}
  if(u.horse)rider(u,dt);else foot(u,dt)}}
export function move(dt){const L=G.units;
 // keep bodies apart
 for(let i=0;i<L.length;i++){const a=L[i];if(a.dead||a.fix)continue;for(let j=i+1;j<L.length;j++){const b=L[j];if(b.dead||b.fix)continue;const dx=b.x-a.x;if(dx>2||dx<-2)continue;const dz=b.z-a.z;if(dz>2||dz<-2)continue;const ra=a.horse?.85:.46,rb=b.horse?.85:.46,m=(ra+rb)*(a.wall&&b.wall?.85:a.team!==b.team?1.18:1),d2=dx*dx+dz*dz;if(d2>=m*m||d2<1e-6)continue;const d=Math.sqrt(d2),k=(m-d)/d*.5*(a.team!==b.team?1:.7),wa=a.horse?.15:b.horse?1.6:1,wb=b.horse?.15:a.horse?1.6:1;const s=a===G.player?.5:1,q=b===G.player?.5:1;shift(a,-dx*k*wa*s,-dz*k*wa*s);shift(b,dx*k*wb*q,dz*k*wb*q)}}
 for(const u of L){if(u.dead)continue;u.inv=Math.max(0,(u.inv||0)-dt);if(u.horse){const h=u.horse;u.x=h.x;u.z=h.z;u.y=h.y;u.vx=Math.sin(h.yaw)*h.spd;u.vz=Math.cos(h.yaw)*h.spd;continue}if(u.fix){u.vx=u.vz=0;continue}
  const k=1-Math.exp(-(u===G.player?10:6)*dt);u.vx+=((u.dx||0)-u.vx)*k;u.vz+=((u.dz||0)-u.vz)*k;const e=Math.exp(-7*dt);u.kx=(u.kx||0)*e;u.kz=(u.kz||0)*e;u.x+=(u.vx+u.kx)*dt;u.z+=(u.vz+u.kz)*dt;if(G.siege&&u.z>63.8)u.z=63.8;u.y=damp(u.y,hAt(u.x,u.z),18,dt)}}
function shift(u,x,z){u.x+=x;u.z+=z;if(u.horse){u.horse.x+=x;u.horse.z+=z}}
// ------- rival commander
export function rival(dt){const A=G.army[1];if(G.state!=='battle'||!A.plan)return;A.t=(A.t||0)+dt;const E=G.units.filter(u=>u.team===1&&!u.dead),F=G.units.filter(u=>u.team===0&&!u.dead);if(!E.length||!F.length)return;let gap=1e9;for(const e of E){if(e.horse||e.fix)continue;for(const f of F){const d=Math.hypot(e.x-f.x,e.z-f.z);if(d<gap)gap=d}}
 const P=A.plan;if(P==='hold'){if(!A.go&&(gap<17||A.t>75)){A.go=1;order(1,'inf','charge');order(1,'spr','charge')}if(!A.c&&A.t>14){A.c=1;order(1,'cav','charge')}}
 else{if(!A.go){const v=P==='rush'?3.0:1.75;A.march=v+.25;A.az-=v*dt;const c=Math.cos(A.ayaw),s=Math.sin(A.ayaw);for(const u of E)if(u.off&&!u.fix&&(u.grp!=='cav'||!A.c))u.slot={x:A.ax+u.off[0]*c+u.off[1]*s,z:A.az-u.off[0]*s+u.off[1]*c,yaw:A.ayaw};if(gap<(P==='rush'?26:17)||A.t>70){A.go=1;A.march=0;order(1,'inf','charge');order(1,'spr',P==='smart'?'hold':'charge');S.horn(.5)}}
  if(!A.c&&A.t>(P==='rush'?3:9)){A.c=1;order(1,'cav','charge')}if(A.go&&P==='smart'&&!A.s&&A.t>28){A.s=1;order(1,'spr','charge')}}
 const cm=A.cmd;if(!A.br&&E.length<=Math.max(2,A.n0*.11)&&(!cm||cm.dead)){A.br=1;for(const e of E)if(!e.fix)e.rout=true;G.ui&&G.ui.say('They are running!')}}
// ------- frame
let fr=0;const ZS=[0,0,0];const SW=(a,x,z,dt)=>{const w=U.uWind.value;a[0]=damp(a[0],clamp(-x*.085+w.x*.10,-.6,.6),4,dt);a[2]=damp(a[2],clamp(-z*.085+w.y*.10,-.6,.6),4,dt);a[1]=Math.hypot(a[0],a[2])*.55};
export function animate(dt,cam,Qh){fr++;men.begin();const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z,e=cam.matrixWorldInverse.elements,fx=-e[2],fz=-e[10],fy=-e[6];const near2=Qh.hi*Qh.hi;let hi=0;
 const vis=(x,y,z,r)=>{const dx=x-cx,dy=y-cy,dz=z-cz,f=dx*fx+dy*fy+dz*fz;return[f>-r-3,dx*dx+dy*dy+dz*dz,f]};
 for(const h of G.horses){const[v,d2]=vis(h.x,h.y+1,h.z,3);const skip=(!v&&d2>150)||(d2>1600&&((fr+h.row)&1));h.lodF=d2>900;h.acc=(h.acc||0)+dt;if(!skip||h.fresh!==1){evalHorse(h,h.acc);h.acc=0;h.fresh=1;SW(h.sway,h.wp?Math.sin(h.yaw)*h.spd:0,Math.cos(h.yaw)*h.spd,dt*(d2>1600?2:1));writeHorse(h.row,h);writeMeta(h.row,h.sway,h.seed*7,TEAMC[h.team],h.team,h.hue,.75)}if(v){const l=d2<near2*1.3&&hi<Qh.maxHi?(hi++,0):1;men.add(h.kind+l,h.row)}}
 for(const u of G.units){if(u.gone)continue;const[v,d2]=vis(u.x,u.y+1,u.z,3);const a=u.a;u.acc=(u.acc||0)+dt;
  if(u.dead){u.deadT+=dt;if(u.fall&&!u.fall.done){stepFall(u,u.fall,dt,hAt);u.acc=0;SW(a.sway,0,0,dt);if(u.fall.done){W.fx.dust(a.wp[0],u.y,a.wp[2],2,.7)}writeMan(u.row,a);writeMeta(u.row,ZS,u.id,TEAMC[u.team],u.team,SK(u),.9)}else if(u.sink>0){u.sink-=dt;for(let i=0;i<29;i++)a.wp[i*3+1]-=dt*.16;writeMan(u.row,a);if(u.sink<=0){u.gone=true}}}
  else{const far=d2>1500;if((v||d2<120)&&!(far&&((fr+u.row)&1))||a.fresh){evalMan(u,u.acc,G.time);u.acc=0;SW(a.sway,u.vx,u.vz,dt*(far?2:1));writeMan(u.row,a);writeMeta(u.row,a.sway,u.id*1.7,TEAMC[u.team],u.team,SK(u),.55+.4*((u.id*7)%10)/10)}else if(u.atk||a.clip){a.ct+=0}}
  if(!v)continue;const l=(u===G.player||d2<near2&&hi<Qh.maxHi)?(hi++,0):1;const R=u.row;if(u.role==='hero'){men.add('hero'+l,R);if(u.wep==='sword'){men.add('wsword'+l,R)}else if(u.wep==='bow'){men.add('wbow'+l,R);men.add('warrow'+l,R);men.add('wquiver'+l,R)}else men.add('wspear'+l,R);if(u.shield||u.shd&&u.dead)men.add('wshield'+l,R)}else men.add((u.role==='harcher'?'archer':u.role)+l,R)}
 men.end();
 // clear the field slowly so it never piles up
 let n=0;for(const u of G.units)if(u.dead&&!u.gone&&!u.sink&&u.fall?.done)n++;if(n>Qh.bodies){for(const u of G.units)if(u.dead&&!u.gone&&!u.sink&&u.fall?.done&&u!==G.player){u.sink=2.2;break}}
 for(let i=G.units.length-1;i>=0;i--){const u=G.units[i];if(u.gone){free.push(u.row);G.units.splice(i,1)}}for(let i=G.horses.length-1;i>=0;i--){const h=G.horses[i];if(h.gone&&!h.rider){free.push(h.row);G.horses.splice(i,1)}}}
const SK=u=>ZS;
export function physics(dt){for(const h of G.horses)stepHorse(h,dt);for(const A of G.arrows)stepArrow(A,dt);if(G.arrows.length>60)for(let i=G.arrows.length-1;i>=0;i--){const A=G.arrows[i];if(!A.fly&&(A.t>40||A.u&&A.u.gone))G.arrows.splice(i,1)}W.fx.step(dt)}
