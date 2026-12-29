import {newNight,step,bot} from '../src/game.js';
const t0=performance.now();let steps=0;
for(const [nm,skill,ups]of[['new player',.75,0],['good player',1,0],['good, some upgrades',1,3],['great, all upgrades',1,8]])for(const night of[1,3,8,16,25]){let win=0,T=0,R=0,lk=0,co=0,it=0,h=0;const N=24;
 for(let s=0;s<N;s++){let late=0;const g=newNight(night,{big:ups,fast:ups,soft:ups,time:Math.min(6,ups)},s*77+1);it+=g.items.length;while(g.state==='play'||g.state==='gulp'){let[a,b,c]=bot(g,skill);if(skill<1){if(g.w==="stir"&&g.wt<.02)late=Math.random()<.22;if(late&&g.w!=="sleep"&&g.wt<(g.w==="stir"?9:.5)){[a,b,c]=[1,.2,true]}}if(skill<1&&c){const w=Math.sin(g.t*2+s)*.7;[a,b]=[a*Math.cos(w)-b*Math.sin(w),a*Math.sin(w)+b*Math.cos(w)];if(Math.sin(g.t*.9+s)>.7)c=false}step(g,1/60,a,b,c);g.ev.length=0;steps++}win+=g.state==='won';T+=g.time;R+=g.R;lk+=g.looks;co+=g.coins;h+=g.hearts}
 console.log(nm.padEnd(22),'night',night,'win',(win/N*100|0)+'%','R',(R/N).toFixed(2),'left',(T/N).toFixed(0),'looks',(lk/N).toFixed(1),'hearts',(h/N).toFixed(1),'coins',co/N|0,'items',it/N|0)}
console.log('ms per step',((performance.now()-t0)/steps).toFixed(3));
