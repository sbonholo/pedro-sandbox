import * as THREE from 'three';
import {loadData,CL,img} from './data.js';
import {clamp,lerp,sat,ss,damp,angd,rnd,pick} from './math.js';
import {initRig,play,stop} from './rig.js';
import {initCrowd,initWorld,setTheme,follow,W,U,hAt,men} from './world.js';
import * as Gm from './game.js';
import {S,audioOn,mute,suspend,listen,music} from './audio.js';
const {G}=Gm,$=i=>document.getElementById(i),KEY='pedro-warhorn-v1';
const touch=matchMedia('(pointer:coarse)').matches||/[?&]touch/.test(location.search),small=Math.min(innerWidth,innerHeight)<560;
const Q=touch?{px:1.6,shadow:1024,shR:20,grass:11000,grassR:19,aniso:4,leaves:70,trees:52,rain:900,hi:11,maxHi:9,bodies:26}:{px:1.75,shadow:2048,shR:27,grass:34000,grassR:31,aniso:8,leaves:110,trees:80,rain:2200,hi:19,maxHi:24,bodies:44};
const toast=(m,t=3200)=>{const e=$('toast');e.textContent=m;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,t)};
addEventListener('error',e=>{if(!toast.e){toast.e=1;toast('Something went wrong. Reload the page to keep playing.',8000);console.error(e.error||e.message)}});
// ------- save
const D={gold:120,battle:0,best:0,army:{sword:8,spear:6,archer:6,knight:4,harcher:0},up:{sword:0,armor:0,bow:0,horse:0},form:'line',mute:false,seen:false,wins:0};let sv=structuredClone(D);try{const j=JSON.parse(localStorage.getItem(KEY));if(j)sv={...D,...j,army:{...D.army,...j.army},up:{...D.up,...j.up}}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(sv))}catch(e){}};
export const BATTLES=[
 {n:"Miller's Field",th:'dawn',s:3,e:{sword:9,archer:4},plan:'march',gold:110,tip:'Swordsmen in the open. Let your archers thin them out first.'},
 {n:'Oak Ford',th:'noon',s:5,e:{sword:13,spear:6,archer:7,knight:2},plan:'march',gold:140,tip:'Their spears stop horses. Send your swords at the spears.'},
 {n:'Red Leaf Road',th:'autumn',s:8,e:{sword:13,archer:8,knight:8},plan:'rush',gold:170,tip:'Eight knights are coming. Spears on Shield wall will stop them.'},
 {n:'The Drowned Meadow',th:'rain',s:11,e:{sword:18,spear:15,archer:10,knight:4},plan:'smart',gold:200,tip:'A spear wall in the rain. Go around it with your riders.'},
 {n:'Frostgate',th:'snow',s:14,e:{sword:20,spear:10,archer:11,harcher:9},plan:'rush',gold:230,tip:'Horse archers never stand still. Your own archers can catch them.'},
 {n:'Vale of Embers',th:'dusk',s:17,e:{sword:24,spear:12,archer:12,knight:8},cmd:1,plan:'smart',gold:270,tip:'Their commander fights here. Beat him and the rest lose heart.'},
 {n:'The Long Charge',th:'noon',s:21,e:{sword:22,archer:11,knight:18,harcher:6},cmd:1,plan:'rush',gold:310,tip:'Mostly horses. Bring every spear you can pay for.'},
 {n:'Blackthorn Castle',th:'autumn',s:25,e:{sword:24,spear:12,archer:16,knight:6},cmd:1,plan:'hold',siege:1,gold:500,tip:'Archers on the walls. Move fast and fight close to the gate.'}];
const battle=i=>{if(i<8)return BATTLES[i];const k=i-7,b=BATTLES[1+i%6];return{...b,n:'Border war '+k,e:{sword:14+k*2,spear:8+k,archer:9+k,knight:6+k,harcher:3+(k>>1)},cmd:1,s:30+i*3,plan:pick(['march','rush','smart']),gold:320+k*20,tip:'The border never sleeps. Each war is bigger than the last.'}};
const capAt=()=>Math.min(56,26+sv.battle*4);
const TR={sword:{n:'Swordsmen',c:14,d:'Tough. Good against spears'},spear:{n:'Spearmen',c:14,d:'Stop horses cold'},archer:{n:'Archers',c:18,d:'Hit from far away'},knight:{n:'Knights',c:40,d:'Heavy lance charge'},harcher:{n:'Horse archers',c:36,d:'Fast, shoot on the move'}};
const FG={sword:{n:'Sharper blades',d:'Stronger hits'},armor:{n:'Better armour',d:'More health'},bow:{n:'Longer bows',d:'Stronger, straighter arrows'},horse:{n:'War horses',d:'Harder charges'}};
const FM={line:['Battle line','Swords in front, spears behind, archers at the back'],wall:['Shield wall','Tight ranks. Blocks most arrows'],wedge:['Wedge','Knights lead and punch a hole'],horns:['Bull horns','Horses wide on both sides to surround them']};
// ------- three
let ren,scene,cam,clock=0,last=0,px,paused=false;const M={q:new THREE.Quaternion(),p:new THREE.Vector3(),s:new THREE.Vector3(1,1,1),z:new THREE.Matrix4().makeScale(0,0,0)},m4=new THREE.Matrix4();
const C={yaw:0,pit:.08,d:4.4,fov:55,x:0,y:3,z:-10,top:0,aim:0,sx:0};
const I={mx:0,my:0,run:false,atk:false,atkP:false,blk:false,lock:false};
let hintT=0,wepI=0;const WP=['sword','spear','bow'];
async function boot(){const bar=$('bar');const step=v=>{bar.style.width=v+'%'};
 try{ren=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}catch(e){$('load').textContent='This device cannot show 3D. Try Chrome or Safari on a newer phone or computer.';return}
 ren.toneMapping=THREE.CustomToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.setClearColor(0x8a93a0);px=Math.min(devicePixelRatio||1,Q.px);ren.setPixelRatio(px);
 scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(55,1,.12,900);size();addEventListener('resize',size);step(12);await tick_();
 loadData(ASSETS.data);initRig();step(30);await tick_();const im={};for(const k of['mat_a','mat_n','g_a','g_n','r_a','r_n','m_a']){im[k]=await img(ASSETS[k]);step(30+Object.keys(im).length*6)}
 initCrowd(ren,im.mat_a,im.mat_n);step(78);await tick_();initWorld(ren,scene,im,Q);scene.add(men.g);step(92);await tick_();G.ui=ui;bind();camp();step(100);await tick_();mute(sv.mute);$('mute').setAttribute('aria-pressed',sv.mute);
 frame(0);$('load').classList.add('gone');setTimeout(()=>$('load').hidden=true,700)}
const tick_=()=>new Promise(r=>setTimeout(r,16));
function size(){const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);cam.aspect=w/h;C.base=w<h?66:54;cam.updateProjectionMatrix()}
// ------- camp
function lineup(){const B=battle(sv.battle);Gm.clearAll();G.up=sv.up;G.siege=!!B.siege;let n=0;for(const k in sv.army)for(let i=0;i<sv.army[k];i++){Gm.mkUnit(k,0,0,-30,0);n++}
 const h=Gm.mkHorse(0,-20,0,'cap',0,[.075,.06,.055]);G.phorse=h;const p=Gm.mkUnit('hero',0,0,-20,0);p.hp=p.max=340+sv.up.armor*45;p.dmg=62+sv.up.sword*9;G.player=p;Gm.seat(p,h);G.army[0]={cmd:p,o:{}};Gm.setSlots(0,sv.form,0,-27,0,true);for(const u of G.units)if(u.team===0){u.a.fresh=1}}
function camp(){G.state='camp';const B=battle(sv.battle);if(camp.th!==B.n){setTheme(B.th,B.s,B.siege);camp.th=B.n}lineup();document.body.dataset.st='camp';drawCamp();unlock();U.uTime.value=clock}
function drawCamp(){const B=battle(sv.battle),n=Object.values(sv.army).reduce((a,b)=>a+b,0),cap=capAt(),en=Object.values(B.e).reduce((a,b)=>a+b,0)+(B.cmd||0);$('bn').textContent=B.n;$('bi').textContent=`Battle ${sv.battle+1}. ${en} rivals.`;$('bt').textContent=B.tip;$('gold').textContent=sv.gold;$('cap').textContent=`${n} of ${cap} warriors`;
 $('troops').innerHTML=Object.entries(TR).map(([k,t])=>`<div class="tr"><div><b>${t.n}</b><span>${t.d}</span></div><button data-dis="${k}" aria-label="Send one of the ${t.n} home" ${sv.army[k]?'':'disabled'}>−</button><output>${sv.army[k]}</output><button data-rec="${k}" aria-label="Recruit ${t.n}" ${sv.gold>=t.c&&n<cap?'':'disabled'}>+<small>${t.c}</small></button></div>`).join('');
 $('forms').innerHTML=Object.entries(FM).map(([k,f])=>`<button data-form="${k}" aria-pressed="${sv.form===k}">${ICON[k]}<span>${f[0]}</span></button>`).join('');$('fd').textContent=FM[sv.form][1]+'.';
 $('forge').innerHTML=Object.entries(FG).map(([k,f])=>{const l=sv.up[k],c=60+l*50;return`<div class="tr"><div><b>${f.n}</b><span>${f.d}</span></div><i class="pips">${[0,1,2,3,4].map(i=>`<u class="${i<l?'on':''}"></u>`).join('')}</i><button data-up="${k}" ${l<5&&sv.gold>=c?'':'disabled'}>${l<5?'+<small>'+c+'</small>':'Max'}</button></div>`}).join('')}
const dots=(l)=>`<svg viewBox="0 0 44 26" aria-hidden="true">${l.map(([x,y,c])=>`<rect x="${x}" y="${y}" width="4" height="4" rx="1" class="${c||''}"/>`).join('')}</svg>`;
const ICON={line:dots([...[8,14,20,26,32].map(x=>[x,5]),...[8,14,20,26,32].map(x=>[x,11]),...[11,17,23,29].map(x=>[x,18,'b']),[0,7,'h'],[40,7,'h']]),wall:dots([...[7,12,17,22,27,32].map(x=>[x,8]),...[7,12,17,22,27,32].map(x=>[x,13]),...[12,18,24].map(x=>[x,20,'b'])]),wedge:dots([[20,1,'h'],[17,6,'h'],[23,6,'h'],[14,11],[20,11],[26,11],[11,16],[17,16],[23,16],[29,16],[15,22,'b'],[25,22,'b']]),horns:dots([[1,1,'h'],[1,6,'h'],[5,11,'h'],[39,1,'h'],[39,6,'h'],[35,11,'h'],...[12,17,22,27].map(x=>[x,14]),...[14,20,26].map(x=>[x,20,'b'])])};
function startBattle(){const B=battle(sv.battle);audioOn();lineup();const E=B.e,A={plan:B.plan,o:{}};for(const k in E)for(let i=0;i<E[k];i++){const sk=1+sv.battle*.045;Gm.mkUnit(k,1,0,40,Math.PI,{skill:sk})}
 for(const u of G.units)if(u.team===1){u.hp=u.max*=1+Math.min(12,sv.battle)*.04;u.dmg*=.92+Math.min(12,sv.battle)*.035}
 if(B.cmd){const c=Gm.mkUnit('hero',1,0,46,Math.PI,{skill:1.6,grp:'inf',boss:true});c.hp=c.max=420+sv.battle*30;c.dmg=52;A.cmd=c;c.off=[0,1.5];c.slot={x:0,z:50,yaw:Math.PI}}
 A.n0=G.units.filter(u=>u.team===1).length;G.army[1]=A;let az=46;if(B.siege){az=52;const ar=G.units.filter(u=>u.team===1&&u.role==='archer');ar.slice(0,10).forEach((u,i)=>{const x=(i<5?-1:1)*(10.5+(i%5)*2.1);u.fix=true;Gm.place(u,x,66.6,Math.PI);u.y=hAt(x>0?14:-14,66)+9.05;u.slot={x,z:66.6,yaw:Math.PI}})}
 Gm.setSlots(1,B.plan==='smart'||B.siege?'wall':B.plan==='rush'?'horns':'line',0,az,Math.PI,true);if(A.cmd){Gm.place(A.cmd,0,az+3,Math.PI);A.cmd.off=[0,-3]}
 for(const u of G.units){u.a.fresh=1}G.n0=[G.units.filter(u=>u.team===0).length,A.n0];G.state='battle';G.battleT=0;G.diff=.42+sv.battle*.035;Gm.order(0,'all','hold');const p=G.player;p.slot.yaw=0;C.yaw=0;C.pit=.10;C.top=0;wepI=0;setWep(0);Object.assign(I,{mx:0,my:0,run:false,atk:false,atkP:false,blk:false});ordUI('all','hold');document.body.dataset.st='battle';S.horn();setTimeout(()=>S.neigh(3,-22),900);
 ui.say(sv.seen?B.n:touch?'Left thumb moves. Right side looks. Tap Charge when you are ready.':'Click to look around. W A S D to ride. Press 1 for Charge.',5200);sv.seen=true;save();if(!touch)lockIt()}
// ------- ui
const ui={say(t,ms=2600){const e=$('say');e.textContent=t;e.classList.add('on');clearTimeout(ui.st);ui.st=setTimeout(()=>e.classList.remove('on'),ms)},hit(k){const e=$('x');e.classList.remove('h','k');void e.offsetWidth;e.classList.add(k?'k':'h')},hurt(a){const e=$('hurt');e.style.setProperty('--a',angd(C.yaw,a)*-57.3+'deg');e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}};
let grp='all';const cur={inf:'hold',spr:'hold',arc:'hold',cav:'hold'};
function ordUI(g,o){if(o)for(const k of g==='all'?Gm.GR:[g])cur[k]=o;const v=g==='all'?(new Set(Object.values(cur)).size===1?cur.inf:''):cur[g];for(const b of document.querySelectorAll('[data-ord]'))b.setAttribute('aria-pressed',b.dataset.ord===v);for(const b of document.querySelectorAll('[data-grp]'))b.setAttribute('aria-pressed',b.dataset.grp===g)}
function give(o){if(G.state!=='battle')return;Gm.order(0,grp,o);ordUI(grp,o);const N={all:'Everyone',inf:'Swords',spr:'Spears',arc:'Archers',cav:'Riders'}[grp],V={charge:'charge!',hold:'hold here',follow:'follow me',wall:'shield wall!'}[o];ui.say(N+', '+V,1500);o==='charge'?S.horn(.7):S.shout(G.player.x,G.player.z,1.6)}
function setGrp(g){grp=g;ordUI(g);S.ui()}
function setWep(i){wepI=(i+3)%3;const p=G.player;if(!p||p.dead)return;const w=WP[wepI];stop(p.a);p.atk=null;p.a.hold=0;p.drawing=false;p.a.pitch=0;p.a.shot=0;p.wep=w==='spear'&&p.horse?'lance':w;p.shield=w!=='bow';p.blocking=false;$('wep').innerHTML=WI[w];$('wep').setAttribute('aria-label','Weapon: '+w+'. Tap to change');$('atk').innerHTML=w==='bow'?'<b>Draw</b>':w==='spear'?'<b>Thrust</b>':'<b>Strike</b>'}
const sv_=(p)=>`<svg viewBox="0 0 48 48" aria-hidden="true">${p}</svg>`;const WI={sword:sv_('<path d="M37 5l6 .1-.1 5.900L20 33.500l-5.500-5.500z"/><path d="M9 25l14 14-3 2.500-5-3-5.500 6-4-4 6-5.500-4.500-6z"/>'),spear:sv_('<path d="M44 4l-3 12-5.500-1L10 41l-3-3 26-25.500-1-5.500z"/>'),bow:sv_('<path d="M12 4c18 4 28 14 32 32l-3 .6C37 21 27 11 11.400 7z"/><path d="M11 5l33 32" stroke-width="1.500"/><path d="M5 43l3-9 6 6zM8 37l22-22 3 3-22 22z"/>')};
function hud(){const p=G.player;if(!p)return;let a=0,b=0;for(const u of G.units)if(!u.dead&&!u.rout)u.team?b++:a++;$('na').textContent=a;$('nb').textContent=b;$('ba').style.width=100*a/G.n0[0]+'%';$('bb').style.width=100*b/G.n0[1]+'%';$('hp').style.width=100*sat(p.hp/p.max)+'%';$('hp').parentElement.classList.toggle('low',p.hp<p.max*.3);
 const h=G.phorse,c=p.horse||(h&&!h.flee&&Math.hypot(h.x-p.x,h.z-p.z)<3.2);const e=$('mnt');e.classList.toggle('off',!c);e.firstElementChild.textContent=p.horse?'Get off':c?'Ride':'Call horse';$('x').classList.toggle('aim',p.wep==='bow'&&!C.top);
 for(const g of Gm.GR){let n=0;for(const u of G.units)if(!u.dead&&u.team===0&&u.grp===g)n++;const q=document.querySelector(`[data-grp="${g}"] i`);if(q.textContent!==String(n))q.textContent=n}}
function finish(win){if(G.over)return;G.over=1;G.state='end';G.win=win;S.horn(win?1:.5);for(const u of G.units)if(!u.dead&&u.team===(win?0:1)){u.cheer=true;u.atk=null;stop(u.a);u.blocking=u.crouch=u.brace=false;u.dx=u.dz=0;if(u.horse)u.horse.want=0}if(win)S.cheer();ui.say(win?'Victory!':'You have fallen',3000);unlock();
 setTimeout(()=>{const B=battle(sv.battle),lost={},st=G.stats;let L=0,back=0;const alive={sword:0,spear:0,archer:0,knight:0,harcher:0};for(const u of G.units)if(u.team===0&&!u.dead&&u.role!=='hero')alive[u.role]++;for(const k in sv.army){const d=sv.army[k]-alive[k];const r=Math.ceil(d*(win?.65:.8));L+=d-r;back+=r;sv.army[k]=alive[k]+r}
  let g=0;if(win){g=B.gold+st.kills*4;sv.battle++;sv.wins++;sv.best=Math.max(sv.best,sv.battle)}else g=Math.round(B.gold*.35)+st.kills*3;sv.gold+=g;const n=Object.values(sv.army).reduce((a,b)=>a+b,0);if(n<14&&sv.gold<150)sv.gold=150;save();
  $('et').textContent=win?'The field is yours':'Your banner fell';$('es').innerHTML=[['Rivals you beat yourself',st.kills],['Rivals your army beat',st.mine-st.kills],['Hurt warriors who came back',back],['Warriors lost',L],['Gold earned',g]].map(([a,b])=>`<li><span>${a}</span><b>${b}</b></li>`).join('');$('eb').textContent=win?'Back to camp':'Get ready again';document.body.dataset.st='end'},win?3600:3000)}
// ------- input
function lockIt(){try{const r=$('c').requestPointerLock();r&&r.catch&&r.catch(()=>{})}catch(e){}}function unlock(){try{document.exitPointerLock&&document.exitPointerLock()}catch(e){}}
const K={};
function bind(){document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;audioOn();
  if(d.rec){const t=TR[d.rec];sv.gold-=t.c;sv.army[d.rec]++;S.ui();reline()}else if(d.dis){sv.army[d.dis]--;sv.gold+=Math.round(TR[d.dis].c*.6);S.ui();reline()}else if(d.form){sv.form=d.form;S.ui();Gm.setSlots(0,sv.form,0,-27,0,false);drawCamp();save()}else if(d.up){sv.gold-=60+sv.up[d.up]*50;sv.up[d.up]++;S.clang();reline()}
  else if(d.ord)give(d.ord);else if(d.grp){const o=['all',...Gm.GR];setGrp(d.grp===grp&&innerHeight<=520?o[(o.indexOf(grp)+1)%5]:d.grp)}else if(b.id==='go'){if(Object.values(sv.army).reduce((a,b)=>a+b,0)<1)return toast('Recruit some warriors first.');startBattle()}else if(b.id==='eb')camp();else if(b.id==='top')toggleTop();else if(b.id==='mute'){sv.mute=!sv.mute;mute(sv.mute);b.setAttribute('aria-pressed',sv.mute);save()}else if(b.id==='quit'){pause(false);G.over=1;camp()}else if(b.id==='pz')pause(true);else if(b.id==='res')pause(false)});
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{$('sheet').dataset.tab=b.dataset.tab;document.querySelectorAll('[data-tab]').forEach(q=>q.setAttribute('aria-pressed',q===b));S.ui()});
 const c=$('c');addEventListener('keydown',e=>{if(e.repeat)return;K[e.code]=1;if(G.state!=='battle'){if(e.code==='Enter'&&document.body.dataset.st==='camp'&&e.target===document.body)startBattle();return}const k=e.code;if(k==='Digit1')give('charge');else if(k==='Digit2')give('hold');else if(k==='Digit3')give('follow');else if(k==='Digit4')give('wall');else if(k==='KeyQ')setWep(wepI+1);else if(k==='KeyE')mount();else if(k==='KeyC')toggleTop();else if(k==='Tab'){e.preventDefault();const o=['all',...Gm.GR];setGrp(o[(o.indexOf(grp)+1)%5])}else if(k==='Space'){e.preventDefault();I.atk=I.atkP=true}else if(k==='KeyP')pause(!paused);else if(k==='KeyF')I.blk=true});
 addEventListener('keyup',e=>{K[e.code]=0;if(e.code==='Space')I.atk=false;if(e.code==='KeyF')I.blk=false});addEventListener('blur',()=>{for(const k in K)K[k]=0;I.atk=I.blk=false});
 c.addEventListener('mousedown',e=>{if(touch||G.state!=='battle')return;if(document.pointerLockElement!==c)lockIt();if(e.button===0){I.atk=I.atkP=true}if(e.button===2)I.blk=true;I.drag=true});addEventListener('mouseup',e=>{if(e.button===0)I.atk=false;if(e.button===2)I.blk=false;I.drag=false});addEventListener('contextmenu',e=>e.preventDefault());
 addEventListener('mousemove',e=>{if(touch||G.state!=='battle')return;if(document.pointerLockElement===c||I.drag)look(e.movementX*.0024,e.movementY*.0020)});c.addEventListener('wheel',e=>{C.zoom=clamp((C.zoom||1)+Math.sign(e.deltaY)*.12,.7,1.7)},{passive:true});
 // touch: left half moves, right half looks
 const st={},base=$('stick'),nub=base.firstElementChild;c.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!touch)return;audioOn();if(G.state!=='battle')return;const L=e.clientX<innerWidth*.45&&e.clientY>innerHeight*.3;st[e.pointerId]={L,x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY};if(L){base.style.left=e.clientX+'px';base.style.top=e.clientY+'px';base.classList.add('on')}try{c.setPointerCapture(e.pointerId)}catch(_){}});
 c.addEventListener('pointermove',e=>{const s=st[e.pointerId];if(!s)return;if(s.L){let dx=e.clientX-s.ox,dy=e.clientY-s.oy;const l=Math.hypot(dx,dy),m=52;if(l>m){dx*=m/l;dy*=m/l}I.mx=dx/m;I.my=-dy/m;I.run=l>74;nub.style.transform=`translate(${dx}px,${dy}px)`;base.classList.toggle('run',I.run)}else{look((e.clientX-s.x)*.0058,(e.clientY-s.y)*.0042);s.x=e.clientX;s.y=e.clientY}});
 const up=e=>{const s=st[e.pointerId];if(!s)return;if(s.L){I.mx=I.my=0;I.run=false;nub.style.transform='';base.classList.remove('on','run');base.style.left=base.style.top=''}delete st[e.pointerId]};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
 const hold=(id,on,off)=>{const b=$(id);let lx,ly;b.addEventListener('pointerdown',e=>{e.preventDefault();audioOn();lx=e.clientX;ly=e.clientY;try{b.setPointerCapture(e.pointerId)}catch(_){}on();b.classList.add('dn')});b.addEventListener('pointermove',e=>{if(!b.classList.contains('dn'))return;look((e.clientX-lx)*.0050,(e.clientY-ly)*.0036);lx=e.clientX;ly=e.clientY});const f=()=>{off();b.classList.remove('dn')};b.addEventListener('pointerup',f);b.addEventListener('pointercancel',f);b.addEventListener('keydown',e=>{if(e.key==='Enter')on()});b.addEventListener('keyup',f)};
 hold('atk',()=>{I.atk=I.atkP=true},()=>I.atk=false);hold('blk',()=>I.blk=true,()=>I.blk=false);$('wep').onclick=()=>setWep(wepI+1);$('mnt').onclick=()=>mount();
 document.addEventListener('visibilitychange',()=>{if(document.hidden){suspend(true);if(G.state==='battle')pause(true)}else{suspend(false);last=0}});document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(!e.target.closest('#sheet'))e.preventDefault()},{passive:false})}
function look(x,y){const k=C.aim>.5?.6:1;C.yaw-=x*k;C.pit=clamp(C.pit+y*k,-.55,.95)}
function reline(){save();lineup();drawCamp()}
function pause(v){if(G.state!=='battle'&&v)return;paused=v;$('pause').hidden=!v;if(v)unlock();last=0}
function toggleTop(){C.wantTop=!C.wantTop;$('top').setAttribute('aria-pressed',!!C.wantTop)}
function mount(){const p=G.player,h=G.phorse;if(!p||p.dead||G.state!=='battle')return;if(p.horse){const q=Gm.unseat(p);q.want=0;p.x=q.x+Math.cos(q.yaw)*1.0;p.z=q.z-Math.sin(q.yaw)*1.0;p.y=hAt(p.x,p.z);p.vx=Math.sin(q.yaw)*q.spd*.4;p.vz=Math.cos(q.yaw)*q.spd*.4;if(p.wep==='lance')p.wep='spear';p.a.flT=.3}
 else if(h&&!h.flee){const d=Math.hypot(h.x-p.x,h.z-p.z);if(d<3.2){Gm.seat(p,h);h.called=0;if(p.wep==='spear')p.wep='lance'}else{h.called=1;S.neigh(h.x,h.z);ui.say('Your horse is coming',1400)}}}
// ------- the player
const v3=new THREE.Vector3(),dir=new THREE.Vector3();
function control(dt){const p=G.player;if(!p)return;const h=p.horse,H=G.phorse;if(H&&!H.rider&&!H.flee){if(H.called){const d=Math.hypot(H.x-p.x,H.z-p.z);H.wyaw=Math.atan2(p.x-H.x,p.z-H.z);H.want=d>9?9:d>2.4?3.4:0;if(d<2.6)H.called=0}else H.want=0}
 if(p.dead||G.state!=='battle'){p.dx=p.dz=0;p.atk=null;if(h)h.want=0;p.blocking=false;return}
 let mx=I.mx,my=I.my;if(!touch||K.KeyW||K.KeyS||K.KeyA||K.KeyD){mx=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)||mx;my=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)||my}const ml=Math.hypot(mx,my);if(ml>1){mx/=ml;my/=ml}const run=I.run||K.ShiftLeft||K.ShiftRight,sp=Math.min(1,ml),my_=C.yaw+Math.atan2(-mx,my);
 p.yawS=damp(p.yawS??0,p.yawS+angd(p.yawS??0,h?h.yaw:p.yaw),1.2,dt);p.alert=true;
 const bow=p.wep==='bow',spear=p.wep==='spear'||p.wep==='lance';p.blocking=I.blk&&p.shield&&!(p.atk&&p.atk.t>0);p.bt=9;p.crouch=false;
 const tgt=softTarget(p,bow?0:spear?4.2:3.4);
 if(h){if(sp>.12){h.wyaw=my_;const back=Math.abs(angd(h.yaw,my_));h.want=(run?12.2:7.2)*sp*(back>2.2&&h.spd>4?.35:1);h.brake=back>2.2}else{h.want=0;h.brake=true}
  const aimY=bow||p.atk||p.blocking?C.yaw:h.yaw;let r=clamp(angd(h.yaw,aimY),-2.2,2.2);p.yaw+=angd(p.yaw,h.yaw+r)*(1-Math.exp(-10*dt))}
 else{const s=(p.blocking||p.drawing?1.7:run?5.7:3.9)*sp;p.dx=Math.sin(my_)*s;p.dz=Math.cos(my_)*s;let y=p.yaw;if(p.atk&&p.atk.ty!==undefined)y=p.atk.ty;else if(p.blocking||bow&&(p.drawing||p.atk))y=C.yaw;else if(sp>.12)y=tgt&&!run?Math.atan2(tgt.x-p.x,tgt.z-p.z):my_;p.yaw+=angd(p.yaw,y)*(1-Math.exp(-(p.atk?16:11)*dt));
  if(p.atk&&p.atk.lunge>0){p.atk.lunge-=dt;p.dx+=Math.sin(p.yaw)*2.6;p.dz+=Math.cos(p.yaw)*2.6}}
 p.couch=p.wep==='lance'&&(I.atk||h&&h.spd>5&&tgt);p.lc=(p.lc||0)-dt;p.a.thr=damp(p.a.thr||0,0,6,dt);
 if(p.atk){p.atk.t-=dt;if(!p.atk.done&&p.atk.t<=0){p.atk.done=true;if(!bow)blow(p,spear)}if(-p.atk.t>(p.atk.rec||.3))p.atk=null}
 if(bow)bowman(p,dt);else if(p.wep==='lance'){if(h.spd>3.8)Gm.lance(p,h);if(I.atkP&&p.lc<=0&&h.spd<=3.8){p.lc=.65;p.a.thr=1;p.atk={t:.10,rec:.4,ty:C.yaw};S.swing(p.x,p.z,1.2)}}
 else if((I.atkP||I.atk)&&(!p.atk||p.atk.done&&-p.atk.t>.14)&&!p.blocking){const c=p.cb=((p.cb||0)+1)%4;const clip=spear?['thr','ovr','thr','ovr'][c]:['sl1','bh1','sl3','bh2'][c];Gm.swing(p,clip,spear?1.55:1.62);p.atk.rec=.30;p.atk.ty=tgt?Math.atan2(tgt.x-p.x,tgt.z-p.z):C.yaw;p.atk.lunge=tgt&&Math.hypot(tgt.x-p.x,tgt.z-p.z)<1.5?0:.22;S.swing(p.x,p.z,1.3);if(Math.random()<.3)S.shout(p.x,p.z,.9);for(const u of G.units)if(!u.dead&&u.team&&Math.hypot(u.x-p.x,u.z-p.z)<2.6)Gm.willBlock(u,p)}
 I.atkP=false;if(G.time-(p.last||0)>5&&p.hp<p.max)p.hp=Math.min(p.max,p.hp+9*dt)}
function softTarget(p,r){let b=null,bs=9;for(const u of G.units){if(u.dead||u.team===0||u.fix)continue;const d=Math.hypot(u.x-p.x,u.z-p.z);if(d>r)continue;const a=Math.abs(angd(C.yaw,Math.atan2(u.x-p.x,u.z-p.z)));if(a>1.5&&d>1.6)continue;const s=d+a*1.4;if(s<bs){bs=s;b=u}}return b}
function blow(p,spear){const r=(spear?3.3:2.45)+(p.horse?.8:0),arc=spear?.55:1.25;const L=G.units.filter(u=>!u.dead&&u.team&&!u.fix).map(u=>[u,Math.hypot(u.x-p.x,u.z-p.z)]).filter(([u,d])=>d<r+(u.horse?.4:0)&&(d<.9||Math.abs(angd(p.yaw,Math.atan2(u.x-p.x,u.z-p.z)))<arc)).sort((a,b)=>a[1]-b[1]).slice(0,spear?2:3);L.forEach(([u],i)=>{Gm.strike(p,u,p.dmg*(i?.6:1)*(spear&&u.horse?2.2:spear?1.1:1)*rnd(.9,1.15),1.35,spear?'stab':'cut')})}
function bowman(p,dt){const a=p.a;if(I.atk&&!p.atk&&!p.drawing){p.drawing=true;p.dt=0;a.shot=0;a.hold=0;play(a,'bow',2.7,.95)}
 let ty=aimPoint();const d=Math.hypot(v3.x-p.x,v3.z-p.z),V=lerp(30,56,sat((p.dt||0)/.9));const want=p.drawing||p.atk?clamp(Gm.aimPitch(Math.max(3,d),v3.y-(p.y+(p.horse?2.5:1.5)),V),-.6,.7):0;a.pitch=damp(a.pitch,want,10,dt);
 if(p.drawing){p.dt+=dt;if(a.ct>=2.72&&!a.hold){a.hold=1;a.cr=0;a.ct=2.72}$('x').style.setProperty('--d',sat(p.dt/.75));if(!I.atk&&p.dt>.42){p.drawing=false;a.hold=0;a.cr=1.7;a.ct=CL.bow.hit;a.shot=1;p.atk={t:0,done:true,rec:.42};const k=sat((p.dt-.2)/.7);Gm.loose(p,v3.x,v3.y,v3.z,V,.004+.03*(1-k),(58+sv.up.bow*9)*(.55+.45*k));G.shake=Math.max(G.shake,.12);$('x').style.setProperty('--d',0)}else if(!I.atk&&a.ct<.95+.1){}}}
function aimPoint(){cam.getWorldDirection(dir);let bt=70,by=null;for(const u of G.units){if(u.dead||!u.team)continue;const cy=u.y+(u.horse?1.9:1.15),dx=u.x-cam.position.x,dy=cy-cam.position.y,dz=u.z-cam.position.z,t=dx*dir.x+dy*dir.y+dz*dir.z;if(t<3||t>85)continue;const ox=dx-dir.x*t,oy=dy-dir.y*t,oz=dz-dir.z*t,r=Math.hypot(ox,oy*.6,oz);if(r<.55+t*.020&&t<bt+4&&(!by||r<by.r)){by={u,r,t};}}
 if(by){const u=by.u,T=by.t/50;v3.set(u.x+u.vx*T,u.y+(u.horse?2.0:1.2),u.z+u.vz*T);return u}let t=4;for(;t<90;t+=1.5){const x=cam.position.x+dir.x*t,y=cam.position.y+dir.y*t,z=cam.position.z+dir.z*t;if(y<hAt(x,z))break}v3.copy(cam.position).addScaledVector(dir,t);return null}
// ------- camera
let cs=0;function camera(dt){const st=G.state;C.top=damp(C.top,C.wantTop&&st==='battle'?1:0,4,dt);G.shake=damp(G.shake,0,7,dt);cs+=dt;const p=G.player;if(C.free){const f=C.free;cam.position.set(f[0],f[1],f[2]);cam.lookAt(f[3],f[4],f[5]);fov(f[6]||45);C.f=f[6]||45;return}
 if(st==='camp'){const t=clock*.055+.55,R=innerWidth<innerHeight?9.5:7.4,wide=innerWidth>820,a=Math.sin(t)*.42+.30;const px_=p.x,pz=p.z;const x=px_+Math.sin(a)*R,z=pz+Math.cos(a)*R,y=hAt(x,z)+1.35+Math.sin(t*.7)*.25;cam.position.set(x,y,z);const off=wide?-.15:0;v3.set(px_+Math.cos(a)*off,hAt(px_,pz)+(innerWidth<innerHeight?.45:1.55),pz-Math.sin(a)*off);cam.lookAt(v3);fov(innerWidth<innerHeight?58:46);return}
 const m=p.horse,wantAim=p.wep==='bow'&&(p.drawing||p.atk)&&!p.dead?1:0;C.aim=damp(C.aim,wantAim,9,dt);const port=innerWidth<innerHeight;let D_=(m?6.4:4.3)*(C.zoom||1)*(port?1.12:1),H_=m?2.75:1.72,sx=m?.7:.62;D_=lerp(D_,m?3.6:2.3,C.aim);sx=lerp(sx,.75,C.aim);if(st==='end'){C.yaw+=dt*.22;D_*=1.5;sx=0}
 C.dd=damp(C.dd||D_,D_,6,dt);C.hh=damp(C.hh||H_,H_,6,dt);C.sx=damp(C.sx,sx*(port?.55:1),6,dt);const k=1-Math.exp(-14*dt);C.fx=lerp(C.fx??p.x,p.x,k);C.fz=lerp(C.fz??p.z,p.z,k);C.fy=damp(C.fy??p.y,p.y,9,dt);if(Math.hypot(C.fx-p.x,C.fz-p.z)>6){C.fx=p.x;C.fz=p.z;C.fy=p.y}
 const cp=Math.cos(C.pit),ox=Math.sin(C.yaw),oz=Math.cos(C.yaw);let x=C.fx-ox*cp*C.dd-oz*C.sx,z=C.fz-oz*cp*C.dd+ox*C.sx,y=C.fy+C.hh+Math.sin(C.pit)*C.dd;const g=hAt(x,z)+.35;if(y<g)y=g;
 const s=G.shake*.075,sn=(a)=>Math.sin(cs*a)*s;cam.position.set(x+sn(53),y+sn(47),z+sn(61));cam.rotation.set(0,0,0,'YXZ');cam.rotation.y=C.yaw+Math.PI;cam.rotation.x=-C.pit+(port?-.02:.02);cam.rotation.z=sn(39)*.3;
 if(C.top>.005){const t=ss(0,1,C.top),R=port?48:38;v3.set(lerp(x,C.fx-ox*R*.62,t),lerp(y,C.fy+R*.72,t),lerp(z,C.fz-oz*R*.62,t));cam.position.copy(v3);cam.rotation.x=lerp(-C.pit,-.78,t)}
 fov(lerp(C.base+(m?clamp(m.spd-6,0,7)*1.3:0),C.base-14,C.aim))}
function fov(f){C.f=C.f?C.f+(f-C.f)*.12:f;if(Math.abs(cam.fov-C.f)>.02){cam.fov=C.f;cam.updateProjectionMatrix()}}
// ------- loop
let ht=0,slow=0,acc=0,n60=0;
export function sim(dt){G.time+=dt;clock+=dt;U.uTime.value=clock;if(G.state==='battle'){G.battleT+=dt;Gm.rival(dt)}Gm.think(dt);control(dt);Gm.move(dt);Gm.physics(dt);
 if(G.state==='battle'){const p=G.player;if(p.dead)finish(false);else if(!G.units.some(u=>u.team===1&&!u.dead&&!u.rout&&!u.fix))finish(true)}
 let hot=0;if(G.state==='battle')for(const u of G.units)if(u.atk&&!u.dead)hot++;music(dt,G.state==='battle'?sat(.12+hot/22):0);ambient(dt)}
let at=0;function ambient(dt){at-=dt;if(at<0){at=.05;}}
function frame(t){requestAnimationFrame(frame);if(paused||document.hidden){last=t;return}let dt=last?(t-last)/1000:.016;last=t;const raw=dt;dt=Math.min(dt,.05);
 // keep it smooth: drop resolution only when it stays slow
 if(raw<.4){acc+=raw;if(++n60>=70){const a=acc/n60;acc=n60=0;if(a>.030&&px>.85){px=Math.max(.85,px*.86);ren.setPixelRatio(px);size()}else if(a>.030&&W.grassN!==1){W.grassN=1}else if(a<.0175&&px<Math.min(devicePixelRatio||1,Q.px)*.95){px=Math.min(Math.min(devicePixelRatio||1,Q.px),px*1.06);ren.setPixelRatio(px);size()}}}
 if(G.hitstop>0){G.hitstop-=dt;dt*=.12}if(G.slow>0){G.slow-=dt;dt*=.35}
 sim(dt);draw(dt,raw)}
export function draw(dt,raw=dt){camera(Math.min(raw,.05));cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();const p=G.player;follow(cam,p||{x:0,z:0},dt);Gm.animate(dt,cam,Q);Gm.drawArrows(M,m4);listen(cam.position.x,cam.position.z,C.yaw);if(G.state==='battle'&&(ht-=raw)<0){ht=.12;hud()}ren.render(scene,cam)}
window.__WH={_cam:()=>{camera(.033);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert()},G,Gm,sv,C,I,sim,draw,startBattle,camp,give,setWep,mount,setGrp,finish,get cam(){return cam},get ren(){return ren},pause:v=>paused=v,W,setTheme,battle,drawCamp,play,get scene(){return scene}};
boot().catch(e=>{console.error(e);$('load').textContent='The game could not load. Reload the page to try again.'});
