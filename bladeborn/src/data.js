const TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],hyp=Math.hypot,$=i=>document.getElementById(i);
const hash=(a,b)=>{let h=(a*374761393+b*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296};
const RAR=['Common','Uncommon','Rare','Epic','Legendary','Mythic','Divine'],RC=['#c9d1e6','#6ee07a','#58b4ff','#c58aff','#ffc43a','#ff5a6e','#7ffcff'];
const INAME=[['Iron Sword','Jade Edge','Frostbrand','Voidfang','Sunblade','Dragonheart','Starbreaker'],['Short Bow','Leaf Bow','Frost Bow','Shadow Bow','Sun Bow','Dragon Bow','Star Bow']],BOWI=[0,7,8,10,9,11,4];
const PERK=[['A trusty blade','Sharper and stronger','Wider slashes','Finisher throws a sword wave','A bigger sword wave','Finisher calls lightning','Lightning hits twice as many foes'],['A simple bow','Stronger arrows','Arrows go through 1 foe','Arrows go through 2 foes','Shoots 2 arrows','Arrows explode','Shoots 3 exploding arrows']];
/* six lands, five battles each. e: [type, look, weight, first battle it appears] */
const WORLDS=[
{n:'Greenwood',sky:'day',tint:'#ffffff',g:['#a5dc64','#4c9a38'],hz:'#d8f0ff',hill:['#9fd0e0','#79b88a'],tuft:0,tree:'tree0',c:['#ffffff','#a9c4e6'],fc:'#ff6a4a',e:[['bandit','bandit',5,0],['wolf','shadowwolf',3,1],['archer','bandit',2.5,2],['brute','giant',1.2,3]],boss:'king'},
{n:'Autumn Pass',sky:'sunset',tint:'#ffe9de',g:['#e2b45c','#a9682c'],hz:'#ffd9c4',hill:['#c98aa8','#b8705a'],tuft:1,tree:'tree1',c:['#ffe3d2','#b879b4'],fc:'#ff6a4a',e:[['bandit','bandit',4,0],['archer','warrior',3,0],['shield','warrior',3,1],['ninja','master',2,2],['brute','giant',1.6,3]],boss:'shogun'},
{n:'Frostfang',sky:'ice',tint:'#deeeff',g:['#eef8ff','#9cc6e8'],hz:'#cfeeff',hill:['#4f8fb4','#7fb4d6'],tuft:2,tree:'pine',c:['#d8f2ff','#4a86ad'],fc:'#7fdcff',e:[['bandit','ice',4,0],['wolf','icewolf',3,0],['archer','ice',3,0],['golem','crystal',1.6,1],['shield','warrior',2,2]],boss:'frost'},
{n:'Witchmoor',sky:'magic',tint:'#e6d6ff',g:['#8a66c8','#40286e'],hz:'#d2b0ff',hill:['#6a3fb0','#55329a'],tuft:3,tree:'tree3',c:['#ecd0ff','#7a48b8'],fc:'#c07aff',e:[['ghost','shade',4,0],['wolf','voidwolf',3,0],['mage','n',2,1],['ninja','master',2.5,1],['golem','ancient',1.5,2]],boss:'wizard'},
{n:'Emberfall',sky:'volcano',tint:'#ffdcc6',g:['#6a4238','#2a1618'],hz:'#ff8a4a',hill:['#5a1a10','#3a1410'],tuft:4,tree:null,c:['#a03c1c','#3a120c'],fc:'#ff7a2a',e:[['bandit','fire',4,0],['archer','fire',3,0],['brute','giant',2.5,0],['golem','lavagolem',2,1],['mage','n',2,2]],boss:'magma'},
{n:'Golden Citadel',sky:'castle',tint:'#ffffff',g:['#efe2a4','#b89c58'],hz:'#fff6dc',hill:['#b9a8dc','#d8c890'],tuft:5,tree:'tree5',c:['#fffaf0','#c3b0dc'],fc:'#ffd45a',e:[['shield','gold',4,0],['archer','sky',3,0],['ninja','master',2.5,0],['brute','boss',2.5,1],['mage','n',2,1],['golem','titan',1.5,2]],boss:'dragon'}];
const FO={
bandit:{ai:'melee',hp:34,d:7,sp:66,cost:1,coin:1},archer:{ai:'bow',hp:26,d:7,sp:56,cost:1.5,coin:1,wind:.8,cd:2.3},
shield:{ai:'melee',hp:62,d:9,sp:52,cost:2.4,coin:2,shield:1},brute:{ai:'melee',hp:150,d:18,sp:44,cost:4.5,coin:4,s:.95,big:1,wind:.75,cd:2.2,reach:46,armor:1,r:17},
ninja:{ai:'melee',hp:44,d:11,sp:120,cost:2.6,coin:2,wind:.24,cd:1.2,hop:1},wolf:{ai:'pet',hp:22,d:6,sp:128,cost:1,coin:1,s:1.1,ht:34,cd:1.5},
ghost:{ai:'pet',hp:30,d:8,sp:72,cost:1.6,coin:1,s:1.1,tk:'ghost',fly:1,ht:44},golem:{ai:'golem',hp:170,d:15,sp:30,cost:4.5,coin:4,s:1.4,armor:1,r:20,ht:72},mage:{ai:'mage',hp:46,d:11,sp:46,cost:3,coin:3,s:.66,ht:76}};
const BOSS={
king:{n:'The Bandit King',kind:'human',look:'boss',s:1.12,hp:520,d:11,p:['slam','summon','charge'],ht:110},
shogun:{n:'The Iron Shogun',kind:'human',look:'master',s:1.1,hp:680,d:9,sp:80,p:['charge','fan','slam','charge'],ht:108},
frost:{n:'The Frost Giant',kind:'mon',ice:1,s:.78,hp:900,d:9,sp:42,r:30,p:['rocks','slam','breath'],ht:128},
wizard:{n:'The Night Wizard',kind:'wiz',s:.92,hp:820,d:8,sp:60,p:['blink','ring','summon','rocks'],ht:104},
magma:{n:'The Magma Titan',kind:'mon',s:.88,hp:1150,d:9,sp:44,r:32,p:['rocks','breath','slam','summon'],ht:144},
dragon:{n:'The Dragon King',kind:'dragon',s:.95,hp:1300,d:9,sp:70,r:34,p:['fly','fan','slam','summon'],ht:92}};
const UNITS={
sq:{n:'Swordsman',d:'Fights beside you',ai:'melee',look:'p2',hp:85,dm:7,cost:0},
ar:{n:'Archer',d:'Shoots from far away',ai:'bow',look:'p2',hp:55,dm:7,cost:250,wind:.6,cd:1.5},
kn:{n:'Knight',d:'Tough. Foes attack him first',ai:'melee',look:'knight',hp:190,dm:8,cost:900,shield:1,taunt:1},
bz:{n:'Berserker',d:'Huge swings that send foes flying',ai:'melee',look:'viking',hp:120,dm:16,cost:1800,big:1,wind:.4,cd:1.5,reach:42},
li:{n:'War Lion',d:'Fast. Leaps onto foes',ai:'pet',pet:'lion',hp:130,dm:12,sp:190,cost:3200,s:1.15,ht:38,cd:1.1},
nj:{n:'Shadow',d:'Hunts archers and wizards',ai:'melee',look:'ninja',hp:85,dm:14,sp:200,cost:5000,hop:1,pri:1,wind:.15,cd:.8},
mg:{n:'Battle Mage',d:'Calls lightning on groups',ai:'mage',wiz:'a',hp:75,dm:18,cost:8000,s:.66,ht:76}};
const SLOT=[0,0,300,1200,3500,8000],SKINS=[['ranger','Ranger',0],['ninja','Ninja',10],['viking','Viking',20],['knight','Knight',30]];
const UPS={sword:['Sword mastery','duel','+7% sword damage',30],bow:['Bow mastery','target','+7% bow damage',30],armor:['Armor','shield','+14 health. Changes your look',20],boots:['Swift boots','speed','+2% speed',10],skill:['War cry','bolt','Dash, Spin and Rain: +10% damage, ready sooner',15],luck:['Lucky charm','clover','+2% double hits, +6% coins',15]};
