import {Sim,MODES} from '../src/shared/sim.js';import {OLD_DISTRICT as M} from '../src/shared/map.js';
const names='Ardent Bastion Cipher Dagger Ember Falcon Gale Harrow Ion Jackal'.split(' ');
for(const mode of (process.argv[2]||'comp,casual,tdm,ffa,gun').split(',')){const R=MODES[mode],n=R.ffa?10:10,players=names.slice(0,n).map((name,i)=>({name,bot:true,team:R.ffa?i:i%2,skill:1+(i%3==0),loadout:{pri:['kestrel','wasp','longbow','bulwark','anvil'][i%5],sec:i%2?'fang':'regent',gear:['frag','smoke','flash'][i%3]}}));
 const t0=Date.now(),S=new Sim({mode,players,seed:Number(process.argv[3]||7)},M);let plants=0,defs=0,kills=0,nade=0,why={},steps=0;
 while(S.phase!='over'&&S.t<1500){S.step(1/30);steps++;for(const e of S.drain()){if(e.t=='charge'&&e.k=='planted')plants++;if(e.t=='charge'&&e.k=='defused')defs++;if(e.t=='kill')kills++;if(e.t=='nade'&&e.k=='throw')nade++;if(e.t=='round')why[e.why]=(why[e.why]||0)+1}}
 for(const p of S.P)if(!(p.x>0&&p.x<100&&p.z>0&&p.z<84)||isNaN(p.x))console.log('BAD POS',p.name,p.x,p.z);
 console.log(mode,'phase',S.phase,'t',S.t|0,'s score',S.score.join('-'),'rounds',S.round,'winner',S.winner,'kills',kills,'plants',plants,'defuses',defs,'nades',nade,JSON.stringify(why),'ms/step',((Date.now()-t0)/steps).toFixed(3),'top',[...S.P].sort((a,b)=>b.kills-a.kills).slice(0,3).map(p=>p.name+' '+p.kills+'/'+p.deaths).join(', '))}
