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
const CH=[[65,69,72,76],[67,71,74,77],[64,67,71,74],[69,72,76,79]], MEL=[0,-1,-1,2,-1,3,-1,2,1,-1,-1,2,-1,3,-1,-1];
function tick(){ if(!C||C.state!=='running')return; if(next<C.currentTime-.3)next=C.currentTime+.05;
  const s16=60/118/4;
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
 launch(t,p){noise(t,.45,.35,500,.7,3200);tone(t,180,.4,.22,'sine',sg,500+p*3)},
 perfect(t,n){const k=PEN[Math.min(n,10)];[0,4,7,12].forEach((d,i)=>tone(t+i*.05,hz(67+k+d),.4,.17,'triangle'));noise(t,.5,.4,900,.6,250);noise(t,.6,.12,5000,.5,1500)},
 clean(t){noise(t,.4,.38,900,.7,260);tone(t,300,.2,.12,'sine',sg,180)},
 flop(t){noise(t,.35,.75,420,.5,120);tone(t,150,.3,.4,'triangle',sg,50)},
 star(t,n){const f=hz(79+PEN[n%8]);tone(t,f,.16,.13,'triangle');tone(t,f*2,.1,.05)},
 flip(t,n){tone(t,300+Math.min(n,14)*45,.13,.13,'sine',sg,520+Math.min(n,14)*70)},
 bounce(t){tone(t,170,.35,.42,'sine',sg,760);tone(t+.03,340,.25,.14,'triangle',sg,1500);noise(t,.07,.25,2500,1)},
 pop(t){noise(t,.07,.4,1800,1)},
 zap(t){tone(t,900,.3,.2,'sawtooth',sg,90);noise(t,.3,.4,3000,.6,500)},
 calm(t){[0,7].forEach((d,i)=>tone(t+i*.07,hz(76+d),.25,.12))},
 ring(t){tone(t,260,.4,.2,'triangle',sg,1050);noise(t,.4,.16,900,1,3600)},
 hit(t){tone(t,480,.35,.24,'square',sg,120);noise(t,.15,.3,900,1)},
 smash(t){noise(t,.16,.4,1400,.8,300);tone(t,220,.2,.25,'square',sg,80)},
 place(t){[0,4,7,12,16].forEach((d,i)=>tone(t+i*.09,hz(65+d),.6,.16,'triangle'))},
 moon(t){[0,4,7,12,7,12,16,19,24].forEach((d,i)=>{tone(t+i*.11,hz(65+d),.8,.17,'triangle');tone(t+i*.11,hz(53+d),.8,.1,'sine')});noise(t,1.2,.2,5000,.4,800)},
 growl(t){tone(t,70,.8,.4,'sawtooth',sg,45);noise(t,.8,.25,180,1,90)},
 caught(t){tone(t,90,1,.5,'sawtooth',sg,35);noise(t,.9,.5,300,.6,90);tone(t+.1,600,.5,.2,'sine',sg,140)},
 ui(t){tone(t,620,.08,.16,'sine',sg,820)},no(t){tone(t,200,.14,.16,'square',sg,150)},buy(t){[0,4,7,12].forEach((d,i)=>tone(t+i*.07,hz(72+d),.3,.16,'triangle'))},
};
