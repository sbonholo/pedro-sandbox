// Ward Warfare: a first-person shooter in the clinic. Two teams of four (or everyone for themselves),
// computer players, money for every kill, an armory to spend it in.
import * as THREE from 'three';
import {makeTextures,cookieTexture} from './textures.js';
import {buildLevel,U,ROOMS,zoneXZ,CEIL} from './level.js';
import {FLOORS} from './floors.js';
import {Post} from './post.js';
import {Sound} from './audio.js';
import {Soldier,TEAMS} from './soldier.js';
import {weaponModel,viewMat,worldMat,FIN} from './arms.js';
import {makeNav} from './nav.js';
const $=i=>document.getElementById(i),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],V=(x,y,z)=>new THREE.Vector3(x,y,z);
let toastT;const toast=m=>{$('toast').textContent=m;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,6000)};
addEventListener('error',e=>{if(e.message)toast('Something went wrong. Reload the page to try again.')});addEventListener('unhandledrejection',()=>{});
const store={get(k,d){try{return JSON.parse(localStorage.getItem('imposterward.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('imposterward.'+k,JSON.stringify(v))}catch{}}};
const coarse=matchMedia('(pointer:coarse)').matches;
const S=Object.assign({vol:.8,sens:1,bri:1.25,flash:matchMedia('(prefers-reduced-motion:reduce)').matches,q:coarse?1:2,diff:1,mode:0},store.get('set',{})),saveS=()=>store.set('set',S);
// what you keep between matches: money (coins), guns, finishes
const SAVE=Object.assign({coins:0,wins:0,rounds:0,kills:0,own:[0],fin:0,guns:['revolver'],pri:'revolver'},store.get('save',{})),save=()=>store.set('save',SAVE);if(!FIN[SAVE.fin])SAVE.fin=0;

/* ---------- easy things to change ---------- */
const LEN=300,LIMIT=[30,20],RESPAWN=3;        // seconds in a match; kills to win (team, free-for-all); seconds before you are back
const PAY={kill:100,head:50,knife:50,win:300,play:50},ARMOR=300;
// dmg per bullet, rate = seconds between shots, mag = bullets, rel = reload seconds, sp / ads = how wide the shots spread from the hip / aiming,
// kick = recoil, fov = zoom when aiming (smaller is closer), pel = pellets per shot, snd = [sound, pitch, loudness]
const WPN={
 revolver:{n:'Sheriff .357',cost:0,dmg:52,rate:.34,auto:0,mag:6,rel:1.8,sp:.02,ads:.003,kick:1.25,fov:58,pel:1,snd:['shot',1,1],short:1,info:'Two hits. Slow to fire.'},
 smg:{n:'Viper SMG',cost:600,dmg:17,rate:.068,auto:1,mag:32,rel:1.6,sp:.036,ads:.014,kick:.32,fov:60,pel:1,snd:['pop',1.25,.8],info:'Very fast. Best up close.'},
 shotgun:{n:'Bulldog 12',cost:900,dmg:15,rate:.8,auto:0,mag:6,rel:2.4,sp:.075,ads:.055,kick:1.7,fov:62,pel:8,snd:['shot',.72,1.25],info:'One blast up close.'},
 ar:{n:'Ranger AR',cost:1400,dmg:27,rate:.098,auto:1,mag:30,rel:2,sp:.028,ads:.004,kick:.5,fov:50,pel:1,snd:['pop',1,1],info:'Strong and accurate at any range.'}};
const NAMES=['Mia','Leo','Zoe','Max','Ava','Kai','Noa','Eli','Ivy','Sam','Ben','Lia','Tom','Nia'];
// acc: how well the bots shoot. react: seconds before their first shot.
const DIFF=[{acc:.4,react:.85},{acc:.62,react:.55},{acc:.92,react:.32}],D=()=>DIFF[S.diff];

const snd=new Sound();snd.vol=S.vol;
let R,scene,cam,post,L,T,NAV,flash,fill,boom,G=null,mode='load',time=0,last=0,fadeV=0,fadeTo=1;
const keys={},touch={on:coarse,id:null,mx:0,my:0,look:null},viewU={value:.5};
const P={id:0,nm:'You',bot:false,team:0,x:0,z:0,yaw:0,pitch:0,kills:0,deaths:0};
const fwd=a=>[-Math.sin(a.yaw),-Math.cos(a.yaw)],dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),money=n=>'$'+n.toLocaleString('en-US');
let sayT=0,popT=0;const say=(t,d=3)=>{$('say').textContent=t;$('say').style.opacity=1;sayT=d},pop=t=>{$('pop').textContent=t;$('pop').style.opacity=1;popT=1.6};
const play=(n,o)=>snd.play(n,o);

/* ---------- seeing and finding the way ---------- */
function sees(a,b){if(a===b||!b.alive)return false;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>34)return false;if(d>2.5){const f=fwd(a);if((dx*f[0]+dz*f[1])/d<.1)return false}return NAV.los(a.x,a.z,b.x,b.z,true)}
const free=(x,z)=>x>0&&z>0&&x<45&&z<33&&!NAV.blocked[Math.round(z*2)*NAV.NX+Math.round(x*2)]&&zoneXZ(x,z)!=' ';
const spot=()=>{for(let i=0;i<40;i++){const x=Math.round(rand(1,44)*2)/2,z=Math.round(rand(1,32)*2)/2;if(free(x,z))return[x,z]}return[22.5,16.5]};
const nearSpot=(x,z,r)=>{for(let i=0;i<12;i++){const a=Math.round((x+rand(-r,r))*2)/2,b=Math.round((z+rand(-r,r))*2)/2;if(free(a,b))return[a,b]}return spot()};
const goTo=(b,x,z,run)=>{b.path=NAV.findPath(b.x,b.z,x,z);b.pi=0;b.run=run;return!!b.path};

/* ---------- a match ---------- */
const wm=c=>{const t=c.wpn;c.wms=c.wms||{};return c.wms[t]||(c.wms[t]=weaponModel(t,k=>worldMat(k,FIN[c===P?SAVE.fin:c.fin])))};
function spawn(c){let best=spot(),bs=-1;for(let i=0;i<12;i++){const p=spot();let m=60;for(const o of G.ch)if(o.alive&&o.team!==c.team)m=Math.min(m,Math.hypot(o.x-p[0],o.z-p[1])-(NAV.los(o.x,o.z,p[0],p[1],true)?8:0));if(m>bs){bs=m;best=p}}
 Object.assign(c,{x:best[0],z:best[1],sx:best[0],sz:best[1],alive:true,hp:100,armor:0,h:0,dead:null,reload:0,kick:0,streak:0,crouch:false,slide:false,sprint:false,aim:false,lastHit:-9,hitBy:null,pitch:0,v:0});c.yaw=c.yawT=Math.atan2(-(22.5-c.x),-(16.5-c.z));
 if(c.bot){c.wpn=pick(['smg','smg','ar','ar','shotgun','revolver']);Object.assign(c,{path:null,st:'roam',tgt:null,tk:rand(0,.15),burst:0,pause:0,fireT:0,aimT:0,strT:0,str:0,stuck:0,pitchT:0})}
 else{c.wpn=SAVE.guns.includes(SAVE.pri)?SAVE.pri:'revolver';c.am={};Object.assign(c,{vx:0,vz:0,vy:0,eye:1.62,slideT:0,vault:null,ads:0,cool:0,bloom:0,rc:0,rcy:0,swapT:0,melee:0,shake:0,bob:0,step:0,spr:0,air:0,trig:false,adsOn:false,lkx:0,lky:0,swx:0,swy:0,pump:0,mf:0,land:0,roll:0});$('dead').hidden=true;setView()}
 c.ammo=WPN[c.wpn].mag;if(c===P)hudAmmo()}
function clearMatch(){if(!G)return;for(const c of G.ch)c.soldier.dispose();for(const f of FX)scene.remove(f.m);FX.length=0;G=null}
function newMatch(){clearMatch();for(const p of TP)p.root.visible=p.sh.visible=false;const names=NAMES.slice().sort(()=>Math.random()-.5),ch=[P],ffa=S.mode==1;Object.assign(P,{team:0,kills:0,deaths:0,alive:false,fin:SAVE.fin});
 for(let i=1;i<8;i++)ch.push({id:i,nm:names[i],bot:true,team:ffa?i:i<4?0:1,kills:0,deaths:0,alive:false,fin:Math.random()<.6?0:1+(Math.random()*4|0),react:rand(.8,1.25)*D().react});
 G={t:0,len:LEN,limit:LIMIT[S.mode],ch,score:[0,0],over:false,earn:0,feed:[],hurt:0};
 for(const c of ch)c.soldier=new Soldier(scene,ffa?(c===P?0:1):c.team,c.nm,L.glow);for(const c of ch)spawn(c);
 for(const f of L.fixtures)if(f.type=='tube'){const r=Math.random();f.mode=r<.08?'flick':r<.14?'dim':'on'}for(const d of L.doors){d.hold=0;d.target=0;L.setDoor(d,0)}
 $('feed').innerHTML='';mode='play';ui();fadeV=0;fadeTo=1;say(ffa?'Free-for-all. First to '+G.limit+'.':'Team Deathmatch. First team to '+G.limit+'.',3.5);play('stinger',{g:.4});lock()}

/* ---------- the weapon in your hands ---------- */
let vm=null,vmod=null,mfl=null,kvm=null,adsP=V(0,0,0);
function setView(){if(vm)cam.remove(vm);const fin=FIN[SAVE.fin],t=P.wpn,W=WPN[t];vmod=weaponModel(t,k=>viewMat(k,fin,viewU));vmod.rotation.y=Math.PI/2;vm=new THREE.Group();const u=vmod.userData,pt=p=>V(p.z,p.y,-p.x),h=pt(u.grip),glove=viewMat(8,fin,viewU,[.04,.04,.045]),slv=viewMat(9,fin,viewU,[.1,.13,.16]);
 const part=(geo,m,x,y,z)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);vm.add(q);return q},cap=(r,l,ax)=>{const g=new THREE.CapsuleGeometry(r,l,4,10);return ax=='x'?g.rotateZ(Math.PI/2):ax=='z'?g.rotateX(Math.PI/2):g},ball=(a,b,c)=>new THREE.SphereGeometry(1,16,12).scale(a,b,c);
 const arm=(x,y,z,to)=>{const a=part(new THREE.CapsuleGeometry(.04,to.length(),4,14),slv,x+to.x/2,y+to.y/2,z+to.z/2);a.quaternion.setFromUnitVectors(V(0,1,0),to.clone().normalize());part(new THREE.CylinderGeometry(.043,.043,.03,14),glove,x+to.x*.08,y+to.y*.08,z+to.z*.08).quaternion.copy(a.quaternion)};
 // right hand: palm behind the grip, three fingers round it, one along the trigger, thumb on the near side
 part(ball(.025,.037,.027),glove,h.x+.002,h.y-.012,h.z+.02);for(let i=0;i<3;i++)part(cap(.0088-i*.0005,.03,'x'),glove,h.x+.001,h.y-.002-i*.0175,h.z-.019);part(cap(.008,.034,'z'),glove,h.x+.017,h.y+.022,h.z-.03);part(cap(.0086,.03,'z'),glove,h.x-.018,h.y+.02,h.z-.004);arm(h.x+.006,h.y-.02,h.z+.04,V(.1,-.18,.34));
 // left hand: under the front of a long gun, or wrapped over the right hand on the revolver
 if(u.fore){const l=pt(u.fore);part(ball(.027,.02,.042),glove,l.x,l.y-.03,l.z);for(let i=0;i<4;i++)part(cap(.0088,.026,'y'),glove,l.x-.026,l.y-.008,l.z-.03+i*.019);part(cap(.0086,.03,'z'),glove,l.x+.026,l.y-.004,l.z-.004);arm(l.x-.006,l.y-.04,l.z+.02,V(-.2,-.2,.3))}
 else{part(ball(.03,.03,.034),glove,h.x-.012,h.y-.036,h.z+.004);for(let i=0;i<3;i++)part(cap(.0085,.034,'x'),glove,h.x-.004,h.y-.012-i*.017,h.z-.03);arm(h.x-.02,h.y-.05,h.z+.03,V(-.22,-.15,.3))}
 const m=u.muzzle;mfl=new THREE.Sprite(new THREE.SpriteMaterial({map:L.glow,color:new THREE.Color(9,6,2.4),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false}));mfl.position.set(m.z,m.y,-m.x-.04);mfl.visible=false;vm.add(mfl);
 const sc=W.short?1.3:.92,s=u.sight;vm.add(vmod);vm.scale.setScalar(sc);adsP.set(0,-s.y*sc,-.2+s.x*sc);vm.visible=false;cam.add(vm);
 if(!kvm){kvm=new THREE.Group();const k=weaponModel('knife',q=>viewMat(q,fin,viewU));k.rotation.y=Math.PI/2;kvm.add(k);const f=new THREE.Mesh(ball(.03,.036,.05),glove);f.position.set(0,-.004,.055);kvm.add(f);kvm.visible=false;cam.add(kvm)}hudAmmo()}
function poseView(dt,bx,by){if(!vm)return;const W=WPN[P.wpn],u=vmod.userData,nar=cam.aspect<1?.1:.17,a=P.ads,on=P.alive&&mode!='title';vm.visible=on;if(!on){kvm.visible=false;return}
 // the weapon lags a little behind your aim, and sways as you walk
 P.swx+=(clamp(P.lkx*.0005,-.03,.03)-P.swx)*Math.min(1,dt*9);P.swy+=(clamp(P.lky*.0005,-.03,.03)-P.swy)*Math.min(1,dt*9);P.lkx*=Math.max(0,1-dt*14);P.lky*=Math.max(0,1-dt*14);
 const k=P.kick*P.kick*W.kick*(1-a*.5),sp=P.spr*(1-a),sl=P.slideT>0?1:0,rp=P.reload>0?1-P.reload/W.rel:0,rl=rp>0?Math.sin(Math.PI*rp):0,sw=P.swapT>0?Math.sin(Math.PI*clamp(1-P.swapT/.4,0,1)):0,ml=P.melee>0?1:0,low=sw+ml+(P.vault?1:0);
 let px=lerp(nar+(W.short?0:.015),adsP.x,a)-sp*.07-P.swx*(1-a*.7),py=lerp(W.short?-.16:-.195,adsP.y,a)-sp*.03-rl*.05-low*.3+P.swy*(1-a*.7)-P.air*.02,pz=lerp(W.short?-.33:-.43,adsP.z,a)+k*.05,rx=k*.07-rl*.25+sp*.12+P.swy*.6,ry=lerp(.05,0,a)+sp*.8+P.swx*1.2,rz=sp*.25+rl*.55+sl*.28*(1-a)-P.swx*1.5*(1-a);
 const bk=(1-a*.85)*(1+sp*1.4);vm.position.set(px+bx*.5*bk,py+by*.6*bk,pz);vm.rotation.set(rx,ry,rz);
 if(u.mag){const m=clamp(Math.sin(Math.PI*clamp((rp-.12)/.6,0,1)),0,1);u.mag.position.y=-.22*m;u.mag.visible=!(rp>.3&&rp<.5)}                    // magazine out, new one in
 if(u.pump){const q=P.pump>0?Math.sin(Math.PI*clamp(1-P.pump/.45,0,1)):0;u.pump.position.x=-.07*q}                                                 // pump back and forward
 if(u.cyl){P.cylA=P.cylA||0;u.cyl.rotation.x+=(P.cylA+rl*Math.PI*2-u.cyl.rotation.x)*Math.min(1,dt*14)}
 mfl.visible=P.mf>0;P.mf-=dt;const s=rand(.16,.3)*(W.pel>1?1.5:1);mfl.scale.set(s,s,1);
 kvm.visible=ml>0;if(ml){const t=1-P.melee/.5,f=Math.sin(Math.PI*Math.min(1,t*1.4))**1.3;kvm.position.set(nar-.02-f*nar*.8,-.15+f*.05,-.28-f*.3);kvm.rotation.set(.3-f*.2,.4-f*.45,-.3)}}

/* ---------- things that flash and fly ---------- */
const FX=[],tmp=V(),tmp2=V();let trG,caseG,caseM;
function tracer(a,b){const m=new THREE.Mesh(trG,new THREE.MeshBasicMaterial({color:new THREE.Color(7,5,2.4),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));tmp.set(...a);tmp2.set(...b);m.position.copy(tmp).add(tmp2).multiplyScalar(.5);m.scale.z=tmp.distanceTo(tmp2);m.lookAt(tmp2);scene.add(m);FX.push({m,t:.09,d:.09})}
function spark(p,c){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:L.glow,color:c||new THREE.Color(6,4,1.6),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));s.position.set(...p);s.scale.setScalar(.28);scene.add(s);FX.push({m:s,t:.12,d:.12})}
function casing(){const r=[Math.cos(P.yaw),-Math.sin(P.yaw)],f=fwd(P),m=new THREE.Mesh(caseG,caseM);m.position.set(cam.position.x+f[0]*.4+r[0]*.2,cam.position.y-.12,cam.position.z+f[1]*.4+r[1]*.2);scene.add(m);FX.push({m,t:.7,d:.7,v:[r[0]*rand(1.5,2.5)+P.vx,rand(1.2,2.2),r[1]*rand(1.5,2.5)+P.vz],keep:1})}
function bang(p){boom.position.set(p[0],p[1],p[2]);boom.intensity=S.flash?6:22}
function fxTick(dt){boom.intensity=Math.max(0,boom.intensity-dt*240);for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t-=dt;if(f.v){f.v[1]-=9.8*dt;f.m.position.x+=f.v[0]*dt;f.m.position.y=Math.max(.02,f.m.position.y+f.v[1]*dt);f.m.position.z+=f.v[2]*dt;f.m.rotation.x+=dt*14;f.m.rotation.z+=dt*9}else f.m.material.opacity=Math.max(0,f.t/f.d);if(f.t<=0){scene.remove(f.m);if(!f.keep)f.m.material.dispose();FX.splice(i,1)}}}

/* ---------- hits, kills, money ---------- */
function damage(v,k,d,head,how){if(!v.alive||G.over)return;if(v.armor>0){const a=Math.min(v.armor,d*.6);v.armor-=a;d-=a}v.hp-=d;v.lastHit=G.t;v.hitBy=k;
 if(v===P){P.shake=Math.min(1,P.shake+.3);G.hurt=1;G.hurtFrom=k;play('hit',{g:.45,rate:1.5,wet:.05})}
 if(k===P){const e=$('hm');e.className=v.hp<=0?'k':'';e.style.opacity=1;G.hmT=.22;snd.tone({t:.05,f:v.hp<=0?900:1500,g:.05,type:'square'})}
 if(v.hp<=0)kill(v,k,head,how)}
function kill(v,k,head,how){const f=fwd(v),dx=k.x-v.x,dz=k.z-v.z;v.alive=false;v.hp=0;v.deaths++;v.resp=RESPAWN;v.dead={t:0,back:dx*f[0]+dz*f[1]>0,tw:rand(-.6,.6)};v.aim=v.sprint=v.crouch=v.slide=false;v.path=null;v.tgt=null;v.v=0;
 k.kills++;k.streak++;if(S.mode==0)G.score[k.team]++;play('thud',{pos:[v.x,.2,v.z],g:1,at:.4,ref:2});play('gasp',{pos:[v.x,1.4,v.z],g:.7,rate:.8});
 const cls=c=>S.mode==1?(c===P?'b0':'b1'):'b'+c.team;G.feed.unshift({h:`<b class="${cls(k)}">${k.nm}</b> ${head?'headshot':how=='knife'?'knifed':'got'} <b class="${cls(v)}">${v.nm}</b>`,t:5});G.feed.length=Math.min(G.feed.length,5);G.feedD=1;
 if(k===P){let m=PAY.kill+(head?PAY.head:0)+(how=='knife'?PAY.knife:0),t=head?'Headshot':how=='knife'?'Knife kill':'Kill';if(P.streak==3){m+=100;t='Triple kill!'}else if(P.streak>3&&P.streak%5==0){m+=200;t=P.streak+' kill streak!'}G.earn+=m;SAVE.coins+=m;SAVE.kills++;save();pop(`+${money(m)}  ${t}`);play('coin',{g:.6,wet:.1})}
 if(v===P){P.trig=false;P.adsOn=false;$('bAds').classList.remove('on');G.killer=k}
 if(S.mode==0?G.score[k.team]>=G.limit:k.kills>=G.limit)finish()}
function finish(){if(G.over)return;G.over=true;G.endT=3.5;const top=G.ch.slice().sort((a,b)=>b.kills-a.kills)[0];G.won=S.mode==0?G.score[0]>G.score[1]:top===P;G.draw=S.mode==0&&G.score[0]==G.score[1];say(G.draw?'Draw':G.won?'Victory!':'Defeat',4);snd.chasing(0);
 const n=G.won?[523,659,784,1047]:[392,330,262,196];n.forEach((f,i)=>snd.tone({t:G.won?.2:.3,f,g:.07,type:G.won?'triangle':'sawtooth',at:.3+i*(G.won?.14:.22)}))}
function results(){const bonus=PAY.play+(G.won?PAY.win:0);SAVE.coins+=bonus;SAVE.rounds++;if(G.won)SAVE.wins++;save();const ffa=S.mode==1;
 $('et').textContent=G.draw?'Draw':G.won?'Victory!':'Defeat';$('et').className=G.won?'b0':'b1';$('ep').textContent=ffa?`You got ${P.kills} kill${P.kills==1?'':'s'}.`:`Blue ${G.score[0]}, Red ${G.score[1]}. You got ${P.kills} kill${P.kills==1?'':'s'}.`;
 $('es').innerHTML='<div class="stat dimt"><span>Player</span><span>Kills / Deaths</span></div>'+G.ch.slice().sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths).map(c=>`<div class="stat${c===P?' me':''}"><span class="${ffa?(c===P?'b0':'b1'):'b'+c.team}">${c.nm}</span><span>${c.kills} / ${c.deaths}</span></div>`).join('');
 $('er').textContent=`Kills ${money(G.earn)} + ${G.won?'win':'match'} bonus ${money(bonus)}. You have ${money(SAVE.coins)}.`;mode='menu';G.pm=null;ui('end');document.exitPointerLock?.()}

/* ---------- the computer players ---------- */
function think(b){const E=G.ch.filter(o=>o.alive&&o.team!==b.team);let t=null,bd=1e9;for(const o of E){const d=dist(b,o);if(d<bd&&sees(b,o)){bd=d;t=o}}
 if(!t&&b.hitBy&&b.hitBy.alive&&G.t-b.lastHit<1.2&&NAV.los(b.x,b.z,b.hitBy.x,b.hitBy.z,true)){t=b.hitBy;bd=dist(b,t)}                              // shot from behind: turn round
 if(t){if(b.tgt!==t){b.tgt=t;b.aimT=b.react*(bd<4?.5:1);b.burst=0;b.pause=0}b.lx=t.x;b.lz=t.z;b.st='fight';return}
 if(b.st=='fight'){b.st='hunt';b.tgt=null;goTo(b,b.lx,b.lz,true);return}
 if(b.hp<45&&G.t-b.lastHit<2&&b.st!='hide'){b.st='hide';const k=b.hitBy||b;let best=spot(),bs=-1;for(let i=0;i<6;i++){const p=spot(),d=Math.hypot(p[0]-k.x,p[1]-k.z)-Math.hypot(p[0]-b.x,p[1]-b.z)*.5;if(d>bs){bs=d;best=p}}goTo(b,best[0],best[1],true);return}
 if(!b.path||b.pi>=b.path.length){const e=pick(E),p=e&&Math.random()<.7?nearSpot(e.x,e.z,7):spot();goTo(b,p[0],p[1],Math.random()<.55);b.st='roam'}}
function botFire(b,t,d){const W=WPN[b.wpn],f=fwd(b),from=[b.x+f[0]*.7,b.crouch?1:1.42,b.z+f[1]*.7];b.kick=1;if(--b.ammo<=0)b.reload=W.rel;
 let p=clamp(.8-d*.022,.1,.72)*(t.v>3?.7:1)*(t.crouch?.85:1)*(t.slide?.55:1)*((t.h||0)>.1?.6:1);if(b.wpn=='shotgun')p=clamp(1.1-d*.08,.05,.9);if(b.wpn=='revolver')p*=.8;const hit=Math.random()<p*D().acc;
 play(W.snd[0],{pos:from,g:W.snd[2]*1.1,rate:W.snd[1],ref:5,wet:.5});tracer(from,hit?[t.x,(t.crouch?.8:1.25)+(t.h||0),t.z]:[t.x+f[0]*3+rand(-.8,.8),rand(.5,2.2),t.z+f[1]*3+rand(-.8,.8)]);bang(from);
 if(hit){const head=Math.random()<.1;damage(t,b,b.wpn=='shotgun'?W.dmg*W.pel*clamp(1.15-d/11,.15,1):W.dmg*(head?1.6:1),head,'gun')}else if(t===P&&Math.random()<.5)play('tink',{pos:[P.x+rand(-1.5,1.5),1.4,P.z+rand(-1.5,1.5)],g:.5,rate:rand(.8,1.6)})}
function bot(b,dt){b.tk-=dt;b.reload-=dt;b.kick=Math.max(0,b.kick-dt*6);if(b.reload<=0&&b.ammo<=0)b.ammo=WPN[b.wpn].mag;if(b.tk<=0){b.tk=.15;think(b)}let sp=0;const W=WPN[b.wpn];
 if(b.st=='fight'&&b.tgt&&b.tgt.alive){const t=b.tgt,dx=t.x-b.x,dz=t.z-b.z,d=Math.hypot(dx,dz)||1,f=[dx/d,dz/d];b.yawT=Math.atan2(-dx,-dz);b.pitchT=Math.atan2((t.crouch?.9:1.3)-1.4,d);b.aim=d>6;b.sprint=false;b.path=null;
  if((b.strT-=dt)<=0){b.strT=rand(.5,1.5);b.str=pick([-1,1,0,-1,1]);b.crouch=d>7&&Math.random()<.3}                                               // step left and right, sometimes kneel
  const want=b.wpn=='shotgun'?4:9;let mx=-f[1]*b.str,mz=f[0]*b.str;if(d>want+3){mx+=f[0];mz+=f[1]}else if(d<2.5){mx-=f[0];mz-=f[1]}const l=Math.hypot(mx,mz);if(l>.01){sp=b.crouch?1.3:2.7;b.x+=mx/l*sp*dt;b.z+=mz/l*sp*dt}
  if((b.aimT-=dt)<=0&&b.reload<=0){if(b.burst>0){if((b.fireT-=dt)<=0){b.fireT=Math.max(W.rate,.085);b.burst--;botFire(b,t,d);if(!b.burst)b.pause=rand(.25,.7)}}else if((b.pause-=dt)<=0)b.burst=W.auto?3+(Math.random()*4|0):1}}
 else{b.aim=b.crouch=false;b.pitchT=0;if(b.path&&b.pi<b.path.length){while(b.pi<b.path.length-1&&NAV.clear(b.x,b.z,b.path[b.pi+1][0],b.path[b.pi+1][1]))b.pi++;const q=b.path[b.pi],dx=q[0]-b.x,dz=q[1]-b.z,d=Math.hypot(dx,dz);if(d<.25)b.pi++;else{sp=b.run?4.6:2.6;const s=Math.min(d,sp*dt);b.x+=dx/d*s;b.z+=dz/d*s;b.yawT=Math.atan2(-dx,-dz)}}b.sprint=sp>4}
 NAV.push(b,.27,false);for(const o of G.ch)if(o!==b&&o.alive){const dx=b.x-o.x,dz=b.z-o.z,d=Math.hypot(dx,dz);if(d<.6&&d>.001){b.x+=dx/d*(.6-d)*.5;b.z+=dz/d*(.6-d)*.5}}
 b.v=sp;const a=b.yawT-b.yaw;b.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*(b.st=='fight'?11:8));b.pitch+=(b.pitchT-b.pitch)*Math.min(1,dt*8);
 b.stuck+=dt;if(b.stuck>1.5){if(sp>0&&Math.hypot(b.x-b.sx,b.z-b.sz)<.25){b.path=null;b.str=-b.str}b.sx=b.x;b.sz=b.z;b.stuck=0}}

/* ---------- you: moving ---------- */
const look=(dx,dy,k)=>{if(!P.alive)return;k*=S.sens*lerp(1,.55,P.ads);P.yaw-=dx*k;P.pitch=clamp(P.pitch-dy*k,-1.35,1.35);P.lkx+=dx;P.lky+=dy};
// jump at something low (a bed, a table, a trolley) and you go over it
function tryVault(){const f=fwd(P);for(const b of L.boxes){if(b.h>1.15||!NAV.segBox(P.x,P.z,P.x+f[0]*.9,P.z+f[1]*.9,b))continue;let t=.3;for(;t<3.2;t+=.1){const x=P.x+f[0]*t,z=P.z+f[1]*t;if(x<b.x0-.4||x>b.x1+.4||z<b.z0-.4||z>b.z1+.4)break}
  const x1=P.x+f[0]*t,z1=P.z+f[1]*t;if(t>=3.2||!free(x1,z1)||L.walls.some(w=>NAV.segBox(P.x,P.z,x1,z1,w)))continue;P.vault={x0:P.x,z0:P.z,x1,z1,h:b.h,t:0,dur:.3+t*.13};P.slideT=0;P.crouch=false;play('cloth',{g:.7,wet:.1});play('scuff',{g:.4,at:.1});return true}return false}
function jump(){if(mode!='play'||!P.alive||P.vault||P.h>0||G.over)return;if(tryVault())return;P.vy=4.5;P.h=.001;P.crouch=false;P.slideT=0;play('scuff',{g:.25,wet:.05})}
function crouch(){if(mode!='play'||!P.alive||P.vault||G.over)return;if(P.slideT>0)return;if(P.spr>.6&&P.h<=0&&P.v>4){P.slideT=.8;const l=P.v||1;P.sdx=P.vx/l;P.sdz=P.vz/l;P.crouch=true;play('scuff',{g:.6,rate:.6,wet:.1});play('cloth',{g:.5,wet:.1})}else P.crouch=!P.crouch;$('bCrouch').classList.toggle('on',P.crouch)}
function movePlayer(dt){let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+touch.mx,mz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+touch.my,l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;l=1}
 if(P.vault){const v=P.vault,u=Math.min(1,(v.t+=dt)/v.dur),e=u*u*(3-2*u);P.x=lerp(v.x0,v.x1,e);P.z=lerp(v.z0,v.z1,e);P.h=Math.sin(Math.PI*u)*Math.max(.15,v.h-.35);P.v=3;if(u>=1){P.vault=null;P.h=0;P.vy=0;P.step=9}return}
 const ground=P.h<=0,W=WPN[P.wpn],wantSpr=(keys.ShiftLeft||keys.ShiftRight||(touch.on&&l>.93))&&mz<-.4&&!P.adsOn&&P.slideT<=0;if(wantSpr&&P.crouch&&ground){P.crouch=false;$('bCrouch').classList.remove('on')}
 P.spr+=((wantSpr&&ground?1:0)-P.spr)*Math.min(1,dt*9);const cy=Math.cos(P.yaw),sy=Math.sin(P.yaw);
 if(P.slideT>0){P.slideT-=dt;const s=lerp(3.2,7.4,clamp(P.slideT/.8,0,1));P.vx=P.sdx*s;P.vz=P.sdz*s;if(P.slideT<=0)$('bCrouch').classList.toggle('on',P.crouch)}
 else{const sp=(wantSpr?5.5:P.crouch?1.9:3.4)*lerp(1,.6,P.ads)*(W.short?1:.96),k=Math.min(1,dt*(ground?12:2.2));P.vx+=((mx*cy+mz*sy)*sp-P.vx)*k;P.vz+=((-mx*sy+mz*cy)*sp-P.vz)*k}
 P.x+=P.vx*dt;P.z+=P.vz*dt;NAV.push(P,.3,true);
 if(!ground){P.vy-=13.5*dt;P.h+=P.vy*dt;if(P.h<=0){P.h=0;P.land=Math.min(1,-P.vy/6);P.vy=0;play('thud',{g:.25*P.land+.1,rate:1.5,wet:.05})}}
 P.air+=((ground?0:1)-P.air)*Math.min(1,dt*10);P.land=Math.max(0,(P.land||0)-dt*4);P.eye+=((P.slideT>0?.82:P.crouch?1.08:1.62)-P.eye)*Math.min(1,dt*11);
 P.v=Math.hypot(P.vx,P.vz);P.sprint=P.spr>.5;P.slide=P.slideT>0;P.aim=P.ads>.5;if(ground&&P.slideT<=0){P.bob+=P.v*dt*2.1;P.step+=P.v*dt;if(P.step>(P.sprint?1.7:1.25)){P.step=0;snd.step(P.sprint)}}}

/* ---------- you: shooting ---------- */
// how far along a line you can go before a wall, a closed door, something tall, the floor or the ceiling
function wallAt(o,d,max){if(d[1]<-1e-4)max=Math.min(max,(o[1]-.02)/-d[1]);else if(d[1]>1e-4)max=Math.min(max,(CEIL-.02-o[1])/d[1]);const ok=t=>NAV.los(o[0],o[2],o[0]+d[0]*t,o[2]+d[2]*t,true);if(ok(max))return max;let lo=0,hi=max;for(let i=0;i<10;i++){const m=(lo+hi)/2;ok(m)?lo=m:hi=m}return lo}
// does the line hit this soldier? Returns [how far, was it the head]
function hitAt(o,d,c){const q=d[0]*d[0]+d[2]*d[2];if(q<1e-4)return null;const t=((c.x-o[0])*d[0]+(c.z-o[2])*d[2])/q;if(t<0)return null;const y=o[1]+d[1]*t-(c.h||0),top=c.crouch?1.3:1.84;return Math.hypot(o[0]+d[0]*t-c.x,o[2]+d[2]*t-c.z)<.3&&y>.02&&y<top?[t,y>top-.3]:null}
function fire(){const W=WPN[P.wpn];if(P.reload>0||P.cool>0||P.swapT>0||P.melee>0||P.vault)return;if(P.ammo<=0){P.trig=false;play('click',{g:.6,wet:.05});return reload()}
 P.ammo--;P.cool=W.rate;P.kick=1;P.mf=.05;P.spr=Math.min(P.spr,.3);const spread=lerp(W.sp,W.ads,P.ads)*(1+(P.v>1.5?.6:0)*(1-P.ads*.5)+(P.h>0?1.5:0)+(P.slideT>0?.4:0))+P.bloom;P.bloom=Math.min(.04,P.bloom+W.sp*.22*(1-P.ads*.6));
 const o=[cam.position.x,cam.position.y,cam.position.z];cam.getWorldDirection(tmp);const b=[tmp.x,tmp.y,tmp.z],r=[Math.cos(P.yaw),-Math.sin(P.yaw)],k=.16*(1-P.ads),m=[o[0]+b[0]*.7+r[0]*k,o[1]-.1*(1-P.ads*.6)+b[1]*.7,o[2]+b[2]*.7+r[1]*k];
 for(let i=0;i<W.pel;i++){const a=rand(0,6.283),s=Math.sqrt(Math.random())*spread,sx=Math.cos(a)*s;let d=[b[0]+r[0]*sx,b[1]+Math.sin(a)*s,b[2]+r[1]*sx];const n=Math.hypot(d[0],d[1],d[2]);d=[d[0]/n,d[1]/n,d[2]/n];
  let bt=wallAt(o,d,70),best=null,head=false;for(const c of G.ch)if(c!==P&&c.alive&&c.team!==P.team){const t=hitAt(o,d,c);if(t&&t[0]<bt){bt=t[0];best=c;head=t[1]}}const hp=[o[0]+d[0]*bt,o[1]+d[1]*bt,o[2]+d[2]*bt];if(i<3)tracer(m,hp);
  if(best){let dm=W.dmg*(head?(W.pel>1?1.2:1.8):1);if(P.wpn=='shotgun')dm*=clamp(1.2-bt/12,.2,1);else if(P.wpn=='smg')dm*=clamp(1.3-bt/25,.5,1);spark(hp,new THREE.Color(3,3,3));damage(best,P,dm,head,'gun')}else if(i<2){spark(hp);if(i==0&&Math.random()<.3)play('tink',{pos:hp,g:.35,rate:rand(.8,1.5)})}}
 P.rc+=W.kick*.024*(1-P.ads*.3);P.rcy+=rand(-1,1)*W.kick*.008;P.shake=Math.min(1,P.shake+W.kick*.12);play(W.snd[0],{g:W.snd[2],rate:W.snd[1],wet:.45,vary:.03});bang(m);if(P.wpn=='revolver')P.cylA=(P.cylA||0)+Math.PI/3;else casing();if(P.wpn=='shotgun'){P.pump=.45;play('cock',{g:.6,at:.22,wet:.1})}hudAmmo();if(P.ammo<=0)reload()}
function reload(){const W=WPN[P.wpn];if(mode!='play'||!P.alive||P.reload>0||P.ammo>=W.mag||P.swapT>0||P.melee>0)return;P.reload=W.rel;P.relS=0;play('lock',{g:.6,wet:.05})}
function swap(){if(mode!='play'||!P.alive||P.swapT>0||P.melee>0)return;const o=P.wpn=='revolver'?(SAVE.guns.includes(SAVE.pri)?SAVE.pri:'revolver'):'revolver';if(o==P.wpn)return say('Buy a gun in the Armory first.',2);P.reload=0;P.swapT=.4;P.swapTo=o;play('cloth',{g:.5,wet:.05})}
function equip(t){P.am[P.wpn]=P.ammo;P.wpn=t;P.ammo=P.am[t]??WPN[t].mag;P.cool=.15;setView()}
function melee(){if(mode!='play'||!P.alive||P.melee>0||P.swapT>0||P.vault||G.over)return;P.melee=.5;P.meleeHit=false;P.reload=0;play('swing',{g:.8,wet:.1,pan:.2})}
const hudAmmo=()=>{const W=WPN[P.wpn];$('amn').textContent=P.ammo;$('amm').textContent=' / '+W.mag;$('amw').textContent=W.n;$('am').className=P.ammo<=W.mag*.25?'low':''};
function playerAct(dt){const W=WPN[P.wpn];P.cool-=dt;P.kick=Math.max(0,P.kick-dt*7);P.bloom=Math.max(0,P.bloom-dt*.09);P.rc-=P.rc*Math.min(1,dt*7);P.rcy-=P.rcy*Math.min(1,dt*7);P.pump=Math.max(0,P.pump-dt);
 const ads=P.adsOn&&P.reload<=0&&P.swapT<=0&&P.melee<=0&&!P.vault&&P.spr<.5;P.ads=clamp(P.ads+(ads?dt:-dt)/.16,0,1);
 if(P.trig&&(W.auto||!P.shot)){P.shot=true;fire()}if(!P.trig)P.shot=false;
 if(P.reload>0){P.reload-=dt;if(!P.relS&&P.reload<W.rel*.5){P.relS=1;play('click',{g:.7,wet:.05})}if(P.reload<=0){P.ammo=W.mag;play('cock',{g:.6,wet:.05});hudAmmo()}}
 if(P.swapT>0){const was=P.swapT;P.swapT-=dt;if(was>=.2&&P.swapT<.2)equip(P.swapTo)}
 if(P.melee>0){P.melee-=dt;if(!P.meleeHit&&P.melee<.32){P.meleeHit=true;const f=fwd(P);let t=null,bd=2;for(const c of G.ch)if(c!==P&&c.alive&&c.team!==P.team){const dx=c.x-P.x,dz=c.z-P.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*f[0]+dz*f[1])/(d||1)>.5&&NAV.los(P.x,P.z,c.x,c.z)){bd=d;t=c}}if(t){P.shake=.5;play('hit',{g:.9,wet:.1});damage(t,P,200,false,'knife')}}}}

/* ---------- one step of the game ---------- */
let hbT=0,roomT=0;
function sim(dt){if(!G.over){G.t+=dt;if(G.t>=G.len)finish()}else if((G.endT-=dt)<=0)return results();
 if(P.alive){movePlayer(dt);playerAct(dt)}
 for(const c of G.ch){if(c.alive){if(c.bot&&!G.over)bot(c,dt);if(G.t-c.lastHit>4&&c.hp<100)c.hp=Math.min(100,c.hp+dt*30)}else{c.dead.t+=dt;if(!G.over&&(c.resp-=dt)<=0)spawn(c)}}
 for(const d of L.doors){let n=false;for(const c of G.ch)if(c.alive&&Math.abs(c.x-d.x)<1.6&&Math.abs(c.z-d.z)<1.8){n=true;break}d.hold=n?.9:(d.hold||0)-dt;const t=d.hold>0?1:0;if(t!=d.target){d.target=t;if(Math.random()<.3&&Math.hypot(d.x-cam.position.x,d.z-cam.position.z)<12)play(t?'creak':'creakClose',{pos:[d.x,1.2,d.z],g:.3,wet:.4})}if(d.open!=t)L.setDoor(d,clamp(d.open+(t?dt*4.5:-dt*2),0,1))}
 fxTick(dt);
 for(const c of G.ch){const me=c===P,W=WPN[c.wpn];c.soldier.hold(c.alive?wm(c):null,W.short);if(c.soldier.update(dt,{x:c.x,z:c.z,h:c.h,yaw:c.yaw,pitch:c.pitch,crouch:c.crouch,slide:c.slide,sprint:c.sprint,aim:c.aim,kick:c.kick,reload:!me&&c.reload>0?1-c.reload/W.rel:0,dead:c.dead,hidden:me&&P.alive,tag:!me&&(S.mode==0&&c.team==P.team||c.tagT>G.t)},cam)&&!me&&Math.hypot(c.x-cam.position.x,c.z-cam.position.z)<14)snd.play('step',{pos:[c.x,.1,c.z],g:c.v>4?.5:.25,rate:c.v>4?1.08:1,wet:.25})}
 const low=P.alive?clamp(1-P.hp/60,0,1):0;if((hbT-=dt*(1+low))<=0&&low>.2){hbT=.8;snd.heart(low)}snd.chasing(low>.4&&!G.over?1:0);
 if((roomT-=dt)<=0){roomT=.3;snd.room(zoneXZ(cam.position.x,cam.position.z)=='.',.25);if(P.alive){cam.getWorldDirection(tmp);const o=[cam.position.x,cam.position.y,cam.position.z],d=[tmp.x,tmp.y,tmp.z];for(const c of G.ch)if(c!==P&&c.alive){const t=hitAt(o,d,c);if(t&&t[0]<30&&NAV.los(P.x,P.z,c.x,c.z,true))c.tagT=G.t+1}}}}
function lamps(dt){for(const f of L.fixtures){let v=1;if(f.type=='exit')v=.8;else if(f.type=='gen')v=.7+.3*Math.sin(time*3);else if(f.type=='tube'){const s=f.seed;if(f.mode=='off')v=0;else if(f.mode=='dim')v=.3+.05*Math.sin(time*2+s);else if(f.mode=='flick'){const a=Math.sin(time*11+s)*Math.sin(time*5.3+s*2.1)+.6*Math.sin(time*27+s*3);v=S.flash?.75:Math.sin(time*.37+s)<-.55?.04:a>-.25?.95:.12}f.cur+=(v-f.cur)*Math.min(1,dt*22);v=f.cur}L.setLamp(f,v)}L.flushLamps()}
function hud(dt){const r=Math.max(0,G.len-G.t),ffa=S.mode==1;$('ck').textContent=(r/60|0)+':'+String(Math.floor(r%60)).padStart(2,'0');const top=ffa?G.ch.reduce((a,c)=>c!==P&&c.kills>a?c.kills:a,0):0,sc=ffa?`<b class="b0">${P.kills}</b> <b style="font-size:20px">you · best</b> <b class="b1">${top}</b>`:`<b class="b0">${G.score[0]}</b> <b style="font-size:20px">— ${G.limit} —</b> <b class="b1">${G.score[1]}</b>`;if($('sc').dataset.h!=sc){$('sc').innerHTML=sc;$('sc').dataset.h=sc}
 const m=money(SAVE.coins);if($('topl').textContent!=m)$('topl').textContent=m;
 if(sayT>0&&(sayT-=dt)<=0)$('say').style.opacity=0;if(popT>0&&(popT-=dt)<=0)$('pop').style.opacity=0;if(G.hmT>0&&(G.hmT-=dt)<=0)$('hm').style.opacity=0;
 for(const f of G.feed)if((f.t-=dt)<=0)G.feedD=1;if(G.feedD){G.feedD=0;G.feed=G.feed.filter(f=>f.t>0);$('feed').innerHTML=G.feed.map(f=>`<div>${f.h}</div>`).join('')}
 const hp=Math.max(0,Math.ceil(P.hp));$('hpn').textContent=hp;$('hpb').firstChild.style.transform=`scaleX(${hp/100})`;$('hpb').className=hp<35?'low':'';$('arb').hidden=!(P.armor>0);$('arb').firstChild.style.transform=`scaleX(${P.armor/50})`;
 G.hurt=Math.max(0,G.hurt-dt*1.6);$('hurt').style.opacity=P.alive?clamp((1-P.hp/100)*.55+G.hurt*.3,0,.8):0;const di=$('di');if(G.hurt>0&&G.hurtFrom&&P.alive){const k=G.hurtFrom,a=Math.atan2(-(k.x-P.x),-(k.z-P.z))-P.yaw;di.style.opacity=G.hurt;di.style.transform=`rotate(${-a}rad)`}else di.style.opacity=0;
 const W=WPN[P.wpn],g=6+(lerp(W.sp,W.ads,P.ads)*(1+(P.v>1.5?.6:0)+(P.h>0?1.5:0))+P.bloom)*520;$('xh').style.setProperty('--g',g.toFixed(0)+'px');$('xh').hidden=!P.alive||P.ads>.6;$('bot').style.opacity=P.alive?1:.3;
 if(!P.alive&&!G.over){$('dead').hidden=false;const t=`${G.killer?G.killer.nm:'They'} got you<span>Back in ${Math.max(1,Math.ceil(P.resp))}</span>`;if($('dead').dataset.h!=t){$('dead').innerHTML=t;$('dead').dataset.h=t}}else $('dead').hidden=true}

/* ---------- camera and picture ---------- */
let baseFov=74,dyn=1,visT=0;
function setCam(dt){let bx=0,by=0;const fp=G&&P.alive&&mode!='title';
 if(fp){const v=Math.min(1,P.v/3.4)*(P.h>0||P.slideT>0?0:1),am=(P.sprint?.05:.024)*(1-P.ads*.7);by=Math.sin(P.bob*2)*am*v;bx=Math.cos(P.bob)*am*.8*v;P.shake=Math.max(0,P.shake-dt*2.4);const s=P.shake*P.shake*(S.flash?.4:1),n=a=>(Math.sin(time*47+a*9)+Math.sin(time*71+a*17))*.5,sl=P.slideT>0?1:0;
  const side=(P.vx*Math.cos(P.yaw)-P.vz*Math.sin(P.yaw));P.roll=lerp(P.roll||0,-side*.008+sl*.07,Math.min(1,dt*8));
  cam.position.set(P.x+Math.cos(P.yaw)*bx,P.eye+P.h+by-P.land*.07+n(1)*s*.02,P.z-Math.sin(P.yaw)*bx);cam.rotation.set(P.pitch+P.rc+n(2)*s*.025,P.yaw+P.rcy+n(3)*s*.025,P.roll+bx*.1,'YXZ');
  const fv=lerp(baseFov+P.spr*4+sl*6,WPN[P.wpn].fov*baseFov/74,P.ads);if(Math.abs(cam.fov-fv)>.05){cam.fov+=(fv-cam.fov)*Math.min(1,dt*14);cam.updateProjectionMatrix()}snd.listen(P.x,P.eye,P.z,P.yaw)}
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
 $('guns').innerHTML=Object.keys(WPN).map(k=>{const w=WPN[k],own=SAVE.guns.includes(k),on=SAVE.pri==k;return`<div class="it"><span>${w.n}<small>${w.info}${own?'':' '+money(w.cost)}</small></span><button data-g="${k}" ${on||(!own&&SAVE.coins<w.cost)?'disabled':''}>${on?'In use':own?'Use':'Buy'}</button></div>`}).join('');
 $('arh').hidden=$('arm').hidden=!live;$('arm').innerHTML=`<div class="it"><span>Armor plate<small>Soaks up damage until it breaks. For this life only. ${money(ARMOR)}</small></span><button data-a="1" ${P.armor>=50||SAVE.coins<ARMOR?'disabled':''}>${P.armor>=50?'On':'Buy'}</button></div>`;
 $('fins').innerHTML=FIN.map((f,i)=>{const own=SAVE.own.includes(i),on=SAVE.fin==i;return`<div class="it"><i style="background:${f.chroma?'linear-gradient(90deg,#f55,#fd5,#5f8,#5cf,#b6f)':`linear-gradient(90deg,${css(f.c)},${css(f.g)})`}"></i><span>${f.n}${own?'':`<small>${money(f.cost*10)}</small>`}</span><button data-f="${i}" ${on||(!own&&SAVE.coins<f.cost*10)?'disabled':''}>${on?'In use':own?'Use':'Buy'}</button></div>`}).join('')}
function buy(b){const paid=()=>{snd.start();snd.play('coin',{g:.7})};
 if(b.dataset.g){const k=b.dataset.g,w=WPN[k];if(!SAVE.guns.includes(k)){if(SAVE.coins<w.cost)return;SAVE.coins-=w.cost;SAVE.guns.push(k);paid()}SAVE.pri=k;if(G&&P.alive){P.am[P.wpn]=P.ammo;P.wpn=k;P.ammo=P.am[k]??w.mag;P.reload=0;setView()}}
 else if(b.dataset.a){if(SAVE.coins<ARMOR||!G||!P.alive)return;SAVE.coins-=ARMOR;P.armor=50;paid()}
 else{const i=+b.dataset.f,f=FIN[i];if(!SAVE.own.includes(i)){if(SAVE.coins<f.cost*10)return;SAVE.coins-=f.cost*10;SAVE.own.push(i);paid()}SAVE.fin=i;if(G){P.wms=null;if(P.alive)setView()}else dressTitle()}
 save();drawShop()}
function wire(){const c=(i,f)=>$(i).addEventListener('click',f);
 c('go',()=>{snd.start();newMatch()});c('again',()=>newMatch());c('etitle',toTitle);c('res',close_);c('quit',()=>{snd.c?.resume?.();toTitle()});c('bPause',pause);c('bBuy',()=>{if(mode!='play')return;backTo='play';drawShop();open_('shop')});
 const sub=(b,s,f)=>c(b,()=>{backTo=scr.find(x=>!$(x).hidden);f?.();ui(s)});sub('opt0','opts');sub('opt1','opts');sub('how0','how');sub('how1','how');sub('shop0','shop',drawShop);sub('shop1','shop',drawShop);sub('shop2','shop',drawShop);
 document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>{if(backTo=='play')return close_();if(backTo=='title')tstat();if(backTo=='end')$('er').textContent=`You have ${money(SAVE.coins)}.`;ui(backTo)}));
 for(const id of['guns','arm','fins'])$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b)buy(b)});
 const seg=(id,k,f)=>{const up=()=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+Object.values(b.dataset)[0]==S[k]));$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S[k]=+Object.values(b.dataset)[0];up();saveS();f?.()});up()};seg('diff','diff');seg('modesel','mode');seg('qual','q',applyQ);
 for(const[i,k]of[['sVol','vol'],['sSens','sens'],['sBri','bri']]){$(i).value=S[k];$(i).addEventListener('input',e=>{S[k]=+e.target.value;saveS();if(k=='vol')snd.volume(S.vol)})}$('sFlash').checked=S.flash;$('sFlash').addEventListener('change',e=>{S.flash=e.target.checked;saveS()});
 $('keys').innerHTML=touch.on?'<p>Left thumb: move. Push it all the way forward to sprint. Right thumb: look.<br>You can also look around while you hold Fire.<br>Aim, Jump, Slide, Load, Swap and Knife are the round buttons. Buy is at the top.</p>':'<p>W A S D: move. Mouse: look. Shift: sprint. Space: jump and vault.<br>C: crouch, or slide when you sprint. Left click: fire. Right click: aim.<br>R: reload. Q: swap guns. V: knife. B: armory. Esc: pause.</p>';
 addEventListener('keydown',e=>{if(mode!='play')return;if(/^(Arrow|Space|Tab)/.test(e.code))e.preventDefault();if(e.repeat)return;keys[e.code]=true;const k=e.code;if(k=='Escape'||k=='KeyP')return pause();if(k=='Space')jump();if(k=='KeyC'||k=='KeyX')crouch();if(k=='KeyR')reload();if(k=='KeyQ'||k=='Digit1'||k=='Digit2')swap();if(k=='KeyV'||k=='KeyF'||k=='KeyE')melee();if(k=='KeyB'){backTo='play';drawShop();open_('shop')}});
 addEventListener('keyup',e=>{keys[e.code]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;P.trig=false;P.adsOn=false});
 const cv=$('c');let drag=null,hadLock=false;addEventListener('mousemove',e=>{if(document.pointerLockElement==cv&&mode=='play')look(e.movementX,e.movementY,.0022)});document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement==cv)hadLock=true;else if(hadLock&&mode=='play'){hadLock=false;pause()}else hadLock=false});
 cv.addEventListener('pointerdown',e=>{if(mode!='play')return;if(e.pointerType=='mouse'){if(document.pointerLockElement!=cv){lock();drag=[e.clientX,e.clientY]}if(e.button==0)P.trig=P.alive;else if(e.button==2)P.adsOn=P.alive;return}if(!touch.on){touch.on=true;ui()}cv.setPointerCapture?.(e.pointerId);if(e.clientX<innerWidth*.45&&touch.id===null){touch.id=e.pointerId;touch.ox=e.clientX;touch.oy=e.clientY}else touch.look={id:e.pointerId,x:e.clientX,y:e.clientY}});
 addEventListener('pointermove',e=>{if(drag&&e.pointerType=='mouse'&&document.pointerLockElement!=cv){look(e.clientX-drag[0],e.clientY-drag[1],.005);drag=[e.clientX,e.clientY]}if(e.pointerId===touch.id){let x=(e.clientX-touch.ox)/48,y=(e.clientY-touch.oy)/48;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}touch.mx=x;touch.my=y;$('stick').firstChild.style.transform=`translate(${x*36}px,${y*36}px)`}else for(const t of[touch.look,touch.fire])if(t&&e.pointerId==t.id){look(e.clientX-t.x,e.clientY-t.y,.0062);t.x=e.clientX;t.y=e.clientY}});
 const up=e=>{drag=null;if(e.pointerType=='mouse'){if(e.button==0)P.trig=false;if(e.button==2)P.adsOn=false}if(e.pointerId===touch.id){touch.id=null;touch.mx=touch.my=0;$('stick').firstChild.style.transform=''}if(touch.look&&e.pointerId==touch.look.id)touch.look=null;if(touch.fire&&e.pointerId==touch.fire.id){touch.fire=null;P.trig=false}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
 const tb=(i,f)=>$(i).addEventListener('pointerdown',e=>{e.preventDefault();f(e)});tb('bFire',e=>{if(!P.alive)return;touch.fire={id:e.pointerId,x:e.clientX,y:e.clientY};$('bFire').setPointerCapture?.(e.pointerId);P.trig=true});tb('bAds',()=>{if(!P.alive)return;P.adsOn=!P.adsOn;$('bAds').classList.toggle('on',P.adsOn)});tb('bJump',jump);tb('bCrouch',crouch);tb('bReload',reload);tb('bSwap',swap);tb('bMelee',melee);
 cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('wheel',e=>{if(mode=='play')swap()},{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();snd.c?.suspend?.()}else if(mode=='title')snd.c?.resume?.()});addEventListener('resize',resize);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('The 3D picture stopped. Reload the page. Your money is saved.')})}
// the soldiers on the title screen, holding guns in the finish you picked
function dressTitle(){['ar','smg','shotgun','revolver'].forEach((t,i)=>TP[i].hold(weaponModel(t,k=>worldMat(k,FIN[SAVE.fin])),WPN[t].short))}

async function boot(){const bar=async p=>{$('lb').style.width=p*100+'%';await new Promise(r=>setTimeout(r,16))};await bar(.05);
 try{R=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'})}catch{$('lt').textContent='This device cannot show 3D games. Try another browser or a newer phone.';return}
 R.shadowMap.enabled=false;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;await document.fonts?.load?.('800 40px "Barlow Condensed"').catch(()=>{});
 T=await makeTextures(coarse?S.q>1:S.q>0,Math.min(coarse?8:16,R.capabilities.getMaxAnisotropy()),p=>bar(.05+p*.6));const F=FLOORS[1];
 scene=new THREE.Scene();scene.background=new THREE.Color('#020304');scene.fog=new THREE.FogExp2(F.look.fog,.017);cam=new THREE.PerspectiveCamera(74,1,.03,70);scene.add(cam);L=buildLevel(scene,T,!coarse);NAV=makeNav(L);U.uAmb.value.setRGB(...F.look.amb).multiplyScalar(1.5);await bar(.7);await snd.prep(p=>bar(.7+p*.2));
 flash=new THREE.SpotLight('#fff1d8',0,30,.58,.55,1.3);flash.map=cookieTexture();scene.add(flash,flash.target);fill=new THREE.PointLight('#8fa8b8',.3,6,1.5);boom=new THREE.PointLight('#ffb866',0,9,1.6);scene.add(fill,boom);
 trG=new THREE.BoxGeometry(.012,.012,1);caseG=new THREE.CylinderGeometry(.005,.005,.02,6);caseM=new THREE.MeshBasicMaterial({color:new THREE.Color(1,.7,.25)});
 for(let i=0;i<4;i++)TP.push(new Soldier(scene,i<2?0:1,'',L.glow));dressTitle();
 post=new Post(R);applyQ();wire();toTitle();await bar(.95);for(const id in ROOMS)L.chunks[id].visible=true;lamps(.016);R.compile(scene,cam);setCam(.016);render();
 await bar(1);last=performance.now();$('load').hidden=true;requestAnimationFrame(frame);
 window.__iw={get G(){return G},P,S,SAVE,NAV,WPN,get L(){return L},cam,keys,newMatch,sim,damage,kill,fire,reload,swap,melee,jump,crouch,equip,results,toTitle,sees,drawShop,get mode(){return mode},snd,FIN}}
boot().catch(e=>{console.error(e);$('lt').textContent='The game could not load. Reload the page to try again.';toast('Loading failed. Reload the page.')});
