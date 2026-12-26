export default async({p,shot,wait})=>{
 await p.evaluate(()=>{BP.startMatch({mode:'tdm',skill:0,custom:true,rules:{time:20}});BP.beginMatch();let n=0;while(BP.state=='match'&&n<3000){BP.step(30);n+=30}});await wait(900);
 console.log(JSON.stringify(await p.evaluate(()=>{const b=document.getElementById('rmenu'),r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{state:BP.state,hidden:document.getElementById('result').hidden,r:[r.x|0,r.y|0,r.width|0,r.height|0],top:e&&(e.id||e.className||e.tagName),vh:innerHeight}})));
 await shot('r_end');await p.click('#rmenu');await wait(500);console.log('after menu click',await p.evaluate(()=>BP.state));
 // training: stand still, aim at each target in turn, single shots
 console.log(JSON.stringify(await p.evaluate(()=>{BP.startMatch({mode:'train'});BP.beginMatch();BP.step(40);const S=BP.sim,me=BP.me,out=[];let s0=me.shots,h0=me.hits;
  for(const q of S.P){if(q===me||!q.alive)continue;if(!S.L.los(me.x,me.z,q.x,q.z,false))continue;const dx=q.x-me.x,dz=q.z-me.z,d=Math.hypot(dx,dz);for(let i=0;i<6;i++){BP.look.yaw=Math.atan2(-dx,-dz);BP.look.pitch=Math.atan2((q.y+1.2)-(me.y+1.62),d);BP.input.fire=true;BP.step(1);BP.input.fire=false;BP.step(14)}out.push([d.toFixed(1),me.shots-s0,me.hits-h0,q.hp|0]);s0=me.shots;h0=me.hits}return{n:S.P.length,out}})));
 await wait(500);await shot('r_train')}
