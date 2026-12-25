let fast=false;export const setFast=v=>fast=v;let A,out,mus,roll,rg,rf,on=true,step=0,next=0,timer;
export const setSound=v=>{on=v;if(out)out.gain.setTargetAtTime(v?.8:0,A.currentTime,.03)};
export function wake(){try{if(!A){A=new(window.AudioContext||window.webkitAudioContext)();out=A.createGain();out.gain.value=on?.8:0;const c=A.createDynamicsCompressor();out.connect(c);c.connect(A.destination);mus=A.createGain();mus.gain.value=.16;mus.connect(out);
  const b=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.93+(Math.random()*2-1)*.07;d[i]=l*4}
  roll=A.createBufferSource();roll.buffer=b;roll.loop=true;rf=A.createBiquadFilter();rf.type='lowpass';rf.frequency.value=200;rg=A.createGain();rg.gain.value=0;roll.connect(rf);rf.connect(rg);rg.connect(out);roll.start()}
  if(A.state!=='running')A.resume().catch(()=>{});if(!timer)timer=setInterval(tick,90)}catch(e){}}
export function sleep(){clearInterval(timer);timer=0;if(A)A.suspend().catch(()=>{})}
export function rolling(v){if(!A)return;rg.gain.setTargetAtTime(v*.34,A.currentTime,.05);rf.frequency.setTargetAtTime(120+v*620,A.currentTime,.05)}
function tone(f,t,d,v,type='sine',f2,dst=out){if(!A)return;const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(dst);o.start(t);o.stop(t+d+.02)}
let nb;function N(t,d,v,f,f2){if(!A)return;if(!nb){nb=A.createBuffer(1,A.sampleRate,A.sampleRate);const q=nb.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1}const s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();s.buffer=nb;b.type='bandpass';b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+d*.35);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(g);g.connect(out);s.start(t);s.stop(t+d+.02)}
const P=f=>f*(.95+Math.random()*.1);
export const sfx=n=>{if(!A||!on)return;const t=A.currentTime;({
 jump(){tone(P(420),t,.16,.16,'sine',900);tone(P(1500),t+.02,.09,.05,'sine',2300)},
 land(){tone(P(150),t,.16,.4,'sine',58);tone(P(300),t,.06,.12,'triangle',120)},
 crumb(){const f=[784,880,988,1175,1319][(n.k=(n.k||0)+1)%5];tone(f,t,.22,.13,'triangle');tone(f*2,t+.04,.2,.06)},
 spring(){tone(170,t,.38,.3,'triangle',820);tone(340,t+.05,.3,.1,'sine',1600)},
 hit(){tone(260,t,.2,.35,'square',70);tone(1900,t,.22,.1,'sine',900)},
 crack(){for(let i=0;i<5;i++)tone(P(240-i*20),t+i*.04,.05,.16,'square',90)},
 fall(){tone(2100,t,1,.13,'sine',330)},
 puff(){tone(90,t,.4,.3,'sine',40)},
 check(){[523,659,784,1047].forEach((f,i)=>tone(f,t+i*.09,.32,.17,'triangle'))},
 over(){[523,440,349,262].forEach((f,i)=>tone(f,t+i*.17,.35,.16,'triangle'))},
 whoosh(){N(t,.42,.2,300,900)},snap(){tone(1400,t,.05,.4,'square',200);tone(120,t,.18,.4,'sine',60);N(t,.08,.4,3000,900)},click(){tone(900,t,.04,.16,'square',600)},thud(){tone(110,t,.18,.32,'sine',50)},slam(){tone(85,t,.35,.6,'sine',34);N(t,.2,.4,500,120)},
 flip(){tone(P(520),t,.2,.13,'sine',1300);N(t,.2,.12,900,2400)},bull(){[988,1319].forEach((f,i)=>tone(f,t+i*.07,.26,.16,'triangle'))},smash(){N(t,.35,.7,1800,180);tone(130,t,.3,.5,'square',40);for(let i=0;i<4;i++)tone(P(500),t+i*.05,.05,.12,'square',160)},power(){[392,523,659,880].forEach((f,i)=>tone(f,t+i*.05,.2,.16,'sawtooth'))},fever(){[523,659,784,1047,1319].forEach((f,i)=>tone(f,t+i*.07,.4,.16,'square'))},rail(){N(t,.3,.35,2600,4200)},pop(){N(t,.07,.5,2200,700)},meow(){if(!A)return;const o=A.createOscillator(),b=A.createBiquadFilter(),g=A.createGain();o.type='sawtooth';o.frequency.setValueAtTime(150,t);o.frequency.linearRampToValueAtTime(255,t+.35);o.frequency.linearRampToValueAtTime(120,t+1.15);b.type='bandpass';b.Q.value=3.5;b.frequency.setValueAtTime(420,t);b.frequency.linearRampToValueAtTime(1500,t+.4);b.frequency.linearRampToValueAtTime(500,t+1.15);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(1.1,t+.18);g.gain.setValueAtTime(1,t+.6);g.gain.exponentialRampToValueAtTime(.0001,t+1.2);o.connect(b);b.connect(g);g.connect(out);o.start(t);o.stop(t+1.25)},
 turn(){tone(P(760),t,.09,.1,'sine',1250);N(t,.16,.16,1500,700)},skid(){N(t,.62,.5,2600,500);tone(P(900),t,.4,.07,'sawtooth',300)},stop(){let u=t;for(let i=0;i<8;i++){tone(P(230-i*8),u,.07,.3*(1-i*.1),'triangle',90);u+=.13-i*.012}},
 ui(){tone(660,t,.09,.12,'triangle',880)}
}[n]||(()=>{}))()};
const CH=[[0,4,7,11],[9,12,16,19],[5,9,12,16],[7,11,14,17]],PT=[0,2,1,3,2,1,3,2],ML=[16,-1,19,-1,-1,21,19,-1,16,-1,14,12,-1,14,-1,-1];
function tick(){if(!A||A.state!=='running')return;if(next<A.currentTime)next=A.currentTime+.05;while(next<A.currentTime+.25){const c=CH[(step>>3)%4],h=s=>261.6*2**(s/12);tone(h(c[PT[step%8]]),next,.3,.5,'sine',0,mus);if(step%8===0)tone(h(c[0]-12),next,.9,.7,'triangle',0,mus);const m=ML[(step*1+((step>>4)%3)*3)%16];if((step>>5)%2&&m>=0)tone(h(m),next,.45,.45,'triangle',0,mus);next+=fast?.145:.21;step++}}
