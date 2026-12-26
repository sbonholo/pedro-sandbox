// BREACHPOINT: Global Operations. This file is the player's side of the game: it draws the world, shows your hands
// and weapon, plays the sound, reads the controls and sends them to the match as commands. The match itself (who hit
// whom, who won the round) is decided in shared/sim.js, reached only through net.js.
import * as THREE from 'three';
import {makeTextures} from './textures.js';
import {buildWorld,buildSky,U,SUN} from './world.js';
import {OLD_DISTRICT as MAP,zoneAt} from './shared/map.js';
import {WEAPONS,MODES,ATK,DEF,SIDE,EYE,EYE_C,PLANT,DEFUSE,LADDER} from './shared/sim.js';
import {OPS,OUTFITS,FINISHES,GLOVES,rankIx} from './shared/catalog.js';
import {Server,LocalTransport,buildLobby} from './net.js';
import {Post} from './post.js';
import {Sound} from './audio.js';
import {Soldier,loadSculpt,paintSculpt,clothMaterial} from './soldier.js';
import {weaponModel,gunMat} from './arms.js';
import {Parts,Marks,Tracers,flashTexture} from './fx.js';
import {Input} from './input.js';
import {loadProfile,saveProfile,applyResult} from './profile.js';
import {makeUI} from './ui.js';
import hR from '../gen/handR.bin';import hL from '../gen/handL.bin';import hS from '../gen/handS.bin';import hK from '../gen/handK.bin';
const $=i=>document.getElementById(i),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),rand=(a,b)=>a+Math.random()*(b-a),V=(x,y,z)=>new THREE.Vector3(x,y,z);
let toastT;const toast=(m,ms=5000)=>{$('toast').textContent=m;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,ms)};
addEventListener('error',e=>{if(e.message)toast('Something went wrong. Reload the page to try again.')});addEventListener('unhandledrejection',()=>{});
const PF=loadProfile(),S=PF.set,save=()=>saveProfile(PF),coarse=matchMedia('(pointer:coarse)').matches;

/* ---------- picture quality ---------- */
// px: how many pixels are drawn, sh: size of the shadow picture, rng: how far shadows reach, every: redraw shadows every n frames
const QUAL=[{n:'Low',px:1.3e6,sh:1024,rng:34,msaa:0,bloom:1,rays:0,every:3},{n:'Medium',px:2.3e6,sh:2048,rng:44,msaa:1,bloom:1,rays:0,every:2},{n:'High',px:4.2e6,sh:4096,rng:56,msaa:1,bloom:1,rays:1,every:1},{n:'Ultra',px:8.4e6,sh:4096,rng:68,msaa:1,bloom:1,rays:1,every:1}];
const autoQ=()=>coarse?((navigator.deviceMemory||4)<4?0:1):2;let qi=S.q<0?autoQ():S.q,Q=QUAL[qi],dyn=1,slowT=0,fastT=0;
// When frames come slowly the game first gives up extras (light shafts, smooth edges, fresh shadows) and only last, and only a little, sharpness.
// shed: how many of those steps have been taken. A screen that is simply limited to 30 pictures a second gains nothing from them, so they are undone.
const SHED=[{},{rays:0,every:2},{rays:0,every:2,msaa:0},{rays:0,every:3,msaa:0,sh:.5,dyn:.88},{rays:0,every:3,msaa:0,sh:.5,bloom:0,dyn:.78}];let shed=0,adapt=true,shedFps=0,shedT=0;
const eff=()=>{const s=SHED[shed];return{...Q,...s,sh:Math.max(1024,Q.sh*(s.sh||1)),msaa:s.msaa??Q.msaa,rays:s.rays??Q.rays,bloom:s.bloom??Q.bloom,every:Math.max(Q.every,s.every||1)}};let E=eff();
const canvas=$('gl');let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false})}catch{toast('This browser cannot show 3D graphics (WebGL). Try another browser.',60000);throw 0}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(S.fov,1,.035,1500);cam.rotation.order='YXZ';scene.add(cam);const post=new Post(renderer);let ENV=null;
function resize(){const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,3,Math.sqrt(Q.px/(w*h)))*dyn*S.scale;renderer.setPixelRatio(pr);renderer.setSize(w,h,false);post.size(Math.max(2,w*pr|0),Math.max(2,h*pr|0));cam.aspect=w/h;cam.updateProjectionMatrix()}
function applyEff(){E=eff();dyn=SHED[shed].dyn||1;post.setMSAA(!!E.msaa);post.bloom=!!E.bloom&&S.bloom;post.rays=!!E.rays&&S.rays;if(ENV)ENV.setShadow(E.sh,E.rng);needResize=true}
function applyQuality(){qi=S.q<0?autoQ():S.q;Q=QUAL[qi];shed=0;adapt=true;applyEff();resize()}
let needResize=false;addEventListener('resize',()=>needResize=true);   // the picture is resized at the start of a frame, never after drawing (that would show one black frame)

/* ---------- match state ---------- */
let state='load',server=null,net=null,sim=null,me=null,cfg=null,paused=false,tMatch=0,over=null,W=null,snd=new Sound(),parts,marks,tracers,T=null,UI=null;
const input=new Input(canvas,S,{pause:()=>setPause(true),esc:()=>UI.back(),score:v=>UI.score(v),loadout:()=>{if(state=='match'&&!over){setPause(true);UI.loadout()}}});
const look={yaw:0,pitch:0},views=[],camY={v:1.6},shake={v:0},hurtK={v:0},flashK={v:0},spec={id:-1,t:0},stats={shots:0,hits:0,hs:0,kills:0,mvps:0};
const hw={},tmp=V(0,0,0),tmp2=V(0,0,0),q1=new THREE.Quaternion();

/* ---------- operators ---------- */
const opOf=id=>OPS.find(o=>o.id==id)||OPS[0],palFor=(opId,outfit='std')=>(OUTFITS.find(o=>o.id==outfit)||OUTFITS[0]).f(opOf(opId).pal);
const finOf=id=>FINISHES.find(f=>f.id==id)||FINISHES[0];
const shadowOnly=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
// what a player looks like: the sculpt of their side, their operator's colours, their weapons
class View{constructor(p,i){this.p=p;this.i=i;this.kind=-1;this.guns={};this.kick=0;this.fl=0;this.fs=1;this.sw=0;this.dead=null;this.flashT=0}
 build(){const p=this.p,kind=sim.R.obj?sim.sideOf(p):sim.R.ffa||sim.R.train?p.id%2:p.team;if(kind==this.kind&&this.sol)return;this.kind=kind;this.sol?.dispose();const d=cfg.players[p.id]||{},opId=(d.ops||[])[kind]||OPS.filter(o=>o.kind==kind)[p.id%4].id,outfit=p===me?PF.eq.outfit:'std',ally=p!==me&&!sim.foes(me,p);
  this.sol=new Soldier(scene,kind,palFor(opId,outfit),opId+outfit,p.name,ally?'#58c8dc':'#ff6a52',T.blob);this.sol.mesh.castShadow=true;this.ally=ally;this.fin=p===me?finOf(PF.eq.finish):FINISHES[p.dummy?0:p.id%4];this.guns={};this.setMine()}
 setMine(){if(this.p!==me)return;this.sol.mesh.material=me.alive?shadowOnly:clothMaterial();this.sol.sh.material.opacity=me.alive?0:.42}
 gun(id){if(!this.guns[id]){const g=weaponModel(WEAPONS[id].model,k=>gunMat(k,this.fin));g.traverse(o=>{if(o.isMesh)o.castShadow=true});this.guns[id]=g}return this.guns[id]}
 update(dt){const p=this.p,s=this.sol,w=p.w[p.cur];if(!s)return;this.kick=Math.max(0,this.kick-dt*7);this.fl=Math.max(0,this.fl-dt*4);this.sw=Math.max(0,this.sw-dt*3);const mine=p===me&&p.alive;
  if(p.alive&&w){s.hold(this.gun(w.id),WEAPONS[w.id].slot>0);s.wg.visible=!mine}if(this.dead)this.dead.t+=dt;
  const foot=s.update(dt,{x:p.x,z:p.z,h:p.y,yaw:p.yaw,pitch:p.pitch,crouch:p.cr>.5,sprint:p.spr,aim:p.ads>.4||p.sinceShot<.6,kick:this.kick,reload:p.rel?p.rel.t/p.rel.dur:0,sw:this.sw,fl:this.fl,fs:this.fs,dead:p.alive?null:this.dead,hidden:!p.alive&&p.deadT>(p.dummy?1.2:14),tag:this.ally&&p.alive},cam);
  if(mine)s.wg.visible=false;return foot}
 dispose(){this.sol?.dispose();this.sol=null}}

/* ---------- your own hands and weapon ---------- */
const HAND={R:hR,L:hL,S:hS,K:hK},handGeo={};
const handFor=k=>{const op=opOf(sim?(sim.R.obj?(sim.sideOf(me)==ATK?PF.eq.opA:PF.eq.opD):PF.eq.opA):PF.eq.opA),pal=palFor(op.id,PF.eq.outfit),gl=GLOVES.find(g=>g.id==PF.eq.glove)||GLOVES[0],key=k+op.id+PF.eq.outfit+gl.id;
 if(!handGeo[key]){HAND[k+'_']=HAND[k+'_']||loadSculpt(HAND[k]);handGeo[key]=paintSculpt(HAND[k+'_'],{1:pal[1],2:[.03,.03,.032],4:gl.c,8:pal[8]},false);handGeo[key].boundingSphere=new THREE.Sphere(V(0,0,.2),1)}const m=new THREE.Mesh(handGeo[key],clothMaterial());m.receiveShadow=true;m.frustumCulled=false;return m};
const pt=p=>V(p.z,p.y,-p.x);
const VM={root:new THREE.Group(),cur:null,id:null,bob:0,sx:0,sy:0,kick:0,ads:0,land:0,block:0,low:1,flash:null,light:null,models:{}};cam.add(VM.root);
function charm(id){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:id=='star'?0xc79a3a:id=='die'?0xe8e2d2:0x9aa2a8,metalness:id=='die'?0:.9,roughness:.35});g.add(new THREE.Mesh(new THREE.CylinderGeometry(.0012,.0012,.03,5),gunMat(7,FINISHES[0])));g.children[0].position.y=-.015;
 const b=new THREE.Mesh(id=='die'?new THREE.BoxGeometry(.016,.016,.016):id=='star'?new THREE.CylinderGeometry(.012,.012,.003,5).rotateX(Math.PI/2):new THREE.BoxGeometry(.014,.024,.002),m);b.position.y=-.04;b.rotation.set(.3,.5,.2);g.add(b);return g}
function vmBuild(id){const Wp=WEAPONS[id],g=new THREE.Group(),fin=finOf(PF.eq.finish),mod=weaponModel(Wp.model,k=>gunMat(k,fin)),u=mod.userData;mod.rotation.y=Math.PI/2;mod.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.frustumCulled=false}});g.add(mod);
 const h=pt(u.grip);if(Wp.melee){const k=handFor('K');k.position.copy(h);g.add(k)}else{const r=handFor('R');r.position.copy(h);g.add(r);if(u.fore){const l=handFor('L');l.position.copy(pt(u.fore));g.add(l)}else{const l=handFor('S');l.position.copy(h);g.add(l)}}
 if(PF.eq.charm!='none'&&!Wp.melee){const c=charm(PF.eq.charm);c.position.copy(pt(V(u.grip.x+.07,u.grip.y+.05,.02)));g.add(c);g.userData.charm=c}
 const sight=u.sight?pt(u.sight):pt(V(u.grip.x,u.grip.y+.1,0));g.userData={...g.userData,mod,u,hip:Wp.melee?[.1,-.09,-.3]:Wp.slot==1?[.09,-.118,-.44]:[.118,-.166,-.475],ads:[-sight.x,-sight.y-.002,-sight.z-(Wp.slot==1?.36:Wp.scope?.1:.19)],muzzle:u.muzzle?pt(u.muzzle):V(0,0,-.3)};
 if(Wp.melee){mod.rotation.set(0,Math.PI/2,0);g.userData.hip=[.12,-.1,-.34];g.rotation.set(.5,.25,0)}g.visible=false;VM.root.add(g);return g}
function vmSet(id){if(VM.id===id)return;VM.id=id;if(VM.cur)VM.cur.visible=false;VM.cur=VM.models[id]||(VM.models[id]=vmBuild(id));VM.cur.visible=true;VM.low=1}
function vmClear(){for(const k in VM.models)VM.root.remove(VM.models[k]);VM.models={};VM.cur=null;VM.id=null}
function vmInit(){const t=flashTexture();VM.flash=new THREE.Sprite(new THREE.SpriteMaterial({map:t,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false,color:new THREE.Color(3,2.2,1.2)}));VM.flash.visible=false;VM.flash.renderOrder=8;VM.root.add(VM.flash);VM.light=new THREE.PointLight(new THREE.Color(1,.75,.4),0,14,1.6);scene.add(VM.light)}
function vmUpdate(dt,inp){const p=me,w=p.w[p.cur],Wp=WEAPONS[w.id];vmSet(w.id);const g=VM.cur,d=g.userData,a=VM.ads=p.ads,hs=Math.hypot(p.vx,p.vz),mv=clamp(hs/4.7,0,1.4)*(p.ground?1:.2);
 VM.bob+=dt*hs*1.55;VM.kick=Math.max(0,VM.kick-dt*(Wp.auto?13:8));VM.land=Math.max(0,VM.land-dt*4);VM.sx+=(clamp(-inp.dyaw*1.1,-.011,.011)-VM.sx)*Math.min(1,dt*10);VM.sy+=(clamp(inp.dpitch*1.1,-.011,.011)-VM.sy)*Math.min(1,dt*10);
 // close to a wall: the weapon comes up and back so it does not poke through
 const f=sim.aim(p,0);sim.L.ray(p.x,sim.eye(p),p.z,f[0],f[1],f[2],1.2,hw);VM.block+=((hw.m?clamp((1-hw.t)/.5,0,1):0)-VM.block)*Math.min(1,dt*10);
 const down=p.swT>0?clamp(p.swT/.42,0,1):p.act||p.throwT>0?1:0;VM.low+=(down-VM.low)*Math.min(1,dt*(down>VM.low?16:9));const spr=p.spr?1:0;VM.spr=(VM.spr||0)+(spr-(VM.spr||0))*Math.min(1,dt*8);
 const rel=p.rel?p.rel.t/p.rel.dur:0,rk=rel?Math.sin(Math.PI*clamp(rel*1.15,0,1)):0,bk=S.bob?1:.3,bx=Math.sin(VM.bob)*.0065*mv*(1-a*.85)*bk,by=-Math.abs(Math.cos(VM.bob))*.0055*mv*(1-a*.85)*bk,B=VM.block*(1-a*.5),sp=VM.spr*(1-a),breath=Math.sin(tMatch*1.3)*.0012*(1-a*.6);
 g.position.set(lerp(d.hip[0],d.ads[0],a)+bx+VM.sx-sp*.05,lerp(d.hip[1],d.ads[1],a)+by+VM.sy+breath-VM.land*.02-VM.low*.2-rk*.07-sp*.03-B*.03,lerp(d.hip[2],d.ads[2],a)+VM.kick*(Wp.melee?-.12:Wp.auto?.011:.034)*(1-a*.5)+B*.13);
 const br=Wp.melee?[.5,.25,0]:[0,0,0];g.rotation.set(br[0]+VM.kick*(Wp.melee?-.9:Wp.auto?.006:.035)*(1-a*.6)+VM.sy*1.2-VM.low*.7-rk*.35+B*.75-sp*.22,br[1]+VM.sx*1.6+sp*.6+rk*.12,-VM.sx*2+rk*.5+bx*2);
 // moving parts: the magazine comes out during a reload, the slide and the pump work with each shot
 const u=d.u;if(u.mag)u.mag.position.y=-clamp(Math.sin(Math.PI*clamp((rel-.15)/.5,0,1)),0,1)*.16;if(u.slide)u.slide.position.x=-VM.kick*.03;if(u.pump)u.pump.position.x=-Math.sin(Math.PI*clamp((p.sinceShot-.18)/.5,0,1))*.07;if(u.bolt)u.bolt.rotation.x=-Math.sin(Math.PI*clamp((p.sinceShot-.25)/.9,0,1))*.9;if(u.cyl)u.cyl.rotation.x+=VM.kick>0.9?Math.PI/3:0;
 if(d.charm)d.charm.rotation.z=Math.sin(tMatch*3)*.15+VM.sx*8;
 const scoped=Wp.scope&&a>.8;g.visible=!scoped;post.u.scope.value+=((scoped?1:0)-post.u.scope.value)*Math.min(1,dt*14);$('scope').style.opacity=post.u.scope.value;$('xh').style.opacity=(Wp.melee||scoped||a>.5&&!Wp.scope||p.act)?0:1;
 if(VM.flashT>0){VM.flashT-=dt;VM.flash.visible=!scoped;VM.flash.position.copy(d.muzzle).applyEuler(g.rotation).add(g.position);VM.flash.position.z-=.04;const s=rand(.16,.26)*(Wp.pel?1.5:1);VM.flash.scale.set(s,s,1);VM.flash.material.rotation=Math.random()*6.28;VM.light.intensity=14}else{VM.flash.visible=false;VM.light.intensity=0}
 input.zoomK=lerp(1,S.adsSens/Wp.zoom,a)}
const vmMuzzle=()=>{if(!VM.cur)return cam.position.clone();return tmp.copy(VM.cur.userData.muzzle).applyEuler(VM.cur.rotation).add(VM.cur.position).applyMatrix4(cam.matrixWorld).clone()};

/* ---------- small things in the world: grenades in the air, the charge, flashes at other muzzles ---------- */
const nadeMesh=[],flashes=[];let chargeObj=null,smokeT=0;
function initProps(){const g=new THREE.SphereGeometry(.055,10,8).scale(1,1.25,1),m=new THREE.MeshStandardMaterial({color:0x2a3324,roughness:.6,metalness:.3});for(let i=0;i<8;i++){const o=new THREE.Mesh(g,m);o.castShadow=true;o.visible=false;scene.add(o);nadeMesh.push(o)}
 const ft=flashTexture();for(let i=0;i<8;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ft,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,color:new THREE.Color(3,2.2,1.2)}));s.visible=false;s.renderOrder=8;scene.add(s);flashes.push({s,t:0})}
 chargeObj=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(.34,.12,.24),new THREE.MeshStandardMaterial({color:0x23282c,roughness:.5,metalness:.4}));body.position.y=.06;body.castShadow=true;const stripe=new THREE.Mesh(new THREE.BoxGeometry(.345,.03,.245),new THREE.MeshStandardMaterial({color:0xd88a1e,roughness:.6}));stripe.position.y=.06;
 const led=new THREE.Mesh(new THREE.SphereGeometry(.018,8,6),new THREE.MeshBasicMaterial({color:new THREE.Color(6,.3,.2)}));led.position.set(.1,.13,0);const ant=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.3,5),body.material);ant.position.set(-.12,.26,.08);chargeObj.add(body,stripe,led,ant);chargeObj.userData.led=led;chargeObj.visible=false;scene.add(chargeObj)}
function muzzleFlashAt(x,y,z){const f=flashes.sort((a,b)=>a.t-b.t)[0];f.t=.05;f.s.visible=true;f.s.position.set(x,y,z);const s=rand(.35,.6);f.s.scale.set(s,s,1);f.s.material.rotation=Math.random()*6.28}

/* ---------- effects when a bullet hits something ---------- */
const DUST={stone:[.62,.58,.52],ground:[.5,.47,.43],wood:[.5,.38,.24],cloth:[.6,.55,.42],metal:[.5,.5,.5]};
function impact(x,y,z,nx,ny,nz,m,near){const n=[nx,ny,nz],p=[x+nx*.03,y+ny*.03,z+nz*.03],c=DUST[m]||DUST.stone;
 parts.burst(near?5:3,{p,d:n,sp:[.6,2.2],cone:.6,life:[.35,.8],s:[.05,.28],col:c,al:.55,grav:-.3,drag:2.5});parts.burst(near?5:2,{p,d:n,sp:[1.5,5],cone:.7,life:[.25,.6],s:[.012,.006],col:mul3(c,.8),al:1,grav:9,hard:.8,floor:1});
 if(m=='metal')parts.burst(6,{p,d:n,sp:[3,9],cone:.5,life:[.08,.25],s:[.012,.004],col:[3,1.9,.7],grav:6});marks.add(m=='wood'?2:m=='metal'?3:0,[x,y,z],n,m=='metal'?.09:rand(.1,.16))}
const mul3=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
function explode(x,y,z,big){const p=[x,y+.2,z],k=big?2.2:1;parts.burst(big?40:22,{p,sp:[2,9*k],cone:1,up:2,life:[.25,.6],s:[.3*k,1.3*k],col:[3,1.6,.5],grav:-1,drag:3});parts.burst(big?46:26,{p,sp:[1,5*k],cone:1,up:1.5,life:[1.2,3.2],s:[.5*k,2.6*k],col:[.2,.19,.18],al:.75,grav:-.6,drag:1.6});
 parts.burst(big?60:34,{p,sp:[4,16*k],cone:1,up:3,life:[.5,1.3],s:[.03,.012],col:[.3,.27,.24],al:1,grav:12,hard:.8,floor:1});parts.burst(24,{p,sp:[6,20],cone:1,up:2,life:[.15,.5],s:[.02,.006],col:[3,2,.8],grav:8});marks.add(1,[x,.0,z],[0,1,0],big?5:2.6,90);
 const d=Math.hypot(cam.position.x-x,cam.position.z-z);shake.v=Math.max(shake.v,clamp((big?26:14)/(d+2),0,big?1.4:.8))}

/* ---------- starting and ending a match ---------- */
let lastOpt=null;
function startMatch(opt){lastOpt=opt;const rating=clamp(rankIx(PF.rp)/2.7,0,3);cfg=buildLobby({name:PF.name,rating,loadout:{pri:PF.eq.pri,sec:PF.eq.sec,gear:PF.eq.gear},ops:[PF.eq.opA,PF.eq.opD]},opt);return cfg}
function beginMatch(){server=new Server(cfg,MAP);net=new LocalTransport(server,0);sim=net.state;me=sim.P[0];over=null;tMatch=0;paused=false;Object.assign(stats,{shots:0,hits:0,hs:0,kills:0,mvps:0});
 for(const v of views)v.dispose();views.length=0;sim.P.forEach((p,i)=>{const v=new View(p,i);views.push(v);v.build()});vmClear();parts.clear();marks.clear();look.yaw=me.yaw;look.pitch=0;camY.v=me.y+EYE;spec.id=-1;
 state='match';input.active=true;input.reset();UI.matchStart();menuShow(false);snd.music(false);if(!coarse)input.lock();handle(net.take())}
function endMatch(){const R=sim.R,won=R.ffa?over.winner===me.id:over.winner===me.team,mine=sim.score[me.team],theirs=sim.score[1-me.team];let res=null;
 if(!R.train){res=applyResult(PF,{mode:sim.modeId,ranked:!!R.ranked&&!lastOpt.custom,won,me,mvps:stats.mvps,time:Math.round(tMatch),score:R.ffa?[me.kills,Math.max(...sim.P.filter(p=>p!==me).map(p=>p.kills))]:[mine,theirs]})}
 state='result';input.active=false;input.unlock();snd.music(false);won?snd.win():snd.lose();if(res?.rankUp)setTimeout(()=>snd.rankup(),1400);UI.results(won,res)}
function leaveMatch(){for(const v of views)v.dispose();views.length=0;vmClear();server=net=sim=me=null;chargeObj.visible=false;nadeMesh.forEach(n=>n.visible=false);post.u.scope.value=0;post.u.hurt.value=0;post.u.flash.value=0;post.u.grey.value=0;state='menu';input.active=false;input.unlock();UI.matchEnd();menuShow(true);snd.music(true)}
function setPause(on){if(state!='match'||over)return;if(on==paused)return;paused=on;if(on){input.unlock();input.fire=false;UI.pause(true)}else{UI.pause(false);if(!coarse)input.lock()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state=='match')setPause(true);snd.c?.suspend?.()}else snd.c?.resume?.()});

/* ---------- what happened in the match since the last frame ---------- */
const WSHORT=id=>id=='frag'?'FRAG':WEAPONS[id]?.n.split(' ')[0]||'CHARGE';
function handle(evs){for(const e of evs){const p=e.id!=null?sim.P[e.id]:null,v=p?views[p.id]:null,mine=p===me;
  if(e.t=='shot'){const Wp=WEAPONS[e.w],ex=e.ox+e.dx*e.d,ey=e.oy+e.dy*e.d,ez=e.oz+e.dz*e.d,dm=Math.hypot(e.ox-me.x,e.oz-me.z);
   if(e.first){if(mine){snd.play(Wp.snd,{g:.9,wet:.3,vary:.04});VM.kick=1;VM.flashT=.045;stats.shots++;if(Wp.model!='revolver'){const ej=vmMuzzle().lerp(cam.position,.55),rx=Math.cos(look.yaw),rz=-Math.sin(look.yaw),sp=rand(1.2,2.4);parts.add(ej.x+rx*.03,ej.y-.02,ej.z+rz*.03,rx*sp+rand(-.4,.4),rand(1.4,2.6),rz*sp+rand(-.4,.4),.7,.009,.009,[.9,.7,.3],1,12,0,.9,1)}}   // the spent case flips out to the right
    else{snd.play(Wp.snd,{pos:[e.ox,e.oy,e.oz],g:1.5,ref:7,occ:!sim.L.los(me.x,me.z,e.ox,e.oz),wet:.5});muzzleFlashAt(e.ox+e.dx*.9,e.oy-.08+e.dy*.9,e.oz+e.dz*.9)}if(v)v.kick=1}
   tracers.add(mine&&me.alive?vmMuzzle().toArray():[e.ox+e.dx*.9,e.oy-.08,e.oz+e.dz*.9],[ex,ey,ez]);
   if(e.hit=='p'){parts.burst(5,{p:[ex,ey,ez],d:[-e.dx,-e.dy,-e.dz],sp:[1,4],cone:.7,life:[.12,.3],s:[.02,.006],col:[2.4,1.7,.8],grav:5});parts.burst(3,{p:[ex,ey,ez],d:[-e.dx,.2,-e.dz],sp:[.4,1.4],cone:.8,life:[.3,.6],s:[.06,.3],col:[.5,.46,.4],al:.45,drag:2});if(e.first)snd.play('thud',{pos:[ex,ey,ez],g:.7,ref:3})}
   else if(e.hit){impact(ex,ey,ez,e.nx,e.ny,e.nz,e.hit,dm<25);if(e.first&&Math.hypot(ex-me.x,ez-me.z)<45)snd.play(e.hit=='metal'?'metal':e.hit=='wood'?'wood':'stone',{pos:[ex,ey,ez],g:.7,ref:4});if(e.hit=='metal'&&Math.random()<.3)snd.play('ric',{pos:[ex,ey,ez],g:.5,ref:4})}
   if(!mine&&e.first&&sim.foes(me,p)&&me.alive){const t=clamp((me.x-e.ox)*e.dx+(camY.v-e.oy)*e.dy+(me.z-e.oz)*e.dz,0,e.d),d=Math.hypot(e.ox+e.dx*t-me.x,e.oy+e.dy*t-camY.v,e.oz+e.dz*t-me.z);if(d<1.6&&t>3)snd.play('whiz',{g:.5,pan:rand(-.6,.6),wet:.1})}}
  else if(e.t=='hurt'){if(v){v.fl=1;v.fs=Math.random()<.5?1:-1}if(mine){hurtK.v=Math.min(1,hurtK.v+e.dmg/60);shake.v=Math.max(shake.v,.1);if(e.by!=null&&e.by!==me.id)UI.dmgFrom(Math.atan2(-e.dx,-e.dz)+Math.PI-look.yaw)}
   if(e.by===me.id&&!mine){UI.hit(e.kill,e.zone=='head');snd.play(e.zone=='head'?'ding':'tick',{g:e.zone=='head'?.6:.8,wet:0,vary:.02});if(sim.R.train)UI.dmgNum?.(e.dmg)}}
  else if(e.t=='kill'){const by=e.by!=null?sim.P[e.by]:null;if(v){const d=p.dead||{};v.dead={t:0,back:d.back,tw:rand(-.7,.7),dx:d.dx||0,dz:d.dz||0,push:e.w=='frag'?2.2:.35,spin:rand(-.5,.5),hz:rand(-.4,.4),arm:[rand(-.2,1),rand(.3,1.2),rand(-.2,1),rand(.3,1.2)],el:[rand(-1.4,-.2),rand(-1.4,-.2)]};v.setMine()}
   UI.feed(by,p,WSHORT(e.w||''),e.hs);if(by===me&&!mine){stats.kills++;if(e.hs)stats.hs++;UI.killed(p.name,e.hs);snd.play('ding',{g:.35,rate:.75,wet:0,at:.06})}
   if(mine){spec.id=-1;spec.t=0;spec.by=by?by.id:-1;post.u.scope.value=0;input.adsTog=false;$('bAim').classList.remove('on');if(VM.cur)VM.cur.visible=false;VM.id=null;VM.flash.visible=false}}
  else if(e.t=='spawn'){if(v){v.dead=null;v.build();v.setMine()}if(mine){look.yaw=me.yaw;look.pitch=0;camY.v=me.y+EYE;hurtK.v=0;vmClearIfLook()}}
  else if(e.t=='step'){if(mine)snd.play('step',{g:e.spr?.5:.34,wet:.15,pan:(input.sd=!input.sd)?.15:-.15});else if(e.loud){const d=Math.hypot(e.x-me.x,e.z-me.z);if(d<24)snd.play('step',{pos:[e.x,.1,e.z],g:e.spr?1.5:1.1,ref:2.5,occ:!sim.L.los(me.x,me.z,e.x,e.z)})}}
  else if(e.t=='jump'){if(mine)snd.play('cloth',{g:.5,wet:.1})}else if(e.t=='land'){if(mine){snd.play('land',{g:.7,wet:.15});VM.land=1}else snd.play('land',{pos:[e.x,.1,e.z],g:1,ref:2.5})}
  else if(e.t=='reload'){const Wp=WEAPONS[e.w];if(mine){snd.play('magout',{g:.7,wet:.1,at:Wp.rel*.12});snd.play('magin',{g:.8,wet:.1,at:Wp.rel*.62});snd.play('bolt',{g:.6,wet:.1,at:Wp.rel*.85})}else snd.play('magout',{pos:[p.x,1,p.z],g:.7,ref:2})}
  else if(e.t=='dry'){if(mine)snd.play('dry',{g:.7,wet:0})}else if(e.t=='switch'){if(mine)snd.play('cloth',{g:.45,wet:.05,rate:1.3})}
  else if(e.t=='knife'){if(v)v.sw=1;if(mine){VM.kick=1;snd.play('swish',{g:.7,wet:.1});if(e.hit)snd.play('thud',{g:.8,wet:.1,at:.05})}else snd.play('swish',{pos:[p.x,1.2,p.z],g:.8,ref:2})}
  else if(e.t=='nade'){if(e.k=='pull'){if(mine)snd.play('pin',{g:.6,wet:.05});if(v)v.sw=1}else if(e.k=='throw'){if(mine)snd.play('swish',{g:.6,wet:.1})}else if(e.k=='bounce')snd.play('bounce',{pos:[e.x,e.y,e.z],g:.8,ref:3})
   else if(e.k=='boom'){explode(e.x,e.y,e.z);snd.play('boom',{pos:[e.x,e.y,e.z],g:2.2,ref:9,wet:.6})}else if(e.k=='smoke')snd.play('hiss',{pos:[e.x,e.y,e.z],g:1.2,ref:5})
   else if(e.k=='flash'){snd.play('bang',{pos:[e.x,e.y,e.z],g:2,ref:8,wet:.5});parts.add(e.x,e.y+.2,e.z,0,0,0,.14,3,6,[4,4,4])}}
  else if(e.t=='blind'){if(mine){flashK.v=Math.max(flashK.v,e.dur);snd.tone({f:3900,f2:3600,t:Math.min(3,e.dur),g:.05})}}
  else if(e.t=='charge'){const c=sim.charge;if(e.k=='planted'){UI.banner('CHARGE PLANTED','Point '+e.site,sim.sideOf(me)==ATK?'w':'l',2.4);snd.play('arm',{pos:[e.x,.2,e.z],g:1.6,ref:8});snd.horn();snd.music(true,true)}
   else if(e.k=='beep')snd.play('beep',{pos:[e.x,.2,e.z],g:1.1,ref:7,vary:0})
   else if(e.k=='boom'){explode(e.x,.2,e.z,true);snd.play('boom',{pos:[e.x,1,e.z],g:3,ref:16,wet:.7,rate:.8})}else if(e.k=='defused')snd.play('defused',{g:.9,wet:.3})
   else if(e.k=='drop'&&sim.sideOf(me)==ATK)UI.radio('TEAM','Charge down at '+(zoneAt(MAP,e.x,e.z)||'the street')+'.');else if(e.k=='pickup'&&sim.sideOf(me)==ATK)UI.radio('TEAM',mine?'You have the charge.':p.name+' has the charge.');
   else if((e.k=='planting'||e.k=='defusing')&&!mine&&sim.foes(me,p)&&Math.hypot(p.x-me.x,p.z-me.z)<18)snd.play('arm',{pos:[p.x,.3,p.z],g:.5,ref:4,rate:1.4})}
  else if(e.t=='phase'){if(e.phase=='freeze'){for(const w of views){w.dead=null;w.build()}vmClear();marks.clear();const atk=sim.sideOf(me)==ATK;UI.banner('ROUND '+e.round,atk?(e.carrier===me.id?'You carry the charge. Plant it at A or B.':'Attack. Get the charge to A or B.'):'Defend points A and B.','',sim.R.freeze);snd.music(false);UI.roundStart()}
   else{UI.banner(sim.R.obj?'GO':'FIGHT','','',1.1);snd.horn()}}
  else if(e.t=='round'){const won=e.team===me.team,why={eliminated:won?'Enemy team eliminated':'Your team was eliminated',time:'Time ran out',detonated:'The charge went off',defused:'The charge was defused'}[e.why];UI.banner(won?'ROUND WON':'ROUND LOST',why,won?'w':'l',4.4);won?snd.win():snd.lose();snd.music(false);if(e.mvp===me.id)stats.mvps++}
  else if(e.t=='half'){UI.banner('SWITCHING SIDES','You now '+(sim.sideOf(me)==ATK?'attack':'defend'),'',5);snd.horn()}
  else if(e.t=='over'){over={winner:e.winner,t:0};input.fire=false}
  else if(e.t=='radio'){if(p.team===me.team&&!sim.R.ffa)UI.radio(p.name,e.msg)}
  else if(e.t=='gg'){if(mine){vmClear();toast('Next weapon: '+WEAPONS[LADDER[e.lvl]].n,2200);snd.ui('click')}}}}
const vmClearIfLook=()=>{if(VM.kindKey!==PF.eq.finish+PF.eq.glove+PF.eq.charm+PF.eq.outfit+(sim.R.obj?sim.sideOf(me):0)){vmClear();VM.kindKey=PF.eq.finish+PF.eq.glove+PF.eq.charm+PF.eq.outfit+(sim.R.obj?sim.sideOf(me):0)}};

/* ---------- one frame of a match ---------- */
function matchFrame(dt){tMatch+=dt;const inp=input.read();
 // help for thumbs: near an enemy the aim slows down and is drawn a little toward them
 let target=null;if(me.alive&&(coarse||input.touch)&&S.assist){let best=.11;const f=sim.aim(me,0),ey=sim.eye(me);for(const q of sim.P){if(!q.alive||!sim.foes(me,q))continue;const dx=q.x-me.x,dy=q.y+1.2-ey,dz=q.z-me.z,d=Math.hypot(dx,dy,dz);if(d>45)continue;const an=Math.acos(clamp((dx*f[0]+dy*f[1]+dz*f[2])/d,-1,1));if(an<best&&sim.sees(me,q)){best=an;target={q,dx,dy,dz,d,an}}}
  if(target){const slow=lerp(.45,1,target.an/.11);inp.dyaw*=slow;inp.dpitch*=slow;if(inp.fire||inp.ads||Math.abs(inp.mx)+Math.abs(inp.mz)>.2){const k=Math.min(1,dt*1.5);look.yaw+=wrap(Math.atan2(-target.dx,-target.dz)-look.yaw)*k;look.pitch+=(Math.atan2(target.dy,Math.hypot(target.dx,target.dz))-look.pitch)*k*.8}}}
 look.yaw=wrap(look.yaw+inp.dyaw);look.pitch=clamp(look.pitch+inp.dpitch,-1.45,1.45);
 let slot=inp.slot;if(inp.swap&&me.alive){const n=[0,1,2].filter(i=>me.w[i]);slot=n[(n.indexOf(me.cur)+1)%n.length];if(slot==2&&n.length>2&&!sim.R.gun)slot=0}
 let fire=inp.fire;if(S.autofire&&coarse&&target&&target.an<clamp(.5/target.d,.012,.05))fire=true;
 if(!over)net.send({t:'cmd',mx:inp.mx,mz:inp.mz,yaw:look.yaw,pitch:look.pitch,fire,ads:inp.ads,jump:inp.jump,crouch:inp.crouch,sprint:inp.sprint,reload:inp.reload,use:inp.use,nade:inp.nade,slot});
 server.tick(over?dt*.35:dt);handle(net.take());
 if(over){over.t+=dt;post.u.grey.value=Math.min(.6,over.t*.5);if(over.t>3.2)return endMatch()}
 // everyone's body
 for(const v of views){const foot=v.update(dt)}
 // camera: your own eyes, or after you are down, a team-mate's shoulder
 const sh=shake.v=Math.max(0,shake.v-dt*2.2),sx=Math.sin(tMatch*31)*sh*.012,sy=Math.cos(tMatch*27)*sh*.012;
 if(me.alive){const ty=me.y+lerp(EYE,EYE_C,me.cr);camY.v=Math.abs(ty-camY.v)>.6||!me.ground?ty:camY.v+(ty-camY.v)*Math.min(1,dt*16);cam.position.set(me.x,camY.v-VM.land*.05,me.z);cam.rotation.set(me.pitch+me.rcP+sy,me.yaw+me.rcY+sx,0);
  const Wp=WEAPONS[me.w[me.cur].id];cam.fov=lerp(S.fov,2*Math.atan(Math.tan(S.fov*Math.PI/360)/Wp.zoom)*180/Math.PI,me.ads);cam.updateProjectionMatrix();cam.updateMatrixWorld();vmUpdate(dt,inp);VM.light.position.copy(cam.position).addScaledVector(tmp.set(0,0,-1).applyQuaternion(cam.quaternion),.8);UI.spectate(null)}
 else{spec.t+=dt;cam.fov=S.fov;cam.updateProjectionMatrix();let t=spec.id>=0?sim.P[spec.id]:null;if(spec.t>1.6&&sim.R.obj){if(!t||!t.alive){const al=sim.P.filter(q=>q.alive&&q.team==me.team);t=al[0]||null;spec.id=t?t.id:-1}if(inp.fire&&!spec.held){const al=sim.P.filter(q=>q.alive&&q.team==me.team);if(al.length){t=al[(al.indexOf(t)+1)%al.length];spec.id=t.id}}spec.held=inp.fire}
  if(t&&t.alive&&spec.t>1.6){const cy=Math.cos(t.yaw),syw=Math.sin(t.yaw),bx=t.x+syw*2.4+cy*.5,bz=t.z+cy*2.4-syw*.5;sim.L.ray(t.x,t.y+1.6,t.z,(bx-t.x)/2.45,0,(bz-t.z)/2.45,2.45,hw);const k=hw.m?Math.max(.2,hw.t-.2)/2.45:1;cam.position.lerp(tmp.set(t.x+(bx-t.x)*k,t.y+1.75,t.z+(bz-t.z)*k),Math.min(1,dt*10));cam.rotation.set(t.pitch*.6-.08,t.yaw,0);UI.spectate(t.name)}
  else{const k=sim.P[spec.by];cam.position.y+=(Math.max(.5,me.y+.7)-cam.position.y)*Math.min(1,dt*3);if(k&&k!==me){const want=Math.atan2(-(k.x-me.x),-(k.z-me.z));cam.rotation.y+=wrap(want-cam.rotation.y)*Math.min(1,dt*3);cam.rotation.x+=(-.05-cam.rotation.x)*Math.min(1,dt*3)}UI.spectate(null,sim.R.respawn?Math.max(0,me.respT):-1)}cam.updateMatrixWorld();$('xh').style.opacity=0;$('scope').style.opacity=0}
 // grenades, smoke, the charge
 nadeMesh.forEach((m,i)=>{const n=sim.nades[i];m.visible=!!n;if(n){m.position.set(n.x,n.y,n.z);m.rotation.x+=dt*9}});
 smokeT-=dt;if(smokeT<=0){smokeT=.07;for(const s of sim.smokes){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*s.r*.8,k=clamp(s.t/2,0,1);parts.add(s.x+Math.cos(a)*r,s.y-.5+Math.random()*1.6,s.z+Math.sin(a)*r,rand(-.2,.2),rand(.05,.3),rand(-.2,.2),rand(2.4,3.6),1.6,3.4,[.56,.56,.55],.5*k,-.05,.4);parts.add(s.x+Math.cos(a+2)*r*.6,s.y+Math.random(),s.z+Math.sin(a+2)*r*.6,0,.1,0,3,2,3.6,[.5,.5,.5],.6*k,0,.3)}}
 const c=sim.charge;chargeObj.visible=c.state=='planted'||c.state=='dropped';if(chargeObj.visible){chargeObj.position.set(c.x,sim.L.ground(c.x,c.z,.3),c.z);chargeObj.userData.led.visible=c.state=='dropped'?Math.sin(tMatch*6)>0:(c.t%1)<.35}
 for(const f of flashes){if(f.t>0){f.t-=dt;if(f.t<=0)f.s.visible=false}}
 hurtK.v=Math.max(0,hurtK.v-dt*1.4);flashK.v=Math.max(0,flashK.v-dt);post.u.hurt.value=Math.max(hurtK.v*.8,me.alive&&me.hp<35?(.35-me.hp/100)*(1+.3*Math.sin(tMatch*5)):0);post.u.flash.value=clamp(flashK.v/.9,0,1);post.u.grey.value=over?post.u.grey.value:me.alive?0:.5;
 snd.listen(cam.position.x,cam.position.y,cam.position.z,cam.rotation.y);const ar=MAP.arcade,ind=cam.position.x>ar.x0&&cam.position.x<ar.x1&&cam.position.z>ar.z0&&cam.position.z<ar.z1||MAP.gates.some(g=>cam.position.x>g[0]-1&&cam.position.x<g[2]+1&&cam.position.z>g[1]-1&&cam.position.z<g[3]+1);snd.ambience(dt,ind,true);
 UI.hud(dt,inp)}

/* ---------- the main menu: the plaza, an operator standing in it, the camera drifting ---------- */
const MENU={sol:null,key:'',gun:null,gunKey:'',mode:'op',t:0,spot:[57.4,41.3],yaw:2.5,pv:null,drag:0};
function menuShow(on){if(MENU.sol)MENU.sol.root.visible=MENU.sol.sh.visible=on;if(MENU.pv)MENU.pv.visible=on&&MENU.mode=='gun';if(on)MENU.key=''}
// what the menu shows: an operator (kind 0 or 1 decides whose) holding the chosen weapon, or a weapon turning in front of you
function preview(o={}){MENU.mode=o.mode||'op';MENU.side=o.side??MENU.side??0;MENU.wpn=o.wpn||PF.eq.pri;MENU.key=''}
function menuFrame(dt){MENU.t+=dt;const opId=MENU.side?PF.eq.opD:PF.eq.opA,key=opId+PF.eq.outfit+PF.eq.finish+MENU.wpn;
 if(key!==MENU.key){MENU.key=key;const op=opOf(opId);MENU.sol?.dispose();MENU.sol=new Soldier(scene,op.kind,palFor(opId,PF.eq.outfit),opId+PF.eq.outfit,'','#fff',T.blob);MENU.sol.tag.visible=false;const g=weaponModel(WEAPONS[PF.eq.pri].model,k=>gunMat(k,finOf(PF.eq.finish)));g.traverse(o=>{if(o.isMesh)o.castShadow=true});MENU.sol.hold(g,false);
  if(MENU.pv)cam.remove(MENU.pv);const w=weaponModel(WEAPONS[MENU.wpn].model,k=>gunMat(k,finOf(PF.eq.finish))),u=w.userData,box=new THREE.Box3().setFromObject(w),c=box.getCenter(V(0,0,0));w.position.sub(c);MENU.pv=new THREE.Group();MENU.pv.add(w);MENU.pv.userData.d=1.5+box.getSize(V(0,0,0)).x*1.1;cam.add(MENU.pv)}
 const gunMode=MENU.mode=='gun';MENU.pv.visible=gunMode;if(gunMode){MENU.pv.rotation.set(.12,MENU.t*.5+MENU.drag,0);MENU.pv.position.set(innerWidth>820?-.42:0,innerWidth>820?-.02:.2,-MENU.pv.userData.d)}
 const[x,z]=MENU.spot,sw=Math.sin(MENU.t*.13),wide=innerWidth>820;MENU.sol.root.visible=MENU.sol.sh.visible=!gunMode;MENU.sol.update(dt,{x,z,h:0,yaw:MENU.yaw+MENU.drag+Math.sin(MENU.t*.21)*.06,pitch:Math.sin(MENU.t*.3)*.03,tag:false,hidden:gunMode});
 cam.fov=wide?38:50;cam.updateProjectionMatrix();const ang=MENU.yaw+.2+sw*.05,dist=wide?4.6:5.4;cam.position.set(x-Math.sin(ang)*dist+(wide?1.05:0)*Math.cos(ang)*-1,1.32+Math.sin(MENU.t*.17)*.03,z-Math.cos(ang)*dist+(wide?1.05:0)*Math.sin(ang));
 cam.lookAt(x+(wide?-1.05:0)*Math.cos(ang),innerHeight>innerWidth*1.15?.42:1.12,z+(wide?1.05:0)*Math.sin(ang));cam.updateMatrixWorld();snd.listen(cam.position.x,cam.position.y,cam.position.z,cam.rotation.y);snd.ambience(dt,false,false)}

/* ---------- the loop ---------- */
let last=performance.now(),frameN=0,acc=0,fpsT=0,fpsN=0,nextAt=0;
function frame(now){requestAnimationFrame(frame);if(S.cap&&now<nextAt-1)return;nextAt=Math.max(now,nextAt+1000/(S.cap||1000));if(S.cap==0)nextAt=0;
 const raw=(now-last)/1000;last=now;const dt=Math.min(raw,.05);if(document.hidden||state=='load')return;if(needResize){needResize=false;resize()}U.uTime.value+=dt;
 if(state=='match'&&!paused)matchFrame(dt);else if(state=='match'||state=='result'){/* frozen picture behind the pause or result screen */}else menuFrame(dt);
 if(state=='result'&&sim)for(const v of views)v.update(dt*.3);
 parts.tick(dt);marks.tick(dt);tracers.tick(dt);
 ENV.follow(cam.position.x,cam.position.z);if(frameN++%E.every==0)renderer.shadowMap.needsUpdate=true;
 tmp2.copy(cam.position).addScaledVector(SUN,400).project(cam);const front=tmp.copy(SUN).dot(tmp2.set(0,0,-1).applyQuaternion(cam.quaternion))>0;tmp2.copy(cam.position).addScaledVector(SUN,400).project(cam);
 post.u.time.value=U.uTime.value;post.render(scene,cam,{x:tmp2.x,y:tmp2.y,z:front?1:-1});
 // if frames come slowly, draw fewer pixels; if they come fast again, draw more
 fpsT+=raw;fpsN++;if(fpsT>.5){const fps=fpsN/fpsT;if(S.fps){$('fpsc').hidden=state!='match';$('fpsc').textContent=Math.round(fps)+' FPS'}else $('fpsc').hidden=true;
  if(adapt&&(state=='menu'||state=='match'&&!paused)){if(shedT>0)shedT-=fpsT;else if(fps<41){slowT+=fpsT;if(slowT>2.5){slowT=0;if(shed<SHED.length-1){if(!shed)shedFps=fps;shed++;shedT=2.5;applyEff()}
     else{adapt=false;if(fps<shedFps*1.15){shed=0;applyEff()}}}}else slowT=0}   // every step taken and nothing gained: this screen is limited to that speed, so give it the full picture back
  fpsT=fpsN=0}}

/* ---------- loading ---------- */
(async()=>{const bar=$('lbar').firstElementChild,ltxt=$('ltxt'),step=async(p,t)=>{bar.style.width=Math.round(p*100)+'%';if(t)ltxt.textContent=t;await new Promise(r=>setTimeout(r,0))};
 await document.fonts?.ready;applyQuality();await step(.03,'Painting stone, plaster and wood');
 T=await makeTextures(qi>=1,Math.min(qi>=1?8:4,renderer.capabilities.getMaxAnisotropy()),p=>step(.03+p*.37));await step(.42,'Building Old District');
 W=buildWorld(scene,T,MAP,qi>=2);await step(.62,'Lighting the streets');ENV=buildSky(scene,renderer,T,qi>=2);ENV.setShadow(E.sh,E.rng);
 parts=new Parts(scene,.0034);marks=new Marks(scene,4);tracers=new Tracers(scene);vmInit();initProps();await step(.7,'Tuning the radio');
 await snd.prep(p=>step(.7+p*.26));snd.volume(S.vol,S.fx,S.mus,S.amb);
 UI=makeUI({PF,S,save,toast,snd,input,MAP,startMatch,beginMatch,leaveMatch,setPause,applyQuality,resize,preview,QUAL,qi:()=>qi,get sim(){return sim},get me(){return me},get paused(){return paused},get over(){return over},get lastOpt(){return lastOpt},look,cam,stats,
  setVolume:()=>snd.volume(S.vol,S.fx,S.mus,S.amb),setFov:()=>{cam.fov=S.fov},loadoutChanged:()=>{if(sim&&net){net.send({t:'loadout',pri:PF.eq.pri,sec:PF.eq.sec,gear:PF.eq.gear});vmClear()}},looksChanged:()=>{MENU.key='';if(sim){vmClear();views[0]?.build()}}});
 input.applyLayout();await step(1,'Ready');state='menu';$('load').hidden=true;UI.menu();
 // sound may only start after a first tap or key press
 const wake=()=>{snd.start();if(state=='menu')snd.music(true)};addEventListener('pointerdown',wake);addEventListener('keydown',wake);
 let dragX=null;canvas.addEventListener('pointerdown',e=>{if(state=='menu')dragX=e.clientX});addEventListener('pointermove',e=>{if(dragX!=null&&state=='menu'){MENU.drag+=(e.clientX-dragX)*.008;dragX=e.clientX}});addEventListener('pointerup',()=>dragX=null);
 window.BP={step:n=>{for(let i=0;i<n&&state=='match';i++)matchFrame(1/30)},preview,get sim(){return sim},get me(){return me},look,cam,PF,UI,input,startMatch,beginMatch,get state(){return state},set fast(v){BP._f=v},views,post,MENU,parts,marks,set adapt(v){adapt=v},get shed(){return shed}};   // for the test scripts
 requestAnimationFrame(frame)})();
