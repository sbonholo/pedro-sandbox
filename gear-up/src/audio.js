let A,master,noise,timer,step=0,next=0,on=true;
export const setOn=v=>{on=v;if(master)master.gain.value=v?.55:0};
export function start(){if(A){A.resume();return}try{A=new(window.AudioContext||webkitAudioContext)();master=A.createGain();master.gain.value=on?.55:0;const c=A.createDynamicsCompressor();master.connect(c);c.connect(A.destination);
 noise=A.createBuffer(1,A.sampleRate,A.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 next=A.currentTime+.1;timer=setInterval(seq,60)}catch{A=null}}
export const pause=p=>{if(A)p?A.suspend():A.resume()};
function tone(f,t,d,v,type='triangle',to){const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.02)}
function hiss(t,d,v,f,q=1,type='bandpass',to){const s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();s.buffer=noise;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);b.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(g);g.connect(master);s.start(t);s.stop(t+d)}
const clank=(t,v,p=1)=>{for(const[f,k]of[[523,1],[1187,.6],[2093,.35],[3251,.2]])tone(f*p,t,.16*k+.05,v*k,'sine')};
const bass=[41.2,0,41.2,0,49,0,41.2,55,41.2,0,41.2,0,61.7,0,55,49],lead=[0,0,330,0,0,392,0,0,494,0,0,440,0,392,0,0];
function seq(){if(!A||A.state!=='running')return;if(next<A.currentTime-.3)next=A.currentTime+.05;while(next<A.currentTime+.2){const s=step%16,bar=step>>4,t=next;
 if(s%8===0||s===10)tone(120,t,.18,.42,'sine',42);if(s%8===4){hiss(t,.12,.13,1900,.8);clank(t,.035,.8)}if(s%2)hiss(t,.03,.035,7500,1,'highpass');if(s===14)hiss(t,.35,.05,3000,1,'highpass');
 if(bass[s])tone(bass[s]*2*(bar%8>5?1.122:1),t,.17,.13,'sawtooth');if(bar%4>1&&lead[s])tone(lead[s]*(bar%8>5?1.122:1),t,.22,.05,'square');next+=.125;step++}}
export function sfx(n,k=0){if(!A||!on)return;const t=A.currentTime;
 ({jump(){tone(260,t,.16,.16,'triangle',560)},dbl(){tone(420,t,.18,.15,'triangle',900);hiss(t,.18,.08,1800)},land(){clank(t,.07,.75+Math.random()*.15);tone(110,t,.08,.2,'sine',60)},
 bolt(){const f=880*Math.pow(1.0595,[0,2,4,7,9,12,14,16][k%8]);tone(f,t,.12,.1,'square');tone(f*2,t+.03,.16,.07,'sine')},gold(){[660,880,1100,1320].forEach((f,i)=>tone(f,t+i*.07,.3,.12))},
 spring(){tone(160,t,.35,.25,'sawtooth',900)},die(){tone(300,t,.5,.25,'sawtooth',50);hiss(t,.5,.3,900,.7,'lowpass',100)},check(){[523,659,784].forEach((f,i)=>tone(f,t+i*.08,.3,.14))},
 stomp(){tone(190,t,.2,.3,'square',70);tone(500,t+.05,.22,.16,'triangle',1100);clank(t,.09,1.2)},bump(){tone(170,t,.25,.25,'sawtooth',70);hiss(t,.12,.15,700)},perfect(){tone(988,t,.1,.1);tone(1319,t+.07,.2,.1)},
 press(){hiss(t,.22,.22*k,500,.6,'lowpass',80);clank(t,.07*k,.4)},crumble(){hiss(t,.3,.14,600)},win(){[392,523,659,784,1047].forEach((f,i)=>tone(f,t+i*.11,.5,.16));for(const f of[587,740,880])tone(f,t+.6,1.6,.1,'sawtooth');hiss(t+.6,1.6,.2,3000,.5,'highpass')},
 ui(){tone(620,t,.06,.1,'square')}})[n]?.()}
