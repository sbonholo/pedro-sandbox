export default async({p,shot,wait})=>{await wait(1500);await shot('menu');
 await p.evaluate(()=>{BP.startMatch({mode:'casual',skill:1});BP.beginMatch()});await wait(2500);await shot('freeze');
 const info=await p.evaluate(()=>({phase:BP.sim.phase,me:[BP.me.x,BP.me.z,BP.me.alive],n:BP.sim.P.length}));console.log(JSON.stringify(info))}
