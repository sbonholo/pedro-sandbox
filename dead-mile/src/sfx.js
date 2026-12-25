// Every sound is built here, sample by sample, from models of the real thing:
// a gun's crack and its echo off buildings, boots on a road, a dead throat with a rattle in it, rain, fire, wind.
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

function thump(f,d){const o=buf(.28);let ph=0;for(let i=0;i<o.length;i++){const t=i/SR;ph+=TAU*f*(1+1.2*Math.exp(-t*60))/SR;o[i]=Math.sin(ph)*Math.exp(-t/d)*Math.min(1,t*800)}return norm(fade(mix(o,env(lp(white(.05),180,2),t=>Math.exp(-t*60)),0,.6)),.9)}

const G={
 // boots on a road: heel, then sole, with a little grit
 step(){const o=buf(.3);mix(o,env(lp(white(.06),rr(900,1500)),t=>Math.exp(-t*90)),0,.9);mix(o,modal(.12,[[rr(90,120),.03,.8],[rr(180,230),.02,.4]]),0,.7);const d=rr(.07,.1);mix(o,env(bp(white(.07),rr(1800,3200),.9),t=>Math.exp(-t*70)*Math.min(1,t*400)),d,.4);for(let k=0;k<3;k++)mix(o,env(hp(white(.006),3500),t=>Math.exp(-t*700)),rr(.01,.12),rr(.05,.16));return norm(fade(o),.8)},
 stepDirt(){const o=buf(.32);mix(o,env(lp(white(.09),rr(500,800),2),t=>Math.exp(-t*50)),0,1.2);mix(o,env(bp(white(.16),rr(2400,4200),.8),(t,u)=>Math.sin(Math.PI*u)**2),.02,.3);mix(o,modal(.1,[[rr(70,95),.035,.7]]),0,.6);return norm(fade(o),.75)},
 // a walker's foot: it drags before it lands
 zstep(){const o=buf(.5);mix(o,env(bp(white(.22),rr(1400,2600),.8),(t,u)=>Math.sin(Math.PI*u)**1.5),0,.35);mix(o,env(lp(white(.1),rr(500,800),2),t=>Math.exp(-t*45)),.2,1.2);mix(o,modal(.2,[[rr(60,80),.06,1]]),.2,.7);return norm(fade(o),.8)},
 // pistol: the crack, the body of the shot, the slide, and the echo coming back off walls
 pistol(){const o=buf(1.5);mix(o,env(hp(white(.012),1800),t=>Math.exp(-t*420)),0,1.6);mix(o,env(lp(white(.09),t=>5200*Math.exp(-t*30)+500),t=>Math.exp(-t*42)),0,1.8);mix(o,thump(rr(120,150),.035),0,1.1);mix(o,modal(.08,[[rr(2300,2900),.012,.35],[rr(3900,4600),.008,.2]]),.03,.5);
  for(let k=0;k<7;k++)mix(o,env(lp(white(.16),rr(900,2200),2),(t,u)=>Math.sin(Math.PI*u)**.6),rr(.09,.8),.22*Math.exp(-k*.33));mix(o,env(lp(brown(1.2),700),t=>Math.exp(-t*4.5)*Math.min(1,t*40)),.03,1.1);return norm(sat(fade(o,.0002,.2),1.7),.97)},
 shotgun(){const o=buf(2);mix(o,env(hp(white(.02),1200),t=>Math.exp(-t*240)),0,1.5);mix(o,env(lp(white(.2),t=>3800*Math.exp(-t*16)+300),t=>Math.exp(-t*20)),0,2.2);mix(o,thump(rr(62,74),.09),0,2);mix(o,thump(rr(95,110),.06),.004,1.2);
  for(let k=0;k<9;k++)mix(o,env(lp(white(.22),rr(600,1700),2),(t,u)=>Math.sin(Math.PI*u)**.6),rr(.1,1.1),.3*Math.exp(-k*.28));mix(o,env(lp(brown(1.7),520),t=>Math.exp(-t*3.2)*Math.min(1,t*40)),.03,1.5);return norm(sat(fade(o,.0002,.25),2),.98)},
 rifle(){const o=buf(2.2);mix(o,env(hp(white(.008),2500),t=>Math.exp(-t*650)),0,2);mix(o,env(lp(white(.1),t=>7000*Math.exp(-t*34)+400),t=>Math.exp(-t*34)),0,2);mix(o,thump(rr(84,98),.06),0,1.6);
  for(let k=0;k<10;k++)mix(o,env(lp(white(.2),rr(900,2600),2),(t,u)=>Math.sin(Math.PI*u)**.6),rr(.12,1.5),.3*Math.exp(-k*.24));mix(o,env(lp(brown(2),800),t=>Math.exp(-t*2.6)*Math.min(1,t*40)),.03,1.5);return norm(sat(fade(o,.0002,.3),1.9),.98)},
 dry(){return norm(fade(mix(modal(.08,[[rr(1900,2300),.012,.8],[rr(3600,4100),.008,.5],[rr(700,800),.02,.4]]),env(hp(white(.006),3000),t=>Math.exp(-t*800)),0,.5)),.5)},
 // magazine out, magazine in, slide forward
 reload(){const o=buf(1.25),clk=(at,f,g)=>{mix(o,modal(.1,[[f,.016,.8],[f*1.9,.01,.5],[f*.42,.03,.5]]),at,g);mix(o,env(hp(white(.008),2500),t=>Math.exp(-t*600)),at,g*.5)};clk(.05,1500,.6);mix(o,env(bp(white(.12),2400,1.2),(t,u)=>Math.sin(Math.PI*u)),.08,.15);clk(.62,1150,.8);clk(.66,1700,.5);mix(o,env(bp(white(.05),3000,1),(t,u)=>1-u),.98,.3);clk(1.03,2100,1);return norm(fade(o),.7)},
 pump(){const o=buf(.6),sl=(at,up)=>{mix(o,env(bp(white(.11),t=>up?1500+9000*t:2600-9000*t,1.4),(t,u)=>Math.sin(Math.PI*u)**.7),at,.55);mix(o,modal(.1,[[rr(900,1100),.022,.9],[rr(1900,2300),.014,.6],[rr(420,480),.03,.5]]),at+.1,1)};sl(.02,0);sl(.26,1);return norm(fade(o),.8)},
 shell(){const o=buf(.7);let t=0,g=1;for(let k=0;k<5;k++){mix(o,modal(.14,[[rr(4200,4900),.03,.8],[rr(6800,7600),.02,.5],[rr(9500,11000),.012,.3]]),t,g);t+=rr(.05,.13)*(1-k*.12);g*=.6}return norm(fade(o),.35)},
 // a bullet going into a body; into metal; into a road
 flesh(){const o=buf(.3);mix(o,env(lp(white(.08),rr(500,900),2),t=>Math.exp(-t*60)),0,1.4);mix(o,env(bp(white(.12),rr(1400,2400),1.4),(t,u)=>Math.exp(-t*30)*(.5+.5*Math.sin(t*260))),.01,.6);mix(o,thump(rr(70,90),.04),0,.8);return norm(fade(o),.85)},
 skull(){const o=buf(.4);mix(o,modal(.2,[[rr(310,380),.03,1],[rr(700,860),.02,.7],[rr(1500,1900),.012,.4]]),0,1);mix(o,env(lp(white(.1),1200,2),t=>Math.exp(-t*50)),0,1.2);mix(o,env(bp(white(.2),rr(1800,2600),1.5),(t,u)=>Math.exp(-t*22)*(.4+.6*Math.sin(t*310)**2)),.015,.7);return norm(sat(fade(o),1.4),.95)},
 clank(){const b=rr(700,1300),o=modal(.5,[1,1.48,2.31,3.17,4.4,5.9].map((r,i)=>[b*r,rr(.05,.16)/(1+i*.3),1/(1+i*.4)]));mix(o,env(hp(white(.01),3000),t=>Math.exp(-t*600)),0,.6);return norm(fade(o),.7)},
 dust(){const o=buf(.25);mix(o,env(bp(white(.2),rr(2500,4500),.9),t=>Math.exp(-t*40)),0,1);mix(o,env(lp(white(.05),700),t=>Math.exp(-t*90)),0,.9);return norm(fade(o),.55)},
 // a body hitting the ground
 body(){const o=buf(.7);mix(o,thump(rr(48,58),.11),0,1.4);mix(o,env(lp(white(.16),rr(380,560),2),t=>Math.exp(-t*30)),0,1.5);mix(o,env(bp(white(.3),rr(1200,2000),.8),t=>Math.exp(-t*16)*Math.min(1,t*60)),.03,.25);mix(o,thump(rr(60,72),.07),rr(.12,.2),.6);return norm(sat(fade(o),1.3),.9)},
 // walkers: a long low moan with fry in it, and the rattle of air through a ruined throat
 moan(){const d=rr(1.5,2.9),f=rr(72,118),a=rr(.6,1.5),o=voice(d,(t,u)=>f*(1+.16*Math.sin(Math.PI*u*a)-.14*u)*(1+.03*Math.sin(t*rr(17,31))),[[t=>rr(480,520)+160*Math.sin(t*1.9),3,1],[t=>1050+180*Math.sin(t*1.3+1),4,.7],[2500,6,.3],[3400,7,.15]],{breath:.16,fry:.5,jit:.045,sub:.5,tilt:2300});
  mix(o,rattle(d,(t,u)=>24+18*Math.sin(Math.PI*u),[[420,3,1],[1300,4,.5],[2700,5,.25]],.45),0,.3);return norm(fade(env(o,(t,u)=>Math.sin(Math.PI*u)**.8*(.75+.25*Math.sin(t*rr(5,9)))),.08,.3),.8)},
 hiss(){const d=rr(.7,1.2),x=white(d),o=bp(x,t=>1700+900*Math.sin(t*7),1.6);mix(o,bp(x,3300,3),0,.5);mix(o,rattle(d,(t,u)=>30+30*u,[[600,3,1],[1700,4,.6]],.4),0,.5);mix(o,voice(d,(t,u)=>130+40*u,[[700,3,1],[1800,4,.5]],{breath:.3,fry:.6,jit:.05}),0,.3);return norm(fade(env(lp(o,4800,2),(t,u)=>Math.min(1,u*9)*(1-u)**.5),.01,.1),.75)},
 // the snarl when one lunges, and the shriek of the fast ones
 snarl(){const d=rr(.5,.8),f=rr(95,140),o=voice(d,(t,u)=>f+90*Math.sin(Math.PI*u)**.6,[[t=>560+300*Math.sin(Math.PI*t/d),3,1],[t=>1250+300*Math.sin(Math.PI*t/d),4,.9],[2600,5,.5],[3500,6,.25]],{breath:.2,fry:.5,jit:.05,sub:.55,tilt:3400});mix(o,env(bp(white(d),2400,2),(t,u)=>Math.sin(Math.PI*u)),0,.2);return norm(sat(fade(env(o,(t,u)=>Math.min(1,u*10)*(1-u)**.5),.004,.08),1.8),.9)},
 shriek(){const d=rr(.9,1.3),k=rr(.85,1.15),o=voice(d,(t,u)=>k*(420+380*Math.sin(Math.PI*Math.min(1,u*1.5))**.7-160*u)*(1+.07*Math.sin(t*57)),[[t=>900+200*Math.sin(t*8),4,1],[1700,5,.9],[2800,6,.6],[3900,6,.3]],{breath:.12,fry:.3,jit:.03,sub:.5,tilt:5000});mix(o,rattle(d,(t,u)=>40+50*u,[[1100,4,1],[2300,5,.5]],.4),0,.25);return norm(sat(fade(env(o,(t,u)=>Math.min(1,u*14)*(1-u)**.4),.004,.12),1.7),.92)},
 // the very big one
 bellow(){const d=rr(1.7,2.2),k=rr(.9,1.1),o=voice(d,(t,u)=>k*(54+40*Math.sin(Math.PI*u)**1.4)*(1+.05*Math.sin(t*21)),[[t=>330+220*Math.sin(Math.PI*Math.min(1,t/d*1.3)),3,1],[t=>780+250*Math.sin(Math.PI*Math.min(1,t/d*1.3)),4,.8],[2000,5,.4]],{breath:.1,fry:.45,jit:.04,sub:.6,tilt:2200});mix(o,lp(brown(d),90),0,.5);return norm(sat(fade(env(o,(t,u)=>Math.min(1,u*6)*(1-u)**.5),.02,.2),1.9),.95)},
 gurgle(){const d=rr(.8,1.2),o=rattle(d,(t,u)=>46-30*u,[[380,3,1],[900,4,.7],[2100,5,.3]],.5);mix(o,voice(d,(t,u)=>100-50*u,[[450,3,1],[1100,4,.5]],{breath:.3,fry:.7,jit:.06,tilt:1800}),0,.6);return norm(fade(env(o,(t,u)=>(1-u)**1.2*Math.min(1,u*12)),.01,.2),.7)},
 bite(){const o=buf(.35);mix(o,modal(.06,[[rr(1900,2500),.008,1],[rr(3200,3900),.006,.6]]),.0,.8);mix(o,env(lp(white(.1),900,2),t=>Math.exp(-t*50)),.01,1.2);mix(o,env(bp(white(.25),rr(1500,2300),1.5),(t,u)=>Math.exp(-t*14)*(.3+.7*Math.sin(t*240)**2)),.03,.7);return norm(sat(fade(o),1.4),.9)},
 // the hero: hurt, and out of breath
 hurt(){const d=rr(.3,.45),f=rr(150,185),o=voice(d,(t,u)=>f*(1.25-.5*u),[[720,3,1],[1250,4,.7],[2600,5,.3]],{breath:.15,fry:.1,jit:.03,tilt:3000});return norm(fade(env(o,(t,u)=>Math.min(1,u*14)*(1-u)**.6),.004,.06),.75)},
 inh(){const d=rr(.36,.5),x=white(d),o=bp(x,t=>1500+900*t/d,1.4);mix(o,bp(x,t=>2900+500*t/d,2),0,.5);return norm(fade(env(lp(o,4200,2),(t,u)=>Math.sin(Math.PI*u)**1.3),.02,.05),.6)},
 exh(){const d=rr(.4,.6),x=white(d),o=bp(x,t=>1100-400*t/d,1.2);mix(o,bp(x,480,1.5),0,.5);return norm(fade(env(lp(o,3400,2),(t,u)=>Math.min(1,u*7)*(1-u)**1.2),.01,.05),.6)},
 lub(){return thump(47,.075)},dub(){return thump(63,.05)},
 whoosh(){const d=.32,o=bp(white(d),t=>500+2600*Math.sin(Math.PI*t/d),1.1);return norm(fade(env(o,(t,u)=>Math.sin(Math.PI*u)**1.5),.01,.05),.6)},
 pick(){const o=buf(.3);mix(o,modal(.2,[[rr(1250,1400),.04,.8],[rr(2500,2700),.03,.4]]),0,.7);mix(o,env(bp(white(.1),3000,1),(t,u)=>Math.sin(Math.PI*u)),0,.25);mix(o,modal(.2,[[rr(1650,1800),.05,.8]]),.08,.7);return norm(fade(o),.5)},
 // the radio: a squelch of static, then garbled speech
 radio(){const d=rr(.5,.8),o=buf(d+.3);mix(o,env(bp(white(.12),2400,.8),(t,u)=>1-u),0,.7);const v=voice(d,(t,u)=>rr(150,210)*(1+.25*Math.sin(t*rr(9,16))+.12*Math.sin(t*31)),[[t=>600+450*Math.sin(t*rr(11,17)),4,1],[t=>1500+600*Math.sin(t*rr(7,13)+1),5,.8],[2500,6,.4]],{breath:.2,jit:.03,tilt:2600});
  mix(o,env(hp(lp(v,2800,2),420,2),(t,u)=>(.35+.65*Math.max(0,Math.sin(t*rr(18,26)))**.5)*Math.sin(Math.PI*u)**.4),.1,1);mix(o,env(hp(white(d+.3),1500),t=>.05+.05*Math.sin(t*40)**2),0,1);return norm(sat(fade(o),2.2),.6)},
 thunder(){const d=rr(5,6.4),b=bumps(6,d*.6,.15,.5),o=lp(brown(d),t=>60+520*Math.exp(-t*1.2),2);env(o,(t,u)=>(b(t)+.25)*Math.min(1,t*30)*(1-u)**1.3);mix(o,env(lp(white(.6),t=>3000*Math.exp(-t*8)+200),t=>Math.exp(-t*6)),.03,.25);return norm(fade(o,.01,.3),.95)},
 stinger(){const o=buf(2.6);let ph=0;for(let i=0;i<o.length;i++){const t=i/SR;ph+=TAU*(62*Math.exp(-t*1.2)+24)/SR;o[i]=Math.sin(ph)*Math.exp(-t*1.6)}mix(o,env(bp(white(1.5),t=>2600-1400*t,6),t=>Math.exp(-t*3)),0,.25);mix(o,modal(2.2,[[233,.7,.3],[247,.7,.3],[466,.5,.15],[494,.5,.15]]),0,.6);return norm(sat(fade(o,.002,.3),1.4),.9)},
 chime(){const o=buf(2.4);[[392,0],[494,.16],[587,.32],[784,.5]].forEach(([f,at])=>mix(o,modal(1.8,[[f,.6,.6],[f*2,.4,.2],[f*3.01,.25,.08]]),at,.6));return norm(fade(o,.002,.3),.5)},
 // loops
 wind(){const d=8.5,p=R()*9,q=R()*9,f=t=>390+150*Math.sin(t*.74+p)+80*Math.sin(t*2.2+q),x=white(d),o=bp(x,f,5);mix(o,bp(x,t=>f(t)*2.07,7),0,.3);mix(o,lp(x,200),0,.25);env(o,t=>.55+.45*Math.sin(t*.74+p+1)**2);return norm(loopify(o,.5),.6)},
 night(){const d=6,o=buf(d);for(let k=0;k<3;k++){const f=rr(3900,4700),rate=rr(26,34),ph=R()*9,g=rr(.3,1);for(let i=0;i<o.length;i++){const t=i/SR,chirp=Math.max(0,Math.sin(TAU*rate*t+ph))**3*(Math.sin(TAU*rr(.9,1.1)*.8*t+ph)>-.2?1:0);o[i]+=g*Math.sin(TAU*f*t)*chirp}}mix(o,lp(brown(d),120),0,.6);return norm(loopify(o,.4),.35)},
 rain(){const d=4.4,g=bumps(9,d,.3,.9),o=env(lp(hp(white(d),900),5200,2),t=>.75+.12*g(t));for(let k=0;k<520;k++)mix(o,env(bp(white(.008),rr(1800,5000),2),t=>Math.exp(-t*520)),rr(0,d-.02),rr(.5,2));return norm(loopify(o,.35),.6)},
 fire(){const d=4,o=lp(brown(d),t=>500+200*Math.sin(t*3),1);for(let k=0;k<70;k++)mix(o,env(hp(white(.01),rr(1500,4000)),t=>Math.exp(-t*rr(200,600))),rr(0,d-.05),rr(.2,1));mix(o,env(lp(white(d),1800),t=>.12+.08*Math.sin(t*9)*Math.sin(t*2.3)),0,1);return norm(loopify(o,.4),.6)},
 gen(){const n=2*SR,src=new Float32Array(n);for(let p=0;p<56;p++){const i=Math.round(p*SR/28),a=[1,.7,.9,.6][p%4];for(let k=0;k<220&&i+k<n;k++)src[i+k]+=a*Math.exp(-k/42)*(R()*.5+.5)}const o=new Float32Array(n);for(const[f,q,g]of[[92,4,1],[230,5,.6],[610,4,.3],[1400,3,.12]])mix(o,bp(src,f,q),0,g);mix(o,lp(src,160),0,1.2);return norm(loopify(o,.2),.7)},
 alarm(){const d=1.2,o=buf(d);for(let i=0;i<o.length;i++){const t=i/SR,f=(t%.6)<.3?880:1175;o[i]=(((t*f)%1)<.5?1:-1)*.5+Math.sin(TAU*f*2*t)*.3}return norm(lp(o,3600),.5)},
 siren(){const d=4,o=buf(d);let ph=0;for(let i=0;i<o.length;i++){const t=i/SR,f=420+330*(.5-.5*Math.cos(TAU*t/d));ph+=f/SR;o[i]=((ph%1)*2-1)*.6+Math.sin(TAU*ph*2)*.3}return norm(lp(o,2600,2),.5)},
 drone(){const d=9,o=buf(d),p=[R()*9,R()*9,R()*9,R()*9];for(let i=0;i<o.length;i++){const t=i/SR;o[i]=Math.sin(TAU*41*t)*(.6+.4*Math.sin(t*.35+p[0]))+.5*Math.sin(TAU*61.7*t+p[1])*(.5+.5*Math.sin(t*.52+p[2]))+.3*Math.sin(TAU*87.1*t)*(.5+.5*Math.sin(t*.27+p[3]))}return norm(loopify(o,.6),.6)},
 // the music when they are on you: low strings sawing, a slow drum under it
 pad(){const d=4.8,o=buf(d),fs=[55,58.27,82.4,87.3,110.3,116.5];for(let i=0;i<o.length;i++){let s=0;const t=i/SR;for(const f of fs)s+=((t*f)%1)*2-1;o[i]=s*(.7+.3*Math.sin(TAU*5*t)**2)}const x=lp(o,560,2);for(let k=0;k<8;k++)mix(x,thump(52,.14),k*.6,.9*(k%2?.55:1));return norm(loopify(x,.01),.7)},
 // the quiet theme: a slow, bare guitar-like line for the title and the ending
 theme(){const d=12,o=buf(d+2),pl=(n,at,g=1)=>{const f=110*2**(n/12);mix(o,modal(3.2,[[f,1.1,.7],[f*2.003,.7,.3],[f*3.01,.45,.14],[f*4.02,.3,.06]]),at,g*.5)};[[0,0],[7,.75],[12,1.5],[15,2.25],[14,3],[7,3.75],[-4,4.5,1.2],[3,5.25],[8,6],[12,6.75],[10,7.5],[3,8.25],[-2,9,1.2],[5,9.75],[10,10.5],[14,11.25]].forEach(([n,at,g])=>pl(n,at,g));const x=o.slice(0,d*SR|0);mix(x,o.slice(d*SR|0),0,1);return norm(x,.55)}};

const TAKES={step:5,stepDirt:5,zstep:4,pistol:3,shotgun:2,rifle:2,flesh:4,skull:3,clank:4,dust:3,body:3,moan:9,hiss:4,snarl:5,shriek:3,bellow:2,gurgle:4,bite:3,hurt:3,inh:2,exh:2,radio:5,shell:3};
export async function makeSfx(tick){const out={},names=Object.keys(G);let i=0;for(const n of names){const k=TAKES[n]||1;out[n]=[];for(let j=0;j<k;j++)out[n].push(G[n]());if(tick)await tick(++i/names.length)}return out}
