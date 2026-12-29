import {createGame,THREE,TAU,clamp,lerp,rand,damp,smooth,roughen,mat,hdr} from '../kit.js';
createGame({
id:'skyfire',name:'Skyfire',tag:'Ride your baby dragon into the sunset and burn the sky pirates.',fov:62,far:1700,bloom:[.6,.6,.9],
how:['Drag to fly. Arrow keys work too.','Dive to go faster. Skim the water for a speed boost.','Point at an airship and your dragon breathes fire.','Eat glowing embers to grow huge.'],
ups:[{id:'fire',name:'Hotter fire',desc:'Burn airships faster'},{id:'scale',name:'Tough scales',desc:'One more heart',max:2,cost:150},{id:'mag',name:'Ember magnet',desc:'Pull embers from farther away'}],
music:{bpm:108,wave:'triangle',root:196,scale:[0,2,4,7,9,12,14,16],lead:[0,null,2,3,null,4,3,2,5,null,4,3,2,null,1,null,0,null,2,3,null,5,6,5,7,null,6,5,4,null,3,null],bass:[0,null,null,null,0,null,null,null,-5,null,null,null,-3,null,null,null]},
init(k){
const {scene,camera,sfx}=k,W=24,GROW=[0,6,15,28,45,66,92];
const sunDir=new THREE.Vector3(.2,.15,-1).normalize();
k.sky({top:'#2a1a66',mid:'#ff7a4d',bot:'#ffc680',sun:sunDir,sunCol:'#ffe2a8',sunSize:.0035});
scene.fog=new THREE.FogExp2('#ee8a5e',.0023);
scene.add(new THREE.HemisphereLight('#ffcaa6','#40306e',1.3));
const sun=new THREE.DirectionalLight('#ffb36b',2.8);sun.position.copy(sunDir).multiplyScalar(50);scene.add(sun);
const fill=new THREE.DirectionalLight('#8a96ff',1);fill.position.set(-.5,1,.9);scene.add(fill);
k.water({deep:'#2a2a72',shal:'#ff9a62',sunCol:'#ffd9a0',sun:sunDir});
// far mountains
const mtn=new THREE.Group();scene.add(mtn);
for(let i=0;i<16;i++){const m=new THREE.Mesh(roughen(new THREE.ConeGeometry(1,1,6,3),.22,i),mat('#5b3a6e'));const s=i%2?1:-1;
  m.scale.set(rand(90,170),rand(110,260),rand(90,170));m.position.set(s*rand(150,420),m.scale.y*.5-4,-rand(500,1100));mtn.add(m)}
// clouds
const cc=document.createElement('canvas');cc.width=cc.height=128;const cx=cc.getContext('2d'),gr=cx.createRadialGradient(64,64,4,64,64,64);
gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=gr;cx.fillRect(0,0,128,128);
const ctex=new THREE.CanvasTexture(cc),clouds=[];
for(let i=0;i<26;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ctex,color:i%3?'#ffb08a':'#ffd9b8',transparent:true,opacity:rand(.25,.5),depthWrite:false,fog:false}));
  s.scale.set(rand(70,160),rand(22,46),1);s.position.set(rand(-260,260),rand(45,120),-rand(0,1000));scene.add(s);clouds.push(s)}
// pools
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(),E=new THREE.Euler(),C=new THREE.Color(),Z0=new THREE.Matrix4().makeScale(0,0,0);
const NP=180,pil=new THREE.InstancedMesh(roughen(new THREE.CylinderGeometry(.7,1,1,8,5).translate(0,.5,0),.17),mat('#ffffff',{roughness:.95}),NP);pil.frustumCulled=false;scene.add(pil);
const P=[];for(let i=0;i<NP;i++){P.push({x:0,z:1e9,r:0,h:0,solid:false});pil.setMatrixAt(i,Z0);pil.setColorAt(i,C.set('#000'))}
let pi=0;
function pillar(x,z,r,h,solid=true){const p=P[pi];p.x=x;p.z=z;p.r=r;p.h=h;p.solid=solid;Q.setFromEuler(E.set(0,rand(TAU),0));M.compose(V.set(x,-1.5,z),Q,S.set(r,h+1.5,r));pil.setMatrixAt(pi,M);
  C.setHSL(rand(.02,.07),rand(.38,.55),solid?rand(.3,.4):rand(.2,.3));pil.setColorAt(pi,C);pi=(pi+1)%NP;pil.instanceMatrix.needsUpdate=true;pil.instanceColor.needsUpdate=true}
const NB=10,bm=new THREE.InstancedMesh(roughen(new THREE.BoxGeometry(1,1,1,10,6,2),.035),mat('#a04a3a',{roughness:.95}),NB);bm.frustumCulled=false;scene.add(bm);
const B=[];for(let i=0;i<NB;i++){B.push({z:1e9,x:0,y:0,hx:0,hy:0,hz:0});bm.setMatrixAt(i,Z0)}
let bi=0;
function beam(x,y,z,hx,hy,hz){const b=B[bi];b.x=x;b.y=y;b.z=z;b.hx=hx;b.hy=hy;b.hz=hz;M.compose(V.set(x,y,z),Q.identity(),S.set(hx*2,hy*2,hz*2));bm.setMatrixAt(bi,M);bi=(bi+1)%NB;bm.instanceMatrix.needsUpdate=true}
const NE=110,em=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.8),hdr(3.2,2,.5),NE);em.frustumCulled=false;scene.add(em);
const EM=[];for(let i=0;i<NE;i++){EM.push({on:false,x:0,y:0,z:0});em.setMatrixAt(i,Z0)}
let ei=0;function ember(x,y,z){const e=EM[ei];e.on=true;e.x=x;e.y=y;e.z=z;ei=(ei+1)%NE}
// airships
function mkShip(){const g=new THREE.Group(),em=mat('#8a2f4f',{flatShading:false,roughness:.55,emissive:'#ff5a1a',emissiveIntensity:0});
  const env=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),em);env.scale.set(4,3.5,8.5);env.position.y=4.6;g.add(env);
  const gold=mat('#ffcf5a',{flatShading:false,metalness:.5,roughness:.4});
  for(const z of[-3.6,0,3.6]){const r=Math.sqrt(1-(z/8.5)**2),b=new THREE.Mesh(new THREE.TorusGeometry(1,.035,5,20),gold);b.scale.set(4.04*r,3.54*r,4);b.position.set(0,4.6,z);g.add(b)}
  const wood=mat('#3b2418'),gon=new THREE.Mesh(new THREE.BoxGeometry(2.6,1.5,6.5),wood);gon.position.y=-.2;g.add(gon);
  const keel=new THREE.Mesh(new THREE.BoxGeometry(1.6,.6,5),mat('#2a1810'));keel.position.y=-1.1;g.add(keel);
  for(const s of[-1,1]){const f=new THREE.Mesh(new THREE.BoxGeometry(.14,2.8,2.6),mat('#d9a441'));f.position.set(s*1.4,5.2,7);f.rotation.z=s*.9;g.add(f);
    const rp=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,2.4,4),wood);rp.position.set(s*1.1,1.6,2.4);g.add(rp);const rq=rp.clone();rq.position.z=-2.4;g.add(rq)}
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.4,8,6),hdr(5,2.2,.5));lamp.position.set(0,-1.6,-2.6);g.add(lamp);
  const prop=new THREE.Mesh(new THREE.BoxGeometry(3.4,.3,.1),mat('#d9a441'));prop.position.set(0,-.2,3.5);g.add(prop);
  g.visible=false;scene.add(g);return {g,em,prop,alive:false,x:0,y:0,z:0,hp:0,max:1,fireT:0,ph:0}}
const ships=[mkShip(),mkShip(),mkShip(),mkShip()];
const balls=[];for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),hdr(5,1,.3));m.visible=false;scene.add(m);balls.push({m,on:false,x:0,y:0,z:0,vx:0,vy:0,vz:0})}
// dragon
const dragon=new THREE.Group();scene.add(dragon);
const dm=mat('#19c2ae',{roughness:.5,metalness:.1,emissive:'#0b6f62',emissiveIntensity:.55}),bmat=mat('#ffd27a'),hm=mat('#fff3d6'),
  wm=new THREE.MeshStandardMaterial({color:'#ff6a55',side:THREE.DoubleSide,flatShading:true,emissive:'#ff3b20',emissiveIntensity:.5,roughness:.7});
const segs=[];
for(let i=0;i<11;i++){const s=i<3?1:1-(i-2)*.1,m=new THREE.Mesh(new THREE.IcosahedronGeometry(.62,1),dm);m.scale.set(s,s*.92,1.5*s+.2);m.position.set(0,0,i*.8);dragon.add(m);segs.push(m);
  if(i>0&&i<10){const sp=new THREE.Mesh(new THREE.ConeGeometry(.17,.6,4),bmat);sp.position.set(0,.62,0);sp.rotation.x=.5;m.add(sp)}
  if(i<8){const bl=new THREE.Mesh(new THREE.IcosahedronGeometry(.45,1),bmat);bl.position.set(0,-.3,0);m.add(bl)}}
const tail=new THREE.Mesh(new THREE.ConeGeometry(.5,1.1,4),wm);tail.rotation.x=Math.PI/2;tail.position.z=.9;segs[10].add(tail);
const head=new THREE.Group();head.position.set(0,.12,-1);dragon.add(head);
const skull=new THREE.Mesh(new THREE.IcosahedronGeometry(.6,1),dm);skull.scale.set(1,.85,1.25);head.add(skull);
const snout=new THREE.Mesh(new THREE.BoxGeometry(.62,.42,.9),dm);snout.position.set(0,-.08,-.75);head.add(snout);
const jaw=new THREE.Mesh(new THREE.BoxGeometry(.5,.14,.8),bmat);jaw.position.set(0,-.36,-.7);head.add(jaw);
for(const s of[-1,1]){const h=new THREE.Mesh(new THREE.ConeGeometry(.13,.95,5),hm);h.position.set(s*.32,.5,.4);h.rotation.set(1,0,-s*.25);head.add(h);
  const e=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),hdr(4,3,.6));e.position.set(s*.37,.14,-.42);head.add(e)}
const WP=[[0,-.8],[1.7,-1.5],[4.7,-.5],[3.3,1.0],[1.9,1.5],[0,1.2]],wings=[];
for(const s of[-1,1]){const g=new THREE.BufferGeometry(),p=new Float32Array(18);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(s>0?[0,5,1,1,5,4,1,4,3,1,3,2]:[0,1,5,1,4,5,1,3,4,1,2,3]);
  const m=new THREE.Mesh(g,wm);m.position.set(s*.4,.3,1);m.frustumCulled=false;dragon.add(m);wings.push({m,p,s})}
function flap(a){for(const w of wings){for(let i=0;i<6;i++){const x=WP[i][0];w.p[i*3]=w.s*x*Math.cos(a*.35);w.p[i*3+1]=Math.sin(a)*x*.55+(x>1.7?Math.sin(a-.7)*(x-1.7)*.6:0);w.p[i*3+2]=WP[i][1]}
  w.m.geometry.attributes.position.needsUpdate=true;w.m.geometry.computeVertexNormals()}}
const rider=new THREE.Group();rider.position.set(0,.74,1.7);dragon.add(rider);
const rb=new THREE.Mesh(new THREE.CapsuleGeometry(.17,.3,3,8),mat('#3b4cca',{flatShading:false}));rb.position.y=.1;rider.add(rb);
const rh=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),mat('#f1c9a5',{flatShading:false}));rh.position.y=.52;rider.add(rh);
const scarf=new THREE.Mesh(new THREE.BoxGeometry(.12,.07,.8),hdr(2.4,.3,.3));scarf.position.set(0,.36,.5);rider.add(scarf);
// fx
const fire=k.particles({max:520}),fx=k.particles({max:420,gravity:10}),spray=k.particles({max:320,additive:false,gravity:16});
let st={},nextRow=0,ft=0,told={};
function reset(demo){
  for(let i=0;i<NP;i++){P[i].z=1e9;pil.setMatrixAt(i,Z0)}for(let i=0;i<NB;i++){B[i].z=1e9;bm.setMatrixAt(i,Z0)}for(const e of EM)e.on=false;
  for(const s of ships){s.alive=false;s.g.visible=false}for(const b of balls){b.on=false;b.m.visible=false}
  pil.instanceMatrix.needsUpdate=bm.instanceMatrix.needsUpdate=true;
  const hp=k.hearts0+Math.min(2,k.up('scale'));
  st={demo,x:0,y:10,tx:0,ty:10,vx:0,vy:0,z:0,speed:34,boost:0,dist:0,d:0,score:0,embers:0,lvl:0,s:1,hp,maxHp:hp,inv:0,dead:false,deadT:0,sent:false,rows:0,skimT:0,range:70,fireOn:false,burns:0};
  nextRow=-40;dragon.visible=true;dragon.rotation.set(0,0,0);camera.position.set(0,14,14);fill_rows()}
function fill_rows(){while(nextRow>st.z-560){row(nextRow);nextRow-=lerp(72,50,st.d)}}
function embers(n,x0,y0,z0,x1,y1,z1,arc=0){for(let i=0;i<n;i++){const t=n>1?i/(n-1):0;ember(lerp(x0,x1,t),Math.max(1.6,lerp(y0,y1,t)+Math.sin(t*Math.PI)*arc),lerp(z0,z1,t))}}
function row(z){
  const d=st.d;
  for(const s of[-1,1])for(const o of[-14,14]){const r=rand(9,15);pillar(s*(W+r+rand(3,12)),z+o+rand(-6,6),r,rand(22,64),false)}
  if(st.demo||z>-190)return;
  st.rows++;const r=Math.random();
  if(st.rows>4&&(st.rows%6===0||r<.08)){const s=ships.find(s=>!s.alive);if(s){const tier=Math.min(4,st.dist/1500);
    s.alive=true;s.g.visible=true;s.x=rand(-12,12);s.y=rand(9,16);s.z=z;s.max=s.hp=1.2+.3*tier;s.fireT=rand(.5,1.5);s.ph=rand(TAU);s.em.emissiveIntensity=0;
    embers(3,s.x,s.y+2,z+90,s.x,s.y+2,z+40);nextRow-=40;return}}
  if(r<.24){const gx=rand(-W+10,W-10),gap=lerp(14,10,d)+st.s*1.3,gy=rand(5,15);
    for(let x=-W;x<=W+1;x+=9.6){if(Math.abs(x-gx)<gap/2+4.6)continue;pillar(x,z+rand(-2,2),5.2,rand(30,52))}
    embers(4,gx,gy,z+26,gx,gy,z-20)}
  else if(r<.42){const h=rand(6.5,9.5);for(let x=-W;x<=W+1;x+=8)pillar(x,z+rand(-1.5,1.5),5.2,h+rand(-.8,.8));
    const ex=rand(-14,14);embers(5,ex,7,z+34,ex,7,z-34,h+6)}
  else if(r<.6&&st.rows>2){const h0=rand(7,9.5),ex=rand(-15,15);beam(0,h0+22,z,W+10,22,3.5);
    for(const s of[-1,1])pillar(s*(W+8),z,9,70,false);embers(6,ex,12,z+60,ex,2.2,z+14);embers(3,ex,2.2,z,ex,6,z-30);
    if(!told.c&&!st.demo){told.c=1;st.note='Dive under the stone bridge!'}}
  else{const n=2+Math.floor(d*2.6+rand(.9));let px=rand(-W+4,W-4);
    for(let i=0;i<n;i++){px+=rand(9,20);if(px>W-3)px-=2*W-6;pillar(px,z+rand(-10,10),rand(3,5.6),rand(16,52))}
    const a=rand(-16,16),b=rand(-16,16);embers(5,a,rand(4,16),z+24,b,rand(4,16),z-24,3)}}
function hurt(){
  if(st.inv>0||st.dead)return;st.hp--;st.inv=1.5;st.boost*=.35;k.shake(1);k.flash('#ff3b3b',.4);sfx.hit();
  fx.burst(18,st.x,st.y,st.z,18,.5,1,.2,0xffc070,0xff3010);
  if(st.hp<=0){st.dead=true;st.deadT=0;sfx.tone(300,.9,{type:'sawtooth',to:60,vol:.2})}}
function boom(s){
  s.alive=false;s.g.visible=false;st.burns++;st.score+=100;k.coin(4+k.up('fire'));k.shake(1.3);k.flash('#ffd9a0',.35);sfx.boom();
  fx.burst(70,s.x,s.y+3,s.z,34,1.1,5,.6,0xfff0b0,0xff3a10,6);fire.burst(50,s.x,s.y+3,s.z,18,.8,9,2,0xffd070,0x7a1a05);
  for(let i=0;i<7;i++)ember(s.x+rand(-6,6),clamp(s.y+rand(-4,6),2,24),s.z-30-rand(0,40));
  k.banner(st.burns===1?'Airship burned!':'Boom!',1.1)}
function world(dt,t){
  const sp=st.speed;st.z-=sp*dt;fill_rows();
  mtn.position.z=st.z;
  for(const c of clouds){if(c.position.z>st.z+60){c.position.z=st.z-rand(900,1100);c.position.x=rand(-260,260)}}
  // embers
  const er=(2.6+k.up('mag')*1.3)*(1+.25*st.lvl),hr=.9*st.s;
  for(let i=0;i<NE;i++){const e=EM[i];if(!e.on){em.setMatrixAt(i,Z0);continue}
    if(e.z>st.z+20){e.on=false;continue}
    const dx=e.x-st.x,dy=e.y-st.y,dz=e.z-st.z,dd=Math.hypot(dx,dy,dz);
    if(!st.demo&&!st.dead){if(dd<er*2.6){e.x-=dx/dd*46*dt;e.y-=dy/dd*46*dt;e.z-=dz/dd*30*dt}
      if(dd<er){e.on=false;st.embers++;st.score+=5;k.coin(.34);sfx.tone(880+Math.min(st.embers%8,7)*90,.09,{type:'triangle',vol:.1});fx.burst(6,e.x,e.y,e.z,8,.4,1.6,.2,0xffe9a0,0xff7a20);continue}}
    Q.setFromEuler(E.set(t*2+i,t*3+i,0));const s=1+Math.sin(t*6+i)*.18;M.compose(V.set(e.x,e.y,e.z),Q,S.set(s,s*1.25,s));em.setMatrixAt(i,M)}
  em.instanceMatrix.needsUpdate=true;
  // ships
  st.fireOn=false;let tgt=null,best=1e9;
  for(const s of ships){if(!s.alive)continue;
    s.z-=sp*.42*dt;s.x+=Math.sin(t*.7+s.ph)*3.2*dt;s.g.position.set(s.x,s.y+Math.sin(t*1.3+s.ph)*.6,s.z);s.g.rotation.z=Math.sin(t*.9+s.ph)*.06;s.prop.rotation.z+=dt*20;
    const dz=st.z-s.z;if(dz<-25){s.alive=false;s.g.visible=false;continue}
    if(st.demo||st.dead)continue;
    if(dz>4&&dz<st.range){const lat=Math.hypot(s.x-st.x,s.y+2.5-st.y);if(lat<6+dz*.11&&dz<best){best=dz;tgt=s}}
    if(Math.hypot(s.x-st.x,s.y+3-st.y,(s.z-st.z)*.6)<4.6+hr)hurt();
    s.fireT-=dt;if(s.fireT<=0&&dz>55&&dz<240){s.fireT=rand(2.2,3.3)/k.D;const b=balls.find(b=>!b.on);
      if(b){const tt=clamp(dz/(sp*.58+32),1.1,2.6);b.on=true;b.m.visible=true;b.x=s.x;b.y=s.y-.5;b.z=s.z+4;
        b.vx=(st.x+st.vx*.25-b.x)/tt;b.vy=(st.y-b.y)/tt;b.vz=(st.z-sp*tt-b.z)/tt;sfx.tone(140,.3,{type:'square',to:50,vol:.14});fx.burst(10,b.x,b.y,b.z,8,.4,2.5,.5,0xffd070,0xff3010)}}}
  if(tgt){st.fireOn=true;const dps=(1+.3*k.up('fire'))*(1+.22*st.lvl);tgt.hp-=dps*dt;tgt.em.emissiveIntensity=1.4*(1-tgt.hp/tgt.max);
    const mx=st.x,my=st.y+.1*st.s,mz=st.z-2.3*st.s;V.set(tgt.x-mx,tgt.y+2.5-my,tgt.z-mz).normalize();
    for(let i=0;i<4;i++)fire.emit(mx,my,mz,V.x*95+rand(-7,7),V.y*95+rand(-7,7),V.z*95-sp+rand(-7,7),Math.min(.85,best/90+.12),1.4*st.s,5.5+st.s*2,0xffeeb0,0xff3408,.9);
    if(Math.random()<.5)fx.emit(tgt.x+rand(-3,3),tgt.y+rand(0,6),tgt.z+rand(-5,5),rand(-4,4),rand(4,10),0,.6,2.4,.3,0xffd070,0xff3010);
    ft-=dt;if(ft<=0){ft=.09;sfx.noise(.14,{ft:'bandpass',f:420,q:.8,vol:.11})}
    if(tgt.hp<=0)boom(tgt)}
  // cannonballs
  for(const b of balls){if(!b.on)continue;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.m.position.set(b.x,b.y,b.z);
    fx.emit(b.x,b.y,b.z,0,0,0,.35,2.2,.2,0xff8040,0x801005,.7);
    if(b.z>st.z+18||b.y<0){b.on=false;b.m.visible=false;if(b.y<0)spray.burst(10,b.x,.2,b.z,9,.6,1.5,3,0xffffff,0xffd0b0,7);continue}
    if(!st.demo&&!st.dead&&Math.hypot(b.x-st.x,b.y-st.y,b.z-st.z)<1.4+hr){b.on=false;b.m.visible=false;hurt()}}}
function pose(dt,t){
  const s=st.s;dragon.position.set(st.x,st.y,st.z);dragon.scale.setScalar(s);
  const bank=clamp(-st.vx*.028,-.8,.8),pitch=clamp(st.vy*.03,-.6,.6);
  dragon.rotation.z=damp(dragon.rotation.z,bank,8,dt);dragon.rotation.x=damp(dragon.rotation.x,pitch,8,dt);
  flap(Math.sin(t*(7.5+st.boost*.06))*(.75-Math.min(.4,st.boost*.012))-(st.vy<-6?.5:0));
  for(let i=0;i<segs.length;i++){const m=segs[i];m.position.y=Math.sin(t*5-i*.7)*.045*i-clamp(st.vy,-30,30)*.0035*i*i*.3;m.position.x=-clamp(st.vx,-40,40)*.0026*i*i*.3}
  head.rotation.y=clamp(-st.vx*.012,-.4,.4);jaw.rotation.x=st.fireOn?.45:0;scarf.rotation.y=Math.sin(t*9)*.3}
function cam(dt){
  const s=st.s,tx=st.x*(k.aspect<1?.94:.8),ty=st.y*.82+2.7+s*1.2;
  camera.position.set(damp(camera.position.x,tx,6,dt),damp(camera.position.y,ty,6,dt),st.z+10.5+s*3.8);
  camera.lookAt(st.x*.9,st.y*.92+.6,st.z-34);camera.rotation.z+=clamp(-st.vx*.003,-.12,.12)}
reset(true);
return {
  start(){reset(false);told={};k.hearts(st.hp,st.maxHp);k.banner('Fly!',1);if(k.sv.runs<=2)k.hint('Drag anywhere to fly')},
  menu(){reset(true)},
  update(dt,t){
    const inp=k.input,ed=Math.max(dt,1e-4);
    if(st.dead){st.deadT+=dt;st.speed=damp(st.speed,10,2,dt);st.y=Math.max(.3,st.y-dt*16);dragon.rotation.z+=dt*7;dragon.position.set(st.x,st.y,st.z);
      if(st.y<=.35&&!st.splash){st.splash=true;spray.burst(60,st.x,.3,st.z,16,1,2,6,0xffffff,0xffd0b0,10);sfx.noise(.6,{f:1400,to:300,vol:.3})}
      world(dt,t);cam(dt);
      if(st.deadT>1.3&&!st.sent){st.sent=true;k.end({score:st.score,par:900,title:'Splash!',line:st.lvl<2?'Tip: eat the glowing embers to grow bigger and stronger.':'Tip: dive under the stone bridges and skim the water for speed.'})}
      return}
    if(inp.down){st.tx+=inp.mx*30;st.ty+=inp.my*24}
    st.tx=clamp(st.tx+inp.ax*34*dt,-W+3,W-3);st.ty=clamp(st.ty+inp.ay*26*dt,1.1,27);
    const ox=st.x,oy=st.y;st.x=damp(st.x,st.tx,8.5,dt);st.y=damp(st.y,st.ty,8.5,dt);st.vx=(st.x-ox)/ed;st.vy=(st.y-oy)/ed;
    st.d=clamp(st.dist/5200,0,1);
    const skim=st.y<2.4*Math.max(1,st.s*.8);
    st.boost=clamp(st.boost+(Math.max(0,-st.vy)*.55-Math.max(0,st.vy)*.25+(skim?9:0)-st.boost*.22)*dt,0,34);
    st.speed=(35+30*st.d)*Math.sqrt(k.D)+st.boost;st.dist+=st.speed*dt;st.score+=st.speed*dt*.1+(skim?10*dt:0);
    k.fovAdd=damp(k.fovAdd,st.boost*.38,4,dt);
    if(skim){spray.emit(st.x+rand(-1,1),.2,st.z+rand(0,2),rand(-6,6),rand(5,11),st.speed*-.6,.55,1,3.6,0xffffff,0xffc8a8,.8);st.skimT-=dt;
      if(st.skimT<=0){st.skimT=.16;sfx.noise(.14,{ft:'highpass',f:2500,vol:.05})}if(!told.s){told.s=1;k.banner('Skimming! Speed boost',1.3)}}
    if(Math.random()<.5+st.boost*.02)fx.emit(st.x+rand(-30,30),st.y+rand(-12,14),st.z-rand(60,120),0,0,st.speed*.5,.5,.5,.5,0xfff0d0,0xff9060,.45);
    st.inv-=dt;dragon.visible=st.inv<=0||Math.floor(t*14)%2===0;
    // growth
    if(st.lvl<GROW.length-1&&st.embers>=GROW[st.lvl+1]){st.lvl++;st.range=70+st.lvl*11;k.banner('Your dragon grew!',1.5);k.flash('#ffe9a0',.35);st.score+=50;
      sfx.tone(120,.6,{type:'sawtooth',to:70,vol:.22});sfx.noise(.5,{f:700,vol:.2});fx.burst(40,st.x,st.y,st.z-2,14,.8,3,.3,0xfff0b0,0x20d0b0)}
    st.s=damp(st.s,1+.27*st.lvl,3,dt);
    // collisions
    const hr=.9*st.s;
    for(let i=0;i<NP;i++){const p=P[i];if(!p.solid)continue;const r=p.r*.8+hr;if(Math.abs(p.z-st.z)<r&&Math.abs(p.x-st.x)<r&&st.y<p.h-.4+hr*.3){hurt();break}}
    for(const b of B){if(Math.abs(b.z-st.z)<b.hz+hr&&Math.abs(b.x-st.x)<b.hx+hr&&Math.abs(b.y-st.y)<b.hy+hr*.8){hurt();break}}
    world(dt,t);pose(dt,t);cam(dt);
    if(st.note){k.banner(st.note,1.6);st.note=null}
    if(t>6)k.hint('');
    k.dbg.hp=st.hp;k.dbg.dist=Math.round(st.dist);k.dbg.lvl=st.lvl;k.dbg.burns=st.burns;k.dbg.emb=st.embers;k.dbg.ships=ships.filter(s=>s.alive).length;
    k.score(st.score);k.hearts(st.hp,st.maxHp);k.sub('Dragon size '+(st.lvl+1));
    const a=GROW[st.lvl],b=GROW[st.lvl+1];k.bar(b?(st.embers-a)/(b-a):1,b?'Embers to grow':'Full size!')},
  idle(dt,t,state){
    if(state==='over'){world(dt*.3,t);return}
    st.x=Math.sin(t*.45)*9;st.y=11+Math.sin(t*.7)*4;st.vx=Math.cos(t*.45)*4;st.vy=Math.cos(t*.7)*2.8;st.speed=34;
    world(dt,t);pose(dt,t);
    const tall=k.aspect<1;camera.position.set(st.x-7.5,st.y+2.6,st.z+(tall?13:9.5));camera.lookAt(st.x+(tall?1:9),st.y-(tall?6.5:.5),st.z-18)}};
}});
