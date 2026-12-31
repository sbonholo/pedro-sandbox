/* ===== save ===== */
const KEY='pedro-warcamp-1',S={v:1,coins:0,day:1,lv:[1,1,0,0,0,0],keep:1,seen:0,kills:0,taps:0,tut:0,last:0,snd:true,mus:true,shake:true};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
if(!Array.isArray(S.lv)||S.lv.length!==6)S.lv=[1,1,0,0,0,0];S.day=Math.max(1,S.day|0||1);S.keep=Math.max(1,S.keep|0||1);if(!(S.coins>=0))S.coins=0;
const save=()=>{S.last=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let toastT=0;function toast(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2600)}
let errN=0;addEventListener('error',()=>{if(errN++<2)toast('Something went wrong. Your progress is saved.')});
const buzz=n=>{try{if(S.shake&&navigator.vibrate)navigator.vibrate(n)}catch(e){}};
const fmt=n=>{n=Math.floor(n);return n<1e4?''+n:n<1e6?(n/1e3).toFixed(n<1e5?1:0)+'K':n<1e9?(n/1e6).toFixed(n<1e8?1:0)+'M':(n/1e9).toFixed(1)+'B'};
/* ===== numbers ===== */
const tier=l=>cl(Math.floor((l-1)/5),0,6),pw=l=>Math.pow(1.105,l-1)*Math.pow(1.12,tier(l)),cost=(i,l)=>Math.round(CAMPS[i].u*Math.pow(1.23,l-1)/5)*5;
const kst=()=>{let k=0;KLV.forEach((v,i)=>{if(S.keep>=v)k=i});return k},kcost=()=>Math.round(60*Math.pow(1.27,S.keep-1)/5)*5,kpw=()=>Math.pow(1.17,S.keep-1);
const KP={get hp(){return 420*kpw()},get tap(){return 12*kpw()},get regen(){return Math.min(1.9,1.05+.045*(S.keep-1))},get max(){return 10+kst()*2},get cap(){return 14+kst()*3}};
/* ===== view: nothing scrolls, so every camp is always under your finger ===== */
const cv=$('cv'),X=cv.getContext('2d',{alpha:false});let W=0,H=0,DPR=1,Q=1,U=1,vw=700,vh=350,ZD=200,FY=0,portrait=false,TK=.6,KS=.6,KZ=.3,KX=-280,PX=280,CELL=[],ins=[0,0,0,0];const ZS=.72;
const Y=(z,h)=>FY+z*ZS-(h||0),cam={x:0,sh:0};
function size(){W=innerWidth;H=innerHeight;portrait=H>W*1.05;const cap=Math.min(devicePixelRatio||1,2)*Q;DPR=Math.min(cap,Math.sqrt(2.8e6/(W*H)));cv.width=W*DPR|0;cv.height=H*DPR|0;
 const s=getComputedStyle($('safe'));ins=['paddingTop','paddingRight','paddingBottom','paddingLeft'].map(k=>parseFloat(s[k])||0);
 U=portrait?Math.min(W/400,H/640):Math.min(H/330,W/600);vw=W/U;vh=H/U;const px=1/U,bot=(ins[2]+22)*px,pill=46*px;CELL=[];
 if(portrait){TK=Math.min(.86,vw/400*.86);const rh=pill+TK*96+4,cw=vw/3,base2=vh/2-bot-pill,base1=base2-rh;for(let i=0;i<6;i++)CELL.push({x:-vw/2+cw*(i%3+.5),y:i<3?base1:base2,w:cw,h:TK*104});
  const fieldB=base1-TK*88-66*px;FY=Math.max(-vh/2+(ins[0]+62)*px+130,fieldB-Math.min(215,vh*.25));ZD=Math.max(90,(fieldB-FY)/ZS)}
 else{const L=(ins[3]+104)*px,R=(ins[1]+206)*px,cw=(vw-L-R)/6;TK=Math.min(.74,cw/126,vh*.0021);const base=vh/2-bot-pill;for(let i=0;i<6;i++)CELL.push({x:-vw/2+L+cw*(i+.5),y:base,w:cw,h:TK*112});FY=-vh/2+Math.max(116,vh*.35);ZD=Math.max(120,(base-TK*66-FY)/ZS)}
 KZ=portrait?.3:.72;KS=Math.min(portrait?.95:.8,(FY+ZD*ZS*KZ+vh/2-(ins[0]+(portrait?64:34))*px)/(portrait?212:206));KX=-vw/2+Math.max(66*KS,ins[3]*px+48*KS)+5;PX=vw/2-Math.max(26,ins[1]*px*.6)-12;
 if(G){G.K.x=KX;G.K.z=ZD*.42;G.R.x=PX;G.R.z=ZD*.42;for(const e of G.ents)if(!e.keep&&!e.gate){e.x=cl(e.x,KX,PX);if(!e.enter)e.z=cl(e.z,6,ZD-6)}}
 bgKey='';dom()}
/* ===== state ===== */
let state='load',T=0,G=null,TS=1,slow=0,hitstop=0,PM=1,bgKey='';
const wOf=d=>Math.floor((d-1)/5)%6,bossDay=d=>d%5===0,EH=d=>Math.pow(1.215,d-1)*(1+.05*(d-1))*(bossDay(d)?1:1+.13*Math.min(4,d-1)),ED=d=>Math.pow(1.15,d-1),CO=d=>Math.pow(1.215,d-1);
function mkStatic(team,o){const e=mk(team,'static',o);e.a.big=1;e.stat=1;return e}
function dress(e){const c=CAMPS[e.ci],l=Math.max(1,S.lv[e.ci]),t=tier(l),L=c.t[t][1],m=pw(l),r=e.max?e.hp/e.max:1;e.look=L.look||null;e.pet=L.pet||null;e.tk=L.tk;e.wiz=L.wiz||null;e.s=L.s;e.shield=!!L.shield;e.ht=L.ht||84*L.s;e.ti=t;e.max=c.hp*m;e.hp=e.max*r;e.d=c.dm*m;e.r=c.giant?24:14;
 e.o={look:L.look,sword:c.ai!=='bow',shield:!!L.shield,sw:'sw'+(c.big&&t<3?3:t),bow:L.bow||1,fl:RC[t],glow:t>1?RC[t]:null,sglow:t>1?RC[t]:null,trail:t?GFX.rgb(RC[t]):null,wind:20,player:c.k!=='bz'&&t<2&&c.ai!=='bow',ar:t?3:0}}
function unit(ci){const c=CAMPS[ci],e=mk(0,c.k,{ci,ai:c.ai,sp:c.sp*rnd(.94,1.06),wind:c.wind||.25,cdT:c.cd,reach:c.reach||32,bigs:c.big,taunt:c.giant,armor:c.giant,ally:1});e.max=0;dress(e);e.hp=e.max;e.cd=.2;return e}
function foe(type,v,x,z){const f=FO[type],e=mk(1,type,{ai:f.ai,hp:f.hp*G.hm,d:f.d*G.dm,sp:f.sp*rnd(.9,1.1),s:f.s||.68,r:f.r||14,reach:f.reach||32,wind:f.wind||.42,cdT:f.cd||1.5,armor:f.armor,shield:f.shield,bigs:f.big,hop:f.hop,fly:f.fly,tk:f.tk,coin:f.coin,x,z,look:f.ai==='melee'||f.ai==='bow'?v:null,pet:f.ai==='pet'||f.ai==='golem'?v:null,wiz:f.ai==='mage'?v:null});if(f.ht)e.ht=f.ht;if(e.fly)e.h=18;G.ents.push(e);return e}
function setDay(){const d=S.day;G.day=d;G.w=wOf(d);G.W=WORLDS[G.w];{const k=Math.pow(.87,Math.min(5,S.mercy||0));G.hm=EH(d)*k;G.dm=ED(d)*k}G.dt=0;G.nx=d===1?5:2.2;G.big=20;G.blast=9;G.bn=0;G.bossT=bossDay(d)?7:0;G.R.max=G.R.hp=(1100+Math.min(d,6)*220)*G.hm*(bossDay(d)?.7:1);if(!G.ents.includes(G.R))G.ents.push(G.R);G.R.dead=false;G.R.a.dead=false;G.R.lock=bossDay(d);G.gone=0;GFX.tint=G.W.tint}
function start(){SND.init();const K=mkStatic(0,{keep:1,hp:KP.hp,r:30,ht:90,ai:'keep'}),R=mkStatic(1,{gate:1,hp:1,r:24,ht:90,ai:'gate'});
 G={K,R,ents:[K,R],A:[],E:[],sh:[],zones:[],fx:[],num:[],arcs:[],drops:[],dying:[],dec:[],lobs:[],en:6,cds:{rain:0,horn:9,drag:16},tent:Array(6).fill(0),q:[],t:0,kills:0,rage:0,boss:null,ds:null,tapT:0,lock:0,minX:0,maxX:0,cf:0};
 setDay();size();const go=()=>{state='play';TS=1;slow=0;for(let i=0;i<3;i++){const e=unit(i===2?1:0);e.x=KX+60+i*22;e.z=ZD*(.25+i*.25);G.ents.push(e)}show();dom();dayBanner();SND.music('run',G.w,false);SND.fx('horn')};GFX.sky(G.W.sky);GFX.need(sheets(G.w),go)}
function dayBanner(){banner('Day '+G.day,bossDay(G.day)?'Beat the boss, then break the portal':G.day===1?'Break the portal!':G.W.n)}
const BASE=['hero','icons','foes','foes2','pets3','fly','swords','props','wz','tents','keeps','portal','dr_gold','coin','puff1_a','puff1_l','puff2_a','puff2_l'];
function sheets(w){const b=WORLDS[w].boss;return[...BASE,...(b==='frost'?['mo_frost']:b==='magma'?['mo_magma']:b==='dragon'?['dr_red']:[])]}
function banner(a,b){const e=$('ban');e.children[0].textContent=a;e.children[1].textContent=b||'';e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
const wpick=l=>{let s=l.reduce((a,b)=>a+b[2],0)*Math.random();for(const q of l)if((s-=q[2])<=0)return q;return l[0]};
/* ===== foes never stop coming ===== */
function spawn(f,burst){const s=(G.day-1)%5,R=G.W.e.filter(r=>r[3]<=s||G.day>30),r=f||wpick(R),e=foe(r[0],r[1],PX+rnd(-6,10),cl(ZD*.42+rnd(-1,1)*ZD*.34,8,ZD-8));e.born=.95;e.cd=.6;if(burst)e.sp*=1.12;spark(PX,Y(ZD*.42,50),'#c08aff',3,150);return FO[r[0]].cost}
function direct(dt){if(G.gone>0){G.gone-=dt;if(G.gone<=0)nextDay();return}
 G.dt+=dt;const n=G.E.length-1;G.nx-=dt;const ease=G.day===1?1.45:G.day===2?1.2:1;
 if(G.nx<=0&&n<26){let b=Math.min(5,1+G.dt/50+G.day*.06);const c=spawn();G.nx=Math.max(.55,(2.05-Math.min(1,G.dt/80)-Math.min(.5,G.day*.03))*ease*Math.sqrt(c)/1.1);if(b>2.4&&Math.random()<.35)spawn()}
 G.big-=dt;if(G.big<4&&!G.warned){G.warned=1;if(!G.R.lock)G.blast=Math.min(G.blast,2.6);banner('Big wave!','Tap your camps');SND.fx('warn')}
 if(G.big<=0){G.warned=0;G.bn++;G.big=30;SND.fx('horn');shake(4);let b=3+G.bn*2+Math.min(12,G.day*.8);for(let i=0;i<12&&b>0;i++)b-=spawn(null,1)}
 /* the portal pushes a crowd away, so the fight stays alive */
 G.blast-=dt;if(G.blast<=0&&!G.R.lock){const m=G.A.filter(e=>!e.keep&&!e.enter&&e.x>PX-96).length;if(m>=3){G.blast=10;zone({x:PX-14,z:ZD*.45,r:portrait?96:118,m:1.1,d:9*G.dm,k:'slam',up:230,push:-760,c:'176,106,255'});SND.fx('warn')}else G.blast=1}
 if(G.bossT>0&&(G.bossT-=dt)<=0)bossIn()}
function bossIn(){const B=BOSS[G.W.boss],e=mk(1,'boss',{ai:'boss',B,boss:1,hp:B.hp*G.hm*(1.45-Math.min(.35,G.day*.012)),d:B.d*G.dm,sp:B.sp||54,s:B.s*(portrait?1:.84),r:B.r||20,reach:50,wind:.5,cdT:1.5,armor:1,bigs:1,x:PX+20,z:ZD/2,pt:3.4,pi:0,coin:40,look:B.kind==='human'?B.look:null,o:{sw:'sw5',sglow:'#ff5a3a',trail:'255,120,90'}});e.ht=B.ht*(portrait?1:.84);G.boss=e;G.ents.push(e);shake(9);buzz([60,40,60]);banner(B.n,'Boss!');SND.fx('roar');SND.music('run',G.w,true)}
function breakPortal(){const R=G.R;R.dead=true;R.a.dead=true;R.hp=0;G.gone=3.1;slow=1.3;TS=.3;shake(14);buzz([80,50,160]);SND.fx('boom');SND.fx('win');for(let i=0;i<5;i++)ringFx(R.x-10,R.z,70+i*60,pick(['#c08aff','#ffe9a0','#ffffff']),12,.5+i*.12);for(let i=0;i<9;i++)spark(R.x+rnd(-40,20),Y(R.z,rnd(10,130)),pick(['#b06aff','#ff8ae8','#e8dcff','#ffd45a']),9,340);
 for(const f of G.E)if(!f.gate&&!f.dead)die(f,{kx:120});G.q=[];const v=(22+S.day*3)*CO(S.day);for(let i=0;i<16;i++)coin(R.x-rnd(0,40),R.z+rnd(-20,20),v/16);
 G.K.hp=G.K.max;banner('Portal broken!','Day '+S.day+' won');S.day++;S.mercy=0;if(S.tut<4)S.tut=4;save()}
function nextDay(){const ow=G.w;setDay();G.en=Math.min(KP.max,G.en+4);for(const k in G.cds)G.cds[k]=Math.min(G.cds[k],6);const nw=CAMPS.findIndex((c,i)=>c.day<=S.day&&!S.lv[i]);
 if(ow!==G.w){const f=$('fade');f.classList.remove('on');void f.offsetWidth;f.classList.add('on');GFX.dropPuffs();GFX.sky(G.W.sky,()=>{bgKey=''});GFX.need(sheets(G.w));SND.music('run',G.w,false)}else SND.music('run',G.w,false);bgKey='';
 if(nw>=0){S.lv[nw]=1;save();evolve({ci:nw,t:0,n:'New camp: '+CAMPS[nw].n,d:CAMPS[nw].d})}else{const p=Object.values(POW).find(p=>p.day===S.day);if(p)banner('New power: '+p.n,'Day '+S.day);else dayBanner()}dom()}
/* ===== what the player does ===== */
function train(i){if(state!=='play')return;SND.init();const c=CAMPS[i];if(!S.lv[i]){SND.fx('hit');return toast(c.n+' join you on day '+c.day+'.')}
 if(G.A.length-1>=KP.cap){SND.fx('hit');G.tent[i]=-.25;return num(CELL[i].x,CELL[i].y-CELL[i].h,'Army is full','#ffd9a0')}
 if(G.en<c.c){SND.fx('hit');G.tent[i]=-.25;G.noE=.4;return num(CELL[i].x,CELL[i].y-CELL[i].h,'Need energy','#9adcff')}
 G.en-=c.c;S.taps++;G.tent[i]=.3;SND.fx('pick');buzz(8);out(i);if(S.tut===0&&S.taps>=3)S.tut=1}
function out(i,n){const C=CELL[i],e=unit(i);e.x=C.x+4;e.z=(C.y-FY)/ZS+3;e.enter=1;e.ez=rnd(.12,.88)*ZD;e.ex=e.x+rnd(10,40);e.vh=170;e.h=.1;e.inv=1;G.ents.push(e);G.A.push(e);for(let k=0;k<5*PM;k++)part(e.x+rnd(-14,14),C.y-3,rnd(-70,70),rnd(-50,-10),rnd(.3,.6),rnd(9,17),'#fff0d0',-20);return e}
function upg(i){if(state!=='play'||!S.lv[i])return;const l=S.lv[i],c=cost(i,l);if(S.coins<c){SND.fx('hit');return toast('You need '+fmt(c-S.coins)+' more coins. Beat foes to get them.')}
 S.coins-=c;S.lv[i]++;if(S.tut===2)S.tut=3;save();SND.init();const t0=tier(l),t1=tier(l+1);for(const e of G.ents)if(e.ci===i&&!e.dead){dress(e);e.hp=e.max;e.fl=.2;spark(e.x,Y(e.z,30),RC[t1],t1>t0?10:4)}
 if(t1>t0)evolve({ci:i,t:t1,n:CAMPS[i].t[t1][0],d:'New look for your '+CAMPS[i].n+'!'});else{SND.fx('merge',Math.min(8,l%5*2));G.tent[i]=.3;num(CELL[i].x,CELL[i].y-CELL[i].h*.8,'Stronger!','#ffe14a',1)}dom()}
function upKeep(){if(state!=='play')return;const c=kcost(),k0=kst();if(S.coins<c){SND.fx('hit');return toast('You need '+fmt(c-S.coins)+' more coins. Beat foes to get them.')}S.coins-=c;S.keep++;save();const K=G.K,r=K.hp/K.max;K.max=KP.hp;K.hp=Math.min(K.max,K.max*(r+.3));ringFx(K.x,K.z,80,'#ffe14a',9,.5);dust(K.x,K.z,8);
 if(kst()>k0)evolve({keep:kst()+1,t:2+kst(),n:KEEPS[kst()],d:'More energy and a bigger army'});else{SND.fx('merge',6);num(K.x,Y(K.z,90*KS),'Stronger!','#ffe14a',1)}dom()}
let EV=null;function evolve(o){EV=Object.assign({T:0},o);state='evolve';SND.fx('grow');SND.fx('win');buzz([30,40,90]);const b=$('ev');b.children[0].textContent=o.n;b.children[1].textContent=o.d;show()}
function endEv(){if(!EV||EV.T<.9)return;EV=null;state='play';last=0;show();dom()}
function power(k){if(state!=='play'||G.cds[k]>0||S.day<POW[k].day||G.gone>0)return;G.cds[k]=POW[k].cd;SND.init();buzz(20);
 if(k==='rain'){let b=null,bn=-1;const L=G.E.filter(e=>e.x<PX+20);for(const e of L){const n=L.reduce((s,o)=>s+(hyp(o.x-e.x,(o.z-e.z)*1.4)<100?1:0),0)+(e.gate?-1:0)+(e.boss?3:0)-(e.x>PX-20&&!e.gate?.5:0);if(n>bn){bn=n;b=e}}b=b||G.R;SND.fx('arrow');SND.fx('swoop');const t=kst();for(let i=0;i<24+t*4;i++){const a=rnd(0,TAU),q=Math.sqrt(Math.random())*105;zone({x:b.x-(b.gate?20:0)+Math.cos(a)*q,z:cl(b.z+Math.sin(a)*q*.7,4,ZD-4),r:38,dl:.15+i*.045,m:.3,d:KP.tap*1.35,k:'arw',team:0,c2:RC[t+1]})}}
 if(k==='horn'){SND.fx('horn');SND.fx('grow');G.rage=8;shake(5);for(const e of G.A)if(!e.keep){e.hp=Math.min(e.max,e.hp+e.max*.5);ringFx(e.x,e.z,34,'#ffd45a',6,.45);spark(e.x,Y(e.z,30),'#ffe89a',5)}banner('Charge!','Your army is faster and stronger');S.lv.forEach((l,i)=>{if(l&&G.A.length-1<KP.cap&&i<4){G.tent[i]=.3;out(i)}})}
 if(k==='drag'){SND.fx('roar');G.ds={t:0,x:-vw/2-120,z:ZD*.45,n:0};shake(5)}}
function tapField(px,py){if(G.tapT>0||G.gone>0)return;G.tapT=.2;const x=(px-W/2)/U,y=(py-H/2)/U,z=cl((y-FY)/ZS,4,ZD-4);let b=null,bd=52;for(const e of G.E){const d=hyp(e.x-x,Y(e.z,e.h+e.ht*.45)-y)-(e.gate||e.boss?26:0);if(d<bd){bd=d;b=e}}const tx=b?b.x+(b.gate?-8:0):cl(x,KX+30,PX),tz=b?b.z:z,n=1+(kst()>=2)+(kst()>=4);
 for(let i=0;i<n;i++)G.lobs.push({x0:G.K.x+8*KS,y0:Y(G.K.z,KH()*KS*.8),x:tx+(i?rnd(-26,26):0),z:cl(tz+(i?rnd(-18,18):0),4,ZD-4),t:-i*.05,m:.32,b:i?null:b});SND.fx('arrow');if(S.tut===1&&S.taps>=3)S.tut=2}
const KH=()=>[130,108,150,160,176][kst()];
/* ===== damage ===== */
function hit(e,d,o){o=o||{};if(e.dead||e.born>.3||G.gone>0&&e.keep)return 0;if(e.gate&&e.lock){if(!o.q&&Math.random()<.3)num(e.x-10,Y(e.z,110),'Beat the boss first','#e0c8ff');return 1}
 if(e.shield&&o.arrow&&e.st!=='hit'&&Math.random()<(e.team?.55:.45)){SND.fx('clang');spark(e.x+e.face*10,Y(e.z,34),'#ffffff',4);return -1}
 if(e.st==='tired')d*=1.5;if(!e.team&&!e.keep&&G.rage>0)d*=.6;d*=rnd(.92,1.08);let cr=0;if(e.team&&Math.random()<.07){d*=2;cr=1}e.hp-=d;e.fl=.14;
 if(!e.boss&&!e.stat){e.kx+=(o.kx||0)*(e.armor?.25:1);if(o.up&&!e.armor&&!e.fly){e.vh=o.up;e.h=Math.max(e.h,.1);e.air=1}if(o.stun&&!e.armor){e.stun=Math.max(e.stun,.22);if(e.st==='wind'||e.st==='draw'){e.st='';e.a.swing=0;e.a.draw=0;e.cd=.4}}}
 const y=Y(e.z,e.h+e.ht*.55);if(e.team){if((o.heavy||cr)&&G.num.length<16||G.num.length<7)num(e.x-(e.gate?14:0),Y(e.z,e.h+e.ht)-4,fmt(Math.max(1,d)),cr?'#ffe14a':o.c||'#fff',cr||o.heavy);spark(e.x-(e.gate?16:0),y+(e.gate?rnd(-30,30):0),e.gate?'#d0a0ff':o.c||'#fff3c0',o.heavy?8:3)}
 if(!o.q)SND.fx(o.sword?'thud':'hit');
 if(e.keep){e.sq=.15;if(T-(G.kt||-9)>.8){G.kt=T;shake(3);SND.fx('crack');dust(e.x+20*KS,e.z,3)}if(e.hp<e.max*.3&&T-(G.kw||-9)>9){G.kw=T;banner('Your base is in danger!','');SND.fx('warn');buzz([50,50,50])}}
 if(e.hp<=0)die(e,o);return 1}
function coin(x,z,v){G.drops.push({x:cl(x,-vw/2+10,vw/2-10),z,h:20,vx:rnd(-90,90),vz:rnd(-50,50),vh:rnd(160,270),v,t:rnd(-.15,0)})}
function die(e,o){if(e.dead)return;if(e.gate)return breakPortal();e.dead=true;e.a.dead=true;if(e.keep)return lose();G.dying.push({e,t:0,vx:(e.team?1:-1)*rnd(40,110)*(e.boss?0:1),w:rnd(4,7)*(Math.random()<.5?-1:1)});if(!e.boss){e.vh=rnd(150,230);e.h=Math.max(e.h,.1)}
 if(!e.team)return;G.kills++;S.kills++;SND.fx('kill',Math.min(G.kills%12,11));const n=Math.min(5,1+(e.coin>>1));for(let i=0;i<n;i++)coin(e.x,e.z,e.coin*2.1*CO(G.day)/n);
 if(e.boss){G.boss=null;G.R.lock=false;slow=1.4;TS=.22;shake(14);buzz([80,50,160]);SND.fx('boom');SND.music('run',G.w,false);banner('Boss beaten!','Now break the portal');for(let i=0;i<4;i++){ringFx(e.x,e.z,90+i*60,G.W.fc,12,.5+i*.12);spark(e.x+rnd(-30,30),Y(e.z,rnd(20,90)),pick(['#ffd45a','#ff8a3a','#fff3c0']),12,320)}}}
function lose(){if(state!=='play')return;state='dying';S.mercy=(S.mercy||0)+1;slow=1.6;TS=.25;SND.fx('boom');SND.fx('lose');SND.music(false);shake(14);const K=G.K;for(let i=0;i<8;i++){spark(K.x+rnd(-40,40),Y(K.z,rnd(10,110)),pick(['#ffb46a','#fff3c0','#c9b8a0']),8,260);dust(K.x+rnd(-40,40),K.z,5)}save();const g=G;setTimeout(()=>{if(G===g)over()},1700)}
/* ===== thinking ===== */
const zOf=(t,e)=>t.stat?e.z:t.z,inX=(e)=>e.x>KX+20&&e.x<PX+6;
function go(e,tx,tz,sp,dt){const dx=tx-e.x,dz=tz-e.z,d=hyp(dx,dz);if(!e.team&&G.rage>0)sp*=1.35;if(d<4){e.a.walkT=0;e.mv=0;return d}const k=Math.min(1,sp*dt/d);e.x+=dx*k;e.z+=dz*k;e.a.walkT+=dt*sp/115;e.mv=1;return d}
function seek(e){let b=null,bd=1e9;for(const o of e.team?G.A:G.E){if(o.enter||o.born>0)continue;let d=Math.abs(o.x-e.x)+(o.stat?0:Math.abs(o.z-e.z)*1.4);if(o.stat)d+=e.team?20:150;if(o.gate&&o.lock)d+=400;if(o.taunt&&d<170)d*=.45;if(o.x<e.x-10===!e.team)d+=e.team?0:30;if(d<bd){bd=d;b=o}}return b}
function strike(a,reach,depth,d,o){let n=0;o.src=a;if(!a.team&&G.rage>0)d*=1.5;for(const t of a.team?G.A:G.E){if(t.enter)continue;const dx=(t.x-a.x)*a.face;if(dx>-14&&dx<reach+t.r&&(t.stat||Math.abs(t.z-a.z)<depth+t.r*.4)&&t.h<64&&hit(t,d,o)>0){n++;if(!a.bigs)break}}return n}
function shoot(e,t,d,sp,o){const tz=t.stat?e.z:t.z,dx=t.x-e.x,dz=tz-e.z,a=Math.atan2(dz,dx)+(o.da||0);G.sh.push(Object.assign({team:e.team,own:e,x:e.x+Math.cos(a)*16,z:e.z,h:34*e.s/.6,vx:Math.cos(a)*sp,vz:Math.sin(a)*sp,d,k:'arrow',t:1.5,pierce:0,hit:new Set,c:'#ff9a8a'},o))}
const AI={
melee(e,dt,t){const a=e.a;
 if(e.st==='wind'){e.t-=dt;a.swing=.0001;a.walkT=0;e.cast=e.pet?.3:0;if(e.t<=0){e.st='hit';e.t=0;e.sw=0;SND.fx('slash')}return}
 if(e.st==='hit'){e.t+=dt;const k=e.t/.2;a.swing=.0001+.2999*Math.min(1,k);if(!e.sw&&k>.45){e.sw=1;const T2=e.team?0:e.ti;strike(e,e.reach+10,24,e.d,{kx:e.face*(e.bigs?210:55),up:e.bigs?140:0,heavy:e.bigs,sword:1,stun:e.team===0,c:T2?RC[T2]:null});if(e.pet){ringFx(e.x+e.face*34,e.z,58,'#ffe0a0',9,.32);dust(e.x+e.face*34,e.z,8);shake(3);SND.fx('boom')}else{slashFx(e,0,e.reach+(e.bigs?26:14),e.team?'255,120,100':e.o.trail||'190,225,255');if(e.bigs){dust(e.x+e.face*30,e.z,4);shake(2)}}}if(k>1.7){e.st='';a.swing=0;e.cast=0;e.cd=e.cdT*rnd(.8,1.25)*(!e.team&&G.rage>0?.6:1)}return}
 if(e.st==='hop'){e.t-=dt;e.x+=e.hx*430*dt;e.z+=cl(e.hz-e.z,-1,1)*120*dt;if(Math.random()<.6)part(e.x,Y(e.z,e.h+30),0,0,.25,16,'#3a2a50');if(e.t<=0){e.st='wind';e.t=.1}return}
 if(!t){a.walkT=0;return}const tz=zOf(t,e),dx=t.x-e.x,dz=tz-e.z,sd=dx>0?1:-1;e.face=sd;
 if(Math.abs(dx)<e.reach+t.r+4&&Math.abs(dz)<18){a.walkT=0;e.mv=0;if(e.cd<=0){e.st='wind';e.t=e.wind}}
 else{if(e.hop&&e.cd<=0&&!t.stat&&Math.abs(dx)<210&&Math.abs(dx)>80){e.st='hop';e.t=(Math.abs(dx)-40)/430;e.hx=sd;e.hz=tz;e.vh=150;e.h=.1;SND.fx('dash');return}go(e,t.x-sd*(e.reach*.7+t.r),tz+(t.stat?0:e.zo),e.sp,dt)}},
bow(e,dt,t){const a=e.a;a.rec=Math.max(0,a.rec-dt);if(!t){a.draw=0;e.st='';a.walkT=0;return}const tz=zOf(t,e),dx=t.x-e.x,dz=tz-e.z,ad=Math.abs(dx);e.face=dx>0?1:-1;a.ang=Math.atan2(dz*ZS-(t.h-e.h)*.6,dx);
 if(e.st==='draw'){a.walkT=0;e.mv=0;e.t-=dt;a.draw=cl(1-e.t/e.wind,0,1);a.nock=1;if(e.t<=0){e.st='';a.draw=0;a.nock=0;a.rec=.18;e.cd=e.cdT*rnd(.85,1.2)*(!e.team&&G.rage>0?.5:1);if(e.team)shoot(e,t,e.d,250,{t:2.4});else{const n=e.ti>=6?3:e.ti>=3?2:1;for(let j=0;j<n;j++)shoot(e,t,e.d*(n>1?.75:1)*(G.rage>0?1.4:1),540,{da:(j-(n-1)/2)*.1,c:e.ti?RC[e.ti]:'#8fd0ff',pierce:e.ti>=2?1:0,boom:e.ti>=5})}SND.fx('arrow')}return}
 a.nock=e.cd<.5?1:0;const want=(e.team?205:portrait?165:210)+e.zo*2;if(ad>want+40||!inX(e))go(e,t.x-e.face*want,cl(t.stat?e.z:t.z+e.zo*4,8,ZD-8),e.sp,dt);else if(ad<60&&!t.stat&&(e.team?e.x<PX-20:e.x>KX+50))go(e,e.x-e.face*40,e.z,e.sp*.8,dt);else{a.walkT=0;e.mv=0;if(e.cd<=0){e.st='draw';e.t=e.wind}}},
pet(e,dt,t){if(e.st==='leap'){e.t-=dt;e.x+=e.lx*dt;e.z+=e.lz*dt;e.mv=1;if(!e.sw&&t&&!t.dead&&Math.abs(t.x-e.x)<t.r+e.r+8&&(t.stat||Math.abs(t.z-e.z)<20)){e.sw=1;hit(t,e.d*(!e.team&&G.rage>0?1.5:1),{kx:Math.sign(e.lx)*70,src:e,sword:1,stun:e.team===0,c:e.ti?RC[e.ti]:null});if(e.ti>=4){ringFx(t.x,t.z,50,RC[e.ti],7,.3);for(const o of G.E)if(o!==t&&hyp(o.x-t.x,o.z-t.z)<52)hit(o,e.d*.5,{q:1})}}if(e.t<=0&&e.h<=0){e.st='';e.cd=e.cdT*rnd(.8,1.3)}return}
 if(!t){e.mv=0;return}const tz=zOf(t,e),dx=t.x-e.x,dz=tz-e.z,d=hyp(dx,dz)||1;e.face=dx>0?1:-1;
 if(e.fly){const w=Math.sin(e.T*2.4)*.8;go(e,t.x-dz/d*30*w,tz+dx/d*30*w,e.sp,dt);if(d<t.r+e.r+8&&e.cd<=0){e.cd=1.1;hit(t,e.d,{src:e})}return}
 if(d<120&&e.cd<=0&&Math.abs(dz)<46){e.st='leap';e.t=.36;e.sw=0;e.lx=dx/d*310;e.lz=dz/d*310;e.vh=150;e.h=.1;SND.fx('dash')}else if(d>76||e.cd<=0)go(e,t.x-e.face*48,tz,e.sp,dt);else go(e,e.x-e.face*30,cl(e.z+(e.zo>0?24:-24),8,ZD-8),e.sp*.4,dt)},
golem(e,dt,t){e.mv=0;if(e.cast>0)e.cast-=dt;if(!t)return;const dx=t.x-e.x,ad=Math.abs(dx);e.face=dx>0?1:-1;if(ad>200||!inX(e)){go(e,t.x-e.face*150,zOf(t,e),e.sp,dt);return}
 if(e.cd<=0){e.cd=e.cdT*2.2;e.cast=.5;if(ad<74&&(t.stat||Math.abs(t.z-e.z)<40))zone({x:e.x+e.face*42,z:e.z,r:58,m:.7,d:e.d*1.2,k:'slam',up:150});else zone({x:t.x+rnd(-20,20),z:t.stat?e.z:t.z+rnd(-14,14),r:42,m:1,d:e.d,k:'rock',up:120});SND.fx('warn')}else if(ad>t.r+60)go(e,t.x,zOf(t,e),e.sp*.6,dt)},
mage(e,dt,t){if(e.cast>0)e.cast-=dt;if(!t)return;const dx=t.x-e.x,ad=Math.abs(dx);e.face=dx>0?1:-1;const want=(e.team?190:portrait?155:220)+e.zo*2;
 if(ad>want+40||!inX(e))go(e,t.x-e.face*want,cl(t.stat?e.z:t.z+e.zo*3,8,ZD-8),e.sp,dt);else{e.a.walkT=0;e.mv=0;if(e.cd<=0){e.cd=e.cdT*(e.team?2.2:1)*rnd(.9,1.1);e.cast=.6;if(e.team)zone({x:t.x,z:t.stat?e.z:t.z,r:46,m:1.05,d:e.d,k:'bolt',c:'192,122,255'});else{const n=e.ti>=5?3:e.ti>=2?2:1,L=G.E.filter(o=>o!==t&&!(o.gate&&o.lock));for(let j=0;j<n;j++){const o=j?pick(L)||t:t;zone({x:o.x,z:o.z,r:56+e.ti*3,dl:j*.12,m:.4,d:e.d*(G.rage>0?1.4:1),k:'bolt',team:0,c:GFX.rgb(RC[Math.max(2,e.ti)]),src:e})}}SND.fx('nova')}}},
boss(e,dt,t){const B=e.B;if(e.st==='pat')return runPat(e,dt);e.pt-=dt;e.cast=0;if(e.pt<=0&&t&&e.st===''&&inX(e)){e.st='pat';e.pk=B.p[e.pi++%B.p.length];e.t=0;e.pn=0;e.pt=e.hp<e.max*.5?2.2:3.2;e.face=t.x>e.x?1:-1;return}
 if(B.kind==='human')return AI.melee(e,dt,t);if(!t)return;const dx=t.x-e.x;e.face=dx>0?1:-1;const R=B.kind==='wiz'?150:B.kind==='dragon'?110:80;if(Math.abs(dx)>R+20||(!t.stat&&Math.abs(t.z-e.z)>50)||!inX(e))go(e,t.x-e.face*R,zOf(t,e),e.sp,dt);else{e.a.walkT=0;e.mv=0}}};
function think(e,dt){e.T+=dt;e.fl=Math.max(0,e.fl-dt);e.cd-=dt;if(e.stat){if(e.sq>0)e.sq-=dt;return}if(e.born>0){e.born-=dt;e.x-=95*dt;e.a.walkT+=dt;e.face=-1;e.mv=1;return}
 if(e.kx||e.kz){e.x+=e.kx*dt;e.z+=e.kz*dt;const f=Math.pow(.004,dt);e.kx*=f;e.kz*=f;if(Math.abs(e.kx)<3)e.kx=0;if(Math.abs(e.kz)<3)e.kz=0}
 if(!e.fly&&(e.h>0||e.vh>0)){e.vh-=640*dt;e.h+=e.vh*dt;if(e.h<=0){e.h=0;e.vh=0;if(e.air){e.air=0;dust(e.x,e.z,3);e.stun=Math.max(e.stun,.25)}}}
 if(e.enter){e.face=1;go(e,e.ex,e.ez,Math.max(170,e.sp*1.5),dt);if(e.z<=e.ez+6){e.enter=0;e.inv=0}return}
 if(e.stun>0){e.stun-=dt;e.a.walkT=0;e.mv=0;return}if(e.air)return;
 e.tt=(e.tt||0)-dt;if(e.tt<=0||!e.tg||e.tg.dead){e.tt=.3+Math.random()*.1;e.tg=seek(e)}AI[e.ai](e,dt,e.tg)}
/* ===== one step ===== */
function step(dt){T+=dt;G.t+=dt;G.minX=KX+46;G.maxX=PX+20;G.lock=(KX+PX)/2;const L=G.ents;G.A=[];G.E=[];for(const e of L)if(!e.dead)(e.team?G.E:G.A).push(e);
 G.en=Math.min(KP.max,G.en+KP.regen*dt*(G.day<3?1.15:1));if(G.noE>0)G.noE-=dt;G.tapT-=dt;if(G.rage>0)G.rage-=dt;for(const k in G.cds)if(S.day>=POW[k].day)G.cds[k]-=dt;for(let i=0;i<6;i++){const v=G.tent[i];G.tent[i]=v>0?Math.max(0,v-dt):Math.min(0,v+dt)}
 for(const e of L)if(!e.dead)think(e,dt);direct(dt);
 {const K=G.K;K.at=(K.at||1)-dt;if(K.at<=0&&!K.dead){let b=null,bd=vw*.62;for(const e of G.E)if(!e.gate&&!(e.born>0)){const d=e.x-K.x;if(d<bd){bd=d;b=e}}K.at=b?1.5-kst()*.2:.3;if(b)G.lobs.push({x0:K.x+8*KS,y0:Y(K.z,KH()*KS*.8),x:b.x,z:b.z,t:0,m:.36,b,auto:1})}}
 for(const l of G.lobs){l.t+=dt;if(l.b&&!l.b.dead){l.x+=(l.b.x-(l.b.gate?10:0)-l.x)*.2;l.z+=((l.b.stat?l.z:l.b.z)-l.z)*.2}if(l.t>=l.m){const D=KP.tap*(l.auto?.6:1);let n=0;for(const e of G.E){if(e.dead)continue;const dx=e.x-l.x,dz=e.gate?0:(e.z-l.z)*1.3;if(hyp(dx,dz)<30+e.r*.6){hit(e,D,{kx:50,stun:!l.auto,c:RC[kst()+1],q:n>0});if(l.auto&&++n>0)break}}ringFx(l.x,l.z,l.auto?18:36,l.auto?'#ffe0a0':RC[kst()+1],5,.22);if(!l.auto)spark(l.x,Y(l.z,14),'#ffe89a',5,200)}}G.lobs=G.lobs.filter(l=>l.t<l.m);
 if(G.ds){const d=G.ds;d.t+=dt;d.x+=vw*.42*dt;while(d.x+60>-vw/2+90+d.n*42&&d.n<30){const x=-vw/2+90+d.n*42;d.n++;if(x<KX+50||x>PX+20)continue;zone({x,z:ZD*.45+rnd(-14,14),r:64,m:.16,d:KP.tap*5,k:'fire',team:0,c:'255,190,70'})}if(d.x>vw/2+160)G.ds=null}
 for(let i=0;i<L.length;i++){const a=L[i];if(a.dead||a.stat||a.enter||a.h>8&&!a.fly)continue;for(let j=i+1;j<L.length;j++){const b=L[j];if(b.dead||b.stat||b.enter||b.h>8&&!b.fly)continue;const dx=a.x-b.x,dz=(a.z-b.z)*1.7,m=(a.r+b.r)*.86;if(dx>m||dx<-m||dz>m||dz<-m)continue;const d=hyp(dx,dz)||1;if(d<m){const q=(m-d)/d*.4,wa=a.boss?.08:b.boss?.92:.5;a.x+=dx*q*wa;a.z+=dz/1.7*q*wa;b.x-=dx*q*(1-wa);b.z-=dz/1.7*q*(1-wa)}}}
 for(const e of L)if(!e.stat&&!e.enter){e.z=cl(e.z,6,ZD-6);e.x=cl(e.x,KX+(e.team?34*KS+14:20),e.team?PX+30:PX-22)}
 G.ents=L.filter(e=>!e.dead);
 for(const s of G.sh){s.t-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;if(s.z<-10||s.z>ZD+20||s.x>vw/2+30||s.x<-vw/2-30)s.t=0;for(const t of s.team?G.A:G.E){if(s.hit.has(t)||t.dead||t.enter)continue;if(Math.abs(t.x-s.x)<t.r+8&&(t.stat||Math.abs(t.z-s.z)<16+t.r*.35)&&(t.h<70||t.boss)){s.hit.add(t);const r=hit(t,s.d,{arrow:s.k==='arrow',vx:s.vx,kx:Math.sign(s.vx)*30,c:s.team?null:s.c});
   if(s.boom&&r>0){ringFx(t.x,t.z,46,s.c,6,.25);for(const o of G.E)if(o!==t&&!o.dead&&hyp(o.x-t.x,(o.z-t.z)*1.5)<50)hit(o,s.d*.4,{q:1})}if(r<0||s.pierce--<=0){s.t=0;break}}}}G.sh=G.sh.filter(s=>s.t>0);
 for(const z of G.zones){if(z.dl>0){z.dl-=dt;continue}z.t+=dt;if(z.t>=z.m&&!z.done){z.done=1;if(z.k==='line')continue;const col=z.ice?'#9fe4ff':z.c?'rgb('+z.c+')':z.team?G.W.fc:'#fff';
   if(z.k==='arw'){G.dec.push({x:z.x,z:z.z,t:1.6,c:z.c2});spark(z.x,Y(z.z,4),z.c2,3,120)}else{SND.fx(z.k==='bolt'?'zap':'boom');shake(z.r>70?6:2.5);ringFx(z.x,z.z,z.r*1.1,col,8,.32);if(z.k==='bolt')zap(z.x,z.z,col);if(z.k==='fire')G.arcs.push({k:'flame',x:z.x,z:z.z,ice:z.ice,t:.5,m:.5});else dust(z.x,z.z,5)}
   for(const t of z.team?G.A:G.E){if(t.enter)continue;const dx=(t.x-z.x)/(z.r+t.r*.5),dz=t.stat?0:(t.z-z.z)/(z.r+t.r*.5);if(dx*dx+dz*dz<1&&(t.h<30||z.k==='arw'))hit(t,z.d,{up:z.up,kx:z.push||Math.sign(t.x-z.x)*60,c:z.team?null:z.c2||col.startsWith('#')&&col||'#fff0b0',q:1})}}}G.zones=G.zones.filter(z=>z.t<z.m+.05);
 fxStep(dt);if(G.gone>0&&G.dying.length>40)G.dying.length=40}
const CT={x:0,y:0};function coinStep(dt){for(const d of G.drops){d.t+=dt;if(d.t<0)continue;if(d.t<.5){d.vh-=640*dt;d.h+=d.vh*dt;if(d.h<0){d.h=0;d.vh*=-.4}d.x+=d.vx*dt;d.z=cl(d.z+d.vz*dt,4,ZD-4)}else{if(d.sx==null){d.sx=d.x;d.sy=Y(d.z,d.h);d.q=0}d.q+=dt*2.2;const q=Math.min(1,d.q);d.fx=mix(d.sx,CT.x,q*q);d.fy=mix(d.sy,CT.y,q)-Math.sin(q*Math.PI)*20;if(q>=1){d.done=1;G.cf+=d.v;const k=Math.floor(G.cf);G.cf-=k;S.coins+=k;SND.fx('coin')}}}G.drops=G.drops.filter(d=>!d.done)}
function fxStep(dt){coinStep(dt);for(const p of G.fx){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-3*dt;p.vy=p.vy*(1-3*dt)+p.g*dt}G.fx=G.fx.filter(p=>p.t>0);for(const n of G.num){n.t-=dt;n.y-=40*dt}G.num=G.num.filter(n=>n.t>0);for(const a of G.arcs)a.t-=dt;G.arcs=G.arcs.filter(a=>a.t>0);for(const d of G.dec)d.t-=dt;G.dec=G.dec.filter(d=>d.t>0);
 for(const d of G.dying){const e=d.e;d.t+=dt;e.T+=dt;e.fl=Math.max(0,e.fl-dt);e.x+=d.vx*dt;if(e.h>0||e.vh>0){e.vh-=640*dt;e.h+=e.vh*dt;if(e.h<=0){e.h=0;e.vh=0;d.vx*=.3;dust(e.x,e.z,3)}}e.a.rot=cl(e.a.rot+d.w*dt,-1.6,1.6);e.a.deadT=d.t}G.dying=G.dying.filter(d=>d.t<(d.e.boss?1.8:.8))}
