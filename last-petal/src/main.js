import {createGame,THREE,TAU,clamp,lerp,rand,damp,smooth,roughen,mat,hdr,shadows} from '../kit.js';
const PI=Math.PI,G=-.3*PI,WU=-.98*PI,H=w=>({k:'hit',w}),F=w=>({k:'feint',w}),SH=w=>({k:'hit',w,stall:1}),VA=w=>({k:'vanish',w});
const ROSTER=[
 {name:'The Ronin',hp:1,s:1,c:['#7b2d2d','#2a2a33','#c8a86a'],gen:()=>[H(1.05)],tip:'Tap when the gold ring closes on you.'},
 {name:'The Trickster',hp:1,s:.95,c:['#2f6b4a','#1f2a2a','#e6d37a'],gen:()=>[F(.9),H(.75)],tip:'The Trickster fakes his first swing. Wait for the real one.'},
 {name:'Twin Blade',hp:2,s:1,c:['#2d4f8a','#1c2033','#9fb4d8'],gen:p=>p?[H(.9),H(.48),H(.48)]:[H(.95),H(.5)],tip:'Twin Blade swings twice in a row. Block both.'},
 {name:'The Mountain',hp:2,s:1.42,c:['#5a4a3a','#2b2420','#8a6a4a'],gen:p=>p?[SH(1.9),H(.75)]:[SH(1.9)],tip:'The Mountain holds his sword up, then swings late. Stay calm.'},
 {name:'The Shadow',hp:2,s:1,c:['#2a1f3a','#120d1c','#3a2a55'],gen:p=>p?[VA(.6),H(.5),F(.5),H(.5)]:[VA(.7),H(.55)],tip:'The Shadow vanishes, then strikes fast.'},
 {name:'The Storm Lord',hp:3,s:1.2,c:['#b8892a','#3a1a1a','#e6c04a'],gen:p=>{const b=[],n=3+p;for(let i=0;i<n;i++){const r=Math.random();b.push(i===n-1?H(.6):r<.25?F(.6):r<.4?SH(1.4):H(rand(.5,.85)))}return b},tip:'The Storm Lord mixes every trick. Watch the ring, not the sword.'}];
createGame({
id:'last-petal',name:'Last Petal',tag:'Block at the perfect moment. Then strike once.',fov:40,fovTall:30,far:400,bloom:[.75,.65,.8],shadows:true,exposure:1.15,
how:['Tap when the gold ring closes on you to block.','Block every swing, then tap again to strike.','Tapping too early leaves you open.','Every rival has a new trick.'],
ups:[{id:'calm',name:'Calm mind',desc:'A little more time to block'},{id:'heart',name:'Iron will',desc:'One more heart',max:2,cost:150},{id:'gold',name:'Honor',desc:'More coins for each win'}],
music:{bpm:66,wave:'sine',root:293.66,scale:[0,2,3,7,8,12,14,15],lead:[0,null,null,2,null,null,3,null,4,null,null,3,null,2,null,null,5,null,null,4,null,null,3,null,2,null,null,0,null,null,null,null],bass:[0,null,null,null,null,null,null,null,-4,null,null,null,null,null,null,null]},
init(k){
const {scene,camera,sfx}=k;
const moonDir=new THREE.Vector3(-.3,.36,-1).normalize();
k.sky({top:'#050920',mid:'#1c2a6a',bot:'#0a1030',sun:moonDir,sunCol:'#cfdcff',sunSize:.011,stars:1});
scene.fog=new THREE.FogExp2('#131b48',.017);
scene.add(new THREE.HemisphereLight('#7388e0','#1a1030',1.1));
const moon=new THREE.DirectionalLight('#bccdff',2.6);moon.position.set(-7,10,-9);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);
Object.assign(moon.shadow.camera,{left:-9,right:9,top:8,bottom:-4,near:1,far:40});moon.shadow.bias=-.002;scene.add(moon);
const fill=new THREE.DirectionalLight('#6f7fd0',1.1);fill.position.set(2,3,8);scene.add(fill);
k.water({deep:'#070b26',shal:'#34478f',sunCol:'#cfdcff',sun:moonDir,y:-1.3,speed:.35});
// bridge
const red=mat('#c0262d',{roughness:.6}),wood=mat('#5e3530',{roughness:.9}),dark=mat('#1d1626');
const deck=new THREE.Mesh(new THREE.BoxGeometry(30,.36,4.6),wood);deck.position.y=-.18;deck.receiveShadow=true;scene.add(deck);
for(let i=-7;i<=7;i++){const pl=new THREE.Mesh(new THREE.BoxGeometry(.04,.02,4.6),dark);pl.position.set(i*2+.9,.01,0);scene.add(pl)}
const rail=new THREE.Mesh(new THREE.BoxGeometry(30,.14,.14),red);rail.position.set(0,1.05,-2.15);scene.add(rail);
const rail2=rail.clone();rail2.position.y=.6;scene.add(rail2);
const lampM=hdr(4.5,2.2,.7);
for(let i=-6;i<=6;i++){const p=new THREE.Mesh(new THREE.BoxGeometry(.2,1.4,.2),red);p.position.set(i*2.2,.7,-2.15);p.castShadow=true;scene.add(p);
  const cap=new THREE.Mesh(new THREE.ConeGeometry(.22,.2,4),dark);cap.position.set(i*2.2,1.5,-2.15);cap.rotation.y=PI/4;scene.add(cap);
  if(i===-2||i===2){const l=new THREE.Mesh(new THREE.BoxGeometry(.36,.5,.36),lampM);l.position.set(i*2.2,1.95,-2.15);scene.add(l);
    const r=new THREE.Mesh(new THREE.ConeGeometry(.36,.22,4),dark);r.position.set(i*2.2,2.32,-2.15);r.rotation.y=PI/4;scene.add(r);
    const pl=new THREE.PointLight('#ffb060',26,13,2);pl.position.set(i*2.2,2,-1.7);scene.add(pl)}
  if(i%3===0){const s=new THREE.Mesh(new THREE.CylinderGeometry(.22,.26,2,8),wood);s.position.set(i*2.2,-1.3,-1.8);scene.add(s);const s2=s.clone();s2.position.z=1.8;scene.add(s2)}}
// torii, pagoda, hills
const tor=new THREE.Group();tor.position.set(-1.5,0,-12);scene.add(tor);
for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.34,.4,8,10),red);p.position.set(s*3.6,3,0);tor.add(p)}
const tb=new THREE.Mesh(new THREE.BoxGeometry(10.5,.55,.8),dark);tb.position.y=7.3;tor.add(tb);const tb2=new THREE.Mesh(new THREE.BoxGeometry(9.2,.4,.6),red);tb2.position.y=6.7;tor.add(tb2);
const tb3=new THREE.Mesh(new THREE.BoxGeometry(8.4,.4,.5),red);tb3.position.y=5.5;tor.add(tb3);
const pag=new THREE.Group();pag.position.set(13,-1,-34);scene.add(pag);const win=hdr(3.2,2,.7);
for(let i=0;i<5;i++){const w=7-i*1.1,b=new THREE.Mesh(new THREE.BoxGeometry(w,2.6,w),mat('#141a3e'));b.position.y=1.3+i*3.6;pag.add(b);
  const r=new THREE.Mesh(new THREE.ConeGeometry(w*1.05,1.3,4),mat('#0c1030'));r.position.y=3.2+i*3.6;r.rotation.y=PI/4;pag.add(r);
  const wn=new THREE.Mesh(new THREE.BoxGeometry(w*.5,.7,w+.05),win);wn.position.y=1.4+i*3.6;pag.add(wn)}
for(let i=0;i<9;i++){const m=new THREE.Mesh(roughen(new THREE.ConeGeometry(1,1,6,2),.2,i),mat('#0e1640'));m.scale.set(rand(20,40),rand(12,34),rand(14,24));m.position.set(-90+i*24+rand(-6,6),m.scale.y*.5-2,-rand(55,85));scene.add(m)}
// cherry trees
const bl=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),mat('#ffffff',{emissive:'#ff5fa0',emissiveIntensity:.35,roughness:1}),150);scene.add(bl);
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(),E=new THREE.Euler(),C=new THREE.Color();let bi=0;
function tree(x,z,s){const tm=mat('#2a1a22');let px=x,py=-1,ang=rand(-.3,.3);
  for(let i=0;i<4;i++){const h=2.3*s*(1-i*.12),t=new THREE.Mesh(new THREE.CylinderGeometry(.22*s*(1-i*.2),.3*s*(1-i*.2),h,6),tm);
    t.position.set(px+Math.sin(ang)*h/2,py+Math.cos(ang)*h/2,z);t.rotation.z=-ang;scene.add(t);px+=Math.sin(ang)*h;py+=Math.cos(ang)*h;ang+=rand(-.5,.5)}
  for(let i=0;i<50&&bi<150;i++){const a=rand(TAU),r=rand(.4,3.6)*s,sc=rand(.7,1.5)*s;M.compose(V.set(px+Math.cos(a)*r,py+rand(-1.2,1.6)*s-r*.2,z+Math.sin(a)*r*.7),Q.identity(),S.set(sc,sc*.75,sc));
    bl.setMatrixAt(bi,M);bl.setColorAt(bi,C.setHSL(rand(.9,.96),rand(.6,.9),rand(.72,.86)));bi++}}
tree(-9.5,-4.6,1.25);tree(10.5,-5.5,1.1);tree(-17,-10,1.4);bl.count=bi;
// petals
const NPt=210,pet=new THREE.InstancedMesh(new THREE.PlaneGeometry(.13,.085),hdr(1.9,.85,1.25,{side:THREE.DoubleSide}),NPt);pet.frustumCulled=false;scene.add(pet);
const PT=[];for(let i=0;i<NPt;i++)PT.push({x:rand(-14,14),y:rand(-1,9),z:rand(-7,5),vy:rand(.4,1.1),ph:rand(TAU),sp:rand(1,3)});
function petals(dt,t,wind){for(let i=0;i<NPt;i++){const p=PT[i];p.y-=p.vy*dt;p.x+=(wind+Math.sin(t*p.sp*.6+p.ph)*.7)*dt;if(p.y<-1.2){p.y=rand(7,9.5);p.x=rand(-15,13)}if(p.x>15)p.x=-15;
  Q.setFromEuler(E.set(t*p.sp+p.ph,p.ph,t*p.sp*.7));M.compose(V.set(p.x,p.y,p.z),Q,S.set(1,1,1));pet.setMatrixAt(i,M)}pet.instanceMatrix.needsUpdate=true}
// fighters
const blade=mat('#e6efff',{metalness:.9,roughness:.18,flatShading:false,emissive:'#9fc0ff',emissiveIntensity:.9});
function mkFighter(c,player){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const gi=mat(c[0],{flatShading:false}),hk=mat(c[1],{flatShading:false}),ht=mat(c[2],{flatShading:false}),skin=mat('#e8b995',{flatShading:false});
  const hak=new THREE.Mesh(new THREE.CylinderGeometry(.33,.62,1.05,10),hk);hak.position.y=.52;body.add(hak);
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(.38,.31,.78,10),gi);torso.position.y=1.38;body.add(torso);
  const belt=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.14,10),ht);belt.position.y=1.04;body.add(belt);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.24,12,10),skin);head.position.y=1.98;body.add(head);
  const hat=new THREE.Mesh(new THREE.ConeGeometry(.66,.32,14),ht);hat.position.y=2.2;body.add(hat);
  const eyes=new THREE.Mesh(new THREE.BoxGeometry(.3,.035,.05),hdr(player?.2:3.5,player?.2:.5,player?.3:.4));eyes.position.set(0,2,.22);body.add(eyes);
  if(player){const band=new THREE.Mesh(new THREE.BoxGeometry(.07,.07,.9),hdr(2.6,.25,.3));band.position.set(0,2.02,-.6);body.add(band);g.band=band}
  const arm=new THREE.Group();arm.position.set(0,1.62,.1);body.add(arm);
  for(const s of[-1,1]){const a=new THREE.Mesh(new THREE.CylinderGeometry(.085,.075,.72,6),gi);a.position.set(s*.2,-.3,.06);a.rotation.z=s*.52;arm.add(a)}
  const kat=new THREE.Group();kat.position.set(0,-.62,.1);arm.add(kat);
  const hilt=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.34,6),mat('#16121c'));hilt.rotation.x=PI/2;kat.add(hilt);
  const tsu=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.025,10),mat('#caa040',{metalness:.7,roughness:.3}));tsu.rotation.x=PI/2;tsu.position.z=.18;kat.add(tsu);
  const bld=new THREE.Mesh(new THREE.BoxGeometry(.022,.075,1.5),blade);bld.position.z=.95;kat.add(bld);
  shadows(g,true,false);g.rotation.y=player?PI/2:-PI/2;scene.add(g);
  return {g,body,arm,kat,gi,hk,ht,x:player?-2.6:9,arm0:G,lean:0,crouch:0,tilt:0,fall:0,fade:1,sc:1}}
const pl=mkFighter(['#f2f2f7','#27306b','#d9c48a'],true),en=mkFighter(ROSTER[0].c,false);
function place(f,dt,t,idle){f.g.position.set(f.x,(f.crouch*-.25+(idle?Math.sin(t*2+f.x)*.015:0))*f.sc,0);f.arm.rotation.x=f.arm0;f.kat.rotation.x=f.tilt;f.body.rotation.x=f.lean;
  const s=f.sc*f.fade;f.g.scale.set(s,s,s);f.g.visible=f.fade>.02}
// cue rings, slash, fx
const ringT=new THREE.Mesh(new THREE.TorusGeometry(1,.035,6,48),hdr(1.2,1.2,1.4,{transparent:true,opacity:.5}));ringT.position.set(-2.6,1.3,.4);scene.add(ringT);
const ringM=hdr(4,2.6,.5,{transparent:true,opacity:.95}),ring=new THREE.Mesh(new THREE.TorusGeometry(1,.05,6,48),ringM);ring.position.copy(ringT.position);scene.add(ring);
const slashM=hdr(3,3.4,5,{transparent:true,opacity:0,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}),slash=new THREE.Mesh(new THREE.RingGeometry(1.25,2,28,1,-1,2),slashM);slash.visible=false;scene.add(slash);
const sparks=k.particles({max:300,gravity:9}),puff=k.particles({max:300,additive:false,gravity:-.6,drag:1.4}),pburst=k.particles({max:300,additive:false,gravity:1.5,drag:1.2});
let s={},camZ=10.5;
function look(d){en.gi.color.set(d.c[0]);en.hk.color.set(d.c[1]);en.ht.color.set(d.c[2]);en.sc=d.s}
function reset(){const hp=k.hearts0+Math.min(2,k.up('heart'));
  s={n:0,loop:0,def:ROSTER[0],eHp:1,taken:0,ph:'idle',pt:0,beats:[],bi:0,bt:0,missed:false,lock:0,hp,maxHp:hp,score:0,streak:0,perf:0,slT:0,zoom:1,cx:0,note:0,w:.21};
  pl.x=-2.6;pl.arm0=G;pl.lean=0;pl.crouch=0;pl.tilt=0;pl.fall=0;pl.fade=1;en.x=9;en.fade=1;en.fall=0;en.arm0=G;en.lean=0;en.tilt=0;ring.visible=ringT.visible=false}
function nextDuel(){s.n++;s.def=ROSTER[(s.n-1)%ROSTER.length];s.loop=Math.floor((s.n-1)/ROSTER.length);s.eHp=s.def.hp;s.taken=0;look(s.def);
  en.x=9;en.fade=1;en.fall=0;en.arm0=G;en.lean=0;s.ph='intro';s.pt=0;
  k.banner('Duel '+s.n+': '+s.def.name+(s.loop?' '+'I'.repeat(Math.min(3,s.loop+1)):''),2);sfx.tone(196,.9,{type:'triangle',vol:.14});sfx.tone(293.7,.9,{type:'triangle',vol:.1,at:.12})}
function startSeq(){s.beats=s.def.gen(s.taken).map(b=>({...b,w:b.w*Math.pow(.88,s.loop)}));s.bi=0;s.bt=0;s.missed=false;s.ph='seq'}
function early(msg){s.lock=.45*clamp(k.D,.7,1.2);s.streak=0;pl.lean=-.3;k.banner(msg,.8);sfx.tone(180,.18,{type:'square',vol:.1,to:120});k.shake(.12)}
function damage(){s.hp--;s.missed=true;s.streak=0;k.flash('#ff2a3a',.5);k.shake(.7);sfx.hit();pl.x=-3.3;pl.lean=-.45;sparks.burst(16,pl.x+.6,1.6,.3,6,.5,.22,.04,0xff8080,0xff2020);
  if(s.hp<=0){s.ph='dead';s.pt=0;ring.visible=ringT.visible=false}}
function parry(perfect){
  s.streak++;if(perfect)s.perf++;s.score+=perfect?30:15;k.coin(perfect?1:.34);
  sparks.burst(perfect?46:24,-1.3,1.95,.4,perfect?11:7,.55,.26,.03,0xffffff,0xffc040,2);k.flash('#ffffff',perfect?.45:.2);k.shake(perfect?.4:.22);
  sfx.tone(perfect?2100:1700,.22,{type:'square',vol:.1,to:900});sfx.noise(.12,{ft:'highpass',f:4000,vol:.25});if(perfect){k.slowmo(.22,.22);k.banner('Perfect!',.7)}
  pl.arm0=-.62*PI;pl.tilt=.9;pl.x=-2.85;en.x=3.2;en.arm0=-1.1*PI;en.lean=-.35;s.zoom=.9}
function strike(){s.ph='strike';s.pt=0;s.hitDone=false;k.slowmo(.3,.5);sfx.whoosh();ring.visible=ringT.visible=false}
reset();en.x=2.6;look(ROSTER[5]);
return {
  start(){reset();k.hearts(s.hp,s.maxHp);nextDuel()},
  menu(){reset();en.x=2.6;look(ROSTER[5])},
  update(dt,t,rdt){
    const inp=k.input;s.pt+=dt;s.lock-=dt;s.w=(.2+.018*k.up('calm'))/k.D;
    // relax poses
    const ph=s.ph;
    if(ph!=='strike'&&ph!=='dead'){pl.x=damp(pl.x,-2.6,7,dt);pl.arm0=damp(pl.arm0,G,9,dt);pl.tilt=damp(pl.tilt,0,9,dt);pl.lean=damp(pl.lean,0,7,dt);pl.crouch=damp(pl.crouch,0,8,dt)}
    s.zoom=damp(s.zoom,1,3,dt);s.cx=damp(s.cx,0,3,dt);
    if(ph==='intro'){en.x=damp(en.x,2.6,3.2,dt);en.arm0=damp(en.arm0,G,6,dt);if(s.pt>1.9){s.ph='wait';s.pt=0;s.wait=.9;if(s.n===1||s.loop===0)k.hint(s.def.tip)}}
    else if(ph==='wait'){en.x=damp(en.x,2.6,5,dt);en.arm0=damp(en.arm0,G,7,dt);en.lean=damp(en.lean,0,6,dt);en.fade=damp(en.fade,1,8,dt);
      if(inp.justDown&&s.lock<=0)early('Too early!');if(s.pt>s.wait)startSeq()}
    else if(ph==='seq'){
      const b=s.beats[s.bi];s.bt+=dt;const p=s.bt/b.w,w=s.w;
      const pp=b.stall?(p<.3?p/.3*.6:p<.72?.6:.6+(p-.72)/.28*.4):p;
      if(b.k==='vanish'){ring.visible=ringT.visible=false;
        if(p<.5){en.fade=damp(en.fade,0,14,dt);if(Math.random()<.6)puff.emit(en.x+rand(-.5,.5),rand(.2,2.2),rand(-.4,.4),rand(-1,1),rand(0,1),0,.8,.5,1.6,0x3a2a66,0x0a0820,.7)}
        else{en.x=1.9;en.fade=damp(en.fade,1,12,dt)}
        if(p>=1){en.fade=1;s.bi++;s.bt=0;puff.burst(14,en.x,1.2,0,3,.6,.5,1.6,0x3a2a66,0x0a0820);sfx.whoosh()}}
      else{
        const feint=b.k==='feint',cut=feint&&pp>=.62;
        if(cut){en.arm0=damp(en.arm0,G,10,dt);en.lean=damp(en.lean,0,8,dt);ring.visible=false;ringT.visible=false;if(!b.done){b.done=1;sfx.tone(240,.12,{type:'triangle',vol:.08});en.x+=.25}}
        else if(pp<.85){const e=smooth(0,1,pp/.85);en.arm0=lerp(G,WU,e);en.lean=-.2*e;en.x=damp(en.x,2.6-.5*e,6,dt)}
        else{const e=(pp-.85)/.15;en.arm0=lerp(WU,-.08*PI,e*e);en.lean=lerp(-.2,.42,e);en.x=lerp(2.1,-.75,e)}
        if(!cut){ring.visible=ringT.visible=true;const sc=lerp(3.2,1,clamp(pp,0,1));ring.scale.set(sc,sc,1);ringM.color.setRGB(4,lerp(2.8,.7,smooth(.6,1,pp)),.5);ringM.opacity=clamp(pp*4,0,.95)}
        if(inp.justDown&&s.lock<=0){const d=s.bt-b.w;
          if(!feint&&d>=-w&&d<=w*.5){parry(Math.abs(d)<w*.36);s.bi++;s.bt=0;ring.visible=false}
          else early(feint?'Fooled!':'Too early!')}
        else if(!feint&&s.bt>b.w+w*.5){slashFx(-2.1,1.6,1);damage();s.bi++;s.bt=0;en.x=-.2}
        else if(feint&&p>=1){s.bi++;s.bt=0}
        if(!b.snd&&!feint&&pp>=.85){b.snd=1;sfx.noise(.16,{ft:'bandpass',f:900,to:3000,q:1.2,vol:.16})}}
      if(s.ph==='seq'&&s.bi>=s.beats.length){ring.visible=ringT.visible=false;
        if(!s.missed){s.ph='open';s.pt=0;k.banner('Strike!',1.2);sfx.tone(880,.12,{type:'triangle',vol:.14});en.lean=-.5;en.arm0=-1.15*PI}else{s.ph='wait';s.pt=0;s.wait=rand(.8,1.5)}}}
    else if(ph==='open'){en.x=damp(en.x,3.1,6,dt);en.g.position.y=0;en.lean=-.5+Math.sin(t*26)*.03;
      if(inp.justDown)strike();else if(s.pt>1.6/Math.sqrt(k.D)){k.banner('Too slow!',.8);s.ph='wait';s.pt=0;s.wait=.7}}
    else if(ph==='strike'){
      const q=s.pt;
      if(q<.1){pl.crouch=damp(pl.crouch,1,30,dt);pl.arm0=damp(pl.arm0,-.75*PI,30,dt);pl.lean=.3}
      else if(q<.2){const e=(q-.1)/.1;pl.x=lerp(-2.6,en.x-1.25,e);pl.arm0=lerp(-.75*PI,-.05*PI,e);pl.lean=.5;s.cx=1;s.zoom=.8;
        if(Math.random()<.9)sparks.emit(pl.x-.4,rand(.6,2),rand(-.2,.2),-3,0,0,.3,.3,.02,0xcfe0ff,0x4060ff,.7)}
      else if(!s.hitDone){s.hitDone=true;slashFx(en.x-.2,1.5,-1);k.flash('#ffffff',.8);k.shake(.8);k.slowmo(.12,.35);sfx.noise(.3,{ft:'highpass',f:3000,vol:.35});sfx.tone(1400,.4,{type:'sawtooth',to:300,vol:.12});
        sparks.burst(40,en.x,1.5,.3,10,.6,.25,.03,0xffffff,0x80a0ff,1);en.x+=.7;en.lean=-.7;s.eHp--;s.score+=50}
      else if(q>.75){
        if(s.eHp<=0){s.ph='fall';s.pt=0;const bonus=100+20*Math.min(s.streak,10);s.score+=bonus;k.coin(4+2*k.up('gold'));sfx.win();k.banner('Victory!',1.2);k.hint('')}
        else{s.taken++;s.ph='wait';s.pt=0;s.wait=1;k.banner('Again!',.7)}}}
    else if(ph==='fall'){en.lean=damp(en.lean,-1.5,5,dt);en.fade=s.pt>.5?damp(en.fade,0,5,dt):1;
      if(s.pt>.5&&s.pt<1.1)pburst.emit(en.x+rand(-.8,1.6),rand(.1,1.4),rand(-.4,.4),rand(-2,2),rand(1,4),rand(-1,1),1.4,.2,.12,0xffb0d0,0xff5fa0,.95);
      if(s.pt>1.7)nextDuel()}
    else if(ph==='dead'){pl.crouch=damp(pl.crouch,2.4,4,dt);pl.lean=damp(pl.lean,.9,4,dt);pl.arm0=damp(pl.arm0,-.05,4,dt);en.x=damp(en.x,2.6,3,dt);en.arm0=damp(en.arm0,G,4,dt);en.lean=damp(en.lean,0,4,dt);
      if(s.pt>1.3&&!s.sent){s.sent=true;const won=s.n-1;k.end({score:s.score,par:650,title:won?'Defeated in duel '+s.n:'Defeated',line:'Tip: '+s.def.tip})}}
    if(s.slT>0){s.slT-=rdt;slashM.opacity=clamp(s.slT/.22,0,1);slash.scale.multiplyScalar(1+rdt*3);if(s.slT<=0)slash.visible=false}
    place(pl,dt,t,ph==='wait'||ph==='intro');place(en,dt,t,ph==='wait');
    if(pl.g.band)pl.g.band.rotation.y=Math.sin(t*5)*.3;
    petals(dt,t,.9);cam(t,dt);
    k.score(s.score);k.hearts(s.hp,s.maxHp);k.sub('Duel '+s.n+(s.streak>2?' · '+s.streak+' blocks in a row':''));
    k.bar(s.ph==='intro'?1:Math.max(0,s.eHp)/s.def.hp,s.def.name,'#ff5a6a');
    k.dbg.ph=s.ph;k.dbg.n=s.n;k.dbg.hp=s.hp;k.dbg.b=s.ph==='seq'&&s.beats[s.bi]?{k:s.beats[s.bi].k,d:+(s.bt-s.beats[s.bi].w).toFixed(3),w:s.w}:null},
  idle(dt,t,state){
    if(state==='menu'){pl.x=-2.6;en.x=damp(en.x,2.6,3,dt);pl.arm0=G+Math.sin(t*1.3)*.06;en.arm0=G+Math.sin(t*1.1+2)*.06;en.fade=1;en.fall=0;pl.crouch=0;pl.lean=0}
    place(pl,dt,t,true);place(en,dt,t,true);petals(dt,t,.9);if(s.slT>0){s.slT-=dt;slashM.opacity=clamp(s.slT/.22,0,1);if(s.slT<=0)slash.visible=false}cam(t,dt)}};
function slashFx(x,y,dir){slash.visible=true;slash.position.set(x,y,.5);slash.rotation.set(0,0,dir>0?PI*.75:-.25);slash.scale.set(1.1,1.1,1);s.slT=.22;slashM.opacity=1}
function cam(t,dt){
  const a=k.aspect,z=10.8*Math.max(1,.92/Math.pow(a,.8))*(s.zoom||1);camZ=damp(camZ,z,5,dt);
  camera.position.set((s.cx||0)*.8+Math.sin(t*.2)*.35,2.2+Math.sin(t*.27)*.1,camZ);camera.lookAt((s.cx||0)*.9,a<1?1.9:1.55,0)}
}});
