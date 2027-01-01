/* ===== save ===== */
const KEY='pedro-five-banners-1',S={v:1,coins:0,day:1,w:[1,1,0,0,0],l:[1,1,1,1,1],fort:1,kills:0,taps:0,tut:0,tl:0,last:0,stars:0,mercy:0,won:0,hd:false,snd:true,mus:true,shake:true};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
{const ok=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(v=>v>=0);if(!ok(S.w,5))S.w=[1,1,0,0,0];if(!ok(S.l,5))S.l=[1,1,1,1,1];S.l=S.l.map(v=>Math.max(1,v|0));S.w=S.w.map(v=>v|0);S.w[0]=Math.max(1,S.w[0]);S.w[1]=Math.max(1,S.w[1]);
 S.day=Math.max(1,S.day|0||1);S.fort=Math.max(1,S.fort|0||1);if(!(S.coins>=0))S.coins=0}
const save=()=>{S.last=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let toastT=0;function toast(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2600)}
let errN=0;addEventListener('error',()=>{if(errN++<2)toast('Something went wrong. Your progress is saved.')});
const buzz=n=>{try{if(S.shake&&navigator.vibrate)navigator.vibrate(n)}catch(e){}};
const fmt=n=>{n=Math.floor(n);return n<1e4?''+n:n<1e6?(n/1e3).toFixed(n<1e5?1:0)+'K':n<1e9?(n/1e6).toFixed(n<1e8?1:0)+'M':(n/1e9).toFixed(1)+'B'};
/* ===== numbers: change these to make the game easier or harder ===== */
/* TU: how tough the horde is (hm health, dm damage, hg and dg how fast they grow each battle), how many foes run straight for the gate (run), coins (co), how slowly fallen fighters return (rf) */
const TU={hm:3.6,dm:1.6,hg:1.17,dg:1.11,run:.3,co:1.17,rf:1.35,n0:34,n1:4.5,kc:1,wc:1.23,lc:1.25};
const UPS=1.06,tier=l=>cl(Math.floor((l-1)/5),0,6),pw=l=>Math.pow(1.1,l-1)*Math.pow(1.12,tier(l));
const cnt=i=>{const B=BAN[i],l=S.w[i];return l?Math.min(B.n1,B.n0+(l/3|0)):0};
const cost=(i,l)=>Math.round(BAN[i].u*Math.pow(TU.wc,l-1)/5)*5,lcost=(i,l)=>Math.round(BAN[i].u*1.7*Math.pow(TU.lc,l-1)/5)*5,ltier=l=>l>=12?2:l>=6?1:0;
const fst=()=>{let k=0;FLV.forEach((v,i)=>{if(S.fort>=v)k=i});return k},fcost=()=>Math.round(70*Math.pow(1.25,S.fort-1)/5)*5,fpw=()=>Math.pow(1.17,S.fort-1);
const ocd=i=>BAN[i].cd*Math.max(.6,1-.025*(S.l[i]-1)),opw=i=>1+.1*(S.l[i]-1),gateHp=()=>800*fpw(),rfT=lead=>(lead?11:6.5)*TU.rf*Math.max(.6,1-.02*(S.fort-1));
const wOf=d=>Math.floor((d-1)/5)%6,bossDay=d=>d%5===0,EH=d=>TU.hm*Math.pow(TU.hg,d-1)*(d===1?.6:d===2?.82:d===3?.92:1),ED=d=>TU.dm*Math.pow(TU.dg,d-1)*(d===1?.7:d===2?.88:d===3?.95:1),CO=d=>Math.pow(TU.co,d-1),hordeN=d=>Math.round(Math.min(110,TU.n0+d*TU.n1));
/* ===== the view: the wall runs along the back, the field is in front of it ===== */
const cv=$('cv'),X=cv.getContext('2d',{alpha:false});let W=0,H=0,DPR=1,Q=1,U=1,vw=700,vh=392,ZD=150,FY=0,portrait=false,ins=[0,0,0,0];
let WH=112,WS=.48,GX=-300,AX0=-260,AX1=60,SPX=380,BAR=80,RNG=430,TWS=.9;const ZS=.72,WZ=-5,LB=40;
const Y=(z,h)=>FY+z*ZS-(h||0),cam={x:0,sh:0};
function size(){W=innerWidth;H=innerHeight;portrait=H>W*1.05;const cap=Math.min(devicePixelRatio||1,3);DPR=Math.min(cap,Math.sqrt((S.hd?6e6:3.4e6)/(W*H)))*Q;cv.width=W*DPR|0;cv.height=H*DPR|0;X.imageSmoothingEnabled=true;
 const s=getComputedStyle($('safe'));ins=['paddingTop','paddingRight','paddingBottom','paddingLeft'].map(k=>parseFloat(s[k])||0);
 U=portrait?Math.min(W/400,H/700):Math.min(H/392,W/640);vw=W/U;vh=H/U;const px=1/U,top=(ins[0]+44)*px,zmax=portrait?330:250;BAR=(ins[2]+(portrait?92:84))*px;WH=portrait?126:100;const sk=portrait?60:80;
 let av=vh-top-BAR-sk-WH;if(av<96*ZS){WH=Math.max(72,WH-(96*ZS-av));av=vh-top-BAR-sk-WH}ZD=cl(av/ZS,80,zmax);FY=vh/2-BAR-ZD*ZS;WS=WH/232;TWS=portrait?.98:.9;
 GX=-vw/2+Math.max(ins[3]*px,4)+46*WS+2;AX0=portrait?GX+34:Math.max(GX+34,-vw/2+(ins[3]+96)*px);AX1=portrait?vw/2-26:AX0+Math.min(vw*.58,470);SPX=vw/2+26;RNG=portrait?300:440;
 if(G){G.K.x=GX;G.K.z=4;G.front=cl(G.front,GX+70,vw/2-60);for(const e of G.ents){if(e.stat)continue;if(e.wall&&!e.team){e.x=wslot(e);e.h=WH}else if(e.wall)e.h=WH;else{e.x=cl(e.x,GX+20,SPX+60);e.z=cl(e.z,6,ZD-6)}e.rx=null}}
 bgKey='';dom()}
/* ===== state ===== */
let state='load',T=0,G=null,TS=1,slow=0,hitstop=0,PM=1,bgKey='';
function mkStatic(team,o){const e=mk(team,'static',o);e.a.big=1;e.stat=1;return e}
/* what a warrior of a banner wears and how strong he is */
function dress(e){const B=BAN[e.bi],l=Math.max(1,S.w[e.bi]),t=tier(l),L=B.t[t][1],m=pw(l),r=e.max?e.hp/e.max:1;e.look=L.look||null;e.wiz=L.wiz||null;e.s=L.s*UPS;e.shield=!!B.shield;e.ht=(L.ht||84*L.s)*UPS;e.ti=t;e.max=B.hp*m;e.hp=e.max*r;e.d=B.dm*m;e.r=13;
 e.o={look:L.look,sword:B.ai!=='wbow',shield:!!B.shield,sw:'sw'+(B.big&&t<3?3:t),bow:L.bow||1,fl:RC[t],glow:t>1?RC[t]:null,sglow:t>1?RC[t]:null,trail:t?GFX.rgb(RC[t]):null,wind:20,player:B.k==='sh'&&t<2,ar:t?3:0}}
/* a leader: same face all game long, more armour and a better weapon as he levels up */
function dressL(e){const B=BAN[e.bi],D=B.lead,l=Math.max(1,S.l[e.bi]),t=ltier(l),m=pw(l)*(1+.12*t),r=e.max?e.hp/e.max:1;e.look=D.look||null;e.wiz=D.wiz?(t>1?'k':'a'):null;e.s=D.s*[1,1.05,1.1][t]*UPS;e.shield=!!B.shield;e.ht=(D.wiz?118:84)*e.s;e.ti=[1,3,5][t]+(l>=18?1:0);e.lt=t;e.max=D.hp*m;e.hp=e.max*r;e.d=D.dm*m;e.r=16;
 e.o={look:D.look,sword:B.ai!=='wbow',shield:!!B.shield,sw:'sw'+Math.min(6,(D.big?2:1)+(l/3|0)),bow:D.bow?D.bow[t]:1,fl:B.col,glow:t?B.col:null,sglow:B.col,trail:GFX.rgb(B.col),wind:40,player:1,ar:Math.min(10,l-1)}}
function soldier(bi,slot){const B=BAN[bi],e=mk(0,B.k,{bi,slot,ai:B.ai,sp:B.sp*rnd(.94,1.06),wind:B.wind||.25,cdT:B.cdT,reach:B.reach||32,bigs:B.big,taunt:B.taunt,hop:B.hop,ally:1,wall:B.k==='ar'?1:0});e.max=0;dress(e);e.hp=e.max;e.cd=rnd(.3,1.2);return e}
function leader(bi){const B=BAN[bi],D=B.lead,e=mk(0,B.k,{bi,slot:-1,lead:1,hero:1,ai:B.ai,sp:(D.sp||B.sp)*1.08,wind:D.wind||B.wind||.25,cdT:D.cdT,reach:D.reach||38,bigs:D.big,taunt:B.taunt,armor:1,ally:1,wall:B.k==='ar'?1:0});e.max=0;dressL(e);e.hp=e.max;e.cd=rnd(.3,.9);return e}
/* places on the wall and in the battle line */
function wslot(e){const n=cnt(0)+1,mid=1,p=e.lead?mid:e.slot<mid?e.slot:e.slot+1,sp=Math.min(44,(AX1-AX0)/n);return AX0+(p+.5)*sp+(hash(e.slot+3,7)-.5)*5}
const ROW={sh:0,bz:-30,nj:-12,mg:-112},LZ={sh:.5,bz:.27,nj:.8,mg:.55};
function slot(e){const k=BAN[e.bi].k,n=Math.max(1,cnt(e.bi)),sw=G.sw>0&&k==='sh';let x=G.front+(ROW[k]||0)*(portrait?.7:1),z;
 if(e.lead){x+=k==='mg'?-8:12;z=ZD*LZ[k]}else{const f=(e.slot+.5)/n;z=ZD*(k==='sh'?.08+.84*f:k==='bz'?.14+.72*f:k==='nj'?(e.slot%2?.05+.09*(e.slot>>1):.95-.09*(e.slot>>1)):.26+.5*f);x+=sw?16:e.zo*1.3}
 return[cl(x,GX+36,vw/2-36),cl(z,6,ZD-6)]}
function form(e,dt){const a=e.a;a.draw=0;a.nock=0;e.cast=0;const[x,z]=slot(e),d=hyp(x-e.x,z-e.z);if(d>9||e.fm&&d>4){e.fm=1;e.face=Math.abs(x-e.x)>12?(x>e.x?1:-1):1;go(e,x,z,e.sp*(d>60?1:.6),dt)}else{e.fm=0;e.mv=0;e.face=1}}
function addUnit(e,now){if(e.lead)G.L[e.bi]=e;if(e.wall){e.x=wslot(e);e.z=WZ;e.h=WH;if(!now){e.vh=150;spark(e.x,Y(WZ,WH+20),'#fff0d0',5,120)}}else if(now){const[x,z]=slot(e);e.x=x;e.z=z}else{e.x=GX+rnd(-2,10);e.z=rnd(8,22);e.enter=1;dust(e.x,e.z,5)}G.ents.push(e);return e}
function placeArmy(){G.L=[null,null,null,null,null];for(let i=0;i<5;i++)if(S.w[i]){const n=cnt(i);for(let j=0;j<n;j++)addUnit(soldier(i,j),1);addUnit(leader(i),1)}}
const alive=i=>{let n=0;for(const e of G.ents)if(e.bi===i&&!e.dead&&!e.team)n++;return n},wallN=()=>{let n=0;for(const e of G.A)if(e.wall&&!e.dead)n++;return n};
/* the battle line moves forward when you win ground and back when foes break through */
function frontStep(dt){let near=1e9,n=0;for(const f of G.E)if(!f.wall&&!f.clb&&f.h<50&&f.x<SPX-20){near=Math.min(near,f.x);n++}let A=0;for(const e of G.A)if(!e.stat&&!e.wall)A++;
 const w=vw/2-GX,home=GX+w*(portrait?.36:.4),max=GX+w*(portrait?.5:.56),min=GX+(portrait?64:92);let v=0;if(near<G.front-30)v=-58;else if(A>2&&near>G.front+96&&G.front<max)v=n<3?26:16;else if(!n&&G.front>home)v=-20;G.front=cl(G.front+v*dt,min,max)}
function combo(){G.cb=(G.cbT>0?G.cb:0)+1;G.cbT=2.4;const w={15:'Great!',30:'Amazing!',50:'Unstoppable!',80:'LEGENDARY!'}[G.cb];if(w){num(0,FY-WH-(portrait?80:14),w,'#ffe14a',1);const q=G.num[G.num.length-1];q.b=2.1;q.t=1.1;SND.fx('merge',G.cb/10|0);for(let i=0;i<5;i++)if(G.cds[i]>0)G.cds[i]=Math.max(0,G.cds[i]-1.5)}}
function cine(x,y,z,t){if(!S.shake)return;G.cam={x,y,z,t,m:t}}
/* ===== a battle ===== */
function setDay(){const d=S.day;G.day=d;G.w=wOf(d);G.W=WORLDS[G.w];const k=Math.pow(.86,Math.min(5,S.mercy||0));G.hm=EH(d)*k;G.dm=ED(d)*k;G.total=G.left=hordeN(d);G.cap=Math.min(34,17+d);G.sg=0;G.warn=0;G.dt=0;G.nx=d===1?3.2:2;G.ladT=d<3?1e9:rnd(14,22);G.bossIn=0;G.bossDead=0;G.stall=0;
 G.K.max=G.K.hp=gateHp();G.front=GX+(vw/2-GX)*.4;GFX.tint=G.W.tint}
function blank(){const K=mkStatic(0,{keep:1,hp:1,r:26,ht:70,ai:'keep',x:GX,z:4});return{K,ents:[K],A:[],E:[],L:[],sh:[],zones:[],fx:[],num:[],arcs:[],drops:[],dying:[],dec:[],lobs:[],ups:[],lad:[],rq:[],cds:[0,0,0,0,0],t:0,dt:9,kills:0,boss:null,tapT:0,tapN:0,cb:0,cbT:0,cam:null,lock:0,minX:0,maxX:0,cf:0,sw:0,flash:0,aim:null,vol:null,storm:null,won:0,onW:0,front:0,earn:0,downs:0}}
const BASE=['hero','icons','foes','foes2','pets3','fly','swords','props','wz','keeps','wall','siege','coin','puff1_a','puff1_l','puff2_a','puff2_l'];
function sheets(w){const b=WORLDS[w].boss;return[...BASE,...(b==='frost'?['mo_frost']:b==='magma'?['mo_magma']:b==='dragon'?['dr_red']:[])]}
function start(){SND.init();G=blank();size();setDay();const begin=()=>{placeArmy();state='play';TS=1;slow=0;last=0;show();dom();G.cds=[2,4,3,3,4];banner('Battle '+G.day,bossDay(G.day)?'A boss leads the horde':G.day===1?'Hold the gate!':G.W.n);SND.music('run',G.w,false);SND.fx('horn')};GFX.sky(G.W.sky);GFX.need(sheets(G.w),begin)}
function banner(a,b){const e=$('ban');e.children[0].textContent=a;e.children[1].textContent=b||'';e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
const wpick=l=>{let s=l.reduce((a,b)=>a+b[2],0)*Math.random();for(const q of l)if((s-=q[2])<=0)return q;return l[0]};
function foe(type,v,x,z){const f=FO[type],hum=f.ai==='melee'||f.ai==='bow'||f.ai==='ladder',e=mk(1,type,{ai:f.ai,hp:f.hp*G.hm,d:f.d*G.dm,sp:f.sp*rnd(.9,1.1),s:(f.s||.66)*UPS,r:f.r||14,reach:f.reach||32,wind:f.wind||.42,cdT:f.cd||1.5,armor:f.armor,shield:f.shield,bigs:f.big,hop:f.hop,fly:f.fly,tk:f.tk,coin:f.coin,siege:f.siege,x,z,look:hum?v:null,pet:f.ai==='pet'||f.ai==='golem'||f.ai==='sky'?v:null,wiz:f.ai==='mage'?v:null});
 if(f.ht)e.ht=f.ht*UPS;if(e.fly)e.h=type==='bat'?rnd(76,100):18;if(e.ai==='bow')e.pw=Math.random()<.45;if((type==='bandit'||type==='wolf'||type==='ninja')&&G.day>1&&Math.random()<TU.run*Math.min(1,G.day/4)){e.run=1;e.sp*=1.25;e.max=e.hp*=1.6;if(!G.runT){G.runT=1;if(S.tut<5){S.tut=Math.max(S.tut,3);G.runHint=7}}}
 if(G.day>3&&Math.random()<.05&&hum&&type!=='ladder'){e.gold=1;e.s*=1.22;e.ht*=1.22;e.max=e.hp*=3;e.d*=1.35;e.coin*=5;e.a.big=e.s}G.ents.push(e);return e}
function spawn(f){const s=(G.day-1)%5,R=G.W.e.filter(r=>r[3]<=s||G.day>30),r=f||wpick(R),e=foe(r[0],r[1],SPX+rnd(0,50),cl(ZD*.5+rnd(-1,1)*ZD*.45,8,ZD-8));e.cd=.6;e.cnt=1;G.left--;return FO[r[0]].cost}
function direct(dt){if(G.won>0){G.won+=dt;if(G.won>3.3&&state==='play')result(true);return}frontStep(dt);G.dt+=dt;let n=0;for(const f of G.E)if(!f.dead)n++;G.nx-=dt;
 if(G.left>0&&G.nx<=0&&n<G.cap){const c=spawn(),ease=G.day===1?1.5:G.day===2?1.2:1;G.nx=Math.max(.42,(1.55-Math.min(.7,G.dt/70)-Math.min(.4,G.day*.03))*ease*Math.sqrt(c)/1.1)}
 /* three times in a battle the horde charges */
 const done=1-G.left/G.total;if(G.left>3&&G.sg<3&&!G.warn&&done>=[.2,.48,.76][G.sg]){G.warn=2.6;banner('The horde charges!','Use your banners');SND.fx('warn')}
 if(G.warn>0&&(G.warn-=dt)<=0){G.warn=0;G.sg++;SND.fx('horn');shake(4);let b=4+G.sg*2+Math.min(14,G.day*.9);for(let i=0;i<14&&b>0&&G.left>0;i++)b-=spawn()}
 /* ladder teams try to get on the wall */
 if(G.left>0&&(G.ladT-=dt)<=0){G.ladT=rnd(24,36)-Math.min(8,G.day*.3);if(G.lad.filter(l=>l.st==='up').length<2&&wallN()>1){const e=foe('ladder','orc3',SPX+20,rnd(12,40));e.lad=1;e.extra=1;e.lx=rnd(AX0+30,Math.min(AX1,AX0+44*(cnt(0)+1))-10)}}
 if(bossDay(G.day)&&!G.bossIn&&done>=.55){G.bossIn=1;bossIn()}
 if(G.day>=4&&!bossDay(G.day)&&G.left>2&&(G.ramN|0)<(G.day>15?2:1)&&done>=(G.ramN?.78:.4)){G.ramN=(G.ramN|0)+1;ramIn()}
 if(G.left<=0){if(n===0&&(!bossDay(G.day)||G.bossDead))return win();if((G.stall+=dt)>40)for(const f of G.E)if(!f.boss)hit(f,f.max*.3*dt,{q:1})}}
function bossIn(){const B=BOSS[G.W.boss],e=mk(1,'boss',{ai:'boss',B,boss:1,extra:1,hp:B.hp*G.hm*(1.2-Math.min(.3,G.day*.012)),d:B.d*G.dm,sp:B.sp||54,s:B.s,r:B.r||20,reach:50,wind:.5,cdT:1.5,armor:1,bigs:1,x:SPX+30,z:ZD/2,pt:3.4,pi:0,coin:40,look:B.kind==='human'?B.look:null,o:{sw:'sw5',sglow:'#ff5a3a',trail:'255,120,90'}});e.ht=B.ht;G.boss=e;G.ents.push(e);shake(9);buzz([60,40,60]);banner(B.n,'Boss!');SND.fx('roar');SND.music('run',G.w,true);slow=1.1;TS=.35;cine(vw/2-90,Y(ZD/2,60),1.2,1.7)}
function ramIn(){const e=mk(1,'ram',{ai:'ram',ram:1,extra:1,hp:36*13*G.hm,d:0,sp:27,s:.8,r:30,armor:1,siege:1,coin:30,x:SPX+70,z:cl(ZD*.3,18,50),sw:0});e.ht=60;G.ents.push(e);banner('A battering ram!','Break it before it gets to the gate');SND.fx('warn');SND.fx('horn');shake(5);for(let i=0;i<2&&G.left>0;i++)spawn(G.W.e[0])}
function win(){if(G.won>0)return;G.won=.01;slow=1.2;TS=.3;shake(8);buzz([60,40,120]);SND.fx('win');SND.fx('cheer');SND.music(false);const hp=cl(G.K.hp/G.K.max,0,1),st=hp>.8&&G.downs<3?3:hp>.4&&G.downs<6?2:1,v=Math.round((20+S.day*3)*CO(S.day)*(1+.35*(st-1)));
 G.stars=st;G.bonus=v;G.wonDay=S.day;S.coins+=v;S.stars+=st;S.won++;S.day++;S.mercy=0;G.newB=[];BAN.forEach((B,i)=>{if(!S.w[i]&&B.open<=S.day){S.w[i]=1;G.newB.push(i)}});if(S.tut<3)S.tut=3;save();
 banner('Victory!','The gate holds');for(const l of G.lad)if(l.st==='up'){l.st='fall';l.t=0}for(const e of G.A)if(!e.stat){e.cheer=rnd(.05,.6);e.st='';e.chg=null;e.a.ap=0}G.vol=null;G.storm=null;G.zones=G.zones.filter(z=>!z.team)}
function lose(){if(state!=='play')return;state='dying';S.mercy=(S.mercy||0)+1;slow=1.6;TS=.25;SND.fx('boom');SND.fx('lose');SND.music(false);shake(14);buzz([100,60,200]);const K=G.K;for(let i=0;i<9;i++){spark(K.x+rnd(-20,40),Y(K.z,rnd(6,60)),pick(['#ffb46a','#fff3c0','#c9b8a0']),8,260);dust(K.x+rnd(0,50),rnd(6,30),5)}save();const g=G;setTimeout(()=>{if(G===g)result(false)},1800)}
/* ===== the five orders ===== */
function cluster(){let b=null,bn=-1;const L=G.E.filter(e=>!e.dead&&e.x<SPX-20&&!e.wall);for(const e of L){let n=e.boss?3:0;for(const o of L)if(hyp(o.x-e.x,(o.z-e.z)*1.4)<100)n++;if(n>bn){bn=n;b=e}}return b}
function order(i){if(state!=='play'||G.won>0)return;SND.init();const B=BAN[i],L=G.L[i];if(!S.w[i])return toast(B.L+' joins you after battle '+(B.open-1)+'.');if(G.cds[i]>0)return;if(!L||L.dead){SND.fx('hit');return}
 G.cds[i]=ocd(i);S.taps++;buzz(20);const p=opw(i);num(L.x,Y(L.z,L.h+L.ht)-26,B.ord+'!',B.col,1);G.num[G.num.length-1].b=1.5;ringFx(L.x,Math.max(0,L.z),70,B.col,9,.4);
 if(B.k==='ar'){G.vol={t:0,p};if(S.tut===0)S.tut=1}
 else if(B.k==='sh'){G.sw=5.5+.25*Math.min(14,S.l[1]-1);SND.fx('clang');SND.fx('boom');shake(6);for(const e of G.A)if(e.bi===1&&!e.dead){e.hp=Math.min(e.max,e.hp+e.max*.35);e.bk=1;ringFx(e.x,e.z,36,'#8fc4ff',7,.4)}
  for(const f of G.E)if(!f.wall&&!f.clb&&!f.dead&&f.h<50&&f.x<G.front+130&&f.x>G.front-70)hit(f,L.d*.9*p,{kx:300,up:f.armor?0:110,heavy:1,stun:.7,c:'#8fc4ff',src:L});ringFx(G.front+30,ZD/2,170,'#8fc4ff',10,.5);if(S.tut===2)S.tut=3}
 else if(B.k==='bz'){for(const e of G.A)if(e.bi===2&&!e.dead&&!e.enter){e.chg={t:0,hit:new Set,p};e.st='';e.stun=0;e.a.ap=0}SND.fx('horn');SND.fx('roar')}
 else if(B.k==='nj'){for(const e of G.A)if(e.bi===3&&!e.dead&&!e.enter){e.amb={t:rnd(0,.08),n:0,x0:e.x,z0:e.z,p,max:e.lead?6:3};e.st='';e.stun=0;smoke(e)}SND.fx('dash');SND.fx('nova')}
 else{G.storm={t:0,n:0,p,max:6+2*ltier(S.l[4])+cnt(4)};for(const e of G.A)if(e.bi===4&&!e.dead)e.cast=1.4;SND.fx('thunder');G.flash=.5;shake(5)}}
const smoke=e=>{for(let k=0;k<7*PM;k++)part(e.x+rnd(-10,10),Y(e.z,e.h+rnd(6,50)),rnd(-40,40),rnd(-50,-10),rnd(.3,.55),rnd(14,24),'#5a3a8a',-30)};
function volStep(dt){const v=G.vol;if(!v)return;const t0=v.t;v.t+=dt;const AR=G.A.filter(e=>e.bi===0&&e.wall&&!e.dead);
 for(const e of AR){e.vol=1;e.st='';e.face=1;const a=e.a;a.ang+=(-.72-a.ang)*Math.min(1,dt*12);a.nock=v.t<.56?1:0;a.draw=v.t<.56?cl(v.t/.46,0,1):0}
 if(t0<.56&&v.t>=.56){const b=cluster(),L=G.E.filter(e=>!e.dead&&e.x<SPX-10&&!e.wall&&!e.clb),cx=b?b.x:G.front+150,cz=b?b.z:ZD/2;let k=0;
  for(const e of AR){const t=e.ti||0,n=e.lead?5+e.lt*2:2+(t>=2)+(t>=5),col=e.lead?'#ffd45a':RC[Math.max(1,t)];e.a.rec=.2;e.cd=.5+rnd(0,.3);
   for(let j=0;j<n;j++){let x,z;if(L.length&&Math.random()<.62){const f=pick(L);x=f.x+rnd(-16,16)-(f.mv?16:0);z=f.z+rnd(-10,10)}else{const a=rnd(0,TAU),q=Math.sqrt(Math.random());x=cx+Math.cos(a)*q*130;z=cz+Math.sin(a)*q*ZD*.42}
    zone({x:cl(x,GX+40,vw/2-8),z:cl(z,4,ZD-4),r:e.lead?44:34,dl:.42+rnd(0,.5)+(j>2?.25:0),m:.3,d:e.d*(e.lead?1.5:1.35)*v.p,k:'arw',team:0,c2:col,boom:e.lead});
    G.ups.push({x:e.x+14,y:Y(e.z,e.h+e.ht*.72),vx:rnd(250,430),vy:rnd(-660,-480),t:-j*.03-k*.012,c:col})}k++}
  SND.fx('volley');SND.fx('swoop');shake(3);buzz(20)}
 if(v.t>1.05){G.vol=null;for(const e of AR){e.vol=0;e.cd=Math.min(e.cd,.6)}}}
function chargeStep(e,dt){const c=e.chg,a=e.a;c.t+=dt;e.face=1;
 if(c.t<.2){a.am=0;a.ap=cl(c.t/.2,0,.99);e.x-=30*dt;e.mv=0;return}
 if(c.t<.74){e.x=Math.min(vw/2-46,e.x+540*dt);a.ap=1.45;a.walkT+=dt*4;e.mv=1;if(Math.random()<.7)part(e.x-18,Y(e.z,rnd(8,60)),-60,0,.3,20,'#ffb46a');if(Math.random()<.5)dust(e.x-10,e.z,1);
  for(const f of G.E)if(!c.hit.has(f)&&!f.dead&&!f.wall&&f.h<60&&Math.abs(f.x-e.x)<f.r+e.r+18&&Math.abs(f.z-e.z)<32){c.hit.add(f);hit(f,e.d*(e.lead?2.1:1.9)*c.p,{kx:280,up:f.armor?0:180,heavy:1,sword:1,src:e,c:'#ffb46a'})}return}
 if(!c.end){c.end=1;SND.fx('slash3');slashFx(e,0,e.reach+30,'255,170,90');ringFx(e.x+30,e.z,60,'#ffb46a',8,.3);dust(e.x+20,e.z,6);shake(3);for(const f of G.E)if(!f.dead&&!f.wall&&f.h<60&&hyp(f.x-e.x-20,(f.z-e.z)*1.3)<70+f.r)hit(f,e.d*1.3*c.p,{kx:Math.sign(f.x-e.x)*160,up:f.armor?0:120,heavy:1,sword:1,src:e,q:1})}
 a.ap=2+Math.min(1,(c.t-.74)/.25);if(c.t>1){e.chg=null;a.ap=0;e.inv=2.2;e.cd=.25;e.tt=0}}
function ambushStep(e,dt){const m=e.amb,a=e.a;m.t+=dt;
 if(m.t>=.16+m.n*.15){const L=G.E.filter(f=>!f.dead&&f.x<SPX-24&&!(f.fly&&f.h>60)&&f.cl!=='up');let f=null;
  if(m.n<m.max&&L.length){const R=L.filter(f=>f.ai==='bow'||f.ai==='mage'||f.lad||f.wall);f=R.length&&Math.random()<.75?pick(R):m.n%2?pick(L):L.reduce((a,b)=>b.x>a.x?b:a)}
  if(!f){smoke(e);e.x=m.x0;e.z=m.z0;e.h=0;e.wall=0;e.rx=e.x;e.rz=e.z;e.face=1;e.amb=null;a.ap=0;e.cd=.3;e.inv=1.2;e.tt=0;smoke(e);return}
  e.gh=e.gh||[];e.gh.push({x:e.x,z:e.z,f:e.face,t:.3});const s=Math.random()<.5?-1:1;e.wall=f.wall?1:0;e.h=f.wall?WH:0;e.x=cl(f.x+s*28,GX+40,vw/2-20);e.z=f.wall?WZ:cl(f.z+1,6,ZD-6);e.rx=e.x;e.rz=e.z;e.face=-s;e.fv=-s;a.am=m.n%3;a.ap=1.1;m.n++;
  hit(f,e.d*(e.lead?2.6:2.2)*m.p,{sword:1,heavy:1,c:'#c9a0ff',stun:1,src:e});shake(2);SND.fx('slash3')}
 a.ap=m.n?Math.min(2.2,a.ap+dt*9):0}
function zapAt(x,y,c){const p=[[x+rnd(-50,50),y-340]];for(let i=1;i<7;i++)p.push([mix(p[0][0],x,i/7)+rnd(-14,14),mix(p[0][1],y,i/7)]);p.push([x,y]);G.arcs.push({k:'zap',p,c,t:.24,m:.24})}
function stormStep(dt){const s=G.storm;if(!s)return;s.t+=dt;const L4=G.L[4],D=(L4?L4.d:BAN[4].lead.dm*pw(S.l[4]))*1.25*s.p;
 while(s.n<s.max&&s.t>.25+s.n*.13){s.n++;const L=G.E.filter(f=>!f.dead&&f.x<SPX-10);if(!L.length)break;const B=L.filter(f=>f.boss),f=B.length&&s.n%3===0?B[0]:pick(L);
  if(f.wall||f.h>40||f.cl==='up'){zapAt(f.x,Y(f.z,f.h+f.ht*.5),'#9adcff');hit(f,D,{c:'#9adcff',stun:.5,q:1});SND.fx('zap')}else zone({x:f.x+(f.mv?-8:0),z:f.z,r:54,m:.16,d:D,k:'bolt',team:0,c:'150,205,255',stun:.5});G.flash=Math.max(G.flash,.25)}
 if(s.n>=s.max&&s.t>.6+s.max*.13)G.storm=null}
/* tap the field and the archers nearest to the spot shoot it. Tap a ladder and it falls */
function topple(l){l.st='fall';l.t=0;l.n=0;SND.fx('wood');SND.fx('thud');buzz(25);shake(4);num(l.x+20,Y(8)-WH-14,'Ladder down!','#ffe14a',1);for(const e of G.E)if(e.clb===l){const up=e.cl==='up';e.clb=null;e.cl='';if(up){e.air=1;e.vh=60;e.kx=130;e.fallD=1}}for(let i=0;i<4;i++)coin(l.x+30,10,1.5*CO(G.day));if(S.tl<2){S.tl=2;save()}}
function tapField(px,py){if(G.won>0)return;const x=(px-W/2)/U,y=(py-H/2)/U;for(const l of G.lad)if(l.st==='up'&&Math.abs(x-(l.x+LB*.5))<36&&y>Y(8)-WH-26&&y<Y(8)+18)return topple(l);
 if(G.tapT>0)return;G.tapT=.15;let b=null,bd=56;for(const e of G.E){if(e.dead||e.x>SPX-20)continue;const d=hyp(e.x-x,Y(e.z,e.h+e.ht*.45)-y)-(e.boss?26:0);if(d<bd){bd=d;b=e}}
 const AR=G.A.filter(e=>e.bi===0&&e.wall&&!e.dead&&!e.vol&&!(e.stun>0));if(!AR.length){SND.fx('hit');return}G.tapN++;if(S.tut===1&&G.tapN>=3)S.tut=2;
 const tx=b?b.x:cl(x,GX+30,vw/2-6),tz=b?(b.wall?WZ:b.z):cl((y-FY)/ZS,4,ZD-4),th=b?b.h+b.ht*.45:0;G.aim={x:tx,z:tz,h:th,b,t:1.6};if(b)for(const e of AR){e.tg=b;e.tt=1.6}
 const R=AR.filter(e=>e.cd<e.cdT*.45).sort((p,q)=>Math.abs(p.x-tx)-Math.abs(q.x-tx)).slice(0,3);if(!R.length){SND.fx('ui');return}
 R.forEach((e,i)=>{const a=e.a;a.rec=.2;a.draw=0;a.nock=0;e.st='';e.cd=e.cdT;e.face=tx<e.x-8?-1:1;a.ang=Math.atan2(Y(tz,th)-Y(e.z,e.h+e.ht*.7),Math.abs(tx-e.x)+1);
  G.lobs.push({x0:e.x+12*e.face,y0:Y(e.z,e.h+e.ht*.7),x:tx+(i?rnd(-12,12):0),z:cl(tz+(i?rnd(-8,8):0),WZ,ZD-4),hh:th,t:-i*.04,m:.22+Math.abs(tx-e.x)*.0004,b,d:e.d*1.4,c:e.lead?'#ffd45a':RC[Math.max(1,e.ti)]})});SND.fx('arrow')}
/* ===== damage ===== */
function hit(e,d,o){o=o||{};if(e.dead||e.amb||G.won>0&&!e.team)return 0;
 if(e.shield&&o.arrow&&e.st!=='hit'&&(G.sw>0&&!e.team||Math.random()<(e.team?.5:.45))){SND.fx('clang');e.bk=1;spark(e.x+e.face*10,Y(e.z,e.h+34),'#ffffff',4);return -1}
 if(e.st==='tired')d*=1.5;if(!e.team){if(e.stat){if(G.sw>0)d*=.5}else{if(G.sw>0&&e.bi===1)d*=.22;if(e.chg)d*=.3;if(e.inv>0)d*=.5}}
 d*=rnd(.92,1.08);let cr=0;if(e.team&&!o.q&&Math.random()<.07){d*=2;cr=1}e.hp-=d;e.fl=.14;e.hr=Math.min(1,(e.hr||0)+(o.heavy?1:.6));
 if(o.sword||o.heavy){const z=o.heavy?.07:.04;if(!e.stat&&!e.boss&&!e.hero&&!(e.hs>0))e.hs=z;if(o.src&&!o.src.chg&&!o.src.amb)o.src.hs=z;if(o.heavy&&o.src&&o.src.lead&&hitstop<=0)hitstop=.03}
 if(!e.boss&&!e.stat&&!e.ram){if(e.wall||e.clb)e.kx+=(o.kx||0)*.12;else{e.kx+=(o.kx||0)*(e.armor?.25:1);if(o.up&&!e.armor&&!e.fly){e.vh=o.up;e.h=Math.max(e.h,.1);e.air=1}}if(o.fz){e.stun=Math.max(e.stun,o.fz);e.ice=o.fz}if(o.stun&&!e.armor){e.stun=Math.max(e.stun,o.stun>=1?.22:o.stun);if(e.st==='wind'||e.st==='draw'){e.st='';e.a.swing=0;e.a.draw=0;e.a.ap=0;e.cd=.4}}}
 const y=Y(e.z,e.h+e.ht*.55);if(e.team){if((o.heavy||cr)&&G.num.length<16||G.num.length<7)num(e.x,Y(e.z,e.h+e.ht)-4,fmt(Math.max(1,d)),cr?'#ffe14a':o.c||'#fff',cr||o.heavy);if((o.sword||o.heavy)&&G.arcs.length<46)G.arcs.push({k:'imp',x:e.x-e.r*.4*(o.src?o.src.face:1),y:y+rnd(-6,6),r:o.heavy||cr?40:24,c:o.c||'#ffe0a0',a:rnd(0,3),t:.17,m:.17});spark(e.x,y,o.c||'#fff3c0',o.heavy?8:3)}
 if(!o.q)SND.fx(o.sword?'thud':'hit');
 if(e.keep){e.sq=.18;if(T-(G.kt||-9)>.8){G.kt=T;shake(3);SND.fx('crack');for(let i=0;i<3*PM;i++)part(e.x+rnd(-14,14),Y(4,rnd(8,44)),rnd(-40,60),rnd(-40,10),.5,12,'#c9b8a0',60)}if(e.hp<e.max*.3&&T-(G.kw||-9)>9){G.kw=T;banner('The gate is breaking!','Push them back');SND.fx('warn');buzz([50,50,50])}}
 if(e.hp<=0)die(e,o);return 1}
function coin(x,z,v){G.drops.push({x:cl(x,-vw/2+10,vw/2-10),z,h:20,vx:rnd(-90,90),vz:rnd(-50,50),vh:rnd(160,270),v,t:rnd(-.15,0)})}
function die(e,o){if(e.dead)return;e.dead=true;e.a.dead=true;if(e.keep)return lose();if(e.clb){e.clb.n=Math.max(0,e.clb.n-1);e.clb=null}e.cl='';e.rx=null;
 G.dying.push({e,t:0,vx:(e.team?1:-1)*rnd(40,110)*(e.boss||e.ram?0:1)*(e.wall?1.6:1),w:rnd(4,7)*(Math.random()<.5?-1:1)});if(!e.boss&&!e.ram){e.vh=rnd(150,230);e.h=Math.max(e.h,.1)}const wasW=e.wall;e.wall=0;if(wasW&&!e.team)e.z=2;
 if(!e.team){G.rq.push({bi:e.bi,slot:e.slot,lead:!!e.lead,t:rfT(e.lead)});if(e.lead){G.downs++;G.L[e.bi]=null;num(e.x,Y(e.z,e.h+e.ht),BAN[e.bi].L+' will be back!','#ffd9a0',1);SND.fx('hurt')}return}
 G.kills++;S.kills++;combo();if(e.cnt)G.stall=0;if(e.gold){num(e.x,Y(e.z,e.ht)-10,'Golden!','#ffe14a',1);spark(e.x,Y(e.z,40),'#ffe14a',14,300)}SND.fx('kill',Math.min(G.kills%12,11));
 const n=Math.min(5,1+(e.coin>>1)),v=e.coin*TU.kc*CO(G.day);G.earn+=v;for(let i=0;i<n;i++)coin(e.x,Math.max(2,e.z),v/n);
 if(e.ram){SND.fx('wood');SND.fx('boom');shake(9);num(e.x,Y(e.z,70),'Ram broken!','#ffe14a',1);for(let i=0;i<5;i++)spark(e.x+rnd(-40,40),Y(e.z,rnd(10,60)),pick(['#b8824a','#8f5d30','#ffd9a0']),8,260);dust(e.x,e.z,10)}
 if(e.boss){G.boss=null;G.bossDead=1;cine(e.x,Y(e.z,50),1.18,1.3);slow=1.4;TS=.22;shake(14);buzz([80,50,160]);SND.fx('boom');SND.music('run',G.w,false);banner('Boss beaten!','');for(let i=0;i<4;i++){ringFx(e.x,e.z,90+i*60,G.W.fc,12,.5+i*.12);spark(e.x+rnd(-30,30),Y(e.z,rnd(20,90)),pick(['#ffd45a','#ff8a3a','#fff3c0']),12,320)}}}
/* ===== thinking ===== */
const zOf=(t,e)=>t.stat?cl(e.z,8,30):t.z,inX=e=>e.x>GX+20&&e.x<vw/2-10;
function go(e,tx,tz,sp,dt){const dx=tx-e.x,dz=tz-e.z,d=hyp(dx,dz);if(d<4){e.a.walkT=0;e.mv=0;return d}const k=Math.min(1,sp*dt/d);e.x+=dx*k;e.z+=dz*k;e.a.walkT+=dt*sp/115;e.mv=1;return d}
const LIM={sh:64,bz:92,nj:150,mg:250};
function seek(e){if(e.run&&!e.wall)return G.K;let b=null,bd=1e9;const k=e.bi!=null?BAN[e.bi].k:'',rng=e.ai==='bow'||e.ai==='mage',lim=G.front+(LIM[k]||74)+(e.lead?26:0);
 for(const o of e.team?G.A:G.E){if(o.enter||o.amb)continue;
  if(e.team){if(e.wall){if(!o.wall)continue}else if(o.wall&&!rng&&e.ai!=='sky')continue}
  else{if(o.x>SPX-34)continue;if(e.wall){const dx=o.x-e.x;if(dx<-80||dx>RNG)continue}else{if(o.wall||o.cl==='up'||o.x>lim||o.h>50&&!rng)continue}}
  let d=Math.abs(o.x-e.x)+(o.stat||!!o.wall!==!!e.wall?0:Math.abs(o.z-e.z)*1.4);if(o.stat)d+=e.siege?-140:150;if(o.taunt&&d<170)d*=.45;if(e.team&&o.wall&&e.pw)d*=.3;
  if(!e.team){if(e.wall&&(o.wall||o.cl==='up'))d*=.15;if(e.wall&&(o.siege||o.lad||o.fly))d*=.7;if(k==='nj'&&(o.ai==='bow'||o.ai==='mage'))d*=.5}
  if(d<bd){bd=d;b=o}}return b}
function strike(a,reach,depth,d,o){let n=0;o.src=a;for(const t of a.team?G.A:G.E){if(t.enter||!!t.wall!==!!a.wall||t.cl==='up')continue;const dx=(t.x-a.x)*a.face;if(dx>-14&&dx<reach+t.r&&(t.stat||t.wall||Math.abs(t.z-a.z)<depth+t.r*.4)&&Math.abs(t.h-a.h)<60&&hit(t,d,o)>0){n++;if(!a.bigs)break}}return n}
function shoot(e,t,d,sp,o){const tz=t.stat?cl(e.z,8,30):t.z,dx=t.x-e.x,dz=tz-e.z,a=Math.atan2(dz,dx)+(o.da||0),h0=e.h+34*e.s/.6,h1=t.stat?40:t.h+t.ht*.45,len=Math.max(30,hyp(dx,dz));
 G.sh.push(Object.assign({team:e.team,own:e,x:e.x+Math.cos(a)*14,z:e.z,h:h0,vx:Math.cos(a)*sp,vz:Math.sin(a)*sp,d,k:'arrow',t:2.4,h0,h1,x0:e.x,z0:e.z,len,arc:Math.min(40,len*.12),pierce:0,hit:new Set,c:'#ff9a8a'},o))}
const AI={
melee(e,dt,t){const a=e.a;
 if(e.st==='wind'){e.t-=dt;a.ap=cl(1-e.t/e.wind,0,1);e.cast=e.pet?.3:0;if(e.t<=0){e.st='hit';e.t=0;e.sw=0;SND.fx(e.bigs?'slash3':'slash');if(!e.boss&&!e.bigs&&!e.wall)e.kx+=e.face*(e.hero?150:85)}return}
 if(e.st==='hit'){e.t+=dt;const D=e.bigs?.17:.13,k=e.t/D;a.ap=k<1?1+k:2+Math.min(1,(e.t-D)/.24);if(!e.sw&&k>.38){e.sw=1;const T2=e.team?0:e.ti,fin=e.hero&&a.am===0;strike(e,e.reach+(fin?26:10),fin?40:24,e.d*(fin?1.7:1),{kx:e.face*(e.bigs?210:fin?190:55),up:e.bigs?150:fin?170:0,heavy:e.bigs||fin,sword:1,stun:e.team===0?2:0,c:T2?RC[T2]:null});
   if(e.bigs||fin){slashFx(e,a.am,e.reach+26,e.team?'255,120,100':e.o.trail||'190,225,255');ringFx(e.x+e.face*34,e.z,46,fin?BAN[e.bi].col:'#ffe0a0',6,.25);dust(e.x+e.face*30,e.z,4);shake(2)}}if(e.t>D+.2){e.st='';e.cast=0;a.ap=0;e.cd=e.cdT*rnd(.8,1.2)}return}
 if(e.st==='hop'){e.t-=dt;e.x+=e.hx*430*dt;e.z+=cl(e.hz-e.z,-1,1)*120*dt;if(Math.random()<.6)part(e.x,Y(e.z,e.h+30),0,0,.25,16,'#3a2a50');if(e.t<=0){e.st='wind';e.t=.1;a.am=2}return}
 if(!t){a.walkT=0;e.mv=0;return}const tz=zOf(t,e),dx=t.x-e.x,dz=tz-e.z,sd=dx>0?1:-1;e.face=sd;
 if(Math.abs(dx)<e.reach+t.r+4&&Math.abs(dz)<18){a.walkT=0;e.mv=0;if(e.cd<=0){e.st='wind';e.t=e.wind;e.cn=(e.cn||0)+1;a.am=e.bigs?e.cn%2:e.hero?[1,2,0][e.cn%3]:[0,1,2][(e.cn+(e.zo>0?1:0))%3];if(e.bigs&&!e.boss&&!e.pet&&!e.wall&&e.cn%3===0){a.am=0;e.vh=190;e.h=.1}}}
 else{if(e.hop&&e.cd<=0&&!t.stat&&!e.wall&&Math.abs(dx)<210&&Math.abs(dx)>80){e.st='hop';e.t=(Math.abs(dx)-40)/430;e.hx=sd;e.hz=tz;e.vh=150;e.h=.1;SND.fx('dash');return}go(e,t.stat?t.x+20+(e.zo+9)*1.7:t.x-sd*(e.reach*.7+t.r),tz+(t.stat||e.wall?0:e.zo),e.sp,dt)}},
/* the archers on the wall do not walk: they pick a foe in reach, draw and let go */
wbow(e,dt,t){const a=e.a;a.rec=Math.max(0,a.rec-dt);if(e.vol)return;if(!t){a.draw=Math.max(0,a.draw-dt*3);e.st='';a.nock=1;e.face=1;a.ang+=(.16-a.ang)*Math.min(1,dt*5);return}
 const dx=t.x-e.x;e.face=dx<-10?-1:1;const ang=Math.atan2(Y(t.wall?e.z:t.z,t.h+t.ht*.45)-Y(e.z,e.h+e.ht*.7),Math.max(16,Math.abs(dx)));a.ang+=(ang-a.ang)*Math.min(1,dt*10);
 if(e.st==='draw'){e.t-=dt;a.draw=cl(1-e.t/e.wind,0,1);a.nock=1;if(e.t<=0){e.st='';a.draw=0;a.nock=0;a.rec=.18;e.cd=e.cdT*rnd(.85,1.2);const n=e.lead?2+e.lt:e.ti>=6?3:e.ti>=3?2:1;for(let j=0;j<n;j++)shoot(e,t,e.d*(n>1?.72:1),560,{da:(j-(n-1)/2)*.07,c:e.lead?'#ffd45a':e.ti?RC[e.ti]:'#8fd0ff',pierce:e.ti>=2||e.lead?1:0,boom:e.ti>=5||e.lead&&e.lt>0});SND.fx('arrow')}return}
 a.nock=e.cd<.5?1:0;if(e.cd<=0){e.st='draw';e.t=e.wind}},
bow(e,dt,t){const a=e.a;a.rec=Math.max(0,a.rec-dt);if(!t){a.draw=0;e.st='';a.walkT=0;return}const tz=t.wall?cl(e.z,8,ZD-8):zOf(t,e),dx=t.x-e.x,dz=tz-e.z,ad=Math.abs(dx);e.face=dx>0?1:-1;a.ang=Math.atan2((t.wall?-e.z:dz)*ZS-(t.h-e.h)*.8,ad);
 if(e.st==='draw'){a.walkT=0;e.mv=0;e.t-=dt;a.draw=cl(1-e.t/e.wind,0,1);a.nock=1;if(e.t<=0){e.st='';a.draw=0;a.nock=0;a.rec=.18;e.cd=e.cdT*rnd(.85,1.2);shoot(e,t,e.d,270,{t:2.6});SND.fx('arrow')}return}
 a.nock=e.cd<.5?1:0;const want=(portrait?150:t.wall?240:205)+e.zo*2;if(ad>want+40||!inX(e))go(e,t.x-e.face*want,cl(t.stat||t.wall?e.z:t.z+e.zo*4,8,ZD-8),e.sp,dt);else if(ad<60&&!t.stat&&e.x<vw/2-50)go(e,e.x-e.face*40,e.z,e.sp*.8,dt);else{a.walkT=0;e.mv=0;if(e.cd<=0){e.st='draw';e.t=e.wind}}},
pet(e,dt,t){if(e.st==='leap'){e.t-=dt;e.x+=e.lx*dt;e.z+=e.lz*dt;e.mv=1;if(!e.sw&&t&&!t.dead&&Math.abs(t.x-e.x)<t.r+e.r+8&&(t.stat||Math.abs(t.z-e.z)<20)){e.sw=1;hit(t,e.d,{kx:Math.sign(e.lx)*70,src:e,sword:1})}if(e.t<=0&&e.h<=(e.fly?99:0)){e.st='';e.cd=e.cdT*rnd(.8,1.3)}return}
 if(!t){e.mv=0;return}const tz=zOf(t,e),dx=t.x-e.x,dz=tz-e.z,d=hyp(dx,dz)||1;e.face=dx>0?1:-1;
 if(e.fly){const w=Math.sin(e.T*2.4)*.8;go(e,t.x-dz/d*30*w,tz+dx/d*30*w,e.sp,dt);if(d<t.r+e.r+8&&e.cd<=0){e.cd=1.1;hit(t,e.d,{src:e})}return}
 if(d<120&&e.cd<=0&&Math.abs(dz)<46){e.st='leap';e.t=.36;e.sw=0;e.lx=dx/d*310;e.lz=dz/d*310;e.vh=150;e.h=.1;SND.fx('dash')}else if(d>76||e.cd<=0)go(e,t.x-e.face*48,tz,e.sp,dt);else go(e,e.x-e.face*30,cl(e.z+(e.zo>0?24:-24),8,ZD-8),e.sp*.4,dt)},
/* bats go for the archers on the wall */
sky(e,dt,t){t=t&&!t.dead?t:G.K;const tx=t.x+(t.stat?34:16*Math.sin(e.T*1.7+e.zo)),th=t.stat?40:t.h+30,tz=t.stat?12:t.wall?6:t.z,dx=tx-e.x,d=hyp(dx,tz-e.z);e.face=dx>0?1:-1;e.mv=1;if(d>20)go(e,tx,tz,e.sp,dt);e.h+=(th+Math.sin(e.T*5)*8-e.h)*Math.min(1,dt*2.5);
 if(d<32&&Math.abs(e.h-th)<28&&e.cd<=0){e.cd=e.cdT;hit(t,e.d,{src:e});spark(t.x,Y(t.z,t.h+t.ht*.6),'#ffd0a0',4)}},
golem(e,dt,t){e.mv=0;if(e.cast>0)e.cast-=dt;if(!t)return;const dx=t.x-e.x,ad=Math.abs(dx);e.face=dx>0?1:-1;if(ad>200||!inX(e)){go(e,t.x-e.face*150,zOf(t,e),e.sp,dt);return}
 if(e.cd<=0){e.cd=e.cdT*2.2;e.cast=.5;if(ad<74&&(t.stat||Math.abs(t.z-e.z)<40))zone({x:e.x+e.face*42,z:e.z,r:58,m:.7,d:e.d*1.2,k:'slam',up:150});else zone({x:t.x+rnd(-20,20),z:t.stat?cl(e.z,8,30):t.z+rnd(-14,14),r:42,m:1,d:e.d,k:'rock',up:120});SND.fx('warn')}else if(ad>t.r+60)go(e,t.x,zOf(t,e),e.sp*.6,dt)},
mage(e,dt,t){if(e.cast>0)e.cast-=dt;if(!t){e.mv=0;return}const dx=t.x-e.x,ad=Math.abs(dx);e.face=dx>0?1:-1;
 if(e.team){const want=(portrait?150:215)+e.zo*2;if(ad>want+40||!inX(e))return void go(e,t.x-e.face*want,cl(t.stat?e.z:t.z+e.zo*3,8,ZD-8),e.sp,dt);e.a.walkT=0;e.mv=0}
 else{const[x,z]=slot(e);if(hyp(x-e.x,z-e.z)>12)go(e,x,z,e.sp*.7,dt);else{e.a.walkT=0;e.mv=0}}
 if(e.cd>0||!e.team&&ad>RNG+80)return;e.cd=e.cdT*(e.team?2.2:1)*rnd(.9,1.1);e.cast=.6;SND.fx('nova');
 if(e.team)return void zone({x:t.x,z:t.stat?cl(e.z,8,30):t.z,r:46,m:1.05,d:e.d,k:'bolt',c:'192,122,255'});
 const n=e.lead?2+e.lt:e.ti>=5?3:e.ti>=2?2:1,L=G.E.filter(o=>o!==t&&!o.dead&&o.x<SPX-20);
 for(let j=0;j<n;j++){const o=j?pick(L)||t:t;if(o.wall||o.h>40||o.cl==='up'){zapAt(o.x,Y(o.z,o.h+o.ht*.5),'#c58aff');hit(o,e.d,{c:'#c58aff',q:1,src:e});SND.fx('zap')}else zone({x:o.x,z:o.z,r:52+e.ti*3,dl:j*.12,m:.4,d:e.d,k:'bolt',team:0,c:GFX.rgb(e.lead?BAN[4].col:RC[Math.max(2,e.ti)]),src:e})}},
ram(e,dt){const gx=GX+12+74*e.s;e.face=-1;if(e.x>gx+3||Math.abs(e.z-16)>4){go(e,gx,16,e.sp,dt);e.sw=0;return}e.mv=0;const t0=e.sw%2.4;e.sw+=dt;const t=e.sw%2.4;if(t0<1.6&&t>=1.6){hit(G.K,G.K.max*.05,{heavy:1,src:e});shake(8);buzz(40);SND.fx('boom');SND.fx('wood');dust(GX+24,12,8)}},
/* carries a ladder to the wall and puts it up */
ladder(e,dt){e.face=-1;if(go(e,e.lx+LB+4,9,e.sp,dt)<8){G.lad.push({x:e.lx,up:0,t:0,n:0,st:'up'});e.ai='melee';e.lad=0;e.cd=.6;SND.fx('wood');SND.fx('warn');if(!S.tl){S.tl=1;G.ladHint=6}}},
boss(e,dt,t){const B=e.B;if(e.st==='pat')return runPat(e,dt);e.pt-=dt;e.cast=0;if(e.pt<=0&&t&&e.st===''&&inX(e)){e.st='pat';e.pk=B.p[e.pi++%B.p.length];e.t=0;e.pn=0;e.pt=e.hp<e.max*.5?2.2:3.2;e.face=t.x>e.x?1:-1;return}
 if(B.kind==='human')return AI.melee(e,dt,t);if(!t)return;const dx=t.x-e.x;e.face=dx>0?1:-1;const R=B.kind==='wiz'?150:B.kind==='dragon'?110:80;if(Math.abs(dx)>R+20||(!t.stat&&Math.abs(t.z-e.z)>50)||!inX(e))go(e,t.x-e.face*R,zOf(t,e),e.sp,dt);else{e.a.walkT=0;e.mv=0}}};
function climb(e,dt){const l=e.clb,a=e.a;if(l.st!=='up'||l.gone){e.clb=null;e.cl='';return}
 if(e.cl!=='up'){e.face=-1;if(go(e,l.x+LB,8,e.sp*1.25,dt)<7&&l.up>=1){e.cl='up';e.h=.1;e.st='';a.ap=0}return}
 e.z=7;e.h+=58*dt;e.x=l.x+LB*(1-e.h/WH);e.face=-1;e.mv=1;if(e.h>=WH-3){e.h=WH;e.wall=1;e.z=WZ;e.x=l.x-6;e.cl='';e.clb=null;l.n=Math.max(0,l.n-1);e.cd=.5;e.rx=e.x;e.rz=e.z;e.tt=0}}
/* what you see glides after what really happens, and feet follow the ground */
function smooth(e,dt){const a=e.a;if(e.rx==null){e.rx=e.x;e.rz=e.z;e.fv=e.face;a.wb=a.wb||0;a.wp=a.wp||rnd(0,6)}const ox=e.rx,oz=e.rz,k=1-Math.exp(-dt*(e.st==='leap'||e.chg?40:17));e.rx+=(e.x-e.rx)*k;e.rz+=(e.z-e.rz)*k;const up=e.cl==='up',v=up?70:hyp(e.rx-ox,e.rz-oz)/Math.max(dt,.001),gh=e.wall?WH:0;
 a.wb+=((v>14&&(e.h<gh+3||up)&&!(a.ap>0&&a.ap<2)?1:0)-a.wb)*(1-Math.exp(-dt*13));a.wp+=Math.min(v,260)*dt*.105/Math.max(.6,e.s)*.72;e.fv+=(e.face-e.fv)*(1-Math.exp(-dt*22));a.hr=e.hr=Math.max(0,(e.hr||0)-dt*5.5);a.bk=e.bk=Math.max(G.sw>0&&e.bi===1&&!e.team?.7:0,(e.bk||0)-dt*5);if(e.gh){for(const g of e.gh)g.t-=dt;e.gh=e.gh.filter(g=>g.t>0)}}
function think(e,dt){e.T+=dt;e.fl=Math.max(0,e.fl-dt);e.cd-=dt;if(e.inv>0)e.inv-=dt;if(e.stat){if(e.sq>0)e.sq-=dt;if(e.hr>0)e.hr=Math.max(0,e.hr-dt*6);return}smooth(e,dt);if(e.hs>0){e.hs-=dt;e.cd+=dt;return}if(e.ice>0)e.ice-=dt;
 if(e.kx||e.kz){e.x+=e.kx*dt;e.z+=e.kz*dt;const f=Math.pow(.004,dt);e.kx*=f;e.kz*=f;if(Math.abs(e.kx)<3)e.kx=0;if(Math.abs(e.kz)<3)e.kz=0}
 const gh=e.wall?WH:0;if(!e.fly&&e.cl!=='up'&&(e.h>gh||e.vh>0)){e.vh-=640*dt;e.h+=e.vh*dt;if(e.h<=gh){e.h=gh;e.vh=0;if(e.air){e.air=0;dust(e.x,e.z,3);e.stun=Math.max(e.stun,.25)}if(e.fallD){e.fallD=0;e.stun=1.1;hit(e,e.max*.6,{heavy:1})}}}
 if(e.enter){e.face=1;const[x,z]=slot(e);go(e,x,z,Math.max(170,e.sp*1.5),dt);if(hyp(x-e.x,z-e.z)<16)e.enter=0;return}
 if(G.won>0&&!e.team){const a=e.a;e.mv=0;a.walkT=0;e.face=1;if((e.cheer-=dt)<=0&&e.h<=gh+.1){e.vh=rnd(150,210);e.cheer=rnd(.45,.9)}if(e.ai==='wbow'){a.ang+=(-1.1-a.ang)*Math.min(1,dt*8);a.draw=0;a.nock=0}else if(e.look){a.am=0;a.ap=.93}else e.cast=.3;return}
 if(e.chg)return chargeStep(e,dt);if(e.amb)return ambushStep(e,dt);if(e.clb)return climb(e,dt);
 if(e.stun>0){e.stun-=dt;if(e.st==='wind'||e.st==='hit'){e.st='';e.a.ap=0}e.a.walkT=0;e.mv=0;return}if(e.air)return;
 /* a foe next to a ladder may climb it */
 if(e.team&&e.ai==='melee'&&e.look&&!e.bigs&&!e.boss&&!e.wall&&!e.st&&e.h<=0&&G.lad.length&&(e.ct=(e.ct==null?rnd(0,1.2):e.ct)-dt)<=0){e.ct=1.2;if(G.onW<3&&wallN()>0)for(const l of G.lad)if(l.st==='up'&&l.up>=1&&l.n<2&&Math.abs(l.x+LB-e.x)<170&&Math.random()<.6){e.clb=l;l.n++;G.onW++;return}}
 e.tt=(e.tt||0)-dt;if(e.tt<=0||!e.tg||e.tg.dead||e.tg.amb){e.tt=.3+Math.random()*.1;e.tg=seek(e)}if(!e.team&&!e.wall&&!e.tg&&!e.st&&!(e.h>1))return form(e,dt);AI[e.ai](e,dt,e.tg)}
/* ===== one step of the battle ===== */
function step(dt){T+=dt;G.t+=dt;G.minX=GX+40;G.maxX=vw/2-14;G.lock=(GX+vw/2)/2;const L=G.ents;G.A=[];G.E=[];G.onW=0;for(const e of L)if(!e.dead){(e.team?G.E:G.A).push(e);if(e.team&&(e.wall||e.clb))G.onW++}
 G.tapT-=dt;G.cbT-=dt;if(G.aim&&((G.aim.t-=dt)<=0||G.aim.b&&G.aim.b.dead))G.aim=null;if(G.sw>0)G.sw-=dt;if(G.flash>0)G.flash-=dt*1.7;if(G.ladHint>0)G.ladHint-=dt;if(G.runHint>0)G.runHint-=dt;for(let i=0;i<5;i++)if(G.cds[i]>0)G.cds[i]-=dt;volStep(dt);stormStep(dt);
 for(const e of L)if(!e.dead)think(e,dt);direct(dt);
 /* fresh warriors come out of the gate */
 if(!(G.won>0)&&state==='play'){for(const r of G.rq)if((r.t-=dt)<=0){r.done=1;if(S.w[r.bi])addUnit(r.lead?leader(r.bi):soldier(r.bi,r.slot));const e=G.L[r.bi];if(r.lead&&e){SND.fx('pick');num(e.x,Y(e.z,e.h+e.ht)-8,BAN[r.bi].L+' is back!',BAN[r.bi].col,1)}}G.rq=G.rq.filter(r=>!r.done)}
 for(const l of G.lad){l.t+=dt;if(l.st==='up')l.up=Math.min(1,l.t/.6);else if(l.t>1.4)l.gone=1}G.lad=G.lad.filter(l=>!l.gone);
 for(const l of G.lobs){l.t+=dt;const b=l.b;if(b&&!b.dead){l.x+=(b.x-l.x)*.25;l.z+=((b.wall?WZ:b.z)-l.z)*.25;l.hh+=(b.h+b.ht*.45-l.hh)*.25}
  if(l.t>=l.m){if(b&&!b.dead&&hyp(b.x-l.x,(b.wall?0:b.z-l.z))<50)hit(b,l.d,{kx:50,stun:.3,c:l.c,arrow:1});else if(!b)for(const e of G.E)if(!e.dead&&!e.wall&&e.h<40&&hyp(e.x-l.x,(e.z-l.z)*1.3)<26+e.r*.6){hit(e,l.d,{kx:50,stun:.3,c:l.c});break}
   if(l.hh<20)ringFx(l.x,l.z,26,l.c,5,.22);spark(l.x,Y(l.z,l.hh),'#ffe89a',4,180);if(l.hh<20&&!b)G.dec.push({x:l.x,z:l.z,t:1.4,c:l.c})}}G.lobs=G.lobs.filter(l=>l.t<l.m);
 for(let i=0;i<L.length;i++){const a=L[i];if(a.dead||a.stat||a.enter||a.h>8||a.chg||a.amb)continue;for(let j=i+1;j<L.length;j++){const b=L[j];if(b.dead||b.stat||b.enter||b.h>8||b.chg||b.amb)continue;const dx=a.x-b.x,dz=(a.z-b.z)*1.7,m=(a.r+b.r)*.86;if(dx>m||dx<-m||dz>m||dz<-m)continue;const d=hyp(dx,dz)||1;if(d<m){const q=(m-d)/d*.22,wa=a.boss||a.hero||a.ram?.1:b.boss||b.hero||b.ram?.9:.5;a.x+=dx*q*wa;a.z+=dz/1.7*q*wa;b.x-=dx*q*(1-wa);b.z-=dz/1.7*q*(1-wa)}}}
 for(const e of L){if(e.stat||e.enter||e.amb)continue;if(e.wall){e.x=cl(e.x,AX0-24,vw/2-10);e.z=WZ}else if(e.cl!=='up'){e.z=cl(e.z,6,ZD-6);e.x=cl(e.x,GX+(e.team?26:22),e.team?SPX+70:vw/2-24)}}
 G.ents=L.filter(e=>!e.dead);
 for(const s of G.sh){s.t-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;const q=Math.min(1.3,hyp(s.x-s.x0,s.z-s.z0)/s.len),h=mix(s.h0,s.h1,q)+Math.sin(Math.min(1,q)*Math.PI)*s.arc;s.dh=(h-s.h)/Math.max(dt,.001);s.h=h;if(s.h<-4||s.z<-12||s.z>ZD+20||s.x>vw/2+40||s.x<-vw/2-30)s.t=0;
  for(const t of s.team?G.A:G.E){if(s.hit.has(t)||t.dead||t.enter||t.amb)continue;if(Math.abs(t.x-s.x)<t.r+8&&(t.stat||Math.abs(t.z-s.z)<16+t.r*.35)&&Math.abs(s.h-t.h-t.ht*.45)<t.ht*.55+12){s.hit.add(t);const r=hit(t,s.d,{arrow:1,kx:Math.sign(s.vx)*30,c:s.team?null:s.c});
    if(s.boom&&r>0){ringFx(t.x,Math.max(0,t.z),44,s.c,6,.25);for(const o of G.E)if(o!==t&&!o.dead&&!o.wall&&hyp(o.x-t.x,(o.z-t.z)*1.5)<48)hit(o,s.d*.4,{q:1})}if(r<0||s.pierce--<=0){s.t=0;break}}}}G.sh=G.sh.filter(s=>s.t>0);
 for(const z of G.zones){if(z.dl>0){z.dl-=dt;continue}z.t+=dt;if(z.t>=z.m&&!z.done){z.done=1;if(z.k==='line')continue;const col=z.ice?'#9fe4ff':z.c?'rgb('+z.c+')':z.team?G.W.fc:'#fff';
   if(z.k==='arw'){if(G.dec.length>70)G.dec.shift();G.dec.push({x:z.x,z:z.z,t:6,c:z.c2});spark(z.x,Y(z.z,4),z.c2,3,120);if(z.boom)ringFx(z.x,z.z,z.r,z.c2,5,.25)}else{SND.fx(z.k==='bolt'?'zap':'boom');shake(z.r>70?6:2.5);ringFx(z.x,z.z,z.r*1.1,col,8,.32);if(z.k==='bolt')zap(z.x,z.z,col);if(z.k==='fire')G.arcs.push({k:'flame',x:z.x,z:z.z,ice:z.ice,t:.5,m:.5});else dust(z.x,z.z,5)}
   for(const t of z.team?G.A:G.E){if(t.enter||t.wall||t.cl==='up')continue;const dx=(t.x-z.x)/(z.r+t.r*.5),dz=t.stat?0:(t.z-z.z)/(z.r+t.r*.5);if(dx*dx+dz*dz<1&&(t.h<30||z.k==='arw'&&t.h<70||!z.team&&z.k!=='arw'))hit(t,z.d,{up:z.up,kx:z.push||Math.sign(t.x-z.x)*60,stun:z.stun,c:z.team?null:z.c2||col.startsWith('#')&&col||'#fff0b0',q:1})}}}G.zones=G.zones.filter(z=>z.t<z.m+.05);
 fxStep(dt)}
const CT={x:0,y:0};function coinStep(dt){for(const d of G.drops){d.t+=dt;if(d.t<0)continue;if(d.t<.5){d.vh-=640*dt;d.h+=d.vh*dt;if(d.h<0){d.h=0;d.vh*=-.4}d.x+=d.vx*dt;d.z=cl(d.z+d.vz*dt,4,ZD-4)}else{if(d.sx==null){d.sx=d.x;d.sy=Y(d.z,d.h);d.q=0}d.q+=dt*2.2;const q=Math.min(1,d.q);d.fx=mix(d.sx,CT.x,q*q);d.fy=mix(d.sy,CT.y,q)-Math.sin(q*Math.PI)*20;if(q>=1){d.done=1;G.cf+=d.v;const k=Math.floor(G.cf);G.cf-=k;S.coins+=k;SND.fx('coin')}}}G.drops=G.drops.filter(d=>!d.done)}
function fxStep(dt){coinStep(dt);for(const p of G.fx){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-3*dt;p.vy=p.vy*(1-3*dt)+p.g*dt}G.fx=G.fx.filter(p=>p.t>0);for(const n of G.num){n.t-=dt;n.y-=40*dt}G.num=G.num.filter(n=>n.t>0);for(const a of G.arcs)a.t-=dt;G.arcs=G.arcs.filter(a=>a.t>0);for(const d of G.dec)d.t-=dt;G.dec=G.dec.filter(d=>d.t>0);
 for(const u of G.ups){u.t+=dt;if(u.t>0){u.x+=u.vx*dt;u.y+=u.vy*dt;u.vy+=520*dt}}G.ups=G.ups.filter(u=>u.t<.55);
 for(const d of G.dying){const e=d.e;d.t+=dt;e.T+=dt;e.fl=Math.max(0,e.fl-dt);e.x+=d.vx*dt;if(e.h>0||e.vh>0){e.vh-=640*dt;e.h+=e.vh*dt;if(e.h<=0){e.h=0;e.vh=0;d.vx*=.3;dust(e.x,Math.max(1,e.z),3)}}e.a.rot=cl(e.a.rot+d.w*dt,-1.6,1.6);e.a.deadT=d.t;if(e.h>0)d.t=Math.min(d.t,.3)}G.dying=G.dying.filter(d=>d.t<(d.e.boss?1.8:.8))}
