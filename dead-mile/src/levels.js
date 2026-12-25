// The five chapters of the story: what each place looks like, where the walkers wait, and what you have to do.
// K is the building kit from world.js. Each step is one thing to do: pick (pick up), hold (hold E), goto, kill, time.
import * as THREE from 'three';
const PI=Math.PI;
const dyn=(K,geo,mat,col,x,y,z)=>{const n=geo.attributes.position.count,c=new Float32Array(n*3),k=new THREE.Color(col);for(let i=0;i<n;i++){c[i*3]=k.r;c[i*3+1]=k.g;c[i*3+2]=k.b}geo.setAttribute('color',new THREE.BufferAttribute(c,3));const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;K.root.add(m);return m};
const KINDS=['sedan','sedan','pickup','van','sedan'];

export const CHAPTERS=[
// ------------------------------------------------------------------ 1
{name:'The Yard',mile:0,card:'Reyes & Daughter Towing. 2:10 in the morning. The radio has been strange all night.',
 build(K,L){const M=K.M,r=K.rnd;L.W=[-26,26];L.Z=[-2,100];K.ground(M.gravel,-60,-40,60,62);K.ground(M.dirt,-60,62,60,140);K.road(0,60,100,8);
  K.fence(-22,2,22,2);K.fence(-22,2,-22,60);K.fence(22,2,22,60);K.fence(-22,60,-3.2,60);K.fence(3.2,60,22,60);
  const gc=K.solid(0,60,3.2,.12,0,2.4,{thin:1,nonav:1}),leaves=[-1,1].map(s=>{const g=new THREE.Group();g.position.set(s*3.2,0,60);const geo=new THREE.PlaneGeometry(3.2,2.3);geo.attributes.uv.array.forEach((v,i,a)=>a[i]=v*6);const p=dyn(K,geo,M.chain,'#b8bcbc',-s*1.6,1.2,0);g.add(p);const b=dyn(K,new THREE.BoxGeometry(3.2,.07,.07),M.steel,'#6a6f6e',-s*1.6,2.35,0);g.add(b);K.root.add(g);g.userData.s=s;return g});
  L.acts.gate=()=>{gc.off=true;leaves.forEach(g=>g.rotation.y=g.userData.s*-1.9)};
  K.building(-15.5,9,9,4.6,3.2,{mat:M.siding,col:'#b9b4a4',face:'E',sign:'REYES & DAUGHTER TOWING',wallRGB:[150,146,132],floors:1,cols:3,lit:1,roof:'gable',rh:.9,along:'x'});
  K.lamp(-9.5,5);K.lamp(18,7,{flick:1,side:-1});K.lamp(-19,36,{on:0});K.lamp(6.5,57,{side:-1});K.lamp(16,44,{flick:1,side:-1,col:'#dfe6ff',int:60});
  K.car(5,12,0,'tow','#b07d10',{beacon:1});
  for(const x of[-16.5,-10.5])for(let z=21;z<52;z+=6.6)K.car(x+(r()-.5)*.6,z,(r()-.5)*.3+(r()<.5?PI:0),KINDS[r()*5|0],null,{burnt:r()<.3});
  for(const x of[12,17.5])for(let z=19;z<40;z+=6.6)K.car(x+(r()-.5)*.6,z,(r()-.5)*.3+(r()<.5?PI:0),KINDS[r()*5|0],null,{burnt:r()<.3});
  K.car(-16.5,27.6,.1,'sedan',null,{y:1.42,tilt:.07,solid:0,burnt:1});K.car(17.5,25.6,3.2,'sedan',null,{y:1.42,tilt:-.06,solid:0});
  K.container(-3,36,PI/2);K.container(3.5,45,.12);K.container(-5,51,PI/2);K.container(-3,38.4,PI/2+.03);
  K.building(15.5,53,9,7,3.6,{mat:M.planks,col:'#7a6a58',face:'W',sign:'PARTS',wallRGB:[110,96,80],floors:1,cols:2,roof:'gable',along:'x',rh:1.6});
  K.fire(-5.5,25);K.tires(8.4,24);K.tires(9.3,24.6,6);K.tires(-20,14,5);K.crate(9.6,49.4,.9);K.crate(-12.4,13,1);K.barrel(-11,13.4);K.barrel(20,50,'#6a3a2a');K.dumpster(-20,6.5,PI/2);
  K.sign(0,84,PI,'ROUTE 9 NORTH\nSIGNAL HILL 40',{w:3,h:1.1,y:3.2});K.stain(-11,26.4);K.stain(10,46);K.tufts('grass',-26,62,26,100,500,.5,(x)=>Math.abs(x)<4.6);K.tufts('grass',-22,2,22,60,260,.35,(x,z)=>Math.abs(x)<7);
  for(let i=0;i<26;i++){const x=(r()<.5?-1:1)*(8+r()*17),z=64+r()*34;K.tree(x,z,.9+r()*.5,r()<.5)}
  K.pick('pistol',5,10.4,{id:'pistol',story:1,y:1.22});K.pick('ammo',-12.6,11.6,{n:12});K.pick('ammo',11.4,50.2,{n:12});K.pick('med',-6.6,26.2);K.pick('battery',10.2,52,{id:'battery',story:1,y:.2});K.pick('ammo',-4.4,43,{n:8});
  K.z('walker',-12.6,27.4,'eat',{tag:'first',s:1,ry:2.6});K.z('walker',9.6,45.4,'sleep',{s:2,wake:5,ry:1});K.z('widow',19.4,41,'idle',{s:2,ry:-1.6});K.z('walker',-13.5,44,'wander',{s:2});K.z('walker',-1,55,'wander',{s:2});
  for(let i=0;i<6;i++)K.z(i%3==2?'widow':'walker',-2.4+i%3*2.4,66+(i/3|0)*4+r()*2,'chase',{wave:'gate',tag:'gate',delay:i*.7});
  return{spawn:[0,6.5,0],truck:[5,12],mood:{top:'#05070d',hor:'#151d2b',glow:'#6a7c9c',sunDir:[-.45,.7,.5],fog:'#0d1219',dens:.026,sun:'#8fa6d0',sunI:.6,amb:'#3a4864',ambI:.55,stars:1},
   steps:[{t:'pick',id:'pistol',text:'Get your pistol from the lockbox on your truck',at:[5,10.4],say:[['MARA','Dad? Dad, are you there? Something is wrong with people. We locked the doors at the station.'],['JONAH','Mara. Stay inside. I am coming to get you.'],['MARA','Signal Hill. Forty miles. Please hurry.']]},
    {t:'kill',tag:'first',text:'Something is crouched by the wrecks. Put it down. Aim for the head',say:[['JONAH','That is Dale, from the night shift. That was Dale.']]},
    {t:'pick',id:'battery',text:'The truck is dead. Find a battery in the parts shed',at:[10.2,52],say:[['JONAH','Come on... The battery is flat. There is a spare in the parts shed.']]},
    {t:'hold',at:[5,15.7],sec:5,text:'Fit the battery in the truck',label:'Fit the battery',wave:'gate',say:[['JONAH','Got it. Back to the truck.']]},
    {t:'hold',at:[2.2,58.6],sec:2.5,text:'Open the gate',label:'Open the gate',done:'gate',say:[['JONAH','They heard the engine. They are all at the gate.'],['JONAH','There is no other way out.']]},
    {t:'kill',tag:'gate',text:'Clear the gate'},
    {t:'hold',at:[3.5,12.6],sec:1.2,text:'Get in the truck',label:'Drive',end:1,say:[['MARA','Dad, the radio is all we have. Keep talking to me.'],['JONAH','Forty miles, kiddo. Count them down with me.']]}]}}},
// ------------------------------------------------------------------ 2
{name:'Pell Crossing',mile:9,card:'Mile 9. The tank is dry and the town of Pell Crossing is very, very quiet.',
 build(K,L){const M=K.M,r=K.rnd;L.W=[-30,30];L.Z=[-2,140];K.ground(M.dirt,-70,-40,70,180);K.road(0,-2,140,10,{walk:3});
  const B=(x,z,w,d,h,sign,o={})=>K.building(x,z,w,d,h,{face:x<0?'E':'W',sign,wallRGB:o.rgb||[92,58,48],col:o.col,mat:o.mat,lit:o.lit,awning:o.aw,...o});
  B(-14,15,12,14,7,'BANK OF PELL',{rgb:[120,116,106],col:'#b4b0a4',mat:M.conc});K.ground(M.asphalt,-28,25,-8,53,.03);B(-25.5,39,5,17,3.6,'GAS · MILE 9',{mat:M.siding,col:'#b8b29c',rgb:[150,144,124],floors:1,lit:1});
  for(const[x,z]of[[-20,33],[-12,33],[-20,45],[-12,45]])K.cyl(M.steel,x,0,z,.14,4.6,{col:'#b9b9b0',seg:8});K.box(M.steel,-16,4.6,39,11,.45,15,{s:0,col:'#a03a2a'});K.box(M.steel,-16,0,36,.7,1.5,.5,{col:'#b8b8b0'});K.box(M.steel,-16,0,42,.7,1.5,.5,{col:'#b8b8b0'});K.light(-16,4.3,39,'#dfe8ff',70,18,{flick:1,glow:1.2});
  B(-14,61,12,14,6.5,'LAUNDRY · BARBER',{aw:'#3a5a4a'});B(-14,75,12,13,5.5,'PELL PHARMACY',{rgb:[128,124,112],col:'#b0aa9a',aw:'#7a2a2a'});B(-13,98,10,19,7,'KOZAK HARDWARE',{aw:'#2a3a5a'});B(-14,116,12,15,6,'DRY GOODS');
  B(14,14,12,12,6,'HALVORSEN FEED & SEED',{rgb:[104,92,70],col:'#a89878'});B(14,28,12,14,9,'PELL CROSSING HOTEL',{floors:3,lit:1});B(14,43,12,14,8,'THE ORPHEUM',{rgb:[70,56,66],col:'#7a6474',aw:'#7a1a1a'});B(14,59.5,12,15,4.6,'MILE 9 DINER',{mat:M.siding,col:'#c8c4b0',rgb:[160,156,140],floors:1,lit:1,aw:'#a03a2a'});
  B(14,81.5,12,15,6,'POST OFFICE',{rgb:[120,116,106],col:'#aaa698',mat:M.conc});B(14,97.5,12,15,7,'FIRE HOUSE');B(14,113.5,12,15,6.5,'COUNTY LIBRARY',{rgb:[110,104,92],col:'#a09684'});B(14,131,12,16,6,'');B(-14,133,12,15,6,'');
  K.wall(-30,54,-20,54);K.wall(-20,82,-20,54);K.wall(20,52,30,52);K.wall(20,76,30,76);K.wall(-30,110,-18,110);
  K.car(0,127,PI/2,'bus','#b89a1a');K.car(-6.6,125.2,.5,'sedan');K.car(-2,123.4,2.2,'pickup',null,{burnt:1});K.car(3.6,123.8,-.5,'sedan');K.barricade(6.6,121.6,.2);K.barricade(-4,119,-.1);K.cone(1,118);K.cone(2.4,118.4);
  K.car(2,5,0,'tow','#b07d10',{beacon:1});K.car(-2.6,22,.12);K.car(2.7,36,3.2);K.car(-3,50,-.3,'pickup');K.car(3.1,61,.22,'van');K.car(-2.3,91,3,'sedan',null,{burnt:1});K.car(2.9,105,.4);K.car(-3.4,108,2.9,'van');K.car(2.5,77,3.3,'sedan','#7a1a14',{lights:1,blink:'alarm'});
  K.car(-23,40,1.4,'pickup');K.dumpster(23,70.4,0);K.dumpster(-24,86,PI/2);K.crate(26,56,1);K.crate(27.2,56.4,.8);K.crate(-26,104,1.1);K.barrel(22,58);K.barrel(-21,96,'#6a3a2a');K.tires(-27,98,4);K.fire(-24.5,92);
  K.lamp(-6.6,12);K.lamp(6.6,30,{side:-1,flick:1});K.lamp(-6.6,56,{on:0});K.lamp(6.6,73,{side:-1});K.lamp(-6.6,95,{flick:1});K.lamp(6.6,116,{side:-1,on:0});K.light(25,60.5,62,'#ffb35a',30,12,{flick:2,glow:.9}).y=2.6;
  for(let z=8;z<130;z+=24){K.pole(-8.6,z);K.pole(8.6,z+12)}K.sign(-6.4,4,PI,'PELL CROSSING\nPOP. 2,140',{w:2.6,h:1.1,y:2.6});for(const[x,z]of[[-3,31],[4,47],[-15,41],[1,69],[24,64],[-23,101],[0,112]])K.stain(x,z,1.8);
  K.tufts('grass',-30,-2,30,140,500,.4,(x,z)=>Math.abs(x)<21&&!(x<-8&&z>54&&z<110&&z>82&&z<89));
  K.pick('fuel',-14.4,44.2,{id:'fuelA',story:1});K.pick('fuel',25.4,60,{id:'fuelB',story:1});K.pick('fuel',-24,100.5,{id:'fuelC',story:1});K.pick('ammo',-22.6,36,{n:12});K.pick('med',6.9,58.5);K.pick('ammo',26.4,72.6,{n:12});K.pick('ammo',-6.8,88,{n:8});K.pick('med',-26.4,106);K.pick('ammo',6.8,20,{n:8});
  K.z('walker',-3,31,'wander');K.z('widow',6.6,44,'idle',{ry:PI/2});K.z('walker',-14,40,'eat',{ry:.4});K.z('walker',-19.5,47,'idle');K.z('walker',-17.6,36.8,'sleep',{wake:4.5});
  K.z('walker',0,62,'wander',{s:2});K.z('walker',-4,69,'idle',{s:2});K.z('walker',23.6,71,'sleep',{s:2,wake:4.5});K.z('widow',26,62.6,'eat',{s:2,ry:2});K.z('runner',27.4,74,'idle',{s:2,ry:PI});
  for(let i=0;i<8;i++)K.z(i%3==1?'widow':'walker',7.2+r()*.6,133+i*.9,'chase',{wave:'alarm',delay:1+i*1.1});for(let i=0;i<3;i++)K.z(i==2?'runner':'walker',-27+r(),84+r()*3,'chase',{wave:'alarm',delay:4+i*2});
  K.z('walker',-24,96,'idle',{s:3});K.z('walker',-27,103,'wander',{s:3});K.z('widow',-22,105,'eat',{s:3,ry:1});
  for(let i=0;i<6;i++)K.z(i%3==1?'widow':'walker',7.2+r()*.6,133+i*.9,'chase',{wave:'fuel',delay:i*1.4});for(let i=0;i<2;i++)K.z('runner',27,70+i*3,'chase',{wave:'fuel',delay:5+i*4});
  L.alarm={x:2.5,z:77,on:0};L.acts.alarm=()=>{L.alarm.on=1;L.alarm.t=26;L.blink.forEach(b=>{if(b.name=='alarm')b.on=1})};L.blink.forEach(b=>{if(b.name=='alarm')b.on=0});
  return{spawn:[-1.4,3.5,0],truck:[2,5],mood:{top:'#2c343d',hor:'#5d666f',glow:'#a39a8a',sunDir:[.5,.3,.6],fog:'#4f5860',dens:.036,sun:'#d9d2c2',sunI:1.5,amb:'#93a0b0',ambI:1.5,tree:'#20262c'},
   steps:[{t:'goto',at:[0,22],r:7,text:'Walk into Pell Crossing',say:[['JONAH','Mile nine and the tank is dry. Mara, I have to find fuel.'],['MARA','We can hear them outside the door, Dad.']]},
    {t:'pick',id:'fuelA',at:[-14.4,44.2],text:'Find fuel. Check the gas station'},
    {t:'pick',id:'fuelB',at:[25.4,60],text:'More fuel: the lot behind the diner',doneAct:'alarm',doneWave:'alarm',say:[['JONAH','One can. The truck drinks three.']]},
    {t:'pick',id:'fuelC',at:[-24,100.5],text:'One more can: behind Kozak Hardware',say:[['ADA','You, by the red car! This is Ada. I am on the pharmacy roof. That alarm is calling every one of them.'],['ADA','Go down the alley by the hardware store. Do not stop.']]},
    {t:'hold',at:[.3,4.6],sec:6,text:'Pour the fuel into the truck',label:'Pour the fuel',wave:'fuel',say:[['JONAH','Three cans. Ada, come down, I can take you.'],['ADA','My husband is still down there, walking. I am staying. Listen: the bridge at Blackwater is raised.']]},
    {t:'hold',at:[.3,5.8],sec:1.2,text:'Get in the truck',label:'Drive',end:1,say:[['ADA','Old Halvorsen has the bridge key. His farm is at mile twenty-one. Go.']]}]}}},
// ------------------------------------------------------------------ 3
{name:'Halvorsen Farm',mile:21,card:'Mile 21. The sun is going down behind the corn. The bridge key is somewhere in that barn.',
 build(K,L){const M=K.M,r=K.rnd;L.W=[-36,36];L.Z=[-2,112];K.ground(M.dirt,-80,-40,80,160);K.ground(M.gravel,-2.6,-2,2.6,62,.02);K.ground(M.gravel,-23,60,25,106,.025);
  const lane=(x,z)=>Math.abs(x)<3.4;K.tufts('corn',-34,7,-3.2,57,1500,2.5);K.tufts('corn',3.2,7,34,57,1500,2.5);K.tufts('grass',-36,58,36,112,600,.45,(x,z)=>x>-23&&x<25&&z<106);K.tufts('grass',-3,0,3,60,90,.3,(x)=>Math.abs(x)<1.6);
  K.fence(-3.2,-1,-3.2,6.5,'wood');K.fence(3.2,-1,3.2,6.5,'wood');K.fence(-23,60,-4,60,'wood');K.fence(4,60,25,60,'wood');
  K.building(-15.5,80,10,9,6,{mat:M.siding,col:'#c9c6b8',face:'E',wallRGB:[170,166,150],floors:2,cols:3,roof:'gable',rh:2.8,along:'z',roofCol:'#3a3430'});K.box(M.planks,-9.4,0,80,2.2,.28,8,{s:0,col:'#8a7a66'});K.box(M.planks,-9.4,3,80,2.4,.12,8.4,{s:0,col:'#5a4e44'});for(const z of[76.2,83.8])K.box(M.planks,-8.5,0,z,.14,3,.14,{col:'#c9c6b8'});
  K.building(17.5,86,12,16,7,{mat:M.planks,col:'#7a2a20',face:'W',wallRGB:[112,40,30],floors:2,cols:3,door:1,roof:'gable',rh:3.8,roofCol:'#3a3632',sign:'HALVORSEN'});
  K.cyl(M.steel,28,0,71,3,12,{col:'#8a8c88',seg:18});K.cyl(M.steel,28,12,71,3,1.6,{col:'#6a6c68',seg:18,rt:.3,s:0});
  for(const[dx,dz]of[[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]])K.box(M.steel,-4+dx,0,100+dz,.12,9,.12,{s:0,col:'#5a5c58'});K.circle(-4,100,1.2,9);
  {const g=new THREE.Group();for(let i=0;i<10;i++){const b=dyn(K,new THREE.PlaneGeometry(.35,1.5),M.flat,'#8a8c88',0,0,0);b.material=M.flat.clone();b.material.side=THREE.DoubleSide;b.position.set(Math.cos(i/10*6.283)*.95,Math.sin(i/10*6.283)*.95,0);b.rotation.set(0,.4,i/10*6.283+PI/2);g.add(b)}g.position.set(-4,9.2,99.2);g.userData.w=1.4;K.root.add(g);L.spin.push(g)}
  K.box(M.paint,5,.55,68,1.3,1.1,2.9,{col:'#2f5a2a',ry:.3});K.box(M.paint,4.75,1.6,67.3,1.1,1.1,1.2,{col:'#2a2f2a',ry:.3,s:0});K.cyl(M.rubber,5.9,0,67.4,.7,.5,{rz:PI/2,s:0});K.solid(5,68,1.1,1.7,.3,2.4);
  K.hay(-4.4,66,.3);K.hay(-5.8,67.6,1.2);K.hay(9,97,.8);K.hay(10.7,96,2);K.hay(-18,96,0);K.box(M.steel,8,0,78,1.2,.9,.75,{col:'#6a2a1a'});K.fire(2,85);K.crate(10,79.4,.9);K.barrel(10.6,92);K.pole(-22,62);K.pole(24,62);
  const fl=[K.flood(11.3,6,80),K.flood(11.3,6,92),K.flood(-10.3,5.2,80),K.flood(-4,8.4,99.2)];L.gen={x:8,z:78,on:0};L.acts.power=()=>{fl.forEach(l=>l.on=1);L.gen.on=1};
  K.car(0,3,0,'tow','#b07d10',{beacon:1});K.sign(3.6,9,PI,'HALVORSEN\nSWEET CORN',{w:2.2,h:1,y:2.2,bg:'#6a5a2a'});K.stain(-2,72,2);K.stain(12,70);
  K.pick('shotgun',-9.2,78.4,{id:'shotgun',story:1,y:.5});K.pick('shells',-9.3,82,{n:8,y:.5});K.pick('shells',12.4,92,{n:8});K.pick('shells',1,96,{n:6});K.pick('med',-8.8,76.4,{y:.5});K.pick('ammo',6,90,{n:12});K.pick('med',13,78);K.pick('key',10.6,86,{id:'key',story:1,step:6,y:.25});K.pick('ammo',-1.8,30,{n:8});
  K.z('widow',-5.4,18,'idle',{ry:PI/2,wake:5});K.z('widow',6,31,'idle',{ry:-PI/2,wake:5});K.z('widow',-7,45,'idle',{ry:PI/2,wake:5});K.z('walker',4.6,24,'crawl',{wake:7});K.z('walker',0,50,'wander');K.z('walker',-2,72,'eat',{ry:1});K.z('walker',12,70,'idle');
  const fld=(n,wave,xs)=>{for(let i=0;i<n;i++){const s=xs[i%xs.length];K.z(i%4==3?'widow':i%7==5?'runner':'walker',s[0]+(r()-.5)*4,s[1]+(r()-.5)*4,'chase',{wave,tag:wave,delay:i*1.3})}};
  fld(8,'w1',[[-12,52],[10,50],[-6,46],[16,54]]);fld(11,'w2',[[-33,70],[33,78],[-32,92],[34,96],[-30,62]]);fld(9,'w3',[[-14,54],[14,54],[33,100],[-33,100]]);K.z('brute',32,104,'chase',{wave:'w3',tag:'w3',delay:6,hp:520});
  return{spawn:[2,7.5,0],truck:[0,3],mood:{top:'#141a2e',hor:'#b8562a',glow:'#ff9a4a',sunDir:[-.75,.13,.3],fog:'#3a2a26',dens:.021,sun:'#ff9a5a',sunI:1.5,amb:'#4a4a66',ambI:.8,stars:.3,gnd:'#2a1a12',tree:'#120c0c'},
   steps:[{t:'goto',at:[0,61],r:6,text:'Follow the lane to the farm',say:[['ADA','Jonah, can you hear me? Halvorsen kept the bridge key on a nail inside his barn door.'],['JONAH','The corn is moving. There is no wind.']]},
    {t:'hold',at:[8,76.6],sec:4,text:'Start the generator',label:'Start the generator',done:'power',say:[['JONAH','Barn is chained from the inside. I need light to see what I am doing.']]},
    {t:'pick',id:'shotgun',at:[-9.2,78.4],text:'Take the shotgun from the porch',say:[['ADA','Lights? Oh no. Jonah, every one of them in that field can see the yard now.']]},
    {t:'kill',tag:'w1',wave:'w1',text:'Hold the farmyard'},{t:'kill',tag:'w2',wave:'w2',text:'More are coming out of the fields',say:[['JONAH','They just keep walking out of the corn.']]},
    {t:'kill',tag:'w3',wave:'w3',text:'Something big is coming',say:[['ADA','Jonah. The big one. That is Halvorsen.']]},
    {t:'pick',id:'key',at:[10.6,86],text:'Take the bridge key from the barn door',say:[['JONAH','Quiet. It is quiet. Key is right here on the nail.']]},
    {t:'hold',at:[1.5,3.4],sec:1.2,text:'Get back to the truck',label:'Drive',end:1,say:[['MARA','Dad, are you still there? The little ones are scared. I told them you are close.'],['JONAH','Thirteen miles to the bridge. I am close.']]}]}}},
// ------------------------------------------------------------------ 4
{name:'Blackwater Bridge',mile:34,card:'Mile 34. Blackwater Bridge is jammed from end to end, and a storm is on top of it.',
 build(K,L){const M=K.M,r=K.rnd;L.W=[-7.7,7.7];L.Z=[-2,172];K.ground(M.dirt,-80,-60,80,22);K.ground(M.dirt,-80,146,80,230);K.box(M.conc,0,-.7,84,16,.7,124,{s:0});K.road(0,-2,172,10);
  dyn(K,new THREE.PlaneGeometry(600,600).rotateX(-PI/2),new THREE.MeshStandardMaterial({color:'#05080c',roughness:.15,metalness:.6,vertexColors:true}),'#fff',0,-13,84);
  for(let z=22;z<=146.5;z+=12.4){for(const s of[-1,1]){K.box(M.steel,s*7.5,0,z,.42,8.4,.42,{col:'#33423f',s:0});if(z<146){const g=new THREE.BoxGeometry(.26,.26,14.9);K.put(g,M.steel,s*7.5,4.2,z+6.2,0,'#33423f',((z/12.4|0)%2?1:-1)*.595)}}K.box(M.steel,0,8.2,z,15.4,.36,.36,{s:0,col:'#33423f'})}
  for(const s of[-1,1]){K.box(M.steel,s*7.5,8.2,84,.42,.42,124.4,{s:0,col:'#33423f'});K.box(M.steel,s*7.3,0,84,.12,1.15,124,{s:0,col:'#4a5a56'});K.box(M.conc,s*7.4,0,10,.5,.9,24,{s:0,col:'#8a8a84'});K.box(M.conc,s*7.4,0,159,.5,.9,26,{s:0,col:'#8a8a84'})}
  for(let i=0;i<5;i++)K.light((i%2?-1:1)*6.9,6.4,34+i*24.8,'#ffb35a',70,22,{flick:i%2?1:0,glow:1.4});
  const lanes=[-4.9,-1.65,1.65,4.9];for(let z=30;z<130;z+=6.6){const free=((z/19.8)|0)%4;for(let l=0;l<4;l++){if(l==free||Math.abs(z-84)<5&&l>1||Math.abs(z-58)<4&&l==0||z>122)continue;if(r()<.68)K.car(lanes[l]+(r()-.5)*.5,z+(r()-.5)*1.4,(r()-.5)*.24+(r()<.2?PI:0),KINDS[r()*5|0],null,{burnt:r()<.12,lights:r()<.07})}}
  K.car(-4.9,58,.06,'pickup','#3a4a32');K.car(0,8,0,'tow','#b07d10',{beacon:1});
  K.building(5.9,84,2.7,3.2,2.8,{mat:M.conc,col:'#8a8f8a',front:0});K.sign(4.5,84,-PI/2,'BRIDGE\nCONTROL',{w:1.6,h:.8,y:2.1,post:0,bg:'#b8a21a',fg:'#111'});K.light(4.3,2.5,84,'#c8ffd8',26,9,{glow:.7});
  const gc=K.solid(0,136,7.7,.25,0,4,{nonav:1}),bars=[-1,1].map(s=>{const g=new THREE.Group();g.position.set(s*3.85,0,136);for(let i=0;i<9;i++)g.add(dyn(K,new THREE.BoxGeometry(.12,3.6,.12),M.steel,'#5a2a1a',-3.6+i*.9,1.8,0));for(const y of[.4,1.8,3.5])g.add(dyn(K,new THREE.BoxGeometry(7.6,.16,.16),M.steel,'#5a2a1a',0,y,0));K.root.add(g);g.userData.s=s;return g});
  L.dyn.gate={bars,open:0};L.acts.gate=()=>{gc.off=true;L.dyn.gate.open=1};K.sign(0,136,PI,'BRIDGE CLOSED',{w:4,h:.9,y:4.4,post:0,bg:'#8a1a14'});
  for(let i=0;i<40;i++){const s=r()<.5?-1:1,z=r()<.5?-40+r()*58:150+r()*60;K.tree(s*(10+r()*40),z,1+r()*.5,r()<.6?2:1)}K.tufts('grass',-30,-2,30,22,200,.45,(x)=>Math.abs(x)<5.2);K.tufts('grass',-30,146,30,172,200,.45,(x)=>Math.abs(x)<5.2);
  K.pick('rifle',-3.3,56.4,{id:'rifle',story:1});K.pick('rounds',-3.5,59.6,{n:10});K.pick('rounds',4.2,86.6,{n:10});K.pick('shells',1.6,40,{n:8});K.pick('ammo',-1.6,72,{n:12});K.pick('med',3.2,80.6);K.pick('med',-6.4,112);K.pick('shells',6.4,104,{n:8});K.pick('ammo',6.6,26,{n:12});K.pick('rounds',-6.4,128,{n:5});
  K.z('walker',-3.2,36,'crawl',{wake:6});K.z('walker',3,52,'crawl',{wake:6});K.z('walker',0,70,'crawl',{wake:6});K.z('walker',1.6,45,'sleep',{wake:4});K.z('widow',-1.6,64,'sleep',{wake:4});K.z('walker',4.6,61,'idle');K.z('walker',-6,76,'idle');K.z('widow',-2,110,'eat',{s:2});K.z('walker',1.5,100,'wander',{s:2});K.z('walker',5.6,116,'idle',{s:2});K.z('walker',-4,124,'wander',{s:2});
  for(let i=0;i<10;i++)K.z(i%5==4?'runner':i%3==1?'widow':'walker',lanes[i%4]+r(),30-(i/4|0)*5-r()*3,'chase',{wave:'winch',delay:1+i*1.2});
  K.z('brute',0,152,'chase',{wave:'warden',tag:'warden',hp:1150,size:1.2,delay:1.5,boss:1});for(let i=0;i<4;i++)K.z('walker',-4.5+i*3,156+r()*4,'chase',{wave:'warden',tag:'warden',delay:3+i});
  return{spawn:[-2.2,12,0],truck:[0,8],mood:{top:'#04060a',hor:'#121821',glow:'#2a3340',sunDir:[.3,.8,-.4],fog:'#0c1117',dens:.028,sun:'#6f86b0',sunI:.34,amb:'#303c52',ambI:.6,rain:1,storm:1},
   steps:[{t:'goto',at:[0,31],r:6,text:'Cross Blackwater Bridge on foot',say:[['ADA','The key works a winch in the control booth, halfway across. It pulls the gate at the far end.'],['JONAH','Nothing is driving through this. On foot, then.']]},
    {t:'pick',id:'rifle',at:[-3.3,56.4],text:'A hunter left his truck here. Take the rifle'},
    {t:'goto',at:[3.6,84],r:2.6,text:'Reach the control booth',say:[['JONAH','Check under the cars. Check under every car.']]},
    {t:'hold',at:[4,84],sec:8,text:'Hold the winch until the gate is up',label:'Turn the winch',wave:'winch',done:'gate',say:[['JONAH','It is loud. It is so loud.']]},
    {t:'kill',tag:'warden',wave:'warden',text:'Stop the Warden',boss:'THE WARDEN',say:[['ADA','Jonah, the bridge keeper. He never left his post. He is still at the gate.']]},
    {t:'goto',at:[0,160],r:6,text:'Get off the bridge',end:1,say:[['JONAH','Mara. I am across the river. There is a county car here with the keys in it.'],['MARA','Six miles, Dad. I can see the road from the window.']]}]}}},
// ------------------------------------------------------------------ 5
{name:'Signal Hill',mile:40,card:'Mile 40. Signal Hill, just before sunrise. The station is at the top of the road.',
 build(K,L){const M=K.M,r=K.rnd;L.W=[-34,34];L.Z=[-2,118];K.ground(M.dirt,-80,-40,80,170);K.road(0,-2,76,7,{lines:0});K.ground(M.gravel,-24,74,24,114,.025);
  for(let i=0;i<230;i++){const x=(r()-.5)*68,z=-2+r()*74;if(Math.abs(x)<5)continue;K.tree(x,z,.9+r()*.7,r()<.72?(Math.abs(x)<18?1:2):(Math.abs(x)<18?0:2))}for(let i=0;i<40;i++){const s=r()<.5?-1:1;K.tree(s*(26+r()*7),76+r()*40,1+r()*.6,2)}
  K.tufts('grass',-34,-2,34,118,1100,.5,(x,z)=>Math.abs(x)<3.8&&z<76||(Math.abs(x)<24&&z>74&&z<114));
  K.fence(-24,74,-4,74);K.fence(4,74,24,74);K.fence(-24,74,-24,114);K.fence(24,74,24,114);K.fence(-24,114,24,114);
  K.building(0,104,16,9,4.2,{mat:M.conc,col:'#9a9c96',face:'S',sign:'KSGH 98.3 · SIGNAL HILL',wallRGB:[150,152,146],floors:1,cols:5,door:2,lit:1});
  for(const[dx,dz]of[[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]])K.box(M.steel,16.5+dx,0,106+dz,.14,34,.14,{s:0,col:'#8a2a20'});for(let y=3;y<34;y+=3)for(const[a,b,w,d]of[[0,-.9,1.9,.08],[0,.9,1.9,.08],[-.9,0,.08,1.9],[.9,0,.08,1.9]])K.box(M.steel,16.5+a,y,106+b,w,.08,d,{s:0,col:'#b8b8b0'});K.circle(16.5,106,1.4,30);
  for(const y of[34.3,17]){const m=dyn(K,new THREE.SphereGeometry(.22,8,6),new THREE.MeshBasicMaterial({color:'#ff2a1a'}),'#fff',16.5,y,106);m.castShadow=false;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:K.T.glow,color:'#ff2a1a',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));s.scale.setScalar(5);m.add(s);L.blink.push({mesh:m,rate:.5,ph:y>20?0:.5,duty:.5})}
  K.building(-17,86,5,4,3,{mat:M.rust,col:'#6a6a60',front:0,roof:'gable',rh:.8,along:'z'});K.box(M.steel,-13.6,0,86,1.2,.9,.75,{col:'#6a2a1a'});
  K.cyl(M.steel,-22,0,77,.1,7,{col:'#555',seg:6});K.cyl(M.steel,22,0,77,.1,7,{col:'#555',seg:6});const fl=[K.flood(-6,4.5,99.2),K.flood(6,4.5,99.2),K.flood(-22,7,77.2),K.flood(22,7,77.2)];L.gen={x:-13.6,z:86,on:0};L.siren={on:0};L.acts.power=()=>{fl.forEach(l=>l.on=1);L.gen.on=1;L.siren.on=1};L.acts.quiet=()=>{L.siren.on=0};
  K.car(9,85,.5,'van','#b89a1a');K.car(-7,92,2.6,'sedan');K.car(.6,3,0,'sedan','#8d8d86');K.box(M.dirt,-4.6,0,97,3.2,.9,.8,{col:'#8a7a5a'});K.box(M.dirt,4.6,0,97,3.2,.9,.8,{col:'#8a7a5a'});K.barricade(-2.4,80,.3);K.barricade(3,79,-.2);K.crate(-9,97.6,1);K.barrel(11,98);K.fire(-11,80);K.fire(12,92);
  K.sign(4.2,20,PI,'SIGNAL HILL\nRADIO STATION 1/4 MI',{w:2.8,h:1,y:2.4});K.stain(-2,57,2);K.stain(4,88);
  K.pick('rounds',2.4,30,{n:10});K.pick('ammo',-2.6,52,{n:12});K.pick('med',2.6,68);K.pick('shells',-5,95.6,{n:12});K.pick('shells',6,95.6,{n:12});K.pick('rounds',-10,96,{n:10});K.pick('ammo',10.6,96.6,{n:24});K.pick('med',-3,95.6);K.pick('med',8,88.5);K.pick('shells',-14,90,{n:8});K.pick('rounds',13,100,{n:10});
  K.z('runner',-8,22,'idle',{wake:9});K.z('runner',9,36,'idle',{wake:9});K.z('walker',0,42,'wander');K.z('runner',-7.5,50,'idle',{wake:9});K.z('walker',-3,57,'eat',{ry:.5});K.z('runner',8,62,'idle',{wake:9});K.z('walker',2,68,'wander');K.z('walker',-10,90,'idle');K.z('walker',6,92,'wander');K.z('widow',12,80,'idle');K.z('widow',-20,100,'eat');
  const pts=[[-22,60],[22,60],[0,56],[-30,80],[30,84],[-30,104],[30,104],[-10,62],[12,64]];
  return{spawn:[-1.6,6,0],truck:[.6,3],mood:{top:'#22304a',hor:'#d88a5a',glow:'#ffc48a',sunDir:[.4,.14,.9],fog:'#5a4a48',dens:.019,sun:'#ffb07a',sunI:1.7,amb:'#5a6480',ambI:.95,stars:.15,gnd:'#2a2018',tree:'#17100f'},
   steps:[{t:'goto',at:[0,77],r:5,text:'Climb Signal Hill to the radio station',say:[['MARA','Dad, I can see headlights on the hill road! Is that you?'],['JONAH','That is me. Open the door, Mara.'],['MARA','We cannot. The power went out and the lock is electric. There is a generator in the tin shed.']]},
    {t:'hold',at:[-12.4,86],sec:5,text:'Start the station generator',label:'Start the generator',done:'power',say:[['JONAH','The fast ones are in the trees. Keep moving.']]},
    {t:'time',sec:90,text:'Hold the station until the door unlocks',spawn:{every:2.1,max:13,pts,types:['walker','walker','widow','walker','runner','walker','widow','runner'],brutes:[30,62]},doneAct:'quiet',say:[['MARA','It is working! But the lock is on a timer, Dad. Ninety seconds. And the siren came on with it.'],['JONAH','Ninety seconds. I can give you ninety seconds.']]},
    {t:'goto',at:[0,98.4],r:2.3,text:'The door is open. Get inside!',end:1,say:[['MARA','It is open! Dad, RUN!']]}]}}}];
