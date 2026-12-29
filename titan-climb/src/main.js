import {createGame,THREE,TAU,clamp,lerp,rand,damp,smooth,roughen,mat,hdr,TONE,NOISE} from '../kit.js';
const PI=Math.PI,TIT=[
 {name:'Stone Titan',rock:'#8f887a',dark:'#55504a',glow:[.25,1.9,2.2],top:'#1b2450',mid:'#f2a65a',bot:'#f6d6a8',fog:'#e2b090',c1:'#fff2e2',c2:'#c88f7c',sun:'#ffe0b0'},
 {name:'Frost Titan',rock:'#7fa6c4',dark:'#3f607c',glow:[.5,1.3,2.6],top:'#0c2a5a',mid:'#8fd0ff',bot:'#e6f6ff',fog:'#c4e2f6',c1:'#ffffff',c2:'#9fc0dc',sun:'#ffffff'},
 {name:'Ember Titan',rock:'#4a3836',dark:'#241818',glow:[2.6,.8,.15],top:'#1a0810',mid:'#c03a1a',bot:'#ff9a4a',fog:'#8a3a20',c1:'#a04a30',c2:'#3a1a18',sun:'#ffb060'},
 {name:'Storm Titan',rock:'#665c88',dark:'#2c2644',glow:[1.7,.6,2.6],top:'#05060f',mid:'#2a2a5a',bot:'#3a4a7a',fog:'#2a2e55',c1:'#565c94',c2:'#1c1e3c',sun:'#cfd8ff'}];
const PROF=[[-14,11],[0,10.5],[8,10],[20,10.6],[34,13],[46,14],[52,13],[57,8.2],[60,6.6],[64,6.6],[67,8.6],[72,9.4],[80,9.2],[86,7.4],[90,3.2]];
const R=h=>{for(let i=1;i<PROF.length;i++)if(h<=PROF[i][0]){const a=PROF[i-1],b=PROF[i];return lerp(a[1],b[1],(h-a[0])/(b[0]-a[0]))}return 3};
const wrap=a=>{a=(a+PI)%TAU;if(a<0)a+=TAU;return a-PI};
createGame({
id:'titan-climb',name:'Titan Climb',tag:'Climb the walking giant. Hold on when it shakes. Break its glowing weak spots.',fov:56,fovTall:16,far:2400,bloom:[.6,.6,.88],
how:['Drag to climb in any direction. Arrow keys work too.','Let go and hold still when the titan shakes.','Move away from the red ring before the hand slams.','Hold still on a glowing crystal to stab it. Rest on green moss.'],
ups:[{id:'grip',name:'Strong grip',desc:'Climb longer before you tire'},{id:'heart',name:'Brave heart',desc:'One more heart',max:2,cost:150},{id:'blade',name:'Sharp blade',desc:'Stab weak spots faster'}],
music:{bpm:84,wave:'sawtooth',root:146.83,scale:[0,3,5,7,8,12,15,17],lead:[0,null,null,3,null,2,null,null,4,null,null,3,2,null,1,null,0,null,null,5,null,4,null,null,3,null,2,null,1,null,null,null],bass:[0,null,null,0,null,null,0,null,-4,null,null,-4,null,null,-5,null]},
init(k){
const {scene,camera,sfx}=k,C=h=>new THREE.Color(h);
const sunDir=new THREE.Vector3(-.6,.28,-.7).normalize(),T0=TIT[0];
const sky=k.sky({top:T0.top,mid:T0.mid,bot:T0.bot,sun:sunDir,sunCol:T0.sun,sunSize:.004});
scene.fog=new THREE.FogExp2(T0.fog,.0026);
const hemi=new THREE.HemisphereLight('#fff2e4','#5a5068',1.25);scene.add(hemi);
const sun=new THREE.DirectionalLight('#ffd8a8',2.9);sun.position.copy(sunDir).multiplyScalar(60);scene.add(sun);
const rim=new THREE.DirectionalLight('#8aa8ff',1);rim.position.set(.7,.4,.8);scene.add(rim);
const CU={t:{value:0},cam:{value:camera.position},c1:{value:C(T0.c1)},c2:{value:C(T0.c2)},fogCol:{value:scene.fog.color},fogD:{value:.0026}};
const cl=new THREE.Mesh(new THREE.PlaneGeometry(5000,5000).rotateX(-PI/2),new THREE.ShaderMaterial({uniforms:CU,
  vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'uniform float t,fogD;uniform vec3 cam,c1,c2,fogCol;varying vec3 vW;'+NOISE+'void main(){vec2 p=vW.xz*.011+vec2(0.,-t*.07);float n=n2(p)*.5+n2(p*2.3+3.)*.3+n2(p*5.1+7.)*.2;float d=length(cam-vW);vec3 c=mix(c2,c1,smoothstep(.32,.72,n));c=mix(c,fogCol,1.-exp(-fogD*fogD*d*d));gl_FragColor=vec4(c,1.);'+TONE+'}'}));
cl.position.y=-5;cl.frustumCulled=false;scene.add(cl);
const peaks=[],pkM=mat('#6a5a78'),snow=mat('#f6f6ff');
for(let i=0;i<16;i++){const g=new THREE.Group(),s=rand(34,70),h=rand(40,120);const a=new THREE.Mesh(roughen(new THREE.ConeGeometry(1,1,7,3),.18,i),pkM);a.scale.set(s,h,s);a.position.y=h/2-30;g.add(a);
  const b=new THREE.Mesh(roughen(new THREE.ConeGeometry(1,1,7,2),.14,i+3),snow);b.scale.set(s*.36,h*.34,s*.36);b.position.y=h*.835-30;g.add(b);
  g.position.set((i%2?1:-1)*rand(130,520),0,rand(-700,300));scene.add(g);peaks.push(g)}
// titan
const T=new THREE.Group();scene.add(T);
const rockM=mat(T0.rock,{roughness:.95}),darkM=mat(T0.dark,{roughness:.95}),glowM=hdr(...T0.glow),eyeM=hdr(...T0.glow);
const pts=PROF.map(p=>new THREE.Vector2(p[1],p[0]));pts.push(new THREE.Vector2(.01,91.5));
const lathe=new THREE.Mesh(roughen(new THREE.LatheGeometry(pts,18),.85),rockM);T.add(lathe);
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(),E=new THREE.Euler(),V2=new THREE.Vector3(),Z0=new THREE.Matrix4().makeScale(0,0,0);
const NSl=240,slab=new THREE.InstancedMesh(roughen(new THREE.BoxGeometry(1,1,1,2,2,1),.09),darkM,NSl);
for(let i=0;i<NSl;i++){const h=rand(-4,86),th=rand(TAU),r=R(h)-.25;Q.setFromEuler(E.set(rand(-.2,.2),th,rand(-.35,.35)));M.compose(V.set(Math.sin(th)*r,h,Math.cos(th)*r),Q,S.set(rand(1.8,5),rand(.9,3),rand(.6,1.15)));slab.setMatrixAt(i,M)}
T.add(slab);
const NRu=40,rune=new THREE.InstancedMesh(new THREE.BoxGeometry(.16,1,.16),glowM,NRu);
for(let i=0;i<NRu;i++){const h=rand(2,84),th=rand(TAU),r=R(h)+.25;Q.setFromEuler(E.set(0,th,rand(-.6,.6)));M.compose(V.set(Math.sin(th)*r,h,Math.cos(th)*r),Q,S.set(1,rand(1.5,5),1));rune.setMatrixAt(i,M)}
T.add(rune);
const eyes=[];for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(1.15,12,8),eyeM);e.position.set(s*3.3,75.5,R(75.5)*.9);e.scale.set(1.2,.7,1);T.add(e);eyes.push(e)}
const brow=new THREE.Mesh(roughen(new THREE.BoxGeometry(10,1.8,2.4,3,1,1),.2),darkM);brow.position.set(0,78,R(78)*.93);T.add(brow);
const jaw=new THREE.Mesh(roughen(new THREE.BoxGeometry(8.5,3.2,3.4,3,2,1),.2),darkM);jaw.position.set(0,68.6,R(68.6)*.9);T.add(jaw);
for(let i=0;i<8;i++){const c=new THREE.Mesh(roughen(new THREE.ConeGeometry(1.5,6.5,5,2),.2,i),darkM);const a=i/8*TAU;c.position.set(Math.sin(a)*6.4,88,Math.cos(a)*6.4);c.rotation.set(Math.cos(a)*.3,0,-Math.sin(a)*.3);T.add(c)}
const mkHand=()=>{const g=new THREE.Group(),p=new THREE.Mesh(roughen(new THREE.BoxGeometry(10,12,3.4,3,3,1),.4),rockM);g.add(p);for(let i=0;i<4;i++){const f=new THREE.Mesh(roughen(new THREE.BoxGeometry(2,6,2.6,1,2,1),.3,i),darkM);f.position.set(-3.9+i*2.6,8.6,0);g.add(f)}
  const th=new THREE.Mesh(roughen(new THREE.BoxGeometry(2.4,5,2.6,1,2,1),.3,7),darkM);th.position.set(6.2,1,0);th.rotation.z=-.5;g.add(th);const gem=new THREE.Mesh(new THREE.OctahedronGeometry(1.5),glowM);gem.position.z=1.9;g.add(gem);T.add(g);return g};
const fists=[mkHand(),mkHand()],hand=mkHand();
hand.visible=false;
const ringM=hdr(5,.4,.3,{transparent:true,opacity:.9}),swatRing=new THREE.Mesh(new THREE.TorusGeometry(6,.28,6,40),ringM);swatRing.visible=false;T.add(swatRing);
const crys=[];for(let i=0;i<4;i++){const g=new THREE.Group(),c=new THREE.Mesh(new THREE.OctahedronGeometry(1.35),glowM);c.scale.set(1,1.9,1);g.add(c);
  const halo=new THREE.Mesh(new THREE.TorusGeometry(2.4,.05,6,32),glowM);g.add(halo);T.add(g);crys.push({g,c,halo,th:0,h:0,hp:3,on:true})}
const chargeR=new THREE.Mesh(new THREE.TorusGeometry(1,.05,6,36),hdr(1.8,1.8,1.8));chargeR.visible=false;T.add(chargeR);
const NM=16,mossM=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,6),mat('#4fbf5a',{emissive:'#2a8a3a',emissiveIntensity:.6,flatShading:false}),NM);T.add(mossM);let moss=[];
const bould=[];for(let i=0;i<5;i++){const m=new THREE.Mesh(roughen(new THREE.DodecahedronGeometry(1.6,0),.4,i),darkM);m.visible=false;T.add(m);bould.push({m,on:false,th:0,h:0,sp:0})}
// hero
const hero=new THREE.Group();T.add(hero);const hb=new THREE.Group();hero.add(hb);
const tun=new THREE.Mesh(new THREE.CapsuleGeometry(.3,.5,3,8),mat('#2f6fd8',{flatShading:false}));tun.position.y=.1;hb.add(tun);
const hh=new THREE.Mesh(new THREE.SphereGeometry(.26,10,8),mat('#f0c9a0',{flatShading:false}));hh.position.y=.78;hb.add(hh);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.28,8,6,0,TAU,0,1.8),mat('#3a2a1e'));hair.position.set(0,.82,.04);hb.add(hair);
const cape=new THREE.Mesh(new THREE.BoxGeometry(.62,.95,.06),mat('#e3262c',{emissive:'#c01018',emissiveIntensity:.45,flatShading:false}));cape.position.set(0,.05,.36);cape.rotation.x=.18;hb.add(cape);
const limbs=[];for(const s of[-1,1]){const a=new THREE.Group();a.position.set(s*.3,.45,-.05);const am=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.5,3,6),mat('#f0c9a0',{flatShading:false}));am.position.y=.32;a.add(am);hb.add(a);
  const l=new THREE.Group();l.position.set(s*.16,-.35,-.05);const lm=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.45,3,6),mat('#3a3a4a',{flatShading:false}));lm.position.y=-.3;l.add(lm);hb.add(l);limbs.push({a,l,s})}
const sword=new THREE.Mesh(new THREE.BoxGeometry(.07,1.3,.03),mat('#e6efff',{metalness:.9,roughness:.2,emissive:'#9fc0ff',emissiveIntensity:1}));sword.position.set(.15,.2,.44);sword.rotation.z=.5;hb.add(sword);
hero.scale.setScalar(1.5);
const arrow=new THREE.Group(),arM=new THREE.Mesh(new THREE.ConeGeometry(.42,1.2,4),hdr(4,4,1));arrow.add(arM);T.add(arrow);
const fx=k.particles({max:500,gravity:9}),dust=k.particles({max:400,additive:false,gravity:5,drag:.8});
const cols={},KEYS=['top','mid','bot','fog','c1','c2','sun','rock','dark'],TC=TIT.map(t=>{const o={};for(const key of KEYS)o[key]=C(t[key]);return o});for(const key of KEYS)cols[key]=C(T0[key]);
let st={ti:0,th:0,h:4,thc:0,t:0};
const surf=(th,h,out,off=.75)=>{const r=R(h)+off;return out.set(Math.sin(th)*r,h,Math.cos(th)*r)};
function tint(dt,snap){const p=TC[st.ti%4],f=snap?1:1-Math.exp(-1.2*dt);for(const key of KEYS)cols[key].lerp(p[key],f);
  sky.u.top.value.copy(cols.top);sky.u.mid.value.copy(cols.mid);sky.u.bot.value.copy(cols.bot);sky.u.sunCol.value.copy(cols.sun);scene.fog.color.copy(cols.fog);CU.c1.value.copy(cols.c1);CU.c2.value.copy(cols.c2);
  rockM.color.copy(cols.rock);darkM.color.copy(cols.dark);sun.color.copy(cols.sun);const g=TIT[st.ti%4].glow;glowM.color.setRGB(g[0],g[1],g[2])}
function rebuild(){
  let th=rand(TAU);const sg=Math.random()<.5?1:-1,hp=k.diff==='chill'?2:3;
  const sp=[[rand(12,17),th],[rand(30,37),th+PI+rand(-.6,.6)],[rand(46,52),th+sg*rand(1.5,2.5)],[rand(79,83),rand(-.5,.5)]];
  crys.forEach((c,i)=>{c.h=sp[i][0];c.th=sp[i][1];c.hp=hp;c.on=true;c.g.visible=true;surf(c.th,c.h,c.g.position,.9);c.g.rotation.set(0,c.th,0)});
  moss=[];for(let i=0;i<NM;i++){const c=crys[i%4],near=i<8;moss.push(near?{th:c.th+(i<4?-1:1)*rand(.35,.6)*(13/R(c.h)),h:clamp(c.h-rand(3,8)*(i<4?1:-.6),3,84)}:{th:rand(TAU),h:8+((i-8)/8)*74+rand(-3,3)})}
  moss.forEach((m,i)=>{Q.setFromEuler(E.set(0,m.th,0));M.compose(surf(m.th,m.h,V,.2),Q,S.set(2.9,1.5,.7));mossM.setMatrixAt(i,M)});mossM.instanceMatrix.needsUpdate=true;
  st.th=crys[0].th+2;st.h=3;st.maxH=3;st.thc=st.th;st.ci=0;st.charge=0;st.hz=null;st.hzT=5;st.fall=0;st.stam=st.stamMax;T.position.y=0;hand.visible=swatRing.visible=false;for(const b of bould){b.on=false;b.m.visible=false}}
function reset(demo){const hp=k.hearts0+Math.min(2,k.up('heart'));
  st={demo,ti:0,t:0,th:0,h:3,thc:0,hp,maxHp:hp,inv:0,score:0,mode:'climb',mt:0,stamMax:100+18*k.up('grip'),stam:100,tired:false,rage:0,shk:0,told:{},t0:0,onMoss:false,cdist:99};
  rebuild();tint(0,true);hero.visible=true}
function hurt(drop,msg){if(st.inv>0||st.mode!=='climb'||st.demo)return;st.hp--;st.inv=1.8;st.fall=drop;st.charge=0;k.shake(.9);k.flash('#ff3b3b',.4);sfx.hit();if(msg)k.banner(msg,.9);
  if(st.hp<=0){st.mode='lost';st.mt=0;st.fall=200}}
function roar(){sfx.tone(70,1.1,{type:'sawtooth',to:38,vol:.3});sfx.noise(1,{f:300,vol:.3})}
function step(dt,t){
  st.t+=dt;st.mt+=dt;const inp=k.input,demo=st.demo,D=k.D,sD=Math.sqrt(D);
  let mx=clamp(inp.jx+inp.ax,-1,1),my=clamp(inp.jy+inp.ay,-1,1);
  if(demo){mx=Math.sin(st.t*.5)*.7;my=.6+Math.sin(st.t*.9)*.3;if(st.h>80)st.h=6}
  let mag=Math.hypot(mx,my);if(mag>1){mx/=mag;my/=mag;mag=1}
  const climb=st.mode==='climb',moving=climb&&mag>.25&&st.fall<=0;
  st.inv-=dt;st.rage=Math.max(0,st.rage-dt);
  if(st.fall>0){const d=30*dt;st.h-=d;st.fall-=d;if(st.h<=2&&st.mode==='climb'){st.h=2;st.fall=0}if(st.fall<=0&&st.mode==='climb')sfx.tone(300,.1,{type:'triangle',vol:.1})}
  // moss + stamina
  st.onMoss=false;for(const m of moss)if(Math.abs(wrap(m.th-st.th))*R(st.h)<2.9&&Math.abs(m.h-st.h)<1.9){st.onMoss=true;break}
  if(climb&&!demo){
    if(moving){const sp=(st.tired?2.2:7.6)*mag;st.th+=mx/mag*sp/R(st.h)*dt;st.h=clamp(st.h+my/mag*sp*dt,2,86.5);if(st.h>st.maxH){st.score+=(st.h-st.maxH)*3;st.maxH=st.h}st.stam-=(st.onMoss?2:8.5)*dt}
    else st.stam+=(st.onMoss?55:9)*dt;
    st.stam=clamp(st.stam,0,st.stamMax);if(st.stam<=0&&!st.tired){st.tired=true;k.banner('Too tired! Rest',1)}if(st.tired&&st.stam>25)st.tired=false;
    if(st.onMoss&&!st.told.m&&st.stam<st.stamMax-5){st.told.m=1;k.banner('Resting on moss',1)}}
  else if(demo){st.th+=mx*5/R(st.h)*dt;st.h+=my*4*dt}
  // hazards
  if(climb&&!demo){
    const z=st.hz;
    if(!z){st.hzT-=dt;if(st.hzT<=0&&st.fall<=0){const r=Math.random(),sw=st.ti>0||st.ci>0;
        if(r<.42){st.hz={k:'shake',ph:0,t:0,mv:0};k.banner('It shakes! Stop moving!',1.3);roar()}
        else if(r<.75||!sw){st.hz={k:'rocks',t:0};const n=2+(st.ti>0?1:0);for(let i=0;i<n;i++){const b=bould.find(b=>!b.on);if(b){b.on=true;b.m.visible=true;b.th=st.th+(i===0?0:rand(-.5,.5)*(12/R(st.h)));b.h=Math.min(89,st.h+30+i*7);b.sp=19*sD}}
          k.banner('Rocks falling!',1.1);sfx.noise(.8,{f:400,vol:.3})}
        else{st.hz={k:'swat',t:0,th:st.th,h:st.h};swatRing.visible=true;surf(st.th,st.h,swatRing.position,.35);swatRing.rotation.set(0,st.th,0);k.banner('Hand coming! Move!',1.2);sfx.tone(440,.3,{type:'square',vol:.12});sfx.tone(440,.3,{type:'square',vol:.12,at:.4})}}}
    else{z.t+=dt;
      if(z.k==='shake'){const warn=1.25/sD;if(z.t<warn)st.shk=damp(st.shk,.25,6,dt);else{st.shk=damp(st.shk,1,10,dt);k.shake(.22);
          if(moving)z.mv+=dt;if(!st.onMoss)st.stam-=15*dt;
          if(z.mv>(k.diff==='chill'?.45:.16)){hurt(15,'Thrown off!');st.hz=null;st.hzT=rand(4.5,7)/D}
          else if(st.stam<=0&&!st.onMoss){hurt(12,'Lost your grip!');st.hz=null;st.hzT=rand(4.5,7)/D}
          else if(z.t>warn+1.6){st.hz=null;st.hzT=rand(4.5,7)/D;st.score+=30;k.banner('Held on!',.7)}}}
      else if(z.k==='rocks'){if(!bould.some(b=>b.on)){st.hz=null;st.hzT=rand(3.5,6)/D}}
      else if(z.k==='swat'){const w=1.55/sD,p=z.t/w;ringM.opacity=.55+.4*Math.sin(z.t*18);swatRing.scale.setScalar(1+.06*Math.sin(z.t*18));
        hand.visible=p>.55;surf(z.th,z.h,V,.3+Math.max(0,1-p)*70);hand.position.copy(V);hand.rotation.set(0,z.th,0);
        if(p>=1&&!z.hit){z.hit=true;k.shake(1.1);sfx.boom();surf(z.th,z.h,V,1);dust.burst(40,V.x,V.y,V.z,14,1,2,6,0xd8d0c8,0x8a8078,3);
          if(Math.hypot(wrap(z.th-st.th)*R(st.h),z.h-st.h)<6.3)hurt(12,'Squashed!');else{st.score+=40;k.banner('Dodged!',.7)}}
        if(z.hit){surf(z.th,z.h,V,.3+(z.t-w)*40);hand.position.copy(V);if(z.t>w+.9){st.hz=null;st.hzT=rand(4,6.5)/D;hand.visible=swatRing.visible=false}else if(z.t>w+.15)swatRing.visible=false}}}}
  if(!st.hz||st.hz.k!=='shake')st.shk=damp(st.shk,st.rage>0?.8:0,6,dt);
  // boulders
  for(const b of bould){if(!b.on)continue;b.h-=b.sp*dt;surf(b.th,b.h,b.m.position,1.3);b.m.rotation.x+=dt*7;b.m.rotation.z+=dt*4;
    if(Math.random()<.5)dust.emit(b.m.position.x,b.h+1,b.m.position.z,rand(-1,1),rand(1,3),rand(-1,1),.7,1,3,0xd8d0c8,0x8a8078,.6);
    if(b.h<-6){b.on=false;b.m.visible=false;continue}
    if(climb&&st.fall<=0&&Math.abs(wrap(b.th-st.th))*R(st.h)<2&&Math.abs(b.h-st.h)<1.9){hurt(9,'Ouch! Rock');b.on=false;b.m.visible=false}}
  // weak spot
  const c=crys[st.ci];chargeR.visible=false;
  if(c&&climb){const dth=wrap(c.th-st.th),dx=dth*R(st.h),dh=c.h-st.h,dist=Math.hypot(dx,dh);st.cdist=dist;
    const pulse=1+.18*Math.sin(st.t*5);c.c.scale.set(pulse,1.9*pulse,pulse);c.c.rotation.y=st.t*1.5;c.halo.scale.setScalar(1+.25*Math.sin(st.t*3));
    arrow.visible=dist>6&&st.fall<=0&&!demo;if(arrow.visible){const a=Math.atan2(dh,dx);surf(st.th,st.h,arrow.position,1.1);arrow.rotation.set(0,st.th,0);arM.position.set(Math.cos(a)*2.6,Math.sin(a)*2.6,0);arM.rotation.z=a-PI/2}
    if(!demo&&dist<2.8&&!moving&&st.fall<=0&&(!st.hz||st.hz.k!=='shake'||st.hz.t<1.25/sD)){
      st.charge+=dt/(1.15-.13*k.up('blade'));chargeR.visible=true;chargeR.position.copy(c.g.position);chargeR.rotation.set(0,c.th,0);chargeR.scale.setScalar(3.4-2.4*st.charge);
      if(!st.told.c){st.told.c=1;k.banner('Hold still to stab!',1.2)}
      if(st.charge>=1){st.charge=0;c.hp--;st.score+=60;st.rage=.9;k.shake(.8);k.flash('#ffffff',.3);k.slowmo(.25,.18);roar();sfx.tone(1500,.3,{type:'square',to:400,vol:.12});
        const g=TIT[st.ti%4].glow,col=C(0).setRGB(g[0]/2.6,g[1]/2.6,g[2]/2.6).getHex();fx.burst(50,c.g.position.x,c.g.position.y,c.g.position.z,14,.9,1.2,.2,0xffffff,col,3);
        if(c.hp<=0){c.on=false;c.g.visible=false;st.ci++;st.score+=200;k.coin(4);sfx.win();
          if(st.ci>=4){st.mode='down';st.mt=0;st.hz=null;hand.visible=swatRing.visible=false;const bonus=1000+Math.max(0,Math.round(600-(st.t-st.t0)*3));st.score+=bonus;k.coin(10);k.banner(TIT[st.ti%4].name+' falls! +'+bonus,2.6);k.slowmo(.35,1.2)}
          else k.banner('Weak spot '+st.ci+' of 4 broken!',1.6)}
        else k.banner(c.hp===1?'One more stab!':'Again!',.8)}}
    else st.charge=Math.max(0,st.charge-dt*1.5)}
  else arrow.visible=false;
  // modes
  if(st.mode==='down'){T.position.y-=dt*(1.5+st.mt*5);st.shk=.6;k.shake(.25);if(Math.random()<.7){surf(rand(TAU),rand(0,88),V,1);dust.emit(V.x,V.y+T.position.y,V.z,rand(-3,3),rand(2,8),rand(-3,3),1.4,2,7,0xd8d0c8,0x8a8078,.7)}
    eyes.forEach(e=>e.scale.multiplyScalar(1-dt*1.4));
    if(st.mt>3.6){st.ti++;st.t0=st.t;st.hp=Math.min(st.maxHp,st.hp+1);st.mode='climb';rebuild();eyes.forEach(e=>e.scale.set(1.2,.7,1));k.flash('#ffffff',1);roar();k.banner(TIT[st.ti%4].name+' awakens!',2.2)}}
  else if(st.mode==='lost'){if(st.mt>1.5&&!st.sent){st.sent=true;k.end({score:st.score,par:1100,title:'You fell into the clouds',line:st.ci<1&&st.ti<1?'Tip: follow the yellow arrow to the glowing crystal, then hold still on it.':'Tip: when the titan roars, let go and hold still until it stops.'})}}
  // titan motion
  const sh=st.shk;T.rotation.z=Math.sin(st.t*.8)*.022+Math.sin(st.t*37)*.014*sh;T.rotation.x=Math.sin(st.t*1.6)*.008+Math.sin(st.t*31)*.01*sh;
  T.position.x=Math.sin(st.t*41)*.3*sh;if(st.mode!=='down')T.position.y=Math.sin(st.t*1.6)*.7;
  fists.forEach((f,i)=>{const a=st.thc+PI+(i?1:-1)*1.15+Math.sin(st.t*.3+i)*.2;f.position.set(Math.sin(a)*40,clamp(st.h+10,24,70)+Math.sin(st.t*.9+i*2)*3,Math.cos(a)*40);f.rotation.set(Math.sin(st.t*.7+i)*.2,a,Math.sin(st.t*.5+i)*.2);f.visible=!(i===0&&hand.visible)});
  if(st.mode!=='down'){const es=1+sh*.5+.08*Math.sin(st.t*3);eyes.forEach(e=>e.scale.set(1.2*es,.7*es,es))}
  const eg=TIT[st.ti%4].glow,er=st.hz&&st.hz.k!=='rocks'?1:0;eyeM.color.setRGB(lerp(eg[0],5,er*sh),lerp(eg[1],.5,er*sh),lerp(eg[2],.4,er*sh));
  CU.t.value=st.t;for(const p of peaks){p.position.z+=dt*5;if(p.position.z>320)p.position.z-=1020}
  tint(dt);
  // hero pose
  surf(st.th,st.h,hero.position);hero.rotation.set(0,st.th,0);hero.visible=st.inv<=0||Math.floor(st.t*14)%2===0||st.mode!=='climb';
  const cy=st.t*11;limbs.forEach(o=>{const ph=moving||demo?Math.sin(cy)*o.s:0;o.a.rotation.x=-.5+ph*.55;o.a.rotation.z=-o.s*.35;o.l.rotation.x=.3-ph*.5});
  hb.rotation.z=st.fall>0?st.t*9:damp(hb.rotation.z,moving?-mx*.35:0,10,dt);hb.position.z=st.fall>0?1.2:0;cape.rotation.x=.18+Math.sin(st.t*6)*.1+(st.fall>0?.9:0);
  // camera
  st.thc+=wrap(st.th-st.thc)*(1-Math.exp(-4*dt));const tall=k.aspect<1,dist=R(st.h)+(tall?23:16.5),ty=T.position.y;
  camera.position.set(Math.sin(st.thc)*dist,st.h+4.5+ty,Math.cos(st.thc)*dist);hero.getWorldPosition(V2);camera.lookAt(V2.x*.82,V2.y+(tall?4.5:2.4),V2.z*.82)}
k.dbg.tp=()=>{const c=crys[st.ci];if(c){st.th=c.th;st.h=c.h;st.inv=9;st.hz=null;st.hzT=99}};
reset(true);
return {
  start(){reset(false);k.hearts(st.hp,st.maxHp);k.banner(TIT[0].name,1.8);k.hint('Drag to climb. Follow the yellow arrow.')},
  menu(){reset(true)},
  update(dt,t){step(dt,t);if(st.t>9&&!st.told.h){st.told.h=1;k.hint('')}
    k.score(st.score);k.hearts(st.hp,st.maxHp);k.sub(TIT[st.ti%4].name+(st.ti>3?' II':'')+' · weak spot '+Math.min(st.ci+1,4)+' of 4');
    const f=st.stam/st.stamMax;k.bar(f,st.onMoss?'Resting':st.tired?'Tired':'Grip',st.tired||f<.25?'#ff4d4d':st.onMoss?'#3ddc97':'#5ef2ff');
    k.dbg.h=+st.h.toFixed(1);k.dbg.hp=st.hp;k.dbg.ci=st.ci;k.dbg.ti=st.ti;k.dbg.cd=+st.cdist.toFixed(1);k.dbg.hz=st.hz?st.hz.k:null;k.dbg.mode=st.mode;k.dbg.stam=Math.round(st.stam)},
  idle(dt,t,state){if(state==='over'){st.mt+=dt;return}step(dt,t)}};
}});
