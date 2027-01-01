// Pure game rules: dunes, riding, things on the track. No graphics here.
export const K={a0:[.0113,.013],a1:[.0047,-.006],th:.064,a3:[.009,.034],a4:[.011,.018],a5:[.029,.041]};
export const OFF=[.4,1.9,.2,2.2,.7,4.1];
const S=Math.sin,C=Math.cos;
export function height(x,s){
  const a0=S(K.a0[0]*s+K.a0[1]*x+OFF[0]),a1=S(K.a1[0]*s+K.a1[1]*x+OFF[1]);
  const th=K.th*s+OFF[2]+.9*a0+.4*S(K.a3[0]*s+K.a3[1]*x+OFF[3]);
  const A=9.2+2.6*a1,q=S(th*.5),c=1-Math.sqrt(q*q*.985+.015);
  let t=(Math.abs(x)-46)/130;t=t<0?0:t>1?1:t;const sd=t*t*(3-2*t);
  return A*(.58*C(th)+c*.95-.4)+sd*(15+17*S(K.a4[0]*s+K.a4[1]*x+OFF[4])+6*S(K.a5[0]*s+K.a5[1]*x+OFF[5]));
}
export const slope=(x,s)=>(height(x,s+.6)-height(x,s-.6))/1.2;
export const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const GATE=1600,HALF=42,clamp=(v,a,b)=>v<a?a:v>b?b:v;

export class Run{
  constructor(o={}){
    this.up=Object.assign({sun:0,wing:0,dive:0,magnet:0},o.up);this.board=o.board||{};
    this.r=rng(o.seed||(Math.random()*1e9|0));
    this.s=o.start??40;this.s0=this.s;this.x=0;this.y=height(0,this.s);this.v=30;this.vy=0;this.vx=0;
    this.L=1;this.t=0;this.air=0;this.grounded=true;this.combo=0;this.bestCombo=0;this.rot=0;this.flipT=0;this.flipsAir=0;
    this.inv=0;this.score=0;this.orbs=0;this.perfects=0;this.flips=0;this.whales=0;this.rings=0;this.arches=0;this.maxAir=0;this.maxV=0;this.crashes=0;
    this.world=0;this.over=false;this.ents=[];this.ev=[];this.genS=this.s+70;this.nextWhale=this.s+700;this.nextGate=this.s0+GATE;this.boost=0;this.gates=0;this.attract=!!o.attract;this.popT=-9;
    while(!(slope(0,this.s)<-.1&&slope(0,this.s-5)>-.1))this.s+=1;this.s0=this.s;this.y=height(0,this.s);this.genS=this.s+70;this.nextWhale=this.s+700;this.nextGate=this.s0+GATE;
  }
  emit(k,d){this.ev.push(Object.assign({k},d))}
  get dist(){return this.s-this.s0}
  get pace(){const d=this.dist;return 29+15*(1-Math.exp(-d/5200))+d*.00042}
  add(points,label){const p=Math.round(points*(1+Math.min(this.combo,10)*.1));this.score+=p;if(label)this.emit('pts',{p,label})}
  gen(){
    const r=this.r;
    while(this.genS<this.s+620){
      // next crest
      let s=this.genS;const x0=(r()*2-1)*26;
      while(!(slope(x0,s)>0&&slope(x0,s+3)<=0))s+=3;
      const d=s-this.s0,hard=clamp(d/5000,0,1);
      const E=(k,x,ss,dy,e)=>{const o=Object.assign({k,x,s:ss,y:height(x,ss)+dy,on:true,a:r()*6.28,w:Math.floor((ss-this.s0)/GATE)},e);this.ents.push(o);return o};
      if(s>this.nextGate-45&&s<this.nextGate+45){}
      else if(s>this.nextWhale&&d>500){E('whale',0,s+34,0,{dir:r()<.5?1:-1,t:-1});this.nextWhale=s+900+r()*700;
        for(let i=0;i<8;i++)E('orb',0,s+6+i*7,1.6+Math.sin(i/7*3.14)*5)}
      else{
        const p=r();
        if(p<.34){const n=7+(r()*4|0),cr=height(x0,s),dx=(r()*2-1)*1.3;for(let i=0;i<n;i++){const q=i/(n-1);const e=E('orb',clamp(x0+dx*i,-HALF+3,HALF-3),s+8+i*7.5,0);e.y=Math.max(cr+3+Math.sin(q*3.14)*9-q*7,height(e.x,e.s)+1.5)}}
        else if(p<.6){const n=8;for(let i=0;i<n;i++)E('orb',clamp(x0+Math.sin(i*.6)*3,-HALF+3,HALF-3),s+10+i*5.2,1.4)}
        else if(p<.74){const e=E('ring',x0,s+34+r()*14,0);e.y=height(x0,s)+5+r()*6;for(let i=1;i<5;i++){const o=E('orb',x0,e.s+i*6,0);o.y=Math.max(e.y-i*i*.45,height(x0,o.s)+1.5)}}
        else if(p<.86){E('arch',clamp(x0,-24,24),s+50,-1.5);for(let i=0;i<5;i++)E('orb',clamp(x0,-24,24),s+38+i*6,1.5)}
        else if(d>600){E('ribs',clamp(x0,-24,24),s+48,-1.4);for(let i=0;i<7;i++)E('orb',clamp(x0,-24,24),s+30+i*6,1.5)}
        if(d>260){const n=(r()<.35+hard*.5?1:0)+(r()<hard*.8?1:0)+(r()<hard*.5?1:0);
          for(let i=0;i<n;i++){const x=(r()*2-1)*36,ss=s+18+r()*70,R=2+r()*1.6;
            if(this.ents.some(e=>e.on&&Math.abs(e.s-ss)<16&&Math.abs(e.x-x)<(e.k=='orb'?6:16)))continue;
            E('rock',x,ss,-1,{R,H:7+r()*9+hard*4})}}
        if(r()<.085+.03*hard){const x=(r()*2-1)*34,e=E('stone',x,s+24,0);e.y=height(x,s)+7}
      }
      // scenery outside the lane
      for(let i=0;i<2;i++){const sg=r()<.5?-1:1,x=sg*(66+r()*120);E('deco',x,s+r()*80,-3,{v:r()*3|0,R:.8+r()*1.3})}
      if(this.nextGate<s+120&&this.nextGate>s-60&&!this.ents.some(e=>e.k=='gate'&&e.s==this.nextGate))E('gate',0,this.nextGate,0);
      this.genS=s+62+r()*14;
    }
    if(this.ents.length&&this.ents[0].s<this.s-60)this.ents=this.ents.filter(e=>e.s>this.s-60||(e.k=='whale'&&e.t>=0&&e.t<5));
  }
  crash(){if(this.inv>0)return;this.v*=.42;this.L-=.09;this.combo=0;this.inv=1.6;this.rot=0;this.flipT=0;this.flipsAir=0;this.crashes++;this.emit('crash')}
  predict(hold){ // where would we land?
    let s=this.s,y=this.y,v=this.v,vy=this.vy,g=this.g(hold);for(let i=0;i<70;i++){vy-=g*.06;y+=vy*.06;s+=v*.06;if(y<height(this.x,s))break}
    const m=slope(this.x,s),d=Math.atan(m)-Math.atan2(vy,v);return{s,m,d,good:m<-.1&&d<.58}
  }
  g(h){return h?54+this.up.dive*2.5+(this.board.dive||0):13-this.up.wing*.7-(this.board.wing||0)}
  flip(){if(!this.grounded&&this.flipT<=0&&this.air>.12&&!this.over){this.flipT=1;this.emit('flip');return true}}
  step(dt,inp){
    this.t+=dt;this.gen();
    if(this.inv>0)this.inv-=dt;if(this.boost>0)this.boost-=dt;
    const hold=inp.hold&&!this.over,st=this.over?0:clamp(inp.steer||0,-1,1);
    this.vx+=(st*25-this.vx)*Math.min(1,dt*7);this.x+=this.vx*dt;if(Math.abs(this.x)>HALF){this.x=clamp(this.x,-HALF,HALF);this.vx*=.5}
    const g=this.g(hold),sp=Math.hypot(this.v,this.vy)+1e-4;
    const drag=.00155*sp*sp/(1+(this.board.speed||0));
    this.v-=drag*dt*(this.v/sp);this.vy-=g*dt;
    this.s+=this.v*dt;this.y+=this.vy*dt;
    const h=height(this.x,this.s),m=slope(this.x,this.s);
    if(this.y<=h+.02){
      const n=Math.sqrt(1+m*m),diff=Math.atan(m)-Math.atan2(this.vy,this.v);let u=(this.v+this.vy*m)/n;
      if(!this.grounded){
        const A=this.air;
        if(this.flipT>0&&A>.2&&this.rot<5.1&&this.rot>.5){this.y=h;this.crash();u=Math.max(this.v,12)}
        else if(A>.3){
          if(this.flipsAir)this.add(this.flipsAir*60*this.flipsAir,this.flipsAir>1?this.flipsAir+'x flip':'Flip');
          if(this.flipsAir)this.L+=.018*this.flipsAir;
          if(diff<.58&&m<-.1){this.combo++;this.perfects++;this.bestCombo=Math.max(this.combo,this.bestCombo);u+=5+Math.min(this.combo,8)*.7;this.L+=.012;this.add(25,null);this.emit('perfect',{n:this.combo,A})}
          else if(diff>.8&&A>.6){if(this.combo)this.emit('lost');this.combo=0;u*=1-.3*clamp((diff-.7)*1.3,0,1);this.emit('thud',{d:diff})}
          else this.emit('land',{d:diff});
        }
        this.maxAir=Math.max(this.maxAir,A);this.air=0;this.flipsAir=0;this.flipT=0;this.rot=0;
      }
      this.grounded=true;u-=(hold&&m>.05?7:1.2)*dt;
      if(this.boost>0)u+=14*dt;
      u=Math.max(u,this.over?0:15);if(this.over)u=Math.max(0,u-22*dt);
      this.y=h;this.v=u/n;this.vy=this.v*m;
      // the wing opens at the top of a dune and throws you up
      if(!hold&&!this.over&&this.v>21&&m>.03&&slope(this.x,this.s+5)<.1&&this.t-this.popT>.8){this.popT=this.t;this.vy=this.v*Math.max(m,.16)+3+(this.v-21)*.16;this.emit('pop')}
    }else{
      if(this.y>h+.25){if(this.grounded){this.grounded=false;this.emit('jump')}this.air+=dt}
      if(this.flipT>0){this.rot+=dt*9.4;if(this.rot>=6.283){this.rot=0;this.flipT=0;this.flipsAir++;this.flips++;this.emit('flipdone',{n:this.flipsAir})}}
    }
    this.maxV=Math.max(this.maxV,sp);
    // things
    const mag=2.5+this.up.magnet*1.1+(this.board.magnet||0);
    for(const e of this.ents){if(!e.on)continue;const ds=e.s-this.s;
      if(e.k=='whale'){if(e.t<0&&ds<this.v*2.15&&ds>0){e.t=0;e.y=height(0,e.s);this.emit('whale')}else if(e.t>=0){e.t+=dt;if(!e.done&&ds<0){e.done=1;this.whales++;this.add(250,'Under the whale');this.L+=.04}}continue}
      if(ds>14||ds<-8)continue;const dx=e.x-this.x,dy=e.y-(this.y+1.2);
      if(e.k=='orb'||e.k=='stone'){const R=e.k=='stone'?mag+1.5:mag,d=Math.hypot(dx,dy,ds);
        if(d<R+1.5&&d>.1){const p=Math.min(1,dt*9);e.x-=dx*p;e.y-=dy*p;}
        if(d<R||(Math.abs(ds)<this.v*dt+1&&Math.hypot(dx,dy)<R)){e.on=false;if(e.k=='orb'){this.orbs++;this.score+=5;this.L+=.0035;this.emit('orb',{e})}else{this.L+=.16;this.add(50,'Sunstone');this.emit('stone',{e})}}}
      else if(e.k=='rock'){if(!this.over&&Math.abs(ds)<e.R*.8+.5&&Math.abs(dx)<e.R*.75+.6&&this.y<e.y+e.H*.92)this.crash()}
      else if(ds<=0&&!e.done){e.done=1;
        if(e.k=='ring'&&Math.hypot(dx,dy)<5.6){this.rings++;this.boost=1;this.v+=9;this.vy=Math.max(this.vy,7);this.add(40,'Wind ring');this.emit('ring',{e})}
        if(e.k=='arch'&&Math.abs(dx)<8&&this.y<e.y+14){this.arches++;this.add(60,'Through the arch');this.emit('arch')}
        if(e.k=='ribs'&&Math.abs(dx)<7&&this.y<e.y+11){this.arches++;this.add(80,'Bone tunnel');this.emit('arch')}
        if(e.k=='gate'){this.world++;this.gates++;this.L+=.3;this.add(300,null);this.emit('gate',{w:this.world});this.nextGate+=GATE}
      }
    }
    this.score+=this.v*dt*.5;
    if(!this.over&&!this.attract){
      const cap=1,df=this.v-this.pace;let dl=clamp(df*.0042,-.058,.03);if(this.combo>=4&&dl<0)dl*=.35;dl*=dl<0?1/(1+this.up.sun*.07+(this.board.sun||0)):1;
      if(this.t<5)dl=Math.max(dl,0);
      this.L=Math.min(cap,this.L+dl*dt);
      if(this.L<=0){this.L=0;this.over=true;this.emit('over')}
    }else if(this.attract)this.L=.82;
  }
}
// Simple robot rider, used for the title screen and for tests
export function robot(run,st={},skill=1){
  const look=8;let hold;
  if(run.grounded)hold=slope(run.x,run.s)<-.1;else{const a=run.predict(true);hold=(run.air>.45&&a.good&&a.m<-.2)||(st.h&&a.m<-.1);st.h=hold}
  st.q=st.q||[];st.q.push(hold);const lag=Math.round((1-skill)*26);hold=st.q.length>lag?st.q.splice(0,st.q.length-lag)[0]:false;
  let tx=run.x,best=1e9;for(const e of run.ents){const d=e.s-run.s;if(!e.on||d<4||d>90)continue;if(e.k!='deco'&&e.k!='rock'&&e.k!='gate'&&e.k!='whale'&&d<best){best=d;tx=e.x}}
  for(const e of run.ents){const d=e.s-run.s;if(e.k=='rock'&&d>0&&d<55&&Math.abs(e.x-run.x)<e.R+3)tx=run.x+(e.x>run.x?-12:12)}
  if(!run.grounded&&run.flipT<=0&&skill>.6){const p=run.predict(false);if((p.s-run.s)/run.v>1.15)run.flip()}
  return{hold,steer:clamp((tx-run.x)*.3,-1,1)}
}
