import {newRun,step,bot,rng} from '../src/sim.js';
for(const skill of [1,.7,.4,0]){const D=[];let st={ouch:0,perfect:0,bounce:0,fever:0,loop:0},nan=0,coins=0,time=0;
 for(let g=0;g<150;g++){const s=newRun(g*77+5),r=rng(g+9);let h=false,n=0;
  while(s.mode!=='dead'&&s.dist<9000&&n<120*400){ if(n%Math.round(4+(1-skill)*14)==0)h=bot(s,skill,r); step(s,1/120,h); n++; if(!isFinite(s.x+s.y+s.vx))nan++;
   for(const e of s.ev)if(e.k in st)st[e.k]++; s.ev.length=0;}
  D.push(Math.round(s.dist));coins+=s.coins;time+=n/120}
 D.sort((a,b)=>a-b);console.log('skill',skill,'dist p10/50/90',D[15],D[75],D[135],'speed',(D.reduce((a,b)=>a+b)/time).toFixed(1),'coins/run',(coins/150).toFixed(0),'nan',nan,JSON.stringify(st))}
