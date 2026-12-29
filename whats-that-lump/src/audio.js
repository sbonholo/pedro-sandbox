let C,mg,sg,comp,on=true,next=0,beat=0;export const music={hush:0,heat:0,key:0,snore:1};
export const setSound=v=>{on=v;if(mg){mg.gain.value=v?.4:0;sg.gain.value=v?.62:0}};
export function wake(){try{if(!C){C=new(window.AudioContext||window.webkitAudioContext)();comp=C.createDynamicsCompressor();comp.connect(C.destination);mg=C.createGain();sg=C.createGain();mg.connect(comp);sg.connect(comp);setSound(on);next=C.currentTime+.1;setInterval(tick,60)}if(C.state==='suspended')C.resume()}catch(e){}}
export const sleep=()=>{try{C&&C.suspend()}catch(e){}};
const hz=n=>440*2**((n-69)/12);
function tone(t,f,d,g,type='sine',out=sg,f2=0,at=.004){const o=C.createOscillator(),a=C.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(g,t+at);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a);a.connect(out);o.start(t);o.stop(t+d+.02)}
let nb;function noise(t,d,g,f,q=1,f2=0,out=sg,type='bandpass',at=.003){if(!nb){nb=C.createBuffer(1,C.sampleRate,C.sampleRate);const c=nb.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1}const s=C.createBufferSource(),b=C.createBiquadFilter(),a=C.createGain();s.buffer=nb;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(g,t+at);a.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(a);a.connect(out);s.start(t,Math.random()*.5);s.stop(t+d+.02)}
// Tiptoe tune: plucked bass, sneaky clarinet-ish lead. It stops dead when the sleeper stirs.
const BS=[0,-1,7,-1,3,-1,7,-1,0,-1,8,-1,7,-1,2,-1],LD=[[-1,-1,12,15,-1,14,12,-1,-1,-1,11,-1,12,-1,-1,-1],[-1,-1,19,-1,18,17,-1,15,-1,14,-1,15,12,-1,-1,-1],[-1,-1,12,15,-1,14,12,-1,20,-1,19,-1,17,-1,15,14],[12,-1,-1,-1,-1,11,12,-1,-1,7,-1,-1,-1,-1,-1,-1]],RT=[0,5,0,-5];
function tick(){if(!C||C.state!=='running')return;if(next<C.currentTime-.3)next=C.currentTime+.05;const s16=60/(104+music.heat*26)/4*2*.5;
 while(next<C.currentTime+.18){const i=beat%16,bar=(beat>>4)%8,t=next+(i%2?s16*.22:0);
  if(!music.hush){const k=45+[0,2,-2,3][music.key]+RT[(bar>>1)%4];
   if(BS[i]>=0){tone(t,hz(k+BS[i]-(BS[i]>6?12:0)),.2,.4,'triangle',mg);noise(t,.02,.1,1800,1,0,mg)}
   const m=LD[bar%4][i];if(m>=0){tone(t,hz(k+24+m),.16,.12,'square',mg,0,.012);tone(t,hz(k+24+m),.24,.16,'sine',mg)}
   if(i%4===2)noise(t,.04,.05,6500,1,0,mg,'highpass');if(i%8===4)tone(t,hz(k+31),.07,.09,'sine',mg);
   if(music.heat>.4&&i%2===0)noise(t,.03,.05,9000,1,0,mg,'highpass')}
  if(music.snore&&i===0&&bar%2===0){noise(t,1.1,.34,150,3,260,sg,'bandpass',.7);tone(t,62,1.1,.1,'sawtooth',sg,84,.6)}
  if(music.snore&&i===0&&bar%2===1){tone(t,900,.8,.045,'sine',sg,420,.1);noise(t,.8,.05,1500,2,700)}
  next+=s16;beat++}}
export const sfx=new Proxy({},{get:(_,k)=>(...a)=>{if(!C||!on||C.state!=='running')return;try{S[k]?.(C.currentTime,...a)}catch(e){}}});
const P=[0,3,5,7,10,12,15,17,19,22,24];
const S={
 eat(t,n,r){const f=hz(60+P[Math.min(n,10)]);tone(t,f*.8,.11,.26,'sine',sg,f*1.6);tone(t+.05,f*2,.1,.09,'triangle');noise(t,.06,.2,1400-Math.min(r,3)*300,1);if(r>.9)tone(t,130,.25,.4,'sine',sg,60)},
 squeak(t){tone(t,900,.12,.16,'square',sg,1500);tone(t+.12,1500,.12,.12,'square',sg,800)},
 grow(t){[0,4,7,12].forEach((d,i)=>tone(t+i*.06,hz(67+d),.3,.17,'triangle'))},
 stir(t){tone(t,220,.5,.2,'sine',sg,330,.05);noise(t,.4,.12,400,2,900)},
 wake(t){tone(t,1200,.09,.24,'square');tone(t,311,.7,.2,'sawtooth',sg,293);tone(t,440,.7,.16,'sawtooth',sg,415);noise(t,.04,.4,3000,1)},
 safe(t,close){tone(t,hz(76),.18,.16,'triangle');tone(t+.1,hz(83),.3,.16,'triangle');if(close)tone(t+.2,hz(88),.4,.16,'triangle')},
 tock(t){tone(t,1500,.03,.1,'square')},
 slap(t){noise(t,.16,.9,700,.6,160);tone(t,160,.35,.6,'sine',sg,45);noise(t+.02,.05,.5,3500,1)},
 spit(t){for(let i=0;i<5;i++)tone(t+i*.05,300+i*70,.09,.14,'sine',sg,700+i*90)},
 gulp(t){tone(t,300,.5,.5,'sine',sg,70);tone(t+.35,90,.5,.6,'sine',sg,240);noise(t,.5,.3,500,.6,120)},
 pop(t){tone(t,200,.16,.5,'sine',sg,1000);noise(t,.06,.4,2500,1)},
 burp(t){tone(t,120,.6,.3,'sawtooth',sg,68,.03);noise(t,.6,.35,240,2,110)},
 win(t){[0,4,7,12,16,19,24].forEach((d,i)=>{tone(t+i*.09,hz(60+d),.6,.17,'triangle');tone(t+i*.09,hz(48+d),.6,.09)})},
 lose(t){[7,6,5,4].forEach((d,i)=>tone(t+i*.2,hz(55+d),i===3?.8:.22,.2,'square',sg,i===3?hz(56):0))},
 ui(t){tone(t,520,.08,.17,'sine',sg,760)},no(t){tone(t,190,.14,.16,'square',sg,140)},buy(t){[0,5,9,12].forEach((d,i)=>tone(t+i*.06,hz(70+d),.3,.16,'triangle'))},
};
