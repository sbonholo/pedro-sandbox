const TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],hyp=Math.hypot,$=i=>document.getElementById(i);
const rng=s=>{s=(s*1664525+1013904223)>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
/* six kingdoms. art: sky, island type, light on everything, haze of far islands, cloud colours */
const REALMS=[
{n:'Green Isles',sky:'day',ty:0,tint:'#ffffff',hz:'#a9cdee',c:['#ffffff','#a9c4e6'],e:[['bat',5],['archer',2],['hornet',2]],look:['bandit','guard'],boss:'fang'},
{n:'Sunset Keep',sky:'sunset',ty:0,tint:'#ffe6de',hz:'#d58fb4',c:['#ffe3d2','#b879b4'],e:[['bat',4],['hornet',4],['archer',3],['crow',2]],look:['guard','warrior'],boss:'queen'},
{n:'Frost Peaks',sky:'ice',ty:2,tint:'#d9ecff',hz:'#3f7ea6',c:['#d8f2ff','#4a86ad'],e:[['bat',3],['spirit',4],['frostwyrm',3],['archer',3]],look:['ice','sky'],boss:'frost'},
{n:'Witchwood',sky:'magic',ty:0,tint:'#e3d2ff',hz:'#7a45b8',c:['#ecd0ff','#7a48b8'],e:[['shade',4],['wizard',2.4],['vampire',4],['crow',3]],look:['master','boss'],boss:'reaper'},
{n:'Emberlands',sky:'volcano',ty:1,tint:'#ffd9c0',hz:'#7a2a12',c:['#a03c1c','#3a120c'],e:[['vampire',4],['omega',4],['archer',3],['golem',1.6]],look:['fire','giant'],boss:'magma'},
{n:'Cloud Castle',sky:'castle',ty:3,tint:'#ffffff',hz:'#c9b9e6',c:['#fffaf0','#c3b0dc'],e:[['stormcrow',4],['skydragon',3],['archer',3],['wizard',2],['hornet',3]],look:['gold','sky'],boss:'king'}];
/* foes: hp, speed, touch damage, xp, radius, size */
const FOES={
bat:{hp:11,sp:88,d:7,xp:1,r:15,s:.84,tk:'bat',ai:'chase'},vampire:{hp:20,sp:104,d:9,xp:1,r:16,s:.92,tk:'bat',ai:'chase'},
hornet:{hp:16,sp:70,d:9,xp:2,r:16,s:.98,tk:'bee',ai:'dive'},crow:{k:'raven',hp:24,sp:78,d:10,xp:2,r:18,s:.74,ai:'dive'},stormcrow:{hp:30,sp:92,d:11,xp:2,r:19,s:.78,ai:'dive'},
spirit:{hp:26,sp:62,d:9,xp:2,r:18,s:1,tk:'ghost',ai:'wave'},shade:{hp:32,sp:74,d:10,xp:2,r:18,s:1.05,tk:'ghost',ai:'wave'},
frostwyrm:{hp:40,sp:72,d:10,xp:3,r:20,s:1,tk:'dragon',ai:'shoot',c:'#7fd8ff'},omega:{hp:46,sp:76,d:11,xp:3,r:20,s:1.02,tk:'dragon',ai:'shoot',c:'#ff7a2a'},skydragon:{hp:46,sp:84,d:11,xp:3,r:20,s:1.02,tk:'dragon',ai:'shoot',c:'#6aa8ff'},
archer:{hp:34,sp:0,d:8,xp:3,r:20,s:.66,ai:'archer'},wizard:{hp:70,sp:46,d:9,xp:5,r:24,s:.62,ai:'wizard'},golem:{k:'lavagolem',hp:120,sp:0,d:12,xp:6,r:28,s:1.15,ai:'golem'}};
const BOSSES={
fang:{n:'Old Fang',hp:950,r:46,k:'vampire',tk:'bat',s:3,p:['charge','ring','bats','charge']},
queen:{n:'Queen Stinger',hp:3400,r:46,k:'queen',tk:'x',s:2.5,p:['fan','charge','hornets','fan','ring']},
frost:{n:'The Frost Giant',hp:8000,r:78,mo:1,ice:true,s:1.25,p:['rocks','breath','ring','rocks']},
reaper:{n:'The Night Reaper',hp:15000,r:54,k:'reaper',tk:'ghost',s:3.1,p:['spiral','blink','shades','charge','blink']},
magma:{n:'The Magma Titan',hp:25000,r:84,mo:1,s:1.4,p:['rocks','rain','breath','ring','rain']},
king:{n:'The Golden King',hp:38000,r:80,dr:'gold',s:1.5,p:['breath','charge','rain','spiral','fan','charge']}};
const BC={fang:'#ff5a6a',queen:'#ffc43a',frost:'#7fdcff',reaper:'#c07aff',magma:'#ff7a2a',king:'#ffd45a'};
const STAGE=[{l:1,n:'Hatchling',s:1.02,r:12,m:22,z:1},{l:5,n:'Fledgling',s:1.42,r:14,m:30,z:1.06},{l:11,n:'Dragon',s:.8,r:17,m:52,z:1.18},{l:18,n:'Elder dragon',s:1.02,r:20,m:66,z:1.3},{l:26,n:'Sky legend',s:1.28,r:23,m:83,z:1.42}];
const DRAGONS=[
{k:'moss',n:'Moss',b:'dragon',a:'green',f:'#ff8a1f',c:0,d:'Breathes fire. Tough and friendly.',hp:1.1},
{k:'frost',n:'Icicle',b:'icedragon',a:'sky',f:'#5cc8ff',c:700,d:'Ice breath goes through foes and slows them.',ice:1,pierce:1},
{k:'volt',n:'Volt',b:'thunderdrake',a:'violet',f:'#c07aff',c:1800,d:'Sparks jump from foe to foe.',chain:1},
{k:'ash',n:'Ashfang',b:'omega',a:'dark',f:'#ff5a24',c:4000,d:'Every fireball explodes.',boom:1},
{k:'snow',n:'Blizzard',b:'frostwyrm',a:'white',f:'#dff4ff',c:7000,d:'Swoops twice as often and bites harder.',swoop:1},
{k:'sun',n:'Sunscale',b:'golddrake',a:'gold',f:'#ffd23a',c:-1,d:'Stronger at everything. Beat the Golden King to earn it.',hp:1.2,mul:1.25,pierce:1}];
/* powers. t: w weapon, p passive */
const POW={
breath:{t:'w',n:'Dragon breath',i:'fire',d:['','A bigger blast','Two shots at once','Goes through one foe','Three shots at once'],e:'might',en:'Sunbreath',ed:'Five blazing shots that burn through everything'},
orbit:{t:'w',n:'Fire ring',i:'star',d:['Fire orbs circle you','One more orb','One more orb','One more orb','One more orb'],e:'scales',en:'Ring of suns',ed:'Two rings of suns guard you'},
bolt:{t:'w',n:'Lightning',i:'bolt',d:['Lightning strikes foes','Strikes more foes','Stronger and faster','Strikes more foes','Stronger and faster'],e:'haste',en:'Thunder god',ed:'A storm that never stops'},
nova:{t:'w',n:'Frost burst',i:'ice',d:['An icy wave slows foes','A wider wave','More often','A wider wave','More damage'],e:'heart',en:'Deep freeze',ed:'Freezes everything solid'},
meteor:{t:'w',n:'Meteor',i:'bomb',d:['Meteors crash on foes','One more meteor','Bigger craters','One more meteor','More damage'],e:'luck',en:'Starfall',ed:'The whole sky falls on them'},
wisp:{t:'w',n:'Spirit birds',i:'phoenix',d:['Birds hunt foes for you','One more bird','Stronger birds','One more bird','One more bird'],e:'magnet',en:'Phoenix flock',ed:'A flock of phoenixes that never misses'},
quill:{t:'w',n:'Tail spikes',i:'arrow',d:['Spikes fly out all around','More spikes','Stronger spikes','More spikes','More spikes'],e:'bite',en:'Razor storm',ed:'Spikes that cut through every foe'},
might:{t:'p',n:'Might',i:'sword',s:'+15% damage'},haste:{t:'p',n:'Haste',i:'speed',s:'Attack 12% faster'},wings:{t:'p',n:'Strong wings',i:'jump',s:'Fly 9% faster'},
heart:{t:'p',n:'Dragon heart',i:'heart',s:'+22 health, heals over time'},scales:{t:'p',n:'Thick scales',i:'shield',s:'Take 9% less damage'},bite:{t:'p',n:'Big bite',i:'dragonp',s:'Swoop: +40% damage, ready sooner'},
magnet:{t:'p',n:'Treasure sense',i:'coin',s:'Pull gems from farther, +8% growth'},luck:{t:'p',n:'Lucky clover',i:'clover',s:'+7% double hits, +15% coins'}};
/* friends hatch from eggs. r rarity, w what they do */
const RAR=['Common','Rare','Epic','Legendary'],RC=['#b9c6ff','#6ee07a','#d08aff','#ffcf4a'];
const FR={sparrow:['Sparrow',0,'shot'],bee:['Bumblebee',0,'shot'],parrot:['Parrot',0,'coin'],owl:['Owl',0,'gem'],bat:['Tame bat',0,'bite'],
falcon:['Falcon',1,'bite'],eagle:['Eagle',1,'bite'],raven:['Raven',1,'shot'],hummer:['Hummingbird',1,'heal'],ghost:['Boo',1,'ice'],
griffin:['Griffin',2,'bite'],stormcrow:['Stormcrow',2,'zap'],spirit:['Frost spirit',2,'ice'],thunder:['Thunderbird',2,'zap'],vampire:['Vampire bat',2,'heal'],
phoenix:['Phoenix',3,'fire'],sunbird:['Sunbird',3,'fire'],reaper:['Little reaper',3,'bite'],queen:['Queen ant',3,'coin'],skydragon:['Sky drake',3,'zap']};
const FW={shot:'Shoots foes',coin:'Finds extra coins',gem:'Pulls in gems',bite:'Bites foes hard',heal:'Heals you',ice:'Freezes foes',zap:'Calls lightning',fire:'Throws exploding fire'};
const FTK=k=>k==='bee'?'bee':['ghost','spirit','reaper'].includes(k)?'ghost':['bat','vampire'].includes(k)?'bat':k==='skydragon'?'dragon':'x';
const UPS={might:['Sharp teeth','sword','+6% damage'],health:['Big heart','heart','+10 health'],speed:['Swift wings','speed','+3% speed'],armor:['Hard shell','shield','4% less damage taken'],grow:['Hungry','dragonp','+5% growth'],greed:['Treasure nose','coin','+12% coins'],reroll:['Second look','wheel','+1 new choice of powers'],revive:['Second life','clover','Come back once per flight',1],flock:['Flock leader','paw','Bring one more friend',1]};
const QP=[['kills','Defeat %n foes',[150,250]],['chomps','Eat %n foes with Swoop',[30,60]],['coins','Collect %n coins',[150,300]],['stage','Grow into a full dragon',[2]],['bosses','Beat %n bosses',[2,3]],['evos','Make a golden power',[1]],['chests','Open %n treasure chests',[4,7]],['combo','Reach a combo of %n',[25,40]]];
