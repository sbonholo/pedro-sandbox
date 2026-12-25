// Imposter Ward: one knife, one gun, eight people, three minutes.
// You and seven computer players. Roles are secret: Imposter (knife), Sheriff (revolver), Innocent.
import * as THREE from 'three';
import {makeTextures,cookieTexture} from './textures.js';
import {buildLevel,U,ROOMS,zoneXZ,CEIL} from './level.js';
import {FLOORS} from './floors.js';
import {Post} from './post.js';
import {Sound} from './audio.js';
import {Person,COLORS} from './people.js';
import {weaponModel,viewMat,worldMat,FIN} from './arms.js';
import {makeNav} from './nav.js';
const $=i=>document.getElementById(i),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
let toastT;const toast=m=>{$('toast').textContent=m;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,6000)};
addEventListener('error',e=>{if(e.message)toast('Something went wrong. Reload the page to try again.')});addEventListener('unhandledrejection',()=>{});
const store={get(k,d){try{return JSON.parse(localStorage.getItem('imposterward.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('imposterward.'+k,JSON.stringify(v))}catch{}}};
const coarse=matchMedia('(pointer:coarse)').matches;
const S=Object.assign({vol:.8,sens:1,bri:1.25,flash:matchMedia('(prefers-reduced-motion:reduce)').matches,q:coarse?1:2,diff:1,role:0},store.get('set',{})),saveS=()=>store.set('set',S);
// what you keep between rounds
const SAVE=Object.assign({coins:0,wins:0,rounds:0,own:[0],fin:0},store.get('save',{})),save=()=>store.set('save',SAVE);if(!FIN[SAVE.fin])SAVE.fin=0;

/* ---------- easy things to change ---------- */
const ROUND=180,GRACE=10;                      // seconds in a round; seconds before the imposter bot may attack
const STAB=.42,RELOAD=1.9;                    // seconds for one stab; seconds to reload the revolver
const NAMES=['Mia','Leo','Zoe','Max','Ava','Kai','Noa','Eli','Ivy','Sam','Ben','Lia','Tom','Nia'];
// ag: how fast the imposter bot strikes again. care: how much it minds being watched. acc: how well the sheriff bot shoots. react: how long it aims first.
const DIFF=[{ag:.7,care:.75,acc:.75,react:1.4},{ag:1,care:1,acc:1,react:1},{ag:1.6,care:1.3,acc:1.1,react:.8}],D=()=>DIFF[S.diff];
const ROLE={imp:['Imposter','Get everyone before the time runs out. Do not let the sheriff see your knife.'],she:['Sheriff','Find the imposter and shoot. Do not shoot an innocent.'],inn:['Innocent','Stay alive. Collect coins. Hide when you see a knife.']};

const snd=new Sound();snd.vol=S.vol;
let R,scene,cam,post,L,T,NAV,flash,flashT,fill,boom,G=null,mode='load',time=0,last=0,fadeV=0,fadeTo=1;
const keys={},touch={on:coarse,id:null,mx:0,my:0,look:null,run:false},viewU={value:.5};
const P={id:0,nm:'You',c:0,bot:false,x:0,z:0,y:1.62,yaw:0,pitch:0,vx:0,vz:0,v:0,st:100};
const fwd=a=>[-Math.sin(a.yaw),-Math.cos(a.yaw)],dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let sayT=0;const say=(t,d=3.5)=>{if(G&&G.fast)return;$('say').textContent=t;$('say').style.opacity=1;sayT=d};
const play=(n,o)=>{if(!(G&&G.fast))snd.play(n,o)};

/* ---------- who can see whom ---------- */
// a can see b: close enough, roughly in front, nothing in between. In the dark people see only a few metres.
function sees(a,b){if(a===b||!b.alive||b.hid)return false;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>(G.black>0?4.5:15))return false;if(d>1.8){const f=fwd(a);if((dx*f[0]+dz*f[1])/d<-.2)return false}return NAV.los(a.x,a.z,b.x,b.z,true)}
// a free place to stand, somewhere in the building
const spot=()=>{for(let i=0;i<40;i++){const x=Math.round(rand(1,44)*2)/2,z=Math.round(rand(1,32)*2)/2;if(!NAV.blocked[z*2*NAV.NX+x*2]&&zoneXZ(x,z)!=' ')return[x,z]}return[22.5,16.5]};
const goTo=(b,x,z,run)=>{b.path=NAV.findPath(b.x,b.z,x,z);b.pi=0;b.run=run;return!!b.path};

/* ---------- a round ---------- */
function give(c,t){c.has=t;c.wm=null;if(t){c.wm=weaponModel(t,k=>worldMat(k,FIN[c.fin||0]));c.wm.position.copy(c.wm.userData.grip).multiplyScalar(-1)}if(c===P)setView()}
function clearRound(){if(!G)return;for(const c of G.ch)c.person.dispose();for(const k of G.coins)scene.remove(k.m);if(G.gun)scene.remove(G.gun.m,G.gun.s);if(G.kn)scene.remove(G.kn.m);for(const f of FX)scene.remove(f.m);FX.length=0;G=null}
function newRound(){clearRound();for(const p of TP)p.root.visible=p.sh.visible=false;const names=NAMES.slice().sort(()=>Math.random()-.5),ch=[P];
 Object.assign(P,{alive:true,role:'inn',has:null,drawn:false,hid:null,noGun:false,st:100,out:false,rest:0,bob:0,step:0,vx:0,vz:0,v:0,pitch:0,light:false,reload:0,kick:0,stabT:0,shake:0,dr:0,fin:SAVE.fin,stabU:0,aimOn:false});
 for(let i=1;i<8;i++)ch.push({id:i,nm:names[i],c:i,bot:true,alive:true,role:'inn',has:null,drawn:false,fin:Math.random()<.5?0:1+(Math.random()*4|0),yaw:rand(0,6),yawT:0,v:0,run:false,path:null,pi:0,st:'roam',wait:rand(0,2.5),tk:rand(0,.2),cd:0,reload:0,aim:0,react:rand(.6,1)*D().react,stabT:0,stabU:0,tgtT:0,stuck:0,holT:0,rp:0,brave:false});
 // roles: 0 random, 1 imposter, 2 sheriff, 3 innocent
 let imp=S.role==1?0:S.role==0?Math.random()*8|0:1+(Math.random()*7|0),she;do she=S.role==2?0:S.role==0?Math.random()*8|0:1+(Math.random()*7|0);while(she==imp);if(S.role==2&&imp==0)imp=1+(Math.random()*7|0);
 ch[imp].role='imp';ch[she].role='she';let br=0;for(const c of ch.slice().sort(()=>Math.random()-.5))if(c.bot&&c.role=='inn'&&br<3){c.brave=true;br++}
 const used=[];for(const c of ch){let p;for(let i=0;i<30;i++){p=c===P?[ROOMS.C.cx+rand(-2,2),ROOMS.C.cz+rand(.6,2)]:spot();if(!NAV.blocked[Math.round(p[1]*2)*NAV.NX+Math.round(p[0]*2)]&&used.every(u=>Math.hypot(u[0]-p[0],u[1]-p[1])>3.5))break}used.push(p);c.x=c.sx=p[0];c.z=c.sz=p[1];c.person=new Person(scene,c.nm,c.c,L.glow)}
 P.yaw=Math.PI;G={t:0,len:ROUND,grace:GRACE,ch,coins:[],gun:null,kn:null,black:0,sabCd:18,got:0,kills:0,over:false,near:0,cardT:5,spec:1};
 for(const c of ch)give(c,c.role=='imp'?'knife':c.role=='she'?'gun':null);
 for(let i=0;i<44;i++){const p=spot();if(G.coins.some(k=>Math.hypot(k.x-p[0],k.z-p[1])<1.5))continue;const m=new THREE.Mesh(coinG,coinM);m.add(new THREE.Mesh(coinG2,coinM2));m.position.set(p[0],.5,p[1]);scene.add(m);G.coins.push({x:p[0],z:p[1],m,o:rand(0,6)})}
 for(const f of L.fixtures)if(f.type=='tube'){const r=Math.random();f.mode=r<.1?'flick':r<.17?'dim':'on'}for(const d of L.doors){d.hold=0;d.target=0;L.setDoor(d,0)}
 const r=ROLE[P.role];$('rt').textContent=r[0];$('rt').className=P.role;$('rs').textContent=r[1];$('cr').textContent=r[0];$('cr').className=P.role;$('cp').textContent=cardText();$('card').hidden=false;$('card').style.opacity=1;$('spec').hidden=true;$('say').style.opacity=0;
 mode='play';ui();fadeV=0;fadeTo=1;hudKeys();play('stinger',{g:.5});lock()}
const cardText=()=>{const t=touch.on;return P.role=='imp'?(t?'Stab: use your knife. Throw: throw it. Hide: put it away. Lights: turn them out.':'Left click: stab. Right click: throw the knife. Q: hide it. B: lights out.'):P.role=='she'?(t?'Shoot: fire. One bullet, then you reload. Hide: put the gun away.':'Left click: shoot. One bullet, then you reload. Q: hide the gun.'):(t?'Collect coins. The Hide button gets you under a bed or into a locker.':'Collect coins. E: hide under a bed or in a locker. F: flashlight.')};
function hudKeys(){const h=P.has;$('bHit').hidden=!h;$('bHit').textContent=h=='gun'?'Shoot':'Stab';$('bThrow').hidden=$('bSab').hidden=P.role!='imp';$('bDraw').hidden=!h;$('dot').className=h=='gun'?'gun':''}

/* ---------- the weapon in your hand ---------- */
let vm=null,vmod=null,mfl=null;
function setView(){if(vm){cam.remove(vm);vm=null}hudKeys();if(!P.has)return;const fin=FIN[SAVE.fin];vmod=weaponModel(P.has,k=>viewMat(k,fin,viewU));vmod.rotation.y=Math.PI/2;vm=new THREE.Group();
 const g=vmod.userData.grip,h=new THREE.Vector3(g.z,g.y,-g.x),skin=viewMat(8,fin,viewU,[.5,.33,.25]),gun=P.has=='gun',sl=new THREE.Color(COLORS[0]).multiplyScalar(.42),slv=viewMat(9,fin,viewU,[sl.r,sl.g,sl.b]);
 const part=(geo,m,x,y,z)=>{const q=new THREE.Mesh(geo,m);q.position.set(h.x+x,h.y+y,h.z+z);vm.add(q);return q};
 const fing=(x,y,z,l,ax,r=.0088)=>part(ax=='x'?new THREE.CapsuleGeometry(r,l,4,10).rotateZ(Math.PI/2):ax=='z'?new THREE.CapsuleGeometry(r,l,4,10).rotateX(Math.PI/2):new THREE.CapsuleGeometry(r,l,4,10),skin,x,y,z);
 if(gun){part(new THREE.SphereGeometry(1,16,12).scale(.024,.036,.026),skin,.002,-.012,.02);for(let i=0;i<3;i++)fing(.001,-.002-i*.0175,-.019,.03,'x',.0086-i*.0005);fing(.017,.019,-.03,.034,'z',.0078);fing(-.0175,.02,-.004,.03,'z',.0084)} // palm, three fingers round the grip, one on the trigger side, thumb
 else{part(new THREE.SphereGeometry(1,16,12).scale(.022,.03,.04),skin,.014,-.002,.004);for(let i=0;i<4;i++)fing(-.012,-.004,-.03+i*.0185,.024,'y',.0088-(i==3?.001:0));fing(-.002,.016,-.022,.03,'z',.0084)}
 const to=new THREE.Vector3(.1,-.18,.34),arm=part(new THREE.CapsuleGeometry(.036,to.length(),4,14),slv,to.x/2+.004,to.y/2-.012,to.z/2+.03);arm.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),to.clone().normalize());
 if(P.has=='gun'){const m=vmod.userData.muzzle;mfl=new THREE.Sprite(new THREE.SpriteMaterial({map:L.glow,color:new THREE.Color(9,6,2.4),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false}));mfl.position.set(m.z,m.y,-m.x-.03);mfl.visible=false;vm.add(mfl)}
 vm.add(vmod);vm.scale.setScalar(1.3);vm.visible=false;cam.add(vm)}
function poseView(dt,bx,by){if(!vm)return;const nar=cam.aspect<1?.11:.2,t=P.has,show=P.drawn&&!P.hid&&P.alive&&mode=='play'&&!(t=='knife'&&G.kn);P.dr=clamp(P.dr+(show?dt*5:-dt*6),0,1);const e=P.dr*P.dr*(3-2*P.dr);vm.visible=P.dr>.01;
 let px=nar,py=-.16-(1-e)*.45,pz=-.33,rx=0,ry=0,rz=0;
 if(t=='gun'){const k=P.kick*P.kick,rl=P.reload>0&&P.reload<RELOAD-.25?Math.sin(Math.PI*clamp(1-P.reload/(RELOAD-.25),0,1)):0;px-=.015;ry=.07;rx=.03;pz+=k*.07;py+=k*.02-rl*.05;rx+=k*.6-rl*.4;rz+=rl*.75;
  const c=vmod.userData.cyl;P.cylA=P.cylA||0;c.rotation.x+=(P.cylA+rl*Math.PI*2-c.rotation.x)*Math.min(1,dt*14);if(mfl){mfl.visible=P.mf>0;P.mf-=dt;const s=rand(.2,.34);mfl.scale.set(s,s,1)}}
 else{const u=P.stabT>0?1-P.stabT/STAB:0,f=Math.sin(Math.PI*Math.min(1,u*1.3))**1.4;py+=.02+f*.06;rx=.3-f*.22;ry=.38-f*.4;rz=-.28;pz-=f*.3;px-=f*nar*.75}
 vm.position.set(px+bx*.3,py+by*.35,pz);vm.rotation.set(rx,ry,rz)}

/* ---------- things that flash and fly ---------- */
const FX=[],tmp=new THREE.Vector3(),tmp2=new THREE.Vector3(),XA=new THREE.Vector3(1,0,0);let trG,coinG,coinG2,coinM,coinM2;
function tracer(a,b){if(G.fast)return;const m=new THREE.Mesh(trG,new THREE.MeshBasicMaterial({color:new THREE.Color(7,5,2.4),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));tmp.set(...a);tmp2.set(...b);m.position.copy(tmp).add(tmp2).multiplyScalar(.5);m.scale.z=tmp.distanceTo(tmp2);m.lookAt(tmp2);scene.add(m);FX.push({m,t:.12,d:.12});
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:L.glow,color:new THREE.Color(8,5,2),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));s.position.set(...b);s.scale.setScalar(.35);scene.add(s);FX.push({m:s,t:.1,d:.1})}
function bang(p){if(G.fast)return;boom.position.set(p[0],p[1],p[2]);boom.intensity=S.flash?8:26}
function fxTick(dt){boom.intensity=Math.max(0,boom.intensity-dt*260);for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t-=dt;f.m.material.opacity=Math.max(0,f.t/f.d);if(f.t<=0){scene.remove(f.m);f.m.material.dispose();FX.splice(i,1)}}}
function dropGun(x,z){const j=NAV.snap(x,z),gx=j<0?x:j%NAV.NX*.5,gz=j<0?z:(j/NAV.NX|0)*.5,m=weaponModel('gun',k=>worldMat(k,FIN[0]));m.rotation.x=Math.PI/2;m.position.set(gx,.03,gz);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:L.glow,color:new THREE.Color(.5,1.2,2.6),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));s.position.set(gx,.5,gz);s.scale.setScalar(.9);scene.add(m,s);G.gun={x:gx,z:gz,m,s};if(P.alive&&P.role!='imp'&&!P.noGun)say('The gun is on the floor! Go and get it.',4.5)}

/* ---------- eliminations, and how a round ends ---------- */
function learn(b,o){if(b.sus===o)return;b.sus=o;b.lx=o.x;b.lz=o.z;if(o===P&&P.alive)say(`${b.nm} saw you! They will run and tell.`,3)}
function kill(v,k,how){if(!v.alive||G.over)return;v.alive=false;v.drawn=false;v.aimOn=false;v.path=null;v.v=0;play('hit',{pos:[v.x,1,v.z],g:1,ref:2});play('gasp',{pos:[v.x,1.4,v.z],g:.9,rate:.8,at:.04});play('thud',{pos:[v.x,.2,v.z],g:1,at:.45,ref:2});
 if(v.has=='gun'){v.has=null;dropGun(v.x,v.z)}
 if(k.role=='imp'){for(const o of G.ch)if(o.bot&&o.alive&&o!==k&&dist(o,k)<12&&sees(o,k))learn(o,k);if(k===P)G.kills++;else{k.cd=rand(6,11)/D().ag;k.tgt=null;k.holT=.8;const p=spot();goTo(k,p[0],p[1],true);k.st='leave';k.wait=rand(2,5)}}
 if(k===P&&how=='gun'){if(v.role=='imp')G.hero=1;else{P.noGun=true;const g=P.has;give(P,null);P.drawn=false;if(g)dropGun(P.x+fwd(P)[0]*.8,P.z+fwd(P)[1]*.8);say(`${v.nm} was innocent! You lost the gun.`,5)}}
 if(v===P){P.hid=null;mode='spec';G.spec=k.alive?k.id:1;$('spec').hidden=false;document.exitPointerLock?.();say(how=='gun'?`${k.nm} shot you.`:`${k.nm} was the imposter!`,5);P.shake=1;ui()}
 else if(!(k===P&&how=='gun'&&v.role!='imp')&&v.role!='imp')say(k===P?`${v.nm} is out.`:'Someone is out...',3);
 const imp=G.ch.find(c=>c.role=='imp');if(!imp.alive)finish('inn');else if(G.ch.every(c=>c===imp||!c.alive))finish('imp')}
function finish(w,why){if(G.over)return;G.over=true;G.win=w;G.endT=3;const mine=P.role=='imp'?'imp':'inn',won=G.won=w==mine;say(w=='imp'?'The imposter got everyone.':why=='time'?'Time is up. The innocents made it!':'The imposter is down!',4);snd.chasing(0);
 if(!G.fast){const n=won?[523,659,784,1047]:[392,330,262,196];n.forEach((f,i)=>snd.tone({t:won?.2:.3,f,g:.07,type:won?'triangle':'sawtooth',at:.3+i*(won?.14:.22)}))}}
function results(){const imp=G.ch.find(c=>c.role=='imp'),rows=[['Coins you collected',G.got]];if(G.won)rows.push(['Your side won',10]);if(P.role=='imp'&&G.kills)rows.push(['You got '+G.kills+(G.kills>1?' people':' person'),G.kills*2]);if(G.hero)rows.push(['You stopped the imposter',15]);if(P.alive&&P.role!='imp'&&G.win=='inn')rows.push(['You stayed alive',5]);
 const tot=rows.reduce((a,r)=>a+r[1],0);SAVE.coins+=tot;SAVE.rounds++;if(G.won)SAVE.wins++;save();
 $('et').textContent=G.won?'You win!':'You lose';$('et').className=G.won?'inn':'imp';$('ep').textContent=`The imposter was ${imp===P?'you':imp.nm}. `+(G.win=='imp'?'Nobody stopped the knife.':G.t>=G.len?'The innocents lasted the whole 3 minutes.':'The gun found the right person.');
 $('es').innerHTML=G.ch.map(c=>`<div class="stat"><span><i style="background:${COLORS[c.c]}"></i>${c.nm}</span><span><b class="${c.role}">${ROLE[c.role][0]}</b> ${c.alive?'':'<s>out</s>'}</span></div>`).join('')+rows.map(r=>`<div class="stat"><span>${r[0]}</span><span style="color:var(--gold)">+${r[1]}</span></div>`).join('');
 $('er').textContent=`+${tot} coins. You have ${SAVE.coins}.`;mode='menu';G.pm=null;ui('end');document.exitPointerLock?.()}
function sabotage(by){if(G.sabCd>0||G.over)return;G.black=11;G.sabCd=45;play('breaker',{g:1,wet:.4});say(by===P?'Lights out. They can only see a few steps.':'The lights went out!',3.5);if(P.role!='imp')P.light=true}

/* ---------- the computer players ---------- */
const roam=b=>{b.run=false;if(!b.path||b.pi>=b.path.length){if(b.wait>0)return;const p=spot();goTo(b,p[0],p[1],false);b.wait=rand(.6,3.5);b.st='roam'}};
function flee(b,s){let best=null,bd=-1e9;for(let i=0;i<7;i++){const p=spot(),d=Math.hypot(p[0]-s.x,p[1]-s.z)-Math.hypot(p[0]-b.x,p[1]-b.z)*.4;if(d>bd){bd=d;best=p}}b.st='flee';goTo(b,best[0],best[1],true)}
function think(b){
 for(const o of G.ch)if(o!==b&&o.alive&&o.drawn&&sees(b,o)){if(o.has=='knife'&&b.role!='imp'&&dist(b,o)<9)learn(b,o);if(o.has=='gun'&&b.role=='imp')b.knows=o}
 if(b.role=='imp')return impThink(b);if(b.has=='gun')return gunThink(b);
 const s=b.sus;if(s&&s.alive){
  for(const g of G.ch)if(g.bot&&g.alive&&g.has=='gun'&&g.sus!==s&&dist(b,g)<5&&NAV.los(b.x,b.z,g.x,g.z)){g.sus=s;g.lx=b.lx;g.lz=b.lz}                       // tell the sheriff
  if(!b.told&&P.alive&&P!==s&&dist(b,P)<5&&NAV.los(b.x,b.z,P.x,P.z)){b.told=1;say(`${b.nm}: "It is ${s.nm}! ${s.nm} has a knife!"`,5)}                    // tell you
  if(dist(b,s)<11&&sees(b,s)){b.lx=s.x;b.lz=s.z;if(b.st!='flee'||!b.path||b.pi>=b.path.length)flee(b,s);return}if(b.st=='flee'&&b.path&&b.pi<b.path.length)return}
 if(G.gun&&b.brave){if(b.st!='gun'||!b.path){b.st='gun';if(!goTo(b,G.gun.x,G.gun.z,true))b.brave=false}return}
 if(b.st=='gun'||b.st=='flee'){b.st='roam';b.path=null}roam(b)}
// whoever holds the gun: look for the suspect, aim for a moment, shoot. Further away and running targets are harder to hit.
function gunThink(b){const s=b.sus;if(!s||!s.alive){b.drawn=b.aimOn=false;b.aim=0;return roam(b)}const d=dist(b,s);
 if(d<18&&(sees(b,s)||(d<3&&!s.hid&&NAV.los(b.x,b.z,s.x,s.z)))){b.lx=s.x;b.lz=s.z;b.drawn=b.aimOn=true;b.path=null;b.st='aim';b.yawT=Math.atan2(-(s.x-b.x),-(s.z-b.z));b.aim+=.2;if(b.reload<=0&&b.aim>=b.react){b.reload=2.3;b.aim=0;
   const hit=Math.random()<clamp(.88-d*.045,.2,.84)*(s.v>2.6?.72:1)*(G.black>0?.6:1)*D().acc,f=fwd(b),from=[b.x+f[0]*.5,1.38,b.z+f[1]*.5];
   play('shot',{pos:from,g:1.2,ref:4,wet:.6});tracer(from,hit?[s.x,1.2,s.z]:[s.x+f[0]*3+rand(-.7,.7),rand(.6,2),s.z+f[1]*3+rand(-.7,.7)]);bang(from);if(hit)kill(s,b,'gun');else if(s===P)say('The sheriff is shooting at you! Run!',3)}return}
 b.aimOn=false;b.aim=Math.max(0,b.aim-.1);if(b.st!='hunt'||!b.path||b.pi>=b.path.length){if(b.st=='hunt'){const p=spot();b.lx=p[0];b.lz=p[1]}b.st='hunt';goTo(b,b.lx,b.lz,true)}}
// the imposter: walk around like everybody else, pick somebody with few people watching, get close, then pull the knife
function target(b){const A=G.ch.filter(o=>o.alive&&o!==b&&!o.hid),n=A.length;if(!n)return null;const W=n<=2?0:lerp(9,2.2,clamp(G.t/150,0,1))*D().care;let best=null,bs=1e9;
 for(const t of A){let w=0;for(const o of A)if(o!==t&&dist(o,t)<13&&NAV.los(o.x,o.z,t.x,t.z,true))w+=o===b.knows?2.5:1;const s=dist(b,t)+W*w-(t===b.knows?4:0)-(t.sus===b?5:0)+rand(0,3);if(s<bs){bs=s;best=t}}return bs<12+G.t*.12?best:null}
function impThink(b){if(b.holT>0&&(b.holT-=.2)<=0)b.drawn=false;
 // the gun is pointing at it: rush the sheriff if close, else get out of sight
 const k=b.knows;if(k&&k.alive&&k.has=='gun'&&k.sus===b&&k.aimOn){if(dist(b,k)<4.5){b.tgt=k;b.tgtT=2;b.cd=0}else{if(b.st!='flee'||!b.path||b.pi>=b.path.length)flee(b,k);b.drawn=false;return}}else if(b.st=='flee')b.st='roam';
 if(G.t<G.grace||b.cd>0)return roam(b);
 if(!b.sab&&G.t>35&&G.sabCd<=0&&Math.random()<.02*D().ag){b.sab=1;sabotage(b)}
 let t=b.tgt;if(!t||!t.alive||b.tgtT<=0||(t.hid&&!b.sawHide)){t=b.tgt=target(b);b.tgtT=7;b.sawHide=false;b.rp=0}if(!t){b.drawn=false;return roam(b)}
 const d=dist(b,t),vis=t.hid?b.sawHide:NAV.los(b.x,b.z,t.x,t.z,true);
 if(vis&&d<(b.drawn?6:3.2)){b.drawn=true;b.holT=0;b.run=true;b.st='kill';b.tgtT=3;b.path=t.hid?b.path:[[t.x,t.z]];b.pi=t.hid?b.pi:0;if(t.hid&&(!b.path||b.pi>=b.path.length))goTo(b,t.x,t.z,true);
  if(d<(t.hid?1.9:1.3)&&b.stabT<=0){b.stabT=STAB;b.stabDone=false;b.stabV=t;b.yawT=Math.atan2(-(t.x-b.x),-(t.z-b.z));play('swing',{pos:[b.x,1.3,b.z],g:.8})}}
 else{b.st='stalk';if(b.drawn&&d>7)b.drawn=false;if((b.rp-=.2)<=0||!b.path||b.pi>=b.path.length){b.rp=.8;goTo(b,t.x,t.z,b.drawn||G.t>120)}}}
function bot(b,dt){b.tk-=dt;b.cd-=dt;b.reload-=dt;b.tgtT-=dt;if(b.wait>0&&(!b.path||b.pi>=b.path.length))b.wait-=dt;
 if(b.stabT>0){b.stabT-=dt;b.stabU=clamp(1-b.stabT/STAB,0,1);if(b.stabT<STAB*.45&&!b.stabDone){b.stabDone=true;const t=b.stabV;if(t&&t.alive&&dist(b,t)<2)kill(t,b,'knife')}if(b.stabT<=0)b.stabU=0}
 if(!b.alive||G.over)return;if(b.tk<=0){b.tk=.2;think(b)}
 let sp=0;if(b.path&&b.pi<b.path.length&&b.stabT<=0){while(b.pi<b.path.length-1&&NAV.clear(b.x,b.z,b.path[b.pi+1][0],b.path[b.pi+1][1]))b.pi++;const q=b.path[b.pi],dx=q[0]-b.x,dz=q[1]-b.z,d=Math.hypot(dx,dz);if(d<.25)b.pi++;else{sp=b.run?3.45:1.75;const s=Math.min(d,sp*dt);b.x+=dx/d*s;b.z+=dz/d*s;b.yawT=Math.atan2(-dx,-dz)}}
 NAV.push(b,.27,false);for(const o of G.ch)if(o!==b&&o.alive&&!o.hid){const dx=b.x-o.x,dz=b.z-o.z,d=Math.hypot(dx,dz);if(d<.6&&d>.001){b.x+=dx/d*(.6-d)*.5;b.z+=dz/d*(.6-d)*.5}}
 b.v=sp;const a=b.yawT-b.yaw;b.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*9);
 b.stuck+=dt;if(b.stuck>1.5){if(sp>0&&Math.hypot(b.x-b.sx,b.z-b.sz)<.25){b.path=null;b.wait=0;b.tgtT=0}b.sx=b.x;b.sz=b.z;b.stuck=0}}

/* ---------- you ---------- */
const look=(dx,dy,k)=>{if(!P.alive)return;P.yaw-=dx*k*S.sens;P.pitch=clamp(P.pitch-dy*k*S.sens,-1.3,1.3)};
function movePlayer(dt){let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+touch.mx,mz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+touch.my,l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;l=1}
 if(P.hid){P.hideT=Math.min(1,P.hideT+dt*2.6);P.st=Math.min(100,P.st+dt*16);P.v=0;P.run=false;return}
 const want=(keys.ShiftLeft||keys.ShiftRight||touch.run)&&l>.3,run=want&&!P.out&&P.st>0;
 if(run){P.st-=dt*12;P.rest=0;if(P.st<=0){P.st=0;P.out=true;touch.run=false;$('bRun').classList.remove('on');snd.breath(.4)}}else{P.rest+=dt;if(P.rest>.8)P.st=Math.min(100,P.st+dt*(l>.1?14:20));if(P.out&&P.st>35)P.out=false}
 const sp=run?3.9:P.out?1.7:2.3,cy=Math.cos(P.yaw),sy=Math.sin(P.yaw),k=Math.min(1,dt*11);P.vx+=((mx*cy+mz*sy)*sp-P.vx)*k;P.vz+=((-mx*sy+mz*cy)*sp-P.vz)*k;P.x+=P.vx*dt;P.z+=P.vz*dt;NAV.push(P,.3,true);
 P.v=Math.hypot(P.vx,P.vz);P.run=run&&P.v>2.6;P.bob+=P.v*dt*2.5;P.step+=P.v*dt;if(P.step>(P.run?1.5:1.1)){P.step=0;snd.step(P.run)}}
// who is right in front of you, within reach
const front=(reach,cs)=>{let b=null,bd=reach;const f=fwd(P);for(const c of G.ch)if(c!==P&&c.alive){const dx=c.x-P.x,dz=c.z-P.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*f[0]+dz*f[1])/(d||1)>cs&&NAV.los(P.x,P.z,c.x,c.z)){bd=d;b=c}}return b};
const aimDir=()=>{const cp=Math.cos(P.pitch);return[-Math.sin(P.yaw)*cp,Math.sin(P.pitch),-Math.cos(P.yaw)*cp]};
// how far along a line you can go before a wall, a closed door, the floor or the ceiling
function wallAt(o,d,max){let t=0;for(;t<max;t+=.2){const x=o[0]+d[0]*t,y=o[1]+d[1]*t,z=o[2]+d[2]*t;if(y<.02||y>CEIL-.02||!NAV.los(o[0],o[2],x,z,true))break}return t}
function hitAt(o,d,c,r){const q=d[0]*d[0]+d[2]*d[2];if(q<1e-4)return null;const t=((c.x-o[0])*d[0]+(c.z-o[2])*d[2])/q;if(t<0)return null;const y=o[1]+d[1]*t;return Math.hypot(o[0]+d[0]*t-c.x,o[2]+d[2]*t-c.z)<r&&y>.05&&y<1.9?t:null}
function shoot(){P.reload=RELOAD;P.kick=1;P.mf=.06;P.cylA=(P.cylA||0)+Math.PI/3;P.shake=.35;play('shot',{g:1.1,wet:.5});const d=aimDir(),o=[cam.position.x,cam.position.y,cam.position.z];let bt=wallAt(o,d,40),best=null;
 for(const c of G.ch)if(c!==P&&c.alive){const t=hitAt(o,d,c,.34);if(t!=null&&t<bt){bt=t;best=c}}const r=[Math.cos(P.yaw),-Math.sin(P.yaw)],m=[o[0]+d[0]*.5+r[0]*.18,o[1]-.12,o[2]+d[2]*.5+r[1]*.18];tracer(m,[o[0]+d[0]*bt,o[1]+d[1]*bt,o[2]+d[2]*bt]);bang(m);if(best)kill(best,P,'gun')}
function attack(){if(mode!='play'||!P.alive||P.hid||!P.has||G.over)return;
 if(P.has=='knife'){if(G.kn||P.stabT>0)return;if(!P.drawn){P.drawn=true;play('shing',{g:.45,wet:.1})}P.stabT=STAB;P.stabDone=false;play('swing',{g:.8,wet:.1,pan:.2})}
 else{if(!P.drawn){P.drawn=true;P.reload=Math.max(P.reload,.4);play('cock',{g:.7,wet:.1});return}if(P.reload<=0)shoot()}}
function throwKnife(){if(mode!='play'||!P.alive||P.hid||P.has!='knife'||G.kn||P.stabT>0||G.over)return;P.drawn=true;P.dr=1;const d=aimDir(),m=weaponModel('knife',k=>worldMat(k,FIN[SAVE.fin]));m.quaternion.setFromUnitVectors(XA,tmp.set(...d));scene.add(m);G.kn={p:[cam.position.x+d[0]*.4,cam.position.y-.08,cam.position.z+d[2]*.4],d,m,t:0,stuck:false};play('swing',{g:.9,rate:1.3,wet:.1})}
function knife(dt){const k=G.kn;if(!k)return;if(k.stuck){if((k.t+=dt)>1.5){scene.remove(k.m);G.kn=null;if(P.alive)play('shing',{g:.35,wet:.1})}return}
 for(let s=Math.ceil(18*dt/.25),i=0;i<s&&!k.stuck;i++){const st=18*dt/s,n=[k.p[0]+k.d[0]*st,k.p[1]+k.d[1]*st,k.p[2]+k.d[2]*st];for(const c of G.ch)if(c!==P&&c.alive&&Math.hypot(c.x-n[0],c.z-n[2])<.4&&n[1]>.05&&n[1]<1.9){k.stuck=true;kill(c,P,'knife');break}
  if(!k.stuck&&(n[1]<.04||n[1]>CEIL-.04||!NAV.los(k.p[0],k.p[2],n[0],n[2],true))){k.stuck=true;play('tink',{pos:k.p,g:.8,rate:.7})}else k.p=n}k.m.position.set(...k.p)}
const holster=()=>{if(mode!='play'||!P.alive||!P.has||P.stabT>0)return;P.drawn=!P.drawn;play(P.has=='knife'?'cloth':'click',{g:.6,wet:.05})};
const togLight=()=>{if(mode!='play'||!P.alive||P.hid)return;P.light=!P.light;play('click',{g:.9,wet:.05})};
// hiding places: beds and lockers
let cur=null;
function findHide(){if(P.hid)return P.hid;let b=null,bd=1.6;const f=fwd(P);for(const h of L.hides){const dx=h.x-P.x,dz=h.z-P.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*f[0]+dz*f[1])/(d||1)>.2){bd=d;b=h}}return b}
function use(){if(mode!='play'||!P.alive||G.over)return;if(P.hid){const h=P.hid;P.x=P.px;P.z=P.pz;P.hid=null;P.y=1;play(h.kind=='bed'?'cloth':'locker',{g:.7,wet:.15});return}const h=cur;if(!h)return;
 for(const b of G.ch)if(b.bot&&b.alive&&b.role=='imp'&&b.tgt===P&&dist(b,P)<13&&NAV.los(b.x,b.z,P.x,P.z,true))b.sawHide=true;
 const f=[Math.sin(h.rot),Math.cos(h.rot)];P.px=P.x;P.pz=P.z;P.hid=h;P.hideT=0;P.drawn=false;P.vx=P.vz=0;if(h.kind=='bed'){const r=ROOMS[h.room],tx=r?r.cx:h.x,tz=r?r.cz:Math.floor(h.z/3)*3+1.5;P.yaw=Math.atan2(-(tx-h.x),-(tz-h.z));P.hidX=h.x;P.hidZ=h.z}else{P.yaw=Math.atan2(-f[0],-f[1]);P.hidX=h.x+f[0]*.34;P.hidZ=h.z+f[1]*.34}
 P.pitch=.05;P.x=h.x;P.z=h.z;play(h.kind=='bed'?'cloth':'locker',{g:.8,wet:.15});say(G.ch.some(b=>b.sawHide&&b.tgt===P)?'They saw you get in!':'Stay quiet.',2.5)}

/* ---------- one step of the game ---------- */
let hbT=0,roomT=0;
function sim(dt){if(!G.over){G.t+=dt;if(G.t>=G.len)finish('inn','time')}else if((G.endT-=dt)<=0)return results();
 G.sabCd-=dt;if(G.black>0&&(G.black-=dt)<=0){play('breaker',{g:.7,wet:.4});say('The lights are back.',2.5)}
 if(P.alive&&mode=='play'){movePlayer(dt);P.reload-=dt;P.kick=Math.max(0,P.kick-dt*5);if(P.stabT>0){P.stabT-=dt;P.stabU=clamp(1-P.stabT/STAB,0,1);if(!P.stabDone&&P.stabT<STAB*.6){P.stabDone=true;const t=front(1.8,.5);if(t){P.shake=.4;kill(t,P,'knife')}}}else P.stabU=0}
 for(const b of G.ch)if(b.bot&&(b.alive||b.stabT>0))bot(b,dt);
 for(const d of L.doors){let n=false;for(const c of G.ch)if(c.alive&&!c.hid&&Math.abs(c.x-d.x)<1.5&&Math.abs(c.z-d.z)<1.7){n=true;break}d.hold=n?.9:(d.hold||0)-dt;const t=d.hold>0?1:0;if(t!=d.target){d.target=t;if(Math.random()<.4&&Math.hypot(d.x-cam.position.x,d.z-cam.position.z)<14)play(t?'creak':'creakClose',{pos:[d.x,1.2,d.z],g:.4,wet:.4})}if(d.open!=t)L.setDoor(d,clamp(d.open+(t?dt*3.4:-dt*2),0,1))}
 knife(dt);fxTick(dt);
 // coins and the gun on the floor
 for(let i=G.coins.length-1;i>=0;i--){const k=G.coins[i];k.m.rotation.y=time*2.4+k.o;k.m.position.y=.5+.06*Math.sin(time*2.2+k.o);if(P.alive&&!P.hid&&Math.hypot(k.x-P.x,k.z-P.z)<.75){scene.remove(k.m);G.coins.splice(i,1);G.got++;play('coin',{g:.7,wet:.15})}}
 if(G.gun){const g=G.gun;g.s.position.y=.5+.08*Math.sin(time*3);g.m.rotation.z=time*1.2;for(const c of G.ch)if(c.alive&&c.role!='imp'&&!c.noGun&&!c.hid&&Math.hypot(c.x-g.x,c.z-g.z)<.9){scene.remove(g.m,g.s);G.gun=null;give(c,'gun');c.st='roam';play('cock',{pos:[c.x,1,c.z],g:.8});if(c===P){P.drawn=true;P.reload=.5;say('You have the gun! Find the imposter.',4.5)}break}}
 for(const c of G.ch){const me=c===P;c.person.hold(c.drawn&&!(me&&G.kn)?c.wm:null);if(c.person.update(dt,{x:c.x,z:c.z,yaw:c.yaw,pitch:me?P.pitch:0,hidden:me&&(mode=='play'||!!P.hid),dead:!c.alive,armed:c.drawn,aim:c.aimOn,stab:c.stabU},cam)&&!me&&!G.fast&&Math.hypot(c.x-cam.position.x,c.z-cam.position.z)<13)snd.play('step',{pos:[c.x,.1,c.z],g:c.run?.55:.28,rate:c.run?1.08:1,wet:.25})}
 // danger: a knife out near you, or the sheriff aiming at you
 let near=0;const imp=G.ch.find(c=>c.role=='imp');if(P.alive&&!G.over){if(imp!==P&&imp.alive&&imp.drawn){const d=dist(imp,P);if(d<9&&NAV.los(imp.x,imp.z,P.x,P.z))near=1-d/9}if(imp===P)for(const c of G.ch)if(c.bot&&c.alive&&c.aimOn&&c.sus===P)near=.7}
 G.near=lerp(G.near,near,Math.min(1,dt*4));snd.chasing(G.near>.25&&!G.fast?1:0);if((hbT-=dt*(1+G.near*1.6))<=0&&G.near>.15){hbT=.9;if(!G.fast)snd.heart(G.near)}
 if((roomT-=dt)<=0){roomT=.3;snd.room(zoneXZ(cam.position.x,cam.position.z)=='.',.25)}}
function lamps(dt){const dark=G&&G.black>0&&mode!='title';for(const f of L.fixtures){let v=1;if(f.type=='exit')v=.8;else if(f.type=='gen')v=.7+.3*Math.sin(time*3);else if(f.type=='tube'){const s=f.seed;if(dark||f.mode=='off')v=0;else if(f.mode=='dim')v=.3+.05*Math.sin(time*2+s);else if(f.mode=='flick'){const a=Math.sin(time*11+s)*Math.sin(time*5.3+s*2.1)+.6*Math.sin(time*27+s*3);v=S.flash?.75:Math.sin(time*.37+s)<-.55?.04:a>-.25?.95:.12}f.cur+=(v-f.cur)*Math.min(1,dt*22);v=f.cur}L.setLamp(f,v)}L.flushLamps()}
function hud(dt){const r=Math.max(0,G.len-G.t),n=G.ch.filter(c=>c.alive).length;$('ck').textContent=(r/60|0)+':'+String(Math.floor(r%60)).padStart(2,'0');$('al').textContent=n+' of 8 left';$('coinh').textContent='● '+G.got;
 if(sayT>0&&(sayT-=dt)<=0)$('say').style.opacity=0;if(G.cardT>0&&(G.cardT-=dt)<=0)$('card').hidden=true;else if(G.cardT<.5)$('card').style.opacity=0;
 const pl=mode=='play'&&P.alive;cur=pl?findHide():null;$('prompt').hidden=!cur;if(cur){const h=(touch.on?'':'<kbd>E</kbd>')+(P.hid?'Get out':'Hide');if($('prompt').dataset.h!=h){$('prompt').innerHTML=h;$('prompt').dataset.h=h}}$('bUse').hidden=!cur;$('bUse').textContent=P.hid?'Out':'Hide';$('bDraw').textContent=P.drawn?'Hide':'Draw';
 $('sta').style.opacity=pl&&P.st<99.5?1:pl?.25:0;$('sta').className=P.out?'out':'';$('stl').textContent=P.out?'Out of breath':'Stamina';$('sta').querySelector('i').style.transform=`scaleX(${P.st/100})`;$('dot').hidden=!pl;
 const w=!pl||!P.has?(pl?'E: hide · F: flashlight':''):P.has=='knife'?`<b>Knife</b> ${G.kn?'thrown':P.drawn?'out':'hidden'}<br>Click: stab · Right click: throw<br>Q: ${P.drawn?'hide':'draw'} · B: lights out${G.sabCd>0?' ('+Math.ceil(G.sabCd)+')':''}`:`<b>Revolver</b> ${!P.drawn?'hidden':P.reload>0?'reloading':'ready'}<br>Click: shoot · Q: ${P.drawn?'hide':'draw'}`;if($('wpn').dataset.h!=w){$('wpn').innerHTML=w;$('wpn').dataset.h=w}
 if(mode=='spec'){const c=G.ch[G.spec];$('spn').textContent=c?`Watching ${c.nm}`:''}}

/* ---------- camera and picture ---------- */
let baseFov=70,dyn=1,visT=0;
function nextSpec(){for(let i=1;i<=8;i++){const c=G.ch[(G.spec+i)%8];if(c.alive&&c!==P){G.spec=c.id;return}}}
function setCam(dt){let bx=0,by=0;const fp=mode=='play'&&P.alive||(mode=='menu'&&G&&G.pm=='play');
 if(fp){let x=P.x,z=P.z;if(P.hid){const k=P.hideT*P.hideT*(3-2*P.hideT);x=lerp(P.px,P.hidX,k);z=lerp(P.pz,P.hidZ,k);P.y=lerp(1.62,P.hid.y,k)}else P.y=lerp(P.y,1.62,Math.min(1,dt*7));
  const v=Math.min(1,P.v/2.3)*(P.hid?0:1),am=P.run?.05:.026;by=Math.sin(P.bob*2)*am*v;bx=Math.cos(P.bob)*am*.8*v;P.shake=Math.max(0,P.shake-dt*2);const s=P.shake*P.shake*(S.flash?.4:1),n=a=>(Math.sin(time*47+a*9)+Math.sin(time*71+a*17))*.5;
  cam.position.set(x+Math.cos(P.yaw)*bx,P.y+by+n(1)*s*.03,z-Math.sin(P.yaw)*bx);cam.rotation.set(P.pitch+n(2)*s*.04+P.kick*P.kick*.03,P.yaw+n(3)*s*.04,bx*.12,'YXZ');const fv=baseFov+(P.run?5:0);if(Math.abs(cam.fov-fv)>.05){cam.fov+=(fv-cam.fov)*Math.min(1,dt*4);cam.updateProjectionMatrix()}
  snd.listen(x,P.y,z,P.yaw)}
 else if(G){let c=G.ch[G.spec];if(!c||(!c.alive&&!G.over)){nextSpec();c=G.ch[G.spec]}const f=fwd(c);let d=2.8;for(;d>.5;d-=.3)if(NAV.los(c.x,c.z,c.x-f[0]*d,c.z-f[1]*d,true))break;tmp.set(c.x-f[0]*d,2.05,c.z-f[1]*d);if(G.specOn!==c.id){G.specOn=c.id;cam.position.copy(tmp)}else cam.position.lerp(tmp,Math.min(1,dt*5));cam.lookAt(c.x,1.35,c.z);snd.listen(cam.position.x,1.6,cam.position.z,c.yaw)}
 const on=fp&&P.light&&!P.hid;flash.intensity=lerp(flash.intensity,on?46:0,Math.min(1,dt*20));const cy=Math.cos(P.yaw),sy=Math.sin(P.yaw),cp=Math.cos(P.pitch);flash.position.set(cam.position.x+cy*.14,cam.position.y-.14,cam.position.z-sy*.14);flashT.position.set(flash.position.x-sy*cp*5,flash.position.y+Math.sin(P.pitch)*5+.1,flash.position.z-cy*cp*5);fill.position.copy(cam.position);fill.intensity=.26*S.bri;
 let lv=.2+(on?.25:0);for(const f of L.fixtures)if(f.type=='tube'&&f.cur>.05){const q=Math.hypot(f.x-cam.position.x,f.z-cam.position.z);if(q<5)lv+=f.cur*.5*(1-q/5)}viewU.value=lerp(viewU.value,Math.min(lv,1.15),.2);if(G)poseView(dt,bx,by);
 if((visT-=dt)<=0){visT=.1;const z=zoneXZ(cam.position.x,cam.position.z),see={};for(const d of L.doors){if(d.open<.01||see[d.room])continue;for(const o of[-.5,0,.5]){let ok=true;for(const w of L.walls)if(NAV.segBox(cam.position.x,cam.position.z,d.x+o,d.z,w,-.01)){ok=false;break}if(ok){see[d.room]=1;break}}}for(const id in ROOMS)L.chunks[id].visible=!fp||id==z||!!see[id]}}
function render(){const u=post.u;fadeV+=(fadeTo-fadeV)*.08;u.time.value=time;u.fade.value=fadeV;u.gain.value=S.bri;u.fear.value=G?G.near*.8:.12;u.shake.value=0;u.tired.value=G&&P.alive&&mode=='play'?clamp(1-P.st/40,0,1)*.7:0;u.slat.value=G&&P.hid&&P.hid.kind=='locker'?P.hideT:0;u.red.value=G&&!P.alive&&P.shake>0?.25*P.shake:0;R.shadowMap.needsUpdate=flash.intensity>.02;post.render(scene,cam)}
function resize(){const w=innerWidth,h=innerHeight,base=[.75,1.1,1.6][S.q],dpr=Math.min(devicePixelRatio||1,base)*dyn;R.setPixelRatio(1);R.setSize(Math.max(2,w*dpr|0),Math.max(2,h*dpr|0),false);post.size(R.domElement.width,R.domElement.height);cam.aspect=w/h;cam.fov=baseFov=w<h?82:70;cam.updateProjectionMatrix()}
function applyQ(){post.setMSAA(S.q==2&&!coarse);const sz=[768,1024,coarse?1024:2048][S.q];if(flash.shadow.mapSize.x!=sz){flash.shadow.mapSize.setScalar(sz);flash.shadow.map?.dispose();flash.shadow.map=null}dyn=1;resize()}
let sdt=.016,ft=0,fn=0,good=0,skipW=1;
function frame(now){requestAnimationFrame(frame);const raw=Math.min(.05,(now-last)/1000||.016);last=now;if(document.hidden)return;sdt+=(raw-sdt)*.35;time+=sdt;U.uTime.value=time;
 if(mode=='title'){lamps(sdt);TP.forEach((p,i)=>p.update(sdt,{x:23.7,z:15.3+i*.6,yaw:Math.PI/2+(i-2)*.07,pitch:0,armed:i==1||i==3,tag:false},cam))}
 else if(G&&(mode=='play'||mode=='spec')){sim(sdt);if(G&&mode!='menu'){lamps(sdt);hud(sdt)}}
 setCam(sdt);render();
 // keep it smooth: shrink the picture a little when frames get slow, grow it back when there is room
 if(mode=='play'){ft+=raw;fn++;if(ft>1.5){const f=fn/ft;ft=fn=0;if(skipW)skipW=0;else if(f<45&&dyn>.5){dyn=Math.max(.5,dyn*(f<30?.75:.87));good=0;skipW=1;resize()}else if(f>57&&dyn<1&&++good>3){dyn=Math.min(1,dyn*1.1);good=0;skipW=1;resize()}else if(f<57)good=0}}}

/* ---------- screens and buttons ---------- */
const scr=['title','shop','how','opts','pause','end','load'];let backTo='title';
function ui(open){for(const s of scr)$(s).hidden=s!=open;$('hud').hidden=!(G&&(mode=='play'||mode=='spec'));document.body.classList.toggle('t',touch.on)}
function open_(s){if(mode=='play'||mode=='spec')G.pm=mode;mode='menu';ui(s);document.exitPointerLock?.();for(const k in keys)keys[k]=false;touch.mx=touch.my=0}
function close_(){mode=G&&G.pm||'play';ui();if(mode=='play')lock();last=performance.now();snd.c?.resume?.()}
const pause=()=>{if(mode!='play'&&mode!='spec')return;$('pq').textContent=`You are ${ROLE[P.role][0].toLowerCase()==='innocent'?'an innocent':'the '+ROLE[P.role][0].toLowerCase()}. ${ROLE[P.role][1]}`;open_('pause');snd.c?.suspend?.()};
function lock(){if(touch.on)return;try{const p=$('c').requestPointerLock?.();p?.catch?.(()=>{})}catch{}}
const TP=[];
function toTitle(){clearRound();if(vm){cam.remove(vm);vm=null}mode='title';snd.chasing(0);snd.c?.resume?.();for(const f of L.fixtures)if(f.type=='tube')f.mode=f.zone=='.'&&Math.abs(f.z-16.5)<.1?(Math.abs(f.x-22.5)<.1?'flick':Math.abs(f.x-28.5)<.1?'dim':'off'):'off';for(const d of L.doors)L.setDoor(d,d.id%5==0?.6:0);
 for(const p of TP)p.root.visible=p.sh.visible=true;cam.position.set(20.3,1.5,16.2);cam.rotation.set(-.02,-Math.PI/2+.2,0,'YXZ');cam.fov=baseFov;cam.updateProjectionMatrix();flash.intensity=0;$('tstat').textContent=`Coins: ${SAVE.coins}. Rounds: ${SAVE.rounds}. Wins: ${SAVE.wins}. Your coins and weapons are saved on this device.`;ui('title');fadeV=0;fadeTo=1}
function drawShop(){$('shc').textContent=`● ${SAVE.coins} coins`;const css=c=>`rgb(${c.map(v=>Math.round(clamp(v,0,1)*255)).join(',')})`;
 $('fins').innerHTML=FIN.map((f,i)=>{const own=SAVE.own.includes(i),on=SAVE.fin==i;return`<div class="fin"><i style="background:${f.chroma?'linear-gradient(90deg,#f55,#fd5,#5f8,#5cf,#b6f)':`linear-gradient(90deg,${css(f.c)},${css(f.g)})`}"></i><span>${f.n}${own?'':` · ${f.cost} coins`}</span><button data-f="${i}" ${on||(!own&&SAVE.coins<f.cost)?'disabled':''}>${on?'In use':own?'Use':'Buy'}</button></div>`}).join('')}
function wire(){const c=(i,f)=>$(i).addEventListener('click',f);
 c('go',()=>{snd.start();newRound()});c('again',()=>newRound());c('etitle',toTitle);c('res',close_);c('quit',()=>{snd.c?.resume?.();toTitle()});c('bPause',pause);c('spNext',()=>nextSpec());
 c('spSkip',()=>{G.fast=true;snd.volume(0);for(let i=0;i<9000&&G&&mode=='spec';i++)sim(.05);setTimeout(()=>snd.volume(S.vol),1500)});
 const sub=(b,s,f)=>c(b,()=>{backTo=scr.find(x=>!$(x).hidden);f?.();ui(s)});sub('opt0','opts');sub('opt1','opts');sub('how0','how');sub('how1','how');sub('shop0','shop',drawShop);document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>{if(backTo=='title')$('tstat').textContent=`Coins: ${SAVE.coins}. Rounds: ${SAVE.rounds}. Wins: ${SAVE.wins}. Your coins and weapons are saved on this device.`;ui(backTo)}));
 $('fins').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.f,f=FIN[i];if(!SAVE.own.includes(i)){if(SAVE.coins<f.cost)return;SAVE.coins-=f.cost;SAVE.own.push(i);snd.start();snd.play('coin',{g:.7})}SAVE.fin=i;save();drawShop();dressTitle()});
 const seg=(id,k,f)=>{const up=()=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+Object.values(b.dataset)[0]==S[k]));$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S[k]=+Object.values(b.dataset)[0];up();saveS();f?.()});up()};seg('diff','diff');seg('rolesel','role');seg('qual','q',applyQ);
 for(const[i,k]of[['sVol','vol'],['sSens','sens'],['sBri','bri']]){$(i).value=S[k];$(i).addEventListener('input',e=>{S[k]=+e.target.value;saveS();if(k=='vol')snd.volume(S.vol)})}$('sFlash').checked=S.flash;$('sFlash').addEventListener('change',e=>{S.flash=e.target.checked;saveS()});
 $('keys').innerHTML=touch.on?'<p>Left thumb: move. Right thumb: look around.<br>The round buttons run, hide, and use your weapon.</p>':'<p>W A S D: walk. Mouse: look. Shift: run.<br>Left click: stab or shoot. Right click: throw the knife.<br>Q: hide or draw your weapon. B: lights out (imposter).<br>E: hide. F: flashlight. Esc: pause.</p>';
 addEventListener('keydown',e=>{if(mode!='play'&&mode!='spec')return;if(/^(Arrow|Space|Tab)/.test(e.code))e.preventDefault();if(e.repeat)return;keys[e.code]=true;if(e.code=='Escape'||e.code=='KeyP')return pause();if(mode!='play')return;if(e.code=='KeyE')use();if(e.code=='KeyF')togLight();if(e.code=='KeyQ')holster();if(e.code=='KeyG')throwKnife();if(e.code=='KeyB'&&P.role=='imp'&&P.alive)sabotage(P);if(e.code=='Space')attack()});
 addEventListener('keyup',e=>{keys[e.code]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
 const cv=$('c');let drag=null,hadLock=false;addEventListener('mousemove',e=>{if(document.pointerLockElement==cv&&mode=='play')look(e.movementX,e.movementY,.0022)});document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement==cv)hadLock=true;else if(hadLock&&mode=='play'){hadLock=false;pause()}else hadLock=false});
 cv.addEventListener('pointerdown',e=>{if(mode!='play')return;if(e.pointerType=='mouse'){if(document.pointerLockElement!=cv){lock();drag=[e.clientX,e.clientY]}else if(e.button==0)attack();else if(e.button==2)throwKnife();return}if(!touch.on){touch.on=true;ui();hudKeys()}cv.setPointerCapture?.(e.pointerId);if(e.clientX<innerWidth*.45&&touch.id===null){touch.id=e.pointerId;touch.ox=e.clientX;touch.oy=e.clientY}else touch.look={id:e.pointerId,x:e.clientX,y:e.clientY}});
 addEventListener('pointermove',e=>{if(drag&&e.pointerType=='mouse'&&document.pointerLockElement!=cv){look(e.clientX-drag[0],e.clientY-drag[1],.005);drag=[e.clientX,e.clientY]}if(e.pointerId===touch.id){let x=(e.clientX-touch.ox)/48,y=(e.clientY-touch.oy)/48;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}touch.mx=x;touch.my=y;$('stick').firstChild.style.transform=`translate(${x*36}px,${y*36}px)`}else if(touch.look&&e.pointerId==touch.look.id){look(e.clientX-touch.look.x,e.clientY-touch.look.y,.0062);touch.look.x=e.clientX;touch.look.y=e.clientY}});
 const up=e=>{drag=null;if(e.pointerId===touch.id){touch.id=null;touch.mx=touch.my=0;$('stick').firstChild.style.transform=''}if(touch.look&&e.pointerId==touch.look.id)touch.look=null};addEventListener('pointerup',up);addEventListener('pointercancel',up);
 const tb=(i,f)=>$(i).addEventListener('pointerdown',e=>{e.preventDefault();f()});tb('bHit',attack);tb('bThrow',throwKnife);tb('bDraw',holster);tb('bUse',use);tb('bLight',togLight);tb('bSab',()=>{if(P.alive)sabotage(P)});tb('bRun',()=>{if(P.out)return;touch.run=!touch.run;$('bRun').classList.toggle('on',touch.run)});
 cv.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();snd.c?.suspend?.()}else if(mode=='title')snd.c?.resume?.()});addEventListener('resize',resize);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('The 3D picture stopped. Reload the page. Your coins are saved.')})}
// the people on the title screen, one with the knife and one with the gun, in the finish you picked
function dressTitle(){for(const[i,t]of[[1,'knife'],[3,'gun']]){const w=weaponModel(t,k=>worldMat(k,FIN[SAVE.fin]));w.position.copy(w.userData.grip).multiplyScalar(-1);TP[i].hold(w)}}

async function boot(){const bar=async p=>{$('lb').style.width=p*100+'%';await new Promise(r=>setTimeout(r,16))};await bar(.05);
 try{R=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'})}catch{$('lt').textContent='This device cannot show 3D games. Try another browser or a newer phone.';return}
 R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;await document.fonts?.load?.('800 40px "Barlow Condensed"').catch(()=>{});
 T=await makeTextures(S.q>1&&!coarse,Math.min(coarse?4:8,R.capabilities.getMaxAnisotropy()),p=>bar(.05+p*.6));const F=FLOORS[1];
 scene=new THREE.Scene();scene.background=new THREE.Color('#020304');scene.fog=new THREE.FogExp2(F.look.fog,.03);cam=new THREE.PerspectiveCamera(70,1,.03,60);scene.add(cam);L=buildLevel(scene,T,!coarse);NAV=makeNav(L);U.uAmb.value.setRGB(...F.look.amb);await bar(.7);await snd.prep(p=>bar(.7+p*.2));
 flash=new THREE.SpotLight('#fff1d8',0,30,.58,.55,1.3);flash.castShadow=true;flash.shadow.mapSize.setScalar(1024);flash.shadow.camera.near=.12;flash.shadow.camera.far=22;flash.shadow.bias=-.0006;flash.shadow.normalBias=.02;flash.shadow.radius=3;flash.map=cookieTexture();flashT=flash.target;scene.add(flash,flashT);fill=new THREE.PointLight('#8fa8b8',.3,6,1.5);boom=new THREE.PointLight('#ffb866',0,9,1.6);scene.add(fill,boom);
 trG=new THREE.BoxGeometry(.012,.012,1);coinG=new THREE.CylinderGeometry(.12,.12,.02,22).rotateX(Math.PI/2);coinG2=new THREE.CylinderGeometry(.082,.082,.026,18).rotateX(Math.PI/2);coinM=new THREE.MeshBasicMaterial({color:new THREE.Color(1,.6,.07)});coinM2=new THREE.MeshBasicMaterial({color:new THREE.Color(.62,.3,.03)});
 for(let i=0;i<5;i++)TP.push(new Person(scene,'',[5,2,0,1,4][i],L.glow));dressTitle();
 post=new Post(R);applyQ();wire();toTitle();await bar(.95);for(const id in ROOMS)L.chunks[id].visible=true;lamps(.016);R.compile(scene,cam);setCam(.016);render();
 await bar(1);last=performance.now();$('load').hidden=true;requestAnimationFrame(frame);
 window.__iw={get G(){return G},P,S,SAVE,NAV,get L(){return L},cam,keys,newRound,sim,kill,attack,throwKnife,use,sabotage,holster,results,toTitle,sees,get mode(){return mode},snd,FIN}}
boot().catch(e=>{console.error(e);$('lt').textContent='The game could not load. Reload the page to try again.';toast('Loading failed. Reload the page.')});
