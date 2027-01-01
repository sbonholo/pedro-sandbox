/* ===== THE FIGHT ===== */
let G=null,T=0,TS=1,slowT=0,PM=1;
const cam={x:0,y:-70,z:1,sh:0,tz:1},fxL=[];
const newPad=()=>({x:0,y:0,a:0,s:0,j:0,d:0,u:0,ah:false,sh:false,jh:false,aT:0});
const press=(f,b)=>{f.pad[b]=.14};
/* little pictures that live for a moment */
function fx(k,x,y,o){if(fxL.length>(PM<1?90:170)&&k!=='ko'&&k!=='txt')return;fxL.push(Object.assign({k,x,y,t:0,d:.4,vx:0,vy:0},o))}
function dust(x,y,n,c,sp=60){for(let i=0;i<n*PM;i++)fx('puff',x+rnd(-8,8),y-rnd(4),{vx:rnd(-sp,sp),vy:-rnd(5,30),d:rnd(.3,.6),r:rnd(5,11),c:c||'#ffffff'})}
function sparks(x,y,n,c,sp=300){for(let i=0;i<n*PM;i++){const a=rnd(6.28),v=rnd(.35,1)*sp;fx('spk',x,y,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,d:rnd(.18,.42),c,w:rnd(1.6,3.6),g:500})}}
const txt=(x,y,s,c,z,d)=>fx('txt',x,y,{s,c:c||'#fff',z:z||16,d:d||.9,vy:-34});
const shake=a=>{cam.sh=Math.min(14,Math.max(cam.sh,a))};
function boomFx(x,y,r,c,c2){fx('flash',x,y,{r:r*1.25,c:c2||'#fff',d:.2});fx('ring',x,y,{r0:r*.3,r1:r*1.35,c,w:9,d:.36});fx('ring',x,y,{r0:r*.1,r1:r*.95,c:'#fff',w:5,d:.26});for(let i=0;i<8*PM;i++){const a=rnd(6.28);fx('puff',x+Math.cos(a)*r*.4,y+Math.sin(a)*r*.4,{vx:Math.cos(a)*r*1.6,vy:Math.sin(a)*r*1.6-20,d:rnd(.35,.7),r:rnd(.2,.36)*r,c:i&1?c:'#fff1d8'})}sparks(x,y,10,c2||c,r*7)}
/* ---------- fighters ---------- */
let uid=0;
function mkF(k,o){const d=DEF(k),f=Object.assign({id:++uid,k,d,team:0,ctl:'ai',lv:3,up:0,x:0,y:0,vx:0,vy:0,face:1,on:null,z:d.z,pct:0,hp:0,max:0,lives:3,st:'free',t:0,m:null,sp:null,j:2,fury:0,cN:0,cD:0,upU:false,adU:false,dcd:0,inv:0,fz:0,stun:0,fl:0,hs:new Set(),hb:null,hbT:0,chain:0,chT:0,chg:0,trap:0,trapK:'',star:0,fast:0,pad:newPad(),pose:AN.G[d.st].slice(),tp:null,ph:0,run:0,rot:0,flip:0,land:0,tr:[],ko:0,dealt:0,kos:0,falls:0,last:null,lastT:0,drop:0,hide:false,twirl:0,dead:false,rT:0,stg:0,dizzy:0,T0:rnd(9),comb:0,combT:0,shk:0,best:0},o);f.L=skinL(k,f.skin);f.W=d.look.W;f.wt=d.wt*(1+.018*f.up);f.pw=d.pw*(1+.028*f.up);if(f.hp)f.max=f.hp;return f}
const foes=f=>G.F.filter(e=>e.team!==f.team&&!e.dead&&e.st!=='resp'),alive=f=>!f.dead;
const mid=f=>f.y-(f.H||38*f.z);
const calm=v=>{v.m=v.sp=v.hb=null;v.hide=false;v.ctr=0;v.tng=0;v.twirl=0;v.wz=1;v.las=0;v.dr=0;v.slam=false;v.q2=false;v.tr.length=0;v.tq=null;if(v.empty&&!G.pj.some(p=>p.ret&&p.o===v))v.empty=false};
const mvc={};
function moveOf(f,k){const id=f.k+k+f.z.toFixed(2);if(mvc[id])return mvc[id];const n=MV[k],s=STY[f.d.st],q=s.t*(f.d.q||1),z=f.z/.8,an=AN[f.d.st][k],r=f.d.wp==='dagger'?4:s.r,thr=f.d.st==='pole'&&/^(j1|j2|sm|da)$/.test(k),far=k==='up'||k==='au'?.5:1;
 return mvc[id]={k,wu:n[0]*q,ac:n[1]*(k==='an'||k==='ad'?1:Math.sqrt(q)),re:n[2]*q,d:n[3]*s.d,kb:n[4]*s.k,kg:n[5]*s.k,an:n[6],bx:[(n[7]-(k==='an'?r:0))*z,(n[8]-(k==='up'||k==='au'?r:0)+(thr?6:0))*z,(n[9]+r*far)*z,n[10]*z],vf:n[11],a:an.a,b:an.b,s:an.s||0,foot:an.foot,far:an.far!=null?an.far:(f.d.st==='fist'&&k==='j1'?1:0),line:f.d.st==='fist'||f.d.st==='bow'||thr||an.foot}}
/* what an attack does to somebody */
function hurt(v,h,a){/* h: d kb kg an dir x y el */
 if(v.dead||v.down||v.st==='resp'||G.phase==='end')return false;
 if(v.bub>0&&h.d>0){v.bub=0;v.inv=.5;v.vx+=sgn(v.x-(a?a.x:0))*120;SND.fx('nova');fx('ring',v.x,mid(v),{r0:36,r1:80,c:'#9fe8ff',w:6,d:.35});sparks(v.x,mid(v),12,'#dff8ff',300);txt(v.x,mid(v)-44,'BLOCKED','#9fe8ff',18);return false}
 if(v.inv>0){if(v.st==='dodge'&&v.t<.2&&!v.pf){v.pf=true;if(v.ctl!=='ai'){SND.fx('perfect');txt(v.x,mid(v)-40*v.z,'PERFECT','#9ff6ff',19);job('pf',1,v);slowT=.42;v.fury=Math.min(100,v.fury+10);fx('ring',v.x,mid(v),{r0:10,r1:70,c:'#9ff6ff',w:5,d:.4})}}return false}
 if(v.ctr&&a&&!h.proj){v.ctr=0;v.inv=.6;v.t=0;v.sp=CTR;v.face=sgn(a.x-v.x);v.hb=null;SND.fx('clang');SND.fx('perfect');slowT=.3;boomFx(v.x+v.face*22,mid(v),46,v.d.c,v.d.c2);txt(v.x,mid(v)-44,'COUNTER',v.d.c2,20);blast(v,v.x+v.face*24,mid(v),74,{d:h.d*1.3+6,kb:300,kg:330,an:38});return false}
 if(v.ctr&&h.proj){SND.fx('clang');fx('ring',v.x+v.face*20,mid(v),{r0:6,r1:34,c:v.d.c2,w:4,d:.25});return'ref'}
 /* two attacks meet: clang! */
 if(a&&!h.proj&&!h.ult&&a.st==='atk'&&v.st==='atk'&&v.m&&!v.boss&&!a.boss&&!v.custom&&v.face===-a.face&&v.t>=v.m.wu*.55&&v.t<=v.m.wu+v.m.ac+.02&&!(v.clT>G.t)){v.clT=a.clT=G.t+1;const x=(a.x+v.x)/2,y=(mid(a)+mid(v))/2;for(const f of[a,v]){f.fz=.11;f.st='free';f.m=null;f.lag=.14;f.tr.length=0;f.vx=-f.face*230;f.fury=Math.min(100,f.fury+5);f.hs.clear()}SND.fx('clang');shake(6);fx('star',x,y,{r:34,c:'#ffb12e',c2:'#fff3c0',d:.22,a:rnd(6)});fx('ring',x,y,{r0:6,r1:74,c:'#fff',w:6,d:.3});sparks(x,y,18,'#ffe27a',430);if(a.ctl!=='ai'||v.ctl!=='ai'){txt(x,y-46,'CLASH!','#ffe27a',22);slowT=Math.max(slowT,.16)}return false}
 const cg=h.chg||0,pw=(a?a.pw*(a.star>0?1.35:1):1)*(h.lv||1),d=h.d*pw*(1+cg*.65)*(v.dizzy>0?1.5:1);
 if(v.st==='trap'||v.trap>0){v.trap=0;if(v.st==='trap')v.st='free'}
 if(a){a.dealt+=d;if(cg>.25)job('sm',1,a);if(a.st==='sp'||h.proj)job('sp',1,a);a.fury=Math.min(100,a.fury+(h.ult?0:d*.62*(a.ctl==='ai'?.6:1)));a.comb=a.combT>0?a.comb+1:1;a.combT=1.1;a.best=Math.max(a.best,a.comb);job('comb',a.comb,a,1);v.last=a;v.lastT=5}
 v.fury=Math.min(100,v.fury+d*.4*(v.ctl==='ai'?.5:1));v.fl=.16;
 const dir=h.dir||1,x=h.x!=null?h.x:v.x,y=h.y!=null?h.y:mid(v),col=a?a.d.c:'#ff7a5a',c2=a?a.d.c2:'#fff';
 if(v.custom){v.onHit(d,h,a);hitFx(x,y,d,dir,col,c2,h.an);txt(x+rnd(-8,8),y-30,String(Math.round(d)),d>=12?'#ffb12e':'#fff',14+Math.min(11,d*.6),.7);SND.fx(d>=8?'smack':'punch');if(a&&!h.proj)a.fz=.06;return true}
 if(v.max){v.hp-=d;v.pct=Math.min(200,(1-v.hp/v.max)*110)}else v.pct=Math.min(999,v.pct+d);
 let q=(h.kb*1.04+h.kg*1.26*v.pct/100)*(a?a.kp||1:1)*(1+cg*.42)*G.sd/v.wt;
 if(v.boss){v.stg+=d;hitFx(x,y,d,dir,col,c2,h.an);v.fz=.05;if(a&&!h.proj)a.fz=.06;if(v.hp<=0){bossDown(v,a);return true}if(v.stg>58){v.stg=0;v.dizzy=2.3;calm(v);v.st='dizzy';v.t=0;v.vx=dir*120;txt(v.x,mid(v)-60*v.z,'DIZZY!','#ffe27a',24);SND.fx('crack');shake(7)}return true}
 if(v.max&&v.hp<=0){q=Math.max(q,620);v.doom=true}
 const s=Math.abs(h.an)<65&&h.an>0?-v.pad.y*0:0,an=(h.an+s)*Math.PI/180;
 calm(v);v.st='hurt';v.t=0;v.on=null;v.chT=0;v.rot=0;
 v.vx=dir*Math.cos(an)*q;v.vy=-Math.sin(an)*q;if(h.an>=0&&h.an<30&&q<260)v.vy=Math.min(v.vy,-60);v.stun=.1+q*.00088+(h.st||0);v.tum=q>400;v.kv=q;v.spin=-dir*(q>400?rnd(7,11):0);v.face=-dir;v.upU=false;v.adU=false;v.j=Math.max(v.j,1);
 const fz=cl(.035+d*.0065,.045,.17)*(q>650?1.35:1);v.fz=fz;v.shk=fz;if(a&&!h.proj)a.fz=fz*.9;
 hitFx(x,y,d,dir,col,c2,h.an);
 if(q>620){shake(9);SND.fx('smash');G.imp=.16;G.impX=x;G.impY=y;G.impC=col;if(v.ctl!=='ai'||a&&a.ctl!=='ai')buzz(40)}else if(d>=8){shake(4+d*.15);SND.fx('smack')}else SND.fx('punch',Math.min(5,a?a.comb:0));
 txt(v.x+rnd(-8,8),v.y-74*v.z-6,String(Math.round(d)),d>=12?'#ffb12e':'#fff',13+Math.min(11,d*.6),.7);
 if(a&&a.ctl!=='ai'&&a.comb>=3&&a.comb%1===0){G.combo={n:a.comb,t:1.1,p:a}}
 return true}
function hitFx(x,y,d,dir,c,c2,an){const r=Math.min(34,13+d*1.25);fx('star',x,y,{r,c,c2,d:.15+d*.002,a:rnd(6)});fx('ring',x,y,{r0:4,r1:r*1.9,c:c2,w:3+d*.25,d:.24});sparks(x,y,4+d*.7,c2,190+d*16);if(d>=9)for(let i=0;i<5*PM;i++){const a=-an*Math.PI/180+rnd(-.4,.4),v=rnd(200,520);fx('spk',x,y,{vx:Math.cos(a)*v*dir,vy:Math.sin(a)*v,d:rnd(.25,.45),c,w:rnd(3,5.5)})}}
/* everyone inside a circle */
function blast(a,x,y,r,h){let n=0;for(const v of foes(a)){const dx=v.x-x,dy=mid(v)-y,rr=r+(v.R||17*v.z/.8);if(dx*dx+dy*dy<rr*rr){if(hurt(v,{...h,dir:h.dir||sgn(dx||a.face),x:v.x-dx*.3,y:mid(v)-dy*.3,proj:h.proj!==false},a))n++}}return n}
function boxHit(f,bx,h,far){let any=false;for(const v of foes(f)){if(f.hs.has(v.id))continue;const hw=(v.R||12*v.z/.8),vh=v.HH||60*v.z/.8,x0=f.x+(f.face>0?bx[0]:-bx[2]),x1=f.x+(f.face>0?bx[2]:-bx[0]),y0=f.y+bx[1],y1=f.y+bx[3];if(v.x+hw<x0||v.x-hw>x1||v.y<y0||v.y-vh>y1)continue;f.hs.add(v.id);const ix=cl(v.x,x0+4,x1-4),iy=cl(mid(v),y0+4,y1-4),dir=h.both?sgn(v.x-f.x||f.face):f.face;const r=hurt(v,{...h,dir,x:(ix+v.x)/2,y:(iy+mid(v))/2},f);if(r)any=true}return any}
/* ---------- things that fly, and things that wait ---------- */
function shoot(f,o){const p=Object.assign({o:f,team:f.team,k:'orb',x:f.x+f.face*20,y:mid(f)-4,vx:0,vy:0,g:0,life:1,t:0,r:12,d:5,kb:180,kg:180,an:30,hs:new Set(),a:0},o);G.pj.push(p);return p}
function zone(f,o){const z=Object.assign({o:f,team:f?f.team:-9,k:'boom',x:0,y:0,w:80,h:60,dl:0,life:.3,t:0,d:8,kb:240,kg:240,an:70,hs:new Set(),rep:0,rt:0},o);G.zn.push(z);return z}
function boomP(p){const e=p.ex;boomFx(p.x,p.y,e.r,p.c||p.o.d&&p.o.d.c||'#ff9a3a','#ffe9a0');SND.fx('boom');shake(5);blast(p.o,p.x,p.y,e.r,{d:e.d,kb:e.kb,kg:e.kg,an:e.an||60})}
function stepPj(dt){for(const p of G.pj){p.t+=dt;p.a+=dt*(p.sp||0);
 if(p.home){let b=null,bd=1e9;for(const v of G.F)if(v.team!==p.team&&!v.dead&&v.st!=='resp'){const d=Math.hypot(v.x-p.x,mid(v)-p.y);if(d<bd){bd=d;b=v}}if(b){const a=Math.atan2(mid(b)-p.y,b.x-p.x);let c=Math.atan2(p.vy,p.vx),q=a-c;q=Math.atan2(Math.sin(q),Math.cos(q));c+=cl(q,-p.home*dt,p.home*dt);const s=Math.min(p.vm||1e9,Math.hypot(p.vx,p.vy)+(p.acc||0)*dt);p.vx=Math.cos(c)*s;p.vy=Math.sin(c)*s}}
 if(p.ret){const q=p.t/p.ret;if(q>1){const a=Math.atan2(mid(p.o)-p.y,p.o.x-p.x);p.vx=Math.cos(a)*470;p.vy=Math.sin(a)*470;if(!p.back){p.back=true;p.hs.clear()}if(Math.hypot(p.o.x-p.x,mid(p.o)-p.y)<26||p.o.dead){p.dead=true;p.o.empty=false;if(!p.o.dead)SND.fx('clang')}}else p.vx*=1-dt*2.2}
 if(p.slow)p.vx*=1-dt*p.slow;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
 if(p.floor){if(Math.abs(p.x)>HW-4)p.dead=true;p.y=p.fy;if(Math.random()<dt*30)dust(p.x,p.y,1,null,40)}
 else if(p.g&&p.vy>0||p.wall){const pf=landAt(p.x,p.y-p.vy*dt-p.r,p.y+p.r*.6);if(pf){if(p.bounce&&p.vy>50){p.y=pf.y-p.r*.6;p.vy*=-p.bounce;p.vx*=.8;SND.fx('land')}else if(p.ex){boomP(p);p.dead=true}else if(!p.bounce){p.dead=true;fx('ring',p.x,p.y,{r0:3,r1:20,c:p.c||'#fff',w:3,d:.2});dust(p.x,p.y,2)}else p.vy=0}}
 if(!p.dead)for(const v of G.F){if(v.team===p.team||v.dead||v.st==='resp'||p.hs.has(v.id))continue;const hw=(v.R||12*v.z/.8),vh=v.HH||60*v.z/.8;if(p.x+p.r<v.x-hw||p.x-p.r>v.x+hw||p.y-p.r>v.y||p.y+p.r<v.y-vh)continue;
  if(p.trap&&!v.boss&&v.inv<=0){p.hs.add(v.id);calm(v);v.trap=p.trap;v.trapK=p.k==='iball'?'ice':p.k;v.st='trap';v.t=0;v.vx=v.vy=0;v.on=null;hurt0(v,p);p.dead=true;break}
  if(p.ex){if(v.inv>0&&v.st!=='dodge')continue;if(v.inv>0){hurt(v,{d:0,kb:0,kg:0,an:0,proj:1},p.o);continue}boomP(p);p.dead=true;break}
  p.hs.add(v.id);const r=hurt(v,{d:p.d,kb:p.kb,kg:p.kg,an:p.an,dir:sgn(p.vx||p.o.face),x:(p.x+v.x)/2,y:p.y,proj:true,st:p.st,lv:p.lv,ult:p.ult},p.o);if(r==='ref'){p.o=v;p.team=v.team;p.vx*=-1.3;p.vy*=-1;p.hs.clear();p.home=0;p.ret=0;break}if(r&&!p.prc){p.dead=true;break}if(r&&p.rh)setTimeout(()=>p.hs.delete(v.id),p.rh*1000)}
 if(p.t>p.life&&!p.dead){if(p.ex)boomP(p);else if(p.k==='bubble')fx('ring',p.x,p.y,{r0:p.r,r1:p.r*1.5,c:'#dffcff',w:3,d:.2});p.dead=true;if(p.ret)p.o.empty=false}
 if(Math.abs(p.x)>BLX+140||p.y>BLB+60||p.y<BLT-360)p.dead=true}
 G.pj=G.pj.filter(p=>!p.dead)}
function hurt0(v,p){const o=p.o;v.last=o;v.lastT=5;v.pct+=p.d;o.dealt+=p.d;o.fury=Math.min(100,o.fury+p.d*.6);v.fl=.14;SND.fx('nova');txt(v.x,v.y-74*v.z,String(p.d),'#fff',15,.7)}
function stepZn(dt){for(const z of G.zn){z.t+=dt;if(z.fol){z.x=z.fol.x+(z.ox||0);z.y=z.fol.y+(z.oy||0);if(z.fol.st!=='sp'&&!z.keep)z.dead=true}const q=z.t-z.dl;if(q<0)continue;if(!z.on){z.on=true;if(z.go)z.go(z)}if(q>z.life){z.dead=true;continue}if(z.vis)continue;if(z.rep){z.rt-=dt;if(z.rt<=0){z.rt=z.rep;z.hs.clear();z.n=(z.n||0)+1}}
 for(const v of G.F){if(v.team===z.team||v.dead||v.st==='resp'||z.hs.has(v.id))continue;const hw=(v.R||12*v.z/.8),vh=v.HH||60*v.z/.8;if(v.x+hw<z.x-z.w/2||v.x-hw>z.x+z.w/2||v.y<z.y-z.h||v.y-vh>z.y)continue;z.hs.add(v.id);
  if(z.trap&&!v.boss){if(v.inv<=0){calm(v);v.trap=z.trap;v.trapK=z.k;v.st='trap';v.t=0;v.vx=v.vy=0;hurt0(v,{o:z.o,d:z.d})}continue}
  const last=!z.rep||z.t-z.dl+z.rep>z.life;hurt(v,{d:z.d,kb:last?z.kb:60,kg:last?z.kg:10,an:last?z.an:80,dir:z.dir||sgn(v.x-z.x),x:v.x,y:cl(mid(v),z.y-z.h,z.y),proj:true,lv:z.lv,ult:z.ult,st:last?0:.1},z.o)}}
 G.zn=G.zn.filter(z=>!z.dead)}
/* ---------- the ground ---------- */
function plats(){return G.pf}
function landAt(x,y0,y1){let b=null;for(const p of G.pf)if(Math.abs(x-p.x)<=p.w&&y0<=p.y+1&&y1>=p.y&&(!b||p.y<b.y))b=p;return b}
function groundBelow(x,y){let b=null;for(const p of G.pf)if(Math.abs(x-p.x)<=p.w&&p.y>=y-2&&(!b||p.y<b.y))b=p;return b}
function mkStage(i){const L=LAND[i];return[{x:0,y:0,w:HW+2,main:true,vx:0},...L.pl.map((p,i)=>({x:p[0],y:p[1],bx:p[0],by:p[1],w:60,mx:p[2]||0,my:p[3]||0,sp:p[4]||0,vx:0,soft:true,i}))]}
/* ---------- one fighter, one step ---------- */
let GR=1350;
function startM(f,k){f.st='atk';f.t=0;f.m=moveOf(f,k);f.hs.clear();f.hitC=false;f.sw=false;f.tr.length=0;f.face2='a';if(f.on)f.vx=f.vx*.35+f.face*f.m.vf*(k==='da'?1:.35)*(f.d.sp)}
function attack(f){const p=f.pad;p.a=0;if(f.held>0){f.held--;if(Math.abs(p.x)>.3)f.face=sgn(p.x);f.st='sp';f.sp=THROW;f.spk='T';f.t=0;f.ei=0;f.hs.clear();f.hb=null;f.q={};f.face2='a';return}if(Math.abs(p.x)>.3&&(f.on||f.st==='free'))f.face=f.on?sgn(p.x):f.face;
 if(!f.on){if(!f.on&&Math.abs(p.x)>.5&&p.y>-.45&&p.y<.45)f.face=sgn(p.x);startM(f,p.y<-.45?'au':p.y>.5?'ad':'an');return}
 if(p.y<-.5)startM(f,'up');else if(p.y>.5)startM(f,'dn');else if(Math.abs(f.vx)>150*f.d.sp&&Math.abs(p.x)>.7&&!f.boss&&f.runT>.28)startM(f,'da');else{const n=f.chT>0?f.chain+1:1;f.chain=n>3?1:n;startM(f,'j'+f.chain)}}
function special(f,k){const p=f.pad;p.s=0;k=k||(p.y<-.45?'U':p.y>.5?'D':'N');if(k==='U'&&f.upU||k==='N'&&f.cN>0||k==='D'&&f.cD>0){if(f.ctl!=='ai')G.nope=.25;return false}
 const S=(SP[f.k]||SP._)[k];if(!S)return false;if(Math.abs(p.x)>.3)f.face=sgn(p.x);f.st='sp';f.t=0;f.sp=S;f.spk=k;f.ei=0;f.hs.clear();f.hb=null;f.tr.length=0;f.q={};f.face2='a';if(k==='U'){f.upU=true;f.on=null}else if(k==='N')f.cN=S.cd||1;else f.cD=S.cd||2;if(S.go)S.go(f);return true}
function ultimate(f){f.pad.u=0;if(f.fury<100||!ULT[f.k])return;f.fury=0;job('ult',1,f);f.st='sp';f.sp=ULT[f.k];f.spk='X';f.t=0;f.ei=0;f.hs.clear();f.hb=null;f.q={};f.inv=1.2;f.vx=f.vy=0;f.face2='a';const e=near(f);if(e)f.face=sgn(e.x-f.x);G.cine={f,t:0,d:.95};SND.fx('ult');buzz(80)}
function dodge(f){f.pad.d=0;if(f.dcd>0||!f.on&&f.adU)return;const x=f.pad.x;f.st='dodge';f.t=0;f.pf=false;f.hb=null;f.dl=f.on?(Math.abs(x)>.3?.36:.32):.34;f.inv=f.dl-.06;f.dcd=f.on?.5:.2;SND.fx('dash');if(f.on){f.vx=Math.abs(x)>.3?sgn(x)*430:0;f.dr=Math.abs(x)>.3?sgn(x):0;if(f.dr)f.face=f.dr;dust(f.x,f.y,4)}else{f.adU=true;const h=Math.hypot(x,f.pad.y)||1;f.vx=x/h*330*(Math.hypot(x,f.pad.y)>.3?1:0);f.vy=f.pad.y/h*300*(Math.hypot(x,f.pad.y)>.3?1:0);f.dr=0}}
const near=f=>{let b=null,d=1e9;for(const e of foes(f)){const q=Math.hypot(e.x-f.x,(e.y-f.y)*1.2);if(q<d){d=q;b=e}}return b};
function jump(f){const p=f.pad;if(f.on){p.j=0;f.on=null;f.vy=-505*f.d.jp;f.y-=2;f.jT=0;f.j=1;SND.fx('jump');dust(f.x,f.y,4);f.sq=.1;return true}if(f.j>0){p.j=0;f.j--;f.vy=-470*f.d.jp;f.vx=p.x*190*f.d.sp;f.flip=.38;f.jT=9;SND.fx('jump2');fx('ring',f.x,f.y,{r0:6,r1:30,c:'#ffffff',w:4,d:.28,fl:1});dust(f.x,f.y,3);return true}return false}
function air(f,dt,k=1){const p=f.pad,m=210*f.d.sp*(f.fast>0?1.3:1),tx=p.x*m;const ac=(tx*f.vx<0?2600:1300)*dt*k;if(Math.abs(p.x)>.15){f.vx+=cl(tx-f.vx,-ac,ac);if(f.st==='free'&&Math.abs(p.x)>.3)f.face=sgn(p.x)}else f.vx*=1-dt*3;f.vy=Math.min(f.vy+GR*dt,p.y>.7&&f.vy>0?700:520)}
function move(f,dt){const oy=f.y,ox=f.x;f.x+=f.vx*dt;f.y+=f.vy*dt;
 if(f.on){if(f.on.vx)f.x+=f.on.vx*dt;f.y=f.on.y;if(Math.abs(f.x-f.on.x)>f.on.w){if((f.st==='atk'||f.st==='charge'||f.st==='dodge'||f.st==='sp'||f.boss)&&f.on.main){f.x=f.on.x+sgn(f.x-f.on.x)*f.on.w;f.vx=0}else{f.on=null;f.vy=Math.max(0,f.vy);f.j=Math.min(f.j,1);f.co=.09}}return}
 if((f.doom||f.down)&&f.st==='hurt')return;
 if(f.vy>=0&&f.drop<=0||f.vy>=0&&f.y>-30){const p=landAt(f.x,oy,f.y);if(p&&(p.main||f.drop<=0&&!(f.pad.y>.6&&f.st==='free'&&f.ctl!=='ai'&&f.pad.yT>.12))){landed(f,p);return}}
 /* the side of the island is solid */
 if(f.y>6&&f.y<70&&Math.abs(f.x)<HW){if(Math.abs(ox)>=HW-1)f.x=sgn(ox)*HW;else if(f.vy<0&&oy>=60)f.vy=30;else f.x+=sgn(f.x)*Math.min(260*dt,HW-Math.abs(f.x))}}
function landed(f,p){const v=f.vy;if(p.main&&G.land.spr&&v>60&&!f.boss&&!f.doom&&!f.down){const s=G.land.spr.findIndex(x=>Math.abs(x-f.x)<21);if(s>=0){f.y=-16;f.on=null;f.vy=-(f.st==='hurt'?520:700)*Math.sqrt(GR/1350);f.j=Math.max(f.j,1);f.upU=f.adU=false;f.sq=.16;f.jT=9;if(f.st==='atk'){f.st='free';f.m=null}if(f.st==='free')f.flip=.38;G.sprT=G.sprT||[];G.sprT[s]=G.t;SND.fx('spring');fx('ring',f.x,-10,{r0:8,r1:44,c:'#ff9ad0',w:5,d:.3,fl:1});return}}
 f.y=p.y;f.on=p;if(G.phase==='intro'&&v>200){shake(4);dust(f.x,f.y,9,null,150)}f.vy=0;f.j=2;f.upU=false;f.adU=false;f.flip=0;
 if(f.st==='hurt'){if(f.stun>0&&v>330&&f.kv>420){f.on=null;f.y=p.y-1;f.vy=-v*.55;f.vx*=.8;f.kv*=.6;dust(f.x,f.y,6);SND.fx('thud');return}f.stun=Math.min(f.stun,.08);dust(f.x,f.y,5);return}
 if(f.st==='sp'&&f.sp.land)f.sp.land(f,p);else if(f.st==='atk'&&/^a/.test(f.m.k)){if(f.m.k==='ad'&&f.t>f.m.wu){dust(f.x,f.y,8,null,140);SND.fx('thud');shake(2)}f.st='free';f.m=null;f.lag=f.ctl==='ai'?.09:.05}
 if(v>200){f.land=.13;dust(f.x,f.y,3);SND.fx('land')}}
function stepF(f,dt){const p=f.pad;f.T0+=dt;
 for(const b of'asjdu')if(p[b]>0)p[b]-=dt;p.yT=p.y>.6?(p.yT||0)+dt:0;if(p.ah)p.aT+=dt;else p.aT=0;
 for(const k of['cN','cD','dcd','inv','fl','star','fast','lag','lastT','combT','land','flip','drop','chT','shk'])if(f[k]>0)f[k]-=dt;if(f.sq)f.sq*=1-dt*9;
 if(f.gi>0&&f.gi<900&&(f.gi-=dt)<=0){f.gi=1;endBig(f);SND.fx('swoop')}if(f.bub>0)f.bub-=dt;if(f.cap>0)f.cap-=dt;if(G.cr===4&&!f.boss&&!f.mob&&G.phase==='fight')f.fury=Math.min(100,f.fury+dt*13);
 if(f.dead){f.rT-=dt;if(f.rT<=0&&f.lives>0)respawn(f);return}
 if(f.fz>0){f.fz-=dt;return}
 f.t+=dt;if(f.ctl==='ai'&&G.phase==='fight')(f.brain||ai)(f,dt);else if(f.ctl==='ai'||f.ctl==='dum')p.x=p.y=0;
 if(G.phase!=='fight'){p.a=p.s=p.j=p.d=p.u=0;if(G.phase==='intro')p.x=p.y=0}
 if(f.on)f.runT=Math.abs(f.vx)>150*f.d.sp?(f.runT||0)+dt:0;
 switch(f.st){
 case'free':{f.face2='';
  if(p.u>0&&f.fury>=100){ultimate(f);break}
  if(!(f.lag>0)){if(p.d>0)dodge(f);if(f.st==='free'&&p.s>0)special(f);if(f.st==='free'&&p.a>0)attack(f)}if(f.st!=='free')break;
  if(f.on){f.cr=p.y>.55&&Math.abs(p.x)<.5;const m=(f.cr||f.lag>0?0:Math.abs(p.x)>.15?p.x:0)*225*f.d.sp*(f.fast>0?1.35:1),tn=m*f.vx<0,A=(G.land.slip?(tn?.55:.42):1)*(tn?6500:m?2700:2100);if(tn&&Math.abs(f.vx)>120){dust(f.x+sgn(f.vx)*8,f.y,3,null,90);f.sq=-.07}f.vx+=cl(m-f.vx,-A*dt,A*dt);if(Math.abs(p.x)>.2)f.face=sgn(p.x);f.run+=Math.abs(f.vx)*dt;if(p.j>0)jump(f);else if(p.y>.7&&f.on.soft&&(p.yT>.13||f.ctl==='ai')){f.on=null;f.drop=.22;f.y+=4;f.vy=80;f.j=1}}
  else{f.jT=(f.jT||0)+dt;if(f.jT<.14&&!p.jh&&f.vy<-250&&f.ctl!=='ai'&&f.jT>.05){f.vy*=.62;f.jT=9}if(f.co>0)f.co-=dt;if(p.j>0){if(f.co>0){f.on=G.pf[0];jump(f)}else jump(f)}air(f,dt);ledge(f)}
  move(f,dt);break}
 case'atk':{const m=f.m,t=f.t,e1=m.wu,e2=e1+m.ac,e3=e2+m.re;
  if(f.on)f.vx*=1-dt*(m.k==='da'&&t<e2?1.2:G.land.slip?5:9);else if(m.k==='ad'){if(t<e1){f.vy=Math.min(f.vy,-40);f.vx*=1-dt*6}else if(!f.q2){f.q2=true;f.vy=470;SND.fx('swing',2)}else{f.vy=Math.min(f.vy+GR*dt*.6,620);f.vx+=cl(p.x*150-f.vx,-500*dt,500*dt)}}else air(f,dt,.8);
  if(t>=e1&&!f.sw){f.sw=true;f.hs.clear();SND.fx(f.d.st==='heavy'||m.k==='sm'?'swingH':'swing',m.d>6?0:3);if(m.k==='sm'){f.vx=f.face*m.vf*(1+f.chg);dust(f.x-f.face*10,f.y,5)}if(m.k==='sm'&&f.d.st==='heavy')f.slam=true}
  if(t>=e1+(m.s||m.k==='ad'?0:m.ac*.36)&&t<e2+.017){if(boxHit(f,m.bx,{d:m.d,kb:m.kb,kg:m.kg,an:m.an,both:m.k==='an',chg:m.k==='sm'?f.chg:0},f)){f.hitC=true;if(m.k==='ad'){f.vy=-280;f.t=e2;f.j=Math.max(f.j,1)}}}
  if(t>=e2-.02&&f.slam){f.slam=false;if(f.on){const x=f.x+f.face*(m.bx[2]-8);dust(x,f.y,7,null,150);fx('crack',x,f.y,{d:1.1,r:26+f.chg*20});if(f.chg>.4)shake(4+f.chg*4)}}
  if(t>=e2){if(f.ctl==='ai'?false:0){}
   if(/^j/.test(m.k)){if(p.a>0&&f.on&&m.k!=='j3'&&Math.abs(p.y)<.5){p.a=0;f.chain++;if(Math.abs(p.x)>.3)f.face=sgn(p.x);startM(f,'j'+Math.min(3,f.chain));break}if(p.ah&&p.aT>.2&&f.on){f.st='charge';f.t=0;f.chg=0;SND.fx('charge');break}}
   if(f.hitC||f.ctl!=='ai'&&t>e2+m.re*.45){if(p.d>0){f.st='free';dodge(f);break}if(p.j>0&&(f.on||f.j>0)){f.st='free';f.m=null;jump(f);break}if(p.s>0&&f.hitC){f.st='free';if(special(f))break}if(p.u>0&&f.fury>=100){ultimate(f);break}if(p.a>0&&t>e2+m.re*.5&&!f.on){f.st='free';attack(f);break}}
   if(t>=e3){f.st='free';f.q2=false;if(/^j[12]/.test(m.k)){f.chT=.28}else f.chain=0;f.m=null}}
  if(f.st!=='atk')f.q2=false;move(f,dt);if(!f.on&&f.t>e1)ledge(f,m.k==='ad');break}
 case'charge':{f.vx*=1-dt*9;if(Math.abs(p.x)>.4)f.face=sgn(p.x);f.chg=Math.min(1,f.t/.85);if(p.d>0){f.st='free';dodge(f);break}if(Math.random()<dt*24)fx('spk',f.x+rnd(-26,26),f.y-rnd(0,64),{vx:0,vy:-rnd(40,120),d:.35,c:f.chg>=1?'#fff':f.d.c2,w:3});if(!p.ah||f.t>1.25||!f.on){if(!f.on){f.st='free';break}startM(f,'sm');if(Math.abs(p.x)>.3)f.face=sgn(p.x)}move(f,dt);break}
 case'sp':{const S=f.sp;while(S.ev&&f.ei<S.ev.length&&f.t>=S.ev[f.ei][0]){S.ev[f.ei][1](f);f.ei++;if(f.st!=='sp'||f.sp!==S)return}
  if(S.up)S.up(f,dt);if(f.st!=='sp'||f.sp!==S)break;if(!S.fly){if(f.on)f.vx*=1-dt*7;else{f.vy=Math.min(f.vy+GR*dt*(S.gr==null?.75:S.gr),520);f.vx+=cl(p.x*140-f.vx,-420*dt,420*dt)}}
  if(f.hb){f.hbT-=dt;if(f.hb.rep&&f.hbT<=0){f.hs.clear();f.hbT=f.hb.rep}if(boxHit(f,f.hb.bx,f.hb,f))f.hitC=true}
  move(f,dt);if(f.st==='sp'&&f.sp===S&&f.t>=S.dur){f.st='free';f.hb=null;f.twirl=0;f.hide=false;f.wz=1;f.lag=.03;if(S.end)S.end(f)}if(f.st==='sp'&&f.spk==='U'&&f.t>.25)ledge(f);break}
 case'hurt':{f.stun-=dt;f.vx*=1-dt*.85;f.vy+=GR*.68*dt;if(f.vy>560)f.vy=560;if(!f.on){f.vx+=p.x*150*dt;f.vy+=p.y*90*dt}else f.vx*=1-dt*7;f.rot+=(f.spin||0)*dt;if(f.tum&&f.stun>0&&Math.random()<dt*46*PM)fx('puff',f.x,mid(f),{d:.42,r:rnd(7,12),c:f.doom?'#ffd45a':'#ffffff',vx:0,vy:0});move(f,dt);if(f.stun<=0&&!f.doom&&!f.down){f.st='free';f.rot=0;f.tum=false}break}
 case'dodge':{if(f.on)f.vx*=1-dt*(f.t>f.dl*.7?12:2.2);else{f.vx*=1-dt*3;f.vy*=1-dt*4}if(Math.random()<dt*50*PM)ghost(f);move(f,dt);if(f.t>=f.dl){f.st='free';if(!f.on)f.vy=Math.max(f.vy,40)}break}
 case'trap':{f.trap-=dt;if(f.trapK==='ice'){f.vx=0;if(!f.on)f.vy+=GR*dt;move(f,dt);if(f.st!=='trap')break}else if(f.trapK==='bubble'){f.y-=24*dt;f.x+=Math.sin(f.t*5)*.3}else f.vy=0;if(f.pad.a>0||f.pad.j>0||f.pad.d>0||f.pad.s>0){f.pad.a=f.pad.j=f.pad.d=f.pad.s=0;f.trap-=.16;f.shk=.08}if(f.trap<=0){f.st='free';f.on=null;f.vy=-120;f.inv=Math.max(f.inv,.25);fx('ring',f.x,mid(f),{r0:24,r1:46,c:'#e8ffff',w:4,d:.24})}break}
 case'dizzy':{f.dizzy-=dt;f.vx*=1-dt*6;if(!f.on)f.vy+=GR*dt;move(f,dt);if(f.dizzy<=0){f.st='free';f.inv=.3}break}
 case'ledge':{const s=f.ls;f.x=s*(HW+8);f.y=50*f.z/.8;f.vx=f.vy=0;f.face=-s;const go=p.j>0?'j':p.a>0?'a':p.y<-.5||p.x*s<-.5&&f.t>.18||f.t>1.7?'c':p.y>.6&&f.t>.12||p.x*s>.6&&f.t>.12?'d':p.d>0?'c':'';if(f.t<.08||!go)break;p.j=p.a=p.d=0;f.st='free';f.lc=.5;if(go==='d'){f.vy=60;f.x+=s*4}else{f.x=s*(HW-14);f.y=0;f.on=G.pf[0];f.j=2;f.upU=false;f.adU=false;f.inv=.26;dust(f.x,0,4);if(go==='j'){f.on=null;f.x=s*(HW+4);f.y=20;f.vy=-560*f.d.jp;f.vx=-s*90;f.j=1;SND.fx('jump')}else if(go==='a')startM(f,'da');else f.lag=.1}break}
 case'resp':{f.x+=(f.rx-f.x)*dt*4;f.y=-168+Math.max(0,.5-f.t)*-340;f.vx=f.vy=0;if(f.t>2.4||f.t>.55&&(Math.abs(p.x)>.4||p.y>.5||p.j>0||p.a>0)){f.st='free';f.inv=1.5;f.vy=0;f.on=null;f.j=2}break}}
 if(f.lc>0)f.lc-=dt;
 /* fell too far out */
 if(f.st!=='resp'&&!f.dead&&(f.x<-BLX||f.x>BLX||f.y>BLB+60||f.y<BLT&&f.st==='hurt'))knock(f)}
function ledge(f,no){if(no||f.on||f.vy<-60||f.lc>0||f.boss||f.st==='hurt')return;const s=sgn(f.x),k=Math.abs(f.x)-HW,h=f.y*.8/f.z;if(k<-2||k>22||h<16||h>74||f.pad.x*s>.45||f.pad.y>.6)return;for(const e of G.F)if(e!==f&&e.st==='ledge'&&e.ls===s){e.st='free';e.lc=.5;e.vy=-120;e.vx=s*120}calm(f);f.st='ledge';f.t=0;f.ls=s;f.inv=Math.max(f.inv,.45);f.j=2;f.upU=false;f.adU=false;f.rot=0;SND.fx('land')}
const ghost=(f)=>fx('gho',f.x,f.y,{L:f.L,p:f.pose.slice(),z:f.z,face:f.face,d:.24,c:f.d.c});
function knock(f){f.falls++;const k=f.last&&f.lastT>0?f.last:null;if(k&&k!==f){k.kos++;k.fury=Math.min(100,k.fury+12)}calm(f);f.dead=true;f.st='free';f.trap=0;f.empty=false;endBig(f);f.held=0;f.bub=0;f.lives--;if(k&&k!==f&&!f.mob){k.kc=k.kcT>G.t?(k.kc||0)+1:1;k.kcT=G.t+3.5;if(k.kc>1)callout(k.kc===2?'Double KO!':k.kc===3?'Triple KO!':'Unstoppable!','#ffd45a');else if(k.ctl!=='ai'&&k.pct>=130)callout('Close one!','#9ff6ff')}if(f.lives===1&&f.ctl==='p1'&&G.kind!=='prac')callout('Last life!','#ff8a7a');f.rT=1.25;f.pct=f.max?f.pct:0;
 const x=cl(f.x,-BLX,BLX),y=cl(f.y,BLT,BLB),a=Math.atan2(-60-y,0-x);fx('ko',x,y,{a,c:f.d.c,c2:f.d.c2,d:.95});SND.fx('ko');shake(13);buzz(60);G.koT=.5;
 if(f.mob){f.gone=true;G.mobK++;txt(cl(f.x,-300,300),cl(mid(f),-260,60),'KO','#ffd45a',24)}else{G.onKO(f,k)}
 if(f.ctl==='p1'||f.ctl==='p2'){f.fury=Math.max(f.fury*.6,0)}}
function respawn(f){f.dead=false;f.st='resp';f.t=0;f.pct=0;f.inv=3;f.stun=0;f.rot=0;f.tum=false;f.trap=0;f.on=null;f.vx=f.vy=0;f.rx=f.team?70+rnd(30):-70-rnd(30);if(G.F.filter(e=>!e.dead).length<2)f.rx=0;f.x=f.rx;f.y=-330;f.face=sgn(-f.rx);f.star=0;f.fast=0;if(G.cr===2){f.gi=0;setBig(f,999)}}
/* ---------- the computer's brain ---------- */
const RNG={fist:46,blade:54,heavy:58,pole:66,bow:46};
function ai(f,dt){const p=f.pad,L=f.lv,a=f.br||(f.br={t:rnd(.3),jt:0,hold:0,cb:0,fail:0});a.t-=dt;a.jt-=dt;if(a.hold>0){a.hold-=dt;p.ah=true;p.aT=Math.max(p.aT,.3)}else p.ah=false;p.sh=false;
 if(f.st==='ledge'){p.x=p.y=0;if(f.t>.25+rnd(.5)+(9-L)*.06){if(Math.random()<.5)press(f,'j');else p.y=-1}return}
 if(f.st==='trap'){if(Math.random()<dt*(1+L*.9))press(f,'a');return}
 if(f.st==='hurt'){p.x=L>3?-sgn(f.x):0;p.y=0;a.fail=Math.random()<(L<2?.38:L<4?.16:L<6?.05:.01);return}
 if(f.st==='resp'){p.x=f.t>.9?-sgn(f.x||1):0;return}
 const off=!f.on&&(Math.abs(f.x)>HW-2&&f.y>-150||f.y>6);
 if(off&&!f.boss){const s=-sgn(f.x);p.x=s;p.y=0;if(a.fail){p.x=0;return}if(f.st!=='free')return;const far=Math.abs(f.x)-HW;if(f.vy>30&&a.jt<=0){const need=f.y>-46||far>120&&f.y>-110;if(need&&f.j>0){press(f,'j');a.jt=.3}else if(!f.upU&&f.j<=0&&(f.y>10||far>60&&f.y>-40)){p.y=-1;p.x=s*.8;press(f,'s');a.jt=.4}else if(f.upU&&!f.adU&&f.y>60&&far<120){p.y=-1;press(f,'d')}}return}
 if(f.st!=='free'&&!(f.st==='atk'&&/^j/.test(f.m.k)))return;
 const e=a.tg&&!a.tg.dead&&a.tg.st!=='resp'&&Math.random()>.02?a.tg:(a.tg=L>2||Math.random()<.6?near(f):pickOf(foes(f)));if(!e){p.x=Math.abs(f.x)>60?-sgn(f.x)*.6:0;p.y=0;return}
 const dx=e.x-f.x,ax=Math.abs(dx),dy=e.y-f.y,z=f.z/.8,R=RNG[f.d.st]*z+(e.R?e.R-14:0),s=sgn(dx);
 /* see it coming */
 if(f.on&&!f.boss&&f.dcd<=0){for(const q of foes(f)){const mv=q.st==='atk'?q.m:null;if(mv&&q.t<mv.wu+.05&&q.seen!==f.id&&Math.abs(q.x-f.x)<80&&Math.abs(q.y-f.y)<60&&sgn(f.x-q.x)===q.face){q.seen=f.id;if(Math.random()<L*.05){p.x=Math.random()<.5?0:sgn(f.x-q.x);if(Math.abs(f.x)>HW-60)p.x=-sgn(f.x);press(f,'d');return}}else if(!mv)q.seen=0}
  for(const j of G.pj)if(j.team!==f.team&&Math.abs(j.x-f.x)<95&&Math.abs(j.y-mid(f))<44&&(f.x-j.x)*j.vx>0&&!j['s'+f.id]){j['s'+f.id]=1;if(Math.random()<L*.085){press(f,Math.random()<.5?'j':'d');return}}
  for(const q of G.zn)if(q.team!==f.team&&!q.vis&&q.t<q.dl&&Math.abs(q.x-f.x)<q.w/2+14&&Math.random()<dt*L*1.2){p.x=sgn(f.x-q.x||1);if(Math.abs(f.x+p.x*60)>HW)p.x*=-1;a.t=.3;return}}
 if(a.cb>0&&f.st==='atk'&&f.hitC&&f.t>f.m.wu+f.m.ac){a.cb--;press(f,'a');return}
 if(a.t>0)return;a.t=cl(.44-L*.038,.1,.44)+rnd(.12);
 if(Math.random()<.42-L*.055){p.x=Math.random()<.5?0:-s*.5;p.y=0;a.t+=rnd(.1,.4);return}
 p.y=0;p.x=0;
 if(f.fury>=100&&ULT[f.k]&&ax<230&&Math.abs(dy)<70&&f.on&&Math.random()<.2+L*.05){press(f,'u');return}
 const it=G.it.find(i=>i.on&&Math.abs(i.x-f.x)<130&&Math.abs(i.y-f.y)<30);if(it&&L>1&&Math.random()<.5&&ax>70){p.x=sgn(it.x-f.x);return}
 if(f.on){
  if(e.inv>.4&&e.st!=='dodge'&&L>3&&!f.boss){p.x=ax<120?-s:0;if(Math.abs(f.x+p.x*70)>HW)p.x=0;return}
  if(dy<-38&&ax<52*z){if(dy>-100*z&&Math.random()<.55){p.y=-1;press(f,'a')}else{press(f,'j');p.x=s*.5;a.t=.2}return}
  if(dy<-50&&ax<170&&!e.kv_){press(f,'j');p.x=s;a.t=.24;return}
  if(dy>40&&f.on.soft){if(Math.random()<.6){p.y=1;a.t=.12}else p.x=s;return}
  if(ax<R&&Math.abs(dy)<42){f.face=s;const r=Math.random();if((e.max?e.boss:e.pct>62+rnd(50)-L*3)&&r<.22+L*.05){a.hold=.26+rnd(.1,.5)*(L>5?.6:1);press(f,'a');p.ah=true}else if(r<.5&&r>.38&&f.cD<=0&&L>1)
   {p.y=1;press(f,'s')}else if(r>.88){p.y=1;press(f,'a')}else{a.cb=L>1?2:1;press(f,'a')}return}
  if(ax>84&&ax<300&&Math.abs(dy)<46&&f.cN<=0&&Math.random()<.14+L*.05){f.face=s;p.x=s*.31;press(f,'s');return}
  p.x=s;if(Math.abs(e.x)>HW&&Math.abs(f.x)>HW-50&&sgn(f.x)===s){p.x=0;if(L>4&&f.cN<=0&&Math.random()<.4){p.x=s*.31;press(f,'s')}return}
  if(ax>60&&ax<150&&Math.random()<.16+L*.012){press(f,'j');a.t=.16}
 }else{p.x=ax>16?s:0;if(Math.abs(f.x+f.vx*.3)>HW-6&&L<8)p.x=-sgn(f.x);
  if(dy<-14&&dy>-96&&ax<40)p.y=-1,press(f,'a');else if(dy>26&&dy<150&&ax<22&&Math.abs(f.x)<HW-12){p.y=1;press(f,'a')}else if(ax<54*z&&Math.abs(dy)<46)press(f,'a');else if(dy<-70&&f.vy>40&&f.j>0&&Math.random()<.5)press(f,'j');a.t=Math.min(a.t,.14)}}
/* ---------- buddies ---------- */
function stepPal(f,dt){const p=f.pal,P=PALS[p.k],fly=p.fly;if(p.x==null){p.x=f.x-30;p.y=f.y-60}p.t-=dt;if(p.an>0)p.an-=dt;
 let tx=f.x-f.face*(fly?32:36),ty=f.y-(fly?66*f.z/.8+Math.sin(T*2.6)*5:0);if(f.dead||f.st==='resp'){tx=cl(p.x,-150,150);ty=fly?-90:0}else if(!fly&&f.on&&f.on.main)tx=cl(tx,-HW+8,HW-8);
 if(p.go>0){p.go-=dt;const v=p.tg;if(v&&!v.dead){p.x+=(v.x-p.x)*Math.min(1,dt*13);p.y+=((fly?mid(v):v.y-8)-p.y)*Math.min(1,dt*13);p.face=sgn(v.x-p.x);if(Math.abs(v.x-p.x)<22&&!p.hit){p.hit=1;p.go=.12;if(v.inv<=0){hurt(v,{d:P.v*p.w,kb:70,kg:25,an:55,dir:p.face,x:v.x,y:mid(v),proj:true},f);if(P.h)heal(f,P.h*p.w)}}}return}
 const ox=p.x,m=Math.min(1,dt*(fly?5:7));p.x+=(tx-p.x)*m;p.y+=(ty-p.y)*m;p.mv=Math.abs(p.x-ox)/dt>25;p.face=p.mv?sgn(p.x-ox):f.face;
 if(G.phase!=='fight'||f.dead||f.st==='resp'||p.t>0)return;const e=near(f),d=e?Math.hypot(e.x-p.x,mid(e)-p.y):1e9,Y=fly?p.y:p.y-20;let ok=true;p.face=e?sgn(e.x-p.x||1):p.face;
 const sh=(k,o)=>{const a=Math.atan2(mid(e)-Y,e.x-p.x),v=o.v||380;SND.fx('nova');shoot(f,{k,x:p.x+Math.cos(a)*14,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:11,d:P.v*p.w,kb:90,kg:60,an:42,life:1.4,...o});p.an=.25};
 if(P.a==='heal'){if(f.max||f.pct<3)ok=false;else heal(f,P.v*p.w)}else if(P.a==='fury'){if(f.fury>=100)ok=false;else{f.fury=Math.min(100,f.fury+P.v*p.w);sparks(p.x,Y,6,'#ffe27a',120);txt(p.x,Y-22,'+STAR','#ffe27a',13,.7)}}else if(P.a==='guard'){if(f.bub>0)ok=false;else{f.bub=7;SND.fx('item')}}
 else if(!e||d>(P.a==='bite'?190:330)||e.y>90)ok=false;else if(P.a==='bite'){p.go=.5;p.tg=e;p.hit=0;SND.fx('swoop')}else if(P.a==='roar'){if(d>120)ok=false;else{SND.fx('roar');zone(f,{k:'roar',x:p.x+p.face*60,y:p.y+4,w:120,h:80,life:.24,d:P.v*p.w,kb:240,kg:150,an:36,dir:p.face,face:p.face,ox0:p.x})}}
 else if(P.a==='bolt')zone(f,{k:'bolt',x:e.x,y:groundBelow(e.x,e.y)?groundBelow(e.x,e.y).y:0,w:42,h:460,dl:.5,life:.2,d:P.v*p.w,kb:200,kg:150,an:66,go:()=>{SND.fx('zap');shake(3)}});
 else if(P.a==='all'){heal(f,3*p.w);sh('fire',{c:'#ffc23a',prc:true,r:14})}else sh(P.k,P.k==='iball'?{trap:.55,c:'#8fd8ff'}:P.k==='skull'?{home:2.4,vm:230,v:150,acc:120,life:2.2,c:'#b56aff'}:P.k==='lstar'?{home:3,vm:400,sp:9,c:'#ffd84a'}:P.k==='meteor'?{ex:{r:42,d:P.v*p.w,kb:140,kg:100,an:58},sp:7,c:'#ff7a1c'}:{c:'#ff7a1c'});
 p.t=ok?P.cd*(1-.07*(p.lv-1)):.3}
function heal(f,n){f.pct=Math.max(0,f.pct-n);sparks(f.x,mid(f),5,'#8dff9a',120);txt(f.x,f.y-80*f.z,'-'+Math.round(n)+'%','#8dff9a',14,.7)}
const mkPal=(k,lv)=>{const P=PALS[k];return{k,lv,t:2.5,go:0,an:0,w:1+.12*(lv-1),fly:!!(GFX.BZ[k]||P.tk||k==='owl')}};
/* ---------- the whole fight, one step ---------- */
function item(k){const p=pickOf(G.pf);G.it.push({k,x:p.x+rnd(-1,1)*(p.w-26),y:-330,vy:0,t:0,on:false})}
const ITEMS={heart:'#ff5a7a',star:'#ffcf3a',bolt:'#7ae0ff',speed:'#7dff9a',bomb:'#ff8a3a',paw:'#ff9ae8',shield:'#9fe8ff',ice:'#8fd8ff'},ILIST=['heart','heart','star','bolt','bolt','speed','bomb','bomb','paw','shield','ice'];
/* grow for a while */
function setBig(f,t){if(!f.gi){f.z0=f.z;f.w0=f.wt;f.p0=f.pw;f.z*=1.5;f.wt*=1.5;f.pw*=1.22}f.gi=t;SND.fx('grow')}
function endBig(f){if(!f.gi)return;f.z=f.z0;f.wt=f.w0;f.pw=f.p0;f.gi=0}
const freezeF=(v,t)=>{if(v.custom||v.boss||v.inv>0||v.dead||v.st==='resp')return;calm(v);v.st='trap';v.trap=t;v.trapK='ice';v.t=0;v.vx=0;v.fl=.15};
function callout(s,c){G.co={s,c,t:1.5}}
function stepIt(dt){for(const i of G.it){i.t+=dt;if(!i.on){i.vy=Math.min(i.vy+260*dt,95);const oy=i.y;i.y+=i.vy*dt;i.x+=Math.sin(i.t*2.6)*14*dt;const p=landAt(i.x,oy,i.y);if(p){i.on=p;i.y=p.y}else if(i.y>BLB)i.dead=true}else{if(i.on.vx)i.x+=i.on.vx*dt;if(i.t>14)i.dead=true}
 for(const f of G.F)if(!f.dead&&!f.boss&&!f.mob&&f.st!=='resp'&&!i.dead&&Math.abs(f.x-i.x)<24&&f.y>i.y-34&&f.y-62<i.y){i.dead=true;job('item',1,f);SND.fx('item');fx('ring',i.x,i.y-12,{r0:6,r1:42,c:ITEMS[i.k],w:5,d:.35});sparks(i.x,i.y-12,9,ITEMS[i.k],180);if(i.k==='heart'){if(f.max)f.hp=Math.min(f.max,f.hp+20);else f.pct=Math.max(0,f.pct-32);txt(f.x,f.y-76,'-32%','#8dff9a',18)}else if(i.k==='star'){f.star=8;txt(f.x,f.y-76,'POWER UP','#ffcf3a',18)}else if(i.k==='bolt'){f.fury=Math.min(100,f.fury+40);txt(f.x,f.y-76,'ENERGY','#7ae0ff',18)}else if(i.k==='bomb'){f.held=2;txt(f.x,f.y-76,'2 BOMBS','#ff8a3a',18)}else if(i.k==='paw'){setBig(f,9);txt(f.x,f.y-100,'GIANT','#ff9ae8',22);shake(5)}else if(i.k==='shield'){f.bub=12;txt(f.x,f.y-76,'SHIELD','#9fe8ff',18)}else if(i.k==='ice'){SND.fx('crack');for(const v of foes(f))freezeF(v,1.9);fx('ring',f.x,mid(f),{r0:20,r1:420,c:'#dff6ff',w:14,d:.5});txt(f.x,f.y-76,'FREEZE','#8fd8ff',20)}else{f.fast=8;txt(f.x,f.y-76,'SPEED UP','#7dff9a',18)}}}
 G.it=G.it.filter(i=>!i.dead)}
function step(dt){T+=dt;if(!G)return;if(G.cr===3)dt*=1.35;if(G.co&&(G.co.t-=dt)<=0)G.co=null;
 if(G.cine){const c=G.cine;c.t+=dt;if(c.t>=c.d)G.cine=null;camera(dt);stepFx(dt*.4);return}
 if(slowT>0){slowT-=dt;dt*=.3}if(G.endS>0){G.endS-=dt;dt*=.28}
 G.t+=dt;if(G.imp>0)G.imp-=dt;if(G.koT>0)G.koT-=dt;if(G.nope>0)G.nope-=dt;if(G.combo&&(G.combo.t-=dt)<=0)G.combo=null;
 if(G.phase==='intro'){G.ph-=dt;if(G.ph<=0){G.phase='fight';SND.fx('go');if(G.onGo)G.onGo()}}
 else if(G.phase==='fight'){G.ft+=dt;if(G.ft>150)G.sd=1+(G.ft-150)*.022}
 for(const p of G.pf)if(p.sp){const q=G.t*p.sp,nx=p.bx+Math.sin(q)*p.mx;p.vx=(nx-p.x)/Math.max(dt,.001);p.x=nx;p.y=p.by+Math.sin(q)*(p.my||0)}
 for(const f of G.F){if(f.custom)f.step(f,dt);else{stepF(f,dt);pose(f,dt)}}
 for(const f of G.F)if(f.pal)stepPal(f,dt);
 stepPj(dt);stepZn(dt);stepIt(dt);stepFx(dt);
 if(G.F.some(f=>f.gone))G.F=G.F.filter(f=>!f.gone);
 /* fighters gently push each other apart */
 for(let i=0;i<G.F.length;i++)for(let j=i+1;j<G.F.length;j++){const a=G.F[i],b=G.F[j];if(!a.on||!b.on||a.dead||b.dead||a.custom||b.custom||a.st==='sp'||b.st==='sp'||Math.abs(a.y-b.y)>20)continue;const d=b.x-a.x,m=19*(a.z+b.z)/1.6;if(Math.abs(d)<m){const q=(m-Math.abs(d))*dt*7*sgn(d||1);if(!a.boss)a.x-=q;if(!b.boss)b.x+=q}}
 if(G.phase==='fight'){hazards(dt);if(G.items&&(G.iT-=dt)<=0){G.iT=rnd(9,15);item(pickOf(ILIST));if(G.cr===5)G.iT=rnd(1.2,2.4)}G.rule(dt)}
 camera(dt)}
function stepFx(dt){for(const e of fxL){e.t+=dt;if(e.g)e.vy+=e.g*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;if(e.k==='puff'){e.vx*=1-dt*3;e.vy*=1-dt*3}}let n=0;for(let i=0;i<fxL.length;i++)if(fxL[i].t<fxL[i].d)fxL[n++]=fxL[i];fxL.length=n}
function hazards(dt){const wd=G.wind;if(wd){wd.t-=dt;if(wd.t<=0)G.wind=null;else if(wd.t<2.9)for(const f of G.F)if(!f.custom&&!f.dead&&!f.boss&&f.st!=='resp'&&f.st!=='ledge'&&f.st!=='trap'){if(f.on){const nx=f.x+wd.d*34*dt;if(Math.abs(nx)<HW-8)f.x=nx}else if(Math.abs(f.x)<HW+20||f.x*wd.d<0)f.vx+=wd.d*300*dt}}const h=G.land.haz;if(!h||G.noHaz)return;G.hT-=dt;if(G.hT>0)return;G.hT=rnd(8,13)*(G.boss?1.5:1);const n=G.n>=36?3:2;if(h==='wind'&&Math.random()<.6){G.wind={d:pickOf([-1,1]),t:3.4};SND.fx('swoop');callout(G.wind.d>0?'Wind  >>>':'<<<  Wind','#cfe4ff');return}for(let i=0;i<n;i++){const x=rnd(-190,190);if(h==='lava')zone(null,{k:'lava',x,y:0,w:46,h:190,dl:1.25,life:.8,d:11,kb:300,kg:230,an:82,go:()=>{SND.fx('boom');shake(4)}});else zone(null,{k:'bolt',x,y:0,w:42,h:460,dl:1.25,life:.26,d:12,kb:280,kg:260,an:64,go:()=>{SND.fx('zap');shake(5);fx('flash',x,-10,{r:80,c:'#e8d8ff',d:.2})}})}}
/* ---------- the camera keeps everyone in the picture ---------- */
function camera(dt){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,n=0;const c=G.cine;for(const f of G.F){if(f.dead&&f.lives<=0||f.gone)continue;if(c&&c.f!==f||f.custom&&f.y<-230)continue;if(G.phase==='end'&&!(G.endS>0)&&!f.won&&G.F.some(e=>e.won&&!e.dead))continue;let x=cl(f.dead?0:f.x,-BLX+60,BLX-60),y=cl(f.dead?-60:f.y,BLT+130,BLB-60);const w=f.camW||(f.boss?70:34);if(f.ctl!=='ai'&&!c){x+=f.vx*.12}x0=Math.min(x0,x-w);x1=Math.max(x1,x+w);y0=Math.min(y0,y-(f.HH||78));y1=Math.max(y1,y+14);n++}
 if(!n){x0=-120;x1=120;y0=-160;y1=20}if(!c){y1=Math.max(y1,portrait?30:16);y0=Math.min(y0,-120)}
 const vw=W-V.l-V.r,vh=H-V.t-V.b,pad=c?70:portrait?22:52,z=cl(Math.min(vw/(x1-x0+pad*2),vh/(y1-y0+46)),V.min,c?V.max*1.25:G.phase==='end'?V.max*1.12:V.max),k=1-Math.exp(-dt*(c?9:z<cam.z?5.5:2.2)),tx=(x0+x1)/2,ty=(y0+y1)/2-4;cam.z+=(z-cam.z)*k;const m=1-Math.exp(-dt*(c?9:5));cam.x+=(tx-cam.x)*m;cam.y+=(ty-cam.y)*m;const hw=vw/2/cam.z,L=BLX+30;if(hw<L)cam.x=cl(cam.x,-L+hw,L-hw);cam.sh=Math.max(0,cam.sh-dt*32)}
/* ---------- which pose is he in ---------- */
const TP=new Array(17);
function pose(f,dt){const g=AN.G[f.d.st],st=f.st;let tp=TP,k=20;const set=a=>{for(let i=0;i<17;i++)tp[i]=a[i]};f.vface=f.face;let rot=0;
 if(f.twirl)f.vface=Math.sin(f.t*f.twirl)>0?1:-1;
 if(f.dead)return;
 if(st==='free'||st==='resp'){if(G.phase==='end'&&f.won&&f.on){set(AN.win(g,f.d.st,T+f.T0));k=12}
  else if(st==='resp'||f.on){const v=Math.abs(f.vx);if(f.on&&f.cr){set(AN.crouch(g))}else if(f.on&&v>28){set(AN.run(g,f.run*.075/(f.z/.8),Math.min(1,v/170),f.d.st));k=26}else{set(g);const b=Math.sin(f.T0*3.1);tp[1]+=b*.7;tp[12]+=b*.9;tp[14]-=b*.7;tp[15]+=b*.035;tp[3]+=b*.012;if(f.land>0&&f.land<.14){set(AN.land(g));k=34}}}
  else if(f.flip>0){set(AN.tuck(g));rot=(1-f.flip/.38)*6.283}else set(f.vy<20?AN.up(g):AN.fall(g))}
 else if(st==='atk'){const m=f.m,t=f.t;k=60;if(t<m.wu){lerpP(tp,g,m.a,1);k=1/Math.max(.02,m.wu)*3.2}else if(t<m.wu+m.ac){const q=Math.min(1,(t-m.wu)/m.ac),u=1-Math.pow(1-q,m.s?1.6:3);lerpP(tp,m.a,m.b,u);if(m.s)rot=m.s*6.283*u;k=200;trail(f,m,q,dt)}else{const q=(t-m.wu-m.ac)/m.re;if(q<.4)set(m.b);else{set(g);if(!f.on)set(AN.fall(g))}k=q<.4?60:15}}
 else if(st==='charge'){set(AN[f.d.st].sm.a);k=22;const q=f.chg;tp[0]+=Math.sin(T*70)*q*1.1;tp[1]+=q*1.5}
 else if(st==='sp'){const S=f.sp,P=S.ps?S.ps(f,g):null;set(P||g);k=S.pk||26;if(f.q&&f.q.rot)rot=f.q.rot;if(f.hb&&f.hb.tr)trail(f,f.hb.tr,1,dt)}
 else if(st==='hurt'){set(f.tum?AN.fly(g):AN.hurt(g));k=40;if(f.tum)rot=f.rot;else f.rot=0;f.face2='x'}
 else if(st==='dodge'){if(f.dr){set(AN.tuck(g));rot=Math.min(1,f.t/f.dl*1.15)*6.283}else if(f.on){set(AN.crouch(g));tp[3]=-.3}else set(AN.tuck(g));k=36;f.face2=''}
 else if(st==='trap'){set(AN.hurt(g));f.face2='x'}else if(st==='dizzy'){set(AN.crouch(g));tp[4]=.35+Math.sin(T*4)*.25;tp[3]=.45+Math.sin(T*4)*.1;f.face2='x'}else if(st==='ledge')set(AN.hang(g));
 const q=1-Math.exp(-dt*k),p=f.pose;for(let i=0;i<17;i++)if(i!==2){let d=tp[i]-p[i];if((i===11||i===13||i===15)&&Math.abs(d)>Math.PI&&st!=='atk')d=Math.atan2(Math.sin(d),Math.cos(d));p[i]+=d*q}p[2]=rot;p[16]=(f.sq||0)+(f.land>0?-.07:0);if(st!=='atk'){for(const i of[11,13,15])if(Math.abs(p[i])>3.4)p[i]=Math.atan2(Math.sin(p[i]),Math.cos(p[i]))}
 for(const s of f.tr)s.t+=dt;while(f.tr.length&&f.tr[0].t>.13)f.tr.shift()}
/* the coloured streak behind a weapon: worked out in small steps so that it is always smooth */
const O2=[0,0],PP=new Array(17);
function trail(f,m,q,dt){const n=5,q0=f.tq!=null&&f.tm===m&&f.tq<q?f.tq:0,F={x:f.x,y:f.y,z:f.z,face:f.vface,wz:f.wz||1};f.tm=m;f.tq=q;for(let i=1;i<=n;i++){let p=f.pose;if(m.a){const w=q0+(q-q0)*i/n,u=1-Math.pow(1-w,m.s?1.6:3);lerpP(PP,m.a,m.b,u);PP[2]=m.s?m.s*6.283*u:0;p=PP}else if(i<n)continue;let a,b;if(m.foot){const c=Math.cos(p[2]),s=Math.sin(p[2]),h=Math.hypot(p[5],p[6]+23),e=Math.min(1,33/h),X=p[5]*e+3,Y=-23+(p[6]+23)*e+32;b=[F.x+(X*c-Y*s)*F.z*F.face,F.y+(X*s+Y*c-32)*F.z];a=b}else{RIG.tip(p,f.W,F,O2,m.far);a=O2[0];b=O2[1]}f.tr.push({a,b,t:0,l:!!(m.line)})}if(q>=1)f.tq=null}
