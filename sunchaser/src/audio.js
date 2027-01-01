// All sound is made live, no files.
export class Snd{
 constructor(){this.on=true;this.mus=true}
 start(){if(this.c){if(this.c.state!='running')this.c.resume().catch(()=>{});return}
  try{const C=this.c=new(window.AudioContext||window.webkitAudioContext)();const m=this.m=C.createGain();m.gain.value=this.on?.8:0;const cp=C.createDynamicsCompressor();m.connect(cp);cp.connect(C.destination);
  const n=C.createBuffer(1,C.sampleRate*2,C.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nb=n;
  const loop=(ty,f,q)=>{const s=C.createBufferSource();s.buffer=n;s.loop=true;const b=C.createBiquadFilter();b.type=ty;b.frequency.value=f;b.Q.value=q;const g=C.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(m);s.start();return{b,g}};
  this.wind=loop('bandpass',500,.7);this.sand=loop('bandpass',2600,.5);
  // echo
  const dl=this.dl=C.createDelay(1);dl.delayTime.value=.33;const fb=C.createGain();fb.gain.value=.38;const lp=C.createBiquadFilter();lp.frequency.value=2400;dl.connect(lp);lp.connect(fb);fb.connect(dl);const w=C.createGain();w.gain.value=.5;lp.connect(w);w.connect(m);
  this.mg=C.createGain();this.mg.gain.value=.5;this.mg.connect(m);this.mg.connect(dl);this.step=0;this.nt=C.currentTime+.1;this.oi=0;this.ot=0}catch(e){this.c=null}}
 set(on,mus){this.on=on;this.mus=mus;if(this.c)this.m.gain.setTargetAtTime(on?.8:0,this.c.currentTime,.05)}
 pause(p){if(this.c)(p?this.c.suspend():this.c.resume()).catch(()=>{})}
 t(f,d=.3,v=.2,ty='sine',o={}){if(!this.c||!this.on)return;const C=this.c,t=(o.at||C.currentTime),s=C.createOscillator(),g=C.createGain();s.type=ty;s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.006));g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(g);let out=g;if(o.lp){const b=C.createBiquadFilter();b.frequency.value=o.lp;g.connect(b);out=b}out.connect(o.mus?this.mg:this.m);if(o.echo)out.connect(this.dl);s.start(t);s.stop(t+d+.05)}
 n(d,v,f0,f1,ty='bandpass',at){if(!this.c||!this.on)return;const C=this.c,t=at||C.currentTime,s=C.createBufferSource(),b=C.createBiquadFilter(),g=C.createGain();s.buffer=this.nb;b.type=ty;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(g);g.connect(m0(this));s.start(t,Math.random());s.stop(t+d)}
 ride(v,gr,hold,tm){if(!this.c)return;const t=this.c.currentTime,k=Math.min(1,v/65);this.wind.g.gain.setTargetAtTime((gr?.05:.13)*k+.015,t,.12);this.wind.b.frequency.setTargetAtTime(300+k*900+(hold?250:0),t,.15);this.sand.g.gain.setTargetAtTime(gr?.09*k+.01:0,t,.04);this.sand.b.frequency.setTargetAtTime(1500+k*2600,t,.08);this.ot-=tm;if(this.ot<0)this.oi=0}
 orb(){const s=[0,2,4,7,9,12,14,16,19,21,24];this.t(523*2**(s[Math.min(this.oi,10)]/12),.28,.13,'triangle',{echo:1});this.oi++;this.ot=1.1}
 ev(k,e){const P=(f,...a)=>this.t(f,...a);switch(k){
  case'orb':this.orb();break;case'pop':this.n(.35,.16,500,1800);break;case'flip':P(330,.3,.08,'triangle',{to:760});break;case'flipdone':P(880,.2,.09,'triangle',{echo:1});break;
  case'perfect':{const b=392*2**(Math.min(e.n,8)*2/12);[0,4,7].forEach((s,i)=>P(b*2**(s/12),.5,.1,'triangle',{at:this.c&&this.c.currentTime+i*.06,echo:1}));this.n(.3,.25,900,300,'lowpass');P(90,.2,.3,'sine',{to:50});break}
  case'land':this.n(.22,.18,700,250,'lowpass');break;case'thud':this.n(.3,.3,500,120,'lowpass');P(80,.25,.3,'sine',{to:40});break;
  case'crash':this.n(.6,.5,1400,120,'lowpass');P(160,.5,.3,'sawtooth',{to:45,lp:700});break;case'ring':this.n(.9,.3,400,3800);[0,7,12,19].forEach((s,i)=>P(440*2**(s/12),.6,.08,'sine',{at:this.c&&this.c.currentTime+i*.05,echo:1}));break;
  case'arch':P(523,.4,.1,'triangle',{echo:1});P(784,.5,.1,'triangle',{echo:1});break;case'stone':[0,4,7,11,14].forEach((s,i)=>P(587*2**(s/12),.9,.09,'sine',{at:this.c&&this.c.currentTime+i*.07,echo:1}));break;
  case'whale':P(95,2.6,.34,'sine',{to:210,a:.5,echo:1});P(142,2.4,.14,'triangle',{to:320,a:.6,echo:1});this.n(1.6,.4,120,700,'lowpass');break;
  case'gate':[0,4,7,12,16,19].forEach((s,i)=>P(392*2**(s/12),1.6,.09,'triangle',{at:this.c&&this.c.currentTime+i*.08,echo:1}));this.n(1.5,.3,300,4000);break;
  case'over':[7,3,0,-5].forEach((s,i)=>P(330*2**(s/12),1.2,.13,'triangle',{at:this.c&&this.c.currentTime+i*.22,echo:1}));break;case'btn':P(660,.1,.08,'triangle');break;case'buy':[0,5,9,12].forEach((s,i)=>P(523*2**(s/12),.35,.09,'triangle',{at:this.c&&this.c.currentTime+i*.06,echo:1}))}}
 // music: gets fuller as you go faster
 music(heat,world,low){if(!this.c||!this.on||!this.mus||this.c.state!='running')return;const C=this.c,root=[146.8,138.6,164.8,123.5,155.6][world%5],bt=60/108/2,sc=world%5==3?[0,3,5,7,10]:[0,2,4,7,9];if(this.nt<C.currentTime-.3)this.nt=C.currentTime+.05;
  while(this.nt<C.currentTime+.18){const i=this.step++,at=this.nt;this.nt+=bt;const bar=Math.floor(i/16)%4,ch=[0,-3,-5,-7][bar],N=(d,o=0)=>root*2**((sc[((d%5)+5)%5]+12*Math.floor(d/5)+ch+o*12)/12);
   if(i%16==0)for(const d of[0,2,4])this.t(N(d),bt*17,.05,'sawtooth',{at,a:.5,lp:420+heat*700,mus:1});
   if(i%8==0||(heat>.5&&i%8==5))this.t(N(0,-1),bt*3,.16,'triangle',{at,mus:1,lp:500});
   const pat=[0,2,4,7,5,4,2,4][i%8]+(bar==2?1:0);if(heat>.15||i%2==0)this.t(N(pat,1),.32,.035+heat*.035,'triangle',{at,mus:1});
   if(heat>.3&&i%4==0)this.t(105,.16,.2*heat+.06,'sine',{at,to:42,mus:0});if(heat>.45&&i%2==1)this.n(.05,.045*heat,7000,6000,'highpass',at);if(heat>.3&&i%8==4)this.n(.13,.1*heat,1900,1200,'bandpass',at);
   if(low&&i%4==0)this.t(root*.5,.3,.14,'sine',{at})}}
}
const m0=s=>s.m;
