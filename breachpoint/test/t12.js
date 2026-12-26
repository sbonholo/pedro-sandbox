export default async({p,shot,wait})=>{
 console.log(JSON.stringify(await p.evaluate(()=>{BP.startMatch({mode:'train'});BP.beginMatch();BP.step(40);const S=BP.sim,me=BP.me;
  for(const q of S.P){if(q===me||!q.alive)continue;for(let i=0;i<5&&q.alive;i++){for(let j=0;j<14;j++){const dx=q.x-me.x,dz=q.z-me.z,d=Math.hypot(dx,dz);BP.look.yaw=Math.atan2(-dx,-dz);BP.look.pitch=Math.atan2((q.y+1.2)-S.eye(me),d);BP.step(1)}BP.input.fire=true;BP.step(1);BP.input.fire=false;BP.step(1)}}
  BP.look.yaw=-.3;BP.look.pitch=0;BP.step(60);const ps=BP.parts.p.map(q=>[q.hard,+q.s0.toFixed(3),+q.life.toFixed(1),q.al,[q.r,q.g,q.b].map(v=>+v.toFixed(2)).join('/'),+q.y.toFixed(1)].join(' '));const cnt={};ps.forEach(k=>cnt[k]=(cnt[k]||0)+1);
  return{parts:BP.parts.p.length,kinds:Object.entries(cnt).slice(0,8),marks:BP.marks.n??Object.keys(BP.marks).join(',')}})));await wait(500);await shot('r_train2')}
