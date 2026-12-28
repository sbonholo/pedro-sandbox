let C,master,verb,night=0;export let muted=false;export const setNight=v=>{night=v};
export function setMute(m){muted=m;if(master)master.gain.value=m?0:.8}
export function start(){if(C){C.resume();return}try{C=new(window.AudioContext||window.webkitAudioContext)();master=C.createGain();master.gain.value=muted?0:.8;const cp=C.createDynamicsCompressor();master.connect(cp);cp.connect(C.destination);
 const L=C.sampleRate*1.6,b=C.createBuffer(2,L,C.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,3)}verb=C.createConvolver();verb.buffer=b;const vg=C.createGain();vg.gain.value=.35;verb.connect(vg);vg.connect(master);
 // forest air
 const n=C.createBuffer(1,C.sampleRate*4,C.sampleRate),d=n.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.98+(Math.random()*2-1)*.02;d[i]=l*4}const s=C.createBufferSource();s.buffer=n;s.loop=true;const f=C.createBiquadFilter();f.type='bandpass';f.frequency.value=420;f.Q.value=.4;const g=C.createGain();g.gain.value=.16;s.connect(f);f.connect(g);g.connect(master);s.start();bird();cricket();music()}catch(e){}}
export const suspend=()=>C&&C.suspend(),resume=()=>C&&C.resume();
function env(g,t,a,p,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function osc(type,f0,f1,t,d,v,wet){const o=C.createOscillator(),g=C.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);env(g,t,.008,v,d);o.connect(g);g.connect(master);if(wet)g.connect(verb);o.start(t);o.stop(t+d+.05)}
function noise(t,d,v,fr,q=1,type='bandpass'){const L=C.sampleRate*d|0,b=C.createBuffer(1,L,C.sampleRate),x=b.getChannelData(0);for(let i=0;i<L;i++)x[i]=(Math.random()*2-1)*(1-i/L);const s=C.createBufferSource();s.buffer=b;const f=C.createBiquadFilter();f.type=type;f.frequency.value=fr;f.Q.value=q;const g=C.createGain();g.gain.value=v;s.connect(f);f.connect(g);g.connect(master);s.start(t)}
function cricket(){if(!C)return;if(C.state==='running'&&night>.5&&!muted){const t=C.currentTime+.05,f=4000+Math.random()*600;for(let i=0;i<3;i++)osc('sine',f,f*.985,t+i*.075,.05,.009)}setTimeout(cricket,450+Math.random()*1300)}
function bird(){if(!C)return;const t=C.currentTime+.1;if(C.state==='running'&&night<.5){const b=2300+Math.random()*1500,n=2+Math.random()*5|0;for(let i=0;i<n;i++)osc('sine',b*(1+Math.random()*.3),b*(.8+Math.random()*.5),t+i*.13,.08,.012,1)}setTimeout(bird,3500+Math.random()*7000)}
const SC=[0,3,5,7,10,12,15];let bar=0;function music(){if(!C)return;if(C.state==='running'){const t=C.currentTime+.05,root=[146.8,130.8,116.5,130.8][bar++%4];for(const m of[1,1.5,2.0]){const o=C.createOscillator(),g=C.createGain(),f=C.createBiquadFilter();o.type='triangle';o.frequency.value=root*m*(1+(Math.random()-.5)*.004);f.type='lowpass';f.frequency.value=620;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.022,t+2);g.gain.linearRampToValueAtTime(.0001,t+6.4);o.connect(f);f.connect(g);g.connect(master);g.connect(verb);o.start(t);o.stop(t+6.5)}
  for(let i=0;i<8;i++)if(Math.random()<.42){const f=293.7*Math.pow(2,SC[Math.random()*7|0]/12);osc('sine',f,f*.998,t+i*.62,.9,.026,1);osc('sine',f*3,f*3,t+i*.62,.12,.006,1)}}setTimeout(music,5000)}
export const sfx=(k,v=1)=>{if(!C||C.state!=='running'||muted)return;const t=C.currentTime,r=Math.random;switch(k){
 case'call':for(let i=0;i<9;i++){noise(t+i*.034,.024,.34,3300+i*160,7)}osc('triangle',520,980,t,.32,.10,1);osc('sine',780,1470,t+.05,.3,.06,1);break;
 case'join':osc('sine',900+r()*700,1500+r()*600,t,.06,.022*v);break;case'send':osc('triangle',700+r()*160,360,t,.09,.05);noise(t,.04,.08,2400,3);break;
 case'lift':osc('triangle',220,440,t,.16,.12,1);osc('triangle',330,660,t+.09,.2,.1,1);break;
 case'home':[0,4,7,12].forEach((n,i)=>osc('triangle',392*2**(n/12),392*2**(n/12),t+i*.07,.24,.085,1));break;
 case'pop':osc('sine',300+r()*140,860+r()*300,t,.09,.07,1);break;case'bite':noise(t,.03,.10*v,1700+r()*1500,4);break;
 case'thud':osc('sine',130,42,t,.3,.5);noise(t,.2,.22,300,1,'lowpass');break;case'roar':noise(t,.55,.36,900,5);osc('sawtooth',150,60,t,.5,.10,1);break;
 case'hurt':osc('sawtooth',300,110,t,.2,.12);noise(t,.1,.2,900);break;case'crack':for(let i=0;i<4;i++)noise(t+r()*.12,.05,.3,700+r()*1700,2);break;
 case'win':[0,4,7,12,16,19,24].forEach((n,i)=>osc('triangle',261.6*2**(n/12),261.6*2**(n/12),t+i*.11,.7,.11,1));break;case'drop':osc('sine',1100+r()*500,240,t,.07,.10*v,1);noise(t,.08,.14*v,1500,.7);break;
 case'ui':osc('sine',640,820,t,.06,.06);break;case'no':osc('triangle',260,190,t,.14,.09);break}};
