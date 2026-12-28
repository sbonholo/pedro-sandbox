// Pure game rules: level building, machines and robot physics. No graphics here.
export const RAD=9.2,CIRC=RAD*Math.PI*2,G=30,FALL=43,JUMP=13.3,DJUMP=12.2,RUN=7,HW=.3;
export const wrap=d=>{d%=CIRC;return d>CIRC/2?d-CIRC:d<-CIRC/2?d+CIRC:d};
export const LEVELS=[
 {name:'Loading Bay',n:22,d:0,lava:.55,par:60,kinds:{plate:5,belt:3,crate:2,spring:1}},
 {name:'Assembly Line',n:27,d:.2,lava:.7,par:75,kinds:{plate:3,belt:4,lift:3,piston:3,spring:1}},
 {name:'Gear Hall',n:30,d:.35,lava:.8,par:95,kinds:{plate:3,belt:2,wheel:3,piston:2,crumble:2,fan:1}},
 {name:'Stamping Shop',n:34,d:.5,lava:.9,par:105,kinds:{plate:2,belt:2,press:4,lift:2,crane:2,spring:1}},
 {name:'Cold Store',n:38,d:.7,lava:1,par:115,kinds:{plate:1,belt:2,saw:3,crane:3,fan:2,crumble:3,wheel:1}},
 {name:'The Core',n:44,d:.95,lava:1.15,par:140,kinds:{belt:2,press:2,saw:2,wheel:2,crumble:2,crane:2,piston:2,lift:2,fan:1,spring:1}}];
export const ENDLESS={name:'Night Shift',n:Infinity,d:.15,lava:1,par:0,kinds:{plate:3,belt:3,lift:2,piston:2,spring:1,crate:1,press:1,saw:1,wheel:1,crumble:2,crane:2,fan:1}};
export class World{
 constructor(def,seed=1){this.def=def;this.s=seed*7919+13;this.t=0;this.plats=[];this.bolts=[];this.golds=[];this.foes=[];this.i=0;this.dir=1;this.run=0;this.last='';this.ev=[];
  this.start=this.add('check',0,0,2.6);this.start.on=true;this.cp=this.start;this.node={x:0,y:0,w:2.6};this.finish=null;
  const N=def.n===Infinity?24:def.n;while(this.i<N)this.gen();if(def.n!==Infinity)this.end();
  this.p={x:0,y:0,vx:0,vy:0,on:this.start,coy:0,buf:0,jumps:0,face:1,dead:0,sq:0,air:0,idle:0,inv:0,stun:0,snap:0};this.lava=-9;this.lavaOn=false;this.time=0;this.deaths=0;this.nb=0;this.ng=0;this.streak=0;this.stay=0;this.best=0;this.won=false;this.held=false}
 r(a=0,b=1){this.s=(this.s*48271)%2147483647;return a+(b-a)*this.s/2147483647}
 add(k,x,y,w,o){const p={k,x,y,w,x0:x,y0:y,px:x,py:y,dx:0,dy:0,belt:0,ph:this.r(0,6.28),id:this.plats.length,seen:false,solid:true,...o};this.plats.push(p);return p}
 pick(){const e=Object.entries(this.def.kinds).filter(([k])=>k!==this.last||k==='plate');let s=0;for(const[,v]of e)s+=v;let q=this.r(0,s);for(const[k,v]of e)if((q-=v)<=0)return k;return'plate'}
 gen(){const d=Math.min(1,this.def.d+(this.def.n===Infinity?this.i*.007:0)),n=this.node,i=++this.i;
  if(--this.run<=0){this.dir=this.i===1?1:-this.dir;this.run=5+this.r(0,5)|0}
  const D=this.dir,chk=i%7===0;let k=chk?'check':i<3?'plate':this.pick();
  const gap=this.r(.9,1.7)+d*.5;let dy=this.r(1.7,2.15)+(d>.4&&this.r()<d*.4?.8:0),w=this.r(1.25,1.8)-d*.3;
  const at=(W,g=gap)=>n.x+D*(n.w+g+W);let p,x,y=n.y+dy,node;
  switch(k){
  case'check':w=2.2;p=this.add(k,x=at(w),y,w);break;
  case'belt':w+=.7;p=this.add(k,x=at(w),y,w,{belt:(this.r()<.35+d*.35?-D:D)*(1.9+d*1.5)});break;
  case'crate':w=.85;p=this.add(k,x=at(w,1.1),y,w);break;
  case'spring':w=1.15;p=this.add(k,x=at(w),y,w);node={x:x+D*.4,y:y+3.3,w:.8};break;
  case'fan':w=1.25;p=this.add(k,x=at(w),y,w);node={x:x+D*.3,y:y+4,w:1};break;
  case'lift':w=1.25;p=this.add(k,x=at(w,gap+.7),y,w,{amp:1.5+d*.5,sp:1.1+d*.6});break;
  case'piston':w=1.3;p=this.add(k,x=at(w),y+.4,w,{amp:1.3,sp:1.3+d*.7});node={x,y:y+.7,w};break;
  case'crane':w=1.05;p=this.add(k,x=at(w,gap+.7),y,w,{amp:1.7+d*.4,sp:1.35+d*.35});break;
  case'crumble':w=1.2;p=this.add(k,x=at(w),y,w,{ct:0});break;
  case'press':w=2.3;p=this.add(k,x=at(w),y,w,{hd:3,sp:1,per:3.7-d*.7});break;
  case'saw':w=2.6;p=this.add(k,x=at(w),y,w,{sx:0,sp:1.2+d*.5});break;
  case'wheel':{const cx=n.x+D*(n.w+3.5),cy=n.y+2.5,g={cx,cy,r:2.5,sp:-D*(.55+d*.25),a:0};for(let q=0;q<4;q++)p=this.add(k,cx,cy,.92,{wh:g,q});p.lead=true;x=cx;y=cy;node={x:cx+D*2.1,y:cy+1.3,w:.7};break}
  default:{const foe=i>4&&this.r()<.5;if(foe)w=2.1;p=this.add('plate',x=at(w),y,w);if(foe)this.foes.push({q:p,ph:this.r(0,6),x,y,dead:false,id:this.foes.length})}}
  this.last=k;this.node=node||{x,y,w};p.main=i;
  // bolts
  const bx=k==='wheel'?x:p.x0,by=p.y0;
  if(k==='spring'||k==='fan')for(let q=0;q<4;q++)this.bolt(bx+D*q*.12,by+1.6+q*1.05);
  else if(k==='wheel')for(let q=0;q<3;q++)this.bolt(x+(q-1)*.8,y+3.9);
  else if(this.r()<.72){const m=k==='crate'||k==='crane'||k==='lift'?1:3;for(let q=0;q<m;q++)this.bolt(bx+(q-(m-1)/2)*.85,by+(k==='press'?.7:k==='piston'?2.2:.9))}
  else for(let q=0;q<3;q++)this.bolt(n.x+D*(n.w+gap*(q+.5)/3),n.y+2.3+[0,.5,.6][q]);
  // golden gears on side ledges
  const N=this.def.n;if(N!==Infinity&&(i===(N*.22|0)||i===(N*.52|0)||i===(N*.83|0))||N===Infinity&&i%12===5)this.wantGold=true;
  if(this.wantGold&&'plate belt check crumble'.includes(k)&&this.run>1&&i>2){this.wantGold=false;const sx=p.x0-D*(p.w+1.7+.8);this.add('ledge',sx,p.y0+2.1,.8);this.golds.push({x:sx,y:p.y0+3.1,got:false,id:this.golds.length})}
  if(chk)p.n=i}
 bolt(x,y){this.bolts.push({x,y,got:false,id:this.bolts.length})}
 end(){const n=this.node,w=3.4;this.finish=this.add('finish',n.x+this.dir*(n.w+1.5+w),n.y+2,w);this.top=this.finish.y;
  while(this.golds.length<3){const c=this.plats.filter(p=>p.main&&p.k==='check')[this.golds.length]||this.finish;this.golds.push({x:c.x0,y:c.y0+3.4,got:false,id:this.golds.length})}}
 upd(p,dt){p.px=p.x;p.py=p.y;const t=this.t;
  switch(p.k){
  case'lift':p.x=p.x0+Math.sin(t*p.sp+p.ph)*p.amp;break;
  case'piston':{const s=Math.sin(t*p.sp+p.ph);p.y=p.y0+Math.sign(s)*Math.pow(Math.abs(s),.6)*p.amp;break}
  case'crane':{const a=Math.sin(t*p.sp+p.ph)*p.amp/6;p.a=a;p.x=p.x0+Math.sin(a)*6;p.y=p.y0+6*(1-Math.cos(a));break}
  case'wheel':{const a=t*p.wh.sp+p.q*Math.PI/2;p.wh.a=t*p.wh.sp;p.x=p.wh.cx+Math.cos(a)*p.wh.r;p.y=p.wh.cy+Math.sin(a)*p.wh.r;break}
  case'crumble':if(p.ct>0){p.ct+=dt;if(p.ct>.65&&p.solid){p.solid=false;this.ev.push(['crumble',p])}if(p.ct>3.2){p.ct=0;p.solid=true}}break;
  case'press':{const f=((t+p.ph)%p.per)/p.per,o=p.hd;p.warn=f>.5&&f<.68;p.hd=f<.68?3:f<.72?3-(f-.68)/.04*2.92:f<.82?.08:.08+(f-.82)/.18*2.92;if(p.hd<.1&&o>=.1)this.ev.push(['press',p]);break}
  case'saw':p.sx=Math.sin(t*p.sp+p.ph)*(p.w-.7);break}
  p.dx=p.x-p.px;p.dy=p.y-p.py}
 die(){const p=this.p;if(p.dead)return;p.dead=.0001;p.on=null;this.deaths++;this.streak=0;this.ev.push(['die'])}
 respawn(){const p=this.p,c=this.cp;Object.assign(p,{x:c.x,y:c.y+.02,vx:0,vy:0,on:c,dead:0,jumps:0,inv:1,stun:0,snap:0,lock:0,buf:0});this.lava=Math.min(this.lava,c.y-9);this.ev.push(['spawn'])}
 step(dt,inp){const p=this.p;this.t+=dt;if(this.def.n===Infinity)while(this.node.y<p.y+34)this.gen();
  for(const q of this.plats)if(Math.abs(q.y0-p.y)<34)this.upd(q,dt);
  if(this.won)inp={x:0,jump:false,press:false};
  if(p.dead){p.dead+=dt;if(p.dead>.95&&this.def.n!==Infinity)this.respawn();return}
  if(!this.won&&this.lavaOn){this.time+=dt;const gap=p.y-this.lava,sp=this.def.lava*(1+(this.def.n===Infinity?Math.min(1,p.y/220):0));this.lava+=dt*sp*(gap>15?1+(gap-15)*.25:1)}
  if(inp.x||inp.press)this.lavaOn=true;
  p.inv=Math.max(0,p.inv-dt);p.stun=Math.max(0,p.stun-dt);if(p.stun)inp={x:0,jump:inp.jump,press:false};
  // run
  const tv=inp.x*RUN,turn=inp.x&&inp.x*p.vx<0,acc=p.stun?4:p.on?(turn?120:75):(turn?80:inp.x?52:26);p.vx+=Math.max(-acc*dt,Math.min(acc*dt,tv-p.vx));if(inp.x)p.face=Math.sign(inp.x);
  p.buf=inp.press?.16:p.buf-dt;p.coy=p.on?.14:p.coy-dt;
  if(p.on){p.x+=p.on.dx+p.on.belt*dt;p.y=p.on.y;p.vy=0;this.stay+=dt;if(this.stay>1.6&&this.streak>1){this.streak=0;this.ev.push(['streak'])}
   if(!p.on.solid||Math.abs(wrap(p.x-p.on.x))>p.on.w+HW){p.on=null}}
  if(p.buf>0&&(p.on||p.coy>0)){const plat=p.on;p.vy=JUMP+(plat?Math.max(0,Math.min(3,plat.dy/dt*.6)):0);p.on=null;p.coy=0;p.buf=0;p.jumps=1;p.held=true;this.ev.push(['jump'])}
  else if(p.buf>0&&!p.on&&p.jumps<2&&!(p.lock>0)){p.vy=Math.max(DJUMP,p.vy);p.jumps=2;p.buf=0;p.held=true;this.ev.push(['dbl'])}
  if(p.coy<=0&&!p.on&&p.jumps===0)p.jumps=1;
  const oy=p.y;
  if(!p.on){if(!inp.jump&&p.held){if(p.vy>5)p.vy=Math.max(5,p.vy-160*dt);p.held=false||p.vy>5}if(p.vy<=0)p.held=false;
   const g=Math.abs(p.vy)<2.6&&inp.jump?17:p.vy>0?G:FALL;p.vy=Math.max(-20,p.vy-g*dt);
   for(const q of this.plats)if(q.k==='fan'&&Math.abs(wrap(p.x-q.x))<1.15){const h=p.y-q.y;if(h>-.1&&h<5.3){p.vy=Math.min(9.5,p.vy+(FALL+34)*dt);p.held=false;p.jumps=1;p.fan=.1}}
   p.y+=p.vy*dt;p.air+=dt}
  p.x+=p.vx*dt;p.fan=Math.max(0,(p.fan||0)-dt);p.lock=Math.max(0,(p.lock||0)-dt);
  if(p.on&&p.on.k==='fan'){p.vy=7;p.on=null;p.y+=.02;p.jumps=1}
  if(!p.on&&p.vy<=2)for(const q of this.plats)if(q.solid&&q.k!=='fan'||q.k==='fan'&&p.vy<-99){if(Math.abs(q.y-p.y)>3)continue;if(p.vy<=Math.max(0,q.dy/dt)&&oy>=q.py-.03&&p.y<=q.y+.001&&Math.abs(wrap(p.x-q.x))<q.w+HW){this.land(q);break}}
  // ledge grab: a near miss still climbs up
  if(!p.on&&p.vy<2.5&&inp.x)for(const q of this.plats)if(q.solid&&q.k!=='fan'){const up=q.y-p.y,d=wrap(q.x-p.x);if(up>0&&up<.6&&Math.abs(d)<q.w+HW+.18&&(Math.abs(d)<q.w-.3||d*inp.x>0)){p.x+=Math.sign(d)*Math.max(0,Math.abs(d)-q.w);p.snap=up;this.ev.push(['grab']);this.land(q);break}}
  // stompable robots
  for(const e of this.foes){e.o=e.x;e.x=e.q.x+Math.sin(this.t*1.15+e.ph)*(e.q.w-.7);e.dir=Math.sign(Math.cos(this.t*1.15+e.ph));e.y=e.q.y;if(e.dead)continue;const h=p.y-e.y,d=wrap(p.x-e.x);if(Math.abs(d)>.78||h<-.4||h>.85)continue;
   if(!p.on&&p.vy<0&&h>.15){e.dead=true;p.vy=inp.jump?15.5:12;p.held=false;p.jumps=1;p.lock=.12;p.buf=0;this.nb+=3;this.streak++;this.ev.push(['stomp',e]);this.ev.push(['streak'])}
   else if(!p.inv){p.inv=1.1;p.stun=.22;p.on=null;p.coy=0;p.jumps=1;p.vy=7;p.vx=(Math.sign(d)||1)*5;this.streak=0;this.ev.push(['bump',e]);this.ev.push(['streak'])}}
  if(p.on)p.idle=inp.x?0:p.idle+dt;else p.idle=0;
  for(const q of this.plats){if(Math.abs(q.y-p.y)>3)continue;const X=Math.abs(wrap(p.x-q.x));
   if(q.k==='press'&&X<1.15&&q.hd<1.35&&q.hd<p.y-q.y+1.35&&p.y-q.y<q.hd+.9&&p.y>q.y-.05){this.die();return}
   if(q.k==='saw'&&Math.abs(wrap(p.x-q.x-q.sx))<.72&&p.y-q.y<.62&&p.y>q.y-.5){this.die();return}}
  for(const b of this.bolts)if(!b.got&&Math.abs(b.y-p.y-.7)<1&&Math.abs(wrap(b.x-p.x))<.75){b.got=true;this.nb+=1+Math.min(4,this.streak/4|0);this.ev.push(['bolt',b])}
  for(const b of this.golds)if(!b.got&&Math.abs(b.y-p.y-.7)<1.15&&Math.abs(wrap(b.x-p.x))<.95){b.got=true;this.ng++;this.nb+=10;this.ev.push(['gold',b])}
  this.best=Math.max(this.best,p.on?p.y:0);
  if(p.y<this.lava+.1||p.y<this.cp.y-26)this.die()}
 land(q){const p=this.p,v=-p.vy;p.y=q.y;p.vy=0;p.jumps=0;p.on=q;p.air=0;this.stay=0;this.ev.push(['land',v,q]);
  if(!q.seen){q.seen=true;this.streak++;if(v>3&&Math.abs(wrap(p.x-q.x))<q.w*.3&&q.k!=='check'&&q.k!=='finish'){this.nb++;this.ev.push(['perfect',q])}this.ev.push(['streak'])}
  if(q.k==='crumble'&&!q.ct)q.ct=.0001;
  if(q.k==='spring'){p.vy=19.5;p.on=null;p.jumps=1;p.held=false;p.buf=0;p.lock=.3;q.boing=1;this.ev.push(['spring',q])}
  if(q.k==='check'&&!q.on){q.on=true;if(this.def.n!==Infinity){this.cp=q;this.ev.push(['check',q])}}
  if(q.k==='finish'&&!this.won){this.won=true;this.ev.push(['win'])}}
}
