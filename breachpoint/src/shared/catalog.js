// Ranks, operators, and everything cosmetic. Nothing in this file changes how strong a player is:
// finishes, gloves, outfits and charms only change how things look.
export const RANKS=[{n:'Rookie',rp:0,c:'#93a1ab'},{n:'Bronze',rp:100,c:'#c08552'},{n:'Silver',rp:220,c:'#cfd8de'},{n:'Gold',rp:360,c:'#e8bd4a'},{n:'Platinum',rp:520,c:'#62d3c9'},{n:'Diamond',rp:700,c:'#86b6ff'},{n:'Elite',rp:900,c:'#c890ff'},{n:'Master',rp:1150,c:'#ff7361'},{n:'Global Champion',rp:1450,c:'#ffdc73'}];
export const rankIx=rp=>{let i=0;for(let k=0;k<RANKS.length;k++)if(rp>=RANKS[k].rp)i=k;return i};
// a small badge for each rank: more stripes as you climb, a star at the top
export const rankBadge=(i,s=44)=>{const c=RANKS[i].c,n=i%3+1,tier=i/3|0,bars=Array.from({length:n},(_,k)=>`<path d="M10 ${30-k*7} L22 ${22-k*7} L34 ${30-k*7}" fill="none" stroke="${c}" stroke-width="3.2" stroke-linejoin="round"/>`).join('');
 return `<svg viewBox="0 0 44 44" width="${s}" height="${s}" aria-hidden="true"><path d="M22 2 L40 10 V26 Q40 36 22 42 Q4 36 4 26 V10 Z" fill="${c}22" stroke="${c}" stroke-width="1.6"/>${bars}${tier>0?`<circle cx="22" cy="${tier>1?9:10}" r="${tier>1?4:2.6}" fill="${c}"/>`:''}</svg>`};
// kind: 0 VANGUARD (attack), 1 AEGIS (defence). pal: colour of 1 jacket, 2 gear, 3 headgear, 4 gloves and boots, 5 lens, 6 mask or scarf, 7 trousers, 8 accent, 9 pack
export const OPS=[
 {id:'rook',n:'ROOK',kind:0,role:'Breacher',bio:'First through the door. Carries the charge more often than anyone on the crew.',pal:{1:[.15,.16,.09],2:[.035,.03,.025],3:[.05,.05,.055],4:[.03,.025,.02],5:[.14,.09,.02],6:[.3,.25,.17],7:[.2,.17,.11],8:[1,.42,.06],9:[.13,.1,.06],10:[.42,.27,.19]}},
 {id:'vex',n:'VEX',kind:0,role:'Entry',bio:'Fast, loud and already round the corner. Vex takes the first fight so the rest can plant.',pal:{1:[.3,.11,.045],2:[.03,.03,.03],3:[.03,.03,.034],4:[.025,.02,.02],5:[.2,.06,.02],6:[.2,.045,.04],7:[.07,.07,.075],8:[1,.55,.08],9:[.1,.09,.08],10:[.5,.34,.25]}},
 {id:'sable',n:'SABLE',kind:0,role:'Lurker',bio:'Works alone on the far side of the map and turns up behind you.',pal:{1:[.04,.042,.05],2:[.02,.02,.024],3:[.03,.03,.035],4:[.018,.018,.02],5:[.2,.02,.02],6:[.14,.14,.15],7:[.05,.05,.058],8:[.95,.08,.05],9:[.06,.06,.065],10:[.2,.13,.09]}},
 {id:'dune',n:'DUNE',kind:0,role:'Support',bio:'Smoke, patience and a spare magazine for whoever needs it.',pal:{1:[.4,.31,.19],2:[.12,.085,.05],3:[.22,.17,.1],4:[.1,.07,.04],5:[.1,.07,.03],6:[.5,.42,.3],7:[.3,.25,.17],8:[1,.45,.1],9:[.2,.15,.09],10:[.33,.21,.14]}},
 {id:'halberd',n:'HALBERD',kind:1,role:'Anchor',bio:'Holds a point until the round is over. Has never once left early.',pal:{1:[.045,.065,.115],2:[.022,.024,.03],3:[.04,.055,.09],4:[.02,.02,.024],5:[.02,.1,.14],6:[.03,.033,.04],7:[.05,.065,.1],8:[.1,.8,.9],9:[.03,.035,.045]}},
 {id:'morrow',n:'MORROW',kind:1,role:'Rotator',bio:'Listens to the whole map and is already moving when the call comes.',pal:{1:[.19,.2,.21],2:[.035,.036,.04],3:[.14,.15,.16],4:[.025,.025,.028],5:[.05,.09,.12],6:[.05,.052,.056],7:[.13,.14,.15],8:[.5,.85,1],9:[.06,.062,.068]}},
 {id:'pike',n:'PIKE',kind:1,role:'Marksman',bio:'Watches the long streets. If you can see Pike, it is already too late.',pal:{1:[.085,.12,.07],2:[.03,.032,.026],3:[.07,.095,.055],4:[.022,.022,.02],5:[.03,.1,.08],6:[.04,.045,.036],7:[.09,.11,.07],8:[.15,.9,.75],9:[.04,.05,.035]}},
 {id:'frost',n:'FROST',kind:1,role:'Retake',bio:'Arrives after the plant, calm, with exactly enough time left.',pal:{1:[.52,.54,.56],2:[.08,.085,.09],3:[.42,.44,.46],4:[.05,.05,.055],5:[.04,.1,.16],6:[.3,.31,.33],7:[.38,.4,.42],8:[.3,.75,1],9:[.2,.21,.22]}}];
// outfits recolour an operator: f(pal) -> pal
const tint=(pal,k,add=[0,0,0])=>{const o={};for(const i in pal)o[i]=i==8||i==5||i==10?pal[i]:[pal[i][0]*k+add[0],pal[i][1]*k+add[1],pal[i][2]*k+add[2]];return o};
export const OUTFITS=[{id:'std',n:'Standard issue',cost:0,f:p=>p},{id:'night',n:'Night shift',cost:900,f:p=>tint(p,.4,[.004,.006,.012])},{id:'storm',n:'Stormcloud',cost:1400,f:p=>{const o=tint(p,.25,[.11,.12,.135]);o[8]=[.9,.9,.95];return o}},{id:'gilt',n:'Gilded',cost:2600,f:p=>{const o=tint(p,.55);o[8]=[1,.72,.2];o[3]=[.5,.36,.1];o[2]=[.07,.055,.03];return o}}];
export const FINISHES=[{id:'steel',n:'Service steel',cost:0,metal:[.2,.21,.235],poly:[.062,.065,.072],wood:[.3,.16,.08]},
 {id:'desert',n:'Dune',cost:600,metal:[.16,.14,.11],poly:[.42,.33,.2],wood:[.36,.24,.12],camo:[.27,.2,.12]},
 {id:'verdant',n:'Old growth',cost:600,metal:[.07,.09,.06],poly:[.13,.19,.1],wood:[.25,.2,.1],camo:[.05,.075,.04]},
 {id:'arctic',n:'Frostline',cost:900,metal:[.45,.47,.5],poly:[.72,.74,.76],wood:[.6,.6,.58],camo:[.42,.48,.56]},
 {id:'midnight',n:'Midnight',cost:1200,metal:[.03,.05,.16],poly:[.035,.07,.3],wood:[.06,.07,.12]},
 {id:'crimson',n:'Crimson wake',cost:1200,metal:[.12,.02,.02],poly:[.42,.03,.04],wood:[.12,.03,.03]},
 {id:'ember',n:'Ember',cost:0,season:6,metal:[.9,.3,.05],poly:[.07,.03,.02],wood:[.15,.05,.02]},
 {id:'gold',n:'Champion gold',cost:0,season:12,metal:[.92,.64,.2],poly:[.06,.05,.04],wood:[.2,.1,.05]}];
export const GLOVES=[{id:'black',n:'Service black',cost:0,c:[.03,.03,.035]},{id:'tan',n:'Sand',cost:300,c:[.4,.31,.2]},{id:'olive',n:'Olive',cost:300,c:[.13,.16,.09]},{id:'white',n:'Arctic',cost:500,c:[.7,.72,.74]},{id:'crimson',n:'Crimson',cost:700,c:[.45,.04,.05]},{id:'signal',n:'Signal',cost:0,season:3,c:[.95,.5,.06]}];
export const CHARMS=[{id:'none',n:'No charm',cost:0},{id:'tag',n:'Dog tag',cost:250},{id:'die',n:'Lucky die',cost:400},{id:'star',n:'Brass star',cost:0,season:9}];
// Season track: every 700 season points opens the next reward. cr = credits.
export const SEASON={n:'SEASON 1 · FIRST LIGHT',step:700,tiers:[{cr:200},{cr:250},{it:'glove:signal'},{cr:300},{cr:350},{it:'finish:ember'},{cr:400},{cr:450},{it:'charm:star'},{cr:500},{cr:600},{it:'finish:gold'}]};
export const ITEM={finish:FINISHES,glove:GLOVES,outfit:OUTFITS,charm:CHARMS};
export const itemOf=key=>{const[k,id]=key.split(':');return ITEM[k].find(x=>x.id==id)};
export const BOT_NAMES='Ardent Bastion Cipher Dagger Ember Falcon Gale Harrow Ion Jackal Kite Lumen Mako Nomad Onyx Piper Quill Raven Sorrel Tarn Umbra Vesper Warden Xenon Yarrow Zephyr Atlas Brink Corvid Dray Fable Grist Hollow Isle Juno Kestrel Lark Mire Nettle Oriel'.split(' ');
