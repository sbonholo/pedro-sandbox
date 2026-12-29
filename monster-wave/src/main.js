import {createGame,THREE,TAU,clamp,lerp,rand,damp,smooth,roughen,mat,hdr,TONE,NOISE} from '../kit.js';
const SETS=[
 {name:'Glassy morning',top:'#2f7fd8',mid:'#9fd8ff',bot:'#dff4ff',sun:'#fff4d0',deep:'#04466e',lip:'#1fc8b8',fog:'#bfe6ff',sea:'#4ab4dc'},
 {name:'Sunset swell',top:'#3b2a7a',mid:'#ff8a5c',bot:'#ffd08a',sun:'#ffd9a0',deep:'#122f66',lip:'#ff9a4a',fog:'#ffb088',sea:'#ff9c70'},
 {name:'Storm monster',top:'#0f151e',mid:'#3d5566',bot:'#6f8791',sun:'#d0e6ee',deep:'#08262c',lip:'#4fb89e',fog:'#5d7682',sea:'#6f8f96'},
 {name:'Moonlight giant',top:'#050a25',mid:'#1b2c6b',bot:'#0b1238',sun:'#cfe0ff',deep:'#06123c',lip:'#4f86ff',fog:'#18265c',sea:'#3350a0'}];
createGame({
id:'monster-wave',name:'Monster Wave',tag:'Ride a wave that never stops growing. Do flips. Escape the crash.',fov:52,fovTall:22,far:900,bloom:[.45,.6,.92],
how:['Hold to climb the wave. Let go to drop and speed up.','Fly off the top, then hold to flip.','Let go before you land so you land on your board.','Stay ahead of the white crash.'],
ups:[{id:'wax',name:'Fast wax',desc:'More speed from every drop'},{id:'heart',name:'Tough skin',desc:'One more heart',max:2,cost:150},{id:'spin',name:'Quick spin',desc:'Flip faster in the air'}],
music:{bpm:126,wave:'triangle',root:220,scale:[0,2,4,7,9,12,14,16],lead:[0,2,4,null,5,null,4,2,3,null,2,null,4,5,null,null,7,null,5,4,null,5,4,2,3,null,4,null,2,null,null,null],bass:[0,null,0,null,null,null,0,null,5,null,5,null,null,null,7,null]},
init(k){
const {scene,camera,sfx}=k,C=(h)=>new THREE.Color(h);
const sunDir=new THREE.Vector3(.8,.42,-1).normalize(),S0=SETS[0];
const sky=k.sky({top:S0.top,mid:S0.mid,bot:S0.bot,sun:sunDir,sunCol:S0.sun,sunSize:.003});
scene.fog=new THREE.FogExp2(S0.fog,.0042);
const hemi=new THREE.HemisphereLight('#ffffff','#2a6a8a',1.5);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff0d0',2.2);sun.position.set(.3,1,1.2);scene.add(sun);
const sea=k.water({deep:S0.deep,shal:S0.sea,sunCol:S0.sun,sun:sunDir,y:.03,speed:1.4});
// wave mesh
const NX=78,NU=24,U1=1.25,wg=new THREE.BufferGeometry(),wp=new Float32Array(NX*NU*3),wu=new Float32Array(NX*NU),idx=[];
for(let ix=0;ix<NX;ix++)for(let iu=0;iu<NU;iu++){wu[ix*NU+iu]=iu/(NU-1)*U1;if(ix<NX-1&&iu<NU-1){const a=ix*NU+iu,b=a+NU;idx.push(a,b,a+1,a+1,b,b+1)}}
wg.setAttribute('position',new THREE.BufferAttribute(wp,3));wg.setAttribute('aU',new THREE.BufferAttribute(wu,1));wg.setIndex(idx);
const WU={deep:{value:C(S0.deep)},lip:{value:C(S0.lip)},sunCol:{value:C(S0.sun)},fogCol:{value:scene.fog.color},cam:{value:camera.position},sunDir:{value:sunDir},t:{value:0},fogD:{value:.0042}};
const wave=new THREE.Mesh(wg,new THREE.ShaderMaterial({uniforms:WU,side:THREE.DoubleSide,
  vertexShader:'attribute float aU;varying float vU;varying vec3 vW,vN;void main(){vU=aU;vN=normal;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 deep,lip,sunCol,fogCol,cam,sunDir;uniform float t,fogD;varying float vU;varying vec3 vW,vN;'+NOISE+'void main(){float u=vU;vec3 N=normalize(vN);vec3 V=normalize(cam-vW);if(dot(N,V)<0.)N=-N;vec3 c=mix(deep*.7,deep,smoothstep(0.,.12,u));c=mix(c,mix(deep,lip,.5),smoothstep(.08,.6,u));c=mix(c,lip,smoothstep(.5,1.,u));c+=sunCol*pow(smoothstep(.62,1.05,u),3.)*.3;float s=n2(vec2(vW.x*.55,u*16.-t*2.2))*.6+n2(vec2(vW.x*1.7+3.,u*5.-t*1.1))*.4;c+=vec3(.75,.95,1.)*smoothstep(.6,.78,s)*.22*smoothstep(0.,.25,u);c*=.72+.4*max(dot(N,normalize(vec3(.3,.8,.6))),0.);float fr=pow(1.-max(dot(N,V),0.),4.);c+=fogCol*fr*.15;vec3 R=reflect(-V,N);c+=sunCol*pow(max(dot(R,sunDir),0.),50.)*1.4;float foam=smoothstep(.9,1.01,u+(n2(vec2(vW.x*.6,t*2.))-.5)*.1);c=mix(c,vec3(1.5),foam);float d=length(cam-vW);c=mix(c,fogCol,1.-exp(-fogD*fogD*d*d));gl_FragColor=vec4(c,1.);'+TONE+'}'}));
wave.frustumCulled=false;scene.add(wave);
let st={H:8,crash:-40,t:0,x:0,u:.5,camX:0};
const curl=x=>.2+.8*smooth(st.crash+16,st.crash-8,x),hgt=x=>st.H*(1+.05*Math.sin(x*.06+st.t*.7))*(1-.5*smooth(st.crash-10,st.crash-45,x));
const P=new THREE.Vector3(),P2=new THREE.Vector3();
function S(x,u,o,c=curl(x),h=hgt(x)){const uu=Math.min(u,1),s=clamp((u-.5)/.75,0,1);o.x=x;o.y=h*Math.pow(uu,1.6);o.z=h*(-1.05*uu+.9*c*s*s);
  if(u>1){const e=(u-1)/.25;o.y=h*(1-.9*c*Math.pow(e,1.5)-.05*e)}return o}
function drawWave(){const dx=2+st.H*.075,x0=Math.floor((st.camX-NX*dx/2)/dx)*dx;let j=0;
  for(let ix=0;ix<NX;ix++){const x=x0+ix*dx,c=curl(x),h=hgt(x);for(let iu=0;iu<NU;iu++){S(x,wu[ix*NU+iu],P,c,h);wp[j++]=P.x;wp[j++]=P.y;wp[j++]=P.z}}
  wg.attributes.position.needsUpdate=true;wg.computeVertexNormals()}
// surfer
const surf=new THREE.Group(),rider=new THREE.Group();scene.add(surf);surf.add(rider);
const board=new THREE.Mesh(new THREE.SphereGeometry(1,14,8),mat('#fff7e6',{flatShading:false,roughness:.35}));board.scale.set(1.55,.085,.43);surf.add(board);
const stripe=new THREE.Mesh(new THREE.BoxGeometry(2.6,.03,.12),hdr(2.2,.35,.3));stripe.position.y=.08;surf.add(stripe);
const fin=new THREE.Mesh(new THREE.ConeGeometry(.12,.34,4),mat('#ff5a4a'));fin.position.set(-1.05,-.2,0);fin.rotation.z=Math.PI;surf.add(fin);
const skin=mat('#e9b48c',{flatShading:false}),sh=mat('#ff5a4a',{flatShading:false}),tee=mat('#ffd23f',{flatShading:false});
for(const s of[-1,1]){const l=new THREE.Mesh(new THREE.CapsuleGeometry(.1,.34,3,6),skin);l.position.set(s*.38,.32,0);l.rotation.z=s*.35;rider.add(l)}
const hips=new THREE.Mesh(new THREE.CapsuleGeometry(.19,.14,3,8),sh);hips.position.y=.64;hips.rotation.z=Math.PI/2;rider.add(hips);
const chest=new THREE.Mesh(new THREE.CapsuleGeometry(.17,.3,3,8),tee);chest.position.set(.05,.98,0);chest.rotation.z=-.25;rider.add(chest);
const hd=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),skin);hd.position.set(.16,1.36,0);rider.add(hd);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.18,8,6,0,TAU,0,1.7),mat('#3a2418'));hair.position.set(.13,1.4,0);rider.add(hair);
const arms=[];for(const s of[-1,1]){const a=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.42,3,6),skin);a.position.set(.05,1.08,s*.36);a.rotation.x=s*1.2;rider.add(a);arms.push(a)}
// wake ribbon
const NT=44,tg=new THREE.BufferGeometry(),tp=new Float32Array(NT*6),tcol=new Float32Array(NT*6),ti=[];
for(let i=0;i<NT-1;i++)ti.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3);
tg.setAttribute('position',new THREE.BufferAttribute(tp,3));tg.setAttribute('color',new THREE.BufferAttribute(tcol,3));tg.setIndex(ti);
const trail=new THREE.Mesh(tg,new THREE.MeshBasicMaterial({vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,side:THREE.DoubleSide}));trail.frustumCulled=false;scene.add(trail);
let TR=[];
function drawTrail(){for(let i=0;i<NT;i++){const p=TR[Math.min(i,TR.length-1)],f=TR.length>1&&i<TR.length?(1-i/NT):0;
  if(p){S(p.x,Math.max(0,p.u-.035),P);S(p.x,Math.min(1,p.u+.035),P2)}else{P.set(0,-9,0);P2.copy(P)}
  tp.set([P.x,P.y+.05,P.z+.15,P2.x,P2.y+.05,P2.z+.15],i*6);tcol.fill(f*.9,i*6,i*6+6)}
  tg.attributes.position.needsUpdate=tg.attributes.color.needsUpdate=true}
// things on the wave
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),SC=new THREE.Vector3(),E=new THREE.Euler(),Z0=new THREE.Matrix4().makeScale(0,0,0);
const NC=80,coinM=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.5),hdr(3.4,2.3,.4),NC);coinM.frustumCulled=false;scene.add(coinM);
const CO=[];for(let i=0;i<NC;i++){CO.push({on:false,x:0,u:0,h:0});coinM.setMatrixAt(i,Z0)}let ci=0;
const coin=(x,u,h=0)=>{const c=CO[ci];c.on=true;c.x=x;c.u=u;c.h=h;ci=(ci+1)%NC};
const rocks=[],fins=[],hoops=[];
for(let i=0;i<8;i++){const m=new THREE.Mesh(roughen(new THREE.DodecahedronGeometry(1.25,0),.3,i),mat('#3a2f3a'));m.visible=false;scene.add(m);rocks.push({m,on:false,x:0,u:0})}
for(let i=0;i<4;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(.7,1.9,4),mat('#4a5560'));m.scale.z=.25;m.visible=false;scene.add(m);fins.push({m,on:false,x:0,u:.12,ph:rand(9)})}
for(let i=0;i<3;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(2.3,.16,8,28),hdr(4,.8,2.2));m.rotation.y=Math.PI/2;m.visible=false;scene.add(m);hoops.push({m,on:false,x:0,h:0})}
const spray=k.particles({max:700,additive:false,gravity:9,drag:.6}),glit=k.particles({max:200,gravity:6});
const KEYS=['top','mid','bot','sun','deep','lip','fog','sea'],cols={},SC2=SETS.map(s=>{const o={};for(const key of KEYS)o[key]=C(s[key]);return o}),WHITE=C('#ffffff');for(const key of KEYS)cols[key]=C(S0[key]);
function tint(dt,set,snap){const s=SC2[set],f=snap?1:1-Math.exp(-.9*dt);for(const key of KEYS)cols[key].lerp(s[key],f);
  sky.u.top.value.copy(cols.top);sky.u.mid.value.copy(cols.mid);sky.u.bot.value.copy(cols.bot);sky.u.sunCol.value.copy(cols.sun);scene.fog.color.copy(cols.fog);
  WU.deep.value.copy(cols.deep);WU.lip.value.copy(cols.lip);WU.sunCol.value.copy(cols.sun);sea.u.deep.value.copy(cols.deep);sea.u.shal.value.copy(cols.sea);sea.u.sunCol.value.copy(cols.sun).multiplyScalar(.55);
  hemi.color.copy(cols.mid).lerp(WHITE,.5);sun.color.copy(cols.sun)}
function reset(demo){
  const hp=k.hearts0+Math.min(2,k.up('heart'));
  st={demo,t:0,x:0,u:.5,vu:0,vx:17,air:false,jy:0,vy:0,rot:0,H:8,crash:-26,camX:5,d:0,hp,maxHp:hp,inv:0,score:0,combo:0,set:0,nextX:40,dead:false,deadT:0,sent:false,flips:0,tilt:0,warn:0,told:{}};
  for(const c of CO)c.on=false;for(const a of[rocks,fins,hoops])for(const o of a){o.on=false;o.m.visible=false}TR=[];surf.visible=true;tint(0,0,true)}
function spawn(X){
  const r=Math.random(),late=st.t>18;
  if(r<.3){const ph=rand(TAU);for(let i=0;i<8;i++)coin(X+i*2.6,.5+.34*Math.sin(i*.8+ph))}
  else if(r<.5){const o=rocks.find(o=>!o.on);if(o){o.on=true;o.m.visible=true;o.x=X+6;o.u=rand(.3,.8);const u2=o.u>.55?.25:.82;for(let i=0;i<4;i++)coin(X+2+i*2.6,u2)}}
  else if(r<.62&&late){const o=fins.find(o=>!o.on);if(o){o.on=true;o.m.visible=true;o.x=X+8;for(let i=0;i<5;i++)coin(X+2+i*2.6,.62)}}
  else if(r<.92){for(let i=0;i<3;i++)coin(X+i*2.6,.55+i*.19);const L=X+7.8,ah=3+st.H*.16;for(let i=0;i<4;i++)coin(L+2+i*2.8,1,ah*Math.sin((i+.6)/4.4*Math.PI)+1);
    if(late&&Math.random()<.6){const o=hoops.find(o=>!o.on);if(o){o.on=true;o.m.visible=true;o.x=L+8;o.h=ah+1}}}}
function hurt(){if(st.inv>0)return;st.hp--;st.inv=1.3;st.vx*=.62;st.combo=0;k.shake(.8);k.flash('#ff3b3b',.35);sfx.hit();if(st.hp<=0)die('Wipeout!')}
function die(title){if(st.dead)return;st.dead=true;st.deadT=0;st.title=title;sfx.noise(1,{f:1800,to:200,vol:.4});k.flash('#ffffff',.8);k.shake(1.2)}
function sim(dt,t){
  st.t+=dt;const inp=k.input,demo=st.demo,hold=demo?Math.sin(st.t*1.9)>-.05&&st.u<.9:inp.down;
  const d=st.d=smooth(0,170,st.t),vc=(15+11*d)*Math.sqrt(k.D);
  st.H=damp(st.H,demo?10:8+16*Math.pow(smooth(0,180,st.t),.85),.8,dt);const g=st.g=1+(st.H-8)*.035;
  const set=demo?0:st.t<34?0:st.t<78?1:st.t<128?2:3;
  if(set!==st.set){st.set=set;k.banner(SETS[set].name,2);sfx.tone(110,1,{type:'sawtooth',to:55,vol:.16})}
  tint(dt,st.set);
  if(st.dead){st.deadT+=dt;st.crash+=vc*dt;surf.visible=false;
    for(let i=0;i<8;i++){S(st.x+rand(-6,6),rand(0,1),P);spray.emit(P.x,P.y,P.z+rand(0,3),rand(-4,8),rand(2,9),rand(1,6),1.1,3,8,0xffffff,0xe8f8ff,.9)}
    if(st.deadT>1.2&&!st.sent){st.sent=true;k.end({score:st.score,par:900,title:st.title,line:st.flips<2?'Tip: fly off the top, hold to flip, and let go before you land.':'Tip: drop down the wave again and again to stay fast.'})}}
  else{
    st.crash+=vc*dt;if(st.x-st.crash>34||demo)st.crash=Math.max(st.crash,st.x-(demo?40:34));
    if(!st.air){
      st.vu=damp(st.vu,hold?1:-1.25,6,dt);
      if(st.vu<0&&st.u>.05)st.vx-=st.vu*(11+1.2*k.up('wax'))*dt;else if(st.vu>0)st.vx-=st.vu*6*dt;
      st.vx+=(vc*.9-st.vx)*.5*dt;st.u+=st.vu*dt;
      if(st.u<=.04){st.u=.04;st.vu=Math.max(st.vu,0);st.vx-=5*dt}
      if(st.u>=1){if(st.vu>.55&&!demo){st.air=true;st.jy=0;st.vy=8.5+st.vx*.22+st.H*.2;st.rot=0;st.u=1;sfx.whoosh();TR=[];
          if(!st.told.a){st.told.a=1;k.hint('Hold to flip. Let go before you land!')}}
        else{st.u=1;st.vu=Math.min(st.vu,0)}}}
    else{st.vy-=24*dt;st.jy+=st.vy*dt;if(hold)st.rot+=(7.2+.6*k.up('spin'))*dt;
      if(st.jy<=0&&st.vy<0){const ang=st.rot%TAU,off=Math.min(ang,TAU-ang),flips=Math.round(st.rot/TAU),ok=off<(k.diff==='chill'?1.25:.9);
        st.air=false;st.jy=0;st.u=.97;st.vu=-.9;st.rot=0;surf.rotation.z=0;S(st.x,.97,P);
        spray.burst(26,P.x,P.y,P.z+.5,9,.8,1.5,4,0xffffff,0xe8f8ff,5);sfx.noise(.3,{f:1600,to:500,vol:.25});
        if(ok&&flips>0){st.combo++;st.flips+=flips;const pts=Math.round(150*flips*(1+.25*(st.combo-1)));st.score+=pts;st.vx+=7+4*flips;k.coin(2*flips);
          k.banner(['','Flip!','Double flip!','Triple flip!','Mega flip!'][Math.min(flips,4)]+' +'+pts,1.2);sfx.win();k.hint('');glit.burst(30,P.x,P.y+1,P.z+1,10,.7,1.2,.2,0xfff0a0,0xff80c0,4)}
        else if(ok){st.score+=20;st.vx+=3}
        else{st.vx*=.58;st.combo=0;k.banner('Wobble! Let go sooner',1.1);k.shake(.5);sfx.tone(200,.25,{type:'square',to:90,vol:.12})}}}
    st.vx=clamp(st.vx,6,vc+21);st.x+=st.vx*dt;st.inv-=dt;
    if(!demo){st.score+=st.vx*dt*.35;if(st.x-st.crash<0)die('Swallowed by the wave!')}}
  // spawn
  if(!demo)while(st.nextX<st.x+95){spawn(st.nextX);st.nextX+=rand(22,31)-d*7}
  st.camX=damp(st.camX,st.x+5+st.vx*.1,5,dt);drawWave();WU.t.value=st.t;
  // surfer pose
  const ps=S(st.x,st.u,P);S(st.x,Math.min(st.u+.02,1.02),P2);const tl=Math.atan2(P2.y-ps.y,-(P2.z-ps.z));
  st.tilt=damp(st.tilt,st.air?.35:clamp(tl,0,1.35),8,dt);
  surf.position.set(ps.x,ps.y+st.jy+.12*g,ps.z+.1);surf.scale.setScalar(g);surf.rotation.x=st.tilt;surf.rotation.z=st.air?st.rot:damp(surf.rotation.z,clamp(st.vu*.38,-.5,.5),8,dt);
  rider.rotation.x=-st.tilt*.45;arms[0].rotation.x=-1.2+Math.sin(st.t*7)*.15-(st.air?.5:0);arms[1].rotation.x=1.2-Math.sin(st.t*7)*.15+(st.air?.5:0);
  surf.visible=!st.dead&&(st.inv<=0||Math.floor(st.t*14)%2===0);
  if(!st.air&&!st.dead){if(TR.length===0||Math.abs(TR[0].x-st.x)>.5){TR.unshift({x:st.x,u:st.u});if(TR.length>NT)TR.pop()}
    spray.emit(ps.x-1.2,ps.y+.2,ps.z+.3,-st.vx*.25+rand(-2,2),rand(2,6),rand(1,4),.5,.5,2.2,0xffffff,0xe0f6ff,.8)}
  drawTrail();
  // lip spray and crash foam
  for(let i=0;i<3;i++){const x=st.camX+rand(-50,60);S(x,rand(1,1.2),P);spray.emit(P.x,P.y,P.z,rand(-1,2),rand(2,7),rand(-7,-2),.9,st.H*.09+.6,st.H*.3+1.5,0xffffff,0xeaf8ff,.6)}
  for(let i=0;i<7;i++){const x=st.crash+rand(-34,3);S(x,rand(0,1.2),P);spray.emit(P.x,P.y+rand(0,2),P.z+rand(0,4),rand(3,11),rand(2,9),rand(1,7),1.1,st.H*.25+2,st.H*.6+5,0xffffff,0xe6f6ff,.85)}
  // items
  const hgtNow=st.H;
  for(let i=0;i<NC;i++){const c=CO[i];if(!c.on){coinM.setMatrixAt(i,Z0);continue}if(c.x<st.crash-6){c.on=false;continue}
    S(c.x,c.u,P);const y=P.y+(c.h||.7),z=P.z+(c.h?0:.55),dx=c.x-st.x;
    if(!st.dead&&Math.abs(dx)<1.7*g&&Math.abs(y-(ps.y+st.jy+.6))<1.9*g&&Math.abs(z-ps.z)<3){c.on=false;st.score+=10;k.coin(.5);sfx.tone(990+(i%5)*110,.08,{type:'triangle',vol:.1});glit.burst(5,c.x,y,z+.3,6,.4,.8,.1,0xfff0a0,0xffb020,2);continue}
    Q.setFromEuler(E.set(0,st.t*3+i,0));M.compose(V.set(c.x,y,z),Q,SC.set(g,1.3*g,g));coinM.setMatrixAt(i,M)}
  coinM.instanceMatrix.needsUpdate=true;
  for(const o of rocks){if(!o.on)continue;if(o.x<st.crash-8){o.on=false;o.m.visible=false;continue}S(o.x,o.u,P);o.m.position.set(P.x,P.y+.3,P.z+.3);o.m.scale.setScalar(g);
    if(!st.dead&&!st.air&&Math.abs(o.x-st.x)<1.6*g&&Math.abs(o.u-st.u)*hgtNow<1.8*g){hurt();k.banner('Rock!',.7)}}
  for(const o of fins){if(!o.on)continue;if(o.x<st.crash-8){o.on=false;o.m.visible=false;continue}o.x+=Math.sin(st.t*1.2+o.ph)*4*dt;S(o.x,.12,P);o.m.position.set(P.x,P.y+.5,P.z+.4);o.m.scale.set(g,g,.25*g);
    if(!st.dead&&!st.air&&st.u<.27&&Math.abs(o.x-st.x)<1.5){hurt();k.banner('Shark!',.7)}}
  for(const o of hoops){if(!o.on)continue;if(o.x<st.crash-8){o.on=false;o.m.visible=false;continue}S(o.x,1,P);o.m.position.set(P.x,P.y+o.h,P.z);o.m.rotation.x=st.t*1.5;
    if(!st.dead&&st.air&&Math.abs(o.x-st.x)<1.6&&Math.abs(st.jy-o.h)<2.5){o.on=false;o.m.visible=false;st.score+=200;st.vx+=4;k.coin(3);k.banner('Through the ring! +200',1);sfx.win();glit.burst(40,P.x,P.y+o.h,P.z,12,.8,1.4,.2,0xff80e0,0xfff0a0)}}
  // camera
  const H=st.H,q=smooth(1.35,.75,k.aspect),cx=st.camX;
  camera.position.set(lerp(cx-3,st.x-11-H*.3,q),lerp(H*.3+2.2,H*.45+3,q)+st.jy*.1,lerp(H*.95+12.5,H*.6+11,q));camera.lookAt(lerp(cx+3,st.x+4+H*.3,q),lerp(H*.55,H*.42,q)+st.jy*.2,lerp(-H*.5,-H*.5,q))}
reset(true);
return {
  start(){reset(false);k.hearts(st.hp,st.maxHp);k.banner('Surf!',1);if(k.sv.runs<=3)k.hint('Hold to climb. Let go to drop and speed up.')},
  menu(){reset(true)},
  update(dt,t){sim(dt,t);
    if(st.t>7&&!st.told.a&&!st.told.h){st.told.h=1;k.hint('')}
    const gap=clamp((st.x-st.crash)/34,0,1);st.warn-=dt;
    if(gap<.2&&st.warn<=0&&!st.dead){st.warn=2.2;k.banner('Drop down! The crash is close',1.2);sfx.tone(520,.14,{type:'square',vol:.1});sfx.tone(520,.14,{type:'square',vol:.1,at:.2})}
    k.score(st.score);k.hearts(st.hp,st.maxHp);k.sub(SETS[st.set].name+' · wave '+Math.round(st.H)+' m');
    k.bar(gap,'Ahead of the crash',gap<.2?'#ff4d4d':gap<.45?'#ffb02e':'#3ddc97');
    k.dbg.gap=+(st.x-st.crash).toFixed(1);k.dbg.hp=st.hp;k.dbg.H=+st.H.toFixed(1);k.dbg.vx=+st.vx.toFixed(1);k.dbg.fl=st.flips;k.dbg.air=st.air;k.dbg.rot=+st.rot.toFixed(2)},
  idle(dt,t,state){sim(state==='over'?dt*.4:dt,t)}};
}});
