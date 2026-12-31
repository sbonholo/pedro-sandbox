/* all sound is made live: no files */
const SND=(()=>{let A=null,M,FX,MU,on=true,mus=true,noise,next=0,step=0,song=0,boss=false,play=false;
const CH=[[9,5,0,7],[9,7,5,4],[9,5,7,4],[9,8,5,4],[2,9,5,4],[0,7,9,5]],ROOT=[45,47,43,45,41,48];
function init(){if(A){if(A.state!=='running')A.resume().catch(()=>{});return}try{A=new (window.AudioContext||window.webkitAudioContext)();const k=A.createDynamicsCompressor();k.connect(A.destination);M=A.createGain();M.connect(k);FX=A.createGain();FX.connect(M);MU=A.createGain();const lp=A.createBiquadFilter();lp.frequency.value=3600;MU.connect(lp);lp.connect(M);noise=A.createBuffer(1,A.sampleRate,A.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;vol();A.resume().catch(()=>{});setInterval(tick,60)}catch(e){A=null}}
function vol(){if(A){FX.gain.value=on?.55:0;MU.gain.value=mus?.2:0}}
function tone(f,t,d,type,v,out,f2,at){const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+(at||.005));g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.02)}
function nz(t,d,v,f,q,out,f2,ty){const s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();s.buffer=noise;s.loop=true;b.type=ty||'bandpass';b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(g);g.connect(out);s.start(t,Math.random());s.stop(t+d+.02)}
const mf=n=>440*Math.pow(2,(n-69)/12),last={};
function fx(n,p){if(!A||!on||A.state!=='running')return;const t=A.currentTime,gap={shot:.09,hit:.05,gem:.035,kill:.045,zap:.09,slash:.07,arrow:.06,thud:.05,clang:.08,coin:.05}[n]||.03;if(last[n]&&t-last[n]<gap)return;last[n]=t;p=p||0;const T=(f,d,ty,v,f2,o)=>tone(f,t+(o||0),d,ty,v,FX,f2),N=(d,v,f,q,f2,o)=>nz(t+(o||0),d,v,f,q,FX,f2);
switch(n){case'shot':N(.16,.13,900,1,300);T(240,.1,'sine',.08,120);break;case'hit':T(320,.06,'square',.05,160);break;
case'kill':T(300+p*22,.13,'triangle',.2,90);N(.12,.16,1400,.8,400);break;case'gem':T(mf(76+[0,2,4,7,9,12,14,16][p%8]),.12,'sine',.1);break;case'coin':T(988,.07,'square',.06);T(1319,.18,'square',.06,0,.06);break;
case'swoop':N(.32,.5,500,1.2,2600);T(180,.3,'sine',.2,520);break;case'chomp':T(170+p*14,.09,'square',.17,70);N(.07,.4,2200,1.5,700,.02);T(520+p*40,.12,'triangle',.16,880+p*40,.05);break;
case'hurt':T(210,.25,'sawtooth',.2,70);N(.18,.3,600,.8,200);break;case'level':[0,4,7,12].forEach((k,i)=>T(mf(72+k),.3,'triangle',.18,0,i*.07));break;case'pick':T(660,.1,'triangle',.2);T(990,.2,'triangle',.2,0,.07);break;
case'grow':T(70,1.1,'sawtooth',.34,170);T(105,1.1,'sawtooth',.25,240);N(1.1,.5,400,.7,1500);[0,4,7,12,16].forEach((k,i)=>T(mf(60+k),.7,'triangle',.16,0,.35+i*.09));break;
case'roar':T(95,.9,'sawtooth',.36,50);T(143,.8,'sawtooth',.2,66);N(.9,.5,700,.6,220);break;case'zap':N(.12,.35,3800,2,1200);T(1500,.1,'sawtooth',.06,200);break;case'nova':T(900,.4,'sine',.14,2200);N(.4,.2,5200,1,2600);break;
case'boom':T(120,.45,'sine',.5,36);N(.4,.5,700,.6,90);break;case'warn':T(330,.16,'square',.09);T(330,.16,'square',.09,0,.24);break;case'chest':[0,5,9,12].forEach((k,i)=>T(mf(67+k),.22,'square',.07,0,i*.06));break;
case'win':[0,4,7,12,7,12,16].forEach((k,i)=>T(mf(64+k),.4,'triangle',.2,0,i*.12));break;case'lose':[7,3,0,-5].forEach((k,i)=>T(mf(60+k),.5,'triangle',.18,0,i*.2));break;case'crack':N(.09,.6,1800,1.2,700);T(200,.08,'square',.1,90);break;case'slash':N(.13,.34,2600,1.1,700);break;case'slash3':N(.22,.45,2200,.9,420);T(150,.2,'sine',.25,60,.08);break;case'clang':T(1850,.12,'square',.09,1500);T(2780,.16,'square',.06);N(.05,.3,5200,2);break;
case'arrow':N(.1,.2,1500,1.4,500);T(520,.09,'triangle',.12,240);break;case'thud':T(130,.11,'sine',.32,55);N(.05,.2,900,1,300);break;case'spin':N(.5,.32,600,1.2,3000);break;
case'merge':[0,4,7,12,16].forEach((k,i)=>T(mf(62+p*2+k),.28,'triangle',.2,0,i*.06));N(.3,.18,5200,1,2200,.1);break;case'horn':T(196,.5,'sawtooth',.16,0);T(294,.6,'sawtooth',.14,0,.22);T(147,.6,'sawtooth',.1,0,.22);break;
case'ui':T(520,.07,'triangle',.14,700);break;case'dash':T(700,.1,'sine',.08,900);break}}
function tick(){if(!A||A.state!=='running'||!play||!mus){if(A)next=0;return}const bpm=boss?144:play==='home'?88:124,sl=60/bpm/4;if(!next)next=A.currentTime+.05;while(next<A.currentTime+.2){note(step++,next,sl);next+=sl}}
function note(s,t,sl){const bar=(s>>4)%4,q=s%16,r=ROOT[song],c=CH[song][bar],mn=[9,4,2].includes(c),tri=[0,mn?3:4,7],b=r+c,home=play==='home';
 if(q%4===0&&!home||q===0)tone(mf(b-12),t,sl*(home?12:3.4),'triangle',.85,MU);if(q%8===6&&!home)tone(mf(b),t,sl*1.5,'triangle',.5,MU);
 if(q===0)for(const k of tri)tone(mf(b+12+k),t,sl*15,'sawtooth',.075,MU,0,.12);
 const arp=[0,1,2,1,0,2,1,2][(q>>1)%8];if(q%2===0)tone(mf(b+24+tri[arp]+(q>9?12:0)),t,sl*2.2,home?'sine':'square',home?.22:.075,MU);
 const pent=[0,2,4,7,9],L=((s*7+(s>>5)*3+song*5)*2654435761>>>0)/4294967296;if(!home&&(s>>6)%2&&q%2===0&&L>.42)tone(mf(r+24+pent[(L*37|0)%5]+(L>.8?12:0)),t,sl*3,'triangle',.3,MU);
 if(!home){if(q%(boss?4:8)===0){tone(130,t,.16,'sine',1.2,MU,42)}if(q%8===4)nz(t,.14,.55,1800,.7,MU,900);if(q%2===0)nz(t,.04,q%4===2?.3:.16,8000,1,MU)}}
return{init,fx,set(a,b){on=a;mus=b;vol()},music(m,s,b){play=m;if(s!=null)song=s%6;boss=!!b},hold(){if(A&&A.state==='running')A.suspend().catch(()=>{})},back(){if(A)A.resume().catch(()=>{})}}})();
