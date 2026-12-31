import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {lit,ao,grade,G} from './gfx.js';import {sky} from './sky.js';
import {World,LEVELS,ENDLESS,RAD,wrap} from './logic.js';
import * as Mo from './models.js';import {make} from './tex.js';import * as Au from './audio.js';
const $=q=>document.querySelector(q),PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function toast(s){const t=$('#toast');t.textContent=s;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,4200)}
addEventListener('error',()=>toast('Something jammed in the machine. Reload to restart it.'));addEventListener('unhandledrejection',()=>toast('Something jammed in the machine. Reload to restart it.'));
// ---- save
const SAVE='pedro-gear-up';let S={open:1,stars:{},time:{},bolts:0,skin:0,own:[0],best:0,mute:false};try{S={...S,...JSON.parse(localStorage.getItem(SAVE)||'{}')}}catch{}
const save=()=>{try{localStorage.setItem(SAVE,JSON.stringify(S))}catch{}};
const SEEDS=[2,4,3,23,19,27];
const SKINS=[['Rivet',0xf2452e,0xffdb2e,0],['Mint',0x35b98f,0xf6f1e4,60],['Bluebell',0x2f6fe0,0xff8a3c,120],['Grape',0x8a45d6,0xb6f04a,200],['Snowcap',0xf2f4f5,0xe23b3b,300],['Shadow',0x24282e,0xff4f8b,450],['Goldie',0xe9a91b,0x233a8c,700],['Chrome',0xcfd8de,0x17c3d6,1000]];
const L_=(wall,tower,paint,paint2,edge,top,hor,shd,sun,extra)=>({wall,tower,paint,paint2,edge,top,hor,lit:0xffffff,shd,sun,star:0,sunI:3.6,hemi:1.15,env:.75,beam:paint,pipe:paint2,rim:hor,...extra});
const THEMES=[
 L_(0xfff0da,0x1f9c92,0xe8502c,0xffb21c,0x2f6ff0,0x1f6fd6,0xcfeaf6,0x7f9fd0,0xffe9bd),
 L_(0xf2f6fa,0xd9cdb4,0x2478d8,0xffb81f,0x2f7af0,0x1a78e0,0xd6f0fb,0x86a8da,0xfff2cf),
 L_(0xffe2b8,0x2a6cc4,0x259a58,0xff9f1c,0xff7a1c,0x4668c0,0xffcf8c,0x9a6a94,0xffb560,{lit:0xffe6bc,sunI:3.8}),
 L_(0xe9f2d2,0x5f9a72,0xdc3a36,0xffc41c,0x8142de,0x2a8fb4,0xe2f5cc,0x7fa79a,0xfff0b0),
 L_(0xdcecff,0x58b2ea,0x1c74cc,0xff7426,0xff4a82,0x2f86d8,0xeaf7ff,0x8fb2e2,0xf4fbff,{sunI:3.3,env:.9}),
 L_(0xc88ea8,0x5c3fae,0xff6a22,0x22c0b6,0x22b2dc,0x3a2470,0xff8a5c,0x6a2f74,0xff9a58,{lit:0xffc09a,star:.5,sunI:3.4,hemi:.95,env:.8}),
 L_(0x7f96d8,0x2f54bc,0xffa31c,0xe8407e,0x24c497,0x0a1444,0x46589e,0x26357a,0xbfd0ff,{lit:0x9fb2ea,star:1,fog:0x2a3a7c,sunI:2.8,hemi:.95,env:.8})];
// ---- renderer
let ren;try{ren=new T.WebGLRenderer({canvas:$('#c'),antialias:false,powerPreference:'high-performance'})}catch{$('#nogl').hidden=false;throw 0}
ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.12;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.3,220);scene.fog=new T.Fog(0xffffff,26,190);
const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight(),hot=new T.PointLight(0xff5a14,0,26,1.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-13,right:13,top:15,bottom:-13,near:1,far:50});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.radius=2.5;scene.add(hemi,sun,sun.target,hot);
const Sky=sky(ren);scene.add(Sky.dome);
const touch=matchMedia('(pointer:coarse)').matches;let q=S.gq??(touch?1:2),comp,bloom,occ,fin;
{const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});comp=new EffectComposer(ren,rt);comp.addPass(new RenderPass(scene,cam));occ=ao(scene,cam,()=>[shafts,Sky.dome,ring,...words,...Mo.inks]);comp.addPass(occ);bloom=new UnrealBloomPass(new T.Vector2(256,256),.24,.55,1.05);comp.addPass(bloom);comp.addPass(new OutputPass());fin=grade();comp.addPass(fin)}
let vw=0,vh=0;function size(){vw=innerWidth;vh=innerHeight;const d=Math.min(devicePixelRatio||1,[1,1.5,2][q]);ren.setPixelRatio(d);ren.setSize(vw,vh,false);comp.setPixelRatio(d);comp.setSize(vw,vh);bloom.enabled=q>0;occ.enabled=q>1;const sm=q?2048:1024;if(sun.shadow.mapSize.x!==sm){sun.shadow.mapSize.set(sm,sm);sun.shadow.map?.dispose();sun.shadow.map=null}cam.aspect=vw/vh;cam.fov=vw<vh?54:42;cam.updateProjectionMatrix()}addEventListener('resize',size);
// ---- materials
const X=make(),nv=v=>new T.Vector2(v,v),Ph=(c,r,me,o)=>lit(new T.MeshStandardMaterial({color:c,roughness:r,metalness:me,...o})),
 tx=(t,n=1)=>({map:t.map,normalMap:t.normalMap,roughnessMap:t.roughnessMap,metalnessMap:t.roughnessMap,normalScale:nv(n)}),box=(mt,k=.5)=>{mt.userData.box=k;return mt},
 pt=(c,o)=>box(Ph(c,1,1,{...tx(X.paint),...o})),glow=(c,e,i)=>Ph(c,.35,0,{emissive:e,emissiveIntensity:i}),
 gloss=(c,k=.6)=>box(lit(new T.MeshPhysicalMaterial({color:c,...tx(X.paint,.35),roughness:1,metalness:1,clearcoat:1,clearcoatRoughness:.12})),k);
const m={deck:Ph(0xe9dcc2,1,1,tx(X.deck)),deckHi:Ph(0xf4efe4,1,1,tx(X.deck)),edge:pt(0),go:Ph(0x3fcf74,1,1,tx(X.deck)),goE:pt(0x14934a),move:pt(0xffc414),foe:gloss(0x8a2be8),foeEye:glow(0x400000,0xff4020,3),hazard:Ph(0xffffff,1,1,tx(X.hazard)),
 paint:pt(0),paint2:pt(0),yellow:pt(0xffbe18),steel:box(Ph(0xdfe6ec,1,1,tx(X.steel)),1),chrome:Ph(0xf4f8fb,.13,1),dark:box(Ph(0x3a4054,1,.9,tx(X.steel)),1),black:Ph(0x0d1016,.18,.2),copper:box(Ph(0xf08650,1,1,tx(X.copper))),brass:box(Ph(0xffc652,1,1,tx(X.copper,.5))),
 belt:Ph(0xffffff,1,0,{...tx(X.belt),metalnessMap:null}),wood:Ph(0xffffff,1,1,tx(X.wood)),rust:box(Ph(0xc8602e,1,.8,tx(X.copper,1.3))),red2:gloss(0xe22a20),
 red:glow(0x400000,0xff2a1a,3),green:glow(0x004000,0x30ff7a,2.4),lampOff:glow(0x5b1a14,0xff3a1a,.8),lampOn:glow(0xffffff,0xffdf9a,3),furnace:glow(0x401000,0xff6418,3.2),dial:glow(0xfff8e6,0xfff2d0,.2),
 panel:Ph(0,1,1,tx(X.panel,1.1)),wall:Ph(0,.88,0,{map:X.wall,emissiveMap:X.wallE,emissive:0xffffff,side:T.BackSide,alphaTest:.5}),beam:pt(0),beam2:box(Ph(0,1,1,tx(X.copper))),pipe:pt(0),shade:pt(0x2f7a6c,{side:T.DoubleSide}),
 bot:gloss(0xe8502a,1),hat:gloss(0xffc21a,1),eye:glow(0x0a2a30,0x7fefff,3),gold:Ph(0xffc62e,.2,1,{emissive:0xff9a00,emissiveIntensity:.42}),bolt:Ph(0xffd040,.22,1,{emissive:0xff9c00,emissiveIntensity:.36}),scarf:Ph(0xffffff,.85,0,{side:T.DoubleSide})};
for(const k of['map','normalMap','roughnessMap'])X.hazard[k].repeat.set(1,4);
const sunDir=new T.Vector3(-.55,.42,-.72);
function theme(t){m.wall.color.set(t.wall);m.wall.emissive.set(t.hor);m.wall.emissiveIntensity=.7;m.panel.color.set(t.tower);m.edge.color.set(t.edge);m.paint.color.set(t.paint);m.paint2.color.set(t.paint2);m.beam.color.set(t.beam);m.beam2.color.set(t.paint2);m.pipe.color.set(t.pipe);m.shade.color.set(t.paint);scene.fog.color.set(t.fog??t.hor);G.uRim.value.set(t.rim);hemi.color.set(t.hor).lerp(new T.Color(0xffffff),.35);hemi.groundColor.set(t.shd).multiplyScalar(.8);hemi.intensity=t.hemi;sun.color.set(t.sun);sun.intensity=t.sunI;scene.environment=Sky.set({top:t.top,hor:t.hor,lit:t.lit,shd:t.shd,sun:t.sun,star:t.star},sunDir);scene.environmentIntensity=t.env;ren.shadowMap.needsUpdate=true}
const skin=i=>{m.bot.color.set(SKINS[i][1]);m.hat.color.set(SKINS[i][2]);m.scarf.color.set(SKINS[i][2])};
// ---- scenery that repeats as you climb
const TH=12,HH=24,towers=[],halls=[];for(let i=0;i<5;i++){const g=Mo.towerChunk(m,TH);towers.push(g);scene.add(g)}for(let i=0;i<4;i++){const g=Mo.hallChunk(m,HH);halls.push(g);scene.add(g)}
const cap=new T.Group();{const a=(g,mt)=>{const o=Mo.mesh(g,mt);cap.add(o)};a(new T.SphereGeometry(6.6,60,16,0,7,0,PI/2).scale(1,.42,1),m.copper);a(Mo.merge([0,1,2].map(i=>Mo.at(Mo.cyl(.9,7,24,.7),Math.sin(i*2.1)*3,4.5,Math.cos(i*2.1)*3))),m.panel);a(Mo.merge([0,1,2].map(i=>Mo.at(new T.TorusGeometry(.78,.14,10,28),Math.sin(i*2.1)*3,7.9,Math.cos(i*2.1)*3,PI/2))),m.brass);scene.add(cap)}
// molten metal: cooling crust plates over bright liquid
const lavaU={t:{value:0},fog:{value:new T.Color()},sd:{value:sunDir}};const lava=new T.Mesh(new T.CircleGeometry(33,64).rotateX(-PI/2),new T.ShaderMaterial({uniforms:lavaU,vertexShader:'varying vec3 w;varying float d;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 v=viewMatrix*p;d=-v.z;gl_Position=projectionMatrix*v;}',
 fragmentShader:`varying vec3 w;varying float d;uniform float t;uniform vec3 fog,sd;vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i).x,h2(i+vec2(1,0)).x,f.x),mix(h2(i+vec2(0,1)).x,h2(i+1.).x,f.x),f.y);}float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3)*.15+n(p*9.1)*.08;}
 float vo(vec2 p){vec2 g=floor(p),f=fract(p);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j),q=o+.5+.42*sin(t*.35+6.28*h2(g+o))-f;float e=length(q);if(e<a){b=a;a=e;}else if(e<b)b=e;}return b-a;}
 void main(){vec2 p=w.xz*.24+vec2(t*.05,-t*.035);vec2 q=p+(vec2(fb(p*1.6+t*.06),fb(p*1.6+9.-t*.05))-.5)*1.5;float e=vo(q),z=fb(p*3.),R=length(w.xz),hot=smoothstep(1.8,0.,R-6.6)*.35+(fb(p*.45-t*.04)-.45)*.9;float c=smoothstep(.05+hot*.6,.26+hot*.6,e+z*.12-.05);
  float gx=fb(p*3.+vec2(.05,0.))-z,gz=fb(p*3.+vec2(0.,.05))-z;vec3 N=normalize(vec3(-gx*9.,1.,-gz*9.)),V=normalize(cameraPosition-w);
  vec3 L=mix(vec3(1.05,.13,.006),vec3(1.9,.52,.045),smoothstep(.13,0.,e)*.6+.4*fb(q*2.+t*.2));vec3 K=vec3(.075,.045,.05)*(.5+1.1*z)+fog*pow(max(dot(reflect(-sd,N),V),0.),18.)*.12+vec3(.42,.05,.005)*smoothstep(.42,.12,e);
  vec3 k=mix(L,K,c);k+=vec3(.8,.2,.015)*smoothstep(1.1,0.,R-6.6);gl_FragColor=vec4(mix(k,fog,smoothstep(34.,110.,d)*.3),1.);}`}));scene.add(lava);
// a factory town outside the windows
const town=new T.Group();{const a=[],b=[];let k=5;const rr=()=>(k=(k*16807)%2147483647)/2147483647;for(let i=0;i<46;i++){const t=i/46*2*PI+rr()*.08,R=54+rr()*26,h=9+rr()*15,w=4+rr()*7,bx=(g,y,l)=>{g.translate(0,y,R);g.rotateY(t);l.push(g)};if(i%3){bx(new T.BoxGeometry(w,h,6),h/2-14,a);for(let j=0;j<3;j++){const s=new T.CylinderGeometry(.01,w/4.2,2.2,4,1).rotateY(PI/4);s.translate((j-1)*w/3,0,0);bx(s,h-13,a)}}else{const H=h+16;bx(new T.CylinderGeometry(1,1.7,H,14),H/2-14,b);bx(new T.CylinderGeometry(1.25,1.25,1.2,14),H-15,b)}}
 const M=c=>new T.MeshLambertMaterial({color:c});town.add(new T.Mesh(Mo.merge(a),M(0x9a7f86)),new T.Mesh(Mo.merge(b),M(0xb8604a)));scene.add(town)}
// light shafts
const shafts=new T.Group();{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d'),a=g.createLinearGradient(0,0,0,128);a.addColorStop(0,'#fff');a.addColorStop(1,'#000');g.fillStyle=a;g.fillRect(0,0,64,128);const b=g.createLinearGradient(0,0,64,0);b.addColorStop(0,'#000');b.addColorStop(.5,'rgba(0,0,0,0)');b.addColorStop(1,'#000');g.fillStyle=b;g.fillRect(0,0,64,128);const mt=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.17,fog:false});for(let i=0;i<10;i++){const o=new T.Mesh(new T.PlaneGeometry(3.4,24),mt);const h=new T.Group();h.rotation.y=i*.628;o.position.set(0,0,20);o.rotation.set(.62,0,0);h.add(o);shafts.add(h)}scene.add(shafts)}
// ---- particles
class Puff{constructor(n,add){this.n=n;this.i=0;this.d=[];const g=this.g=new T.BufferGeometry();this.pos=new Float32Array(n*3);this.col=new Float32Array(n*4);this.sz=new Float32Array(n);g.setAttribute('position',new T.BufferAttribute(this.pos,3));g.setAttribute('col',new T.BufferAttribute(this.col,4));g.setAttribute('sz',new T.BufferAttribute(this.sz,1));
  this.u={k:{value:500}};const o=this.o=new T.Points(g,new T.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,vertexShader:'attribute vec4 col;attribute float sz;varying vec4 c;uniform float k;void main(){c=col;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=sz*k/-v.z;}',fragmentShader:'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(c.a<=0.||d>1.)discard;gl_FragColor=vec4(c.rgb,c.a*'+(add?'pow(1.-d,1.4)':'smoothstep(1.,.2,d)')+');}'}));o.frustumCulled=false;scene.add(o);for(let i=0;i<n;i++)this.d.push({l:0})}
 emit(x,y,z,vx,vy,vz,s,life,c,a=1,grav=0,grow=0,drag=0){const o=this.d[this.i=(this.i+1)%this.n];Object.assign(o,{x,y,z,vx,vy,vz,s,l:life,L:life,a,grav,grow,drag,r:(c>>16&255)/255,g:(c>>8&255)/255,b:(c&255)/255})}
 up(dt){for(let i=0;i<this.n;i++){const o=this.d[i];if(o.l<=0){this.col[i*4+3]=0;continue}o.l-=dt;o.vy-=o.grav*dt;const k=Math.exp(-o.drag*dt);o.vx*=k;o.vy*=k;o.vz*=k;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.s+=o.grow*dt;this.pos.set([o.x,o.y,o.z],i*3);const f=Math.max(0,o.l/o.L);this.col.set([o.r,o.g,o.b,o.a*Math.min(1,f*2)],i*4);this.sz[i]=o.s}for(const k in this.g.attributes)this.g.attributes[k].needsUpdate=true}}
const spark=new Puff(420,true),steam=new Puff(260,false),rnd=(a=1,b)=>b===undefined?(Math.random()*2-1)*a:a+Math.random()*(b-a);
const V=(x,y,r=RAD)=>[Math.sin(x/RAD)*r,y,Math.cos(x/RAD)*r];
const burst=(x,y,n,c,sp=4,s=.16,grav=9)=>{const[a,b,d]=V(x,y);for(let i=0;i<n;i++)spark.emit(a,b,d,rnd(sp),rnd(-.2,1)*sp,rnd(sp),s*rnd(.6,1.4),rnd(.3,.8),c,1,grav)};
const puffs=(x,y,n,s=.5,c=0xf4efe6,a=.5)=>{const[p,q2,d]=V(x,y,RAD+.2);for(let i=0;i<n;i++)steam.emit(p,q2+.1,d,rnd(1.6),rnd(.1,1.1),rnd(1.6),s*rnd(.6,1.2),rnd(.4,.8),c,a,0,1,2)};
// ---- pickups
const boltM=new T.InstancedMesh(Mo.boltGeo(),m.bolt,120),goldGeo=Mo.goldGeo();boltM.castShadow=true;boltM.frustumCulled=false;scene.add(boltM);
const bot=Mo.inkAll(Mo.robot(m),.014);bot.scale.setScalar(1.22);scene.add(bot);
const botInk=Mo.inks.length;
// where-will-I-land marker
const ring=new T.Group();{const a=new T.Mesh(new T.CircleGeometry(.5,28).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x1b1c33,transparent:true,opacity:.42,depthWrite:false})),b=new T.Mesh(new T.RingGeometry(.52,.64,32).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthWrite:false}));ring.add(a,b);ring.b=b;scene.add(ring)}
// floating comic words
const words=[],wtex={};for(let i=0;i<8;i++){const s=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false,depthWrite:false,fog:false}));s.visible=false;s.renderOrder=9;scene.add(s);words.push(s)}let wi=0;
function word(x,y,str,col='#fff',big=1){const k=str+col;if(!wtex[k]){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.font='88px Lilita,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=20;g.strokeStyle='#1b1c33';g.strokeText(str,256,66);g.fillStyle=col;g.fillText(str,256,66);const t=wtex[k]=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace}
 const s=words[wi=(wi+1)%8];s.material.map=wtex[k];s.material.needsUpdate=true;s.t=0;s.big=big;s.visible=true;s.position.set(Math.sin(x/RAD)*(RAD+1.6),y,Math.cos(x/RAD)*(RAD+1.6))}
let foes=[],trail=0;
const SN=11,sp_=[],scG=new T.BufferGeometry(),scP=new Float32Array(SN*6),scA=new T.Vector3();for(let i=0;i<SN;i++)sp_.push({p:new T.Vector3(),o:new T.Vector3()});{scG.setAttribute('position',new T.BufferAttribute(scP,3));const ix=[];for(let i=0;i<SN-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);scG.setIndex(ix)}
const scarf=new T.Mesh(scG,m.scarf);scarf.castShadow=scarf.receiveShadow=true;scarf.frustumCulled=false;scene.add(scarf);
function cloth(dt){scarf.visible=bot.visible;bot.updateMatrixWorld(true);scA.set(0,.41,-.26);bot.body.localToWorld(scA);const s0=sp_[0];if(s0.p.distanceTo(scA)>2.5)for(let i=0;i<SN;i++){sp_[i].p.copy(scA);sp_[i].p.y-=i*.09;sp_[i].o.copy(sp_[i].p)}
 const a=W.p.x/RAD,cx=Math.cos(a),cz=-Math.sin(a),f=-W.p.face*(1.2+Math.abs(W.p.vx)*.5),dd=Math.min(dt,.033);for(let i=1;i<SN;i++){const s=sp_[i],w=Math.sin(t*7-i*.8)*(1+Math.abs(W.p.vx)*.35);const x=s.p.x,y=s.p.y,z=s.p.z;s.p.x+=(x-s.o.x)*.9+(cx*f*4+Math.sin(a)*(w+2.5))*dd*dd*3;s.p.y+=(y-s.o.y)*.9+(-7+w*1.6)*dd*dd*3;s.p.z+=(z-s.o.z)*.9+(cz*f*4+Math.cos(a)*(w+2.5))*dd*dd*3;s.o.set(x,y,z)}
 s0.p.copy(scA);for(let k=0;k<5;k++)for(let i=1;i<SN;i++){const u=sp_[i-1].p,v=sp_[i].p,d=Math.max(1e-4,u.distanceTo(v)),e=(d-.095)/d;if(i===1){v.lerp(u,e)}else{const mx=(v.x-u.x)*e/2,my=(v.y-u.y)*e/2,mz=(v.z-u.z)*e/2;u.x+=mx;u.y+=my;u.z+=mz;v.x-=mx;v.y-=my;v.z-=mz}}
 for(let i=0;i<SN;i++){const v=sp_[i].p,w=.085+.05*i/SN,j=i*6;scP[j]=v.x+Math.sin(a)*w*.35;scP[j+1]=v.y+w;scP[j+2]=v.z+Math.cos(a)*w*.35;scP[j+3]=v.x-Math.sin(a)*w*.35;scP[j+4]=v.y-w;scP[j+5]=v.z-Math.cos(a)*w*.35}scG.attributes.position.needsUpdate=true;scG.computeVertexNormals()}
// ---- game state
let W=null,lvl=0,mode='menu',views=new Map(),golds=[],camX=0,camY=3,camR=1,shake=0,slow=1,yaw=1,squash=0,sv=0,flip=0,winT=0,run=0,t=0;const pal=i=>THEMES[i];
function clearViews(){for(const v of views.values())for(const o of[v,v.cog])if(o){scene.remove(o);o.traverse(c=>c.geometry?.dispose());o.beltMap?.dispose()}views.clear();for(const g of golds)scene.remove(g);golds=[];for(const g of foes)if(g){scene.remove(g);g.traverse(o=>o.geometry?.dispose())}foes=[];Mo.inks.length=botInk}
function load(i){lvl=i;clearViews();const end=i===6;W=new World(end?ENDLESS:LEVELS[i],end?(Date.now()%9999)+1:SEEDS[i]);theme(pal(i));W.top??=0;if(!end)for(const p of W.plats){const v=Mo.platform(p,m);v.visible=false;if(v.cog)v.cog.visible=false;views.set(p,v);scene.add(v);if(v.cog)scene.add(v.cog)}camX=W.p.x;camY=3;squash=0;winT=0;$('#lname').textContent=(end?'':i+1+'. ')+W.def.name}
const D=new T.Object3D();
function view(dt){const p=W.p,y=p.y;
 for(const q of W.plats){const near=Math.abs(q.y-camY)<(vw<vh?21:17);let v=views.get(q);if(near&&!v){v=Mo.platform(q,m);views.set(q,v);scene.add(v);if(v.cog)scene.add(v.cog)}if(!v)continue;if(W.finish){v.visible=near||Math.abs(q.y-camY)<20;if(v.cog)v.cog.visible=v.visible;if(!v.visible)continue}else if(!near&&Math.abs(q.y-camY)>24){scene.remove(v);if(v.cog)scene.remove(v.cog);v.traverse(o=>{if(o.geometry&&!o.isPoints)o.geometry.dispose()});v.beltMap?.dispose();views.delete(q);continue}
  v.position.y=q.y;v.rotation.y=q.x/RAD;
  if(q.on&&v.lamp&&!v.lit){v.lit=1;v.lamp.material.emissive.set(0x3dff8a);v.lamp.material.color.set(0x0a4020);v.lamp.material.emissiveIntensity=2.6}
  if(v.beltMap)v.beltMap.offset.x=(v.beltMap.offset.x-q.belt*dt*.5)%1;if(q.belt<0&&v.beltMap&&!v.fl){v.fl=1;v.beltMap.repeat.x=-1}if(v.fl)v.beltMap.offset.x+=q.belt*dt;
  if(v.cog){v.cog.position.y=q.wh.cy;v.cog.rotation.y=q.wh.cx/RAD;v.cog.children.forEach(c=>{c.rotation.z=q.wh.a})}
  if(q.k==='crane'){v.rotation.y=q.x/RAD}
  if(v.fan){v.fan.rotation.y+=dt*16;if(Math.random()<dt*26){const[a,b,c]=V(q.x+rnd(.9),q.y+.1,RAD+rnd(.8));steam.emit(a,b,c,0,rnd(7,10),0,.18,.55,0xffffff,.35,0,.4)}}
  if(v.head){v.head.position.y=q.hd;v.warn.material.emissiveIntensity=q.warn?(Math.sin(t*30)>0?5:.6):.4}
  if(v.saw){const s=q.sx/RAD;v.saw.position.set(Math.sin(s)*RAD,0,Math.cos(s)*RAD);v.saw.rotation.y=s;v.blade.rotation.z-=dt*17;if(Math.random()<dt*22){const[a,b,c]=V(q.x+q.sx,q.y+.05);spark.emit(a,b,c,rnd(3),rnd(1,4),rnd(2),.1,.35,0xffc060,1,12)}}
  if(v.pad){q.boing=damp(q.boing||0,0,7,dt);const b=q.boing*Math.cos((1-q.boing)*14);v.pad.position.y=b*.5;v.coil.scale.y=1+b*.9}
  if(v.bits)v.bits.forEach((b,i)=>{const c=q.ct;if(!q.solid){b.position.y-=dt*(c-.4)*(9+i%3*4);b.rotation.x+=dt*(i%2?1:-1)*.12;b.visible=c<2}else{b.visible=true;b.rotation.x=0;b.position.set(0,c>0?rnd(.05):damp(b.position.y,0,9,dt),0)}})}
 // towers / hall wrap
 const top=W.finish?Math.ceil((W.top+2)/TH)*TH:1e9,tb=Math.floor(camY/TH)-2,hb=Math.floor(camY/HH)-1;towers.forEach((g,i)=>{const k=tb+((i-tb)%5+5)%5;g.position.y=k*TH;g.visible=(k+1)*TH<=top;g.cogs.forEach(([c,s])=>c.rotation.z+=dt*s)});
 halls.forEach((g,i)=>{const k=hb+((i-hb)%4+4)%4;g.position.y=k*HH-6;g.cogs.forEach(([c,s])=>c.rotation.z+=dt*s);g.hoists.forEach(([c,d,o])=>c.position.y=((t*1.5*d+o)%HH+HH)%HH)});cap.position.y=top;cap.visible=top<1e8;
 shafts.position.y=camY+3;Sky.dome.position.copy(cam.position);town.position.y=camY*.93-4;shafts.children.forEach((s,i)=>s.children[0].scale.x=.8+.35*Math.sin(t*.3+i*2));
 // bolts
 let n=0;for(const b of W.bolts)if(!b.got&&Math.abs(b.y-camY)<20&&n<120){const[a,,c]=V(b.x,0);D.position.set(a,b.y+Math.sin(t*3+b.id)*.08,c);D.rotation.set(0,b.x/RAD+Math.sin(t*2.6+b.id*.5)*.9,0);D.scale.setScalar(1.25);D.updateMatrix();boltM.setMatrixAt(n++,D.matrix)}boltM.count=n;boltM.instanceMatrix.needsUpdate=true;
 for(const b of W.golds){let g=golds[b.id];if(!g){g=golds[b.id]=new T.Mesh(goldGeo,m.gold);g.castShadow=true;g.scale.setScalar(1.7);scene.add(g)}g.visible=!b.got&&Math.abs(b.y-camY)<22;const[a,,c]=V(b.x,0);g.position.set(a,b.y+Math.sin(t*2)*.12,c);g.rotation.y+=dt*2;if(g.visible&&Math.random()<dt*5)spark.emit(a+rnd(.5),b.y+rnd(.5),c+rnd(.5),0,.4,0,.12,.7,0xffd870)}
 for(const e of W.foes){let g=foes[e.id];const near=Math.abs(e.y-camY)<18;if(!near||e.gone){if(g)g.visible=false;continue}if(!g){g=foes[e.id]=Mo.foe(m);scene.add(g)}g.visible=true;
  if(e.dead){e.sq=(e.sq||0)+dt;g.b.scale.set(1.5,Math.max(.08,.25-e.sq*.4),1.5);if(e.sq>.35){e.gone=true;puffs(e.x,e.y,6,.4)}}
  else{g.position.set(...V(e.x,e.y));g.rotation.y=e.x/RAD+(e.dir||1)*.75;g.key.rotation.y+=dt*5;g.b.position.y=Math.abs(Math.sin(t*9+e.id))*.05;g.b.rotation.z=Math.sin(t*9+e.id)*.06}}
 {let q=null;if(!p.dead&&!p.on)for(const o of W.plats)if(o.solid&&o.y<=p.y+.1&&p.y-o.y<9&&Math.abs(wrap(p.x-o.x))<o.w+.25&&(!q||o.y>q.y))q=o;ring.visible=!!q&&mode==='play';if(q){const h=p.y-q.y;ring.position.set(...V(p.x,q.y+.06));ring.scale.setScalar(1.15-Math.min(.5,h*.07));ring.b.scale.setScalar(1+.12*Math.sin(t*12))}}
 for(const s of words)if(s.visible){s.t+=dt;const k=s.t<.12?s.t/.12*1.25:s.t<.2?1.25-(s.t-.12)*3:1;s.scale.set(3.2*k*s.big,.8*k*s.big,1);s.position.y+=dt*1.3;s.material.opacity=clamp((.9-s.t)*4,0,1);if(s.t>.9)s.visible=false}
 if(!p.on&&!p.dead&&mode==='play'&&(trail+=dt)>.022){trail=0;const[a,b,c]=V(p.x,p.y+.55,RAD-.1);spark.emit(a,b,c,0,0,0,p.jumps>1?.5:.36,.32,p.jumps>1?0x6fe8ff:0xffe08a,.55,0,-1)}
 anim(dt);cloth(dt);
 // lava
 lava.position.y=Math.max(W.lava,-9);lavaU.t.value=t;G.uLY.value=lava.position.y;fin.uniforms.t.value=t%100;fin.uniforms.heat.value=calm?0:clamp(1.15-(y-lava.position.y)/13,0,1);lavaU.fog.value.copy(scene.fog.color);const lg=y-lava.position.y;hot.position.set(...V(p.x,lava.position.y+2.2,RAD+2));hot.intensity=clamp(1.2-lg/14,0,1)*24;$('#heat').style.opacity=mode==='play'?clamp(1-lg/7,0,.9):0;
 if(Math.random()<dt*24&&lg<26){const a=p.x+rnd(9),[x,,z]=V(a,0,rnd(7.5,14));spark.emit(x,lava.position.y+.1,z,rnd(.5),rnd(1.5,4),rnd(.5),.13,rnd(1,2.4),0xff8a30,1,.3)}
 if(Math.random()<dt*2.2){const a=p.x+rnd(8),h=camY+rnd(7),[x,,z]=V(a,0,7.2);for(let i=0;i<7;i++)steam.emit(x,h,z,Math.sin(a/RAD)*rnd(1,3),rnd(.4,1.4),Math.cos(a/RAD)*rnd(1,3),.3,rnd(.7,1.3),0xffffff,.22,0,1.3,1.5)}
 if(cap.visible&&Math.abs(cap.position.y-camY)<22&&Math.random()<dt*10){const i=Math.random()*3|0;steam.emit(Math.sin(i*2.1)*3,cap.position.y+8.2,Math.cos(i*2.1)*3,rnd(.4),rnd(2,3),rnd(.4),1,2,0xffffff,.4,0,1.4,.3)}
 spark.up(dt);steam.up(dt);
 // camera
 const por=vw<vh,look=mode==='menu'?0:p.vx*.22;const tx=mode==='menu'?p.x+Math.sin(t*.25)*2.2-(por?0:4.6):mode==='win'?p.x+Math.sin(winT*.5)*(por?1.6:4):p.x+look;camX=camX+wrap(tx-camX)*(1-Math.exp(-6.5*dt));const ty=mode==='menu'?(por?-2.1:-1.5):(p.on||p.y<camY-2.4||p.vy<-9||p.fan||p.vy>13)?p.y:lerp(camY-1.4,p.y,.45);camY=damp(camY,ty+1.4,p.vy<-9?9:4.2,dt);
 camR=damp(camR,mode==='menu'?(por?10.5:10):mode==='win'?9.5:por?14.2:11.8,2.5,dt);shake=Math.max(0,shake-dt*2.6);const sh=calm?0:shake*shake*.35,a=camX/RAD,r=RAD+camR;
 cam.position.set(Math.sin(a)*r+rnd(sh),camY+2.6+camR*.07+rnd(sh),Math.cos(a)*r+rnd(sh));cam.lookAt(Math.sin(a)*3,camY+(por?.2:.5)+(mode==='menu'&&por?-.5:0),Math.cos(a)*3);
 const sa=a-.62;sun.position.set(Math.sin(sa)*19,camY+17,Math.cos(sa)*19);sun.target.position.set(Math.sin(a)*8,camY,Math.cos(a)*8);
 spark.u.k.value=steam.u.k.value=vh*ren.getPixelRatio()/(2*Math.tan(cam.fov*PI/360))}
let blink=0;
function anim(dt){const p=W.p,b=bot;p.snap=damp(p.snap||0,0,20,dt);b.visible=!p.dead&&!(p.inv>0&&mode==='play'&&Math.sin(t*38)>.4);b.position.set(...V(p.x,p.y-p.snap));const sp=Math.abs(p.vx),mv=mode==='win'||mode==='menu';
 yaw=damp(yaw,mv?0:sp>.4||!p.on?p.face*1.15:p.idle>1.2?0:p.face*.85,12,dt);b.rotation.y=p.x/RAD+yaw;
 sv+=(-squash*260-sv*17)*dt;squash=clamp(squash+sv*dt,-.45,.4);const st=p.on?0:clamp(Math.abs(p.vy)*.016,0,.24),k=1+squash+st;b.b.scale.set(1/Math.sqrt(k),k,1/Math.sqrt(k));
 run+=sp*dt*2.05;const s=Math.sin(run),c=Math.cos(run),A=(o,x,y=0,z=0,q=18)=>{o.rotation.x=damp(o.rotation.x,x,q,dt);o.rotation.y=damp(o.rotation.y,y,q,dt);o.rotation.z=damp(o.rotation.z,z,q,dt)},f=clamp(sp/6.6,0,1);
 flip=Math.max(0,flip-dt*2.5);b.b.position.y=0;{const a=flip>0?(1-flip*flip*(3-2*flip))*2*PI:0;b.b.rotation.x=a;b.b.position.set(0,.75-.75*Math.cos(a),-.75*Math.sin(a))}
 if(mode==='win'&&p.on){const w=Math.sin(t*9);A(b.AL[0],-2.8+w*.2,0,-.35);A(b.AR[0],-2.8-w*.2,0,.35);A(b.AL[1],-.3);A(b.AR[1],-.3);A(b.L[0],0);A(b.R[0],0);A(b.L[1],0);A(b.R[1],0);b.b.position.y=Math.abs(Math.sin(t*6))*.28;A(b.body,0)}
 else if(!p.on&&!mv){const up=p.vy>0;A(b.L[0],up?-1.15:-.45);A(b.L[1],up?1.4:.55);A(b.R[0],up?.35:.3);A(b.R[1],up?.7:.35);A(b.AL[0],up?-2.3:-1.5,0,up?-.3:-1.1);A(b.AR[0],up?-.6:-1.2,0,up?.4:1.1);A(b.AL[1],-.4);A(b.AR[1],-.5);A(b.body,up?.12:-.08)}
 else if(f>.08&&p.on){b.L[0].rotation.x=-s*.95*f;b.R[0].rotation.x=s*.95*f;b.L[1].rotation.x=Math.max(0,c*1.35)*f+.1;b.R[1].rotation.x=Math.max(0,-c*1.35)*f+.1;A(b.AL[0],s*1.05*f,0,-.18,40);A(b.AR[0],-s*1.05*f,0,.18,40);A(b.AL[1],-1.1*f);A(b.AR[1],-1.1*f);b.b.position.y=Math.abs(c)*.1*f;A(b.body,.24*f,s*.12*f)}
 else{const w=Math.sin(t*2.4);for(const o of[b.L,b.R]){A(o[0],0);A(o[1],0)}const wave=p.idle>4&&(t%6<1.6);A(b.AL[0],w*.06,0,-.16);A(b.AR[0],wave?-2.7:-w*.06,0,wave?.4+Math.sin(t*11)*.35:.16);A(b.AL[1],-.2);A(b.AR[1],-.2);A(b.body,0);b.b.scale.y*=1+w*.012;b.head.rotation.z=Math.sin(t*1.1)*.05}
 A(b.head,p.on?0:clamp(-p.vy*.02,-.25,.3),0,b.head.rotation.z);b.pack.rotation.z+=dt*(1.5+sp*1.4);blink-=dt;if(blink<-.12)blink=rnd(1.6,4.5);b.eyes.scale.y=blink<0?.12:1;if(p.on&&sp>4&&Math.random()<dt*9)puffs(p.x-p.face*.2,p.y,1,.22,0xe8dfcf,.35)}
// ---- events
let boltRun=0,boltT=0;
function events(){for(const[e,a,b]of W.ev)switch(e){
 case'jump':sv=6.5;Au.sfx('jump');puffs(W.p.x,W.p.y,4,.26);break;case'dbl':sv=5;flip=1;Au.sfx('dbl');burst(W.p.x,W.p.y+.2,12,0x8ff4ff,3,.14,3);puffs(W.p.x,W.p.y,5,.3);break;
 case'land':if(a>4){sv=-clamp(a*.42,1.5,7);Au.sfx('land');puffs(W.p.x,W.p.y,a>13?8:3,.3);if(a>16){shake=Math.max(shake,.35);burst(W.p.x,W.p.y,8,0xffc060,3,.1)}}break;
 case'bolt':if(t-boltT>1.2)boltRun=0;boltT=t;Au.sfx('bolt',boltRun++);burst(a.x,a.y,7,0xffd36a,2.4,.13,2);hud();break;
 case'stomp':sv=8;hold=.06;shake=Math.max(shake,.3);Au.sfx('stomp');burst(a.x,a.y+.3,18,0xc88bff,5,.2,9);word(a.x,a.y+1.7,'Stomp! +3','#ffd23a');hud();break;
 case'bump':Au.sfx('bump');shake=Math.max(shake,.45);burst(W.p.x,W.p.y+.6,10,0xffffff,4,.16);word(W.p.x,W.p.y+1.9,'Bonk!','#ff7a5a');break;
 case'perfect':Au.sfx('perfect');word(W.p.x,W.p.y+2,'Perfect!','#7dffb0',.85);burst(W.p.x,W.p.y+.1,12,0x7dffb0,3.4,.13,2);hud();break;
 case'grab':puffs(W.p.x,W.p.y,3,.25);break;
 case'gold':Au.sfx('gold');burst(a.x,a.y,34,0xffc232,5,.2,5);hud();pop('Golden gear!');break;
 case'spring':sv=9;Au.sfx('spring');puffs(W.p.x,W.p.y,6);break;
 case'check':Au.sfx('check');burst(a.x,a.y+1.8,26,0x6dffa8,4,.16,5);pop('Checkpoint');break;
 case'streak':{const x=1+Math.min(4,W.streak/4|0),c=$('#combo');c.hidden=x<2;c.textContent='x'+x+' combo';if(x>1&&W.streak%4===0){c.classList.remove('hit');void c.offsetWidth;c.classList.add('hit')}break}
 case'press':{const d=Math.abs(wrap(a.x-W.p.x))+Math.abs(a.y-W.p.y);if(d<13){Au.sfx('press',clamp(1.2-d/12,.1,1));if(d<7)shake=Math.max(shake,.3);for(const s of[-1,1])puffs(a.x+s*1.1,a.y,4,.3);burst(a.x,a.y+.05,6,0xffc060,4,.1)}break}
 case'crumble':Au.sfx('crumble');puffs(a.x,a.y,6,.4,0xb98a66);break;
 case'die':Au.sfx('die');shake=1;burst(W.p.x,W.p.y+.7,46,SKINS[S.skin][1],6,.2,12);burst(W.p.x,W.p.y+.7,20,0xffe0a0,7,.14,12);puffs(W.p.x,W.p.y+.5,9,.6,0x55504a,.6);hud();if(W.def.n===Infinity)setTimeout(()=>{if(W?.p.dead)over()},900);break;
 case'spawn':burst(W.p.x,W.p.y+.6,24,0x8ff4ff,3.5,.16,1);break;
 case'win':win();break}W.ev.length=0}
function pop(s){const e=$('#pop');e.textContent=s;e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}
const fmt=s=>(s/60|0)+':'+String((s%60).toFixed(1)).padStart(4,'0');
function hud(){$('#nb').textContent=W.nb;$('#gg').innerHTML=W.def.n===Infinity?'':[0,1,2].map(i=>`<i class="${i<W.ng?'on':''}"></i>`).join('')}
let ht=0;function hudTick(){const h=Math.max(0,W.p.y);$('#me').style.bottom=clamp(h/(W.finish?W.top:Math.max(60,S.best))*100,0,100)+'%';$('#hgt').textContent=Math.round(h)+' m';if(W.finish){$('#fill').style.height=clamp(h/W.top*100,0,100)+'%';$('#hot').style.height=clamp(W.lava/W.top*100,0,100)+'%'}else{const k=Math.max(60,S.best);$('#fill').style.height=clamp(h/k*100,0,100)+'%';$('#hot').style.height=clamp(W.lava/k*100,0,100)+'%'}}
// ---- screens
const screens=['#menu','#pause','#done'];function show(id){for(const s of screens)$(s).hidden=s!==id;$('#hud').hidden=$('#pads').hidden=!(mode==='play'||mode==='pause');$('#help').hidden=!(mode==='play'&&lvl===0&&!S.stars[0])}
const starRow=n=>[0,1,2].map(i=>`<i class="star ${i<n?'on':''}"></i>`).join('');
function menu(){mode='menu';const top=Math.min(S.open-1,5);if(!W||W.p.y>1||W.time||lvl!==top)load(top);show('#menu');$('#bank').textContent=S.bolts;
 $('#levels').innerHTML=LEVELS.map((l,i)=>`<button class="lv" data-l="${i}" ${i<S.open?'':'disabled'} style="--c:#${THEMES[i].tower.toString(16).padStart(6,'0')}"><b>${i+1}</b><span>${l.name}</span><em>${i<S.open?starRow(S.stars[i]||0):'Locked'}</em></button>`).join('')+`<button class="lv" data-l="6" ${S.open>1?'':'disabled'} style="--c:#34548c"><b>&infin;</b><span>Night Shift</span><em>${S.open>1?(S.best?'Best '+S.best+' m':'Endless'):'Locked'}</em></button>`;
 $('#skins').innerHTML=SKINS.map(([n,a,b,c],i)=>`<button class="sk ${i===S.skin?'on':''}" data-s="${i}" aria-label="${n}"><i style="--a:#${a.toString(16).padStart(6,'0')};--b:#${b.toString(16).padStart(6,'0')}"></i><span>${S.own.includes(i)?n:c+' bolts'}</span></button>`).join('')}
function play(i){Au.start();Au.sfx('ui');load(i);mode='play';hud();$('#combo').hidden=true;keys.x=0;inp.jump=inp.press=false;left=right=false;hold=0;show();const e=$('#intro');e.querySelector('b').textContent=i<6?'Level '+(i+1):'Endless';e.querySelector('span').textContent=W.def.name;e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}
function pauseG(){if(mode!=='play')return;mode='pause';show('#pause');Au.pause(true)}function resume(){Au.pause(false);mode='play';show()}
function win(){mode='win';Au.sfx('win');winT=0;show();const f=W.finish;for(let i=0;i<5;i++)setTimeout(()=>{if(mode==='win')burst(f.x+rnd(3),f.y+3+rnd(1),40,[0xffd36a,0x6dffa8,0x8ff4ff,0xff7a5a][i%4],7,.22,7)},i*320);
 const g=W.ng>=3,q2=W.time<=W.def.par,s=1+g+q2,nt=!S.time[lvl]||W.time<S.time[lvl];S.stars[lvl]=Math.max(S.stars[lvl]||0,s);if(nt)S.time[lvl]=+W.time.toFixed(1);S.bolts+=W.nb;S.open=Math.max(S.open,Math.min(6,lvl+2));save();
 setTimeout(()=>{if(mode!=='win')return;$('#dt').textContent='Top reached!';$('#ds').innerHTML=starRow(s);$('#dl').innerHTML=`<li class="ok">Reached the whistle</li><li class="${g?'ok':''}">Golden gears ${W.ng}/3</li><li class="${q2?'ok':''}">Under ${fmt(W.def.par)} (you: ${fmt(W.time)})</li>`;$('#db').textContent='+'+W.nb+' bolts';$('#next').hidden=false;$('#next').textContent=lvl<5?'Next level':'Play Night Shift';show('#done')},2300)}
function over(){const h=Math.round(W.best),n=h>S.best;S.best=Math.max(S.best,h);S.bolts+=W.nb;save();mode='over';$('#dt').textContent=n?'New record!':'Shift over';$('#ds').innerHTML='';$('#dl').innerHTML=`<li class="ok">Climbed ${h} m</li><li class="ok">Best ${S.best} m</li>`;$('#db').textContent='+'+W.nb+' bolts';$('#next').hidden=true;show('#done')}
$('#play').onclick=()=>play(Math.min(S.open-1,5));$('#levels').onclick=e=>{const b=e.target.closest('[data-l]');if(b&&!b.disabled)play(+b.dataset.l)};
$('#skins').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const i=+b.dataset.s;Au.start();if(!S.own.includes(i)){if(S.bolts<SKINS[i][3]){toast('You need '+(SKINS[i][3]-S.bolts)+' more bolts for this robot.');return}S.bolts-=SKINS[i][3];S.own.push(i);Au.sfx('gold')}else Au.sfx('ui');S.skin=i;skin(i);save();const sc=$('#skins').scrollLeft;menu();$('#skins').scrollLeft=sc};
$('#bp').onclick=pauseG;$('#res').onclick=resume;$('#re').onclick=()=>play(lvl);$('#home').onclick=$('#dh').onclick=()=>{Au.pause(false);menu()};$('#again').onclick=()=>play(lvl);$('#next').onclick=()=>play(lvl<5?lvl+1:6);
const gname=()=>{$('#gfx').textContent='Graphics: '+(S.gq==null?'auto ('+['low','medium','high'][q]+')':['low','medium','high'][S.gq])};gname();$('#gfx').onclick=()=>{S.gq=S.gq==null?2:S.gq>0?S.gq-1:null;q=S.gq??(touch?1:2);save();size();gname();comp.render()};
const mute=()=>{Au.setOn(!S.mute);for(const b of document.querySelectorAll('.snd'))b.textContent=S.mute?'Sound: off':'Sound: on'};for(const b of document.querySelectorAll('.snd'))b.onclick=()=>{S.mute=!S.mute;save();mute()};mute();
// ---- input
const inp={x:0,jump:false,press:false},keys={x:0};let left=false,right=false;
addEventListener('keydown',e=>{const k=e.code;if(/Arrow|Space/.test(k)&&mode==='play')e.preventDefault();if(e.repeat)return;if(k==='ArrowLeft'||k==='KeyA')left=true;if(k==='ArrowRight'||k==='KeyD')right=true;if(['Space','ArrowUp','KeyW'].includes(k)&&mode==='play'){inp.jump=inp.press=true}if(k==='Escape'||k==='KeyP')mode==='play'?pauseG():mode==='pause'&&resume()});
addEventListener('keyup',e=>{const k=e.code;if(k==='ArrowLeft'||k==='KeyA')left=false;if(k==='ArrowRight'||k==='KeyD')right=false;if(['Space','ArrowUp','KeyW'].includes(k))inp.jump=false});
{const mp=$('#move'),j=$('#jump'),z=$('#jz');let id=null;const mv=e=>{const r=mp.getBoundingClientRect(),l=e.clientX<r.left+r.width/2;left=l;right=!l;mp.dataset.d=l?'l':'r'},up=e=>{if(e.pointerId!==id)return;id=null;left=right=false;mp.dataset.d=''};
 mp.onpointerdown=e=>{e.preventDefault();id=e.pointerId;try{mp.setPointerCapture(id)}catch{}mv(e)};mp.onpointermove=e=>{if(e.pointerId===id)mv(e)};mp.onpointerup=mp.onpointercancel=up;
 z.onpointerdown=j.onpointerdown=e=>{e.preventDefault();try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}inp.jump=inp.press=true;j.classList.add('dn')};z.onpointerup=z.onpointercancel=j.onpointerup=j.onpointercancel=()=>{inp.jump=false;j.classList.remove('dn')}}
addEventListener('contextmenu',e=>e.preventDefault());addEventListener('blur',()=>{left=right=inp.jump=false});document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseG();Au.pause(true)}else if(mode!=='pause')Au.pause(false)});
// ---- loop
let hold=0;function sim(dt){if(hold>0){hold-=dt;return}inp.x=(right?1:0)-(left?1:0);const n=Math.ceil(dt*120);for(let i=0;i<n;i++){W.step(dt/n,inp);inp.press=false}events()}
let last=0,fa=0,fn=0;
function draw(dt,dry){t+=dt;if(mode==='win')winT+=dt;if(mode==='play'||mode==='win')sim(dt);else if(mode==='menu'){for(const p of W.plats)if(p.y0<30)W.upd(p,dt);W.t+=dt;W.ev.length=0}view(dt);if(mode==='play'&&(ht+=dt)>.1){ht=0;hudTick()}if(!dry)comp.render()}
function loop(now){requestAnimationFrame(loop);const raw=(now-last)/1000;last=now;if(document.hidden||mode==='pause')return;const dt=clamp(raw,.001,1/24);draw(dt);
 if(raw<.2){fa+=raw;if(++fn>=70){const a=fa/fn;fa=fn=0;if(a>1/45&&q>0&&t>3&&S.gq==null){q--;size();gname()}}}}
skin(S.skin);size();menu();window.__g={cam,render:()=>comp.render(),bot,get W(){return W},play,draw,set(o){left=!!o.l;right=!!o.r;inp.jump=!!o.j;if(o.p)inp.press=true},get mode(){return mode},ren,win};
$('#load').hidden=true;requestAnimationFrame(loop);
