import * as T from 'three';
import {R,W,rnd,wheel,mouse,platform,flagOn,crumbGeo,crumbMat,balloon,noiseTex,U,sky,clouds,sprites,SKINS} from './art.js';
import {MAKE,SIZE,NAMES,drop} from './obstacles.js';
import {lowFur,furN} from './tex.js';
import {railAt,railMesh,itemMesh,balloonMesh,HATS,hats,debris,birds,snow,giantCat,mountains,trail} from './fun.js';
import {makePost} from './post.js';
import {setFast,setSound,wake,sleep,rolling,sfx} from './sound.js';
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),ease=(k,h)=>1-Math.exp(-k*h);
const toast=m=>{const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),4200)};
addEventListener('error',()=>toast('Oops, something slipped. Close the game and open it again.'));
addEventListener('unhandledrejection',e=>e.preventDefault());
const KEY='pedro-cloud-cheddar',save={best:0,crumbs:0,own:['cheddar'],seen:[],skin:'cheddar',sound:true,hats:['goggles'],hat:'',goal:{k:0,n:0,lv:0}};
try{Object.assign(save,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const XMAS=new Date().getMonth()===11;for(const h of HATS)if(XMAS&&h.xmas)h.cost=0;if(!save.hats.includes('none')){save.hats.push('none');save.hat='none'}if(XMAS&&!save.hats.includes('santa'))save.hats.push('santa');
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- scene
const cvs=$('c');let ren;
try{ren=new T.WebGLRenderer({canvas:cvs,antialias:true,powerPreference:'high-performance'})}catch(e){toast('This browser cannot show 3D. Try Chrome or Safari.');throw e}
ren.toneMapping=T.ACESFilmicToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
cvs.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('The picture got lost. Close the game and open it again.')});
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.1,700);
U.nz.value=noiseTex();
const dome=sky(),sea=clouds();scene.add(dome,sea);
const sun=new T.DirectionalLight('#fff',3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-15,right:15,top:18,bottom:-14,near:1,far:70});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;
const hemi=new T.HemisphereLight('#fff','#a98',1);scene.add(sun,sun.target,hemi);scene.fog=new T.Fog('#fff',70,330);
const PAL=[
 {hor:'#dfe8f4',zen:'#4d92dc',lit:'#eef2fa',shd:'#a3b8e0',sunC:'#ffdfae',i:3.1,sky:'#d4e4ff',gr:'#a8886e',h:.95,star:0,env:.55},
 {hor:'#f6cd9e',zen:'#6b8dc0',lit:'#ffe9c6',shd:'#a5808e',sunC:'#ffb45c',i:3.6,sky:'#ffe2c2',gr:'#a37b6c',h:1.05,star:0,env:.5},
 {hor:'#e58d7c',zen:'#454a86',lit:'#ffbf9c',shd:'#5f5080',sunC:'#ff8f58',i:3,sky:'#dcb6d2',gr:'#7a5c80',h:1.1,star:.25,env:.38},
 {hor:'#3e4f88',zen:'#0a1233',lit:'#98abe0',shd:'#26315f',sunC:'#d5deff',i:2.3,sky:'#93a5e0',gr:'#333c68',h:1.15,star:1,env:.2}];
const cur={i:3,h:1.5,star:0,env:.5},C=new T.Color();
function light(k,q){const p=PAL[k%4];for(const n of['hor','zen','lit','shd','sunC'])U[n].value.lerp(C.set(p[n]),q);sun.color.copy(U.sunC.value).lerp(C.set('#fff'),.45);hemi.color.lerp(C.set(p.sky),q);hemi.groundColor.lerp(C.set(p.gr),q);for(const n of['i','h','star','env'])cur[n]=lerp(cur[n],p[n],q);sun.intensity=cur.i;hemi.intensity=cur.h;U.star.value=cur.star;scene.environmentIntensity=cur.env;scene.fog.color.copy(U.hor.value)}
light(0,1);
{const pm=new T.PMREMGenerator(ren),s=new T.Scene(),d=dome.clone();s.add(d);scene.environment=pm.fromScene(s,.03).texture;pm.dispose()}
const bal=[['#cf2b33','#fff1dc'],['#2f6cab','#f7b52c'],['#f7b52c','#fff1dc']].map((c,i)=>{const b=balloon(...c);b.scale.setScalar(1.5);scene.add(b);b.userData={x:[-34,38,-52][i],z:[-70,-105,-150][i],y:[9,17,24][i]};return b});

const rig=new T.Group(),lean=new T.Group(),sq=new T.Group(),spin=wheel(),mo=mouse();
rig.add(lean);const wface=new T.Group();lean.add(sq,mo.g);sq.add(wface);wface.add(spin);scene.add(rig);spin.position.y=R;mo.g.scale.setScalar(.98);
const skin=()=>spin.userData.skin(SKINS.find(s=>s.id===save.skin)||SKINS[0]);
const HM=hats(mo.head,mo.gog),wear=()=>{for(const k in HM)HM[k].visible=k===save.hat};
const deb=debris(),flock=birds(),flakes=snow(),kitty=giantCat();scene.add(deb.o,flock,flakes,kitty.g,kitty.paw);
const trl=trail();scene.add(trl.o);const hills=mountains();hills.forEach((g,i)=>{g.scale.setScalar(1.25+i%3*.35);g.position.set((i%2?1:-1)*(34+i*7),-14,-62-i*30);g.rotation.y=(i%2?-1:1)*(.55+i*.1);scene.add(g)});
const lift=new T.Group(),lb=balloonMesh(.8),ls=new T.Mesh(new T.CylinderGeometry(.012,.012,1.7,5).translate(0,.85,0),new T.MeshStandardMaterial({color:'#eee'}));lb.position.y=2.55;lift.add(lb,ls);lift.position.set(.2,3.4,.1);lift.visible=false;rig.add(lift);
const aim=new T.Mesh(new T.RingGeometry(.86,1,48).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ff2a1a',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6})),aim2=new T.Mesh(new T.CircleGeometry(1,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#200',transparent:true,opacity:.4,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5}));aim.visible=aim2.visible=false;scene.add(aim,aim2);
const blob=new T.Mesh(new T.CircleGeometry(1,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#1c0d06',transparent:true,opacity:.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));scene.add(blob);

// dust, crumbs of light and cloud wisps
const NP=110,puffs=Array.from({length:NP},()=>({l:0})),ps=sprites(NP,false);scene.add(ps.o);
let pi=0;function puff(x,y,z,n,o={}){for(let k=0;k<n;k++){const i=pi=(pi+1)%NP,p=puffs[i],a=rnd(6.28),s=rnd(.5,1)*(o.v||3);Object.assign(p,{x,y,z,vx:Math.cos(a)*s+(o.vx||0),vz:Math.sin(a)*s+(o.vz||0),vy:rnd(.3,1)*(o.up||1.2),l:1,d:rnd(1.2,2)/(o.life||1),s:rnd(.6,1.1)*(o.s||.22)*2,a:o.a||.62});C.set(o.c||'#d8c3a8').multiplyScalar(o.hot||1);p.g=o.g||0;ps.K.setXYZ(i,Math.max(.51*(k%2),C.r),C.g,C.b)}}
function stepPuffs(h){for(let i=0;i<NP;i++){const p=puffs[i];if(p.l<=0){ps.K.setW(i,0);continue}p.l-=h*p.d;p.x+=p.vx*h;p.y+=p.vy*h;p.z+=p.vz*h;const k=1-2.6*h;p.vx*=k;p.vz*=k;p.vy=p.vy*k-(p.g||0)*h;const u=1-p.l;ps.P.setXYZW(i,p.x,p.y,p.z,p.s*(.45+Math.sqrt(u)*1.15));ps.K.setW(i,Math.max(0,p.l)*Math.min(1,u*9)*p.a)}ps.P.needsUpdate=ps.K.needsUpdate=true}
const NC=46,tufts=sprites(NC,true),tf=[];scene.add(tufts.o);for(let i=0;i<NC;i++){const hi=i%9===0;tf.push({x:rnd(260),z:rnd(260),y:hi?rnd(6,26):rnd(-13.5,-9.5),s:hi?rnd(9,17):rnd(5,13),hi});tufts.K.setXYZW(i,rnd(),1,1,hi?.7:.62)}tufts.K.needsUpdate=true;
function stepTufts(){const cx=cam.position.x,cz=cam.position.z,w=(v,c)=>((v-c)%260+390)%260-130+c;const l=tf.map(t=>{const x=w(t.x-time*(t.hi?.9:.5),cx);let z=w(t.z,cz);const near=t.hi&&Math.abs(x-cx)<26;return[near?x+Math.sign(x-cx||1)*40:x,t.y,z,t.s]}).sort((a,b)=>((b[0]-cx)**2+(b[2]-cz)**2)-((a[0]-cx)**2+(a[2]-cz)**2));l.forEach((q,i)=>tufts.P.setXYZW(i,...q));tufts.P.needsUpdate=true}

// ---------- the course
const MAX=9,JV=11.3,GU=26,GD=36,SV=19;
const reach=(dh,v=JV)=>{const top=v*v/2/GU;return MAX*(v/GU+Math.sqrt(2*Math.max(.05,top-dh)/GD))};
let plats=[],crumbs=[],items=[],gen;const catZone=i=>i>24&&i%32>=25;const cg=crumbGeo(),cm=crumbMat();
const fw=(y)=>[-Math.sin(y),-Math.cos(y)],rt=y=>[Math.cos(y),-Math.sin(y)];
function crumb(x,y,z){const m=new T.Mesh(cg,cm);m.position.set(x,y,z);m.castShadow=true;scene.add(m);crumbs.push({m,x,y,z,i:gen.i,a:rnd(6)})}
function reset(){for(const p of plats)kill(p);for(const c of crumbs)scene.remove(c.m);for(const c of items)scene.remove(c.m);plats=[];crumbs=[];items=[];gen={i:0,yaw:0,s:0,streak:'',run:0};while(plats.length<14)add()}
function kill(p){if(p.ob)drop(p.ob);scene.remove(p.g);p.g.traverse(o=>{if(o.isSprite)return o.material.dispose();if(o.isInstancedMesh){o.material.dispose();o.dispose()}if(o.geometry)o.geometry.dispose()})}
function add(){
  const i=gen.i,L=plats[plats.length-1],d=Math.min(1,Math.max(0,i-3)/55);let type='wood',hw=rnd(2,2.9)-d*.5,hd=rnd(2.3,3.3)-d*.6,gap=0,dh=0,off=0;
  if(i===0){type='check';hw=4.6;hd=6}
  else if(i%8===0){type='check';hw=4.6;hd=4.6}
  else if(i<4){hw=[0,3.2,2.3,2.8][i];hd=[0,3,2.4,2.8][i]}
  else{const intro={4:'hurdle',6:'spin',9:'mallet',10:'rail',12:'trap',14:'orange',17:'paw',20:'fan',22:'pin'}[i],OB=Object.keys(SIZE);
    if(intro)type=intro;else if(catZone(i)){const b=['wood','wood','move','crumble','rail'];do type=b[Math.floor(rnd(b.length))];while(type===gen.streak&&type!=='wood')}else if(i<24){const b=['wood','move','narrow'];for(const[n,k]of[[5,'hurdle'],[7,'spin'],[10,'mallet'],[13,'trap'],[15,'orange'],[18,'paw'],[11,'crumble'],[16,'butter'],[19,'spring'],[13,'rail']])if(i>n)b.push(k);do type=b[Math.floor(rnd(b.length))];while(type===gen.streak||OB.includes(type)&&OB.includes(gen.streak))}
    else{const bag=['wood','move','narrow','rail','rail'];bag.push('butter','crumble','spring','lift');const hard=gen.run<2&&Math.random()<.5+d*.2,set=hard?OB:bag;do type=set[Math.floor(rnd(set.length))];while(type===gen.streak)}if((L.type==='spring'||L.type==='rail')&&type!=='wood'||SIZE[L.type]&&(type==='narrow'||type==='pin'&&i!==22))type='wood'}
  if(type==='rail'){hw=.3;hd=rnd(8,11)}
  if(type==='narrow'){hw=.8;hd=rnd(3.5,5)}if(type==='butter'){hw=2.8;hd=rnd(3.4,4.6)}if(type==='crumble'){hw=2;hd=2}if(type==='spring'){hw=1.9;hd=1.9}if(SIZE[type]){[hw,hd]=SIZE[type]}gen.run=SIZE[type]?gen.run+1:0;if(type==='move'||type==='lift'){hw=Math.max(hw,1.9);hd=Math.max(hd,1.9)}
  gen.streak=type;
  let x=0,y=0,z=0,ny=gen.yaw;
  if(L){
    if(L.type==='check'&&i>1){ny=clamp(gen.yaw+(Math.random()<.5?-1:1)*rnd(.18,.48),-1.2,1.2);if(Math.abs(ny-gen.yaw)<.1)ny=gen.yaw-Math.sign(gen.yaw)*.35}
    const a=ny-L.yaw0,edge=L.round?L.hd:L.hd/Math.max(.5,Math.cos(a));
    if(L.type==='spring'){dh=rnd(3.6,4.6);gap=rnd(3.8,5.4)}else if(L.type==='rail'){dh=rnd(-.6,.1);gap=rnd(3.4,4.3)}
    else{dh=i<4?[0,-.35,.35,.35][i]:clamp(rnd(-1.4,1.3)-(L.y0-3)*.16,-2.2,1.35);if(SIZE[type]||type==='check'&&i>1)dh=Math.min(dh,.35);
      const mx=Math.min(5.6,reach(dh)*.7);gap=i<4?[0,2.8,3,3.2][i]:lerp(2.9,mx,clamp(d*.75+rnd(-.1,.3),0,1));if(type==='rail'){dh=Math.min(dh,.2);gap=2.6}if(type==='move'||type==='lift')gap*=.86;if(L.type==='move'||L.type==='lift'||L.type==='narrow'||SIZE[L.type])gap*=.84}
    if(i>3&&type!=='check')off=rnd(-1.6,1.6)*(SIZE[type]?.35:.5+d*.7);if(type==='narrow'||type==='rail')off*=.3;
    const f=fw(ny),r=rt(ny),q=edge+gap+hd;x=L.x0+f[0]*q+r[0]*off;z=L.z0+f[1]*q+r[1]*off;y=L.y0+dh;gen.s+=q;gen.yaw=ny;
    // cheese crumbs along the jump
    const jump=L.type==='spring';if(i>1&&(jump||Math.random()<.62)){const n=jump?5:3,H=(jump?SV*SV:JV*JV*.72)/2/GU;for(let k=0;k<n;k++){const u=(k+.5)/n,g=edge-.4+(gap+.8)*u,o=off*u;crumb(L.x0+f[0]*g+r[0]*o,L.y0+1.1+dh*u+H*4*u*(1-u)*.8,L.z0+f[1]*g+r[1]*o)}}
    if(type==='narrow'||type==='butter')for(let k=-1;k<=1;k++)crumb(x+f[0]*k*1.5,y+1,z+f[1]*k*1.5);
  }
  const p={i,type,hw,hd,x,y,z,x0:x,y0:y,z0:z,yaw:ny,yaw0:ny,dyaw:0,d,round:type==='spin',s:gen.s,dx:0,dy:0,dz:0,t:rnd(6),sp:rnd(.9,1.2)+d*.5,amp:type==='move'?rnd(1.6,2.4)+d:type==='lift'?rnd(.8,1.3):0,pinL:2.9,w:(Math.random()<.5?-1:1)*(.8+d*.55),bob:0,bv:0,cr:-1,fy:0,ra:rnd(1.2,2.6)*(Math.random()<.5?-1:1),rk:Math.random()<.5?1:1.5,rb:rnd(.4,1.6)};
  p.g=type==='rail'?railMesh(p):platform(p);if(MAKE[type]){p.og=new T.Group();p.g.add(p.og);p.ob=MAKE[type](p,p.og,env)}
  if(type==='rail')for(let k=1;k<9;k++){const q=railAt(p,k/9),f=fw(ny),r=rt(ny);crumb(x+r[0]*q[0]-f[0]*q[2],y+q[1]+1.1,z+r[1]*q[0]-f[1]*q[2])}
  if(i>1&&i-(gen.item||0)>=4&&['wood','crumble','butter'].includes(type)&&Math.random()<.7){gen.item=i;const k=['chili','balloon','magnet'][gen.ik=((gen.ik??Math.floor(rnd(3)))+1)%3],m=itemMesh(k);m.position.set(x,y+1.5,z);scene.add(m);items.push({k,m,x,y:y+1.5,z,i,a:0})}
  p.g.position.set(x,y,z);p.g.rotation.y=ny;scene.add(p.g);plats.push(p);gen.i++}
function stepPlat(p,h){
  const ox=p.x,oy=p.y,oz=p.z;p.t+=h*p.sp;p.bv+=(-p.bob*190-p.bv*13)*h;p.bob+=p.bv*h;let x=p.x0,y=p.y0,z=p.z0;
  if(p.type==='move'){const r=rt(p.yaw),s=Math.sin(p.t)*p.amp;x+=r[0]*s;z+=r[1]*s}if(p.type==='lift')y+=Math.sin(p.t*1.2)*p.amp;
  if(p.pin){p.pin.rotation.y+=p.w*h}
  if(p.cr>=0){p.cr+=h;if(p.cr>.95){if(p.fy===0){sfx('crack');puff(p.x,p.y-.5,p.z,8,{s:.4,v:4})}p.fv=(p.fv||0)+30*h;p.fy-=p.fv*h}else{x+=Math.sin(p.cr*70)*.05;z+=Math.cos(p.cr*61)*.05}}
  if(p.ob){if(!p.dead||p.round)p.ob.step(h);p.g.rotation.y=p.yaw;if(p.sink){p.og.position.y-=h*p.sink;p.sink+=30*h;if(p.og.position.y<-26)p.og.visible=false}}
  if(p.flag&&p.up)p.flag.position.y=Math.min(3,p.flag.position.y+h*3);
  p.x=x;p.y=y+p.bob+p.fy;p.z=z;p.dx=x-ox;p.dy=p.y-oy;p.dz=z-oz;p.g.position.set(p.x,p.y,p.z);p.g.visible=p.fy>-40}

// ---------- what obstacles may do
const wv=(p,x,z)=>{const c=Math.cos(p.yaw),s=Math.sin(p.yaw);return[c*x+s*z,-s*x+c*z]};
const env={P:null,sfx:n=>n&&state==='play'&&sfx(n),near:p=>Math.abs(p.i-(P.last?.i||0))<2,at:p=>[...loc(p,P.x,P.z),P.y-p.y],
 mighty:()=>mighty(),splat(p,x,y,z){const[a,b]=wv(p,x,z);puff(p.x+a,p.y+y,p.z+b,14,{c:'#ff8a1c',s:.3,v:6,up:5,g:14,hot:1.3});sfx('smash');trick('Juice!',8);prog('smash')},
 hit(p,x,z,up,stun,flat){if(P.inv>0||state!=='play')return;if(mighty()){smash(p);return}const[a,b]=wv(p,x,z);P.vx=a;P.vz=b;P.vy=up;P.on=null;P.coy=0;P.free=true;P.stun=stun;P.inv=.75;A.wob=1.6;A.bodyR.s+=x>0?-9:9;A.sq.s-=flat?9:3;shake=Math.max(shake,.35);sfx('hit');puff(P.x,P.y+1,P.z,7,{c:'#fff',s:.24,v:4});navigator.vibrate?.(40)},
 push(p,x,z,nx,nz,k){if(mighty()){smash(p);return}const[a,b]=wv(p,x,z),[u,v]=wv(p,nx,nz);P.x+=a;P.z+=b;const d=P.vx*u+P.vz*v;if(d<0){P.vx-=u*d*(1+k*.3);P.vz-=v*d*(1+k*.3);if(d<-4){sfx('land');A.wob=Math.max(A.wob,.9);A.bodyP.s-=5}}},
 bounce(p,v){if(mighty()&&p.type!=='orange'){smash(p);return}P.vy=v;P.on=null;P.coy=0;P.free=true;A.sq.s+=7;A.hop.s+=2;sfx('spring');puff(P.x,P.y,P.z,4,{s:.2})},
 wind(p,k){const[a,b]=wv(p,k,0);P.wx=a;P.wz=b;A.wob=Math.max(A.wob,Math.abs(k)*.45)},
 puff(p,x,y,z,n,o={}){if(!env.near(p))return;const[a,b]=wv(p,x,z),v=o.lx?wv(p,o.lx,0):[0,0];puff(p.x+a,p.y+y,p.z+b,n,{...o,vx:v[0],vz:v[1]})},
 shake(p,v){if(env.near(p)&&state==='play')shake=Math.max(shake,v)}};
// ---------- tricks, fever, power-ups, goals
const mighty=()=>P.fever>0||P.chili>0;
function pop(t){const e=$('pop');e.textContent=t;e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}
function trick(name,f){P.chain=P.chT>0?P.chain+1:1;P.chT=4.5;pop(P.chain>1?name+' x'+P.chain:name);feed(f*(1+Math.min(P.chain,8)*.12));if(P.chain%5===0){earn(3);pop('Combo! +3 crumbs')}}
function feed(v){if(P.fever>0)return;P.fev=Math.min(100,P.fev+v);if(P.fev>=100){P.fever=8;P.fev=100;sfx('fever');banner('Golden fever!');setFast(true);goldOn(true);puff(P.x,P.y+1.5,P.z,22,{c:'#ffc531',hot:2.2,s:.3,v:9,up:6});shake=.4}}
function bump(){const e=$('cr');e.textContent=save.crumbs;const q=e.parentNode;q.classList.remove('hit');void q.offsetWidth;q.classList.add('hit')}
function earn(n){save.crumbs+=n;bump()}
// how far to the next level
let tkI=-1;function track(){if(state!=='play'&&state!=='fall')return;const a=plats.filter(p=>p.type==='check'&&p.i<=(P.last?.i||0)).pop()||plats[0],b=plats.find(p=>p.i===a.i+8);if(!b)return;const n=a.i/8+1;if(tkI!==n){tkI=n;$('lvA').textContent=n;$('lvB').textContent=n+1}const L=P.last,lz=(P.x-L.x)*Math.sin(L.yaw0)+(P.z-L.z)*Math.cos(L.yaw0);$('trk').style.setProperty('--p',(clamp((L.s-lz-a.s)/(b.s-a.s),0,1)*100).toFixed(1)+'%')}
const goldOn=v=>v?spin.userData.skin(SKINS[4]):skin();
function smash(p){if(p.dead)return;p.dead=true;const[a,b]=p.type==='paw'?[0,0]:wv(p,...(()=>{const[x,z]=loc(p,P.x,P.z);return[x*.6,z-1]})());if(p.type==='paw'){p.sink=8;sfx('meow')}else{if(p.og)p.og.visible=false;if(p.pin){p.pin.visible=false;p.pin=null}deb.burst(p.x+a,p.y,p.z+b,18,P.vx,P.vz,p.type==='fan'||p.type==='trap'?'#c9ced4':p.type==='spin'?'#fff':'#e2c7a5')}
  if(p.ob)p.ob.touch=()=>{};sfx('smash');shake=Math.max(shake,.45);A.sq.s-=5;puff(P.x,P.y+1,P.z,10,{s:.4,v:6});navigator.vibrate?.(50);trick('Smash!',12);prog('smash');earn(2)}
const GO=[['flip',n=>`Do ${n} air tricks`,4],['smash',n=>`Smash ${n} obstacles`,2],['crumb',n=>`Grab ${n} crumbs in one run`,20,1],['rail',n=>`Grind ${n} rails`,2],['bull',n=>`Land ${n} bullseyes`,4],['dist',n=>`Roll ${n} m in one run`,200,1],['cat',n=>n>1?`Escape the giant cat ${n} times`:'Escape the giant cat',1]];
const gNow=()=>{const g=GO[save.goal.k%GO.length],need=Math.ceil(g[2]*(1+save.goal.lv*(g[0]==='cat'?1:.6)));return{id:g[0],need,run:g[3],text:g[1](need),pay:20+save.goal.lv*10}};
function prog(id,v){const g=gNow();if(g.id!==id)return;save.goal.n=v===undefined?save.goal.n+1:Math.max(save.goal.n,v);if(save.goal.n>=g.need){earn(g.pay);banner('Goal done! +'+g.pay);sfx('check');save.goal={k:(save.goal.k+1)%GO.length,lv:save.goal.lv+(save.goal.k%GO.length===GO.length-1?1:0),n:0};store()}goalUI()}
function goalUI(){const g=gNow();for(const e of document.querySelectorAll('.goal'))e.innerHTML='',e.append(Object.assign(document.createElement('b'),{textContent:'Goal: '+g.text}),Object.assign(document.createElement('span'),{textContent:`${Math.min(save.goal.n,g.need)}/${g.need}  +${g.pay}`}))}
function rescue(kind){const n=plats.find(q=>q.i===(P.last?.i||0)+1&&q.type!=='rail')||P.last,dx=n.x-P.x,dz=n.z-P.z,d=Math.hypot(dx,dz)||1,v=Math.min(9,d/1.35);P.vx=dx/d*v;P.vz=dz/d*v;P.vy=23;P.y=Math.max(P.y,-6);P.free=true;P.air=1;P.inv=.6;A.sq.s+=9;sfx('spring');puff(P.x,P.y,P.z,16,{c:'#fff',s:.7,v:6,a:.9});if(kind==='bal'){P.bal=false;sfx('pop');pop('Balloon saved you!')}else pop('Bounced off the clouds!')}
function buffs(h){P.chT=Math.max(0,(P.chT||0)-h);if(P.chili>0){P.chili-=h;if(Math.random()<h*70)puff(P.x+Math.sin(P.yaw)*.9,P.y+rnd(.3,1.3),P.z+Math.cos(P.yaw)*.9,1,{c:Math.random()<.5?'#ff5a12':'#ffb01f',hot:3.2,s:.3,v:1.2,up:1,life:.6,vx:Math.sin(P.yaw)*4,vz:Math.cos(P.yaw)*4})}P.mag=Math.max(0,P.mag-h);
  if(P.fever>0){P.fever-=h;P.fev=Math.max(0,P.fever/8*100);if(Math.random()<h*30)puff(P.x+rnd(-1,1),P.y+rnd(0,3),P.z+rnd(-1,1),1,{c:'#ffd34a',hot:2.6,s:.09,v:.6,up:2.4,life:.8,a:1});if(P.fever<=0){P.fever=0;P.fev=0;setFast(false);goldOn(false)}}}
// ---------- the giant cat hunts between platforms 25 and 32, then comes back
const cat={k:0,on:false,t:0,att:null,side:1,blink:3,open:0,x:0,z:0,mad:0};
function catStep(h){const i=P.last?.i||0,play=state==='play'||state==='fall',hunt=play&&catZone(i)&&i%32<32,peek=state==='menu'||play&&(i>=6&&i<=11||i%32>=20&&i%32<25);
  if(hunt&&!cat.on){cat.on=true;cat.t=2.4;cat.side=Math.random()<.5?-1:1;sfx('meow');cat.open=1;banner('The cat!');tip('Red ring? Roll away from it!');shake=.5}
  if(cat.on&&!hunt){cat.on=false;cat.att=null;if(state==='play'&&i%32===0&&i>24){earn(25);banner('Escaped the cat! +25');prog('cat');sfx('check')}}
  cat.k=lerp(cat.k,hunt?1:0,ease(hunt?1.5:1.1,h));cat.mad=Math.max(0,cat.mad-h);cat.open=Math.max(0,cat.open-h*.8);
  const G=kitty.g,vis=cat.k>.02||peek&&!low;G.visible=vis;if(vis){let tx,ty,tz;if(state==='menu'){const f=fw(P.yaw+Math.PI-.42),r=rt(P.yaw+Math.PI-.42);const w=cam.aspect<.8?7.5:-3;tx=P.x+f[0]*48+r[0]*w;tz=P.z+f[1]*48+r[1]*w;ty=(cam.aspect<.8?-4.6:-6)+Math.sin(time*.5)*1.6;cat.x=tx;cat.z=tz}else{const f=fw(camYaw),r=rt(camYaw),s=cat.side,a=lerp(44,23,cat.k),b=lerp(24,cam.aspect<.8?10.5:15,cat.k);tx=P.x+f[0]*a+r[0]*s*b;tz=P.z+f[1]*a+r[1]*s*b;ty=lerp(peek?-11.2+Math.sin(time*.6)*1.4:-24,fy+3.2+Math.sin(time*1.3)*.5-cat.mad*3,cat.k)}
    const e=ease(cat.x===0?99:1.7,h);cat.x=lerp(cat.x,tx,e);cat.z=lerp(cat.z,tz,e);G.position.set(cat.x,ty,cat.z);const yaw=Math.atan2(P.x-cat.x,P.z-cat.z);G.rotation.y=yaw;kitty.head.rotation.set(-.05+Math.sin(time*.9)*.04-cat.open*.12,Math.sin(time*.6)*.08,Math.sin(time*.7)*.07);
    cat.blink-=h;if(cat.blink<0)cat.blink=rnd(2,5);const sh=cat.blink<.14?1:0,sq=cat.mad>0?.75:hunt?.12:.3;for(const q of kitty.eyes){q.lid.rotation.x=lerp(q.lid.rotation.x,-1.05+Math.max(sh,sq)*1.5,ease(24,h));q.b.rotation.x=clamp((ty-P.y)*.02,-.3,.35);q.b.rotation.y=Math.sin(time*.8)*.08}
    kitty.jaw.position.y=-2.9-cat.open*1.3;kitty.mouth.scale.set(1,.35+cat.open*1.1,1);kitty.mouth.position.y=-2.75-cat.open*.55;kitty.ears.forEach((q,j)=>q.rotation.x=Math.sin(time*2+j*2)*.05-(cat.mad>0?.5:0))}
  // swat
  const W=kitty.paw;if(!hunt){W.visible=aim.visible=aim2.visible=false;return}
  cat.t-=h;if(!cat.att&&cat.t<0&&state==='play'){const fx2=P.x+P.vx*.9,fz2=P.z+P.vz*.9;let b=null,bd=1e9;for(const p of plats){if(p.type==='rail'||p.i%32===0||p.i<i-1||p.i>i+2)continue;const d=Math.hypot(p.x-fx2,p.z-fz2);if(d<bd){bd=d;b=p}}if(b){const[lx,lz]=loc(b,fx2,fz2);cat.att={p:b,lx:clamp(lx,-b.hw+.9,b.hw-.9),lz:clamp(lz,-b.hd+.9,b.hd-.9),t:0,hit:false}}else cat.t=.6}
  const a=cat.att;W.visible=!!a;aim.visible=aim2.visible=!!a&&a.t<1.3;if(a){a.t+=h;const[ox,oz]=wv(a.p,a.lx,a.lz),X=a.p.x+ox,Z=a.p.z+oz,Y=a.p.y,t=a.t,S=1.15;const up=t<S?lerp(17,6.2,Math.min(1,t/.7))+(t>S-.25?(t-S+.25)*5:0):t<S+.12?6.8*(1-((t-S)/.12)**2):t<S+.5?0:(t-S-.5)**2*50;W.position.set(X,Y+1.12+up,Z);W.lookAt(cat.x,W.position.y-2.5+up*.2,cat.z);const k=Math.min(1,t/S);aim.position.set(X,Y+.05,Z);aim2.position.set(X,Y+.04,Z);aim.scale.setScalar(2.3+(1-k)*2.2);aim2.scale.setScalar(2.2*k);aim.material.opacity=.5+.5*Math.sin(t*22);
    if(t>=S+.1&&!a.hit){a.hit=true;a.p.bv-=4;shake=Math.max(shake,.4);sfx('slam');for(let q=0;q<12;q++)puff(X+rnd(-1.6,1.6),Y+.1,Z+rnd(-1.6,1.6),1,{s:.5,v:4});const dx=P.x-X,dz=P.z-Z,d=Math.hypot(dx,dz)||1;if(d<2.35&&P.y<Y+2.2&&P.y>Y-1.5){if(mighty()){cat.mad=2.5;cat.open=1;sfx('meow');trick('Bonked the cat!',20);earn(5);a.t=S+.5}else if(!P.rail)env.hit(a.p,...(()=>{const c=Math.cos(a.p.yaw),s=Math.sin(a.p.yaw),u=dx/d*6,v=dz/d*6;return[u*c-v*s,u*s+v*c]})(),5.5,.35,1)}}
    if(t>S+1.05){cat.att=null;cat.t=rnd(1.5,2.4)-Math.min(.8,i/160)}}}
// ---------- player
const V=()=>({v:0,s:0}),spr=(o,t,k,d,h)=>{o.s+=((t-o.v)*k-o.s*d)*h;o.v+=o.s*h;return o.v};
const A={sq:V(),roll:V(),pitch:V(),hop:V(),ear:V(),earS:V(),bodyR:V(),bodyP:V(),tx:V(),ty:V(),over:V(),rock:V(),hang:V(),hs:1,lead:V(),tn:{a:0,v:0,t:9},still:0,wob:0,ph:0,blink:2,stretch:V()};
const P={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,on:null,coy:0,buf:0,held:false,free:false,stun:0,cp:null,top:0,ax:0,yr:0,rail:null,air:1,flip:0,chili:0,mag:0,bal:false,fever:0,fev:0,chain:0,chT:0};
let state='menu',lives=3,dist=0,got=0,deadT=0,time=0,camYaw=0,fx=0,fy=0,fz=0,shake=0,newBest=false,stage=0,last=null;
const loose={};
function place(p){Object.assign(P,{x:p.x0,y:p.y0+(p.i?5:0),z:p.z0+(p.i?0:2.6),vx:0,vy:0,vz:0,yaw:p.yaw,on:null,coy:0,buf:0,free:false,stun:0,inv:.5,wx:0,wz:0,rail:null,air:1,flip:0,moved:false,act:false,lead:0,pv:0,last:p});Object.assign(A.tn,{a:0,v:0,t:9});A.over.v=A.over.s=A.rock.v=A.rock.s=A.hang.v=A.hang.s=0;if(!p.i){P.z=p.z0+2.6;P.y=p.y0;P.on=p}
  if(mo.g.parent!==lean){lean.add(mo.g);mo.g.rotation.set(0,0,0)}mo.g.position.set(0,2*R,0);loose.on=false;for(const k of['sq','hop','roll','pitch'])A[k].v=A[k].s=0;rig.visible=true;fx=P.x;fy=p.y0;fz=P.z}
function start(){reset();Object.assign(P,{chili:0,mag:0,bal:false,fever:0,fev:0,chain:0,chT:0});setFast(false);goldOn(false);cat.on=false;cat.k=0;cat.att=null;if(gNow().run)save.goal.n=0;goalUI();lives=3;dist=got=0;newBest=false;stage=0;P.cp=plats[0];place(plats[0]);trl.clear();state='play';show();hud();$('tip').hidden=true;hint(true);banner('Ready? Roll!')}
let hinted=0;function hint(v){$('hint').hidden=!v;hinted=v?1:0}
function tip(t){hint(false);const e=$('tip');e.textContent=t;e.hidden=false;clearTimeout(tip.t);tip.t=setTimeout(()=>e.hidden=true,3600)}
const inp={x:0,y:0,jump:false};
function jump(){if(state!=='play')return;P.buf=.14;P.held=true}
function land(p,v){
  P.on=p;P.free=false;P.jp=false;P.last=p;P.coy=.12;const k=clamp(v/20,0,1);A.sq.s-=2+k*7;A.hop.s+=k*4.5;A.wob=Math.max(A.wob,.35+k);A.ear.s-=k*9;p.bv-=k*2.2;shake=Math.max(shake,k*.22);
  if(v>3){sfx('land');puff(P.x,P.y+.08,P.z,4+k*7,{s:.17+k*.1,v:2+k*3,c:p.type==='butter'?'#ffe68a':'#e5cfb4'})}
  P.air=1;P.flip=0;if(p.bull&&v>5&&state==='play'){const d=Math.hypot(P.x-p.x,P.z-p.z);if(d<.95&&P.bi!==p.i){P.bi=p.i;trick('Bullseye!',11);sfx('bull');prog('bull');earn(1);puff(P.x,P.y+.1,P.z,12,{c:'#ffdf7a',hot:1.8,s:.14,v:6,up:3})}}
  if(plats.length){const n=plats.find(q=>q.i===p.i+1);if(n&&NAMES[n.type]&&!save.seen.includes(n.type)){save.seen.push(n.type);tip(NAMES[n.type])}}
  if(p.type==='crumble'&&p.cr<0){p.cr=0;sfx('crack')}
  if(p.type==='spring'&&v>1){P.vy=SV;P.on=null;P.coy=0;P.free=true;A.sq.s+=9;p.bv-=4;sfx('spring');puff(P.x,P.y,P.z,8,{c:'#ff8f7c',s:.2})}
  if(p.type==='check'&&!p.up&&p.i){p.up=true;flagOn(p);P.cp=p;stage=Math.floor(p.i/16);sfx('check');if(lives<3)lives++;if(!catZone(p.i-1))banner('Level '+(p.i/8+1)+'!');puff(P.x,P.y+1,P.z,18,{c:'#ffcf4d',v:6,up:6,s:.16});hud();navigator.vibrate?.(25)}}
const loc=(p,x,z)=>{const c=Math.cos(p.yaw),s=Math.sin(p.yaw),dx=x-p.x,dz=z-p.z;return[dx*c-dz*s,dx*s+dz*c]};
function railOff(p,vy){const t=clamp(P.rt,0,1),a=railAt(p,Math.min(.999,t)),b=railAt(p,Math.min(1,t+.02)),dx=b[0]-a[0],dz=b[2]-a[2]||-1,l=Math.hypot(dx,dz)||1,[u,w]=wv(p,dx/l,dz/l),v=Math.min(P.rs,MAX*1.05);P.vx=u*v;P.vz=w*v;P.vy=vy;P.rail=null;P.free=vy<JV;P.air=1;P.y+=.05;P.offT=.25}
function railStep(p,h){P.rs=Math.min(14.5,P.rs+9*h);const e=.004,a=railAt(p,P.rt),b=railAt(p,P.rt+e),len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/e;P.rt+=P.rs*h/len;const c=railAt(p,P.rt),[x,z]=wv(p,c[0],c[2]),oy=P.yaw;P.x=p.x+x;P.z=p.z+z;P.y=p.y+c[1];const[u,w]=wv(p,(b[0]-a[0]),(b[2]-a[2])),l=Math.hypot(u,w)||1;P.vx=u/l*P.rs;P.vz=w/l*P.rs;P.vy=0;P.yaw+=wrap(Math.atan2(-u,-w)-P.yaw)*ease(14,h);P.yr=lerp(P.yr,wrap(P.yaw-oy)/h*1.5,ease(12,h));P.spd=P.rs;P.ax=0;roll(P.rs*h/R);P.act=true;P.lead=0;feed(h*7);
  if(Math.random()<h*90)puff(P.x,P.y+.05,P.z,1,{c:Math.random()<.4?'#fff1b8':'#ffa327',hot:4,s:.07,v:4.5,up:4,g:16,life:.9,a:1,vx:-P.vx*.25,vz:-P.vz*.25});shake=Math.max(shake,.035);
  const q=Math.floor(p.s+2*p.hd*P.rt-p.hd-6);score(q);if(P.buf>0){P.buf=0;railOff(p,JV);A.sq.s+=7;sfx('jump')}else if(P.rt>=1){railOff(p,7.2);trick('Rail ride!',10)}}
function score(q){if(q>dist){dist=q;$('dist').textContent=q;prog('dist',q);if(q>save.best){if(!newBest&&save.best>30)banner('New best!');newBest=true;save.best=q}}}
// turn around on top of the cheese: the wheel just rolls the other way, the mouse pivots
const roll=v=>{spin.rotation.x-=v*(P.wf?-1:1)};
function about(dir){P.yaw+=Math.PI;P.wf=!P.wf;wface.rotation.y=P.wf?Math.PI:0;A.roll.v*=-1;A.roll.s*=-1;const c=A.tn.v;let a=Math.abs(c)<.3?c-Math.sign(dir||1)*Math.PI:c>0?c-Math.PI:c+Math.PI;Object.assign(A.tn,{a,v:a,t:0});A.ty.s+=Math.sign(a)*9;A.earS.s-=Math.sign(a)*5;if(P.on){A.hop.s+=1.9;A.sq.s-=2.2;sfx('turn')}}
function step(h){
  const MAX=9*(P.chili>0?1.24:P.fever>0?1.1:1);buffs(h);
  for(const p of plats)if(p.i>=(P.last?.i||0)-3)stepPlat(p,h);
  const f0=fw(camYaw),r0=rt(camYaw);let wx=f0[0]*inp.y+r0[0]*inp.x,wz=f0[1]*inp.y+r0[1]*inp.x;const m=Math.min(1,Math.hypot(wx,wz));
  P.stun=Math.max(0,P.stun-h);P.inv=Math.max(0,(P.inv||0)-h);if(P.stun){wx=wz=0}const act=m>.12&&!P.stun;
  P.buf=Math.max(0,P.buf-h);P.offT=Math.max(0,(P.offT||0)-h);if(P.rail){railStep(P.rail,h);return}let oy=P.yaw;const ovx=P.vx,ovz=P.vz;
  if(P.on){const p=P.on;P.x+=p.dx;P.z+=p.dz;if(p.dyaw){const c=Math.cos(p.dyaw),q=Math.sin(p.dyaw),X=P.x-p.x,Z=P.z-p.z;P.x=p.x+X*c+Z*q;P.z=p.z-X*q+Z*c;P.yaw+=p.dyaw}P.coy=.12;
    const slip=p.type==='butter';let f=fw(P.yaw),s=P.vx*f[0]+P.vz*f[1],tgt=0,rate=slip?1.6:7.5;
    if(act){let df=wrap(Math.atan2(-wx,-wz)-P.yaw);if(Math.abs(df)>1.95){if(Math.abs(s)>4)A.bodyP.s+=5;about(df);oy+=Math.PI;s=-s;df=wrap(df+Math.PI)}P.lead=df;
      P.yaw+=clamp(df,-1,1)*(slip?4:lerp(10,6.4,clamp(Math.abs(s)/MAX,0,1)))*h*1.15;tgt=MAX*m*clamp(Math.cos(df),.2,1);rate=s<-.2?(slip?10:44):slip?9:s<tgt?21:14;
      if(s<-2.5&&Math.random()<h*75)puff(P.x,P.y+.08,P.z,1,{s:.2,v:1.6,vx:P.vx*.35,vz:P.vz*.35})}
    else{P.lead=0;if(!P.stun&&Math.abs(s)<4.5){const q=wrap(P.yaw-camYaw),t=Math.abs(q)<1.8?0:Math.PI;P.yaw-=wrap(q-t)*ease(7*(1-Math.abs(s)/4.5)+1,h)} // straighten up, so he always leans over the front
      if(!slip)rate=lerp(17,11,clamp(Math.abs(s)/MAX,0,1))}
    const v=Math.hypot(P.vx,P.vz)*Math.sign(s||1);f=fw(P.yaw);const r=rt(P.yaw);let s2=P.vx*f[0]+P.vz*f[1],l=P.vx*r[0]+P.vz*r[1];if(!slip)s2=lerp(s2,v,.85);l*=Math.exp(-(slip?1.2:12)*h);
    s2+=clamp(tgt-s2,-rate*h,rate*h);P.vx=f[0]*s2+r[0]*l;P.vz=f[1]*s2+r[1]*l;P.vy=0;P.y=p.y}
  else{P.coy=Math.max(0,P.coy-h);
    if(act){P.vx+=wx*27*h;P.vz+=wz*27*h;const v=Math.hypot(P.vx,P.vz);if(v>MAX){P.vx*=MAX/v;P.vz*=MAX/v}if(v>1.5){let q=wrap(Math.atan2(-P.vx,-P.vz)-P.yaw);if(Math.abs(q)>2&&!P.flip){about(q);oy+=Math.PI;q=wrap(q+Math.PI)}P.yaw+=clamp(q,-1,1)*5*h}}
    else{const k=Math.exp(-(P.stun?.3:2.2)*h);P.vx*=k;P.vz*=k}
    P.vy-=(P.vy>0?(P.held||P.free?GU:62):P.bal&&P.held?9:GD)*h;if(P.bal&&P.held&&P.vy<-5)P.vy=-5;P.vy=Math.max(P.vy,-30)}
  if(P.buf>0&&P.coy>0&&!P.stun){P.buf=0;P.coy=0;const pl=P.on;P.on=null;P.free=false;P.jp=true;P.vy=JV+Math.max(0,pl?pl.dy/h*.5:0);P.y+=.02;A.sq.s+=7.5;A.hop.s-=1.5;A.ear.s-=8;sfx('jump');puff(P.x,P.y+.05,P.z,5,{s:.15,v:2});if(hinted&&++hinted>3)hint(false)}
  else if(P.buf>0&&!P.on&&P.air&&!P.stun&&!(P.vy<0&&plats.some(p=>{if(p.type==='rail')return false;const[a,b]=loc(p,P.x,P.z);return Math.abs(a)<p.hw+.2&&Math.abs(b)<p.hd+.3&&P.y>=p.y-.3&&P.y-p.y<1.3}))){P.buf=0;P.air=0;P.vy=Math.max(P.vy*.25,0)+9.4;P.free=true;P.flip=.001;P.fk=Math.abs(inp.x)>.55?1:P.fk===2?0:2;P.fs=Math.sign(inp.x)||1;A.sq.s+=6;sfx('flip');trick(['Cheese flip!','Big spin!','Barrel roll!'][P.fk],10);prog('flip');puff(P.x,P.y,P.z,7,{c:'#fff',s:.26,v:3})}
  if(P.flip>0)P.flip=Math.min(1,P.flip+h*1.95);
  const py=P.y,wk=P.on?2.5:4.2;P.x+=(P.vx+(P.wx||0)*wk)*h;P.z+=(P.vz+(P.wz||0)*wk)*h;P.wx=P.wz=0;P.y+=P.vy*h;
  if(P.on){const p=P.on,[lx,lz]=loc(p,P.x,P.z);
    if(p.type==='check'&&Math.abs(lx)>p.hw-.75&&Math.abs(lz)<p.hd){const k=(Math.abs(lx)-(p.hw-.75))*Math.sign(lx),r=rt(p.yaw);P.x-=r[0]*k;P.z-=r[1]*k}
    if((p.round?Math.hypot(lx,lz)>p.hw+.2:Math.abs(lx)>p.hw+.16||Math.abs(lz)>p.hd+.3)||p.fy<-.6){P.on=null;P.vy=Math.min(0,p.dy/h)*.5}}
  else for(const p of plats){if(p.type==='rail'){const[a,b]=loc(p,P.x,P.z);if(b<p.hd+3.4&&b>-p.hd&&!P.offT&&P.y>p.y-3){const t=(p.hd-b)/(2*p.hd),c=railAt(p,Math.max(0,t));if(Math.abs(a-c[0])<2.8&&P.vy<5){const k=(c[0]-a)*ease(7,h),r=rt(p.yaw);P.x+=r[0]*k;P.z+=r[1]*k}if(b<p.hd+.7&&P.vy<=0&&Math.abs(a-c[0])<1.3&&P.y<=p.y+c[1]+.12&&P.y>p.y+c[1]-1.2){P.rail=p;P.rt=Math.max(0,t);P.rs=Math.max(8,Math.hypot(P.vx,P.vz));P.last=p;P.free=false;P.flip=0;A.sq.s-=5;sfx('rail');if(P.ri!==p.i){P.ri=p.i;prog('rail')}break}}continue}
    const[lx,lz]=loc(p,P.x,P.z),mx=p.hw+.18,mz=p.hd+.34;if(Math.abs(lx)>mx||Math.abs(lz)>mz||p.fy<-.8)continue;const rr=Math.hypot(lx,lz);if(p.round&&rr>p.hw+.24)continue;
    if(P.vy<=0&&py>=p.y-Math.max(.4,-p.dy+.02)-(.05)&&P.y<=p.y){const v=-P.vy;P.y=p.y;P.vy=0;land(p,v);break}
    if(P.y<p.y-.4&&P.y+2*R>p.y-1.1){ // bump into the side
      const ex=mx-Math.abs(lx),ez=mz-Math.abs(lz),r=rt(p.yaw),f=fw(p.yaw);let nx,nz,e;if(p.round){e=p.hw+.24-rr;nx=(P.x-p.x)/(rr||1);nz=(P.z-p.z)/(rr||1)}else if(ex<ez){e=ex;nx=r[0]*Math.sign(lx);nz=r[1]*Math.sign(lx)}else{e=ez;nx=-f[0]*Math.sign(lz);nz=-f[1]*Math.sign(lz)}
      P.x+=nx*e;P.z+=nz*e;const d=P.vx*nx+P.vz*nz;if(d<0){P.vx-=nx*d*1.25;P.vz-=nz*d*1.25;if(d<-4)sfx('land')}}}
  for(const p of plats)if(p.pin&&P.y>p.y-.6&&P.y<p.y+1.2&&!P.inv){const a=p.pin.rotation.y,ux=Math.cos(a),uz=-Math.sin(a),[dx,dz]=loc(p,P.x,P.z),t=clamp(dx*ux+dz*uz,-p.pinL,p.pinL),qx=dx-ux*t,qz=dz-uz*t,d=Math.hypot(qx,qz);if(d<.74)env.hit(p,qx/(d||1)*4.6,qz/(d||1)*4.6,5.5,.24)}
  for(const p of plats)if(p.ob&&Math.abs(p.i-(P.last?.i||0))<2){const[x,z]=loc(p,P.x,P.z);if(Math.abs(x)<p.hw+1.4&&Math.abs(z)<p.hd+1)p.ob.touch(x,z,P.y-p.y,P.vy)}
  const f=fw(P.yaw);P.spd=P.vx*f[0]+P.vz*f[1];roll(P.spd*(P.on?1:1.05)*h/R);{const v=Math.abs(P.spd);if(v>2.5)P.moved=true;if(P.on&&!act&&P.moved&&v<.12&&P.pv>=.12){A.rock.s+=1.5;sfx('stop')}P.pv=v;P.act=act}P.yr=lerp(P.yr,wrap(P.yaw-oy)/h,ease(14,h));P.ax=lerp(P.ax,((P.vx-ovx)*f[0]+(P.vz-ovz)*f[1])/h,ease(10,h));
  if(P.on){const p=P.on,lz=(P.x-p.x)*Math.sin(p.yaw0)+(P.z-p.z)*Math.cos(p.yaw0),q=Math.floor(p.s-lz-6);score(q)}
  if(state==='play'&&P.y<(P.last?.y0??0)-5.5||P.y<-7){if(P.fever>0)rescue('fev');else if(P.bal)rescue('bal');else fall()}
}
function fall(){state='fall';deadT=0;sfx('fall');P.on=null;P.flip=0;P.vy=Math.max(P.vy,-9);P.vx*=.5;P.vz*=.5;store()}
function afterFall(){lives--;hud();if(lives>0){for(const p of plats){p.cr=-1;p.fy=0;p.fv=0}P.chili=0;place(P.cp);camYaw=P.cp.yaw;trl.clear();state='play';puff(P.x,P.y,P.z,10,{c:'#fff',s:.35,v:3})}else{state='over';P.fever=0;P.fev=0;setFast(false);goldOn(false);sfx('over');store();goalUI();$('odist').textContent=dist;$('obest').textContent=save.best;$('ocr').textContent=got;$('onew').hidden=!newBest;show()}}

// ---------- animation
const ease3=t=>t*t*(3-2*t);
function animate(h){
  const g=!!(P.on||P.rail),s=clamp((P.spd||0)/MAX,-1,1),as=Math.abs(s);
  const near=P.rail?.55:g?(()=>{const[lx,lz]=loc(P.on,P.x,P.z);return clamp(1-(P.on.round?P.on.hw-Math.hypot(lx,lz):Math.min(P.on.hw-Math.abs(lx),P.on.hd-Math.abs(lz)))/.7,0,1)})():0;
  A.wob=Math.max(near*.9,A.wob*Math.exp(-1.5*h));
  spr(A.sq,g?0:clamp(P.vy*.012,-.08,.16),260,13,h);const q=clamp(A.sq.v,-.34,.3);sq.scale.set(1-q*.4,1+q,1-q*.5);
  spr(A.roll,P.rail?clamp(P.yr*s*.11,-.5,.5):clamp((g?P.yr*s*.1:0)+Math.sin(wrap(P.yaw-camYaw))*s*(g?.6:.46),-.62,.62),70,11,h);const bk=clamp(Math.abs(A.roll.v)/.5,0,1);
  // off the edge: the cheese tips over flat and he hangs on to it
  {const nx=plats.find(p=>p.i===(P.last?.i||0)+1),lo=Math.min(P.last?.y0??0,nx&&nx.type!=='rail'?nx.y0-(nx.type==='lift'?nx.amp:0):99),hg=state==='fall'||state==='play'&&!g&&P.vy<0&&!P.flip&&P.y<(P.jp?lo-.3:(P.last?.y0??0)-.12)?1:0;if(hg&&A.hang.v<.05)A.hs=Math.abs(A.roll.v)>.06?Math.sign(A.roll.v):inp.x>.2?-1:1;spr(A.hang,hg,170,17,h);if(!hg&&A.hang.v<0)A.hang.v=A.hang.s=0}
  const HG=clamp(A.hang.v,0,1.12),H1=Math.min(1,HG),th=A.hs*HG*1.22;spr(A.pitch,g?clamp(-P.ax*.006,-.16,.16):clamp(P.vy*.012,-.2,.16),80,13,h);
  {const u=P.flip>0?P.flip*P.flip*(3-2*P.flip)*6.283:0,c=1.7;lean.position.set(0,0,0);if(P.fk===0){lean.rotation.set(-u,0,A.roll.v);lean.position.set(0,c-c*Math.cos(u),c*Math.sin(u))}else if(P.fk===1)lean.rotation.set(0,-u*P.fs*1,A.roll.v);else{lean.rotation.set(0,0,A.roll.v+u*(P.fs||1));lean.position.set(c*Math.sin(u*(P.fs||1)),c-c*Math.cos(u),0)}
  if(HG>.001){lean.rotation.z+=th-A.roll.v*H1;lean.position.x+=R*Math.sin(th);lean.position.y+=R*(1-Math.cos(th));lean.rotation.x+=.16*H1}
  A.big=lerp(A.big||1,P.fever>0?1.38:1,ease(6,h));rig.scale.setScalar(A.big);lift.visible=P.bal&&state!=='menu';if(P.bal){lift.rotation.set(clamp(-(P.spd||0)*.045,-.5,.3)+Math.sin(time*2)*.06,0,Math.sin(time*1.6)*.08+A.roll.v*.6)}const pr0=HM.prop.userData.spin;if(pr0)pr0.rotation.y+=h*(4+as*30)}
  mo.nose.position.y=.23+Math.sin(time*17)*.006*(Math.sin(time*1.3)>.2?1:0);mo.mouth.scale.y=lerp(mo.mouth.scale.y,state==='fall'?.12:P.flip>0||P.chili>0||P.fever>0?.075:.001,ease(18,h));
  A.tn.t+=h;{const u=clamp(A.tn.t/.34,0,1);A.tn.v=A.tn.a*(1-u*u*(3-2*u))}const tn=A.tn.v,tw=clamp(Math.abs(tn)/1.6,0,1);
  spr(A.lead,g?clamp((P.lead||0)*.5,-.6,.6):0,120,16,h);spr(A.rock,0,70,5.5,h);
  // he just stands up straight on the cheese when you stop
  A.still=0;
  const O=clamp(A.over.v,0,1.16),O1=Math.min(1,O);
  {const k=A.rock.v,f=fw(P.yaw);rig.position.set(P.x+f[0]*k*R,P.y,P.z+f[1]*k*R);spin.rotation.x-=(k-(A.rk||0))*(P.wf?-1:1);A.rk=k}rig.rotation.y=P.yaw;
  {
    spr(A.hop,g?0:P.vy<0?.26:.03,130,13,h);if(A.hop.v<0){A.hop.v=0;A.hop.s*=-.2}
    {const d=.7*H1;mo.g.position.set(-d*Math.sin(th)-A.hs*.1*H1,2*R*(1+q)-.02+A.hop.v*(1-H1)-d*Math.cos(th)+.3*H1,0)}const w=A.wob*(1-H1),t=time;
    spr(A.bodyR,-A.roll.v*.12*(1-H1)+Math.sin(t*9)*.16*w+Math.sin(t*2.1)*.035,110,11,h);spr(A.bodyP,g?clamp(-P.ax*.012-s*.2,-.5,.42)-bk*.34*as+Math.sin(t*7.3)*.12*w:clamp(-.15+P.vy*.014,-.42,.2),100,11,h);
    const sl=.4*O1;mo.g.rotation.set(0,(tn+A.lead.v)*(1-H1)-A.hs*.8*H1,-th*.86+Math.sin(t*6)*.07*H1,'ZYX');mo.tilt.position.set(0,R*(Math.cos(sl)-1),R*Math.sin(sl));mo.tilt.rotation.set(A.bodyP.v*(1-O1)-1.36*O,0,A.bodyR.v*(1-O1*.85));
    A.ph+=h*clamp(as*31,0,27)*Math.sign(s||1);if(tw>.05)A.ph+=h*19*tw;const run=g?Math.max(clamp(as*3,0,1),tw*.85):0;
    mo.feet.forEach((f,i)=>{const a=A.ph+i*Math.PI,z=-Math.sin(a)*.24*run,l=Math.max(0,-Math.cos(a))*.17*run;if(g){f.position.set((i?-1:1)*.17,l-z*z*.5,z);f.rotation.x=z*1.1+l*1.5}else{f.position.set((i?-1:1)*.2,.03,.05+Math.sin(t*22+i*3)*.09);f.rotation.x=.5+Math.sin(t*22+i*3)*.4}
      if(O>.01){const kick=i?clamp(A.over.s*.05+Math.max(0,O-1)*1.6,0,.5)+(A.still>1?Math.max(0,Math.sin(A.still*2.4))*.16:0):Math.max(0,O-1)*.7;f.rotation.x+=1.36*O+sl-kick*2.2;f.position.y+=kick*.35;f.position.z+=kick*.55}});
    mo.body.position.z=.4*O1;mo.body.position.y=g?Math.abs(Math.sin(A.ph))*.06*run+Math.min(0,q*.4):.05;mo.body.scale.set(1-q*.25,1+q*.35,1-q*.25);
    mo.body.rotation.y=Math.sin(A.ph)*.1*run;const peek=A.still<1.1?-.5:-.5+1.15*ease3(clamp((A.still-1.1)/.5,0,1))*(A.still%7<5?1:.0),gaze=A.still>1.5?Math.sin((A.still-1.5)*1.25)*.13:0;A.pk=lerp(A.pk||0,peek,ease(7,h));mo.head.rotation.set(-A.bodyP.v*.6*(1-O1)+(g?0:P.vy*-.016)+A.pk*O1,clamp(P.yr*.09,-.5,.5)-mo.body.rotation.y+(state==='menu'?Math.sin(t*.7)*.25:0)+clamp(-tn*.45,-.85,.85)+A.lead.v*.6,-A.bodyR.v*.6+gaze*O1);
    mo.arms.forEach((a,i)=>{const k=i?-1:1,up=g?1.15+w*.5:P.vy>0?1.9:2.5,sw=Math.sin(A.ph+i*Math.PI)*.35*run,wm=w*(Math.sin(t*15+i*2.4))*.8;let z=k*(up+wm*.6+Math.sin(t*3+i)*.06+(g?0:Math.sin(t*26+i)*.25))+A.bodyR.v*1.2,x=sw+w*Math.cos(t*15+i*2.4)*.7;z+=k*tw*.55;if(O>.01){const fl=clamp(Math.abs(A.over.s)*.3-as,0,1);z=lerp(z,k*(.42+fl*1.5),O1);x=lerp(x,1.25+Math.sin(t*2.2+i*2)*.07+fl*Math.sin(t*24+i*2.6)*.9,O1)}if(g&&bk>.05){const b=bk*as*(1-tw);z=lerp(z,k*.5,b*.85);x=lerp(x,.75,b*.85)}if(H1>.02){const near=(i?-1:1)===A.hs*-1;z=lerp(z,k*(near?.1:-.12),H1);x=lerp(x,(near?1.62:1.42)+Math.sin(t*13+i*2)*.05,H1)}if(state==='menu'&&!i){z=2.5+Math.sin(t*8)*.35;x=-.2}a.rotation.z=lerp(a.rotation.z,z,ease(16,h));a.rotation.x=lerp(a.rotation.x,x,ease(16,h))});
  }
  spr(A.ear,g?-O1*.55+as*.35+Math.sin(A.ph*2)*.05*as:clamp(-P.vy*.05,-.5,.75),150,9,h);spr(A.earS,clamp(P.yr*.07,-.4,.4),120,9,h);
  mo.ears.forEach((e,i)=>{const k=i?-1:1;e.rotation.x=A.ear.v*.8;e.rotation.z=-k*(.55+clamp(A.ear.v,-.3,.5)*.5)+A.earS.v});
  A.blink-=h;if(A.blink<0)A.blink=rnd(1.6,4);mo.eyes.scale.y=A.blink<.1?.12:g?1:1.18;
  spr(A.tx,g?-.16-as*.05:clamp(P.vy*.05,-.5,.5),60,7,h);spr(A.ty,clamp(-P.yr*.14,-.55,.55),50,6,h);
  mo.tail.forEach((e,i)=>{e.rotation.x=(i?-A.tx.v*.45+Math.sin(time*(3+as*7)-i*.7)*(.07+as*.06):-.35);e.rotation.y=A.ty.v*.5+Math.sin(time*(2.4+as*5)-i*.6)*.09});
  const wind=g?as:clamp(Math.abs(P.vy)*.08+as*.7,0,1.2);mo.scarf.forEach((c,k)=>c.forEach((e,i)=>{e.rotation.x=(i?0:-(.22+wind*1.05)+(g?0:clamp(P.vy*.04,-.9,.5)))+Math.sin(time*(5+wind*10)-i*1.1+k)*(.06+wind*.17);e.rotation.z=A.ty.v*.3+(k?-1:1)*(.06+(i<1?.12:.03)*O1)}));
}
function camera(h){
  const n=plats.find(p=>p.i===(P.last?.i||0)+1),n2=plats.find(p=>p.i===(P.last?.i||0)+2);let ty=P.last?.yaw0||0;if(n){const dx=(n2||n).x0-P.x,dz=(n2||n).z0-P.z;if(Math.hypot(dx,dz)>3)ty=lerp(ty,ty+wrap(Math.atan2(-dx,-dz)-ty),.8)}
  const port=cam.aspect<.8;
  if(state==='menu'){const a=P.yaw+Math.PI-.55+Math.sin(time*.25)*.25,d=port?7:6.4;camYaw=P.yaw;fx=P.x;fy=P.y;fz=P.z;const f=fw(a);cam.position.set(P.x-f[0]*(d+(port?1:0)),P.y+2.6,P.z-f[1]*(d+(port?1:0)));const sh=port?-.35:-1.5,r=rt(a);cam.lookAt(P.x+r[0]*sh,P.y+(port?1.12:2),P.z+r[1]*sh);setFov(port?56:46,h,1);return}
  camYaw+=wrap(ty-camYaw)*ease(2.1,h);
  const hk=hcam=lerp(hcam,A.hang.v>.25?1:0,ease(A.hang.v>.25?7:4,h));const e=ease(11,h);fx=lerp(fx,P.x,e);fz=lerp(fz,P.z,e);if(state==='play')fy=lerp(fy,P.on||P.rail?P.y:Math.max((P.last?.y0??P.y)-1,P.vy>12||P.free?P.y-.8:lerp(P.last?.y0??P.y,P.y,.3)),ease(P.on||P.rail?6:5,h));if(hk>.02&&A.hang.v>.25)fy=lerp(fy,Math.max(P.y+.4,-9),ease(9,h)*hk);
  const f=fw(camYaw);cback=lerp(cback,state==='play'&&!P.rail?clamp(-(P.vx*f[0]+P.vz*f[1])/5,0,1):0,ease(3.2,h));const zo=(A.big-1)*4+cat.k*1.6+cback*2.6,d=lerp((port?6.5:6.3)+zo,Math.max(.9,(port?3.1:2.9)-Math.max(0,(P.last?.y0??0)-P.y)*.75),hk),ht=lerp((port?4.3:3.9)+zo*.55,port?5.6:5,hk);cx=lerp(cx,fx-f[0]*d,camSnap);cy=lerp(cy,Math.max(fy+ht,hk>.02?((P.last?.y0??0)+4.6)*hk+(fy+ht)*(1-hk):-99),camSnap);cz=lerp(cz,fz-f[1]*d,camSnap);camSnap=Math.min(1,camSnap+h*.9);
  shake*=Math.exp(-9*h);const k=calm?0:shake;cam.position.set(cx+Math.sin(time*71)*k,cy+Math.sin(time*83)*k,cz);
  const la=lerp(5.4-cback*3.6,.5,hk);look.set(fx+f[0]*la,fy+lerp((port?1.35:1.5)-cback*.5,.4,hk),fz+f[1]*la);cam.lookAt(look);cam.rotateZ(calm?0:-P.yr*.006);setFov((port?64:56)+clamp((P.spd||0)/MAX,0,1)*6+(P.chili>0?9:P.rail?6:P.fever>0?4:0),h,4)}
let hcam=0,cback=0,cx=0,cy=0,cz=0,camSnap=1,fov=60;const look=new T.Vector3(),tv=new T.Vector3();
function setFov(v,h,k){fov=lerp(fov,v,ease(k+1,h));cam.fov=fov;cam.updateProjectionMatrix()}
function world(h){
  while(plats.length&&plats[plats.length-1].i<(P.last?.i||0)+13)add();
  while(plats.length&&plats[0].i<(P.cp?.i||0)-2)kill(plats.shift());
  for(let i=crumbs.length;i--;){const c=crumbs[i];c.a+=h*2.4;c.m.rotation.y=c.a;const dx=P.x-c.x,dy=P.y+1.2-c.y,dz=P.z-c.z,d=Math.hypot(dx,dy*.8,dz);
    if(d<(P.mag>0?11:P.fever>0?6:2.6)&&state==='play'){const k=ease(15,h);c.x+=dx*k;c.y+=dy*k;c.z+=dz*k}c.m.position.set(c.x,c.y+Math.sin(c.a*1.3)*.09,c.z);c.m.visible=state==='menu'||Math.hypot(c.x-cam.position.x,c.y-cam.position.y,c.z-cam.position.z)>5.6;
    if(d<1.25&&state==='play'){{const w=P.fever>0?2:1;got+=w;save.crumbs+=w;feed(3.4);prog('crumb',got)}bump();sfx('crumb');puff(c.x,c.y,c.z,4,{c:'#ffd45e',s:.1,v:3,up:3});scene.remove(c.m);crumbs.splice(i,1)}else if(c.i<(P.cp?.i||0)-2){scene.remove(c.m);crumbs.splice(i,1)}}
  for(let i=items.length;i--;){const c=items[i];c.a+=h;c.m.rotation.y=c.a*2;c.m.position.y=c.y+Math.sin(c.a*2.6)*.16;const d=Math.hypot(P.x-c.x,(P.y+1.2-c.y)*.7,P.z-c.z);if(d<1.7&&state==='play'){P[c.k==='chili'?'chili':c.k==='magnet'?'mag':'bal']=c.k==='chili'?4.2:c.k==='magnet'?12:true;sfx('power');pop({chili:'Chili! Smash everything!',magnet:'Crumb magnet!',balloon:'Balloon! Hold jump to float.'}[c.k]);puff(c.x,c.y,c.z,12,{c:'#fff0c0',hot:1.8,s:.2,v:5});scene.remove(c.m);items.splice(i,1)}else if(c.i<(P.cp?.i||0)-2){scene.remove(c.m);items.splice(i,1)}}
  deb.step(h,(x,z)=>{for(const p of plats){if(p.type==='rail'||Math.abs(p.i-(P.last?.i||0))>2)continue;const[a,b]=loc(p,x,z);if(Math.abs(a)<p.hw&&Math.abs(b)<p.hd)return p.y}return null});
  catStep(h);{const w=(time*5)%420-210,f=fw(camYaw),r=rt(camYaw);flock.position.set(P.x+f[0]*95+r[0]*w,24+Math.sin(time*.2)*4,P.z+f[1]*95+r[1]*w);flock.rotation.y=camYaw-Math.PI/2;flakes.material.uniforms.c.value.copy(cam.position);flakes.material.uniforms.px.value=pr;flakes.visible=U.star.value>.05}
  {const e=$('fev');e.style.setProperty('--v',P.fev+'%');e.classList.toggle('hot',P.fever>0);const L=[P.chili>0&&'Chili '+Math.ceil(P.chili),P.mag>0&&'Magnet '+Math.ceil(P.mag),P.bal&&'Balloon'].filter(Boolean).join('  '),c=$('pw');if(c.textContent!==L){c.textContent=L;c.hidden=!L}}
  for(const p of plats)if(p.ob?.Fs){const k=Math.abs(p.i-(P.last?.i||0))<3?furN:3;for(const f of p.ob.Fs)f.count=k}
  let u=null;if(state!=='fall'&&!P.rail)for(const p of plats){if(p.type==='rail')continue;const[a,b]=loc(p,P.x,P.z);if(Math.abs(a)<p.hw&&Math.abs(b)<p.hd&&(!p.round||Math.hypot(a,b)<p.hw)&&p.y<=P.y+.05&&(!u||p.y>u.y))u=p}blob.visible=!!u;if(u){const a=P.y-u.y;blob.position.set(P.x,u.y+.03,P.z);blob.rotation.y=P.yaw;blob.scale.set(.5+a*.09,1,.8+a*.05);blob.material.opacity=clamp(.42-a*.03,.2,.42)}
  sun.target.position.set(P.x,fy,P.z);sun.position.copy(U.sun.value).multiplyScalar(34).add(sun.target.position);
  sea.position.set(cam.position.x,-20,cam.position.z);U.off.value.set(cam.position.x,cam.position.z);U.t.value=time;dome.position.copy(cam.position);
  bal.forEach((b,i)=>{const g=b.userData;if(g.z>P.z+40){g.z=P.z-rnd(130,190);g.x=P.x+rnd(28,70)*(Math.random()<.5?-1:1)}b.position.set(g.x+Math.sin(time*.1+i)*4,g.y+Math.sin(time*.35+i*2)*1.2,g.z);b.rotation.y=time*.05+i});
  for(const g of hills){const f=fw(camYaw),r=rt(camYaw),dx=g.position.x-P.x,dz=g.position.z-P.z;if(g.userData.fan)g.userData.fan.rotation.z+=h*.7;if(dx*f[0]+dz*f[1]<-75){const a=rnd(170,215),s=rnd(40,84)*(g.userData.n%2?1:-1);g.position.set(P.x+f[0]*a+r[0]*s,-14,P.z+f[1]*a+r[1]*s);g.rotation.y=camYaw-Math.sign(s)*rnd(.5,1.1)}}
  {const k=state==='play'&&A.hang.v<.3?clamp((Math.hypot(P.vx,P.vz)-5.5)/3,0,1):0;trl.step(h,P.x,P.y+.05,P.z,P.yaw,k,P.fever>0?'#fff0a0':P.chili>0?'#ff7a2a':'#ffc94a')}
  mo.ribbon();track();
  light(stage,ease(.7,h));stepPuffs(h);stepTufts()}

// ---------- loop
let plain=false,low=false,prev=0,run=true,slow=0,fast=0,pr=Math.min(devicePixelRatio||1,2);
let post=null;try{post=makePost(ren)}catch(e){}
function draw(){if(post&&!plain){post.U.sp.value=lerp(post.U.sp.value,calm?0:P.chili>0?1:P.fever>0?.45:P.rail?.4:0,.12);post.U.warm.value=lerp(post.U.warm.value,P.fever>0?1:P.chili>0?.7:0,.1);post.U.tm.value=time%10;post.render(scene,cam)}else ren.render(scene,cam)}
function size(){const w=innerWidth,h=innerHeight;ren.setPixelRatio(pr);ren.setSize(w,h,false);post?.size(w*pr|0,h*pr|0);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
export function frame(dt){if(state==='play'&&!calm)dt*=1-.55*clamp(A.hang.v,0,1);time+=dt;const n=Math.ceil(dt/(1/120)),h=dt/n;
  if(state==='play')for(let i=0;i<n&&state==='play';i++)step(h);
  else if(state==='fall'){deadT+=dt;for(const p of plats)stepPlat(p,dt);P.vy-=13*dt;P.x+=P.vx*dt;P.z+=P.vz*dt;P.y+=P.vy*dt;roll(1.6*dt);if(rig.visible&&P.y<-12){rig.visible=false;puff(P.x,-9.5,P.z,14,{c:'#fff',s:1.6,v:5,up:6,a:.9});sfx('puff')}if(deadT>1.5)afterFall()}
  else for(const p of plats)stepPlat(p,dt);
  for(let i=0;i<n;i++)animate(h);camera(dt);world(dt);rolling(state==='play'&&P.rail?1:state==='play'&&P.on?clamp(Math.abs(P.spd)/MAX,0,1):0)}
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-prev)/1000||0);prev=t;if(!run)return;pad();
  // drop picture sharpness on slow phones, so jumps stay smooth
  if(dt>.024)slow++;else slow=Math.max(0,slow-.5);if(slow>70){slow=0;if(!low){low=true;lowFur();pr=Math.max(1,pr-.35);size()}else if(!plain&&pr<=1.35){plain=true}else if(pr>1){pr=Math.max(1,pr-.35);size()}}
  frame(dt);draw()}

// ---------- screens
function show(){$('menu').hidden=state!=='menu';$('over').hidden=state!=='over';$('hud').hidden=state==='menu'||state==='over';$('pad').hidden=$('hud').hidden}
function hud(){$('dist').textContent=dist;$('cr').textContent=save.crumbs;[...$('lives').children].forEach((e,i)=>e.classList.toggle('off',i>=lives));$('lives').setAttribute('aria-label',lives+' lives left')}
function banner(t){const b=$('ban');b.textContent=t;b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}
let tab='cheese';function shop(){$('wallet').textContent=save.crumbs;$('mbest').textContent=save.best;goalUI();for(const t of['cheese','hats'])$('tab-'+t).setAttribute('aria-pressed',tab===t);const hat=tab==='hats',L=hat?HATS:SKINS,mine=hat?save.hats:save.own;
  $('shop').replaceChildren(...L.map(k=>{const b=document.createElement('button'),own=mine.includes(k.id),sel=(hat?save.hat:save.skin)===k.id;b.id=(hat?'hat-':'skin-')+k.id;b.className='sk'+(sel?' sel':'')+(own?'':' lock');b.setAttribute('aria-pressed',sel);
  b.innerHTML=hat?`<i class="h" style="--f:${k.c}"><svg viewBox="0 0 44 44">${HI[k.id]}</svg></i><b></b><span></span>`:`<i style="--f:${k.face};--r:${k.rim};--b:${k.band};--h:${k.hole}"></i><b></b><span></span>`;b.children[1].textContent=k.name;b.children[2].textContent=sel?(hat?'Wearing':'Rolling'):own?'Pick':k.cost?k.cost+' crumbs':'Free';
  b.onclick=()=>{wake();if(!own){if(save.crumbs<k.cost){toast(`You need ${k.cost-save.crumbs} more crumbs for the ${k.name}.`);return}save.crumbs-=k.cost;mine.push(k.id);sfx('check')}else sfx('ui');if(hat){save.hat=k.id;wear()}else{save.skin=k.id;skin()}store();shop();A.sq.s+=6;A.hop.s+=3};return b}))}
const HI={none:'<circle cx="11" cy="13" r="9" fill="#eee4d6"/><circle cx="33" cy="13" r="9" fill="#eee4d6"/><circle cx="22" cy="26" r="14" fill="#fbf5ea"/><circle cx="17" cy="24" r="2" fill="#2a1a12"/><circle cx="27" cy="24" r="2" fill="#2a1a12"/><circle cx="22" cy="30" r="2.500" fill="#e39a92"/>',goggles:'<path d="M4 20h36" stroke="#5b3524" stroke-width="5"/><circle cx="14" cy="22" r="8.500" fill="#7cc4ec" stroke="#c98f35" stroke-width="4"/><circle cx="31" cy="22" r="8.500" fill="#7cc4ec" stroke="#c98f35" stroke-width="4"/>',santa:'<path d="M8 32C10 14 20 6 34 14L30 32z" fill="#cf2330"/><circle cx="35" cy="16" r="5" fill="#fff"/><rect x="5" y="29" width="29" height="8" rx="4" fill="#fff"/>',prop:'<path d="M8 32a14 14 0 0 1 28 0z" fill="#e8b52c"/><path d="M17 32a14 20 0 0 1 10 0z" fill="#c22530"/><path d="M22 18v-6" stroke="#666" stroke-width="2.500"/><path d="M9 11h26" stroke="#c22530" stroke-width="5" stroke-linecap="round"/>',chef:'<path d="M12 24a7 7 0 1 1 3-13 9 9 0 0 1 14 0 7 7 0 1 1 3 13v11H12z" fill="#fff" stroke="#b9ab97" stroke-width="2"/>',crown:'<path d="M7 34V14l8 8 7-12 7 12 8-8v20z" fill="#f0b429" stroke="#8a4b00" stroke-width="2.500" stroke-linejoin="round"/><circle cx="22" cy="28" r="3" fill="#cf2330"/>'};
for(const t of['cheese','hats'])$('tab-'+t).onclick=()=>{wake();sfx('ui');tab=t;shop()};
function toMenu(){Object.assign(P,{chili:0,mag:0,bal:false,fever:0,fev:0});setFast(false);skin();wear();cat.on=false;cat.k=0;cat.att=null;cat.x=0;reset();stage=0;P.cp=plats[0];place(plats[0]);state='menu';shop();show()}
function setPause(v){if(v&&state!=='play'&&state!=='fall')return;run=!v;$('pause').hidden=!v;if(v){release();sleep();goalUI()}else{wake();prev=performance.now()}}
const go=()=>{wake();sfx('ui');cx=cam.position.x;cy=cam.position.y;cz=cam.position.z;const m=state==='menu';camSnap=m?.03:1;start()};
$('play').onclick=go;$('again').onclick=go;$('home').onclick=()=>{sfx('ui');toMenu()};$('bp').onclick=()=>setPause(true);$('resume').onclick=()=>setPause(false);$('quit').onclick=()=>{setPause(false);store();toMenu()};
const snd=()=>{for(const b of document.querySelectorAll('.snd')){b.classList.toggle('mute',!save.sound);b.setAttribute('aria-label',save.sound?'Turn sound off':'Turn sound on')}setSound(save.sound)};
document.querySelectorAll('.snd').forEach(b=>b.onclick=()=>{save.sound=!save.sound;store();wake();snd()});snd();
document.addEventListener('visibilitychange',()=>{if(document.hidden){store();if(state==='play'||state==='fall')setPause(true);else{run=false;sleep()}}else if($('pause').hidden){run=true;prev=performance.now()}});
addEventListener('blur',()=>release());addEventListener('pagehide',store);

// ---------- controls: left thumb steers, right side jumps
let sid=null,jid=null,sx=0,sy=0;const st=$('stick'),kn=$('knob'),pd=$('pad'),keys={};
function release(){sid=jid=null;inp.tx=inp.ty=0;P.held=false;st.classList.remove('live');kn.style.transform='';$('jump').classList.remove('dn');for(const k in keys)keys[k]=0}
const LR=54;inp.tx=inp.ty=0;
pd.addEventListener('pointerdown',e=>{e.preventDefault();wake();try{pd.setPointerCapture(e.pointerId)}catch(_){}
  if(e.clientX<innerWidth*.55&&sid===null&&!e.target.closest('#jump')){sid=e.pointerId;sx=clamp(e.clientX,70,innerWidth);sy=clamp(e.clientY,70,innerHeight-70);st.style.left=sx+'px';st.style.top=sy+'px';st.classList.add('live')}
  else if(jid===null){jid=e.pointerId;$('jump').classList.add('dn');jump()}});
pd.addEventListener('pointermove',e=>{if(e.pointerId!==sid)return;let x=e.clientX-sx,y=e.clientY-sy;const d=Math.hypot(x,y);if(d>LR){const k=(d-LR)/d;if(d>LR*1.5){sx+=x*k*.6;sy+=y*k*.6}x*=LR/d;y*=LR/d}kn.style.transform=`translate(${x}px,${y}px)`;inp.tx=x/LR;inp.ty=-y/LR});
const up=e=>{if(e.pointerId===sid){sid=null;inp.tx=inp.ty=0;st.classList.remove('live');st.style.left=st.style.top='';kn.style.transform=''}if(e.pointerId===jid){jid=null;P.held=false;$('jump').classList.remove('dn')}};
pd.addEventListener('pointerup',up);pd.addEventListener('pointercancel',up);addEventListener('contextmenu',e=>e.preventDefault());
const KM={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
addEventListener('keydown',e=>{if(KM[e.code]){keys[KM[e.code]]=1;if(state!=='menu')e.preventDefault()}if(e.repeat)return;if(e.code==='Space'){if(state==='play'&&run){e.preventDefault();wake();jump()}}if((e.code==='KeyP'||e.code==='Escape'))setPause(run)});
addEventListener('keyup',e=>{if(KM[e.code])keys[KM[e.code]]=0;if(e.code==='Space')P.held=false});
function pad(){const kx=(keys.r||0)-(keys.l||0),ky=(keys.u||0)-(keys.d||0),n=Math.hypot(kx,ky)||1;const x=clamp(inp.tx+kx/n,-1,1),y=clamp(inp.ty+ky/n,-1,1),q=v=>Math.sign(v)*Math.pow(Math.abs(v),1.15);inp.x=q(x);inp.y=q(y)}
if(matchMedia('(pointer: fine)').matches)document.body.classList.add('desk');

const boot=()=>{skin();toMenu();frame(1/60);ren.compile(scene,cam);requestAnimationFrame(loop);setTimeout(()=>$('load').classList.add('off'),120)};
(document.fonts?.load('40px Chango')||Promise.resolve()).then(boot,boot);
window.__cc={ren,cam,P,env,loc,inp,A,get plats(){return plats},get state(){return state},get dist(){return dist},get lives(){return lives},set lives(v){lives=v},get camYaw(){return camYaw},jump,frame,pause(v){run=!v},draw,cat,get items(){return items},feed,mighty,get got(){return got},setStage(v){stage=v;light(v,1)},warp(i){while(plats[plats.length-1].i<i+13)add();const p=plats.find(q=>q.i===i);P.cp=p;P.last=p;place(p);camYaw=p.yaw}};
