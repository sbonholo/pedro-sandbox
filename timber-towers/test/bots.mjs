import {newRun,step,bot,take,hard} from '../src/game.js';
const q=(a,p)=>a.sort((x,y)=>x-y)[a.length*p|0];
for(const [nm,b] of[['beginner',{see:.55,slip:.17,err:.34}],['okay',{see:.7,slip:.08,err:.28}],['good',{see:.85,slip:.03,err:.2}],['perfect',{see:1,slip:0,err:.1}]])for(const mode of['chill','normal','wild'])for(const skill of nm==='good'?[0,1]:[0]){const T=[],C=[],S=[];let f=0,pf=0;
 for(let k=0;k<60;k++){const g=newRun(mode,skill,{},k*91+5),bb={...b,x:0};while((g.st==='run'||g.st==='leap')&&g.t<420){bot(g,bb);step(g,1/60,bb.x);if(g.pick)take(g,g.pick[0].id);for(const e of g.ev)if(e[0]==='dead'&&e[1]==='fall')f++;g.ev.length=0}T.push(g.t);C.push(g.count);S.push(g.coins);pf+=g.perf}
 console.log(nm.padEnd(9),mode.padEnd(7),'skill',skill,'seconds: mid',q(T,.5).toFixed(0),'range',q(T,.1).toFixed(0)+'-'+q(T,.9).toFixed(0),'towers',q(C,.5),'coins',q(S,.5),'fell off',f,'perfects',(pf/60).toFixed(1))}
