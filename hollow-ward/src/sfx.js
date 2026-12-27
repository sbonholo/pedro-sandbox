// Every sound is built here, sample by sample, from models of the real thing:
// shoes hitting a floor, a hinge sticking and slipping, a throat with a rattle in it, rain on glass.
export const SR=44100;
const R=Math.random,rr=(a,b)=>a+R()*(b-a),TAU=Math.PI*2,isF=f=>typeof f=='function';
const buf=s=>new Float32Array(Math.max(1,Math.round(s*SR)));
const white=s=>{const o=buf(s);for(let i=0;i<o.length;i++)o[i]=R()*2-1;return o};
const brown=s=>{const o=buf(s);let l=0;for(let i=0;i<o.length;i++){l=(l+(R()*2-1)*.02)/1.02;o[i]=l*3.5}return o};
// one-pole low and high pass; f can change over time
function lp(x,f,n=1){let o=x;for(let k=0;k<n;k++){const y=new Float32Array(o.length),fn=isF(f);let s=0,a=fn?0:1-Math.exp(-TAU*f/SR);for(let i=0;i<o.length;i++){if(fn&&!(i&31))a=1-Math.exp(-TAU*Math.max(10,f(i/SR))/SR);s+=a*(o[i]-s);y[i]=s}o=y}return o}
function hp(x,f,n=1){let o=x;for(let k=0;k<n;k++){const l=lp(o,f),y=new Float32Array(o.length);for(let i=0;i<y.length;i++)y[i]=o[i]-l[i];o=y}return o}
// resonant band-pass (a ringing resonator), peak gain 1
function bp(x,f,q){const o=new Float32Array(x.length),fn=isF(f),d=1/q;let l=0,b=0,g=fn?0:2*Math.sin(Math.PI*Math.min(f,6800)/SR);for(let i=0;i<x.length;i++){if(fn&&!(i&15))g=2*Math.sin(Math.PI*Math.min(Math.max(20,f(i/SR)),6800)/SR);l+=g*b;const h=x[i]-l-d*b;b+=g*h;o[i]=b*d}return o}
const env=(x,fn)=>{const n=x.length;for(let i=0;i<n;i++)x[i]*=fn(i/SR,i/n);return x};
const mix=(d,s,at=0,g=1)=>{const o=Math.round(at*SR);for(let i=0;i<s.length&&i+o<d.length;i++)d[i+o]+=s[i]*g;return d};
const norm=(x,p=.9)=>{let m=0;for(let i=0;i<x.length;i++){const v=Math.abs(x[i]);if(v>m)m=v}if(m>0){const k=p/m;for(let i=0;i<x.length;i++)x[i]*=k}return x};
const sat=(x,k)=>{for(let i=0;i<x.length;i++)x[i]=Math.tanh(x[i]*k);return x};
const fade=(x,a=.002,r=.012)=>{const n=x.length,A=Math.min(n,a*SR|0),B=Math.min(n,r*SR|0);for(let i=0;i<A;i++)x[i]*=i/A;for(let i=0;i<B;i++)x[n-1-i]*=i/B;return x};
const loopify=(x,f=.25)=>{const F=f*SR|0,n=x.length-F,o=x.slice(0,n);for(let i=0;i<F;i++){const w=i/F;o[i]=x[i]*Math.sqrt(w)+x[n+i]*Math.sqrt(1-w)}return o};
// struck object: a set of ringing modes [freq, decay seconds, level]
const modal=(dur,modes)=>{const o=buf(dur);for(const[f,d,a]of modes){if(f>SR*.45)continue;const w=TAU*f/SR,ph=R()*TAU,k=Math.exp(-1/(d*SR));let e=a;for(let i=0;i<o.length&&e>1e-4;i++){o[i]+=e*Math.sin(w*i+ph);e*=k}}return fade(o,.0004,.004)};
// a throat: pulses from vocal folds (with roughness) pushed through resonances
function voice(dur,f0,fm,{breath=.1,fry=0,jit=.02,tilt=2500,sub=0}={}){const n=Math.round(dur*SR),src=new Float32Array(n);let ph=R(),cyc=0,j=1,am=1,dr=0;
 for(let i=0;i<n;i++){dr=(dr+(R()-.5)*.003)*.9995;ph+=f0(i/SR,i/n)*(1+dr)*j/SR;if(ph>=1){ph-=1;cyc++;j=1+(R()-.5)*2*jit;am=(sub&&cyc&1?1-sub:1)*(1-R()*fry)}const g=ph<.7?(ph/.7)**2:1-(ph-.7)/.3;src[i]=(g-.38)*am+(R()*2-1)*breath*(.35+g)}
 const s=lp(src,tilt),o=new Float32Array(n);for(const[f,q,g]of fm)mix(o,bp(s,f,q),0,g);return o}
// dry clicks through a throat: the death rattle
function rattle(dur,rate,fm,irr=.3){const n=Math.round(dur*SR),src=new Float32Array(n);let t=0;while(t<dur){const i=t*SR|0,a=.45+R()*.55;for(let k=0;k<22&&i+k<n;k++)src[i+k]+=a*(1-k/22)*(R()*.7+.3)*(k&1?-1:1);t+=1/(rate(t,t/dur)*(1+(R()-.5)*irr))}
 const o=new Float32Array(n);for(const[f,q,g]of fm)mix(o,bp(src,f,q),0,g);return o}
const bumps=(n,d,w0,w1)=>{const b=[];for(let i=0;i<n;i++)b.push([rr(0,d),rr(w0,w1),rr(.4,1)]);return t=>{let e=0;for(const[c,w,a]of b)e+=a*Math.exp(-(((t-c)/w)**2));return e}};

const G={
 step(){const o=buf(.34);mix(o,env(lp(white(.07),rr(700,1100)),t=>Math.exp(-t*85)),0,.9);mix(o,modal(.14,[[rr(84,108),.038,.9],[rr(160,205),.026,.5]]),0,.8);mix(o,env(bp(white(.03),rr(2200,3200),1.2),t=>Math.exp(-t*260)),.002,.22);
  const d=rr(.085,.12);mix(o,env(lp(white(.08),rr(1200,1800)),t=>Math.exp(-t*65)*Math.min(1,t*400)),d,.34);mix(o,env(bp(white(.06),rr(3000,4400),1),t=>Math.exp(-t*110)*Math.min(1,t*300)),d+.004,.09);return norm(fade(o),.8)},
 scuff(){const o=env(bp(white(.16),rr(1800,2600),.9),(t,u)=>Math.sin(Math.PI*u)**2);return norm(fade(mix(o,lp(white(.16),500),0,.3)),.5)},
 mstep(){const o=buf(.55);mix(o,modal(.34,[[rr(46,56),.1,1.2],[rr(88,118),.055,.6],[rr(150,190),.03,.3]]),0,1);mix(o,env(lp(white(.14),rr(480,760),2),t=>Math.exp(-t*42)),0,1.5);mix(o,env(bp(white(.06),rr(1300,2100),.8),t=>Math.exp(-t*100)),.004,.3);
  for(let k=0;k<4;k++)mix(o,env(bp(white(.014),rr(3200,5200),3),t=>Math.exp(-t*480)),rr(.012,.075),rr(.1,.22));return norm(fade(o),.9)},
 creak(close){const dur=rr(.95,1.4),src=buf(dur),r0=rr(20,32),w=rr(8,13),ph=R()*9;let t=0;while(t<dur){const u=t/dur,i=t*SR|0,a=(.35+.65*Math.sin(Math.PI*u))*(.6+R()*.4);for(let k=0;k<9&&i+k<src.length;k++)src[i+k]+=a*(1-k/9);t+=1/(r0*(1+2.6*Math.sin(Math.PI*u)**2*(.6+.4*Math.sin(u*w+ph)))*(1+(R()-.5)*.14))}
  const b=rr(.85,1.2),o=buf(dur+.45),at=close?0:.07;for(const[f,q,g]of[[430,14,1],[790,18,.8],[1180,22,.7],[1900,20,.45],[2750,16,.25]])mix(o,bp(src,f*b,q),at,g);mix(o,lp(src,280),at,.12);norm(o,.5);
  const latch=norm(mix(modal(.1,[[rr(1700,2100),.013,.6],[rr(2900,3400),.008,.4],[rr(560,680),.022,.5]]),env(hp(white(.01),2000),t=>Math.exp(-t*500)),0,.4),.45);
  if(close){mix(o,modal(.3,[[rr(70,84),.07,1],[rr(140,170),.05,.6],[rr(300,360),.03,.3]]),dur-.02,.55);mix(o,env(lp(white(.06),1400),t=>Math.exp(-t*80)),dur-.02,.4);mix(o,latch,dur+.03,.8)}else mix(o,latch,0,1);return fade(o)},
 slam(){const o=buf(1.3);mix(o,modal(.7,[[rr(56,68),.17,1.3],[rr(102,122),.12,.9],[rr(178,212),.09,.6],[rr(320,380),.06,.35],[rr(610,700),.04,.2]]),0,1);mix(o,env(lp(white(.14),2600),t=>Math.exp(-t*50)),0,1.2);mix(o,env(bp(white(.03),3800,1),t=>Math.exp(-t*240)),0,.5);
  for(let k=0;k<6;k++)mix(o,modal(.1,[[rr(1500,2600),.02,.2],[rr(3000,4200),.012,.12]]),.07+k*rr(.03,.06),.6*Math.exp(-k*.5));return norm(sat(o,1.3),.95)},
 clang(){const base=rr(330,470),rt=[1,1.59,2.14,2.65,3.16,3.5,4.24,5.4,6.3,7.9,9.6],o=buf(2.7);let t=0,gap=rr(.2,.3),g=1;for(let b=0;b<11&&t<2.3;b++){mix(o,modal(1.2,rt.map((r,i)=>[base*r*(1+rr(-.004,.004)),rr(.25,.9)/(1+i*.25),R()*(i<3?1:.6)/(1+i*.15)])),t,g);mix(o,env(hp(white(.012),3000),t=>Math.exp(-t*600)),t,g*.5);t+=gap;gap*=rr(.5,.68);g*=.74}return norm(fade(o),.9)},
 knock(){const o=buf(1.1),b=rr(.8,1.2);for(let k=0;k<3;k++){mix(o,modal(.3,[[170*b,.05,1],[410*b,.035,.6],[760*b,.025,.35],[1500*b,.012,.15]]),k*rr(.24,.3),1-k*.12);mix(o,env(lp(white(.02),1800),t=>Math.exp(-t*200)),k*.27,.3)}return norm(fade(o),.8)},
 groan(){const d=rr(2.8,3.6),f=rr(58,74),o=voice(d,(t,u)=>f*(1-.1*u+.02*Math.sin(t*2.1)),[[f*3,9,1],[f*6.1,12,.6],[f*12.4,14,.25]],{breath:.03,jit:.006,tilt:1800});return norm(fade(env(o,(t,u)=>Math.sin(Math.PI*u)**1.5),.2,.4),.7)},
 drip(){const o=buf(.3),f=rr(800,1300);let ph=0;for(let i=0;i<o.length;i++){const t=i/SR;ph+=TAU*f*(1+1.1*Math.min(1,t*28))/SR;o[i]=Math.sin(ph)*Math.exp(-t*75)*Math.min(1,t*900)}mix(o,env(lp(white(.02),900),t=>Math.exp(-t*240)),0,.25);return norm(fade(o),.6)},
 lub(){return thump(47,.075)},dub(){return thump(63,.05)},
 inh(){const d=rr(.42,.58),x=white(d),o=bp(x,t=>1500+900*t/d,1.4),k=rr(48,62);mix(o,bp(x,t=>2900+500*t/d,2),0,.5);mix(o,bp(x,650,1.5),0,.22);return norm(fade(env(lp(o,4200,2),(t,u)=>Math.sin(Math.PI*u)**1.3*(1-.3*Math.max(0,Math.sin(t*k)))),.02,.05),.6)},
 exh(){const d=rr(.5,.72),x=white(d),o=bp(x,t=>1100-400*t/d,1.2);mix(o,bp(x,480,1.5),0,.5);mix(o,bp(x,2400,2),0,.18);return norm(fade(env(lp(o,3400,2),(t,u)=>Math.min(1,u*7)*(1-u)**1.2),.01,.05),.6)},
 gasp(){const d=.34,x=white(d),o=bp(x,t=>1900+1500*t/d,1.6);mix(o,bp(x,t=>3300+700*t/d,2.4),0,.6);mix(o,voice(d,(t,u)=>190+120*u,[[700,3,1],[1500,4,.5]],{breath:.2,jit:.03}),0,.12);return norm(fade(env(lp(o,5200,2),(t,u)=>Math.min(1,u*9)*(1-u)**.6),.005,.04),.7)},
 thunder(){const d=rr(5,6.4),b=bumps(6,d*.6,.15,.5),o=lp(brown(d),t=>60+520*Math.exp(-t*1.2),2);env(o,(t,u)=>(b(t)+.25)*Math.min(1,t*30)*(1-u)**1.3);mix(o,env(lp(white(.6),t=>3000*Math.exp(-t*8)+200),t=>Math.exp(-t*6)),.03,.25);return norm(fade(o,.01,.3),.95)},
 rain(){const d=4.4,g=bumps(9,d,.3,.9),o=env(lp(hp(white(d),900),5200,2),t=>.75+.12*g(t));for(let k=0;k<520;k++)mix(o,env(bp(white(.008),rr(1800,5000),2),t=>Math.exp(-t*520)),rr(0,d-.02),rr(.5,2));return norm(loopify(o,.35),.6)},
 // water under pressure shooting out of a broken pipe: a hard hiss, with wet splatter underneath
 spray(){const d=3.4,x=white(d),o=hp(lp(x,7500),1500,2);mix(o,bp(x,t=>2700+500*Math.sin(t*11),1.2),0,.5);mix(o,env(lp(white(d),900),t=>.55+.45*Math.sin(t*23+Math.sin(t*5)*3)**2),0,.9);env(o,t=>.84+.16*Math.sin(t*37)*Math.sin(t*13));return norm(loopify(o,.4),.7)},
 // a spider running over a ceiling tile: a short burst of tiny dry ticks
 skit(){const d=rr(.22,.42),o=buf(d);let t=.005;while(t<d-.02){mix(o,fade(hp(white(.004),3000),.0002,.003),t,rr(.3,1));t+=rr(.012,.036)}return norm(bp(o,rr(3800,5200),1.2),.5)},
 // an angry spider right in your face
 // the big spider: a dry shriek with a fast rattle of clicks inside it
 screech(){const d=1.05,x=white(d),o=bp(x,t=>2600+2600*Math.min(1,t/.08)-900*t,3);mix(o,bp(x,t=>4700+600*Math.sin(t*23),5),0,.7);env(o,(t,u)=>.55+.45*Math.sign(Math.sin(t*TAU*(48+30*u))));
  mix(o,voice(d,(t,u)=>(1250+500*Math.sin(Math.PI*Math.min(1,u*2.2))-420*u)*(1+.07*Math.sin(t*83)),[[2100,5,1],[3300,6,.9],[4600,6,.6]],{breath:.25,fry:.5,jit:.06,sub:.4,tilt:6500}),0,.9);
  mix(o,rattle(d,(t,u)=>70-25*u,[[3000,3,1],[5200,4,.7]],.4),0,.6);env(o,(t,u)=>Math.min(1,t/.008)*Math.pow(1-u,.6));return norm(sat(o,1.6),.95)},
 // its jaws working, right at your ear
 chitter(){const d=1,o=rattle(d,t=>24+10*Math.sin(t*9),[[1800,4,1],[3400,5,.8],[5600,5,.5]],.5);mix(o,bp(white(d),t=>3800+800*Math.sin(t*40),4),0,.12);env(o,(t,u)=>Math.min(1,t/.01)*Math.pow(1-u,.5));return norm(o,.8)},
 // a small radio with nothing to tune to: hiss, crackle, and now and then something that is nearly a voice
 static(){const d=3.2,x=white(d),o=bp(x,t=>1900+500*Math.sin(t*3.1)+300*Math.sin(t*7.7),1.1);mix(o,hp(x,4500),0,.25);env(o,t=>.6+.25*Math.sin(t*13)*Math.sin(t*5.3)+.15*Math.sin(t*61));
  for(let k=0;k<70;k++)mix(o,env(hp(white(.01),2500),t=>Math.exp(-t*700)),rr(0,d-.02),rr(.6,2.2));
  for(let k=0;k<3;k++){const l=rr(.25,.5),f=rr(140,210);mix(o,env(voice(l,(t,u)=>f*(1+.3*Math.sin(u*9+k)),[[600,4,1],[1500,5,.6],[2400,6,.3]],{breath:.2,jit:.04}),(t,u)=>Math.sqrt(Math.sin(Math.PI*u))),rr(.1,d-.7),.5)}
  return norm(loopify(o,.3),.7)},
 // the radio catching on something: a short whine and a tear of noise
 squelch(){const d=rr(.16,.3),o=bp(white(d),t=>900+2600*t/d,4),w=buf(d);for(let i=0;i<w.length;i++){const t=i/SR;w[i]=Math.sin(TAU*(1400+900*Math.sin(t*40))*t)*.3}mix(o,w);return norm(fade(o,.004,.03),.7)},
 // a wheelchair rolling somewhere: a wheel that needs oil
 squeak(){const d=1.7,o=buf(d);for(let k=0;k<5;k++){const l=rr(.09,.16),f=rr(1900,2500),w=buf(l);for(let i=0;i<w.length;i++){const t=i/SR,u=t/l;w[i]=Math.sin(TAU*(f*(1+.08*u)+60*Math.sin(t*90))*t)*Math.sin(Math.PI*u)**2*(.6+.4*Math.sin(t*700))}mix(o,w,.05+k*.3+rr(-.03,.03),rr(.5,1))}mix(o,lp(brown(d),300),0,.5);return norm(o,.6)},
 // a neck that has not moved for a long time
 crack(){const d=.55,o=buf(d);let t=.01;for(let k=0,n=3+(R()*4|0);k<n;k++){mix(o,fade(bp(white(.012),rr(900,2200),3),.0003,.008),t,rr(.5,1));t+=rr(.03,.12)}return norm(o,.7)},
 // something eating: wet, with small bones in it
 chew(){const d=rr(.22,.34),w=rr(60,90),o=lp(white(d),t=>Math.max(300,2600-4000*t),2);env(o,(t,u)=>Math.sqrt(Math.sin(Math.PI*Math.min(1,u*1.3)))*(.5+.5*Math.sin(t*w)**2));for(let k=0;k<3;k++)mix(o,fade(bp(white(.02),rr(500,1400),4),.001,.015),rr(0,d-.03),rr(.6,1.2));return norm(o,.6)},
 // an old telephone bell, or a wind-up alarm
 ring(){const d=1.15,o=buf(d);for(let i=0;i<o.length;i++){const t=i/SR,a=(Math.sin(TAU*22*t)>0?1:.25)*Math.min(1,t/.01)*Math.min(1,(d-t)/.08);o[i]=a*(Math.sin(TAU*1320*t)*.5+Math.sin(TAU*1675*t)*.4+Math.sin(TAU*2640*t)*.2+Math.sin(TAU*3350*t)*.12)}return norm(o,.6)},
 // one hard breath while running: a quick pull in, then pushed out with a bit of voice in it
 puff(){const a=rr(.17,.22),b=rr(.26,.34),o=buf(a+b+.05),x=white(a),y=white(b),i=bp(x,t=>1700+1300*t/a,1.3),e=bp(y,t=>1250-500*t/b,1.1);mix(i,bp(x,3300,2),0,.4);env(i,(t,u)=>Math.sin(Math.PI*u)**1.2);mix(e,bp(y,520,1.4),0,.6);mix(e,voice(b,(t,u)=>150-45*u,[[620,3,1],[1150,4,.5]],{breath:.35,jit:.05}),0,.16);env(e,(t,u)=>Math.min(1,u*9)*(1-u)**1.1);mix(o,i,0,.7);mix(o,e,a+.03);return norm(fade(lp(o,4400,2),.005,.03),.65)},
 // what you carry, shaking as you run: keys, the radio clip, the flashlight in your hand
 gear(){const d=.2,o=buf(d);for(let k=0,n=3+(R()*3|0);k<n;k++)mix(o,modal(.07,[[rr(2300,3100),.018,.5],[rr(4200,5600),.012,.5],[rr(700,950),.01,.4]]),rr(0,.11),rr(.4,1));mix(o,env(bp(white(d),rr(900,1500),.8),(t,u)=>Math.sin(Math.PI*u)**2),0,.35);return norm(fade(o,.002,.03),.5)},
 // air rushing past your ears (loops)
 rush(){const d=3.4,x=white(d),o=lp(x,t=>520+160*Math.sin(t*5.1)+90*Math.sin(t*11.3),1);mix(o,bp(x,t=>1500+400*Math.sin(t*3.7),.7),0,.25);env(o,t=>.72+.28*Math.sin(t*7.9)*Math.sin(t*3.3));return norm(loopify(o,.4),.6)},
 // the scream when it finds you. Two throats at once, a hair apart from being in tune, with a growl under them and metal over them.
 // It cracks, tears, and climbs again. The fast flutter (60 to 90 a second) is what makes a real scream hard to bear.
 shriek(){const d=rr(2.2,2.5),k=rr(.92,1.1),c1=rr(.55,.75),c2=rr(1.15,1.4),fl=rr(62,88),f=(t,u)=>k*(t<.07?520+9500*t:1185+240*Math.sin(t*2.3)+(t>c1&&t<c1+.1?-520:0)+(t>c2?260*Math.min(1,(t-c2)*5):0)-900*Math.max(0,u-.72)*1.6)*(1+.05*Math.sin(t*43)+.035*Math.sin(t*fl*2));
  const fm=[[t=>1250+300*Math.sin(t*5),3,1],[2350,4,1],[3400,5,.85],[4700,5,.4]],o=buf(d);mix(o,voice(d,f,fm,{breath:.16,fry:.35,jit:.035,sub:.35,tilt:7000}),0,1);mix(o,voice(d,(t,u)=>f(t+.03,u)*.713,fm,{breath:.1,fry:.45,jit:.05,sub:.55,tilt:6000}),0,.8);
  mix(o,voice(d,(t,u)=>(118-46*u)*(1+.12*Math.sin(t*19)),[[340,2,1.2],[t=>820+260*Math.sin(t*4),3,1],[1900,4,.6]],{breath:.12,fry:.6,jit:.07,sub:.6,tilt:2600}),0,1.1);norm(o,1);
  const m=buf(d);let p1=0,p2=0;for(let i=0;i<m.length;i++){const t=i/SR,g=2700+700*Math.sin(t*1.7)+90*Math.sin(t*140);p1+=TAU*g/SR;p2+=TAU*g*1.059/SR;m[i]=(Math.sin(p1)+Math.sin(p2))*.5}mix(o,m,0,.13);mix(o,bp(white(d),t=>3000+900*Math.sin(t*6),1),0,.16);
  env(o,(t,u)=>(1-.42*(.5+.5*Math.sin(TAU*fl*t)))*(t>c1+.02&&t<c1+.07?.25:1)*Math.min(1,t*140)*(u<.75?1:((1-u)/.25)**1.4));sat(norm(o,1),3);return norm(lp(o,8500),.95)},
 hiss(){const d=.7,x=white(d),o=bp(x,t=>5200-2200*t,2.2);mix(o,hp(x,6000),0,.35);env(o,(t,u)=>Math.min(1,t/.02)*Math.pow(1-u,1.4)*(.75+.25*Math.sin(t*90)));return norm(o,.8)},
 // someone whispering right behind your ear: breath shaped by a moving mouth, never real words
 whisper(){const d=rr(1.3,1.9),x=white(d),o=buf(d);let t=.03;for(let i=0;i<9&&t<d-.3;i++){const l=rr(.11,.26),f1=rr(600,1300),f2=rr(1700,3100),s=x.slice(t*SR|0,(t+l)*SR|0),a=bp(s,tt=>f1+300*Math.sin(tt*14),4);mix(a,bp(s,tt=>f2-500*tt/l,5),0,.8);env(a,(tt,u)=>Math.sin(Math.PI*u)**.7);if(R()<.5)mix(a,env(hp(white(.03),4500),(tt,u)=>(1-u)**2),0,.5);mix(o,a,t,rr(.6,1));t+=l+rr(.02,.12)}return norm(fade(hp(o,400),.01,.05),.55)},
 // a woman humming a slow tune somewhere down the hall
 hum(){const N=[392,349.2,311.1,349.2,392,466.2,392],L=.62,d=N.length*L,o=voice(d,t=>{const i=Math.min(N.length-1,t/L|0),a=N[i],b=N[Math.min(N.length-1,i+1)],k=Math.max(0,(t/L-i-.8)/.2);return(a+(b-a)*k*k)*(1+.012*Math.sin(t*31))},[[310,5,1],[900,6,.25],[2500,8,.07]],{breath:.12,jit:.01,tilt:1600});return norm(fade(env(o,(t,u)=>(.75+.25*Math.sin(t/L*TAU-1.2))*Math.min(1,u*8)*Math.min(1,(1-u)*5)),.1,.3),.6)},
 // a child's laugh where no child should be
 giggle(){const d=1.15,o=buf(d);let t=.02,f=rr(540,620);for(let i=0;i<6;i++){const l=rr(.07,.1),s=voice(l,(tt,u)=>f*(1+.25*(1-u)),[[900,4,1],[1900,5,.6],[3300,6,.3]],{breath:.2,jit:.02,tilt:4200});env(s,(tt,u)=>Math.sin(Math.PI*u)**.6);mix(o,s,t,1-i*.1);t+=l+rr(.05,.08);f*=.93}return norm(fade(o,.005,.05),.55)},
 // something heavy and metal being dragged over the floor
 scrape(){const d=rr(2,2.8),x=white(d),o=bp(x,t=>700+250*Math.sin(t*3.1)+120*Math.sin(t*17),7);mix(o,bp(x,t=>1900+500*Math.sin(t*2.3),9),0,.6);mix(o,lp(x,160),0,.8);env(o,(t,u)=>Math.sin(Math.PI*u)**.5*(.55+.45*Math.abs(Math.sin(t*9+Math.sin(t*2.7)*2))));return norm(sat(o,2.5),.6)},
 wind(){const d=8.5,p=R()*9,q=R()*9,f=t=>390+150*Math.sin(t*.74+p)+80*Math.sin(t*2.2+q),x=white(d),o=bp(x,f,5);mix(o,bp(x,t=>f(t)*2.07,7),0,.3);mix(o,lp(x,200),0,.25);env(o,t=>.55+.45*Math.sin(t*.74+p+1)**2);return norm(loopify(o,.5),.6)},
 tone(){const d=4.4,o=lp(brown(d),150);mix(o,hp(white(d),5000),0,.006);return norm(loopify(o,.4),.7)},
 drone(){const d=9,o=buf(d),p=[R()*9,R()*9,R()*9,R()*9];for(let i=0;i<o.length;i++){const t=i/SR;o[i]=Math.sin(TAU*41*t)*(.6+.4*Math.sin(t*.35+p[0]))+.5*Math.sin(TAU*61.7*t+p[1])*(.5+.5*Math.sin(t*.52+p[2]))+.3*Math.sin(TAU*87.1*t)*(.5+.5*Math.sin(t*.27+p[3]))+.015*(Math.sin(TAU*1244.5*t)+Math.sin(TAU*1318.5*t))*Math.max(0,Math.sin(t*.7+p[1]))**4}
  mix(o,bp(white(d),t=>300+80*Math.sin(t*.4),3),0,.05);return norm(loopify(o,.6),.7)},
 pad(){const d=4.5,o=buf(d),fs=[55,58.27,82.4,87.3,110.3,116.5];for(let i=0;i<o.length;i++){let s=0;const t=i/SR;for(const f of fs)s+=((t*f)%1)*2-1;o[i]=s*(.7+.3*Math.sin(TAU*4.44*t)**2)}return norm(loopify(lp(o,520,2),.4),.7)},
 drum(){const o=thump(rr(52,60),.16);mix(o,env(lp(white(.08),900),t=>Math.exp(-t*60)),0,.5);return norm(sat(o,1.5),.9)},
 buzz(){const o=buf(2);for(let i=0;i<o.length;i++){const t=i/SR;let s=0;for(let k=1;k<=26;k++)s+=Math.sin(TAU*120*k*t+k*k)*(k==1?.7:k>12&&k<22?.5:.16)/Math.sqrt(k);o[i]=s}return norm(o,.5)},
 tink(){const o=modal(.16,[[rr(3000,3600),.03,.5],[rr(5000,5800),.02,.4],[rr(7400,8200),.012,.2]]);return norm(mix(o,env(hp(white(.004),4000),t=>Math.exp(-t*900)),0,.3),.5)},
 gen(){const n=2*SR,src=new Float32Array(n*2);for(let p=0;p<96;p++){const i=Math.round(p*SR/24),a=[1,.7,.9,.6][p%4];for(let k=0;k<220;k++)src[i+k]+=a*Math.exp(-k/42)*(R()*.5+.5)}
  const o=lp(src,160,2);for(let i=0;i<o.length;i++)o[i]*=2;mix(o,bp(src,95,4),0,1);mix(o,bp(src,240,5),0,.6);mix(o,bp(src,620,4),0,.3);const out=o.slice(n);mix(out,loopify(lp(bp(white(2.2),1300,1.5),2400,2),.2),0,.1);mix(out,loopify(lp(brown(2.2),90),.2),0,.8);return norm(hp(out,25),.8)},
 crank(){const d=1,o=voice(d,t=>104+16*Math.sin(TAU*7*t),[[300,3,1],[760,4,.6],[1400,4,.3]],{breath:.1,jit:.012});return norm(loopify(env(o,t=>.5+.5*Math.sin(TAU*7*t)**2),.04),.6)},
 genstart(){const d=2,fm=[[95,4,1],[240,5,.6],[620,4,.3]],o=rattle(d,(t,u)=>5+19*u*u,fm,.1);mix(o,lp(rattle(d,(t,u)=>5+19*u*u,[[160,1,1]],.1),200),0,1.5);env(o,(t,u)=>.4+.6*u);mix(o,voice(.9,(t,u)=>70+60*u,[[300,3,1],[760,4,.5]],{breath:.08}),0,.25);return norm(fade(o,.01,.2),.85)},
 breaker(){const o=modal(.6,[[rr(74,86),.13,1.2],[rr(180,200),.085,.7],[rr(420,460),.05,.4],[rr(2000,2300),.015,.3]]);return norm(mix(o,env(lp(white(.05),3000),t=>Math.exp(-t*120)),0,.7),.95)},
 click(){const c=()=>modal(.05,[[rr(2200,2600),.006,.6],[rr(3900,4300),.004,.4],[rr(850,950),.01,.4]]);return norm(mix(mix(buf(.12),c()),c(),.055,.6),.5)},
 card(){const o=buf(.2),f=()=>env(hp(white(.02),2500),t=>Math.exp(-t*300));mix(o,f());mix(o,f(),.07,.7);mix(o,modal(.06,[[1300,.012,.3],[2900,.006,.2]]));return norm(o,.5)},
 glass(){const h=()=>modal(.32,[[rr(2200,2400),.09,.5],[rr(3800,4100),.06,.4],[rr(5500,5900),.04,.25],[rr(1050,1150),.03,.2]]);return norm(mix(mix(buf(.45),h()),h(),.09,.5),.55)},
 paper(){const d=.5,b=bumps(7,d,.02,.06);return norm(fade(env(lp(hp(white(d),2200),6000),t=>b(t)),.005,.05),.45)},
 clack(){const o=modal(.14,[[rr(650,750),.02,.6],[rr(1400,1600),.015,.4],[rr(2500,2700),.01,.3]]);return norm(mix(o,env(lp(white(.05),1500),t=>Math.exp(-t*90)),0,.4),.55)},
 cloth(){const d=.6,b=bumps(4,d,.05,.12),o=env(bp(white(d),rr(700,1100),.7),t=>b(t));mix(o,modal(.2,[[90,.05,.5],[150,.03,.3]]),rr(.1,.2),.5);mix(o,modal(.2,[[80,.05,.4]]),rr(.35,.45),.4);return norm(fade(o,.01,.06),.5)},
 locker(){const o=buf(.9),src=buf(.3);let t=0;while(t<.3){const i=t*SR|0;for(let k=0;k<8&&i+k<src.length;k++)src[i+k]+=(1-k/8)*(.5+R()*.5);t+=1/(rr(60,75)*(1+2*Math.sin(Math.PI*t/.3)))}for(const[f,q,g]of[[900,16,1],[1600,20,.7],[2700,18,.4]])mix(o,bp(src,f,q),0,g*.5);
  mix(o,modal(.6,[[rr(220,260),.16,.8],[rr(480,540),.12,.6],[rr(800,860),.09,.5],[rr(1380,1460),.06,.3],[rr(2300,2500),.03,.2]]),.3,.8);mix(o,env(lp(white(.03),2500),t=>Math.exp(-t*150)),.3,.5);return norm(fade(o),.6)},
 lock(){const o=modal(.22,[[rr(120,140),.05,1],[rr(290,330),.03,.5],[rr(1600,1800),.01,.3]]);return norm(mix(o,env(hp(white(.01),1500),t=>Math.exp(-t*400)),0,.5),.7)},
 mbox(){const f=880,o=modal(1.6,[[f,.55,.6],[f*2.76,.25,.22],[f*5.4,.1,.1],[f*8.93,.04,.05]]);return norm(mix(o,env(hp(white(.004),3000),t=>Math.exp(-t*900)),0,.15),.5)},
 stinger(){const o=buf(2.9);let ph=0;for(let i=0;i<o.length;i++){const t=i/SR;ph+=TAU*(62*Math.exp(-t*1.2)+24)/SR;o[i]=Math.sin(ph)*Math.exp(-t*1.6)}
  mix(o,modal(2.7,[[55,1.6,.5],[58.3,1.5,.45],[110.4,1.1,.3],[116.9,1,.28],[165.6,.8,.15],[233.8,.6,.12]]),0,.9);
  const s=buf(2.2),ps=[311,330,349,370,740,784,831].map(()=>R());for(let i=0;i<s.length;i++){const t=i/SR;let v=0;[311,330,349,370,740,784,831].forEach((f,k)=>{ps[k]=(ps[k]+f*(1+.006*Math.sin(TAU*5.5*t+k))/SR)%1;v+=(ps[k]*2-1)*(k>3?.5:1)});s[i]=v}mix(o,env(lp(s,2600,2),t=>Math.min(1,t*50)*Math.exp(-t*2.2)),0,.16);
  mix(o,env(bp(voice(1,(t,u)=>1900+700*u+60*Math.sin(t*40),[[2400,3,1]],{jit:.03,tilt:6000}),2600,2),t=>Math.min(1,t*100)*Math.exp(-t*4)),0,.4);mix(o,env(bp(white(.5),t=>500+4000*t,1),t=>Math.min(1,t*20)*Math.exp(-t*7)),0,.5);return norm(sat(o,1.2),.95)},
 scream(){const d=rr(1.3,1.55),k=rr(.9,1.12),hi=voice(d,(t,u)=>k*(680+520*Math.sin(Math.PI*Math.min(1,u*1.6))**.7-250*u)*(1+.08*Math.sin(t*61)+.05*Math.sin(t*97)),[[t=>950+250*Math.sin(t*9),4,1],[1750,5,.9],[2900,6,.7],[4100,6,.35]],{breath:.09,fry:.22,jit:.022,sub:.5,tilt:5200});
  const lo=voice(d,(t,u)=>105+70*Math.sin(Math.PI*u)-30*u,[[420,3,1],[t=>980+200*Math.sin(t*7),4,.8],[2300,5,.4]],{breath:.08,fry:.35,jit:.035,sub:.6,tilt:2200}),o=buf(d);mix(o,hi,0,.9);mix(o,lo,0,.9);mix(o,lp(bp(white(d),1800,1),3500),0,.08);
  env(o,(t,u)=>Math.min(1,t*70)*(u<.7?1:((1-u)/.3)**1.5));return norm(sat(norm(o,1),2.4),.95)},
 roar(){const d=rr(1.6,2),k=rr(.85,1.15),o=voice(d,(t,u)=>k*(68+66*Math.sin(Math.PI*u)**1.5)*(1+.05*Math.sin(t*23)),[[t=>380+300*Math.sin(Math.PI*Math.min(1,t/d*1.3)),3,1],[t=>900+350*Math.sin(Math.PI*Math.min(1,t/d*1.3)),4,.8],[2200,5,.45],[3300,6,.2]],{breath:.1,fry:.4,jit:.035,sub:.55,tilt:2600});
  env(o,(t,u)=>Math.min(1,t*14)*(1-u)**.7);mix(o,env(rattle(.7,(t,u)=>30-18*u,THROAT),(t,u)=>Math.sin(Math.PI*u)),d-.72,.5);return norm(sat(norm(o,1),1.7),.9)},
 ratl(){const d=rr(.8,1.1);return norm(fade(env(rattle(d,(t,u)=>9+30*u*u,THROAT),(t,u)=>Math.sin(Math.PI*u)**.6),.01,.05),.6)},
 growl(){const d=5.2,o=buf(d),x=white(1.3),a=bp(x,t=>900+600*t/1.3,2);mix(a,bp(x,2800,8),0,.2);mix(o,env(lp(a,2600,2),(t,u)=>Math.sin(Math.PI*u)**1.4),.1,.5);
  mix(o,env(rattle(2.2,(t,u)=>13+16*Math.sin(Math.PI*u)**.8,THROAT),(t,u)=>Math.sin(Math.PI*u)**.6),1.6,1);mix(o,env(voice(2.2,t=>46+6*Math.sin(t*3),[[300,3,1],[700,4,.5]],{fry:.5,sub:.5,breath:.06,jit:.04}),(t,u)=>Math.sin(Math.PI*u)),1.6,.5);return norm(loopify(o,.2),.75)},
 snarl(){const d=1.75,o=buf(d);for(let k=0;k<3;k++){const f=rr(70,95),v=voice(.4,(t,u)=>f+50*Math.sin(Math.PI*u),[[520,3,1],[1150,4,.8],[2400,5,.4]],{breath:.14,fry:.45,jit:.04,sub:.55,tilt:3000});mix(o,env(v,(t,u)=>Math.min(1,u*8)*(1-u)**.6),k*.55+.02,1);mix(o,env(lp(bp(white(.14),rr(1500,2100),2),3200,2),(t,u)=>Math.sin(Math.PI*u)),k*.55+.41,.3)}return norm(loopify(sat(norm(o,1),1.6),.1),.8)},
 swing(){const d=.3,o=bp(white(d),t=>500+2600*Math.sin(Math.PI*t/d)**2,2.2);mix(o,lp(white(d),300),0,.3);return norm(fade(env(o,(t,u)=>Math.sin(Math.PI*u)**1.6),.01,.03),.6)},
 hit(){const o=buf(.45),b=bumps(5,.3,.015,.04);mix(o,modal(.3,[[rr(62,76),.07,1.2],[rr(110,135),.045,.6]]),0,1);mix(o,env(lp(white(.1),rr(700,1000),2),t=>Math.exp(-t*48)),0,1.3);mix(o,env(bp(white(.3),rr(900,1500),1.2),t=>b(t)*Math.exp(-t*7)),.02,.5);mix(o,modal(.2,[[rr(1900,2500),.05,.25],[rr(3400,4200),.03,.15]]),0,.6);return norm(sat(fade(o),1.3),.95)},
 shing(){const k=rr(.9,1.1),o=modal(.9,[[2100*k,.35,.5],[3340*k,.28,.4],[4720*k,.2,.3],[6150*k,.14,.2],[1270*k,.1,.15]]);mix(o,env(hp(white(.1),3000),(t,u)=>Math.sin(Math.PI*u)),0,.25);return norm(fade(env(o,t=>Math.min(1,t*60)),.002,.1),.5)},
 snap(){const o=buf(.9);mix(o,modal(.25,[[rr(1500,1900),.03,.8],[rr(2900,3500),.02,.6],[rr(420,520),.04,.6]]),0,1);mix(o,env(hp(white(.02),1500),t=>Math.exp(-t*300)),0,.8);for(let k=0;k<3;k++)mix(o,modal(.5,[[rr(2200,3200),.12,.4],[rr(4000,5600),.08,.3],[rr(1100,1500),.06,.2]]),.12+k*rr(.09,.16),.6*Math.exp(-k*.5));return norm(fade(o),.8)}
};
const THROAT=[[340,7,1],[860,9,.8],[1650,10,.5],[2600,10,.3]];
function thump(f,d){const o=buf(.28);let ph=0;for(let i=0;i<o.length;i++){const t=i/SR;ph+=TAU*f*(1+1.2*Math.exp(-t*60))/SR;o[i]=Math.sin(ph)*Math.exp(-t/d)*Math.min(1,t*800)}return norm(fade(mix(o,env(lp(white(.05),180,2),t=>Math.exp(-t*60)),0,.6)),.9)}
// how many different takes of each sound
const TAKES={step:6,scuff:3,mstep:5,creak:3,slam:3,clang:3,knock:2,groan:2,drip:4,inh:3,exh:3,thunder:2,tink:3,scream:2,roar:3,ratl:3,skit:4,whisper:3,squelch:3,shriek:3,puff:5,gear:5,chew:4,crack:3,cloth:2,swing:3,hit:3};
export async function makeSfx(tick){const out={},names=Object.keys(G);let i=0;for(const n of names){const k=TAKES[n]||1;out[n]=[];for(let j=0;j<k;j++)out[n].push(G[n](n=='creak'&&j==2));if(tick&&!(++i%4))await tick(i/names.length)}out.creakClose=[out.creak.pop()];return out}
