// Plays the sounds from sfx.js in 3D, with an echo that suits open streets, and loops for wind, rain, fire and engines.
import {makeSfx,SR} from './sfx.js';
const R=Math.random;
export class Sound{constructor(){this.vol=.8;this.b={};this.on=false;this.loops={}}
 async prep(tick){this.data=await makeSfx(tick)}
 start(){if(this.c){this.c.resume?.();return}const A=window.AudioContext||window.webkitAudioContext;if(!A||!this.data)return;const c=this.c=new A({latencyHint:'interactive'});this.on=true;this.coarse=matchMedia('(pointer:coarse)').matches;
  for(const n in this.data)this.b[n]=this.data[n].map(x=>{const b=c.createBuffer(1,x.length,SR);b.getChannelData(0).set(x);return b});this.data=null;
  const m=this.m=c.createGain();m.gain.value=this.vol;const k=c.createDynamicsCompressor();k.threshold.value=-14;k.knee.value=8;k.ratio.value=7;k.attack.value=.003;k.release.value=.22;m.connect(k);k.connect(c.destination);
  const send=this.send=c.createGain(),n=c.sampleRate*2.6|0,b=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const x=b.getChannelData(ch);let l=0;for(let i=0;i<n;i++){const t=i/n;l+=(.5*(1-t)+.05)*((R()*2-1)-l);x[i]=l*Math.exp(-i/c.sampleRate*6.9/2.1)*Math.min(1,i/(c.sampleRate*.01))}for(let e=0;e<7;e++)x[(.03+R()*.25)*c.sampleRate|0]+=(R()<.5?-1:1)*.5*(1-e/7)}
  const cv=c.createConvolver();cv.buffer=b;const w=c.createGain();w.gain.value=.4;send.connect(cv);cv.connect(w);w.connect(m);
  for(const n of['wind','night','rain','drone','pad','gen','alarm','siren','fire','theme'])this.loops[n]=this.loop(n,0)}
 loop(name,g,dst){const c=this.c,s=c.createBufferSource();s.buffer=this.b[name][0];s.loop=true;const gn=c.createGain();gn.gain.value=g;s.connect(gn);gn.connect(dst||this.m);s.start(0,R()*s.buffer.duration);return gn}
 // set how loud a loop is (0 = silent)
 amb(name,v,t=.6){const g=this.loops[name];if(g&&this.c)g.gain.setTargetAtTime(v,this.c.currentTime,t)}
 quiet(){for(const n in this.loops)this.amb(n,0,.3)}
 pan(x,y,z,ref=2,roll=1.2,wet=.3){const c=this.c,p=c.createPanner();p.panningModel=this.coarse?'equalpower':'HRTF';p.distanceModel='inverse';p.refDistance=ref;p.rolloffFactor=roll;if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z);p.connect(this.m);const s=c.createGain();s.gain.value=wet;p.connect(s);s.connect(this.send);p._s=s;return p}
 listen(x,y,z,fx,fz){if(!this.c)return;const l=this.c.listener;if(l.positionX){l.positionX.value=x;l.positionY.value=y;l.positionZ.value=z;l.forwardX.value=fx;l.forwardY.value=0;l.forwardZ.value=fz;l.upX.value=0;l.upY.value=1;l.upZ.value=0}else{l.setPosition(x,y,z);l.setOrientation(fx,0,fz,0,1,0)}}
 // play one take of a sound. pos = where it is in the world (leave out for sounds in your own head and hands)
 play(name,{g=1,pos,rate=1,vary=.05,at=0,wet=.25,ref,pan=0}={}){const c=this.c,bs=this.b[name];if(!c||!bs||c.state!='running')return;const s=c.createBufferSource();s.buffer=bs[R()*bs.length|0];s.playbackRate.value=rate*(1+(R()-.5)*2*vary);const gn=c.createGain();gn.gain.value=g;s.connect(gn);const nodes=[s,gn];
  if(pos){const p=this.pan(pos[0],pos[1]??1,pos[2],ref||2,1.2,wet);gn.connect(p);nodes.push(p,p._s)}else{if(pan&&c.createStereoPanner){const sp=c.createStereoPanner();sp.pan.value=pan;gn.connect(sp);sp.connect(this.m);nodes.push(sp)}else gn.connect(this.m);if(wet){const w=c.createGain();w.gain.value=wet;gn.connect(w);w.connect(this.send);nodes.push(w)}}
  s.onended=()=>{for(const n of nodes)try{n.disconnect()}catch{}};s.start(c.currentTime+at)}
 tone({t=.3,f=200,f2=f,g=.2,type='sine',at=0}){if(!this.c)return;const c=this.c,T=c.currentTime+at,s=c.createOscillator();s.type=type;s.frequency.setValueAtTime(f,T);s.frequency.exponentialRampToValueAtTime(Math.max(10,f2),T+t);const gn=c.createGain();gn.gain.setValueAtTime(0,T);gn.gain.linearRampToValueAtTime(g,T+.005);gn.gain.setValueAtTime(g,T+t*.8);gn.gain.linearRampToValueAtTime(0,T+t);s.connect(gn);gn.connect(this.m);s.onended=()=>gn.disconnect();s.start(T);s.stop(T+t+.02)}
 heart(g){this.play('lub',{g:g*.9,vary:.02,wet:0});this.play('dub',{g:g*.7,at:.19,vary:.02,wet:0})}
 click(){this.tone({t:.05,f:700,g:.05})}
 volume(v){this.vol=v;if(this.m)this.m.gain.value=v}}
