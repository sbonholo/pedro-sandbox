export default async({p,shot,wait})=>{
 console.log(JSON.stringify(await p.evaluate(()=>{BP.startMatch({mode:'train'});BP.beginMatch();BP.step(40);const S=BP.sim,me=BP.me,out=[];
  for(const ads of[false,true])for(const q of S.P){if(q===me||!q.alive)continue;let s0=me.shots,h0=me.hits;BP.input.adsTog=ads;
   for(let i=0;i<6&&q.alive;i++){for(let j=0;j<14;j++){const dx=q.x-me.x,dz=q.z-me.z,d=Math.hypot(dx,dz);BP.look.yaw=Math.atan2(-dx,-dz);BP.look.pitch=Math.atan2((q.y+1.2)-S.eye(me),d);BP.step(1)}BP.input.fire=true;BP.step(1);BP.input.fire=false;BP.step(1)}
   out.push((ads?'ads ':'hip ')+Math.hypot(q.x-me.x,q.z-me.z).toFixed(0)+'m '+(me.hits-h0)+'/'+(me.shots-s0))}BP.input.adsTog=false;BP.look.yaw=me.yaw=-.3;BP.look.pitch=0;BP.step(60);return out})));await wait(700);await shot('r_train')}
