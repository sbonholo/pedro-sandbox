export class Sound{
  constructor(){this.on=true}
  start(){if(this.a){this.a.resume?.();return}try{const A=window.AudioContext||window.webkitAudioContext,a=this.a=new A();this.m=a.createGain();this.m.gain.value=this.on?.55:0;const cp=a.createDynamicsCompressor();this.m.connect(cp).connect(a.destination);
    const b=this.nb=a.createBuffer(1,a.sampleRate*2,a.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.6+(Math.random()*2-1)*.4;d[i]=l}
    const loop=(type,f,g)=>{const s=a.createBufferSource();s.buffer=b;s.loop=true;const q=a.createBiquadFilter();q.type=type;q.frequency.value=f;const v=a.createGain();v.gain.value=g;s.connect(q).connect(v).connect(this.m);s.start();return{q,v}};
    this.wind=loop('bandpass',700,0);this.sea=loop('lowpass',260,0);this.roar=loop('lowpass',90,0);
    this.en=a.createOscillator();this.en.type='sawtooth';this.ef=a.createBiquadFilter();this.ef.type='lowpass';this.ef.frequency.value=320;this.eg=a.createGain();this.eg.gain.value=0;this.en.connect(this.ef).connect(this.eg).connect(this.m);this.en.start();this.beat=0;this.nt=a.currentTime+.1;this.sp=0}catch(e){this.a=null}}
  set(on){this.on=on;if(this.a)this.m.gain.setTargetAtTime(on?.55:0,this.a.currentTime,.05)}
  sleep(s){if(this.a)s?this.a.suspend():this.a.resume()}
  tone(f,t,d,g,ty='triangle',f2){const a=this.a,o=a.createOscillator(),v=a.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.008);v.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(v).connect(this.m);o.start(t);o.stop(t+d+.02)}
  hiss(t,d,g,f,f2){const a=this.a,s=a.createBufferSource();s.buffer=this.nb;const q=a.createBiquadFilter();q.type='bandpass';q.Q.value=.7;q.frequency.setValueAtTime(f,t);q.frequency.exponentialRampToValueAtTime(f2,t+d);const v=a.createGain();v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(q).connect(v).connect(this.m);s.start(t,Math.random());s.stop(t+d)}
  play(k){if(!this.a)return;const t=this.a.currentTime;
    if(k==='spark'){if(t-(this.ls||0)>.9)this.sp=0;this.ls=t;const s=[0,2,4,7,9,12,14,16,19,21,24];this.tone(523*Math.pow(2,s[Math.min(10,this.sp++)]/12),t,.18,.13)}
    else if(k==='boost'){this.hiss(t,1.4,.9,300,3800);this.tone(90,t,.9,.35,'sawtooth',340)}
    else if(k==='hit'){this.hiss(t,.6,1.4,900,120);this.tone(130,t,.4,.6,'square',38)}
    else if(k==='smash'){this.hiss(t,.45,1.1,1800,200);this.tone(200,t,.25,.35,'square',60)}
    else if(k==='near'){this.hiss(t,.28,.55,2400,900);this.tone(880,t,.12,.09,'sine',1320)}
    else if(k==='vent')this.hiss(t,.9,.8,1200,4200);
    else if(k==='zone')[0,4,7,11].forEach((s,i)=>this.tone(330*Math.pow(2,s/12),t+i*.09,.7,.12));
    else if(k==='over'){this.hiss(t,2.6,1.8,1200,90);this.tone(110,t,1.8,.5,'sawtooth',30)}
    else if(k==='ui')this.tone(660,t,.08,.1)}
  run(G,active){if(!this.a)return;const t=this.a.currentTime,s=(v,x)=>v.setTargetAtTime(x,t,.12),al=G.y-G.wh;
    s(this.eg.gain,active?.045:0);s(this.en.frequency,58+G.speed*.55+(G.boost>0?40:0));s(this.wind.v.gain,active?.10+G.speed*.0016:.02);s(this.wind.q.frequency,500+G.speed*9);s(this.sea.v.gain,active?.12+Math.max(0,1-al/7)*.55:.25);s(this.roar.v.gain,active?Math.max(0,1-G.gap/60)*2.2:0);
    if(!active){this.nt=t+.15;return}
    const st=60/(118+Math.min(30,G.level*4))/2,z=G.zone&3,root=[110,98,87.3,82.4][z],ch=[[0,7,12,16],[0,7,10,15],[0,5,12,14],[0,3,10,15]][z];
    while(this.nt<t+.2){const b=this.beat++,bar=(b>>4)&3,rt=root*[1,1.335,.891,1.122][bar];if(b%4===0)this.tone(rt/2,this.nt,.3,.24,'sine',rt/2.2);if(b%8===4)this.hiss(this.nt,.12,.25,2600,1500);if(b%2===0)this.tone(rt*Math.pow(2,ch[(b>>1)%4]/12)*2,this.nt,.22,.045+Math.min(.04,(G.mult-1)*.008),'triangle');if(G.mult>3&&b%2)this.hiss(this.nt,.04,.12,7000,6000);this.nt+=st}}
}
