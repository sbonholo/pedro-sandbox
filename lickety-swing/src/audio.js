let C,mg,sg,comp,on=true,timer,next=0,beat=0; export const music={heat:0,zone:0,duck:1};
export const setSound=v=>{on=v; if(mg){mg.gain.value=v?.34:0;sg.gain.value=v?.6:0}};
export function wake(){ try{
  if(!C){C=new (window.AudioContext||window.webkitAudioContext)();comp=C.createDynamicsCompressor();comp.connect(C.destination);
    mg=C.createGain();sg=C.createGain();mg.connect(comp);sg.connect(comp);setSound(on);next=C.currentTime+.1;timer=setInterval(tick,60)}
  if(C.state==='suspended')C.resume()}catch(e){} }
export const sleep=()=>{try{C&&C.suspend()}catch(e){}};
const hz=n=>440*2**((n-69)/12);
function tone(t,f,d,g,type='sine',out=sg,f2=0,at=.004){const o=C.createOscillator(),a=C.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  a.gain.setValueAtTime(0.0001,t);a.gain.exponentialRampToValueAtTime(g,t+at);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a);a.connect(out);o.start(t);o.stop(t+d+.02)}
let nb; function noise(t,d,g,f,q=1,f2=0,out=sg,type='bandpass'){if(!nb){nb=C.createBuffer(1,C.sampleRate,C.sampleRate);const c=nb.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1}
  const s=C.createBufferSource(),b=C.createBiquadFilter(),a=C.createGain();s.buffer=nb;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);
  a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(a);a.connect(out);s.start(t,Math.random()*.5);s.stop(t+d+.02)}
const CH=[[60,64,67,71],[57,60,64,67],[65,69,72,76],[55,59,62,65]], MEL=[0,-1,2,-1,3,2,-1,1,-1,2,3,-1,1,-1,0,-1];
function tick(){ if(!C||C.state!=='running')return; if(next<C.currentTime-.3)next=C.currentTime+.05;
  const s16=60/112/4;
  while(next<C.currentTime+.18){const i=beat%16,bar=Math.floor(beat/16),c=CH[bar%4],t=next+(i%2?s16*.18:0),k=[0,-2,3,2,-3][music.zone%5],h=music.heat;
    if(i===0||i===6||i===10)tone(t,hz(c[0]-24+k+(i===10?7:0)),.32,.34,'triangle',mg);
    const m=MEL[(i+(bar%2)*5)%16]; if(m>=0){const f=hz(c[m]+12+k);tone(t,f,.34,.13,'sine',mg);tone(t,f*4,.07,.035,'sine',mg)}
    if(i%8===4||(h>.3&&i===14))tone(t,hz(c[(bar+i)%4]+k),.22,.06,'triangle',mg);
    if(i%4===0)tone(t,130,.13,.3,'sine',mg,45); if(i%8===4)noise(t,.09,.11,1900,.8,0,mg);
    if(i%2===0||h>.5)noise(t,.03,h>.3?.05:.028,8500,1,0,mg,'highpass');
    if(h>.75){tone(t,hz(c[i%4]+24+k),.1,.035,'square',mg)}
    next+=s16;beat++}
}
export const sfx=new Proxy({},{get:(_,k)=>(...a)=>{if(!C||!on||C.state!=='running')return;try{S[k]?.(C.currentTime,...a)}catch(e){}}});
const PEN=[0,2,4,7,9,12,14,16,19,21,24];
const S={
 grab(t){tone(t,300,.1,.25,'sine',sg,900);noise(t,.05,.25,1500,2,500)},
 release(t){noise(t,.22,.16,500,1.2,2200)},
 perfect(t,n){const k=PEN[Math.min(n,10)];[0,4,7].forEach((d,i)=>tone(t+i*.045,hz(72+k+d),.3,.16,'triangle'));noise(t,.3,.14,900,1,4200)},
 eat(t,n,big){const f=hz(76+PEN[Math.min(n,10)]);tone(t,f*.7,.08,.22,'sine',sg,f*1.25);if(big)[0,5,9,12].forEach((d,i)=>tone(t+.05*i,hz(79+d),.35,.14,'triangle'))},
 bounce(t){tone(t,150,.32,.4,'sine',sg,520);tone(t,300,.2,.1,'triangle',sg,900)},
 ouch(t){tone(t,420,.25,.25,'sawtooth',sg,110);noise(t,.12,.3,700,1)},
 smash(t){noise(t,.18,.4,1300,.8,300);tone(t,200,.2,.3,'square',sg,70)},
 fever(t){for(let i=0;i<8;i++)tone(t+i*.05,hz(67+PEN[i]),.4,.14,'triangle')},
 loop(t){tone(t,400,.35,.2,'sine',sg,1400)},
 snap(t){noise(t,.1,.5,2200,.8,600)}, boost(t){tone(t,200,.4,.2,'sawtooth',sg,900);noise(t,.4,.2,800,1,5000)},
 jump(t){tone(t,240,.22,.3,'sine',sg,720)}, miss(t){tone(t,500,.12,.12,'sine',sg,250)},
 dead(t){noise(t,.7,.5,900,.6,200);tone(t+.05,300,.6,.25,'sine',sg,70);tone(t+.75,170,.18,.3,'square',sg,60)},
 ui(t){tone(t,620,.08,.16,'sine',sg,820)}, buy(t){[0,4,7,12].forEach((d,i)=>tone(t+i*.07,hz(72+d),.3,.16,'triangle'))},
};
