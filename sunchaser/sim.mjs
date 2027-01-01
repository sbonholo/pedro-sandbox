import{Run,robot}from'./src/core.js';
for(const[sk,up]of[[1,0],[.8,0],[.6,0],[.4,0],[.2,0],[-1,0],[.8,4],[.4,4]]){let R=[];
for(let i=0;i<24;i++){const r=new Run({seed:i*77+5,up:{sun:up,wing:up,dive:up,magnet:up}}),st={};let sv=0,n=0;
while(!r.over&&r.t<600){const o=sk<0?{hold:false,steer:0}:robot(r,st,sk);r.step(1/60,o);r.ev.length=0;sv+=r.v;n++}
R.push([r.t,r.dist,r.orbs,r.perfects,r.crashes,sv/n,r.flips,r.bestCombo,r.maxAir])}
R.sort((a,b)=>a[0]-b[0]);const m=k=>(R.reduce((a,b)=>a+b[k],0)/R.length).toFixed(1);
console.log('skill',sk,'up',up,'t min/med/max',R[0][0].toFixed(0),R[12][0].toFixed(0),R[23][0].toFixed(0),'dist',m(1),'orbs',m(2),'perf',m(3),'crash',m(4),'v',m(5),'flips',m(6),'combo',m(7),'air',m(8))}
