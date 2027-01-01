const TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],hyp=Math.hypot,$=i=>document.getElementById(i);
const hash=(a,b)=>{let h=(a*374761393+b*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296};
/* colour of each of the seven looks */
const RC=['#c9d1e6','#6ee07a','#58b4ff','#c58aff','#ffc43a','#ff5a6e','#7ffcff'];
/* new outfits, mixed from the parts of old ones: name:[head,body,cape,legs,arms] */
const MIX={sq2:['guard','p2','p2','p2','p2'],sq3:['knight','p2','knight','p2','knight'],sq6:['master','gold','ranger','gold','gold'],sq7:['sky','gold','knight','sky','gold'],
ar2:['ranger','viking','viking','viking','viking'],ar3:['ranger','knight','ranger','knight','knight'],ar5:['gold','ranger','gold','gold','gold'],ar6:['fire','gold','ranger','gold','gold'],
hk2:['knight','gold','ranger','gold','gold'],hk3:['gold','knight','fire','knight','gold'],hn2:['ninja','giant','ranger','ninja','ninja'],hn3:['boss','giant','fire','giant','giant'],ha2:['sky','p2','gold','sky','sky'],ha3:['gold','sky','knight','gold','sky'],
bz2:['viking','warrior','warrior','warrior','warrior'],bz3:['viking','knight','knight','knight','knight'],bz4:['viking','ninja','ninja','ninja','ninja'],bz5:['viking','gold','gold','gold','gold'],bz6:['viking','giant','fire','giant','giant'],bz7:['viking','sky','gold','sky','sky']};
/* six camps. c: energy for one fighter, day: when it opens, u: first upgrade price. t: seven looks */
const CAMPS=[
{k:'sq',n:'Swordsmen',d:'Brave and quick',c:1,day:1,u:30,hp:62,dm:8,ai:'melee',sp:92,wind:.2,cd:.85,t:[
 ['Recruit',{look:'p2',s:.66}],['Shield Guard',{look:'sq2',s:.68,shield:1}],['Footman',{look:'sq3',s:.7,shield:1}],['Royal Knight',{look:'knight',s:.74,shield:1}],['Golden Knight',{look:'gold',s:.77,shield:1}],['Dragon Samurai',{look:'sq6',s:.8,shield:1}],['Star Champion',{look:'sq7',s:.84,shield:1}]]},
{k:'ar',n:'Archers',d:'Shoot from far away',c:2,day:1,u:35,hp:40,dm:11,ai:'bow',sp:80,wind:.5,cd:1.05,t:[
 ['Hunter',{look:'ranger',s:.66,bow:1}],['Forest Archer',{look:'ar2',s:.68,bow:7}],['Frost Archer',{look:'ar3',s:.7,bow:8}],['Shadow Archer',{look:'ninja',s:.72,bow:10}],['Sun Archer',{look:'ar5',s:.75,bow:9}],['Dragon Archer',{look:'ar6',s:.78,bow:11}],['Star Archer',{look:'sky',s:.82,bow:4}]]},
{k:'bz',n:'Vikings',d:'Huge swings hit many foes',c:3,day:3,u:90,hp:150,dm:22,ai:'melee',sp:84,wind:.34,cd:1.25,reach:42,big:1,t:[
 ['Viking',{look:'viking',s:.76}],['Iron Viking',{look:'bz2',s:.79}],['Steel Viking',{look:'bz3',s:.82}],['Night Viking',{look:'bz4',s:.85}],['Golden Viking',{look:'bz5',s:.89}],['Dragon Viking',{look:'bz6',s:.93}],['Thunder Lord',{look:'bz7',s:.98}]]},
{k:'be',n:'Beasts',d:'Fast. Leap onto foes',c:2,day:5,u:200,hp:80,dm:17,ai:'pet',sp:185,cd:.85,t:[
 ['Fox',{pet:'fox',s:1,ht:34}],['Star Fox',{pet:'starfox',s:1.12,ht:36}],['Lion',{pet:'lion',s:1.25,ht:42}],['Spirit Kitsune',{pet:'kitsune',s:1.35,ht:44}],['Griffin',{pet:'griffin',s:.8,ht:62}],['Dragon',{pet:'dragon',tk:'dragon',s:1.5,ht:62}],['Gold Dragon',{pet:'golddrake',tk:'dragon',s:1.75,ht:68}]]},
{k:'gi',n:'Giants',d:'Very tough. Foes attack them first',c:5,day:8,u:500,hp:620,dm:30,ai:'melee',sp:48,wind:.5,cd:1.7,reach:40,big:1,giant:1,t:[
 ['Stone Giant',{pet:'golem',s:1.5,ht:76}],['Boulder Giant',{pet:'golem',s:1.75,ht:88}],['Ancient Giant',{pet:'ancient',s:1.7,ht:88}],['Rune Giant',{pet:'ancient',s:1.95,ht:98}],['Crystal Giant',{pet:'crystal',s:1.7,ht:100}],['Diamond Giant',{pet:'crystal',s:1.95,ht:114}],['Titan',{pet:'titan',s:2,ht:126}]]},
{k:'mg',n:'Mages',d:'Call lightning on groups',c:4,day:12,u:1200,hp:62,dm:30,ai:'mage',sp:70,cd:1.9,t:[
 ['Apprentice',{wiz:'a',s:.6,ht:70}],['Mage',{wiz:'a',s:.64,ht:74}],['Storm Mage',{wiz:'a',s:.68,ht:78}],['High Mage',{wiz:'a',s:.72,ht:82}],['Sun Mage',{wiz:'k',s:.72,ht:82}],['Archmage',{wiz:'k',s:.77,ht:86}],['Lord of Lightning',{wiz:'k',s:.83,ht:92}]]}];
const KEEPS=['Wooden Fort','Stone Tower','Blue Castle','Royal Castle','Golden Citadel'],KLV=[1,4,8,13,19];
/* six lands, five days each. e: [type, look, weight, first day it appears] */
const WORLDS=[
{n:'Greenwood',sky:'day',tint:'#ffffff',g:['#a5dc64','#4c9a38'],dirt:'#c9a566',hz:'#d8f0ff',hill:['#9fd0e0','#79b88a'],tuft:0,tree:'tree0',c:['#ffffff','#a9c4e6'],fc:'#ff6a4a',air:['#ffffff',-1],e:[['bandit','bandit',5,0],['wolf','shadowwolf',2.5,1],['archer','bandit',2.5,1],['brute','giant',1.2,3],['bat','bat',1.6,3]],boss:'king'},
{n:'Autumn Pass',sky:'sunset',tint:'#ffe9de',g:['#e2b45c','#a9682c'],dirt:'#8f5a30',hz:'#ffd9c4',hill:['#c98aa8','#b8705a'],tuft:1,tree:'tree1',c:['#ffe3d2','#b879b4'],fc:'#ff6a4a',air:['#ff9a3a',1],e:[['bandit','bandit',4,0],['archer','warrior',2.6,0],['shield','warrior',3,0],['ninja','master',2,1],['brute','giant',1.6,2],['bat','bat',1.8,1]],boss:'shogun'},
{n:'Frostfang',sky:'ice',tint:'#deeeff',g:['#eef8ff','#9cc6e8'],dirt:'#a9c4dc',hz:'#cfeeff',hill:['#4f8fb4','#7fb4d6'],tuft:2,tree:'pine',c:['#d8f2ff','#4a86ad'],fc:'#7fdcff',air:['#ffffff',2],e:[['bandit','ice',4,0],['wolf','icewolf',3,0],['archer','ice',2.6,0],['shield','warrior',2,1],['brute','giant',1.5,2],['bat','bat',1.6,2]],boss:'frost'},
{n:'Witchmoor',sky:'magic',tint:'#e6d6ff',g:['#8a66c8','#40286e'],dirt:'#56388a',hz:'#d2b0ff',hill:['#6a3fb0','#55329a'],tuft:3,tree:'tree3',c:['#ecd0ff','#7a48b8'],fc:'#c07aff',air:['#e0a8ff',-1],e:[['ghost','shade',4,0],['wolf','voidwolf',3,0],['mage','n',1.8,1],['ninja','master',2.5,1],['golem','lavagolem',1.4,2],['bat','vampire',2.2,1]],boss:'wizard'},
{n:'Emberfall',sky:'volcano',tint:'#ffdcc6',g:['#6a4238','#2a1618'],dirt:'#7e3a22',hz:'#ff8a4a',hill:['#5a1a10','#3a1410'],tuft:4,tree:null,c:['#a03c1c','#3a120c'],fc:'#ff7a2a',air:['#ff9a3a',-1.6],e:[['bandit','fire',4,0],['archer','fire',2.6,0],['brute','giant',2.2,0],['golem','lavagolem',2,1],['mage','n',1.8,2],['bat','vampire',1.8,1]],boss:'magma'},
{n:'Golden Fields',sky:'castle',tint:'#ffffff',g:['#efe2a4','#b89c58'],dirt:'#c79a5a',hz:'#fff6dc',hill:['#b9a8dc','#d8c890'],tuft:5,tree:'tree5',c:['#fffaf0','#c3b0dc'],fc:'#ffd45a',air:['#fff0a8',-1],e:[['shield','guard',4,0],['archer','boss',2.6,0],['ninja','master',2.5,0],['brute','boss',2.2,1],['mage','n',2,1],['golem','lavagolem',1.5,2],['bat','vampire',2,1]],boss:'dragon'}];
const FO={
bat:{ai:'sky',hp:22,d:6,sp:88,cost:1.3,coin:2,s:1.15,tk:'bat',fly:1,ht:30,cd:1.2},
bandit:{ai:'melee',hp:36,d:7,sp:60,cost:1,coin:1},archer:{ai:'bow',hp:28,d:7,sp:52,cost:1.5,coin:2,wind:.8,cd:2.2},
shield:{ai:'melee',hp:66,d:9,sp:50,cost:2.2,coin:3,shield:1},brute:{ai:'melee',hp:170,d:19,sp:42,cost:4.5,coin:6,s:.95,big:1,wind:.7,cd:2.1,reach:46,armor:1,r:17},
ninja:{ai:'melee',hp:42,d:9,sp:112,cost:2.4,coin:3,wind:.24,cd:1.2,hop:1},wolf:{ai:'pet',hp:24,d:6,sp:124,cost:1,coin:1,s:1.1,ht:34,cd:1.4},
ghost:{ai:'pet',hp:32,d:8,sp:70,cost:1.5,coin:2,s:1.1,tk:'ghost',fly:1,ht:44},golem:{ai:'golem',hp:160,d:13,sp:32,cost:4.5,coin:6,s:1.4,armor:1,r:20,ht:72},mage:{ai:'mage',hp:50,d:12,sp:46,cost:3,coin:4,s:.66,ht:76}};
const BOSS={
king:{n:'The Bandit King',kind:'human',look:'boss',s:1.2,hp:560,d:11,p:['slam','summon','charge'],ht:112},
shogun:{n:'The Iron Shogun',kind:'human',look:'master',s:1.18,hp:640,d:10,sp:76,p:['charge','fan','slam'],ht:112},
frost:{n:'The Frost Giant',kind:'mon',ice:1,s:.8,hp:760,d:10,sp:42,r:30,p:['rocks','slam','breath'],ht:130},
wizard:{n:'The Night Wizard',kind:'wiz',s:.95,hp:760,d:10,sp:60,p:['blink','ring','summon','rocks'],ht:106},
magma:{n:'The Magma Titan',kind:'mon',s:.9,hp:900,d:11,sp:44,r:32,p:['rocks','breath','slam','summon'],ht:146},
dragon:{n:'The Dragon King',kind:'dragon',s:.98,hp:980,d:11,sp:70,r:34,p:['fan','slam','breath','summon'],ht:94}};
const POW={rain:{n:'Rain',i:'triple',cd:16,day:1},horn:{n:'Horn',i:'medal',cd:26,day:2},drag:{n:'Dragon',i:'dragonp',cd:48,day:4}};
/* one hero fights at your side. He grows with every foe beaten */
const HEROES=[
{n:'King Leo',d:'A mighty sword. Whirlwind hits everyone around him',day:1,ic:'knight',sk:'whirl',sn:'Whirl',ai:'melee',hp:330,dm:26,sp:112,cd:.42,wind:.13,reach:46,s:1,t:[['knight',3],['hk2',4],['hk3',6]]},
{n:'Shadow Kai',d:'Super fast. Shadow Strike cuts foe after foe',day:7,ic:'ninja',sk:'shadow',sn:'Shadow',ai:'melee',hp:250,dm:30,sp:165,cd:.26,wind:.08,reach:42,s:.94,t:[['ninja',3],['hn2',5],['hn3',6]]},
{n:'Astra',d:'Shoots many arrows. Star Storm fills the sky',day:14,ic:'bow4',sk:'storm',sn:'Storm',ai:'bow',hp:230,dm:30,sp:105,cd:.5,wind:.26,s:.96,t:[['ha2',9],['sky',11],['ha3',4]]}];
const QT=[['kill','Beat # foes',[40,80,150]],['train','Send out # warriors',[20,35,60]],['shot','Shoot # times',[25,50,80]],['day','Win # days',[2,3,4]],['up','Buy # upgrades',[4,7,10]],['pow','Use # powers',[4,8,12]],['chest','Open # flying chests',[1,2,3]],['boss','Beat # boss',[1,1,1]]];
/* boosts: pick 1 of 3 after each day, they last for the land you are in */
const PERK={
pow:['sword','Sharp Blades','Your whole army hits 20% harder'],tough:['shield','Thick Armor','Your army takes 20% less damage'],fire:['fire','Fire Arrows','Your archers\' arrows explode'],twin:['ally','Twin Tents','Tents often send out two warriors'],
en:['speed','Big Breakfast','Energy fills 20% faster'],coin:['coin','Treasure Hunter','Foes drop 30% more coins'],tap:['target','Giant Bow','Your taps hit twice as hard'],frost:['ice','Ice Shots','Your taps freeze foes'],
leech:['heart','Life Steal','Warriors heal when they beat a foe'],chain:['bolt','Chain Lightning','Beaten foes zap the ones close by'],hero:['crown','Hero Time','Hero hits harder, power is ready sooner'],cd:['star','Quick Magic','Rain, Horn and Dragon come back sooner'],
crit:['clover','Lucky Hits','More hits do triple damage'],wall:['trophy','Strong Walls','Your base is tougher and repairs itself']};
