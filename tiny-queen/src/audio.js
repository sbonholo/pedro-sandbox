let ac,master,mus,on=true,next=0,step=0,root=0;
const scale=[0,2,4,7,9,12,14,16,19,21];
export function initAudio(){if(ac){ac.resume?.();return}try{ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=on?.55:0;
 const c=ac.createDynamicsCompressor();master.connect(c);c.connect(ac.destination);mus=ac.createGain();mus.gain.value=.32;
 const dl=ac.createDelay(1),fb=ac.createGain();dl.delayTime.value=.28;fb.gain.value=.3;mus.connect(master);mus.connect(dl);dl.connect(fb);fb.connect(dl);const w=ac.createGain();w.gain.value=.35;dl.connect(w);w.connect(master);next=ac.currentTime+.1}catch(e){ac=null}}
export const setSound=v=>{on=v;if(ac)master.gain.setTargetAtTime(v?.55:0,ac.currentTime,.05)};
export const suspend=()=>ac?.suspend?.().catch?.(()=>{}),resume=()=>ac?.resume?.().catch?.(()=>{});
export const setRoot=r=>root=r;let beat=.19;export const setBeat=b=>beat=b;
export function tone(f,d=.15,type='sine',v=.25,to=0,delay=0,out){if(!ac)return;const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(out||master);o.start(t);o.stop(t+d+.03)}
const hz=n=>261.63*2**(n/12);let combo=0,ct=0;
export const sfx={
 horn(){[0,0,3].forEach((n,i)=>{tone(hz(n-12),.26,'sawtooth',.1,0,i*.2);tone(hz(n-5),.26,'triangle',.1,0,i*.2)})},scuffle(){tone(R(180,320),.07,'square',.05,120);tone(R(400,600),.05,'triangle',.07,250,.03)},
 boom(){tone(120,.4,'sawtooth',.2,38);tone(70,.5,'square',.12,30);tone(900,.12,'square',.06,200)},level(){[0,4,7,12,16,19,24].forEach((n,i)=>tone(hz(n+12),.35,'triangle',.17,0,i*.06))},rush(){for(let i=0;i<14;i++)tone(hz(i*2),.12,'square',.05,0,i*.035);[12,16,19,24].forEach(n=>tone(hz(n),.7,'triangle',.13,0,.5))},alarm(){for(let i=0;i<3;i++){tone(660,.14,'square',.08,0,i*.3);tone(520,.14,'square',.08,0,i*.3+.15)}},
 thr(i=0){tone(hz(scale[i%8]+7),.16,"triangle",.15,hz(scale[i%8]+14))},stick(){tone(420,.06,"square",.045,240)},call(){[0,1,2].forEach(i=>tone(720+i*90,.22,"sine",.13,1050+i*90,i*.09))},heave(){tone(196,.12,"triangle",.13,262);tone(262,.14,"triangle",.13,330,.13)},bite(){tone(R(500,760),.05,"square",.03,240)},crash(){for(let i=0;i<9;i++)tone(R(60,150),R(.15,.4),"sawtooth",.09,40,i*.06)},prize(){[0,4,7,12,7,12,16,19].forEach((n,i)=>{tone(hz(n),.5,"triangle",.18,0,i*.11);tone(hz(n+12),.4,"sine",.12,0,i*.11)})},
 gem(){tone(hz(24),.1,'sine',.16);tone(hz(31),.22,'sine',.14,0,.05)},power(){for(let i=0;i<8;i++)tone(hz(i*3),.14,'triangle',.17,0,i*.045)},charge(){tone(160,.4,'sawtooth',.08,640);[0,5,9].forEach((n,i)=>tone(hz(n+12),.16,'square',.06,0,i*.08))},boss(){tone(110,.5,'sawtooth',.13,60);tone(82,.6,'square',.08,50,.1)},
 pick(){const n=performance.now();combo=n-ct<900?Math.min(combo+1,9):0;ct=n;tone(hz(scale[combo]+12),.12,'triangle',.2);tone(hz(scale[combo]+24),.08,'sine',.08)},
 egg(){tone(300,.14,'sine',.22,620)},hatch(){tone(hz(12),.1,'triangle',.16);tone(hz(19),.16,'triangle',.16,0,.06)},
 hop(){tone(260,.18,'sine',.2,560)},land(){tone(150,.16,'sine',.4,60)},boing(){tone(180,.4,'triangle',.28,720);tone(360,.3,'sine',.12,900,.05)},
 bump(){tone(240,.3,'square',.09,90)},flip(){tone(500,.12,'square',.07,900);tone(900,.2,'triangle',.14,300,.1)},munch(){tone(R(180,260),.07,'square',.07,120)},
 link(i){tone(hz(scale[i%10]+12*Math.floor((i%20)/10)),.12,'triangle',.13)},ready(){[0,4,7,12].forEach((n,i)=>tone(hz(n+12),.3,'triangle',.2,0,i*.09))},
 win(){[0,4,7,12,16,19,24].forEach((n,i)=>{tone(hz(n),.5,'triangle',.2,0,i*.1);tone(hz(n+12),.5,'sine',.12,0,i*.1)})},ui(){tone(620,.07,'triangle',.18,820)}};
const R=(a,b)=>a+Math.random()*(b-a);
const mel=[0,-1,2,4,-1,2,1,-1,3,-1,5,4,-1,2,3,-1,1,-1,3,5,-1,4,3,-1,2,-1,1,2,-1,0,-1,-1],bass=[0,0,-3,-3,5,5,7,7];
export function music(){if(!ac||ac.state!=='running')return;if(next<ac.currentTime-.5)next=ac.currentTime+.05;while(next<ac.currentTime+.15){const d=next-ac.currentTime,m=mel[step%32],b=bass[(step>>2)%8];
 if(m>=0)tone(hz(scale[m]+12+root),.42,'sine',.3,0,d,mus);if(step%4===0)tone(hz(b-12+root),.55,'triangle',.3,0,d,mus);if(step%4===2){tone(hz(b+4+root),.2,'sine',.12,0,d,mus);tone(hz(b+7+root),.2,'sine',.12,0,d,mus)}
 step++;next+=beat}}
