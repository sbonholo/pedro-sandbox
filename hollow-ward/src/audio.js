// Plays the sounds from sfx.js in 3D, with echo that changes between rooms and hallways,
// rain that gets louder near windows, and walls that muffle whatever is behind them.
import {makeSfx,SR} from './sfx.js';
const R=Math.random;
export class Sound{constructor(){this.vol=.8;this.b={};this.on=false}
 async prep(tick){this.data=await makeSfx(tick)}
 start(){if(this.c){this.c.resume?.();return}const A=window.AudioContext||window.webkitAudioContext;if(!A||!this.data)return;const c=this.c=new A({latencyHint:'interactive'});this.on=true;this.coarse=matchMedia('(pointer:coarse)').matches;
  for(const n in this.data)this.b[n]=this.data[n].map(x=>{const b=c.createBuffer(1,x.length,SR);b.getChannelData(0).set(x);return b});this.data=null;
  const m=this.m=c.createGain();m.gain.value=this.vol;const k=c.createDynamicsCompressor();k.threshold.value=-12;k.knee.value=8;k.ratio.value=6;k.attack.value=.004;k.release.value=.25;m.connect(k);k.connect(c.destination);
  // two echoes: long for hallways, short for rooms
  const send=this.send=c.createGain(),ir=(dur,decay,bright)=>{const n=c.sampleRate*dur|0,b=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const x=b.getChannelData(ch);let l=0;for(let i=0;i<n;i++){const t=i/n;l+=(bright*(1-t)+.04)*((R()*2-1)-l);x[i]=l*Math.exp(-i/c.sampleRate*6.9/decay)*Math.min(1,i/(c.sampleRate*.006))}for(let e=0;e<9;e++)x[(.004+R()*.07)*c.sampleRate|0]+=(R()<.5?-1:1)*.6*(1-e/9)}return b};
  const rv=(dur,decay,bright,g)=>{const cv=c.createConvolver();cv.buffer=ir(dur,decay,bright);const w=c.createGain();w.gain.value=g;send.connect(cv);cv.connect(w);w.connect(m);return w};this.wetH=rv(3.2,2.7,.45,.5);this.wetR=rv(1.1,.75,.7,0);
  const loop=(name,g,dst=m,rate=1)=>{const s=c.createBufferSource();s.buffer=this.b[name][0];s.loop=true;s.playbackRate.value=rate;const gn=c.createGain();gn.gain.value=g;s.connect(gn);gn.connect(dst);s.start(0,R()*s.buffer.duration);return gn};
  loop('tone',.5);loop('drone',.22);this.windG=loop('wind',.05);this.rainF=c.createBiquadFilter();this.rainF.type='lowpass';this.rainF.frequency.value=700;this.rainF.connect(m);this.rainG=loop('rain',.05,this.rainF);
  this.rdF=c.createBiquadFilter();this.rdF.type='bandpass';this.rdF.frequency.value=1700;this.rdF.Q.value=.6;this.rdF.connect(m);this.rdG=loop('static',0,this.rdF);this.buzz=loop('buzz',0);this.pad=loop('pad',0);this.rushG=loop('rush',0);this.crankG=loop('crank',0);
  this.gp=this.pan(0,1,0,2,1.4);this.gG=loop('gen',0,this.gp);this.wp=this.pan(0,1,0,1.3,1.5,.5);this.wG=loop('spray',0,this.wp);
  // the monster's own voice: a slow rattling breath, and a snarl when it runs
  this.mp=this.pan(0,0,0,2.4,1.2);this.mocc=c.createBiquadFilter();this.mocc.type='lowpass';this.mocc.frequency.value=16000;this.mocc.connect(this.mp);this.mgI=loop('growl',0,this.mocc);this.mgC=loop('snarl',0,this.mocc);this.mgI2=loop('growl',0,this.mocc,1.37);this.mgC2=loop('snarl',0,this.mocc,.74)} // two heads, two throats
 pan(x,y,z,ref=1.5,roll=1.3,wet=.35){const c=this.c,p=c.createPanner();p.panningModel=this.coarse?'equalpower':'HRTF';p.distanceModel='inverse';p.refDistance=ref;p.rolloffFactor=roll;this.mv(p,x,y,z);p.connect(this.m);const s=c.createGain();s.gain.value=wet;p.connect(s);s.connect(this.send);p._s=s;return p}
 mv(p,x,y,z){if(!p)return;if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z)}
 listen(x,y,z,yaw){if(!this.c)return;const l=this.c.listener,fx=-Math.sin(yaw),fz=-Math.cos(yaw);if(l.positionX){l.positionX.value=x;l.positionY.value=y;l.positionZ.value=z;l.forwardX.value=fx;l.forwardY.value=0;l.forwardZ.value=fz;l.upX.value=0;l.upY.value=1;l.upZ.value=0}else{l.setPosition(x,y,z);l.setOrientation(fx,0,fz,0,1,0)}}
 set(p,v,t=.2){if(this.c&&p)p.setTargetAtTime(v,this.c.currentTime,t)}
 // play one take of a sound. pos = where it is. occ = behind a wall (muffled).
 play(name,{g=1,pos,rate=1,vary=.05,at=0,occ=0,wet=.3,ref,pan=0}={}){const c=this.c,bs=this.b[name];if(!c||!bs||c.state!='running')return;const s=c.createBufferSource();s.buffer=bs[R()*bs.length|0];s.playbackRate.value=rate*(1+(R()-.5)*2*vary);const gn=c.createGain();gn.gain.value=g*(occ?.6:1);let head=s;const nodes=[s,gn];
  if(occ){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=650;head.connect(f);head=f;nodes.push(f)}head.connect(gn);
  if(pos){const p=this.pan(pos[0],pos[1]??1,pos[2],ref||1.5,1.3,wet+(occ?.3:0));gn.connect(p);nodes.push(p,p._s)}else{if(pan&&c.createStereoPanner){const sp=c.createStereoPanner();sp.pan.value=pan;gn.connect(sp);sp.connect(this.m);nodes.push(sp)}else gn.connect(this.m);if(wet){const w=c.createGain();w.gain.value=wet;gn.connect(w);w.connect(this.send);nodes.push(w)}}
  s.onended=()=>{for(const n of nodes)try{n.disconnect()}catch{}};s.start(c.currentTime+at)}
 tone({t=.3,f=200,f2=f,g=.2,type='sine',at=0}){if(!this.c)return;const c=this.c,T=c.currentTime+at,s=c.createOscillator();s.type=type;s.frequency.setValueAtTime(f,T);s.frequency.exponentialRampToValueAtTime(Math.max(10,f2),T+t);const gn=c.createGain();gn.gain.setValueAtTime(0,T);gn.gain.linearRampToValueAtTime(g,T+.005);gn.gain.setValueAtTime(g,T+t*.8);gn.gain.linearRampToValueAtTime(0,T+t);s.connect(gn);gn.connect(this.m);s.onended=()=>gn.disconnect();s.start(T);s.stop(T+t+.02)}
 // ---- the game calls these ----
 step(run,out,k=0){this.side=!this.side;const pan=this.side?.18:-.18;this.play('step',{g:run?1+.2*k:out?.5:.34,rate:run?1.02:1,vary:.07,wet:run?.42:.22,pan});if(run){this.tone({t:.1,f:96,f2:44,g:.17+.06*k});this.play('gear',{g:.13+.12*k,at:.02,wet:.12,vary:.12,pan:.2});if(R()<.4)this.play('scuff',{g:.16,at:.05,wet:.15})}else if(out)this.play('scuff',{g:.14,at:.06,wet:.1})}
 mstep(p,run,occ){this.play('mstep',{pos:p,g:run?1.5:1.05,rate:run?1.1:.95,occ,ref:2.2,wet:.4})}
 creak(p,close){this.play(close?'creakClose':'creak',{pos:p,g:.9,wet:.4})}
 slam(p,g=1){this.play('slam',{pos:p||undefined,g:1.1*g,wet:.5,ref:2.5})}
 clang(p){this.play('clang',{pos:p,g:.9,wet:.6,ref:2})}
 beep(f=880){this.tone({t:.09,f,g:.06,type:'sine'})}bad(){this.tone({t:.16,f:150,f2:140,g:.09,type:'square'})}
 heart(g){this.play('lub',{g:g*.9,vary:.02,wet:0});this.play('dub',{g:g*.7,at:.19,vary:.02,wet:0})}
 breath(g=.3,inOnly){this.play('inh',{g,wet:.05});if(!inOnly)this.play('exh',{g:g*.9,at:.52,wet:.05})}
 thunder(){this.play('thunder',{g:.75,at:.3+R(),wet:.2,vary:.1})}
 scream(g=1,p){this.play('scream',{g:1.15*g,pos:p,ref:3,wet:.45,vary:.04});this.play('scream',{g:.6*g,pos:p,ref:3,wet:.45,rate:.78,at:.05});this.play('drum',{g:.9*g,wet:.3});if(!p)this.play('shriek',{g:.8*g,wet:.3})}
 stinger(g=.7){this.play('stinger',{g,wet:.2,vary:0})}
 // it has found you: one hard breath in, then the scream, a much lower copy inside it, and the hallway throwing it back
 shriek(p,g=1,k=1){this.play('inh',{pos:p,g:1.3*g,rate:.55*k,ref:3,wet:.3});this.play('shriek',{pos:p,g:1.25*g,rate:k,ref:4,wet:.5,vary:.03,at:.22});this.play('shriek',{pos:p,g:.75*g,rate:.47*k,ref:4,wet:.5,at:.26});this.play('shriek',{pos:p,g:.22*g,rate:.94*k,ref:6,wet:1,at:.62});this.play('drum',{g:1*g,wet:.4,at:.2});this.tone({t:1.1,f:62,f2:31,g:.3*g})}
 roar(p,occ,k=1){this.play('roar',{pos:p,g:1.3,occ,ref:4,wet:.6,vary:.06,rate:k});this.play('roar',{pos:p,g:.8,occ,ref:4,wet:.6,rate:1.4*k,at:.12})}
 musicbox(i,p){const s=[76,79,83,81,79,76,74,71,72,76,79,78,76,71,69,71],n=s[i%16]-(i%32>15?1:0);this.play('mbox',{pos:p,g:.5,rate:2**((n-81)/12),vary:.004,wet:.5,ref:1.2})}
 // each frame: where the monster is, how it sounds, and whether a wall is between you
 monster(x,y,z,run,occ,on=1){if(!this.c)return;this.mv(this.mp,x,y,z);this.set(this.mgI.gain,on&&!run?1.5:0,.25);this.set(this.mgC.gain,on&&run?1.3:0,.15);this.set(this.mgI2.gain,on&&!run?.8:0,.25);this.set(this.mgC2.gain,on&&run?.8:0,.15);this.set(this.mocc.frequency,occ?520:16000,.12)}
 monsterOff(){if(this.c)for(const g of[this.mgI,this.mgC,this.mgI2,this.mgC2])this.set(g.gain,0,.1)}
 hurt(p){this.play('hit',{pos:p,g:1.4,ref:2,wet:.3});this.play('scream',{pos:p,g:.9,rate:1.3,ref:3,wet:.5,at:.03});this.play('roar',{pos:p,g:.8,rate:1.6,ref:3,wet:.5,at:.1})}
 chasing(k,t=.3){this.set(this.pad?.gain,k*.42,t)}
 power(on,x,z){if(!this.c)return;this.mv(this.gp,x,1,z);this.set(this.gG.gain,on?1.1:0,1.2)}
 // air past your ears while you run
 rush(g){this.set(this.rushG?.gain,g,.18)}
 // the radio on your belt: how loud the static is
 radio(g){this.set(this.rdG?.gain,g,.07)}
 crank(on){this.set(this.crankG?.gain,on?.5:0,.04)}
 // hall: 1 in a hallway, 0 in a room. win: 0..1 how close a window is.
 room(hall,win){if(!this.c)return;this.set(this.wetH.gain,hall?.55:.12,.4);this.set(this.wetR.gain,hall?.1:.5,.4);this.set(this.rainG.gain,.035+.2*win,.5);this.set(this.rainF.frequency,600+5200*win*win,.5);this.set(this.windG.gain,.03+.09*win,.8)}
 // a broken pipe spraying water: where, and how hard (0 = off)
 water(x,z,g){if(!this.c)return;if(g>0)this.mv(this.wp,x,1.1,z);this.set(this.wG.gain,g,.12)}
 volume(v){this.vol=v;if(this.m)this.m.gain.value=v}}
