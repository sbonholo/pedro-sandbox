import * as T from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {LEVELS,buildWorld,makeSky,pollen,height,time,qpos,part,merge,M,C,WZ,X,ZN,rim,patch} from './world.js';
import {Queen} from './queen.js';
import {AntSwarm,MAX} from './ants.js';
import {clamp,lerp,damp,angDamp,smooth,R,Spring} from './util.js';
import {initAudio,setSound,suspend,resume,setRoot,sfx,music} from './audio.js';
const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
let tT;const toast=m=>{const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(tT);tT=setTimeout(()=>t.hidden=true,5000)};
addEventListener('error',()=>toast('Oops, something tripped. Reload to keep playing. Your colony is saved.'));
addEventListener('unhandledrejection',()=>toast('Oops, something tripped. Reload to keep playing. Your colony is saved.'));
// ---- save
const KEY='pedro-tiny-queen-v1';let save={lv:0,ants:2,up:{feet:0,magnet:0,help:0,twin:0},snd:true,best:0};try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&Number.isFinite(s.lv)&&Number.isFinite(s.ants)){save={...save,...s,up:{...save.up,...s.up}};save.lv=clamp(save.lv|0,0,9999);save.ants=clamp(save.ants|0,2,170)}}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
// ---- renderer
const coarse=matchMedia('(pointer:coarse)').matches,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let rd;try{rd=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}catch(e){$('title').hidden=true;$('nogl').hidden=false;throw e}
let hq=true,pr=Math.min(devicePixelRatio||1,coarse?1.75:2);
rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFSoftShadowMap;rd.toneMapping=T.NeutralToneMapping;rd.toneMappingExposure=.8;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.1,260);scene.fog=new T.Fog('#fff',34,88);
const sun=new T.DirectionalLight('#fff',3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:1,far:70});sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;sun.shadow.radius=3.5;scene.add(sun,sun.target);
const hemi=new T.HemisphereLight('#fff','#888',1);scene.add(hemi);
const back=new T.DirectionalLight('#fff',.8);back.position.set(-6,7,-14);scene.add(back);
const sky=makeSky();scene.add(sky);const pol=pollen(coarse?70:120);scene.add(pol);
const pmrem=new T.PMREMGenerator(rd);let envRT;
function makeEnv(L){const s=new T.Scene();s.add(new T.Mesh(new T.SphereGeometry(20,24,16),new T.ShaderMaterial({side:T.BackSide,uniforms:{a:{value:C(L.top)},b:{value:C(L.hor)},c:{value:C(L.g1)}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform vec3 a,b,c;void main(){vec3 n=normalize(d);vec3 k=n.y>0.?mix(b,a,pow(n.y,.6)):mix(b*.7,c*.5,min(1.,-n.y*4.));gl_FragColor=vec4(k*.8,1.);}'})));
 const box=(x,y,z,w,h,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:C(L.sun).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};box(6,11,7,6,6,L.night?7:13);box(-9,8,-6,8,3,L.night?3:4);const r=pmrem.fromScene(s,.03);envRT?.dispose();envRT=r;scene.environment=r.texture;scene.environmentIntensity=L.night?.7:.62}
let comp,bloom;function size(){const w=innerWidth,h=innerHeight;rd.setPixelRatio(pr);rd.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?50:42;cam.updateProjectionMatrix();pol.material.uniforms.pr.value=pr*h/900;if(hq){comp?.dispose();const rt=new T.WebGLRenderTarget(w*pr,h*pr,{type:T.HalfFloatType,samples:4});comp=new EffectComposer(rd,rt);comp.setPixelRatio(pr);comp.setSize(w,h);comp.addPass(new RenderPass(scene,cam));bloom=new UnrealBloomPass(new T.Vector2(w/2,h/2),bloom?.strength??.2,.6,.92);comp.addPass(bloom);comp.addPass(new OutputPass())}}
addEventListener('resize',size);size();
// ---- actors
const q=new Queen(scene),swarm=new AntSwarm(scene);let W=null,L=LEVELS[0];
const pool=(g,m,n,sh=true)=>{const o=new T.InstancedMesh(g,m,n);o.castShadow=sh;o.receiveShadow=sh;o.frustumCulled=false;o.count=0;scene.add(o);return o};
const S=new T.SphereGeometry(1,16,12),O=new T.Object3D(),K=new T.Color();
const lump=(d,a)=>{const g=new T.IcosahedronGeometry(1,d),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+a*Math.sin(x*5+y*3)*Math.cos(z*4+x);p.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();return g};
const std=o=>new T.MeshPhysicalMaterial({vertexColors:true,roughness:.35,clearcoat:.5,...o});
const berry=()=>{const a=[];for(let i=0;i<15;i++){const y=1-2*(i+.5)/15,r=Math.sqrt(1-y*y),t=i*2.4;a.push(part(new T.SphereGeometry(1,8,6),i%3?'#ff3f6e':'#ff6288',M(r*Math.cos(t)*.6,y*.62,r*Math.sin(t)*.6,.44)))}a.push(part(S,'#58b13a',M(0,.86,0,.5,.12,.5)));return merge(a)};
const sugar=()=>part(new T.BoxGeometry(1.5,1.5,1.5,1,1,1),'#fff');
const seed=()=>merge([part(S,'#ffd84a',M(0,0,0,.62,.95,.5)),part(S,'#fff3b0',M(-.18,.3,.36,.14,.24,.1))]);
const FT=[{r:.2,m:pool(part(lump(2,.16),'#f0b566'),std({roughness:.8,clearcoat:0}),160),v:1},{r:.23,m:pool(berry(),std(),160),v:1},{r:.2,m:pool(sugar(),std({roughness:.45,emissive:'#5c6b88',emissiveIntensity:.25}),160),v:1},{r:.27,m:pool(seed(),std({roughness:.2,emissive:'#d98500',emissiveIntensity:.55}),60),v:3}];
const eggM=pool(S,new T.MeshPhysicalMaterial({color:'#fff6e6',roughness:.3,clearcoat:.8,emissive:'#ffb98a',emissiveIntensity:.12}),60);
const fxM=pool(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.6}),420,false);for(let i=0;i<420;i++)fxM.setColorAt(i,K.set('#fff'));
const ringG=new T.RingGeometry(.86,1,56);ringG.rotateX(-Math.PI/2);const rings=[];for(let i=0;i<6;i++){const m=new T.Mesh(ringG,new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,depthWrite:false}));m.visible=false;scene.add(m);rings.push({m,t:1})}
const ring=(x,z,c='#fff',s=3)=>{const r=rings.find(r=>r.t>=1)||rings[0];r.t=0;r.s=s;r.m.material.color.set(c);r.m.position.set(x,height(x,z)+.12,z);r.m.visible=true};
// goal pad
const pad=new T.Mesh(new T.CircleGeometry(1,64).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:time,k:{value:0},on:{value:0}},vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 p;uniform float uT,k,on;void main(){float r=length(p),a=atan(p.x,-p.y)/6.2832+.5;vec3 g=mix(vec3(1.,.72,.18),vec3(.5,1.,.42),on);float bar=smoothstep(.72,.74,r)*smoothstep(.96,.94,r);float fill=step(fract(a),k);float al=bar*mix(.28,.95,fill)+smoothstep(.72,0.,r)*0.+.16*smoothstep(1.,.2,r);al+=on*.35*smoothstep(.1,.0,abs(fract(r*1.5-uT*.7)-.5))*step(r,.72);gl_FragColor=vec4(mix(vec3(1.),g,max(fill,on))*1.15,al);}`}));scene.add(pad);
const beam=new T.Mesh(new T.CylinderGeometry(2.2,2.2,7,40,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{o:{value:0}},vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform float o;void main(){gl_FragColor=vec4(.75,1.,.5,pow(1.-h,2.)*.32*o);}'}));scene.add(beam);
// dandelion
const dand=(()=>{const a=[part(new T.CylinderGeometry(.03,.02,2.3,6),'#e9dcae',M(0,1.15,0)),part(S,'#c99a4e',M(0,2.3,0,.13))];for(let i=0;i<70;i++){const y=1-2*(i+.5)/70;if(y<-.55)continue;const r=Math.sqrt(1-y*y),t=i*2.4,d=V(r*Math.cos(t),y,r*Math.sin(t)),Q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d);a.push(part(new T.CylinderGeometry(.007,.007,1,4),'#fff',new T.Matrix4().compose(V(0,2.3,0).addScaledVector(d,.6),Q,V(1,1,1))));for(let j=0;j<5;j++){const e=d.clone().multiplyScalar(1.12).add(V(R(-.16,.16),R(-.16,.16),R(-.16,.16)));a.push(part(new T.SphereGeometry(1,5,4),'#fff',M(e.x,2.3+e.y,e.z,.035)))}}const m=new T.Mesh(merge(a),new T.MeshStandardMaterial({vertexColors:true,emissive:'#fff',emissiveIntensity:.25}));m.castShadow=true;m.visible=false;scene.add(m);return m})();
// ladybugs
const bugG=(()=>{const a=[part(new T.SphereGeometry(1,24,14,0,6.3,0,1.6),'#fff',M(0,.18,0,.85,.72,.95)),part(S,'#22131f',M(0,.2,0,.8,.14,.9)),part(S,'#22131f',M(0,.36,.86,.42,.36,.34)),part(new T.SphereGeometry(1,24,16),'#22131f',M(0,.18,0,.03,.735,.965))];for(const s of [-1,1]){for(const [t,r] of [[.7,.9],[.95,2],[.75,2.75]])a.push(part(S,'#22131f',M(s*Math.sin(t)*Math.sin(r)*.86,.18+Math.cos(t)*.72,Math.sin(t)*Math.cos(r)*.96,.17,.07,.17,0,0,-s*Math.sin(r)*t)));a.push(part(S,'#fff',M(s*.19,.47,1.1,.13,.16,.09)),part(S,'#150a14',M(s*.17,.46,1.17,.07,.1,.05)));for(let i=0;i<3;i++)a.push(part(S,'#22131f',M(s*.88,.06,(i-1)*.5,.16,.07,.07)));a.push(part(new T.CapsuleGeometry(.025,.24,2,6),'#22131f',M(s*.16,.78,.98,1,1,1,.4,0,-s*.4)))}return merge(a)})(),bugMat=new T.MeshPhysicalMaterial({vertexColors:true,color:'#fff',roughness:.25,clearcoat:1});
{const p=bugG.attributes.color;const n=bugG.attributes.position;for(let i=0;i<p.count;i++)if(p.getX(i)>.99&&n.getZ(i)<1&&Math.abs(p.getX(i)-p.getY(i))<.01&&n.getY(i)>.1)p.setXYZ(i,...C('#ff4a32').toArray())}
// feasts
const feastG=[(()=>{const pts=[];const pr_=t=>Math.sin(Math.pow(1-t,.62)*Math.PI)**.8*.95+.001;for(let i=0;i<=22;i++){const t=i/22;pts.push(new T.Vector2(pr_(t),t*2))}const a=[part(new T.LatheGeometry(pts,28),'#f0263f')];for(let i=0;i<44;i++){const t=.12+.78*((i*.618)%1),r=pr_(t),g=i*1.3;a.push(part(new T.SphereGeometry(1,6,5),'#ffd86b',M(Math.cos(g)*r,t*2,Math.sin(g)*r,.045,.08,.045)))}for(let i=0;i<7;i++){const g=i*.9;a.push(part(S,'#4fae38',M(Math.cos(g)*.35,1.98,Math.sin(g)*.35,.4,.05,.17,0,-g,-.25)))}a.push(part(new T.CylinderGeometry(.05,.07,.45,8),'#5fbb45',M(0,2.18,0)));return merge(a)})(),
 (()=>{const a=[part(new T.CylinderGeometry(1.35,1.4,.42,36),'#d99a4e',M(0,.24,0)),part(S,'#e2a85c',M(0,.4,0,1.32,.18,1.32))];for(let i=0;i<17;i++){const r=.29*Math.sqrt(i),g=i*2.4;a.push(part(S,'#4a2413',M(Math.cos(g)*r,.55-r*r*.05,Math.sin(g)*r,.14,.1,.14)))}return merge(a)})(),
 (()=>{const a=[part(new T.TorusGeometry(.9,.46,18,40).rotateX(Math.PI/2),'#e8b06a',M(0,.45,0)),part(new T.TorusGeometry(.9,.475,18,40).rotateX(Math.PI/2),'#ff7fb6',M(0,.53,0,1,.86,1))];const cc=['#fff','#ffe45f','#64d8ff','#8cf07a'];for(let i=0;i<46;i++){const g=i*2.4,r=.9+((i*.37)%1-.5)*.6;a.push(part(new T.CapsuleGeometry(.03,.1,2,5),cc[i%4],M(Math.cos(g)*r,.53+Math.sqrt(Math.max(0,.2256-(r-.9)**2))*.86,Math.sin(g)*r,1,1,1,1.57,0,g*3)))}return merge(a)})()],feastMat=std({roughness:.4});
// ---- state
let ants=[],food=[],eggs=[],fx=[],bugs=[],feasts=[],mode='title',need=10,meter=0,tm=0,H=4,baseZ=-17,readyP=false,clT=0,clS=0,boost=0,hint=0,moved=0,paused=false,combo=0;
const zf=WZ+.8,antCol=()=>K.clone().setHSL(R(.035,.075),R(.78,.9),R(.36,.46));
const mkAnt=(x,z,o={})=>({x,y:height(x,z),z,vx:0,vz:0,yaw:R(6.3),pitch:0,ph:R(6),amp:0,s:1,ss:0,ts:R(.92,1.08),st:0,t:0,col:antCol(),cd:R(1.5),vy:0,sq:1,...o});
const count=()=>ants.length+eggs.length;
const puff=(x,y,z,n,c,sp=3,sz=.09,up=3)=>{for(let i=0;i<n&&fx.length<415;i++){const a=R(6.3),v=R(.3,1)*sp;fx.push({x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:R(.3,1)*up,t:0,l:R(.45,.9),s:sz*R(.6,1.3),c:C(Array.isArray(c)?c[i%c.length]:c),g:9})}};
const conf=['#ff5f8a','#ffd84a','#5fd0ff','#8cf07a','#c79bff'];
const confetti=(x,y,z,n=60)=>{for(let i=0;i<n&&fx.length<415;i++){const a=R(6.3),v=R(1,5);fx.push({x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:R(4,10),t:0,l:R(1.6,3),s:R(.1,.17),c:C(conf[i%5]),g:7,f:1,r:R(6)})}};
function spawnFood(n,fresh){for(let i=0;i<n;i++){let x,z,t=0;do{x=R(-X+1,X-1);z=R(-14,ZN-3)}while(t++<20&&(W.cols.some(c=>Math.hypot(c.x-x,c.z-z)<(c.r||.9)+.5)||(!fresh&&Math.hypot(x-q.pos.x,z-q.pos.z)<4)));const k=R()<.45?0:R()<.6?1:2;const cl=R()<.55?3:1;for(let j=0;j<cl;j++){const a=R(6.3),r=j?R(.5,.9):0,fx_=clamp(x+Math.cos(a)*r,-X+.5,X-.5),fz=z+Math.sin(a)*r;food.push({k,x:fx_,z:fz,y:height(fx_,fz)+.2,s:fresh?1:0,st:0,ry:R(6.3),t:R(6)})}}}
function burst(x,y,z,n,k=-1){for(let i=0;i<n;i++){const a=R(6.3),v=R(1.5,4);food.push({k:k<0?Math.floor(R(3)):k,x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:R(4,7),s:1,st:3,ry:R(6),t:0})}}
const base=[20,38,60,84,110,138];
function load(lv,first){if(bloom)bloom.strength=[3,4].includes(lv%6)?.05:lv%6===5?.42:.2;W&&(scene.remove(W.g),W.dispose());bugs.forEach(b=>scene.remove(b.m));feasts.forEach(f=>scene.remove(f.m));L=LEVELS[lv%LEVELS.length];W=buildWorld(L,hq);scene.add(W.g);H=L.H;baseZ=zf+.75*H;
 for(const [k,v] of [['top',L.top],['hor',L.hor],['bok',L.bok]])sky.u[k].value.set(v);sky.u.night.value=L.night?1:0;scene.fog.color.set(L.hor);sun.color.set(L.sun);sun.intensity=L.si;hemi.color.set(L.sky);hemi.groundColor.set(L.gr);hemi.intensity=L.hi;back.color.set(L.hor);back.intensity=L.night?1.2:.8;pol.material.uniforms.c.value.set(L.night?'#a8ffd9':lv%6===3?'#ffffff':'#fff3b8');makeEnv(L);setRoot(L.root);
 ants=[];food=[];eggs=[];fx=[];bugs=[];feasts=[];const n=Math.min(save.ants,MAX-30);need=Math.min(188,Math.max(base[lv]??138+(lv-5)*12,n+22));meter=0;readyP=false;clT=0;clS=0;q.happy=false;q.wave=0;q.spin=0;q.climbSp=0;q.climbDir=null;q.carry=false;
 pad.position.set(0,.06,baseZ+2);pad.scale.setScalar(2.4);beam.position.set(0,3.5,baseZ+2);
 for(let i=0;i<n;i++)ants.push(mkAnt(R(-3,3),ZN-3+R(-2,2)));
 spawnFood(first?26:24,true);
 const nb=Math.min(1+Math.floor(lv*.6),4);for(let i=0;i<nb;i++){const m=new T.Mesh(bugG,bugMat);m.castShadow=m.receiveShadow=true;scene.add(m);const x=R(-11,11),z=R(-10,8);bugs.push({m,x,z,y:0,vy:0,yaw:R(6),tx:x,tz:z,st:0,t:R(2),roll:0,ph:0})}
 [.4,.62,.85].forEach((f,i)=>{let x,z,t=0;do{x=(i%2?1:-1)*R(5.5,X-3.5);z=[9,0,-9][i]+R(-2.5,2.5)}while(t++<60&&W.cols.some(c=>Math.hypot(c.x-x,c.z-z)<3));const m=new T.Mesh(feastG[(i+lv)%3],feastMat);m.castShadow=m.receiveShadow=true;m.position.set(x,height(x,z),z);m.rotation.y=R(6);scene.add(m);feasts.push({m,x,z,y:height(x,z),need:Math.max(3,Math.round(need*f)),st:0,t:0,r:1.5,sp:new Spring(1,120,8),eggs:3+i*2+Math.min(lv,5)})});
 q.reset(0,height(0,ZN-4),ZN-4,0);qpos.value.copy(q.pos);$('place').textContent=L.name+(lv>=6?' '+(Math.floor(lv/6)+1):'');hud()}
let hv='';function hud(){const n=ants.length,k=n+'/'+need+meter;if(k===hv)return;hv=k;$('n').textContent=n;$('need').textContent=need;$('bar').style.width=clamp(n/need*100,0,100)+'%';document.querySelectorAll('#eggs i').forEach((e,i)=>e.className=i<meter?'on':'');$('count').classList.toggle('go',n>=need)}
const pop=id=>{const e=$(id);e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')};
function layEgg(x=q.pos.x-Math.sin(q.yaw)*1.1,z=q.pos.z-Math.cos(q.yaw)*1.1,y=height(x,z)+.8){if(count()>=MAX-4)return;const a=R(6.3);eggs.push({x,y,z,vx:Math.cos(a)*1.3-Math.sin(q.yaw)*1.2,vz:Math.sin(a)*1.3-Math.cos(q.yaw)*1.2,vy:4.5,t:0,s:.2,l:0});q.aP.v+=5;q.sq.v-=1.6;sfx.egg()}
function eat(v){meter+=v;pop('eggs');while(meter>=3){meter-=3;layEgg();if(R()<save.up.twin*.25)layEgg()}hud()}
// ---- input
const keys={},joy={on:false,id:0,x:0,y:0,dx:0,dy:0};let hopQ=0;
const hop=()=>{if(mode==='play')hopQ=.16;else if(mode==='climb'){boost=Math.min(boost+.5,1.5);q.sq.v+=1.2}};
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space'||/^Arrow/.test(e.code)){if(mode!=='title'&&mode!=='gift')e.preventDefault()}if(e.repeat)return;if(e.code==='Space'&&mode!=='gift')hop();if(e.code==='Escape'||e.code==='KeyP')togglePause()});addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{for(const k in keys)keys[k]=false;joy.on=false;$('joy').hidden=true});
const cv=$('c');cv.addEventListener('pointerdown',e=>{if(mode==='climb')return hop();if(mode!=='play'||joy.on)return;joy.on=true;joy.id=e.pointerId;joy.x=e.clientX;joy.y=e.clientY;joy.dx=joy.dy=0;try{cv.setPointerCapture(e.pointerId)}catch(_){}const j=$('joy');j.hidden=false;j.style.transform=`translate(${joy.x}px,${joy.y}px)`;$('nub').style.transform='none'});
addEventListener('pointermove',e=>{if(!joy.on||e.pointerId!==joy.id)return;let x=e.clientX-joy.x,y=e.clientY-joy.y,l=Math.hypot(x,y),m=54;if(l>m){joy.x+=x*(1-m/l);joy.y+=y*(1-m/l);x*=m/l;y*=m/l;$('joy').style.transform=`translate(${joy.x}px,${joy.y}px)`}joy.dx=x/m;joy.dy=y/m;$('nub').style.transform=`translate(${x}px,${y}px)`});
const jend=e=>{if(joy.on&&e.pointerId===joy.id){joy.on=false;joy.dx=joy.dy=0;$('joy').hidden=true}};addEventListener('pointerup',jend);addEventListener('pointercancel',jend);
$('hop').addEventListener('pointerdown',e=>{e.preventDefault();hop()});
// ---- queen
function moveQueen(dt,t){let ix=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0)+joy.dx,iz=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0)+joy.dy,l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;l=1}if(l<.12)ix=iz=l=0;
 const sp=6.3*(1+.11*save.up.feet),k=q.air?3.5:l?9:11;q.vel.x=damp(q.vel.x,ix*sp,k,dt);q.vel.z=damp(q.vel.z,iz*sp,k,dt);if(l){q.yaw=angDamp(q.yaw,Math.atan2(ix,iz),10,dt);q.idle=0;moved+=dt}else{q.idle+=dt;if(q.idle>2.6)q.yaw=angDamp(q.yaw,Math.atan2(cam.position.x-q.pos.x,cam.position.z-q.pos.z),4,dt)}q.wave=q.idle>3.6&&q.idle%7<2.4&&!q.air?1:0;
 q.pos.x+=q.vel.x*dt;q.pos.z+=q.vel.z*dt;q.pos.x=clamp(q.pos.x,-X,X);q.pos.z=clamp(q.pos.z,zf+1.6,ZN);
 for(const c of W.cols){if(!c.r)continue;const dx=q.pos.x-c.x,dz=q.pos.z-c.z,d=Math.hypot(dx,dz),r=c.r+.6;if(d<r&&d>.001){q.pos.x=c.x+dx/d*r;q.pos.z=c.z+dz/d*r}}
 for(const f of feasts)if(f.st<2){const dx=q.pos.x-f.x,dz=q.pos.z-f.z,d=Math.hypot(dx,dz),r=f.r+.5;if(d<r&&d>.001&&q.pos.y<1.6){q.pos.x=f.x+dx/d*r;q.pos.z=f.z+dz/d*r}}
 const gy=height(q.pos.x,q.pos.z);hopQ-=dt;if(hopQ>0&&!q.air){hopQ=0;q.vy=8.6;q.air=true;q.sq.v+=4.5;sfx.hop();puff(q.pos.x,gy+.1,q.pos.z,7,L.dirt,2.2,.09,1.5)}
 if(q.air){q.vy-=21*dt;q.pos.y+=q.vy*dt;if(q.pos.y<=gy&&q.vy<0){q.pos.y=gy;q.air=false;const v=-q.vy;q.vy=0;q.sq.v-=v*.62;sfx.land();ring(q.pos.x,q.pos.z,'#fff6c8',2.8);puff(q.pos.x,gy+.1,q.pos.z,12,[L.dirt,L.g2],3.6,.1,2);shake=Math.min(.16,v*.012);
   for(const b of bugs)if(b.st===0&&Math.hypot(b.x-q.pos.x,b.z-q.pos.z)<2.9){b.st=1;b.t=6;b.vy=6;sfx.flip();burst(b.x,1,b.z,5);puff(b.x,.8,b.z,10,'#fff',3,.08,3)}
   for(const a of ants)if(a.st===0&&Math.hypot(a.x-q.pos.x,a.z-q.pos.z)<4)a.vy=R(2,3.6)}}
 else q.pos.y=gy;
 for(const s of W.shrooms){const d=Math.hypot(s.x-q.pos.x,s.z-q.pos.z);if(d<1.15&&q.pos.y<s.m.position.y+1.5&&q.vy<=0){q.vy=13.2;q.air=true;q.pos.y=Math.max(q.pos.y,s.m.position.y+1);s.v=-9;q.sq.v+=6;sfx.boing();puff(s.x,1.4,s.z,12,'#ffe9c8',3,.09,3);if(!s.got||tm-s.got>14){s.got=tm;for(let i=0;i<4;i++){const a=i*1.57+R(1);food.push({k:3,x:s.x+Math.cos(a)*1.1,z:s.z+Math.sin(a)*1.1,y:4+i*.25,s:0,st:0,ry:R(6),t:R(6),air:1,life:9})}}}s.v+=((1-(1+s.sq))*160-s.v*9)*dt;s.sq+=s.v*dt;s.m.scale.set(1-s.sq*.5,1+s.sq,1-s.sq*.5)}
 // look at nearest treat
 let bd=6,by=0;if(q.idle<2.6)for(const f of food)if(f.st===0){const dx=f.x-q.pos.x,dz=f.z-q.pos.z,d=Math.hypot(dx,dz);if(d<bd){bd=d;by=Math.atan2(dx,dz)-q.yaw}}by=Math.atan2(Math.sin(by),Math.cos(by));q.headYaw=Math.abs(by)<1.6?by*.6:0}
let shake=0;
// ---- ants
const slope=()=>Math.atan2(H,.75*H);
function ramp(s,o,c){const sag=.06*Math.sin(Math.PI*s)*H,dq=mode==='climb'&&clT>9e9?0:0;let y=H*s-sag;const qs=clS;if(clS>0&&clS<1){const d=(s-qs)*H*1.3;y-=.16*Math.exp(-d*d*.7)*Math.exp(-c*c*.3)}o.y=y;o.z=lerp(baseZ,zf+.1,s);o.x=c;return o}
const _r=V();
function go(a,tx,tz,sp,dt,k=5){const dx=tx-a.x,dz=tz-a.z,d=Math.hypot(dx,dz),v=Math.min(d*k,sp),vx=d>.02?dx/d*v:0,vz=d>.02?dz/d*v:0;a.vx=damp(a.vx,vx,9,dt);a.vz=damp(a.vz,vz,9,dt);a.x+=a.vx*dt;a.z+=a.vz*dt;const s=Math.hypot(a.vx,a.vz);if(s>.35)a.yaw=angDamp(a.yaw,Math.atan2(a.vx,a.vz),11,dt);a.ph+=s*dt*6.5;a.amp=damp(a.amp,Math.min(1,s/2.5),12,dt);return d}
function updAnts(dt,t){const help=1+.16*save.up.help,range=6.5+1.8*save.up.help,sp=8.4*help;let busy=0;for(const a of ants)if(a.st===1||a.st===2)busy++;const fx_=Math.sin(q.yaw),fz=Math.cos(q.yaw);followA=angDamp(followA,Math.hypot(q.vel.x,q.vel.z)>.6?Math.atan2(q.vel.x,q.vel.z):followA,3.5,dt);const bx=-Math.sin(followA),bz=-Math.cos(followA);let i=0;const n=ants.length,rad=.46*Math.sqrt(n);
 for(const a of ants){if(a.s!==a.ts){a.ss+=((a.ts-a.s)*150-a.ss*11)*dt;a.s=Math.max(.01,a.s+a.ss*dt);if(Math.abs(a.ts-a.s)<.002&&Math.abs(a.ss)<.02){a.s=a.ts;a.ss=0}}
  let gy=height(a.x,a.z),ground=true;
  if(a.st===0||a.st===8){const r=.46*Math.sqrt(i+.6),an=i*2.39996+Math.sin(t*.35+i)*.12;i++;const tx=clamp(q.pos.x+bx*(1.15+rad*.95)+Math.cos(an)*r,-X-.6,X+.6),tz=clamp(q.pos.z+bz*(1.15+rad*.95)+Math.sin(an)*r,zf+.7,ZN+2);const d=go(a,tx,tz,sp*(.9+.2*((i*7)%5)/5),dt,3.6);if(d<.5&&q.idle>1.2)a.yaw=angDamp(a.yaw,Math.atan2(q.pos.x-a.x,q.pos.z-a.z),3,dt);
   a.cd-=dt;if(a.cd<0&&mode==='play'){a.cd=R(.4,1.1);if(busy<n*.55){let best=null,bd=range;for(const f of food)if(f.st===0&&!f.c&&!f.air&&f.s>.8){const dd=Math.hypot(f.x-a.x,f.z-a.z);if(dd<bd&&Math.hypot(f.x-q.pos.x,f.z-q.pos.z)<range+4){bd=dd;best=f}}if(best){best.c=a;a.f=best;a.st=1;busy++}}}}
  else if(a.st===1){const f=a.f;if(!f||f.dead||f.st!==0){a.f=null;a.st=0}else if(go(a,f.x,f.z,sp,dt,8)<.35){a.st=2;f.st=2;a.vy=2.4}}
  else if(a.st===2){const d=go(a,q.pos.x,q.pos.z,sp*.95,dt,8);if(d<1.5){const f=a.f;a.f=null;a.st=0;a.cd=R(.2,.8);if(f&&!f.dead){f.st=1;f.t=0}}}
  else if(a.st===3){ground=false;a.t-=dt;if(a.t>0){go(a,a.c*.8+R(-.02,.02),baseZ+1.2+(a.k%7)*.3,sp,dt);a.y=damp(a.y,0,10,dt)}else if(a.u<0){const d=go(a,a.c,baseZ,10,dt,12);a.y=damp(a.y,0,12,dt);if(d<.4)a.u=0}else{const g=9/(H*1.25);a.u=Math.min(a.sl,a.u+g*dt);ramp(a.u,_r,a.c);a.x=damp(a.x,a.c,14,dt);a.y=damp(a.y,_r.y,22,dt);a.z=damp(a.z,_r.z,22,dt);a.yaw=angDamp(a.yaw,Math.PI,14,dt);a.pitch=damp(a.pitch,slope(),12,dt);a.ph+=dt*34;a.amp=1;if(a.u>=a.sl){a.st=4;a.ss-=5;placed++;if(placed%Math.ceil(need/18)===0)sfx.link(Math.round(placed/Math.ceil(need/18)));puff(a.x,a.y+.2,a.z,2,'#ffe9a8',1.2,.05,1.2)}}}
  else if(a.st===4){ground=false;ramp(a.sl,_r,a.c);const w=clS>=1?Math.max(0,Math.sin(t*7-a.sl*9))*.28:Math.sin(t*2.4+a.sl*6)*.03;a.x=damp(a.x,a.c,14,dt);a.y=damp(a.y,_r.y+w,20,dt);a.z=damp(a.z,_r.z,20,dt);a.yaw=angDamp(a.yaw,Math.PI,14,dt);a.pitch=damp(a.pitch,slope(),12,dt);a.amp=damp(a.amp,.15,8,dt);a.ph+=dt*5}
  else if(a.st===5){const f=a.f,an=a.k*6.283+t*.25,r=f.r+.12+(a.k2||0);const d=go(a,f.x+Math.cos(an)*r,f.z+Math.sin(an)*r,sp,dt,8);if(d<.4){a.yaw=angDamp(a.yaw,Math.atan2(f.x-a.x,f.z-a.z),12,dt);a.pitch=Math.sin(t*16+a.ph)*.16;if(f.st===2&&a.vy===0&&R()<dt*2)a.vy=2.2}}
  else if(a.st===6){a.t-=dt;a.x=clamp(a.x+a.vx*dt,-X,X);a.z=clamp(a.z+a.vz*dt,zf+1,ZN);a.vx=damp(a.vx,0,2.5,dt);a.vz=damp(a.vz,0,2.5,dt);a.yaw+=a.t*5*dt;if(a.t<0)a.st=0}
  else if(a.st===7){ground=false;a.t-=dt;if(a.t<0){a.vy-=14*dt;a.y+=a.vy*dt;a.yaw+=3*dt;if(a.y<=gy){a.y=gy;a.vy=0;a.st=0;a.sqv=-6;puff(a.x,gy+.1,a.z,3,L.dirt,1.5,.06,1)}}}
  a.sqv=(a.sqv||0)+((1-a.sq)*190-(a.sqv||0)*13)*dt;a.sq=clamp(a.sq+a.sqv*dt,.55,1.4);
  if(ground){if(a.st!==5)a.pitch=damp(a.pitch,0,10,dt);if(a.vy>0||a.j>0){a.j=(a.j||0)+a.vy*dt;a.vy-=18*dt;if(a.j<=0){a.j=0;a.vy=0;a.sqv=-3}}else a.vy=0;a.y=damp(a.y,gy,20,dt);a.y=Math.max(a.y,gy)+0;if(a.j>0)a.y=gy+a.j}}
 // soft separation
 for(let i=0;i<ants.length;i++){const a=ants[i];if(a.st>2&&a.st!==5)continue;const dx=a.x-q.pos.x,dz=a.z-q.pos.z,dq=dx*dx+dz*dz;if(dq<.95&&dq>1e-4&&a.st===0){const d=Math.sqrt(dq),p=(.97-d)*.35;a.x+=dx/d*p;a.z+=dz/d*p}for(let j=i+1;j<ants.length;j++){const b=ants[j];if(b.st>2&&b.st!==5)continue;const x=a.x-b.x;if(x>.5||x<-.5)continue;const z=a.z-b.z,d2=x*x+z*z;if(d2<.24&&d2>1e-5){const d=Math.sqrt(d2),p=(.49-d)*.16/d;a.x+=x*p;a.z+=z*p;b.x-=x*p;b.z-=z*p}}for(const c of W.cols){if(!c.r)continue;const x=a.x-c.x,z=a.z-c.z,d=Math.hypot(x,z),r=c.r+.25;if(d<r&&d>.001){a.x+=x/d*(r-d)*.5;a.z+=z/d*(r-d)*.5}}}}
let followA=Math.PI,placed=0;
// ---- items
function updItems(dt,t){const mag=1.35+.55*save.up.magnet;let idle=0;const cn=[0,0,0,0];
 for(const f of food){f.t+=dt;f.s=damp(f.s,1,7,dt);if(f.st===0){idle++;if(f.life!==undefined&&(f.life-=dt)<0){f.dead=1;continue}const dx=q.pos.x-f.x,dy=q.pos.y+.6-f.y,dz=q.pos.z-f.z,d=Math.hypot(dx,dy*.8,dz);if(d<mag&&(mode==='play')){f.st=1;f.t=0;if(f.c)f.c.f=null}if(!f.air)f.y=damp(f.y,height(f.x,f.z)+FT[f.k].r*.95+Math.sin(f.t*2.5)*.03,10,dt);else{f.y+=Math.sin(f.t*3)*.003;f.ry+=dt*2}}
  else if(f.st===1){const k=9+f.t*40,hx=q.pos.x+Math.sin(q.yaw)*.75,hz=q.pos.z+Math.cos(q.yaw)*.75;f.x=damp(f.x,hx,k,dt);f.y=damp(f.y,q.pos.y+.95,k,dt);f.z=damp(f.z,hz,k,dt);f.s=damp(f.s,.5,6,dt);if(Math.hypot(f.x-hx,f.y-q.pos.y-.95,f.z-hz)<.28||f.t>.6){f.dead=1;sfx.pick();puff(f.x,f.y,f.z,5,['#ffd98a','#ff86a8','#fff','#ffd84a'][f.k],1.8,.06,2);q.sq.v+=.9;q.crown.position.y+=.04;eat(FT[f.k].v)}}
  else if(f.st===2){const a=f.c;if(!a||a.f!==f){if(!f.dead){f.st=3;f.vx=f.vz=0;f.vy=1;f.c=null}}else{f.x=damp(f.x,a.x+Math.sin(a.yaw)*.1,25,dt);f.z=damp(f.z,a.z+Math.cos(a.yaw)*.1,25,dt);f.y=damp(f.y,a.y+.72+Math.abs(Math.sin(a.ph))*.05,22,dt)}}
  else if(f.st===3){f.vy-=16*dt;f.x=clamp(f.x+f.vx*dt,-X,X);f.z=clamp(f.z+f.vz*dt,zf+1.4,ZN);f.y+=f.vy*dt;f.ry+=6*dt;const g=height(f.x,f.z)+.2;if(f.y<g){f.y=g;if(f.vy<-2.5){f.vy*=-.42;f.vx*=.6;f.vz*=.6}else{f.st=0;f.c=null}}}
  const ft=FT[f.k],s=ft.r*f.s;if(cn[f.k]<ft.m.instanceMatrix.count){O.position.set(f.x,f.y,f.z);O.rotation.set(0,f.ry,f.k===2?.3:0);O.scale.setScalar(s);O.updateMatrix();ft.m.setMatrixAt(cn[f.k]++,O.matrix)}}
 food=food.filter(f=>!f.dead);FT.forEach((f,i)=>{f.m.count=cn[i];f.m.instanceMatrix.needsUpdate=true});if(idle<34&&food.length<120&&mode==='play'){fd-=dt;if(fd<0){fd=.28;spawnFood(1)}}
 // eggs
 let n=0;for(const e of eggs){e.t+=dt;e.s=damp(e.s,1,10,dt);if(!e.l){e.vy-=15*dt;e.x=clamp(e.x+e.vx*dt,-X,X);e.z=clamp(e.z+e.vz*dt,zf+1.2,ZN+1);e.y+=e.vy*dt;const g=height(e.x,e.z)+.24;if(e.y<g){e.y=g;if(e.vy<-2){e.vy*=-.35;e.vx*=.4;e.vz*=.4}else e.l=.001}}else e.l+=dt;const w=e.l>.25?Math.sin(e.l*34)*.32*Math.min(1,e.l):0;if(e.l>.85){e.dead=1;sfx.hatch();puff(e.x,e.y,e.z,9,'#fff3dd',2.4,.075,3);ants.push(mkAnt(e.x,e.z,{s:.05,vy:3.4,yaw:q.yaw}));pop('count');if(ants.length>save.best)save.best=ants.length}O.position.set(e.x,e.y,e.z);O.rotation.set(w*.6,0,w);O.scale.set(.2*e.s,.26*e.s,.2*e.s);O.updateMatrix();if(n<60)eggM.setMatrixAt(n++,O.matrix)}eggs=eggs.filter(e=>!e.dead);eggM.count=n;eggM.instanceMatrix.needsUpdate=true;
 // particles
 n=0;for(const p of fx){p.t+=dt;p.vy-=p.g*dt;if(p.f){p.vy=Math.max(p.vy,-1.6);p.vx*=1-1.2*dt;p.vz*=1-1.2*dt}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const g=height(p.x,p.z)+.03;if(p.y<g&&!p.f){p.y=g;p.vy*=-.3;p.vx*=.6;p.vz*=.6}const k=1-smooth(.5,1,p.t/p.l),s=p.s*k;O.position.set(p.x,p.y,p.z);if(p.f){O.rotation.set(p.r+p.t*6,p.r*2+p.t*3,0);O.scale.set(s,s*.15,s*1.4)}else{O.rotation.set(0,0,0);O.scale.setScalar(s)}O.updateMatrix();if(n<420){fxM.setMatrixAt(n,O.matrix);fxM.setColorAt(n++,p.c)}}fx=fx.filter(p=>p.t<p.l);fxM.count=n;fxM.instanceMatrix.needsUpdate=true;fxM.instanceColor.needsUpdate=true;
 for(const r of rings)if(r.t<1){r.t=Math.min(1,r.t+dt*2.2);const e=1-(1-r.t)**3;r.m.scale.setScalar(.4+e*r.s);r.m.material.opacity=(1-r.t)*.75;r.m.visible=r.t<1}
 // ladybugs
 for(const b of bugs){b.t-=dt;if(b.st===0){const sp=1.9+.15*save.lv;if(b.t<0||Math.hypot(b.tx-b.x,b.tz-b.z)<.6){b.t=R(2,5);b.tx=R(-12,12);b.tz=R(-11,11)}const an=Math.atan2(b.tx-b.x,b.tz-b.z);b.yaw=angDamp(b.yaw,an,2.2,dt);b.x+=Math.sin(b.yaw)*sp*dt;b.z+=Math.cos(b.yaw)*sp*dt;b.ph+=dt*14;for(const c of W.cols){const r=(c.r||.9)+1,x=b.x-c.x,z=b.z-c.z,d=Math.hypot(x,z);if(d<r&&d>.01){b.x=c.x+x/d*r;b.z=c.z+z/d*r}}for(const f of feasts)if(f.st<2){const r=f.r+1,x=b.x-f.x,z=b.z-f.z,d=Math.hypot(x,z);if(d<r&&d>.01){b.x=f.x+x/d*r;b.z=f.z+z/d*r}}
   if(mode==='play'&&Math.hypot(b.x-q.pos.x,b.z-q.pos.z)<1.35&&q.pos.y<height(b.x,b.z)+.9&&tm-(q.hit||-9)>1.6){q.hit=tm;const dx=q.pos.x-b.x,dz=q.pos.z-b.z,d=Math.hypot(dx,dz)||1;q.vel.x=dx/d*11;q.vel.z=dz/d*11;q.vy=5.5;q.air=true;q.sq.v-=5;sfx.bump();shake=.16;let k=0;for(const a of ants)if(a.st===0&&k<5){k++;a.st=6;a.t=R(1.2,2);const g=R(6.3);a.vx=Math.cos(g)*6;a.vz=Math.sin(g)*6;a.vy=4}b.t=2.5;b.tx=b.x-dx/d*7;b.tz=b.z-dz/d*7;puff(q.pos.x,1,q.pos.z,12,'#ffe45f',4,.09,4);if(!hintBug){hintBug=1;say('Hop on ladybugs to flip them. They drop snacks!')}}}
   else if(b.t<0){b.st=0;b.t=3;b.vy=5}
  b.vy-=18*dt;b.y=Math.max(0,b.y+b.vy*dt);if(b.y===0&&b.vy<0)b.vy=0;b.roll=damp(b.roll,b.st?Math.PI:0,9,dt);b.m.position.set(b.x,height(b.x,b.z)+b.y+(b.st?.9*Math.min(1,b.roll/2.5):0)+Math.abs(Math.sin(b.ph))*.06,b.z);b.m.rotation.set(0,b.yaw,b.roll+(b.st?Math.sin(t*13)*.13:Math.sin(b.ph)*.06))}
 // feasts
 for(const f of feasts){if(f.st===3)continue;const free=ants.filter(a=>a.st<3),d=Math.hypot(f.x-q.pos.x,f.z-q.pos.z);if(f.st===0&&d<4.6&&mode==='play'){if(ants.length>=f.need){f.st=1;f.t=0;const u=free.sort((a,b)=>Math.hypot(a.x-f.x,a.z-f.z)-Math.hypot(b.x-f.x,b.z-f.z)).slice(0,Math.min(f.need,40));u.forEach((a,i)=>{if(a.f&&a.f.c===a)a.f.c=null;if(a.f&&a.f.st===2)a.f.st=3,a.f.vx=a.f.vz=0,a.f.vy=2;a.st=5;a.f=f;a.k=(i%20)/Math.min(20,u.length);a.k2=i>=20?.55:0});f.u=u;sfx.ready()}else if(tm-(f.w||-9)>3){f.w=tm;f.sp.v+=2.5}}
  if(f.st===1){f.t+=dt;if(f.t>.9){f.st=2;f.t=0;f.e=0}}
  if(f.st===2){f.t+=dt;const T_=2.6;if((f.b=(f.b||0)-dt)<0){f.b=.13;f.sp.v+=1.6;sfx.munch();puff(f.x+R(-1,1),f.y+R(.4,1.2),f.z+R(-1,1),4,['#f0263f','#e2a85c','#ff7fb6'],3,.1,3)}const k=Math.floor(f.t/T_*f.eggs);while(f.e<k&&f.e<f.eggs){f.e++;const a=R(6.3);if(count()<MAX-4)eggs.push({x:f.x,y:f.y+1.2,z:f.z,vx:Math.cos(a)*3,vz:Math.sin(a)*3,vy:6,t:0,s:.2,l:0});sfx.egg()}if(f.t>T_){f.st=3;f.m.visible=false;f.u.forEach(a=>{if(a.st===5&&a.f===f){a.st=0;a.f=null;a.vy=3}});puff(f.x,f.y+.5,f.z,24,conf,4,.1,5);ring(f.x,f.z,'#ffe45f',4)}}
  const s=f.st===2?1-.92*smooth(0,1,f.t/2.6):1,sq=f.sp.step(1,dt),lift=f.st===2?.35+Math.sin(t*9)*.06:0;f.m.scale.set(s*(2-sq),s*sq,s*(2-sq));f.m.position.y=f.y+lift}}
let fd=0,hintBug=0;
// ---- hints & labels
let sayT=0;function say(m,s=5){$('hint').textContent=m;$('hint').hidden=false;pop('hint');sayT=s}
function hints(dt){if(sayT>0&&(sayT-=dt)<=0)$('hint').hidden=true;if(mode!=='play'||save.lv>0)return;if(hint===0){say(coarse?'Drag anywhere to walk':'Walk with the arrow keys, or drag',99);hint=1}else if(hint===1&&moved>.8){say('Eat snacks. Three snacks make an egg!',99);hint=2}else if(hint===2&&ants.length>=5){say('Your ants fetch snacks too. Grow your colony!',7);hint=3}}
const labs=[0,1,2,3].map(()=>{const d=document.createElement('div');d.className='lab';d.hidden=true;$('labs').append(d);return d}),pv=V();
function lab(i,x,y,z,html,cls,edge){const d=labs[i];pv.set(x,y,z).project(cam);let sx=(pv.x*.5+.5)*innerWidth,sy=(-pv.y*.5+.5)*innerHeight;const off=pv.z>1||sx<0||sx>innerWidth||sy<0||sy>innerHeight;if((off||sy<100)&&!edge){d.hidden=true;return}if(edge){if(pv.z>1){sx=innerWidth/2;sy=innerHeight}sx=clamp(sx,80,innerWidth-80);sy=clamp(sy,130,innerHeight-150)}d.hidden=false;if(d._h!==html+cls){d._h=html+cls;d.innerHTML=html;d.className='lab '+cls}d.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-100%)`}
const icoA='<svg viewBox="0 0 24 24" width="20" height="20"><g fill="currentColor"><circle cx="12" cy="6" r="4"/><circle cx="12" cy="11.6" r="2.4"/><ellipse cx="12" cy="17.8" rx="4" ry="4.8"/></g><path d="M9 10 4 8M9 12l-6 1M9 14l-4 5M15 10l5-2M15 12l6 1M15 14l4 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
function labels(){if(mode!=='play'){labs.forEach(l=>l.hidden=true);return}const ok=ants.length>=need;lab(3,0,2.6,baseZ+2,ok?'Climb the wall!':icoA+need,ok?'go':'',ok);feasts.forEach((f,i)=>{if(f.st===0)lab(i,f.x,f.y+2.9,f.z,icoA+f.need,ants.length>=f.need?'yes':'');else labs[i].hidden=true})}
// ---- climb
const ups={feet:['Fast feet','The queen walks faster','M5 17c3 0 4-2 5-5l2-6 4 1-1 5 5 3v3H5z'],magnet:['Snack magnet','Snacks fly to you from farther away','M5 4h4v8a3 3 0 0 0 6 0V4h4v8a7 7 0 0 1-14 0z'],help:['Super helpers','Your ants run faster and fetch farther','M13 2 5 14h6l-1 8 8-12h-6z'],twin:['Twin eggs','More chance of two eggs at once','M8 5c3 0 5 5 5 8a5 5 0 0 1-10 0c0-3 2-8 5-8zm9 3c2 0 4 4 4 6.5a4 4 0 0 1-6.5 3C15.5 14 15 11 14 9.5 15 8.5 16 8 17 8z']};
function startClimb(){mode='climb';clT=0;clS=0;placed=0;boost=0;q.vel.set(0,0,0);$('hint').hidden=true;$('hop').hidden=true;$('joy').hidden=true;joy.on=false;joy.dx=joy.dy=0;sfx.ready();const len=H*1.25,rows=Math.ceil(len/.5),cols=Math.ceil(need/rows),list=ants.slice().sort((a,b)=>b.z*0+Math.hypot(a.x,a.z-baseZ)-Math.hypot(b.x,b.z-baseZ));
 list.forEach((a,i)=>{if(a.f&&a.f.c===a)a.f.c=null;a.f=null;if(i<need){const r=Math.floor(i/cols),inRow=r===rows-1||(r+1)*cols>need?need-r*cols:cols,c=i%cols;const rr=Math.ceil(need/cols);a.st=3;a.k=i;a.sl=(r+.6)/rr*.985;a.c=(c-(inRow-1)/2)*.5;a.u=-1;a.t=.5+i*Math.min(.09,3/need)}else{a.st=9;const s=i%2?1:-1,j=(i-need)>>1;a.gx=s*(3.4+(j%4)*.6);a.gz=baseZ+2-(j>>2)*.6}})}
function updClimb(dt,t){clT+=dt;boost=Math.max(0,boost-dt*1.4);for(const a of ants)if(a.st===9){go(a,a.gx,a.gz,7,dt);a.y=height(a.x,a.z)+Math.abs(Math.sin(t*6+a.ph*.01+a.gx))*.3;if(Math.hypot(a.vx,a.vz)<.4)a.yaw=angDamp(a.yaw,Math.PI-a.gx*.15,6,dt)}
 if(clS===0){const tx=0,tz=baseZ+2.4;const dx=tx-q.pos.x,dz=tz-q.pos.z,d=Math.hypot(dx,dz);q.vel.x=damp(q.vel.x,d>.05?dx/d*Math.min(5,d*4):0,8,dt);q.vel.z=damp(q.vel.z,d>.05?dz/d*Math.min(5,d*4):0,8,dt);q.pos.x+=q.vel.x*dt;q.pos.z+=q.vel.z*dt;q.yaw=angDamp(q.yaw,Math.PI,6,dt);if(q.air){q.vy-=21*dt;q.pos.y+=q.vy*dt}const g=height(q.pos.x,q.pos.z);if(q.pos.y<=g||!q.air){q.pos.y=g;q.air=false;q.vy=0}q.headYaw=Math.sin(t*1.4)*.4;q.headPitch=-.28;if(placed>=need&&clT>1.5){clS=.0001;clT=0;q.headPitch=0;q.headYaw=0;say('Tap to climb faster!',3)}return}
 if(clS<1){const len=H*1.25,sp=(2.9+boost*3.4)*smooth(0,.5,clT);q.vel.set(0,0,0);if(clS<.002&&q.pos.z>baseZ+.35){q.pos.z=Math.max(baseZ+.3,q.pos.z-4*dt);q.vel.z=-4;return}
  clS=Math.min(1,clS+sp*dt/len);ramp(clS,_r,0);const n=.4,pit=slope()*smooth(0,.08,clS)*(1-smooth(.93,1,clS));q.free=true;q.climbSp=sp;q.climbDir=(q.climbDir||V()).set(0,Math.sin(slope()),-Math.cos(slope()));q.pos.x=damp(q.pos.x,0,8,dt);q.pos.y=damp(q.pos.y,_r.y+n*Math.cos(pit),24,dt);q.pos.z=damp(q.pos.z,_r.z+n*Math.sin(pit),24,dt);q.pitch=damp(q.pitch,pit,9,dt);q.yaw=angDamp(q.yaw,Math.PI,10,dt);
  const st=Math.floor(clS*H*1.6);if(st!==lastS){lastS=st;sfx.link(st);puff(0,q.pos.y,q.pos.z,3,'#ffe9a8',1.6,.06,2)}if(clS>=1){clT=0;q.vy=7.5;q.air=true;q.sq.v+=5;q.climbSp=0;q.climbDir=null;sfx.hop()}return}
 // top!
 q.pitch=damp(q.pitch,0,8,dt);q.pos.z=damp(q.pos.z,WZ,5,dt);if(q.air){q.vy-=17*dt;q.pos.y+=q.vy*dt;q.spin+=(Math.PI*3-q.spin)*(1-Math.exp(-4.5*dt));if(q.pos.y<H+.08&&q.vy<0){q.pos.y=H+.08;q.air=false;q.vy=0;q.sq.v-=6;q.spin=0;q.yaw=0;sfx.land();sfx.win();confetti(0,H+1,WZ+.6,150);q.happy=true;q.wave=1;won()}}
 if(q.happy){q.yaw=angDamp(q.yaw,.12,5,dt);if(!q.air&&R()<dt*.9){q.sq.v+=3}}}
let lastS=0,wonT=0;
function won(){wonT=2.3;save.ants=Math.min(ants.length,170);save.lv++;store();$('cheer').textContent=['Over the wall!','What a colony!','Hail the queen!','Tiny but mighty!'][save.lv%4];$('cheer').hidden=false;pop('cheer')}
function gifts(){mode='gift';$('cheer').hidden=true;$('hud').hidden=true;const ks=Object.keys(ups).filter(k=>save.up[k]<(k==='twin'?4:6)).sort(()=>Math.random()-.5).slice(0,3),b=$('cards');b.textContent='';for(const k of ks){const u=ups[k],e=document.createElement('button');e.className='card';e.innerHTML=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="${u[2]}"/></svg><span><b>${u[0]}</b><small>${u[1]}</small></span><em>${save.up[k]+1}</em>`;e.onclick=()=>{save.up[k]++;store();sfx.ready();next()};b.append(e)}if(!ks.length){const e=document.createElement('button');e.className='card';e.innerHTML='<span><b>Next garden</b><small>All gifts are full. You are the best queen!</small></span>';e.onclick=()=>next();b.append(e)}$('giftsub').textContent=`${ants.length} ants made it. Next: ${LEVELS[save.lv%6].name}.`;$('gift').hidden=false;b.firstChild.focus({preventScroll:true})}
let trans=false;function iris(fn){if(trans)return;trans=true;const i=$('iris');i.className='shut';setTimeout(()=>{fn();setTimeout(()=>{i.className='';trans=false},120)},calm?60:620)}
function next(){if(trans)return;iris(()=>{$('gift').hidden=true;load(save.lv);arrive()})}
function arrive(){mode='arrive';$('hud').hidden=false;q.pos.set(0,13,ZN-6);q.yaw=Math.PI;q.free=true;q.carry=true;q.air=false;dand.visible=true;ants.forEach((a,i)=>{const r=.5*Math.sqrt(i+3),g=i*2.4;a.st=7;a.x=Math.cos(g)*r;a.z=ZN-4+Math.sin(g)*r*.7;a.y=13+R(3);a.t=.9+i*Math.min(.04,2/ants.length);a.vy=0;a.s=0;a.ts=R(.92,1.08)});camSnap=true}
function updArrive(dt,t){const g=height(q.pos.x,q.pos.z),d=q.pos.y-g;q.pos.y-=Math.min(5,1.6+d*.45)*dt;q.pos.x=Math.sin(t*1.3)*.5*Math.min(1,d*.3);q.yaw=Math.PI+Math.sin(t*1.1)*.3*Math.min(1,d*.3);q.headPitch=.15;if(d<.12){q.pos.y=g;q.free=q.carry=false;q.headPitch=0;q.sq.v-=5;sfx.land();ring(q.pos.x,q.pos.z);puff(q.pos.x,g+.1,q.pos.z,14,L.dirt,3,.1,2);mode='play';$('hop').hidden=false;dl=1.6;say(L.name,2.5)}}
let dl=0;
// ---- camera
const cp=V(),ct=V(0,1,0);let camSnap=true;const wp=V(),wt=V();
function camera(dt,t){const tall=cam.aspect<.8?1.22:1,big=1+clamp(ants.length/200,0,1)*.38;let k=4.5;
 if(mode==='title'){const a=Math.sin(t*.25)*.35;wp.set(q.pos.x+Math.sin(a)*4.4*tall,q.pos.y+1.35,q.pos.z+Math.cos(a)*4.4*tall);wt.set(q.pos.x,q.pos.y+(cam.aspect<.8?1.25:1.0),q.pos.z);if(cam.aspect>1.1)wt.x-=1.25;k=3}
 else if(mode==='play'||mode==='arrive'){const z=tall*big;wp.set(q.pos.x*.86+q.vel.x*.1,q.pos.y*.45+7.4*z,q.pos.z+8.6*z);wt.set(q.pos.x*.93+q.vel.x*.16,q.pos.y*.6+.5,q.pos.z-1.9*z+q.vel.z*.12)}
 else if(clS<1){const y=q.pos.y,p=tall;wp.set((4.6+H*.35)*p,H*.55+2.4+y*.35,baseZ+6.5*p+H*.35);wt.set(0,H*.4+y*.28,baseZ-H*.32);k=2.6}
 else{wp.set(1.5*tall,H+1.9,WZ+6*tall);wt.set(cam.aspect>1.1&&mode==='gift'?-1.5:0,H+(mode==='gift'&&cam.aspect<1.1?-.7:.85),WZ);k=2.4}
 if(camSnap){cp.copy(wp);ct.copy(wt);camSnap=false}else{cp.x=damp(cp.x,wp.x,k,dt);cp.y=damp(cp.y,wp.y,k,dt);cp.z=damp(cp.z,wp.z,k,dt);ct.x=damp(ct.x,wt.x,k*1.3,dt);ct.y=damp(ct.y,wt.y,k*1.3,dt);ct.z=damp(ct.z,wt.z,k*1.3,dt)}
 shake=damp(shake,0,9,dt);cam.position.copy(cp);if(!calm)cam.position.y+=Math.sin(t*70)*shake;cam.lookAt(ct);sky.position.copy(cam.position);
 const sx=mode==='climb'||mode==='gift'?0:q.pos.x,sz=mode==='climb'||mode==='gift'?baseZ-1:q.pos.z-3,g=38/2048*4;sun.target.position.set(Math.round(sx/g)*g,0,Math.round(sz/g)*g);sun.position.copy(sun.target.position).add(pv.set(11,19,12))}
// ---- loop
function step(dt){tm+=dt;time.value=tm;music();
 if(mode==='title'){q.vel.set(0,0,0);q.wave=tm%6<2.6?1:0;q.headYaw=Math.sin(tm*.7)*.25}
 else if(mode==='play'){moveQueen(dt,tm);if(ants.length>=need&&!readyP){readyP=true;sfx.ready();say('You did it! Go to the glowing ring!',6)}if(readyP&&ants.length>=need&&!q.air&&Math.hypot(q.pos.x,q.pos.z-baseZ-2)<2.2)startClimb()}
 else if(mode==='arrive')updArrive(dt,tm);
 if(mode==='climb'||mode==='gift')updClimb(dt,tm);
 if(wonT>0&&(wonT-=dt)<=0)gifts();
 updAnts(dt,tm);updItems(dt,tm);q.update(dt,tm);
 if(dand.visible){if(mode==='arrive'){dand.position.set(q.pos.x,q.pos.y+.95,q.pos.z);dand.rotation.z=Math.sin(tm*1.3)*.12}else{dl-=dt;dand.position.y+=dt*4;dand.position.x+=dt*2;dand.rotation.z-=dt*.4;if(dl<0)dand.visible=false}}
 qpos.value.copy(q.pos);const u=pad.material.uniforms;u.k.value=damp(u.k.value,clamp(ants.length/need,0,1),6,dt);const on=ants.length>=need&&mode==='play'?1:0;u.on.value=damp(u.on.value,on,5,dt);beam.material.uniforms.o.value=u.on.value;pad.visible=mode==='play'||mode==='arrive';beam.visible=pad.visible&&u.on.value>.02;
 swarm.draw(ants);camera(dt,tm);hud();hints(dt);labels();
 if((stT-=dt)<0&&mode==='play'){stT=5;const n=clamp(ants.length,2,170);if(n>save.ants){save.ants=n;store()}}}
let stT=5,last=0,ft=16,slow=0,warm=0;
const draw=()=>hq?comp.render():rd.render(scene,cam);
function frame(now){requestAnimationFrame(frame);const raw=now-last;last=now;if(paused||document.hidden)return;const dt=Math.min(.05,Math.max(.001,raw/1000));step(dt);draw();
 if(raw<250&&++warm>50){ft=lerp(ft,raw,.05);if(ft>25)slow+=raw;else slow=Math.max(0,slow-raw);if(slow>1600){slow=0;warm=0;ft=16;if(hq){hq=false;comp?.dispose();comp=null;pr=Math.min(pr,1.5)}else if(pr>.75)pr=Math.max(.75,pr*.8);else return;size()}}}
function togglePause(v){if(mode==='title'||mode==='gift')return;paused=v??!paused;$('pause').hidden=!paused;if(paused){suspend();$('resume').focus()}else{resume();last=performance.now()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){store();suspend();if(mode==='play')togglePause(true)}else if(!paused)resume()});
const snd=()=>{setSound(save.snd);$('snd').setAttribute('aria-pressed',save.snd);$('sndx').style.display=save.snd?'none':'';$('sndw').style.display=save.snd?'':'none'};
$('snd').onclick=()=>{save.snd=!save.snd;snd();store()};$('pz').onclick=()=>togglePause(true);$('resume').onclick=()=>togglePause(false);
$('restart').onclick=()=>{$('sure').hidden=false};$('no').onclick=()=>{$('sure').hidden=true};$('yes').onclick=()=>{save={...save,lv:0,ants:2,up:{feet:0,magnet:0,help:0,twin:0}};store();$('sure').hidden=true;paused=false;$('pause').hidden=true;resume();hint=0;moved=0;iris(()=>{load(0,true);arrive()})};
$('play').onclick=()=>{initAudio();snd();sfx.win();$('title').classList.add('bye');setTimeout(()=>$('title').hidden=true,450);$('hud').hidden=false;$('hop').hidden=false;mode='play';q.idle=0;followA=Math.PI;say(L.name,2.5);if(save.lv===0)hint=0};
load(save.lv,true);snd();if(save.lv>0||save.ants>2){$('play').textContent='Keep playing';$('sub').textContent=`${L.name}. ${save.ants} ants are waiting.`}
window.__game={step,draw,get s(){return{mode,ants,need,q,food,eggs,feasts,bugs,baseZ,clS,clT,placed,save,hq,W}},keys,add(n){for(let i=0;i<n;i++)ants.push(mkAnt(q.pos.x+R(-2,2),q.pos.z+R(1,4)))},hop,load,arrive,stop(){paused=true},info:rd.info};
requestAnimationFrame(t=>{last=t;frame(t)});
