// Rules only: no drawing in here, so robot players can test it fast.
export const ZL=1500, ZONES=['Open Sea','Fractal Canyon','Drowned City','Steam Fields'];
export const DIFF={chill:{pull:.62,time:1.35,sp:.86,den:.5,hit:18},normal:{pull:1,time:1.1,sp:1,den:.66,hit:25},wild:{pull:1.3,time:.92,sp:1.16,den:.8,hit:30}};
export const LANES=[-26,-13,0,13,26];
export class Game{
  constructor(ocean,emit=()=>{}){this.ocean=ocean;this.emit=emit;this.reset('normal')}
  reset(diff,rnd=Math.random){
    this.diff=diff;this.D=DIFF[diff];this.rnd=rnd;this.t=0;this.d=0;this.x=0;this.y=5;this.tx=0;this.ty=5;this.vx=0;this.vy=0;
    this.speed=52*this.D.sp;this.gap=88;this.meter=.35;this.boost=0;this.inv=0;this.mult=1;this.mt=0;this.score=0;this.coins=0;this.obs=[];this.sparks=[];
    this.next=190;this.fl=2;this.lastD=60;this.lastX=0;this.zone=-1;this.over=false;this.rows=0;this.skim=0;this.near=0;this.wh=0;this.slow=0;this.skimT=0;this.smash=0;
  }
  get level(){return this.d/ZL}
  row(d){
    const r=this.rnd,z=Math.floor(d/ZL)%4,L=d/ZL,den=Math.min(.95,this.D.den*(.55+.45*Math.min(1,L*1.6))+L*.035);
    let step=(r()<.5?-1:1)*(r()<Math.min(.5,L*.25)?2:1),f=this.fl+step;if(f<0||f>4)f=this.fl-step;f=Math.max(0,Math.min(4,f));
    const edge=(d%ZL)>ZL-170||(d%ZL)<90;let up=2.3,k=r();
    if(edge){}
    else if(L>.35&&k<[.10,.24,.30,.24][z]){ // full-width bars: over or under
      f=this.fl;
      if(r()<.45){this.obs.push({k:'low',z,d,x:0,hx:40,hd:3,y0:-6,y1:7+Math.min(4,L*.5)});up=13+Math.min(4,L*.5)}
      else this.obs.push({k:'high',z,d,x:0,hx:44,hd:4,y0:10,y1:19+r()*6});
    }else for(let i=0;i<5;i++){
      if(i===f)continue;const x=LANES[i]+(r()-.5)*3;
      if(z===3&&r()<.3){this.obs.push({k:'vent',z,d,x,hx:5,hd:5,y0:0,y1:60,s:r()});continue}
      if(r()>den)continue;
      if(z===2)this.obs.push({k:'tower',z,d:d+(r()-.5)*8,x,hx:4+r()*1.6,hd:4+r()*3,y0:-8,y1:r()<.3?9+r()*6:45+r()*50,s:r()});
      else if(z===0&&r()<.3)this.obs.push({k:'ship',z,d,x,hx:4,hd:12,y0:-2,y1:8.5,s:r()});
      else this.obs.push({k:'rock',z,d:d+(r()-.5)*10,x,hx:3.6+r()*2.2,hd:3.6+r()*2.2,y0:-8,y1:(r()<.35?8:20)+r()*(z===1?40:22),s:r()});
    }
    const X=LANES[f],n=Math.max(4,Math.round((d-this.lastD)/11));
    for(let i=1;i<=n;i++){const u=i/n,s=u*u*(3-2*u),h=up>5?2.3+(up-2.3)*Math.max(0,(u-.35)/.65):2.3;this.sparks.push({d:this.lastD+(d-this.lastD)*u,x:this.lastX+(X-this.lastX)*s,y:h+(this.lastUp>5?(this.lastUp-2.3)*Math.max(0,1-u*2.4):0),got:0})}
    this.lastUp=up;this.lastD=d;this.lastX=X;this.fl=f;this.rows++;
  }
  tryBoost(){if(!this.over&&this.boost<=0&&this.meter>=.999){this.boost=3.2;this.meter=0;this.emit('boost');return true}return false}
  bump(n){this.mult=Math.min(8,this.mult+n);this.mt=4}
  step(dt){
    if(this.over)return;
    const D=this.D;this.t+=dt;
    const z=Math.floor(this.d/ZL)%4;if(z!==this.zone){this.zone=z;this.emit('zone',z,Math.floor(this.d/ZL))}
    const base=(52+Math.min(46,this.level*7))*D.sp;
    this.slow=Math.max(0,this.slow-dt*1.2);const want=base*(this.boost>0?1.65:1)*(1-.4*this.slow);this.speed+=(want-this.speed)*Math.min(1,dt*4);
    const pd=this.d;this.d+=this.speed*dt;
    this.tx=Math.max(-33,Math.min(33,this.tx));this.ty=Math.max(1,Math.min(40,this.ty));
    this.wh=this.ocean?this.ocean.height(this.x,-this.d):0;
    const floor=this.wh+1.05,ax=(this.tx-this.x)*70-this.vx*15,ay=(Math.max(this.ty,floor)-this.y)*70-this.vy*15;
    this.vx+=ax*dt;this.vy+=ay*dt;this.x+=this.vx*dt;this.y+=this.vy*dt;if(this.y<floor){this.y=floor;this.vy=Math.max(this.vy,0)}
    const al=this.y-this.wh;this.skim=al<3.4?1:0;
    if(this.skim){this.skimT+=dt;if(this.skimT>1.2){this.skimT=0;this.bump(.25)}}else this.skimT=0;
    this.meter=Math.min(1,this.meter+dt*(this.skim?.10:0));
    if(this.boost>0){this.boost-=dt;if(this.boost<=0){this.inv=Math.max(this.inv,.8);this.emit('boostend')}}
    this.inv=Math.max(0,this.inv-dt);
    if((this.mt-=dt)<0&&this.mult>1)this.mult=Math.max(1,this.mult-dt*1.2);
    let g=-(2.5+Math.min(5.2,this.level*.55))*D.pull;g+=this.skim?2.5:0;if(al>14)g-=1.4;if(this.boost>0)g+=11;g+=Math.max(0,1-this.t/22)*1.6*D.pull;
    this.gap=Math.min(100,this.gap+g*dt);
    this.score+=this.speed*dt*.1*this.mult;
    while(this.next<this.d+1000){this.row(this.next);const tt=Math.max(.72,D.time*(1.18-Math.min(.42,this.next/ZL*.05)));this.next+=tt*(52+Math.min(46,this.next/ZL*7))*D.sp+10}
    for(const s of this.sparks)if(!s.got&&s.d<this.d+4&&s.d>pd-4&&Math.abs(s.x-this.x)<3.6&&Math.abs(s.y-this.y)<3.6){s.got=1;this.coins++;this.score+=5*this.mult;this.meter=Math.min(1,this.meter+.016);this.gap=Math.min(100,this.gap+.16);this.emit('spark',s)}
    for(const o of this.obs){
      if(o.dead)continue;
      if(o.d-o.hd<this.d+1.8&&o.d+o.hd>pd-1.8){
        const dx=Math.abs(o.x-this.x)-o.hx-1.3,dy=Math.max(o.y0-this.y-.6,this.y-.6-o.y1);
        if(o.k==='vent'){if(dx<1&&this.y<55){this.vy+=95*dt;this.ty=Math.min(26,this.ty+26*dt);this.meter=Math.min(1,this.meter+dt*.9);if(!o.used){o.used=1;this.bump(.5);this.emit('vent',o)}}continue}
        if(dx<0&&dy<0){
          if(this.boost>0){o.dead=1;this.score+=80*this.mult;this.smash++;this.bump(.5);this.emit('smash',o)}
          else if(this.inv<=0){this.gap-=D.hit;this.inv=1.5;this.slow=1;this.mult=1;o.dead=1;this.emit('hit',o)}
        }else o.min=Math.min(o.min??99,Math.max(dx,dy));
      }else if(!o.passed&&o.d+o.hd<this.d-1.8){o.passed=1;if(o.min<2.2&&this.inv<=0&&this.boost<=0){this.near++;this.score+=40*this.mult;this.gap=Math.min(100,this.gap+2.2);this.bump(.5);this.emit('near',o)}}
    }
    if(this.obs.length&&this.obs[0].d<this.d-60)this.obs.shift();
    while(this.sparks.length&&this.sparks[0].d<this.d-20)this.sparks.shift();
    if(this.gap<=0){this.gap=0;this.over=true;this.emit('over')}
  }
}
