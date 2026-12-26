// OLD DISTRICT: the map as plain numbers. No drawing here, so the match rules (src/shared/sim.js) and a future
// game server can use it as it is. x runs west to east (0..100 m), z runs north to south (0..84 m).
// Attackers start in the south street, defenders in the north street. Point A is the market in the north-east,
// point B the yard in the north-west, and the plaza with the fountain is in the middle.
let seed=1;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
export const FLOOR0=3.7,FLOOR=3.1;   // height of the ground floor and of the floors above

// solid blocks of houses: [x0, z0, x1, z1, floors from, floors to]
const BLOCKS=[[0,0,100,6,4,5],[0,78,100,84,4,5],[0,6,6,78,4,5],[94,6,100,78,4,5],
 [30,13,47,30,3,4],[53,13,70,30,3,4],[20,34,36,44,3,4],[20,47,36,71,3,5],[36,54,47,71,3,4],[53,54,64,71,3,4],
 [64,34,80,50,3,4],[64,53,80,71,3,5],[6,34,14,71,3,4],[86,34,94,71,3,4],[6,13,12,21,2,3],[88,25,94,34,2,3]];

// things standing in the streets: [kind, x, z, quarter turns, extra]. Sizes for each kind are in SIZE below.
const PROPS=[
 // north street (defenders start here)
 ['car',37,9.3,0,{c:0}],['van',63,10.3,0,{c:1}],['barrier',24.6,8,1],['barrier',24.6,10.4,1],['sandbags',75.5,9.2,1,{l:3}],['crateL',14,7.4,0],['crateS',15.3,7.2,0],['rubble',90.5,8.4,0],['barrels',8,11.6,0],
 // point B
 ['crateT',15.2,21.8,0],['crateL',16.5,22.1,0],['crateW',23.4,27.2,0],['crateS',22.2,25.9,0],['van',26.2,17.6,1,{c:2}],['well',9.2,28.6,0],['sandbags',19.6,30.8,0,{l:3.4}],['crateL',28.6,29,0],['cart',10.8,23.6,1],['barrels',27.4,14.6,0],['pallets',7.6,22.4,0],
 ['balustrade',14.5,13.25,0,{l:5}],['balustrade',26,13.25,0,{l:8}],['crateS',13.2,32.6,0],['bollard',21.2,33.4,0],['bollard',13,33.4,0],
 // point A
 ['stall',74,16.8,0,{c:0}],['stall',79.4,16.4,0,{c:1}],['stall',85,17,0,{c:2}],['crateT',76.6,25.6,0],['crateL',77.9,25.3,0],['crateW',84.2,21.4,1],['crateL',91.2,22,0],['car',73.4,31,0,{c:3}],['barrels',87,31.6,0],['sandbags',82.6,29.6,0,{l:3.4}],['cart',90.4,15.2,0],
 ['balustrade',74,13.25,0,{l:8}],['balustrade',88.5,13.25,0,{l:11}],['crateS',71.2,21.4,0],['pallets',92.2,17.2,0],
 // plaza
 ['fountain',50,42,0],['tree',41.5,35.6,0],['tree',58.5,35.6,0],['tree',41.5,49.4,0],['tree',58.5,49.4,0],['bench',45.2,37.2,0],['bench',54.8,37.2,0],['bench',45.2,46.8,0],['bench',54.8,46.8,0],
 ['table',61.4,38,0],['table',61.4,41.2,0],['table',61.4,44.4,0],['table',59.2,39.6,0],['table',59.2,42.8,0],['kiosk',44.2,51.6,0],['sandbags',50,33.2,0,{l:3.6}],['sandbags',53.8,51,0,{l:3}],['car',56,47.6,1,{c:1}],['crateL',38.6,52.4,0],['crateS',39.8,52.7,0],['crateL',62.4,47.4,0],
 ['lamp',37.2,31.2,0],['lamp',62.8,31.2,0],['lamp',37.2,52.8,0],['lamp',62.8,52.8,0],['planter',46.2,31,0],['planter',53.8,31,0],
 // the streets into the plaza
 ['cart',48.3,21.6,1],['crateL',52.1,17.4,0],['crateS',52.3,18.6,0],['van',51.5,62,1,{c:0}],['barrels',48,58,0],['crateL',48,66.4,0],
 // lanes and alleys
 ['cart',15.3,58,1],['crateL',19.2,50.2,0],['crateS',15,43,0],['barrier',15.4,52.2,0],['crateT',18.8,64,0],['barrels',15,36.6,0],
 ['crateL',85.2,60,0],['car',81.5,47,1,{c:2}],['barrels',85.2,40.4,0],['sandbags',82.6,54.4,0,{l:3}],['crateS',80.8,66,0],
 ['crateS',27,46.4,0],['barrels',71,52.4,0],['crateS',33,33.4,0],['crateS',67,30.6,0],
 // south street (attackers start here)
 ['car',30,73.6,0,{c:3}],['car',70,76,0,{c:0}],['barrier',22,75,1],['barrier',22,77.2,1],['rubble',88,74.2,0],['rubble',10.4,76.2,0],['crateL',60,77,0],['lamp',40,72,0],['lamp',60,72,0],['barrels',36.8,77,0],
 ['lamp',20,7,0],['lamp',40,7,0],['lamp',60,7,0],['lamp',80,7,0],['lamp',20,77,0],['lamp',80,77,0],['lamp',7.2,30,0],['lamp',92.8,20,0]];

// size of each kind when it has not been turned: w (along x), d (along z), h. r instead of w and d for round things.
// m: what it is made of (for the sound and dust when a bullet hits it).
export const SIZE={car:{w:3.9,d:1.66,h:1.36,m:'metal'},van:{w:4.8,d:1.96,h:2.2,m:'metal'},barrier:{w:2.2,d:.62,h:.95,m:'stone'},sandbags:{w:3,d:.72,h:1,m:'cloth'},
 crateL:{w:1.2,d:1.2,h:1.2,m:'wood'},crateS:{w:.8,d:.8,h:.8,m:'wood'},crateT:{w:1.2,d:1.2,h:2.3,m:'wood'},crateW:{w:2.45,d:1.2,h:1.2,m:'wood'},barrels:{r:.72,h:.95,m:'metal'},
 well:{r:1.05,h:.9,m:'stone'},cart:{w:2.2,d:1.1,h:.9,m:'wood'},pallets:{w:1.25,d:1.05,h:.45,m:'wood'},balustrade:{w:3,d:.34,h:1.05,m:'stone'},bollard:{r:.14,h:.8,m:'stone'},
 stall:{w:2.4,d:1.25,h:.95,m:'wood'},bench:{w:1.8,d:.55,h:.5,m:'wood'},table:{r:.42,h:.74,m:'metal'},kiosk:{w:2.2,d:2.2,h:2.9,m:'wood'},lamp:{r:.15,h:4.6,m:'metal'},planter:{r:.52,h:.66,m:'stone'},
 tree:{r:.3,h:5,m:'wood'},rubble:{r:1.15,h:.5,m:'stone'},fountain:{r:3.3,h:.62,m:'stone'}};

function build(){seed=20261226;
 // slice each block into houses along its long side
 const houses=[],inBlock=(x,z)=>BLOCKS.some(b=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]),open=(x,z)=>x>0&&x<100&&z>0&&z<84&&!inBlock(x,z);
 BLOCKS.forEach((b,bi)=>{const[x0,z0,x1,z1,f0,f1]=b,alongX=x1-x0>=z1-z0,L=alongX?x1-x0:z1-z0;let p=0;const cuts=[0];while(L-p>13){p+=6.4+rnd()*3.4;cuts.push(p)}cuts.push(L);
  for(let i=0;i<cuts.length-1;i++){const a=cuts[i],c=cuts[i+1],h={bi,i,alongX,x0:alongX?x0+a:x0,x1:alongX?x0+c:x1,z0:alongX?z0:z0+a,z1:alongX?z1:z0+c,floors:f0+Math.floor(rnd()*(f1-f0+1)),seed:(rnd()*1e9)|0};
   h.H=FLOOR0+(h.floors-1)*FLOOR+.5;const mx=(h.x0+h.x1)/2,mz=(h.z0+h.z1)/2,t=(ax,az,bx,bz,nx,nz)=>[.2,.5,.8].some(k=>open(ax+(bx-ax)*k+nx*.6,az+(bz-az)*k+nz*.6));
   // which sides face a street: N, E, S, W
   h.face={N:t(h.x0,h.z0,h.x1,h.z0,0,-1),S:t(h.x0,h.z1,h.x1,h.z1,0,1),W:t(h.x0,h.z0,h.x0,h.z1,-1,0),E:t(h.x1,h.z0,h.x1,h.z1,1,0)};houses.push(h)}});
 // things you bump into. Box: {x0,x1,z0,z1,y0,y1,m}. Round: {r,x,z,y0,y1,m}.
 const col=[];BLOCKS.forEach(b=>col.push({x0:b[0],z0:b[1],x1:b[2],z1:b[3],y0:0,y1:40,m:'stone',wall:1}));
 const box=(x0,z0,x1,z1,y1,m='stone',y0=0)=>col.push({x0,z0,x1,z1,y0,y1,m});
 const props=PROPS.map(([k,x,z,q=0,e={}])=>{const s=SIZE[k],p={k,x,z,q,...e,jit:(rnd()-.5)*.14};if(s.r)col.push({r:s.r,x,z,y0:0,y1:s.h,m:s.m});else{let w=p.l||s.w,d=s.d;if(q&1)[w,d]=[d,w];box(x-w/2,z-d/2,x+w/2,z+d/2,s.h,s.m)}
  if(k=='tree')col.push({r:1.05,x,z,y0:0,y1:.3,m:'stone'});if(k=='fountain')col.push({r:.75,x,z,y0:0,y1:4.2,m:'stone'});return p});
 // gateways into the plaza and arches over the lanes: [x0,z0,x1,z1, along x?]. Two piers and a top you can walk under.
 const gates=[[47,29,53,29.8,1],[47,54.2,53,55,1],[30.6,30,31.4,34,0],[68.6,30,69.4,34,0],[14,39.4,20,40,1],[80,60.4,86,61,1],[20.6,44,21.2,47,0],[78.8,50,79.4,53,0]];
 for(const[x0,z0,x1,z1,ax]of gates){const pw=ax?Math.min(.9,(x1-x0)*.15):Math.min(.9,(z1-z0)*.15);if(ax){box(x0,z0,x0+pw,z1,40);box(x1-pw,z0,x1,z1,40)}else{box(x0,z0,x1,z0+pw,40);box(x0,z1-pw,x1,z1,40)}box(x0,z0,x1,z1,40,'stone',ax?4.6:3.9)}
 // the arcade along the west side of the plaza: columns, and a roof overhead
 const arcade={x0:36,x1:39.6,z0:34,z1:44,cols:[34.3,37.1,39.9,42.7].map(z=>({x:39.25,z:z+.35}))};for(const c of arcade.cols)box(c.x-.35,c.z-.35,c.x+.35,c.z+.35,40);box(36,34,39.6,44,40,'stone',4.3);
 // raised sidewalks (you step up onto them)
 const walks=[[6,6,94,7.3],[30,11.7,47,13],[53,11.7,70,13],[6,76.7,94,78],[20,71,47,72.3],[53,71,80,72.3]];for(const w of walks)box(w[0],w[1],w[2],w[3],.14,'stone');
 return{name:'OLD DISTRICT',bounds:{x0:0,z0:0,x1:100,z1:84},blocks:BLOCKS,houses,props,col,gates,arcade,walks,
  plaza:{x0:36,z0:30,x1:64,z1:54},
  // where the charge can be planted
  sites:{A:{x0:75.5,z0:19.6,x1:85,z1:27.6,cx:80.2,cz:23.6},B:{x0:14.5,z0:23.4,x1:24,z1:30,cx:19.2,cz:26.6}},
  spawn:{atk:[[44,74.6],[47,75.4],[50,74.4],[53,75.4],[56,74.6]],def:[[44,9.4],[47,10.2],[50,9.2],[53,10.2],[56,9.4]],
   any:[[10,9.5],[88,10],[10,74.5],[90,74.5],[50,9.5],[50,74.5],[17,45],[83,45],[42,33],[58,51],[17,66],[83,66],[22,16],[78,15],[33,45.5],[72,51.5],[50,20],[50,64],[27,31],[71,33]]},
  // where defenders like to wait, and what they watch
  holds:{A:[{p:[75.4,28.6],look:[83,37]},{p:[91,20.4],look:[83,35]},{p:[71.8,16.4],look:[66,32]},{p:[81.2,15],look:[82,34]}],
   B:[{p:[24.6,29],look:[17,37]},{p:[8,25.4],look:[17,36]},{p:[28.5,16.4],look:[29.4,32]},{p:[19.8,15.2],look:[18,34]}],
   M:[{p:[50,15.4],look:[50,32]},{p:[48.6,25.4],look:[50,42]}]},
  // ways in for the attackers: points to pass on the way to each point
  routes:{A:[[[83,74],[83,42]],[[50,60],[60,34],[67,32]],[[50,60],[57,50],[62,51.5],[76,51.5],[83,42]]],B:[[[17,74],[17,42]],[[50,60],[41,32.2],[33,32]],[[50,60],[38,45.5],[24,45.5],[17,40]]]},
  // names of places, for the radar
  zones:[['B SITE',6,13,30,34],['A SITE',70,13,94,34],['PLAZA',36,30,64,54],['MID NORTH',47,13,53,30],['MID SOUTH',47,54,53,71],['WEST LANE',14,34,20,71],['EAST LANE',80,34,86,71],['B LINK',30,30,36,34],['A LINK',64,30,70,34],["BAKER'S ALLEY",20,44,36,47],['EAST ALLEY',64,50,80,53],['NORTH STREET',6,6,94,13],['SOUTH STREET',6,71,94,78]],
  // practice targets for the Training Arena: [x, z, moves sideways?]
  range:[45,46,-.3],   // where you stand in the Training Arena, and which way you face: every target below is in plain view from here
  targets:[[49.5,36,1],[43.5,36.5,0],[55,35,0],[57,43,1],[37,32,0],[50,23,1],[62.5,35.5,0],[51,18,0],[52,13,0],[53,7,0]]}}
export const OLD_DISTRICT=build();
export const zoneAt=(M,x,z)=>{for(const[n,x0,z0,x1,z1]of M.zones)if(x>=x0&&x<x1&&z>=z0&&z<z1)return n;return''};
// The four maps that are not built yet (shown in the menu as "in development").
export const COMING=[['BLACK HARBOR','Industrial port: warehouses, container stacks, cranes and docks.'],['ZERO LAB','Underground research facility: laboratories and glass corridors.'],['FROSTLINE','Mountain research station in the snow, ringed by forest.'],['SKYLINE','Financial district: towers, offices, rooftops and streets.']];
