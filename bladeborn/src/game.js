/* ===== save ===== */
const KEY='pedro-bladeborn-1',S={v:1,coins:0,far:0,stage:0,grid:null,up:{},army:{slots:2,lv:{sq:1},team:{sq:1}},skin:'ranger',bought:[0,0],gift:'',snd:true,mus:true,shake:true,tut:0,runs:0,kills:0,merges:0};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
if(!Array.isArray(S.grid)||S.grid.length!==20){S.grid=Array(20).fill(null);S.grid[0]={t:0,r:0};S.grid[1]={t:0,r:0};S.grid[5]={t:1,r:0};S.grid[6]={t:1,r:0}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let toastT=0;function toast(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2600)}
let errN=0;addEventListener('error',()=>{if(errN++<2)toast('Something went wrong. Your progress is saved.')});
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const buzz=n=>{try{if(S.shake&&navigator.vibrate)navigator.vibrate(n)}catch(e){}};
const best=t=>{let b=0;for(const i of S.grid)if(i&&i.t===t&&i.r>b)b=i.r;return b},useIdx=t=>{const b=best(t);return S.grid.findIndex(i=>i&&i.t===t&&i.r===b)};
const up=k=>S.up[k]||0,idmg=(t,r)=>(t?6:9)*Math.pow(1.7,r)*(1+.07*up(t?'bow':'sword'));
const ST={get sw(){return idmg(0,best(0))},get bw(){return idmg(1,best(1))},get hp(){return 120+14*up('armor')},get sp(){return 168*(1+.02*up('boots'))},get crit(){return .06+.02*up('luck')},get coin(){return 1+.06*up('luck')},get skill(){return 1+.1*up('skill')},get cdr(){return Math.pow(.97,up('skill'))}};
const ulv=k=>S.army.lv[k]||0,umul=k=>1+.22*(ulv(k)-1),teamN=()=>Object.values(S.army.team).reduce((a,b)=>a+b,0);
const power=()=>Math.round(ST.sw*4+ST.bw*3+ST.hp*.3+Object.keys(S.army.team).reduce((a,k)=>a+S.army.team[k]*(UNITS[k].dm*2+UNITS[k].hp*.1)*umul(k),0));
/* ===== view ===== */
const cv=$('cv'),X=cv.getContext('2d',{alpha:false});let W=0,H=0,DPR=1,Q=1,U=1,vw=700,vh=350,ZD=260,FY=0,portrait=false;const ZS=.72;
function size(){W=innerWidth;H=innerHeight;portrait=H>W*1.05;const cap=Math.min(devicePixelRatio||1,2)*Q;DPR=Math.min(cap,Math.sqrt(2.6e6/(W*H)));cv.width=W*DPR|0;cv.height=H*DPR|0}
addEventListener('resize',size);size();
function view(k){U=(portrait?W/356:Math.min(H/296,W/520))*(k||1);vw=W/U;vh=H/U;const cm=portrait?vh*.17:8;ZD=cl((vh*.58-cm)/ZS,150,400);FY=vh/2-cm-ZD*ZS}
const Y=(z,h)=>FY+z*ZS-(h||0),cam={x:0,sh:0};
const pic=(n,px,c)=>{const f=GFX.F['ic_'+n];if(!f)return'';const k=px/f[3],z=SKY_SIZE.icons;return`<i class="pic ${c||''}" style="width:${px}px;height:${px}px;background-size:${z[0]*k}px ${z[1]*k}px;background-position:${-f[1]*k}px ${-f[2]*k}px"></i>`};
const ICON=[[],[]];
function icons(){for(let r=0;r<7;r++){for(const t of[0,1]){const o=GFX.cvsOf(128,128),g=o.getContext('2d'),f=GFX.F[t?'bow'+BOWI[r]:'sw'+r],im=GFX.S[f[0]].im;g.imageSmoothingQuality='high';g.translate(64,64);if(t){g.rotate(.5);const k=112/f[4];g.drawImage(im,f[1],f[2],f[3],f[4],-f[3]*k/2,-f[4]*k/2,f[3]*k,f[4]*k)}else{g.rotate(-.785);const k=150/f[3];g.drawImage(im,f[1],f[2],f[3],f[4],-f[3]*k/2,-f[4]*k/2,f[3]*k,f[4]*k)}ICON[t][r]=o.toDataURL()}}}
/* ===== state ===== */
let state='load',T=0,G=null,P=null,TS=1,slow=0,hitstop=0,PM=1;
const wOf=n=>Math.floor(n/5)%6,sName=n=>WORLDS[wOf(n)].n+' '+(n%5+1)+(n>=30?' ★'.repeat(Math.floor(n/30)):'');
function mk(team,type,o){const e=Object.assign({team,type,x:0,z:0,h:0,vh:0,kx:0,kz:0,face:team?-1:1,hp:10,d:1,sp:60,r:13,s:.6,T:rnd(0,9),cd:rnd(.4,1.3),cdT:1.5,wind:.42,reach:30,st:'',t:0,fl:0,stun:0,ht:58,zo:rnd(-9,9),a:{x:0,y:0,face:1,ang:0,big:.6,draw:0,nock:1,rec:0,flinch:0,jy:0,off:rnd(0,9),rot:0,spin:0,walkT:0,swing:0,dead:false,deadT:0}},o);e.max=e.hp;e.a.big=e.s;if(e.look){e.ht=84*e.s;e.o=Object.assign({look:e.look,sword:e.ai!=='bow',shield:!!e.shield,sw:e.bigs?'sword2':null,bow:1,fl:team?'#ff9a8a':'#8fd0ff',wind:20},e.o)}return e}
function hero(){const sr=best(0),br=best(1);return mk(0,'hero',{ai:'hero',look:S.skin,s:.84,hp:ST.hp,x:90,z:ZD/2,r:14,sr,br,atk:null,ci:0,ct:0,bowT:0,dashT:0,dcd:0,spinT:0,scd:0,rainT:0,rcd:0,inv:1,slashT:0,trail:[],o:{player:true,ar:Math.min(10,Math.ceil(up('armor')/2)),sw:'sw'+sr,sglow:sr?RC[sr]:null,trail:sr?GFX.rgb(RC[sr]):null,bow:BOWI[br],glow:br>1?RC[br]:null,fl:RC[br]}})}
function unit(k,i){const u=UNITS[k],m=umul(k),e=mk(0,k,{ai:u.ai,look:u.look,pet:u.pet,wiz:u.wiz,s:u.s||.68,hp:u.hp*m,d:u.dm*m,sp:u.sp||135,shield:u.shield,bigs:u.big,taunt:u.taunt,hop:u.hop,pri:u.pri,reach:u.reach||30,wind:u.wind||.25,cdT:u.cd||1.05,slot:i,ally:1});if(u.ht)e.ht=u.ht;return e}
function foe(type,v,x,z){const f=FO[type],e=mk(1,type,{ai:f.ai,hp:f.hp*G.hm,d:f.d*G.dm,sp:f.sp*rnd(.9,1.1),s:f.s||.68,r:f.r||14,reach:f.reach||32,wind:f.wind||.42,cdT:f.cd||1.5,armor:f.armor,shield:f.shield,bigs:f.big,hop:f.hop,fly:f.fly,tk:f.tk,coin:f.coin,x,z,look:f.ai==='melee'||f.ai==='bow'?v:null,pet:f.ai==='pet'||f.ai==='golem'?v:null,wiz:f.ai==='mage'?v:null});if(f.ht)e.ht=f.ht;if(e.fly)e.h=18;G.ents.push(e);return e}
function start(n){SND.init();view();G={n,w:wOf(n),W:WORLDS[wOf(n)],lap:Math.floor(n/30),ents:[],A:[],E:[],sh:[],zones:[],fx:[],num:[],arcs:[],drops:[],dying:[],dec:[],coins:0,kills:0,wi:-1,phase:'walk',lock:0,q:[],wt:0,wn:1,wk:0,t:0,boss:null,cent:[440,980,1520],minX:0,maxX:0,loot:[]};
 {const q=n<30?n:30+(n-30)*.6;G.hm=(1+.32*q+.034*q*q)*Math.pow(1.2,G.lap);G.dm=1+.105*q}G.maxX=G.cent[0]+vw/2+60;P=hero();G.ents.push(P);G.squad=[];let i=0;for(const k in S.army.team)for(let j=0;j<S.army.team[k];j++){const e=unit(k,i++);e.x=P.x-40-(i>>1)*30;e.z=cl(P.z+(i%2?1:-1)*(30+(i>>1)*10),10,ZD-10);G.squad.push(e);G.ents.push(e)}
 cam.x=vw/2;S.runs++;save();GFX.tint=G.W.tint;GFX.dropPuffs();const go=()=>{state='play';show();banner(sName(n),'Battle '+(n+1));SND.music('run',G.w);tutT=0};$('home').hidden=true;GFX.need(sheets(G.w),go);GFX.sky(G.W.sky)}
function sheets(w){const q=new Set(['hero','icons','foes','foes2','pets3','swords','props','wall','wz','puff1_a','puff1_l','puff2_a','puff2_l']),b=WORLDS[w].boss;if(b==='frost')q.add('mo_frost');if(b==='magma')q.add('mo_magma');if(b==='dragon')q.add('dr_red');return[...q]}
function banner(a,b){const e=$('ban');e.children[0].textContent=a;e.children[1].textContent=b||'';e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
const wpick=l=>{let s=l.reduce((a,b)=>a+b[2],0)*Math.random();for(const q of l)if((s-=q[2])<=0)return q;return l[0]};
function wave(i){const s=G.n%5,last=i===2,bs=last&&s===4;G.wi=i;G.phase='fight';G.lock=G.cent[i];G.minX=G.lock-vw/2-60;G.maxX=G.lock+vw/2+60;G.q=[];G.wt=0;G.wk=0;$('go2').hidden=true;
 let b=6.5+G.w*1.5+s*1+i*2+G.lap*6,t=.3,n=0;if(bs){b*=.4;G.q.push({t:1.4,boss:1})}const R=G.W.e.filter(r=>r[3]<=s||G.lap);
 while(b>.4&&n<20){const c=R.filter(r=>FO[r[0]].cost<=b+.6);if(!c.length)break;const r=wpick(c);b-=FO[r[0]].cost;G.q.push({t,r});t+=n<4?.35:.9;n++}G.q.sort((a,b)=>a.t-b.t);G.wn=G.q.length;
 banner(bs?BOSS[G.W.boss].n:last?'Last wave':'Wave '+(i+1),bs?'Boss!':'');SND.fx(bs?'roar':'horn');if(bs)SND.music('run',G.w,true);
 for(const e of G.squad){if(e.dead){e.dead=false;e.hp=e.max*.6;e.a.dead=false;e.a.rot=0;e.a.deadT=0;e.h=0;e.vh=0;e.air=0;e.stun=0;e.kx=0;e.st='';e.tg=null;e.x=P.x-vw/2-rnd(20,60);e.z=rnd(20,ZD-20);G.dying=G.dying.filter(d=>d.e!==e);G.ents.push(e)}else e.hp=Math.min(e.max,e.hp+e.max*.25)}}
function direct(dt){if(G.phase==='walk'){if(P.x>G.cent[G.wi+1]-170)wave(G.wi+1)}else if(G.phase==='fight'){G.wt+=dt;while(G.q.length&&G.q[0].t<=G.wt&&G.E.length<9+G.w){const q=G.q.shift(),sd=Math.random()<.72?1:-1,x=G.lock+sd*(vw/2+40+rnd(0,50)),z=rnd(16,ZD-16);if(q.boss)bossIn();else{const e=foe(q.r[0],q.r[1],x,z);G.E.push(e)}}
  if(!G.q.length&&!G.E.length&&!G.ents.some(e=>e.team&&!e.dead)){if(G.wi===2)win();else{G.phase='walk';G.maxX=G.cent[G.wi+1]+vw/2+60;$('go2').hidden=false;P.hp=Math.min(P.max,P.hp+P.max*.18);SND.fx('level')}}}}
function bossIn(){const B=BOSS[G.W.boss],e=mk(1,'boss',{ai:'boss',B,boss:1,hp:B.hp*G.hm,d:B.d*G.dm,sp:B.sp||58,s:B.s,r:B.r||20,reach:50,wind:.5,cdT:1.5,armor:1,bigs:1,x:G.lock+vw/2+90,z:ZD/2,pt:2.4,pi:0,coin:24,fly:B.kind==='dragon',look:B.kind==='human'?B.look:null,o:{sw:'sw5',sglow:'#ff5a3a',trail:'255,120,90'}});e.ht=B.ht;G.boss=e;G.ents.push(e);G.E.push(e);shake(8);buzz([60,40,60])}
/* ===== effects ===== */
function part(x,y,vx,vy,life,r,c,g){if(G.fx.length<200*PM)G.fx.push({x,y,vx,vy,t:life,m:life,r,c,g:g||0})}
function spark(x,y,c,n,sp){n=Math.ceil(n*PM);for(let i=0;i<n;i++){const a=rnd(0,TAU),s=rnd(.3,1)*(sp||170);part(x,y,Math.cos(a)*s,Math.sin(a)*s*.8,rnd(.18,.4),rnd(5,10),c,300)}}
function dust(x,z,n){for(let i=0;i<n*PM;i++)part(x+rnd(-8,8),Y(z)-2,rnd(-50,50),rnd(-40,-8),rnd(.3,.6),rnd(8,16),G.W.dust||'#e8dcc0',-20)}
function ringFx(x,z,r,c,w,life){G.arcs.push({k:'ring',x,z,r,c,w:w||6,t:life||.35,m:life||.35})}
function num(x,y,v,c,big){if(G.num.length>30)G.num.shift();G.num.push({x:x+rnd(-8,8),y,v,c:c||'#fff',t:.7,b:big?1.5:1})}
const shake=n=>{if(S.shake)cam.sh=Math.min(14,Math.max(cam.sh,n))};
function zap(x,z,c){const y=Y(z,20),p=[[x+rnd(-50,50),y-360]];for(let i=1;i<7;i++)p.push([mix(p[0][0],x,i/7)+rnd(-14,14),mix(p[0][1],y,i/7)]);p.push([x,y]);G.arcs.push({k:'zap',p,c,t:.24,m:.24})}
function slashFx(e,i,r,c){G.arcs.push({k:'sl',e,i,r,c,face:e.face,t:.17,m:.17})}
/* ===== damage ===== */
function hit(e,d,o){o=o||{};if(e.dead)return 0;if(e===P&&(P.inv>0||P.dashT>0||P.won))return 0;
 if(e.shield&&o.arrow&&e.st!=='hit'&&o.vx*e.face<0&&Math.random()<.85){SND.fx('clang');spark(e.x+e.face*10,Y(e.z,34),'#ffffff',5);num(e.x,Y(e.z,e.ht),'Block','#cfd6ee');return -1}
 let cr=0;if(o.src===P&&Math.random()<ST.crit){d*=2;cr=1}if(e.st==='tired')d*=1.5;if(e.team===0&&e!==P)d*=.75;d*=rnd(.92,1.08);e.hp-=d;e.fl=.14;
 if(!e.boss){e.kx+=(o.kx||0)*(e.armor?.25:1);if(o.up&&!e.armor&&!e.fly&&e!==P){e.vh=o.up;e.h=Math.max(e.h,.1);e.air=1}if(o.sword&&!e.armor&&e!==P){e.stun=Math.max(e.stun,.26);if(e.st==='wind'||e.st==='draw'){e.st='';e.a.swing=0;e.a.draw=0;e.cd=.5}}}
 const y=Y(e.z,e.h+e.ht*.55);if(e.team){num(e.x,Y(e.z,e.h+e.ht)-4,Math.round(d),cr?'#ffe14a':o.c||'#fff',cr||o.heavy);spark(e.x,y,o.c||'#fff3c0',o.heavy?9:4)}
 if(!o.q)SND.fx(o.sword?'thud':'hit');
 if(e===P){P.inv=.55;G.hurtT=T;shake(6);buzz(30);SND.fx('hurt');num(P.x,Y(P.z,P.ht),'-'+Math.round(d),'#ff8577',1);const h=$('hurt');h.style.transition='none';h.style.opacity=.55;requestAnimationFrame(()=>{h.style.transition='opacity .5s';h.style.opacity=0})}
 if(e.hp<=0)die(e,o);return 1}
function strike(a,reach,depth,d,o){let n=0;o.src=a;for(const t of a.team?G.A:G.E){const dx=(t.x-a.x)*a.face;if(dx>-14&&dx<reach+t.r&&Math.abs(t.z-a.z)<depth+t.r*.4&&t.h<64&&hit(t,d,o)>0)n++}return n}
function die(e,o){e.dead=true;e.a.dead=true;G.dying.push({e,t:0,vx:(o.kx||0)*.8+(e.team?rnd(40,90):-60)*(o.kx<0?-1:1)*(e.boss?0:1),w:rnd(4,7)*(Math.random()<.5?-1:1)});if(!e.boss){e.vh=rnd(150,230);e.h=Math.max(e.h,.1)}
 if(e===P)return lose();if(!e.team)return;G.kills++;G.wk++;S.kills++;SND.fx('kill',Math.min(G.kills%12,11));const v=Math.max(1,Math.round(e.coin*(1+G.n*.14)*ST.coin));for(let i=0;i<Math.min(6,e.coin+1);i++)G.drops.push({k:'coin',x:e.x,z:e.z,h:20,vx:rnd(-80,80),vz:rnd(-50,50),vh:rnd(150,260),v:v/Math.min(6,e.coin+1),t:0});
 if(Math.random()<.07&&P.hp<P.max)G.drops.push({k:'heart',x:e.x,z:e.z,h:20,vx:rnd(-40,40),vz:rnd(-30,30),vh:200,t:0});
 if(e.boss){G.boss=null;slow=1.6;TS=.2;shake(14);buzz([80,50,160]);SND.fx('boom');for(const f of G.E)if(f!==e&&!f.dead){f.hp=0;die(f,{})}G.q=[];for(let i=0;i<4;i++){ringFx(e.x,e.z,90+i*60,G.W.fc,12,.5+i*.12);spark(e.x+rnd(-30,30),Y(e.z,rnd(20,90)),pick(['#ffd45a','#ff8a3a','#fff3c0']),14,320)}}}
function zone(o){G.zones.push(Object.assign({t:0,dl:0,m:.9,r:40,k:'slam',team:1,d:0},o))}
function shoot(e,tx,tz,d,sp,o){const dx=tx-e.x,dz=tz-e.z,a=Math.atan2(dz,dx)+(o.da||0);G.sh.push({team:e.team,own:e,x:e.x+Math.cos(a)*16,z:e.z,h:34*e.s/.6,vx:Math.cos(a)*sp,vz:Math.sin(a)*sp,d,k:o.k||'arrow',t:o.t||1.3,pierce:o.pierce||0,hit:new Set,boom:o.boom,c:o.c||'#ff9a8a'})}
const orb=(e,a,sp,k)=>G.sh.push({team:1,own:e,x:e.x,z:e.z,h:e.B&&e.B.kind!=='human'?50:34,vx:Math.cos(a)*sp,vz:Math.sin(a)*sp,d:e.d*.8,k:k||'orb',t:4.5,pierce:0,hit:new Set,c:G.W.fc});
/* ===== thinking ===== */
function go(e,tx,tz,sp,dt){const dx=tx-e.x,dz=tz-e.z,d=hyp(dx,dz);if(d<4){e.a.walkT=0;e.mv=0;return d}const k=Math.min(1,sp*dt/d);e.x+=dx*k;e.z+=dz*k;e.a.walkT+=dt*sp/115;e.mv=1;return d}
function follow(e,dt){const i=e.slot,f=P.face,tx=P.x-f*(44+(i>>1)*32),tz=cl(P.z+(i%2?1:-1)*(30+(i>>1)*12),10,ZD-10),d=hyp(tx-e.x,tz-e.z);e.a.draw=0;if(d>26){e.face=tx>e.x?1:-1;go(e,tx,tz,e.sp*(d>160?1.6:1),dt)}else{e.a.walkT=0;e.mv=0;e.face=f}}
function seek(e){let b=null,bd=1e9;for(const o of e.team?G.A:G.E){let d=Math.abs(o.x-e.x)+Math.abs(o.z-e.z)*1.5;if(o.taunt)d*=.5;if(e.pri&&(o.ai==='bow'||o.ai==='mage'))d*=.35;if(Math.abs(o.x-cam.x)>vw/2+20)d+=900;if(d<bd){bd=d;b=o}}return b}
const rx=x=>cl(x,G.lock-vw/2+72,G.lock+vw/2-72),far=t=>Math.abs(t.x-cam.x)>vw/2+40,inView=e=>Math.abs(e.x-cam.x)<vw/2+6;
const AI={
melee(e,dt,t){const a=e.a;
 if(e.st==='wind'){e.t-=dt;a.swing=.0001;a.walkT=0;if(e.t<=0){e.st='hit';e.t=0;e.sw=0;if(inView(e))SND.fx('slash')}return}
 if(e.st==='hit'){e.t+=dt;const k=e.t/.2;a.swing=.0001+.2999*Math.min(1,k);if(!e.sw&&k>.45){e.sw=1;strike(e,e.reach+10,22,e.d,{kx:e.face*(e.bigs?230:60),up:e.bigs?150:0,heavy:e.bigs,sword:e.team===0});slashFx(e,0,e.reach+(e.bigs?26:14),e.team?'255,120,100':'150,200,255');if(e.bigs){dust(e.x+e.face*30,e.z,5);if(inView(e))shake(3)}}if(k>1.7){e.st='';a.swing=0;e.cd=e.cdT*rnd(.8,1.25)}return}
 if(e.st==='hop'){e.t-=dt;e.x+=e.hx*430*dt;e.z+=cl(e.hz-e.z,-1,1)*120*dt;if(Math.random()<.6)part(e.x,Y(e.z,e.h+30),0,0,.25,16,e.team?'#3a2a50':'#9ad0ff');if(e.t<=0){e.st='wind';e.t=.1}return}
 if(!t||(e.team===0&&far(t)))return e.team===0?follow(e,dt):(a.walkT=0);
 const dx=t.x-e.x,dz=t.z-e.z,sd=dx>0?1:-1;e.face=sd;
 if(Math.abs(dx)<e.reach+t.r+4&&Math.abs(dz)<17){a.walkT=0;e.mv=0;if(e.cd<=0){e.st='wind';e.t=e.wind}}
 else{if(e.hop&&e.cd<=0&&Math.abs(dx)<210&&Math.abs(dx)>80){e.st='hop';e.t=(Math.abs(dx)-40)/430;e.hx=sd;e.hz=t.z;e.vh=150;e.h=.1;if(inView(e))SND.fx('dash');return}go(e,t.x-sd*(e.reach*.7+t.r),t.z+e.zo,e.sp,dt)}},
bow(e,dt,t){const a=e.a;a.rec=Math.max(0,a.rec-dt);if(!t||(e.team===0&&far(t))){a.draw=0;e.st='';return e.team===0?follow(e,dt):(a.walkT=0)}
 const dx=t.x-e.x,dz=t.z-e.z,ad=Math.abs(dx);e.face=dx>0?1:-1;a.ang=Math.atan2(dz*ZS-(t.h-e.h)*.6,dx);
 if(e.st==='draw'){a.walkT=0;e.mv=0;e.t-=dt;a.draw=cl(1-e.t/e.wind,0,1);a.nock=1;if(e.t<=0){e.st='';a.draw=0;a.nock=0;a.rec=.18;e.cd=e.cdT*rnd(.85,1.2);shoot(e,t.x,t.z,e.d,e.team?250:520,{c:e.team?'#ff9a8a':'#8fd0ff',t:e.team?2.4:1.2});if(inView(e))SND.fx('arrow')}return}
 a.nock=e.cd<.6?1:0;const want=e.team?230:190;if(ad>want+70||Math.abs(dz)>70||!inView(e))go(e,e.team?rx(t.x-e.face*want):t.x-e.face*want,cl(t.z+e.zo*3,10,ZD-10),e.sp,dt);else if(ad<want-100&&(!e.team||inView({x:e.x-e.face*60})))go(e,e.x-e.face*40,e.z,e.sp*.8,dt);else{a.walkT=0;e.mv=0;if(e.cd<=0){e.st='draw';e.t=e.wind}}},
pet(e,dt,t){if(e.st==='leap'){e.t-=dt;e.x+=e.lx*dt;e.z+=e.lz*dt;e.mv=1;if(!e.sw&&t&&!t.dead&&Math.abs(t.x-e.x)<t.r+e.r+8&&Math.abs(t.z-e.z)<20){e.sw=1;hit(t,e.d,{kx:Math.sign(e.lx)*70,src:e,sword:e.team===0})}if(e.t<=0&&e.h<=0){e.st='';e.cd=e.cdT*rnd(.8,1.3)}return}
 if(!t||(e.team===0&&far(t)))return e.team===0?follow(e,dt):(e.mv=0);const dx=t.x-e.x,dz=t.z-e.z,d=hyp(dx,dz)||1;e.face=dx>0?1:-1;
 if(e.fly){const w=Math.sin(e.T*2.4)*.8;go(e,t.x-dz/d*30*w,t.z+dx/d*30*w,e.sp,dt);if(d<t.r+e.r+6&&e.cd<=0){e.cd=1.1;hit(t,e.d,{src:e})}return}
 if(d<120&&e.cd<=0&&Math.abs(dz)<46){e.st='leap';e.t=.36;e.sw=0;e.lx=dx/d*310;e.lz=dz/d*310;e.vh=150;e.h=.1;if(inView(e))SND.fx('dash')}else if(d>70||e.cd<=0)go(e,t.x-e.face*44,t.z,e.sp,dt);else go(e,e.x-e.face*30,cl(e.z+(e.zo>0?24:-24),8,ZD-8),e.sp*.45,dt)},
golem(e,dt,t){e.mv=0;if(e.cast>0)e.cast-=dt;if(!t)return;const dx=t.x-e.x,ad=Math.abs(dx);e.face=dx>0?1:-1;if(ad>250||!inView(e)){go(e,rx(t.x-e.face*200),t.z,e.sp,dt);return}
 if(e.cd<=0){e.cd=e.cdT*2.2;e.cast=.5;if(ad<70&&Math.abs(t.z-e.z)<40)zone({x:e.x+e.face*40,z:e.z,r:58,m:.7,d:e.d*1.2,k:'slam',up:150});else zone({x:t.x+rnd(-20,20),z:t.z+rnd(-14,14),r:42,m:1,d:e.d,k:'rock',ice:e.pet==='crystal',up:120});SND.fx('warn')}},
mage(e,dt,t){if(e.cast>0)e.cast-=dt;if(!t||(e.team===0&&far(t)))return e.team===0?follow(e,dt):0;const dx=t.x-e.x,ad=Math.abs(dx);e.face=dx>0?1:-1;const want=e.team?260:200;
 if(ad>want+60||!inView(e))go(e,e.team?rx(t.x-e.face*want):t.x-e.face*want,t.z+e.zo*3,e.sp,dt);else if(ad<want-120&&(!e.team||inView({x:e.x-e.face*60})))go(e,e.x-e.face*40,e.z,e.sp*.8,dt);else{e.a.walkT=0;if(e.cd<=0){e.cd=e.cdT*(e.team?2.2:2.6);e.cast=.6;if(e.team)zone({x:t.x,z:t.z,r:46,m:1.05,d:e.d,k:'bolt',c:'192,122,255'});else zone({x:t.x,z:t.z,r:64,m:.6,d:e.d*1.6,k:'bolt',team:0,c:'120,190,255',src:e});if(inView(e))SND.fx('nova')}}},
boss(e,dt,t){const B=e.B;if(e.st==='pat')return runPat(e,dt);if(e.st==='tired'){e.t-=dt;e.cast=0;if(e.t<=0)e.st='';return}e.pt-=dt;e.cast=0;
 if(e.pt<=0&&t&&e.st===''&&inView(e)){e.st='pat';e.pk=B.p[e.pi++%B.p.length];e.t=0;e.pn=0;e.pt=e.hp<e.max*.5?2.1:3.1;e.face=t.x>e.x?1:-1;return}
 if(B.kind==='human')return AI.melee(e,dt,t);if(!t)return;const dx=t.x-e.x;e.face=dx>0?1:-1;const R=B.kind==='wiz'?240:B.kind==='dragon'?170:120;
 if(Math.abs(dx)>R+30||Math.abs(t.z-e.z)>50||!inView(e))go(e,rx(t.x-e.face*R),t.z,e.sp*(inView(e)?1:2),dt);else if(Math.abs(dx)<R-70&&inView({x:e.x-e.face*70}))go(e,e.x-e.face*40,e.z,e.sp*.7,dt);else{e.a.walkT=0;e.mv=0}}};
function runPat(e,dt){const B=e.B,k=e.pk,t0=e.t;e.t+=dt;const t=e.t,a=e.a,hs=e.hp<e.max*.5,tg=P,at=x=>t0<x&&t>=x,hum=B.kind==='human';let end=1;e.cast=1;a.walkT=0;e.mv=0;e.atkT='';
 switch(k){
 case'slam':if(at(.01)){zone({x:e.x+e.face*(hum?60:85),z:e.z,r:hum?82:104,m:.85,d:e.d*1.5,k:'slam',up:170,ice:B.ice});SND.fx('warn')}if(hum){a.swing=t<.6?.0001:.0001+.2999*cl((t-.6)*5,0,1);if(at(.42)){e.vh=200;e.h=.1}}e.atkT='rock';if(at(.86))shake(9);end=1.35;break;
 case'charge':if(at(.01)){e.cdir=tg.x>e.x?1:-1;e.face=e.cdir;zone({k:'line',x:e.x,z:e.z,len:560,dir:e.cdir,hw:30,m:.75});SND.fx('warn');e.chit=new Set}
  if(t<.75){a.swing=.0001;e.x-=e.cdir*30*dt}else if(t<1.4){e.x=cl(e.x+e.cdir*820*dt,G.minX+30,G.maxX-30);a.swing=.15;a.walkT+=dt*4;part(e.x-e.cdir*20,Y(e.z,rnd(10,70)),0,0,.3,22,G.W.fc);for(const o of G.A)if(!e.chit.has(o)&&Math.abs(o.x-e.x)<o.r+e.r+16&&Math.abs(o.z-e.z)<34){e.chit.add(o);hit(o,e.d*1.4,{kx:e.cdir*260,up:150,src:e})}}else a.swing=0;end=1.8;break;
 case'summon':if(at(.4)){SND.fx('horn');const r=G.W.e[0];for(let i=0;i<(hs?4:3);i++){const f=foe(r[0],r[1],e.x+rnd(-90,90),cl(e.z+rnd(-80,80),12,ZD-12));spark(f.x,Y(f.z,30),G.W.fc,6)}}end=.9;break;
 case'rocks':{const n=hs?7:5;while(e.pn<n&&t>.35+e.pn*.26){const o=e.pn%2?pick(G.A):tg;zone({x:o.x+rnd(-40,40),z:cl(o.z+rnd(-30,30),10,ZD-10),r:46,m:.95,d:e.d*1.2,k:B.kind==='wiz'?'bolt':'rock',c:B.kind==='wiz'?'192,122,255':null,ice:B.ice,up:120});e.pn++}e.atkT='rock';end=.35+n*.26+.5;break}
 case'ring':if(at(.5)||(hs&&at(1))){SND.fx('nova');const o=t>.8?.26:0;for(let i=0;i<12;i++)orb(e,i/12*TAU+o,150)}end=hs?1.5:1.1;break;
 case'fan':if(at(.45)||at(.9)){SND.fx('arrow');const b=Math.atan2(tg.z-e.z,tg.x-e.x);for(let i=-2;i<=2;i++)orb(e,b+i*.22,230)}if(hum)a.swing=.0001;end=1.3;break;
 case'blink':if(at(.3)){spark(e.x,Y(e.z,50),G.W.fc,16,260);e.x=cl(G.lock+rnd(-1,1)*(vw/2-60),G.minX+40,G.maxX-40);e.z=rnd(30,ZD-30);spark(e.x,Y(e.z,50),G.W.fc,16,260);SND.fx('nova')}if(at(.75))for(let i=0;i<8;i++)orb(e,i/8*TAU,170);end=1.15;break;
 case'breath':{if(at(.01)){e.ba=Math.atan2(tg.z-e.z,tg.x-e.x);e.face=Math.cos(e.ba)>=0?1:-1;SND.fx('roar')}const n=hs?10:8;while(e.pn<n&&t>.3+e.pn*.09){const d=70+e.pn*54;zone({x:e.x+Math.cos(e.ba)*d,z:cl(e.z+Math.sin(e.ba)*d,6,ZD-6),r:40,m:.62,d:e.d*1.1,k:'fire',ice:B.ice});e.pn++}e.atkT='breath';end=1.7;break}
 case'fly':{if(t<.7)e.h=mix(0,150,GFX.sm(t/.7));else if(t<4.3){const q=(t-.7)/1.8,ps=q|0,f=q-ps;if(e.pn<=ps&&ps<2){e.pn=ps+1;e.fz=cl(tg.z,20,ZD-20);e.fd=ps?-1:1;SND.fx('roar');const x0=G.lock-e.fd*(vw/2+40);for(let i=0;i<11;i++)zone({x:x0+e.fd*(60+i*(vw/11)),z:e.fz+rnd(-8,8),r:42,dl:.25+i*.11,m:.7,d:e.d*1.2,k:'fire'})}if(ps<2){e.face=e.fd;e.x=G.lock-e.fd*(vw/2+60)+e.fd*(vw+120)*f;e.z=cl(e.fz-30,8,ZD);e.h=150}}
  else if(t<5){e.x+=(G.lock-e.x)*3*dt;e.h=mix(150,0,GFX.sm((t-4.3)/.7))}else{e.h=0;e.st='tired';e.t=3.4;e.cast=0;shake(8);SND.fx('boom');ringFx(e.x,e.z,120,'#ffb46a',10,.5);dust(e.x,e.z,10);banner('It is tired!','Attack now');return}end=9;break}}
 if(t>=end){e.st='';a.swing=0;e.cast=0;e.atkT=''}}
function think(e,dt){e.T+=dt;e.fl=Math.max(0,e.fl-dt);e.cd-=dt;
 if(e.kx||e.kz){e.x+=e.kx*dt;e.z+=e.kz*dt;const f=Math.pow(.004,dt);e.kx*=f;e.kz*=f;if(Math.abs(e.kx)<3)e.kx=0;if(Math.abs(e.kz)<3)e.kz=0}
 if(!e.fly&&(e.h>0||e.vh>0)){e.vh-=640*dt;e.h+=e.vh*dt;if(e.h<=0){e.h=0;e.vh=0;if(e.air){e.air=0;dust(e.x,e.z,4);e.stun=Math.max(e.stun,.3)}}}
 if(e.stun>0){e.stun-=dt;e.a.walkT=0;e.mv=0;return}if(e.air)return;
 e.tt=(e.tt||0)-dt;if(e.tt<=0||!e.tg||e.tg.dead){e.tt=.35;e.tg=seek(e)}AI[e.ai](e,dt,e.tg)}
/* ===== the hero ===== */
const inp={x:0,y:0};let joy=null,keys={};
function readInput(){let x=0,y=0;const k=(a,b)=>(keys[a]||keys[b]?1:0);x=k('arrowright','d')-k('arrowleft','a');y=k('arrowdown','s')-k('arrowup','w');if(x||y){const h=hyp(x,y);x/=h;y/=h}else if(joy){x=joy.x;y=joy.y}inp.x=x;inp.y=y}
function dash(){const e=P;if(state!=='play'||!e||e.dcd>0||e.won||e.dead)return;let x=inp.x,y=inp.y;if(hyp(x,y)<.2){x=e.face;y=0}const h=hyp(x,y);e.dx=x/h;e.dz=y/h;if(Math.abs(e.dx)>.15)e.face=e.dx>0?1:-1;e.dashT=.24;e.dcd=1.6*ST.cdr;e.dhit=new Set;e.atk=null;e.a.swing=.15;e.bowT=0;e.used=1;SND.fx('swoop');dust(e.x,e.z,5)}
function spin(){const e=P;if(state!=='play'||!e||e.scd>0||e.won||e.dead)return;e.spinT=1.2;e.scd=8*ST.cdr;e.stk=0;e.atk=null;e.bowT=0;SND.fx('spin')}
function rain(){const e=P;if(state!=='play'||!e||e.rcd>0||e.won||e.dead)return;e.rcd=10*ST.cdr;e.rainT=.5;e.atk=null;e.vh=200;e.h=.1;e.inv=Math.max(e.inv,.6);let cx=0,cz=0,n=0;for(const o of G.E)if(inView(o)){cx+=o.x;cz+=o.z;n++}if(n){cx/=n;cz/=n}else{cx=e.x+e.face*170;cz=e.z}
 const R=95+e.br*6,N=14+e.br*2;for(let i=0;i<N;i++){const a=rnd(0,TAU),q=Math.sqrt(Math.random())*R;zone({x:cx+Math.cos(a)*q,z:cl(cz+Math.sin(a)*q*.7,4,ZD-4),r:36,dl:.4+i*.075,m:.3,d:ST.bw*1.5*ST.skill,k:'arw',team:0})}if(cx<e.x-10)e.face=-1;else if(cx>e.x+10)e.face=1;SND.fx('arrow');SND.fx('swoop')}
function heroStep(dt){const e=P,a=e.a;e.T+=dt;e.inv-=dt;e.fl=Math.max(0,e.fl-dt);e.dcd-=dt;e.scd-=dt;e.rcd-=dt;e.ct-=dt;e.slashT-=dt;a.rec=Math.max(0,a.rec-dt);
 if(e.h>0||e.vh>0){e.vh-=640*dt;e.h+=e.vh*dt;if(e.h<=0){e.h=0;e.vh=0;dust(e.x,e.z,4)}}
 e.x+=e.kx*dt;e.z+=e.kz*dt;const f=Math.pow(.004,dt);e.kx*=f;e.kz*=f;
 for(const g of e.trail)g.t-=dt;if(e.trail.length&&e.trail[0].t<=0)e.trail.shift();
 const mx=inp.x,mz=inp.y,mv=hyp(mx,mz)>.15,sr=e.sr;
 if(e.won){a.walkT=0;a.swing=.0001;e.swm=1;if(e.h<=0&&!e.vh){e.vh=170;e.h=.1}return}
 if(e.dashT>0){e.dashT-=dt;e.x+=e.dx*650*dt;e.z+=e.dz*650*dt*.75;a.spin=(1-Math.max(0,e.dashT)/.24)*TAU*e.face;e.swm=1;e.trail.push({x:e.x,z:e.z,sp:a.spin,f:e.face,t:.22});
  for(const o of G.E)if(!e.dhit.has(o)&&Math.abs(o.x-e.x)<o.r+28&&Math.abs(o.z-e.z)<26&&o.h<64){e.dhit.add(o);hit(o,ST.sw*1.3*ST.skill,{kx:e.dx*140,src:e,sword:1,c:RC[sr]});hitstop=Math.max(hitstop,.03)}
  if(e.dashT<=0){a.spin=0;a.swing=0;e.inv=Math.max(e.inv,.15)}return}
 if(e.rainT>0){e.rainT-=dt;e.swm=0;a.ang=e.face>0?-1.25:Math.PI+1.25;a.draw=cl(1-e.rainT/.5,0,1)*.9+.1;a.nock=1;if(e.rainT<=0){a.rec=.18;a.draw=0;for(let i=0;i<5;i++)part(e.x+e.face*10,Y(e.z,e.h+60),e.face*rnd(40,140),rnd(-900,-600),.35,10,RC[e.br])}return}
 const spd=ST.sp*(e.spinT>0?1.12:e.atk?.5:e.bowT>0?.8:1);if(mv){e.x+=mx*spd*dt;e.z+=mz*spd*dt*.8;a.walkT+=dt*spd/118}else a.walkT=0;
 if(e.spinT>0){e.spinT-=dt;e.swm=1;e.face=Math.floor(e.spinT/.08)%2?1:-1;a.swing=.14;e.stk-=dt;if(e.stk<=0){e.stk=.14;let n=0;for(const o of G.E){const dx=o.x-e.x,dz=(o.z-e.z)*1.5;if(dx*dx+dz*dz<(82+o.r)**2&&o.h<64){const d=hyp(dx,dz)||1;if(hit(o,ST.sw*.6*ST.skill,{kx:dx/d*90,src:e,sword:1,c:RC[sr],q:1})>0)n++}}if(n){SND.fx('thud');shake(2)}SND.fx('slash');dust(e.x+rnd(-40,40),e.z+rnd(-20,20),1)}if(e.spinT<=0){a.swing=0;if(mv&&Math.abs(mx)>.2)e.face=mx>0?1:-1}return}
 const reach=44+(sr>=2?9:0);let m=null,md=1e9,b=null,bd=1e9;for(const o of G.E){const dx=Math.abs(o.x-e.x),dz=Math.abs(o.z-e.z);if(o.h<64&&dx<reach+o.r+8&&dz<27+o.r*.4&&dx<md){md=dx;m=o}const d=dx+dz*1.4;if(d<bd&&inView(o)){bd=d;b=o}}
 if(e.atk){const A=e.atk;A.t+=dt;const k=A.t/A.d;e.swm=1;
  if(A.i===0)a.swing=.0001+.2999*cl(k*1.6,0,1);else if(A.i===1)a.swing=.3-.2999*cl(k*1.6,0,1);else a.swing=k<.42?.0001:.0001+.2999*cl((k-.42)*3.6,0,1);
  if(!A.hit&&k>=(A.i===2?.56:.3)){A.hit=1;const fin=A.i===2,n=strike(e,reach+(fin?20:0),fin?36:27,ST.sw*[1,1.1,2.1][A.i],{kx:e.face*[90,110,250][A.i],up:fin?200:0,sword:1,heavy:fin,c:RC[sr]});slashFx(e,A.i,reach+(fin?30:12),e.o.trail||'225,240,255');
   if(fin){ringFx(e.x+e.face*30,e.z,70,RC[sr],8,.3);dust(e.x+e.face*30,e.z,7);shake(n?7:3);if(n){hitstop=.075;buzz(20)}
    if(sr>=3)G.sh.push({team:0,own:e,x:e.x+e.face*20,z:e.z,h:0,vx:e.face*540,vz:0,d:ST.sw*1.2,k:'wave',t:.6,pierce:99,hit:new Set,c:RC[sr],hw:sr>=4?46:30});
    if(sr>=5){const L=G.E.filter(o=>Math.abs(o.x-e.x)<300).sort((p,q)=>Math.abs(p.x-e.x)-Math.abs(q.x-e.x)).slice(0,sr>=6?6:3);for(const o of L){zap(o.x,o.z,RC[sr]);hit(o,ST.sw*1.4,{src:e,c:RC[sr],q:1})}if(L.length)SND.fx('zap')}}
   else if(n){hitstop=.035;shake(2.5)}}
  if(k>=1){e.atk=null;a.swing=0;e.ct=.6;e.slashT=.45}}
 else if(m){e.face=m.x>e.x?1:-1;const i=e.ct>0?(e.ci+1)%3:0;e.ci=i;e.atk={i,t:0,d:[.25,.25,.42][i],hit:0};e.bowT=0;a.draw=0;if(i===2&&e.h<=0){e.vh=185;e.h=.1}e.kx+=e.face*(i===2?150:60);SND.fx(i===2?'slash3':'slash');e.swm=1}
 else if(b){e.swm=e.slashT>0;e.face=b.x>e.x?1:-1;a.ang=Math.atan2((b.z-e.z)*ZS-(b.h+b.ht*.4-e.h-36)*.9,b.x-e.x);a.nock=1;e.bowT+=dt/(mv?.5:.4);a.draw=Math.min(1,e.bowT);
  if(e.bowT>=1&&!e.swm){e.bowT=0;a.draw=0;a.rec=.18;const br=e.br,n=br>=6?3:br>=4?2:1;for(let j=0;j<n;j++)shoot(e,b.x,b.z,ST.bw,740,{da:(j-(n-1)/2)*.09,pierce:br>=3?2:br>=2?1:0,boom:br>=5,c:RC[br],t:.9});SND.fx('arrow')}}
 else{e.swm=e.slashT>0;e.bowT=Math.max(0,e.bowT-dt*3);a.draw=e.bowT;if(mv&&Math.abs(mx)>.2)e.face=mx>0?1:-1;a.ang=e.face>0?0:Math.PI}}
/* ===== one step ===== */
function step(dt){T+=dt;G.t+=dt;readInput();view();{const tx=cl(P.x+(G.phase==='walk'?70:P.face*26),Math.max(G.minX+vw/2,vw/2),Math.max(G.maxX-vw/2,vw/2));cam.x+=(tx-cam.x)*(1-Math.pow(.006,dt))}G.A=G.ents.filter(e=>!e.team&&!e.dead);G.E=G.ents.filter(e=>e.team&&!e.dead);
 heroStep(dt);for(const e of G.ents)if(e!==P&&!e.dead)think(e,dt);direct(dt);
 /* keep a little room between fighters */
 const L=G.ents;for(let i=0;i<L.length;i++){const a=L[i];if(a.dead||a.h>8&&!a.fly)continue;for(let j=i+1;j<L.length;j++){const b=L[j];if(b.dead||b.h>8&&!b.fly)continue;const dx=a.x-b.x,dz=(a.z-b.z)*1.7,d=hyp(dx,dz)||1,m=(a.r+b.r)*.92;if(d<m){const q=(m-d)/d*.5,wa=a===P||a.boss?(b.boss?.5:.12):b===P||b.boss?.88:.5;if(a===P&&P.dashT>0||b===P&&P.dashT>0)continue;a.x+=dx*q*wa;a.z+=dz/1.7*q*wa;b.x-=dx*q*(1-wa);b.z-=dz/1.7*q*(1-wa)}}}
 for(const e of L){e.z=cl(e.z,6,ZD-6);if(e===P)e.x=cl(e.x,Math.max(G.minX,cam.x-vw/2)+14,Math.min(G.maxX,cam.x+vw/2+(G.phase==='walk'?200:0))-14);else if(e.team)e.x=cl(e.x,G.minX-140,G.maxX+140);else if(G.phase==='fight')e.x=cl(e.x,G.minX+50,G.maxX-50)}
 G.ents=L.filter(e=>!e.dead);
 for(const s of G.sh){s.t-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;if(s.z<-10||s.z>ZD+20)s.t=0;for(const t of s.team?G.A:G.E){if(s.hit.has(t)||t.dead)continue;if(Math.abs(t.x-s.x)<t.r+8&&Math.abs(t.z-s.z)<(s.hw||15)+t.r*.35&&(t.h<70||t.boss)){s.hit.add(t);const r=hit(t,s.d,{arrow:s.k==='arrow',vx:s.vx,kx:Math.sign(s.vx)*(s.k==='wave'?120:35),src:s.own,c:s.team?null:s.c,q:s.k==='wave'});if(r&&s.k==='arrow'&&inView(t))SND.fx('thud');
   if(s.boom&&r>0){ringFx(t.x,t.z,54,s.c,7,.25);spark(t.x,Y(t.z,30),s.c,8,240);for(const o of G.E)if(o!==t&&!o.dead&&hyp(o.x-t.x,(o.z-t.z)*1.5)<60)hit(o,s.d*.5,{src:s.own,q:1})}if(r<0||s.pierce--<=0){s.t=0;break}}}}
 G.sh=G.sh.filter(s=>s.t>0);
 for(const z of G.zones){if(z.dl>0){z.dl-=dt;continue}z.t+=dt;if(z.t>=z.m&&!z.done){z.done=1;if(z.k==='line')continue;const col=z.ice?'#9fe4ff':z.c?'rgb('+z.c+')':z.team?G.W.fc:'#fff';
   if(z.k==='arw'){G.dec.push({x:z.x,z:z.z,t:1.6,c:RC[P.br]});spark(z.x,Y(z.z,4),RC[P.br],3,120)}else{if(inView(z)){SND.fx(z.k==='bolt'?'zap':'boom');shake(z.r>70?8:3)}ringFx(z.x,z.z,z.r*1.1,col,9,.35);if(z.k==='bolt')zap(z.x,z.z,col);if(z.k==='fire')G.arcs.push({k:'flame',x:z.x,z:z.z,ice:z.ice,t:.5,m:.5});else dust(z.x,z.z,6)}
   for(const t of z.team?G.A:G.E){const dx=(t.x-z.x)/(z.r+t.r*.5),dz=(t.z-z.z)/(z.r+t.r*.5);if(dx*dx+dz*dz<1&&(t.h<30||z.k==='arw'))hit(t,z.d,{up:z.up,kx:Math.sign(t.x-z.x)*60,src:z.team?null:z.src||P,c:z.team?null:RC[P.br],q:1})}}}
 G.zones=G.zones.filter(z=>z.t<z.m+.05);
 for(const d of G.drops){d.t+=dt;if(d.t<.55){d.vh-=640*dt;d.h+=d.vh*dt;if(d.h<0){d.h=0;d.vh*=-.4}d.x+=d.vx*dt;d.z=cl(d.z+d.vz*dt,4,ZD-4)}else{const dx=P.x-d.x,dz=P.z-d.z,D=hyp(dx,dz)||1,s=260+(d.t-.55)*900;d.x+=dx/D*Math.min(D,s*dt);d.z+=dz/D*Math.min(D,s*dt);d.h+=(26-d.h)*.2;if(D<18){d.t=99;if(d.k==='coin'){G.cf=(G.cf||0)+d.v;const k=Math.floor(G.cf);G.cf-=k;G.coins+=k;SND.fx('coin')}else{P.hp=Math.min(P.max,P.hp+P.max*.25);num(P.x,Y(P.z,P.ht),'+Health','#8ff07a',1);SND.fx('chest')}}}}
 G.drops=G.drops.filter(d=>d.t<90);fxStep(dt);
 if(!S.tut&&G.n===0){tutT+=dt;const h=$('hint');let m='';if(tutT<6)m=touch?'Drag anywhere to move. Your hero fights on his own.':'Move with W A S D or drag. Your hero fights on his own.';else if(tutT<12)m='Get close to use your sword. Stand back to use your bow.';else if(!P.used&&G.phase==='fight')m=touch?'Tap Dash to roll through danger.':'Press Space to dash through danger.';else if(tutT<26&&G.phase==='fight')m=touch?'Spin and Rain are your big moves.':'Q is Spin. E is Arrow rain.';if(h.textContent!==m)h.textContent=m;h.hidden=!m}}
let tutT=0;
function fxStep(dt){for(const p of G.fx){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-3*dt;p.vy=p.vy*(1-3*dt)+p.g*dt}G.fx=G.fx.filter(p=>p.t>0);for(const n of G.num){n.t-=dt;n.y-=40*dt}G.num=G.num.filter(n=>n.t>0);for(const a of G.arcs)a.t-=dt;G.arcs=G.arcs.filter(a=>a.t>0);for(const d of G.dec)d.t-=dt;G.dec=G.dec.filter(d=>d.t>0);
 for(const d of G.dying){const e=d.e;d.t+=dt;e.T+=dt;e.fl=Math.max(0,e.fl-dt);e.x+=d.vx*dt;if(e.h>0||e.vh>0){e.vh-=640*dt;e.h+=e.vh*dt;if(e.h<=0){e.h=0;e.vh=0;d.vx*=.3;dust(e.x,e.z,4)}}e.a.rot=cl(e.a.rot+d.w*dt,-1.6,1.6);e.a.deadT=d.t}G.dying=G.dying.filter(d=>d.t<(d.e.boss?1.8:.95))}
/* ===== win and lose ===== */
function rollItem(bonus){const r=Math.min(2,Math.floor(G.n/10))+Math.min(2,Math.floor(G.n/30))+(bonus||0)+(Math.random()<.15?1:0);return{t:Math.random()<.5?0:1,r:Math.min(5,r)}}
function give(it){const i=S.grid.indexOf(null);if(i<0){const v=sellV(it);S.coins+=v;it.sold=v;return}S.grid[i]={t:it.t,r:it.r}}
const sellV=it=>Math.round(15*Math.pow(2.2,it.r));
function win(){G.phase='won';P.won=1;P.inv=99;slow=1.5;TS=.3;SND.fx('win');SND.music('home',G.w);banner('Victory!',sName(G.n));const first=G.n>=S.far,bs=G.n%5===4;if(first)S.far=G.n+1;G.bonus=40+G.n*14;const n=first?(bs?2:1):(Math.random()<.3?1:0);for(let i=0;i<n;i++){const it=rollItem(bs&&i===0?1:0);give(it);G.loot.push(it)}S.tut=Math.max(S.tut,1);S.coins+=G.bonus;save();const g=G;setTimeout(()=>{if(G===g)finish(true)},2300)}
function lose(){state='dying';slow=1.4;TS=.25;SND.fx('lose');SND.music(false);const g=G;setTimeout(()=>{if(G===g)finish(false)},1500)}
function finish(won){if(!G||state==='over')return;state='over';TS=1;slow=0;joy=null;$('hint').hidden=true;$('ban').classList.remove('on');S.coins+=G.coins;if(won&&S.stage===G.n&&G.n<S.far)S.stage=G.n+1;save();SND.music('home',G.w);
 const e=$('end'),can=hasMerge(),tip=won?'':S.far<3?'Merge two matching swords in the Forge to get a stronger one.':can?'You have swords or bows to merge in the Forge.':'Upgrade your hero and grow your army, then try again.';
 e.innerHTML=`<h2 class="tt">${won?'Victory!':'Defeated'}</h2><div class="box" style="max-width:560px"><p style="text-align:center;font:19px var(--t)">${sName(G.n)}</p><div class="st" style="grid-template-columns:repeat(3,1fr)"><div><b>${G.kills}</b>Foes beaten</div><div><b>${G.coins+(won?G.bonus:0)}</b>Coins</div><div><b>${power()}</b>Power</div></div>${won&&G.loot.length?`<p style="text-align:center;font:17px var(--t)">You found</p><div class="loot">${G.loot.map(it=>`<div class="cell" style="--rc:${RC[it.r]}"><img src="${ICON[it.t][it.r]}" alt="${INAME[it.t][it.r]}"><em>${it.sold?'Sold':RAR[it.r]}</em></div>`).join('')}</div>`:''}${tip?`<div class="q">${pic('duel',40)}<div>${tip}</div></div>`:''}</div>
 <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;align-items:center"><button class="btn" id="eh">Home</button><button class="btn ${can?'buy dot':''}" id="ef" style="position:relative">Forge</button><button class="big" id="ea">${won?'Next battle':'Try again'}</button></div>`;
 const n=G.n;show('end');$('eh').onclick=home;$('ef').onclick=()=>page('forge');$('ea').onclick=()=>{SND.fx('ui');start(won?Math.min(n+1,S.far):n)}}
const hasMerge=()=>{const c={};for(const i of S.grid)if(i&&i.r<6){const k=i.t+'_'+i.r;if(c[k])return true;c[k]=1}return false};
