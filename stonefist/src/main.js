import * as THREE from 'three';
import {Ape} from './ape.js';
import {World,ground,R,MOODS} from './world.js';
const V3=THREE.Vector3,T=THREE.MathUtils,$=s=>document.querySelector(s),KEY='pedro-stonefist-v1';
const G0={},coarse=matchMedia('(pointer:coarse)').matches,Q=coarse||Math.min(innerWidth,innerHeight)<520?1:2;
let save={phase:0,won:0,mute:0};try{Object.assign(save,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
// ---------- sound ----------
const A={ctx:null,on:!save.mute,init(){if(this.ctx)return;try{const C=window.AudioContext||window.webkitAudioContext;this.ctx=new C;this.out=this.ctx.createGain();this.out.gain.value=this.on?.9:0;const cp=this.ctx.createDynamicsCompressor();this.out.connect(cp).connect(this.ctx.destination);
   const n=this.ctx.sampleRate*2,b=this.ctx.createBuffer(1,n,this.ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;this.nb=b;
   this.amb=this.loopN(260,'lowpass',.05);this.rainG=this.loopN(3200,'highpass',0)}catch(e){this.ctx=null}},
 loopN(f,type,g){const s=this.ctx.createBufferSource();s.buffer=this.nb;s.loop=true;const fl=this.ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;const gn=this.ctx.createGain();gn.gain.value=g;s.connect(fl).connect(gn).connect(this.out);s.start();return gn},
 noise(dur,f,type,vol,f2,q=1){if(!this.ctx)return;const c=this.ctx,t=c.currentTime,s=c.createBufferSource();s.buffer=this.nb;s.loopStart=Math.random();const fl=c.createBiquadFilter();fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(fl).connect(g).connect(this.out);s.start(t,Math.random());s.stop(t+dur+.05)},
 tone(f,f2,dur,vol,type='sine'){if(!this.ctx)return;const c=this.ctx,t=c.currentTime,o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(this.out);o.start(t);o.stop(t+dur+.05)},
 thud(v=1){this.tone(85,32,.32,.7*v);this.noise(.18,420,'lowpass',.35*v)},hit(v=1){this.noise(.12,900,'bandpass',.7*v,300,.8);this.tone(120,40,.2,.7*v)},whoosh(v=1){this.noise(.26,300,'bandpass',.22*v,1400,1.2)},
 crack(){this.noise(.3,2600,'highpass',.3);this.tone(300,80,.15,.2,'square')},splash(){this.noise(.35,1800,'bandpass',.18,700)},quake(v=1){this.tone(60,22,.9,.9*v);this.noise(.7,200,'lowpass',.7*v)},
 thunder(){this.noise(2.8,160,'lowpass',1.1,50);this.noise(.25,2500,'highpass',.25)},
 roar(p=1,v=1,dur=1.5){if(!this.ctx)return;const c=this.ctx,t=c.currentTime,g=c.createGain(),ws=c.createWaveShaper(),cv=new Float32Array(256);for(let i=0;i<256;i++){const x=i/128-1;cv[i]=Math.tanh(x*4)}ws.curve=cv;
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.55*v,t+.12);g.gain.setValueAtTime(.55*v,t+dur*.6);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  const tr=c.createOscillator(),tg=c.createGain();tr.frequency.value=27;tg.gain.value=.22*v;tr.connect(tg).connect(g.gain);tr.start(t);tr.stop(t+dur);
  for(const[f,ty]of[[62*p,'sawtooth'],[93*p,'sawtooth'],[47*p,'square']]){const o=c.createOscillator();o.type=ty;o.frequency.setValueAtTime(f*.8,t);o.frequency.linearRampToValueAtTime(f*1.35,t+dur*.3);o.frequency.linearRampToValueAtTime(f*.6,t+dur);o.connect(ws);o.start(t);o.stop(t+dur)}
  const s=c.createBufferSource();s.buffer=this.nb;s.loop=true;const sg=c.createGain();sg.gain.value=.5;s.connect(sg).connect(ws);s.start(t);s.stop(t+dur);
  const m=c.createGain();for(const f of[380*p,820*p,1900]){const b=c.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=2.2;ws.connect(b).connect(m)}m.connect(g).connect(this.out)},
 grunt(p=1){this.roar(p*1.5,.35,.3)},bird(){const f=1800+Math.random()*2200;for(let i=0;i<3;i++)setTimeout(()=>this.tone(f,f*(1.1+Math.random()*.4),.09,.03),i*130)},
 set(on){this.on=on;save.mute=on?0:1;store();if(this.ctx)this.out.gain.value=on?.9:0}};
// ---------- scene ----------
{const k='tonemapping_pars_fragment',c=THREE.ShaderChunk[k],g='vec3 CustomToneMapping( vec3 color ) { vec3 c=ACESFilmicToneMapping(color);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.13);c=mix(c,c*c*(3.-2.*c),.28);c+=vec3(-.006,.0,.008)*(1.-l)*(1.-l);return clamp(c,0.,1.); }';
 THREE.ShaderChunk[k]=c.replace(/vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/,g);G0.grade=THREE.ShaderChunk[k]!==c}
const DPR=devicePixelRatio||1,PRmax=Q>1?Math.min(DPR,1.75):Math.min(DPR,2),PRmin=Math.min(PRmax,Q>1?1:1.25);
const canvas=$('#c'),rend=new THREE.WebGLRenderer({canvas,antialias:PRmax<1.9,powerPreference:'high-performance'});let PR=PRmax;rend.setPixelRatio(PR);
rend.toneMapping=G0.grade?THREE.CustomToneMapping:THREE.ACESFilmicToneMapping;rend.shadowMap.enabled=true;rend.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene,cam=new THREE.PerspectiveCamera(48,1,.5,1400);
World.build(scene,Q,rend);
const resize=()=>{const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;rend.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?57:48;cam.updateProjectionMatrix()};addEventListener('resize',resize);resize();
// ---------- fx ----------
const FX={dust:[],chips:[],rings:[],shake:0,freeze:0,slow:0,
 init(){for(let i=0;i<(Q>1?80:44);i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:World.soft,transparent:true,opacity:0,depthWrite:false}));s.visible=false;scene.add(s);this.dust.push({s,l:0,v:new V3})}
  this.chipM=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:0x5c5852,roughness:.9,flatShading:true}),90);this.chipM.castShadow=true;this.chipM.frustumCulled=false;scene.add(this.chipM);for(let i=0;i<90;i++)this.chips.push({p:new V3(0,-99,0),v:new V3,l:0,s:.2,r:new V3});
  for(let i=0;i<5;i++){const m=new THREE.Mesh(new THREE.RingGeometry(.82,1,48),new THREE.MeshBasicMaterial({color:0xd8d2c0,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);this.rings.push({m,l:0,r:1})}this.di=0;this.ci=0;this.ri=0;this.o=new THREE.Object3D},
 puff(p,n,size,spread,col,up=1.5,life=1.3){for(let i=0;i<n;i++){const d=this.dust[this.di=(this.di+1)%this.dust.length];d.s.position.set(p.x+(Math.random()-.5)*spread,p.y+Math.random()*.5,p.z+(Math.random()-.5)*spread);d.v.set((Math.random()-.5)*spread*1.6,up*(.4+Math.random()),(Math.random()-.5)*spread*1.6);d.l=d.L=life*(.7+Math.random()*.6);d.sz=size*(.6+Math.random()*.8);d.s.material.color.set(col||0x9a927f).lerp(scene.fog.color,.35);d.s.visible=true}},
 burst(p,n,pow,size=.3){for(let i=0;i<n;i++){const c=this.chips[this.ci=(this.ci+1)%this.chips.length];c.p.copy(p);const a=Math.random()*6.283,s=pow*(.3+Math.random()*.9);c.v.set(Math.cos(a)*s,pow*(.5+Math.random()*.9),Math.sin(a)*s);c.l=1.6+Math.random();c.s=size*(.3+Math.random()*.6);c.r.set(Math.random()*6,Math.random()*6,Math.random()*6)}},
 ring(p,r,col=0xd8d2c0){const g=this.rings[this.ri=(this.ri+1)%this.rings.length];g.m.position.set(p.x,ground(p.x,p.z)+.15,p.z);g.l=1;g.r=r;g.m.material.color.set(col);g.m.visible=true},
 update(dt){for(const d of this.dust)if(d.l>0){d.l-=dt;const k=1-d.l/d.L;d.s.position.addScaledVector(d.v,dt);d.v.multiplyScalar(1-dt*1.6);d.s.scale.setScalar(d.sz*(1+k*2.6));d.s.material.opacity=.42*Math.sin(Math.PI*Math.min(1,k*1.15+.12))*(1-k*.5);if(d.l<=0)d.s.visible=false}
  const o=this.o;this.chips.forEach((c,i)=>{if(c.l>0){c.l-=dt;c.v.y-=34*dt;c.p.addScaledVector(c.v,dt);const gy=ground(c.p.x,c.p.z)+c.s*.5;if(c.p.y<gy){c.p.y=gy;c.v.y*=-.3;c.v.x*=.5;c.v.z*=.5}o.position.copy(c.p);o.rotation.set(c.r.x+c.l*4,c.r.y+c.l*3,c.r.z);o.scale.setScalar(c.s*Math.min(1,c.l*2))}else{o.position.set(0,-99,0);o.scale.setScalar(.001)}o.updateMatrix();this.chipM.setMatrixAt(i,o.matrix)});this.chipM.instanceMatrix.needsUpdate=true;
  for(const g of this.rings)if(g.l>0){g.l-=dt*1.5;const k=1-g.l;g.m.scale.setScalar(g.r*(.15+k*.95));g.m.material.opacity=.5*g.l*g.l;if(g.l<=0)g.m.visible=false}
  this.shake=Math.max(0,this.shake-dt*1.7)}};
FX.init();
// ---------- fighters ----------
const ACT={
 p1:{move:'punchL',dur:.5,hits:[{a:.3,b:.5,reach:1.5,arc:2.3,dmg:10,kb:5}],lunge:[.12,.42,7],sw:.26},
 p2:{move:'punchR',dur:.5,hits:[{a:.3,b:.5,reach:1.5,arc:2.3,dmg:12,kb:6}],lunge:[.12,.42,7],sw:.26},
 p3:{move:'smash',dur:.8,hits:[{a:.45,b:.56,off:1.15,aoe:1.3,dmg:22,kb:12,down:1,quake:1}],lunge:[.2,.46,6],sw:.36},
 heavy:{move:'upper',dur:.78,hits:[{a:.42,b:.58,reach:1.6,arc:2.0,dmg:28,kb:17,down:1}],lunge:[.3,.5,9],sw:.38},
 leap:{move:'leap',dur:1.15,jump:[.16,.74,5.5],hits:[{a:.74,b:.8,off:.5,aoe:2.4,dmg:26,kb:15,down:1,quake:2}],inv:[.1,.8],sw:.2},
 dash:{move:'dash',dur:.62,lunge:[.12,.8,31],hits:[{a:.15,b:.8,reach:1.15,arc:2.6,dmg:14,kb:16,down:1}],inv:[0,.5],sw:.1},
 roar:{move:'roar',dur:2.1,ev:[[.03,'beat'],[.5,'roar']],armor:1},
 rock:{move:'rip',dur:1.15,ev:[[.27,'grab'],[.64,'throw']]},
 block:{move:'block',dur:.16,hold:1},flinch:{move:'flinch',dur:.36},down:{move:'down',dur:.85,hold:1},rise:{move:'rise',dur:.8,inv:[0,1]},stun:{move:'stun',dur:1.3,loop:1}};
const KIND={
 scout:{n:'Scout',scale:2.0,hp:55,spd:9.5,dmg:7,atk:['p1','p2'],cd:[1.3,2.4],furA:0x0c0a08,furB:0x3d3229,mane:0x5a5148},
 brute:{n:'Brute',scale:2.75,hp:135,spd:6.2,dmg:13,atk:['p3','p1'],cd:[1.6,2.8],poise:1,furA:0x070707,furB:0x2c2a28,mane:0xa3a199},
 thrower:{n:'Thrower',scale:2.1,hp:60,spd:8.5,dmg:9,atk:['p1'],cd:[1.5,2.5],ranged:1,furA:0x140d08,furB:0x54402c,mane:0x6b5a44},
 charger:{n:'Charger',scale:2.4,hp:95,spd:8.5,dmg:12,atk:['dash','p2'],cd:[1.8,3],furA:0x0b0806,furB:0x3a2a20,mane:0x7c6a58},
 twinscar:{n:'Twinscar',boss:1,scale:2.95,hp:290,spd:8.5,dmg:14,atk:['dash','p1','p2','p3'],cd:[1.0,1.9],poise:1,furA:0x120705,furB:0x55281a,mane:0x8a4a2c,eye:0xd0a020,sh:9},
 ironback:{n:'Old Ironback',boss:1,scale:3.2,hp:380,spd:6.6,dmg:16,atk:['p3','p3','p1','heavy'],cd:[1.0,1.8],poise:1,ranged:2,furA:0x101214,furB:0x4a4e52,mane:0xc8ccd0,eye:0x8fb0c0,sh:9},
 gravemaw:{n:'Gravemaw',boss:1,scale:3.9,hp:560,spd:7.4,dmg:17,atk:['p1','p2','p3','leap','dash','heavy'],cd:[.8,1.6],poise:1,ranged:2,furA:0x6f6a60,furB:0xd9d3c4,mane:0xf2eee2,skin:0x3a2c2a,eye:0xd02a1a,sh:10}};
const PHASES=[
 {t:'The scouts',w:[['scout','scout'],['scout','scout','scout']]},
 {t:'The rock throwers',w:[['thrower','scout','scout'],['thrower','thrower','brute']]},
 {t:"Twinscar's charge",w:[['charger','scout','scout'],['twinscar','charger']]},
 {t:'The blood-light pack',w:[['brute','charger','thrower'],['brute','brute','scout','thrower']]},
 {t:'Old Ironback',w:[['brute','thrower','scout'],['ironback','scout','scout']]},
 {t:'Gravemaw, the pale giant',w:[['charger','brute','scout'],['gravemaw']]}];
const G={state:'title',t:0,phase:0,wave:0,foes:[],rocks:[],hero:null,camYaw:0,camPit:.3,camD:17,manual:0,paused:false,waveT:0,stats:{t:0,hits:0}};
const tmp=new V3,tmp2=new V3;
class Fighter{
 constructor(k,hero){const d=hero?{n:'Stonefist',scale:3.2,hp:200,spd:9.5,dmg:1}:KIND[k];this.d=d;this.hero=hero;this.k=k;const sh=hero?(Q>1?11:8):Math.round((d.sh||7)*(Q>1?1:.72));
  this.ape=new Ape(hero?'hero':'rival',{scale:d.scale,shells:sh,furA:d.furA,furB:d.furB,mane:d.mane,skin:d.skin,eye:d.eye,len:hero?.11:.1,dens:hero?2.6:2.2});this.s=d.scale;this.rad=.62*d.scale;
  this.pos=new V3;this.vel=new V3;this.kv=new V3;this.yaw=0;this.hp=this.max=d.hp;this.pow=1;this.act=null;this.at=0;this.inv=0;this.air=0;this.cd=1+Math.random()*2;this.state='in';this.stun=0;this.hitBy=new Set;this.bar=null;this.rage=0;this.fury=0;this.blocking=false;this.strafe=Math.random()<.5?1:-1;this.orb=7+Math.random()*3;
  scene.add(this.ape.root);this.ape.gy=p=>{const c=Math.cos(this.yaw),s=Math.sin(this.yaw),wx=this.pos.x+(p.x*c+p.z*s)*this.s,wz=this.pos.z+(-p.x*s+p.z*c)*this.s;return T.clamp((Math.max(ground(wx,wz),World.waterY-.6)-this.gy0)/this.s,-.3,.4)};
  this.ape.onStep=(i,p)=>{const c=Math.cos(this.yaw),s=Math.sin(this.yaw);tmp.set(this.pos.x+(p.x*c+p.z*s)*this.s,0,this.pos.z+(-p.x*s+p.z*c)*this.s);tmp.y=ground(tmp.x,tmp.z);const run=this.ape.speed>3.5,wet=tmp.y<World.waterY;if(tmp.y<World.waterY){tmp.y=World.waterY;FX.puff(tmp,1,this.s*.22,.5,0xdfe8e8,2.2,.45)}else FX.puff(tmp,run?2:1,this.s*(run?.55:.3),.5,0,1,1);
   const dd=this.pos.distanceTo(G.hero?G.hero.pos:this.pos),v=(this.hero?1:Math.max(0,1-dd/40))*(run?.5:.28)*(this.s/3.2);if(v>.03){wet?A.splash():A.thud(v)}if(this.hero&&run)FX.shake=Math.max(FX.shake,.12)}}
 get fx(){return Math.sin(this.yaw)}get fz(){return Math.cos(this.yaw)}
 face(x,z,rate,dt){const ty=Math.atan2(x-this.pos.x,z-this.pos.z);let d=ty-this.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));this.yaw+=T.clamp(d,-rate*dt,rate*dt);return Math.abs(d)}
 start(name,o={}){if(this.rock&&name!=='rock'){G.rocks.push({m:this.rock,v:new V3(this.kv.x*.3,2,this.kv.z*.3),own:this,sp:new V3(2,1,0),dud:1});this.rock=null}const a=ACT[name];this.act={...a,name,...o};this.at=0;this.hitBy.clear();this.evi=0;this.qk=0;const sl=o.slow||1;this.act.dur=a.dur*sl;this.ape.play(a.move,this.act.dur,a.loop);this.ape.ext=true;this.ape.moveT=0;this.ape.blendIn=name==='flinch'||name==='down'?30:14;if(a.sw&&this.hero)setTimeout(()=>A.whoosh(),a.sw*1000*sl*.5);
  if(a.jump){const tg=o.tx!==undefined?tmp.set(o.tx,0,o.tz):tmp.set(this.pos.x+this.fx*9,0,this.pos.z+this.fz*9);this.j0=this.pos.clone();this.j1=tg.clone();const L=this.j1.clone().sub(this.j0);L.y=0;const m=Math.min(L.length(),o.range||17);L.setLength(Math.max(m-this.rad*.9,.01));this.j1.copy(this.j0).add(L)}}
 end(){this.act=null;this.ape.stop();this.ape.ext=false;this.air=0}
 mt(){const a=this.act;if(!a)return 0;const u=this.at/a.dur;if(a.w0){return u<a.w0?u/a.w0*a.k0:a.k0+(u-a.w0)/(1-a.w0)*(1-a.k0)}return u}
 hurt(att,dmg,h,dir){if(this.inv>0||this.state==='ko'||this.state==='flee'||this.state==='dead')return false;const a=this.act,m=this.mt();if(a&&a.inv&&m>=a.inv[0]&&m<=a.inv[1])return false;
  const front=dir.x*this.fx+dir.z*this.fz<-.2;let blocked=this.blocking&&front;if(blocked){dmg*=.18}
  if(this.hero&&this.fury>0)dmg*=.6;this.hp-=dmg;this.rage=Math.min(100,this.rage+dmg*.55);if(att&&att.hero)att.rage=Math.min(100,att.rage+dmg*.62*(att.fury>0?0:1));
  tmp.copy(this.pos).addScaledVector(dir,-this.rad*.6);tmp.y=this.pos.y+this.s*(h.low?.4:1.35);FX.burst(tmp,blocked?3:6+(h.down?6:0),6+h.kb*.4,.16*this.s/2.5);FX.puff(tmp,blocked?2:4,this.s*.6,1,0xb8ad98,1.2,.7);
  A.hit(blocked?.5:h.down?1.2:.9);FX.freeze=Math.max(FX.freeze,blocked?.04:h.down?.12:.07);FX.shake=Math.max(FX.shake,blocked?.15:h.down?.6:.3);
  if(this.hero){G.stats.hits++;hurtFlash(blocked?.25:.7)}else this.showBar=4;
  if(this.hp<=0){this.hp=0;this.ko(dir,h);return true}
  if(blocked){this.kv.addScaledVector(dir,h.kb*.3);return true}
  this.kv.addScaledVector(dir,h.kb*(this.d.poise?.45:1));
  const armor=a&&a.armor||this.noFl>0||(this.d.poise&&!h.down&&Math.random()<(this.d.boss?.85:.6))||(this.hero&&this.fury>0&&!h.down);
  if(h.down&&!(this.d.boss&&(this.noFl>0||Math.random()<.6))&&!(a&&a.armor)){this.noFl=this.hero?0:this.d.boss?4:2.4;this.start('down');this.state='down';this.dt2=this.hero?.55:1.0;this.blocking=false;if(!this.hero)A.grunt(3.2/this.s)}
  else if(!armor){this.noFl=this.hero?0:1.5;this.start('flinch');this.state='flinch';if(!this.hero&&Math.random()<.5)A.grunt(3.4/this.s)}
  return true}
 ko(dir,h){this.kv.addScaledVector(dir,h.kb*1.2+6);this.start('down');this.blocking=false;if(this.hero){this.state='dead';G.lose()}else{this.state='ko';this.dt2=1.5;A.roar(3.6/this.s,.5,.9);if(this.bar){this.bar.remove();this.bar=null}if(this.d.boss){FX.slow=1.6;FX.shake=1}G.foeDown(this)}}
 strike(h,opp){const sc=this.s;for(const o of opp){if(this.hitBy.has(o))continue;let hit=false;tmp2.subVectors(o.pos,this.pos);tmp2.y=0;const d=tmp2.length();
   if(h.aoe){const cx=this.pos.x+this.fx*h.off*sc,cz=this.pos.z+this.fz*h.off*sc;hit=Math.hypot(o.pos.x-cx,o.pos.z-cz)<h.aoe*sc+o.rad&&o.air<1}
   else{const ang=Math.abs(Math.atan2(Math.sin(Math.atan2(tmp2.x,tmp2.z)-this.yaw),Math.cos(Math.atan2(tmp2.x,tmp2.z)-this.yaw)));hit=d<h.reach*sc+o.rad&&(ang<h.arc/2||d<o.rad+this.rad*.6)}
   if(hit){this.hitBy.add(o);tmp2.normalize();if(d<.01)tmp2.set(this.fx,0,this.fz);const dm=this.hero?h.dmg*this.pow*(this.fury>0?1.35:1):this.d.dmg*1.2*(h.dmg/12);o.hurt(this,dm,h,tmp2.clone())}}}
 tick(dt,opp){const ape=this.ape,a=this.act;this.inv=Math.max(0,this.inv-dt);this.cd-=dt;this.noFl=Math.max(0,(this.noFl||0)-dt);if(this.fury>0)this.fury-=dt;
  if(a){this.at+=dt;const m0=this.mt();ape.moveT=m0;
   if(a.lunge&&m0>a.lunge[0]&&m0<a.lunge[1]){const k=Math.sin((m0-a.lunge[0])/(a.lunge[1]-a.lunge[0])*Math.PI);let sp=a.lunge[2]*(.4+.6*k)*(this.s/3.2);if(this.tgt&&a.name!=='dash'){const d=this.pos.distanceTo(this.tgt.pos)-this.tgt.rad-this.rad*1.25;if(d<.3)sp=0;else sp=Math.min(sp,d/dt)}this.vel.set(this.fx*sp,0,this.fz*sp);if(a.name==='dash'&&Math.random()<.5){tmp.copy(this.pos);FX.puff(tmp,1,this.s*.6,1.5,0,1.2,.8)}}else this.vel.multiplyScalar(Math.max(0,1-dt*12));
   if(a.jump){const[j0,j1,hh]=a.jump;if(m0>=j0&&m0<=j1){const k=(m0-j0)/(j1-j0);this.pos.lerpVectors(this.j0,this.j1,k);this.air=Math.sin(k*Math.PI)*hh*this.s/3.2;this.vel.set(0,0,0)}else this.air=0}
   if(a.hits)for(const h of a.hits)if(m0>=h.a&&m0<=h.b){this.strike(h,opp);if(h.quake&&!this.qk){this.qk=1;quake(this,h)}}
   if(a.ev)while(this.evi<a.ev.length&&m0>=a.ev[this.evi][0]){this.event(a.ev[this.evi][1]);this.evi++}
   if(this.at>=a.dur){if(a.loop){this.at=0}else if(a.hold){ape.moveT=1}else{this.end();if(this.state==='flinch'||this.state==='rise'||this.state==='act')this.state='idle';if(this.hero&&this.queued){const q=this.queued;this.queued=null;heroDo(q)}}}}
  if(this.state==='down'||this.state==='ko'){this.dt2-=dt;if(this.dt2<=0){this.start('rise');if(this.state==='ko'){this.state='flee'}else{this.state='rise';this.inv=this.hero?1.3:.4}}}
  // integrate
  this.pos.addScaledVector(this.vel,dt).addScaledVector(this.kv,dt);this.kv.multiplyScalar(Math.max(0,1-dt*5));
  if(this.state!=='flee'&&this.state!=='in'){const r=Math.hypot(this.pos.x,this.pos.z),mx=R-2.5-this.rad*.5;if(r>mx){this.pos.x*=mx/r;this.pos.z*=mx/r}}
  for(const s of World.solid){const dx=this.pos.x-s.x,dz=this.pos.z-s.z,d=Math.hypot(dx,dz),m=s.r+this.rad*.8;if(d<m&&d>0&&this.air<1){this.pos.x=s.x+dx/d*m;this.pos.z=s.z+dz/d*m}}
  for(const p of World.palms)if(p.fall===0&&Math.hypot(this.pos.x-p.x,this.pos.z-p.z)<this.rad*.9&&this.air<2){const sp=this.vel.length()+this.kv.length();if(sp>1.5){let dx=this.pos.x-p.x,dz=this.pos.z-p.z;World.knock(p,-(this.vel.x+this.kv.x)||-dx,-(this.vel.z+this.kv.z)||-dz);A.crack();tmp.set(p.x,ground(p.x,p.z)+1,p.z);FX.puff(tmp,3,2,1.5,0x8a9a6a,2)}}
  this.gy0=Math.max(ground(this.pos.x,this.pos.z),World.waterY-.6);this.pos.y=this.gy0;
  ape.root.position.set(this.pos.x,this.pos.y+this.air,this.pos.z);ape.root.rotation.y=this.yaw;
  const c=Math.cos(this.yaw),s=Math.sin(this.yaw),vx=this.vel.x,vz=this.vel.z;tmp.set((vx*c-vz*s)/this.s,0,(vx*s+vz*c)/this.s);if(this.air>0)tmp.set(0,0,0);
  if(this.tgt){ape.hasLook=1;tmp2.subVectors(this.tgt.pos,this.pos);ape.look.set((tmp2.x*c-tmp2.z*s)/this.s,(this.tgt.s*1.6+tmp2.y)/this.s,(tmp2.x*s+tmp2.z*c)/this.s)}else ape.hasLook=0;
  ape.update(dt*(this.hero&&this.fury>0?1.1:1),tmp);
  if(this.rock){ape.handWorld('R',this.rock.position)}}
 event(e){const hero=this.hero;if(e==='beat'){for(let i=0;i<6;i++)setTimeout(()=>A.tone(95,50,.12,.5),i*150)}
  if(e==='roar'){A.roar(hero?1:3.2/this.s,1,1.6);FX.shake=1;FX.ring(this.pos,26,0xe8e0cc);tmp.copy(this.pos);FX.puff(tmp,10,this.s*.9,6,0,1,1.4);
   if(hero){this.fury=9;this.rage=0;this.hp=Math.min(this.max,this.hp+this.max*.2);for(const f of G.foes)if(f.state!=='ko'&&f.state!=='flee'&&f.pos.distanceTo(this.pos)<24&&!f.d.boss){if(f.act)f.end();f.start('stun');f.state='stun';f.stun=3}else if(f.d.boss&&f.state==='idle'){f.cd+=1.5}}}
  if(e==='grab'){const m=new THREE.Mesh(World.rockGeo,World.boulderMat);m.scale.setScalar(.33*this.s*(this.d.ranged===2?1.3:1));m.castShadow=true;scene.add(m);this.rock=m;tmp.copy(this.pos).addScaledVector(tmp2.set(this.fx,0,this.fz),this.s*.9);FX.burst(tmp,5,7,.2);FX.puff(tmp,3,this.s*.5,1);A.thud(.6);A.crack()}
  if(e==='throw'&&this.rock){const m=this.rock;this.rock=null;const tg=this.tgt,p0=m.position.clone();let tx,tz,ty;if(tg){const d0=tg.pos.distanceTo(this.pos),tf0=d0/(hero?36:24)+.2;tx=tg.pos.x+tg.vel.x*tf0*(hero?.9:.55);tz=tg.pos.z+tg.vel.z*tf0*(hero?.9:.55);ty=tg.pos.y+tg.s*1.1}else{tx=this.pos.x+this.fx*26;tz=this.pos.z+this.fz*26;ty=ground(tx,tz)}
   const d=Math.hypot(tx-p0.x,tz-p0.z),tf=d/(hero?36:24)+.2,g=30;G.rocks.push({m,v:new V3((tx-p0.x)/tf,(ty-p0.y+.5*g*tf*tf)/tf,(tz-p0.z)/tf),own:this,sp:new V3(Math.random()*5,Math.random()*5,0)});A.whoosh(1.4);if(!hero)A.grunt(3.2/this.s)}}
 remove(){scene.remove(this.ape.root);this.ape.dispose();if(this.bar)this.bar.remove();if(this.rock)scene.remove(this.rock)}}
function quake(f,h){const sc=f.s;tmp.set(f.pos.x+f.fx*h.off*sc,0,f.pos.z+f.fz*h.off*sc);tmp.y=ground(tmp.x,tmp.z);const big=h.quake>1;FX.ring(tmp,h.aoe*sc*(big?1.5:1.25));FX.burst(tmp,big?16:9,big?13:9,.28*sc/3);FX.puff(tmp,big?12:6,sc*.8,h.aoe*sc,0,1.4,1.5);A.quake(big?1:.7*(G.hero?Math.max(.25,1-f.pos.distanceTo(G.hero.pos)/45):1));FX.shake=Math.max(FX.shake,big?1:.6);
 if(tmp.y<World.waterY+.2)A.splash();for(const p of World.palms)if(p.fall===0&&Math.hypot(p.x-tmp.x,p.z-tmp.z)<h.aoe*sc*1.2){World.knock(p,tmp.x-p.x,tmp.z-p.z);A.crack()}}
World.onCrash=p=>{const a=p.g.rotation;tmp.set(p.x,ground(p.x,p.z)+.3,p.z).addScaledVector(tmp2.set(-p.ax.z,0,p.ax.x),p.h*.8);FX.puff(tmp,5,2.4,3,0x9aa07a,1);A.thud(.5)};
// ---------- hero control ----------
const IN={x:0,z:0,keys:{},punch:0,held:{}};
function heroDo(n){const h=G.hero;if(!h||G.state!=='play'||h.state==='dead'||h.state==='down'||h.state==='rise')return;
 if(n==='roar'&&h.rage<100)return;if(n==='rock'&&(h.cdRock||0)>0)return;if(n==='leap'&&(h.cdLeap||0)>0)return;if(n==='dash'&&(h.cdDash||0)>0)return;
 if(h.act&&h.state==='act'){const m=h.mt(),nm=h.act.name;if(n==='punch'&&(nm==='p1'||nm==='p2')&&m>.5){}else if(m>.72&&!ACT[nm].hold){}else{h.queued=n;return}}
 else if(h.state==='flinch'){h.queued=n;return}
 if(h.act)h.end();const t=h.tgt;if(t&&n!=='dash')h.yaw=Math.atan2(t.pos.x-h.pos.x,t.pos.z-h.pos.z);
 if(n==='dash'&&(IN.x||IN.z)){h.yaw=G.camYaw+Math.atan2(IN.x,IN.z)}
 let name=n;if(n==='punch'){h.combo=(G.t-(h.lastP||0)<1.0)?((h.combo||0)+1)%3:0;h.lastP=G.t;name=['p1','p2','p3'][h.combo]}
 if(n==='rock')h.cdRock=2.2;if(n==='leap')h.cdLeap=1.6;if(n==='dash')h.cdDash=.9;
 const o={};if(n==='leap'&&t){o.tx=t.pos.x;o.tz=t.pos.z}h.start(name,o);h.state='act';h.blocking=false;if(n==='heavy'||n==='leap'||name==='p3')A.grunt(1)}
function heroTick(dt){const h=G.hero;h.cdRock=Math.max(0,(h.cdRock||0)-dt);h.cdLeap=Math.max(0,(h.cdLeap||0)-dt);h.cdDash=Math.max(0,(h.cdDash||0)-dt);
 // target
 let best=null,bs=1e9;for(const f of G.foes){if(f.state==='ko'||f.state==='flee'||f.state==='in'&&f.pos.length()>R)continue;const d=f.pos.distanceTo(h.pos);tmp.subVectors(f.pos,h.pos).normalize();const sc=d-(tmp.x*h.fx+tmp.z*h.fz)*4-(f===h.tgt?3:0);if(sc<bs){bs=sc;best=f}}h.tgt=best;const near=best&&best.pos.distanceTo(h.pos)<17;
 const free=!h.act||h.state==='idle';let mx=IN.x,mz=IN.z;const ml=Math.hypot(mx,mz);if(ml>1){mx/=ml;mz/=ml}
 const cy=Math.cos(G.camYaw),sy=Math.sin(G.camYaw),wx=mx*cy+mz*sy,wz=-mx*sy+mz*cy;
 const wantBlock=IN.held.block&&free&&h.state!=='dead';
 if(wantBlock&&!h.blocking){h.start('block',{});h.act.hold=1;h.state='idle';h.blocking=true}else if(!wantBlock&&h.blocking){h.blocking=false;h.end()}
 if(free&&h.state==='idle'){const mv=Math.min(ml,1);h.runT=mv>.5&&!near?(h.runT||0)+dt:0;const sp=h.blocking?3.5:near?9.2:h.runT>.45?19:8.5;const f=h.fury>0?1.15:1;
  tmp.set(wx*sp*mv*f,0,wz*sp*mv*f);h.vel.lerp(tmp,Math.min(1,dt*9));
  if(near)h.face(best.pos.x,best.pos.z,7,dt);else if(mv>.1)h.face(h.pos.x+wx,h.pos.z+wz,h.runT>.45?4.5:6.5,dt)}
 h.ape.upT=near||h.act?1:0;if(h.state==='dead')h.ape.upT=1}
// ---------- enemy AI ----------
function spawn(k,i,n){const f=new Fighter(k,false);const a=Math.atan2(G.hero.pos.x,G.hero.pos.z)+Math.PI+(i-(n-1)/2)*.5+(Math.random()-.5)*.3;f.pos.set(Math.sin(a)*(R+7),0,Math.cos(a)*(R+7));f.yaw=a+Math.PI;f.pow=1;f.hp=f.max=f.d.hp*(f.d.boss?1.75:1.6)*(1+G.phase*.05);
 const b=document.createElement('div');b.className='eb'+(f.d.boss?' boss':'');b.innerHTML='<i></i>';$('#bars').appendChild(b);f.bar=b;f.showBar=0;if(G.lowFur)f.ape.shells.forEach((s,i)=>{if(i%2&&i<f.ape.shells.length-1)s.visible=false});G.foes.push(f);return f}
function foeTick(f,dt){const h=G.hero,d=f.d;f.tgt=h;tmp.subVectors(h.pos,f.pos);tmp.y=0;const dist=tmp.length(),dirx=tmp.x/(dist||1),dirz=tmp.z/(dist||1),reach=f.rad+h.rad+f.s*.75;f.showBar-=dt;
 const go=(x,z,sp,k=6)=>{tmp.set(x*sp,0,z*sp);f.vel.lerp(tmp,Math.min(1,dt*k))};
 if(f.state==='flee'){if(!f.act){const r=Math.hypot(f.pos.x,f.pos.z)||1;go(f.pos.x/r,f.pos.z/r,d.spd*1.5);f.face(f.pos.x*2,f.pos.z*2,6,dt);f.ape.upT=0;if(r>R+10){f.gone=1}}return}
 if(f.state==='in'){go(dirx,dirz,d.spd*1.55);f.face(h.pos.x,h.pos.z,6,dt);f.ape.upT=0;if(Math.hypot(f.pos.x,f.pos.z)<R-5||dist<12){f.state='idle';if(d.boss&&!f.intro){f.intro=1;f.start('roar');f.state='act';banner(d.n,'A rival silverback enters',2.4)}}return}
 if(f.state==='stun'){f.stun-=dt;f.vel.multiplyScalar(.8);if(f.stun<=0){f.end();f.state='idle'}return}
 if(f.state!=='idle'){if(f.state==='act'&&f.act&&f.act.name==='dash'){}else if(f.state==='act'&&f.act&&f.mt()<.3)f.face(h.pos.x,h.pos.z,3.5,dt);return}
 f.ape.upT=dist<13?1:0;const alive=h.state!=='dead';
 // boss summons
 if(d.boss&&f.k==='gravemaw'&&!f.called&&f.hp<f.max*.5){f.called=1;f.start('roar');f.state='act';banner('Gravemaw calls the troop','',2);setTimeout(()=>{if(G.state==='play'){spawn('scout',0,2);spawn('scout',1,2)}},1200);return}
 const attackers=G.foes.filter(o=>o!==f&&o.state==='act').length,canAtk=alive&&f.cd<=0&&attackers<(G.phase>1?2:1)+(d.boss?1:0);
 const ranged=d.ranged&&dist>11&&dist<34;
 if(canAtk&&ranged&&(d.ranged===1||Math.random()<.012)){f.start('rock',{slow:1.25});f.state='act';f.cd=T.randFloat(d.cd[0],d.cd[1])+(d.ranged===1?1.6:1);return}
 if(d.ranged===1){const want=18;f.face(h.pos.x,h.pos.z,5,dt);if(dist<9&&canAtk&&dist<reach+1){atk(f,'p1',dist)}else if(dist<want-3)go(-dirx*.8-dirz*f.strafe*.6,-dirz*.8+dirx*f.strafe*.6,d.spd*.85);else if(dist>want+4)go(dirx,dirz,d.spd);else go(-dirz*f.strafe,dirx*f.strafe,d.spd*.4);return}
 f.face(h.pos.x,h.pos.z,5,dt);
 if(canAtk){const pool=d.atk.filter(a=>a==='dash'?dist>9&&dist<26:a==='leap'?dist>8&&dist<24:dist<reach+(a==='p3'?.4:0)+1.2);if(pool.length){atk(f,pool[(Math.random()*pool.length)|0],dist);return}}
 if(dist>reach+ (f.cd<=.4?0:f.orb-4)){go(dirx,dirz,dist>16?d.spd*1.5:d.spd)}else if(f.cd>.4){if(Math.random()<dt*.4)f.strafe*=-1;go(-dirz*f.strafe-dirx*.15,dirx*f.strafe-dirz*.15,d.spd*.45,3)}else go(dirx,dirz,d.spd*.6)}
function atk(f,n,dist){const h=G.hero,d=f.d,ez=G.phase<1?1.15:1;const o=n==='dash'?{slow:2.1*ez,w0:.5,k0:.12}:n==='leap'?{slow:1.5*ez,w0:.42,k0:.16,tx:h.pos.x,tz:h.pos.z,range:24}:n==='p3'?{slow:1.7*ez,w0:.6,k0:.3}:n==='heavy'?{slow:1.7*ez,w0:.62,k0:.34}:{slow:1.9*ez,w0:.62,k0:.22};
 f.yaw=Math.atan2(h.pos.x-f.pos.x,h.pos.z-f.pos.z);f.start(n,o);f.state='act';f.cd=T.randFloat(d.cd[0],d.cd[1])+(n==='p1'&&d.atk.includes('p2')&&Math.random()<.5?-d.cd[0]+.05:0);A.grunt(3.4/f.s);
 if(n==='p3'||n==='leap'){const tx=n==='leap'?f.j1.x:f.pos.x+f.fx*1.15*f.s,tz=n==='leap'?f.j1.z:f.pos.z+f.fz*1.15*f.s;warn(tx,tz,(n==='leap'?2.4:1.3)*f.s+1,o.slow*ACT[n].dur*(o.w0+(1-o.w0)*((ACT[n].hits[0].a-o.k0)/(1-o.k0))))}}
const warns=[];function warn(x,z,r,t){let w=warns.find(w=>w.l<=0);if(!w){const m=new THREE.Mesh(new THREE.RingGeometry(.93,1,56),new THREE.MeshBasicMaterial({color:0xff5a2a,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,fog:false}));m.rotation.x=-Math.PI/2;scene.add(m);w={m,l:0};warns.push(w)}w.m.position.set(x,ground(x,z)+.25,z);w.m.scale.setScalar(r);w.l=w.L=t;w.m.visible=true}
// ---------- flow ----------
const bannerEl=$('#banner');let bannerT=0;function banner(a,b,t=2.6){bannerEl.querySelector('b').textContent=a;bannerEl.querySelector('span').textContent=b||'';bannerEl.classList.add('on');bannerT=t}
function hurtFlash(v){const e=$('#hurt');e.style.opacity=v;clearTimeout(hurtFlash.t);hurtFlash.t=setTimeout(()=>e.style.opacity=0,90)}
function toast(m){const e=$('#toast');e.textContent=m;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,5000)}
G.clear=()=>{for(const f of G.foes)f.remove();G.foes=[];for(const r of G.rocks)scene.remove(r.m);G.rocks=[];$('#bars').innerHTML=''};
G.begin=(phase)=>{A.init();if(A.ctx&&A.ctx.state==='suspended')A.ctx.resume();G.clear();G.phase=phase;G.wave=-1;G.state='play';G.stats={t:0,hits:0};const h=G.hero;if(h.act)h.end();h.state='idle';h.max=200+phase*25;h.hp=h.max;h.pow=1+phase*.07;h.rage=phase?40:0;h.fury=0;h.pos.set(0,0,-6);h.vel.set(0,0,0);h.kv.set(0,0,0);h.yaw=0;h.inv=0;h.blocking=false;G.camYaw=0;
 World.setMood(phase,false);for(const p of World.palms){p.fall=0;p.v=0;p.g.quaternion.identity();p.g.rotation.y=p.x*7}
 document.body.dataset.s='play';banner('Phase '+(phase+1)+' of 6',PHASES[phase].t+' · '+MOODS[phase].name,3.2);G.waveT=3.0;$('#ph').textContent='Phase '+(phase+1)+' · '+PHASES[phase].t;if(phase===0&&!save.seen){$('#help').hidden=false;G.paused=true;save.seen=1;store()}};
G.nextWave=()=>{G.wave++;const w=PHASES[G.phase].w[G.wave];w.forEach((k,i)=>spawn(k,i,w.length));A.roar(1.5,.35,1.1);if(G.wave>0)banner('More rivals','Wave '+(G.wave+1)+' of '+PHASES[G.phase].w.length,1.8)};
G.foeDown=f=>{const left=G.foes.filter(o=>o.state!=='ko'&&o.state!=='flee').length;if(left===0){const last=G.wave>=PHASES[G.phase].w.length-1;if(last){G.state='clear';G.waveT=5.2;setTimeout(()=>{const h=G.hero;if(G.state!=='clear')return;if(h.act)h.end();h.rage=100;h.start('roar');h.state='act'},900);save.phase=Math.max(save.phase,Math.min(G.phase+1,5));if(G.phase>=5)save.won=1;store();
    setTimeout(()=>{if(G.state==='clear')banner(G.phase>=5?'King of the canyon':'Phase cleared',G.phase>=5?'Every rival has backed down':'Stonefist grows stronger',3.4)},1500)}else{G.waveT=2.6;G.hero.hp=Math.min(G.hero.max,G.hero.hp+G.hero.max*.25)}}};
G.lose=()=>{G.state='lost';A.roar(.8,.5,1.4);setTimeout(()=>{if(G.state==='lost'){show('#over');$('#over h2').textContent='Stonefist falls';$('#over p').textContent='The rivals hold the canyon. Stand up and try phase '+(G.phase+1)+' again.';$('#again').textContent='Try phase '+(G.phase+1)+' again'}},1900)};
function show(id){for(const s of['#title','#over','#pausebox','#help'])$(s).hidden=s!==id;document.body.dataset.s=id?'menu':'play'}
// ---------- input ----------
const map={KeyW:[0,1],ArrowUp:[0,1],KeyS:[0,-1],ArrowDown:[0,-1],KeyA:[1,0],ArrowLeft:[1,0],KeyD:[-1,0],ArrowRight:[-1,0]};
const act={KeyJ:'punch',KeyK:'heavy',Space:'leap',ShiftLeft:'dash',ShiftRight:'dash',KeyE:'rock',KeyR:'roar'};
const keyMove=()=>{let x=0,z=0;for(const k in map)if(IN.keys[k]){x+=map[k][0];z+=map[k][1]}if(!IN.joy){IN.x=x;IN.z=z}};
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Escape'||e.code==='KeyP'){togglePause();return}if(G.state!=='play')return;IN.keys[e.code]=1;keyMove();if(act[e.code]){heroDo(act[e.code]);e.preventDefault()}if(e.code==='KeyF'||e.code==='KeyL')IN.held.block=1;if(e.code.startsWith('Arrow'))e.preventDefault()});
addEventListener('keyup',e=>{IN.keys[e.code]=0;keyMove();if(e.code==='KeyF'||e.code==='KeyL')IN.held.block=0});
addEventListener('blur',()=>{IN.keys={};IN.held={};keyMove()});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
const ptr={};canvas.addEventListener('pointerdown',e=>{if(G.state!=='play'||G.paused)return;if(e.pointerType==='mouse'){if(document.pointerLockElement!==canvas){try{const p=canvas.requestPointerLock&&canvas.requestPointerLock();p&&p.catch&&p.catch(()=>{})}catch(_){}}heroDo(e.button===2?'heavy':'punch');return}
 const left=e.clientX<innerWidth*.45;ptr[e.pointerId]={left,x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY};if(left){IN.joy=1;$('#mv').style.visibility='hidden';const j=$('#joy');j.hidden=false;j.style.left=e.clientX+'px';j.style.top=e.clientY+'px';j.firstElementChild.style.transform=''}try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){if(document.pointerLockElement===canvas){G.camYaw-=e.movementX*.0032;G.camPit=T.clamp(G.camPit+e.movementY*.0022,.02,.85);G.manual=2.5}return}const p=ptr[e.pointerId];if(!p)return;
 if(p.left){let dx=e.clientX-p.ox,dy=e.clientY-p.oy;const l=Math.hypot(dx,dy),m=56;if(l>m){dx*=m/l;dy*=m/l}IN.x=-dx/m;IN.z=-dy/m;$('#joy').firstElementChild.style.transform=`translate(${dx}px,${dy}px)`}else{G.camYaw-=(e.clientX-p.x)*.006;G.camPit=T.clamp(G.camPit+(e.clientY-p.y)*.004,.02,.85);G.manual=2.5;p.x=e.clientX;p.y=e.clientY}});
const pup=e=>{const p=ptr[e.pointerId];if(!p)return;delete ptr[e.pointerId];if(p.left){IN.joy=0;IN.x=IN.z=0;$('#joy').hidden=true;$('#mv').style.visibility='';keyMove()}};canvas.addEventListener('pointerup',pup);canvas.addEventListener('pointercancel',pup);
document.querySelectorAll('#pad button').forEach(b=>{const a=b.dataset.a;b.addEventListener('pointerdown',e=>{e.preventDefault();if(a==='block'){IN.held.block=1;b.classList.add('dn')}else heroDo(a)});const up=()=>{if(a==='block'){IN.held.block=0;b.classList.remove('dn')}};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);b.addEventListener('contextmenu',e=>e.preventDefault())});
function togglePause(f){if(G.state!=='play'&&G.state!=='clear')return;if(!$('#help').hidden){$('#help').hidden=true;G.paused=false;document.body.dataset.s='play';return}G.paused=f!==undefined?f:!G.paused;if(G.paused){show('#pausebox');if(document.exitPointerLock)try{document.exitPointerLock()}catch(_){}}else show(null)}
$('#pz').onclick=()=>togglePause();$('#resume').onclick=()=>togglePause(false);$('#quit').onclick=()=>{G.paused=false;G.state='title';G.clear();title()};$('#howp').onclick=()=>{$('#pausebox').hidden=true;$('#help').hidden=false};
$('#snd').onclick=()=>{A.init();A.set(!A.on);$('#snd').textContent=A.on?'Sound on':'Sound off'};$('#snd').textContent=A.on?'Sound on':'Sound off';
$('#play').onclick=()=>{show(null);G.begin(0)};$('#cont').onclick=()=>{show(null);G.begin(save.phase)};$('#how').onclick=()=>{$('#help').hidden=false};$('#ok').onclick=()=>{$('#help').hidden=true;if(G.state==='play'){G.paused=false;document.body.dataset.s='play'}};
$('#again').onclick=()=>{show(null);G.begin(G.state==='won'?0:G.phase)};$('#menu').onclick=()=>{G.state='title';G.clear();title()};
function title(){show('#title');const c=$('#cont');c.hidden=!(save.phase>0);c.textContent='Continue · phase '+(save.phase+1);const h=G.hero;if(h.act)h.end();h.state='idle';h.hp=h.max;h.pos.set(0,0,0);h.yaw=.4;h.vel.set(0,0,0);h.tgt=null;h.ape.upT=0;World.setMood(save.won?3:0,true)}
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&G.wasLock&&G.state==='play'&&!G.paused)togglePause(true);G.wasLock=!!document.pointerLockElement});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.state==='play'&&!G.paused)togglePause(true);if(A.ctx){document.hidden?A.ctx.suspend():A.ctx.resume()}});
// ---------- loop ----------
G.hero=new Fighter(null,true);G.hero.state='idle';
let last=performance.now(),acc=0,frames=0,slowT=0;const proj=new V3,shc=new THREE.Color(0x93a3bd);
function frame(now){if(!G.skip)requestAnimationFrame(frame);let rdt=Math.min(.05,(now-last)/1000);last=now;if(document.hidden&&!G.skip)return;
 // adaptive quality
 acc+=rdt;frames++;if(acc>2.5){const ft=acc/frames;slowT=ft>.031&&!G.paused&&!window.__lockQ?slowT+1:0;if(slowT>=2){slowT=0;if(PR>PRmin){PR=Math.max(PRmin,PR-.25);rend.setPixelRatio(PR);resize()}else if(!G.lowFur){G.lowFur=1;for(const f of[G.hero,...G.foes])f.ape.shells.forEach((s,i)=>{if(i%2&&i<f.ape.shells.length-1)s.visible=false})}else if(PR>1){PR=1;rend.setPixelRatio(PR);resize()}}acc=0;frames=0}
 const hero=G.hero;let dt=rdt;if(G.paused)dt=0;if(FX.freeze>0){FX.freeze-=rdt;dt*=.04}if(FX.slow>0){FX.slow-=rdt;dt*=.3}
 G.t+=dt;const ui=G.state==='title'||G.state==='won';
 if(dt>0){
  if(G.state==='play'||G.state==='clear'||G.state==='lost'){G.stats.t+=dt;
   if(G.state==='play'){heroTick(dt);if(G.waveT>0){G.waveT-=dt;if(G.waveT<=0)G.nextWave()}}
   else{hero.vel.multiplyScalar(.85);hero.ape.upT=1;if(G.state==='clear'){G.waveT-=dt;if(G.waveT<=0){if(G.phase>=5){G.state='won';World.setMood(0,false);hero.yaw=.4;hero.tgt=null;hero.fury=0;hero.ape.upT=0;show('#over');$('#over h2').textContent='King of the canyon';const s=Math.round(G.stats.t);$('#over p').textContent='All six rival troops backed down. You are the strongest ape in the mist.';$('#again').textContent='Play again from phase 1'}else G.begin(G.phase+1)}}}
   hero.tick(dt,G.foes);
   for(const f of G.foes){if(G.state==='play'||f.state==='flee'||f.state==='ko')foeTick(f,dt);else{f.vel.multiplyScalar(.9);f.ape.upT=0}f.tick(dt,[hero])}
   // separation
   const all=[hero,...G.foes];for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j];if(a.air>1||b.air>1||b.state==='flee'||a.state==='flee')continue;const dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,d=Math.hypot(dx,dz)||.01,m=(a.rad+b.rad)*.85;if(d<m){const p=(m-d)/2,wa=a.hero?.35:.5;a.pos.x-=dx/d*p*2*wa;a.pos.z-=dz/d*p*2*wa;b.pos.x+=dx/d*p*2*(1-wa);b.pos.z+=dz/d*p*2*(1-wa)}}
   for(let i=G.foes.length-1;i>=0;i--)if(G.foes[i].gone){G.foes[i].remove();G.foes.splice(i,1)}
   // rocks
   for(let i=G.rocks.length-1;i>=0;i--){const r=G.rocks[i];r.v.y-=30*dt;r.m.position.addScaledVector(r.v,dt);r.m.rotation.x+=r.sp.x*dt;r.m.rotation.z+=r.sp.y*dt;const p=r.m.position,gy=ground(p.x,p.z);let hit=p.y<gy+.4;const opp=r.own.hero?G.foes:[hero];
    if(!r.dud)for(const o of opp){if(o.state==='ko'||o.state==='flee')continue;if(Math.hypot(o.pos.x-p.x,o.pos.z-p.z)<o.rad+r.m.scale.x&&p.y<o.pos.y+o.s*2.1&&p.y>o.pos.y){tmp.set(r.v.x,0,r.v.z).normalize();o.hurt(r.own,r.own.hero?24*r.own.pow:r.own.d.dmg*1.5,{kb:13,down:r.own.hero||r.own.d.ranged===2?1:0,dmg:24},tmp.clone());hit=true;break}}
    if(hit){FX.burst(p,10,9,.3);FX.puff(p,5,2.2,2,0,1.4);A.thud(.8);A.crack();scene.remove(r.m);G.rocks.splice(i,1)}}
  }else{hero.tick(dt,[])}
  for(const w of warns)if(w.l>0){w.l-=dt;const k=1-w.l/w.L;w.m.material.opacity=.25+.55*k;if(w.l<=0){w.m.visible=false;w.m.material.opacity=0}}
  FX.update(dt);if(bannerT>0){bannerT-=rdt;if(bannerT<=0)bannerEl.classList.remove('on')}}
 // camera
 const tg=hero.tgt,hs=hero.s;G.manual=Math.max(0,G.manual-rdt);
 if(ui){G.camYaw=hero.yaw+Math.PI+.15+Math.sin(now*.00012)*.5;G.camPit=.1;G.camD=T.lerp(G.camD,cam.aspect<1?13:10.5,.05)}
 else{if(G.manual<=0&&dt>0){let want=null;if(tg&&tg.pos.distanceTo(hero.pos)<40)want=Math.atan2(tg.pos.x-hero.pos.x,tg.pos.z-hero.pos.z);else if(hero.vel.length()>3)want=Math.atan2(hero.vel.x,hero.vel.z);if(want!==null){let d=want-G.camYaw;d=Math.atan2(Math.sin(d),Math.cos(d));G.camYaw+=d*Math.min(1,rdt*(tg?(Math.abs(d)>1.6?2.6:1.4):.7))}G.camPit=T.lerp(G.camPit,cam.aspect<1?.27:.21,rdt*.8)}
  const far=tg?T.clamp(tg.pos.distanceTo(hero.pos),0,30):0;G.camD=T.lerp(G.camD,(cam.aspect<1?15.5:15)+far*.24+(tg&&tg.d.boss?3:0),rdt*2)}
 let cd=G.camD;const cp=G.camPit,fx=Math.sin(G.camYaw),fz=Math.cos(G.camYaw);
 if(!ui&&G.focus)for(const s of World.solid){const ox=s.x-G.focus.x,oz=s.z-G.focus.z,al=-(ox*fx+oz*fz),pd=Math.abs(ox*fz-oz*fx),rr=s.r*1.05;if(al>0&&pd<rr){const en=al-Math.sqrt(rr*rr-pd*pd);if(en<cd*Math.cos(cp)&&en>0&&G.focus.y+en*Math.tan(cp)<ground(s.x,s.z)+s.r*1.5)cd=Math.max(4.5,Math.min(cd,en/Math.cos(cp)-.6))}}
 G.cdS=T.lerp(G.cdS||cd,cd,Math.min(1,rdt*(cd<(G.cdS||cd)?14:2.5)));cd=G.cdS;G.focus=G.focus||new V3;tmp.set(hero.pos.x,hero.pos.y+hs*(ui?1.0:1.5)+hero.air*.6,hero.pos.z);if(tg&&!ui)tmp.lerp(tmp2.set(tg.pos.x,tg.pos.y+tg.s*1.3,tg.pos.z),.22);G.focus.lerp(tmp,ui?1:Math.min(1,rdt*7));
 const sx=ui?(cam.aspect<1?0:3):0,ly=ui?(cam.aspect<1?-2.6:.6):(cam.aspect<1?-1.7:0);cam.position.set(G.focus.x-fx*cd*Math.cos(cp)+fz*sx,G.focus.y+cd*Math.sin(cp)+(ui?-1.5:.5),G.focus.z-fz*cd*Math.cos(cp)-fx*sx);
 const cr=Math.hypot(cam.position.x,cam.position.z);if(cr>R+2){cam.position.x*=(R+2)/cr;cam.position.z*=(R+2)/cr}cam.position.y=Math.max(cam.position.y,ground(cam.position.x,cam.position.z)+1.2);
 cam.lookAt(G.focus.x+fz*sx,G.focus.y+ly,G.focus.z-fx*sx);
 if(FX.shake>0){const s=FX.shake*FX.shake*.5;cam.position.x+=(Math.random()-.5)*s;cam.position.y+=(Math.random()-.5)*s;cam.rotation.z+=(Math.random()-.5)*s*.03}
 const bolt=World.update(dt,G.t,hero.pos,cam,rend);if(bolt){setTimeout(()=>A.thunder(),300+Math.random()*900)}
 if(A.ctx&&dt>0){A.rainG.gain.value=World.live.rain*.06;const nite=World.live.sunI<2.45&&World.live.rain<.5;if(World.live.rain<.5&&!nite&&Math.random()<rdt*.25)A.bird();if(nite&&Math.random()<rdt*3)A.tone(4300,4200,.03,.012)}
 hero.ape.U.uRim.value.set(hero.fury>0?0xff7a1a:0x000000).lerp(scene.fog.color,hero.fury>0?.35:1).multiplyScalar(hero.fury>0?.3:.1);hero.ape.U.uWet.value=World.live.rain;hero.ape.U.uSheen.value.copy(World.sun.color).lerp(shc,.65);
 for(const f of G.foes){f.ape.U.uRim.value.copy(scene.fog.color).multiplyScalar(.1);f.ape.U.uWet.value=World.live.rain;f.ape.U.uSheen.value.copy(hero.ape.U.uSheen.value)}
 if(!G.skip)rend.render(scene,cam);
 // hud
 if(!ui){$('#hp i').style.transform=`scaleX(${hero.hp/hero.max})`;const rg=$('#rg');rg.firstElementChild.style.transform=`scaleX(${hero.fury>0?hero.fury/9:hero.rage/100})`;rg.classList.toggle('full',hero.rage>=100);rg.classList.toggle('fury',hero.fury>0);$('#pad [data-a=roar]').classList.toggle('rdy',hero.rage>=100);
  const cdn={rock:hero.cdRock,leap:hero.cdLeap,dash:hero.cdDash};for(const k in cdn)$('#pad [data-a='+k+']').classList.toggle('cd',cdn[k]>0);
  const W=canvas.clientWidth,H=canvas.clientHeight;for(const f of G.foes){if(!f.bar)continue;const b=f.bar;if(f.d.boss){b.style.display='block';b.firstElementChild.style.transform=`scaleX(${f.hp/f.max})`;b.dataset.n=f.d.n;continue}
   if(f.showBar>0){f.ape.headWorld(proj);proj.y+=f.s*.45;proj.project(cam);if(proj.z<1){b.style.display='block';b.style.transform=`translate(${(proj.x*.5+.5)*W-30}px,${(-proj.y*.5+.5)*H}px)`;b.firstElementChild.style.transform=`scaleX(${f.hp/f.max})`}else b.style.display='none'}else b.style.display='none'}}}
G.G0=G0;G.pr=()=>[PR,PRmin,PRmax];G.ff=s=>{G.skip=1;let t=performance.now();for(let i=0;i<s*30;i++){last=t;t+=33.4;frame(t)}G.skip=0;last=performance.now();acc=0;frames=0};G.rend=rend;G.FX=FX;G.World=World;G.heroDo=heroDo;G.IN=IN;G.spawn=spawn;window.__G=G;
window.addEventListener('error',e=>toast('Something went wrong. Reload the page to wake the canyon again.'));
const boot=d=>{if(d&&d.phase!==undefined&&d.phase>save.phase){save.phase=d.phase}title();$('#load').hidden=true;requestAnimationFrame(frame)};
try{window.claude?.hot?.snapshot?.(()=>({phase:save.phase}))}catch(e){}
if(window.claude?.hot?.ready)window.claude.hot.ready(boot);else boot(window.claude?.hot?.data??{});
