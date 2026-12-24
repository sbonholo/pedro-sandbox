import * as T from 'three';
import {R,W,rnd,wheel,mouse,platform,flagOn,crumbGeo,crumbMat,balloon,noiseTex,U,sky,clouds,sprites,SKINS} from './art.js';
import {MAKE,SIZE,NAMES,drop} from './obstacles.js';
import {lowFur,furN} from './tex.js';
import {setSound,wake,sleep,rolling,sfx} from './sound.js';
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),ease=(k,h)=>1-Math.exp(-k*h);
const toast=m=>{const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),4200)};
addEventListener('error',()=>toast('Oops, something slipped. Close the game and open it again.'));
addEventListener('unhandledrejection',e=>e.preventDefault());
const KEY='pedro-cloud-cheddar',save={best:0,crumbs:0,own:['cheddar'],seen:[],skin:'cheddar',sound:true};
try{Object.assign(save,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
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
const hemi=new T.HemisphereLight('#fff','#a98',1);scene.add(sun,sun.target,hemi);scene.fog=new T.Fog('#fff',45,210);
const PAL=[
 {hor:'#e6e6ee',zen:'#3f7fd0',lit:'#fffdf8',shd:'#7f95c4',sunC:'#ffe6bf',i:4.2,sky:'#dfeaff',gr:'#a8968a',h:1.05,star:0,env:.55},
 {hor:'#f6cd9e',zen:'#6b8dc0',lit:'#ffe9c6',shd:'#a5808e',sunC:'#ffb45c',i:3.6,sky:'#ffe2c2',gr:'#a37b6c',h:1.05,star:0,env:.5},
 {hor:'#e58d7c',zen:'#454a86',lit:'#ffbf9c',shd:'#5f5080',sunC:'#ff8f58',i:3,sky:'#dcb6d2',gr:'#7a5c80',h:1.1,star:.25,env:.38},
 {hor:'#3e4f88',zen:'#0a1233',lit:'#98abe0',shd:'#26315f',sunC:'#d5deff',i:2.3,sky:'#93a5e0',gr:'#333c68',h:1.15,star:1,env:.2}];
const cur={i:3,h:1.5,star:0,env:.5},C=new T.Color();
function light(k,q){const p=PAL[k%4];for(const n of['hor','zen','lit','shd','sunC'])U[n].value.lerp(C.set(p[n]),q);sun.color.copy(U.sunC.value).lerp(C.set('#fff'),.45);hemi.color.lerp(C.set(p.sky),q);hemi.groundColor.lerp(C.set(p.gr),q);for(const n of['i','h','star','env'])cur[n]=lerp(cur[n],p[n],q);sun.intensity=cur.i;hemi.intensity=cur.h;U.star.value=cur.star;scene.environmentIntensity=cur.env;scene.fog.color.copy(U.hor.value)}
light(0,1);
{const pm=new T.PMREMGenerator(ren),s=new T.Scene(),d=dome.clone();s.add(d);scene.environment=pm.fromScene(s,.03).texture;pm.dispose()}
const bal=[['#cf2b33','#fff1dc'],['#2f6cab','#f7b52c'],['#f7b52c','#fff1dc']].map((c,i)=>{const b=balloon(...c);b.scale.setScalar(1.5);scene.add(b);b.userData={x:[-34,38,-52][i],z:[-70,-105,-150][i],y:[9,17,24][i]};return b});

const rig=new T.Group(),lean=new T.Group(),sq=new T.Group(),spin=wheel(),mo=mouse();
rig.add(lean);lean.add(sq,mo.g);sq.add(spin);scene.add(rig);spin.position.y=R;mo.g.scale.setScalar(.98);
const skin=()=>spin.userData.skin(SKINS.find(s=>s.id===save.skin)||SKINS[0]);
const blob=new T.Mesh(new T.CircleGeometry(1,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#1c0d06',transparent:true,opacity:.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));scene.add(blob);

// dust, crumbs of light and cloud wisps
const NP=110,puffs=Array.from({length:NP},()=>({l:0})),ps=sprites(NP,false);scene.add(ps.o);
let pi=0;function puff(x,y,z,n,o={}){for(let k=0;k<n;k++){const i=pi=(pi+1)%NP,p=puffs[i],a=rnd(6.28),s=rnd(.5,1)*(o.v||3);Object.assign(p,{x,y,z,vx:Math.cos(a)*s+(o.vx||0),vz:Math.sin(a)*s+(o.vz||0),vy:rnd(.3,1)*(o.up||1.2),l:1,d:rnd(1.2,2)/(o.life||1),s:rnd(.6,1.1)*(o.s||.22)*2,a:o.a||.62});C.set(o.c||'#d8c3a8');ps.K.setXYZ(i,Math.max(.51*(k%2),C.r),C.g,C.b)}}
function stepPuffs(h){for(let i=0;i<NP;i++){const p=puffs[i];if(p.l<=0){ps.K.setW(i,0);continue}p.l-=h*p.d;p.x+=p.vx*h;p.y+=p.vy*h;p.z+=p.vz*h;const k=1-2.6*h;p.vx*=k;p.vz*=k;p.vy*=k;const u=1-p.l;ps.P.setXYZW(i,p.x,p.y,p.z,p.s*(.45+Math.sqrt(u)*1.15));ps.K.setW(i,Math.max(0,p.l)*Math.min(1,u*9)*p.a)}ps.P.needsUpdate=ps.K.needsUpdate=true}
const NC=46,tufts=sprites(NC,true),tf=[];scene.add(tufts.o);for(let i=0;i<NC;i++){const hi=i%9===0;tf.push({x:rnd(260),z:rnd(260),y:hi?rnd(6,26):rnd(-13.5,-9.5),s:hi?rnd(9,17):rnd(5,13),hi});tufts.K.setXYZW(i,rnd(),1,1,hi?.7:.62)}tufts.K.needsUpdate=true;
function stepTufts(){const cx=cam.position.x,cz=cam.position.z,w=(v,c)=>((v-c)%260+390)%260-130+c;const l=tf.map(t=>{const x=w(t.x-time*(t.hi?.9:.5),cx);let z=w(t.z,cz);const near=t.hi&&Math.abs(x-cx)<26;return[near?x+Math.sign(x-cx||1)*40:x,t.y,z,t.s]}).sort((a,b)=>((b[0]-cx)**2+(b[2]-cz)**2)-((a[0]-cx)**2+(a[2]-cz)**2));l.forEach((q,i)=>tufts.P.setXYZW(i,...q));tufts.P.needsUpdate=true}

// ---------- the course
const MAX=9,JV=11.3,GU=26,GD=36,SV=19;
const reach=(dh,v=JV)=>{const top=v*v/2/GU;return MAX*(v/GU+Math.sqrt(2*Math.max(.05,top-dh)/GD))};
let plats=[],crumbs=[],gen;const cg=crumbGeo(),cm=crumbMat();
const fw=(y)=>[-Math.sin(y),-Math.cos(y)],rt=y=>[Math.cos(y),-Math.sin(y)];
function crumb(x,y,z){const m=new T.Mesh(cg,cm);m.position.set(x,y,z);m.castShadow=true;scene.add(m);crumbs.push({m,x,y,z,i:gen.i,a:rnd(6)})}
function reset(){for(const p of plats)kill(p);for(const c of crumbs)scene.remove(c.m);plats=[];crumbs=[];gen={i:0,yaw:0,s:0,streak:'',run:0};while(plats.length<14)add()}
function kill(p){if(p.ob)drop(p.ob);scene.remove(p.g);p.g.traverse(o=>{if(o.isSprite)return o.material.dispose();if(o.isInstancedMesh){o.material.dispose();o.dispose()}if(o.geometry)o.geometry.dispose()})}
function add(){
  const i=gen.i,L=plats[plats.length-1],d=Math.min(1,Math.max(0,i-3)/55);let type='wood',hw=rnd(2,2.9)-d*.5,hd=rnd(2.3,3.3)-d*.6,gap=0,dh=0,off=0;
  if(i===0){type='check';hw=4.6;hd=6}
  else if(i%8===0){type='check';hw=4.6;hd=4.6}
  else if(i<4){hw=[0,3.2,2.3,2.8][i];hd=[0,3,2.4,2.8][i]}
  else{const intro={4:'hurdle',6:'spin',9:'mallet',12:'trap',14:'orange',17:'paw',20:'fan',22:'pin'}[i],OB=Object.keys(SIZE);
    if(intro)type=intro;else if(i<24){const b=['wood','move','narrow'];for(const[n,k]of[[5,'hurdle'],[7,'spin'],[10,'mallet'],[13,'trap'],[15,'orange'],[18,'paw'],[11,'crumble'],[16,'butter'],[19,'spring']])if(i>n)b.push(k);do type=b[Math.floor(rnd(b.length))];while(type===gen.streak||OB.includes(type)&&OB.includes(gen.streak))}
    else{const bag=['wood','move','narrow'];bag.push('butter','crumble','spring','lift');const hard=gen.run<2&&Math.random()<.5+d*.2,set=hard?OB:bag;do type=set[Math.floor(rnd(set.length))];while(type===gen.streak)}if(L.type==='spring'&&type!=='wood'||SIZE[L.type]&&type==='narrow')type='wood'}
  if(type==='narrow'){hw=.8;hd=rnd(3.5,5)}if(type==='butter'){hw=2.8;hd=rnd(3.4,4.6)}if(type==='crumble'){hw=2;hd=2}if(type==='spring'){hw=1.9;hd=1.9}if(SIZE[type]){[hw,hd]=SIZE[type]}gen.run=SIZE[type]?gen.run+1:0;if(type==='move'||type==='lift'){hw=Math.max(hw,1.9);hd=Math.max(hd,1.9)}
  gen.streak=type;
  let x=0,y=0,z=0,ny=gen.yaw;
  if(L){
    if(L.type==='check'&&i>1){ny=clamp(gen.yaw+(Math.random()<.5?-1:1)*rnd(.18,.48),-1.2,1.2);if(Math.abs(ny-gen.yaw)<.1)ny=gen.yaw-Math.sign(gen.yaw)*.35}
    const a=ny-L.yaw0,edge=L.round?L.hd:L.hd/Math.max(.5,Math.cos(a));
    if(L.type==='spring'){dh=rnd(3.6,4.6);gap=rnd(3.8,5.4)}
    else{dh=i<4?[0,-.35,.35,.35][i]:clamp(rnd(-1.4,1.3)-(L.y0-3)*.16,-2.2,1.35);if(SIZE[type]||type==='check'&&i>1)dh=Math.min(dh,.35);
      const mx=Math.min(5.6,reach(dh)*.7);gap=i<4?[0,2.8,3,3.2][i]:lerp(2.9,mx,clamp(d*.75+rnd(-.1,.3),0,1));if(type==='move'||type==='lift')gap*=.86;if(L.type==='move'||L.type==='lift'||L.type==='narrow'||SIZE[L.type])gap*=.84}
    if(i>3&&type!=='check')off=rnd(-1.6,1.6)*(SIZE[type]?.35:.5+d*.7);if(type==='narrow')off*=.4;
    const f=fw(ny),r=rt(ny),q=edge+gap+hd;x=L.x0+f[0]*q+r[0]*off;z=L.z0+f[1]*q+r[1]*off;y=L.y0+dh;gen.s+=q;gen.yaw=ny;
    // cheese crumbs along the jump
    const jump=L.type==='spring';if(i>1&&(jump||Math.random()<.62)){const n=jump?5:3,H=(jump?SV*SV:JV*JV*.72)/2/GU;for(let k=0;k<n;k++){const u=(k+.5)/n,g=edge-.4+(gap+.8)*u,o=off*u;crumb(L.x0+f[0]*g+r[0]*o,L.y0+1.1+dh*u+H*4*u*(1-u)*.8,L.z0+f[1]*g+r[1]*o)}}
    if(type==='narrow'||type==='butter')for(let k=-1;k<=1;k++)crumb(x+f[0]*k*1.5,y+1,z+f[1]*k*1.5);
  }
  const p={i,type,hw,hd,x,y,z,x0:x,y0:y,z0:z,yaw:ny,yaw0:ny,dyaw:0,d,round:type==='spin',s:gen.s,dx:0,dy:0,dz:0,t:rnd(6),sp:rnd(.9,1.2)+d*.5,amp:type==='move'?rnd(1.6,2.4)+d:type==='lift'?rnd(.8,1.3):0,pinL:2.9,w:(Math.random()<.5?-1:1)*(.8+d*.55),bob:0,bv:0,cr:-1,fy:0};
  p.g=platform(p);if(MAKE[type])p.ob=MAKE[type](p,p.g,env);p.g.position.set(x,y,z);p.g.rotation.y=ny;scene.add(p.g);plats.push(p);gen.i++}
function stepPlat(p,h){
  const ox=p.x,oy=p.y,oz=p.z;p.t+=h*p.sp;p.bv+=(-p.bob*190-p.bv*13)*h;p.bob+=p.bv*h;let x=p.x0,y=p.y0,z=p.z0;
  if(p.type==='move'){const r=rt(p.yaw),s=Math.sin(p.t)*p.amp;x+=r[0]*s;z+=r[1]*s}if(p.type==='lift')y+=Math.sin(p.t*1.2)*p.amp;
  if(p.type==='pin'){p.pin.rotation.y+=p.w*h}
  if(p.cr>=0){p.cr+=h;if(p.cr>.95){if(p.fy===0){sfx('crack');puff(p.x,p.y-.5,p.z,8,{s:.4,v:4})}p.fv=(p.fv||0)+30*h;p.fy-=p.fv*h}else{x+=Math.sin(p.cr*70)*.05;z+=Math.cos(p.cr*61)*.05}}
  if(p.ob){p.ob.step(h);p.g.rotation.y=p.yaw}
  if(p.flag&&p.up)p.flag.position.y=Math.min(3,p.flag.position.y+h*3);
  p.x=x;p.y=y+p.bob+p.fy;p.z=z;p.dx=x-ox;p.dy=p.y-oy;p.dz=z-oz;p.g.position.set(p.x,p.y,p.z);p.g.visible=p.fy>-40}

// ---------- what obstacles may do
const wv=(p,x,z)=>{const c=Math.cos(p.yaw),s=Math.sin(p.yaw);return[c*x+s*z,-s*x+c*z]};
const env={P:null,sfx:n=>n&&state==='play'&&sfx(n),near:p=>Math.abs(p.i-(P.last?.i||0))<2,at:p=>[...loc(p,P.x,P.z),P.y-p.y],
 hit(p,x,z,up,stun,flat){if(P.inv>0||state!=='play')return;const[a,b]=wv(p,x,z);P.vx=a;P.vz=b;P.vy=up;P.on=null;P.coy=0;P.free=true;P.stun=stun;P.inv=.75;A.wob=1.6;A.bodyR.s+=x>0?-9:9;A.sq.s-=flat?9:3;shake=Math.max(shake,.35);sfx('hit');puff(P.x,P.y+1,P.z,7,{c:'#fff',s:.24,v:4});navigator.vibrate?.(40)},
 push(p,x,z,nx,nz,k){const[a,b]=wv(p,x,z),[u,v]=wv(p,nx,nz);P.x+=a;P.z+=b;const d=P.vx*u+P.vz*v;if(d<0){P.vx-=u*d*(1+k*.3);P.vz-=v*d*(1+k*.3);if(d<-4){sfx('land');A.wob=Math.max(A.wob,.9);A.bodyP.s-=5}}},
 bounce(p,v){P.vy=v;P.on=null;P.coy=0;P.free=true;A.sq.s+=7;A.hop.s+=2;sfx('spring');puff(P.x,P.y,P.z,4,{s:.2})},
 wind(p,k){const[a,b]=wv(p,k,0);P.wx=a;P.wz=b;A.wob=Math.max(A.wob,Math.abs(k)*.45)},
 puff(p,x,y,z,n,o={}){if(!env.near(p))return;const[a,b]=wv(p,x,z),v=o.lx?wv(p,o.lx,0):[0,0];puff(p.x+a,p.y+y,p.z+b,n,{...o,vx:v[0],vz:v[1]})},
 shake(p,v){if(env.near(p)&&state==='play')shake=Math.max(shake,v)}};
// ---------- player
const V=()=>({v:0,s:0}),spr=(o,t,k,d,h)=>{o.s+=((t-o.v)*k-o.s*d)*h;o.v+=o.s*h;return o.v};
const A={sq:V(),roll:V(),pitch:V(),hop:V(),ear:V(),earS:V(),bodyR:V(),bodyP:V(),tx:V(),ty:V(),wob:0,ph:0,blink:2,stretch:V()};
const P={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,on:null,coy:0,buf:0,held:false,free:false,stun:0,cp:null,top:0,ax:0,yr:0};
let state='menu',lives=3,dist=0,got=0,deadT=0,time=0,camYaw=0,fx=0,fy=0,fz=0,shake=0,newBest=false,stage=0,last=null;
const loose={};
function place(p){Object.assign(P,{x:p.x0,y:p.y0+(p.i?5:0),z:p.z0+(p.i?0:2.6),vx:0,vy:0,vz:0,yaw:p.yaw,on:null,coy:0,buf:0,free:false,stun:0,inv:.5,wx:0,wz:0,last:p});if(!p.i){P.z=p.z0+2.6;P.y=p.y0;P.on=p}
  if(mo.g.parent!==lean){lean.add(mo.g);mo.g.rotation.set(0,0,0)}mo.g.position.set(0,2*R,0);loose.on=false;for(const k of['sq','hop','roll','pitch'])A[k].v=A[k].s=0;rig.visible=true;fx=P.x;fy=p.y0;fz=P.z}
function start(){reset();lives=3;dist=got=0;newBest=false;stage=0;P.cp=plats[0];place(plats[0]);state='play';show();hud();hint(true)}
let hinted=0;function hint(v){$('hint').hidden=!v;hinted=v?1:0}
function tip(t){hint(false);const e=$('tip');e.textContent=t;e.hidden=false;clearTimeout(tip.t);tip.t=setTimeout(()=>e.hidden=true,3600)}
const inp={x:0,y:0,jump:false};
function jump(){if(state!=='play')return;P.buf=.14;P.held=true}
function land(p,v){
  P.on=p;P.free=false;P.last=p;P.coy=.12;const k=clamp(v/20,0,1);A.sq.s-=2+k*7;A.hop.s+=k*4.5;A.wob=Math.max(A.wob,.35+k);A.ear.s-=k*9;p.bv-=k*2.2;shake=Math.max(shake,k*.22);
  if(v>3){sfx('land');puff(P.x,P.y+.08,P.z,4+k*7,{s:.17+k*.1,v:2+k*3,c:p.type==='butter'?'#ffe68a':'#e5cfb4'})}
  if(plats.length){const n=plats.find(q=>q.i===p.i+1);if(n&&NAMES[n.type]&&!save.seen.includes(n.type)){save.seen.push(n.type);tip(NAMES[n.type])}}
  if(p.type==='crumble'&&p.cr<0){p.cr=0;sfx('crack')}
  if(p.type==='spring'&&v>1){P.vy=SV;P.on=null;P.coy=0;P.free=true;A.sq.s+=9;p.bv-=4;sfx('spring');puff(P.x,P.y,P.z,8,{c:'#ff8f7c',s:.2})}
  if(p.type==='check'&&!p.up&&p.i){p.up=true;flagOn(p);P.cp=p;stage=Math.floor(p.i/16);sfx('check');if(lives<3)lives++;banner('Checkpoint');puff(P.x,P.y+1,P.z,18,{c:'#ffcf4d',v:6,up:6,s:.16});hud();navigator.vibrate?.(25)}}
const loc=(p,x,z)=>{const c=Math.cos(p.yaw),s=Math.sin(p.yaw),dx=x-p.x,dz=z-p.z;return[dx*c-dz*s,dx*s+dz*c]};
function step(h){
  for(const p of plats)if(p.i>=(P.last?.i||0)-3)stepPlat(p,h);
  const f0=fw(camYaw),r0=rt(camYaw);let wx=f0[0]*inp.y+r0[0]*inp.x,wz=f0[1]*inp.y+r0[1]*inp.x;const m=Math.min(1,Math.hypot(wx,wz));
  P.stun=Math.max(0,P.stun-h);P.inv=Math.max(0,(P.inv||0)-h);if(P.stun){wx=wz=0}const act=m>.12&&!P.stun;
  P.buf=Math.max(0,P.buf-h);const oy=P.yaw,ovx=P.vx,ovz=P.vz;
  if(P.on){const p=P.on;P.x+=p.dx;P.z+=p.dz;if(p.dyaw){const c=Math.cos(p.dyaw),q=Math.sin(p.dyaw),X=P.x-p.x,Z=P.z-p.z;P.x=p.x+X*c+Z*q;P.z=p.z-X*q+Z*c;P.yaw+=p.dyaw}P.coy=.12;
    const slip=p.type==='butter';let f=fw(P.yaw),s=P.vx*f[0]+P.vz*f[1],tgt=0,rate=slip?1.6:7.5;
    if(act){const df=wrap(Math.atan2(-wx,-wz)-P.yaw);
      if(Math.abs(df)>2.1&&s>2){tgt=0;rate=slip?9:32;if(Math.random()<h*40)puff(P.x,P.y+.1,P.z,1,{s:.2})}
      else{P.yaw+=clamp(df,-1,1)*(slip?4:lerp(10,6.4,clamp(s/MAX,0,1)))*h*1.15;tgt=MAX*m*clamp(Math.cos(df),.2,1);rate=slip?9:s<tgt?19:14}}
    const v=Math.hypot(P.vx,P.vz)*Math.sign(s||1);f=fw(P.yaw);const r=rt(P.yaw);let s2=P.vx*f[0]+P.vz*f[1],l=P.vx*r[0]+P.vz*r[1];if(!slip)s2=lerp(s2,v,.85);l*=Math.exp(-(slip?1.2:12)*h);
    s2+=clamp(tgt-s2,-rate*h,rate*h);P.vx=f[0]*s2+r[0]*l;P.vz=f[1]*s2+r[1]*l;P.vy=0;P.y=p.y}
  else{P.coy=Math.max(0,P.coy-h);
    if(act){P.vx+=wx*27*h;P.vz+=wz*27*h;const v=Math.hypot(P.vx,P.vz);if(v>MAX){P.vx*=MAX/v;P.vz*=MAX/v}if(v>1.5)P.yaw+=clamp(wrap(Math.atan2(-P.vx,-P.vz)-P.yaw),-1,1)*5*h}
    else{const k=Math.exp(-(P.stun?.3:2.2)*h);P.vx*=k;P.vz*=k}
    P.vy-=(P.vy>0?(P.held||P.free?GU:62):GD)*h;P.vy=Math.max(P.vy,-30)}
  if(P.buf>0&&P.coy>0&&!P.stun){P.buf=0;P.coy=0;const pl=P.on;P.on=null;P.free=false;P.vy=JV+Math.max(0,pl?pl.dy/h*.5:0);P.y+=.02;A.sq.s+=7.5;A.hop.s-=1.5;A.ear.s-=8;sfx('jump');puff(P.x,P.y+.05,P.z,5,{s:.15,v:2});if(hinted&&++hinted>3)hint(false)}
  const py=P.y,wk=P.on?2.5:4.2;P.x+=(P.vx+(P.wx||0)*wk)*h;P.z+=(P.vz+(P.wz||0)*wk)*h;P.wx=P.wz=0;P.y+=P.vy*h;
  if(P.on){const p=P.on,[lx,lz]=loc(p,P.x,P.z);
    if(p.type==='check'&&Math.abs(lx)>p.hw-.75&&Math.abs(lz)<p.hd){const k=(Math.abs(lx)-(p.hw-.75))*Math.sign(lx),r=rt(p.yaw);P.x-=r[0]*k;P.z-=r[1]*k}
    if((p.round?Math.hypot(lx,lz)>p.hw+.2:Math.abs(lx)>p.hw+.16||Math.abs(lz)>p.hd+.3)||p.fy<-.6){P.on=null;P.vy=Math.min(0,p.dy/h)*.5}}
  else for(const p of plats){const[lx,lz]=loc(p,P.x,P.z),mx=p.hw+.18,mz=p.hd+.34;if(Math.abs(lx)>mx||Math.abs(lz)>mz||p.fy<-.8)continue;const rr=Math.hypot(lx,lz);if(p.round&&rr>p.hw+.24)continue;
    if(P.vy<=0&&py>=p.y-Math.max(.4,-p.dy+.02)-(.05)&&P.y<=p.y){const v=-P.vy;P.y=p.y;P.vy=0;land(p,v);break}
    if(P.y<p.y-.4&&P.y+2*R>p.y-1.1){ // bump into the side
      const ex=mx-Math.abs(lx),ez=mz-Math.abs(lz),r=rt(p.yaw),f=fw(p.yaw);let nx,nz,e;if(p.round){e=p.hw+.24-rr;nx=(P.x-p.x)/(rr||1);nz=(P.z-p.z)/(rr||1)}else if(ex<ez){e=ex;nx=r[0]*Math.sign(lx);nz=r[1]*Math.sign(lx)}else{e=ez;nx=-f[0]*Math.sign(lz);nz=-f[1]*Math.sign(lz)}
      P.x+=nx*e;P.z+=nz*e;const d=P.vx*nx+P.vz*nz;if(d<0){P.vx-=nx*d*1.25;P.vz-=nz*d*1.25;if(d<-4)sfx('land')}}}
  for(const p of plats)if(p.pin&&P.y>p.y-.6&&P.y<p.y+1.2&&!P.inv){const a=p.pin.rotation.y,ux=Math.cos(a),uz=-Math.sin(a),[dx,dz]=loc(p,P.x,P.z),t=clamp(dx*ux+dz*uz,-p.pinL,p.pinL),qx=dx-ux*t,qz=dz-uz*t,d=Math.hypot(qx,qz);if(d<.74)env.hit(p,qx/(d||1)*4.6,qz/(d||1)*4.6,5.5,.24)}
  for(const p of plats)if(p.ob&&Math.abs(p.i-(P.last?.i||0))<2){const[x,z]=loc(p,P.x,P.z);if(Math.abs(x)<p.hw+1.4&&Math.abs(z)<p.hd+1)p.ob.touch(x,z,P.y-p.y,P.vy)}
  const f=fw(P.yaw);P.spd=P.vx*f[0]+P.vz*f[1];spin.rotation.x-=(P.on?P.spd:lerp(P.spd,P.spd*1.1,.5))*h/R;P.yr=lerp(P.yr,wrap(P.yaw-oy)/h,ease(14,h));P.ax=lerp(P.ax,((P.vx-ovx)*f[0]+(P.vz-ovz)*f[1])/h,ease(10,h));
  if(P.on){const p=P.on,lz=(P.x-p.x)*Math.sin(p.yaw0)+(P.z-p.z)*Math.cos(p.yaw0),q=Math.floor(p.s-lz-6);if(q>dist){dist=q;$('dist').textContent=q;if(q>save.best){if(!newBest&&save.best>30)banner('New best!');newBest=true;save.best=q}}}
  if(state==='play'&&P.y<(P.last?.y0??0)-5.5||P.y<-7){fall()}
}
function fall(){state='fall';deadT=0;sfx('fall');P.on=null;scene.attach(mo.g);Object.assign(loose,{on:true,vx:P.vx*.7+rnd(-1,1),vy:P.vy+5,vz:P.vz*.7,rx:rnd(-3,3),rz:rnd(3,6)*(Math.random()<.5?-1:1)});store()}
function afterFall(){lives--;hud();if(lives>0){for(const p of plats){p.cr=-1;p.fy=0;p.fv=0}place(P.cp);camYaw=P.cp.yaw;state='play';puff(P.x,P.y,P.z,10,{c:'#fff',s:.35,v:3})}else{state='over';sfx('over');store();$('odist').textContent=dist;$('obest').textContent=save.best;$('ocr').textContent=got;$('onew').hidden=!newBest;show()}}

// ---------- animation
function animate(h){
  const g=!!P.on,s=clamp((P.spd||0)/MAX,-1,1),as=Math.abs(s);
  const near=g?(()=>{const[lx,lz]=loc(P.on,P.x,P.z);return clamp(1-(P.on.round?P.on.hw-Math.hypot(lx,lz):Math.min(P.on.hw-Math.abs(lx),P.on.hd-Math.abs(lz)))/.7,0,1)})():0;
  A.wob=Math.max(near*.9,A.wob*Math.exp(-1.5*h));
  spr(A.sq,g?0:clamp(P.vy*.012,-.08,.16),260,13,h);const q=clamp(A.sq.v,-.34,.3);sq.scale.set(1-q*.4,1+q,1-q*.5);
  spr(A.roll,g?clamp(-P.yr*s*.11,-.5,.5)*-1:0,90,13,h);spr(A.pitch,g?clamp(-P.ax*.006,-.16,.16):clamp(P.vy*.012,-.2,.16),80,13,h);
  lean.rotation.set(0,0,A.roll.v);rig.position.set(P.x,P.y,P.z);rig.rotation.y=P.yaw;
  if(!loose.on){
    spr(A.hop,g?0:P.vy<0?.26:.03,130,13,h);if(A.hop.v<0){A.hop.v=0;A.hop.s*=-.2}
    mo.g.position.y=2*R*(1+q)-.02+A.hop.v;const w=A.wob,t=time;
    spr(A.bodyR,-A.roll.v*.75+Math.sin(t*9)*.16*w+Math.sin(t*2.1)*.035,110,11,h);spr(A.bodyP,g?clamp(-P.ax*.012-s*.2,-.5,.42)+Math.sin(t*7.3)*.12*w:clamp(-.15+P.vy*.014,-.42,.2),100,11,h);
    mo.tilt.rotation.set(A.bodyP.v,0,A.bodyR.v);
    A.ph+=h*clamp(as*31,0,27)*Math.sign(s||1);const run=g?clamp(as*3,0,1):0;
    mo.feet.forEach((f,i)=>{const a=A.ph+i*Math.PI,z=-Math.sin(a)*.24*run,l=Math.max(0,-Math.cos(a))*.17*run;if(g){f.position.set((i?-1:1)*.17,l-z*z*.5,z);f.rotation.x=z*1.1+l*1.5}else{f.position.set((i?-1:1)*.2,.03,.05+Math.sin(t*22+i*3)*.09);f.rotation.x=.5+Math.sin(t*22+i*3)*.4}});
    mo.body.position.y=g?Math.abs(Math.sin(A.ph))*.06*run+Math.min(0,q*.4):.05;mo.body.scale.set(1-q*.25,1+q*.35,1-q*.25);
    mo.body.rotation.y=Math.sin(A.ph)*.1*run;mo.head.rotation.set(-A.bodyP.v*.6+(g?0:P.vy*-.016),clamp(P.yr*.09,-.5,.5)-mo.body.rotation.y+(state==='menu'?Math.sin(t*.7)*.25:0),-A.bodyR.v*.6);
    mo.arms.forEach((a,i)=>{const k=i?-1:1,up=g?1.15+w*.5:P.vy>0?1.9:2.5,sw=Math.sin(A.ph+i*Math.PI)*.35*run,wm=w*(Math.sin(t*15+i*2.4))*.8;let z=k*(up+wm*.6+Math.sin(t*3+i)*.06+(g?0:Math.sin(t*26+i)*.25))+A.bodyR.v*1.2,x=sw+w*Math.cos(t*15+i*2.4)*.7;if(state==='menu'&&!i){z=2.5+Math.sin(t*8)*.35;x=-.2}a.rotation.z=lerp(a.rotation.z,z,ease(16,h));a.rotation.x=lerp(a.rotation.x,x,ease(16,h))});
  }else{loose.vy-=24*h;const p=mo.g.position;p.x+=loose.vx*h;p.y+=loose.vy*h;p.z+=loose.vz*h;mo.g.rotation.x+=loose.rx*h;mo.g.rotation.z+=loose.rz*h;mo.arms.forEach((a,i)=>{a.rotation.z=(i?-1:1)*(2.2+Math.sin(time*30+i)*.7)});mo.feet.forEach((f,i)=>f.position.z=Math.sin(time*28+i*3)*.2)}
  spr(A.ear,g?as*.35+Math.sin(A.ph*2)*.05*as:clamp(-P.vy*.05,-.5,.75),150,9,h);spr(A.earS,clamp(P.yr*.07,-.4,.4),120,9,h);
  mo.ears.forEach((e,i)=>{const k=i?-1:1;e.rotation.x=A.ear.v*.8;e.rotation.z=-k*(.55+clamp(A.ear.v,-.3,.5)*.5)+A.earS.v});
  A.blink-=h;if(A.blink<0)A.blink=rnd(1.6,4);mo.eyes.scale.y=A.blink<.1?.12:g?1:1.18;
  spr(A.tx,g?.32-as*.3:clamp(P.vy*.05,-.5,.5),60,7,h);spr(A.ty,clamp(-P.yr*.14,-.55,.55),50,6,h);
  mo.tail.forEach((e,i)=>{e.rotation.x=(i?-A.tx.v*.45+Math.sin(time*(3+as*7)-i*.7)*(.07+as*.06):-.35);e.rotation.y=A.ty.v*.5+Math.sin(time*(2.4+as*5)-i*.6)*.09});
  const wind=g?as:clamp(Math.abs(P.vy)*.08+as*.7,0,1.2);mo.scarf.forEach((c,k)=>c.forEach((e,i)=>{e.rotation.x=(i?0:-(.22+wind*1.05)+(g?0:clamp(P.vy*.04,-.9,.5)))+Math.sin(time*(5+wind*10)-i*1.1+k)*(.06+wind*.17);e.rotation.z=A.ty.v*.3+(k?-1:1)*.06}));
}
function camera(h){
  const n=plats.find(p=>p.i===(P.last?.i||0)+1),n2=plats.find(p=>p.i===(P.last?.i||0)+2);let ty=P.last?.yaw0||0;if(n){const dx=(n2||n).x0-P.x,dz=(n2||n).z0-P.z;if(Math.hypot(dx,dz)>3)ty=lerp(ty,ty+wrap(Math.atan2(-dx,-dz)-ty),.8)}
  const port=cam.aspect<.8;
  if(state==='menu'){const a=P.yaw+Math.PI-.55+Math.sin(time*.25)*.25,d=port?7:6.4;camYaw=P.yaw;fx=P.x;fy=P.y;fz=P.z;const f=fw(a);cam.position.set(P.x-f[0]*d,P.y+2.6,P.z-f[1]*d);const sh=port?0:-1.5,r=rt(a);cam.lookAt(P.x+r[0]*sh,P.y+(port?2.05:2),P.z+r[1]*sh);setFov(port?56:46,h,1);return}
  camYaw+=wrap(ty-camYaw)*ease(2.1,h);
  const e=ease(11,h);fx=lerp(fx,P.x,e);fz=lerp(fz,P.z,e);if(state==='play')fy=lerp(fy,P.on?P.y:Math.max((P.last?.y0??P.y)-1,P.vy>12||P.free?P.y-.8:lerp(P.last?.y0??P.y,P.y,.3)),ease(P.on?6:5,h));
  const f=fw(camYaw),d=port?7.9:7.4,ht=port?5.3:4.7;cx=lerp(cx,fx-f[0]*d,camSnap);cy=lerp(cy,fy+ht,camSnap);cz=lerp(cz,fz-f[1]*d,camSnap);camSnap=Math.min(1,camSnap+h*.9);
  shake*=Math.exp(-9*h);const k=calm?0:shake;cam.position.set(cx+Math.sin(time*71)*k,cy+Math.sin(time*83)*k,cz);
  look.set(fx+f[0]*5.4,fy+(port?1.35:1.5),fz+f[1]*5.4);if(state!=='play')look.lerp(mo.g.getWorldPosition(tv),.45);cam.lookAt(look);cam.rotateZ(calm?0:-P.yr*.006);setFov((port?64:56)+clamp((P.spd||0)/MAX,0,1)*6,h,4)}
let cx=0,cy=0,cz=0,camSnap=1,fov=60;const look=new T.Vector3(),tv=new T.Vector3();
function setFov(v,h,k){fov=lerp(fov,v,ease(k+1,h));cam.fov=fov;cam.updateProjectionMatrix()}
function world(h){
  while(plats.length&&plats[plats.length-1].i<(P.last?.i||0)+13)add();
  while(plats.length&&plats[0].i<(P.cp?.i||0)-2)kill(plats.shift());
  for(let i=crumbs.length;i--;){const c=crumbs[i];c.a+=h*2.4;c.m.rotation.y=c.a;const dx=P.x-c.x,dy=P.y+1.2-c.y,dz=P.z-c.z,d=Math.hypot(dx,dy*.8,dz);
    if(d<2.6&&state==='play'){const k=ease(15,h);c.x+=dx*k;c.y+=dy*k;c.z+=dz*k}c.m.position.set(c.x,c.y+Math.sin(c.a*1.3)*.09,c.z);
    if(d<1.25&&state==='play'){got++;save.crumbs++;$('cr').textContent=save.crumbs;sfx('crumb');puff(c.x,c.y,c.z,4,{c:'#ffd45e',s:.1,v:3,up:3});scene.remove(c.m);crumbs.splice(i,1)}else if(c.i<(P.cp?.i||0)-2){scene.remove(c.m);crumbs.splice(i,1)}}
  for(const p of plats)if(p.ob?.Fs){const k=Math.abs(p.i-(P.last?.i||0))<3?furN:3;for(const f of p.ob.Fs)f.count=k}
  let u=null;if(state!=='fall')for(const p of plats){const[a,b]=loc(p,P.x,P.z);if(Math.abs(a)<p.hw&&Math.abs(b)<p.hd&&(!p.round||Math.hypot(a,b)<p.hw)&&p.y<=P.y+.05&&(!u||p.y>u.y))u=p}blob.visible=!!u;if(u){const a=P.y-u.y;blob.position.set(P.x,u.y+.03,P.z);blob.rotation.y=P.yaw;blob.scale.set(.5+a*.09,1,.8+a*.05);blob.material.opacity=clamp(.42-a*.03,.2,.42)}
  sun.target.position.set(P.x,fy,P.z);sun.position.copy(U.sun.value).multiplyScalar(34).add(sun.target.position);
  sea.position.set(cam.position.x,-20,cam.position.z);U.off.value.set(cam.position.x,cam.position.z);U.t.value=time;dome.position.copy(cam.position);
  bal.forEach((b,i)=>{const g=b.userData;if(g.z>P.z+40){g.z=P.z-rnd(130,190);g.x=P.x+rnd(28,70)*(Math.random()<.5?-1:1)}b.position.set(g.x+Math.sin(time*.1+i)*4,g.y+Math.sin(time*.35+i*2)*1.2,g.z);b.rotation.y=time*.05+i});
  light(stage,ease(.7,h));stepPuffs(h);stepTufts()}

// ---------- loop
let low=false,prev=0,run=true,slow=0,fast=0,pr=Math.min(devicePixelRatio||1,2);
function size(){const w=innerWidth,h=innerHeight;ren.setPixelRatio(pr);ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
export function frame(dt){time+=dt;const n=Math.ceil(dt/(1/120)),h=dt/n;
  if(state==='play')for(let i=0;i<n&&state==='play';i++)step(h);
  else if(state==='fall'){deadT+=dt;for(const p of plats)stepPlat(p,dt);P.vy-=30*dt;P.x+=P.vx*dt;P.z+=P.vz*dt;P.y+=P.vy*dt;spin.rotation.x-=8*dt;const y=mo.g.getWorldPosition(tv).y;if(rig.visible&&P.y<-12){rig.visible=false;puff(P.x,-9.5,P.z,14,{c:'#fff',s:1.6,v:5,up:6,a:.9});sfx('puff')}if(!loose.p&&y<-12){loose.p=1;puff(tv.x,-9.5,tv.z,10,{c:'#fff',s:1.3,v:4,up:6,a:.9})}if(deadT>1.45){loose.p=0;afterFall()}}
  else for(const p of plats)stepPlat(p,dt);
  for(let i=0;i<n;i++)animate(h);camera(dt);world(dt);rolling(state==='play'&&P.on?clamp(Math.abs(P.spd)/MAX,0,1):0)}
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-prev)/1000||0);prev=t;if(!run)return;pad();
  // drop picture sharpness on slow phones, so jumps stay smooth
  if(dt>.024)slow++;else slow=Math.max(0,slow-.5);if(slow>70){slow=0;if(!low){low=true;lowFur()}else if(pr>1){pr=Math.max(1,pr-.35);size()}}
  frame(dt);ren.render(scene,cam)}

// ---------- screens
function show(){$('menu').hidden=state!=='menu';$('over').hidden=state!=='over';$('hud').hidden=state==='menu'||state==='over';$('pad').hidden=$('hud').hidden}
function hud(){$('dist').textContent=dist;$('cr').textContent=save.crumbs;[...$('lives').children].forEach((e,i)=>e.classList.toggle('off',i>=lives));$('lives').setAttribute('aria-label',lives+' lives left')}
function banner(t){const b=$('ban');b.textContent=t;b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}
function shop(){$('wallet').textContent=save.crumbs;$('mbest').textContent=save.best;$('shop').replaceChildren(...SKINS.map(k=>{const b=document.createElement('button'),own=save.own.includes(k.id),sel=save.skin===k.id;b.id='skin-'+k.id;b.className='sk'+(sel?' sel':'')+(own?'':' lock');b.setAttribute('aria-pressed',sel);
  b.innerHTML=`<i style="--f:${k.face};--r:${k.rim};--b:${k.band};--h:${k.hole}"></i><b></b><span></span>`;b.children[1].textContent=k.name;b.children[2].textContent=sel?'Rolling':own?'Pick':k.cost+' crumbs';
  b.onclick=()=>{wake();if(!own){if(save.crumbs<k.cost){toast(`You need ${k.cost-save.crumbs} more crumbs for ${k.name}.`);return}save.crumbs-=k.cost;save.own.push(k.id);sfx('check')}else sfx('ui');save.skin=k.id;store();skin();shop();A.sq.s+=6;A.hop.s+=3};return b}))}
function toMenu(){reset();stage=0;P.cp=plats[0];place(plats[0]);state='menu';shop();show()}
function setPause(v){if(v&&state!=='play'&&state!=='fall')return;run=!v;$('pause').hidden=!v;if(v){release();sleep()}else{wake();prev=performance.now()}}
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
window.__cc={ren,P,env,loc,inp,A,get plats(){return plats},get state(){return state},get dist(){return dist},get lives(){return lives},set lives(v){lives=v},get camYaw(){return camYaw},jump,frame,pause(v){run=!v},draw(){ren.render(scene,cam)},setStage(v){stage=v;light(v,1)},warp(i){while(plats[plats.length-1].i<i+13)add();const p=plats.find(q=>q.i===i);P.cp=p;P.last=p;place(p);camYaw=p.yaw}};
