/* All sound is made here, note by note: soft effects and an endless bossa that never plays the same way twice. */
const hz=n=>440*2**((n-69)/12),PEN=[0,2,4,7,9,12,14,16,19,21,24];
const CH={M:[4,7,11,14],m:[3,7,10,14],d:[4,10,14,21]};
const PRG=[[[0,'M'],[9,'m'],[2,'m'],[7,'d']],[[5,'M'],[4,'m'],[2,'m'],[0,'M']],[[0,'M'],[5,'M'],[4,'m'],[9,'m']],[[9,'m'],[2,'m'],[7,'d'],[0,'M']],[[5,'M'],[7,'d'],[4,'m'],[9,'m']]];
const FORM=['calm','groove','tune','tune','rest','groove','tune','calm'];
const COMP=[[0,3,6,10,13],[2,6,8,11,14],[0,3,7,10],[2,5,8,12]];
export function makeAudio(A){
 const G=(v,to)=>{const g=A.createGain();g.gain.value=v;g.connect(to);return g},LP=(f,to)=>{const q=A.createBiquadFilter();q.type='lowpass';q.frequency.value=f;q.Q.value=.3;q.connect(to);return q};
 const comp=A.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.knee.value=16;comp.attack.value=.004;comp.release.value=.2;comp.connect(A.destination);
 const fx=G(1.5,comp),tone_=LP(5200,comp),mu=G(0,tone_),dl=A.createDelay(1);dl.delayTime.value=.34;const fb=G(.3,dl),wet=G(.32,mu);dl.connect(LP(1700,fb));dl.connect(wet);
 const nz=A.createBuffer(1,A.sampleRate,A.sampleRate);{const x=nz.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1}
 const env=(g,t,v,a,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
 /* every finished note is let go, so that hours of play cost the same as the first minute */
 const bye=(o,...L)=>{o.onended=()=>{o.disconnect();for(const q of L)q.disconnect()}};
 const osc=(ty,f,t,v,a,d,to,f2)=>{const o=A.createOscillator(),g=A.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);env(g,t,v,a,d);o.connect(g).connect(to);o.start(t);o.stop(t+a+d+.02);bye(o,g)};
 const hiss=(t,d,v,f,to,ty='lowpass',a=.006)=>{const s=A.createBufferSource(),q=A.createBiquadFilter(),g=A.createGain();s.buffer=nz;q.type=ty;q.frequency.value=f;env(g,t,v,a,d);s.connect(q).connect(g).connect(to);s.loop=true;s.start(t,Math.random()*.9);s.stop(t+a+d+.02);bye(s,q,g)};
 const pl=LP(2300,mu),pad=LP(900,mu);
 const kal=(n,t,v,to,d=.8)=>{osc('sine',hz(n),t,v,.005,d,to);osc('sine',hz(n)*3,t,v*.12,.003,d*.25,to)};
 /* ---- music: tempo rises a little as the work goes up ---- */
 let next=0,bar=0,st=0,key=0,prg=PRG[0],form=0,mot=[],on=false,x_=0;const R=Math.random,pick=a=>a[R()*a.length|0];
 const motif=()=>{const o=[];let k=3+(R()*4|0);for(const s of pick([[0,3,6,12],[2,6,8,14],[0,6,10],[4,7,10,16,22],[0,3,8,11,18]])){o.push([s,k]);k=Math.max(1,Math.min(8,k+pick([-2,-1,-1,1,1,2])))}return o};
 function stepAt(t){const s=st%16,b=bar%8,sec=FORM[form%FORM.length],[root,q]=prg[b>>1],c=CH[q],B=60/bpm()/4,hum=()=>R()*.012;
  const beat=sec==='groove'||sec==='tune',R0=48+key+root-(root>6?12:0);
  if(!s&&!(b&1))c.slice(0,3).forEach((n,i)=>{const o=A.createOscillator(),g=A.createGain(),d=B*32;o.type='triangle';o.frequency.value=hz(R0+n+(n<5?12:0))*(1+(i-1)*.0015);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.05,t+1.1);g.gain.setValueAtTime(.05,t+d-.7);g.gain.linearRampToValueAtTime(.0001,t+d+.5);o.connect(g).connect(pad);o.start(t);o.stop(t+d+.6);bye(o,g)});
  if(COMP[(b&1)+(sec==='calm'||sec==='rest'?2:0)].includes(s)&&(beat||R()<.7))c.forEach((n,i)=>osc('triangle',hz(R0+12+n-(n>11?12:0)),t+i*.009+hum(),(.07+R()*.02)*(s?.85:1),.004,.42,pl));
  if(sec!=='calm'){const L=R0-12;if(s===0){osc('sine',hz(L),t,.12,.012,B*5,mu);osc('triangle',hz(L+12),t,.045,.012,B*4,pad)};if(s===6||s===8&&beat)osc('sine',hz(L+7),t,.085,.012,B*3,mu);if(s===14&&beat)osc('sine',hz(L),t,.085,.012,B*2,mu)}
  if(beat){hiss(t+hum()*.5,.03,s%4===2?.022:s%2?.007:.012,6500,mu,'highpass',.004);if([0,6,12].includes((s+(b&1)*4)%16)&&s%2===0)osc('sine',860,t,.022,.002,.04,mu)}
  if(sec==='tune'||sec==='rest'&&(b&3)===3)for(const[p,k]of mot)if((p+(b>>1&1&&p>9?2:0))%32===s+(b&1)*16&&(b%8<6||p<9)){const n=60+key+PEN[k]+12*(b===5&&k<3);kal(n,t+hum(),.1+R()*.03,mu);kal(n,t,.05,dl)}
  if(++st%16===0){bar++;if(bar%4===0&&R()<.55)mot=motif();if(bar%8===0){form++;prg=pick(PRG.filter(p=>p!==prg));mot=motif();if(form%4===0)key=pick([0,-3,2,-5,4].filter(k=>k!==key))}}}
 const bpm=()=>74+x_*16;mot=motif();
 function run(until){while(next<until){const B=60/bpm()/4;stepAt(next+(st%2?B*.14:0));next+=B}}
 /* ---- effects, in the key of the music and short enough to be heard thousands of times ---- */
 const last={},gap={tick:.045,fit:.075,coin:.07,btn:.05};
 function play(n,k=0,T=A.currentTime){if(gap[n]&&T-(last[n]??-1)<gap[n])return;last[n]=T;const r=60+key,t=T+.001,w=1+(R()-.5)*.03;
  ({tick:()=>osc('sine',300*w,t,.045,.004,.035,fx),btn:()=>{osc('sine',480,t,.06,.003,.05,fx,360)},turn:()=>{osc('sine',330*w,t,.045,.004,.07,fx,440)},whoosh:()=>hiss(t,.13,.05,1500,fx),
   thud:()=>{osc('sine',120*w,t,.2,.004,.15,fx,52);osc('triangle',262*w,t,.06,.003,.07,fx,180);hiss(t,.05,.09,900,fx)},hit:()=>kal(r+PEN[Math.min(Math.max(0,k-1),7)],t+.02,.075,fx,.32),miss:()=>osc('triangle',330,t,.05,.008,.18,fx,247),
   coin:()=>{kal(r+24,t,.03,fx,.14);kal(r+31,t+.05,.03,fx,.2)},crash:()=>{hiss(t,.24,.19,1300,fx);osc('sine',95,t,.16,.004,.22,fx,42)},fit:()=>{kal(r+12+PEN[k%5],t,.026,fx,.12);hiss(t,.02,.02,1800,fx)},
   floor:()=>[0,4,7].forEach((n,i)=>kal(r+12+n,t+i*.07,.06,fx,.35)),win:()=>[0,4,7,12].forEach((n,i)=>kal(r+12+n,t+i*.085,.07,fx,.5)),open:()=>[0,4,7,12,7,12,16].forEach((n,i)=>kal(r+12+n,t+i*.12,.075,fx,.6)),
   wind:()=>hiss(t,.9,.05,650,fx,'lowpass',.35),over:()=>[7,4,2,0].forEach((n,i)=>kal(r+12+n,t+i*.19,.06,fx,.55))})[n]?.()}
 return{play,run,
  /* called often: keeps the next moments written */
  tick(want,x,low){x_+=(x-x_)*.03;if(want!==on){on=want;const t=A.currentTime;mu.gain.cancelScheduledValues(t);mu.gain.setTargetAtTime(on?.72:0,t,on?.9:.15);if(on)next=Math.max(next,t+.1)}if(!on)return;tone_.frequency.setTargetAtTime(low?900:5200,A.currentTime,.25);if(next<A.currentTime)next=A.currentTime+.05;run(A.currentTime+.45)},
  off(k,x=0){x_=x;mu.gain.value=.72;next=.05}}}
