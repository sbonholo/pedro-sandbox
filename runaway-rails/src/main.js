import {createGame,THREE,TAU,clamp,lerp,rand,damp,smooth,pick,roughen,mat,hdr,shadows} from '../kit.js';
const PAL=[
 {name:'Sunset canyon',top:'#2c2a6b',mid:'#ff9a5a',bot:'#ffd89a',fog:'#f0a070',ground:'#c9824a',sun:'#ffcf90',light:'#ffc890',stars:0},
 {name:'Blue dusk',top:'#0c1238',mid:'#6a4a9a',bot:'#ff9a7a',fog:'#7a5a9a',ground:'#7a6088',sun:'#ffd0c0',light:'#d8b0ff',stars:.5},
 {name:'Moonlit run',top:'#040818',mid:'#16245a',bot:'#0a1230',fog:'#121c48',ground:'#33407a',sun:'#cfdcff',light:'#a8bcff',stars:1},
 {name:'Golden morning',top:'#3a8fd8',mid:'#ffe2a8',bot:'#fff2d0',fog:'#ffe0b0',ground:'#e0b070',sun:'#fff0c0',light:'#fff0d0',stars:0}];
createGame({
id:'runaway-rails',name:'Runaway Rails',tag:'Run the roofs, grab the gold and stop the train before the bridge blows.',fov:62,far:1000,bloom:[.4,.5,.95],shadows:true,
how:['Swipe left or right to change lane.','Swipe up or tap to jump. Swipe down to duck.','Jump the gaps between the wagons.','Reach the engine before the bridge timer runs out.'],
ups:[{id:'boots',name:'Fast boots',desc:'Run a little faster'},{id:'heart',name:'Thick hat',desc:'One more heart',max:2,cost:150},{id:'sack',name:'Bigger sack',desc:'More coins from gold'}],
music:{bpm:148,wave:'square',root:164.81,scale:[0,3,5,7,10,12,15,17],lead:[0,null,2,3,null,3,2,null,4,null,3,2,0,null,null,null,5,null,4,3,null,3,4,null,3,null,2,0,1,null,null,null],bass:[0,null,7,null,0,null,7,null,-2,null,5,null,-2,null,5,null]},
init(k){
const {scene,camera,sfx}=k,L=14,GAP=2.4,PITCH=L+GAP,RY=4.2,LX=[-1.15,0,1.15],TS=30,C=h=>new THREE.Color(h);
const sunDir=new THREE.Vector3(-.5,.3,-1).normalize();
const sky=k.sky({top:PAL[0].top,mid:PAL[0].mid,bot:PAL[0].bot,sun:sunDir,sunCol:PAL[0].sun,sunSize:.004});
scene.fog=new THREE.FogExp2(PAL[0].fog,.0034);
const hemi=new THREE.HemisphereLight('#ffe6cc','#6a4030',1.25);scene.add(hemi);
const sun=new THREE.DirectionalLight(PAL[0].light,2.7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:90});sun.shadow.bias=-.002;scene.add(sun);scene.add(sun.target);
// ground
const gc=document.createElement('canvas');gc.width=gc.height=256;const g2=gc.getContext('2d');g2.fillStyle='#fff';g2.fillRect(0,0,256,256);
for(let i=0;i<1400;i++){g2.fillStyle=`rgba(${Math.random()<.5?60:0},30,0,${rand(.04,.2)})`;g2.fillRect(rand(256),rand(256),rand(1,5),rand(1,14))}
const gt=new THREE.CanvasTexture(gc);gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.repeat.set(26,80);gt.colorSpace=THREE.SRGBColorSpace;
const gmat=new THREE.MeshStandardMaterial({map:gt,color:PAL[0].ground,roughness:1}),ground=new THREE.Mesh(new THREE.PlaneGeometry(520,1600).rotateX(-Math.PI/2),gmat);ground.receiveShadow=true;scene.add(ground);
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(),E=new THREE.Euler(),Z0=new THREE.Matrix4().makeScale(0,0,0),I=new THREE.Quaternion();
const steel=mat('#4a4650',{metalness:.6,roughness:.5,flatShading:false}),dark=mat('#1c1a20'),woodD=mat('#5a3a22');
const rails=new THREE.Group();for(const s of[-1,1]){const r=new THREE.Mesh(new THREE.BoxGeometry(.16,.2,1600),steel);r.position.set(s*1.25,.3,0);rails.add(r)}scene.add(rails);
const NS=90,slp=new THREE.InstancedMesh(new THREE.BoxGeometry(3.6,.16,.6),woodD,NS);slp.frustumCulled=false;scene.add(slp);
const mk=(n,geo,m,xf)=>{const im=new THREE.InstancedMesh(geo,m,n),a=[];im.frustumCulled=false;scene.add(im);for(let i=0;i<n;i++)a.push(xf(i));return {im,a}};
const cact=mk(46,new THREE.CapsuleGeometry(.4,2.4,3,7).translate(0,1.4,0),mat('#3f7a4a',{flatShading:false}),i=>({x:(i%2?1:-1)*rand(9,70),z:-rand(0,420),s:rand(.7,1.6)}));
const arm=mk(46,new THREE.CapsuleGeometry(.24,.9,3,6).translate(.75,1.9,0),mat('#3f7a4a',{flatShading:false}),i=>0);
const rock=mk(34,roughen(new THREE.DodecahedronGeometry(1,0),.25),mat('#9a5a3a'),i=>({x:(i%2?1:-1)*rand(7,90),z:-rand(0,420),s:rand(.5,2.6)}));
const pole=mk(14,new THREE.BoxGeometry(.2,7.5,.2).translate(0,3.75,0),woodD,i=>({x:-5.6,z:-i*30,s:1}));
const mesa=mk(14,roughen(new THREE.CylinderGeometry(.8,1,1,7,3).translate(0,.5,0),.14),mat('#b0603a'),i=>({x:(i%2?1:-1)*rand(110,330),z:-rand(0,950),s:rand(40,90),h:rand(30,80)}));
function scenery(dt,cz,sp){
  gt.offset.y+=sp*dt*80/1600;ground.position.z=cz-500;rails.position.z=cz-500;
  st.sl=(st.sl+sp*dt)%2.6;for(let i=0;i<NS;i++){M.makeTranslation(0,.14,cz+26-i*2.6+st.sl);slp.setMatrixAt(i,M)}slp.instanceMatrix.needsUpdate=true;
  const run=(o,span,f,fn)=>{for(let i=0;i<o.a.length;i++){const p=o.a[i];p.z+=sp*f*dt;if(p.z>cz+24){p.z-=span;if(fn)fn(p)}
      M.compose(V.set(p.x,0,p.z),I,S.set(p.s,p.h||p.s,p.s));o.im.setMatrixAt(i,M)}o.im.instanceMatrix.needsUpdate=true};
  run(cact,420,1,p=>{p.x=(p.x>0?1:-1)*rand(9,70)});for(let i=0;i<cact.a.length;i++){const p=cact.a[i];M.compose(V.set(p.x,0,p.z),I,S.set(p.s,p.s,p.s));arm.im.setMatrixAt(i,M)}arm.im.instanceMatrix.needsUpdate=true;
  run(rock,420,1,p=>{p.x=(p.x>0?1:-1)*rand(7,90)});run(pole,420,1);run(mesa,950,.14)}
// train
let train=new THREE.Group();scene.add(train);
const CARC=['#9c3b2e','#3f6b4f','#c98a2b','#4a5f8a','#7a4a2a'];
const bx=(w,h,d,m,x,y,z,par)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);par.add(o);return o};
const wheelG=new THREE.CylinderGeometry(.55,.55,.25,12).rotateZ(Math.PI/2);
function car(i,type){
  const g=new THREE.Group();g.position.z=-i*PITCH;const col=type==='vault'?'#27325a':type==='tender'?'#2a2a30':CARC[i%CARC.length],m=mat(col,{roughness:.85});
  bx(3.4,2.7,L,m,0,2.45,-L/2,g);const rc=C(col).lerp(C('#d8c8b0'),.42);bx(3.75,.22,L+.3,mat(type==='vault'?'#caa040':rc),0,RY-.11,-L/2,g);for(const s of[-1,1])bx(.14,.16,L+.3,dark,s*1.84,RY+.02,-L/2,g);for(const s of[-.575,.575])bx(.05,.02,L-.4,mat('#ffffff',{transparent:true,opacity:.28}),s,RY+.012,-L/2,g);bx(3,.5,L-.6,dark,0,.85,-L/2,g);
  for(let r=1;r<7;r++)bx(3.5,.05,.12,dark,0,RY+.01,-r*2,g);
  for(const s of[-1,1]){bx(.06,2.2,2.6,mat('#000000',{transparent:true,opacity:.25}),s*1.71,2.4,-L/2,g);for(const z of[-2.2,-L+2.2])for(const dz of[-.7,.7]){const w=new THREE.Mesh(wheelG,dark);w.position.set(s*1.3,.6,z+dz);g.add(w)}
    if(type==='pass')for(let w=0;w<5;w++)bx(.05,.8,1.4,hdr(2.6,1.8,.7),s*1.72,2.9,-2-w*2.5,g)}
  bx(.4,.3,GAP+.2,dark,0,1.2,-L-GAP/2,g);
  if(type==='tender'){const c=new THREE.Mesh(roughen(new THREE.SphereGeometry(1,8,6),.3),mat('#15151a'));c.scale.set(1.5,.22,5.5);c.position.set(0,RY,-L/2);g.add(c)}
  if(type==='vault'){for(let j=0;j<26;j++){const b=bx(.7,.3,.4,hdr(2.1,1.35,.16),rand(-1.2,1.2),RY+.15+rand(0,.9)*(1-Math.abs(j-13)/14),-L/2+rand(-2,2),g);b.rotation.y=rand(TAU)}}
  shadows(g);train.add(g)}
function engine(i){
  const g=new THREE.Group();g.position.z=-i*PITCH;const blk=mat('#1d1d24',{metalness:.4,roughness:.5,flatShading:false}),redm=mat('#9c2b20');
  bx(3.6,3.1,4.6,redm,0,2.55,-2.3,g);bx(4,.2,5,dark,0,RY,-2.3,g);
  const boil=new THREE.Mesh(new THREE.CylinderGeometry(1.55,1.55,9,16).rotateX(Math.PI/2),blk);boil.position.set(0,2.6,-9.1);g.add(boil);
  bx(3.2,.6,13,dark,0,.9,-6.8,g);const ch=new THREE.Mesh(new THREE.CylinderGeometry(.6,.42,2.2,12),blk);ch.position.set(0,5,-12);g.add(ch);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(.7,12,8),mat('#caa040',{metalness:.7,roughness:.3,flatShading:false}));dome.position.set(0,4.2,-8.5);g.add(dome);
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.45,10,8),hdr(6,5,3));lamp.position.set(0,3.4,-13.8);g.add(lamp);
  const cow=new THREE.Mesh(new THREE.ConeGeometry(1.9,2.2,4),redm);cow.rotation.set(-Math.PI/2,Math.PI/4,0);cow.scale.y=.9;cow.position.set(0,.9,-14.6);g.add(cow);
  for(const s of[-1,1])for(let w=0;w<4;w++){const wh=new THREE.Mesh(wheelG,redm);wh.scale.set(1,1.5,1.5);wh.position.set(s*1.4,.85,-3-w*2.7);g.add(wh)}
  shadows(g);train.add(g)}
// obstacle meshes
const crateM=mat('#b07a3a'),crateG=roughen(new THREE.BoxGeometry(1,1,1,2,2,2),.04),barM=mat('#d9c23a'),redM=mat('#c0392b'),lawM=mat('#27406e',{flatShading:false}),skinM=mat('#e2b48e',{flatShading:false}),hatM=mat('#2a1a12',{flatShading:false});
function obst(type,z,lane){
  const g=new THREE.Group(),o={type,z,lane,g,hit:false,x:lane<0?0:LX[lane],hx:lane<0?2:.5,y0:0,y1:1,hz:.5,ph:rand(TAU)};
  if(type==='crate'){const c=new THREE.Mesh(crateG,crateM);c.position.y=.5;g.add(c);bx(1.06,.12,1.06,woodD,0,.5,0,g)}
  else if(type==='stack'){for(let j=0;j<2;j++){const c=new THREE.Mesh(crateG,crateM);c.position.y=.5+j*1.02;c.rotation.y=j*.3;g.add(c)}o.y1=2.3}
  else if(type==='rail'){bx(3.5,.22,.22,redM,0,.6,0,g);bx(3.5,.12,.12,barM,0,.3,0,g);for(const s of[-1,1])bx(.16,.75,.16,dark,s*1.65,.37,0,g);o.y1=.78;o.hz=.2}
  else if(type==='bar'){for(const s of[-1,1])bx(.2,2.4,.2,dark,s*1.75,1.2,0,g);bx(3.7,.55,.3,barM,0,1.72,0,g);for(let j=-2;j<=2;j++)bx(.34,.56,.32,dark,j*.74,1.72,0,g);bx(.3,.3,.3,hdr(5,1.2,.4),0,1.32,0,g);o.y0=1.28;o.y1=2.6;o.hz=.22}
  else if(type==='guard'){const b=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.75,3,8),lawM);b.position.y=.95;g.add(b);const h=new THREE.Mesh(new THREE.SphereGeometry(.21,10,8),skinM);h.position.y=1.72;g.add(h);
    const br=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.04,14),hatM);br.position.y=1.88;g.add(br);const cr=new THREE.Mesh(new THREE.CylinderGeometry(.2,.23,.24,12),hatM);cr.position.y=2;g.add(cr);bx(.18,.18,.06,hdr(4,3,.6),0,1.2,.27,g);o.y1=2;o.hz=.35;o.hx=.42}
  else if(type==='barrel'){const b=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.95,12).rotateZ(Math.PI/2),mat('#7a4a2a',{flatShading:false}));b.position.y=.5;g.add(b);for(const s of[-1,1]){const r=new THREE.Mesh(new THREE.TorusGeometry(.5,.04,5,14).rotateY(Math.PI/2),steel);r.position.set(s*.3,.5,0);g.add(r)}o.y1=.95;o.spin=g.children[0];o.live=false}
  g.position.set(o.x,RY,z);shadows(g,true,false);train.add(g);obs.push(o);return o}
const NG=280,goldM=new THREE.InstancedMesh(new THREE.BoxGeometry(.46,.24,.3),hdr(2.1,1.35,.16),NG);goldM.frustumCulled=false;scene.add(goldM);
let obs=[],gold=[],st={sl:0};
const gld=(z,lane,y=.6)=>{if(gold.length<NG)gold.push({z,x:LX[lane],y,on:true})};
function slot(z,lv){
  const r=Math.random(),a=Math.floor(rand(3)),b=(a+1+Math.floor(rand(2)))%3,c=3-a-b,line=(ln,y)=>{for(let j=0;j<4;j++)gld(z+3-j*1.5,ln,y)};
  if(r<.2){obst('crate',z,a);line(b)}
  else if(r<.38){obst('crate',z,a);obst('crate',z,b);line(c)}
  else if(r<.54){obst('rail',z,-1);for(let j=0;j<5;j++)gld(z+3-j*1.5,a,.6+Math.sin(j/4*Math.PI)*1.3)}
  else if(r<.7){obst('bar',z,-1);line(a,.35)}
  else if(r<.82&&lv>=1){obst('stack',z,a);obst('stack',z,b);obst('crate',z,c);for(let j=0;j<4;j++)gld(z+2.4-j*1.5,c,.7+Math.sin(j/3*Math.PI)*1.2)}
  else if(r<.92&&lv>=1){obst('guard',z,1);line(a===1?0:a)}
  else if(lv>=2){obst('barrel',z-6,a);line(b)}
  else{obst('crate',z,a);line(c)}}
function build(lv){
  train.traverse(m=>{if(m.geometry)m.geometry.dispose()});scene.remove(train);train=new THREE.Group();scene.add(train);obs=[];gold=[];
  const N=Math.min(6+lv*2,16);st.N=N;
  for(let i=0;i<N;i++){const type=i===N-1?'tender':i===N-2?'vault':i%4===2?'pass':'box';car(i,type);const zs=-i*PITCH;
    if(i>0&&i<N-2){slot(zs-4.6,lv);slot(zs-10.6,lv)}
    if(i===N-2)for(let j=0;j<14;j++)for(const ln of[0,1,2])gld(zs-1.5-j*.8,ln,.5+((j+ln)%3)*.35);
    if(i<N-1)for(let j=0;j<3;j++)gld(zs-L-.2-j*1,1,.9+Math.sin((j+.5)/3*Math.PI)*.8)}
  engine(N);st.endZ=-(N-1)*PITCH-L+.8;
  const sp=st.run0=(9.2+Math.min(lv,6)*.55+k.up('boots')*.35)*Math.sqrt(k.D);st.T=st.time=(N*PITCH/sp)*1.22/Math.sqrt(k.D)+3}
// tunnel + hook sweepers
const tun=new THREE.Group();scene.add(tun);tun.visible=false;
{const sh=new THREE.Shape();sh.moveTo(-40,-2);sh.lineTo(40,-2);sh.lineTo(40,34);sh.lineTo(-40,34);sh.lineTo(-40,-2);const hole=new THREE.Path();hole.moveTo(-2.9,-2);hole.lineTo(-2.9,RY+.9);hole.absarc(0,RY+.9,2.9,Math.PI,0,true);hole.lineTo(2.9,-2);hole.lineTo(-2.9,-2);sh.holes.push(hole);
  const face=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:5,bevelEnabled:false}),mat('#7a4630'));face.position.z=-5;tun.add(face);
  const lint=bx(6,.5,.5,barM,0,RY+1.62,.3,tun);for(let j=-3;j<=3;j++)bx(.42,.52,.52,dark,j*.84,RY+1.62,.3,tun);
  const tube=new THREE.Mesh(new THREE.CylinderGeometry(7.5,7.5,95,14,1,true).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:'#2a1c18',side:THREE.BackSide,roughness:1}));tube.position.set(0,2,-52.5);tun.add(tube);
  for(let j=0;j<9;j++)bx(.3,.3,.3,hdr(6,3.4,1),j%2?-5.6:5.6,6.5,-8-j*10,tun)}
const hook=new THREE.Group();scene.add(hook);hook.visible=false;
{bx(.35,9,.35,woodD,4.6,4.5,0,hook);bx(4.6,.3,.3,woodD,2.6,RY+2.5,0,hook);bx(.9,1.9,.5,redM,1.15,RY+1.35,0,hook);bx(.4,.4,.4,hdr(6,1,.5),1.15,RY+2.6,.3,hook);shadows(hook,true,false)}
// player
const P=new THREE.Group();scene.add(P);const body=new THREE.Group();P.add(body);
const pon=new THREE.Mesh(new THREE.CylinderGeometry(.2,.42,.8,8),mat('#8a4b2a',{flatShading:false}));pon.position.y=1;body.add(pon);
const ph=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),skinM);ph.position.y=1.55;body.add(ph);
const pbr=new THREE.Mesh(new THREE.CylinderGeometry(.44,.44,.04,14),hatM);pbr.position.y=1.7;body.add(pbr);const pcr=new THREE.Mesh(new THREE.CylinderGeometry(.2,.24,.26,12),hatM);pcr.position.y=1.83;body.add(pcr);
bx(.34,.14,.1,hdr(2.8,.3,.3),0,1.5,-.17,body);const sack=new THREE.Mesh(new THREE.SphereGeometry(.3,8,6),mat('#d9c08a'));sack.position.set(0,1.05,.38);body.add(sack);
const legs=[],parms=[];for(const s of[-1,1]){const l=new THREE.Group();l.position.set(s*.14,.62,0);bx(.16,.62,.18,mat('#2a2a3a'),0,-.31,0,l);body.add(l);legs.push(l);const a=new THREE.Group();a.position.set(s*.3,1.3,0);bx(.11,.5,.11,mat('#8a4b2a'),0,-.25,0,a);body.add(a);parms.push(a)}
shadows(P,true,false);
const fx=k.particles({max:400,gravity:12}),smoke=k.particles({max:300,additive:false,gravity:-2,drag:.5}),dust=k.particles({max:200,additive:false,drag:.2});
const cols={top:C(PAL[0].top),mid:C(PAL[0].mid),bot:C(PAL[0].bot),fog:C(PAL[0].fog),ground:C(PAL[0].ground),sun:C(PAL[0].sun),light:C(PAL[0].light)},PC=PAL.map(p=>({top:C(p.top),mid:C(p.mid),bot:C(p.bot),fog:C(p.fog),ground:C(p.ground),sun:C(p.sun),light:C(p.light)})),BLK=C('#0a0606');
function tint(dt,snap){const p=PC[st.lv%4],f=snap?1:1-Math.exp(-1.2*dt);for(const key in cols)cols[key].lerp(p[key],f);
  const dk=st.dark||0;sky.u.top.value.copy(cols.top);sky.u.mid.value.copy(cols.mid);sky.u.bot.value.copy(cols.bot);sky.u.sunCol.value.copy(cols.sun);sky.u.stars.value=PAL[st.lv%4].stars;
  scene.fog.color.copy(cols.fog).lerp(BLK,dk);gmat.color.copy(cols.ground);sun.color.copy(cols.light);sun.intensity=2.7*(1-dk*.9);hemi.intensity=1.25*(1-dk*.72)}
function reset(demo){const hp=k.hearts0+Math.min(2,k.up('heart'));
  st={demo,sl:st.sl||0,lv:0,lane:1,x:0,y:0,vy:0,z:-2,duck:0,speed:9,stun:0,inv:0,hp,maxHp:hp,gold:0,score:0,mode:'run',mt:0,sw:null,swT:demo?1e9:9,dark:0,fall:false,told:{},run:0};
  build(0);tint(0,true);tun.visible=hook.visible=false;P.visible=true}
function hurt(msg){if(st.inv>0||st.mode!=='run'||st.demo)return;st.hp--;st.inv=1.3;st.stun=1;k.shake(.8);k.flash('#ff3b3b',.4);sfx.hit();if(msg)k.banner(msg,.8);
  const lost=Math.min(st.gold,5);st.gold-=lost;for(let i=0;i<lost;i++)fx.emit(st.x,RY+st.y+1,st.z,rand(-4,4),rand(4,9),rand(-2,6),.8,.5,.2,0xffe070,0xffa020);
  if(st.hp<=0){st.mode='dead';st.mt=0}}
function jump(){if(st.y<=.01&&!st.fall){st.vy=8.7;st.duck=0;sfx.tone(420,.14,{type:'square',to:760,vol:.07})}}
function step(dt,t){
  const inp=k.input,demo=st.demo,lv=st.lv;st.mt+=dt;
  if(st.mode==='run'){
    if(!demo){
      if(inp.swipe==='left'&&st.lane>0){st.lane--;sfx.tone(300,.06,{type:'triangle',vol:.06})}if(inp.swipe==='right'&&st.lane<2){st.lane++;sfx.tone(300,.06,{type:'triangle',vol:.06})}
      if(inp.swipe==='up'||inp.tap)jump();
      if(inp.swipe==='down'){if(st.y>.05)st.vy=-17;st.duck=.8;sfx.noise(.2,{ft:'bandpass',f:900,vol:.1})}}
    st.stun=Math.max(0,st.stun-dt);st.inv-=dt;st.duck=Math.max(0,st.duck-dt);
    st.speed=damp(st.speed,demo?7:st.run0*(st.stun>0?.35:1),5,dt);st.z-=st.speed*dt;st.x=damp(st.x,LX[st.lane],16,dt);
    // roof / gap
    const ci=Math.floor(-st.z/PITCH),loc=-st.z-ci*PITCH,onRoof=ci>=st.N||loc<L+.38||loc>PITCH-.38;
    if((k.diff==='chill'||demo)&&st.y<=.01&&ci<st.N&&loc>L-.25&&loc<L+.3)jump();
    st.vy-=25*dt;st.y+=st.vy*dt;
    if(st.y<=0){if(onRoof&&!st.fall){st.y=0;st.vy=0}else{st.fall=true;if(st.y<-3.2){st.fall=false;st.y=0;st.vy=0;st.z=-(ci+1)*PITCH-1.4;hurt('Mind the gap!');st.inv=1.6}}}
    if(demo&&st.z<st.endZ+40)st.z=-2;
    if(!demo){
      st.time-=dt;st.run+=st.speed*dt;st.score+=st.speed*dt*.5;
      const pz=st.z,pH=st.duck>0?.8:1.7;
      for(const o of obs){
        if(o.type==='guard'){o.x=Math.sin(t*1.6+o.ph)*1.15;o.g.position.x=o.x;o.g.rotation.y=Math.cos(t*1.6+o.ph)>0?1.2:-1.2}
        if(o.type==='barrel'){if(!o.live&&o.z>pz-34)o.live=true;if(o.live){o.z+=5.5*dt;o.g.position.z=o.z;o.spin.rotation.x+=dt*11;if(o.z>pz+12)o.live=false}}
        if(o.hit||Math.abs(o.z-pz)>o.hz+.32)continue;
        if(Math.abs(o.x-st.x)<o.hx+.3&&st.y<o.y1&&st.y+pH>o.y0&&!st.fall){o.hit=true;hurt();if(o.type==='crate'||o.type==='barrel'){o.g.visible=false;fx.burst(14,o.x,RY+.6,o.z,7,.6,.5,.2,0xd9a066,0x7a4a2a,3)}}}
      for(const gI of gold){if(!gI.on||Math.abs(gI.z-pz)>.75)continue;if(Math.abs(gI.x-st.x)<.6&&Math.abs(gI.y-(st.y+.7))<1.05){gI.on=false;st.gold++;st.score+=10;k.coin(.25*(1+.3*k.up('sack')));sfx.tone(1240+(st.gold%6)*90,.07,{type:'square',vol:.045})}}
      // sweepers
      st.swT-=dt;
      if(!st.sw&&st.swT<=0&&st.z>st.endZ+60){const type=st.force||(lv>=1&&Math.random()<.55?'tunnel':'hook'),side=Math.random()<.5?-1:1;st.force=null;
        st.sw={type,side,z:st.z-(TS+st.speed)*1.45/Math.sqrt(k.D),pass:false};st.swT=rand(9,14)/k.D;
        k.banner(type==='tunnel'?'Tunnel! Duck!':side<0?'Hook on the left!':'Hook on the right!',1.3);sfx.tone(660,.5,{type:'sawtooth',vol:.14,to:620});sfx.tone(880,.5,{type:'sawtooth',vol:.1,to:820})}
      const sw=st.sw;
      if(sw){sw.z+=TS*dt;const m=sw.type==='tunnel'?tun:hook;m.visible=true;m.position.z=sw.z;if(sw.type==='hook')m.scale.x=sw.side;
        if(!sw.pass&&sw.z>=st.z){sw.pass=true;if(sw.type==='tunnel'){if(st.duck<=0)hurt('Duck under tunnels!');else{st.score+=40;k.banner('Nice duck!',.7)}}
          else if((sw.side<0&&st.lane===0)||(sw.side>0&&st.lane===2))hurt('Ouch! The hook');else st.score+=20}
        const end=sw.type==='tunnel'?sw.z-100:sw.z;if(end>st.z+14){st.sw=null;m.visible=false}
        st.dark=damp(st.dark,sw.type==='tunnel'&&sw.pass&&sw.z-98>st.z-4?1:0,6,dt)}else st.dark=damp(st.dark,0,6,dt);
      if(st.z<st.endZ){st.mode='win';st.mt=0;const bonus=Math.round(st.time*15)+100;st.score+=bonus;k.coin(4+lv*2);k.banner('Train stopped! +'+bonus,2);sfx.win();k.hint('')}
      else if(st.time<=0){st.mode='boom';st.mt=0;k.banner('The bridge!',1.4);sfx.boom()}}}
  else if(st.mode==='win'){st.speed=damp(st.speed,0,4,dt);st.y=Math.max(0,st.y+st.vy*dt);st.vy-=25*dt;if(st.y<=0){st.y=0;st.vy=st.mt<1.5?5:0}
    for(let i=0;i<4;i++)fx.emit(rand(-1.6,1.6)>0?1.6:-1.6,.5,st.z+rand(-8,40),rand(-3,3),rand(2,7),rand(4,12),.5,.35,.1,0xffe9a0,0xff6010);
    if(st.mt>2.6){st.lv++;st.hp=Math.min(st.maxHp,st.hp+1);st.z=-2;st.lane=1;st.y=0;st.vy=0;st.mode='run';st.sw=null;tun.visible=hook.visible=false;st.swT=7;st.dark=0;build(st.lv);k.flash('#ffffff',.9);
      k.banner('Heist '+(st.lv+1)+': '+PAL[st.lv%4].name,2)}}
  else if(st.mode==='boom'){k.shake(.5+st.mt);if(Math.random()<.7)fx.burst(12,rand(-8,8),RY+rand(0,6),st.z-rand(6,40),20,.9,5,1,0xffe9a0,0xff3010,6);
    if(st.mt>.5&&!st.fl){st.fl=1;k.flash('#ffb060',1)}if(st.mt>1.5&&!st.sent){st.sent=true;k.end({score:st.score,par:900,title:'The bridge blew up!',line:'Tip: every bump slows you down. Dodge early to beat the timer.'})}}
  else if(st.mode==='dead'){st.speed=damp(st.speed,0,5,dt);body.rotation.x=damp(body.rotation.x,-1.5,6,dt);if(st.mt>1.2&&!st.sent){st.sent=true;k.end({score:st.score,par:900,title:'Knocked off the train!',line:st.lv<1?'Tip: swipe down to duck under yellow bars. Jump the low red ones.':'Tip: watch for the warning before tunnels and hooks.'})}}
  // gold draw
  for(let i=0;i<NG;i++){const gI=gold[i];if(!gI||!gI.on||Math.abs(gI.z-st.z)>70){goldM.setMatrixAt(i,Z0);continue}Q.setFromEuler(E.set(0,t*3+i*.4,0));M.compose(V.set(gI.x,RY+gI.y+Math.sin(t*4+i)*.06,gI.z),Q,S.set(1,1,1));goldM.setMatrixAt(i,M)}
  goldM.instanceMatrix.needsUpdate=true;
  // pose
  P.position.set(st.x,RY+st.y,st.z);P.visible=st.inv<=0||Math.floor(t*14)%2===0||st.mode!=='run';
  const run=t*(11+st.speed*.5),air=st.y>.05;
  if(st.mode!=='dead'){body.rotation.x=damp(body.rotation.x,st.duck>0?1.2:air?-.15:-.12,14,dt);body.position.y=damp(body.position.y,st.duck>0?-.42:0,14,dt)}
  for(let i=0;i<2;i++){const s=i?1:-1;legs[i].rotation.x=air?(i?-.9:.5):Math.sin(run)*s*.95;parms[i].rotation.x=air?-2.4:-Math.sin(run)*s*.9}
  sack.scale.setScalar(1+Math.min(st.gold,80)*.012);
  if(st.mode==='run'&&!air&&Math.random()<.35)dust.emit(st.x,RY+.05,st.z+.3,rand(-1,1),rand(.5,1.5),rand(2,5),.4,.2,.7,0xe8d0b0,0xe8d0b0,.5);
  smoke.emit(0,7,-st.N*PITCH-12,rand(-1,1),rand(4,7),rand(6,12),2.6,2,9,0xf2ece4,0x8a8078,.55);
  if(Math.random()<.6)dust.emit(rand(-14,14),RY+rand(-2,7),st.z-rand(30,60),0,0,TS*1.4,.8,.12,.12,0xffffff,0xffffff,.35);
  // world, light, camera
  const sp=st.mode==='win'?TS*Math.max(0,1-st.mt/1.6):TS;scenery(dt,st.z,sp);tint(dt);
  sun.target.position.set(0,RY,st.z-6);sun.position.copy(sun.target.position).addScaledVector(sunDir,40);
  const tall=k.aspect<1;camera.position.set(damp(camera.position.x,st.x*.6,8,dt),RY+(tall?5.2:4.3)+st.y*.25,st.z+(tall?9.6:8.2));camera.lookAt(st.x*.35,RY+1.2,st.z-12);k.fovAdd=damp(k.fovAdd,(st.speed-9)*1.2,3,dt)}
k.dbg.sw=t=>{st.force=t;st.swT=0};k.dbg.win=()=>{st.z=st.endZ+6};
reset(true);
return {
  start(){reset(false);k.hearts(st.hp,st.maxHp);k.banner('Heist 1: '+PAL[0].name,1.8);if(k.sv.runs<=3)k.hint('Swipe to change lane, jump and duck')},
  menu(){reset(true)},
  update(dt,t){step(dt,t);if(st.run>60&&!st.told.h){st.told.h=1;k.hint('')}
    k.score(st.score);k.hearts(st.hp,st.maxHp);k.sub('Heist '+(st.lv+1)+' · gold '+st.gold);
    const f=clamp(st.time/st.T,0,1);k.bar(f,'Bridge in '+Math.max(0,Math.ceil(st.time))+' s',f<.25?'#ff4d4d':f<.5?'#ffb02e':'#3ddc97');
    k.dbg.lv=st.lv;k.dbg.hp=st.hp;k.dbg.time=+st.time.toFixed(1);k.dbg.left=Math.round(st.z-st.endZ);k.dbg.mode=st.mode},
  idle(dt,t,state){if(state==='over'){scenery(dt,st.z,TS*.3);return}step(dt,t)}};
}});
