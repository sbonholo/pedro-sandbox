import * as THREE from 'three';
import {makeTextures,cookieTexture} from './textures.js';
import {buildLevel,setFloor,lit,U,C,W,H,CEIL,ROOMS,zoneXZ,zoneAt} from './level.js';
import {FLOORS,LAST,MON} from './floors.js';
import {Monster} from './monster.js';
import {Post} from './post.js';
import {Sound} from './audio.js';
import {Net,num,cleanName,cleanCode,MAX_PLAYERS} from './net.js';
import {Friend,COLORS} from './friend.js';
import {weaponModel,wearStd,wearView} from './weapons.js';
import {Spiders} from './spiders.js';
import {BigSpider} from './bigspider.js';
import {Patient} from './patient.js';
import {buildTrail} from './trail.js';
import {kit} from './kit.js';
import b0 from '../gen/monster0.bin';import b1 from '../gen/monster1.bin';import b2 from '../gen/monster2.bin';
const $=i=>document.getElementById(i),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
let toastT;const toast=m=>{$('toast').textContent=m;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,6000)};
addEventListener('error',e=>{if(e.message)toast('Something went wrong. Reload the page to try again.')});addEventListener('unhandledrejection',()=>{});
const store={get(k,d){try{return JSON.parse(localStorage.getItem('hollowward.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('hollowward.'+k,JSON.stringify(v))}catch{}}};
const coarse=matchMedia('(pointer:coarse)').matches;
const S=Object.assign({vol:.8,sens:1,bri:1.2,flash:matchMedia('(prefers-reduced-motion:reduce)').matches,soft:false,guide:true,spid:true,radio:true,sway:!matchMedia('(prefers-reduced-motion:reduce)').matches,q:coarse?1:2,diff:1},store.get('set',{}));const saveS=()=>store.set('set',S);
const DIFF=[{name:'Easy',chase:3.25,walk:1.25,see:.75,mem:3.2,drain:9,text:'It is slower and forgets you sooner. If it gets you, you wake up and keep your quests.'},{name:'Normal',chase:3.65,walk:1.5,see:1,mem:4.6,drain:11,text:'If it gets you, you wake up and keep your quests.'},{name:'Nightmare',chase:4.25,walk:1.85,see:1.3,mem:6.5,drain:14,text:'It is fast and sharp. You have one life.'}];
const snd=new Sound();snd.vol=S.vol;
const BYTES=[b0,b1,b2],MONS=[];let curFloor=0,F=FLOORS[1];
let R,scene,cam,post,L,M,T,flash,flashT,fill,view,G=null,mode='load',hiTex=S.q>1;
const touch={on:coarse,id:null,mx:0,my:0,look:null,run:false};
const P={x:0,z:0,y:1.62,yaw:0,pitch:0,vx:0,vz:0,st:100,out:false,rest:0,bob:0,hid:null,hideT:0,light:true,noise:0,shake:0,step:0,px:0,pz:0};

// Playing with friends: FR = the friends, CR = everyone including me. The host runs the monster and the quests, guests copy them.
const net=new Net(),FR=new Map();let CR=[P];const pend={},WT=['knife','stick','sword'],co=()=>net.on&&!!G,guest=()=>net.on&&!net.host,live=()=>mode=='play'||(mode=='menu'&&co()),up=q=>q===P?live():!q.gone&&!q.dead&&!q.away;

/* ---------- space helpers ---------- */
const solidDoor=d=>d.open<.45;
const segBox=(ax,az,bx,bz,b,g=0)=>{let t0=0,t1=1;const dx=bx-ax,dz=bz-az;for(const[p,d,lo,hi]of[[ax,dx,b.x0-g,b.x1+g],[az,dz,b.z0-g,b.z1+g]]){if(Math.abs(d)<1e-6){if(p<lo||p>hi)return false}else{let u=(lo-p)/d,v=(hi-p)/d;if(u>v)[u,v]=[v,u];if(u>t0)t0=u;if(v<t1)t1=v;if(t0>t1)return false}}return true};
const los=(ax,az,bx,bz,tall)=>{for(const w of L.walls)if(segBox(ax,az,bx,bz,w))return false;for(const d of L.doors)if(solidDoor(d)&&segBox(ax,az,bx,bz,d.box))return false;if(tall)for(const b of L.boxes)if(b.h>1.5&&segBox(ax,az,bx,bz,b))return false;return true};
const push=(o,r,doors)=>{for(let k=0;k<2;k++){const f=(b)=>{const nx=clamp(o.x,b.x0,b.x1),nz=clamp(o.z,b.z0,b.z1),dx=o.x-nx,dz=o.z-nz,d=dx*dx+dz*dz;if(d<r*r){if(d>1e-8){const l=Math.sqrt(d);o.x=nx+dx/l*r;o.z=nz+dz/l*r}else{const a=[[o.x-b.x0,-1,0],[b.x1-o.x,1,0],[o.z-b.z0,0,-1],[b.z1-o.z,0,1]].sort((p,q)=>p[0]-q[0])[0];o.x+=a[1]*(a[0]+r);o.z+=a[2]*(a[0]+r)}return true}};for(const b of L.walls)f(b);for(const b of L.boxes)f(b);if(doors)for(const d of L.doors)if(solidDoor(d)&&f(d.box)&&doors!==true)doors(d)}};
const NX=91,NZ=67,blocked=new Uint8Array(NX*NZ);
const buildNav=()=>{for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=i*.5,z=j*.5;let b=0;for(const w of L.walls)if(x>w.x0-.33&&x<w.x1+.33&&z>w.z0-.33&&z<w.z1+.33){b=1;break}if(!b)for(const w of L.boxes)if(x>w.x0-.26&&x<w.x1+.26&&z>w.z0-.26&&z<w.z1+.26){b=1;break}blocked[j*NX+i]=b}};
const lockIdx=()=>{const s=new Set();for(const d of L.doors)if(d.locked)s.add(Math.round(d.z*2)*NX+Math.round(d.x*2));return s};
const snap=(x,z)=>{const i=clamp(Math.round(x*2),0,NX-1),j=clamp(Math.round(z*2),0,NZ-1);if(!blocked[j*NX+i])return j*NX+i;let b=-1,bd=99;const zo=zoneXZ(x,z);for(let r=1;r<5;r++){for(let a=-r;a<=r;a++)for(let c=-r;c<=r;c++){const p=i+a,q=j+c;if(p<0||q<0||p>=NX||q>=NZ||blocked[q*NX+p])continue;const d=(p*.5-x)**2+(q*.5-z)**2+(zoneXZ(p*.5,q*.5)==zo?0:30);if(d<bd){bd=d;b=q*NX+p}}if(b>=0&&bd<30)break}return b};
const g_=new Float32Array(NX*NZ),from=new Int32Array(NX*NZ);
// The room you wake up in is safe on floors 1 and 2: the monster can not walk through its door. On the last floor it can.
const safeOn=()=>!!G&&G.floor<LAST,inSafe=q=>safeOn()&&zoneXZ(q.x,q.z)=='A',doorA=()=>{const d=L.doors.find(d=>d.room=='A');d.oz=d.z-d.into*1.25;return d};
function findPath(ax,az,bx,bz,mon){const s=snap(ax,az),e=snap(bx,bz);if(s<0||e<0)return null;const lk=lockIdx();if(mon&&safeOn())for(const d of L.doors)if(d.room=='A')lk.add(Math.round(d.z*2)*NX+Math.round(d.x*2));g_.fill(1e9);from.fill(-1);g_[s]=0;const h=[[0,s]];const ex=e%NX,ez=e/NX|0;const up=v=>{h.push(v);let i=h.length-1;while(i){const p=(i-1)>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p}},pop=()=>{const r=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){let a=i*2+1;if(a>=h.length)break;if(a+1<h.length&&h[a+1][0]<h[a][0])a++;if(h[a][0]>=h[i][0])break;[h[a],h[i]]=[h[i],h[a]];i=a}}return r};
 while(h.length){const[,n]=pop();if(n==e)break;const x=n%NX,z=n/NX|0;for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){if(!dx&&!dz)continue;const X=x+dx,Z=z+dz;if(X<0||Z<0||X>=NX||Z>=NZ)continue;const m=Z*NX+X;if(blocked[m]||lk.has(m))continue;if(dx&&dz&&(blocked[z*NX+X]||blocked[Z*NX+x]))continue;const c=g_[n]+(dx&&dz?1.414:1);if(c<g_[m]-1e-4){g_[m]=c;from[m]=n;up([c+Math.hypot(X-ex,Z-ez),m])}}}
 if(from[e]<0&&e!=s)return null;const o=[];for(let n=e;n>=0&&n!=s;n=from[n])o.push([n%NX*.5,(n/NX|0)*.5]);return o.reverse()}
const clear=(ax,az,bx,bz)=>{const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.2);for(let i=1;i<=n;i++){const x=lerp(ax,bx,i/n),z=lerp(az,bz,i/n);if(blocked[Math.round(z*2)*NX+Math.round(x*2)])return false}return true};

/* ---------- things you can pick up ---------- */
const items=[];
// weapons you can find. hits = how many hits before it breaks. reach in metres.
const WPN={knife:{name:'Knife',hits:1,reach:2.0,cd:.5},stick:{name:'Metal spike',hits:2,reach:2.7,cd:.7},sword:{name:'Sword',hits:3,reach:2.4,cd:.65}};
function itemMesh(kind,wt,wall){const g=new THREE.Group(),m=(c,o={})=>lit(new THREE.MeshStandardMaterial({color:c,roughness:.4,...o}),{grime:0,ao:0}),b=(w,h,d,c,x=0,y=0,z=0,o)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m(c,o));q.position.set(x,y,z);q.castShadow=true;g.add(q);return q},cy=(r1,r2,h,c,x,y,z,o)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,18),m(c,o));q.position.set(x,y,z);q.rotation.z=Math.PI/2;q.castShadow=true;g.add(q);return q};
 if(kind=='light'){cy(.022,.022,.17,'#2a2f31',0,.035,0,{metalness:.6});cy(.038,.024,.05,'#363c3e',.1,.035,0,{metalness:.6});cy(.034,.034,.004,'#fff',.127,.035,0,{emissive:'#fff2cc',emissiveIntensity:.8});b(.03,.012,.016,'#b33',.02,.06,0)}
 if(kind=='card'&&wt==2){cy(.013,.013,.3,'#4a4038',0,.02,0,{metalness:.7,roughness:.5});cy(.02,.02,.1,'#7a2a1e',-.12,.02,0);b(.03,.03,.03,'#4a4038',.15,.02,0,{metalness:.7})}
 else if(kind=='card'&&wt==3){b(.04,.06,.014,'#b9bcc0',0,.03,0,{metalness:.9,roughness:.25});b(.04,.02,.014,'#8d9094',0,.072,0,{metalness:.9,roughness:.3});b(.006,.012,.006,'#ffb14a',0,.088,0,{emissive:'#ff9a3a',emissiveIntensity:2})}
 else if(kind=='card'){b(.17,.006,.11,'#e8ecea',0,.006,0);b(.17,.007,.03,'#c23c2c',0,.007,-.035,{emissive:'#c23c2c',emissiveIntensity:.35});b(.04,.008,.045,'#556',-.05,.007,.018)}
 if(kind=='fuse'){cy(.032,.032,.13,'#e7dfc4',0,.035,0,{emissive:'#ffb347',emissiveIntensity:.28});for(const s of[-1,1])cy(.036,.036,.035,'#c99a4a',s*.075,.035,0,{metalness:.8,roughness:.25})}
 if(kind=='valve'){const c=wt?'#3f5a44':'#a8342a';cy(.03,.03,.1,'#5a5550',0,.05,0,{metalness:.6}).rotation.z=0;const w=new THREE.Mesh(new THREE.TorusGeometry(.085,.013,8,22),m(c,{metalness:.4}));w.rotation.x=Math.PI/2;w.position.y=.11;w.rotation.z=wt?.9:0;g.add(w);for(let i=0;i<3;i++){const q=b(.17,.012,.016,c,0,.11,0,{metalness:.4});q.rotation.y=i*1.047+(wt?.9:0)}}
 if(kind=='candle'){const q=cy(.022,.024,.15,'#d8d0b4',0,.075,0);q.rotation.z=0;b(.003,.014,.003,'#1a1512',0,.157,0);if(wt){const f=new THREE.Mesh(new THREE.SphereGeometry(.013,8,8).scale(1,1.9,1),new THREE.MeshBasicMaterial({color:new THREE.Color(4,2.2,.7)}));f.position.y=.185;g.add(f)}}
 if(kind=='page'){b(.21,.004,.29,'#e6dfc6',0,.004,0,{emissive:'#e6dfc6',emissiveIntensity:.05});for(let i=0;i<6;i++)b(.14,.002,.006,'#4a4436',0,.0075,-.08+i*.032)}
 if(kind=='weapon'){const w=weaponModel(wt,wearStd);if(wall)w.position.x=-.3;else{w.rotation.set(Math.PI/2,0,rand(0,6.28));w.position.y=.014}w.traverse(o=>o.castShadow=true);g.add(w)}
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:L.glow,color:kind=='page'?'#cfe3ff':kind=='weapon'?'#ff9d8a':kind=='candle'&&wt?'#ffb060':kind=='valve'&&wt?'#6fd08a':'#ffd98a',transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}));s.position.y=kind=='candle'?.19:wall?0:.07;s.scale.setScalar(.3);g.add(s);g.userData.s=s;g.userData.k=kind=='candle'&&wt?3.2:1;return g}
const addItem=(kind,x,y,z,d={})=>{const g=itemMesh(kind,d.w??d.v??d.done,d.wall);g.position.set(x,y,z);g.rotation.y=d.wall?(d.wall==2?Math.PI:0):rand(-.5,.5);scene.add(g);const i={kind,x,y,z,g,...d};i.tg={x,y,z,r:1.9,pr:.6,label:d.wall?'Hold to pull the pipe off the wall':kind=='weapon'?'Take '+WPN[d.w].name.toLowerCase():{light:'Take flashlight',card:['','Take key card','Take iron handle','Take lighter'][d.v||1],fuse:'Take fuse',page:'Read page',valve:'Hold to turn the valve',candle:'Light the candle'}[kind],hold:kind=='valve'?1.8:d.wall?1.3:0,on:d.done===undefined?null:()=>G.stage==3&&!d.done,use:()=>take(i)};items.push(i)};
/* ---------- quests ---------- */
const THING=['','fuse','valve','candle'],qt=(st,fl)=>FLOORS[fl].q[st][0]||FLOORS[1].q[st][0],order=()=>G.ord.map(i=>ROOMS[G.fr[i]].name).join(', ');
const goalRooms=()=>G.stage==3?G.fr.filter((r,i)=>!G.got.includes(i)):[F.q[G.stage][2]];
function showQuest(anim=true){const q=F.q[G.stage];$('qt').textContent=qt(G.stage,G.floor)+(G.stage==3?` (${G.fuses} of ${F.need})`:'');let s=q[0]?q[1]:FLOORS[1].q[G.stage][1];if(G.stage==3)s=G.floor==3?'The order: '+order()+'.':'Look in '+goalRooms().map(r=>ROOMS[r].name).join(', ')+'.';if(G.stage==6)s=`The code is ${G.code}. Go to Reception.`;if(G.stage==7)s=`${['','The doors open','The ladder comes down','The roof door opens'][G.floor]} in ${Math.ceil(G.hold)} seconds.`;$('qs').textContent=s;if(anim){$('quest').classList.remove('new');void $('quest').offsetWidth;$('quest').classList.add('new')}
 $('bHit').hidden=!G.wp;$('bag').innerHTML=[`Floor ${G.floor} of ${LAST}`,G.wp&&`${WPN[G.wp.t].name}: ${G.wp.hp} hit${G.wp.hp>1?'s':''}`,G.stage>1&&G.stage<5&&['','Key card','Iron handle','Lighter'][G.floor],G.pages.length&&`Pages: ${G.pages.length} of 5`].filter(Boolean).map(t=>`<span>${t}</span>`).join('')}
function setStage(n){G.stage=n;showQuest();save()}
const save=()=>{if(G&&!G.over&&!G.co)store.set('save',{v:1,wm:G.wm,floor:G.floor,ord:G.ord,stage:G.stage>6?(F.code?6:4):G.stage,fuses:G.fuses,time:G.time,caught:G.caught,pages:G.pages,diff:G.diff,code:G.code,fr:G.fr,pr:G.pr,got:G.got,wp:G.wp,ws:G.ws,hits:G.hits,pg:G.pg,bat:G.bat,inv:G.inv})};
let sayT;const say=(t,s=4.2)=>{const e=$('say');e.textContent=t;e.style.opacity=1;clearTimeout(sayT);sayT=setTimeout(()=>e.style.opacity=0,s*1000)};

const timers=[];const after=(t,f)=>timers.push([t,f]); // counts game time, so pausing is safe
/* ---------- start, restart ---------- */
// what should be lying around right now. Anything missing is put there, anything already taken goes away.
const sp=r=>L.spots.find(s=>s.room==r);
function syncItems(){const want=new Map(),at=(kind,k,q,d)=>want.set(k,()=>addItem(kind,q.x,q.y,q.z,{k,...d})),c=L.anchors.card;if(G.stage<1)at('light','light',sp('A'));if(G.stage<2)at('card','card'+G.floor,{x:c[0],y:c[1],z:c[2]},{v:G.floor});
 G.fr.forEach((r,i)=>{const g=G.got.includes(i);if(G.floor==1){if(!g)at('fuse','f'+i,sp(r),{room:r,i})}else at(G.floor==2?'valve':'candle',`v${i}:${+g}`,sp(r),{room:r,i,done:g})});G.pr.forEach((r,i)=>{if(!G.pages.includes(i))at('page','p'+i,sp(r),{i})});G.ws.forEach((w,wi)=>{if(w)at('weapon',`w${wi}:${w.t}:${w.hp}:${w.wall||0}`,w,{w:w.t,hp:w.hp,wi,wall:w.wall})});
 for(const i of items.slice())if(!want.delete(i.k)){scene.remove(i.g);items.splice(items.indexOf(i),1)}for(const[k,f]of want)if(!(pend[k]>time))f();syncMounts()}
function newGame(old){for(const k in pend)delete pend[k];clearMounts();fearStop(1);FD.next=rand(32,48);FD.last='';timers.length=0;for(const i of items)scene.remove(i.g);items.length=0;const fl=old&&old.floor||1;if(fl!=curFloor)loadFloor(fl);
 const pool=['B','D','G','K','M','F','H','I','J','L','N','O','P','Q'].sort(()=>Math.random()-.5);let fr=[];for(const r of pool)if(fr.length<F.need&&fr.every(o=>Math.hypot(ROOMS[o].cx-ROOMS[r].cx,ROOMS[o].cz-ROOMS[r].cz)>12))fr.push(r);for(const r of pool)if(fr.length<F.need&&!fr.includes(r))fr.push(r);
 const pr=pool.filter(r=>!fr.includes(r)).slice(0,5);G=Object.assign({wm:[],floor:fl,ord:[0,1,2,3].sort(()=>Math.random()-.5),stage:F.start,fuses:0,time:0,caught:0,pages:[],diff:S.diff,code:String(1000+Math.random()*9000|0),fr,pr,got:[],hold:0,black:0,over:false,scare:rand(35,55),glimpse:false,exitOpen:0,kid:false,tray:rand(40,80),heart:0,th:rand(15,30),bat:100,inv:{bat:1,glow:1,noise:0},pg:0,air:1},old||{});
 for(const d of L.doors){d.locked=!!ROOMS[d.room].locked&&G.stage<3;d.target=0;L.setDoor(d,0)}
 if(!G.ws){ // weapons: knives on tables in rooms, a spike near the start, a spike and a sword somewhere in the hallways
  const fl=(x,z)=>{const n=snap(x,z);return{x:n%NX*.5,y:.02,z:(n/NX|0)*.5}},free=pool.filter(r=>!G.fr.includes(r)&&!G.pr.includes(r)),hall=()=>Math.random()<.6?fl(rand(3,42),pick([7.5,16.5,25.5])+rand(-.9,.9)):fl(pick([1.5,22.5,43.5])+rand(-.8,.8),rand(9,24));
  // the metal spikes are pipes on the hallway walls: one near where you wake up, one anywhere. You have to pull them off.
  const pipe=(x0,x1,rows)=>{for(let k=0;k<90;k++){const cy=pick(rows),sd=pick([-1,1]),cx=clamp(rand(x0,x1)/3|0,0,W-1),zo=zoneAt(cx,cy+sd);if(zo=='.'||zo==' ')continue;const x=cx*3+rand(.85,2.15),wz=sd<0?cy*3+.08:cy*3+2.92,z=wz-sd*.1;
    if(L.doors.some(d=>Math.abs(d.z-(sd<0?cy*3:cy*3+3))<.3&&Math.abs(d.x-x)<1.6)||L.boxes.some(b=>x+.8>b.x0&&x-.8<b.x1&&Math.min(z,z-sd*.9)<b.z1&&Math.max(z,z-sd*.9)>b.z0))continue;return{x,y:1.25,z,wall:sd<0?1:2}}return null};
  const ax=ROOMS.A.cx,near=pipe(clamp(ax-5,1,43),clamp(ax+9,1,43),[2])||fl(clamp(ax+rand(4,9),2,43),7.5+rand(-.8,.8)),far=pipe(1,44,[2,5,8])||hall();
  G.ws=[{t:'stick',...near},{t:'knife',...sp(free[0])},{t:'knife',...sp(free[1])},{t:'stick',...far},{t:'sword',...hall()}].map(w=>({t:w.t,hp:WPN[w.t].hits,x:w.x,y:w.y,z:w.z,...(w.wall?{wall:w.wall}:{})}));G.wm=[];G.ws.forEach((w,i)=>{if(w.wall)G.wm.push({i,x:w.x,z:w.z,d:w.wall})})}
 syncItems();setWview();if(SP){SP.spawn();SP.mesh.visible=S.spid}phantom();G.amb=rand(45,90);HIS.length=0;trailNew();lootNew();if(PT){PT.gone(false);PT.set(0,0,0)}
 powerLamps();drawScreens();L.exitPlane.scale.x=.001;L.exitPlane.visible=false;spawn(!old||G.stage==0);AI.reset();AI.T=P;if(G.stage>=2&&!guest())AI.wake();if(G.stage>=7)alarm();showQuest()}
function spawn(first){P.sw=0;Object.assign(P,{x:ROOMS.A.X+3.5+(net.on?rand(-.7,.7):0),z:ROOMS.A.Z+3+(net.on?rand(-.8,.8):0),y:1.62,yaw:Math.PI/2,pitch:-.12,st:100,out:false,hid:null,light:G.stage>0,vx:0,vz:0,shake:0});$('sta').className=''}
function start(old){snd.start();snd.volume(S.vol);newGame(old);mode='play';ui();fadeV=0;fadeTo=1;$('dot').className='';say(old?`Back in ${ROOMS.A.name}.`:'Where am I? It is so dark.');lock()}
function powerLamps(){const on=G.stage>=5;L.fixtures.forEach((f,i)=>{if(f.type!='tube'){f.mode='on';return}if(f.base===undefined)f.base=f.color.clone();f.color.copy(f.base);const k=(i*7919%100)/100;if(on)f.mode=k<.72?'on':k<.93?'flick':'off';else f.mode=k<.2?'flick':k<.3?'dim':'off';if(f.zone=='A'){const a=f.x<ROOMS.A.cx;f.mode=G.floor==1?(on||a?'on':'dim'):G.floor==2?(a?'flick':on?'dim':'off'):'off'}});L.genLight.color.set(on?'#7dffa0':'#ff7a2a');snd.power(on,L.panel.x+2.5,L.panel.z+.8)}
function drawScreens(){const on=G&&G.stage>=5;L.screens.forEach((s,k)=>{const g=s.c.getContext('2d');g.fillStyle=on?'#04150c':'#050808';g.fillRect(0,0,256,192);if(on){g.fillStyle='#8dffb4';g.font='700 30px "Barlow Condensed",sans-serif';if(k==1&&F.code){g.fillText('STAIRS DOOR',24,48);g.font='800 84px "Barlow Condensed",sans-serif';g.fillText(G.code,44,136);g.font='600 22px "Barlow Condensed",sans-serif';g.fillText('Locked',24,174)}else{g.fillText(k?'CAMERA 7':'CAMERA 2',18,36);g.strokeStyle='#5fc98a';g.lineWidth=3;g.beginPath();g.moveTo(0,190);g.lineTo(100,90);g.lineTo(156,90);g.lineTo(256,190);g.moveTo(100,90);g.lineTo(100,60);g.lineTo(156,60);g.lineTo(156,90);g.stroke();for(let i=0;i<300;i++){g.fillStyle=`rgba(140,255,180,${Math.random()*.3})`;g.fillRect(Math.random()*256,Math.random()*192,4,1)}}}s.t.needsUpdate=true;s.m.color.setScalar(on?1.5:1)})}

/* ---------- monster brain ---------- */
const hd_=q=>q.hid||null;
const AI={x:0,z:0,yaw:0,state:'off',path:null,pi:0,t:0,alert:0,seen:0,lx:0,lz:0,spd:0,doorT:0,search:0,since:0,
 reset(){Object.assign(this,{state:'off',alert:0,path:null,since:0,search:0,seen:9,ghost:null,doorT:0,howl:0,ht:-99});M.root.visible=false;snd.monsterOff()},
 // everyone hears its voice: the count goes to the guests, who play the same sound
 voice(k){this.vn=(this.vn||0)+1;this.vk=k;this.vo(k)},
 vo(k){const p=[this.x,1.8,this.z];if(k=='roar')snd.roar(p,!los(this.x,this.z,P.x,P.z),MON[F.mon].pitch);if(k=='ratl')snd.play('ratl',{pos:p,g:1.8,ref:3,wet:.5});if(k=='hurt')snd.hurt(p);if(k=='scr')snd.scream(S.soft?.25:.6,p);if(k=='shr'){const n=Math.hypot(p[0]-P.x,p[2]-P.z),g=S.soft?.4:1;snd.shriek(p,g*(los(this.x,this.z,P.x,P.z)?1:.6),[1,.82,.68][F.mon]);if(n<18)after(.22,()=>jolt(.9*g*(1-n/20)))}if(k=='bang'){const d=doorA(),q=[d.x,1.2,d.z],n=Math.hypot(d.x-P.x,d.z-P.z);snd.slam(q,.9);snd.play('knock',{pos:q,g:1.5,wet:.4});if(d.open<.3)L.setDoor(d,Math.max(d.open,.07));if(n<8)P.shake=Math.max(P.shake,.5*(1-n/8))}},
 // the one it is after is in the safe room. It stands at the door, beats on it, and in the end it gives up.
 siege(dt,d,q){this.path=null;this.spd=0;this.sg=(this.sg||0)+dt;const a=Math.atan2(d.x-this.x,d.z-this.z)-this.yaw,f2=G.floor>=2;this.yaw+=clamp(Math.atan2(Math.sin(a),Math.cos(a)),-dt*6,dt*6);
  if(!this.sgOn){this.sgOn=1;this.sb=.35;if(f2&&d.target<.5&&!d.locked){d.target=1;d.fast=1;snd.slam([d.x,1.2,d.z])}} // on floor 2 it throws the door open
  if((this.sb-=dt)<=0){this.sb=rand(.5,1.05);this.voice(d.open<.5?'bang':Math.random()<.5?'ratl':'scr')}
  if(this.sg>(f2?6.5:4.2)){this.sg=0;this.sgOn=0;this.blind=time+16;this.voice('roar');this.run(7);if(inSafe(P)&&G.sfN!=G.floor){G.sfN=G.floor;after(1.6,()=>say(f2?'It got the door open. It did not come in. Not yet.':'It will not come in here. This room is safe.',5))}return this.place(dt,'stand')}
  return this.place(dt,this.sb<.16?'grab':'stand')},
 onMe(){return guest()?this.me:this.T===P},
 hit(){this.state='stun';this.stun=2.3;this.t=0;this.path=null;this.alert=0;this.star=0;this.doorT=0;this.seen=9;this.voice('hurt')},
 far(){let b=null,bd=0;for(const[x,z]of[[1.5,7.5],[22.5,7.5],[43.5,7.5],[1.5,25.5],[22.5,25.5],[43.5,25.5],[1.5,16.5],[43.5,16.5]]){const d=Math.min(...CR.map(q=>Math.hypot(x-q.x,z-q.z)))+rand(0,6);if(d>bd){bd=d;b=[x,z]}}return b},
 wake(){const f=this.far();this.x=f[0];this.z=f[1];this.state='patrol';this.path=null;this.t=0;this.since=0;M.root.visible=true},
 go(x,z){const p=findPath(this.x,this.z,x,z,true);this.path=p;this.pi=0;return!!p},
 hear(x,z,r){if(this.state=='off'||this.state=='ghost'||this.state=='chase'||this.state=='stun'||this.state=='flee'||this.state=='feast')return;const d=Math.hypot(x-this.x,z-this.z);if(d<r*MON[F.mon].hear*(MON[F.mon].listen&&this.spd<.1?1.6:1)){this.lx=x;this.lz=z;if(this.state!='hunt'){this.state='hunt';if(d<16)this.voice('roar')}this.go(x,z)}},
 sees(P){const dx=P.x-this.x,dz=P.z-this.z,d=Math.hypot(dx,dz);if(hd_(P)||!up(P)||(this.blind>time&&inSafe(P)))return 0;const D=DIFF[G.diff];let lamp=0;for(const f of L.fixtures)if(f.type=='tube'&&f.cur>.4&&Math.hypot(f.x-P.x,f.z-P.z)<4)lamp=1;const K=MON[F.mon],R_=(K.dark?7.5:P.light&&G.stage>0?15:lamp?11:5.5)*(D.see*.5+.5)*K.see;if(d>R_)return 0;const dot=(dx*Math.sin(this.yaw)+dz*Math.cos(this.yaw))/(d||1);if(dot<(this.state=='chase'?-.3:K.fov??.25)&&d>1.5)return 0;if(!los(this.x,this.z,P.x,P.z,true))return 0;return(d<3.2?7:lerp(3.2,.8,d/R_))*D.see},
 // who it is after: the one it sees best, or else whoever is nearest
 look(){let b=null,bs=0,sv=0;for(const q of CR){const s=this.sees(q);if(!s)continue;let w=s/(1+Math.hypot(q.x-this.x,q.z-this.z)*.25);if(q===this.T&&this.state=='chase')w*=2.2;if(w>bs){bs=w;b=q;sv=s}}
  if(b){const n=b!==this.T;this.T=b;if(n&&this.state=='chase'&&b===P)this.spot();return sv}
  if(!up(this.T)||(this.state!='chase'&&CR.length>1)){let bd=1e9,t=null;for(const q of CR)if(up(q)){const d=Math.hypot(q.x-this.x,q.z-this.z);if(d<bd){bd=d;t=q}}if(t&&t!==this.T){if(this.state=='chase')this.seen=9;this.T=t}}return 0},
 follow(dt,sp){if(this.doorT>0){this.doorT-=dt;this.spd=0;if(this.doorT<=0&&this.door){const d=this.door;d.target=1;d.fast=this.state=='chase';snd[this.state=='chase'?'slam':'creak']([d.x,1.2,d.z]);if(Math.hypot(d.x-P.x,d.z-P.z)<6)P.shake=Math.max(P.shake,.35)}return false}
  if(!this.path||this.pi>=this.path.length)return true;while(this.pi<this.path.length-1&&clear(this.x,this.z,...this.path[this.pi+1]))this.pi++;const[tx,tz]=this.path[this.pi];let dx=tx-this.x,dz=tz-this.z,d=Math.hypot(dx,dz);
  for(const o of L.doors)if(o.target<.5&&!o.locked&&Math.hypot(o.x-this.x,o.z-this.z)<1.15&&segBox(this.x,this.z,tx+dx/d*.7,tz+dz/d*.7,o.box,.12)){this.door=o;this.doorT=this.state=='chase'?.5:1.1;return false}
  const wy=Math.atan2(dx,dz);let a=wy-this.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));this.yaw+=clamp(a,-dt*(sp>3?7:3.6),dt*(sp>3?7:3.6));const f=Math.max(.15,Math.cos(a));this.spd=lerp(this.spd,sp*f,Math.min(1,dt*5));const st=Math.min(d,this.spd*dt);if(d>1e-4){this.x+=dx/d*st;this.z+=dz/d*st}if(d<.18)this.pi++;return this.pi>=this.path.length},
 chase(){if(this.state=='chase')return;this.sg=0;this.sgOn=0;this.state='chase';this.star=0;this.path=null;this.t=0;this.gal=Math.random()<[.6,.35,.5][F.mon];const q=this.T,cg=q&&hd_(q)&&hd_(q).caught;this.howl=cg||time-(this.ht??-99)<14?0:1.25;if(this.howl)this.ht=time;this.voice(this.howl?'shr':'roar');if(this.T===P)this.spot()},
 spot(){snd.stinger(S.soft?.3:.75);snd.play('gasp',{g:.5,wet:.05,at:.15});P.shake=.6;G.chases=(G.chases||0)+1;if(G.chases==1)say('RUN!',2)},
 // it caught somebody (or was scared off): run far away
 // a fake retreat: it walks off as if it has given up, waits out of sight, and then comes back to where it lost you
 bait(){const a=rand(0,6.28),x=clamp(this.lx+Math.cos(a)*rand(8,11),1.5,43.5),z=clamp(this.lz+Math.sin(a)*rand(8,11),1.5,31);if(!this.go(x,z))return false;this.state='bait';this.bw=rand(1.5,3);this.peeked=0;return true},
 run(t=MON[F.mon].flee){this.state='flee';this.fleeT=t;this.path=null;this.alert=0;this.seen=9;const f=this.far();this.go(f[0],f[1])},
 update(dt){if(this.state=='off')return;const D0=DIFF[G.diff],K=MON[F.mon],D={...D0,chase:D0.chase*K.speed,walk:D0.walk*K.speed,mem:D0.mem*(K.mem||1)};let anim='walk';this.t+=dt;this.since+=dt;
  if(this.state=='feast'){this.fe-=dt;this.spd=0;if(this.fe<=0)this.run(8);return this.place(dt,'grab')}
  const s=this.state=='ghost'||this.state=='stun'||this.state=='flee'?0:this.look(),P=this.T,d=Math.hypot(P.x-this.x,P.z-this.z);
  if(this.state=='ghost')return this.ghosted(dt);
  if(this.state=='stun'){ // just got hit: it reels back, then runs
   this.stun-=dt;const k=Math.max(0,1-this.t/.4);if(k>0&&d>.01){this.x+=(this.x-P.x)/d*2.6*k*dt;this.z+=(this.z-P.z)/d*2.6*k*dt;push(this,.32,true)}this.spd=0;this.place(dt,'hurt',d);if(this.stun<=0){this.run()}return}
  if(this.state=='flee'){this.fleeT-=dt;if(this.follow(dt,D.chase*1.08)||this.fleeT<=0){this.state='patrol';this.path=null;this.since=0;this.alert=0;this.wait=2}return this.place(dt,this.doorT>0?'stand':'run',d)}
  if(s){this.seen=0;this.lx=P.x;this.lz=P.z;this.since=0}else this.seen+=dt;
  if(this.state!='chase'){this.alert=clamp(this.alert+(s?s*dt:-dt*.45),0,1);if(this.alert>=1)this.chase()}
  if(this.state!='chase'&&s&&this.alert>.12&&!(this.lean>0)){ // it noticed something: it stops and stares
   if(!this.star){this.star=1;this.voice('ratl')}const q=Math.atan2(P.x-this.x,P.z-this.z)-this.yaw;this.yaw+=clamp(Math.atan2(Math.sin(q),Math.cos(q)),-dt*3,dt*3);this.spd=0;return this.place(dt,'stand',d)}
  if(this.star&&!s&&this.state!='chase'){this.star=0;if(this.alert>.3){this.state='hunt';this.go(this.lx,this.lz)}}
  if(this.state=='chase'){anim='run';this.alert=1;if((this.sct=(this.sct??rand(2.5,4))-dt)<=0){this.sct=rand(3.5,6);this.voice('scr')}const known=s||this.seen<1.1;if(known&&!hd_(P)){this.lx=P.x;this.lz=P.z}
   if(hd_(P)&&hd_(P).caught){this.lx=hd_(P).fx;this.lz=hd_(P).fz;if(Math.hypot(this.lx-this.x,this.lz-this.z)<1.25)return this.got(P)}
   // it stops, opens up and screams at you. That is your head start.
   if(this.howl>0){this.howl-=dt;this.spd=0;this.path=null;this.sct=rand(3.5,5);const a=Math.atan2(this.lx-this.x,this.lz-this.z)-this.yaw;this.yaw+=clamp(Math.atan2(Math.sin(a),Math.cos(a)),-dt*9,dt*9);return this.place(dt,'howl')}
   if(this.gal&&d>3.2)anim='gallop';
   const sf=safeOn()&&zoneXZ(this.lx,this.lz)=='A'?doorA():null;if(sf&&Math.hypot(sf.x-this.x,sf.oz-this.z)<.75)return this.siege(dt,sf,P);
   if(this.t>.25||!this.path){this.t=0;sf?this.go(sf.x,sf.oz):this.go(this.lx,this.lz)}const end=this.follow(dt,D.chase*(d<2.4&&s?1.06:1));
   if(!hd_(P)&&d<.95&&!inSafe(P)&&los(this.x,this.z,P.x,P.z))return this.got(P);
   if(!(hd_(P)&&hd_(P).caught)&&(this.seen>D.mem||(end&&this.seen>1.3))){this.state='search';this.search=3;this.path=null;this.alert=.5;this.t=0;this.wait=1.2}}
  else if(this.state=='hunt'){anim='walk';if(this.follow(dt,D.walk*1.9)){this.state='search';this.search=2;this.path=null;this.wait=1.4;this.t=0}}
  else if(this.state=='search'){if(this.wait>0){this.wait-=dt;anim='stand';this.spd=0;this.yaw+=Math.sin(this.t*1.6)*dt*1.5;
    if(hd_(P)&&d<2.1&&!this.peeked&&los(this.x,this.z,P.x,P.z)){this.peeked=1;this.lean=2.6;this.wait=2.8;if(P===CR[0])this.peek()}
    if(this.lean>0){this.lean-=dt;anim='lean';const a=Math.atan2(P.x-this.x,P.z-this.z);this.yaw+=clamp(Math.atan2(Math.sin(a-this.yaw),Math.cos(a-this.yaw)),-dt*4,dt*4)}}
   else if(!this.path){const hk=this.hk||(this.hk=new Set()),hs=hk.size<(K.hides||0)?L.hides.filter(h=>!hk.has(h)&&Math.hypot(h.x-this.lx,h.z-this.lz)<8.5).sort((a,b)=>Math.hypot(a.x-this.lx,a.z-this.lz)-Math.hypot(b.x-this.lx,b.z-this.lz))[0]:null;
    if(hs){hk.add(hs);this.hc=this.go(hs.x+Math.sin(hs.rot)*.95,hs.z+Math.cos(hs.rot)*.95)?hs:null} // it goes round the hiding places near where it lost you, and looks in each
    else if(this.search--<=0){this.hk=null;if(!(Math.random()<(K.fake||0)&&this.bait())){this.state='patrol';this.path=null;this.since=0;this.peeked=0}}else{const zo=zoneXZ(this.lx,this.lz);let x,z;if(zo!='.'&&ROOMS[zo]){const r=ROOMS[zo];x=r.X+rand(1.5,r.w-1.5);z=r.Z+rand(1,r.d-1)}else{x=clamp(this.lx+rand(-7,7),1.5,43.5);z=clamp(this.lz+rand(-4,4),1.5,31)}if(hd_(P)&&d<9&&Math.random()<.45&&zoneXZ(this.x,this.z)==zoneXZ(P.x,P.z)){x=hd_(P).fx;z=hd_(P).fz}this.go(x,z)}}
   else if(this.follow(dt,D.walk*1.35)){this.path=null;if(this.hc){this.hc=null;this.lean=1.9;this.wait=2.1;this.peeked=1;if(hd_(P)&&d<2.4&&P===CR[0])this.peek()}else this.wait=rand(1,2.2)}}
  else if(this.state=='bait'){if(this.follow(dt,D.walk*1.15)){anim='stand';this.spd=0;if((this.bw-=dt)<=0){this.state='hunt';this.go(this.lx,this.lz)}}}
  else{ // patrol: wanders, and slowly drifts toward the player
   if(!this.path||this.follow(dt,D.walk)){if(this.wait>0){this.wait-=dt;anim='stand';this.spd=0}else{this.wait=Math.random()<(K.listen?.75:.4)?rand(.8,2.4)*(K.listen?1.6:1):0;const nearP=Math.random()<clamp(.18+this.since/110,0,.8);let x,z;if(nearP){x=P.x+rand(-9,9);z=P.z+rand(-7,7)}else if(Math.random()<.4){const r=ROOMS[pick(Object.keys(ROOMS).filter(k=>k!='R'||G.stage>2))];x=r.cx;z=r.cz}else{x=pick([1.5,7.5,16.5,22.5,28.5,37.5,43.5]);z=pick([7.5,16.5,25.5])}this.go(clamp(x,1,44),clamp(z,1,32))}}}
  this.place(dt,anim,d)},
 peek(){after(.9,()=>{if(hd_(P)&&this.an=='lean'){snd.stinger(S.soft?.15:.4);P.shake=.3}})},
 // its hands are on somebody. My own game decides if it got me. A friend's game decides for them, so here it only waits.
 got(q){if(q===P)return die();this.place(0,'grab')},
 place(dt,anim){const r=M.root,q=this.T,d=Math.hypot(P.x-this.x,P.z-this.z);this.an=anim;r.position.set(this.x,0,this.z);r.rotation.y=this.yaw;let a=Math.atan2(q.x-this.x,q.z-this.z)-this.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));const lk=this.alert>.15||/run|gallop/.test(anim)?clamp(a,-1.1,1.1):Math.sin(this.t*.8)*.5;if(!(this.oc=((this.oc||0)+1)%6))this.occ=!los(this.x,this.z,P.x,P.z);const occ=this.occ,lp=this.alert>.15||/run|gallop/.test(anim)?clamp(Math.atan2(q.y-2.1,Math.max(.7,Math.hypot(q.x-this.x,q.z-this.z)))*.8,-.7,.3):0;
  if(M.animate(dt,anim=='walk'&&this.spd<.12?'stand':anim,this.spd,lk,lp)&&d<24){snd.mstep([this.x,.1,this.z],/run|gallop/.test(anim),occ);if(d<7)P.shake=Math.max(P.shake,(/run|gallop/.test(anim)?.32:.12)*(1-d/7))}
  snd.monster(this.x,1.7,this.z,/run|gallop/.test(anim),occ)},
 // fake charge: it rushes down the hall in the dark, then is gone
 tryGhost(){if(zoneXZ(P.x,P.z)!='.'||hd_(P))return false;const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);const ax=Math.abs(fx)>Math.abs(fz);const sx=ax?Math.sign(fx):0,sz=ax?0:Math.sign(fz);let n=0,x=P.x,z=P.z;while(n<17&&zoneXZ(x+sx*(n+1),z+sz*(n+1))=='.')n++;if(n<11)return false;n=Math.min(n,16);x=ax?P.x+sx*n:Math.floor(P.x/3)*3+1.5;z=ax?Math.floor(P.z/3)*3+1.5:P.z+sz*n;this.back=[this.x,this.z,this.state];this.x=x;this.z=z;this.yaw=Math.atan2(-sx,-sz);this.state='ghost';this.t=0;this.gx=-sx;this.gz=-sz;snd.clang([x,1,z]);M.root.visible=true;return true},
 ghosted(dt){const d=Math.hypot(P.x-this.x,P.z-this.z);G.black=Math.max(G.black,.1);if(this.t<1.1){this.spd=0;this.place(dt,'stand',d);return}if(!this.scr){this.scr=1;snd.scream(S.soft?.25:.6,[this.x,1.8,this.z])}const dx=P.x-this.x,dz=P.z-this.z;this.spd=8.5;this.yaw=Math.atan2(dx,dz);this.x+=dx/d*8.5*dt;this.z+=dz/d*8.5*dt;this.place(dt,'run',d);if(d<1.7||this.t>4||!los(this.x,this.z,P.x,P.z)){snd.slam(null,S.soft?.4:1);P.shake=S.soft?.4:1;G.black=1.6;G.fl=1.1;this.scr=0;const f=this.far();this.x=f[0];this.z=f[1];if(this.back[2]=='off')this.reset();else{this.state='patrol';this.path=null;this.since=0}}}};

/* ---------- player ---------- */
const keys={};
let myNoise=0;function noise(r){if(guest())myNoise=Math.max(myNoise,r);else AI.hear(P.x,P.z,r)}
function movePlayer(dt){let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+touch.mx,mz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+touch.my;let l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;l=1}
 if(P.hid){P.hideT=Math.min(1,P.hideT+dt*2.6);P.st=Math.min(100,P.st+dt*16);P.rest=0;return}
 const want=(keys.ShiftLeft||keys.ShiftRight||touch.run)&&l>.3,run=want&&!P.out&&P.st>0;if(run){P.st-=dt*DIFF[G.diff].drain;P.rest=0;if(P.st<=0){P.st=0;P.out=true;touch.run=false;$('bRun').classList.remove('on');snd.breath(.4);say('I need to catch my breath.',2.2)}}else{P.rest+=dt;if(P.rest>1)P.st=Math.min(100,P.st+dt*(l>.1?13:19));if(P.out&&P.st>38)P.out=false}
 if(!run&&(P.out||P.st<30)){P.pt=(P.pt||0)-dt;if(P.pt<=0){P.pt=P.out?1.05:1.25;snd.breath(P.out?.55:.2)}}
 // the moment you take off, and the moment you stop: the shoes slide and your weight goes forward
 if(run!=!!P.wr){P.wr=run;const v0=Math.hypot(P.vx,P.vz);if(run){P.ps=0;P.kick=1;snd.play('gear',{g:.3,wet:.1})}else if(v0>3){P.nod=1;snd.play('scuff',{g:.55,wet:.3});snd.play('gear',{g:.3,wet:.1})}}
 const sp=run?4.75:P.out?1.75:2.35,s=Math.sin(P.yaw),c=Math.cos(P.yaw),tx=(mx*c+mz*s)*sp,tz=(-mx*s+mz*c)*sp,k=Math.min(1,dt*10);P.vx+=(tx-P.vx)*k;P.vz+=(tz-P.vz)*k;P.x+=P.vx*dt;P.z+=P.vz*dt;const bx=P.x,bz=P.z;
 push(P,.3,d=>{if(run&&!d.locked&&d.target<.5){d.target=1;d.fast=1;if(net.on){pend['d'+d.id]=time+1.5;did('door',d.id,1,1)}snd.slam([d.x,1.2,d.z],.7);noise(16);P.shake=.25}});P.x=clamp(P.x,.4,44.6);P.z=clamp(P.z,.4,32.6);
 const v=Math.hypot(P.vx,P.vz)*(Math.hypot(P.x-bx,P.z-bz)>.02?.6:1);P.v=v;P.run=run;P.bob+=v*dt*(run?1.75:2.15);const st=Math.floor(P.bob/Math.PI);if(st!=P.step&&v>.5){P.step=st;snd.step(run,P.out,P.pk||0);if(run){P.ff=1;P.ps=(P.ps||0)+1;const w=Math.max(1-P.st/100,P.pk||0);if(P.ps>2&&P.ps%(w>.5?2:4)==0)snd.play('puff',{g:.14+.4*w,wet:.06,vary:.06,rate:1+.08*w});if(P.pk>.5&&!S.flash&&Math.random()<.16){G.fl=.16;snd.play('tink',{g:.25,wet:.1})}} // the flashlight rattles and cuts out for a moment
  if(G.fol>time)after(.34,()=>fstep(run?1:.7));noise(run?13:P.out?5:2.4)}}
let TG=null;const GETOUT={x:0,z:0,force:1,label:'Get out',use:()=>unhide()};
function buildTargets(){TG=[];for(const d of L.doors)TG.push({x:d.x,y:1.2,z:d.z,r:1.75,door:d,get label(){return d.locked?(G.stage==2?'Use key card':'Locked'):d.target>.5?'Close door':'Open door'},use:()=>useDoor(d)});
 for(const h of L.hides)TG.push({x:h.x,y:h.kind=='bed'?.5:1.2,z:h.z,r:h.kind=='bed'?1.75:1.45,hide:h,label:h.kind=='bed'?'Hide under bed':'Hide in locker',use:()=>hide(h)});
 const PN=[,['Hold to start generator','Three empty fuse slots. I have to find the fuses.'],['Hold to light the boiler','No pressure. The valves have to be turned first.'],['Hold to start the lift motor','Not yet. The candles have to burn first.']];
 TG.push({...L.panel,r:1.9,pr:.4,on:()=>G.stage>=3&&G.stage<5,get label(){const n=F.need-G.fuses;return n>0?`Needs ${n} more ${THING[G.floor]}${n==1?'':'s'}`:PN[G.floor][0]},get hold(){return G.fuses>=F.need?3:0},use:()=>{if(G.fuses<F.need){snd.play('lock',{g:.6});say(PN[G.floor][1])}else powerOn()}});
 TG.push({...L.computer,r:1.9,pr:.3,on:()=>F.code&&G.stage>=5&&G.stage<7,label:'Read the code',use:()=>{snd.beep();say(`The code is ${G.code}.`,5);did('code')}});
 TG.push({...L.keypad,r:1.7,pr:.3,on:()=>F.code&&G.stage<7,get label(){return G.stage<5?'Keypad has no power':'Type the code'},use:()=>{if(G.stage<5){snd.play('click',{g:.8});say('Dead. The whole building needs power first.')}else openPad()}});
 TG.push({...L.musicbox,r:1.9,pr:.5,on:()=>G.floor==3&&G.stage>=2&&G.stage<4,label:'Listen to the music box',use:()=>{if(G.stage==2)did('listen');else say('The song goes: '+order()+'.',7)}})}
const targets=()=>P.hid?[GETOUT]:TG.concat(items.map(i=>i.tg));
let cur=null,holdT=0,useHeld=false,cranking=false;
let tb,ts,tfx,tfy,tfz;const tryT=t=>{if(t.on&&!t.on())return;const dx=t.x-P.x,dy=t.y-P.y,dz=t.z-P.z,h=Math.hypot(dx,dz);if(h>t.r)return;const d=Math.hypot(dx,dy,dz),dot=(dx*tfx+dy*tfy+dz*tfz)/d,flat=(dx*-Math.sin(P.yaw)+dz*-Math.cos(P.yaw))/(h||1);if(dot<.74&&!(h<1.0&&flat>.45))return;const s=(1-dot)*3+h*.35-(t.pr||0);if(s<ts&&(t.door||los(P.x,P.z,lerp(P.x,t.x,.8),lerp(P.z,t.z,.8)))){ts=s;tb=t}};
function findTarget(){if(P.hid)return GETOUT;tb=null;ts=9;tfx=-Math.sin(P.yaw)*Math.cos(P.pitch);tfy=Math.sin(P.pitch);tfz=-Math.cos(P.yaw)*Math.cos(P.pitch);for(const t of TG)tryT(t);for(const i of items)tryT(i.tg);for(const l of LOOT)tryT(l.tg);return tb}
function take(i){const stay=i.kind=='valve'||i.kind=='candle';if(!stay){scene.remove(i.g);items.splice(items.indexOf(i),1);if(guest())pend[i.k]=time+2.5}snd.play({light:'clack',card:'card',fuse:'glass',page:'paper',weapon:'shing',valve:'creak',candle:'click'}[i.kind],{g:1,wet:.12});if(i.kind=='valve'){snd.play('clang',{g:.7,at:.3,wet:.5});noise(20);P.shake=.25}
 if(i.kind=='weapon'){const old=G.wp,W=WPN[i.w];G.wp={t:i.w,hp:i.hp};did('wp',i.wi,old?WT.indexOf(old.t)+1:0,old?old.hp:0);setWview();showQuest(false);save();
  if(i.wall){G.wtip=1;return say(`A metal spike! Good for ${i.hp} hits. But the water is loud, and it heard that. Move!`,6)}
  if(!G.wtip){G.wtip=1;say(`A ${W.name.toLowerCase()}! ${touch.on?'Tap Hit':'Left click'} when it gets close. It breaks after ${W.hits} hit${W.hits>1?'s':''}.`,6)}else say(`${W.name}. Good for ${i.hp} hit${i.hp>1?'s':''}.`,3);return}
 if(i.kind=='fuse')noise(7);did(stay?'fuse':i.kind,i.i||0);if(i.kind=='page'){$('ntext').innerHTML=F.pages[i.i];open_('note')}}
function useDoor(d){d.slow=0;if(d.locked){if(G.stage==2)did('unlock');else{snd.play('lock',{pos:[d.x,1.1,d.z],g:.7,rate:1.5});say('Locked. It needs a key card.')}return}d.target=d.target>.5?0:1;d.fast=0;snd.creak([d.x,1.2,d.z],!d.target);noise(5);if(net.on){pend['d'+d.id]=time+1.5;return did('door',d.id,d.target,0)}
 if(d.target&&G.stage==3&&!G.face&&AI.state=='patrol'&&Math.hypot(AI.x-P.x,AI.z-P.z)>15&&Math.random()<.4&&zoneXZ(P.x,P.z)=='.'){G.face=1;const n=d.into;after(.42,()=>{if(P.hid||AI.state!='patrol')return;G.fl=.55;M.root.visible=true;faceT=.55;AI.keep=[AI.x,AI.z];AI.x=d.x;AI.z=d.z+n*1.0;AI.yaw=Math.atan2(P.x-AI.x,P.z-AI.z);snd.scream(S.soft?.3:.85);snd.play('gasp',{g:.5,wet:.05,at:.1});P.shake=S.soft?.3:1})}}

/* ---------- things that change the game for everyone ---------- */
// did() is called by whoever does it. share() changes the game: only on the host, or when playing alone.
// fx() is what you see, hear and read about it, on every screen. who = '' means it was me.
function did(w,a=0,b=0,c=0){if(guest())net.act(w,a,b,c);else share(w,a,b,c,P)}
function share(w,a,b,c,q){if(!G||(G.over&&w!='again'))return;const st=G.stage;let n=0;
 if(w=='lure'){if(AI.state!='off')AI.hear(num(a,0,450)/10,num(b,0,330)/10,num(c,4,60)||40);return} // a noise maker or a phone: it goes to look
 if(w=='found'){if(AI.state!='off'&&q.hid){AI.T=q;AI.lx=q.hid.fx;AI.lz=q.hid.fz;AI.seen=0;q.hid.caught=true;AI.chase()}return} // it heard somebody breathing in their hiding place
 if(w=='door'){const d=L.doors.find(d=>d.id===a);if(d&&!d.locked&&q!==P&&d.target!=(b?1:0)){d.target=b?1:0;d.fast=c?1:0;doorSnd(d)}return}
 if(w=='wp'){const s=G.ws[a];if(s){const m=s.wall&&G.wm.find(m=>m.i===a),p=m?{x:m.x,y:.02,z:m.z+(m.d==1?.5:-.5)}:s;G.ws[a]=b>0&&b<4&&c>0&&c<4?{t:WT[b-1],hp:c,x:p.x,y:p.y,z:p.z}:null;syncItems();save();
   if(m){if(net.on){evs.push([++evN,'burst',q===P?net.label():q.peer,a]);while(evs.length>5)evs.shift()}fx('burst',q===P?'':q.nm,a);AI.hear(m.x,m.z,45)}}return}
 if(w=='hit'){if(M.root.visible&&!/off|stun|ghost|flee|feast/.test(AI.state)&&Math.hypot(q.x-AI.x,q.z-AI.z)<5)AI.hit();return}
 if(w=='again'){if(G.co&&G.over)again();return}
 if(w=='light'){if(st)return;G.stage=1}
 if(w=='card'){if(st>1)return;G.stage=G.floor==2?3:2}
 if(w=='listen'){if(G.floor!=3||st!=2)return;G.stage=3}
 if(w=='fuse'){if(!(a>=0&&a<F.need&&a===(a|0))||G.got.includes(a)||(G.floor>1&&st!=3))return;if(G.floor==3&&a!=G.ord[G.got.length]){G.got=[];w='wrong';after(.05,()=>AI.hear(q.x,q.z,40))}else G.got.push(a);n=G.fuses=G.got.length;if(st==3&&n==F.need)G.stage=4;if(n>=2)G.scare=Math.min(G.scare,14)}
 if(w=='page'){if(!(a>=0&&a<5&&a===(a|0))||G.pages.includes(a))return;G.pages.push(a)}
 if(w=='unlock'){if(st!=2||!F.locked)return;G.stage=G.fuses>=3?4:3;const d=L.doors.find(d=>d.room=='R');d.locked=false;d.target=1;d.fast=0}
 if(w=='power'){if(st>4||G.fuses<F.need)return;G.stage=F.code?5:7;G.hold=F.hold;after(1.2,()=>{let d=99;for(const p of CR)d=Math.min(d,Math.hypot(AI.x-p.x,AI.z-p.z));if(d<16){const f=AI.far();AI.x=f[0];AI.z=f[1]}AI.hear(q.x,q.z,99)})}
 if(w=='code'){if(st!=5)return;G.stage=6}
 if(w=='pad'){if(st>6||!F.code)return;G.stage=7;G.hold=F.hold;after(.05,()=>AI.hear(q.x,q.z,99))}
 if(w=='open')G.stage=8;
 if(w=='exit'){if(a!=G.floor||st!=8)return;if(G.floor<LAST)return climb()}
 syncItems();if(net.on){evs.push([++evN,w,q===P?net.label():q.peer,n]);while(evs.length>5)evs.shift()}fx(w,q===P?'':q.nm,n);if(!G.over){showQuest(G.stage!=st||w=='fuse');save()}}
const doorSnd=d=>{d.fast&&d.target?snd.slam([d.x,1.2,d.z],.8):snd.creak([d.x,1.2,d.z],!d.target)};
function fx(w,who,n){
 if(w=='light'){if(!P.hid)P.light=true;snd.play('click',{g:.9,wet:.05,at:.25});say((who?who+' found flashlights for everyone. ':'It works. ')+(touch.on?'The Light button turns it on and off.':'Press F to turn it on and off.')+' There is a small radio with it.',5.5)}
 if(w=='card'){G.black=4.2;snd.slam(null,.9);P.shake=.7;say((who?`${who} got the ${['','key card','iron handle','lighter'][G.floor]}. `:'')+(G.floor==1?'What was that?':G.floor==2?'Four valves. They are going to be loud.':'The music box knows what to do with it.'),3.5);if(G.floor>1)G.black=0;after(1.7,()=>{if(!guest()){if(AI.state=='off')AI.wake();AI.voice('roar')}after(1.8,()=>say(net.on?'Something is out there. Do not run unless you have to.':'Something is out there. I should not run unless I have to.'))})}
 if(w=='fuse'){const left=F.need-n;say((who?`${who} ${['','found a fuse','turned a valve','lit a candle'][G.floor]}. `:'')+(left==0?['','That is all three. Back to the generator.','All four are open. Now the boiler.','All four are burning. Now the lift motor.'][G.floor]:left==1?'One more.':who?'':['','A fuse. The generator needs three.','It screamed. It heard that. Move!','It stays lit. Next one.'][G.floor]),3)}
 if(w=='wrong'){snd.scream(S.soft?.2:.5);G.black=1.5;P.shake=.6;say((who?who+' lit the wrong candle. ':'Wrong candle. ')+'They all went out, and it heard. Start again: '+order()+'.',7)}
 if(w=='listen'){for(let i=0;i<8;i++)snd.musicbox(i,[L.musicbox.x,L.musicbox.y,L.musicbox.z]);say((who?who+' heard the music box. ':'')+'The song goes: '+order()+'. Light the candles in that order.',9)}
 if(w=='page'){if(who)say(who+' found a page.',2.5)}
 if(w=='unlock'){const d=L.doors.find(d=>d.room=='R');snd.beep(990);snd.play('lock',{pos:[d.x,1.1,d.z],at:.14});after(.3,()=>snd.creak([d.x,1.2,d.z]));say((who?who+' opened the Generator room. ':'')+'The generator is dead. Its three fuses are missing.')}
 if(w=='power'){G.black=0;powerLamps();drawScreens();cranking=false;snd.crank(0);snd.play('breaker',{pos:[L.panel.x,1.1,L.panel.z],g:1.2});snd.play('genstart',{pos:[L.panel.x+2.5,1,L.panel.z+.8],g:1.4,vary:0,ref:2.5});for(let i=0;i<8;i++)snd.play('tink',{at:.6+i*.22+Math.random()*.2,g:.5,pan:Math.random()*2-1});P.shake=.8;if(!F.code)alarm();say(['','The lights are on! And it heard that. Hide!','The boiler is burning. The ladder is coming down. Stay alive!','The roof door is opening. It is awake, and it is angry. Stay alive!'][G.floor],4.5)}
 if(w=='code'){if(who)say(`${who} read the code: ${G.code}. Go to Reception.`,4.5)}
 if(w=='pad'){snd.beep(1200);alarm();say('The doors are opening. It knows. Stay alive!',4)}
 if(w=='open'){snd.slam([L.exit.x,1,.3],1);say(['','The doors are open. GO!','The ladder is down. CLIMB!','The roof door is open. GO!'][G.floor],3)}
 if(w=='burst'){const m=G.wm.find(m=>m.i===n);if(m){const p=[m.x,1.25,m.z],d=Math.hypot(m.x-P.x,m.z-P.z);snd.play('clang',{pos:p,g:1.3,wet:.5,ref:2});snd.play('snap',{pos:p,g:1,wet:.3});snd.play('slam',{pos:p,g:.5,at:.08,wet:.6});if(d<8)P.shake=Math.max(P.shake,.5*(1-d/8))}if(who)say(`${who} pulled a pipe off the wall. Water everywhere. It heard that!`,4)}
 if(w=='exit')win(who)}

/* ---------- pipes on the wall: pull one off for a metal spike, and water shoots out ---------- */
const mounts=[];let waterMat=null;
function clearMounts(){for(const m of mounts){scene.remove(m.g);m.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==waterMat)o.material.dispose()})}mounts.length=0;snd.water(0,0,0)}
function mountMesh(q){const g=new THREE.Group(),mt=(c,o)=>lit(new THREE.MeshStandardMaterial({color:c,roughness:.45,metalness:.55,...o}),{grime:.4,ao:0}),steel=mt('#6f6a62'),rust=mt('#5a3d2c',{roughness:.7}),add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
 add(new THREE.CylinderGeometry(.03,.03,1.25,10),steel,-.53,.625,0);add(new THREE.SphereGeometry(.04,10,8),steel,-.53,1.25,0);add(new THREE.CylinderGeometry(.03,.03,.06,10).rotateZ(Math.PI/2),steel,-.5,1.25,0);add(new THREE.TorusGeometry(.036,.012,6,14).rotateY(Math.PI/2),rust,-.475,1.25,0);
 for(const x of[-.28,.28]){add(new THREE.BoxGeometry(.05,.1,.1),rust,x,1.25,-.05);add(new THREE.TorusGeometry(.024,.008,5,12).rotateY(Math.PI/2),rust,x,1.25,0)}for(const y of[.3,.9])add(new THREE.BoxGeometry(.09,.04,.1),rust,-.53,y,-.05);
 // the water: drops thrown out of the broken end, falling to the floor and splashing
 const N=1000,sd=new Float32Array(N*3);for(let i=0;i<N*3;i++)sd[i]=Math.random();const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));wg.setAttribute('sd',new THREE.BufferAttribute(sd,3));
 if(!waterMat)waterMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},k:{value:0},l:{value:.1},fp:dust.material.uniforms.fp,fd:dust.material.uniforms.fd,fi:dust.material.uniforms.fi},
  vertexShader:`attribute vec3 sd;uniform float t,k,fi;uniform vec3 fp,fd;varying float a;void main(){vec3 q;float u;if(sd.x<.72){bool core=sd.x<.42;vec3 v=core?vec3((sd.y-.5)*.14,.32+sd.z*.16,(3.25+sd.y*.3)*(.45+.55*k)):vec3((sd.y-.5)*.8,.2+sd.z*.9,(2.4+sd.y*sd.z*1.6)*(.45+.55*k));float T=(v.y+sqrt(v.y*v.y+24.5))/9.8;u=fract(t*1.7+sd.x*9.7+sd.y);float s=u*T;q=vec3(-.475,1.25,.02)+v*s;q.y-=4.9*s*s;a=core?.5:.55+.45*(1.-u);}
   else{float an=sd.y*6.283;u=fract(t*2.6+sd.z*5.);vec3 c=vec3(-.475+(sd.z-.5)*.5,.03,(1.5+sd.y*.7)*(.45+.55*k));q=c+vec3(cos(an)*.55*u,(.9+sd.z)*u-4.6*u*u*.55,sin(an)*.55*u);q.y=max(q.y,.02);a=.5*(1.-u);}
   vec4 w=modelMatrix*vec4(q,1.);vec3 d=w.xyz-fp;float dl=length(d);float sp=fi*smoothstep(.8,.96,dot(d/dl,fd))*smoothstep(11.,1.5,dl);a*=k*(1.+sp*7.);vec4 mv=viewMatrix*w;gl_PointSize=clamp((sd.x<.42?26.:sd.x<.72?34.:24.)*(.6+sd.z)/-mv.z,1.5,12.);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float l;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.62,.78,.86)*a*(.024+l*.11)*smoothstep(.5,.05,d),1.);}`});
 const w=new THREE.Points(wg,waterMat);w.frustumCulled=false;w.renderOrder=6;g.add(w);
 const pud=new THREE.Mesh(new THREE.CircleGeometry(1,28).rotateX(-Math.PI/2),lit(new THREE.MeshStandardMaterial({color:'#07090a',roughness:.04,metalness:.2,transparent:true,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),{grime:0,ao:0}));pud.position.set(-.45,.014,1.5);pud.scale.set(.01,1,.01);pud.renderOrder=3;pud.receiveShadow=true;g.add(pud);
 g.position.set(q.x,0,q.z);g.rotation.y=q.d==2?Math.PI:0;scene.add(g);return{q,g,w,pud,out:false,k:0,age:0,grow:0}}
function syncMounts(){for(const q of G.wm){let m=mounts.find(m=>m.q.i===q.i);if(!m)mounts.push(m=mountMesh(q));const out=!(G.ws[q.i]&&G.ws[q.i].wall);if(out&&!m.out)m.age=0;m.out=out}}
function waterTick(dt){let best=null,bd=1e9;for(const m of mounts){if(m.out)m.age+=dt;const want=m.out?(m.age<8?1:.55):0;m.k+=(want-m.k)*Math.min(1,dt*(want>m.k?9:1.5));m.w.visible=m.k>.01;if(!m.w.visible)continue;m.grow=Math.min(1,m.grow+dt/7);const s=.25+1.05*m.grow;m.pud.scale.set(s*1.1,1,s);
  const d=Math.hypot(m.q.x-P.x,m.q.z-P.z);if(d<bd){bd=d;best=m}}
 if(waterMat){waterMat.uniforms.t.value=time;if(best){let lv=.08;for(const f of L.fixtures)if(f.type=='tube'&&f.cur>.05){const q=Math.hypot(f.x-best.q.x,f.z-best.q.z);if(q<5)lv+=f.cur*.6*(1-q/5)}waterMat.uniforms.l.value=lv;waterMat.uniforms.k.value=best.k}}
 snd.water(best?best.q.x:0,best?best.q.z:0,best?best.k*.9:0)}
let faceT=0;
function hide(h){const f=[Math.sin(h.rot),Math.cos(h.rot)];P.px=P.x;P.pz=P.z;const d=Math.hypot(AI.x-P.x,AI.z-P.z);const seen=AI.state=='chase'&&AI.onMe()&&AI.seen<.9&&d<13;P.hid={h,caught:seen,fx:P.x,fz:P.z};P.hideT=0;P.hx=P.x;P.hz=P.z;P.hy=P.y;P.litWas=P.light;P.light=false;P.vx=P.vz=0;AI.peeked=0;
 if(h.kind=='bed'){const r=h.room=='.'?null:ROOMS[h.room],tx=r?r.cx:h.x,tz=r?r.cz:Math.floor(h.z/3)*3+1.5;P.yawT=Math.atan2(-(tx-h.x),-(tz-h.z));P.hidX=h.x;P.hidZ=h.z}else{P.yawT=Math.atan2(-f[0],-f[1]);P.hidX=h.x+f[0]*.34;P.hidZ=h.z+f[1]*.34}P.x=h.x;P.z=h.z;snd.play(h.kind=='bed'?'cloth':'locker',{g:.8,wet:.15});if(!G.hidOnce){G.hidOnce=1;say(seen?'It saw me get in!':'Stay quiet. Do not move.',3)}else if(seen)say('It saw me get in!',2)}
function unhide(){const h=P.hid;P.x=P.px;P.z=P.pz;P.hid=null;P.light=P.litWas;P.y=1.0;snd.play(h.h.kind=='bed'?'cloth':'locker',{g:.7,wet:.15});noise(3)}
const powerOn=()=>did('power');
// up to the next floor: a new map, a new monster, new things to do. You keep your weapon.
function climb(){const g=G,wp=G.wp;newGame({co:g.co,n:(g.n||0)+1,floor:g.floor+1,time:g.time,caught:g.caught,hits:g.hits,diff:g.diff,chases:1,hidOnce:1,wtip:1,glimpse:true,pg:(g.pg||0)+g.pages.length,bat:g.bat,inv:g.inv,radTip:1});G.wp=wp;setWview();showQuest();mode='play';ui();fadeV=0;fadeTo=1;save();snd.slam(null,.8);say(`Floor ${G.floor}: ${F.name}. Something else lives up here.`,6);after(8,()=>{if(zoneXZ(P.x,P.z)=='A'&&live())say(G.floor>=LAST?'No lights in this room now. Nothing is keeping it out any more.':'The lights in this room are dying.',5)});after(2.5,()=>{if(!guest()){if(AI.state=='off')AI.wake();AI.voice('roar')}})}
let padV='';function openPad(){padV='';$('num').textContent='';$('num').className='';open_('keyp')}
function padKey(k){if(k=='x')padV=padV.slice(0,-1);else if(padV.length<4)padV+=k;snd.beep(700+(+k||0)*40);$('num').className='';$('num').textContent=padV;if(padV.length==4)setTimeout(()=>{if(padV==G.code){close_();did('pad')}else{snd.bad();$('num').className='no';padV=''}},220)}
function alarm(){for(const f of L.fixtures)if(f.type=='tube'){f.mode='alarm';f.color.set('#ff3a22')}L.exitPlane.visible=true}
function die(){if(!live()||G.over)return;snd.radio(0);snd.rush(0);fearStop(1);const m=mode=='menu';mode='dead';if(m)ui();if(net.on&&net.host){AI.state='feast';AI.fe=9}G.caught++;deadT=0;P.sw=0;if(P.hid){P.hid=null;P.y=.8}P.light=true;snd.scream(S.soft?.35:1);snd.chasing(0,.1);document.exitPointerLock?.();save()}
let deadT=0,fadeV=0,fadeTo=1;
// Three endings: you found all 15 pages; it caught you three times or more; or you simply got out.
const ending=()=>{const pg=(G.pg||0)+G.pages.length;return pg>=15?[1,'The truth','You found all 15 pages, and together they tell it. Doctor Hollow ran the top floor. Three brothers came in sick, and he tried to save them by joining them into one. It worked for a single night. The fire on the second floor was the hospital trying to burn what he had made. It did not burn. It came apart, and each piece kept a floor. You carry the pages out into the morning. Now somebody will know.']:G.caught>=3?[3,'It follows','You are out. Cold air. Morning light. But it had its hands on you too many times. Behind you the doors open again, slowly. You do not look back. It knows your name now.']:[2,'Survivor','Cold air. Morning light. Behind you, something hits the doors once, and stops. You are out. You never found out what it was, or why there were three.']};
function win(who=''){if(mode=='win'||mode=='title')return;snd.radio(0);snd.rush(0);{const n=ending()[0];if(n==3)setTimeout(()=>{snd.slam(null,.9);snd.roar(null,true,.8)},1300);if(n==1)for(let i=0;i<8;i++)setTimeout(()=>snd.musicbox(i),300+i*330)}const hud=mode=='menu';mode='win';if(hud)ui();G.over=true;G.walk=!who;const me=G;if(!G.co){store.set('save',null);const b=store.get('best',null);if(!b||G.time<b)store.set('best',G.time)}fadeTo=3;setTimeout(()=>{if(G!==me)return;const E=ending(),seen=new Set(store.get('ends',[]));seen.add(E[0]);store.set('ends',[...seen]);$('et').textContent=`Ending ${E[0]} of 3: ${E[1]}`;$('ep').textContent=(who?who+' got the doors open. ':'')+E[2]+` Endings found: ${seen.size} of 3.`;stats();$('again').textContent='Play again';ui('end');document.exitPointerLock?.()},1500);snd.chasing(0,.4);AI.reset();chev.visible=mark.visible=false;$('guide').hidden=true}
const mmss=t=>`${t/60|0}:${String(t%60|0).padStart(2,'0')}`;
function stats(){const b=store.get('best',null);$('es').innerHTML=[['Time',mmss(G.time)],G.co?['Players',CR.length]:['Best time',b?mmss(b):'None yet'],['Times it got you',G.caught],['Hits on the monster',G.hits||0],['Pages',`${(G.pg||0)+G.pages.length} of 15`],['Floor',`${G.floor} of ${LAST}`],['Difficulty',DIFF[G.diff].name]].map(r=>`<div class="stat"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}

/* ---------- screens ---------- */
const scr=['title','friends','how','opts','pause','maps','note','keyp','end'];let backTo=null;
function ui(open){for(const s of scr)$(s).hidden=s!=open;$('hud').hidden=mode!='play';document.body.classList.toggle('t',touch.on)}
function open_(s){mode='menu';ui(s);document.exitPointerLock?.();for(const k in keys)keys[k]=false;touch.mx=touch.my=0;useHeld=cranking=false;snd.crank(0)}
function close_(){mode='play';ui();lock();last=performance.now()}
const pause=()=>{if(mode!='play')return;$('pq').textContent=`Floor ${G.floor}, ${F.name}. Quest: ${qt(G.stage,G.floor)}.`;$('ph').textContent=co()?'Game menu':'Paused';$('pn').textContent=co()?`The game keeps going for your friends. Game code: ${net.code}`:'Your quests are saved.';$('inv2').hidden=!co();open_('pause');if(!co())snd.c?.suspend?.()};
function lock(){if(touch.on)return;try{const p=$('c').requestPointerLock?.();p?.catch?.(()=>{})}catch{}}
function toTitle(){snd.radio(0);snd.rush(0);if(net.on)net.leave();endCo();clearMounts();fearStop(1);if(SP)SP.mesh.visible=false;mode='title';G=null;AI.reset();const s=store.get('save',null);$('cont').hidden=!s;if(s)$('cont').textContent=`Continue: floor ${s.floor||1}, ${qt(s.stage,s.floor||1).toLowerCase()}`;if(curFloor!=1)loadFloor(1);ui('title');titleScene();fadeV=0;fadeTo=1;snd.chasing(0);snd.monsterOff();if(chev)chev.visible=mark.visible=false}
function titleScene(){L.fixtures.forEach((f,i)=>{if(f.type=='tube'){if(f.base)f.color.copy(f.base);f.mode=f.zone=='.'&&Math.abs(f.z-16.5)<.1?(f.x>20&&f.x<24?'title':f.x>24&&f.x<30?'dim':'off'):'off'}});for(const d of L.doors)L.setDoor(d,d.id%5==0?.6:0);M.root.visible=true;M.root.position.set(23.6,0,16.7);M.root.rotation.y=-Math.PI/2}
function drawMap(){const g=$('mapc').getContext('2d'),k=100/3,o=0;g.setTransform(1,0,0,1,0,20);g.fillStyle='#d9d3bd';g.fillRect(0,-20,1500,1140);g.strokeStyle='#2c3a36';g.lineWidth=6;g.textAlign='center';g.textBaseline='middle';const goal=goalRooms();
 for(const id in ROOMS){const r=ROOMS[id],hid=L.hides.some(h=>h.room==id&&h.kind=='bed');g.fillStyle=goal.includes(id)?'#efc7b4':id=='R'&&L.doors.some(d=>d.locked)?'#cbb878':'#c6c9b2';g.fillRect(r.X*k,r.Z*k,r.w*k,r.d*k);g.strokeRect(r.X*k,r.Z*k,r.w*k,r.d*k);g.fillStyle='#1f2b28';g.font='700 60px "Barlow Condensed",sans-serif';g.fillText(r.name,r.cx*k,r.cz*k,r.w*k-20)}
 g.strokeStyle='#d9d3bd';g.lineWidth=9;for(const d of L.doors){g.beginPath();g.moveTo((d.x-.6)*k,d.z*k);g.lineTo((d.x+.6)*k,d.z*k);g.stroke()}g.fillStyle='#2f6d4c';g.fillRect((ROOMS.C.cx-1.3)*k,-8,2.6*k,12);g.font='700 44px "Barlow Condensed",sans-serif';g.fillText(['','Stairs','Ladder','Roof'][curFloor],ROOMS.C.cx*k,32);
 g.strokeStyle='#c43822';g.lineWidth=8;for(const id of goal){const r=ROOMS[id];g.beginPath();g.ellipse(r.cx*k,r.cz*k,r.w*k*.47,r.d*k*.42,0,0,7);g.stroke()}
 for(const q of[...FR.values(),P]){if(q!==P&&q.away)continue;g.save();g.translate(q.x*k,q.z*k);if(q!==P){g.font='700 46px "Barlow Condensed",sans-serif';g.lineWidth=8;g.strokeStyle='#f4f1e4';g.strokeText(q.nm,0,-52);g.fillStyle='#1f2b28';g.fillText(q.nm,0,-52)}g.rotate(-q.yaw);g.fillStyle=q===P?'#fff':COLORS[q.c];g.strokeStyle='#1f2b28';g.lineWidth=5;g.beginPath();g.moveTo(0,-30);g.lineTo(20,22);g.lineTo(0,10);g.lineTo(-20,22);g.closePath();g.fill();g.stroke();g.restore()}}
function wire(){const c=(i,f)=>$(i).addEventListener('click',f);
 c('go',()=>{store.set('save',null);start()});c('cont',()=>{const s=store.get('save',null);if(s){S.diff=s.diff;start(s)}});c('res',()=>{snd.c?.resume?.();close_()});c('quit',()=>{save();snd.c?.resume?.();toTitle()});c('bPause',pause);c('bMap',()=>{drawMap();open_('maps')});c('mapx',close_);c('notex',close_);c('padx',close_);c('again',()=>{if(co()){did('again');if(guest())say('Starting again...')}else start()});c('fr0',()=>{$('fname').value=store.get('name','');fmsg('');ui('friends')});c('frx',()=>{ftok++;if(net.on)net.leave();ui('title')});c('fmake',()=>friends(0));c('fjoin',()=>friends(1));$('fcode').addEventListener('input',()=>{$('fcode').value=cleanCode($('fcode').value)});for(const i of['fcode','fname'])$(i).addEventListener('keydown',e=>{e.stopPropagation();if(e.key=='Enter'&&$('fcode').value)friends(1)});c('etitle',toTitle);
 const sub=(b,s)=>c(b,()=>{backTo=scr.find(x=>!$(x).hidden);ui(s)});sub('opt0','opts');sub('opt1','opts');sub('how0','how');sub('how1','how');document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>ui(backTo)));
 const seg=(id,k,f)=>{const up=()=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+Object.values(b.dataset)[0]==S[k]));$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S[k]=+Object.values(b.dataset)[0];up();saveS();f?.()});up()};seg('diff','diff',()=>$('dtext').textContent=DIFF[S.diff].text);$('dtext').textContent=DIFF[S.diff].text;seg('qual','q',applyQ);
 for(const[i,k]of[['sVol','vol'],['sSens','sens'],['sBri','bri']]){$(i).value=S[k];$(i).addEventListener('input',e=>{S[k]=+e.target.value;saveS();if(k=='vol')snd.volume(S.vol)})}for(const[i,k]of[['sFlash','flash'],['sSoft','soft'],['sGuide','guide'],['sSpid','spid'],['sRadio','radio'],['sSway','sway']]){$(i).checked=S[k];$(i).addEventListener('change',e=>{S[k]=e.target.checked;saveS()})}
 $('pad').innerHTML=[1,2,3,4,5,6,7,8,9,'',0,'x'].map(k=>k===''?'<span></span>':`<button data-k="${k}">${k=='x'?'Del':k}</button>`).join('');$('pad').addEventListener('click',e=>{const b=e.target.closest('button');if(b)padKey(b.dataset.k)});
 $('keys').innerHTML=touch.on?'<p>Left thumb: move. Right thumb: look around.<br>Run, Use, Light and Hit are the round buttons.</p>':'<p>W A S D: walk. Mouse: look. Shift: run. C: look behind.<br>E: use, open, hide. F: flashlight. M: map. Esc: pause.<br>Left click: hit with your weapon.</p>';
 addEventListener('keydown',e=>{if(!$('keyp').hidden){if(/^\d$/.test(e.key))padKey(e.key);if(e.key=='Backspace')padKey('x');if(e.key=='Escape')close_();return}if(!$('maps').hidden&&(e.code=='KeyM'||e.code=='Escape')){e.preventDefault();return close_()}if(!$('note').hidden&&(e.code=='KeyE'||e.code=='Escape'))return close_();if(mode!='play')return;if(/^(Arrow|Space|Tab)/.test(e.code))e.preventDefault();if(e.repeat)return;keys[e.code]=true;if(e.code=='KeyE'){useHeld=true;press()}if(e.code=='KeyF')togLight();if(e.code=='KeyR')useBat();if(e.code=='KeyG')useGlow();if(e.code=='KeyT')useNoise();if(e.code=='KeyI'||e.code=='Tab')bag();if(e.code=='Space'||e.code=='KeyQ')attack();if(e.code=='KeyM'){drawMap();open_('maps')}if(e.code=='Escape'||e.code=='KeyP')pause()});
 addEventListener('keyup',e=>{keys[e.code]=false;if(e.code=='KeyE')useHeld=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;useHeld=false});
 const cv=$('c');let drag=null;const look=(dx,dy,k)=>{if(mode!='play')return;P.yaw-=dx*k*S.sens;P.pitch=clamp(P.pitch-dy*k*S.sens,-1.35,1.35);if(P.hid){let a=P.yaw-P.yawT;a=Math.atan2(Math.sin(a),Math.cos(a));P.yaw=P.yawT+clamp(a,-1.0,1.0);P.pitch=clamp(P.pitch,-.25,.5)}};
 addEventListener('mousemove',e=>{if(document.pointerLockElement==cv)look(e.movementX,e.movementY,.0022)});let hadLock=false;document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement==cv)hadLock=true;else if(hadLock&&mode=='play'){hadLock=false;pause()}else hadLock=false});
 cv.addEventListener('pointerdown',e=>{if(mode!='play')return;if(e.pointerType=='mouse'){if(document.pointerLockElement!=cv){lock();drag=[e.clientX,e.clientY]}else if(e.button==0)attack();return}if(!touch.on){touch.on=true;ui()}cv.setPointerCapture?.(e.pointerId);if(e.clientX<innerWidth*.45&&touch.id===null){touch.id=e.pointerId;touch.ox=e.clientX;touch.oy=e.clientY}else touch.look={id:e.pointerId,x:e.clientX,y:e.clientY}});
 addEventListener('pointermove',e=>{if(drag&&e.pointerType=='mouse'&&document.pointerLockElement!=cv){look(e.clientX-drag[0],e.clientY-drag[1],.005);drag=[e.clientX,e.clientY]}if(e.pointerId===touch.id){let x=(e.clientX-touch.ox)/48,y=(e.clientY-touch.oy)/48;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}touch.mx=x;touch.my=y;$('stick').firstChild.style.transform=`translate(${x*36}px,${y*36}px)`}else if(touch.look&&e.pointerId==touch.look.id){look(e.clientX-touch.look.x,e.clientY-touch.look.y,.0062);touch.look.x=e.clientX;touch.look.y=e.clientY}});
 const up=e=>{drag=null;if(e.pointerId===touch.id){touch.id=null;touch.mx=touch.my=0;$('stick').firstChild.style.transform=''}if(touch.look&&e.pointerId==touch.look.id)touch.look=null};addEventListener('pointerup',up);addEventListener('pointercancel',up);
 $('bUse').addEventListener('pointerdown',e=>{e.preventDefault();useHeld=true;press()});for(const v of['pointerup','pointercancel','pointerleave'])$('bUse').addEventListener(v,()=>useHeld=false);$('bRun').addEventListener('pointerdown',e=>{e.preventDefault();if(P.out)return;touch.run=!touch.run;$('bRun').classList.toggle('on',touch.run)});{const e=$('bBack'),off=()=>{touch.back=false;e.classList.remove('on')};e.addEventListener('pointerdown',q=>{q.preventDefault();touch.back=true;e.classList.add('on')});for(const n of['pointerup','pointercancel','pointerleave'])e.addEventListener(n,off)}$('bLight').addEventListener('pointerdown',e=>{e.preventDefault();togLight()});$('bHit').addEventListener('pointerdown',e=>{e.preventDefault();attack()});$('bBag').addEventListener('click',()=>bag());for(const[i,f]of[['iBat',()=>useBat()],['iGlow',()=>useGlow()],['iNoise',()=>useNoise()]])$(i).addEventListener('click',()=>{f();bag(false)});$('iClose').addEventListener('click',()=>bag(false));
 cv.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode=='play')pause();if(net.on)net.send({f:32});snd.c?.suspend?.()}else if(mode!='menu'||co())snd.c?.resume?.()});addEventListener('resize',resize);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('The 3D picture stopped. Reload the page. Your quests are saved.')})}
const press=()=>{if(mode=='play'&&cur&&!cur.hold)cur.use()};const togLight=()=>{if(mode!='play'||G.stage<1||P.hid)return;if(!P.light&&G.bat<=0){snd.play('click',{g:.6,wet:.05});return say(G.inv.bat>0?'Dead battery. Put a new one in first.':'Dead battery. I need to find one.',3)}P.light=!P.light;snd.play('click',{g:.9,wet:.05})};
let dyn=1,baseFov=70;function resize(){const w=innerWidth,h=innerHeight,base=[1,1.5,2][S.q],dpr=Math.min(devicePixelRatio||1,base)*dyn;R.setPixelRatio(1);R.setSize(Math.max(2,w*dpr|0),Math.max(2,h*dpr|0),false);post.size(R.domElement.width,R.domElement.height);cam.aspect=w/h;cam.fov=baseFov=w<h?82:70;cam.updateProjectionMatrix()}
// picture quality: Fast, Good, Best. The game also lowers the picture size by itself to stay smooth.
function applyQ(){post.setMSAA(S.q==2&&!coarse);const sz=[768,1024,coarse?1024:2048][S.q];if(flash.shadow.mapSize.x!=sz){flash.shadow.mapSize.setScalar(sz);flash.shadow.map?.dispose();flash.shadow.map=null}dyn=1;resize()}

/* ---------- weapons: swing, hit, break ---------- */
function setWview(){if(wview){cam.remove(wview);wview=null}if(G&&G.wp){wview=weaponModel(G.wp.t,(c,k)=>wearView(c,k,viewU));wview.position.set(-.2,-.5,-.3);wview.rotation.set(0,Math.PI/2-.25,.5);cam.add(wview)}}
function attack(){if(mode!='play'||!G.wp||P.hid||P.sw>0)return;P.sw=WPN[G.wp.t].cd;P.swHit=false;snd.play('swing',{g:.8,wet:.1,pan:-.2});noise(4)}
function swing(dt){if(!(P.sw>0))return;const w=G.wp,W=w&&WPN[w.t],tt=W?W.cd-P.sw:9;P.sw-=dt;if(!w||P.swHit||tt<.07||tt>.34)return;const st=AI.state;if(!M.root.visible||st=='off'||st=='stun'||st=='ghost'||st=='flee'||st=='feast')return;
 const dx=AI.x-P.x,dz=AI.z-P.z,d=Math.hypot(dx,dz);if(d>W.reach||(dx*-Math.sin(P.yaw)+dz*-Math.cos(P.yaw))/(d||1)<.5||!los(P.x,P.z,AI.x,AI.z))return;
 P.swHit=true;P.shake=.5;did('hit');G.hits=(G.hits||0)+1;if(--w.hp<=0){G.wp=null;setWview();snd.play('snap',{g:.9,at:.12,wet:.2});say(`Got it! But the ${W.name.toLowerCase()} broke. Run and find another.`,4.5)}else say(`Got it! ${w.hp} hit${w.hp>1?'s':''} left. Run!`,3.5);showQuest(false);save()}
const wT=new THREE.Vector3();
function poseW(dt,bx,by){if(!wview)return;const w=G.wp;wview.visible=!!w&&!P.hid&&mode=='play';if(!w)return;const W=WPN[w.t],u=P.sw>0?1-P.sw/W.cd:0,f=Math.sin(Math.PI*Math.min(1,u*1.25))**1.5,nar=cam.aspect<1?.1:.2;
 let px=-nar,py=w.t=='knife'?-.15:-.21,pz=-.3,ry=Math.PI/2-.25,rz=w.t=='knife'?.75:.5; // held low on the left, point up and forward
 if(w.t=='sword'&&u>0){const a=Math.min(1,u*1.7),e=a*a*(3-2*a);px=lerp(-nar-.06,nar*.5,e);py=lerp(-.04,-.27,e);rz=lerp(1.2,-.3,e);ry=Math.PI/2-.55+e*.9;pz=-.36} // slash across
 else if(u>0){px+=f*nar*.8;py+=f*.09;pz-=f*(w.t=='stick'?.42:.3);rz=lerp(rz,.05,f)}                                                                                  // stab
 const k=Math.min(1,dt*(u>0?30:12)),r=wview.rotation;wview.position.lerp(wT.set(px+bx*.3,py+by*.35,pz),k);r.y+=(ry-r.y)*k;r.z+=(rz-r.z)*k}

/* ---------- guide arrow: follows the real walking route to the next quest ---------- */
let chev,mark,guideT=0;const GD={pts:null,ang:0,goal:null,m:0},cm=new THREE.Matrix4(),cq=new THREE.Quaternion(),cs=new THREE.Vector3(1,1,1),cp=new THREE.Vector3(),cc=new THREE.Color(),YA=new THREE.Vector3(0,1,0);
function goal(){if(!G||P.hid||mode!='play')return null;const s=G.stage,it=k=>items.find(i=>i.kind==k);
 if(s==0)return it('light');if(s==1)return it('card');if(s==2&&G.floor==3)return L.musicbox;if(s==3&&G.floor==3)return items.find(i=>i.kind=='candle'&&i.i==G.ord[G.got.length]);if(s==2){const d=L.doors.find(d=>d.room=='R');return{x:d.x,y:1.2,z:d.z-d.into*1.1}}
 if(s==3){if(!items.includes(G.fg)){G.fg=null;let bd=1e9;for(const i of items)if((i.kind=='fuse'||i.kind=='valve')&&!i.done){const q=Math.hypot(i.x-P.x,i.z-P.z);if(q<bd){bd=q;G.fg=i}}}return G.fg}
 if(s==4)return L.panel;if(s==5)return L.computer;if(s==6)return L.keypad;if(s==8)return{x:L.exit.x,y:1.2,z:.7};return null}
const along=(pts,s)=>{for(let k=1;k<pts.length;k++){const dx=pts[k][0]-pts[k-1][0],dz=pts[k][1]-pts[k-1][1],l=Math.hypot(dx,dz);if(s<=l||k==pts.length-1){const u=l?Math.min(1,s/l):0;return[pts[k-1][0]+dx*u,pts[k-1][1]+dz*u,dx/(l||1),dz/(l||1)]}s-=l}return[pts[0][0],pts[0][1],0,-1]};
function updGuide(dt){const el=$('guide'),g=S.guide?goal():null;if(!g){el.hidden=true;chev.visible=mark.visible=false;GD.pts=null;return}
 if((guideT-=dt)<=0||GD.goal!=g||!GD.pts){guideT=.15;GD.goal=g;const path=findPath(P.x,P.z,g.x,g.z)||[],pts=[[P.x,P.z]];if(path.length){pts.push(path[0]);let i=0;while(i<path.length-1){let j=i+1;while(j<path.length-1&&clear(path[i][0],path[i][1],path[j+1][0],path[j+1][1]))j++;pts.push(path[j]);i=j}}
  const last=pts[pts.length-1];if(pts.length==1||Math.hypot(last[0]-g.x,last[1]-g.z)<2.4)pts.push([g.x,g.z]);GD.pts=pts}
 const pts=GD.pts;pts[0][0]=P.x;pts[0][1]=P.z;let len=0;for(let k=1;k<pts.length;k++)len+=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);
 const direct=Math.hypot(g.x-P.x,g.z-P.z),a=direct<2.2&&len<3.2?[g.x,g.z]:along(pts,2.4),dx=a[0]-P.x,dz=a[1]-P.z,ang=Math.atan2(dx*Math.cos(P.yaw)-dz*Math.sin(P.yaw),-dx*Math.sin(P.yaw)-dz*Math.cos(P.yaw));GD.ang+=Math.atan2(Math.sin(ang-GD.ang),Math.cos(ang-GD.ang))*Math.min(1,dt*12);
 el.hidden=false;$('ga').style.transform=`perspective(150px) rotateX(46deg) rotate(${GD.ang.toFixed(3)}rad)`;const m=Math.max(1,Math.round(Math.max(direct,len)));if(m!=GD.m){GD.m=m;$('gd').textContent=m+' m'}
 let n=0;const off=1.1+(time*1.3)%1.15;for(let k=0;k<9;k++){const s=off+k*1.15;if(s>len-.45)break;const q=along(pts,s),f=Math.min(1,(s-1)/1.2)*Math.min(1,(10.6-s)/3);cq.setFromAxisAngle(YA,Math.atan2(-q[2],-q[3]));cm.compose(cp.set(q[0],.04,q[1]),cq,cs);chev.setMatrixAt(n,cm);chev.setColorAt(n,cc.setRGB(.3*f,.46*f,.52*f));n++}
 chev.count=n;chev.visible=n>0;if(n){chev.instanceMatrix.needsUpdate=true;chev.instanceColor.needsUpdate=true}
 mark.visible=g.kind===undefined;if(mark.visible){mark.position.set(g.sx??g.x,g.y||1.1,g.sz??g.z);mark.scale.setScalar(.3+.07*Math.sin(time*4))}}
function torchModel(){const g=new THREE.Group(),pts=[[0,0],[.019,0],[.022,.004],[.022,.02],[.0195,.024]];for(let i=0;i<9;i++){const y=.028+i*.012;pts.push([.0206,y],[.0206,y+.008],[.019,y+.0105])}pts.push([.019,.142],[.022,.15],[.024,.158],[.033,.185],[.036,.19],[.036,.226],[.0335,.232],[.031,.232]);
 const add=(geo,c,x=0,y=0)=>{const m=new THREE.Mesh(geo);m.position.set(x,y,0);m.userData.c=c;g.add(m)};add(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),28).rotateZ(-Math.PI/2),[.05,.054,.06]);add(new THREE.CircleGeometry(.031,24).rotateY(Math.PI/2),[3,2.7,2.1],.2305);add(new THREE.BoxGeometry(.024,.007,.012),[.45,.05,.04],.115,.0215);return g}

/* ---------- playing with friends ---------- */
const MN={};let evs=[],evN=0,evSeen=0,pubT=0,nzN=0,noHost=0,lastEp=0,lastPeers=null,lastW=null,worldT=0,crewT=0,crewH='',joinT=0;
const ST=['off','patrol','hunt','search','chase','stun','flee','feast','bait'],AN=['walk','run','stand','lean','grab','hurt','howl','gallop'],POOL='BCDFGHIJKLMNOPQ',r2=v=>Math.round(v*100)/100,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Positions arrive about 15 times a second. put() stores one, glide() moves smoothly between them.
const put=(o,x,z)=>{const t=Math.max(.05,time-(o.nt??-9));if(o.nt!==undefined&&t<.6&&Math.hypot(x-o.nx,z-o.nz)<3){o.nvx=(x-o.nx)/t;o.nvz=(z-o.nz)/t}else o.nvx=o.nvz=0;o.nx=x;o.nz=z;o.nt=time};
const glide=(o,cx,cz,dt)=>{const age=time-o.nt;if(age>.3)o.nvx=o.nvz=0;const k=Math.min(age,.16),x=o.nx+o.nvx*k,z=o.nz+o.nvz*k;if(Math.hypot(x-cx,z-cz)>3)return[x,z];const f=Math.min(1,dt*11);return[cx+(x-cx)*f,cz+(z-cz)*f]};
const wmodel=t=>weaponModel(WT[t-1],wearStd);
function readPeers(){const list=net.others().sort((a,b)=>a.peer<b.peer?-1:1).slice(0,MAX_PLAYERS-1),seen=new Set();
 for(const p of list){const d=p.presence,f=num(d.f,0,255)|0;seen.add(p.peer);let q=FR.get(p.peer);
  const c=num(d.c,0,COLORS.length-1)|0,nm=cleanName(d.nm)||'Friend';if(q&&(q.nm!=nm||q.c!=c)){q.av.dispose();q.nm=nm;q.c=c;q.av=new Friend(scene,nm,c,L.glow,wmodel)}
  if(!q){q={peer:p.peer,nm,c,y:1.62,sx:0,sz:0,f:32};q.av=new Friend(scene,nm,c,L.glow,wmodel);FR.set(p.peer,q);put(q,num(d.x,0,45,5),num(d.z,0,33,3));q.sx=q.nx;q.sz=q.nz;if(time-joinT>4)say(q.nm+' is here.',3)}
  if(q.ref!==d){q.ref=d;put(q,num(d.x,0,45,5),num(d.z,0,33,3));q.x=q.nx;q.z=q.nz;q.yaw=num(d.yw,-7,7);q.pitch=num(d.pt,-1.5,1.5);const was=q.f;q.f=f;q.light=!!(f&1);q.dead=!!(f&16);q.away=!!(f&32);q.run=!!(f&8);q.swing=!!(f&64);q.hid=f&2?{fx:num(d.hx,0,45),fz:num(d.hz,0,33),caught:!!(f&4)}:null;q.wp=num(d.wp,0,3)|0;q.av.hold(q.wp);
   if(q.dead&&!(was&16)&&!(was&32)&&live()){snd.scream(S.soft?.3:.8,[q.x,1.5,q.z]);say(`It got ${q.nm}!`,3)}if(q.dead&&!(was&16)&&net.host&&AI.state=='chase'&&Math.hypot(q.x-AI.x,q.z-AI.z)<4){AI.state='feast';AI.fe=2.4}
   if(q.swing&&!(was&64))snd.play('swing',{pos:[q.x,1.3,q.z],g:.7,wet:.2});
   const nz=Array.isArray(d.nz)?d.nz:[0,0],n=num(nz[0],0,1e9);if(q.nzn!==undefined&&n!=q.nzn&&net.host)AI.hear(q.x,q.z,num(nz[1],0,20));q.nzn=n}}
 for(const[k,q]of FR)if(!seen.has(k)){q.gone=1;q.av.dispose();FR.delete(k);if(live())say(q.nm+' left.',2.5)}CR=[P,...FR.values()]}
// The world the host sends, checked piece by piece. null when it makes no sense.
function readW(w){if(!w||typeof w!='object'||!/^\d{4}$/.test(w.k))return null;const fl=num(w.fl,1,LAST)|0,NF=FLOORS[fl].need,rs=(t,n)=>typeof t=='string'&&t.length==n&&new Set(t).size==n&&[...t].every(c=>POOL.includes(c)&&c!='C'&&sp(c)),bits=(v,n)=>{const o=[];for(let i=0;i<n;i++)if((num(v,0,2**23)|0)>>i&1)o.push(i);return o};if(!rs(w.fr,NF)||!rs(w.pr,5)||!Array.isArray(w.ws))return null;
 return{floor:fl,ord:/^[0-3]{4}$/.test(w.od)&&new Set(w.od).size==4?[...w.od].map(Number):[0,1,2,3],n:num(w.n,1,1e9),stage:num(w.s,0,8)|0,code:w.k,diff:num(w.d,0,2)|0,fr:[...w.fr],pr:[...w.pr],got:bits(w.fg,NF),pages:bits(w.pg,5),doors:num(w.dr,0,2**23)|0,fast:num(w.df,0,2**23)|0,hold:num(w.hd,0,30),time:num(w.t,0,1e6),over:w.o===1,
  ws:[0,1,2,3,4].map(i=>{const a=w.ws[i];const wl=Array.isArray(a)?num(a[5],0,2)|0:0;return Array.isArray(a)&&WT[a[0]]?{t:WT[a[0]],hp:num(a[1],1,3)|0,x:num(a[2],0,45),y:num(a[3],0,2),z:num(a[4],0,33),...(wl?{wall:wl}:{})}:null}),wm:Array.isArray(w.wm)?w.wm.slice(0,4).filter(Array.isArray).map(a=>({i:num(a[0],0,4)|0,x:num(a[1],0,45),z:num(a[2],0,33),d:num(a[3],1,2,1)|0})):[],ev:Array.isArray(w.ev)?w.ev.slice(-6).filter(e=>Array.isArray(e)&&typeof e[1]=='string'):[]}}
const readM=m=>m&&typeof m=='object'?{x:num(m.x,0,45),z:num(m.z,0,33),yaw:num(m.w,-7,7),an:AN[num(m.a,0,7)|0],spd:num(m.s,0,9),st:ST[num(m.t,0,8)|0],al:num(m.l,0,1),to:typeof m.o=='string'?m.o.slice(0,60):'',seen:m.k===1,vn:Array.isArray(m.v)?num(m.v[0],0,1e9):0,vk:Array.isArray(m.v)?m.v[1]:''}:null;
const packW=()=>{const m=a=>a.reduce((s,i)=>s|1<<i,0);let dr=0,df=0;for(const d of L.doors){if(d.target>.5)dr|=1<<d.id;if(d.fast)df|=1<<d.id}return{fl:G.floor,od:G.ord.join(''),n:G.n,s:G.stage,k:G.code,d:G.diff,fr:G.fr.join(''),pr:G.pr.join(''),fg:m(G.got),pg:m(G.pages),dr,df,hd:Math.round(G.hold*2)/2,t:Math.round(G.time/5)*5,o:G.over?1:0,ws:G.ws.map(w=>w?[WT.indexOf(w.t),w.hp,r2(w.x),r2(w.y),r2(w.z),w.wall||0]:0),wm:G.wm.map(m=>[m.i,r2(m.x),r2(m.z),m.d]),ev:evs}};
const packM=()=>({x:r2(AI.x),z:r2(AI.z),w:r2(wrap(AI.yaw)),a:Math.max(0,AN.indexOf(AI.an)),s:r2(AI.spd),t:Math.max(0,ST.indexOf(AI.state)),l:r2(AI.alert),o:AI.T===P?net.label():AI.T.peer||'',k:AI.seen<.9?1:0,v:[AI.vn||0,AI.vk||'']});
const setDoors=(W,now)=>{for(const d of L.doors){const t=W.doors>>d.id&1;if(d.room=='R')d.locked=!!ROOMS.R.locked&&G.stage<3;if(now){d.target=t;L.setDoor(d,t)}else if(d.target!=t&&!(pend['d'+d.id]>time)){d.target=t;d.fast=W.fast>>d.id&1;doorSnd(d)}else if(d.target==t)delete pend['d'+d.id]}};
// a guest walks into the host's game (or the host started a new one)
function enter(W,late){const wp=late?G&&G.wp:null;newGame({n:W.n,co:1,floor:W.floor,ord:W.ord,stage:W.stage,fuses:W.got.length,got:W.got,pages:W.pages,fr:W.fr,pr:W.pr,ws:W.ws,wm:W.wm,code:W.code,diff:W.diff,time:W.time,hold:W.hold});if(wp){G.wp=wp;setWview();showQuest(false)}setDoors(W,1);evSeen=0;for(const e of W.ev)evSeen=Math.max(evSeen,num(e[0],0,1e9));evN=evSeen;evs=W.ev;AI.net=null;mode='play';ui();fadeV=0;fadeTo=1;say(late?(G.floor>1?`Floor ${G.floor}: ${F.name}. Something else lives up here.`:'Everyone is back in Room 101.'):'You are in. Stay close to your friends.',5);if(!touch.on)lock()}
function applyWorld(pr){if(pr===lastW&&time-worldT<1)return;const W=readW(pr.w);lastW=pr;worldT=time;if(!W)return;if(!G||W.n!=G.n){if(!W.over)enter(W,!!G);return}
 const o=G.stage;G.got=W.got;G.fuses=W.got.length;const pg=G.pages.length;G.pages=W.pages;G.ws=W.ws;G.wm=W.wm;G.ord=W.ord;if(W.stage!=o){G.stage=W.stage;if(o<5&&W.stage>=5){powerLamps();drawScreens()}if(o<7&&W.stage>=7)alarm();if(o<1&&!P.hid)P.light=true}if(W.stage==7&&(o<7||Math.abs(W.hold-G.hold)>.8))G.hold=W.hold;if(Math.abs(W.time-G.time)>6)G.time=W.time;
 setDoors(W);syncItems();if(W.stage!=o||G.fuses!=G.fs||pg!=G.pages.length){G.fs=G.fuses;showQuest(W.stage!=o)}
 evs=W.ev;for(const e of W.ev){const id=num(e[0],0,1e9);if(id<=evSeen)continue;evSeen=evN=id;const me=e[2]===net.label(),q=FR.get(e[2]);if(/^(light|card|fuse|page|unlock|power|code|pad|open|exit|wrong|listen|burst)$/.test(e[1]))fx(e[1],me?'':q?q.nm:'A friend',num(e[3],0,9)|0);if(G.over)return}
 const m=readM(pr.m);if(m){if(AI.net&&m.vn!=AI.net.vn&&/^(roar|ratl|hurt|scr|shr)$/.test(m.vk))AI.vo(m.vk);if(!AI.net||AI.net.st=='off'){MN.nt=undefined;AI.x=m.x;AI.z=m.z;AI.yaw=m.yaw}put(MN,m.x,m.z);AI.vn=m.vn;AI.vk=m.vk;AI.net=m}}
// the monster on a guest's screen: it goes where the host says. Being caught is decided here, on your own screen, so it is fair.
AI.mirror=function(dt){const m=this.net;if(!m)return;const was=this.state,wasMe=this.me;this.state=m.st;if(m.st=='off'){if(was!='off')this.reset();return}
 M.root.visible=true;this.t+=dt;[this.x,this.z]=glide(MN,this.x,this.z,dt);this.yaw+=wrap(m.yaw-this.yaw)*Math.min(1,dt*10);this.spd+=(m.spd-this.spd)*Math.min(1,dt*8);this.alert=m.al;this.seen=m.seen?0:9;this.me=m.to===net.label();this.T=this.me?P:FR.get(m.to)||P;
 if(m.st=='chase'&&this.me&&!(was=='chase'&&wasMe))this.spot();const pa=this.an;this.place(dt,m.an||'walk');if(m.an=='lean'&&pa!='lean'&&this.me)this.peek();
 if(m.st=='chase'&&live()&&(P.hid?P.hid.caught&&Math.hypot(P.hid.fx-this.x,P.hid.fz-this.z)<1.35:Math.hypot(P.x-this.x,P.z-this.z)<1&&los(this.x,this.z,P.x,P.z)))die()};
// the host left, so now it runs here: carry on from what it was doing
AI.adopt=function(){this.net=null;this.path=null;this.wait=0;if(!CR.includes(this.T))this.T=P;this.lx=this.T.x;this.lz=this.T.z;if(this.state=='stun')this.stun=1;if(this.state=='flee')this.run(6);if(this.state=='feast')this.fe=1;if(this.state=='search')this.search=2};
function coop(dt){if(net.peers!==lastPeers){lastPeers=net.peers;readPeers();for(const p of net.others()){const l=net.fresh(p),q=FR.get(p.peer);if(net.host&&q)for(const e of l)if(/^(door|wp|hit|again|light|card|fuse|page|unlock|power|code|pad|exit|listen|lure|found)$/.test(e[1]))share(e[1],num(e[2],0,99),num(e[3],0,99),num(e[4],0,99),q)}}
 const hp=net.hostPeer();if(hp)lastEp=Math.max(lastEp,hp.h);
 if(net.host){if(hp&&(hp.h>net.ep||(hp.h==net.ep&&hp.p.peer<net.label()))){net.stepDown();AI.net=null;lastW=null}}
 else if(hp&&!(num(hp.p.presence.f,0,255)&32))noHost=0;else if((noHost+=dt)>1.2&&net.first()){net.takeHost(++lastEp);noHost=0;AI.adopt()}
 if(guest()){if(hp)applyWorld(hp.p.presence)}else if(G.stage>=2&&!G.over&&AI.state=='off'){if((G.offT=(G.offT||0)+dt)>5){G.offT=0;AI.wake()}}
 if((pubT-=dt)<=0){pubT=.066;const h=P.hid,o={x:r2(P.x),z:r2(P.z),yw:r2(wrap(P.yaw)),pt:r2(P.pitch),wp:G.wp?WT.indexOf(G.wp.t)+1:0,hx:h?r2(h.fx):null,hz:h?r2(h.fz):null,f:(P.light&&G.stage>0?1:0)|(h?2:0)|(h&&h.caught?4:0)|(P.run&&!h?8:0)|(mode=='dead'?16:0)|(document.hidden?32:0)|(P.sw>0?64:0)};if(myNoise){o.nz=[++nzN,r2(myNoise)];myNoise=0}if(net.host){o.w=packW();o.m=packM()}net.send(o)}
 // draw the friends, and light the walls with their flashlights (the three nearest)
 const near=[];for(const q of FR.values()){[q.sx,q.sz]=glide(q,q.sx,q.sz,dt);q.hidden=!!q.hid||q.away;q.ds=Math.hypot(q.sx-P.x,q.sz-P.z);if(q.av.update(dt,q,cam)&&!q.hidden&&q.ds<16)snd.play('step',{pos:[q.sx,.1,q.sz],g:q.run?1:.5,rate:q.run?1.08:1,vary:.07,wet:.3,ref:1.4,occ:!los(q.sx,q.sz,P.x,P.z)});if(q.light&&!q.hidden&&!q.dead)near.push(q)}near.sort((a,b)=>a.ds-b.ds);
 for(let i=0;i<3;i++){const q=near[i],p=U.uTp.value[i],d=U.uTd.value[i];if(!q){d.w=0;continue}const yw=q.av.yaw,pt=q.av.pt,s=Math.sin(yw),c=Math.cos(yw),cp=Math.cos(pt),x=q.sx+c*.18-s*.42,z=q.sz-s*.18-c*.42;if(!q.rc||!--q.rc){q.rc=5;let hi=15;if(!los(q.sx,q.sz,q.sx-s*15,q.sz-c*15,true)){let lo=0;for(let k=0;k<7;k++){const m=(lo+hi)/2;los(q.sx,q.sz,q.sx-s*m,q.sz-c*m,true)?lo=m:hi=m}}q.reach=Math.max(.2,hi-.42)}q.rs=(q.rs??q.reach)+(q.reach-(q.rs??q.reach))*Math.min(1,dt*14);p.set(x,1.2,z,q.rs/Math.max(.35,cp));d.set(-s*cp,Math.sin(pt),-c*cp,34)}
 if((crewT-=dt)<=0){crewT=.3;const h=`<span>Game code: <b>${net.code}</b></span>`+[...FR.values()].map(q=>`<span><i style="background:${COLORS[q.c]}"></i>${q.nm} <em>${q.away?'away':q.dead?'caught':q.hid?'hiding':AI.state=='chase'&&AI.T===q?'being chased!':Math.round(q.ds)+' m'}</em></span>`).join('');if(h!=crewH){crewH=h;$('crew').innerHTML=h}$('crew').hidden=false}}
function endCo(){for(const q of FR.values()){q.gone=1;q.av.dispose()}FR.clear();CR=[P];AI.T=P;AI.net=null;lastW=lastPeers=null;for(const d of U.uTd.value)d.w=0;$('crew').hidden=true;crewH='';noHost=0;myNoise=0}
net.onLost=()=>{const g=G;endCo();if(g){AI.adopt();toast('You lost the connection to your friends. You can keep playing alone.')}};
function again(){const n=G.n+1;timers.length=0;newGame({co:1,n});mode='play';ui();fadeV=0;fadeTo=1;say('Everyone is back in Room 101.');if(!touch.on)lock()}
const netReady=net.init(),fmsg=(t,bad)=>{$('fmsg').textContent=t;$('fmsg').className=bad?'bad':''};let ftok=0,fbusy=false,wf=null;
function warm(){if(wf)return;wf=new Friend(scene,'',0,L.glow,wmodel);R.compile(scene,cam);wf.root.visible=false} // gets the look of a friend ready now, so the game does not stop when one walks in
const FERR={unavailable:'Friends mode only works on the game\'s claude.ai link, signed in to Claude.',denied:'You can not join from here. Ask the owner of the game to share it with your Claude account.',nohost:'No game with that code. Check the letters, and check that your friend is in the game now.',full:'That game is full.',over:'That game just ended. Ask your friend to press Play again, then join.',bad:'That game could not be opened. Both of you: reload the page and try again.',unreachable:'Could not connect. Check your internet and try again.'};
async function friends(join){if(fbusy)return;const nm=cleanName($('fname').value)||'Player',code=cleanCode($('fcode').value);if(join&&code.length!=5)return fmsg('Type the 5 letters and numbers of your friend\'s game code.',1);store.set('name',nm);const my=++ftok;fbusy=true;snd.start();snd.volume(S.vol);warm();fmsg(join?'Looking for the game...':'Making the game...');
 try{const ok=net.ns||await Promise.race([netReady,new Promise(r=>setTimeout(r,9000))]);if(!ok)throw new Error('unavailable');const base={nm,c:0,x:5,z:3,yw:0,pt:0,f:32};join?await net.join(code,base):await net.create(base);if(my!=ftok){await net.leave();return}
  const used=net.others().map(p=>p.presence.c);let c=0;while(used.includes(c)&&c<COLORS.length-1)c++;net.send({c});endCo();evs=[];evN=evSeen=0;lastEp=1;joinT=time;pubT=0;AI.vn=0;
  if(join){const hp=net.hostPeer(),W=hp&&readW(hp.p.presence.w);if(!W||W.over){await net.leave();throw new Error(W?'over':'bad')}lastEp=hp.h;G=null;enter(W);applyWorld(hp.p.presence)}
  else{newGame({co:1,n:1+(Math.random()*1e6|0)});mode='play';ui();fadeV=0;fadeTo=1;say(`Tell your friends the game code: ${net.code}`,9);if(!touch.on)lock()}fmsg('')}
 catch(e){if(my==ftok)fmsg(FERR[e&&e.message]||FERR.unreachable,1)}finally{fbusy=false}}

/* ---------- fear: things that may not be real ---------- */
// A second monster that only you can see. It never hurts you, and you can not tell it from the real one.
let PH=null,eyesG=null;const PHS=[],FD={next:40,ev:null,t:0,last:''};
function phantom(){if(PH)scene.remove(PH.root);PH=PHS[F.mon]||(PHS[F.mon]=new Monster(BYTES[F.mon],T,L.glow,F.mon,MON[F.mon].size));scene.add(PH.root);PH.root.visible=false;PH.eyes(.5);
 if(!eyesG){eyesG=new THREE.Group();scene.add(eyesG)}eyesG.clear();const n=F.mon==2?3:1,c=F.mon==2?'#ff7a22':'#f4ecc8';for(let i=0;i<n;i++)for(const s of[-1,1]){const q=new THREE.Sprite(new THREE.SpriteMaterial({map:L.glow,color:c,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));q.scale.setScalar(.07);q.position.set((i?(i==1?-.2:.2):0)+s*.05,i?-.07:0,0);eyesG.add(q)}eyesG.visible=false}
const phShow=(x,z)=>{PH.root.position.set(x,0,z);PH.root.visible=true},phHide=()=>{if(PH)PH.root.visible=false;if(eyesG)eyesG.visible=false};
const calm=()=>mode=='play'&&!P.hid&&!inSafe(P)&&G.stage>=1&&!G.over&&!(AI.state=='chase'&&AI.onMe())&&AI.state!='ghost'&&faceT<=0&&!(G.gl>0)&&!(SP&&SP.close)&&(AI.state=='off'||!M.root.visible||Math.hypot(AI.x-P.x,AI.z-P.z)>7.5);
const fwd=()=>[-Math.sin(P.yaw),-Math.cos(P.yaw)],litAt=(x,z)=>L.fixtures.some(f=>f.type=='tube'&&f.cur>.3&&Math.hypot(f.x-x,f.z-z)<4.5);
const jolt=k=>{G.jolt=Math.max(G.jolt||0,S.flash?0:k);G.fear=Math.min(1,(G.fear||0)+k*.4)};
const fstep=g=>{const[fx,fz]=fwd();snd.play('step',{pos:[P.x-fx*3,.1,P.z-fz*3],g:g*1.7,wet:.5,rate:.92,ref:1.2})};
const whisper=()=>{snd.play('whisper',{g:.9,pan:rand(-.9,.9),wet:.3});after(1.5,()=>snd.play('whisper',{g:.7,pan:rand(-.9,.9),wet:.3}))};
// words scratched on a hallway wall. They are there when the lights come back.
function words(){if((G.wn||0)>=3)return;const[fx,fz]=fwd();let best=null,bs=-9;
 for(let k=0;k<60;k++){const cy=pick([2,5,8]),sd=pick([-1,1]),cx=clamp((P.x+rand(-10,10))/3|0,0,W-1),zo=zoneAt(cx,cy+sd);if(zo=='.'||zo==' ')continue;const x=cx*3+1.5,z=sd<0?cy*3+.095:cy*3+2.905,wl=sd<0?cy*3:cy*3+3;
  if(L.doors.some(d=>Math.abs(d.x-x)<1.5&&Math.abs(d.z-wl)<.3)||G.wm.some(m=>Math.abs(m.x-x)<1.7&&Math.abs(m.z-z)<.5)||L.boxes.some(b=>x+1>b.x0&&x-1<b.x1&&Math.min(z,z-sd*.7)<b.z1&&Math.max(z,z-sd*.7)>b.z0&&b.h>1.2))continue;
  const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);if(d<2.5||d>12||!los(P.x,P.z,x,z-sd*.3))continue;const sc=(dx*fx+dz*fz)/d-d*.03;if(sc>bs){bs=sc;best=[x,z,sd]}}
 if(!best)return;G.wn=(G.wn||0)+1;const nm=cleanName(store.get('name','')).toUpperCase(),list=['IT HEARS YOU','DO NOT TURN AROUND','HIDE','YOU ARE NOT ALONE','IT IS BEHIND YOU','NO WAY OUT','WE ARE STILL HERE','DO NOT LOOK UP','IT WAS ONE OF US'];if(nm&&nm!='PLAYER')list.push('I SEE YOU '+nm,nm+' RUN',nm+' RUN');const text=pick(list.filter(t=>t!=G.wl));G.wl=text;
 const c=document.createElement('canvas');c.width=1024;c.height=288;const g=c.getContext('2d');g.font='800 150px "Barlow Condensed",sans-serif';g.textBaseline='middle';const tw=g.measureText(text).width,k=Math.min(1,950/(tw*1.06));let x=512-tw*1.06*k/2;
 for(const ch of text){const w=g.measureText(ch).width*k*1.06;for(const[o,a]of[[0,.9],[3,.45]]){g.save();g.translate(x+w/2+rand(-o,o),120+rand(-12,12));g.rotate(rand(-.09,.09));g.scale(k*rand(.92,1.08),k*rand(.9,1.15));g.fillStyle=`rgba(${70+rand(0,25)|0},${8+rand(0,8)|0},8,${a})`;g.textAlign='center';g.fillText(ch,0,0);g.restore()}
  if(ch!=' '&&Math.random()<.45){const dx=x+w*rand(.25,.75),l=rand(25,120),gr=g.createLinearGradient(0,150,0,150+l);gr.addColorStop(0,'rgba(78,10,8,.85)');gr.addColorStop(1,'rgba(78,10,8,0)');g.fillStyle=gr;g.fillRect(dx,150,rand(3,6),l)}x+=w}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const m=new THREE.Mesh(new THREE.PlaneGeometry(2.3,.647),lit(new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),{grime:0,ao:0}));m.position.set(best[0],1.66,best[1]);m.rotation.y=best[2]<0?0:Math.PI;m.renderOrder=2;L.group.add(m)}
// Each one: can() = is this possible right now, start(), tick() = true when it is over, end(). ph = uses the second monster.
const FEARS={
 // it stands at the far end of the hallway and looks at you
 watcher:{w:1.3,ph:1,can(){if(zoneXZ(P.x,P.z)!='.')return 0;const[fx,fz]=fwd();for(const d of[17,14,11]){const x=P.x+fx*d,z=P.z+fz*d;if(x<1||x>44||z<1||z>32||zoneXZ(x,z)!='.'||!los(P.x,P.z,x,z,true))continue;const n=snap(x,z);if(n<0)continue;this.x=n%NX*.5;this.z=(n/NX|0)*.5;return 1}return 0},
  start(){phShow(this.x,this.z);this.f=L.fixtures.filter(f=>f.type=='tube'&&Math.hypot(f.x-this.x,f.z-this.z)<3.6)[0];if(this.f){this.fm=this.f.mode;this.f.mode='flick'}this.seen=this.away=0;snd.play('groan',{pos:[this.x,1.6,this.z],g:1.1,wet:.9,ref:4});G.fear+=.15},
  tick(dt,t){const dx=this.x-P.x,dz=this.z-P.z,d=Math.hypot(dx,dz)||1,[fx,fz]=fwd(),see=(dx*fx+dz*fz)/d>.8&&los(P.x,P.z,this.x,this.z,true);PH.root.rotation.y=Math.atan2(-dx,-dz);PH.animate(dt,'stand',0,0,0);if(see){this.seen+=dt;this.away=0}else if(this.seen>.4)this.away+=dt;return d<7.5||t>9||this.away>.9||this.seen>3.4},
  end(q){phHide();if(this.f)this.f.mode=this.fm;if(q)return;if(!(this.away>.9)){G.black=Math.max(G.black,.8);snd.slam([this.x,1,this.z],.5);jolt(.4)}if(!G.w1){G.w1=1;after(1,()=>say('Was something standing there?',3))}}},
 // it is right behind you. It waits until you turn around.
 behind:{w:1.3,ph:1,can(){const[fx,fz]=fwd(),x=P.x-fx*2.4,z=P.z-fz*2.4;if(x<.6||x>44.4||z<.6||z>32.4||!clear(P.x,P.z,x,z)||!los(P.x,P.z,x,z,true))return 0;this.x=x;this.z=z;return 1},
  start(){phShow(this.x,this.z);this.lunge=0;this.br=2;snd.play('exh',{pos:[this.x,1.7,this.z],g:1.5,wet:.1,ref:.6});G.fl=.35;G.fear+=.2},
  tick(dt,t){const dx=this.x-P.x,dz=this.z-P.z,d=Math.hypot(dx,dz)||1,[fx,fz]=fwd();PH.root.rotation.y=Math.atan2(-dx,-dz);
   if(this.lunge>0){this.lunge+=dt;const nd=Math.max(.6,d-dt*11);this.x=P.x+dx/d*nd;this.z=P.z+dz/d*nd;PH.root.position.set(this.x,0,this.z);PH.animate(dt,'grab',0);P.shake=Math.max(P.shake,S.soft?.3:.9);return this.lunge>.45}
   if(d>2.7){const s=Math.min(d-2.4,2.3*dt),nx=this.x-dx/d*s,nz=this.z-dz/d*s;if(clear(this.x,this.z,nx,nz)){this.x=nx;this.z=nz}} // it creeps after you
   PH.root.position.set(this.x,0,this.z);PH.animate(dt,d>2.7?'walk':'lean',d>2.7?1.3:0,0,0);
   if((dx*fx+dz*fz)/d>.45&&los(P.x,P.z,this.x,this.z)){this.lunge=.001;snd.scream(S.soft?.3:.9,[this.x,1.8,this.z]);snd.stinger(S.soft?.2:.6);jolt(1)}
   if((this.br-=dt)<=0){this.br=rand(1.8,3);snd.play(Math.random()<.5?'inh':'exh',{pos:[this.x,1.7,this.z],g:1.3,wet:.1,ref:.6})}return t>14||d>9},
  end(q){phHide();if(q)return;if(this.lunge>0){G.black=Math.max(G.black,1.1);G.fl=1;after(1.4,()=>say('It was not real. It was not real.',3.5))}}},
 // it runs across the hallway in front of you
 runner:{w:1,ph:1,can(){const cy=Math.floor(P.z/3);if(zoneXZ(P.x,P.z)!='.'||!(cy==2||cy==5||cy==8))return 0;const[fx]=fwd(),sg=Math.sign(fx),rz=cy*3+1.5;if(Math.abs(fx)<.8)return 0;for(const cx of[1.5,22.5,43.5]){const d=(cx-P.x)*sg;if(d<7||d>19||!los(P.x,P.z,cx,rz,true))continue;const ex=clamp(cx+sg*5.5,1.5,43.5);this.p=cy==5?[[cx,rz-3.4],[cx,rz+3.4]]:cy==2?[[cx,rz+3.6],[cx,rz],[ex,rz]]:[[cx,rz-3.6],[cx,rz],[ex,rz]];return 1}return 0},
  start(){this.i=0;[this.x,this.z]=this.p[0];phShow(this.x,this.z);snd.stinger(S.soft?.1:.3);G.fear+=.2},
  tick(dt){const[tx,tz]=this.p[this.i+1],dx=tx-this.x,dz=tz-this.z,d=Math.hypot(dx,dz)||1,s=Math.min(d,7.5*dt);this.x+=dx/d*s;this.z+=dz/d*s;if(d<.06)this.i++;PH.root.position.set(this.x,0,this.z);if(d>.06)PH.root.rotation.y=Math.atan2(dx,dz);if(PH.animate(dt,'run',7.5,0,0))snd.mstep([this.x,.1,this.z],true,false);return this.i>=this.p.length-1},
  end(q){phHide();if(q)return;G.black=Math.max(G.black,.5);if(!G.w2){G.w2=1;after(.8,()=>say('Something ran past.',2.5))}}},
 // eyes in the dark, that go away when you shine your light at them
 eyes:{w:1.1,can(){if(F.mon==1)return 0;const[fx,fz]=fwd();for(const d of[13,10,8,12,9,7,11,8,6]){const a=rand(-.6,.6),x=P.x+(fx*Math.cos(a)-fz*Math.sin(a))*d,z=P.z+(fz*Math.cos(a)+fx*Math.sin(a))*d;if(x>1&&x<44&&z>1&&z<32&&los(P.x,P.z,x,z,true)&&!litAt(x,z)){this.x=x;this.z=z;return 1}}return 0},
  start(){eyesG.position.set(this.x,2.02*MON[F.mon].size,this.z);eyesG.visible=true;this.k=this.lit=0},
  tick(dt,t){const dx=this.x-P.x,dz=this.z-P.z,d=Math.hypot(dx,dz)||1,[fx,fz]=fwd();if(P.light&&!(G.fd>0)&&(dx*fx+dz*fz)/d>.93)this.lit+=dt;const gone=this.lit>.25||d<5.5||t>11;this.k+=((gone?0:1)-this.k)*Math.min(1,dt*(gone?9:1.4));eyesG.rotation.y=Math.atan2(-dx,-dz);const b=Math.sin(t*1.3)>.965?0:1;for(const s of eyesG.children)s.material.opacity=this.k*b*.85;return gone&&this.k<.03},
  end(){eyesG.visible=false}},
 // the lamps go out one by one, and then your flashlight dies
 lights:{w:1,can(){this.fs=L.fixtures.filter(f=>f.type=='tube'&&f.cur>.4&&Math.hypot(f.x-P.x,f.z-P.z)<14);return this.fs.length>=2||P.light?1:0},
  start(){let n=0;if(this.fs.length>=2){const vis=this.fs.filter(f=>f.zone=='.'&&los(P.x,P.z,f.x,f.z)).sort((a,b)=>Math.hypot(b.x-P.x,b.z-P.z)-Math.hypot(a.x-P.x,a.z-P.z)).slice(-8);n=vis.length;const T=time+n*.24;for(const f of this.fs){const i=vis.indexOf(f);f.k0=i<0?T:time+i*.24;f.k1=T+rand(3.3,4.3);if(i>=0)after(i*.24,()=>{snd.play('clack',{pos:[f.x,2.7,f.z],g:1.2,wet:.5});snd.play('tink',{pos:[f.x,2.7,f.z],g:.6,at:.05})})}}n*=.8;this.T=n*.3+3.9;
   after(n*.3,()=>{G.fd=rand(2.3,3.1);for(const t of[0,.5,.9])after(t,()=>snd.play('click',{g:.85,wet:.05}));after(.8,whisper)});G.fear+=.25},
  tick(dt,t){return t>this.T},end(q){if(!q)words()}},
 // footsteps that follow you, and stop a moment after you stop
 steps:{w:.9,can(){return P.v>1&&zoneXZ(P.x,P.z)=='.'},start(){G.fol=time+rand(7,10);this.st=this.x1=this.x2=0},
  tick(dt){if(time>G.fol)return true;if(P.v<.3){this.st+=dt;if(this.st>.25&&!this.x1){this.x1=1;fstep(.75)}if(this.st>.85&&!this.x2){this.x2=1;fstep(.6)}}else this.st=this.x1=this.x2=0;return false},end(){G.fol=0}},
 // a door ahead of you opens by itself
 creak:{w:.8,can(){const[fx,fz]=fwd();this.d=L.doors.find(d=>{const q=Math.hypot(d.x-P.x,d.z-P.z);return!d.locked&&d.target<.5&&d.open<.05&&q>2.5&&q<8&&(d.x-P.x)*fx+(d.z-P.z)*fz>1.5&&los(P.x,P.z,d.x,d.z+(P.z>d.z?.4:-.4))});return this.d?1:0},
  start(){const d=this.d;d.target=1;d.fast=0;d.slow=1;snd.creak([d.x,1.2,d.z]);after(.9,()=>snd.creak([d.x,1.2,d.z]));if(net.on){pend['d'+d.id]=time+1.5;did('door',d.id,1,0)}after(2,()=>snd.play('whisper',{pos:[d.x,1.5,d.z+d.into*1.5],g:1.4,wet:.6,ref:1.5}));G.fear+=.1},tick(dt,t){return t>3.5},end(){}},
 // something bangs on a locker from the inside
 locker:{w:.7,can(){this.h=L.hides.filter(h=>h.kind=='locker').map(h=>[Math.hypot(h.x-P.x,h.z-P.z),h]).filter(q=>q[0]>1.5&&q[0]<6&&los(P.x,P.z,q[1].x,q[1].z)).sort((a,b)=>a[0]-b[0])[0];return this.h?1:0},
  start(){const h=this.h[1],p=[h.x,1.2,h.z];for(const[t,g]of[[0,1],[.28,.8],[.5,1.1],[1.5,.9],[1.72,1.2]])after(t,()=>{snd.play('locker',{pos:p,g:g*1.5,wet:.4,ref:1.5});snd.play('knock',{pos:p,g,wet:.4});if(Math.hypot(h.x-P.x,h.z-P.z)<5)P.shake=Math.max(P.shake,.25*g)});after(2.5,()=>{if(!G.w3){G.w3=1;say('Something is inside that locker.',3)}});G.fear+=.2},tick(dt,t){return t>3},end(){}},
 // voices: whispering in your ear, humming down the hall, a laugh, something being dragged
 voice:{w:1.1,can(){return 1},start(){const k=Math.random(),a=rand(0,6.28),q=[clamp(P.x+Math.cos(a)*6,1,44),1.5,clamp(P.z+Math.sin(a)*6,1,32)],occ=!los(P.x,P.z,q[0],q[2]);if(k<.35)whisper();else if(k<.6)snd.play('hum',{pos:q,g:1.6,wet:.9,ref:3,occ});else if(k<.8)snd.play('giggle',{pos:q,g:1.4,wet:.9,ref:2.5,occ});else snd.play('scrape',{pos:q,g:1.5,wet:.8,ref:3,occ});G.fear+=.12},tick(dt,t){return t>4},end(){}},
 // a phone rings in a room near you. If you get to it there is only breathing on the line. The real monster hears it too.
 phone:{w:.9,can(){const z=zoneXZ(P.x,P.z),s=L.spots.filter(s=>s.room!=z&&s.room!='A'&&!ROOMS[s.room].locked).map(s=>[Math.hypot(s.x-P.x,s.z-P.z),s]).filter(q=>q[0]>5&&q[0]<17).sort((a,b)=>a[0]-b[0])[0];this.s=s&&s[1];return this.s?1:0},
  start(){this.n=0;this.rt=0;this.got=0},
  tick(dt){const s=this.s,d=Math.hypot(s.x-P.x,s.z-P.z);if(d<2.1&&zoneXZ(P.x,P.z)==s.room){this.got=1;return true}if((this.rt-=dt)<=0){if(this.n++>=7)return true;this.rt=2.3;snd.play('ring',{pos:[s.x,s.y,s.z],g:1.5,wet:.5,ref:2,occ:!los(P.x,P.z,s.x,s.z)});if(this.n==2||this.n==5)did('lure',Math.round(s.x*10),Math.round(s.z*10),13)}return false},
  end(q){if(q||!this.got)return;snd.play('click',{pos:[this.s.x,this.s.y,this.s.z],g:1});after(.5,()=>snd.play('exh',{g:1.1,wet:.05}));after(1.4,whisper);after(1.6,()=>say('Nobody on the line. Only breathing.',3.5));G.fear=Math.min(1,G.fear+.25)}},
 // only during the key card quest: you walk into a room and it is already in there, with its back to you.
 room:{w:0,ph:1,can(){return 0},
  start(){this.st=0;this.t=0;this.look=0;this.ck=.5;this.yw=Math.atan2(this.x-P.x,this.z-P.z);phShow(this.x,this.z);PH.root.scale.setScalar(PH.size*1.12);PH.root.rotation.y=this.yw;G.fd=.45;G.fear=Math.min(1,G.fear+.3);
   for(const f of L.fixtures)if(f.zone==this.id){f.k0=time;f.k1=time+7}snd.play('clack',{pos:[this.x,2.6,this.z],g:1.1,wet:.4});snd.play('ratl',{pos:[this.x,1.7,this.z],g:1.1,ref:2,wet:.4,at:.35})},
  tick(dt,T){const dx=this.x-P.x,dz=this.z-P.z,d=Math.hypot(dx,dz)||1,[fx,fz]=fwd(),p=[this.x,1.9,this.z],g=S.soft?.4:1,r=PH.root;this.t+=dt;const face=Math.atan2(-dx,-dz);let a=face-this.yw;a=Math.atan2(Math.sin(a),Math.cos(a));
   if(this.st==0){PH.animate(dt,'stand',0,0,0);if((this.ck-=dt)<=0){this.ck=rand(.35,.7);snd.play('crack',{pos:p,g:1.1,wet:.3,ref:1.3})}if((dx*fx+dz*fz)/d>.86&&!(G.fd>0))this.look+=dt;
    if(this.look>.8||T>4.5||d<1.6){this.st=1;this.t=0;snd.play('crack',{pos:p,g:1.8,wet:.3,ref:1.6});snd.play('gasp',{g:.5,wet:.05,at:.15})}r.rotation.y=this.yw;return zoneXZ(P.x,P.z)!=this.id&&d>5}
   if(this.st<3){let b=Math.atan2(-dx,-dz)-P.yaw;b=Math.atan2(Math.sin(b),Math.cos(b));P.yaw+=b*Math.min(1,dt*5);P.pitch+=(.06-P.pitch)*Math.min(1,dt*5)} // you can not look away
   if(this.st==1){this.yw+=clamp(a,-dt*9,dt*9);r.rotation.y=this.yw;PH.animate(dt,'stand',0,0,0);if(this.t>.5){this.st=2;this.t=0;snd.shriek(p,g,.9);snd.stinger(.5*g);after(.2,()=>jolt(1))}return false}
   if(this.st==2){this.yw=face;r.rotation.y=face;PH.animate(dt,'howl',0,0,clamp(Math.atan2(P.y-2.1,d)*.8,-.7,.3));if(this.t>.2)P.shake=Math.max(P.shake,.6*g);if(this.t>1.15){this.st=3;this.t=0;snd.scream(.7*g,p)}return false}
   const nd=Math.max(1.02,d-dt*12);this.x=P.x+dx/d*nd;this.z=P.z+dz/d*nd;r.position.set(this.x,-.5*clamp((2.4-nd)/1.3,0,1),this.z);r.rotation.y=face;PH.animate(dt,'grab',0,0,0);P.pitch*=1-Math.min(1,dt*12);P.shake=Math.max(P.shake,.95*g);return this.t>.75},
  end(q){phHide();PH.root.rotation.set(0,0,0);PH.root.scale.setScalar(PH.size);if(q)return;if(this.st==3){G.black=Math.max(G.black,1.5);snd.slam(null,S.soft?.3:.8);after(1.9,()=>say(G.rmN>1?'It was waiting for me again.':'It was standing in here. Waiting for me.',3.5))}}},
 // at the end of the blood trail: it is bent over the thing under the sheet, eating. Then it knows you are there.
 feast:{w:0,ph:1,can(){return 0},
  start(){const t=TRL;this.x=t.x;this.z=t.z;this.yw=t.ang;this.st=0;this.t=0;this.lit=0;this.ck=.2;phShow(this.x,this.z);PH.root.rotation.y=this.yw;G.tr.st=1;G.fear=Math.min(1,G.fear+.2)},
  tick(dt,T){const dx=this.x-P.x,dz=this.z-P.z,d=Math.hypot(dx,dz)||1,[fx,fz]=fwd(),p=[this.x,.7,this.z];this.t+=dt;
   if(this.st==0){PH.root.position.set(this.x,0,this.z);PH.root.rotation.set(.5,this.yw,0,'YXZ');PH.animate(dt,'lean',0,0,.3);if((this.ck-=dt)<=0){this.ck=rand(.45,.8);snd.play('chew',{pos:p,g:1.5,wet:.3,ref:1.3,vary:.15})}
    if(P.light&&!(G.fd>0)&&(dx*fx+dz*fz)/d>.92)this.lit+=dt;if(d<2.7||this.lit>.9||T>9){this.st=1;this.t=0;snd.play('ratl',{pos:p,g:1.6,ref:2,wet:.4})}return d>12}
   if(this.st==1){let a=Math.atan2(-dx,-dz)-this.yw;a=Math.atan2(Math.sin(a),Math.cos(a));this.yw+=clamp(a,-dt*5,dt*5);PH.root.rotation.set(Math.max(0,.5-this.t*2),this.yw,0,'YXZ');PH.animate(dt,'stand',0,0,0);if(this.t>.75){this.st=2;this.t=0;snd.scream(S.soft?.3:.9,[this.x,1.8,this.z]);snd.stinger(S.soft?.2:.6);jolt(1)}return false}
   const nd=Math.max(.6,d-dt*11);this.x=P.x+dx/d*nd;this.z=P.z+dz/d*nd;PH.root.position.set(this.x,0,this.z);PH.root.rotation.y=Math.atan2(-dx,-dz);PH.animate(dt,'grab',0);P.shake=Math.max(P.shake,S.soft?.3:.9);return this.t>.5},
  end(q){phHide();PH.root.rotation.set(0,0,0);if(G.tr)G.tr.st=2;if(q)return;if(this.st==2){G.black=Math.max(G.black,1.1);after(1.5,()=>say('It was eating. Now it is gone.',3.5))}}},
 // the big spider. It drops from the ceiling just round the corner, rears up, shrieks and jumps at your face. It does not bite.
 spider:{w:0,can(){return 0},
  start(){const p=[this.x,1,this.z],g=S.soft?.4:1;BS.start(this.x,this.z,P.x,P.z,CEIL);this.ph='drop';G.bsN=(G.bsN||0)+1;snd.stinger(.75*g);snd.play('skit',{pos:[this.x,CEIL-.3,this.z],g:1.6,rate:.5,wet:.2});
   after(.15,()=>{snd.play('mstep',{pos:p,g:1.7,rate:.7,wet:.4,ref:1.5});snd.play('screech',{pos:p,g:1.7*g,wet:.35,ref:1.4,vary:.03});snd.play('gasp',{g:.6,wet:.05,at:.12});P.shake=Math.max(P.shake,.75*g);jolt(1)})},
  tick(dt){const ph=BS.update(dt,cam),g=S.soft?.4:1;
   if(ph=='drop'||ph=='rear'){const dx=this.x-P.x,dz=this.z-P.z,d=Math.hypot(dx,dz)||1;let a=Math.atan2(-dx,-dz)-P.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));P.yaw+=a*Math.min(1,dt*9);P.pitch+=(Math.atan2(1.3-P.y,d)-P.pitch)*Math.min(1,dt*7);if(d<1.5)BS.jump()} // your head snaps round to it
   if(ph!=this.ph){this.ph=ph;if(ph=='leap')snd.play('hiss',{g:1.2*g,rate:.72,wet:.1});if(ph=='face'){snd.play('chitter',{g:1.2*g,wet:.05,vary:.03});snd.play('screech',{g:.9*g,rate:1.22,wet:.1});snd.play('drum',{g:.8*g,wet:.3});P.shake=Math.max(P.shake,g);jolt(.8)}}
   if(ph=='face')P.shake=Math.max(P.shake,.42*g);return ph=='done'},
  end(q){BS.hide();if(q)return;G.black=Math.max(G.black,.9);const[fx,fz]=fwd();for(let i=0;i<6;i++)after(.06+i*.13,()=>snd.play('skit',{pos:[P.x+fx*(1+i*1.4),CEIL-.2,P.z+fz*(1+i*1.4)],g:1.6-i*.2,rate:.55,wet:.4,ref:1.2}));
   after(1.3,()=>say(G.bsN>1?'That spider again. It is gone.':'What WAS that? It is gone. It did not bite me.',3.6))}}};
// A trail of blood on the floor. It leads from a hallway into a room, to a shape under a sheet. Each player has their own.
let TRL=null;
function trailNew(){if(TRL){TRL.dispose();TRL=null}G.tr=null;const ids=Object.keys(ROOMS).filter(k=>k!='A'&&k!='C'&&!ROOMS[k].locked);
 for(let k=0;k<40&&!TRL;k++){const id=pick(ids),r=ROOMS[id],d=pick(L.doors.filter(d=>d.room==id));if(!d)continue;
  const n=snap(r.X+rand(2,r.w-2),d.into>0?r.Z+r.d-rand(1.4,2.2):r.Z+rand(1.4,2.2));if(n<0)continue;const tx=n%NX*.5,tz=(n/NX|0)*.5;if(zoneXZ(tx,tz)!=id)continue;
  const s=snap(clamp(d.x+pick([-1,1])*rand(6,12),1.5,43.5),d.z-d.into*rand(1,2));if(s<0)continue;const sx=s%NX*.5,sz=(s/NX|0)*.5,p=findPath(sx,sz,tx,tz);if(!p||p.length<18||p.length>70)continue;
  const a=p[p.length-1],b=p[p.length-4],l=Math.hypot(a[0]-b[0],a[1]-b[1])||1,bx=tx+(a[0]-b[0])/l*.9,bz=tz+(a[1]-b[1])/l*.9;if(zoneXZ(bx,bz)!=id||!clear(tx,tz,bx,bz))continue; // room for the body
  TRL=buildTrail([[sx,sz],...p],L.mats.cloth,L.group);G.tr={st:0,room:id}}}
function roomTick(){const zn=zoneXZ(P.x,P.z),card=F===FLOORS[1]&&(G.stage==1||G.stage==2);if(zn!=G.rz){const from=G.rz;G.rz=zn;G.rp=null;
  if(card&&from=='.'&&zn!='.'&&zn!='A'&&ROOMS[zn]&&!(G.rmT>time)){if(Math.random()<.4+.2*(G.rmM||0)){G.rp=zn;G.slamT=time+20}else G.rmM=(G.rmM||0)+1}}
 if(!G.rp||!card||FD.ev||!calm()||L.doors.some(q=>q.room==zn&&Math.hypot(q.x-P.x,q.z-P.z)<1))return false;const y0=P.yaw; // it stands in front of you, where there is room for it
 for(let k=0;k<26;k++){const a=y0+(k%2?1:-1)*(k>>1)*.07,r=[3.4,2.8,4.2][k%3],x=P.x-Math.sin(a)*r,z=P.z-Math.cos(a)*r,n=snap(x,z);if(n<0||zoneXZ(x,z)!=zn||Math.hypot(n%NX*.5-x,(n/NX|0)*.5-z)>.4||!clear(P.x,P.z,x,z))continue;
  const e=FEARS.room;e.x=x;e.z=z;e.id=zn;G.rp=null;G.rmM=0;G.rmN=(G.rmN||0)+1;G.rmT=time+45;fearGo('room');return true}return false}
function trailTick(){const t=G.tr;if(!TRL||!t)return false;if(!t.seen&&Math.hypot(TRL.sx-P.x,TRL.sz-P.z)<3.2&&!P.hid){t.seen=1;say('Blood. Something was dragged along here.',4)}
 if(t.st||FD.ev||!calm()||Math.hypot(TRL.x-P.x,TRL.z-P.z)>6.5||!los(P.x,P.z,TRL.x,TRL.z,true))return false;fearGo('feast');return true}
// The big spider waits for you to turn a corner. HIS = where you stood and which way you looked, over the last two seconds.
let BS=null,hisT=0;const HIS=[];
const axisAt=(x,z)=>{const cy=Math.floor(z/3),cx=Math.floor(x/3);return(cy==2||cy==5||cy==8?1:0)|(cx==0||cx==7||cx==14?2:0)}; // 1 = this hallway runs left to right, 2 = up and down, 3 = a crossing
function corner(dt){if((hisT-=dt)<=0){hisT=.1;const[fx,fz]=fwd();HIS.push([P.x,P.z,fx,fz,zoneXZ(P.x,P.z)]);if(HIS.length>21)HIS.shift()}
 if(G.amb==null)G.amb=rand(45,90);if(!BS||!S.spid||FD.ev||!calm()||(G.amb-=dt)>0||P.v<1||Math.abs(P.pitch)>.45||HIS.length<21||zoneXZ(P.x,P.z)!='.')return false;const[fx,fz]=fwd();
 for(const d of[2.7,2.3]){let x=P.x+fx*d,z=P.z+fz*d;const ax=axisAt(x,z);if(ax==1)z=Math.floor(z/3)*3+1.5;else if(ax==2)x=Math.floor(x/3)*3+1.5; // the middle of the hallway, so its legs fit
  if(x<1||x>44||z<1||z>32||zoneXZ(x,z)!='.'||!((ax&1&&Math.abs(fx)>.86)||(ax&2&&Math.abs(fz)>.86))||!clear(P.x,P.z,x,z)||!los(P.x,P.z,x,z,true))continue;
  // a corner: a moment ago you were in the other hallway (or a room), looking another way
  for(const i of[13,9,5,1]){const h=HIS[i];if(Math.hypot(x-h[0],z-h[1])<9&&fx*h[2]+fz*h[3]<.55&&(h[4]!='.'||!(axisAt(h[0],h[1])&ax))){const e=FEARS.spider;e.x=x;e.z=z;G.amb=rand(140,230);fearGo('spider');return true}}}
 return false}
function fearTick(dt){if(!G||G.over)return;if(roomTick()||trailTick()||corner(dt))return;const ev=FD.ev;if(ev){FD.t+=dt;if(!live()||(ev.ph&&(P.hid||(AI.state=='chase'&&AI.onMe())))||ev.tick(dt,FD.t))fearStop();return}
 if(!calm()||(FD.next-=dt)>0)return;const pool=Object.entries(FEARS).filter(([k,e])=>k!=FD.last&&e.can());if(!pool.length){FD.next=4;return}let tot=0;for(const[,e]of pool)tot+=e.w;let r=Math.random()*tot;for(const[k,e]of pool)if((r-=e.w)<=0){fearGo(k);break}}
function fearGo(k){const e=FEARS[k];FD.ev=e;FD.last=k;FD.t=0;e.start()}
// quiet = true: just put everything away (a new game, or the real monster got you)
function fearStop(quiet){const e=FD.ev;FD.ev=null;if(e)e.end(quiet);else phHide();FD.next=(Math.random()<.2?rand(70,130):Math.random()<.2?rand(7,13):rand(20,46))*(1.1-.45*(G?G.fear||0:0))} // mostly half a minute; sometimes a long quiet; sometimes two things close together

/* ---------- the bag: spare batteries, glow sticks and noise makers. Each player finds and carries their own. ---------- */
const LOOT=[],GLOW=[],GLL=[],NOISY=[],DRAIN=[.2,.28,.38],LNAME={bat:'battery',glow:'glow stick',noise:'noise maker'};
const batK=()=>!G||G.bat>20?1:G.bat<=0?0:(.4+.6*G.bat/20)*(Math.sin(time*23)*Math.sin(time*7.1)>.7?.3:1); // a dying battery is dim, and it stutters
function lootMesh(k){const g=new THREE.Group(),m=(c,o={})=>lit(new THREE.MeshStandardMaterial({color:c,roughness:.5,...o}),{grime:0,ao:0}),cy=(r,h,c,x=0,z=0,o)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,10),m(c,o));q.rotation.z=Math.PI/2;q.position.set(x,r,z);q.castShadow=true;g.add(q);return q};
 if(k=='bat')for(const z of[0,.04]){cy(.017,.05,'#1f2a22',0,z);cy(.0172,.012,'#b9892f',.03,z,{metalness:.7});cy(.006,.006,'#c9ccc8',.04,z,{metalness:.8})}
 else if(k=='glow')cy(.011,.16,'#3cff7a',0,0,{emissive:'#35ff70',emissiveIntensity:.9});
 else{const b=new THREE.Mesh(new THREE.BoxGeometry(.09,.07,.06),m('#8a2a22'));b.position.y=.035;b.castShadow=true;g.add(b);const t=cy(.022,.012,'#c9b23a',0,0,{metalness:.7});t.rotation.z=0;t.position.y=.078}
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:L.glow,color:k=='bat'?'#ffe9a8':k=='glow'?'#7dffa6':'#ff9d8a',transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));s.scale.setScalar(.3);s.position.y=.06;g.add(s);g.userData.s=s;return g}
function lootNew(){for(const l of LOOT)scene.remove(l.g);LOOT.length=0;for(const g of GLOW){scene.remove(g.m);g.l.intensity=0}GLOW.length=0;for(const m of NOISY)scene.remove(m);NOISY.length=0;const ids=Object.keys(ROOMS).filter(k=>!ROOMS[k].locked);
 const put=k=>{for(let t=0;t<30;t++){let x,z;if(Math.random()<.25){x=rand(2,43);z=pick([7.5,16.5,25.5])+rand(-1,1)}else{const r=ROOMS[pick(ids)];x=r.X+rand(.8,r.w-.8);z=r.Z+rand(.8,r.d-.8)}const n=snap(x,z);if(n<0)continue;x=n%NX*.5+rand(-.15,.15);z=(n/NX|0)*.5+rand(-.15,.15);if(LOOT.some(l=>Math.hypot(l.x-x,l.z-z)<1.5)||items.some(i=>Math.hypot(i.x-x,i.z-z)<1))continue;
   const g=lootMesh(k);g.position.set(x,.012,z);g.rotation.y=rand(0,6);scene.add(g);const l={k,x,z,g};l.tg={x,y:.06,z,r:1.7,pr:.15,label:'Take the '+LNAME[k],use:()=>lootTake(l)};LOOT.push(l);return}};
 for(const[k,n]of[['bat',6],['glow',3],['noise',2]])for(let i=0;i<n;i++)put(k);invDraw()}
function lootTake(l){scene.remove(l.g);LOOT.splice(LOOT.indexOf(l),1);const n=++G.inv[l.k],t=touch.on;snd.play('click',{g:.8,wet:.05});
 if(!G['tip'+l.k]){G['tip'+l.k]=1;say(l.k=='bat'?`A battery. ${t?'Open the Bag to use it.':'Press R to put it in the flashlight.'}`:l.k=='glow'?`A glow stick. ${t?'Open the Bag':'Press G'} to drop it. It lights the place for a while.`:`A wind-up alarm. ${t?'Open the Bag':'Press T'} to throw it. The monster goes to the noise.`,5)}else say(`A ${LNAME[l.k]}. I have ${n}.`,2.2);invDraw()}
function useBat(auto){if(!G||!live()||G.stage<1)return;if(!G.inv.bat)return say('No spare batteries.',2);if(G.bat>70&&!auto)return say('The battery is still good.',2);G.inv.bat--;G.bat=100;if(!P.hid)P.light=true;snd.play('click',{g:.9,wet:.05});snd.play('click',{g:.7,wet:.05,at:.25});say('New battery in.',2);invDraw()}
function useGlow(){if(!G||mode!='play'||P.hid)return;if(!G.inv.glow)return say('No glow sticks.',2);G.inv.glow--;const[fx,fz]=fwd(),x=P.x+fx*.6,z=P.z+fz*.6;if(GLOW.length>=2){const o=GLOW.shift();scene.remove(o.m);o.l.intensity=0}
 const l=GLL.find(l=>!GLOW.some(g=>g.l===l)),m=lootMesh('glow');m.remove(m.userData.s);m.position.set(x,.012,z);m.rotation.y=rand(0,6);scene.add(m);l.position.set(x,.4,z);GLOW.push({m,l,t:0});snd.play('tink',{g:.7,wet:.2});invDraw()}
function glowTick(dt){for(let i=GLOW.length;i--;){const g=GLOW[i];g.t+=dt;if(g.t>90){scene.remove(g.m);g.l.intensity=0;GLOW.splice(i,1);continue}g.l.intensity=1.7*Math.min(1,g.t)*(g.t>75?(90-g.t)/15:1)*(.93+.07*Math.sin(time*3+i))}for(const l of GLL)l.visible=GLOW.some(g=>g.l===l);for(const l of LOOT)l.g.userData.s.material.opacity=.22+.2*Math.sin(time*3+l.x)} // a glow light that is not in use is switched right off, so it costs nothing
function useNoise(){if(!G||mode!='play'||P.hid)return;if(!G.inv.noise)return say('No noise makers.',2);G.inv.noise--;const[fx,fz]=fwd();let lo=.6,hi=9;if(los(P.x,P.z,P.x+fx*hi,P.z+fz*hi,true))lo=hi;else for(let i=0;i<6;i++){const q=(lo+hi)/2;los(P.x,P.z,P.x+fx*q,P.z+fz*q,true)?lo=q:hi=q}
 const d=Math.max(.5,lo-.4),x=P.x+fx*d,z=P.z+fz*d,m=lootMesh('noise');m.position.set(x,.012,z);NOISY.push(m);snd.play('swing',{g:.6,wet:.1});
 after(.7,()=>{scene.add(m);snd.play('tink',{pos:[x,.1,z],g:1.2,wet:.3});for(let i=0;i<8;i++)after(.3+i*.8,()=>{snd.play('ring',{pos:[x,.2,z],g:1.6,rate:1.5,wet:.4,ref:2.5,occ:!los(P.x,P.z,x,z)});if(!(i%2))did('lure',Math.round(x*10),Math.round(z*10),45)});after(7.2,()=>scene.remove(m))});
 if(!G.ntip){G.ntip=1;say('It is ringing. The monster will go to it.',3.5)}invDraw()}
function invDraw(){if(!G)return;const i=G.inv,t=touch.on,pg=(G.pg||0)+G.pages.length;$('invt').textContent=`Flashlight battery: ${Math.round(G.bat)}%. `+(G.wp?`Weapon: ${WPN[G.wp.t].name}, ${G.wp.hp} hit${G.wp.hp>1?'s':''} left. `:'No weapon. ')+`Pages: ${pg} of 15.`;
 $('iBat').textContent=`Battery x${i.bat}: put it in the flashlight${t?'':' (R)'}`;$('iGlow').textContent=`Glow stick x${i.glow}: drop it for light${t?'':' (G)'}`;$('iNoise').textContent=`Noise maker x${i.noise}: throw it, the monster goes to it${t?'':' (T)'}`;$('iBat').disabled=!i.bat;$('iGlow').disabled=!i.glow;$('iNoise').disabled=!i.noise;$('bBag').textContent='Bag '+(i.bat+i.glow+i.noise)}
function bag(o){const e=$('invp');o=typeof o=='boolean'?o:e.hidden;if(mode!='play')o=false;e.hidden=!o;if(o)invDraw()}

/* ---------- the patient in the wheelchair. It faces the wall and does nothing. One time, it turns its head. ---------- */
let PT=null;
function patientTick(dt){if(!PT||!G)return;const q=G.pt||(G.pt={st:0,t:0,T:0,look:0,pass:0,near:false,a:0,s:0,away:0}),dx=PT.x-P.x,dz=PT.z-P.z,d=Math.hypot(dx,dz)||1,[fx,fz]=fwd(),hp=[PT.x,1.3,PT.z];
 const see=d<14&&(dx*fx+dz*fz)/d>.86&&los(P.x,P.z,PT.x,PT.z)&&!P.hid;q.T+=dt;
 if(q.st==0){if(d<6&&see)q.near=true;if(q.near&&d>9){q.near=false;q.pass++}q.look=see&&d<5.6&&d>2.2?q.look+dt:0; // you have to have walked past it once, or been on this floor a while
  if(q.look>.4&&(q.pass>=1||q.T>120)&&calm()&&!FD.ev){q.st=1;q.t=0;q.a=PT.angle(P.x,P.z);snd.play('crack',{pos:hp,g:1.4,wet:.3,ref:1.2});FD.next=Math.max(FD.next,9)}return}
 if(q.st==1){q.t+=dt;const k=Math.min(1,q.t/1.35);let a=PT.angle(P.x,P.z)-q.a;a=Math.atan2(Math.sin(a),Math.cos(a));q.a+=a*Math.min(1,dt*3);PT.set(k,q.a,Math.sin(time*47)*(k<1?.15:.4));if(k<1){if((q.ck=(q.ck||.4)-dt)<=0){q.ck=rand(.3,.5);snd.play('crack',{pos:hp,g:1,wet:.3,ref:1.2})}return}
  if(!q.s){snd.stinger(S.soft?.2:.55);whisper();jolt(.6);const f=L.fixtures.filter(f=>f.type=='tube'&&f.zone=='.').sort((a,b)=>Math.hypot(a.x-PT.x,a.z-PT.z)-Math.hypot(b.x-PT.x,b.z-PT.z))[0];if(f&&f.mode!='off'){q.f=f;q.fm=f.mode;f.mode='flick'}}
  q.s+=dt;q.away=see?0:q.away+dt;G.fear=Math.min(1,G.fear+dt*.12);
  const out=d<1.9?2:q.s>4.5?1:q.away>.5?3:0;if(!out)return;q.st=2;PT.gone(true);PT.set(0,0,0);if(q.f)q.f.mode=q.fm;
  if(out==2){snd.play('scream',{pos:hp,g:S.soft?.4:1,rate:1.5,wet:.4,ref:1.5});snd.stinger(S.soft?.2:.6);G.black=Math.max(G.black,1.2);P.shake=Math.max(P.shake,S.soft?.3:.8);jolt(1)}else if(out==1){G.black=Math.max(G.black,.9);snd.slam(hp,.5)}
  after(rand(22,45),()=>{const[bx,bz]=fwd();snd.play('squeak',{pos:[P.x-bx*5,.3,P.z-bz*5],g:1.3,wet:.6,ref:2.5});G.fear=Math.min(1,G.fear+.2)});return}
 if(q.st==2&&!q.said&&see&&d<7&&!(G.black>0)){q.said=1;after(.5,()=>say('The chair is empty.',3.2))}}

/* ---------- spiders on the ceiling: they walk about, and sometimes one jumps on your face. They never hurt you. ---------- */
let SP=null;
function spiderTick(dt){if(!SP)return;SP.mesh.visible=!!S.spid;if(!S.spid)return;const d=AI.state=='off'||!M.root.visible?99:Math.hypot(AI.x-P.x,AI.z-P.z);
 SP.update(dt,{P,cam,walls:L.walls,light:P.light&&G.stage>0&&!P.hid,can:mode=='play'&&!P.hid&&!inSafe(P)&&!FD.ev&&G.stage>=1&&d>7&&!(G.gl>0)&&faceT<=0&&!(P.sw>0),
  skit:(x,z,g)=>snd.play('skit',{pos:[x,CEIL-.1,z],g:g*1.3,wet:.25,vary:.12,ref:.9,occ:!los(x,z,P.x,P.z)}),
  leap:()=>snd.play('hiss',{g:S.soft?.35:.9,wet:.1}),
  land:()=>{snd.stinger(S.soft?.15:.5);snd.play('gasp',{g:.5,wet:.05,at:.08});snd.play('skit',{g:.8,wet:.05});P.shake=S.soft?.25:.75;say('A spider! Get it off!',1.4)},
  face:()=>{P.shake=Math.max(P.shake,S.soft?.08:.28)},
  off:()=>{G.spN=(G.spN||0)+1;say(G.spN>1?'Just a spider.':'Just a spider. They can not hurt me.',3)}})}

/* ---------- each frame ---------- */
let last=0,time=0,ft=0,fn=0,visT=0,lampT=0;const camP=new THREE.Vector3();
function lamps(dt){lampT+=dt;const tick=lampT>.05;if(tick)lampT=0;const hot=AI.state!='off'&&M.root.visible&&G;if(G&&G.black>0)G.black-=dt;for(const f of L.fixtures){let v=0;const s=f.seed;if(f.type=='moon')v=1+U.uFlash.value*26;else if(f.type=='exit')v=G&&G.stage>=7?1.5+1.2*Math.sin(time*5):G&&G.stage>=5?1.3:.8;else if(f.type=='gen')v=.7+.3*Math.sin(time*3);else{
   if(f.mode=='on')v=1;else if(f.mode=='title')v=S.flash?.8:Math.sin(time*.7)>.93?0:Math.sin(time*9)*Math.sin(time*3.1)>.62?.25:.95;else if(f.mode=='dim')v=.22+.05*Math.sin(time*2+s);else if(f.mode=='alarm')v=S.flash?.5:.32+.42*Math.max(0,Math.sin(time*3.6));else if(f.mode=='flick'){if(S.flash)v=.5+.2*Math.sin(time*1.2+s);else{const a=Math.sin(time*11+s)*Math.sin(time*5.3+s*2.1)+.6*Math.sin(time*27+s*3);v=Math.sin(time*.37+s)<-.55?.02:a>-.25?.95:.1;if(v>.8&&!f.tk){f.tk=1;if(G&&mode=='play'&&Math.random()<.16&&Math.hypot(f.x-P.x,f.z-P.z)<7)snd.play('tink',{pos:[f.x,2.7,f.z],g:.5,wet:.3})}else if(v<.3)f.tk=0}}
   if(hot&&v>.03&&f.mode!='alarm'){const d=Math.hypot(f.x-AI.x,f.z-AI.z);if(d<8){if(tick)f.j=S.flash?.55:Math.random()<.45?.12:.8;v*=f.j||.6}}if((G&&G.black>0)||(f.k1>time&&time>f.k0))v=0;f.cur+=(v-f.cur)*Math.min(1,dt*(v>f.cur?26:18));L.setLamp(f,f.cur);continue}L.setLamp(f,v)}L.flushLamps()}
function visible(){const z=zoneXZ(cam.position.x,cam.position.z);const see={};for(const d of L.doors){if(d.open<.01||see[d.room])continue;for(const o of[-.5,0,.5]){let ok=true;for(const w of L.walls)if(segBox(cam.position.x,cam.position.z,d.x+o,d.z,w,-.01)){ok=false;break}if(ok){see[d.room]=1;break}}}for(const id in ROOMS)L.chunks[id].visible=id==z||!!see[id]}
let sdt=.016,good=0,skipW=1;
function frame(now){requestAnimationFrame(frame);const raw=Math.min(.05,(now-last)/1000||.016);last=now;if(document.hidden)return;sdt+=(raw-sdt)*.35;step(sdt);render(sdt);
 // keep it smooth: shrink the picture a little when frames get slow, grow it back when there is room
 if(mode=='play'&&!window.__hwNoDyn){ft+=raw;fn++;if(ft>1.5){const f=fn/ft;ft=fn=0;if(skipW)skipW=0;else if(f<42&&dyn>.72){dyn=Math.max(.72,dyn*(f<28?.8:.9));good=0;skipW=1;resize()}else if(f>57&&dyn<1&&++good>3){dyn=Math.min(1,dyn*1.1);good=0;skipW=1;resize()}else if(f<57)good=0}}}
function step(dt){time+=dt;U.uTime.value=time;fadeV+=(fadeTo-fadeV)*Math.min(1,dt*1.8);
 if(net.on&&G)coop(dt);
 if(mode=='title'){const a=time*.12;cam.position.set(16.6+Math.sin(a)*.4,1.42,17.1+Math.cos(a*1.3)*.12);cam.rotation.set(.05+Math.sin(time*.4)*.01,-Math.PI/2+(cam.aspect<1?.12:.3)+Math.sin(a)*.03,0,'YXZ');flash.intensity=0;fill.intensity=.1;M.animate(dt,'stand',0,Math.sin(time*.3)*.3);lamps(dt);visT-=dt;if(visT<0){visT=.3;visible()}view.visible=false;return}
 if(mode=='menu'&&!co())return;
 if(mode=='dead'){deadT+=dt;const k=Math.min(1,deadT/.16);P.y=lerp(P.y,1.5,.15);const a=Math.atan2(-(AI.x-P.x),-(AI.z-P.z));let q=a-P.yaw;q=Math.atan2(Math.sin(q),Math.cos(q));P.yaw+=q*Math.min(1,dt*16);P.pitch=lerp(P.pitch,.04,Math.min(1,dt*14));M.root.visible=true;const dx=-Math.sin(P.yaw),dz=-Math.cos(P.yaw),r=lerp(1.2,.66,k)-Math.max(0,deadT-.5)*.12;AI.x=P.x+dx*r;AI.z=P.z+dz*r;M.root.rotation.y=Math.atan2(-dx,-dz);M.animate(dt,'grab',0);M.root.position.set(AI.x,0,AI.z);M.root.updateMatrixWorld(true);const hp=M.b.head.getWorldPosition(camP);M.root.position.y=P.y-hp.y-.05;M.root.position.x+=(P.x+dx*r-hp.x);M.root.position.z+=(P.z+dz*r-hp.z);P.shake=1.1;setCam(dt);flashT.position.set(M.root.position.x-dx*.1,P.y+.02,M.root.position.z-dz*.1);flash.position.set(cam.position.x+.1,P.y-.02,cam.position.z);flash.intensity=S.flash?26:Math.random()<.82?34:5;lamps(dt);if(deadT>1.35)fadeV=0,fadeTo=0;if(deadT>2.6)afterDeath();return}
 if(mode=='win'){if(G.walk)P.z-=dt*1.2;setCam(dt);lamps(dt);return}
 for(let i=timers.length;i--;)if((timers[i][0]-=dt)<=0){const f=timers.splice(i,1)[0][1];f()}
 G.time+=dt;movePlayer(dt);guest()?AI.mirror(dt):AI.update(dt);if(!live())return;swing(dt);
 for(const d of L.doors)if(Math.abs(d.open-d.target)>.001){const s=d.fast?5.5:d.slow?.45:2;d.open<d.target?L.setDoor(d,Math.min(d.target,d.open+dt*s)):L.setDoor(d,Math.max(d.target,d.open-dt*s))}
 if(faceT>0){faceT-=dt;M.root.position.set(AI.x,0,AI.z);M.root.rotation.y=AI.yaw;M.animate(dt,'grab',0);if(faceT<=0){G.black=1.3;AI.x=AI.keep[0];AI.z=AI.keep[1];AI.path=null;say('It was right there. Was it real?',3)}}
 cur=findTarget();const act=!!cur;$('dot').className=act?'on':'';$('prompt').hidden=!act;if(act){const h=(touch.on?'':`<kbd>E</kbd>`)+cur.label;if(h!=$('prompt').dataset.h){$('prompt').innerHTML=h;$('prompt').dataset.h=h}}$('bUse').classList.toggle('on',act);
 {const hd=!!(cur&&cur.hold&&useHeld);if(hd!=cranking){cranking=hd;snd.crank(hd)}if(hd){holdT+=dt;P.shake=Math.max(P.shake,.12);if(holdT>=cur.hold){holdT=0;cur.use()}}else holdT=Math.max(0,holdT-dt*2)}$('hold').hidden=holdT<=0;$('hold').firstChild.style.width=holdT/(cur&&cur.hold||3)*100+'%';
 // quest timers
 if(G.stage==7){const h=Math.ceil(G.hold);G.hold=guest()?Math.max(.01,G.hold-dt):G.hold-dt;G.exitOpen=clamp(1-G.hold/F.hold,.02,1);if(Math.ceil(G.hold)!=h){showQuest(false);snd.tone({t:.5,f:520,f2:390,g:.07,type:'square'})}if(G.hold<=0)share('open',0,0,0,P)}if(G.stage>=7){L.exitPlane.scale.x=G.stage==8?1:G.exitOpen*.9;if(G.stage==8&&P.z<.95&&Math.abs(P.x-L.exit.x)<1.3&&!(G.ex>time)){G.ex=time+1;did('exit',G.floor);if(mode=='win')return}}
 scares(dt);fearTick(dt);lamps(dt);waterTick(dt);spiderTick(dt);patientTick(dt);glowTick(dt);
 // stamina and fear on screen
 const bu=G.breathUI,sh=bu||P.st<99.5;$('sta').style.opacity=sh?1:.25;$('sta').className=(bu?G.gasp>0:P.out)?'out':'';$('stl').textContent=bu?(G.gasp>0?'Out of air!':touch.on?'Tap Run: hold your breath':'Hold Shift: hold your breath'):P.out?'Out of breath':'Stamina';$('sta').querySelector('i').style.transform=`scaleX(${bu?G.air:P.st/100})`;
 const e=AI.state=='chase'||AI.state=='ghost'||!AI.onMe()?0:AI.alert;$('eye').style.opacity=e>.06?1:0;const o=2+e*14;$('lid').setAttribute('d',`M3 17Q32 ${17-o} 61 17Q32 ${17+o} 3 17Z`);$('iris').setAttribute('r',e*7);
 for(const i of items){const s=i.g.userData.s;s.material.opacity=.25+.25*Math.sin(time*3+i.x);s.scale.setScalar((.22+.08*Math.sin(time*3+i.x))*(i.kind=='weapon'?2.4:i.g.userData.k))}
 setCam(dt);updGuide(dt);visT-=dt;if(visT<0){visT=.08;visible()}}
function scares(dt){const d=AI.state=='off'?99:Math.hypot(AI.x-P.x,AI.z-P.z),ch=AI.state=='chase'&&AI.onMe();
 // heart beats faster as it gets close
 G.near=lerp(G.near||0,ch?1:clamp(1-d/13,0,1)*.7,Math.min(1,dt*2));
 // fear builds in the dark and near the monster, and makes everything worse
 const dark=!(P.light&&G.stage>0&&!(G.fd>0))&&!litAt(P.x,P.z);G.fear=clamp((G.fear||0)+dt*((ch?.25:0)+(d<8?.06:0)+(dark?.035:0)-.02),0,1);G.jolt=Math.max(0,(G.jolt||0)-dt*2.2);G.pan=ch&&d<18;
 if(AI.an=='howl'&&AI.state=='chase'&&AI.howl<1.05&&d<16)P.shake=Math.max(P.shake,(S.soft?.25:.7)*(1-d/18));
 {const e=$('bBack'),o=!(P.run||touch.back);if(e.hidden!=o)e.hidden=o}
 if(ch&&P.run&&!G.lbT&&G.stage>0){G.lbT=1;after(.8,()=>say(touch.on?'Hold Behind to look back while you run.':'Hold C to look back while you run.',3.5))}
 // it is close enough to swipe at your back. It misses, just.
 if(ch&&P.run&&d<3&&(G.sw=(G.sw??.4)-dt)<=0){G.sw=rand(1.1,2);const q=[AI.x,1.5,AI.z];P.ss=Math.random()<.5?-1:1;snd.play('swing',{pos:q,g:1.7,rate:.65,wet:.2,ref:1.6});snd.play('cloth',{g:.7,rate:1.5,at:.08,wet:.1,pan:P.ss*.4});if(Math.random()<.6)snd.play('ratl',{pos:q,g:1.4,rate:1.25,ref:1.6,wet:.2});P.slap=1;P.shake=Math.max(P.shake,S.soft?.25:.55);jolt(S.soft?.15:.35)}
 const rf=P.fk||0;snd.rush(rf*(.2+.14*(P.pk||0)));const hv=Math.max(G.near,G.fear*.75,rf*(.25+.5*(1-P.st/100)),(P.tk||0)*.7);
 if(G.pan&&P.run&&zoneXZ(P.x,P.z)=='.'&&(G.lo=(G.lo??.5)-dt)<=0){G.lo=rand(.32,.6);const[fx,fz]=fwd(),f=L.fixtures.filter(f=>f.type=='tube'&&f.zone=='.'&&f.cur>.05&&!(f.k1>time)&&(f.x-P.x)*fx+(f.z-P.z)*fz<-1&&Math.hypot(f.x-P.x,f.z-P.z)<16).sort((a,b)=>Math.hypot(a.x-AI.x,a.z-AI.z)-Math.hypot(b.x-AI.x,b.z-AI.z))[0]; // the dark comes after you: each lamp goes out as it passes
  if(f){f.k0=time;f.k1=time+rand(3,5);snd.play('clack',{pos:[f.x,2.7,f.z],g:1.2,wet:.5});snd.play('tink',{pos:[f.x,2.7,f.z],g:.7,at:.05,wet:.4})}}
 G.heart-=dt;if(hv>.12&&G.heart<=0){G.heart=lerp(1.15,.42,hv);snd.heart(.3+.7*hv)}if(G.fear>.45&&!ch&&!P.out&&(G.fb=(G.fb||0)-dt)<=0){G.fb=rand(2.4,4.2);snd.breath(.1+.3*(G.fear-.45))}
 if(P.hid&&d<4.5&&(G.sn=(G.sn||1.2)-dt)<=0){G.sn=rand(2.2,3.8);snd.play('ratl',{pos:[AI.x,1.1,AI.z],g:1.1,ref:1.2,wet:.3});P.shake=Math.max(P.shake,.1)} // it is sniffing for you
 {const zn=zoneXZ(P.x,P.z);if(zn!=G.zp){if(G.zp=='.'&&ROOMS[zn]&&!(G.slamT>time)&&calm()&&Math.random()<.35){const dr=L.doors.filter(q=>q.room==zn&&q.target>.5).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];
   if(dr&&Math.hypot(dr.x-P.x,dr.z-P.z)<2.4){G.slamT=time+80;after(.6,()=>{if(Math.hypot(dr.x-P.x,dr.z-P.z)<.9||dr.target<.5)return;dr.target=0;dr.fast=1;dr.slow=0;snd.slam([dr.x,1.2,dr.z],1);P.shake=Math.max(P.shake,.45);jolt(.35);if(net.on){pend['d'+dr.id]=time+1.5;did('door',dr.id,0,1)}})}}G.zp=zn}} // a door slams shut behind you
 // the flashlight battery runs down while the light is on
 {if(P.light&&G.stage>0&&!P.hid)G.bat=Math.max(0,G.bat-dt*DRAIN[G.diff]);if(G.bat<=0&&P.light&&G.stage>0){P.light=false;snd.play('click',{g:.9,wet:.05});if(G.inv.bat>0)after(1.3,()=>useBat(1));else say('The flashlight is dead. I need to find a battery.',4)}
  if(G.bat<20&&G.bat>0&&!G.lowB){G.lowB=1;say(G.inv.bat>0?`Battery low. ${touch.on?'Open the Bag':'Press R'} to put in a new one.`:'Battery low. I need to find batteries.',4.5)}if(G.bat>=20)G.lowB=0;const e=$('batt');e.hidden=G.stage<1;e.firstChild.style.width=G.bat+'%';e.className=G.bat<20?'low':''}
 // hiding: when it is close you have to hold your breath, or it hears you. You run out of air.
 {const h=P.hid,near=!!h&&d<3.4&&M.root.visible&&!/off|flee|stun|feast/.test(AI.state),hold=near&&(keys.ShiftLeft||keys.ShiftRight||touch.run)&&G.air>0&&!(G.gasp>0);
  if(hold)G.air=Math.max(0,G.air-dt/[9,7,5.5][G.diff]);else G.air=Math.min(1,G.air+dt/3.2);if(near&&G.air<=0&&!(G.gasp>0)){G.gasp=1.6;snd.breath(.5)}if(G.gasp>0)G.gasp-=dt;
  if(near&&!h.caught){G.hearT=Math.max(0,(G.hearT||0)+(hold?-dt*.5:dt*(AI.an=='lean'&&d<2.5?2.2:MON[F.mon].dark?.5:.22)));if(G.hearT>1){G.hearT=0;h.caught=true;say('It heard me breathing!',2.2);snd.stinger(S.soft?.2:.5);did('found')}}else if(!near)G.hearT=0;
  if(near&&!G.brTip){G.brTip=1;say(touch.on?'It is close. Tap Run to hold your breath.':'It is close. Hold Shift to hold your breath.',4)}G.breathUI=near}
 if(MON[F.mon].listen&&AI.state=='patrol'&&AI.spd<.05&&d<11&&!G.lsn&&!ch){G.lsn=1;say('It stopped. It is listening. Do not move.',4)}
 // the radio on your belt crackles when the real one is close. It does nothing for the things that are not real.
 {const on=S.radio&&G.stage>=1&&M.root.visible&&!/off|ghost|feast/.test(AI.state)&&faceT<=0,k=on?clamp(1-(d-3.5)/17,0,1):0;G.rad=lerp(G.rad||0,k,Math.min(1,dt*(k>(G.rad||0)?5:2.2)));const r=G.rad;snd.radio(r>.02?.02+r*r*.5*(.75+.25*Math.sin(time*31)*Math.sin(time*7.3)):0);
  if(r>.3&&(G.rq=(G.rq||1)-dt*(1+3*r))<=0){G.rq=rand(.5,1.6);snd.play('squelch',{g:.2+.45*r,wet:.03,vary:.2,pan:.25})}
  if(r>.22&&!G.radTip&&!ch){G.radTip=1;say('The radio is crackling. It does that when the real one is close.',5.5)}
  const n=S.radio&&G.stage>=1?Math.round(r*5):-1;if(n!==G.radN){G.radN=n;const e=$('radio');e.hidden=n<0;e.dataset.n=n}}
 snd.chasing(ch?1:0,.25);if(ch&&(G.dr=(G.dr||0)-dt)<=0){G.dr=.44;snd.play('drum',{g:.45,wet:.25,vary:.03})}
 if((G.rm=(G.rm||0)-dt)<=0){G.rm=.25;const z=zoneXZ(P.x,P.z);let w=0;if(z!='.')for(const q of L.windows)w=Math.max(w,1-Math.hypot(q.x-P.x,q.z-P.z)/7.5);snd.room(z=='.',clamp(w,0,1))}
 if((G.dp=(G.dp||1)-dt)<=0){G.dp=rand(.9,2.6);if(Math.hypot(L.drip[0]-P.x,L.drip[2]-P.z)<17)snd.play('drip',{pos:L.drip,g:.8,wet:.8,vary:.12,ref:1.2})}
 if(P.hid&&d<9&&(G.hb=(G.hb||0)-dt)<=0){G.hb=rand(1.5,2.2);snd.breath(.08+.1*(1-d/9))}
 if((G.th-=dt)<0){G.th=rand(28,60);if(!S.flash)G.bolt=.5;snd.thunder()}if(G.bolt>0){G.bolt-=dt;U.uFlash.value=G.bolt>.38||(G.bolt>.12&&G.bolt<.24)?1:.1}else U.uFlash.value=0;
 // first look at it, right after you leave the first room
 if(!G.glimpse&&G.floor==1&&G.stage==1&&zoneXZ(P.x,P.z)=='.'){G.glimpse=true;G.gl=3.4;M.root.visible=true;const f=L.fixtures.find(f=>f.zone=='.'&&Math.abs(f.x-16.5)<.1&&Math.abs(f.z-7.5)<.1);G.glf=f;f.mode='on';M.root.position.set(16.5,0,7.5);snd.stinger(S.soft?.15:.4)}
 if(G.gl>0){G.gl-=dt;M.root.rotation.y=Math.atan2(P.x-16.5,P.z-7.5);M.animate(dt,'stand',0);if(G.gl<=0||Math.hypot(P.x-16.5,P.z-7.5)<5.5){G.gl=0;if(AI.state=='off')M.root.visible=false;G.glf.mode='off';G.black=1.2;snd.slam([16.5,1,7.5],.6);say('Hello? Is somebody there?',3)}}
 if((G.tray-=dt)<0){G.tray=rand(35,75);if(AI.state!='chase'){const a=rand(0,6.3),q=[P.x+Math.cos(a)*8,1,P.z+Math.sin(a)*8],k=Math.random();if(k<.3){snd.clang(q);P.shake=Math.max(P.shake,.12)}else if(k<.55)snd.play('knock',{pos:q,g:1.3,occ:1,wet:.7});else if(k<.8)snd.play('groan',{pos:q,g:1.4,wet:.9,ref:3});else snd.play('slam',{pos:q,g:.8,occ:1,wet:.9})}}
 if(!net.on&&G.stage>=2&&G.stage<7&&(G.scare-=dt)<0){if(AI.state=='patrol'&&d>16&&!P.hid&&faceT<=0&&AI.tryGhost())G.scare=rand(75,130);else G.scare=2.5}
 const inP=Math.hypot(P.x-L.musicbox.x,P.z-L.musicbox.z)<11;if(inP&&(G.mb=(G.mb||0)-dt)<=0){G.mb=.46;snd.musicbox(G.mi=(G.mi||0)+1,[L.musicbox.x,L.musicbox.y,L.musicbox.z])}
 // lamp buzz
 let bz=0;for(const f of L.fixtures)if(f.type=='tube'&&f.cur>.3)bz=Math.max(bz,(1-Math.hypot(f.x-P.x,f.z-P.z)/4)*(f.mode=='flick'?1.5:.7));snd.set(snd.buzz?.gain,Math.max(0,bz)*.1,.05)}
function afterDeath(){if(net.on){if(net.host)AI.run(9);spawn();mode='play';ui();showQuest(false);fadeV=0;fadeTo=1;say(`I woke up back in ${ROOMS.A.name}. The others need me.`,4);if(!touch.on)lock();return}
 if(G.diff==2&&!G.co){G.over=true;store.set('save',null);$('et').textContent='It got you';$('ep').textContent=`You got as far as floor ${G.floor}: ${qt(G.stage,G.floor)}.`;stats();$('again').textContent='Try again';mode='end';ui('end');return}
 timers.length=0;faceT=0;G.gl=0;AI.reset();if(G.stage>=7){G.stage=F.code?6:4;L.exitPlane.visible=false;powerLamps()}for(const d of L.doors){d.target=0;L.setDoor(d,0)}spawn();if(G.stage>=2)AI.wake();mode='play';ui();showQuest(false);fadeV=0;fadeTo=1;say(`I woke up back in ${ROOMS.A.name}. It put me here.`,4.5);if(!touch.on)lock()}
function setCam(dt){ // hold C (or the Behind button) to look over your shoulder: the head and the light turn, the legs keep going
 const lbw=mode=='play'&&!P.hid&&!FD.ev&&(keys.KeyC||touch.back);P.lb=(P.lb||0)+((lbw?1:0)-(P.lb||0))*Math.min(1,dt*(lbw?9:11));if(P.lb<.001)P.lb=0;P.slap=(P.slap||0)*Math.exp(-dt*5);if(P.lb<.02)P.la=2.8;if(P.lb&&G&&AI.state=='chase'&&M.root.visible){let a=Math.atan2(-(AI.x-P.x),-(AI.z-P.z))-P.yaw;a=((a%6.2832)+6.2832)%6.2832;if(a>1.6&&a<4.6)P.la=lerp(P.la,a,Math.min(1,dt*10))}const Y=P.yaw+P.lb*(P.la||2.8); // the light finds what is after you
 
 let x=P.x,z=P.z,ty=P.out?1.47:1.62;if(P.hid){const k=P.hideT*P.hideT*(3-2*P.hideT);x=lerp(P.hx,P.hidX,k);z=lerp(P.hz,P.hidZ,k);P.y=lerp(P.hy,P.hid.h.y,k);if(k<1){let a=P.yawT-P.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));P.yaw+=a*Math.min(1,dt*9);P.pitch=lerp(P.pitch,.06,Math.min(1,dt*8))}}else if(mode!='dead')P.y=lerp(P.y,ty,Math.min(1,dt*7));
 const v=Math.min(1,(P.v||0)/2.3)*(P.hid?0:1),am=.026,mo=(S.sway?1:.2)*(S.flash?.6:1); // mo = how strong the running camera is
 P.fk=(P.fk||0)+((P.run&&!P.hid?1:0)-(P.fk||0))*Math.min(1,dt*(P.run?7:4.5));P.pk=(P.pk||0)+((G&&G.pan&&P.run?1:0)-(P.pk||0))*Math.min(1,dt*3);P.tk=(P.tk||0)+((P.out&&!P.hid?1:0)-(P.tk||0))*Math.min(1,dt*3);P.ff=(P.ff||0)*Math.exp(-dt*10);P.nod=(P.nod||0)*Math.exp(-dt*4.5);P.kick=(P.kick||0)*Math.exp(-dt*3.5);
 {const w=Math.atan2(Math.sin(P.yaw-(P.ly??P.yaw)),Math.cos(P.yaw-(P.ly??P.yaw)))/Math.max(dt,.001);P.ly=P.yaw;P.lean=(P.lean||0)+(clamp(w*.03,-.075,.075)*P.fk-(P.lean||0))*Math.min(1,dt*6)}
 const fk=P.fk,rk=fk*mo,sb=.5-.5*Math.cos(P.bob*2),pump=Math.cos(P.bob)*fk*(.35+.65*mo);
 const by=lerp(Math.sin(P.bob*2)*am,(sb-.5)*(.03+.014*mo)*(1+.15*P.pk),fk)*v,bx=Math.cos(P.bob)*(.021+.012*fk+.034*rk)*v;P.shake=Math.max(0,P.shake-dt*1.5);const s=P.shake*P.shake*(S.flash?.4:1),n=(a)=>(Math.sin(time*47+a*9)+Math.sin(time*71+a*17))*.5;const br=Math.sin(time*(P.out?6:1.6))*(P.out?.012+.02*mo:.005);
 cam.position.set(x+Math.cos(P.yaw)*bx,P.y+by+br+n(1)*s*.035,z-Math.sin(P.yaw)*bx);cam.rotation.set(P.pitch+n(2)*s*.05-mo*(P.ff*fk*.006+.018*fk+P.nod*Math.sin(Math.min(1,1-P.nod)*Math.PI)*.16+P.tk*(.09-.03*Math.sin(time*6))),Y+n(3)*s*.05+Math.sin(P.bob)*.016*rk,n(4)*s*.05+bx*.12*(1-fk)-Math.cos(P.bob)*.024*rk+P.lean*mo+P.slap*.13*(P.ss||1)*mo+Math.sin(P.lb*Math.PI)*.09*mo-(P.hid?0:(P.vx*Math.cos(P.yaw)-P.vz*Math.sin(P.yaw))*(.006+.006*rk)),'YXZ');{const fv=baseFov+((9+6*P.pk)*fk+4*P.kick*fk)*(S.sway?1:.4)*(cam.aspect<1?.6:1);if(Math.abs(cam.fov-fv)>.04){cam.fov=fv;cam.updateProjectionMatrix()}}
 const on=P.light&&G.stage>0;if(on&&!(P.af=((P.af||0)+1)%3)){ // eyes adjust: the beam dims when it lands on something close
  const ax=-Math.sin(Y),az=-Math.cos(Y);let hd=4.2;if(!los(x,z,x+ax*4.2,z+az*4.2,true)){let lo=0,hi=4.2;for(let i=0;i<5;i++){const m=(lo+hi)/2;los(x,z,x+ax*m,z+az*m,true)?lo=m:hi=m}hd=hi}hd/=Math.max(.3,Math.cos(P.pitch));if(P.pitch<-.25)hd=Math.min(hd,1.5/Math.sin(-P.pitch));if(M.root.visible){const mx=AI.x-x,mz=AI.z-z,md=Math.hypot(mx,mz);if(md<hd&&(mx*ax+mz*az)/md>.75)hd=md}if(SP&&SP.close)hd=Math.min(hd,.3);if(PH&&PH.root.visible){const mx=PH.root.position.x-x,mz=PH.root.position.z-z,md=Math.hypot(mx,mz)||1;if(md<hd&&(mx*ax+mz*az)/md>.75)hd=md}if(PT&&PT.up.visible){const mx=PT.x-x,mz=PT.z-z,md=Math.hypot(mx,mz)||1;if(md<hd&&(mx*ax+mz*az)/md>.8)hd=md}if(BS&&BS.root.visible)hd=Math.min(hd,Math.max(.3,Math.hypot(BS.root.position.x-x,BS.root.position.z-z)*.7));for(const q of FR.values())if(!q.hidden){const mx=q.sx-x,mz=q.sz-z,md=Math.hypot(mx,mz)||1;if(md<hd&&(mx*ax+mz*az)/md>.8)hd=md}P.at=clamp((hd/3)**1.3,.05,1)}P.ad=lerp(P.ad??1,P.at??1,Math.min(1,dt*(BS&&BS.root.visible?16:5)));
 if(mode!='dead')flash.intensity=lerp(flash.intensity,on&&!(G.fd>0)?62*batK()*P.ad*(G.fl>0?(Math.random()<.5?0:.6):1)*(AI.state!='off'&&!S.flash&&M.root.visible&&Math.hypot(AI.x-P.x,AI.z-P.z)<6&&Math.sin(time*33)*Math.sin(time*13)>.35?.25:1):0,Math.min(1,dt*30));if(G.fl>0)G.fl-=dt;if(G.fd>0&&(G.fd-=dt)<=0){G.fl=.7;snd.play('click',{g:.9,wet:.05})}
 const cy=Math.cos(Y),sy=Math.sin(Y),cp=Math.cos(P.pitch),sp=Math.sin(P.pitch);const lag=flash.userData;lag.y=lag.y===undefined?Y:lag.y+Math.atan2(Math.sin(Y-lag.y),Math.cos(Y-lag.y))*Math.min(1,dt*12);lag.p=lag.p===undefined?P.pitch:lerp(lag.p,P.pitch,Math.min(1,dt*12));
 flash.position.set(cam.position.x+cy*.16-sy*.06,cam.position.y-.15,cam.position.z-sy*.16-cy*.06);{const ry=lag.y+pump*.15,rp=lag.p-fk*.05+(sb-.5)*.05*fk*(.35+.65*mo);flashT.position.set(flash.position.x-Math.sin(ry)*Math.cos(rp)*5-cy*.1,flash.position.y+Math.sin(rp)*5+.1+by*2,flash.position.z-Math.cos(ry)*Math.cos(rp)*5+sy*.1)}fill.position.copy(cam.position);fill.intensity=(P.hid?.5:.23)*(S.bri*.8);
 view.visible=on&&!P.hid&&mode=='play';{const ly=clamp(Math.atan2(Math.sin(Y-lag.y),Math.cos(Y-lag.y)),-.4,.4),lp=clamp(P.pitch-lag.p,-.4,.4),nar=cam.aspect<1?.115:.215;let lv=.12;for(const f of L.fixtures)if(f.type=='tube'&&f.cur>.05){const q=Math.hypot(f.x-P.x,f.z-P.z);if(q<5)lv+=f.cur*.5*(1-q/5)}viewU.value=lerp(viewU.value,lv,.2);view.position.set(nar-.03+bx*.3-ly*.05-Math.abs(pump)*.02,-.19+by*.35+pump*.035,-.25+pump*.06);view.rotation.set(pump*.12,Math.PI/2+.1-ly*.4+pump*.16,-lp*.4+.05+pump*.2)};poseW(dt,bx-pump*.12,by-pump*.13);{const a=armL,k=fk*(1-P.lb);a.visible=k>.04&&!G.wp&&!P.hid&&mode=='play';if(a.visible){const n=cam.aspect<1?.55:1;a.position.set((-.27+Math.abs(pump)*.05)*n+bx*.3,-.33-(1-k)*.35-pump*.1+by*.3,-.4+pump*.13);a.rotation.set(.5-pump*.55,-.35,.12)}}snd.listen(x,P.y,z,Y)}
function render(dt){const u=post.u;u.time.value=time;u.fade.value=mode=='menu'?1:fadeV;u.gain.value=S.bri;const near=G?G.near||0:0;u.fear.value=mode=='dead'?1:mode=='title'?.1:Math.max(near*.85,G?(G.fear||0)*.6:0);u.shake.value=S.flash?0:mode=='dead'?1:Math.max(near>.75?near*.4:G&&G.black>1.2?.5:0,G?G.jolt||0:0);u.tired.value=mode=='title'?0:Math.max(clamp(1-P.st/45,0,1),(P.pk||0)*(P.fk||0)*.6);u.slat.value=P.hid&&P.hid.h.kind=='locker'&&mode!='title'?P.hideT:0;u.red.value=mode=='dead'?.25:0;dust.position.set(Math.round(cam.position.x/6)*6,0,Math.round(cam.position.z/6)*6);dust.material.uniforms.t.value=time;dust.material.uniforms.fp.value.copy(flash.position);dust.material.uniforms.fd.value.copy(flashT.position).sub(flash.position).normalize();dust.material.uniforms.fi.value=flash.intensity/62;if(M.root.visible){const hp=M.b.head.getWorldPosition(camP),fp=flash.position,fx=flashT.position.x-fp.x,fy=flashT.position.y-fp.y,fz=flashT.position.z-fp.z,dx=hp.x-fp.x,dy=hp.y-fp.y,dz=hp.z-fp.z,d=Math.hypot(dx,dy,dz)||1;M.eyes(Math.max(.05,flash.intensity>1?clamp(((dx*fx+dy*fy+dz*fz)/(d*(Math.hypot(fx,fy,fz)||1))-.82)/.14,0,1)*clamp(1.5-d/12,0,1):0))}
 R.shadowMap.needsUpdate=flash.intensity>.02;post.render(scene,cam)}
let armL,dust,viewU={value:.1},wview=null;const vmMat=c=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(...c)},l:viewU},vertexShader:'varying vec3 n,p;void main(){n=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);p=v.xyz;gl_Position=projectionMatrix*v;}',fragmentShader:'uniform vec3 c;uniform float l;varying vec3 n,p;void main(){vec3 m=normalize(n);if(!gl_FrontFacing)m=-m;vec3 v=normalize(-p);float d=max(dot(m,normalize(vec3(-.35,.8,.45))),0.),e=max(dot(m,v),0.);vec3 h=normalize(v+normalize(vec3(-.3,.9,.2)));gl_FragColor=vec4(c.r>1.?c*(.3+.7*e*e):c*(.3+d*1.7)*l+vec3(.9)*pow(max(dot(m,h),0.),70.)*l*.5+vec3(.25,.3,.36)*pow(1.-e,3.)*l*.3,1.);}'});
// build one floor of the hospital (and throw the old one away)
function loadFloor(n,first){if(L){for(const i of items)scene.remove(i.g);items.length=0;L.dispose()}setFloor(n);curFloor=n;F=FLOORS[n];L=buildLevel(scene,T,!coarse);buildNav();PT=null;if(L.patient){PT=new Patient(L.group);PT.put(L.patient.x,L.patient.z,L.patient.ry)}L.drip=[ROOMS.I.X+2.3,.9,ROOMS.I.Z+.4];scene.fog.color.set(F.look.fog);U.uAmb.value.setRGB(...F.look.amb).multiplyScalar(.8);buildTargets();GD.pts=null;visT=0;if(!first){if(M)scene.remove(M.root);M=MONS[F.mon]||(MONS[F.mon]=new Monster(BYTES[F.mon],T,L.glow,F.mon,MON[F.mon].size));scene.add(M.root);M.root.visible=false;dress()}}
function dress(){for(const s of L.screens){s.c=document.createElement('canvas');s.c.width=256;s.c.height=192;s.t=new THREE.CanvasTexture(s.c);s.t.colorSpace=THREE.SRGBColorSpace;s.m=new THREE.MeshBasicMaterial({map:s.t});const m=new THREE.Mesh(new THREE.PlaneGeometry(.54,.4),s.m);m.position.set(s.x,s.y,s.z);L.chunks.E.add(m)}
 const lad=F.exit=='ladder',p=L.exitPlane=new THREE.Mesh(new THREE.PlaneGeometry(lad?1.2:2.36,lad?1.1:2.14),new THREE.MeshBasicMaterial({color:new THREE.Color(...F.look.glow),side:THREE.DoubleSide}));if(lad){p.rotation.x=Math.PI/2;p.position.set(L.exit.x,CEIL-.07,.65)}else p.position.set(L.exit.x,1.09,.2);p.visible=false;L.chunks.C.add(p)}
async function boot(){const bar=async p=>{$('lb').style.width=p*100+'%';await new Promise(r=>setTimeout(r,16))};await bar(.05);
 try{R=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'})}catch{$('lt').textContent='This device cannot show 3D games. Try another browser or a newer phone.';return}
 R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;await document.fonts?.load?.('800 40px "Barlow Condensed"').catch(()=>{});
 T=await makeTextures(hiTex&&!coarse,Math.min(coarse?4:8,R.capabilities.getMaxAnisotropy()),p=>bar(.05+p*.6));
 scene=new THREE.Scene();scene.background=new THREE.Color('#020304');scene.fog=new THREE.FogExp2('#05080a',.05);cam=new THREE.PerspectiveCamera(70,1,.04,60);scene.add(cam);loadFloor(1,1);await bar(.7);await snd.prep(p=>bar(.7+p*.2));
 flash=new THREE.SpotLight('#fff1d8',0,30,.58,.55,1.3);flash.castShadow=true;flash.shadow.mapSize.setScalar(1024);flash.shadow.camera.near=.12;flash.shadow.camera.far=22;flash.shadow.bias=-.0006;flash.shadow.normalBias=.02;flash.shadow.radius=3;flash.map=cookieTexture();flashT=flash.target;scene.add(flash,flashT);fill=new THREE.PointLight('#8fa8b8',.3,6,1.5);scene.add(fill);
 view=torchModel();view.traverse(o=>{if(o.isMesh)o.material=vmMat(o.userData.c)});
 {const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.strokeStyle='#fff';g.lineCap=g.lineJoin='round';g.lineWidth=9;g.beginPath();g.moveTo(11,36);g.lineTo(32,13);g.lineTo(53,36);g.stroke();g.globalAlpha=.5;g.lineWidth=7;g.beginPath();g.moveTo(17,55);g.lineTo(32,39);g.lineTo(47,55);g.stroke();
  chev=new THREE.InstancedMesh(new THREE.PlaneGeometry(.5,.5).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),9);chev.frustumCulled=false;chev.renderOrder=4;for(let i=0;i<9;i++){chev.setMatrixAt(i,cm);chev.setColorAt(i,cc.setRGB(0,0,0))}chev.visible=false;scene.add(chev);
  mark=new THREE.Sprite(new THREE.SpriteMaterial({map:L.glow,color:'#9fe6ff',transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));mark.visible=false;scene.add(mark)}
 cam.add(view);view.visible=false;
 { // your left arm, pumping as you run: jacket sleeve, cuff, fist
  const V=(x,y,z)=>new THREE.Vector3(x,y,z),sl=kit(),sk=kit();sl.limb(V(-.03,-.3,.2),V(-.01,-.07,.05),.075,.056,[1,1,1],12).limb(V(-.01,-.075,.053),V(-.006,-.045,.036),.06,.058,[1,1,1],12);
  sk.limb(V(-.006,-.05,.036),V(0,0,0),.032,.034,[1,1,1],10).ball(V(0,.03,-.015),V(.043,.044,.038),[1,1,1],14);for(let i=0;i<4;i++)sk.ball(V(-.031+i*.0205,.054-Math.abs(i-1.4)*.004,-.034),V(.0125,.017,.02),[1,1,1],10);sk.limb(V(.042,.015,-.015),V(.018,.045,-.058),.014,.012,[1,1,1],7);
  armL=new THREE.Group();armL.add(new THREE.Mesh(sl.geo(),vmMat([.055,.07,.065])),new THREE.Mesh(sk.geo(),vmMat([.075,.06,.048])));armL.visible=false;cam.add(armL)}
 M=MONS[0]=new Monster(BYTES[0],T,L.glow,0,1);scene.add(M.root);dress();SP=new Spiders(scene);SP.mesh.visible=false;BS=new BigSpider(scene,L.glow);for(let i=0;i<2;i++){const l=new THREE.PointLight('#4dff86',0,7.5,1.6);l.visible=false;scene.add(l);GLL.push(l)}
 {const n=700,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=rand(-9,9);p[i*3+1]=rand(.05,2.8);p[i*3+2]=rand(-9,9)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));dust=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},fp:{value:new THREE.Vector3()},fd:{value:new THREE.Vector3(0,0,1)},fi:{value:0}},vertexShader:'uniform float t,fi;uniform vec3 fp,fd;varying float a;void main(){vec3 q=position+.25*vec3(sin(t*.31+position.y*5.),sin(t*.23+position.x*3.),cos(t*.27+position.z*4.));vec4 w=modelMatrix*vec4(q,1.);vec3 d=w.xyz-fp;float l=length(d);a=fi*smoothstep(.86,.97,dot(d/l,fd))*smoothstep(7.5,1.,l)*smoothstep(.25,.9,l);vec4 v=viewMatrix*w;gl_PointSize=clamp(9./-v.z,1.,5.);gl_Position=projectionMatrix*v;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.94,.8)*a*.34*smoothstep(.5,.1,d),1.);}'}));dust.frustumCulled=false;scene.add(dust)}
 post=new Post(R);applyQ();wire();toTitle();await bar(.94);
 // draw everything once now, so nothing has to load in the middle of a chase
 {for(const id in ROOMS)L.chunks[id].visible=true;chev.count=9;chev.visible=mark.visible=view.visible=true;step(.016);const wc=new THREE.PerspectiveCamera(70,1.4,1,200),wt=new THREE.WebGLRenderTarget(96,64);wc.position.set(22.5,58,16.5);wc.lookAt(22.5,0,16.5);scene.add(wc);R.shadowMap.needsUpdate=true;R.setRenderTarget(wt);R.render(scene,wc);scene.remove(wc);wt.dispose();BS.root.visible=true;R.compile(scene,cam);render(.016);BS.hide();if(R.extensions.has('KHR_parallel_shader_compile'))try{GLL[0].visible=true;R.compileAsync(scene,cam).catch(()=>0);GLL[1].visible=true;R.compileAsync(scene,cam).catch(()=>0)}catch(e){}GLL[0].visible=GLL[1].visible=false;chev.visible=mark.visible=view.visible=false}
 await bar(1);last=performance.now();$('load').hidden=true;requestAnimationFrame(frame);
 window.__hw={get G(){return G},net,FR,get CR(){return CR},did,share,die,findTarget,P,AI,get L(){return L},get M(){return M},get F(){return F},items,cam,keys,S,start,step,render,setStage,take,useDoor,hide,unhide,powerOn,padKey,findPath,los,targets,flash,snd,attack,WPN,GD,goal,applyQ,friends,get SP(){return SP},FD,FEARS,fearGo,fearStop,get PH(){return PH},get BS(){return BS},HIS,get PT(){return PT},patientTick,get TRL(){return TRL},trailNew,LOOT,GLOW,useBat,useGlow,useNoise,bag,ending,win,zoneXZ,ROOMS,safeOn,inSafe,weaponModel,wearView,wearStd,get mode(){return mode},setMode:m=>{mode=m;ui()},snap,blocked,U,scene,post,R}}
boot().catch(e=>{console.error(e);$('lt').textContent='The game could not load. Reload the page to try again.';toast('Loading failed. Reload the page.')});
