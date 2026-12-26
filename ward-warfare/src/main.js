// Ward Warfare: a first-person shooter in the clinic. Two teams of four (or everyone for themselves),
// computer players, money for every kill, an armory to spend it in, bombs to throw and crates to hide behind.
import * as THREE from 'three';
import {makeTextures,cookieTexture} from './textures.js';
import {buildLevel,U,ROOMS,zoneXZ,CEIL,lit} from './level.js';
import {FLOORS} from './floors.js';
import {Post} from './post.js';
import {Sound} from './audio.js';
import {Soldier,TEAMS,loadPeople,cast} from './soldier.js';
import {weaponModel,viewMat,worldMat,FIN} from './arms.js';
import {makeNav} from './nav.js';
import {Parts,Marks,flashTexture} from './fx.js';
const $=i=>document.getElementById(i),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],V=(x,y,z)=>new THREE.Vector3(x,y,z);
let toastT;const toast=m=>{$('toast').textContent=m;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,6000)};
addEventListener('error',e=>{if(e.message)toast('Something went wrong. Reload the page to try again.')});addEventListener('unhandledrejection',()=>{});
const store={get(k,d){try{return JSON.parse(localStorage.getItem('imposterward.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('imposterward.'+k,JSON.stringify(v))}catch{}}};
const coarse=matchMedia('(pointer:coarse)').matches;
const S=Object.assign({vol:.8,sens:1,bri:1.25,flash:matchMedia('(prefers-reduced-motion:reduce)').matches,q:coarse?1:2,diff:1,mode:0,assist:true,blood:true},store.get('set',{})),saveS=()=>store.set('set',S);
// what you keep between matches: money (coins), guns, finishes
const SAVE=Object.assign({coins:0,wins:0,rounds:0,kills:0,own:[0],fin:0,guns:['revolver'],pri:'revolver',side:'revolver'},store.get('save',{})),save=()=>store.set('save',SAVE);if(!FIN[SAVE.fin])SAVE.fin=0;

/* ---------- easy things to change ---------- */
const LEN=300,LIMIT=[30,20],RESPAWN=3;        // seconds in a match; kills to win (team, free-for-all); seconds before you are back
const PAY={kill:100,head:50,knife:50,win:300,play:50},ARMOR=300;
const BOMBS=2,BOMB_MAX=4,BOMB_COST=200,BLAST=6,FUSE=2.4;   // bombs you start each life with, the most you can carry, price of 2 more, how far a blast reaches (m), seconds before it goes off
// dmg per bullet, rate = seconds between shots, mag = bullets, rel = reload seconds, sp / ads = how wide the shots spread from the hip / aiming,
// kick = recoil, fov = zoom when aiming (smaller is closer), pel = pellets per shot, snd = [sound, pitch, loudness].
// short = a sidearm. scope = you look through a scope. bolt = you work a bolt after every shot. heavy = you walk slower.
// rocket = it fires a rocket. nobot = the computer players never carry it.
const WPN={
 revolver:{n:'Sheriff .357',cost:0,dmg:52,rate:.34,auto:0,mag:6,rel:1.8,sp:.02,ads:.003,kick:1.25,fov:58,pel:1,snd:['shot',1,1],short:1,info:'Sidearm. Two hits. Slow to fire.'},
 pistol:{n:'Hawk 9',cost:300,dmg:30,rate:.12,auto:0,mag:14,rel:1.3,sp:.024,ads:.006,kick:.62,fov:60,pel:1,snd:['pop',1.5,.85],short:1,info:'Sidearm. Shoots as fast as you can press.'},
 smg:{n:'Viper SMG',cost:600,dmg:17,rate:.068,auto:1,mag:32,rel:1.6,sp:.036,ads:.014,kick:.32,fov:60,pel:1,snd:['pop',1.25,.8],info:'Very fast. Best up close.'},
 shotgun:{n:'Bulldog 12',cost:900,dmg:15,rate:.8,auto:0,mag:6,rel:2.4,sp:.075,ads:.055,kick:1.7,fov:62,pel:8,snd:['shot',.72,1.25],info:'One blast up close.'},
 dmr:{n:'Marksman',cost:1100,dmg:56,rate:.24,auto:0,mag:12,rel:2.1,sp:.032,ads:.0012,kick:1,fov:30,pel:1,snd:['shot',1.22,.95],scope:1,info:'Two hits at any range. Has a scope.'},
 ar:{n:'Ranger AR',cost:1400,dmg:27,rate:.098,auto:1,mag:30,rel:2,sp:.028,ads:.004,kick:.5,fov:50,pel:1,snd:['pop',1,1],info:'Strong and accurate at any range.'},
 sniper:{n:'Longshot',cost:1800,dmg:130,rate:1.2,auto:0,mag:5,rel:2.8,sp:.07,ads:.0003,kick:2.3,fov:15,pel:1,snd:['shot',.62,1.4],scope:2,bolt:1,nobot:1,info:'One hit. Big scope. Slow to fire.'},
 lmg:{n:'Mauler LMG',cost:2200,dmg:25,rate:.082,auto:1,mag:80,rel:3.6,sp:.042,ads:.009,kick:.44,fov:54,pel:1,snd:['pop',.82,1.05],heavy:1,info:'80 bullets before you reload. Heavy.'},
 rocket:{n:'Thumper',cost:3000,dmg:0,rate:.5,auto:0,mag:1,rel:3,sp:.012,ads:.004,kick:2.6,fov:58,pel:1,snd:['boom',1.9,.5],rocket:1,heavy:1,nobot:1,info:'Fires a rocket that blows up. One at a time.'}};
const BOTGUNS=['smg','smg','ar','ar','shotgun','revolver','pistol','dmr','lmg'];   // what the computer players carry
// You carry a sidearm and, once you have bought one, a main gun.
SAVE.guns=SAVE.guns.filter(k=>WPN[k]);if(!SAVE.guns.includes('revolver'))SAVE.guns.unshift('revolver');
const sideOf=()=>SAVE.guns.includes(SAVE.side)&&WPN[SAVE.side].short?SAVE.side:'revolver',priOf=()=>SAVE.guns.includes(SAVE.pri)&&!WPN[SAVE.pri].short?SAVE.pri:null;
const TAC=2.4;                               // seconds of the fast "tactical" sprint before it runs out
const BOX_MAX=4,BOX_PAY=[50,50,100,100,100,150,150,250],BOX_GOLD=500;   // money boxes: how many at once, what one can hold, what a gold one holds
const NAMES=['Mia','Leo','Zoe','Max','Ava','Kai','Noa','Eli','Ivy','Sam','Ben','Lia','Tom','Nia'],GIRLS=['Mia','Zoe','Ava','Noa','Ivy','Lia','Nia'];
// acc: how well the bots shoot. react: seconds before their first shot. bomb: how often they throw one when you hide. dodge: how often they run from yours.
const DIFF=[{acc:.4,react:.85,bomb:0,dodge:.2},{acc:.62,react:.55,bomb:.3,dodge:.5},{acc:.92,react:.32,bomb:.55,dodge:.85}],D=()=>DIFF[S.diff];

const snd=new Sound();snd.vol=S.vol;
let R,scene,cam,post,L,T,NAV,REACH,PT,MK,flash,fill,boom,G=null,mode='load',time=0,last=0,fadeV=0,fadeTo=1;
const keys={},touch={on:coarse,id:null,mx:0,my:0,look:null},viewU={value:.5};
const P={id:0,nm:'You',bot:false,team:0,x:0,z:0,yaw:0,pitch:0,kills:0,deaths:0};
// You always look through your own eyes. (Version 1.4 also had a camera behind the soldier. That code is still here, switched off: third() says no.)
const third=()=>false,fwd=a=>[-Math.sin(a.yaw),-Math.cos(a.yaw)],dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),money=n=>'$'+n.toLocaleString('en-US');
let sayT=0,popT=0;const say=(t,d=3)=>{$('say').textContent=t;$('say').style.opacity=1;sayT=d},pop=t=>{$('pop').textContent=t;$('pop').style.opacity=1;popT=1.6};
const play=(n,o)=>snd.play(n,o);

/* ---------- seeing and finding the way ---------- */
function sees(a,b){if(a===b||!b.alive)return false;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>34)return false;if(d>2.5){const f=fwd(a);if((dx*f[0]+dz*f[1])/d<.1)return false}return NAV.los(a.x,a.z,b.x,b.z,true)}
const free=(x,z)=>{if(!(x>0&&z>0&&x<45&&z<33))return false;const i=Math.round(z*2)*NAV.NX+Math.round(x*2);return!NAV.blocked[i]&&!!REACH[i]&&zoneXZ(x,z)!=' '};
const spot=()=>{for(let i=0;i<40;i++){const x=Math.round(rand(1,44)*2)/2,z=Math.round(rand(1,32)*2)/2;if(free(x,z))return[x,z]}return[22.5,16.5]};
const nearSpot=(x,z,r)=>{for(let i=0;i<12;i++){const a=Math.round((x+rand(-r,r))*2)/2,b=Math.round((z+rand(-r,r))*2)/2;if(free(a,b))return[a,b]}return spot()};
const goTo=(b,x,z,run)=>{b.path=NAV.findPath(b.x,b.z,x,z);b.pi=0;b.run=run;return!!b.path};

/* ---------- a match ---------- */
const wm=c=>{const t=c.wpn;c.wms=c.wms||{};return c.wms[t]||(c.wms[t]=weaponModel(t,k=>worldMat(k,FIN[c===P?SAVE.fin:c.fin])))};
function spawn(c){let best=spot(),bs=-1;for(let i=0;i<12;i++){const p=spot();let m=60;for(const o of G.ch)if(o.alive&&o.team!==c.team)m=Math.min(m,Math.hypot(o.x-p[0],o.z-p[1])-(NAV.los(o.x,o.z,p[0],p[1],true)?8:0));if(m>bs){bs=m;best=p}}
 Object.assign(c,{x:best[0],z:best[1],sx:best[0],sz:best[1],alive:true,hp:100,armor:0,h:0,dead:null,reload:0,kick:0,streak:0,crouch:false,slide:false,sprint:false,aim:false,lastHit:-9,hitBy:null,pitch:0,v:0,vx:0,vz:0,slideT:0,fl:0,fs:1});if(c.drop){scene.remove(c.drop.w);c.drop=null}c.yaw=c.yawT=Math.atan2(-(22.5-c.x),-(16.5-c.z));
 if(c.bot){c.wpn=pick(BOTGUNS);Object.assign(c,{path:null,st:'roam',tgt:null,tk:rand(0,.15),burst:0,pause:0,fireT:0,aimT:0,strT:0,str:0,stuck:0,pitchT:0,bombs:1,hold:null,holdT:0,cov:false,pushT:0,blk:0,fleeT:0})}
 else{c.wpn=priOf()||sideOf();c.am={};Object.assign(c,{camD:0,camDs:0,sx:c.x,sy:1.62,sz:c.z,vy:0,eye:1.62,vault:null,tac:TAC,tacOn:true,tacK:0,dive:0,diveT:0,jbuf:0,ssp:0,mzIn:0,ws:[0,0,0,0,0,0],kz:0,punch:0,ads:0,cool:0,bloom:0,rc:0,rcy:0,swapT:0,melee:0,shake:0,bob:0,step:0,spr:0,air:0,trig:false,adsOn:false,lkx:0,lky:0,swx:0,swy:0,pump:0,mf:0,land:0,roll:0,thr:0,bombs:BOMBS,snapT:0,asF:1,asT:null});$('dead').hidden=true;setView()}
 c.ammo=WPN[c.wpn].mag;if(c===P)hudAmmo()}
function clearMatch(){if(!G)return;for(const c of G.ch){c.soldier.dispose();if(c.drop){scene.remove(c.drop.w);c.drop=null}c.wms=null}for(const r of ROCKETS){scene.remove(r.m);r.l.material.dispose()}ROCKETS.length=0;for(const b of BOXES)dropBox(b);BOXES.length=0;for(const f of FX)scene.remove(f.m);FX.length=0;for(const g of NADES){scene.remove(g.m);g.l.material.dispose()}NADES.length=0;PT.clear();MK.clear();G=null}
function newMatch(){clearMatch();for(const p of TP)p.root.visible=p.sh.visible=false;const names=NAMES.slice().sort(()=>Math.random()-.5),ch=[P],ffa=S.mode==1;Object.assign(P,{team:0,kills:0,deaths:0,alive:false,fin:SAVE.fin});
 for(let i=1;i<8;i++)ch.push({id:i,nm:names[i],bot:true,team:ffa?i:i<4?0:1,kills:0,deaths:0,alive:false,fin:Math.random()<.6?0:1+(Math.random()*4|0),react:rand(.8,1.25)*D().react});
 G={t:0,len:LEN,limit:LIMIT[S.mode],ch,score:[0,0],over:false,earn:0,box:0,boxT:5,feed:[],hurt:0,nadeT:10,spl:[0,0,0],wf:0};
 {const free=cast().map((p,i)=>i).sort(()=>Math.random()-.5);for(const c of ch){let k=free.findIndex(i=>(cast()[i].sex=='f')==GIRLS.includes(c.nm));if(k<0)k=0;c.soldier=new Soldier(scene,ffa?(c===P?0:1):c.team,c.nm,L.glow,free.splice(k,1)[0])}}   // everybody in a match has a different face
 for(const c of ch)spawn(c);
 for(const f of L.fixtures)if(f.type=='tube'){const r=Math.random();f.mode=r<.08?'flick':r<.14?'dim':'on'}for(const d of L.doors){d.hold=0;d.target=0;L.setDoor(d,0)}
 $('feed').innerHTML='';mode='play';ui();fadeV=0;fadeTo=1;say(ffa?'Free-for-all. First to '+G.limit+'.':'Team Deathmatch. First team to '+G.limit+'.',3.5);play('stinger',{g:.4});lock()}

/* ---------- the weapon in your hands ---------- */
let vm=null,vmod=null,mfl=null,kvm=null,flashT=null,adsP=V(0,0,0);
function setView(){if(vm)cam.remove(vm);const fin=FIN[SAVE.fin],t=P.wpn,W=WPN[t];vmod=weaponModel(t,k=>viewMat(k,fin,viewU));vmod.rotation.y=Math.PI/2;vm=new THREE.Group();const u=vmod.userData,pt=p=>V(p.z,p.y,-p.x),h=pt(u.grip),glove=viewMat(8,fin,viewU,[.04,.04,.045]),slv=viewMat(9,fin,viewU,[.36,.15,.055]);
 const part=(geo,m,x,y,z)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);vm.add(q);return q},cap=(r,l,ax)=>{const g=new THREE.CapsuleGeometry(r,l,4,10);return ax=='x'?g.rotateZ(Math.PI/2):ax=='z'?g.rotateX(Math.PI/2):g},ball=(a,b,c)=>new THREE.SphereGeometry(1,16,12).scale(a,b,c);
 const arm=(x,y,z,to)=>{const a=part(new THREE.CapsuleGeometry(.04,to.length(),4,14),slv,x+to.x/2,y+to.y/2,z+to.z/2);a.quaternion.setFromUnitVectors(V(0,1,0),to.clone().normalize());part(new THREE.CylinderGeometry(.043,.043,.03,14),glove,x+to.x*.08,y+to.y*.08,z+to.z*.08).quaternion.copy(a.quaternion)};
 // right hand: palm behind the grip, three fingers round it, one along the trigger, thumb on the near side
 part(ball(.025,.037,.027),glove,h.x+.002,h.y-.012,h.z+.02);for(let i=0;i<3;i++)part(cap(.0088-i*.0005,.03,'x'),glove,h.x+.001,h.y-.002-i*.0175,h.z-.019);part(cap(.008,.034,'z'),glove,h.x+.017,h.y+.022,h.z-.03);part(cap(.0086,.03,'z'),glove,h.x-.018,h.y+.02,h.z-.004);arm(h.x+.006,h.y-.02,h.z+.04,V(.1,-.18,.34));
 // left hand: under the front of a long gun, or wrapped over the right hand on the revolver
 if(u.fore){const l=pt(u.fore);part(ball(.027,.02,.042),glove,l.x,l.y-.03,l.z);for(let i=0;i<4;i++)part(cap(.0088,.026,'y'),glove,l.x-.026,l.y-.008,l.z-.03+i*.019);part(cap(.0086,.03,'z'),glove,l.x+.026,l.y-.004,l.z-.004);arm(l.x-.006,l.y-.04,l.z+.02,V(-.2,-.2,.3))}
 else{part(ball(.03,.03,.034),glove,h.x-.012,h.y-.036,h.z+.004);for(let i=0;i<3;i++)part(cap(.0085,.034,'x'),glove,h.x-.004,h.y-.012-i*.017,h.z-.03);arm(h.x-.02,h.y-.05,h.z+.03,V(-.22,-.15,.3))}
 const m=u.muzzle;mfl=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:new THREE.Color(9,6.4,3),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false}));mfl.position.set(m.z,m.y,-m.x-.04);mfl.visible=false;vm.add(mfl);
 const sc=W.short?1.3:.92,s=u.sight;vm.add(vmod);vm.scale.setScalar(sc);adsP.set(0,-s.y*sc,-.2+s.x*sc);vm.visible=false;cam.add(vm);
 if(!kvm){kvm=new THREE.Group();const k=weaponModel('knife',q=>viewMat(q,fin,viewU));k.rotation.y=Math.PI/2;kvm.add(k);const f=new THREE.Mesh(ball(.03,.036,.05),glove);f.position.set(0,-.004,.055);kvm.add(f);kvm.visible=false;cam.add(kvm)}hudAmmo()}
function poseView(dt,bx,by){if(!vm)return;const W=WPN[P.wpn],u=vmod.userData,nar=cam.aspect<1?.1:.17,a=P.ads,on=P.alive&&mode!='title';const tp=third()&&P.camD>.75;vm.visible=on&&!tp&&!(W.scope&&a>.92);if(!on){kvm.visible=false;return}   // with the camera behind you, you see your whole soldier instead
 // the weapon lags a little behind your aim, and sways as you walk
 P.swx+=(clamp(P.lkx*.0005,-.03,.03)-P.swx)*Math.min(1,dt*9);P.swy+=(clamp(P.lky*.0005,-.03,.03)-P.swy)*Math.min(1,dt*9);P.lkx*=Math.max(0,1-dt*14);P.lky*=Math.max(0,1-dt*14);
 // it has weight: it trails when you step sideways, rises and drops when you jump and land, and settles with a little bounce
 const side=P.vx*Math.cos(P.yaw)-P.vz*Math.sin(P.yaw),ws=P.ws,spring=(i,to,st,dm)=>{ws[i+1]+=((to-ws[i])*st-ws[i+1]*dm)*dt;ws[i]+=ws[i+1]*dt};spring(0,clamp(-side*.0035,-.02,.02),110,13);spring(2,clamp(-P.vy*.006,-.035,.035)-P.land*.03,120,12);spring(4,clamp(-side*.012,-.07,.07),90,11);
 const k=P.kick*P.kick*W.kick*(1-a*.5),sp=P.spr*(1-a),tac=P.tacK*(1-a),sl=P.slideT>0?1:0,dv=P.dive?1:0,rp=P.reload>0?1-P.reload/W.rel:0,rl=rp>0?Math.sin(Math.PI*rp):0,sw=P.swapT>0?Math.sin(Math.PI*clamp(1-P.swapT/.4,0,1)):0,ml=P.melee>0?1:0,th=P.thr>0?Math.sin(Math.PI*clamp(1-P.thr/.5,0,1)):0,low=sw+ml+th*.9+(P.vault?1:0)+dv*.5;
 const br=Math.sin(time*1.7),bolt=W.bolt&&P.pump>0?Math.sin(Math.PI*clamp(1-P.pump/.9,0,1)):0,ia=1-a*.92;   // breathing; working the bolt
 // fast sprint: the gun comes up, pointing at the ceiling
 const px=lerp(nar+(W.short?0:.015),adsP.x,a)-sp*.07+tac*.03-P.swx*(1-a*.7)+ws[0]*ia,py=lerp(W.short?-.16:-.195,adsP.y,a)-sp*.03+tac*.075-rl*.05-low*.3+P.swy*(1-a*.7)-P.air*.02+ws[2]*ia+br*.0016*ia,pz=lerp(W.short?-.33:-.43,adsP.z,a)+k*.05+tac*.05;
 const rx=k*.07-rl*.25+sp*.12+tac*.85+P.swy*.6+br*.004*ia-bolt*.05+ws[2]*.6,ry=lerp(.05,0,a)+sp*.8-tac*.62+P.swx*1.2,rz=sp*.25-tac*.1+rl*.55+sl*.28*(1-a)-P.swx*1.5*(1-a)+ws[4]*ia+P.kz+bolt*.22+bx*1.4*(1-a);P.kz*=Math.max(0,1-dt*12);
 const bk=(1-a*.85)*(1+sp*1.4);vm.position.set(px+bx*.5*bk,py+by*.6*bk,pz);vm.rotation.set(rx,ry,rz);
 if(u.mag){const m=clamp(Math.sin(Math.PI*clamp((rp-.12)/.6,0,1)),0,1);u.mag.position.y=-.22*m;u.mag.visible=!(rp>.3&&rp<.5)}                    // magazine out, new one in
 if(u.pump){const q=P.pump>0?Math.sin(Math.PI*clamp(1-P.pump/.45,0,1)):0;u.pump.position.x=-.07*q}                                                 // pump back and forward
 if(u.slide)u.slide.position.x=P.ammo<=0&&P.reload<=0?-.03:-.03*P.kick*P.kick;                                                                    // the pistol's slide jumps back, and stays back when it is empty
 if(u.bolt){u.bolt.position.x=-.055*clamp(bolt*1.6-.3,0,1);u.bolt.rotation.x=-clamp(bolt*2.5,0,1)}                                                // bolt up, back, forward, down
 if(u.rocket)u.rocket.visible=P.ammo>0||rp>.6;
 if(u.cyl){P.cylA=P.cylA||0;u.cyl.rotation.x+=(P.cylA+rl*Math.PI*2-u.cyl.rotation.x)*Math.min(1,dt*14)}
 if(P.mf>0&&!mfl.visible)mfl.material.rotation=rand(0,6.28);mfl.visible=P.mf>0;P.mf-=dt;const s=rand(.24,.38)*(W.pel>1?1.5:1)*(1-a*.35);mfl.scale.set(s,s,1);
 kvm.visible=ml>0&&!tp;if(ml){const t=1-P.melee/.5,f=Math.sin(Math.PI*Math.min(1,t*1.4))**1.3;kvm.position.set(nar-.02-f*nar*.8,-.15+f*.05,-.28-f*.3);kvm.rotation.set(.3-f*.2,.4-f*.45,-.3)}}

/* ---------- things that flash and fly ---------- */
const FX=[],tmp=V(),tmp2=V();let trG,caseG,caseM;
function tracer(a,b){const m=new THREE.Mesh(trG,new THREE.MeshBasicMaterial({color:new THREE.Color(7,5,2.4),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));tmp.set(...a);tmp2.set(...b);m.position.copy(tmp).add(tmp2).multiplyScalar(.5);m.scale.z=tmp.distanceTo(tmp2);m.lookAt(tmp2);scene.add(m);FX.push({m,t:.09,d:.09})}
function spark(p,c){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:L.glow,color:c||new THREE.Color(6,4,1.6),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));s.position.set(...p);s.scale.setScalar(.28);scene.add(s);FX.push({m:s,t:.12,d:.12})}
function casing(){const r=[Math.cos(P.yaw),-Math.sin(P.yaw)],f=fwd(P),m=new THREE.Mesh(caseG,caseM);m.position.set(P.x+f[0]*.4+r[0]*.2,P.eye+P.h-.14,P.z+f[1]*.4+r[1]*.2);scene.add(m);FX.push({m,t:.7,d:.7,v:[r[0]*rand(1.5,2.5)+P.vx,rand(1.2,2.2),r[1]*rand(1.5,2.5)+P.vz],keep:1});if(Math.random()<.35)play('tink',{g:.1,rate:rand(1.7,2.3),at:.5,wet:.2})}
function bang(p,big){if(!big&&boom.intensity>30)return;boom.position.set(p[0],p[1],p[2]);boom.distance=big?18:9;boom.intensity=big?(S.flash?30:120):S.flash?6:22}
function fxTick(dt){boom.intensity=Math.max(0,boom.intensity-dt*(boom.distance>10?200:240));for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t-=dt;if(f.v){f.v[1]-=9.8*dt;f.m.position.x+=f.v[0]*dt;f.m.position.y=Math.max(.02,f.m.position.y+f.v[1]*dt);f.m.position.z+=f.v[2]*dt;f.m.rotation.x+=dt*14;f.m.rotation.z+=dt*9}else f.m.material.opacity=Math.max(0,f.t/f.d);if(f.t<=0){scene.remove(f.m);if(!f.keep)f.m.material.dispose();FX.splice(i,1)}}}

/* ---------- what a bullet, a bomb or a look runs into ---------- */
// The first solid thing on a line: a wall, a closed door, furniture or a crate (up to its height), the floor or the ceiling.
// Returns [how far, which way that surface faces, what it is: 1 wall or floor, 2 door, 3 furniture, 4 wooden crate, 5 metal box].
// skip: ignore low things this close to the start (your own cover).
function rayHit(o,d,max,skip=0){let bt=max,n=null,kind=0;
 if(d[1]<-1e-4){const t=o[1]/-d[1];if(t<bt){bt=t;n=[0,1,0];kind=1}}else if(d[1]>1e-4){const t=(CEIL-o[1])/d[1];if(t<bt){bt=t;n=[0,-1,0];kind=1}}
 const test=(b,h,k)=>{let t0=0,t1=bt,ax=-1;for(let a=0;a<2;a++){const p=o[a*2],v=d[a*2],lo=a?b.z0:b.x0,hi=a?b.z1:b.x1;if(Math.abs(v)<1e-7){if(p<lo||p>hi)return}else{let u=(lo-p)/v,w=(hi-p)/v;if(u>w){const q=u;u=w;w=q}if(u>t0){t0=u;ax=a}if(w<t1)t1=w;if(t0>t1)return}}
  if(h<1.5&&ax>=0&&t0<skip)return;
  if(o[1]+d[1]*t0<=h){if(ax<0)return;bt=t0;n=ax?[0,0,d[2]>0?-1:1]:[d[0]>0?-1:1,0,0];kind=k}else if(d[1]<0){const tt=(o[1]-h)/-d[1];if(tt<t1){bt=tt;n=[0,1,0];kind=k}}};
 for(const w of L.walls)test(w,9,1);for(const q of L.doors)if(NAV.solidDoor(q))test(q.box,9,2);for(const b of L.boxes)test(b,b.h,b.k||3);return[bt,n,kind]}
const inBox=(x,z,b,g)=>x>b.x0-g&&x<b.x1+g&&z>b.z0-g&&z<b.z1+g;
const open=(x,z)=>zoneXZ(x,z)!=' '&&!L.boxes.some(b=>inBox(x,z,b,.3))&&!L.walls.some(b=>inBox(x,z,b,.3));

/* ---------- more effects: impacts, blood ---------- */
// what a bullet does to the thing it hits: dust and chips from a wall, splinters from a crate, sparks from metal, and a hole that stays for a while
function impact(p,n,kind,loud){if(!n||Math.hypot(p[0]-cam.position.x,p[2]-cam.position.z)>26)return;const q=[p[0]+n[0]*.03,p[1]+n[1]*.03,p[2]+n[2]*.03];
 if(kind==1||kind==4){const wood=kind==4;PT.burst(2,{p:q,d:n,cone:.5,sp:[.5,1.6],life:[.35,.7],s:[.06,.34],col:wood?[.8,.62,.4]:[.8,.78,.74],al:.3,drag:3,grav:-.3});
  PT.burst(wood?6:4,{p:q,d:n,cone:.7,sp:[1.2,4],life:[.3,.7],s:[wood?.02:.011,.008],col:wood?[.7,.54,.32]:[.75,.73,.68],al:.95,grav:9.8,hard:.6,floor:1});PT.add(q[0],q[1],q[2],0,0,0,.07,.1,.22,[5,3.6,1.6]);MK.add(wood?7:4,p,n,wood?rand(.1,.15):rand(.07,.11),28);if(loud&&Math.random()<.3)play('tink',{pos:p,g:.35,rate:rand(.8,1.5)})}
 else{PT.burst(kind==3?3:6,{p:q,d:n,cone:.75,sp:[2,6],life:[.15,.4],s:[.022,.008],col:[8,5,1.6],grav:9.8,hard:.3,floor:1});PT.add(q[0],q[1],q[2],0,0,0,.08,.12,.3,[6,4.4,2]);if(kind==5)MK.add(4,p,n,rand(.05,.08),28);if(loud&&Math.random()<.5)play('tink',{pos:p,g:.4,rate:rand(.9,1.7)})}}
// a hit on a soldier: a spray out of the far side, a red mist, and a splat on the wall or the floor behind. k = how big.
function bloodFx(p,d,k=1){if(Math.hypot(p[0]-cam.position.x,p[2]-cam.position.z)>30)return;if(!S.blood){PT.add(p[0],p[1],p[2],0,0,0,.1,.08,.25,[3,3,3]);return}
 PT.burst(Math.round(7*k),{p,d,cone:.55,sp:[1.5,5*k],up:1,life:[.4,.8],s:[.028,.014],col:[.62,.02,.03],al:.95,grav:9.8,drag:.6,hard:.4,floor:1,j:.05});PT.burst(2,{p,d,cone:.4,sp:[.4,1.4],life:[.25,.45],s:[.08,.4*k],col:[.5,.02,.03],al:.45,drag:3});
 if(Math.random()<.6){const w=rayHit(p,d,3.4);if(w[1]&&w[0]<3.4&&(w[2]==1||w[2]>=4))MK.add(Math.random()*4|0,[p[0]+d[0]*w[0],p[1]+d[1]*w[0],p[2]+d[2]*w[0]],w[1],rand(.3,.6)*k*(1.15-w[0]/6),36);else{const l=rand(.5,1.4);MK.add(Math.random()*4|0,[p[0]+d[0]*l,0,p[2]+d[2]*l],[0,1,0],rand(.28,.5)*k,36)}}
 if(Math.random()<.5)play('squelch',{pos:p,g:.3,rate:rand(1.2,1.6),wet:.2})}
// blood on your own screen when you are hit
let splI=0;function splat(){const i=splI++%3,e=$('blood').children[i],l=Math.random()<.5;e.style.left=(l?rand(-8,12):rand(60,80))+'%';e.style.top=rand(-10,58)+'%';e.style.transform=`rotate(${rand(0,360)|0}deg) scale(${rand(.8,1.4).toFixed(2)})`;G.spl[i]=1}

/* ---------- bombs ---------- */
const NADES=[];let nadeG,nadeM;
function tossBomb(by,x,y,z,vx,vy,vz){const m=new THREE.Mesh(nadeG,nadeM),l=new THREE.Sprite(new THREE.SpriteMaterial({map:L.glow,color:new THREE.Color(6,.5,.25),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));l.scale.setScalar(.3);m.add(l);m.position.set(x,y,z);scene.add(m);NADES.push({m,l,by,x,y,z,vx,vy,vz,t:FUSE,bT:0,seen:new Set()})}
// is there something solid between these two points, at this height?
function solidAt(ax,az,bx,bz,y){const h=b=>!inBox(ax,az,b,.07)&&NAV.segBox(ax,az,bx,bz,b,.07);for(const w of L.walls)if(h(w))return true;for(const q of L.doors)if(NAV.solidDoor(q)&&h(q.box))return true;for(const b of L.boxes)if(y<b.h+.05&&h(b))return true;return false}
function bombsTick(dt){for(let i=NADES.length-1;i>=0;i--){const g=NADES[i];g.t-=dt;g.bT-=dt;if(g.t<=0){scene.remove(g.m);g.l.material.dispose();NADES.splice(i,1);explode(g);continue}
  let n=Math.max(1,Math.ceil(Math.hypot(g.vx,g.vy,g.vz)*dt/.1)),hit=0;const h=dt/n;
  for(;n--;){g.vy-=13*h;let nx=g.x+g.vx*h,ny=g.y+g.vy*h,nz=g.z+g.vz*h;                                   // it bounces off walls, crates, the floor and the ceiling
   if(solidAt(g.x,g.z,nx,g.z,g.y)){g.vx*=-.42;nx=g.x;hit=1}if(solidAt(nx,g.z,nx,nz,g.y)){g.vz*=-.42;nz=g.z;hit=1}
   let fl=.06;for(const b of L.boxes)if(b.h<1.5&&g.y>=b.h&&inBox(nx,nz,b,0))fl=Math.max(fl,b.h+.06);
   if(ny<fl){ny=fl;if(g.vy<-1.5){g.vy*=-.36;hit=1}else g.vy=0;const f=Math.max(0,1-6*h);g.vx*=f;g.vz*=f}
   if(ny>CEIL-.06){ny=CEIL-.06;g.vy=-Math.abs(g.vy)*.4;hit=1}g.x=nx;g.y=ny;g.z=nz}
  if(hit&&g.bT<=0){g.bT=.15;play('tink',{pos:[g.x,g.y,g.z],g:.6,rate:rand(.55,.75),ref:3})}
  g.m.position.set(g.x,g.y,g.z);g.m.rotation.x+=dt*(4+Math.hypot(g.vx,g.vz)*2);g.m.rotation.z+=dt*5;g.l.material.opacity=Math.sin(time*(10+(FUSE-g.t)*9))>0?1:.2;
  // computer players who see it land near them run away (more often on Hard)
  if(g.t<FUSE-.7)for(const b of G.ch)if(b.bot&&b.alive&&!g.seen.has(b)&&Math.hypot(b.x-g.x,b.z-g.z)<5){g.seen.add(b);if(Math.random()>D().dodge)continue;let best=null,bs=-1;for(let k=0;k<6;k++){const q=nearSpot(b.x,b.z,9),sc=Math.hypot(q[0]-g.x,q[1]-g.z);if(sc>bs){bs=sc;best=q}}if(goTo(b,best[0],best[1],true)){b.st='hide';b.tgt=null;b.hold=null;b.crouch=false;b.fleeT=G.t+g.t+.3}}}}
function explode(g){const p=[g.x,Math.max(.3,g.y),g.z],dc=Math.hypot(g.x-cam.position.x,g.y-cam.position.y,g.z-cam.position.z);bang([p[0],p[1]+.3,p[2]],true);play('boom',{pos:p,g:1.7,ref:7,wet:.55,vary:.04});
 // smoke first, so the fire is drawn over it
 PT.burst(20,{p,sp:[.8,3],up:1.6,life:[2,3.6],s:[.6,2.1],col:[.1,.095,.09],al:.85,drag:1.8,grav:-.6,j:.45});
 PT.add(p[0],p[1],p[2],0,0,0,.14,1.2,4,[18,13,7]);                                                                                                   // the flash
 PT.burst(16,{p,sp:[1.5,5],up:1.5,life:[.45,.8],s:[.6,1.9],col:[9,3.4,.6],drag:3.2,grav:-2,j:.3});PT.burst(12,{p,sp:[.8,3],up:1.3,life:[.6,1.1],s:[.7,1.7],col:[3,.7,.1],drag:2.6,grav:-2,j:.4});   // fire
 PT.burst(30,{p,sp:[5,14],up:2,life:[.35,.9],s:[.05,.016],col:[10,6,1.6],grav:11,drag:.6,hard:.3,floor:1});PT.burst(10,{p,sp:[3,8],up:3,life:[.6,1.2],s:[.045,.03],col:[.3,.28,.26],al:1,grav:11,hard:.6,floor:1});   // sparks and rubble
 for(let i=0;i<14;i++){const a=i/14*6.283+rand(-.2,.2);PT.add(p[0],.2,p[2],Math.cos(a)*rand(5,8),rand(.2,.8),Math.sin(a)*rand(5,8),rand(.5,.9),.4,1.6,[.7,.66,.6],.3,0,4)}                               // a ring of dust along the floor
 if(g.n&&Math.abs(g.n[1])<.5)MK.add(5,g.hp,g.n,rand(2,2.6),70);else if(g.y<.9)MK.add(5,[g.x,0,g.z],[0,1,0],rand(2.8,3.6),70);
 if(P.alive){const k=clamp(1.5-dc/8,0,1);P.shake=Math.min(1,P.shake+k);if(k>.3&&!S.flash&&NAV.los(g.x,g.z,P.x,P.z,true))G.wf=k*.6}
 // everyone near it is hurt: less the further away, much less behind a crate, not at all behind a wall
 for(const c of G.ch)if(c.alive&&(c===g.by||c.team!==g.by.team)){const dx=c.x-g.x,dz=c.z-g.z,dy=(c.crouch?.6:1)+(c.h||0)-p[1],d=Math.hypot(dx,dy,dz)||.01;if(d>BLAST||!NAV.los(g.x,g.z,c.x,c.z,true))continue;
  let dm=150*(1-d/BLAST)**1.2;if(d>.9&&rayHit(p,[dx/d,dy/d,dz/d],d)[0]<d-.35)dm*=.35;if(c===g.by)dm*=.5;if(dm<1)continue;if(c!==P)bloodFx([c.x,1.1+(c.h||0),c.z],[dx/d,.3,dz/d],dm>60?1.6:1);damage(c,g.by,dm,false,g.rocket?'rocket':'bomb',g)}}
function throwBomb(){if(mode!='play'||!P.alive||G.over||P.thr>0||P.melee>0||P.swapT>0||P.vault)return;if(P.bombs<=0)return say('No bombs left. Buy more in the Armory.',2);P.thr=.5;P.reload=0;P.trig=false;P.adsOn=false;$('bAds').classList.remove('on');play('click',{g:.6,wet:.05});play('cloth',{g:.4,wet:.05})}
function releaseBomb(){P.bombs--;hudAmmo();cam.getWorldDirection(tmp);const r=[Math.cos(P.yaw),-Math.sin(P.yaw)];tossBomb(P,P.x+r[0]*.15,Math.min(CEIL-.2,P.eye+P.h-.12),P.z+r[1]*.15,tmp.x*14+P.vx*.6,tmp.y*14+3,tmp.z*14+P.vz*.6);play('swing',{g:.7,wet:.1,pan:.2})}
function botBomb(b,t){const dx=t.x-b.x+rand(-1.2,1.2),dz=t.z-b.z+rand(-1.2,1.2),d=Math.hypot(dx,dz)||1,T=clamp(d/11,.55,1.1);b.bombs--;G.nadeT=G.t+7;tossBomb(b,b.x,1.5,b.z,dx/T,(-1.4+6.5*T*T)/T,dz/T);play('swing',{pos:[b.x,1.5,b.z],g:.7})}

/* ---------- rockets ---------- */
const ROCKETS=[];let rkG,rkM;
function launchRocket(o,d,by){const m=new THREE.Mesh(rkG,rkM),l=new THREE.Sprite(new THREE.SpriteMaterial({map:L.glow,color:new THREE.Color(9,4.5,1),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));l.scale.setScalar(.7);l.position.x=-.22;m.add(l);m.position.set(o[0],o[1],o[2]);m.quaternion.setFromUnitVectors(tmp.set(1,0,0),tmp2.set(d[0],d[1],d[2]));scene.add(m);ROCKETS.push({m,l,p:o.slice(),d,by,t:0})}
// A rocket speeds up as it flies and blows up on the first wall, crate, floor or soldier it meets.
function rocketsTick(dt){for(let i=ROCKETS.length-1;i>=0;i--){const r=ROCKETS[i],st=Math.min(46,16+r.t*110)*dt,w=rayHit(r.p,r.d,st);let bt=w[0],hit=!!w[1],n=w[1];r.t+=dt;
  for(const c of G.ch)if(c.alive&&c!==r.by&&c.team!==r.by.team){const h=hitAt(r.p,r.d,c,.4);if(h&&h[0]<bt){bt=h[0];hit=true;n=null}}
  if(hit||r.t>4){const q=Math.max(0,bt-.15);scene.remove(r.m);r.l.material.dispose();ROCKETS.splice(i,1);explode({x:r.p[0]+r.d[0]*q,y:r.p[1]+r.d[1]*q,z:r.p[2]+r.d[2]*q,by:r.by,rocket:1,n,hp:[r.p[0]+r.d[0]*bt,r.p[1]+r.d[1]*bt,r.p[2]+r.d[2]*bt]});continue}
  for(let k=0;k<3;k++)r.p[k]+=r.d[k]*st;r.m.position.set(r.p[0],r.p[1],r.p[2]);r.l.scale.setScalar(rand(.55,.85));
  PT.add(r.p[0]-r.d[0]*.3,r.p[1]-r.d[1]*.3,r.p[2]-r.d[2]*.3,rand(-.3,.3),rand(-.1,.4),rand(-.3,.3),rand(.6,1.1),.07,.42,[.75,.75,.75],.3,-.3,1.5);PT.add(r.p[0]-r.d[0]*.25,r.p[1]-r.d[1]*.25,r.p[2]-r.d[2]*.25,0,0,0,.07,.16,.05,[9,4,1])}}

/* ---------- money boxes ---------- */
// Strongboxes turn up around the clinic, each under a beam of gold light. Walk into one and it opens: the money is yours.
// The other side wants them too.
const BOXES=[];let boxKit=null;
function makeBoxKit(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#14100a';g.fillRect(0,0,128,128);g.strokeStyle='#e8b93c';g.lineWidth=7;g.strokeRect(8,8,112,112);g.fillStyle='#ffd257';g.font='800 104px "Barlow Condensed",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('$',64,70);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const c2=document.createElement('canvas');c2.width=c2.height=128;const h=c2.getContext('2d');h.shadowColor='#000';h.shadowBlur=12;h.fillStyle='#ffd257';h.font='800 112px "Barlow Condensed",sans-serif';h.textAlign='center';h.textBaseline='middle';h.fillText('$',64,70);const t2=new THREE.CanvasTexture(c2);t2.colorSpace=THREE.SRGBColorSpace;
 const mk=(col,r,m)=>lit(new THREE.MeshStandardMaterial({color:col,roughness:r,metalness:m}),{grime:0,ao:0});
 return{tag:t2,body:[mk('#263f2c',.55,.5),mk('#b88a22',.3,.9)],band:mk('#d8a93a',.28,.9),dark:mk('#101411',.6,.4),plate:lit(new THREE.MeshStandardMaterial({map:t,roughness:.4,metalness:.3}),{grime:0,ao:0}),
  beam:new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,1.5,.3),transparent:true,opacity:.11,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}),
  gb:new THREE.BoxGeometry(.62,.3,.42),gl:new THREE.BoxGeometry(.64,.1,.44),gs:new THREE.BoxGeometry(.05,.31,.43),gs2:new THREE.BoxGeometry(.052,.104,.444),gp:new THREE.PlaneGeometry(.2,.2),gk:new THREE.BoxGeometry(.07,.09,.03),gbm:new THREE.CylinderGeometry(.09,.17,2.5,14,1,true)}}
function addBox(at){const K=boxKit||(boxKit=makeBoxKit());let best=at||null,bs=-1;if(!at)for(let i=0;i<16;i++){const p=spot();let m=Math.min(30,Math.hypot(P.x-p[0],P.z-p[1])-5);for(const o of BOXES)m=Math.min(m,Math.hypot(o.x-p[0],o.z-p[1])-4);for(const o of L.doors)if(Math.hypot(o.x-p[0],o.z-p[1])<1.6)m=-9;if(m>bs){bs=m;best=p}}
 const gold=Math.random()<.12,g=new THREE.Group(),add=(geo,mat,x,y,z,par=g)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);par.add(m);return m},lid=new THREE.Group();lid.position.set(0,.3,-.21);g.add(lid);
 add(K.gb,K.body[+gold],0,.15,0);for(const x of[-.2,.2]){add(K.gs,K.band,x,.15,0);add(K.gs2,K.band,x,.05,.21,lid)}add(K.gl,K.body[+gold],0,.05,.21,lid);add(K.gk,K.dark,0,.27,.22);add(K.gp,K.plate,0,.15,.2105);add(K.gp,K.plate,0,.101,.21,lid).rotation.x=-Math.PI/2;
 const beam=add(K.gbm,K.beam,0,1.55,0),tg=new THREE.Sprite(new THREE.SpriteMaterial({map:K.tag,transparent:true,depthTest:false,depthWrite:false,fog:false}));tg.position.y=1.2;tg.renderOrder=7;g.add(tg);
 const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:L.glow,color:new THREE.Color(3,2,.4),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));gl.position.y=.35;gl.scale.setScalar(1.3);g.add(gl);
 g.position.set(best[0],0,best[1]);g.rotation.y=rand(0,6.28);g.scale.setScalar(.01);scene.add(g);const b={g,lid,beam,tg,gl,x:best[0],z:best[1],gold,pay:gold?BOX_GOLD:pick(BOX_PAY),t:0,open:0};BOXES.push(b);return b}
function dropBox(b){scene.remove(b.g);b.tg.material.dispose();b.gl.material.dispose()}
function openBox(b,c){b.open=.001;const p=[b.x,.4,b.z];PT.burst(b.gold?46:24,{p,d:[0,1,0],cone:.42,sp:[2.2,5.2],life:[.6,1.2],s:[.034,.02],col:[9,6.2,1.2],grav:9.8,drag:.4,hard:.6,floor:1});PT.add(p[0],p[1],p[2],0,0,0,.25,.4,1.6,[6,4.2,1]);
 if(c===P){SAVE.coins+=b.pay;G.box+=b.pay;save();pop(`+${money(b.pay)}  ${b.gold?'Gold box!':'Money box'}`);for(let i=0;i<(b.gold?7:3);i++)play('coin',{g:.6,at:i*.07,rate:1+i*.05,wet:.1});play('lock',{g:.6,wet:.1})}
 else{play('coin',{pos:p,g:.8,ref:4});play('lock',{pos:p,g:.6,ref:4});G.feed.unshift({h:`<b class="b1">${c.nm}</b> took a money box`,t:4});G.feed.length=Math.min(G.feed.length,5);G.feedD=1}}
function boxesTick(dt){if(!G.over&&BOXES.length<BOX_MAX&&(G.boxT-=dt)<=0){addBox();G.boxT=rand(7,13)}const cx=cam.position.x,cz=cam.position.z;
 for(let i=BOXES.length-1;i>=0;i--){const b=BOXES[i];b.t+=dt;const d=Math.hypot(b.x-cx,b.z-cz),ts=clamp(d/7,.5,2.6);b.tg.scale.set(.34*ts,.34*ts,1);b.tg.position.y=1.2+ts*.12;
  if(!b.open){const k=Math.min(1,b.t/.35);b.g.scale.setScalar(k*(1+.25*Math.sin(Math.PI*k)));b.gl.material.opacity=.55+.3*Math.sin(b.t*4);b.beam.scale.x=b.beam.scale.z=1+.12*Math.sin(b.t*3);b.tg.material.opacity=d<2.2?0:clamp((30-d)/8,0,.95);
   for(const c of G.ch)if(c.alive&&(c===P||c.team!==P.team)&&(c.h||0)<.6&&Math.hypot(c.x-b.x,c.z-b.z)<.9){openBox(b,c);break}}
  else{b.open+=dt;const u=Math.min(1,b.open/.28);b.lid.rotation.x=-2.1*u*(2-u);b.beam.visible=false;b.tg.visible=false;b.gl.material.opacity=Math.max(0,1-b.open);if(b.open>1.1)b.g.scale.setScalar(Math.max(.01,1-(b.open-1.1)/.4));if(b.open>1.5){dropBox(b);BOXES.splice(i,1)}}}}

/* ---------- hits, kills, money ---------- */
function damage(v,k,d,head,how,src){if(!v.alive||G.over)return;if(v.armor>0){const a=Math.min(v.armor,d*.6);v.armor-=a;d-=a}v.hp-=d;v.lastHit=G.t;if(k!==v)v.hitBy=k;{const q=src||k,f=fwd(v);v.fl=1;v.fs=(q.x-v.x)*f[1]-(q.z-v.z)*f[0]>0?1:-1}   // flinch away from where it came from
 
 if(v===P){P.shake=Math.min(1,P.shake+.3);P.punch=1;G.hurt=1;G.hurtFrom=src||k;play('hit',{g:.45,rate:1.5,wet:.05});if(S.blood&&d>8)splat()}
 if(k===P&&v!==P){const e=$('hm');e.className=v.hp<=0?'k':'';e.style.opacity=1;G.hmT=.22;snd.tone({t:.05,f:v.hp<=0?900:1500,g:.05,type:'square'})}
 if(v.hp<=0)kill(v,k,head,how,src)}
function kill(v,k,head,how,src){const f=fwd(v),from=src||k,self=v===k,bomb=how=='bomb'||how=='rocket';let dx=v.x-from.x,dz=v.z-from.z;const dl=Math.hypot(dx,dz);if(dl>.05){dx/=dl;dz/=dl}else{dx=-f[0];dz=-f[1]}v.alive=false;v.hp=0;v.deaths++;v.resp=RESPAWN;
 // how the body falls: away from the shot, the way there is room, thrown by a blast, arms wherever they land
 let back=dx*f[0]+dz*f[1]<0;{const room=q=>NAV.los(v.x,v.z,v.x+f[0]*q*1.8,v.z+f[1]*q*1.8),q=back?-1:1;if(!room(q)&&room(-q))back=!back}
 let push=bomb?rand(1.2,2.2):head?rand(.05,.25):rand(.15,.5);while(push>.1&&!NAV.los(v.x,v.z,v.x+dx*(push+.5),v.z+dz*(push+.5)))push*=.5;
 v.dead={t:0,back,tw:rand(-.6,.6),dx,dz,push,spin:rand(-.5,.5),hz:rand(-.5,.5),arm:back?[rand(-.7,.5),rand(.5,1.3),rand(-.7,.5),rand(.5,1.3)]:[rand(-2.3,-.5),rand(.15,1),rand(-2.3,-.5),rand(.15,1)],el:[rand(-1.3,-.2),rand(-1.3,-.2)]};
 // the gun falls out of the hands and stays on the floor
 {const w=wm(v);v.soldier.hold(null);w.position.set(v.x+dx*(push+.25)+rand(-.3,.3),1.05,v.z+dz*(push+.25)+rand(-.3,.3));w.rotation.order='YXZ';w.rotation.set(Math.PI/2*pick([-1,1]),rand(0,6.28),0);scene.add(w);v.drop={w,vy:1.2,sp:rand(-6,6)}}
 v.aim=v.sprint=v.crouch=v.slide=false;v.path=null;v.tgt=null;v.v=0;
 if(!self){k.kills++;k.streak++;if(S.mode==0)G.score[k.team]++}if(S.blood){const q=v.dead.back?-.6:.6,D=v.dead;MK.add(6,[v.x+f[0]*q+D.dx*D.push,0,v.z+f[1]*q+D.dz*D.push],[0,1,0],rand(.9,1.35),40,5)}play('thud',{pos:[v.x,.2,v.z],g:1,at:.4,ref:2});play('gasp',{pos:[v.x,1.4,v.z],g:.7,rate:.8});
 const cls=c=>S.mode==1?(c===P?'b0':'b1'):'b'+c.team;G.feed.unshift({h:self?`<b class="${cls(v)}">${v.nm}</b> blew up`:`<b class="${cls(k)}">${k.nm}</b> ${head?'headshot':how=='knife'?'knifed':bomb?'blew up':'got'} <b class="${cls(v)}">${v.nm}</b>`,t:5});G.feed.length=Math.min(G.feed.length,5);G.feedD=1;
 if(k===P&&!self){let m=PAY.kill+(head?PAY.head:0)+(how=='knife'?PAY.knife:0),t=head?'Headshot':how=='knife'?'Knife kill':how=='rocket'?'Rocket kill':bomb?'Bomb kill':'Kill';if(P.streak==3){m+=100;t='Triple kill!'}else if(P.streak>3&&P.streak%5==0){m+=200;t=P.streak+' kill streak!'}G.earn+=m;SAVE.coins+=m;SAVE.kills++;save();pop(`+${money(m)}  ${t}`);play('coin',{g:.6,wet:.1})}
 if(v===P){P.trig=false;P.adsOn=false;$('bAds').classList.remove('on');G.killer=k}
 if(!self&&(S.mode==0?G.score[k.team]>=G.limit:k.kills>=G.limit))finish()}
function finish(){if(G.over)return;G.over=true;G.endT=3.5;const top=G.ch.slice().sort((a,b)=>b.kills-a.kills)[0];G.won=S.mode==0?G.score[0]>G.score[1]:top===P;G.draw=S.mode==0&&G.score[0]==G.score[1];say(G.draw?'Draw':G.won?'Victory!':'Defeat',4);snd.chasing(0);
 const n=G.won?[523,659,784,1047]:[392,330,262,196];n.forEach((f,i)=>snd.tone({t:G.won?.2:.3,f,g:.07,type:G.won?'triangle':'sawtooth',at:.3+i*(G.won?.14:.22)}))}
function results(){const bonus=PAY.play+(G.won?PAY.win:0);SAVE.coins+=bonus;SAVE.rounds++;if(G.won)SAVE.wins++;save();const ffa=S.mode==1;
 $('et').textContent=G.draw?'Draw':G.won?'Victory!':'Defeat';$('et').className=G.won?'b0':'b1';$('ep').textContent=ffa?`You got ${P.kills} kill${P.kills==1?'':'s'}.`:`Your team ${G.score[0]}, the other team ${G.score[1]}. You got ${P.kills} kill${P.kills==1?'':'s'}.`;
 $('es').innerHTML='<div class="stat dimt"><span>Player</span><span>Kills / Deaths</span></div>'+G.ch.slice().sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths).map(c=>`<div class="stat${c===P?' me':''}"><span class="${ffa?(c===P?'b0':'b1'):'b'+c.team}">${c.nm}</span><span>${c.kills} / ${c.deaths}</span></div>`).join('');
 $('er').textContent=`Kills ${money(G.earn)}${G.box?' + money boxes '+money(G.box):''} + ${G.won?'win':'match'} bonus ${money(bonus)}. You have ${money(SAVE.coins)}.`;mode='menu';G.pm=null;ui('end');document.exitPointerLock?.()}

/* ---------- the computer players ---------- */
// a place to stand behind a crate, on the side away from the enemy
function coverSpot(b,t){let best=null,bd=6;for(const c of L.cover){const d=Math.hypot(c.x-b.x,c.z-b.z);if(d>bd||c.h>1.5)continue;const dx=c.x-t.x,dz=c.z-t.z;if(Math.hypot(dx,dz)<4)continue;const ax=Math.abs(dx)>Math.abs(dz),x=ax?c.x+Math.sign(dx)*(c.hw+.55):c.x,z=ax?c.z:c.z+Math.sign(dz)*(c.hd+.55);if(!open(x,z)||!NAV.clear(b.x,b.z,x,z))continue;bd=d;best=[x,z]}return best}
function think(b){if(G.t<b.fleeT)return;const E=G.ch.filter(o=>o.alive&&o.team!==b.team);let t=null,bd=1e9;for(const o of E){const d=dist(b,o);if(d<bd&&sees(b,o)){bd=d;t=o}}
 if(!t&&b.hitBy&&b.hitBy.alive&&G.t-b.lastHit<1.2&&NAV.los(b.x,b.z,b.hitBy.x,b.hitBy.z,true)){t=b.hitBy;bd=dist(b,t)}                              // shot from behind: turn round
 if(t){if(b.tgt!==t){b.tgt=t;b.aimT=b.react*(bd<4?.5:1);b.burst=0;b.pause=0;b.blk=0;b.hold=bd>6&&Math.random()<.6?coverSpot(b,t):null;b.holdT=G.t+rand(5,9);if(!b.hold&&b.v>4&&bd>5&&bd<15&&Math.random()<.4){const l=b.v||1;b.slideT=.75;b.vx*=6.6/l;b.vz*=6.6/l;b.aimT+=.25;play('scuff',{pos:[b.x,.1,b.z],g:.6,rate:.6})}}   // running into a fight: slide in
  b.lx=t.x;b.lz=t.z;b.st='fight';
  // is there a crate between us that I can duck behind?
  const o=[t.x,t.crouch?1:1.42,t.z],dx=b.x-t.x,dz=b.z-t.z,dy=.8-o[1],l=Math.hypot(dx,dy,dz)||1,h=rayHit(o,[dx/l,dy/l,dz/l],l);b.cov=h[2]>=3&&h[0]<l-.3&&h[0]>l-2.4;if(b.hold&&(G.t>b.holdT||bd<3.5||b.pushT>0))b.hold=null;return}
 if(b.st=='fight'){b.st='hunt';b.tgt=null;goTo(b,b.lx,b.lz,true);return}
 if(b.hp<45&&G.t-b.lastHit<2&&b.st!='hide'){b.st='hide';const k=b.hitBy||b;let best=spot(),bs=-1;for(let i=0;i<6;i++){const p=spot(),d=Math.hypot(p[0]-k.x,p[1]-k.z)-Math.hypot(p[0]-b.x,p[1]-b.z)*.5;if(d>bs){bs=d;best=p}}goTo(b,best[0],best[1],true);return}
 if(!b.path||b.pi>=b.path.length){let bx=null,bd=15;if(Math.random()<.18&&b.team!==P.team)for(const o of BOXES){const d=Math.hypot(o.x-b.x,o.z-b.z);if(!o.open&&d<bd){bd=d;bx=o}}   // sometimes they go for a money box
  const e=pick(E),p=bx?[bx.x,bx.z]:e&&Math.random()<.7?nearSpot(e.x,e.z,7):spot();goTo(b,p[0],p[1],bx?true:Math.random()<.55);b.st='roam'}}
function botFire(b,t,d){const W=WPN[b.wpn],f=fwd(b),from=[b.x+f[0]*.7,b.crouch?1:1.42,b.z+f[1]*.7];b.kick=1;if(--b.ammo<=0)b.reload=W.rel;
 let p=clamp(.8-d*.022,.1,.72)*(t.v>3?.7:1)*(t.crouch?.85:1)*(t.slide?.55:1)*((t.h||0)>.1?.6:1);if(b.wpn=='shotgun')p=clamp(1.1-d*.08,.05,.9);if(W.short||b.wpn=='dmr')p*=.82;
 // cover: can the shot reach your chest, only your head, or nothing at all?
 const aim=y=>{const dx=t.x-from[0],dy=y+(t.h||0)-from[1],dz=t.z-from[2],l=Math.hypot(dx,dy,dz)||1,dir=[dx/l,dy/l,dz/l];return{dir,l,cut:rayHit(from,dir,l,2)[0]<l-.35}},ch=aim(t.crouch?.8:1.25),hd=ch.cut?aim(t.crouch?(t===P?1.2:1.4):1.7):ch,blocked=ch.cut&&hd.cut;if(ch.cut)p*=.4;
 const hit=!blocked&&Math.random()<p*D().acc;b.blk=blocked?b.blk+1:0;play(W.snd[0],{pos:from,g:W.snd[2]*1.1,rate:W.snd[1],ref:5,wet:.5});bang(from);PT.add(from[0],from[1],from[2],0,0,0,.06,.1,.32,[9,6.4,3]);
 if(hit){const head=Math.random()<(ch.cut?.45:.1),e=[from[0]+hd.dir[0]*(hd.l-.2),from[1]+hd.dir[1]*(hd.l-.2),from[2]+hd.dir[2]*(hd.l-.2)];tracer(from,e);if(t!==P)bloodFx(e,hd.dir,head?1.3:1);damage(t,b,b.wpn=='shotgun'?W.dmg*W.pel*clamp(1.15-d/11,.15,1):W.dmg*(head?1.6:1),head,'gun')}
 else{let dir=ch.dir;if(!blocked){const q=pick([-1,1])*rand(.5,1.3),dx=t.x-f[1]*q-from[0],dy=rand(.5,2.1)-from[1],dz=t.z+f[0]*q-from[2],l=Math.hypot(dx,dy,dz)||1;dir=[dx/l,dy/l,dz/l]}   // a miss goes past you and hits whatever is there
  const h=rayHit(from,dir,60,2),e=[from[0]+dir[0]*h[0],from[1]+dir[1]*h[0],from[2]+dir[2]*h[0]];tracer(from,e);impact(e,h[1],h[2],t===P&&Math.random()<.6);if(t===P&&!blocked&&Math.random()<.7)play('swing',{g:.3,rate:rand(2.4,3.3),pan:rand(-.7,.7),wet:.1,at:d/340})}}   // you hear a miss go past
function bot(b,dt){b.tk-=dt;b.reload-=dt;b.kick=Math.max(0,b.kick-dt*6);b.fl=Math.max(0,b.fl-dt*4);if(b.reload<=0&&b.ammo<=0)b.ammo=WPN[b.wpn].mag;if(b.tk<=0){b.tk=.15;think(b)}let sp=0,wx=0,wz=0;const W=WPN[b.wpn];   // wx, wz: the speed it wants
 if(b.slideT>0){b.slideT-=dt;const f=Math.max(0,1-dt*1.5);wx=b.vx*f;wz=b.vz*f;b.vx=wx;b.vz=wz;sp=Math.hypot(wx,wz);b.slide=b.crouch=true;b.aim=b.sprint=false;if(b.tgt)b.yawT=Math.atan2(-(b.tgt.x-b.x),-(b.tgt.z-b.z));if(b.slideT<=0){b.slide=false;b.path=null}}
 else if(b.st=='fight'&&b.tgt&&b.tgt.alive){const t=b.tgt,dx=t.x-b.x,dz=t.z-b.z,d=Math.hypot(dx,dz)||1,f=[dx/d,dz/d];b.yawT=Math.atan2(-dx,-dz);b.pitchT=Math.atan2((t.crouch?.9:1.3)-1.4,d);b.aim=d>6;b.sprint=false;b.path=null;b.pushT-=dt;
  if((b.strT-=dt)<=0){b.strT=rand(.5,1.5);b.str=pick([-1,1,0,-1,1]);if(!b.cov)b.crouch=d>7&&Math.random()<.3}if(b.cov)b.crouch=b.reload>0||b.burst<=0;                            // step left and right, sometimes kneel. Behind a crate: duck, and come up to shoot
  const want=b.pushT>0?2.5:b.wpn=='shotgun'?4:b.wpn=='dmr'?12:9;let mx=-f[1]*b.str,mz=f[0]*b.str;
  if(b.hold){const hx=b.hold[0]-b.x,hz=b.hold[1]-b.z,hl=Math.hypot(hx,hz);if(hl>.3){mx=hx/hl;mz=hz/hl}else mx=mz=0}                                                                       // go to the crate
  else if(b.cov&&b.pushT<=0){mx=mz=0;if((b.covT=(b.covT||0)+dt)>6){b.covT=0;b.pushT=3.5}}else if(d>want+3){mx+=f[0];mz+=f[1]}else if(d<2.5){mx-=f[0];mz-=f[1]}const l=Math.hypot(mx,mz);if(l>.01){sp=(b.hold?3.6:b.crouch?1.3:2.7)*(W.heavy?.85:1);wx=mx/l*sp;wz=mz/l*sp}
  if((b.aimT-=dt)<=0&&b.reload<=0){if(b.burst>0){if((b.fireT-=dt)<=0){b.fireT=Math.max(W.rate,.085);b.burst--;botFire(b,t,d);if(!b.burst)b.pause=rand(.25,.7);
    if(b.blk>=3){const can=b.bombs>0&&d>5&&d<17&&G.t>G.nadeT;if(can&&Math.random()<D().bomb){botBomb(b,t);b.blk=0}else if(b.blk>=5){b.blk=0;b.pushT=3.5;b.hold=null}}}}                    // you are behind cover: throw a bomb, or come round
   else if((b.pause-=dt)<=0){b.burst=W.auto?3+(Math.random()*4|0):1;if(b.bombs>0&&d>7&&d<15&&G.t>G.nadeT&&Math.random()<D().bomb*.07)botBomb(b,t)}}}
 else{b.aim=b.crouch=false;b.pitchT=0;if(b.path&&b.pi<b.path.length){while(b.pi<b.path.length-1&&NAV.clear(b.x,b.z,b.path[b.pi+1][0],b.path[b.pi+1][1]))b.pi++;const q=b.path[b.pi],dx=q[0]-b.x,dz=q[1]-b.z,d=Math.hypot(dx,dz),end=b.pi==b.path.length-1;if(d<(end?.25:.4))b.pi++;else{sp=(b.run?4.6:2.6)*(W.heavy?.9:1)*(end?clamp(d/1.2,.35,1):1);wx=dx/d*sp;wz=dz/d*sp;b.yawT=Math.atan2(-dx,-dz)}}b.sprint=sp>4}
 // they speed up, slow down and change direction smoothly, like something with weight
 if(b.slideT<=0){const k=Math.min(1,dt*(b.st=='fight'?7:8));b.vx+=(wx-b.vx)*k;b.vz+=(wz-b.vz)*k}const ox=b.x,oz=b.z;b.x+=b.vx*dt;b.z+=b.vz*dt;
 NAV.push(b,.27,false);for(const o of G.ch)if(o!==b&&o.alive){const dx=b.x-o.x,dz=b.z-o.z,d=Math.hypot(dx,dz);if(d<.6&&d>.001){b.x+=dx/d*(.6-d)*.5;b.z+=dz/d*(.6-d)*.5}}
 b.v=Math.hypot(b.x-ox,b.z-oz)/Math.max(dt,.001);const a=b.yawT-b.yaw;b.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*(b.st=='fight'?11:7));b.pitch+=(b.pitchT-b.pitch)*Math.min(1,dt*8);
 b.stuck+=dt;if(b.stuck>1.5){if(sp>0&&Math.hypot(b.x-b.sx,b.z-b.sz)<.25){b.path=null;b.str=-b.str;b.hold=null}b.sx=b.x;b.sz=b.z;b.stuck=0}}

/* ---------- you: moving ---------- */
const look=(dx,dy,k)=>{if(!P.alive)return;k*=S.sens*lerp(1,Math.min(.55,WPN[P.wpn].fov/74*.9),P.ads)*(touch.on?P.asF||1:1);P.yaw-=dx*k;P.pitch=clamp(P.pitch-dy*k,-1.35,1.35);P.lkx+=dx;P.lky+=dy};
// jump at something low (a bed, a table, a trolley) and you go over it
function tryVault(){const f=fwd(P);for(const b of L.boxes){if(b.h>1.35||!NAV.segBox(P.x,P.z,P.x+f[0]*.9,P.z+f[1]*.9,b))continue;let t=.3;for(;t<3.2;t+=.1){const x=P.x+f[0]*t,z=P.z+f[1]*t;if(x<b.x0-.4||x>b.x1+.4||z<b.z0-.4||z>b.z1+.4)break}
  const x1=P.x+f[0]*t,z1=P.z+f[1]*t;if(t>=3.2||!free(x1,z1)||L.walls.some(w=>NAV.segBox(P.x,P.z,x1,z1,w)))continue;P.vault={x0:P.x,z0:P.z,x1,z1,h:b.h,t:0,dur:.3+t*.13};P.slideT=0;P.crouch=false;play('cloth',{g:.7,wet:.1});play('scuff',{g:.4,at:.1});return true}return false}
// Jump. Pressed just before you land, it jumps again the moment you touch down. A jump out of a slide keeps the slide's speed.
function jump(){if(mode!='play'||!P.alive||P.vault||P.dive||G.over)return;if(P.h>0){P.jbuf=.15;return}if(tryVault())return;P.vy=4.6;P.h=.001;P.crouch=false;if(P.slideT>0){P.slideT=0;$('bCrouch').classList.remove('on')}play('scuff',{g:.25,wet:.05});play('cloth',{g:.3,wet:.05})}
// Crouch. While you sprint: slide. In the air while you move forward: dive.
function crouch(){if(mode!='play'||!P.alive||P.vault||P.dive||G.over||P.slideT>0)return;
 if(P.h>0){if(P.v>3&&P.mzIn<-.3){const f=fwd(P),v=Math.max(P.v,6.4);P.vx=f[0]*v;P.vz=f[1]*v;P.vy=Math.max(P.vy,1.6);P.dive=1;P.adsOn=false;P.trig=false;$('bAds').classList.remove('on');play('cloth',{g:.8,wet:.1});play('swing',{g:.35,rate:.7,wet:.1})}return}
 if(P.spr>.6&&P.v>4){const l=P.v||1;P.slideT=1.1;P.ssp=Math.min(8.2,Math.max(6.8,P.v+1.5));P.sdx=P.vx/l;P.sdz=P.vz/l;P.crouch=true;play('scuff',{g:.6,rate:.6,wet:.1});play('cloth',{g:.5,wet:.1})}else P.crouch=!P.crouch;$('bCrouch').classList.toggle('on',P.crouch)}
function movePlayer(dt){let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+touch.mx,mz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+touch.my,l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;l=1}P.mzIn=mz;
 if(P.vault){const v=P.vault,u=Math.min(1,(v.t+=dt)/v.dur),e=u*u*(3-2*u);P.x=lerp(v.x0,v.x1,e);P.z=lerp(v.z0,v.z1,e);P.h=Math.sin(Math.PI*u)*Math.max(.15,v.h-.35);P.v=3;if(u>=1){P.vault=null;P.h=0;P.vy=0;P.step=9}return}
 const ground=P.h<=0,W=WPN[P.wpn],key=keys.ShiftLeft||keys.ShiftRight||(touch.on&&l>.93),wantSpr=key&&mz<-.4&&!P.adsOn&&P.slideT<=0&&!P.dive;if(wantSpr&&P.crouch&&ground){P.crouch=false;$('bCrouch').classList.remove('on')}
 // the first seconds of a sprint are the fastest. That burst fills up again while you are not sprinting.
 if(wantSpr&&ground){if(P.tacOn&&(P.tac-=dt)<=0)P.tacOn=false}else if(!wantSpr){P.tac=Math.min(TAC,P.tac+dt*.6);if(P.tac>TAC*.5)P.tacOn=true}
 P.spr+=((wantSpr&&ground?1:0)-P.spr)*Math.min(1,dt*9);P.tacK+=((wantSpr&&P.tacOn?1:0)-P.tacK)*Math.min(1,dt*7);const cy=Math.cos(P.yaw),sy=Math.sin(P.yaw);
 if(P.dive){if(ground){const f=Math.max(0,1-dt*4.5);P.vx*=f;P.vz*=f;if((P.diveT-=dt)<=0){P.dive=0;P.crouch=true;$('bCrouch').classList.add('on')}}}                   // a dive: you fly, land on your front and slide to a stop
 else if(P.slideT>0){P.slideT-=dt;P.ssp-=dt*(P.ssp>5?3.2:6.5);const k=Math.min(1,dt*1.7);P.sdx+=(-sy-P.sdx)*k;P.sdz+=(-cy-P.sdz)*k;const n=Math.hypot(P.sdx,P.sdz)||1;P.sdx/=n;P.sdz/=n;P.vx=P.sdx*P.ssp;P.vz=P.sdz*P.ssp;   // a slide: fast, then it runs out. You can steer it a little
  if(P.slideT<=0||P.ssp<=3){P.slideT=0;if(key&&mz<-.4)P.crouch=false;$('bCrouch').classList.toggle('on',P.crouch)}}
 else{const sp=(wantSpr?(P.tacOn?6.5:5.5):P.crouch?1.9:3.4)*lerp(1,.6,P.ads)*(W.heavy?.9:W.short?1:.96)*(mz>.3?.85:1),tx=(mx*.94*cy+mz*sy)*sp,tz=(-mx*.94*sy+mz*cy)*sp;
  if(ground){const k=Math.min(1,dt*(l>.05?(tx*P.vx+tz*P.vz<0?15:11):9));P.vx+=(tx-P.vx)*k;P.vz+=(tz-P.vz)*k}                                                                 // quick to start, a touch slower to stop, quickest to turn back
  else if(l>.05){const q=Math.min(7.6,Math.max(sp,P.v*.985))/sp,k=Math.min(1,dt*2.4);P.vx+=(tx*q-P.vx)*k;P.vz+=(tz*q-P.vz)*k}}                                               // in the air you steer but keep your speed
 P.x+=P.vx*dt;P.z+=P.vz*dt;NAV.push(P,.3,true);P.jbuf-=dt;
 if(!ground){P.vy-=13.5*dt;P.h+=P.vy*dt;if(P.h<=0){P.h=0;P.land=Math.min(1,-P.vy/6);P.vy=0;play('thud',{g:.25*P.land+.1,rate:1.5,wet:.05});if(P.dive){P.dive=2;P.diveT=.5;P.shake=Math.min(1,P.shake+.2);play('scuff',{g:.8,rate:.55,wet:.1});play('cloth',{g:.6,wet:.1})}else if(P.jbuf>0){P.jbuf=0;jump()}}}
 P.air+=((ground?0:1)-P.air)*Math.min(1,dt*10);P.land=Math.max(0,(P.land||0)-dt*4);P.eye+=((P.dive?.5:P.slideT>0?.82:P.crouch?1.08:1.62)-P.eye)*Math.min(1,dt*11);
 P.v=Math.hypot(P.vx,P.vz);P.sprint=P.spr>.5;P.slide=P.slideT>0||!!P.dive;P.aim=P.ads>.5;if(ground&&P.slideT<=0&&!P.dive){P.bob+=P.v*dt*2.1;P.step+=P.v*dt;if(P.step>(P.sprint?1.7:1.25)){P.step=0;snd.step(P.sprint)}}}

/* ---------- you: shooting ---------- */
// does the line hit this soldier? Returns [how far, was it the head]
function hitAt(o,d,c,r=.3){const q=d[0]*d[0]+d[2]*d[2];if(q<1e-4)return null;const t=((c.x-o[0])*d[0]+(c.z-o[2])*d[2])/q;if(t<0)return null;const y=o[1]+d[1]*t-(c.h||0),top=c.dive?.8:c.crouch?(c===P?1.3:1.52):1.84;return Math.hypot(o[0]+d[0]*t-c.x,o[2]+d[2]*t-c.z)<r&&y>.02&&y<top?[t,y>top-.3]:null}
function fire(){const W=WPN[P.wpn];if(P.reload>0||P.cool>0||P.swapT>0||P.melee>0||P.vault||P.thr>0||P.dive==1)return;if(P.ammo<=0){P.trig=false;play('click',{g:.6,wet:.05});return reload()}
 P.ammo--;P.cool=W.rate;P.kick=1;P.mf=.05;P.spr=Math.min(P.spr,.3);P.kz=rand(-1,1)*W.kick*.035;const spread=lerp(W.sp,W.ads,P.ads)*(1+(P.v>1.5?.6:0)*(1-P.ads*.5)+(P.h>0?1.5:0)+(P.slideT>0?.4:0))+P.bloom;P.bloom=Math.min(.04,P.bloom+W.sp*.22*(1-P.ads*.6));
 cam.getWorldDirection(tmp);const tp=third(),cd=tp?P.camD:0,b=[tmp.x,tmp.y,tmp.z],o=[cam.position.x+b[0]*cd,cam.position.y+b[1]*cd,cam.position.z+b[2]*cd],r=[Math.cos(P.yaw),-Math.sin(P.yaw)],k=.16*(1-P.ads),f2=fwd(P),
  m=tp&&cd>.75?[P.x+f2[0]*.6+r[0]*.16,(P.crouch?1:1.38)+P.h+b[1]*.4,P.z+f2[1]*.6+r[1]*.16]:[o[0]+b[0]*.7+r[0]*k,o[1]-.1*(1-P.ads*.6)+b[1]*.7,o[2]+b[2]*.7+r[1]*k],   // m: the end of the barrel
  rad=touch.on&&S.assist?.42:.3;   // on a touch screen with aim assist, near misses count
 if(W.rocket){launchRocket([o[0]+b[0]*.7,o[1]+b[1]*.7-.05,o[2]+b[2]*.7],b,P);PT.burst(8,{p:[o[0]-b[0]*.4+r[0]*.15,o[1]-.05,o[2]-b[2]*.4+r[1]*.15],d:[-b[0],-b[1],-b[2]],cone:.4,sp:[2,6],life:[.4,.9],s:[.15,.6],col:[.8,.8,.8],al:.25,drag:3});play('swing',{g:.9,rate:.5,wet:.2})}   // the rocket leaves; smoke blows out of the back
 else for(let i=0;i<W.pel;i++){const a=rand(0,6.283),s=Math.sqrt(Math.random())*spread,sx=Math.cos(a)*s;let d=[b[0]+r[0]*sx,b[1]+Math.sin(a)*s,b[2]+r[1]*sx];const n=Math.hypot(d[0],d[1],d[2]);d=[d[0]/n,d[1]/n,d[2]/n];
  const w=rayHit(o,d,70);let bt=w[0],best=null,head=false;for(const c of G.ch)if(c!==P&&c.alive&&c.team!==P.team){const t=hitAt(o,d,c,rad);if(t&&t[0]<bt){bt=t[0];best=c;head=t[1]}}const hp=[o[0]+d[0]*bt,o[1]+d[1]*bt,o[2]+d[2]*bt];if(i<3)tracer(m,hp);
  if(best){let dm=W.dmg*(head?(W.pel>1?1.2:1.8):1);if(P.wpn=='shotgun')dm*=clamp(1.2-bt/12,.2,1);else if(P.wpn=='smg')dm*=clamp(1.3-bt/25,.5,1);else if(P.wpn=='pistol')dm*=clamp(1.3-bt/22,.55,1);bloodFx(hp,d,head?1.4:1);damage(best,P,dm,head,'gun')}else if(i<4)impact(hp,w[1],w[2],i==0)}
 PT.burst(W.pel>1?3:1,{p:m,d:b,cone:.25,sp:[.6,1.6],life:[.4,.8],s:[.05,.3],col:[.9,.9,.9],al:.1,drag:2.5,grav:-.5});                                    // a little smoke from the muzzle
 P.rc+=W.kick*.024*(1-P.ads*.3);P.rcy+=rand(-1,1)*W.kick*.008;P.shake=Math.min(1,P.shake+W.kick*.12);play(W.snd[0],{g:W.snd[2],rate:W.snd[1],wet:.45,vary:.03});bang(m);if(tp)PT.add(m[0],m[1],m[2],0,0,0,.06,.1,.36,[9,6.4,3]);if(P.wpn=='revolver')P.cylA=(P.cylA||0)+Math.PI/3;else if(!W.rocket)casing();if(P.wpn=='shotgun'){P.pump=.45;play('cock',{g:.6,at:.22,wet:.1})}if(W.bolt){P.pump=.9;play('cock',{g:.7,at:.32,wet:.1});play('click',{g:.5,at:.66,wet:.05})}hudAmmo();if(P.ammo<=0)reload()}
function reload(){const W=WPN[P.wpn];if(mode!='play'||!P.alive||P.reload>0||P.ammo>=W.mag||P.swapT>0||P.melee>0)return;P.reload=W.rel;P.relS=0;play('lock',{g:.6,wet:.05})}
function swap(){if(mode!='play'||!P.alive||P.swapT>0||P.melee>0)return;const sd=sideOf(),pr=priOf(),o=P.wpn==pr?sd:pr;if(!o||o==P.wpn)return say('Buy a main gun in the Armory first.',2);P.reload=0;P.swapT=.4;P.swapTo=o;play('cloth',{g:.5,wet:.05})}
function equip(t){P.am[P.wpn]=P.ammo;P.wpn=t;P.ammo=P.am[t]??WPN[t].mag;P.cool=.15;P.pump=0;setView()}
function melee(){if(mode!='play'||!P.alive||P.melee>0||P.swapT>0||P.vault||P.thr>0||G.over)return;P.melee=.5;P.meleeHit=false;P.reload=0;play('swing',{g:.8,wet:.1,pan:.2})}
// Aim assist for touch screens. Near an enemy your aim slows down, is pulled gently onto them and follows them as they move. Stronger while you fire or aim.
function assist(dt){P.asF=1;if(!touch.on||!S.assist||G.over){P.asT=null;return}const cp=Math.cos(P.pitch),snap=P.snapT>0,cone=snap?.34:lerp(.17,.23,P.ads),tp=third()&&P.camD>.1,ox=tp?P.sx:P.x,oz=tp?P.sz:P.z,ey=tp?P.sy:P.eye+P.h;P.snapT-=dt;let best=null,ba=cone,by=0,bp=0;
 for(const c of G.ch)if(c!==P&&c.alive&&c.team!==P.team){const dx=c.x-ox,dz=c.z-oz,d=Math.hypot(dx,dz);if(d>34||d<.7)continue;const a0=Math.atan2(-dx,-dz)-P.yaw,dy=Math.atan2(Math.sin(a0),Math.cos(a0)),dp=Math.atan2((c.crouch?.95:1.28)+(c.h||0)-ey,d)-P.pitch,a=Math.hypot(dy*cp,dp);if(a>=ba)continue;
  const hy=(c.crouch?1.2:1.7)+(c.h||0)-ey,l=Math.hypot(d,hy);if(!NAV.los(P.x,P.z,c.x,c.z,true)||rayHit([ox,ey,oz],[dx/l,hy/l,dz/l],l)[0]<l-.4)continue;ba=a;best=c;by=dy;bp=dp}      // not through walls or crates
 if(!best){P.asT=null;return}const near=1-ba/cone,busy=P.trig||P.ads>.5,act=busy||P.ads>.3||touch.look||touch.fire||touch.id!==null,ty=Math.atan2(-(best.x-ox),-(best.z-oz));
 if(P.asT===best&&act){const w=Math.atan2(Math.sin(ty-P.asY),Math.cos(ty-P.asY));if(Math.abs(w)<.2)P.yaw+=w*(busy?.8:.5)*Math.min(1,near*2)}P.asT=best;P.asY=ty;
 P.asF=lerp(1,.5,clamp(near*1.5,0,1));if(act||snap){const s=Math.min(1,dt*(snap?16:(busy?5.5:2.4)*near));P.yaw+=by*s;P.pitch=clamp(P.pitch+bp*s,-1.35,1.35)}}
const hudAmmo=()=>{const W=WPN[P.wpn];$('amn').textContent=P.ammo;$('amm').textContent=' / '+W.mag;$('amw').textContent=W.n;$('am').className=P.ammo<=W.mag*.25?'low':'';$('bmb').textContent='Bombs '+P.bombs;$('bBomb').textContent='Bomb '+P.bombs};
function playerAct(dt){const W=WPN[P.wpn];P.cool-=dt;P.kick=Math.max(0,P.kick-dt*7);P.bloom=Math.max(0,P.bloom-dt*.09);P.rc-=P.rc*Math.min(1,dt*7);P.rcy-=P.rcy*Math.min(1,dt*7);P.pump=Math.max(0,P.pump-dt);
 const ads=P.adsOn&&P.reload<=0&&P.swapT<=0&&P.melee<=0&&P.thr<=0&&!P.vault&&P.spr<.5;P.ads=clamp(P.ads+(ads?dt:-dt)/.16,0,1);
 if(P.trig&&(W.auto||!P.shot)){P.shot=true;fire()}if(!P.trig)P.shot=false;
 if(P.reload>0){P.reload-=dt;if(!P.relS&&P.reload<W.rel*.5){P.relS=1;play('click',{g:.7,wet:.05})}if(P.reload<=0){P.ammo=W.mag;play('cock',{g:.6,wet:.05});hudAmmo()}}
 if(P.swapT>0){const was=P.swapT;P.swapT-=dt;if(was>=.2&&P.swapT<.2)equip(P.swapTo)}
 if(P.melee>0){P.melee-=dt;if(!P.meleeHit&&P.melee<.32){P.meleeHit=true;const f=fwd(P);let t=null,bd=2;for(const c of G.ch)if(c!==P&&c.alive&&c.team!==P.team){const dx=c.x-P.x,dz=c.z-P.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*f[0]+dz*f[1])/(d||1)>.5&&NAV.los(P.x,P.z,c.x,c.z)){bd=d;t=c}}if(t){P.shake=.5;play('hit',{g:.9,wet:.1});bloodFx([t.x-f[0]*.25,1.25+(t.h||0),t.z-f[1]*.25],[f[0],.1,f[1]],1.5);damage(t,P,200,false,'knife')}}}
 if(P.thr>0){const was=P.thr;P.thr-=dt;if(was>=.3&&P.thr<.3)releaseBomb()}assist(dt)}

/* ---------- one step of the game ---------- */
let hbT=0,roomT=0;
function sim(dt){if(!G.over){G.t+=dt;if(G.t>=G.len)finish()}else if((G.endT-=dt)<=0)return results();
 if(P.alive){movePlayer(dt);playerAct(dt)}
 for(const c of G.ch){if(c.alive){if(c.bot&&!G.over)bot(c,dt);if(G.t-c.lastHit>4&&c.hp<100)c.hp=Math.min(100,c.hp+dt*30)}else{c.dead.t+=dt;const q=c.drop;if(q&&q.vy!==null){q.vy-=9.8*dt;q.w.position.y+=q.vy*dt;q.w.rotation.y+=q.sp*dt;if(q.w.position.y<=.035){q.w.position.y=.035;if(q.vy<-1.6){q.vy*=-.3;q.sp*=.4;play('tink',{pos:[q.w.position.x,.05,q.w.position.z],g:.5,rate:.5,ref:3})}else q.vy=null}}if(!G.over&&(c.resp-=dt)<=0)spawn(c)}}P.fl=Math.max(0,P.fl-dt*4);
 for(const d of L.doors){let n=false;for(const c of G.ch)if(c.alive&&Math.abs(c.x-d.x)<1.6&&Math.abs(c.z-d.z)<1.8){n=true;break}d.hold=n?.9:(d.hold||0)-dt;const t=d.hold>0?1:0;if(t!=d.target){d.target=t;if(Math.random()<.3&&Math.hypot(d.x-cam.position.x,d.z-cam.position.z)<12)play(t?'creak':'creakClose',{pos:[d.x,1.2,d.z],g:.3,wet:.4})}if(d.open!=t)L.setDoor(d,clamp(d.open+(t?dt*4.5:-dt*2),0,1))}
 fxTick(dt);bombsTick(dt);rocketsTick(dt);boxesTick(dt);PT.tick(dt);MK.tick(dt);
 for(const c of G.ch){const me=c===P,W=WPN[c.wpn];if(c.alive)c.soldier.hold(wm(c),W.short);if(c.soldier.update(dt,{x:c.x,z:c.z,h:c.h,yaw:c.yaw,pitch:c.pitch,crouch:c.crouch,slide:c.slide,sprint:c.sprint,aim:c.aim,kick:c.kick,fl:c.fl,fs:c.fs,reload:c.reload>0?1-c.reload/W.rel:0,sw:me?Math.max(P.melee>0?Math.sin(Math.PI*clamp(1-P.melee/.5,0,1)):0,P.thr>0?Math.sin(Math.PI*clamp(1-P.thr/.5,0,1)):0):0,dead:c.dead,hidden:me&&P.alive&&!(third()&&P.camD>.75),tag:!me&&(S.mode==0&&c.team==P.team||c.tagT>G.t)},cam)&&!me&&Math.hypot(c.x-cam.position.x,c.z-cam.position.z)<14)snd.play('step',{pos:[c.x,.1,c.z],g:c.v>4?.5:.25,rate:c.v>4?1.08:1,wet:.25})}
 const low=P.alive?clamp(1-P.hp/60,0,1):0;if((hbT-=dt*(1+low))<=0&&low>.2){hbT=.8;snd.heart(low)}snd.chasing(low>.4&&!G.over?1:0);
 if((roomT-=dt)<=0){roomT=.3;snd.room(zoneXZ(cam.position.x,cam.position.z)=='.',.25);if(P.alive){cam.getWorldDirection(tmp);const o=[cam.position.x,cam.position.y,cam.position.z],d=[tmp.x,tmp.y,tmp.z];for(const c of G.ch)if(c!==P&&c.alive){const t=hitAt(o,d,c);if(t&&t[0]<30&&NAV.los(P.x,P.z,c.x,c.z,true))c.tagT=G.t+1}}}}
function lamps(dt){for(const f of L.fixtures){let v=1;if(f.type=='exit')v=.8;else if(f.type=='gen')v=.7+.3*Math.sin(time*3);else if(f.type=='tube'){const s=f.seed;if(f.mode=='off')v=0;else if(f.mode=='dim')v=.3+.05*Math.sin(time*2+s);else if(f.mode=='flick'){const a=Math.sin(time*11+s)*Math.sin(time*5.3+s*2.1)+.6*Math.sin(time*27+s*3);v=S.flash?.75:Math.sin(time*.37+s)<-.55?.04:a>-.25?.95:.12}f.cur+=(v-f.cur)*Math.min(1,dt*22);v=f.cur}L.setLamp(f,v)}L.flushLamps()}
function hud(dt){const r=Math.max(0,G.len-G.t),ffa=S.mode==1;$('ck').textContent=(r/60|0)+':'+String(Math.floor(r%60)).padStart(2,'0');const top=ffa?G.ch.reduce((a,c)=>c!==P&&c.kills>a?c.kills:a,0):0,sc=ffa?`<b class="b0">${P.kills}</b> <b style="font-size:20px">you · best</b> <b class="b1">${top}</b>`:`<b class="b0">${G.score[0]}</b> <b style="font-size:20px">— ${G.limit} —</b> <b class="b1">${G.score[1]}</b>`;if($('sc').dataset.h!=sc){$('sc').innerHTML=sc;$('sc').dataset.h=sc}
 const m=money(SAVE.coins);if($('topl').textContent!=m)$('topl').textContent=m;
 if(sayT>0&&(sayT-=dt)<=0)$('say').style.opacity=0;if(popT>0&&(popT-=dt)<=0)$('pop').style.opacity=0;if(G.hmT>0&&(G.hmT-=dt)<=0)$('hm').style.opacity=0;
 for(const f of G.feed)if((f.t-=dt)<=0)G.feedD=1;if(G.feedD){G.feedD=0;G.feed=G.feed.filter(f=>f.t>0);$('feed').innerHTML=G.feed.map(f=>`<div>${f.h}</div>`).join('')}
 const hp=Math.max(0,Math.ceil(P.hp));$('hpn').textContent=hp;$('hpb').firstChild.style.transform=`scaleX(${hp/100})`;$('hpb').className=hp<35?'low':'';$('arb').hidden=!(P.armor>0);$('arb').firstChild.style.transform=`scaleX(${P.armor/50})`;
 G.hurt=Math.max(0,G.hurt-dt*1.6);$('hurt').style.opacity=P.alive?clamp((1-P.hp/100)*.55+G.hurt*.3,0,.8):0;const di=$('di');for(let i=0;i<3;i++)if(G.spl[i]>0){G.spl[i]=Math.max(0,G.spl[i]-dt/2.8);$('blood').children[i].style.opacity=Math.min(.7,G.spl[i]*1.4)}if(G.wf>0||G.wfOn){G.wf=Math.max(0,G.wf-dt*1.6);G.wfOn=G.wf>0;$('wf').style.opacity=G.wf}
 {let ng=null,nd=7.5;for(const g of NADES){const q=Math.hypot(g.x-P.x,g.z-P.z);if(q<nd){nd=q;ng=g}}const gi=$('gi');if(ng&&P.alive){gi.style.opacity=1;gi.style.transform=`rotate(${-(Math.atan2(-(ng.x-P.x),-(ng.z-P.z))-P.yaw)}rad)`}else gi.style.opacity=0}   // a bomb is near: this points at it
 if(G.hurt>0&&G.hurtFrom&&P.alive){const k=G.hurtFrom,a=Math.atan2(-(k.x-P.x),-(k.z-P.z))-P.yaw;di.style.opacity=G.hurt;di.style.transform=`rotate(${-a}rad)`}else di.style.opacity=0;
 const W=WPN[P.wpn],g=6+(lerp(W.sp,W.ads,P.ads)*(1+(P.v>1.5?.6:0)+(P.h>0?1.5:0))+P.bloom)*520;$('xh').style.setProperty('--g',g.toFixed(0)+'px');$('xh').hidden=!P.alive||P.ads>.6&&(!third()||!!W.scope);{const sc=!!W.scope&&P.alive&&P.ads>.92;if($('scope').hidden==sc)$('scope').hidden=!sc}$('bot').style.opacity=P.alive?1:.3;
 if(!P.alive&&!G.over){$('dead').hidden=false;const t=`${G.killer===P?'Your own bomb':G.killer?G.killer.nm:'They'} got you<span>Back in ${Math.max(1,Math.ceil(P.resp))}</span>`;if($('dead').dataset.h!=t){$('dead').innerHTML=t;$('dead').dataset.h=t}}else $('dead').hidden=true}

/* ---------- camera and picture ---------- */
let baseFov=74,dyn=1,visT=0;
function setCam(dt){let bx=0,by=0;const fp=G&&P.alive&&mode!='title';
 if(fp){const W=WPN[P.wpn],v=Math.min(1,P.v/3.4)*(P.h>0||P.slideT>0||P.dive?0:1),am=(P.sprint?.05:.024)*(1-P.ads*.7)*(P.crouch?.75:1);by=Math.sin(P.bob*2)*am*v;bx=Math.cos(P.bob)*am*.8*v;P.shake=Math.max(0,P.shake-dt*2.4);const s=P.shake*P.shake*(S.flash?.4:1),n=a=>(Math.sin(time*47+a*9)+Math.sin(time*71+a*17))*.5,sl=P.slideT>0?1:0,dv=P.dive?1:0;
  const side=(P.vx*Math.cos(P.yaw)-P.vz*Math.sin(P.yaw));P.roll=lerp(P.roll||0,-side*.008+sl*.07+dv*.11,Math.min(1,dt*8));P.punch=Math.max(0,P.punch-dt*5);
  // through a scope the picture moves a little with your breathing: less when you crouch, more when you walk
  const sc=W.scope?P.ads*(W.scope==2?.0042:.0022)*(P.crouch?.45:1)*(1+Math.min(2,P.v)):0,sx=(Math.sin(time*.9)+.4*Math.sin(time*2.3))*sc,sy=(Math.cos(time*.7)+.4*Math.sin(time*1.9))*sc;
  cam.position.set(P.x+Math.cos(P.yaw)*bx,P.eye+P.h+by-P.land*.07+n(1)*s*.02,P.z-Math.sin(P.yaw)*bx);cam.rotation.set(P.pitch+P.rc+P.punch*.035+sy+n(2)*s*.025,P.yaw+P.rcy+sx+n(3)*s*.025,P.roll+bx*.1,'YXZ');P.camD=0;if(!third())P.camDs=0;
  // The camera behind you: over your right shoulder, closer when you aim. It comes in when a wall, a crate, the floor or the ceiling is in the way.
  // With a scope it goes to your eye.
  if(third()){const zs=W.scope?P.ads:0,want=lerp(lerp(2.3,1.6,P.ads),0,zs),rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw),e=cam.rotation,cp=Math.cos(e.x),fx=-Math.sin(e.y)*cp,fy=Math.sin(e.x),fz=-Math.cos(e.y)*cp,pv=[P.x,P.eye+P.h+lerp(lerp(.26,.32,P.ads),0,zs)-P.land*.05,P.z];
   let sh=lerp(lerp(.55,.64,P.ads),0,zs);if(sh>0)sh=Math.max(0,Math.min(sh,rayHit(pv,[rx,0,rz],sh+.22)[0]-.22));const p1=[pv[0]+rx*sh,pv[1],pv[2]+rz*sh];let d=want;if(d>0)d=Math.max(0,Math.min(d,rayHit(p1,[-fx,-fy,-fz],d+.25)[0]-.25));
   P.camDs+=(d-P.camDs)*(d<P.camDs?1:Math.min(1,dt*7));P.camD=P.camDs;P.sx=p1[0];P.sy=p1[1];P.sz=p1[2];cam.position.set(p1[0]-fx*P.camD+rx*bx*.3,p1[1]-fy*P.camD+by*.3+n(1)*s*.02,p1[2]-fz*P.camD+rz*bx*.3)}
  const fv=lerp(baseFov+P.spr*4+P.tacK*3+sl*6+dv*7,W.fov*baseFov/74,P.ads);if(Math.abs(cam.fov-fv)>.05){cam.fov+=(fv-cam.fov)*Math.min(1,dt*14);cam.updateProjectionMatrix()}snd.listen(P.x,P.eye,P.z,P.yaw)}
 else if(G){const k=G.killer&&G.killer!==P?G.killer:null;let dx=k?k.x-P.x:Math.sin(time*.3),dz=k?k.z-P.z:Math.cos(time*.3);const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;let d=3;for(;d>.6;d-=.3)if(NAV.los(P.x,P.z,P.x-dx*d,P.z-dz*d,true))break;cam.position.lerp(tmp.set(P.x-dx*d,2.2,P.z-dz*d),Math.min(1,dt*4));cam.lookAt(P.x+dx*.5,.5,P.z+dz*.5);if(Math.abs(cam.fov-baseFov)>.05){cam.fov=baseFov;cam.updateProjectionMatrix()}snd.listen(cam.position.x,1.6,cam.position.z,P.yaw)}
 fill.position.copy(cam.position);fill.intensity=.3*S.bri;let lv=.22;for(const f of L.fixtures)if(f.type=='tube'&&f.cur>.05){const q=Math.hypot(f.x-cam.position.x,f.z-cam.position.z);if(q<5)lv+=f.cur*.5*(1-q/5)}viewU.value=lerp(viewU.value,Math.min(lv,1.1),.2);if(G)poseView(dt,bx,by);
 if((visT-=dt)<=0){visT=.1;const z=zoneXZ(cam.position.x,cam.position.z),see={};for(const d of L.doors){if(d.open<.01||see[d.room])continue;for(const o of[-.5,0,.5]){let ok=true;for(const w of L.walls)if(NAV.segBox(cam.position.x,cam.position.z,d.x+o,d.z,w,-.01)){ok=false;break}if(ok){see[d.room]=1;break}}}for(const id in ROOMS)L.chunks[id].visible=!fp||id==z||!!see[id]}}
function render(){const u=post.u;fadeV+=(fadeTo-fadeV)*.08;u.time.value=time;u.fade.value=fadeV;u.gain.value=S.bri;u.fear.value=G&&P.alive?clamp(1-P.hp/70,0,1)*.5:.1;u.shake.value=0;u.tired.value=0;u.slat.value=0;u.red.value=G&&!P.alive&&!G.over?.18:0;R.shadowMap.needsUpdate=false;post.render(scene,cam)}
// Draw at the screen's real resolution (so nothing is blurry), up to a budget of pixels for Fast, Good and Best.
function resize(){const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,[1.25,2,3][S.q],Math.sqrt([1.1e6,2.6e6,4.6e6][S.q]/(w*h)))*dyn;R.setPixelRatio(1);R.setSize(Math.max(2,w*dpr|0),Math.max(2,h*dpr|0),false);post.size(R.domElement.width,R.domElement.height);cam.aspect=w/h;cam.fov=baseFov=w<h?86:74;cam.updateProjectionMatrix()}
function applyQ(){post.setMSAA(S.q==2);dyn=1;resize()}
let sdt=.016,ft=0,fn=0,good=0,skipW=1;
function frame(now){requestAnimationFrame(frame);const raw=Math.min(.05,(now-last)/1000||.016);last=now;if(document.hidden)return;sdt+=(raw-sdt)*.35;time+=sdt;U.uTime.value=time;
 if(mode=='title'){lamps(sdt);TP.forEach((p,i)=>p.update(sdt,{x:23.6+Math.abs(i-1.5)*.35,z:15.45+i*.7,yaw:Math.PI/2+(i-1.5)*.12,pitch:0,aim:i==1||i==2,crouch:i==3,tag:false},cam))}
 else if(G&&mode=='play'){sim(sdt);if(G&&mode=='play'){lamps(sdt);hud(sdt)}}
 setCam(sdt);render();
 // keep it smooth, but stay sharp: only when it gets really slow, first drop the edge smoothing, then shrink the picture a little (never below 75%)
 if(mode=='play'){ft+=raw;fn++;if(ft>2){const f=fn/ft;ft=fn=0;if(skipW)skipW=0;else if(f<34&&(post.msaa||dyn>.75)){if(post.msaa)post.setMSAA(false);else dyn=Math.max(.75,dyn*.9);good=0;skipW=1;resize()}else if(f>56&&dyn<1&&++good>2){dyn=Math.min(1,dyn*1.08);good=0;skipW=1;resize()}else if(f<56)good=0}}}

/* ---------- screens and buttons ---------- */
const scr=['title','shop','how','opts','pause','end','load'];let backTo='title';
function ui(open){for(const s of scr)$(s).hidden=s!=open;$('hud').hidden=!(G&&mode=='play');document.body.classList.toggle('t',touch.on)}
function open_(s){if(mode=='play')G.pm=mode;mode='menu';ui(s);document.exitPointerLock?.();for(const k in keys)keys[k]=false;touch.mx=touch.my=0;P.trig=false}
function close_(){mode='play';ui();lock();last=performance.now();snd.c?.resume?.()}
const pause=()=>{if(mode!='play')return;$('pq').textContent=`${P.kills} kill${P.kills==1?'':'s'}, ${P.deaths} death${P.deaths==1?'':'s'}. You have ${money(SAVE.coins)}.`;open_('pause');snd.c?.suspend?.()};
function lock(){if(touch.on)return;try{const p=$('c').requestPointerLock?.();p?.catch?.(()=>{})}catch{}}
const TP=[],tstat=()=>$('tstat').textContent=`${money(SAVE.coins)}. Kills: ${SAVE.kills}. Wins: ${SAVE.wins}. Your money and guns are saved on this device.`;
function toTitle(){clearMatch();if(vm){cam.remove(vm);vm=null}if(kvm)kvm.visible=false;mode='title';snd.chasing(0);snd.c?.resume?.();for(const f of L.fixtures)if(f.type=='tube')f.mode=f.zone=='.'&&Math.abs(f.z-16.5)<.1?(Math.abs(f.x-22.5)<.1?'flick':Math.abs(f.x-28.5)<.1?'dim':'off'):'off';for(const d of L.doors)L.setDoor(d,d.id%5==0?.6:0);
 for(const p of TP)p.root.visible=p.sh.visible=true;cam.position.set(20.5,1.45,16.1);cam.rotation.set(-.02,-Math.PI/2+.2,0,'YXZ');cam.fov=baseFov;cam.updateProjectionMatrix();tstat();ui('title');fadeV=0;fadeTo=1}
// the armory: guns, armor, finishes
function drawShop(){$('shc').textContent=money(SAVE.coins);const css=c=>`rgb(${c.map(v=>Math.round(clamp(v,0,1)*255)).join(',')})`,live=G&&P.alive&&!G.over;
 $('guns').innerHTML=Object.keys(WPN).map(k=>{const w=WPN[k],own=SAVE.guns.includes(k),on=(w.short?sideOf():priOf())==k;return`<div class="it"><span>${w.n}<small>${w.info}${own?'':' '+money(w.cost)}</small></span><button data-g="${k}" ${on||(!own&&SAVE.coins<w.cost)?'disabled':''}>${on?'In use':own?'Use':'Buy'}</button></div>`}).join('');
 $('arh').hidden=$('arm').hidden=!live;$('arm').innerHTML=`<div class="it"><span>Armor plate<small>Soaks up damage until it breaks. For this life only. ${money(ARMOR)}</small></span><button data-a="1" ${P.armor>=50||SAVE.coins<ARMOR?'disabled':''}>${P.armor>=50?'On':'Buy'}</button></div><div class="it"><span>Bombs<small>2 more to throw. For this life only. ${money(BOMB_COST)}</small></span><button data-b="1" ${P.bombs>=BOMB_MAX||SAVE.coins<BOMB_COST?'disabled':''}>${P.bombs>=BOMB_MAX?'Full':'Buy'}</button></div>`;
 $('fins').innerHTML=FIN.map((f,i)=>{const own=SAVE.own.includes(i),on=SAVE.fin==i;return`<div class="it"><i style="background:${f.chroma?'linear-gradient(90deg,#f55,#fd5,#5f8,#5cf,#b6f)':`linear-gradient(90deg,${css(f.c)},${css(f.g)})`}"></i><span>${f.n}${own?'':`<small>${money(f.cost*10)}</small>`}</span><button data-f="${i}" ${on||(!own&&SAVE.coins<f.cost*10)?'disabled':''}>${on?'In use':own?'Use':'Buy'}</button></div>`}).join('')}
function buy(b){const paid=()=>{snd.start();snd.play('coin',{g:.7})};
 if(b.dataset.g){const k=b.dataset.g,w=WPN[k];if(!SAVE.guns.includes(k)){if(SAVE.coins<w.cost)return;SAVE.coins-=w.cost;SAVE.guns.push(k);paid()}if(w.short)SAVE.side=k;else SAVE.pri=k;if(G&&P.alive){P.am[P.wpn]=P.ammo;P.wpn=k;P.ammo=P.am[k]??w.mag;P.reload=0;P.pump=0;setView()}}
 else if(b.dataset.a){if(SAVE.coins<ARMOR||!G||!P.alive)return;SAVE.coins-=ARMOR;P.armor=50;paid()}
 else if(b.dataset.b){if(SAVE.coins<BOMB_COST||!G||!P.alive||P.bombs>=BOMB_MAX)return;SAVE.coins-=BOMB_COST;P.bombs=Math.min(BOMB_MAX,P.bombs+2);hudAmmo();paid()}
 else{const i=+b.dataset.f,f=FIN[i];if(!SAVE.own.includes(i)){if(SAVE.coins<f.cost*10)return;SAVE.coins-=f.cost*10;SAVE.own.push(i);paid()}SAVE.fin=i;if(G){P.wms=null;if(P.alive)setView()}else dressTitle()}
 save();drawShop()}
function wire(){const c=(i,f)=>$(i).addEventListener('click',f);
 c('go',()=>{snd.start();newMatch()});c('again',()=>newMatch());c('etitle',toTitle);c('res',close_);c('quit',()=>{snd.c?.resume?.();toTitle()});c('bPause',pause);c('bBuy',()=>{if(mode!='play')return;backTo='play';drawShop();open_('shop')});
 const sub=(b,s,f)=>c(b,()=>{backTo=scr.find(x=>!$(x).hidden);f?.();ui(s)});sub('opt0','opts');sub('opt1','opts');sub('how0','how');sub('how1','how');sub('shop0','shop',drawShop);sub('shop1','shop',drawShop);sub('shop2','shop',drawShop);
 document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>{if(backTo=='play')return close_();if(backTo=='title')tstat();if(backTo=='end')$('er').textContent=`You have ${money(SAVE.coins)}.`;ui(backTo)}));
 for(const id of['guns','arm','fins'])$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b)buy(b)});
 const seg=(id,k,f)=>{const up=()=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+Object.values(b.dataset)[0]==S[k]));$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S[k]=+Object.values(b.dataset)[0];up();saveS();f?.()});up()};seg('diff','diff');seg('modesel','mode');seg('qual','q',applyQ);
 for(const[i,k]of[['sVol','vol'],['sSens','sens'],['sBri','bri']]){$(i).value=S[k];$(i).addEventListener('input',e=>{S[k]=+e.target.value;saveS();if(k=='vol')snd.volume(S.vol)})}for(const[i,k]of[['sFlash','flash'],['sAssist','assist'],['sBlood','blood']]){$(i).checked=S[k];$(i).addEventListener('change',e=>{S[k]=e.target.checked;saveS()})}
 $('keys').innerHTML=touch.on?'<p>Left thumb: move. Push it all the way forward to sprint. Right thumb: look.<br>You can also look around while you hold Fire.<br>Aim, Jump, Slide, Load, Swap, Knife and Bomb are the round buttons. Buy is at the top.<br>Slide while you are in the air to dive.<br>Aim assist pulls your aim onto enemies. You can turn it off in Settings.</p>':'<p>W A S D: move. Mouse: look. Shift: sprint. Space: jump and vault.<br>C: crouch, slide when you sprint, dive when you are in the air. Left click: fire. Right click: aim.<br>R: reload. Q: swap guns. V: knife. G: throw a bomb. B: armory. Esc: pause.</p>';
 addEventListener('keydown',e=>{if(mode!='play')return;if(/^(Arrow|Space|Tab)/.test(e.code))e.preventDefault();if(e.repeat)return;keys[e.code]=true;const k=e.code;if(k=='Escape'||k=='KeyP')return pause();if(k=='Space')jump();if(k=='KeyC'||k=='KeyX')crouch();if(k=='KeyR')reload();if(k=='KeyQ'||k=='Digit1'||k=='Digit2')swap();if(k=='KeyV'||k=='KeyF'||k=='KeyE')melee();if(k=='KeyG')throwBomb();if(k=='KeyB'){backTo='play';drawShop();open_('shop')}});
 addEventListener('keyup',e=>{keys[e.code]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;P.trig=false;P.adsOn=false});
 const cv=$('c');let drag=null,hadLock=false;addEventListener('mousemove',e=>{if(document.pointerLockElement==cv&&mode=='play')look(e.movementX,e.movementY,.0022)});document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement==cv)hadLock=true;else if(hadLock&&mode=='play'){hadLock=false;pause()}else hadLock=false});
 cv.addEventListener('pointerdown',e=>{if(mode!='play')return;if(e.pointerType=='mouse'){if(document.pointerLockElement!=cv){lock();drag=[e.clientX,e.clientY]}if(e.button==0)P.trig=P.alive;else if(e.button==2)P.adsOn=P.alive;return}if(!touch.on){touch.on=true;ui()}cv.setPointerCapture?.(e.pointerId);if(e.clientX<innerWidth*.45&&touch.id===null){touch.id=e.pointerId;touch.ox=e.clientX;touch.oy=e.clientY}else touch.look={id:e.pointerId,x:e.clientX,y:e.clientY}});
 addEventListener('pointermove',e=>{if(drag&&e.pointerType=='mouse'&&document.pointerLockElement!=cv){look(e.clientX-drag[0],e.clientY-drag[1],.005);drag=[e.clientX,e.clientY]}if(e.pointerId===touch.id){let x=(e.clientX-touch.ox)/48,y=(e.clientY-touch.oy)/48;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}touch.mx=x;touch.my=y;$('stick').firstChild.style.transform=`translate(${x*36}px,${y*36}px)`}else for(const t of[touch.look,touch.fire])if(t&&e.pointerId==t.id){look(e.clientX-t.x,e.clientY-t.y,.0062);t.x=e.clientX;t.y=e.clientY}});
 const up=e=>{drag=null;if(e.pointerType=='mouse'){if(e.button==0)P.trig=false;if(e.button==2)P.adsOn=false}if(e.pointerId===touch.id){touch.id=null;touch.mx=touch.my=0;$('stick').firstChild.style.transform=''}if(touch.look&&e.pointerId==touch.look.id)touch.look=null;if(touch.fire&&e.pointerId==touch.fire.id){touch.fire=null;P.trig=false}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
 const tb=(i,f)=>$(i).addEventListener('pointerdown',e=>{e.preventDefault();f(e)});tb('bFire',e=>{if(!P.alive)return;touch.fire={id:e.pointerId,x:e.clientX,y:e.clientY};$('bFire').setPointerCapture?.(e.pointerId);P.trig=true});tb('bAds',()=>{if(!P.alive)return;P.adsOn=!P.adsOn;if(P.adsOn)P.snapT=.22;$('bAds').classList.toggle('on',P.adsOn)});tb('bBomb',throwBomb);tb('bJump',jump);tb('bCrouch',crouch);tb('bReload',reload);tb('bSwap',swap);tb('bMelee',melee);
 cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('wheel',e=>{if(mode=='play')swap()},{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();snd.c?.suspend?.()}else if(mode=='title')snd.c?.resume?.()});addEventListener('resize',resize);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('The 3D picture stopped. Reload the page. Your money is saved.')})}
// the soldiers on the title screen, holding guns in the finish you picked
function dressTitle(){['ar','lmg','sniper','pistol'].forEach((t,i)=>TP[i].hold(weaponModel(t,k=>worldMat(k,FIN[SAVE.fin])),WPN[t].short))}

async function boot(){const bar=async p=>{$('lb').style.width=p*100+'%';await new Promise(r=>setTimeout(r,16))};await bar(.05);
 try{R=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'})}catch{$('lt').textContent='This device cannot show 3D games. Try another browser or a newer phone.';return}
 R.shadowMap.enabled=false;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;await document.fonts?.load?.('800 40px "Barlow Condensed"').catch(()=>{});
 T=await makeTextures(coarse?S.q>1:S.q>0,Math.min(coarse?8:16,R.capabilities.getMaxAnisotropy()),p=>bar(.05+p*.6));const F=FLOORS[1];
 scene=new THREE.Scene();scene.background=new THREE.Color('#020304');scene.fog=new THREE.FogExp2(F.look.fog,.017);cam=new THREE.PerspectiveCamera(74,1,.03,70);scene.add(cam);L=buildLevel(scene,T,!coarse);NAV=makeNav(L);U.uAmb.value.setRGB(...F.look.amb).multiplyScalar(1.5);await bar(.7);await snd.prep(p=>bar(.7+p*.2));
 flash=new THREE.SpotLight('#fff1d8',0,30,.58,.55,1.3);flash.map=cookieTexture();scene.add(flash,flash.target);fill=new THREE.PointLight('#8fa8b8',.3,6,1.5);boom=new THREE.PointLight('#ffb866',0,9,1.6);scene.add(fill,boom);
 PT=new Parts(scene,.017,viewU);flashT=flashTexture();MK=new Marks(scene,lit,Math.min(8,R.capabilities.getMaxAnisotropy()));[...$('blood').children].forEach((e,i)=>e.style.backgroundImage=`url(${MK.url(i)})`);
 nadeG=new THREE.SphereGeometry(.05,12,10).scale(1,1.25,1);nadeM=lit(new THREE.MeshStandardMaterial({color:'#3d4a2c',roughness:.55,metalness:.3}),{grime:0,ao:0});
 // every place you can walk to from the middle of the building: nobody is ever put in a closed-off corner
 {const nx=NAV.NX,nz=NAV.NZ,st=[NAV.snap(22.5,16.5)];REACH=new Uint8Array(nx*nz);REACH[st[0]]=1;while(st.length){const i=st.pop(),x=i%nx,z=i/nx|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+b,j=Z*nx+X;if(X<0||Z<0||X>=nx||Z>=nz||REACH[j]||NAV.blocked[j])continue;REACH[j]=1;st.push(j)}}}
 rkG=new THREE.CapsuleGeometry(.035,.3,4,10).rotateZ(Math.PI/2);rkM=lit(new THREE.MeshStandardMaterial({color:'#4b5a36',roughness:.5,metalness:.4}),{grime:0,ao:0});
 trG=new THREE.BoxGeometry(.012,.012,1);caseG=new THREE.CylinderGeometry(.005,.005,.02,6);caseM=new THREE.MeshBasicMaterial({color:new THREE.Color(1,.7,.25)});
 await loadPeople(Math.min(coarse?4:8,R.capabilities.getMaxAnisotropy()),coarse);for(let i=0;i<4;i++)TP.push(new Soldier(scene,i<2?0:1,'',L.glow,[0,5,1,2][i]));dressTitle();
 post=new Post(R);applyQ();wire();toTitle();await bar(.95);for(const id in ROOMS)L.chunks[id].visible=true;lamps(.016);R.compile(scene,cam);setCam(.016);render();
 await bar(1);last=performance.now();$('load').hidden=true;requestAnimationFrame(frame);
 window.__iw={get G(){return G},P,S,SAVE,NAV,WPN,get L(){return L},cam,keys,newMatch,sim,damage,kill,fire,reload,swap,melee,jump,crouch,equip,results,toTitle,sees,drawShop,get mode(){return mode},snd,FIN,touch,NADES,get PT(){return PT},get MK(){return MK},get REACH(){return REACH},throwBomb,tossBomb,explode,rayHit,assist,impact,bloodFx,ROCKETS,BOXES,addBox,openBox,launchRocket,setView,sideOf,priOf,buy,movePlayer,setCam}}
boot().catch(e=>{console.error(e);$('lt').textContent='The game could not load. Reload the page to try again.';toast('Loading failed. Reload the page.')});
