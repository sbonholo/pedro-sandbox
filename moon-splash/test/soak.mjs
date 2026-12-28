import {newRun,step,bot} from '../src/sim.js';
for(const [n,l] of [['new',0],['mid',4],['high',8],['max',12]])for(const sk of [1,.75]){
 const R=[];for(let k=0;k<40;k++){const up={tail:l,splash:Math.min(8,l*.7|0),kick:Math.min(8,l*.7|0),magnet:Math.min(6,l>>1)},r=newRun(up),c={};let maxAir=0;
  while(!r.over&&r.t<900){const h=Math.random()<(1-sk)*.25?!r.hold:bot(r,sk);step(r,h,1/60,(e,d)=>{c[e]=(c[e]||0)+1;if(e==='land')c['g'+d.g]=(c['g'+d.g]||0)+1});maxAir=Math.max(maxAir,r.airT);if(!isFinite(r.x+r.y+r.s))throw 'NaN'}
  R.push({t:r.t,p:r.peak,s:r.stars,maxAir,...c})}
 const m=k=>{const a=R.map(r=>r[k]||0).sort((x,y)=>x-y);return a.at(4).toFixed(0)+'/'+a.at(20).toFixed(0)+'/'+a.at(35).toFixed(0)};
 console.log(n,sk,'time',m('t'),'peak',m('p'),'stars',m('s'),'air',m('maxAir'),'bounce',m('bounce'),'zap',m('zap'),'hit',m('hit'),'perf',m('g2'),'flop',m('g0'));
}
