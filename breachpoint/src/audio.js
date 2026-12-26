// All the sound. Every effect is built in code, sample by sample (no audio files), then played in 3D:
// sounds come from where they happen, get duller behind walls, and echo differently in the open and under the arcade.
// The music is original: it is played live by a small synthesiser (pad, bass, plucked notes).
const SR=44100,R=Math.random,rr=(a,b)=>a+R()*(b-a),TAU=Math.PI*2,isF=f=>typeof f=='function';
const buf=s=>new Float32Array(Math.max(1,Math.round(s*SR))),white=s=>{const o=buf(s);for(let i=0;i<o.length;i++)o[i]=R()*2-1;return o};
const brown=s=>{const o=buf(s);let l=0;for(let i=0;i<o.length;i++){l=(l+(R()*2-1)*.02)/1.02;o[i]=l*3.5}return o};
function lp(x,f,n=1){let o=x;for(let k=0;k<n;k++){const y=new Float32Array(o.length),fn=isF(f);let s=0,a=fn?0:1-Math.exp(-TAU*f/SR);for(let i=0;i<o.length;i++){if(fn&&!(i&31))a=1-Math.exp(-TAU*Math.max(10,f(i/SR))/SR);s+=a*(o[i]-s);y[i]=s}o=y}return o}
function hp(x,f,n=1){let o=x;for(let k=0;k<n;k++){const l=lp(o,f),y=new Float32Array(o.length);for(let i=0;i<y.length;i++)y[i]=o[i]-l[i];o=y}return o}
function bp(x,f,q){const o=new Float32Array(x.length),fn=isF(f),d=1/q;let l=0,b=0,g=fn?0:2*Math.sin(Math.PI*Math.min(f,6800)/SR);for(let i=0;i<x.length;i++){if(fn&&!(i&15))g=2*Math.sin(Math.PI*Math.min(Math.max(20,f(i/SR)),6800)/SR);l+=g*b;const h=x[i]-l-d*b;b+=g*h;o[i]=b*d}return o}
const env=(x,fn)=>{const n=x.length;for(let i=0;i<n;i++)x[i]*=fn(i/SR,i/n);return x};
const mix=(d,s,at=0,g=1)=>{const o=Math.round(at*SR);for(let i=0;i<s.length&&i+o<d.length;i++)d[i+o]+=s[i]*g;return d};
const norm=(x,p=.9)=>{let m=0;for(let i=0;i<x.length;i++){const v=Math.abs(x[i]);if(v>m)m=v}if(m>0){const k=p/m;for(let i=0;i<x.length;i++)x[i]*=k}return x};
const sat=(x,k)=>{for(let i=0;i<x.length;i++)x[i]=Math.tanh(x[i]*k);return x};
const fade=(x,a=.002,r=.012)=>{const n=x.length,A=Math.min(n,a*SR|0),B=Math.min(n,r*SR|0);for(let i=0;i<A;i++)x[i]*=i/A;for(let i=0;i<B;i++)x[n-1-i]*=i/B;return x};
const loopify=(x,f=.25)=>{const F=f*SR|0,n=x.length-F,o=x.slice(0,n);for(let i=0;i<F;i++){const w=i/F;o[i]=x[i]*Math.sqrt(w)+x[n+i]*Math.sqrt(1-w)}return o};
const modal=(dur,modes)=>{const o=buf(dur);for(const[f,d,a]of modes){if(f>SR*.45)continue;const w=TAU*f/SR,ph=R()*TAU,k=Math.exp(-1/(d*SR));let e=a;for(let i=0;i<o.length&&e>1e-4;i++){o[i]+=e*Math.sin(w*i+ph);e*=k}}return fade(o,.0004,.004)};
// a gunshot: the crack, the body of the bang, the thump, the mechanism, and the echo off the houses
const gun=(len,crack,bodyF,bodyD,low,mech,tail)=>()=>{const o=buf(len);mix(o,env(white(.03),t=>Math.exp(-t*170)),0,crack);mix(o,env(lp(white(len*.5),t=>bodyF*Math.exp(-t*bodyD)+240,2),t=>Math.exp(-t*(bodyD*.75))),0,1.3);
 mix(o,modal(.4,[[rr(low,low*1.2),.085,1.4],[rr(low*2,low*2.4),.055,.8],[rr(low*4,low*4.6),.03,.4]]),0,1.2);if(mech)mix(o,modal(.1,[[rr(2300,3100),.012,.5],[rr(900,1300),.02,.4]]),.045,mech);
 mix(o,env(bp(white(len*.9),rr(700,1200),.7),t=>Math.exp(-t*tail)*.6),.03,.42);return norm(sat(fade(o,.0003,.2),2.2),.98)};
const G={ar:gun(1,1.6,5200,15,62,.5,5),smg:gun(.7,1.3,6500,24,90,.6,8),sg:gun(1.4,1.8,3600,9,46,0,3.6),dmr:gun(1.3,1.8,4600,11,54,.4,3.8),snp:gun(1.8,2,3800,7,40,0,2.6),lmg:gun(1,1.6,4400,13,52,.6,4.6),pst:gun(.6,1.4,6200,26,105,.7,9),rev:gun(1,1.7,4800,14,70,0,5),
 step(){const o=buf(.3);mix(o,env(lp(white(.06),rr(900,1500)),t=>Math.exp(-t*90)),0,.9);mix(o,modal(.12,[[rr(110,150),.03,.8],[rr(210,280),.02,.4]]),0,.7);mix(o,env(bp(white(.05),rr(2600,4200),1.4),t=>Math.exp(-t*140)),.004,.5);mix(o,env(hp(white(.03),3000),t=>Math.exp(-t*200)),.03,.18);return norm(fade(o),.8)},
 land(){const o=buf(.4);mix(o,modal(.3,[[rr(60,80),.08,1.2],[rr(120,160),.05,.6]]),0,1);mix(o,env(lp(white(.12),700,2),t=>Math.exp(-t*40)),0,1.2);mix(o,env(bp(white(.05),3000,1),t=>Math.exp(-t*120)),.01,.4);return norm(fade(o),.85)},
 cloth(){const o=env(bp(white(.22),t=>900+2600*Math.sin(Math.PI*Math.min(1,t/.2)),.8),(t,u)=>Math.sin(Math.PI*u)**2);return norm(fade(o,.01,.05),.5)},
 stone(){const o=buf(.35);mix(o,env(hp(white(.02),1800),t=>Math.exp(-t*260)),0,1.4);mix(o,modal(.2,[[rr(1900,2700),.02,.6],[rr(3600,5200),.012,.5],[rr(700,1100),.03,.5]]),0,1);mix(o,env(bp(white(.3),rr(1500,2500),.9),t=>Math.exp(-t*22)*.5),.01,.5);return norm(fade(o),.8)},
 metal(){const k=rr(.8,1.3),o=buf(.5);mix(o,modal(.45,[[720*k,.09,.8],[1570*k,.12,.7],[2890*k,.08,.6],[4320*k,.05,.4],[6100*k,.03,.3]]),0,1);mix(o,env(hp(white(.012),2500),t=>Math.exp(-t*400)),0,1);return norm(fade(o),.8)},
 wood(){const o=buf(.3);mix(o,modal(.2,[[rr(240,330),.03,1],[rr(520,700),.02,.6],[rr(1200,1700),.012,.4]]),0,1);mix(o,env(bp(white(.05),rr(2200,3600),1.2),t=>Math.exp(-t*160)),0,.9);return norm(fade(o),.8)},
 ric(){const f0=rr(2600,4200),o=buf(.5);let ph=0;for(let i=0;i<o.length;i++){const t=i/SR;ph+=TAU*(f0*Math.exp(-t*3.2)+400)/SR;o[i]=Math.sin(ph)*Math.exp(-t*9)*Math.min(1,t*900)}mix(o,env(hp(white(.02),3000),t=>Math.exp(-t*300)),0,.6);return norm(fade(o),.5)},
 thud(){const o=buf(.3);mix(o,modal(.2,[[rr(90,120),.05,1.2],[rr(180,240),.03,.6]]),0,1);mix(o,env(lp(white(.08),900,2),t=>Math.exp(-t*60)),0,1.3);return norm(fade(o),.9)},
 whiz(){const o=env(bp(white(.22),t=>5200-9000*t,5),(t,u)=>Math.sin(Math.PI*u)**1.5);return norm(fade(o,.004,.03),.7)},
 swish(){const o=env(bp(white(.26),t=>700+3800*Math.sin(Math.PI*Math.min(1,t/.2)),2.2),(t,u)=>Math.sin(Math.PI*u)**2);return norm(fade(o,.01,.06),.7)},
 magout(){const o=buf(.3);mix(o,modal(.08,[[rr(1500,1900),.014,.7],[rr(3000,3700),.01,.5],[rr(600,800),.02,.5]]),0,1);mix(o,env(bp(white(.1),1400,1.5),t=>Math.exp(-t*50)),.03,.5);return norm(fade(o),.6)},
 magin(){const o=buf(.3);mix(o,modal(.1,[[rr(900,1200),.02,.8],[rr(2100,2600),.014,.6],[rr(420,520),.03,.6]]),0,1);mix(o,env(hp(white(.012),2200),t=>Math.exp(-t*480)),.002,.6);mix(o,modal(.06,[[rr(1700,2100),.01,.5]]),.09,.6);return norm(fade(o),.7)},
 bolt(){const o=buf(.36);mix(o,modal(.08,[[rr(2300,2700),.012,.7],[rr(4100,4700),.008,.5],[rr(900,1100),.02,.5]]),0,1);mix(o,modal(.1,[[rr(1700,2000),.016,.8],[rr(3200,3600),.01,.5],[rr(700,820),.025,.6]]),.13,1);mix(o,env(hp(white(.012),2500),t=>Math.exp(-t*500)),.13,.5);return norm(fade(o),.6)},
 dry(){return norm(fade(modal(.08,[[rr(2600,3200),.008,.8],[rr(1200,1500),.012,.5]])),.4)},
 pin(){const o=buf(.3);mix(o,modal(.2,[[rr(3800,4600),.05,.5],[rr(6100,7000),.03,.3]]),0,1);mix(o,env(hp(white(.015),3000),t=>Math.exp(-t*380)),.06,.6);return norm(fade(o),.4)},
 bounce(){const k=rr(.9,1.2);return norm(fade(modal(.2,[[1250*k,.03,.8],[2700*k,.02,.6],[4400*k,.012,.3],[520*k,.03,.4]])),.5)},
 boom(){const o=buf(2.6);mix(o,env(white(.05),t=>Math.exp(-t*80)),0,1.8);mix(o,env(lp(white(1.8),t=>3400*Math.exp(-t*6)+110,2),t=>Math.exp(-t*3)),0,1.7);mix(o,modal(1.4,[[rr(33,40),.34,1.9],[rr(60,72),.24,1.2],[rr(104,128),.13,.6]]),0,1.7);mix(o,env(lp(brown(2.4),380),t=>Math.exp(-t*2)),.04,1.3);mix(o,env(bp(white(1.4),rr(1800,2600),1.2),t=>Math.exp(-t*4)*(.5+.5*Math.sin(t*90))),.25,.14);return norm(sat(fade(o,.0003,.6),2.6),.98)},
 bang(){const o=buf(1.2);mix(o,env(white(.04),t=>Math.exp(-t*120)),0,2);mix(o,env(hp(white(.5),t=>1500+2000*Math.exp(-t*20)),t=>Math.exp(-t*12)),0,1.2);mix(o,modal(.3,[[rr(90,110),.06,1]]),0,1);return norm(sat(fade(o,.0003,.3),2.4),.98)},
 hiss(){const o=env(bp(white(2.4),t=>3200+1500*Math.exp(-t*2),.8),t=>Math.min(1,t*30)*Math.exp(-t*1.4));mix(o,modal(.1,[[rr(700,900),.02,.8]]),0,.8);return norm(fade(o,.002,.5),.5)},
 beep(){const o=buf(.12);for(let i=0;i<o.length;i++){const t=i/SR;o[i]=(Math.sin(TAU*2350*t)+.4*Math.sin(TAU*4700*t))*Math.min(1,t*600)*Math.exp(-t*14)}return norm(fade(o,.001,.02),.5)},
 arm(){const o=buf(.7);for(let k=0;k<4;k++)mix(o,modal(.08,[[rr(2600,3000),.01,.7],[rr(1300,1500),.015,.5]]),k*.11,.7);for(let i=0;i<o.length;i++){const t=i/SR;if(t>.45)o[i]+=Math.sin(TAU*(1600+1400*(t-.45)/.25)*t)*.5*Math.min(1,(t-.45)*200)}return norm(fade(o,.001,.03),.6)},
 defused(){const o=buf(.9);let ph=0;for(let i=0;i<o.length;i++){const t=i/SR;ph+=TAU*(1900*Math.exp(-t*3.4)+120)/SR;o[i]=Math.sin(ph)*Math.exp(-t*3)*.8}mix(o,modal(.1,[[rr(1500,1800),.02,.8]]),0,1);return norm(fade(o,.001,.2),.6)},
 tick(){return norm(fade(modal(.05,[[rr(3600,4200),.006,1],[rr(7000,8000),.004,.6]])),.45)},
 ding(){const o=modal(.5,[[2637,.16,.7],[3951,.11,.5],[5274,.07,.3]]);mix(o,env(hp(white(.01),4000),t=>Math.exp(-t*600)),0,.4);return norm(fade(o,.0005,.1),.55)},
 hover(){return norm(fade(modal(.05,[[rr(1700,1800),.01,1],[3500,.006,.4]])),.16)},
 click(){const o=buf(.12);mix(o,modal(.1,[[880,.03,.8],[1760,.02,.5],[2640,.012,.3]]),0,1);mix(o,env(hp(white(.006),3000),t=>Math.exp(-t*900)),0,.5);return norm(fade(o),.4)},
 back(){return norm(fade(modal(.12,[[520,.035,.9],[1040,.02,.4]])),.35)},
 wind(){const o=buf(7),a=lp(white(7),t=>380+240*Math.sin(t*.9)+140*Math.sin(t*2.3),2),b=bp(white(7),t=>900+500*Math.sin(t*.6+1),2.5);for(let i=0;i<o.length;i++){const t=i/SR;o[i]=a[i]*(.6+.4*Math.sin(t*.7))+b[i]*.18*(.5+.5*Math.sin(t*1.3+2))}return norm(loopify(o,1),.5)},
 bird(){const o=buf(.9),n=2+(R()*4|0);let at=0;for(let k=0;k<n;k++){const f0=rr(3200,5200),d=rr(.05,.11),s=buf(d);let ph=0;for(let i=0;i<s.length;i++){const u=i/s.length;ph+=TAU*(f0*(1+.25*Math.sin(u*Math.PI*rr(1,3)))+rr(-60,60))/SR;s[i]=Math.sin(ph)*Math.sin(Math.PI*u)**2}mix(o,s,at,.8);at+=d+rr(.02,.09)}return norm(fade(o),.35)},
 bell(){return norm(fade(modal(4.5,[[220,2.6,1],[277,1.9,.5],[440,2.2,.7],[554,1.4,.4],[659,1.1,.35],[880,.9,.25],[1318,.5,.12]]),.002,.6),.6)},
 flap(){const o=env(lp(white(.5),t=>500+900*Math.abs(Math.sin(t*26)),2),t=>Math.abs(Math.sin(t*26))*Math.exp(-t*3));return norm(fade(o,.005,.1),.4)}};
const TAKES={ar:3,smg:3,sg:2,dmr:2,snp:2,lmg:3,pst:3,rev:2,step:6,land:2,stone:4,metal:3,wood:3,ric:3,thud:3,whiz:3,swish:2,bounce:3,boom:2,bird:5,cloth:2,tick:2};
async function makeSfx(tick){const out={},names=Object.keys(G);let i=0;for(const n of names){out[n]=[];for(let j=0;j<(TAKES[n]||1);j++)out[n].push(G[n]());if(tick&&!(++i%5))await tick(i/names.length)}return out}

export class Sound{constructor(){this.vol=.8;this.fxv=1;this.musv=.6;this.ambv=.7;this.b={};this.on=false}
 async prep(tick){this.data=await makeSfx(tick)}
 start(){if(this.c){this.c.resume?.();return}const A=window.AudioContext||window.webkitAudioContext;if(!A||!this.data)return;const c=this.c=new A({latencyHint:'interactive'});this.on=true;this.coarse=matchMedia('(pointer:coarse)').matches;
  for(const n in this.data)this.b[n]=this.data[n].map(x=>{const b=c.createBuffer(1,x.length,SR);b.getChannelData(0).set(x);return b});this.data=null;
  const m=this.m=c.createGain();m.gain.value=this.vol;const k=c.createDynamicsCompressor();k.threshold.value=-12;k.knee.value=8;k.ratio.value=6;k.attack.value=.004;k.release.value=.25;m.connect(k);k.connect(c.destination);
  this.fx=c.createGain();this.fx.gain.value=this.fxv;this.fx.connect(m);this.mus=c.createGain();this.mus.gain.value=0;this.mus.connect(m);this.amb=c.createGain();this.amb.gain.value=this.ambv;this.amb.connect(m);
  // two echoes: the open street (a slap off the house fronts) and a covered place (the arcade, a gateway)
  const send=this.send=c.createGain(),ir=(dur,decay,bright,taps)=>{const n=c.sampleRate*dur|0,b=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const x=b.getChannelData(ch);let l=0;for(let i=0;i<n;i++){const t=i/n;l+=(bright*(1-t)+.04)*((R()*2-1)-l);x[i]=l*Math.exp(-i/c.sampleRate*6.9/decay)*Math.min(1,i/(c.sampleRate*.006))}for(let e=0;e<taps;e++)x[(.02+R()*.16)*c.sampleRate|0]+=(R()<.5?-1:1)*.7*(1-e/taps)}return b};
  const rv=(dur,decay,bright,taps,g)=>{const cv=c.createConvolver();cv.buffer=ir(dur,decay,bright,taps);const w=c.createGain();w.gain.value=g;send.connect(cv);cv.connect(w);w.connect(this.fx);return w};this.wetOut=rv(1.6,1.1,.5,7,.4);this.wetIn=rv(2.2,1.7,.6,12,0);
  const loop=(name,g,dst)=>{const s=c.createBufferSource();s.buffer=this.b[name][0];s.loop=true;const gn=c.createGain();gn.gain.value=g;s.connect(gn);gn.connect(dst);s.start(0,R()*s.buffer.duration);return gn};this.windG=loop('wind',.5,this.amb);this.nextBird=3;this.nextBell=20}
 pan(x,y,z,ref=2,roll=1.2,wet=.3){const c=this.c,p=c.createPanner();p.panningModel=this.coarse?'equalpower':'HRTF';p.distanceModel='inverse';p.refDistance=ref;p.rolloffFactor=roll;if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z);p.connect(this.fx);const s=c.createGain();s.gain.value=wet;p.connect(s);s.connect(this.send);p._s=s;return p}
 listen(x,y,z,yaw){if(!this.c)return;const l=this.c.listener,fx=-Math.sin(yaw),fz=-Math.cos(yaw);if(l.positionX){l.positionX.value=x;l.positionY.value=y;l.positionZ.value=z;l.forwardX.value=fx;l.forwardY.value=0;l.forwardZ.value=fz;l.upX.value=0;l.upY.value=1;l.upZ.value=0}else{l.setPosition(x,y,z);l.setOrientation(fx,0,fz,0,1,0)}}
 set(p,v,t=.2){if(this.c&&p)p.setTargetAtTime(v,this.c.currentTime,t)}
 // play one take of a sound. pos = where it is (leave out for sounds in your own head). occ = behind a wall. dst = which volume it follows.
 play(name,{g=1,pos,rate=1,vary=.05,at=0,occ=0,wet=.25,ref,pan=0,amb=0}={}){const c=this.c,bs=this.b[name];if(!c||!bs||c.state!='running')return;const s=c.createBufferSource();s.buffer=bs[R()*bs.length|0];s.playbackRate.value=rate*(1+(R()-.5)*2*vary);const gn=c.createGain();gn.gain.value=g*(occ?.55:1);let head=s;const nodes=[s,gn],dst=amb?this.amb:this.fx;
  if(occ){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=900;head.connect(f);head=f;nodes.push(f)}head.connect(gn);
  if(pos){const p=this.pan(pos[0],pos[1]??1.2,pos[2],ref||2,1.2,wet+(occ?.25:0));gn.connect(p);nodes.push(p,p._s)}else{if(pan&&c.createStereoPanner){const sp=c.createStereoPanner();sp.pan.value=pan;gn.connect(sp);sp.connect(dst);nodes.push(sp)}else gn.connect(dst);if(wet){const w=c.createGain();w.gain.value=wet;gn.connect(w);w.connect(this.send);nodes.push(w)}}
  s.onended=()=>{for(const n of nodes)try{n.disconnect()}catch{}};s.start(c.currentTime+at)}
 tone({t=.3,f=200,f2=f,g=.2,type='sine',at=0,dst}){if(!this.c||this.c.state!='running')return;const c=this.c,T=c.currentTime+at,s=c.createOscillator();s.type=type;s.frequency.setValueAtTime(f,T);s.frequency.exponentialRampToValueAtTime(Math.max(10,f2),T+t);const gn=c.createGain();gn.gain.setValueAtTime(0,T);gn.gain.linearRampToValueAtTime(g,T+.008);gn.gain.setValueAtTime(g,T+t*.7);gn.gain.linearRampToValueAtTime(0,T+t);s.connect(gn);gn.connect(dst||this.fx);s.onended=()=>gn.disconnect();s.start(T);s.stop(T+t+.02)}
 // ---- the game calls these ----
 ui(n){this.play(n,{g:.8,wet:0,vary:.02})}
 chord(notes,{g=.07,t=1.2,type='triangle',gap=0}={}){notes.forEach((n,i)=>this.tone({f:440*2**((n-69)/12),t,g,type,at:i*gap}))}
 win(){this.chord([62,69,74,78],{gap:.09,t:1.5})}lose(){this.chord([62,65,68],{gap:.12,t:1.6,type:'sine',g:.09})}horn(){this.chord([50,57,62],{t:.7,type:'sawtooth',g:.035})}rankup(){this.chord([62,66,69,74,78,81],{gap:.08,t:1.8})}
 // each frame: wind, birds, the far bell; indoor = under the arcade or a gateway
 ambience(dt,indoor,inGame){if(!this.c)return;this.set(this.wetOut.gain,indoor?.15:.42,.4);this.set(this.wetIn.gain,indoor?.6:0,.4);this.nextBird-=dt;this.nextBell-=dt;
  if(this.nextBird<=0){this.nextBird=rr(2,9);const a=R()*6.28;this.play('bird',{g:rr(.25,.6),pan:Math.sin(a),amb:1,wet:.4,vary:.15})}
  if(this.nextBell<=0){this.nextBell=rr(45,90);for(let i=0;i<3;i++)this.play('bell',{g:.16,at:i*2.1,pan:-.2,amb:1,wet:.6,vary:0})}}
 volume(v,fx,mus,amb){this.vol=v;this.fxv=fx;this.musv=mus;this.ambv=amb;if(this.m){this.m.gain.value=v;this.fx.gain.value=fx;this.amb.gain.value=amb;if(this.musOn)this.set(this.mus.gain,mus*.5,.3)}}
 /* ---- music: D minor, slow. A pad holds each chord, a bass pulses under it, a plucked line wanders on top ---- */
 music(on,tense){this.musOn=on;this.tense=tense;if(!this.c)return;this.set(this.mus.gain,on?this.musv*(tense?.4:.5):0,on?.8:.4);if(on&&!this.seq){this.bar=0;this.nextT=this.c.currentTime+.1;this.seq=setInterval(()=>this.schedule(),200)}if(!on&&this.seq){clearInterval(this.seq);this.seq=null}}
 schedule(){const c=this.c;if(!c||c.state!='running')return;const BAR=60/76*4,CH=[[38,57,62,65,69],[34,58,62,65,70],[41,57,60,65,69],[36,55,60,64,67]],hz=n=>440*2**((n-69)/12);
  while(this.nextT<c.currentTime+.6){const T=this.nextT,ch=CH[this.bar%4],tense=this.tense;
   if(!tense)for(const n of ch.slice(1)){for(const det of[-6,5]){const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type='sawtooth';o.frequency.value=hz(n);o.detune.value=det;f.type='lowpass';f.frequency.setValueAtTime(300,T);f.frequency.linearRampToValueAtTime(950,T+BAR*.5);f.frequency.linearRampToValueAtTime(350,T+BAR);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(.05,T+BAR*.3);g.gain.linearRampToValueAtTime(0,T+BAR*1.05);o.connect(f);f.connect(g);g.connect(this.mus);o.start(T);o.stop(T+BAR*1.1);o.onended=()=>g.disconnect()}}
   for(let i=0;i<(tense?16:8);i++){const t=T+i*BAR/(tense?16:8),o=c.createOscillator(),g=c.createGain();o.type=tense?'square':'triangle';o.frequency.value=hz(ch[0]+(tense?0:i%4==3?12:0));g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(tense?.06:.16,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+(tense?.1:.3));o.connect(g);g.connect(this.mus);o.start(t);o.stop(t+.34);o.onended=()=>g.disconnect()}
   if(!tense){const sc=[62,65,67,69,72,74,77],seedv=this.bar*7;for(let i=0;i<8;i++){if(((seedv+i*5)%7)<3)continue;const t=T+i*BAR/8,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=hz(sc[(seedv+i*3)%7]+12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07,t+.005);g.gain.exponentialRampToValueAtTime(.001,t+.9);o.connect(g);g.connect(this.mus);const w=c.createGain();w.gain.value=.5;g.connect(w);w.connect(this.send);o.start(t);o.stop(t+1);o.onended=()=>{g.disconnect();w.disconnect()}}}
   this.bar++;this.nextT+=BAR}}}
