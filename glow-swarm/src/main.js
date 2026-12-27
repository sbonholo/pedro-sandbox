import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const $=id=>document.getElementById(id);
const toast=m=>{const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,4000)};
addEventListener('error',()=>toast('Oops, something broke. Reload the page to keep playing.'));
let save={best:0,coins:0,up:{power:0,hp:0,speed:0,magnet:0},mute:false};
try{const s=JSON.parse(localStorage.getItem('glowswarm'));if(s)save={...save,...s,up:{...save.up,...s.up}}}catch{}
const persist=()=>{try{localStorage.setItem('glowswarm',JSON.stringify(save))}catch{}};

/* ---------- audio ---------- */
let ac;
function tone(f,d=.08,type='square',v=.04,slide=0){
  if(save.mute||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
  o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d);
}

/* ---------- scene ---------- */
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}
catch(e){toast('This device cannot show 3D graphics. Try another browser.');throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x070518);scene.fog=new THREE.Fog(0x070518,34,70);
const cam=new THREE.PerspectiveCamera(50,1,.1,200);
const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,cam));
const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.85,.55,.62);
composer.addPass(bloom);composer.addPass(new OutputPass());
let camDist=1;
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);composer.setSize(w,h);cam.aspect=w/h;camDist=w<h?1.12:.95;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
scene.add(new THREE.HemisphereLight(0x8fa8ff,0x1a0830,1.3));
const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(5,12,7);scene.add(sun);

/* floor: endless neon grid */
const floorMat=new THREE.ShaderMaterial({uniforms:{t:{value:0},p:{value:new THREE.Vector2()}},
vertexShader:`varying vec2 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xz;gl_Position=projectionMatrix*viewMatrix*q;}`,
fragmentShader:`uniform float t;uniform vec2 p;varying vec2 w;
float grid(vec2 v,float s){vec2 g=abs(fract(v/s-.5)-.5)/fwidth(v/s);return 1.-min(min(g.x,g.y),1.);}
void main(){float d=length(w-p);vec3 c=vec3(.012,.008,.045);
float pulse=.5+.5*sin(length(w)*.35-t*2.);
c+=vec3(.10,.07,.34)*grid(w,3.)*(.5+pulse*.5);c+=vec3(.0,.22,.30)*grid(w,12.);
c+=vec3(.0,.10,.14)*exp(-d*d*.03);c*=smoothstep(55.,14.,d);gl_FragColor=vec4(c,1.);}`});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(160,160).rotateX(-Math.PI/2),floorMat);scene.add(floor);
/* floating motes */
const mg=new THREE.BufferGeometry(),mp=new Float32Array(600*3);
for(let i=0;i<600;i++){mp[i*3]=(Math.random()-.5)*70;mp[i*3+1]=Math.random()*9;mp[i*3+2]=(Math.random()-.5)*70}
mg.setAttribute('position',new THREE.BufferAttribute(mp,3));
const motes=new THREE.Points(mg,new THREE.PointsMaterial({color:0x8f8cff,size:.09,transparent:true,opacity:.8}));scene.add(motes);

/* hero */
const hero=new THREE.Group();hero.scale.setScalar(1.2);scene.add(hero);
const heroBody=new THREE.Mesh(new THREE.IcosahedronGeometry(.7,1),new THREE.MeshStandardMaterial({color:0x22d8ee,emissive:0x05506a,roughness:.25,metalness:.3,flatShading:true}));
heroBody.position.y=.9;hero.add(heroBody);
const eyeM=new THREE.MeshBasicMaterial({color:0x05030f}),eyeW=new THREE.MeshBasicMaterial({color:0xffffff});
const face=new THREE.Group();face.position.y=1;hero.add(face);
for(const x of[-.24,.24]){const e=new THREE.Mesh(new THREE.SphereGeometry(.16,12,12),eyeM);e.position.set(x,0,.66);face.add(e);
const s=new THREE.Mesh(new THREE.SphereGeometry(.05,8,8),eyeW);s.position.set(x+.05,.06,.8);face.add(s)}
const ring=new THREE.Mesh(new THREE.TorusGeometry(1.15,.05,8,48).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:0x35f2ff}));ring.position.y=.12;hero.add(ring);

/* instanced pools */
function pool(geo,mat,max){const m=new THREE.InstancedMesh(geo,mat,max);m.frustumCulled=false;m.count=0;
for(let i=0;i<max;i++)m.setColorAt(i,new THREE.Color(1,1,1));scene.add(m);return m}
const std=()=>new THREE.MeshStandardMaterial({roughness:.35,metalness:.2,flatShading:true,emissive:0x222222});
const KINDS=[
 {geo:new THREE.OctahedronGeometry(.62),col:0xff2f7d,hp:1,sp:3,r:.55,xp:1,dmg:6},
 {geo:new THREE.ConeGeometry(.5,1.2,5).rotateX(Math.PI/2),col:0xffa31a,hp:2,sp:4.6,r:.45,xp:1,dmg:6},
 {geo:new THREE.DodecahedronGeometry(1),col:0x9d4bff,hp:11,sp:2,r:.95,xp:4,dmg:16},
 {geo:new THREE.TorusKnotGeometry(1.5,.5,64,8),col:0xff3030,hp:120,sp:2.3,r:2,xp:30,dmg:28}];
const emats=KINDS.map(k=>{const m=std();m.emissive.set(k.col).multiplyScalar(.28);return m});
const epools=KINDS.map((k,i)=>pool(k.geo,emats[i],i==3?12:300));
const bullets=pool(new THREE.SphereGeometry(.2,8,8),new THREE.MeshBasicMaterial(),400);
const gems=pool(new THREE.OctahedronGeometry(.28),new THREE.MeshBasicMaterial(),500);
const sparks=pool(new THREE.BoxGeometry(.18,.18,.18),new THREE.MeshBasicMaterial(),700);
const blades=pool(new THREE.ConeGeometry(.28,1.3,4).rotateX(Math.PI/2),new THREE.MeshBasicMaterial(),10);
const bolts=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xbfe9ff}));bolts.frustumCulled=false;scene.add(bolts);
const shock=new THREE.Mesh(new THREE.RingGeometry(.9,1,64).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffe27a,transparent:true,side:THREE.DoubleSide}));shock.position.y=.2;shock.visible=false;scene.add(shock);

/* ---------- state ---------- */
let G,state='menu';
const P=hero.position;
function reset(){
 const u=save.up;
 G={t:0,hp:100+u.hp*20,max:100+u.hp*20,spd:8+u.speed*.6,magnet:3.2+u.magnet,dmg:1+u.power*.2,rate:.42,shots:1,pierce:0,blades:0,bolt:0,nova:0,
 e:[],b:[],g:[],s:[],kills:0,lvl:1,xp:0,need:5,fire:0,spawn:0,boltT:0,novaT:0,boss:45,combo:0,comboT:0,inv:0,shake:0,boltLife:0,shockT:0,lv:{}};
 P.set(0,0,0);bolts.visible=false;shock.visible=false;
}
function burst(x,z,col,n){for(let i=0;i<n&&G.s.length<700;i++){const a=Math.random()*6.28,v=3+Math.random()*9;
G.s.push({x,y:.8,z,vx:Math.cos(a)*v,vy:2+Math.random()*6,vz:Math.sin(a)*v,l:.5+Math.random()*.3,c:col})}}
function spawn(kind,boss){
 if(G.e.length>260&&!boss)return;
 const a=Math.random()*6.28,d=24+Math.random()*6,k=KINDS[kind],m=1+G.t/55+(G.t/130)**2;
 G.e.push({k:kind,x:P.x+Math.cos(a)*d,z:P.z+Math.sin(a)*d,hp:k.hp*m*(boss?1+G.t/90:1),hit:0,rot:Math.random()*6,dead:false,bt:0});
}
function hurtEnemy(e,d){
 if(e.dead)return;e.hp-=d;e.hit=.1;
 if(e.hp>0)return;
 e.dead=true;const k=KINDS[e.k];G.kills++;G.combo++;G.comboT=2;
 burst(e.x,e.z,k.col,e.k==3?90:e.k==2?20:9);
 tone(180+Math.min(G.combo,30)*22,.07,'triangle',.05,120);
 if(e.k==3){G.shake=1;tone(90,.6,'sawtooth',.12,-60);banner('BOSS DOWN')}
 else if(G.combo%25==0){banner(G.combo+' COMBO');tone(660,.25,'square',.05,660)}
 const n=e.k==3?18:1;
 for(let i=0;i<n;i++){if(G.g.length>=480){G.g[0].v+=k.xp;break}
  G.g.push({x:e.x+(n>1?Math.random()*5-2.5:0),z:e.z+(n>1?Math.random()*5-2.5:0),v:e.k==3?3:k.xp,pull:false,heal:e.k==2&&Math.random()<.25})}
}
function banner(t){const b=$('banner');b.textContent=t;b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}

/* ---------- powers ---------- */
const POWERS=[
 {id:'multi',n:'Twin shot',d:'One more shot every volley',max:6,f:()=>G.shots++},
 {id:'rate',n:'Rapid fire',d:'Shoot 18% faster',max:6,f:()=>G.rate*=.82},
 {id:'dmg',n:'Heavy hits',d:'+40% damage',max:8,f:()=>G.dmg*=1.4},
 {id:'blade',n:'Orbit blades',d:'A spinning blade guards you',max:6,f:()=>G.blades++},
 {id:'bolt',n:'Chain lightning',d:'Zaps a chain of monsters',max:6,f:()=>G.bolt++},
 {id:'nova',n:'Nova blast',d:'A shockwave clears space',max:5,f:()=>G.nova++},
 {id:'pierce',n:'Pierce',d:'Shots go through 1 more',max:4,f:()=>G.pierce++},
 {id:'spd',n:'Zoom',d:'Move 12% faster',max:4,f:()=>G.spd*=1.12},
 {id:'mag',n:'Big magnet',d:'Grab gems from farther',max:4,f:()=>G.magnet*=1.4},
 {id:'heal',n:'Full heal',d:'Restore health and +15 max',max:99,f:()=>{G.max+=15;G.hp=G.max}}];
function levelUp(){
 state='level';tone(440,.3,'square',.06,880);
 const open=POWERS.filter(p=>(G.lv[p.id]||0)<p.max).sort(()=>Math.random()-.5).slice(0,3);
 const box=$('cards');box.replaceChildren();
 for(const p of open){const b=document.createElement('button');b.className='card';
  b.innerHTML=`<b>${p.n}</b><span>${p.d}</span><i>${G.lv[p.id]?'Level '+(G.lv[p.id]+1):'New'}</i>`;
  b.onclick=()=>{if(state!=='level')return;G.lv[p.id]=(G.lv[p.id]||0)+1;p.f();$('level').hidden=true;stick.on=false;state='play';G.inv=.8;tone(880,.1)};
  box.append(b)}
 $('level').hidden=false;
}

/* ---------- input ---------- */
const stick={on:false,id:0,x:0,y:0,dx:0,dy:0},keys={};
const cv=$('c');
cv.addEventListener('pointerdown',e=>{if(state!=='play')return;Object.assign(stick,{on:true,id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0})});
addEventListener('pointermove',e=>{if(!stick.on||e.pointerId!==stick.id)return;
 let dx=e.clientX-stick.x,dy=e.clientY-stick.y;const l=Math.hypot(dx,dy),R=55;
 if(l>R){stick.x+=dx*(1-R/l);stick.y+=dy*(1-R/l);dx*=R/l;dy*=R/l}stick.dx=dx/R;stick.dy=dy/R});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId===stick.id)stick.on=false});
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=1;if(e.key==='Escape'&&state==='play')pause()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;stick.on=false});
function pause(){state='pause';stick.on=false;$('pause').hidden=false}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state==='play')pause();ac?.suspend()}else ac?.resume()});

/* ---------- update ---------- */
function update(dt){
 G.t+=dt;G.inv-=dt;G.comboT-=dt;if(G.comboT<=0)G.combo=0;
 let mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),mz=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
 if(stick.on){mx=stick.dx;mz=stick.dy}
 const ml=Math.hypot(mx,mz);if(ml>1){mx/=ml;mz/=ml}
 P.x+=mx*G.spd*dt;P.z+=mz*G.spd*dt;
 if(ml>.1){face.rotation.y=Math.atan2(mx,mz);heroBody.rotation.x+=mz*dt*6;heroBody.rotation.z-=mx*dt*6}
 G.spawn-=dt;
 if(G.spawn<=0){G.spawn=Math.max(.13,.8-G.t*.006);
  const n=1+Math.floor(G.t/50);for(let i=0;i<n;i++){const r=Math.random();spawn(G.t>40&&r<.12?2:G.t>20&&r<.38?1:0)}}
 G.boss-=dt;if(G.boss<=0){G.boss=60;spawn(3,true);banner('BOSS!');tone(110,.8,'sawtooth',.1,-50)}
 /* shooting */
 G.fire-=dt;
 if(G.fire<=0&&G.e.length){let t,bd=18*18;for(const e of G.e){const d=(e.x-P.x)**2+(e.z-P.z)**2;if(d<bd){bd=d;t=e}}
  if(t){G.fire=G.rate;const a=Math.atan2(t.z-P.z,t.x-P.x);face.rotation.y=Math.PI/2-a;
   for(let i=0;i<G.shots;i++){const s=a+(i-(G.shots-1)/2)*.16;G.b.push({x:P.x,z:P.z,vx:Math.cos(s)*24,vz:Math.sin(s)*24,l:.9,p:G.pierce,hit:new Set()})}
   tone(720,.04,'square',.012,-300)}}
 /* enemies */
 for(const e of G.e){const k=KINDS[e.k],dx=P.x-e.x,dz=P.z-e.z,d=Math.hypot(dx,dz)||1;
  const sp=k.sp*(1+Math.min(G.t/300,.5));e.x+=dx/d*sp*dt;e.z+=dz/d*sp*dt;e.hit-=dt;e.rot+=dt*3;e.bt-=dt;e.a=Math.atan2(dx,dz);
  if(d>45){e.x=P.x+dx/d*26;e.z=P.z+dz/d*26}
  if(d<k.r+.6&&G.inv<=0){G.hp-=k.dmg;G.inv=.6;G.shake=.5;G.combo=0;burst(P.x,P.z,0x35f2ff,14);tone(120,.2,'sawtooth',.1,-70);navigator.vibrate?.(40);
   $('flash').classList.remove('go');void $('flash').offsetWidth;$('flash').classList.add('go')}}
 /* separation */
 const cells=new Map();
 for(const e of G.e){const key=(Math.floor(e.x/1.4)*73856093)^(Math.floor(e.z/1.4)*19349663);const o=cells.get(key);
  if(o){const dx=e.x-o.x||.01,dz=e.z-o.z,d=Math.hypot(dx,dz),min=KINDS[e.k].r+KINDS[o.k].r;if(d<min){const q=(min-d)/d*.4;e.x+=dx*q;e.z+=dz*q;o.x-=dx*q;o.z-=dz*q}}
  cells.set(key,e)}
 /* bullets */
 for(const b of G.b){b.x+=b.vx*dt;b.z+=b.vz*dt;b.l-=dt;
  for(const e of G.e){if(e.dead||b.hit.has(e))continue;const r=KINDS[e.k].r+.25;
   if((e.x-b.x)**2+(e.z-b.z)**2<r*r){b.hit.add(e);hurtEnemy(e,G.dmg);burst(b.x,b.z,0xfff2a8,2);if(b.p--<=0){b.l=0;break}}}}
 G.b=G.b.filter(b=>b.l>0);
 /* blades */
 for(let i=0;i<G.blades;i++){const a=G.t*3.4+i*6.283/G.blades,x=P.x+Math.cos(a)*3,z=P.z+Math.sin(a)*3;
  for(const e of G.e){const r=KINDS[e.k].r+.6;if(!e.dead&&e.bt<=0&&(e.x-x)**2+(e.z-z)**2<r*r){e.bt=.3;hurtEnemy(e,G.dmg*1.6)}}}
 /* lightning */
 if(G.bolt){G.boltT-=dt;if(G.boltT<=0&&G.e.length){G.boltT=1.7;let from={x:P.x,z:P.z};const used=new Set(),pts=[];
   for(let n=0;n<2+G.bolt*2;n++){let t,bd=n?64:196;for(const e of G.e){if(e.dead||used.has(e))continue;const d=(e.x-from.x)**2+(e.z-from.z)**2;if(d<bd){bd=d;t=e}}
    if(!t)break;used.add(t);const mx2=(from.x+t.x)/2+Math.random()-.5,mz2=(from.z+t.z)/2+Math.random()-.5;
    pts.push(from.x,.9,from.z,mx2,1.6,mz2,mx2,1.6,mz2,t.x,.9,t.z);hurtEnemy(t,G.dmg*2);from=t}
   if(pts.length){bolts.geometry.dispose();bolts.geometry=new THREE.BufferGeometry();bolts.geometry.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));bolts.visible=true;G.boltLife=.15;tone(1400,.12,'sawtooth',.025,-1100)}}}
 if((G.boltLife-=dt)<=0)bolts.visible=false;
 /* nova */
 if(G.nova){G.novaT-=dt;if(G.novaT<=0){G.novaT=5.5-G.nova*.5;G.shockT=.4;const R=5+G.nova;
   for(const e of G.e){const dx=e.x-P.x,dz=e.z-P.z,d=Math.hypot(dx,dz)||1;if(d<R){hurtEnemy(e,G.dmg*(2+G.nova));e.x+=dx/d*2;e.z+=dz/d*2}}
   shock.userData.R=R;tone(200,.35,'sine',.12,-150)}}
 if(G.shockT>0){G.shockT-=dt;const q=1-Math.max(0,G.shockT)/.4;shock.visible=true;shock.position.set(P.x,.2,P.z);shock.scale.setScalar(.5+q*shock.userData.R);shock.material.opacity=1-q}else shock.visible=false;
 G.e=G.e.filter(e=>!e.dead);
 /* gems */
 for(const g of G.g){const dx=P.x-g.x,dz=P.z-g.z,d=Math.hypot(dx,dz)||1;if(d<G.magnet)g.pull=true;
  if(g.pull){const s=Math.min(d,(G.spd+10)*dt);g.x+=dx/d*s;g.z+=dz/d*s}
  if(d<.9){g.got=true;G.xp+=g.v;if(g.heal)G.hp=Math.min(G.max,G.hp+15);tone(900+G.xp/G.need*700,.05,'sine',.03,200)}}
 G.g=G.g.filter(g=>!g.got);
 for(const s of G.s){s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.vy-=20*dt;if(s.y<.1){s.y=.1;s.vy*=-.4;s.vx*=.8;s.vz*=.8}s.l-=dt}
 G.s=G.s.filter(s=>s.l>0);
 if(G.hp<=0)return die();
 if(G.xp>=G.need){G.xp-=G.need;G.lvl++;G.need=Math.floor(G.need*1.22+3);levelUp()}
}

/* ---------- draw ---------- */
const o=new THREE.Object3D(),col=new THREE.Color();
function put(m,i,x,y,z,rx,ry,s,c){o.position.set(x,y,z);o.rotation.set(rx,ry,0);o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(i,o.matrix);col.set(c);m.setColorAt(i,col)}
function done(m,n){m.count=n;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
let clock=0;
function draw(dt){
 clock+=dt;floorMat.uniforms.t.value=clock;floorMat.uniforms.p.value.set(P.x,P.z);
 floor.position.set(P.x,0,P.z);
 motes.position.set(Math.round(P.x/70)*70,0,Math.round(P.z/70)*70);
 heroBody.position.y=.9+Math.sin(clock*5)*.1;ring.scale.setScalar(1+Math.sin(clock*4)*.05);
 hero.visible=!(state==='play'&&G.inv>0&&Math.floor(clock*16)%2);
 const n=[0,0,0,0];
 for(const e of G.e){const k=e.k,i=n[k]++;if(i>=epools[k].instanceMatrix.count){n[k]--;continue}
  const y=(k==3?2.4:k==2?1.1:.75)+Math.sin(e.rot*2)*.12;
  put(epools[k],i,e.x,y,e.z,k==1?0:e.rot*.6,k==1?e.a:e.rot,e.hit>0?1.25:1,e.hit>0?0xffffff:KINDS[k].col)}
 epools.forEach((m,k)=>done(m,n[k]));
 let i=0;for(const b of G.b){if(i>=400)break;put(bullets,i++,b.x,.9,b.z,0,0,1,0xffee88)}done(bullets,i);
 i=0;for(const g of G.g){put(gems,i++,g.x,.55+Math.sin(clock*4+g.x)*.12,g.z,0,clock*3,g.heal?1.7:g.v>2?1.4:1,g.heal?0xff5c9a:g.v>2?0xffd23f:0x3dffa0)}done(gems,i);
 i=0;for(const s of G.s){put(sparks,i++,s.x,s.y,s.z,s.l*9,s.l*7,Math.min(1,s.l*2.5),s.c)}done(sparks,i);
 for(i=0;i<G.blades;i++){const a=G.t*3.4+i*6.283/G.blades;put(blades,i,P.x+Math.cos(a)*3,.9,P.z+Math.sin(a)*3,0,-a,1,0x7dfcff)}done(blades,G.blades);
 G.shake=Math.max(0,G.shake-dt*2);const sh=G.shake*G.shake*.9;
 const zoom=camDist;
 cam.position.set(P.x+(Math.random()-.5)*sh,21*zoom,P.z+15*zoom+(Math.random()-.5)*sh);cam.lookAt(P.x,0,P.z);
 /* hud */
 $('hpf').style.width=Math.max(0,G.hp/G.max*100)+'%';
 $('xpf').style.width=Math.min(100,G.xp/G.need*100)+'%';
 $('time').textContent=Math.floor(G.t/60)+':'+String(Math.floor(G.t%60)).padStart(2,'0');
 $('lvl').textContent='Level '+G.lvl;$('kills').textContent=G.kills+' zapped';
 $('combo').textContent=G.combo>4?'x'+G.combo:'';
 const sk=$('stick');sk.hidden=!(stick.on&&state==='play');
 if(!sk.hidden){sk.style.left=stick.x+'px';sk.style.top=stick.y+'px';sk.firstElementChild.style.transform=`translate(${stick.dx*40}px,${stick.dy*40}px)`}
 composer.render();
}

/* ---------- menus ---------- */
const SHOP=[['power','Power'],['hp','Health'],['speed','Speed'],['magnet','Magnet']];
const price=id=>20*(save.up[id]+1)**2;
function shop(){
 $('coins').textContent=save.coins;$('best').textContent=save.best;
 const box=$('shop');box.replaceChildren();
 for(const[id,n]of SHOP){const l=save.up[id],b=document.createElement('button');b.className='buy';
  b.innerHTML=`<b>${n}</b><span>${l>=5?'Maxed':price(id)+' coins'}</span><i>${'●'.repeat(l)+'○'.repeat(5-l)}</i>`;
  b.disabled=l>=5||save.coins<price(id);
  b.onclick=()=>{save.coins-=price(id);save.up[id]++;persist();tone(880,.15,'square',.05,400);shop()};box.append(b)}
}
function die(){
 state='over';stick.on=false;G.hp=0;burst(P.x,P.z,0x35f2ff,120);tone(300,.9,'sawtooth',.12,-260);
 const score=G.kills*10+Math.floor(G.t)*5,coins=Math.floor(G.kills/5+G.t/6),rec=score>save.best;
 const prev=save.best;if(rec)save.best=score;save.coins+=coins;persist();
 $('overT').textContent=rec?'New record!':'So close!';
 $('score').textContent=score;
 $('overI').textContent=(rec?`You earned ${coins} coins.`:`${prev-score} short of your best. You earned ${coins} coins.`);
 shop();setTimeout(()=>{$('menu').hidden=false;$('result').hidden=false;$('intro').hidden=true;$('play').textContent='Play again'},700);
}
function start(){
 try{ac??=new AudioContext();ac.resume()}catch{}
 reset();state='play';$('menu').hidden=true;$('hud').hidden=false;banner('Drag to move');
 for(let i=0;i<8;i++){spawn(0);const e=G.e[i];e.x=P.x+(e.x-P.x)*.55;e.z=P.z+(e.z-P.z)*.55}
}
$('play').onclick=start;
$('pbtn').onclick=()=>{if(state==='play')pause()};
$('resume').onclick=()=>{$('pause').hidden=true;state='play';ac?.resume()};
const mt=()=>$('mute').textContent=save.mute?'Sound off':'Sound on';
$('mute').onclick=()=>{save.mute=!save.mute;persist();mt()};mt();
reset();shop();
for(let i=0;i<24;i++){spawn(i%3);const e=G.e[i];e.x*=.5;e.z*=.5}
let last=performance.now();
renderer.setAnimationLoop(now=>{
 const dt=Math.min(.05,(now-last)/1000);last=now;
 if(state==='play')update(dt);
 else if(state==='menu'){for(const e of G.e){e.rot+=dt*2;const a=dt*.25,x=e.x;e.x=x*Math.cos(a)-e.z*Math.sin(a);e.z=x*Math.sin(a)+e.z*Math.cos(a)}}
 else if(state==='over'){for(const s of G.s){s.x+=s.vx*dt;s.y=Math.max(.1,s.y+s.vy*dt);s.z+=s.vz*dt;s.vy-=20*dt;s.l-=dt*.5}G.s=G.s.filter(s=>s.l>0)}
 draw(dt);
});
