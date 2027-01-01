// All sound is made live in code: no sound files.
let ac=null,out=null,mus=null,nb=null,mute=false,next=0,step=0;export const snd={mood:0,hot:0};
export function audioOn(){if(ac){if(ac.state!=='running'&&!document.hidden)ac.resume().catch(()=>{});return}try{const A=window.AudioContext||window.webkitAudioContext;ac=new A();const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;c.connect(ac.destination);out=ac.createGain();out.gain.value=mute?0:.75;out.connect(c);mus=ac.createGain();mus.gain.value=.55;mus.connect(out);nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){ac=null}}
export const audioMute=m=>{mute=m;if(out)out.gain.value=m?0:.75};
export const audioSleep=z=>{if(ac)(z?ac.suspend():ac.resume()).catch(()=>{})};
const T=(f,d,o={})=>{if(!ac||mute||ac.state!=='running')return;const t=ac.currentTime+(o.at||0),s=ac.createOscillator(),g=ac.createGain();s.type=o.w||'sine';s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(o.v||.2,t+(o.a||.005));g.gain.exponentialRampToValueAtTime(.0008,t+d);let n=s;if(o.lp){const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=o.lp;s.connect(l);n=l}n.connect(g);g.connect(o.m?mus:out);s.start(t);s.stop(t+d+.03)};
const N=(d,o={})=>{if(!ac||mute||ac.state!=='running')return;const t=ac.currentTime+(o.at||0),s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;f.type=o.ty||'lowpass';f.Q.value=o.q||.8;f.frequency.setValueAtTime(o.f||1000,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(o.v||.2,t+(o.a||.004));g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);f.connect(g);g.connect(o.m?mus:out);s.start(t,Math.random()*.7);s.stop(t+d+.03)};
export const sfx={ui:()=>{T(520,.07,{w:'triangle',v:.14});T(780,.09,{w:'triangle',v:.1,at:.04})},
 throw:()=>{N(.28,{ty:'bandpass',f:400,to:2600,q:1.4,v:.3});T(180,.18,{to:420,w:'sawtooth',v:.06,lp:900})},
 recall:()=>{N(.35,{ty:'bandpass',f:2400,to:500,q:1.6,v:.22});T(900,.3,{to:300,w:'triangle',v:.07})},
 catch:()=>{T(210,.12,{to:120,w:'square',v:.1,lp:1200});T(1320,.16,{w:'triangle',v:.1});N(.06,{f:3000,v:.2})},
 perfect:()=>{[880,1320,1760].forEach((f,i)=>T(f,.2,{w:'triangle',v:.13,at:i*.04}));N(.3,{ty:'highpass',f:4000,v:.1})},
 hit:()=>{const p=.9+Math.random()*.25;T(150*p,.16,{to:55,w:'square',v:.26,lp:900});N(.13,{f:2200*p,to:300,v:.4})},
 clang:()=>{[1180,1710,2530].forEach(f=>T(f,.35,{w:'triangle',v:.09}));N(.05,{ty:'highpass',f:3000,v:.25})},
 brk:()=>{N(.4,{f:1500,to:120,v:.45});T(90,.3,{to:40,v:.35})},
 zap:()=>{N(.22,{ty:'highpass',f:2500,to:6000,v:.2});T(1400,.14,{to:200,w:'sawtooth',v:.07,lp:5000})},
 boom:()=>{N(.9,{f:1100,to:50,v:.6});T(70,.8,{to:28,v:.55});N(.5,{ty:'highpass',f:2500,v:.16,at:.02})},
 dash:()=>N(.22,{ty:'bandpass',f:900,to:2800,q:.8,v:.22}),hurt:()=>{T(240,.3,{to:80,w:'sawtooth',v:.22,lp:1400});N(.18,{f:700,v:.35})},
 coin:()=>{const p=1+Math.random()*.06;T(1250*p,.06,{w:'square',v:.035});T(1670*p,.1,{w:'square',v:.035,at:.05})},heal:()=>[523,659,988].forEach((f,i)=>T(f,.22,{w:'triangle',v:.13,at:i*.07})),
 warn:()=>T(300,.18,{to:420,w:'triangle',v:.1}),orb:()=>T(500,.25,{to:900,w:'sine',v:.1}),
 win:()=>[392,523,659,784,1047].forEach((f,i)=>T(f,.45,{w:'triangle',v:.16,at:i*.09})),lose:()=>[330,294,247,165].forEach((f,i)=>T(f,.6,{w:'triangle',v:.16,at:i*.2})),horn:()=>[98,147,196].forEach(f=>T(f,1.3,{w:'sawtooth',v:.11,a:.15,lp:700}))};
const CH=[[0,3,7],[8,0,3],[3,7,10],[10,2,5]],ROOT=[146.8,164.8,130.8,138.6];
export function music(){if(!ac||mute||ac.state!=='running')return;const sp=60/(snd.hot>1?142:snd.hot?126:92)/2,now=ac.currentTime;if(next<now)next=now+.05;while(next<now+.15){const at=next-now,b=step%16,c=CH[(step>>4)%4],r=ROOT[snd.mood],n=(s,o=1)=>r*o*2**(s/12);
 if(b===0)c.forEach(s=>T(n(s),sp*15,{w:'sawtooth',v:.03,a:.3,lp:650,at,m:1}));if(b%4===0||(snd.hot&&b%4===3))T(n(c[0],.5),sp*1.8,{w:'triangle',v:.16,at,m:1});
 const ar=[0,1,2,1,0,2,1,2][b%8];if(snd.hot||b%2===0)T(n(c[ar],b%8>4?4:2),sp*1.6,{w:'triangle',v:.045,at,m:1});
 if(snd.hot){if(b%8===0||b===10)T(95,.22,{to:38,v:.5,at,m:1});if(b%8===4)N(.16,{f:2600,to:500,v:.26,at,m:1});N(.04,{ty:'highpass',f:7000,v:b%2?.05:.025,at,m:1})}
 if(b===(step>>4)%3*4+2)T(n(c[2],4),sp*5,{w:'sine',v:.05,a:.03,at,m:1});step++;next+=sp}}
