// The rules, with no drawing, so robot players can test them.
// A tower's running face has its own space: s = metres up the tower, x = side to side, n = height above the face. th = how far it has fallen (0 = standing).
export const HW=4.6, MODES={chill:{n:'Chill',v:15.5,d:-.12,auto:1,coin:1},normal:{n:'Normal',v:18.5,d:.12,auto:0,coin:1.5},wild:{n:'Wild',v:22.5,d:.42,auto:0,coin:2.5}};
export const CARDS=[
 {id:'shield',n:'Hard hat',d:'Take one free hit'},{id:'magnet',n:'Magnet',d:'Coins fly to you'},{id:'double',n:'Double jump',d:'Jump again in the air'},{id:'turbo',n:'Long rampage',d:'Rampage lasts 2 seconds more'},
 {id:'calm',n:'Head start',d:'The dust falls behind faster'},{id:'gold',n:'Gold rush',d:'Coins are worth double'},{id:'smash',n:'Glass fever',d:'More glass to smash'},{id:'spark',n:'Quick charge',d:'Rampage fills up faster'}];
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),ease=p=>(Math.exp(1.5*p)-1)/(Math.exp(1.5)-1);
export const hard=g=>clamp(MODES[g.mode].d+g.skill*.45+g.count*.017,0,1);
export function newRun(mode='normal',skill=0,up={},seed=(Math.random()*1e9)|0){
  const g={mode,skill,up:{shield:0,turbo:0,charge:0,...up},r:rng(seed),towers:[],c:0,count:0,s:9,x:0,vx:0,n:0,vn:0,air:0,jumps:0,st:'run',t:0,v:0,stum:0,inv:0,gap:30,meter:0,rage:0,coins:0,dist:0,ev:[],have:{},zone:0,pick:null,shield:0,best:0,perf:0,flips:0,near:0,smashed:0};
  g.shield=g.up.shield;g.towers.push(make(g,null));for(let i=0;i<3;i++)g.towers.push(make(g,g.towers.at(-1)));return g}
const base=g=>MODES[g.mode].v*(1+Math.min(.8,g.gen*.019+g.skill*.14));
function make(g,p){g.gen=p?p.i+1:0;const r=g.r,i=g.gen,mega=i>0&&i%6===5,v=base(g),T=mega?7.4:i===0?4.6:4.1,s0=p?p.L*Math.cos(p.thc)+3:9,L=s0+v*T,thc=1.2+r()*.2;
  const t={i,L,s0,thc,th:i?0:.42,th0:i?0:.42,mega,bx:0,sl:0,zb:p?p.zb-(p.L*Math.sin(p.thc)+p.L*.03+3):0,obs:[],coins:[],style:(i*7+3)%3,zone:Math.floor(i/6),sink:0,seed:r()};
  t.hitTh=0;if(p){p.hitTh=Math.min(1.5,p.thc+.1);p.gapz=(p.zb-t.zb)-p.L*Math.sin(p.hitTh)};
  const D=clamp(MODES[g.mode].d+g.skill*.45+i*.017,0,1),step=v*(1.12-.5*D);let s=s0+v*(i?.85:1.3),last='',lx=0;const end=L-v*.78;
  while(s<end){let k;const q=r();const pool=i===0?['block','block','glass']:['block','block','pair','glass','hole',...(i>1?['cable','cable']:[]),...(i>3||D>.3?['slide','gate']:[]),...(D>.28?['rock','gate']:[]),...(g.have.smash?['glass','glass']:[])];do{k=pool[Math.floor(r()*pool.length)]}while(k===last&&r()<.75);last=k;
    const X=()=>Math.round((r()*2-1)*3.4*2)/2,put=(k,x,o)=>t.obs.push({k,s,x,hw:.95,len:.9,h:1.35,ph:r()*6.28,id:t.obs.length,...o});let cx=null;
    if(k==='block'){const x=X();put('block',x);cx=x>0?x-3:x+3}
    if(k==='pair'){const x=X()*.4;put('block',x-2.6);put('block',x+2.6);cx=x}
    if(k==='glass'){const x=X();put('glass',x,{hw:1.35,h:3.2,len:.3});if(D>.12){for(const m of[-1,1]){const y=x+m*3.1;if(Math.abs(y)<HW-.3)put('block',y)}}}
    if(k==='hole'){const x=X()*.5;put('hole',x,{hw:1.9+D*.7,len:2,h:0});}
    if(k==='cable')put('cable',0,{hw:HW+1,len:.35,h:.95});
    if(k==='slide')put('slide',0,{hw:1.7,len:.8,h:2.6,sp:.9+D*.9});
    if(k==='gate'){const x=X();for(const m of[-1,1]){const a=x+m*1.55,b=m*(HW+.6),w=Math.abs(b-a)/2;if(w>.5&&b*m>a*m)put('wall',(a+b)/2,{hw:w,h:3.4,len:.5})}cx=x}
    if(k==='rock')put('rock',lx,{hw:1.5,len:1.4,h:2.4,fall:1,aim:1});
    if(cx!==null&&r()<.75||r()<.25){const x=clamp(cx??X(),-3.9,3.9);for(let j=-2;j<=2;j++)t.coins.push({s:s+j*1.7,x,n:.8})}
    if(k==='cable'||k==='hole')for(let j=-2;j<=2;j++)t.coins.push({s:s+j*2,x:k==='hole'?t.obs.at(-1).x:lx,n:.9+1.5*(1-j*j/4)});
    if(cx!==null)lx=cx;s+=step*(k==='gate'||k==='slide'?1.12:1)*(.92+r()*.16)}
  return t}
export const place=(t,s,x,n)=>{const c=Math.cos(t.th),z=Math.sin(t.th);return[t.bx+x,c*s+z*n-t.sink,t.zb-t.sl-z*s+c*n]};
export function jump(g){if(g.st==='leap'){if(g.lt<g.lT*.8&&g.flips<3){g.flips++;g.coins+=2;g.ev.push(['flip',g.flips])}return}if(g.st!=='run')return;const t=g.towers[g.c];if(g.air&&!(g.have.double&&g.jumps<2)){g.buf=.14;return}
  g.air=1;g.jumps++;g.vn=11.8;g.js=t.L-g.s;g.ev.push(['jump',g.jumps])}
function hit(g,o){if(g.inv>0)return;if(g.rage>0){smash(g,o);return}
  if(g.shield>0){g.shield--;g.inv=1.3;smash(g,o);g.ev.push(['shield']);return}
  g.stum=.75;g.inv=1.25;g.gap-=17.5;g.meter=Math.max(0,g.meter-.15);g.combo=0;g.ev.push(['hit',o]);if(g.gap<=0){g.gap=0;g.st='dust';g.dt=0;g.ev.push(['dead','dust'])}}
function smash(g,o){if(o.dead)return;o.dead=1;g.smashed++;g.ev.push(['smash',o])}
const charge=(g,a)=>{if(g.rage<=0)g.meter=Math.min(1,g.meter+a*(1+.12*g.up.charge)*(g.have.spark?1.5:1))};
export function step(g,dt,tx){g.t+=dt;const t=g.towers[g.c],nx=g.towers[g.c+1];g.inv=Math.max(0,g.inv-dt);
  for(let i=0;i<g.c;i++){const o=g.towers[i];if(!o)continue;o.ft=(o.ft||0)+dt;o.th=Math.min(1.56,o.th+dt*(.25+o.ft*.9));o.sink+=dt*(4+o.ft*26)}
  if(g.st==='dust'||g.st==='fall'){g.dt+=dt;t.th=Math.min(1.5,t.th+dt*.5);t.sink+=dt*g.dt*14;if(g.st==='fall'){g.vn-=34*dt;g.n+=g.vn*dt;g.s+=g.v*.7*dt}return}
  if(g.st==='leap'){g.lt+=dt;const p=Math.min(1,g.lt/g.lT);t.th=t.thc+(t.hitTh-t.thc)*Math.min(1,p/.72)**1.6;t.sl=t.gapz*Math.min(1,p/.72)**2;if(p>=.72&&!nx.hit){nx.hit=1;g.ev.push(['crash',t,nx])}
    if(nx&&tx!==null)g.x+=clamp(tx-g.x,-9*dt,9*dt);
    if(p>=1){const wx=t.bx+g.lx0*(1-1)+g.x;g.c++;g.count++;g.s=nx.s0;g.x=clamp(wx-nx.bx+0,-HW+.4,HW-.4);g.n=0;g.air=0;g.jumps=0;g.st='run';g.ev.push(['land',nx,g.perfect]);g.towers.push(make(g,g.towers.at(-1)));if(g.c>2)g.towers[g.c-3]=null;if(nx.zone!==g.zone){g.zone=nx.zone;g.ev.push(['zone',g.zone])}if(g.buf>0){g.buf=0;jump(g)}}return}
  // running
  g.rage=Math.max(0,g.rage-dt);if(g.meter>=1){g.meter=0;g.rage=4.2+g.up.turbo*.4+(g.have.turbo?2:0);g.ev.push(['rage'])}
  g.stum=Math.max(0,g.stum-dt);g.buf=Math.max(0,(g.buf||0)-dt);const vb=(t.L-t.s0)/(t.mega?7.4:t.i===0?4.6:4.1);
  const want=vb*(.9+.2*t.th/t.thc)*(g.rage>0?1.32:1)*(g.stum>0?.5:1);g.v+=(want-g.v)*Math.min(1,(g.stum>0?14:5)*dt);if(!g.v)g.v=want*.6;const ps=g.s;g.s+=g.v*dt;g.dist+=g.v*dt;
  g.gap=Math.min(30,g.gap+dt*(g.have.calm?1.75:1)*Math.max(.62,1.45-g.count*.022-g.skill*.2)+(g.rage>0?dt*4:0));
  if(tx!==null){const w=clamp(tx,-HW+.35,HW-.35),mv=(g.air?17:23)*dt;const px=g.x;g.x+=clamp((w-g.x)*Math.min(1,16*dt),-mv,mv);g.vx=(g.x-px)/dt}else g.vx=0;
  if(g.air){g.vn-=(g.vn<0?41:35)*dt;g.n+=g.vn*dt;if(g.n<=0){g.n=0;g.vn=0;g.air=0;g.jumps=0;g.ev.push(['foot']);if(g.buf>0){g.buf=0;jump(g)}}}
  const p=Math.min(1,(g.s-t.s0)/(t.L-t.s0));t.th=t.th0+(t.thc-t.th0)*ease(Math.max(0,Math.min(1,p/.86)));
  for(const o of t.obs){if(o.dead||o.done)continue;const ds=o.s-g.s;
    if(o.k==='slide')o.x=Math.sin(g.t*o.sp+o.ph)*2.9;
    if(o.k==='rock'){const tt=ds/Math.max(8,g.v);if(tt<1.25&&o.aim){o.aim=0;o.x=clamp(g.x+(g.r()-.5)*1.5,-3.2,3.2);g.ev.push(['warn',o])}if(!o.aim&&o.fall>0){o.fall=clamp((tt-.42)/.83,0,1);if(o.fall<=0)g.ev.push(['thud',o])}if(o.aim||o.fall>.12)continue}
    if(ds>3||ds<-4)continue;const cross=g.s>o.s-o.len-.25&&ps<o.s+o.len+.25,gapx=Math.abs(g.x-o.x)-o.hw-.38;
    if(cross&&gapx<0){if(o.k==='hole'?g.n<.12&&!g.air:g.n<o.h-.12){if(o.k==='glass'){smash(g,o);charge(g,.1);g.coins+=3;continue}if(o.k==='hole'&&g.rage>0){continue}hit(g,o);o.done=1;if(g.st!=='run')return}}
    if(g.s>o.s+o.len+.3){o.done=1;if(gapx>0&&gapx<.55&&o.k!=='glass'&&g.stum<=0&&g.rage<=0){g.near++;charge(g,.07);g.ev.push(['near',o])}}}
  const mg=g.have.magnet?5.5:g.rage>0?3:0;for(const c of t.coins){if(c.got)continue;const ds=c.s-g.s;if(ds>8||ds<-2)continue;if(mg&&Math.abs(ds)<mg&&Math.hypot(c.x-g.x,ds)<mg){c.x+=(g.x-c.x)*Math.min(1,12*dt);c.n+=(g.n+.8-c.n)*Math.min(1,12*dt)}
    if(Math.abs(ds)<1&&Math.abs(c.x-g.x)<1.05&&Math.abs(c.n-g.n-.8)<1.35){c.got=1;const a=g.have.gold?2:1;g.coins+=a;charge(g,.008);g.combo=(g.combo||0)+1;g.ev.push(['coin',c,g.combo])}}
  if(!g.called&&t.L-g.s<g.v*.95){g.called=1;g.ev.push(['edge',t.mega])}
  if(g.s>=t.L){g.called=0;const auto=MODES[g.mode].auto||g.rage>0;if(g.air||auto){g.perfect=(g.air&&g.js<g.v*.2)||(!g.air&&auto&&false);if(g.perfect){g.perf++;charge(g,.2);g.coins+=5}g.st='leap';g.lt=0;g.flips=0;g.lT=t.mega?1.55:.88;g.lx0=g.x;g.ln=g.n;g.ev.push(['leap',g.perfect,t.mega]);if(t.mega){const ids=CARDS.filter(c=>c.id==='shield'||!g.have[c.id]);g.pick=[];while(g.pick.length<3&&ids.length)g.pick.push(ids.splice(Math.floor(g.r()*ids.length),1)[0]);if(g.pick.length)g.ev.push(['pick'])}}else{g.st='fall';g.dt=0;g.vn=2;g.ev.push(['dead','fall'])}}}
export function take(g,id){g.pick=null;if(id==='shield')g.shield++;else g.have[id]=1}
export function revive(g){g.gap=30;g.inv=2.2;g.stum=0;g.rage=0;const t=g.towers[g.c];t.sink=0;t.sl=0;if(g.st==='fall'){t.th=t.thc;g.s=t.L;g.n=1;g.st='leap';g.lt=0;g.flips=0;g.lT=.88;g.lx0=g.x;g.ln=1;g.perfect=false}else{g.st='run';g.n=0;g.air=0;g.jumps=0;g.vn=0}}
// Robot player. see = how many seconds ahead it reacts, slip = how often it does something silly
export function bot(g,b){if(g.st!=='run'){b.x=g.x;return}const t=g.towers[g.c],v=Math.max(10,g.v),R=()=>Math.random();if(g.stum>0)return;
  const d=t.L-g.s;if(!b.e||b.e.t!==t.i)b.e={t:t.i,d:v*(.07+R()*b.err)};if(d<b.e.d){if(!g.air)jump(g);return}
  const row=t.obs.filter(o=>!o.dead&&!o.done&&o.s+o.len>g.s-.3&&(o.s-g.s)<v*b.see);if(!row.length)return;const s=row[0].s,rs=row.filter(o=>Math.abs(o.s-s)<1);const key=t.i+'_'+row[0].id;if(b.key!==key){b.key=key;b.bad=R()<b.slip*Math.max(1,v/18)**2.6}if(b.bad)return;
  const jumpy=rs.some(o=>o.k==='cable');if(jumpy){if(s-g.s<v*.2&&!g.air)jump(g);return}
  const free=x=>rs.every(o=>o.k==='glass'||Math.abs(x-o.x)>o.hw+.75);if(rs.some(o=>o.k==='glass'))b.x=rs.find(o=>o.k==='glass').x;else if(!free(b.x??g.x)){let bx=null;for(let k=0;k<=36;k++)for(const m of[-1,1]){const x=g.x+m*k*.25;if(Math.abs(x)<HW-.4&&free(x)){bx=x;k=99;break}}if(bx!==null)b.x=bx;else if(s-g.s<v*.18&&!g.air)jump(g)}}
