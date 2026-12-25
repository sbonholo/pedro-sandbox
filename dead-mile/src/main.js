// Dead Mile: the game itself. The hero, his guns, the walkers' brains, the story steps, and the screens.
import * as THREE from 'three';
import {loadGeo,skinMat,Char,faceKit} from './char.js';
import {makeTextures} from './tex.js';
import {World} from './world.js';
import {CHAPTERS} from './levels.js';
import {CAST} from './rig.js';
import {Sound} from './audio.js';
import {Post} from './post.js';
import {$,show,loadSave,store,toast,I,setupInput,pollInput,clearPressed} from './ui.js';
import heroB from '../gen/hero.bin';import walkerB from '../gen/walker.bin';import widowB from '../gen/widow.bin';import bruteB from '../gen/brute.bin';import runnerB from '../gen/runner.bin';
const BIN={hero:heroB,walker:walkerB,widow:widowB,brute:bruteB,runner:runnerB},V3=THREE.Vector3,R=Math.random,PI=Math.PI,TAU=PI*2;
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>{a=(a+PI)%TAU;return(a<0?a+TAU:a)-PI};

// ---- easy things to change ----
// guns: bullets in a magazine, seconds between shots, damage, how much more a head shot hurts, how wide the shots scatter
const WP={pistol:{name:'Pistol',mag:12,rate:.21,dmg:36,head:4,spread:.016,aimSpread:.0035,kick:1,reload:1.25,ammo:'ammo',noise:38,long:0,pellets:1,snd:'pistol',mz:.15,stag:.4,fov:46},
 shotgun:{name:'Shotgun',mag:6,rate:.9,dmg:21,head:2,spread:.07,aimSpread:.045,kick:2.6,reload:2.3,ammo:'shells',noise:52,long:1,pellets:9,snd:'shotgun',mz:.78,stag:1,range:24,fov:46},
 rifle:{name:'Rifle',mag:5,rate:1.05,dmg:160,head:3,spread:.03,aimSpread:.0006,kick:2.2,reload:2.1,ammo:'rounds',noise:58,long:1,pellets:1,snd:'rifle',mz:.88,stag:1,pierce:2,fov:30}};
// walkers: health, speed (slowest to fastest), bite damage, reach
const ZT={walker:{hp:100,spd:[1.0,1.4],dmg:12,reach:1.1,r:.3,head:1,turn:2.8},widow:{hp:80,spd:[1.5,1.9],dmg:10,reach:1.05,r:.28,head:1,turn:3.2},
 brute:{hp:420,spd:[1.2,1.35],dmg:26,reach:1.45,r:.44,head:.55,turn:2.2},runner:{hp:70,spd:[4.5,5.1],dmg:9,reach:1.1,r:.3,head:1,turn:6,run:1}};
// what you carry if you start a chapter from the chapter list
const KIT=[{},{guns:{pistol:12},res:{ammo:36}},{guns:{pistol:12},res:{ammo:48},meds:1},{guns:{pistol:12,shotgun:6},res:{ammo:48,shells:18},meds:2,cur:'shotgun'},{guns:{pistol:12,shotgun:6,rifle:5},res:{ammo:60,shells:24,rounds:15},meds:2,cur:'rifle'}];
const ROAD=[(x,z)=>z>60&&Math.abs(x)<4,(x)=>Math.abs(x)<8,()=>false,()=>true,(x,z)=>Math.abs(x)<3.5&&z<76];
const AMB=[{night:.5,wind:.12},{wind:.3},{night:.4,wind:.18},{rain:.55,wind:.4},{wind:.25,night:.12}];
const QP={low:{shadow:0,lights:3,rain:500,dpr:1,spot:0},med:{shadow:1024,lights:4,rain:900,dpr:1.3,spot:0},high:{shadow:2048,lights:6,rain:1500,dpr:1.6,spot:1}};
const ENDING='The door shuts behind you and the bolts go home. Mara does not say anything. She just holds on. Behind her, nine kids from the school radio club stare at the man in the orange vest. Then she sits down at the desk and opens the microphone: "This is Signal Hill. If you can hear us, you are not alone."';

const save=loadSave(),S=save.set,canvas=$('c'),coarse=matchMedia('(pointer:coarse)').matches,qn=S.quality=='auto'?(coarse?'med':'high'):S.quality,Q=QP[qn];
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.shadowMap.enabled=Q.shadow>0;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(58,1,.08,600),post=new Post(renderer),snd=new Sound();
let T,world,hero,GEO={},FK,ZM={},scale=1,mode='load';
const G={ch:0,step:0,time:0,L:null,zs:[],queue:[],picked:new Set(),acts:[],caps:[],cap:null,capT:0,shake:0,navT:0,moanT:3,stats:null,holdP:0,spawnT:0,stepT:0,fade:1,fadeTo:1,deadT:0,heartT:0,titleA:0,musicK:0};
const P={x:0,z:0,vx:0,vz:0,yaw:0,pit:0,body:0,hp:100,st:100,stT:0,meds:0,guns:{},res:{ammo:0,shells:0,rounds:0},cur:null,fireT:0,reloadT:-1,shoveT:-1,shoveCd:0,hurt:0,aimT:0,dead:false,light:true,slow:0,red:0,stepK:0};
const fdir=new V3,rdir=new V3,tmp=new V3,tmp2=new V3,tmp3=new V3,aimPt=new V3,camPos=new V3,nav={x:0,z:0};

// ---------------------------------------------------------------- screens
const SCR=['load','title','chap','card','pause','set','dead'];
function screen(id){for(const s of SCR)show(s,s==id);show('hud',mode=='play'&&!id);show('touch',mode=='play'&&!id&&I.touch)}
function resize(){const w=innerWidth,h=innerHeight,r=Math.min(devicePixelRatio||1,Q.dpr)*scale;renderer.setPixelRatio(1);renderer.setSize(Math.round(w*r),Math.round(h*r),false);post.size(Math.round(w*r),Math.round(h*r));camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);
function setMode(m){mode=m;I.want=m=='play';if(m!='play'&&document.pointerLockElement)document.exitPointerLock?.()}
function pause(){if(mode!='play')return;setMode('pause');screen('pause');snd.amb('pad',0,.2);show('keys',!I.touch)}
function resume(){setMode('play');screen(null);if(!I.touch)canvas.requestPointerLock?.()?.catch?.(()=>{});canvas.focus()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode=='play')pause();snd.c?.suspend?.()}else snd.c?.resume?.()});
addEventListener('error',()=>toast('Something went wrong. Pause and choose "Back to last checkpoint".',5000));
function seg(id,key,after){const box=$(id);const paint=()=>box.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v==String(S[key])));box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S[key]=isNaN(+b.dataset.v)?b.dataset.v:+b.dataset.v;paint();store(save);snd.click();after&&after()});paint()}
function wireMenus(){const on=(id,f)=>$(id).addEventListener('click',()=>{snd.start();snd.click();f()});let back='title';
 on('mCont',()=>{const c=save.cur;if(c)card(c.ch,c)});on('mNew',()=>{save.cur=null;card(0)});on('mChap',()=>{chapList();screen('chap')});on('mSet',()=>{back='title';screen('set')});on('chapBack',()=>screen('title'));
 on('setBack',()=>screen(back));on('pRes',resume);on('pSet',()=>{back='pause';screen('set')});on('pRetry',()=>retry());on('pQuit',()=>title());on('dRetry',()=>retry());on('dQuit',()=>title());
 const rng=(id,key,f)=>{const e=$(id);e.value=S[key];e.addEventListener('input',()=>{S[key]=+e.value;store(save);f&&f()})};rng('sSens','sens');rng('sVol','vol',()=>snd.volume(S.vol));rng('sBright','bright');
 seg('sQ','quality',()=>toast('Picture quality changes the next time the game starts'));seg('sAssist','assist');seg('sInv','invert');seg('sBlood','blood');seg('sFlash','flash')}
function chapList(){const box=$('chapL');box.textContent='';CHAPTERS.forEach((c,i)=>{const b=document.createElement('button');b.disabled=i>save.open;const s=document.createElement('span');s.textContent='MILE '+c.mile;const n=document.createElement('b');n.textContent=c.name;b.append(s,n);b.addEventListener('click',()=>{snd.click();save.cur=null;card(i)});box.append(b)})}
function title(){setMode('title');clearZ();loadLevel(save.cur?save.cur.ch:Math.min(save.open,4));placeHero();$('mCont').disabled=!save.cur;show('mCont',!!save.cur);screen('title');snd.quiet();snd.amb('theme',.5,1);snd.amb('wind',.15);G.fadeTo=1}
// the card before a chapter (and, with stats, after one)
function card(i,cp,stats){setMode('card');$('cardM').textContent=stats?'MILE '+CHAPTERS[i].mile+' · DONE':'MILE '+CHAPTERS[i].mile;$('cardN').textContent=stats?stats.title:CHAPTERS[i].name;$('cardT').textContent=stats?stats.text:CHAPTERS[i].card;
 const st=$('cardS');st.textContent='';show(st,!!stats);if(stats)for(const[k,v]of stats.rows){const d=document.createElement('div'),b=document.createElement('b');b.textContent=v;d.append(b,k);st.append(d)}
 $('cardGo').textContent=stats?(stats.last?'Back to title':'Next mile'):cp?'Continue':'Start';$('cardGo').onclick=()=>{snd.start();snd.click();if(stats){if(stats.last)title();else card(i+1)}else begin(i,cp)};screen('card')}

// ---------------------------------------------------------------- hero and guns
function gunMesh(){const g=new THREE.Group(),mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.45,metalness:c=='#3a2718'||c=='#4a3020'?0:.6}),mk=k=>{const o=new THREE.Group();o.visible=false;g.add(o);return o};
 const b=(o,w,h,d,x,y,z,c,rx=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.rotation.x=rx;m.castShadow=true;o.add(m)},c=(o,r,l,y,z,col)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,8),mat(col));m.rotation.x=PI/2;m.position.set(0,y,z);m.castShadow=true;o.add(m)};
 const p=mk();b(p,.028,.034,.19,0,.045,.055,'#15161a');b(p,.026,.022,.12,0,.02,.03,'#1c1d22');b(p,.027,.1,.042,0,-.035,-.018,'#0e0e10',.22);
 const s=mk();b(s,.045,.07,.26,0,.03,.05,'#1a1a1c');c(s,.014,.62,.05,.47,'#1a1a1c');c(s,.013,.5,.022,.4,'#222');b(s,.05,.05,.17,0,.018,.34,'#3a2718');b(s,.04,.1,.3,0,-.015,-.22,'#3a2718',-.12);
 const r=mk();b(r,.04,.06,.3,0,.03,.06,'#1a1a1c');c(r,.011,.68,.045,.55,'#1a1a1c');b(r,.042,.04,.36,0,.012,.3,'#4a3020');b(r,.04,.11,.32,0,-.02,-.24,'#4a3020',-.1);c(r,.018,.26,.092,.08,'#0e0e10');
 g.userData={pistol:p,shotgun:s,rifle:r};return g}
function showGun(){const u=hero.gun.userData;for(const k in WP)u[k].visible=P.cur==k}
function give(kind){if(P.guns[kind]==null){P.guns[kind]=WP[kind].mag}P.cur=kind;showGun()}
function swap(n){const have=Object.keys(WP).filter(k=>P.guns[k]!=null);if(!have.length||P.reloadT>=0)return;let k;if(n>0)k=Object.keys(WP)[n-1];else{const i=have.indexOf(P.cur);k=have[(i+(n==-2?have.length-1:1))%have.length]}if(k&&P.guns[k]!=null&&k!=P.cur){P.cur=k;showGun();snd.play('dry',{g:.5,rate:.7});P.fireT=.3}}
function reload(){const w=WP[P.cur];if(!w||P.reloadT>=0||P.guns[P.cur]>=w.mag||P.res[w.ammo]<=0)return;P.reloadT=0;snd.play('reload',{g:.7,rate:w.long?.8:1});P.aimT=0}
function noise(r){for(const z of G.zs)if(!z.dead&&!z.alert&&!z.deaf&&Math.hypot(z.x-P.x,z.z-P.z)<r)z.alert=true}
// ray against a ball; ray against a fat line (an arm, a leg, a body)
function sphT(o,d,c,r){const x=c.x-o.x,y=c.y-o.y,z=c.z-o.z,b=x*d.x+y*d.y+z*d.z,q=x*x+y*y+z*z-b*b;if(q>r*r||b<0)return-1;return b-Math.sqrt(r*r-q)}
function segT(o,d,a,b,r){const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,wx=o.x-a.x,wy=o.y-a.y,wz=o.z-a.z,B=d.x*ux+d.y*uy+d.z*uz,C=ux*ux+uy*uy+uz*uz,D=d.x*wx+d.y*wy+d.z*wz,E=ux*wx+uy*wy+uz*wz,den=C-B*B;let s=den>1e-6?(E-B*D)/den:0;s=clamp(s,0,1);const t=B*s-D;if(t<0)return-1;
 const px=o.x+d.x*t-a.x-ux*s,py=o.y+d.y*t-a.y-uy*s,pz=o.z+d.z*t-a.z-uz*s,l=px*px+py*py+pz*pz;return l>r*r?-1:t-Math.sqrt(r*r-l)*.7}
function rayZ(o,d,max,skip){let best=null,bt=max;for(const z of G.zs){if(z.dead||skip?.has(z))continue;const s=z.ch.size,c=z.hips;tmp.copy(c).sub(o);const along=tmp.dot(d);if(along<-1.5||along>bt+1.5)continue;if(tmp.lengthSq()-along*along>2.6)continue;
  let t=sphT(o,d,z.head,.135*s),part='head';const check=(tt,p)=>{if(tt>=0&&(t<0||tt<t-.02)){t=tt;part=p}};check(segT(o,d,z.hips,z.neck,(z.type=='brute'?.25:.19)*s),'body');for(const k of['L','R']){check(segT(o,d,z.hips,z['k'+k],.1*s),'leg');check(segT(o,d,z['k'+k],z['f'+k],.085*s),'leg')}
  if(t>=0&&t<bt){bt=t;best={z,part,t}}}return best}
const tracers=[],puffs=[],decals=[];let flashS,flashL,spot;
function fxInit(){for(let i=0;i<8;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.014,.014,1),new THREE.MeshBasicMaterial({color:'#ffe9b0',transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false}));m.visible=false;m.frustumCulled=false;scene.add(m);tracers.push({m,t:0})}
 for(let i=0;i<30;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T.puff,transparent:true,depthWrite:false}));s.visible=false;scene.add(s);puffs.push({s,t:1,v:new V3})}
 for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:T.spatter.clone(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,color:'#888'}));m.material.map.repeat.set(.5,.5);m.material.map.offset.set(i%2*.5,(i>>1)%2*.5);m.rotation.x=-PI/2;m.visible=false;scene.add(m);decals.push(m)}
 flashS=new THREE.Sprite(new THREE.SpriteMaterial({map:T.flash,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));flashS.visible=false;scene.add(flashS);flashL=new THREE.PointLight('#ffd08a',0,14,1.6);scene.add(flashL);
 spot=new THREE.SpotLight('#fff0d6',0,42,.46,.6,1.3);spot.castShadow=!!Q.spot;spot.shadow.mapSize.set(1024,1024);spot.shadow.camera.near=.4;spot.shadow.camera.far=30;spot.shadow.bias=-.002;scene.add(spot,spot.target)}
let pfi=0,dci=0;
function puff(p,col,size,n=1,up=.6){for(let i=0;i<n;i++){const q=puffs[pfi++%puffs.length];q.s.visible=true;q.s.position.copy(p);q.s.material.color.set(col);q.s.material.opacity=.85;q.t=0;q.size=size*(.7+R()*.6);q.v.set((R()-.5)*1.4,R()*up+.2,(R()-.5)*1.4);q.s.scale.setScalar(q.size*.4)}}
function decal(x,z,s){if(!S.blood)return;const m=decals[dci++%decals.length];m.visible=true;m.position.set(x,.05+dci%7*.002,z);m.rotation.z=R()*6;m.scale.setScalar(s)}
function tracer(a,b){const t=tracers.find(t=>t.t<=0)||tracers[0],l=a.distanceTo(b);t.m.visible=true;t.m.position.copy(a).lerp(b,.5);t.m.lookAt(b);t.m.scale.set(1,1,l);t.t=.06}
function fire(){const w=WP[P.cur];if(!w||P.fireT>0||P.reloadT>=0||P.dead)return;if(P.guns[P.cur]<=0){snd.play('dry',{g:.6});P.fireT=.3;if(P.res[w.ammo]>0)reload();else{const o=Object.keys(WP).find(k=>P.guns[k]!=null&&(P.guns[k]>0||P.res[WP[k].ammo]>0));if(o){P.cur=o;showGun()}else toast('Out of bullets. Push them back ('+(I.touch?'Push':'Space')+') and search the bodies')}return}
 P.guns[P.cur]--;P.fireT=w.rate;P.aimT=.9;hero.kick(w.kick);snd.play(w.snd,{g:.95,wet:.5});if(w.long&&P.cur=='shotgun')snd.play('pump',{g:.5,at:.32});snd.play('shell',{g:.25,at:.35});noise(w.noise);G.shake=Math.max(G.shake,.25*w.kick);P.pit+=.008*w.kick;G.stats.shots++;
 hero.gun.updateMatrixWorld(true);const mz=tmp2.set(0,.045,w.mz).applyMatrix4(hero.gun.matrixWorld).clone();flashS.visible=true;flashS.position.copy(mz);flashS.scale.setScalar(w.long?.9:.55);flashS.material.rotation=R()*6;flashL.position.copy(mz);flashL.intensity=60;G.flashT=.05;
 const aiming=I.aim,o=camera.position,t0=Math.max(0,tmp.set(P.x,1.5,P.z).sub(o).dot(fdir)-.3),sp=(aiming?w.aimSpread:w.spread)+(aiming?0:Math.hypot(P.vx,P.vz)*.004);let hitAny=false,killAny=false,head=false;
 for(let i=0;i<w.pellets;i++){const d=new V3(fdir.x+(R()-.5)*2*sp,fdir.y+(R()-.5)*2*sp,fdir.z+(R()-.5)*2*sp).normalize(),org=new V3().copy(o).addScaledVector(fdir,t0);
  // aim help: a shot that passes close to a head is pulled onto it
  if(S.assist&&w.pellets==1){let bz=null,ba=I.touch?.065:.022;for(const z of G.zs){if(z.dead)continue;tmp.copy(z.head).sub(org);const l=tmp.length();if(l>45)continue;const a=Math.acos(clamp(tmp.dot(d)/l,-1,1));if(a<ba&&world.ray(org.x,org.y,org.z,tmp.x/l,tmp.y/l,tmp.z/l,l)>=l-.2){ba=a;bz=z}}if(bz)d.copy(bz.head).sub(org).normalize()}
  const max=w.range||90,wt=world.ray(org.x,org.y,org.z,d.x,d.y,d.z,max),skip=new Set();let end=wt,n=0;
  for(;;){const h=rayZ(org,d,wt,skip);if(!h)break;skip.add(h.z);hitAny=true;const pt=tmp3.copy(org).addScaledVector(d,h.t);puff(pt,S.blood?'#3a0606':'#3a3630',h.part=='head'?.7:.5,2);const dead=hitZ(h.z,h.part,w.dmg*(w.range?clamp(1.25-h.t/w.range,.3,1):1),d,w);killAny=killAny||dead;head=head||h.part=='head';snd.play(h.part=='head'?'skull':'flesh',{pos:[pt.x,pt.y,pt.z],g:.9});if(++n>(w.pierce||0)){end=h.t;break}}
  if(end==wt&&wt<max){const pt=tmp3.copy(org).addScaledVector(d,wt-.03);puff(pt,'#6a655c',.45,1,.3);if(i==0)snd.play(R()<.4?'clank':'dust',{pos:[pt.x,pt.y,pt.z],g:.5})}
  if(i<3)tracer(mz,tmp3.copy(org).addScaledVector(d,end))}
 if(hitAny){G.stats.hits++;const h=$('hit');h.classList.toggle('kill',killAny);h.style.opacity=1;G.hitT=.18;if(head&&killAny)G.stats.heads++}}
function shove(){if(P.shoveT>=0||P.shoveCd>0||P.st<12||P.dead)return;P.shoveT=0;P.shoveCd=.75;P.st-=16;P.stT=1;snd.play('whoosh',{g:.6});const fx=Math.sin(P.yaw),fz=Math.cos(P.yaw);let any=false;
 for(const z of G.zs){if(z.dead||z.st=='sleep')continue;const dx=z.x-P.x,dz=z.z-P.z,d=Math.hypot(dx,dz);if(d<2&&(dx*fx+dz*fz)/d>.25){z.kx=dx/d*5.5/(z.type=='brute'?2.2:1);z.kz=dz/d*5.5/(z.type=='brute'?2.2:1);z.alert=true;any=true;if(hitZ(z,'body',15,{x:dx/d,z:dz/d},{head:1,stag:0,pellets:1,dmg:15}))continue;if(z.type!='brute'&&z.st!='crawl'&&z.st!='rise'&&z.st!='drop'){z.st='stagger';z.t=0;z.dur=.9}z.ch.hit(0,-1,1.6)}}if(any){snd.play('body',{g:.6,rate:1.3});G.shake=.3}}
function heal(){if(P.meds<=0||P.hp>=100||P.dead)return;P.meds--;P.hp=Math.min(100,P.hp+55);snd.play('pick',{rate:.7});toast('Bandaged')}
function hurt(dmg,z){if(P.dead||mode!='play')return;P.hp-=dmg;P.hurt=1;P.red=.55;P.slow=.6;G.shake=.6;snd.play('hurt',{g:.9});snd.play('bite',{g:.8});if(P.hp<=0){P.hp=0;P.dead=true;G.deadT=0;snd.play('stinger',{g:.8});snd.amb('pad',0,.3)}}

// ---------------------------------------------------------------- walkers
function zmat(type){const a=ZM[type]||(ZM[type]=['#ffffff','#d6d0c4','#c4cbd2'].map(c=>skinMat(T,true,c)));return a[R()*a.length|0]}
function spawnZ(s){const cast=CAST.find(c=>c.id==s.type),ch=new Char(GEO[s.type],cast,{...FK,skin:zmat(s.type)},{seed:(R()*1e6|0)+1,size:s.size||(.95+R()*.1)}),t=ZT[s.type];
 const z={ch,type:s.type,T:t,x:s.x,z:s.z,ry:s.ry??R()*TAU,st:s.mode=='chase'?'chase':s.mode,t:0,hp:s.hp||t.hp,hp0:s.hp||t.hp,legs:0,alert:s.mode=='chase',tag:s.tag,home:[s.x,s.z],wake:s.wake??7,spd:lerp(t.spd[0],t.spd[1],R()),dir:-1,kx:0,kz:0,pt:R()*.3,los:false,boss:s.boss,deaf:s.deaf,wt:0,tx:s.x,tz:s.z,biteT:0,moan:1+R()*5,
  head:new V3,neck:new V3,hips:new V3(s.x,1,s.z),kL:new V3,kR:new V3,fL:new V3,fR:new V3};
 if(z.st=='sleep'){ch.fallT=1}if(z.st=='crawl'){z.crawl=true;ch.fallT=1}ch.root.position.set(z.x,0,z.z);ch.root.rotation.y=z.ry;scene.add(ch.root);G.zs.push(z);for(let i=0;i<30;i++)zAnim(z,1/30,true);return z}
function clearZ(){for(const z of G.zs){scene.remove(z.ch.root);z.ch.mesh.skeleton.dispose()}G.zs.length=0;G.queue.length=0;for(const d of decals)d.visible=false}
function wave(name){for(const s of G.L.zs)if(s.wave==name)G.queue.push({s,at:G.time+s.delay})}
function hitZ(z,part,dmg,d,w){const fx=Math.sin(z.ry),fz=Math.cos(z.ry),lf=d.x*fx+d.z*fz,ll=d.x*fz-d.z*fx;z.ch.hit(ll,lf,part=='head'?1.5:1);z.alert=true;
 z.hp-=dmg*(part=='head'?w.head*z.T.head:part=='leg'?.6:1);if(z.hp<=0){z.dead=true;z.dir=z.ch.fallT>.5?z.dir:(lf<0?1:-1);z.st='dead';z.t=0;G.stats.kills++;snd.play('gurgle',{pos:[z.x,1.4,z.z],g:.8});G.thud=G.thud||[];G.thud.push({t:G.time+.6,x:z.x,z:z.z});drop(z);decal(z.x-fx*.5*z.dir,z.z-fz*.5*z.dir,1.2+R()*.8);return true}
 if(z.st=='sleep'){z.st='rise';z.t=0}else if(z.st=='eat'||z.st=='idle'||z.st=='wander'){z.st='alert';z.t=0}
 if(part=='leg'){z.legs+=dmg;if(z.legs>55&&z.type!='brute'&&!z.crawl&&z.st!='rise'){z.crawl=true;z.st='drop';z.t=0;z.dir=-1;snd.play('body',{pos:[z.x,.5,z.z],g:.7});return false}}
 if(!z.crawl&&z.st!='rise'&&z.st!='drop'&&(z.type!='brute'||w.pellets>1&&R()<.25||w.dmg>100)&&R()<w.stag){z.st='stagger';z.t=0;z.dur=.35+R()*.4}return false}
function drop(z){const have=Object.keys(WP).filter(k=>P.guns[k]!=null);if(!have.length)return;let tot=0;for(const k of have)tot+=P.guns[k]+P.res[WP[k].ammo];if(R()>(tot<12?1:tot<30?.5:.18))return;const a=WP[have[R()*have.length|0]].ammo;world.K.pick(a,z.x+(R()-.5),z.z+(R()-.5),{n:{ammo:8,shells:4,rounds:3}[a]})}
function zMove(z,dx,dz,spd,dt){const want=Math.atan2(dx,dz),dy=wrap(want-z.ry);z.ry+=clamp(dy,-z.T.turn*dt,z.T.turn*dt);const k=Math.max(0,Math.cos(dy)),s=spd*k;z.x+=Math.sin(z.ry)*s*dt;z.z+=Math.cos(z.ry)*s*dt;return s}
function zAnim(z,dt,quiet){const ch=z.ch,b=ch.b,m=z.am||'idle';const land=ch.walker(dt,m,z.as||0,z.look||0,z.dir);ch.root.position.x=z.x;ch.root.position.z=z.z;ch.root.rotation.y=z.ry;ch.root.updateMatrixWorld(true);
 z.head.set(0,.09,.02).applyMatrix4(b.head.matrixWorld);z.neck.setFromMatrixPosition(b.neck.matrixWorld);z.hips.setFromMatrixPosition(b.hips.matrixWorld);z.kL.setFromMatrixPosition(b.shinL.matrixWorld);z.kR.setFromMatrixPosition(b.shinR.matrixWorld);z.fL.setFromMatrixPosition(b.footL.matrixWorld);z.fR.setFromMatrixPosition(b.footR.matrixWorld);
 if(land&&!quiet&&z.d<14)snd.play('zstep',{pos:[z.x,.1,z.z],g:z.type=='brute'?.9:.4,rate:z.type=='brute'?.7:1})}
function zUpdate(z,dt){const dx=P.x-z.x,dz=P.z-z.z,d=z.d=Math.hypot(dx,dz)||.01,t=z.T;let am='idle',as=0;z.t+=dt;z.look=0;
 if(z.kx||z.kz){z.x+=z.kx*dt;z.z+=z.kz*dt;const k=Math.exp(-dt*6);z.kx*=k;z.kz*=k;if(Math.abs(z.kx)+Math.abs(z.kz)<.05)z.kx=z.kz=0}
 // can it see the hero? checked a few times a second
 z.pt-=dt;if(z.pt<0){z.pt=.3+R()*.1;const l=world.ray(z.x,1.5,z.z,dx/d,0,dz/d,d);z.los=l>=d-.4;if(!z.alert&&!P.dead){const facing=(dx*Math.sin(z.ry)+dz*Math.cos(z.ry))/d;if(d<3.2||(z.los&&d<(z.st=='eat'?z.wake:17)&&facing>.2)||(z.st=='sleep'||z.st=='crawl')&&d<z.wake&&z.los)z.alert=true}}
 switch(z.st){
 case'dead':am='fall';if(z.t>12){ch0(z).position.y-=dt*.3;if(z.t>15)z.gone=true}break;
 case'sleep':am='fall';ch0(z);z.ch.fallT=1;if(z.alert){z.st='rise';z.t=0;snd.play('hiss',{pos:[z.x,.5,z.z]})}break;
 case'rise':am='rise';if(z.ch.fallT<=.02&&z.t>.3){z.st='chase';z.t=0}break;
 case'drop':am='fall';if(z.t>.85){z.st='crawl';z.t=0}break;
 case'eat':am='eat';if(z.alert){z.st='alert';z.t=0}break;
 case'idle':am='idle';z.look=clamp(wrap(Math.atan2(dx,dz)-z.ry),-1,1)*(d<12?.5:0);if(z.alert){z.st='alert';z.t=0}break;
 case'wander':am='walk';z.wt-=dt;if(z.wt<0||Math.hypot(z.tx-z.x,z.tz-z.z)<.6){z.wt=3+R()*5;z.tx=z.home[0]+(R()-.5)*10;z.tz=z.home[1]+(R()-.5)*10}as=zMove(z,z.tx-z.x,z.tz-z.z,.5,dt);if(z.alert){z.st='alert';z.t=0}break;
 case'alert':am='chase';zMove(z,dx,dz,0,dt);if(z.t<dt*1.5)snd.play(t.run?'shriek':z.type=='brute'?'bellow':'snarl',{pos:[z.x,1.5,z.z],g:t.run?.9:.8,ref:3});if(z.t>(t.run?.5:.7)){z.st='chase';z.t=0}break;
 case'chase':{const run=t.run&&d>2.6;am=run?'run':'chase';let gx=dx,gz=dz;if(P.dead&&d<1.2){am='eat';break}if(!(z.los&&d<13)&&d>1.4&&world.steer(z.x,z.z,nav)){gx=nav.x;gz=nav.z}as=zMove(z,gx,gz,run?z.spd:Math.min(z.spd,t.run?1.9:9),dt);z.look=clamp(wrap(Math.atan2(dx,dz)-z.ry),-1,1);
   if(d<t.reach*z.ch.size&&!P.dead&&Math.abs(wrap(Math.atan2(dx,dz)-z.ry))<.9){z.st='attack';z.t=0;z.bit=false;snd.play('snarl',{pos:[z.x,1.5,z.z],g:.8})}break}
 case'attack':am='attack';as=zMove(z,dx,dz,d>.7?.6:0,dt);if(!z.bit&&z.t>.4){z.bit=true;if(d<t.reach*z.ch.size+.45)hurt(t.dmg,z)}if(z.t>1){z.st='chase';z.t=0}break;
 case'stagger':am='stagger';{const k=Math.max(0,1-z.t/z.dur);z.x-=Math.sin(z.ry)*.9*k*dt;z.z-=Math.cos(z.ry)*.9*k*dt;as=.9*k}if(z.t>z.dur){z.st='chase';z.t=0}break;
 case'crawl':am='crawl';if(z.alert&&!P.dead){as=zMove(z,dx,dz,d>.8?.65:0,dt);z.look=clamp(wrap(Math.atan2(dx,dz)-z.ry),-1,1);z.biteT-=dt;if(d<1.05&&z.biteT<0){z.biteT=1.3;hurt(8,z);snd.play('snarl',{pos:[z.x,.4,z.z],g:.7})}}break}
 if(!z.dead&&z.st!='sleep'){tmp.set(z.x,0,z.z);world.collide(tmp,t.r*z.ch.size);z.x=tmp.x;z.z=tmp.z;if(z.alert){z.moan-=dt;if(z.moan<0&&d<30){z.moan=4+R()*9;snd.play(z.type=='brute'?'bellow':R()<.25?'hiss':'moan',{pos:[z.x,1.5,z.z],g:z.type=='brute'?.7:.55,ref:3,rate:z.type=='widow'?1.25:z.type=='brute'?.8:1})}}}
 z.am=am;z.as=as;z.ch.mesh.castShadow=d<(Q.shadow>1024?45:18);if(d<50||(G.frame+z.hp|0)%3==0)zAnim(z,d<50?dt:dt*3)}
const ch0=z=>z.ch.root;
function zAll(dt){const zs=G.zs;for(const z of zs)zUpdate(z,dt);
 // keep them from walking through each other, and through the hero
 for(let i=0;i<zs.length;i++){const a=zs[i];if(a.dead||a.st=='sleep')continue;for(let j=i+1;j<zs.length;j++){const b=zs[j];if(b.dead||b.st=='sleep')continue;const dx=b.x-a.x,dz=b.z-a.z,m=(a.T.r+b.T.r)*1.05,d2=dx*dx+dz*dz;if(d2<m*m&&d2>1e-5){const d=Math.sqrt(d2),p=(m-d)/d*.5;a.x-=dx*p;a.z-=dz*p;b.x+=dx*p;b.z+=dz*p}}
  const dx=a.x-P.x,dz=a.z-P.z,m=a.T.r+.3,d2=dx*dx+dz*dz;if(d2<m*m&&d2>1e-5&&!a.crawl){const d=Math.sqrt(d2),p=(m-d)/d;a.x+=dx*p*.7;a.z+=dz*p*.7;P.x-=dx*p*.3;P.z-=dz*p*.3}}
 for(let i=zs.length-1;i>=0;i--)if(zs[i].gone){scene.remove(zs[i].ch.root);zs[i].ch.mesh.skeleton.dispose();zs.splice(i,1)}
 let dead=0;for(const z of zs)if(z.dead)dead++;if(dead>12){const o=zs.find(z=>z.dead&&z.t<12);if(o)o.t=12}
 for(let i=G.queue.length-1;i>=0;i--)if(G.queue[i].at<=G.time){spawnZ(G.queue[i].s);G.queue.splice(i,1)}
 if(G.thud)for(let i=G.thud.length-1;i>=0;i--)if(G.thud[i].t<=G.time){snd.play('body',{pos:[G.thud[i].x,.2,G.thud[i].z],g:.8});G.thud.splice(i,1)}}

// ---------------------------------------------------------------- story steps
function loadLevel(i){G.L=world.load(i);G.ch=i;renderer.shadowMap.needsUpdate=true}
function placeHero(pos){const s=pos||G.L.spawn;P.x=s[0];P.z=s[1];P.yaw=P.body=s[2]||0;P.pit=0;P.vx=P.vz=0;hero.root.position.set(P.x,0,P.z);hero.root.rotation.y=P.body;hero.fallT=0}
function inv(){return{hp:Math.round(P.hp),meds:P.meds,guns:{...P.guns},res:{...P.res},cur:P.cur}}
function setInv(v){P.hp=v.hp||100;P.meds=v.meds||0;P.guns={...(v.guns||{})};P.res={ammo:0,shells:0,rounds:0,...(v.res||{})};P.cur=v.cur||Object.keys(P.guns)[0]||null;showGun()}
function begin(i,cp){G.fade=0;G.fadeTo=1;clearZ();loadLevel(i);const L=G.L;G.picked=new Set(cp?.picked||[]);G.acts=cp?.acts?.slice()||[];G.caps.length=0;G.cap=null;$('cap').textContent='';G.time=0;G.stats=cp?.stats||{kills:0,heads:0,shots:0,hits:0,t:0};
 Object.assign(P,{dead:false,reloadT:-1,shoveT:-1,fireT:0,hurt:0,red:0,st:100,light:true});setInv(cp?cp.inv:i>0&&save.carry&&save.carry.ch==i?save.carry.inv:{hp:100,...KIT[i]});if(P.hp<40)P.hp=40;
 placeHero(cp?.pos);for(const a of G.acts)world.act(a);for(const p of L.picks){if(G.picked.has(p.id||p.x+','+p.z)){p.g.visible=false;p.got=true}}
 const k=cp?cp.step:0;
 snd.quiet();const a=AMB[i];for(const n in a)snd.amb(n,a[n]);snd.amb('drone',.22);setMode('play');screen(null);$('objM').textContent='MILE '+L.mile+' · '+L.name.toUpperCase();if(!I.touch)canvas.requestPointerLock?.()?.catch?.(()=>{});canvas.focus();startStep(k,!!cp)}
function checkpoint(){save.cur={ch:G.ch,step:G.step,inv:inv(),pos:[P.x,P.z,P.yaw],acts:G.acts.slice(),picked:[...G.picked],stats:{...G.stats}};save.open=Math.max(save.open,G.ch);store(save)}
function startStep(k,restored){const L=G.L,s=L.steps[k];G.step=k;G.stepT=0;G.holdP=0;G.spawnT=0;G.bruteI=0;if(!s)return;if(!restored)checkpoint();
 for(const z of L.zs)if(!z.wave&&z.s==k)spawnZ(z);if(s.wave)wave(s.wave);if(s.say)say(s.say);$('objT').textContent=s.text;show('boss',!!s.boss);if(s.boss)$('bossN').textContent=s.boss;show('timer',s.t=='time');
 for(const p of L.picks)if(p.step!=null&&!p.got)p.g.visible=k>=p.step;if(s.t=='pick'&&G.picked.has(s.id))doneStep()}
function doneStep(){const L=G.L,s=L.steps[G.step];for(const a of[s.done,s.doneAct])if(a){world.act(a);if(a!='alarm'&&a!='quiet')G.acts.push(a)}if(s.doneWave)wave(s.doneWave);snd.play('pick',{g:.5,rate:1.3});if(s.end)return endChapter();startStep(G.step+1)}
function endChapter(){const i=G.ch,st=G.stats,last=i==CHAPTERS.length-1;G.fadeTo=0;setMode('end');snd.amb('pad',0,.4);snd.play('chime',{g:.7});save.open=Math.max(save.open,Math.min(i+1,CHAPTERS.length-1));save.carry={ch:i+1,inv:inv()};save.cur=last?null:{ch:i+1,step:0,inv:inv(),pos:null,acts:[],picked:[],stats:null};if(save.cur)delete save.cur.pos,delete save.cur.stats;if(last)save.done=1;store(save);
 const acc=st.shots?Math.round(st.hits/st.shots*100)+'%':'-',mm=Math.floor(st.t/60)+':'+String(Math.floor(st.t%60)).padStart(2,'0');
 setTimeout(()=>{if(last){snd.quiet();snd.amb('theme',.6,1)}card(i,null,{title:last?'Signal Hill':CHAPTERS[i].name+' is behind you',text:last?ENDING:(CHAPTERS[i+1].mile-CHAPTERS[i].mile)+' more miles of Route 9 before the next stop. '+(40-CHAPTERS[i+1].mile)+' miles to Mara after that.',rows:[['walkers stopped',st.kills],['head shots',st.heads],['shots that hit',acc],['time',mm]],last})},1500)}
function retry(){const c=save.cur;if(c&&c.ch==G.ch)begin(c.ch,c.pos?c:null);else begin(G.ch)}
function say(lines){for(const l of lines)G.caps.push(l)}
function pickUp(p){p.got=true;p.g.visible=false;G.picked.add(p.id||p.x+','+p.z);const k=p.kind,n=p.n||0;snd.play('pick',{g:.7});
 if(WP[k]){give(k);P.res[WP[k].ammo]+=k=='pistol'?24:k=='shotgun'?12:10;toast(WP[k].name+' taken')}else if(k=='med'){P.meds++;toast('Bandage (press '+(I.touch?'Heal':'Q')+' to use)')}else if(P.res[k]!=null){P.res[k]+=n;toast('+'+n+' '+{ammo:'pistol bullets',shells:'shotgun shells',rounds:'rifle rounds'}[k])}else toast({fuel:'Fuel can',battery:'Truck battery',key:'Bridge key'}[k]||'Taken')}
function steps(dt){const L=G.L,s=L.steps[G.step];if(!s)return;G.stepT+=dt;let prompt='',mark=s.at;const near=s.at?Math.hypot(P.x-s.at[0],P.z-s.at[1]):99;
 for(const p of L.picks){if(p.got||!p.g.visible)continue;p.g.rotation.y+=dt;if(Math.hypot(P.x-p.x,P.z-p.z)<1.5){if(p.story){const need=L.steps.findIndex(q=>q.t=='pick'&&q.id==p.id);if(need>G.step)continue}pickUp(p)}}
 if(s.t=='pick'){if(G.picked.has(s.id))return doneStep()}
 else if(s.t=='goto'){if(near<(s.r||3))return doneStep()}
 else if(s.t=='hold'){if(near<2.3&&!P.dead){prompt=s.label;if(I.use){G.holdP+=dt/s.sec;P.aimT=0;if(G.holdP>=1)return doneStep()}else G.holdP=Math.max(0,G.holdP-dt*.6)}else G.holdP=Math.max(0,G.holdP-dt)}
 else if(s.t=='kill'){let left=0,nearest=null,nd=1e9,hp=0,hp0=0;for(const z of G.zs)if(z.tag==s.tag&&!z.dead){left++;if(z.d<nd){nd=z.d;nearest=z}if(z.boss){hp=z.hp;hp0=z.hp0}}const pending=G.queue.some(q=>q.s.tag==s.tag);if(!left&&!pending&&G.stepT>.5)return doneStep();mark=nearest&&(left<=3||G.stepT>25)?[nearest.x,nearest.z]:null;$('objD').textContent=left?left+' left':'';if(s.boss)$('bossB').style.width=(hp0?hp/hp0*100:0)+'%'}
 else if(s.t=='time'){const left=s.sec-G.stepT;$('timer').textContent=Math.max(0,Math.ceil(left));if(left<=0){show('timer',false);return doneStep()}const sp=s.spawn;G.spawnT-=dt;let alive=0;for(const z of G.zs)if(!z.dead)alive++;
  if(G.spawnT<0&&alive<sp.max){G.spawnT=sp.every*(.7+R()*.6);const far=sp.pts.filter(p=>Math.hypot(p[0]-P.x,p[1]-P.z)>16),p=far[R()*far.length|0]||sp.pts[0];spawnZ({type:sp.types[R()*sp.types.length|0],x:p[0]+(R()-.5)*3,z:p[1]+(R()-.5)*3,mode:'chase'})}
  if(sp.brutes[G.bruteI]!=null&&G.stepT>sp.brutes[G.bruteI]){G.bruteI++;const p=sp.pts[2];spawnZ({type:'brute',x:p[0],z:p[1],mode:'chase',hp:480});say([['JONAH','Big one. Coming up the road.']])}mark=null}
 if(s.t!='kill')$('objD').textContent=s.at&&near<900?Math.round(near)+' m':'';
 // the marker that shows where to go
 const M=$('mark');if(mark&&!(s.t=='hold'&&near<2.3)){tmp.set(mark[0],1.5,mark[1]).project(camera);let x=tmp.x,y=tmp.y;if(tmp.z>1){x=-x;y=-1}const e=.88;if(Math.abs(x)>e||Math.abs(y)>e||tmp.z>1){const m=Math.max(Math.abs(x),Math.abs(y))||1;x=x/m*e;y=y/m*e}M.style.left=(x*.5+.5)*innerWidth+'px';M.style.top=(-y*.5+.5)*innerHeight+'px';M.hidden=false;$('markD').textContent=Math.round(Math.hypot(P.x-mark[0],P.z-mark[1]))+' m'}else M.hidden=true;
 const pe=$('prompt');if(prompt){pe.hidden=false;const want=(I.touch?'':'E')+'|'+prompt;if(pe.dataset.k!=want){pe.dataset.k=want;pe.textContent='';if(!I.touch){const k=document.createElement('kbd');k.textContent='E';pe.append(k)}pe.append((I.touch?'Hold Use: ':'Hold: ')+prompt)}}else pe.hidden=true;show('bUse',!!prompt);show('ring',G.holdP>0);$('ring').firstElementChild.style.width=G.holdP*100+'%'}

// ---------------------------------------------------------------- one frame of play
function player(dt){const L=G.L,w=WP[P.cur];P.fireT-=dt;P.shoveCd-=dt;P.aimT-=dt;P.hurt=Math.max(0,P.hurt-dt*3);P.red=Math.max(0,P.red-dt*.9);P.slow=Math.max(0,P.slow-dt);
 const sens=.0022*S.sens*(I.aim?.6:1)*(I.touch?1.5:1);P.yaw-=I.lx*sens;P.pit=clamp(P.pit-I.ly*sens*(S.invert?-1:1),-1.1,1.1);
 fdir.set(Math.sin(P.yaw)*Math.cos(P.pit),Math.sin(P.pit),Math.cos(P.yaw)*Math.cos(P.pit));rdir.set(-Math.cos(P.yaw),0,Math.sin(P.yaw));
 let aiming=(I.aim||P.aimT>0)&&!!w&&!P.dead,sprint=false,mx=I.mx,mz=I.mz;if(P.dead){mx=mz=0}
 if(!P.dead){if(I.reload)reload();if(I.shove)shove();if(I.heal)heal();if(I.swap)swap(I.swap);if(I.light){P.light=!P.light;snd.play('dry',{g:.3,rate:1.6})}if(I.fire&&G.holdP<=0)fire()}
 const moving=Math.hypot(mx,mz)>.1;if(I.sprint&&moving&&mz>.2&&!I.aim&&P.st>1&&P.reloadT<0){sprint=true;aiming=false;P.st-=15*dt;P.stT=1.2;if(P.stepK>1){P.stepK=0;noise(9)}}else{P.stT-=dt;if(P.stT<0)P.st=Math.min(100,P.st+18*dt)}
 let spd=(aiming?1.75:sprint?5.6:3.5)*(mz<-.3?.75:1)*(P.slow>0?.55:1)*(G.holdP>0?0:1);const wx=(fdir.x*0+Math.sin(P.yaw))*mz+rdir.x*mx,wz=Math.cos(P.yaw)*mz+rdir.z*mx,k=Math.min(1,dt*10);P.vx+=(wx*spd-P.vx)*k;P.vz+=(wz*spd-P.vz)*k;
 P.x+=P.vx*dt;P.z+=P.vz*dt;tmp.set(P.x,0,P.z);world.collide(tmp,.32);P.x=tmp.x;P.z=tmp.z;
 const sp=Math.hypot(P.vx,P.vz);if(aiming||G.holdP>0)P.body+=wrap(P.yaw-P.body)*Math.min(1,dt*14);else if(sp>.3)P.body+=wrap(Math.atan2(P.vx,P.vz)-P.body)*Math.min(1,dt*9);
 if(P.reloadT>=0){P.reloadT+=dt;if(P.reloadT>=w.reload){const n=Math.min(w.mag-P.guns[P.cur],P.res[w.ammo]);P.guns[P.cur]+=n;P.res[w.ammo]-=n;P.reloadT=-1}}if(P.shoveT>=0){P.shoveT+=dt/.42;if(P.shoveT>=1)P.shoveT=-1}
 const cb=Math.cos(P.body),sb=Math.sin(P.body),land=hero.hero(dt,{vx:P.vx*cb-P.vz*sb,vz:P.vx*sb+P.vz*cb,aim:aiming?1:0,pitch:clamp(P.pit,-.9,.9),twist:aiming?clamp(wrap(P.yaw-P.body),-.9,.9):0,sprint,long:w?w.long:0,reload:P.reloadT>=0?P.reloadT/w.reload:-1,shove:P.shoveT,dead:P.dead,hurt:P.hurt});
 hero.root.position.set(P.x,0,P.z);hero.root.rotation.y=P.body;if(land){P.stepK++;snd.play(ROAD[G.ch](P.x,P.z)?'step':'stepDirt',{g:sprint?.5:.3,pan:hero.foot*.15})}
 // camera: over the right shoulder, closer when aiming, and it will not go through walls
 const aw=hero.aimW,side=lerp(.62,.6,aw),back=lerp(2.7,1.6,aw)+(P.dead?G.deadT*.8:0),px=P.x,py=1.56+(P.dead?G.deadT*.5:0),pz=P.z;tmp.set(rdir.x*side-fdir.x*back,.12-fdir.y*back,rdir.z*side-fdir.z*back);const len=tmp.length();tmp.divideScalar(len);
 const hit=world.ray(px,py,pz,tmp.x,tmp.y,tmp.z,len+.25,true),cl=Math.max(.45,Math.min(len,hit-.25));camPos.set(px+tmp.x*cl,Math.max(.25,py+tmp.y*cl),pz+tmp.z*cl);camera.position.copy(camPos);
 G.shake=Math.max(0,G.shake-dt*2.2);camera.lookAt(camPos.x+fdir.x+(R()-.5)*G.shake*.03,camPos.y+fdir.y+(R()-.5)*G.shake*.03,camPos.z+fdir.z);const fov=lerp(58,w?w.fov:46,aw)+(sprint?4:0);if(Math.abs(camera.fov-fov)>.05){camera.fov+=(fov-camera.fov)*Math.min(1,dt*10);camera.updateProjectionMatrix()}
 // flashlight on his chest: it points where he looks
 G.lightT=(G.lightT||0)-dt;if(G.lightT<0){G.lightT=.12;G.lightD=world.ray(P.x,1.4,P.z,fdir.x,fdir.y,fdir.z,12)}G.lightK=(G.lightK||1)+(clamp(G.lightD/7,.1,1)**1.5-(G.lightK||1))*Math.min(1,dt*8);spot.intensity=P.light&&!P.dead?(G.ch==1||G.ch==4?50:105)*G.lightK:0;spot.position.set(P.x+rdir.x*.18+fdir.x*.25,1.38,P.z+rdir.z*.18+fdir.z*.25);spot.target.position.copy(camPos).addScaledVector(fdir,14);
 if(P.dead){G.deadT+=dt;if(G.deadT>2.6&&mode=='play'){setMode('dead');screen('dead')}}
 if(P.hp<35&&!P.dead){G.heartT-=dt;if(G.heartT<0){G.heartT=.55+P.hp/70;snd.heart(.7)}}}
function hud(dt){const w=WP[P.cur],hp=$('hp');hp.firstElementChild.style.width=P.hp+'%';hp.classList.toggle('low',P.hp<35);$('st').firstElementChild.style.width=P.st+'%';const med=P.meds?'Bandages: '+P.meds:'';if($('med').textContent!=med)$('med').textContent=med;
 const am=$('ammo');if(w){const k=P.guns[P.cur]+'/'+P.res[w.ammo];if(am.dataset.k!=k){am.dataset.k=k;am.textContent=P.guns[P.cur]+' ';const s=document.createElement('small');s.textContent='/ '+P.res[w.ammo];am.append(s)}$('wname').textContent=P.reloadT>=0?'Reloading':w.name}else{am.textContent='';am.dataset.k='';$('wname').textContent=I.touch?'No weapon. Tap Push':'No weapon. Space to push'}
 const spr=w?((I.aim?w.aimSpread:w.spread)+(I.aim?0:Math.hypot(P.vx,P.vz)*.004))*(innerHeight/2)/Math.tan(camera.fov*PI/360)+4+hero.rk*40:0,c=$('cross');c.style.visibility=w&&!P.dead?'visible':'hidden';const ci=c.children;ci[0].style.top=(-spr-9)+'px';ci[1].style.top=spr+'px';ci[2].style.left=(-spr-9)+'px';ci[3].style.left=spr+'px';
 if(G.hitT>0){G.hitT-=dt;if(G.hitT<=0)$('hit').style.opacity=0}
 // radio and spoken lines, one at a time
 G.capT-=dt;if(G.capT<0&&(G.cap||G.caps.length)){const cp=$('cap');cp.textContent='';G.cap=G.caps.shift()||null;if(G.cap){const b=document.createElement('b');b.textContent=G.cap[0];cp.append(b,G.cap[1]);G.capT=Math.max(2.4,G.cap[1].length*.058);if(G.cap[0]!='JONAH')snd.play('radio',{g:.5})}}}
function ambience(dt){const L=G.L;let chasing=0,fd=99;for(const z of G.zs)if(!z.dead&&z.alert&&z.d<22)chasing++;G.musicK+=((Math.min(1,chasing/3)*(P.dead?0:1))-G.musicK)*Math.min(1,dt*.8);snd.amb('pad',G.musicK*.34,.3);
 for(const f of L.fires)fd=Math.min(fd,Math.hypot(f.x-P.x,f.z-P.z));snd.amb('fire',clamp(1.6/(1+fd*.5),0,.6),.3);if(L.gen)snd.amb('gen',L.gen.on?clamp(2.5/(1+Math.hypot(L.gen.x-P.x,L.gen.z-P.z)*.35),0,.6):0,.4);
 if(L.alarm){if(L.alarm.on){L.alarm.t-=dt;if(L.alarm.t<0){L.alarm.on=0;L.blink.forEach(b=>{if(b.name=='alarm')b.on=0})}}snd.amb('alarm',L.alarm.on?clamp(3/(1+Math.hypot(L.alarm.x-P.x,L.alarm.z-P.z)*.25),0,.5):0,.2)}if(L.siren)snd.amb('siren',L.siren.on?.22:0,.6);
 if(L.dyn.gate&&L.dyn.gate.open){for(const g of L.dyn.gate.bars)g.position.y=Math.min(4.2,g.position.y+dt*1.2)}snd.listen(camPos.x,camPos.y,camPos.z,fdir.x,fdir.z)}
function fx(dt){if(G.flashT>0){G.flashT-=dt;if(G.flashT<=0){flashS.visible=false;flashL.intensity=0}}for(const t of tracers)if(t.t>0){t.t-=dt;if(t.t<=0)t.m.visible=false}
 for(const q of puffs)if(q.s.visible){q.t+=dt*2.2;if(q.t>=1){q.s.visible=false;continue}q.s.position.addScaledVector(q.v,dt);q.v.y-=dt*1.5;q.s.scale.setScalar(q.size*(.4+q.t*1.2));q.s.material.opacity=.85*(1-q.t)}}

// ---------------------------------------------------------------- the loop
let last=performance.now(),slow=0,fast=0,acc=0,frames=0;
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;if(document.hidden)return;G.frame=(G.frame||0)+1;const t=now/1000;
 if(mode=='play'||mode=='dead'){for(let n=G.turbo||1;n>0&&(mode=='play'||mode=='dead');n--){if(G.turbo){dt=.04;G.bot?.()}pollInput();G.time+=dt;if(mode=='play'&&G.stats)G.stats.t+=dt;if(I.pause&&mode=='play'){clearPressed();return pause()}
  G.navT-=dt;if(G.navT<0){G.navT=.35;world.flood(P.x,P.z)}player(dt);zAll(dt);if(mode=='play'){steps(dt);hud(dt)}ambience(dt);fx(dt);clearPressed()}}
 else if(mode=='title'||mode=='card'||mode=='end'||mode=='pause'){if(mode!='pause'){G.titleA+=dt*.06;const a=G.titleA,L=G.L,s=L.truck||L.spawn;if(mode!='end'){const h=L.spawn;camera.position.set(h[0]-3.2+Math.sin(a)*.8,1.45+.15*Math.sin(a*2),h[1]-4.2+Math.cos(a)*.6);camera.lookAt(h[0]+1.6,1.25,h[1]+2);hero.hero(dt,{vx:0,vz:0,aim:0,pitch:0,twist:0,reload:-1,shove:-1});spot.intensity=0;if(camera.fov!=50){camera.fov=50;camera.updateProjectionMatrix()}}
   for(const z of G.zs)if(mode=='end')zUpdate(z,dt)}clearPressed()}
 G.fade+=(G.fadeTo-G.fade)*Math.min(1,dt*2.2);
 if(world.L){world.update(mode=='pause'?0:dt,t,camera);if(!S.flash)world.flash=Math.min(world.flash,.25)}
 const u=post.u;u.time.value=t;u.gain.value=S.bright;u.fade.value=G.fade;u.red.value=P.red+(P.hp<35&&mode=='play'?.12*(1+Math.sin(t*5)):0);u.fear.value=mode=='play'?clamp((60-P.hp)/120,0,.4)+G.musicK*.12:0;u.shake.value=mode=='play'?P.hurt*.5:0;u.tired.value=mode=='play'?clamp((30-P.st)/30,0,1)*.5:0;
 post.render(scene,camera);
 // if the picture is slow, draw it a little smaller; if it is fast, sharpen it again
 acc+=dt;frames++;if(acc>2.5){const f=frames/acc;acc=frames=0;if(f<40&&scale>.55){slow++;fast=0;if(slow>=2){scale=Math.max(.55,scale-.12);resize();slow=0}}else if(f>56&&scale<1){fast++;slow=0;if(fast>=3){scale=Math.min(1,scale+.1);resize();fast=0}}else slow=fast=0}}

// ---------------------------------------------------------------- start up
async function boot(hot){const bar=$('loadB'),msg=$('loadT'),step=async(p,m)=>{bar.style.width=p*100+'%';if(m)msg.textContent=m;await new Promise(r=>setTimeout(r,0))};resize();
 try{await step(.05,'Painting the road');T=await makeTextures(renderer.capabilities.getMaxAnisotropy()>=4?4:1,p=>step(.05+p*.25));await step(.32,'Recording the night');await snd.prep(p=>step(.32+p*.3));snd.vol=S.vol;
  await step(.64,'Sculpting the walkers');for(const k in BIN){GEO[k]=loadGeo(BIN[k]);await step(.64+.03*Object.keys(GEO).length)}FK=faceKit();
  hero=new Char(GEO.hero,CAST[0],{...FK,skin:skinMat(T,false)});hero.gun=gunMesh();hero.root.add(hero.gun);scene.add(hero.root);world=new World(scene,T,Q);world.onThunder=()=>snd.play('thunder',{g:.7,at:.4+R()});fxInit();await step(.84,'Building mile 0');
  if(hot&&hot.cur)save.cur=hot.cur;wireMenus();setupInput(canvas,()=>snd.start());title();renderer.compile(scene,camera);await step(1);window.claude?.hot?.snapshot?.(()=>({cur:save.cur}));requestAnimationFrame(t=>{last=t;frame(t)})}
 catch(e){msg.textContent='The game could not start on this device: '+(e&&e.message||e);console.error(e)}}
window.__dm={G,P,I,save,begin,camera,get world(){return world},get hero(){return hero},get mode(){return mode},spawnZ,doneStep,WP,snd};
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
