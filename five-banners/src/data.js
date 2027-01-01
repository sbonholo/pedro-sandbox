const TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],hyp=Math.hypot,$=i=>document.getElementById(i);
const hash=(a,b)=>{let h=(a*374761393+b*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296};
/* colour of each of the seven looks */
const RC=['#c9d1e6','#6ee07a','#58b4ff','#c58aff','#ffc43a','#ff5a6e','#7ffcff'];
/* outfits mixed from the parts of others: name:[head,body,cape,legs,arms] */
const MIX={sq2:['guard','p2','p2','p2','p2'],sq3:['knight','p2','knight','p2','knight'],sq6:['master','gold','ranger','gold','gold'],sq7:['sky','gold','knight','sky','gold'],
ar2:['ranger','viking','viking','viking','viking'],ar3:['ranger','knight','ranger','knight','knight'],ar5:['gold','ranger','gold','gold','gold'],ar6:['fire','gold','ranger','gold','gold'],
bz2:['viking','warrior','warrior','warrior','warrior'],bz3:['viking','knight','knight','knight','knight'],bz4:['viking','ninja','ninja','ninja','ninja'],bz5:['viking','gold','gold','gold','gold'],bz6:['viking','giant','fire','giant','giant'],bz7:['viking','sky','gold','sky','sky'],
nj2:['ninja','p2','p2','ninja','p2'],nj3:['ninja','knight','knight','ninja','knight'],nj4:['ninja','guard','fire','guard','guard'],nj5:['ninja','gold','gold','gold','gold'],nj6:['master','ninja','fire','ninja','ninja'],nj7:['master','sky','gold','sky','sky'],
orc2:['warrior','giant','warrior','giant','giant'],orc3:['warrior','bandit','bandit','bandit','bandit']};
/* the five banners. Each one is a leader and the company that follows him.
   open: the battle it joins on, u: first upgrade price, n0..n1: how many warriors, t: seven looks */
const BAN=[
{k:'ar',n:'Archers',L:'Rowan',ti:'Captain of the Archers',col:'#3fae4e',dk:'#1d6a30',ic:'ranger',ord:'Volley',od:'Every archer fires at once and arrows rain on the horde.',cd:11,open:1,u:30,ai:'wbow',hp:44,dm:6,sp:80,wind:.5,cdT:1.4,n0:4,n1:11,
 lead:{look:'ranger',hp:330,dm:11,s:.84,cdT:.75,wind:.28,bow:[2,9,4]},
 t:[['Hunter',{look:'ranger',s:.64,bow:1}],['Forest Archer',{look:'ar2',s:.655,bow:7}],['Frost Archer',{look:'ar3',s:.67,bow:8}],['Shadow Archer',{look:'ninja',s:.685,bow:10}],['Sun Archer',{look:'ar5',s:.7,bow:9}],['Dragon Archer',{look:'ar6',s:.72,bow:11}],['Star Archer',{look:'sky',s:.74,bow:4}]]},
{k:'sh',n:'Shield Guard',L:'Elara',ti:'Captain of the Guard',col:'#3f7be6',dk:'#1d3f96',ic:'knight',ord:'Shield Wall',od:'Shields lock together. Foes are thrown back and your guard can hardly be hurt.',cd:19,open:1,u:30,ai:'melee',hp:100,dm:5,sp:90,wind:.2,cdT:.9,shield:1,taunt:1,n0:4,n1:8,
 lead:{look:'knight',hp:560,dm:14,s:.88,cdT:.62,wind:.14,reach:44},
 t:[['Recruit',{look:'p2',s:.64}],['Shield Guard',{look:'sq2',s:.66}],['Footman',{look:'sq3',s:.68}],['Royal Knight',{look:'knight',s:.7}],['Golden Knight',{look:'gold',s:.72}],['Dragon Samurai',{look:'sq6',s:.74}],['Star Champion',{look:'sq7',s:.77}]]},
{k:'bz',n:'Berserkers',L:'Bjorn',ti:'Chief of the Berserkers',col:'#e8792a',dk:'#8a3c10',ic:'viking',ord:'Charge',od:'They smash right through the enemy line.',cd:16,open:2,u:60,ai:'melee',hp:140,dm:14,sp:86,wind:.34,cdT:1.25,reach:42,big:1,n0:3,n1:6,
 lead:{look:'viking',hp:600,dm:24,s:.96,cdT:.8,wind:.26,reach:48,big:1},
 t:[['Viking',{look:'viking',s:.72}],['Iron Viking',{look:'bz2',s:.74}],['Steel Viking',{look:'bz3',s:.76}],['Night Viking',{look:'bz4',s:.78}],['Golden Viking',{look:'bz5',s:.81}],['Dragon Viking',{look:'bz6',s:.84}],['Thunder Lord',{look:'bz7',s:.88}]]},
{k:'nj',n:'Shadows',L:'Kage',ti:'Master of the Shadows',col:'#9a5ce0',dk:'#4a2490',ic:'ninja',ord:'Ambush',od:'They vanish and strike the foes at the back.',cd:15,open:3,u:110,ai:'melee',hp:64,dm:10,sp:150,wind:.16,cdT:.7,hop:1,n0:3,n1:6,
 lead:{look:'ninja',hp:400,dm:18,s:.86,cdT:.4,wind:.09,reach:42},
 t:[['Shadow',{look:'ninja',s:.64}],['Blue Shadow',{look:'nj2',s:.655}],['Steel Shadow',{look:'nj3',s:.67}],['Ember Shadow',{look:'nj4',s:.685}],['Golden Shadow',{look:'nj5',s:.7}],['Night Samurai',{look:'nj6',s:.72}],['Star Samurai',{look:'nj7',s:.75}]]},
{k:'mg',n:'Mages',L:'Merrin',ti:'Master of the Mages',col:'#e0b020',dk:'#8a6208',ic:'ally',ord:'Storm',od:'Lightning strikes all over the field.',cd:22,open:5,u:220,ai:'mage',hp:60,dm:20,sp:70,cdT:2.4,n0:2,n1:4,
 lead:{wiz:'a',hp:340,dm:30,s:.72,cdT:1.7},
 t:[['Apprentice',{wiz:'a',s:.54,ht:64}],['Mage',{wiz:'a',s:.565,ht:67}],['Storm Mage',{wiz:'a',s:.59,ht:70}],['High Mage',{wiz:'a',s:.615,ht:73}],['Sun Mage',{wiz:'k',s:.615,ht:73}],['Archmage',{wiz:'k',s:.64,ht:76}],['Lord of Lightning',{wiz:'k',s:.67,ht:80}]]}];
const FORT=['Wooden Tower','Stone Tower','Blue Keep','Royal Keep','Golden Citadel'],FLV=[1,4,8,13,19];
/* six lands, five battles each. e: [type, look, weight, first battle of the land it appears in] */
const WORLDS=[
{n:'Sunset Gate',sky:'sunset',tint:'#ffeadc',g:['#d8b268','#8a6632'],dirt:'#8f5a30',hz:'#ffd9c4',tuft:1,c:['#ffe3d2','#b879b4'],fc:'#ff6a4a',air:['#ffb46a',-1],glow:.5,
 e:[['bandit','warrior',5,0],['wolf','shadowwolf',2.4,1],['archer','orc3',2.4,1],['shield','guard',2.2,2],['brute','giant',.9,3],['bat','bat',1.4,3]],boss:'king'},
{n:'Storm Night',sky:'night',tint:'#bcc8f6',g:['#4f7068','#1d2c42'],dirt:'#2c3550',hz:'#8c9ce0',tuft:0,c:['#c8d4ff','#38468e'],fc:'#ff7a4a',air:['#cfe0ff',3],glow:.95,rain:1,
 e:[['bandit','warrior',4,0],['archer','orc3',2.6,0],['shield','guard',3,0],['ninja','master',2,1],['wolf','shadowwolf',2,1],['brute','giant',1.6,2],['bat','bat',1.8,1]],boss:'shogun'},
{n:'Frostwatch',sky:'ice',tint:'#deeeff',g:['#eef8ff','#9cc6e8'],dirt:'#a9c4dc',hz:'#cfeeff',tuft:2,c:['#d8f2ff','#4a86ad'],fc:'#7fdcff',air:['#ffffff',2],glow:.6,
 e:[['bandit','ice',4,0],['wolf','icewolf',3,0],['archer','ice',2.6,0],['shield','guard',2,1],['brute','giant',1.5,2],['bat','bat',1.6,2]],boss:'frost'},
{n:'Witchmoor',sky:'magic',tint:'#e6d6ff',g:['#8a66c8','#40286e'],dirt:'#56388a',hz:'#d2b0ff',tuft:3,c:['#ecd0ff','#7a48b8'],fc:'#c07aff',air:['#e0a8ff',-1],glow:.8,
 e:[['ghost','shade',4,0],['wolf','voidwolf',3,0],['mage','n',1.8,1],['ninja','master',2.5,1],['golem','lavagolem',1.4,2],['bat','vampire',2.2,1]],boss:'wizard'},
{n:'Emberfall',sky:'volcano',tint:'#ffdcc6',g:['#6a4238','#2a1618'],dirt:'#7e3a22',hz:'#ff8a4a',tuft:4,c:['#a03c1c','#3a120c'],fc:'#ff7a2a',air:['#ff9a3a',-1.6],glow:.9,
 e:[['bandit','fire',4,0],['archer','fire',2.6,0],['brute','giant',2.2,0],['golem','lavagolem',2,1],['mage','n',1.8,2],['bat','vampire',1.8,1]],boss:'magma'},
{n:'The White City',sky:'castle',tint:'#ffffff',g:['#efe2a4','#b89c58'],dirt:'#c79a5a',hz:'#fff6dc',tuft:5,c:['#fffaf0','#c3b0dc'],fc:'#ffd45a',air:['#fff0a8',-1],glow:.35,city:1,
 e:[['shield','guard',4,0],['archer','orc3',2.6,0],['ninja','master',2.5,0],['brute','orc2',2.2,1],['mage','n',2,1],['golem','lavagolem',1.5,2],['bat','vampire',2,1]],boss:'dragon'}];
const FO={
bat:{ai:'sky',hp:22,d:6,sp:92,cost:1.3,coin:2,s:1.1,tk:'bat',fly:1,ht:30,cd:1.3},
bandit:{ai:'melee',hp:36,d:7,sp:60,cost:1,coin:1},archer:{ai:'bow',hp:28,d:7,sp:52,cost:1.5,coin:2,wind:.8,cd:2.3},
shield:{ai:'melee',hp:66,d:9,sp:50,cost:2.2,coin:3,shield:1},brute:{ai:'melee',hp:150,d:17,sp:42,cost:4.5,coin:6,s:.95,big:1,wind:.7,cd:2.1,reach:46,armor:1,r:17,siege:1},
ninja:{ai:'melee',hp:42,d:9,sp:112,cost:2.4,coin:3,wind:.24,cd:1.2,hop:1},wolf:{ai:'pet',hp:24,d:6,sp:124,cost:1,coin:1,s:1.05,ht:34,cd:1.4},
ghost:{ai:'pet',hp:32,d:8,sp:70,cost:1.5,coin:2,s:1.05,tk:'ghost',fly:1,ht:44},golem:{ai:'golem',hp:170,d:13,sp:32,cost:4.5,coin:6,s:1.3,armor:1,r:20,ht:68,siege:1},mage:{ai:'mage',hp:50,d:12,sp:46,cost:3,coin:4,s:.62,ht:72},
ladder:{ai:'ladder',hp:70,d:7,sp:66,cost:1.5,coin:3}};
const BOSS={
king:{n:'Warlord Gorrak',kind:'human',look:'boss',s:1.12,hp:620,d:11,p:['slam','summon','charge'],ht:104},
shogun:{n:'The Night Captain',kind:'human',look:'master',s:1.1,hp:700,d:10,sp:76,p:['charge','fan','slam'],ht:104},
frost:{n:'The Frost Giant',kind:'mon',ice:1,s:.74,hp:820,d:10,sp:42,r:30,p:['rocks','slam','breath'],ht:120},
wizard:{n:'The Night Wizard',kind:'wiz',s:.9,hp:820,d:10,sp:60,p:['blink','ring','summon','rocks'],ht:100},
magma:{n:'The Magma Titan',kind:'mon',s:.82,hp:980,d:11,sp:44,r:32,p:['rocks','breath','slam','summon'],ht:134},
dragon:{n:'The Dragon King',kind:'dragon',s:.92,hp:1060,d:11,sp:70,r:34,p:['fan','slam','breath','summon'],ht:90}};
