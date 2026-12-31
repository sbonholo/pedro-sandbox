import * as THREE from 'three';
import {G,TIERS,plantTex,padTex,pbr,ready,hull,olMat,inkMat} from './gfx.js';
import {newRun,step,revive,mult,bot,T} from './sim.js';
import {ZONES,FROGS,MISSIONS} from './data.js';
import {World,U,env,blendZone,makeAnchor,makeBee,makeFish,padGeo,leaf} from './world.js';
import {Frog} from './frog.js';
import {sfx,wake,sleep,setSound,music} from './audio.js';
const $=id=>document.getElementById(id), V=THREE.Vector3, lerp=(a,b,k)=>a+(b-a)*k, dmp=(k,dt)=>1-Math.exp(-k*dt), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=n=>Math.floor(n).toLocaleString('en-US');
// ---------- save
const KEY='pedro-lickety-v1';let save={best:0,far:0,coins:0,own:['lick'],skin:'lick',snd:true,tut:0,mi:[0,1,2],ml:[0,0,0,0,0,0,0],runs:0};
try{save={...save,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function toast(t){const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,4500)}
let bad=0;addEventListener('error',()=>{if(!bad++)toast('Something hiccuped. If the game looks stuck, reload the page.')});
// ---------- renderer (graphics choice has its own key, so saved progress is untouched)
const cv=$('c');let R;
try{R=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'})}catch(e){$('load').textContent='This device could not start 3D graphics. Try another browser.';throw e}
R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1.0;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,.1,900);const W=new World(sc);
let asp=1,gq='auto',fps=0;const GK='pedro-lickety-gfx';try{gq=localStorage.getItem(GK)||'auto'}catch(e){}
function size(){G.size(innerWidth,innerHeight,devicePixelRatio||1);asp=innerWidth/innerHeight;cam.aspect=asp;cam.updateProjectionMatrix();W.motes.material.uniforms.px.value=G.h/800}
function tier(n){G.tier=Math.max(0,Math.min(2,n));W.quality(G.q());petN=G.q().petals;size();label()}
const label=()=>{const b=$('gfx');if(b)b.textContent='Graphics: '+(gq==='auto'?`Auto (${G.q().name})`:G.q().name);const f=$('fps');if(f)f.textContent=fps?Math.round(fps)+' frames per second':''};
addEventListener('resize',size);
// ---------- objects
const skin=()=>FROGS.find(f=>f.id===save.skin)||FROGS[0];
const frog=new Frog(skin());frog.root.scale.setScalar(1.12);sc.add(frog.root);
const tN=22,tR=7,tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(new Float32Array((tN+1)*(tR+1)*3),3));tg.setAttribute('normal',new THREE.BufferAttribute(new Float32Array((tN+1)*(tR+1)*3),3));{const ix=[];for(let i=0;i<tN;i++)for(let j=0;j<tR;j++){const a=i*(tR+1)+j,b=a+tR+1;ix.push(a,a+1,b,b,a+1,b+1)}tg.setIndex(ix)}
const tongue=new THREE.Mesh(tg,frog.m.tongue);tongue.frustumCulled=false;tongue.castShadow=true;const tip=new THREE.Mesh(new THREE.SphereGeometry(.34,18,14),frog.m.tongue);sc.add(tongue,tip);hull(tongue,.9);hull(tip,.9);
let tq=0,tw=0,tEnd=new V(),mth=new V(),tHide=true;
function drawTongue(dt,on,end){
 if(on){tEnd.copy(end);tq=Math.min(1,tq+dt*15)}else tq=Math.max(0,tq-dt*9);
 tw*=Math.exp(-dt*7);tHide=tq<=.01;tongue.visible=tip.visible=!tHide;if(tHide)return;frog.mouthPos(mth);
 const P=tg.attributes.position,N=tg.attributes.normal,ex=lerp(mth.x,tEnd.x,tq),ey=lerp(mth.y,tEnd.y,tq),ez=lerp(mth.z,tEnd.z,tq);let dx=ex-mth.x,dy=ey-mth.y,dz=ez-mth.z,L=Math.hypot(dx,dy,dz)||1;const nx=-dy/L,ny=dx/L;
 for(let i=0;i<=tN;i++){const u=i/tN,wb=Math.sin(u*9-U.time.value*34)*tw*Math.sin(u*3.14)*.9,r=.115+.13*Math.pow(1-u,5)+.13*Math.pow(u,9)-Math.min(.035,L*.002);const cx=mth.x+dx*u+nx*wb,cy=mth.y+dy*u+ny*wb,cz=mth.z+dz*u;for(let j=0;j<=tR;j++){const a=j/tR*6.283,c=Math.cos(a),s=Math.sin(a),k=i*(tR+1)+j;P.setXYZ(k,cx+nx*c*r,cy+ny*c*r,cz+s*r);N.setXYZ(k,nx*c,ny*c,s)}}
 P.needsUpdate=N.needsUpdate=true;tip.position.set(ex,ey,ez);tip.scale.setScalar(.75+.35*tq)}
const live=new Map(),pools={};
function get(kind,make){const p=pools[kind]??=[];const o=p.pop()||make();o.userData.kind=kind;o.visible=true;sc.add(o);return o}
function sync(list,kindOf,make,upd){const pre=kindOf===kA?'a':kindOf===kB?'b':'p';for(const e of list){const k=pre+e.id;let o=live.get(k);if(!o){o=get(kindOf(e),()=>make(e));o.userData.b=0;o.userData.dead=0;o.rotation.set(0,0,0);live.set(k,o)}o.userData.seen=fr;upd(o,e)}}
const kA=a=>'a'+a.kind,kB=()=>'bee',kP=()=>'pad';let fr=0;
const padM=new THREE.MeshPhysicalMaterial(pbr(padTex,{color:0x6fe068,vertexColors:true,roughness:1,clearcoat:.45,clearcoatRoughness:.25,side:2})),pg=padGeo(),padRim=new THREE.RingGeometry(.9,1,40,1,.2,5.88).rotateX(-Math.PI/2).translate(0,.082,0);
// flies (little glowing snacks)
const FM=90,flyB=new THREE.InstancedMesh(new THREE.SphereGeometry(.3,14,10),new THREE.MeshStandardMaterial({color:0xffe14a,emissive:0xffc400,emissiveIntensity:1.5,roughness:.3}),FM),flyW=new THREE.InstancedMesh((()=>{const a=new THREE.CircleGeometry(.36,10).scale(.55,1,1).translate(0,.36,0);return a})(),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,side:2,depthWrite:false}),FM*2);flyB.frustumCulled=flyW.frustumCulled=false;const flyO=new THREE.InstancedMesh(flyB.geometry,olMat(1),FM);flyO.instanceMatrix=flyB.instanceMatrix;flyO.frustumCulled=false;sc.add(flyB,flyW,flyO);const O=new THREE.Object3D();
// target ring
const ring=new THREE.Mesh(new THREE.TorusGeometry(1.7,.075,8,48),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,fog:false}));sc.add(ring);let rs=0,rid=0;
const fish=makeFish();fish.visible=false;sc.add(fish);const menace=new THREE.Mesh(new THREE.CircleGeometry(1,28).rotateX(-1.571).scale(2.6,1,.95),new THREE.MeshBasicMaterial({color:0x04202e,transparent:true,opacity:0,depthWrite:false}));menace.position.y=.03;sc.add(menace);
// best-distance flag
const flag=new THREE.Group();{const p=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,7,8),new THREE.MeshStandardMaterial({color:0xfff4dc}));p.position.y=3.3;const f=new THREE.Mesh(leaf(3,.95,.25,6),new THREE.MeshStandardMaterial({color:0xff4f7b,side:2,emissive:0xff4f7b,emissiveIntensity:.3}));f.rotation.z=-1.5;f.position.y=6.2;flag.add(p,f);flag.position.z=-2.4;flag.userData.f=f;sc.add(flag)}
// particles
const PN=900,pd=Array.from({length:PN},()=>({l:0})),ppos=new Float32Array(PN*3),pcol=new Float32Array(PN*4),psz=new Float32Array(PN),pgm=new THREE.BufferGeometry();pgm.setAttribute('position',new THREE.BufferAttribute(ppos,3));pgm.setAttribute('col',new THREE.BufferAttribute(pcol,4));pgm.setAttribute('sz',new THREE.BufferAttribute(psz,1));
const pts=new THREE.Points(pgm,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{px:{value:1}},vertexShader:'attribute vec4 col;attribute float sz;uniform float px;varying vec4 c;void main(){c=col;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=sz*px/-v.z;}',fragmentShader:'varying vec4 c;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.36,d);gl_FragColor=vec4(c.rgb*(1.+.4*smoothstep(.3,.0,d)),a*c.a);}'}));pts.frustumCulled=false;sc.add(pts);let pi=0;const _k=new THREE.Color();
function burst(n,x,y,z,c,o={}){_k.set(c);const sp=o.sp||8;n=Math.round(n*G.q().drops);for(let i=0;i<n;i++){const p=pd[pi++%PN],a=o.up?rnd(.5,2.64):rnd(0,6.283),v=sp*rnd(.35,1);p.x=x+rnd(-.2,.2);p.y=y;p.z=z+rnd(-.3,.3);p.vx=Math.cos(a)*v+(o.vx||0);p.vy=Math.sin(a)*v+(o.vy||0);p.vz=rnd(-.5,.5)*sp;p.g=o.g??14;p.l=p.m=rnd(.6,1)*(o.life||.7);p.s=rnd(.5,1)*(o.s||.5);p.h=0;p.r=_k.r;p.gg=_k.g;p.b=_k.b;p.d=o.d||1.5}}
const rnd=(a,b)=>a+Math.random()*(b-a);
function parts(dt){const tm=U.time.value,h=G.h/(2*Math.tan(cam.fov*.00873));pts.material.uniforms.px.value=h;for(let i=0;i<PN;i++){const p=pd[i];if(p.l<=0){psz[i]=0;continue}p.l-=dt;const f=Math.exp(-p.d*dt);p.vx*=f;p.vz*=f;p.vy=p.vy*f-p.g*dt;if(p.g<8){p.vx+=Math.sin(p.y*1.1+tm*1.7)*Math.cos(p.z*.9)*9*dt;p.vy+=Math.cos(p.x*1.1-tm*1.3)*7*dt}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.08&&p.vy<0&&state!=='title'){p.y=.08;if(p.h++||p.vy>-2){p.l=Math.min(p.l,.12);p.vy=0}else{if(p.g>8&&p.vy<-6&&Math.random()<.2)W.drip(p.x,p.z);p.vy*=-.3;p.vx*=.5;p.vz*=.5;p.s*=.6}}const u=Math.max(0,p.l/p.m);ppos.set([p.x,p.y,p.z],i*3);pcol.set([p.r,p.gg,p.b,Math.min(1,u*2.2)],i*4);psz[i]=p.s*(.35+.65*u)}pgm.attributes.position.needsUpdate=pgm.attributes.col.needsUpdate=pgm.attributes.sz.needsUpdate=true}
// drifting petals: gravity, flutter, wind, the frog's wake; they land, float, and sink
let petN=0;const PM=70,pet=new THREE.InstancedMesh(leaf(.62,.24,.7,3,2),new THREE.MeshStandardMaterial({...pbr(plantTex),roughness:1,side:2}),PM);pet.frustumCulled=false;sc.add(pet);const pw=Array.from({length:PM},()=>({x:rnd(-40,40),y:rnd(0,24),z:rnd(-20,-2),vx:0,vy:0,vz:0,a:rnd(0,6),b:rnd(0,6),f:0,s:rnd(.5,.95)}));const PO=new THREE.Object3D(),pc=new THREE.Color();
function petals(dt,cx,fx,fy){const tm=U.time.value;pet.count=petN;pc.copy(env.leaf).lerp(env.sun,.72).multiplyScalar(1.25);pet.material.color.copy(pc);for(let i=0;i<petN;i++){const p=pw[i];while(p.x<cx-40)p.x+=80;while(p.x>cx+40)p.x-=80;
 if(p.f>0){p.f-=dt;p.vx*=Math.exp(-dt*1.4);p.vz*=Math.exp(-dt*1.4);p.y=p.f<1.5?-.3*(1-p.f/1.5):.06+Math.sin(tm*1.6+p.x)*.03;p.a+=dt*.3;if(p.f<=0){p.y=rnd(20,27);p.x=cx+rnd(-40,40);p.z=rnd(-20,-2);p.vy=0}}
 else{const fl=Math.sin(tm*2.1+p.b*3);p.vx+=((Math.sin(p.y*.35+tm*.6)*1.6+.7+fl*.8)-p.vx)*dt*1.6;p.vz+=(Math.cos(p.x*.3+tm*.5)*.9-p.vz)*dt*1.6;p.vy+=((-1.25-fl*.7)-p.vy)*dt*2.4;const dx=p.x-fx,dy=p.y-fy,q=dx*dx+dy*dy+p.z*p.z*.5;if(q<22&&state==='play'){const k=(1-q/22)*dt*5;p.vx+=s.vx*k*.5+dx*k;p.vy+=s.vy*k*.4+dy*k;p.vz+=p.z*k}p.a+=dt*(1.4+Math.abs(p.vx)*.35);p.b+=dt*(.8+Math.abs(p.vy)*.3);if(p.y<.06&&p.vy<0){p.f=rnd(4,9);W.drip(p.x,p.z,.12)}p.y+=p.vy*dt}
 p.x+=p.vx*dt;p.z+=p.vz*dt;PO.position.set(p.x,p.y,p.z);if(p.f>0)PO.rotation.set(0,p.a,-1.35);else PO.rotation.set(p.b*1.3,p.a,Math.sin(p.b)*1.2);PO.scale.setScalar(p.s);PO.updateMatrix();pet.setMatrixAt(i,PO.matrix)}pet.instanceMatrix.needsUpdate=true}
// ribbon trail
const TN=34,tp=[],trg=new THREE.BufferGeometry();trg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(TN*6),3));trg.setAttribute('col',new THREE.BufferAttribute(new Float32Array(TN*8),4));{const ix=[];for(let i=0;i<TN-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);trg.setIndex(ix)}
const trail=new THREE.Mesh(trg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,vertexShader:'attribute vec4 col;varying vec4 c;void main(){c=col;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 c;void main(){gl_FragColor=c;}'}));trail.frustumCulled=false;sc.add(trail);let ta=0;
function drawTrail(dt,x,y,want,c){ta=lerp(ta,want,dmp(5,dt));tp.unshift([x,y]);if(tp.length>TN)tp.pop();const P=trg.attributes.position,C=trg.attributes.col;_k.set(c);for(let i=0;i<TN;i++){const a=tp[Math.min(i,tp.length-1)],b=tp[Math.min(i+1,tp.length-1)];let dx=a[0]-b[0],dy=a[1]-b[1];const L=Math.hypot(dx,dy)||1,u=1-i/TN,w=.62*u;P.setXYZ(i*2,a[0]-dy/L*w,a[1]+dx/L*w,-.6);P.setXYZ(i*2+1,a[0]+dy/L*w,a[1]-dx/L*w,-.6);for(let j=0;j<2;j++)C.setXYZW(i*2+j,_k.r,_k.g,_k.b,ta*u*u*.6)}P.needsUpdate=C.needsUpdate=true}
// ---------- text pops
const fl=$('float'),pv=new V();function pop(t,x,y,cls=''){while(fl.children.length>7)fl.firstChild.remove();pv.set(x,y,0).project(cam);const e=document.createElement('b');e.textContent=t;e.className=cls;e.style.left=clamp((pv.x*.5+.5)*100,14,86)+'%';e.style.top=clamp((-pv.y*.5+.5)*100,16,86)+'%';fl.append(e);e.onanimationend=()=>e.remove()}
function banner(a,b=''){const e=$('ban');e.querySelector('b').textContent=a;e.querySelector('span').textContent=b;e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}
// ---------- game state
let s=newRun(7),state='title',hold=false,acc=0,ts=1,hit=0,shake=0,zone=0,zk=0,dead=null,eatN=0,eatT=0,comboT=0,px=0,py=1.15,used=false,shopI=0,tutOn=false,wasMission=[];
const cp=new V(1,3,12),cl=new V(0,2,0);let cf=50,first=true;
function show(id){for(const p of['title','shop','over','pause'])$(p).hidden=p!==id;$('hud').hidden=!(state==='play'||state==='pause')}
function clearLive(){for(const[k,o]of live){sc.remove(o);pools[o.userData.kind].push(o)}live.clear()}
function reset(){clearLive();banked=0;wasMission=[];s=newRun((Date.now()^Math.random()*1e9)>>>0);px=s.x;py=s.y;acc=0;dead=null;used=false;zone=0;zk=0;fish.visible=false;frog.root.visible=true;frog.spin=0;tq=0;tp.length=0;ta=0;ts=1;eatN=0;menace.material.opacity=0;music.zone=0;flag.visible=save.far>60;flag.position.x=save.far;first=true;hud(true)}
function title(){reset();state='title';frog.setSkin(skin());frog.yawT=.42;show('title');$('best').textContent=save.best?`Best ${fmt(save.best)}`:'Hold to stick. Let go to fly.';$('coinT').textContent=fmt(save.coins);missions($('mis'));$('gift').hidden=!FROGS.some(f=>!save.own.includes(f.id)&&f.cost<=save.coins)}
function start(){if(state!=='title')return;wake();state='play';frog.yawT=.95;save.runs++;tutOn=save.tut<2;show('');hud(true);hold=true}
function again(){reset();frog.setSkin(skin());state='play';frog.yawT=.95;show('');hud(true);tutOn=save.tut<2;save.runs++;hold=false}
function goalOf(i){const[k,g,t]=MISSIONS[i],n=g(save.ml[i]);return{k,n,t:t.replace('{n}',fmt(n)),rw:30+save.ml[i]*20}}
function missions(el,run){el.replaceChildren(...save.mi.map(i=>{const g=goalOf(i),d=document.createElement('li'),v=run?Math.min(1,(run[g.k]||0)/g.n):0;d.innerHTML='<span></span><em></em><i></i>';d.children[0].textContent=g.t;d.children[1].textContent='+'+g.rw;d.children[2].style.setProperty('--p',v*100+'%');return d}))}
function checkMis(){if(state!=='play')return;save.mi.forEach((i,j)=>{const g=goalOf(i);if((s[g.k]||0)>=g.n&&!wasMission.includes(i)){wasMission.push(i);banner('Goal done!',`${g.t}  +${g.rw} flies`);s.coins+=g.rw;save.ml[i]++;let n=(Math.max(...save.mi)+1)%MISSIONS.length;while(save.mi.includes(n))n=(n+1)%MISSIONS.length;save.mi[j]=n;store();sfx.buy()}})}
let banked=0;
function over(){state='over';const nb=Math.floor(s.score)>save.best;save.best=Math.max(save.best,Math.floor(s.score));save.far=Math.max(save.far,Math.floor(s.dist));save.coins+=s.coins-banked;banked=s.coins;store();
 $('oT').textContent=nb?'New best!':['Gulp!','Splash!','So close!','Fish food!'][Math.floor(Math.random()*4)];$('over').classList.toggle('nb',nb);$('oD').textContent=fmt(s.dist)+' m';$('oF').textContent='+'+fmt(s.coins);$('oB').textContent=fmt(save.best);$('coinO').textContent=fmt(save.coins);
 const c=$('cont');c.hidden=used||save.coins<40;missions($('misO'),s);show('over');const t0=performance.now(),S=Math.floor(s.score);(function up(){const u=Math.min(1,(performance.now()-t0)/900);$('oS').textContent=fmt(S*(1-(1-u)**3));if(u<1&&state==='over')requestAnimationFrame(up)})();if(nb)burst(60,cl.x,cl.y+3,0,0xffd23f,{sp:14,life:1.4})}
function cont(){save.coins-=40;store();used=true;revive(s);dead=null;fish.visible=false;frog.root.visible=true;state='play';show('');px=s.x;py=s.y;hold=false}
function pause(v){if(v&&state==='play'){state='pause';hold=false;label();show('pause');sleep()}else if(!v&&state==='pause'){state='play';show('');wake();last=performance.now()}}
// shop
function shop(){state='shop';shopI=Math.max(0,FROGS.findIndex(f=>f.id===save.skin));show('shop');draw()}
function draw(){const f=FROGS[shopI],own=save.own.includes(f.id);frog.setSkin(f);frog.squash(-5);frog.yawT=.15;$('sN').textContent=f.name;$('sC').textContent=fmt(save.coins);$('sP').textContent=own?(save.skin===f.id?'Playing as this frog':'Yours'):`${fmt(f.cost)} flies`;const b=$('sB');b.textContent=own?'Play':save.coins>=f.cost?'Get frog':`Need ${fmt(f.cost-save.coins)} more`;b.disabled=!own&&save.coins<f.cost;$('dots').replaceChildren(...FROGS.map((g,i)=>{const d=document.createElement('i');d.style.background='#'+g.body.toString(16).padStart(6,'0');if(i===shopI)d.className='on';return d}))}
const B=(id,f)=>$(id).addEventListener('click',e=>{e.stopPropagation();wake();sfx.ui();f()});
B('bShop',shop);B('sL',()=>{shopI=(shopI+FROGS.length-1)%FROGS.length;draw()});B('sR',()=>{shopI=(shopI+1)%FROGS.length;draw()});B('sX',()=>title());
B('sB',()=>{const f=FROGS[shopI];if(save.own.includes(f.id)){save.skin=f.id;store();title()}else if(save.coins>=f.cost){save.coins-=f.cost;save.own.push(f.id);save.skin=f.id;store();sfx.buy();frog.flip();frog.squash(8);burst(50,s.x,2,1,f.body,{sp:12,life:1.1});draw()}});
B('go',()=>{hold=false;again()});B('home',title);B('cont',cont);B('bP',()=>pause(true));B('res',()=>pause(false));B('quit',()=>{wake();save.coins+=s.coins-banked;store();title()});
B('gfx',()=>{const o=['auto','0','1','2'];gq=o[(o.indexOf(gq)+1)%4];try{localStorage.setItem(GK,gq)}catch(e){}G.scale=1;tier(gq==='auto'?best:+gq)});
const snd=()=>{for(const b of document.querySelectorAll('.snd')){b.setAttribute('aria-pressed',save.snd);b.setAttribute('aria-label',save.snd?'Sound on':'Sound off')}setSound(save.snd)};document.querySelectorAll('.snd').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();save.snd=!save.snd;store();wake();snd()}));snd();
// input: one finger, anywhere
addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;wake();if(state==='title')start();else if(state==='play')hold=true});
for(const n of['pointerup','pointercancel','blur'])addEventListener(n,()=>{hold=false});
addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
addEventListener('keydown',e=>{const k=e.code;if(k==='Escape'||k==='KeyP'){pause(state==='play');return}if(state==='shop'){if(k==='ArrowLeft')$('sL').click();if(k==='ArrowRight')$('sR').click();return}if(k!=='Space'&&k!=='ArrowUp')return;if(document.activeElement?.tagName==='BUTTON'&&state!=='play')return;e.preventDefault();if(e.repeat)return;wake();if(state==='title')start();else if(state==='play')hold=true;else if(state==='over')again();else if(state==='pause')pause(false)});
addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='ArrowUp')hold=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause(true);sleep()}else if(state!=='pause')last=performance.now()});
// ---------- events from the rules
function events(){for(const e of s.ev){const x=e.x,y=e.y;switch(e.k){
 case'jump':sfx.jump();frog.squash(9);burst(14,x,.4,0,0xbff5ff,{up:1,sp:8});W.ripple(x);break;
 case'grab':sfx.grab();tw=.9;tq=.25;frog.squash(5);{const o=live.get('a'+e.a.id);if(o)o.userData.b=1}burst(9,e.a.x,e.a.y-.5,0,{bloom:0xffb3d0,moth:0xd9c8ff,brittle:0xe8b070,boost:0xffe060}[e.a.kind],{sp:5,g:5,s:.42});break;
 case'miss':sfx.miss();break;
 case'release':sfx.release();frog.squash(4);frog.flip();break;
 case'drop':break;
 case'perfect':sfx.perfect(e.n);frog.squash(8);frog.flip(e.n%4===0?2:1);burst(22,x,y,0,0xffd23f,{sp:11,vx:s.vx*.25,vy:s.vy*.25,g:6,s:.5});pop(e.n>2?`Golden x${e.n}`:'Golden!',x,y+2,'gold');shake=Math.max(shake,.18);if(tutOn&&++save.tut>=2){tutOn=false;store();banner('You got it!','Go as far as you can')}break;
 case'loop':sfx.loop();pop(`Loop! +${e.p}`,x,y+2,'pink');break;
 case'boost':sfx.boost();shake=.3;break;
 case'snap':sfx.snap();burst(20,e.a.x,e.a.y,0,0xc98a4a,{sp:7});break;
 case'eat':eatN=eatT>0?eatN+1:0;eatT=1.1;sfx.eat(eatN,e.f.big);frog.squash(2.5);burst(e.f.big?26:6,e.f.x,e.f.y,0,0xffe14a,{sp:e.f.big?11:5,g:3,s:.36,life:.5});if(e.f.big)pop('+10 flies',x,y+2,'gold');break;
 case'heal':pop('+1 heart',x,y+3,'pink');break;
 case'fever':sfx.fever();banner('Super Slurp!','Bounce on water, bash the bees');shake=.4;burst(50,x,y,0,0xff7ad1,{sp:16,g:2,life:1});break;
 case'ouch':sfx.ouch();shake=.6;hit=.09;frog.squash(-9);frog.flip(1);burst(16,e.b.x,e.b.y,0,0xffffff,{sp:9});pop('Ouch!',x,y+2,'red');break;
 case'smash':sfx.smash();shake=.35;hit=.05;burst(26,e.b.x,e.b.y,0,0xffc21a,{sp:13});pop('+'+e.p,x,y+2,'gold');break;
 case'bounce':sfx.bounce();frog.squash(-10);burst(18,x,.3,0,0xc9f7ff,{up:1,sp:10});W.ripple(x);{const o=e.p&&live.get('p'+e.p.id);if(o)o.userData.b=1}break;
 case'zone':zone=e.z;music.zone=e.z;banner(ZONES[e.z%ZONES.length].name,`${fmt(e.z*T.zone)} m`);break;
 case'dead':dead={t:0,f:-1,y:s.y,vy:e.bee?9:s.vy*.2,bee:e.bee,x:s.x};tq=0;if(!e.bee)splash(s.x);break;
 case'revive':sfx.fever();splash(x);break;}}s.ev.length=0}
function splash(x){burst(46,x,.2,0,0xdffaff,{up:1,sp:15,s:.6,life:1});W.ripple(x);sfx.bounce()}
// ---------- hud
let hc={};function hud(f){const v={score:fmt(s.score),flies:fmt(s.coins),mult:mult(s)>1?'x'+mult(s):'',hp:s.hp};for(const k of['score','flies','mult'])if(f||hc[k]!==v[k]){$(k).textContent=v[k];if(k==='mult'&&v[k]){$(k).classList.remove('b');void $(k).offsetWidth;$(k).classList.add('b')}}
 if(f||hc.hp!==v.hp)[...$('hp').children].forEach((e,i)=>e.classList.toggle('off',i>=v.hp));hc=v;const m=s.fever>0?s.fever/T.feverTime:s.meter/T.feverNeed;$('mt').style.transform=`scaleX(${clamp(m,0,1).toFixed(3)})`;$('mw').classList.toggle('on',s.fever>0)}
function tip2(){let t='';if(state==='play'){if(s.mode==='sit')t='Hold anywhere to leap';else if(tutOn&&s.mode==='air'&&s.target&&s.vy<6&&!hold)t='Hold to stick your tongue';else if(tutOn&&s.mode==='swing')t=s.gold?'Golden tongue. Let go!':'Keep holding...'}const e=$('tip');if(e.textContent!==t){e.textContent=t;e.hidden=!t;e.classList.toggle('g',s.gold)}return tutOn&&((s.gold&&s.mode==='swing')?.07:(s.mode==='air'&&!hold&&s.target&&s.vy<6&&s.grabs<4)?.12:1)||1}
// ---------- frame
let last=performance.now(),slow=0,fn=0,late=0,best=0,was=0,t0=0;const DT=1/120,av=new V();
function frame(now){requestAnimationFrame(frame);const raw=(now-last)/1000;last=now;tickFrame(Math.min(.05,Math.max(0,raw)),raw)}
function tickFrame(dt,raw=dt){
 if(state==='pause')return;fr++;
 fn++;if(raw<.2&&raw>0){slow=slow?lerp(slow,raw,.04):raw;fps=1/slow}
 // automatic mode: if frames run long, first render fewer pixels, then step a level down
 if(gq==='auto'&&window.__q===undefined&&raw<.2&&raw>0){late=raw>.0215?late+1:Math.max(0,late-.5);if(late>55){late=-90;if(was&&slow>.0325&&slow<.0345&&slow>was*.94){G.scale=1;best=t0;tier(t0);late=-1e9;return tickFrame(dt,0)}if(!was)t0=G.tier;was=slow;if(G.scale>.75){G.scale=G.scale>.9?.85:.72;size()}else if(G.tier<2){G.scale=1;best=G.tier+1;tier(best)}}}
 let k=1;if(state==='play'){k=tip2();if(hit>0){hit-=dt;k=.05}}ts=lerp(ts,k,k<ts?dmp(30,dt):dmp(12,dt));
 const g=dt*ts;U.time.value+=lerp(dt,g,.5);
 let ox=s.x,oy=s.y;
 if(state==='play'&&!dead){acc+=g;const h=window.__bot?bot(s,.85):hold;while(acc>=DT){acc-=DT;ox=s.x;oy=s.y;step(s,DT,h);if(s.mode==='dead')break}events();checkMis();const a=acc/DT;px=lerp(ox,s.x,a);py=lerp(oy,s.y,a)}
 if(eatT>0)eatT-=dt;
 const sw=s.mode==='swing'&&s.a;let fx=px,fy=py;
 if(dead){const d=dead;d.t+=dt;if(d.f<0){d.vy-=24*dt;d.y+=d.vy*dt;d.x+=3*dt;if(d.y<.3){if(d.bee)splash(d.x);d.f=0;sfx.dead()}}else{d.f+=dt;d.y=lerp(d.y,-.1,dmp(5,dt));
   const u=clamp((d.f-.28)/1.15,0,1);fish.visible=u>0&&u<1;const fyy=-7+Math.sin(u*3.14)*11.5;fish.position.set(d.x,fyy,0);fish.rotation.z=-(u-.5)*1.1;fish.rotation.y=-.55;const op=u<.42?.75:Math.max(0,.75-(u-.42)*14);fish.userData.j.forEach(h=>h.rotation.z=-h.userData.d*-op);
   if(u>.3&&u<.5)d.y=fyy+.5;if(u>.47&&frog.root.visible){frog.root.visible=false;shake=.7;burst(20,d.x,fyy+1.5,0,0xffffff,{sp:9})}if(d.f>.3&&!d.s1){d.s1=1;splash(d.x)}if(u>.93&&!d.s2){d.s2=1;splash(d.x)}
   if(d.f>1.75&&state==='play')over()}fx=d.x;fy=d.y}
 frog.root.position.set(fx,fy,0);
 // look at the next flower
 const t=s.target,lx=t?clamp((t.x-fx)/12,-1,1):0,ly=t?clamp((t.y-fy)/12,-1,1):0;
 frog.update(Math.min(dt,g+.002*(state!=='play')+(state!=='play'?dt:0)),{mode:dead?'air':s.mode,vx:s.vx,vy:dead?-9:s.vy,ax:sw?fx-s.a.x:0,ay:sw?s.a.y-fy:1,gold:s.gold,scared:!!dead||(s.mode==='air'&&fy<3&&s.vy<-4),hurt:s.stun>0,lookX:state==='play'?lx:Math.sin(U.time.value*.7)*.4,lookY:state==='play'?ly:.1});
 if(state==='title'&&Math.random()<dt*.25){frog.squash(5);W.ripple(s.x)}
 frog.root.updateMatrixWorld(true);if(sw)av.set(s.a.x,s.a.y-.75,.1);drawTongue(Math.max(g,dt*.3),!!sw,av);
 // actors
 const time=U.time.value;
 sync(s.anchors,kA,a=>makeAnchor(a.kind),(o,a)=>{const u=o.userData;u.b*=Math.exp(-dt*4);const on=s.a===a;if(a.dead){u.dead+=dt;u.body.position.y-=(10*u.dead+2)*dt;u.body.rotation.z+=dt*3}else u.body.position.y=0;
   o.position.set(a.x,a.y,0);const body=u.body;const lean=on?clamp((s.x-a.x)*.045,-.5,.5):Math.sin(time*1.4+a.ph)*.07;if(!a.dead)body.rotation.z=lean+Math.sin(time*26)*u.b*.22;const p=1+u.b*.3*Math.sin(u.b*9)+(t===a&&!on?Math.sin(time*7)*.05:0);body.scale.setScalar(p);
   if(u.w)u.w.forEach(w=>{w.rotation.x=w.userData.d*(.55+Math.sin(time*(on?34:18)+a.ph)*.65)});if(a.kind==='brittle'&&on)body.position.x=Math.sin(time*60)*.09*Math.min(1,a.hold)});
 sync(s.bees,kB,makeBee,(o,b)=>{const u=o.userData;if(b.dead){u.dead+=dt;o.position.x+=16*dt;o.position.y+=(12-40*u.dead)*dt;o.rotation.z+=dt*14}else{o.position.set(b.x,b.y,0);o.rotation.z=Math.cos(time*b.sp+b.ph)*.18;o.rotation.y=.35;o.scale.setScalar(1.05+Math.sin(time*12)*.02)}u.w.forEach(w=>w.rotation.x=w.userData.d*(.7+Math.sin(time*60)*.6))});
 sync(s.pads,kP,()=>{const m=new THREE.Mesh(pg,padM);m.receiveShadow=true;m.add(new THREE.Mesh(padRim,inkMat));return m},(o,p)=>{const u=o.userData;u.b*=Math.exp(-dt*3.2);o.scale.set(p.r,2.2,p.r);o.children[0].scale.set(1+.065/p.r,1,1+.065/p.r);o.position.set(p.x,.1-Math.sin(u.b*8)*u.b*.55,0);o.rotation.y=p.id*1.7;o.rotation.z=Math.sin(time*1.2+p.id)*.025});
 for(const[k,o]of live)if(o.userData.seen!==fr){sc.remove(o);pools[o.userData.kind].push(o);live.delete(k)}
 let n=0;for(const f of s.flies){if(n>=FM)break;const x=f.x+Math.sin(time*3+f.ph)*.12,y=f.y+Math.sin(time*5+f.ph)*.16,z=.1,k=f.big?2.3+Math.sin(time*6)*.15:1;O.position.set(x,y,z);O.rotation.set(0,0,0);O.scale.setScalar(k);O.updateMatrix();flyB.setMatrixAt(n,O.matrix);for(let j=0;j<2;j++){const d=j?1:-1;O.position.set(x+d*.08*k,y+.1*k,z+.14*k);O.rotation.set(0,Math.sin(time*50+f.ph)*.5*d,-d*(.75+Math.sin(time*50+f.ph)*.3));O.updateMatrix();flyW.setMatrixAt(n*2+j,O.matrix)}n++}
 flyB.count=flyO.count=n;flyW.count=n*2;flyB.instanceMatrix.needsUpdate=flyW.instanceMatrix.needsUpdate=true;
 // ring on next flower
 const vis=state==='play'&&t&&!sw&&!dead;if(vis&&rid!==t.id){rid=t.id;rs=1.9}rs=lerp(rs,1,dmp(12,dt));ring.visible=!!vis;if(vis){ring.position.set(t.x,t.y-.4,.6);ring.scale.setScalar(rs*(1+Math.sin(time*7)*.05));ring.material.opacity=.85*(2-rs)}
 flag.userData.f.rotation.y=Math.sin(time*3)*.35;
 menace.position.x=lerp(menace.position.x,fx,dmp(4,dt));menace.material.opacity=lerp(menace.material.opacity,state==='play'&&s.mode!=='sit'&&s.fever<=0?clamp((7-fy)/6,0,.42):0,dmp(6,dt));
 const sp=Math.hypot(s.vx,s.vy),fc=[0xff5fa2,0xffb12e,0x4fd8ff,0x9b7bff][Math.floor(time*8)%4];
 if(state==='play'&&!dead){if(g>.0005)drawTrail(dt,fx,fy,s.fever>0?1.5:s.gold?1:s.mode==='air'?clamp(.15+s.flow*.12,0,1):.15,s.fever>0?fc:s.flow>2?0xffd23f:0xffffff);if(s.fever>0&&Math.random()<dt*50)burst(1,fx-.5,fy,0,fc,{sp:3,g:2,s:.6});else if(s.gold&&Math.random()<dt*60)burst(1,fx,fy,.3,0xffd23f,{sp:3,g:1,s:.4})}
 W.front.m.visible=state!=='title'&&state!=='shop';trail.visible=state==='play'&&!dead;parts(g+(state!=='play'?dt*.8:0));petals(Math.max(g,dt*.25),cp.x,fx,fy);
 frog.m.body.emissive.set(fc);frog.m.body.emissiveIntensity=lerp(frog.m.body.emissiveIntensity,s.fever>0?.45:0,dmp(8,dt));
 blendZone(zone,dmp(state==='title'?6:.9,dt),dt);music.heat=lerp(music.heat,s.fever>0?1:clamp(s.flow/8,0,.7),.05);
 // camera
 const por=clamp((1.25-asp)/.8,0,1);let tx,ty,tz,lx2,ly2,fv,kc=4.2;
 if(state==='title'){tx=fx+lerp(-1.2,1.1,por);ty=2.9;tz=lerp(9,11.6,por);lx2=fx+lerp(-2.6,.15,por);ly2=lerp(2,1.6,por);fv=44;kc=3}
 else if(state==='shop'){tx=fx+.5;ty=2.4;tz=lerp(7.6,9.4,por);lx2=fx;ly2=lerp(1.2,1.25,por);fv=44;kc=5}
 else if(dead){tx=fx+1;ty=5;tz=lerp(17,24,por);lx2=fx;ly2=2.6;fv=46;kc=3}
 else{const v=clamp(sp/T.vMax,0,1);tx=fx+lerp(4.5,3.4,por);ty=lerp(8.3,9.4,por)+(fy-7)*.22;tz=lerp(24.5,31,por)+v*3;lx2=fx+lerp(6.6,4.7,por);ly2=lerp(7.6,8.8,por)+(fy-7)*.3;fv=lerp(46,54,por)+v*5}
 if(first){cp.set(tx,ty,tz);cl.set(lx2,ly2,0);cf=fv;first=state!=='title'?false:false}
 // x follows tightly while playing so nothing smears; the rest eases
 const kx=dmp(state==='play'&&!dead?9:kc,dt),ky=dmp(kc,dt),vx=state==='play'&&!dead?s.vx*ts/9*.9:0;cp.x=lerp(cp.x,tx+vx,kx);cp.y=lerp(cp.y,ty,ky);cp.z=lerp(cp.z,tz,ky);cl.x=lerp(cl.x,lx2+vx,kx);cl.y=lerp(cl.y,ly2,ky);cf=lerp(cf,fv,dmp(3,dt));
 shake*=Math.exp(-dt*7);const sh=reduce?0:shake;cam.position.set(cp.x+Math.sin(time*71)*sh*.5,cp.y+Math.sin(time*93)*sh*.5,cp.z);cam.lookAt(cl);cam.rotation.z+=Math.sin(time*57)*sh*.012;if(Math.abs(cam.fov-cf)>.01){cam.fov=cf;cam.updateProjectionMatrix()}
 cam.updateMatrixWorld();W.update(cp.x,cam,fx,fy);if(state==='play'&&fr%2)hud();
 G.render(cam,fr);
}
G.hide.push(ring,menace);
function boot(){G.init(R,sc);const f=window.__q;tier(f===undefined?0:f);title();store();tickFrame(.016);
 if(f===undefined){if(gq!=='auto')tier(+gq);else{ // time a few real frames on this device and pick a level
  const g=R.getContext(),px=new Uint8Array(4),time=()=>{let m=1e9;for(let i=0;i<6;i++){const t=performance.now();tickFrame(.016);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);if(i>1)m=Math.min(m,performance.now()-t)}return m};
  let m=time();if(m>13){tier(1);m=time();if(m>16)tier(2)}best=G.tier}}
 slow=0;fn=0;label();$('load').hidden=true;last=performance.now();requestAnimationFrame(frame);expose()}
window.licketyBack=()=>{if(state==='play'){pause(true);return true}if(state==='pause'){pause(false);return true}if(state==='shop'||state==='over'){title();return true}return false};
ready.then(()=>new Promise(r=>setTimeout(r,40))).then(boot).catch(e=>{$('load').textContent='The graphics could not start here. Please reload, or try another browser.';throw e});
function expose(){window.__lick={G,R,get s(){return s},get state(){return state},get fps(){return fps},tick:tickFrame,save,kill(){s.y=.5;s.vy=-5;s.pads.length=0;s.a=null;s.mode='air';s.fever=0},zone(z){zone=z},warp(d){s.genX=d;s.x=s.dist=d;s.anchors.length=s.flies.length=s.bees.length=s.pads.length=0;s.n=1;s.prevY=13;s.y=12;s.vx=16;s.vy=5;s.mode='air';s.a=null;s.last=null;px=d;cp.x=cl.x=d}};}
