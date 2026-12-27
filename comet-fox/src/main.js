import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const $=id=>document.getElementById(id), rnd=(a,b)=>a+Math.random()*(b-a), clamp=THREE.MathUtils.clamp;
const damp=(a,b,l,dt)=>THREE.MathUtils.damp(a,b,l,dt);
const toast=m=>{const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,4000)};
addEventListener('error',()=>toast('Oops, something broke. Reload the page to keep playing.'));

const SKINS=[{n:'Ember',c:0xff7a1f,p:0},{n:'Snow',c:0xdfeaff,p:150},{n:'Berry',c:0xff4f9a,p:400},{n:'Comet',c:0x34d6ff,p:900}];
const MISSIONS=[['stars','Collect {} stars in one run',30,30],['jumps','Jump {} times in one run',8,6],['slides','Slide {} times in one run',5,4],['dist','Run {} m in one run',400,350],['near','Make {} close calls in one run',5,4],['fevers','Start {} fevers in one run',1,1]];
let save={best:0,stars:0,skin:0,own:[0],mute:false,rank:0,m:[0,1,3]};
try{const s=JSON.parse(localStorage.getItem('cometfox'));if(s)save={...save,...s}}catch{}
const persist=()=>{try{localStorage.setItem('cometfox',JSON.stringify(save))}catch{}};
const goal=i=>MISSIONS[i][2]+MISSIONS[i][3]*Math.floor(save.rank/2);

let ac;
function tone(f,d=.1,type='sine',v=.07,to=0,delay=0){if(save.mute||!ac)return;const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();
 o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}

let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}
catch(e){toast('This device cannot show 3D graphics. Try another browser.');throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xff9a7a,45,150);
const cam=new THREE.PerspectiveCamera(60,1,.1,600);
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,cam));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(256,256),.34,.55,.9));composer.addPass(new OutputPass());
let portrait=true;
function resize(){const w=innerWidth,h=innerHeight;portrait=w<h;renderer.setSize(w,h,false);composer.setSize(w,h);cam.aspect=w/h;cam.fov=portrait?68:55;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

/* sky */
const skyU={t:{value:0},fever:{value:0}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(400,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
vertexShader:`varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`uniform float t,fever;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float y=max(d.y,0.);
vec3 c=mix(vec3(1.,.36,.22),vec3(.62,.17,.45),smoothstep(0.,.18,y));c=mix(c,vec3(.07,.06,.28),smoothstep(.15,.6,y));
float s=distance(d,normalize(vec3(0.,.11,-1.)));c+=vec3(1.,.62,.25)*exp(-s*s*30.)*.4;
float disc=smoothstep(.125,.12,s);float stripe=step(.35,fract(d.y*55.))+step(.12,d.y);c=mix(c,vec3(1.05,.72,.3),disc*min(stripe,1.));
float cl=n(vec2(atan(d.x,-d.z)*5.+t*.03,d.y*38.))*n(vec2(atan(d.x,-d.z)*13.,d.y*70.));
c=mix(c,vec3(1.,.55,.45),smoothstep(.28,.6,cl)*smoothstep(.03,.1,y)*smoothstep(.34,.12,y));
c+=step(.996,h(floor(d.xy*260.)))*smoothstep(.25,.6,y);
c=mix(c,.5+.5*cos(t*4.+d.y*9.+vec3(0,2,4)),fever*.45);gl_FragColor=vec4(c,1.);}`}));
scene.add(sky);
scene.add(new THREE.HemisphereLight(0xaab4ff,0x6a2b45,1.5));
const sun=new THREE.DirectionalLight(0xffc48a,2.4);sun.position.set(-7,12,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-12,right:12,top:14,bottom:-22,far:50});sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;scene.add(sun);

const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.65,...o});
const mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o};

/* path and water */
const pathU={s:{value:0}};
const pathMat=M(0xffffff,{roughness:.8});
pathMat.onBeforeCompile=sh=>{sh.uniforms.s=pathU.s;
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 wp;uniform float s;').replace('#include <color_fragment>',`
 float z=wp.z-s;float row=floor(z/1.3);vec2 q=vec2(wp.x/1.3+mod(row,2.)*.5,z/1.3);vec2 f=abs(fract(q)-.5);
 float edge=smoothstep(.45,.49,max(f.x,f.y));float v=fract(sin(dot(floor(q),vec2(41.,289.)))*9331.);
 vec3 col=mix(vec3(.34,.15,.20),vec3(.45,.22,.25),v)*(1.-edge*.4);
 float lane=smoothstep(.07,.0,abs(abs(wp.x)-1.3))*step(.5,fract(z/3.));col+=vec3(.9,.45,.25)*lane*.5;
 diffuseColor.rgb=col;`)};
const path=mesh(new THREE.BoxGeometry(8.6,1,220),pathMat,scene,0,-.5,-90);path.castShadow=false;
for(const x of[-4.45,4.45]){mesh(new THREE.BoxGeometry(.35,.3,220),M(0xffb56b,{emissive:0xff7a3a,emissiveIntensity:.7}),scene,x,.05,-90).castShadow=false}
const waterU={t:{value:0},s:{value:0}};
const water=new THREE.Mesh(new THREE.PlaneGeometry(500,500).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:{...waterU,...THREE.UniformsUtils.clone(THREE.UniformsLib.fog)},fog:true,
vertexShader:`#include <fog_pars_vertex>
varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;vec4 mvPosition=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,fragmentShader:`uniform float t,s;varying vec3 w;
#include <fog_pars_fragment>
void main(){float z=w.z-s;float a=sin(w.x*.35+t)*sin(z*.6+t*1.3)+sin(z*1.7-w.x*.5+t*2.)*.5;
vec3 c=vec3(.10,.06,.23);c+=vec3(.9,.32,.3)*smoothstep(.85,1.4,a)*.7;c+=vec3(1.,.55,.25)*exp(-w.x*w.x*.0012)*smoothstep(.2,1.2,a)*.45;
gl_FragColor=vec4(c,1.);
#include <fog_fragment>
}`}));water.material.uniforms.t=waterU.t;water.material.uniforms.s=waterU.s;water.position.y=-3;scene.add(water);

/* scenery: floating islands with trees and lanterns, distant mesas */
const rock=M(0x5b2b4a,{flatShading:true}),grass=M(0x2f7f6b,{flatShading:true}),trunk=M(0x4a2430),leaf=[M(0xff6f91,{flatShading:true}),M(0xffa04d,{flatShading:true}),M(0x46c2a0,{flatShading:true})],lamp=M(0xffe0a0,{emissive:0xffb040,emissiveIntensity:2.2});
const props=[];
for(let i=0;i<34;i++){const g=new THREE.Group(),side=i%2?1:-1,r=rnd(1.4,3);
 mesh(new THREE.ConeGeometry(r,r*1.8,7).rotateX(Math.PI),rock,g,0,-r*.9,0);mesh(new THREE.CylinderGeometry(r*1.04,r,.5,7),grass,g,0,.1,0);
 const L=leaf[i%3];for(let j=0;j<1+i%3;j++){const x=rnd(-r*.5,r*.5),z=rnd(-r*.5,r*.5),h=rnd(1,2.2);mesh(new THREE.CylinderGeometry(.14,.22,h,6),trunk,g,x,h/2+.3,z);
  mesh(new THREE.IcosahedronGeometry(rnd(.6,1.1),0),L,g,x,h+.8,z);mesh(new THREE.IcosahedronGeometry(.55,0),L,g,x+.5,h+.4,z)}
 if(i%4<2){mesh(new THREE.CylinderGeometry(.07,.07,2,6),trunk,g,-side*r*.7,1.2,0);mesh(new THREE.SphereGeometry(.25,10,8),lamp,g,-side*r*.7,2.35,0).castShadow=false}
 g.position.set(side*rnd(8.2,15),rnd(-1.4,.6),-i*4.6+10);g.userData.y=g.position.y;scene.add(g);props.push(g)}
const mesaM=new THREE.MeshBasicMaterial({color:0x6d2a5c});
for(let i=0;i<18;i++){const h=rnd(10,34),side=i%2?1:-1;const m=new THREE.Mesh(new THREE.CylinderGeometry(rnd(3,7),rnd(8,13),h,6),mesaM);m.position.set(side*rnd(38,90),h/2-5,-rnd(70,170));scene.add(m)}

/* ---------- the fox ---------- */
const fur=M(SKINS[save.skin].c,{roughness:.55}),cream=M(0xfff1df),dark=M(0x351a26),white=new THREE.MeshBasicMaterial({color:0xffffff});
const sph=(r,m,p,x,y,z,sx=1,sy=1,sz=1)=>{const o=mesh(new THREE.SphereGeometry(r,24,18),m,p,x,y,z);o.scale.set(sx,sy,sz);return o};
const fox=new THREE.Group(),squash=new THREE.Group(),spin=new THREE.Group(),rig=new THREE.Group();scene.add(fox);fox.add(squash);squash.add(spin);spin.position.y=.95;spin.add(rig);rig.position.y=-.95;
const body=new THREE.Group();body.position.y=.95;rig.add(body);
mesh(new THREE.CapsuleGeometry(.43,.7,8,20).rotateX(Math.PI/2),fur,body);
sph(.37,cream,body,0,-.12,-.28,1,.95,1.2);
const scarf=M(0x2fe0c8,{emissive:0x0b6b60});
mesh(new THREE.TorusGeometry(.33,.09,10,24),scarf,body,0,.12,-.52).rotation.x=.35;
const scarfTail=[];{let par=body;for(let i=0;i<5;i++){const g=new THREE.Group();g.position.set(0,i?0:.42,i?.2:-.42);par.add(g);mesh(new RoundedBoxGeometry(.22-i*.025,.05,.24,2,.02),scarf,g,0,0,.1);scarfTail.push(g);par=g}}
const head=new THREE.Group();head.position.set(0,.42,-.75);body.add(head);
sph(.42,fur,head,0,0,0,1.08,.95,1);
sph(.27,cream,head,0,-.13,-.27,1.35,.8,1);
const snout=mesh(new THREE.ConeGeometry(.19,.42,16).rotateX(-Math.PI/2),cream,head,0,-.08,-.5);sph(.075,dark,head,0,-.07,-.73);
const eyes=[];for(const x of[-.2,.2]){const e=new THREE.Group();e.position.set(x,.08,-.37);head.add(e);sph(.085,dark,e,0,0,0,1,1.25,.7);sph(.028,white,e,.025,.04,-.06);eyes.push(e)}
const ears=[];for(const x of[-.25,.25]){const e=new THREE.Group();e.position.set(x,.28,0);head.add(e);mesh(new THREE.ConeGeometry(.18,.48,14),fur,e,0,.2,0);mesh(new THREE.ConeGeometry(.1,.3,14),dark,e,0,.19,-.08);e.rotation.z=-x*1.1;ears.push(e)}
const legs=[];for(const[x,z]of[[-.27,-.45],[.27,-.45],[-.27,.45],[.27,.45]]){const hip=new THREE.Group();hip.position.set(x,-.12,z);body.add(hip);
 mesh(new THREE.CapsuleGeometry(.13,.26,6,12),fur,hip,0,-.2,0);const knee=new THREE.Group();knee.position.y=-.4;hip.add(knee);mesh(new THREE.CapsuleGeometry(.095,.22,6,12),dark,knee,0,-.16,0);sph(.12,dark,knee,0,-.32,-.05,1,.7,1.3);legs.push([hip,knee])}
const tail=[];{let par=body;const R=[.19,.27,.32,.31,.24,.14];for(let i=0;i<6;i++){const g=new THREE.Group();g.position.set(0,i?0:.1,i?.24:.62);par.add(g);sph(R[i],i>3?cream:fur,g,0,0,.12,1,1,1.3);tail.push(g);par=g}}
const bubble=new THREE.Mesh(new THREE.SphereGeometry(1.25,32,20),new THREE.MeshBasicMaterial({color:0x6fe9ff,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false}));bubble.position.y=1;fox.add(bubble);

/* ---------- items ---------- */
const starShape=new THREE.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,r=i%2?.19:.42;starShape[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
const starG=new THREE.ExtrudeGeometry(starShape,{depth:.1,bevelThickness:.06,bevelSize:.05,bevelSegments:2});starG.center();
const starM=M(0xffd34d,{emissive:0xffa81f,emissiveIntensity:1.3,roughness:.3});
const logM=M(0x8a4a32),ringM=M(0xe8b27a),stoneM=M(0x4c3a63,{flatShading:true}),glow=M(0xff5577,{emissive:0xff2255,emissiveIntensity:1.8}),gemM={magnet:M(0xff4466,{emissive:0xcc1133}),shield:M(0x55ddff,{emissive:0x1188cc})};
const pools={};
function make(t){const g=new THREE.Group();
 if(t==='star')mesh(starG,starM,g).receiveShadow=false;
 else if(t==='log'){mesh(new THREE.CylinderGeometry(.48,.48,2.2,18).rotateZ(Math.PI/2),logM,g,0,.48,0);for(const x of[-1.11,1.11])mesh(new THREE.CylinderGeometry(.36,.36,.03,18).rotateZ(Math.PI/2),ringM,g,x,.48,0);mesh(new THREE.BoxGeometry(2.1,.07,.1),glow,g,0,.98,0)}
 else if(t==='arch'){for(const x of[-1.18,1.18])mesh(new RoundedBoxGeometry(.26,2.7,.4,2,.08),stoneM,g,x,1.35,0);mesh(new RoundedBoxGeometry(2.6,1.2,.6,3,.15),stoneM,g,0,2,0);mesh(new THREE.BoxGeometry(2.1,.09,.64),glow,g,0,1.44,0)}
 else if(t==='rock'){const a=mesh(new THREE.DodecahedronGeometry(1.15,0),stoneM,g,0,1,0);a.scale.set(1,1.35,.8);mesh(new THREE.DodecahedronGeometry(.6,0),stoneM,g,.55,.4,.5);mesh(new THREE.OctahedronGeometry(.25),glow,g,0,2.55,0)}
 else{mesh(new THREE.OctahedronGeometry(.55),gemM[t],g);mesh(new THREE.TorusGeometry(.8,.05,8,32),gemM[t],g)}
 return g}
let items=[];
function add(t,lane,y,z){const p=pools[t]??=[];const o=p.pop()??make(t);o.position.set(lane*2.6,y,z);o.rotation.set(0,0,0);o.scale.setScalar(1);scene.add(o);const it={t,o,done:false};items.push(it);return it}
const drop=it=>{scene.remove(it.o);pools[it.t].push(it.o)};

/* particles */
const P=600,parts=[],pm=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.11,0),new THREE.MeshBasicMaterial(),P);pm.frustumCulled=false;pm.count=0;pm.setColorAt(0,new THREE.Color());scene.add(pm);
function burst(x,y,z,c,n,v=5,g=14){for(let i=0;i<n&&parts.length<P;i++)parts.push({x,y,z,vx:rnd(-v,v),vy:rnd(0,v),vz:rnd(-v,v),l:rnd(.3,.75),c,g})}
const petals=new THREE.BufferGeometry(),pp=new Float32Array(360*3);for(let i=0;i<360;i++){pp[i*3]=rnd(-16,16);pp[i*3+1]=rnd(0,11);pp[i*3+2]=rnd(-70,8)}petals.setAttribute('position',new THREE.BufferAttribute(pp,3));
const petalPts=new THREE.Points(petals,new THREE.PointsMaterial({color:0xffd0c0,size:.11,transparent:true,opacity:.85}));petalPts.frustumCulled=false;scene.add(petalPts);

/* ---------- game ---------- */
let G,state='menu',clock=0;
function reset(){items.forEach(drop);items=[];
 G={t:0,dist:0,speed:13,lane:0,x:0,y:0,vy:0,slide:0,next:-30,stars:0,score:0,meter:0,fever:0,magnet:0,shield:false,inv:0,jumps:0,slides:0,near:0,fevers:0,flip:0,land:0,shake:0,combo:0,comboT:0,got:new Set(),crash:0};
}
function pop(t,c='#ffe27a'){const b=$('banner');b.textContent=t;b.style.color=c;b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}
function row(z){
 const d=G.dist,lanes=[-1,0,1].sort(()=>Math.random()-.5),free=lanes[0];
 const n=d<60?1:Math.random()<.45?2:3;
 for(let i=0;i<n;i++){const l=lanes[i];
  let t=['log','arch','rock'][Math.random()*3|0];if(n===3&&i===0&&t==='rock')t='log';
  if(n<3&&l===free&&n>1)continue;
  add(t,l,0,z);
  if(t==='log'&&Math.random()<.6)for(let k=-2;k<=2;k++)add('star',l,2.4-k*k*.3,z+k*1.2);
  else if(t==='arch'&&Math.random()<.5)for(let k=-1;k<=1;k++)add('star',l,.6,z+k*1.3);
 }
 if(n<3){const l=n===2?free:lanes[2];for(let k=0;k<5;k++)add('star',l,.8,z-4+k*1.6)}
 if(Math.random()<.07)add(Math.random()<.5?'magnet':'shield',free,1.2,z-8);
}
function jump(){if(state!=='play'||G.y>.05)return;G.vy=12.4;G.slide=0;G.jumps++;G.flip=(G.jumps%3===0||G.fever>0)?1:0;burst(G.x,.1,.3,0xffc9a0,10,2.5,6);tone(330,.18,'sine',.08,760)}
function slide(){if(state!=='play')return;if(G.y>.05){G.vy=-22}G.slide=.7;G.slides++;G.flip=0;tone(500,.2,'triangle',.06,180)}
function move(d){if(state!=='play')return;const n=clamp(G.lane+d,-1,1);if(n!==G.lane){G.lane=n;burst(G.x,.15,.5,0xffc9a0,5,2,6);tone(240,.08,'triangle',.05,320)}}
let touch=null;
$('c').addEventListener('pointerdown',e=>{touch={x:e.clientX,y:e.clientY,id:e.pointerId,used:false}});
addEventListener('pointermove',e=>{if(!touch||touch.used||e.pointerId!==touch.id)return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;if(Math.max(Math.abs(dx),Math.abs(dy))<28)return;touch.used=true;
 if(Math.abs(dx)>Math.abs(dy))move(Math.sign(dx));else dy<0?jump():slide()});
addEventListener('pointerup',e=>{if(touch&&!touch.used&&e.pointerId===touch.id&&e.target.id==='c')jump();touch=null});
addEventListener('pointercancel',()=>touch=null);
addEventListener('keydown',e=>{const k=e.key;if(k==='ArrowLeft'||k==='a')move(-1);else if(k==='ArrowRight'||k==='d')move(1);else if(k==='ArrowUp'||k==='w'||(k===' '&&e.target.tagName!=='BUTTON'))jump();else if(k==='ArrowDown'||k==='s')slide();else if(k==='Escape'&&state==='play')pause()});
function pause(){state='pause';$('pause').hidden=false}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state==='play'||state==='count')pause();ac?.suspend()}else ac?.resume()});

function crash(){
 state='over';G.crash=0;G.shake=1;burst(G.x,1,0,fur.color.getHex(),50,7);burst(G.x,1,0,0xffffff,25,9);tone(160,.5,'sawtooth',.14,50);navigator.vibrate?.(120);
 const score=Math.floor(G.score),prev=save.best,rec=score>prev;if(rec)save.best=score;save.stars+=G.stars;
 let won=0;save.m=save.m.map(i=>{if(G.got.has(i)){won++;save.rank++;let j=i;do j=(j+1)%MISSIONS.length;while(save.m.includes(j));return j}return i});
 persist();
 $('overT').textContent=rec?'New record!':score>prev*.8?'So close!':'Nice run!';$('score').textContent=score;
 $('overI').textContent=`${G.stars} stars, ${Math.floor(G.dist)} m.`+(won?` ${won} mission${won>1?'s':''} done. Your score multiplier is now x${1+save.rank}.`:rec?'':` ${prev-score} to beat your best.`);
 setTimeout(()=>{if(state!=='over')return;menu();$('result').hidden=false;$('intro').hidden=true;$('play').textContent='Run again';$('menu').hidden=false;$('hud').hidden=true},1100);
}
function step(dt){
 G.t+=dt;G.speed=Math.min(30,13+G.t*.17);const v=G.speed*(G.fever>0?1.35:1),dz=v*dt;
 G.dist+=dz;G.score+=dz*(1+save.rank)*(G.fever>0?2:1);
 G.x=damp(G.x,G.lane*2.6,16,dt);
 const air=G.y>0||G.vy>0;G.vy-=34*dt;G.y+=G.vy*dt;if(G.y<=0){G.y=0;if(air){G.land=1;burst(G.x,.1,0,0xffc9a0,12,3,8);tone(120,.08,'sine',.08,70)}G.vy=0}
 G.slide-=dt;G.inv-=dt;G.magnet-=dt;G.comboT-=dt;if(G.comboT<=0)G.combo=0;
 if(G.fever>0){G.fever-=dt;G.meter=Math.max(0,G.fever/7);if(G.fever<=0){G.inv=1.5;G.meter=0}}
 G.next+=dz;while(G.next>-110){row(G.next-10);G.next-=clamp(v*.85,13,22)+rnd(0,4)}
 for(const it of items){const o=it.o,was=o.position.z;o.position.z+=dz;
  if(it.done)continue;const p=o.position;
  if(it.t==='star'){
   if((G.magnet>0||G.fever>0)&&p.z>-12){p.x=damp(p.x,G.x,12,dt);p.y=damp(p.y,G.y+1,12,dt);p.z=damp(p.z,0,7,dt)}
   if(Math.abs(p.z)<.9&&Math.abs(p.x-G.x)<1.1&&Math.abs(p.y-(G.y+.9))<1.3){it.done=true;o.scale.setScalar(0);G.stars++;G.combo++;G.comboT=1.2;G.score+=10*(1+save.rank);
    burst(p.x,p.y,p.z,0xffe27a,7,3,5);tone(880*2**(Math.min(G.combo,14)/14),.1,'sine',.06);
    if(G.fever<=0){G.meter+=1/25;if(G.meter>=1){G.fever=7;G.fevers++;G.meter=1;pop('COMET FEVER!','#8ff3ff');[523,659,784,1046].forEach((f,i)=>tone(f,.25,'square',.05,0,i*.08))}}}
   continue}
  if(it.t==='magnet'||it.t==='shield'){if(Math.abs(p.z)<1&&Math.abs(p.x-G.x)<1.3){it.done=true;o.scale.setScalar(0);if(it.t==='magnet'){G.magnet=9;pop('STAR MAGNET','#ff8ba0')}else{G.shield=true;pop('SHIELD','#8ff3ff')}tone(600,.35,'triangle',.1,1400)}continue}
  /* obstacles: resolve while passing */
  if(p.z>-.7&&was<.9){const near=Math.abs(p.x-G.x);
   if(near<1.45){const clear=it.t==='log'?G.y>.75:it.t==='arch'?G.slide>0&&G.y<.4:false;
    if(!clear&&G.fever<=0&&G.inv<=0){it.done=true;if(G.shield){G.shield=false;G.inv=1.2;G.shake=.6;burst(G.x,1,0,0x8ff3ff,40,7);pop('SAVED!','#8ff3ff');tone(900,.3,'square',.08,200);o.scale.setScalar(0)}else return crash()}
    else if(!clear&&G.fever>0){it.done=true;burst(p.x,1,p.z,0x9a7ac0,24,8);o.scale.setScalar(0);G.score+=50;tone(200,.12,'square',.07,80)}}}
  if(p.z>=.9&&!it.done){it.done=true;const near=Math.abs(p.x-G.x);
   if(near<1.45||(near<3&&Math.abs(G.x-G.lane*2.6)>.35)){G.near++;G.score+=25*(1+save.rank);pop('Close call!')}}
 }
 items=items.filter(i=>{if(i.o.position.z<10)return true;drop(i);return false});
 for(const i of save.m){const k=MISSIONS[i][0];if(!G.got.has(i)&&(k==='dist'?G.dist:G[k])>=goal(i)){G.got.add(i);pop('Mission done!','#7dffb0');tone(784,.15,'square',.05);tone(1046,.3,'square',.05,0,.12)}}
}
let runPhase=0,lean=0,blink=2,pose=0,air=0;
function animate(dt){
 clock+=dt;const playing=state==='play',v=playing?G.speed*(G.fever>0?1.35:1):state==='over'?0:7,scroll=v*dt;
 pathU.s.value+=scroll;waterU.s.value+=scroll*.6;waterU.t.value=clock;skyU.t.value=clock;skyU.fever.value=damp(skyU.fever.value,G.fever>0?1:0,4,dt);
 for(const g of props){g.position.z+=scroll;if(g.position.z>18)g.position.z-=34*4.6;g.position.y=g.userData.y+Math.sin(clock*.8+g.position.x)*.25}
 const a=petals.attributes.position.array;for(let i=0;i<360;i++){a[i*3]+=Math.sin(clock+i)*dt*.8;a[i*3+1]-=dt*(.4+i%5*.1);a[i*3+2]+=scroll*.9;if(a[i*3+1]<0)a[i*3+1]=11;if(a[i*3+2]>8)a[i*3+2]-=78}petals.attributes.position.needsUpdate=true;
 for(const it of items){if(it.t==='star'){it.o.rotation.y=clock*3.5+it.o.position.z*.25}else if(it.t==='magnet'||it.t==='shield'){it.o.rotation.y=clock*2;it.o.position.y=1.2+Math.sin(clock*4)*.2}}
 /* fox: blended gallop, air and slide poses */
 runPhase+=dt*(6+v*.45);
 const sliding=playing&&G.slide>0&&G.y<.3;pose=damp(pose,sliding?1:0,18,dt);air=damp(air,G.y>.15?1:0,14,dt);
 const run=(1-air)*(1-pose),s=Math.sin(runPhase),c=Math.cos(runPhase);
 legs.forEach(([hip,knee],i)=>{const front=i<2,ph=runPhase+(front?0:Math.PI*.9)+(i%2?.45:0);
  hip.rotation.x=Math.sin(ph)*.95*run+(front?1.15:-1.1)*air+(front?1.45:1.2)*pose;
  knee.rotation.x=(-Math.max(0,Math.cos(ph))*1.25*(front?1:.9))*run+(front?-1.5:1.3)*air+(front?-.1:-.2)*pose});
 body.position.y=.95+Math.abs(s)*.14*run-.5*pose;body.rotation.x=c*.09*run+clamp(G.vy*.025,-.35,.35)*air-.04*pose;
 head.rotation.x=-c*.08*run+.22*pose-body.rotation.x*.4;head.position.y=.42-.12*pose;
 const dx=G.lane*2.6-G.x;lean=damp(lean,playing?dx:0,12,dt);
 fox.position.set(G.x,G.y,0);rig.rotation.z=-lean*.16;rig.rotation.y=-lean*.2;
 if(G.flip&&G.y>.01){spin.rotation.x-=dt*8.6;if(spin.rotation.x<-6.283){spin.rotation.x=0;G.flip=0}}else{if(spin.rotation.x<-3.14)spin.rotation.x+=6.283;spin.rotation.x=damp(spin.rotation.x,0,20,dt)}
 G.land=Math.max(0,G.land-dt*6);const stretch=Math.sin(G.land*Math.PI)*.25-clamp(G.vy*.008,-.06,.1)*air;squash.scale.set(1+stretch*.5,1-stretch,1+stretch*.5);
 tail.forEach((t,i)=>{t.rotation.x=(i?.02:-.45)+Math.sin(runPhase-i*.7)*.13+.12*pose*(i?0:1);t.rotation.y=Math.sin(clock*4-i*.6)*.09+lean*.07});
 scarfTail.forEach((t,i)=>{t.rotation.x=Math.sin(clock*17-i*1.1)*.28;t.rotation.y=Math.sin(clock*11-i*.9)*.2+lean*.12});
 ears.forEach((e,i)=>e.rotation.x=.25*Math.min(1,v/20)+Math.sin(runPhase*2+i)*.07+.6*pose);
 blink-=dt;if(blink<0)blink=rnd(2,4);for(const e of eyes)e.scale.y=blink<.12?.12:1;
 if(state==='over'){G.crash+=dt;rig.rotation.z=Math.min(1.5,G.crash*7);fox.position.y=Math.max(0,Math.sin(Math.min(G.crash*3.5,Math.PI))*1.6)}
 fox.visible=!(G.inv>0&&Math.floor(clock*14)%2);
 bubble.visible=G.shield||G.fever>0;bubble.scale.setScalar(1+Math.sin(clock*8)*.03);bubble.material.color.setHSL(G.fever>0?(clock*.8)%1:.52,.9,.65);
 if(playing&&G.y===0&&Math.random()<dt*14)burst(G.x+rnd(-.3,.3),.08,.6,0xe8a890,1,1.2,3);
 if(G.fever>0&&playing)for(let i=0;i<2;i++)burst(G.x+rnd(-.4,.4),G.y+rnd(.5,1.3),1,new THREE.Color().setHSL(Math.random(),.9,.65).getHex(),1,1,0);
 let n=0;const o=new THREE.Object3D(),col=new THREE.Color();
 for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.l-=dt;if(q.l<=0){parts.splice(i,1);continue}q.vy-=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=(q.vz+v*.5)*dt;o.position.set(q.x,q.y,q.z);o.rotation.set(q.l*9,q.l*7,0);o.scale.setScalar(Math.min(1,q.l*3));o.updateMatrix();pm.setMatrixAt(n,o.matrix);pm.setColorAt(n,col.set(q.c));n++}
 pm.count=n;pm.instanceMatrix.needsUpdate=true;if(pm.instanceColor)pm.instanceColor.needsUpdate=true;
 G.shake=Math.max(0,G.shake-dt*2.2);const sh=G.shake*G.shake*.6;
 const menuCam=state==='menu';
 const tx=menuCam?3.2+Math.sin(clock*.3)*.6:G.x*.6,ty=menuCam?2.3:4.5+G.y*.35,tz=menuCam?-4.6:portrait?6.8:6.2;
 cam.position.x=damp(cam.position.x,tx,6,dt);cam.position.y=damp(cam.position.y,ty,6,dt);cam.position.z=damp(cam.position.z,tz,4,dt);
 cam.position.x+=rnd(-sh,sh);cam.position.y+=rnd(-sh,sh);
 if(menuCam)cam.lookAt(0,portrait?.15:1,0);else cam.lookAt(G.x*.45,1.2+G.y*.3,-6);
 const fov=(portrait?68:55)+(G.fever>0&&playing?12:playing?(G.speed-13)*.35:0);cam.fov=damp(cam.fov,fov,5,dt);cam.updateProjectionMatrix();
 if(state!=='menu'){$('score2').textContent=Math.floor(G.score);$('stars').textContent='★ '+G.stars;$('meter').style.width=G.meter*100+'%';$('power').textContent=[G.shield?'Shield':'',G.magnet>0?'Magnet '+Math.ceil(G.magnet):''].filter(Boolean).join(' · ')}
}

/* ---------- menus ---------- */
function menu(){
 $('bank').textContent=save.stars;$('best').textContent=save.best;$('mult').textContent='x'+(1+save.rank);
 const ml=$('missions');ml.replaceChildren(...save.m.map(i=>{const li=document.createElement('li');li.textContent=MISSIONS[i][1].replace('{}',goal(i));return li}));
 $('skins').replaceChildren(...SKINS.map((s,i)=>{const b=document.createElement('button'),own=save.own.includes(i);b.className='skin'+(save.skin===i?' on':'');
  b.innerHTML=`<b style="background:#${s.c.toString(16).padStart(6,'0')}"></b><span>${own?s.n:'★'+s.p}</span>`;b.setAttribute('aria-label',s.n+(own?'':', costs '+s.p+' stars'));
  b.onclick=()=>{if(!own){if(save.stars<s.p){toast(`${s.n} costs ${s.p} stars. Keep running!`);return}save.stars-=s.p;save.own.push(i);tone(700,.3,'triangle',.1,1500)}save.skin=i;fur.color.set(s.c);persist();menu()};return b}));
}
$('play').onclick=()=>{try{ac??=new AudioContext();ac.resume()}catch{}reset();fox.visible=true;spin.rotation.x=0;state='play';$('menu').hidden=true;$('hud').hidden=false;pop('Swipe!')};
$('pbtn').onclick=()=>{if(state==='play')pause()};
$('resume').onclick=()=>{$('pause').hidden=true;state='play';ac?.resume()};
const mt=()=>$('mute').textContent=save.mute?'Sound off':'Sound on';$('mute').onclick=()=>{save.mute=!save.mute;persist();mt()};mt();
reset();menu();cam.position.set(3.2,2.3,-4.2);
let last=performance.now();
renderer.setAnimationLoop(now=>{const dt=Math.min(.05,(now-last)/1000);last=now;if(state==='pause')return composer.render();if(state==='play')step(dt);animate(dt);composer.render()});
