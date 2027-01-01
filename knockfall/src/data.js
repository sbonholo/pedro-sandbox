/* ===== DATA ===== */
const $=id=>document.getElementById(id),cl=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a=1,b)=>b==null?Math.random()*a:a+Math.random()*(b-a),pickOf=a=>a[Math.random()*a.length|0],mix=(a,b,t)=>a+(b-a)*t,sgn=v=>v<0?-1:1;
/* fighters. wt weight, sp speed, jp jump, pw power; look: id of the drawn parts */
const FT={
bao:{n:'Bao',t:'Panda brawler',look:{id:'bao'},st:'fist',wp:'wrap',wt:1.1,sp:.95,jp:.97,pw:1,c:'#ff5a3a',c2:'#ffd45a',N:['Palm Blast','A ball of energy that pushes rivals away'],U:['Rising Panda','A spinning uppercut that climbs'],D:['Belly Slam','Hop up, then shake the ground on both sides'],X:['Hundred Fists','Rush in and never stop punching']},
kit:{n:'Kit',t:'Fox ninja',look:{id:'kit',tail:1},st:'blade',wp:'dagger',wt:.93,sp:1.24,jp:1.08,pw:1.01,q:.84,c:'#3f8cff',c2:'#bfe4ff',N:['Star Throw','Three throwing stars, one after another'],U:['Smoke Step','Vanish and appear higher up'],D:['Shadow Dash','Slice straight through rivals'],X:['Moonlight Dance','Cut everybody nearby seven times']},
mika:{n:'Mika',t:'Hammer hero',look:{id:'mika'},st:'heavy',wp:'hammer',wt:1.1,sp:.93,jp:.98,pw:1.06,c:'#ff5fa2',c2:'#ffe08a',N:['Bouncy Bomb','It bounces, then it booms'],U:['Hammer Copter','Spin the hammer and fly'],D:['Quake','A ground pound with two shock waves'],X:['Big Bonk','The hammer grows, and grows, and grows']},
croak:{n:'Croak',t:'Frog spearman',look:{id:'croak'},st:'pole',wp:'spear',wt:1,sp:1.06,jp:1.2,pw:1.12,c:'#59d048',c2:'#d9ffa8',N:['Tongue Grab','Pulls a rival right to you'],U:['Big Leap','A huge frog jump'],D:['Bubble Trap','A bubble that holds rivals still'],X:['Monsoon','Water bursts up all over the island']},
rowan:{n:'Rowan',t:'Sky knight',look:{id:'knight',cape:1},st:'blade',wp:'sword',wt:1.1,sp:1.02,jp:1,pw:1.07,c:'#7b6cff',c2:'#e4dcff',N:['Sword Wave','A flying slash'],U:['Rising Blade','A climbing cut'],D:['Counter','Block a hit and give it back harder'],X:['Sky Swords','Giant swords rain down']},
wren:{n:'Wren',t:'Forest archer',look:{id:'ranger',cape:1,bow:5},st:'bow',wp:'bow',wt:1.02,sp:1.14,jp:1.08,pw:1.07,c:'#36c46a',c2:'#d8ffb0',N:['Quick Arrow','Hold it longer for a stronger shot'],U:['Updraft','A gust of wind lifts you up'],D:['Arrow Rain','Arrows fall in front of you'],X:['Arrow Storm','More arrows than anyone can count']},
torva:{n:'Torva',t:'Viking',look:{id:'viking',cape:1},st:'heavy',wp:'axe',wt:1.18,sp:.9,jp:.95,pw:1.05,c:'#ff9a3a',c2:'#fff0c0',N:['Boomerang Axe','Out it goes, and back it comes'],U:['Whirl Up','Spin upwards with the axe out'],D:['Ground Split','A crack that runs along the floor'],X:['Blizzard Spin','Become the storm. You can steer it']},
ember:{n:'Ember',t:'Fire imp',look:{id:'ember'},st:'fist',wp:'fist',wt:1.04,sp:1.17,jp:1.08,pw:1.08,c:'#ff6a1c',c2:'#ffe27a',N:['Fireball','Burns on the way through'],U:['Rocket Feet','Blast off on a pillar of fire'],D:['Flame Ring','Fire all around you'],X:['Meteor Shower','The sky falls, on fire']},
mort:{n:'Mort',t:'Tiny reaper',look:{id:'bones'},st:'heavy',wp:'scythe',wt:.94,sp:1.02,jp:1.04,pw:1.04,q:.9,c:'#b56aff',c2:'#f0dcff',N:['Ghost Skull','It follows them'],U:['Night Door','Step in here, step out up there'],D:['Grave Hands','Hands reach up and hold on'],X:['Last Harvest','One swing for the whole island']},
volt:{n:'Volt',t:'Battle robot',look:{id:'volt'},st:'fist',wp:'fist',wt:1.18,sp:.93,jp:.95,pw:1.05,c:'#25c8f0',c2:'#d8fbff',N:['Rocket Fist','A homing rocket'],U:['Jet Boost','Boosters on'],D:['Shock Field','A buzzing field around you'],X:['Mega Laser','Stand back']}};
Object.assign(FT,{
jaws:{n:'Jaws',t:'Shark pirate',look:{id:'jaws',tail:1},st:'heavy',wp:'anchor',wt:1.16,sp:.98,jp:1,pw:1.05,star:20,c:'#2f8fe0',c2:'#d4f0ff',N:['Cannonball','It rolls and bounces, then booms'],U:['Water Spout','Ride a jet of water'],D:['Shark Dive','Dive under the floor and bite from below'],X:['Feeding Frenzy','Sharks. So many sharks']},
luma:{n:'Luma',t:'Star bunny',look:{id:'luma',tail:1},st:'blade',wp:'wand',wt:.94,sp:1.12,jp:1.18,pw:1.12,star:45,c:'#a46bff',c2:'#ffe9a0',N:['Lucky Star','A star that hunts them down'],U:['Bunny Hop','Up you go, on a trail of stars'],D:['Moon Ring','Stars spin around you'],X:['Starfall','The whole night sky lands on them']}});
Object.assign(FT,{
pip:{n:'Pip',t:'Popsicle penguin',look:{id:'pip',tail:1},st:'heavy',wp:'pop',wt:1.06,sp:1.02,jp:1.04,pw:1.04,c:'#3fb8ff',c2:'#ffd9ea',N:['Ice Ball','Freezes the first rival it touches'],U:['Snow Rocket','Blast up on a puff of snow'],D:['Belly Slide','Slide through everybody on your tummy'],X:['Avalanche','Huge snowballs roll over the whole island']},
rex:{n:'Rex',t:'Dino boxer',look:{id:'rex',tail:1},st:'fist',wp:'fist',wt:1.16,sp:.97,jp:.97,pw:1.01,c:'#22b07c',c2:'#ffe9a0',N:['Dino Roar','So loud it knocks them over'],U:['Tail Twister','Spin up with your tail out'],D:['Chomp','A flying bite'],X:['Dino Giant','Grow huge and stomp on everyone']}});
const ROS=Object.keys(FT);
/* outfits and hats */
const SKINS=[['','Classic',0],['alt','Remix',150],['dark','Shadow',300],['gold','Gold',700]],ALT={bao:200,kit:130,mika:165,croak:-70,rowan:130,wren:95,torva:190,ember:205,mort:-120,volt:110,jaws:150,luma:-70,pip:150,rex:120};
const HATS=[['','No hat',0],['party','Party hat',60],['flower','Flowers',90],['cap','Propeller',120],['chef','Chef',150],['cowboy','Cowboy',200],['santa','Santa',250],['top','Top hat',320],['witch','Wizard',400],['halo','Halo',600],['crown','Crown',900]];
/* three new jobs every day: [id, words, how many, coins] */
const JOBS=[['win','Win NN fights',3,60],['ko','Knock out NN rivals',12,50],['sm','Land NN charged smashes',8,50],['ult','Use your ultimate NN times',4,50],['comb','Get a NN hit combo',9,60],['wave','Reach wave NN in Survival',5,70],['pf','Do NN perfect dodges',3,60],['boss','Beat NN boss',1,70],['item','Pick up NN power-ups',6,40],['sp','Hit with NN special moves',15,50]];
/* everybody else you fight */
const EX={
bandit:{n:'Bandit',look:{id:'bandit'},st:'blade',wp:'blade',wt:.96,sp:.96,jp:1,pw:.92,c:'#ff7a5a',c2:'#ffe0c0'},guard:{n:'Guard',look:{id:'guard'},st:'pole',wp:'spear',wt:1.04,sp:.94,jp:.98,pw:.95,c:'#8fa0ff',c2:'#e0e6ff'},
warrior:{n:'Raider',look:{id:'warrior'},st:'heavy',wp:'axe',wt:1.1,sp:.92,jp:.96,pw:1,c:'#ffae4a',c2:'#ffe6b8'},shade:{n:'Shade',look:{id:'ninja',cape:1},st:'blade',wp:'dagger',wt:.88,sp:1.2,jp:1.1,pw:.92,q:.88,c:'#8a6cff',c2:'#dcd0ff'},
frost:{n:'Frost Guard',look:{id:'ice'},st:'blade',wp:'blade',wt:1.02,sp:.98,jp:1,pw:.98,c:'#5ad0ff',c2:'#e4f8ff'},blaze:{n:'Blaze Guard',look:{id:'fire'},st:'blade',wp:'blade',wt:1,sp:1.04,jp:1.02,pw:1,c:'#ff6a2a',c2:'#ffe08a'},
gilded:{n:'Gold Guard',look:{id:'gold'},st:'heavy',wp:'axe',wt:1.16,sp:.96,jp:1,pw:1.04,c:'#ffc23a',c2:'#fff2b8'},skye:{n:'Sky Guard',look:{id:'sky'},st:'pole',wp:'spear',wt:1,sp:1.06,jp:1.1,pw:1,c:'#6ab8ff',c2:'#e0f2ff'},
/* bosses with arms and legs */
bruno:{n:'Boulder Bruno',look:{id:'giant'},st:'heavy',wp:'hammer',wt:9,sp:.62,jp:1.06,pw:1.12,z:1.42,q:1.25,c:'#ff9a3a',c2:'#ffe6a8'},kuro:{n:'Master Kuro',look:{id:'master',cape:1},st:'blade',wp:'gsword',wt:9,sp:1.02,jp:1.1,pw:1.12,z:1.08,c:'#ff4a5a',c2:'#ffd0d8'}};
const DEF=k=>FT[k]||EX[k];
for(const o of[FT,EX])for(const k in o){const f=o[k];f.k=k;f.look.W=RIG.WP[f.wp];f.z=f.z||.8}
/* attacks: [wind-up, hit, recover, damage, push, push growth, angle, box x0 y0 x1 y1, forward speed] */
const MV={j1:[.05,.08,.12,3,95,25,18,2,-54,40,-22,60],j2:[.05,.08,.14,3,105,30,20,2,-56,42,-22,90],j3:[.09,.1,.24,5,250,330,52,0,-76,42,-14,90],sm:[.09,.1,.34,14,290,540,33,0,-66,54,-8,170],da:[.08,.2,.24,8,230,280,48,-4,-52,44,-2,350],
up:[.08,.13,.22,7,270,330,87,-18,-100,28,-38,20],dn:[.07,.1,.18,6,215,230,28,-2,-26,50,3,60],an:[.06,.26,.14,7,220,290,40,-34,-62,38,-2,0],au:[.07,.18,.18,7,250,310,86,-28,-98,32,-36,0],ad:[.13,.34,.2,9,255,340,-72,-16,-26,20,16,0]};
const STY={fist:{t:1,d:1,k:1,r:0},blade:{t:1.05,d:1,k:.98,r:10},heavy:{t:1.42,d:1.42,k:1.12,r:15},pole:{t:1.14,d:1.02,k:1,r:23},bow:{t:1,d:.92,k:.97,r:4}};
/* the six lands. st stage pictures, pl soft platforms [x,y,move x,move y,speed] */
const LAND=[
{n:'Sunny Meadow',sky:'day',st:'grass',pl:[[-128,-80],[128,-80]],c:['#ffffff','#9cc4ee'],mob:['bandit'],amb:'petal',hint:'#5dbb3c'},
{n:'Frost Peak',sky:'ice',st:'ice',pl:[[0,-84]],slip:1,c:['#ffffff','#8fb8e8'],mob:['frost','guard'],amb:'snow',hint:'#8fe3ff'},
{n:'Lantern Dojo',sky:'sunset',st:'dojo',pl:[[-140,-78],[140,-78],[0,-152]],c:['#fff0dc','#e08a9a'],mob:['shade','bandit'],amb:'petal',hint:'#ff8a5a'},
{n:'Ember Forge',sky:'volcano',st:'lava',pl:[[-136,-84],[136,-84]],haz:'lava',c:['#ffd0a0','#7a3a4a'],mob:['blaze','warrior'],amb:'ember',hint:'#ff7a2a'},
{n:'Moonlit Crypt',sky:'dusk',st:'crypt',pl:[[-110,-80],[104,-122]],haz:'bolt',c:['#d8c8ff','#5a4aa0'],mob:['shade','guard'],amb:'wisp',hint:'#b56aff'},
{n:'Sky Palace',sky:'castle',st:'palace',pl:[[-100,-84,60,0,.7],[100,-140,60,0,-.7]],c:['#ffffff','#a8c0f0'],mob:['gilded','skye'],amb:'spark',hint:'#ffd45a'},
{n:'Candy Cove',sky:'gold',st:'candy',pl:[[-120,-104],[120,-104]],spr:[-196,0,196],c:['#fff4fa','#f0a8cc'],mob:['blaze','skye'],amb:'petal',hint:'#ff8fc4'},
{n:'Thunder Ship',sky:'night',st:'ship',pl:[[-118,-82,0,34,.8],[118,-82,0,34,-.8],[0,-150]],haz:'wind',c:['#c8d4f0','#44568e'],mob:['gilded','shade','frost'],amb:'rain',hint:'#59c8ff'}];
const HW=240,BLX=475,BLT=-440,BLB=250;/* half the island, and how far out you can go */
/* the adventure: six fights in each land */
const ADV=[
[{k:'duel',f:['bandit']},{k:'horde',n:8},{k:'chal',f:['croak']},{k:'team',f:['bandit','bandit']},{k:'chal',f:['rowan']},{k:'boss',b:'bruno'}],
[{k:'duel',f:['frost']},{k:'horde',n:10},{k:'chal',f:['wren']},{k:'ffa',f:['frost','guard','croak']},{k:'pair',f:['frost','guard']},{k:'boss',b:'frostmaw'}],
[{k:'duel',f:['shade']},{k:'horde',n:12},{k:'chal',f:['torva']},{k:'team',f:['shade','warrior']},{k:'ffa',f:['kit','bao','mika']},{k:'boss',b:'kuro'}],
[{k:'pair',f:['blaze','warrior']},{k:'horde',n:14},{k:'chal',f:['ember']},{k:'ffa',f:['blaze','torva','warrior']},{k:'duel',f:['mika']},{k:'boss',b:'cindra'}],
[{k:'team',f:['shade','wren']},{k:'horde',n:14},{k:'chal',f:['mort']},{k:'pair',f:['shade','shade']},{k:'ffa',f:['mort','rowan','kit']},{k:'boss',b:'vexis'}],
[{k:'pair',f:['gilded','skye']},{k:'horde',n:14},{k:'chal',f:['volt']},{k:'ffa',f:['gilded','volt','skye']},{k:'team',f:['ember','mort']},{k:'boss',b:'king'}],
[{k:'pair',f:['blaze','skye']},{k:'horde',n:14},{k:'chal',f:['pip']},{k:'team',f:['luma','bao']},{k:'ffa',f:['pip','croak','mika']},{k:'boss',b:'gumbo'}],
[{k:'duel',f:['jaws']},{k:'horde',n:14},{k:'chal',f:['rex']},{k:'ffa',f:['rex','volt','torva']},{k:'team',f:['jaws','gilded']},{k:'boss',b:'voltara'}]];
const NF=ADV.length*6;
const KN={duel:'Duel',horde:'Horde',chal:'New challenger',team:'Team battle',ffa:'Free for all',pair:'Two against one',boss:'Boss fight'};
const BOSS={bruno:{n:'Boulder Bruno',hp:300,rig:'bruno',ic:'giantp'},frostmaw:{n:'Frostmaw',hp:330,k:'monster',ice:true,ic:'frostp'},kuro:{n:'Master Kuro',hp:330,rig:'kuro',ic:'masterp'},cindra:{n:'Cindra',hp:380,k:'dragon',v:'red',ic:'dragonp'},vexis:{n:'Vexis the Wizard',hp:310,k:'wizard',ic:'wizardp'},king:{n:'The Sky King',hp:300,k:'wizard',king:1,ic:'kingp',next:'umbra'},umbra:{n:'Umbra, the Last Dragon',hp:300,k:'dragon',v:'dark',ic:'dragonp'}};
Object.assign(BOSS,{gumbo:{n:'Gumbo the Candy Golem',hp:500,k:'monster',ice:true,mv:'candy',col:'#ff7ac0',ic:'candyp'},voltara:{n:'Voltara, Storm Dragon',hp:560,k:'dragon',v:'sky',col:'#4aa8ff',ic:'stormp'}});
const BKEY=['bruno','frostmaw','kuro','cindra','vexis','king','gumbo','voltara'],RUSH=['bruno','frostmaw','kuro','cindra','gumbo','vexis','voltara','king','umbra'],RLAND=[0,1,2,3,6,4,7,5,5];
/* buddies: they follow you and help. a: what they do, cd: seconds between */
const PALS={bee:{n:'Buzz',r:0,tk:'bee',a:'heal',cd:5.5,v:6,d:'Heals you a little'},frog:{n:'Hopper',r:0,a:'bite',cd:9,v:3,d:'Jumps on rivals'},fox:{n:'Rusty',r:0,a:'bite',cd:8.5,v:3,d:'Quick little bites'},turtle:{n:'Pebble',r:0,a:'guard',cd:24,d:'Gives you a shield'},
owl:{n:'Hoot',r:1,a:'fury',cd:4.5,v:8,d:'Fills up your star'},bat:{n:'Fang',r:1,tk:'bat',a:'bite',cd:7.5,v:2.5,d:'Bites, and heals you too',h:3},ghost:{n:'Boo',r:1,tk:'ghost',a:'shot',k:'skull',cd:9.5,v:4,d:'Sends spooky skulls'},icewolf:{n:'Frosty',r:1,a:'shot',k:'iball',cd:12,v:3,d:'Freezes rivals'},
lion:{n:'Roary',r:2,a:'roar',cd:9.5,v:6,d:'A roar that throws them back'},phoenix:{n:'Blaze',r:2,a:'shot',k:'fire',cd:7.5,v:4.5,d:'Spits fireballs'},starfox:{n:'Comet',r:2,a:'shot',k:'lstar',cd:7.5,v:3.5,d:'Shoots lucky stars'},thunder:{n:'Zappy',r:2,a:'bolt',cd:8,v:9,d:'Calls down lightning'},
dragon:{n:'Ignis',r:3,tk:'dragon',a:'shot',k:'meteor',cd:8,v:5.5,d:'Exploding fireballs'},golddrake:{n:'Aurum',r:3,tk:'dragon',a:'all',cd:8,v:4.5,d:'Gold fire, and heals you'}};
const RAR=[['Common','#8fd08a',55],['Rare','#5ab0ff',28],['Epic','#c07aff',13],['Legendary','#ffc23a',4]];
/* crazy rules for versus */
const RULES=[['Normal',''],['Moon jump','Everybody floats'],['Giants','Everybody is huge'],['Turbo','Everything is faster'],['Ultimates','Your star fills up by itself'],['Item party','Power-ups rain down']];
/* trophies: [id, name, what to do, coins, icon, how far you are, how far to go] */
const TRO=[['ko1','First knockouts','Knock out 25 rivals',60,'sword',S=>S.kos,25],['ko2','Island sweeper','Knock out 200 rivals',200,'duel',S=>S.kos,200],['ko3','Legend','Knock out 1000 rivals',600,'trophy',S=>S.kos,1000],['st1','Star collector','Get 15 stars',80,'star',S=>starN(),15],['st2','Star hunter','Get 60 stars',250,'star',S=>starN(),60],['st3','Perfect','Get all 144 stars',1500,'crown',S=>starN(),144],['un1','New friends','Have 7 fighters',100,'paw',S=>unl().length,7],['un2','Full team','Have all 14 fighters',700,'lion',S=>unl().length,14],['ld1','Halfway there','Finish 4 lands',200,'scroll',S=>Math.floor(S.far/6),4],['ld2','King of the sky','Finish all 8 lands',800,'kingp',S=>Math.floor(S.far/6),8],['bs','Boss beater','Beat 10 bosses',250,'bossp',S=>S.cnt.boss||0,10],['ru','Boss Rush hero','Finish Boss Rush',600,'medal',S=>S.rush?1:0,1],['sv','Survivor','Reach wave 15 in Survival',300,'fire',S=>S.best,15],['cb','Combo master','Get a 15 hit combo',200,'triple',S=>S.maxc||0,15],['pf','Too quick','Do 30 perfect dodges',200,'speed',S=>S.cnt.pf||0,30],['ul','Show off','Use 50 ultimates',250,'bolt',S=>S.cnt.ult||0,50],['ht','Hat stand','Own 6 hats',200,'clover',S=>Object.keys(S.hats).length,6],['lv','Top level','Get one fighter to level 10',400,'medal',S=>Math.max(1,...Object.values(S.up)),10]];
const fightOf=n=>ADV[Math.floor(n/6)%8][n%6];
